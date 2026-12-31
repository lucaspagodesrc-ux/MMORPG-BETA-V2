/* v4.99.0: ferramentas da conta GM — aviso grande na tela de todos e lista de jogadores (nível, último acesso, tempo de jogo). */
import { pool } from "./db";

/** Tabela do tempo de jogo (por personagem). Conta a partir da v4.99.0: antes disso o tempo não era guardado. */
export async function gmToolsInit() {
  try {
    await pool.query(`create table if not exists play_time(
      char_id text primary key references characters(id) on delete cascade,
      secs bigint not null default 0,
      last timestamptz not null default now())`);
  } catch (e) { console.error("[tempo de jogo] tabela falhou", e); }
}

/** Soma o tempo desde a última marcação. Chamado a cada minuto para todos e na saída de cada um. */
export function playTick(list: Iterable<any>) {
  const ids: string[] = [], secs: number[] = [], now = Date.now();
  for (const s of list) {
    if (!s || s.bot || !s.charId) continue;
    const d = Math.floor((now - (s.pt0 || now)) / 1000); if (d < 1) { s.pt0 = s.pt0 || now; continue; }
    s.pt0 = now; ids.push(String(s.charId)); secs.push(Math.min(d, 600));
  }
  if (!ids.length) return Promise.resolve();
  return pool.query(`insert into play_time(char_id,secs,last)
      select u.id,sum(u.s),now() from unnest($1::text[],$2::bigint[]) u(id,s) join characters c on c.id=u.id group by u.id
      on conflict (char_id) do update set secs=play_time.secs+excluded.secs,last=now()`, [ids, secs])
    .then(() => {}, (e) => console.error("[tempo de jogo]", e));
}

const POR = 50;
/** Uma linha por conta: personagem mais forte + os outros. Bots ficam de fora; login e IP nunca são enviados. */
export async function gmPlayers(online: Set<number>, m: any) {
  const q = String(m?.q || "").trim().slice(0, 24).replace(/[\\%_]/g, "\\$&"), pg = Math.max(0, Math.min(9999, Number(m?.pg) | 0));
  const ord = ({ ult: "last desc nulls last", nv: "lv desc nulls last, secs desc", tmp: "secs desc, last desc nulls last", novo: "created_at desc" } as any)[String(m?.o || "ult")] || "last desc nulls last";
  const f = String(m?.f || "");
  const base = `with a as (
      select a.id, a.guest, a.created_at,
        (select jsonb_agg(jsonb_build_object('n',c.name,'c',c.class,'l',c.level,'s',coalesce(t.secs,0)) order by c.level desc, c.updated_at desc)
           from characters c left join play_time t on t.char_id=c.id where c.account_id=a.id and c.name<>'') ch,
        (select max(c.level) from characters c where c.account_id=a.id and c.name<>'') lv,
        coalesce((select sum(t.secs) from characters c join play_time t on t.char_id=c.id where c.account_id=a.id),0) secs,
        greatest(coalesce(a.last_seen,a.created_at), (select max(t.last) from characters c join play_time t on t.char_id=c.id where c.account_id=a.id)) last,
        exists(select 1 from characters c where c.account_id=a.id and coalesce((c.data->>'gm')::int,0)=1) gm
      from accounts a where left(a.username,5)<>'#bot_')`;
  const wh = `where ($1='' or exists(select 1 from jsonb_array_elements(coalesce(ch,'[]')) e where e->>'n' ilike '%'||$1||'%'))` +
    (f === "on" ? " and id = any($2::int[])" : f === "hoje" ? " and last > now()-interval '24 hours' and $2::int[] is not null" : f === "sum" ? " and last < now()-interval '7 days' and lv is not null and $2::int[] is not null" : " and $2::int[] is not null");
  const on = [...online];
  const [L, C, T] = await Promise.all([
    pool.query(`${base} select * from a ${wh} order by ${ord}, id desc limit ${POR} offset ${pg * POR}`, [q, on]),
    pool.query(`${base} select count(*)::int n from a ${wh}`, [q, on]),
    pool.query(`${base} select count(*)::int contas, count(*) filter (where lv is not null)::int jog, count(*) filter (where guest)::int visit,
        count(*) filter (where last > now()-interval '24 hours')::int d1, count(*) filter (where last > now()-interval '7 days')::int d7, count(*) filter (where last > now()-interval '30 days')::int d30,
        count(*) filter (where created_at > now()-interval '24 hours')::int n1, count(*) filter (where created_at > now()-interval '7 days')::int n7,
        count(*) filter (where lv < 10)::int f0, count(*) filter (where lv between 10 and 49)::int f1, count(*) filter (where lv between 50 and 99)::int f2, count(*) filter (where lv between 100 and 199)::int f3, count(*) filter (where lv >= 200)::int f4,
        coalesce(sum(secs),0)::float8 secs from a where not gm`),
  ]);
  return { t: Date.now(), pg, por: POR, n: C.rows[0].n, on: on.length, tot: T.rows[0],
    L: L.rows.map((r: any) => ({ id: r.id, v: r.guest ? 1 : 0, gm: r.gm ? 1 : 0, on: online.has(r.id) ? 1 : 0, ch: r.ch || [], s: Number(r.secs), u: r.last ? +new Date(r.last) : 0, c: +new Date(r.created_at) })) };
}

/** Texto do aviso: só texto, sem caracteres de controle, até 180 letras. */
export const gmFala = (x: any) => String(typeof x === "string" ? x : "").replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
