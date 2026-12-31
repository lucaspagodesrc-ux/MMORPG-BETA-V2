// Casa de Leilão: compra e venda entre jogadores. Tudo é validado aqui no servidor.
// - Cada conta pode ter até AH_SLOTS anúncios (vagas). Itens idênticos pelo mesmo preço dividem 1 vaga (mostra a quantidade).
// - Taxa de AH_FEE% sobre cada venda. O ouro líquido e os itens de anúncios expirados (AH_DAYS dias) vão por CORREIO.
import { pool } from "./db";
import { ikeyOf, proto, chunks, fits, invKey, invCount, invTake, itemOut } from "./itemutil";
import { sendMail, mailNotify } from "./mail";
const R: any = require("./rules.js");

export const AH_SLOTS = 10, AH_FEE = 5, AH_DAYS = 3;
const MAX_PRICE = 5_000_000_000;   // por unidade (cabe no bigint; pergaminhos custam milhões) • v4.0.0: 5 bi (itens perfeitos dos bots)
const PAGE = 30;
const NEAR = 8;

const fold = (s: string) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function fitsClass(it: any, cls: string) {
  if (it.k !== "eq") return false;
  if (it.xc && it.xc !== cls) return false;   // v5.2.0
  if (it.cls && it.cls !== R.wcOf(cls)) return false;
  if (it.slot === "cape" && it.cs !== R.capeKind(cls)) return false;
  return true;
}

const fmtN = (n: number) => Number(n).toLocaleString("pt-BR");
const expOf = (r: any) => new Date(r.created_at).getTime() + AH_DAYS * 86400_000;

async function slotsUsed(accId: number) {
  const r = await pool.query("select count(*)::int as n from auction where account_id=$1", [accId]);
  return r.rows[0].n as number;
}
/** entrega os itens ao jogador; o que não couber na mochila cai no chão ao lado dele */
function give(room: any, s: any, p: any, qty: number) {
  let dropped = false;
  const pl = room.state.players.get(s.client.sessionId);
  for (const it of chunks(p, qty)) if (!R.addItem(s.c.inv, it)) { dropped = true; if (pl) room.addDrop(s, it, pl.x, pl.z, 0); }
  if (dropped) room.sysTo(s, "Mochila cheia: parte dos itens caiu no chão ao seu lado!");
}

export async function auctionMsg(room: any, s: any, m: any) {
  const reply = (o: any) => s.client.send("ahr", o);
  const fail = (msg: string, extra: any = {}) => reply({ op: m.op, ok: false, msg, ...extra });
  if (m.op === "hs") {                                    // só leitura: resumo de preços de vários modelos (dicas da mochila, aba Vender) — de qualquer lugar
    const now = Date.now(); if (s.hsT && now - s.hsT < 500) return; s.hsT = now;
    const ks = (Array.isArray(m.ks) ? m.ks : []).map((x: any) => String(x || "").slice(0, 200)).filter(Boolean).slice(0, 30);
    try { return reply({ op: "hs", ok: true, ks, hs: await histOf(ks) }); } catch { return; }
  }
  const p = room.state.players.get(s.client.sessionId);
  const npc = R.NPCS.find((n: any) => n.id === "leilao");
  const bot = String((s.acc && s.acc.username) || "").startsWith("#bot_");   // v3.8.3: bots anunciam o que juntam de qualquer lugar
  if (!(bot && m.op === "sell") && (!p || !npc || Math.hypot(npc.x - p.x, npc.z - p.z) > NEAR)) return fail("Chegue perto do Leiloeiro.");
  if (s.ah) return fail("Aguarde a operação anterior.");
  s.ah = 1;
  try {
    const c = s.c, accId = s.acc.id;
    const op = String(m.op || "");

    if (op === "search") {
      const f = m.f || {};
      const num = (v: any, d: number, a: number, b: number) => { if (v === "" || v == null) return d; v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d; };
      const q = fold(String(f.q || "").slice(0, 40));
      const cat = ["eq", "mat", "gem", "pot", "tix", "fz"].includes(f.cat) ? f.cat : "";
      const gopt = R.GEMD[f.gopt] ? f.gopt : "", gr = num(f.gr, -1, -1, 4);
      const slot = R.SLOTS[f.slot] ? f.slot : "";
      const cls = R.CLASSES[f.cls] ? f.cls : "";
      const rar = num(f.rar, -1, -1, 3);
      const lvMin = num(f.lvMin, 0, 0, 999), lvMax = num(f.lvMax, 999, 0, 999);
      const plusMin = num(f.plusMin, 0, 0, 10), slMin = num(f.slMin, 0, 0, 3);
      const attr = ["str", "agi", "int", "vit", "atk", "def", "hp"].includes(f.attr) ? f.attr : "";
      const pMin = num(f.pMin, 0, 0, MAX_PRICE), pMax = num(f.pMax, MAX_PRICE, 0, MAX_PRICE);
      const afford = !!f.afford, mineOnly = !!f.mine, usable = !!f.usable;
      const sort = ["asc", "desc", "new", "lvl"].includes(f.sort) ? f.sort : "asc";
      let page = num(f.page, 0, 0, 9999);
      const rows = (await pool.query("select id,account_id,seller,item,qty,price,created_at from auction order by price asc, id asc limit 5000")).rows;
      const out: any[] = [];
      for (const r of rows) {
        const it = r.item;
        if (mineOnly && r.account_id !== accId) continue;
        const gemId = it.k === "mat" && R.MATS[it.id] ? R.MATS[it.id].gem : undefined, isGem = !!gemId || (it.k === "mat" && !!(R.MATS[it.id] && R.MATS[it.id].ext));
        if (cat === "gem" ? !isGem : cat === "mat" ? (it.k !== "mat" || isGem) : cat && it.k !== cat) continue;
        if (gopt && gemId !== gopt) continue;
        if (gr >= 0 && !(gemId && R.GEMD[gemId].g === gr)) continue;
        if (slot && (it.k !== "eq" || it.slot !== slot)) continue;
        if (cls && !fitsClass(it, cls)) continue;
        if (usable && !(it.k !== "eq" || (c.level >= it.req && fitsClass(it, c.cls)))) continue;
        if (rar >= 0 && !(it.k === "eq" && it.rar === rar)) continue;
        const lv = it.k === "eq" ? it.req : 0;
        if ((lvMin > 0 || lvMax < 999) && !(it.k === "eq" && lv >= lvMin && lv <= lvMax)) continue;
        if (plusMin > 0 && !(it.k === "eq" && (it.plus || 0) >= plusMin)) continue;
        if (slMin > 0 && !(it.k === "eq" && (it.sl || 0) >= slMin)) continue;
        if (attr) { const v = it.k === "eq" ? (["str", "agi", "int", "vit"].includes(attr) ? (it.bon && it.bon[attr]) : it[attr]) : 0; if (!(v > 0)) continue; }
        if (r.price < pMin || r.price > pMax) continue;
        if (afford && r.price > c.gold && !c.gm) continue;
        if (q && !fold(R.nm(itemOut(it))).includes(q)) continue;
        out.push(r);
      }
      if (sort === "desc") out.sort((a, b) => b.price - a.price || b.id - a.id);
      else if (sort === "new") out.sort((a, b) => b.id - a.id);
      else if (sort === "lvl") out.sort((a, b) => ((b.item.req || 0) - (a.item.req || 0)) || a.price - b.price);
      else out.sort((a, b) => a.price - b.price || a.id - b.id);
      const pages = Math.max(1, Math.ceil(out.length / PAGE)); page = Math.min(page, pages - 1);
      const pageRows = out.slice(page * PAGE, page * PAGE + PAGE);
      const list = pageRows.map((r) => ({ id: r.id, item: itemOut(r.item, r.qty), qty: r.qty, price: r.price, seller: r.seller, mine: r.account_id === accId, exp: expOf(r), hk: R.hkeyOf(r.item) }));
      const hs = await histOf(list.map((x) => x.hk));
      return reply({ op, ok: true, list, hs, total: out.length, page, pages, used: await slotsUsed(accId), all: rows.length, fee: AH_FEE });
    }

    if (op === "mine") {
      const rows = (await pool.query("select id,seller,item,qty,price,created_at from auction where account_id=$1 order by id", [accId])).rows;
      const mine = rows.map((r: any) => ({ id: r.id, item: itemOut(r.item, r.qty), qty: r.qty, price: r.price, mine: true, exp: expOf(r), hk: R.hkeyOf(r.item) }));
      return reply({ op, ok: true, list: mine, hs: await histOf(mine.map((x: any) => x.hk)), used: rows.length, fee: AH_FEE });
    }

    if (op === "sell") {
      const i = m.i;
      if (!Number.isInteger(i) || i < 0 || i >= c.inv.length || !c.inv[i]) return fail("Item inválido.");
      const it = c.inv[i]; if (!["eq", "mat", "pot", "tix", "fz"].includes(it.k)) return fail("Este item não pode ser leiloado."); if (it.bd) return fail("Itens de evento são vinculados: não podem ser leiloados.");
      const price = bot && m.auto ? await botPrice(it) : Number(m.price);
      if (!Number.isInteger(price) || price < 1 || price > MAX_PRICE) return fail(`Informe o valor (por unidade) entre 1 e ${MAX_PRICE}.`);
      const key = invKey(it), have = invCount(c, key);
      let qty = Number(m.qty); if (!Number.isInteger(qty) || qty < 1) qty = 1;
      if (qty > have) return fail("Você não tem essa quantidade.");
      const p0 = proto(it);
      // reserva os itens (tira da mochila) antes de falar com o banco; devolve se der erro
      invTake(c, key, qty);
      let okDb = false;
      try {
        const cl = await pool.connect();
        try {
          await cl.query("begin");
          await cl.query("select pg_advisory_xact_lock($1)", [accId]);
          const ex = await cl.query("select id from auction where account_id=$1 and ikey=$2 and price=$3 limit 1 for update", [accId, key, price]);
          if (ex.rowCount) {
            await cl.query("update auction set qty=qty+$2, created_at=now() where id=$1", [ex.rows[0].id, qty]);
          } else {
            const n = await cl.query("select count(*)::int as n from auction where account_id=$1", [accId]);
            if (n.rows[0].n >= AH_SLOTS) { await cl.query("rollback"); cl.release(); give(room, s, p0, qty); room.touch(s); room.sync(s); return fail(`Limite de ${AH_SLOTS} anúncios atingido.`); }
            await cl.query("insert into auction(account_id,seller,ikey,item,qty,price,hkey) values($1,$2,$3,$4,$5,$6,$7)", [accId, c.name, key, JSON.stringify(p0), qty, price, R.hkeyOf(p0)]);
          }
          await cl.query("commit"); okDb = true;
        } catch (e) { try { await cl.query("rollback"); } catch {} throw e; } finally { try { cl.release(); } catch {} }
      } catch (e) { console.error("leilão/sell", e); }
      if (!okDb) { give(room, s, p0, qty); room.touch(s); room.sync(s); return fail("Não foi possível anunciar agora."); }
      room.touch(s); room.sync(s);
      room.res(s, [{ sfx: "ui" }, { toast: `⚖️ Anunciado: ${R.nm(itemOut(p0))}${qty > 1 ? " ×" + qty : ""}` }]);
      return reply({ op, ok: true, msg: `Anunciado: ${R.nm(itemOut(p0))}${qty > 1 ? " ×" + qty : ""} por ${price} cada. Dura ${AH_DAYS} dias; taxa de ${AH_FEE}% só se vender.` });
    }

    if (op === "hist") {                                  // histórico de preços de um modelo de item (para tooltips e tela de venda)
      const k = String(m.k || "").slice(0, 200); if (!k) return fail("Item inválido.");
      const h = (await histOf([k]))[k] || null;
      const rows = h ? (await pool.query("select price,qty,sold_at from auction_sales where hkey=$1 order by id desc limit 12", [k])).rows : [];
      const cur = (await pool.query("select min(price)::bigint as lo, count(*)::int as n from auction where hkey=$1", [k])).rows[0];
      return reply({ op, ok: true, k, h, pts: rows.map((r: any) => ({ p: r.price, q: r.qty, t: new Date(r.sold_at).getTime() })), now: cur && cur.n ? { lo: cur.lo, n: cur.n } : null });
    }

    if (op === "cancel") {
      const id = Number(m.id); if (!Number.isInteger(id)) return fail("Anúncio inválido.");
      const r0 = await pool.query("select item,qty from auction where id=$1 and account_id=$2", [id, accId]);
      if (!r0.rowCount) return fail("Anúncio não encontrado.");
      if (!fits(c.inv, r0.rows[0].item, r0.rows[0].qty)) return fail("Mochila cheia! Libere espaço para retirar o item.");
      const r = await pool.query("delete from auction where id=$1 and account_id=$2 returning item,qty", [id, accId]);
      if (!r.rowCount) return fail("Anúncio não encontrado.");
      give(room, s, r.rows[0].item, r.rows[0].qty); room.touch(s); room.sync(s);
      room.res(s, [{ sfx: "ui" }, { toast: "Anúncio retirado." }]);
      return reply({ op, ok: true, msg: "Anúncio retirado: itens devolvidos à mochila." });
    }

    if (op === "buy") {
      const id = Number(m.id), qty = Number(m.qty), exp = Number(m.price);
      if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || !Number.isInteger(exp)) return fail("Pedido inválido.");
      const r0 = await pool.query("select account_id,item,qty,price,seller from auction where id=$1", [id]);
      const L = r0.rows[0];
      if (!L) return fail("Este item não está mais à venda.", { gone: id });
      if (L.account_id === accId) return fail("Você não pode comprar o seu próprio anúncio.");
      if (L.price !== exp) return fail("O preço mudou. Atualize a lista.");
      if (qty > L.qty) return fail("Quantidade indisponível. Atualize a lista.");
      const total = L.price * qty, fee = Math.floor(total * AH_FEE / 100), net = total - fee;
      if (!c.gm && c.gold < total) return fail(`Ouro insuficiente: faltam ${total - c.gold} 💰.`);
      if (!fits(c.inv, L.item, qty)) return fail("Mochila cheia!");
      if (!c.gm) c.gold -= total;     // reserva o ouro antes de falar com o banco
      let ok = false;
      const cl = await pool.connect();
      try {
        await cl.query("begin");
        const u = await cl.query("select qty from auction where id=$1 and price=$2 for update", [id, exp]);   // trava a linha: dois compradores não levam o mesmo item
        if (u.rowCount && u.rows[0].qty >= qty) {
          if (u.rows[0].qty === qty) await cl.query("delete from auction where id=$1", [id]);              // comprou tudo: o anúncio some (a coluna não aceita qtd 0)
          else await cl.query("update auction set qty=qty-$2 where id=$1", [id, qty]);
          await cl.query("insert into auction_sales(hkey,price,qty) values($1,$2,$3)", [R.hkeyOf(L.item), exp, qty]);   // histórico de preços
          const lbl = R.nm(itemOut(L.item)) + (qty > 1 ? " ×" + qty : "");
          await sendMail(L.account_id, { kind: "ah", title: "💰 Venda no Leilão", body: `${lbl} vendido por ${fmtN(total)} ouro. Taxa de ${AH_FEE}%: ${fmtN(fee)}.`, gold: net }, cl);
          ok = true;
        }
        await cl.query(ok ? "commit" : "rollback");
      } catch (e) { ok = false; try { await cl.query("rollback"); } catch {} console.error("leilão/buy", e); } finally { cl.release(); }
      if (!ok) { if (!c.gm) c.gold += total; room.touch(s); room.sync(s); return fail("Alguém foi mais rápido: o item não está mais disponível.", { gone: id }); }
      give(room, s, L.item, qty); room.touch(s); room.sync(s);
      const label = R.nm(itemOut(L.item)) + (qty > 1 ? " ×" + qty : "");
      room.res(s, [{ sfx: "coin" }, { toast: `🛒 Comprado: ${label} por ${total} 💰` }]);
      for (const t of room.sess.values()) if (t.acc.id === L.account_id) room.sysTo(t, `⚖️ Leilão: ${label} foi vendido por ${total} ouro (você recebe ${net} após a taxa). Veja o Correio 📬!`);
      mailNotify(room, L.account_id);
      return reply({ op, ok: true, msg: `Comprado: ${label} por ${total} ouro.`, bought: id });
    }

    return fail("Operação desconhecida.");
  } catch (e) {
    console.error("leilão", e);
    return fail("Erro no leilão. Tente de novo.");
  } finally { s.ah = 0; }
}

/** resumo do histórico (últimas 20 vendas de cada modelo): n, média, mínimo, máximo, último preço */
/** v3.8.3: preço que o bot pede por unidade — média das últimas vendas (3+), senão 10× o valor da loja; ±5% */
const BOT_BASE: Record<string, number> = { ferro: 60, essencia: 200 };
async function botPrice(it: any) {
  if (it && it.k === "eq") {   // v4.0.0: equipamento vendido por bot
    const rar = it.rar | 0, lv = Math.min(1, (it.ilvl || it.req || 1) / 300), t = Math.random() * 0.5 + lv * 0.5, L = (a: number, b: number) => Math.round(a + (b - a) * t);
    const keys = (Array.isArray(it.ax) ? it.ax : []).map((x: any) => R.GEMD[x[0]] && R.GEMD[x[0]].k), hot = keys.some((k: string) => ["crit", "cdmg", "ampE", "ampM", "cmax"].includes(k));
    if (R.axPerfect(it)) return Math.min(MAX_PRICE, hot ? (rar >= 3 ? L(2.5e9, 5e9) : rar === 2 ? L(1.2e9, 2.5e9) : L(7e8, 1.2e9)) : (rar >= 3 ? L(3e8, 7e8) : L(1.5e8, 4e8)));   // perfeito: Taxa/Dano Crítico/Amp. = 700 mi a 5 bi pela raridade
    const hk = R.hkeyOf(proto(it)), h = (await histOf([hk]))[hk];
    const base = h && h.n >= 3 ? h.avg : R.sellPrice({ ...it, n: 1 }) * (rar >= 3 ? 60 : 30) * (1 + keys.length * 0.5);
    return Math.max(1, Math.min(MAX_PRICE, Math.round(base * (0.95 + Math.random() * 0.1))));
  }
  const hk = R.hkeyOf(proto(it)), h = (await histOf([hk]))[hk];
  const base = h && h.n >= 3 ? h.avg : BOT_BASE[it.id] || Math.max(1, R.sellPrice({ ...it, n: 1 }) * 10);
  return Math.max(1, Math.min(MAX_PRICE, Math.round(base * (0.95 + Math.random() * 0.1))));
}
async function histOf(keys: string[]): Promise<Record<string, any>> {
  const ks = [...new Set(keys.filter(Boolean))]; if (!ks.length) return {};
  const r = await pool.query(`select hkey, count(*)::int as n, round(avg(price))::bigint as avg, min(price)::bigint as lo, max(price)::bigint as hi, (array_agg(price order by id desc))[1]::bigint as last
    from (select hkey, price, id, row_number() over (partition by hkey order by id desc) rn from auction_sales where hkey = any($1)) t where rn <= 20 group by hkey`, [ks]);
  const o: Record<string, any> = {}; for (const x of r.rows) o[x.hkey] = { n: x.n, avg: Number(x.avg), lo: Number(x.lo), hi: Number(x.hi), last: Number(x.last) };
  return o;
}

/** anúncios vencidos: o item volta para o dono por correio */
export async function auctionSweep(room: any) {
  const cl = await pool.connect(); const owners = new Set<number>();
  try {
    await cl.query("begin");
    const r = await cl.query(`delete from auction where created_at < now() - make_interval(days => $1) returning account_id,item,qty,price`, [AH_DAYS]);
    for (const x of r.rows) {
      await sendMail(x.account_id, { kind: "ah", title: "⌛ Anúncio expirado", body: `Seu anúncio de ${R.nm(itemOut(x.item))}${x.qty > 1 ? " ×" + x.qty : ""} (${fmtN(x.price)} cada) venceu sem ser vendido. Os itens estão anexados.`, items: [{ item: x.item, qty: x.qty }] }, cl);
      owners.add(x.account_id);
    }
    await cl.query("commit");
  } catch (e) { try { await cl.query("rollback"); } catch {} console.error("auctionSweep", e); owners.clear(); } finally { cl.release(); }
  for (const id of owners) mailNotify(room, id);
}
