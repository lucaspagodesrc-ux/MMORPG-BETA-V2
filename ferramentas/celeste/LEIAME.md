# Arquipélago Celeste (v4.8.0)
Planta em `layout.py`. Rodar na ordem (a pasta de saída é qualquer uma):
1. `python3 gen_ce.py SAIDA` — terreno, objetos, mapa, grade e pontos.
2. `python3 apply_grid.py ../../rules.js SAIDA/grid_ce.npy` — junta as linhas novas na grade do servidor (sempre parte das 720 linhas antigas).
3. `python3 rules_ce.py ../../rules.js SAIDA/place_ce.json` — põe/troca o bloco do mapa no rules.js (texto em `bloco_ce.js`).
4. Copiar `world_3.png`, `world_3.json` e `mapa_3.webp` para a raiz do repositório.
