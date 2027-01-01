/* v5.0.0: ASSINATURAS — o poder final de cada caminho da árvore é um efeito próprio, que acontece de um jeito diferente (R.TKA).
   Tudo aqui é EXTRA: o golpe normal da habilidade continua no cast(). M = dano total do golpe; as frações são as do texto em rules.js. */
export interface SigCtx {
  n: number; s: any; M: number; el: string; inst: number; T0: number; R: number; ux: number; uz: number; dur: number; base: boolean; sv?: boolean;
  tgt: any; ok: () => boolean; cen: () => { x: number; z: number }; o: () => any;
}
const CH = [40, 41, 42, 43, 44, 45, 46, 47];
export function tkSig(W: any, c: SigCtx) {
  const { n, s, M, el, inst, T0, ux, uz } = c, L = (ms: number, f: () => void) => W.later(ms, () => { if (c.ok()) f(); });
  const eu = () => W.playerOf(s), fx = (m: any) => W.tkFx(s, { k: "sg", n, el, ...m }), R0 = Math.min(5, Math.max(2.4, c.R));
  const idOf = (q: any) => (q.pv ? "p" + q.pv.client.sessionId : q.m.id), perto = (x: number, z: number, r: number) => W.tvPerto(s, x, z, r);
  const area = (x: number, z: number, r: number, k: number, x2?: any) => W.hitArea(s, x, z, r, M * k, { ...c.o(), ...x2 });
  const um = (q: any, k: number, x2?: any) => { if (q && q.m.alive) W.hit(s, q, M * k, { ...c.o(), ...x2 }); };
  const alvo = () => (c.tgt && c.tgt.m.alive && !c.tgt.virt ? c.tgt : null) || (() => { const q = c.cen(); return perto(q.x, q.z, R0 + 1)[0]; })();
  /* corre uma linha acertando cada inimigo uma vez */
  const linha = (a: any, b: any, w: number, vel: number, k: number, seen = new Set()) => { const dx = b.x - a.x, dz = b.z - a.z, D = Math.hypot(dx, dz) || 1; for (let q = 0; q <= D; q += 0.8) L(q / vel * 1000, () => W.hitNear(s, a.x + dx / D * q, a.z + dz / D * q, w, M * k, c.o(), seen)); };
  const ate = (a: any, vx: number, vz: number, D: number) => { let e = 0; while (e < D && W.livre(inst, a.x, a.z, a.x + vx * (e + 0.5), a.z + vz * (e + 0.5))) e += 0.5; return { x: a.x + vx * e, z: a.z + vz * e }; };
  const puxavel = (q: any) => !q.pv && !q.boss && !q.T.dummy && !q.T.node && !q.T.gate && !q.T.nw;
  const move = (q: any, x: number, z: number) => { if (W.livre(inst, q.m.x, q.m.z, x, z)) { q.m.x = x; q.m.z = z; } };
  if (CH.includes(n)) return buff();
  L(T0 + 90, () => {
    const C = { ...c.cen() }, P = eu();
    switch (n) {
      case 1: { fx({ x: P.x, z: P.z, ms: 15000 }); let n1 = 0, prox = 0; const B = s.tkSg || (s.tkSg = {}), tk = (B[1] = (B[1] || 0) + 1);   // v6.2.0: consumíveis — cada esfera acerta uma vez e some; usar de novo troca as que sobraram
          for (let t = 900; t <= 15000; t += 300) L(t, () => { if (B[1] !== tk || n1 >= 3 || t < prox) return; const p = eu(), q = perto(p.x, p.z, 8)[0]; if (!q) return; prox = t + 800; fx({ e: 1, x: p.x, z: p.z, id: idOf(q), j: n1++ }); L(260, () => um(q, 0.05)); }); break; }
      case 2: { const v = { ...C }; let de = { ...C }; fx({ ...C, ms: 4000 }); for (let j = 1; j <= 8; j++) L(j * 500, () => { const q = perto(v.x, v.z, 8).find((w: any) => Math.hypot(w.m.x - v.x, w.m.z - v.z) > 0.6 || j % 2) as any; de = { ...v };
          if (q) { const dx = q.m.x - v.x, dz = q.m.z - v.z, D = Math.hypot(dx, dz) || 1, a = Math.min(1.5, D); const x = v.x + dx / D * a, z = v.z + dz / D * a; if (W.livre(inst, v.x, v.z, x, z)) { v.x = x; v.z = z; } } fx({ e: 1, x: de.x, z: de.z, x2: v.x, z2: v.z }); area(v.x, v.z, 1.9, 0.02); }); break; }
      case 3: { fx({ ...C, r: R0 + 1, ms: 1200 }); const Q = perto(C.x, C.z, R0 + 2).filter(puxavel); for (let j = 1; j <= 10; j++) L(j * 100, () => Q.forEach((q: any, k: number) => { if (q.m.alive) { const a = k * 2.4, gx = C.x + Math.cos(a) * 0.9, gz = C.z + Math.sin(a) * 0.9; move(q, q.m.x + (gx - q.m.x) * 0.22, q.m.z + (gz - q.m.z) * 0.22); } })); L(1200, () => area(C.x, C.z, R0, 0.15)); break; }
      case 4: { const p0 = { x: P.x, z: P.z }, dd = Math.hypot(C.x - p0.x, C.z - p0.z), vx = dd > 0.6 ? (C.x - p0.x) / dd : ux, vz = dd > 0.6 ? (C.z - p0.z) / dd : uz, D = Math.max(6, dd + 1.5); fx({ x: p0.x, z: p0.z, dx: vx, dz: vz, r: D, ms: 1300 });
          const a = new Set(), b = new Set(); for (let j = 0; j <= 26; j++) L(j * 50, () => { const u = j / 26, w = Math.sin(u * Math.PI), l = Math.sin(u * Math.PI * 2) * D * 0.22, p = eu(), ox = p0.x + (p.x - p0.x) * u, oz = p0.z + (p.z - p0.z) * u; W.hitNear(s, ox + vx * D * w - vz * l, oz + vz * D * w + vx * l, 1.5, M * 0.07, c.o(), u < 0.5 ? a : b); }); break; }
      case 5: { const a = Math.hypot(C.x - P.x, C.z - P.z) > 0.6 ? Math.atan2(C.z - P.z, C.x - P.x) : Math.atan2(uz, ux), wx = -Math.sin(a), wz = Math.cos(a), c0 = c.R && Math.hypot(C.x - P.x, C.z - P.z) < 0.6 ? { x: C.x + Math.cos(a) * 1.8, z: C.z + Math.sin(a) * 1.8 } : C;
          fx({ ...c0, dx: wx, dz: wz, ms: 4000 }); for (let j = 1; j <= 4; j++) L(j * 1000 - 200, () => { const seen = new Set(); for (let u = -3; u <= 3; u++) W.hitNear(s, c0.x + wx * u, c0.z + wz * u, 1.1, M * 0.04, { ...c.o(), slow: 1200 }, seen); }); break; }
      case 6: { const Q = perto(C.x, C.z, R0).slice(0, 12); if (!Q.length) break; fx({ ...C, ids: Q.map(idOf), ms: 2000 }); L(2000, () => Q.forEach((q: any) => um(q, 0.14))); break; }
      case 7: { const a = Math.hypot(C.x - P.x, C.z - P.z) > 0.6 ? Math.atan2(C.z - P.z, C.x - P.x) : Math.atan2(uz, ux), p = { x: P.x, z: P.z }; fx({ ...p, a, r: 9 }); for (let j = -2; j <= 2; j++) { const b = a + j * 0.2; linha(p, ate(p, Math.cos(b), Math.sin(b), 9), 0.8, 20, 0.05); } break; }
      case 8: { fx({ ...C, r: 6, ms: 1500 }); const cnt = new Map(); for (let j = 1; j <= 15; j++) L(j * 100, () => { const u = j / 15, a = u * 9.4, r = 0.4 + u * 5; for (let b = 0; b < 3; b++) { const x = C.x + Math.cos(a + b * 2.094) * r, z = C.z + Math.sin(a + b * 2.094) * r; for (const q of perto(x, z, 1.1)) { const k = cnt.get(q) || 0; if (k < 3) { cnt.set(q, k + 1); um(q, 0.05); } } } }); break; }
      case 9: rastro(5, 0.03, 2.3); break;
      case 10: { const q = alvo(); if (!q) break; const g = Math.random() * 6.28; for (let j = 0; j < 2; j++) L(250 + j * 330, () => { if (!q.m.alive) return; const a = g + j * 2.6; fx({ x: q.m.x + Math.cos(a) * 2.2, z: q.m.z + Math.sin(a) * 2.2, id: idOf(q), x2: q.m.x, z2: q.m.z, j }); L(240, () => area(q.m.x, q.m.z, 1.4, 0.075)); }); break; }
      case 11: for (let j = 0; j < 4; j++) L(j * 380, () => { const Q = perto(C.x, C.z, R0 + 3), q = Q[j % Math.max(1, Q.length)], x = q ? q.m.x : C.x + Math.cos(j * 2) * 2, z = q ? q.m.z : C.z + Math.sin(j * 2) * 2; fx({ x, z, j }); L(330, () => area(x, z, 1.5, 0.04)); }); break;
      case 12: { const V = [0, 1, 2].map((j) => ({ x: C.x + Math.cos(j * 2.094 + 0.5) * 1.5, z: C.z + Math.sin(j * 2.094 + 0.5) * 1.5, u: 0 })); fx({ p: V.map((q) => [q.x, q.z]), ms: 8000, x: C.x, z: C.z });
          for (let t = 900; t <= 8000; t += 350) L(t, () => { const v = V.findIndex((q) => !q.u && perto(q.x, q.z, 1.3).length > 0); if (v < 0) return; V[v].u = 1; fx({ e: 1, j: v, x: V[v].x, z: V[v].z }); area(V[v].x, V[v].z, 2, 0.05); }); break; }
      case 13: { const t0 = alvo(); if (!t0) break; const Q = [t0, ...W.tvPerto(s, t0.m.x, t0.m.z, 7, t0).slice(0, 3)]; fx({ x: C.x, z: C.z, ids: Q.map(idOf), ms: 3200 }); for (let j = 1; j <= 3; j++) L(j * 1000, () => Q.forEach((q: any) => um(q, 0.05))); break; }
      case 14: { const Q = perto(C.x, C.z, R0).slice(0, 5); if (!Q.length) break; Q.forEach((q: any) => um(q, 0.1)); fx({ x: C.x, z: C.z, p: Q.map((q: any) => [q.m.x, q.m.z]) }); if (!c.sv) L(650, () => { const v = 0.012 * Q.length; W.pvp.heal(s, Math.round(W.stats(s).maxHp * v)); s.client.send("tkb", { k: "cu", v, i: 0 }); }); break; }
      case 15: { const q = alvo(); if (!q) break; fx({ x: q.m.x, z: q.m.z, id: idOf(q) }); L(380, () => { um(q, 0.13); if (q.m.alive && puxavel(q) && !q.T.wb && !q.T.chest && !q.T.iv && q.m.hp < q.m.maxHp * 0.1) W.dot(s, q, Math.ceil(q.m.hp), 0, "x"); }); break; }
      case 16: { fx({ ...C, r: 2, ms: 2400 }); for (let j = 0; j < 3; j++) L(200 + j * 750, () => area(C.x, C.z, 2, 0.05, j ? null : { stun: 250 })); break; }
      case 17: { const a = Math.hypot(C.x - P.x, C.z - P.z) > 0.6 ? Math.atan2(C.z - P.z, C.x - P.x) : Math.atan2(uz, ux), seen = new Set(), F: number[][] = []; for (let j = -1; j <= 1; j++) { const b = a + j * 0.75, m = ate(C, Math.cos(b), Math.sin(b), 3.2), f = ate(m, Math.cos(b + j * 0.35 + 0.3), Math.sin(b + j * 0.35 + 0.3), 3), g = ate(m, Math.cos(b + j * 0.35 - 0.3), Math.sin(b + j * 0.35 - 0.3), 3); F.push([m.x, m.z, f.x, f.z, g.x, g.z]); linha(C, m, 1, 16, 0.13, seen); L(200, () => { linha(m, f, 1, 16, 0.13, seen); linha(m, g, 1, 16, 0.13, seen); }); } fx({ ...C, p: F }); break; }
      case 18: for (let j = 0; j < 3; j++) L(j * 550, () => { const q = c.cen(), r = 2.6 + j * 1.3; fx({ x: q.x, z: q.z, r, j }); L(140, () => area(q.x, q.z, r, 0.05)); }); break;
      case 19: { const v = { x: P.x + (C.x - P.x) * 0.6 + uz * 1.2, z: P.z + (C.z - P.z) * 0.6 - ux * 1.2 }; if (!W.livre(inst, P.x, P.z, v.x, v.z)) { v.x = P.x; v.z = P.z; } fx({ ...v, ms: 4600 }); for (let j = 1; j <= 5; j++) L(j * 850, () => { const q = perto(v.x, v.z, 9)[0]; if (!q) return; fx({ e: 1, ...v, id: idOf(q) }); L(200, () => um(q, 0.03)); }); break; }
      case 20: { fx({ ...C, r: 2.8, ms: 1400 }); L(1400, () => area(C.x, C.z, 2.8, 0.15, { stun: 300 })); break; }
      case 21: { const Q = perto(C.x, C.z, Math.max(5, R0)).slice(0, 5); fx({ ...C, p: Q.map((q: any) => [q.m.x, q.m.z]) }); Q.forEach((q: any, j: number) => { const x = q.m.x, z = q.m.z; L(260 + j * 110, () => area(x, z, 1.1, Q.length > 1 ? 0.1 : 0.14, { lift: 500 })); }); break; }
      case 22: { const q = c.cen(); fx({ x: q.x, z: q.z, r: 4.6 }); L(240, () => area(q.x, q.z, 4.6, 0.13)); break; }
      case 23: { const q = c.cen(); fx({ x: q.x, z: q.z, r: 3.6, ms: 4000 }); let dado = 0; for (let j = 1; j <= 4; j++) L(j * 950, () => { area(q.x, q.z, 3.6, 0.03, { slow: 1200 }); const p = eu(); if (!dado && Math.hypot(p.x - q.x, p.z - q.z) < 3.9) { dado = 1; W.addBuff(s, "twshd2", 0.12, 4); s.client.send("tkb", { k: "twshd2", v: 0.12, d: 4, i: 0 }); } }); break; }
      case 24: { const Q = perto(P.x, P.z, 11); if (!Q.length) break; const I = [0, 1, 2, 3].map((j) => Q[j % Q.length]); fx({ x: P.x, z: P.z, ids: I.map(idOf), ms: 900 }); I.forEach((q: any, j: number) => L(700 + j * 130, () => um(q, 0.04))); break; }
      case 25: { const a = Math.atan2(uz, ux) + Math.PI / 4; fx({ ...C, a, r: 4.5 }); for (let j = 0; j < 2; j++) L(120 + j * 220, () => { const b = a + j * Math.PI / 2, x = Math.cos(b), z = Math.sin(b); W.hitLine(s, C.x - x * 4.5, C.z - z * 4.5, x, z, 9, 1.8, M * 0.075, c.o()); }); break; }
      case 26: { const vx = ux, vz = uz, a0 = { x: P.x - vx * 1.5, z: P.z - vz * 1.5 }; fx({ ...a0, dx: vx, dz: vz, r: 10, ms: 900 }); const seen = new Set(); for (let j = 0; j <= 12; j++) L(j * 75, () => { const d = j / 12 * 10, n0 = seen.size; for (let w = -2; w <= 2; w++) W.hitNear(s, a0.x + vx * d - vz * w * 1.3, a0.z + vz * d + vx * w * 1.3, 0.9, M * 0.13, c.o(), seen); if (seen.size > n0) for (const q of [...seen].slice(n0) as any[]) if (puxavel(q) && q.m.alive) move(q, q.m.x + vx * 1.2, q.m.z + vz * 1.2); }); break; }
      case 27: { const q = alvo(), u = { ...C }; fx({ ...C, id: q ? idOf(q) : 0, ms: 4000 }); for (let j = 1; j <= 8; j++) L(j * 480, () => { if (q && q.m.alive) { u.x = q.m.x; u.z = q.m.z; } area(u.x, u.z, 1.8, 0.018); }); break; }
      case 28: { const a = Math.atan2(uz, ux); fx({ ...C, a, r: 5, ms: 2000 }); const ja = new Map(); for (let j = 0; j <= 24; j++) L(j * 83, () => { const b = a + j / 24 * Math.PI * 2; for (const v of [b, b + Math.PI]) { const x = Math.cos(v), z = Math.sin(v); for (const q of perto(C.x, C.z, 5)) { const rx = q.m.x - C.x, rz = q.m.z - C.z, t = rx * x + rz * z, pd = Math.abs(rx * z - rz * x); if (t > -0.3 && pd < 0.9 && (ja.get(q) || 0) < j - 5 + (ja.has(q) ? 0 : 99)) { ja.set(q, j); um(q, 0.045); } } } }); break; }
    }
  });
  function rastro(seg: number, k: number, r: number) {
    const V: any[] = []; for (let j = 0; j < seg * 2; j++) L(j * 500, () => { const p = eu(); V.push({ x: p.x, z: p.z }); if (V.length > 6) V.shift(); fx({ x: p.x, z: p.z, r: 1.3, ms: 3000 }); if (j % 2) { const seen = new Set(); for (const v of V) W.hitNear(s, v.x, v.z, r - 0.5, M * k, c.o(), seen); } });
  }
  /* efeitos que duram o tempo do buff */
  function buff() {
    const D = Math.max(4, Math.min(60, c.dur || 6)), B = s.tkSg || (s.tkSg = {}), tk = (B[n] = (B[n] || 0) + 1), viva = (ms: number, f: () => void) => L(ms, () => { if (B[n] === tk) f(); });
    const p0 = eu(); fx({ x: p0.x, z: p0.z, ms: D * 1000 });
    if (n === 40) for (let t = 1; t < D; t += 2.5) viva(t * 1000, () => { const p = eu(); perto(p.x, p.z, 8).slice(0, 2).forEach((q: any) => { fx({ e: 1, x: q.m.x, z: q.m.z }); L(120, () => um(q, 0.08)); }); });
    if (n === 41) for (let t = 1.2, j = 0; t < D; t += 1.5, j++) viva(t * 1000, () => { const p = eu(), q = perto(p.x, p.z, 9)[0]; if (!q) return; fx({ e: 1, x: p.x, z: p.z, id: idOf(q), j: j % 3 }); L(260, () => um(q, 0.07)); });
    if (n === 42) { s.tkCrt = { u: Date.now() + D * 1000, t: 0, f: (q: any) => { fx({ e: 1, x: q.m.x, z: q.m.z }); const x = q.m.x, z = q.m.z; L(60, () => area(x, z, 2.5, 0.05)); } }; }
    if (n === 43) for (let t = 0.5; t < D; t += 0.5) viva(t * 1000, () => { const p = eu(); fx({ e: 1, x: p.x, z: p.z, r: 1.2, ms: 1800 }); if (t % 1 === 0) area(p.x, p.z, 2.4, 0.05); });
    if (n === 44) for (let t = 3; t < D; t += 3) viva(t * 1000, () => { const p = eu(); fx({ e: 1, x: p.x, z: p.z }); for (let j = 0; j < s.cd.length; j++) if ((s.cd[j] || 0) > Date.now() && j !== s.lastBuffI) W.tkCd(s, j, 300); });
    if (n === 45) for (let t = 1, v = 0; t < D; t += 2) viva(t * 1000, () => { v = Math.min(0.08, v + 0.01); W.addBuff(s, "tkd", v, 2.6); s.client.send("tkb", { k: "tkd", v, d: 2.6, i: 0 }); const p = eu(); fx({ e: 1, x: p.x, z: p.z, v: Math.round(v * 100) }); });
    if (n === 46) s.tkMat = { u: Date.now() + D * 1000, f: (x: number, z: number) => { const p = eu(); if (!p) return; fx({ e: 1, x, z }); L(420, () => { if (!c.sv) { W.pvp.heal(s, Math.round(W.stats(s).maxHp * 0.02)); s.client.send("tkb", { k: "cu", v: 0.02, i: 0 }); } W.addBuff(s, "tkd", 0.04, 6); s.client.send("tkb", { k: "tkd", v: 0.04, d: 6, i: 0 }); }); } };
    if (n === 47) for (let t = 0.6; t < D; t += 4) viva(t * 1000, () => { const p = eu(); fx({ e: 1, x: p.x, z: p.z, r: 4.6 }); L(150, () => area(p.x, p.z, 4.6, 0.14, { slow: 1500 })); });
  }
}
