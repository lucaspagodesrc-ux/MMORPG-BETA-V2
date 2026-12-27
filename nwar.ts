// v4.11.0: GUERRA DAS NAÇÕES — arena estilo MOBA (até 15 × 15), a cada 4 horas.
// Mapa separado (x > 2600, R.NW). Cada nação nasce na sua base inicial (muros + 3 portas de energia), espera 60 s e sai pelas portas.
// Três rotas (topo/Nevasca, meio/Solara, baixo/Vulcânia) com bases neutras: guardião (chefe do bioma) + cristal.
// O cristal só leva dano depois que o guardião cai; destruído, qualquer nação conquista o cristal quebrado (15 s parado ao lado).
// A nação dona renasce o guardião (com as cores dela) e pode criar um ponto de renascimento ali.
// Vence quem destruir e conquistar o cristal da base inicial inimiga (ou quem tiver mais bases quando acabar a 1 hora).
// Guardiões, cristais e portas são monstros do MonsterSim (inst 0, ids R.NW.id0+n): o código das habilidades já sabe bater neles.
import { pool } from "./db";
import { BOTS } from "./bots";
import { sendMail, mailNotify } from "./mail";
const R: any = require("./rules.js");
const NW = R.NW;
const now = () => Date.now();
const ID0 = NW.id0;
const MINLV = Number(process.env.NW_MINLV) || NW.minLv, HPX = Number(process.env.NW_HPX) || 1, LEN = Number(process.env.NW_LEN) || NW.len;   // NW_MINLV / NW_HPX / NW_LEN: só para testes locais

type Ch = { sid: string; nat: number; t0: number; k: string; ms: number };
type Base = { id: number; own: number; crys: any; gds: any[]; rp: boolean; chs: Record<number, Ch | null> };   /* v4.11.2: uma conquista por nação ao mesmo tempo (as duas podem disputar) */
type Part = { sid: string; cid: string; acc: number; name: string; cls: string; lv: number; nat: number; bot: boolean; home: { x: number; z: number };
  gd: number; pd: number; pts: number; k: number; d: number; gk: number; caps: number; rs: number; pick: number; left: boolean; at: number; lane?: string };

export class NWar {
  ph: "idle" | "wait" | "play" | "end" = "idle";
  t0 = 0; openAt = 0; endAt = 0; nextAt = 0; seq = 0; L = 60; win = 0; why = "";
  bases: Base[] = []; gates: any[] = [];
  parts = new Map<string, Part>();
  filled = false; sendAt = 0; annAt = 0; dirty = true; bonusNat = 0; bonusAt = 0; force = false; endedAt = 0;
  constructor(private room: any) { this.nextAt = R.nwStartOf(now()) + NW.every; this.loadBonus(); }

  /* ---------- utilidades ---------- */
  private S(sid: string) { return this.room.sess.get(sid); }
  private P(sid: string) { return this.room.state.players.get(sid); }
  private sys(s: any, text: string) { s?.client.send("chat", { kind: "sys", text }); }
  private all(text: string) { this.room.broadcast("chat", { kind: "sys", text }); }
  private toParts(type: string, msg: any) { for (const sid of this.parts.keys()) { const pt = this.parts.get(sid)!; if (!pt.left) this.S(sid)?.client.send(type, msg); } }
  private feed(text: string) { this.toParts("nw", { st: "feed", text }); }
  inMatch(sid: string) { const pt = this.parts.get(sid); return !!pt && !pt.left && this.ph !== "idle"; }
  private alive(m: any) { return !!m && m.m.alive; }
  private abs(b: any) { return { x: NW.x + b.x, z: NW.z + b.z }; }
  private natName(n: number) { const N = R.NATIONS[n]; return N ? N.i + " " + N.n : "Neutra"; }
  private team(n: number) { let k = 0; for (const p of this.parts.values()) if (!p.left && p.nat === n) k++; return k; }

  /* ---------- bônus do fim de semana (+20% de XP) ---------- */
  async loadBonus() {
    try {
      await pool.query("create table if not exists nw_wins(wk int not null, nat int not null, wins int not null default 0, primary key(wk, nat))");
      const wk = R.weekKey(now()) - 1, r = (await pool.query("select nat, wins from nw_wins where wk=$1 order by wins desc", [wk])).rows;
      this.bonusNat = r.length && r[0].wins > 0 && !(r[1] && r[1].wins === r[0].wins) ? r[0].nat : 0;
    } catch (e) { console.error("[nw] bônus", e); }
    this.bonusAt = now() + 10 * 60_000;
  }
  xpK(s: any) { return this.bonusNat && s && s.c && s.c.nat === this.bonusNat ? 1 + NW.xpBonus : 1; }

  /* ---------- monstros da guerra ---------- */
  private mk(type: string, x: number, z: number, st: { hp: number; atk: number; def: number; lv: number }, extra: any) {
    const sim = this.room.sim, s = sim.addDynamic(type, x, z, 0, 0); sim.removeOne(s);
    const id = ID0 + (++this.seq % 900000); s.m.id = id; s.m.inst = 0; s.noResp = true; s.m.alive = true;
    s.m.maxHp = Math.max(1, Math.round(st.hp * HPX)); s.m.hp = s.m.maxHp; s.atk = st.atk; s.def = st.def; s.m.lvl = Math.min(255, st.lv); s.sx = x; s.sz = z; s.zone = { x, z, r: 0 };
    Object.assign(s, extra); sim.list.push(s); sim.byId.set(id, s); sim.mons.set(String(id), s.m);
    return s;
  }
  private kill(s: any) { if (!s) return; s.m.alive = false; s.m.hp = 0; this.room.sim.removeOne(s); }
  private spawnGuards(b: Base) {
    const B = NW.BASES[b.id], pos = B.home ? NW.GPOS[b.id] : [NW.GOFF.map((v: number) => v * (B.z > B.x ? -1 : 1))];
    b.gds = pos.map((o: number[]) => this.mk(R.nwType(B.k, b.own), NW.x + B.x + o[0], NW.z + B.z + o[1], R.nwStats("g", B.m, this.L), { nwb: b.id, nwk: "g" }));
    if (b.crys) b.crys.immune = true;
  }
  private spawnCrys(b: Base) { const B = NW.BASES[b.id]; b.crys = this.mk(R.nwType("crys", b.own), NW.x + B.x, NW.z + B.z, R.nwStats("crys", B.m, this.L), { nwb: b.id, nwk: "c" }); }
  state(b: Base) { return b.gds.some((g) => this.alive(g)) ? "g" : this.alive(b.crys) ? "c" : "b"; }

  /* ---------- início / fim ---------- */
  open(t: number, forced = false) {
    this.clear();
    const lv: number[] = []; for (const s of this.room.sess.values()) if (s.c && s.c.nat && !s.c.gm && s.c.level >= MINLV) lv.push(Math.min(R.MAX_LEVEL || 200, s.c.level));
    lv.sort((a, b) => b - a); const top = lv.slice(0, NW.team * 2);
    this.L = Math.max(MINLV, Math.round(top.length ? top.reduce((a, b) => a + b, 0) / top.length : 60));
    this.ph = "wait"; this.t0 = t; this.openAt = t + NW.wait; this.endAt = this.openAt + LEN; this.filled = false; this.win = 0; this.why = ""; this.force = forced;
    for (const B of NW.BASES) { const b: Base = { id: B.id, own: B.home || 0, crys: null, gds: [], rp: false, chs: {} }; this.bases.push(b); this.spawnCrys(b); this.spawnGuards(b); }
    for (const g of NW.GATES) this.gates.push(this.mk(R.nwType("gate", g.nat), NW.x + g.x, NW.z + g.z, R.nwStats("gate", 1, this.L), { nwg: g.id, nwk: "d" }));
    this.all(`⚔️ A GUERRA DAS NAÇÕES começou! Até ${NW.team} jogadores de cada nação (nível ${NW.minLv}+). As inscrições ficam abertas por ${Math.round(NW.join / 60000)} minutos — clique no aviso no alto da tela para entrar.`);
    this.room.broadcast("nw", { st: "open", left: NW.join });
    console.log(`[nw] guerra aberta (nível médio ${this.L})`);
  }
  private clear() {
    for (const b of this.bases) { this.kill(b.crys); for (const g of b.gds) this.kill(g); }
    for (const g of this.gates) this.kill(g);
    this.bases = []; this.gates = []; this.parts.clear(); this.ph = "idle";
  }
  private score(n: number) { let k = 0; for (const b of this.bases) if (b.own === n && !NW.BASES[b.id].home) k++; return k; }
  private finish(win: number, why: string) {
    if (this.ph !== "play" && this.ph !== "wait") return;
    this.ph = "end"; this.win = win; this.why = why; this.endedAt = now();
    for (const b of this.bases) b.chs = {};
    const rank = [...this.parts.values()].map((p) => ({ n: p.name, c: p.cls, l: p.lv, nt: p.nat, p: Math.floor(p.pts), k: p.k, d: p.d, gk: p.gk, cp: p.caps, gd: Math.round(p.gd), pd: Math.round(p.pd), b: p.bot ? 1 : 0, me: p.sid, acc: p.acc, pr: 0 }))
      .sort((a, b) => b.p - a.p || b.k - a.k);
    /* prêmio em ouro para os 5 primeiros (pelo Correio; precisa ter feito pontos). Partida encerrada pelo GM não premia. */
    const paid = why !== "encerrada pelo GM";
    rank.forEach((r: any, i: number) => { const g = NW.prize[i]; if (!g || r.p <= 0 || !paid) return; r.pr = g;
      sendMail(r.acc, { kind: "nw", title: `⚔️ Guerra das Nações — ${i + 1}º lugar`, body: `Você ficou em ${i + 1}º lugar na Guerra das Nações com ${r.p} pontos. Prêmio: ${(g / 1e6).toLocaleString("pt-BR")} milhões de ouro.`, gold: g })
        .then(() => mailNotify(this.room, r.acc)).catch((e: any) => console.error("[nw] prêmio", e)); });
    for (const r of rank as any[]) delete r.acc;
    for (const p of this.parts.values()) if (!p.left) this.S(p.sid)?.client.send("nw", { st: "end", win, why, rank: rank.map((r) => ({ ...r, me: r.me === p.sid ? 1 : 0 })), sc: { 1: this.score(1), 2: this.score(2) } });
    this.all(win ? `⚔️ Guerra das Nações: vitória de ${this.natName(win)}! (${why})` : `⚔️ Guerra das Nações terminou empatada (${why}).`);
    { const top = rank.filter((r: any) => r.pr).map((r: any, i: number) => `${i + 1}º ${R.NATIONS[r.nt].i} ${r.n} (${(r.pr / 1e6).toLocaleString("pt-BR")} mi)`); if (top.length) this.all("🏆 Prêmios da guerra (pelo Correio): " + top.join(" • ")); }
    if (win && R.nwWeekend(now())) pool.query("insert into nw_wins(wk,nat,wins) values($1,$2,1) on conflict (wk,nat) do update set wins=nw_wins.wins+1", [R.weekKey(now()), win]).catch((e: any) => console.error("[nw] vitória", e));
    console.log(`[nw] fim: ${win ? this.natName(win) : "empate"} (${why})`);
    this.close();   /* v4.11.2: acabou = todos saem na hora (o ranking continua aberto na tela) */
  }
  private close() {
    for (const p of [...this.parts.values()]) if (!p.left) this.out(p, true);
    this.clear(); this.dirty = true;
  }

  /* ---------- entrar / sair ---------- */
  joinErr(s: any): string {
    const sid = s.client.sessionId, p = this.P(sid);
    if (this.ph !== "wait" && this.ph !== "play") return "Não há Guerra das Nações aberta agora.";
    if (now() > this.t0 + NW.join) return "As inscrições desta guerra já fecharam.";
    if (!p || p.dead) return "Você está caído.";
    if (!s.c.nat) return "Só quem jurou lealdade a uma nação pode lutar na guerra (fale com o Arauto das Nações).";
    if (s.c.level < MINLV) return `A Guerra das Nações exige nível ${MINLV}.`;
    if (p.inst) return "Saia do calabouço primeiro.";
    if (s.pv && (s.pv.mode === "duel" || s.pv.mode === "arena")) return "Termine o duelo (ou saia da Arena PK) primeiro.";
    if (this.parts.has(sid) && !this.parts.get(sid)!.left) return "Você já está na guerra.";
    return "";
  }
  join(s: any, bot = false): string {
    const err = this.joinErr(s); if (err) return err;
    const sid = s.client.sessionId, p = this.P(sid), nat = s.c.nat;
    if (this.team(nat) >= NW.team) {                                     // lotado: um jogador de verdade toma o lugar de um bot da nação
      if (bot) return "lotado";
      const b = [...this.parts.values()].find((q) => !q.left && q.bot && q.nat === nat); if (!b) return `A ${R.NATIONS[nat].n} já tem ${NW.team} guerreiros nesta partida.`;
      this.out(b, true);
    }
    const old = this.parts.get(sid);
    const pt: Part = old || { sid, cid: s.charId, acc: s.acc.id, name: s.c.name, cls: s.c.cls, lv: s.c.level, nat, bot, home: { x: p.x, z: p.z }, gd: 0, pd: 0, pts: 0, k: 0, d: 0, gk: 0, caps: 0, rs: 0, pick: 0, left: false, at: now() };
    if (old) { old.left = false; old.home = { x: p.x, z: p.z }; old.at = now(); }
    if (s.c.nwb) { delete s.c.nwb; s.d = null; this.room.sync(s); }
    this.parts.set(sid, pt);
    if (s.pv && s.pv.mode === "war") { s.pv.mode = ""; this.room.pvp.war.delete(sid); }
    const sp = NW.SPAWN[nat][Math.floor(Math.random() * 2)];
    p.x = NW.x + sp.x + (Math.random() - 0.5) * 3; p.z = NW.z + sp.z + (Math.random() - 0.5) * 3; p.mt = ""; s.budget = 20; s.t = s.tpAt = now();
    (this.room as any).clearWard?.(s, "nw");
    if (bot) pt.lane = this.laneFor(nat);
    s.client.send("nw", { st: "in", lane: pt.lane || "", x: p.x, z: p.z, nat, ...this.info(), me: this.mine(pt), shop: NW.wait });
    this.feed(`${R.NATIONS[nat].i} ${s.c.name} entrou na guerra.`);
    this.dirty = true; return "";
  }
  /** sai da partida (desistiu, acabou ou foi trocado por um jogador): volta para onde estava */
  out(pt: Part, quiet = false) {
    const s = this.S(pt.sid), p = this.P(pt.sid); pt.left = true; this.dirty = true;
    for (const b of this.bases) for (const n in b.chs) if (b.chs[n] && b.chs[n]!.sid === pt.sid) b.chs[n] = null;
    if (!s || !p) return;
    const h = pt.home && pt.home.x <= 2600 ? pt.home : { x: 6, z: -15 };
    p.dead = false; p.x = h.x; p.z = h.z; s.budget = 20; s.t = s.tpAt = now();
    if (s.pv) { s.pv.rs = 0; s.pv.zero = 0; }
    if (s.c.nwb) { delete s.c.nwb; s.d = null; this.room.touch(s); this.room.sync(s); }
    s.client.send("nw", { st: "out", x: h.x, z: h.z });
    if (!quiet) this.sys(s, "⚔️ Você saiu da Guerra das Nações.");
  }
  leaveGame(s: any) { const pt = this.parts.get(s.client.sessionId); if (pt && !pt.left) this.out(pt, true); }

  /** rota com menos gente da nação (o meio leva um pouco mais: tem 3 bases e o Templo Central) */
  laneFor(nat: number) {
    const n: Record<string, number> = { top: 0, mid: 0, bot: 0 }, w: Record<string, number> = { top: 1, mid: 1.4, bot: 1 };
    for (const p of this.parts.values()) if (!p.left && p.nat === nat && p.lane) n[p.lane]++;
    let best = "mid", bs = 1e9; for (const k of ["mid", "top", "bot"]) { const v = n[k] / w[k]; if (v < bs) { bs = v; best = k; } } return best;
  }
  /** bot pede outra rota (a dele já está toda dominada): manda para a que mais precisa */
  relane(s: any, from: string) {
    const pt = this.parts.get(s.client.sessionId); if (!pt || pt.left) return;
    const need: Record<string, number> = { top: 0, mid: 0, bot: 0 };
    for (const k of ["top", "mid", "bot"]) for (const i of NW.LANE_BASES[k]) { const b = this.bases[i]; if (b && (b.own !== pt.nat || this.state(b) !== "g")) need[k] += 1; }
    const cnt: Record<string, number> = { top: 0, mid: 0, bot: 0 }; for (const p of this.parts.values()) if (!p.left && p.nat === pt.nat && p.lane) cnt[p.lane]++;
    let best = from, bs = -1e9; for (const k of ["top", "mid", "bot"]) { const v = need[k] * 3 - cnt[k] * 0.5 - (k === from ? 1 : 0); if (v > bs) { bs = v; best = k; } }
    pt.lane = best; s.client.send("nw", { st: "lane", lane: best });
  }

  /* ---------- estado para o cliente ---------- */
  info() { return { ph: this.ph, t0: this.t0, open: this.openAt, end: this.endAt, gateAt: this.openAt + NW.gateMin, now: now(), L: this.L }; }
  mine(pt: Part) { return { p: Math.floor(pt.pts), k: pt.k, d: pt.d, gk: pt.gk, cp: pt.caps }; }
  snap() {
    const t = now();
    return { st: "s", ...this.info(),
      b: this.bases.map((b) => { const st = this.state(b), pr = (c: Ch | null | undefined) => (c ? Math.min(1, (t - c.t0) / c.ms) : 0), c1 = b.chs[1], c2 = b.chs[2], ch = pr(c1) >= pr(c2) ? c1 || c2 : c2;
        return [b.own, st, b.rp ? 1 : 0, ch ? ch.nat : 0, pr(ch), ch ? ch.k : "", b.gds.filter((g) => this.alive(g)).map((g) => g.m.id), this.alive(b.crys) ? b.crys.m.id : 0, { 1: pr(c1), 2: pr(c2) }]; }),
      g: this.gates.map((g) => (this.alive(g) ? g.m.id : 0)),
      n: { 1: this.team(1), 2: this.team(2) }, sc: { 1: this.score(1), 2: this.score(2) } };
  }
  /** porta g fecha a passagem deste personagem? */
  shut(s: any) {
    const nat = s && s.c ? s.c.nat : 0, t = now(), wait = this.ph === "wait" || t < this.openAt;
    return (g: any) => { const sim = this.gates[g.id]; if (g.nat === nat) return wait || this.ph === "end"; return this.ph === "idle" ? true : this.alive(sim); };
  }

  /** a base inicial de `nat` está sendo atacada: avisa a nação (no máximo 1 vez a cada 15 s) */
  private alertAt: Record<number, number> = {};
  private baseAlert(nat: number) {
    const t = now(); if (!nat || t - (this.alertAt[nat] || 0) < 15000) return; this.alertAt[nat] = t;
    for (const p of this.parts.values()) if (!p.left && p.nat === nat) this.S(p.sid)?.client.send("nw", { st: "alert", text: "⚠️ Sua base está sendo atacada!" });
  }

  /* ---------- combate ---------- */
  /** pode bater neste monstro da guerra? (mesma nação não; cristal só sem guardião; porta só depois de 7 min) */
  canHit(s: any, sim: any): boolean {
    const nat = s.c.nat, T = sim.T, sid = s.client.sessionId;
    if (!this.inMatch(sid) || this.ph !== "play") return false;
    if (T.fac && T.fac === nat) return false;
    if (sim.nwk === "d") this.baseAlert(T.fac);   /* v4.11.4: avisa a nação dona da base inicial */
    else if (NW.BASES[sim.nwb] && NW.BASES[sim.nwb].home && T.fac) this.baseAlert(T.fac);
    if (sim.nwk === "c") { const b = this.bases[sim.nwb]; if (b && b.gds.some((g) => this.alive(g))) { const t = now(); if (t - (s.nwImm || 0) > 2000) { s.nwImm = t; this.room.res(s, [{ toast: "🛡️ O cristal está protegido: derrote o guardião primeiro." }], false); } return false; } }
    if (sim.nwk === "d" && now() < this.openAt + NW.gateMin) { this.room.broadcast("dmg", { id: sim.m.id, d: 0, c: 0, by: sid, ev: 1 }); return false; }
    return true;
  }
  onDmg(s: any, sim: any, real: number) {
    const pt = this.parts.get(s.client.sessionId); if (!pt || !(real > 0)) return;
    if (sim.nwk === "g") { pt.gd += real; pt.pts += real / NW.pts.gdmg; }
  }
  onKill(sim: any) {
    const sid = sim.lastHitBy || sim.lastSid, pt = this.parts.get(sid), s = this.S(sid);
    if (sim.nwk === "g") {
      const b = this.bases[sim.nwb]; if (pt) { pt.gk++; pt.pts += NW.pts.gkill; }
      this.room.sim.removeOne(sim);
      if (b) { if (!b.gds.some((g) => this.alive(g)) && b.crys) b.crys.immune = false;
        this.feed(`💥 ${s ? s.c.name : "Alguém"} derrotou o guardião de ${NW.BASES[b.id].n}!`); }
    } else if (sim.nwk === "c") {
      const b = this.bases[sim.nwb]; this.room.sim.removeOne(sim);
      if (b) { b.crys = null; b.rp = false; b.chs = {}; this.feed(`🔮 O cristal de ${NW.BASES[b.id].n} foi destruído! Fique ao lado dele para conquistá-lo.`); }
    } else if (sim.nwk === "d") {
      this.room.sim.removeOne(sim); const g = NW.GATES[sim.nwg];
      if (g) this.feed(`⚡ A porta de energia (${g.lane === "top" ? "topo" : g.lane === "mid" ? "meio" : "baixo"}) de ${this.natName(g.nat)} caiu!`);
    }
    this.dirty = true;
  }
  /** dano em jogador (pontos: 1 a cada 3 mil) */
  pdmg(sidA: string, d: number) { const pt = this.parts.get(sidA); if (pt && this.ph === "play" && d > 0) { pt.pd += d; pt.pts += d / NW.pts.pdmg; } }
  /** caiu (para jogador ou guardião): escolhe onde renascer no minimapa; renasce em 20 s */
  death(s: any, killer: string) {
    const sid = s.client.sessionId, pt = this.parts.get(sid), p = this.P(sid), t = now(); if (!pt || !p || pt.rs) return;
    p.dead = true; pt.rs = t + NW.resp; pt.pick = 0; pt.d++;
    if (s.pv) { s.pv.rs = pt.rs; s.pv.zero = 0; }
    for (const b of this.bases) for (const n in b.chs) if (b.chs[n] && b.chs[n]!.sid === sid) b.chs[n] = null;
    const kp = killer && killer !== sid ? this.parts.get(killer) : null, ks = kp ? this.S(killer) : null;
    if (kp && ks && kp.nat !== pt.nat) { kp.k++; kp.pts += NW.pts.pkill; ks.client.send("nw", { st: "kill", v: s.c.name, me: this.mine(kp) }); this.room.pvp.contrato(ks, s, "pk"); }
    this.toParts("pkfeed", { k: ks ? `${R.NATIONS[kp!.nat].i} ${ks.c.name}` : "🛡️ Guardião", v: `${R.NATIONS[pt.nat].i} ${s.c.name}`, pts: 0, war: 1 });
    s.client.send("nw", { st: "dead", ms: NW.resp, by: ks ? ks.c.name : "um guardião", opts: this.spawns(pt.nat), me: this.mine(pt) });
  }
  spawns(nat: number) {
    const L: any[] = NW.SPAWN[nat].map((q: any, i: number) => ({ i, x: NW.x + q.x, z: NW.z + q.z, n: "Portal da base " + (i + 1) }));
    for (const b of this.bases) if (b.own === nat && b.rp) { const B = NW.BASES[b.id]; L.push({ i: 10 + b.id, x: NW.x + B.x + 3, z: NW.z + B.z + 3, n: B.n }); }
    return L;
  }
  private respawn(pt: Part) {
    const s = this.S(pt.sid), p = this.P(pt.sid); if (!s || !p) return;
    const L = this.spawns(pt.nat), q = L.find((o) => o.i === pt.pick) || L[0];
    pt.rs = 0; p.dead = false; p.x = q.x + (Math.random() - 0.5) * 2; p.z = q.z + (Math.random() - 0.5) * 2; s.budget = 20; s.t = s.tpAt = now();
    const v = s.pv; if (v) { const st = this.room.stats(s); v.rs = 0; v.prot = now() + 3000; v.max = Math.max(1, st.maxHp); v.hp = v.max; v.taken = 0; v.zero = 0; v.by = ""; v.byAt = 0; }
    s.client.send("nw", { st: "resp", x: p.x, z: p.z, ms: 3000 });
  }

  /* ---------- mensagens do cliente ---------- */
  msg(s: any, m: any) {
    const op = String(m?.op || ""), sid = s.client.sessionId, pt = this.parts.get(sid);
    if (op === "join") { const e = this.join(s); if (e) this.sys(s, "⚔️ " + e); return; }
    if (op === "info") { s.client.send("nw", this.ph === "idle" ? { st: "idle", next: this.nextAt } : { st: "open", left: Math.max(0, this.t0 + NW.join - now()), ph: this.ph, nextAt: this.nextAt }); return; }
    if (!pt || pt.left) return;
    if (op === "leave") { this.out(pt); return; }
    if (op === "buy") return this.buy(s, pt, String(m.k || ""));
    if (op === "use") return this.use(s, pt, String(m.id || ""));
    if (op === "relane") { this.relane(s, String(m.from || "")); return; }
    if (op === "rs") { const i = Math.trunc(Number(m.i)); if (this.spawns(pt.nat).some((o) => o.i === i)) pt.pick = i; return; }
    if (this.ph !== "play") return;
    const p = this.P(sid), b = this.bases[Math.trunc(Number(m.b))]; if (!p || p.dead || !b) return;
    const B = NW.BASES[b.id], d = Math.hypot(p.x - (NW.x + B.x), p.z - (NW.z + B.z)), st = this.state(b);
    if (d > NW.actR + (B.big ? 4 : 0)) return this.sys(s, "⚔️ Chegue mais perto do cristal.");
    if (op === "cap") {
      if (st !== "b") return this.sys(s, "⚔️ O cristal ainda não foi destruído.");
      const cur = b.chs[pt.nat];
      if (cur && cur.sid === sid) return;   // já está conquistando
      if (cur && this.S(cur.sid)) return this.sys(s, "⚔️ Alguém da sua nação já está conquistando este cristal.");
      b.chs[pt.nat] = { sid, nat: pt.nat, t0: now(), k: "cap", ms: NW.cap }; this.dirty = true;   // qualquer nação pode conquistar, não importa quem destruiu
      this.feed(`🔮 ${R.NATIONS[pt.nat].i} ${s.c.name} está conquistando ${B.n}...`);
    } else if (op === "guard") {
      if (b.own !== pt.nat || st !== "c") return;
      if (b.chs[pt.nat]) return;
      b.chs[pt.nat] = { sid, nat: pt.nat, t0: now(), k: "guard", ms: 5000 }; this.dirty = true;
    } else if (op === "rp") {
      if (b.own !== pt.nat || st === "b" || b.rp || B.home) return;
      const cost = s.c.gm ? 0 : NW.rpP; if (s.c.gold < cost) return this.sys(s, `⚔️ Criar um ponto de renascimento custa ${(NW.rpP / 1e6).toLocaleString("pt-BR")} milhão de ouro.`);
      s.c.gold -= cost; this.room.touch(s); this.room.sync(s);
      b.rp = true; this.dirty = true; this.feed(`⛩️ ${R.NATIONS[pt.nat].i} ${s.c.name} criou um ponto de renascimento em ${B.n}.`);
    }
  }
  private chTick(t: number) {
    for (const b of this.bases) for (const nk of [1, 2]) {
      const c = b.chs[nk]; if (!c) continue;
      const s = this.S(c.sid), p = this.P(c.sid), pt = this.parts.get(c.sid), B = NW.BASES[b.id];
      const far = !p || Math.hypot(p.x - (NW.x + B.x), p.z - (NW.z + B.z)) > NW.capR + (B.big ? 4 : 0);
      const hurt = s && s.pv && s.pv.byAt > c.t0 && c.k === "cap";
      if (!s || !p || !pt || pt.left || p.dead || far || hurt || (c.k === "cap" && this.state(b) !== "b")) { b.chs[nk] = null; this.dirty = true; if (s && hurt) this.sys(s, "⚔️ A conquista foi interrompida (você levou dano)."); continue; }
      if (t - c.t0 < c.ms) continue;
      b.chs = {}; this.dirty = true;   // terminou: a conquista da outra nação (se houver) é cancelada
      if (c.k === "cap") {
        const prev = b.own; b.own = pt.nat; b.rp = false; pt.caps++; pt.pts += NW.pts.cap; this.spawnCrys(b); b.crys.immune = false;
        this.feed(`🏳️ ${R.NATIONS[pt.nat].i} ${s.c.name} conquistou ${B.n} para ${this.natName(pt.nat)}!`);
        if (B.home && B.home !== pt.nat) { this.finish(pt.nat, `${B.n} conquistada`); return; }
        void prev;
      } else if (c.k === "guard") { this.spawnGuards(b); this.feed(`🛡️ O guardião de ${B.n} renasceu com as cores de ${this.natName(b.own)}.`); }
    }
  }

  /** Mercador da base (durante a contagem de 60 s — quem entra depois tem 60 s a partir da entrada): poções e bênçãos de +200 ataque/defesa */
  shopOpen(pt: Part) { return this.ph === "wait" || now() - pt.at < NW.wait; }
  private buy(s: any, pt: Part, k: string) {
    const p = this.P(pt.sid); if (!p || p.dead) return;
    if (!this.shopOpen(pt)) return this.sys(s, "⚔️ O mercador só atende durante a contagem antes de abrir as portas.");
    if (R.nwHomeIn(p.x - NW.x, p.z - NW.z) !== pt.nat) return this.sys(s, "⚔️ O mercador fica dentro da sua base inicial.");
    const c = s.c, free = !!c.gm;
    if (k === "hp" || k === "mp") {
      const it = { k: "pot", id: k + "2", n: 10 }, cost = free ? 0 : 900; if (c.gold < cost) return this.sys(s, "⚔️ Ouro insuficiente.");
      if (!R.canAdd(c.inv, it)) return this.sys(s, "⚔️ Mochila cheia!"); c.gold -= cost; R.addItem(c.inv, it);
      this.room.touch(s); this.room.sync(s); this.room.res(s, [{ toast: `🧪 +10 ${R.POTS[k + "2"].n}` }, { sfx: "coin" }]); return;
    }
    if (k === "atk" || k === "def") {   /* v4.11.2: a bênção vai para a mochila; usa clicando nela (só dentro da guerra) */
      const it = { k: "mat", id: k === "atk" ? "nwba" : "nwbd", n: 1 }, cost = free ? 0 : NW.buyP;
      if (c.gold < cost) return this.sys(s, `⚔️ A bênção custa ${NW.buyP / 1e6} milhões de ouro.`);
      if (!R.canAdd(c.inv, it)) return this.sys(s, "⚔️ Mochila cheia!");
      c.gold -= cost; R.addItem(c.inv, it); this.room.touch(s); this.room.sync(s);
      this.room.res(s, [{ toast: `${R.MATS[it.id].i} ${R.MATS[it.id].n} foi para a mochila — clique nela para usar (5 min)` }, { sfx: "coin" }]);
    }
  }
  /** usa uma bênção da mochila: +200 por 5 min, só dentro da Guerra das Nações */
  private use(s: any, pt: Part, id: string) {
    const M = R.MATS[id], c = s.c, p = this.P(pt.sid); if (!M || !M.nwb || !p || p.dead) return;
    if (!R.nwIn(p.x)) return this.sys(s, "⚔️ As bênçãos de guerra só funcionam dentro da Guerra das Nações.");
    const f = M.nwb; c.nwb = c.nwb || {}; if ((c.nwb[f] || 0) > now()) return this.sys(s, "⚔️ Essa bênção já está ativa.");
    const i = c.inv.findIndex((q: any) => q && q.k === "mat" && q.id === id); if (i < 0) return;
    const q = c.inv[i]; q.n = (q.n || 1) - 1; if (q.n <= 0) c.inv[i] = null;
    c.nwb[f] = Math.max(now(), this.openAt) + NW.buffMs; s.d = null; this.room.touch(s); this.room.sync(s);
    this.room.res(s, [{ toast: `${M.i} ${M.n}: ativa por 5 minutos` }, { sfx: "levelUp" }]);
    s.client.send("nw", { st: "buff", k: f, until: c.nwb[f] });
  }

  /* ---------- bots completam as equipes ---------- */
  private fill() {
    this.filled = true;
    for (const nat of [1, 2]) {
      let need = NW.team - this.team(nat); if (need <= 0) continue;
      const L: any[] = [];
      for (const q of BOTS.squads.values()) for (const b of q.bots) { const s = this.S(b.sid); if (!s || this.parts.has(b.sid) || !s.c || s.c.nat !== nat || s.c.level < MINLV) continue; const p = this.P(b.sid); if (!p || p.dead || p.inst || p.x > 450) continue; L.push(s); }
      /* os mais fortes primeiro, mas variando as classes: cada classe repetida perde prioridade */
      const pw = (q: any) => { const d = this.room.stats(q); return (d.dmg || 0) * (1 + Math.min(d.crit || 0, 60) / 200) + (d.def || 0) * 1.4 + (d.maxHp || 0) * 0.07 + q.c.level * 40; };
      const cnt: Record<string, number> = {}; for (const p of this.parts.values()) if (!p.left && p.nat === nat) cnt[p.cls] = (cnt[p.cls] || 0) + 1;
      const pool2 = L.map((q) => ({ q, w: pw(q) }));
      while (need > 0 && pool2.length) {
        let bi = 0, bs = -1e18; pool2.forEach((o, i) => { const sc = o.w / (1 + 0.6 * (cnt[o.q.c.cls] || 0)); if (sc > bs) { bs = sc; bi = i; } });
        const o = pool2.splice(bi, 1)[0]; if (!this.join(o.q, true)) { need--; cnt[o.q.c.cls] = (cnt[o.q.c.cls] || 0) + 1; }
      }
    }
  }

  /* ---------- relógio ---------- */
  tick() {
    const t = now();
    if (t > this.bonusAt) this.loadBonus();
    if (this.ph === "idle") { if (t >= this.nextAt) { this.nextAt = R.nwStartOf(t) + NW.every; this.open(t); } return; }
    if (this.ph === "end") { if (t - this.endedAt > 25_000) this.close(); return; }
    for (const [sid, pt] of this.parts) {
      if (pt.left) continue; const s = this.S(sid), p = this.P(sid);
      if (!s || !p) { pt.left = true; this.dirty = true; continue; }
      if (!R.nwIn(p.x)) { pt.left = true; this.dirty = true; continue; }   // teleporte de GM etc.
      if (pt.rs && t >= pt.rs) this.respawn(pt);
      const nb = s.c.nwb; if (nb && ((nb.a && nb.a <= t) || (nb.d && nb.d <= t))) { const msg = (nb.a && nb.a <= t ? "⚔️ " : "🛡️ ") + "Sua Bênção de Guerra acabou."; if (nb.a && nb.a <= t) delete nb.a; if (nb.d && nb.d <= t) delete nb.d; if (!nb.a && !nb.d) delete s.c.nwb; s.d = null; this.room.touch(s); this.room.sync(s); this.sys(s, msg); }
    }
    if (!this.filled && t >= this.t0 + NW.fill) this.fill();
    if (this.ph === "wait" && t >= this.openAt) { this.ph = "play"; this.toParts("nw", { st: "go" }); this.dirty = true; }
    if (this.ph === "play") {
      this.chTick(t);
      if (this.ph === "play" && t >= this.endAt) { const a = this.score(1), b = this.score(2); this.finish(a > b ? 1 : b > a ? 2 : 0, "fim do tempo"); }
      if (this.ph === "play" && t > this.t0 + NW.join && !this.team(1) && !this.team(2)) { this.finish(0, "sem participantes"); }
    }
    if (t > this.annAt && t < this.t0 + NW.join && (this.ph === "wait" || this.ph === "play")) {   // aviso para quem está fora (e quem acabou de entrar no jogo)
      this.annAt = t + 5000; const left = this.t0 + NW.join - t;
      for (const [sid, s] of this.room.sess) if (!this.inMatch(sid) && s.c && s.c.nat && s.c.level >= MINLV) s.client.send("nw", { st: "open", left });
    }
    if (this.dirty || t > this.sendAt) { this.dirty = false; this.sendAt = t + 1000; const sn = this.snap(); for (const [sid, pt] of this.parts) if (!pt.left) this.S(sid)?.client.send("nw", { ...sn, me: this.mine(pt) }); }
  }
  /** GM: /guerra iniciar | encerrar */
  gm(s: any, arg: string) {
    if (arg === "iniciar" || arg === "start") { if (this.ph !== "idle") return this.sys(s, "⚔️ Já há uma guerra em andamento."); this.open(now(), true); return; }
    if (arg === "encerrar" || arg === "stop") { if (this.ph === "idle") return; if (this.ph === "end") { this.close(); return; } this.finish(0, "encerrada pelo GM"); return; }
    if (arg === "abrir" || arg === "go") { if (this.ph === "wait") { this.openAt = now(); this.endAt = this.openAt + LEN; this.fill(); } return; }
    this.sys(s, `⚔️ /guerra iniciar | abrir | encerrar — fase: ${this.ph}, próxima: ${new Date(this.nextAt).toISOString().slice(11, 16)} UTC`);
  }
}
