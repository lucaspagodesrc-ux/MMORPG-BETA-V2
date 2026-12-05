// v4.2.0: convidados e "Indique um amigo".
//  • Convidado: conta "convidado_xxxxxx" com senha aleatória que ninguém vê; vira conta normal quando o jogador salva (usuário + senha).
//  • Indicação: o link ?ref=CÓDIGO marca quem indicou (accounts.ref_by). Quando um personagem da conta indicada chega ao Nv 30,
//    os dois ganham por correio uma montaria INCOMUM aleatória que dura 7 dias. Proteções: nunca do mesmo IP de quem indicou,
//    1 indicação por IP para o mesmo padrinho, prêmio uma única vez por conta indicada, no máx. 30 prêmios por padrinho.
import { pool } from "./db";
import { sendMail } from "./mail";
const R: any = require("./rules.js");

export const GUEST_PREFIX = "convidado_";
export const REF_LEVEL = 30, REF_MAX = 30, MT_DAYS = 7;
export const refCode = (id: number) => "v" + id.toString(36);
export const refId = (code: unknown) => { const m = /^v([0-9a-z]{1,8})$/i.exec(String(code || "")); return m ? parseInt(m[1], 36) : 0; };

/** marca a indicação numa conta recém-criada (se passar nas proteções) */
export async function applyRef(newId: number, code: unknown, ip: string) {
  const rid = refId(code); if (!rid || rid === newId) return;
  const r = (await pool.query("select id, username, reg_ip, last_ip from accounts where id=$1", [rid])).rows[0];
  if (!r || String(r.username).startsWith("#bot_") || r.reg_ip === ip || r.last_ip === ip) return;   // mesmo IP de quem indicou: não vale
  const dup = await pool.query("select 1 from accounts where ref_by=$1 and reg_ip=$2 and id<>$3 limit 1", [rid, ip, newId]); if (dup.rowCount) return;
  await pool.query("update accounts set ref_by=$2 where id=$1 and ref_by is null", [newId, rid]);
}

function tempMount() {
  const ids = Object.keys(R.MTS).filter((k) => R.MTS[k].rar === 1 && !R.MTS[k].off); const id = ids[Math.floor(Math.random() * ids.length)];
  return id ? { k: "mt", id, n: 1, bd: 1, bx: Date.now() + MT_DAYS * 864e5 } : null;
}
/** chamado quando um personagem salva com Nv ≥ 30: paga o prêmio de indicação uma única vez */
export async function refLevel(accId: number, charName: string, level: number) {
  if (level < REF_LEVEL) return;
  const r = (await pool.query("update accounts set ref_done=true where id=$1 and ref_by is not null and not ref_done returning ref_by", [accId])).rows[0]; if (!r) return;
  const paid = (await pool.query("select count(*)::int n from accounts where ref_by=$1 and ref_done", [r.ref_by])).rows[0].n;
  const mA = tempMount(), mB = tempMount(); if (!mA || !mB) return;
  const nome = (m: any) => (R.MTS[m.id] || {}).n || "Montaria";
  await sendMail(accId, { kind: "sys", title: "🤝 Prêmio de indicação", body: `Você chegou ao nível ${REF_LEVEL}! Como entrou pelo convite de um amigo, ganhou a montaria ${nome(mA)} por ${MT_DAYS} dias.`, gold: 0, items: [{ item: mA, qty: 1 }] });
  if (paid <= REF_MAX) await sendMail(r.ref_by, { kind: "sys", title: "🤝 Seu amigo chegou ao nível 30!", body: `${charName} entrou pelo seu link e chegou ao nível ${REF_LEVEL}. Prêmio: montaria ${nome(mB)} por ${MT_DAYS} dias.`, gold: 0, items: [{ item: mB, qty: 1 }] });
}

/** limpeza diária: convidados que nunca salvaram a conta, sem entrar há 60 dias e sem personagem acima do Nv 20 */
export async function guestCleanup() {
  const r = await pool.query(`delete from accounts a where a.guest and coalesce(a.last_seen, a.created_at) < now() - interval '60 days'
     and not exists (select 1 from characters c where c.account_id=a.id and c.level > 20)`);
  if (r.rowCount) console.log("[convidados] contas abandonadas removidas:", r.rowCount);
}
