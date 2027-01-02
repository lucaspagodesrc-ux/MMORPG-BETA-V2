import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

export class Player extends Schema {
  name = "";
  cls = "";
  level = 1;
  x = 0;
  z = 0;
  dead = false;
  inst = 0;        // 0 = mundo aberto; >0 = instância de dungeon
  ap = "";         // aparência (equipamento) — os outros jogadores veem pelos itens
  tt = "";         // título equipado (id) — aparece acima do nome
  gb = 0;          // 1 = sob o Buff do GM (estrelas ao redor)
  hp = 0;          // vida atual (informada pelo cliente; só para a barra do grupo)
  mhp = 0;         // vida máxima
  gt = "";         // sigla da guilda (aparece ao lado do nome)
  sp = "";         // Caminho de especialização escolhido (nível 100): id
  fm = 0;          // v1.77: 1 = personagem feminino (só aparência)
  pt = "";         // v1.80: mascotes equipados (ids separados por vírgula)
  nt = 0;          // v1.91: nação (0 = nenhuma, 1 = Kharzun, 2 = Azurath) — cor do nome
  mt = "";         // v2.2.9: montaria em que está montado agora ("" = a pé) — os outros jogadores veem
  db = 0;          // v3.9.9: debuffs ativos (bits de R.DEBUFFS)
  fy = 0;          // v4.8.2: 1 = voando com as asas (Arquipélago Celeste) — os outros veem no alto
  rk = "";         // v4.67.0: rank de Guilda de Ofício mostrado ao lado do nome ("guilda:rank")
}
defineTypes(Player, { name: "string", cls: "string", level: "number", x: "float32", z: "float32", dead: "boolean", inst: "uint16", ap: "string", tt: "string", gb: "uint8", hp: "uint32", mhp: "uint32", gt: "string", sp: "string", fm: "uint8", pt: "string", nt: "uint8", mt: "string", db: "uint8", fy: "uint8", rk: "string" });

// Monstro simulado no servidor: todos os jogadores veem o mesmo monstro, na mesma posição e com a mesma vida.
export class Monster extends Schema {
  id = 0;
  type = "";
  lvl = 1;
  hp = 1;
  maxHp = 1;
  x = 0;
  z = 0;
  rot = 0;
  alive = true;
  inst = 0;
  st = 0;          // estados: 1 atordoado • 2 imobilizado • 4 levantado
  db = 0;          // v3.9.9: debuffs (bits de R.DEBUFFS)
}
/** v3.2.6: o monstro simulado é um objeto comum (sem Schema). Ele não vai pelo estado sincronizado (as posições saem pela mensagem "mo"),
    mas como herdava de Schema cada leitura/escrita de x, z, hp... passava pelos getters/setters de sincronização — ~12% da CPU do servidor. */
export class MonsterData {
  id = 0; type = ""; lvl = 1; hp = 1; maxHp = 1; x = 0; z = 0; rot = 0; alive = true; inst = 0; st = 0; db = 0;
}
defineTypes(Monster, {
  id: "uint32", type: "string", lvl: "uint8", hp: "float32", maxHp: "float32",
  x: "float32", z: "float32", rot: "float32", alive: "boolean", inst: "uint16", st: "uint8", db: "uint16"
});

export class WorldState extends Schema {
  players = new MapSchema<Player>();
  monsters = new MapSchema<Monster>();
}
defineTypes(WorldState, { players: { map: Player }, monsters: { map: Monster } });
