// v3.6.8: abas temporárias da mochila e do baú (+2 abas de 24 espaços cada, por 7 dias).
// accounts.xbag = fim do prazo (ms). Fica nulo até a primeira entrada; depois de vencido nunca é renovado.
import { pool } from "./db";
import { sendMail } from "./mail";
const R: any = require("./rules.js");

/** fim do prazo da conta; na primeira vez começa a contar agora */
export async function bagExp(accId: number): Promise<number> {
  const r = await pool.query("update accounts set xbag=coalesce(xbag,$2) where id=$1 returning xbag", [accId, Date.now() + R.XBAG_MS]);
  return Number(r.rows[0]?.xbag || 0);
}

/** ajusta mochila e/ou baú ao prazo; o que não couber depois de vencer vai para o correio. Devolve true se mudou algo */
export async function bagApply(accId: number, exp: number, inv: any[] | null, stash: any[] | null, who = ""): Promise<boolean> {
  const on = exp > Date.now();
  const l0 = (inv ? inv.length : 0) + (stash ? stash.length : 0);
  const left: any[] = [];
  if (inv) left.push(...R.bagFit(inv, R.INV_SIZE, on));
  if (stash) left.push(...R.bagFit(stash, R.STASH_SIZE, on));
  for (let i = 0; i < left.length; i += 10) {
    const items = left.slice(i, i + 10).map((it: any) => ({ item: it, qty: it.k === "mat" || it.k === "pot" || it.k === "tix" ? it.n || 1 : 1 }));
    await sendMail(accId, { kind: "sys", title: "⏳ Itens das abas temporárias", body: `As abas extras da mochila e do baú venceram${who ? " (" + who + ")" : ""}. Estes itens não cabiam nos espaços normais e foram guardados aqui.`, items });
  }
  return l0 !== (inv ? inv.length : 0) + (stash ? stash.length : 0) || left.length > 0;
}
