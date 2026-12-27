// v3.8.0: Caça aos Baús — a cada 2 horas (horas pares de Brasília) 6 baús no mapa antigo e 6 nas Terras Mortas, em lugares aleatórios.
// Os baús são "monstros" (como o baú de dungeon): 1 golpe abre. Baú do Tesouro dá ouro ou peça Sombria (7 dias); o Amaldiçoado dá uma punição.
import { sendMail } from "./mail";
import * as fs from "fs";
import * as path from "path";
const R: any = require("./rules.js");

type Spot = [number, number];
export class Hunt {
  nextAt = 0; seq = 0; live: any[] = [];
  private old: Spot[] = []; private neu: Spot[] = [];
  constructor(private room: any) { this.spots(); }

  /** lugares possíveis: chão andável do maior pedaço contínuo de cada mapa, fora das cidades e da arena */
  private spots() {
    const W = R.WORLD, G: Uint8Array = W.G, NR = 720, NC = 470, lab = new Int32Array(NR * NC).fill(-1), size: number[] = [], kind: number[] = [];
    /* v3.8.1: estradas (marcadas no terreno) + 6 m de folga — os baús não ficam nelas */
    const road = new Uint8Array(NR * NC);
    try { const J = JSON.parse(fs.readFileSync(path.join(__dirname, "hunt_roads.json"), "utf8")); let k = 0, v = 0; for (const n of J.runs) { if (v) road.fill(1, k, k + n); k += n; v ^= 1; } } catch (e) { console.warn("[caça] sem hunt_roads.json", e); }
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
      const L = lab[i]; if (L < 0 || (L !== best[0] && L !== best[1]) || (G[i] & 16) || road[i]) continue;
      const x = -500 + 2 * (i % NC) + 1, z = 350 - 2 * ((i / NC) | 0) - 1;
      if (x > 450 || [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20], [14, 14], [-14, 14], [14, -14], [-14, -14]].some(([a, b]) => R.inTown(x + a, z + b))) continue;   // cidades + 20 m
      (L === best[1] ? this.neu : this.old).push([x, z]);
    }
    console.log(`[caça] lugares: mapa antigo ${this.old.length}, Terras Mortas ${this.neu.length}`);
  }
  /** próxima hora par de Brasília (UTC-3 => hora UTC ímpar) */
  private next(now: number) { const d = new Date(now); d.setUTCMinutes(0, 0, 0); do d.setUTCHours(d.getUTCHours() + 1); while (d.getUTCHours() % 2 !== 1); return d.getTime(); }
  tick(now = Date.now()) { if (!this.room.sim || now < this.nextAt) return; this.spawn(); this.nextAt = this.next(now); }

  /** espalhados pelo mapa: divide o mapa em 3×2 setores e sorteia um lugar em cada (setor sem chão → o lugar mais longe dos já escolhidos) */
  private pickN(L: Spot[], n: number): Spot[] {
    const out: Spot[] = []; if (!L.length) return out;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of L) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const C = 3, Rw = Math.ceil(n / C), sec: Spot[][] = Array.from({ length: C * Rw }, () => []);
    for (const p of L) { const i = Math.min(C - 1, Math.floor((p[0] - x0) / (x1 - x0 + 1e-6) * C)), j = Math.min(Rw - 1, Math.floor((p[1] - z0) / (z1 - z0 + 1e-6) * Rw)); sec[j * C + i].push(p); }
    const far = (p: Spot) => out.reduce((d, o) => Math.min(d, Math.hypot(o[0] - p[0], o[1] - p[1])), 1e9);
    for (const S of sec.sort(() => Math.random() - .5)) { if (!S.length || out.length >= n) continue;   // até 40 tentativas de ficar a 90 m+ dos outros
      let best = S[0], bd = -1; for (let t = 0; t < 40; t++) { const p = S[Math.floor(Math.random() * S.length)], d = far(p); if (d > bd) { bd = d; best = p; } if (d >= 90) break; } out.push(best); }
    while (out.length < n) { let best: Spot | null = null, bd = -1;
      for (let t = 0; t < 300; t++) { const p = L[Math.floor(Math.random() * L.length)]; let d = 1e9; for (const o of out) d = Math.min(d, Math.hypot(o[0] - p[0], o[1] - p[1])); if (d > bd) { bd = d; best = p; } }
      out.push(best!); }
    return out;
  }
  spawn() {
    const sim = this.room.sim; for (const s of this.live) sim.removeOne(s); this.live = [];
    const regs: string[] = [];
    for (const [L, tag] of [[this.old, "a"], [this.neu, "n"]] as [Spot[], string][])
      for (const [x, z] of this.pickN(L, R.HUNT.n)) {
        const s = sim.addHunt("hunt_box", x, z, R.HUNT.id0 + (++this.seq % 100000)); (s as any).bad = Math.random() < R.HUNT.pBad;   // v3.8.1: todos iguais; só o servidor sabe
        this.live.push(s); const rn = R.REGN[R.WORLD.regAt(x, z)]; if (rn && !regs.includes(rn)) regs.push(rn);
      }
    console.log("[caça] baús:", this.live.map((q: any) => `${q.bad ? "maldição" : "tesouro"}@${Math.round(q.m.x)},${Math.round(q.m.z)}`).join(" "));
    this.room.broadcast("chat", { kind: "sys", text: `🧰 Caça aos Baús! ${this.live.length} baús misteriosos apareceram — procure por ${regs.join(", ")}. Todos iguais: tesouro ou maldição, só abrindo para saber. Um golpe abre.` });
    this.room.broadcast("hunt", { n: this.live.length });
  }
  /** baú aberto por s */
  async open(s: any, sim: any) {
    const i = this.live.indexOf(sim); if (i >= 0) this.live.splice(i, 1);
    this.room.later(4000, () => this.room.sim.removeOne(sim));
    if (!s || !s.c) return;
    const nm = s.c.name, left = this.live.length;
    { const o = R.dwEv(s.c, "bau", {}); if (o.length) this.room.res(s, o); this.room.touch(s); this.room.sync(s); }   // v4.67.0: missões dos Exploradores
    if (sim.bad) {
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
