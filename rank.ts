// v3.9.0: Ranking — nível, poder de ataque e guildas (inclui os bots; nunca personagens GM).
// Cada aba fica em cache por 2 minutos (o poder de ataque é calculado das fichas salvas no banco).
import { pool } from "./db";
const R: any = require("./rules.js");

const TTL = 120_000, TOP = 50;
const cache: Record<string, { t: number; rows: any[] }> = {};

function entry(x: any, extra: any = {}) {
  let c: any = null; try { c = R.migrate(JSON.parse(JSON.stringify(x.data || {}))); } catch { c = x.data || {}; }
  return { n: x.name, cls: x.class, lv: x.level, fem: c && c.fem ? 1 : 0, ap: c ? R.apOf(c) : "", tag: x.tag || "", ...extra, _c: c };
}
export async function rankOf(tab: string): Promise<any[]> {
  const now = Date.now(), hit = cache[tab]; if (hit && now - hit.t < TTL) return hit.rows;
  let rows: any[] = [];
  const base = `select c.name, c.class, c.level, c.data, g.tag from characters c
     left join guild_members m on m.char_id = c.id left join guilds g on g.id = m.guild_id
     where coalesce((c.data->>'gm')::int, 0) = 0`;   // v4.61.0: todos os bots voltam ao ranking (antes, quem tinha recebido nível do GM ficava de fora para sempre)
  if (tab === "lv") {
    const r = await pool.query(base + ` order by c.level desc, coalesce((c.data->>'xp')::numeric, 0) desc, c.updated_at limit ${TOP}`);
    rows = r.rows.map((x: any) => entry(x));
  } else if (tab === "pw") {
    const r = await pool.query(base + ` order by c.level desc limit 800`);   // o mais forte está entre os de nível mais alto
    rows = r.rows.map((x: any) => { const e = entry(x); let pw = 0; try { pw = Math.round(R.stats(e._c).dmg || 0); } catch {} e.pw = pw; e.sc = R.schoolOf ? R.schoolOf(x.class) : "E"; return e; })
      .sort((a: any, b: any) => b.pw - a.pw).slice(0, TOP);
  } else if (tab === "gd") {
    const r = await pool.query(`select g.name, g.tag, g.exp, (select count(*)::int from guild_members x where x.guild_id = g.id) as n, l.name as leader
      from guilds g left join guild_members l on l.guild_id = g.id and l.role = 2 order by g.exp desc, g.id limit ${TOP}`);
    rows = r.rows.map((x: any) => ({ n: x.name, tag: x.tag, lv: R.guildLv(Number(x.exp)), exp: Number(x.exp), m: x.n, leader: x.leader || "" }));
  } else if (tab === "ar") {   // v4.9: corrida aérea — melhor tempo da semana
    const wk = R.weekKey ? R.weekKey(Date.now()) : 0;
    const r = await pool.query(base + ` and (c.data->'rcw'->>'wk')::int = $1 order by (c.data->'rcw'->>'b')::numeric asc limit ${TOP}`, [wk]);
    rows = r.rows.map((x: any) => entry(x, { ms: Number(x.data && x.data.rcw && x.data.rcw.b) || 0 }));
  } else if (tab === "sv") {   // v4.21.1: Arena da Sobrevivência — maior tempo (enquanto está em teste, mostra também as contas GM)
    const gmOk = R.SV && R.SV.gmOnly;
    const r = await pool.query(`select c.name, c.class, c.level, c.data, g.tag from characters c
     left join guild_members m on m.char_id = c.id left join guilds g on g.id = m.guild_id
     where coalesce((c.data->'svb'->>'s')::numeric, 0) > 0 ${gmOk ? "" : "and coalesce((c.data->>'gm')::int, 0) = 0"}
     order by (c.data->'svb'->>'s')::numeric desc, c.updated_at limit 20`);
    rows = r.rows.map((x: any) => { const b = (x.data && x.data.svb) || {}; return { n: x.name, cls: x.class, lv: x.level, tag: x.tag || "", s: Number(b.s) || 0, g: Number(b.g) || 0, tg: Number(b.tg) || 0, gm: x.data && x.data.gm ? 1 : 0 }; });
    cache[tab] = { t: now - TTL + 20_000, rows }; return rows;
  } else return [];
  for (const e of rows) delete e._c;
  cache[tab] = { t: now, rows };
  return rows;
}
