// v4.3.0: Calendário de login de 7 dias (por conta). Um prêmio por dia (virada à meia-noite de Brasília);
// faltar um dia volta para o Dia 1; depois do Dia 7 recomeça. Ouro e itens chegam pelo Correio; diamantes vão
// direto para o personagem que recebeu.
import { pool } from "./db";
import { sendMail, mailNotify } from "./mail";
const R: any = require("./rules.js");

export const CAL_DAYS = 7;
/** data (AAAA-MM-DD) em Brasília, `off` dias para trás */
export const brDay = (off = 0) => new Date(Date.now() - 3 * 3600e3 - off * 864e5).toISOString().slice(0, 10);
const goldF = (lv: number) => 1 + Math.max(1, lv | 0) / 50;
/** ingresso do calabouço mais alto que o nível já permite (ou o primeiro) */
export function calTix(lv: number) {
  const ok = R.DUNGEONS.filter((d: any) => (d.minLevel || 0) <= lv).sort((a: any, b: any) => b.minLevel - a.minLevel);
  return (ok[0] || R.DUNGEONS[0]).id as string;
}
/** prêmio de cada dia (1..7) para um personagem do nível lv */
export function calReward(day: number, lv: number) {
  const f = goldF(lv);
  switch (day) {
    case 1: return { gold: Math.round(1e5 * f) };
    case 2: return { items: [{ item: { k: "pot", id: "hp2" }, qty: 20 }, { item: { k: "pot", id: "mp2" }, qty: 20 }] };
    case 3: return { gold: Math.round(3e5 * f) };
    case 4: return { dia: 5 };
    case 5: return { items: [{ item: { k: "mat", id: "ferro" }, qty: 10 }, { item: { k: "mat", id: "essencia" }, qty: 10 }] };
    case 6: return { gold: Math.round(1e6 * f) };
    default: return { dia: 20, items: [{ item: { k: "tix", id: calTix(lv) }, qty: 1 }] };
  }
}
/** próximo dia a receber e se já recebeu hoje */
export function calNext(row: any) {
  const last = row && row.cal_last ? String(row.cal_last) : "", d = (row && row.cal_day) | 0;
  const today = brDay(), yest = brDay(1);
  if (last === today) return { day: d, done: true };
  return { day: last === yest ? (d % CAL_DAYS) + 1 : 1, done: false };
}
async function calRow(accId: number) {
  return (await pool.query("select cal_day, to_char(cal_last,'YYYY-MM-DD') as cal_last from accounts where id=$1", [accId])).rows[0];
}
export async function calState(s: any) {
  const n = calNext(await calRow(s.acc.id)), lv = s.c.level | 0;
  return { day: n.day, done: n.done, rw: Array.from({ length: CAL_DAYS }, (_, i) => calReward(i + 1, lv)) };
}
export async function calSend(s: any) {
  try { s.client.send("cal", await calState(s)); } catch (e) { console.error("calSend", e); }
}
/** recebe o prêmio do dia. touch/sync: callbacks da sala para gravar e atualizar o personagem */
export async function calClaim(room: any, s: any, touch: () => void, sync: () => void) {
  if (s.calBusy) return; s.calBusy = 1;
  try {
    const accId = s.acc.id, today = brDay(), n = calNext(await calRow(accId));
    if (n.done) { s.client.send("cal", { ...(await calState(s)), msg: "Você já recebeu o prêmio de hoje. Volte amanhã!" }); return; }
    // só grava se ninguém recebeu hoje (dois personagens da conta ao mesmo tempo)
    const u = await pool.query("update accounts set cal_day=$2, cal_last=$3::date where id=$1 and (cal_last is null or cal_last<>$3::date) returning id", [accId, n.day, today]);
    if (!u.rowCount) { s.client.send("cal", { ...(await calState(s)), msg: "Você já recebeu o prêmio de hoje." }); return; }
    const rw: any = calReward(n.day, s.c.level | 0);
    if (rw.dia) { s.c.dia = Math.min(R.DIA_MAX || 1e9, (s.c.dia || 0) + rw.dia); touch(); sync(); }
    if (rw.gold || (rw.items && rw.items.length)) {
      await sendMail(accId, { kind: "sys", title: `📅 Calendário — Dia ${n.day}`, body: `Prêmio do Dia ${n.day} do calendário de login. Volte amanhã para o próximo!`, gold: rw.gold || 0, items: rw.items || [] });
      mailNotify(room, accId);
    }
    s.client.send("cal", { ...(await calState(s)), got: n.day });
  } catch (e) { console.error("calClaim", e); }
  finally { s.calBusy = 0; }
}
