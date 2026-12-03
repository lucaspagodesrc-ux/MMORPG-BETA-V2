// v3.8.0: Caça aos Baús — a cada 2 horas (horas pares de Brasília) 6 baús no mapa antigo e 6 nas Terras Mortas, em lugares aleatórios.
// Os baús são "monstros" (como o baú de dungeon): 1 golpe abre. Baú do Tesouro dá ouro ou peça Sombria (7 dias); o Amaldiçoado dá uma punição.
import { sendMail } from "./mail";
const R: any = require("./rules.js");

type Spot = [number, number];
export class Hunt {
  nextAt = 0; seq = 0; live: any[] = [];
  private old: Spot[] = []; private neu: Spot[] = [];
  constructor(private room: any) { this.spots(); }

  /** lugares possíveis: chão andável do maior pedaço contínuo de cada mapa, fora das cidades e da arena */
  private spots() {
    const W = R.WORLD, G: Uint8Array = W.G, NR = 720, NC = 470, lab = new Int32Array(NR * NC).fill(-1), size: number[] = [], kind: number[] = [];
    let id = 0; const q = new Int32Array(NR * NC);
    for (let i = 0; i < NR * NC; i++) {
      if (lab[i] >= 0 || !(G[i] & 8)) continue; const k = G[i] & 32 ? 1 : 0; let h = 0, t = 0, n = 0; q[t++] = i; lab[i] = id;
      while (h < t) { const c = q[h++]; n++; const r = (c / NC) | 0, cc = c % NC;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r2 = r + dr, c2 = cc + dc; if (r2 < 0 || c2 < 0 || r2 >= NR || c2 >= NC) continue; const j = r2 * NC + c2;
          if (lab[j] >= 0 || !(G[j] & 8) || (G[j] & 32 ? 1 : 0) !== k) continue; lab[j] = id; q[t++] = j; } }
      size.push(n); kind.push(k); id++;
    }
    const best = [0, 1].map((k) => { let b = -1, bs = 0; for (let j = 0; j < id; j++) if (kind[j] === k && size[j] > bs) { bs = size[j]; b = j; } return b; });
    for (let i = 0; i < NR * NC; i += 3) {
      const L = lab[i]; if (L < 0 || (L !== best[0] && L !== best[1]) || (G[i] & 16)) continue;
      const x = -500 + 2 * (i % NC) + 1, z = 350 - 2 * ((i / NC) | 0) - 1;
      if (x > 450 || R.inTown(x, z) || R.inTown(x + 8, z) || R.inTown(x - 8, z) || R.inTown(x, z + 8) || R.inTown(x, z - 8)) continue;
      (L === best[1] ? this.neu : this.old).push([x, z]);
    }
    console.log(`[caça] lugares: mapa antigo ${this.old.length}, Terras Mortas ${this.neu.length}`);
  }
  /** próxima hora par de Brasília (UTC-3 => hora UTC ímpar) */
  private next(now: number) { const d = new Date(now); d.setUTCMinutes(0, 0, 0); do d.setUTCHours(d.getUTCHours() + 1); while (d.getUTCHours() % 2 !== 1); return d.getTime(); }
  tick(now = Date.now()) { if (!this.room.sim || now < this.nextAt) return; this.spawn(); this.nextAt = this.next(now); }

  private pickN(L: Spot[], n: number): Spot[] {
    const out: Spot[] = []; for (let t = 0; t < 400 && out.length < n && L.length; t++) { const p = L[Math.floor(Math.random() * L.length)]; if (out.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 60)) out.push(p); }
    return out;
  }
  spawn() {
    const sim = this.room.sim; for (const s of this.live) sim.removeOne(s); this.live = [];
    const regs: string[] = [];
    for (const [L, tag] of [[this.old, "a"], [this.neu, "n"]] as [Spot[], string][])
      for (const [x, z] of this.pickN(L, R.HUNT.n)) {
        const s = sim.addHunt(Math.random() < R.HUNT.pBad ? "hunt_bad" : "hunt_ok", x, z, R.HUNT.id0 + (++this.seq % 100000));
        this.live.push(s); const rn = R.REGN[R.WORLD.regAt(x, z)]; if (rn && !regs.includes(rn)) regs.push(rn);
      }
    console.log("[caça] baús:", this.live.map((q: any) => `${q.T.hunt === 2 ? "roxo" : "dourado"}@${Math.round(q.m.x)},${Math.round(q.m.z)}`).join(" "));
    this.room.broadcast("chat", { kind: "sys", text: `🧰 Caça aos Baús! ${this.live.length} baús misteriosos apareceram — procure por ${regs.join(", ")}. Dourado = tesouro • roxo = maldição. Um golpe abre.` });
    this.room.broadcast("hunt", { n: this.live.length });
  }
  /** baú aberto por s */
  async open(s: any, sim: any) {
    const i = this.live.indexOf(sim); if (i >= 0) this.live.splice(i, 1);
    this.room.later(4000, () => this.room.sim.removeOne(sim));
    if (!s || !s.c) return;
    const nm = s.c.name, T = sim.T, left = this.live.length;
    if (T.hunt === 2) {
      const P = R.HUNT.pun[Math.floor(Math.random() * R.HUNT.pun.length)], now = Date.now();
      if (P.nohp) s.noHpUntil = now + P.nohp * 1000;
      if (P.lock) { s.noRecallUntil = now + P.lock * 1000; s.noMountUntil = now + P.lock * 1000; }
      s.client.send("htrap", { k: P.k, n: P.n, d: P.d, nohp: P.nohp || 0, dot: P.dot || 0, sec: P.sec || 0, lock: P.lock || 0 });
      this.room.broadcast("chat", { kind: "sys", text: `🟣 ${nm} abriu um Baú Amaldiçoado: ${P.n}! (${left} baús restantes)` });
      return;
    }
    const r = R.huntRoll(); let txt = "";
    if (r.gold) { s.c.gold = Math.min(R.GOLD_MAX || 1e12, s.c.gold + r.gold); txt = `💰 ${(r.gold / 1e6).toLocaleString("pt-BR")} milhões de ouro`; }
    else {
      const it = R.huntItem(s.c.cls, s.c.level); txt = `<b style="color:#c77dff">${it.name}</b> (vinculado, vence em ${R.HUNT.days} dias)`;
      if (!R.addItem(s.c.inv, it)) { await sendMail(s.acc.id, { kind: "gift", title: "🧰 Caça aos Baús", body: "Sua mochila estava cheia: a peça do Baú do Tesouro ficou guardada aqui.", items: [{ item: it, qty: 1 }] }); txt += " — mochila cheia, foi para o 📬 Correio"; }
    }
    this.room.touch(s); this.room.sync(s);
    s.client.send("res", { ok: true, out: [{ sfx: "levelUp" }, { toast: "🧰 Baú do Tesouro!" }, { log: `<span style="color:#ffd24a">🧰 Você abriu um Baú do Tesouro: ${txt}!</span>` }] });
    this.room.broadcast("chat", { kind: "sys", text: `🟡 ${nm} abriu um Baú do Tesouro: ${txt.replace(/<[^>]+>/g, "")}! (${left} baús restantes)` });
  }
}
