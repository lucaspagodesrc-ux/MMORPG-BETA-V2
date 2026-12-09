# Cabelos em teste (v4.6.0)
Scripts usados para encaixar cabelos de arquivos de terceiros na cabeça do jogo (rodar com o módulo `bpy` do Blender: `pip install bpy`).
1. `heads.py` — tira a cabeça masculina/feminina dos modelos do jogo (`guerreiro.glb` / `guerreiro_f.glb`) para `heads.npz`.
2. `fit.py -- final.json saida.blend` — para cada item: separa o cabelo (tira cabeça, rosto, olhos, corpo), mede o crânio de origem e leva para o crânio do jogo, reduz os polígonos, empurra para fora o que entra na cabeça e apaga o que ficaria em cima do rosto; faz a versão masculina e a feminina.
3. `export.py -- saida.blend pasta` — grava `cab3_m_N.glb` e `cab3_f_N.glb` (malha `HairN`, material `HairTint`).
Os arquivos de origem ficavam em `Downloads/cabelos` do dono (não vão para o GitHub).
