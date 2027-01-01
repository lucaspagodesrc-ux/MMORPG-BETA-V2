/* v2.5.0 — Bots (jogadores automáticos) lançados por um GM.
   Cada personagem da conta GM pode lançar 1 esquadrão: 10 bots (as classes ativas em rodízio; até 7 GMs × 10 = 70 bots).
   v3.1.1: o botão "Lançar todos" lança de uma vez o esquadrão de cada personagem GM da conta.
   Cada bot é uma conta própria (usuário "#bot_<personagem GM>_<classe>", impossível de criar ou entrar pelo site) e entra
   no mundo como um jogador comum, por WebSocket local — o servidor valida tudo igual (movimento, golpes, loja, leilão...).
   O "cérebro" de cada bot faz o papel do cliente: anda, caça monstros do seu nível, usa habilidades, bebe poções, junta
   o que cai, troca de equipamento quando o novo é melhor, vende o que não presta, vende itens que não usa somente na loja normal, faz missões,
   distribui pontos, jura lealdade a uma nação (3 bots em cada nação por esquadrão), muda de mapa quando libera, aceita
   duelos de jogadores com nível parecido (±10%), entra na Arena PK e na Cidade das Máquinas (guerra entre nações).
   Não falam no chat. Somem depois de 2 horas ou quando o GM manda retirar. */
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { pool } from "./db";
import { findPath, livreBot } from "./nav";
const CASA: any = require("./colcasas.js");   // v4.54.0: contorno das casas
import { saveChar, signToken } from "./auth";
const R: any = require("./rules.js");
/* cliente do Colyseus para os bots, usando o "ws" SEM compressão (conexão local: comprimir só gastaria processador) */
let WsClient: any = null;
function wsClient() {
  if (WsClient) return WsClient;
  const WS = require("ws"), g: any = globalThis, old = Object.getOwnPropertyDescriptor(g, "WebSocket");
  class Plain extends WS { constructor(url: string, o: any) { super(url, o && o.protocols, { headers: o && o.headers, perMessageDeflate: false }); } }
  Object.defineProperty(g, "WebSocket", { value: Plain, configurable: true, writable: true });
  try { WsClient = require("colyseus.js").Client; } finally { if (old) Object.defineProperty(g, "WebSocket", old); else delete g.WebSocket; }
  return WsClient;
}

export const MUNDO: { st: any } = { st: null };   // v5.8.1: estado vivo do mundo, preenchido pela sala
const LIFE_MS = 2 * 3600_000;        // 2 horas (cada bot, contando da entrada dele)
const GAP_MS = process.env.BOT_TEST ? 20_000 : 5 * 60_000;   // v2.6.1: os bots entram um a cada 5 minutos
const MAX_SQUADS = 50;               // v4.61.0: sem o limite antigo de 180 (50 × 20 = 1.000, só para não estourar a memória por engano)
const PER = 20;                      // v4.45.0: 20 por personagem GM (antes 10)
const TICK = 200;
const BOT_ARENA_LV = 50;             // v3.1.3: nível mínimo para o bot ir à Arena PK (o jogador entra no 20) • v3.1.4: e precisa ter nação
const SPEED = 6.4;                   // m/s a pé (o servidor aceita até 14)
const ACTIVE = (): string[] => Object.keys(R.CLASSES).filter((k) => !(R.CLS_OFF && R.CLS_OFF[k]) && !R.CLASSES[k].gm);   // v4.45.0: bots não usam classes em teste • v4.52.0: Necromante e Druida entram no rodízio

/* nomes de personagens de filmes de fantasia e ficção (Senhor dos Anéis, Matrix, Star Wars, Duna, Blade Runner...) e de anime (v4.1.0); 1 = feminino.
   Nunca com sufixo (II, III, Jr...): são 130+ nomes para no máximo 70 bots. */
const NAMES: [string, number][] = [
  ["Aragorn", 0], ["Arwen", 1], ["Legolas", 0], ["Galadriel", 1], ["Gimli", 0], ["Eowyn", 1], ["Boromir", 0], ["Tauriel", 1],
  ["Faramir", 0], ["Rosie", 1], ["Gandalf", 0], ["Goldberry", 1], ["Frodo", 0], ["Lobelia", 1], ["Samwise", 0], ["Idril", 1],
  ["Elrond", 0], ["Luthien", 1], ["Theoden", 0], ["Morwen", 1], ["Eomer", 0], ["Nimrodel", 1], ["Haldir", 0], ["Celebrian", 1],
  ["Neo", 0], ["Trinity", 1], ["Morpheus", 0], ["Niobe", 1], ["Tank", 0], ["Switch", 1], ["Apoc", 0], ["Persephone", 1],
  ["Seraph", 0], ["Sati", 1], ["Luke", 0], ["Leia", 1], ["Han Solo", 0], ["Padme", 1], ["Obi-Wan", 0], ["Rey", 1],
  ["Atreides", 0], ["Chani", 1], ["Stilgar", 0], ["Jessica", 1], ["Deckard", 0], ["Rachael", 1], ["Roy Batty", 0], ["Pris", 1],
  ["Jake Sully", 0], ["Neytiri", 1], ["Kyle Reese", 0], ["Sarah Connor", 1], ["Ripley", 1], ["Furiosa", 1], ["Max Rockatansky", 0], ["Thranduil", 0],
  // v4.1.0: personagens famosos de anime
  ["Goku", 0], ["Vegeta", 0], ["Bulma", 1], ["Naruto", 0], ["Sasuke", 0], ["Sakura", 1], ["Hinata", 1], ["Kakashi", 0], ["Itachi", 0], ["Luffy", 0], ["Zoro", 0], ["Nami", 1], ["Nico Robin", 1], ["Sanji", 0], ["Ichigo", 0], ["Rukia", 1], ["Orihime", 1], ["Edward Elric", 0], ["Winry", 1], ["Mikasa", 1], ["Eren", 0], ["Levi", 0], ["Historia", 1], ["Light Yagami", 0], ["Misa", 1], ["Tanjiro", 0], ["Nezuko", 1], ["Shinobu", 1], ["Rengoku", 0], ["Gojo", 0], ["Nobara", 1], ["Megumi", 0], ["Yuji", 0], ["Saitama", 0], ["Tatsumaki", 1], ["Asuna", 1], ["Kirito", 0], ["Rem", 1], ["Emilia", 1], ["Subaru", 0], ["Spike Spiegel", 0], ["Faye", 1], ["Inuyasha", 0], ["Kagome", 1], ["Sesshomaru", 0], ["Gon", 0], ["Killua", 0], ["Hisoka", 0], ["Kurapika", 0], ["Yusuke", 0], ["Seiya", 0], ["Shiryu", 0], ["Ikki", 0], ["Hyoga", 0], ["Shun", 0], ["Usagi", 1], ["Motoko", 1], ["Alucard", 0], ["Guts", 0], ["Casca", 1], ["Erza", 1], ["Natsu", 0], ["Lucy", 1], ["Lelouch", 0], ["Kaguya", 1], ["Zero Two", 1], ["Holo", 1], ["Violet", 1], ["Yor", 1], ["Loid", 0], ["Anya", 1], ["Denji", 0], ["Makima", 1], ["Megumin", 1], ["Kazuma", 0], ["Frieren", 1], ["Fern", 1], ["Himmel", 0],
  /* v4.45.0: nomes próprios, para caberem 180 bots */
  ["Aldric", 0], ["Brynhild", 1], ["Cedric", 0], ["Dagna", 1], ["Eldrin", 0], ["Freyda", 1], ["Garrick", 0], ["Helga", 1], ["Ivar", 0], ["Isolde", 1], ["Jorund", 0], ["Kaelis", 1], ["Leoric", 0], ["Lyanna", 1], ["Magnus", 0], ["Mirelle", 1], ["Nolan", 0], ["Nerys", 1], ["Osric", 0], ["Oriana", 1], ["Percival", 0], ["Petra", 1], ["Quillan", 0], ["Rhosyn", 1], ["Roderick", 0], ["Rowena", 1], ["Sigurd", 0], ["Selene", 1], ["Torvald", 0], ["Thalia", 1], ["Ulric", 0], ["Una", 1], ["Valerius", 0], ["Vesper", 1], ["Wulfric", 0], ["Wynne", 1], ["Xander", 0], ["Xanthe", 1], ["Yorick", 0], ["Ysolda", 1], ["Zephyr", 0], ["Zelda", 1], ["Alaric", 0], ["Astrid", 1], ["Baldur", 0], ["Branwen", 1], ["Corvin", 0], ["Calista", 1], ["Darius", 0], ["Deirdre", 1], ["Emrys", 0], ["Elara", 1], ["Fenris", 0], ["Fiora", 1], ["Gareth", 0], ["Gwendolyn", 1], ["Hadrian", 0], ["Hestia", 1], ["Icaro", 0], ["Ilaria", 1], ["Jasper", 0], ["Junia", 1], ["Kaspar", 0], ["Kira", 1], ["Lothar", 0], ["Lunara", 1], ["Marek", 0], ["Maeve", 1], ["Nestor", 0], ["Nyx", 1], ["Orion", 0], ["Ophelia", 1], ["Pryor", 0], ["Phaedra", 1], ["Ragnar", 0], ["Runa", 1], ["Soren", 0], ["Sylvana", 1], ["Tiberius", 0], ["Tamsin", 1], ["Uther", 0], ["Ursula", 1], ["Viggo", 0], ["Vanya", 1], ["Wendel", 0], ["Willow", 1],
];
/* v4.45.0: acabaram os nomes simples? nome + sobrenome de fantasia */
const SOBR = ["Ventoforte", "Pedraclara", "Lobocinza", "Corvonegro", "Rioprata", "Espinhal", "Geada", "Brasaviva", "Folhasseca", "Marealta", "Luanova", "Trovador"];
const NOK = new Set<string>(); const nameOk = (n: string) => { if (!NOK.size) for (const [a] of NAMES) NOK.add(a.toLowerCase()); const q = n.toLowerCase(); if (NOK.has(q)) return true; const i = q.lastIndexOf(" "); return i > 0 && NOK.has(q.slice(0, i)) && SOBR.some((x) => x.toLowerCase() === q.slice(i + 1)); };
const comSobrenome = (k: number): [string, number] => { const [n, f] = NAMES[k % NAMES.length]; return [n.includes(" ") || n.length > 9 ? "Aldric " + SOBR[k % SOBR.length] : n + " " + SOBR[Math.floor(Math.random() * SOBR.length)], n.includes(" ") || n.length > 9 ? 0 : f]; };
/* v4.45.0: carga do servidor (0 a 1), média de ~10 s. v4.61.0: só informa o GM — não segura mais a entrada nem tira bots (pedido do dono do jogo) */
let CARGA = 0; { const { performance: pf } = require("perf_hooks"); let u = pf.eventLoopUtilization(); setInterval(() => { const v = pf.eventLoopUtilization(), d = pf.eventLoopUtilization(v, u); u = v; CARGA = CARGA * 0.5 + d.utilization * 0.5; }, 3000).unref(); }
export const carga = () => CARGA;
const BANNED = new Set(["caio rocha"]);   // nomes que não podem ser usados (bots que já tinham esse nome ganham outro)
const STAT: Record<string, Record<string, number>> = {     // como cada classe distribui os pontos (proporção)
  guerreiro: { str: 3, vit: 1 }, cavaleiro: { str: 2, vit: 2 }, tanque: { vit: 2, str: 2 }, arqueiro: { agi: 3, vit: 1 },
  assassino: { agi: 2, str: 1, vit: 1 }, mago: { int: 3, vit: 1 }, pierrot: { int: 2, agi: 1, vit: 1 },
  necromante: { int: 3, vit: 1 }, druida: { int: 3, vit: 1 },
};
/* portais (iguais aos do servidor) */
const PORT: Record<string, { x: number; z: number; from: number; to: number; nat?: boolean; lvl?: number; tx: number; tz: number }> = {};   // v3.0.0: vem dos NPCs (Aurora ↔ cada cidade)
for (const n of R.NPCS) if (n.portal) PORT[n.id] = { x: n.x, z: n.z, from: R.regAt(n.x, n.z), to: R.regAt(n.portal.to.x, n.portal.to.z), nat: !!n.portal.nat, lvl: n.portal.lvl || 0, tx: n.portal.to.x, tz: n.portal.to.z };
const regOf = (x: number, z = 0) => R.regAt(x, z);   // v3.0.0: região pelo lugar no mapa único
const hyp = (a: any, b: any) => Math.hypot(a.x - b.x, a.z - b.z);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const TARGETED = ["single", "dash", "aoeTarget", "multi", "barrage", "mark", "chainPull", "thunder", "arcRay", "nuke", "debuff", "dreno"];
const DIRECTED = ["shieldThrow", "shieldBeam", "daggerFan", "roll", "stab3", "foilThrow", "xslash", "wave"];
const SELFBUFF = ["buff", "pbuff", "transform", "clone"];
/* zonas de caça (sem chefes, sem chefes de mundo, sem bonecos de treino) */
let HUNT0: any[] | null = null;
const HUNT = (): any[] => HUNT0 || (HUNT0 = R.ZONES.filter((z: any) => !z.wb && z.t !== "espantalho" && z.n > 1 && R.MT[z.t])
  .map((z: any) => ({ ...z, reg: regOf(z.x, z.z), lo: R.MT[z.t].lv[0], hi: R.MT[z.t].lv[1] })));

type Mon = { id: number; type: string; lvl: number; maxHp: number; inst: number; x: number; z: number; hp: number; alive: boolean };
type Task = { x: number; z: number; r: number; reg: number; fn: () => void; why: string; best?: number; prog?: number };

/* v3.2.x anti-vai-e-vem: registro de todos os bots ativos — a lotação do spot conta quem já ESCOLHEU o spot (mesmo viajando), não só quem está lá */
const ALL = new Set<any>();
/* proteção do servidor: os bots rodam no mesmo processo do jogo. LAG = atraso do event loop (ms); acima de ~250 ms os bots pulam ticks até o servidor respirar */
let LAG = 0; { let last = Date.now(); const t: any = setInterval(() => { const n = Date.now(); LAG = Math.max(0, n - last - 500); last = n; }, 500); if (t.unref) t.unref(); }
/* verba de pathfinding: no máximo ~40 ms de A* por segundo somando todos os bots (rotas longas custam até 45 ms cada) */
let PBT = 0, PBS = 0; const pathOk = (now: number) => { if (now - PBT >= 1000) { PBT = now; PBS = 0; } return PBS < 40; };
const SPOT_UP = 3, SPOT_DOWN = 20;
/* v4.9.7: buraco de conteúdo 150–169 (Máquinas acaba no 150, Pântano começa no 170): nessa faixa o bot aceita monstros até 22 níveis acima */
const UPL = (lv: number) => (lv >= 150 && lv < 170 ? 22 : 0);   // spot reserva (quando o da missão está cheio): monstros de até 20 níveis abaixo e até +3 acima do nível do bot

class Bot {
  room: any = null; c: any = null; sid = ""; timer: any = null; alive = true;
  pos = { x: 0, z: 5 }; hp = 1; mp = 1; dead = false; deadAt = 0; lastT = Date.now(); rg = 0; lastCombat = 0;
  mons = new Map<number, Mon>(); drops = new Map<number, any>();
  fk = ""; fkU = 0;   // v4.52.0: forma do Druida
  cd: number[] = Array(16).fill(0); actUntil = 0; skUntil = 0; nextAtk = 0; potAt = 0; buffUntil: number[] = Array(16).fill(0);
  mode = "idle"; modeUntil = 0; tasks: Task[] = []; taskAt = 0; zone: any = null; path: { x: number; z: number }[] | null = null; pathTo = { x: 0, z: 0 }; pathAt = 0; zoneAt = 0; qAt = 0; prefT = ""; qTry: Record<string, number> = {}; qTryReset = 0; lvSeen = 0; tgt: Mon | null = null; wander: any = null; stuckT = 0;
  until = Date.now() + LIFE_MS;
  pv = ""; foe = ""; pvAt = 0; pdownAt = 0; arenaUntil = 0; nextArena = 0; evtAt = 0; nextWar = 0;
  stayUntil = 0; fb = false; rev: { sid: string; until: number } | null = null;   // anti-vai-e-vem: tempo mínimo no spot • spot reserva ativo
  riding = false; rideAt = 0; fightAt = 0; budget = 0;
  dg: { id: string; inst: number; stage: number; done: boolean; at: number } | null = null; dgNext = Date.now() + (process.env.BOT_TEST ? rnd(1, 3) : rnd(3, 12)) * 60_000; dgPath: any = null; tgtAt = 0; dgLost = 0; dgDeaths = 0;   // v4.0.0: calabouços   // v3.9.2: montaria
  /* v4.61.0 */ eqAt = 0; eqFail: Record<string, number> = {}; lootT: any = null; lootU = 0; deaths: number[] = []; avoid = new Map<any, number>(); cedeAt = 0; vestAt = 0; dgFail: Record<string, number> = {}; dgGo = 0;
  lastAct = 0; hpSent = 0; recallAt = 0; nextTown = Date.now() + rnd(6, 12) * 60_000; lastPick = 0; deathLog = 0;
  constructor(public sq: Squad, public acc: { id: number; username: string }, public charId: string, public slot: number, public nat: number) {}
  dC: any = null; dAt: any = null;
  D() { if (this.dAt !== this.c || !this.dC) { this.dC = R.stats(this.c); this.dAt = this.c; } return this.dC; }
  log(...a: any[]) { if (process.env.BOT_LOG) console.log(`[bot ${this.c ? this.c.name : this.charId}]`, ...a); }

  async start(port: number) {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    const Cl = wsClient(), cl = new Cl(`ws://127.0.0.1:${port}`), opt = { token: signToken(this.acc), charId: this.charId };
    let room: any; try { room = await cl.join("world", opt); }                       // join (não cria outra sala)...
    catch { room = await cl.joinOrCreate("world", opt); }                            // ...a não ser que o servidor tenha acabado de voltar e ainda não exista sala
    this.mons.clear(); this.drops.clear(); this.tasks = []; this.zone = null; this.tgt = null; this.pv = ""; this.dead = false;
    this.room = room; this.sid = room.sessionId;
    room.onMessage("sync", (m: any) => { if (m && m.c) { const first = !this.c; this.c = m.c; if (first) { const d = this.D(); this.hp = d.maxHp; this.mp = d.maxMp; } this.afterSync(); } });
    room.onMessage("res", (m: any) => { for (const o of (m && m.out) || []) if (o && o.heal) { const d = this.D(), P = R.POTS[o.heal]; if (!P) continue; if (o.heal === "mp") this.mp = Math.min(d.maxMp, this.mp + d.maxMp * (P.pct || 0.4)); else this.hp = Math.min(d.maxHp, this.hp + d.maxHp * (P.pct || 0.4)); } });
    room.onMessage("mo", (d: any) => {
      for (const a of d.f || []) this.mons.set(a[0], { id: a[0], type: a[1], lvl: a[2], maxHp: a[3], inst: a[4], x: a[5] / 10, z: a[6] / 10, hp: a[8], alive: !!a[9] });
      for (const a of d.u || []) { const o = this.mons.get(a[0]); if (o) { o.x = a[1] / 10; o.z = a[2] / 10; o.hp = a[4]; o.alive = !!a[5]; } }
      for (const id of d.r || []) this.mons.delete(id);
    });
    room.onMessage("dgenter", (m: any) => { this.dgDeaths = 0; this.dg = { id: m.id, inst: m.inst, stage: 0, done: false, at: Date.now() }; this.pos = { x: m.x, z: m.z }; this.mons.clear(); this.drops.clear(); this.tgt = null; this.path = null; this.dgPath = null; this.tasks = []; this.ride(false); this.log("calabouço:", m.id); });
    room.onMessage("dg", (m: any) => { if (this.dg && m) { if (m.stage !== this.dg.stage) this.dgPath = null; this.dg.stage = m.stage | 0; this.dg.done = !!m.done; } });
    room.onMessage("dgleave", (m: any) => { if (Number.isFinite(m && m.x)) this.pos = { x: m.x, z: m.z }; { const g = this.dg; if (g) { if (g.done) { delete this.dgFail[g.id]; this.log("calabouço concluído:", g.id, Math.round((Date.now() - g.at) / 1000) + "s"); } else { const d = R.DUNGEONS.find((x: any) => x.id === g.id); if (d) this.dgFail[g.id] = Math.max(0, this.c.level - d.minLevel - 25) + 12; this.log("calabouço abandonado:", g.id, "etapa", g.stage, "mortes", this.dgDeaths); } } }
      this.dg = null; this.lootT = null; this.dgGo = 0; this.mons.clear(); this.drops.clear(); this.tgt = null; this.path = null; this.dgNext = Date.now() + rnd(8, 20) * 60_000; this.nextTown = 0; });
    room.onMessage("drop", (m: any) => this.drops.set(m.id, { id: m.id, item: m.item, x: m.x, z: m.z, free: Date.now() + (m.lock || 0) }));
    room.onMessage("drm", (m: any) => this.drops.delete(m.id));
    room.onMessage("mhit", (m: any) => this.hurtMon(Number(m.raw) || 0));
    room.onMessage("nw", (m: any) => this.onNw(m));   /* v4.11.0: Guerra das Nações */
    room.onMessage("phit", (m: any) => { if (m && typeof m.by === "string") this.nwHit = { sid: m.by, at: Date.now() }; if (this.dead || !Number.isFinite(m.d)) return; this.hp -= m.d; this.lastCombat = Date.now(); this.hpSent = 0; if (!this.pv) this.markRevenge(m); if (this.hp <= 0 && Date.now() - this.pdownAt > 800) { this.pdownAt = Date.now(); this.room.send("pdown"); } });
    room.onMessage("pvhp", (m: any) => { if (Number.isFinite(m.hp)) this.hp = Math.max(1, m.hp); });
    room.onMessage("correct", (m: any) => { if (Number.isFinite(m.x)) { this.pos.x = m.x; this.pos.z = m.z; } });
    room.onMessage("dinv", (m: any) => this.onDuelInvite(m));
    room.onMessage("duel", (m: any) => {
      if (m.st === "count") { this.pv = "duel"; this.foe = m.foe && m.foe.id; this.pvAt = Date.now() + (m.ms || 5000); this.full(); }
      else if (m.st === "end") { this.pv = ""; this.foe = ""; this.full(); }
    });
    room.onMessage("apw", (m: any) => { this.pws = Array.isArray(m && m.L) ? m.L : []; });
    room.onMessage("apwget", (m: any) => { if (m && m.k === "hp") for (let i = 1; i <= (m.dur || 10); i++) setTimeout(() => { if (!this.dead) { const d = this.D(); this.hp = Math.min(d.maxHp, this.hp + (m.val || 500)); } }, i * 1000); });
    room.onMessage("arena", (m: any) => {
      if (m.st === "in") { this.pv = "arena"; this.pvAt = Date.now() + (m.ms || 5000); this.pos = { x: m.x, z: m.z }; this.full(); this.arenaUntil = Date.now() + 90 * 60_000; }   // v3.1.3: fica enquanto houver jogador (sai 30 s depois do último)
      else if (m.st === "resp") { this.dead = false; this.pos = { x: m.x, z: m.z }; this.full(); this.wander = null; this.tgt = null; }   // v3.2.0: renasce no início da arena
      else if (m.st === "out") { this.pv = ""; this.dead = false; this.pos = { x: m.x, z: m.z }; this.full(); this.nextArena = Date.now() + rnd(30, 60) * 1000; }   // caiu/saiu: volta em 30–60 s se ainda houver jogador
      else if (m.st === "dead") { this.dead = true; this.deadAt = Date.now(); }
      else if (m.st === "resp") { this.dead = false; this.pos = { x: m.x, z: m.z }; this.full(); }
    });
    room.onMessage("war", (m: any) => {
      if (m.st === "in") { this.pv = "war"; this.pvAt = Date.now() + (m.ms || 5000); this.full(); }
      else if (m.st === "out") { this.pv = ""; }
      else if (m.st === "dead") { this.dead = true; this.deadAt = Date.now(); }
      else if (m.st === "resp") { this.dead = false; this.pos = { x: m.x, z: m.z }; this.full(); }
    });
    for (const k of ["chat", "xp", "ahr", "wbs", "wbmsg", "wbr", "wbend", "wbmy", "mailr", "mailn", "trr", "gs", "gr", "ginv", "gu", "ward", "abuff", "gmb", "dmg", "mat", "slam", "fx", "cl", "clspin", "clones", "dgleave", "dgmsg", "dg", "party", "pinv", "matk", "pdmg", "pkfeed", "pcc", "botst", "txp"]) room.onMessage(k, () => {});
    room.onLeave(() => { this.room = null; if (this.alive) this.reconnect(1); });   // v2.6.4: caiu a conexão com o servidor ainda no ar → tenta voltar
    this.timer = setInterval(() => { try { this.tick(); } catch (e) { if (process.env.BOT_LOG) console.error(e); } }, TICK);
  }
  reconnect(n: number) {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (!this.alive || this.sq.stopped) return;
    if (n > 6) { this.alive = false; this.sq.lost(this); return; }
    setTimeout(() => { if (!this.alive || this.sq.stopped) return; this.start(this.sq.mgr.port).then(() => console.log(`[bots] ${this.c ? this.c.name : this.charId} voltou`)).catch(() => this.reconnect(n + 1)); }, 5000 * n);
  }
  stop() { ALL.delete(this); this.alive = false; if (this.timer) clearInterval(this.timer); this.timer = null; try { this.room && this.room.leave(); } catch {} this.room = null; }
  send(t: string, m?: any) { if (this.room) try { this.room.send(t, m); } catch {} }
  act(m: any) { const now = Date.now(); if (now - this.lastAct < 450) return false; this.lastAct = now; this.send("a", m); return true; }
  full() { const d = this.D(); this.hp = d.maxHp; this.mp = d.maxMp; }
  me() { const P = this.jog(); return P ? P.get(this.sid) : null; }
  /* v5.8.1: os bots leem o estado direto do mundo (mesmo processo). Antes cada bot recebia e decodificava, 20x por segundo, o movimento de TODOS os jogadores: custo ao quadrado */
  est(): any { return this.room ? MUNDO.st : null; }
  jog(): any { const e = this.est(); return e ? e.players : null; }

  /* ---------- vida ---------- */
  hurtMon(raw: number) {
    if (this.dead || !this.c) return;
    const d = this.D(); if (R.defRoll(d, null, 0)) return;
    let dmg = raw * (1 - d.def / (d.def + 80)); dmg = R.flatRed(d, null, dmg);
    this.hp -= dmg; this.lastCombat = Date.now();
    if (this.hp <= 0) this.die();
  }
  die() {
    if (this.dead) return; this.hp = 0; this.dead = true; this.deadAt = Date.now(); this.tgt = null; if (this.dg) this.dgDeaths++; else if (!this.pv) this.deaths.push(Date.now()); this.lootT = null; if (this.fraco() > 0) { this.zoneAt = 0; this.stayUntil = 0; } this.tasks = []; this.riding = false;   // o servidor desmonta quem morre
    if (this.pv) { if (Date.now() - this.pdownAt > 800) { this.pdownAt = Date.now(); this.send("pdown"); } }
    this.send("died");
  }
  regen(dt: number) {
    this.rg += dt; if (this.rg < 1) return; this.rg -= 1; if (this.dead) return;
    const d = this.D(), town = R.inTown(this.pos.x, this.pos.z), out = Date.now() - this.lastCombat > 5000;
    if (d.rhp && this.hp < d.maxHp) this.hp = Math.min(d.maxHp, this.hp + d.maxHp * d.rhp);
    if (this.hp < d.maxHp && (out || town)) this.hp = Math.min(d.maxHp, this.hp + d.maxHp * (town ? 0.05 : 0.012));
    if (this.mp < d.maxMp) this.mp = Math.min(d.maxMp, this.mp + 1.5 + d.maxMp * (town ? 0.05 : 0.015));
  }
  potion() {
    const now = Date.now(); if (now - this.potAt < (this.pv ? 6000 : 3000)) return; const d = this.D(), inv = this.c.inv || [];
    const best = (t: string) => { let k = "", pc = 0; for (const s of inv) if (s && s.k === "pot" && String(s.id).startsWith(t) && R.POTS[s.id] && R.POTS[s.id].pct > pc) { pc = R.POTS[s.id].pct; k = s.id; } return k; };
    let k = "";
    if (this.hp < d.maxHp * 0.48 && (k = best("hp"))) { this.potAt = now; this.send("a", { t: "pot", kind: k }); }
    else if (this.mp < d.maxMp * 0.22 && (k = best("mp"))) { this.potAt = now; this.send("a", { t: "pot", kind: k }); }
  }
  potCount(k: string) { return (this.c.inv || []).reduce((a: number, s: any) => a + (s && s.k === "pot" && String(s.id).startsWith(k) ? s.n || 1 : 0), 0); }
  freeSlots() { return (this.c.inv || []).filter((s: any) => !s).length; }

  /* ---------- depois de cada atualização do personagem: atributos, habilidades, equipamento, nação ---------- */
  afterSync() {
    const c = this.c; if (!c || this.dead) return;
    if (c.level !== this.lvSeen) { if (this.lvSeen) { this.stayUntil = 0; this.zoneAt = 0; this.qAt = 0; } this.lvSeen = c.level; }   /* v4.10.2: subiu de nível: olha missões e spot na hora */
    if (this.equipar()) return;   // v4.61.0: equipar vem antes de gastar pontos (antes ficava por último e, com o limite de uma ação a cada 0,45 s, quase nunca chegava a vez)
    if (c.pts > 0) { const w = STAT[c.cls] || { str: 1, vit: 1 }, a = c.alloc || {}, tot = Object.values(w).reduce((x: number, y: number) => x + y, 0) as number, sum = Object.keys(w).reduce((x, k) => x + (a[k] || 0), 0) + 1;
      let best = "", bd = -1e9; for (const k in w) { const d = w[k] / tot - (a[k] || 0) / sum; if (d > bd) { bd = d; best = k; } }
      if (best && this.act({ t: "stat", k: best })) return; }
    if (c.sp > 0) { const C = R.CLASSES[c.cls]; let bi = -1, br = 1e9;
      C.skills.forEach((s: any, i: number) => { const r = (c.sk && c.sk[i]) || 0; if (c.level < s.lv || r >= R.MAXRANK || R.skCost(r) > c.sp) return; const k = r + (["buff", "heal", "clone", "cloak", "taunt", "foilStep", "dashBack"].includes(s.type) ? 3 : 0); if (k < br) { br = k; bi = i; } });
      if (bi >= 0 && this.act({ t: "skup", i: bi })) return; }
    if ((c.tut || 0) < 99) { if (this.act({ t: "tut", s: (c.tut || 0) < 9 ? 9 : 99 })) return; }
    this.petMountEquip();
  }
  /** v4.61.0: veste o que melhora o personagem; lugar vazio veste qualquer peça que sirva. Também é chamada de tempos em tempos (não depende de chegar atualização) */
  equipar(): boolean {
    const up = this.bestUpgrade(); if (up < 0) return false;
    const it = this.c.inv[up], k = JSON.stringify(it); if ((this.eqFail[k] || 0) > 3) return false;
    if (!this.act({ t: "equip", i: up })) return true;   // ainda no intervalo entre ações: tenta de novo no próximo tick
    this.eqFail[k] = (this.eqFail[k] || 0) + 1; if (Object.keys(this.eqFail).length > 60) this.eqFail = {};
    this.log("equipou", R.nm(it)); return true;
  }
  vazios(): string[] { const e = (this.c && this.c.eq) || {}; return ["weapon", "helmet", "armor", "boots", "ring", "ring2", "bracelet", "bracelet2", "earring", "earring2"].filter((k) => !e[k]); }
  /** v4.61.0: quantos níveis abaixo do dele o bot deve caçar: sem equipamento ou morrendo muito, escolhe monstros mais fracos */
  fraco(): number { const now = Date.now(); this.deaths = this.deaths.filter((t) => now - t < 12 * 60_000); return Math.min(Math.floor(this.c.level * 0.5), Math.round(this.vazios().length * this.c.level * 0.02) + Math.max(0, this.deaths.length - 1) * 8); }
  /** v4.1.1: mascote ou montaria que caiu (ou foi comprada): equipa na hora — lugar vazio, ou troca pelo pior se a raridade for maior */
  petMountEquip() {
    const c = this.c, inv: any[] = c.inv || [], ps: any[] = Array.isArray(c.pets) ? c.pets : [null, null];
    const pScore = (p: any) => (p ? ((R.PETS[p.id] && R.PETS[p.id].rar) || 0) * 10 + (p.sl || 0) + (Array.isArray(p.gm) ? p.gm.filter(Boolean).length : 0) : -1);
    let bi = -1, bs = -1; inv.forEach((it: any, i: number) => { if (it && it.k === "pet" && pScore(it) > bs) { bs = pScore(it); bi = i; } });
    if (bi >= 0) { const free = ps.findIndex((x: any) => !x); if (free >= 0) { if (this.act({ t: "peteq", i: bi, s: free })) return; }
      else { const lo = pScore(ps[1]) < pScore(ps[0]) ? 1 : 0; if (bs > pScore(ps[lo]) + 5 && this.act({ t: "peteq", i: bi, s: lo })) return; } }
    const mR = (id: string) => (R.MTS[id] && !R.MTS[id].off ? R.MTS[id].rar : -1);
    let mi = -1, mr = c.mtq ? mR(c.mtq.id) : -1; inv.forEach((it: any, i: number) => { if (it && it.k === "mt" && mR(it.id) > mr) { mr = mR(it.id); mi = i; } });
    if (mi >= 0) this.act({ t: "mteq", i: mi });
  }
  power(c: any) { const d = R.stats(c); return (d.dmg || d.atk || 1) * (1 + Math.min(d.crit || 0, 60) / 100 * ((d.critMul || 1.5) - 1)) * (d.atkSpd || 1) + (d.def || 0) * 1.4 + (d.maxHp || 0) * 0.07; }
  usable(it: any) { const c = this.c; return it && it.k === "eq" && c.level >= (it.req || 0) && (!it.cls || it.cls === R.wcOf(c.cls)) && (!it.xc || it.xc === c.cls) && (it.slot !== "cape" || it.cs === R.capeKind(c.cls)); }
  /** índice do item da mochila que deixa o personagem mais forte (ou -1) — "sabe" o que é item bom ou ruim */
  /** v4.9.1: raro (roxo+) ou perfeito da própria classe: o bot guarda para usar/aprimorar em vez de vender */
  keepRare(it: any) { const c = this.c; return !!it && it.k === "eq" && !it.bd && (R.axPerfect(it) || (it.rar | 0) >= 3) && (!it.cls || it.cls === R.wcOf(c.cls)) && (!it.xc || it.xc === c.cls) && (it.slot !== "cape" || it.cs === R.capeKind(c.cls)) && (it.req || 0) <= c.level + 25; }
  bestUpgrade() {
    const c = this.c, base = this.power(c); let bi = -1, bg = base * 1.01;
    (c.inv || []).forEach((it: any, i: number) => { if (!this.usable(it)) return; const k = R.eqKey(c, it), cur = c.eq && c.eq[k], p = this.power({ ...c, eq: { ...c.eq, [k]: it } });
      if ((this.eqFail[JSON.stringify(it)] || 0) > 3) return;
      let sc = p; if (!cur) sc = Math.max(p, base * 1.011) * 1.0001;   // v4.61.0: lugar vazio: qualquer peça serve
      if (this.keepRare(it) && cur && (cur.plus || 0) > (it.plus || 0) && p > base * 0.8) {   // raro/perfeito: vale pelo que fica depois de aprimorado ao nível do atual
        const pot = this.power({ ...c, eq: { ...c.eq, [k]: { ...it, plus: cur.plus } } }); if (pot > base * 1.05) sc = Math.max(sc, pot * 0.99); }
      if (sc > bg) { bg = sc; bi = i; } });
    return bi;
  }
  /** itens que não servem: todo equipamento que não melhora o personagem é vendido na loja normal */
  junk(): { sell: number[] } {
    const c = this.c, sell: number[] = [], base = this.power(c); let kept = 0;
    (c.inv || []).forEach((it: any, i: number) => {
      if (!it || (it.bd && it.k !== "eq")) return;
      if (this.keepRare(it) && !this.usable(it) && ++kept <= 4) return;   // v4.9.1: raro/perfeito de nível um pouco acima: guarda (até 4) para usar quando chegar no nível
      if (it.k === "eq") {
        if (this.usable(it)) {
          const k = R.eqKey(c, it), p = this.power({ ...c, eq: { ...c.eq, [k]: it } });
          if (p > base * 1.01 || !(c.eq && c.eq[k])) return;
        }
        // Itens vinculados, raros e aprimorados também são vendidos na loja normal.
        sell.push(i);
      }
    });
    if (this.freeSlots() < 4) (c.inv || []).forEach((it: any, i: number) => {
      if (it && it.k === "mat" && !(R.MATS[it.id] && R.MATS[it.id].gem) &&
          it.id !== "ferro" && it.id !== "essencia" && R.sellPrice(it) < 200) sell.push(i);
    });
    return { sell };
  }

  /* ---------- duelo ---------- */
  onDuelInvite(m: any) {
    const c = this.c, lv = Number(m.lv) || 0;
    const ok = !!c && !this.dead && !this.pv && this.mode !== "town" && this.hp > this.D().maxHp * 0.6 && Math.abs(lv - c.level) <= Math.max(1, c.level * 0.1);   // diferença de nível de até 10%
    setTimeout(() => this.send("dans", { ok: ok ? 1 : 0 }), rnd(1500, 4500));
  }

  /* ---------- cérebro ---------- */
  tick() {
    const now = Date.now(), dt = Math.min(1, (now - this.lastT) / 1000); this.lastT = now;
    if (!this.c || !this.room) return;
    ALL.add(this);
    if (LAG > 250 && Math.random() < Math.min(0.9, LAG / 1000)) return;   // servidor sobrecarregado: este bot pula o tick
    if (now > this.until) { this.stop(); this.sq.lost(this); return; }   // v2.6.1: cada bot sai 2 h depois de entrar
    const me = this.me();
    if (me && hyp(me, this.pos) > 5) { this.pos.x = me.x; this.pos.z = me.z; }   // teleporte (portal, retorno, renascer, avanço)
    this.regen(dt);
    if (now - this.hpSent > (this.pv ? 400 : 2500)) { this.hpSent = now; const d = this.D(); this.send("hp", { hp: Math.max(0, Math.round(this.hp)), max: Math.round(d.maxHp) }); }   // v3.2.0: o servidor lê "max" (com "mhp" a barra do bot ficava sempre cheia)
    if (this.dead) { this.whileDead(now); return; }
    if (me && me.dead) { if (now - this.deadAt > 15_000) { this.dead = true; this.deadAt = now - 4000; } return; }
    this.potion();
    if (this.nwS) { this.nwTick(now); return; }
    if (this.pv) { this.pvpTick(now); return; }
    if (this.rev && this.revengeTick(now)) return;   // levou golpe de jogador em zona PK: revida
    if (now - this.eqAt > 2500) { this.eqAt = now; this.equipar(); }
    if (this.loot(now)) return;
    if (this.tasks.length) { this.runTasks(now); return; }
    this.decide(now);
  }
  whileDead(now: number) {
    const me = this.me();
    if (this.nwS) { if (me && !me.dead && now - this.deadAt > 1500) { this.dead = false; this.full(); return; } if (!this.nwPicked) { this.nwPicked = 1; this.send("nw", { op: "rs", i: this.nwSpawnPick() }); } return; }
    if (me && !me.dead && now - this.deadAt > 2500) { this.dead = false; const d = this.D(); this.hp = d.maxHp * (this.pv ? 1 : 0.7); this.mp = d.maxMp * (this.pv ? 1 : 0.5); this.tgt = null; if (!this.pv) this.nextTown = 0; return; }
    if (now - this.deadAt < (this.pv === "arena" ? 4000 : this.pv === "war" ? 7000 : rnd(5000, 8000)) || now - this.pdownAt < 3500) return;
    this.pdownAt = now;
    if (this.pv === "arena") this.send("arena", { op: "revive" }); else this.send("revive");   // na guerra o servidor faz renascer na base da nação
  }
  /* anda até (x,z) — devolve true quando chega */
  /* v3.9.2: montaria — monta para andar longe (fora de luta), desce para lutar; montado anda +30/45/60% (o servidor aceita até 14 m/s) */
  ride(on: boolean) {
    const c = this.c, Z = c && c.mtq && R.MTS[c.mtq.id];
    if (on && (!Z || Z.off || this.pv || this.dead || regOf(this.pos.x, this.pos.z) === 600 || regOf(this.pos.x, this.pos.z) === 1800 || regOf(this.pos.x, this.pos.z) === 3000)) on = false;
    if (on === this.riding) return; const now = Date.now(); if (on && now - this.rideAt < 2500) return;
    this.rideAt = now; this.riding = on; this.send("mnt", { on: on ? 1 : 0 });
  }
  spd() { return SPEED * (this.riding && this.c && this.c.mtq ? 1 + R.mtSpd(this.c.mtq.id) : 1); }
  go(x: number, z: number, r = 1.2) {
    if (this.dg) return this.goDg(x, z, r);
    if (x <= 450) { const q = CASA.empurra(x, z); if (q.b) { x = q.x; z = q.z; } }   // v4.54.0: destino dentro de uma casa vira o ponto mais perto do lado de fora
    if (Math.hypot(x - this.pos.x, z - this.pos.z) <= r) { this.path = null; return true; }
    if (!this.riding && Math.hypot(x - this.pos.x, z - this.pos.z) > 20 && Date.now() - this.fightAt > 4000) this.ride(true);
    { /* v3.1.7: desempacar — se em 6 s andou menos de 0,5 m (parede, casa, servidor corrigindo), refaz o caminho e dá 2,5 s de volta por um ponto livre ao lado */
      const now = Date.now();
      if (this.detour && now < this.detour.until && this.pos.x <= 450) { const dx = this.detour.x - this.pos.x, dz = this.detour.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d > 0.6) { this.anda(dx, dz, d, Math.min(d, this.spd() * TICK / 1000)); return false; } }
      this.detour = null;
      if (now - this.stkT > 3000) { if (this.stkT && Math.hypot(this.stkP.x - this.pos.x, this.stkP.z - this.pos.z) < 0.5 && this.pos.x <= 450) {
          this.path = null; this.pathAt = 0; const a = rnd(0, 6.28);
          for (let k = 0; k < 8; k++) { const qx = this.pos.x + Math.cos(a + k * 0.8) * 4, qz = this.pos.z + Math.sin(a + k * 0.8) * 4; if (livreBot(qx, qz)) { this.detour = { x: qx, z: qz, until: now + 2500 }; break; } } }
        this.stkT = now; this.stkP = { x: this.pos.x, z: this.pos.z }; } }
    if (this.pos.x <= 450 && x <= 450) {                                // v3.0.0: no mapa, contorna rios, montanhas e muros (A*)
      const now = Date.now();
      if (!this.path || Math.hypot(this.pathTo.x - x, this.pathTo.z - z) > 3 || now - this.pathAt > 20_000) {
        if (pathOk(now)) { const t0 = performance.now(); this.path = findPath(this.pos.x, this.pos.z, x, z) || [{ x, z }]; PBS += performance.now() - t0; this.pathTo = { x, z }; this.pathAt = now; }
        else if (!this.path) return false;   // sem verba de A* neste segundo: espera o próximo tick (se já tinha caminho, segue o antigo)
      }
      let w = this.path[0]; while (this.path.length > 1 && Math.hypot(w.x - this.pos.x, w.z - this.pos.z) < 1.2) { this.path.shift(); w = this.path[0]; }
      if (this.path.length > 1) { const dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = Math.hypot(dx, dz) || 1, st = Math.min(d, this.spd() * TICK / 1000); this.anda(dx, dz, d, st); return false; }
    }
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d <= r) return true;
    this.anda(dx, dz, d, Math.min(d - r * 0.6, this.spd() * TICK / 1000)); return false;
  }
  /** v4.54.0: um passo que não atravessa casa: encosta e escorrega pela parede; se a parede barrar de frente, refaz o caminho e contorna */
  anda(dx: number, dz: number, d: number, st: number) {
    const x0 = this.pos.x, z0 = this.pos.z; let x = x0 + (dx / d) * st, z = z0 + (dz / d) * st;
    if (x <= 450) { const q = CASA.empurra(x, z); if (q.b) { const k = Math.hypot(q.x - x0, q.z - z0), m = Math.min(1, st / (k || 1)); x = x0 + (q.x - x0) * m; z = z0 + (q.z - z0) * m; if (k < st * 0.35 && Date.now() - this.pathAt > 700) this.path = null; } }
    if (x <= 450 && !R.walkAt(x, z) && R.walkAt(x0, z0)) { if (R.walkAt(x, z0) && Math.abs(x - x0) > 0.05) z = z0; else if (R.walkAt(x0, z) && Math.abs(z - z0) > 0.05) x = x0; else { x = x0; z = z0; this.path = null; } }   // rio, muro: escorrega em vez de insistir
    this.pos.x = x; this.pos.z = z; this.send("move", { x, z });
  }
  /* chegar em outra região: pelos portais (sempre passando por Aurora) */
  travel(to: number, now: number, gx?: number, gz?: number) {
    const cur = regOf(this.pos.x, this.pos.z); if (cur === to || cur === 600 || cur === 1800 || cur === 3000) return true;
    /* v4.10.9: o mapa antigo é um continente só (todas as cidades ligadas por terra). Se ir andando até o destino é mais curto que pelo portal, anda.
       Antes: o bot saía do portal na cidade certa, o caminho até o spot passava por um trecho que o regAt chama de outra região,
       e ele voltava andando para o portal — vai e vem sem fim. */
    if (gx !== undefined && gz !== undefined && gx <= 450 && gz > -480 && this.pos.x <= 450 && this.pos.z > -480) {
      const hop = this.nextHop(cur, to), P = PORT[hop]; if (!P) return true;
      const walk = Math.hypot(gx - this.pos.x, gz - this.pos.z), via = Math.hypot(P.x - this.pos.x, P.z - this.pos.z) + Math.hypot(gx - P.tx, gz - P.tz);
      if (walk <= via * 1.15 + 20) return true;
    }
    // v3.0.0: Aurora tem um portal para cada cidade; das outras, o portal volta para Aurora (Máquinas: só com nação)
    const pid = this.nextHop(cur, to);   // v4.9.1: caminho de portais (Aurora → Maré → Terras Mortas, Aurora → Nevasca → Arquipélago Celeste...)
    const P = PORT[pid]; if (!P) return true;
    if (this.go(P.x, P.z, 3) && now - this.recallAt > 2500) { this.recallAt = now; this.send("portal", { id: pid }); }
    return false;
  }
  /** v4.9.1: próximo portal (busca em largura no grafo de portais, respeitando nível e nação); o mais perto quando há empate */
  nextHop(cur: number, to: number): string {
    const ok = (k: string) => (!PORT[k].nat || !!this.c.nat) && (PORT[k].lvl || 0) <= this.c.level;
    const prev = new Map<number, string>(); prev.set(cur, ""); const q = [cur];
    while (q.length) { const r = q.shift() as number; if (r === to) break;
      const ks = Object.keys(PORT).filter((k) => PORT[k].from === r && ok(k) && !prev.has(PORT[k].to)).sort((a, b) => (r === cur ? hyp(PORT[a], this.pos) - hyp(PORT[b], this.pos) : 0));
      for (const k of ks) { if (prev.has(PORT[k].to)) continue; prev.set(PORT[k].to, k); q.push(PORT[k].to); } }
    if (!prev.has(to)) return ""; let r = to, k = prev.get(r) as string; while (k && PORT[k].from !== cur) { r = PORT[k].from; k = prev.get(r) as string; } return k || "";
  }
  bestReg() {
    const lv = this.c.level, ok = (r: number) => this.regOk(r);
    const zs = HUNT().filter((z) => ok(z.reg) && z.lo <= lv + 2 + UPL(lv)); if (!zs.length) return 0;
    const top = zs.reduce((a, b) => (b.lo > a.lo ? b : a)); return top.reg;
  }
  pickZone(reg: number) {
    const lv = this.c.level, zs = HUNT().filter((z) => z.reg === reg && z.lo <= lv + 2 + UPL(lv)).sort((a, b) => b.lo - a.lo);
    return zs.length ? pick(zs.slice(0, Math.min(2, zs.length))) : null;
  }
  npcs(tab: string, reg: number) { return R.NPCS.filter((n: any) => n.tabs && n.tabs.includes(tab) && regOf(n.x, n.z) === reg); }
  nearestNpc(tab: string, reg = regOf(this.pos.x, this.pos.z)) { const L = this.npcs(tab, reg); return L.length ? L.reduce((a: any, b: any) => (hyp(b, this.pos) < hyp(a, this.pos) ? b : a)) : null; }

  decide(now: number) {
    if (this.dg) { this.dgTick(now); return; }   // v4.0.0
    { const me: any = this.me(); if (me && me.inst) { if (!this.dgLost) this.dgLost = now; else if (now - this.dgLost > 20_000) { this.dgLost = now; this.send("dgexit", { btn: 1 }); } return; } this.dgLost = 0; }   // já entrou mas o "dgenter" ainda não chegou: espera (antes o bot pedia "voltar à cidade" e saía na hora)
    const c = this.c, d = this.D(), reg = regOf(this.pos.x, this.pos.z);
    if (reg === 600 || reg === 1800) { if (now - this.recallAt > 11_000) { this.recallAt = now; this.send("recall"); } return; }
    // 1) cidade: mochila cheia, sem poções, missões para entregar ou de tempos em tempos
    if (this.vazios().length >= 2 && now > this.vestAt && (c.gold || 0) >= 1200 + c.level * 60) { this.vestAt = now + 4 * 60_000; if (this.planVestir()) return; }   // v4.61.0
    if (now > this.nextTown || this.freeSlots() <= 3 || (this.potCount("hp") < 3 && c.gold >= 150)) { this.planTown(now); if (this.tasks.length) return; }
    // 2) nação (Nv 50): metade do esquadrão em cada nação
    if (!c.nat && c.level >= R.NAT_LV) { const n = this.nearestNpc("nacao") || this.nearestNpc("nacao", 0); if (n) { this.task(n, () => this.act({ t: "nation", n: this.nat, npc: n.id }), "nação"); return; } }
    // 2b) v3.1.3: evento do Noel — pega o pacote do maior nível liberado (e vende o antigo quando o novo for melhor)
    if (R.evtOn() && now > this.evtAt) { const got = (c.evt && c.evt.got) || {}, L = [...R.EVT.lvs].reverse().find((l: number) => c.level >= l);
      if (L && !got[L]) { this.evtAt = now + 90_000; const n = R.NPCS.find((x: any) => x.id === "evento");
        if (n && this.freeSlots() >= 10) { this.task(n, () => this.act({ t: "evclaim", lv: L, npc: n.id }), "pacote do Noel Nv " + L); return; }
        if (n) { this.planTown(now); if (this.tasks.length) return; } } }
    // 3) Arena PK quando um jogador de verdade estiver lá
    if (c.level >= BOT_ARENA_LV && c.nat && now > this.nextArena && this.hp > d.maxHp * 0.6 && this.humanInArena()) { /* v3.0.1: só vai se houver jogador de verdade na arena • v3.1.3: Nv 50, vai na hora, de qualquer mapa (Mestre da Arena mais perto ou o de Aurora) */ const n = this.nearestNpc("arena", reg) || this.nearestNpc("arena", 0); if (n) { this.nextArena = now + rnd(25, 40) * 60_000; this.task(n, () => this.send("arena", { op: "enter" }), "arena"); return; } }
    // 3b) v4.0.0: de vez em quando entra num calabouço (compra o ingresso no Guardião e vai ao portal)
    if (now > this.dgNext && this.planDungeon(now)) return;
    // 4) Cidade das Máquinas (guerra) para quem tem nação e Nv 130
    if (c.nat && c.level >= R.WAR.minLv) { if (now > this.nextWar) { this.nextWar = now + rnd(20, 40) * 60_000; this.mode = c.level <= R.WAR.minLv + 40 && Math.random() < 0.12 ? "war" : "hunt"; }   // v4.9.1: guerra de vez em quando (antes 55% do tempo) — o foco é missão e nível
      if (this.mode === "war") { if (!this.travel(-900, now)) { this.zone = null; return; } if (!this.zone || this.zone.reg !== -900) this.zone = this.pickZone(-900); this.prefT = ""; this.hunt(now); return; } }
    // 5) v2.6.2: missões — entrega as prontas, aceita novas (de qualquer mapa liberado), caça o alvo da missão
    if (this.questWork(now)) return;
    // 6) caçar: o alvo da missão ativa ou o spot que dá mais XP sem estar lotado (2+ jogadores → próximo spot)
    // anti-vai-e-vem: só reavalia o spot depois do tempo mínimo (stayUntil) e com intervalo sorteado, para o esquadrão não trocar de spot todo junto
    if (!this.zone || (now > this.zoneAt && now > this.stayUntil)) { const z = this.chooseZone(); if (z !== this.zone) { this.zone = z; this.wander = null; this.tgt = null; this.stayUntil = now + (this.fb ? rnd(3, 5) : rnd(5, 9)) * 60_000; if (z) this.log("spot:", z.t, "reg", z.reg, this.prefT ? "(missão)" : this.fb ? "(reserva: spot da missão cheio)" : "(XP)"); } this.zoneAt = now + rnd(15, 30) * 1000; }
    if (!this.zone) { const t = R.WORLD.CITY[0].sp; this.go(t[0], t[1], 3); return; }
    /* v4.61.0: está aqui só para subir de nível e apareceu alguém com a missão deste spot: dá o lugar e procura outro */
    if (this.zone && this.prefT !== this.zone.t && now > this.cedeAt) { this.cedeAt = now + 2000;
      if (hyp(this.pos, this.zone) < this.zone.r + 30 && this.donoChegou(this.zone)) { const old = this.zone; this.avoid.set(old.t, now + 6 * 60_000); this.fb = true; this.zone = this.fallbackZone(); this.tgt = null; this.wander = null; this.stayUntil = now + rnd(3, 5) * 60_000; this.zoneAt = now + 60_000; if (this.zone !== old) { this.log("cedeu o spot", old.t, "para quem tem a missão → foi para", this.zone ? this.zone.t : "-"); return; } } }
    // perto do spot não pega portal: a borda do spot pode cruzar o bioma de outra região (regAt) e mandava o bot de volta pelo portal
    const atZone = hyp(this.pos, this.zone) < this.zone.r + 30;
    if (!atZone && !this.travel(this.zone.reg, now, this.zone.x, this.zone.z)) return;
    this.hunt(now);
  }
  /* ---------- v2.6.2: missões ---------- */
  /* v4.9.1: Terras Mortas (200+) e Arquipélago Celeste (300+) entram na lista — antes o bot parava de evoluir perto do 200.
     A Cidade das Máquinas (mapa PK) só no modo guerra: caçar e fazer missão lá deixava o bot preso brigando com jogadores. */
  /* v4.9.7: do 130 ao 171 a Cidade das Máquinas é o ÚNICO mapa com monstros do nível (Vulcão acaba no 129, Pântano começa no 170).
     Sem ela (v4.9.1) o bot caía num spot de XP quase zero, ficava trocando de mapa pelos portais e parava no ~140–150. */
  /** v4.10.2: mapa alcançável pelos portais (nível/nação), independente de caçar lá */
  canGo(r: number) { const cur = regOf(this.pos.x, this.pos.z); return r === cur || !!this.nextHop(cur, r); }
  regOk(r: number) { const lv = this.c.level; return r === 0 || (r === 300 && lv >= 50) || (r === -300 && lv >= 75) || (r === -600 && lv >= 100) || (r === -900 && lv >= 130 && !!this.c.nat && (this.mode === "war" || lv < 172)) || (r === 1200 && lv >= 150) || (r === 1500 && lv >= 200) || (r === 2100 && lv >= 300); }   // o mapa é livre; o bot só vai onde aguenta
  qZones(q: any) { return HUNT().filter((z) => z.t === q.tg && this.regOk(z.reg)); }
  doable(q: any) { const T = R.MT[q.tg], lv = this.c.level, f = this.fraco(); if (!T || T.boss || T.wb) return false; if (T.lv[0] > lv - f + 3 + UPL(lv) || T.lv[1] < lv - 22 - f) return false; return this.qZones(q).length > 0; }
  /** quantos OUTROS estão no spot: bots pelo spot escolhido (mesmo viajando) + jogadores de verdade pela posição */
  crowd(z: any) { let n = 0; const bs = new Set<string>(); for (const b of ALL) { if (b.sid) bs.add(b.sid); if (b !== this && b.alive && b.room && b.zone === z) n++; }
    const P = this.jog(); if (P) P.forEach((p: any, sid: string) => { if (sid !== this.sid && !bs.has(sid) && hyp(p, z) < z.r + 6) n++; }); return n; }
  /** tem vaga? (até 3 bots por spot; quem já está nele tolera um pouco mais) */
  free(z: any) { const cr = this.crowd(z); return z === this.zone ? cr < 4 : cr < 2; }
  /** v4.61.0: quem está no spot SÓ para subir de nível sai quando chega alguém da missão, então não ocupa vaga para quem tem a missão */
  crowdM(z: any) { let n = 0; for (const b of ALL) if (b !== this && b.alive && b.room && b.zone === z && b.prefT !== z.t) n++; return Math.max(0, this.crowd(z) - n); }
  freeM(z: any) { const cr = this.crowdM(z); return z === this.zone ? cr < 4 : cr < 2; }
  /** chegou alguém (bot ou jogador) com a missão deste spot? */
  donoChegou(z: any): boolean {
    for (const b of ALL) if (b !== this && b.alive && b.room && b.zone === z && b.prefT === z.t && hyp(b.pos, z) < z.r + 22) return true;
    const P = this.jog(); let sim = false;
    if (P) P.forEach((p: any, sid: string) => { if (!sim && sid !== this.sid && !p.inst && hyp(p, z) < z.r + 12 && BOTS.missaoDe(sid, z.t)) sim = true; });
    return sim;
  }
  evita(z: any) { const t = this.avoid.get(z.t); if (!t) return false; if (t < Date.now()) { this.avoid.delete(z.t); return false; } return true; }
  /** spot reserva: qualquer spot VAZIO que o bot aguente (primeiro −20/+3 níveis; depois qualquer um mais fraco); sem nenhum vazio, um com vaga; em último caso o menos cheio.
   *  v4.61.0: vazio vem antes de "com vaga", e a busca não para mais nos 20 níveis abaixo */
  fallbackZone() {
    const cur = regOf(this.pos.x, this.pos.z), lv = this.c.level - this.fraco();
    const all = HUNT().filter((z) => this.regOk(z.reg) && z.lo <= lv + SPOT_UP + UPL(lv) && !this.evita(z));
    if (!all.length) {   // nível baixo: poucos tipos de monstro; aceita outro spot do mesmo tipo, desde que ninguém da missão esteja nele
      const o = HUNT().filter((z) => this.regOk(z.reg) && z !== this.zone && z.lo <= lv + SPOT_UP + UPL(lv) && !this.donoChegou(z)); if (!o.length) return this.zone;
      return o.sort((a, b) => (this.crowd(a) - this.crowd(b)) || (hyp(a, this.pos) - hyp(b, this.pos)))[0]; }
    const perto = all.filter((z) => z.hi >= lv - SPOT_DOWN), ord = (L: any[]) => { const x = new Map(L.map((z) => [z, this.zoneXp(z)])); return L.sort((a, b) => ((a.reg === cur ? 0 : 1) - (b.reg === cur ? 0 : 1)) || ((x.get(b) as number) - (x.get(a) as number)))[0]; };
    for (const L of [perto, all]) { const v = L.filter((z) => this.crowd(z) === 0); if (v.length) return L === perto ? ord(v) : v.sort((a, b) => b.hi - a.hi)[0]; }
    const fr = perto.filter((z) => this.free(z)); if (fr.length) return ord(fr);
    return (perto.length ? perto : all).sort((a, b) => (this.crowd(a) - this.crowd(b)) || (this.zoneXp(b) - this.zoneXp(a)))[0];
  }
  questWork(now: number): boolean {
    if (now < this.qAt) return false; this.qAt = now + 4000;
    if (now > (this.qTryReset || 0)) { this.qTryReset = now + 10 * 60_000; this.qTry = {}; }   /* v4.10.2: zera as tentativas a cada 10 min (antes só zerava ao aceitar missão nova — uma entrega que falhou 4 vezes nunca mais era tentada) */
    const c = this.c, st = c.quests || {}, cur = regOf(this.pos.x, this.pos.z);
    // 1) entregar as concluídas
    for (const id of Object.keys(st)) { const s0 = st[id], q = R.QUESTS.find((x: any) => x.id === id); if (!q || s0.done || s0.n < q.qty) continue;
      const n = R.NPCS.find((x: any) => x.id === q.npc); if (!n || !this.canGo(regOf(n.x, n.z))) continue;   /* v4.10.2: entregar pode em qualquer mapa que o bot alcança (antes: só onde ele caça — missão da Cidade das Máquinas ficava sem entregar)*/
      if ((this.qTry[id] = (this.qTry[id] || 0) + 1) > 4) continue;   // não conseguiu entregar 4 vezes: deixa para depois
      this.task(n, () => this.send("a", { t: "qt", id }), "entregar missão " + q.t); this.zoneAt = 0; this.stayUntil = 0; return true; }
    // 2) já tem missão em andamento que dá para fazer: vai caçar
    const act = Object.keys(st).filter((id) => { const q = R.QUESTS.find((x: any) => x.id === id); return q && !st[id].done && st[id].n < q.qty && this.doable(q); });
    if (act.length >= 2) return false;
    // 3) aceitar: primeiro no mapa atual, depois nos outros mapas liberados; as mais antigas (nível menor) primeiro
    const av = R.QUESTS.filter((q: any) => { if (st[q.id] || (this.qTry[q.id] || 0) > 3 || !R.qOpen(c, q) || (q.need && q.need > c.level) || !this.doable(q)) return false; const n = R.NPCS.find((x: any) => x.id === q.npc); return n && this.regOk(regOf(n.x, n.z)); })
      .map((q: any) => ({ q, n: R.NPCS.find((x: any) => x.id === q.npc), lo: R.MT[q.tg].lv[0] }))
      .sort((a: any, b: any) => (regOf(a.n.x, a.n.z) === cur ? 0 : 1) - (regOf(b.n.x, b.n.z) === cur ? 0 : 1) || a.lo - b.lo);
    if (!av.length) return false;
    const first = av[0], take = [first, ...av.slice(1).filter((x: any) => x.n.id === first.n.id)].slice(0, 3 - act.length);
    for (const x of take) { this.qTry[x.q.id] = (this.qTry[x.q.id] || 0) + 1; this.task(x.n, () => this.send("a", { t: "qa", id: x.q.id }), "aceitar missão " + x.q.t); }
    this.zoneAt = 0; this.stayUntil = 0; if (now > (this.qTryReset || 0)) { this.qTryReset = now + 15 * 60_000; for (const k in this.qTry) if (!take.some((x: any) => x.q.id === k)) delete this.qTry[k]; }
    return true;
  }
  zoneXp(z: any) { const T = R.MT[z.t]; try { return R.xpFor(T, Math.round((z.lo + z.hi) / 2), this.c.level) * (z.n || 1); } catch { return 0; } }
  chooseZone() {
    const c = this.c, st = c.quests || {}; let blocked = false; this.fb = false;
    // missão ativa: o spot do alvo com vaga (o atual, se ainda tiver; senão o menos cheio e mais perto)
    for (const id of Object.keys(st)) { const q = R.QUESTS.find((x: any) => x.id === id); if (!q || st[id].done || st[id].n >= q.qty || !this.doable(q)) continue;
      const zs = this.qZones(q).sort((a, b) => this.crowdM(a) - this.crowdM(b) || hyp(a, this.pos) - hyp(b, this.pos));
      const z = (this.zone && zs.includes(this.zone) && this.freeM(this.zone)) ? this.zone : zs.find((x: any) => this.freeM(x));
      if (z) { this.prefT = q.tg; return z; }
      blocked = true; }
    this.prefT = "";
    // todos os spots das missões ativas estão cheios: fica em outro spot disponível (−20/+3 níveis) em vez de brigar por vaga; volta quando abrir (reavalia a cada 4-7 min)
    if (blocked) { this.fb = true; return this.fallbackZone(); }
    // sem missão: o spot de mais XP com vaga; sem vaga em nenhum, o reserva
    const zs = HUNT().filter((z) => this.regOk(z.reg) && z.lo <= c.level - this.fraco() + 2 + UPL(c.level) && !this.evita(z)).sort((a, b) => this.zoneXp(b) - this.zoneXp(a));
    if (this.zone && zs.includes(this.zone) && this.free(this.zone)) return this.zone;
    for (const z of zs.slice(0, 12)) if (this.crowd(z) === 0) return z;
    for (const z of zs) if (this.free(z)) return z;
    this.fb = true; return this.fallbackZone() || (this.zone && zs.includes(this.zone) ? this.zone : (zs[0] || null));
  }
  /* v3.1.7: o ponto de chegada era sorteado atrás do NPC e às vezes caía dentro de uma casa — o bot ficava empurrando a parede para sempre.
     Agora ele só precisa chegar a 4,5 m do NPC (o servidor aceita até 8 m) e, se empacar, faz a ação de onde está ou contorna. */
  task(n: any, fn: () => void, why: string) { this.tasks.push({ x: n.x, z: n.z, r: 4.5, reg: regOf(n.x, n.z), fn, why, best: 1e9, prog: 0 }); }
  runTasks(now: number) {
    const t = this.tasks[0];
    if (!this.travel(t.reg, now, t.x, t.z)) return;
    const dn = Math.hypot(t.x - this.pos.x, t.z - this.pos.z);
    if (t.best === undefined) t.best = 1e9;
    if (dn < t.best - 0.5) { t.best = dn; t.prog = now; } else if (!t.prog) t.prog = now;
    if (dn > t.r && now - t.prog > 8000) {   // empacou: perto o bastante já resolve; senão contorna por um ponto livre ao lado
      if (dn <= 6.5) { this.path = null; this.taskAt = now; this.tasks.shift(); try { t.fn(); } catch {} return; }
      t.prog = now; }
    if (!(t as any).t0) (t as any).t0 = now;   /* v4.10.2: o prazo de 2,5 min conta da chegada no mapa do NPC (antes contava da última tarefa: depois de caçar 10 min a entrega era descartada no primeiro passo) */
    if (!this.go(t.x, t.z, t.r)) { if (now - (t as any).t0 > 150_000) { this.tasks.shift(); this.taskAt = now; } return; }
    if (now - this.taskAt < 900) return;
    this.taskAt = now; this.tasks.shift(); try { t.fn(); } catch {}
  }
  /** v3.8.3: Minério de Ferro e Essência Arcana que sobram vão para o leilão (guarda 30 ferros e 20 essências para aprimorar a própria arma) */
  /** v4.0.0: vale anunciar no leilão? perfeito: sempre • azul/roxo com atributo que não melhora o bot • nunca branco/verde */
  ahWorthy(it: any) {
    if (!it || it.k !== "eq" || it.bd || (it.rar | 0) < 2) return false;
    if (R.axPerfect(it)) return true;
    if (!(Array.isArray(it.ax) && it.ax.length)) return false;
    if (this.usable(it)) { const c = this.c, k = R.eqKey(c, it); if (this.power({ ...c, eq: { ...c.eq, [k]: it } }) > this.power(c) * 1.01) return false; }   // melhor que o equipado: fica para usar
    return true;
  }
  /** v4.0.0: anuncia no leilão (até 3 por vez, um a cada 2,5 s; o servidor dá o preço: perfeitos com Taxa/Dano Crítico/Amp. de 700 mi a 5 bi) */
  sellGear() {
    return;   // v4.9.1: equipamento raro/perfeito não vai mais para o leilão — o bot usa e aprimora
    const keys = (this.c.inv || []).filter((it: any) => this.ahWorthy(it)).slice(0, 3).map((it: any) => JSON.stringify(it)); let dl = 6000;
    for (const k of keys) { setTimeout(() => { const i = (this.c.inv || []).findIndex((s: any) => s && JSON.stringify(s) === k); if (i >= 0) this.send("ah", { op: "sell", i, qty: 1, auto: 1 }); }, dl); dl += 2500; }
  }
  sellMats() {
    const inv = this.c.inv || [], KEEP: Record<string, number> = { ferro: 160, essencia: 90 };   // v4.9.1: guarda mais material para aprimorar o equipamento todo
    let dl = 0;
    for (const id of Object.keys(KEEP)) {
      let have = 0, i0 = -1; inv.forEach((s: any, i: number) => { if (s && s.k === "mat" && s.id === id && !s.bd) { have += s.n || 1; if (i0 < 0) i0 = i; } });
      const qty = have - KEEP[id]; if (qty >= 10 && i0 >= 0) { const msg = { op: "sell", i: i0, qty, auto: 1 }; setTimeout(() => this.send("ah", msg), dl); dl += 2500; }   // um anúncio por vez
    }
  }
  /** passeio na cidade: vender na loja normal, comprar poções, missões, gemas e aprimorar */
  planTown(now: number) {
    const c = this.c, reg = regOf(this.pos.x, this.pos.z) === 1800 ? 0 : regOf(this.pos.x, this.pos.z);
    this.sellMats(); this.sellGear();
    this.nextTown = now + rnd(9, 16) * 60_000; this.tasks = []; this.taskAt = now;
    const shop = this.nearestNpc("vender", reg) || this.nearestNpc("vender", 0); if (!shop) return;
    this.task(shop, () => {
      const idx = this.junk().sell;
      if (idx.length) this.send("a", { t: "sellmany", npc: shop.id, idx });
    }, "vender na loja");
    const L = R.SHOPS[shop.shop || "aurora"] || [];
    const buy = (kind: string, want: number) => { const pots = L.map((x: any) => { try { const it = x.mk(c); return it.k === "pot" && String(it.id).startsWith(kind) ? { x, it } : null; } catch { return null; } }).filter(Boolean) as any[];
      pots.sort((a, b) => (R.POTS[b.it.id].pct - R.POTS[a.it.id].pct) || ((b.it.n || 1) - (a.it.n || 1)));   // a melhor poção, de preferência em pacote
      const one = pots.length ? pots[0].x : null;
      if (!one) return; let have = this.potCount(kind); for (let k = 0; k < 8 && have < want; k++) { const n = (() => { try { return one.mk(c).n || 1; } catch { return 1; } })(); have += n;
        this.tasks.push({ x: shop.x + rnd(-1, 1), z: shop.z + rnd(1, 2), r: 2.2, reg: regOf(shop.x, shop.z), why: "comprar", fn: () => { const cost = (() => { try { return one.c(this.c); } catch { return 1e9; } })(); if (this.c.gold > cost * 2.5 && this.freeSlots() > 0) this.send("a", { t: "buy", npc: shop.id, id: one.id }); } }); } };
    buy("hp", 15 + Math.min(25, Math.floor(c.level / 4)));
    if (["mago", "pierrot", "cavaleiro"].includes(R.bcOf(c.cls)) || c.level > 30) buy("mp", 8 + Math.min(15, Math.floor(c.level / 6)));
    // v3.9.2: mascotes, montaria e gemas (escolhe a gema que mais aumenta a força e cabe no bolso)
    this.budget = (c.gold || 0) - this.reserve(); this.planPet(reg); this.planMount(); this.planGems(reg);   // um orçamento só para as três compras
    // aprimorar a arma (até +4) quando há material
    // v4.9.1: aprimora o equipamento todo (arma primeiro, depois o de menor +), só com material e ouro sobrando — até 6 tentativas por visita
    const fe = this.nearestNpc("aprimorar", reg);
    if (fe && this.upPick()) for (let k = 0; k < 6; k++) this.task(fe, () => { const s = this.upPick(); if (s) this.send("a", { t: "up", npc: fe.id, ref: "eq:" + s }); }, "aprimorar");
    this.log("cidade:", this.tasks.map((t) => t.why).join(", "));
  }
  /** v4.61.0: ficou sem equipamento (evento acabou, vendeu...): compra caixas na loja de Aurora, que dão uma peça do nível dele, até preencher os lugares vazios */
  planVestir(): boolean {
    const box = (R.SHOPS.aurora || []).find((x: any) => x.id === "box"), n = R.NPCS.filter((q: any) => q.tabs && q.tabs.includes("comprar") && !q.shop && regOf(q.x, q.z) === 0).sort((a: any, b: any) => hyp(a, this.pos) - hyp(b, this.pos))[0]; if (!box || !n) return false;
    const custo = box.c(this.c), qtd = Math.min(14, this.vazios().length * 2, Math.floor((this.c.gold || 0) * 0.7 / custo)); if (qtd < 1) return false;
    this.tasks = []; this.task(n, () => { const idx = this.junk().sell; if (idx.length) this.send("a", { t: "sellmany", npc: n.id, idx }); }, "vender na loja");
    for (let k = 0; k < qtd; k++) this.task(n, () => { if (this.vazios().length && this.freeSlots() > 1 && this.c.gold >= box.c(this.c)) this.send("a", { t: "buy", npc: n.id, id: "box" }); }, "comprar equipamento");
    this.log("sem equipamento em", this.vazios().length, "lugares: compra até", qtd, "caixas"); return true;
  }
  /** v4.9.1: qual peça equipada aprimorar agora (ou "" se faltar material/ouro) */
  upPick(): string {
    const c = this.c; if (!c || !c.eq) return "";
    const have = (id: string) => (c.inv || []).reduce((a: number, s: any) => a + (s && s.k === "mat" && s.id === id ? s.n || 1 : 0), 0), fe = have("ferro"), es = have("essencia");
    const L = Object.keys(c.eq).filter((k) => { const it = c.eq[k]; return it && it.k === "eq" && it.slot !== "cape" && (it.plus || 0) < R.MAXPLUS; })
      .sort((a, b) => ((c.eq[a].plus || 0) + (a === "weapon" ? -1.5 : 0)) - ((c.eq[b].plus || 0) + (b === "weapon" ? -1.5 : 0)));
    for (const k of L) { const u = R.upCost(c.eq[k]); if (fe >= u.ferro && es >= (u.essencia || 0) && (c.gold || 0) >= u.gold * 2 + 50_000) return k; }
    return "";
  }
  /** ouro que o bot nunca gasta em gemas, mascotes e montaria (poções e reparos) */
  reserve() { return 200_000 + (this.c.level || 1) * 25_000; }
  /** v3.9.2: gemas — para cada item (equipamento e mascote) acha o engaste e a gema que mais aumentam a força do personagem;
   *  engaste vazio: qualquer ganho • engaste ocupado: troca só se ganhar 3%+ e a gema custar pouco perto do ouro. Até 4 por visita.
   *  Com muito ouro, compra um Extensor de Slot para a arma/armadura com menos engastes. */
  planGems(reg: number) {
    const c = this.c, gn = this.nearestNpc("engastar", reg); if (!gn) return;
    let gold = this.budget; if (gold <= 0) return;
    const shop: any[] = R.SHOPS.scr || [], base = this.power(c);
    const items: { ref: string; it: any; with: (n: any) => any }[] = [];
    for (const key of Object.keys(c.eq || {})) { const it = c.eq[key]; if (it && it.k === "eq" && it.slot !== "cape") items.push({ ref: "eq:" + key, it, with: (n) => ({ ...c, eq: { ...c.eq, [key]: n } }) }); }
    (Array.isArray(c.pets) ? c.pets : []).forEach((it: any, i: number) => { if (it && it.k === "pet") items.push({ ref: "pet:" + i, it, with: (n) => { const ps = c.pets.slice(); ps[i] = n; return { ...c, pets: ps }; } }); });
    // extensor de slot (60 mi): com ouro sobrando (5× o preço) amplia um engaste por visita — arma e armadura primeiro, depois mascotes e os outros itens
    const ext = shop.find((x: any) => x.id === "g_ext");
    if (ext && gold > ext.c(c) * 5 && this.freeSlots() > 1) {
      const pri = (o: any) => (o.it.k === "pet" ? 2 : ["weapon", "armor"].includes(o.it.slot) ? 0 : 3);
      const t = items.filter((o) => (o.it.k === "pet" ? (o.it.sl || 0) < R.PET_MAXSL : (o.it.sl || 0) < R.MAX_SLOTS)).sort((a, b) => pri(a) - pri(b) || (a.it.sl || 0) - (b.it.sl || 0))[0];
      if (t) { gold -= ext.c(c); this.budget = gold; this.task(gn, () => this.send("a", { t: "buy", npc: gn.id, id: "g_ext" }), "comprar extensor");
        this.task(gn, () => this.send("a", { t: "extend", npc: gn.id, ref: t.ref }), "ampliar engaste"); }
    }
    type Pl = { ref: string; si: number; x: any; gain: number; cost: number; rep: boolean };
    const plans: Pl[] = [];
    for (const o of items) {
      const it = o.it, sl = it.sl || 0; if (!sl) continue;
      const isPet = it.k === "pet", cat = isPet ? "p" : R.gemCat(it), gm: any[] = Array.isArray(it.gm) ? it.gm.slice(0, sl) : []; while (gm.length < sl) gm.push(null);
      const opts = shop.filter((x: any) => x.scr && R.GEMD[x.scr] && R.GEMD[x.scr].cat === cat && this.gemFits(x.scr));
      let best: Pl | null = null;
      for (let si = 0; si < sl; si++) {
        const cur = gm[si]; if (cur && it.bd) continue;   // itens de evento não trocam gema
        for (const x of opts) {
          if (x.scr === cur) continue; const g = R.GEMD[x.scr]; let cost = 0; try { cost = x.c(c); } catch { continue; }
          if (cost > gold * (cur ? 0.1 : 0.35)) continue;
          if (isPet && gm.filter((y: any, j: number) => j !== si && y && R.GEMD[y] && R.GEMD[y].k === g.k).length >= 2) continue;   // mascote: no máximo 2 gemas do mesmo atributo
          const g2 = gm.slice(); g2[si] = x.scr; const gain = this.power(o.with({ ...it, gm: g2 })) - base;
          if (gain <= (cur ? base * 0.03 : 0)) continue;
          if (!best || gain > best.gain || (gain === best.gain && cost < best.cost)) best = { ref: o.ref, si, x, gain, cost, rep: !!cur };
        }
      }
      if (best) plans.push(best);   // um engaste por item por visita
    }
    plans.sort((a, b) => b.gain - a.gain);
    let n = 0;
    for (const p of plans) {
      if (n >= 4 || p.cost > gold || this.freeSlots() < 1) break; gold -= p.cost; n++;
      this.budget = gold; this.task(gn, () => this.send("a", { t: "buy", npc: gn.id, id: p.x.id }), "comprar gema");
      this.task(gn, () => { const gi = (this.c.inv || []).findIndex((s: any) => s && s.k === "mat" && s.id === "g_" + p.x.scr); if (gi >= 0) this.send("a", { t: "socket", npc: gn.id, ref: p.ref, si: p.si, gi, ...(p.rep ? { rep: 1 } : {}) }); }, "engastar " + R.GEMD[p.x.scr].o);
    }
  }
  /** v3.9.2: mascotes — completa os 2 lugares com o melhor mascote que o ouro paga (Lina, em Aurora) e equipa */
  planPet(reg: number) {
    const c = this.c, ps: any[] = Array.isArray(c.pets) ? c.pets : [null, null]; if (!ps.some((x) => !x)) return;
    const inv = (c.inv || []).findIndex((s: any) => s && s.k === "pet"); if (inv >= 0) { this.act({ t: "peteq", i: inv }); return; }   // já tem um na mochila
    if (this.freeSlots() < 1) return;
    const budget = this.budget, owned = new Set(ps.filter(Boolean).map((p: any) => p.id));
    const opts = Object.keys(R.PETS).filter((k) => R.PETS[k].price * 2 <= budget).sort((a, b) => (R.PETS[b].rar - R.PETS[a].rar) || (Math.random() - 0.5));
    const id = opts.find((k) => !owned.has(k)) || opts[0]; if (!id) return;
    const n = this.nearestNpc("mascotes", reg) || (Math.random() < 0.35 ? this.nearestNpc("mascotes", 0) : null); if (!n) return;   // Lina fica em Aurora: de outro mapa, só às vezes viaja até lá
    this.budget -= R.PETS[id].price; this.task(n, () => this.send("a", { t: "buypet", npc: n.id, id }), "adotar " + R.PETS[id].n);
    this.task(n, () => { const i = (this.c.inv || []).findIndex((s: any) => s && s.k === "pet"); if (i >= 0) this.send("a", { t: "peteq", i }); }, "equipar mascote");
  }
  /** v3.9.2: montaria — troca ouro por diamantes e compra a melhor montaria que cabe no bolso (sobra o dobro da reserva); depois equipa */
  planMount() {
    const c = this.c; if (c.mtq) return;
    const inv = (c.inv || []).findIndex((s: any) => s && s.k === "mt" && R.MTS[s.id] && !R.MTS[s.id].off); if (inv >= 0) { this.act({ t: "mteq", i: inv }); return; }
    if (this.freeSlots() < 1) return;
    const dia = c.dia || 0, budget = this.budget - this.reserve();
    const ids = Object.keys(R.MTS).filter((k) => !R.MTS[k].off && !(R.MTS[k] as any).gm && (R.mtPrice(k) <= dia || (R.mtPrice(k) - dia) * R.DIA_GOLD * 1.25 <= budget)).sort((a, b) => (R.MTS[b].rar - R.MTS[a].rar) || (Math.random() - 0.5));
    const id = ids[0]; if (!id) return; const need = Math.max(0, R.mtPrice(id) - dia), seq: any[] = [];
    this.budget -= need * R.DIA_GOLD; if (need > 0) seq.push({ t: "gold2dia", n: need }); seq.push({ t: "buymt", id });
    seq.forEach((m, k) => setTimeout(() => this.send("a", m), 600 + k * 1200));
    setTimeout(() => { const i = (this.c.inv || []).findIndex((s: any) => s && s.k === "mt" && s.id === id); if (i >= 0) this.send("a", { t: "mteq", i }); }, 600 + seq.length * 1200 + 1500);
    this.log("montaria:", id, need ? "(+" + need + " 💎)" : "");
  }
  gemFits(gid: string) { const g = R.GEMD[gid]; if (!g) return false; const mag = ["mago", "pierrot"].includes(R.bcOf(this.c.cls)); if (g.k === "ampE") return !mag; if (g.k === "ampM") return mag; return true; }

  /* ---------- caça ---------- */
  /* ---------- v4.0.0: calabouços ---------- */
  /** v4.61.0: entra sempre que tem o ouro do ingresso (ou já tem o ingresso). Escolhe o calabouço mais forte que aguenta e pode pagar; se perder, só volta nele 12 níveis depois */
  planDungeon(now: number) {
    this.dgNext = now + rnd(3, 6) * 60_000; if (this.pv || this.freeSlots() < 6) return false;
    if (this.vazios().length > 3 || this.deaths.length > 2) return false;   // mal equipado: primeiro se veste
    let em = 0; for (const b of ALL) if (b.dg || b.dgGo > now) em++; if (em >= Math.max(6, ALL.size * 0.3)) return false;   // no máximo 30% dos bots em calabouço ao mesmo tempo (cada um abre uma sala só dele)
    const c = this.c, L = R.DUNGEONS.filter((d: any) => c.level >= d.minLevel + 25 + (this.dgFail[d.id] || 0) && c.level <= d.minLevel + 130).sort((a: any, b: any) => b.minLevel - a.minLevel);
    for (const def of L) {
      const portal = R.NPCS.find((n: any) => n.dungeon === def.id); if (!portal || !this.canGo(regOf(portal.x, portal.z))) continue;
      const tem = R.tixHave(c, def.id) > 0, sr = def.sellReg || def.reg || 300;
      if (!tem && ((c.gold || 0) < def.price + c.level * 150 || !this.canGo(sr))) continue;   // sem o dinheiro da entrada, não vai (sobra um troco para poções)
      const L2 = this.npcs("dungeon", sr), g = L2.length ? L2.reduce((a: any, b: any) => (hyp(b, portal) < hyp(a, portal) ? b : a)) : null; if (!tem && !g) continue;
      if (this.potCount("hp") < 8) { this.nextTown = 0; this.dgNext = now + 60_000; return false; }   // primeiro repõe as poções
      if (!tem) this.task(g, () => { if (!(R.tixHave(this.c, def.id) > 0) && this.c.gold >= def.price) this.send("a", { t: "buyticket", npc: g.id, id: def.id }); }, "ingresso " + def.name);
      this.task(portal, () => { if (R.tixHave(this.c, def.id) > 0) this.send("dgenter", { id: def.id }); }, "entrar em " + def.name);
      this.dgGo = now + 5 * 60_000; this.log("calabouço escolhido:", def.name, "ouro", c.gold); return true;
    }
    return false;
  }
  /** grade do calabouço: distância (em células) de onde o bot está até cada célula aberta na etapa atual */
  dgField() {
    const g0 = this.dg!, def = R.DUNGEONS.find((d: any) => d.id === g0.id); if (!def || !def.rooms) return null;
    const G = R.dgGrid(def), cs = G.cs, toC = (x: number, z: number) => { const i = Math.floor((x - def.cx - G.x0) / cs), j = Math.floor((z - G.z0) / cs); return i < 0 || j < 0 || i >= G.w || j >= G.h ? -1 : j * G.w + i; };
    const open = (k: number) => G.a[k] > 0 && g0.stage >= G.a[k] - 1, dist = new Int32Array(G.w * G.h).fill(-1), st = toC(this.pos.x, this.pos.z);
    if (st < 0) return null; const q = [st]; dist[st] = 0;
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % G.w, j = (k / G.w) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= G.w || b >= G.h) continue; const n = b * G.w + a; if (dist[n] < 0 && open(n)) { dist[n] = dist[k] + 1; q.push(n); } } }
    return { def, G, cs, toC, dist, at: Date.now(), stage: g0.stage };
  }
  /** anda dentro do calabouço seguindo a grade (desce o "morro" de distâncias a partir do destino) */
  goDg(x: number, z: number, r: number) {
    if (Math.hypot(x - this.pos.x, z - this.pos.z) <= r) return true;
    const now = Date.now(); let F = this.dgPath;
    if (!F || F.stage !== this.dg!.stage || now - F.at > 1500) F = this.dgPath = this.dgField();
    let wx = x, wz = z;
    if (F) { let k = F.toC(x, z);
      if (k >= 0 && F.dist[k] > 1) {   // caminho de volta: do destino até a célula vizinha do bot
        const w = F.G.w; while (F.dist[k] > 1) { const i = k % w, j = (k / w) | 0; let nk = -1; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + dj) * w + (i + di); if (i + di >= 0 && i + di < w && F.dist[n] >= 0 && F.dist[n] < F.dist[k]) { nk = n; break; } } if (nk < 0) break; k = nk; }
        const i = k % w, j = (k / w) | 0; wx = F.def.cx + F.G.x0 + (i + 0.5) * F.cs; wz = F.G.z0 + (j + 0.5) * F.cs; } }
    const dx = wx - this.pos.x, dz = wz - this.pos.z, d = Math.hypot(dx, dz) || 1, st = Math.min(d, this.spd() * TICK / 1000);
    this.pos.x += (dx / d) * st; this.pos.z += (dz / d) * st; this.send("move", { x: this.pos.x, z: this.pos.z }); return false;
  }
  dgTick(now: number) {
    const g = this.dg!;
    if (g.done && !(g as any).fim) (g as any).fim = now;
    if (g.done && now - (g as any).fim < 12_000) { this.loot(now); return; }   // v4.61.0: antes de sair, junta o que o chefe deixou
    if (g.done || now - g.at > 25 * 60_000 || this.dgDeaths >= 3) {   // terminou, demorou demais ou morreu 3 vezes (forte demais para ele): sai
      if (now - this.recallAt > 6000) { this.recallAt = now; this.send("dgexit", { btn: 1 }); } return; }   // terminou (ou demorou demais): sai
    if (this.loot(now)) return;
    if (this.tgt && (!this.tgt.alive || !this.mons.has(this.tgt.id))) this.tgt = null;
    if (!this.tgt || now - this.tgtAt > 4000) {   // o monstro mais perto PELO CAMINHO (nada atrás de portão fechado)
      this.tgtAt = now; const F = this.dgPath = this.dgField(); let b: Mon | null = null, bd = 1e9;
      for (const m of this.mons.values()) { if (!this.foeOk(m)) continue; const k = F ? F.toC(m.x, m.z) : -1, dd = F ? (k >= 0 ? F.dist[k] : -1) : hyp(m, this.pos); if (dd < 0) continue; if (dd < bd) { bd = dd; b = m; } }
      this.tgt = b;
    }
    if (this.tgt) { this.fight(now, { x: this.tgt.x, z: this.tgt.z, id: this.tgt.id, pid: "" }); return; }
    // ninguém à vista: explora a parte mais nova do calabouço (onde a etapa atual acontece)
    if (!this.wander || hyp(this.wander, this.pos) < 2.5 || now - this.tgtAt > 3500 && Math.random() < 0.02) {
      const F = this.dgPath || this.dgField(); if (!F) return; const L: number[] = [], L2: number[] = [];
      for (let k = 0; k < F.dist.length; k++) if (F.dist[k] > 2) { (F.G.a[k] - 1 === F.stage ? L : L2).push(k); }
      const P = L.length ? L : L2; if (!P.length) return; const k = P[Math.floor(Math.random() * P.length)], w = F.G.w;
      this.wander = { x: F.def.cx + F.G.x0 + ((k % w) + 0.5) * F.cs, z: F.G.z0 + (((k / w) | 0) + 0.5) * F.cs };
    }
    this.go(this.wander.x, this.wander.z, 1.5);
  }
  /** v4.61.0: junta o que caiu. Perto (até 6 m) pega na hora, mesmo lutando; mais longe, vai até o item quando não há inimigo em cima.
   *  Antes ele desistia do item assim que achava outro monstro e, na prática, quase não pegava nada. Devolve true enquanto anda até um item. */
  loot(now: number): boolean {
    if (!this.drops.size || !this.c) return false;
    const val = (d: any) => d && this.drops.has(d.id) && now >= d.free && (d.t || 0) < 5 && (d.item.k === "gold" || R.canAdd(this.c.inv, d.item));
    if (now - this.lastPick > 350) {
      let b: any = null, bd = 6; for (const d of this.drops.values()) { const q = hyp(d, this.pos); if (q < bd && val(d)) { bd = q; b = d; } }
      if (b) { this.lastPick = now; b.t = (b.t || 0) + 1; this.send("pick", { id: b.id }); if (this.lootT === b) this.lootT = null; }
    }
    if (this.tgt && this.tgt.alive && this.tgt.hp < this.tgt.maxHp && hyp(this.tgt, this.pos) < 8) return false;   // termina a luta antes
    if (this.lootT && (!val(this.lootT) || now > this.lootU)) { if (now > this.lootU) this.lootT.t = 9; this.lootT = null; }
    if (!this.lootT && !this.tasks.length) {
      let b: any = null, bd = 22; for (const d of this.drops.values()) { const q = hyp(d, this.pos); if (q >= 6 && q < bd && val(d)) { bd = q; b = d; } }
      if (b) { this.lootT = b; this.lootU = now + 9000; }
    }
    if (!this.lootT) return false;
    if (this.go(this.lootT.x, this.lootT.z, 3)) return false; return true;
  }
  foeOk(m: Mon) { if (this.dg) return m.alive && m.inst === this.dg.inst;   // v4.0.0: no calabouço vale tudo da instância (chefes também)
    return m.alive && (m.inst || 0) === 0 && !(R.MT[m.type] && R.MT[m.type].boss) && m.lvl <= this.c.level + 8 + UPL(this.c.level); }   /* v4.9.8: era +4 — spots e missões liberam monstros até +3 no nível mínimo (eles nascem até +4 acima disso) e, no 150–169, até +22: o bot ia ao spot e não batia em nada */
  hunt(now: number) {
    const z = this.zone; if (!z) { const t = R.WORLD.CITY[0].sp; this.go(t[0], t[1], 3); return; }
    if (this.tgt && (!this.tgt.alive || !this.mons.has(this.tgt.id) || hyp(this.tgt, z) > z.r + 18)) this.tgt = null;
    if (!this.tgt) {
      let b: Mon | null = null, bd = 1e9;
      for (const m of this.mons.values()) { if (!this.foeOk(m) || hyp(m, z) > z.r + 10) continue; const d = hyp(m, this.pos) + (m.hp < m.maxHp ? -4 : 0) + (this.prefT && m.type !== this.prefT ? 25 : 0); if (d < bd) { bd = d; b = m; } }
      this.tgt = b;
    }
    if (!this.tgt) { // anda pela zona procurando
      if (!this.wander || hyp(this.wander, this.pos) < 2) { const a = rnd(0, Math.PI * 2), r = rnd(0, z.r); this.wander = { x: z.x + Math.cos(a) * r, z: z.z + Math.sin(a) * r }; }
      this.go(this.wander.x, this.wander.z, 1.5); return;
    }
    this.fight(now, { x: this.tgt.x, z: this.tgt.z, id: this.tgt.id, pid: "" });
  }
  /* luta contra um alvo (monstro: id • jogador: pid) */
  fight(now: number, T: { x: number; z: number; id: number; pid: string }) {
    const c = this.c, C = R.CLASSES[c.cls], dist = hyp(T, this.pos), d = this.D();
    this.fightAt = now; if (this.riding) this.ride(false);   // v3.9.2: desce da montaria para lutar
    // habilidade
    if (now > this.skUntil && (c.cls === "assassino" || now > this.actUntil)) {
      const near = [...this.mons.values()].filter((m) => this.foeOk(m) && hyp(m, this.pos) < 6).length;
      let best = -1, bs = 0; const fk = now < this.fkU ? this.fk : "";
      C.skills.forEach((s0: any, i: number) => {
        const r = (c.sk && c.sk[i]) || 0; if (!r || c.level < s0.lv || now < this.cd[i]) return;
        if (R.formaTrava(c.cls, i, fk)) return;   // v4.52.0: formas do Druida
        const s = R.skForma(c.cls, i, R.skStat(c.cls, i, r), fk); if (this.mp < s.mp) return;
        let sc = 0;
        if (s.type === "heal") sc = this.hp < d.maxHp * 0.55 ? 9 : 0;
        else if (SELFBUFF.includes(s.type)) sc = now > this.buffUntil[i] && dist < 9 ? 4 : 0;
        else if (s.type === "aoeSelf" || s.type === "aoeMulti") sc = dist <= (s.radius || 3) * 0.9 ? 2 + Math.min(4, near) * 1.5 : 0;
        else if (TARGETED.includes(s.type) || DIRECTED.includes(s.type) || s.type === "hexStar" || s.type === "bomb" || s.type === "starJump") sc = dist <= (s.range || 3) - 0.3 ? 2 + (s.mult || 1) : 0;
        if (T.pid && ["chainPull", "starJump", "aoeMulti"].includes(s.type)) sc = 0;
        if (sc > bs) { bs = sc; best = i; }
      });
      if (best >= 0 && Math.random() < 0.85) return this.cast(best, T, now, dist);
    }
    // ataque básico
    const range = C.range - 0.4;
    if (dist > range) { this.go(T.x, T.z, Math.max(1, range - 0.4)); return; }
    if (now >= this.nextAtk && (c.cls === "assassino" || now > this.actUntil)) {
      this.send("atk", T.pid ? { pid: T.pid } : { tid: T.id });
      this.nextAtk = now + (900 / (d.atkSpd || 1)) * rnd(1.02, 1.15); this.actUntil = now + 260; this.lastCombat = now;
    }
  }
  cast(i: number, T: { x: number; z: number; id: number; pid: string }, now: number, dist: number) {
    const c = this.c, s = R.skForma(c.cls, i, R.skStat(c.cls, i, c.sk[i]), now < this.fkU ? this.fk : ""); const dx = T.x - this.pos.x, dz = T.z - this.pos.z;
    const m: any = { i, tid: T.pid ? 0 : T.id, dx, dz, tids: [] as number[] };
    if (T.pid) m.pid = T.pid;
    if (s.type === "hexStar" || s.type === "bomb") { m.cx = T.x; m.cz = T.z; }
    if (s.type === "starJump" || s.type === "chainPull") { const o = s.type === "chainPull" ? T : this.pos; m.tids = [...this.mons.values()].filter((q) => this.foeOk(q) && hyp(q, o) <= (s.type === "chainPull" ? (s.radius || 4) + 2 : (s.range || 8) + 4)).sort((a, b) => hyp(a, o) - hyp(b, o)).slice(0, s.cnt || s.jumps || 5).map((q) => q.id); if (!m.tids.length && !T.pid) return; }
    this.send("cast", m);
    if (s.type === "transform" && s.form) { this.fk = s.form; this.fkU = now + (s.dur || 30) * 1000; }
    this.mp -= s.mp || 0; this.cd[i] = now + (s.cd || 1) * 1000 + 250; this.lastCombat = now;
    this.actUntil = now + R.animMs(c.cls, i); this.skUntil = now + R.castMs(c.cls, i, { dist, n: m.tids.length, hits: s.hits }) + 120;
    if (SELFBUFF.includes(s.type)) this.buffUntil[i] = now + (s.dur || 10) * 1000;
  }

  /* ---------- revide: jogador bate no bot fora de duelo/arena/guerra (zona PK, Cidade das Máquinas...) ---------- */
  /** "phit" fora do PvP só vem de jogador: revida em quem bateu (se a mensagem disser quem) ou no jogador de verdade mais perto (até 30 m) */
  markRevenge(m: any) {
    const now = Date.now(), P = this.jog(); if (!P) return;
    for (const k of ["pid", "from", "by", "src", "a"]) { const v = m && m[k]; if (typeof v === "string" && v !== this.sid && P.get(v) && !BOTS.isBotSid(v)) { this.rev = { sid: v, until: now + 15_000 }; return; } }
    if (this.rev && now < this.rev.until && P.get(this.rev.sid)) { this.rev.until = now + 15_000; return; }
    let best = "", bd = 30;
    P.forEach((p: any, sid: string) => { if (sid === this.sid || p.dead || p.inst || BOTS.isBotSid(sid)) return; const d = hyp(p, this.pos); if (d < bd) { bd = d; best = sid; } });
    if (best) this.rev = { sid: best, until: now + 15_000 };
  }
  revengeTick(now: number): boolean {
    const r = this.rev!, P = this.jog(), p = P && P.get(r.sid);
    if (!p || p.dead || p.inst || now > r.until || R.inTown(p.x, p.z) || R.inTown(this.pos.x, this.pos.z) || hyp(p, this.pos) > 40) { this.rev = null; return false; }   // sumiu, morreu, saiu do alcance, ou está na cidade (zona segura)
    this.tgt = null; this.tasks = []; this.fight(now, { x: p.x, z: p.z, id: 0, pid: r.sid }); return true;
  }

  /* ---------- v4.11.0: Guerra das Nações — foco no objetivo (torres, guardiões, pontos de renascimento); só luta se apanhar ou se a base for atacada; foge com pouca vida ---------- */
  nwDef = 0; nwQuiet = 0; nwS: any = null; nwHit: { sid: string; at: number } | null = null; nwPicked = 0; nwBuy = 0; nwFlee = 0; nwAct = 0;
  nwL = ""; nwRelAt = 0;
  nwLane() { return this.nwL || ["top", "mid", "bot", "mid"][this.slot % 4]; }
  onNw(m: any) {
    if (!m || !m.st) return;
    if (m.st === "in") { this.nwL = m.lane || ""; this.nwS = { ph: m.ph, open: m.open, gateAt: m.gateAt, dt: Date.now() - (m.now || Date.now()) }; this.pos = { x: m.x, z: m.z }; this.mons.clear(); this.tgt = null; this.tasks = []; this.path = null; this.pv = ""; this.dead = false; this.nwBuy = 0; this.full(); this.ride(false); return; }
    if (!this.nwS) return;
    if (m.st === "s") { Object.assign(this.nwS, m); this.nwS.dt = Date.now() - (m.now || Date.now()); }
    else if (m.st === "go") this.nwS.ph = "play";
    else if (m.st === "lane") { this.nwL = m.lane || this.nwL; }
    else if (m.st === "alert") { this.nwDef = Date.now() + 45_000; this.nwQuiet = 0; }   // v4.11.5: a base inicial está sendo atacada: volta para defender
    else if (m.st === "end") this.nwS.ph = "end";
    else if (m.st === "dead") { this.dead = true; this.deadAt = Date.now(); this.nwPicked = 0; this.tgt = null; }
    else if (m.st === "resp") { this.dead = false; this.pos = { x: m.x, z: m.z }; this.full(); this.nwFlee = 0; }
    else if (m.st === "out") { this.nwS = null; this.dead = false; if (Number.isFinite(m.x)) this.pos = { x: m.x, z: m.z }; this.mons.clear(); this.full(); this.nextTown = 0; }
  }
  /** bases na ordem da rota, da minha base para a do inimigo (a última é a base inicial inimiga) */
  nwOrder(): number[] { const NW = R.NW, L = NW.LANE_BASES[this.nwLane()].slice(), nat = this.c.nat; return nat === 1 ? [...L, 8] : [...L.reverse(), 7]; }
  nwBaseXZ(i: number) { const B = R.NW.BASES[i]; return { x: R.NW.x + B.x, z: R.NW.z + B.z }; }
  nwSpawns() { const NW = R.NW, nat = this.c.nat, L: any[] = NW.SPAWN[nat].map((q: any, i: number) => ({ i, x: NW.x + q.x, z: NW.z + q.z }));
    const b = (this.nwS && this.nwS.b) || []; b.forEach((o: any, i: number) => { if (o[0] === nat && o[2]) { const q = this.nwBaseXZ(i); L.push({ i: 10 + i, x: q.x + 3, z: q.z + 3 }); } }); return L; }
  nwSpawnPick() { const L = this.nwSpawns(), t = this.nwTarget(); if (!t) return 0; const q = this.nwBaseXZ(t.i); let best = L[0]; for (const o of L) if (hyp(o, q) < hyp(best, q)) best = o; return best.i; }
  nwGo(x: number, z: number, r: number) { const w = R.nwNext(this.pos.x, this.pos.z, x, z, this.c.nat); if (w.x !== x || w.z !== z) { this.go(w.x, w.z, 0.8); return false; } return this.go(x, z, r); }
  nwTarget(): { i: number; k: string; id: number } | null {
    const S = this.nwS, NW = R.NW, nat = this.c.nat; if (!S || !S.b) return null;
    for (const i of this.nwOrder()) {
      const b = S.b[i]; if (!b) continue; const [own, st, rp] = b, B = NW.BASES[i];
      if (own === nat) {
        if (st === "b") return { i, k: "cap", id: 0 };
        if (st === "c") return { i, k: "guard", id: 0 };
        if (!rp && !B.home && (this.c.gold || 0) > 3e6) return { i, k: "rp", id: 0 };
        continue;
      }
      if (B.home && Date.now() > this.nwRelAt) { this.nwRelAt = Date.now() + 15000; const other = S.b.some((o: any, j: number) => !NW.BASES[j].home && (o[0] !== nat || o[1] !== "g")); if (other && Math.random() < 0.5) this.send("nw", { op: "relane", from: this.nwLane() }); }   // minha rota está dominada: metade vai ajudar onde falta
      if (B.home) { const g = NW.GATES.find((q: any) => q.nat === own && q.lane === this.nwLane()); if (g && S.g && S.g[g.id]) return { i, k: "gate", id: S.g[g.id] }; }
      if (st === "g") { const ids: number[] = b[6] || []; let best = ids[0], bd = 1e9; for (const id of ids) { const o = this.mons.get(id); const d = o ? hyp(o, this.pos) : 500; if (d < bd) { bd = d; best = id; } } return { i, k: "atk", id: best }; }
      if (st === "c") return { i, k: "atk", id: b[7] };
      return { i, k: "cap", id: 0 };
    }
    if (Date.now() > this.nwRelAt) { this.nwRelAt = Date.now() + 8000; this.send("nw", { op: "relane", from: this.nwLane() }); }   // a minha rota está toda dominada: pede outra
    return null;
  }
  nwTick(now: number) {
    const S = this.nwS, NW = R.NW, nat = this.c.nat, d = this.D();
    if (this.riding) this.ride(false);
    if (S.ph === "wait") { if (!this.nwBuy && (this.c.gold || 0) > 15e6) { this.nwBuy = 1; this.send("nw", { op: "buy", k: "atk" }); setTimeout(() => this.send("nw", { op: "buy", k: "def" }), 1500); } return; }
    if (S.ph !== "play" || !S.b) return;
    if (now - this.nwAct > 4000) for (const [id, f] of [["nwba", "a"], ["nwbd", "d"]]) { if ((this.c.inv || []).some((q: any) => q && q.k === "mat" && q.id === id) && !((this.c.nwb && this.c.nwb[f]) > Date.now())) { this.nwAct = now; this.send("nw", { op: "use", id }); break; } }   // usa as bênçãos compradas
    const P = this.jog(); if (!P) return;
    const enemy = (x: number, z: number, r: number) => { let b: any = null, bd = r; P.forEach((p: any, sid: string) => { if (sid === this.sid || p.dead || !p.nt || p.nt === nat || !R.nwIn(p.x)) return; const dd = Math.hypot(p.x - x, p.z - z); if (dd < bd) { bd = dd; b = { x: p.x, z: p.z, id: 0, pid: sid }; } }); return b; };
    /* pouca vida: foge para o ponto seguro mais perto e espera recuperar */
    if (this.hp < d.maxHp * 0.3 || (now < this.nwFlee && this.hp < d.maxHp * 0.8)) {
      if (now >= this.nwFlee) this.nwFlee = now + 20_000;
      const L = this.nwSpawns(); let sp = L[0]; for (const o of L) if (hyp(o, this.pos) < hyp(sp, this.pos)) sp = o;
      this.nwGo(sp.x, sp.z, 1.5); return;
    }
    /* apanhou de alguém: revida */
    const h = this.nwHit; if (h && now - h.at < 6000) { const p = P.get(h.sid); if (p && !p.dead && p.nt && p.nt !== nat && R.nwIn(p.x) && hyp(p, this.pos) < 26) { this.fight(now, { x: p.x, z: p.z, id: 0, pid: h.sid }); return; } }
    /* aviso "Sua base está sendo atacada": volta para a base inicial e luta com quem estiver lá */
    if (now < this.nwDef) {
      const h = NW.HOME[nat], hx = NW.x + h.x, hz = NW.z + h.z, e = enemy(hx, hz, 34);
      if (e) { this.nwQuiet = 0; if (hyp(e, this.pos) > 14) this.nwGo(e.x, e.z, 3); else this.fight(now, e); return; }
      if (Math.hypot(hx - this.pos.x, hz - this.pos.z) > 20) { this.nwGo(hx, hz, 4); return; }
      if (!this.nwQuiet) this.nwQuiet = now; if (now - this.nwQuiet > 8000) this.nwDef = 0; else return;   // ninguém atacando há 8 s: volta ao objetivo
    }
    /* a base da nação (inicial ou conquistada) está sendo atacada: defende */
    for (let i = 0; i < S.b.length; i++) { if (S.b[i][0] !== nat) continue; const q = this.nwBaseXZ(i); if (hyp(q, this.pos) > 55) continue; const e = enemy(q.x, q.z, 16); if (e) { this.fight(now, e); return; } }
    const t = this.nwTarget(); if (!t) { const q = this.nwBaseXZ(3); this.nwGo(q.x + rnd(-6, 6), q.z + rnd(-6, 6), 3); return; }
    const q = this.nwBaseXZ(t.i), B = NW.BASES[t.i];
    if (t.k === "gate") {
      const g = NW.GATES.find((x: any) => S.g[x.id] === t.id), gx = NW.x + g.out[0], gz = NW.z + g.out[1];
      const sNow = now - (S.dt || 0); if (sNow < (S.gateAt || 0)) { this.nwGo(gx + (g.out[0] - g.x) * 2, gz + (g.out[1] - g.z) * 2, 3); return; }   // porta ainda invulnerável: espera do lado de fora
      const o = this.mons.get(t.id); if (hyp({ x: gx, z: gz }, this.pos) > 12 && !o) { this.nwGo(gx, gz, 2); return; }
      this.fight(now, { x: o ? o.x : NW.x + g.x, z: o ? o.z : NW.z + g.z, id: t.id, pid: "" }); return;
    }
    if (t.k === "atk") { const o = this.mons.get(t.id); if (!o || hyp(q, this.pos) > 24) { this.nwGo(q.x, q.z, 6); return; } this.fight(now, { x: o.x, z: o.z, id: t.id, pid: "" }); return; }
    if (!this.nwGo(q.x + 2, q.z + 2, 1.5)) return;
    if (now - this.nwAct < 2500) return; this.nwAct = now;
    const b = S.b[t.i]; if (t.k === "cap" && b[8] && b[8][nat] > 0 && b[3] === nat && hyp(this.pos, q) > 4) return;   // alguém da nação já está conquistando
    this.send("nw", { op: t.k, b: t.i }); void B;
  }

  /* ---------- PvP: duelo, Arena PK e guerra ---------- */
  noHumanAt = 0; pws: any[] = []; detour: any = null; stkT = 0; stkP = { x: 0, z: 0 };
  /** v3.0.1: há algum jogador de verdade (não bot) vivo dentro da Arena PK? */
  humanInArena(): boolean {
    const P = this.jog(); if (!P) return false; let yes = false;
    P.forEach((p: any, sid: string) => { if (!yes && R.arenaIn(p.x) && !p.inst && !BOTS.isBotSid(sid)) yes = true; });
    return yes;
  }
  foes(): any[] {
    const st = this.est(); if (!st) return [];
    const out: any[] = [];
    st.players.forEach((p: any, sid: string) => {
      if (sid === this.sid || p.dead || p.inst) return;
      if (this.pv === "arena" && p.nt && this.c.nat && p.nt === this.c.nat) return;   // v3.2.3: mesma nação não se ataca na Arena
      if (this.pv === "arena" && R.arenaBush(p.x, p.z) >= 0 && R.arenaBush(p.x, p.z) !== R.arenaBush(this.pos.x, this.pos.z) && hyp(p, this.pos) > 2.5) return;   // v3.2.0: escondido na moita
      if (this.pv === "duel" ? sid !== this.foe : this.pv === "arena" ? !R.arenaIn(p.x) : this.pv === "war" ? !(p.nt && p.nt !== this.c.nat && R.regAt(p.x, p.z) === -900) : true) return;
      out.push({ x: p.x, z: p.z, id: 0, pid: sid });
    });
    return out;
  }
  pvpTick(now: number) {
    if (this.riding) this.ride(false);
    if (now < this.pvAt) return;                          // contagem / proteção
    if (this.pv === "arena" && !this.humanInArena()) { if (!this.noHumanAt) this.noHumanAt = now; } else this.noHumanAt = 0;
    if (this.pv === "arena" && (now > this.arenaUntil || (this.noHumanAt && now - this.noHumanAt > 30_000))) { /* v3.0.1: sai 30 s depois que o último jogador sair */ if (now - this.recallAt > 3000) { this.recallAt = now; this.send("arena", { op: "leave" }); } return; }
    if (this.pv === "war" && now > this.nextWar + 10 * 60_000) { this.pv = ""; this.mode = "hunt"; return; }
    const F = this.foes(); let b: any = null, bd = this.pv === "war" ? 26 : 80;
    for (const f of F) { const d = hyp(f, this.pos); if (d < bd) { bd = d; b = f; } }
    if (b) { this.fight(now, b); return; }
    if (this.pv === "war") { this.zone = this.zone && this.zone.reg === -900 ? this.zone : this.pickZone(-900); this.hunt(now); return; }   // sem inimigos por perto: caça na cidade das máquinas
    if (this.pv === "arena") { const A = R.ARENA; const pw = this.pws.filter((w: any) => hyp(w, this.pos) < 18).sort((a: any, b: any) => hyp(a, this.pos) - hyp(b, this.pos))[0];   // v3.2.0: pega bônus por perto
      if (pw) this.wander = { x: pw.x, z: pw.z };
      if (!this.wander || hyp(this.wander, this.pos) < 1) { const a = rnd(0, 6.28), r = rnd(0, A.r * 0.7), q = R.arenaPush(A.x + Math.cos(a) * r, A.z + Math.sin(a) * r, 1); this.wander = q; }
      if (!this.go(this.wander.x, this.wander.z, 0.6)) { const q = R.arenaPush(this.pos.x, this.pos.z, 0.45); this.pos.x = q.x; this.pos.z = q.z; } }
  }
}

/* v4.45.0: faixa de nível escolhida pelo GM ao lançar. "" = cada bot no nível em que está; "s" = sorteado */
const FAIXA: Record<string, [number, number]> = { a: [1, 100], b: [100, 200], c: [200, 400] };
const sorteia = (f?: string) => (f === "s" ? pickF() : f && FAIXA[f] ? f : "");
const pickF = () => ["a", "b", "c"][Math.floor(Math.random() * 3)];
const LONGE = Date.UTC(2100, 0, 1);   // v4.61.0: sem validade própria, o item preso ao bot vencia junto com o evento de Natal — foi por isso que eles ficaram pelados
/** põe o bot dentro da faixa (nível, pontos, habilidades, equipamento preso a ele). Quem já está na faixa não muda. */
function nivelar(c: any, f?: string): boolean {
  const F = f ? FAIXA[f] : null; if (!F || (c.level >= F[0] && c.level <= F[1])) return false;
  const lv = Math.min(R.MAX_LEVEL, F[0] + Math.floor(Math.random() * (F[1] - F[0] + 1))), C = R.CLASSES[c.cls];
  c.level = lv; c.xp = 0; c.btl = 1;   // btl: nível dado pelo GM — fora do ranking
  const tot = R.PTS_PER_LEVEL * (lv - 1), main = Math.round(tot * 0.6); c.alloc = { str: 0, agi: 0, int: 0, vit: tot - main }; c.alloc[C.main] += main; c.pts = 0;
  c.sp = 0; c.sk = C.skills.map((s: any) => (lv >= s.lv ? Math.max(1, Math.min(R.MAXRANK, Math.round(1 + (lv / 400) * (R.MAXRANK - 1)))) : 0));
  if (c.cls === "tanque" || c.cls === "pierrot") c.sk[7] = 0;   // aprendida por missão
  const mk = (slot: string) => { const it = R.genItem(slot, Math.max(1, lv - Math.floor(Math.random() * 6)), 1 + Math.floor(Math.random() * 2), c.cls, c.cls, 0, true); it.plus = Math.min(9, 2 + Math.floor(Math.random() * 6)); it.bd = 1; it.bx = LONGE; return R.cleanItem(it); };
  c.eq = { ...c.eq, weapon: mk("weapon"), helmet: mk("helmet"), armor: mk("armor"), boots: mk("boots"), ring: mk("ring"), ring2: mk("ring"), bracelet: mk("bracelet"), bracelet2: mk("bracelet"), earring: mk("earring"), earring2: mk("earring") };
  if (c.eq.fz === undefined) delete c.eq.fz;
  const cp = R.genCape && lv >= 40 ? R.genCape(Math.min(lv, 80), c.cls) : null; if (cp) { cp.bd = 1; cp.bx = LONGE; c.eq.cape = R.cleanItem(cp); }
  c.inv = (c.inv || []).map(() => null); c.inv[0] = { k: "pot", id: "hp", n: 60 }; c.inv[1] = { k: "pot", id: "mp", n: 60 }; c.gold = Math.max(c.gold || 0, lv * 3000);
  return true;
}
type Plan = { c: string; i: number; at: number; f?: string };   // classe, posição (nação), hora de entrada — sai em at + 2 h
class Squad {
  bots: Bot[] = []; until = Date.now() + LIFE_MS; stopped = false; pend = 0; nextAt = 0; timers: NodeJS.Timeout[] = []; plan: Plan[] = []; idx = 0;
  constructor(public mgr: BotManager, public gmChar: string, public gmName: string) {}
  lost(b: Bot) { ALL.delete(b); this.bots = this.bots.filter((x) => x !== b); if (!this.bots.length && !this.pend) this.stop("sem bots"); else this.save(); }
  /** v2.6.4: guarda o esquadrão no banco — se o servidor cair/atualizar, os bots voltam sozinhos quando ele subir */
  save() { if (this.stopped) return; pool.query("insert into bot_squads(gm,data,at) values($1,$2,now()) on conflict(gm) do update set data=excluded.data, at=now()", [this.gmChar, JSON.stringify({ name: this.gmName, idx: this.idx, plan: this.plan })]).catch(() => {}); }
  stop(why: string) { if (this.stopped) return; this.stopped = true; pool.query("delete from bot_squads where gm=$1", [this.gmChar]).catch(() => {}); for (const t of this.timers) clearTimeout(t); this.timers = []; this.pend = 0; for (const b of this.bots) b.stop(); this.bots = []; this.mgr.squads.delete(this.gmChar); console.log(`[bots] esquadrão de ${this.gmName} retirado (${why})`); }
}

/* contas dos bots: uma por (personagem GM, classe) — ficam no banco e o bot continua evoluindo nas próximas vezes */
async function ensureBot(gmChar: string, cls: string, slot: number, sqIdx: number, f?: string): Promise<{ acc: { id: number; username: string }; charId: string }> {
  const username = slot < 6 ? `#bot_${gmChar}_${cls}` : `#bot_${gmChar}_${cls}_${slot}`;   // v3.1.1: do 7º ao 10º bot, contas novas (a classe se repete)
  let r = await pool.query("select id,username from accounts where username=$1", [username]);
  if (!r.rows[0]) { await pool.query("insert into accounts(username,pass_hash) values($1,$2) on conflict do nothing", [username, await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 8)]); r = await pool.query("select id,username from accounts where username=$1", [username]); }
  const acc = r.rows[0];
  const ch = await pool.query("select id,name,data from characters where account_id=$1 limit 1", [acc.id]);
  const freeName = async (start: number): Promise<[string, number] | null> => {
    for (let tries = 0; tries < NAMES.length; tries++) {
      const [base, fem] = NAMES[(start + tries) % NAMES.length], name = base;
      if (BANNED.has(name.toLowerCase())) continue;
      const taken = await pool.query("select 1 from characters where lower(name)=lower($1) limit 1", [name]); if (!taken.rowCount) return [name, fem];
    }
    for (let t = 0; t < 60; t++) { const [name, fem] = comSobrenome(Math.floor(Math.random() * NAMES.length)); const q = await pool.query("select 1 from characters where lower(name)=lower($1) limit 1", [name]); if (!q.rowCount) return [name, fem]; }
    return null;
  };
  if (ch.rows[0]) {
    if (BANNED.has(String(ch.rows[0].name || "").toLowerCase()) || !nameOk(String(ch.rows[0].name || ""))) {   // renomeia (mantém nível, itens e tudo mais)
      const c0 = R.migrate(ch.rows[0].data || {}), nf = await freeName(Math.floor(Math.random() * NAMES.length));
      if (nf) { const [nm, f] = nf; c0.name = nm; if (!!c0.fem !== !!f) { c0.fem = f; c0.lk = R.lkFix(c0.lk, f) || c0.lk; } await saveChar(acc.id, c0); }
    }
    if (f) { const q = await pool.query("select data from characters where id=$1", [ch.rows[0].id]), c1 = R.migrate((q.rows[0] && q.rows[0].data) || {}); if (nivelar(c1, f)) await saveChar(acc.id, c1); }
    return { acc, charId: ch.rows[0].id };
  }
  let k = (sqIdx * 6 + slot * 7 + Math.floor(Math.random() * 3)) % NAMES.length, c: any = null;
  for (let tries = 0; tries < NAMES.length; tries++) {
    const [base, fem] = NAMES[(k + tries) % NAMES.length], name = base;
    if (BANNED.has(name.toLowerCase())) continue;
    const taken = await pool.query("select 1 from characters where lower(name)=lower($1) limit 1", [name]); if (taken.rowCount) continue;
    const lk = R.lkFix("n" + [9, 9, 6].map((m) => Math.floor(Math.random() * m)).join("") + String(Math.floor(Math.random() * 24)).padStart(2, "0") + [6, 4, 8].map((m) => Math.floor(Math.random() * m)).join(""), fem);
    c = R.newChar(cls, name, fem, lk); c.nmOk = 1; nivelar(c, f); break;
  }
  if (!c) { const nf = await freeName(k); if (nf) { c = R.newChar(cls, nf[0], nf[1], R.lkFix("n" + [9, 9, 6].map((m) => Math.floor(Math.random() * m)).join("") + String(1 + Math.floor(Math.random() * 22)).padStart(2, "0") + [6, 4, 8].map((m) => Math.floor(Math.random() * m)).join(""), nf[1])); c.nmOk = 1; nivelar(c, f); } }
  if (!c) throw new Error("sem nome livre");
  for (let t = 0; ; t++) {   // v3.1.1: dois esquadrões lançados juntos podem escolher o mesmo nome no mesmo instante — tenta outro
    try { await saveChar(acc.id, c); break; }
    catch (e: any) { if (t >= 4 || !/characters_name_lower/.test(String(e && e.message))) throw e; const nf = await freeName(Math.floor(Math.random() * NAMES.length)); if (!nf) throw e; c.name = nf[0]; }
  }
  return { acc, charId: c.id };
}

export class BotManager {
  fila: Promise<void> = Promise.resolve();
  /** v4.61.0: o WorldRoom informa se um jogador de verdade tem missão ativa para esse tipo de monstro */
  missaoDe: (sid: string, tipo: string) => boolean = () => false;
  port = 0; squads = new Map<string, Squad>();
  status(gmChar: string) { const q = this.squads.get(gmChar); let total = 0; for (const s of this.squads.values()) total += s.bots.length; return { load: Math.round(CARGA * 100), cheio: CARGA > 0.9 ? 1 : 0, on: q ? 1 : 0, n: q ? q.bots.length : 0, pend: q ? q.pend : 0, next: q && q.pend ? Math.max(0, q.nextAt - Date.now()) : 0, left: q ? Math.max(0, q.until - Date.now()) : 0, total, squads: this.squads.size, max: MAX_SQUADS * PER, names: q ? q.bots.map((b) => (b.c ? `${b.c.name} (${b.c.cls}, Nv ${b.c.level}${b.c.nat ? ", " + R.NATIONS[b.c.nat].n : ""})` : "...")) : [] }; }
  /** entra um bot do plano; o bot sai sozinho em at + 2 h */
  private async join(sq: Squad, p: Plan): Promise<boolean> {
    if (sq.stopped) return false;
    /* v4.45.0: fila única (um bot a cada 1,3 s) */
    const vez = this.fila; let solta: () => void = () => {}; this.fila = new Promise<void>((z) => (solta = z)); await vez; setTimeout(solta, 1300);
    if (sq.stopped) return false;
    try {
      const { acc, charId } = await ensureBot(sq.gmChar, p.c, p.i, sq.idx, p.f); p.f = ""; if (sq.stopped) return false;
      const b = new Bot(sq, acc, charId, p.i, (p.i % 2) + 1);   // 3 bots em cada nação
      await b.start(this.port); if (sq.stopped) { b.stop(); return false; }
      b.until = p.at + LIFE_MS; sq.bots.push(b); return true;
    } catch (e: any) { console.error("[bots] falhou", p.c, e && e.message); return false; }
  }
  /** agenda os que ainda vão entrar (e põe na hora os atrasados) */
  private schedule(sq: Squad, list: Plan[]) {
    const now = Date.now(); sq.pend = list.length; sq.nextAt = list.length ? Math.max(now, list[0].at) : 0;
    sq.until = Math.max(now, ...sq.plan.map((p) => p.at)) + LIFE_MS;
    list.forEach((p, k) => sq.timers.push(setTimeout(async () => {
      if (sq.stopped) return; const ok = await this.join(sq, p); if (!ok) p.at = 0;   // não conseguiu: não tenta de novo depois
      sq.pend = Math.max(0, sq.pend - 1); sq.nextAt = list[k + 1] ? Math.max(Date.now(), list[k + 1].at) : 0; sq.save();
      if (!sq.bots.length && !sq.pend) sq.stop("sem bots");
    }, Math.max(0, p.at - now) + k * 1000 * (p.at <= now ? 1 : 0))));   // atrasados/juntos: 1 por segundo (70 de uma vez travariam o servidor)
  }
  async launch(gmChar: string, gmName: string, together = false, size = PER, faixa = ""): Promise<string> {   // together (v3.1.2, "Lançar todos"): os 10 entram juntos
    if (process.env.BOTS_OFF) return "🤖 Bots desativados no servidor (BOTS_OFF).";
    if (!this.port) return "🤖 O servidor ainda está iniciando.";
    if (this.squads.has(gmChar)) return "🤖 Seus bots já estão no jogo.";
    if (this.squads.size >= MAX_SQUADS) return `🤖 Limite de ${MAX_SQUADS * PER} bots no jogo (${MAX_SQUADS} GMs).`;
    const sq = new Squad(this, gmChar, gmName); this.squads.set(gmChar, sq);
    sq.idx = [...this.squads.keys()].indexOf(gmChar);
    // ordem embaralhada e um bot a cada 5 minutos (não fazem tudo ao mesmo tempo)
    const now = Date.now(), cls = ACTIVE();
    sq.plan = Array.from({ length: Math.max(1, Math.min(PER, size)) }, (_, i) => ({ c: cls[i % cls.length], i, at: 0, f: sorteia(faixa) })).sort(() => Math.random() - 0.5).map((p, k) => ({ ...p, at: together ? now : now + k * GAP_MS }));
    if (!(await this.join(sq, sq.plan[0]))) { sq.stop("falha"); return "🤖 Não foi possível lançar os bots agora."; }
    this.schedule(sq, sq.plan.slice(1)); sq.save();
    console.log(`[bots] ${gmName} lançou os bots (1 agora, ${sq.plan.length - 1} a cada ${GAP_MS / 60000} min)`);
    return `🤖 O primeiro bot entrou. Os outros ${sq.plan.length - 1} entram um a cada 5 minutos. Cada um sai sozinho 2 horas depois de entrar (ou todos quando você retirar).`;
  }
  /** v2.6.4: o servidor voltou (atualização/queda) — recoloca os esquadrões que estavam no jogo, cada bot com o tempo que ainda tinha */
  async restore() {
    if (process.env.BOTS_OFF) return;   // chave de emergência: sobe o servidor sem nenhum bot
    let rows: any[] = []; try { rows = (await pool.query("select gm,data from bot_squads")).rows; } catch { return; }
    for (const r of rows) {
      const d = r.data || {}, now = Date.now(), plan: Plan[] = (d.plan || []).filter((p: Plan) => p && p.at > 0 && p.at + LIFE_MS > now);
      if (!plan.length || this.squads.has(r.gm) || this.squads.size >= MAX_SQUADS) { if (!plan.length) pool.query("delete from bot_squads where gm=$1", [r.gm]).catch(() => {}); continue; }
      const sq = new Squad(this, r.gm, d.name || "GM"); sq.idx = d.idx || 0; sq.plan = plan; this.squads.set(r.gm, sq);
      const inGame = plan.filter((p) => p.at <= now), later = plan.filter((p) => p.at > now);
      let ok = 0; for (const p of inGame) { if (await this.join(sq, p)) ok++; await new Promise((res) => setTimeout(res, rnd(1500, 3500))); }
      this.schedule(sq, later); sq.save();
      if (!ok && !later.length) sq.stop("sem bots");
      console.log(`[bots] esquadrão de ${sq.gmName} voltou: ${ok} no jogo, ${later.length} a caminho`);
    }
  }
  /** v4.11.7: o GM escolhe quantos bots quer no servidor (0 a 1.000): tira os que sobram ou completa (enche os esquadrões que já existem e abre novos) */
  async setTotal(n: number, gms: { id: string; name: string }[], faixa = ""): Promise<string> {
    if (process.env.BOTS_OFF) return "🤖 Bots desativados no servidor (BOTS_OFF).";
    if (!this.port) return "🤖 O servidor ainda está iniciando.";
    const MAX = MAX_SQUADS * PER; n = Math.max(0, Math.min(MAX, Math.floor(n) || 0));
    for (const q of this.squads.values()) { for (const t of q.timers) clearTimeout(t); q.timers = []; if (q.pend) { q.plan = q.plan.filter((p) => q.bots.some((b) => b.slot === p.i)); q.pend = 0; q.save(); } }   // os que ainda iam entrar: cancela (a conta é refeita agora)
    let cur = this.count();
    if (n < cur) {
      for (const q of [...this.squads.values()].reverse()) {
        while (cur > n && q.bots.length) { const b = q.bots.pop()!; ALL.delete(b); b.stop(); q.plan = q.plan.filter((p) => p.i !== b.slot); cur--; }
        if (!q.bots.length) q.stop("GM"); else q.save();
        if (cur <= n) break;
      }
      return `🤖 Agora são ${this.count()} bots no servidor.`;
    }
    let need = n - cur; if (!need) return `🤖 Já há ${cur} bots no servidor.`;
    const cls = ACTIVE(), now = Date.now(), jobs: { sq: Squad; p: Plan }[] = [];
    for (const q of this.squads.values()) {   // completa os esquadrões que já existem
      for (let i = 0; i < PER && need > 0; i++) { if (q.plan.some((p) => p.i === i)) continue; const p = { c: cls[(i + q.idx) % cls.length], i, at: now, f: sorteia(faixa) }; q.plan.push(p); jobs.push({ sq: q, p }); need--; }
    }
    const keys: { id: string; name: string }[] = [...gms]; for (let k = 2; keys.length < MAX_SQUADS * 2; k++) for (const g of gms) keys.push({ id: g.id + "~" + k, name: g.name });   // poucos GMs na conta: esquadrões extras com chave própria
    for (const g of keys) { if (need <= 0 || this.squads.size >= MAX_SQUADS) break; if (this.squads.has(g.id)) continue;
      const k = Math.min(PER, need); const t = await this.launch(g.id, g.name, true, k, faixa); if (this.squads.has(g.id)) need -= k; else if (!/já estão/.test(t)) break; }
    (async () => { for (const j of jobs) { if (j.sq.stopped) continue; j.sq.pend++; const ok = await this.join(j.sq, j.p); j.sq.pend = Math.max(0, j.sq.pend - 1); if (!ok) j.sq.plan = j.sq.plan.filter((p) => p !== j.p); j.sq.save(); await new Promise((r) => setTimeout(r, 900)); } })().catch(() => {});
    return `🤖 Entrando: ${n - cur - need} bot(s) (total pedido: ${n}${need > 0 ? `; não coube tudo — limite de ${MAX}` : ""}). Entra um a cada segundo e pouco.`;
  }
  stop(gmChar: string, why = "GM") { const q = this.squads.get(gmChar); if (q) q.stop(why); }
  /** v2.6.3: de qual GM é o bot (nome do GM) */
  has(gmChar: string) { return this.squads.has(String(gmChar)); }
  isBotSid(sid: string) { for (const q of this.squads.values()) if (q.bots.some((b) => b.sid === sid)) return true; return false; }
  ownerOf(charId: string) { for (const q of this.squads.values()) if (q.bots.some((b) => b.charId === charId)) return q.gmName; return ""; }
  stopAll(why = "servidor") { for (const q of [...this.squads.values()]) q.stop(why); }
  count() { let n = 0; for (const q of this.squads.values()) n += q.bots.length; return n; }
}
export const BOTS = new BotManager();
