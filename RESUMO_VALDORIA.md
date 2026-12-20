# Valdoria Online — resumo do projeto para continuar com outra IA
_Atualizado em 21/11/2026 · versão do cliente v2.3.3 · rules.js VERSION 4_

Cole este arquivo no início da conversa com a outra IA. Depois mande **só o trecho** do código que for mexer: o `index.html` tem 1,5 MB e ~9.400 linhas, então não cabe inteiro.

---

## 1. O que é
MMORPG 3D isométrico no navegador (PC e celular), em português, com tradução para inglês.
- 7 classes: Guerreiro, Arqueiro, Mago, Assassino, Cavaleiro Pesado, Tanque, Pierrot.
- Nível máximo 170, 124 tipos de monstros, 61 zonas e 8 calabouços.
- Também tem: World Boss, Guerra entre nações (Kharzun 🐉 vermelho × Azurath azul) na Cidade das Máquinas, Arena PK, duelo, guildas, leilão, correio, troca, mascotes, montarias, fantasias, gemas/engastes, refino +1…+10, conjuntos, diárias/semanais e uma história em atos.

## 2. Tecnologia e hospedagem
| Parte | O quê | Onde |
|---|---|---|
| Cliente | `index.html` (tudo num arquivo: HTML+CSS+JS), Babylon.js **7.54.3** fixo (CDN), loader glTF | Cloudflare Pages (build `pages-build.sh` copia `*.glb` para `dist/modelos/`) |
| Regras compartilhadas | `rules.js` — usado **pelo cliente e pelo servidor** (itens, classes, dano, monstros, zonas, migração de save) | site **e** servidor |
| Tradução | `lang_en.js` — dicionário `{"d":{"texto pt":"text en",...}}` | site |
| Servidor | Node + TypeScript (`tsx`), Colyseus (WebSocket), PostgreSQL | VPS, atualiza sozinho a partir do GitHub (`atualizar.sh`) |
| Repositório | `lucaspagodesrc-ux/MMORPG-BETA-V2`, **estrutura plana** (tudo na raiz, sem `src/`) | upload pelo site do GitHub (limite 25 MB por arquivo) |

Arquivos do servidor (raiz): `index.ts` (sobe tudo), `WorldRoom.ts` (sala do mundo, a maior), `schema.ts` (estado sincronizado), `auth.ts`, `db.ts`, `monsters.ts`, `dungeon.ts`, `pvp.ts` (duelo/arena/guerra), `worldboss.ts`, `guild.ts`, `auction.ts`, `trade.ts`, `mail.ts`, `itemutil.ts`.
Outros: `Dockerfile`, `docker-compose.yml`, `env.example`, `vps-instalar.sh`, `backup.sh`, `smoke.mjs`, `colyseus-browser.js`.

**Regra de ouro:** se mudar `rules.js`, suba no site **e** no servidor (é o mesmo arquivo na raiz; o VPS puxa do GitHub). O servidor é quem calcula dano, drop e XP; o cliente só mostra.

## 3. Mapa do `index.html` (procure pelos nomes)
- `CR` — sistema de criaturas GLB: `CR.defs` (`{f:'arquivo',sz:altura,by:'h',noPx:1,two:1,lin:1,clips:{idle,walk,atk,atk2,hit,die}}`), `CR.KEY` (monstro → criatura), `CR.TYPE`, `CR.build`, `CR.mat`, `CR.play`, `CR.anim`. Os GLB são carregados com `?v=223` no nome para furar o cache.
- `buildMonster(model,id,type)`; escala do monstro = (boss ? 1,6 : 1) × `MT[k].sc`.
- `OCT` + `scene.getActiveMeshCandidates` — árvore de seleção própria (cenário parado longe da câmera não entra no quadro).
- `PX` — "proxy" leve dos bonecos de longe; `lodAdd` — níveis de detalhe.
- `VCULL` (v2.3.3) — pausa as animações fora da tela. `?cull=0` desliga.
- `STATICQ` — congela a matriz do cenário estático.
- iPhone/celular: `IOS`/`MOB`, cenário `THIN`, monstros preguiçosos `MLAZY`/`monVis`, montarias carregadas só ao chamar.
- Efeitos: `skillFx`, `groundFx`, `ring`, `burst`, `VFX.launch`, `later(ms,fn)`, `fx[]` (lista de efeitos com `upd/done`), `GFX` (círculos no chão).
- Legibilidade em PvP (v2.3.3): `FXCTX` (de quem é o efeito), `fxLvl()`, `FXO` (⚙️ Opções → "Efeitos de outros jogadores": Auto/Todos/Reduzidos/Mínimos, salvo em `localStorage mmo_fxo`), `fxCtxOf(o)` (inimigo vermelho `#ff3b3b` / aliado azul `#3ba4ff`).
- Números flutuantes: `floatText`, `dmgFloat` (soma golpes no mesmo alvo em 0,3 s), `avoidFloat` (ícones 💨 🛡️ 🔰).
- Nomes: `plateHtml`, `place(el,pos,dy)`, `declutterPl()` (nomes empilhados não se sobrepõem), `HOVP` (nível ao passar o mouse na Guerra).
- PvP: `PKS` (`PKS.mode` = `'war'`/`'arena'`/`'duel'`/''), `foeOk(o)`, `foeOf`, `pkDmg`/`pkHit`.
- Rede: `NET.room` (Colyseus), `NET.others` (Map de jogadores), `S` (dados do personagem), `P` (jogador local).
- Habilidades: `castSkill0`/`remoteSkill0` envolvidos por `slowed()` (o Guerreiro é 40% mais lento: `SK_SLOW` no rules.js).
- Equipamento: `eqGrid` (painel Personagem), `SLOT_ORD`, `eqIco` (ícone espada+escudo do Cavaleiro, classe CSS `.ksi`), `ico(it)`.
- Modo de teste: `?dbg` expõe `window.__G` (P, S, PKS, NET, scene, buildMonster, RULES, fxT, groundFx...). Abrir o `index.html` direto do disco roda **offline** com `localStorage`.

## 4. Mapa do `rules.js`
`CLASSES`, `MT` (monstros: `n, lv, boss, sc, model, tint`), `ZONES`, `DUNGEONS`, `QUESTS`, `NPCS`, `SHOPS`, `RECIPES`, `genItem`, `slotPool`, `cleanItem`, `migrate` (conserta saves antigos ao logar), `newChar`, `stats`, `hitDamage`, `skStat`, `PVP` (`cm` = multiplicador por classe no PvP, `defMult:0`, `defDmg:0`), `pvpK`, `WAR`, `ARENA`, `DUEL`, `NATIONS`, `GEMS`, `SETB`, `PETS`, `MTS` (montarias), `FZS` (fantasias), `SK_SLOW`, `castMs`/`animMs`, `VERSION`.
Exporta tudo via `module.exports` (servidor) e `window.RULES` (cliente).

## 5. Mudanças recentes (já entregues)
- **v2.3.1–2.3.2:** Guerreiro com habilidades 40% mais lentas (animação e lançamento, cliente e `WorldRoom.ts`). Correção para iPhone: Babylon fixo em 7.54.3, menos memória, montarias sob demanda, monstros perto carregados primeiro. Balanceamento PvP (`PVP.cm`, `defMult/defDmg` em `pvp.ts`).
- **Cavaleiro:** espada e escudo viraram **um item só** (arma ganha metade da defesa/vida do escudo, `KS_SH=.5`). O slot de escudo sumiu; escudos antigos são apagados em `migrate`/`cleanItem`; receitas de escudo removidas; `mail.ts` sem escudo nos presentes astrais.
- **v2.3.3:**
  - 6 monstros novos com rig e animações feitas no Blender: `mo_ogro`, `mo_demonio`, `mo_gargula`, `mo_orc`, `mo_golem`, `mo_musgo`. Ligações principais em `CR.KEY`: golem→musgo; au_tita/au_gra/dg_fd→golem_r; vc_ifrit/vc_dem/demonio/dg_km1/dg_fm2/dg_kd/dg_kclone→demonio_v; dg_nm1/barbaro/dg_ne/yeti_rei/yeti_anciao→ogro; dg_nboss/dg_nd/golem_gelo→gargula; orc/dg_na→orc_n.
  - Esses GLB usam `lin:1` porque a textura tem que ser lida sem sRGB, senão o modelo fica preto.
  - Efeitos de outros jogadores reduzidos em PvP, aros por cor de lado, números de dano limpos, nomes sem sobreposição e animações pausadas fora da tela.
  - Ícone espada+escudo maior.

## 6. Pendências e ideias
- Avisos visuais para habilidades perigosas (sugerido, não pedido).
- O aro vermelho de perigo do Reator Ômega (monstro) pode ser confundido com o aro "inimigo" vermelho do PvP.
- Testar a v2.3.3 em iPhone real.
- O pacote de som "96 Extra SFX" **não** pode ser usado até o dono informar a fonte/licença.

## 7. Regras para quem continuar (IMPORTANTE)
1. Responder em **português do Brasil**, de forma curta e honesta.
2. **Nunca** colocar senha, token ou string de conexão no GitHub nem no código. Credenciais de GM ficam só em `/etc/mmorpg.env` no VPS. Não repetir segredos que apareçam em prints (token DuckDNS, conexão Neon). O e-mail do dono é privado.
3. Não usar assets piratas nem redistribuir pacotes de som brutos.
4. Montarias: **não reduzir triângulos** dos modelos.
5. Entregar **arquivos completos** prontos para subir pela interface web do GitHub (o dono não usa git na linha de comando). Arquivos com mais de 25 MB não sobem.
6. Toda mudança marcada com comentário no código: `/* v2.3.4: o que mudou e por quê */`.
7. Mudança de save/itens → tratar em `migrate`/`cleanItem` do `rules.js` (não há jogadores ativos ainda, mas o save tem que continuar abrindo).
8. Depois de mudar `rules.js`, ele vai para o site e para o servidor. Se mudar um `.ts`, só o servidor (o VPS atualiza sozinho em alguns minutos).
9. Ao trocar um `.glb` existente, aumentar o `?v=` da URL de carregamento para o navegador não usar a versão velha.
10. Se o jogo "não mudou" depois de subir: esperar o deploy do Cloudflare Pages (1–2 min) e recarregar sem cache (Ctrl+F5; no celular, fechar a aba).

## 8. Como pedir ajuda à outra IA (modelo)
> "Estou desenvolvendo o Valdoria Online (resumo anexo). Quero [mudança]. Segue o trecho atual de `index.html` / `rules.js` / `WorldRoom.ts` (procurei por `nomeDaFunção`). Me devolva o trecho alterado completo e diga exatamente onde colar."

Para achar um trecho no `index.html`: abra no navegador do GitHub, use **Ctrl+F** com os nomes da seção 3 e copie a função inteira.

## 9. Como colocar um modelo 3D novo (monstro)
1. **Esqueleto + animações.** Modelos do Tripo/Meshy vêm sem esqueleto. Escolha um caminho:
   - **A) Script do projeto** (`humanoid_rig.py`, para humanoides, com ou sem asas). Instale o Blender (grátis) e rode no terminal, na pasta do arquivo:
     `blender -b -P humanoid_rig.py -- entrada.glb mo_nome.glb 0 1024`
     (`0` = não reduz triângulos; `1024` = tamanho máximo da textura). Para modelo com asas, antes rode `set WINGS=1` (Windows) ou `export WINGS=1` (Mac/Linux). Para modelo pesado (golem, colosso), use `HEAVY=1`.
     O script gera as animações com os nomes que o jogo usa: Idle, Walk, Attack, Attack2, Hit, Death.
   - **B) Mixamo** (site grátis da Adobe, só humanoides): envie o modelo, baixe as animações e junte tudo num .glb no Blender. Depois renomeie as animações para os nomes acima, ou informe os nomes em `clips`.
   - **C) Ferramenta de rig do próprio Tripo/Meshy**, se tiver: baixe em .glb com as animações.
2. **Teste o .glb** em https://gltf-viewer.donmccurdy.com (arraste o arquivo): veja se anda e ataca, e se a textura aparece.
3. **Suba** o `mo_nome.glb` na raiz do repositório (até 25 MB; o ideal é menos de 5 MB para não pesar no celular).
4. **Registre no `index.html`** (procure por `musgo:{f:'mo_musgo'`) e acrescente uma linha igual:
   `nome:{f:'mo_nome',sz:2.4,by:'h',noPx:1,two:1,lin:1,clips:{idle:'Idle',walk:'Walk',atk:'Attack',atk2:'Attack2',hit:'Hit',die:'Death'}},`
   - `sz` = altura no jogo (2,3 para comum humanoide; o boss já fica 1,6× maior sozinho).
   - `lin:1` = obrigatório para modelos Tripo/Meshy (sem ele o modelo fica preto).
   - `two:1` = desenha os dois lados das faces (evita buracos).
5. **Ligue ao monstro:** em `CR.KEY` (logo abaixo, procure por `KEY:{golem:'musgo'`), acrescente `chave_do_monstro:'nome',`. As chaves dos monstros estão em `MT` no `rules.js` (ex.: `yeti_rei`, `dg_nboss`).
6. Os comuns que usam o mesmo modelo do boss já ficam menores pela escala `sc` de cada um em `MT` (no `rules.js`).
7. Recarregue com Ctrl+F5 e vá até o monstro para conferir tamanho, cor, direção e animações.

## 10. v2.3.4 — Troca de ouro por diamantes
- Janela 💎 Loja de Diamantes → aba **💱 Ouro → 💎**. Taxa fixa 💰 1.000.000 = 💎 1 (100 milhões = 100 💎), só ouro→diamante, sem volta. Máximo 💎 100 mil por troca.
- `rules.js`: `DIA_GOLD`, `DIA_XMAX`, ação `act` `t:'gold2dia', n:<quantidade>` (o servidor confere ouro, quantidade inteira e limite `DIA_MAX`).
- `index.html`: `dxMax`, `dxUpd`, `DXN`/`DXC` (confirmação em 2 cliques), aba `troca` em `renderFz`.

## 11. v2.3.5 — 7 monstros novos (lobo, lava, obsidiana, areia)
| Arquivo | Criatura (`CR.defs`) | Monstros (`CR.KEY`) |
|---|---|---|
| `mo_lobo.glb` (4 patas, `quadruped_rig.py`) | `lobo_n` | lobo, lobo_polar, dg_nc (os brancos clareiam pela cor `tint`) |
| `mo_lava.glb` | `lava` (boss) / `lava_s` (comum, maior porque o `sc` do rules é .62) | vc_colosso, dg_fboss, dg_km2 / vc_gol |
| `mo_obsid.glb` | `obsid` | colosso, dg_s1 |
| `mo_areia.glb` (sem pernas, `NOLEGS=1`) | `areia` | elemental |
| `mo_sacerd.glb` | `sacerd` | farao, dg_boss, dg_sboss, dg_sm2 |
| `mo_anubis.glb` | `anubis` | chacal, dg_c, dg_sa |
| `mo_mumia.glb` | `mumia_n` | mumia, dg_a |
- Nova opção nas criaturas: `tintAll:1` (a cor `tint` do monstro no rules.js pinta o modelo inteiro; cores bem claras clareiam).
- Scripts de esqueleto: `humanoid_rig.py` (agora com `NOLEGS=1`) e `quadruped_rig.py` (lobos, cães, felinos...). Uso igual: `blender -b -P script.py -- entrada.glb saida.glb 0 1024`.

## 12. v2.3.6 — Dano do Guerreiro e da Chuva de Adagas
- Guerreiro +60% sobre os valores antigos: Golpe Poderoso 1.2, Giro de Lâmina 2.4, Investida 2.88, Terremoto 3.52, Trovão 9.6, Fúria do Bárbaro +32% de dano (`buffs.dmg:.32`). O dano contínuo do Trovão (240/s) não mudou.
- Assassino: Chuva de Adagas 1.05 (+50%).
- Atenção: em `buffs`, `dmg` é porcentagem de bônus (.32 = +32%), não multiplicador.

## 13. v2.3.7 — Técnica de Amp. vira Ataque
- Cada 8 de Técnica de Amp. (gemas `w_ampe/w_ampm/a_ampe/a_ampm`, atributo de item de chefe e bônus de conjunto `ampX`) = **+100 de Ataque** (Espada ou Mágico, pela escola da classe). Constante `AMP_ATK = 100` no `rules.js`.
- Vale em tudo (habilidades e ataque básico). O antigo % só nas habilidades foi removido (`stats().amp` = 0; novos campos `ampPts` e `ampAtk`).
- PvP: "Resistência à Técnica Amp." (`ramp`) corta essa % do Ataque que veio da Amp. do atacante (em `hitDamage`).
- Painel do personagem: linhas "Amp. Espada/Mágica" mostram os pontos e "(+X ataque)"; o valor já entra no Ataque.

## 14. v2.3.8 — Alvo (seleção de monstros e jogadores)
- `cycleTarget()`: tecla **Z** (e o botão ⇆ no celular) troca para o próximo inimigo perto, sem repetir os já vistos nos últimos 3 s. Se estava atacando o alvo antigo, passa a atacar o novo.
- `tgtFocus()` em `castSkill0`: apertar uma habilidade sem alvo seleciona o inimigo mais perto.
- A seleção some sozinha quando o alvo morre ou fica a mais de `TGT_FAR` (30) ou além da borda da tela.
- Monstros e jogadores inimigos (`pkFoes()`): mapas PK, Arena, Guerra e futuros modos com `PKS.mode`.

## 15. v2.3.9 — Marcador no mapa, rolagem, forja de Vulcânia, Tanque fora
- **Marcador de destino:** no mapa aberto (M), clicar coloca um alfinete (`WP`, `wpFromMap`); clicar nele de novo remove. Com o mapa fechado: feixe de luz no lugar, seta no chão em volta do personagem e distância (`WPM`). Some ao chegar (< 2,5 m). Também aparece no minimapa (seta na borda quando está fora dele).
- **Rolagem:** toda `.win` rola quando passa da altura da tela; `#titlesBody` tem rolagem própria. Títulos: clicar no nome do grupo (calabouço) recolhe/mostra (salvo em `localStorage mmo_tcol`).
- **Forja de Vulcânia (Brakk):** antes abria vazia (nenhuma receita com `at:'ferreiro_lava'`). Novos materiais: escamamagma, ferraobs, nucleolava, chamaeterna, chifreinf, cinzarunica (comuns de Vulcânia, 45%) e coracaoifrit, escamavulc (chefes). 8 receitas Nv 104–130 (`l_*`). Quebrar itens Nv 100+ dá materiais de Vulcânia (`BRK_BR`).
- **Tanque:** `CLS_OFF = { tanque: 1 }` no rules.js — some da criação (cliente) e o servidor recusa (auth.ts). Personagens Tanque que já existem continuam funcionando. Para voltar: apagar `tanque: 1`.

## 16. v2.4.0 — Mascotes, montarias e fantasias mais leves
- **Mascotes:** `petLoad` prepara e compila os materiais uma vez (em segundo plano); `petMk` copia só as malhas do mascote (`predicate`), sem clonar os 40 materiais, com `quiet()`. Criar um mascote caiu de ~2 s para ~4 ms no teste. Mascotes de outros jogadores entram numa fila (1 a cada 120 ms).
- **Montarias:** `MNT.load` compila em segundo plano (`forceCompilationAsync`) e marca `MNT.rdy[id]`; a montaria de outro jogador só aparece depois de pronta, baixa uma por vez (a cada 1,5 s) e só se o jogador estiver a menos de 40 m. `MNT.make` com `quiet()`.
- **Fantasia:** a arma da classe voltou a aparecer (`reskin` refaz `glbOW/glbAW` e recria a arma); a fantasia pega emprestadas da classe as animações que não tem (Dança, Sim/Não etc.), só os giros dos ossos pelo nome.

## 17. v2.4.1 — Drops e ataque básico na Cidade das Máquinas
- **Ataque básico (monstros Nv 130+):** `R.BASIC_HI = {lv:130, mult:2, pierce:.5}`; aplicado em `WorldRoom.basic()` (×2 e ignora 50% da defesa). Antes eram 170–600 golpes por monstro; agora ~50–75 (como em Vulcânia).
- **Ingressos:** dentro do calabouço os monstros não dão mais ingresso; ao concluir, cada jogador tem `R.TIX_DG = 0.1` (≈1 a cada 10 calabouços) — `dungeon.ts` `advance()`. No mapa, `TIX_MAP_F = 0.1` multiplica `tixMob/tixBoss` de todos os calabouços (comum 0,1%, chefe 0,4%; Solara 0,03/0,15%; Máquinas 0,02/0,1%).
- **Materiais:** criação só ao quebrar equipamento (`rollLoot` já não usava `T.mats`; o chefe de mundo agora dá só ferro/essência em `worldboss.ts`). `UP_DROP`: comum ferro 8% / essência 2%; chefe 60% / 30%.

## 19. v2.4.2 — Efeitos do Estúdio no jogo (Guerreiro)
- `index.html`: módulo `SFX2` (logo depois do `VFX`) toca os pacotes do Estúdio de Efeitos. Dados do pacote ficam embutidos (`PK.guerreiro`); para outra classe, gerar com `tools/fxopt.py` (spritesheets → WebP, quadro ≤256 px, folha ≤2048 px) e `tools/fxpack.py` (JSON compacto) e colar em `PK`.
- Mesma matemática do estúdio: âncoras (mão, corpo, cabeça, chão, alvo, caminho, projétil), posição congelada no início da faixa, deslocamento local (ou de mundo no modo "não mudar"), plano, pivô, esticar, giros, modos de virar (tela/iso/3D/espelho), dano em área copiado em cada monstro dentro do raio. Faixas com mais de 1,5 s em corpo/alvo acompanham quem recebeu (buffs, lentidão).
- Lançamento local (`castSkill0`) e remoto (`remoteSkill0`). Sem "manter efeitos do jogo": some o brilho de lançamento (`VFX.launch`) e aros/explosões/chão antigos perto de quem lançou e do alvo (`SFX2.sup` em `ring`, `burst`, `groundFx`, raio do Trovão). Em Guerra/Arena/duelo o aro colorido do lado continua.
- Servidor `index.ts`: rota `/fx/:f` (`fx_*.webp` na mesma pasta, cache 7 dias). As texturas da classe do jogador carregam sozinhas ao entrar.
- 16 arquivos `fx_*.webp` do Guerreiro (~2,8 MB).
- v2.4.2b: o site é publicado pelo Cloudflare Pages, então `pages-build.sh` copia `fx_*.webp` para `dist/fx/` (sem isso as imagens davam erro e apareciam quadriculados vermelho/preto). Se uma imagem não carregar, o efeito novo não aparece e a habilidade volta aos efeitos antigos.

## 20. v2.4.3 — Efeitos em spritesheet em todas as classes, pets e montarias
- Biblioteca: GIFs da pasta de spritesheets do usuário. `tools/recipes.py` (receitas por habilidade) + `tools/fxbuild.py` (GIF → `sx_*.webp`: recorta a área usada, até 24–30 quadros, quadro ≤160 px (círculos grandes ≤208), folha ≤2048 px; tira quadros "flash" pretos). 120 folhas, ~10 MB no total; cada jogador só baixa as da sua classe + estados (e as de outra classe quando ela aparece).
- `index.html`: módulo `SFX2` (substitui o pacote do estúdio da v2.4.2). Dados embutidos em `const PK=/*SXPACK*/{...}`.
  - Habilidade: faixas de lançamento (mão/corpo/chão), trajeto (caminho do personagem até o alvo ou projétil — sempre apontado na tela, espelhado para a esquerda; serve para qualquer direção), área no alvo, buffs (aura que acompanha o personagem pela duração).
  - Impacto: `VFX.hit` chama `SFX2.hit` — sprite de impacto da habilidade (ou do golpe básico da classe) em cada monstro atingido + crítico + estados (lentidão, gelo, atordoado, prisão de gelo, dano contínuo por elemento, marca), um por tipo, acompanhando o monstro e renovando a duração.
  - Marcações antigas desligadas nas habilidades com efeito: `castSkill0`/`remoteSkill0` marcam `FXCTX.sx` e `ring`, `burst`, `groundFx`, raio do Trovão, brasão do Hell Crasher e pedras do `quakeFx` não aparecem (em Guerra/Arena/duelo o aro do lado continua). Objetos das habilidades (flechas, adagas, escudo, bomba, estrela, clones, meteoros 3D) continuam.
  - Montaria: círculo de invocação durante a chamada (4 s), fumaça + poeira ao montar (também outros jogadores), poeira ao descer e poeira da corrida. Mascotes: fumaça ao aparecer e corações de vez em quando parados.
  - Peças reaproveitadas (pool por folha), limite de sprites ao mesmo tempo (60 no iPhone/modo leve, 130 no resto), outros jogadores respeitam ⚙️ efeitos mínimos.
- `pages-build.sh`: copia `fx_*.webp` e `sx_*.webp` para `dist/fx/`. Os `fx_*.webp` da v2.4.2 não são mais usados (podem ser apagados do repositório).

## 21. v2.4.4 — Arqueiro: Chuva de Flechas e Flecha Trovejante
- "Tempestade de Flechas" (habilidade 6) virou **Flecha Trovejante** ⚡ (`rules.js`: `bolt:1` no lugar de `arr:2`, cor #9fd8ff; mesmo dano, raio 5,2, recarga 18 s). Uma flecha carregada de raios voa até o alvo e explode em área após 0,42 s (`castSkill0`/`remoteSkill0`: ramo `s.bolt`). Nada cai do céu.
- Sprites do Arqueiro refeitos: Chuva de Flechas usa a saraivada `arrow-volley` (arco do arqueiro até a área) + poeira; Flecha Trovejante usa carga na mão, rastro, bola elétrica voando (`ft` = tempo de voo fixo do projétil), coluna de raio, explosão elétrica e onda no chão. Nenhuma das duas usa mais `anime-sword-rain` (espadas).
- `lang_en.js`: "Thunder Arrow".
- Este pacote leva junto os arquivos da v2.4.1 que ainda não tinham subido (`WorldRoom.ts`, `dungeon.ts`, `worldboss.ts`; o `rules.js` já é o da v2.4.1).

## 22. v2.5.0 — Bots lançados pelo GM
- `bots.ts` (novo): `BOTS` (gerenciador) + um "cérebro" por bot. Cada personagem da conta GM lança 1 esquadrão de 6 bots (as 6 classes ativas; até 6 esquadrões = 36 bots). Mensagem `bot` {op:'on'|'off'|'st'} só para personagem GM; resposta `botst`. Somem sozinhos 2 h depois (ou quando o GM retira); se o servidor reiniciar, não voltam sozinhos.
- Cada bot é uma conta própria `#bot_<id do personagem GM>_<classe>` (o `#` não é aceito no cadastro, e a senha é aleatória: ninguém entra nelas). O personagem fica salvo e continua evoluindo nas próximas vezes. Nomes de personagens de filmes de fantasia e ficção — Senhor dos Anéis, Matrix, Star Wars, Duna, Blade Runner, Avatar, Exterminador, Alien, Mad Max (lista `NAMES`; `BANNED` = nomes proibidos, ex.: "Caio Rocha"). Bot que já existia com nome fora da lista ganha um nome novo ao ser lançado (mantém nível e itens). Se o nome já for de um jogador, usa variação ("Aragorn II"). Visual sorteado.
- Entram no mundo como jogadores comuns, por WebSocket local (`ws` sem compressão), com `join` (nunca criam outra sala). O servidor valida tudo igual a um jogador.
- O cérebro faz o papel do cliente: vida/mana (dano dos monstros com a mesma conta do cliente, regeneração, poções), morte/renascer, caça em zonas do seu nível (sem chefes), habilidades + ataque básico, junta o que cai, distribui atributos e pontos de habilidade, troca equipamento quando o novo deixa o personagem mais forte (`power` = dano × crítico × velocidade + defesa + vida), vende o que não presta, anuncia raros+ no leilão, compra poções, aceita e entrega missões, compra/engasta gemas e aprimora a arma quando sobra ouro, jura lealdade a uma nação no Nv 50 (por esquadrão: 3 em Kharzun e 3 em Azurath), muda de mapa pelos portais quando o nível libera, entra na Arena PK de vez em quando e na Cidade das Máquinas (Nv 130 com nação), aceita duelo só se a diferença de nível for de até 10%. Não usam chat nem calabouços.
- `rules.js`: `R.inTown` mais rápido (mesma regra) — é chamado para cada monstro a cada passo.
- Painel do GM (`index.html`): seção 🤖 Bots com Lançar / Retirar e a lista dos bots (nome, classe, nível, nação) e o tempo que falta.
- Custo medido com 36 bots: ~30% de um núcleo do processador (simulação dos monstros + sincronização).

## 23. XP técnica (v2.5.2)
- Pontos de habilidade agora vêm de duas fontes: +1 por nível (como antes) e +1 a cada 100% de **XP técnica**.
- Cada golpe de **habilidade** que acerta um monstro ou o fantoche (espantalho) soma `R.TXP_HIT` = 0,5%. Ataque básico, clones e baús não contam.
- Servidor: `WorldRoom.techXp` (chamado em `hit()`), guarda em `c.txp`; envia `txp` ao cliente (throttle 400 ms) e, ao fechar 100%, dá `c.sp`+1 com toast/log/som.
- Cliente: barra roxa fina abaixo da barra de XP (`#txFill`/`#txText`, `txHud()`), texto explicativo na janela de habilidades (K).
- Testado: 6 básicos = 0; 12 habilidades no fantoche = +6%; 98,5% → 100% virou +1 ponto e sobrou o resto; valor fica salvo.

## 24. Nível máximo 200 (v2.5.3)
- `MAX_LEVEL` 170 → **200** (`rules.js`). Os GMs são reconstruídos no nível 200 no próximo login (`ensureGm` em `auth.ts`).
- `gainXp` agora para no 200: não sobe além, a XP fica zerada e não acumula mais. `flushXp` (servidor) nem envia XP para quem está no 200.
- HUD: no 200 a barra de XP fica cheia com "NÍVEL MÁXIMO" / "MAX LEVEL".
- A XP técnica continua valendo no 200 (pontos de habilidade).

## 25. Calabouços sem monstros nas etapas finais (v2.5.4)
- Causa: cada instância tem 189 slots de monstro (id = inst*200+slot) e os slots nunca voltavam. Etapas que criam monstros sem parar (escolta, lasers, geradores, âncoras) esgotavam os slots e as etapas seguintes (ondas, defender, aliados/escudo de chefe) não criavam mais nada.
- Afetava: Núcleo da Forja-Mãe (etapas 6, 8, 9 e mecânicas dos chefes), Fábrica de Ferrugem (7 ondas, 9 escolta), Abismo do Vazio e Caldeira do Dragão (6 defender). Cripta, Santuário, Cidadela e Fornalha não chegavam ao limite.
- Correção (`dungeon.ts`): `spawnLazy` reaproveita o slot do monstro morto há mais tempo (≥3 s), nunca o de baú; `monsters.ts` ganhou `removeOne`; o servidor força o cliente a receber o monstro novo completo (`mv.delete`).
- Teste: simulação das etapas de todos os calabouços (3 jogadores, etapas longas) — antes 0 monstros nessas etapas, agora todas criam monstros.

## 26. Painel do GM: Bots no topo (v2.5.5)
- A seção 🤖 Bots ficava no fim do Painel do GM (✨ / tecla Y), escondida pela rolagem. Agora é a primeira seção do painel.

## 27. Cidadãos removidos (v2.5.6)
- Os cidadãos que andavam pelas cidades (Aurora, Solara, Nevasca, Vulcânia) foram removidos do cliente. Guardas de patrulha e animais continuam; os guardas vão virar imagens paradas (impostores) quando as artes ficarem prontas.

## 28. NPCs em imagem (v2.6.0)
- 33 NPCs trocaram o boneco 3D por uma imagem (gerada pelo usuário no Gemini, fundo verde/magenta removido por chroma key + despill, recortada). Atlas único `npc_atlas_1.webp` (2048×1024, 465 KB; 157 px por unidade); `NPCIMG` no index.html guarda [x,y,w,h, largura, altura no mundo, pescoço] por id. Ferramentas: scratchpad `npcimg/key.py` (recorte) e `atlas.py` (atlas + mapa nome do arquivo → id). Para trocar uma arte: gerar de novo o atlas com outro número (npc_atlas_2.webp) e atualizar NPCIMG.
- Cliente: `nimpBuild()` junta todos num só mesh (1 chamada de desenho) virado para a câmera fixa (eixos tirados da view matrix), grade 3×10 por NPC; `nimpAnim()` faz respiração e cabeça balançando/olhando (só NPCs a <40 do jogador), e escurece junto com o clima da região (hemi/sun). Sombra: disco antigo + silhueta projetada no chão (1 mesh, alfa .36).
- Clique: plano invisível (visibility 0) do tamanho da figura com metadata do NPC — missões e janelas iguais. NPCs em imagem não entram no LOD.
- Servidor: rota /modelos aceita .png/.webp; pages-build copia npc_atlas_*.webp.
- Medido (praça de Aurora, renderizador por software): triângulos dos NPCs no mapa 254.862 → 27.182; malhas ativas 244 → 111; chamadas de desenho 298 → 164; quadro 16 → ~10,5 ms.
- Faltam imagens de 37 NPCs (continuam 3D) e dos baús. Piscar de olhos não feito (precisaria marcar os olhos em cada imagem).

## 29. Bots escalonados e NPCs maiores (v2.6.1)
- Bots: ao lançar, entra 1 bot na hora e os outros 5 um a cada 5 minutos (ordem das classes embaralhada; `GAP_MS`, 20 s com BOT_TEST). Cada bot sai 2 h depois da própria entrada (`Bot.until`). "Retirar" cancela os que ainda iam entrar e tira todos na hora. Status (`botst`) ganhou `pend` e `next`; o painel mostra "X a caminho (próximo em N min)".
- NPCs em imagem 22% maiores (largura/altura no mundo em NPCIMG ×1,22; o atlas não mudou).
- Testado: bots entrando de 20 em 20 s no modo teste, retirar zerou tudo e nenhum entrou depois.

## 30. Bots fazem missões de verdade (v2.6.2)
- Antes: o bot caçava o spot de maior nível (não o alvo da missão) e só aceitava/entregava missões no mapa atual durante o "passeio na cidade" — ficava preso na 1ª missão (gosmas), que trava a corrente.
- Agora (`questWork` / `chooseZone` em bots.ts, a cada 4 s): 1) entrega qualquer missão concluída (vai até o NPC, em qualquer mapa liberado); 2) com menos de 2 missões em andamento, aceita novas — primeiro no mapa atual, depois nos outros mapas que o nível libera (Solara 50, Nevasca 75, Vulcânia 100, Máquinas 130 + nação), as de nível menor primeiro, até 3 do mesmo NPC; 3) caça no spot do alvo da missão (o menos cheio) e prefere esse tipo de monstro; 4) sem missão possível: spot de maior XP (`R.xpFor` × nº de monstros); se já tem 2+ jogadores/bots nele, vai para o próximo de menos XP, e assim por diante (reavalia a cada 20 s).
- Ignora missões de chefe, de calabouço (alvo sem spot) e com alvo muito acima (>Nv+3) ou muito abaixo (<Nv−22). Desiste de uma missão depois de 4 tentativas falhas (zera a cada 15 min).
- Teste (6 bots novos, 7 min, BOT_TEST): todos chegaram ao Nv 10–11 com 12–15 missões entregues.

## 31. Painel do GM: aba Online (v2.6.3)
- O Painel do GM (✨ / Y) agora tem duas abas: "🤖 Bots e Buff" (o que já existia) e "👥 Online".
- Online: lista todos os personagens conectados (classe, nível, região ou calabouço, nação, morto), com selo BOT (e de qual GM) e selo GM; filtros Todos/Jogadores/Bots; atualiza a cada 10 s enquanto a aba está aberta (botão 🔄 para na hora).
- Servidor: `bot` com `op:"who"` (só GM) → `gmwho {L:[{n,c,l,r,nt,gm,b,o,d}]}`. Bot = conta `#bot_…`; dono via `BOTS.ownerOf(charId)`.

## 32. Bots voltam depois de queda/atualização (v2.6.4)
- Tabela `bot_squads(gm, data, at)`: cada esquadrão guarda o plano `[{c (classe), i (posição/nação), at (hora de entrada)}]`. Salvo ao lançar, a cada entrada/saída de bot; apagado ao Retirar ou quando todos acabam o tempo.
- Ao subir o servidor (`BOTS.restore()`, 4 s depois do listen): recoloca cada esquadrão — bots que já estavam no jogo entram de novo (1,5–3,5 s entre eles) com o tempo que ainda tinham (saem em at + 2 h); os que ainda iam entrar seguem o horário original. O 1º bot usa joinOrCreate se a sala ainda não existir.
- Conexão de um bot caiu com o servidor no ar: tenta voltar até 6 vezes (5 s, 10 s, 15 s...) antes de desistir.
- Testado: 2 no jogo + 4 a caminho → servidor derrubado e religado → os 2 voltaram, os 4 continuaram entrando (6/6); Retirar apagou o registro.

## 33. Mundo único, praia e 2 calabouços novos (v3.0.0)
- **Mapa único** feito da imagem de referência (vulcão NO, neve NE, deserto SO, máquinas L, verde no centro, mar e porto ao sul): andável x −500..440, z −370..350 (antes eram 5 mapas de 160 m). Calabouços (x 450..1650) e Arena PK (x > 1650) continuam separados.
- **Grade de 2 m** (470×360) em `rules.js` → `WORLD` (RLE base64): bioma (1 Aurora, 2 Solara, 3 Nevasca, 4 Vulcânia, 5 Máquinas, 6 Praia, 7 mar) + bit 8 "andável". `regAt`, `walk`, `cityAt`, `cityOf`, `BR` (pontes). Muros, casas, árvores e pedras marcam células sólidas — a MESMA grade vale para cliente, servidor e bots.
- **Cidades** (`WORLD.CITY`): Aurora (0,0) 58 m, Vulcânia (−274,206), Nevasca (300,170), Solara (−360,−150), Máquinas (318,−96, sem zona segura), Vila da Maré (−118,−250, cerca). Muro quadrado com portões nos 4 cantos (chanfro de 8 m), torres, guardas nos portões. Aurora tem castelo (PreviewOnly do kit, escala .38) e os portais para as outras cidades; cada cidade tem portal de volta. Zona segura = quadrado dentro do muro.
- **Andar é livre** (sem bloqueio de nível por região). Login migra posições antigas (`c.wv<3`) para a cidade da região.
- **Gerado offline** (scripts no scratchpad `world/`): `gen1-4` biomas/rios/relevo/caminhos (A* com ruído + Chaikin)/pontes → `world_1.png` (R altura, G bioma×16, B marcas: 1 caminho, 2 ponte, 4 rio, 8 lava, 16 lago, 32 mar); `place.py` posições de NPCs/zonas/chefes; `gen5.py` muros, casas, barcos, rebanhos e ~6.650 objetos espalhados por bioma + grade final (`rle5.txt`); `gen6.py` `mapa_1.webp`; `gen7.py` separa `world_1.json` (objetos) do bloco `WLDD` embutido no index; `apply.py` copia tudo para o repositório.
- **Objetos parados viraram imagem**: 86 modelos dos pacotes renderizados no Blender (câmera ortográfica 35,6°/45°, igual à do jogo) → atlas `props_1.webp` (2048², 308 KB) + `PROPIMG`. Cliente (`wProps`) junta as imagens em blocos de 64 m (1 malha por bloco), com sombra deitada no chão e luz dia/noite. Descartados: árvores com textura faltando (rosa), salgueiro 2, caixote.
- **Terreno** (`wTerrain`): blocos 40×40 da `world_1.png`, material com plugin `WSplat` (mistura 8 texturas pintadas por vértice: grama, areia, neve, vulcão, máquinas, praia, rocha, caminho). Plano de mar enorme logo abaixo do chão (sem borda preta; fundo da cena cor de mar). Lava e gelo em faixas. Pontes de madeira. Piso de pedra nas cidades.
- **Muros/torres/castelo**: `castelo_kit.glb` (kit enviado, com permissão) carregado uma vez; cada peça vira instâncias (thin instances não desenhavam; e instância precisa `rotationQuaternion=null` para girar).
- **Colisão**: `wClamp` (desliza na grade) no lugar do `clampMap` antigo; clique no chão usa A* (`WNAV`/`wSteer`) para contornar rios, morros e muros. `nav.ts` (servidor/bots) ganhou lista de fechados (antes travava em alguns caminhos longos).
- **Mapas**: minimapa = recorte do `mapa_1.webp` centrado no jogador, norte para cima (com seta). **M** = mapa-múndi, **Tab** = mapa da região (caixa das células andáveis da região). Marcador de destino funciona no mundo todo.
- **Cor do nome do monstro** pela diferença de nível: ≥ +10 preto, +4..+9 vermelho, −3..+3 laranja, −9..−4 amarelo, ≤ −10 branco (`mobLvCol`).
- **Praia (Nv 170+)**: 8 zonas de monstros na areia (caranguejo, pirata, serpente, sapo-recife, golem de coral, sacerdotisa, 2 chefes), barcos na beira, Vila da Maré com cerca, NPCs novos (chefe da vila, pescador, mercadora, ferreiro, guardiã) e 13 missões (mrc1–7, mrp1–6).
- **Calabouços novos**: Naufrágio do Leviatã (Nv 172, tema `ship`: maré que alaga — subir nas plataformas, 5 sinos acende-apaga, conchas da memória, redemoinho do chefe) e Gruta das Marés (Nv 186, tema `reef`: espelhos que desviam o raio até o olho, placas de pressão que precisam ficar acesas juntas, conchas, maré no chefe final). Cliente: objetos `bell/shell/mirror/beamsrc/beamtgt/plate`, água da maré animada, raio em tubo, mensagens `tide/tidehit/whirl/mem/shell/bell/mirror`.
- Modelos dos monstros novos: sapo → `frog`, golem → `golem_r`, sacerdotisa/sereia/medusa → `sacerd`, enguia/leviatã/kraken → `snake2`.
- `cenario.glb` (SCEN) desligado no mundo. Rota `/modelos` aceita .json; `pages-build.sh` copia `world_*`, `props_*`, `mapa_*` e o kit.
- Testado (servidor local + Playwright): todas as cidades, gates, castelo, praia, Vulcânia, campos, mapa-múndi/região; montagem dos 2 calabouços novos sem erros; A* do servidor acha caminho de Aurora até todas as cidades e zonas (75/75); `tsc` sem erros.

## 34. Bots só entram na Arena PK com jogador de verdade lá dentro (v3.0.1)
- `bots.ts`: `humanInArena()` (alguém com x > 1650, fora de instância, que não seja bot — `BOTS.isBotSid`). O bot só vai à arena se houver jogador; se o último jogador sair, os bots saem depois de 30 s (`noHumanAt`). O limite de 3–7 min por visita continua.

## 35. Ajustes do mundo (v3.0.2)
- **Casas cortadas**: a imagem de pé (virada para a câmera) passava por baixo do chão na parte da frente. Agora a borda de baixo de cada imagem é empurrada na direção da câmera (`CD`, em `wProps`) — na tela nada muda, mas não some mais no chão.
- **Pontes** refeitas no `gen5.py`: para cada grupo de células de ponte, testa ângulos ±50° em volta do caminho e escolhe a travessia mais curta de margem a margem (11 pontes, 6–15 m). Só a faixa da ponte (3 m) é andável sobre a água. `WORLD.BR` atualizado; cliente desenha com +1 m.
- **Campos de treino**: Solara, Nevasca e Vulcânia estavam empilhados com o de Aurora; agora ficam fora do muro da própria cidade (zonas 19, 29, 42). Objetos não nascem dentro deles. Ferreiro da Maré afastado do portal.
- **Aurora**: castelo retirado; NPCs espalhados (1,75× a distância da praça), portais em fila no norte (z 46), 38 casas pela cidade toda.
- **Retorno (B)** e renascer: `sp` das cidades = centro (Aurora: ao sul do chafariz, 6,−15).
- **GM**: clique no mapa-múndi/região = teletransporte (servidor joga para o ponto andável mais perto se cair em água/muro).
- Conferência automática: nenhum NPC fora do chão nem colado; nenhuma zona sobreposta ou encostada em cidade; zonas com nível coerente com a região; A* acha caminho para todas as cidades e zonas.

## 36. Mais monstros, lava que queima, casas maiores (v3.0.3)
- **Spots**: zonas comuns com 50% mais monstros (`n×1,5`) e um **spot gêmeo** de cada uma a 15 m de borda a borda (posições calculadas no `twins.py` e embutidas em `rules.js` → bloco `TW`, zona copiada com `twin: i`). **Chefes de spot** (n=1): o gêmeo fica na outra ponta da mesma região. Chefes de mundo (wb) e campos de treino não mudam. Mundo: 124 spots, ~1.470 monstros.
- **Desempenho com mais monstros**: o modelo do monstro só é montado quando ele chega a 70 m (`MLAZY`, antes só no iPhone) e monstros a mais de 95 m não são atualizados a cada quadro. Malhas na cena: ~5.900 (antes ~10.000 com metade dos monstros).
- **Pontes**: centro no meio do rio (célula de água mais longe da margem) e a direção é a travessia mais curta (perpendicular ao rio).
- **Lava**: textura própria pintada (`wLavaTex`, antes a nuvem branca somava e ficava branca). Grade ganhou a marca 16 = lava (`WORLD.lavaNear`). Encostar (a menos de 1,3 m) queima 250 de vida por segundo, com fogo (`SFX2.status('dot_fire')`), e continua por 3 s depois de se afastar (`LAVA` no cliente; dano direto, sem defesa).
- **Casas** de volta a 95% do tamanho original (atlas). 18 casinhas simples perto de NPCs espalhados fora das cidades (atrás deles, sem fechar caminho).
- **GM**: botão “Retirar TODOS os bots do servidor” no painel (op `all` → `BOTS.stopAll`).

## 37. Missões de região e monstros presos (v3.0.4)
- **Diárias/semanais "Patrulha" (matar N monstros em uma região) não contavam**: o abate mandava só o `x` do monstro (`dwEv(c,"kill",{x})`) e, no mundo único, a região depende também do `z`. Agora `WorldRoom.ts` e `worldboss.ts` mandam `{ x, z }` (vale também para a Provação dos Caminhos, que conta abates na Nevasca). Nível 170+ patrulha o Litoral da Maré (`bandReg`, `REGN[1200]`). A lista de ingressos do NPC de calabouço também passou a usar `x,z`.
- **Monstros presos** (`monsters.ts` → `stepW`): tenta a direção, depois desvios de 45°/90°; se continuar preso (árvore, pedra, casa, barco, rio), calcula um caminho A* (`nav.ts`, até 6.000 nós, no máximo 1 a cada 2 s por monstro) e segue; voltando para casa sem caminho, reaparece no ponto de origem. Passeio só para chão andável. Nascimento: 30 tentativas + ponto livre mais perto do centro.

## 38. Mochila esticando e personagem "puxado de volta" (v3.0.5)
- **Mochila**: o ícone do Coração do Ifrit era um emoji composto (❤️‍🔥) que no Windows aparece como dois (❤️🔥) e esticava a grade (barra de rolagem, ícone "misturado"). Trocado por 💗; o título Capitão dos Sete Mares (🏴‍☠️) virou ☠️. As grades da mochila/equipamento usam `minmax(0,1fr)` e a `.slot` corta o que passar (`overflow:hidden`), para nenhum ícone esticar de novo.
- **Puxado de volta em alguns pontos**: `world_1.json`, `world_1.png`, `props_1.webp`, `mapa_1.webp` e `castelo_kit.glb` usavam sempre `?v=300` com cache de 1 dia na pasta `modelos/`. Depois das versões 3.0.2/3.0.3 (casas mudaram de lugar), o navegador mostrava casas antigas enquanto o servidor usava a grade nova → o jogador andava onde o servidor tem casa e era corrigido. Agora `WBV` = commit do build (`pages-build.sh` troca `__BV__`); sem build (servidor local) usa a hora.

## 39. Colisão do tamanho real e NPC nunca atrás de casa (v3.0.6)
- **Colisão**: casas e objetos de cidade bloqueiam só as células dentro do chão real do modelo (largura × profundidade do Blender × escala, 80%) — `block_rect` no `gen5.py`; antes era um círculo pela largura da imagem. Árvore: só a célula do tronco. Pedrinha, arbusto, feno etc. (menos de 1,3 m) não bloqueiam. `props_1.json` ganhou os campos 11/12 (chão em metros).
- **Conferência**: todas as células bloqueadas que eram chão livre no terreno têm um objeto visível em cima (casa, árvore, muro, torre, chafariz, barco) — sobraram só 7 células de um bolsão fechado à beira-mar.
- **NPC nunca tampado**: `hides_npc` projeta a imagem do objeto na câmera do jogo; casa, árvore ou objeto mais perto da câmera que cubra pés, corpo ou cabeça de um NPC não é colocado (vale para casas da cidade, casinhas perto de NPCs e vegetação). Nenhum NPC encostado nos muros sul/leste.
- **Aurora**: 60 casas (antes 38).

## 40. Servidor parava de responder e derrubava todo mundo (v3.0.7)
- Sintoma: "Conexão perdida. Reconectando..." a cada poucos segundos e "sem conexão com o mundo online".
- Causa: a separação entre monstros (`monsters.ts`, fim do `update`) comparava todos os monstros com todos. Com ~1.500 monstros (spots gêmeos + ×1,5) eram ~1,1 milhão de pares a cada tick de 50 ms. O tick medido localmente chegou a **67 ms em média (máx. 128 ms)**, o laço do servidor nunca alcançava e o WebSocket caía (código 1006).
- Correção: grade espacial de 1,4 m, comparando só com as 9 casas vizinhas. O tick caiu para **~2 ms com 1 jogador e ~3,7 ms com 7 clientes** (bots ligados), sem quedas em 2 minutos de teste.
- A separação também não empurra mais monstros para dentro de rio, mar ou muro; espantalhos ficam parados.
- Proteções: o tick inteiro do `WorldRoom` agora está em `try/catch` (com log a cada 10 s no máximo), e `index.ts` registra `uncaughtException` e `unhandledRejection` sem fechar o processo.

## 41. Lago congelado da Nevasca (v3.0.8)
- A área cinza e listrada perto de (187, 262) é o **lago congelado**, o único lago do mapa, com ~200 × 130 m.
- Listras: as faixas de gelo (`strips`) tinham 0,4 m de sobra em cada borda. Com alfa 0,72, as sobreposições ficavam mais escuras. O gelo agora usa `pad=0`; a lava continua com 0,4 m, porque é opaca.
- Cinza: as normais calculadas das faixas apontavam para baixo, então o gelo ficava sem luz. Agora as normais são fixas, para cima (0,1,0).
- Textura nova `wIceTex()`: gelo azul-claro com manchas e rachaduras brancas, sem emenda (os desenhos se repetem nas bordas), em blocos de 15 m, com alfa 0,9.

## 42. Vigia de "monstro fantasma" no centro de Aurora (v3.0.9)
- Relato: às vezes aparecem bonecos de monstro (demônio, serpente) parados no centro de Aurora. É a origem do mapa (0,0), dentro da área amarela da praça.
- Não reproduzido localmente. O servidor nunca envia monstros dentro da cidade (conferido), então é um modelo do cliente que ficou na posição de origem.
- Vigia no cliente (perto de `spawnMonster`), a cada 2 s, para raízes de monstro (`m123`/`mdg..`) sem pai, ligadas e a menos de 3 m da origem:
  - sem monstro dono: desliga a raiz;
  - morto, ou de calabouço com o jogador fora do calabouço: desliga;
  - vivo mas com zona longe da origem: volta para o ponto de nascimento.
- Também desliga monstros de calabouço (`DGV`) que continuarem ligados fora do calabouço.
- Cada caso fica registrado no console com o prefixo `[fantasma]`, para descobrir a causa se acontecer de novo.
- Teste: um demônio criado à mão na origem sumiu em 2 s, e os 1.504 monstros vivos continuaram ligados.

## 43. Mais NPCs e todos os guardas em imagem (v3.1.0)
- **7 NPCs novos em imagem:** `arauto_s` (Arauto de Solara), `astrid`, `bjorn`, `mercador3` (Frida), `arena_s` (Kalila), `ferreiro_gelo` (Ragnar) e `guarda_gelo` (Vigia das Cidadelas).
- `skadi.jpe` veio idêntico ao `bjorn.jpe` (mesmo arquivo), então a Skadi continua em 3D.
- **15 guardas em imagem:** `gd_<região><tipo>`, região a/s/n/v/m e tipo 1 lança e escudo, 2 duas espadas, 3 arco.
  - Os 40 guardas dos portões agora ficam **parados**: entram no mesmo mesh dos NPCs em imagem, os tipos se alternam e cada um tem colisão de 0,45 m.
  - `nimpBuild()` passou a rodar depois do bloco dos guardas.
  - A Vila da Maré (`p`) continua sem guardas.
- **Tamanho:** os novos usam a mesma escala das imagens originais, 0,00375 m por pixel da imagem 1024×1024. É a média dos 33 NPCs que já estavam no jogo, então quem é desenhado maior na imagem fica maior no jogo (a lança e o chapéu contam).
  - Resultado: guardas com 2,6–3,1 m, Ragnar 2,45 m, Astrid 2,87 m. O jogador tem ~2,95 m com o equipamento.
- **Atlas:** um só, `npc_atlas_2.webp` (2048×2048, 855 KB, 124 px por metro) com as 55 figuras. O `npc_atlas_1` foi removido.
  - Scripts no scratchpad `npcimg/`: `key2.py` (recorte das novas) e `atlas2.py` (atlas + escala).

## 44. 10 bots por GM e "Lançar todos" (v3.1.1)
- Esquadrão com `PER = 10` bots (antes 6), as classes ativas em rodízio e metade em cada nação. Limite: 6 GMs × 10 = 60.
  - Do 7º ao 10º bot de cada GM, a conta é `#bot_<gm>_<classe>_<slot>`. Os 6 primeiros continuam com as contas antigas, mantendo nível e itens.
- Botão **🚀 Lançar todos** no Painel do GM (com confirmação): `bot {op:"allon"}` lança o esquadrão de cada personagem GM da conta (`characters` com `data.gm=1`).
  - Quem já estava no jogo é pulado.
  - Em cada esquadrão, 1 bot entra na hora e os outros 9 a cada 5 minutos, então os 60 estão no jogo em ~45 min.
- Nomes: se dois esquadrões escolhem o mesmo nome ao mesmo tempo (`characters_name_lower`), o bot tenta outro nome, até 5 vezes.
- Teste local (bots entrando a cada 20 s): 60 clientes no mundo. O tick do servidor subiu para ~15 ms em média (máx. 60 ms) com os 60 bots, contra um orçamento de 50 ms.

## 45. "Lançar todos" coloca os bots juntos (v3.1.2)
- `BOTS.launch(gm, nome, together)`: com `together`, todo o plano fica com `at = agora`, então não há espera de 5 minutos. Só o "Lançar todos" usa isso; o "Lançar bots" de um GM continua 1 agora e o resto a cada 5 minutos.
- Os bots atrasados ou juntos entram 1 por segundo em cada esquadrão (antes 2,5 s), com os 6 esquadrões em paralelo. Os 60 ficam prontos em ~10 s, sem travar o servidor.
- Teste local: 60 bots no mundo em menos de 25 s, nenhuma falha, tick médio de 11,7 ms (máx. 37,5 ms).

## 46. Bots na Arena PK e pacote do Noel (v3.1.3)
- **Arena PK:** o bot vai quando há um jogador de verdade lá dentro.
  - Nível mínimo dos bots é 50 (`BOT_ARENA_LV`); o jogador continua entrando no 20.
  - Sem espera inicial (antes 8–25 min) e saindo de qualquer mapa: usa o Mestre da Arena da região ou, se não houver, o de Aurora, viajando pelos portais.
  - Fica até 30 s depois que o último jogador sai (antes ficava só 3–7 min).
  - Se cai ou sai, volta em 30–60 s (antes 25–50 min).
- **Pacote do Noel** (enquanto `evtOn()`): o bot vai ao Noel e pega o pacote do **maior nível liberado** (`evclaim`), precisando de 10 espaços livres; sem espaço, vai à cidade vender antes.
  - Os itens são equipados pela lógica normal de "item melhor".
  - Peças vinculadas que não servem mais (pacote antigo) agora são vendidas (valem 0) para não lotar a mochila. Nunca vão para o leilão.
- Teste local (bots no Nv 60, GM entrou na arena): 14 bots na arena após 1 min, e 36 de 60 já tinham pegado o pacote do Nv 60 em ~2 min.
- v3.1.4: para ir à Arena PK, o bot também precisa ter jurado lealdade a uma nação (`c.nat`). Ele escolhe a nação ao chegar no Nv 50, e esse passo vem antes da arena na decisão.

## 47. Menos XP na praia (v3.1.5)
- `PRAIA_XP = 0.6` em `rules.js`, logo depois dos monstros da praia: os 6 monstros e os 2 chefes do Litoral da Maré dão 40% menos XP.
  - Exemplos: Caranguejo 60.473 → 36.284; Sacerdotisa 78.350 → 47.010; Leviatã 2.068.967 → 1.241.380.
- As recompensas das missões da praia não mudaram. Para ajustar, basta mudar o número (1 = como antes).

## 48. Vigia de fantasma ampliado (v3.1.6)
- Novo relato: um lanceiro de armadura escura e dourada parado no centro de Aurora logo após entrar. Não é monstro, então o vigia da v3.0.9 não pegava. Não reproduzido localmente (login → seleção → mundo, sem sobras na origem).
- O vigia, a cada 2 s, agora também desliga qualquer nó do topo da cena que:
  - está exatamente na origem;
  - tem 3 ou mais peças visíveis, todas a menos de 3 m da origem e com raio menor que 6 m;
  - não é conhecido: mundo, jogador, outros jogadores, monstros, palco e boneco da seleção.
- Para o GM, a primeira ocorrência aparece no registro do jogo ("🔧 [GM] Boneco solto no centro do mapa removido: …"), com o nome do nó e das peças, para descobrir a causa.
- Teste: um lanceiro montado à mão na origem sumiu em 2 s. Sem boneco solto, o vigia não acusou nada.

## 49. Bots que empacavam (v3.1.7)
- Vídeo: bot Nv 5 parado ao lado da casa da Patrulheira Lyra, sem seguir as missões.
- `task()`: o bot ia a um ponto sorteado atrás do NPC; agora mira o próprio NPC e basta chegar a 4,5 m (o servidor aceita até 8 m).
  - Se não se aproximar em 8 s e já estiver a até 6,5 m, faz a ação dali.
  - Continua desistindo da tarefa depois de 90 s.
- `go()`: detector de empacado. Se o bot andou menos de 0,5 m em 6 s (parede, casa, correção do servidor), refaz o caminho e passa 2,5 s indo para um ponto livre a 4 m.
- Teste local, 60 bots por 8 min: nenhum ficou parado 60 s ou mais sem estar morto. ~80% do tempo caçando, o resto em missões, nação, pacote e loja.

## 50. Arena PK: barra de vida dos bots, renascer na arena, muros, moitas e bônus (v3.2.0)
- **Barra de vida dos bots:** o bot mandava `hp {hp, mhp}`, mas o servidor lê `max`, então a mensagem era ignorada e a barra ficava cheia.
  - Agora manda `max` a cada 0,4 s em PvP e logo depois de apanhar.
- **Renascer:** quem cai na arena renasce no início da arena depois de `ARENA.resp` (5 s).
  - Usa o ponto de nascimento mais longe dos outros, com 3 s de proteção.
  - Não volta mais à cidade; o `op:"revive"` foi desligado.
  - Cliente: contagem e "Você renasce no início da arena", sem o botão de cidade.
  - Bots tratam `st:"resp"`.
- **Muros e moitas:** em `rules.js`, `ARENA.walls` (6 muros, `[cx,cz,larg,prof]`) e `ARENA.bushes` (7 moitas, `[x,z,r]`), relativos ao centro (1800,0).
  - Funções `arenaWallAt`, `arenaPush` e `arenaBush`.
  - Servidor: o `move` empurra para fora dos muros (com `correct`). Cliente: `clampMap` faz o mesmo, e `buildArena` desenha muros de pedra e moitas de folhas.
- **Esconder na moita:** quem está dentro some para os outros (modelo, nome e barra), a não ser que o outro esteja na mesma moita ou a até 2,5 m.
  - O próprio jogador fica meio transparente e recebe um aviso.
  - Se o alvo some, a seleção é desfeita.
  - Os bots também não enxergam quem está escondido.
- **Bônus no chão** (`ARENA.pw`): um a cada ~9 s, no máximo 4 ao mesmo tempo, cada um durando 45 s. Pega quem passar a 1,4 m.
  - ⚔️ Ataque: espada com seta para cima, `apw_atk` +30% de dano (físico e mágico) por 20 s.
  - 🛡️ Defesa: escudo azul, `apw_def` −30% de dano recebido por 20 s.
  - 💚 Vida: esfera verde com cruz, +500 de vida por segundo por 10 s.
  - Aparecem como buff na barra. Desenho em canvas (`apwTex`), billboard flutuando com anel colorido.
  - Mensagens `apw` (lista), `apwget` e `apwfx`. Os bots buscam bônus a até 18 m.
- Teste local (60 bots Nv 60 com nação, GM na arena): 59 bots lutando, 10 quedas renasceram na própria arena em 2 min e nenhum saiu. A barra de vida dos bots caiu (ex.: 3091/4210). O GM pegou o bônus de vida (+500/s) e ficou escondido na moita.
- Traduções em inglês (`lang_en.js`) para os textos novos.

## 51. Mais 23 NPCs em imagem e Skadi corrigida (v3.2.1)
- Novos em imagem:
  - Nevasca: Skadi (imagem nova, não mais cópia do Bjorn), Hilda, Ingrid, Leif, Solveig, Odin, Freya (`gemas_n`), Torvald (`guilda_n`) e Bjarn (`arena_n`).
  - Vulcânia: Vigia das Fornalhas (`guarda_lava`), Brakk (`ferreiro_lava`), Ember (`mercador4`), Rubro (`gemas_v`), Ignis, Pyra, Obsid, Magnus, Cinder, Vulkar, Ashen, Drakon, Kessa e o Arauto das Nações (`arauto_v`).
- Atlas `npc_atlas_3.webp`: 2048×2048, 78 figuras (63 NPCs + 15 guardas), 1 MB. A escala caiu de 124 para 106 px/m para caber, ajustada sozinha por `atlas3.py`. Os tamanhos no jogo continuam os mesmos (0,00375 m por pixel da arte). O `npc_atlas_2` foi removido.
- Ainda em 3D: Baú, Guardião da Arena (`arena_g`), Bolt e Rivet (Máquinas) e os 5 NPCs da Vila da Maré.

## 52. 70 bots (v3.2.2)
- `MAX_SQUADS = 7`: o 7º personagem GM (o tanque) também lança o esquadrão dele. Limite de 7 × 10 = 70 bots, e o "Lançar todos" põe os 70.
- A classe tanque continua desligada para os bots (`CLS_OFF`); eles usam as 6 classes ativas em rodízio.
- Teste local com 7 GMs: 70 bots no mundo em menos de 30 s, e o "Retirar TODOS" tirou os 70.

## 53. Arena só entre nações e barra do alvo visível (v3.2.3)
- **Nações:** na Arena PK, personagens da mesma nação não se atacam.
  - Servidor: `pvp.foes()` exclui a mesma nação, o que vale para golpes, habilidades e área.
  - Cliente: `foeOk` e a placa de vida em azul para aliados da nação. Bots: `foes()`.
  - Quem não tem nação ainda luta com todos (Nv 20–49).
  - Entre a mesma nação só no duelo (PvP).
- Teste local (bots divididos entre as 2 nações): 14 abates, todos entre nações diferentes, nenhum na mesma nação.
- **Barra do alvo:** o quadro do alvo ficava no topo (12 px), coberto pelos avisos do chefe do mundo e pela faixa do GM. Na Arena e na Guerra ele desce para 116 px (classe `.pk`) e mostra a vida em números ("1.364 / 4.324").
  - Teste: a barra caiu de 31% para 6% enquanto o GM batia.
- **Fantasma:** o vigia pegou o efeito do "X" do assassino (`xSlashFx`), que nascia na origem e ficava 110 ms lá. O efeito agora nasce no lugar certo, e o vigia só age se o boneco continuar no centro em duas verificações seguidas (≤3 s).

## 54. Dano nos calabouços e ataque automático (v3.2.4)
- **Dano sumindo nos calabouços:** os monstros de calabouço tinham id `inst*200+slot` (200, 201…), o mesmo número de monstros do mundo, que agora passam de 1.500.
  - Cliente: `monsters.find(id)` achava primeiro o monstro do mundo e desenhava o dano lá longe.
  - Servidor: `sim.byId` e `mons` eram sobrescritos, então o monstro do mundo com o mesmo id podia parar de apanhar ou sumir depois que o calabouço fechava.
  - Correção: id = `R.DG_ID0` (1.000.000) + inst*200 + slot em `monsters.ts`, `dungeon.ts` (recycle) e no cliente (cálculo do slot).
- **Ataque automático** (cliente, `AUTOS`/`autoArm`/`autoTick`):
  - Com um monstro selecionado, fora de PvP e da cidade, apertar uma habilidade (tecla 1–8 ou clique na barra) liga o modo.
  - O personagem persegue o alvo com o ataque básico e lança as habilidades da barra em ordem (1, 2, 3…), a partir da seguinte à apertada.
  - Pula as habilidades em recarga, sem mana, fora de alcance, buff já ativo e cura com vida acima de 70%. Pula também `dashBack`, `foilStep`, `roll`, `transform` e `cloak`.
  - Quando o alvo cai, pega o monstro mais perto (até 14 m).
  - O aperto do jogador tem prioridade: o automático espera 0,8 s depois de cada aperto.
  - Desliga ao andar (teclado, joystick ou clique no chão), ao entrar em PvP ou na cidade, sem monstros por perto, ou clicando no selo "🤖 AUTO" acima da barra.
- Teste (cavaleiro no spot das gosmas): saíram as habilidades 1, 3, 4, 5, 6 e de novo a 3, em ordem. Andar desligou o modo.

## 55. XP técnica menor (v3.2.5)
- `R.TXP_HIT = 0.2`: cada golpe de habilidade em monstro ou no fantoche soma 0,2% (antes 0,5%). Agora são 500 golpes por ponto de habilidade, em vez de 200.
- Textos de ajuda (barra e janela de habilidades) e tradução em inglês atualizados.

## 56. Servidor 3× mais leve com muitos bots (v3.2.6)
- Relato: "travando muito na Vila da Maré". Sozinho, o cliente na Maré roda igual a Aurora e Solara.
- Com 70 bots no servidor local, o ciclo médio era ~18–20 ms, com picos de 40–72 ms (orçamento de 50 ms). Na VPS pode ser pior, e isso aparece como travadas para todos.
- Perfil de CPU:
  - 12% eram leituras de campos sincronizados (getters do Schema).
  - 33% `monsters.update`: cada monstro acordado percorria os 71 jogadores lendo `p.x`, `p.inst`, `p.dead` e calculando `safe()`.
  - 14% `sendMonsters`: cada sessão percorria os ~1.500 monstros a cada 100 ms.
- Correções:
  1. `MonsterData` (objeto comum) no lugar de `Monster extends Schema` na simulação, já que os monstros não vão pelo estado.
  2. `monsters.update` tira um retrato dos jogadores uma vez por ciclo e só considera quem está dentro do raio de aggro.
  3. `sendMonsters` agrupa os monstros em quadrados de 64 m uma vez por envio, cada sessão olha só os 9 em volta, e a assinatura de cada monstro é calculada uma vez.
- Resultado (70 bots + GM): ciclo médio de ~6 ms, picos de 12–18 ms. O maior intervalo entre atualizações de monstros caiu de 260–330 ms para ~180 ms.
- Aggro conferido: GM no spot dos caranguejos levou 123 ataques em 15 s.

## 57. Assassino +40% de dano nas habilidades (v3.2.7)
- `SK_DMG = { assassino: 1.4 }` em `rules.js`. O `skStat()` agora envolve o antigo `skStat0()` e multiplica `mult` e `jmult` da classe. Vale para monstros e PvP, servidor e cliente, e a janela de habilidades já mostra o novo valor.
- O pulo do Manto Fumaça (servidor, `sk0.jmult`) também recebe o ajuste.
- O ataque básico não muda.
- Exemplos no nível 1: Corte Rápido 2,00 → 2,80; Estrela Sombria 1,61 → 2,25; pulo do Manto 0,90 → 1,26.
- Para outras classes, é só acrescentar a classe em `SK_DMG`.
- **v3.2.8 (correção urgente):** a v3.2.7 derrubou o servidor. Um comentário `//` no meio de uma linha do `WorldRoom.ts` (pulo do Manto Fumaça) engoliu o resto da linha, e o tsx não compilava ("Expected ';'"), então o servidor não subia: "Failed to fetch" no login e multiplayer inativo. Trocado por `/* */`.
  - **Regra:** antes de cada envio, rodar a checagem de sintaxe de todos os `.ts` (esbuild `transformSync`) e subir o servidor local.

## 58. Todos os NPCs em imagem (v3.2.9)
- Os últimos 9 em imagem:
  - Vila da Maré: Iara, Joca, Marisa, Ferreiro Âncora e Vigia do Farol.
  - Cidade das Máquinas: Bolt e Rivet.
  - Guardião da Arena PK e Baú do Aventureiro.
- Baú: a mesma imagem para os 5 baús (`bau`, `bau2`–`bau5`, via `d.chest`). Altura fixa de 1,15 m (`HFIX` no `atlas4.py`), porque na escala geral daria 2,3 m.
  - Sem a "respiração" dos NPCs. O baú 3D animado (GLB que abria) só é montado se faltar a imagem.
- Atlas `npc_atlas_4.webp`: 2048×2048, 87 figuras (72 NPCs + baú + 15 guardas... contando os 5 baús como 1), 100 px/m, 1 MB. O `npc_atlas_3` foi removido.
- Não sobrou NPC em 3D.

## 59. XP técnica 0,06% por golpe (v3.3.0)
- `R.TXP_HIT = 0.06`: cada golpe de habilidade em monstro ou fantoche soma 0,06% (antes 0,2%). Agora são ~1.667 golpes por ponto de habilidade.
- A barra de XP técnica mostra 2 casas decimais. Textos de ajuda (pt/en) atualizados.

## 60. Alterações feitas pelo dono direto no GitHub (29/11 a 02/12) e barra de XP técnica (v3.3.1)
- Feito por ele (33 commits, conferidos: sintaxe ok, servidor sobe, 70 bots com ciclo de ~6–8 ms, sem erros, escorpião novo aparece):
  - `MAX_LEVEL` 250.
  - 10 missões de endgame da Vila da Maré (Nv 200–220, Iara e Joca).
  - Fúria do Bárbaro: 15 s, recarga de 120 s, +800% de dano (`dmg:8`, `bcap:{dmg:30}` — teto próprio por habilidade em `skStat0`).
  - `GCAP` ampE/ampM de 45 para 200.
  - Loja da Nevasca com preços ×10.
  - Montarias +30/+45/+60%.
  - Assassino com dano base ×0,8 em `stats`.
  - PvP `cm`: guerreiro 0,7, arqueiro 0,52, mago 0,62, assassino 0,6.
  - `MON_SZ`: 12 monstros maiores (×1,5; bárbaro e sacerdotisa ×2,25).
  - Escorpião Gigante novo (`c_escorpiao.glb`, sem esqueleto, animado por código em `CR.proc`).
  - Painel de missões minimizável. A janela do NPC mantém a rolagem.
  - Baú com 2,3 m.
  - Bots:
    - anti-vai-e-vem nos spots (`ALL`, `free`, `fallbackZone`, `stayUntil`);
    - verba de A* (40 ms/s) e pulo de tick com lag acima de 250 ms;
    - vendem tudo na loja (sem leilão);
    - revidam quem bate neles fora do PvP;
    - chave `BOTS_OFF`.
- v3.3.1 (meu): `R.skNeed(c)` = pontos que faltam para todas as habilidades no máximo, menos os guardados.
  - Com ≤ 0, o servidor não soma mais XP técnica.
  - A barra mostra "XP técnica: habilidades no máximo" cheia.

## 61. Terras Mortas — mapa Nv 200–300, monstros novos com armas e sair da terra (v3.4.0)
- **Mapa separado** ao sul do mundo, depois do mar: x −320..320, z −600..−1080. Não liga ao mapa antigo; só se chega pelo **portal da Vila da Maré (Nv 200+)** (`portal_um`, −132,−262) → Porto Cinzento. `MAX_LEVEL` 300.
- **Grade** (`rules.js` WORLD): agora vai até z −1090 (`NZ` 720). Marca 32 = Terras Mortas → `regOfCode` devolve **região 1500** (cliente: índice 8). Cidade `u` Porto Cinzento (zona segura, h 24, renascer/retorno).
- **Gerado offline** (`scratchpad/um/`): `mkprops.py` (Blender: lápides, criptas, mausoléu, casas em ruína, forca, poste, poço, ossos, portão, árvores queimadas) → `bake.py` → `pack2.py` = `props_2.webp` + `PROPIMG2`; `gen_um.py` = relevo, rios, lago, crateras, ilha com fosso e lava, caminhos, pontes perpendiculares, objetos, cercas, NPCs/zonas → `world_2.png`, `world_2.json`, `mapa_2.webp`, `grid_um.npy`, `place_um.json`; `apply_grid.py` (grade/cidade no rules), `rules_um.py` (monstros, zonas, NPCs, missões — bloco "TERRAS MORTAS" no rules.js, reaplicável).
- **Cliente** (só baixa/monta quando você entra lá): terreno próprio (`umTerrain`, texturas pintadas `g_deadgrass/g_ash/g_burnt/g_ochre/g_mud/g_path2`), água tóxica verde, água negra, lava; objetos em imagem (`umProps`, usa os dois atlas); pontes de pedra cinza; cais; cerca de ferro do cemitério e cercas de madeira quebradas; muro/torres do mausoléu (kit do castelo). O mundo antigo é desligado enquanto você está lá (e vice-versa).
- **Clima**: noite (luz fria), neblina ao fundo (`FOGMODE_LINEAR` 64–112), mar escuro; **chuva** 3 min a cada 10 (relógio, igual para todos); fogo e fumaça na floresta queimada e fumaça na cratera grande (só os 4 fogos mais perto ficam acesos). Música: a dos calabouços. Mapa (M/Tab) e minimapa com `mapa_2.webp`.
- **Monstros** (Assets Monstros): `novo/rig/mrig.py` abaixa os braços da pose em T, tira a base dos pés (pântano), reduz para 14 mil triângulos/textura 1024, monta esqueleto + animações (Idle, Walk, Attack, Attack2, AtkBow, AtkStab, AtkHeavy, AtkCast, Hit, Death, Rise) e prende **armas** (espada, escudo, machado, adagas, cutelo, martelo, montante, lança, cajado, foice, arco) no osso da mão. Cavalo: `quadruped_rig`; fantasma: animação por código (`proc:'float'`). Arquivos `mn_*.glb`; o mesmo arquivo serve várias variações (`CR.fp` baixa uma vez; `wpn` liga só as armas da variação).
- **Variações**: Zumbi Errante/Assassino (adagas)/Arqueiro (arco)/Inchado (cutelo)/Brutamontes (martelo)/Necromante (cajado)/Guerreiro (machado+escudo); Caveira Pirata/Guerreira (espada+escudo)/Lanceira/Bufão/Piromante/Cavaleiro Pesado (montante)/Ceifadora (foice)/Lorde; Afogado e Pantanoso Espinhento; Fantasma; Cavalo Esqueleto; Mordomo. Chefes: Senhor do Pântano (244), Corcel da Morte (266), **Rei Caveira (296, chefe do mapa)**. 20 tipos × 2 spots (+ chefes), ~520 monstros.
- **Sair da terra** (`rise` no MT): cemitério e ilha nascem enterrados (st 32, invisíveis, sem dano); quando alguém vivo chega a 7–8 m, saem da terra (st 64 por 2 s, animação `Rise`, terra no chão) e atacam. Arqueiros/magos disparam flecha/magia visível (`mat` com `k:"s"`).
- **NPCs/missões**: Capitã Morwen, Padre Osric, Velha Hilde (loja), Ferreiro Cinzas, baú (Porto Cinzento); Coveiro Aldo (Vila Sepulcral), Brasa (Aldeia Cinzenta), Ermitão do Lago (Posto do Lago), Estudiosa Lívia (crateras), Sir Aldric (ilha). 30 missões (`um*`, `up*`, `uc*`, `ue*`, `ub*`, `ul*`, `ua*`).
- Ainda faltam (próximas versões): 5 calabouços (200/220/240/260/280), asas + aba de gemas de asa, modelos de personagem só para GM.

## 62. Calabouços das Terras Mortas, asas e modelos de teste do GM (v3.4.1)
- **5 calabouços** (bloco "CALABOUÇOS DAS TERRAS MORTAS" no rules.js, gerado por `scratchpad/um/rules_dg.py`; `UMDG(src, …)` copia a planta e as mecânicas de um calabouço antigo, troca monstros/nomes/textos e sobe tudo 800 m em z):
  - Nv 200 **Catacumbas do Coveiro** (planta da Cidadela: ondas, estátua, teleporte, escudo) — cx 1200, tema `crypt`;
  - Nv 220 **Bosque das Cinzas Vivas** (Abismo: âncoras/cristais, runas, fenda) — cx 1500, `ash`;
  - Nv 240 **Coração Podre da Cratera** (Fábrica: raios, pilares, alavancas, escolta, sobrecarga) — cx 1380, `rot`;
  - Nv 260 **Abismo do Lago Negro** (Naufrágio: maré, sinos, sequência) — cx 750, `abyss`;
  - Nv 280 **Mausoléu do Rei Caveira** (Gruta: espelhos de luz, maré, placas, sequência) — cx 1050, `tomb`.
  - Monstros `u1_*`…`u5_*` com modelo das Terras Mortas (`ck` no MT → `CR.KEY`). XP ≈ +18% dos monstros do mapa do mesmo nível. Ingressos na Guardiã das Tumbas (Porto Cinzento); entradas espalhadas pelo mapa (`dg_catacumbas` … `dg_mausoleu`). 5 missões `ud1–ud5`.
- **Asas** (item `k:'wg'`, `WINGS` a1c/a1i/a1r = 500 mi / 1 bi / 1,5 bi de ouro): Seraphine, a Vendedora de Asas (Aurora, 40,−34), aba 🪽 Asas.
  - Liberação: missão "Caçador de Lendas" = derrotar os 16 chefes de spot do mundo (`wbq()`; sem chefes de mundo, calabouço e Terras Mortas). Progresso em `c.wbk` (`wgBossKill` no `onKill`). GM: liberado.
  - 1 equipada (`c.wg`), clique na mochila equipa. Engastes: 3/5/7 iniciais, Extensor de Slot até 10 (`WG_MAXSL`). **Gemas de Asa** (`WGEMS`, cat `x`) = as de arma com metade do valor (`WG_IL` 300 para as "× nível"); nova aba **🪽 Gemas de Asa** em todos os Gemólogos.
  - Esconder: botão 🪽 nas opções (`c.wgh`; os bônus continuam; ninguém vê). Aparência vai no `apOf` (`wg|id`).
  - Modelo: `novo/asa/wrig.py` (pé, envergadura em X, reduz a 9 mil triângulos, esqueleto ombro→meio→ponta por lado, pesos suaves). Animações Idle/Walk/Run/Fold: o eixo principal varre a asa para trás/frente e a ponta atrasa em relação ao ombro (articulação). Cliente: `WGR` prende no osso do peito (como a capa) e troca a batida conforme a velocidade/montaria.
- **Modelos de teste (GM)**: painel do GM → aba 🧪 Modelos. 21 modelos da pasta Assets Personagens (`mp_*.glb`, montados com `mrig.py`, com arma conforme o tipo). Só muda a aparência do próprio GM na tela dele (`GMMOD`).
- **v3.4.2**: `gmWingGift` (mail.ts, roda uma vez — once_flags `gm_wings_v341`): carta com as 3 asas para cada personagem da conta GM. GM não precisa da missão (nem para comprar). `itemutil`: asas (`wg`) vão inteiras pelo correio/troca (como equipamento, com engastes). Nível máximo 300; os personagens GM sobem para 300 no próximo login (`auth.ts`: GM abaixo do máximo é refeito no nível máximo).
- Teste dos calabouços: o robô (`scratchpad/dgtest.js`) foi atualizado para ler os monstros pela mensagem `mo`. Nas Catacumbas e no Bosque das Cinzas os monstros nascem nas salas novas e as mortes contam, mas o robô (um guerreiro sozinho, só ataque básico) não termina as salas no tempo; as etapas seguintes não foram verificadas automaticamente.
- **v3.4.3 — animações e modelos de teste**: `mrig.py` com animações novas (Idle/Walk/Attack/Attack2/AtkStab/AtkHeavy/AtkCast/AtkBow/Hit/Death): passo com joelho dobrando no avanço, pé rolando do calcanhar à ponta, quadril descendo no apoio e indo para o lado, tronco girando contra o quadril, cotovelo atrasando o braço, cabeça compensando; golpes com preparação (gira o tronco para trás), corte rápido que passa do ponto e volta, passo à frente e recuperação lenta; morte com joelhos cedendo e queda. Todos os `mn_*` (monstros) e `mp_*` (GM) refeitos. No jogo, as animações desses modelos trocam com mistura suave (`enableBlending`, sem estalo).
- GM 🧪 Modelos: o modelo fica da **altura do personagem normal** (mede o modelo original), o passo acompanha a velocidade, alterna os dois golpes, a escolha fica salva no aparelho (`localStorage gmmod`) e aparece um botão fixo **↩️ Voltar ao modelo original** enquanto um modelo de teste estiver ativo (além do botão no painel).
- **v3.4.4 — revisão dos textos vs. mudanças feitas à mão**: descrição do Assassino corrigida para os números reais do código (+20% vel. de ataque, +3% crítico, -10% vida, -20% dano base, habilidades ×1,4 — `SK_DMG`); tradução em inglês da Fúria do Bárbaro nova (15 s, +800%) adicionada no fim do `lang_en.js` (`Object.assign(window.LANG_EN.d, …)`), versão do dicionário `?v=344`; comentários antigos de velocidade de montaria atualizados para 30/45/60%. Conferidos e corretos: textos das habilidades, Marca da Morte (+35%), Cavaleiro/Tanque, tetos das gemas, velocidade de montaria, missões novas da Vila da Maré.

## 63. Conjunto Sombrio, tintas, terreno sem afundar e mais monstros nas Terras Mortas (v3.5.0)
- **Conjunto Sombrio** (rules.js, bloco "CONJUNTO SOMBRIO"): os itens Astrais que caem nas Terras Mortas e nos 5 calabouços de lá (origens `um_*` e `u1_`..`u5_`, `OG.dk = 1`) viram Sombrios. Drop, chance e atributos iguais ao Astral (vset 2, +12%, `ax`); muda só o nome (`SXN`: Armadura Sombria, Montante Sombrio...) e o visual.
  - `it.dc` = cor dos detalhes (`DKC`: 0 vermelho, 1 dourado, 2 roxo), sorteada no drop. `cleanItem`/`dkFix` (também no `migrate`, sempre): itens antigos das Terras Mortas ganham cor e o nome Sombrio.
  - Aparência: `apOf` manda a cor no 6º campo (`slot|mo|plus|rar|il|dc`); o cliente lê em `parseAp`.
  - Cliente `DARK.apply` (chamado no `showSets`): usa as peças do conjunto Astral (6) do modelo, pintadas de preto (textura em cinza × cor escura) e os frisos/cristais/visor/joias na cor; materiais em cache por (material, cor). Cada peça usa a sua cor (armadura e escudo, elmo, botas, arma Astral).
  - Capa: com a armadura Sombria a capa fica preta, com as pontas rasgadas (`CAPE`: 16 colunas com comprimentos diferentes + fendas subindo da barra; `mkCloth` opções `tear`/`slit`), borda e presilhas na cor da armadura.
- **Tintas** (`MATS.tinta0..2`, 🎨, venda 5 mi): aba "🎨 Tintas" em todos os ferreiros (NPCs com aba `aprimorar`), 50 milhões cada (`DYE_PRICE`; GM grátis), ação `buydye`.
  - Usar: clicar na tinta na mochila (modo `DYE`, faixa amarela no alto, alvos piscando) e depois no item Sombrio (mochila ou equipado) → ação `dye {i, ref}`. Gasta 1. Só funciona no conjunto Sombrio; Esc/clique na faixa cancela.
- **GM**: `gmShadowGift` (mail.ts, once_flag `gm_sombrio_v350`) manda para cada personagem GM 3 cartas (uma por cor) com o conjunto completo +10 (arma, armadura, elmo, botas, 2 anéis, 2 braceletes, 2 brincos), ★ Épico no nível máximo, atributos no máximo (`shadowBest`: ataque/defesa/vida no teto do item, bônus inteiro no atributo principal, 3 melhores `ax`) e 3 gemas por peça distribuídas para bater os tetos: Amp. da escola 200, Dano Crítico 120, Taxa Crítica ~40, Taxa Crítica Máxima 20, o resto em Vida.
  - `loadCharacter` (auth.ts): GM abaixo do nível máximo sobe para o máximo ao entrar (mesmo sem refazer o login), sem mexer na mochila nem no equipamento.
- **Terreno**: o personagem e os monstros ficam sempre em y = 0, mas as Terras Mortas tinham morros onde se anda (até 12 m; na cidade 1,25 m) — o boneco afundava. `scratchpad/um/flatten.py` (rodado nos dois mundos): células andáveis e a 1ª vizinha com teto 0, depois rampa de 0,55 m/m; buracos rasos andáveis (fora da água) sobem até −0,25; água/lava/mar nunca abaixo de 0; a altura dos objetos (`props[].y`) é corrigida pela diferença.
  - Resultado (célula andável com algum canto acima de 0,35 m): Terras Mortas 28 mil → 38; mundo 1 2,7 mil → 283 (cantos de até 0,5 m entre célula andável e morro). `um/hcheck.py` faz a conferência.
- **Mais monstros**: 40 zonas novas nas Terras Mortas (`um/spread.py`: pontos andáveis a 30 m ou mais de qualquer zona, fora da cidade e longe dos NPCs; o tipo é o da zona mais perto) — 523 → 1003 monstros.
- **v3.5.1 — Sombrio e Astral juntos**: nas Terras Mortas e nos 5 calabouços de lá, cada peça Astral/Sombria que cai tem 50% (`DK_AST`) de vir **Astral** (`it.ast = 1`, nome e visual Astral) e 50% de vir Sombria (cor sorteada). `isDk` ignora `ast`; o cliente só pinta de preto quando a aparência traz a cor (6º campo), inclusive a capa rasgada. O presente do GM continua sempre Sombrio.
- **v3.5.2 — monstros da pasta Assets / escorpiões**: conferido — nas Terras Mortas (83 zonas) e nos 5 calabouços de lá todos os monstros usam os modelos da pasta Assets (`mn_*`); as únicas exceções são os objetos de mecânica de calabouço (Âncora de Brasa `u2_crys` = cristal, Veia Pulsante `u3_cond`). Nenhum escorpião no mapa novo.
  - Mapa antigo: todos os escorpiões usam o escorpião da pasta Assets (`c_escorpiao.glb`, `CR.TYPE.escorpiao = 'escorpiao_n'`; antes só o Escorpião Gigante usava). Cada variação com a sua cor: textura em cinza × `MT.tint` (`CR.defs.escorpiao_n.gray`, `hatGray`). Gigante = cor original; Sombrio roxo `#7a4ad0` (novo); Rei das Dunas dourado; Escaravelho Real verde-água; Obsidiana vinho escuro; Fornalha vermelho `#d0201a` (era `#7a2a2a`).

## 64. Visual novo em teste — olhos, bocas, cabelos e barbas das referências (v3.6.0, só GM)
- **Código do visual**: além do antigo `n` (9 dígitos), existe o longo `x` + olho(2) + sobrancelha(2) + boca(2) + cabelo(2) + cor(1) + pele(1) + barba(2) (`lkX`, `lkStr` escolhe o formato). Itens novos começam em `LKX` = olho/sobrancelha 9, boca 6, cabelo 24, barba 8. `LOOK.x` = quantidades/nomes (35 olhos e 23 bocas masculinos, 20 olhos e 8 bocas femininos, 16 cabelos, 13 barbas).
  - **Só GM**: `auth.ts` recusa visual com item novo (`lkNew`) fora da conta GM (criação e edição); `lkCanEdit` deixa o GM editar quando quiser. Na tela de personagem os itens novos aparecem como botões 🧪 só quando a conta tem personagem GM (`lkGM`).
- **Olhos/sobrancelhas/bocas**: `rosto3_m.png` / `rosto3_f.png` (mesmo formato do rosto2: linha 0 olhos, 1 sobrancelha, 2 boca). Recortados das 3 fichas (fundo branco tirado; branco do olho opaco por flood fill; sobrancelha separada e pintada na cor do cabelo; sombra lilás trocada por marrom suave); cada olho encaixado no lugar do olho antigo pela abertura do olho. Masculino = fichas 2 e 1; feminino = ficha 3. `faceTex` mistura os dois arquivos.
  - Scripts: `scratchpad/face3/cut.py` + `build.py`.
- **Cabelos** (`cabelos2_m.glb` / `cabelos2_f.glb`, Hair1..16) e **barbas** (`barbas2_m.glb`, Beard1..13): metaballs com mechas finas e pontas, sulcos de fio na superfície (`mhair2.py`, `hairpack2.py`, `beardpack2.py`); feitos na cabeça do corpo de referência e levados para a cabeça do jogo com `fitglb.py` (escala .785 no topo da cabeça, conferida contra o cabelo "militar" e a barba 5 antigos). `XF` do cliente: `hm2/hf2/bm2`, versão `XFV 360`.
- **v3.6.1 — liberado para todos (com cortes do dono)**: tirados o olho novo 23 e as sobrancelhas novas 28 e 30 (`LOOK.x.off`; `lkFix` troca por 0), **todos os cabelos novos** (`LOOK.x.hairs = []`, `cabelos2_*.glb` apagados) e as barbas novas 9 a 13 (`barbas2_m.glb` refeito só com Beard1..8). Item tirado que estiver salvo volta para o padrão (`lkX` não invalida o visual). Sem trava de GM no `auth.ts`; os botões novos continuam a numeração (olhos/sobrancelhas 10+, bocas 7+, barbas 8+). `LOOK_VER = 2`: todo mundo pode editar o visual mais uma vez.
- **v3.6.2 — asas: no máximo 2 gemas do mesmo atributo** (igual aos mascotes): o `socket` recusa a 3ª gema de asa com o mesmo atributo (`g.k`, qualquer grau); nas asas que já tinham 3 ou mais iguais, só 2 contam no `gemTotals`. Aviso no Gemólogo.
- **v3.6.3 — clicar no chão nas Terras Mortas**: o plano invisível de clique (`ground`) ia só até z −560; agora tem 1300×1720 centrado em z −290 (cobre de +570 a −1150), então clicar no chão volta a mover o personagem no mapa novo.
- **v3.6.4 — ingressos de calabouço 1/3 do preço**: logo depois de todos os calabouços serem criados, `d.price = round(price/3, centenas)` para os 15 (Cripta 16.700 … Mausoléu 26.666.700). A venda do ingresso ao NPC (10%) acompanha.
- **v3.6.5 — calabouços das Terras Mortas: personagem "voltando para trás"**: o servidor limitava o z dentro de qualquer calabouço a 660 (`clampZ` do WorldRoom), mas os 5 calabouços novos ficam em z 720..1040 → cada passo era puxado de volta. Agora o limite vem das salas (`DGZ1` = maior z das salas + 20). Testado com robô: entra na Catacumbas em z 726 e anda normalmente.
- **v3.6.6 — Terras Mortas e calabouços dela mais leves**: medido no navegador de teste, os monstros eram ~70% dos triângulos na tela (12 zumbis = 168 mil triângulos).
  - Monstros `mn_*.glb` de 14 mil para 5 mil triângulos (esqueleto, pesos, armas e animações iguais; `scratchpad/novo/dec/dec.py`, originais em `dec/orig`). Versão do arquivo `?v=366` para os `mn_`.
  - Criatura animada sem versão leve (todas as `mn_`) fora da área da câmera fica desligada e sem animar (`lodUpdate`: `VR` = meia diagonal da tela + 10 m; antes ficava ligada até 110 m). Monstros de calabouço (sem LOD) fazem o mesmo dentro do `CR.anim` (`CR.VR`).
  - Chuva das Terras Mortas: 1.000 partículas no máximo (era 1.600) e 600/s (era 950).
  - Resultado no teste (Lago Negro): triângulos na tela 235 mil → 138 mil; criaturas animadas 33 → 12. Calabouço Catacumbas: animações tocando 36 → 22.
- **v3.6.7 — Bosque em Chamas / Terras Mortas andável:** cada árvore, pedra e lápide bloqueava uma célula inteira de 2 m do grid (`WORLD.G`), criando paredes invisíveis por toda a floresta. Obstáculos pequenos (≤4 células isoladas, fora de lava/mar) foram liberados: 2.248 células em todo o mapa novo (`scratchpad/um/unblock.py`). Muros, cercas, rios, lago e lava continuam bloqueando. A zona de Caveiras Piromantes em (−302, −730) ficava numa ilha sem acesso (cercada pelo lago) e foi movida para (−246, −712).
- **v3.6.8 — Abas temporárias (mochila e baú):** toda conta ganha +2 abas de 24 espaços na mochila (48 → 96) e no baú (80 → 128, abas ⏳ de 24) por 7 dias. `accounts.xbag` (bigint) = fim do prazo; fica nulo até a primeira entrada (`bagExp` em `bag.ts`, chamado no `/account` e no `onAuth`), então contas novas e quem já jogava ganham a partir da primeira entrada depois da atualização, uma vez só. Ao vencer (`bagApply`/`R.bagFit`, também no `bagSweep` a cada 60 s com o jogador online), os itens das abas extras vão para os espaços livres normais e o que não couber vai para o correio (cartas de até 10 itens). Cliente: `pgs`/`inPg`/`tabsHtml` com abas ⏳ e o tempo restante. `chunks`/`proto` (itemutil) agora mantêm mascotes inteiros e campos extras das pilhas.
- **v3.6.9 — Esconder fantasia:** `c.fzh` (igual a asas `c.wgh` e capacete `c.hh`): a fantasia continua vestida, mas `apOf` não manda `fz|` e todos veem o equipamento (e a capa). Ação `fzhide`; botão "🎭 Esconder fantasia" nas Opções (⚙️) e botão Esconder/Mostrar na janela de fantasias, ao lado de Tirar. Textos em EN no lang_en.js.

## 65. v3.7.0 — Habilidades novas, buffs de grupo e debuffs

- **+2 habilidades de dano por classe** (no estilo das duas últimas de cada classe do Cabal), níveis 30 e 35:
  - Guerreiro: Lâmina do Dragão (onda em linha 11 m) • Cataclismo (3 impactos em área + atordoar 0,8s).
  - Arqueiro: Chuva Celestial (5 rajadas no alvo) • Disparo do Cometa (flecha perfurante 16 m).
  - Mago: Julgamento Trovejante (4 raios + atordoar curto) • Supernova (explosão enorme após 1,2s + lentidão).
  - Assassino: Tempestade de Lâminas (5 giros, COMBO) • Corte Fantasma (corte em linha 9 m, COMBO).
  - Cavaleiro: Queda da Fortaleza (área no alvo, DEFESA) • Onda do Bastião (onda em linha, DEFESA).
  - Tanque: Martelo do Titã (2 impactos + atordoar 1,5s) • Avalanche de Correntes (linha + atordoar 1,2s).
  - Pierrot: Grande Final (4 explosões em volta) • Chuva de Facas (5 chuvas no alvo).
- **Buffs de grupo** (tipo `pbuff`: você + grupo até ~20 m, nunca em duelo; aliados recebem `abuff` com `heal`):
  - Arqueiro: Bênção da Natureza (+1000 vida, Nv 18) e Olho do Falcão (+20% evasão, +5% crítico, +20% ataque por 20s, Nv 22).
  - Mago: Poder Arcano (+20% ataque e +1000 vida máxima por 60s, Nv 20; chave `hpf`, somada em `D()` no cliente).
  - Cavaleiro: Muralha Sagrada (-25% dano recebido por 30s, Nv 18). A Égide do Guardião (Nv 30) já dava escudo de 3000 ao grupo.
  - Chaves próprias (`pdmg`, `pcrit`, `pev`, `pshd`) somam com os buffs da classe (`BUFF_ALIAS` no servidor e no cliente).
- **Debuffs do Assassino** (tipo `debuff`, alvo até ~10 m): Correntes Sombrias (prende 10s; jogador via `pcc` com `rootCap`; chefes 35%) e Maldição Sombria (-1000 MP no jogador via `pdeb`, -30% defesa por 5s: `ddown` no jogador, `ddUntil/ddV` no monstro).
- Tipos novos no servidor e no cliente: `wave`, `nuke`, `pbuff`, `debuff` (+ `castMs`, bots, AOE_T). Efeitos: faixas novas no `SXPACK` (só spritesheets já existentes da biblioteca `sx_*`).
- Até 16 habilidades por classe (`SK_MAX`): recargas, barra (`cleanBar`), `skup`, `sk`. GM: `migrate` põe todas no rank 20 e coloca as novas nos espaços livres da barra.
- **v3.7.1 — Forja, lojas por região e atributos dos roxos:**
  - Ferreiro Âncora (Praia) e Ferreiro Cinzas (Terras Mortas) abriam a forja vazia (nenhuma receita tinha `at` deles). Agora: 8 receitas cada (poções + peças Épicas Nv 175–196 e 210–290).
  - Materiais novos: Escama de Coral e Pérola Negra (monstros da Praia), Cinza Espectral e Osso Maldito (Terras Mortas); chefes sempre deixam.
  - Mercadores de Vulcânia, Praia e Terras Mortas usavam a loja de Nevasca (capas Nv 90, caixas "Nv 75+"). Lojas novas `SHOPS.lava` (capas Nv 120, caixas 100+), `SHOPS.mare` (175, 170+) e `SHOPS.um` (220, 200+) — `regShop`.
  - Atributos já vindos no item (Astral): `rollAstralAttr(slot, cls, minRar)` — a raridade sorteada no drop/caixa garante o mínimo (`AX_MIN`): Raro ≥2 atributos a ≥45% do teto; Épico 3 atributos a ≥70%. Antes o Épico tinha média de 1,5 atributo a ~32% do teto (pior que o Incomum); agora 3,0 a ~82%.
  - Preço da forja aparece formatado (`fmt`).
- **v3.7.2 — Atributos do item com mínimo 1:** `axSteps`/`axValAt` — quando a gema vale 1 ou mais, o atributo que já vem no item vai de 1 até o valor da gema (inteiras: 1, 2, …, v; as outras: 10 passos de 1 até v). Gemas com valor menor que 1 (Ataque, Defesa, Dano Adicional, Evasão, Absorções, Regeneração, Redução/Ignorar Redução de Danos, Limites de Absorção) continuam de v/10 até v. Itens antigos: `cleanItem` sobe para 1 o que estava abaixo (mochila e equipados uma vez via `c.ax1`; baú sempre).
- **v3.8.0 — Caça aos Baús** (`hunt.ts`; regras `HUNT`, `huntItem`, `huntRoll` em rules.js):
  - A cada 2 horas (horas pares de Brasília; e logo ao subir o servidor) 6 baús no mapa antigo e 6 nas Terras Mortas, em pontos aleatórios do maior pedaço andável de cada mapa, fora das cidades, a 60 m ou mais um do outro. A leva anterior some.
  - Os baús são monstros (`MT.hunt_ok` dourado / `MT.hunt_bad` roxo, mesmo nome "Baú Misterioso", 1 golpe abre). Ids a partir de `HUNT.id0` (2.000.000); `MonsterSim.addHunt`; o cliente cria/remove em `huntMons` e desenha coluna de luz + aro (`huntDeco`). Modelo `chest` agora tingível (`tintAll`).
  - Tesouro (60%): 5 mi (45), 10 mi (30), 20 mi (15) ou peça Sombria da classe no nível do personagem, melhores atributos e 3 gemas (10) — vinculada, vence em 7 dias (`it.bx`; `cleanItem`/`purgeExp` agora usam a validade de cada item). Mochila cheia → correio.
  - Maldição (40%): 80% da vida atual + 1 min sem poção de vida • 250/s por 20s sem poção de vida • 30s sem montaria, sem B e lento. Servidor bloqueia poção (`sess.noHpUntil`) e retorno (`noRecallUntil`); cliente aplica dano, lentidão e montaria. Nenhuma maldição mata (vida mínima 1).
  - Aviso com as fotos dos dois baús (`huntIntroShow`, imagens embutidas `HUNT_IMG`) logo depois do aviso do Noel (ou sozinho quando o evento do Noel acabar).
- **v3.8.1 — Caça aos Baús, ajustes:** todos os baús são iguais (`MT.hunt_box`, dourado; tesouro ou maldição sorteado e guardado só no servidor em `sim.bad`, então nem o tráfego entrega). Lugares: fora das cidades (+20 m) e das estradas (`hunt_roads.json`: estradas marcadas no terreno de world_1/world_2 + 6 m de folga), espalhados em 3×2 setores por mapa com 90 m+ entre eles. Aviso com uma foto só ("todos os baús são iguais").
- **v3.8.2 — Ponte do site para o servidor (redes que bloqueiam duckdns.org):** `functions/srv/[[path]].js` (Cloudflare Pages Functions) repassa `https://<site>/srv/*` para `GAME_SERVER` (HTTP e websocket), mandando o IP real em `X-Valdoria-IP`. O cliente testa `SRV/health` ao abrir; se o servidor direto não responder em 5s, passa a usar `location.origin + '/srv'` (`SRV_READY`, aguardado em `api()`). O servidor só aceita `X-Valdoria-IP` quando a conexão vem das faixas de IP do Cloudflare (`clientIp`/`isCF` em auth.ts, usado no limite de tentativas). "Failed to fetch" virou mensagem em português.
- **v3.8.3 — Bots no leilão e troca de gema em mascote/asas:**
  - Bots (`sellMats` em bots.ts, a cada passeio na cidade) anunciam no leilão o Minério de Ferro e a Essência Arcana que sobram (guardam 30 e 20 para aprimorar a arma; anunciam quando sobram 10+). Contas `#bot_` podem anunciar de qualquer lugar; preço automático (`botPrice` em auction.ts): média das últimas vendas (3+) ou 60 (ferro) / 200 (essência), ±5%.
  - Troca de gema no mascote (e nas asas) não funcionava: o cliente procurava o item só no equipamento/mochila (`gins`), não pedia confirmação e o servidor recusava. Agora acha `pet:i` e `wg:0`; a troca pede confirmação e avisa "a gema atual deste engaste será perdida" (o servidor já destruía a antiga).
- **v3.8.4 — Item Perfeito:** item com pelo menos 1 atributo (dos que já vêm no item, Astral) no valor máximo da gema = "🌟 ITEM PERFEITO" na descrição (`R.axPerfect`); os atributos no máximo aparecem em letras de arco-íris animadas (classe `.axpf`), os outros continuam azuis. Cerca de 12% dos itens com atributos.
- **v3.8.5 — Baú da guilda, rolagem e janelas no celular:**
  - Botão "🧹 Organizar" no baú da guilda (op `sort` em guild.ts, líder e oficiais; usa `R.organizeList`, fica no registro).
  - Rolagem que voltava sozinha para o topo: a janela da guilda é redesenhada a cada atualização (e o diálogo do NPC por dentro). `scrollSnap`/`scrollBack` guardam e devolvem a rolagem de tudo que rola dentro da janela (`guRender`, `renderDialog`).
  - Celular: o arrasto de janelas que já existia não funcionava porque o CSS do celular centraliza as janelas com `!important`; agora o arrasto usa `setProperty(..., 'important')` (`SP`). Cabeçalho das janelas fica preso no topo ao rolar (o ✕ nunca some), com alça ⠿ e ✕ maior.
- **v3.8.6 — Sem limite de atributos:** `GCAP`/`GCAPL` vazios — a soma de cada atributo (gemas, atributos do item, mascote, asas) não tem mais teto (antes: Amp. 200, Taxa Crítica 40, Dano Crítico 120, Evasão 12, HP 20×nível etc.). Perfuração: teto 60% → 100%. Mantidas só as travas de combate: Taxa Crítica final 95%, Taxa de Defesa (bloqueio) 50%, Resist. ao Dano Crítico 90%.
- **v3.9.0 — Ranking:** ícone 🏆 no menu da direita (atalho R), janela `win-rank` com 3 abas: ⭐ Nível, ⚔️ Poder de Ataque (`R.stats(c).dmg`) e 🛡️ Guildas (nível pela exp, membros, líder). Servidor: `rank.ts` (`rankOf(tab)`, top 50, cache de 2 min; inclui os bots `#bot_`, exclui personagens GM) + mensagem `rank` no WorldRoom. Clicar num nome (nível/poder) mostra o retrato do personagem: `rkPic` monta o boneco em (3000,0,3000) com o visual (`apOf`) e `rkShot` desenha só as peças dele num RenderTargetTexture próprio, depois de um quadro (não roda a lógica do jogo de novo); fotos em cache (40).
- **v3.9.1 — Coleta do personagem configurável:** `c.acf` (mesmo formato do `c.pcf` dos mascotes: equipamentos por raridade comum/incomum/raro/épico+, materiais, gemas, poções, ingressos, mascotes; ouro sempre). Ação `acfg` (rules, `cleanPcf`; migrate limpa). A coleta automática ao passar por cima (loop do jogador) só pega o que `petWants(S.acf, item)` aceitar; tipos fora da lista sempre. Coletar manual (tecla/clique) pega tudo. UI: Opções ⚙️ (`#oAcf`, `acfRender`) e janela dos Mascotes (`cfChips`).
- **v3.9.2 — Bots compram gemas, mascote e montaria:** no passeio pela cidade (`planTown`) um orçamento só (`budget` = ouro − `reserve()` = 200 mil + 25 mil × nível) para `planPet` (Lina, em Aurora: melhor mascote cujo preço×2 cabe; equipa com `peteq`), `planMount` (troca ouro por 💎 com `gold2dia`, `buymt` da melhor montaria que cabe, `mteq`) e `planGems` (para cada equipamento e mascote, simula cada gema da loja em cada engaste com `power()` e escolhe a que mais aumenta a força; vazio: qualquer ganho, ocupado: troca se ganhar 3%+ e custar ≤10% do orçamento; mascote: máx. 2 do mesmo atributo; até 4 por visita; com ouro ≥ 10× o extensor, amplia arma/armadura). Montaria: `ride()` monta para andar >20 m fora de luta, desce ao lutar e em PvP; `spd()` = 6,4 × (1 + `mtSpd`).
- **v3.9.3 — Núcleo de Energia (escolta) mais resistente:** novo campo `hp` na etapa `escort` (vida, 100 = a antiga; `ss.hp` continua em %); Fábrica de Ferrugem e Núcleo da Forja-Mãe: `hp: 250` (2,5×) e dano por monstro `loss` 2,2→1,2 e 2,4→1,3 (por segundo, antes de dividir pela vida). Resultado: ~0,5%/s por monstro (antes 2,2–2,4%/s), ~4,6× mais resistente.
- **v3.9.4 — Aviso de chefe de mundo arrastável:** `#wbHud` agora recebe o ponteiro (antes `pointer-events:none`), arrasta com pointer events (`setProperty(...,'important')`, preso dentro da tela), posição salva em `localStorage.wbpos` e reaplicada quando o aviso reaparece; duplo clique volta ao topo central. A missão das asas (`wbq`) já usava só chefes de mapa (16; sem calabouço/chefe de mundo/Terras Mortas) — nada mudou.
- **v3.9.5 — Ataque automático na Cidade das Máquinas:** `autoArm`/`autoTick` só desligam em PvP de arena/duelo (`PKS.mode!=='war'`); na guerra continua mirando só monstros (`nearestMonster`, `isFoe` fora).
- **v3.9.6 — Asas na janela do personagem e desenhos:** gemas de asa (`WGEMS`) ganham o desenho da gema-base (`GLY`/`GCOL` via `g.b`, igual às de mascote); asas usam `wingSvg(cor da raridade)` em vez do emoji 🪽 (não aparece em muitos PCs); janela C (`renderChar`): 6º espaço da 1ª linha = Asas (`data-wgq`, dica do item ao passar o mouse).
- **v3.9.7 — Barra de rolagem nas Opções ⚙️:** `#audioPanel` com `max-height: 100dvh − 20px` e `overflow-y:auto` (barra fina); título com ✕ fica fixo no topo (`position:sticky`).
- **v3.9.8 — Gemas de asa ganham as de armadura:** `WGEMS` agora nasce das gemas de ARMA e das de ARMADURA (metade do valor, `x_` + sufixo da gema-base), pulando atributos já vindos da arma (Amp. Espada/Mágica, Taxa Crítica, Crít. Máxima) — 14 → 32 gemas de asa (18 novas: HP, MP, Defesa, Taxa de Defesa, Evasão, Absorções, Regeneração, Ignorar Perfuração/Acerto, Redução de Danos, Resistências etc.). Loja (aba 🪽 Gemas de Asa) e desenhos saem sozinhos (`g.b`). Regra de no máximo 2 do mesmo atributo por asa continua.
- **v3.9.9 — Ícones de debuff:** tabela `R.DEBUFFS` (bits: 1 atordoado, 2 imobilizado, 4 lançado, 8 lento, 16 Maldição/defesa↓, 32 marcado, 64 dano contínuo, 128 provocado). Monstros: campo `db` calculado no tick (`stunUntil`, `rootUntil`, `liftUntil`, `slowUntil`, `ddUntil`, `markUntil`, `dotUntil` — novo, marcado em `dot()` —, `tauntUntil`), enviado no fim dos arrays `f`/`u` da mensagem `mo`. Jogadores: `Player.db` (schema) a partir de `s.dbu` (`debuffOn(s,bit,ms)` em `pvp.cc`, Maldição Sombria e `pvp.dot`; `debuffTick` a cada 250 ms; zera ao morrer). Cliente: `dbPlate` põe ícones minúsculos em cima da placa de monstros, outros jogadores e você; `#targetDb` mostra ícones maiores embaixo do HP do alvo com dica (`#dbTip`, passar o mouse / tocar); na barra lateral de buffs os debuffs (`cc*`, `ddown`, novo `ccdot` via mensagem `pdot`) ficam vermelhos (`.bf.deb`).
- **v4.0.0 — Bots em guildas e calabouços, leilão de itens, ouro no baú da conta:** (1) `guild.ts` `botGuild`: 5 guildas dos bots (Corvos de Ferro [CRV], Ordem Rosa Negra [ORN], Lobos do Trovão [LDT], Forja dos Titãs [TITA], Véu Estelar [VEU]) — todo bot sem guilda entra na que tiver menos gente (a guilda nasce na 1ª vez, o 1º bot vira líder; só casa nome+sigla, nunca guilda de jogador). (2) Calabouços: `planDungeon` (a cada 40–80 min, 60% de chance: o melhor calabouço entre minLevel e minLevel+70; compra o ingresso no Guardião da região de venda e vai ao portal), `dgTick` (alvo = monstro mais perto PELO CAMINHO na grade `dgGrid`, `goDg` segue o mapa de distâncias; sem alvo explora a sala da etapa atual; sai com `dgexit {btn:1}` ao terminar ou em 25 min), `foeOk` aceita tudo da instância (chefes também). Servidor `botAssist`: instância só de bots — etapa sem luta (enigmas) passa em 30 s; qualquer etapa empacada passa em 4 min. (3) Leilão: `ahWorthy` (perfeito sempre; azul/roxo com atributo que não melhora o bot; nunca branco/verde), `sellGear` (até 3 por passeio na cidade), `bestUpgrade` não equipa perfeito; `botPrice` (auction.ts) para equipamento: perfeito com Taxa/Dano Crítico/Amp./Crít. Máx. = roxo 2,5–5 bi, azul 1,2–2,5 bi, abaixo 700 mi–1,2 bi (pelo nível do item); perfeito sem esses 150–700 mi; demais pelo histórico ou preço de loja ×30/×60. `MAX_PRICE` 2 bi → 5 bi. (4) Ouro no Baú do Aventureiro: coluna `accounts.sgold`, mensagem `sgold` (`get`/`dep`/`wd`, atômico no banco, perto do baú, GM bloqueado); UI na aba do baú (Guardar/Retirar/Tudo).
- **v4.1.0 — Nomes dos bots:** `NAMES` ganhou 78 personagens famosos de anime (Goku, Naruto, Luffy, Mikasa, Tanjiro, Frieren...) — 134 nomes para no máximo 70 bots, sem sufixo. Nunca mais 'II', 'III', 'Jr', 'do Norte/do Sul': `freeName`/criação só usam nomes exatos da lista; bot carregado cujo nome não é EXATAMENTE um da lista (ex.: 'Gandalf III') é renomeado na hora (mantém nível e itens). Calabouço: o bot sai depois de morrer 3 vezes (volta em 90–150 min) e só entra com 8+ níveis acima do mínimo; removido o aviso antigo que fazia o bot sair na hora do calabouço.
- **v4.1.1 — Bots equipam mascote/montaria que caírem e ampliam engastes:** `petMountEquip` (a cada sincronização): mascote da mochila vai para lugar vazio ou troca o pior equipado se for de raridade maior; montaria da mochila é equipada se for de raridade maior que a atual (ou se não tiver). `planGems`: Extensor de Slot com ouro ≥ 5× o preço (antes 10×), um por visita — arma/armadura primeiro, depois mascotes (até 10 engastes) e os demais itens (até 3); as gemas entram nas visitas seguintes (equipamento e mascote; montaria não tem engaste).
- **v4.1.2 — Barra da direita recolhível (PC):** botão `#menuTab` (◀/▶) na borda direita; `body.menuHid` esconde o `#menu` (desliza para fora). Começa recolhida; aberta, recolhe sozinha após 1 min sem mexer o mouse (`MENUT.last`); o tutorial abre a barra quando aponta para um botão dela. Celular continua com o menu próprio.
- **v4.1.3 — Chat da guilda no seletor:** o botão de destino do chat (Geral / ✉ sussurros) ganha '🏰 Guild' em verde para quem está em guilda (`CHAT.to='#g'`, `inGuild()`); mensagem vai como `/g texto` (servidor já mandava `kind:'gd'`, verde); o destino Guild fica salvo ao reabrir o chat; campo de texto também fica verde.
- **v4.1.4 — Chat do grupo no seletor:** destino '👥 Grupo' em amarelo (`CHAT.to='#p'`, `inParty()`), só aparece em grupo; envia `/p texto`; mensagens `[Grupo]` agora em amarelo (#ffd84a, antes azul-claro). O rótulo do destino se atualiza ao entrar/sair de grupo ou guilda.
- **v4.2.0 — Novos jogadores:** (1) prévia de link (OG/Twitter: `site/og.jpg`, título e descrição; `__SITE__` trocado no `pages-build.sh` por `SITE_URL`/`CF_PAGES_URL`; `robots.txt`; VPS serve `/site/:f`). (2) **Jogar grátis** sem cadastro: conta convidado `convidado_xxxxxx` (`POST /api/guest`, máx. 3 por IP/dia), botão '💾 Salvar minha conta' → `POST /api/claim` (usuário+senha, personagens intactos); lembrete a cada 10 níveis; token renovado a cada `/api/account` (30 dias deslizantes); limpeza diária de convidados sem login há 60 dias e sem personagem acima do Nv 20. (3) **Indique um amigo** (`referral.ts`): link `?ref=v<id36>` em Opções; quando o indicado chega ao Nv 30, os dois recebem pelo correio uma montaria incomum aleatória por 7 dias (`bd`,`bx`); recusa mesmo IP (reg/last), 2ª indicação na mesma rede, bots; máx. 30 prêmios por padrinho. Montarias temporárias: `cleanItem` mantém validade, `purgeExp` também limpa `mtq`. (4) **Página inicial** com SEO: o login virou hero + guia com 11 abas (classes, calabouços, guerra, guildas, montarias, mascotes, pergaminhos, vendedora de gemas, extensor, drops, mapas) com imagens em `site/*.webp` (carregamento preguiçoso). Colunas novas em `accounts`: guest, reg_ip, last_ip, last_seen, ref_by, ref_done.
- **v4.3.0 — Calendário de login (7 dias, por conta):** `calendar.ts`; colunas `accounts.cal_day`/`cal_last` (data de Brasília). Prêmios (fator de ouro = 1 + nível/50 do personagem que recebe): D1 💰100k×f · D2 20 hp2 + 20 mp2 · D3 💰300k×f · D4 💎5 · D5 10 ferro + 10 essência · D6 💰1M×f · D7 💎20 + 1 ingresso do calabouço mais alto liberado pelo nível. Faltou um dia → Dia 1; depois do 7 recomeça. Ouro/itens pelo Correio; diamantes direto no personagem. Recebimento atômico (`update … where cal_last<>hoje`). Cliente: janela `#calBox` abre sozinha ao entrar (depois das telas de evento) se houver prêmio; botão em Opções. Mensagens `cal` (estado) e `cal {op:'get'}` (receber).
- **v4.3.1 — Sem "Beta":** rodapé da página inicial agora é só "Valdoria Online".
- **v4.3.2 — Foto da aba Guildas:** `site/guilda.webp` refeita com a "Guilda Valdoria [VAL]" (Líder, Oficial e membros).
- **v4.4.0 — Animações variadas e 6 danças:** 16 clipes novos do pacote Quaternius UAL 1/2 (CC0) colados nos 14 GLBs de classe (masculino e feminino) sem mexer em malhas/texturas (`anim2/bake_more.py` gera no esqueleto importado; `splice.js` copia só as animações, sem canais de escala e sem posição fora do quadril; +~190 KB por arquivo; GLBV 219): Roll, Focus, SpellBig, Taunt, Throw2, Crouch, Combo, Heavy, Uppercut, ShieldUp (+SwA/SwB/DashA onde faltavam) e as danças Dance2 (Requebrado), DZombie, DNinja, DCheer (Pulinhos), DFold (Pose de chefe). Cliente: `SKC[classe][índice da habilidade]` escolhe o clipe de cada habilidade (`SKD` = duração); `swSk/swSkA` marcam a habilidade usada (você e os outros jogadores). Arqueiro deixou de usar só 'Shoot' e o Mago só 'Spell'. Botão 💃 abre a lista de danças (`danceMenu`); os outros veem pela mensagem '🧟 *dançando: Zumbi*' etc.
- **v4.4.1 — Dança na barra:** danças agora são 4 (Clássica, Zumbi, Pulinhos, Pose de chefe; Requebrado e Ninja retirados da lista — os clipes ficam no GLB sem uso). Arrastar do menu 💃 (ou da seção 'Danças' na janela de Habilidades) para qualquer casa das barras; a casa guarda `100 + nº da dança` (`DANCE_BASE`/`DANCE_N` no rules.js, aceito pelo `cleanBar`); tecla/clique dança. Também dá para arrastar habilidades direto para a barra de baixo. Corrigido: arrastar habilidades 9 a 12 na janela (antes só aceitava as 8 primeiras).
- **v4.4.2 — Dança sem texto:** dançar não escreve mais '💃 *dançando*' no chat nem o balão sobre a cabeça. Mensagem nova `emo {k}` → servidor repassa `emo {from,k}` aos outros (só as 4 danças, com limite de envio). Sim/Não continuam pelo chat.
- **v4.4.3 — Moita da arena esconde tudo:** quem está escondido na moita da Arena PK agora some com os mascotes e a montaria para os outros jogadores (antes só o personagem sumia). Para você mesmo, mascotes e montaria ficam meio transparentes como o personagem. `MNT.get` devolve a montaria do estoque com visibilidade normal.
- **v4.4.4 — Item no máximo Nv 300:** `genItem` limita o nível do item a `MAX_LEVEL` (300). As caixas somavam até +2 ao nível do personagem e, no 299/300, davam itens 301/302. Itens já existentes acima de 300 são corrigidos pelo `cleanItem` ao carregar.
- **v4.5.0 — Ver equipamento de outro jogador:** no menu ao clicar num jogador (e no menu do grupo) há '👁️ Ver equipamento' → mensagem `insp {name}`; o servidor responde com classe, nível, guilda, itens equipados, asas e os principais atributos (`this.stats`). Janela `#win-insp` igual à grade da janela C, com detalhes do item ao passar o mouse (`data-iq`). Na janela C: caixa '🔒 Esconder meu equipamento' (`ACT eqhide` → `c.eqh`); escondido (ou GM) → aviso '🔒 Fulano escondeu o equipamento'.
- **v4.6.0 — 50 cabelos novos EM TESTE (só GM):** números 24 a 73 (`LOOK.x.hairs`, `hairGM: true`). Cada um em arquivo próprio `cab3_m_N.glb` / `cab3_f_N.glb` (masculino/feminino; chave `h3` no `XF`, `XFV 460`), material dos dois lados (`hairMat2`). Feitos a partir da pasta de cabelos do dono: 16 já encaixados nos .blend dele (24–39), 9 cabelos de anime sem a cabeça (40–48), Mikey (49), 7 femininos (50–56), anime volumoso (57), juba (58), 2 de mechas com cabeça-esfera (59–60), oriental (61) e 12 de mechas separados das 12 cabeças do mesmo arquivo (62–73). Ficaram de fora: rabo longo feminino 1 e o espetado prateado (não encaixaram bem) e o corpo com cabelo fundido. Scripts em `ferramentas/cabelos/`. Só personagem GM: a tela de visual mostra os botões 🧪 (tracejados) só com GM na conta; `auth.ts` recusa cabelo em teste na criação e na edição de quem não é GM; ao entrar, quem não é GM e tiver um deles volta para o cabelo 1 (`lkNoGM`).
- **v4.6.1 — Ajustes nos cabelos em teste (avaliação do dono):** 67–73 sem os pedaços soltos no rosto (`fclean`); 50, 52–56, 64 e 65 com a frente/nuca para fora da cabeça (folga maior e o meio de cada face também é empurrado para fora — antes só os vértices); 62 (moicano) ganhou a 'touca' na cor do cabelo por todo o couro cabeludo; 57 e 60 com touca embaixo dos buracos (`scalp`); 54 sem as placas grandes que sobravam. 58 e 61 tirados (`LOOK.x.off.h`, arquivos apagados). `XFV 461`.
- **v4.6.2 — Cabelos novos liberados para todos:** 68, 70 e 73 sem os pontinhos na testa e 68 sem a placa na nuca (`face_clean` tira pedaços ≤6 vértices na testa/embaixo; opção `nape`). Tirados os novos 50–57, 60, 62, 64 e 67 (`LOOK.x.off.h`, arquivos apagados; quem usava vai para o cabelo 2 ao entrar) e os antigos 1, 3, 6, 8 e 16 da escolha (`hairsOff`; quem já usa continua). `hairGM: false` (36 cabelos novos para todos, sem o 🧪), `LOOK_VER 3` = todos editam o visual mais 1 vez. `XFV 462`.
- **v4.6.3 — Missões das Terras Mortas revisadas:** as 6 missões com prêmio de raridade 4 (não existe; máx. 3 = Épico) davam erro na entrega (um7, ua2, ua3, ua4, ud4, ud5) → viraram Épico e `genItem` limita a raridade. As 5 missões de calabouço (ud1–ud5) apontavam para chefes que não existiam (`u1_nboss`…; o certo é `u1_boss`…) → nunca contavam e mostravam "undefined". Missões de cada NPC das Terras Mortas agora na ordem de nível (as de calabouço ficavam no fim da fila); `qOpen` deixa liberada a missão já aceita. Teste: todas as missões do jogo aceitas, completadas e entregues sem erro.
- **v4.7.0 — Dificuldade dos calabouços + maré ×5:** ao clicar no portão abre a escolha do nível 1–10 (`#dgDiff`; voltando para a mesma instância não pergunta). Custo = ingresso + (nível−1) × 5 mi 💰 (`R.DG_DIFF`, `dgDiffGold`); em grupo vale o nível do líder e quem entra depois paga o extra. Monstros com defesa e dano × nível (`Dungeons.hard`, também o perigo do ambiente via `refAtk`). Drops de equipamento (monstros e baús): chance `dgDiffChance` = 80% × (nível−1)/9 de virar Raro/Épico (metade cada) e a mesma chance de peça com atributos vir perfeita (`dgDiffBoost`). HUD mostra '⚔️ Nv N'. Maré (calabouços com plataformas e chefe com maré): dano ×5 em quem fica fora. Assassino: multiplicadores editados pelo dono (Corte Rápido 4.0, Chuva de Adagas 6.05, Estrela Sombria 8.3) mantidos.
- **v4.7.1 — XP pela dificuldade do calabouço:** XP dos monstros (golpe e golpe final) × `dgDiffXp` = 1 + 0,5 × (nível−1): Nv 2 ×1,5 … Nv 10 ×5,5. A janela de escolha mostra o multiplicador.
- **v4.8.0 — Arquipélago Celeste (Nv 300–400) e conjunto do Vento:** `MAX_LEVEL` 400. Mapa novo ao sul das Terras Mortas (x −320..320, z −1110..−1650; grade até z −1700, `NZ` 1025, marca 64 = região 2100): 12 ilhas + Porto dos Ventos (cidade segura `c`) sobre um mar de nuvens, 17 pontes de madeira e corda. Portal em Nevasca (`portal_ce`, 268,140, Nv 300+). 22 monstros + 3 chefes (Rainha das Harpias 332, Titã da Tempestade 366, Dragão Celeste 398), modelos antigos repintados (`ck` → `CR.defs.ce_*`, textura em cinza × cor; sentinelas, cavaleiros, paladinos, valquírias e corcéis com asas `wg_a1c` presas no osso do peito — `CR.wingOn`). 9 NPCs de missão, 36 missões (`ca*`…`ch*`, `cm*`, `cdg*`), loja `SHOPS.ce`, Ferreiro Zéfiro (9 receitas), materiais Pena Celeste/Cristal do Vento. 5 calabouços (`CEDG`): Torre dos Ventos 300, Ninho da Tempestade 320, Fortaleza Celeste 340, Mar de Nuvens 360, Palácio do Trono Celeste 380 (temas `sky/storm/marble/cloudsea/palace`). Conjunto do **Vento** (`OG.wd`, `am` 1,25 = +25% nos atributos base; Astral +12%): todo equipamento do mapa e dos calabouços; visual = peças do Astral pintadas de branco, turquesa, dourado e esmeralda (`DARK` com `dc 'w'`) e asinhas nas costas com a armadura (`WINDW`, só sem asas equipadas). GM: `gmWindGift` (once_flag `gm_vento_v480`). Renascer/retorno nos mapas separados vai para a cidade do próprio mapa (`R.townFor`). Ferramentas em `ferramentas/celeste/`.
- **v4.8.1 — Clique para andar no Arquipélago Celeste:** o plano invisível de clique (`ground`) ia só até z −1150; agora cobre z +720..−1840.
- **v4.8.2 — Pulo e voo:** Espaço = pula (antes: atacar o monstro mais perto — o alvo continua no Z). Dois toques rápidos (350 ms, pela hora do evento) segurando o segundo = **voa** (`flyKey`): só com asas equipadas, a pé, fora de calabouço e no Arquipélago Celeste (`R.FLY`: 2,2 m de altura, +50% de velocidade, vai reto por cima do vazio; sem asas o 2º toque é só outro pulo). Servidor: mensagem `fly` (confere asas/região/montaria), `p.fy` no estado (os outros veem no alto, asas batendo forte), no `move` voando ignora a grade dentro da região 2100. Soltou o espaço em cima do vazio (ou parou de voar lá) = cai (`fall`), morre com a perda normal de XP e renasce na ilha mais perto (`R.nearWalk`, ponto com 3 m de chão em volta — fora das pontes). Testado no modo offline: pulo, voo sobre o vazio, queda e renascer na ilha.
- **v4.8.3 — Voo em todos os mapas:** voa em qualquer mapa (fora de calabouço e da Arena), a 3,4 m de altura (`R.FLY.h`), pernas paradas e corpo inclinado para a frente (`animEnt` com `o.fly`). Grade: marca **128 = estrutura alta** (casas e prédios, muralhas e torres das cidades, mausoléu, morros > 1,6 m; casas/moinhos do Arquipélago) — `ferramentas/voo/tall.py` (rodar depois do `apply_grid.py`). `R.flyAt`/`R.flyOk`: voando passa por cima de rio, lago, mar, lava, cerca e vazio, mas não de estrutura alta, e sobre o que não é andável não troca de região (não dá para pular divisas/portões de mapa). Soltou o espaço fora do Arquipélago em cima de água/lava/cerca = pousa no chão mais perto (`R.nearWalk(x,z,1)`); no vazio do Arquipélago continua caindo e morrendo.
- **v4.8.4 — Sombra no chão ao voar/pular:** `shGround` (no `animEnt`) desconta a altura e a inclinação do corpo da sombra (`root._shd`, guardada pelo `shadowDisc`), que fica deitada no chão embaixo do personagem e um pouco menor quanto mais alto; volta ao normal ao pousar. Vale para você e para os outros jogadores voando.
- **v4.8.5 — Quem voa só leva dano de longe:** `monsters.ts` lê `p.fy`. Monstro de longe (`far` = tem `shot` ou alcance ≥ 4,5: magos, arqueiros, fantasmas, elementais…) continua mirando e acertando quem voa. Corpo a corpo não puxa briga com quem está voando, larga o alvo quando ele levanta voo (volta para o lugar) e o golpe não acerta; rasante de voador, pisão do chefe e círculos no chão (`areaHit`) também não pegam quem voa.
- **v4.8.6 — Voando não ataca:** no ar não sai ataque básico nem habilidade (em monstros ou jogadores): cliente (`flyNoAtk` no `basicAttack` e no `castSkill0`, aviso a cada 1,5 s) e servidor (`atk` e `cast` ignorados com `s.fly`).
- **v4.8.7 — Voo por cima dos muros:** altura do voo 5 m (`R.FLY.h`); os muros das cidades (e os muros das Terras Mortas) saíram da marca 128 da grade (`ferramentas/voo/tall.py`), então quem voa passa por cima. Torres, casas, mausoléu e morros continuam barrando.
- **v4.8.8 — X = ataque básico:** o que o espaço fazia antes (ataca o alvo selecionado ou o inimigo mais perto; voando, avisa que não dá). Ajuda (H) atualizada: X ataca, Espaço pula/voa. Q continua abrindo as Missões.
- **v4.9.0 — Céu:** corrida aérea (Mestra Zéfira em Porto dos Ventos: 24 anéis voando, 6 min, prêmio 1x/dia, ranking semanal aba 🪽 Corrida — `R.SKY`, `raceStep` no `move`); 10 ilhotas soltas (`gen_ce.py` islets) com 🎁 Baú das Nuvens (6 h por jogador, `c.isc`); Mensageiro alado (Carteira Pluma: 3 cartas com prazo, 1x/dia, `c.ms`/`c.msd`); chefe de mundo **Dragão das Nuvens** (`wb_c`, `invis`: só a sombra no chão, circula a ilha i5; quem está no chão bate na sombra, quem voa leva bola de fogo `wbfb` — `worldboss.skyTick`); botão 🪽 pular/voar no celular; ⌨️ teclas configuráveis (`KB`, salva no navegador; tradução do evento na captura). Obs.: `CreateGround` do jogo repete a UV pelo tamanho — a sombra normaliza a UV.
- **v4.9.1 — XP do céu, bots e drops:** Arquipélago Celeste com metade da XP (missões, monstros do mapa e dos 5 calabouços; o Dragão das Nuvens não muda). Bots: viajam por qualquer caminho de portais (`nextHop`), passam a caçar/fazer missões nas Terras Mortas (200+) e no Arquipélago (300+); Cidade das Máquinas só no modo guerra (12%, antes 55%) e Arena PK a cada 25–40 min; não anunciam mais equipamento no leilão — usam itens raros/perfeitos (`keepRare`, avaliados já aprimorados ao nível do atual) e aprimoram todo o equipamento (`upPick`, até 6 tentativas por visita, só com ferro/essência e ouro sobrando; guardam 160 ferros e 90 essências). Drops: só quem derrubou e o grupo dele veem e pegam (`canPick`), máx. 80 itens no chão por jogador.
- **v4.9.2 — escala do cenário e dos monstros:** árvores do mapa (imagens dos atlas props_1/props_2: `PTREE`, `propSc`) 60% maiores no mundo, nas Terras Mortas e no Arquipélago; monstros comuns das Terras Mortas (`um_`) e do Arquipélago Celeste (`ce_`), inclusive nos calabouços de lá, 40% maiores (`mBase` no navegador e o mesmo cálculo de `bs` no `monsters.ts`, para o alcance dos golpes bater). Chefes sem mudança.
- **v4.9.3 — lápides:** lápides do cemitério das Terras Mortas (`tomb1`–`tomb7` do props_2) 60% maiores (`PTOMB` em `propSc`).
- **v4.9.4 — sem asinhas na armadura do Vento:** `WINDW` desligado (`wd=false`); o traje do Vento não mostra mais asas — asas só aparecem quando equipadas (`WGR`). Quem já estava com as asinhas perde na próxima troca de visual.
- **v4.9.5 — Corte d'Água (Cavaleiro Pesado):** habilidade nova nº 12 (Nv 40, recarga 14s, 55 MP, tipo `wave`: linha de 10 m × 3,4 m, ×1,1 + 2,0× DEFESA, `fx` water, clipe `Swing`). Efeito 3D próprio `WSL` (sem imagens): 3 crescentes de água (malha em arco + shader com ruído periódico gerado por código, borda rasgada, núcleo branco e espuma) que cortam ao lado do personagem e avançam; ondas no chão (anéis, cáusticas e espuma) a cada 2,6 m e no fim; gotas com gravidade e névoa no impacto. `s.wslash` faz o `WSL.play` substituir o `SFX2.play` (o próprio e o dos outros jogadores); modo leve no iOS/PERF.low.
- **v4.9.6 — Modo Pixel (teste GM):** ⚙️ Opções → '🟫 Modo Pixel' (linha só aparece para conta GM; `mmo_pix` no navegador: Desligado · Médio 3 px · Grande 5 px). `PIXM`: pós-processamento na câmera ativa — bloco pega a cor do centro (sem suavizar), cores em degraus (12/9) com pontilhado Bayer 4×4 leve, +18% de saturação e contorno de 1 bloco pela profundidade (`enableDepthRenderer`, linear). O jogo continua 3D por baixo (equipamentos, montarias, efeitos). Não muda a resolução do motor.
- **v4.9.7 — bots presos no ~140–150:** do Nv 130 ao 171 a Cidade das Máquinas (−900) é o único mapa com monstros do nível; na v4.9.1 ela ficou só para o modo guerra e os bots caíam em spots de XP quase zero (Vulcão, até 129), trocando de mapa pelos portais. `regOk(-900)`: com nação, no modo guerra ou abaixo do 172. Buraco 150–169 (Máquinas acaba no 150): Pântano (1200) liberado do 150 e `UPL` deixa o bot pegar monstros/missões até 22 níveis acima nessa faixa.
- **v4.9.8 — Modo Masmorra (PC) e bots batendo:** `DKM` (só PC, ⚙️ '🕯️ Luz de masmorra', `mmo_dark`): nos calabouços e nas Terras Mortas o ambiente quase apaga (hemi .09/.14, sol quase zero), tocha quente presa no personagem (`dkTorch`, alcance 22, tremula) com sombra própria (`ShadowGenerator` 1024 cubo, Poisson; projetam: você, monstros e jogadores a até 22 m e paredes/colunas/portões do calabouço; recebem: todo o calabouço, terreno das Terras Mortas e quem projeta), 2ª luz na chama/fogueira mais perto (`dkFire`), visão limitada (elipse escura na tela em volta do personagem, `#darkVig`) e relevo (mapa de normal gerado da textura pintada, Sobel, com brilho especular). Nas Terras Mortas os enfeites em imagem passam a receber luz (normais virados para a câmera). Sem sombra com PERF.low. Bots: `foeOk` aceita monstros até +8 níveis (+22 no 150–169) — antes +4, e o bot ia ao spot da missão e não batia.
- **v4.9.9 — Modo Pixel com mais tamanhos:** Desligado · Sutil (1,5 px, 16 degraus de cor) · Fino (2 px, 14) · Médio (3 px, 12) · Grande (5 px, 9). Sutil/Fino usam bloco fracionário (sem arredondar). Salvo em `mmo_pix2` (o antigo `mmo_pix` é convertido).
- **v4.10.0 — Modo Pixel para todos:** a linha '🟫 Modo Pixel' em ⚙️ Opções aparece para qualquer jogador (antes só GM); vale no PC e no celular, escolha salva no navegador.
- **v4.10.1 — Dia e noite + luminárias:** relógio único `RULES.nightF` (48 min: 30 dia, 3 anoitecer, 12 noite, 3 amanhecer). À noite, nos mapas abertos (fora de calabouço, Terras Mortas e Céu), monstros com `NIGHT_AGGRO` (percebem 60% mais longe, perseguem 40% mais longe, atacam 18% mais rápido — `monsters.ts`). Cliente `NITE`: 129 luminárias (poste de ferro + lanterna, thin instances) ao lado das estradas do mapa antigo (tiradas do `hunt_roads.json` erodido, a cada ~24 m), lanterna brilha e poça de luz no chão à noite. PC com '🕯️ Luz de masmorra': o `DKM` entra aos poucos com tipo 'night' (tocha com sombra, visão limitada mais larga, luminária mais perto = 2ª luz, enfeites recebem luz). Celular/opção desligada: só escurece hemi/sol e os enfeites. Avisos no chat ao anoitecer/amanhecer.
- **v4.10.2 — bots entregam missões e não ficam presos no spot:** o prazo da tarefa (ir ao NPC) passa a contar da chegada no mapa do NPC (`t0`, 2,5 min) — antes contava desde a última tarefa e, depois de caçar, a entrega era descartada no primeiro passo; 4 falhas = missão nunca mais entregue. Tentativas (`qTry`) zeram a cada 10 min; entrega vale em qualquer mapa alcançável pelos portais (`canGo`), não só onde o bot caça; ao subir de nível reavalia missões e spot na hora; tempo mínimo no spot 5–9 min (antes 8–15).
- **v4.10.3 — NPCs à noite:** a imagem dos NPCs (sem luz própria, brilho tirado da luz do mundo em `nimpAnim`) ficava preta à noite e no Modo Masmorra; agora tem brilho mínimo de 72% no escuro.
- **v4.10.4 — luz das luminárias no lugar:** as luminárias só são montadas depois do relevo do mapa (`WLD.H`) — antes podiam nascer com altura 0 e a poça de luz aparecia longe do poste; poça e 2ª luz (PC) ficam exatamente embaixo da lanterna, cada uma na altura do chão.
- **v4.10.5 — otimização (servidor com 70 bots e Modo Masmorra):** perfil de CPU com 70 bots num servidor local: `pushDrops` (v4.9.1) era ~15% da CPU — cada drop novo varria todos os drops × todos os jogadores. Agora há índice por dono/grupo (`wdBy`, `wdIdx`, `delDrop`) e cada drop só atualiza o dono e o grupo (`pushRel`/`pushDropsFor`); limite de 80 por jogador sem varrer tudo. Monstros: grade de jogadores por célula de 64 m (`awake`/`around`) em vez de comparar cada monstro com todos os jogadores. Resultado no teste: CPU ocupada de ~61% para ~43%. Cliente: sombra da tocha 512 (era 1024) e atualizada a cada 2 quadros, só os 10 mais perto projetam sombra, vinheta só muda o estilo quando muda, sombra some se o PC ficar lento (PERF.low).
- **v4.10.6 — Modo Pixel só Sutil e salas de enigma iluminadas:** o Modo Pixel tem só Desligado/Sutil (quem usava outro tamanho vira Sutil). No Modo Masmorra, cada etapa de enigma dos calabouços (memória, espelhos, sinos, placas, runas, cristais, alavancas, geradores, lasers, estátuas) vira uma zona iluminada (`zonesOf`: sala da etapa, ou caixa em volta dos objetos dela + 7 m): braseiros de fogo nos cantos (e no meio dos lados das salas grandes), e com o personagem dentro a luz ambiente sobe (hemi .09→.52, sol .02→.4) e a vinheta some aos poucos; o braseiro mais perto vira a 2ª luz.
- **v4.10.7 — sem sombra realista:** a sombra projetada pela tocha (`ShadowGenerator` do `DKM`) foi desligada à noite, nas Terras Mortas e nos calabouços; ficam a sombra simples de sempre, a tocha, a visão limitada, o relevo e os braseiros.
- **v4.10.8 — 'vinculado a' certo ao inspecionar:** o tooltip de item de evento (🎄/🧰) mostrava sempre o nome de quem olha (`S.name`); na janela de inspecionar outro jogador/bot agora mostra o dono (`INSP.d.name`). Os bots pegam o Pacote de Presente do Noel no NPC de eventos como qualquer jogador (`evclaim`), vinculado a eles mesmos.
- **v4.10.9 — bots sem vai e vem de portal:** o mapa antigo é um continente só (conferido: todas as regiões no mesmo componente andável). `travel(reg, now, x, z)` agora compara ir andando × pelo portal (distância até o portal + da saída até o destino) e anda quando é mais curto (+15%/20 m de folga). Antes, depois de sair do portal, um trecho do caminho que o `regAt` chama de outra região fazia o bot voltar andando ao portal, em loop.
- **v4.10.10 — luz do poste embaixo da lanterna:** a posição da lanterna (poça de luz no chão e 2ª luz do PC) agora sai da mesma matriz do poste (`Vector3.TransformCoordinates` do ponto local da lanterna); a conta antiga com seno/cosseno ficava do lado oposto, atrás do poste.
- **v4.10.11 — ícone único por habilidade:** 19 habilidades trocaram de emoji para nenhuma repetir (nem entre classes): Tiro Explosivo Evasivo 🎇, Investida 🐗, Flecha Trovejante ⛈️, Julgamento Trovejante 🔱, Cataclismo 🏔️, Marca da Morte ☠️, Rajada Reunidora 🎐, Dança das Lâminas 🌬️, Flecha Dilacerante 🏹, Florete Voador 🎭, Apocalipse 🌌, Escudo Arcano 💠, Chuva de Facas 🃏, Correntes Sombrias 🕸️, Gancho de Corrente 🎣, Hell Crasher 💢, Muralha Sagrada ⛪, Postura Defensiva 🏯, Corte d'Água 💧.
- **v4.10.12 — luminárias sempre acesas e sem pontinho:** a tocha e a 2ª luz (`dkTorch`/`dkFire`) sem especular (o reflexo fazia um pontinho de luz atrás do poste); poça de luz no chão maior (13 m) e somando luz (`ALPHA_ADD`) — todas as luminárias iluminam a estrada à noite, não só a mais perto; vinheta da noite bem mais fraca para ver as luminárias ao longe.
- **v4.10.13 — portais e entradas de calabouço iluminam:** poça de luz azulada (14 m) em volta de cada portal de cidade e lilás (12 m) em volta de cada entrada de calabouço (NPCs `dg_*`), somando luz no chão; acende à noite e fica sempre acesa nas Terras Mortas (o Céu não escurece).
- **v4.10.14 — sem ponto claro fora do poste:** à noite a 2ª luz do PC (`dkFire`) não vai mais para a luminária mais perto (no terreno ela fazia um ponto claro deslocado do poste); as luminárias iluminam só pela poça de luz no chão, que fica exatamente embaixo da lanterna. A 2ª luz continua nas chamas dos calabouços, braseiros e fogueiras das Terras Mortas.
- **v4.10.15 — poça de luz acompanha o chão:** testado no jogo rodando local (servidor + navegador): a poça era um quadrado plano na altura do pé do poste e, onde o terreno era mais alto, ficava enterrada — só aparecia um pedaço onde o chão afundava, a uns 8 m do poste. Agora `NITE.drape` monta a poça como malha 12×12 que segue o relevo (`WLD.hAt`/`UMR.hAt` + 9 cm, mínimo do piso das cidades) para luminárias, portais e entradas de calabouço.
- **v4.10.16 — buffs do Cavaleiro na ficha (C):** os buffs funcionavam no combate (`dano`, `getBuff('shield')` no dano recebido, `defdmg`/`defloss`), mas a ficha só mostrava dano/crítico/evasão. Agora: Ataque soma o bônus do Bastião (DEF × 60%), Defesa mostra a queda do Bastião, nova linha 'Dano Recebido' (−% de Postura Defensiva, Muralha Sagrada, Provocar etc., limite 85%) e 'Escudo da Égide' com o valor que ainda absorve; a ficha se atualiza ao ligar/acabar esses buffs.
- **v4.11.0** — **Guerra das Nações** (arena MOBA até 15×15, mapa próprio em x>2600, `nwar.ts` + `R.NW`): a cada 4 h (2/6/10/14/18/22h BRT), aviso por 10 min, nível 100+, 60 s de contagem na base com Mercador de Guerra (poções; bênçãos +200 ataque/+200 defesa por 5 mi, `c.nwb` em `stats`), bots completam aos 20 s (mais fortes primeiro, variando classes, divididos por rota com `laneFor`/`relane`). 3 rotas (topo Nevasca, meio Solara, baixo Vulcânia), 7 bases neutras + Templo Central maior; guardião (chefe do bioma, `nw_<chefe>_<dono>`, ataca só a outra nação) → cristal (só leva dano sem guardião) → conquista de 15 s → renascer guardião / ponto de renascimento (1 mi). Bases iniciais com muros, 3 portas de energia (`R.nwMove`; dano só após 7 min, antes "Esquivou"), 2 guardiões, cristal e 2 portais. Queda: minimapa no centro, renasce em 20 s no ponto escolhido. Pontos (20k dano guardião, 3k dano jogador, abate 2, guardião 5, conquista 2) e ranking no fim; vitória = conquistar o cristal inicial inimigo ou mais bases em 1 h. +20% XP para a nação com mais vitórias no fim de semana (`nw_wins`). Armaduras com a cor da nação; NPCs da Arena viram guias da Guerra (aba com mapa desenhado). GM: `/guerra iniciar|abrir|encerrar`.
- **v4.11.1** — Guerra das Nações: prêmio em ouro pelo Correio para os 5 primeiros do ranking (50/35/20/15/10 mi, `NW.prize`; precisa ter pontos; partida encerrada pelo GM não premia; coluna 💰 na tela final e na aba do NPC). Bênçãos do mercador agora duram 5 min (`c.nwb.a/.d` = até quando, contando da abertura das portas; ícone de buff no cliente; aviso quando acabam).
- **v4.11.2** — Guerra das Nações: guardiões com os modelos .glb dos chefes (CR.KEY dos `nw_*` = do chefe original) e aro da cor da nação; árvores/pedras do mapa com as imagens de `props_1.webp` (mesmo material do mundo, `NWC.sprites`); quinas do topo e de baixo viraram bases (Cidadela do Gelo Eterno / Forte do Magma — 3 por rota); qualquer nação conquista o cristal quebrado (uma conquista por nação ao mesmo tempo, `b.chs`); clicar no cristal quebrado (área grande invisível) anda até ele e conquista; ao acabar todos saem na hora; clique no minimapa abre o mapa grande no centro (clicar nele anda até o ponto); botões fora do minimapa; chão do mapa clicável (`pickAt`); mercador reposicionado e clicável; bênçãos viram itens da mochila (`MATS.nwba/nwbd`, clique para usar, só na guerra, 5 min); texto do NPC sem citar bots.
- **v4.11.3** — Guerra das Nações: avisos do mapa (conquistas, guardiões, portas) só no painel Mensagens do jogo (o quadro lateral tampava os buffs); ícones das duas bênçãos com nomes próprios (a barra de buffs junta por nome, por isso a de defesa sumia).
- **v4.11.4** — Guerra das Nações: quem ataca a porta de energia (ou guardião/cristal) da base inicial faz aparecer "⚠️ Sua base está sendo atacada!" para a nação dona (faixa vermelha + mensagem; no máximo a cada 15 s, `baseAlert`).
- **v4.11.5** — Guerra das Nações: bots que recebem "Sua base está sendo atacada" voltam para a base inicial e lutam com os inimigos lá (até 34 m); sem inimigo por 8 s, voltam ao objetivo (`nwDef`).
- **v4.11.6** — Guerra das Nações: cor da nação em todos os jogadores (aliados e inimigos; o código lia `o.pos`, que não existe — agora `o.root.position`; só refaz quando muda cor/peças). Otimização: peças do mapa entram na árvore de seleção (OCT) como paradas, materiais parados congelados, chamas animadas a cada 2 quadros e, dentro da guerra, malhas do mundo (NPCs/portais longe) saem dos candidatos do quadro — no teste: candidatos 883→439, avaliação 9,9→4,3 ms, quadro 23→16 ms.
- **v4.11.7** — Painel do GM: campo para escolher a quantidade de bots no servidor (0 a 70) + botão "Deixar esta quantidade" (`bot` op `set` → `BOTS.setTotal`): tira os que sobram (os mais novos primeiro) ou completa os esquadrões existentes e abre novos (GM com poucos personagens GM usa chaves extras `id~k`); a barra mostra o total do servidor.
- **v4.12.0** — Corpo novo nos GMs: `nb_<classe>.glb` (7 classes) com corpo de uma peça só (campo de distância, mãos e pés ligados, cabeça 76%) no esqueleto de cada classe e TODAS as armaduras 1–6 (armadura, botas, capacete) encaixadas nele (encaixe por camadas, mão de bola removida, saia segue as coxas); mesmas animações. `apOf` manda `nb|1` para GM (todos veem; só ♂). Painel do GM, aba 🛡️ Armaduras (`GMNB`): escolher classe, conjunto completo, armadura, capacete (ou sem) e botas sem equipar — só na tela do GM. Gerador em `tools/corpo_novo/`.
- **v4.12.1** — Corpo novo: peitoral menos achatado (encaixe `pe` s .52); mão fechada (punho) no lugar da antiga mão de bola, segurando o cabo; capacete do assassino maior (cobre a cabeça); arqueiro com boina em todos os trajes (`magoHats(o,ARQC)`). Capa e asas encostadas nas costas no corpo novo; pano com mais movimento (onda lenta + balanço, `sw`, mais divisões); cachecol mais baixo e fino (não cobre o rosto) com pontas mais longas e soltas. `NBW`: armas 10–15% menores presas no punho; guardar arma (parado 5 s sem atacar, andando, montado ou voando): Guerreiro e Cavaleiro nas costas, Pierrot e Assassino na cintura; Mago e Arqueiro seguram cajado/arco em repouso; volta para a mão ao atacar. Escudo do cavaleiro mais perto do braço.
- **v4.12.2** — Mago e Pierrot: capa vira manto com capuz (como o arqueiro), nas cores azuis deles (sem cachecol). Boina do arqueiro em cor lisa, combinando com cada traje (azul, roxo escuro, branco/dourado, vermelho, azul astral). Painel do GM (🛡️ Armaduras): opções 6 Astral (Cidade das Máquinas, sem pintura — antes herdava a pintura do item real, por isso aparecia o Vento), 7 Terras Mortas (preto + tinta, com escolha da cor) e 8 Arquipélago Celeste (Vento), com itens de mentira (`dc` / `__w`) para a pintura DARK; capa rasgada nas Terras Mortas.
- **v4.12.3** — Corpo novo: animação do braço ao guardar/sacar (`NBW.ik`, IK de 2 ossos por cima da animação; guardar 0,8 s: leva a arma às costas/cintura, solta e volta; sacar 0,4 s ao atacar: vai, pega e volta; estados `hand/out/in/draw/back`). Guerreiro e Cavaleiro seguram a espada perto da guarda (`NBW.slide`: a arma desliza na mão até o pomo ficar 20/15 cm atrás do punho).
- **v4.12.4–v4.12.5 + monstros 2.5D (commits do Lucas, 14–15/12; nos títulos aparecem como v4.10.18–v4.10.25)** — Modo Pixel refinado e depois restaurado; guerreiro com a mão esquerda no cabo por IK (só durante guardar/sacar); animações de jogadores remotos a 24 FPS (10 FPS longe) e efeitos em nível médio/reduzido com 5+/9+ jogadores; limite de modelos completos conforme o FPS (2–5); Yeti, Goblin Saqueador, Elemental de Fogo (bola de fogo, `shot:'fire'`) e Orc Guerreiro em sprites 2.5D de 8 direções (atlas WebP, copiados no `pages-build.sh`); Guerreiro Dourado 2.5D em teste no painel do GM (`GMSPRITE`, `GMNB.gd`).
- **v4.13.0** — Corpo novo para TODOS (♂ e ♀): `nb_<classe>_f.glb` (corpo feminino com busto, cintura e quadril; capacetes do masculino); fantasias `nb_fz_<id>[_f].glb` com o rosto/cabelo/barba do personagem (só Abóbora e Robô ♂ cobrem o rosto); arqueira com tiara na cor do traje e cabelo à mostra (`ARQF`, Helm4); boina do Vento no verde das mangas; `key()` usa o corpo novo e cai no antigo se o arquivo falhar; `apOf` manda `gm|1`. Guarda de duas mãos do guerreiro (só GM, teste): espada na mão sem golpear → punho direito à frente, lâmina para cima, mão esquerda no cabo por IK; some no golpe. Gerador: `gen2.js` (lista de trabalhos), matriz de pele por vértice (arquivos comprimidos), cópia de malhas entre arquivos (`copyToDocument`).
- **v4.13.1** — Mago e arqueiro voltam à pose padrão do jogo (sem a posição de repouso girada). Arco: `NBW.bowFit` encaixa o meio do arco no punho e gira o arco no eixo das pontas para a corda passar à frente do antebraço (calculado pela malha visível; refaz quando a arma muda de raridade).
- **v4.13.2** — Fantasias: a arma da classe não some mais (a troca só guardava a arma para `fz_`, e as do corpo novo são `nb_fz_`; a pegada/guardar é montada de novo na fantasia); chapéus das fantasias sem a redução extra (não cortam a cabeça); cabelo sempre visível na fantasia, mas só ABAIXO da borda do chapéu (`clipHair`, 32 fatias em volta da cabeça; cortado uma vez por fantasia+cabelo e guardado em `HCLIP`). Corrigido: a troca de modelo apagava o material de cabelo compartilhado (cabelo invisível depois de trocar de fantasia/classe). Arco: gira até a corda ficar mais paralela ao antebraço, parando a 7,5 cm dele. Adaga do assassino solta no centro do mapa: efeito que dá erro agora limpa o que criou e as adagas já nascem na posição de quem lançou. Painel do GM: sexo (meu/♂/♀) e cabelo (◀ ▶, todos os cabelos) na hora, só na tela do GM.
- **v4.13.3** — Fantasias: a arma guardada (costas/cintura) voltava para o pé ao vestir/trocar de fantasia — agora volta para a mão e o guardar continua. Fantasia com chapéu/capacete usa sempre um cabelo padrão (♂ Repartido, ♀ Coque, na cor do personagem) encaixado por dentro do chapéu, sem passar para dentro da cabeça; auréola, chifres e faixa do vampiro só mostram o cabelo padrão sem encaixe. Nova opção 🎩 "Esconder cabeça da fantasia" (Opções e janela de fantasias, salva no personagem e vista por todos): tira só o chapéu da fantasia e mostra o cabelo escolhido.
- **v4.13.4** — GM: aba 🛡️ Armaduras ganhou "⚔️ Arma de teste" e "🛡️ Escudo / aljava extra" pelo número da página Armas do Valdoria (1–119). 1–52 = armas do jogo (raridades, sem arma, Astral, Sombrio, Vento — estas trocam a classe do modelo); 53–119 = candidatas no novo `armas_teste.glb` (20 Quaternius + 47 peças separadas das 2 coleções Meshy, simplificadas e com textura 1024), baixado só quando o GM escolhe uma. A arma de teste entra no lugar da arma (mesmo tamanho da arma da classe); escudo vai no antebraço esquerdo (no Cavaleiro, no lugar do escudo da armadura) e aljava nas costas, além da arma. Só na tela do GM.
- **v4.13.5** — GM: com arma de teste ou escudo/aljava extra escolhidos, o personagem não guarda a arma (sempre na mão, parado, andando ou montado).
- **v4.13.6** — Encaixe das armas de teste do GM (53–119): o ponto de pegada (meio do cabo; meio do arco) vai para o centro do punho e a peça fica no plano da arma da classe; 57, 109 e 110 estavam de cabeça para baixo no arquivo (cabo para cima) e foram virados; itens Quaternius sem sumir (cores por vértice em vez de várias partes). Arco (todos os jogadores): o lado da corda agora vem das pontas do arco e o giro é só em volta do eixo do arco — o Arco Épico (bow_gold) e alguns arcos ficavam de lado/tortos; arcos sem corda não ficam mais de perfil.
- **v4.13.7** — Guarda de duas mãos do Guerreiro (GM): mãos mais à frente e no centro, cotovelos para fora — braços afastados do corpo.
- **v4.14.0** — POSE DE COMBATE por classe (NBW.ST/stance): parado com a arma na mão (antes de guardar, ~0,4 s para entrar) e nas prévias de escolha/criação de personagem (lá a arma não é guardada). Quadril desce e gira, pés abrem em base (IK das pernas), tronco/cabeça inclinam, mãos vão a alvos por classe (IK dos braços) e o pulso aponta a arma. Guerreiro: montante erguida com as duas mãos (a guarda que era só do GM agora é de todos, só parado); Cavaleiro: escudo à frente e espada recuada no ombro; Assassino: uma adaga no alto e outra baixa; Arqueiro: base funda com o arco baixo à frente; Mago: cajado em pé e mão livre à frente; Tanque: arma no ombro; Pierrot: esgrima com o florete apontado. Sai em 0,15 s ao andar, atacar, montar, voar ou dançar.
- **v4.14.1** — Pose de combate: braços revistos — alvo da mão agora é relativo ao ombro (acompanha o corpo agachado; antes o braço ficava dobrado demais), cotovelos para baixo/para trás, pulso reto (a arma gira dentro do punho em volta da pegada para apontar, em vez de dobrar o pulso). Cajado do mago em pé, martelo do tanque no ombro, florete do pierrot apontado à frente. Guerreiro: montante mais à frente, longe do rosto.
- **v4.14.2** — Pose de combate: Cavaleiro com o braço da espada esticado à frente (espada não sai mais do ombro); Mago com o braço do cajado mais esticado; Arqueiro mirando para baixo — arco inclinado perpendicular à mira com a corda virada para ele, mão direita na corda e uma flecha (NBW.arrow, criada uma vez por personagem) passando pelo arco, apontada para o chão à frente. Vale para qualquer arco (usa o eixo e o lado da corda calculados pelo bowFit).
- **v4.14.3** — A pose de combate dura 20 s parado (antes 5 s); depois o personagem volta à posição reta e guarda a arma. Guardada, continua guardada ao andar, voar e montar, e só volta à mão ao usar um ataque/habilidade.
- **v4.14.4** — Arqueiro: a mira agora vai da mão direita (à frente do peito, do lado direito) até o arco (baixo, à frente do lado esquerdo) — o braço direito não passa mais por dentro da barriga; a mão fica na corda. Lado da corda de arcos com corda passa a ser detectado pelo meio do arco (a corda é fina e o punho é grosso) — arcos recurvos ficavam ao contrário (mão na corda); vale também para o arco na mão fora da pose.
- **v4.14.5** — Lado da corda do arco: procura a linha reta entre as duas pontas (a própria corda) no meio do arco; o arco Astral/Sombrio/Vento do arqueiro ficava com a corda para fora. Conferido com os arcos 25–32, 69, 70, 107 e 108: todos com a corda virada para a mão direita.
- **v4.14.6** — Pose de mira: eixo/lado da corda do arco medidos na geometria atual (NBW.bowFrame) em vez do giro guardado pelo bowFit; arcos do modelo da classe (sem arma, Astral, Sombrio, Vento — 29 a 32) estavam com a corda para fora e agora ficam como os demais.
- **v4.14.7** — Correções: `tintModel` (cor dos monstros) tentava trocar o material da sombra (instância) a cada vez que o monstro aparecia — gerava o aviso "Setting material on an instanced mesh" e clonava material à toa; pose de combate/guarda recalculam o eixo da arma a cada 0,5 s (antes ficava o da primeira arma ao trocar de arma); servidor local também entrega `sx_*.webp` (efeitos 2D das habilidades) e as pranchas 2.5D (`goblin_/yeti_/elemental_/orc_/guerreiro_*.webp`) — eram 25 erros 404 ao jogar fora do Cloudflare.
- **v4.14.8** — Otimização de download: 80 modelos .glb acima de 1 MB comprimidos com EXT_meshopt_compression (sem quantização, mesma geometria e ossos). Total desses arquivos: ~299 MB → ~180 MB (personagens nb_* ~7 MB → ~4 MB, montarias até 2,7x menores). O cliente usa o decodificador oficial do meshoptimizer 0.21.0 (jsdelivr). tools/corpo_novo/build.mjs registra o decodificador.
- **v4.15.0** — Silhueta do jogador: quando uma casa, muro, árvore ou monstro fica na frente do seu personagem, aparece o contorno azul claro dele por cima (só a parte escondida; o próprio corpo não conta). Feito com stencil + teste de profundidade (cópia das malhas do jogador com material próprio). Opção nova em ⚙️ Opções → "👤 Silhueta atrás de casas" (liga/desliga, salvo no navegador; ?ghost=0 também desliga). Servidor: rota /audio/sfx.mp3 (o servidor próprio não entregava os efeitos sonoros gravados).
- **v4.15.1** — Menos travadas na interface: a conta de posição na tela (nomes, plaquinhas, números de dano) não lê mais o tamanho da página a cada chamada (isso forçava o navegador a recalcular a página dezenas de vezes por quadro — era a função de JavaScript mais cara do jogo); as ~3 mil plaquinhas de monstros escondidas não são reescritas todo quadro; barra de buffs só escreve quando muda e mede o painel 2x por segundo.
- **v4.15.2** — Tela de login: em telas largas (16:10 ou mais) a caixa de entrar fica na parte escura à direita da arte, sem cobrir os heróis e o castelo (as 4 artes têm o lado direito escuro feito para isso). Telas quadradas/celular continuam como antes.
- **v4.15.3** — Criação/edição do visual: os botões de Olhos, Sobrancelha e Boca agora mostram a miniatura de cada opção (sobre a cor de pele escolhida, clareada) em vez de só o número. Miniaturas em lk_thumbs_m.webp / lk_thumbs_f.webp (~200 KB e ~125 KB, geradas das camadas rosto2/rosto3); o pages-build.sh copia para modelos/.
- **v4.15.4** — Criação/edição do visual: botões de Cabelo e Barba com a foto de cada opção (renderizadas do próprio jogo, 56 px; lk_hair_m/f.webp ~62 KB cada, lk_beard_m.webp 30 KB). pages-build.sh copia os novos arquivos.
- **v4.15.5** — Celular em pé (escolha e criação de personagem): o personagem da prévia ficava escondido atrás do botão Entrar/Criar — agora a parte de cima é maior (64% da tela), a câmera centraliza o personagem no espaço livre e ele aparece maior (no modo Rosto também). PC e celular deitado sem mudança.
- **v4.15.6** — Celular deitado: o painel de Missões fica logo abaixo do quadro de vida/mana (antes cobria a última linha — ouro e abates); o nível das habilidades (R20) nos botões redondos fica centralizado embaixo (antes era cortado pela borda).
- **v4.15.7** — Esc fecha o Calendário de login de qualquer lugar (antes só fechava com o foco dentro dele, e ele ficava por cima da mochila, mapa e outras janelas).
- **v4.15.8** — Rostos: as camadas rosto2/rosto3 (olhos, sobrancelhas, bocas) passam a ser baixadas em WebP sem perda (pixels visíveis idênticos; ~0,8 MB a menos no total). Os .png continuam no repositório.
- **v4.15.9** — Câmera: dá para aproximar bem mais (roda do mouse/pinça até 4,5; antes o mínimo era 7) para ver o personagem, armas e roupas de perto; o zoom muda em passos suaves (roda e touchpad) e fica lembrado no navegador entre sessões. Na tela de escolha a roda não mexe mais no zoom do jogo.
- **v4.15.10** — Celular deitado: a caixa de mensagens do jogo fica um pouco à esquerda e mais estreita — o botão de voar/pular cobria o fim das linhas.
- **v4.15.11** — Criação: ao escolher ♀ Feminino, o cabelo padrão passa a ser o Longo (15) em vez do Repartido curto (2), que deixava a personagem com cara masculina; se o jogador escolher outro cabelo, a escolha dele fica.
- **v4.15.12** — Escolha/criação de personagem: some o selo "🌐 conectando…" do topo (ali ainda não existe conexão com o mundo, ele ficava parado e parecia erro). No jogo continua igual.
- **v4.15.13** — Entrada no jogo: os avisos grandes do Evento de Natal (com rolar até o fim) e da Caça aos Baús aparecem 1 vez por dia em cada navegador, não mais a cada entrada/troca de personagem. O calendário continua aparecendo enquanto o prêmio do dia não for pego.
- **v4.15.14** — Criação de personagem: a tela já abre com a primeira classe (Guerreiro) escolhida, mostrando o personagem, a descrição e as opções de visual — antes o jogador novo via um palco vazio e o painel da direita em branco.
- **v4.15.15** — Arqueiro: Arco Astral, Arco Sombrio e Arco do Vento (malha AWeaponL do modelo da classe) estavam com a corda para fora na pose de mira — a correção de lado da v4.14.6 valia também para eles e os invertia. Agora só o arco comum da classe é virado.
- **v4.16.0–v4.16.5** — Teste GM “Mapa pintado inteiro”: os 193 quadros do Muse colados sobre o terreno nas coordenadas reais (carrega por proximidade, emendas suaves). Ficou como opção, mas os quadros não emendam bem.
- **v4.17.0** — Teste GM “Assets Muse” (botão 🏘️ no painel do GM, só na tela do GM): em vez dos quadros, troca as peças. Chão com texturas tiradas das pinturas (grama, areia, neve, cinza vulcânica, ferrugem, praia, mar, gelo, pisos de Aurora/Solara/Nevasca) em `mapa_tx_*.webp`; casas, lojas, poços, bancas, árvores, pinheiros, palmeiras, pedras e portais recortados (fundo verde das folhas do usuário + recortes das pinturas) no atlas `props_muse.webp` (95 peças), nas mesmas posições e colisão dos objetos atuais (`GMMUSE.MAP` região→tipo); acampamentos de monstros com enfeites do tema (`GMMUSE.DECO`).
- **v4.17.1** — Assets Muse: folhas da Maré e das Máquinas (casas de pesca e palafita, palmeiras, moitas, portais; casas de tijolo, oficina, caldeira, rochas de metal, lampiões), barcos 3D da praia viram o barco pintado, enfeites nos acampamentos da Maré (corais, conchas, naufrágio, âncora, baú) e das Máquinas (engrenagem, robô, sucata, canos, vagonete). Atlas `props_muse.webp` agora 4096×4096 (127 peças). Corrigido: à noite os objetos novos não escureciam (o material agora copia a cor de `WLD.pm` a cada quadro).
- **v4.17.2–v4.17.3** — Noite: postes das cidades acendem a poça de luz no chão; janelas acesas nas casas das cidades (`NITE.win`, para todos). Assets Muse (GM): portais com material próprio sempre aceso + vórtice girando por cima; 3 atlas (`props_muse.webp` objetos, `props_muse2.webp` 128 casas das folhas de fundo verde, `props_muse3.webp` 128 enfeites de spots); as peças recortadas das pinturas (falhadas) saíram; casas 35% maiores com colisão própria (`GMMUSE.coll`); casas escurecem menos à noite; Terras Mortas e Arquipélago Celeste também trocados (`UMR.D`, `CER.D`); até 6 enfeites por spot de monstro (`GMMUSE.SPOT`); piso da Cidade das Máquinas `mapa_tx_plazaM.webp`.
- **v4.17.4** — Assets Muse (GM), revisão da madrugada: recorte novo das folhas verdes (watershed separa objetos encostados, sem cortar torres nem fumaça; sobras soltas removidas); atlas menores (4096×2048, 4096×2048, 4096×1024 — ~110 MB de memória de vídeo em vez de ~270); casas limitadas pela distância à vizinha (o quintal não invade a outra) e no máximo 12 m de altura; objetos trocados no máximo 1,5× o antigo; enfeites dos spots pelo tamanho da área (máx. 5 m); cercado dos espantalhos só com caixas e bandeiras; árvores e pedras de Aurora que ficaram sem troca agora trocadas; Terras Mortas: árvores queimadas e lápides. Chão: `WSplat` ganhou `WSMAC` (coordenadas onduladas por ruído + manchas grandes de cor) para quebrar a repetição, só no teste GM; cidades de areia (Solara e Maré) sem piso próprio (usam o chão de areia do mapa); as outras com borda esfumada e textura menos manchada (Aurora em pedra cinza). Água: `GMWATER` — um plano com shader: rios transparentes com reflexos que se movem, mar claro perto da areia, ondas que sobem e descem na praia com espuma branca (distância até a margem calculada do relevo numa textura de 590×480).
- **v4.17.5** — Terras Mortas (teste GM): casas com no mínimo 7 m de base (as ruínas `rhouse*` ficavam minúsculas); `GMMUSE.umLights`: 57 postes nas estradas (a cada ~20 m, lados alternados) com poça de luz quente e brilho na lanterna; 1 em cada 4 estragado, piscando em 3 ritmos diferentes; 2 cristais azuis por spot de monstro com luz azulada pulsando.
- **v4.17.6** — Arquipélago Celeste (GM) volta ao original: só árvores (1,5×), estátuas e portal novos, sem enfeites de spot, sem ondulação do chão e sem borda no piso da cidade; 48 ilhas flutuantes no céu em volta (`GMMUSE.ceIslands`). Terras Mortas: com o teste GM a vinheta escura fica bem mais fraca, para os postes e cristais aparecerem de longe. Objetos e janelas antigos não voltam mais à noite (verificação a cada 0,7 s). Voo: `R.flyOk` deixa sobrevoar cercas entre regiões do mapa principal (`R.FLY_MAIN`; ex.: cerca norte da Vila da Maré, marcada como Aurora) e cercas finas da própria região (`R.flyNear`); Terras Mortas, Arquipélago e o vazio seguem separados.
- **v4.17.7** — Assets Muse (GM): casas com base mínima de 8 m e altura mínima permitida de 9,5 m (as casas espalhadas das Terras Mortas ainda ficavam pequenas).
- **v4.17.8** — Assets Muse (GM): casas da Vila da Maré 45% maiores; a casa com píer pintado na água saiu (ficava em cima da areia).
- **v4.17.9** — Voo: a colisão com obstáculos pequenos (`collide`, cercas e postes) não vale mais voando; era ela que barrava na cerca da Vila da Maré (a regra do mapa já deixava passar). Casas, muralhas e torres continuam barrando pelo `flyAt`.
- **v4.17.10** — Casas: largura mínima 82% (era 70%) e altura máxima 13 m; torres finas das folhas (aur_04, maq_05, vul_07, sol_05, nev_11, tm_05, mar_08) saíram da lista de casas, porque o limite de altura as deixava miúdas.
- **v4.18.0** — **Mapa novo para todos os jogadores** (`GMMUSE.ok()` vale para todos; o GM pode desligar só na própria tela para comparar): objetos e casas Muse, chão sem repetição, pisos das cidades, água nova, luzes das Terras Mortas, ilhas do Celeste.
- **v4.18.1** — Teste GM: 4 molduras para a barra de habilidades (Natureza, Sombria, Pedra rúnica, Dourada), escolhidas no painel GM (só na tela do GM, fica salvo no navegador). Arquivos `props_skf_*.webp`; no celular a barra fica como estava.
- **v4.18.2** — Teste GM: ícones pintados das 10 habilidades do Guerreiro (`props_skw_guerreiro.webp`, atlas 5×2 de 128 px) na barra, no editor de barras e na janela de habilidades; `GMSKF.ico(s,i)` (outras classes e jogadores continuam com o emoji).
- **v4.18.3** — Teste GM: ícones pintados das 13 habilidades do Cavaleiro Pesado (`props_skw_cavaleiro.webp`, atlas 5×3); `GMSKF.IC` guarda [quantidade, linhas] por classe.
- **v4.18.4** — Teste GM: ícones pintados das 12 habilidades do Arqueiro (`props_skw_arqueiro.webp`, atlas 5×3).
- **v4.18.5** — Teste GM: ícones pintados das 11 habilidades do Mago (`props_skw_mago.webp`, atlas 5×3).
- **v4.18.6** — Teste GM: ícones pintados das 12 habilidades do Assassino (`props_skw_assassino.webp`, atlas 5×3).
- **v4.18.7** — Teste GM: ícones pintados das 10 habilidades do Pierrot (`props_skw_pierrot.webp`, atlas 5×2).
- **v4.18.8** — Teste GM: ícones pintados das 9 habilidades do Tanque (`props_skw_tanque.webp`, atlas 5×2). Todas as 7 classes têm ícones pintados na conta GM.
- **v4.18.9** — Teste GM: poções de Vida/Mana (normal e Superior) e as 7 montarias com ícones pintados (`props_skw_itens.webp`, 4×3, fundo transparente): `GMSKF.itI(chave)` no `qi()` (barra, mochila, lojas) e no ícone das montarias (mochila e botão 🐎).
- **v4.19.0** — **Ícones pintados e molduras para todos os jogadores**: habilidades das 7 classes, poções e montarias. Moldura padrão Dourada; cada jogador troca em Opções ⚙️ → 🖼️ Moldura das habilidades (Padrão, Natureza, Sombria, Pedra rúnica, Dourada), salvo no navegador (`gmskf`). No celular a barra redonda continua sem moldura.
- **v4.19.1** — Correção: à noite no PC (Luz de masmorra), os objetos antigos passam a usar luz real (tocha + luar, emissivo ~0,05) e os assets novos, que só copiavam o emissivo, ficavam pretos. Agora os materiais Muse acompanham o modo aceso (normais + luz igual aos antigos; casas +0,1).
- **v4.19.2** — Teste GM: textura de escamas na armadura Dracônica (conjunto 5). O navegador lê o atlas 5 de cada personagem (`readPixels`) e troca o vermelho pela textura `props_drac_escamas.webp` (mantém sombreado, dourado e couro). Botão 🐉 no painel GM; `GMDRC.apply(o)` no `showSets`.
- **v4.19.3** — Teste GM: relevos solares na armadura Dourada (conjunto 1): o dourado do atlas vira textura pintada, uma por peça (elmo `gold_capacete`, botas `gold_joelho`, cota/ombros `gold_ombro`, peitoral `gold_peitoral`, bordas `gold_solar`). Botão ☀️ no painel GM. `GMDRC.SET` generaliza por conjunto (máscara vermelha ou dourada).
- **v4.19.4** — Teste GM: placas e rebites na armadura de Ferro (conjunto 2): o cinza do atlas vira textura pintada por peça (`iron_capacete`, `iron_joelho`, `iron_ombro`, `iron_peitoral`); máscara 'grey' (saturação < 0,3). Botão ⛓️ no painel GM.
- **v4.19.8** — Teste GM: novas texturas das armaduras Ferro/Dourada/Dracônica (folhas 2×2 do usuário: capacete, peitoral, ombro, joelho). Mistura nova: o relevo da textura modula o brilho do atlas original (cor e sombreado do modelo continuam), 30% da cor da textura por cima e brilho alto amaciado, para os detalhes ficarem marcados sem estourar. Tiles 200–250 px; cache `?v=WBV.8`.
- **v4.19.9** — Teste GM: textura única por parte do corpo nas armaduras Ferro/Dourada/Dracônica. Cada triângulo das malhas do conjunto é classificado pela posição (Helm→capacete, Boots→joelho, Armor: abaixo de 36% da altura→joelho, afastado do centro→ombro, resto→peitoral) e rasterizado num mapa de rótulos no UV (`GMDRC.labels`, escolhe a orientação de V pela sobreposição). Cada ilha do atlas recebe a textura inteira uma vez, ajustada ao tamanho dela (sem repetição). Texturas 384 px; cache `?v=WBV.9`.
- **v4.19.10** — Teste GM: Dracônica com as 4 texturas novas do usuário (capacete escamas com nervura, peitoral com o dragão dourado, ombros escamas com borda dourada, joelhos escamas em espiral). Cache `?v=WBV.10`.
- **v4.19.11** — Teste GM: dragão dourado em destaque no peito da Dracônica. `props_drac_emblema.webp` (RGBA, só o dourado). A frente do corpo vem da posição do Visor em relação ao centro; os triângulos do peito voltados para a frente recebem coordenadas planas (lateral × altura, emblema de 46% da altura do corpo centrado no peito) e o emblema entra com 92% por cima, com o sombreado do modelo.
- **v4.19.12** — Teste GM: Dourada com 1 elemento por parte (capacete leque solar, ombros sol com rosto, joelhos flor; peitoral = ouro liso) e o sol grande em destaque no centro do peito (`props_gold_emblema.webp`, RGBA recortado pelo relevo). Cache `?v=WBV.12`.
- **v4.19.13** — Teste GM: Ferro com 1 elemento por parte (capacete placa com 2 rebites, ombros faixa curva com rebites, joelhos roseta; peitoral = ferro liso) e o escudo gravado em destaque no centro do peito (`props_iron_emblema.webp`, recortado pelo contorno). Cache `?v=WBV.13`.
- **v4.19.14** — Teste GM: armadura Sombria (conjunto 3) com 1 elemento por parte (capacete runa roxa, ombros lua crescente, joelhos gema redonda; peitoral = preto liso) e a gema-losango em destaque no centro do peito (`props_dark_emblema.webp`). Máscara 'dark' (metal escuro, saturação < 0,4; roxo dos enfeites fica igual). Botão 🌑 no painel GM (`gmdark`).
- **v4.19.15** — Teste GM: armadura Solar (conjunto 4) com 1 elemento por parte (capacete gota solar, ombros estrela solar, joelhos medalhão com cruz; peitoral = branco liso) e a cruz vermelha em destaque no peito (`props_sol_emblema.webp`). Máscara 'white' (branco/prata). O emblema do peito agora é aplicado por cima de tudo que é peito de frente (também sobre enfeites antigos do modelo, sem ficar dobrado). Botão ✝️ (`gmsol`).
- **v4.19.16** — Teste GM: armadura Astral (conjunto 6) com 1 elemento por parte (capacete estrela de cristal, ombros cristal branco, joelhos medalhão de constelação; peitoral = azul liso) e o losango de cristal azul em destaque no peito (`props_ast_emblema.webp`). Máscara 'astral' (branco + azul). Botão ✨ (`gmast`). Todos os 6 conjuntos com texturas de teste.
- **v4.19.17** — Teste GM: revisão das texturas das 6 armaduras para não embolar com a pintura original. A cor-alvo do atlas é substituída (não misturada): base = versão borrada da textura (cor lisa) × sombreado suave do original (média borrada só dentro da cor-alvo, raio 7 px), sem os pincéis/ruído do atlas antigo. O elemento de cada peça aparece uma vez só: capacete (frente), ombro esq./dir. e joelho esq./dir., por projeção plana centrada na peça (`PA/PB` em `labels`), borda esfumada. Emblema do peito igual. Cache `?v=WBV.19`.
- **v4.20.0** — **Texturas novas das 6 armaduras (Ferro, Dourada, Sombria, Solar, Dracônica, Astral) para todos os jogadores**, em todas as classes (testado em Guerreiro, Cavaleiro Pesado e Tanque). `GMDRC` ligado por padrão (`gmdrc/gmgold/gmiron/gmdark/gmsol/gmast` ≠ '0'); o GM ainda desliga cada uma na própria tela para comparar. A textura é gerada uma vez por modelo (classe/sexo) no navegador.
- **v4.20.1** — Teste GM: tecido pintado nas capas (`props_cape_p/m/a.webp`: capa vermelha física, estola azul mágica, manto preto). `GMCAPE.apply(o)` no fim do `CAPE`: o pano principal recebe a textura inteira (UV 0–1, barra bordada embaixo), a faixa de barra antiga some, capuz/ombreira/cachecol usam a textura repetida. Capa rasgada do Sombrio tingido fica igual. Botão 🧥 no painel GM (`gmcape`).
- **v4.20.2** — **Tecido novo das capas para todos os jogadores** (`gmcape` ≠ '0'). Estola azul e manto preto ficam só com o pano das costas, igual à capa vermelha: a gola redonda (`mantle`/`scarf`) e a aba do capuz (pano ny=4) somem com o tecido novo.
- **v4.20.3** — Capas (tecido novo): a mini capa dos ombros volta na estola azul e no manto e passa a existir também na capa vermelha (pano ny=4, parte de cima da textura, sem a barra); presilhas douradas nas três.
- **v4.20.4** — Calabouços: as placas de pressão ficam acesas 20 s quando o jogador está sozinho e 10 s em grupo (antes 9 s); `plateHold(inst, st)` no servidor (dungeon.ts), textos atualizados.
- **v4.20.5** — Otimização: (1) texturas das 6 armaduras já prontas em arquivo para os 14 modelos (`props_ar_<modelo>_<conjunto>.webp`, 84 arquivos 1024²; `GMDRC.baked`) — antes o navegador gerava cada uma na hora (1–2 s travado, e repetia para cada material do conjunto); gerar no navegador fica só de reserva (fantasias). (2) Celular usa os atlas Muse pela metade (`props_muse*_h.webp`, ¼ da memória de vídeo). (3) Moldura das habilidades não reescreve o estilo da página a cada 1,5 s.
- **v4.20.6** — Correção: na tela de escolha de personagem (sem sessão `S`) as armaduras e as capas ainda saíam com a pintura/capa antigas; `GMDRC` e `GMCAPE` não dependem mais de `S`.
- **v4.20.7** — Texturas novas das armaduras retiradas (pedido do usuário): todos voltam à pintura original; `GMDRC` fica só como teste na conta GM (desligado por padrão). Atlas Muse pela metade só no celular (`MOB`); se o arquivo _h falhar, carrega o inteiro. Mapa novo: a escolha do GM passa a ser salva em `gmmu2` (zera um 'mapa antigo' que tenha ficado ligado sem querer).
- **v4.20.8** — Guerra das Nações com os assets novos (Muse): `NWC.sprites` usa `GMMUSE.buildSet` por bioma (neve→Nevasca, areia→Solara, lava→Vulcânia, resto→Aurora), tipos sem asset novo trocados pelo vizinho mais parecido (`AL`); malhas fora de `GMMUSE.own` (refazer o mapa novo não apaga a guerra). Com o mapa antigo ligado, a guerra continua com props_1.
- **v4.20.9** — Guerra das Nações: a cor da nação pinta só as peças de armadura (nós Armor/Helm/Boots/Shield ou materiais de armadura), com menos intensidade (overlay 0,42 → 0,26); rosto, pele, cabelo e capa ficam normais.
- **v4.21.0** — **Arena da Sobrevivência** (teste GM; `R.SV.gmOnly`): missão estilo Vampire Survivors na aba 🏹 Sobrevivência dos Mestres da Guerra (Brutus/Kalila/Bjarn). 2 entradas por dia (GM ilimitado), mapa sorteado (Deserto/Floresta/Neve/Lava/Máquinas, assets Muse da região), arena própria por jogador (x=5000, faixas em z de 240 m). Partida no navegador (`SVV`): hordas com sprites (goblin/orc/yeti/elemental), elite a cada 1 min, boss a cada 3 min (dropa item roxo), XP em esferas, cartas de nível (moldura `props_sv_card.webp`), 20 habilidades de dano (8 vagas, nível 1–3 + Evolução), 14 bônus (6 vagas), 10 itens roxos (4 vagas, tecla I), poções e baús no chão. Servidor (`svMsg`): entrada, faixa, tempo real e prêmio (1 milhão por minuto a partir de 5 min, teto de 30); sair da faixa cancela a partida.


## 66. Arquipélago Celeste (v4.8.0)
- **Gerar de novo**: `python3 ferramentas/celeste/gen_ce.py <pasta>` (planta em `layout.py`) → `world_3.png` (R = altura×4+80, G>>4 = chão, B = marcas 1 caminho / 2 ponte), `world_3.json` (objetos dos dois atlas, pontes), `mapa_3.webp`, `grid_ce.npy`, `place_ce.json`; depois `apply_grid.py rules.js grid_ce.npy` e `rules_ce.py rules.js place_ce.json` (troca o bloco "ARQUIPÉLAGO CELESTE" do rules.js a partir de `bloco_ce.js`).
- **Cliente**: `CER` (terreno/objetos/nuvens só quando entra lá; `inCE` = z < −1095; `inUM` agora para em −1095), clima de dia com névoa branca (`MOODK 'ce'`), mapa/minimapa com `mapa_3.webp`, região 9 (`REGI 2100`).
- **Ilhas e níveis**: Prados Flutuantes 300–306, Bosque Suspenso 306–314, Ruínas do Vento 314–322, Ninho das Harpias 322–332, Mosteiro das Nuvens 330–338, Moinhos do Céu 338–346, Picos de Cristal 346–354, Campos da Tempestade 354–366, Santuário Alado 362–372, Jardins do Oráculo 372–384, Trono Celeste 384–398, Ilha Esquecida 380–398.
