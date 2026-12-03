// v3.8.2: ponte do site para o servidor do jogo (Cloudflare Pages Functions).
// Redes que bloqueiam o endereço do servidor (duckdns.org: antivírus, rede de empresa, DNS do provedor) continuam jogando:
// o navegador fala só com o site (…/srv/…) e o Cloudflare repassa para GAME_SERVER — inclusive o websocket do jogo.
export async function onRequest({ request, env }) {
  const up = String(env.GAME_SERVER || "").replace(/\/+$/, "");
  if (!up) return new Response(JSON.stringify({ error: "GAME_SERVER não configurado no Cloudflare" }), { status: 500, headers: { "Content-Type": "application/json" } });
  const u = new URL(request.url);
  const target = up + (u.pathname.replace(/^\/srv/, "") || "/") + u.search;
  const h = new Headers(request.headers);
  h.delete("host");
  h.set("X-Valdoria-IP", request.headers.get("CF-Connecting-IP") || "");   // IP real do jogador (o servidor só aceita isso vindo do Cloudflare)
  const init = { method: request.method, headers: h, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();   // pedidos pequenos (login, compras); o websocket não tem corpo
  return fetch(target, init);   // pedidos com "Upgrade: websocket" passam direto (o jogo em tempo real)
}
