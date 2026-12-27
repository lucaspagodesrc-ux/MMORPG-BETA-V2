// v4.71.0: eventos do mundo — Hora Dourada, Invasão do Vazio e Ano Novo. Horários, textos e números ficam em rules.js (GH, IV, AN).
import { pool } from "./db";
import { sendMail, mailNotify } from "./mail";
import type { Sim } from "./monsters";
const R: any = require("./rules.js");
const fmt = (n: number) => Math.round(n).toLocaleString("pt-BR");
type Part = { acc: number; sid: string; name: string; pts: number; bot: boolean };

export class Eventos {
  on = false; w = 0; endsAt = 0; slot = 0; seq = 0; nextW = 0; tot = 0;
  live = new Set<Sim>(); boss: Sim | null = null; parts = new Map<number, Part>();
  private gh = false; private sentAt = 0; private fogAt = 0; private anDay = "";
  constructor(private room: any) { this.gh = R.ghOn(Date.now()); const n = R.ivNext(Date.now()); this.slot = n; }
  private say(text: string) { this.room.broadcast("chat", { kind: "wb", text }); }

  tick(now: number) {
    const g = R.ghOn(now); if (g !== this.gh) { this.gh = g; this.say(g ? "✨ HORA DOURADA! Monstros dão +50% de XP e ouro pelos próximos 30 minutos." : "✨ A Hora Dourada terminou. Os próximos horários estão na janela de Missões, aba Chefes."); this.room.broadcast("evb", { k: g ? "gh1" : "gh0" }); }
    if (!this.on && now >= this.slot) { if (now - this.slot < 120000 && [...this.room.sess.values()].some((s: any) => !s.bot)) this.start(now); this.slot = R.ivNext(now); }
    if (this.on) this.step(now);
    this.anoNovo(now);
  }
  /** GM: começa na hora */
  force(k: string) {
    if (k === "dourada") { R.GH.force = Date.now() + R.GH.len; this.room.broadcast("evf", { gh: R.GH.force }); return "✨ Hora Dourada ligada por 30 minutos."; }
    if (k === "invasao") { if (this.on) return "A invasão já está acontecendo."; this.start(Date.now()); return "🌀 Invasão iniciada."; }
    if (k === "fogos") { this.room.broadcast("fw", { show: 20 }); return "🎆 Show de fogos!"; }
    return "Use: /evento invasao | dourada | fogos";
  }
  private near() { let n = 0; for (const [sid, s] of this.room.sess) { const p = this.room.state.players.get(sid); if (p && !(p.inst || 0) && Math.hypot(p.x - R.IV.x, p.z - R.IV.z) < 70) n++; } return n; }
  private start(now: number) {
    this.on = true; this.w = 0; this.endsAt = now + R.IV.len; this.parts.clear(); this.nextW = now + 5000; this.clear();
    this.say(`🌀 INVASÃO DO VAZIO! Uma fenda se abriu ${R.IV.place}. Todos os níveis lutam de igual para igual: corram para lá!`); this.room.broadcast("evb", { k: "iv" });
  }
  private clear() { for (const s of this.live) this.room.sim.removeOne(s); this.live.clear(); this.boss = null; }
  private add(type: string, hp: number, r0: number, r1: number) {
    let x = R.IV.x, z = R.IV.z; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), qx = R.IV.x + Math.cos(a) * r, qz = R.IV.z + Math.sin(a) * r; if (R.freeAt(qx, qz)) { x = qx; z = qz; break; } }
    const s: Sim = this.room.sim.addHunt(type, x, z, R.IV.id0 + (++this.seq % 100000)); s.m.maxHp = hp; s.m.hp = hp; s.atk = R.MT[type].atk; this.live.add(s); return s;
  }
  private wave(now: number) {
    this.w++; const n = Math.max(1, this.near());
    if (this.w === 1) for (let i = 0; i < Math.min(30, 10 + 3 * n); i++) this.add("iv_a", 5, 5, 20);
    else if (this.w === 2) { for (let i = 0; i < Math.min(18, 6 + 2 * n); i++) this.add("iv_a", 6, 6, 20); for (let i = 0; i < Math.min(16, 6 + 2 * n); i++) this.add("iv_b", 7, 4, 18); }
    else { this.boss = this.add("iv_g", 60 + 60 * n, 0, 2); for (let i = 0; i < Math.min(12, 4 + n); i++) this.add("iv_b", 6, 8, 18); }
    this.tot = this.live.size; this.nextW = 0;
    this.room.broadcast("evb", { k: "w", w: this.w });
    if (this.w === 3) this.say("👹 O General do Vazio saiu da fenda! Derrubem-no antes que o tempo acabe.");
  }
  private step(now: number) {
    if (this.nextW && now >= this.nextW) this.wave(now);
    for (const s of this.live) if (!s.m.alive && now - s.deadAt > 3500) { this.live.delete(s); this.room.sim.removeOne(s); }
    const left = [...this.live].filter((s) => s.m.alive).length;
    if (!this.nextW && this.w > 0 && this.w < 3 && !left) this.nextW = now + 5000;
    if (this.w === 3 && !this.nextW && this.boss && !this.boss.m.alive) return this.end(true);
    if (now >= this.endsAt) return this.end(false);
    if (now - this.sentAt >= 1500) { this.sentAt = now; this.send(left); }
  }
  private top() { return [...this.parts.values()].sort((a, b) => b.pts - a.pts); }
  private send(left: number) {
    const T = this.top(), base = { on: 1, t: this.endsAt, w: this.w, left, tot: this.tot, hp: this.boss ? this.boss.m.hp : 0, mhp: this.boss ? this.boss.m.maxHp : 0, top: T.slice(0, 3).map((p) => [p.name, p.pts]), n: T.length };
    for (const s of this.room.sess.values()) if (!s.bot) { const me = s.acc && this.parts.get(s.acc.id); s.client.send("iv", { ...base, me: me ? me.pts : 0 }); }
  }
  /** golpe num monstro da invasão (n = golpes) */
  hit(s: any, n: number) {
    if (!this.on || !s || !s.acc) return; const id = s.bot ? -s.charId : s.acc.id; let p = this.parts.get(id);
    if (!p) this.parts.set(id, (p = { acc: s.acc.id, sid: s.client.sessionId, name: s.c.name, pts: 0, bot: !!s.bot })); p.pts += n; p.sid = s.client.sessionId;
  }
  private async end(win: boolean) {
    this.on = false; const T = this.top(), best = T.length ? T[0].pts : 1; this.clear();
    this.say(win ? `🏆 O General do Vazio caiu! Aurora está a salvo.${T.length ? " Destaques: " + T.slice(0, 3).map((p) => p.name).join(", ") + "." : ""}` : "💨 A fenda se fechou antes da vitória. A legião do Vazio vai voltar.");
    const ok = T.filter((p) => !p.bot && p.pts >= R.IV.min), lucky = win && ok.length && Math.random() < R.IV.pFz ? ok[Math.floor(Math.random() * ok.length)] : null;
    for (const p of ok) {
      const s = this.room.sess.get(p.sid), lv = s && s.c ? s.c.level : 1, k = (win ? 1 : 0.4) * (1 + Math.min(1, p.pts / best)), pos = T.indexOf(p) + 1;
      const rw = R.ivPay(lv, k, win), items: any[] = [{ item: { k: "mat", id: "essencia" }, qty: win ? 5 : 2 }, { item: { k: "pot", id: lv >= 75 ? "hp2" : "hp" }, qty: 5 }]; let ex = "";
      if (p === lucky && s) { const z = R.rollFw(s.c); items.push({ item: z, qty: 1 }); ex = R.FZS[z.id].n; this.say(`🎭 ${p.name} achou uma fantasia de arma nos destroços da fenda: ${ex}!`); }
      if (s && s.c) {
        const out: any[] = [{ sfx: "levelUp" }, { log: `<span style="color:#c79bff">🌀 Invasão do Vazio: +${fmt(rw.xp)} XP${rw.dia ? " e +" + rw.dia + " 💎" : ""}. Ouro e itens no Correio.</span>` }];
        if (rw.dia) s.c.dia = Math.min(R.DIA_MAX || 1e9, (s.c.dia | 0) + rw.dia);
        if (R.gainXp(s.c, rw.xp)) { out.push({ lvl: s.c.level }); const q = this.room.state.players.get(p.sid); if (q) q.level = s.c.level; }
        out.push(...R.dwEv(s.c, "inv", {})); this.room.touch(s); this.room.sync(s); this.room.res(s, out);
        s.client.send("iv", { on: 0, win: win ? 1 : 0, pos, n: T.length, pts: p.pts, gold: rw.gold, xp: rw.xp, dia: rw.dia, ex, top: T.slice(0, 3).map((q) => [q.name, q.pts]) });
      }
      try { await sendMail(p.acc, { kind: "sys", title: win ? "🌀 Invasão do Vazio: vitória!" : "🌀 Invasão do Vazio", body: win ? `Você ficou em ${pos}º lugar entre ${T.length} defensores. A Vila Aurora agradece.` : "A fenda se fechou sozinha, mas a sua defesa não foi em vão.", gold: rw.gold, items }); mailNotify(this.room, p.acc); } catch (e) { console.error("[eventos] prêmio", e); }
    }
    for (const s of this.room.sess.values()) if (!s.bot && !ok.some((p) => s.acc && p.acc === s.acc.id)) s.client.send("iv", { on: 0, win: win ? 1 : 0, quiet: 1 });
  }
  /** Ano Novo: virada (meia-noite de 01/01) e carta para quem entrar até o fim do evento */
  private anoNovo(now: number) {
    if (!R.anOn(now)) return; const v = R.ANV.vir;
    if (now >= v && now < v + 90000 && now - this.fogAt > 10000) { if (!this.fogAt) this.say("🎆 FELIZ 2027, VALDORIA! Obrigado por fazer parte desta história."); this.fogAt = now; this.room.broadcast("fw", { show: 10 }); }
    if (now < v) return; const d = Math.floor(now / 15000) + ""; if (d === this.anDay) return; this.anDay = d;
    for (const s of [...this.room.sess.values()] as any[]) if (!s.bot && s.acc && !s.an27) { s.an27 = 1; this.carta(s.acc.id); }
  }
  private async carta(acc: number) {
    try { const f = await pool.query("insert into once_flags(id) values($1) on conflict do nothing returning id", ["an27_" + acc]); if (!f.rowCount) return;
      await sendMail(acc, { kind: "gift", title: "🎆 Feliz 2027!", body: "Um ano novo de boas caçadas, bons grupos e bons achados. Solte os fogos na praça: Noel troca as faíscas por presentes.", gold: 2027000, items: [{ item: { k: "mat", id: "fogos" }, qty: 27 }] }); mailNotify(this.room, acc);
    } catch (e) { console.error("[eventos] carta", e); }
  }
}
