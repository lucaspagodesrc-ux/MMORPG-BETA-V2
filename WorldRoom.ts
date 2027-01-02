import { bagExp, bagApply } from "./bag";
import { Hunt } from "./hunt";
import { Eventos } from "./eventos";
import { rankOf } from "./rank";
import { refLevel, REF_LEVEL } from "./referral";
import { Room, Client, ServerError } from "colyseus";
import { WorldState, Player } from "./schema";
import { auctionMsg, auctionSweep } from "./auction";
import { mailMsg, mailNotify, mailSweep } from "./mail";
import { tradeMsg, tradeLeave } from "./trade";
import { verifyToken, loadCharacter, loadStash, saveChar, saveStash, AuthUser } from "./auth";
import { MonsterSim, Sim, ACTIVE_R } from "./monsters";
import { Dungeons } from "./dungeon";
import { Torre } from "./torre";
import { WorldBosses, wbNow } from "./worldboss";
import { guildMsg, guildAnswer, guildJoin, guildLeave, guildChat, gpAdd, gpFromOut, guildDispose } from "./guild";
import { Pvp } from "./pvp";
import { NWar } from "./nwar";
import { BOTS, MUNDO } from "./bots";
import { patchUnico, redeJogador } from "./rede";
import { pool } from "./db";
import { tkSig } from "./tksig";
import { playTick, gmPlayers, gmFala } from "./gmtools";
import { calSend, calClaim } from "./calendar";
const R: any = require("./rules.js");

const W = R.WORLD;       // v3.0.0: mundo único (x -500..440, z -370..350)
const RATE = 14;         // unidades/s sustentadas (jogador anda ~6-8)
const BURST = 20;        // folga para habilidades de avanço (ex.: Investida)
const clamp = (v: number) => Math.max(W.Z0 + 3, Math.min(W.Z1 - 3, v));
// Dentro de uma dungeon em grade o mapa passa de z=80 (o Abismo vai até z≈210); as paredes são validadas por dg.clampMove.
// v3.6.5: o limite de z nos calabouços vem das próprias salas (os das Terras Mortas ficam em z 720..1040 — com 660 fixo o jogador era puxado de volta)
const DGZ1: number = Math.max(660, ...R.DUNGEONS.concat(R.TORRE).filter((d: any) => d.rooms).map((d: any) => Math.max(...d.rooms.map((r: any) => r.b[3]))) ) + 20;
const clampZ = (v: number, inst: number) => (inst ? Math.max(-120, Math.min(DGZ1, v)) : clamp(v));   // v3.0.0: calabouços da praia ficam em z 320..630
// O mundo tem duas regiões de 160x160: a Vila Aurora (centro x=0) e Solara (centro x=300).
const cx = (x: number) => (x > 4500 ? 5000 : x > 2600 ? 3000 : x > 1650 ? 1800 : x > 450 ? 600 : 0);   /* v4.11.0: + Guerra das Nações (3000) */   // v3.0.0: "mesma área" = mundo (0), calabouços (600, separados pelo inst) ou Arena PK (1800)
const DGCX: number[] = R.DUNGEONS.concat(R.TORRE).map((d: any) => d.cx);
const clampX = (x: number, ref: number) => {
  if (ref > 4500) return Math.max(R.SV.x - R.SV.H, Math.min(R.SV.x + R.SV.H, x));   /* v4.21.0: Arena da Sobrevivência */
  if (ref > 2600) return Math.max(R.NW.x - R.NW.H, Math.min(R.NW.x + R.NW.H, x));   /* v4.11.0: Guerra das Nações */
  if (ref > 1650) return Math.max(1760, Math.min(1840, x));                 // Arena PK (o limite redondo é aplicado no "move")
  if (ref > 450) { const c = DGCX.reduce((a, b) => (Math.abs(b - ref) < Math.abs(a - ref) ? b : a)), w = c === 600 ? 12 : 90; return Math.max(c - w, Math.min(c + w, x)); }   // dungeons: a Cripta é um corredor; as outras têm paredes próprias (grade)
  return Math.max(W.X0 + 3, Math.min(W.X1 - 3, x));
};
const PORTALS: Record<string, { x: number; z: number; to: { x: number; z: number }; minLevel: number; toN?: Record<number, { x: number; z: number }>; nat?: boolean }> = {};
for (const n of R.NPCS) if (n.portal) PORTALS[n.id] = { x: n.x, z: n.z, to: n.portal.to, toN: n.portal.toN, minLevel: n.portal.lvl || 0, nat: !!n.portal.nat };   // v3.0.0: vem dos NPCs (rules.js)
const TOWNS: { x: number; z: number }[] = W.CITY.filter((c: any) => c.safe).map((c: any) => ({ x: c.sp[0], z: c.sp[1] }));   // v3.0.0: renascer/retorno na cidade segura mais perto (a 1ª é Aurora)
const NPC_REACH = 8, PICK_REACH = 7, HIT_SLACK = 4;  // folgas por causa da latência
/** v1.78: raio do corpo do monstro para acertos de área (chefes de mapa são enormes: o jogador agora fica do lado de fora) */
const bodyR = (bs: number) => (bs > 2 ? 1.1 : 0.5) * bs;

type Buff = { val: number; until: number };
/* v1.69 — clone do Pierrot. k: "o" = Clones Ilusórios (giram em volta do dono e avançam nos monstros), "d" = clone do Florete Voador (isca: os monstros focam nele). tid = alvo (id do monstro ou "p"+sessão em PvP) */
type PClone = { hp?: number; mhp?: number; prov?: number; key?: string; j: number; k: string; sm?: number; x: number; z: number; tid: any; next: number; busy: number; sw: number; until: number; mult: number; inst: number; seek: number };
type Sess = {
  fk?: string; fkU?: number;   // v4.48.0: forma do Druida
  bot?: boolean;   // v4.45.0
  pt0?: number;    // v4.99.0: última marcação do tempo de jogo
  client: Client; acc: AuthUser; charId: string; c: any; stash: any[]; potAt?: number; sgold?: number;
  t: number; budget: number; lastChat: number; lastRecall: number; lastPortal: number; lastRevive: number;
  dirty: boolean; saving: boolean; d: any;
  tokens: number; tokT: number;
  cd: number[]; lastBasic: number; buffs: Record<string, Buff>; cst: number; cstAt: number; lastSkill: number; lastSkillAt: number; form?: number; dag?: { id: number; st: string; ret?: () => void };
  seen: Set<number>; busyUntil: number; skUntil?: number;
  partyId: number; ward?: { v: number; until: number };
  cls?: PClone[]; clAt?: number; foil?: { x: number; z: number; inst: number; until: number; used: boolean }; markT?: { q: any; until: number }; cloakUntil?: number;   // v1.89 Assassino: alvo marcado (voar até ele) e Manto Fumaça (salto)   // v1.69 Pierrot: clones vivos e florete cravado no chão (Passo de Bailarino)
  mv?: Map<number, string>;                                    // v1.68: monstros que este jogador está vendo (último estado enviado)
  pv?: any; px?: any; noDuel?: boolean; tpAt?: number;      // PvP (duelo / Arena PK): estado, alvo-proxy, "não aceitar duelos", último teleporte
};
type WDrop = { id: number; item: any; x: number; z: number; exp: number; life: number; inst: number; owner: string; party: number; free: number };
type POff = { cid: string; n: string; cls: string; lv: number; since: number };
/* v1.68: quem cai/sai do jogo continua no grupo como OFFLINE por 3 minutos (off); key = identificação que sobrevive à reinicialização do servidor (gravada no personagem) */
type Party = { id: number; key: string; leader: string; members: string[]; off: POff[] };
const PARTY_OFF_MS = 180_000;

/** v3.7.0: buffs de grupo têm chave própria e somam com o buff da classe de mesmo efeito */
const BUFF_ALIAS: Record<string, string> = { dmg: "pdmg", crit: "pcrit", evade: "pev", shield: "pshd", defloss: "ddown", pdmg: "twdmg", pcrit: "twcrit", pev: "twev", pshd: "twshd", twshd: "twshd2", aspd: "paspd", haste: "phaste" };   // tw* = bênçãos da Torre de Brutus

export class WorldRoom extends Room<WorldState> {
  maxClients = 1500;   // v4.45.0: eram 100, contando os bots — o jogador nº 101 caía num mundo separado
  private sess = new Map<string, Sess>();
  private sim!: MonsterSim;
  private dg!: Dungeons;
  tw!: Torre;
  private wb!: WorldBosses;
  private pvp!: Pvp;
  nw!: NWar;
  private parties = new Map<number, Party>();
  private partySeq = 0;
  private deadParty = new Map<string, number>();   // grupos desfeitos (key → quando), para não serem recriados por quem volta
  private invites = new Map<string, { from: string; until: number }>();
  private wd = new Map<number, WDrop>();            // drops do mundo (visíveis a todos)
  private wdBy = new Map<string, Set<number>>();    // v4.10.5: índice dos drops por dono ("o:sid") e por grupo ("p:id") — antes cada drop novo varria TODOS os drops × TODOS os jogadores
  private wdSeq = 0;

  /* ---------- utilidades ---------- */
  private S(client: Client) { return this.sess.get(client.sessionId); }
  private stats(s: Sess) { const g = (s.c.gmu || 0) > Date.now(); if (s.d && !!s.d.gm !== g) s.d = null; return s.d || (s.d = R.stats(s.c)); }
  private touch(s: Sess) { s.d = null; s.dirty = true; }
  private buffPuro(s: Sess, k: string): number { const b = s.buffs[k]; return b && b.until > Date.now() ? b.val : 0; }
  private buff(s: Sess, k: string): number { const b = s.buffs[k], v = b && b.until > Date.now() ? b.val : 0; const a = BUFF_ALIAS[k]; return a ? v + this.buff(s, a) : v; }   // v3.7.0: buffs de grupo somam com os da classe
  /** Égide do Guardião: escudo que absorve dano. Vai para quem lançou e para os membros do grupo por perto (nunca para quem está em duelo). */
  private giveWard(s: Sess, v: number, dur: number, i: number) {
    const p = this.playerOf(s); if (!p) return; const until = Date.now() + dur * 1000;
    for (const [sid, o] of this.sess) {
      if (o !== s && (!s.partyId || o.partyId !== s.partyId)) continue;
      const q = this.state.players.get(sid); if (!q || q.dead) continue;
      if (o !== s && (q.inst !== p.inst || cx(q.x) !== cx(p.x) || Math.hypot(q.x - p.x, q.z - p.z) > 45)) continue;
      if (o.pv && o.pv.mode === "duel") continue;
      o.ward = { v, until }; o.client.send("ward", { v, max: v, dur, by: s.c.name, me: o === s ? 1 : 0, i });
    }
  }
  /** v3.7.0: buff de grupo (Bênção da Natureza, Olho do Falcão, Poder Arcano, Muralha Sagrada): você + membros do grupo por perto (nunca em duelo) */
  private partyBuff(s: Sess, sk: any, i: number) {
    const p = this.playerOf(s); if (!p) return; const R0 = sk.radius || 20;
    for (const [sid, o] of this.sess) {
      if (o !== s && (!s.partyId || o.partyId !== s.partyId)) continue;
      const q = this.state.players.get(sid); if (!q || q.dead) continue;
      if (o !== s && (q.inst !== p.inst || cx(q.x) !== cx(p.x) || Math.hypot(q.x - p.x, q.z - p.z) > R0)) continue;
      if (o !== s && ((s.pv && s.pv.mode === "duel") || (o.pv && o.pv.mode === "duel"))) continue;
      if (sk.buffs) for (const k in sk.buffs) this.addBuff(o, k, sk.buffs[k], sk.dur);
      if (sk.heal) this.pvp.heal(o, sk.heal);
      if (o !== s) o.client.send("abuff", { i, cls: s.c.cls, by: s.c.name, buffs: sk.buffs || {}, dur: sk.dur || 0, heal: sk.heal || 0 });
    }
  }
  /** tira o escudo (começo de duelo) */
  clearWard(s: Sess, why = "") { if (s.ward) { s.ward = undefined; s.client.send("ward", { v: 0, why }); } }
  private addBuff(s: Sess, k: string, val: number, dur: number) { if (s.pv && s.pv.mode === "duel" && k !== "combo") return;   /* v5.1.0: duelo (PvP) sem buffs */ s.buffs[k] = { val, until: Date.now() + dur * 1000 }; }
  private okRate(s: Sess, cost = 1) {            // balde de fichas por jogador (contra spam de mensagens)
    const now = Date.now(); s.tokens = Math.min(30, s.tokens + (now - s.tokT) / 1000 * 12); s.tokT = now;
    if (s.tokens < cost) return false; s.tokens -= cost; return true;
  }
  private isPaused(p: any) { const I = p && p.inst ? this.dg.insts.get(p.inst) : undefined; return !!(I && I.paused); }
  /** v4.8.2: caiu no vazio do Arquipélago — morre (mesma perda de XP da morte normal) e renasce na ilha mais perto */
  private fall(s: Sess, p: any) {
    if (p.dead) return; (s as any).fly = false; p.fy = 0; p.dead = true; s.fkU = 0; p.mt = ""; (s as any).dbu = null; p.db = 0;
    s.client.send("fall", {}); const r = R.act(s, { t: "died" }, { now: Date.now() }); this.touch(s); this.sync(s); this.res(s, r.out);
  }
  private sync(s: Sess) { if (s.c.gm) s.c.gold = R.GM_GOLD; const p = this.state.players.get(s.client.sessionId); if (p) { const ap = R.apOf(s.c); if (p.ap !== ap) p.ap = ap; const tt = s.c.title || ""; if (p.tt !== tt) p.tt = tt; const rk = R.ofTag(s.c); if (p.rk !== rk) p.rk = rk; const gb = (s.c.gmu || 0) > Date.now() ? 1 : 0; if (p.gb !== gb) p.gb = gb; const sp = s.c.spec || ""; if (p.sp !== sp) p.sp = sp; const pt = (Array.isArray(s.c.pets) ? s.c.pets : []).filter(Boolean).map((x: any) => x.id).join(","); if (p.pt !== pt) p.pt = pt; const nt = s.c.nat | 0; if (p.nt !== nt) p.nt = nt; } s.client.send("sync", { c: s.c, st: s.stash }); }
  private res(s: Sess, out: any[], ok = true) { gpFromOut(s, out); s.client.send("res", { ok, out }); }
  private addDrop(s: Sess, item: any, x: number, z: number, life: number) {
    const id = ++this.wdSeq, now = Date.now(), p = this.playerOf(s);
    const d0: WDrop = { id, item, x, z, exp: now + (life ? life : 600_000) + 3000, life, inst: p?.inst || 0, owner: s.client.sessionId, party: s.partyId, free: now + 20_000 };
    this.wd.set(id, d0); this.wdIdx(d0, true);
    { const mine = this.wdBy.get("o:" + s.client.sessionId);   // v4.9.1: no máximo 80 itens no chão por jogador (some o mais antigo)
      if (mine && mine.size > 80) for (const k of mine) { if (mine.size <= 80) break; this.delDrop(k); } }
    this.pushRel(d0);
  }
  private wdIdx(d: WDrop, add: boolean) {
    for (const k of [d.owner ? "o:" + d.owner : "", d.party > 0 ? "p:" + d.party : ""]) { if (!k) continue; let set = this.wdBy.get(k);
      if (add) { if (!set) this.wdBy.set(k, (set = new Set())); set.add(d.id); } else if (set) { set.delete(d.id); if (!set.size) this.wdBy.delete(k); } }
  }
  private delDrop(id: number) { const d = this.wd.get(id); if (!d) return; this.wdIdx(d, false); this.wd.delete(id); }
  /** atualiza só quem pode ver este drop (o dono e o grupo dele) */
  private pushRel(d: WDrop) { for (const s of this.sess.values()) if (s.client.sessionId === d.owner || (d.party > 0 && s.partyId === d.party)) this.pushDropsFor(s, Date.now()); }
  /** v4.9.1: o drop é só de quem derrubou e do grupo dele (os outros nem veem — muitos itens no chão de todo mundo travavam o jogo) */
  private canPick(d: WDrop, s: Sess) { return d.owner === s.client.sessionId || (d.party > 0 && s.partyId === d.party); }
  /** Mostra a cada jogador os drops da sua instância/perto dele (e remove os que sumiram). */
  private pushDrops() { const now = Date.now(); for (const s of this.sess.values()) this.pushDropsFor(s, now); }
  private pushDropsFor(s: Sess, now: number) {
    {
      const p = this.playerOf(s); if (!p) return;
      const vis = new Set<number>(), A = this.wdBy.get("o:" + s.client.sessionId), B = s.partyId > 0 ? this.wdBy.get("p:" + s.partyId) : undefined;
      for (const L of [A, B]) if (L) for (const did of L) { const d = this.wd.get(did); if (!d || vis.has(did)) continue;
        if (d.inst !== (p.inst || 0) || cx(d.x) !== cx(p.x) || Math.hypot(d.x - p.x, d.z - p.z) > 90 || !this.canPick(d, s)) continue;
        vis.add(d.id);
        if (!s.seen.has(d.id)) { s.seen.add(d.id); s.client.send("drop", { id: d.id, item: d.item, x: d.x, z: d.z, life: d.life ? Math.max(1000, d.exp - 3000 - now) : 0, lock: 0 }); }
      }
      for (const id of [...s.seen]) if (!vis.has(id)) { s.seen.delete(id); s.client.send("drm", { id }); }
    }
  }
  /* v4.45.0: antes todo golpe ia para todos os conectados do mundo. Agora golpe e efeito só vão para quem está perto (e na mesma instância),
     e os bots só recebem os tipos de mensagem que usam. Com muitos bots era isso que mais pesava no servidor. */
  private static BOT_T = new Set(["apw", "apwget", "arena", "correct", "dg", "dgenter", "dgleave", "dinv", "drm", "drop", "duel", "mhit", "mo", "nw", "phit", "pvhp", "res", "sync", "war"]);
  private static PERTO = new Set(["dmg", "fx", "matk", "mat", "slam"]);
  broadcast(type: any, msg?: any, opt?: any): any {
    if (typeof type !== "string") return super.broadcast(type, msg, opt);
    const ex = opt && opt.except, isEx = (c: Client) => (Array.isArray(ex) ? ex.includes(c) : ex === c);
    let x = NaN, z = 0, inst: any = null;
    if (WorldRoom.PERTO.has(type) && msg) {
      const sim = type === "dmg" || type === "mat" ? this.sim.byId.get(msg.id) : null;
      if (sim) { x = sim.m.x; z = sim.m.z; inst = sim.m.inst || 0; }
      else if (type === "slam") { x = msg.x; z = msg.z; inst = msg.inst || 0; }
      else if (msg.by) { const q = this.state.players.get(msg.by); if (q) { x = q.x; z = q.z; inst = q.inst || 0; } }
    }
    const VR = ACTIVE_R + 16, bt = WorldRoom.BOT_T.has(type);
    for (const o of this.sess.values()) {
      const c = o.client; if ((o.bot && !bt) || isEx(c)) continue;
      if (x === x) { const q = this.state.players.get(c.sessionId); if (q && ((q.inst || 0) !== inst || Math.abs(q.x - x) > VR || Math.abs(q.z - z) > VR) && (msg.by !== c.sessionId)) continue; }
      c.send(type, msg);
    }
  }
  /* v1.68: cada jogador recebe só os monstros perto dele (10x por segundo, só o que mudou). Formato compacto:
     f = entrou na visão [id, tipo, nível, vidaMáx, instância, x*10, z*10, giro*40, vida, vivo, estado]; u = mudou [id, x*10, z*10, giro*40, vida, vivo, estado]; r = saiu da visão [id] */
  private moN = 0;
  private sendMonsters() {
    /* v3.2.6: monstros agrupados em quadrados de 64 m uma vez por envio; cada jogador só olha os 9 quadrados em volta
       (antes cada um dos ~70 jogadores/bots percorria os ~1.500 monstros a cada 100 ms). A "assinatura" de cada monstro também é feita uma vez só. */
    const VR = ACTIVE_R, C = 64, cells = new Map<number, any[]>(), key = (i: number, cx: number, cz: number) => (i * 4096 + cx + 2048) * 4096 + cz + 2048;
    for (const sim of this.sim.list) { const m = sim.m, k = key(m.inst || 0, Math.floor(m.x / C), Math.floor(m.z / C)); const c = cells.get(k); if (c) c.push(sim); else cells.set(k, [sim]); }
    const memo = new Map<any, any[]>();
    const info = (m: any) => { let o = memo.get(m); if (!o) { const x = Math.round(m.x * 10), z = Math.round(m.z * 10), r = Math.round(m.rot * 40), hp = Math.round(m.hp * 10) / 10, al = m.alive ? 1 : 0, st = m.st || 0, db = m.db || 0;
      o = [x + "," + z + "," + r + "," + hp + "," + al + "," + st + "," + db + "," + m.lvl + "," + m.maxHp, x, z, r, hp, al, st, db]; /* v3.9.9: + debuffs */ memo.set(m, o); } return o; };
    const par = (this.moN = (this.moN + 1) & 1);
    let nb = 0; for (const s of this.sess.values()) {
      if (s.bot && (nb++ & 1) !== par) continue;   // v4.45.0: o bot pensa 5x por segundo, recebe os monstros 5x por segundo
      const p = this.state.players.get(s.client.sessionId); if (!p) continue;
      const px = p.x, pz = p.z, pi = p.inst || 0, cx = Math.floor(px / C), cz = Math.floor(pz / C);
      const mv = s.mv || (s.mv = new Map()), f: any[] = [], u: any[] = [], seen = new Set<number>();
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const L = cells.get(key(pi, cx + ox, cz + oz)); if (!L) continue;
        for (const sim of L) {
          const m = sim.m; if (Math.abs(m.x - px) > VR || Math.abs(m.z - pz) > VR) continue;
          seen.add(m.id);
          const o = info(m), sig = o[0], old = mv.get(m.id);
          if (old === sig) continue;
          if (old === undefined || !old.endsWith("," + m.lvl + "," + m.maxHp)) f.push([m.id, m.type, m.lvl, m.maxHp, m.inst || 0, o[1], o[2], o[3], o[4], o[5], o[6], o[7]]);
          else u.push([m.id, o[1], o[2], o[3], o[4], o[5], o[6], o[7]]);
          mv.set(m.id, sig);
        }
      }
      const rm: number[] = []; for (const id of mv.keys()) if (!seen.has(id)) { rm.push(id); mv.delete(id); }
      if (f.length || u.length || rm.length) s.client.send("mo", rm.length ? { f, u, r: rm } : { f, u });
    }
  }
  /* ---------- v1.69: clones do Pierrot ---------- */
  private nearSend(p: any, type: string, msg: any) {
    for (const o of this.sess.values()) { const q = this.state.players.get(o.client.sessionId); if (q && (q.inst || 0) === (p.inst || 0) && Math.abs(q.x - p.x) < ACTIVE_R && Math.abs(q.z - p.z) < ACTIVE_R) o.client.send(type, msg); }
  }
  private cloneAdd(s: Sess, k: string, items: { j: number; x: number; z: number; tid: any }[], sk: any) {
    const now = Date.now(), p = this.playerOf(s), sid = s.client.sessionId; if (!p) return;
    s.cls = (s.cls || []).filter((c) => c.k !== k && now < c.until);                      // lançar de novo substitui os clones do mesmo tipo
    for (const it of items) {
      const c: PClone = { j: it.j, k, x: it.x, z: it.z, tid: it.tid, next: now + 250, busy: 0, sw: 0, until: now + sk.dur * 1000, mult: (sk.cloneMult || 0.5) * 1.15, inst: p.inst || 0, seek: sk.seek || 7, sm: sk.vis ? 1 : 0 };   // v4.43.0: sm = invocado (esqueleto, zumbi, lobo): acompanha o dono sem ficar girando
      if (sk.shp) { c.mhp = c.hp = Math.max(1, Math.round((this.stats(s).maxHp || 100) * sk.shp)); c.prov = sk.prov || 0.5; c.key = "i" + sid + "|" + it.j; this.sim.dropDecoy(c.key); }   // v4.47.0: vida própria
      s.cls.push(c);
      if (k === "d") this.sim.lure("d" + sid, c, c.inst, sk.dur * 1000, 9, sid);        // os monstros passam a focar o clone
    }
    s.clAt = 0; this.clonesSend(s, p, now);
  }
  /** v1.90: os clones ativos repetem a Estocada / Estocada Tripla no alvo deles (ou no seu alvo, se estiver perto). */
  private cloneEcho(s: Sess, sk: any, mult: number, so: any, tgt: any) {
    const now = Date.now(), p = this.playerOf(s); if (!p || !s.cls || !s.cls.length) return;
    const n = sk.type === "multi" ? (sk.hits || 3) : 1;
    for (const c of s.cls) {
      if (now >= c.until) continue;
      let f: any = null;
      if (typeof c.tid === "number") { const q = this.sim.byId.get(c.tid); if (q && q.m.alive && Math.hypot(q.m.x - c.x, q.m.z - c.z) <= 7) f = q; }
      else if (typeof c.tid === "string" && s.pv && s.pv.mode) f = this.pvp.target(s, c.tid.slice(1));
      if (!f && tgt && tgt.m.alive && Math.hypot(tgt.m.x - c.x, tgt.m.z - c.z) <= 7) f = tgt;
      if (!f) continue;
      const reach = 1.3 + 0.5 * (f.bs || 1), dx = f.m.x - c.x, dz = f.m.z - c.z, d = Math.hypot(dx, dz) || 1;
      if (d > reach) { const ex = c.x + (dx / d) * (d - reach * 0.9), ez = c.z + (dz / d) * (d - reach * 0.9); if (c.inst && !this.livre(c.inst, c.x, c.z, ex, ez)) continue; c.x = ex; c.z = ez; }   // o clone avança até o alvo (v4.51.0: não através de parede ou portão)
      c.busy = now + 200 + n * 190; c.next = c.busy;
      for (let h = 0; h < n; h++) this.later(180 + h * 190, () => { if (!f.m.alive) return; c.sw++; this.hit(s, f, mult * c.mult, { ...so, clone: true }); });
    }
    s.clAt = 0;
  }
  private clonesSend(s: Sess, p: any, now: number) {
    s.clAt = now + 100;
    this.nearSend(p, "cl", { by: s.client.sessionId, c: (s.cls || []).map((c) => { const a: any[] = [c.j, c.k, Math.round(c.x * 10), Math.round(c.z * 10), typeof c.tid === "number" ? c.tid : 0, c.sw, Math.max(0, Math.round((c.until - now) / 100))]; if (typeof c.tid === "string") a.push(c.tid.slice(1)); if (c.mhp) { if (a.length < 8) a.push(""); a.push(Math.ceil(((c.hp || 0) / c.mhp) * 100)); } return a; }) });
  }
  /** IA dos clones (a cada passo do servidor): escolhem alvos, andam até eles e dão ataques básicos; sem alvo, os Ilusórios giram em volta do dono. */
  private clonesTick(now: number, dt: number) {
    /* v5.8.1: monstros em quadrados de 32 m, montados só se alguém tem clone/invocado (antes cada dono percorria os ~1.500 monstros a cada ciclo) */
    let G: Map<number, any[]> | null = null; const key = (i: number, a: number, b: number) => (i * 4096 + a + 2048) * 4096 + b + 2048;
    const perto = (x: number, z: number, inst: number) => { if (!G) { G = new Map(); for (const q of this.sim.list) { if (!q.m.alive) continue; const k = key(q.inst || 0, Math.floor(q.m.x / 32), Math.floor(q.m.z / 32)), L = G.get(k); if (L) L.push(q); else G.set(k, [q]); } }
      const o: any[] = [], a = Math.floor(x / 32), b = Math.floor(z / 32); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = G.get(key(inst, a + i, b + j)); if (L) for (const q of L) o.push(q); } return o; };
    for (const s of this.sess.values()) {
      let L = s.cls; if (!L || !L.length) continue;
      const p = this.playerOf(s);
      if (!p || p.dead) { for (const c of L) if (c.key) this.sim.dropDecoy(c.key); s.cls = []; if (p) this.clonesSend(s, p, now); continue; }
      const n0 = L.length; L = s.cls = L.filter((c) => { const ok = now < c.until && c.inst === (p.inst || 0) && (c.mhp === undefined || (c.hp || 0) > 0); if (!ok && c.key) this.sim.dropDecoy(c.key); return ok; });
      if (!L.length) { if (n0) this.clonesSend(s, p, now); continue; }
      const duel = !!(s.pv && s.pv.mode === "duel"), inst = p.inst || 0, F: any[] = [];
      if (!duel) for (const sim of perto(p.x, p.z, inst)) {
        if (!sim.m.alive || sim.inst !== inst || sim.immune || (sim as any).buried || sim.T.node || Math.abs(sim.m.x - p.x) > 24 || Math.abs(sim.m.z - p.z) > 24) continue;
        if (sim.inst && this.dg.dormant(sim)) continue;
        F.push(sim);
      }
      if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) F.push(q);                   // outros jogadores: só em duelo ou na Arena PK
      const idOf = (f: any) => (f.pv ? "p" + f.sid : f.m.id), by = new Map<any, any>(); for (const f of F) by.set(idOf(f), f);
      const dist = (x: number, z: number, f: any) => Math.hypot(f.m.x - x, f.m.z - z);
      const orb = L.filter((c) => c.k !== "d");
      if (orb.length) {                     // cada clone num monstro diferente; se houver menos monstros que clones, eles dividem
        const seek = Math.max(...orb.map((c) => c.seek)), sm = orb.some((c) => c.sm), pre = "i" + s.client.sessionId + "|", cand = F.filter((f) => dist(p.x, p.z, f) <= seek + 0.5 * (f.bs || 1) || (sm && !f.pv && (f.aggro === s.client.sessionId || String(f.decoy || "").startsWith(pre)))).sort((a, b) => dist(p.x, p.z, a) - dist(p.x, p.z, b));
        const ids = new Set(cand.map(idOf)), cnt = new Map<any, number>();
        for (const c of orb) { if (c.tid != null && !ids.has(c.tid)) c.tid = null; if (c.tid != null) cnt.set(c.tid, (cnt.get(c.tid) || 0) + 1); }
        const free = cand.filter((f) => !cnt.get(idOf(f)));
        for (const c of orb) if (c.tid == null && cand.length) { const f = free.shift() || cand.reduce((a, b) => ((cnt.get(idOf(a)) || 0) <= (cnt.get(idOf(b)) || 0) ? a : b)); c.tid = idOf(f); cnt.set(c.tid, (cnt.get(c.tid) || 0) + 1); }
        for (const c of orb) { if (!free.length) break; if ((cnt.get(c.tid) || 0) > 1) { cnt.set(c.tid, (cnt.get(c.tid) || 0) - 1); c.tid = idOf(free.shift()); cnt.set(c.tid, 1); } }
      }
      const st = this.stats(s), iv = 900 / ((st.atkSpd || 1) * (1 + this.buff(s, "aspd")));
      for (const c of L) {
        const ox0 = c.x, oz0 = c.z;
        if (c.k === "d") {
          if (c.tid != null && !by.has(c.tid)) c.tid = null;
          if (c.tid == null) { let b: any = null, bd = 7; for (const f of F) { const d = dist(c.x, c.z, f); if (d < bd) { bd = d; b = f; } } if (b) c.tid = idOf(b); }
        }
        const f = c.tid != null ? by.get(c.tid) : null;
        if (f) {
          const reach = 1.3 + 0.5 * (f.bs || 1), dx = f.m.x - c.x, dz = f.m.z - c.z, d = Math.hypot(dx, dz);
          if (d > reach) { const stp = Math.min(11 * dt, d - reach * 0.9); c.x += (dx / d) * stp; c.z += (dz / d) * stp; }
          else if (now >= c.next && now >= c.busy) { c.next = now + iv; c.sw++; this.later(120, () => this.hit(s, f, c.mult, { basic: true, clone: true }));
            if (c.key && !f.pv && Math.random() < (c.prov || 0)) { const df = st.def || 0; this.sim.provoke(f, c.key, c, inst, c.until, (raw) => { if ((c.hp || 0) > 0) c.hp = Math.max(0, (c.hp || 0) - Math.max((c.mhp || 1) * (f.boss ? 0.08 : 0.03), raw * (1 - df / (df + 80)))); }); } }
        } else if (c.sm) {                  // v4.43.0: invocados ficam em meia-lua atrás do dono e só andam quando ele se afasta
          const nn = orb.length, id = orb.indexOf(c), a = ((p as any).mvA ?? 0) + Math.PI + (id - (nn - 1) / 2) * 0.75, gx = p.x + Math.sin(a) * 2.4, gz = p.z + Math.cos(a) * 2.4, dx = gx - c.x, dz = gz - c.z, d = Math.hypot(dx, dz);
          { const ox = (c as any).px0 ?? p.x, oz = (c as any).pz0 ?? p.z, mv = Math.hypot(p.x - ox, p.z - oz); if (mv > 0.4) { (p as any).mvA = Math.atan2(p.x - ox, p.z - oz); (c as any).px0 = p.x; (c as any).pz0 = p.z; } else if ((c as any).px0 === undefined) { (c as any).px0 = p.x; (c as any).pz0 = p.z; } }
          if (d > 14) { c.x = gx; c.z = gz; } else if (d > 0.9 || ((c as any).an && d > 0.15)) { (c as any).an = true; const stp = Math.min(Math.max(5, d * 3) * dt, d); c.x += (dx / d) * stp; c.z += (dz / d) * stp; } else (c as any).an = false;
        } else if (c.k === "o") {
          const a = now * 0.0016 + c.j * 6.2832 / Math.max(1, orb.length), gx = p.x + Math.cos(a) * 1.9, gz = p.z + Math.sin(a) * 1.9, dx = gx - c.x, dz = gz - c.z, d = Math.hypot(dx, dz);
          if (d > 14) { c.x = gx; c.z = gz; } else if (d > 0.01) { const stp = Math.min(16 * dt, d); c.x += (dx / d) * stp; c.z += (dz / d) * stp; }
        }
        this.cloneClamp(c, ox0, oz0, p, now);
      }
      if (now >= (s.clAt || 0)) this.clonesSend(s, p, now);
    }
  }
  /* ---------- grupos ---------- */
  partyOf(s: Sess): Party | undefined { return s.partyId ? this.parties.get(s.partyId) : undefined; }
  private sendParty(pt: Party) {
    if (!pt.members.includes(pt.leader) && pt.members.length) pt.leader = pt.members[0];
    const members: any[] = pt.members.map((sid) => { const p = this.state.players.get(sid); return p ? { n: p.name, cls: p.cls, lv: p.level, dg: p.inst > 0 ? 1 : 0 } : null; }).filter(Boolean);
    for (const o of pt.off) members.push({ n: o.n, cls: o.cls, lv: o.lv, dg: 0, off: 1, left: Math.max(0, Math.ceil((o.since + PARTY_OFF_MS - Date.now()) / 1000)) });
    const leader = this.state.players.get(pt.leader)?.name || "";
    /* fotografia do grupo gravada em cada membro online: permite remontar o grupo depois que o servidor reinicia */
    const list = [...pt.members.map((sid) => { const x = this.sess.get(sid), p = this.state.players.get(sid); return x && p ? { cid: x.charId, n: p.name, cls: p.cls, lv: p.level } : null; }).filter(Boolean), ...pt.off.map((o) => ({ cid: o.cid, n: o.n, cls: o.cls, lv: o.lv }))];
    const lc = this.sess.get(pt.leader)?.charId || "";
    for (const sid of pt.members) { const x = this.sess.get(sid); if (!x) continue; x.c.pty = { key: pt.key, lc, list }; x.dirty = true; x.client.send("party", { leader, members }); }
  }
  private newPartyKey() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  /* jogador caiu/saiu do jogo: fica no grupo como offline (o grupo continua existindo mesmo que todos estejam offline, até vencer o prazo) */
  private partyOffline(sid: string) {
    const s = this.sess.get(sid); if (!s) return; const pt = this.partyOf(s); s.partyId = 0; if (!pt) return;
    pt.members = pt.members.filter((x) => x !== sid);
    if (pt.members.some((x) => this.sess.get(x)?.charId === s.charId)) { this.sendParty(pt); return; }   // entrou de novo por outra conexão
    const p = this.state.players.get(sid);
    pt.off = pt.off.filter((o) => o.cid !== s.charId);
    pt.off.push({ cid: s.charId, n: p?.name || s.c.name || "Jogador", cls: p?.cls || s.c.cls, lv: p?.level || s.c.level, since: Date.now() });
    for (const m of pt.members) this.sysTo(this.sess.get(m), `${p?.name || "Um membro"} ficou offline. Sai do grupo se não voltar em 3 minutos.`);
    this.sendParty(pt);
  }
  /* a cada 5 s: tira do grupo quem passou 3 minutos offline */
  private partyTick() {
    const now = Date.now();
    for (const [k, t] of this.deadParty) if (now - t > 30 * 60_000) this.deadParty.delete(k);
    for (const pt of [...this.parties.values()]) {
      const gone = pt.off.filter((o) => now - o.since >= PARTY_OFF_MS); if (!gone.length) continue;
      pt.off = pt.off.filter((o) => now - o.since < PARTY_OFF_MS);
      for (const g of gone) for (const m of pt.members) this.sysTo(this.sess.get(m), `${g.n} saiu do grupo (ficou offline por 3 minutos).`);
      if (pt.members.length + pt.off.length < 2 || !pt.members.length && !pt.off.length) {
        for (const m of pt.members) { const o = this.sess.get(m); if (o) { o.partyId = 0; delete o.c.pty; o.dirty = true; o.client.send("party", null); this.sysTo(o, "O grupo foi desfeito."); } }
        this.parties.delete(pt.id); this.deadParty.set(pt.key, now); continue;
      }
      if (pt.members.length) this.sendParty(pt);
    }
  }
  /* quem entra no jogo volta para o grupo em que estava (se voltou dentro de 3 minutos, ou se o servidor reiniciou nesse meio tempo) */
  private partyRejoin(s: Sess) {
    const pk = s.c.pty, sid = s.client.sessionId; if (!pk || !pk.key) return;
    const now = Date.now(), name = this.state.players.get(sid)?.name || s.c.name;
    let pt = [...this.parties.values()].find((x) => x.key === pk.key);
    if (pt) {
      const old = pt.members.find((x) => x !== sid && this.sess.get(x)?.charId === s.charId);   // a conexão antiga ainda não saiu: troca por esta
      if (old) { pt.members = pt.members.filter((x) => x !== old); const o = this.sess.get(old); if (o) o.partyId = 0; }
      else {
        const i = pt.off.findIndex((o) => o.cid === s.charId);
        if (i < 0 || pt.members.length >= 6) { delete s.c.pty; s.dirty = true; return; }
        pt.off.splice(i, 1);
      }
    } else {
      if (this.deadParty.has(pk.key) || now - (s.c.seen || 0) > PARTY_OFF_MS + 60_000 || !Array.isArray(pk.list)) { delete s.c.pty; s.dirty = true; return; }
      const off = pk.list.filter((o: any) => o && o.cid && o.cid !== s.charId).slice(0, 5).map((o: any) => ({ cid: String(o.cid), n: String(o.n || "?"), cls: String(o.cls || ""), lv: +o.lv || 1, since: now }));
      if (!off.length) { delete s.c.pty; s.dirty = true; return; }
      pt = { id: ++this.partySeq, key: pk.key, leader: sid, members: [], off }; this.parties.set(pt.id, pt);
    }
    pt.members.push(sid); s.partyId = pt.id;
    if (pk.lc === s.charId || !this.sess.has(pt.leader)) pt.leader = sid;
    for (const m of pt.members) if (m !== sid) this.sysTo(this.sess.get(m), `${name} voltou e continua no grupo.`);
    this.sendParty(pt);
  }
  private sysTo(s: Sess | undefined, text: string) { s?.client.send("chat", { kind: "sys", text }); }
  private partyLeave(sid: string, note?: string) {
    const s = this.sess.get(sid); if (!s) return; const pt = this.partyOf(s); s.partyId = 0; delete s.c.pty; s.dirty = true;
    s.client.send("party", null);
    if (!pt) return;
    pt.members = pt.members.filter((x) => x !== sid);
    const nm = this.state.players.get(sid)?.name || "Jogador";
    if (pt.members.length + pt.off.length < 2 || !pt.members.length) {
      for (const m of pt.members) { const o = this.sess.get(m); if (o) { o.partyId = 0; delete o.c.pty; o.dirty = true; o.client.send("party", null); this.sysTo(o, "O grupo foi desfeito."); } }
      this.parties.delete(pt.id); this.deadParty.set(pt.key, Date.now()); return;
    }
    if (pt.leader === sid) { pt.leader = pt.members[0]; }
    for (const m of pt.members) this.sysTo(this.sess.get(m), note || `${nm} saiu do grupo.`);
    this.sendParty(pt);
  }
  findByName(name: string) { for (const [sid, s] of this.sess) if (this.state.players.get(sid)?.name.toLowerCase() === String(name).toLowerCase()) return s; return undefined; }

  /* ---------- v4.21.0: ARENA DA SOBREVIVÊNCIA ---------- */
  private svSlots = new Set<number>();
  private svLeft(s: Sess) { const SV = R.SV; if (s.c.gm) return 99; const d = R.svDay(Date.now()), v = (s.c as any).svd; return Math.max(0, SV.perDay - (v && v.d === d ? v.n : 0)); }
  svFree(s: Sess) { const sv = (s as any).sv; if (!sv) return; this.svSlots.delete(sv.slot); delete (s as any).sv; }
  private svMsg(s: Sess, m: any) {
    const SV = R.SV, p = this.playerOf(s), c: any = s.c, t = Date.now(); if (!p) return;
    const send = (o: any) => s.client.send("sv", o);
    if (m.op === "rank") { rankOf("sv").then((rows) => { try { send({ st: "rank", rows }); } catch {} }).catch(() => {}); return; }
    if (m.op === "info") { send({ st: "info", left: this.svLeft(s), gm: !!c.gm, gmOnly: !!SV.gmOnly }); return; }
    if (m.op === "start") {
      if ((s as any).sv) return send({ st: "err", text: "Você já está na Arena da Sobrevivência." });
      if (SV.gmOnly && !c.gm) return send({ st: "err", text: "A Arena da Sobrevivência ainda está em teste." });
      if (p.dead || p.inst || p.x > 450 || (s.pv && s.pv.mode)) return send({ st: "err", text: "Saia do combate e de calabouços antes de entrar." });
      const npc = R.NPCS.find((n: any) => n.tabs && n.tabs.includes("sobrev") && cx(n.x) === cx(p.x) && Math.hypot(n.x - p.x, n.z - p.z) <= NPC_REACH);
      if (!npc) return send({ st: "err", text: "Fale com o Mestre da Guerra das Nações para entrar." });
      if (this.svLeft(s) <= 0) return send({ st: "err", text: "Você já usou as 2 entradas de hoje. Volte amanhã!" });
      let slot = -1; for (let i = 0; i < SV.slots; i++) if (!this.svSlots.has(i)) { slot = i; break; }
      if (slot < 0) return send({ st: "err", text: "Todas as arenas estão ocupadas. Tente de novo em alguns minutos." });
      this.svSlots.add(slot); const z = (slot - SV.slots / 2) * SV.gap, map = Math.floor(Math.random() * 5), seed = Math.floor(Math.random() * 1e9);
      (s as any).sv = { slot, z, at: t, home: { x: p.x, z: p.z }, map };
      if (!c.gm) { const d = R.svDay(t); if (!c.svd || c.svd.d !== d) c.svd = { d, n: 0 }; c.svd.n++; }
      p.x = SV.x; p.z = z; p.mt = ""; s.budget = 20; s.t = s.tpAt = t; this.touch(s);
      send({ st: "in", x: p.x, z: p.z, map, seed, left: this.svLeft(s) }); return;
    }
    if (m.op === "end") {
      const sv = (s as any).sv; if (!sv) return;
      const el = (t - sv.at) / 1000, sec = Math.max(0, Math.min(Number(m.t) || 0, el + 3)), min = Math.floor(sec / 60);
      const gold = min >= SV.minMin ? (SV.maxMin ? Math.min(min, SV.maxMin) : min) * SV.perMin : 0;   // v4.21.1: sem limite de tempo
      if (gold && !c.gm) c.gold += gold;
      { const b = c.svb || { s: 0, g: 0, tg: 0, n: 0 }; b.n = (b.n || 0) + 1; if (!c.gm) b.tg = (b.tg || 0) + gold; if (sec > (b.s || 0)) { b.s = Math.floor(sec); b.g = c.gm ? 0 : gold; b.at = t; } c.svb = b; s.dirty = true; }   // v4.21.1: recorde para o ranking do NPC
      const h = sv.home && sv.home.x <= 450 ? sv.home : TOWNS[0]; this.svFree(s);
      p.dead = false; p.x = h.x; p.z = h.z; s.budget = 20; s.t = s.tpAt = t; this.touch(s); this.sync(s);
      send({ st: "out", x: h.x, z: h.z, gold, min, sec: Math.floor(sec), left: this.svLeft(s) });
      if (gold) this.sysTo(s, `🏹 Arena da Sobrevivência: ${min} min — +${gold.toLocaleString("pt-BR")} 💰`);
      return;
    }
  }
  private playerOf(s: Sess) { return this.state.players.get(s.client.sessionId)!; }

  async save(s: Sess) {
    if (s.saving) return; s.saving = true; s.dirty = false; s.c.seen = Date.now();
    try {
      const p = this.state.players.get(s.client.sessionId);
      if (p) { const h = (s as any).tw && p.inst ? (s as any).tw.home : p.x > 4500 ? ((s as any).sv?.home || TOWNS[0]) : R.arenaIn(p.x) ? (s.pv?.home || TOWNS[0]) : p; s.c.pos = { x: Math.round(h.x * 100) / 100, z: Math.round(h.z * 100) / 100 }; }   // na Arena PK salva o lugar de onde veio
      await saveChar(s.acc.id, s.c); await saveStash(s.acc.id, s.stash);
      if (s.c.level >= REF_LEVEL && !(s as any).refOk) { (s as any).refOk = true; refLevel(s.acc.id, s.c.name, s.c.level).catch((e) => console.error("ref", e)); }   // v4.2.0: prêmio de indicação
    } catch (e) { s.dirty = true; console.error("save", e); } finally { s.saving = false; }
  }
  /** v3.6.8: abas temporárias venceram com o jogador online: recolhe os itens (o que não couber vai para o correio) */
  private async bagSweep() {
    const now = Date.now();
    for (const s of this.sess.values()) {
      if (!s.c.xbag || s.c.xbag > now || (s.c.inv.length <= R.INV_SIZE && s.stash.length <= R.STASH_SIZE)) continue;
      try { await bagApply(s.acc.id, s.c.xbag, s.c.inv, s.stash, s.c.name); await this.save(s); this.touch(s); this.sync(s); mailNotify(this, s.acc.id);
        s.client.send("res", { ok: true, out: [{ toast: "⏳ As abas temporárias venceram" }, { log: '<span style="color:#ffcc66">⏳ As abas temporárias da mochila e do baú venceram. Os itens foram para os espaços normais; o que não coube está no 📬 Correio.</span>' }] });
      } catch (e) { console.error("bagSweep", e); }
    }
  }
  async saveAll() { await Promise.all([...this.sess.values()].map((s) => this.save(s))); }

  /* ---------- combate ---------- */
  private hit(s: Sess, sim: Sim, mult: number, o: any = {}) {
    if ((sim as any).virt) return;                                          // ponto no chão (habilidade lançada sem alvo no PvP)
    const TV = !o.basic && !o.clone && (!!s.c.tk && R.tvOn(s.c));             // v4.95.0: árvore de habilidades
    if ((sim as any).pv) { const d: any = this.pvp.hit(s, sim as any, TV ? mult * this.tvMult(s, sim, o) : mult, o); if (TV && d > 0) this.tvHit(s, sim, d, o); if (d > 0 && o.dv) { const mx = this.stats(s).maxHp, v = Math.min(d * (o.drain || 0), mx * o.dv); this.pvp.heal(s, Math.round(v)); s.client.send("tkb", { k: "cu", v: v / mx, i: o.ski || 0 }); } return; }      // alvo é um jogador (duelo / Arena PK)
    if (s.pv && s.pv.mode === "duel") return;                               // em duelo: monstros ficam de fora (nem batem, nem apanham)
    if (!sim.m.alive) return;
    const sid = s.client.sessionId, p = this.state.players.get(sid);
    if (!p || p.dead) return;
    if (sim.inst && this.dg.dormant(sim)) return;               // sala ainda trancada
    if ((sim as any).buried || Date.now() < ((sim as any).riseUntil || 0)) return;   // v3.4: enterrado / saindo da terra
    if ((sim.T as any).nw && !this.nw.canHit(s, sim)) return;   /* v4.11.0: guardião/cristal/porta da Guerra das Nações */
    if (sim.immune) {                                           // escudo do chefe: avisa (no máximo 1x a cada 2 s) e ignora o golpe
      const t = Date.now(); if (t - ((s as any).immAt || 0) > 2000) { (s as any).immAt = t; this.res(s, [{ toast: "🛡️ O chefe está protegido! Destrua os guardiões do escudo." }], false); }
      return;
    }
    if (TV) mult *= this.tvMult(s, sim, o);
    if (s.c.cls === "clerigo" && R.mortoVivo(sim.m.type || "")) mult *= 1.25;   // v5.1.0: a luz fere mais os mortos-vivos
    const urso = s.c.cls === "druida" && s.fk === "urso" && Date.now() < (s.fkU || 0) && (!o.basic || o.clone) ? this.buffPuro(s, "dmg") : 0;   // v5.1.0: a força do Urso vale só para as patadas dele (antes os lobos também batiam 9x)
    const buffs = { dmg: this.buff(s, "dmg") - urso + this.buff(s, "tkd"), defdmg: this.buff(s, "defdmg"), crit: this.buff(s, "crit") + (TV ? (o.cr || 0) / 100 : 0), combo: this.buff(s, "combo"), flat: this.buff(s, "flat") };
    const r = R.hitDamage(this.stats(s), { mult, basic: o.basic, defMult: o.defMult, exec: o.exec, forceCrit: o.forceCrit, marked: Date.now() < sim.markUntil, buffs }, { def: sim.def * (1 - (o.pierce || 0)) * (1 - 0.02 * this.tvDoses(sim)) * (Date.now() < ((sim as any).ddUntil || 0) ? 1 - ((sim as any).ddV || 0) : 1), hp: sim.m.hp, maxHp: sim.m.maxHp });
    const hp0 = sim.m.hp; (sim as any).lastSid = sid;
    (sim as any).lhSk = !o.basic || !!o.clone;                  // v1.69: o último golpe foi de habilidade (ou de clone)? vale para a sorte do Pierrot em chefes e baús
    if ((sim.T as any).iv) { r.dmg = r.crit ? 2 : 1; if (sim.m.alive) this.ev.hit(s, Math.min(r.dmg, hp0)); }   // v4.71.0: invasão: cada golpe vale 1 (crítico 2)
    const died = this.sim.damage(sid, sim, r.dmg, o.slow || 0);
    if ((sim.T as any).nw) this.nw.onDmg(s, sim, Math.min(r.dmg, hp0));
    this.broadcast("dmg", o.drain ? { id: sim.m.id, d: r.dmg, c: r.crit ? 1 : 0, by: sid, v: Math.round(Math.min(r.dmg, hp0) * o.drain), vc: o.dv } : { id: sim.m.id, d: r.dmg, c: r.crit ? 1 : 0, by: sid });   // v = vida sugada (Necromante e Druida)
    this.hitXp(s, sim, Math.min(r.dmg, hp0), o);                // XP a cada golpe (não só ao matar)
    if (!o.basic && !o.clone && !sim.T.chest && !(sim.T as any).nw) this.techXp(s);   // v2.5.2: XP técnica (só golpes de habilidade; vale no fantoche)
    { const a: any = s; if (r.crit && a.tkCrt && !o.sem) { const n = Date.now(); if (n < a.tkCrt.u && n - a.tkCrt.t > 700) { a.tkCrt.t = n; a.tkCrt.f(sim); } } if (died && a.tkMat && Date.now() < a.tkMat.u && !sim.T.chest) a.tkMat.f(sim.m.x, sim.m.z); }   // v5.0.0
    if (died) { if (TV) { const fx = o.fx; if (fx && !o.sem && (fx.q || fx.l || fx.sg)) { const t = (sim as any).tvs || this.tvSt(sim); t.q.d = Math.max(Date.now() < t.q.u ? t.q.d : 0, Math.min(r.dmg, hp0) * 0.012 * (fx.q || fx.l || fx.sg)); t.q.u = Date.now() + 1000; t.q.k = fx.q ? "q" : fx.l ? "l" : "s"; t.al = fx.al; } this.tvMorte(s, sim, r.dmg);
        const K = o.K; if (K && !o.sem && !sim.T.chest) { const x = sim.m.x, z = sim.m.z;
          if (K.km) { const q = (s as any).tkKn || 0; (s as any).tkKn = q + K.km; if (q < 3) this.tkCd(s, o.ski, Math.min(K.km, 3 - q) * 1000); }
          if (K.mt) { const d = Math.max(1, Math.round(Math.min(r.dmg, hp0 * 2) * K.mt / 100)); this.tkFx(s, { k: "mt", x, z, el: R.tkFx(s.c.cls, o.ski) }); this.later(150, () => { for (const q of this.tvPerto(s, x, z, 3, sim).slice(0, 8)) this.dot(s, q, d, 0, "x"); }); } }
      }   // o golpe que mata também incendeia: Alastrar em cadeia
      this.onKill(sim); return; }
    if (o.stun || o.root || o.lift || o.pull) this.sim.cc(sim, o, p.x, p.z);
    if (TV) this.tvHit(s, sim, (sim.T as any).iv ? 1 : r.dmg, o);
  }
  /* ---------- v4.95.0: ÁRVORE DE HABILIDADES (regras em rules.js: TVT) ----------
     O estado dos efeitos fica no alvo (monstro ou sessão do jogador): q = queimação, v = veneno, g = golpes de gelo, fz = congelado até. */
  private tvSt(sim: any): any {
    const K = sim.pv || sim, b = sim.pv ? 0 : sim.deadAt || 0; if (!K.tvs || K.tvs.b !== b) K.tvs = { b, q: { u: 0, d: 0 }, v: { n: 0, u: 0, d: 0 }, g: { n: 0, u: 0 }, fz: 0, cd: 0, xc: 0, on: 0, mq: 0 }; return K.tvs;
  }
  private tvDoses(sim: any): number { const t = sim.tvs; return t && t.b === (sim.deadAt || 0) && Date.now() < t.v.u ? t.v.n : 0; }
  private tvFx(s: Sess, sim: any, m: any) { const p = this.playerOf(s); if (!p) return; this.nearSend(p, "tvf", { by: s.client.sessionId, ...(sim ? sim.pv ? { pid: sim.sid || sim.pv.client.sessionId } : { id: sim.m.id } : {}), ...m }); }
  /** inimigos vivos perto de um ponto, do mais próximo ao mais distante */
  private tvPerto(s: Sess, x: number, z: number, r: number, fora?: any): any[] {
    const inst = this.playerOf(s)?.inst || 0, L: { q: any; d: number }[] = [];
    if (!(s.pv && s.pv.mode === "duel")) for (const q of this.sim.list) { if (q === fora || !q.m.alive || q.inst !== inst || cx(q.m.x) !== cx(x) || q.T.chest || (q as any).buried || (q.inst && this.dg.dormant(q))) continue; const d = Math.hypot(q.m.x - x, q.m.z - z); if (d <= r + bodyR(q.bs)) L.push({ q, d }); }
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s) as any[]) { if (fora && fora.pv === q.pv) continue; const d = Math.hypot(q.m.x - x, q.m.z - z); if (d <= r + 0.5) L.push({ q, d }); }
    return L.sort((a, b) => a.d - b.d).map((e) => e.q);
  }
  /** bônus de dano que dependem do estado do alvo */
  private tvMult(s: Sess, sim: any, o: any): number {
    const n = Date.now(), t = this.tvSt(sim); let m = 1;
    const K = o.K; if (K) {                                                      // v4.98.0: bônus que dependem da situação
      const p: any = this.playerOf(s), q: any = sim, dd = p ? Math.hypot(sim.m.x - p.x, sim.m.z - p.z) - bodyR(sim.bs || 1) : 0, vida = sim.pv ? 1 : sim.m.hp / Math.max(1, sim.m.maxHp);
      if (K.ex && !sim.pv && vida < 0.4) m += K.ex / 100; if (K.pv && !sim.pv && vida > 0.8) m += K.pv / 100;
      if (K.lg && dd > 6) m += K.lg / 100; if (K.pt && dd <= 3) m += K.pt / 100; if (K.cf && (sim.boss || sim.T?.boss || sim.T?.wb)) m += K.cf / 100;
      if (K.af && (n < t.q.u || n < t.v.u || n < t.fz || n < (q.slowUntil || 0) || n < (q.stunUntil || 0) || n < (q.rootUntil || 0))) m += K.af / 100;
      if (K.so && this.tvPerto(s, sim.m.x, sim.m.z, 4, sim).length === 0) m += K.so / 100;
      if (K.pd && p && p.mhp > 0 && p.hp < p.mhp * 0.5) m += K.pd / 100;
      if (K.ds && Math.random() * 100 < K.ds) { m *= 2; this.tvFx(s, sim, { k: "ds" }); }
    }
    if (n < t.fz && !o.sem && o.fx?.z) { m *= sim.pv ? 1.2 : 1.5; t.fz = 0; this.tvFx(s, sim, { k: "rg" }); }      // combinação: raio em alvo congelado
    return m;
  }
  /** efeitos que o golpe deixa (sempre os do elemento da habilidade): dano = o que o golpe acabou de tirar */
  private tvHit(s: Sess, sim: any, dano: number, o: any) {
    const fx = o.fx; if (!fx || !sim.m.alive || o.sem) return;                          // sem = golpe secundário (chão ativo, corrente…): não deixa efeitos
    const now = Date.now(), t = this.tvSt(sim), pv = !!sim.pv, k = pv ? 0.5 : 1, b = fx.q || fx.l || fx.sg || 0; t.last = dano; if (fx.al) t.al = fx.al;
    if (b) { const d = dano * 0.012 * b * k; t.q.d = now < t.q.u ? Math.max(t.q.d, d) : d; t.q.u = now + 4100; t.q.k = fx.q ? "q" : fx.l ? "l" : "s"; if (now - t.mq > 900) { t.mq = now; this.tvFx(s, sim, { k: t.q.k, ms: 4000 }); } }
    /* combinação entre jogadores: fogo em quem tem 3+ doses de veneno → explosão tóxica */
    if (fx.q && now < t.v.u && t.v.n >= 3 && now > t.xc) {
      t.xc = now + 3000; t.v.n = 0; t.v.u = 0; const x = sim.m.x, z = sim.m.z, d = Math.max(1, Math.round(dano * 0.4 * k)); this.tvFx(s, sim, { k: "x", x, z });
      this.later(120, () => { for (const q of this.tvPerto(s, x, z, 3)) this.dot(s, q, d, 0, "v"); });
    }
    if (fx.v) { const d = dano * 0.004 * fx.v * k; t.v.d = now < t.v.u ? Math.max(t.v.d, d) : d; t.v.n = now < t.v.u ? Math.min(5, t.v.n + 1) : 1; t.v.u = now + 6100; if (now - (t.mv || 0) > 400) { t.mv = now; this.tvFx(s, sim, { k: "v", n: t.v.n, ms: 6000 }); } }
    if (fx.gl) {
      if (pv) (this.pvp as any).cc(sim.pv, { slow: 1200 }); else sim.slowUntil = Math.max(sim.slowUntil || 0, now + 2500);
      if (now > t.cd) { t.g.n = now < t.g.u ? t.g.n + 1 : 1; t.g.u = now + 6000; if (t.g.n >= 3) { t.g.n = 0; this.tvGela(s, sim, 800 + 200 * fx.gl); } }
    }
    if (fx.z && now > ((s as any).tvZ || 0)) {                                    // habilidade em área: o raio salta só do primeiro alvo atingido
      (s as any).tvZ = now + 250; const L = this.tvPerto(s, sim.m.x, sim.m.z, 5, sim).slice(0, 2), d = Math.max(1, Math.round(dano * 0.05 * fx.z * k));
      if (L.length) { this.tvFx(s, sim, { k: "r", to: L.map((q) => (q.pv ? "p" + q.pv.client.sessionId : q.m.id)) }); L.forEach((q, j) => this.later(90 + j * 70, () => { if (q.m.alive) { this.dot(s, q, d, 0, "r"); if (!q.m.alive) this.tvMorte(s, q, d); } })); }
    }
    if ((now < t.q.u || now < t.v.u) && !t.on) { t.on = 1; this.later(1000, () => this.tvTick(s, sim, t)); }
  }
  private tvGela(s: Sess, sim: any, ms: number) {
    const now = Date.now(), t = this.tvSt(sim), p = this.playerOf(s); if (!p || !sim.m.alive) return;
    const real = sim.pv ? Math.min(ms, 600) : sim.boss ? ms * 0.35 : ms; t.fz = now + real; t.cd = now + real + 6000;
    if (sim.pv) (this.pvp as any).cc(sim.pv, { stun: real }); else this.sim.cc(sim, { stun: ms }, p.x, p.z);
    this.tvFx(s, sim, { k: "g", ms: Math.round(real) });
  }
  /** queimação e veneno: um tique por segundo enquanto durarem */
  private tvTick(s: Sess, sim: any, t: any) {
    const K = sim.pv || sim, now = Date.now(); t.on = 0;
    if (K.tvs !== t || !sim.m.alive || !this.sess.has(s.client.sessionId)) return;
    const p = this.playerOf(s); if (!p || p.inst !== sim.inst && !sim.pv) return;
    if (now < t.q.u) this.dot(s, sim, Math.max(1, Math.round(t.q.d)), 0, t.q.k || "q");
    if (sim.m.alive && now < t.v.u) this.dot(s, sim, Math.max(1, Math.round(t.v.d * t.v.n)), 0, "v");
    if (!sim.m.alive) { this.tvMorte(s, sim, t.last || t.q.d, t); return; }
    if (now < t.q.u - 200 || now < t.v.u - 200) { t.on = 1; this.later(1000, () => this.tvTick(s, sim, t)); }
  }
  /** o alvo morreu com um efeito nele: Contágio passa a queimação, o sangramento ou o veneno adiante */
  private tvMorte(s: Sess, sim: any, dano: number, t0?: any) {
    if (sim.pv) return; const t = t0 || sim.tvs, now = Date.now(); if (!t || t.dead) return; t.dead = 1; sim.tvs = null; if (!t.al) return;
    const x = sim.m.x, z = sim.m.z, q0 = now < t.q.u, v0 = now < t.v.u; if (!q0 && !v0) return;
    const L = this.tvPerto(s, x, z, 4.5, sim).filter((q) => !q.pv).slice(0, 2); if (L.length) this.tvFx(s, null, { k: "a", x, z, e: q0 ? t.q.k : "v", to: L.map((q) => q.m.id) });
    for (const q of L) this.later(260, () => { if (!q.m.alive) return; const u = this.tvSt(q), n = Date.now(); u.last = dano; u.al = t.al;
      if (q0) { u.q.d = n < u.q.u ? Math.max(u.q.d, t.q.d) : t.q.d; u.q.u = n + 4100; u.q.k = t.q.k; this.tvFx(s, q, { k: t.q.k, ms: 4000 }); }
      if (v0) { u.v.d = n < u.v.u ? Math.max(u.v.d, t.v.d) : t.v.d; u.v.n = Math.max(n < u.v.u ? u.v.n : 0, Math.min(3, t.v.n)); u.v.u = n + 6100; this.tvFx(s, q, { k: "v", n: u.v.n, ms: 6000 }); }
      if (!u.on) { u.on = 1; this.later(1000, () => this.tvTick(s, q, u)); } });
  }
  /** Bola de Fogo transformada: 3 formas */
  private tvBola(s: Sess, tgt: any, mult: number, so: any, sk: any, f: string) {
    const p = this.playerOf(s); if (!p) return; const x0 = p.x, z0 = p.z, inst = p.inst || 0, K: any = R.tkOps(s.c, 0) || {}, tx = tgt.m.x, tz = tgt.m.z, d = Math.hypot(tx - x0, tz - z0) || 0.01, W0 = 240;
    const ok = () => { const q = this.playerOf(s); return !!q && !q.dead && (q.inst || 0) === inst; };
    const pos = () => (tgt.m.alive && !tgt.virt && Math.hypot(tgt.m.x - tx, tgt.m.z - tz) < 8 ? tgt.m : { x: tx, z: tz });
    if (f === "f_leque") {
      const ux = (tx - x0) / d, uz = (tz - z0) / d, n = 3 + (K.fl || 0), k = (1.08 + 0.08 * (K.fl || 0)) / n;
      const L = this.tvPerto(s, x0, z0, sk.range + 1, tgt).filter((q) => { const a = q.m.x - x0, b = q.m.z - z0, l = Math.hypot(a, b) || 1; return (a * ux + b * uz) / l > 0.35; }).slice(0, 2 + (K.fl || 0));
      const T = [tgt]; for (let j = 0; j < 2 + (K.fl || 0); j++) T.push(L[j] || tgt);
      T.forEach((q, j) => this.later(W0 + j * 70 + Math.hypot(q.m.x - x0, q.m.z - z0) / 20 * 1000, () => ok() && this.hit(s, q, mult * k, so)));
    } else if (f === "f_gig") this.later(W0 + d / 11 * 1000, () => { if (!ok()) return; const q = pos(); this.hitArea(s, q.x, q.z, 3 * (1 + (K.fr || 0) / 100), mult * 0.95, so); });
    else if (f === "f_fura") {
      const ux = (tx - x0) / d, uz = (tz - z0) / d, seen = new Set<Sim>(); let L = 1; while (L < sk.range + 2.5 && this.livre(inst, x0, z0, x0 + ux * (L + 0.5), z0 + uz * (L + 0.5))) L += 0.5; L = Math.max(L, Math.min(d, sk.range + 2.5));
      for (let q = 0; q <= L; q += 1) this.later(W0 + q / 22 * 1000, () => ok() && this.hitNear(s, x0 + ux * q, z0 + uz * q, 1, mult * (seen.size ? 0.4 : 1), so, seen));
    }
  }
  /** v5.9.3: Dreno de Vida: feixes contínuos do alvo até o Necromante. 1 feixe; a árvore (fe) dá mais, cada um em outro inimigo. Alvo morto ou longe: o feixe procura outro */
  private feixes(s: Sess, i: number, sk: any, mult: number, so: any, tgt: any, K: any) {
    const p = this.playerOf(s); if (!p || tgt.virt) return; const inst = p.inst || 0, N = 1 + Math.min(6, (K && K.fe) || 0), H = sk.hits || 5, gap = sk.gap || 320, alc = sk.range + 2.5, B: any[] = [tgt];
    const serve = (q: any, me: any) => !!q && q.m.alive && !q.T?.chest && !q.T?.node && Math.hypot(q.m.x - me.x, q.m.z - me.z) <= alc + bodyR(q.bs || 1);
    for (let h = 0; h < H; h++) this.later(260 + h * gap, () => {
      const me = this.playerOf(s); if (!me || me.dead || (me.inst || 0) !== inst) return; const novo: any[] = [];
      for (let j = 0; j < N; j++) { if (h && j < B.length && serve(B[j], me)) continue; if (!h && !j && serve(tgt, me)) { novo.push([0, tgt]); continue; }
        const q = this.tvPerto(s, me.x, me.z, sk.range).filter((w: any) => serve(w, me) && !B.includes(w) && (w.pv || this.livre(inst, me.x, me.z, w.m.x, w.m.z))).sort((a: any, b: any) => Math.hypot(a.m.x - me.x, a.m.z - me.z) - Math.hypot(b.m.x - me.x, b.m.z - me.z))[0]; B[j] = q || null; if (q) novo.push([j, q]); }
      if (novo.length) this.tkFx(s, { k: "dre", ms: (H - h) * gap + 120, n: N, L: novo.map(([j, q]) => [j, q.pv ? "p" + q.pv.client.sessionId : q.m.id]) });
      B.slice(0, N).forEach((q, j) => { if (q) this.hit(s, q, mult * (j ? 0.6 : 1), { ...so, dv: j ? 0.024 : 0.04 }); });
    });
  }
  /** v4.96.0: caminho da magia (R.TK). T0 = ms até o impacto; tudo aqui é EXTRA: o golpe normal da magia continua em cast(). */
  private tkFx(s: Sess, m: any) { const p = this.playerOf(s); if (p) this.nearSend(p, "tkf", { by: s.client.sessionId, ...m }); }
  private tkCd(s: Sess, i: number, ms: number) { s.cd[i] = Math.max(Date.now(), (s.cd[i] || 0) - ms); s.client.send("tkcd", { i, ms: Math.round(ms) }); }
  /** dano da 1ª habilidade da classe: base das explosões e auras dos buffs */
  private tkBase(s: Sess): [number, number] { const k: any = R.skStat(s.c.cls, 0, Math.max(1, s.c.sk[0] || 1)), n = k.type === "stab3" ? 3 : 1; return [(k.mult || 1) * n, k.defMult || 0]; }
  private tkExtra(s: Sess, i: number, sk: any, K: any, mult: number, so: any, tgt: any, f: string, ux: number, uz: number, hc: any, roda: (m: number, o: any) => void, fx: any) {
    const p = this.playerOf(s); if (!p) return; const inst = p.inst || 0, el = K.md ? (R as any).mdSk(K.md).fx : R.tkFx(s.c.cls, i), x0 = p.x, z0 = p.z, ty = sk.type;
    const sem = () => ({ ...so, sem: 1, stun: 0, root: 0, lift: 0, pull: 0 });
    const ok = () => { const q = this.playerOf(s); return !!q && !q.dead && (q.inst || 0) === inst; };
    if (K.rz) for (let j = 0; j < R.CLASSES[s.c.cls].skills.length; j++) if (j !== i && (s.cd[j] || 0) > Date.now()) this.tkCd(s, j, K.rz * 1000);
    if (K.fd) { this.addBuff(s, "tkd", K.fd / 100, 5); s.client.send("tkb", { k: "tkd", v: K.fd / 100, d: 5, i }); }
    if (K.sh) { this.addBuff(s, "twshd2", K.sh / 100, 4); s.client.send("tkb", { k: "twshd2", v: K.sh / 100, d: 4, i }); }
    if (K.pr) { (s as any).tkPr = { v: K.pr / 100, u: Date.now() + 5000, i }; s.client.send("tkb", { k: "pr", v: K.pr / 100, d: 5, i }); }
    if (K.vc) { const v = K.vc / 100; if (!this.buff(s, "haste")) { this.addBuff(s, "haste", v, 3); s.client.send("tkb", { k: "haste", v, d: 3, i }); } }
    if (K.cu) { this.pvp.heal(s, Math.round(this.stats(s).maxHp * K.cu / 100)); s.client.send("tkb", { k: "cu", v: K.cu / 100, i }); }
    if (K.mn) s.client.send("tkb", { k: "mn", v: K.mn / 100, i });
    if (K.gp) { const h = Math.round(this.stats(s).maxHp * K.gp / 100); this.partyBuff(s, { radius: 17, heal: h }, i); s.client.send("tkb", { k: "cu", v: K.gp / 100, i }); this.tkFx(s, { k: "gp", x: x0, z: z0 }); }
    if (K.no || K.au || K.nf) {
      const [bm, bd] = this.tkBase(s), a = (k: number, st = 0) => ({ el, sem: 1, stun: st, defMult: bd || undefined });
      if (K.no) this.later(180, () => { if (!ok()) return; const q = this.playerOf(s)!, k = K.no / 100; this.tkFx(s, { k: "no", x: q.x, z: q.z, r: 4.2, el }); this.hitArea(s, q.x, q.z, 4.2, bm * k, a(k, K.st ? K.st * 1000 : 0)); });
      if (K.nf) this.later(Math.min(20, sk.dur || sk.hotDur || 4) * 1000, () => { if (!ok()) return; const q = this.playerOf(s)!, k = K.nf / 100; this.tkFx(s, { k: "no", x: q.x, z: q.z, r: 4.6, el }); this.hitArea(s, q.x, q.z, 4.6, bm * k, a(k)); });
      if (K.au) { const n = Math.min(75, Math.round(sk.dur || 10)), k = K.au / 100, tk = ((s as any).tkAu = ((s as any).tkAu || 0) + 1); this.tkFx(s, { k: "au", ms: n * 1000, el }); for (let j = 1; j <= n; j++) this.later(j * 1000, () => { if (!ok() || (s as any).tkAu !== tk) return; const q = this.playerOf(s)!; this.hitArea(s, q.x, q.z, 3.5, bm * k, a(k)); }); }
    }
    const nc = !sk.mult || !mult, sg = K.as || (nc ? K.ab : 0);      // v5.0.0: assinatura do poder final (tksig.ts)
    if (sg && (nc || sg >= 40)) { const [bm, bd] = this.tkBase(s); tkSig(this, { sv: !!K.sv, n: sg, s, M: bm * (K.asK || 1), el, inst, T0: 200, R: 3.2, ux, uz, dur: sk.dur || sk.hotDur || 0, base: true, tgt, ok, cen: () => { const q = tgt && !tgt.virt && tgt.m.alive ? tgt.m : this.playerOf(s)!; return { x: q.x, z: q.z }; }, o: () => ({ el, sem: 1, defMult: bd || undefined, sr: so.sr, K: { mt: 0 } }) }); }
    if (!sk.mult && K.px) this.tkPuxa(s, x0, z0, 6, K.px, inst, el);
    if (!sk.mult || !mult) return;
    /* centro, raio, hora do impacto e dano total do golpe, por tipo de habilidade */
    const d = tgt ? Math.hypot(tgt.m.x - x0, tgt.m.z - z0) : 0; if (tgt && d > 0.1) { ux = (tgt.m.x - x0) / d; uz = (tgt.m.z - z0) / d; }
    const vo = tgt ? d / 24 * 1000 : 0, H = sk.hits || 1, self = ty === "aoeSelf" || ty === "aoeMulti" || ty === "roll", dir = { stab3: 1.8, xslash: 1.8, wave: (sk.range || 8) * 0.55, shieldBeam: (sk.range || 8) * 0.4, shieldThrow: sk.range || 8, daggerFan: (sk.range || 8) * 0.8, foilThrow: (sk.range || 8) * 0.7 } as any;
    const C = hc ? { x: hc.x, z: hc.z } : tgt ? { x: tgt.m.x, z: tgt.m.z } : { x: x0 + ux * (dir[ty] || 0), z: z0 + uz * (dir[ty] || 0) };
    const T0 = i === 0 && f ? (f === "f_gig" ? 240 + d / 11 * 1000 : 240 + d / 20 * 1000) : ({ stab3: 480, aoeSelf: sk.delay || 200, thunder: 700, arcRay: 350, wave: sk.delay || 250, aoeMulti: 150 + (H - 1) * (sk.gap || 200), aoeTarget: sk.balls ? 600 + (sk.balls - 1) * (sk.gap || 400) : 650, dash: 150, chainPull: 720, xslash: 150, daggerFan: (sk.range || 8) / 24 * 1000, hexStar: 1450, bomb: 450 + (sk.fuse || 3) * 1000,
      roll: 1500, shieldThrow: 300 + (sk.range || 8) / (sk.fspd || 16) * 1000, shieldBeam: 900, nuke: (sk.delay || 500) + (H - 1) * (sk.gap || 300), multi: (H - 1) * 120 + vo, foilThrow: 420 } as any)[ty] ?? Math.max(150, vo);
    const N = ({ stab3: 3, multi: H, nuke: H, aoeMulti: H, roll: 4, shieldBeam: 6, shieldThrow: 3, daggerFan: 1.5 } as any)[ty] || 1, M = mult * N, Rr = Math.max(2.4, f === "f_gig" ? 3 * (1 + (K.fr || 0) / 100) : sk.radius || (sk.starR || 0) * 0.62 || (ty === "wave" ? 3 : 2.6));
    const area = (x: number, z: number, r: number, k: number, e = 0) => this.hitArea(s, x, z, r, M * k, e ? so : sem());
    const cen = () => { if (self) { const q = this.playerOf(s)!; return { x: q.x, z: q.z }; } return C; };
    if (sg && sg < 40) tkSig(this, { sv: !!K.sv, n: sg, s, M: M * (K.asK || 1), el, inst, T0, R: Rr, ux, uz, dur: 0, base: false, tgt, ok, cen, o: sem });
    if (K.px) this.later(Math.max(0, T0 - 380), () => { if (!ok()) return; const c = cen(); this.tkFx(s, { k: "px", ...c, r: Rr + 2, el }); const L = this.tvPerto(s, c.x, c.z, Rr + 1 + K.px).filter((q) => !q.pv && !q.boss && !q.T.dummy && !q.T.node && !q.T.gate);
      const st = L.map((q) => ({ x: q.m.x, z: q.m.z })); for (let n = 1; n <= 5; n++) this.later(n * 60, () => L.forEach((q, j) => { if (!q.m.alive) return; const a = j * 2.4, u = n / 5, nx = st[j].x + (c.x + Math.cos(a) * 0.9 - st[j].x) * u, nz = st[j].z + (c.z + Math.sin(a) * 0.9 - st[j].z) * u; if (this.livre(inst, q.m.x, q.m.z, nx, nz)) { q.m.x = nx; q.m.z = nz; } })); });
    if (K.mk || K.rc) this.later(T0 + 60, () => { if (!ok()) return; const c = cen(), L = this.tvPerto(s, c.x, c.z, Rr); if (K.mk) { for (const q of L) q.markUntil = Math.max(q.markUntil || 0, Date.now() + K.mk * 1000); this.tkFx(s, { k: "mk", ids: L.filter((q) => !q.pv).slice(0, 12).map((q) => q.m.id), ms: K.mk * 1000 }); } if (K.rc && L.length) this.tkCd(s, i, Math.min(1.5, L.length * K.rc) * 1000); });
    if (K.eco) this.later(T0 + 700, () => { if (!ok()) return; const k = K.eco / 100, e = { ...so, sem: 1 };
      if (f) { if (tgt) { this.tkFx(s, { k: "bo", f, ...C, id: tgt.pv ? 0 : tgt.m.id }); this.tvBola(s, tgt, mult * k, e, sk, f); } return; }
      const q = this.playerOf(s)!; if (["stab3", "aoeSelf", "wave", "aoeMulti", "single", "multi", "aoeTarget", "nuke", "xslash", "shieldThrow", "shieldBeam"].includes(ty) && (!tgt || tgt.m.alive) && (!sk.pull)) { this.tkFx(s, { ...fx, k: "ec", i, x: q.x, z: q.z, tid: tgt && !tgt.pv ? tgt.m.id : 0, dx: ux, dz: uz }); roda(mult * k, e); return; }
      const c = cen(); this.tkFx(s, { k: "ec", i, x: c.x, z: c.z, cx: c.x, cz: c.z, r: Rr, el, dx: ux, dz: uz }); this.later(220, () => ok() && area(c.x, c.z, Rr, k)); });
    if (K.on) this.later(T0 + 420, () => { if (!ok()) return; const c = cen(); this.tkFx(s, { k: "on", ...c, r: Rr * 1.5, el }); area(c.x, c.z, Rr * 1.5, K.on / 100); });
    if (K.em) this.later(T0 + 90, () => { if (!ok()) return; const o = this.playerOf(s)!, c = cen(), L = this.tvPerto(s, c.x, c.z, Rr).filter((q) => !q.pv && !q.boss && !q.T.dummy && !q.T.node && !q.T.gate && !q.T.nw); if (!L.length) return; this.tkFx(s, { k: "em", ...c, r: Rr, el });
      const V = L.map((q) => { const dx = q.m.x - o.x, dz = q.m.z - o.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l * K.em / 4, z: dz / l * K.em / 4 }; }); for (let n = 0; n < 4; n++) this.later(n * 45, () => L.forEach((q, j) => { if (!q.m.alive) return; const nx = q.m.x + V[j].x, nz = q.m.z + V[j].z; if (this.livre(inst, q.m.x, q.m.z, nx, nz)) { q.m.x = nx; q.m.z = nz; } })); });
    if (K.ad) this.later(T0 + 60, () => { if (!ok()) return; const c = cen(); for (const q of this.tvPerto(s, c.x, c.z, Rr)) { if (q.pv || q.T.nw) continue; const v = K.ad / 100, n = Date.now(); if (n >= (q.ddUntil || 0) || (q.ddV || 0) <= v) { q.ddV = v; q.ddUntil = n + 5000; } } });
    if (K.bm) this.later(T0 + 100, () => { if (!ok()) return; const c = tgt && tgt.m.alive && !self ? { x: tgt.m.x, z: tgt.m.z } : { ...cen() }; this.tkFx(s, { k: "bm", ...c, id: tgt && !tgt.pv && !self ? tgt.m.id : 0, el, ms: 2500 }); this.later(2500, () => { if (!ok()) return; const q = tgt && tgt.m.alive && !self ? tgt.m : c; area(q.x, q.z, Math.min(Rr, 3), K.bm / 100); }); });
    if (K.cz) for (let n = 0; n < 4; n++) this.later(T0 + 80 + n * 70, () => { if (!ok()) return; const c = cen(), g = Math.min(Rr * 0.55, 1.7), a = n * Math.PI / 2 + Math.PI / 4, q = { x: c.x + Math.cos(a) * g, z: c.z + Math.sin(a) * g }; this.tkFx(s, { k: "ch", ...q, el }); this.later(380, () => ok() && area(q.x, q.z, 2, K.cz / 100)); });
    if (K.vt) this.later(T0 + 260, () => { if (!ok()) return; const o = this.playerOf(s)!, c = { x: C.x, z: C.z }; if (self) { c.x = o.x + ux * 7; c.z = o.z + uz * 7; } const dx = o.x - c.x, dz = o.z - c.z, L = Math.hypot(dx, dz) || 1, seen = new Set<Sim>(); this.tkFx(s, { k: "ro", ...c, x2: o.x, z2: o.z, el }); for (let q = 0; q <= L; q += 0.8) this.later(q / 9 * 1000, () => ok() && this.hitNear(s, c.x + dx / L * q, c.z + dz / L * q, 1.7, M * K.vt / 100, sem(), seen)); });
    if (K.lr) { const c = { x: C.x, z: C.z }; this.later(T0 + 60, () => ok() && this.tkFx(s, { k: "lr", ...c, ms: 3000 })); for (let n = 1; n <= 6; n++) this.later(T0 + n * 500, () => ok() && area(c.x, c.z, 3.2, K.lr / 100)); }   // v6.3.1: a lança fica girando no lugar
    if (K.gi) { this.later(T0 + 100, () => ok() && this.tkFx(s, { k: "au", ms: 3000, el })); for (let n = 1; n <= 3; n++) this.later(T0 + n * 1000, () => { if (!ok()) return; const o = this.playerOf(s)!; area(o.x, o.z, Math.max(3.5, Math.min(Rr, 5)), K.gi / 100); }); }
    if (K.bi && Math.random() < 0.5) this.later(T0 + 120, () => { if (!ok()) return; const c = cen(); this.tkFx(s, { k: "bi", b: K.bi, ...c, el }); this.later(350, () => ok() && area(c.x, c.z, Rr + 1.5, 0.25)); });   // v4.98.0: a criatura nasce em metade das vezes
    if (K.ch) for (let n = 0; n < K.ch; n++) { const a = n * 2.399 + Math.random(), g = Rr * (0.4 + Math.random() * 0.6); this.later(T0 + 60 + n * 150, () => { if (!ok()) return; const c = cen(), q = { x: c.x + Math.cos(a) * g, z: c.z + Math.sin(a) * g }; this.tkFx(s, { k: "ch", ...q, el }); this.later(380, () => ok() && area(q.x, q.z, 2.1, 0.1)); }); }
    if (K.ro) this.later(T0 + 80, () => { if (!ok()) return; const c = cen(), L = 8, seen = new Set<Sim>(); let e = 0; while (e < L && this.livre(inst, c.x, c.z, c.x + ux * (e + 0.5), c.z + uz * (e + 0.5))) e += 0.5; if (e < 1) return; this.tkFx(s, { k: "ro", ...c, x2: c.x + ux * e, z2: c.z + uz * e, el }); const k = K.ro / 100; for (let q = 0; q <= e; q += 0.8) this.later(q / 9 * 1000, () => ok() && this.hitNear(s, c.x + ux * q, c.z + uz * q, 1.7, M * k, sem(), seen)); });
    if (K.zo) { this.later(T0 + 100, () => { if (!ok()) return; const c = cen(); this.tkFx(s, { k: "zo", ...c, r: Rr, el, ms: 4000 }); for (let n = 1; n <= 4; n++) this.later(n * 1000 - 100, () => ok() && area(c.x, c.z, Rr, K.zo / 100)); }); }
    if (K.sa) this.later(T0 + 60, () => { if (!ok()) return; const c = cen(), t0 = tgt || this.tvPerto(s, c.x, c.z, Rr)[0]; if (!t0) return; const L = this.tvPerto(s, t0.m.x, t0.m.z, 8, t0).slice(0, K.sa); let de: any = t0; L.forEach((q, j) => { const a = de; de = q; this.later(j * 90, () => { if (!ok()) return; this.tkFx(s, { k: "sa", el, a: a.pv ? "p" + a.pv.client.sessionId : a.m.id, b: q.pv ? "p" + q.pv.client.sessionId : q.m.id, x: a.m.x, z: a.m.z }); this.hit(s, q, M * 0.15, sem()); }); }); });
  }
  /** puxa os monstros comuns para perto de um ponto (habilidades sem golpe) */
  private tkPuxa(s: Sess, x: number, z: number, r: number, f: number, inst: number, el: string) {
    this.tkFx(s, { k: "px", x, z, r, el }); const L = this.tvPerto(s, x, z, r + f).filter((q) => !q.pv && !q.boss && !q.T.dummy && !q.T.node && !q.T.gate && !q.T.nw), st = L.map((q) => ({ x: q.m.x, z: q.m.z }));
    for (let n = 1; n <= 5; n++) this.later(n * 60, () => L.forEach((q, j) => { if (!q.m.alive) return; const a = j * 2.4, u = n / 5, nx = st[j].x + (x + Math.cos(a) * 1.4 - st[j].x) * u, nz = st[j].z + (z + Math.sin(a) * 1.4 - st[j].z) * u; if (this.livre(inst, q.m.x, q.m.z, nx, nz)) { q.m.x = nx; q.m.z = nz; } }));
  }
  private hitNear(s: Sess, x: number, z: number, r: number, mult: number, o: any, seen: Set<Sim>) {
    const inst = this.playerOf(s)?.inst || 0;
    for (const sim of this.sim.list) if (!seen.has(sim) && sim.m.alive && sim.inst === inst && cx(sim.m.x) === cx(x) && Math.hypot(sim.m.x - x, sim.m.z - z) <= r + bodyR(sim.bs)) { seen.add(sim); this.hit(s, sim, mult, { ...o, aoe: true }); }
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) if (!seen.has(q) && Math.hypot(q.m.x - x, q.m.z - z) <= r + 0.5) { seen.add(q); this.hit(s, q, mult, o); }
  }
  private hitLine(s: Sess, x: number, z: number, ux: number, uz: number, len: number, w: number, mult: number, o: any) {
    const inst = this.playerOf(s)?.inst || 0;
    for (const sim of this.sim.list) {
      if (!sim.m.alive || sim.inst !== inst || cx(sim.m.x) !== cx(x)) continue;
      const rx = sim.m.x - x, rz = sim.m.z - z, t = rx * ux + rz * uz, pd = Math.abs(rx * uz - rz * ux);
      if (t >= -0.5 && t <= len && pd <= w / 2 + bodyR(sim.bs)) this.hit(s, sim, mult, { ...o, aoe: true });
    }
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) {
      const rx = q.m.x - x, rz = q.m.z - z, t = rx * ux + rz * uz, pd = Math.abs(rx * uz - rz * ux);
      if (t >= -0.5 && t <= len && pd <= w / 2 + 0.5) this.hit(s, q, mult, o);
    }
  }
  /** v6.3.1: canção de controle (Bardo): atordoa / adormece / confunde quem ouve, sem causar dano */
  private canta(s: Sess, x: number, z: number, sk: any) {
    const inst = this.playerOf(s)?.inst || 0;
    for (const q of this.sim.list) if (q.m.alive && q.inst === inst && cx(q.m.x) === cx(x) && Math.hypot(q.m.x - x, q.m.z - z) <= sk.radius + bodyR(q.bs)) { if (sk.stun) this.sim.cc(q, { stun: sk.stun }, x, z); if (sk.conf) this.sim.confunde(q, (sk.stun || 0) * (q.boss ? 0.35 : 1) + sk.conf); if (!q.aggro) q.aggro = s.client.sessionId; }
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) if (Math.hypot(q.m.x - x, q.m.z - z) <= sk.radius + 0.5) { const ts = this.sess.get((q as any).sid); if (ts) this.pvp.cc(ts, { stun: sk.stun }); }
  }
  private hitArea(s: Sess, x: number, z: number, r: number, mult: number, o: any) {
    const inst = this.playerOf(s)?.inst || 0;
    for (const sim of this.sim.list) if (sim.m.alive && sim.inst === inst && cx(sim.m.x) === cx(x) && Math.hypot(sim.m.x - x, sim.m.z - z) <= r + bodyR(sim.bs)) this.hit(s, sim, mult, { ...o, aoe: true });
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) if (Math.hypot(q.m.x - x, q.m.z - z) <= r + 0.5) this.hit(s, q, mult, o);
  }
  /** Área com limite de alvos: só os `max` mais próximos do centro são atingidos. */
  private hitAreaMax(s: Sess, x: number, z: number, r: number, mult: number, o: any, max: number) {
    const inst = this.playerOf(s)?.inst || 0, L: { q: any; d: number }[] = [];
    for (const sim of this.sim.list) { if (!sim.m.alive || sim.inst !== inst || cx(sim.m.x) !== cx(x)) continue; const d = Math.hypot(sim.m.x - x, sim.m.z - z); if (d <= r + bodyR(sim.bs)) L.push({ q: sim, d }); }
    if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) { const d = Math.hypot(q.m.x - x, q.m.z - z); if (d <= r + 0.5) L.push({ q, d }); }
    L.sort((a, b) => a.d - b.d);
    for (const e of L.slice(0, max)) this.hit(s, e.q, mult, e.q.pv ? o : { ...o, aoe: true });
  }
  /** v3.9.9: debuff num JOGADOR (bit de R.DEBUFFS) por ms — vira o campo db do estado (ícones na cabeça e no alvo) */
  debuffOn(s: any, bit: number, ms: number) { if (!s || !(ms > 0)) return; const u = s.dbu || (s.dbu = {}); u[bit] = Math.max(u[bit] || 0, Date.now() + ms); }
  private debuffTick(now: number) {
    for (const s of this.sess.values()) { const u = (s as any).dbu; let db = 0; if (u) for (const b in u) { if (u[b] > now) db |= +b; else delete u[b]; }
      const p = this.state.players.get(s.client.sessionId); if (p && p.db !== db) p.db = db; }
  }
  private dot(s: Sess, sim: Sim, dmg: number, slow = 0, kd = "") {                     // dano contínuo fixo
    if ((sim as any).pv) return this.pvp.dot(s, sim as any, dmg, slow);
    if (s.pv && s.pv.mode === "duel") return;
    if (!sim.m.alive || sim.immune || (sim.inst && this.dg.dormant(sim))) return; const sid = s.client.sessionId;
    if ((sim.T as any).nw && !this.nw.canHit(s, sim)) return;
    const hp0 = sim.m.hp; if ((sim.T as any).nw) this.nw.onDmg(s, sim, Math.min(dmg, hp0)); (sim as any).lastSid = sid; (sim as any).dotUntil = Date.now() + 1400;   // v3.9.9: ícone de dano contínuo
    if ((sim.T as any).iv) { dmg = Math.random() < 0.34 ? 1 : 0; if (!dmg) return; this.ev.hit(s, 1); }
    const died = this.sim.damage(sid, sim, dmg, slow);
    this.broadcast("dmg", kd ? { id: sim.m.id, d: dmg, c: 0, by: sid, kd } : { id: sim.m.id, d: dmg, c: 0, by: sid });
    this.hitXp(s, sim, Math.min(dmg, hp0), { dot: true });
    if (died) this.onKill(sim);
  }
  /** Habilidades de salto/investida: o caminho não pode atravessar as paredes da dungeon. */
  private dgClamp(p: any, ox: number, oz: number) {
    if (!p.inst) return; const I = this.dg.insts.get(p.inst); if (!I) return;
    const q = this.dg.clampMove(I, ox, oz, p.x, p.z); p.x = q.x; p.z = q.z;
  }
  /** v4.51.0: a linha reta entre dois pontos passa livre? (paredes e portões do calabouço; muros, casas e água nos mapas) */
  private livre(inst: number, ax: number, az: number, bx: number, bz: number): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4));
    for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (inst ? !this.dg.walk(inst, x, z, 0.3) : ax <= 450 && !R.walkAt(x, z)) return false; }
    return true;
  }
  /** v4.51.0: invocados e clones respeitam paredes e portões; preso longe do alvo por 1,5 s, volta para perto do dono */
  private cloneClamp(c: any, ox: number, oz: number, p: any, now: number) {
    if (!c.inst) return; const I = this.dg.insts.get(c.inst); if (!I) return;
    const want = Math.hypot(c.x - ox, c.z - oz); if (want < 0.001) return;
    if (want > 6 || !this.dg.walk(c.inst, ox, oz, 0.3)) { if (!this.dg.walk(c.inst, c.x, c.z, 0.3)) { c.x = p.x; c.z = p.z; } c.stk = 0; return; }   // voltou de longe para o dono
    const q = this.dg.clampMove(I, ox, oz, c.x, c.z); c.x = q.x; c.z = q.z;
    if (Math.hypot(c.x - ox, c.z - oz) < want * 0.35) { if (!c.stk) c.stk = now; else if (now - c.stk > 1500) { c.x = p.x; c.z = p.z; c.tid = null; c.stk = 0; } } else c.stk = 0;
  }
  private later(ms: number, fn: () => void) { setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms); }

  /* ---------- XP por golpe (v1.47) ----------
     Cada golpe rende XP proporcional à fração da vida do monstro que ele tirou (50% do XP do monstro no total);
     os outros 40% vêm ao derrotá-lo. Habilidades em área: +10%. Habilidades dentro de calabouço: +20%. Grupo por perto: +10% por membro (máx. +30%).
     Cada jogador só recebe XP de golpe até 100% da vida do monstro (curar/reiniciar o monstro não rende XP infinito). */
  private partyBonus(s: Sess): number {
    if (!s.partyId) return 0;
    const p = this.playerOf(s); if (!p) return 0;
    let n = 0;
    for (const [sid, o] of this.sess) {
      if (o === s || o.partyId !== s.partyId) continue;
      const q = this.state.players.get(sid); if (!q || q.dead || q.inst !== p.inst || cx(q.x) !== cx(p.x) || Math.hypot(q.x - p.x, q.z - p.z) > 45) continue;
      n++;
    }
    return Math.min(0.3, n * 0.1);
  }
  private hitXp(s: Sess, sim: Sim, real: number, o: any) {
    const T = sim.T; if (T.dummy || T.wb || T.chest || (T as any).iv || (T as any).nw || !(real > 0) || !(sim.m.maxHp > 0)) return;
    const sid = s.client.sessionId, xpp = sim.xpp || (sim.xpp = new Map());
    const paid = xpp.get(sid) || 0, frac = Math.min(real / sim.m.maxHp, 1 - paid); if (frac <= 0) return;
    xpp.set(sid, paid + frac);
    let k = 1 + this.partyBonus(s);
    if (o.aoe) k += 0.1;
    if (!o.basic && !o.dot && sim.inst) k += 0.2;
    const x = R.xpFor(T, sim.m.lvl, s.c.level) * 0.8 * frac * k * (1 + R.twBonus(s.c) + R.ghK()) * (sim.lazy ? 0.35 : 1) * (sim.inst ? R.dgDiffXp(this.dg.diffOf(sim.inst)) : 1) * this.nw.xpK(s);   // v4.11.0: bônus da nação campeã do fim de semana • v4.7.1: dificuldade do calabouço   // v1.78: XP por golpe -20% (1.0 na v1.73; agora há mais missões e monstros em Aurora)
    (s as any).xpAcc = ((s as any).xpAcc || 0) + x;
    const now = Date.now(); if (now - ((s as any).xpAt || 0) >= 700) this.flushXp(s);
  }
  /** v2.5.2: XP técnica — cada golpe de habilidade em monstro ou fantoche soma R.TXP_HIT %; a cada 100% ganha 1 ponto de habilidade */
  private techXp(s: Sess) {
    const c = s.c; if (R.skNeed(c) <= 0) return;   /* v3.3.1: todas as habilidades no máximo (ou pontos guardados suficientes): a barra não enche mais */
    c.txp = Math.round(((c.txp || 0) + R.TXP_HIT) * 100) / 100; s.dirty = true;
    if (c.txp >= 100) {
      const n = Math.floor(c.txp / 100); c.txp = Math.round((c.txp - n * 100) * 100) / 100; c.sp = (c.sp || 0) + n;
      this.sync(s); this.res(s, [{ toast: "🎓 XP técnica completa: +" + n + " ponto de habilidade!" }, { log: '<span style="color:#c9a8ff">🎓 <b>XP técnica</b> completa — você ganhou <b>+' + n + ' ponto de habilidade</b> (tecla K).</span>' }, { sfx: "levelUp" }]);
      return;
    }
    const a = s as any, now = Date.now(); if (now - (a.txAt || 0) >= 400) { a.txAt = now; s.client.send("txp", { v: c.txp }); }
  }
  private flushXp(s: Sess) {
    const a = s as any, n = Math.floor(a.xpAcc || 0); a.xpAt = Date.now(); if (n < 1) return;
    a.xpAcc -= n;
    if (s.c.level >= R.MAX_LEVEL) return;                       // nível 200: não ganha mais XP
    const c = s.c, up = R.gainXp(c, n); this.touch(s);
    if (up) { const p = this.state.players.get(s.client.sessionId); if (p) p.level = c.level; this.sync(s); this.res(s, [{ lvl: c.level }]); }
    else s.client.send("xp", { xp: c.xp, n });
  }

  private onKill(sim: Sim) {
    if ((sim.T as any).nw) { this.nw.onKill(sim); return; }   /* v4.11.0 */
    if (sim.T.dummy) return;                                    // espantalho de treino: sem XP, drop ou missão
    if ((sim.T as any).iv) return;                             // v4.71.0: invasão: prêmio no fim (eventos.ts)
    if (sim.T.wb) { this.wb.killed(sim); return; }              // chefe de mundo: ranking, prêmios por correio, relíquias
    const T = sim.T, mlvl = sim.m.lvl, mx = sim.m.x, mz = sim.m.z;
    if ((T as any).hunt) { this.hunt.open(this.sess.get((sim as any).lastSid), sim); return; }   // v3.8.0: Caça aos Baús
    if (T.chest) { this.dg.onKill(sim); return; }          // baú de dungeon: o prêmio é entregue pela instância
    let total = 0; sim.contrib.forEach((v) => (total += v));
    sim.contrib.forEach((dmg, sid) => {
      const s = this.sess.get(sid); if (!s) return;
      const share = total > 0 ? dmg / total : 0;
      if (share < 0.1 && sid !== sim.lastHitBy) return;               // quem só encostou não ganha
      const c = s.c, out: any[] = [];
      this.flushXp(s);                                               // paga o XP de golpe que ainda estava acumulado
      const xp = Math.max(1, Math.round(R.xpFor(T, mlvl, c.level) * 0.4 * Math.min(1, 0.4 + share) * (1 + this.partyBonus(s)) * (sim.lazy ? 0.35 : 1) * (sim.inst ? R.dgDiffXp(this.dg.diffOf(sim.inst)) : 1) * this.nw.xpK(s) * (1 + R.twBonus(c) + R.ghK())));   // 40% do XP vem do golpe final   // reforços/ondas da dungeon dão menos XP
      c.kills = (c.kills || 0) + 1;
      out.push({ log: `<span style="color:#ffd27a">${T.n} Nv ${mlvl} derrotado! +${xp} XP</span>` });
      if (R.gainXp(c, xp)) { out.push({ lvl: c.level }); const p = this.state.players.get(sid); if (p) p.level = c.level; }
      out.push(...R.questKill(c, sim.m.type));
      if (!sim.inst) out.push(...R.wgBossKill(c, sim.m.type));   // v3.4: missão das asas (chefes de spot do mundo)
      out.push(...R.dwEv(c, "kill", { x: mx, z: mz, boss: !!T.boss, lvl: mlvl, tp: sim.m.type }));   // v3.0.4: com z (mundo único)          // missões diárias/semanais
      if (!sim.lazy) gpAdd(s, T.boss ? R.GP.boss : R.GP.kill);                          // Pontos de Guilda
      this.touch(s); this.sync(s); this.res(s, out);
      const gf = (this.stats(s).gf || 0) + R.twBonus(c) + R.ghK();                               // bônus de conjunto: mais ouro dos monstros
      const fin = T.boss && sid === sim.lastHitBy && (sim as any).lhSk && c.cls === "pierrot" ? R.FINISH_LUCK : 0;   // v1.69: golpe final do Pierrot com habilidade em chefe: mais sorte no drop
      if (fin) this.res(s, [{ log: `<span style="color:#6fdc7f">🍀 Golpe final do Pierrot: +${Math.round(fin * 100)}% de sorte neste drop!</span>` }], false);
      if (!sim.lazy || Math.random() < 0.5) for (const it of (R.camCtx(c), R.rollLoot(T, mlvl, c.cls, R.luckOf(c, this.buff(s, "luck") + fin)))) { if (it.k === "gold" && gf) it.n = Math.round(it.n * (1 + gf)); if (it.k === "eq" && sim.inst) { const dk = this.dg.diffOf(sim.inst); if (dk > 1) R.dgDiffBoost(it, dk, c.cls); } this.addDrop(s, it, mx, mz, 0); }
      if (R.anOn() && !sim.lazy && !s.bot) { if (T.boss) this.addDrop(s, { k: "mat", id: "fogos", n: R.ANV.pb }, mx, mz, 0); else if (Math.random() < R.ANV.p) this.addDrop(s, { k: "mat", id: "fogos", n: 1 }, mx, mz, 0); }   // v4.71.0: Ano Novo
      if (!sim.inst) {                                                  // ingresso de dungeon — v1.78: monstro comum do mapa 1% (fixo, a sorte não aumenta) / chefe 4% (com sorte)
        const reg = R.regAt(mx, mz), cand = R.DUNGEONS.filter((d: any) => (d.reg || 300) === reg && mlvl >= d.minLevel - 8);
        const dg = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;   // v1.91: chance própria de cada calabouço (Solara menor; Cidade das Máquinas mínima)
        const pT = dg ? (T.boss ? (dg.tixBoss ?? 0.04) * (1 + R.luckOf(c, this.buff(s, "luck") + fin)) : (dg.tixMob ?? 0.01)) : 0;
        if (dg && Math.random() < pT) this.addDrop(s, { k: "tix", id: dg.id, n: 1 }, mx, mz, 0);
      }   // v2.4.1: dentro do calabouço os monstros não deixam mais ingresso — a chance (10%) é ao concluir (dungeon.ts)
      if (mlvl >= R.PET_DROP_LV && !T.chest && !T.node && Math.random() < R.PET_DROP) {   // v1.80: mascote (0,01%) em monstros de nível 100+ (mapa e calabouço)
        const pet = R.rollPet(); this.addDrop(s, pet, mx, mz, 0);
        this.broadcast("chat", { kind: "sys", text: `🐾 ${s.c.name} encontrou um mascote: ${R.nm(pet)} (${R.PRAR[R.PETS[pet.id].rar].n})!` });
      }
    });
    /* v4.67.0: Guildas de Ofício em grupo — quem é do grupo e está por perto também avança, mesmo sem ter batido */
    { const seen = new Set<number>(); sim.contrib.forEach((dmg, sid) => { const s = this.sess.get(sid); if (!s || !s.partyId || seen.has(s.partyId) || (total > 0 && dmg / total < 0.1 && sid !== sim.lastHitBy)) return; seen.add(s.partyId);
      const pt = this.partyOf(s); if (!pt) return;
      for (const id of pt.members) { const o = this.sess.get(id); if (!o || !o.c.of || ((sim.contrib.get(id) || 0) / (total || 1) >= 0.1) || id === sim.lastHitBy) continue;
        const q = this.state.players.get(id); if (!q || q.dead || (q.inst || 0) !== (sim.inst || 0) || Math.hypot(q.x - mx, q.z - mz) > 45) continue;
        const K = () => Object.values(o.c.of.g || {}).reduce((a: number, g: any) => a + ((g.q && g.q.n) || 0), 0), k0 = K(), out = R.ofEv(o.c, "kill", { x: mx, z: mz, boss: !!T.boss, lvl: mlvl, tp: sim.m.type });
        if (out.length || K() !== k0) { this.touch(o); this.sync(o); if (out.length) this.res(o, out); } } }); }
    if (sim.inst) this.dg.onKill(sim);
  }

  private cast(s: Sess, m: any) {
    const p = this.playerOf(s); if (!p || p.dead) return;
    const c = s.c, C = R.CLASSES[c.cls], i = m?.i;
    if (!Number.isInteger(i) || i < 0 || i >= C.skills.length) return;
    const rank = c.sk[i] || 0; if (!rank || c.level < C.skills[i].lv) return;
    if (c.cls === "druida" && Date.now() < (s.fkU || 0) - 300 && R.formaTrava(c.cls, i, s.fk || "")) return;   // v4.51.0: lobisomem não vira urso nem chama lobos; urso só ataque básico
    if (s.form && Date.now() < s.form) return;                         // Metamorfose: só ataque básico
    if (this.isPaused(p)) return;
    const MD: any = (() => { const o: any = c.tk ? R.tkOps(c, i) : null; return o && o.md ? (R as any).mdSk(o.md) : null; })(), S0: any = MD || C.skills[i];   // v6.2.0: caminho que muda o estilo da habilidade
    if (s.pv && s.pv.mode === "duel" && R.duelNo(S0)) return;   // v5.1.0: duelo sem buffs
    if (S0.type === "foilStep" && s.foil && !s.foil.used && Date.now() < s.foil.until) {   // Passo de Bailarino de novo: troca de lugar com o florete cravado
      const f = s.foil; if ((p.inst || 0) !== f.inst || cx(f.x) !== cx(p.x)) { s.foil = undefined; return; }
      const ox = p.x, oz = p.z; p.x = f.x; p.z = f.z; f.x = ox; f.z = oz; f.used = true; s.tpAt = Date.now(); s.t = Date.now();
      this.broadcast("fx", { by: s.client.sessionId, i, rc: 1, x: p.x, z: p.z, fx: ox, fz: oz }, { except: s.client });
      return;
    }
    if (S0.type === "mark" && s.markT && Date.now() < s.markT.until) {   // v1.89 Marca da Morte de novo: voa até o alvo marcado (até 20 m)
      const q = s.markT.q, lim = (C.skills[i] as any).recall || 20; s.markT = undefined;
      if (q && q.m.alive && (q.inst || 0) === (p.inst || 0) && cx(q.m.x) === cx(p.x)) {
        const dx = q.m.x - p.x, dz = q.m.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d <= lim + bodyR(q.bs || 1) * 1.2) { const mv = Math.max(0, d - 1.5), ox = p.x, oz = p.z; p.x = clampX(p.x + (dx / d) * mv, p.x); p.z = clampZ(p.z + (dz / d) * mv, p.inst); this.dgClamp(p, ox, oz); s.tpAt = Date.now(); s.t = Date.now();
          this.broadcast("fx", { by: s.client.sessionId, i, rc: 1, x: p.x, z: p.z }, { except: s.client }); }
      }
      return;
    }
    if (S0.type === "cloak" && (s.cloakUntil || 0) > Date.now()) {   // v1.89 Manto Fumaça de novo: salta no monstro mais próximo e o manto acaba
      const sk0: any = C.skills[i], lim = sk0.jrange || 12; s.cloakUntil = 0;
      delete s.buffs.haste; this.sim.hidden.delete(s.client.sessionId);
      let q: any = (s.pv && s.pv.mode && m?.pid) ? this.pvp.target(s, String(m.pid)) : this.sim.byId.get(Number(m?.tid));
      if (!q || !q.m.alive || (q.inst || 0) !== (p.inst || 0) || cx(q.m.x) !== cx(p.x) || Math.hypot(q.m.x - p.x, q.m.z - p.z) > lim + bodyR(q.bs || 1) * 1.2) q = null;
      if (q) { const dx = q.m.x - p.x, dz = q.m.z - p.z, d = Math.hypot(dx, dz) || 1, mv = Math.max(0, d - 1.4), ox = p.x, oz = p.z; p.x = clampX(p.x + (dx / d) * mv, p.x); p.z = clampZ(p.z + (dz / d) * mv, p.inst); this.dgClamp(p, ox, oz); s.tpAt = Date.now(); s.t = Date.now();
        const mlt = (sk0.jmult || .9) * R.skDmg(c.cls, rank) * (1 + Math.min(1, Math.max(0, (rank - 1)) / 19)); /* v3.2.7: ajuste de dano da classe */ const TC: any = c.tk ? R.tkOps(c, i) : null, oc: any = TC ? { sr: rank, K: TC, ski: i, cr: TC.cr } : { sr: rank }; this.later(260, () => this.hit(s, q, mlt * (1 + ((TC && TC.d) || 0) / 100), oc)); }
      this.broadcast("fx", { by: s.client.sessionId, i, rc: 1, x: p.x, z: p.z }, { except: s.client });
      return;
    }
    if (c.cls !== "assassino" && Date.now() < s.busyUntil - 220) return;   // uma habilidade só depois do fim da animação da outra
    if (!(C.skills[i].type === "daggerFan" && s.dag && s.dag.st === "stuck") && Date.now() < (s.skUntil || 0) - 250) return;   // vale para todas as classes: tempo de exibição da habilidade anterior (R.castMs)
    const sk = R.tvSk(c, i, R.skForma(c.cls, i, R.skStat(c.cls, i, rank), Date.now() < (s.fkU || 0) ? s.fk : "")), now = Date.now();   // v4.48.0: a forma do Druida muda a magia
    if (C.skills[i].type === "daggerFan" && s.dag && s.dag.st === "stuck" && s.dag.ret) {      // chamar as adagas de volta
      s.dag.ret();
      this.broadcast("fx", { by: s.client.sessionId, i, rc: 1, x: p.x, z: p.z }, { except: s.client });
      return;
    }
    if (now < s.cd[i] - 300) return;                                   // recarga (com folga de latência)
    if (sk.ally && m?.pid) {                                            // Muralha de Ferro em outro jogador (recarga maior)
      const ts = this.sess.get(String(m.pid)), q = ts && this.state.players.get(String(m.pid));
      if (!ts || !q || q.dead || q.inst !== p.inst || cx(q.x) !== cx(p.x) || Math.hypot(q.x - p.x, q.z - p.z) > 16) return;
      if ((s.pv && s.pv.mode) || (ts.pv && ts.pv.mode)) { if (s.pv?.mode === "duel" || ts.pv?.mode === "duel" || !s.partyId || s.partyId !== ts.partyId) return; }   // em PvP só o grupo recebe apoio (e nunca em duelo)
      s.cd[i] = now + sk.cdAlly * 1000;
      for (const k in sk.buffs) this.addBuff(ts, k, sk.buffs[k], sk.dur);
      ts.client.send("abuff", { i, cls: s.c.cls, by: s.c.name, buffs: sk.buffs, dur: sk.dur });
      this.broadcast("fx", { by: s.client.sessionId, i, pid: String(m.pid), x: p.x, z: p.z }, { except: s.client });
      return;
    }
    const off = !["buff", "pbuff", "dashBack", "heal", "clone", "transform", "foilStep"].includes(sk.type);
    if (off && R.inTown(p.x, p.z)) return;
    if ((sk as any).ward && s.pv && s.pv.mode === "duel") return;       // Égide: não funciona em duelo
    let tgt: Sim | undefined;
    if (["single", "dash", "aoeTarget", "multi", "barrage", "mark", "chainPull", "thunder", "arcRay", "nuke", "debuff", "dreno"].includes(sk.type)) {
      tgt = (s.pv && s.pv.mode && m?.pid) ? (this.pvp.target(s, String(m.pid)) as any) : this.sim.byId.get(Number(m?.tid));      // alvo: monstro ou, em duelo / Arena, outro jogador
      if (!tgt && s.pv && s.pv.mode && sk.type !== "chainPull") {   // v1.78: no PvP dá para lançar sem alvo — mira um ponto à frente (área acerta quem estiver lá)
        let gx = Number(m?.gx), gz = Number(m?.gz);
        if (!Number.isFinite(gx) || !Number.isFinite(gz)) { let dx = Number(m?.dx), dz = Number(m?.dz); const dl = Math.hypot(dx, dz); if (!(dl > 0.01)) { dx = 0; dz = 1; } else { dx /= dl; dz /= dl; } const L = Math.min(sk.range, 6); gx = p.x + dx * L; gz = p.z + dz * L; }
        const gd = Math.hypot(gx - p.x, gz - p.z); if (gd > sk.range) { gx = p.x + (gx - p.x) / gd * sk.range; gz = p.z + (gz - p.z) / gd * sk.range; }
        tgt = { m: { x: gx, z: gz, alive: true, id: 0, hp: 1, maxHp: 1 }, inst: p.inst, bs: 1, virt: 1 } as any;
      }
      if (!tgt || !tgt.m.alive || tgt.inst !== p.inst || cx(tgt.m.x) !== cx(p.x) || Math.hypot(tgt.m.x - p.x, tgt.m.z - p.z) > sk.range + HIT_SLACK + bodyR(tgt.bs || 1) * 1.2) return;
    }
    s.cd[i] = now + sk.cd * 1000; s.busyUntil = now + R.animMs(c.cls, i); s.skUntil = now + R.castMs(c.cls, i);
    let mult = sk.mult; const TK: any = c.tk ? R.tkOps(c, i) : null, tvB = TK && i === 0 ? R.tvForma(c) : "";      // v4.97.0: árvore de habilidades
    { const a: any = s, pr = a.tkPr; a.tkKn = 0;                          // v4.98.0: Preparação, Golpe Carregado e Sem Descanso
      if (mult && pr && pr.i !== i) { if (now < pr.u) mult *= 1 + pr.v; a.tkPr = null; }
      if (TK && TK.cg && mult) { const N = a.tkN || (a.tkN = {}); N[i] = (N[i] || 0) + 1; if (N[i] >= 3) { N[i] = 0; mult *= 1 + TK.cg / 100; this.tkFx(s, { k: "cg", x: p.x, z: p.z, el: R.tkFx(c.cls, i) }); } }
      if (TK && TK.nr && Math.random() * 100 < TK.nr) { s.cd[i] = now + 400; this.later(120, () => s.client.send("tkcd", { i, ms: 1e7, nr: 1 })); } }
    if (C.combo) {
      const prevOk = s.lastSkill >= 0 && now - s.lastSkillAt < 3500;
      if (!(now - s.cstAt < 4500)) s.cst = 0;
      const cb = !!(sk.after && prevOk && sk.after.includes(s.lastSkill));
      s.cst = Math.min(5, s.cst + 1); s.cstAt = now; this.addBuff(s, "combo", s.cst * 0.08, 4.5);
      if (cb) { mult *= 1 + (sk.cbonus || 0.5); if (sk.reset) for (const j of sk.reset) s.cd[j] = 0; }
      if (sk.mark && tgt) tgt.markUntil = now + sk.mark * 1000;
    }
    s.lastSkill = i; s.lastSkillAt = now;
    if (sk.type === "transform" && (sk as any).form) { for (const k of ["haste", "aspd", "crit", "evade", "shield", "dmg", "flat", "defdmg"]) delete s.buffs[k]; s.fk = (sk as any).form; s.fkU = now + sk.dur * 1000; }   // v4.48.0: trocar de forma tira os atributos da outra
    if (sk.type === "transform" && !(sk as any).form) s.form = now + sk.dur * 1000;
    let star: Sim[] = [];
    if (sk.type === "starJump" || sk.type === "chainPull") {
      const chain = sk.type === "chainPull", lim = chain ? sk.radius + 2 : sk.range + 6, mx = chain ? sk.cnt : sk.jumps;
      const ox = chain && tgt ? tgt.m.x : p.x, oz = chain && tgt ? tgt.m.z : p.z;
      const ids: any[] = Array.isArray(m?.tids) ? m.tids.slice(0, mx) : [];
      for (const id of ids) { const q = this.sim.byId.get(Number(id)); if (q && q.m.alive && !star.includes(q) && q.inst === p.inst && cx(q.m.x) === cx(p.x) && Math.hypot(q.m.x - ox, q.m.z - oz) <= lim) star.push(q); }
      if (chain && tgt) { const k = star.indexOf(tgt); if (k > 0) star.splice(k, 1); if (k !== 0) star.unshift(tgt); star = star.slice(0, mx); }
      if (!star.length && s.pv && s.pv.mode && m?.pid) { const q = this.pvp.target(s, String(m.pid)) as any; if (q && Math.hypot(q.m.x - ox, q.m.z - oz) <= lim) star.push(q); }
      if (!star.length) { s.cd[i] = 0; return; }
    }
    let ux = 0, uz = 1;                    // direção da habilidade (Escudo Voador / Raio do Escudo)
    if (Number.isFinite(m?.dx) && Number.isFinite(m?.dz)) { const dl = Math.hypot(m.dx, m.dz); if (dl > 0.01) { ux = m.dx / dl; uz = m.dz / dl; } }
    let hc: { x: number; z: number } | null = null;   // v1.89 Estrela Sombria: centro da estrela
    if (sk.type === "hexStar" || sk.type === "bomb") { let gx = Number(m?.cx), gz = Number(m?.cz); if (!Number.isFinite(gx) || !Number.isFinite(gz)) { gx = p.x + ux * 5; gz = p.z + uz * 5; } const gd = Math.hypot(gx - p.x, gz - p.z), lim = sk.range + 2; if (gd > lim) { gx = p.x + (gx - p.x) / gd * lim; gz = p.z + (gz - p.z) / gd * lim; } hc = { x: gx, z: gz }; }
    let ft: any = null;                    // Florete Voador: alvo opcional (o clone nasce ao lado dele)
    if (sk.type === "foilThrow") {
      ft = (s.pv && s.pv.mode && m?.pid) ? this.pvp.target(s, String(m.pid)) : this.sim.byId.get(Number(m?.tid));
      if (ft && (!ft.m.alive || ft.inst !== p.inst || cx(ft.m.x) !== cx(p.x) || Math.hypot(ft.m.x - p.x, ft.m.z - p.z) > sk.range + HIT_SLACK + bodyR(ft.bs || 1) * 1.2)) ft = null;
      if (ft) { const dl = Math.hypot(ft.m.x - p.x, ft.m.z - p.z); if (dl > 0.01) { ux = (ft.m.x - p.x) / dl; uz = (ft.m.z - p.z) / dl; } }
    }
    const pq: any = tgt && (tgt as any).pv ? tgt : ft && ft.pv ? ft : star.find((q: any) => q.pv);          // alvo jogador (PvP)
    this.broadcast("fx", { by: s.client.sessionId, i, tid: tgt && !(tgt as any).pv ? tgt.m.id : ft && !ft.pv ? ft.m.id : 0, ptid: pq ? pq.sid : undefined, x: p.x, z: p.z, dx: ux, dz: uz, cx: hc ? hc.x : undefined, cz: hc ? hc.z : undefined, n: sk.dag || 0, tv: tvB || undefined, md: (TK && TK.md) || undefined, tn: TK && (TK.h || TK.fl) ? (TK.h || TK.fl) : undefined, tids: star.filter((q: any) => !q.pv).map((q) => q.m.id) }, { except: s.client });
    const pr = (sk as any).mel ? null : sk.proj || (C.ranged ? C.proj : null), so: any = { sr: rank, drain: (sk as any).drain, slow: sk.slow, defMult: sk.defMult, exec: sk.exec, stun: sk.stun, root: sk.root, rootCap: (sk as any).rootCap, lift: sk.lift, pull: sk.pull, forceCrit: sk.forceCrit, pierce: sk.pierce, el: (sk as any).fx };
if (TK) { if (TK.cr) so.cr = TK.cr; so.K = TK; so.ski = i; if (TK.rt) so.root = Math.max(so.root || 0, TK.rt * 1000); if (TK.dr) so.drain = (so.drain || 0) + TK.dr / 100; if (TK.q || TK.l || TK.sg || TK.v || TK.gl || TK.z) so.fx = { q: TK.q, l: TK.l, sg: TK.sg, v: TK.v, gl: TK.gl, z: TK.z, al: TK.al }; }
    const flight = tgt ? Math.max(0.2, Math.hypot(tgt.m.x - p.x, tgt.m.z - p.z)) / 24 * 1000 : 0;
    const roda = (mult: number, so: any) => {                             // o golpe em si (o Eco da árvore roda de novo, mais fraco)
    const px = p.x, pz = p.z;
    if (tvB && tgt) this.tvBola(s, tgt, mult, so, sk, tvB); else switch (sk.type) {
      case "dreno": if (tgt) this.feixes(s, i, sk, mult, so, tgt, TK); break;
      case "single": this.later((pr ? flight : 150) + (sk.pre || 0), () => tgt && this.hit(s, tgt, mult, so)); if ((sk as any).echo) this.cloneEcho(s, sk, mult, so, tgt); break;
      case "multi": for (let h = 0; h < sk.hits; h++) this.later(h * (sk.fan ? 60 : 190) + (pr ? flight : 0), () => tgt && this.hit(s, tgt, mult, so)); if ((sk as any).echo) this.cloneEcho(s, sk, mult, so, tgt); break;
      case "aoeSelf": if ((sk as any).ctl) { this.later(sk.delay || 200, () => { const q = this.playerOf(s); if (q && !q.dead) this.canta(s, q.x, q.z, sk); }); break; } this.later(sk.delay || 200, () => { const q = this.playerOf(s); this.hitArea(s, sk.delay && q ? q.x : px, sk.delay && q ? q.z : pz, sk.radius, mult, so); }); break;
      case "shieldThrow": {                 // escudo voa (perfura), gira 2s no alcance máximo (área) e volta
        const SPD = (sk as any).fspd || 16, SPIN = ((sk as any).spin || 2) * 1000, NT = Math.max(1, Math.floor(SPIN / 400)), tOut = (sk.range / SPD) * 1000, sx = p.x, sz = p.z, ex = sx + ux * sk.range, ez = sz + uz * sk.range;
        const seen1 = new Set<Sim>(), seen2 = new Set<Sim>();
        for (let t = 0; t <= tOut; t += 100) this.later(300 + t, () => { const f = t / tOut; this.hitNear(s, sx + (ex - sx) * f, sz + (ez - sz) * f, 1.8, mult, so, seen1); });
        for (let k = 1; k <= NT; k++) this.later(300 + tOut + k * 400, () => this.hitArea(s, ex, ez, 3.4, mult * 0.45 * 5 / NT, so));   // mesmo dano total do giro antigo (5 pulsos), em menos tempo
        for (let t = 0; t <= tOut; t += 100) this.later(300 + tOut + SPIN + t, () => { const q = this.playerOf(s); if (!q) return; const f = t / tOut; this.hitNear(s, ex + (q.x - ex) * f, ez + (q.z - ez) * f, 1.8, mult, so, seen2); });
        break;
      }
      case "shieldBeam": {                  // raio fixo na direção do golpe por 3s (perfurante)
        { const NB = Math.max(1, Math.round(((sk as any).beam || 3) * 1000 / 300)); for (let k = 0; k < NB; k++) this.later(350 + k * 300, () => { const q = this.playerOf(s); if (q && !q.dead) this.hitLine(s, q.x, q.z, ux, uz, sk.range, 1.5, mult * 10 / NB, so); }); }   // mesmo dano total do raio antigo (10 pulsos), em menos tempo
        break;
      }
      case "aoeMulti": {
        const gap = (sk as any).gap || 200, t0 = (sk as any).gap ? 150 : 200, maxT = (sk as any).maxT || 0;
        for (let h = 0; h < sk.hits; h++) this.later(t0 + h * gap, () => { if (p.dead) return; if (maxT) this.hitAreaMax(s, p.x, p.z, sk.radius, mult, so, maxT); else this.hitArea(s, p.x, p.z, sk.radius, mult, so); });
        if ((sk as any).cloneSpin) this.later(t0 + gap, () => {             // Redemoinho Circense: cada clone ativo dá 1 giro com 20% do dano
          const tn = Date.now(), L = (s.cls || []).filter((c) => tn < c.until); if (!L.length || p.dead) return;
          for (const c of L) { c.busy = tn + 500; this.hitAreaMax(s, c.x, c.z, sk.radius, mult * (sk as any).cloneSpin * 1.15, { ...so, clone: true }, maxT || 99); }   // v1.90: clones +15%
          this.nearSend(p, "clspin", { by: s.client.sessionId, r: sk.radius, c: L.map((c) => c.j) });
        });
        break;
      }
      case "foilThrow": {                   // Florete Voador: o florete voa (fere quem estiver no caminho) e, ao chegar, vira um clone-isca por 2s
        const d = ft ? Math.min(sk.range, Math.max(1.2, Math.hypot(ft.m.x - px, ft.m.z - pz) - 1.3)) : sk.range, inst0 = p.inst || 0;
        const e: any = { x: clampX(px + ux * d, px), z: clampZ(pz + uz * d, p.inst), inst: p.inst }; this.dgClamp(e, px, pz);
        const W0 = 180, fly = Math.max(60, (d / 22) * 1000), seen = new Set<Sim>();
        for (let t = 0; t <= fly; t += 80) this.later(W0 + t, () => { const f = t / fly; this.hitNear(s, px + (e.x - px) * f, pz + (e.z - pz) * f, 1.2, mult, so, seen); });
        this.later(W0 + fly, () => {
          const q = this.playerOf(s); if (!q || q.dead || (q.inst || 0) !== inst0) return;
          this.cloneAdd(s, "d", [{ j: 3, x: e.x, z: e.z, tid: ft && ft.m.alive ? (ft.pv ? "p" + ft.sid : ft.m.id) : null }], sk);
        });
        break;
      }
      case "foilStep":                      // Passo de Bailarino: o florete fica cravado onde o jogador estava; o salto em si é feito pelo cliente (folga de movimento)
        s.foil = { x: p.x, z: p.z, inst: p.inst || 0, until: now + sk.dur * 1000, used: false }; s.budget = BURST;
        for (const k in sk.buffs) this.addBuff(s, k, sk.buffs[k], sk.dur);
        break;
      case "taunt": {
        for (const k in sk.buffs) this.addBuff(s, k, sk.buffs[k], sk.dur);
        for (const sim of this.sim.list) if (sim.m.alive && sim.inst === p.inst && cx(sim.m.x) === cx(p.x) && Math.hypot(sim.m.x - px, sim.m.z - pz) <= sk.radius) this.sim.taunt(sim, s.client.sessionId, sk.dur * 1000);
        if ((sk as any).grp) this.partyBuff(s, { radius: 17, buffs: (sk as any).grp, dur: sk.dur }, i);   // v6.2.0: o Tanque protege o grupo
        break;
      }
      case "clone": {                       // Clones Ilusórios: 3 clones em volta do dono
        const n = sk.clones || 3;
        const ck = (sk as any).ck || "o", j0 = ck === "t" ? 40 : ck === "z" ? 10 : ck === "w" ? 20 : ck === "s" ? 30 : 0;
        this.cloneAdd(s, ck, Array.from({ length: n }, (_, q) => { const j = q + j0; const a = now * 0.0016 + j * 6.2832 / n; return { j, x: p.x + Math.cos(a) * 1.9, z: p.z + Math.sin(a) * 1.9, tid: null }; }), sk);
        break;
      }
      case "aoeTarget": { const tx = tgt!.m.x, tz = tgt!.m.z; if ((sk as any).ctl) { this.later(650, () => this.canta(s, tx, tz, sk)); break; } if (sk.balls) { for (let k = 0; k < sk.balls; k++) this.later(600 + k * sk.gap, () => this.hitArea(s, tx, tz, sk.radius, mult / sk.balls, so)); break; }
        this.later(sk.meteor ? 600 : 650, () => this.hitArea(s, tx, tz, sk.radius, mult, so)); break; }
      case "barrage": case "dash": {
        const dx = tgt!.m.x - p.x, dz = tgt!.m.z - p.z, d = Math.hypot(dx, dz) || 1, mv = Math.max(0, d - (sk.type === "dash" ? 1.7 : 1.6));
        { const ox = p.x, oz = p.z; p.x = clampX(p.x + (dx / d) * mv, p.x); p.z = clampZ(p.z + (dz / d) * mv, p.inst); this.dgClamp(p, ox, oz); } s.t = now;
        if (sk.type === "dash") this.later((sk as any).hd || 120, () => { if ((sk as any).knee && tgt && !(tgt as any).virt) this.hitAreaMax(s, tgt.m.x, tgt.m.z, (sk as any).aoeR || 1.6, mult, so, (sk as any).maxT || 3); else this.hit(s, tgt!, mult, so); });   // v1.89: joelhada (até 3 monstros colados)
        else {
          for (let h = 0; h < sk.hits; h++) this.later(150 + h * 130, () => this.hit(s, tgt!, mult));
          this.later(200 + sk.hits * 130, () => { for (let j = 0; j < 8; j++) if (j !== i) s.cd[j] = 0; });
        }
        break;
      }
      case "chainPull": {                  // prende até 5 monstros e junta todos no centro
        const grp = star.length ? star : [tgt!];
        let cx0 = 0, cz0 = 0; for (const q of grp) { cx0 += q.m.x; cz0 += q.m.z; } cx0 /= grp.length; cz0 /= grp.length;
        const ring = grp.length > 1 ? 0.9 : 0, st0 = grp.map((q) => ({ x: q.m.x, z: q.m.z }));
        grp.forEach((q) => { if (!(q as any).pv) this.sim.cc(q, { stun: 900 }, p.x, p.z); });
        grp.forEach((q, n) => {
          const a = (n / grp.length) * 6.283, ex = cx0 + Math.cos(a) * ring, ez = cz0 + Math.sin(a) * ring;
          for (let k = 1; k <= 6; k++) this.later(250 + k * 70, () => { if (!q.m.alive || q.boss) return; const f = k / 6; q.m.x = st0[n].x + (ex - st0[n].x) * f; q.m.z = st0[n].z + (ez - st0[n].z) * f; });
          this.later(250 + 6 * 70 + 40, () => this.hit(s, q, mult, so));
        });
        break;
      }
      case "roll": {                       // Sentença do Colosso: rolamento de 4s; o cliente cuida de ricochetear em obstáculos
        const last = new Map<Sim, number>(), dur = sk.dur * 1000;
        for (let t = 150; t <= dur; t += 150) this.later(t, () => {
          const q = this.playerOf(s); if (!q || q.dead) return; const tn = Date.now();
          for (const sim of this.sim.list) if (sim.m.alive && sim.inst === q.inst && cx(sim.m.x) === cx(q.x) && Math.hypot(sim.m.x - q.x, sim.m.z - q.z) <= sk.radius + bodyR(sim.bs) && tn - (last.get(sim) || 0) > 650) { last.set(sim, tn); this.hit(s, sim, mult, so); }
          if (s.pv && s.pv.mode) for (const q2 of this.pvp.foes(s)) if (Math.hypot(q2.m.x - q.x, q2.m.z - q.z) <= sk.radius + 0.5 && tn - (last.get(q2) || 0) > 650) { last.set(q2, tn); this.hit(s, q2, mult, so); }
        });
        break;
      }
      case "thunder": case "arcRay": {                    // Trovão: raio em área + dano contínuo (240/s por 8s)
        const tx0 = tgt!.m.x, tz0 = tgt!.m.z, sid = s.client.sessionId;
        this.later(sk.type === "thunder" ? 700 : 350, () => {
          const cx0 = tgt!.m.alive ? tgt!.m.x : tx0, cz0 = tgt!.m.alive ? tgt!.m.z : tz0, hit: Sim[] = [], inst = tgt!.inst;
          for (const sim of this.sim.list) if (sim.m.alive && sim.inst === inst && cx(sim.m.x) === cx(cx0) && Math.hypot(sim.m.x - cx0, sim.m.z - cz0) <= sk.radius + bodyR(sim.bs)) hit.push(sim);
          if (s.pv && s.pv.mode) for (const q of this.pvp.foes(s)) if (Math.hypot(q.m.x - cx0, q.m.z - cz0) <= sk.radius + 0.5) hit.push(q);
          hit.forEach((sim) => this.hit(s, sim, mult, so));
          for (let k = 1; k <= sk.dotDur; k++) this.later(k * 1000, () => { if (!this.sess.has(sid)) return; for (const q of hit) this.dot(s, q, sk.dot, sk.slow || 0); });
        });
        break;
      }
      case "mark": {                                                             // v1.89: a faca voa até o alvo, causa um pouco de dano e marca (reutilizar = voar até ele)
        s.markT = { q: tgt, until: now + (sk.mark || 6) * 1000 };
        this.later(Math.max(120, flight), () => tgt && this.hit(s, tgt, mult, so)); break;
      }
      case "xslash": this.later(150, () => { const q = this.playerOf(s); if (!q || q.dead) return; this.hitLine(s, q.x, q.z, ux, uz, sk.range, 1.8, mult, so); }); break;   // v1.89 Corte Rápido: corte em X para a frente
      case "bomb": {                        // v1.90 Kbum: a bomba voa, conta 3 s e explode em área
        const bx = hc!.x, bz = hc!.z; this.later(450 + ((sk as any).fuse || 3) * 1000, () => this.hitArea(s, bx, bz, sk.radius, mult, so)); break;
      }
      case "hexStar": {                     // v1.89 Estrela Sombria: voa pelas 6 pontas e fere quem estiver dentro da estrela
        const R0 = (sk as any).starR || 4.6, a0 = Math.atan2(p.x - hc!.x, p.z - hc!.z), tip = (k: number) => ({ x: hc!.x + Math.sin(a0 + k * Math.PI / 3) * R0, z: hc!.z + Math.cos(a0 + k * Math.PI / 3) * R0 });
        const end = tip(3), st0 = { x: p.x, z: p.z };
        this.later(1450, () => { const pp = this.playerOf(s); if (!pp || pp.dead) return; if (this.livre(pp.inst || 0, st0.x, st0.z, end.x, end.z)) { pp.x = clampX(end.x, pp.x); pp.z = clampZ(end.z, pp.inst); } else { pp.x = st0.x; pp.z = st0.z; } s.t = Date.now(); s.budget = BURST;   /* v4.51.0: parede ou portão no caminho: volta para onde estava */ this.hitArea(s, hc!.x, hc!.z, R0 + 0.3, mult, so); });
        s.tpAt = now + 1500; break;
      }
      case "cloak": {
        s.cloakUntil = now + sk.dur * 1000;
        for (const k in sk.buffs) this.addBuff(s, k, sk.buffs[k], sk.dur);
        this.sim.hidden.set(s.client.sessionId, now + sk.dur * 1000);
        break;
      }
      case "starJump": {                    // pula em até 5 monstros, um após o outro
        star.forEach((q, n) => this.later(520 + n * 520, () => {
          const pp = this.playerOf(s); if (!pp || pp.dead || !q.m.alive) return;
          const dx = q.m.x - pp.x, dz = q.m.z - pp.z, d = Math.hypot(dx, dz) || 1, mv = Math.max(0, d - 1.2);
          { const ox = pp.x, oz = pp.z; pp.x = clampX(pp.x + (dx / d) * mv, pp.x); pp.z = clampZ(pp.z + (dz / d) * mv, pp.inst); this.dgClamp(pp, ox, oz); } s.t = Date.now();
          s.budget = BURST; this.later(40, () => this.hit(s, q, mult, so));
        }));
        break;
      }
      case "daggerFan": {                   // leque de adagas: voam, ficam presas 2s e voltam (recall ao reutilizar)
        const n = Math.max(1, sk.dag || 1), STEP = 0.42, SPD = 24, tFly = (sk.range / SPD) * 1000, id = (s.dag?.id || 0) + 1;
        const dg = { id, st: "fly" as string, ret: undefined as undefined | (() => void) }; s.dag = dg;
        const sx = p.x, sz = p.z, base = Math.atan2(ux, uz), ends: { x: number; z: number }[] = [], seen = new Set<Sim>();
        for (let j = 0; j < n; j++) { const a = base + (j - (n - 1) / 2) * STEP; ends.push({ x: sx + Math.sin(a) * sk.range, z: sz + Math.cos(a) * sk.range }); }
        ends.forEach((e) => { for (let t = 0; t <= tFly; t += 100) this.later(t, () => { const f = t / tFly; this.hitNear(s, sx + (e.x - sx) * f, sz + (e.z - sz) * f, 1.0, mult * 0.5, so, seen); }); });
        this.later(tFly, () => { if (s.dag === dg) { dg.st = "stuck"; ends.forEach((e) => this.hitArea(s, e.x, e.z, 1.9, mult, so)); } });
        let back = false;
        const ret = () => {
          if (back || s.dag !== dg) return; back = true; dg.st = "ret";
          const seen2: Set<Sim>[] = ends.map(() => new Set<Sim>());
          ends.forEach((e, j) => { for (let t = 0; t <= tFly; t += 100) this.later(t, () => { const q = this.playerOf(s); if (!q) return; const f = t / tFly; this.hitNear(s, e.x + (q.x - e.x) * f, e.z + (q.z - e.z) * f, 1.2, mult * Math.min(1, 1.5 / n), so, seen2[j]); }); });   // v4.98.1: a volta soma no máximo 1,5x (antes cada uma das 5 adagas batia com o dano cheio)
          this.later(tFly + 50, () => { if (s.dag === dg) s.dag = undefined; });
        };
        dg.ret = ret;
        this.later(tFly + 2000, ret);
        break;
      }
      case "stab3": {                      // Golpe Poderoso: 3 estocadas para a frente
        for (let n = 0; n < 3; n++) this.later(120 + n * 180, () => { const q = this.playerOf(s); if (!q || q.dead) return; this.hitLine(s, q.x, q.z, ux, uz, sk.range, 1.8, mult, so); });
        break;
      }
      case "nuke": {                         // v3.7.0: área no alvo, em pulsos
        const tx = tgt!.m.x, tz = tgt!.m.z, sk0: any = sk;
        for (let h = 0; h < (sk0.hits || 1); h++) this.later((sk0.delay || 500) + h * (sk0.gap || 300), () => { const q = this.playerOf(s); if (!q || q.dead) return;
          this.hitArea(s, tx, tz, sk.radius, mult, so); });
        break;
      }
      case "wave": {                         // v3.7.0: onda/corte em linha à frente (atravessa tudo)
        const sk0: any = sk;
        this.later(sk0.delay || 250, () => { const q = this.playerOf(s); if (!q || q.dead) return; this.hitLine(s, q.x, q.z, ux, uz, sk.range, sk0.w || 2.4, mult, so);
          if (s.pv && s.pv.mode) for (const f of this.pvp.foes(s)) { const rx = f.m.x - q.x, rz = f.m.z - q.z, t = rx * ux + rz * uz; if (t >= -0.5 && t <= sk.range && Math.abs(rx * uz - rz * ux) <= (sk0.w || 2.4) / 2 + 0.5) this.hit(s, f, mult, so); } });
        break;
      }
      case "pbuff": this.partyBuff(s, sk, i); break;   // v3.7.0: buff/cura em você e no grupo por perto
      case "debuff": {                       // v3.7.0: Correntes Sombrias (prende) / Maldição Sombria (mana e defesa)
        const sk0: any = sk, q0: any = tgt;
        this.later(Math.max(150, flight), () => {
          if (!q0 || !q0.m.alive) return;
          this.hit(s, q0, mult, so);
          if (sk0.ddown) {
            if (q0.pv) { const ts = q0.pv; if (this.pvp.foes(s).includes(q0)) { this.addBuff(ts, "ddown", sk0.ddown, sk0.ddur || 5); this.debuffOn(ts, 16, (sk0.ddur || 5) * 1000); ts.client.send("pdeb", { mp: sk0.mpDrain || 0, ddown: sk0.ddown, dur: sk0.ddur || 5, by: s.c.name, cls: s.c.cls, i }); } }
            else { q0.ddUntil = Date.now() + (sk0.ddur || 5) * 1000; q0.ddV = sk0.ddown; }
          }
        });
        break;
      }
      case "dashBack": case "buff": case "transform": case "heal": for (const k in sk.buffs) this.addBuff(s, k, sk.buffs[k], sk.dur);
        if ((sk as any).grp) this.partyBuff(s, { radius: 17, buffs: (sk as any).grp, dur: sk.dur }, i); if ((sk as any).ward) this.giveWard(s, (sk as any).ward, sk.dur, i); if (sk.type === "heal") this.pvp.onHealSkill(s, sk); break;
    } };
    roda(mult, so);
    if (TK) this.tkExtra(s, i, sk, TK, mult, so, tgt, tvB, ux, uz, hc, roda, { i });
  }

  private basic(s: Sess, m: any) {
    const p = this.playerOf(s); if (!p || p.dead || R.inTown(p.x, p.z)) return;
    const C = R.CLASSES[s.c.cls], now = Date.now(), d = this.stats(s);
    if (this.isPaused(p)) return;
    if (s.c.cls !== "assassino" && now < s.busyUntil - 220) return;
    if (now - s.lastBasic < (900 / (d.atkSpd * (1 + this.buff(s, "aspd")))) * 0.7) return;
    const tgt: Sim | undefined = (s.pv && s.pv.mode && m?.pid) ? (this.pvp.target(s, String(m.pid)) as any) : this.sim.byId.get(Number(m?.tid));
    if (!tgt || !tgt.m.alive || tgt.inst !== p.inst || cx(tgt.m.x) !== cx(p.x) || Math.hypot(tgt.m.x - p.x, tgt.m.z - p.z) > C.range + HIT_SLACK + bodyR(tgt.bs || 1) * 1.2) return;
    s.lastBasic = now; s.busyUntil = now + 260;
    const isP = !!(tgt as any).pv;
    if (s.c.cls === "monge") { const a = s as any; a.foco = now < (a.focoU || 0) ? Math.min(5, a.foco + 1) : 1; a.focoU = now + 5000; this.addBuff(s, "combo", 0.04 * a.foco, 5); }   // v5.1.0: Foco do Monge
    this.broadcast("matk", { by: s.client.sessionId, tid: isP ? 0 : tgt.m.id, ptid: isP ? (tgt as any).sid : undefined }, { except: s.client });
    const flight = Math.max(0.2, Math.hypot(tgt.m.x - p.x, tgt.m.z - p.z)) / 24 * 1000;
    const hi = !isP && (tgt.m.lvl || 0) >= R.BASIC_HI.lv;   // v2.4.1: monstros 130+ (Cidade das Máquinas): básico ×2 e ignora 50% da defesa
    this.later(C.ranged ? flight : 130, () => this.hit(s, tgt, (s.c.cls === "tanque" ? 1.15 : 1) * (hi ? R.BASIC_HI.mult : 1), { basic: true, pierce: hi ? R.BASIC_HI.pierce : 0 }));   // Tanque: ataque básico +15% (o Amp. de gemas só vale para habilidades)
  }

  /* ---------- mensagens ---------- */
  private maintT?: NodeJS.Timeout;
  hunt!: Hunt; ev!: Eventos;
  onCreate() {
    this.autoDispose = false;   // v1.74: o mundo não é recriado quando o último jogador sai (senão chefes como o Dragão Rubro renasciam na hora)
    this.setState(new WorldState());
    MUNDO.st = this.state; patchUnico(this);
    // a cada minuto: anúncios vencidos do leilão voltam por correio; limpa cartas velhas
    this.hunt = new Hunt(this); setTimeout(() => this.hunt.tick(), 3000);   // primeira leva logo depois de criar os monstros
    this.maintT = setInterval(() => { auctionSweep(this); mailSweep(); this.bagSweep(); this.hunt.tick(); playTick(this.sess.values()); }, 60_000); auctionSweep(this);
    this.setPatchRate(50);
    this.sim = new MonsterSim(this.state, {
      hit: (sid, dmg, mid) => { const o = this.sess.get(sid); if (o) o.client.send("mhit", { raw: mid >= R.IV.id0 && mid < R.NW.id0 ? Math.round(dmg * R.ivAtk(o.c.level)) : dmg, id: mid }); },   // v4.71.0: invasão bate conforme o nível
      attack: (mid, x) => this.broadcast("mat", x ? { id: mid, ...x } : { id: mid }),
      slam: (x, z, r, inst, t, c) => this.broadcast("slam", { x, z, r, inst, t, c }),
      wbHit: (sid, s, real) => this.wb && this.wb.hurt(sid, s, real),
      grid: (inst) => this.dg.gridStage(inst),
      dormant: (s) => this.dg.dormant(s),
      walk: (inst, x, z, mg) => this.dg.walk(inst, x, z, mg),
    });
    this.dg = new Dungeons(this); this.tw = new Torre(this);   // v4.68.0: Torre de Brutus
    this.wb = new WorldBosses(this); this.ev = new Eventos(this);
    this.pvp = new Pvp(this);
    this.nw = new NWar(this);
    let nwAt = 0, last = Date.now(), sweepAt = 0, saveAt = 0, dgAt = 0, gmAt = 0, wbAt = 0, ptAt = 0, mvAt = 0;
    let tickErrAt = 0;
    let dbAt = 0;
    this.setSimulationInterval(() => { try {     // v3.0.7: um erro num tick não derruba a sala (antes fechava o servidor e todo mundo caía)
      const now = Date.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
      if (this.clients.length) this.sim.update(dt);
      if (now > dbAt) { dbAt = now + 250; this.debuffTick(now); }   // v3.9.9
      this.clonesTick(now, dt);
      if (now > sweepAt) {
        sweepAt = now + 2000;
        let ch = false;
        for (const [id, d] of this.wd) if (now > d.exp || (d.inst && !this.dg.insts.has(d.inst))) { this.delDrop(id); ch = true; }
        if (ch || this.sess.size) this.pushDrops();
      }
      if (now > gmAt) { gmAt = now + 1000; for (const s of this.sess.values()) if (s.c.gmu && s.c.gmu <= now) { s.c.gmu = 0; this.touch(s); this.sync(s); s.client.send("gmb", { on: 0 }); } }
      if (now > dgAt) { dgAt = now + 1000; this.dg.tick(now); this.tw.tick(now); this.ev.tick(now); }
      if (now > wbAt) { wbAt = now + 1000; if (this.clients.length) this.wb.tick(wbNow()); }
      if (this.sess.size) this.pvp.tick();
      if (now > nwAt) { nwAt = now + 250; this.nw.tick(); }   /* v4.11.0 */
      if (now > saveAt) { saveAt = now + 12_000; for (const s of this.sess.values()) { if (s.partyId && now - (s.c.seen || 0) > 60_000) s.dirty = true; if (s.dirty) this.save(s); } }
      if (now > ptAt) { ptAt = now + 5000; this.partyTick(); }
      if (now > mvAt) { mvAt = now + 100; this.sendMonsters(); }
    } catch (e: any) { const t = Date.now(); if (t > tickErrAt) { tickErrAt = t + 10_000; console.error("[tick] erro:", e && e.stack || e); } } }, 50);

    this.onMessage("move", (client, m) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || p.dead || !Number.isFinite(m?.x) || !Number.isFinite(m?.z)) return;
      const now = Date.now();
      if (s.tpAt && now - s.tpAt < 450) return;                  // mensagens de movimento ainda do lugar antigo (depois de um teleporte)
      s.budget = Math.min(BURST, s.budget + ((now - s.t) / 1000) * RATE);
      s.t = now;
      { const sv = (s as any).sv;   /* v4.21.0: Arena da Sobrevivência — só anda dentro da própria faixa */
        if (sv && p.x > 4500) { const SV = R.SV, cz = sv.z; let x = Math.max(SV.x - SV.H, Math.min(SV.x + SV.H, m.x)), z = Math.max(cz - SV.H, Math.min(cz + SV.H, m.z));
          const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > s.budget) { const k = s.budget / d; x = p.x + dx * k; z = p.z + dz * k; s.budget = 0; client.send("correct", { x, z }); } else s.budget -= d;
          p.x = x; p.z = z; return; }
        if (sv && p.x <= 4500) this.svFree(s); }
      let x = clampX(m.x, p.x), z = clampZ(m.z, p.inst);   // não dá para cruzar de região andando: só pelo portal
      if (p.inst) {
        const I = this.dg.insts.get(p.inst);
        if (I && I.def.rooms) { const q = this.dg.clampMove(I, p.x, p.z, x, z); if (Math.hypot(q.x - x, q.z - z) > 1.2) client.send("correct", { x: q.x, z: q.z }); x = q.x; z = q.z; }   // paredes e portões das salas
        else if (I) z = Math.min(z, this.dg.maxZ(I) - 0.5);                                                                                                                    // portões da cripta
      }
      const fl = !!(s as any).fly && !p.inst && p.x <= 450 && x <= 450;   // v4.8.3: voando (todos os mapas): passa por cima do que é baixo
      if (fl) { if (!R.flyOk(p.x, p.z, x, z, (s as any).flyReg)) { x = p.x; z = p.z; client.send("correct", { x, z }); } else if (R.walkAt(x, z)) (s as any).flyReg = R.regAt(x, z); }
      else if ((s as any).fly) { (s as any).fly = false; p.fy = 0; }
      if (!p.inst && !fl && p.x <= 450 && R.regAt(p.x, p.z) === R.FLY.reg && !R.walkAt(p.x, p.z) && !p.dead) { this.fall(s, p); return; }   // parou de voar em cima do vazio: cai
      if (!fl && !p.inst && p.x <= 450 && x <= 450 && !R.passAt(x, z) && R.passAt(p.x, p.z)) { x = p.x; z = p.z; client.send("correct", { x, z }); }   // v3.0.0: rio, mar, montanha, muro
      if (p.x > 1650 && p.x <= 2600) { const A = R.ARENA, ax = x - A.x, az = z - A.z, ad = Math.hypot(ax, az), lim = A.r - 0.8; if (ad > lim) { x = A.x + (ax / ad) * lim; z = A.z + (az / ad) * lim; client.send("correct", { x, z }); } }   // Arena PK: arena redonda
      if (p.x > 2600) { const q = R.nwMove(p.x, p.z, x, z, this.nw.shut(s)); if (Math.abs(q.x - x) + Math.abs(q.z - z) > 0.05) { x = q.x; z = q.z; client.send("correct", { x, z }); } }   /* v4.11.0: muros e portas de energia */
      else if (p.x > 1650 && R.arenaWallAt(x, z, 0.3)) { const q = R.arenaPush(x, z, 0.45); x = q.x; z = q.z; client.send("correct", { x, z }); }   // v3.2.0: muros da arena
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d > s.budget) {                          // rápido demais: limita e corrige o cliente
        const k = s.budget / d;
        x = p.x + dx * k; z = p.z + dz * k;
        s.budget = 0;
        client.send("correct", { x, z });
      } else s.budget -= d;
      p.x = x; p.z = z;
      if ((s.c as any).rc) { const rr = R.raceStep(s.c, x, z, !!(s as any).fly && !p.dead, Date.now()); if (rr) { for (const sp of rr.spawn) this.addDrop(s, sp.item, p.x, p.z, sp.life); p.level = s.c.level; this.touch(s); this.sync(s); this.res(s, rr.out); } }   // v4.9: corrida aérea (anéis)
    });

    // Ações de economia/inventário: o servidor valida tudo e devolve o resultado (nunca confia no cliente).
    this.onMessage("a", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId);
      if (!s || !p || !m || typeof m.t !== "string" || m.t === "died" || !this.okRate(s, 1)) return;
      if (m.t === "ack") { delete s.c._respec; this.touch(s); return; }
      const near = (n: any) => !!n && cx(n.x) === cx(p.x) && Math.hypot(n.x - p.x, n.z - p.z) <= NPC_REACH;
      const pvm = !!(s.pv && s.pv.mode && (s.pv.mode !== "war" || Date.now() - (s.pv.at || 0) < R.WAR.potWin));   // v1.91: na guerra, regra de poção de PvP só logo depois de lutar com alguém
      if (m.t === "pot" && s.pv && s.pv.mode === "duel") { this.res(s, [{ toast: "⚔️ Duelo (PvP): sem poções de vida e mana" }], false); return; }   // v5.1.0
      R.camCtx(s.c);   // v5.2.0: itens do Caminho
      const r = R.act(s, m, { near, now: Date.now(), potCd: pvm ? R.PVP.potCd : 0 });
      if (pvm && m.t === "pot" && r.ok) this.pvp.onPotion(s, String(m.kind));
      for (const sp of r.spawn) this.addDrop(s, sp.item, p.x, p.z, sp.life);
      p.level = s.c.level; this.touch(s);
      this.sync(s); this.res(s, r.out, r.ok);
      { const f = m.t === "an" && r.ok && r.out.find((o: any) => o.fw); if (f) for (const [id, o] of this.sess) { if (o.bot) continue; const q = this.state.players.get(id); if (q && (q.inst || 0) === (p.inst || 0) && Math.hypot(q.x - p.x, q.z - p.z) < 70) o.client.send("fw", { x: p.x, z: p.z, n: f.fw }); } }   // v4.71.0: fogos
    });
    this.onMessage("rank", async (client, m) => {          // v3.9.0: ranking (nível, poder de ataque, guildas)
      const s = this.S(client); if (!s || !m || !this.okRate(s, 2)) return; const tab = ["lv", "pw", "gd", "ar"].includes(m.tab) ? m.tab : "lv";
      try { client.send("rank", { tab, rows: await rankOf(tab), t: Date.now() }); } catch (e) { console.error("rank", e); client.send("rank", { tab, rows: [], err: 1 }); }
    });
    this.onMessage("ah", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 2)) auctionMsg(this, s, m); });
    this.onMessage("cal", (client, m) => { const s = this.S(client); if (!s || !this.okRate(s, 2)) return; if (m && m.op === "get") calClaim(this, s, () => this.touch(s), () => this.sync(s)); else calSend(s); });
    this.onMessage("mail", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 2)) mailMsg(this, s, m); });
    this.onMessage("g", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 2)) guildMsg(this, s, m); });
    this.onMessage("gans", (client, m) => { const s = this.S(client); if (s && this.okRate(s, 1)) guildAnswer(this, s, m); });
    this.onMessage("dreq", (client, m) => { const s = this.S(client); if (s && m && this.okRate(s, 2)) this.pvp.request(s, m); });          // desafiar para um duelo
    this.onMessage("dans", (client, m) => { const s = this.S(client); if (s && this.okRate(s, 1)) this.pvp.answer(s, m); });             // aceitar / recusar
    this.onMessage("dsurr", (client) => { const s = this.S(client); if (s && this.okRate(s, 1)) this.pvp.surrender(s); });              // desistir do duelo
    this.onMessage("tw", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 1)) this.tw.msg(s, m); });   // v4.68.0: Torre de Brutus
    this.onMessage("sv", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 0.5)) this.svMsg(s, m); });   /* v4.21.0: Arena da Sobrevivência */
    this.onMessage("nw", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 0.5)) this.nw.msg(s, m); });   /* v4.11.0: Guerra das Nações */
    this.onMessage("pdown", (client) => { const s = this.S(client); if (s && this.okRate(s, 1)) this.pvp.down(s); });                   // "minha vida acabou" (PvP)
    this.onMessage("arena", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 2)) this.pvp.arenaMsg(s, m); });
    this.onMessage("tr", (client, m) => { const s = this.S(client); if (s && m && typeof m.op === "string" && this.okRate(s, 1)) tradeMsg(this, s, m); });
    // v2.2.9: montar / desmontar (só a montaria equipada; morto não monta)
    this.onMessage("mnt", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId); if (!s || !p || !this.okRate(s, 1)) return;
      if ((s as any).fly && m && m.on) return;   // v4.8.2: voando não monta
      const id = m && m.on && !p.dead && s.c.mtq && R.MTS[s.c.mtq.id] ? String(s.c.mtq.id) : ""; if (p.mt !== id) p.mt = id;
    });
    this.onMessage("cast", (client, m) => { const s = this.S(client); if (!s || !this.okRate(s, 0.5)) return; if ((s as any).fly) return;   // v4.8.6: voando não ataca nem usa habilidade
      // v2.3.2: guerreiro 40% mais lento — os atrasos dos golpes (later) também são esticados
      const K = (R as any).skSlow ? (R as any).skSlow(s.c.cls) : 1; if (K === 1) { this.cast(s, m); return; }
      const self = this as any, L0 = self.later; self.later = (ms: number, fn: () => void) => L0.call(this, ms * K, fn);
      try { this.cast(s, m); } finally { self.later = L0; } });
    this.onMessage("atk", (client, m) => { const s = this.S(client); if (s && !(s as any).fly && this.okRate(s, 0.5)) this.basic(s, m); });   // v4.8.6: voando não ataca (monstros nem jogadores)
    this.onMessage("pick", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId);
      if (!s || !p || p.dead || !this.okRate(s, 1)) return;
      if (this.isPaused(p)) return;
      const d = this.wd.get(Number(m?.id)); if (!d || d.inst !== (p.inst || 0) || cx(d.x) !== cx(p.x)) return;
      if (Math.hypot(d.x - p.x, d.z - p.z) > PICK_REACH) return;
      if (!this.canPick(d, s)) return this.res(s, [{ toast: '🔒 Item de outro jogador.' }], false);
      const c = s.c, it = d.item, id = Number(m.id);
      let out: any[];
      if (it.k === "gold") { c.gold += it.n; out = [{ sfx: "coin" }, { float: { t: "+" + it.n + " 💰", c: "#ffe28a" } }]; }
      else {
        if (!R.canAdd(c.inv, it)) return this.res(s, [{ toast: "Mochila cheia!" }], false);
        const label = R.nm(it) + (it.n > 1 ? " ×" + it.n : "");
        R.addItem(c.inv, it);
        out = [{ sfx: it.k === "tix" || it.k === "pet" ? "rare" : "pickup" }, { log: `${it.k === "tix" ? "🎟️ " : it.k === "pet" ? "🐾 " : ""}Você obteve <b style="color:${it.k === "eq" ? R.RAR[it.rar].c : it.k === "pet" ? R.PRAR[R.PETS[it.id].rar].c : it.k === "tix" ? "#ffd24a" : "#fff"}">${label}</b>` }];
      }
      this.delDrop(id); this.pushRel(d);
      this.touch(s); this.sync(s); this.res(s, out);
    });

    this.onMessage("died", (client) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId);
      if (!s || !p || p.dead) return;
      p.dead = true; s.fkU = 0; p.mt = ""; (s as any).dbu = null; p.db = 0; (s as any).fly = false; p.fy = 0;   // v3.9.9: morto não tem debuff
      if (s.pv && s.pv.mode && this.pvp.onDied(s)) return;          // PvP: sem penalidade de morte (na Cidade das Máquinas só se um inimigo te derrubou)
      if (p.inst && this.dg.insts.get(p.inst)?.def.torre) return;          // v4.68.0: na torre gasta uma vida do grupo, não XP
      const r = R.act(s, { t: "died" }, { now: Date.now() });
      this.touch(s); this.sync(s); this.res(s, r.out);
    });

    this.onMessage("recall", (client) => {       // teleporte para a cidade mais próxima (sem aceitar coordenadas do cliente)
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || p.dead) return;
      if (this.nw.inMatch(client.sessionId)) { this.sysTo(s, "⚔️ Na Guerra das Nações não há retorno: use o botão Sair da guerra."); return; }
      if (s.pv && s.pv.mode === "war") { if (Date.now() - (s.pv.at || 0) < 10_000) { this.sysTo(s, "Você está em combate com outro jogador: espere alguns segundos para retornar."); return; } }
      else if (s.pv && s.pv.mode) { this.sysTo(s, "O retorno não funciona durante um duelo ou na Arena PK."); return; }
      if (p.inst) { this.sysTo(s, "O retorno não funciona dentro da dungeon. Use o portal de saída."); return; }
      if (Date.now() < ((s as any).noRecallUntil || 0)) { this.sysTo(s, "🧰 Maldição do baú: você não pode voltar para a cidade agora."); return; }
      const now = Date.now();
      if (now - s.lastRecall < 10_000) return;
      s.lastRecall = now;
      const t = R.townFor(p.x, p.z);   // v4.8: cidade do próprio mapa
      p.x = t.x; p.z = t.z; s.budget = BURST; s.t = now;
    });

    this.onMessage("portal", (client, m) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      const g = PORTALS[String(m?.id)];
      if (!p || !s || !g || p.dead || p.inst || (s.pv && s.pv.mode && s.pv.mode !== "war")) return;
      const now = Date.now();
      if (now - s.lastPortal < 1500) return;
      if (Math.hypot(p.x - g.x, p.z - g.z) > 9) return;
      if (s.c.level < g.minLevel) { client.send("chat", { kind: "sys", text: `O portal só abre a partir do nível ${g.minLevel}.` }); return; }
      if (g.nat && !s.c.nat) { client.send("chat", { kind: "sys", text: "O portal da Cidade das Máquinas só abre para quem jurou lealdade a uma nação. Fale com o Arauto das Nações." }); return; }
      s.lastPortal = now;
      const to = (g.toN && g.toN[s.c.nat]) || g.to;
      p.x = to.x; p.z = to.z; s.budget = BURST; s.t = s.tpAt = now;
    });

    /* v4.8.2: VOO — duplo toque no espaço e segura (cliente). Só com asas equipadas, a pé, fora de calabouço e no Arquipélago Celeste. */
    this.onMessage("fly", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId); if (!s || !p || !this.okRate(s, 1)) return;
      if (m && m.on) { if (p.dead || p.inst || p.x > 450 || p.mt || !(s.c as any).wg) { client.send("fly", { on: 0 }); return; } (s as any).fly = true; (s as any).flyReg = R.regAt(p.x, p.z); p.fy = 1; return; }
      (s as any).fly = false; p.fy = 0;
      if (!p.dead && !p.inst && p.x <= 450 && !R.passAt(p.x, p.z)) { if (R.regAt(p.x, p.z) === R.FLY.reg) this.fall(s, p); else { const q = R.nearWalk(p.x, p.z, 1) || R.townFor(p.x, p.z); p.x = q.x; p.z = q.z; s.budget = BURST; s.t = Date.now(); client.send("correct", { x: q.x, z: q.z }); } }   // v4.8.3: fora do Arquipélago só pousa no chão mais perto
    });

    this.onMessage("revive", (client) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || (s.pv && s.pv.mode === "arena") || this.nw.inMatch(client.sessionId)) return;            // na Arena (e na Guerra das Nações) o servidor reaparece o jogador sozinho
      const now = Date.now();
      if (now - s.lastRevive < 3_000) return;
      if (s.pv && s.pv.mode === "war") { if (s.pv.rs) return; s.lastRevive = now; this.pvp.warRevive(s); return; }   // v1.91: renasce na base da nação
      s.lastRevive = now; p.dead = false;
      if (p.inst) { const I = this.dg.insts.get(p.inst); if (I) { const st = this.dg.startOf(I.def); p.x = st.x; p.z = st.z; s.budget = BURST; s.t = now; if (I.def.torre) this.tw.revived(s, I); return; } }
      const t = (R.regAt(p.x, p.z) === R.FLY.reg && !R.walkAt(p.x, p.z) && R.nearWalk(p.x, p.z)) || R.townFor(p.x, p.z);   // v4.8.2: caiu do Arquipélago = ilha mais perto • v4.8: cidade do próprio mapa
      p.x = t.x; p.z = t.z; s.budget = BURST; s.t = now;
    });

    /* ---- dungeon ---- */
    this.onMessage("dgenter", (client, m) => {
      const s = this.S(client); if (!s || !this.okRate(s, 2)) return;
      const p = this.playerOf(s); if (!p || p.dead) return;
      if (s.pv && s.pv.mode && s.pv.mode !== "war") return void this.res(s, [{ toast: "Termine o duelo (ou saia da Arena PK) antes de entrar em um calabouço." }], false);
      if (s.pv && s.pv.mode === "war" && Date.now() - (s.pv.at || 0) < 8000) return void this.res(s, [{ toast: "Você está em combate com outro jogador: espere alguns segundos." }], false);
      const err = this.dg.enter(s, String(m?.id), Number(m?.lv) || 1);
      if (err) this.res(s, [{ toast: err }], false); else { this.touch(s); this.sync(s); const pt = this.partyOf(s); if (pt) this.sendParty(pt); }
    });
    /* v4.0.0: ouro guardado no Baú do Aventureiro — é da CONTA (qualquer personagem deposita e retira). Tudo atômico no banco. */
    this.onMessage("sgold", async (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId); if (!s || !p || !m || !this.okRate(s, 1)) return;
      const say = (txt: string, ok = false) => client.send("sgold", { v: s.sgold ?? 0, msg: txt, ok: ok ? 1 : 0 });
      try {
        if (m.op === "get") { const r = await pool.query("select sgold from accounts where id=$1", [s.acc.id]); s.sgold = Number(r.rows[0]?.sgold || 0); return say(""); }
        const bau = R.NPCS.some((n: any) => n.tabs && n.tabs.includes("bau") && cx(n.x) === cx(p.x) && Math.hypot(n.x - p.x, n.z - p.z) <= NPC_REACH); if (!bau) return say("Chegue perto do Baú do Aventureiro.");
        if (s.c.gm) return say("Personagens GM não usam o cofre do baú.");
        const n = Math.floor(Number(m.n)); if (!Number.isFinite(n) || n < 1) return say("Informe uma quantia de ouro.");
        if (m.op === "dep") {
          if (n > s.c.gold) return say("Você não tem esse ouro.");
          s.c.gold -= n; this.touch(s);
          try { const r = await pool.query("update accounts set sgold=sgold+$2 where id=$1 returning sgold", [s.acc.id, n]); s.sgold = Number(r.rows[0].sgold); }
          catch (e) { s.c.gold += n; throw e; }
          await this.save(s); this.sync(s); this.res(s, [{ sfx: "coin" }, { log: `<span style="color:#ffe28a">📦 Você guardou ${n.toLocaleString("pt-BR")} 💰 no Baú do Aventureiro.</span>` }]); return say("", true);
        }
        if (m.op === "wd") {
          if (s.c.gold + n > R.GOLD_MAX) return say("Ouro demais na mochila.");
          const r = await pool.query("update accounts set sgold=sgold-$2 where id=$1 and sgold>=$2 returning sgold", [s.acc.id, n]);
          if (!r.rowCount) { const q = await pool.query("select sgold from accounts where id=$1", [s.acc.id]); s.sgold = Number(q.rows[0]?.sgold || 0); return say("O baú não tem esse ouro."); }
          s.sgold = Number(r.rows[0].sgold); s.c.gold += n; this.touch(s);
          await this.save(s); this.sync(s); this.res(s, [{ sfx: "coin" }, { log: `<span style="color:#ffe28a">📦 Você retirou ${n.toLocaleString("pt-BR")} 💰 do Baú do Aventureiro.</span>` }]); return say("", true);
        }
      } catch (e) { console.error("sgold", e); say("Erro no baú. Tente de novo."); }
    });
    this.onMessage("dgexit", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId); if (!s || !p || !p.inst) return;
      const I = this.dg.insts.get(p.inst);
      const ports = I ? R.dgPorts(I.def) : null;
      const atEnd = !!(I && ports && I.done && Math.hypot(p.x - ports.b.x, p.z - ports.b.z) <= 14);
      if (!m?.btn && I && ports && Math.hypot(p.x - ports.a.x, p.z - ports.a.z) > 14 && !atEnd) { this.res(s, [{ toast: I.done ? "Vá até o portal de saída, no fim da dungeon." : "Vá até o portal de saída, no começo da dungeon." }], false); return; }
      this.dg.leave(s, true, atEnd); this.touch(s); this.sync(s);
      if (!(I && I.def.torre)) this.res(s, [{ log: atEnd ? '<span style="color:#9fe7b0">🏆 Você concluiu a dungeon e saiu pelo portal.</span>' : '<span style="color:#9fe7b0">🚪 Você saiu da dungeon. Seu ingresso continua válido por <b>3 minutos</b> — volte pelo portal da dungeon para continuar (em grupo, enquanto alguém ainda estiver lá dentro).</span>' }]);
      const pt = this.partyOf(s); if (pt) this.sendParty(pt);
    });
    this.onMessage("dgpause", (client, m) => {
      const s = this.S(client); if (!s || !this.okRate(s, 2)) return;
      const err = this.dg.pause(s, !!m?.on); if (err) this.res(s, [{ toast: err }], false);
    });
    this.onMessage("dgtalk", (client, m) => { const s = this.S(client); if (s && this.okRate(s, 1)) this.dg.talk(s, String(m?.id)); });

    /* ---- grupos ---- */
    // Buff do GM: só personagens de conta GM. Modos: self | id (jogador clicado) | near (raio) | all (todos do mapa)
    this.onMessage("ward", (client, m) => { const s = this.sess.get(client.sessionId); if (!s || !s.ward) return; const v = Number(m?.v); if (Number.isFinite(v)) s.ward.v = Math.max(0, Math.min(s.ward.v, v)); });   // o cliente avisa quanto sobrou depois de dano de monstros
    this.onMessage("gmbuff", (client, m) => {
      const s = this.S(client), p = this.state.players.get(client.sessionId);
      if (!s || !p || !s.c.gm || !this.okRate(s, 1)) return;
      const mode = String(m?.mode || "id"), rad = Math.max(1, Math.min(60, Number(m?.r) || 30));
      const targets: Sess[] = [];
      for (const [sid, t] of this.sess) {
        const q = this.state.players.get(sid); if (!q) continue;
        const ok = mode === "self" ? sid === client.sessionId : mode === "id" ? sid === String(m?.id) : mode === "near" ? q.inst === p.inst && Math.hypot(q.x - p.x, q.z - p.z) <= rad : mode === "all" ? true : false;
        if (ok) targets.push(t);
      }
      const until = Date.now() + 5 * 60_000;
      for (const t of targets) { t.c.gmu = until; this.touch(t); this.sync(t); t.client.send("gmb", { on: 1, until, by: s.c.name }); }
      s.client.send("res", { ok: true, out: [{ toast: targets.length ? "✨ Buff do GM aplicado em " + targets.length + " jogador(es) por 5 min" : "Nenhum jogador encontrado" }] });
    });
    // v4.99.0: GM fala com TODOS os jogadores: letras grandes no meio da tela
    this.onMessage("gmsay", (client, m) => {
      const s = this.S(client); if (!s || !s.c.gm || !this.okRate(s, 2)) return;
      this.gmSay(s, m?.t, Number(m?.s));
    });
    // v4.99.0: GM vê quem já jogou: nível, último acesso e tempo de jogo
    this.onMessage("gmpl", (client, m) => {
      const s = this.S(client); if (!s || !s.c.gm || !this.okRate(s, 2)) return;
      const on = new Set<number>(); for (const o of this.sess.values()) if (!o.bot) on.add(o.acc.id);
      gmPlayers(on, m).then((r) => { if (this.sess.get(client.sessionId) === s) client.send("gmpl", r); }).catch((e) => { console.error("[gmpl]", e); client.send("gmpl", { err: 1 }); });
    });
    // GM: teletransporte pelo minimapa (só no mundo aberto e dentro da região atual)
    this.onMessage("gmtp", (client, m) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || !s.c.gm || p.inst || R.arenaIn(p.x) || !Number.isFinite(m?.x) || !Number.isFinite(m?.z)) return;
      let x = clampX(m.x, p.x), z = clamp(m.z);
      if (x < 450 && !W.walk(x, z)) {   // v3.0.2: caiu em água, muro ou árvore → o ponto andável mais perto
        let best: any = null;
        for (let r = 2; r <= 40 && !best; r += 2) for (let a = 0; a < 6.283; a += 0.25) { const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (W.walk(qx, qz)) { best = { x: qx, z: qz }; break; } }
        if (!best) return; x = best.x; z = best.z;
      }
      p.x = x; p.z = z; s.budget = BURST; s.t = Date.now();
      client.send("correct", { x, z });
    });
    BOTS.missaoDe = (sid, tipo) => { const o = this.sess.get(sid); if (!o || o.bot || !o.c || !o.c.quests) return false; const st = o.c.quests; for (const id in st) if (st[id] && !st[id].done) { const q = R.QUESTS.find((x: any) => x.id === id); if (q && q.tg === tipo && st[id].n < q.qty) return true; } return false; };   // v4.61.0
    // v2.5.0: bots — cada personagem GM lança/retira o seu esquadrão de 6 bots (somem sozinhos em 2 h)
    this.onMessage("bot", (client, m) => {
      const s = this.S(client); if (!s || !s.c.gm || !this.okRate(s, 2)) return;
      const op = String(m?.op || ""), faixa = /^[abcs]$/.test(String(m?.f || "")) ? String(m.f) : "";   // v4.45.0: faixa de nível
      if (op === "on") { BOTS.launch(s.charId, s.c.name, false, undefined, faixa).then((t) => { this.sysTo(s, t); if (this.sess.get(client.sessionId) === s) client.send("botst", BOTS.status(s.charId)); }).catch(() => {}); client.send("botst", { ...BOTS.status(s.charId), busy: 1 }); return; }
      if (op === "allon") {   // v3.1.1: lança o esquadrão de cada personagem GM desta conta (7 GMs × 10 = 70 bots)
        (async () => {
          const r = await pool.query("select id, name from characters where account_id=$1 and coalesce((data->>'gm')::int,0)=1 order by id", [s.acc.id]);
          let ok = 0, ja = 0; const err: string[] = [];
          for (const row of r.rows) { const id = String(row.id); if (BOTS.has(id)) { ja++; continue; } const t = await BOTS.launch(id, row.name || "GM", true, undefined, faixa); if (BOTS.has(id)) ok++; else err.push(t); }
          this.sysTo(s, `🤖 Esquadrões lançados: ${ok}${ja ? ` (${ja} já estavam no jogo)` : ""}. Os bots estão entrando todos juntos (leva uns 10 segundos).${err.length ? ` (${err.length} não ${err.length > 1 ? "puderam" : "pôde"}: ${err[0].replace(/^🤖 /, "")})` : ""}`);
          if (this.sess.get(client.sessionId) === s) client.send("botst", BOTS.status(s.charId));
        })().catch((e) => { console.error("[bots] lançar todos", e); }); client.send("botst", { ...BOTS.status(s.charId), busy: 1 }); return; }
      if (op === "set") {   // v4.11.7: quantidade exata de bots no servidor (0 a 70)
        const n = Number(m?.n);
        (async () => {
          const r = await pool.query("select id, name from characters where account_id=$1 and coalesce((data->>'gm')::int,0)=1 order by id", [s.acc.id]);
          const gms = r.rows.map((x: any) => ({ id: String(x.id), name: x.name || "GM" })); if (!gms.some((g: any) => g.id === s.charId)) gms.unshift({ id: s.charId, name: s.c.name });
          const t = await BOTS.setTotal(n, gms, faixa); this.sysTo(s, t); if (this.sess.get(client.sessionId) === s) client.send("botst", BOTS.status(s.charId));
        })().catch((e) => console.error("[bots] quantidade", e)); client.send("botst", { ...BOTS.status(s.charId), busy: 1 }); return;
      }
      if (op === "off") { BOTS.stop(s.charId, "GM"); this.sysTo(s, "🤖 Seus bots saíram do mundo."); }
      if (op === "all") { const n = BOTS.count(); BOTS.stopAll("GM " + s.c.name); this.sysTo(s, `🤖 Todos os bots saíram do mundo (${n}).`); client.send("botst", BOTS.status(s.charId)); }   // v3.0.3: retira os bots de todos os GMs
      if (op === "who") {   // v2.6.3: lista de quem está online (só GM), marcando os bots
        const RG: Record<number, string> = { 0: "Aurora", 300: "Solara", [-300]: "Nevasca", [-600]: "Vulcânia", [-900]: "Máquinas", 1200: "Praia", 1800: "Arena PK", 600: "Calabouço" };
        const L: any[] = [];
        for (const [sid, o] of this.sess) { const p = this.state.players.get(sid), c = o.c; if (!c) continue; const bot = String(o.acc && o.acc.username || "").startsWith("#bot_");
          const x = p ? p.x : 0, rg = p && p.inst ? "Calabouço" : RG[R.regAt(x, p ? p.z : 0)] || "?";
          L.push({ n: c.name, c: c.cls, l: c.level, r: rg, nt: c.nat || 0, gm: c.gm ? 1 : 0, b: bot ? 1 : 0, o: bot ? BOTS.ownerOf(o.charId) : "", d: p && p.dead ? 1 : 0 }); }
        L.sort((a, b) => a.b - b.b || b.l - a.l || a.n.localeCompare(b.n));
        client.send("gmwho", { L, t: Date.now() }); return;
      }
      client.send("botst", BOTS.status(s.charId));
    });
    this.onMessage("fmend", (client) => {      // v4.51.0: Druida saiu da forma antes do tempo (montou ou caiu)
      const s = this.sess.get(client.sessionId); if (!s || s.c.cls !== "druida" || Date.now() >= (s.fkU || 0)) return;
      s.fkU = 0; for (const k of ["haste", "aspd", "crit", "evade", "shield", "dmg", "flat", "defdmg"]) delete s.buffs[k];
    });
    this.onMessage("hp", (client, m) => {      // vida informada pelo cliente: usada só nas barras do grupo
      const p = this.state.players.get(client.sessionId);
      if (!p || !Number.isFinite(m?.hp) || !Number.isFinite(m?.max)) return;
      const mx = Math.max(1, Math.min(4_000_000, Math.round(m.max))), hp = Math.max(0, Math.min(mx, Math.round(m.hp)));
      if (p.hp !== hp) p.hp = hp; if (p.mhp !== mx) p.mhp = mx;
    });
    this.onMessage("pinvite", (client, m) => {
      const s = this.S(client); if (!s || !this.okRate(s, 2)) return;
      const t = this.findByName(String(m?.name || ""));
      if (!t) return this.sysTo(s, `Jogador "${String(m?.name || "").slice(0, 16)}" não está online.`);
      if (t === s) return;
      const pt = this.partyOf(s);
      if (pt && pt.leader !== client.sessionId) return this.sysTo(s, "Só o líder do grupo pode convidar.");
      if (pt && pt.members.length + pt.off.length >= 6) return this.sysTo(s, "O grupo está cheio (6 jogadores).");
      if (t.partyId) return this.sysTo(s, "Esse jogador já está em um grupo.");
      this.invites.set(t.client.sessionId, { from: client.sessionId, until: Date.now() + 30_000 });
      t.client.send("pinv", { from: this.state.players.get(client.sessionId)?.name });
      this.sysTo(s, `Convite enviado para ${this.state.players.get(t.client.sessionId)?.name}.`);
    });
    this.onMessage("pans", (client, m) => {
      const s = this.S(client), iv = this.invites.get(client.sessionId); this.invites.delete(client.sessionId);
      if (!s || !iv || Date.now() > iv.until) return;
      const f = this.sess.get(iv.from); if (!f) return this.sysTo(s, "Quem convidou saiu do jogo.");
      if (!m?.ok) return this.sysTo(f, `${this.state.players.get(client.sessionId)?.name} recusou o convite.`);
      if (s.partyId) return;
      let pt = this.partyOf(f);
      if (!pt) { pt = { id: ++this.partySeq, key: this.newPartyKey(), leader: iv.from, members: [iv.from], off: [] }; this.parties.set(pt.id, pt); f.partyId = pt.id; }
      if (pt.members.length + pt.off.length >= 6) return this.sysTo(s, "O grupo está cheio.");
      pt.members.push(client.sessionId); s.partyId = pt.id;
      const nm = this.state.players.get(client.sessionId)?.name;
      for (const sid of pt.members) this.sysTo(this.sess.get(sid), `${nm} entrou no grupo.`);
      this.sendParty(pt);
    });
    this.onMessage("pleave", (client) => this.partyLeave(client.sessionId));
    this.onMessage("pkick", (client, m) => {
      const s = this.S(client); const pt = s && this.partyOf(s); if (!s || !pt || pt.leader !== client.sessionId) return;
      const nm = String(m?.name || ""), oi = pt.off.findIndex((o) => o.n.toLowerCase() === nm.toLowerCase());
      if (oi >= 0) { const o = pt.off.splice(oi, 1)[0]; for (const x of pt.members) this.sysTo(this.sess.get(x), `${o.n} foi removido do grupo.`); if (pt.members.length + pt.off.length < 2) { this.partyLeave(client.sessionId, ""); return; } this.sendParty(pt); return; }
      const t = this.findByName(nm); if (!t || t === s || t.partyId !== pt.id) return;
      this.sysTo(t, "Você foi removido do grupo."); this.partyLeave(t.client.sessionId, `${this.state.players.get(t.client.sessionId)?.name} foi removido do grupo.`);
    });

    // v4.4.2: dança sem mensagem no chat — só avisa os outros jogadores qual animação tocar
    // v4.5.0: ver o equipamento de outro jogador (se ele não escondeu)
    this.onMessage("insp", (client, m) => {
      const s = this.S(client); if (!s || !this.okRate(s, 2)) return;
      const t = this.findByName(String(m?.name || "").slice(0, 24)); if (!t || !t.c) return client.send("insp", { name: String(m?.name || "").slice(0, 24), off: 1 });
      const c = t.c, gm = (c as any).gm && !s.c.gm;
      if (((c as any).eqh || gm) && t !== s) return client.send("insp", { name: c.name, hid: 1 });   // escondido (ou GM)
      let d: any = {}; try { d = this.stats(t); } catch (e) { }
      const K = ["dmg", "def", "maxHp", "maxMp", "crit", "critMul", "critCap", "dodge", "pen", "acc", "add", "atkSpd", "drate", "rdmg", "rcrit", "rcdmg", "ampPts"];
      const ds: any = {}; for (const k of K) if (typeof d[k] === "number") ds[k] = d[k];
      const p = this.state.players.get(t.client.sessionId);
      client.send("insp", { name: c.name, cls: c.cls, fem: !!(c as any).fem, level: c.level, gt: p ? (p as any).gt || "" : "", eq: c.eq, wg: (c as any).wg || null, d: ds });
    });
    this.onMessage("emo", (client, m) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || !m || !["dance", "dzombie", "dcheer", "dfold"].includes(m.k) || !this.okRate(s, 1)) return;
      this.broadcast("emo", { from: p.name, k: m.k }, { except: client });
    });
    this.onMessage("chat", (client, m) => {
      const p = this.state.players.get(client.sessionId), s = this.S(client);
      if (!p || !s || typeof m?.text !== "string") return;
      const now = Date.now();
      if (now - s.lastChat < 700) return;
      s.lastChat = now;
      const text = m.text.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);
      if (!text) return;
      { const gw = /^\/guerra(?:\s+(\S+))?$/i.exec(text); if (gw) { if (!s.c.gm) return; this.nw.gm(s, String(gw[1] || "").toLowerCase()); return; } }   /* v4.11.0 */
      { const ge = /^\/evento(?:\s+(\S+))?$/i.exec(text); if (ge) { if (!s.c.gm) return; this.sysTo(s, this.ev.force(String(ge[1] || "").toLowerCase().replace("ã", "a"))); return; } }   /* v4.71.0 */
      { const ga = /^\/aviso(?:\s+(.+))?$/i.exec(text); if (ga) { if (!s.c.gm) return; if (!ga[1]) this.sysTo(s, "Use: /aviso mensagem"); else this.gmSay(s, ga[1], 0); return; } }   /* v4.99.0: aviso grande na tela de todos */
      const gb = /^\/chefe(?:\s+(\S+))?$/i.exec(text);                // GM: invoca um chefe de mundo na hora (teste/evento)
      if (gb) {
        if (!s.c.gm) return;
        const key: Record<string, string> = { aurora: "wb_a", gosma: "wb_a", solara: "wb_s", escorpiao: "wb_s", nevasca: "wb_n", wendigo: "wb_n" };
        const id = key[String(gb[1] || "").toLowerCase()];
        if (!id) return client.send("chat", { kind: "sys", text: "Use: /chefe aurora | solara | nevasca" });
        if (!this.wb.force(id)) client.send("chat", { kind: "sys", text: "Esse chefe já está em luta." });
        return;
      }
      const gd = /^\/diamantes\s+(\S+)\s+(-?\d+)$/i.exec(text);       // v1.82: GM dá (ou tira, com número negativo) diamantes de um jogador online
      if (gd || /^\/diamantes\b/i.test(text)) {
        if (!s.c.gm) return;
        if (!gd) return client.send("chat", { kind: "sys", text: "Use: /diamantes NomeDoJogador 500   (negativo para tirar)" });
        const t = this.findByName(gd[1]); if (!t) return client.send("chat", { kind: "sys", text: `Jogador "${gd[1].slice(0, 16)}" não está online.` });
        const q = Math.trunc(Number(gd[2])), before = t.c.dia || 0;
        t.c.dia = Math.max(0, Math.min(R.DIA_MAX, before + q)); this.touch(t); this.sync(t);
        client.send("chat", { kind: "sys", text: `💎 ${t.c.name}: ${before} → ${t.c.dia} diamantes.` });
        if (t !== s && t.c.dia > before) t.client.send("chat", { kind: "sys", text: `💎 Você recebeu ${t.c.dia - before} diamantes!` });
        return;
      }
      if (this.pvp.chat(s, text)) return;                               // /duelo on|off, /desistir
      if (guildChat(s, text)) return;                                  // /g, /gl ou /guilda: chat da guilda
      const g = /^\/p\s+([\s\S]+)$/i.exec(text);
      if (g) {
        const pt = this.partyOf(s); if (!pt) return client.send("chat", { kind: "sys", text: "Você não está em um grupo." });
        for (const sid of pt.members) this.sess.get(sid)?.client.send("chat", { kind: "p", from: p.name, text: g[1] });
        return;
      }
      const w = /^\/w\s+(\S+)\s+([\s\S]+)$/i.exec(text);
      if (w) {
        const target = this.clients.find((c) => this.state.players.get(c.sessionId)?.name.toLowerCase() === w[1].toLowerCase());
        if (!target) return client.send("chat", { kind: "sys", text: `Jogador "${w[1]}" não está online.` });
        const msg = { kind: "w", from: p.name, text: w[2] };
        target.send("chat", msg);
        if (target !== client) client.send("chat", { ...msg, from: `para ${w[1]}` });
        return;
      }
      this.broadcast("chat", { kind: "g", from: p.name, text });
    });
  }

  /** v4.99.0: aviso do GM em letras grandes para todos os jogadores conectados. */
  private gmSay(s: Sess, txt: any, seg: number) {
    const t = gmFala(txt); if (!t) return;
    const ms = Math.round(Math.max(4, Math.min(30, seg || Math.max(6, 4 + t.length * 0.07))) * 1000); let n = 0;
    for (const o of this.sess.values()) if (!o.bot) { o.client.send("gmsay", { t, ms, by: s.c.name }); n++; }
    this.sysTo(s, `📢 Aviso enviado para ${n} jogador${n === 1 ? "" : "es"}.`);
  }

  async onAuth(_c: Client, options: any) {
    const acc = verifyToken(options?.token);
    if (!acc) throw new ServerError(401, "Sessão inválida.");
    const c = await loadCharacter(acc.id, String(options?.charId || ""));
    if (!c) throw new ServerError(404, "Personagem não encontrado.");
    if (!c.name) throw new ServerError(403, "Escolha um nome para este personagem antes de entrar.");
    if (!R.lkOk(c.lk)) throw new ServerError(403, "Personalize o visual deste personagem antes de entrar.");   // v1.95
    if (!c.gm && R.lkGMHair(c.lk)) c.lk = R.lkNoGM(c.lk);   // v4.6.0: cabelo em teste só no GM
    { const o = R.lkParse(c.lk); if (o && ((R.LOOK.x.off || {}).h || []).includes(o.h)) c.lk = R.lkFix(c.lk, !!c.fem) || c.lk; }   // v4.6.2: cabelo tirado (arquivo apagado) vira o cabelo 2
    const stash = await loadStash(acc.id);
    const xb = await bagExp(acc.id); c.xbag = xb; if (await bagApply(acc.id, xb, c.inv, stash, c.name)) { await saveChar(acc.id, c); await saveStash(acc.id, stash); }   // v3.6.8: abas temporárias
    return { acc, c, stash };
  }

  onJoin(client: Client, options: any, authData?: any) {
    const a = authData as { acc: AuthUser; c: any; stash: any[] };
    for (const [sid, o] of this.sess)            // uma sessão por conta
      if (o.acc.id === a.acc.id) { this.clients.find((cl) => cl.sessionId === sid)?.leave(4001); }
    const c = a.c, p = new Player();
    p.name = c.name; p.cls = c.cls; p.level = c.level; p.fm = c.fem ? 1 : 0;
    const pos = c.pos && Number.isFinite(c.pos.x) && Number.isFinite(c.pos.z) ? c.pos : { x: Number.isFinite(options?.x) ? options.x : 0, z: Number.isFinite(options?.z) ? options.z : 5 };
    if (pos.x > 1650) { pos.x = TOWNS[0].x; pos.z = TOWNS[0].z; }
    if (c.nwb) delete c.nwb;   /* v4.11.0: bênção da guerra não sai da partida */   // caiu dentro da Arena PK (queda do servidor etc.): volta para Aurora
    if (pos.x <= 450 && (c.wv || 0) < 3) {                       // v3.0.0: posição do mapa antigo → cidade da mesma região no mapa novo
      const old = pos.x < -750 ? -900 : pos.x < -450 ? -600 : pos.x < -150 ? -300 : pos.x > 150 ? 300 : 0, C = W.cityOf(old); pos.x = C.sp[0]; pos.z = C.sp[1]; }
    c.wv = 3;
    p.x = clampX(pos.x, pos.x); p.z = clampZ(pos.z, pos.x > 450 ? 1 : 0);
    if (p.x <= 450 && !R.walkAt(p.x, p.z)) { const t = R.townFor(p.x, p.z); /* v4.8: cidade do próprio mapa */ p.x = t.x; p.z = t.z; }
    this.state.players.set(client.sessionId, p);
    const now = Date.now();
    const s: Sess = { client, acc: a.acc, charId: c.id, c, stash: a.stash, t: now, budget: BURST, lastChat: 0, lastRecall: 0, lastPortal: 0, lastRevive: 0,
      dirty: true, saving: false, d: null, tokens: 30, tokT: now, cd: Array(R.SK_MAX || 16).fill(0), lastBasic: 0, buffs: {}, cst: 0, cstAt: 0, lastSkill: -1, lastSkillAt: 0, seen: new Set(), busyUntil: 0, partyId: 0 };
    if (!String(a.acc.username || "").startsWith("#bot_")) redeJogador(client);
    if (String(a.acc.username || "").startsWith("#bot_")) { s.bot = true; { const cr = client as any, raw0 = cr.raw.bind(cr); cr.bot = true; cr.raw = (d: any, o?: any, cb?: any) => { if (d && d[0] === 14) return; raw0(d, o, cb); }; }   /* v5.8.1: bot não recebe o estado pela rede (lê MUNDO.st) */ const snd = client.send.bind(client) as any; (client as any).send = (t: any, m?: any, o?: any) => { if (typeof t !== "string" || WorldRoom.BOT_T.has(t)) snd(t, m, o); }; }   // v4.45.0
    s.pt0 = now;
    this.sess.set(client.sessionId, s);
    mailNotify(this, s.acc.id);
    calSend(s);
    if (p.x > 450) {                                            // estava numa dungeon: volta para a instância se ainda estiver no prazo
      const I = c.run ? this.dg.insts.get(c.run.inst) : undefined;
      if (I && !I.closed && !I.paused && (!c.run.until || Date.now() < c.run.until || (I.grp && I.members.size > 0))) {
        I.members.add(client.sessionId); I.emptySince = 0; delete c.run.until; p.inst = I.id; this.dg.place(I, p);
        client.send("dgenter", { id: I.def.id, inst: I.id, cx: I.def.cx, x: p.x, z: p.z }); this.dg.sendState(I, client.sessionId);
      } else { const e = this.dg.entryOf(R.DUNGEONS.find((d: any) => c.run && d.id === c.run.id) || R.DUNGEONS[0]); p.x = e.x; p.z = e.z; delete c.run; client.send("dgleave", { reason: "A dungeon se fechou enquanto você estava fora.", x: e.x, z: e.z }); }
    } else if (c.run) {                                         // fora da dungeon: mantém o direito de voltar enquanto valer
      const I = this.dg.insts.get(c.run.inst);
      if (!(I && !I.closed && (!c.run.until || Date.now() < c.run.until || (I.grp && I.members.size > 0)))) {
        if (!I && (!c.run.until || Date.now() < c.run.until) && c.run.ends && Date.now() < c.run.ends) { R.tixGive(c, c.run.id); }
        delete c.run;
      }
    }
    R.dwSync(c);                                                // missões diárias/semanais do período atual
    this.sync(s);
    guildJoin(this, s);                                         // guilda: carrega e avisa
    this.partyRejoin(s);                                        // v1.68: volta para o grupo em que estava
    this.pvp.claim(s).catch(() => {});                          // prêmio do ranking da Arena da semana passada (uma vez)
    client.send("wbs", this.wb.snapshot());                     // situação dos chefes de mundo
    this.broadcast("chat", { kind: "sys", text: `${p.name} entrou no mundo.` }, { except: client });
  }

  async onLeave(client: Client) {
    tradeLeave(this, client.sessionId);
    { const so = this.sess.get(client.sessionId); if (so) guildLeave(this, so); }
    const p = this.state.players.get(client.sessionId), s = this.sess.get(client.sessionId);
    if (p) this.broadcast("chat", { kind: "sys", text: `${p.name} saiu do mundo.` }, { except: client });
    if (s) playTick([s]);
    if (s) { this.svFree(s); this.nw.leaveGame(s); this.pvp.leaveGame(s); this.dg.leave(s, false); for (const dd of this.wd.values()) if (dd.owner === client.sessionId) { this.wdIdx(dd, false); dd.owner = ""; this.wdIdx(dd, true); } this.partyOffline(client.sessionId); this.invites.delete(client.sessionId); s.saving = false; await this.save(s); }
    this.state.players.delete(client.sessionId);
    this.sess.delete(client.sessionId);
    for (const sim of this.sim.list) sim.contrib.delete(client.sessionId);
  }

  async onDispose() {
    if (this.maintT) clearInterval(this.maintT); await playTick(this.sess.values()); guildDispose(this); await this.saveAll(); }
}
