// Correio: caixa de entrada da conta (vale para todos os personagens). Guarda ouro e itens até o jogador recolher.
// Recebe: ganhos de vendas do Leilão, itens de anúncios expirados e (no futuro) recompensas de eventos.
import { pool } from "./db";
import { fits, chunks, itemOut } from "./itemutil";
const R: any = require("./rules.js");

export type MailItem = { item: any; qty: number };
export type MailIn = { kind: string; title: string; body?: string; gold?: number; items?: MailItem[] };

/** grava uma carta. `q` pode ser um client de transação para entrar junto com outra operação */
export async function sendMail(accId: number, m: MailIn, q: any = pool) {
  await q.query("insert into mail(account_id,kind,title,body,gold,items) values($1,$2,$3,$4,$5,$6)",
    [accId, m.kind, m.title.slice(0, 80), (m.body || "").slice(0, 400), Math.max(0, Math.floor(m.gold || 0)), JSON.stringify(m.items || [])]);
}
export async function unreadOf(accId: number) {
  const r = await pool.query("select count(*)::int as n from mail where account_id=$1 and not read", [accId]);
  return r.rows[0].n as number;
}
/** avisa todos os personagens online da conta sobre a quantidade de cartas novas */
export async function mailNotify(room: any, accId: number) {
  try {
    const n = await unreadOf(accId);
    for (const t of room.sess.values()) if (t.acc.id === accId) t.client.send("mailn", { n });
  } catch (e) { console.error("mailNotify", e); }
}
const view = (r: any) => ({
  id: r.id, kind: r.kind, title: r.title, body: r.body, gold: Number(r.gold), read: r.read, t: new Date(r.created_at).getTime(),
  items: (r.items || []).map((x: any) => ({ item: itemOut(x.item, x.qty), qty: x.qty })),
});

export async function mailMsg(room: any, s: any, m: any) {
  const reply = (o: any) => s.client.send("mailr", o);
  const accId = s.acc.id, op = String(m.op || "");
  const fail = (msg: string) => reply({ op, ok: false, msg });
  if (s.ml) return fail("Aguarde a operação anterior.");
  s.ml = 1;
  try {
    const list = async () => {
      const rows = (await pool.query("select * from mail where account_id=$1 order by id desc limit 100", [accId])).rows;
      return { list: rows.map(view), n: rows.filter((r: any) => !r.read).length };
    };
    if (op === "list") return reply({ op, ok: true, ...(await list()) });

    if (op === "readall") {
      await pool.query("update mail set read=true where account_id=$1 and gold=0 and items='[]'::jsonb", [accId]);
      await mailNotify(room, accId);
      return reply({ op, ok: true, ...(await list()) });
    }
    if (op === "read") {
      await pool.query("update mail set read=true where id=$1 and account_id=$2", [Number(m.id) | 0, accId]);
      room.sess.forEach((t: any) => { if (t.acc.id === accId) mailNotify(room, accId); });
      return reply({ op, ok: true, ...(await list()) });
    }

    const claimOne = async (id: number): Promise<string> => {   // devolve "" se deu certo, senão o motivo
      const r0 = await pool.query("select gold,items from mail where id=$1 and account_id=$2", [id, accId]);
      if (!r0.rowCount) return "Carta não encontrada.";
      const items: any[] = r0.rows[0].items || [];
      if (Number(r0.rows[0].gold) <= 0 && !items.length) return "Esta carta não tem anexos.";
      // todos os itens juntos precisam caber
      const sim = JSON.parse(JSON.stringify(s.c.inv));
      for (const x of items) for (const it of chunks(x.item, x.qty)) if (!R.addItem(sim, it)) return "Mochila cheia! Libere espaço para receber os itens.";
      const r = await pool.query("with o as (select gold,items from mail where id=$1 and account_id=$2 and (gold>0 or items<>'[]'::jsonb) for update) update mail m set gold=0,items='[]',read=true from o where m.id=$1 returning o.gold as gold, o.items as items", [id, accId]);
      if (!r.rowCount) return "Esta carta não tem anexos.";
      const gold = Number(r.rows[0].gold), its: any[] = r.rows[0].items || [];
      if (!room.sess.has(s.client.sessionId)) { await pool.query("update mail set gold=$3,items=$4 where id=$1 and account_id=$2", [id, accId, gold, JSON.stringify(its)]); return "Sessão encerrada."; }
      const pl = room.state.players.get(s.client.sessionId);
      for (const x of its) for (const it of chunks(x.item, x.qty)) if (!R.addItem(s.c.inv, it) && pl) room.addDrop(s, it, pl.x, pl.z, 0);
      if (gold > 0) s.c.gold += gold;
      room.touch(s); room.sync(s);
      return "";
    };

    if (op === "claim") {
      const e = await claimOne(Number(m.id) | 0);
      if (e) return fail(e);
      room.res(s, [{ sfx: "coin" }, { toast: "📬 Anexos recebidos." }]);
      await mailNotify(room, accId);
      return reply({ op, ok: true, msg: "Anexos recebidos.", ...(await list()) });
    }
    if (op === "claimall") {
      const rows = (await pool.query("select id from mail where account_id=$1 and (gold>0 or items<>'[]'::jsonb) order by id", [accId])).rows;
      let n = 0, why = "";
      for (const r of rows) { const e = await claimOne(r.id); if (e) { why = e; break; } n++; }
      if (n) room.res(s, [{ sfx: "coin" }, { toast: `📬 ${n} carta(s) recebida(s).` }]);
      await mailNotify(room, accId);
      return reply({ op, ok: n > 0 || !rows.length, msg: n ? `${n} carta(s) recebida(s).${why ? " " + why : ""}` : (why || "Nada para receber."), ...(await list()) });
    }
    if (op === "del") {
      const r = await pool.query("delete from mail where id=$1 and account_id=$2 and gold=0 and items='[]'::jsonb", [Number(m.id) | 0, accId]);
      await mailNotify(room, accId);
      return reply({ op, ok: !!r.rowCount, msg: r.rowCount ? "Carta apagada." : "Receba os anexos antes de apagar.", ...(await list()) });
    }
    return fail("Operação desconhecida.");
  } catch (e) { console.error("correio", e); return fail("Erro no correio. Tente de novo."); }
  finally { s.ml = 0; }
}

/** limpeza: cartas já lidas e sem anexos há mais de 14 dias */
export async function mailSweep() {
  try { await pool.query("delete from mail where read and gold=0 and items='[]'::jsonb and created_at < now() - interval '14 days'"); } catch (e) { console.error("mailSweep", e); }
}

/** v3.4: presente ÚNICO da conta GM — os 3 tipos de asa para CADA personagem (uma carta por personagem). Marca em once_flags. */
export async function gmWingGift() {
  const key = "gm_wings_v341";
  try {
    const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", [key]);
    if (!f.rowCount) return;
    const gm = (process.env.GM_USER || "GM123").toLowerCase();
    const acc = (await pool.query("select id from accounts where lower(username)=$1", [gm])).rows[0];
    if (!acc) { await pool.query("delete from once_flags where id=$1", [key]); return; }
    const chars = (await pool.query("select name from characters where account_id=$1 order by name", [acc.id])).rows;
    for (const c of chars) {
      const items = Object.keys(R.WINGS).slice(0, 3).map((id) => ({ item: R.newWg(id), qty: 1 }));
      await sendMail(acc.id, { kind: "gift", title: `🪽 Asas — ${c.name}`, body: `Presente para ${c.name}: as 3 asas (comum, incomum e rara). GM não precisa da missão Caçador de Lendas. Clique nelas na mochila para equipar; esconder no botão 🪽 das opções.`, items });
    }
    console.log(`[gm] asas enviadas para ${chars.length} personagem(ns) da conta GM`);
  } catch (e) { console.error("gmWingGift", e); }
}
/** v1.93b: presente ÚNICO da conta GM — conjunto Astral completo para CADA personagem:
 *  peças ★ Épicas no nível do personagem, +10, com os 3 melhores atributos Astrais e os 3 engastes JÁ com gemas (como no pacote do Noel:
 *  arma/anel = Fúria Rubra (Dano Crítico) • bracelete = Cálice Vital • brinco = Sede Rubra • armadura/elmo/botas/escudo = Amp. da escola).
 *  Vai o PAR de anel, bracelete e brinco. As cartas antigas (v1.93) que ainda não foram recolhidas são apagadas e substituídas.
 *  Uma carta por personagem (o Correio é da conta). Roda uma vez só: a marca fica na tabela once_flags. */
export async function gmAstralGift() {
  const key = "gm_astral_v193b";
  try {
    const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", [key]);
    if (!f.rowCount) return;
    const gm = (process.env.GM_USER || "GM123").toLowerCase();
    const acc = (await pool.query("select id from accounts where lower(username)=$1", [gm])).rows[0];
    if (!acc) { await pool.query("delete from once_flags where id=$1", [key]); return; }   // conta ainda não existe: tenta de novo no próximo início
    await pool.query("insert into once_flags(id) values('gm_astral_v193') on conflict do nothing");   // a versão antiga não roda mais
    const del = await pool.query("delete from mail where account_id=$1 and kind='gift' and title like '✦ Conjunto Astral%' and items<>'[]'::jsonb", [acc.id]);
    const chars = (await pool.query("select name,class,level from characters where account_id=$1 order by name", [acc.id])).rows;
    for (const c of chars) {
      const cls = String(c.class), ilvl = Math.max(1, Math.min(R.MAX_LEVEL || 200, Number(c.level) || 1));
      const amp = R.schoolOf(cls) === "M" ? "a_ampm" : "a_ampe";
      const slots = ["weapon", "armor", "helmet", "boots", "ring", "ring", "bracelet", "bracelet", "earring", "earring"];   // v2.3.3: sem escudo
      const items = slots.map((sl) => {
        const it = R.astralBest(sl, cls, ilvl);
        const g = sl === "weapon" || sl === "ring" ? "w_cdmg" : sl === "bracelet" ? "a_lhpl" : sl === "earring" ? "a_lhpu" : amp;
        it.plus = R.MAXPLUS || 10; it.sl = 3; it.gm = [g, g, g];
        return { item: R.cleanItem(it) || it, qty: 1 };
      });
      await sendMail(acc.id, { kind: "gift", title: `✦ Conjunto Astral +10 — ${c.name}`,
        body: `Presente para ${c.name}: conjunto Astral +10 completo (nível ${ilvl}, com o par de anel, bracelete e brinco), 3 melhores atributos fora do engaste e 3 gemas engastadas em cada peça.`, items });
    }
    console.log(`[gm] conjunto Astral +10 enviado para ${chars.length} personagem(ns) da conta GM (${del.rowCount} carta(s) antiga(s) substituída(s))`);
  } catch (e) { console.error("gmAstralGift", e); }
}
/** v4.8: presente ÚNICO da conta GM — conjunto do VENTO (Arquipélago Celeste) completo, ★ Épico no nível máximo, +10,
 *  3 melhores atributos fora do engaste e 3 gemas em cada peça (mesma escolha do conjunto Sombrio). Uma carta por personagem. */
export async function gmWindGift() {
  const key = "gm_vento_v480";
  try {
    const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", [key]);
    if (!f.rowCount) return;
    const gm = (process.env.GM_USER || "GM123").toLowerCase();
    const acc = (await pool.query("select id from accounts where lower(username)=$1", [gm])).rows[0];
    if (!acc) { await pool.query("delete from once_flags where id=$1", [key]); return; }
    const chars = (await pool.query("select name,class from characters where account_id=$1 order by name", [acc.id])).rows;
    const ilvl = R.MAX_LEVEL || 400;
    for (const c of chars) {
      const cls = String(c.class), M = R.schoolOf(cls) === "M", wa = M ? "w_ampm" : "w_ampe", aa = M ? "a_ampm" : "a_ampe";
      const kit: [string, string[]][] = [
        ["weapon", ["w_cdmg", "w_cdmg", "w_cdmg"]], ["armor", [aa, aa, aa]], ["helmet", [aa, aa, aa]], ["boots", [aa, aa, aa]],
        ["ring", ["w_cdmg", "w_cdmg", "w_crit"]], ["ring", ["w_crit", "w_crit", wa]],
        ["bracelet", [aa, aa, aa]], ["bracelet", [aa, aa, "a_cmax"]], ["earring", ["a_cmax", "a_cmax", "a_hp"]], ["earring", ["a_hp", "a_hp", "a_hp"]]];
      const items = kit.map(([sl, g]) => { const it = R.windBest(sl, cls, ilvl); it.plus = R.MAXPLUS || 10; it.sl = 3; it.gm = g.slice(); return { item: R.cleanItem(it) || it, qty: 1 }; });
      await sendMail(acc.id, { kind: "gift", title: `🪽 Conjunto do Vento — ${c.name}`,
        body: `Presente para ${c.name}: conjunto do Vento +10 completo (nível ${ilvl}, par de anel, bracelete e brinco), o conjunto do Arquipélago Celeste — 3 melhores atributos e 3 gemas em cada peça.`, items });
    }
    console.log(`[gm] conjunto do Vento enviado para ${chars.length} personagem(ns) da conta GM`);
  } catch (e) { console.error("gmWindGift", e); }
}
/** v3.5: presente ÚNICO da conta GM — conjunto SOMBRIO completo nas 3 cores (uma carta por cor e por personagem).
 *  Peças ★ Épicas no nível máximo, +10, com os 3 melhores atributos fora do engaste e 3 gemas em cada peça, escolhidas para dar o máximo
 *  sem passar dos limites das gemas: Amp. da escola até 200, Dano Crítico até 120, Taxa Crítica até ~40, Taxa Crítica Máxima até 20 e o resto em Vida. */
export async function gmShadowGift() {
  const key = "gm_sombrio_v350";
  try {
    const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", [key]);
    if (!f.rowCount) return;
    const gm = (process.env.GM_USER || "GM123").toLowerCase();
    const acc = (await pool.query("select id from accounts where lower(username)=$1", [gm])).rows[0];
    if (!acc) { await pool.query("delete from once_flags where id=$1", [key]); return; }
    const chars = (await pool.query("select name,class from characters where account_id=$1 order by name", [acc.id])).rows;
    const ilvl = R.MAX_LEVEL || 300;
    for (const c of chars) {
      const cls = String(c.class), M = R.schoolOf(cls) === "M", wa = M ? "w_ampm" : "w_ampe", aa = M ? "a_ampm" : "a_ampe";
      const kit: [string, string[]][] = [
        ["weapon", ["w_cdmg", "w_cdmg", "w_cdmg"]], ["armor", [aa, aa, aa]], ["helmet", [aa, aa, aa]], ["boots", [aa, aa, aa]],
        ["ring", ["w_cdmg", "w_cdmg", "w_crit"]], ["ring", ["w_crit", "w_crit", wa]],
        ["bracelet", [aa, aa, aa]], ["bracelet", [aa, aa, "a_cmax"]], ["earring", ["a_cmax", "a_cmax", "a_hp"]], ["earring", ["a_hp", "a_hp", "a_hp"]]];
      for (let dc = 0; dc < R.DKC.length; dc++) {
        const items = kit.map(([sl, gm]) => { const it = R.shadowBest(sl, cls, ilvl, dc); it.plus = R.MAXPLUS || 10; it.sl = 3; it.gm = gm.slice(); return { item: R.cleanItem(it) || it, qty: 1 }; });
        await sendMail(acc.id, { kind: "gift", title: `🖤 Conjunto Sombrio (${R.DKC[dc].n}) — ${c.name}`,
          body: `Presente para ${c.name}: conjunto Sombrio +10 completo com detalhes ${R.DKC[dc].p} (nível ${ilvl}, par de anel, bracelete e brinco), 3 melhores atributos e 3 gemas em cada peça. Com a armadura Sombria a capa fica rasgada.`, items });
      }
    }
    console.log(`[gm] conjunto Sombrio (3 cores) enviado para ${chars.length} personagem(ns) da conta GM`);
  } catch (e) { console.error("gmShadowGift", e); }
}
/** v4.34.0: presente ÚNICO da conta GM — todas as fantasias de arma (e escudo) da classe de CADA personagem, uma carta por personagem. */
export async function gmWeaponSkinGift() {
  const key = "gm_fzarma_v4340";
  try {
    const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", [key]);
    if (!f.rowCount) return;
    const gm = (process.env.GM_USER || "GM123").toLowerCase();
    const acc = (await pool.query("select id from accounts where lower(username)=$1", [gm])).rows[0];
    if (!acc) { await pool.query("delete from once_flags where id=$1", [key]); return; }
    const chars = (await pool.query("select name,class from characters where account_id=$1 order by name", [acc.id])).rows;
    let sent = 0;
    for (const c of chars) {
      const items = R.FWK.filter((k: string) => R.FZS[k].cl.includes(String(c.class))).map((k: string) => ({ item: R.newFz(k), qty: 1 }));
      if (!items.length) continue;   // classe ainda sem fantasia de arma
      await sendMail(acc.id, { kind: "gift", title: `⚔️ Fantasias de arma — ${c.name}`, body: `Presente para ${c.name}: as ${items.length} fantasias de arma da classe. Receba com este personagem e clique nelas na mochila para usar.`, items });
      sent++;
    }
    console.log(`[gm] fantasias de arma enviadas para ${sent} de ${chars.length} personagem(ns) da conta GM`);
  } catch (e) { console.error("gmWeaponSkinGift", e); }
}
