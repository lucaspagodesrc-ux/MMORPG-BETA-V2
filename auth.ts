import { bagExp, bagApply } from "./bag";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Router, Request, Response, NextFunction } from "express";
import { pool } from "./db";
import { guildCharDeleted } from "./guild";
import { GUEST_PREFIX, applyRef, refCode } from "./referral";
const R: any = require("./rules.js");

const SECRET =
  process.env.JWT_SECRET ||
  (() => {
    if (process.env.NODE_ENV === "production") throw new Error("Defina a variável JWT_SECRET.");
    console.warn("JWT_SECRET ausente: usando segredo aleatório de desenvolvimento.");
    return crypto.randomBytes(32).toString("hex");
  })();

// Conta GM (testes e eventos). Usuário e senha vêm SÓ das variáveis do servidor (/etc/mmorpg.env: GM_USER / GM_PASS).
// Sem GM_PASS definida, o login de GM fica desligado (nenhuma senha fica escrita no código).
const GM_USER = (process.env.GM_USER || "GM123").toLowerCase();
const GM_PASS = process.env.GM_PASS || "";
async function ensureGm(accountId: number) {
  const cur = await pool.query("select id,class,data from characters where account_id=$1", [accountId]);
  for (const cls of CLASSES) {
    const row = cur.rows.find((r: any) => r.class === cls);
    if (!row) { await saveChar(accountId, R.gmChar(cls)); continue; }
    const d = row.data || {};
    if (!d.gm || d.level < R.MAX_LEVEL) await saveChar(accountId, R.gmChar(cls, R.migrate(d)));
  }
}

export const CLASSES = ["guerreiro", "arqueiro", "mago", "assassino", "cavaleiro", "tanque", "pierrot", ...R.CLS_GM];   // v4.43.0: Necromante e Druida (teste): só na conta GM
export type AuthUser = { id: number; username: string };

export const signToken = (u: AuthUser) => jwt.sign({ id: u.id, username: u.username }, SECRET, { expiresIn: "30d" });
export function verifyToken(t: unknown): AuthUser | null {
  try {
    const p = jwt.verify(String(t), SECRET) as AuthUser;
    return p && typeof p.id === "number" ? p : null;
  } catch {
    return null;
  }
}

/* v3.8.2: quem entra pela ponte do site (Cloudflare) chega com o IP do Cloudflare; o IP real vem em X-Valdoria-IP.
   Esse cabeçalho só vale quando a conexão vem mesmo do Cloudflare (faixas oficiais), senão qualquer um poderia inventar um IP. */
const CF4 = ["173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"]
  .map((c) => { const [a, b] = c.split("/"); return [a.split(".").reduce((x, o) => x * 256 + Number(o), 0), Number(b)] as [number, number]; });
const CF6 = ["2400:cb00:", "2606:4700:", "2803:f800:", "2405:b500:", "2405:8100:", "2a06:98c", "2a06:98d", "2a06:98e", "2a06:98f", "2c0f:f248:"];
function isCF(ip: string) {
  ip = ip.replace(/^::ffff:/, "").toLowerCase();
  if (ip.includes(":")) return CF6.some((p) => ip.startsWith(p));
  const n = ip.split(".").reduce((x, o) => x * 256 + Number(o), 0);
  return CF4.some(([a, b]) => Math.floor(n / 2 ** (32 - b)) === Math.floor(a / 2 ** (32 - b)));
}
export function clientIp(req: Request) { const ip = req.ip || "?", v = req.get("x-valdoria-ip"); return v && isCF(ip) ? v : ip; }
// Limite simples de tentativas por IP (em memória).
const hits = new Map<string, { n: number; reset: number }>();
function limit(req: Request, res: Response, next: NextFunction) {
  const k = clientIp(req), now = Date.now();
  let h = hits.get(k);
  if (!h || now > h.reset) hits.set(k, (h = { n: 0, reset: now + 10 * 60_000 }));
  if (++h.n > 30) return res.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos." });
  next();
}

function authed(req: Request, res: Response, next: NextFunction) {
  const u = verifyToken((req.headers.authorization || "").replace(/^Bearer /, ""));
  if (!u) return res.status(401).json({ error: "Sessão expirada. Entre novamente." });
  (req as any).user = u;
  next();
}

const DUMMY = bcrypt.hashSync("dummy-password", 10);
export const authRouter = Router();

authRouter.post("/register", limit, async (req, res) => {
  const { username, password } = req.body || {};
  if (!/^[A-Za-z0-9_]{3,20}$/.test(String(username))) return res.status(400).json({ error: "Usuário: 3 a 20 letras, números ou _." });
  if (String(username).toLowerCase() === GM_USER || String(username).toLowerCase().startsWith(GUEST_PREFIX)) return res.status(409).json({ error: "Esse usuário já existe." });
  if (typeof password !== "string" || password.length < 6 || password.length > 72) return res.status(400).json({ error: "A senha deve ter de 6 a 72 caracteres." });
  try {
    const hash = await bcrypt.hash(password, 10);
    const ip = clientIp(req), r = await pool.query("insert into accounts(username,pass_hash,reg_ip,last_ip,last_seen) values($1,$2,$3,$3,now()) returning id,username", [username, hash, ip]);
    try { await applyRef(r.rows[0].id, (req.body || {}).ref, ip); } catch (e) { console.error("ref", e); }
    res.json({ token: signToken(r.rows[0]) });
  } catch (e: any) {
    if (e.code === "23505") return res.status(409).json({ error: "Esse usuário já existe." });
    console.error(e);
    res.status(500).json({ error: "Erro no servidor." });
  }
});

/* v4.2.0: jogar sem cadastro — conta de convidado (até 3 por IP por dia); o jogador salva depois com usuário e senha */
authRouter.post("/guest", limit, async (req, res) => {
  try {
    const ip = clientIp(req);
    const n = (await pool.query("select count(*)::int n from accounts where guest and reg_ip=$1 and created_at > now() - interval '1 day'", [ip])).rows[0].n;
    if (n >= 3) return res.status(429).json({ error: "Muitas contas de convidado deste local hoje. Crie uma conta com usuário e senha." });
    const hash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
    for (let t = 0; t < 5; t++) {
      const u = GUEST_PREFIX + crypto.randomBytes(4).toString("hex").slice(0, 6);
      try {
        const r = await pool.query("insert into accounts(username,pass_hash,guest,reg_ip,last_ip,last_seen) values($1,$2,true,$3,$3,now()) returning id,username", [u, hash, ip]);
        try { await applyRef(r.rows[0].id, (req.body || {}).ref, ip); } catch (e) { console.error("ref", e); }
        return res.json({ token: signToken(r.rows[0]), guest: true });
      } catch (e: any) { if (e.code !== "23505") throw e; }
    }
    res.status(500).json({ error: "Tente de novo." });
  } catch (e) { console.error(e); res.status(500).json({ error: "Erro no servidor." }); }
});
/* convidado escolhe usuário e senha: a conta (personagens, itens, baú) continua a mesma */
authRouter.post("/claim", limit, authed, async (req, res) => {
  const u = (req as any).user as AuthUser, { username, password } = req.body || {};
  if (!/^[A-Za-z0-9_]{3,20}$/.test(String(username))) return res.status(400).json({ error: "Usuário: 3 a 20 letras, números ou _." });
  if (String(username).toLowerCase() === GM_USER || String(username).toLowerCase().startsWith(GUEST_PREFIX)) return res.status(409).json({ error: "Esse usuário já existe." });
  if (typeof password !== "string" || password.length < 6 || password.length > 72) return res.status(400).json({ error: "A senha deve ter de 6 a 72 caracteres." });
  try {
    const r = await pool.query("update accounts set username=$2, pass_hash=$3, guest=false where id=$1 and guest returning id,username", [u.id, username, await bcrypt.hash(password, 10)]);
    if (!r.rowCount) return res.status(400).json({ error: "Esta conta já tem usuário e senha." });
    res.json({ token: signToken(r.rows[0]), username: r.rows[0].username });
  } catch (e: any) {
    if (e.code === "23505") return res.status(409).json({ error: "Esse usuário já existe." });
    console.error(e); res.status(500).json({ error: "Erro no servidor." });
  }
});

authRouter.post("/login", limit, async (req, res) => {
  const { username, password } = req.body || {};
  const isGm = String(username || "").toLowerCase() === GM_USER;
  if (isGm && (!GM_PASS || String(password || "") !== GM_PASS)) return res.status(401).json({ error: "Usuário ou senha inválidos." });
  let r = await pool.query("select id,username,pass_hash from accounts where lower(username)=lower($1)", [String(username || "")]);
  if (isGm) {
    if (!r.rows[0]) { await pool.query("insert into accounts(username,pass_hash) values($1,$2) on conflict do nothing", [String(username), await bcrypt.hash(GM_PASS, 10)]); r = await pool.query("select id,username,pass_hash from accounts where lower(username)=lower($1)", [String(username)]); }
    else if (!(await bcrypt.compare(GM_PASS, r.rows[0].pass_hash))) { await pool.query("update accounts set pass_hash=$2 where id=$1", [r.rows[0].id, await bcrypt.hash(GM_PASS, 10)]); r = await pool.query("select id,username,pass_hash from accounts where id=$1", [r.rows[0].id]); }
    await ensureGm(r.rows[0].id);
  }
  const row = r.rows[0];
  const ok = await bcrypt.compare(String(password || ""), row ? row.pass_hash : DUMMY);
  if (!row || !ok) return res.status(401).json({ error: "Usuário ou senha inválidos." });
  res.json({ token: signToken({ id: row.id, username: row.username }) });
});

// Lista os personagens da conta. Personagens antigos são ajustados às regras novas (nunca apagados).
authRouter.get("/account", authed, async (req, res) => {
  const u = (req as any).user as AuthUser;
  if (u.username.toLowerCase() === GM_USER) await ensureGm(+u.id).catch(() => {});   // v4.43.0: o GM já logado também ganha os personagens das classes de teste
  const [c, a] = await Promise.all([
    pool.query("select id,data from characters where account_id=$1 order by updated_at", [u.id]),
    pool.query("update accounts set last_ip=$2, last_seen=now() where id=$1 returning stash, guest, (select count(*)::int from accounts x where x.ref_by=$1) refs, (select count(*)::int from accounts x where x.ref_by=$1 and x.ref_done) refok", [u.id, clientIp(req)]),
  ]);
  const chars: any[] = [];
  const xb = await bagExp(u.id);   // v3.6.8: abas temporárias
  for (const row of c.rows) {
    const d = row.data || {};
    const old = d.v !== R.VERSION;
    try {
      const ch = R.migrate(d);
      const bg = await bagApply(u.id, xb, ch.inv, null, ch.name); ch.xbag = xb;
      if (old || bg) await saveChar(u.id, ch);
      chars.push(ch);
    } catch (e) { console.error("migrate", row.id, e); chars.push(d); }
  }
  const st0 = a.rows[0]?.stash || [];
  const stash = R.migrateStash(st0);
  await bagApply(u.id, xb, null, stash);
  if (JSON.stringify(st0) !== JSON.stringify(stash)) await saveStash(u.id, stash);
  const A0 = a.rows[0] || {};
  res.json({ username: u.username, chars, stash, xbag: xb, guest: !!A0.guest, ref: refCode(u.id), refs: A0.refs || 0, refok: A0.refok || 0, token: signToken(u) });   // v4.2.0: token renovado a cada entrada (convidado não perde a conta enquanto jogar)
});

const cleanName = (s: any) => String(s || "").replace(/[\u0000-\u001f<>&"]/g, "").replace(/\s+/g, " ").trim();
const nameErr = (nm: string) => (nm.length < 2 || nm.length > 16 ? "O nome é obrigatório: de 2 a 16 caracteres." : "");
async function nameTaken(nm: string, exceptId = "") {
  const r = await pool.query("select 1 from characters where lower(name)=lower($1) and id<>$2 limit 1", [nm, exceptId]);
  return r.rowCount! > 0;
}
const NAME_USED = "Esse nome já está em uso. Escolha outro.";

authRouter.post("/chars", authed, async (req, res) => {
  const u = (req as any).user as AuthUser;
  const { cls, name, fem, lk } = req.body || {};
  const nm = cleanName(name);
  if (!CLASSES.includes(cls)) return res.status(400).json({ error: "Classe inválida." });
  if (R.CLS_OFF && R.CLS_OFF[cls]) return res.status(400).json({ error: "Essa classe está indisponível no momento." });   // v2.3.9: Tanque fora por enquanto
  if (R.CLS_GM.includes(cls) && u.username.toLowerCase() !== GM_USER) return res.status(400).json({ error: "Essa classe ainda está em teste." });
  if (nameErr(nm)) return res.status(400).json({ error: nameErr(nm) });
  if (!R.lkOk(lk)) return res.status(400).json({ error: "Escolha o visual do personagem (olhos, cabelo, rosto e pele)." });   // v1.95
  if (R.lkGMHair(lk)) return res.status(400).json({ error: "Esse cabelo ainda está em teste (só GM)." });   // v4.6.0
  if (await nameTaken(nm)) return res.status(409).json({ error: NAME_USED });
  const n = await pool.query("select count(*)::int as n from characters where account_id=$1", [u.id]);
  if (n.rows[0].n >= 6 && u.username.toLowerCase() !== GM_USER) return res.status(400).json({ error: "Limite de 6 personagens." });
  const c = R.newChar(cls, nm, fem === true || fem === 1 ? 1 : 0, lk); c.nmOk = 1;   // v1.77: masculino/feminino (só aparência)
  try { await saveChar(u.id, c); } catch (e: any) { if (e?.code === "23505") return res.status(409).json({ error: NAME_USED }); throw e; }
  res.json({ char: c });
});

// Escolha do nome de um personagem que ainda não tem nome (os antigos "Mago 1", "Assassino 2"...).
authRouter.post("/chars/:id/name", authed, async (req, res) => {
  const u = (req as any).user as AuthUser;
  const id = String(req.params.id);
  const nm = cleanName(req.body?.name);
  const cur = await pool.query("select data from characters where id=$1 and account_id=$2", [id, u.id]);
  if (!cur.rows[0]) return res.status(404).json({ error: "Personagem não encontrado." });
  const d = cur.rows[0].data || {};
  if (d.name) return res.status(400).json({ error: "Este personagem já tem nome." });
  if (nameErr(nm)) return res.status(400).json({ error: nameErr(nm) });
  if (await nameTaken(nm, id)) return res.status(409).json({ error: NAME_USED });
  const c = R.migrate(d); c.name = nm; c.nmOk = 1;
  try { await saveChar(u.id, c); } catch (e: any) { if (e?.code === "23505") return res.status(409).json({ error: NAME_USED }); throw e; }
  res.json({ char: c });
});

// v1.95: personagens antigos escolhem o visual (obrigatório antes de entrar no jogo). v1.96: quem já tem visual pode mudar sobrancelha, barba e bigode.
authRouter.post("/chars/:id/look", authed, async (req, res) => {
  const u = (req as any).user as AuthUser;
  const id = String(req.params.id), lk = req.body?.lk;
  if (!R.lkOk(lk)) return res.status(400).json({ error: "Visual inválido." });
  const cur = await pool.query("select data from characters where id=$1 and account_id=$2", [id, u.id]);
  if (!cur.rows[0]) return res.status(404).json({ error: "Personagem não encontrado." });
  const c = R.migrate(cur.rows[0].data || {});
  // v2.1.9: o visual é definitivo depois de escolhido (só volta a ser editável quando R.LOOK_VER sobe numa atualização)
  if (!R.lkCanEdit(c)) return res.status(403).json({ error: "O visual deste personagem já foi definido e não pode mais ser alterado." });
  if (R.lkGMHair(lk) && !c.gm) return res.status(403).json({ error: "Esse cabelo ainda está em teste (só GM)." });   // v4.6.0
  c.lk = R.lkFix(lk, c.fem); c.lkv = R.LOOK_VER; await saveChar(u.id, c);
  res.json({ char: c });
});

authRouter.delete("/chars/:id", authed, async (req, res) => {
  const u = (req as any).user as AuthUser;
  const cid = String(req.params.id);
  if ((await pool.query("select 1 from characters where id=$1 and account_id=$2", [cid, u.id])).rowCount) await guildCharDeleted(cid);   // sai da guilda antes (o líder passa o cargo)
  await pool.query("delete from characters where id=$1 and account_id=$2", [cid, u.id]);
  res.json({ ok: true });
});

export async function saveChar(accountId: number, c: any) {
  await pool.query(
    `insert into characters(id,account_id,name,class,level,data) values($1,$2,$3,$4,$5,$6)
     on conflict (id) do update set name=$3,class=$4,level=$5,data=$6,updated_at=now() where characters.account_id=$2`,
    [c.id, accountId, c.name, c.cls, c.level, c]
  );
}
export async function saveStash(accountId: number, stash: any[]) {
  await pool.query("update accounts set stash=$2 where id=$1", [accountId, JSON.stringify(stash)]);
}
export async function loadCharacter(accountId: number, charId: string) {
  const r = await pool.query("select data from characters where id=$1 and account_id=$2", [charId, accountId]);
  if (!r.rows[0]) return undefined;
  const c = R.migrate(r.rows[0].data);
  if (c.gm && c.level < R.MAX_LEVEL) { const inv = c.inv, eq = c.eq; const g = R.gmChar(c.cls, c); g.inv = inv; g.eq = eq; return g; }   // v3.5: GM sempre no nível máximo (mesmo entrando sem refazer o login), sem mexer na mochila nem no equipamento
  return c;
}
export async function loadStash(accountId: number) {
  const r = await pool.query("select stash from accounts where id=$1", [accountId]);
  return R.migrateStash(r.rows[0]?.stash || []);
}
