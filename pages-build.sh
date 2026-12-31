#!/bin/bash
# Monta a pasta "dist" que o Cloudflare Pages publica (página, regras, modelos 3D, música e cliente do jogo).
# No Cloudflare Pages: comando de build = bash deploy/pages-build.sh | pasta de saída = dist
# Variável de ambiente no Cloudflare: GAME_SERVER = https://SEUJOGO.duckdns.org
set -e
rm -rf dist && mkdir -p dist/colyseus-client dist/modelos dist/audio dist/telas dist/fx
cp index.html rules.js colcasas.js lang_en.js quarks.js meshopt_decoder.js dist/
BV="${CF_PAGES_COMMIT_SHA:-$(git rev-parse --short HEAD 2>/dev/null || date +%s)}"; BV="${BV:0:10}"; sed -i "s/__BV__/$BV/g" dist/index.html
# v4.2.0: endereço público do site para a prévia do link (WhatsApp/Discord/Facebook pedem endereço completo). Defina SITE_URL no Cloudflare (ex.: https://valdoria.pages.dev).
SITE="${SITE_URL:-${CF_PAGES_URL:-}}"; SITE="${SITE%/}"; sed -i "s#__SITE__#$SITE#g" dist/index.html
mkdir -p dist/site; for f in site/*.webp site/*.jpg site/*.png; do [ -f "$f" ] && cp "$f" dist/site/; done   # v4.2.0: imagens da página inicial e da prévia do link
mkdir -p dist/site/v; for f in site/v/*; do [ -f "$f" ] && cp "$f" dist/site/v/; done   # v5.8.0: vídeos da página inicial
printf 'User-agent: *\nAllow: /\n' > dist/robots.txt   # v3.0.5: versão dos arquivos do mundo = commit (o cache do navegador não mistura versões)
cp colyseus-browser.js dist/colyseus-client/colyseus.js
for f in *.glb; do [ -f "$f" ] && cp "$f" dist/modelos/; done
for f in rostos_*.png rosto2_*.png rosto3_*.png rosto2_*.webp rosto3_*.webp lk_thumbs_*.webp lk_hair_*.webp lk_beard_*.webp npc_atlas_*.webp world_*.png world_*.json props_*.webp mapa_*.webp mt_*_e.webp; do [ -f "$f" ] && cp "$f" dist/modelos/; done   # v1.95: camadas do rosto; v3.0.0: mundo único (terreno, objetos, atlas, mapa)
mkdir -p dist/modelos/previas; for f in previas/*.mp4; do [ -f "$f" ] && cp "$f" dist/modelos/previas/; done   # v4.94.0: vídeos curtos da loja
for f in goblin_*.webp yeti_*.webp elemental_*.webp orc_*.webp guerreiro_*.webp; do [ -f "$f" ] && cp "$f" dist/; done
for f in mapa_pintado_*.webp; do [ -f "$f" ] && cp "$f" dist/; done   # v4.16.0: tiles do mapa pintado (teste GM da Vila da Maré)   # v4.10.23: pranchas 2.5D em WebP (Goblin, Yeti, Elemental de Fogo e Orc Guerreiro) carregadas pelo cliente; sem isto o Cloudflare nao publica os atlas
for f in fx_*.webp sx_*.webp; do [ -f "$f" ] && cp "$f" dist/fx/; done   # v2.4.2/2.4.3: spritesheets dos efeitos (habilidades, impactos, estados, montarias, mascotes)
for f in tela_*.jpg; do [ -f "$f" ] && cp "$f" dist/telas/; done   # v1.85: artes do login e da tela de carregamento
M=$(ls tema.mp3 2>/dev/null || ls *.mp3 2>/dev/null | grep -v "^sfx" | head -1 || true); [ -n "$M" ] && cp "$M" dist/audio/tema.mp3
[ -f sfx.mp3 ] && cp sfx.mp3 dist/audio/sfx.mp3   # v2.2.6: efeitos sonoros gravados (habilidades, monstros, passos, ambiente)
for f in mus_*.mp3 sfx2.mp3 sfx3.mp3; do [ -f "$f" ] && cp "$f" dist/audio/; done   # v4.42.0: trilhas dos mapas e sons das habilidades
[ -d voz ] && mkdir -p dist/audio/voz/b && cp voz/*.mp3 dist/audio/voz/ && cp voz/b/*.mp3 dist/audio/voz/b/   # v5.3.0: vozes dos NPCs; b/ = chefes
echo "window.GAME_SERVER='${GAME_SERVER:-}';" > dist/config.js
cat > dist/_headers <<'H'
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/rules.js
  Cache-Control: no-cache
/config.js
  Cache-Control: no-cache
/modelos/*
  Cache-Control: public, max-age=86400
/telas/*
  Cache-Control: public, max-age=604800
/fx/*
  Cache-Control: public, max-age=604800
/audio/*
  Cache-Control: public, max-age=604800
/colyseus-client/*
  Cache-Control: public, max-age=604800
H
echo "dist pronto:"; ls -la dist dist/modelos dist/telas dist/fx
