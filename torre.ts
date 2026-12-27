// v4.68.0: TORRE DE BRUTUS — 100 andares, sozinho ou em grupo (regras, monstros e prêmios em rules.js: twFloor, twClear, TW_BL...).
// Cada subida é uma instância de calabouço (def.torre) controlada aqui: nasce o andar → derrote tudo antes do tempo → prêmio → próximo andar.
// A cada 10 andares: descanso com uma bênção à escolha. A cada 20 o cenário muda (outra instância, mesmo grupo). Vidas do grupo: 3 + 1 por membro extra.
import { pool } from "./db";
import { sendMail } from "./mail";
const R: any = require("./rules.js");
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
type Run = { f: number; from: number; t0: number; end: number; state: "luta" | "pausa" | "escada" | "subindo"; avis?: number; mobs: Set<any>; q: any; lives: number; secs: number; hzAt: number; opts: Map<string, any[]>; total: number; tot: Map<string, { gold: number; xp: number; dia: number; items: string[] }> };

export class Torre {
  private runs = new Map<number, Run>();
  private paidAt = 0;
  private rk: { t: number; rows: any[] } = { t: 0, rows: [] };
  constructor(private h: any) {
    pool.query(`create table if not exists tw_rank(wk int not null, char_id text not null, acc int not null, name text not null, cls text not null, lvl int not null, f int not null, secs int not null, at timestamptz not null default now(), primary key(wk,char_id))`).catch((e: any) => console.error("[torre] tabela", e));
  }
  home(s: any) { const t = s.tw && s.tw.home, n = R.NPCS.find((x: any) => x.id === "arena_a"); return t || { x: n.x, z: n.z + 3 }; }
  private send(s: any, o: any) { try { s.client.send("tw", o); } catch {} }
  private mem(inst: any): any[] { return [...inst.members].map((id: any) => this.h.sess.get(id)).filter(Boolean); }

  msg(s: any, m: any) {
    const p = this.h.state.players.get(s.client.sessionId), c = s.c; if (!p) return;
    const err = (text: string) => this.send(s, { st: "err", text });
    if (m.op === "rank") { this.rank().then((rows) => this.send(s, { st: "rank", rows })).catch(() => {}); return; }
    if (m.op === "bless") { const I = this.h.dg.insts.get(p.inst), r = I && this.runs.get(I.id); if (!r || r.state !== "escada") return; const o = r.opts.get(s.client.sessionId), b = o && o[m.i | 0]; if (!b) return; r.opts.delete(s.client.sessionId); this.bless(s, b, r, I); return; }
    if (m.op !== "start") return;
    if (p.dead || p.inst || p.x > 450 || (s.pv && s.pv.mode)) return err("Saia do combate e de calabouços antes de subir a torre.");
    const npc = R.NPCS.find((n: any) => n.tabs && n.tabs.includes("torre") && Math.hypot(n.x - p.x, n.z - p.z) <= 9); if (!npc) return err("Fale com o Mestre Brutus para entrar na torre.");
    const team = [s], pt = this.h.partyOf(s);
    if (pt && pt.members.length > 1) {
      if (pt.leader !== s.client.sessionId) return err("Só o líder do grupo pode começar a subida.");
      for (const id of pt.members) { const o = this.h.sess.get(id), q = this.h.state.players.get(id); if (!o || o === s || !q || q.dead || q.inst || (o.pv && o.pv.mode) || Math.hypot(q.x - p.x, q.z - p.z) > R.TW.near) continue; team.push(o); }
    }
    const f = m.f | 0, lim = Math.min(...team.map((o) => Math.max(...R.twStarts(o.c)))); if (!R.twStarts(c).includes(f) || f > lim) return err(team.length > 1 && f > lim ? `Alguém do grupo só pode começar até o andar ${lim}.` : "Você ainda não pode começar desse andar.");
    for (const o of team) { const q = this.h.state.players.get(o.client.sessionId); o.tw = { home: { x: q.x, z: q.z }, bl: {} }; R.twSync(o.c); }
    const inst = this.h.dg.create(R.twDef(f)), r: Run = { f, from: f, t0: 0, end: 0, state: "pausa", mobs: new Set(), q: null, lives: R.TW.lives + team.length - 1, secs: 0, hzAt: 0, opts: new Map(), total: 0, tot: new Map() };
    this.runs.set(inst.id, r); for (const o of team) { r.tot.set(o.client.sessionId, { gold: 0, xp: 0, dia: 0, items: [] }); this.put(o, inst); }
    r.end = Date.now() + 6000; inst.endsAt = r.end; this.h.dg.sendState(inst);
  }
  /** põe o jogador na sala (entrada ou troca de cenário) */
  private put(s: any, inst: any) {
    const sid = s.client.sessionId, p = this.h.state.players.get(sid), st = this.h.dg.startOf(inst.def); if (!p) return;
    inst.members.add(sid); inst.emptySince = 0; inst.grp = true; p.inst = inst.id; p.dead = false; p.mt = ""; s.fly = false; p.fy = 0; p.x = st.x + rnd(-2, 2); p.z = st.z + rnd(-1, 1); s.budget = 40; s.t = s.tpAt = Date.now();
    s.client.send("dgenter", { id: inst.def.id, inst: inst.id, cx: inst.def.cx, x: p.x, z: p.z });
  }
  info(inst: any) {
    const r = this.runs.get(inst.id), q = r && r.q, left = r ? [...r.mobs].filter((x: any) => x.m.alive).length : 0, n = r ? r.mobs.size : 0;
    const text = !r ? "" : r.state === "luta" ? (q.chefe ? "👹 Derrote o CHEFE do andar!" : q.sub ? "⚔️ Derrote o subchefe e a guarda!" : "Derrote todos os monstros") : r.state === "escada" || r.state === "subindo" ? `⬆️ Suba a escada para o andar ${r.f}` : `Prepare-se para o andar ${r.f}`;
    return { id: inst.def.id, name: inst.def.name, stage: 0, total: 1, text, cur: r && r.state === "luta" ? n - left : 0, need: r && r.state === "luta" ? n : 0, maxZ: 1e9, endsAt: inst.endsAt, done: false, paused: 0, canPause: false, lv: 1, fx: r ? { tw: { f: r.f, n: R.TWN, lives: r.lives, st: r.state, bl: r.state === "luta" ? 0 : 1 } } : undefined };
  }
  private floor(inst: any, r: Run, now: number) {
    const n = Math.max(1, inst.members.size), q = R.twFloor(r.f, n), cx = inst.def.cx, b = inst.def.rooms[0].b; r.q = q; r.mobs = new Set(); r.state = "luta"; r.t0 = now; r.end = now + (q.secs + r.secs) * 1000; r.hzAt = now + 6000; inst.endsAt = r.end;
    for (const [t, k, boss] of q.list) for (let i = 0; i < k; i++) {
      let sim: any = null; for (let tr = 0; tr < 12 && !sim; tr++) sim = this.h.dg.spawnLazy(inst, t, boss ? cx : cx + rnd(b[0] + 3, b[2] - 3), boss ? b[3] - 10 : rnd(b[1] + 14, b[3] - 8), !boss || q.chefe === false);
      if (!sim) continue; const hp = q.hp * (boss && q.sub ? .55 : 1); sim.m.maxHp = Math.round(sim.m.maxHp * hp); sim.m.hp = sim.m.maxHp; sim.atk *= q.k; sim.def *= q.k; r.mobs.add(sim); }
    this.h.dg.fx(inst, { k: "twf", f: r.f, n: R.TWN, chefe: q.chefe ? 1 : 0, sub: q.sub ? 1 : 0, nm: q.chefe || q.sub ? R.MT[q.list[q.list.length - 1][0]].n : "" });
    this.h.dg.sendState(inst);
  }
  private clear(inst: any, r: Run, now: number) {
    const secs = Math.max(1, Math.round((now - r.t0) / 1000)), f = r.f, wk = R.weekKey(now);
    for (const s of this.mem(inst)) {
      const { r: g, out } = R.twClear(s.c, f, secs), T = r.tot.get(s.client.sessionId)!; T.gold += g.gold; T.xp += g.xp; T.dia += g.dia; T.items.push(...g.items);
      const p = this.h.state.players.get(s.client.sessionId); if (p) p.level = s.c.level;
      const got = [g.gold ? g.gold.toLocaleString("pt-BR") + " 💰" : "", g.xp ? g.xp.toLocaleString("pt-BR") + " XP" : "", g.dia ? g.dia + " 💎" : "", ...g.items].filter(Boolean).join(", ");
      out.push({ sfx: f % 10 === 0 ? "rare" : "questDone" }, { log: `<span style="color:#ffd24a">🗼 <b>Andar ${f}</b> vencido em ${secs}s${g.first ? " — <b>recorde!</b>" : ""}${got ? ": " + got : " (prêmio desta semana já recebido)"}.</span>` });
      if (g.first && f % 10 === 0) out.push({ toast: `🗼 +1% de XP e ouro para sempre! (total +${Math.round(R.twBonus(s.c) * 100)}%)` });
      this.h.touch(s); this.h.sync(s); this.h.res(s, out); this.send(s, { st: "clear", f, secs, heal: f % 10 === 0 ? 1 : .35, got: { gold: g.gold, xp: g.xp, dia: g.dia, items: g.items }, first: g.first });
      if (g.best && !s.c.gm) pool.query(`insert into tw_rank(wk,char_id,acc,name,cls,lvl,f,secs) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(wk,char_id) do update set f=excluded.f, secs=excluded.secs, lvl=excluded.lvl, name=excluded.name, at=now()`, [wk, s.charId, s.acc.id, s.c.name, s.c.cls, s.c.level, f, secs]).catch((e: any) => console.error("[torre] ranking", e));
      if (g.first && f % 25 === 0) this.h.broadcast("chat", { kind: "sys", text: `🗼 ${s.c.name} venceu o andar ${f} da Torre de Brutus!` });
    }
    r.total += secs; for (const x of r.mobs) if (x.m.alive) { x.m.alive = false; x.m.hp = 0; }
    if (f >= R.TWN) { this.end(inst, r, "topo"); return; }
    r.f++;
    r.state = "escada"; r.end = now + 60_000; r.avis = 0; r.opts.clear();   // v4.74.0: a escada abre; sobe quem chegar nela (ou sozinho em 60 s)
    if (f % 10 === 0) { for (const s of this.mem(inst)) { const L = R.TW_BL.slice(), o: any[] = []; while (o.length < 3) o.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); r.opts.set(s.client.sessionId, o); this.send(s, { st: "bless", f, opts: o.map((b) => ({ i: b.i, n: b.n, d: b.d })), end: r.end }); } }
    inst.endsAt = r.end; this.h.dg.sendState(inst);
  }
  private bless(s: any, b: any, r: Run, inst: any) {
    const B = s.tw.bl; for (const k in b.b) { B[k] = (B[k] || 0) + b.b[k]; this.h.addBuff(s, k, B[k], 7200); } if (b.life) r.lives++; if (b.secs) r.secs += b.secs;
    s.tw.n = (s.tw.n || []).concat(b.i); this.send(s, { st: "buff", b: B, heal: b.heal ? 1 : 0, i: b.i, n: b.n, all: s.tw.n }); this.h.dg.say(inst, `<span style="color:#ffe28a">✨ ${s.c.name} recebeu a bênção <b>${b.i} ${b.n}</b>.</span>`); this.h.dg.sendState(inst);
  }
  /** alguém usou "Renascer" dentro da torre: gasta uma vida do grupo */
  revived(s: any, inst: any) { const r = this.runs.get(inst.id); if (!r) return; r.lives--; if (r.lives < 0) { this.end(inst, r, "vidas"); return; } this.h.dg.say(inst, `<span style="color:#ff9a6a">💀 ${s.c.name} caiu e voltou. Vidas restantes: <b>${r.lives}</b>.</span>`); this.h.dg.sendState(inst); }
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
    for (const s of this.mem(inst)) { this.clean(s); this.send(s, { st: "end", why, from: r.from, to: last, secs: r.total, tot: r.tot.get(s.client.sessionId), m: s.c.tw.m }); }
    this.runs.delete(inst.id); this.h.dg.close(inst, ""); for (const s of this.h.sess.values()) if (s.tw && s.tw.out) delete s.tw;
  }
  private clean(s: any) { for (const k in (s.tw && s.tw.bl) || {}) delete s.buffs[k]; if (s.tw) s.tw.out = 1; this.send(s, { st: "buff", b: {}, off: 1 }); }
  tick(now: number) {
    for (const [id, r] of [...this.runs]) {
      const inst = this.h.dg.insts.get(id); if (!inst) { this.runs.delete(id); continue; }
      for (const s of this.h.sess.values()) if (s.tw && !s.tw.out && !this.h.state.players.get(s.client.sessionId)?.inst && r.tot.has(s.client.sessionId) && !inst.members.has(s.client.sessionId)) { this.clean(s); this.send(s, { st: "end", why: "saiu", from: r.from, to: r.f - 1, secs: r.total, tot: r.tot.get(s.client.sessionId), m: s.c.tw.m }); delete s.tw; }
      if (!inst.members.size) { this.runs.delete(id); this.h.dg.close(inst, ""); continue; }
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
    const q = await pool.query("select * from tw_rank where wk=$1 order by f desc, secs asc, at asc limit 10", [wk]);
    for (let i = 0; i < q.rows.length; i++) { const x = q.rows[i]; await sendMail(x.acc, { kind: "gift", title: `🗼 Torre de Brutus: ${i + 1}º lugar da semana`, body: `${x.name} chegou ao andar ${x.f}. Parabéns!`, gold: R.TW.prize[i] * 1e6 }); }
    console.log("[torre] prêmios da semana", wk, q.rows.length);
  }
  private async rank() { if (Date.now() - this.rk.t < 15_000) return this.rk.rows; const q = await pool.query("select name n, cls, lvl lv, f, secs s from tw_rank where wk=$1 order by f desc, secs asc, at asc limit 10", [R.weekKey(Date.now())]); this.rk = { t: Date.now(), rows: q.rows }; return q.rows; }
}
