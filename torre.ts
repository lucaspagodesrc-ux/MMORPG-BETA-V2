// v4.68.0: TORRE DE BRUTUS — 100 andares, sempre sozinho: cada jogador tem a sua torre (regras, monstros e prêmios em rules.js: twFloor, twClear, TW_BL...).
// Cada subida é uma instância de calabouço (def.torre) controlada aqui: nasce o andar → derrote tudo antes do tempo → prêmio → próximo andar.
// A cada 10 andares: descanso com uma bênção à escolha. A cada 20 o cenário muda (outra instância). 3 vidas por subida.
// v4.85.0: ao sair (ou cair a conexão) a subida fica guardada em c.tw.sv com o relógio parado; ao voltar, continua no mesmo andar, com o tempo, os monstros e as vidas de quando saiu.
// Ranking: andar mais alto e, no empate, o menor tempo total desde o andar 1 (tempo de luta). tw_best = de sempre; tw_rank = da semana (com prêmio).
import { pool } from "./db";
import { sendMail } from "./mail";
const R: any = require("./rules.js");
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
type Run = { base: number; used: number; bl: string[]; mobs0: any[] | null; f: number; from: number; t0: number; end: number; state: "luta" | "pausa" | "escada" | "subindo"; avis?: number; mobs: Set<any>; q: any; lives: number; secs: number; hzAt: number; opts: Map<string, any[]>; total: number; tot: Map<string, { gold: number; xp: number; dia: number; items: string[] }> };

export class Torre {
  private runs = new Map<number, Run>();
  private paidAt = 0;
  private rk: { t: number; rows: any[]; best: any[] } = { t: 0, rows: [], best: [] };
  constructor(private h: any) {
    pool.query(`create table if not exists tw_rank(wk int not null, char_id text not null, acc int not null, name text not null, cls text not null, lvl int not null, f int not null, secs int not null, at timestamptz not null default now(), primary key(wk,char_id))`)
      .then(() => pool.query(`alter table tw_rank add column if not exists tot int; create table if not exists tw_best(char_id text primary key, acc int not null, name text not null, cls text not null, lvl int not null, f int not null, tot int, at timestamptz not null default now())`))
      .then(() => pool.query("insert into once_flags(id) values('tw_best_ini') on conflict do nothing returning id"))
      .then((o: any) => o.rowCount ? pool.query(`insert into tw_best(char_id,acc,name,cls,lvl,f) select id, account_id, name, class, level, least(100,(data->'tw'->>'m')::int) from characters where data->'tw'->>'m' ~ '^[0-9]{1,3}$' and (data->'tw'->>'m')::int>0 and coalesce(data->>'gm','0') in ('0','false') on conflict do nothing`) : null)   // recordes antigos entram sem tempo
      .catch((e: any) => console.error("[torre] tabela", e));
  }
  home(s: any) { const t = s.tw && s.tw.home, n = R.NPCS.find((x: any) => x.id === "arena_a"); return t || { x: n.x, z: n.z + 3 }; }
  private send(s: any, o: any) { try { s.client.send("tw", o); } catch {} }
  private mem(inst: any): any[] { return [...inst.members].map((id: any) => this.h.sess.get(id)).filter(Boolean); }

  msg(s: any, m: any) {
    const p = this.h.state.players.get(s.client.sessionId), c = s.c; if (!p) return;
    const err = (text: string) => this.send(s, { st: "err", text });
    if (m.op === "rank") { this.rank().then((k) => this.send(s, { st: "rank", rows: k.rows, best: k.best })).catch(() => {}); return; }
    if (m.op === "bless") { const I = this.h.dg.insts.get(p.inst), r = I && this.runs.get(I.id); if (!r || (r.state !== "escada" && r.state !== "pausa")) return; const o = r.opts.get(s.client.sessionId), b = o && o[m.i | 0]; if (!b) return; r.opts.delete(s.client.sessionId); this.bless(s, b, r, I); if (r.state === "pausa") { r.end = Math.min(r.end, Date.now() + 4000); I.endsAt = r.end; this.h.dg.sendState(I); } return; }
    if (m.op !== "start") return;
    if (p.dead || p.inst || p.x > 450 || (s.pv && s.pv.mode)) return err("Saia do combate e de calabouços antes de subir a torre.");
    const npc = R.NPCS.find((n: any) => n.tabs && n.tabs.includes("torre") && Math.hypot(n.x - p.x, n.z - p.z) <= 9); if (!npc) return err("Fale com o Mestre Brutus para entrar na torre.");
    const q = this.h.state.players.get(s.client.sessionId), sv = m.cont && c.tw && c.tw.sv, f = sv ? sv.f : m.f | 0;
    if (m.cont && !sv) return err("Não há subida pausada.");
    if (!sv && !R.twStarts(c).includes(f)) return err("Você ainda não pode começar desse andar.");
    s.tw = { home: { x: q.x, z: q.z }, bl: {} }; R.twSync(c); if (c.tw.sv) delete c.tw.sv;   // cada um sobe na sua própria torre, mesmo em grupo
    const inst = this.h.dg.create(R.twDef(f)), r: Run = { f, from: sv ? sv.from : f, base: sv ? sv.base : R.twBase(c, f), used: sv ? sv.used : 0, bl: [], mobs0: sv ? sv.mobs : null, t0: 0, end: 0, state: "pausa", mobs: new Set(), q: null, lives: sv ? sv.lives : R.TW.lives, secs: 0, hzAt: 0, opts: new Map(), total: sv ? sv.tot : 0, tot: new Map() };
    this.runs.set(inst.id, r); r.tot.set(s.client.sessionId, { gold: 0, xp: 0, dia: 0, items: [] }); this.put(s, inst); inst.solo = true;
    r.end = Date.now() + (sv && sv.op ? 20_000 : 6000); inst.endsAt = r.end;
    if (sv) { const lv = r.lives; for (const id of sv.bl) { const b = R.TW_BL.find((x: any) => x.id === id); if (b) this.bless(s, b, r, inst, true); } r.lives = lv; if (sv.op) this.oferta(inst, r, f - 1); this.h.dg.say(inst, `<span style="color:#ffe28a">▶️ Subida retomada no andar <b>${f}</b>. O relógio continua de onde parou.</span>`); }
    this.h.dg.sendState(inst);
  }
  /** v4.85.0: guarda a subida como está agora (relógio parado). Sair caído conta como a vida perdida */
  guarda(s: any, inst: any, p: any) {
    const r = this.runs.get(inst.id), c = s.c; if (!r || !c.tw) return; const now = Date.now(), lives = r.lives - (p.dead ? 1 : 0); if (lives < 0) { delete c.tw.sv; return; }
    const luta = r.state === "luta", used = luta ? Math.max(0, Math.round((now - r.t0) / 1000)) : r.state === "pausa" ? r.used : 0;
    const mobs = luta ? [...r.mobs].filter((x: any) => x.m.alive).map((x: any) => [x.m.type, x.twb ? 1 : 0, Math.round(Math.max(.01, Math.min(1, x.m.hp / x.m.maxHp)) * 1000) / 1000]) : r.state === "pausa" ? r.mobs0 : null;
    c.tw.sv = { f: r.f, from: r.from, base: r.base, tot: r.total, used, lives, bl: r.bl.slice(), op: r.opts.has(s.client.sessionId) ? 1 : 0, mobs };
  }
  private oferta(inst: any, r: Run, f: number) { for (const s of this.mem(inst)) { const L = R.TW_BL.slice(), o: any[] = []; while (o.length < 3) o.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); r.opts.set(s.client.sessionId, o); this.send(s, { st: "bless", f, opts: o.map((b) => ({ i: b.i, n: b.n, d: b.d })), end: r.end }); } }
  /** põe o jogador na sala (entrada ou troca de cenário) */
  private put(s: any, inst: any) {
    const sid = s.client.sessionId, p = this.h.state.players.get(sid), st = this.h.dg.startOf(inst.def); if (!p) return;
    inst.members.add(sid); inst.emptySince = 0; inst.grp = true; p.inst = inst.id; p.dead = false; p.mt = ""; s.fly = false; p.fy = 0; p.x = st.x + rnd(-2, 2); p.z = st.z + rnd(-1, 1); s.budget = 40; s.t = s.tpAt = Date.now();
    s.client.send("dgenter", { id: inst.def.id, inst: inst.id, cx: inst.def.cx, x: p.x, z: p.z });
  }
  info(inst: any) {
    const r = this.runs.get(inst.id), q = r && r.q, left = r ? [...r.mobs].filter((x: any) => x.m.alive).length : 0, n = r ? r.mobs.size : 0;
    const text = !r ? "" : r.state === "luta" ? (q.chefe ? "👹 Derrote o CHEFE do andar!" : q.sub ? "⚔️ Derrote o subchefe e a guarda!" : "Derrote todos os monstros") : r.state === "escada" || r.state === "subindo" ? `⬆️ Suba a escada para o andar ${r.f}` : `Prepare-se para o andar ${r.f}`;
    return { id: inst.def.id, name: inst.def.name, stage: 0, total: 1, text, cur: r && r.state === "luta" ? n - left : 0, need: r && r.state === "luta" ? n : 0, maxZ: 1e9, endsAt: inst.endsAt, done: false, paused: 0, canPause: false, lv: 1, fx: r ? { tw: { f: r.f, n: R.TWN, lives: r.lives, tt: r.base + r.total, st: r.state, bl: r.state === "luta" ? 0 : 1 } } : undefined };
  }
  private floor(inst: any, r: Run, now: number) {
    const n = Math.max(1, inst.members.size), q = R.twFloor(r.f, n), cx = inst.def.cx, b = inst.def.rooms[0].b; r.q = q; r.mobs = new Set(); r.state = "luta"; r.t0 = now - r.used * 1000; r.end = Math.max(now + 3000, now + (q.secs + r.secs - r.used) * 1000); r.used = 0; const M0 = r.mobs0; r.mobs0 = null; r.hzAt = now + 6000; inst.endsAt = r.end;
    const LS: any[] = M0 ? M0.map(([t, b0, v]: any) => [t, 1, b0, v]) : q.list;   // retomada: só os que faltavam, com a vida que tinham
    for (const [t, k, boss, vida] of LS) for (let i = 0; i < k; i++) {
      let sim: any = null; for (let tr = 0; tr < 12 && !sim; tr++) sim = this.h.dg.spawnLazy(inst, t, boss ? cx : cx + rnd(b[0] + 3, b[2] - 3), boss ? b[3] - 10 : rnd(b[1] + 14, b[3] - 8), !boss || q.chefe === false);
      if (!sim) continue; const hp = q.hp * (boss && q.sub ? .55 : 1); sim.m.maxHp = Math.round(sim.m.maxHp * hp); sim.m.hp = Math.max(1, Math.round(sim.m.maxHp * (vida || 1))); sim.twb = boss ? 1 : 0; sim.atk *= q.k; sim.def *= q.k; r.mobs.add(sim); }
    this.h.dg.fx(inst, { k: "twf", f: r.f, n: R.TWN, chefe: q.chefe ? 1 : 0, sub: q.sub ? 1 : 0, nm: q.chefe || q.sub ? R.MT[q.list[q.list.length - 1][0]].n : "" });
    this.h.dg.sendState(inst);
  }
  private clear(inst: any, r: Run, now: number) {
    const secs = Math.max(1, Math.round((now - r.t0) / 1000)), f = r.f, wk = R.weekKey(now), tot = r.base + r.total + secs;
    for (const s of this.mem(inst)) {
      const { r: g, out } = R.twClear(s.c, f, secs, tot), T = r.tot.get(s.client.sessionId)!; T.gold += g.gold; T.xp += g.xp; T.dia += g.dia; T.items.push(...g.items);
      const p = this.h.state.players.get(s.client.sessionId); if (p) p.level = s.c.level;
      const got = [g.gold ? g.gold.toLocaleString("pt-BR") + " 💰" : "", g.xp ? g.xp.toLocaleString("pt-BR") + " XP" : "", g.dia ? g.dia + " 💎" : "", ...g.items].filter(Boolean).join(", ");
      out.push({ sfx: f % 10 === 0 ? "rare" : "questDone" }, { log: `<span style="color:#ffd24a">🗼 <b>Andar ${f}</b> vencido em ${secs}s (total ${R.fmtHms(tot)})${g.first ? " — <b>recorde!</b>" : ""}${got ? ": " + got : " (prêmio desta semana já recebido)"}.</span>` });
      if (g.first && f % 10 === 0) out.push({ toast: `🗼 +1% de XP e ouro para sempre! (total +${Math.round(R.twBonus(s.c) * 100)}%)` });
      this.h.touch(s); this.h.sync(s); this.h.res(s, out); this.send(s, { st: "clear", f, secs, heal: f % 10 === 0 ? 1 : .35, got: { gold: g.gold, xp: g.xp, dia: g.dia, items: g.items }, first: g.first });
      if (g.best && !s.c.gm) pool.query(`insert into tw_rank(wk,char_id,acc,name,cls,lvl,f,secs,tot) values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(wk,char_id) do update set f=excluded.f, secs=excluded.secs, tot=excluded.tot, lvl=excluded.lvl, name=excluded.name, at=now()`, [wk, s.charId, s.acc.id, s.c.name, s.c.cls, s.c.level, f, secs, tot]).catch((e: any) => console.error("[torre] ranking", e));
      if (g.rec && !s.c.gm) pool.query(`insert into tw_best(char_id,acc,name,cls,lvl,f,tot) values($1,$2,$3,$4,$5,$6,$7) on conflict(char_id) do update set f=excluded.f, tot=excluded.tot, lvl=excluded.lvl, name=excluded.name, cls=excluded.cls, at=now() where excluded.f>tw_best.f or (excluded.f=tw_best.f and (tw_best.tot is null or excluded.tot<tw_best.tot))`, [s.charId, s.acc.id, s.c.name, s.c.cls, s.c.level, f, tot]).catch((e: any) => console.error("[torre] recorde", e));
      if (g.first && f % 25 === 0) this.h.broadcast("chat", { kind: "sys", text: `🗼 ${s.c.name} venceu o andar ${f} da Torre de Brutus!` });
    }
    r.total += secs; for (const x of r.mobs) if (x.m.alive) { x.m.alive = false; x.m.hp = 0; }
    if (f >= R.TWN) { this.end(inst, r, "topo"); return; }
    r.f++;
    r.state = "escada"; r.end = now + 60_000; r.avis = 0; r.opts.clear();   // v4.74.0: a escada abre; sobe quem chegar nela (ou sozinho em 60 s)
    if (f % 10 === 0) this.oferta(inst, r, f);
    inst.endsAt = r.end; this.h.dg.sendState(inst);
  }
  private bless(s: any, b: any, r: Run, inst: any, volta = false) {
    const B = s.tw.bl; r.bl.push(b.id); for (const k in b.b) { B[k] = (B[k] || 0) + b.b[k]; this.h.addBuff(s, k, B[k], 7200); } if (b.life) r.lives++; if (b.secs) r.secs += b.secs;
    s.tw.n = (s.tw.n || []).concat(b.i); this.send(s, { st: "buff", b: B, heal: b.heal && !volta ? 1 : 0, i: b.i, n: b.n, all: s.tw.n }); if (!volta) this.h.dg.say(inst, `<span style="color:#ffe28a">✨ ${s.c.name} recebeu a bênção <b>${b.i} ${b.n}</b>.</span>`); this.h.dg.sendState(inst);
  }
  /** alguém usou "Renascer" dentro da torre: gasta uma vida do grupo */
  revived(s: any, inst: any) { const r = this.runs.get(inst.id); if (!r) return; r.lives--; if (r.lives < 0) { this.end(inst, r, "vidas"); return; } this.h.dg.say(inst, `<span style="color:#ff9a6a">💀 Você caiu e voltou. Vidas restantes: <b>${r.lives}</b>.</span>`); this.h.dg.sendState(inst); }
  /** v4.74.0: já pode subir? Todos os vivos na escada = na hora; alguém nela = o resto tem 6 s; ninguém = 60 s */
  private naEscada(inst: any, r: Run, now: number) {
    const e = R.twEsc(inst.def), V = this.h.dg.alive(inst), L = V.filter(([, p]: any) => Math.hypot(p.x - e.x, p.z - e.z) < e.r);
    if (V.length && L.length === V.length) return true;
    if (L.length && !r.avis) { r.avis = 1; r.end = Math.min(r.end, now + 6000); inst.endsAt = r.end; this.h.dg.say(inst, `<span style="color:#ffe28a">⬆️ ${this.h.sess.get(L[0][0])?.c.name || "Alguém"} chegou à escada. O grupo sobe em 6 segundos: peguem os itens!</span>`); this.h.dg.sendState(inst); }
    return now > r.end;
  }
  /** o que ficou no chão some quando o grupo sobe */
  private limpa(inst: any, now: number) { let n = 0; for (const [id, d] of [...this.h.wd]) if (d.inst === inst.id) { this.h.delDrop(id); n++; } if (n) for (const s of this.mem(inst)) this.h.pushDropsFor(s, now); }
  end(inst: any, r: Run, why: string) {
    const last = r.f - (why === "topo" ? 0 : 1);
    for (const s of this.mem(inst)) { if (why !== "erro" && s.c.tw) delete s.c.tw.sv; this.clean(s); this.send(s, { st: "end", why, from: r.from, to: last, tt: r.base + r.total, secs: r.total, tot: r.tot.get(s.client.sessionId), m: s.c.tw.m }); }
    this.runs.delete(inst.id); this.h.dg.close(inst, ""); for (const s of this.h.sess.values()) if (s.tw && s.tw.out) delete s.tw;
  }
  private clean(s: any) { for (const k in (s.tw && s.tw.bl) || {}) delete s.buffs[k]; if (s.tw) s.tw.out = 1; this.send(s, { st: "buff", b: {}, off: 1 }); }
  tick(now: number) {
    for (const [id, r] of [...this.runs]) {
      const inst = this.h.dg.insts.get(id); if (!inst) { this.runs.delete(id); continue; }
      for (const s of this.h.sess.values()) if (s.tw && !s.tw.out && !this.h.state.players.get(s.client.sessionId)?.inst && r.tot.has(s.client.sessionId) && !inst.members.has(s.client.sessionId)) { this.clean(s); this.send(s, { st: "end", why: "saiu", from: r.from, to: r.f - 1, sv: s.c.tw && s.c.tw.sv ? 1 : 0, secs: r.total, tot: r.tot.get(s.client.sessionId), m: s.c.tw.m }); delete s.tw; }
      if (!inst.members.size) { this.runs.delete(id); this.h.dg.close(inst, ""); continue; }
      for (const s of this.mem(inst)) { const p = this.h.state.players.get(s.client.sessionId); if (p && p.inst === id) this.guarda(s, inst, p); }   // cópia viva: sobrevive a queda de conexão e a reinício do servidor
      try {
        if (r.state === "luta") {
          if (![...r.mobs].some((x) => x.m.alive)) { this.clear(inst, r, now); continue; }
          if (now > r.end) { this.end(inst, r, "tempo"); continue; }
          for (const x of r.mobs) if (x.m.alive && !x.aggro && now - r.t0 > 5000) { const who = this.h.dg.alive(inst); if (who.length) x.aggro = who[Math.floor(Math.random() * who.length)][0]; }
          if ((r.q.chefe || r.f > 60) && now > r.hzAt) {                       // chefes (e andares altos): círculos de aviso no chão
            r.hzAt = now + (r.q.chefe ? 5500 : 9000); const who = this.h.dg.alive(inst), src = [...r.mobs].filter((x) => x.m.alive).sort((a, b) => b.atk - a.atk)[0];
            if (src) for (const [, p] of who) for (let i = 0; i < (r.q.chefe ? 2 : 1); i++) this.h.sim.areaHit(src, p.x + rnd(-3, 3), p.z + rnd(-3, 3), 3.2, 1.3, 1700, inst.def.col); }
          if (Math.floor(now / 1000) % 2 === 0) this.h.dg.sendState(inst);
        } else if (r.state === "escada" && !this.naEscada(inst, r, now)) {
          if (Math.floor(now / 1000) % 2 === 0) this.h.dg.sendState(inst);
        } else if (r.state === "escada") { r.state = "subindo"; r.end = now + 1100; for (const s of this.mem(inst)) this.send(s, { st: "sobe", f: r.f, n: R.TWN }); this.h.dg.sendState(inst);
        } else if (now > r.end) {
          this.limpa(inst, now);
          for (const [sid, o] of r.opts) { const s = this.h.sess.get(sid); if (s && s.tw) this.bless(s, o[0], r, inst); } r.opts.clear();
          const d = R.twDef(r.f); let I = inst;
          if (d.id !== inst.def.id) { I = this.h.dg.create(d); this.runs.delete(id); this.runs.set(I.id, r); const L = this.mem(inst); inst.members.clear(); for (const s of L) this.put(s, I); this.h.dg.close(inst, ""); }
          else if (r.f > r.from) for (const s of this.mem(inst)) { const sid = s.client.sessionId, p = this.h.state.players.get(sid), st = this.h.dg.startOf(inst.def); if (!p) continue; p.x = st.x + rnd(-2, 2); p.z = st.z + rnd(-1, 1); p.mt = ""; s.budget = 40; s.t = s.tpAt = now; this.send(s, { st: "pos", x: p.x, z: p.z, f: r.f }); }
          this.floor(I, r, now);
        }
      } catch (e) { console.error("[torre]", e); this.end(inst, r, "erro"); }
    }
    if (now - this.paidAt > 60_000) { this.paidAt = now; this.pay(now).catch((e) => console.error("[torre] prêmio", e)); }
  }
  /** semana virou: os 10 primeiros recebem ouro pelo Correio (uma vez só) */
  private async pay(now: number) {
    const wk = R.weekKey(now) - 1, any = await pool.query("select 1 from tw_rank where wk=$1 limit 1", [wk]); if (!any.rowCount) return;
    const o = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", ["tw_pay_" + wk]); if (!o.rowCount) return;
    const q = await pool.query("select * from tw_rank where wk=$1 order by f desc, coalesce(tot,secs) asc, at asc limit 10", [wk]);
    for (let i = 0; i < q.rows.length; i++) { const x = q.rows[i]; await sendMail(x.acc, { kind: "gift", title: `🗼 Torre de Brutus: ${i + 1}º lugar da semana`, body: `${x.name} chegou ao andar ${x.f}. Parabéns!`, gold: R.TW.prize[i] * 1e6 }); }
    console.log("[torre] prêmios da semana", wk, q.rows.length);
  }
  private async rank() {
    if (Date.now() - this.rk.t < 15_000) return this.rk;
    const q = await pool.query("select name n, cls, lvl lv, f, tot s from tw_rank where wk=$1 order by f desc, coalesce(tot,secs) asc, at asc limit 10", [R.weekKey(Date.now())]);
    const b = await pool.query("select name n, cls, lvl lv, f, tot s from tw_best order by f desc, tot asc nulls last, at asc limit 20");
    return (this.rk = { t: Date.now(), rows: q.rows, best: b.rows });
  }
}
