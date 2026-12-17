# Corpo novo (v4.12.0)

Gera `nb_<classe>.glb`: corpo único (campo de distância, mãos e pés ligados) no esqueleto da classe + todas as armaduras do arquivo encaixadas nele.

1. Na pasta com `babylon.js`, `babylonjs.loaders.min.js`, `nbgen.html` e os `.glb` das classes: `python3 -m http.server 8766`
2. `node gen.js guerreiro cavaleiro tanque assassino arqueiro mago pierrot` (Playwright) → `out_<classe>.json`
3. `node build.mjs <classe>.glb out_<classe>.json nb_<classe>.glb` (precisa de `@gltf-transform/core`)

Encaixe (`FIT` em nbgen.html): cada vértice anda em direção ao corpo com folga `g + s·(d − dref)`; o deslocamento é suavizado no espaço (raio 2,5 cm) juntando todas as camadas do conjunto, então a malha de baixo não atravessa a placa de cima. A "mão de bola" sai (a mão é do corpo). A saia abaixo do cinto segue as coxas. Cabeça e capacete: 76% (capacete 92% × 95% além disso); no jogo, cabelo e barba recebem a mesma escala (`LK.hs`).

## v4.14.8 — modelos comprimidos
Os .glb do jogo são comprimidos com EXT_meshopt_compression (sem quantização: as posições continuam em float, no mesmo espaço). Para ler ou gravar com gltf-transform, instale `meshoptimizer` (`npm i meshoptimizer`); o build.mjs registra o decodificador sozinho. No navegador o Babylon baixa o decodificador sozinho.
