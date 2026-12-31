import express from "express";
import compression from "compression";
import http from "http";
import fs from "fs";
import path from "path";
import { Server, matchMaker } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { migrate, pool } from "./db";
import { authRouter } from "./auth";
import { guestCleanup } from "./referral";
import { WorldRoom } from "./WorldRoom";
import { BOTS } from "./bots";

// v3.0.7: um erro solto não fecha o processo (senão todos os jogadores caem de uma vez); fica registrado no log
const onErr = (e: any) => console.error("[uncaught]", e && e.stack || e);
process.on("uncaughtException", onErr);
process.on("unhandledRejection", (e) => console.error("[unhandled]", e && (e as any).stack || e));

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Defina DATABASE_URL (veja .env.example).");
  await migrate();
  import("./mail").then((m) => m.gmAstralGift());   // v1.93: presente único da conta GM
  import("./mail").then((m) => m.gmWingGift());   // v3.4: as 3 asas para cada personagem GM
  import("./mail").then((m) => m.gmShadowGift());   // v3.5: conjunto Sombrio nas 3 cores para cada personagem GM
  import("./mail").then((m) => m.gmWindGift());   // v4.8: conjunto do Vento (Arquipélago Celeste) para cada personagem GM
  import("./mail").then((m) => m.gmWeaponSkinGift());   // v4.34.0: fantasias de arma da classe para cada personagem GM

  const app = express();
  app.set("trust proxy", 1);
  // v1.67: respostas comprimidas (gzip) — a página cai de ~750 KB para ~180 KB
  app.use(compression());
  // v1.67: a página do jogo pode ficar em outro site (Cloudflare Pages). ALLOWED_ORIGINS = lista separada por vírgula
  // (ex.: https://meujogo.pages.dev). Vazio = aceita qualquer origem (o login usa token no cabeçalho, sem cookies).
  const ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
  app.use((q, r, next) => {
    const o = String(q.headers.origin || "");
    if (o && (!ORIGINS.length || ORIGINS.includes(o))) {
      r.set("Access-Control-Allow-Origin", o); r.set("Vary", "Origin");
      r.set("Access-Control-Allow-Headers", "Content-Type, Authorization"); r.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    }
    if (q.method === "OPTIONS") { r.status(204).end(); return; }
    next();
  });
  app.use(express.json({ limit: "512kb" }));
  // configuração da página quando ela é servida por este próprio servidor (mesmo endereço)
  app.get("/config.js", (_q, r) => r.type("application/javascript").set("Cache-Control", "no-cache").send("window.GAME_SERVER=window.GAME_SERVER||'';"));
  app.get("/health", async (_q, r) => { await pool.query("select 1"); r.json({ ok: true, t: Date.now(), v: 4 }); });
  app.get("/rules.js", (_q, r) => r.set("Cache-Control", "no-cache").sendFile(path.join(__dirname, "rules.js")));
  app.get("/colcasas.js", (_q, r) => r.set("Cache-Control", "public, max-age=86400").sendFile(path.join(__dirname, "colcasas.js")));   // v4.83.0: contorno das casas para o caminho automático
  app.get("/quarks.js", (_q, r) => r.set("Cache-Control", "public, max-age=604800").sendFile(path.join(__dirname, "quarks.js")));   // v4.76.0: babylon.quarks (MIT)
  app.get("/meshopt_decoder.js", (_q, r) => r.set("Cache-Control", "public, max-age=604800").sendFile(path.join(__dirname, "meshopt_decoder.js")));   // v4.78.0: abre os modelos comprimidos (MIT)
  app.get("/lang_en.js", (_q, r) => r.set("Cache-Control", "public, max-age=86400").sendFile(path.join(__dirname, "lang_en.js")));   // v1.88: tradução para inglês (só baixa quem escolhe English)
  app.get("/api/online", async (_q, r) => { const rooms = await matchMaker.query({ name: "world" }); r.json({ rooms: rooms.length, players: rooms.reduce((n: number, x: any) => n + x.clients, 0) }); });
  app.use("/api", authRouter);
  app.get("/colyseus-client/colyseus.js", (_q, r) => r.sendFile(path.join(__dirname, "colyseus-browser.js")));
  // v1.65: modelos 3D (arquivos .glb na mesma pasta do index.html, ex.: cavaleiro.glb) — ficam em cache no navegador por 1 dia
  app.get("/modelos/:f", (q, r) => {
    const f = String(q.params.f || "");
    if (!/^[a-z0-9_-]+\.(glb|png|webp|json)$/i.test(f)) { r.status(404).end(); return; }   // v3.0.0: também world_1.json (objetos do mundo); v2.6.0: também o atlas dos NPCs (npc_atlas_*.webp) e as camadas do rosto
    const file = path.join(__dirname, f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type(f.endsWith(".glb") ? "model/gltf-binary" : f.endsWith(".png") ? "image/png" : f.endsWith(".json") ? "application/json" : "image/webp").sendFile(file, { maxAge: "1d" });
  });
  // v4.94.0: vídeos curtos da loja (pasta previas/)
  app.get("/modelos/previas/:f", (q, r) => {
    const f = String(q.params.f || "");
    if (!/^[a-z0-9_]+\.mp4$/i.test(f)) { r.status(404).end(); return; }
    const file = path.join(__dirname, "previas", f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("video/mp4").sendFile(file, { maxAge: "1d" });
  });
  // v5.8.0: vídeos da página inicial (pasta site/v)
  app.get("/site/v/:f", (q, r) => {
    const f = String(q.params.f || ""); if (!/^[a-z0-9_-]+\.(mp4|webp)$/i.test(f)) { r.status(404).end(); return; }
    const file = path.join(__dirname, "site", "v", f); if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type(f.endsWith(".mp4") ? "video/mp4" : "image/webp").sendFile(file, { maxAge: "7d" });
  });
  // v4.2.0: imagens da página inicial e da prévia do link (pasta site/)
  app.get("/site/:f", (q, r) => {
    const f = String(q.params.f || "");
    if (!/^[a-z0-9_-]+\.(webp|jpg|png)$/i.test(f)) { r.status(404).end(); return; }
    const file = path.join(__dirname, "site", f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type(f.endsWith(".jpg") ? "image/jpeg" : f.endsWith(".png") ? "image/png" : "image/webp").sendFile(file, { maxAge: "7d" });
  });
  // v1.85: artes das telas de login e de carregamento (tela_*.jpg na mesma pasta) — cache de 7 dias
  app.get("/telas/:f", (q, r) => {
    const f = String(q.params.f || "");
    if (!/^tela_[a-z0-9_-]+\.jpg$/i.test(f)) { r.status(404).end(); return; }
    const file = path.join(__dirname, f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("image/jpeg").sendFile(file, { maxAge: "7d" });
  });
  // v2.4.2: spritesheets dos efeitos das habilidades (fx_*.webp na mesma pasta, feitos no Estúdio de Efeitos) — cache de 7 dias
  app.get("/fx/:f", (q, r) => {
    const f = String(q.params.f || "");
    if (!/^(fx|sx)_[a-z0-9_-]+\.webp$/i.test(f)) { r.status(404).end(); return; }   // v4.14.7: também as folhas sx_* (efeitos 2D das habilidades)
    const file = path.join(__dirname, f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("image/webp").sendFile(file, { maxAge: "7d" });
  });
  // v4.14.7: pranchas 2.5D dos monstros (goblin_/yeti_/elemental_/orc_/guerreiro_*.webp) — no site ficam na raiz do dist
  app.get("/:f", (q, r, next) => {
    const f = String(q.params.f || "");
    if (!/^(goblin|yeti|elemental|orc|guerreiro)_[a-z0-9_-]+\.webp$/i.test(f)) { next(); return; }
    const file = path.join(__dirname, f);
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("image/webp").sendFile(file, { maxAge: "7d" });
  });
  app.get(["/", "/index.html"], (_q, r) => r.set("Cache-Control", "no-cache").sendFile(path.join(__dirname, "index.html")));
  // Música do jogo: qualquer arquivo .mp3 na mesma pasta do index.html (de preferência "tema.mp3"; veja o README).
  // Sem arquivo, o jogo toca uma trilha ambiente provisória.
  const findMusic = (): string | null => {
    try {
      const mp3s = fs.readdirSync(__dirname).filter((f) => f.toLowerCase().endsWith(".mp3"));
      const f = mp3s.find((n) => n.toLowerCase() === "tema.mp3") || mp3s[0];
      return f ? path.join(__dirname, f) : null;
    } catch { return null; }
  };
  app.get("/audio/tema.mp3", (_q, r) => {
    const file = findMusic();
    if (!file) { r.status(404).type("text/plain").send("Nenhum arquivo .mp3 encontrado na pasta do servidor."); return; }
    r.type("audio/mpeg").sendFile(file, { maxAge: "1d" });
  });

  // v4.42.0: trilhas dos mapas (mus_*.mp3) e sons das habilidades (sfx2.mp3)
  app.get(/^\/audio\/(mus_[a-z]+|sfx[23])\.mp3$/, (q, r) => {
    const file = path.join(__dirname, path.basename(q.path));
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("audio/mpeg").sendFile(file, { maxAge: "7d" });
  });
  // v5.3.0: vozes dos NPCs
  app.get(/^\/audio\/voz\/(b\/)?[a-z0-9_]+\.mp3$/, (q, r) => {
    const file = path.join(__dirname, "voz", q.path.includes("/voz/b/") ? "b" : "", path.basename(q.path));
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("audio/mpeg").sendFile(file, { maxAge: "7d" });
  });
  // v4.15.0: efeitos sonoros gravados também no servidor próprio (antes só o site do Cloudflare tinha /audio/sfx.mp3)
  app.get("/audio/sfx.mp3", (_q, r) => {
    const file = path.join(__dirname, "sfx.mp3");
    if (!fs.existsSync(file)) { r.status(404).end(); return; }
    r.type("audio/mpeg").sendFile(file, { maxAge: "7d" });
  });

  const server = http.createServer(app);
  // v1.67: mensagens do jogo comprimidas (permessage-deflate) — corta bastante o tráfego de saída
  const game = new Server({ transport: new WebSocketTransport({ server, perMessageDeflate: { serverNoContextTakeover: true, threshold: 256, zlibDeflateOptions: { level: 3 } } } as any) });
  game.define("world", WorldRoom);
  const port = Number(process.env.PORT) || 3000;
  await game.listen(port);
  /* v4.61.0: o Colyseus fecha o servidor INTEIRO quando qualquer erro escapa (ex.: um golpe de armadilha de calabouço). Aqui o erro só é registrado e o jogo continua */
  for (const l of process.listeners("uncaughtException")) if (l !== onErr) process.removeListener("uncaughtException", l);
  { const run = () => guestCleanup().catch((e) => console.error("[convidados]", e)); setTimeout(run, 60_000); setInterval(run, 24 * 3600_000); }   // v4.2.0: limpa convidados abandonados
  BOTS.port = port;                                  // v2.5.0: os bots entram por aqui (WebSocket local)
  setTimeout(() => BOTS.restore().catch((e) => console.error("[bots] restore", e)), 4000);   // v2.6.4: bots que estavam no jogo antes de o servidor cair voltam
  console.log(`Servidor no ar: http://localhost:${port}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
