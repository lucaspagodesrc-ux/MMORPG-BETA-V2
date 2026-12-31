import zlib from "zlib";
/* v5.8.1: envio de mensagens aos jogadores.
   1) O "patch" do mundo (posição de todo mundo, 20x por segundo) é igual para todos, mas era comprimido de novo para cada um. Agora é comprimido UMA vez.
   2) As outras mensagens são comprimidas na hora (antes: um compressor por jogador, em fila de threads — num servidor de 1 núcleo isso só atrapalha e gasta memória).
   3) O que sai no mesmo instante para o mesmo jogador vai num envio só (cork), sem atraso.
   Depende de "server_no_context_takeover" (cada mensagem se descomprime sozinha), ligado em index.ts. Se algo não estiver como esperado, usa o caminho normal do ws. */
const EXT = "permessage-deflate", MIN = 256;
const Sender: any = require("ws").Sender;
const OPC = { level: 3, memLevel: 7, finishFlush: zlib.constants.Z_SYNC_FLUSH };
const comprime = (data: Buffer) => { const r = zlib.deflateRawSync(data, OPC); return r.subarray(0, r.length - 4); };   // ~20 µs por mensagem
const quadro = (data: Buffer, z: boolean) => Sender.frame(z ? comprime(data) : data, { fin: true, rsv1: z, opcode: 2, mask: false, readOnly: true });
/* junta os envios do mesmo instante */
let sujos: any[] = [];
const solta = () => { const L = sujos; sujos = []; for (const s of L) { s.__ck = false; try { s.uncork(); } catch {} } };
function manda(ws: any, fr: any) { const s = ws._socket; if (!s.__ck) { s.__ck = true; s.cork(); if (sujos.push(s) === 1) setImmediate(solta); } ws._sender.sendFrame(fr); }
/** 0 = caminho normal • 1 = direto sem compressão • 2 = direto com compressão */
function modo(ws: any): number {
  const sd = ws && ws._sender; if (!sd || ws.readyState !== 1 || !ws._socket || ws._socket.destroyed || sd._deflating || sd._queue.length) return 0;
  const e = ws._extensions && ws._extensions[EXT]; if (!e) return 1;
  const p = e.params || {}; return p.server_no_context_takeover && !p.server_max_window_bits ? 2 : 0;
}
/** jogador de verdade: troca o envio do Colyseus pelo direto */
export function redeJogador(client: any) {
  const raw0 = client.raw.bind(client); if (!Sender || typeof Sender.frame !== "function") return;
  client.raw = (d: any, o?: any, cb?: any) => {
    const ws = client.ref, k = cb ? 0 : modo(ws); if (!k) return raw0(d, o, cb);
    const b = Buffer.isBuffer(d) ? d : Buffer.from(d); manda(ws, quadro(b, k === 2 && b.length >= MIN));
  };
}
export function patchUnico(room: any) {
  const S = room._serializer; if (!S || S.useFilters || typeof S.applyPatches !== "function") return;
  S.applyPatches = function (clients: any) {
    if (!(this.state["$changes"].changes.size > 0)) return false;
    const bytes: number[] = this.state.encode(false, [], false); bytes.unshift(15);   // 15 = ROOM_STATE_PATCH
    const data = Buffer.from(bytes), gr = data.length >= MIN; let fz: any = null, fn: any = null;
    for (let n = clients.length; n--;) {
      const c = clients[n]; if (c.state !== 1 || c.bot) continue;   // 1 = JOINED • bot lê o mundo direto da memória
      try {
        const k = modo(c.ref);
        if (!k) c.raw(data); else if (k === 2 && gr) manda(c.ref, fz || (fz = quadro(data, true))); else manda(c.ref, fn || (fn = quadro(data, false)));
      } catch (e) { console.error("[rede]", e); }
    }
    return true;
  };
}
