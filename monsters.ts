// Simulação dos monstros no servidor: movimento, perseguição, ataques, vida e renascimento.
// Os dados (tipos, zonas, vida, ataque…) vêm de rules.js — os mesmos que o navegador usa para desenhar.
import { MonsterData as Monster, WorldState } from "./schema";
import { findPath } from "./nav";
const R: any = require("./rules.js");
const MT: Record<string, any> = R.MT, ZONES: any[] = R.ZONES;

const W = R.WORLD;   // v3.0.0: mundo único
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ri = (a: number, b: number) => Math.floor(rnd(a, b + 1));
const cxOf = (x: number) => (x > 4500 ? 5000 : x > 2600 ? 3000 : x > 1650 ? 1800 : x > 450 ? 600 : 0);          // v3.0.0: mundo (0), calabouços (600) ou Arena (1800)
const clampX = (x: number, ref: number) => { if (ref > 450) return Math.max(ref - 12, Math.min(ref + 12, x)); return Math.max(W.X0 + 3, Math.min(W.X1 - 3, x)); };
const clampZ = (v: number) => Math.max(W.Z0 + 3, Math.min(W.Z1 - 3, v));
const safe = (x: number, z: number) => R.inTown(x, z);

export type Sim = {
  m: Monster; T: any; zone: any; atk: number; def: number; bs: number;
  sx: number; sz: number; aggro: string | null; returning: boolean; aperto?: number;
  atkAt: number; slowUntil: number; stunUntil: number; rootUntil: number; liftUntil: number; tauntUntil: number; slamAt: number; wanderAt: number; wx: number; wz: number; deadAt: number;
  markUntil: number; slot?: number; lastDmgAt?: number; dMovedAt?: number; dlx?: number; dlz?: number; decoy?: string; contrib: Map<string, number>; boss: boolean; lastHitBy: string;
  xpp?: Map<string, number>;   // fração da vida do monstro já paga em XP por golpe (por jogador)
  inst: number; noResp: boolean; tier: number;   // instância de dungeon (0 = mundo), sem renascimento, nível do baú
  home?: number; lazy?: boolean; immune?: boolean; side?: number;   // dungeons em grade: sala de origem (etapa em que acorda) • criado durante a luta • escudo do chefe • lado preferido p/ contornar paredes
  diveAt?: number; dive?: { x: number; z: number; until: number; t0: number; hit: boolean; sx: number; sz: number } | null; back?: { x: number; z: number; until: number } | null;   // v1.91: voadores — próximo rasante, rasante em andamento e a volta para o alto
};
export type Hooks = {
  hit: (sessionId: string, dmg: number, monsterId: number) => void;   // monstro acerta um jogador
  attack: (monsterId: number, extra?: any) => void;                    // animação de ataque (todos veem) • extra: rajada {k:"b",t,n} / rasante {k:"d",x,z}
  slam: (x: number, z: number, r: number, inst: number, t?: number, c?: string) => void;   // aviso do ataque em área do chefe (t = duração em ms, c = cor)
  wbHit?: (sessionId: string, s: Sim, real: number) => void;           // dano num chefe de mundo (para ranking e vida dinâmica)
  grid?: (inst: number) => number;                                     // dungeon em grade: etapa atual (−1 = não é em grade → regras antigas)
  dormant?: (s: any) => boolean;   // v4.51.0: monstro atrás de portão fechado
  walk?: (inst: number, x: number, z: number, margin: number) => boolean;   // dungeon em grade: o monstro pode pisar aqui? (margem = folga até a parede)
};

const HY = (a: number, b: number) => Math.sqrt(a * a + b * b);   // v4.45.0: Math.hypot é bem mais lento
export const ACTIVE_R = 64;   // metade do lado do quadrado "visível" em volta de cada jogador (zoom máximo + folga)

/* v5.8.1: todo monstro nasce com TODOS os campos, na mesma ordem. Antes cada um ganhava campos conforme o que acontecia com ele: eram mais de 100 "formatos"
   diferentes e o Node recompilava o cálculo dos monstros ~3x por segundo (~110 ms de processador cada), um terço do núcleo gasto à toa. */
class SimO {
  [k: string]: any;
  constructor(o: any) {
    this.m = o.m; this.T = o.T; this.zone = o.zone; this.atk = o.atk; this.def = o.def; this.bs = o.bs; this.sx = o.sx; this.sz = o.sz; this.aggro = o.aggro; this.returning = o.returning;
    this.atkAt = o.atkAt; this.slowUntil = o.slowUntil; this.stunUntil = o.stunUntil; this.rootUntil = o.rootUntil; this.liftUntil = o.liftUntil; this.tauntUntil = o.tauntUntil; this.slamAt = o.slamAt;
    this.wanderAt = o.wanderAt; this.wx = o.wx; this.wz = o.wz; this.deadAt = o.deadAt; this.markUntil = o.markUntil; this.contrib = o.contrib; this.boss = o.boss; this.lastHitBy = o.lastHitBy;
    this.inst = o.inst; this.noResp = o.noResp; this.tier = o.tier; this.slot = undefined; this.dotUntil = 0; this.ddUntil = 0; this.ddV = undefined; this.buried = undefined; this.riseUntil = 0;
    this.stuckT = 0; this.twk = undefined; this.tw = undefined; this.aperto = 0; this.lastSid = undefined; this.lhSk = undefined; this.lastDmgAt = 0; this.xpp = undefined; this.tvs = undefined;
    this.pathAt = 0; this.path = null; this.pathUntil = 0; this.dMovedAt = 0; this.dlx = undefined; this.dlz = undefined; this.decoy = undefined; this.diveAt = 0; this.dive = null; this.back = null;
    this.bad = undefined; this.home = undefined; this.lazy = undefined; this.immune = undefined; this.side = undefined;
  }
}
const novoSim = (o: any): Sim => new SimO(o) as any;

type Viz = { id: string; x: number; z: number; i: number; dead: boolean; sf: boolean; cx: number; fy: boolean; nt: number };
type Ciclo = { dt0: number; now: number; players: any; NF: number; near: Viz[]; pm: Map<string, any>; WK: Set<number>; around: (x: number, z: number, inst: number) => Viz[]; awake: (m: Monster, inst: number) => boolean };

export class MonsterSim {
  frozen = new Set<number>();                            // instâncias de dungeon pausadas
  hidden = new Map<string, number>();                    // jogadores invisíveis (Manto Fumaça): sessionId → até quando
  noAggro = new Set<string>();                           // jogadores que os monstros ignoram enquanto duelam (duelo justo): sessionId
  list: Sim[] = [];
  byId = new Map<number, Sim>();
  /* v1.68: os monstros não vão mais no estado sincronizado (cada jogador recebe só os que estão perto, pela mensagem "mo") */
  mons = new Map<string, Monster>();
  /* v1.69: iscas (clone do Florete Voador do Pierrot): os monstros atraídos perseguem e "atacam" o clone em vez do jogador */
  decoys = new Map<string, { c: { x: number; z: number }; inst: number; until: number }>();
  constructor(private state: WorldState, private hooks: Hooks) {
    let id = 0;
    for (const zone of ZONES) for (let i = 0; i < zone.n; i++) {     // mesma ordem do navegador => mesmos ids
      const T = MT[zone.t];
      const m = new Monster();
      m.id = ++id; m.type = zone.t;
      const s: Sim = novoSim({ m, T, zone, atk: 0, def: 0, bs: (T.boss ? 1.6 : 1) * (T.sc || 1) * (!T.boss && /^(um|ce)_/.test(zone.t) ? 1.4 : 1) /* v4.9.2: igual ao navegador */, sx: 0, sz: 0, aggro: null, returning: false, atkAt: 0, slowUntil: 0, stunUntil: 0, rootUntil: 0, liftUntil: 0, tauntUntil: 0, slamAt: 0, wanderAt: 0, wx: 0, wz: 0, deadAt: 0, markUntil: 0, contrib: new Map(), boss: !!T.boss, lastHitBy: '', inst: 0, noResp: false, tier: 0 });
      s.slot = i;
      this.respawn(s, Date.now());
      if (T.wb) { s.noResp = true; m.alive = false; }                  // chefe de mundo: só nasce no horário (worldboss.ts)
      this.list.push(s); this.byId.set(m.id, s);
      this.mons.set(String(m.id), m);
    }
  }

  /** Cria um monstro dentro de uma instância de dungeon. O id é DG_ID0+inst*200+slot (único e previsível pelo cliente). */
  addDynamic(type: string, x: number, z: number, inst: number, slot: number, hidden = false, tier = 0): Sim {
    const T = MT[type], m = new Monster();
    m.id = R.DG_ID0 + inst * 200 + slot; m.type = type; m.inst = inst;   // v3.2.4: faixa própria (não bate com os ids do mundo)
    const s: Sim = novoSim({ m, T, zone: { x, z, r: 0 }, atk: 0, def: 0, bs: T.boss ? 1.6 : 1, sx: x, sz: z, aggro: null, returning: false, atkAt: 0, slowUntil: 0, stunUntil: 0, rootUntil: 0, liftUntil: 0, tauntUntil: 0, slamAt: Date.now() + 6000, wanderAt: 0, wx: x, wz: z, deadAt: 0, markUntil: 0, contrib: new Map(), boss: !!T.boss, lastHitBy: '', inst, noResp: true, tier });
    m.lvl = ri(T.lv[0], T.lv[1]); const k = m.lvl - T.lv[0];
    m.maxHp = Math.max(5, Math.round(T.hp * (1 + k * 0.2) * (Number(process.env.DG_HPX) || 1))); m.hp = m.maxHp; s.atk = T.atk * (1 + k * 0.14); s.def = T.def * (1 + k * 0.1);
    m.x = x; m.z = z; m.rot = 0; m.alive = !hidden;
    this.list.push(s); this.byId.set(m.id, s); this.mons.set(String(m.id), m);
    return s;
  }
  /** v3.8.0: baú da Caça aos Baús no mapa (id próprio, nunca renasce) */
  addHunt(type: string, x: number, z: number, id: number): Sim {
    const s = this.addDynamic(type, x, z, 0, 0); this.removeOne(s);
    s.m.id = id; s.m.inst = 0; (s as any).noResp = true; s.m.alive = true;
    this.list.push(s); this.byId.set(id, s); this.mons.set(String(id), s.m);
    return s;
  }
  /** Chamado quando o baú aparece (chefe morreu). */
  reveal(s: Sim) { s.m.hp = s.m.maxHp; s.m.alive = true; s.contrib.clear(); s.xpp?.clear(); }
  /** v2.5.4: tira um monstro (morto) da lista para a dungeon reaproveitar o slot */
  removeOne(s: Sim) { const i = this.list.indexOf(s); if (i >= 0) this.list.splice(i, 1); if (this.byId.get(s.m.id) === s) this.byId.delete(s.m.id); if (this.mons.get(String(s.m.id)) === s.m) this.mons.delete(String(s.m.id)); }
  removeInst(inst: number) {
    this.list = this.list.filter((s) => { if (s.inst !== inst) return true; this.byId.delete(s.m.id); this.mons.delete(String(s.m.id)); return false; });
  }

  respawn(s: Sim, now: number) {
    const { T, zone, m } = s;
    m.lvl = T.boss ? T.lv[0] : ri(T.lv[0], T.lv[1]);
    const k = m.lvl - T.lv[0];
    m.maxHp = Math.round(T.hp * (1 + k * 0.2)); m.hp = m.maxHp; s.atk = T.atk * (1 + k * 0.14); s.def = T.def * (1 + k * 0.1);
    if (zone.wb) {                                      // chefe de mundo: nasce no centro da arena
      m.x = zone.x; m.z = zone.z; m.rot = -Math.PI / 2;
    } else if (zone.grid) {                                    // campo de treino: espantalhos em grade 3x3, virados para a cidade
      const i = s.slot || 0; m.x = zone.x + ((i % 3) - 1) * zone.grid; m.z = zone.z + (Math.floor(i / 3) - 1) * zone.grid; m.rot = Math.PI; m.lvl = 1;
    } else {
      for (let k = 0; k < 30; k++) {                         // v3.0.0: nasce em chão andável (v3.0.4: 30 tentativas + ponto livre mais perto)
        const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * zone.r;
        m.x = clampX(zone.x + Math.cos(a) * r, zone.x); m.z = clampZ(zone.z + Math.sin(a) * r);
        if (zone.x > 450 || R.freeAt(m.x, m.z)) break;
        if (k === 29) { m.x = zone.x; m.z = zone.z; for (let r = 2; r < 20 && !R.freeAt(m.x, m.z); r += 2) for (let b = 0; b < 6.283; b += 0.5) { const qx = zone.x + Math.cos(b) * r, qz = zone.z + Math.sin(b) * r; if (R.freeAt(qx, qz)) { m.x = qx; m.z = qz; break; } } } }
    }
    if (!T.dummy && !T.node && !T.chest) m.rot = rnd(-3.14, 3.14); s.sx = m.x; s.sz = m.z; s.aggro = null; s.returning = false; s.atkAt = 0; s.slowUntil = 0; s.stunUntil = s.rootUntil = s.liftUntil = s.tauntUntil = 0; m.st = 0; (m as any).db = 0; (s as any).ddUntil = (s as any).dotUntil = 0; s.markUntil = 0; s.slamAt = now + 6000; s.wanderAt = 0;
    s.contrib.clear(); s.xpp?.clear();
    if (T.rise && !s.inst) { (s as any).buried = true; m.st = 32; }   // v3.4: monstro de cemitério nasce enterrado e sai da terra quando alguém chega perto
    m.alive = true;
  }

  /** Dano vindo de um jogador. Devolve true se o monstro morreu com este golpe. */
  damage(sessionId: string, s: Sim, dmg: number, slowMs: number): boolean {
    if (!s.m.alive || s.immune) return false;                      // escudo do chefe: não toma dano
    if ((s as any).buried || Date.now() < ((s as any).riseUntil || 0)) return false;   // v3.4: enterrado ou saindo da terra
    s.lastDmgAt = Date.now();
    const m = s.m, real = Math.min(dmg, m.hp);
    m.hp = Math.max(0, m.hp - dmg);
    s.contrib.set(sessionId, (s.contrib.get(sessionId) || 0) + real); s.lastHitBy = sessionId;
    if (s.T.wb && this.hooks.wbHit) this.hooks.wbHit(sessionId, s, real);
    if (!s.aggro && !s.T.invis) { s.aggro = sessionId; s.returning = false; }   // v4.9: o chefe celeste (só a sombra) não persegue ninguém
    if (slowMs > 0) s.slowUntil = Date.now() + Math.min(slowMs, 6000);
    if (m.hp <= 0) { m.alive = false; m.st = 0; (m as any).db = 0; s.deadAt = Date.now(); s.aggro = null; return true; }
    return false;
  }

  /** Ataque em área com aviso no chão (chefes): círculo em (x,z); o dano chega depois de `delay` ms para quem ainda estiver dentro. */
  areaHit(s: Sim, x: number, z: number, r: number, mult: number, delay: number, color?: string) {
    this.hooks.slam(x, z, r, s.inst, delay, color);
    setTimeout(() => {
      if (!s.m || !s.m.alive) return;
      this.state.players.forEach((p: any, id: string) => { if (!p.dead && !(p as any).fy && p.inst === s.inst && !(s.T && s.T.fac && p.nt === s.T.fac) && !safe(p.x, p.z) && cxOf(p.x) === cxOf(x) && Math.hypot(p.x - x, p.z - z) < r) this.hooks.hit(id, s.atk * mult, s.m.id); });
    }, delay);
  }

  /** Controle de grupo: atordoar, imobilizar, levantar e puxar. Chefes resistem (35% do tempo, sem puxar/levantar). */
  /** v6.3.1: canções de controle do Bardo: atordoa e confunde, sem dano */
  confunde(s: Sim, ms: number) { if (!s.m.alive || s.T.chest || s.T.dummy || s.T.node || s.T.gate) return; const a: any = s; a.confUntil = Math.max(a.confUntil || 0, Date.now() + ms * (s.boss ? 0.25 : 1)); a.confT = 0; }
  cc(s: Sim, o: any, px: number, pz: number) {
    if (!s.m.alive || s.T.chest || s.T.dummy) return;
    if (o.lift && Math.random() < (s.T.eva || 0)) return;          // esquiva alta: escapa de ser lançado/atordoado
    const now = Date.now(), f = s.boss ? 0.35 : 1;
    if (o.stun) s.stunUntil = Math.max(s.stunUntil, now + o.stun * f);
    if (o.root) s.rootUntil = Math.max(s.rootUntil, now + o.root * f);
    if (o.lift && !s.boss) s.liftUntil = Math.max(s.liftUntil, now + o.lift);
    if (o.pull && !s.boss) { const dx = px - s.m.x, dz = pz - s.m.z, d = Math.hypot(dx, dz) || 1; if (d > 2) { s.m.x += (dx / d) * (d - 2); s.m.z += (dz / d) * (d - 2); } }
  }
  /** Isca: os monstros perto do clone (ou que já perseguiam o dono) passam a focar o clone por `ms`. O clone pode se mover (c é o próprio objeto dele). */
  /** v4.47.0: um invocado provoca o monstro em que bateu: o monstro passa a lutar com ELE (hit recebe o dano do golpe) */
  provoke(s: Sim, key: string, c: { x: number; z: number }, inst: number, until: number, hit: (d: number) => void) {
    if (!s.m.alive || s.T.chest || s.T.node || s.T.dummy || s.T.wb || s.T.gate) return;
    if (!this.decoys.has(key)) this.decoys.set(key, { c, inst, until, hit } as any);
    if (!s.decoy || !this.decoys.has(s.decoy)) s.decoy = key;
  }
  dropDecoy(key: string) { this.decoys.delete(key); }
  lure(key: string, c: { x: number; z: number }, inst: number, ms: number, r: number, owner: string) {
    this.decoys.set(key, { c, inst, until: Date.now() + ms });
    for (const s of this.list) {
      if (!s.m.alive || s.inst !== inst || s.T.chest || s.T.node || s.T.dummy || s.T.wb) continue;
      const d = Math.hypot(s.m.x - c.x, s.m.z - c.z);
      if (d > r && !(s.aggro === owner && d < r * 2)) continue;
      s.decoy = key; if (!s.aggro) { s.aggro = owner; s.returning = false; }
    }
  }
  /** Provocar: o monstro passa a focar este jogador. */
  taunt(s: Sim, sid: string, ms: number) {
    if (!s.m.alive || s.T.chest) return;
    s.aggro = sid; s.returning = false; s.tauntUntil = Date.now() + ms;
  }

  /** Andar numa dungeon de várias salas: tenta em linha reta, desliza pelas paredes e, no pior caso, contorna o canto. */
  private stepGrid(s: Sim, ux: number, uz: number, st: number) {
    const m = s.m, W = this.hooks.walk!;
    let mg = 0.7;
    if (!W(s.inst, m.x, m.z, mg)) {                                           // já está colado numa parede (empurrão entre monstros): afrouxa a folga
      mg = 0.15;
      if (!W(s.inst, m.x, m.z, mg)) { m.x = s.sx; m.z = s.sz; return; }        // dentro da parede: volta ao ponto de origem
    }
    const ok = (x: number, z: number) => W(s.inst, x, z, mg);
    let nx = m.x + ux * st, nz = m.z + uz * st;
    if (ok(nx, nz)) { m.x = nx; m.z = nz; return; }
    if (Math.abs(ux) > 0.15 && ok(nx, m.z)) { m.x = nx; return; }
    if (Math.abs(uz) > 0.15 && ok(m.x, nz)) { m.z = nz; return; }
    const side = s.side || (s.side = Math.random() < 0.5 ? 1 : -1);
    for (const a of [0.8 * side, -0.8 * side, 1.5 * side, -1.5 * side]) {
      const c = Math.cos(a), sn = Math.sin(a); nx = m.x + (ux * c - uz * sn) * st; nz = m.z + (ux * sn + uz * c) * st;
      if (ok(nx, nz)) { m.x = nx; m.z = nz; return; }
    }
  }

  /** v3.0.4: anda no mundo sem travar em árvore, pedra, casa ou rio: tenta a direção, depois desvia (45°/90°);
   *  se continuar preso, calcula um caminho (A*) até o alvo e segue os pontos */
  private stepW(s: any, tx: number, tz: number, ux: number, uz: number, st: number, now: number) {
    const m = s.m;
    if (s.path && s.path.length && (Math.hypot(s.path[s.path.length - 1].x - tx, s.path[s.path.length - 1].z - tz) > 3 || now > s.pathUntil)) s.path = null;
    if (s.path && s.path.length) {            // seguindo o caminho calculado
      const p = s.path[0], qx = p.x - m.x, qz = p.z - m.z, qd = Math.hypot(qx, qz);
      if (qd < 0.6) { s.path.shift(); if (!s.path.length) s.path = null; return; }
      ux = qx / qd; uz = qz / qd;
    }
    for (const a of [0, 0.785, -0.785, 1.571, -1.571]) {
      const c = Math.cos(a), sn = Math.sin(a), vx = ux * c - uz * sn, vz = ux * sn + uz * c, nx = m.x + vx * st, nz = m.z + vz * st;
      if (R.freeAt(nx, nz, m.x, m.z)) { m.x = nx; m.z = nz; if (a === 0) s.stuckT = 0; else s.stuckT = (s.stuckT || 0) + 0.3; break; }
      if (a === -1.571) s.stuckT = (s.stuckT || 0) + 1;
    }
    if ((s.stuckT || 0) > 8 && !s.path && now > (s.pathAt || 0)) {   // preso: caminho de verdade (no máximo 1 cálculo a cada 2 s por monstro)
      s.pathAt = now + 2000; s.stuckT = 0;
      const pts = findPath(m.x, m.z, tx, tz, 6000);
      if (pts && pts.length) { s.path = pts; s.pathUntil = now + 8000; }
      else if (s.returning) { m.x = s.sx; m.z = s.sz; s.returning = false; }   // nem caminho de volta: reaparece no ponto de origem
    }
  }

  private tk = 0;
  update(dt0: number) {
    this.tk++;
    const now = Date.now(), players = this.state.players, NF = R.nightF(now);
    /* v1.68: monstro sem nenhum jogador por perto (fora do que dá para ver na tela, mesmo com o zoom todo aberto) fica parado: não anda nem gasta tráfego */
    for (const [k, d] of this.decoys) if (now >= d.until) this.decoys.delete(k);
    /* v3.2.6: retrato dos jogadores UMA vez por ciclo (objetos comuns). Antes cada monstro acordado percorria todos os jogadores lendo
       os campos sincronizados (p.x, p.inst, p.dead…) e calculando safe() — com 70 bots eram ~70 mil leituras pesadas por ciclo. */
    const near: { id: string; x: number; z: number; i: number; dead: boolean; sf: boolean; cx: number; fy: boolean; nt: number }[] = [], pm = new Map<string, any>();
    players.forEach((p: any, id: string) => { const o = { id, x: p.x, z: p.z, i: p.inst || 0, dead: !!p.dead, sf: safe(p.x, p.z), cx: cxOf(p.x), fy: !!(p as any).fy, nt: p.nt || 0 }; /* v4.8.5: fy = voando */ near.push(o); pm.set(id, o); });
    /* v4.10.5: grade de jogadores (célula = ACTIVE_R): cada monstro só olha as 9 células em volta, não os ~70 jogadores/bots */
    const GR = new Map<number, typeof near>(), gk = (i: number, gx: number, gz: number) => ((+i || 0) * 4096 + gx + 2048) * 4096 + gz + 2048;   // v4.45.0: chave numérica (montar texto para ~1.500 monstros × 9 células, 20x por segundo, pesava)
    const WK = new Set<number>();   // células com alguém em volta: monstro fora delas nem precisa olhar
    for (const q of near) { const k = gk(q.i, Math.floor(q.x / ACTIVE_R), Math.floor(q.z / ACTIVE_R)); let L = GR.get(k); if (!L) { GR.set(k, (L = [])); const gx = Math.floor(q.x / ACTIVE_R), gz = Math.floor(q.z / ACTIVE_R); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) WK.add(gk(q.i, gx + a, gz + b)); } L.push(q); }
    const AR = new Map<number, typeof near>(), around = (x: number, z: number, inst: number) => { const gx = Math.floor(x / ACTIVE_R), gz = Math.floor(z / ACTIVE_R), k0 = gk(inst, gx, gz), c0 = AR.get(k0); if (c0) return c0; const out: typeof near = []; AR.set(k0, out);   // v4.45.0: a lista de cada célula é montada uma vez por ciclo
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = GR.get(gk(inst, gx + a, gz + b)); if (L) for (const q of L) out.push(q); } return out; };
    const awake = (m: Monster, inst: number) => { const gx = Math.floor(m.x / ACTIVE_R), gz = Math.floor(m.z / ACTIVE_R); if (!WK.has(gk(inst, gx, gz))) return false;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = GR.get(gk(inst, gx + a, gz + b)); if (L) for (const q of L) if (Math.abs(q.x - m.x) < ACTIVE_R && Math.abs(q.z - m.z) < ACTIVE_R) return true; } return false; };
    const K: Ciclo = { dt0, now, players, NF, near, pm, WK, around, awake };
    for (const s of this.list) this.passo(s, K);
    if (!(this.tk & 1)) this.separa(WK, gk);   // v4.45.0: separação a cada 2 ciclos (10x por segundo)
  }
  /** monstros não entram nas cidades (quadrado dos muros) — v5.8.1: função própria (dentro do cálculo grande fazia o Node recompilar tudo o tempo todo) */
  private foraDaCidade(m: Monster, TW: any[]) {
    for (let i = 0; i < TW.length; i++) { const tw = TW[i], ex = m.x - tw.x, ez = m.z - tw.z, L = tw.h + 0.6;
      if (Math.abs(ex) < L && Math.abs(ez) < L) { if (L - Math.abs(ex) < L - Math.abs(ez)) m.x = tw.x + Math.sign(ex || 1) * L; else m.z = tw.z + Math.sign(ez || 1) * L; } }
  }
  /** um ciclo de UM monstro (v5.8.1: separado do update: função menor, o Node compila rápido e uma vez só) */
  private passo(s: Sim, K: Ciclo) {
    const { dt0, now, players, NF, near, pm, around, awake } = K;
    const { m, T } = s, idle = !s.aggro && !s.returning && !T.dummy, dt = idle ? dt0 * 2 : dt0;   // v4.45.0: quem só passeia é calculado a cada 2 ciclos, com o dobro do passo
    if (s.inst && this.frozen.has(s.inst)) return;
    if (!m.alive) { if (!s.noResp && now - s.deadAt > T.resp * 1000) this.respawn(s, now); return; }
    if (T.chest || T.node) return;          // baús e cristais não se movem nem atacam
    const gst = s.inst && this.hooks.grid ? this.hooks.grid(s.inst) : -1;     // dungeon em grade: etapa atual
    if (s.inst && this.hooks.dormant && this.hooks.dormant(s)) { if (s.aggro) s.aggro = null; return; }   // v4.51.0: atrás de portão fechado (salas e Cripta): não sente ninguém
    if (gst >= 0 && (s.home || 0) > gst) return;                           // monstro de sala ainda trancada: adormecido
    if (T.dummy) {                            // espantalho: parado, regenera rápido depois de 1s sem apanhar
      if (m.hp < m.maxHp && now - (s.lastDmgAt || 0) > 1000) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.05 * dt);
      /* v2.1.9: puxado/empurrado por habilidade -> volta para o lugar 5 s depois do último movimento */
      if (Math.abs(m.x - s.sx) + Math.abs(m.z - s.sz) > 0.05) {
        if (s.dlx !== m.x || s.dlz !== m.z || !s.dMovedAt) { s.dlx = m.x; s.dlz = m.z; s.dMovedAt = now; }
        else if (now - s.dMovedAt > 5000) { m.x = s.sx; m.z = s.sz; s.dMovedAt = 0; }
      } else s.dMovedAt = 0;
      return;
    }
    if ((s as any).buried) {                  // v3.4: enterrado — acorda quando um jogador vivo chega a T.rise metros
      if (m.st !== 32) m.st = 32; const si = s.inst || 0, R2 = T.rise * T.rise; let who: string | null = null;
      for (const p of near) { if (p.dead || p.i !== si || p.sf) continue; const dx = p.x - m.x, dz = p.z - m.z; if (dx * dx + dz * dz < R2) { who = p.id; break; } }
      if (who) { (s as any).buried = false; (s as any).riseUntil = now + 2000; m.st = 64; s.aggro = who; s.atkAt = now; }
      return; }
    if (now < ((s as any).riseUntil || 0)) { if (m.st !== 64) m.st = 64; return; }
    const lifted = now < s.liftUntil, stunned = lifted || now < s.stunUntil, rooted = now < s.rootUntil;
    if (s.dive && (stunned || now > s.dive.until)) s.dive = null;
    const fl = (stunned ? 1 : 0) | (rooted ? 2 : 0) | (lifted ? 4 : 0) | (s.immune ? 8 : 0) | (s.dive ? 16 : 0); if (m.st !== fl) m.st = fl;
    { const a: any = s, db = (now < s.stunUntil ? 1 : 0) | (rooted ? 2 : 0) | (lifted ? 4 : 0) | (now < s.slowUntil ? 8 : 0) | (now < (a.ddUntil || 0) ? 16 : 0) | (now < s.markUntil ? 32 : 0) | (now < (a.dotUntil || 0) ? 64 : 0) | (now < s.tauntUntil ? 128 : 0) | (now < (a.confUntil || 0) ? 256 : 0); if ((m as any).db !== db) (m as any).db = db; }   // v3.9.9: debuffs para o cliente
    if (stunned) return;                    // atordoado/levantado: não anda nem ataca
    if (now < ((s as any).confUntil || 0)) {   // v6.3.1: confuso (Canto da Confusão): vaga sem rumo e não ataca
      const a: any = s; if (now > (a.confT || 0)) { a.confT = now + 500 + Math.random() * 600; a.confA = Math.random() * 6.283; }
      if (!rooted) { const v = T.spd * 0.55 * (now < s.slowUntil ? 0.4 : 1) * dt, nx = m.x + Math.sin(a.confA) * v, nz = m.z + Math.cos(a.confA) * v; if (HY(nx - s.sx, nz - s.sz) < T.leash && !safe(nx, nz)) { m.x = nx; m.z = nz; } else a.confT = 0; m.rot = a.confA; }
      return; }
    if (idle && ((m.id + this.tk) & 1)) return;
    if (!s.aggro && !s.returning && !awake(m, s.inst)) return;   // ninguém por perto: parado
    let tgt: { id: string; x: number; z: number } | null = null, best = Infinity;
    const far = !!T.shot || T.rng >= 4.5;   // v4.8.5: ataca de longe (magia, flecha, sopro): o único que alcança quem está voando
    const nite = !s.inst && NF > 0.5 && m.z > -480, AGR = nite ? T.aggro * R.NIGHT_AGGRO.range : T.aggro, LSH = nite ? T.leash * R.NIGHT_AGGRO.leash : T.leash, AINT = nite ? T.atkInt / R.NIGHT_AGGRO.atkSpd : T.atkInt;   // v4.10.1: noite nos mapas abertos (as Terras Mortas e o Céu ficam como estão)
    { const mcx = cxOf(m.x), si = s.inst || 0, AG = AGR + 1;
      for (const p of (AG <= ACTIVE_R ? around(m.x, m.z, si) : near)) {
        if (Math.abs(p.x - m.x) > AG || Math.abs(p.z - m.z) > AG || p.dead || p.i !== si || p.cx !== mcx || p.sf || (p.fy && !far) || (T.fac && p.nt === T.fac)) continue;   /* v4.11.0: guardião da guerra não ataca a própria nação */   // só quem está perto o bastante para chamar a atenção
        const id = p.id; if ((this.hidden.get(id) || 0) > now || this.noAggro.has(id)) continue;
        const d = HY(p.x - m.x, p.z - m.z);
        if (d < best) { best = d; tgt = { id, x: p.x, z: p.z }; }
      } }
    let cur: { id: string; x: number; z: number } | null = null;
    if (s.aggro) { const p = pm.get(s.aggro); if (p && !p.dead && p.i === (s.inst || 0) && !p.sf && p.cx === cxOf(m.x) && !((this.hidden.get(s.aggro) || 0) > now) && !this.noAggro.has(s.aggro) && !(p.fy && !far) && !(T.fac && p.nt === T.fac)) cur = { id: s.aggro, x: p.x, z: p.z }; }   // corpo a corpo larga quem levantou voo
    const dS = HY(m.x - s.sx, m.z - s.sz);
    if (!s.aggro && !s.returning && tgt && best < AGR) { s.aggro = (tgt as any).id; cur = tgt; }
    if (s.aggro && (!cur || dS > LSH)) { s.aggro = null; s.returning = true; cur = null; }

    let tx: number | null = null, tz: number | null = null, sp = 0, stop = 0.2;
    const bR = T.br ? T.br * s.bs : (s.bs > 2 ? s.bs : 0);            // v1.78: corpo dos chefes enormes — param do lado de fora do jogador (não o "engolem")
    const RNG = bR ? Math.max(T.rng, bR + 1.3) : T.rng, STOP = bR ? Math.max(T.rng * 0.85, bR + 0.8) : T.rng * 0.85;
    const sl = now < s.slowUntil ? 0.4 : 1;
    let dq: { x: number; z: number } | null = null, dHit: ((d: number) => void) | undefined;                 // isca (clone do Pierrot) que este monstro está focando
    if (s.decoy) { const dc = this.decoys.get(s.decoy); if (dc && now < dc.until && dc.inst === s.inst && !((dc as any).hit && dS > LSH * 1.3)) { dq = dc.c; dHit = (dc as any).hit; } else s.decoy = undefined; }
    if (dq) {
      const dP = HY(dq.x - m.x, dq.z - m.z);
      tx = dq.x; tz = dq.z; sp = rooted ? 0 : T.spd * sl; stop = STOP;
      if (dP <= RNG && now - s.atkAt > T.atkInt) { s.atkAt = now; this.hooks.attack(m.id); if (dHit) dHit(s.atk * rnd(0.85, 1.15)); }   // golpeia o clone do Pierrot (não fere ninguém) ou o invocado (tira a vida dele)
    } else if (s.aggro && cur && s.dive) {                          // v1.91: rasante — mergulha no ponto marcado e acerta quem estiver ali
      const dv = s.dive, dP = HY(dv.x - m.x, dv.z - m.z);
      tx = dv.x; tz = dv.z; sp = rooted ? 0 : Math.max(T.spd * 3.2, dP / 0.35); stop = 0.3;
      if (!dv.hit && (dP < 1.2 || now - dv.t0 > 650)) { dv.hit = true; dv.until = Math.min(dv.until, now + 260); s.back = { x: dv.sx, z: dv.sz, until: now + 1400 }; const sid0 = s.aggro, mult = T.dive.mult;
        players.forEach((p: any, id: string) => { if (!p.dead && !(p as any).fy && p.inst === s.inst && !(T.fac && p.nt === T.fac) && !safe(p.x, p.z) && !this.noAggro.has(id) && cxOf(p.x) === cxOf(m.x) && HY(p.x - dv.x, p.z - dv.z) < 2.1) this.hooks.hit(id, s.atk * mult * rnd(0.9, 1.1), m.id); });
        void sid0; }
    } else if (s.aggro && cur && s.back && now < s.back.until) {   // depois do rasante: volta a subir/recuar para o ponto de onde mergulhou
      tx = s.back.x; tz = s.back.z; sp = rooted ? 0 : T.spd * 1.6; stop = 0.4;
      if (HY(tx - m.x, tz - m.z) < 0.6) s.back = null;
    } else if (s.aggro && cur) {
      const dP = HY(cur.x - m.x, cur.z - m.z);
      tx = cur.x; tz = cur.z; sp = rooted ? 0 : T.spd * sl; stop = STOP;
      const fila = !s.boss && now < (s.aperto || 0) && dP <= RNG + 1.9, ALC = fila ? RNG + 1.9 : RNG;   // v4.37.0: segunda fileira do cerco: não empurra quem está na frente e ainda alcança o golpe
      if (fila) { stop = dP; m.rot = Math.atan2(cur.x - m.x, cur.z - m.z); }
      if (T.dive && !rooted && now > (s.diveAt || 0) && dP > 2.5 && dP < 10) {      // voador: começa um rasante (aviso no chão + mergulho)
        s.diveAt = now + T.dive.every * rnd(0.85, 1.15); s.dive = { x: cur.x, z: cur.z, t0: now + 450, until: now + 1500, hit: false, sx: m.x, sz: m.z };
        this.hooks.attack(m.id, { k: "d", x: Math.round(cur.x * 10) / 10, z: Math.round(cur.z * 10) / 10 }); this.hooks.slam(cur.x, cur.z, 2.1, s.inst, 600, "#ff3a3a");
        return;
      }
      if (dP <= ALC && now - s.atkAt > AINT) {
        s.atkAt = now; const aid = s.aggro;
        if (T.burst > 1) {                                             // voador: rajada de N disparos (o dano total é ~1,35× um golpe normal)
          const n = T.burst, per = 1.35 / n; this.hooks.attack(m.id, { k: "b", t: aid, n });
          for (let i = 0; i < n; i++) setTimeout(() => { const p = players.get(aid); if (!m.alive || !p || p.dead || p.inst !== s.inst || safe(p.x, p.z) || ((p as any).fy && !far) || HY(p.x - m.x, p.z - m.z) > RNG + 3) return; this.hooks.hit(aid, s.atk * per * rnd(0.85, 1.15), m.id); }, 140 + i * 170);
        } else { const tp: any = players.get(aid); this.hooks.attack(m.id, T.shot ? { k: "s", t: aid, s: T.shot } : undefined); if (!(tp && tp.fy && !far)) this.hooks.hit(aid, s.atk * rnd(0.85, 1.15), m.id); }   // v3.4: T.shot = disparo visível (flecha, magia)
      }
      if (s.boss && dP < 12 && now > s.slamAt) {
        s.slamAt = now + 9000; const cx = m.x, cz = m.z;
        this.hooks.slam(cx, cz, 5, s.inst);
        setTimeout(() => {
          if (!m.alive) return;
          players.forEach((p: any, id: string) => { if (!p.dead && !(p as any).fy && p.inst === s.inst && !(T.fac && p.nt === T.fac) && cxOf(p.x) === cxOf(cx) && !safe(p.x, p.z) && !this.noAggro.has(id) && HY(p.x - cx, p.z - cz) < 5) this.hooks.hit(id, s.atk * 1.8, m.id); });   // pisão no chão: quem voa escapa
        }, 1000);
      }
    } else if (s.returning) {
      tx = s.sx; tz = s.sz; sp = T.spd * 1.6; stop = 0.5;
      if (!(T as any).iv) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.2 * dt);
      if (dS < 0.7) s.returning = false;
    } else {
      if (now > s.wanderAt) { for (let k = 0; k < 6; k++) { s.wx = s.sx + rnd(-4, 4); s.wz = s.sz + rnd(-4, 4); if (s.inst || m.x > 450 || R.walkAt(s.wx, s.wz)) break; s.wx = s.sx; s.wz = s.sz; } s.wanderAt = now + rnd(2500, 6500); }   // v3.0.4: só passeia para chão andável
      tx = s.wx; tz = s.wz; sp = T.spd * 0.35; stop = 0.3;
    }
    if (tx !== null && tz !== null) {
      const dx = tx - m.x, dz = tz - m.z, d = HY(dx, dz);
      if (d > stop) {
        const st = Math.min(sp * dt, d - stop);
        if (gst >= 0 && this.hooks.walk) this.stepGrid(s, dx / d, dz / d, st); else if (!s.inst && m.x <= 450) { const nx = m.x + (dx / d) * st, nz = m.z + (dz / d) * st;   // v3.0.0: não entra em rio, mar, montanha ou muro
          this.stepW(s, tx, tz, dx / d, dz / d, st, now); } else { const nx = m.x + (dx / d) * st, nz = m.z + (dz / d) * st; if (!s.inst || !this.hooks.walk || nz <= m.z || this.hooks.walk(s.inst, nx, nz, 0.4)) { m.x = nx; m.z = nz; } else m.x = nx; }
        m.rot = Math.atan2(dx, dz);
      }
    }
    if (gst >= 0) return;                     // dungeon em grade: as paredes já limitam (sem zonas seguras nem limite do mapa)
    const TW: any[] = (s as any).twk === s.sx ? (s as any).tw : (((s as any).twk = s.sx), ((s as any).tw = R.TOWNS.filter((t: any) => Math.abs(s.sx - t.x) < t.h + 90 && Math.abs(s.sz - t.z) < t.h + 90)));   // v4.45.0: só as cidades que ele consegue alcançar
    if (TW.length) this.foraDaCidade(m, TW);
    m.x = clampX(m.x, s.sx); m.z = clampZ(m.z);
  }
  private separa(WK: Set<number>, gk: (i: number, gx: number, gz: number) => number) {
    /* separação entre monstros próximos — v3.0.7: grade espacial de 1,4 m (antes comparava todos com todos: ~1,1 milhão de pares a cada
       50 ms com ~1.500 monstros, o tick passava de 60 ms e o servidor derrubava as conexões). Só compara com as 9 casas vizinhas. */
    const L = this.list, C = 2.7, cell = new Map<number, number[]>(), key = (i: number, cx: number, cz: number) => (i * 8192 + cx + 4096) * 8192 + cz + 4096;
    const corpo = (s: Sim) => s.boss || s.T.chest || s.T.node || s.T.dummy || s.T.gate ? 0.6 * s.bs : Math.max(s.inst ? 0.8 : 0.95, Math.min(1.3, (s.T.h || 0) * (s.inst ? 0.27 : 0.34)), 0.6 * s.bs), nw = Date.now();   // v4.37.0: corpo de verdade: o bando cerca o jogador em roda, sem um entrar dentro do outro
    const ax: number[] = new Array(L.length), az: number[] = new Array(L.length), live: number[] = [];
    for (let i = 0; i < L.length; i++) { const m = L[i].m; if (!m.alive || !WK.has(gk(L[i].inst || 0, Math.floor(m.x / ACTIVE_R), Math.floor(m.z / ACTIVE_R)))) continue; /* v4.45.0: longe de todo mundo ninguém anda: não precisa separar */ ax[i] = m.x; az[i] = m.z; live.push(i);
      const k = key(L[i].inst || 0, Math.floor(ax[i] / C), Math.floor(az[i] / C)); const c = cell.get(k); if (c) c.push(i); else cell.set(k, [i]); }
    for (const i of live) { const gi = L[i].inst || 0, cx = Math.floor(ax[i] / C), cz = Math.floor(az[i] / C);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) { const c = cell.get(key(gi, cx + ox, cz + oz)); if (!c) continue;
        for (const j of c) { if (j <= i) continue;
          const a = L[i].m, b = L[j].m, dx = ax[i] - ax[j], dz = az[i] - az[j]; if (Math.abs(dx) > C || Math.abs(dz) > C) continue;
          const d = HY(dx, dz), min = Math.min(C, corpo(L[i]) + corpo(L[j]));
          if (!(d < min && d > 1e-3)) continue;
          const pa = !!(L[i].T.chest || L[i].T.node || L[i].T.dummy), pb = !!(L[j].T.chest || L[j].T.node || L[j].T.dummy);   // baús, cristais e espantalhos ficam parados: só o outro é empurrado
          if (pa && pb) continue;
          const k = (min - d) / (pa || pb ? 1 : 2) / d;
          const ok = (x: number, z: number) => gi ? (this.hooks.walk ? this.hooks.walk(gi, x, z, 0.4) : true) : (x > 450 || R.walkAt(x, z));   // nunca empurra para parede, rio ou mar
          if (!pa && ok(ax[i] + dx * k, az[i] + dz * k)) { ax[i] += dx * k; az[i] += dz * k; a.x = ax[i]; a.z = az[i]; if (L[i].aggro) L[i].aperto = nw + 700; }
          if (!pb && ok(ax[j] - dx * k, az[j] - dz * k)) { ax[j] -= dx * k; az[j] -= dz * k; b.x = ax[j]; b.z = az[j]; if (L[j].aggro) L[j].aperto = nw + 700; } } } }
  }
}
