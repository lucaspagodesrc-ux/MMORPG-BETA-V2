/* =====================================================================
   rules.js — REGRAS DO JOGO (compartilhadas entre o servidor e o navegador)

   Tudo o que vale dinheiro/progresso (XP, ouro, itens, atributos, drops, missões, loja,
   forja) é calculado AQUI. No modo online o SERVIDOR executa estas regras; o navegador
   apenas mostra o resultado. Para ajustar o equilíbrio do jogo, mexa neste arquivo.
   ===================================================================== */
(function (root) {
'use strict';
const R = {};
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const fmtN = n => Number(n).toLocaleString('pt-BR');

/* ---------- BALANCEAMENTO (versão 0.8) ---------- */
const PTS_PER_LEVEL = 3;                    // pontos de atributo por nível (antes: 5)
const GOLD_CAP_PER_LEVEL = 3000;            // (legado) não limita mais o ouro
const GOLD_MAX = 1e12;                      // teto técnico de ouro por personagem
const MAX_LEVEL = 400;   // v4.8: Arquipélago Celeste (Nv 300–400) • v3.4: Terras Mortas (Nv 200–300)
const xpNeed = l => Math.floor(24 * Math.pow(l, 2.3));   // XP para sair do nível l (antes: 50·l^1.45)
R.PTS_PER_LEVEL = PTS_PER_LEVEL; R.MAX_LEVEL = MAX_LEVEL; R.xpNeed = xpNeed; R.VERSION = 4;

const RAR=[{n:'Comum',c:'#c9d1d9',m:1},{n:'Incomum',c:'#5fd068',m:1.2},{n:'Raro',c:'#4aa3ff',m:1.45},{n:'Épico',c:'#c77dff',m:1.8}];
const SLOTS={shield:'Escudo',weapon:'Arma',helmet:'Elmo',armor:'Armadura',boots:'Botas',ring:'Anel',bracelet:'Bracelete',earring:'Brinco',cape:'Capa'};
const STN={str:'Força',agi:'Agilidade',int:'Inteligência',vit:'Vitalidade'};
const WN={assassino:['Adaga Curta','Adaga de Ferro','Adaga de Aço','Lâmina Rúnica','Adaga do Eclipse','Adaga Abissal','Adaga Dracônica'],cavaleiro:['Espada Curta','Espada Longa','Espada de Cavaleiro','Espada Rúnica','Lâmina do Guardião','Espada Abissal','Espada Dracônica'],guerreiro:['Montante Enferrujado','Montante de Ferro','Montante de Aço','Montante Rúnico','Montante Lendário','Montante Abissal','Montante Dracônico'],arqueiro:['Arco Curto','Arco de Caça','Arco Composto','Arco Rúnico','Arco do Vento','Arco Abissal','Arco Dracônico'],mago:['Cajado de Madeira','Cajado de Cristal','Cajado Arcano','Cajado Rúnico','Cajado Estelar','Cajado Abissal','Cajado Dracônico']};
const AN=['Túnica Simples','Couraça de Couro','Cota de Malha','Armadura de Placas','Armadura Rúnica','Armadura Abissal','Armadura Dracônica'];
const HN=['Capuz de Pano','Elmo de Couro','Elmo de Ferro','Elmo de Aço','Elmo Rúnico','Elmo Abissal','Elmo Dracônico'];
const BN=['Sandálias','Botas de Couro','Botas de Ferro','Botas de Aço','Botas Rúnicas','Botas Abissais','Botas Dracônicas'];
const RN=['Anel de Cobre','Anel de Prata','Anel de Ouro','Anel de Rubi','Anel Rúnico','Anel Abissal','Anel Dracônico'];
const CPN=['Capa de Pano','Capa de Viajante','Capa de Couro','Capa de Combate','Capa Rúnica','Capa Abissal','Capa Dracônica'],CMN=['Estola de Linho','Estola de Seda','Estola Encantada','Estola Arcana','Estola Rúnica','Estola Abissal','Estola Dracônica'];
const CAN=['Manto de Pano','Manto de Viajante','Manto de Couro','Manto Sombrio','Manto Rúnico','Manto Abissal','Manto Dracônico'],XCA=['Manto Solar','Manto Faraônico','Manto Imortal'];
const XCP=['Capa Solar','Capa Faraônica','Capa Imortal'],XCM=['Estola Solar','Estola Faraônica','Estola Imortal'];
const BRN=['Pulseira de Couro','Bracelete de Cobre','Bracelete de Prata','Bracelete de Ouro','Bracelete Rúnico','Bracelete Abissal','Bracelete Dracônico'];
const ERN=['Brinco de Osso','Brinco de Cobre','Brinco de Prata','Brinco de Ouro','Brinco Rúnico','Brinco Abissal','Brinco Dracônico'];
WN.tanque=['Gancho Enferrujado','Gancho de Ferro','Gancho de Aço','Corrente Rúnica','Gancho do Guardião','Gancho Abissal','Gancho Dracônico'];
WN.pierrot=['Florete de Brinquedo','Florete de Ferro','Florete de Aço','Florete Rúnico','Florete do Arlequim','Florete Abissal','Florete Dracônico'];
const SHN=['Escudo de Madeira','Escudo de Ferro','Escudo de Aço','Escudo Rúnico','Escudo do Guardião','Escudo Abissal','Escudo Dracônico'];
const XN={weapon:{tanque:['Gancho Solar','Gancho Faraônico','Gancho Imortal'],pierrot:['Florete Solar','Florete Faraônico','Florete Imortal'],assassino:['Adaga Solar','Adaga Faraônica','Adaga Imortal'],cavaleiro:['Espada Solar','Espada Faraônica','Espada Imortal'],guerreiro:['Montante Solar','Montante Faraônico','Montante Imortal'],arqueiro:['Arco Solar','Arco Faraônico','Arco Imortal'],mago:['Cajado Solar','Cajado Faraônico','Cajado Imortal']},
 armor:['Armadura Solar','Armadura Faraônica','Armadura Imortal'],helmet:['Elmo Solar','Elmo Faraônico','Elmo Imortal'],boots:['Botas Solares','Botas Faraônicas','Botas Imortais'],ring:['Anel Solar','Anel Faraônico','Anel Imortal'],bracelet:['Bracelete Solar','Bracelete Faraônico','Bracelete Imortal'],earring:['Brinco Solar','Brinco Faraônico','Brinco Imortal'],shield:['Escudo Solar','Escudo Faraônico','Escudo Imortal']};
{const fem=n=>/^(Armadura|Espada|Adaga)/.test(n),pl=n=>/^Botas/.test(n);
 const ext=a=>{const l=a[a.length-1];a.push(l.replace('Imortais','Glaciais').replace('Imortal','Glacial'));a.push(l.replace('Imortais','Eternas').replace('Imortal',fem(l)?'Eterna':'Eterno'));};
 for(const k in XN){if(Array.isArray(XN[k]))ext(XN[k]);else for(const c in XN[k])ext(XN[k][c]);}}
/* v1.92 — conjunto ASTRAL (azul e branco): cai na Cidade das Máquinas e nos calabouços Fábrica de Ferrugem e Núcleo Ômega (OG.vset = 2) */
const AXN={weapon:{tanque:'Gancho Astral',pierrot:'Florete Astral',assassino:'Adaga Astral',cavaleiro:'Espada Astral',guerreiro:'Montante Astral',arqueiro:'Arco Astral',mago:'Cajado Astral'},
 armor:'Armadura Astral',helmet:'Elmo Astral',boots:'Botas Astrais',ring:'Anel Astral',bracelet:'Bracelete Astral',earring:'Brinco Astral',shield:'Escudo Astral'};
const ASTRAL_MULT=1.12;
/* v4.8 — conjunto do VENTO (branco, turquesa e dourado, com asas): cai no Arquipélago Celeste e nos 5 calabouços de lá (OG.wd = 1).
   Tem os atributos do Astral (vset 2) e é mais forte: +25% nos atributos base (OG.am) em vez de +12%. */
const WXN={weapon:{tanque:'Gancho do Vento',pierrot:'Florete do Vento',assassino:'Adaga do Vento',cavaleiro:'Espada Alada',guerreiro:'Montante do Vento',arqueiro:'Arco do Vento',mago:'Cajado do Vento'},
 armor:'Armadura Alada',helmet:'Elmo Alado',boots:'Botas do Vento',ring:'Anel do Vento',bracelet:'Bracelete do Vento',earring:'Brinco do Vento',shield:'Escudo Alado'};
/** multiplicador dos atributos base pela origem (Astral +12%, Vento +25%) */
const ogMult=mo=>{const g=mo&&OG[mo];return g&&g.vset===2?(g.am||ASTRAL_MULT):1;};
/** v1.92: na Cidade das Máquinas (e nos calabouços dela) o Astral é RARO — no resto das vezes cai um item de Vulcânia (Dracônico/Solar).
    p = chance de vir Astral: monstro comum 18% • chefe do mapa 35% • monstro de calabouço 25% • baú de calabouço 30/38/50% (por nível do baú) */
const ASTRAL_P = { mob: .18, boss: .35, dg: .25, chest: [.3, .38, .5] };
/** v1.93: Astral também cai em VULCÂNIA (mapa de lava e calabouços Fornalha/Caldeira), mais raro: monstro 4% • chefe 10% • monstro de calabouço 6% • baú 8/12/20% */
const ASTRAL_V = { mob: .04, boss: .1, dg: .06, chest: [.08, .12, .2] };
/** kind = 'mob' | 'boss' | 'dg' | 'chest' (tier 1..3 para baú). Máquinas: Astral ou item de Vulcânia • Vulcânia: item de Vulcânia ou (raro) Astral */
function astralMo(mo, kind, tier) {
  const og = mo && OG[mo]; if (!og || !og.vset) return mo;
  if (og.wd) return mo;   // v4.8: no Arquipélago Celeste todo equipamento que cai é do conjunto do Vento
  const P = og.vset === 2 ? ASTRAL_P : ASTRAL_V, p = kind === 'chest' ? P.chest[Math.max(0, Math.min(2, (tier || 1) - 1))] : (P[kind] || P.mob);
  const hit = Math.random() < p;
  if (og.vset === 2) { if (hit) return mo; const vc = Object.keys(OG).filter(k => /^vc_/.test(k) && OG[k].vset === 1); return vc.length ? vc[Math.floor(Math.random() * vc.length)] : mo; }
  if (!hit) return mo;
  const mc = Object.keys(OG).filter(k => /^mc_/.test(k) && OG[k].vset === 2); return mc.length ? mc[Math.floor(Math.random() * mc.length)] : mo;
}
const SUF=['do Dragão','da Tempestade','da Sombra','do Titã','da Aurora','do Lobo'];
const MATS={/* v2.3.9: materiais de Vulcânia (forja do Brakk) */ escamamagma:{n:'Escama de Magma',i:'🦎',v:700},ferraobs:{n:'Ferrão de Obsidiana',i:'🗡️',v:760},nucleolava:{n:'Núcleo de Lava',i:'🌋',v:820},chamaeterna:{n:'Chama Eterna',i:'🔥',v:880},chifreinf:{n:'Chifre Infernal',i:'😈',v:960},cinzarunica:{n:'Cinza Rúnica',i:'⚱️',v:1040},coracaoifrit:{n:'Coração do Ifrit',i:'💗',v:5200},escamavulc:{n:'Escama do Dragão Ancestral',i:'🐉',v:7800},
 pelepolar:{n:'Pelagem Polar',i:'🤍',v:280},runabar:{n:'Runa Bárbara',i:'🔰',v:330},ossogelo:{n:'Osso Congelado',i:'❄️',v:380},fiocristal:{n:'Fio de Cristal',i:'🕸️',v:430},coracaogelo:{n:'Coração de Gelo',i:'💙',v:560},essenciagelo:{n:'Essência Glacial',i:'🔷',v:640},nucleogelo:{n:'Núcleo Glacial',i:'💠',v:2200},cristalpuro:{n:'Cristal Eterno',i:'💎',v:2800},escamagelo:{n:'Escama Glacial',i:'🐲',v:4500},gosma:{n:'Gosma Viscosa',i:'🟢',v:2},couro:{n:'Couro de Lobo',i:'🟤',v:4},ferro:{n:'Minério de Ferro',i:'⛏️',v:6},osso:{n:'Osso Antigo',i:'🦴',v:8},essencia:{n:'Essência Arcana',i:'✨',v:20},erva:{n:'Erva Verde',i:'🌿',v:3},nucleo:{n:'Núcleo de Golem',i:'💠',v:150},
 seda:{n:'Seda de Aranha',i:'🕸️',v:12},presa:{n:'Presa de Orc',i:'🦷',v:18},cristal:{n:'Cristal de Gelo',i:'🧊',v:25},brasa:{n:'Brasa Infernal',i:'🔥',v:35},escama:{n:'Escama de Dragão',i:'🐉',v:300},
 ferrao:{n:'Ferrão de Escorpião',i:'🦂',v:60},linho:{n:'Linho Amaldiçoado',i:'🧻',v:90},veneno:{n:'Glândula de Naja',i:'🐍',v:120},cristalsol:{n:'Cristal do Deserto',i:'🔶',v:160},garra:{n:'Garra de Chacal',i:'🐾',v:200},ankh:{n:'Ankh Sagrado',i:'☥',v:260},obsidiana:{n:'Obsidiana Negra',i:'⬛',v:700},selo:{n:'Selo do Faraó',i:'🔱',v:1200}};
const POTS={hp:{n:'Poção de Vida',i:'🧪',v:12,pct:.4,d:'Recupera 40% da vida'},mp:{n:'Poção de Mana',i:'🔷',v:12,pct:.4,d:'Recupera 40% da mana'},
 hp2:{n:'Poção de Vida Superior',i:'🍷',v:45,pct:.7,d:'Recupera 70% da vida'},mp2:{n:'Poção de Mana Superior',i:'💧',v:45,pct:.7,d:'Recupera 70% da mana'}};
const MAXRANK=20;

/* Habilidades: lv = nível para aprender; ranks 1–20. Até o rank 5 o ganho é maior (+20% dano, +6% mana, -4% recarga por rank); depois cresce mais devagar. */
const CLASSES={
 guerreiro:{n:'Guerreiro',i:'⚔️',wi:'⚔️',main:'str',base:{str:10,agi:5,int:2,vit:9},range:2.8,ranged:false,
  d:'Combate corpo a corpo com montante (espada grande, sem escudo). Muita vida e dano em área.',
  skills:[
   {n:'Golpe Poderoso',i:'💥',lv:1,cd:5,cdMin:5,mp:8,type:'stab3',mult:1.2,range:3.6,anim:'stab',color:'#ffcf6b',d:'Três estocadas rápidas para a frente (o dano total continua o mesmo, dividido nas 3 estocadas).'},
   {n:'Giro de Lâmina',i:'🌀',lv:3,cd:10,cdMin:10,mp:14,type:'aoeSelf',mult:2.4,radius:3.6,anim:'spin',color:'#ffd27a',d:'O personagem gira com a lâmina golpeando todos ao redor.'},
   {n:'Investida',i:'🐗',lv:5,cd:8,mp:12,type:'dash',mult:2.88,range:10,color:'#8fd3ff',d:'Avança até o alvo e ataca.'},
   {n:'Grito de Guerra',i:'📣',lv:8,cd:60,cdMin:60,mp:20,type:'buff',buffs:{dmg:.35,shield:.15},dur:12,color:'#ff9f5a',d:'+35% dano e -15% dano recebido. Recarga: 60s.'},
   {n:'Terremoto',i:'🌋',lv:12,cd:10,cdMin:10,mp:28,type:'aoeSelf',mult:3.52,radius:5,slow:3000,color:'#c9a56b',d:'Finca a espada no chão: dano em área e lentidão.'},
   {n:'Sangue de Guerra',i:'🩸',lv:15,cd:60,cdMin:60,mp:25,type:'buff',buffs:{dmg:.2,crit:.08},fixBuff:1,dur:20,fixDur:1,color:'#ff6b6b',d:'O sangue ferve por 20s: +20% de dano e +8% de crítico.'},
   {n:'Fúria do Bárbaro',i:'😡',lv:20,cd:120,cdMin:120,mp:35,type:'transform',buffs:{haste:.2,aspd:.5,crit:.1,flat:10,dmg:8},bcap:{dmg:30},flatMin:10,flatMax:100,fixBuff:1,dur:15,fixDur:1,color:'#d83a2a',d:'Forma bárbara por 15s: o personagem fica maior, exala fumaça vermelha e a espada pega fogo. +10 de dano base no nível 1 (até +100 no nível 20), +800% de dano (9× o dano normal), +10% de crítico, +50% de velocidade de ataque e +20% de velocidade de movimento. Só o ataque básico funciona nessa forma.'},
   {n:'Trovão',i:'🌩️',lv:25,cd:45,cdMin:45,mp:40,type:'thunder',mult:9.6,range:8,radius:4.5,dot:240,dotDur:8,anim:'sky',color:'#bfe3ff',d:'Aponta a espada para o céu e faz cair um raio no alvo: dano em área e depois dano contínuo de 240 por segundo durante 8s nos atingidos.'}]}, arqueiro:{n:'Arqueiro',i:'🏹',wi:'🏹',main:'agi',base:{str:4,agi:11,int:3,vit:6},range:9.5,ranged:true,proj:'arrow',pcol:'#e8e0b0',
  d:'Ataque à distância. Crítico alto e mobilidade.',
  skills:[
   {n:'Tiro Preciso',i:'🎯',lv:1,cd:3,mp:8,type:'single',mult:2.3,range:11,proj:'arrow',color:'#fff2a8',d:'Disparo certeiro em um alvo.'},
   {n:'Chuva de Flechas',i:'🌧️',lv:3,cd:7,mp:16,type:'aoeTarget',arr:1,mult:1.3,radius:3.4,range:11,color:'#e8e0b0',d:'Chuva de flechas na área do alvo.'},
   {n:'Tiro Explosivo Evasivo',i:'🎇',lv:5,cd:8,mp:10,type:'dashBack',blast:1,anim:'blast',dist:7,buffs:{haste:.5},dur:4,color:'#9fe7b0',d:'Crava uma flecha explosiva no chão e é lançado para trás pela explosão, ganhando rapidez.',fx:'wind'},
   {n:'Foco Mortal',i:'👁️',lv:8,cd:22,mp:18,type:'buff',spirit:1,buffs:{crit:.35,dmg:.2},dur:10,color:'#ff7a7a',d:'+35% crítico e +20% dano.'},
   {n:'Vontade do Vento',i:'🍃',lv:12,cd:9,mp:24,type:'multi',fan:1,hits:3,mult:1.2,range:11,proj:'arrow',color:'#bff5c8',d:'Um leque de flechas de vento atinge o alvo de uma vez (mais flechas a cada poucos ranks).',fx:'wind'},
   {n:'Rajada Reunidora',i:'🎐',lv:15,cd:10,mp:22,type:'chainPull',gust:1,mult:1.4,range:11,radius:5,cnt:5,stun:1500,pvpStun:700,color:'#9fe7d0',d:'Uma flecha de vento abre um redemoinho que junta até 5 monstros no centro e os atordoa por 1,5s.',fx:'wind'},
   {n:'Flecha Trovejante',i:'⛈️',lv:20,cd:18,mp:40,type:'aoeTarget',bolt:1,mult:2.3,radius:5.2,range:11,color:'#9fd8ff',d:'Dispara uma flecha carregada de raios que explode em grande área.'},
   {n:'Flecha Dilacerante',i:'🏹',lv:25,cd:22,mp:45,type:'single',charge:1,pre:300,anim:'charge',mult:6.5,range:13,proj:'arrow',color:'#ff7a7a',d:'Concentra energia no arco e solta uma flecha perfurante de altíssimo dano.',fx:'shadow'}]},
 mago:{n:'Mago',i:'🪄',wi:'🪄',main:'int',base:{str:2,agi:4,int:11,vit:5},range:9,ranged:true,proj:'orb',pcol:'#9fc4ff',
  d:'Magia devastadora. Frágil, mas com enorme dano.',
  skills:[
   {n:'Bola de Fogo',i:'🔥',lv:1,cd:3,mp:10,type:'single',mult:2.4,range:10.5,proj:'big',color:'#ff8a3d',d:'Esfera flamejante em um alvo.'},
   {n:'Nova Gélida',i:'❄️',lv:3,cd:8,mp:18,type:'aoeSelf',mult:1.4,radius:4.2,slow:3500,fxMon:1,color:'#8fe3ff',d:'Explosão de gelo lançada sobre os monstros ao redor, que retarda os inimigos.'},
   {n:'Escudo Arcano',i:'💠',lv:5,cd:45,cdMin:45,mp:20,type:'buff',buffs:{shield:.35,dmg:.2},fixBuff:1,dur:10,fixDur:1,color:'#c79bff',d:'Por 10s: reduz 35% do dano recebido e aumenta em 20% o seu dano.'},
   {n:'Meteoro',i:'☄️',lv:8,cd:18,mp:45,type:'aoeTarget',meteor:true,mult:3.4,radius:4,range:11,color:'#ff6a2a',d:'Um meteoro devastador na área.'},
   {n:'Raio Arcano',i:'⚡',lv:12,cd:8,mp:26,type:'arcRay',mult:3,range:10.5,radius:3.5,dot:200,dotDur:4,slow:3000,color:'#9fc4ff',d:'Um raio arcano vai até os monstros: dano em área, 200 de dano por segundo durante 4s e lentidão.'},
   {n:'Cura Arcana',i:'💚',lv:15,cd:60,cdMin:60,mp:30,type:'heal',pct:.35,fixPct:1,hot:50,hotDur:5,color:'#6fdc7f',d:'Recupera 35% da sua vida máxima e depois cura 50 de vida por segundo durante 5s. Cura só você.'},
   {n:'Tempestade de Gelo',i:'🌨️',lv:20,cd:16,mp:50,type:'aoeTarget',mult:2.4,radius:5.5,range:11,slow:3500,stun:1500,fixStun:1,ice:1,color:'#8fe3ff',d:'Nevasca em grande área: pedras de gelo prendem os monstros atingidos, petrificando-os por 1,5s.'},
   {n:'Apocalipse',i:'🌌',lv:25,cd:40,mp:90,type:'aoeTarget',meteor:true,balls:3,gap:420,mult:7,radius:6.5,range:12,color:'#ff3a2a',d:'Três bolas de fogo caem em sequência, pela diagonal, na área (dano total mantido).'}]},
 assassino:{n:'Assassino',i:'🥷',wi:'🔪',main:'agi',base:{str:4,agi:12,int:4,vit:5},range:2.4,ranged:false,combo:true,
  d:'Lâminas e sombras. +20% vel. de ataque, +3% crítico, -10% vida e -20% de dano base (habilidades com +40% de dano). Encadeie habilidades em COMBOS: bônus de dano, mana de volta e recargas reiniciadas.',
  skills:[
   {n:'Corte Rápido',i:'🔪',lv:1,cd:5,mp:6,type:'xslash',mult:3.2,range:3.4,color:'#c79bff',anim:'both',after:[1,3],cbonus:.4,d:'Cruza os braços e solta um corte em "X" com as duas lâminas: o corte avança 1 m à frente e fere todos os monstros no caminho. COMBO após Passo Sombrio ou Dança das Lâminas.'},
   {n:'Passo Sombrio',i:'💨',lv:3,cd:7,mp:12,type:'dash',mult:1.2,range:6,knee:1,aoeR:1.6,maxT:3,anim:'stomp',color:'#8f7aff',d:'Avança até o alvo (alcance curto) com uma joelhada: ao acertar solta fumaça e fere até 3 monstros bem próximos uns dos outros. Abertura de combo.'},
   {n:'Chuva de Adagas',i:'🗡️',lv:5,cd:10,mp:16,type:'daggerFan',mult:6.05,range:8,dagMin:1,dagMax:5,color:'#e0c4ff',after:[1,0],cbonus:.5,d:'Lança adagas em leque (1 no nível 1, até 5 no nível máximo), com dano em área. Elas ficam presas no chão por 2s e voltam ao personagem causando dano de novo. Use a habilidade de novo enquanto estiverem presas para chamá-las de volta na hora. COMBO após Passo Sombrio ou Corte Rápido.'},
   {n:'Dança das Lâminas',i:'🌬️',lv:8,cd:9,mp:18,type:'aoeSelf',mult:1.6,radius:3.8,color:'#ff7ad9',anim:'spin',after:[0,1,2],cbonus:.6,reset:[1],blades:1,d:'O personagem gira com as lâminas, lançando lâminas que acompanham o giro e ferem todos em volta. COMBO reinicia o Passo Sombrio.'},
   {n:'Marca da Morte',i:'☠️',lv:12,cd:14,mp:20,type:'mark',mult:.6,range:9,mark:6,recall:20,color:'#ff4a6a',after:[3],cbonus:.3,d:'Lança uma faca no alvo: causa um pouco de dano e o marca por 6s (alvo marcado recebe +35% de dano). Use de novo enquanto a marca durar para voar até o alvo (até 20 m).'},
   {n:'Véu Sombrio',i:'🌑',lv:15,cd:40,cdMin:40,mp:25,type:'buff',buffs:{evade:.35,crit:.3,haste:.3},dur:20,fixDur:1,color:'#7a6aff',d:'+35% esquiva, +30% crítico e +30% velocidade por 20s.'},
   {n:'Manto Fumaça',i:'🌫️',lv:20,cd:30,mp:30,type:'cloak',buffs:{haste:.4},fixBuff:1,dur:10,fixDur:1,jmult:.9,jrange:12,color:'#e8eef5',d:'O personagem some e só o manto, meio transparente, anda pelo mapa: +40% de velocidade e invisível para os monstros por 10s. Use de novo para saltar no monstro mais próximo com um golpe (o efeito do manto acaba).'},
   {n:'Estrela Sombria',i:'⭐',lv:25,cd:20,cdMin:20,mp:60,type:'hexStar',mult:8.3,range:12,starR:4.6,color:'#9a7bff',d:'Marca no chão uma estrela de 6 pontas dentro de um círculo e voa em linha reta de ponta a ponta (fumaça em cada ponta). Ao terminar, causa dano em todos os monstros dentro da estrela.'}]},
 cavaleiro:{n:'Cavaleiro Pesado',i:'🛡️',wi:'🗡️',main:'str',base:{str:8,agi:3,int:3,vit:13},range:2.6,ranged:false,
  d:'Espada e escudo. Defesa +40% e vida +15%. Converte defesa em dano.',
  skills:[
   {n:'Golpe de Escudo',i:'🛡️',lv:1,cd:3,mp:8,type:'single',mult:1.2,defMult:1.0,range:3.2,anim:'shield',color:'#9fc4ff',d:'Golpe com o escudo: o braço do escudo bate no alvo. Dano + parte da sua DEFESA.'},
   {n:'Investida do Escudo',i:'🐂',lv:3,cd:8,mp:12,type:'dash',mult:1.2,defMult:.8,range:10,color:'#8fd3ff',d:'Avança com o escudo e converte defesa em dano.'},
   {n:'Postura Defensiva',i:'🏯',lv:5,cd:60,cdMin:35,mp:18,type:'buff',buffs:{shield:.35},dur:60,fixDur:1,color:'#7fa6d9',d:'Auto-buff (só em você) por 1 minuto: -35% de dano recebido. Recarga: 60s no rank 1 até 35s no rank máximo.'},
   {n:'Bastião',i:'⚙️',lv:8,cd:120,cdMin:90,mp:25,type:'buff',buffs:{defdmg:.6,defloss:.6},fixBuff:1,dur:60,fixDur:1,color:'#ffd27a',d:'Auto-buff por 1 minuto: converte 60% da sua DEFESA em força (a defesa cai 60% e todo ataque ganha esse valor como dano). Recarga: 120s no rank 1 até 90s no máximo.'},
   {n:'Hell Crasher',i:'💢',lv:12,cd:12,mp:28,type:'aoeSelf',mult:.8,defMult:1.5,radius:4.5,slow:3000,anim:'jump',delay:650,crest:1,color:'#ffb347',d:'Salta bem alto e crava o escudo no chão, marcando um enorme brasão de escudo em chamas: dano em área baseado na DEFESA e lentidão.'},
   {n:'Vontade de Ferro',i:'🩹',lv:15,cd:60,cdMin:60,mp:25,type:'heal',pct:.3,color:'#6fdc7f',d:'Recupera 30% da sua vida máxima. Cura só você.'},
   {n:'Escudo Voador',i:'🥏',lv:20,cd:24,mp:40,type:'shieldThrow',mult:1.3,defMult:1.0,range:8,fspd:24,spin:.8,pierce:.5,anim:'throw',color:'#9fd0ff',d:'Arremessa o escudo para frente, ferindo (perfurante) todos que acertar. No alcance máximo ele gira por um instante causando dano em área e volta rápido para você. Sem escudo enquanto ele voa.'},
   {n:'Raio do Escudo',i:'🔆',lv:25,cd:22,mp:45,type:'shieldBeam',mult:.9,defMult:1.6,range:15,pierce:.5,dur:1.5,beam:1.5,anim:'beam',color:'#fff2a8',d:'Bate a espada no escudo e solta um raio concentrado por 1,5s à frente, causando dano perfurante em tudo que ele atravessa.'},
   {n:'Égide do Guardião',i:'🔰',lv:30,cd:60,cdMin:60,mp:50,type:'buff',ward:3000,dur:30,fixDur:1,color:'#7fd8ff',d:'Cria um escudo que absorve 3000 de dano por 30s: você só perde vida depois que o escudo quebrar. Em grupo, todos os membros próximos também recebem o escudo. Funciona na Arena PK; não funciona em duelo (é cancelado quando o duelo começa).'}]},
 tanque:{n:'Tanque',i:'⛓️',wi:'🔨',main:'vit',base:{str:6,agi:2,int:2,vit:14},range:2.8,ranged:false,
  d:'O mais resistente: DEFESA em dobro, vida +50%. Puxa, atordoa, PROVOCA os monstros para levar o dano e protege o grupo por perto.',
  skills:[
   {n:'Gancho de Corrente',i:'🎣',lv:1,cd:7,mp:10,type:'single',mult:.9,range:10,proj:'hook',pull:true,stun:1200,color:'#9fb4c8',d:'Arremessa o gancho, PUXA o alvo até você e o atordoa.'},
   {n:'Pisão Sísmico',i:'🦶',lv:3,cd:9,mp:14,type:'aoeSelf',mult:.5,radius:4,stun:1000,anim:'stomp',color:'#c9a56b',d:'Pisa com força: pedras sobem do chão e o chão racha (efeito de 2s). Dano em área e ATORDOA os inimigos.'},
   {n:'Provocar',i:'📢',lv:5,cd:16,mp:16,type:'taunt',radius:9,buffs:{shield:.35},grp:{pshd:.15},dur:8,color:'#d8b98a',d:'Provoca todos ao redor: eles passam a te focar. -35% de dano recebido para você e -15% para o grupo por perto, por 8s.'},
   {n:'Correntes de Aço',i:'🔗',lv:8,cd:13,mp:22,type:'chainPull',mult:.4,range:10,radius:6,cnt:5,stun:3000,pvpStun:1000,color:'#8fb0d0',d:'Lança correntes que prendem até 5 monstros e os juntam no centro, atordoando-os por 3s (1s em jogadores, quando o PvP existir).'},
   {n:'Golpe Ascendente',i:'⏫',lv:12,cd:15,mp:28,type:'aoeSelf',mult:.8,radius:4.5,lift:1600,delay:600,anim:'sumo',color:'#ffd27a',d:'Bate mãos e pés no chão como um lutador de sumô e lança os inimigos para o alto, atordoados. Alvos com esquiva alta podem escapar.'},
   {n:'Muralha de Ferro',i:'🧱',lv:15,cd:180,cdMin:180,cdAlly:360,mp:30,type:'buff',ally:1,buffs:{shield:.5,evade:.1},grp:{pshd:.2},evMin:.1,evMax:.3,fixBuff:1,dur:20,fixDur:1,color:'#a8b4bc',d:'Buff de 20s: -50% de dano recebido e +10% de esquiva (até +30% no nível máximo). O grupo por perto recebe -20% de dano. Recarga 180s. Também pode ser lançada em outro jogador (clique no personagem dele), com recarga de 360s.'},
   {n:'Sentença do Colosso',i:'🗿',lv:25,cd:40,mp:55,type:'roll',mult:.6,radius:2.4,range:10,dur:4,fixDur:1,stun:500,color:'#fff2a8',d:'Rola pelo mapa por 4s batendo nos monstros. Ao bater em parede, pedra ou árvore, ricocheteia e muda de sentido.'}]}, pierrot:{n:'Pierrot',i:'🤡',wi:'🤺',main:'agi',base:{str:3,agi:12,int:4,vit:4},range:2.6,ranged:false,
  d:'Palhaço acrobata: frágil, mas com CRÍTICO alto e muita SORTE (mais raros, engastes e épicos +0~+4). Florete, estocadas e CLONES. Golpe final de habilidade em chefe ou baú: +50% de sorte no drop.',
  skills:[
   /* v1.69 — Pierrot refeito: recargas fixas (cdMin = cd), clones que atacam sozinhos, Grand Finale removido (7 habilidades) */
   {n:'Estocada',i:'🤺',lv:1,cd:4,cdMin:4,mp:6,type:'single',mult:2.1,range:3.4,color:'#ff6b9a',echo:1,d:'Estocada veloz de florete. Os clones ativos repetem a estocada.'},
   {n:'Florete Voador',i:'🎭',lv:3,cd:10,cdMin:10,mp:14,type:'foilThrow',anim:'throw',mult:.9,range:9,dur:5,fixDur:1,cloneN:1,cloneMult:1,color:'#ff9ad0',d:'Parado, arremessa o florete (fere quem estiver no caminho). No fim do alcance surge um CLONE seu que ataca o alvo por 5s — os monstros passam a focar o clone. Uma marca mostra quem é o clone e quem é você.'},
   {n:'Passo de Bailarino',i:'💃',lv:5,cd:10,cdMin:10,mp:12,type:'foilStep',range:7,dur:3,fixDur:1,buffs:{haste:.2},fixBuff:1,color:'#ffd27a',d:'Crava o florete no chão e salta para a frente (+20% de velocidade por 3s). Use de novo em até 3s para TROCAR de lugar com o florete. Depois de 3s o florete some.'},
   {n:'Truque da Sorte',i:'🍀',lv:8,cd:30,mp:20,type:'buff',buffs:{crit:.3,luck:.6},dur:15,color:'#6fdc7f',d:'+30% crítico e +60% de SORTE nos drops por 15s.'},
   {n:'Estocada Tripla',i:'⚔️',lv:12,cd:6,cdMin:6,mp:22,type:'multi',hits:3,fixHits:1,mult:1.15,range:3.6,color:'#ff6b9a',echo:1,d:'Três estocadas seguidas no alvo (sempre 3 golpes). Os clones ativos repetem as estocadas.'},
   {n:'Clones Ilusórios',i:'👥',lv:15,cd:40,cdMin:40,mp:30,type:'clone',cloneN:3,cloneMult:.5,seek:9,dur:10,fixDur:1,color:'#c79bff',d:'3 clones giram ao seu redor por 10s. Quando um monstro entra no raio de ação, eles avançam e dão ataques básicos — cada clone escolhe um monstro diferente (se houver só um, todos atacam o mesmo).'},
   {n:'Redemoinho Circense',i:'🎪',lv:20,cd:12,cdMin:12,mp:38,type:'aoeMulti',anim:'spin3',hits:3,fixHits:1,gap:500,maxT:3,cloneSpin:.2,mult:.95,radius:4.4,color:'#ff4a8a',d:'3 giros em 1,5s; cada giro fere até 3 monstros. Cada clone ativo também dá 1 giro, com 20% do seu dano.'},
    {n:'Kbum',i:'💣',lv:25,cd:18,cdMin:18,mp:45,type:'bomb',anim:'throw',mult:3.2,radius:4,range:9,fuse:3,color:'#ff7a1a',d:'Joga uma bomba na direção dos monstros. Ela pisca e cresce numa contagem de 3 segundos e então EXPLODE, causando dano em área.'}]}
};
/* Elemento visual de cada habilidade (efeitos no chão, partículas): wind, fire, ice, water, lightning, earth, poison, shadow, holy, blood, steel, arcane, nature, circus */
const SKFX={guerreiro:['steel','wind','wind','fire','earth','blood','fire','steel'],arqueiro:['wind','water','wind','fire','wind','ice','lightning','shadow'],
 mago:['fire','ice','arcane','fire','lightning','nature','ice','fire'],assassino:['shadow','shadow','steel','wind','blood','shadow','lightning','shadow'],
 cavaleiro:['steel','earth','holy','holy','earth','nature','holy','holy'],tanque:['impacto','impacto','impacto','impacto','impacto','impacto','impacto','impacto'],
 pierrot:['circus','wind','circus','nature','circus','arcane','wind','fire']};
/* v3.7.0: +2 habilidades de dano por classe (golpes finais), buffs de grupo (Cavaleiro, Arqueiro, Mago) e debuffs do Assassino.
   Tipos novos: wave (corte/onda em linha à frente), nuke (área no alvo, em pulsos), pbuff (buff/cura em você e no grupo por perto), debuff (no alvo: prende, tira mana, tira defesa).
   Buffs de grupo usam chaves próprias (pdmg, pcrit, pev, pshd, hpf) para SOMAR com os buffs da classe em vez de substituir. */
{
  const ADD = {
    guerreiro: [
      {n:'Lâmina do Dragão',i:'🐉',lv:30,cd:18,mp:60,type:'wave',mult:7.5,range:11,w:2.6,delay:300,anim:'stab',color:'#ff9a4a',d:'Concentra força na espada e solta uma onda de corte em forma de dragão: atravessa tudo em linha reta por 11 m.'},
      {n:'Cataclismo',i:'🏔️',lv:35,cd:40,mp:90,type:'aoeMulti',hits:3,fixHits:1,gap:450,mult:4.2,radius:6,stun:800,fixStun:1,anim:'sky',color:'#ffcf6b',d:'Ergue a espada e golpeia o chão 3 vezes: cada impacto racha o chão em volta, causa dano em grande área e atordoa por 0,8s.'}],
    arqueiro: [
      {n:'Chuva Celestial',i:'🌠',lv:30,cd:24,mp:55,type:'nuke',mult:2.2,hits:5,gap:220,delay:500,radius:5,range:12,color:'#bfe3ff',d:'Atira para o céu e faz cair 5 rajadas de flechas de luz na área do alvo.'},
      {n:'Disparo do Cometa',i:'💫',lv:35,cd:30,mp:70,type:'wave',mult:9,range:16,w:2.2,delay:350,anim:'charge',color:'#9fd8ff',d:'Carrega o arco e solta uma flecha-cometa que atravessa tudo em linha reta por 16 m.'},
      {n:'Bênção da Natureza',i:'🌿',lv:18,cd:30,cdMin:30,mp:40,type:'pbuff',heal:1000,radius:20,color:'#6fdc7f',d:'Recupera 1000 de vida em você e nos membros do grupo por perto (até 20 m).'},
      {n:'Olho do Falcão',i:'🦅',lv:22,cd:60,cdMin:60,mp:50,type:'pbuff',buffs:{pev:.2,pcrit:.05,pdmg:.2},fixBuff:1,dur:20,fixDur:1,radius:20,color:'#ffd27a',d:'Por 20s, em você e no grupo por perto: +20% de esquiva, +5% de chance de crítico e +20% de ataque (mágico ou de espada, conforme a classe de quem recebe).'}],
    mago: [
      {n:'Julgamento Trovejante',i:'🔱',lv:30,cd:26,mp:70,type:'nuke',mult:2.6,hits:4,gap:300,delay:450,radius:5,range:12,stun:600,fixStun:1,color:'#bfe3ff',d:'Um círculo arcano se abre sobre o alvo e 4 raios caem em sequência: dano em área e atordoamento curto.'},
      {n:'Supernova',i:'🌟',lv:35,cd:45,mp:120,type:'nuke',mult:10,hits:1,delay:1200,radius:7,range:12,slow:3000,color:'#ff7a3d',d:'Concentra uma estrela no alvo que explode depois de 1,2s em área enorme, deixando os sobreviventes lentos.'},
      {n:'Poder Arcano',i:'🔮',lv:20,cd:90,cdMin:90,mp:60,type:'pbuff',buffs:{pdmg:.2,hpf:1000},fixBuff:1,dur:60,fixDur:1,radius:20,color:'#c79bff',d:'Por 60s, em você e no grupo por perto: +20% de ataque (mágico ou de espada, conforme a classe de quem recebe) e +1000 de vida.'}],
    assassino: [
      {n:'Tempestade de Lâminas',i:'🌪️',lv:30,cd:18,mp:55,type:'aoeMulti',hits:5,fixHits:1,gap:220,mult:1.3,radius:4.5,anim:'spin',after:[0,2,3],cbonus:.4,color:'#c79bff',d:'Gira 5 vezes envolto em lâminas de sombra, ferindo todos ao redor. COMBO após Corte Rápido, Chuva de Adagas ou Dança das Lâminas.'},
      {n:'Corte Fantasma',i:'👻',lv:35,cd:22,mp:60,type:'wave',mult:4.5,range:9,w:2.4,delay:200,after:[8,6],cbonus:.5,color:'#9a7bff',d:'Um corte de sombra avança 9 m à frente e fere tudo no caminho. COMBO após Tempestade de Lâminas ou Manto Fumaça.'},
      {n:'Correntes Sombrias',i:'🕸️',lv:18,cd:30,cdMin:30,mp:30,type:'debuff',mult:.4,range:10,root:10000,fixRoot:1,rootCap:10000,color:'#7a6aff',d:'Debuff: correntes de sombra prendem o alvo (monstro ou jogador) no chão por 10s — ele não anda, mas ainda ataca. Chefes resistem (ficam presos menos tempo).'},
      {n:'Maldição Sombria',i:'💀',lv:22,cd:25,cdMin:25,mp:30,type:'debuff',mult:.4,range:10,mpDrain:1000,ddown:.3,ddur:5,color:'#ff4a6a',d:'Debuff: amaldiçoa o alvo — tira 1000 de mana (jogador) e 30% da defesa por 5s (jogador ou monstro).'}],
    cavaleiro: [
      {n:'Queda da Fortaleza',i:'🏰',lv:30,cd:26,mp:60,type:'nuke',mult:1,defMult:2.5,hits:1,delay:700,radius:5,range:10,slow:3000,anim:'jump',color:'#ffd27a',d:'Salta e cai com o escudo sobre o alvo: dano em área baseado na DEFESA e lentidão.'},
      {n:'Onda do Bastião',i:'🌊',lv:35,cd:20,mp:55,type:'wave',mult:.8,defMult:2.2,range:12,w:3,delay:300,anim:'shield',color:'#9fd0ff',d:'Bate o escudo no chão e solta uma onda de choque em linha por 12 m, baseada na DEFESA.'},
      {n:'Muralha Sagrada',i:'⛪',lv:18,cd:60,cdMin:60,mp:50,type:'pbuff',buffs:{pshd:.25},fixBuff:1,dur:30,fixDur:1,radius:20,color:'#7fd8ff',d:'Escudo sagrado por 30s em você e no grupo por perto: -25% de dano recebido.'},
      {n:'Corte d\'Água',i:'💧',lv:40,cd:14,mp:55,type:'wave',mult:1.1,defMult:2.0,range:10,w:3.4,delay:220,anim:'stab',wslash:1,color:'#7fd8ff',d:'Gira a espada num arco de água que avança 10 m à frente, cortando tudo no caminho (dano baseado na DEFESA). Espirra água e deixa ondas no chão.'}],
    tanque: [
      {n:'Martelo do Titã',i:'🔨',lv:30,cd:24,mp:60,type:'aoeMulti',hits:2,fixHits:1,gap:600,mult:1.2,radius:5.5,stun:1500,fixStun:1,anim:'stomp',color:'#c9a56b',d:'Bate o martelo no chão 2 vezes: dano em área e atordoa por 1,5s.'},
      {n:'Avalanche de Correntes',i:'⛓️',lv:35,cd:26,mp:60,type:'wave',mult:1.4,range:11,w:3,delay:300,stun:1200,fixStun:1,color:'#8fb0d0',d:'Lança uma avalanche de correntes em linha por 11 m: fere e atordoa por 1,2s tudo no caminho.'}],
    pierrot: [
      {n:'Grande Final',i:'🎆',lv:30,cd:22,mp:60,type:'aoeMulti',hits:4,fixHits:1,gap:350,mult:1.6,radius:5,anim:'spin3',color:'#ff7ad9',d:'O espetáculo termina com 4 explosões de fogos em volta do Pierrot, ferindo todos ao redor.'},
      {n:'Chuva de Facas',i:'🃏',lv:35,cd:20,mp:55,type:'nuke',mult:1.3,hits:5,gap:200,delay:400,radius:4.5,range:10,color:'#ffd27a',d:'Joga facas de circo para o alto: 5 chuvas de facas caem na área do alvo.'}]
  };
  const FX = { guerreiro: ['fire', 'earth'], arqueiro: ['lightning', 'lightning', 'nature', 'wind'], mago: ['lightning', 'fire', 'arcane'], assassino: ['shadow', 'shadow', 'shadow', 'blood'], cavaleiro: ['holy', 'holy', 'holy', 'water'], tanque: ['impacto', 'impacto'], pierrot: ['circus', 'circus'] };
  for (const k in ADD) { const n = CLASSES[k].skills.length; SKFX[k].length = Math.min(SKFX[k].length, n); while (SKFX[k].length < n) SKFX[k].push('holy'); CLASSES[k].skills.push(...ADD[k]); SKFX[k].push(...FX[k]); }
}
for(const k in SKFX)CLASSES[k].skills.forEach((s,i)=>{s.fx=SKFX[k][i];});
/* ===== v4.43.0: NECROMANTE e DRUIDA (v4.52.0: abertos a todos) =====
   bc = classe de base: usam as armas, os equipamentos e as tabelas do Mago; gm = não aparecem na criação de personagem nem no sorteio de armas.
   vis = quem são os invocados (clone); mel = golpe corpo a corpo mesmo sendo classe à distância; sem = área sem os projéteis antigos; form = transformação; drain = parte do dano vira vida; dreno = feixe contínuo (hits pulsos a cada gap ms) */
CLASSES.necromante = { n: 'Necromante', i: '💀', wi: '🪄', main: 'int', base: { str: 2, agi: 4, int: 11, vit: 5 }, range: 9, ranged: true, proj: 'orb', pcol: '#8fe0a0', bc: 'mago',
  d: 'Magia sombria: lanças de osso, maldições e um exército de esqueletos e zumbis que lutam por você.',
  skills: [
   { n: 'Lança de Osso', i: '🦴', lv: 1, cd: 3, mp: 10, type: 'wave', mult: 2.3, range: 9.5, w: 1.8, delay: 220, color: '#d8cda8', fx: 'shadow', d: 'Uma lança de osso atravessa em linha reta tudo o que estiver no caminho, por 9,5 m.' },
   { n: 'Erguer Esqueletos', i: '☠️', lv: 3, cd: 25, cdMin: 25, mp: 25, type: 'clone', cloneN: 3, cloneMult: .4, seek: 16, dur: 20, fixDur: 1, vis: 'esq', ck: 's', shp: .30, prov: .5, color: '#8fe0a0', fx: 'shadow', d: '3 esqueletos guerreiros saem da terra e lutam por você. Cada um tem vida própria (30% da sua) e chama a atenção dos monstros: cai quando a vida acaba ou depois de 20s.' },
   { n: 'Explosão de Cadáver', i: '💥', lv: 5, cd: 7, mp: 18, type: 'nuke', mult: 3, hits: 1, fixHits: 1, delay: 450, radius: 3.6, range: 9.35, color: '#b03a30', fx: 'blood', d: 'Restos mortais brotam sob o alvo e explodem, ferindo todos em volta.' },
   { n: 'Dreno de Vida', i: '🩸', lv: 8, cd: 9, mp: 20, type: 'dreno', mult: .56, hits: 5, fixHits: 1, gap: 320, range: 9.35, drain: .35, color: '#c03a3a', fx: 'blood', d: 'Um feixe de sangue prende o alvo e suga a vida dele para você em 5 pulsos: 35% do dano volta como vida (até 4% da sua vida por pulso). Se o alvo morrer, o feixe passa para outro inimigo perto. A árvore pode dar mais feixes.' },
   { n: 'Maldição da Fraqueza', i: '👁️', lv: 12, cd: 18, mp: 25, type: 'debuff', mult: .6, range: 10, ddown: .35, ddur: 8, color: '#8a5cf0', fx: 'shadow', d: 'Amaldiçoa o alvo: -35% de defesa por 8s.' },
   { n: 'Armadura de Ossos', i: '🦴', lv: 15, cd: 45, cdMin: 45, mp: 30, type: 'buff', buffs: { shield: .4, dmg: .1 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#d8cda8', fx: 'earth', d: 'Ossos giram ao seu redor por 15s: -40% de dano recebido e +10% de dano.' },
   { n: 'Prisão de Ossos', i: '⛓️', lv: 20, cd: 18, mp: 40, type: 'aoeTarget', sem: 1, mult: 1.7, radius: 3.6, range: 9.35, stun: 2200, fixStun: 1, color: '#d8cda8', fx: 'shadow', d: 'Garras de osso saem do chão, ferem e prendem os inimigos da área por 2,2s.' },
   { n: 'Erguer Zumbis', i: '🧟', lv: 25, cd: 45, cdMin: 45, mp: 45, type: 'clone', cloneN: 2, cloneMult: 1.2, seek: 15, dur: 20, fixDur: 1, vis: 'zumbi', ck: 'z', shp: .80, prov: 1, color: '#7ab04a', fx: 'nature', d: '2 zumbis brutamontes se erguem. Cada golpe vale o triplo do golpe de um esqueleto, aguentam muito (80% da sua vida cada) e sempre provocam o monstro que atacam. Caem quando a vida acaba ou depois de 20s. Lutam junto com os esqueletos.' },
   { n: 'Nova de Praga', i: '🦠', lv: 28, cd: 16, mp: 50, type: 'aoeMulti', hits: 4, fixHits: 1, gap: 350, radius: 4.8, mult: 1.05, slow: 2500, color: '#7ab04a', fx: 'nature', d: 'Uma nuvem de praga se espalha em volta de você: 4 pulsos de dano e lentidão.' },
   { n: 'Enxame de Almas', i: '👻', lv: 30, cd: 12, mp: 45, type: 'multi', hits: 5, fixHits: 1, mult: 1.15, range: 9.35, color: '#8fe0a0', fx: 'arcane', d: '5 almas penadas voam até o alvo, uma atrás da outra.' },
   { n: 'Pacto Sombrio', i: '📕', lv: 22, cd: 60, cdMin: 60, mp: 50, type: 'pbuff', buffs: { pdmg: .2, pcrit: .05 }, fixBuff: 1, dur: 30, fixDur: 1, radius: 17, color: '#8a5cf0', fx: 'shadow', d: 'Você e o grupo por perto: +20% de dano e +5% de crítico por 30s.' },
   { n: 'Exército dos Mortos', i: '⚰️', lv: 35, cd: 45, mp: 110, type: 'nuke', mult: 2.1, hits: 6, fixHits: 1, gap: 350, delay: 600, radius: 6, range: 10, slow: 3000, color: '#8fe0a0', fx: 'shadow', d: 'A terra se abre e mãos, ossos e almas atacam a área 6 vezes.' }] };
CLASSES.druida = { n: 'Druida', i: '🌿', wi: '🪓', main: 'int', base: { str: 4, agi: 5, int: 9, vit: 6 }, range: 2.9, ranged: false, pcol: '#b8e08a', bc: 'mago',
  d: 'Guardião da natureza: magia de terra, vento e raio, uma matilha de lobos, e as formas de lobisomem e de urso em pé.',
  skills: [
   { n: 'Espinho da Terra', i: '🪨', lv: 1, cd: 3, mp: 10, type: 'wave', mult: 2.2, range: 8.5, w: 2, delay: 220, color: '#b08a5a', fx: 'earth', d: 'Pontas de rocha rasgam o chão em linha reta por 8,5 m.' },
   { n: 'Forma de Lobisomem', i: '🐺', lv: 3, cd: 40, cdMin: 40, mp: 20, type: 'transform', form: 'lobo', buffs: { haste: .3, aspd: .4, crit: .15, evade: .12 }, fixBuff: 1, dur: 30, fixDur: 1, color: '#9aa4b0', fx: 'nature', d: 'Vira lobisomem por 30s — AGILIDADE: +30% de velocidade, +40% de velocidade de ataque, +15% de crítico e +12% de esquiva. Ataca com as garras e lança as outras magias, que ficam mais rápidas e com recarga menor. Nesta forma não vira urso nem chama a matilha.' },
   { n: 'Forma de Urso', i: '🐻', lv: 20, cd: 120, cdMin: 120, mp: 35, type: 'transform', form: 'urso', buffs: { haste: .2, aspd: .5, crit: .1, flat: 10, dmg: 8, shield: .35 }, bcap: { dmg: 30 }, flatMin: 10, flatMax: 100, fixBuff: 1, dur: 30, fixDur: 1, color: '#a8703a', fx: 'nature', d: 'Vira um urso em pé por 30s, com a força da Fúria do Bárbaro: +10 de dano base no nível 1 (até +100 no nível 20), +800% de dano (9× o dano normal), +10% de crítico, +50% de velocidade de ataque, +20% de velocidade e -35% de dano recebido. Só o ataque básico funciona nesta forma.' },
   { n: 'Dilacerar', i: '🐾', lv: 8, cd: 6, mp: 18, type: 'multi', mel: 1, hits: 4, fixHits: 1, mult: 1.05, range: 3.8, color: '#c03a3a', fx: 'blood', d: '4 golpes de garra rápidos e pesados no alvo.' },
   { n: 'Pulverizar', i: '🐾', lv: 12, cd: 10, mp: 28, type: 'aoeSelf', mult: 2.4, radius: 5, delay: 450, stun: 900, fixStun: 1, anim: 'stomp', color: '#b08a5a', fx: 'earth', d: 'Golpeia o chão com as duas patas: fere e atordoa todos ao redor.' },
   { n: 'Vinhas Prendedoras', i: '🌱', lv: 15, cd: 16, mp: 32, type: 'aoeTarget', sem: 1, mult: 1.3, radius: 3.8, range: 9.35, stun: 2500, fixStun: 1, color: '#6fae4a', fx: 'nature', d: 'Raízes brotam na área do alvo e prendem os inimigos por 2,5s.' },
   { n: 'Tornado', i: '🌪️', lv: 20, cd: 14, mp: 40, type: 'wave', mult: 3.4, range: 12, w: 3.2, delay: 260, color: '#c8d8cc', fx: 'wind', d: 'Um tornado avança 12 m e fere tudo no caminho.' },
   { n: 'Chamado da Matilha', i: '🐾', lv: 22, cd: 40, cdMin: 40, mp: 45, type: 'clone', cloneN: 3, cloneMult: .55, seek: 17, dur: 60, fixDur: 1, vis: 'lobo', ck: 'w', shp: .40, prov: .4, color: '#9aa4b0', fx: 'nature', d: '3 lobos lutam ao seu lado. Cada um tem vida própria (40% da sua): some quando ela acaba ou depois de 60s. Só pode ser usado fora das formas de lobisomem e de urso.' },
   { n: 'Uivo Selvagem', i: '🌕', lv: 18, cd: 60, cdMin: 60, mp: 40, type: 'pbuff', buffs: { pdmg: .15, pcrit: .08 }, fixBuff: 1, dur: 25, fixDur: 1, radius: 17, color: '#d8c89a', fx: 'nature', d: 'Você e o grupo por perto: +15% de dano e +8% de crítico por 25s.' },
   { n: 'Casca de Carvalho', i: '🌳', lv: 10, cd: 40, cdMin: 40, mp: 30, type: 'buff', buffs: { shield: .3, evade: .08 }, fixBuff: 1, dur: 14, fixDur: 1, color: '#6fdc7f', fx: 'nature', d: 'A casca de um carvalho antigo cobre o corpo por 14s: -30% de dano recebido e +8% de esquiva.' },
   { n: 'Tempestade Viva', i: '⛈️', lv: 30, cd: 24, mp: 70, type: 'nuke', mult: 2.2, hits: 5, fixHits: 1, gap: 260, delay: 450, radius: 4.5, range: 10.2, stun: 400, fixStun: 1, color: '#9fd8ff', fx: 'lightning', d: '5 raios caem na área do alvo.' },
   { n: 'Fúria da Natureza', i: '🌋', lv: 35, cd: 45, mp: 110, type: 'aoeMulti', hits: 4, fixHits: 1, gap: 400, radius: 6.5, mult: 2.4, stun: 700, fixStun: 1, color: '#6fae4a', fx: 'earth', d: 'Terremoto, raízes, vento e raios em volta de você: 4 ondas de dano.' }] };
/* ===== v5.1.0: 6 CLASSES NOVAS (em teste: só a conta GM cria) =====
   gm = não aparece para os jogadores nem no sorteio • bc = classe de base (armas, equipamentos e tabelas) • a arma na mão é desenhada pela classe (CLW, no index.html) */
CLASSES.monge = { n: 'Monge', i: '👊', wi: '👊', main: 'agi', base: { str: 6, agi: 10, int: 2, vit: 6 }, range: 2.5, ranged: false, pcol: '#ffd98a', bc: 'assassino',
  d: 'Luta com as mãos: socos, chutes e a força interior. Cada golpe básico junta FOCO (+4% de dano por golpe, até +20%, por 5s).',
  skills: [
   { n: 'Punho de Pedra', i: '👊', lv: 1, cd: 3, mp: 8, type: 'multi', hits: 3, fixHits: 1, mult: .95, range: 3.4, color: '#e0b070', fx: 'impacto', d: 'Três socos pesados seguidos no alvo.' },
   { n: 'Voadora', i: '🦶', lv: 3, cd: 7, mp: 12, type: 'dash', mult: 1.7, range: 9, color: '#efe6d2', fx: 'impacto', d: 'Salta com a perna esticada até o alvo, a até 9 m, e acerta com a sola do pé.' },
   { n: 'Chute Rodado', i: '🌀', lv: 5, cd: 7, mp: 16, type: 'aoeSelf', mult: 2.3, radius: 4, delay: 250, color: '#ffc46a', fx: 'impacto', d: 'Dois giros no ar com a perna esticada: acerta todos em volta.' },
   { n: 'Postura do Tigre', i: '🐯', lv: 8, cd: 45, cdMin: 45, mp: 24, type: 'buff', buffs: { dmg: .3, crit: .1, aspd: .2 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#f0c890', fx: 'impacto', d: 'Por 15s: +30% de dano, +10% de crítico e +20% de velocidade de ataque.' },
   { n: 'Chute de Ruptura', i: '💢', lv: 12, cd: 10, mp: 26, type: 'wave', mult: 2.5, range: 6.5, w: 3, delay: 240, stun: 1200, fixStun: 1, color: '#f0e2c4', fx: 'impacto', d: 'Gira e chuta de frente com tanta força que o ar empurrado fere e atordoa por 1,2s quem estiver na frente.' },
   { n: 'Respiração Interior', i: '🧘', lv: 15, cd: 40, cdMin: 40, mp: 28, type: 'buff', buffs: { haste: .2, evade: .2, crit: .08 }, fixBuff: 1, dur: 14, fixDur: 1, color: '#8fe0b0', fx: 'impacto', d: 'Controla a respiração por 14s: +20% de velocidade, +20% de esquiva e +8% de crítico.' },
   { n: 'Corpo de Ferro', i: '🛡️', lv: 20, cd: 45, cdMin: 45, mp: 30, type: 'buff', buffs: { shield: .4, evade: .1 }, fixBuff: 1, dur: 12, fixDur: 1, color: '#c9b48a', fx: 'impacto', d: 'Endurece o corpo por 12s: -40% de dano recebido e +10% de esquiva.' },
   { n: 'Calcanhar da Montanha', i: '⛰️', lv: 25, cd: 18, mp: 45, type: 'aoeSelf', mult: 4.6, radius: 5, delay: 650, stun: 1000, fixStun: 1, anim: 'jump', color: '#c08a4a', fx: 'impacto', d: 'Mortal bem alto e o calcanhar desce como um machado: o chão se parte, fere e atordoa por 1s.' },
   { n: 'Punho do Dragão', i: '🐉', lv: 30, cd: 16, mp: 55, type: 'wave', mult: 5.6, range: 12, w: 2.6, delay: 300, color: '#ffb03a', fx: 'impacto', d: 'Um único soco perfeito: a pressão do ar abre um sulco no chão e atravessa tudo por 12 m.' },
   { n: 'Mil Golpes', i: '💥', lv: 35, cd: 40, mp: 95, type: 'aoeMulti', hits: 7, fixHits: 1, gap: 190, mult: 1.75, radius: 5.5, color: '#ffd98a', fx: 'impacto', d: 'Socos e chutes rápidos demais para o olho: 7 ondas de golpes em volta de você, fechando com o calcanhar.' }] };
CLASSES.lanceiro = { n: 'Lanceiro Dracônico', i: '🔱', wi: '🔱', main: 'str', base: { str: 11, agi: 5, int: 2, vit: 7 }, range: 3.6, ranged: false, pcol: '#8fe0e0', bc: 'guerreiro',
  d: 'Mestre da lança: estocadas, giros, arremessos e saltos. Bate de mais longe que os outros guerreiros, tudo no corpo a corpo.',
  skills: [
   { n: 'Estocada Longa', i: '🔱', lv: 1, cd: 3, mp: 8, type: 'wave', mult: 2.4, range: 7, w: 1.8, delay: 180, anim: 'stab', color: '#bfe8ee', fx: 'impacto', d: 'Uma estocada que atravessa todos em linha reta por 7 m.' },
   { n: 'Giro da Lança', i: '🌪️', lv: 3, cd: 7, mp: 14, type: 'aoeMulti', hits: 3, fixHits: 1, gap: 210, mult: .85, radius: 4.6, slow: 2000, color: '#d8e0dc', fx: 'impacto', d: 'Gira o corpo inteiro com a lança esticada, três voltas: fere e deixa lentos todos em volta.' },
   { n: 'Mortal do Dragão', i: '🐲', lv: 5, cd: 9, mp: 18, type: 'dash', mult: 2.9, range: 10, knee: 1, aoeR: 3.4, maxT: 6, hd: 470, stun: 700, fixStun: 1, color: '#d9c39a', fx: 'impacto', d: 'Um mortal para a frente até o alvo, a até 10 m, e a lança desce com tudo no chão: a terra se levanta, fere até 6 inimigos e atordoa por 0,7s.' },
   { n: 'Escamas Vivas', i: '🐉', lv: 8, cd: 45, cdMin: 45, mp: 22, type: 'buff', buffs: { shield: .35, dmg: .1 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#8fb8ae', fx: 'impacto', d: 'Escamas de dragão cobrem o corpo por 15s: -35% de dano recebido e +10% de dano.' },
   { n: 'Lança Arremessada', i: '☄️', lv: 12, cd: 9, mp: 24, type: 'single', mult: 4, range: 12, pierce: .3, pre: 250, proj: 'arrow', anim: 'throw', color: '#e6ecea', fx: 'impacto', d: 'Arremessa a lança com toda a força no alvo, a até 12 m: ignora 30% da defesa. Pela árvore, ela pode ficar girando no lugar e ferir todos em volta.' },
   { n: 'Rugido Ancestral', i: '📣', lv: 15, cd: 60, cdMin: 60, mp: 35, type: 'pbuff', buffs: { pdmg: .15, pcrit: .05 }, fixBuff: 1, dur: 30, fixDur: 1, radius: 17, color: '#e8cfa0', fx: 'impacto', d: 'Você e o grupo por perto: +15% de dano e +5% de crítico por 30s.' },
   { n: 'Moinho de Guerra', i: '🎡', lv: 20, cd: 15, mp: 40, type: 'wave', mult: 5.2, range: 6.5, w: 4.2, delay: 760, stun: 1200, fixStun: 1, color: '#d9c39a', fx: 'impacto', d: 'Roda a lança sobre a cabeça para ganhar força e desce o golpe à frente: o chão se abre por 6,5 m, fere e atordoa por 1,2s.' },
   { n: 'Coração Dracônico', i: '❤️‍🔥', lv: 25, cd: 45, cdMin: 45, mp: 32, type: 'buff', buffs: { dmg: .25, crit: .08 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#e0a890', fx: 'impacto', d: 'O coração do dragão bate junto com o seu por 15s: +25% de dano e +8% de crítico.' },
   { n: 'Voadora da Haste', i: '🦵', lv: 30, cd: 16, mp: 55, type: 'dash', mult: 7.4, range: 10, knee: 1, aoeR: 2.8, maxT: 4, hd: 430, stun: 1000, fixStun: 1, color: '#e6d6b4', fx: 'impacto', d: 'Finca a lança no chão, toma impulso nela e voa até o alvo, a até 10 m, com a perna direita esticada: fere até 4 inimigos e atordoa por 1s.' },
   { n: 'Cem Estocadas', i: '🔱', lv: 35, cd: 42, mp: 95, type: 'aoeMulti', hits: 7, fixHits: 1, gap: 200, mult: 1.95, radius: 6, color: '#e6ecea', fx: 'impacto', d: 'Estocadas, varridas e giros sem parar: 7 ondas de golpes em volta de você, e a última crava a lança e levanta a terra.' }] };
CLASSES.bardo = { n: 'Bardo', i: '🎻', wi: '🎻', main: 'int', base: { str: 2, agi: 6, int: 10, vit: 5 }, range: 9, ranged: true, proj: 'orb', pcol: '#ffd98b', bc: 'mago',
  d: 'A música é a arma: canções que encorajam e protegem o grupo, melodias que confundem e adormecem quem escuta e poucas notas que ferem.',
  skills: [
   { n: 'Nota Cortante', i: '🎵', lv: 1, cd: 3, mp: 9, type: 'wave', mult: 2.2, range: 10, w: 2, delay: 200, color: '#ffd98a', fx: 'som', d: 'Uma onda de som afiada corta em linha reta por 10 m.' },
   { n: 'Canção de Guerra', i: '🥁', lv: 3, cd: 45, cdMin: 45, mp: 28, type: 'pbuff', buffs: { pdmg: .2, paspd: .15, pcrit: .05 }, fixBuff: 1, dur: 30, fixDur: 1, radius: 17, color: '#ffc07a', fx: 'som', d: 'A música encoraja você e o grupo por perto: +20% de dano, +15% de velocidade de ataque e +5% de crítico por 30s. Não causa dano.' },
   { n: 'Canto da Confusão', i: '🌀', lv: 5, cd: 24, cdMin: 20, mp: 24, type: 'aoeSelf', ctl: 1, mult: 0, radius: 7, delay: 350, stun: 1500, fixStun: 1, conf: 5000, color: '#b07aff', fx: 'som', d: 'Acordes tortos atordoam por 1,5s todos que ouvirem, a até 7 m, e depois os deixam confusos por 5s: andam sem rumo e não atacam. Não causa dano.' },
   { n: 'Balada Serena', i: '🎼', lv: 8, cd: 45, cdMin: 45, mp: 30, type: 'pbuff', buffs: { pshd: .12, pev: .12 }, fixBuff: 1, dur: 20, fixDur: 1, radius: 17, color: '#8fe0c0', fx: 'som', d: 'Uma melodia calma protege você e o grupo por perto por 20s: -12% de dano recebido e +12% de esquiva.' },
   { n: 'Acorde Retumbante', i: '🎸', lv: 12, cd: 10, mp: 30, type: 'arcRay', mult: 3, range: 10, radius: 3.6, dot: 180, dotDur: 4, slow: 2000, color: '#9fd8ff', fx: 'som', d: 'Cinco cordas de som esticam até o alvo e ele ressoa: dano em área, 180 por segundo durante 4s e lentidão.' },
   { n: 'Inspiração', i: '🎤', lv: 15, cd: 45, cdMin: 45, mp: 26, type: 'buff', buffs: { aspd: .3, dmg: .25, crit: .1 }, fixBuff: 1, dur: 20, fixDur: 1, color: '#c8f0d8', fx: 'som', d: 'O compasso toma conta do corpo: por 20s, +30% de velocidade de ataque, +25% de dano e +10% de crítico. Só em você; não causa dano.' },
   { n: 'Canção de Ninar', i: '🌙', lv: 20, cd: 22, cdMin: 18, mp: 38, type: 'aoeTarget', ctl: 1, sem: 1, mult: 0, radius: 4.5, range: 9.35, stun: 3500, fixStun: 1, color: '#8fa8ff', fx: 'som', d: 'Uma melodia lenta adormece os inimigos da área por 3,5s. Não causa dano.' },
   { n: 'Marcha Ligeira', i: '👟', lv: 25, cd: 50, cdMin: 50, mp: 40, type: 'pbuff', buffs: { phaste: .25, pev: .1 }, fixBuff: 1, dur: 25, fixDur: 1, radius: 17, color: '#9fe8d0', fx: 'som', d: 'Um passo marcado leva você e o grupo por perto: +25% de velocidade e +10% de esquiva por 25s. Não causa dano.' },
   { n: 'Solo Virtuoso', i: '🎺', lv: 30, cd: 14, mp: 55, type: 'multi', hits: 6, fixHits: 1, mult: 1.2, range: 10, color: '#ffb84a', fx: 'som', d: '6 notas, uma atrás da outra, estouram em som no mesmo alvo.' },
   { n: 'Grande Concerto', i: '🎆', lv: 35, cd: 42, mp: 105, type: 'aoeMulti', hits: 5, fixHits: 1, gap: 420, mult: 2.7, radius: 6.5, slow: 2500, color: '#ffd24a', fx: 'som', d: 'O final do espetáculo: 5 ondas de som saem de você, cada vez mais fortes.' }] };
CLASSES.artifice = { n: 'Artífice', i: '🔧', wi: '🔧', main: 'str', base: { str: 9, agi: 5, int: 4, vit: 7 }, range: 2.9, ranged: false, pcol: '#ffb46a', bc: 'guerreiro', gm: 1,
  d: 'Inventor de campo: martelo a vapor, minas, serras e bombas. Prepara o terreno e deixa as máquinas trabalharem.',
  skills: [
   { n: 'Golpe de Martelo', i: '🔨', lv: 1, cd: 4, mp: 9, type: 'single', mult: 2.8, range: 3.4, stun: 400, fixStun: 1, color: '#e0a060', fx: 'steel', d: 'Uma martelada pesada no alvo, que fica atordoado por 0,4s.' },
   { n: 'Jato de Vapor', i: '♨️', lv: 3, cd: 6, mp: 14, type: 'wave', mult: 2.3, range: 7, w: 3.6, delay: 220, slow: 1500, color: '#e8f0f2', fx: 'water', d: 'Vapor fervendo sai da mochila em um cone largo de 7 m: fere e deixa lento.' },
   { n: 'Mina a Vapor', i: '💣', lv: 5, cd: 9, mp: 20, type: 'bomb', anim: 'throw', mult: 3.4, radius: 4, range: 9, fuse: 1.5, color: '#ff9a4a', fx: 'fire', d: 'Joga uma mina que apita por 1,5s e explode em área.' },
   { n: 'Serra Mecânica', i: '🪚', lv: 8, cd: 9, mp: 22, type: 'wave', mult: 2.7, range: 10, w: 2.2, delay: 220, anim: 'throw', color: '#c8a060', fx: 'steel', d: 'Lança uma serra a vapor que corre pelo chão por 10 m e corta tudo no caminho.' },
   { n: 'Engrenagens Cortantes', i: '⚙️', lv: 12, cd: 10, mp: 28, type: 'aoeMulti', hits: 4, fixHits: 1, gap: 260, mult: .95, radius: 4.4, color: '#d9b45a', fx: 'steel', d: 'Engrenagens afiadas giram em volta de você: 4 cortes em área.' },
   { n: 'Blindagem Térmica', i: '🛡️', lv: 15, cd: 45, cdMin: 45, mp: 26, type: 'buff', buffs: { shield: .38 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#ffb46a', fx: 'earth', d: 'Placas se fecham em volta do corpo por 15s: -38% de dano recebido.' },
   { n: 'Sobrecarga', i: '🔋', lv: 20, cd: 50, cdMin: 50, mp: 34, type: 'buff', buffs: { dmg: .35, aspd: .25 }, fixBuff: 1, dur: 14, fixDur: 1, color: '#7fd8ff', fx: 'lightning', d: 'A caldeira passa do limite por 14s: +35% de dano e +25% de velocidade de ataque.' },
   { n: 'Barreira de Placas', i: '🧰', lv: 25, cd: 50, cdMin: 50, mp: 34, type: 'buff', ward: 1600, dur: 20, fixDur: 1, color: '#d9b45a', fx: 'steel', d: 'Placas montadas na hora absorvem 1600 de dano por 20s, em você e no grupo por perto. Não funciona em duelo.' },
   { n: 'Bombardeio', i: '🚀', lv: 30, cd: 22, mp: 62, type: 'nuke', mult: 1.75, hits: 5, fixHits: 1, gap: 260, delay: 500, radius: 5, range: 10, color: '#ff7a3a', fx: 'fire', d: 'Foguetes saem da mochila e caem na área do alvo: 5 explosões.' },
   { n: 'Martelo Colossal', i: '🏗️', lv: 35, cd: 42, mp: 98, type: 'nuke', mult: 11, hits: 1, delay: 1000, radius: 6.5, range: 10, stun: 1200, fixStun: 1, color: '#ffc46a', fx: 'earth', d: 'Um martelo a vapor gigante cai do céu sobre o alvo: dano enorme em área e atordoa por 1,2s.' }] };
CLASSES.xama = { n: 'Xamã', i: '🪶', wi: '🪶', main: 'int', base: { str: 3, agi: 4, int: 10, vit: 6 }, range: 9, ranged: true, proj: 'orb', pcol: '#7fe8d8', bc: 'mago', gm: 1,
  d: 'Fala com os ancestrais e com os elementos: finca totens de fogo, água, terra e vento e solta os espíritos das feras.',
  skills: [
   { n: 'Raio Ancestral', i: '⚡', lv: 1, cd: 3, mp: 10, type: 'single', mult: 2.5, range: 10, proj: 'orb', color: '#7fe8ff', fx: 'lightning', d: 'Um raio chamado pelos ancestrais acerta o alvo.' },
   { n: 'Totem de Fogo', i: '🔥', lv: 3, cd: 10, mp: 20, type: 'nuke', mult: .85, hits: 5, fixHits: 1, gap: 700, delay: 450, radius: 4, range: 9.35, color: '#ff8a3a', fx: 'fire', d: 'Finca um totem perto do alvo: 5 ondas de fogo queimam a área.' },
   { n: 'Totem de Água', i: '💧', lv: 5, cd: 14, mp: 26, type: 'nuke', mult: .95, hits: 4, fixHits: 1, gap: 600, delay: 450, radius: 4.2, range: 9.35, slow: 2500, color: '#7fc8ff', fx: 'water', d: 'Finca um totem perto do alvo: 4 ondas de água ferem a área e deixam os inimigos lentos.' },
   { n: 'Pele de Pedra', i: '🪨', lv: 8, cd: 45, cdMin: 45, mp: 24, type: 'buff', buffs: { shield: .35, dmg: .08 }, fixBuff: 1, dur: 15, fixDur: 1, color: '#c0a070', fx: 'earth', d: 'A terra cobre o corpo por 15s: -35% de dano recebido e +8% de dano.' },
   { n: 'Espírito da Fera', i: '🐺', lv: 12, cd: 9, mp: 28, type: 'wave', mult: 3.2, range: 11, w: 2.8, delay: 240, color: '#7fe8d8', fx: 'nature', d: 'O espírito de um grande lobo corre em linha reta por 11 m e fere tudo no caminho.' },
   { n: 'Totem de Terra', i: '🗿', lv: 15, cd: 16, mp: 32, type: 'aoeTarget', sem: 1, mult: 1.5, radius: 4, range: 9.35, stun: 2000, fixStun: 1, color: '#c08a4a', fx: 'earth', d: 'O totem prende os inimigos da área ao chão por 2s.' },
   { n: 'Totem de Vento', i: '🍃', lv: 20, cd: 60, cdMin: 60, mp: 38, type: 'pbuff', buffs: { pdmg: .15, pev: .1 }, fixBuff: 1, dur: 30, fixDur: 1, radius: 17, color: '#c8f0d8', fx: 'wind', d: 'Você e o grupo por perto: +15% de dano e +10% de esquiva por 30s.' },
   { n: 'Caçada Ancestral', i: '👻', lv: 25, cd: 20, mp: 48, type: 'nuke', mult: 1.6, hits: 5, fixHits: 1, gap: 260, delay: 500, radius: 5, range: 10, color: '#7fe8d8', fx: 'shadow', d: 'Espíritos de lobos atravessam a área do alvo, um depois do outro: 5 investidas em todos.' },
   { n: 'Corrente de Raios', i: '🌩️', lv: 30, cd: 18, mp: 60, type: 'arcRay', mult: 6, range: 10, radius: 5, dot: 300, dotDur: 4, slow: 2500, color: '#9fd8ff', fx: 'lightning', d: 'Raios saltam entre os inimigos: dano em área e 300 por segundo durante 4s.' },
   { n: 'Dança dos Ancestrais', i: '🌟', lv: 35, cd: 42, mp: 105, type: 'aoeMulti', hits: 6, fixHits: 1, gap: 380, mult: 2.2, radius: 6.5, color: '#5fe0d0', fx: 'arcane', d: 'Os espíritos dançam em volta de você e atacam tudo por perto, 6 vezes.' }] };
CLASSES.clerigo = { n: 'Clérigo', i: '☀️', wi: '☀️', main: 'int', base: { str: 2, agi: 4, int: 10, vit: 7 }, range: 9, ranged: true, proj: 'orb', pcol: '#fff0b0', bc: 'mago',
  d: 'A luz que cura e a luz que queima: protege o grupo e causa +25% de dano em mortos-vivos.',
  skills: [
   { n: 'Raio Sagrado', i: '✨', lv: 1, cd: 3, mp: 10, type: 'single', mult: 2.4, range: 10, proj: 'orb', drain: .1, color: '#fff0b0', fx: 'holy', d: 'Um raio de luz no alvo; 10% do dano volta como vida para você.' },
   { n: 'Toque de Luz', i: '🤲', lv: 3, cd: 20, mp: 24, type: 'heal', pct: .42, fixPct: 1, hot: 50, hotDur: 5, color: '#ffe9a0', fx: 'nature', d: 'Recupera 42% da vida e mais 50 por segundo durante 5s.' },
   { n: 'Solo Bendito', i: '🌅', lv: 5, cd: 10, mp: 22, type: 'nuke', mult: .95, hits: 4, fixHits: 1, gap: 500, delay: 400, radius: 4.4, range: 9.35, drain: .06, color: '#ffe08a', fx: 'holy', d: 'O chão sob o alvo se enche de luz: 4 pulsos ferem os inimigos e curam você um pouco.' },
   { n: 'Escudo da Fé', i: '🔰', lv: 8, cd: 40, cdMin: 40, mp: 34, type: 'buff', ward: 1800, dur: 20, fixDur: 1, color: '#bfe0ff', fx: 'steel', d: 'Um escudo de luz absorve 1800 de dano por 20s, em você e no grupo por perto. Não funciona em duelo.' },
   { n: 'Martelo da Justiça', i: '⚒️', lv: 12, cd: 11, mp: 30, type: 'aoeTarget', sem: 1, mult: 3, radius: 3.8, range: 9.35, stun: 1000, fixStun: 1, color: '#ffd24a', fx: 'steel', d: 'Um martelo de luz cai sobre o alvo: dano em área e atordoa por 1s.' },
   { n: 'Bênção Divina', i: '🕊️', lv: 15, cd: 75, cdMin: 75, mp: 45, type: 'pbuff', buffs: { pdmg: .15, hpf: 800 }, fixBuff: 1, dur: 60, fixDur: 1, radius: 20, color: '#fff2c8', fx: 'wind', d: 'Por 60s, em você e no grupo por perto: +15% de ataque e +800 de vida.' },
   { n: 'Correntes de Luz', i: '⛓️', lv: 20, cd: 20, mp: 32, type: 'debuff', mult: 1, range: 10, root: 5000, fixRoot: 1, rootCap: 5000, ddown: .25, ddur: 6, color: '#ffe9a8', fx: 'holy', d: 'Prende o alvo no chão por 5s e tira 25% da defesa dele por 6s.' },
   { n: 'Cura em Massa', i: '💛', lv: 25, cd: 30, cdMin: 30, mp: 50, type: 'pbuff', heal: 1300, radius: 20, color: '#ffe27a', fx: 'nature', d: 'Recupera 1300 de vida em você e no grupo por perto (até 20 m).' },
   { n: 'Lança da Aurora', i: '🌄', lv: 30, cd: 16, mp: 58, type: 'wave', mult: 6.2, range: 14, w: 2.4, delay: 320, color: '#ffe9a0', fx: 'holy', d: 'Uma lança feita de luz atravessa tudo em linha reta por 14 m.' },
   { n: 'Julgamento Final', i: '👼', lv: 35, cd: 42, mp: 110, type: 'nuke', mult: 3.4, hits: 4, fixHits: 1, gap: 400, delay: 600, radius: 6.5, range: 11, stun: 500, fixStun: 1, color: '#fff0b0', fx: 'fire', d: 'Quatro colunas de luz descem do céu sobre a área do alvo e queimam tudo.' }] };
const bcOf = (c) => (CLASSES[c] && CLASSES[c].bc) || c, CLS_GM = Object.keys(CLASSES).filter((k) => CLASSES[k].gm), CLS_BC = Object.keys(CLASSES).filter((k) => CLASSES[k].bc);   // v4.52.0: Necromante e Druida abertos a todos; CLS_GM = ainda em teste (v6.6.0: só Artífice e Xamã) • CLS_BC = usam as tabelas de outra classe
/* v4.46.0: classe das ARMAS que cada um usa: o Druida luta de machado (armas do Tanque; no desenho é sempre um machado). AXW = machados por raridade (números da lista WVN) */
const wcOf = (c) => (c === 'druida' ? 'tanque' : bcOf(c)), AXW = [[56, 105], [64, 106], [22, 66], [43, 65]];
const axw = (it) => { if (!it || it.slot !== 'weapon') return it; it.cls = 'tanque'; it.mv = pick(AXW[Math.max(0, Math.min(3, it.rar | 0))]); it.icon = '🪓'; if (!/^Machado/.test(it.name || '')) it.name = /(Gancho|Cajado|Martelo|Marreta|Malho|Corrente)/.test(it.name || '') ? it.name.replace(/(Gancho|Cajado|Martelo|Marreta|Malho|Corrente)/, 'Machado') : String(it.name || 'Machado').replace(/^\S+/, 'Machado'); it.name = it.name.replace(/(Rúnic|Faraônic|Dracônic)a/, '$1o'); return it; };
const MT={
 slime:{n:'Gosma da Floresta',lv:[1,3],hp:45,atk:6,def:0,spd:1.5,xp:10,gold:[1,4],aggro:6,rng:1.7,atkInt:1700,resp:10,leash:15,h:1.7,mats:{gosma:0.510,erva:0.212,essencia:0.025},eq:0.042,pot:0.048},
 lobo:{n:'Lobo Cinzento',eva:0.3,lv:[4,6],hp:110,atk:11,def:4,spd:3.2,xp:60,gold:[4,8],aggro:8,rng:1.9,atkInt:1300,resp:12,leash:18,h:1.8,mats:{couro:0.468,erva:0.170,essencia:0.043},eq:0.060,pot:0.048},
 goblin:{n:'Goblin Saqueador',lv:[7,9],hp:200,atk:18,def:10,spd:2.9,xp:138,gold:[7,17],aggro:8,rng:1.8,atkInt:1400,resp:13,leash:18,h:2.4,mats:{ferro:0.425,couro:0.212,essencia:0.060},eq:0.084,pot:0.060},
 esqueleto:{n:'Esqueleto Amaldiçoado',lv:[10,12],hp:330,atk:28,def:18,spd:2.6,xp:236,gold:[15,33],aggro:8,rng:1.9,atkInt:1500,resp:14,leash:18,h:2.6,mats:{osso:0.468,ferro:0.255,essencia:0.085},eq:0.108,pot:0.060},
 espantalho:{n:'Espantalho de Treino',lv:[1,1],hp:3000000,atk:0,def:0,spd:0,xp:0,gold:[0,0],aggro:0,rng:0,atkInt:99999,resp:.4,leash:1,h:2.9,dummy:true,mats:{},eq:0,pot:0},
 golem:{n:'Golem Ancião',lv:[15,15],hp:3200,atk:62,def:35,spd:2.0,xp:4259,gold:[180,300],aggro:9,rng:3.0,atkInt:1800,resp:150,leash:20,h:5.2,boss:true,mats:{nucleo:1,ferro:1,essencia:1},matMax:3,eq:1,pot:1,rb:3},
 aranha:{n:'Aranha Gigante',eva:0.3,lv:[13,15],hp:520,atk:40,def:24,spd:3.4,xp:347,gold:[24,54],aggro:8,rng:1.9,atkInt:1200,resp:14,leash:18,h:2.0,mats:{seda:0.468,osso:0.170,essencia:0.102},eq:0.120,pot:0.060},
 orc:{n:'Orc Guerreiro',lv:[16,18],hp:900,atk:58,def:34,spd:2.9,xp:470,gold:[42,84],aggro:8,rng:2.1,atkInt:1500,resp:15,leash:18,h:3.2,mats:{presa:0.425,ferro:0.340,essencia:0.119},eq:0.132,pot:0.060},
 yeti:{n:'Yeti das Montanhas',lv:[19,21],hp:1500,atk:80,def:45,spd:2.8,xp:603,gold:[72,132],aggro:8,rng:2.4,atkInt:1600,resp:16,leash:18,h:3.6,mats:{cristal:0.425,couro:0.255,essencia:0.128},eq:0.144,pot:0.060},
 demonio:{n:'Demônio Flamejante',lv:[22,24],hp:2300,atk:110,def:60,spd:3.2,xp:744,gold:[120,216],aggro:9,rng:2.2,atkInt:1400,resp:18,leash:20,h:3.4,mats:{brasa:0.425,osso:0.255,essencia:0.170},eq:0.156,pot:0.072},
 dragao:{n:'Dragão Rubro',lv:[28,28],hp:14000,atk:190,def:90,spd:2.6,xp:20452,gold:[1200,1800],aggro:10,rng:4.6,atkInt:1800,resp:400,leash:24,h:8,boss:true,mats:{escama:1,brasa:1,essencia:1},matMax:3,eq:1,pot:1,rb:3},
 // ===== Solara (deserto) — níveis 50 a 75 =====
 escorpiao:{n:'Escorpião Gigante',eva:0.2,lv:[50,53],tint:'#8a5a30',hp:2800,atk:330,def:70,spd:3.3,xp:4414,gold:[228,390],aggro:8,rng:2.0,atkInt:1300,resp:14,leash:18,h:2.4,mats:{ferrao:0.468,linho:0.170,essencia:0.170},eq:0.132,pot:0.060},
 mumia:{n:'Múmia Ancestral',lv:[54,57],hp:3400,atk:370,def:85,spd:2.5,xp:4774,gold:[288,492],aggro:8,rng:2.0,atkInt:1500,resp:14,leash:18,h:3.2,mats:{linho:0.468,ankh:0.128,essencia:0.187},eq:0.138,pot:0.060},
 cobra:{n:'Naja Dourada',eva:0.25,lv:[58,61],hp:3600,atk:420,def:80,spd:3.8,xp:5143,gold:[360,600],aggro:9,rng:2.2,atkInt:1200,resp:14,leash:18,h:3.0,mats:{veneno:0.468,cristalsol:0.170,essencia:0.212},eq:0.144,pot:0.060},
 elemental:{n:'Elemental de Areia',lv:[62,65],hp:4600,atk:450,def:110,spd:2.9,xp:5521,gold:[450,750],aggro:8,rng:2.4,atkInt:1500,resp:15,leash:18,h:3.6,mats:{cristalsol:0.425,veneno:0.170,essencia:0.238},eq:0.150,pot:0.060},
 chacal:{n:'Guardião Chacal',eva:0.3,lv:[66,69],hp:5400,atk:500,def:120,spd:3.1,xp:5906,gold:[540,900],aggro:9,rng:2.3,atkInt:1400,resp:16,leash:20,h:3.6,mats:{garra:0.425,ankh:0.212,essencia:0.255},eq:0.156,pot:0.060},
 sacerdote:{n:'Sacerdote Profano',lv:[70,73],hp:6200,atk:540,def:130,spd:2.8,xp:6299,gold:[660,1080],aggro:10,rng:5.5,atkInt:1700,resp:16,leash:20,h:3.8,mats:{ankh:0.425,garra:0.170,essencia:0.297},eq:0.168,pot:0.072},
 colosso:{n:'Colosso de Obsidiana',lv:[65,65],hp:48000,atk:700,def:150,spd:2.2,xp:124159,gold:[5400,8400],aggro:10,rng:3.6,atkInt:1800,resp:300,leash:22,h:6.4,boss:true,mats:{obsidiana:1,ankh:1,essencia:1},matMax:3,eq:1,pot:1,rb:3},
 farao:{n:'Faraó Imortal',lv:[75,75],hp:110000,atk:900,def:175,spd:2.4,xp:197202,gold:[12000,18000],aggro:11,rng:5.0,atkInt:1800,resp:500,leash:26,h:7.4,boss:true,mats:{selo:1,obsidiana:1,essencia:1},matMax:3,eq:1,pot:1,rb:3}
};

/* ====================== DUNGEONS ======================
   Cada dungeon é um corredor reto (de z=-72 a z=+79). O servidor cria uma instância por grupo. */
const dgMob=(base,o)=>Object.assign({}, MT[base], {model:base,dg:true,resp:0,eq:.02,pot:.02,mats:{}}, o);
Object.assign(MT, {
  dg_a: dgMob('mumia',    {n:'Guardião da Cripta',   lv:[52,54], hp:6100, atk:460, def:94,  xp:6200, gold:[430,740],  aggro:9, leash:30}),
  dg_b: dgMob('escorpiao',{n:'Escorpião Sombrio', tint:'#7a4ad0', lv:[53,55], hp:5200, atk:420, def:78,  xp:5900, gold:[400,700],  aggro:9, leash:30}),
  dg_c: dgMob('chacal',   {n:'Sentinela Chacal',     lv:[55,57], hp:9000, atk:560, def:128, xp:7800, gold:[600,1000], aggro:9, leash:30}),
  dg_d: dgMob('cobra',    {n:'Naja Amaldiçoada',     lv:[56,58], hp:6600, atk:520, def:90,  xp:7000, gold:[560,940],  aggro:10, leash:30}),
  dg_s1:dgMob('colosso',  {n:'Sentinela de Obsidiana',lv:[56,56],hp:70000,atk:720, def:150, xp:34000,gold:[6000,9000],aggro:11,leash:40,boss:true,rng:3.6,atkInt:1800}),
  dg_s2:dgMob('sacerdote',{n:'Escriba Sombrio',      lv:[57,57], hp:96000,atk:760, def:140, xp:42000,gold:[7000,10000],aggro:11,leash:40,boss:true,rng:5,atkInt:1700}),
  dg_boss:dgMob('farao',  {n:'Faraó Devorador',      lv:[58,58], hp:190000,atk:980,def:175, xp:68000,gold:[12000,18000],aggro:12,leash:45,boss:true,rng:5,atkInt:1700}),
  dg_chest:{n:'Baú da Cripta',lv:[1,1],hp:30,atk:0,def:0,spd:0,xp:0,gold:[0,0],aggro:0,rng:0,atkInt:999999,resp:0,leash:0,h:1.4,mats:{},eq:0,pot:0,chest:true,model:'chest',dg:true},
});
const DUNGEONS=[{
  id:'cripta', name:'Cripta das Areias Esquecidas', icon:'🏺', reg:300, minLevel:50, price:50000, time:2400, ilvl:[52,58], cx:600, grace:300,
  desc:'Um corredor de tumbas habitado por guardiões amaldiçoados. 2 sub-chefes, 1 chefe final e 3 baús de tesouro. Itens com SLOTS caem aqui. Tempo limite: 40 min.',
  start:{x:600,z:-72}, exitZ:78,
  titles:{1:'Desbravador da Cripta',10:'Saqueador de Tumbas',50:'Senhor das Areias Eternas',100:'Lenda da Cripta Esquecida'},
  gates:[-46,-22,-2,24,46,60,79],            // z máximo permitido em cada etapa (o portão abre ao concluir a etapa)
  stages:[
    {k:'kill',t:'dg_a',need:20,text:'Elimine os Guardiões da Cripta',spawn:{t:'dg_a',n:26,z:[-68,-50]}},
    {k:'statue',id:'st1',z:-43,t:'dg_b',need:14,text:'Fale com a Estátua da Oferenda',spawn:{t:'dg_b',n:18,z:[-40,-26]},
      name:'Estátua da Oferenda',ask:'"Viajante... o deserto exige uma oferenda. Derrame o sangue de 14 escorpiões sombrios e o portão se abrirá."',
      wait:'"A oferenda ainda não está completa..."',fin:'"A areia aceita sua oferenda. Siga em frente."'},
    {k:'boss',t:'dg_s1',text:'Derrote a Sentinela de Obsidiana',spawn:{t:'dg_s1',n:1,z:[-11,-11]},chest:{slot:100,tier:1}},
    {k:'kill',t:'dg_c',need:24,text:'Elimine as Sentinelas Chacal',spawn:{t:'dg_c',n:30,z:[3,20]}},
    {k:'statue',id:'st2',z:26,t:'dg_d',need:14,text:'Fale com a Estátua do Juramento',spawn:{t:'dg_d',n:18,z:[30,42]},
      name:'Estátua do Juramento',ask:'"Quem deseja o trono do Faraó deve provar seu valor. Silencie 14 najas amaldiçoadas."',
      wait:'"Ainda ouço o sibilar das najas..."',fin:'"Seu juramento foi aceito. O Escriba aguarda."'},
    {k:'boss',t:'dg_s2',text:'Derrote o Escriba Sombrio',spawn:{t:'dg_s2',n:1,z:[53,53]},chest:{slot:101,tier:2}},
    {k:'boss',t:'dg_boss',final:true,text:'Derrote o Faraó Devorador',spawn:{t:'dg_boss',n:1,z:[70,70]},chest:{slot:102,tier:3}}
  ]
}];

/* ---------- ORIGEM DOS ITENS: cada item dropado carrega a "marca" do monstro que o soltou ----------
   sf = sufixo do nome • col/col2 = cores • el = elemento dos efeitos (+7 em diante) • ft = traço visual (chifres, presas...) */
const OG={
 slime:{sf:'da Gosma',col:'#6fdc7f',col2:'#2f8f4a',el:'poison',ft:'blob'},
 lobo:{sf:'do Lobo',col:'#aab4c0',col2:'#6b7480',el:'lightning',ft:'ears'},
 goblin:{sf:'do Goblin',col:'#8fbf3f',col2:'#5a7a2a',el:'gold',ft:'ears'},
 esqueleto:{sf:'do Esqueleto',col:'#e8e4d0',col2:'#a8a38c',el:'soul',ft:'skull'},
 golem:{sf:'do Golem',col:'#a08c78',col2:'#6a5a4a',el:'fire',ft:'rock'},
 aranha:{sf:'da Aranha',col:'#8a4fc0',col2:'#3a2358',el:'shadow',ft:'eyes'},
 orc:{sf:'do Orc',col:'#6fa04a',col2:'#3f5f2a',el:'poison',ft:'tusks'},
 yeti:{sf:'do Yeti',col:'#cfeaff',col2:'#7fb6e0',el:'ice',ft:'fur'},
 demonio:{sf:'do Demônio',col:'#ff6a3a',col2:'#a02a1a',el:'fire',ft:'horns'},
 dragao:{sf:'do Dragão',col:'#e0402f',col2:'#7a1f1a',el:'fire',ft:'spikes'},
 escorpiao:{sf:'do Escorpião',col:'#c8922f',col2:'#6a4a1a',el:'poison',ft:'stinger'},
 mumia:{sf:'da Múmia',col:'#d8c8a0',col2:'#8a7a58',el:'soul',ft:'wraps'},
 cobra:{sf:'da Naja',col:'#6fd08a',col2:'#2a6a44',el:'poison',ft:'hood'},
 elemental:{sf:'do Elemental',col:'#e8c070',col2:'#a07a30',el:'lightning',ft:'crystals'},
 chacal:{sf:'do Chacal',col:'#d4a62a',col2:'#6a521a',el:'gold',ft:'ears'},
 sacerdote:{sf:'do Sacerdote',col:'#9a5ad8',col2:'#3a1f6a',el:'shadow',ft:'crown'},
 colosso:{sf:'do Colosso',col:'#4a4f66',col2:'#1f2233',el:'lightning',ft:'rock'},
 farao:{sf:'do Faraó',col:'#ffd24a',col2:'#b8860b',el:'gold',ft:'crown'}
};
Object.assign(OG,{
 lobo_polar:{sf:'do Lobo Polar',col:'#e8f2ff',col2:'#9ab4d0',el:'ice',ft:'ears'},
 barbaro:{sf:'do Bárbaro',col:'#9fc4e8',col2:'#4a6a8a',el:'ice',ft:'tusks'},
 esq_gelo:{sf:'do Congelado',col:'#aee8ff',col2:'#5a9ac0',el:'ice',ft:'skull'},
 aranha_cristal:{sf:'do Cristal',col:'#c8f0ff',col2:'#6aa8d0',el:'ice',ft:'crystals'},
 yeti_anciao:{sf:'do Yeti Ancião',col:'#ffffff',col2:'#9fcaf0',el:'ice',ft:'fur'},
 espectro:{sf:'do Espectro',col:'#8fe0ff',col2:'#3a78b8',el:'soul',ft:'horns'},
 golem_gelo:{sf:'do Golem Eterno',col:'#9fd8ff',col2:'#3a6a90',el:'ice',ft:'rock'},
 yeti_rei:{sf:'do Yeti Rei',col:'#e0f0ff',col2:'#78a8d8',el:'ice',ft:'crown'},
 dragao_gelo:{sf:'do Dragão Glacial',col:'#7fd0ff',col2:'#1f4a80',el:'ice',ft:'spikes'}});
OG.wb_a={sf:'da Rainha Gosma',col:'#7be58f',col2:'#2f8f4a',el:'poison',ft:'crown'};
OG.wb_s={sf:'do Escorpião-Rei',col:'#ffcf6a',col2:'#a8741a',el:'gold',ft:'stinger'};
OG.wb_n={sf:'do Wendigo',col:'#bfe6ff',col2:'#5a8ab8',el:'ice',ft:'horns'};
OG.dg_a=OG.mumia;OG.dg_b=OG.escorpiao;OG.dg_c=OG.chacal;OG.dg_d=OG.cobra;OG.dg_s1=OG.colosso;OG.dg_s2=OG.sacerdote;OG.dg_boss=OG.farao;
for(const k in MT)MT[k].id=k;
const DUPKEY={ring:1,bracelet:1,earring:1};
const keyBase=k=>String(k).replace(/2$/,'');
const validKey=k=>!!SLOTS[keyBase(k)]&&(k===keyBase(k)||!!DUPKEY[k.slice(0,-1)]);

/* ===== Nevasca (neve) — níveis 75 a 100 ===== */
const snMob=(base,o)=>{const L=(o.lv[0]+o.lv[1])/2,k=L-72,B0=MT[base];return Object.assign({},B0,{model:base,eva:B0.eva||0,boss:false,hp:Math.round(6200+k*330),atk:Math.round(540+k*14),def:Math.round(130+k*3.8),xp:Math.round(xpNeed(L)/55),gold:[Math.round(660+k*30),Math.round(1080+k*45)],aggro:9,resp:15,leash:20,eq:.17,pot:.07,mats:{}},o);};
const snBoss=(base,o)=>{const L=o.lv[0],k=L-75;return Object.assign({},MT[base],{model:base,boss:true,hp:Math.round(110000+k*6500),atk:Math.round(900+k*16),def:Math.round(175+k*3.5),xp:Math.round(xpNeed(L)*.45),gold:[12000+k*500,18000+k*750],resp:400,leash:26,eq:1,pot:1,rb:3,matMax:3},o);};
Object.assign(MT,{
 lobo_polar:snMob('lobo',{n:'Lobo Polar',lv:[75,78],tint:'#eef6ff',sc:1.15,mats:{pelepolar:.45,essencia:.25}}),
 barbaro:snMob('orc',{n:'Bárbaro das Neves',lv:[79,82],tint:'#9fc4e8',mats:{runabar:.45,presa:.18,essencia:.28}}),
 esq_gelo:snMob('esqueleto',{n:'Esqueleto Congelado',lv:[83,86],tint:'#8fd8ff',mats:{ossogelo:.45,essencia:.30}}),
 aranha_cristal:snMob('aranha',{n:'Aranha de Cristal',lv:[87,90],tint:'#b8e8ff',mats:{fiocristal:.45,essencia:.32}}),
 yeti_anciao:snMob('yeti',{n:'Yeti Ancião',lv:[91,94],tint:'#ffffff',sc:1.25,mats:{coracaogelo:.40,cristal:.2,essencia:.34}}),
 espectro:snMob('demonio',{n:'Morcego Glacial',lv:[95,98],tint:'#7fd8ff',mats:{essenciagelo:.42,essencia:.36}}),
 golem_gelo:snBoss('golem',{n:'Golem de Gelo Eterno',lv:[88,88],tint:'#9fd8ff',sc:1.2,mats:{nucleogelo:1,cristalpuro:1,essencia:1}}),
 yeti_rei:snBoss('yeti',{n:'Yeti Rei',lv:[95,95],tint:'#cfe8ff',sc:1.6,rng:4,atkInt:1700,mats:{coracaogelo:1,cristalpuro:1,essencia:1}}),
 dragao_gelo:snBoss('dragao',{n:'Dragão Glacial',lv:[100,100],tint:'#8fd0ff',mats:{escamagelo:1,nucleogelo:1,cristalpuro:1,essencia:1}})
});
/* ===== CHEFES DE MUNDO: um por região, nascem em horários fixos numa arena marcada no mapa =====
   hp = vida-base (piso); o servidor soma a "cota" de cada jogador que entra na luta (ver worldboss.ts) */
const wbMob=(base,o)=>Object.assign({},MT[base],{model:base,boss:true,wb:true,eva:0,aggro:45,leash:95,resp:0,rb:3,eq:0,pot:0,matMax:4,spd:2.3},o);
Object.assign(MT,{
 wb_a:wbMob('slime',{br:.82,n:'Rainha Gosma, a Colossal',lv:[34,34],hp:150000,atk:235,def:105,rng:4.6,atkInt:1900,h:7,tint:'#7be58f',sc:2.7,xp:Math.round(xpNeed(34)*.22),gold:[0,0],mats:{gosma:1,nucleo:1,essencia:1}}),
 wb_s:wbMob('escorpiao',{br:1.3,n:'Escorpião-Rei das Dunas',lv:[76,76],hp:300000,atk:1000,def:190,rng:4.8,atkInt:1800,h:7,tint:'#ffcf6a',sc:3.0,xp:Math.round(xpNeed(76)*.2),gold:[0,0],mats:{obsidiana:1,selo:1,essencia:1}}),
 wb_n:wbMob('yeti',{br:1.45,n:'Wendigo Primordial',lv:[100,100],hp:450000,atk:1500,def:280,rng:5.2,atkInt:1700,h:11,tint:'#bfe6ff',sc:2.3,xp:Math.round(xpNeed(100)*.15),gold:[0,0],mats:{escamagelo:1,nucleogelo:1,cristalpuro:1,essencia:1}})});
for(const k in MT)MT[k].id=k;
/* ====================== CALABOUÇOS v2: várias salas, etapas e mecânicas próprias ======================
   Layout em GRADE de 2 m: rooms = retângulos [x0,z0,x1,z1] relativos ao centro cx; open = etapa em que a sala passa a ser acessível.
   Servidor e navegador usam o MESMO mapa (dgWalk) para decidir onde dá para andar; portões aparecem sozinhos onde duas salas de
   etapas diferentes se tocam. Etapas: kill • statue • boss • runes (ordem sorteada) • defend (altar) • waves (ondas) • crystals.
   Cada etapa pode ter perigos do ambiente: hz (círculos de aviso no chão) e cold (frio: só as fogueiras protegem).
   Chefes: mech = { rain, big, adds, shield, blink, nova, enrage } (ver dungeon.ts).                                            */
const DGCS = 2;
function dgGrid(def) {
  if (def._g) return def._g;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const r of def.rooms) { x0 = Math.min(x0, r.b[0]); z0 = Math.min(z0, r.b[1]); x1 = Math.max(x1, r.b[2]); z1 = Math.max(z1, r.b[3]); }
  x0 -= DGCS * 2; z0 -= DGCS * 2; x1 += DGCS * 2; z1 += DGCS * 2;
  const w = Math.ceil((x1 - x0) / DGCS), h = Math.ceil((z1 - z0) / DGCS), a = new Uint8Array(w * h);
  for (const r of def.rooms) {
    const i0 = Math.round((r.b[0] - x0) / DGCS), i1 = Math.round((r.b[2] - x0) / DGCS), j0 = Math.round((r.b[1] - z0) / DGCS), j1 = Math.round((r.b[3] - z0) / DGCS);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = j * w + i, v = r.open + 1; if (!a[k] || v < a[k]) a[k] = v; }
  }
  Object.defineProperty(def, '_g', { value: { cs: DGCS, x0, z0, w, h, a }, enumerable: false, writable: true });
  return def._g;
}
/** código da célula no ponto local (lx,lz): 0 = parede/vazio • n>0 = sala que abre na etapa n-1 */
function dgCell(def, lx, lz) { const g = dgGrid(def), i = Math.floor((lx - g.x0) / g.cs), j = Math.floor((lz - g.z0) / g.cs); return (i < 0 || j < 0 || i >= g.w || j >= g.h) ? 0 : g.a[j * g.w + i]; }
/** dá para pisar em (x,z) absolutos com a instância na etapa `stage`? m = folga (metade do corpo) */
function dgWalk(def, stage, x, z, m) {
  const lx = x - def.cx, ok = (a, b) => { const k = dgCell(def, a, b); return k > 0 && stage >= k - 1; };
  m = m || 0; return ok(lx, z) && (!m || (ok(lx - m, z - m) && ok(lx + m, z - m) && ok(lx - m, z + m) && ok(lx + m, z + m)));
}
/** sala (índice em def.rooms) que contém o ponto local, ou -1 */
const dgRoomAt = (def, lx, lz) => def.rooms.findIndex(r => lx >= r.b[0] && lx < r.b[2] && lz >= r.b[1] && lz < r.b[3]);
/** portais de entrada/saída (início) e de saída final, em coordenadas absolutas */
function dgPorts(def) { return def.rooms ? { a: { x: def.cx + def.pa[0], z: def.pa[1] }, b: { x: def.cx + def.pb[0], z: def.pb[1] } } : { a: { x: def.cx, z: def.start.z - 5 }, b: { x: def.cx, z: def.exitZ } }; }

/* ---- monstros: escala por nível (calibrada na Cripta: Nv 53 → vida 6100 / ataque 460 / defesa 94) ---- */
const dgS = L => ({ hp: 6100 + (L - 53) * 420, atk: 460 + (L - 53) * 16, def: 94 + (L - 53) * 3.6 });
const dg2m = (base, lv, f, o) => { const B0 = MT[base], L = (lv[0] + lv[1]) / 2, S = dgS(L); f = Object.assign({ h: 1, a: 1, d: 1, x: 1 }, f);
  return Object.assign({}, B0, { model: B0.model || base, dg: true, resp: 0, eq: .02, pot: .02, mats: {}, eva: B0.eva || 0, boss: false, lv, hp: Math.round(S.hp * f.h), atk: Math.round(S.atk * f.a), def: Math.round(S.def * f.d),
    xp: Math.round(xpNeed(L) / 35 * f.x), gold: [Math.round(L * 8 * f.x), Math.round(L * 13.8 * f.x)], aggro: B0.aggro || 9, leash: 32 }, o); };
const dg2b = (base, L, f, o) => { const S = dgS(L); f = Object.assign({ h: 10, a: 1.55, d: 1.6, xd: 7 }, f);
  return Object.assign({}, MT[base], { model: MT[base].model || base, dg: true, resp: 0, eq: .02, pot: .02, mats: {}, eva: 0, boss: true, lv: [L, L], hp: Math.round(S.hp * f.h), atk: Math.round(S.atk * f.a), def: Math.round(S.def * f.d),
    xp: Math.round(xpNeed(L) / f.xd), gold: [Math.round(L * 105), Math.round(L * 160)], aggro: 12, leash: 44 }, o); };
Object.assign(MT, {
  /* Santuário do Sol Poente (Solara, Nv 62–70) */
  dg_sa: dg2m('chacal', [62, 64], { h: 1, a: 1, d: 1.1 }, { n: 'Soldado Solar', tint: '#ffd36a' }),
  dg_sb: dg2m('elemental', [63, 65], { h: .85, a: 1.15, d: .8 }, { n: 'Chama Viva', tint: '#ff8a3a', rng: 5.5, atkInt: 1700 }),
  dg_sc: dg2m('escorpiao', [64, 66], { h: .7, a: .9, d: .9 }, { n: 'Escaravelho Real', tint: '#3ad0c0', spd: 3.9 }),
  dg_sd: dg2m('cobra', [65, 67], { h: 1, a: 1.1, d: .9 }, { n: 'Naja de Ouro', tint: '#ffe27a' }),
  dg_sm1: dg2b('colosso', 66, { h: 10, a: 1.5, d: 1.5, xd: 8 }, { n: 'Guardião Prismático', tint: '#9fe8ff', sc: 1.3, rng: 3.8, atkInt: 1800 }),
  dg_sm2: dg2b('sacerdote', 68, { h: 13, a: 1.55, d: 1.4, xd: 6.5 }, { n: 'Escriba do Sol', tint: '#ffcf5a', sc: 1.5, rng: 5.5, atkInt: 1700 }),
  dg_sboss: dg2b('farao', 70, { h: 24, a: 1.9, d: 1.7, xd: 4.2 }, { n: 'Sumo-Sacerdote Ra-Tehen', tint: '#fff0a0', sc: 1.4, rng: 5.2, atkInt: 1700 }),
  /* Cidadela Congelada (Nevasca, Nv 80–88) */
  dg_na: dg2m('barbaro', [80, 82], { h: 1, a: 1, d: 1.1 }, { n: 'Guarda Gélido', tint: '#9fc4e8' }),
  dg_nb: dg2m('esq_gelo', [81, 83], { h: .9, a: 1.1, d: 1 }, { n: 'Lanceiro Congelado', tint: '#8fd8ff', rng: 2.6 }),
  dg_nc: dg2m('lobo_polar', [82, 84], { h: .8, a: 1, d: .9 }, { n: 'Fera da Geada', tint: '#eef6ff', spd: 4 }),
  dg_nd: dg2m('espectro', [83, 85], { h: .85, a: 1.2, d: .8 }, { n: 'Mago do Inverno', tint: '#8fe0ff', rng: 5.5, atkInt: 1700 }),
  dg_ne: dg2m('yeti_anciao', [84, 86], { h: 1.7, a: 1.15, d: 1.4, x: 1.5 }, { n: 'Gigante Congelado', tint: '#dff2ff' }),
  dg_nm1: dg2b('yeti_rei', 84, { h: 10, a: 1.4, d: 1.5, xd: 8 }, { n: 'Capitão Gélido', tint: '#a0c8ff', sc: 1.5, rng: 4, atkInt: 1700 }),
  dg_nm2: dg2b('espectro', 86, { h: 12, a: 1.5, d: 1.4, xd: 6.5 }, { n: 'Feiticeira da Nevasca', tint: '#e0f6ff', sc: 1.8, rng: 5.5, atkInt: 1700 }),
  dg_nboss: dg2b('golem_gelo', 88, { h: 22, a: 1.8, d: 1.6, xd: 4.2 }, { n: 'Rei do Inverno', tint: '#d0f0ff', sc: 1.9, rng: 4.2, atkInt: 1800 }),
  /* Abismo do Vazio (Nevasca, Nv 92–100) */
  dg_va: dg2m('espectro', [92, 94], { h: 1, a: 1, d: 1 }, { n: 'Morcego do Vazio', tint: '#b07aff' }),
  dg_vb: dg2m('aranha_cristal', [93, 95], { h: .9, a: 1.05, d: .9 }, { n: 'Aberração Rastejante', tint: '#7a3aff', spd: 3.8 }),
  dg_vc: dg2m('sacerdote', [94, 96], { h: .85, a: 1.2, d: .85 }, { n: 'Cultista do Vazio', tint: '#a04dff', rng: 5.5, atkInt: 1700 }),
  dg_vd: dg2m('demonio', [95, 97], { h: 1.6, a: 1.15, d: 1.3, x: 1.4 }, { n: 'Devorador Menor', tint: '#5a2aa8' }),
  dg_vclone: dg2m('espectro', [96, 96], { h: .6, a: .9, d: .8, x: .5 }, { n: 'Reflexo Sombrio', tint: '#6a3ab8', sc: 1.1 }),
  dg_vcrys: dg2m('golem', [94, 94], { h: 2.2, a: 0, d: 1.2, x: 1.2 }, { n: 'Âncora do Vazio', model: 'crystal', tint: '#c070ff', node: true, rng: 0, atkInt: 999999, spd: 0, aggro: 0, h: 3.4 }),
  dg_vm1: dg2b('demonio', 96, { h: 10, a: 1.4, d: 1.5, xd: 8 }, { n: 'Duplo Sombrio', tint: '#6a2aa8', sc: 1.6, rng: 3.2, atkInt: 1600 }),
  dg_vm2: dg2b('dragao', 98, { h: 12, a: 1.5, d: 1.4, xd: 6.5 }, { n: 'Devorador de Estrelas', tint: '#3a2a6a', sc: 1.2, rng: 5, atkInt: 1800 }),
  dg_vboss: dg2b('espectro', 100, { h: 22, a: 1.8, d: 1.6, xd: 4.2 }, { n: 'Arauto do Vazio', tint: '#d09aff', sc: 2.4, rng: 5.2, atkInt: 1700 })
});
MT.dg_vcrys.hp = Math.round(dgS(94).hp * 2.6); MT.dg_vcrys.atk = 0; MT.dg_vcrys.dg = true;
for (const k in MT) MT[k].id = k;

/* ---- origem dos itens (conjuntos): cada monstro novo tem sua marca ---- */
Object.assign(OG, {
  dg_sa: { sf: 'do Soldado Solar', col: '#ffd36a', col2: '#a8741a', el: 'gold', ft: 'crown' },
  dg_sb: { sf: 'da Chama Viva', col: '#ff9a4a', col2: '#a02a1a', el: 'fire', ft: 'crystals' },
  dg_sc: { sf: 'do Escaravelho', col: '#3ad0c0', col2: '#1a6a64', el: 'lightning', ft: 'stinger' },
  dg_sd: { sf: 'da Naja Dourada', col: '#ffe27a', col2: '#a88a2a', el: 'poison', ft: 'hood' },
  dg_sm1: { sf: 'do Prisma', col: '#9fe8ff', col2: '#3a7a9a', el: 'lightning', ft: 'crystals' },
  dg_sm2: { sf: 'do Escriba Solar', col: '#ffcf5a', col2: '#9a6a1a', el: 'gold', ft: 'wraps' },
  dg_sboss: { sf: 'de Ra-Tehen', col: '#fff0a0', col2: '#c9962a', el: 'fire', ft: 'crown' },
  dg_na: { sf: 'do Guarda Gélido', col: '#9fc4e8', col2: '#4a6a8a', el: 'ice', ft: 'tusks' },
  dg_nb: { sf: 'do Lanceiro', col: '#8fd8ff', col2: '#3a7a9a', el: 'ice', ft: 'skull' },
  dg_nc: { sf: 'da Geada', col: '#eef6ff', col2: '#9ab4d0', el: 'ice', ft: 'ears' },
  dg_nd: { sf: 'do Inverno', col: '#8fe0ff', col2: '#3a78b8', el: 'soul', ft: 'horns' },
  dg_ne: { sf: 'do Gigante Gélido', col: '#dff2ff', col2: '#7fb6e0', el: 'ice', ft: 'fur' },
  dg_nm1: { sf: 'do Capitão Gélido', col: '#a0c8ff', col2: '#4a78b8', el: 'ice', ft: 'fur' },
  dg_nm2: { sf: 'da Feiticeira', col: '#e0f6ff', col2: '#6aa8d0', el: 'soul', ft: 'horns' },
  dg_nboss: { sf: 'do Rei do Inverno', col: '#d0f0ff', col2: '#5a8ab8', el: 'ice', ft: 'crown' },
  dg_va: { sf: 'da Sombra', col: '#b07aff', col2: '#4a2a8a', el: 'shadow', ft: 'eyes' },
  dg_vb: { sf: 'da Aberração', col: '#7a3aff', col2: '#3a1a8a', el: 'shadow', ft: 'eyes' },
  dg_vc: { sf: 'do Cultista', col: '#a04dff', col2: '#4a1f7a', el: 'soul', ft: 'crown' },
  dg_vd: { sf: 'do Devorador', col: '#8a4ad8', col2: '#3a1a6a', el: 'shadow', ft: 'horns' },
  dg_vclone: { sf: 'do Reflexo', col: '#6a3ab8', col2: '#2a1a5a', el: 'shadow', ft: 'eyes' },
  dg_vcrys: { sf: 'da Âncora', col: '#c070ff', col2: '#5a2a8a', el: 'soul', ft: 'crystals' },
  dg_vm1: { sf: 'do Duplo Sombrio', col: '#8a4ad8', col2: '#3a1a6a', el: 'shadow', ft: 'horns' },
  dg_vm2: { sf: 'do Devorador de Estrelas', col: '#5a4a9a', col2: '#1f1a3a', el: 'soul', ft: 'spikes' },
  dg_vboss: { sf: 'do Arauto', col: '#d09aff', col2: '#5a2a8a', el: 'shadow', ft: 'crown' }
});

const rm = (x0, z0, x1, z1, open) => ({ b: [x0, z0, x1, z1], open });
const RAIN = (n, per, every, r, mult, c, name) => ({ n, per, every, r, mult, delay: 2000, c, name });
const BIG = (at, r, mult, c, name) => ({ at, r, mult, delay: 2600, c, name });
DUNGEONS.push({
  id: 'solar', name: 'Santuário do Sol Poente', icon: '☀️', reg: 300, minLevel: 62, price: 120000, time: 2700, ilvl: [64, 72], cx: 900, grace: 300, theme: 'sun',
  desc: 'Um templo onde o sol nunca se põe: 8 salas, runas que mudam de ordem a cada visita, um altar para defender e três guardiões com poderes próprios. Itens com SLOTS caem aqui. Tempo limite: 45 min.',
  start: { x: 900, z: -74 }, pa: [0, -78], pb: [0, 174],
  titles: { 1: 'Peregrino do Sol', 10: 'Guardião do Amanhecer', 50: 'Senhor do Zênite', 100: 'Lenda do Sol Poente' },
  cm: ['dg_sm1', 'dg_sm2', 'dg_sboss'], mm: ['dg_sa', 'dg_sb', 'dg_sc', 'dg_sd'],
  rooms: [rm(-12, -80, 12, -56, 0),
    rm(-6, -56, 6, -26, 1), rm(-14, -50, -6, -42, 1), rm(6, -50, 14, -42, 1), rm(-14, -36, -6, -30, 1), rm(6, -36, 14, -30, 1),
    rm(-8, -26, 8, 6, 2), rm(-24, -18, -8, -4, 2), rm(8, -18, 24, -4, 2),
    rm(-18, 6, 18, 40, 3),
    rm(-10, 40, 10, 60, 4), rm(-4, 60, 4, 66, 4),
    rm(-14, 66, 14, 94, 5),
    rm(-4, 94, 4, 100, 6), rm(-16, 100, 16, 128, 6),
    rm(-4, 128, 4, 134, 7), rm(-20, 134, 20, 178, 7)],
  objs: [
    { id: 'ru1', kind: 'rune', at: [-20, -11], name: 'Runa do Alvorecer', sym: '🌅', col: '#ffb36b' },
    { id: 'ru2', kind: 'rune', at: [20, -11], name: 'Runa do Zênite', sym: '☀️', col: '#ffe36b' },
    { id: 'ru3', kind: 'rune', at: [0, 2], name: 'Runa do Poente', sym: '🌇', col: '#ff7a4a' },
    { id: 'ru4', kind: 'rune', at: [0, -22], name: 'Runa da Noite', sym: '🌙', col: '#8fa8ff' },
    { id: 'ste1', kind: 'stele', at: [0, -12], name: 'Estela do Ciclo Solar', sym: '📜' },
    { id: 'altar', kind: 'altar', at: [0, 22], name: 'Altar do Sol Poente', sym: '☀️', col: '#ffd24a' }],
  stages: [
    { k: 'kill', t: 'dg_sa', n: 24, need: 20, room: [-10, -78, 10, -58], text: 'Elimine os Soldados Solares' },
    { k: 'kill', t: 'dg_sb', n: 20, need: 16, room: [-4, -54, 4, -28], text: 'Atravesse a Galeria: elimine as Chamas Vivas', hz: { every: 4200, n: 2, r: 3.4, mult: 1.1, delay: 1800, c: '#ffd24a', name: 'Raios do Sol' } },
    { k: 'runes', objs: ['ru1', 'ru2', 'ru3', 'ru4'], stele: 'ste1', text: 'Acenda as runas na ordem da estela', guards: { t: 'dg_sb', n: 3 }, bad: { r: 5, mult: 1.9, delay: 1000, c: '#ffb347' } },
    { k: 'defend', at: [0, 22], r: 9, secs: 70, text: 'Defenda o Altar do Sol', waves: { every: 10000, t: ['dg_sa', 'dg_sc'], n: [4, 6] } },
    { k: 'statue', id: 'est1', at: [0, 52], t: 'dg_sd', n: 18, need: 14, room: [-8, 42, 8, 58], text: 'Fale com a Estátua da Serpente Dourada', name: 'Estátua da Serpente Dourada',
      ask: '"Forasteiro... a serpente dourada guarda o caminho do sol. Silencie 14 najas de ouro e eu abrirei o portão."', wait: '"Ainda ouço o sibilar das najas..."', fin: '"A serpente aceita seu tributo. O Prisma aguarda."' },
    { k: 'boss', t: 'dg_sm1', at: [0, 82], room: [-12, 70, 12, 92], chest: { slot: 190, tier: 1 }, text: 'Derrote o Guardião Prismático',
      mech: { rain: RAIN(3, 3, 9000, 3.2, 1.2, '#ffd24a', 'Raios Prismáticos'), big: BIG([.5], 8, 2.4, '#ff9a3a', 'Explosão Prismática') } },
    { k: 'boss', t: 'dg_sm2', at: [0, 114], room: [-14, 102, 14, 126], chest: { slot: 191, tier: 2 }, text: 'Derrote o Escriba do Sol',
      mech: { shield: { at: [.65, .3], t: 'dg_sb', n: 4, text: 'O Escriba se cobriu de luz! Destrua as Chamas Vivas para quebrar o escudo!' }, rain: RAIN(3, 3, 10000, 3.2, 1.2, '#ffd24a', 'Chuva de Luz'), enrage: .15 } },
    { k: 'boss', t: 'dg_sboss', at: [0, 156], room: [-18, 136, 18, 176], chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote o Sumo-Sacerdote Ra-Tehen',
      mech: { rain: RAIN(4, 3, 9000, 3.4, 1.3, '#ffd24a', 'Lanças de Sol'), big: BIG([.7, .4], 9, 2.6, '#ff7a2a', 'Eclipse Ardente'), adds: { at: [.8, .5, .25], t: 'dg_sa', n: 4 },
        shield: { at: [.55], t: 'dg_sb', n: 5, text: 'Ra-Tehen invocou um escudo solar! Apague as chamas!' }, nova: { every: 17000, r: 7, mult: 1.9, delay: 1800, c: '#ffd24a', name: 'Nova Solar' }, enrage: .2 } }
  ]
});
DUNGEONS.push({
  id: 'cidadela', name: 'Cidadela Congelada de Valdrak', icon: '🏰', reg: -300, minLevel: 78, price: 350000, time: 3000, ilvl: [80, 88], cx: 1200, grace: 300, theme: 'ice',
  desc: 'Uma fortaleza tomada pelo inverno: muralhas onde o frio mata (só as fogueiras protegem), um cerco de ondas, a Feiticeira da Nevasca e o Rei do Inverno. Itens com SLOTS caem aqui. Tempo limite: 50 min.',
  start: { x: 1200, z: -74 }, pa: [0, -78], pb: [4, 100],
  titles: { 1: 'Invasor da Cidadela', 10: 'Quebra-Gelo', 50: 'Flagelo de Valdrak', 100: 'Lenda da Cidadela Congelada' },
  cm: ['dg_nm1', 'dg_nm2', 'dg_nboss'], mm: ['dg_na', 'dg_nb', 'dg_nc', 'dg_nd', 'dg_ne'],
  rooms: [rm(-12, -80, 12, -60, 0),
    rm(12, -76, 56, -66, 1),
    rm(40, -66, 80, -26, 2), rm(80, -58, 88, -50, 2),
    rm(56, -26, 66, 6, 3),
    rm(24, 6, 80, 44, 4),
    rm(-24, 18, 24, 30, 5),
    rm(-48, 30, -12, 62, 6),
    rm(-20, 62, 28, 104, 7)],
  objs: [],
  stages: [
    { k: 'kill', t: 'dg_na', n: 24, need: 20, room: [-10, -78, 10, -62], text: 'Elimine os Guardas Gélidos' },
    { k: 'kill', t: 'dg_nb', n: 20, need: 16, room: [16, -74, 54, -68], text: 'Atravesse as Muralhas: elimine os Lanceiros', cold: { every: 4000, mult: .5, r: 9 }, fires: [[24, -71], [46, -71]] },
    { k: 'waves', room: [46, -62, 76, -30], text: 'Resista ao Cerco do Pátio', gap: 5000, list: [{ t: 'dg_nc', n: 8 }, { t: 'dg_nb', n: 10 }, { t: 'dg_nd', n: 6 }, { t: 'dg_ne', n: 4 }] },
    { k: 'statue', id: 'est1', at: [61, -10], t: 'dg_nc', n: 18, need: 14, room: [58, -24, 64, 4], text: 'Fale com a Estátua do Rei Antigo', name: 'Estátua do Rei Antigo', cold: { every: 4000, mult: .5, r: 9 }, fires: [[61, -21], [61, 1]],
      ask: '"O inverno governa Valdrak. Mostre que ainda há calor em você: derrube 14 feras da geada e a escadaria se abrirá."', wait: '"As feras da geada ainda uivam..."', fin: '"O calor de vocês me convenceu. Sigam para o Grande Salão."' },
    { k: 'boss', t: 'dg_nm1', at: [52, 26], room: [30, 12, 74, 40], chest: { slot: 190, tier: 1 }, text: 'Derrote o Capitão Gélido',
      mech: { rain: RAIN(3, 3, 9000, 2.8, 1.2, '#bfe6ff', 'Estalactites'), adds: { at: [.6, .3], t: 'dg_nb', n: 4 }, big: BIG([.4], 8, 2.4, '#9fd8ff', 'Golpe Glacial') } },
    { k: 'kill', t: 'dg_nd', n: 20, need: 16, room: [-20, 20, 20, 28], text: 'Limpe a Armaria dos Magos do Inverno', hz: { every: 4000, n: 2, r: 3.2, mult: 1.15, delay: 1700, c: '#bfe6ff', name: 'Estalactites' } },
    { k: 'boss', t: 'dg_nm2', at: [-30, 46], room: [-44, 34, -16, 60], chest: { slot: 191, tier: 2 }, text: 'Derrote a Feiticeira da Nevasca',
      mech: { shield: { at: [.6], t: 'dg_nd', n: 4, text: 'A Feiticeira se envolveu em gelo! Derrote seus magos para quebrar o escudo!' }, blink: { at: [.75, .5, .25] }, rain: RAIN(3, 3, 10000, 3, 1.2, '#bfe6ff', 'Nevasca') } },
    { k: 'boss', t: 'dg_nboss', at: [4, 86], room: [-14, 68, 22, 100], chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote o Rei do Inverno',
      mech: { big: BIG([.66, .33], 9, 2.6, '#7fd0ff', 'Tempestade do Rei'), nova: { every: 16000, r: 7.5, mult: 2, delay: 1800, c: '#bfe6ff', name: 'Nova Gélida' }, adds: { at: [.8, .5], t: 'dg_nc', n: 5 },
        rain: RAIN(4, 3, 10000, 3.2, 1.3, '#bfe6ff', 'Lanças de Gelo'), enrage: .2 } }
  ]
});
DUNGEONS.push({
  id: 'abismo', name: 'Abismo do Vazio Sem Fim', icon: '🌌', reg: -300, minLevel: 90, price: 800000, time: 3300, ilvl: [92, 100], cx: 1500, grace: 300, theme: 'void',
  desc: 'Uma rachadura entre mundos: âncoras de cristal para destruir, runas coloridas que mudam de ordem, uma fenda para fechar e três senhores do Vazio que se teletransportam. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
  start: { x: 1500, z: -74 }, pa: [0, -78], pb: [0, 208],
  titles: { 1: 'Viajante do Vazio', 10: 'Caçador de Sombras', 50: 'Ruína das Estrelas', 100: 'Lenda do Abismo' },
  cm: ['dg_vm1', 'dg_vm2', 'dg_vboss'], mm: ['dg_va', 'dg_vb', 'dg_vc', 'dg_vd'],
  rooms: [rm(-12, -80, 12, -60, 0),
    rm(-4, -60, 4, -36, 1),
    rm(-20, -36, 20, 4, 2),
    rm(-4, 4, 4, 28, 3), rm(-22, 28, 22, 64, 3),
    rm(-4, 64, 4, 70, 4), rm(-16, 70, 16, 100, 4),
    rm(-4, 100, 4, 106, 5), rm(-24, 106, 24, 134, 5),
    rm(-4, 134, 4, 140, 6), rm(-18, 140, 18, 168, 6),
    rm(-4, 168, 4, 174, 7), rm(-22, 174, 22, 212, 7)],
  objs: [
    { id: 'rv1', kind: 'rune', at: [-16, 38], name: 'Runa Rubra', sym: '🔴', col: '#ff4a6a' },
    { id: 'rv2', kind: 'rune', at: [16, 38], name: 'Runa Anil', sym: '🔵', col: '#4a7aff' },
    { id: 'rv3', kind: 'rune', at: [-16, 56], name: 'Runa Jade', sym: '🟢', col: '#3adf8a' },
    { id: 'rv4', kind: 'rune', at: [16, 56], name: 'Runa Violeta', sym: '🟣', col: '#b06aff' },
    { id: 'ste2', kind: 'stele', at: [0, 46], name: 'Monólito das Cores', sym: '📜' },
    { id: 'altar', kind: 'altar', at: [0, 120], name: 'Fenda do Vazio', sym: '🌀', col: '#b06aff' }],
  stages: [
    { k: 'kill', t: 'dg_va', n: 24, need: 20, room: [-10, -78, 10, -62], text: 'Elimine os Morcegos do Vazio' },
    { k: 'kill', t: 'dg_vb', n: 18, need: 14, room: [-3, -58, 3, -38], text: 'Cruze a Ponte de Cristal: elimine as Aberrações', hz: { every: 3800, n: 2, r: 3.2, mult: 1.2, delay: 1600, c: '#b06aff', name: 'Fenda do Vazio' } },
    { k: 'crystals', ct: 'dg_vcrys', at: [[-14, -28], [14, -28], [-14, -4], [14, -4]], text: 'Destrua as Âncoras do Vazio', spawn: { every: 9000, t: ['dg_va', 'dg_vd'], n: [2, 3], cap: 12 } },
    { k: 'runes', objs: ['rv1', 'rv2', 'rv3', 'rv4'], stele: 'ste2', text: 'Ative as runas na ordem do monólito', guards: { t: 'dg_vc', n: 3 }, bad: { r: 5, mult: 2, delay: 1000, c: '#b06aff' } },
    { k: 'boss', t: 'dg_vm1', at: [0, 88], room: [-14, 72, 14, 98], chest: { slot: 190, tier: 1 }, text: 'Derrote o Duplo Sombrio',
      mech: { adds: { at: [.8, .55, .3], t: 'dg_vclone', n: 3 }, rain: RAIN(3, 3, 9000, 3.2, 1.25, '#b06aff', 'Lâminas de Sombra'), big: BIG([.45], 8, 2.5, '#8a4ad8', 'Implosão Sombria') } },
    { k: 'defend', at: [0, 120], r: 10, secs: 80, text: 'Feche a Fenda do Vazio', waves: { every: 9000, t: ['dg_vc', 'dg_vb'], n: [4, 6] } },
    { k: 'boss', t: 'dg_vm2', at: [0, 154], room: [-16, 142, 16, 166], chest: { slot: 191, tier: 2 }, text: 'Derrote o Devorador de Estrelas',
      mech: { shield: { at: [.7, .35], t: 'dg_vc', n: 4, text: 'O Devorador absorveu energia do Vazio! Derrote os Cultistas para quebrar o escudo!' }, blink: { at: [.5] }, big: BIG([.6], 9, 2.6, '#5a4a9a', 'Buraco Negro') } },
    { k: 'boss', t: 'dg_vboss', at: [0, 194], room: [-20, 178, 20, 210], chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote o Arauto do Vazio',
      mech: { nova: { every: 15000, r: 8, mult: 2.1, delay: 1800, c: '#d09aff', name: 'Nova do Vazio' }, blink: { at: [.75, .5, .25] }, adds: { at: [.8, .5], t: 'dg_vclone', n: 4 },
        big: BIG([.66, .33], 9, 2.7, '#b06aff', 'Colapso'), rain: RAIN(4, 3, 9000, 3.2, 1.3, '#d09aff', 'Estrelas Cadentes'), enrage: .2 } }
  ]
});

/* ====================== v1.70 — VULCÂNIA (lava) — níveis 100 a 130 ======================
   Região nova (centro em x = -600). Portal perto do Ninho do Dragão, na região da Vila Aurora (Nv 100+).
   Os equipamentos que caem aqui têm o visual DRACÔNICO (comum/incomum) ou SOLAR (raro/épico — mais raro): OG.vset = 1. */
const vcMob=(base,o)=>{const L=(o.lv[0]+o.lv[1])/2,k=L-100,B0=MT[base];return Object.assign({},B0,{model:B0.model||base,eva:B0.eva||0,boss:false,hp:Math.round(16000+k*750),atk:Math.round(950+k*21),def:Math.round(240+k*5.2),xp:Math.round(xpNeed(L)/55),gold:[Math.round(1500+k*60),Math.round(2400+k*90)],aggro:9,resp:15,leash:20,eq:.17,pot:.07,mats:{}},o);};
const vcBoss=(base,o)=>{const L=o.lv[0],k=L-100,B0=MT[base];return Object.assign({},B0,{model:B0.model||base,boss:true,hp:Math.round(320000+k*16000),atk:Math.round(1500+k*24),def:Math.round(300+k*5),xp:Math.round(xpNeed(L)*.45),gold:[30000+k*1200,45000+k*1800],resp:400,leash:26,eq:1,pot:1,rb:3,matMax:3,mats:{}},o);};
Object.assign(MT,{
 vc_sal:vcMob('cobra',{n:'Serpente de Magma',lv:[100,104],tint:'#ff7a2a',sc:1.15,mats:{escamamagma:.45,essencia:.3}}),
 vc_esc:vcMob('escorpiao',{n:'Escorpião de Obsidiana',lv:[105,109],tint:'#5a2a3a',sc:1.15,mats:{ferraobs:.45,essencia:.3}}),
 vc_gol:vcMob('golem',{n:'Golem de Lava',lv:[110,114],tint:'#ff5a1a',sc:.62,rng:2.6,atkInt:1700,spd:2.4,h:3.6,mats:{nucleolava:.45,essencia:.3}}),
 vc_ele:vcMob('elemental',{n:'Elemental de Fogo',lv:[115,119],tint:'#ff3a1a',rng:5.5,atkInt:1700,shot:'fire', /* v4.10.21: bola de fogo visivel saindo da mao */mats:{chamaeterna:.45,essencia:.3}}),
 vc_dem:vcMob('demonio',{n:'Demônio Infernal',lv:[120,124],tint:'#b01a1a',sc:1.15,mats:{chifreinf:.45,essencia:.3}}),
 vc_cav:vcMob('esqueleto',{n:'Cavaleiro das Cinzas',lv:[125,129],tint:'#ff9a4a',sc:1.25,mats:{cinzarunica:.45,essencia:.3}}),
 vc_colosso:vcBoss('colosso',{n:'Colosso de Magma',lv:[112,112],tint:'#ff6a2a',sc:1.25,mats:{nucleolava:1,ferraobs:1,essencia:1}}),
 vc_ifrit:vcBoss('demonio',{n:'Ifrit, Senhor das Chamas',lv:[122,122],tint:'#ffb02a',sc:1.9,rng:4,atkInt:1600,h:6,mats:{coracaoifrit:1,chifreinf:1,essencia:1}}),
 vc_dragao:vcBoss('dragao',{n:'Dragão Vulcânico Ancestral',lv:[130,130],tint:'#ff4a10',sc:1.15,mats:{escamavulc:1,coracaoifrit:1,essencia:1}})
});
Object.assign(OG,{
 vc_sal:{sf:'da Salamandra',col:'#ff8a3a',col2:'#a03a10',el:'fire',ft:'hood',vset:1},
 vc_esc:{sf:'de Obsidiana',col:'#8a4a5a',col2:'#2a1218',el:'shadow',ft:'stinger',vset:1},
 vc_gol:{sf:'do Golem de Lava',col:'#ff6a2a',col2:'#5a2410',el:'fire',ft:'rock',vset:1},
 vc_ele:{sf:'da Chama Viva',col:'#ff4a2a',col2:'#8a1a0a',el:'fire',ft:'crystals',vset:1},
 vc_dem:{sf:'do Inferno',col:'#d02a2a',col2:'#5a0a0a',el:'fire',ft:'horns',vset:1},
 vc_cav:{sf:'das Cinzas',col:'#ffb06a',col2:'#6a4a3a',el:'fire',ft:'skull',vset:1},
 vc_colosso:{sf:'do Colosso de Magma',col:'#ff7a3a',col2:'#4a1a0a',el:'fire',ft:'rock',vset:1},
 vc_ifrit:{sf:'de Ifrit',col:'#ffc04a',col2:'#a04a0a',el:'fire',ft:'horns',vset:1},
 vc_dragao:{sf:'do Dragão Ancestral',col:'#ff5a1a',col2:'#6a1408',el:'fire',ft:'spikes',vset:1}});
/* ---- calabouços de Vulcânia: mesma planta e mecânicas do Santuário do Sol e do Abismo (já testadas), com monstros, nomes e nível próprios ---- */
Object.assign(MT,{
 /* Fornalha dos Titãs (Nv 104+) */
 dg_fa:dg2m('vc_esc',[104,106],{h:1,a:1,d:1.1},{n:'Escorpião da Fornalha',tint:'#d0201a'}),
 dg_fb:dg2m('vc_ele',[105,107],{h:.85,a:1.15,d:.8},{n:'Brasa Viva',tint:'#ff6a1a',rng:5.5,atkInt:1700}),
 dg_fc:dg2m('vc_sal',[106,108],{h:.7,a:.9,d:.9},{n:'Serpente Rubra',tint:'#ff3a2a',spd:3.9}),
 dg_fd:dg2m('vc_gol',[107,109],{h:1.1,a:1.1,d:1.1},{n:'Sentinela de Basalto',tint:'#8a5a4a'}),
 dg_fm1:dg2b('vc_colosso',108,{h:10,a:1.5,d:1.5,xd:8},{n:'Mestre da Forja',tint:'#ffa04a',sc:1.3,rng:3.8,atkInt:1800}),
 dg_fm2:dg2b('vc_ifrit',110,{h:13,a:1.55,d:1.4,xd:6.5},{n:'Arauto das Brasas',tint:'#ff7a2a',sc:1.5,rng:5,atkInt:1700}),
 dg_fboss:dg2b('vc_colosso',112,{h:24,a:1.9,d:1.7,xd:4.2},{n:'Vulcano, o Titã da Fornalha',tint:'#ff4a1a',sc:1.7,rng:5,atkInt:1700}),
 /* Caldeira do Dragão Ancestral (Nv 118+) */
 dg_ka:dg2m('vc_cav',[118,120],{h:1,a:1,d:1},{n:'Guarda de Cinzas',tint:'#ffb06a'}),
 dg_kb:dg2m('vc_sal',[119,121],{h:.9,a:1.05,d:.9},{n:'Serpe de Lava',tint:'#ff5a1a',spd:3.8}),
 dg_kc:dg2m('sacerdote',[120,122],{h:.85,a:1.2,d:.85},{n:'Cultista da Chama',tint:'#ff7a3a',rng:5.5,atkInt:1700}),
 dg_kd:dg2m('vc_dem',[121,123],{h:1.6,a:1.15,d:1.3,x:1.4},{n:'Carrasco Infernal',tint:'#a01a1a'}),
 dg_kclone:dg2m('vc_dem',[122,122],{h:.6,a:.9,d:.8,x:.5},{n:'Eco de Fogo',tint:'#ff8a3a',sc:1.0}),
 dg_kcrys:dg2m('golem',[120,120],{h:2.2,a:0,d:1.2,x:1.2},{n:'Núcleo de Magma',model:'crystal',tint:'#ff5a1a',node:true,rng:0,atkInt:999999,spd:0,aggro:0,h:3.4}),
 dg_km1:dg2b('vc_ifrit',122,{h:10,a:1.4,d:1.5,xd:8},{n:'Ifrit Acorrentado',tint:'#ffb02a',sc:1.6,rng:3.6,atkInt:1600}),
 dg_km2:dg2b('vc_colosso',124,{h:12,a:1.5,d:1.4,xd:6.5},{n:'Devorador de Lava',tint:'#c03a1a',sc:1.4,rng:4.4,atkInt:1800}),
 dg_kboss:dg2b('vc_dragao',128,{h:22,a:1.8,d:1.6,xd:4.2},{n:'Pyraxis, o Dragão Ancestral',tint:'#ff3a08',sc:1.25,rng:5.4,atkInt:1700})});
OG.dg_fa=OG.vc_esc;OG.dg_fb=OG.vc_ele;OG.dg_fc=OG.vc_sal;OG.dg_fd=OG.vc_gol;OG.dg_fm1=OG.vc_colosso;OG.dg_fm2=OG.vc_ifrit;OG.dg_fboss={sf:'de Vulcano',col:'#ff5a2a',col2:'#5a1408',el:'fire',ft:'rock',vset:1};
OG.dg_ka=OG.vc_cav;OG.dg_kb=OG.vc_sal;OG.dg_kc=OG.vc_ele;OG.dg_kd=OG.vc_dem;OG.dg_kclone=OG.vc_dem;OG.dg_kcrys=OG.vc_gol;OG.dg_km1=OG.vc_ifrit;OG.dg_km2=OG.vc_colosso;OG.dg_kboss={sf:'de Pyraxis',col:'#ff4a10',col2:'#6a1408',el:'fire',ft:'spikes',vset:1};
for(const k in MT)MT[k].id=k;
{ const clone=(src,map,o,texts)=>{let j=JSON.stringify(DUNGEONS.find(d=>d.id===src));for(const a in map)j=j.split('"'+a+'"').join('"'+map[a]+'"');const d=Object.assign(JSON.parse(j),o);d.start={x:d.cx,z:d.start.z};
   d.stages.forEach((s,i)=>{const t=texts[i]||{};Object.assign(s,t);if(s.hz){s.hz.c='#ff7a2a';s.hz.name=t.hzn||'Erupção';}if(s.bad)s.bad.c='#ff7a2a';if(s.mech){for(const k of ['rain','big','nova'])if(s.mech[k]){s.mech[k].c='#ff6a1a';if(t[k])s.mech[k].name=t[k];}if(s.mech.shield&&t.sh)s.mech.shield.text=t.sh;}});
   (o.objn||[]).forEach((n,i)=>{if(d.objs[i]&&n){d.objs[i].name=n;if(d.objs[i].col)d.objs[i].col=['#ff5a1a','#ffb02a','#ff8a3a','#d03a1a','#ffd24a','#ff6a1a'][i%6];}});delete d.objn;return d;};
  DUNGEONS.push(clone('solar',{dg_sa:'dg_fa',dg_sb:'dg_fb',dg_sc:'dg_fc',dg_sd:'dg_fd',dg_sm1:'dg_fm1',dg_sm2:'dg_fm2',dg_sboss:'dg_fboss'},
   {id:'fornalha',name:'Fornalha dos Titãs',icon:'⚒️',reg:-600,minLevel:104,price:1500000,time:2700,ilvl:[106,114],cx:750,theme:'lava',
    desc:'A forja onde os titãs moldavam montanhas: 8 salas, runas de fogo que mudam de ordem, uma bigorna para defender e três guardiões incandescentes. Itens DRACÔNICOS e SOLARES com SLOTS caem aqui. Tempo limite: 45 min.',
    titles:{1:'Aprendiz da Fornalha',10:'Ferreiro dos Titãs',50:'Senhor da Bigorna',100:'Lenda da Fornalha'},
    cm:['dg_fm1','dg_fm2','dg_fboss'],mm:['dg_fa','dg_fb','dg_fc','dg_fd'],
    objn:['Runa da Brasa','Runa da Chama','Runa da Cinza','Runa do Magma','Estela da Têmpera','Bigorna dos Titãs']},
   [{text:'Elimine os Escorpiões da Fornalha'},{text:'Atravesse a Galeria de Fogo: elimine as Brasas Vivas',hzn:'Jatos de Lava'},{text:'Acenda as runas na ordem da estela'},{text:'Defenda a Bigorna dos Titãs'},
    {text:'Fale com a Estátua do Ferreiro Antigo',name:'Estátua do Ferreiro Antigo',ask:'"Forasteiro... as sentinelas de basalto guardam o coração da forja. Destrua 14 delas e eu abrirei o portão."',wait:'"Ainda ouço o passo das sentinelas..."',fin:'"A forja reconhece sua força. O Mestre aguarda."'},
    {text:'Derrote o Mestre da Forja',rain:'Fagulhas da Forja',big:'Martelada Sísmica'},{text:'Derrote o Arauto das Brasas',rain:'Chuva de Brasas',sh:'O Arauto se cobriu de chamas! Apague as Brasas Vivas para quebrar o escudo!'},
    {text:'Derrote Vulcano, o Titã da Fornalha',rain:'Lanças de Magma',big:'Erupção Titânica',nova:'Nova Incandescente',sh:'Vulcano ergueu um escudo de magma! Apague as brasas!'}]));
  DUNGEONS.push(clone('abismo',{dg_va:'dg_ka',dg_vb:'dg_kb',dg_vc:'dg_kc',dg_vd:'dg_kd',dg_vclone:'dg_kclone',dg_vcrys:'dg_kcrys',dg_vm1:'dg_km1',dg_vm2:'dg_km2',dg_vboss:'dg_kboss'},
   {id:'caldeira',name:'Caldeira do Dragão Ancestral',icon:'🌋',reg:-600,minLevel:118,price:3500000,time:3300,ilvl:[120,130],cx:1050,theme:'magma',
    desc:'O coração do vulcão: núcleos de magma para destruir, runas que mudam de ordem, uma fenda de lava para selar e três senhores do fogo — o último é o próprio Dragão Ancestral. Itens DRACÔNICOS e SOLARES com SLOTS caem aqui. Tempo limite: 55 min.',
    titles:{1:'Explorador da Caldeira',10:'Domador de Chamas',50:'Ruína dos Dragões',100:'Lenda da Caldeira'},
    cm:['dg_km1','dg_km2','dg_kboss'],mm:['dg_ka','dg_kb','dg_kc','dg_kd'],
    objn:['Runa Rubra','Runa Âmbar','Runa Carmesim','Runa Dourada','Monólito das Chamas','Fenda de Lava']},
   [{text:'Elimine os Guardas de Cinzas'},{text:'Cruze a Ponte de Basalto: elimine as Serpes de Lava',hzn:'Gêiser de Lava'},{text:'Destrua os Núcleos de Magma'},{text:'Ative as runas na ordem do monólito'},
    {text:'Derrote o Ifrit Acorrentado',rain:'Correntes em Brasa',big:'Explosão Infernal'},{text:'Sele a Fenda de Lava'},
    {text:'Derrote o Devorador de Lava',big:'Mar de Lava',sh:'O Devorador absorveu o calor do vulcão! Derrote os Cultistas para quebrar o escudo!'},
    {text:'Derrote Pyraxis, o Dragão Ancestral',rain:'Meteoros',big:'Sopro Ancestral',nova:'Nova de Fogo'}])); }
/* v1.75 — Aurora, faixa Nv 25–50: novos monstros nas bordas do primeiro mapa (ponte entre o Demônio Nv 24 e Solara Nv 50) */
const auMob=(base,o)=>{const L=(o.lv[0]+o.lv[1])/2,f=(L-24)/26,B0=MT[base],lerp=(a,b)=>Math.round(a+(b-a)*f);
 return Object.assign({},B0,{model:B0.model||base,boss:false,hp:lerp(2300,3300),atk:lerp(110,330),def:lerp(60,74),xp:Math.round(xpNeed(L)*.021),gold:[lerp(120,230),lerp(216,390)],aggro:9,resp:15,leash:20,eq:.14,pot:.06},o);};
Object.assign(MT,{
 au_lobo:auMob('lobo',{n:'Ratazana Sombria',lv:[25,29],tint:'#3a3248',sc:1.35,eva:.25,mats:{couro:.45,garra:.2}}),
 au_orc:auMob('orc',{n:'Sapo Venenoso',lv:[30,34],tint:'#a83a2a',sc:1.12,mats:{presa:.45,couro:.2}}),
 au_esp:auMob('esqueleto',{n:'Vespa Gigante',lv:[35,39],tint:'#6a8ad8',sc:1.2,mats:{osso:.45,selo:.12}}),
 au_ara:auMob('aranha',{n:'Aranha Venenosa',lv:[40,44],tint:'#6a2a8a',sc:1.2,mats:{seda:.45,veneno:.2}}),
 au_gra:auMob('golem',{n:'Golem de Granito',lv:[45,49],tint:'#8a8a92',sc:.6,boss:false,rng:2.5,atkInt:1700,spd:2.4,h:3.4,mats:{nucleo:.3,cristal:.3}}),
 au_tita:Object.assign({},MT.golem,{n:'Titã de Granito',lv:[50,50],model:MT.golem.model||'golem',tint:'#b0a890',sc:1.35,boss:true,hp:30000,atk:420,def:115,xp:Math.round(xpNeed(50)*.4),gold:[3000,4500],resp:400,leash:24,eq:1,pot:1,rb:3,matMax:3,mats:{nucleo:1,cristal:1,escama:1}})
});
Object.assign(OG,{
 au_lobo:{sf:'do Lobo Sombrio',col:'#5a4a72',col2:'#221a30',el:'shadow',ft:'fur'},
 au_orc:{sf:'do Berserker',col:'#c84a2a',col2:'#5a1a10',el:'fire',ft:'horns'},
 au_esp:{sf:'Espectral',col:'#8aa8ff',col2:'#2a3a6a',el:'ice',ft:'skull'},
 au_ara:{sf:'da Viúva Venenosa',col:'#9a4ac8',col2:'#3a1250',el:'poison',ft:'stinger'},
 au_gra:{sf:'de Granito',col:'#a8a8b0',col2:'#4a4a52',el:'fire',ft:'rock'},
 au_tita:{sf:'do Titã',col:'#d8c8a0',col2:'#5a5040',el:'fire',ft:'rock'}});
for(const k in MT)MT[k].id=k;

const ZONES=[
 {t:'slime',x:-24,z:-14,r:8,n:10,col:'#3f7a55',name:'Pântano das Gosmas'},
 {t:'lobo',x:18,z:-20,r:9,n:10,col:'#4b5a45',name:'Floresta dos Lobos'},
 {t:'goblin',x:26,z:14,r:9,n:10,col:'#7a5f3a',name:'Acampamento Goblin'},
 {t:'esqueleto',x:-26,z:22,r:9,n:10,col:'#4a4d5a',name:'Cemitério Maldito'},
 {t:'golem',x:0,z:-37,r:3,n:1,col:'#5a2d2d',name:'Covil do Golem'},
 {t:'aranha',x:-58,z:-8,r:9,n:9,col:'#3a2f4a',name:'Gruta das Aranhas'},
 {t:'orc',x:50,z:-40,r:10,n:9,col:'#5a4a2a',name:'Fortaleza Orc'},
 {t:'yeti',x:-45,z:-58,r:10,n:9,col:'#9fb8c8',name:'Montanhas Geladas'},
 {t:'demonio',x:56,z:46,r:10,n:9,col:'#6a2a1a',name:'Terras Vulcânicas'},
 {t:'dragao',x:-62,z:60,r:4,n:1,col:'#3a1010',name:'Ninho do Dragão'},
 {t:'escorpiao',x:330,z:-20,r:9,n:10,col:'#8a6a3a',name:'Dunas dos Escorpiões'},
 {t:'mumia',x:270,z:-24,r:9,n:10,col:'#6a5a4a',name:'Tumbas Esquecidas'},
 {t:'cobra',x:255,z:22,r:10,n:10,col:'#4a6a3a',name:'Vale das Serpentes'},
 {t:'elemental',x:340,z:32,r:10,n:9,col:'#9a7a4a',name:'Tempestade de Areia'},
 {t:'chacal',x:300,z:-52,r:10,n:9,col:'#4a3a5a',name:'Ruínas dos Chacais'},
 {t:'sacerdote',x:352,z:-52,r:10,n:9,col:'#6a4a7a',name:'Templo Proibido'},
 {t:'colosso',x:242,z:-52,r:4,n:1,col:'#2a2024',name:'Cânion do Colosso'},
 {t:'farao',x:300,z:58,r:5,n:1,col:'#8a6a1a',name:'Pirâmide do Faraó'},
 {t:'espantalho',x:0,z:25,r:7,n:9,grid:4,col:'#8a7440',name:'🌾 Campo de Treino de Vila Aurora'},
 {t:'espantalho',x:300,z:28,r:7,n:9,grid:4,col:'#a08a4a',name:'🌾 Campo de Treino de Solara'},
 // ===== Nevasca (centro em x=-300) =====
 {t:'lobo_polar',x:-272,z:-24,r:9,n:10,col:'#b8c8d8',name:'Tundra dos Lobos Polares'},
 {t:'barbaro',x:-330,z:-22,r:9,n:10,col:'#7a8aa0',name:'Acampamento Bárbaro'},
 {t:'esq_gelo',x:-334,z:22,r:10,n:10,col:'#6a8aa8',name:'Cemitério Congelado'},
 {t:'aranha_cristal',x:-264,z:24,r:10,n:10,col:'#8ab8d8',name:'Caverna de Cristal'},
 {t:'yeti_anciao',x:-302,z:-52,r:10,n:9,col:'#dbe8f5',name:'Cume dos Yetis'},
 {t:'espectro',x:-250,z:-48,r:10,n:9,col:'#5a8ab8',name:'Vale dos Morcegos'},
 {t:'golem_gelo',x:-352,z:-50,r:4,n:1,col:'#4a6a88',name:'Geleira do Golem Eterno'},
 {t:'yeti_rei',x:-356,z:38,r:4,n:1,col:'#c8dcee',name:'Trono do Yeti Rei'},
 {t:'dragao_gelo',x:-296,z:60,r:5,n:1,col:'#3a5a7a',name:'Pico do Dragão Glacial'},
 {t:'espantalho',x:-300,z:28,r:7,n:9,grid:4,col:'#a8c0d8',name:'🌾 Campo de Treino de Nevasca'},
 // ===== Arenas dos Chefes de Mundo (o chefe só aparece nos horários marcados) =====
 {t:'wb_a',x:64,z:6,r:11,n:1,wb:1,col:'#5a2a5a',name:'☠️ Arena da Rainha Gosma'},
 {t:'wb_s',x:236,z:4,r:11,n:1,wb:1,col:'#6a4a1a',name:'☠️ Arena do Escorpião-Rei'},
 {t:'wb_n',x:-236,z:2,r:11,n:1,wb:1,col:'#3a5a8a',name:'☠️ Arena do Wendigo'}];

 /* v1.70 — Vulcânia (centro em x=-600) */
ZONES.push(
 {t:'vc_sal',x:-572,z:-24,r:9,n:10,col:'#a03a10',name:'Charco de Magma'},
 {t:'vc_esc',x:-630,z:-22,r:9,n:10,col:'#3a1a22',name:'Campos de Obsidiana'},
 {t:'vc_gol',x:-634,z:22,r:10,n:9,col:'#7a2a10',name:'Pedreira Incandescente'},
 {t:'vc_ele',x:-564,z:24,r:10,n:10,col:'#b02a10',name:'Fendas Ardentes'},
 {t:'vc_dem',x:-602,z:-52,r:10,n:9,col:'#6a0a0a',name:'Portões do Inferno'},
 {t:'vc_cav',x:-550,z:-48,r:10,n:9,col:'#6a4a3a',name:'Ruínas de Cinzas'},
 {t:'vc_colosso',x:-652,z:-50,r:4,n:1,col:'#4a1a0a',name:'Cratera do Colosso'},
 {t:'vc_ifrit',x:-656,z:38,r:4,n:1,col:'#a04a0a',name:'Trono de Ifrit'},
 {t:'vc_dragao',x:-596,z:60,r:5,n:1,col:'#6a1408',name:'Caldeira do Dragão Ancestral'},
 {t:'espantalho',x:-600,z:28,r:7,n:9,grid:4,col:'#8a5a4a',name:'🌾 Campo de Treino de Vulcânia'});
const Q=(id,npc,t,d,tg,qty,rec,xp,gold,x)=>({id,npc,t,d,tg,qty,rec,rw:{xp:Math.max(20,Math.round(xpNeed(rec)*(qty===1?1:.025*qty+.05))),gold:Math.round(gold*.6),...(x||{})}});
const E=(slot,ilvl,rar)=>({eq:{slot,ilvl,rar}});
const QUESTS=[
 Q('q1','capitao','Caça às Gosmas','As gosmas estão invadindo os campos a oeste. Elimine 6 delas.','slime',6,1,120,60,{pot:{hp:3}}),
 Q('q2','capitao','Lobos Famintos','Lobos cinzentos atacam viajantes ao norte. Elimine 8.','lobo',8,4,420,150,E('weapon',5,1)),
 Q('q3','capitao','Acampamento Goblin','Goblins saqueadores acampam a leste. Elimine 10.','goblin',10,7,1000,320,E('armor',8,2)),
 Q('q4','capitao','Cemitério Maldito','Os mortos se levantam no cemitério. Destrua 10 esqueletos.','esqueleto',10,10,2200,650,E('ring',11,2)),
 Q('q5','capitao','O Golem Ancião','Uma antiga criatura desperta no covil ao norte. Derrote-a!','golem',1,14,6000,2000,{...E('weapon',15,3),sp:1}),
 Q('q6','capitao','A Praga das Aranhas','Aranhas gigantes tomaram a gruta a oeste. Elimine 10.','aranha',10,13,3500,1200,E('helmet',14,2)),
 Q('q7','capitao','Fortaleza Orc','Orcs se reúnem a nordeste. Derrote 10 guerreiros.','orc',10,16,5500,2000,E('armor',17,2)),
 Q('q8','capitao','Terror das Montanhas','Yetis descem das montanhas geladas. Elimine 10.','yeti',10,19,9500,3200,E('boots',20,2)),
 Q('q9','capitao','Fogo do Inferno','Demônios surgem nas terras vulcânicas. Destrua 10.','demonio',10,22,16000,5000,E('ring',23,3)),
 Q('q10','capitao','O Dragão Rubro','A lenda desperta no extremo sudoeste. Mate o Dragão Rubro!','dragao',1,27,30000,20000,{...E('weapon',28,3),sp:2}),
 Q('e1','elda','Ervas Contaminadas','As gosmas estragam minhas ervas! Elimine 10.','slime',10,1,200,80,{pot:{hp:5}}),
 Q('e2','elda','Praga Verde','Ainda há muitas gosmas no pântano. Elimine 20.','slime',20,3,400,200,E('boots',4,1)),
 Q('l1','lyra','Patrulha da Floresta','Ajude a manter os lobos longe da trilha. Elimine 12.','lobo',12,4,500,220,{pot:{hp:4}}),
 Q('l2','lyra','Alcateia Alfa','A alcateia está crescendo. Elimine 20 lobos.','lobo',20,6,850,400,E('weapon',7,2)),
 Q('b1','brum','Reforço no Front','Goblins ameaçam a estrada leste. Elimine 12.','goblin',12,7,1000,400,E('helmet',8,1)),
 Q('b2','brum','Limpeza do Acampamento','Termine o serviço: 20 goblins.','goblin',20,9,1700,800,E('weapon',10,2)),
 Q('a1','anselmo','Descanso Eterno','Dê paz às almas inquietas. Destrua 12 esqueletos.','esqueleto',12,10,1900,700,E('armor',11,2)),
 Q('a2','anselmo','A Última Bênção','Mais 20 esqueletos precisam ser purificados.','esqueleto',20,12,3200,1400,{sp:1}),
 Q('k1','kira','Teias Perigosas','Os caminhos estão cobertos de teias. Elimine 12 aranhas.','aranha',12,13,4000,1500,E('boots',14,2)),
 Q('k2','kira','Ninho de Veneno','Destrua 20 aranhas no coração da gruta.','aranha',20,15,7000,2800,E('ring',16,2)),
 Q('t1','torg','Honra Orc','Prove seu valor contra 12 orcs rivais.','orc',12,16,6500,2400,E('weapon',17,2)),
 Q('t2','torg','Guerra de Clãs','Elimine 20 orcs e ganhe o respeito do clã.','orc',20,18,11000,4500,{...E('armor',19,2),sp:1}),
 Q('y1','yuki','Silêncio na Neve','Os yetis perturbam a meditação. Elimine 12.','yeti',12,19,11000,3500,E('helmet',20,2)),
 Q('y2','yuki','Avalanche Viva','Mais 20 yetis ameaçam o vale.','yeti',20,21,18000,6000,E('ring',22,3)),
 Q('v1','vulkan','Estudo das Chamas','Preciso de brasas frescas. Derrote 12 demônios.','demonio',12,22,18000,6000,E('weapon',23,3)),
 Q('v2','vulkan','Contenção Infernal','Impeça a invasão: 20 demônios.','demonio',20,24,30000,10000,{sp:2}),
 Q('o1','orion','Guardas do Ninho','Os demônios cercam o ninho. Elimine 15.','demonio',15,24,23000,8000,E('armor',25,3)),
 Q('o2','orion','Escamas Reluzentes','Traga a cabeça do Dragão Rubro para a ciência.','dragao',1,27,20000,12000,{...E('helmet',27,3),sp:1}),
 // ===== Solara =====
 Q('s1','khalid','Dunas Mortais','Escorpiões gigantes cercam o oásis. Elimine 10.','escorpiao',10,50,3500,6000,E('weapon',51,3)),
 Q('s2','khalid','Tumbas Profanadas','Múmias despertaram nas tumbas a oeste. Destrua 12.','mumia',12,54,4500,9000,E('armor',55,3)),
 Q('s3','khalid','Veneno nas Areias','Najas douradas infestam o vale. Elimine 12.','cobra',12,58,5500,12000,E('helmet',59,3)),
 Q('s4','khalid','Fúria da Tempestade','Elementais de areia varrem o deserto. Elimine 12.','elemental',12,62,6500,16000,{...E('boots',63,3),sp:1}),
 Q('s5','khalid','O Colosso de Obsidiana','Uma criatura de pedra negra desperta no cânion. Derrote-a!','colosso',1,65,12000,30000,{...E('weapon',66,3),sp:2}),
 Q('s6','khalid','Os Guardiões de Anúbis','Os chacais protegem ruínas sagradas. Elimine 14.','chacal',14,66,7500,22000,E('ring',67,3)),
 Q('s7','khalid','O Templo Proibido','Sacerdotes profanos realizam rituais. Elimine 14.','sacerdote',14,70,9500,30000,{...E('armor',71,3),sp:1}),
 Q('s8','khalid','O Faraó Imortal','O rei maldito acorda na grande pirâmide. Derrote-o!','farao',1,74,22000,70000,{...E('weapon',75,3),sp:3}),
 Q('n1','nadir','Ferrões Valiosos','Preciso de ferrões frescos. Elimine 20 escorpiões.','escorpiao',20,50,4500,8000,{pot:{hp:10}}),
 Q('n2','nadir','Rainha das Dunas','A ninhada não para. Elimine mais 30.','escorpiao',30,52,7000,14000,E('ring',54,3)),
 Q('m1','neferu','Bandagens Malditas','Colete bandagens das múmias. Elimine 20.','mumia',20,54,6000,12000,E('helmet',56,3)),
 Q('m2','neferu','Sarcófagos Abertos','Feche as tumbas: elimine 30 múmias.','mumia',30,56,9000,19000,{sp:1}),
 // ===== Nevasca =====
 Q('n1x','astrid','Lobos da Tundra','Lobos polares cercam a vila. Elimine 12.','lobo_polar',12,75,9000,40000,E('weapon',76,3)),
 Q('n2x','astrid','Bárbaros das Neves','Clãs bárbaros atacam as caravanas. Elimine 14.','barbaro',14,79,11000,55000,E('armor',80,3)),
 Q('n3x','astrid','Os Mortos Congelados','O cemitério gelado desperta. Destrua 14 esqueletos.','esq_gelo',14,83,13000,70000,E('helmet',84,3)),
 Q('n4x','astrid','A Caverna de Cristal','Aranhas de cristal tomaram a caverna. Elimine 14.','aranha_cristal',14,87,15000,90000,{...E('boots',88,3),sp:1}),
 Q('n5x','astrid','O Golem de Gelo Eterno','Uma criatura de gelo milenar desperta na geleira. Derrote-a!','golem_gelo',1,88,30000,160000,{...E('weapon',89,3),sp:2}),
 Q('n6x','astrid','Cume dos Yetis','Yetis anciões descem das montanhas. Elimine 15.','yeti_anciao',15,91,19000,120000,E('ring',92,3)),
 Q('n7x','astrid','Vale dos Morcegos','Morcegos do gelo infestam o vale. Elimine 15.','espectro',15,95,23000,150000,{...E('armor',96,3),sp:1}),
 Q('n8x','astrid','O Dragão Glacial','A lenda do pico acorda. Derrote o Dragão Glacial!','dragao_gelo',1,99,60000,320000,{...E('weapon',100,3),sp:3}),
 Q('b1x','bjorn','Peles Polares','Preciso de peles frescas. Elimine 25 lobos polares.','lobo_polar',25,76,12000,50000,{pot:{hp:10}}),
 Q('b2x','bjorn','A Alcateia','A alcateia não para de crescer. Elimine 35.','lobo_polar',35,77,16000,80000,E('boots',78,3)),
 Q('k1x','skadi','Rituais Profanados','Os bárbaros profanam o gelo sagrado. Elimine 25.','barbaro',25,79,14000,70000,E('ring',80,3)),
 Q('k2x','skadi','Sangue no Gelo','Mais bárbaros chegam. Elimine 35.','barbaro',35,81,20000,110000,{sp:1}),
 Q('h1x','hilda','Descanso Eterno','Dê paz aos mortos. Elimine 25 esqueletos congelados.','esq_gelo',25,83,17000,100000,E('helmet',85,3)),
 Q('h2x','hilda','Cova Rasa','Eles voltam sempre. Elimine 35.','esq_gelo',35,85,24000,140000,{sp:1}),
 Q('i1x','ingrid','Fios de Cristal','Preciso de fios para o tear. Elimine 25 aranhas.','aranha_cristal',25,87,20000,130000,E('boots',88,3)),
 Q('i2x','ingrid','Ninho de Cristal','Destrua o ninho: elimine 35 aranhas.','aranha_cristal',35,89,28000,170000,E('armor',90,3)),
 Q('l1x','leif','Pegadas Gigantes','Os yetis anciões estão enormes. Elimine 20.','yeti_anciao',20,91,24000,150000,E('weapon',92,3)),
 Q('l2x','leif','Coração de Gelo','Colete corações de gelo: elimine 30 yetis.','yeti_anciao',30,93,32000,200000,{sp:1}),
 Q('v1x','solveig','Sussurros do Vale','Os morcegos guincham meu nome. Elimine 25.','espectro',25,95,30000,190000,E('ring',96,3)),
 Q('v2x','solveig','Revoada Gelada','Espante a revoada: elimine 35 morcegos glaciais.','espectro',35,97,40000,260000,{sp:1}),
 Q('o1x','odin','O Rei das Neves','O Yeti Rei domina o trono de gelo. Derrote-o!','yeti_rei',1,95,50000,300000,{...E('helmet',96,3),sp:2}),
 Q('z1','zafira','Presas Venenosas','Preciso de veneno fresco. Elimine 20 najas.','cobra',20,58,7500,15000,E('boots',60,3)),
 Q('z2','zafira','Ninho das Najas','Destrua o ninho: elimine 30 najas.','cobra',30,60,10500,22000,E('weapon',61,3)),
 Q('i1','ibrahim','Redemoinhos Vivos','As tempestades têm vida! Elimine 20 elementais.','elemental',20,62,9000,20000,E('armor',63,3)),
 Q('i2','ibrahim','Olho da Tempestade','Acalme o deserto: elimine 30 elementais.','elemental',30,64,12500,28000,{sp:1}),
 Q('a1s','anuket','Guardiões Caídos','Liberte as almas dos chacais. Elimine 20.','chacal',20,66,10500,26000,E('ring',68,3)),
 Q('a2s','anuket','Fim da Vigília','Purifique o templo: elimine 20 sacerdotes.','sacerdote',20,70,13000,36000,E('helmet',71,3)),
 Q('h1','hamid','Relíquias Perdidas','Os sacerdotes guardam relíquias. Elimine 25.','sacerdote',25,71,14500,42000,E('boots',72,3)),
 Q('h2','hamid','A Maldição Eterna','Quebre a maldição: derrote o Faraó Imortal outra vez.','farao',1,74,20000,60000,{...E('weapon',76,3),sp:2})];
const QNAME={slime:'gosmas',lobo:'lobos',goblin:'goblins',esqueleto:'esqueletos',golem:'Golem Ancião',aranha:'aranhas',orc:'orcs',yeti:'yetis',demonio:'demônios',dragao:'Dragão Rubro',escorpiao:'escorpiões',mumia:'múmias',cobra:'najas',elemental:'elementais',chacal:'chacais',sacerdote:'sacerdotes',colosso:'Colosso de Obsidiana',farao:'Faraó Imortal',lobo_polar:'lobos polares',barbaro:'bárbaros',esq_gelo:'esqueletos congelados',aranha_cristal:'aranhas de cristal',yeti_anciao:'yetis anciões',espectro:'morcegos glaciais',golem_gelo:'Golem de Gelo Eterno',yeti_rei:'Yeti Rei',dragao_gelo:'Dragão Glacial'};

Object.assign(QNAME,{vc_sal:'serpentes de magma',vc_esc:'escorpiões de obsidiana',vc_gol:'golens de lava',vc_ele:'elementais de fogo',vc_dem:'demônios infernais',vc_cav:'cavaleiros das cinzas',vc_colosso:'Colosso de Magma',vc_ifrit:'Ifrit',vc_dragao:'Dragão Vulcânico Ancestral'});
QUESTS.push(
 Q('vcm1','vc_ignis','Terra em Chamas','Vulcânia precisa de heróis. Elimine 20 serpentes de magma.','vc_sal',20,100,0,300000,{sp:1}),
 Q('vcm2','vc_ignis','Pedra que Anda','Os golens de lava ameaçam o acampamento. Elimine 25.','vc_gol',25,110,0,450000,{sp:1}),
 Q('vcm3','vc_ignis','Portões Abertos','O inferno transborda. Elimine 30 demônios infernais.','vc_dem',30,120,0,650000,{sp:2}),
 Q('vcp1','vc_pyra','Couro que Não Queima','Preciso de couro de serpente de magma. Elimine 30.','vc_sal',30,101,0,320000,E('boots',104,3)),
 Q('vcp2','vc_pyra','O Charco Ferve','Elas não param de nascer. Elimine 45 serpentes de magma.','vc_sal',45,103,0,380000,{sp:1}),
 Q('vco1','vc_obsid','Ferrões Negros','Os escorpiões de obsidiana tomaram a mina. Elimine 30.','vc_esc',30,105,0,400000,E('ring',108,3)),
 Q('vco2','vc_obsid','Mina Livre','Limpe os campos: elimine 45 escorpiões.','vc_esc',45,107,0,460000,{sp:1}),
 Q('vcg1','vc_magnus','Amostras Vivas','Quero estudar os golens de lava. Elimine 30.','vc_gol',30,111,0,500000,E('armor',114,3)),
 Q('vcg2','vc_magnus','O Colosso Desperta','A cratera treme: derrote o Colosso de Magma.','vc_colosso',1,112,0,700000,{...E('helmet',114,3),sp:2}),
 Q('vcc1','vc_cinder','Chamas Rebeldes','Os elementais não ouvem mais os xamãs. Elimine 30.','vc_ele',30,115,0,560000,E('weapon',118,3)),
 Q('vcc2','vc_cinder','Fendas Seladas','Acalme as fendas: elimine 45 elementais de fogo.','vc_ele',45,117,0,620000,{sp:1}),
 Q('vcv1','vc_vulkar','Exorcismo','Mande-os de volta: elimine 30 demônios infernais.','vc_dem',30,121,0,680000,E('boots',124,3)),
 Q('vcv2','vc_vulkar','O Senhor das Chamas','Ifrit comanda as hordas. Derrote-o no trono!','vc_ifrit',1,122,0,900000,{...E('armor',124,3),sp:2}),
 Q('vca1','vc_ashen','Guerreiros Esquecidos','Dê descanso aos cavaleiros das cinzas. Elimine 30.','vc_cav',30,125,0,760000,E('ring',128,3)),
 Q('vca2','vc_ashen','Fim da Última Batalha','Elimine 45 cavaleiros das cinzas.','vc_cav',45,127,0,840000,{sp:1}),
 Q('vcd1','vc_drakon','O Dragão Ancestral','Nada vive na caldeira além dele. Derrote o Dragão Vulcânico Ancestral!','vc_dragao',1,130,0,1500000,{...E('weapon',130,3),sp:3}));

const RECIPES=[
 {id:'pot_hp',n:'Poção de Vida ×3',icon:'🧪',d:'Cura rápida.',ing:{erva:3,gosma:1},gold:0,out:(cls)=>({k:'pot',id:'hp',n:3})},
 {id:'pot_mp',n:'Poção de Mana ×3',icon:'🔷',d:'Restaura mana.',ing:{essencia:1,erva:2,gosma:2},gold:0,out:(cls)=>({k:'pot',id:'mp',n:3})},
 {id:'arma_ferro',n:'Arma de Ferro (Nv 5)',icon:'⚒️',d:'Arma da sua classe • Incomum',ing:{ferro:6,couro:3},gold:120,out:(cls)=>genItem('weapon',5,1,cls,cls,0,'goblin')},
 {id:'botas',n:'Botas Silenciosas (Nv 6)',icon:'👢',d:'Incomum',ing:{couro:10,gosma:10},gold:100,out:(cls)=>genItem('boots',6,1,undefined,undefined,0,'lobo')},
 {id:'armadura',n:'Armadura Reforçada (Nv 6)',icon:'🥋',d:'Incomum',ing:{couro:8,ferro:3},gold:150,out:(cls)=>genItem('armor',6,1,undefined,undefined,0,'lobo')},
 {id:'elmo',n:'Elmo de Osso (Nv 10)',icon:'🪖',d:'Raro',ing:{osso:8,ferro:4},gold:260,out:(cls)=>genItem('helmet',10,2,undefined,undefined,0,'esqueleto')},
 {id:'anel',n:'Anel de Essência (Nv 9)',icon:'💍',d:'Raro',ing:{essencia:6,ferro:4},gold:300,out:(cls)=>genItem('ring',9,2,undefined,undefined,0,'slime')},
 {id:'brac1',n:'Bracelete Glacial (Nv 21)',icon:'📿',d:'Raro',ing:{cristal:8,couro:6,essencia:6},gold:1600,out:(cls)=>genItem('bracelet',21,2,undefined,undefined,0,'yeti')},
 {id:'brin1',n:'Brinco Infernal (Nv 24)',icon:'🧿',d:'Raro',ing:{brasa:8,osso:6,essencia:8},gold:2600,out:(cls)=>genItem('earring',24,2,undefined,undefined,0,'demonio')},
 {id:'runica',n:'Arma Rúnica (Nv 15)',icon:'🗡️',d:'Arma da sua classe • Épico',ing:{nucleo:3,ferro:15,essencia:8},gold:1500,out:(cls)=>genItem('weapon',15,3,cls,cls,0,'golem')},
 {id:'seda',n:'Armadura de Seda (Nv 14)',icon:'🕸️',d:'Raro',ing:{seda:10,couro:6},gold:600,out:(cls)=>genItem('armor',14,2,undefined,undefined,0,'aranha')},
 {id:'orc',n:'Anel de Presa (Nv 17)',icon:'🦷',d:'Raro',ing:{presa:8,ferro:8},gold:900,out:(cls)=>genItem('ring',17,2,undefined,undefined,0,'orc')},
 {id:'gelo',n:'Botas Geladas (Nv 20)',icon:'🧊',d:'Raro',ing:{cristal:8,couro:6},gold:1400,out:(cls)=>genItem('boots',20,2,undefined,undefined,0,'yeti')},
 {id:'infernal',n:'Arma Infernal (Nv 23)',icon:'🔥',d:'Arma da sua classe • Épico',ing:{brasa:10,cristal:5,essencia:10},gold:4000,out:(cls)=>genItem('weapon',23,3,cls,cls,0,'demonio')},
 {id:'draco',n:'Arma Dracônica (Nv 28)',icon:'🐉',d:'Arma da sua classe • Épico',ing:{escama:3,brasa:8,essencia:15},gold:8000,out:(cls)=>genItem('weapon',28,3,cls,cls,0,'dragao')},
 // ===== Ferreira de Solara =====
 {id:'s_pot',at:'ferreira',n:'Poção de Vida Superior ×3',icon:'🍷',d:'Cura de 70%.',ing:{veneno:2,erva:8},gold:300,out:(cls)=>({k:'pot',id:'hp2',n:3})},
 {id:'s_arma1',at:'ferreira',n:'Arma do Deserto (Nv 52)',icon:'⚒️',d:'Arma da sua classe • Raro',ing:{ferrao:10,linho:6,essencia:12},gold:9000,out:(cls)=>genItem('weapon',52,2,cls,cls,0,'escorpiao')},
 {id:'s_arm',at:'ferreira',n:'Armadura de Linho Reforçado (Nv 55)',icon:'🥋',d:'Épico',ing:{linho:14,veneno:6,essencia:10},gold:11000,out:(cls)=>genItem('armor',55,3,undefined,undefined,0,'mumia')},
 {id:'s_elmo',at:'ferreira',n:'Elmo da Naja (Nv 59)',icon:'🪖',d:'Épico',ing:{veneno:12,cristalsol:6,essencia:12},gold:14000,out:(cls)=>genItem('helmet',59,3,undefined,undefined,0,'cobra')},
 {id:'s_botas',at:'ferreira',n:'Botas das Dunas (Nv 61)',icon:'👢',d:'Épico',ing:{cristalsol:10,linho:8,essencia:12},gold:16000,out:(cls)=>genItem('boots',61,3,undefined,undefined,0,'elemental')},
 {id:'s_anel',at:'ferreira',n:'Anel do Chacal (Nv 66)',icon:'💍',d:'Épico',ing:{garra:10,ankh:4,essencia:15},gold:24000,out:(cls)=>genItem('ring',66,3,undefined,undefined,0,'chacal')},
 {id:'s_solar',at:'ferreira',n:'Arma Solar (Nv 67)',icon:'☀️',d:'Arma da sua classe • Épico',ing:{ankh:6,cristalsol:12,essencia:20},gold:32000,out:(cls)=>genItem('weapon',67,3,cls,cls,0,'elemental')},
 {id:'g_arma1',at:'ferreiro_gelo',n:'Arma Polar (Nv 78)',icon:'⚒️',d:'Arma da sua classe • Épico',ing:{pelepolar:10,runabar:6,essencia:30},gold:120000,out:(cls)=>genItem('weapon',78,3,cls,cls,0,'lobo_polar')},
 {id:'g_arm',at:'ferreiro_gelo',n:'Armadura Bárbara de Gelo (Nv 82)',icon:'🥋',d:'Épico',ing:{runabar:12,pelepolar:8,essencia:30},gold:150000,out:(cls)=>genItem('armor',82,3,undefined,undefined,0,'barbaro')},
 {id:'g_elmo',at:'ferreiro_gelo',n:'Elmo Congelado (Nv 86)',icon:'🪖',d:'Épico',ing:{ossogelo:12,runabar:6,essencia:35},gold:180000,out:(cls)=>genItem('helmet',86,3,undefined,undefined,0,'esq_gelo')},
 {id:'g_botas',at:'ferreiro_gelo',n:'Botas de Cristal (Nv 90)',icon:'👢',d:'Épico',ing:{fiocristal:12,ossogelo:8,essencia:35},gold:210000,out:(cls)=>genItem('boots',90,3,undefined,undefined,0,'aranha_cristal')},
 {id:'g_anel',at:'ferreiro_gelo',n:'Anel do Yeti Ancião (Nv 94)',icon:'💍',d:'Épico',ing:{coracaogelo:8,fiocristal:6,essencia:40},gold:260000,out:(cls)=>genItem('ring',94,3,undefined,undefined,0,'yeti_anciao')},
 {id:'g_gelo',at:'ferreiro_gelo',n:'Arma Glacial (Nv 98)',icon:'❄️',d:'Arma da sua classe • Épico',ing:{essenciagelo:10,coracaogelo:8,nucleogelo:2,essencia:50},gold:340000,out:(cls)=>genItem('weapon',98,3,cls,cls,0,'espectro')},
 {id:'g_dragao',at:'ferreiro_gelo',n:'Arma do Dragão Glacial (Nv 102)',icon:'🐲',d:'Arma da sua classe • Épico',ing:{escamagelo:3,nucleogelo:4,cristalpuro:4,essencia:60},gold:600000,out:(cls)=>genItem('weapon',102,3,cls,cls,0,'dragao_gelo')},
 /* v2.3.9: forja de Vulcânia (Brakk, o Ferreiro da Lava) — antes ela abria vazia */
 {id:'l_arma1',at:'ferreiro_lava',n:'Arma de Magma (Nv 104)',icon:'⚒️',d:'Arma da sua classe • Épico',ing:{escamamagma:10,ferraobs:6,essencia:60},gold:700000,out:(cls)=>genItem('weapon',104,3,cls,cls,0,'vc_sal')},
 {id:'l_arm',at:'ferreiro_lava',n:'Armadura de Obsidiana (Nv 108)',icon:'🥋',d:'Épico',ing:{ferraobs:12,escamamagma:8,essencia:60},gold:850000,out:(cls)=>genItem('armor',108,3,undefined,undefined,0,'vc_esc')},
 {id:'l_elmo',at:'ferreiro_lava',n:'Elmo do Golem de Lava (Nv 112)',icon:'🪖',d:'Épico',ing:{nucleolava:12,ferraobs:6,essencia:70},gold:1000000,out:(cls)=>genItem('helmet',112,3,undefined,undefined,0,'vc_gol')},
 {id:'l_botas',at:'ferreiro_lava',n:'Botas da Chama Viva (Nv 116)',icon:'👢',d:'Épico',ing:{chamaeterna:12,nucleolava:8,essencia:70},gold:1200000,out:(cls)=>genItem('boots',116,3,undefined,undefined,0,'vc_ele')},
 {id:'l_anel',at:'ferreiro_lava',n:'Anel do Inferno (Nv 120)',icon:'💍',d:'Épico',ing:{chifreinf:10,chamaeterna:6,essencia:80},gold:1500000,out:(cls)=>genItem('ring',120,3,undefined,undefined,0,'vc_dem')},
 {id:'l_brinco',at:'ferreiro_lava',n:'Brinco das Cinzas (Nv 124)',icon:'🧿',d:'Épico',ing:{cinzarunica:10,chifreinf:6,essencia:80},gold:1800000,out:(cls)=>genItem('earring',124,3,undefined,undefined,0,'vc_cav')},
 {id:'l_ifrit',at:'ferreiro_lava',n:'Arma de Ifrit (Nv 124)',icon:'🔥',d:'Arma da sua classe • Épico',ing:{coracaoifrit:3,chifreinf:8,nucleolava:6,essencia:90},gold:2200000,out:(cls)=>genItem('weapon',124,3,cls,cls,0,'vc_ifrit')},
 {id:'l_dragao',at:'ferreiro_lava',n:'Arma do Dragão Ancestral (Nv 130)',icon:'🐉',d:'Arma da sua classe • Épico',ing:{escamavulc:3,coracaoifrit:2,cinzarunica:8,essencia:120},gold:3000000,out:(cls)=>genItem('weapon',130,3,cls,cls,0,'vc_dragao')},
 {id:'s_farao',at:'ferreira',n:'Arma Faraônica (Nv 74)',icon:'👑',d:'Arma da sua classe • Épico',ing:{selo:3,obsidiana:4,ankh:10,essencia:30},gold:80000,out:(cls)=>genItem('weapon',74,3,cls,cls,0,'farao')}];
const SHOPT=['missoes','comprar','vender'];
const NPCS=[
 {id:'ferreiro',name:'Dorn, o Ferreiro',icon:'🔨',x:-6,z:-3,col:'#8a5a3a',tabs:['forja','aprimorar','quebrar','caminho'],greet:'Traga materiais e ouro e eu forjo o que precisar. Também posso aprimorar seu equipamento — mas há risco!'},
 {id:'mercador',name:'Mira, a Mercadora',icon:'💰',x:6,z:-3,col:'#c79a3b',tabs:['comprar','vender'],greet:'Poções, caixas misteriosas e compro o que você não precisar!'},
 {id:'capitao',name:'Capitão Aldric',icon:'🛡️',x:0,z:-7,col:'#3f6fb5',tabs:['missoes'],greet:'A vila precisa de heróis. Cumpra as missões principais e será recompensado.'},
 {id:'mestre',name:'Mestre Kaelen',icon:'📖',x:-4.5,z:4,col:'#6b46b5',tabs:[],greet:'',hat:'#4b2f85'},
 {id:'leilao',name:'Valter, o Leiloeiro',icon:'⚖️',x:9.4,z:1.8,col:'#a8782e',tabs:['leilao'],greet:'Bem-vindo à Casa de Leilão! Aqui você anuncia seus itens e compra o que outros aventureiros estão vendendo.',hat:'#5a3a1a'},
 {id:'evento',name:'Noel, Guardião dos Presentes',icon:'🎁',x:0,z:7.5,col:'#c0392b',tabs:['evento'],greet:'Ho ho ho! Evento de Boas-vindas, Inauguração e Natal: suba de nível e venha buscar seus pacotes de presentes!',hat:'#d4a62a'},
 {id:'mascotes',name:'Lina, a Criadora de Mascotes',icon:'🐾',x:-2,z:7.5,col:'#3fa07a',tabs:['mascotes'],greet:'Cada mascote tem o seu jeitinho! Eles acompanham você, pegam o ouro do chão e podem receber gemas de mascote.',hat:'#2a6a4a'},
 {id:'bau',name:'Baú do Aventureiro',icon:'📦',x:4.5,z:4,col:'#8a6a43',tabs:['bau'],greet:'Seus itens guardados aqui são compartilhados com todos os seus personagens.'},
 {id:'elda',name:'Vovó Elda',icon:'🌿',x:-19.5,z:4.5,col:'#5a8a4a',tabs:SHOPT,greet:'As gosmas estragam minha horta... e eu tenho poções para vender, querido.',hat:'#7a5a3a',camp:true},
 {id:'lyra',name:'Patrulheira Lyra',icon:'🏹',x:12,z:-13,col:'#3f7a55',tabs:SHOPT,greet:'Os lobos andam inquietos. Fique alerta!',hat:'#2f5a2c',camp:true},
 {id:'brum',name:'Sargento Brum',icon:'⚔️',x:20,z:7,col:'#8a3a3a',tabs:SHOPT,greet:'Esses goblins não têm fim. Precisamos de reforços!',hat:'#9aa7b3',camp:true},
 {id:'anselmo',name:'Padre Anselmo',icon:'✝️',x:-20,z:14,col:'#d8d0c0',tabs:SHOPT,greet:'Que as almas descansem em paz... com a sua ajuda.',hat:'#d8d0c0',camp:true},
 {id:'kira',name:'Exploradora Kira',icon:'🧭',x:-48,z:-4,col:'#8a5a9a',tabs:SHOPT,greet:'Cuidado com as teias! Quase não saí viva da gruta.',hat:'#5a3a6a',camp:true},
 {id:'torg',name:'Chefe Torg',icon:'🪓',x:42,z:-33,col:'#4a6a3a',tabs:SHOPT,greet:'Orcs respeitam força. Mostre a sua!',hat:'#5a4a2a',camp:true},
 {id:'yuki',name:'Ermitão Yuki',icon:'❄️',x:-39,z:-50,col:'#9fc4e0',tabs:SHOPT,greet:'O frio revela quem tem coragem.',hat:'#dfeaf5',camp:true},
 {id:'vulkan',name:'Mago Vulkan',icon:'🔥',x:48,z:38,col:'#b5462a',tabs:SHOPT,greet:'As chamas guardam segredos antigos...',hat:'#7a2a1a',camp:true},
 {id:'orion',name:'Sábio Orion',icon:'🔭',x:-55,z:52,col:'#3a5a9a',tabs:SHOPT,greet:'O Dragão Rubro é a maior ameaça deste reino.',hat:'#2a3a6a',camp:true},
 // ===== Solara =====
 {id:'portal_a',name:'🌀 Portal de Solara (Nv 50+)',icon:'🌀',x:14,z:56,col:'#9b7bff',tabs:[],greet:'',portal:{name:'Oásis de Solara',lvl:50,to:{x:300,z:-7}}},
 {id:'portal_b',name:'🌀 Portal para a Vila Aurora',icon:'🌀',x:300,z:-11,col:'#ffcf6b',tabs:[],greet:'',portal:{name:'Vila Aurora',lvl:0,to:{x:14,z:52}}},
 {id:'bau2',name:'Baú do Aventureiro',icon:'📦',x:304.5,z:4,col:'#8a6a43',tabs:['bau'],greet:'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.',chest:true},
 {id:'ferreira',name:'Sahir, o Ferreiro Solar',icon:'🔨',x:293,z:-2,col:'#a86a3a',tabs:['forja','aprimorar','quebrar','caminho'],greet:'Materiais do deserto forjam o melhor aço que você já viu. Também aprimoro equipamentos — mas há risco!',hat:'#6a3a1a',smith:true},
 {id:'mercador2',name:'Hakim, o Mercador',icon:'💰',x:307,z:-2,col:'#2f7a8a',tabs:['comprar','vender'],greet:'Poções superiores e caixas raras, direto das caravanas! Tudo mais caro, mas vale cada moeda.',hat:'#d8c9a0',shop:'solara'},
 {id:'khalid',name:'Comandante Khalid',icon:'🛡️',x:295,z:-6,col:'#a8832a',tabs:['missoes'],greet:'Solara resiste graças a heróis como você. Cumpra as missões principais do deserto.',hat:'#c9a227'},
 {id:'nadir',name:'Caçador Nadir',icon:'🦂',x:321,z:-9,col:'#8a6a3a',tabs:SHOPT,greet:'Os escorpiões ficaram enormes. Cuidado com o ferrão!',hat:'#d8c9a0',camp:true,shop:'solara'},
 {id:'neferu',name:'Escriba Neferu',icon:'📜',x:281,z:-14,col:'#6a5a8a',tabs:SHOPT,greet:'As tumbas guardam segredos... e maldições.',hat:'#3a2a5a',camp:true,shop:'solara'},
 {id:'zafira',name:'Encantadora Zafira',icon:'🐍',x:267,z:14,col:'#3f8a4a',tabs:SHOPT,greet:'As najas obedecem a quem sabe ouvir. Mas estas enlouqueceram.',hat:'#2f6a3a',camp:true,shop:'solara'},
 {id:'ibrahim',name:'Beduíno Ibrahim',icon:'🌪️',x:329,z:20,col:'#c9a45a',tabs:SHOPT,greet:'O vento tem fome. Eu vi uma tempestade andar!',hat:'#e8dcb0',camp:true,shop:'solara'},
 {id:'anuket',name:'Sacerdotisa Anuket',icon:'☥',x:322,z:-42,col:'#4a3a8a',tabs:SHOPT,greet:'Os guardiões de Anúbis já não descansam.',hat:'#d4a62a',camp:true,shop:'solara'},
 {id:'guarda_cripta',name:'Guardião das Criptas',icon:'🗝️',x:309,z:6,col:'#5a4a7a',tabs:['dungeon'],greet:'Há criptas esquecidas nos cantos mais distantes do deserto. Compre o ingresso comigo e fale com o portal da cripta. Quem tem ingresso e está no seu grupo entra junto!',hat:'#d4a62a'},
 {id:'dg_cripta',name:'🏺 Cripta das Areias (Nv 50+)',icon:'🏺',x:366,z:66,col:'#d4a62a',tabs:[],greet:'',dungeon:'cripta'},
 {id:'dg_solar',name:'☀️ Santuário do Sol Poente (Nv 62+)',icon:'☀️',x:366,z:-70,col:'#ffd24a',tabs:[],greet:'',dungeon:'solar'},
 // ===== Nevasca (neve) =====
 {id:'portal_c',name:'🌀 Portal da Nevasca (Nv 75+)',icon:'🌀',x:-32,z:-45,col:'#8fd8ff',tabs:[],greet:'',portal:{name:'Vila da Nevasca',lvl:75,to:{x:-300,z:-7}}},
 {id:'portal_d',name:'🌀 Portal para a Vila Aurora',icon:'🌀',x:-300,z:-11,col:'#ffcf6b',tabs:[],greet:'',portal:{name:'Vila Aurora',lvl:0,to:{x:-32,z:-41}}},
 {id:'guarda_gelo',name:'Vigia das Cidadelas',icon:'🗝️',x:-309,z:6,col:'#5a7aa0',tabs:['dungeon'],greet:'Dois lugares malditos esperam por heróis na Nevasca: a Cidadela Congelada, a noroeste, e o Abismo do Vazio, a sudeste. Compre o ingresso comigo e fale com o portal. Quem tem ingresso e está no seu grupo entra junto!',hat:'#cfe8ff'},
 {id:'dg_cidadela',name:'🏰 Cidadela Congelada (Nv 78+)',icon:'🏰',x:-368,z:-70,col:'#8fd8ff',tabs:[],greet:'',dungeon:'cidadela'},
 {id:'dg_abismo',name:'🌌 Abismo do Vazio (Nv 90+)',icon:'🌌',x:-232,z:68,col:'#a070ff',tabs:[],greet:'',dungeon:'abismo'},
 {id:'bau3',name:'Baú do Aventureiro',icon:'📦',x:-295.5,z:4,col:'#8a6a43',tabs:['bau'],greet:'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.',chest:true},
 {id:'ferreiro_gelo',name:'Ragnar, o Ferreiro do Gelo',icon:'🔨',x:-307,z:-2,col:'#6a8aa8',tabs:['forja','aprimorar','quebrar','caminho'],greet:'O aço temperado na neve nunca quebra. Também aprimoro equipamentos — mas há risco!',hat:'#3a5a78',smith:true},
 {id:'mercador3',name:'Frida, a Mercadora Polar',icon:'💰',x:-293,z:-2,col:'#5a9ab8',tabs:['comprar','vender'],greet:'Poções, caixas e capas para o frio! Tudo caro, mas vale cada moeda.',hat:'#e8f2ff',shop:'gelo'},
 {id:'astrid',name:'Capitão Asgeir',icon:'🛡️',x:-305,z:-6,col:'#4a78a8',tabs:['missoes'],greet:'A Vila da Nevasca resiste graças a heróis como você. Cumpra as missões principais da tundra.',hat:'#c8dcee'},
 {id:'bjorn',name:'Caçador Bjorn',icon:'🐺',x:-288,z:-14,col:'#8a9aa8',tabs:SHOPT,greet:'Os lobos polares ficaram enormes. Não corra, eles são mais rápidos.',hat:'#e8f2ff',camp:true,shop:'gelo'},
 {id:'skadi',name:'Xamã Skadi',icon:'🪓',x:-320,z:-12,col:'#7a5a8a',tabs:SHOPT,greet:'Os bárbaros esqueceram os velhos pactos com o gelo.',hat:'#4a3a6a',camp:true,shop:'gelo'},
 {id:'hilda',name:'Coveiro Halvar',icon:'⚰️',x:-322,z:14,col:'#6a7a98',tabs:SHOPT,greet:'Nem a morte descansa neste frio...',hat:'#3a4a68',camp:true,shop:'gelo'},
 {id:'ingrid',name:'Tecelã Ingrid',icon:'🕸️',x:-280,z:12,col:'#8ab8d0',tabs:SHOPT,greet:'Os fios de cristal valem mais que ouro, se você sobreviver para colhê-los.',hat:'#c8e8f8',camp:true,shop:'gelo'},
 {id:'leif',name:'Explorador Leif',icon:'🧭',x:-300,z:-34,col:'#a8b8c8',tabs:SHOPT,greet:'Vi pegadas do tamanho de uma carroça. Cuidado nos cumes!',hat:'#6a7a8a',camp:true,shop:'gelo'},
 {id:'solveig',name:'Vidente Solveig',icon:'🔮',x:-262,z:-34,col:'#5a8ad0',tabs:SHOPT,greet:'Os morcegos do vale me contaram seu nome antes de você chegar.',hat:'#2a4a8a',camp:true,shop:'gelo'},
 {id:'odin',name:'Sábio Odin',icon:'📖',x:-300,z:44,col:'#9a8ab8',tabs:SHOPT,greet:'O trono de gelo e o pico do dragão guardam o destino deste mundo.',hat:'#4a3a78',camp:true,shop:'gelo'},
 {id:'hamid',name:'Arqueólogo Hamid',icon:'🔭',x:300,z:44,col:'#8a6a4a',tabs:SHOPT,greet:'A grande pirâmide esconde o maior tesouro do mundo... e o maior perigo.',hat:'#a8833a',camp:true,shop:'solara'},
 // ===== Gemólogos: vendem gemas + cinzel de engaste e engastam as gemas nos equipamentos =====
 {id:'gemas_a',name:'Lapidária Gemma',icon:'💎',x:-9.4,z:1.6,col:'#7a4fb0',tabs:['comprar','engastar'],greet:'Gemas de poder, cinzéis de engaste e lapidação na hora! Cada gema dá um bônus fixo ao seu equipamento.',hat:'#4b2f85',shop:'scr',gem:true},
 {id:'gemas_s',name:'Joalheiro Rashid',icon:'💎',x:295.5,z:4,col:'#2f8a9a',tabs:['comprar','engastar'],greet:'As gemas do deserto guardam o poder do sol. Compre gemas, abra novos engastes e encaixe tudo aqui.',hat:'#d8c9a0',shop:'scr',gem:true},
 {id:'gemas_n',name:'Gemóloga Freya',icon:'💎',x:-304.5,z:4,col:'#5a78d0',tabs:['comprar','engastar'],greet:'Gemas forjadas no gelo eterno. Posso vender gemas, abrir engastes e encaixá-las no seu equipamento.',hat:'#c8e8f8',shop:'scr',gem:true},
 // ===== Guildas (fundação e administração) — Caminhos de Especialização desativados por enquanto (v1.83) =====
 {id:'guilda_a',name:'Escrivão Mirel, da Guilda',icon:'🏰',x:-7,z:-6.5,col:'#9a3a3a',tabs:['guilda'],greet:'Fundar uma guilda custa 10.000.000 de ouro. Com ela vêm chat próprio, baú compartilhado e um prêmio semanal coletivo.',hat:'#6a1f1f',banner:'#c23a3a'},
 {id:'guilda_s',name:'Escriba Tamin, da Guilda',icon:'🏰',x:302,z:-9,col:'#a8832a',tabs:['guilda'],greet:'Reúna seus companheiros sob uma só bandeira. Fundar uma guilda custa 10.000.000 de ouro.',hat:'#c9a227',banner:'#d4a62a'},
 {id:'guilda_n',name:'Escrivão Torvald, da Guilda',icon:'🏰',x:-298,z:-9,col:'#3a6aa0',tabs:['guilda'],greet:'No frio, só quem anda em grupo sobrevive. Fundar uma guilda custa 10.000.000 de ouro.',hat:'#c8dcee',banner:'#4a8ad0'},
 // (v1.83: Caminhos desativados por enquanto) {id:'caminhos_a',name:'Mestre Eldrin dos Caminhos',icon:'🧙',x:7.5,z:-6.5,col:'#6b46b5',tabs:['caminhos'],greet:'No nível 100 o herói enfim escolhe quem será. Mas antes é preciso provar que merece.',hat:'#4b2f85',spec:true},
 // (v1.83: Caminhos desativados por enquanto) {id:'caminhos_s',name:'Sábia Nefertari dos Caminhos',icon:'🧙',x:310,z:-5,col:'#8a5aa8',tabs:['caminhos'],greet:'Os caminhos do poder se abrem para quem alcança o nível 100 e passa pela Provação.',hat:'#d4a62a',spec:true},
 // (v1.83: Caminhos desativados por enquanto) {id:'caminhos_n',name:'Ancião Rurik dos Caminhos',icon:'🧙',x:-290,z:-6,col:'#5a78d0',tabs:['caminhos'],greet:'Chegar ao nível 100 é só o começo. Prove seu valor e escolha o seu caminho.',hat:'#dfeaf5',spec:true},
 // ===== Arena PK (zona separada e opcional): um Mestre em cada cidade e o Guardião dentro da arena =====
 {id:'arena_a',name:'Mestre Brutus, da Guerra das Nações',icon:'⚔️',x:10.2,z:-3,col:'#b0452a',tabs:['arena','sobrev','torre'],greet:'A cada 4 horas as nações se enfrentam na Guerra das Nações. Quer saber como funciona? Eu explico tudo.',hat:'#6a2418',banner:'#d4552a',arena:true},
 {id:'arena_s',name:'Mestra Kalila, da Guerra das Nações',icon:'⚔️',x:311,z:1.5,col:'#c0792a',tabs:['arena','sobrev','torre'],greet:'Guardiões, cristais e três rotas até a base inimiga. Veja como se vence a Guerra das Nações.',hat:'#7a4a14',banner:'#e08a2a',arena:true},
 {id:'arena_n',name:'Mestre Bjarn, da Guerra das Nações',icon:'⚔️',x:-289.5,z:2.5,col:'#5a78d0',tabs:['arena','sobrev','torre'],greet:'Nevasca, Solara e Vulcânia viram campo de batalha na Guerra das Nações. Deixe eu te explicar.',hat:'#2a3e6a',banner:'#5a8ad0',arena:true},
 {id:'arena_g',name:'Guardião da Arena',icon:'🏟️',x:1800,z:-31,col:'#a03a2a',tabs:['arena'],greet:'Quem cai precisa voltar à cidade para renascer, sem perder nada. Para sair, fale comigo (só fora de combate).',hat:'#5a1c14',banner:'#d4552a',arena:true}];
/* v1.70 — Vulcânia: portal (perto do Ninho do Dragão), acampamento e portais dos dois calabouços */
NPCS.push(
 {id:'portal_e',name:'🌋 Portal de Vulcânia (Nv 100+)',icon:'🌋',x:-48,z:60,col:'#ff6a2a',tabs:[],greet:'',portal:{name:'Forte de Vulcânia',lvl:100,to:{x:-600,z:-7}}},
 {id:'portal_f',name:'🌀 Portal para a Vila Aurora',icon:'🌀',x:-600,z:-11,col:'#ffcf6b',tabs:[],greet:'',portal:{name:'Vila Aurora (Ninho do Dragão)',lvl:0,to:{x:-48,z:56}}},
 {id:'guarda_lava',name:'Vigia das Fornalhas',icon:'🗝️',x:-609,z:6,col:'#a04a2a',tabs:['dungeon'],greet:'Dois lugares queimam mais que o resto de Vulcânia: a Fornalha dos Titãs, a noroeste, e a Caldeira do Dragão Ancestral, a sudeste. Compre o ingresso comigo e fale com o portal.',hat:'#ff8a3a'},
 {id:'dg_fornalha',name:'⚒️ Fornalha dos Titãs (Nv 104+)',icon:'⚒️',x:-668,z:-70,col:'#ff7a2a',tabs:[],greet:'',dungeon:'fornalha'},
 {id:'dg_caldeira',name:'🌋 Caldeira do Dragão Ancestral (Nv 118+)',icon:'🌋',x:-532,z:68,col:'#ff3a10',tabs:[],greet:'',dungeon:'caldeira'},
 {id:'bau4',name:'Baú do Aventureiro',icon:'📦',x:-594.5,z:5,col:'#8a6a43',tabs:['bau'],greet:'O mesmo baú das outras cidades: seus itens guardados aqui são compartilhados com todos os seus personagens.',chest:true},
 {id:'ferreiro_lava',name:'Brakk, o Ferreiro da Lava',icon:'🔨',x:-608,z:-3,col:'#8a3a1a',tabs:['forja','aprimorar','quebrar','caminho'],greet:'Aqui a forja nunca apaga. Aprimoro equipamentos — e você também pode quebrar itens direto pela mochila.',hat:'#3a1a10',smith:true},
 {id:'mercador4',name:'Ember, a Mercadora das Cinzas',icon:'💰',x:-592,z:-3,col:'#c05a2a',tabs:['comprar','vender'],greet:'Poções superiores e capas! No calor de Vulcânia, ninguém luta sem elas.',hat:'#ffd0a0',shop:'gelo'},
 {id:'gemas_v',name:'Lapidário Rubro',icon:'💎',x:-605.5,z:5,col:'#d03a2a',tabs:['comprar','engastar'],greet:'Gemas nascidas do magma. Vendo gemas, abro engastes e encaixo tudo no seu equipamento.',hat:'#5a1010',shop:'scr',gem:true},
 {id:'vc_ignis',name:'Comandante Ignis',icon:'🛡️',x:-606,z:-8,col:'#a8452a',tabs:['missoes'],greet:'O Forte de Vulcânia é a última linha antes do fogo. Cumpra as missões principais e mostre do que é feito.',hat:'#5a2418'},
 {id:'vc_pyra',name:'Caçadora Pyra',icon:'🦎',x:-584,z:-14,col:'#c06a3a',tabs:SHOPT,greet:'Serpente boa é serpente fria. Cuidado: elas cospem magma.',hat:'#7a3a1a',camp:true,shop:'gelo'},
 {id:'vc_obsid',name:'Mineiro Obsid',icon:'⛏️',x:-620,z:-13,col:'#5a4a5a',tabs:SHOPT,greet:'A obsidiana daqui corta até aço. Pena que os escorpiões pensam o mesmo.',hat:'#2a1a22',camp:true,shop:'gelo'},
 {id:'vc_magnus',name:'Geólogo Magnus',icon:'🪨',x:-622,z:14,col:'#8a6a4a',tabs:SHOPT,greet:'Pedras que andam, pedras que queimam... este vulcão está acordando.',hat:'#5a4a3a',camp:true,shop:'gelo'},
 {id:'vc_cinder',name:'Xamã Cinder',icon:'🔥',x:-578,z:13,col:'#d05a2a',tabs:SHOPT,greet:'O fogo tem voz. Ultimamente, ele só grita.',hat:'#8a1a0a',camp:true,shop:'gelo'},
 {id:'vc_vulkar',name:'Exorcista Vulkar',icon:'✝️',x:-600,z:-34,col:'#6a3a5a',tabs:SHOPT,greet:'Os portões se abriram há três luas. Desde então, não dormimos.',hat:'#2a1a2a',camp:true,shop:'gelo'},
 {id:'vc_ashen',name:'Cronista Ashen',icon:'📜',x:-562,z:-34,col:'#9a8a7a',tabs:SHOPT,greet:'Estes cavaleiros caíram defendendo um reino que já virou cinza.',hat:'#5a5048',camp:true,shop:'gelo'},
 {id:'vc_drakon',name:'Sábio Drakon',icon:'🐉',x:-600,z:44,col:'#b0452a',tabs:SHOPT,greet:'O Dragão Ancestral dormiu por mil anos na caldeira. Ele acordou com fome.',hat:'#6a1408',camp:true,shop:'gelo'});
/* v1.73: Comandante Valen (Vila Aurora) — missões do Nv 25 ao 49, uma a cada 2 níveis (13 no total).
   need = nível mínimo para aceitar. Os alvos são os monstros mais fortes do primeiro mapa. */
ZONES.push(
 {t:'au_lobo',x:15,z:-62,r:9,n:10,col:'#3a3248',name:'Bosque Sombrio'},
 {t:'au_orc',x:62,z:-64,r:9,n:10,col:'#7a2a1a',name:'Charco dos Sapos'},
 {t:'au_esp',x:-66,z:30,r:9,n:9,col:'#3a4a7a',name:'Ruínas Assombradas'},
 {t:'au_ara',x:34,z:64,r:9,n:9,col:'#4a1a5a',name:'Ninho Venenoso'},
 {t:'au_gra',x:-68,z:-34,r:9,n:9,col:'#5a5a62',name:'Pedreira Antiga'},
 {t:'au_tita',x:-70,z:-54,r:3,n:1,col:'#8a8070',name:'Covil do Titã'});
Object.assign(QNAME,{au_lobo:'Ratazanas Sombrias',au_orc:'Sapos Venenosos',au_esp:'Vespas Gigantes',au_ara:'Aranhas Venenosas',au_gra:'Golens de Granito',au_tita:'Titã de Granito'});
NPCS.push({id:'valen',name:'Comandante Valen',icon:'⚔️',x:-13.4,z:-3.6,col:'#9a6a2a',tabs:['missoes'],greet:'Você já não é um novato. Aurora ainda precisa de alguém forte até você seguir para Solara.'});
{ const SL=['weapon','armor','helmet','boots','ring'];
  const L=[
   [25,'au_lobo',25,'Guinchos no Bosque','Ratazanas sombrias tomaram o Bosque Sombrio, ao sul. Elimine 25.'],
   [27,'au_lobo',35,'Ninhada Sombria','A ninhada cresceu e já roí as carroças. Elimine 35 Ratazanas Sombrias.'],
   [29,'au_orc',30,'Coaxar Venenoso','Sapos venenosos tomaram o charco a sudeste. Elimine 30.'],
   [31,'dragao',1,'Fogo no Ninho','O Dragão Rubro despertou de novo no ninho. Derrote-o.'],
   [33,'au_orc',40,'Charco dos Sapos','Os sapos não param de se multiplicar. Elimine mais 40.'],
   [35,'au_esp',30,'Ruínas Zumbindo','Vespas gigantes fizeram ninho nas ruínas a oeste. Elimine 30.'],
   [37,'au_esp',40,'Juramento Quebrado','Destrua o enxame das ruínas: elimine 40 Vespas Gigantes.'],
   [39,'au_ara',35,'O Ninho Venenoso','Aranhas venenosas infestam o nordeste. Elimine 35.'],
   [41,'au_ara',45,'Veneno nas Veias','O veneno já chegou aos poços da vila. Elimine 45 Aranhas Venenosas.'],
   [43,'dragao',2,'Escamas Rubras','Preciso de escamas frescas para os escudos da guarda. Derrote o Dragão Rubro 2 vezes.'],
   [45,'au_gra',40,'A Pedreira Viva','As pedras da Pedreira Antiga ganharam vida. Elimine 40 Golens de Granito.'],
   [47,'au_gra',50,'Coração de Granito','Os golens não param de surgir. Elimine mais 50 para chegar ao covil.'],
   [49,'au_tita',1,'O Titã de Granito','Prove que está pronto para Solara: derrote o Titã de Granito no covil da pedreira.']]
  L.forEach(([rec,tg,qty,t,d],i)=>QUESTS.push({id:'av'+(i+1),npc:'valen',t,d,tg,qty,rec,need:rec,
    rw:{xp:Math.round(xpNeed(rec)*(i===12?1.8:1.2)),   /* v1.74: XP dobrado */gold:rec*300,...(i%2===0?{eq:{slot:SL[(i/2)%5],ilvl:rec+1,rar:i>=8?3:2}}:{pot:{hp:10}}),...(i===4||i===8||i===12?{sp:1}:{})}})); }

/* v1.86: HISTÓRIA — "O Prisma Partido". Missões principais (📖) em uma única cadeia, do Nv 2 ao 150, passando pelas 4 regiões.
   A ordem é global (não por NPC): a próxima só abre quando a anterior foi entregue. Não dão pontos de habilidade (para não
   desequilibrar quem já passou dessas fases — capítulos muito abaixo do seu nível são marcados como vividos no login).
   As missões antigas dos NPCs viram SECUNDÁRIAS e dão menos XP (×0,6), exceto "Caça às Gosmas" (tutorial). */
const STORY_ACTS=['Ato I — Os Ecos','Ato II — O Fragmento do Sol','Ato III — O Fragmento do Gelo','Ato IV — O Fragmento da Chama','Ato V — O Prisma do Amanhecer'];
Object.assign(QNAME,{dg_boss:'Faraó Devorador',dg_sboss:'Sumo-Sacerdote Ra-Tehen',dg_nm2:'Feiticeira da Nevasca',dg_nboss:'Rei do Inverno',dg_vboss:'Arauto do Vazio',dg_vm1:'Duplo Sombrio',dg_vm2:'Devorador de Estrelas',dg_fboss:'Vulcano, o Titã da Fornalha',dg_kboss:'Pyraxis, o Dragão Ancestral'});
{ const g=r=>r<50?r*250:r<75?r*r*2:r<100?r*r*15:r*r*25;
  const S=[ // [ato, npc, nível, alvo, qtd, título, texto, prêmio extra]
  [0,'capitao',2,'slime',8,'O Brilho Desperto','Você é um Despertado: quando cai, a luz te traz de volta à praça. Aurora precisa disso. Comece pelas gosmas: elimine 8.'],
  [0,'elda',3,'slime',12,'Gosmas que Brilham','Essas gosmas brilham por dentro... é luz do antigo Prisma! Elimine 12 para eu estudar.',{pot:{hp:5}}],
  [0,'lyra',5,'lobo',12,'Olhos na Floresta','Os lobos enlouqueceram desde que a luz caiu do céu. Elimine 12.'],
  [0,'brum',8,'goblin',14,'Saqueadores de Luz','Goblins roubam cristais brilhantes na estrada leste. Recupere-os: elimine 14.'],
  [0,'anselmo',11,'esqueleto',14,'Os Mortos Não Descansam','Uma força chamada Vazio acorda os mortos do cemitério. Destrua 14 esqueletos.',{pot:{hp:5}}],
  [0,'kira',14,'aranha',14,'O Brilho na Gruta','Vi um estilhaço de luz no fundo do ninho das aranhas. Abra caminho: elimine 14.'],
  [0,'capitao',15,'golem',1,'O Guardião de Pedra','O Golem Ancião protege o covil onde o estilhaço caiu. Derrote-o e traga a luz.',E('helmet',16,2)],
  [0,'torg',17,'orc',14,'Pacto com os Orcs','Torg também sente o Vazio, mas só conversa com quem vence seus guerreiros: 14 orcs.'],
  [0,'yuki',20,'yeti',14,'Frio Fora de Época','Os yetis desceram cedo: algo no norte esfriou demais. Elimine 14.',{pot:{hp:5}}],
  [0,'vulkan',23,'demonio',14,'Fendas de Fogo','Demônios saem de fendas que antes não existiam. Destrua 14 para selá-las.'],
  [0,'orion',26,'au_lobo',20,'A Lenda do Prisma','Os livros falam do Prisma do Amanhecer, partido em quatro fragmentos. Lobos sombrios guardam as ruínas: elimine 20.'],
  [0,'orion',29,'dragao',1,'O Dragão e o Estilhaço','O Dragão Rubro engoliu um estilhaço do Prisma. Derrote-o e recupere a luz.',E('weapon',30,2)],
  [0,'valen',31,'au_orc',25,'Berserkers Enlouquecidos','A luz roubada deixou os orcs da colina furiosos. Elimine 25 berserkers.',{pot:{hp:10}}],
  [0,'anselmo',36,'au_esp',25,'Juramento Quebrado','As vespas gigantes cresceram com a magia antiga das ruínas. Elimine 25.'],
  [0,'capitao',39,'au_ara',25,'A Confissão de Aldric','Sou o último Guardião vivo. Enquanto conto o resto, o veneno chega aos poços: elimine 25 aranhas venenosas.',{pot:{hp:10}}],
  [0,'valen',44,'au_gra',30,'A Pedreira Desperta','Os golens de granito protegem o caminho até o Titã. Elimine 30.'],
  [0,'capitao',49,'au_tita',1,'O Mapa dos Fragmentos','O Titã de Granito guarda o mapa dos quatro fragmentos. Derrote-o — o portal de Solara espera por você.',E('armor',50,3)],
  [1,'khalid',50,'escorpiao',15,'Areias de Solara','Aldric mandou você? O Fragmento do Sol está aqui, com o Faraó. Primeiro sobreviva às dunas: 15 escorpiões.'],
  [1,'neferu',53,'mumia',18,'As Bandagens Falam','As bandagens das múmias trazem escritos sobre o Faraó. Elimine 18 e eu traduzo.',{pot:{hp:10}}],
  [1,'hamid',56,'dg_boss',1,'A Cripta Esquecida','A Cripta das Areias guarda o primeiro selo do Faraó. Derrote o Faraó Devorador lá dentro.'],
  [1,'zafira',59,'cobra',20,'A Serpente Dourada','As najas douradas servem à serpente que guarda o trono. Elimine 20.'],
  [1,'ibrahim',62,'elemental',20,'Tempestade Viva','O fragmento enlouqueceu o vento do deserto. Acalme-o: elimine 20 elementais de areia.',{pot:{hp:10}}],
  [1,'anuket',64,'dg_sboss',1,'O Santuário do Sol','O sumo-sacerdote Ra-Tehen usa a luz do Sol em rituais proibidos. Detenha-o no Santuário do Sol Poente.'],
  [1,'khalid',66,'colosso',1,'O Colosso Negro','O Colosso de Obsidiana bloqueia o cânion até a pirâmide. Derrube-o.',E('boots',67,3)],
  [1,'anuket',68,'chacal',20,'Vigília dos Chacais','Os chacais guardam a pirâmide há mil anos. Liberte 20 deles.'],
  [1,'hamid',71,'sacerdote',20,'O Culto do Faraó','Sacerdotes profanos alimentam o Faraó com almas. Elimine 20.',{pot:{hp:10}}],
  [1,'khalid',74,'farao',1,'O Faraó Imortal','Ele fez do Fragmento do Sol a própria imortalidade. Derrote o Faraó e tome o fragmento!',E('weapon',75,3)],
  [2,'astrid',75,'lobo_polar',18,'O Reino Congelado','Valdrak está sob gelo eterno desde que o segundo fragmento caiu. Abra caminho: 18 lobos polares.'],
  [2,'skadi',78,'barbaro',20,'Bárbaros do Inverno','Os bárbaros adoram o frio e atacam quem tenta quebrá-lo. Elimine 20.',{pot:{hp:10}}],
  [2,'solveig',81,'dg_nm2',1,'A Princesa de Gelo','Vejo uma princesa presa no próprio feitiço: a Feiticeira da Nevasca. Liberte-a na Cidadela Congelada.'],
  [2,'hilda',84,'esq_gelo',20,'O Povo de Valdrak','Os esqueletos congelados são o povo de Valdrak. Dê descanso a 20.'],
  [2,'ingrid',87,'aranha_cristal',20,'Teias de Luz','As aranhas tecem teias com pó do fragmento. Elimine 20 aranhas de cristal.',{pot:{hp:10}}],
  [2,'leif',89,'golem_gelo',1,'O Golem da Geleira','O Golem de Gelo Eterno nasceu do fragmento. Derrote-o.',E('helmet',90,3)],
  [2,'solveig',92,'dg_vboss',1,'A Ferida do Mundo','Onde o Prisma se partiu abriu-se o Abismo do Vazio. Desça e derrote o Arauto do Vazio.'],
  [2,'leif',94,'yeti_anciao',20,'Gigantes da Montanha','Os yetis anciões guardam a trilha até o pico do dragão. Elimine 20.'],
  [2,'odin',96,'dg_nboss',1,'O Rei do Inverno','O Rei do Inverno não quer soltar Valdrak. Derrote-o no trono da Cidadela.',{pot:{hp:15}}],
  [2,'solveig',97,'espectro',20,'Almas do Vale','Os morcegos glaciais são atraídos pelos ecos do Vazio. Elimine 20.'],
  [2,'astrid',99,'dragao_gelo',1,'O Dragão Glacial','O Fragmento do Gelo bate no peito do Dragão Glacial. Derrote-o e Valdrak verá o sol de novo!',E('armor',100,3)],
  [3,'vc_ignis',100,'vc_sal',25,'A Terra que Queima','O último fragmento, o da Chama, está aqui — e a Fornalha dos Titãs pode reforjar o Prisma. Elimine 25 serpentes de magma.'],
  [3,'vc_obsid',104,'vc_esc',25,'Ferrões de Obsidiana','Os escorpiões de obsidiana fecharam a mina que leva à Fornalha. Elimine 25.',{pot:{hp:15}}],
  [3,'vc_magnus',108,'dg_fboss',1,'A Fornalha dos Titãs','Vulcano, o Titã da Fornalha, não deixa ninguém tocar a bigorna. Derrote-o.'],
  [3,'vc_magnus',111,'vc_gol',25,'Pedra que Anda','Os golens de lava carregam o calor da Fornalha. Elimine 25.',E('boots',112,3)],
  [3,'vc_cinder',115,'vc_ele',25,'Chamas Rebeldes','O fragmento enlouqueceu os elementais de fogo. Elimine 25.',{pot:{hp:15}}],
  [3,'vc_vulkar',120,'vc_ifrit',1,'O Senhor das Chamas','Ifrit roubou parte da chama do fragmento. Derrote-o no trono.'],
  [3,'vc_vulkar',122,'vc_dem',30,'Portões do Inferno','Sem Ifrit, os demônios infernais estão sem rumo. Elimine 30.'],
  [3,'vc_ashen',125,'vc_cav',30,'A Ordem nas Cinzas','Os cavaleiros das cinzas eram Guardiões que caíram aqui. Liberte 30.',{pot:{hp:15}}],
  [3,'vc_drakon',128,'dg_kboss',1,'Pyraxis','Na Caldeira, Pyraxis guarda o caminho até o Dragão Ancestral. Derrote-o.'],
  [3,'vc_drakon',130,'vc_dragao',1,'O Dragão Ancestral','O Fragmento da Chama arde no peito do Dragão Ancestral. Vença-o!',E('weapon',131,3)],
  [4,'vc_magnus',132,'vc_ele',40,'Brasas para a Bigorna','Com os quatro fragmentos, posso reforjar o Prisma. A bigorna pede fogo puro: elimine 40 elementais.'],
  [4,'vc_drakon',134,'vc_dragao',1,'A Escama Ancestral','O Dragão Ancestral renasceu das cinzas. Preciso de uma escama dele para o Prisma.',{pot:{hp:20}}],
  [4,'vc_magnus',136,'dg_kboss',1,'O Prisma Reforjado','Pyraxis tenta apagar a forja enquanto eu martelo. Segure-o na Caldeira!',E('ring',137,3)],
  [4,'vc_ashen',138,'vc_cav',40,'Cinzas Corrompidas','O Prisma reforjado assustou o Vazio, que agora possui os cavaleiros das cinzas. Elimine 40.'],
  [4,'vc_vulkar',140,'vc_dem',45,'O Vazio Abre Portas','O Vazio abre portas no inferno para fugir da luz. Elimine 45 demônios.',{pot:{hp:20}}],
  [4,'solveig',142,'dg_vm1',1,'O Seu Reflexo','O Vazio criou uma cópia de você no Abismo. Derrote o Duplo Sombrio.'],
  [4,'solveig',144,'dg_vm2',1,'O Devorador de Estrelas','Ele come a luz do Prisma pelo outro lado da rachadura. Derrote-o no Abismo.',E('helmet',145,3)],
  [4,'vc_ashen',146,'vc_cav',50,'A Última Vigília','Os Guardiões caídos lutam uma última vez. Dê-lhes paz: 50 cavaleiros das cinzas.'],
  [4,'capitao',148,'vc_dragao',1,'O Juramento Renovado','Aldric nomeia você Guardião da nova Ordem. O juramento exige vencer o Dragão Ancestral mais uma vez.',{pot:{hp:20}}],
  [4,'capitao',150,'dg_vboss',1,'Fechar a Rachadura','Com o Prisma do Amanhecer em mãos, desça ao Abismo e derrote o Arauto do Vazio. A luz fará o resto.',E('weapon',151,3)]];
  S.forEach(([a,npc,rec,tg,qty,t,d,x],i)=>QUESTS.push({id:'hs'+(i+1),main:1,act:a,npc,t,d,tg,qty,rec,need:rec,
    rw:{xp:Math.round(xpNeed(rec)*(qty===1?1.3:0.9)),gold:g(rec),...(x||{})}})); }
for (const q of QUESTS) if (!q.main && q.id !== 'q1') q.rw.xp = Math.max(20, Math.round(q.rw.xp * 0.6));   // secundárias: menos XP
const MAINQ = QUESTS.filter(q => q.main);
/** Cadeia da missão: principais seguem a ordem da história; secundárias, a ordem de cada NPC. */
const qChain = q => q.main ? MAINQ : QUESTS.filter(x => x.npc === q.npc && !x.main);
/** A missão está liberada (a anterior da mesma cadeia foi entregue)? */
function qOpen(c, q) { if (c.quests && c.quests[q.id]) return true;   /* v4.6.3: missão já aceita continua liberada mesmo se a ordem da fila mudar */
  const l = qChain(q), i = l.indexOf(q); if (i <= 0) return true; const p = c.quests && c.quests[l[i - 1].id]; return !!(p && p.done); }
/** Próxima missão da história ainda não entregue (ou null se terminou). */
const storyNext = c => MAINQ.find(q => !(c.quests && c.quests[q.id] && c.quests[q.id].done)) || null;

// Cidades mais espaçadas: os NPCs que ficavam dentro das zonas seguras antigas (raio 11 / 13) são afastados do centro na mesma proporção
// em que a zona segura cresceu (Aurora 11→15; Solara e Nevasca 13→17,5). NPCs de fora (missões, portais de calabouço) não mudam.
{ const OLD = [{ x: 0, r: 11, k: 15 / 11 }, { x: 300, r: 13, k: 17.5 / 13 }, { x: -300, r: 13, k: 17.5 / 13 }];
  for (const n of NPCS) { if (n.id === 'arena_g') continue; const t = OLD.find(q => Math.hypot(n.x - q.x, n.z) < q.r + .5); if (!t) continue;
    n.x = Math.round((t.x + (n.x - t.x) * t.k) * 10) / 10; n.z = Math.round(n.z * t.k * 10) / 10; } }

/* ====================== v1.91 — NAÇÕES e CIDADE DAS MÁQUINAS (Nv 130–150, zona PK total) ======================
   Nações: no Nv 50 o jogador jura lealdade a uma das duas (Arauto das Nações, em Aurora, Solara e Vulcânia). A escolha é
   definitiva e muda a cor do nome sobre a cabeça. Só quem tem nação entra na Cidade das Máquinas.
   Cidade das Máquinas (centro x = -900): portal em Vulcânia (Nv 130+). Não há zona segura — o mapa inteiro é PK entre
   NAÇÕES diferentes (o seu grupo e a sua nação nunca são alvo). Cada nação nasce numa base, em extremos opostos do mapa
   (Kharzun ao norte, Azurath ao sul). Na base só há o portal de volta e um vendedor de poções. */
const NATIONS = {
  1: { id: 1, n: 'Kharzun', full: 'Império Rubro de Kharzun', ao: 'ao', i: '🐉', col: '#ff5f45', d: 'Forjado no aço e no fogo, o Império Rubro acredita que só a força mantém o mundo de pé. Seus guerreiros marcham sob o dragão escarlate.' },
  2: { id: 2, n: 'Azurath', full: 'Confederação Azul de Azurath', ao: 'à', i: '🦅', col: '#45b6ff', d: 'Unidas pelo saber e pelo mar, as cidades de Azurath estudam as máquinas antigas para dominá-las. Voam sob a águia de safira.' } };
const NAT_LV = 50;
const NAT_RW = { xp: Math.round(xpNeed(NAT_LV) * .6), gold: 15000, hp: 10 };
const WAR = { x: -900, minLv: 130, base: { 1: { x: -900, z: -68 }, 2: { x: -900, z: 68 } }, prot: 5000, resp: 5000, potWin: 10000 };
const warIn = (x, z) => x < 450 && WORLD.regAt(x, z || 0) === -900;

/* ---- monstros (mesma curva de Vulcânia, continuando de 130 a 150) ---- */
const mcMob = (model, o) => { const L = (o.lv[0] + o.lv[1]) / 2, k = L - 100, f = o.fly ? .82 : 1;
  return Object.assign({ model, eva: 0, boss: false, hp: Math.round((16000 + k * 750) * f), atk: Math.round((950 + k * 21) * (o.fly ? .9 : 1)), def: Math.round(240 + k * 5.2), xp: Math.round(xpNeed(L) / 55),
    gold: [Math.round(1500 + k * 60), Math.round(2400 + k * 90)], spd: 3, aggro: 9, rng: 2.2, atkInt: 1500, resp: 15, leash: 20, h: 2.8, eq: .17, pot: .07, mats: {} }, o); };
const mcBoss = (model, o) => { const L = o.lv[0], k = L - 100;
  return Object.assign({ model, boss: true, eva: 0, hp: Math.round(320000 + k * 16000), atk: Math.round(1500 + k * 24), def: Math.round(300 + k * 5), xp: Math.round(xpNeed(L) * .45),
    gold: [30000 + k * 1200, 45000 + k * 1800], spd: 2.2, aggro: 11, rng: 3.4, atkInt: 1700, resp: 400, leash: 26, h: 6, eq: 1, pot: 1, rb: 3, matMax: 3, mats: {} }, o); };
Object.assign(MT, {
  mc_ara: mcMob('mspider', { n: 'Aranha de Sucata', lv: [130, 134], spd: 3.4, h: 2.3 }),
  mc_cao: mcMob('mhound', { n: 'Cão de Caça Mecânico', lv: [130, 134], spd: 3.9, eva: .15, h: 2.3 }),
  mc_aut: mcMob('automaton', { n: 'Autômato Carrasco', lv: [135, 139], h: 3.3 }),
  mc_dro: mcMob('mdrone', { n: 'Drone Vigia', lv: [136, 140], fly: 1, rng: 6.5, atkInt: 2300, spd: 3.2, burst: 3, h: 2.1 }),
  mc_cor: mcMob('mraven', { n: 'Corvo de Ferro', lv: [136, 140], fly: 1, rng: 6, atkInt: 2400, spd: 3.6, burst: 2, dive: { every: 8000, mult: 1.5 }, h: 2.1 }),
  mc_ser: mcMob('mcrawler', {tint:'#8a929a', n: 'Rastejante Serrador', lv: [141, 145], spd: 2.6, h: 2.6 }),
  mc_ves: mcMob('mwasp', { n: 'Vespa de Aço', lv: [141, 145], fly: 1, rng: 5.5, atkInt: 2200, spd: 3.8, burst: 2, dive: { every: 6500, mult: 1.7 }, h: 4.4 }),
  mc_gol: mcMob('gearGolem', { n: 'Golem de Engrenagens', lv: [145, 149], spd: 2.3, rng: 2.8, atkInt: 1800, h: 4.4 }),
  mc_cei: mcMob('reaper', { n: 'Ceifador de Cromo', lv: [146, 150], spd: 3.2, rng: 2.6, h: 3.7 }),
  /* v5.0.0: Distrito Proibido (sul da Cidade das Máquinas) — antes não havia nenhum monstro entre os níveis 151 e 169 */
  mc_aut2: mcMob('automaton', { n: 'Carrasco Blindado', lv: [151, 156], spd: 3.1, h: 3.3 }),
  mc_gol2: mcMob('gearGolem', { n: 'Golem da Fornalha', lv: [157, 162], spd: 2.4, rng: 2.8, atkInt: 1800, h: 4.6, tint: '#e08a50' }),
  mc_cei2: mcMob('reaper', { n: 'Ceifador Ômega', lv: [163, 169], spd: 3.3, rng: 2.6, h: 4.0, tint: '#c04a5a' }),
  mc_b1: mcBoss('mtitan', { n: 'Colosso Esmagador', lv: [140, 140], sc: 1.1, h: 7 }),
  mc_b2: mcBoss('mspider', { n: 'A Matriarca de Aço', lv: [145, 145], sc: 1.9, rng: 4.2, h: 5 }),
  mc_b3: mcBoss('dragao', { n: 'Wyrm Ômega', lv: [150, 150], tint: '#5a6470', sc: 1.05, fly: 1, rng: 6, h: 6.5 })
});
Object.assign(OG, {
  mc_ara: { sf: 'de Sucata', col: '#8a7e72', col2: '#2a2622', el: 'poison', ft: 'stinger', vset: 2 },
  mc_cao: { sf: 'do Cão de Ferro', col: '#7a6a62', col2: '#2a1e1a', el: 'shadow', ft: 'spikes', vset: 2 },
  mc_aut: { sf: 'do Autômato', col: '#9aa0a8', col2: '#2e3036', el: 'lightning', ft: 'skull', vset: 2 },
  mc_dro: { sf: 'do Drone', col: '#6a8aa0', col2: '#1a2a36', el: 'lightning', ft: 'eyes', vset: 2 },
  mc_cor: { sf: 'do Corvo de Ferro', col: '#5a5a66', col2: '#1a1a22', el: 'shadow', ft: 'spikes', vset: 2 },
  mc_ser: { sf: 'Serrador', col: '#b05a3a', col2: '#3a1a10', el: 'fire', ft: 'spikes', vset: 2 },
  mc_ves: { sf: 'da Vespa de Aço', col: '#c8a03a', col2: '#3a2a10', el: 'poison', ft: 'stinger', vset: 2 },
  mc_gol: { sf: 'das Engrenagens', col: '#a88a5a', col2: '#3a2c18', el: 'fire', ft: 'rock', vset: 2 },
  mc_cei: { sf: 'de Cromo', col: '#c8d0dc', col2: '#2a2e36', el: 'soul', ft: 'horns', vset: 2 },
  mc_aut2: { sf: 'do Carrasco', col: '#8a94a8', col2: '#1e2430', el: 'lightning', ft: 'rock', vset: 2 }, mc_gol2: { sf: 'da Fornalha', col: '#d0703a', col2: '#3a1a0c', el: 'fire', ft: 'rock', vset: 2 }, mc_cei2: { sf: 'Ômega', col: '#c04a5a', col2: '#2a0e16', el: 'soul', ft: 'horns', vset: 2 },
  mc_b1: { sf: 'do Colosso Esmagador', col: '#8a5a4a', col2: '#2a1610', el: 'fire', ft: 'rock', vset: 2 },
  mc_b2: { sf: 'da Matriarca', col: '#7a8a9a', col2: '#1a222a', el: 'poison', ft: 'crown', vset: 2 },
  mc_b3: { sf: 'Ômega', col: '#d03a4a', col2: '#3a0a12', el: 'lightning', ft: 'spikes', vset: 2 } });
ZONES.push(
  { t: 'mc_ara', x: -952, z: -38, r: 10, n: 13, col: '#3a3634', name: 'Ferro-Velho das Aranhas' },
  { t: 'mc_cao', x: -952, z: 38, r: 10, n: 13, col: '#3a3230', name: 'Canil Abandonado' },
  { t: 'mc_aut', x: -950, z: 0, r: 10, n: 13, col: '#2e3036', name: 'Linha de Montagem Morta' },
  { t: 'mc_dro', x: -900, z: -36, r: 9, n: 12, col: '#2a3038', name: 'Torres de Vigia' },
  { t: 'mc_cor', x: -900, z: 36, r: 9, n: 12, col: '#30282c', name: 'Ninhal de Ferro' },
  { t: 'mc_ser', x: -850, z: -38, r: 9, n: 12, col: '#3a2a26', name: 'Serraria Rubra' },
  { t: 'mc_ves', x: -850, z: 38, r: 9, n: 12, col: '#2e2a22', name: 'Colmeia de Aço' },
  { t: 'mc_gol', x: -849, z: -12, r: 9, n: 12, col: '#3a3632', name: 'Fundição das Engrenagens' },
  { t: 'mc_cei', x: -849, z: 12, r: 9, n: 12, col: '#26262e', name: 'Câmara dos Ceifadores' },
  { t: 'mc_b1', x: -973, z: 0, r: 4, n: 1, col: '#2a1612', name: 'Pátio do Colosso' },
  { t: 'mc_b2', x: -827, z: 0, r: 4, n: 1, col: '#1a222a', name: 'Teia da Matriarca' },
  { t: 'mc_b3', x: -900, z: 0, r: 6, n: 1, col: '#2a0a12', name: 'Reator Ômega' });
Object.assign(QNAME, { mc_ara: 'aranhas de sucata', mc_cao: 'cães mecânicos', mc_aut: 'autômatos carrascos', mc_dro: 'drones vigia', mc_cor: 'corvos de ferro', mc_ser: 'rastejantes serradores',
  mc_ves: 'vespas de aço', mc_gol: 'golens de engrenagens', mc_cei: 'ceifadores de cromo', mc_aut2: 'carrascos blindados', mc_gol2: 'golens da fornalha', mc_cei2: 'ceifadores ômega', mc_b1: 'Colosso Esmagador', mc_b2: 'Matriarca de Aço', mc_b3: 'Wyrm Ômega',
  dg_xboss: 'Supervisor Ferro-Velho', dg_yboss: 'Forja-Mãe' });

/* ---- calabouços da Cidade das Máquinas: mecânicas novas (lasers, geradores, alavancas, escolta, sobrecarga) ---- */
Object.assign(MT, {
  /* Fábrica de Ferrugem (Nv 132–140) */
  dg_xa: dg2m('mc_ara', [132, 134], { h: 1, a: 1, d: 1 }, { n: 'Sucateiro' }),
  dg_xb: dg2m('mc_aut', [133, 135], { h: 1.1, a: 1.05, d: 1.1 }, { n: 'Montador Defeituoso' }),
  dg_xc: dg2m('mc_dro', [134, 136], { h: .8, a: 1.1, d: .8 }, { n: 'Drone de Solda' }),
  dg_xd: dg2m('mc_ser', [135, 137], { h: 1.3, a: 1.1, d: 1.2, x: 1.2 }, { n: 'Triturador' }),
  dg_xe: dg2m('mc_cao', [134, 136], { h: .8, a: .95, d: .9 }, { n: 'Cão de Ferrugem', spd: 4.2 }),
  dg_xcond: dg2m('mc_aut', [136, 136], { h: 1.4, a: 0, d: 1.2, x: 1 }, { n: 'Condutor de Energia', model: 'mcond', node: true, rng: 0, atkInt: 999999, spd: 0, aggro: 0, h: 4, fly: 0, burst: 0, dive: 0 }),
  dg_xm1: dg2b('mc_b1', 136, { h: 10, a: 1.45, d: 1.5, xd: 8 }, { n: 'Capataz de Sucata', model: 'mtitan', sc: 1.0, rng: 3.8 }),
  dg_xm2: dg2b('mc_gol', 138, { h: 12, a: 1.5, d: 1.5, xd: 6.5 }, { n: 'A Prensa Viva', model: 'gearGolem', sc: 1.3, rng: 4 }),
  dg_xboss: dg2b('mc_b1', 140, { h: 22, a: 1.8, d: 1.6, xd: 4.2 }, { n: 'Supervisor Ferro-Velho', model: 'mtitan', sc: 1.35, rng: 4.6, tint: '#9a6a3a' }),
  /* Núcleo da Forja-Mãe (Nv 142–150) */
  dg_ya: dg2m('mc_cei', [142, 144], { h: 1, a: 1, d: 1 }, { n: 'Sentinela de Cromo' }),
  dg_yb: dg2m('mc_ves', [143, 145], { h: .85, a: 1.1, d: .85 }, { n: 'Vespa do Núcleo' }),
  dg_yc: dg2m('mc_gol', [144, 146], { h: 1.3, a: 1.1, d: 1.25, x: 1.2 }, { n: 'Forjador Ancestral' }),
  dg_yd: dg2m('mc_cor', [144, 146], { h: .85, a: 1.1, d: .85 }, { n: 'Corvo Elétrico' }),
  dg_ye: dg2m('mc_ara', [145, 147], { h: .9, a: 1, d: .9 }, { n: 'Aranha de Cabos', spd: 4 }),
  dg_ycond: dg2m('mc_aut', [146, 146], { h: 1.5, a: 0, d: 1.3, x: 1 }, { n: 'Condutor do Núcleo', model: 'mcond', node: true, rng: 0, atkInt: 999999, spd: 0, aggro: 0, h: 4, fly: 0, burst: 0, dive: 0 }),
  dg_ym1: dg2b('mc_b1', 146, { h: 10, a: 1.45, d: 1.5, xd: 8 }, { n: 'Sentinela Ômega', model: 'automaton', sc: 1.7, rng: 3.6, tint: '#b8c0cc' }),
  dg_ym2: dg2b('mc_b2', 148, { h: 12, a: 1.5, d: 1.5, xd: 6.5 }, { n: 'A Tecelã de Cabos', model: 'mspider', sc: 1.9, rng: 4.4 }),
  dg_yboss: dg2b('mc_b1', 150, { h: 24, a: 1.85, d: 1.7, xd: 4.2 }, { n: 'A Forja-Mãe', model: 'mtitan', sc: 1.5, rng: 4.8, tint: '#a83a3a' }) });
for (const [a, b] of [['dg_xa', 'mc_ara'], ['dg_xb', 'mc_aut'], ['dg_xc', 'mc_dro'], ['dg_xd', 'mc_ser'], ['dg_xe', 'mc_cao'], ['dg_xcond', 'mc_aut'], ['dg_xm1', 'mc_b1'], ['dg_xm2', 'mc_gol'], ['dg_xboss', 'mc_b1'],
  ['dg_ya', 'mc_cei'], ['dg_yb', 'mc_ves'], ['dg_yc', 'mc_gol'], ['dg_yd', 'mc_cor'], ['dg_ye', 'mc_ara'], ['dg_ycond', 'mc_aut'], ['dg_ym1', 'mc_aut'], ['dg_ym2', 'mc_b2'], ['dg_yboss', 'mc_b3']]) OG[a] = OG[b];
for (const k in MT) MT[k].id = k;
DUNGEONS.push({
  id: 'fabrica', name: 'Fábrica de Ferrugem', icon: '🏭', reg: -900, sellReg: -600, minLevel: 132, price: 5000000, time: 3300, ilvl: [134, 142], cx: 1380, grace: 300, theme: 'mech', tixMob: .002, tixBoss: .01,
  desc: 'Uma fábrica que nunca parou: lasers na linha de montagem, geradores para religar, alavancas que precisam ser puxadas juntas, um núcleo para escoltar e três chefes de aço. 10 etapas. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
  start: { x: 1380, z: -74 }, pa: [0, -78], pb: [34, 234],
  titles: { 1: 'Operário da Fábrica', 10: 'Mestre de Linha', 50: 'Desmontador', 100: 'Lenda da Fábrica de Ferrugem' },
  cm: ['dg_xm1', 'dg_xm2', 'dg_xboss'], mm: ['dg_xa', 'dg_xb', 'dg_xc', 'dg_xd', 'dg_xe'],
  rooms: [rm(-12, -80, 12, -60, 0), rm(-4, -60, 4, -20, 1), rm(-26, -20, 26, 16, 2), rm(-4, 16, 4, 24, 3), rm(-20, 24, 20, 52, 3), rm(-4, 52, 4, 58, 4), rm(-16, 58, 16, 86, 4),
    rm(-4, 86, 4, 92, 5), rm(-30, 92, 30, 124, 5), rm(-4, 124, 4, 130, 6), rm(-18, 130, 18, 156, 6), rm(-4, 156, 4, 162, 7), rm(-16, 162, 16, 188, 7),
    rm(-4, 188, 4, 194, 8), rm(-40, 194, 40, 206, 8), rm(30, 206, 38, 212, 9), rm(14, 212, 54, 238, 9)],
  objs: [
    { id: 'tm1', kind: 'term', at: [2.4, -23.5], name: 'Terminal da Linha', sym: '🖥️', col: '#ff3a3a' },
    { id: 'gx1', kind: 'gen', at: [-18, -12], name: 'Gerador Oeste', sym: '⚡', col: '#ffb02a' },
    { id: 'gx2', kind: 'gen', at: [18, -12], name: 'Gerador Leste', sym: '⚡', col: '#ffb02a' },
    { id: 'gx3', kind: 'gen', at: [0, 10], name: 'Gerador Central', sym: '⚡', col: '#ffb02a' },
    { id: 'lx1', kind: 'lever', at: [-26, 96], name: 'Alavanca Vermelha', sym: '🔴', col: '#ff4a4a' },
    { id: 'lx2', kind: 'lever', at: [26, 96], name: 'Alavanca Amarela', sym: '🟡', col: '#ffd24a' },
    { id: 'lx3', kind: 'lever', at: [0, 121], name: 'Alavanca Azul', sym: '🔵', col: '#4aa8ff' }],
  stages: [
    { k: 'kill', t: 'dg_xa', n: 24, need: 20, room: [-10, -78, 10, -62], text: 'Elimine os Sucateiros' },
    { k: 'lasers', room: [-4, -60, 4, -20], term: 'tm1', every: 2600, mult: 1.3, delay: 1100, c: '#ff2a2a', spawn: { every: 9000, t: ['dg_xe'], n: [2, 3], cap: 8 }, text: 'Atravesse a Linha de Montagem e desligue o terminal' },
    { k: 'power', objs: ['gx1', 'gx2', 'gx3'], r: 6, secs: 22, room: [-26, -20, 26, 16], waves: { every: 8000, t: ['dg_xb', 'dg_xc'], n: [2, 4] }, text: 'Religue os geradores (fique perto deles até carregar)' },
    { k: 'kill', t: 'dg_xd', n: 18, need: 14, room: [-18, 26, 18, 50], text: 'Elimine os Trituradores', hz: { every: 4200, n: 2, r: 3.2, mult: 1.2, delay: 1700, c: '#ff4a1a', name: 'Faíscas' } },
    { k: 'boss', t: 'dg_xm1', at: [0, 74], room: [-14, 60, 14, 84], chest: { slot: 190, tier: 1 }, text: 'Derrote o Capataz de Sucata',
      mech: { adds: { at: [.7, .35], t: 'dg_xe', n: 4 }, sweep: { every: 11000, arms: 4, len: 13, r: 1.7, mult: 1.4, delay: 1300, c: '#ff2a2a', name: 'Varredura Laser' }, big: BIG([.5], 8, 2.4, '#ff6a2a', 'Pisão Hidráulico') } },
    { k: 'levers', objs: ['lx1', 'lx2', 'lx3'], win: 18, room: [-30, 92, 30, 124], guards: { t: 'dg_xb', n: 3 }, bad: { r: 5, mult: 1.6, delay: 900, c: '#6ad0ff' }, text: 'Puxe as 3 alavancas em até 18 s' },
    { k: 'waves', room: [-16, 132, 16, 154], text: 'Resista à Recicladora', gap: 5000, list: [{ t: 'dg_xa', n: 8 }, { t: 'dg_xc', n: 6 }, { t: 'dg_xd', n: 6 }, { t: 'dg_xb', n: 6 }] },
    { k: 'boss', t: 'dg_xm2', at: [0, 176], room: [-14, 164, 14, 186], chest: { slot: 191, tier: 2 }, text: 'Derrote a Prensa Viva',
      mech: { overload: { at: [.6, .3], t: 'dg_xcond', n: 4, secs: 25, mult: 2.6, text: 'A Prensa entrou em SOBRECARGA! Destrua os Condutores de Energia antes da explosão!' }, big: BIG([.75], 8, 2.5, '#ff7a2a', 'Prensagem'), rain: RAIN(3, 3, 9500, 3, 1.2, '#ff4a1a', 'Chuva de Rebites') } },
    { k: 'escort', path: [[-34, 200], [34, 200]], spd: 1.4, r: 7, hp: 250, loss: 1.2, room: [-40, 194, 40, 206], spawn: { every: 7000, t: ['dg_xa', 'dg_xe', 'dg_xc'], n: [2, 3], cap: 10 }, text: 'Escolte o Núcleo de Energia até o fim da esteira' },
    { k: 'boss', t: 'dg_xboss', at: [34, 226], room: [16, 214, 52, 236], chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote o Supervisor Ferro-Velho',
      mech: { sweep: { every: 12000, arms: 5, len: 14, r: 1.7, mult: 1.5, delay: 1300, c: '#ff2a2a', name: 'Varredura Laser' }, overload: { at: [.5], t: 'dg_xcond', n: 5, secs: 22, mult: 2.8, text: 'O Supervisor sobrecarregou a fábrica! Destrua os Condutores!' },
        rain: RAIN(4, 3, 9000, 3.2, 1.3, '#ff4a1a', 'Ferro Derretido'), adds: { at: [.8, .4], t: 'dg_xb', n: 4 }, nova: { every: 16000, r: 7.5, mult: 2, delay: 1800, c: '#ff2a2a', name: 'Descarga Elétrica' }, enrage: .2 } }
  ]
});
DUNGEONS.push({
  id: 'nucleo', name: 'Núcleo da Forja-Mãe', icon: '⚙️', reg: -900, sellReg: -600, minLevel: 142, price: 9000000, time: 3600, ilvl: [144, 152], cx: 1590, grace: 300, theme: 'mech2', tixMob: .002, tixBoss: .01,
  desc: 'O coração de toda a Cidade das Máquinas: um núcleo para escoltar, alavancas, lasers, geradores, um reator para segurar e a própria Forja-Mãe. 11 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
  start: { x: 1590, z: -74 }, pa: [0, -78], pb: [15, 234],
  titles: { 1: 'Invasor do Núcleo', 10: 'Quebra-Engrenagens', 50: 'Ruína das Máquinas', 100: 'Lenda da Forja-Mãe' },
  cm: ['dg_ym1', 'dg_ym2', 'dg_yboss'], mm: ['dg_ya', 'dg_yb', 'dg_yc', 'dg_yd', 'dg_ye'],
  rooms: [rm(-12, -80, 12, -60, 0), rm(-4, -60, 4, -52, 1), rm(-36, -52, 36, -40, 1), rm(-4, -40, 4, -34, 2), rm(-36, -34, 36, 0, 2), rm(-4, 0, 4, 6, 3), rm(-18, 6, 18, 36, 3),
    rm(-4, 36, 4, 80, 4), rm(-30, 80, 30, 116, 5), rm(-4, 116, 4, 122, 6), rm(-18, 122, 18, 150, 6), rm(-4, 150, 4, 156, 7), rm(-20, 156, 20, 182, 7),
    rm(-4, 182, 4, 186, 8), rm(-18, 186, 18, 206, 8), rm(18, 190, 40, 202, 9), rm(28, 202, 36, 210, 10), rm(-10, 210, 40, 238, 10)],
  objs: [
    { id: 'ly1', kind: 'lever', at: [-30, -28], name: 'Alavanca Vermelha', sym: '🔴', col: '#ff4a4a' },
    { id: 'ly2', kind: 'lever', at: [30, -28], name: 'Alavanca Amarela', sym: '🟡', col: '#ffd24a' },
    { id: 'ly3', kind: 'lever', at: [0, -4], name: 'Alavanca Azul', sym: '🔵', col: '#4aa8ff' },
    { id: 'tm2', kind: 'term', at: [2.4, 77], name: 'Terminal do Corredor', sym: '🖥️', col: '#ff3a3a' },
    { id: 'gy1', kind: 'gen', at: [-22, 88], name: 'Gerador 1', sym: '⚡', col: '#ffb02a' },
    { id: 'gy2', kind: 'gen', at: [22, 88], name: 'Gerador 2', sym: '⚡', col: '#ffb02a' },
    { id: 'gy3', kind: 'gen', at: [-22, 110], name: 'Gerador 3', sym: '⚡', col: '#ffb02a' },
    { id: 'gy4', kind: 'gen', at: [22, 110], name: 'Gerador 4', sym: '⚡', col: '#ffb02a' },
    { id: 'ry1', kind: 'altar', at: [0, 196], name: 'Reator Instável', sym: '☢️', col: '#ff3a4a' }],
  stages: [
    { k: 'kill', t: 'dg_ya', n: 24, need: 20, room: [-10, -78, 10, -62], text: 'Elimine as Sentinelas de Cromo' },
    { k: 'escort', path: [[-30, -46], [30, -46]], spd: 1.3, r: 7, hp: 250, loss: 1.3, room: [-36, -52, 36, -40], spawn: { every: 6500, t: ['dg_ye', 'dg_yb', 'dg_ya'], n: [2, 3], cap: 10 }, text: 'Escolte o Núcleo de Energia pelo trilho' },
    { k: 'levers', objs: ['ly1', 'ly2', 'ly3'], win: 22, room: [-36, -34, 36, 0], guards: { t: 'dg_yc', n: 3 }, bad: { r: 5, mult: 1.7, delay: 900, c: '#6ad0ff' }, text: 'Puxe as 3 alavancas em até 22 s' },
    { k: 'boss', t: 'dg_ym1', at: [0, 22], room: [-16, 8, 16, 34], chest: { slot: 190, tier: 1 }, text: 'Derrote a Sentinela Ômega',
      mech: { sweep: { every: 10000, arms: 4, len: 13, r: 1.7, mult: 1.5, delay: 1300, c: '#ff2a2a', name: 'Varredura Laser' }, shield: { at: [.5], t: 'dg_ya', n: 4, text: 'A Sentinela ergueu um escudo de energia! Derrote as Sentinelas de Cromo!' }, big: BIG([.75], 8, 2.5, '#ff4a6a', 'Golpe de Pistão') } },
    { k: 'lasers', room: [-4, 36, 4, 80], term: 'tm2', every: 2300, mult: 1.4, delay: 1050, c: '#ff2a2a', spawn: { every: 8500, t: ['dg_yb'], n: [2, 3], cap: 8 }, text: 'Atravesse o Corredor de Lasers e desligue o terminal' },
    { k: 'power', objs: ['gy1', 'gy2', 'gy3', 'gy4'], r: 6, secs: 20, room: [-30, 80, 30, 116], waves: { every: 7500, t: ['dg_yc', 'dg_yd', 'dg_ye'], n: [2, 4] }, text: 'Religue os 4 geradores (fique perto deles até carregar)' },
    { k: 'boss', t: 'dg_ym2', at: [0, 136], room: [-16, 124, 16, 148], chest: { slot: 191, tier: 2 }, text: 'Derrote a Tecelã de Cabos',
      mech: { overload: { at: [.65, .3], t: 'dg_ycond', n: 4, secs: 24, mult: 2.7, text: 'A Tecelã puxou energia do Núcleo! Destrua os Condutores antes da explosão!' }, adds: { at: [.8, .5], t: 'dg_ye', n: 5 }, rain: RAIN(3, 3, 9000, 3, 1.25, '#7affea', 'Teia Elétrica') } },
    { k: 'waves', room: [-18, 158, 18, 180], text: 'Resista às Linhas de Produção', gap: 5000, list: [{ t: 'dg_ya', n: 8 }, { t: 'dg_yb', n: 7 }, { t: 'dg_yd', n: 7 }, { t: 'dg_yc', n: 6 }] },
    { k: 'defend', at: [0, 196], r: 8, secs: 60, text: 'Segure o Reator Instável', waves: { every: 9000, t: ['dg_yc', 'dg_ye', 'dg_yb'], n: [4, 6] } },
    { k: 'kill', t: 'dg_yd', n: 16, need: 12, room: [20, 191, 39, 201], text: 'Derrube os Corvos Elétricos', hz: { every: 3800, n: 2, r: 3, mult: 1.25, delay: 1600, c: '#7affea', name: 'Arcos Elétricos' } },
    { k: 'boss', t: 'dg_yboss', at: [15, 224], room: [-8, 212, 38, 236], chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote a Forja-Mãe',
      mech: { sweep: { every: 11000, arms: 6, len: 15, r: 1.7, mult: 1.6, delay: 1300, c: '#ff2a2a', name: 'Varredura Laser' }, overload: { at: [.6, .25], t: 'dg_ycond', n: 5, secs: 22, mult: 3, text: 'A Forja-Mãe entrou em SOBRECARGA! Destrua os Condutores!' },
        nova: { every: 15000, r: 8, mult: 2.1, delay: 1800, c: '#ff3a1a', name: 'Fornalha Aberta' }, rain: RAIN(4, 3, 9000, 3.2, 1.3, '#ff6a1a', 'Metal Fundido'), adds: { at: [.8, .45], t: 'dg_yc', n: 4 }, enrage: .2 } }
  ]
});
for (const id of ['cripta', 'solar']) { const d = DUNGEONS.find(x => x.id === id); if (d) { d.tixMob = .003; d.tixBoss = .015; } }   // v1.91: ingressos de Solara caem menos no mapa de Solara
/* v2.4.1: ingressos de calabouço bem mais raros.
   • Dentro do calabouço: não caem mais dos monstros. Ao CONCLUIR o calabouço, cada jogador tem TIX_DG (10%) de chance = em média 1 ingresso a cada 10 calabouços.
   • No mapa: TIX_MAP_F (10%) da chance antiga = comum 0,1% (1 a cada ~1.000 monstros), chefe 0,4%; Solara 0,03% / 0,15%; Cidade das Máquinas 0,02% / 0,1%. */
const TIX_DG = .1, TIX_MAP_F = .1;
for (const d of DUNGEONS) { d.tixMob = (d.tixMob ?? .01) * TIX_MAP_F; d.tixBoss = (d.tixBoss ?? .04) * TIX_MAP_F; }
/* v2.4.1: ataque básico contra monstros de nível 130+ (Cidade das Máquinas e seus calabouços): ignora 50% da defesa e dá ×2 de dano (antes eram 170 a 600 golpes por monstro) */
const BASIC_HI = { lv: 130, mult: 2, pierce: .5 };

/* ---- NPCs: portal em Vulcânia, bases das nações (portal de volta + poções), entradas dos calabouços e quem dá as missões ---- */
NPCS.push(
  { id: 'portal_g', name: '⚙️ Portal da Cidade das Máquinas (Nv 130+)', icon: '⚙️', x: -672, z: -6, col: '#d0202a', tabs: [], greet: '', portal: { name: 'Cidade das Máquinas', lvl: 130, nat: 1, to: { x: -900, z: -64 }, toN: { 1: { x: -900, z: -64 }, 2: { x: -900, z: 64 } } } },
  { id: 'portal_h1', name: '🌋 Portal para Vulcânia', icon: '🌀', x: -893, z: -75, col: '#ff6a2a', tabs: [], greet: '', portal: { name: 'Forte de Vulcânia', lvl: 0, to: { x: -667, z: -6 } } },
  { id: 'portal_h2', name: '🌋 Portal para Vulcânia', icon: '🌀', x: -907, z: 75, col: '#ff6a2a', tabs: [], greet: '', portal: { name: 'Forte de Vulcânia', lvl: 0, to: { x: -667, z: -6 } } },
  { id: 'mc_pot1', name: 'Bolt, o Boticário de Kharzun', icon: '🧪', x: -907, z: -73, col: '#8a2a22', tabs: ['comprar', 'vender'], greet: 'Poções para quem luta pelo Império. Lá fora não existe lugar seguro — beba antes de precisar.', hat: '#3a0a08', shop: 'mc', nat: 1 },
  { id: 'mc_pot2', name: 'Rivet, a Boticária de Azurath', icon: '🧪', x: -893, z: 73, col: '#1a4a7a', tabs: ['comprar', 'vender'], greet: 'Poções para quem voa com a Confederação. Aqui todo mundo é alvo, menos os nossos.', hat: '#0a1a3a', shop: 'mc', nat: 2 },
  { id: 'dg_fabrica', name: '🏭 Fábrica de Ferrugem (Nv 132+)', icon: '🏭', x: -925, z: 0, col: '#d0642a', tabs: [], greet: '', dungeon: 'fabrica' },
  { id: 'dg_nucleo', name: '⚙️ Núcleo da Forja-Mãe (Nv 142+)', icon: '⚙️', x: -875, z: 0, col: '#d02a3a', tabs: [], greet: '', dungeon: 'nucleo' },
  { id: 'vc_kessa', name: 'Engenheira Kessa', icon: '🔧', x: -662, z: -13, col: '#5a6a7a', tabs: ['missoes'], greet: 'A oeste daqui fica a Cidade das Máquinas. Ninguém sabe quem a construiu — mas ela continua funcionando, e fabricando monstros. Só entra quem jurou lealdade a uma nação.', hat: '#2a3038', camp: true },
  { id: 'arauto_a', name: 'Arauto das Nações', icon: '⚔️', x: 8.5, z: 52, col: '#8a6a3a', tabs: ['nacao'], greet: 'Duas nações disputam o futuro deste mundo. A partir do nível 50 você pode jurar lealdade a uma delas.', hat: '#3a2a1a' },
  { id: 'arauto_s', name: 'Arauto das Nações', icon: '⚔️', x: 313.5, z: -10, col: '#8a6a3a', tabs: ['nacao'], greet: 'Duas nações disputam o futuro deste mundo. A partir do nível 50 você pode jurar lealdade a uma delas.', hat: '#3a2a1a' },
  { id: 'arauto_v', name: 'Arauto das Nações', icon: '⚔️', x: -664, z: 2, col: '#8a6a3a', tabs: ['nacao'], greet: 'Sem nação, o portal da Cidade das Máquinas não abre para você. Jure lealdade a Kharzun ou a Azurath.', hat: '#3a2a1a' });
{ const ng = NPCS.find(n => n.id === 'guarda_lava'); if (ng) ng.greet = 'Quatro lugares queimam mais que o resto: a Fornalha dos Titãs e a Caldeira do Dragão Ancestral, aqui em Vulcânia, e a Fábrica de Ferrugem e o Núcleo da Forja-Mãe, na Cidade das Máquinas. Compre o ingresso comigo e fale com o portal.'; }

/* ---- missões (dadas em Vulcânia, alvos na Cidade das Máquinas) ---- */
{ const MQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    MQ('mck1', 'vc_kessa', 'Sucata que Anda', 'As aranhas de sucata desmontam tudo o que encontram. Elimine 30 na Cidade das Máquinas.', 'mc_ara', 30, 130, E('boots', 132, 3)),
    MQ('mck2', 'vc_kessa', 'Matilha de Aço', 'Cães mecânicos caçam em bando. Elimine 30.', 'mc_cao', 30, 131, { sp: 1 }),
    MQ('mck3', 'vc_kessa', 'Linha de Montagem', 'Os autômatos carrascos ainda seguem ordens de alguém. Elimine 30.', 'mc_aut', 30, 134, E('ring', 136, 3)),
    MQ('mck4', 'vc_kessa', 'A Fábrica de Ferrugem', 'Algo na Fábrica de Ferrugem fabrica esses monstros. Derrote o Supervisor Ferro-Velho lá dentro.', 'dg_xboss', 1, 137, { sp: 1 }),
    MQ('mck5', 'vc_kessa', 'Olhos no Céu', 'Os drones vigia avisam as máquinas de tudo o que acontece. Derrube 25.', 'mc_dro', 25, 138, E('helmet', 139, 3)),
    MQ('mck6', 'vc_kessa', 'Asas de Ferro', 'Os corvos de ferro mergulham sobre quem passa. Derrube 25.', 'mc_cor', 25, 139, { sp: 1 }),
    MQ('mck7', 'vc_kessa', 'Serraria Rubra', 'Os rastejantes serradores cortam aço como manteiga. Elimine 30.', 'mc_ser', 30, 141, E('armor', 143, 3)),
    MQ('mck8', 'vc_kessa', 'A Colmeia', 'As vespas de aço protegem a colmeia com rasantes. Derrube 25.', 'mc_ves', 25, 143, { sp: 1 }),
    MQ('mck9', 'vc_kessa', 'Engrenagens Vivas', 'Os golens de engrenagens nunca param de girar. Elimine 30.', 'mc_gol', 30, 145, E('weapon', 147, 3)),
    MQ('mck10', 'vc_kessa', 'O Coração da Máquina', 'A Forja-Mãe alimenta toda a cidade. Desça ao Núcleo e derrote-a.', 'dg_yboss', 1, 147, { sp: 2 }),
    MQ('mck11', 'vc_kessa', 'Ceifadores de Cromo', 'Os ceifadores guardam a última câmara. Elimine 30.', 'mc_cei', 30, 148, E('boots', 150, 3)),
    MQ('mck12', 'vc_kessa', 'Desligar a Cidade', 'Quase lá. Elimine mais 45 ceifadores de cromo e a cidade vai parar de fabricar.', 'mc_cei', 45, 150, { sp: 2 }),
    MQ('mck13', 'vc_kessa', 'O Distrito Proibido', 'Ao sul da Cidade das Máquinas há um distrito que nem os mapas mostram. Os carrascos de lá usam blindagem dupla. Elimine 30.', 'mc_aut2', 30, 153, { sp: 1 }),
    MQ('mck14', 'vc_kessa', 'Fogo nas Veias', 'Os golens da fornalha ainda queimam o carvão de cem anos atrás. Apague 30 deles.', 'mc_gol2', 30, 159, { sp: 1 }),
    MQ('mck15', 'vc_kessa', 'A Última Letra', 'Os ceifadores ômega foram feitos para desligar os outros. Ninguém sobrou para desligá-los. Elimine 40.', 'mc_cei2', 40, 165, { sp: 2 }),
    MQ('mci1', 'vc_ignis', 'O Colosso Esmagador', 'Um colosso de aço patrulha o pátio oeste da Cidade das Máquinas. Derrube-o!', 'mc_b1', 1, 140, { ...E('armor', 141, 3), sp: 2 }),
    MQ('mci2', 'vc_ignis', 'A Matriarca de Aço', 'A mãe de todas as aranhas de sucata tece sua teia a leste. Destrua-a!', 'mc_b2', 1, 145, { ...E('helmet', 146, 3), sp: 2 }),
    MQ('mci3', 'vc_ignis', 'Wyrm Ômega', 'No reator do centro da cidade dorme um dragão de aço. Derrote o Wyrm Ômega!', 'mc_b3', 1, 150, { ...E('weapon', 151, 3), sp: 3 })); }



/* ====================== v3.0.0: MUNDO ÚNICO ======================
   Um mapa só (x -500..440, z -370..350), feito a partir da imagem de referência: biomas ligados, relevo, rios, mar ao sul.
   Grade de 2 m: bioma (1 Aurora, 2 Solara, 3 Nevasca, 4 Vulcânia, 5 Máquinas, 6 Praia, 7 mar) + bit "dá para andar" (8).
   Calabouços (x 450..1650) e Arena PK (x > 1650) continuam fora do mapa, como antes. */
const WORLD = (() => {
  const X0 = -500, X1 = 440, Z0 = -1700, Z1 = 350, CS = 2, NX = 470, NZ = 1025;   /* v3.4: grade vai até z -1090 (Terras Mortas ao sul, depois do mar) */
  const B64 = 'hK2DTgMNgzEDBIOZhKUEAoQGg04DDYMwAweDl4SlBAKEB4NMAxCDLQMJg5aEpQQChAeDSwMSgywDCoOVhKUEA4QGg0sDAgsOAwKDLAMCCwYDAoOVhKYEA4QGg0oDAgsNAwODLAMDCwUDAoOVhKcEBIQEg0oDAgsNAwKDLgMCCwUDA4OUhKgEBYQDg0kDAgsNAwKDLgMCCwMDAQsCAwKDlISpBAWEA4NIAwILDQMDgy0DAgsBAwELBAMDg5OEmJQIhAoEBoQCg0cDAgsNAwSDLAMCCwcDA4OShJaUARQKlAGECQQGhASDRAMCCw4DBIMrAwILBwMFg5CEXAQNhCwUDYQJBAiEAgQBAxCDMwMCCw4DBoMpAwMLCAMHg4yEWwQphBAUBgQBFAcEFgMmgxoDAwsKAwELAQMEgwIDAoMpAwMLAgMBCwcDEINGAwuDCQMagw2EWgQDDAsEKhQGBB4MAwsMAxqDGQMCCw0DA4MuAwILDwMggzEDMIMMhFoEAgwnBA8UBAQDDBUEBAwICyMDA4MXAwMLBgMBCwUDA4MvAwILCAMBCxEDFoMwAwILCQMLCxgDAoMMhFkEAwwFBAEMLxQEDBAEAQwIBAQMCQsjAwKDFwMCCw0DAoMwAwILDgMBCx8DAoMwAwILLAMCgwyEWQQCDAsEAQwNFAoMAhQIDAcUBQwMBAEMDAQFDAoLDQMBCwYDAQsFAwELBwMDgxUDAwsNAwKDMAMCCxMDAQsBAwELAQMBCwIDAQsQAwELAgMCgzADAgsTAwELGAMCgwyEWAQDDA0EAQwKFBkMARQHDAEEAQwXBAQMDAsiAwODEwMDCw4DAoMFAwODJwMDCw4DAQsQAwELDgMDgy8DAgsfAwELDAMCgwyEVwQDDAMEAQwEBAEMDhQhDBsEBAwMCwQDAQsKAwELEwMDgxEDAwsNAwELAQMDgwMDBYMmAwILGgMBCwgDAQsDAwELBQMBCwIDAoMvAwILDwMBCwQDAQsXAwKDDIRTlAEUAgQDDA0EAQwJFAYMBhQGDAQUCwwcBAQMDQsFAwELBAMBCwEDAQsWAwSDDQMECxEDA4MBAwMLAQMCgyUDAwsDAwELCgMBCw0DAQsCAwELBQMBCwoDAoMuAwMLIwMBCwgDAoMMhFCUARQRDAwUBgwVFAcMHQQEDA0LFQMBCwUDAQsIAwaDCAMFCwIDAQsMAwELAgMHCwEDA4MkAwILGAMBCxgDA4MtAwILGwMBCxEDAoMMhE8UFgwIFAYMOQQFDA0LIAMBCwUDDwsPAwELBgMDCwQDAoMjAwMLBQMBCwUDAQsIAwELHQMCgywDAwsHAwELBAMBCwEDAQsCAwELBgMBCxQDAoMMhE0UGwwCFAcMFAQBDCYEBQwOCxIDAQsEAwELEAMKCwEDAwsQAwELCgMDgyIDAgsOAwELAgMBCxIDAQsOAwODKwMCCy4DAoMMhDqUAxQBlAGEBQQFhAMUBgQDDAMUAwwFFBAMEAQBDCwEBwwLCxsDAQsWAwULAwMBCw0DAQsJAwODIAMDCwIDAQsTAwELFgMBCwYDAoMqAwMLFwMBCxYDAoMMhC2UDRQIBAkUBQQDDBAUDAwDBAEMBQQBDAEEAQwSBAEMIAQIDAMEAQwCCQMLEAMBCyADA4MBAwMLFAMBCwMDAQsCAwODHgMDCwcDAQsCAwELHAMBCw0DA4MpAwILBwMFCxADAQsLAwELBgMCgwyEK5QDFBYEAQwDBAEUBgQBDBYUBgxDBAkMAwkFCxkDAQsWAwKDAwMCCxwDA4McAwMLIwMBCw8DAQsDAwKDKAMDCwUDCQsHAwELGQMCgwyEKpQCFA2UBBQRDCoEAQwQBAEMJgQJDAIJBgsKAwELJAMDgwEDAwsGAwELEQMBCwQDA4MaAwMLCAMBCwQDAQsCAwELGgMBCwwDA4MmAwMLBQMEgwMDBAsgAwKDDIQplAIUAZQNhAcUDQwCBAEMEwQBDEgEAQwGBAYMAgkBAQEJBAstAwELAgMFCx8DBIMXAwMLAgMBCwEDAQsGAwELLgMDgyUDAgsFAwODBwMDCwEDAQsKAwELEgMCgwyEKJQCFAGUAoQUBAEUCQwIBAEMEgQBDCMEAQwIBAEMIQQFDAEJBwsXAwMLFgMDCxcDAQsCAwELBgMEgxQDBAsIAwELIAMBCwIDAQsCAwELDAMDgyMDAwsFAwKDCQMCCwMDAQsFAwELDQMKgwyEJ5QCFAGUAoQWBAMMARQDDCAEAQwDBAEMHwQBDBcEAQwHBAEMAgQBDAUEBAwBCQcLFgMFCxADAQsCAwELCAMBCwcDAQsWAwSDEAMFCxMDAQslAwELBAMDgyADBAsGAwKDCQMCCxUDDIMMhCaUAhQBlAKEFwQDDAkEAQwVBAMMDwQBDBIEAQwhBAEMCgQEDAEJBQEBCQELFQMDgwEDAwsVAwELAwMBCyEDBYMMAwULLAMBCxQDA4MeAwQLBwMDgwcDAwsFAwELAQMBCwMDAQsHAw6DDIQmlASEGAQCDAIEAQwCBAEMAgQBDBQECAwCBAEMBQQBDA8EAQw0BAQMAQkBAQEJAQEBCQQLFAMCgwMDAgsSAwELIQMBCwgDEgsjAwELFAMBCwsDA4MbAwQLCgMCgwcDAgsSAwgLBgMCgwyEJZQCFAGUAYQZBAIMHAQFhAEEBAw6BAEMEAQFDAEJBwEBCxMDA4MDAwMLKAMBCwIDAQsLAwELBgMOCxgDAQsUAwELAwMBCwEDAQsKAwELBQMBCwIDBIMXAwULCwMDgwYDAgsGAwELAgMBCwIDAQsDAwgLCAMDgwuEJJQCFAGUAoQZBAIMBgQBDBUEAoQGBAMMBwQBDDYEAQwFBAEMBQQEDAMJBwsTAwKDBQMCCxcDAQsDAwELAwMBCy8DAQsJAwELOgMFgxMDBQsOAw8LCQMICwUDAQsBAwELAwMCgwuEG5QBhAaUAxQBlAKEGgQCDAIEAQwZBAKEBwQCDBgEAQwxBAQMAwkICxIDAoMFAwILIwMBCwIDAQsGAwELBAMBCwsDAQsBAwELEAMBCwQDAQsWAwELEgMBCwIDAQsCAwELAQMBCw0DBoMOAwULEAMeCwMDAQsJAwKDC4QXlAwUApQChBoEAwwJBAEMAgQBDA4EA4QHBAMMOAQBDBAEBAwDCQQBAQkBAQEJAQMBCxEDAoMFAwILIAMBCwkDAQsPAwELCAMBCxYDAQsZAwELCQMBCwwDAQsCAwELCQMHgwgDBgsHAwELAwMjCw8DAoMLhBaUDBQBlAOEGwQCDB0EAoQHBAMMKgQBDBAEAQwBBAEMAQQBDAEEAQwGBAQMAgQBCQEBAQkHCxIDA4MEAwILHAMBCwEDAQsSAwELFgMBCwoDAQsBAwELAgMBCysDAQsMAwELAQMBCwcDEAsHAwELAwMOCwcDDgsRAwKDC4QXlA2EHAQDDA8EAQwNBAOEBgQCDAIEAQwDBAEMLwQBDBIEBAwDCQoLEgMCgwMDAwsUAwELCwMBCwMDAQsHAwELAQMBCxIDAQsKAwELFwMBCwYDAQscAwELAwMBCwgDAQsCAwELBQMKCwwDDQsQAwQLEAMBCwEDAQsCAwKDC4RABAIMCQQBDAIEAQwSBASEAgQEDCoEAQwOBAEMBQQBDAkEBAwDCQUBAQkECwcDAQsKAwODAQMDCwsDAQsMAwELCgMBCwcDAQsYAwELMgMBCwwDAQslAwELCQMICyADAQsOAwKDC4RABAIMBwQBDAwEAQwLBAgMHAQBDAUEAQwZBAEMCQQBDAQEBAwCCQsLEgMFCxwDAQsBAwELEQMBCwIDAQsCAwELIgMBCwcDAQstAwELHgMBCwQDBwsZAwELGAMCgwuEPwQDDCIEBAwiBAEMDQQBDAMEAQwBBAEMBAQBDAgEAQwIBAYJAwEBCQgLAQMBCwoDAQsFAwMLDQMBCxMDAQsBAwELAgMBCwEDAQsoAwELFQMBCyYDAQsIAwELCAMJCwkDBwsYAwELBAMBCwkDAQsEAwELBwMCgwuEPgQDDAMEAQwLBAEMZAQGAQIJCgszAwELCwMBCwEDAQsnAwELJQMBCw0DAQsLAwELCAMaCycDAQsJAweDC4Q+BAIMCAQBDA8EAQwsBAEMFwQBDAQEAQwKBAEMCQQDAQcJBwMECwcDAQsgAwELCwMBCwIDAQsHAwELBQMBCwYDAQsGAwELBgMBCwsDAQsDAwELKAMBCxcDGwstAwuDDIQ9BAMMDQQBDAEEAQwQBAEMBgQBDCMEAQwJBAEMAwQBDBwEBAEJCQQBAgMECwsDAQsBAwELBAMBCxADAQsLAwELJQMBC0ADAQsDAwELCwMBCwMDBwsEAw4LLQMIgxGEPAQDDBUEAQwVBAEMSwQChAKBAQEKCQIBAoEBgwEDAwsOAwELGwMBCw0DAQsEAwELAgMBCwYDAQsGAwELWAMHCwsDBgsnAwELBgMFgxaEPAQCDCYEAQwJBAEMMgQBDAMEAQwQBAKEAoECAQkJAgECgQKDAQMDCwYDAQsmAwELEwMBCwIDAQsoAwELAwMBCzMDCQsTAwELCAMBCyADBIMYhDsEAwwcBAEMCwQBDAMEAQwcBAEMBgQBDAQEAQwIBAEMGQQChAKBAgECCQIBBgkBAQOBAoMBAwMLCgMBCx0DAQsIAwELAQMBCwEDAQsIAwELBgMBCwMDAQsaAwELPwMCgwUDAwsIAwELAQMBCwUDAQspAwSDGoQ6BAMMCAQHDBAEAQwSBAEMRgQChAKBAgECCQQBBAkCAQOBAoMBAwQLDAMBCxwDAQsCAwELEwMBCxoDAQsNAwELCQMBCy0DA4MGAwILBAMBCw8DAQsWAwELBAMBCwgDBIMbhDkEAwwIBAkMHwQBDDEEAQwXBAKEAoECAQMJAwEFCQIBA4ECgwEDBAsFAwELLgMBCwcDAQsEAwELXgMCgwcDAwsNAwELDAMBCxcDAQsEAwODHYQ4BAMMCAQDhAUEAwwFBAEMRQQBDBwEAoQDgQIBAgkEAQQJAwEDgQKDAgMECwoDAQsMAwELCQMBCwgDAQsDAwELAQMBCygDAQsCAwELEAMBCy8DA4MIAwILDwMBCwEDAQskAwODHoQ4BAIMCQQChAcEAwxnBAOEAoECAQIJBAEECQQBA4EDgwEDAwsCAwELCQMBCycDAQsJAwELGAMBCykDAQsNAwELDQMCgwkDAgscAwELFQMBCwMDAoMfhDYEBAwIBAOECAQCDFMEAQwPBAEMBAQChAKBAgECCQQBBAkFAQOBA4MBAwMLBAMBCycDAQsDAwELLAMBCwEDAQs8AwKDCQMCCw8DAQsEAwELDAMBCxMDA4MfhDUEBAwJBAKECQQCDBKEAgQNhAIEDYQCDAmEAgwBBAEMDwQBDBkEAoQCgQIBAgkEAQQJBgEDgQKDAgMDCy0DAQsEAwELDgMBCxcDAQsuAwELAgMBCw8DAoMJAwILDQMBCyYDA4MghDQEAwwLBAKECQQCDDuEAgwaBAEMEAQChAKBAgECCQQBBQkDAQEJAgEDgQKDAgMECwYDAQsDAwELOAMBCxYDAQswAwELDQMDgwcDAwsHAwELLAMCgyGEDQQEhCEEBAwMBAKECQQCDCGEBgwSBAEMAYQCDAQEAQwmBAKEAoECAQIJAQEBCQMBBAkHAQKBA4MCAwQLCwMBCyEDAQsDAwELBwMBCyUDAQs5AwODBgMCCwYDAQsKAwELAwMBCw0DAQsQAwODIYQMBAeEHQQFDA0EAoQJBAIMF4QFDAWEBgxBBAKEAoECAQIJAwEBCQEBBAkHAQOBA4MDAwMLBgMBCxsDAQsGAwELGQMBCxIDAQsxAwELEAMDgwUDAgsIAwELBQMBCwsDAQsZAwKDIoQMBAIMAgQFhBkEBQwPBAKECQQCDAIEAQwFBAEMBYQBDAiEBQwFhAYMDoQBDDIEAoQCgQIBAwkEAQUJBwECgQWDAgMDCyoDAQsKAwELBAMBCx0DAQsFAwELDAMBCy0DA4MDAwMLBgMBCxADAQsbAwODIoQMBAIMBAQGhBMEBgwRBAOEBwQDDA6EAQwIhAUMBYQGDA6EAQwyBAKEA4ECAQIJBQENgQaDAgMDCwIDAQsaAwELDwMBCx0DAQsIAwELLAMBCxcDAoMBAwQLFgMBCw8DAQsNAwKDI4QMBAIMBgQIhAkECgwRBAEMAgQChAcEAgwDBAEMCwQBDAiEBQwBhAMMAYQHBAEMDAQBDDIEA4QCgQIBAgkFAQ6BBoMCAwILDgMBCxYDAQsNAwELBgMBCxcDAQsHAwELGwMBCyIDBgsIAwELCwMBCwYDAQsJAwELDwMCgyOEDAQCDAkEFQwXBASEBAQDDA8EAQwIhAUMAYQDDAWEBAwMBAEMBQQBDAMEAQwpBAKEAoECAQMJBgEOgQSDAgMDCxEDAQsWAwELFQMBCwIDAQsMAwELIgMBCxQDAQsSAwMLCAMBCwYDAQsBAwELHgMBCwUDA4MjhAwEAgwHBAEMBQQLDBoEAQwDBAkMEAQBDAgEAYQEDAGEAwwFhAQMDAQBDDMEAoQDgQIBAgkHAQ2BBYMCAwILHQMBCxADAQsCAwELHwMBCwUDAQsBAwELCgMBCxgDAQsLAwELFAMBCzEDAQsBAwKDJIQMBAIMCQQBDC4EBgwKBAEMBgQBDCYEAQwzBAOEAoECAQIJEAEFgQSDAgMDCwEDAQsdAwELBwMBCwEDAQsSAwELDQMBCx0DAQsaAwELJAMBCwoDAQsLAwELAQMBCwEDAQsJAwELAwMCgySEDAQCDE8EAQwRhAIMEwQBDDQEAoQCgQIBAgkBAQEJAQEBCQUBAQkDAQEJAwEGgQKDAwMCCyEDAQsBAwELCgMBCwEDAQsEAwELDgMBCzsDAQseAwELCwMBCwEDAQsCAwELGgMBCwUDAoMkhAwEAgw4BAEMEgQBDAMEAQwRhAIMEwQBDBgEAQwOBAEMDAQChAKBAgECCRABCIECgwIDAgseAwELHgMBCw4DAQsIAwELDQMBCwcDAQsRAwELCAMBCy4DAQsFAwELAgMBCwgDAQsGAwELAgMCgySEDAQCDCYEAQwoBAEMEYQCDAyEAgwFBAEMIgQBDBEEAoQCgQIBAgkLAQEJBAEECQIBAoECgwIDAwshAwELAgMBCwgDAQsIAwELAQMBCwsDAQsEAwELFAMBCwUDAQsSAwELEAMBCwYDAQsOAwELDQMBCwkDAQsBAwELCAMBCw4DAoMkhAwEAgwFBAEMSQQBDB+EAgwFBAEMEQQBDA4EAQwTBAKEAoEBAQMJEAEECQIBAoEDgwIDAgsnAwELEwMBCxcDAQsrAwELEgMBCxQDAQsCAwELAwMBCwEDAQsDAwELCgMBCwUDAQsCAwELBwMCgySEDAQCDCaEAgwaBAEMCAQBDAMEAQwfhAIMBQQBDDEEAQwCBAKEAYECAQIJCgEBCQIBAQkEAQQJAQEDgQKDAgMDCykDAQsFAwELAQMBCzQDAQsBAwELDwMBCwMDAQs9AwELFAMCgySEDAQCDAcEAQwaBAEMA4QCDBUEAQwHBAEMCQQBDCYEAQwgBAEMBgQBDAYEAQwEBAOEAYECAQIJEgEECQIBAoEDgwIDAgscAwELFgMBCwIDAQsRAwELAQMBCxADAQsRAwELEwMBCwYDAQsKAwELOwMCgySEDAQCDAsEAQwahAIMJwQBDAKEAwwhBAEMGQQBDAEEAQwXBAKEAYECAQMJBwEBCQcBAQkCAQQJAgEDgQKDAgMCCxoDAQsGAwELCQMBCw8DAQsCAwELAQMBCwQDAQsdAwELFAMBCwUDAQsOAwELQQMCgySEDAQCDE8EAQwChAMMIQQBDA8EAQwCBAEMBAQBDAgEAQwLBAEMAQQBDAMEA4QBgQIBAgkMAQEJBgEECQMBAoECgwIDAwsUAwELGAMBCwUDAQsVAwELDgMBCwwDAQsOAwELCwMBCwYDAQtGAwKDJIQLBAMMOwQBDBMEAQwChAcMHQQBDBoEAQwXBAKEAYECAQMJDgEBCQEBAQkDAQQJAgEDgQKDAgMCCwkDAQsIAwELDAMBCwQDAQsGAwELQAMBCwoDAQsDAwELIoMCAw2DAgMNgwILCYMCCwUDA4MjhAsEAgwRBAEMEAQBDCYEAQwGhAEMBYQEDB2EAQwRBAEMDAQBDAsEAQwGBAOEAYEBAQMJAgEBCRIBBAkDAQKBAoMCAwILAgMBCxEDAQsDAwELDwMBCwgDAQsKAwELAQMBCwwDAQsLAwELBgMBCwMDAQsEAwELGgMBC0SDAgsGAwKDI4QLBAIMUIQBDCaEAQwWBAEMBAQBDAUEAQwOBAOEAYECAQIJCAEBCQQBAQkHAQUJAwECgQKDAgMCCxIDBQsFAwELAwMBCwEDAQsRAwELBQMBCzEDAQsGAwELBwMBCwoDAQsDAwELAQMBCwEDAQsGAwELC4MECxCDAwMBCw6DAgsGAwKDI4QLBAIMAwQBDEwEAQwmBAEMKgQBDAQEA4QBgQIBAwkGAQEJBAEBCQgBBgkDAQKBAoMCAwILDwMBCwEDBwsBAwELDgMBCwEDAQsRAwELFwMBCw0DAQsUAwELAQMBCyeDBAsIgwILBoMECxYDA4MihAsEAgwMBAEMHQQBDAIEAQwiBAEMJgQBDC4EA4QBgQIBAwkDAQEJDwEHCQQBAoECgwIDAwsQAwKDAwMCCwYDAQsCAwELHwMBCwEDAQsiAwELAgMBCwIDAQsFAwELCQMBCwUDAQsCAwELAwMBCwQDAQsLgwELBoMECwGDAQsGgwILBoMECwiDAQsOAwKDIoQLBAIMFgQBDDkEAQwBhAIMIwQBDBYEAQwKBAEMCwQDhAGBAgEDCREBCQkFAQOBAoMCAwILCgMBCwUDBwsQAwELBwMBCyYDAQsIAwELDwMBCwQDAQsIAwELCAMBCxKDAQsLgwELA4MFCwaDBAsIgwELDgMCgyKECwQCDAYEAQwBBAEMEwQBDBsEAQwPBAEMBwQBDAGEAgwjBAEMHwQBDAwEA4QBgQIBAwkFAQEJCwEICQgBAoECgwIDAwsQAwULGwMBCzUDAQsCAwELAQMBCwkDAQsEAwELBQMBCwEDAQsNAwELBwMBCwuDAQsDgwQLEwMBCw4DA4MhhAsEAgwEBAEMBwQBDAEEAQwmBAEMGgQBDAGEAgwjBAEMKwQDhAGBAwECCQsBAQkCAQEJAgEICQIBAQkGAQKBA4MCAwILBwMBCwoDAQsSAwELKgMBCwwDAQsGAwELDAMBCwoDAQsOAwELDAMBCw+DBAsTAwELDwMDgyCECwQCDAgEAQwXBAEMDgQBDCAEAQwDhAIEAQwgBAEMDQQBDAwEAQwPBAOEAYEDAQMJEAEGCQoBAQkBAQOBAoMCAwILAQMBCwwDAQsQAwELAgMBC0cDAQsEAwELBQMBCwMDAQsUAwELCQMBCw2DBgsTAwELBwMBCwgDAoMghAsEAgwpBAEMAwQBDAUEAQwWBAEMBQQBDAOEAwwgBAEMKQQDhAGBAwEDCQwBAQkBAQEJAQEFCQkBAQkFAQWDAQMCCwkDAQsKAwELGQMDCwcDAQsWAwELDwMBCwEDAQsCAwELAQMBCwEDAQsDAwELFQMBCxADAQsEAwELDYMCCxcDAQsEAwELBwMBCwEDAQsBAwODH4QLBAIMFwQBDDgEAQwDhAMMDgQBDBEEAQwKBAEMAgQBDAMEAQwBBAEMFQQChAKBAgEDCREBBAkDAQEJAgEBCQoBBQMCCxgDAQsQAw4LFAMBCwoDAQsCAwELAwMBCxEDAQsIAwELBQMBCwUDAQsMAwELBgMBCw2DAgsEgwELAYMCCwiDBAsDAwELEQMDgx6ECwQCDAMEAQwHBAEMAQQBDBcEAQwNBAEMHAQBDCYEAQwgBAEMBwQDhAGBAwECCQ8BAQkCAQQJAQEBCQgBAQkJAQIDAQsmAwqDAQMJCxUDAQsMAwELDQMBCxIDAQsFAwELFQMBCxWDAgsIgwQLAwMBCw4DAQsDAwODHYQLBAIMAQQBDAMEAQw+hAIMCgQBDCOEAgwBBAEMCwQBDBsEA4QBgQMBAwkCAQEJBAEBCQoBBAkDAQEJAgEBCQcBAQkJCwQDAQsCAwELAQMBCwkDF4EHgwUDBQsRAwELFQMBCw8DAQsfAwELBQMBCxWDAgsIgwQLAwMBCxMDA4MchAsEAgwKBAEMJgQBDAYEBAwIhAIMCgQBDCOEAgwBBAEMDQQBDAsEAQwMBAOEAYEDAQMJEQEBCQEBBAkBAQEJCQEBCQoBAQkCAwELCQMbgRCDAgMECxYDAQsDAwELAQMBCxMDAQsNAwELHQMBCx+DBAsDAwELFAMEgxqECwQCDAYEAQwfBAEMBAQBDAEEAQwHBAkMBoQCDAoEAQwJhAUMGAQBDAgEAQwJBAEMEwQChAKBAgEDCRQBBAkbCwUDDIMFgRUBBoEEgwIDBAsLAwELKgMBCyMDAQsmAwELEgMBCwIDBIMZhAsEAgwLBAEMAQQBDCMEAQwCBAWEAgQEDBEEAQwJhAUMGAQBDBkEAQwLBAOEAYEDAQIJAwEBCREBBAkLAQEJBQEBCQYBAQkDCwMDBYMGgRQBEYECgwEDAwsPAwELBQMBCygDAQsNAwELCQMBCwQDAQsmAwELFwMEgxeECwQCDCcEAQwMBAKEBwQDDAsEAQwEhAEMCYQFDBiEAQwGBAEMCAQBDBQEA4QBgQMBAwkWAQQJBwEBCQUBAQkQAQEDAYMCgQ4BFgkEAQgDAQsOAwELAwMBCwEDAQsDAwELAQMBCwwDAQsTAwELBwMBCwUDAQsSAwELJgMBCxgDBoMUhAsEAgwJBAEMCAQBDCAEA4QIBAIMEIQBDAmEBQwOhAEMCYQBDBEEAQwSBAKEAoEDAQIJCQEBCQwBBQkBAQEJAgEBCRkBA4EIARUJDwEFCQELXAMBCwODAgshAwELGgMIgxCECwQCDAQEAQwuBAKECQQCDAkEAQwQhAUMDoQBDBUEAQwBBAEMFQQDhAGBAwEDCRUBBQkHAQEJAQEBCQYBAQkDAQEJAQEBCQYBAQkCARIJHgECCQQLAwMCCwkDAQsIAwELCgMBCwEDAQssAwELCAMBCwODAgshAwELHQMIgw2ECwQCDDMEA4QIBAIMBAQBDAcEAQwNBAGEBAwehAIMHAQChAKBAwECCRIBCAkNAQEJBQEBCQcBAQkGAQoJGAEBCRMLAQMFCwkDAQsIAwELDgMBCxIDAQsIAwELCAMBCwYDAQsFgwELA4MCCyGDAQsQAwELEAMFgwyECwQCDDQEAoQHBAMMPYQCDBsEA4QCgQIBAwkMAQ4JCwEBCRcBAgkLAQEJCgEBCRwBAQMHCwUDAQsEAwELBwMBCxEDAQsUAwELF4MBCx+DAQsGgwELJAMCgwyECwQCDB4EAQwHBAEMDQQEhAMEBAwVhAIEDYQCBA2EAgwPBAEMBAQBDA8EAQwBBAKEAoEDAQIJDAEOCQMBAQkBAQEJJAEBCRMBAQkLAQEJDQEDgQGDAgMFCwwDAQsiAwELBQMBCxkDAQsmAwELJAMCgwyECwQCDAkEAQwrBAkMXAQChAKBAwECCQsBDQkLAQEJAwEBCQEBAQkTAQEJEgEBCSABBIEDgwIDBgsYAwMLHQMBCwQDAQsEAwELCQMBCwGDAgsBgwILIAMBCyQDAoMMhAsEAgwEBAEMGQQBDA0EAQwKBAUMQQQBDBwEAoQCgQIBAwkKAQkJBgEBCQEBAQkBAQEJBwEBCQ4BAQkBAQEJAQEBCQYBAQkGAQEJKwEEgQSDAgMGCwQDAQsRAwMLCwMBCwwDAQsYAwELAYMCCwGDAgsgAwELIAMBCwMDAoMMhAsEAgyaBAKEAoECAQIJCgEFCSABAQkCAQEJCAEBCSMBAQkVAQSBA4MEAwULEwMECw0DAQsHAwELGwMBCwSDAgsgAwELDQMBCxYDAoMMhAsEAgwDBAwMTAQBDC8EBwwHBAOEAYEDAQIJCgEECQcBAQkBAQEJBQEBCQEBAQkDAQEJBQEBCSkBAQkCAQEJBQEBCRkBBIEGgwIDBAsTAwMLEAMBCwcDAQsHAwELEAMBCyYDAQskAwKDDIQLBBQMBAQBDFMEAQwFBAEMGQQJDAYEAoQCgQIBAwkKAQQJEwEBCQMBAQkBAQEJFwEBCRgBAQkfAQSBBoMCAwMLEAMBCwMDAQsTAwELAgMBCwQDAQsVAwELJgMBCxMDAQsQAwKDDIQMBAWECgQGDBIEAQw0BAEMBAQBDCgEA4QFBAMMBQQChAKBAgECCQsBBAkEAQEJAQEBCQMBAQkRAQEJAgEBCQ4BAQkZAQEJIgEGgQWDAQMDCw8DAwszAwELJgMBCxEDBQsOAwKDDIQeBAUMAgQBDAIEAQxtBAKEBwQCDAUEAoQCgQIBAgkFAQEJBAEECQ4BAQkMAQEJBwEBCSgBAQkCAQEJAQEBCQEBAQkaAQeBAwMDCw4DBQsCAwELCQMBCwQDAQsgAwELJgMBCxADBwsKAwELAgMCgwyEIAQEDDwEAQw1BAKEBwQCDAUEAoQBgQIBAwkKAQQJBwEBCQgBAQkCAQEJBQEBCQUBAQkBAQEJAwEBCQUBAQkDAQEJFwEBCQIBAQkmAQWBAQECAwELDgMFCzMDAQsmAwELAwMBCwwDAoMDAwILDQMCgwyEIgQDDAIEAQxRBAEMBgQBDBUEAoQHBAIMBAQDhAGBAgECCQsBBAkWAQEJOwEBCSEBBQkBCw0DBgszAwELJgMBCw8DA4MDAwMLDAMCgwyEIwQDDAkEAQwyBAEMDgQFDCAEA4QFBAMMBAQChAGBAgEDCQsBBAkGAQEJAQEBCQcBAQkCAQEJDgEBCQsBAQkWAQEJKgEBCQQBAwkECwMDDQsEAwELLwMBCyYDAQsHAwELBwMCgwUDAgsMAwKDDIQkBAMMSQQHDCAECQwEBAOBAgEDCQwBBAkLAQEJEAEBCQcBAQkLAQEJEAEBCToBAQMOCwkDAQsrAwELJgMBCw8DA4MDAwMLDAMCgwyEJQQDDAcEAQwCBAEMBgQBDBcEAQweBAKEAwQCDCEEBwwEBAOEAYEBAQMJBQEBCQcBBAkNAQEJCgEBCRABAQkVAQEJOwECAw0LCAMBCwMDAQspAwELJgMBCwcDAQsBAwELBgMCgwMDAgsNAwKDDIQmBAMMAwQBDDwEAQwFBAOEAwQDDCsEAoQBgQIBAgkNAQQJXQEBCR0BBAMKCxADAQsWgwILD4MBCw2DAgsJgwQLCoMBCxADBwsCAwELCgMDgwuEJwQDDAUEAQwBBAEMAwQBDAUEAQwzBAKEBQQCDCoEA4ECAQMJDAEFCQEBAQkJAQEJAwEBCQEBAQkEAQEJYwEFAwGDAwMCCyuDAgsPgwELDYMCCwmDBAsKgwELEQMFCw8DAoMLhCgEAwwjBAEMFAQBDAsEAoQFBAIMCgQBDB0EBIECAQMJAgEBCQcBCAkUAQEJDwEBCQkBAQkOAQEJPAEEgQKDAwMFCwUDAQsDAwELAQMBCwMDBws8gwQLDgMBCw8DAQsRAwKDC4QpBAIMBQQBDD4EAoQFBAIMAgQBDAEEAQwiBASBAgEDCQkBCQkCAQEJKgEFCQQBAQklAQEJHQEFgQODAwMGCwUDAQsGAwkLDwMBC18DAoMLhCkEAwxDBAKEBQQCDBMEAQwSBAOEAYECAQMJCgEHCQ0BAQkKAQEJEQEBCQMBBwkBAQEJBwEBCQsBBwkRAQEJGQEEgQeDAwMFCwoDAoMFAwILbwMCgwuEKgQCDA0EAQw1BAKEBQQCDCQEBIQBgQMBAgkCAQEJCAEFCR4BAQkJAQEJBwECgQMBAgkUAQgJAQEBCQcBAQkCAQEJAgEBCRsBBIEJgwMDBQsFAwELAQMDgwUDAgsmgwIDDYMCAw2DAgsnAwELAQMCgwuEKgQDDAQEAQwFBAEMNwQDhAMEAwwEBAEMAgQBDBEEAwwIBAOEAYEDAQMJBgEBCQEBAQkWAQEJAQEBCQUBAQkBAQEJFAEBCQEBAoEDAQIJEwEDgQQBAgkHAQEJCgEBCRcBBYEMgwIDBAsHAwKDBQMCC2IDAQsMAwKDC4QrBAIMDwQBDAIEAQwKBAEMDwQBDBIEAQwCBAOEAQQDDAsEAQwNBAYMBgQCgQQBAwkOAQEJHwEBCRIBAoEDAQIJAgEBCQMBAQkLAQOBBQEDCQQBAQkkAQSBD4MCAwQLBQMJCwEDAQsCAwELWQMBCxADAoMLhCsEAgwHBAEMDAQBDAUEAQwOBAEMAQQBDBgEBgwZBAcMBQQBAQGBAgEECQIBAQkHAQEJDgEBCQMBAQkFAQEJBQEBCQEBAQkPAQEJAgEBCQMBAoEDAQIJCAEBCQkBAoEHAQIJAgEBCRYBAQkOAQWBCAEFgQODAgMECwUDBwsRAwELTwMJCwYDAoMLhCsEAwwLBAEMOAQDDAwEAQwFBAEMAgQBDAMEAQwBBAcMBQECgQEBBAkFAQEJAQEBCQUBAQkBAQEJEAEBCQYBAQkbAQKBAwECCQUBAQkMAQOBBQEDCQQBAQkFAQEJAQEBCRoBBoEHAQeBBIMCAwMLaQMPCwMDAoMLhCwEAgwFBAEMBwQBDAYEAQwFBAEMNgQBDAMEAQwOBAQMBQkBAQUJCwEBCQEBAQkFgQIJGAEBCQEBAQkBAQEJEwEHCRMBAoEFAQIJAwEBCSMBCIEFAQMJAwEEgQODAgMECwkDAQssAwELF4MCCxYDBYMHAwYLAQMCgwuELAQCDAEEAQwOBAEMAQQBDEuEAgwGBAEMAwQBDAEJAgEECRSBAgkDAQEJBwEBCQoBAQkaAQUJEAEBCQMBAoEFAQIJCAEBCQEBAQkBAQEJDwEBCQoBBQkBAQOBAwEDCQUBBIEDgwIDBAsLAwELKwMBCxWDAgsUAwSDDQMGgwuELAQCDAgEAQwQBAEMPgQBDAEEAQwDhAIMCQQBAQEJBAECCQcBAQkBAQEJAwEBCQeBAgkbAQEJFwEBCQMBAQkSAQOBAwEDCQIBAQkkAQQJAwEHCQgBA4EEgwIDAws7AwELEIMCCxMDBIMQAwODDIQsBAIMJwQBDDaEAgwIBAEBAgkXAQEJJAEBCQkBAQkaAQEJAgEBCQMBBwkGAQEJAQEBCQEBAQkEAQEJCQEBCQ4BBAkEAQUJCgEEgQODAgMCCzYDAQsHAwELIQMDgyGELAQCDGcEAQEDCRkBAQkBAQEJAgEBCQ0BAQkFAQEJBgEBCRQBAQkGAQEJEwEFCRYBAQkFAQEJCwEFCRQBBIEDgwEDAwsJAwELBQMBCyEDAQssAwODCgMCgxaELAQCDBIEAQwBBAEMAQQBDD4EAQwEBAEMDAEECSIBAQkbAQEJAQEBCS4BAQkJAQEJBAEBCRYBBQkCAQEJFAEDgQODAQMDCy0DAQssAwELAQMDgwsDAoMWhCwEAgwFBAEMFQQBDA8EAQwTBAEMFwQBDA0JAgEECRsBAQkBAQEJCAEBCQ4BAQlbAQkJCAEBCQ8BA4EDgwEDAwsFAwELBQMBCwEDAQtNAwKDCwMDgxaELAQCDAIEAQw6BAEMBgQBDB8JAwEFCTkBAQkBAQEJCgEBCTcBAQkGAQEJCAEKCQUBAQkUAQOBA4MBAwMLDgMBCxQDAQsiAwELEgMDgwsDAoMXhCwEAgxiCQUBBQkkAQEJCwEBCQMBAQkrAQEJBAEBCQgBAQkUAQEJCQEKCRwBA4EDgwEDAwsDAwELBwMBC0wDAoMMAwKDF4QsBAIMAwQBDD8EAQwSBAEMCgkHAQsJLwEFCQIBAQkFAQEJGgEBCRgBAQkFAQEJEAEHCQkBAQkVAQOBA4MBAwMLBwMBCwUDAQsUAwELAQMBCzEDA4MLAwKDGIQrBAMMCAQBDFYJCQENCRcBAQkTAQgJJAEBCQYBAQkaAQEJCAEBCQMBAgkkAQOBAoMCAwILAwMBCwEDAQsaAwELCAMBCxoDAQsRAwKDDAMCgxiEKwQCDBIEAQxIBAQBAQkKAQ4JAgEBCQYBAQkfAQOBAwEDCQIBAQkOAQEJJgEBCQMBAQkRAQIJBQEBCQsBAQkMAQEJBwEBCQIBAoEDgwEDAwsQAwELRAMCgwwDAoMYhCsEAgwtBAEMLAQEAQMJCgEOCQUBAQkhAQOBBQEDCQYBAQkOAQEJEwEBCQcBAQkSAQEJCAEDCSgBA4ECgwIDAgshAwELAQMBCzADA4MLAwKDGYQqBAMMJwQBDB4EAQwOBAEMAwQDhAGBAgECCQ0BCwkIAQEJAQEBCRwBAoEHAQIJJgEBCRQBAQkQAQQJIQEBCQMBAQkDAQKBA4MBAwMLHgMBCwcDAQsBAwELCYMCCw4DBQsMAwKDDAMCgxmEKgQCDAYEAQwNBAEMAQQBDCIEAQwBBAEMHQQDhAGBAwECCRMBCQkSAQEJEAEDgQUBAwkCAQEJAgEBCTIBAQkMAQEJBwEECRsBAQkMAQOBAoMCAwILBAMBCx4DAQsIAwELBYMCCwUDAQsGAwkLCgMCgwwDAYMahCSUARQEBAMMWAQDhAKBAgEDCRQBCQkVAQEJDQEDgQMBAwkPAQEJIAEBCRABAQkMAQQJDwEBCQIBAQkNAQEJCAECgQODAQMDCwUDAQsKAwELDwMBCwMDAQsJAwELDwMEgwMDBAsJAwKDCwMCgxqEI5QBFAcEAQwQBAEMGQQBDAIEAQwPBAEMGgQChAKBAwECCRYBCQkDAQEJAgEBCQEBAQkVAQEJAQEBCQIBCAkCAQEJBAEBCSwBAQkZAQQJGAEBCRABA4ECgwIDAgsZAwELEgMBCxADA4MHAwMLCAMCgwsDAoMahCKUARQKDAQEAQwqBAEMJgQDhAGBAwEDCRABAQkFAQoJIwEFCQYBAQkqAQEJEAEBCQ0BBAkgAQEJCQEDgQKDAQMDCygDAQsTAwKDCQMCCwgDAoMKAwKDG4QhlAEUBAQDFAUMBgQBDAMEAQwHBAEMFgQBDBgEAQwSBAKEAoEDAQIJGwEGCRgBAQkIAQEJCgEBCQMBAQkrAQEJBQEBCQMBAQkBAQEJAwEBCQsBBAkrAQKBAoMCAwILOwMDgwkDAgsIAwKDCgMCgxuEGpQFFAUEAYQCBAIMARQFDAcEAQwuBAEMHAQDhAGBAwEDCRwBBgkBAQEJAQEBCQIBCAlGAQEJAQEBCQIBAQkFAQEJFwEECQsBAQkJAQEJAQEBCQYBAQkEAQEJBwECgQKDAgMCCy4DAQsHAwELAQMBCwIDAoMKAwMLBwMCgwkDA4MbhBWUBBQKhAMEAwwCFAQMCwQBDA0EAwwYBAEMHgQChAKBAgEDCRkBAQkEAQUJBQEKCREBAQkJAQEJMgEBCQMBAQkJAQEJCgEFCQ0BAQkdAQOBAoMBAwMLJQMBCwEDAQsDAwELDgMDgwkDAgsIAwODCAMCgxyEE5QCFAyEBAQDDAQUBAwXBAYMAwQBDAYEAQwYBAEMCQQBDAYEA4QBgQMBAgkgARQJDQEBCQQBAQkDAQEJAQEBCQQBAQkCAQEJBgEBCQ0BAQkSAQEJDQEBCQ4BBQkMAQEJCQEBCQEBAQkMAQEJAQEBCQUBAoECgwIDAgsOAwELEAMBCxIDAQsIAwKDCQMCCwkDAoMIAwKDHIQSlAEUBpQBhAoEAwwGFAQMDQQBDAcEA4QBBAMMNAQChAKBAwECCRMBAQkMARUJQwEBCQUBAQkFAQEJDAEBCQYBBgkGAQEJAwEBCRQBAQkCAQEJCgECgQKDAgMCCyQDAQsEAwELEQMDgwcDAwsJAwKDBwMDgxyEEZQBFAOUAYQNBAMMCBQFDAQEAQwNBAOEAwQDDDMEAoQCgQIBAwkhAQwJAgEGCQ8BAQkBAQEJAQEBCQgBAQkqAQEJBQEBCQoBAQkKAQUJAwEDCQsBAQkFAQEJBgEBCQ8BA4EBgwIDAgsHAwELFgMBCwMDAQsJAwELAwMBCwcDAQsDAwSDAwMECwoDA4MGAwKDHYQQFASEDQQEDAoUBgwQBAKEBQQCDDIEA4QBgQMBAgkTAQEJBwEBCQcBCAkGAQUJBwEBCQUBAQkzAQEJDwEBCQEBAQkCAQEJDAEECQMBBQkCAQEJCwEBCQQBAQkIAQEJBAEBCQYBAoECgwEDAwsjAwELAgMBCwoDAQsKAwkLAgMBCwkDAoMFAwODHYQPFASEDQQEDAcEAQwEFA0MCAQChAUEAgwvBAEMAgQChAKBAwECCRgBAQkIAQEJAwEECQgBBQkQAQEJBQEBCQMBAQkeAQEJDgEBCRoBBAkCAQOBAQEDCQkBAQkYAQEJBAECgQKDAgMCCx4DAQsNAwELBgMBCwMDAQsBAwELBAMFCw4DA4MEAwODHYQNBAEUBIQLBAUMAwQBDAwUDQwGBAOEBAQCDB0EAQwUBAKEAoECAQMJMQEGCToBAQkQAQEJFgEECQIBAoEDAQIJEgEBCRQBA4ECgwEDAwsjAwELAgMBCwEDAQseAwELCQMDgwIDBIMdhAsEAhQEBAKEBwQHDA4EAQwFFAwMBQQChAMEAwwyBAKEAoECAQIJDAEBCQIBAQkBAQEJAQEBCQEBAQkcAQcJUQEBCQEBAQkNAQUJAQECgQIBAwkhAQEJBgECgQKDAgMCCzQDAQsdAwiDHYQKBAEUBQQODBQEAQwKFAUMBAQDhAEEAwwyBAOEAYEDAQIJGwEBCQQBAQkSAQcJHwEBCSUBAQkbAQeBAQEDCR4BAQkKAQKBA4MBAwMLHgMBCwcDAQsQAwELBgMBCxMDBoMehAkUBgwDBAkMJBQEDAQEBgwyBAKEAoECAQMJFAEBCQgBAQkTAQEJAgEHCWEBCQkEAQEJIgECCQEBAoEDgwIDAwsvAwELAwMBCwcDAQsWAwWDHoQIlAEUBQwjBAEMAQQBDAIEAQwEBAEMBBQEDAQEAwwZBAEMGgQChAKBAgECCQwBAQkDAQEJCgEBCRoBCAlgAQcJDgEBCRcBB4EEgwIDAgsXAwELKQMBCxEDBYMMAwSDDYQJlAEUAQQDDB0EAQwVFAIMOwQDhAGBAwECCRMBAQkFAQEJCgEBCQ4BAwkCAQYJYQEHCQoBAQkIAQEJAQEBCQcBAQkGAQeBBoMBAwMLCQMBCzEDAQsVAwiDBwMIgwyEDAQCDCAEAQwMBAEMAQQBDAsEAQwDBAEMMAQChAKBAgEDCQQBAQkBAQEJBwEBCREBAQkRAQUJAgEFCQcBAQkHAQEJDIECAQ6BAgEOgQIBDoECCQ0BAQkHAQYJIAEBCQIBAoELgwIDAwsnAwELKAMECwEDDgsCAwKDDIQMBAIMHQQBDBMEAQwQBAEMEgQBDBoEAoQCgQIBAgkSAQEJBAEBCQIBAQkCAQEJBwEBCQIBAQkEAQEJBAEDgQEBAwkBAQUJAgEBCQEBAQkGgQIJTAEBCQoBBgkDAQEJAwEBCQ0BAQkLAQOBDIMCAwQLFQMBCxIDAQsDAwELDAMBCxQDAwsEAwkLBQMCgwyEDAQCDBYEAQwWBAEMDAQBDBMEAQwEBAEMAwQBDBcEA4QBgQMBAgkHAQEJBgEBCSMBAoEDAQIJAQEFCQuBAgkqgQMJKwEFCQwBAQkLAQEJCAECgQgBA4EDgwIDBAseAwELEQMBCwoDAQsRAwMLEgMCgwyEDAQCDA4EAQw5BAEMCAQBDBwEA4QBgQMBAwkbAQEJBQEBCRABA4EBAQMJAQEFCRMBAQkMgQIJBYECCQ6BAwkdAQEJDgEECQQBAQkCAQEJGQECgQcBBYEEgwIDBAsmAwELBAMBCxMDAQsKAwQLAQMBCwkDAQsGAwKDDIQMBAIMbgQChAKBAgEDCQkBAQkNAQEJAQEBCRoBBQkBAQUJAwEBCQYBAQkOgQEJB4ECCQWBAgkOgQMJF4EBCQgBAQkKAQQJAwEBCQYBAQkSAQEJBAECgQcBAgkBAQOBBIMCAwQLLAMBCwQDAQsXAwQLEgMCgwyEDAQCDCIEAQwiBAEMBAQBDAEEAQwgBAOEAYECAQMJDwEBCSYBAwkBAQYJBgEBCQEBAQkFAQEJCoEBCQeBAgkvgQEJEwEECQYBAQkHAQEJCwEBCQcBAoEHAQIJAgEEgQSDAgMECwcDDAsHAwELAwMBCwEDAQsHAwELFQMBCwgDAwsDAwELDwMCgwyEDAQCDBUEAQwBBAEMDAQBDBsEAQwOBAEMAgQBDBQEAQwEBAOEAYECAQMJCgEBCQEBAQkPAQEJCgEBCQMBAQkFAQEJCQEFCQwBAQkHAQEJBQEBCTgBAQkDAQEJDAEBCQIBBAkIAQEJAgEBCQQBAQkRAQKBBwECCQMBBIEEgwIDHAsNAwELHwMECwsDAQsHAwKDDIQMBAIMKQQBDCEEAQwLBAEMEgQEhAGBAgEECRkBAQkHAQEJAgEBCQgBAQkNAQQJBwEBCRMBAQk4AQEJBgEBCQwBBAkiAQKBBwECCQUBBIEDgwMDCYMKAwsLDgMKCwUDCAsEAwQLEwMCgwyEDAQCDCcEAQwnBAEMGQQEhAGBAgEDCSABAQkTAQEJBwEFCQIBAQkCAQEJBwEBCQIBAQkKAQEJOAEBCQMBAQkJAQEJBAEECRABAQkSAQOBBgECCQIBAQkDAQSBBIMKgQqDBgMJCwUDHAsEAwsLDAMCgwyEDAQCDAcEAQwJBA4MEwQBDA4EAQwDBAEMEAQBDBAEBIQCgQIBAwkeAQEJBAEBCQYBAQkDAQEJDgEFCQgBAQkCAQEJDwEBCRCBAgkUgQQJDgEBCRIBBAkLAQEJGAECgQUBAwkIAQSBG4MFAxCDCAMHgwUDAwsDAwMLAQMJCwQDCIMMhAwEAgwNBBYMJQQBDAEEAQwEBAEMCwQBDAgEBoQBgQIBBAkoAQEJFQEFCRsBAQkQgQIJFIEECQiBAwkDAQEJEgEECQEBAQkiAQOBBAECCQoBBYEJAQyBCIMFAweDBoUFgwqFBQUDDQQFAQ0BCwEDAoMDAw6DDYQMBAIMCgQIhAwEBwwIBAEMDAQBDBwEAQwJBAeEAoECAQQJIAEBCRUBAQkBAQEJBgEGCQgBAQkBAQEJCgEBCQQBAQkigQMJAYEECQiBAwkDAQEJEgEECQ4BAQkCAQEJCQEBCQkBCAkCAQEJBQEBCQMBHIEIgwiFGQUHDQQFA4UCgwIDBoMThAwEEIQDgg2EBAQFDBoEAQwRBAEMCQQIhAOBAwEDCSoBAQkXAQUJAQEBCRgBAQkWgQQJCIEDCQ2BAwkDAQEJBYECCQQBAQkGAQQJFwEBCQ4BBgkLAQEJAwELCQoBCIEGhR0FCw0EBQOFA4MFhQeDDYQNBAyEAYIVhAMEBAweBAEMAwQBDAYEAQwIBAiEA4EEAQQJBgEBCQwBAQkVAQEJAwEBCQcBAQkOAQQJGgEBCRGBAwkCgQQJCIEDCQmBBAkGAQEJBYECCQsBBAkQAQEJNgEBCQQBAQkHAQWBBIUKBRgNAwUEDQUFA4UQgwuEEIIPAgyCBoQDBAMMFQQBDA8EAQwIBAeEBIEFAQUJJwEBCQgBAQkIAQEJAgEBCQEBAQkFAQUJBQEBCRQBAQkRgQMJAoEECQmBAgkJgQQJAYEECQEBAQkFgQIJCwEFCQMBAQkEAQEJCQEBCTABAQkSAQKBBIUDBRwNBgUDDQYFBYUFBQeFBIMJghECG4IHhAIEAwwYBAEMEAQIhAKBCAEFCQkBAQkvAQEJDAEFCQ8BAQkKAQEJEYEFCQ2BAgkJgQQJAYEECQEBAQkQAQEJAgEFCQQBAQkHAQEJQgEBCQUBAoEDhQMFCQ0aBQMNCAUQhQWDB4INAhMKCgICggiEAgQDDB0EAQwIBAeEAYEIAQcJBwEBCSIBAQkCAQEJAwEBCREBAQkEAQUJAwEBCQiBAgkMAQGBBgkOgQIJHYEECQEBAQkUAQQJBwEBCQgBAQlDAQOBAoUDBQMNCQUBDRYFBA0KBQcNBQUDhQuCDAIGChgCA4IBAgSCA4QCBAMMIwQFAQSBAwELCQwBAQkBAQEJAgEBCQYBAQkdAQEJBAEBCQEBAQkMAQQJDYECCQwBAYEGCQ6BAgkZgQgJAQEBCQQBAQkLAQEJAwEECQMBAQkKAQEJOAEBCQIBAQkHAQSBAYUEBQMNIQUEDRcFA4UKggwCAgodAgiCA4QCBAMMFQQBDAsEBAEQCQcBAQkBAQEJAwEBCSYBAQkBAQEJFgEFCQMBAQkXAQGBBgkbAQEJDYEFCQQBAQkUAQQJEgEBCTsBB4EBhQQFAw0iBQMNGQUChQqCDAICCh4CAwoCAgOCA4QCBAMMAgQBDA0EAQwGBAEMBwQDAQMJBAEFCR4BAQkBAQEJHgEBCQgBAQkBAQEJCAEFCRsBAYEGCQaBAwkcgQkJBAEBCRIBAQkBAQQJAgEBCSMBAQkgAQyBAoUDBQQNFgUBDQUFAQ0FBQQNAQUBDRcFA4UCBQSFA4IMAgIKHAIBCgcCA4IDhAIEAwwSBAEMBgQBDAIEBIEBAQIJAwEBCRUBAQkCAQEJAQEBCQcBAQkGAQEJFgEBCRYBBwkCAQEJGIEJCQSBAwkcgQkJBIEBCRQBBAkTAQEJFQEBCRwBCYEEhQQFBA0jBQQNGQUKhQKCDAICCiUCA4IDhAIEAwwaBASBAQEDCRIBAQkQAQEJJgEBCQwBCgkGAQEJFYEBCQSBBAkBgQIJAYEDCRyBCgkDgQEJFAEECQIBAQk6AQMJAg0EBQOFDQUDDQ0FBQ0TBQMNGwUFDQIFAoUCggwCAgomAgOCA4QCBAMMAQQBDAsEAQwJBASEAYEBAQMJDAEBCQ0BAQkXAQEJGwEBCQYBDAkdAQEJBIEECQGBAgkRAQEJEoEGCQMBAQkUAQQJPAEDBQENBgUHhQcFBA0IBQENAwUJDRAFBA0iBQKFAoIMAgIKJwIDggSEAQQCDBMEB4EDAQIJEAEBCQ8BAQkBAQEJCQEBCScBDQkJAQEJFAEBCS2BBAkDgQEJAwEBCRQBBgkgAQEJGAEDBQINBgURDQ0FA4UDBQQNDwUEDRoFAQ0HBQKFAoIMAgIKKAIDggQCAQQBDBEEB4QBgQQBAgkNAQEJBwEBCQQBAQkLAQEJGAEBCQ4BAQkEAQwJIAEBCQmBAgkigQQJBwEBCRIBAQkBAQgJLQEBCQgBA4UBBQINDAUJDQ4FA4UGBQINDwUDDSMFAoUCggwCAgoPAgEKGQIEggECAwoCBAEMDgQDhAOCA4EDAQMJHQEBCQ4BAQkKAQEJGQEKCSMBAQkDgQMJA4ECCQKBBAkcgQQJBwEBCRABAQkEAQoJHAEBCQMBAQkHAQEJCQEDhQIFAg0jBQKFBwUDDQ0FBA0jBQKFAoIMAgIKIwIBCgYCBgoIDAIKCAICggqBAQEDCQ0BAQkCAQEJAgEBCQQBAQkUAQEJBAEBCRQBAQkIAQYJBwEHCRkBAQkDgQMJB4EECScBAQkXAQkJLwEEhQIFAw0iBQOFCAUCDQ0FBA0jBQKFAoIMAgIKDQIBCgoCAQoTAgMKCAIBCggCAQoBAgOCCwICAQEJIAEBCQgBAQkFAQEJHgEFCQcBCgkGAQEJEQEBCQOBAwkHgQQJJwEBCRkBCAkGAQEJDgEFCQQBAQkIAQEJBQEEhQIFAw0jBQKFCQUCDQ0FAw0CBQENBwUBDQEFAQ0XBQKFAoIMAgIKAwIBChECAQodAgEKDgIMggMCAwkQAQEJAQEBCQIBAQkBAQEJAwEBCRABAQkFAQEJGgEFCQcBA4EFAQMJFwEBCQEBAYEEAQEJBoEECRmBAgkMAQEJCwEBCQQBAQkEAQEJAQEBCQMBBgkTAQkJEAEDgQGFAgUDDSQFAoUJBQINDQUDDSQFAoUCggwCAgosAgEKFwIQCgIJBQEBCRkBAQkIAQEJBAEBCR0BBAkHAQOBBwEDCRYBAQkBgQYJBoECCQGBBQkVgQIJDAEBCR0BBQkRAQSBAwEECQUBAQkJAQKBAYUCBQMNJQUDhQcFAw0MBQQNFAUBDQ8FAoUCggwCAgoOAgEKCgIBChQCAQoEAgEKGQIICgMJAQEBCUcBBAkHAQKBCQECCRYBAQkBgQYJBoECCQGBBgEBCQcBAgkMgQYBAQkFAQEJHgEECREBAoEHAQIJAwEBCQoBA4UCBQMNJwUChQcFAg0NBQQNJAUChQKCDAICCgUCAQoiAgEKKQIECgMJEAEBCQIBAQkBAQEJAQEBCQMBAQkIAQEJBgEBCQgBAQkTAQQJBwEDgQcBAwkWAQEJAYEGCQmBBQkIAQQJBoEDCQKBBwkFAQEJBAEBCQQBAQkLAQEJAgEBCQEBAQkBAQEJAQEECRABA4EHAQMJBQEBCQMBAQkCAQOBAYUCBQINKAUEhQQFAw0NBQMNJQUChQKCCwIDChUCAQohAgEKFQIBCgcCAgoDCQEBBAkTAQEJDQEBCQgBAQkBAQEJFAEFCQgBA4EFAQMJFwEBCQGBBgkJgQUJCAEECQaBAwkEgQUJBQEBCQ0BAQkFAQEJCgEECQEBAQkOAQKBCQECCQcBAQkEAQKBAYUCBQMNKQUJDQ0FBA0hBQENAwUChQKCCwICChACAQoWAgEKMAIEAQUJCAEBCRkBAQkDAQEJGQEFCQgBCgkLAQEJDAEBCQEBAYEEAQEJBYEJCQkBAgkOgQkJAQEBCQcBAQkJAQEJAwEBCQQBAQkCAQUJEAECgQkBAgkLAQOBAYUCBQINLAUGDQ4FBA0XBQENDQUChQKCCwICChICAQobAgEKCQIBCgYCAQoLAgEKDQIEggGBAQEDCQwBAQkHAQEJCQEBCQoBAQkVAQUJAwEBCQIBAQkDAQcJAgEBCRYBAQkBgQQJB4EECRaBAwkCgQIJAYEJCQEBAQkYAQEJBAEECRABA4EJAQIJAwEBCQcBAoEBhQIFAw0qBQENFQUDDR4FAQ0HBQKFAoILAgIKMAIBChECAQoXAgOCAoEBAQQJGAEBCSMBBQknAQEJAwEBCQGBBAkHgQQJFoEDCQKBAgkBgQQBAoEDCQEBAQkEAQEJCQEBCQcBAQkGAQQJEQECgQkBAgkKAQOFAgUDDUAFBA0JBQENHAUChQKCCwICCgECAQopAgEKBgIBCgECAQoQAgEKAgIBCgQCAQoEAgEKCAIDggKBAQEECREBAQkDAQEJGwEBCQgBBgkrgQEJAYEECSGBAwkPgQEJBwEBCQIBAQkBAQEJBgEBCQQBAQkEAQUJEAECgQkBAgkEAQEJBQECgQGFAgUCDUEFBA0mBQKFAoILAgIKOAIBChcCAQoLAgOCAoECAQMJBQEBCRYBAQkJAQEJAQEBCQ0BCQkQAQEJAwEBCQUBAQkEAQEJC4EBCQGBAgktgQIJBoEBCRwBBgkQAQOBBwEDCQYBAQkCAQOFAgUDDUEFAw0nBQKFAoILAgIKPwIBCgoCAQoBAgEKBgIBCgkCA4ICgQIBBAkRAQEJAwEBCQoBAQkOAQEJAgEKCR0BAQkOAQEJAYECCRSBAQkYgQIJBgEBCRMBAQkCAQEJBAEHCREBAoEHAQIJCgECgQGFAgUCDUEFBA0nBQKFAoILAgQKEwIBChQCAQoFAgEKEQIBCgECAQoBAgEKFwICggOBAgEECScBAQkEAQEJAwEKCSgBAQkEAQEJAYEGCRQBAQkDgQMJFgEBCQMBAQkHAQEJAgEBCQsBCAkRAQSBAwEECQkBA4UCBQMNAQUBDQkFAQ01BQQNJAUBDQIFAoUCggwCBQoCAgEKEQIBCg0CAQoPAgEKJwIDggSBAgEECQUBAQkVAQEJEQEJCRcBAQkFAQEJBQEBCQsBAQkCgQUJEYECCQWBAwkWAQEJBgEBCQ0BAQkFAQcJEwEJCQkBA4EBhQIFAg0LBQMNFwUgDRUFAQ0SBQKFAoIOAgQKAwIFChMCAQoTAgEKEwIBCg8CAQoGAgSCA4ECAQYJBAEBCSUBBgkeAQEJBAEBCQ4BAQkCgQUJEYEGCQGBAwkOAQEJBwEBCQwBBAkJAQYJEAEBCQYBBQkLAQKBAYUCBQMNCgUEDRYFIQ0oBQKFAoIQAgsKRgIBCgcCAQoDAgSCBIECAQYJBQEBCRoBAQkCAQEJBAEECQUBAQkUAQEJAQEBCQsBAQkLAQEJAoEFCQ+BAgkCgQQJE4ECCQUBAQkKAQkJBgEFCScBA4UCBQMNCwUFDRQFIw0nBQKFAoIRAgWCAwIDCiECAQoUAgEKCQIBChICBIIEgQMBBQkFAQEJEAEBCQQBAQkJAQUJIQEBCQoBAQkCAQEJBAEBCQKBCAkMgQIJAoEECQMBAQkWAQEJCQEMCQQBBQkWAQEJEAECgQGFAQUDDQwFBg0SBSUNJgUChQKCGgICCgcCAQoJAgEKBAIBCj0CBYIFgQIBBQkfAQEJAwEFCScBAQkMAQEJAoEEAQGBAwkMgQIJAoEECRSBAwkDAQEJCAEPCQIBBAkIAQEJGAEBCQUBA4UCBQINDgUFDREFBg0bBQYNIgUBDQIFAoUCghoCAwoaAgEKHwIBCgYCAQoTAgWCBYECAQQJIgEFCQEBAQkFAQEJGgEBCQwBAQkEAQEJAoEDCSCBBAkJgQMJAwEBCQMBAQkEARAJAQEECSYBA4EBhQEFAw0PBQMNEQUGDR0FBg0aBQENCQUChQKCGwICChQCAQopAgEKEwIBCgQCBoIEgQIBBAkTAQEJDAEFCRYBAQkdAQEJAoEDCSCBBAkPAQEJBwEGCQIBCQkBAQMJJwECgQGFAgUCDSMFBg0fBQYNIwUChQKCGwICChkCAQogAgEKBQIBCgcCAQoFAgEKCgIFggSBAgEECQ8BAQkPAQUJGQEBCQcBAQkSAQEJFIEDAQGBAwkKAQGBAgEBCQ8BAQkGAQYJBgEGCQEBAgknAQOBAYUBBQMNIgUGDRYFAQ0KBQYNIgUChQKCGwICCkYCAQoDAgEKCgIBCgYCA4IFgQIBAwkeAQUJDwEBCQ8BAQkEAQEJAwEBCQMBAQkHAQEJFIEHCR0BAQkFAQcJCAEECQgBAQkhAQKBAYUCBQINIgUGDQcFAQ0bBQYNIQUChQKCGwICCjUCAQocAgEKBwIBCgICAoIGgQIBAgkVAQEJCAEECTUBAQkUgQcJCoEBCQGBBAkNAQEJBAEHCRgBAQkdAQOBAYUBBQMNIQUGDSUFBg0gBQKFAoIbAgIKBgIBChoCBQoJAgEKDQIBCh8CAoIHgQEBAwkNAQEJDwEECQcBAQkTAQEJAgEBCQYBAQkDAQEJCwEBCSeBBAkNAQEJAgEICRwBAQkaAQKBAYUCBQINIgUFDScFBQ0gBQKFAoIaAgMKHwIJCgkCAQoNAgEKCQIBChMCB4IDgQEBAgkbAQYJDQEBCQYBAQkSAQEJBAEBCQgBAQkVgQMJAgEBgQMJCYEECQGBAwkJAQEJAgEHCRMBAQkEAQEJBgEBCRUBAQkCAQKBAYUCBQINIwUDDSkFAw0CBQENHgUChQKCGgICCgICAQodAgOCAwIEChECAQoUAgEKAQIBCgkCAQoCAgeCAwEDCRUBCwkSAQEJCAEBCQMBAQkFAQEJCQEBCQWBAQkIgQIJA4ECCQKBAwkBgQMJAoEECQmBBAkBgQMJCYEBCQIBBgkbAQEJHAEDgQGFAQUDDR8FAg0DBQENKwUCDQEFAw0dBQKFAoIZAgMKHwIDggYCAgoNAgEKCAIBChcCAQoLAgOCAQIBAQMJEwEMCSgBAQkBAQEJAgEBCQiBAQkIgQIJA4ECCQKBAwkGgQQJAwEBgQEJAYEDCQiBAwkGgQEJAgEFCRQBAQkDAQEJIAECgQGFAgUCDR8FBA0xBQQNAgUBDRkFAoUCghYCBQoHAgEKAgIBChUCAoIHAgIKCAIBCgECAQoFAgEKGgIBCgwCAQoCAgUBAQkSAQ0JHAEBCQYBAQkMAQEJD4ECCQOBAgkLgQQJA4ECCQGBAwkDgQMJAoEDCQkBAwkQAQEJAgEBCSMBAQkCAQOBAYUCBQINHgUGDS8FBg0bBQKFAoIVAgUKIQICggcCAgoUAgEKAgIBChcCAQoEAgEKBwIDCgEJEQEPCRMBAQkZAQEJK4ECCQGBAwkDgQMJAoEDCQkBAgkbAQEJBgEBCRgBAoEChQIFAg0dBQYNBoUCBQ+FAgUPhQINBwUGDRoFAoUCghUCAgokAgKCBwICCg0CAQoZAgEKDwIBCgkJBAEBCQoBCoEEAQMJFQEBCQQBAQkCAQEJAQEBCQ8BAQlCAQEJFwEBCSQBAoEChQIFAg0cBQYNMwUGDRkFAoUCghUCAgokAgOCBgICCisCAQoBAgEKEwkOAQqBBgEDCQUBAQkaAQEJAwEBCQwBAQkHgQIBDoECAQ6BAgEOgQIJBgEBCTwBAoEBhQIFAw0bBQYNNQUGDRgFAoUCghQCAwoJAgEKGwIEggICBAoNAgEKBgIBChECAQoaCQ0BCoEIAQIJFgEBCQEBAQlYAQIJFgEBCQEBAQkFAQEJBQEBCQwBAQkIAQOBAYUCBQINGwUGDRaFAw0eBQYNFwUChQKCFAICCicCCAoLAgEKBAIBCgcCAQoFAgEKAwIBCh8JDQEFCQMBAoEIAQMJCgEBCREBAQkJAQEJAQEBCQMBAQlDAQIJIgEBCRcBAoEChQIFAg0VBQENBAUGDQaFAQ0QhQYNFIUBDQcFBg0WBQKFAoITAgMKKQIEChACAQoWAgEKCwIBCgQCAQoLCQ0BBAkEAQKBCQECCQUBAQkGAQEJBwEBCQIBAQkSAQEJQgEECREBAQkCAQEJAQEBCQMBAQkPAQEJEAECgQKFAgUCDRkFBg0HhQENEIUGDRSFAQ0IBQYNFQUChQKCEgIDChoCAQoHAgEKFwIBCg0CAQoHAgEKIQkHAQEJBQEECQQBAoEJAQIJAQEBCSwBAQkKAQEJDAEBCSYBAwkZAQEJBgEBCQQBAQkIAQEJDQECgQGFAgUDDRgFBg0IBQENDIUGDQaFAgUBDQ8FAQ0JBQYNFAUChQKCEAIECkACAQoTAgEKAgIBCgMCAQoFAgEKEQkNAQQJBAECgQkBAgkQAQEJBQEBCQEBAQkJAQEJAwEBCQQBAQkQAQEJBAEBCSSBAgkBAQEJBAEBCQMBAQkaAQEJCQEBCRMBA4EBhQIFAg0VBQENAgUGDQkFAQ0MhQYNBoUDDQ8FAQ0KBQYNEwUChQKCAwIEggcCBQoCAgEKWwIBChUJDQEECQQBAoEIAQMJCwEBCSoBAQkPAQEJBAEBCRYBAQkDgQIJAwEBCQUBAgkOAQEJAQEBCQYBAQkEAQEJAQEBCQkBAQkPAQKBAoUCBQINAQUBDQUFAQ0QBQUNCgUBDQyFBg0GhQMNDwUBDQsFBQ0TBQKFAoICAg8KBwIBCiYCAQovAgEKBwIBCgMCAQoMCQsBBQkEAQOBBwECCQgBAQkxAQEJAwEBCQEBAQkbAQEJCoECCQgBBAkYAQEJGAEBCQQBA4EBhQIFAw0YBQQNCwUBDQyFBg0ChQMNEwUBDQwFBA0TBQKFAoICAgIKAgIJCgcCAQo8AgEKEAIBCg8CAQoRAgEBAwkJAQUJBQECgQYBAwkLAQEJBAEBCQgBAQkIAQEJCwEBCQcBAQkNAQEJAQEBCSkBBQkNAQEJCAEBCQoBAQkUAQKBAYUDBQINGQUEDQsFAQ0MhQYNAoUDDRMFAQ0MBQQNEwUChQKCAgICCgYCAQo/AgEKOQIDAQQJCAEFCQUBBIEDAQMJFgEBCQUBAQkPAQEJIAEBCQ8BAQkEAQEJBAEBCQkBBQkEAQEJDwEBCRsBAQkBAQEJAgEDgQGFAgUDDQUFAQ0TBQQNCwUBDQwFAYUEBQENAoUDDRMFAQ0MBQQNEgUDhQKCAgICCkwCAQoPAgEKGgIBCggCAgEBgQEBAgkIAQYJBgEICQ4BAQkBAQEJEwEBCQsBAQkIAQEJFgEBCQQBAQkCAQEJGQEFCR0BAQkDAQEJEwEDgQGFAQUDDQIFAQ0XBQQNCwUBDSoFAQ0MBQQNDwUFhQOCAgICCgUCAQoNAgEKawIDgQIBAgkDAQoJCQEFCRYBAQkVAQEJEQEBCQgBAQkLAQEJHQEHCQQBAQkRAQEJHAEBCQIBAoUBBQMNGwUEDQYFAQ0EBQENKgUBDQwFBA0OBQWFBIICAgIKRwIBCjYCA4EDAQ8JIQEBCQ8BAQkrAQEJCQEBCRYBBwkIAQEJLgEBBQUNGwUEDQsFAQ0qBQENDAUEDQ0FA4UHggICAgpSAgEKKgIDgQQBDgklAQEJAgEBCQUBAQkFAQEJBwEBCQQBAQkkAQEJAwEBCRMBCAkdAQEJCAEBCREFAw0dBQQNCwUBDQOFBQ0iBQENDAUEDQwFA4UIggICAgpOAgEKCgIBCgoCBAoJAgEKCgIDgQUBDAkdAQEJFAEBCQgBAQkqAQEJEQEBCQYBCAkcAQEJFwEBCQMNIQUEDQsFAQ0DhQUNIgUBDQwFBA0MBQKFCYICAgIKCQIBCgwCAQoFAgEKRgIGCgUCAQoNAgKCAYEEAQkJEAEBCRQBAQkMAQEJBQEBCSoBAQkDAQEJGgEHCTkNIgUEDQsFAQ0DhQUNIgUBDQwFBA0LBQOFCYIBAgMKDgIBCjwCAQoQAgEKAgIBCgMCAoICAgMKDgIBCgICA4IBgQMBBgkMAQEJDAEBCSwBAQkbAQEJDAEBCQQBAQkDAQEJDAEHCQwBAQkWAQEJFQ0dBQENBQUEDQsFAQ0DhQUNIgUBDQwFBA0LBQKFCoIBAgMKHAIBCjkCAQoMAgKCAwICChECAoICgQMBBQkcAQEJGQEBCQQBAQkqAQEJGAEBCQYBBgkGAQEJCwEBCQ8BAQkJAQEJDA0kBQQNCwUBDQOFCg0dBQENDAUEDQsFAoUKAgQKYwICggMCAgoRAgKCAoECAQYJGQEBCQgBAQkGAQEJBgEBCQIBAQkFAQEJQQEBCQoBCAkLAQEJAgEBCSgNJAUEDQsFAQ0IhQUNHQUBDQwFBA0KBQOFCgIECk0CAQoHAgEKDQICggMCAgoRAgKCAoECAQUJDAEBCRkBAQkfAQEJHwEBCREBAQkBAQEJDQEJCRIBAQkhDSUFBA0LhQENCIUFDR2FAQ0MBQQNCgUChQsCBAoBAgEKDAIBClQCA4IBAgMKDgIFggECAQEHCRABAQkEAQEJBwEBCQ8BAQkFAQEJBwEBCQUBAQkeAQEJFAEBCQoBAQkIAQoJAwEBCQcBAQkXAQEJBwEBCQUNJgUEDQuFAQ0IhQUNHYUBDQwFBA0KBQKFCwIEChICAQpQAgYKCwIMAQUJCQEBCQMBAQkKAQEJCwEBCQEBAQkEAQEJCgEBCQEBAQkuAQEJCAEBCQgBAQkRAQoJBQEBCR4BAQkDAQEJBQEBDScFBA0LBQENCIUFDR0FAQ0HBQENBAUEDQoFAoULAgQKDgIBCggCAQpNAgMKCwINAQYJDwEBCQ0BAQkOAQEJEwEBCQMBAQkoAQEJBgEBCQYBAQkCAQEJDQEJCQIBAQkQAQEJGQ0oBQQNCwUBDSoFAQ0MBQQNCgUChQsCBApcAgQKEwIPAQYJGQEBCQUBAQkDAQEJAQEBCQYBAQkGAQEJAQEBCQIBAQkMAQEJRgEICRABAQkPAQEJBAEBCQYNJgUBDQEFBA0LBQENKgUBDQYFAQ0FBQQNCgUChQsCBAoNAgEKAwIBCkkCBAoTAhEBBwkfAQEJBgEBCQUBAQk8AQEJBAEBCQYBAQkDAQEJAQEBCRABBgkCAQEJAwEBCSQNJQUIDQsFAQ0qBQENDAUEDQoFAoULAgQKCwIBCk4CBAoDAgIKDgIGCgsCBAEFCREBAQkBAQEJDQEBCQsBAQkEAQEJAgEBCQUBAQkCAQEJAQEBCT0BAQkEAQEJCAEFCSoNJgUIDQsFAQ0GhQINIgUBDQkFAQ0CBQQNCQUDhQsCBAoOAgEKCIICCkECAwoDAgMKDgIFChACAgEECQYBAQkHAQEJBgEBCRABAQkRAQEJLAEBCQEBAQkSAQEJEAEFCQMBAQklDR0FAQ0JBQKFAgUEDQsFAQ0BBQGFAw0BhQINIgUBDQwFBA0JBQKFDAIECheCAgoZggICDYICAg2CAgoIAgIKAwIECg4CBAoUAQQJGgEBCQgBAQkDAQEJAQEBCQcBAQkJAQEJAQEBCS8BAQkDAQEJBQEBCQUBAQkEAQEJAwEBCQMBBQkLAQEJAQEBCRoNKAUIDQsFAQ0BhQQNAYUCDRuFAw0EBQENDAUEDQkFAoUMggECAwoXggIKQQIBCgMCBQoNAgUKFQEFCRsBAQkZgQIJLAEBCSQBBQkBAQEJGAEBCQIBAQkDAQEJBQ0bBQENDQUIDQsFAQ0BBQGFAw0ThQINCYUDDQQFAQ0MBQQNCQUChQyCAQIDCg8CAQoCAgEKMoIEChQCBgoNAgUKFgEFCQwBAQkLAQEJCQEBCRGBAglGAQEJCgEFCQoBAQkaAQENEgUBDRsFBA0LBQENGIUCDQmFAw0EBQENDAUEDQkFAoUMggICBgoyggIKA4IECgaCBAoTAgYKDgIEChcCAoEBAQMJEQEBCSGBAgkEAQEJSwEGCSMBAQkBDS8FBA0LBQENGIUCDRAFAQ0MBQQNAQUBDQcFAoUMggMCBwooggEKB4ICCgOCBAoDAgEKAoIECgyCAQoGAgUKDgIFChcCAoIBgQEBAgkdAQEJTQEBCQcBAQkNAQEJAwEFCQ8BAQkVDTAFBA0LBQENDIUDDRsFAQ0MBQQNCQUChQyCBQIFCiiCAQoMggQKBoIECgyCAQoYAgYKFwICggGBAQEDCQQBAQkCAQEJAgEBCRgBAQkMAQEJCAEBCQEBAQk/AQEJCAEFCSUNMAUEDQsFAQ0MhQMNGwUBDQwFBA0JBQKFDIIHAgQKFAIBChICAQoMgggKEgIBChYCBwoYAgOCAYEBAQMJEQEBCQUBAQkBAQEJBAEBCQwBAQkiAQEJHgEBCQoBAQkKAQUJJA0hBQENDwUEDQsFAQ0MhQMNGwUBDQwFBA0JBQKFDIIIAgMKJwIBChCCBAoSAgEKFQIHChoCAoICgQEBAwkwAQEJPQEBCQ0BAQkBAQEJAwEFCQEBAQkhDTIFBQ0KBQENKgUBDQsFBQ0JBQKFDIIJAgIKBAIBCiICAQoQggQKDYIECgECAQoVAgcKGgIDggKBAQEDCRUBAQkeAQEJGwEBCSYBAQkHAQEJAQEFCSMNMgUGDQkFAQ0qBQENCgUGDQkFAoUMggkCAwoYAgEKDQIBCg6CAgoEggMCAQoJggQKAQIBChQCBwocAgOCAoEBAQMJEAEBCRABBQlFAQEJFAEGCSENNAUGDQiFAQ0qhQENCQUGDQoFAoUMggkCAwomAgEKDoICCgSCBAoJggQKAQIBChMCA4IDAgMKHAIDggIBBAkLAQEJDAEBCQEBAQkCAQEJAgEGCQgBAQkBAQEJBAEBCTEBAQkNAQEJCQEHCRwBAwUDDTMFBg0HhQENKoUBDQUFAQ0CBQYNCQUBDQEFAoUMggoCAgomAgEKA4ICCgmCAgoEggQKCYIECgECAQoSAgOCBQIDChACAQoLAgYBBAkdAQOBAgECCQIBAQkBAQEJTQEBCQEBAQkFAQgJGQEEBQQNMwUGDTkFBg0MBQKFDIIKAgIKJgIBCgOCAgoPggMCAQoOAgEKEgICggcCAgoMAgEKEAICggECAwEFCRMBAQkBAQEJBQECgQMBAgkNAQEJBwEBCTEBAQkEAQEJCQEBCQQBCAkYAQKBAYUCBQINKwUBDQkFBg03BQYNDQUChQyCCgICChMCAQoNAgEKBAIBCiYCAQoSAgKCBwICCgoCAQoFAgEKDAICggICBAEFCRUBAQkDAQKBAwECCQUBAQkCAQEJAQEBCQQBAQk6AQEJCAEBCQUBAQkBAQYJAwEBCRUBA4EBhQIFAg02BQYNNQUGDQ4FAoUMggoCAgofAgEKBgIBCgKCAwoEAgEKHAIBChICAoIHAgIKHQICggMCBIEBAQQJGAEHCQEBAQk/AQEJGwEDCQMBAgkMAQEJCAECgQGFAgUDDTcFBg0HhQIFD4UCBQ+FAg0IBQYNDwUChQyCCgICCg4CAQoXAgEKAoIDCgQCAQocAgEKEgICggcCAgoVAgEKBgIDggICBYIBgQIBBAkCAQEJCAEBCQsBBQkEAQEJFQEBCSQBAQkLAQEJCQEBCQMBAQkJAQMJAQEECQ8BA4EBhQIFAg05BQYNMQUGDRAFAoUMggoCAwoPAgEKAQIBChMCAQomAgEKCwIBCgYCAoIHAgIKHAICggMCAgoBAgKCA4EBAQMJBwEBCQcBAQkTAQEJJwEBCRkBAQkYAQkJDAEBCQIBAoEChQIFAg06BQYNLwUGDQkFAQ0HBQKFDIILAgIKJQIBCiYCAQoSAgKCBwICCg8CAQoMAgOCAQIDCgECA4IDgQEBAwkQAQEJAgEBCVYBAQkEAQEJBAEBCQgBBoEBAQIJAQEBCQ0BAoEChQIFAg07BQQNLwUGDRIFAoUMggsCAgoKAgEKGgIBCiYCAQoSAgKCBgIDCgUCAQoCAgEKFAIFCgMCA4ICgQIBAgkDAQEJAQEBCQQBAQlJAQQJDwEBCRUBCQkGAQEJCAECgQKFAgUCDTwFAg0DBQENKwUGDRMFAoUMggsCAgolggEKJoIBChICA4IFAgIKHgIECgUCA4ICgQEBAwkOAQEJBgEBCQ0BAQkcAQEJEgEFCRMBAQkQAQgJCQEBCQYBAoEBhQIFAw1ABQMNKQUGDQwFAQ0FBQENAQUChQyCCwICCiWCAQomggEKCgIBCgUCAQoCAgOCAwIDCigCAoICgQIBAwkDAQEJBQEBCQYBAQlBAQKBAQECCSQBBgkDAQEJDQEDgQGFAgUCDUAFBQ0nBQYNFQUChQyCCwICCgkCAQobAgEKBgIBCh8CAQoNAgEKBgIHCikCA4ICgQIBAgkHAQEJDAEBCS4BAQkOAQKBAQECCRABAQkTAQUJAgEBCQYBAQkEAQEJAwECgQKFAgUCDUAFBg0gBQENBAUGDRIFAQ0DBQKFDIILAgIKBwIBCgYCAQoWAgEKA4IECh8CAQoVAgUKFQIBChUCAoICgQIBAwkKAQEJAQEBCTgBAQkLAQKBAQECCQkBAQkaAQUJEgECgQKFAgUCDUEFBg0jBQYNEQUBDQUFAoUMggsCAgolAgEKA4IECh8CAQoRAgEKMwICggOBAgECCRgBAQkaAQEJFgEBCQYBBQkOAQEJFAEGCQkBAQkBAQEJBgECgQKFAgUCDUIFBg0hBQYNGAUChQyCCwICCiUCAQohggIKAwIBCjYCAQoOAgOCAoECAQMJEAEBCTABAQkDAQEJCgEECQkBAQkPAQEJAgEBCQYBBwkSAQKBAoUCBQINQwUGDR8FBg0ZBQKFDIILAgIKJQIBCiGCAgoDAgEKIQIBCiQCAoIDgQIBAgkBAQEJBQEBCQUBAQkSAQEJBQEBCRwBAQkgDg8JAgEICQUBAQkNAQOBAoUBBQMNQwUGDR0FBg0aBQKFDIILAgIKHgIBCgYCAQohggIKAwIBCgkCAQo8AgOCAoECAQIJIwEBCSsBAQkSDhEGAgEICQEBAQkHAQEJAQEBCQgBAoEChQIFAg1EBQYNGwUGDRUFAQ0FBQKFDIIKAgMKAwIBCiECAQomAgEKGAIBChQCAQoZAgKCAoECAQIJDwEBCQEBAQkGAQEJPgEBCQEBAQkBAQEJAw4TBgYBAwkUAQEJAQECgQKFAgUCDUUFJQ0cBQKFDIIKAgIKJgIBCgOCAgohAgEKCYICCgICAQoDAgEKLwIBCgUCAoICgQIBAgkLAQEJUQEBDhMGCAEBCQMBAQkTAQKBAoUCBQINBwUBDT4FIw0dBQKFDIIKAgIKCwIBChoCAQoDggIKIQIBCgmCAgoIAgEKAQIBChcCAQoZAgKCAoECAQIJHAEBCTUBAQkJDhMGCQ4DCQUBAQkKAQEJBQECgQKFAgUCDUcFIQ0VBQENCAUDhQuCCgICCiYCAQomAgEKEAIBCgYCAQoMAgEKCwIBChYCAoICgQIBAgkLAQEJBgEBCQsBAQkPAQEJAgEBCSYBAQkCDg4GAQ4FBgcOAwYBDgIJCwEBCQkBA4EBhQIFAg1IBR8NIAUChQuCCgICCgMCAQoiAgEKJgIBCkcCAoICgQIBAgkOAQEJCAEBCQQBAQk9DhUGBg4ICQQBAQkHAQEJAwEBCQQBAoEChQEFAw1hBQQNIQUChQuCCgICCiYCAQomAgEKEAIBCgcCAQoXAgEKFgICggKBAgECCR4BAQk6Dg8GAQ4FBgYOBAYBDgUJBgEBCQ0BAoEChQIFAg1gBQUNHwUBDQEFAoULggkCAwomAgEKGwIBCgoCAQoiAgEKJAICggKBAgECCS4BAQkpDhYGBQ4MCQsBAQkEAQEJAgEDgQGFAgUCDRsFAQ1DBQUNIgUChQuCCQIDCiaCAQoKggQKDQIBCgqCAQoTAgEKGwIBCggCAQoGAgEKBwICggKBAgECCRMBAQkNAQEJKAEBCQwOFwYFDg0JBgEBCQwBAoEBhQIFAg0QBQENTQUFDRoFAQ0IBQKFC4IJAgIKJ4IBCgqCBAoYggEKDgIBCjcCA4IBgQMBAgkVAQEJQA4TBgEOAQYBDgIGBQ4CBgEOAwYBDgcJAQEBCQgBAQkCAQEJBAECgQKFAQUCDRcFAQ1GBQUNIwUChQuCCAIDCjKCBAoqAgEKGQIBCgQCAQoQAgEKBAICggKBAwECCR8BAQk1Dg8GAQ4KBgUOCQYBDgQJAwEBCQEBAQkBAQEJCQEDgQGFAQUDDVwFBQ0kBQKFC4IHAgQKDAIBCk0CAQoBAgEKAQIBCgcCAQodAgEKEAICggKBAgEDCSIBAQkKAQEJJw4FBgEOAwYBDgsGAQ4EBgUODgkSAQKBAYUCBQINEwUBDUcFBQ0lBQOFCoIHAgQKBgIBCgcCAQpDAgEKDgIBChECAQoNAgEKBAIBCg4CAoICgQIBAgkSAQEJQg4UBgEOBgYFDgoGAQ4ECQIBAQkDAQEJAgEBCQcBAoEChQEFAg1aBQUNJwUChQqCBgIECgkCAQoiggICDYICAg2CAgomAgEKAwIBCggCAQoSAgEKAgIDggGBAwECCVQOHAYFDggGAQ4HCRABA4EBhQEFAw1UBQENBAUFDSIFAQ0EBQKFCoIFAgUKWgIBCioCAQoPAgKCAoECAQMJBAEBCUoBAQkEDgsGAQ4RBgUOBQYBDgcGAQ4BCQMBAQkJAQEJAwECgQGFAgUCDVgFBQ0OBQENGQUChQqCBAIGCgcCAQoTAgEKXAIBChsCA4IBgQMBAgkmAQEJAwEBCSoOHQYFDg8JAQEBCQcBAQkHAQKBAoUBBQINVwUFDSkFAoUKggQCBQpmAgEKFgIBChUCAQoBAgKCAoECAQMJAQEBCQEBAQkGAQEJAQEBCQgBAQkJAQEJGg43BgUOBgYBDgoJBgEBCQUBAQkDAQOBAYUBBQMNHwUBDTYFBA0qBQOFCYIEAgUKaAIBChoCAQoRAgKCAoECAQIJKgEBCQ4OOQYFDgkGAQ4CBgEOBAkBAQEJAgEBCQMBAQkBAQEJBgECgQGFAgUCDRsFAQ0IBQENMAUFDRQFAQ0WBQKFCYIEAgUKiwIBCggCA4IBgQMBAgkMAQEJDwEBCRgOPAYGDhIJEAECgQKFAQUDDVMFBQ0sBQKFCYIDAgYKFAIBCgkCAQoMAgEKUQIBCgMCAQoSAgKCAoECAQMJAQEBCQcBAQkpDj4GBg4SCQIBAQkJAQEJAwEDgQGFAgUCDVIFBQ0tBQKFCYIDAgYKDwIBChQCAQoDAgEKFAIBCjsCAQoKAgEKBwIBCgYCA4IBgQMBAgkxDkAGBg4TCREBAoEChQEFAg0NBQENKQUBDRcFAQ0CBQUNLQUDhQiCAwIGCiECAQonAgEKHQIBChcCAQoOAgEKAQIBCgICAoICgQIBAwkLAQEJAgEBCR4BAQkBDkEGBg4GBgMOCwEBCRABA4EBhQEFAw1LBQENBAUFDS8FAoUIggQCBgoKAgEKOwIBCgQCAQpGAgKCAoECAQIJBQEBCQIBAQkkDkQGBg4FBgUOCgkDAQEJAgEBCQYBAQkEAQKBAYUCBQINIAUBDS4FBQ0iBQENDQUChQiCBQIFCg0CAQoTAgEKMgIBChICAQopAgOCAYECAQMJCwEBCQEBAQkHAQEJBQEBCRAORAYGDgYGAoYBBgIOCgkSAQKBAoUBBQINMgUBDRwFBA0xBQKFCIIGAgUKEQIBCgECAQoBAgEKDQIKCgsCAQoBAgEKBQIBCgMCAQpLAgKCAoECAQIJAgEBCQMBAQkkDkYHAQYEDgcGAoYBBgMOCQkDAQEJDAEBCQEBA4EBhQEFAw1NBQUNMQUChQiCBwIECiACAQoCAgwKDwIBCgsCAQoCAgEKBgIBCjsCAoICgQEBAwkPAQEJDQEBCQwORgcDBgMOBwYFDgoJEwEDhQIFAg0GBQENEgUBDTIFBQ0yBQKFCIIIAgMKEQIBChICDQpeAgOCAYECAQIJDAEBCQYBAQkDAQEJEg5HBwMGAg4IBgUOCgkQAQEJAwEDBQMNDgUBDR8FAQ0cBQUNLgUBDQQFAoUIggkCAwosAgUKAwIBChwCAQoBAgEKAwIBCjYCAoICgQIBAgkMDmUHAgYDDgQGAQ4FBgEOBAYBDgcJFAEDBQMNRgUDDQIFBQ0zBQKFCIIJAgMKBAIBCgICAQomAgQKDAIBCk8CAoICgQEBAwkKDmAGAQ4FBwMGAw4XCRcFAw0LBQENCAUBDTAFCg00BQKFCIIKAgIKAQIBChsCAQoCAgEKCwIBCgICBAoUAgEKBQIBCggCAQo3AgKCAYECAQIJCA5XBgEOEQcDBgQOFgkNAQUJBQ0CBQENNwUBDQ0FAoUBBQYNFgUBDR4FAoUIggoCAgowAgYKBgIBChUCAQoBAgEKBQIBCjMCAoIBgQEBAwkHDk0GAQ4cBwMGBA4KBgEOCwkBDgsGBQECCQQNSAUChQEFBQ02BQKFCIIKAgIKIwIBCg0CEAolAgEKJwICggGBAQECCQMBAQkBAQEObAcDBgQOIgYChgMGAg4CCQMNGQUFDSkFCA02BQKFCIIKAgMKJgIBCgcCAQoDAg4KDwIBCj0CAgYEDkcGAQ4VBgEOEgYBDgEHAwYFDiAGA4YDBgMOAgkCDQYFAQ0NBQENAgUIDQMFAQ0HBQENHAUHDR8FAQ0WBQOFCIILAgIKAwIBCicCAQoIAgcKAQIFChUCAQoEAgEKBQIBCgMCAQonDgEGBA4YBhAOSAYDBwMGBg4CBgEOHAYChgUGAg4DCQENCAUBDQ4FA4UDBQMNKAUFDSkFAQ0NBQKFCYILAgIKLgIBCg8CAwoKAgEKAgIBCjsOeQYBDgEHAwYGDh8GA4YDBgMOBA0MBQENCgUChQUFAg0oBQQNLQUBDQoFAoUJggsCAgo5AgEKBQIDChYCAQoHAgEKKA5pBgEOEgcDDgEGBg4fBgKGAwYCDgUNFwUDhQMFAw0nBQUNBwUBDTAFAoUJggsCAgoaAgEKFwIBCgwCBAoQAgEKMw4gBgEOFAYBDjgGAQ4BBgEODQcDDgEGBg4CBgEOAQYBDhoGBw4BBgEOAw0YBQgNBgUBDREFAQ0DBQENCQUFDTgFA4UJggsCAgpAAgUKHAIBCiQOIQYBDhQGAQ4sBgEOGwcDDgIGBQ4gBgUOBg0ZBQUNJQUBDQEFBQ0gBQENGAUChQqCCwICCiACAQobAgEKBAIGChICAQoCAgEKKA4iBgEOFAYBDigGAQ4eBwQOAgYGDioNRQUFDQ8FAQ0pBQKFCoILAgIKJwIBChoCBwoFAgEKHAIBChcOJAYBDhQGAQ4kBgEOAgYDDgkGAQ4TBwQOAwYFDioNMwUBDQoFAQ0CBQENAgUFDToFAoUKggsCAgodAgEKJgIGChICAQoMAgUKFA4JBgcODgYBDgYGAQ4UBgEOKAYBDh0HBg4CBgUOKg0BBQINQAUFDTsFAoUKggsCAgokAgEKIQIGCgQCAQoXAgcKEg4KBgcOFQYBDhQGAQ4eBwUOBgcDDgsGAQ4OBwYOAgYFDigGAgUDDSoFAQ0VBQQNPAUChQqCCwICCg4CAQoRAgEKBwIBCh8CBAoPAgEKDAICggMCAgoRDgsGA4YBBgMOFQYBDhQGAQ4dBxAOGAcHDgEGBg4nBgMFBA0zBQENCgUFDTsFA4UKggsCAwoSAgEKCAIBCiwCBAoKAgEKEAICggMCAgoQDg0GBQ4RBgEOBAYBDhQGAQ4YBwMOAQcSDgQHAQ4RBwgOAQYFDgQGAQ4jBgOGAYUBBQMNIgUBDQQFAQ0FBQENDgUFDTwFAoULggwCAgoeAgEKKgIEChMCAQoGAgKCAwICCg8ODwYDDggGAQ4OBgEOA4YCDg8GAQ4QBgEOBgceDg4HCQYGDikGAoYChQEFAw0pBQENDQUBDQIFBQ0zBQENCQUChQuCDAIFChMCAQoBAgEKMQIDCgICAQoNAgEKBQIBCgMCAoIDAgIKBA4rBgEOCAYBDgOGAg4PBgEODwYDDgEHAg4BBx8ODAcMBgUOKQYDhgKFAQUDDTkFBQ09BQKFC4INAgcKFAIBCgwCAQoFAgMKGgIDChoCAoIDAgIKAg4dBgEOAgYBDgMGAQ4RBgEOFAYBDhAGAgcjDgsHDgYFDiYGAQ4CBgOGAoUBBQMNLAUBDQoFBQ0hBQENHAUChQuCEAIHCgMCAQoeAgcKGQIDChkCA4IBAgIGAQ4wBgEOBwYBDhQGAQ4RByUOBAYFDgEHDwYBDgEGAQ4DBgEOJwYDhgKFAQUDDRcFAQ0dBQUNPwUChQuCEwIFCg4CAQoRAgSCAQIEChgCAwoCAgcKCAIBCgQCAQoDAgQGAQ4tBgEOCwYBDhQGAQ4QByYOAwYGBxEOLgYDhgKFAQUDDTMFBQ0UBQENEAUBDRYFAQ0DBQKFC4IWAgMKDwIBCg4CA4IFAgMKFwIDCgECCQoRAgEGAg46BgEOFAYBDgMGAQ4LBygOAQYDhgMHFA4tBgOGAYUCBQINJwUBDQsFBQ1ABQKFC4IXAgMKDAIBCgUCAQoJAgOCBwIDChcCBYIFAgMKEA4UBgEOKAYBDgyGAg4GBgEODwcoBgOGBAcVDi0GAoYChQEFAw0xBQUNBAUBDTwFAoULghgCAwoTAgEKBwICggkCAgoXAgSCBwICCgkCAQoBAgEKAg4DBgEOOwYBDgyGAg4GBgEODwcoBgSGAgYBBxUOLQYDhgGFAgUCDRAFAQ0TBQENCwUFDRYFBQ0NBQENDAUBDQwFAoULghkCAwoJAgEKAQIBCg0CA4IJAgIKGAIEggYCAgoNDgcGAQ45BwEOC4YBhwEHAw4TBykGBQcXDgkGAQ4jBgKGAoUBBQMNLwUFDRUFBw0WBQYNCgUChQuCGgIDCgYCAQoFAgEKAgIBCggCAoIKAgMKGAIDggYCAgoLDkIHCA4CBwOHAQcFDhIHKgYDBxkOLAYChgKFAgUCDS4FBQ0WBQKFAwUCDRMFAQ0BBQgNCQUChQuCGwICChQCAQoDAgKCCwICCg8CAQoIAgOCBQIDCgoOCQYBDh0GAQ4MBgEODQcVDhEHKwYBBxoODgYBDgwGAQ4QBgKGAoUCBQINLQUFDQkFAQ0NBQKFAwUCDQ4FAQ0GBQKFBAUDDQgFAoULghsCAwoGAgEKEAICggoCAwoZAgkKCg4GBgEOKwYBDgEGAw4LBxcODgYBDgEHRg4NBgMOCAcCDgoGAQ4HBgOGAoUBBQMNDgcDDRoFBQ0NBQENAgUBDQcFAoUDBQINFQUChQUFAg0IBQKFC4IcAgIKFwIDggkCAgobAgcKCg4JBgEOFAYBDgoGAQ4EBgEOBwYBDgQGAQ4GBxkOEAdGDg0GAQ4HBwgOBQYDDgcGAoYChQIFAg0NBwQNGgUFDRgFBw0UBQOFBQUDDQcFAoULghwCAgoYAgKCCQICCisOEAYBDhcGAQ4JBgEOAgcGDgYHHA4PB0YODQcEDgEHAQ4BBwoOBQYBDggGAoYChQIFAg0MBwYNGAUFDRUFAQ0EBQUNFQUChQcFAg0HBQKFC4IcAgIKBQIBChICA4IHAgMKKg4IBgEOJQYBDgYHCA4BByEODgdGDgwHFQ4LBgOGAoUBBQMNCgcIDRYFBQ01BQOFBQUDDQcFAoULghwCAgoDAgEKCgIBCgoCA4IFAgMKHwIBCgoOEwYBDhYGAQ4KBywODQdGDgsHGg4IBgKGAoUCBQINCQcJDRYFBA00BQENAgUChQUFAg0IBQKFC4IcAgIKGgIJCicCAQoDBgEOIQYBDgoGAQ4FBy8ODAdGDgoHHg4FBgKGAoUCBQINCAcLDRQFBQ03BQOFAwUDDQgFAoULghwCAgoMAgEKAwIBCgICAQoHAgcKKw4MBgEODAYBDhkHMQ4DBgEOCAdFDgkHIA4EBgKGAoUCBQINBgcMDRQFBQ05BQcNCQUChQuCHAICCi4CAQodDjMHMg4CBgMOAwYBDgQHQw4KByEOAwYDhQIFAw0EBw0NFAUFDTsFBQ0KBQKFC4IcAgIKAgIBCkkOAQYBDgoGAQ4lBzQOAgYBDgoHQQ4BBgMOAwYBDgMHIw4CBgEHAwUCDQIHDw0VBQUNHgUBDSsFAoULghwCAgoIAgEKAQIBCgUCAQo6BgEOKwYBDgUHNg4OBz4GBw4EDwEHOw0VBQUNKwUBDR8FAoULghsCAwoBAgEKSQ4YBgEOGAc3Dg8HPA4BBgIHAYcBBwIGAg4CDwIHOw0UBQUNTAUChQuCGwICCgUCAQoPAgEKMQIBCgQOMAc5Dg8HOg4BBgOHAwcFDwIHOw0UBQQNTQUChQuCGwIDChECAQo4DiUGAQ4DBgEOBgc6DhAHOA4CBgKGAYcDBwYPAQc7DRMFBQ1NBQKFC4IcAgQKBgIBCiACAQogBgEODgYBDhQGAw4FBz8ODgc4DgMGAoYBhwIHBg8CBzsNEgUFDU4FAoULgh0CBApHDiUGAQ4EB0EODQc4DgMGA4YBhwEHAw8FBzwNEgUEDU8FAoULgh8CAgoNAgEKLgIBCgYCAQoDDhUGAQ4JBwMOBAcBDgIHQw4CBgEOCAc6DgEGBIYBhwEHAg8GBzsNEwUEDU8FAoULgh8CAwoDAgEKLQIBChQOHgdPDgQGAQ4EBzwOAQYDhgGHAQcCDwUHPA0TBQQNTwUChQuCFgIEggYCAgo6AgEKBAIBCgYGBQ4YB1EOBwc+DgEGAgcEDwQHPQ0TBQQNTwUChQuCFAIHggUCAgoCAgEKDwIBCjICAQYGDgkGAQ4LB1YOAQdCDgEHBA8EBz4NEwUEDU8FAoULghICBQoCAgKCBQICCgkCAQoCAgEKLwIBCgcCAgYBhgMGAw4OBgEOAwefDwQHQA0SBQQNTwUChQuCDQIICgQCA4IDAgMKRAIChgUGAg4SB6APAQdCDREFBQ05BQENFQUChQuCDAIHCgcCAoIDAgIKBwIBCjwCA4YFBgMOBgYBDgkH5Q0QBQQNUAUChQuCDAICCgwCBwoVAgEKBQIBCigCAoIBhgYGAg4KBgEOBQfmDQ8FBA1QBQKFC4IMAgIKDQIFCgwCAQoFAgEKBQIBCg4CAQoDAgEKGQIDhgUGAw4OBgEOAQfnDQ4FBA0DBQMNSgUChQuCDAICCiECAQoFAgEKIgIBCgICAQoKAgKGBQYCDhEH6A0NBQQNAgUFDUkFAoULggwCAgpYAgIGAYYDBgMOEAfpDQ0FBA0BBQOFAQUDDUgFAoULggwCAgoUAgEKJgIBCgQCAQoBAgEKFgIBBgYOEQfqDQwFBA0BBQKFAwUCDUgFAoULggwCAgodAgEKPAYFDhIH6w0KBQQNAgUChQMFAg1IBQKFC4IMAgIKUgIBCgcOFgftDQkFBA0CBQKFAwUCDUgFAoULggwCAgolAgEKGQIFChYOEwYBDgIH7g0IBQQNAgUDhQEFAw0hBQENJgUChQuCDAICCgoCAQodAgEKFQIHChUOEgYDB+8NCAUEDQMFBQ0KBQENPgUChQuCDAICCisCAQoRAgOCAwIDCgUCAQoODhMGAgfvDQgFBA0EBQMNCQUBDTEFAQ0OBQKFC4IMAgIKPQICggUCAgoQAgEKAw4UB/ENBwUEDT4FAQ0SBQKFC4IMAgIKPQIDggMCAwoJAgEKBAIBCgMCAQoBDg8GAQ4DB/MNBgUEDVEFAoULggwCAgo+AgcKFQ4SB/UNBAUEDRkFDA0jBQENCQUChQuCDAI3CgoCBQoFAgEKEA4HBgEOCQf3BUENGAUChQuCDQI9Ch4ODgYCB/kFIIUKBSINBwUHhQuCQgIMChQCAQoFDgQGCwf/BQSFNgUahQyCSQIIChMCBAYOB/8HBoVBBQmFEYJMAggKCwIJBgaGAwYEB/8HCIVagk4CCQoEAg0GAYYHBgMH/wcLhVmCTwIXggKGBwYBB/8HD4VYgk8CF4IDhgYH/wcQhwGFV4JLAh0GBgf/BxKHAYVWhxYHFIcQB/8HSIctBySHBAf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wf/B/8H/wdtIf8hfgdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaH/oX0HWSEBof+hfQdZIQGh/6F9B1khAaGeIQGh3QdZIQGhniEBod0HWSEBoZ4hAaHdB1khAaGeIQGh3QdZIQGhnyEBodwHWSEBoZ8hAaHcB1khAaGfIQGh3AdZIQGh/6F9B1khAaGgIQGh2wdZIQGhoCEBodsHWSEBof+hfQdZIQGhoSEBodoHWSEBoaEhAaHaB1khAaGhIQGh2gdZIQGhoiEBodkHWSEBoaIhAaHZB1khAaGiIQGh2QdZIQGhISEXoQEhWKESIQGh2AdZIQGhICFyoREhAaHYB1khIykBIQEpAiEBKQIhASkJIQEpAyEDKQshASkLIQEpAyEBKQshASkCIQEpCyEBKQIhASkQIQEpAyEBKQchAqESIQGhKyEEoQQhBaEnIQWhcwdZISMpbiECoRIhAaEqIROhICEIoXIHWSEjKW4hAqETIQGhKCEDKQIhBikDIQqhEiEDoQYhBCkDIQKhCCEHoWMHWSEjKW4hAqETIQKhJiEDKREhCKEMIQehBCEDKQUhAqEFIQyhYQdZISMpbiECoRQhAqEkIQMpFiEHoQchBikBIQKhAyEDKQYhAqEBIQgpBSEIoVwHWSEjKW4hAqERIQOhASECoREhBqEKIQQpGiEOKQIhBKEBIQQpByEIKQohCKFaB1khIyluIQKhECEFoQEhAqEOIQqhBiEFKR4hCSkCIQWhASEEKQchBSkTIQShHSEEoTgHWSEjKW4hAqEQIQIpASEGoQohBikEIQWhAiEFKSIhASkCIQIpAyEJKQohAikXIQShAiEIoRAhBqE3B1khIyluIQKhECELoQYhBikIIQgpIyEEKQIhCyklIQ6hDiEDKQIhAqE3B1khJCltIQKhDCEIKQEhB6EEIQQpDSEEKSUhDikqIQQpBiEDoQwhAykDIQKhNwdZISMpbiEXKQEhAqEBIQWhASEDKS8hAykEIQShASEIKTghAqELIQMpBCECoTcHWSEjKW8hDikEIRApMiERKTkhAqEJIQQpBSECoTcHWSEjKQchASlpIQEpAyEBKQ4hDCk2IQwpOyEDoQchBCkGIQKhNwdZISQpBCEEKYIhBik3IQEpDSEIKS8hDCkIIQOhNgdZISMpBCEHKYEhBSk6IRopKiEJKQohA6E1B1khIykDIQcpgyEFKTchHik8IQOhNAdZISMpAyEHKYMhByk0ISApPCECoTQHWSEjKQMhBymEIQgpMCEkKTohA6EzB1khIykDIQYphiEKKSwhJykuIQQpByEDoTIHWSEjKQMhBimHIQ4pJyEqKSwhBCkHIQKhMgdZISMpAyEFKYohDykjISspLSEEKQUhA6EyB1khJCkBIQUpbyEBKR0hEikdIS0pLSEEKQMhBKEyB1khIykBIQcpbCEEKR8hEykYIS8pLSELoTEHWSEjKQEhByltIQQpIiETKRQhMCktIQYpAiECoTEHWSEuKWkhBCknIRQpDiEyKS0hBCkDIQKhMQdZIS8paCEDKS0hFCkJITMpLSEDKQMhA6EwB1khLylpIQEpMSEVKQUhNCkzIQKhMAdZITApnSFMKTIhA6EvB1khIykBIQwpoCFKKTIhAqEvB1khIykBIQwppCFHKTEhA6EuB1khIykBIQ0pqCFCKTIhAqEuB1khIykBIQ4prCE9KTIhAqEuB1khMymBIQMpLSE3KTEhA6EuB1khNCl/IQQpLiE2KTIhAqEuB1khNSl/IQMpLiE2KTIhAqEuB1khIykCIRApfyEDKS8hNSkyIQOhLQdZISMpAiEBKQIhDymvITUpMyECoS0HWSEjKQchDSmwITQpMyECoS0HWSEjKQohCimwITQpMyEDoSwHWSEkKQshCSmwITMpNCECoSwHWSEjKQ0hCCmxITIpMyEDoSwHWSEjKQwhCimwITIpMSEEoS0HWSEjKQ4hDCmtITApMiEDoS4HWSEjKQ4hDCmuIS4pJiEEKQkhAqEvB1khJCkNIQwpryEsKSYhCCkGIQOhLgdZISMpDyEKKbEhKikmIQopBiECoS4HWSEjKQ8hCikGIQEpqiEpKSYhCykGIQOhLQdZISQpDiELKQQhBimnIScpJiENKQYhAqEtB1khIykPIQspAyEIKVMhASkTIQEpPiEmKSchDSkGIQKhLQdZISMpDyEXKVEhAikTIQEpPiEkKSkhDSkGIQKhLQdZISMpDyEYKVEhASkTIQEpQCEgKSwhDCkGIQOhLAdZISMpDyEZKVAhASkTIQEpQSEdKTAhCikHIQKhLAdZISMpDyEZKVAhASkTIQEpQyEXKTUhCikGIQKhLAdZISMpCiEBKQMhGylPIQEpEyEBKUQhEyk4IQopBiECoSwHWSEkKQQhJClPIQEpEyECKUYhDSk8IQopBSECoSwHWSFMKS4hASkgIQEpEyEBKR4hAikmIQwpASEBKT0hCikDIQOhLAdZIU0pLCEDKR8hASkTIQEpHSEEKSUhBSlGIQspAiECoS0HWSFMKSwhBSkeIQEpEyEBKRwhBSkkIQUpRyELKQEhA6EtB1khSyktIQUpHiEBKTAhBSkkIQUpRyELKQEhAqEuB1khSykuIQUpHSEBKTEhBCkjIQUpSCELKQEhAqEuB1khSykuIQUpHSEBKTIhAikkIQQpSSELKQEhAqEuB1khSikwIQUpHCEBKVghBClJIQopAiECoS4HWSFGKQMhASkxIQUpGyEBKRMhASlDIQQpJSENKQMhBCkRIQkpAyECoS4HWSFFKTYhBikaIQEpEyEBKUMhBCk4IQEpESEJKQIhA6EuB1khRCk4IQYpGSEBKRMhASlDIQMpOSEBKREhCCkDIQKhLwdZIUMpOSEHKRghASkTIQEpQyEDKTkhASkRIQgpAiEDoS8HWSFCKTshBykXIQEpEyEBKUIhBClLIQcpAiEDoTAHWSFCKTwhBykWIQEpEiECKUIhBClLIQcpASEDoTEHWSFBKT4hBykhIQMpSCEEKUwhBSkBIQOhMgdZIUEpPiEJKR4hBilFIQQpOiEBKRghAqEzB1khQClCIQgpGyEIKUUhAyk6IQEpFyEDoTMHWSE/KUUhCSkYIQkpQSECKT4hASkWIQOhNAdZIT4pSCEKKRQhCSlCIQMpPSEBKRYhAqE1B1khPilKIQopEiEJKUAhBSk9IQEpFSEDoTUHWSE+KUwhCykQIQgpPyEFKSohASkTIQEpFCEDoTYHWSEjKQEhGylNIQopASEBKQ0hByk/IQUpKyEBKRMhASkUIQKhNwdZISMpBCEYKVAhCSkOIQUpPyEFKSwhASkTIQEpEyEDoTcHWSEjKQUhGClSIQgpUCEFKSwhASkTIQEpEyECoTgHWSEjKQUhFylVIQcpTiEFKS0hASkTIQEpEyECoTgHWSEjKQQhFCkBIQEpWSEHKUwhBCkuIQEpEyEBKRMhAqE4B1khIykFIQwpBCEBKV4hBylKIQUpLiEBKRMhASkSIQOhOAdZISMpBSEFKQEhASkCIQIpESECKVMhBilJIQQpLyEBKRMhASkSIQOhOAdZISMpBSEEKQUhASkRIQMpVCEGKUchBSkvIQopByEEKRMhAqE4B1khIykGIQIpGCEBKVchBilGIQQpWCECoTgHWSEjKXkhBSlGIQQpWCEDoTcHWSEkKXkhBSlFIQQpWSEDoTYHWSEjKXshBClEIQQpWyECoTYHWSEjKXshBSlDIQQpWyECoTYHWSEjKXwhBClDIQQpWyECoTYHWSEjKXwhBSkXIQYpJSEEKVohA6E2B1khIykEIQEpDyEBKQEhASkBIQEpASEBKQMhASkBIQEpASEBKVkhBSkVIQopIyEEKR8hBikoIQMpCiECoTcHWSEjKQIhCikDIRQpBSEFKVAhBCkTIQ4pISEEKR4hCCklIQYpCCEDoTcHWSEkKQEhASkDIQEpAyEBKQUhASkDIQEpBSEBKQchASkHIQEpASEBKQchASlIIQQpEiERKR8hBCkeIQgpJCEIKQchAqE4B1khIykxIQQpSCEFKRAhEykeIQQpHSEKKSIhCSkHIQKhOAdZISMpfSEFKQ8hFSkdIQQpHiEJKSIhCSkHIQKhOAdZISMpfiEEKQ4hFykLIQIpDyEEKR4hCCkjIQgpCCECoTgHWSEjKTwhBSk9IQQpDiEXKQohBCkOIQQpHiEIKSIhCCkJIQOhNwdZISMpfiEEKQ4hGCkJIQQpDiEEKR8hBikiIQgpCyECoTcHWSEkKUMhBCk1IQUpDSEZKQohBCkOIQMpISEDKRwhAikCIQspCyECoTcHWSEjKUchASk1IQQpDyEYKQshBCkNIQQpOiETKQwhA6E2B1khJCkYIQYpKCEBKTMhBikPIRgpCyEFKQwhBCk4IRQpDiECoTYHWSEjKUchASkyIQYpECEYKQwhBCkMIQQpOCENKQIhBCkPIQKhNgdZISMpRiEDKTAhBikRIRgpDCEFKQshBCk3IQ0pFiECoTYHWSEjKUchASkwIQYpEyEYKQwhBSkLIQQpNiEOKRUhAqE2B1khIykYIQEpLiEBKS8hBikUIRcpDSEGKQohBCk2IQ0pFiEDoTUHWSEjKRghASldIQUpFyEWKQ0hBSkLIQQpNiENKRchAqE1B1khIykYIQEpLyEBKSwhBSkYIRUpDyEDKQwhBSk1IQwpGCECoTUHWSEjKRghASkvIQEpKyEFKRkhFSkeIQQpNiEMKRghAqE1B1khJCkXIQEpLyEBKSohBSkbIRMpHyEFKSwhBikCIQ0pGCECoTUHWSEjKRghASkvIQEpKSEFKR0hEikfIQUpLCEGKQIhDCkYIQOhNQdZISMpGCEBKS8hASkoIQUpHiERKSEhBikqIQYpAiELKRghGKEhB1khIykYIQEpLyEBKSYhBikgIQ4pIyEHKSkhBikCIQUpHyEaoQwhBKEIIQYHWSEkKRchASkvIQEpJSEGKSMhCikmIQgpJyEGKQIhASk5IQShDSEDoQghBgdZISMpGCEBKVQhBilVIQcpJyEFKT0hA6EPIQKhCCEGB1khJCkXIQEpLyECKSEhBilXIQgpJiEBKUEhA6EPIQKhByEHB1khIykYIQEpMCEBKR8hBylbIQUpaCEEoRYhCAdZISMpGCEBKTAhASkcIQgpXSEGKWchBKECIQShDiEKB1khIykYIQEpMCEBKRkhCSlgIQUpZyEKoQghAaEEIQsHWSEkKRchASkvIQIpFiELKWEhBSkHIQEpXyELoQYhEQdZISMpGCEBKTAhASkUIQopZSEEKQYhAyleIQyhBCESB1khJCkhIQgpHiECKRIhCylmIQQpBiEDKTYxBSkjIQ2hASEUB1khIylJIQEpESEKKWghBCkHIQIpOzECKSEhIgdZISQpSSEBKQ8hCClrIQQpByEBKT0xAikgISIHWSEjKUohASkPIQUpbiEEKTYxASkQMQEpHyEiB1khIKEBIQIpSiEBKQ4hBSluIQUpNDECKRExAikeISIHWSEfoQIhAilKIQEpDiEFKW4hBSkzMQEpFDEBKR4hIgdZIR+hAiECKUohASkNIQUpbyEEKTIxAikWMQEpHSEiB1khH6ECIQIpSiEBKQ0hBSlvIQQpMTECKRgxASkcISIHWSEfoQIhAilKIQEpDCEFKW8hBSkvMQIpGjEBKRwhIgdZIR+hAiECKUohASkMIQUpbyEEKS8xASkdMQEpGyEiB1khIKEBIQIpSiEBKQshBSlvIQUpLTECKR8xASkaISIHWSEgoQEhAilKIQEpCyEEKW8hBSkrMQMpEyEBKQ0xASkaISIHWSEjKVUhBClwIQUpKTECKQwhBikCIQYpCzEBKRkhIgdZISMpVCEFKW8hBSkoMQIpDCEIKQIhCSkJMQEpGCEiB1khIylJIQEpCiEEKW8hBiknMQIpCyEKKQIhCikIMQIpFyEiB1khGaECIQgpSSEBKQohBClvIQUpJzEBKQshCykEIQspBzEBKRchIgdZIRqhAyEHKUghASkJIQQpbyEGKSUxAikLIQkpByEBKQMhCSkGMQEpFiEiB1khGqEFIQQpSSEBKQkhBCltIQcpJDECKQwhBikRIQgpBjEBKRUhIgdZIRqhBSEFKUghASkJIQQpbiEFKSUxASkLIQgpEyEHKQYxASkUISIHWSEaoQUhBClJIQEpCSEEKW0hBykjMQEpDCEFKRYhCCkGMQEpEyEiB1khE6EMIQQpSSEBKQkhBCltIQUpJTEBKQshBSkZIQYpBzECKREhIgdZIRKhDCEFKUkhASkJIQQpWCECKRIhBiklMQEpCyEFKQehAiEDKQIhA6ECKQchBikIMQEpECEiB1khEaENIQUpSSEBKQkhBClXIQQpESEFKSYxASkKIQQpCaECIQMpAiEDoQIpByEHKQgxASkPISIHWSERoQ0hBSlJIQEpCSEEKVYhBikPIQYpJTECKQkhBSkIIQQpBiEEKQghBSkJMQEpDiEiB1khEaENIQYpSCEBKQkhBCkWIQUpOyEGKQ8hBSkmMQIpCSEEKQwhASkSIQUpCjEBKQ0hIgdZIRGhDSEFKUkhASkJIQQpFSEGKTwhBSkOIQUpKDEBKQghBCkhIQUpCTEBKQ0hIgdZIRGhDSEFKUkhASkJIQQpFSEGKT0hAykPIQUpKDEBKQghBCkiIQQpCjEBKQwhIgdZIRGhDiEEKVMhBCkVIQYpTiEGKSgxASkGIQUpByEBKRshBCkKMQEpDCEiB1khEaENIQYpUSEFKRUhBilOIQUpKTEBKQchBSkDIQGhAiEBKRWhAiEBKQQhBCkKMQEpCyEiB1khEqEMIQUpUiEFKRYhBSlOIQUpKTEBKQchBCkFoQIhASkVoQIhASkEIQQpCjEBKQshIgdZIROhCyEFKVIhBClpIQUpKzEBKQYhBCkFIQMpFSEDKQQhBCkKMQEpCyEiB1khFKEJIQYpUiEEKQchCSlZIQUpMiEFKQQhAikKoQMpCSECKQYhAykKMQEpCyEiB1khFKEJIQcpUSEEKQYhDClXIQQpMiEEKQYhAikKoQMpCSECKQYhAykKMQEpCyEiB1khFaEHIQcpUSEFKQYhDSlVIQUpSKEDKQkhAikGIQMpCjEBKQshIgdZIRWhByEHKVEhBSkGIQ0pVSEEKUmhAykJIQIpBiEDKQoxASkLISIHWSEVoQchBylRIQQpByENKVUhBCkzIQYpBCECKQqhAykJIQIpBiEDKQkxASkMISIHWSEVoQchCClQIQQpByEOKVMhBSkzIQUpBCEDKRYhAikGIQMpCTEBKQshIwdZIRShByEIKVEhBCkHIQspViEEKS8xASkEIQUpBSEDKRUhBCkCIQUpCDECKQwhIgdZIRShByEIKUghASkUIQkpijEBKQUhBCkFoQIhASkVoQIhASkEIQQpBzECKQ0hIgdZIRShByEIKUghASkHIQIpDCEIKQUhBSlMIQEpMzEBKQUhBSkEoQIhASkUIQGhAiEBKQQhBCkGMQIpDiEiB1khFKEGIQkpSCEBKQchBCkLIQYpBSEFKU0hBSkvMQEpBSEFKQYhAikTIQEpAiEBKQQhAykHMQEpDyEiB1khFKEFIQopSCEBKQYhBSkMIQMpBiEGKU0hBCkwMQEpBSEFKQchASkZIQUpBjECKQ8hIgdZIRShBSELKUchASkGIQUpFCEGKQ0hASlAIQQpMDEBKQYhBSkhIQQpBTECKRAhIgdZIRWhAiEMKUghASkGIQQpFSEFKQ0hAyk/IQQpNyEGKR8hBCkFMQIpESEiB1khJClHIQEpBiEEKRYhBCkMIQUpPSEFKS8xASkIIQUpHSEGKQQxAikSISIHWSEjKU4hBSkmIQYpPCEFKS8xASkIIQYpCKECIQMpAiEDoQIpCSEEKQQxAikTISIHWSEkKU0hBSkmIQYpPCEFKS8xASkJIQYpB6ECIQMpAiEDoQIpCCEEKQQxAikUISIHWSEjKU4hBCknIQUpPSEFKS8xASkKIQYpBiEDKQYhBCkGIQUpBDECKRQhIgdZISQpRiEBKQYhBCkoIQQpPSEEKTAxASkKIQcpFyEFKQUxASkVISIHWSEjKUchASkGIQQpKyEBKT0hBCkwMQEpCyEIKRMhBykCMQQpFSEiB1khIylGIQIpBSEFKU8hAykWIQUpMDEBKQwhCSkOIQkpBTEBKQExAykSISIHWSEjKUchASkFIQUpUCEBKQEhASkVIQUpMTEBKQshCykDIQEpAyEBKQMhCSkGMQMpATECKREhIgdZISMpRiECKQUhBClQIQQpFSEEKTIxASkGMQEpByEMKQIhAykCIQcpBzEBKQMxASkBMQEpESEiB1khIylHIQEpBSEEKU4hBikUIQUpMjEBKQMxAykJIQspAiEDKQIhBikIMQEpBDECKREhIgdZISMpRyEBKQUhBClQIQMpFSEFKTMxASkBMQIpBTEBKQchCSkCIQMpAiEEKQoxASkFMQIpECEiB1khIylHIQEpBCEFKVEhASkWIQUpMzECKQUxAikJIQgpAiEEKQEhAikLMQEpBzECKQ8hIgdZISMpRiECKQQhBClpIQQpNDEDKQMxAikOIQQpAiEDKQ8xASkJMQQpCiEjB1khIylMIQQpaCEFKTQxASkCMQMpKDEBKRMhJwdZISMpTCEEKWghBSkzMQEpAjEEKScxASkSISkHWSEjKUwhBCloIQUpMzEBKQIxASkDMQIpJDECKRIhKQdZISQpSyEEKWchBSkzMQEpCTEEKQMxAikaMQIpFCEoB1khIylLIQUpZyEFKTYxASkRMQQpEzEBKRYhKAdZISQpSyEEKWYhBSk3MQEpFTEDKQ4xAikYIScHWSEjKUYhASkFIQQpSAcCKRwhBSkYBwkpFjEBKRgxAykKMQEpGyEmB1khIylGIQEpAgcLKTMHAykOBwYpGCEEKRYHDCkxMQMpJSElB1khIylGIQEpAgcNKS4HCCkBBwcpAgcLKRMhBikVBw0pWSEBKQIhIgdZISQpRSEBKQIHDikrBwopAQcHKQIHDSkSIQUpEwcPKVwhIgdZISMpRiEBKQIHDykpBwspAQcHKQIHDikOBwEpAiEEKRMHEClcISIHWSEkKUgHECkXBwYpCQcNKQEHBykCBw8pCwcHIQIpEgcRKVwhIgdZISMpRSEBKQMHEikTBw0pAwcOKQEHBykCBxApCAcKIQEpEAcTKVwhIgdZISMpRSEBKQMHEykQByApAQcHKQIHESkEBw8pCgcYKVwhIgdZISMpRSEBKQMHFSkMByIpAQcHKQIHEikCBzMpWiEjB1khJClDIQIpAwcXKQcHJSkBBwcpAgdIKVohIgdZISMpRSEBKQMHQykBB1IpWSEiB1khIylEIQIpAwdDKQEHUilZISIHWSEjKUkHlylYISIHWSEjKUYhASkCB5kpViEiB1khIylGIQEpAgeaKVUhIgdZISQpRSEBKQIHmylUISIHWSEjKUYhASkCB5wpUyEiB1khIylGIQEpAgedKVIhIgdZISMpRiEBKQIHnilRISIHWSEkKUUhASkCB58pUCEiB1khIylGIQEpAgegKU8hIgdZISMpRiECKQEHoSlOISIHWSEjKUchASkBB6MpFAcDKSEHBCkQISIHWSEjKUYhAwelKQUHCSkBBwcpHwcMKQkhIgdZISMpRyEBKQEHvSkcBw4pCCEiB1khIylGIQIpAQfAKRAHGSkGIRMHBCELB1khIylHIQEpAQfGKQcHHykCIQIHASEEBxUhBwdZISMpRiECKQEH/wdrISMpRyEBKQEH/wdrISQpSAf/B2shIylIIQEH/wdrISQpRyEBB/8HayEjKUghAQf/B2shJClHIQEH/wdrISMpSCEBB/8HayEjKUghAQf/B2shIylJB/8HayEkKUgH/wdrIQsHBCEUKQ0HCykwB/8HfiESKQkHECkgBwEpBwf/B4YhDykHBxQpHQf/B5MhDCkFBxgpBwcFKQUH/wejIQYpAgf/B/8H/wf/B/8H/wf/B/8H/wf/B65A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9APEgCQP9A1EgFQP9A0UgMQP9AykgOQP9Aw0gFwANIDUD/QMBIBsAESA9A/0CbSAFAIkgGwARIDcADQP9Al0gGQB9ICMADSA3ABED/QJVICEAeSBjABEgBQP9Ak0gKQB1IGcACSAZA/0CISANAAkgNQBtIJUD/QIRIFEAaSCZA/0B6SARABEgVQBpIJ0D/QHdIIEAZSAPAAUgjQP9AdkghQBpIAcAESCBA/0B2SCJAGkgBwARIIED/QHVII0AaSAHABEggQP9AU0gCQCBII0AbSAHAAkgVwAFIBcACSARA/0BGSAhAAUgHQB9IJEAaSBjAAUgEwARIA0D/QENIFEAdSCZAGUgdwARIA0D/QEJIFkAdSCZAGEgewAJIBED/QEFIGkAaSCZAEUgqQG5IAkDRSB9AFUgmQApIDkABSBPAAUgOQGBIBEAISAVAz0ghQBRIJkAESA1ACcACSB5AXEgMQARIB0DOSCJAE0gxQBDAAkgWwARIAUBdSA9AAUgKQMtII0ASSCtAFsADSBbABEBdSB9AwkgoQBFIJ0AbwANIFsADQF5IIUC9SCtAEEgoQBpIG8ABSAFAXUgiQLxIK0ARSChAGkgeQFxII0C7SCtAEUgpQBlIGkACSANAW0gkQLpIK0ARSCpAF0gVwAFIBUADSARAWEgmQLhILEAOSC1AGEgJwANIB8ADSARABUgDQFdIJ0C3SCxACUgyQBhICMAESAbABUgDQAZIBEBUSChAt0grQARIDEAFSCZAGkgHwARIB8ADSANACUgDQFNIKUC1SDZAC0glQB1IBsADSAjAAUgEQApIA0BSSClAtEgyQBFII0AfSA9AAkgDQAxIBEAhSARAK0gqQLNILEAXSCJAIkgLQBVIA0AXSA5AKkgqQLJILUAXSCFAJ0gGQBdIBEAUSBBAKkgqQLFILEAYSCFAJ0gCQB1IA0ATSBFAKkgqQLBILEAZSB9AKEgCQB5IA0ASSBJAKkgqQLBIK0AbSB1AJ0gCQCBIBEAPSBNAK0gpQLBILEAeSBhAKEgCQCJIA0AOSBRAKkgqQLBIK0AgSBZAKEgCQCNIBEAMSBZAKEgqQLFIKkAjSBJAKUgCQCVIA0ALSBdAJkgrQLJIKUAjSBJAKUgCQCZIA0AKSBhAJEgrQLRIKEAkSBFAKEgCQChIBEAHSBbAA0gBQCNIKkC2SCdAJEgRQChIAkAqSANABUgWwARIAkAgSCtAuEglQCZID0ApSAJAK0gEQAJIGMADSARAGkgtQL1IIkAnSA1AKkgCQC1IJUAUSAhAAkglQMFIIEAnSAdAAkgDQCpIAkAvSCVAEEgHQAZIJEDCSCBAKUgCQDJIAkAuSCZADEgIQApII0DCSCBAXUgCQCxIKEAISAhADkgjQMJIIEBdSAJAK0goQAVICEASSCJAw0ghQFxIAkAqSClAAUgIQBZIIEDFSCFAW0gCQCtILkAbSB1Ax0ghQFtIAkAqSCxAH0gbQMlIH0BcSAJAKkgpQCNIGkDLSB1AXEgCQCpIKkAjSBlAz0gWQF9IAkAqSCtAI0gXQNFID0BkSAJAK0gsQCNIFUDTSAxAZkgCQCtILEAjSBVA0kgIQGtIAkAqSC1AJEgTQNNIAkBxSAJAKkgtQCZIAUAESAtA1EgCQG1IBUAqSC5ALEgJQNVIAkBsSAZAKkgtQC5IB0DWSAJAakgIQCpILUAwSARA1kgDQGBIE0AqSCxAMEgCQNhIAkBfSBVAK0grQDBIAkDYSAJAXUgYQClILEAwSAJA2EgCQFtIGkAmSAVAAkgLwAZIF0AwSAJA2EgCQFpIHUAiSAVABUgJwAhIF0AvSAJA10gDQFlIIUAcSAVACEgKwAZIGEAvSAJA10gCQFpIIkAZSAVACkgKwARIGkAvSAJA10gCQFlIJEAVSAVADUgLwANIGUAwSAJA10gCQDhIBEAdSCVAEkgFQBBIJkAwSAJAzEgCQAlIAkA3SAVAHUgmQA5IBUATSCVAMUgDQMlIBkAGSANAN0gGQBxIKEAKSAVAFkgkQDJIAkDJSAhABEgCQDhICEAZSCtABUgFQBpIIkAzSAJAyEgKQANIAkA4SAhAGUgsQAJIBUAdSBNABEgJQDRIAkDISAxAAUgCQDdICUAYSDFAIkgHQAVIBEAHSAZANUgCQMdIEEA3SAhAGEgwQD5IAUA3SAJAxkgRQDdIB0AZSDBAdkgCQMNIFEBXSDFAdUgCQMJIHEBRSDJAc0gCQMFIHkBQSDNAckgCQMFIH0BQSDJAakgEQARIAkDBSCJATkgBwANILkBoSA5AvUgnQEvAA0gvQENIBUAeSBdAtUgoQEvAAkgvQEJIB0AcSBlAtEgpQEtIL0BESAZAG0gbQLNIKUBKSDBAREgHQBdIHkCySCpASkgOwAJIH0BFSAZAFkggQLFIK0BJSA/AAkgHwAJIFEBHSARAF0ghQLFIKkBJSBnAAkgTQElIA0AWSCJAsEgrQElILEBkSCJAsEgrQElIK0BmSCFAsEgrQEhILEBmSCJAr0grQEhIK0BnSCVArEgrQEhIK0BoSCZAq0gpQEpIKkBoSCdAqkgpQEpIKUBpSCdAqkgpQEpIKEBrSCdAqUgpQEpIJkBtSCdAqkgnQEtIJUBuSChAq0glQEtIJEBuSCpAq0gkQEtII0BvSCtAqkgkQEpII0BwSCxAqUgkQElIA0ABSCBAcEgtQKhIJEBHSARAA0gdQHFILkCoSCNAR0gDQAZIG0BySC5Ap0gjQEdIA0AJSBhAckgvQKdIIUBISANAC0gJQARICUBzSC9Ap0giQEZIA0ANSAZAB0gHQHNIMECnSB5AAkgDQENIBEAQSAJACkgEQHVIMECoSB1AA0gDQEFIA0AeSAJAd0gwQKlIG0AFSANAP0gDQCBIAkB1SDFAqkgSQAVIAkAHSANAPUgDQCFIAkB1SDFAq0gQQBBIA0A7SANAIkgCQHZIMECsSA5AE0gDQDhIA0AjSAJAdkgvQK1IDUAVSANANUgEQCRIAkB2SC5Ar0gLQBdIA0AMSAZAIUgDQCZIAkB3SClAtEgHQBtIA0AISAtAHkgDQCdIAkB3SCVA20gDQAZIDkAHSAFAE0gDQChIAkB3SCRA3UgDQARIEUACSAZAEEgDQClIAkB3SCNA30gDQANIGkANSARAKkgCQHdII0DhSANAAUgbQAtIA0AsSAJAd0gjQOJIJUADSANALkgCQHZIIkDkSCVAAUgDQC9IAkAfSANAVUgfQOdIJ0AwSAJAHUgHQFNIBUAFSBFA7EglQDFIAkAcSAlAUUgDQAlID0DtSCRAMkgCQBxICEBRSANAC0gNQO1IJkAxSAJAHUgHQFBIA0AOSApA7kgmQDFIAkAeSAZAT0gDQP9AB0goQBJIBEAaSAJAHkgFQE9IA0D/QAhIKEAQSAdAGUgCQB9IBEBOSANA/0AISCpADkgIQBlIAkBwSANA/0AJSCpADkgHQBtIAkBuSANA/0AKSCtADUgHQBtIAkBtSANA/0AMSCpADkgGQBtIAkBsSANA/0ANSCpAD0gFQBtIAkBrSANA/0APSCpAD0gDQBxIAkBMSARAGkgDQP9AEEgrQC1IAkBLSAdAF0gDQP9AEUgsQCxIAkBJSApAFUgDQP9AEkgtQCtIAkBFSA9AE0gDQP9AEkguQCtIAkBDSBRAD0gDQP9AEkgwQCpIAkBCSBxAB0gDQP9AEkgxQCtIAkBASCFAAkgDQP9AE0gxQCtIAkBASCVA/0ATSDFALEgCQEBIJED/QBRIMEAtSAJAQEgjQP9AFkguQC5IAkBASCNA/0AWSC1AL0gCQEBII0D/QBZILEAwSAJAQUgiQP9AF0grQDBIAkBBSCNA/0AWSCpAMUgCQEFIJUD/QBRIKkAxSAJAQUgnQP9AE0goQDJIAkBBSChA/0ATSCZANEgCQEBIKED/QBVIHUA7SAJAQEgpQP9AFUgaQDhIBEABSAJAQEgpQP9AFkgYQDZICkA/SCpA/0AWSBhAM0gRQDtIKkD/QBdIFkAzSBRAOEgrQP9AF0gVQDNIFkA2SCxA/0AXSBRANEgXQDVILUD/QBdIEkA1SBhAM0guQP9AGEgRQDVIIEAqSDBA/0AeSAlANkggQCpIMUD/QB1ICEA3SCFAKUgxQP9AHUgCQAJIA0A4SCFAJ0gzQP9AHEgCQD9IIEAjSDdA/0AcSAJAP0ggQB5ICUAESC9A/0AcSAJAP0ggQBpICUAISC9A/0AcSAJAPkgiQBRICUANSC5A/0AdSAJAPUgjQBBICUARSC5A/0AcSAJAPUglQApICUAWSC1A/0AdSAJAPEgnQAVICUAaSCxA/0AeSAJAPEgwQB9IK0D/QAxIA0AQSAJAPEgsQCNIKED/QA9IBEAPSAJAPEgoQCdIIUD/QBVIBkAOSAJAPEgpQCdIIED/QBRIB0ANSAJAPEgqQClIHUD/QBVIB0ANSAJAPEgrQCtIGkD/QBVIB0ANSAJAO0gsQC1IF0D/QBdIBkANSAJAOkguQCxIEkD/QC9IAkA6SC5ALUgQQP9AMEgCQDpILkAuSA5A/0AwSAJAO0guQC9IDED/QDFIAkA7SC5AMEgKQP9AMkgCQDtILUAxSAJAAkgFQP9AM0gCQDtILUAxSAJA/0A6SAJAOUgvQDBIAkD/QDpIAkA4SDBAMUgCQP9AOkgCQDVIBkABSCxAMUgCQP9AOkgCQDNIBUAFSCtAMEgCQP9AO0gCQDBIBkAISCpAGEgFQBNIAkD/QDtIAkAuSAVADEgpQBhIBkASSAJA/0A7SAJAK0gGQBFIJUAZSAdAEEgCQP9AO0gCQCpIBUAWSBhABkgDQBtICEAPSAJAIEgCQP9ADkgCQAlIAkAnSAZAGEgXQAhIA0AaSAhAD0gCQB5IB0D/QAlIBkAHSAJAJUgFQBtIFkAKSANAGUgHQA9IAkAeSAhA/0AISAhABkgCQCJIBkAeSBNADUgDQBhIBUARSAJAH0gHQP9ACEgKQAJIBEAgSAVAIUgRQBBIA0AZSAJAEkgCQB9IBkD/QAhIEkACSAZAFEgGQCNID0ATSANAK0gCQCFIBUD/QAdIHUAQSAVAJ0gNQBVIA0AqSAJAIUgFQP9AB0geQAxIBkAqSANAIEgDQChIAkD/QCxIIEAJSAVAUUgDQCZIAkD/QC1IIUAFSAZAVEgDQCVIAkD/QC1IIUADSAVAWEgDQCRIAkD/QCxIKEBbSANAIkgCQP9ALEgmQF9IA0AcSApA/0ApSCRAYkgDQBpIDED/QCdII0BlSANAGEgOQP9AJkgjQGdIA0AVSA9A/0AmSCNAaEgDQBNIEED/QCZIJEBoSANACUgFQANIEkD/QCZIJEBoSANAB0gbQP9AJkgkQGlIA0AGSBtA/0AmSCRAakgDQARIHUD/QCVIJEBrSANAAkgfQP9AI0gkQG1IJED/QCJII0BtSCZA/0AhSCNAJ0gGQD9IJ0D/QCJIIUAnSAdAPkgoQP9AI0ggQCdIB0A+SChA/0AlSB5AJ0gHQD5IJ0D/QCdIHUAnSAdAPkgnQP9AKEgbQClIBUA/SCdA/0AoSBpAK0gDQD9IKED/QClIF0BvSChA/0ApSBZAcEgpQP9AKEgSQHNILED/QCdIEEB0SC1A+EgCQCtIEEB0SC1A9UgHQCpIDkB1SC5A80gIQCpIDkB1SC5A80gIQCtIDEB2SC5A9EgHQCxIC0B1SC9A9UgFQDRIAkB3SC9A9UgFQKxIMED3SANArEgwQP9ApkgwQP9Ap0gwQP9Ak0gCQBJIMED/QJJIBUAQSC9A/0CTSAZAEEgtQP9Ak0gHQBJIKkD/QJVIBkAVSCdA/0CVSAZAFkglQP9AlkgEQBlIJED/QJdIAUAcSCNA/0C1SCJA/0C+SBlA/0C/SBdA/0DCSBRA/0DESBBA/0DISAxA/0DMSApA/0DPSAhA/0DQSAZA/0DSSANA/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0D/QP9A/0B1';
  const raw = typeof Buffer !== 'undefined' ? Buffer.from(B64, 'base64') : Uint8Array.from(atob(B64), (ch) => ch.charCodeAt(0));
  const G = new Uint8Array(NX * NZ); for (let i = 0, p = 0; i < raw.length; i += 2) { G.fill(raw[i], p, p + raw[i + 1]); p += raw[i + 1]; }
  const B2R = [0, 0, 300, -300, -600, -900, 1200, 1200];
  const CITY = [{"id": "a", "reg": 0, "x": 0, "z": 0, "h": 58, "name": "Vila Aurora", "safe": 1, "fence": 0, "sp": [6, -15]}, {"id": "v", "reg": -600, "x": -274, "z": 206, "h": 40, "name": "Forte de Vulcânia", "safe": 1, "fence": 0, "sp": [-274, 206]}, {"id": "n", "reg": -300, "x": 300, "z": 170, "h": 40, "name": "Vila da Nevasca", "safe": 1, "fence": 0, "sp": [300, 170]}, {"id": "s", "reg": 300, "x": -360, "z": -150, "h": 40, "name": "Oásis de Solara", "safe": 1, "fence": 0, "sp": [-360, -150]}, {"id": "m", "reg": -900, "x": 318, "z": -96, "h": 44, "name": "Cidade das Máquinas", "safe": 0, "fence": 0, "sp": [318, -96]}, {"id": "p", "reg": 1200, "x": -118, "z": -250, "h": 22, "name": "Vila da Maré", "safe": 1, "fence": 1, "sp": [-118, -250]}, {"id": "u", "reg": 1500, "x": -22, "z": -972, "h": 24, "name": "Porto Cinzento", "safe": 1, "fence": 1, "sp": [-22, -969]}, {"id": "c", "reg": 2100, "x": 0, "z": -1150, "h": 24, "name": "Porto dos Ventos", "safe": 1, "fence": 0, "sp": [0, -1158]}];
  const cell = (x, z) => { const c = Math.floor((x - X0) / CS), r = Math.floor((Z1 - z) / CS); return (c < 0 || r < 0 || c >= NX || r >= NZ) ? -1 : r * NX + c; };
  const code = (x, z) => { const i = cell(Math.max(X0, Math.min(X1 - .01, x)), Math.max(Z0 + .01, Math.min(Z1, z))); return i < 0 ? 0 : G[i]; };
  const regOfCode = (g) => (g & 64) ? 2100 : (g & 32) ? 1500 : (B2R[g & 7] ?? 0);   /* v4.8: marca 64 = Arquipélago Celeste (região 2100) */   /* v3.4: marca 32 = Terras Mortas (região 1500) */
  const regAt = (x, z) => x > 2600 ? 3000 : x > 1650 ? 1800 : x > 450 ? 600 : regOfCode(code(x, z || 0));
  const walk = (x, z) => { const i = cell(x, z); return i >= 0 && !!(G[i] & 8); };
  /** v3.0.3: tem lava (marca 16 da grade) a menos de r metros? */
  const lavaNear = (x, z, r) => { r = r || 1.2; for (let dx = -r; dx <= r + 1e-6; dx += 1) for (let dz = -r; dz <= r + 1e-6; dz += 1) { if (dx * dx + dz * dz > r * r) continue; const i = cell(x + dx, z + dz); if (i >= 0 && (G[i] & 16)) return true; } return false; };
  const cityAt = (x, z, pad) => { pad = pad || 0; for (const c of CITY) if (Math.abs(x - c.x) < c.h + pad && Math.abs(z - c.z) < c.h + pad) return c; return null; };
  const cityOf = (reg) => CITY.find((c) => c.reg === reg) || CITY[0];
  return { X0, X1, Z0, Z1, CS, NX, NZ, G, CITY, lavaNear, BR: [[152.44, 159.04, 161.56, 154.96], [-203.17, 114.69, -194.83, 123.31], [95.13, 96.65, 86.87, 105.35], [362.71, 39.56, 371.29, 34.44], [108.3, -41.88, 105.7, -28.12], [266.91, -42.61, 275.09, -51.39], [369.91, -40.63, 364.92, -51.55], [58.7, -71.19, 67.3, -62.81], [-311.37, -117.35, -296.85, -102.88], [275.08, -142.6, 266.92, -151.4], [85.39, -134.91, 76.61, -143.09]], cell, code, regAt, regOfCode, walk, cityAt, cityOf, B2R };
})();
R.WORLD = WORLD; R.regAt = WORLD.regAt; R.walkAt = WORLD.walk; R.cityAt = WORLD.cityAt;
/** v4.8: cidade segura para renascer/retornar — nos mapas separados (Terras Mortas 1500, Arquipélago 2100) é a cidade do próprio mapa; no resto, a mais perto (como antes) */
/** v4.8.2: ponto andável mais perto na mesma região (quem cai do Arquipélago volta para a ilha mais perto) */
R.nearWalk = (x, z, mg) => { const rg = WORLD.regAt(x, z || 0), M = mg == null ? 3 : mg; if (WORLD.walk(x, z)) return { x, z };
  for (let r = 2; r <= 160; r += 2) { const n = Math.max(8, Math.round(r * 1.6)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (WORLD.walk(px, pz) && WORLD.regAt(px, pz) === rg && !(typeof SKY !== 'undefined' && SKY.islets.some((q) => Math.hypot(q.x - px, q.z - pz) < 13)) && WORLD.walk(px + M, pz) && WORLD.walk(px - M, pz) && WORLD.walk(px, pz + M) && WORLD.walk(px, pz - M)) return { x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10 }; } }
  return null; };
R.FLY = { h: 5, spd: 1.5, reg: 2100 };   /* v4.8.7: 5 m (passa por cima dos muros das cidades) */   /* v4.8.3: voo com asas em todos os mapas (fora de calabouço e da Arena): 3,4 m de altura, +50% de velocidade • reg = mapa onde cair no vazio mata */
/** v4.8.3: dá para sobrevoar esta célula? (andável, ou baixa: rio, lago, mar, lava, cerca, vazio do Arquipélago). Marca 128 = casa, muralha, torre, morro: bloqueia o voo */
R.flyAt = (x, z) => { const i = WORLD.cell(x, z); return i >= 0 && (!!(WORLD.G[i] & 8) || !(WORLD.G[i] & 128)); };
/** pode ir de (ax,az) para (bx,bz) voando? Sobre o que não é andável não troca de região (não dá para pular a divisa entre mapas/regiões voando) */
/* v4.17.6: cercas finas na divisa interna (ex.: Vila da Maré, cujas células da cerca são marcadas com outra região) também dão para sobrevoar:
   vale se houver chão andável da MESMA região a até 2,5 m (não deixa atravessar a divisa entre regiões) */
R.flyNear = (x, z, reg) => { for (const r of [1.25, 2.5]) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (WORLD.walk(px, pz) && WORLD.regAt(px, pz) === reg) return true; } return false; };
R.flyOk = (ax, az, bx, bz, reg) => R.flyAt(bx, bz) && ((WORLD.walk(ax, az) && WORLD.walk(bx, bz)) || WORLD.regAt(bx, bz) === reg || (R.FLY_MAIN.has(reg) && R.FLY_MAIN.has(WORLD.regAt(bx, bz))) || (!WORLD.walk(bx, bz) && R.flyNear(bx, bz, reg)));
/* regiões do mapa principal (ligadas por terra): voando, a cerca/rio entre elas não barra; Terras Mortas, Arquipélago e o vazio continuam separados */
R.FLY_MAIN = new Set([0, 300, -300, -600, -900, 1200]);
R.townFor = (x, z) => { const rg = WORLD.regAt(x, z || 0), L = WORLD.CITY.filter((c) => c.safe), SEP = [1500, 2100], pool = SEP.includes(rg) ? L.filter((c) => c.reg === rg) : L.filter((c) => !SEP.includes(c.reg));
  let b = null, bd = 1e18; for (const c of (pool.length ? pool : L)) { const d = Math.hypot(c.sp[0] - x, c.sp[1] - z); if (d < bd) { bd = d; b = c; } } return { x: b.sp[0], z: b.sp[1], name: b.name }; };

/* ====================== v3.0.0: PRAIA — LITORAL DA MARÉ (Nv 170+) ====================== */
Object.assign(MT, {
  b_cara: mcMob('aranha', { n: 'Caranguejo Couraçado', lv: [170, 174], tint: '#e0603a', eva: .1, spd: 3.2, h: 2.2 }),
  b_pir: mcMob('esqueleto', { n: 'Pirata Afogado', lv: [174, 178], tint: '#3e8f86', spd: 3.1, h: 2.9 }),
  b_ser: mcMob('cobra', { n: 'Serpente das Marés', lv: [178, 182], tint: '#2aa8b8', sc: 1.35, rng: 2.8, spd: 3.6, h: 2.3 }),
  b_sapo: mcMob('orc', { n: 'Sapo-Recife', lv: [182, 186], tint: '#e8783a', spd: 3.3, h: 2.4 }),
  b_gol: mcMob('golem', { n: 'Golem de Coral', lv: [186, 190], tint: '#ff7f8f', spd: 2.3, rng: 2.8, atkInt: 1800, h: 4 }),
  b_sac: mcMob('sacerdote', { n: 'Sacerdotisa Abissal', lv: [190, 195], tint: '#2a6a9a', rng: 6, atkInt: 2200, spd: 3, h: 3 }),
  b_boss1: mcBoss('esqueleto', { n: 'Capitão Barba-Coral', lv: [192, 192], sc: 1.9, tint: '#c84a3a', h: 5.5 }),
  b_boss2: mcBoss('cobra', { n: 'Leviatã Jovem', lv: [198, 198], sc: 2.4, tint: '#1a5a8a', rng: 5, h: 5 })
});
Object.assign(OG, {
  b_cara: { sf: 'da Carapaça', col: '#e0603a', col2: '#3a1208', el: 'ice', ft: 'spikes', vset: 2 },
  b_pir: { sf: 'do Afogado', col: '#3e8f86', col2: '#0a2a26', el: 'soul', ft: 'skull', vset: 2 },
  b_ser: { sf: 'das Marés', col: '#2aa8b8', col2: '#08303a', el: 'ice', ft: 'stinger', vset: 2 },
  b_sapo: { sf: 'do Recife', col: '#e8783a', col2: '#3a1a08', el: 'poison', ft: 'eyes', vset: 2 },
  b_gol: { sf: 'de Coral', col: '#ff7f8f', col2: '#4a1a20', el: 'ice', ft: 'rock', vset: 2 },
  b_sac: { sf: 'Abissal', col: '#2a6a9a', col2: '#08182a', el: 'ice', ft: 'crown', vset: 2 },
  b_boss1: { sf: 'do Capitão Barba-Coral', col: '#c84a3a', col2: '#2a0a08', el: 'ice', ft: 'skull', vset: 2 },
  b_boss2: { sf: 'do Leviatã', col: '#1a5a8a', col2: '#020a1a', el: 'ice', ft: 'crown', vset: 2 } });
/* v3.1.5: a praia dava XP demais — monstros e chefes do Litoral da Maré dão 40% menos XP (×0,6) */
const PRAIA_XP = 0.6;
for (const k of ['b_cara', 'b_pir', 'b_ser', 'b_sapo', 'b_gol', 'b_sac', 'b_boss1', 'b_boss2']) MT[k].xp = Math.round(MT[k].xp * PRAIA_XP);
for (const k in MT) MT[k].id = k;
Object.assign(QNAME, { b_cara: 'caranguejos couraçados', b_pir: 'piratas afogados', b_ser: 'serpentes das marés', b_sapo: 'sapos-recife', b_gol: 'golens de coral', b_sac: 'sacerdotisas abissais',
  b_boss1: 'Capitão Barba-Coral', b_boss2: 'Leviatã Jovem' });
NPCS.push(
  { id: 'portal_p', name: '🌊 Portal para a Vila da Maré', icon: '🌊', x: 0, z: 0, col: '#2ab8e0', tabs: [], greet: '', portal: { name: 'Vila da Maré', lvl: 0, to: { x: 0, z: 0 } } },
  { id: 'portal_q', name: '🌀 Portal para a Vila Aurora', icon: '🌀', x: 0, z: 0, col: '#ffcf6b', tabs: [], greet: '', portal: { name: 'Vila Aurora', lvl: 0, to: { x: 0, z: 0 } } },
  { id: 'mare_chefe', name: 'Iara, a Guardiã da Maré', icon: '🌊', x: 0, z: 0, col: '#2a7a9a', tabs: ['missoes'], greet: 'O mar devolveu à praia tudo o que engoliu em mil anos — e nem tudo voltou morto. Só os mais fortes aguentam a areia daqui (Nv 170+).', hat: '#e8d8a8' },
  { id: 'mare_pesc', name: 'Pescador Joca', icon: '🎣', x: 0, z: 0, col: '#c8a04a', tabs: ['missoes'], greet: 'Trinta anos de rede e nunca vi a maré assim. Os bichos saem da água com fome. Me ajuda?', hat: '#e8c870' },
  { id: 'mare_merc', name: 'Marisa, a Mercadora do Cais', icon: '💰', x: 0, z: 0, col: '#2a8a7a', tabs: ['comprar', 'vender'], greet: 'Poções boas, peixe fresco e nenhuma pergunta. O que vai ser?', hat: '#f0e0b0', shop: 'gelo' },
  { id: 'mare_ferr', name: 'Ferreiro Âncora', icon: '🔨', x: 0, z: 0, col: '#4a5a6a', tabs: ['forja', 'aprimorar', 'quebrar','caminho'], greet: 'Sal come o ferro. Mas não o meu.', hat: '#2a3440', smith: true },
  { id: 'guarda_mare', name: 'Vigia do Farol', icon: '🗝️', x: 0, z: 0, col: '#3a6a8a', tabs: ['dungeon'], greet: 'Dois lugares o mar não devolve: o Naufrágio do Leviatã e a Gruta das Marés. Vendo o ingresso; o resto é com você.', hat: '#d4a62a' },
  { id: 'bau5', name: 'Baú do Aventureiro', icon: '📦', x: 0, z: 0, col: '#8a6a43', tabs: ['bau'], greet: 'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.', chest: true },
  { id: 'dg_naufragio', name: '⚓ Naufrágio do Leviatã (Nv 172+)', icon: '⚓', x: 0, z: 0, col: '#2a7aa8', tabs: [], greet: '', dungeon: 'naufragio' },
  { id: 'dg_gruta', name: '🐚 Gruta das Marés (Nv 186+)', icon: '🐚', x: 0, z: 0, col: '#3ab8b0', tabs: [], greet: '', dungeon: 'gruta' });
{ const BQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    BQ('mrc1', 'mare_chefe', 'Garras na Areia', 'Os caranguejos couraçados tomaram o baixio a oeste da vila. Elimine 30.', 'b_cara', 30, 170, E('boots', 172, 3)),
    BQ('mrc2', 'mare_chefe', 'Tripulação sem Navio', 'Piratas afogados saem do cemitério de navios toda noite. Elimine 30.', 'b_pir', 30, 174, { sp: 1 }),
    BQ('mrc3', 'mare_chefe', 'O Capitão Barba-Coral', 'O capitão deles ainda dá ordens. Derrube-o no Convés do Capitão.', 'b_boss1', 1, 178, { ...E('armor', 180, 3), sp: 2 }),
    BQ('mrc4', 'mare_chefe', 'O Naufrágio', 'Tudo começou no Naufrágio do Leviatã. Desça até o fundo e derrote o Leviatã Ancestral.', 'dg_wboss', 1, 182, { sp: 2 }),
    BQ('mrc5', 'mare_chefe', 'Coral Vivo', 'O coral ganhou braços e pernas. Elimine 30 golens de coral.', 'b_gol', 30, 188, E('weapon', 190, 3)),
    BQ('mrc6', 'mare_chefe', 'A Rainha das Marés', 'Na Gruta das Marés mora quem manda no mar. Derrote a Rainha das Marés.', 'dg_gboss', 1, 194, { sp: 3 }),
    BQ('mrc7', 'mare_chefe', 'O Leviatã Jovem', 'O filhote do Leviatã já é maior que um navio. Enfrente-o na fossa a leste.', 'b_boss2', 1, 198, { ...E('helmet', 199, 3), sp: 3 }),
    BQ('mrp1', 'mare_pesc', 'Rede Rasgada', 'Os caranguejos cortaram minhas redes. Elimine 45 deles.', 'b_cara', 45, 172, { sp: 1 }),
    BQ('mrp2', 'mare_pesc', 'Enseada Perigosa', 'Serpentes das marés na enseada a oeste. Elimine 30.', 'b_ser', 30, 178, E('ring', 180, 3)),
    BQ('mrp3', 'mare_pesc', 'Coaxar no Recife', 'Os sapos-recife envenenam a água. Elimine 30.', 'b_sapo', 30, 182, { sp: 1 }),
    BQ('mrp4', 'mare_pesc', 'Mais Serpentes', 'Elas voltaram em dobro. Elimine mais 45 serpentes das marés.', 'b_ser', 45, 184, E('helmet', 185, 3)),
    BQ('mrp5', 'mare_pesc', 'Altar Afogado', 'As sacerdotisas abissais rezam para o fundo do mar. Interrompa-as: elimine 30.', 'b_sac', 30, 192, E('armor', 194, 3)),
    BQ('mrp6', 'mare_pesc', 'Silêncio no Altar', 'Ainda há cantos vindos do altar. Elimine mais 45 sacerdotisas.', 'b_sac', 45, 196, { sp: 2 }),
    /* ---- v4.1: missões de endgame da Vila da Maré (Nv 200–220) — 5 de Iara e 5 do Joca; exigem nível rec−2 (BQ) ---- */
    BQ('mrc8', 'mare_chefe', 'A Maré Não Baixa', 'O coral voltou a crescer, mais duro que antes. Quebre 40 golens de coral.', 'b_gol', 40, 200, E('ring', 201, 3)),
    BQ('mrc9', 'mare_chefe', 'A Vingança do Capitão', 'Barba-Coral voltou do fundo e jura vingança. Derrube-o de novo no Convés do Capitão.', 'b_boss1', 1, 205, { ...E('weapon', 206, 3), sp: 3 }),
    BQ('mrc10', 'mare_chefe', 'Lamento da Fossa', 'A fossa a leste geme à noite. O Leviatã Jovem cresceu: enfrente-o outra vez.', 'b_boss2', 1, 210, { ...E('armor', 211, 3), sp: 3 }),
    BQ('mrc11', 'mare_chefe', 'A Rainha Retorna', 'A Rainha das Marés reergueu o trono na Gruta. Derrote-a de uma vez por todas.', 'dg_gboss', 1, 215, { ...E('helmet', 216, 3), sp: 3 }),
    BQ('mrc12', 'mare_chefe', 'O Fim do Naufrágio', 'O Leviatã Ancestral ainda dorme no casco afundado. Desça e encerre a maldição da Vila.', 'dg_wboss', 1, 220, { ...E('weapon', 221, 3), sp: 3 }),
    BQ('mrp7', 'mare_pesc', 'Redes Novas, Problemas Velhos', 'Comprei redes novas e os caranguejos já rasgaram todas. Elimine 60 deles.', 'b_cara', 60, 202, { sp: 1 }),
    BQ('mrp8', 'mare_pesc', 'Piratas na Enseada', 'A tripulação afogada está de volta à enseada. Elimine 50 piratas.', 'b_pir', 50, 207, E('boots', 208, 3)),
    BQ('mrp9', 'mare_pesc', 'Serpentes do Recife', 'As serpentes entopem o recife e nada mais pesca por lá. Elimine 60.', 'b_ser', 60, 212, { sp: 2 }),
    BQ('mrp10', 'mare_pesc', 'Coaxar Sem Fim', 'Os sapos-recife não calam nem de madrugada. Elimine 60 deles.', 'b_sapo', 60, 217, E('ring', 218, 3)),
    BQ('mrp11', 'mare_pesc', 'O Último Canto', 'Se as sacerdotisas calarem, o mar sossega. Elimine 60 sacerdotisas abissais.', 'b_sac', 60, 219, { ...E('armor', 220, 3), sp: 3 })); }

/* ---- v3.0.0: calabouços da praia — quebra-cabeças e mecânicas novas: maré alta (plataformas), sinos (acende-apaga),
   conchas da memória (sequência), espelhos de luz (raio refletido), placas de pressão; chefes com redemoinho e onda ---- */
Object.assign(MT, {
  dg_wa: dg2m('b_pir', [172, 174], { h: 1, a: 1, d: 1 }, { n: 'Marujo Afogado' }),
  dg_wb: dg2m('b_cara', [173, 175], { h: 1.1, a: 1, d: 1.2 }, { n: 'Caranguejo-Ermitão' }),
  dg_wc: dg2m('b_ser', [174, 176], { h: .85, a: 1.1, d: .85 }, { n: 'Enguia Elétrica', tint: '#7ad0ff' }),
  dg_wd: dg2m('b_sapo', [175, 177], { h: 1.2, a: 1.1, d: 1.1, x: 1.2 }, { n: 'Sapo do Porão' }),
  dg_wm1: dg2b('b_boss1', 177, { h: 10, a: 1.45, d: 1.5, xd: 8 }, { n: 'Contramestre Craca', model: 'esqueleto', sc: 1.6, tint: '#8a6a4a' }),
  dg_wm2: dg2b('b_sac', 180, { h: 12, a: 1.5, d: 1.5, xd: 6.5 }, { n: 'Sereia Sombria', model: 'sacerdote', sc: 1.6, rng: 6, tint: '#4a3a8a' }),
  dg_wboss: dg2b('b_boss2', 184, { h: 24, a: 1.85, d: 1.7, xd: 4.2 }, { n: 'Leviatã Ancestral', model: 'cobra', sc: 3.0, rng: 5.5, tint: '#0a3a6a' }),
  dg_ga: dg2m('b_cara', [186, 188], { h: 1, a: 1, d: 1.1 }, { n: 'Caranguejo de Cristal', tint: '#8fe8ff' }),
  dg_gb: dg2m('b_gol', [187, 189], { h: 1.25, a: 1.05, d: 1.25, x: 1.2 }, { n: 'Golem de Coral Jovem' }),
  dg_gc: dg2m('b_sac', [188, 190], { h: .85, a: 1.1, d: .85 }, { n: 'Medusa Abissal', tint: '#c87aff' }),
  dg_gd: dg2m('b_ser', [189, 191], { h: .9, a: 1.1, d: .9 }, { n: 'Serpente Luminosa', tint: '#5affd0' }),
  dg_gm1: dg2b('b_gol', 191, { h: 10, a: 1.45, d: 1.55, xd: 8 }, { n: 'Golem de Coral Ancião', model: 'golem', sc: 1.8, tint: '#ff5a7a' }),
  dg_gm2: dg2b('b_boss2', 194, { h: 12, a: 1.5, d: 1.5, xd: 6.5 }, { n: 'Kraken Jovem', model: 'cobra', sc: 2.2, rng: 5, tint: '#7a3a9a' }),
  dg_gboss: dg2b('b_sac', 198, { h: 26, a: 1.9, d: 1.75, xd: 4.2 }, { n: 'Rainha das Marés', model: 'sacerdote', sc: 2.1, rng: 6.5, tint: '#1a8ab0' }) });
for (const [a, b] of [['dg_wa', 'b_pir'], ['dg_wb', 'b_cara'], ['dg_wc', 'b_ser'], ['dg_wd', 'b_sapo'], ['dg_wm1', 'b_boss1'], ['dg_wm2', 'b_sac'], ['dg_wboss', 'b_boss2'],
  ['dg_ga', 'b_cara'], ['dg_gb', 'b_gol'], ['dg_gc', 'b_sac'], ['dg_gd', 'b_ser'], ['dg_gm1', 'b_gol'], ['dg_gm2', 'b_boss2'], ['dg_gboss', 'b_sac']]) OG[a] = OG[b];
for (const k in MT) MT[k].id = k;
Object.assign(QNAME, { dg_wboss: 'Leviatã Ancestral', dg_gboss: 'Rainha das Marés' });
const ZO = 400;   // estes dois calabouços ficam 400 m "para cima" (z) dos da lava/magma, que usam o mesmo cx
const zr = (a) => [a[0], a[1] + ZO, a[2], a[3] + ZO];
DUNGEONS.push({ id: 'naufragio', name: 'Naufrágio do Leviatã', icon: '⚓', reg: 1200, sellReg: 1200, minLevel: 172, price: 14000000, time: 3600, ilvl: [174, 186], cx: 750, grace: 300, theme: 'ship', tixMob: .0002, tixBoss: .001,
  desc: 'O casco de um navio gigante virado no fundo da baía: maré que sobe e alaga o porão, sinos para acordar, conchas que cantam uma sequência e três chefes do mar. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
  start: { x: 750, z: 324 }, pa: [0, 322], pb: [16, 612], titles: { 1: 'Marujo do Naufrágio', 10: 'Lobo do Mar', 50: 'Caçador de Leviatãs', 100: 'Lenda do Naufrágio' },
  cm: ['dg_wm1', 'dg_wm2', 'dg_wboss'], mm: ['dg_wa', 'dg_wb', 'dg_wc', 'dg_wd'],
  rooms: [[-12, -80, 12, -58, 0], [-4, -58, 4, -50, 1], [-24, -50, 24, -16, 1], [-4, -16, 4, -10, 2], [-20, -10, 20, 14, 2], [-4, 14, 4, 20, 3], [-16, 20, 16, 46, 3], [-4, 46, 4, 52, 4], [-20, 52, 20, 78, 4],
    [-4, 78, 4, 84, 5], [-18, 84, 18, 110, 5], [-4, 110, 4, 116, 6], [-18, 116, 18, 144, 6], [-4, 144, 4, 150, 7], [-16, 150, 16, 174, 7], [-4, 174, 4, 180, 8], [-24, 180, 24, 216, 8]].map((r) => ({ b: zr(r), open: r[4] })),
  objs: [{ id: 'wb1', kind: 'bell', at: [-12, 2 + ZO], name: 'Sino de Proa', sym: '🔔', col: '#ffd24a' }, { id: 'wb2', kind: 'bell', at: [-6, 8 + ZO], name: 'Sino do Mastro', sym: '🔔', col: '#ffd24a' }, { id: 'wb3', kind: 'bell', at: [0, 10 + ZO], name: 'Sino do Capitão', sym: '🔔', col: '#ffd24a' },
    { id: 'wb4', kind: 'bell', at: [6, 8 + ZO], name: 'Sino da Âncora', sym: '🔔', col: '#ffd24a' }, { id: 'wb5', kind: 'bell', at: [12, 2 + ZO], name: 'Sino de Popa', sym: '🔔', col: '#ffd24a' },
    { id: 'ws1', kind: 'shell', at: [-12, 60 + ZO], name: 'Concha Rosa', sym: '🐚', col: '#ff8ab0' }, { id: 'ws2', kind: 'shell', at: [12, 60 + ZO], name: 'Concha Azul', sym: '🐚', col: '#6ab0ff' }, { id: 'ws3', kind: 'shell', at: [0, 66 + ZO], name: 'Concha Dourada', sym: '🐚', col: '#ffd24a' },
    { id: 'ws4', kind: 'shell', at: [-12, 72 + ZO], name: 'Concha Verde', sym: '🐚', col: '#6aff9a' }, { id: 'ws5', kind: 'shell', at: [12, 72 + ZO], name: 'Concha Roxa', sym: '🐚', col: '#c87aff' }],
  stages: [
    { k: 'kill', t: 'dg_wa', n: 22, need: 18, room: zr([-10, -78, 10, -60]), text: 'Elimine os Marujos Afogados' },
    { k: 'tide', room: zr([-24, -50, 24, -16]), plats: [[-14, -42 + ZO, 3.2], [14, -42 + ZO, 3.2], [0, -33 + ZO, 3.6], [-14, -22 + ZO, 3.2], [14, -22 + ZO, 3.2]], count: 5, every: 10000, warn: 3500, mult: 2.2,
      spawn: { every: 7000, t: ['dg_wb', 'dg_wa'], n: [2, 3], cap: 8 }, text: 'Maré alta no porão! Suba nas plataformas quando a água vier' },
    { k: 'bells', objs: ['wb1', 'wb2', 'wb3', 'wb4', 'wb5'], room: zr([-20, -10, 20, 14]), adds: { every: 20000, t: ['dg_wc'], n: [2, 3] }, text: 'Toque os sinos até que os 5 fiquem acesos (cada sino vira ele e os vizinhos)' },
    { k: 'boss', t: 'dg_wm1', at: [0, 34 + ZO], room: zr([-14, 22, 14, 44]), chest: { slot: 190, tier: 1 }, text: 'Derrote o Contramestre Craca',
      mech: { whirl: { every: 12000, r: 10, pull: 6, mult: 1.6, delay: 2000, c: '#3ab8ff', name: 'Redemoinho' }, adds: { at: [0.6, 0.3], t: 'dg_wb', n: 4 }, big: { at: [0.5], r: 8, mult: 2.4, delay: 2600, c: '#3a8aff', name: 'Âncora Arrastada' } } },
    { k: 'memory', objs: ['ws1', 'ws2', 'ws3', 'ws4', 'ws5'], rounds: [3, 4, 5], show: 900, room: zr([-20, 52, 20, 78]), fail: { r: 5, mult: 1.6, delay: 800, c: '#ff4aa8' }, text: 'Conchas da Memória: toque as conchas na ordem em que elas cantam' },
    { k: 'waves', room: zr([-16, 86, 16, 108]), text: 'Resista à tripulação fantasma', gap: 5000, list: [{ t: 'dg_wa', n: 8 }, { t: 'dg_wc', n: 6 }, { t: 'dg_wd', n: 6 }, { t: 'dg_wb', n: 6 }] },
    { k: 'boss', t: 'dg_wm2', at: [0, 130 + ZO], room: zr([-16, 118, 16, 142]), chest: { slot: 191, tier: 2 }, text: 'Derrote a Sereia Sombria',
      mech: { whirl: { every: 11000, r: 10, pull: 7, mult: 1.7, delay: 1900, c: '#8a5aff', name: 'Canto do Abismo' }, rain: { n: 3, per: 3, every: 9000, r: 3, mult: 1.25, delay: 2000, c: '#3ab8ff', name: 'Gotas Ácidas' }, adds: { at: [0.7, 0.35], t: 'dg_wc', n: 4 } } },
    { k: 'kill', t: 'dg_wd', n: 18, need: 14, room: zr([-14, 152, 14, 172]), text: 'Elimine os Sapos do Porão', hz: { every: 4200, n: 2, r: 3.2, mult: 1.2, delay: 1700, c: '#3ab8ff', name: 'Goteiras' } },
    { k: 'boss', t: 'dg_wboss', at: [0, 200 + ZO], room: zr([-22, 182, 22, 214]), chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote o Leviatã Ancestral',
      mech: { tide: { every: 15000, warn: 3500, mult: 2.4, plats: [[-16, 188 + ZO, 3.4], [16, 188 + ZO, 3.4], [-16, 210 + ZO, 3.4], [16, 210 + ZO, 3.4]] }, whirl: { every: 13000, r: 11, pull: 7, mult: 1.8, delay: 2000, c: '#1a8aff', name: 'Redemoinho Ancestral' },
        adds: { at: [0.8, 0.4], t: 'dg_wa', n: 4 }, nova: { every: 17000, r: 7.5, mult: 2, delay: 1800, c: '#3ab8ff', name: 'Rugido das Profundezas' }, enrage: 0.2 } }] });
DUNGEONS.push({ id: 'gruta', name: 'Gruta das Marés', icon: '🐚', reg: 1200, sellReg: 1200, minLevel: 186, price: 20000000, time: 3600, ilvl: [188, 200], cx: 1050, grace: 300, theme: 'reef', tixMob: .0002, tixBoss: .001,
  desc: 'Uma gruta de coral que respira com a maré: espelhos que guiam um raio de luz, placas que precisam ficar acesas juntas, conchas que cantam e a Rainha das Marés no fundo. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
  start: { x: 1050, z: 324 }, pa: [0, 322], pb: [16, 622], titles: { 1: 'Mergulhador da Gruta', 10: 'Guardião do Recife', 50: 'Senhor das Marés', 100: 'Lenda da Gruta das Marés' },
  cm: ['dg_gm1', 'dg_gm2', 'dg_gboss'], mm: ['dg_ga', 'dg_gb', 'dg_gc', 'dg_gd'],
  rooms: [[-12, -80, 12, -58, 0], [-4, -58, 4, -52, 1], [-22, -52, 22, -16, 1], [-4, -16, 4, -10, 2], [-24, -10, 24, 24, 2], [-4, 24, 4, 30, 3], [-16, 30, 16, 56, 3], [-4, 56, 4, 62, 4], [-22, 62, 22, 90, 4],
    [-4, 90, 4, 96, 5], [-20, 96, 20, 120, 5], [-4, 120, 4, 126, 6], [-18, 126, 18, 154, 6], [-4, 154, 4, 160, 7], [-18, 160, 18, 184, 7], [-4, 184, 4, 190, 8], [-24, 190, 24, 226, 8]].map((r) => ({ b: zr(r), open: r[4] })),
  objs: [{ id: 'gm1', kind: 'mirror', at: [-8, -44 + ZO], name: 'Espelho A', sym: '🪞', col: '#bff4ff' }, { id: 'gm2', kind: 'mirror', at: [0, -44 + ZO], name: 'Espelho B', sym: '🪞', col: '#bff4ff' },
    { id: 'gm3', kind: 'mirror', at: [-8, -28 + ZO], name: 'Espelho C', sym: '🪞', col: '#bff4ff' }, { id: 'gm4', kind: 'mirror', at: [8, -28 + ZO], name: 'Espelho D', sym: '🪞', col: '#bff4ff' },
    { id: 'gm5', kind: 'mirror', at: [8, -20 + ZO], name: 'Espelho E', sym: '🪞', col: '#bff4ff' }, { id: 'gm6', kind: 'mirror', at: [16, -36 + ZO], name: 'Espelho F', sym: '🪞', col: '#bff4ff' },
    { id: 'gsrc', kind: 'beamsrc', at: [-21, -44 + ZO], name: 'Cristal da Luz', sym: '💡', col: '#ffffff' }, { id: 'gtgt', kind: 'beamtgt', at: [21, -20 + ZO], name: 'Olho do Recife', sym: '👁️', col: '#5affd0' },
    { id: 'gp1', kind: 'plate', at: [-16, 68 + ZO], name: 'Placa Norte', sym: '⬜', col: '#5affd0' }, { id: 'gp2', kind: 'plate', at: [16, 68 + ZO], name: 'Placa Leste', sym: '⬜', col: '#5affd0' },
    { id: 'gp3', kind: 'plate', at: [-16, 84 + ZO], name: 'Placa Oeste', sym: '⬜', col: '#5affd0' }, { id: 'gp4', kind: 'plate', at: [16, 84 + ZO], name: 'Placa Sul', sym: '⬜', col: '#5affd0' },
    { id: 'gs1', kind: 'shell', at: [-12, 102 + ZO], name: 'Concha Rosa', sym: '🐚', col: '#ff8ab0' }, { id: 'gs2', kind: 'shell', at: [12, 102 + ZO], name: 'Concha Azul', sym: '🐚', col: '#6ab0ff' }, { id: 'gs3', kind: 'shell', at: [0, 108 + ZO], name: 'Concha Dourada', sym: '🐚', col: '#ffd24a' },
    { id: 'gs4', kind: 'shell', at: [-12, 114 + ZO], name: 'Concha Verde', sym: '🐚', col: '#6aff9a' }, { id: 'gs5', kind: 'shell', at: [12, 114 + ZO], name: 'Concha Roxa', sym: '🐚', col: '#c87aff' }, { id: 'gs6', kind: 'shell', at: [0, 100 + ZO], name: 'Concha Branca', sym: '🐚', col: '#ffffff' }],
  stages: [
    { k: 'kill', t: 'dg_ga', n: 22, need: 18, room: zr([-10, -78, 10, -60]), text: 'Elimine os Caranguejos de Cristal' },
    { k: 'mirrors', room: zr([-22, -52, 22, -16]), src: 'gsrc', tgt: 'gtgt', dir: [1, 0], objs: ['gm1', 'gm2', 'gm3', 'gm4', 'gm5', 'gm6'], adds: { every: 22000, t: ['dg_gc'], n: [2, 3] },
      text: 'Gire os espelhos para levar o raio de luz até o Olho do Recife' },
    { k: 'tide', room: zr([-24, -10, 24, 24]), plats: [[-15, -2 + ZO, 3.2], [15, -2 + ZO, 3.2], [0, 7 + ZO, 3.6], [-15, 17 + ZO, 3.2], [15, 17 + ZO, 3.2]], count: 6, every: 9000, warn: 3200, mult: 2.4,
      spawn: { every: 6500, t: ['dg_gd', 'dg_ga'], n: [2, 3], cap: 8 }, text: 'A gruta respira: suba nas pedras quando a maré subir' },
    { k: 'boss', t: 'dg_gm1', at: [0, 43 + ZO], room: zr([-14, 32, 14, 54]), chest: { slot: 190, tier: 1 }, text: 'Derrote o Golem de Coral Ancião',
      mech: { shield: { at: [0.5], t: 'dg_gb', n: 4, text: 'O Golem se fechou em coral! Derrote os Golens Jovens!' }, big: { at: [0.75, 0.25], r: 8, mult: 2.5, delay: 2600, c: '#ff5a7a', name: 'Coral Explosivo' }, whirl: { every: 13000, r: 10, pull: 6, mult: 1.6, delay: 2000, c: '#3ab8ff', name: 'Corrente' } } },
    { k: 'plates', objs: ['gp1', 'gp2', 'gp3', 'gp4'], r: 2.6, hold: 9000, room: zr([-22, 62, 22, 90]), waves: { every: 9000, t: ['dg_gb', 'dg_gc'], n: [2, 3] }, text: 'Acenda as 4 placas ao mesmo tempo (ficam acesas 20 s sozinho ou 10 s em grupo depois que você sai)' },
    { k: 'memory', objs: ['gs1', 'gs2', 'gs3', 'gs4', 'gs5', 'gs6'], rounds: [4, 5, 6], show: 800, room: zr([-20, 96, 20, 120]), fail: { r: 5, mult: 1.7, delay: 800, c: '#ff4aa8' }, text: 'Conchas da Memória: repita o canto das conchas' },
    { k: 'boss', t: 'dg_gm2', at: [0, 140 + ZO], room: zr([-16, 128, 16, 152]), chest: { slot: 191, tier: 2 }, text: 'Derrote o Kraken Jovem',
      mech: { whirl: { every: 10000, r: 11, pull: 7, mult: 1.8, delay: 1800, c: '#7a3aff', name: 'Tentáculos' }, rain: { n: 4, per: 3, every: 9000, r: 3, mult: 1.3, delay: 2000, c: '#2a1a4a', name: 'Jato de Tinta' }, adds: { at: [0.7, 0.35], t: 'dg_gd', n: 4 } } },
    { k: 'waves', room: zr([-16, 162, 16, 182]), text: 'Resista ao enxame do recife', gap: 5000, list: [{ t: 'dg_ga', n: 8 }, { t: 'dg_gc', n: 6 }, { t: 'dg_gd', n: 6 }, { t: 'dg_gb', n: 6 }] },
    { k: 'boss', t: 'dg_gboss', at: [0, 208 + ZO], room: zr([-22, 192, 22, 224]), chest: { slot: 192, tier: 3 }, final: true, text: 'Derrote a Rainha das Marés',
      mech: { tide: { every: 14000, warn: 3200, mult: 2.6, plats: [[-16, 198 + ZO, 3.4], [16, 198 + ZO, 3.4], [-16, 220 + ZO, 3.4], [16, 220 + ZO, 3.4]] }, whirl: { every: 12000, r: 11, pull: 8, mult: 1.9, delay: 1900, c: '#1a8ab0', name: 'Vórtice da Rainha' },
        shield: { at: [0.5], t: 'dg_gb', n: 5, text: 'A Rainha se cobriu de coral! Derrote os Golens!' }, adds: { at: [0.8], t: 'dg_gc', n: 4 }, nova: { every: 16000, r: 7.5, mult: 2.1, delay: 1800, c: '#5affd0', name: 'Pulso Abissal' }, enrage: 0.2 } }] });

/* ---- v3.0.0: tudo no lugar novo (NPCs nas cidades muradas, monstros pelo mapa) ---- */
{ const NP = {"ferreiro": [-21.3, -19.7], "mercador": [33.3, -19.7], "capitao": [6.0, -37.7], "mestre": [-16.9, 7.8], "leilao": [48.5, 2.4], "evento": [6.0, 27.9], "mascotes": [-4.3, 20.1], "bau": [26.3, 12.2], "elda": [-78.0, 18.0], "lyra": [49.3, -74.0], "brum": [75.5, 26.4], "anselmo": [-74.3, 50.7], "kira": [-122.8, -16.1], "torg": [100.8, -79.2], "yuki": [-93.6, -120.0], "vulkan": [115.2, 91.2], "orion": [-132.0, 124.8], "bau2": [-349.0, -140.3], "ferreira": [-376.9, -154.9], "mercador2": [-343.1, -154.9], "khalid": [-372.1, -164.6], "nadir": [-297.0, -174.4], "neferu": [-416.4, -182.1], "zafira": [-439.2, -116.4], "ibrahim": [-287.9, -109.6], "anuket": [-307.2, -250.8], "guarda_cripta": [-338.2, -135.4], "dg_cripta": [-310.9, -95.7], "dg_solar": [-319.8, -204.2], "guarda_gelo": [278.2, 184.6], "dg_cidadela": [245.3, 127.5], "dg_abismo": [354.7, 216.7], "bau3": [311.0, 179.7], "ferreiro_gelo": [283.1, 165.1], "mercador3": [316.9, 165.1], "astrid": [287.9, 155.4], "bjorn": [335.9, 113.9], "skadi": [234.9, 137.1], "hilda": [243.7, 205.6], "ingrid": [357.2, 201.9], "leif": [300.0, 88.4], "solveig": [362.7, 60.3], "odin": [310.2, 263.3], "hamid": [-364.4, -35.4], "gemas_a": [-38.4, -0.6], "gemas_s": [-371.0, -140.3], "gemas_n": [289.0, 179.7], "guilda_a": [-25.7, -35.6], "guilda_s": [-355.1, -171.8], "guilda_n": [304.9, 148.2], "arena_a": [50, -19.7], "arena_s": [-333.4, -146.4], "arena_n": [325.4, 176.1], "guarda_lava": [-290.2, 216.8], "dg_fornalha": [-328.7, 163.5], "dg_caldeira": [-219.3, 252.7], "bau4": [-264.1, 215.0], "ferreiro_lava": [-288.4, 200.6], "mercador4": [-259.6, 200.6], "gemas_v": [-283.9, 215.0], "vc_ignis": [-284.8, 191.6], "vc_pyra": [-217.3, 165.2], "vc_obsid": [-331.1, 178.4], "vc_magnus": [-330.3, 241.6], "vc_cinder": [-216.6, 237.5], "vc_vulkar": [-278.6, 120.5], "vc_ashen": [-211.1, 114.6], "vc_drakon": [-283.5, 314.6], "valen": [-38.6, -17.9], "mc_pot1": [291.2, -120], "mc_pot2": [344.8, -72], "dg_fabrica": [256.0, -96.0], "dg_nucleo": [381.5, -91.3], "vc_kessa": [-422.8, 174.8], "arauto_a": [-44, 30], "arauto_s": [-335.7, -168.0], "arauto_v": [-389.2, 209.6], "portal_a": [-16, 46], "portal_c": [16, 46], "portal_e": [-32, 46], "portal_g": [32, 46], "portal_p": [0, 46], "portal_b": [-360, -178], "portal_d": [300, 142], "portal_f": [-274, 178], "portal_q": [-110, -240], "portal_h1": [288, -130], "portal_h2": [348, -62], "mare_chefe": [-124, -258], "mare_merc": [-110, -256], "mare_pesc": [-128, -244], "mare_ferr": [-104.9, -243.6], "guarda_mare": [-118, -238], "bau5": [-104, -262], "dg_naufragio": [-188, -268], "dg_gruta": [-36.5, -239.8]}, ZP = {"0": [-82.0, -15.7, 9.6], "1": [24.2, -82.9, 10.8], "2": [84.6, 49.5, 10.8], "3": [-34.7, 83.3, 10.8], "4": [-1.0, -76.2, 4], "5": [-104.3, -32.2, 10.8], "6": [76.7, -88.3, 12.0], "7": [-72.1, -106.2, 12.0], "8": [113.8, 64.6, 12.0], "9": [-115.8, 114.0, 5], "10": [-285.5, -197.7, 10.8], "11": [-429.2, -202.5, 10.8], "12": [-446.5, -92.2, 12.0], "13": [-275.8, -83.5, 12.0], "14": [-360.0, -248.8, 12.0], "15": [-272.1, -243.9, 12.0], "16": [-466.7, -246.8, 5], "17": [-344.0, -39.8, 6.0], "18": [84.3, -62.2, 8.4], "19": [-360.0, -96.0, 8.4], "20": [365.2, 124.4, 10.8], "21": [229.2, 113.7, 10.8], "22": [228.6, 226.3, 12.0], "23": [357.2, 239.1, 12.0], "24": [291.1, 65.0, 12.0], "25": [400.5, 134.5, 12.0], "26": [203.2, 75.0, 5], "27": [193.6, 242.2, 5], "28": [317.4, 286.0, 6.0], "29": [354.0, 170.0, 8.4], "30": [125.1, 13.4, 13.2], "31": [-465.6, -142.4, 13.2], "32": [392.7, 165.9, 13.2], "33": [-225.8, 141.0, 10.8], "34": [-349.4, 156.3, 10.8], "35": [-343.5, 263.0, 12.0], "36": [-195.6, 251.6, 12.0], "37": [-279.3, 95.3, 12.0], "38": [-177.5, 166.8, 12.0], "39": [-372.8, 111.0, 5], "40": [-369.8, 261.2, 5], "41": [-263.4, 304.3, 6.0], "42": [-220.0, 206.0, 8.4], "43": [28.5, -117.8, 10.8], "44": [119.3, -111.7, 10.8], "45": [-136.3, 61.9, 10.8], "46": [64.6, 121.6, 10.8], "47": [-129.2, -64.6, 10.8], "48": [-133.0, -102.6, 4], "49": [219.2, -168.2, 12.0], "50": [222.2, -29.0, 12.0], "51": [223.0, -96.0, 12.0], "52": [315.0, -180.1, 10.8], "53": [330.2, -11.8, 10.8], "54": [405.1, -169.2, 10.8], "55": [413.0, -23.8, 10.8], "56": [403.8, -127.4, 10.8], "57": [414.9, -73.2, 10.8], "58": [179.3, -96.0, 5], "59": [408.7, -94.0, 5], "60": [252.6, -50.0, 7.2]}, WB = {"wb_a": [125.1, 13.4], "wb_s": [-465.6, -142.4], "wb_n": [392.7, 165.9]}, WAR_B = {"1": [286, -120], "2": [350, -72]};
  for (const n of NPCS) { const p = NP[n.id]; if (p) { n.x = p[0]; n.z = p[1]; } }
  ZONES.forEach((z, i) => { const p = ZP[i]; if (p) { z.x = p[0]; z.z = p[1]; z.r = p[2]; } });
  WAR.base[1] = { x: WAR_B[1][0], z: WAR_B[1][1] }; WAR.base[2] = { x: WAR_B[2][0], z: WAR_B[2][1] }; WAR.x = WORLD.cityOf(-900).x;
}

/* portais: Aurora tem um portal para cada cidade; cada cidade tem o de volta. Nenhum pede nível (dá para ir andando). */
{ const N = (id) => NPCS.find((n) => n.id === id), near = (a, b, d) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return { x: Math.round((a.x + dx / L * d) * 10) / 10, z: Math.round((a.z + dz / L * d) * 10) / 10 }; };
  const A = WORLD.cityOf(0);
  for (const [go, back, reg] of [['portal_a', 'portal_b', 300], ['portal_c', 'portal_d', -300], ['portal_e', 'portal_f', -600], ['portal_p', 'portal_q', 1200]]) {
    const g = N(go), b = N(back), C = WORLD.cityOf(reg); if (!g || !b) continue;
    g.portal.to = near(b, C, 4); g.portal.lvl = 0; b.portal.to = near(g, A, 4); b.portal.lvl = 0; b.portal.name = 'Vila Aurora';
    g.name = g.name.replace(/\s*\(Nv \d+\+\)/, ''); }
  const g = N('portal_g'), h1 = N('portal_h1'), h2 = N('portal_h2');
  if (g) { g.portal.lvl = 0; g.portal.toN = { 1: near(h1, WORLD.cityOf(-900), 4), 2: near(h2, WORLD.cityOf(-900), 4) }; g.portal.to = g.portal.toN[1]; g.name = '⚙️ Portal da Cidade das Máquinas (nação)'; }
  for (const h of [h1, h2]) if (h) { h.portal.to = near(g, A, 4); h.portal.name = 'Vila Aurora'; h.name = '🌀 Portal para a Vila Aurora'; }
  const e = N('portal_e'); if (e) e.name = '🌋 Portal para Vulcânia';
}


ZONES.push(
  { t: 'b_cara', x: -178.0, z: -248.0, r: 10, n: 12, col: '#c8784a', name: 'Baixio dos Caranguejos' },
  { t: 'b_pir', x: -54.0, z: -240.0, r: 10, n: 12, col: '#3a5a58', name: 'Cemitério de Navios' },
  { t: 'b_ser', x: -244.5, z: -263.5, r: 11, n: 11, col: '#2a7a88', name: 'Enseada das Serpentes' },
  { t: 'b_sapo', x: 16.1, z: -248.8, r: 10, n: 11, col: '#c8683a', name: 'Recife dos Sapos' },
  { t: 'b_gol', x: -272.6, z: -282.7, r: 11, n: 10, col: '#d85a7a', name: 'Jardim de Coral' },
  { t: 'b_sac', x: 73.0, z: -225.0, r: 11, n: 10, col: '#2a4a7a', name: 'Altar Afogado' },
  { t: 'b_boss1', x: -158.0, z: -242.0, r: 5, n: 1, col: '#6a2a1a', name: 'Convés do Capitão' },
  { t: 'b_boss2', x: -25.5, z: -212.6, r: 5, n: 1, col: '#0a2a4a', name: 'Fossa do Leviatã' });   // v3.0.0: praia (Nv 170+)
/* v3.0.3: o mapa ficou grande — 50% mais monstros por spot e um spot gêmeo de cada um (15 m de borda a borda).
   Chefes de spot (n=1): o gêmeo fica na outra ponta da mesma região. Chefes de mundo (wb) e campos de treino não mudam.
   TW = [índice da zona original, x, z] (calculado offline: chão livre, longe de cidades, caminhos, NPCs e outros spots) */
{ const TW = [[0, -93.7, 16.4], [1, -10.2, -95.4], [2, 72.1, 83.9], [3, 1.9, 83.3], [4, -123.0, 299.0], [5, -140.3, -25.8], [6, 90.0, -124.9], [7, -38.3, -86.7], [8, 152.8, 64.6], [9, 153.0, -229.0], [10, -248.9, -197.7], [11, -422.8, -166.5], [12, -408.1, -85.4], [13, -242.0, -64.0], [14, -326.2, -229.3], [15, -233.7, -237.1], [16, -187.0, -155.0], [17, -465.0, -337.0], [20, 316.7, 106.8], [21, 201.2, 137.2], [22, 235.4, 264.7], [23, 318.8, 245.9], [24, 284.3, 103.4], [25, 338.8, 61.0], [26, -121.0, 319.0], [27, -111.0, 307.0], [28, -109.0, 291.0], [33, -253.8, 117.5], [34, -343.0, 192.3], [35, -318.4, 292.9], [36, -156.6, 251.6], [37, -292.6, 131.9], [38, -158.0, 200.6], [39, -137.0, 317.0], [40, -345.0, 7.0], [41, -467.0, 41.0], [43, 16.0, -152.2], [44, 155.9, -111.7], [45, -101.9, 74.4], [46, 100.6, 128.0], [47, -92.6, -64.6], [48, 267.0, 25.0], [49, 258.2, -168.2], [50, 260.6, -22.2], [51, 216.2, -57.6], [52, 280.6, -192.6], [53, 366.8, -11.8], [54, 369.1, -162.8], [55, 406.6, 12.2], [56, 380.0, -192.8], [57, 391.4, -45.2], [58, 405.0, -339.0], [59, 237.0, -337.0], [60, 387.0, -337.0], [61, -212.5, -254.1], [62, -19.5, -233.9], [63, -250.9, -299.9], [64, 38.6, -222.0], [65, -265.5, -323.1], [66, 110.0, -225.0], [67, 161.0, -283.0], [68, -291.0, -343.0]];
  for (const z of ZONES) { const T = MT[z.t]; if (z.x < 450 && !z.wb && !T.dummy && !T.boss && z.n > 1) z.n = Math.round(z.n * 1.5); }
  for (const [i, x, z] of TW) ZONES.push(Object.assign({}, ZONES[i], { x, z, twin: i }));
}
/* v5.0.0: Distrito Proibido — sul da Cidade das Máquinas, que estava vazio (Nv 151–169) */
ZONES.push(
  { t: 'mc_aut2', x: 236, z: -258, r: 11, n: 16, col: '#4a5060', name: 'Muralha dos Carrascos' }, { t: 'mc_aut2', x: 200, z: -264, r: 11, n: 16, col: '#4a5060', name: 'Muralha dos Carrascos' },
  { t: 'mc_gol2', x: 276, z: -288, r: 11, n: 16, col: '#6a3a20', name: 'Fornalhas Esquecidas' }, { t: 'mc_gol2', x: 316, z: -250, r: 11, n: 16, col: '#6a3a20', name: 'Fornalhas Esquecidas' },
  { t: 'mc_cei2', x: 344, z: -272, r: 11, n: 16, col: '#4a1a24', name: 'Torre Ômega' }, { t: 'mc_cei2', x: 402, z: -266, r: 11, n: 16, col: '#4a1a24', name: 'Torre Ômega' });
/* ===== v3.4: TERRAS MORTAS (Nv 200–300) =====
   Mapa separado ao sul do mundo (x -320..320, z -600..-1080), depois do mar — só se chega pelo portal da Vila da Maré (Nv 200+).
   Noite eterna, neblina e chuva de vez em quando. Cemitério com cerca de ferro (oeste), floresta queimada (noroeste), planície das
   crateras (centro), lago negro e rio tóxico (norte/leste), ilha do mausoléu com fosso e lava (sudeste), mar e cais ao sul.
   Monstros com modelo novo (esqueleto/animações próprios) e variações de arma; os do cemitério e da ilha saem da terra ("rise"). */
const UM_REG = 1500;
Object.assign(MT, {
  um_zb: mcMob('esqueleto', { n: 'Zumbi Errante', lv: [200, 204], spd: 2.6, h: 2.6 }),
  um_zba: mcMob('esqueleto', { n: 'Zumbi Assassino', lv: [204, 208], spd: 3.6, eva: .12, atkInt: 1200, h: 2.6 }),
  um_pant: mcMob('esqueleto', { n: 'Afogado do Pântano', lv: [206, 210], spd: 2.7, h: 2.7, tint: '#3a6a3a' }),
  um_pir: mcMob('esqueleto', { n: 'Caveira Pirata', lv: [208, 212], spd: 3.1, h: 2.6 }),
  um_cvg: mcMob('esqueleto', { n: 'Caveira Guerreira', lv: [212, 216], spd: 3, def: 0, h: 2.7, rise: 7 }),
  um_lan: mcMob('esqueleto', { n: 'Caveira Lanceira', lv: [216, 220], spd: 3, rng: 3.2, h: 2.7, rise: 7 }),
  um_zarq: mcMob('esqueleto', { n: 'Zumbi Arqueiro', lv: [218, 222], spd: 2.8, rng: 9, atkInt: 2100, h: 2.6, rise: 8, shot: 'arrow' }),
  um_bobo: mcMob('esqueleto', { n: 'Caveira Bufão', lv: [222, 226], spd: 3.8, eva: .15, atkInt: 1150, h: 2.5, rise: 7 }),
  um_fant: mcMob('espectro', { n: 'Fantasma Lamentoso', lv: [224, 228], fly: 1, spd: 3.2, rng: 5, atkInt: 2000, h: 2.6 }),
  /* v4.55.0: assombrações novas */
  um_veu: mcMob('espectro', { n: 'Espectro do Véu', lv: [228, 232], fly: 1, spd: 3.4, rng: 7, atkInt: 2200, h: 2.8, shot: 'dark' }),
  um_vulto: mcMob('esqueleto', { n: 'Vulto Encapuzado', lv: [234, 238], spd: 3.8, eva: .15, atkInt: 1150, h: 2.6 }),
  um_marm: mcMob('esqueleto', { n: 'Penitente de Mármore', lv: [240, 246], spd: 2.3, rng: 2.6, atkInt: 1800, h: 2.8 }),
  um_noiva: mcMob('esqueleto', { n: 'Noiva Afogada', lv: [256, 262], spd: 2.9, rng: 2.6, h: 2.7 }),
  um_dama: mcMob('esqueleto', { n: 'Dama Putrefata', lv: [272, 278], spd: 2.8, rng: 3, atkInt: 1700, h: 3.2 }),
  um_gordo: mcMob('esqueleto', { n: 'Zumbi Inchado', lv: [228, 232], spd: 2.3, rng: 2.6, atkInt: 1800, h: 3.0 }),
  um_cav: mcMob('esqueleto', { n: 'Cavalo Esqueleto', lv: [232, 236], spd: 4.2, rng: 2.6, h: 2.6 }),
  um_brut: mcMob('esqueleto', { n: 'Zumbi Brutamontes', lv: [236, 240], spd: 2.3, rng: 2.9, atkInt: 1900, h: 3.6, sc: 1.25 }),
  um_mago: mcMob('esqueleto', { n: 'Zumbi Necromante', lv: [240, 246], spd: 2.8, rng: 8, atkInt: 2300, h: 2.7, shot: 'dark' }),
  um_fogo: mcMob('esqueleto', { n: 'Caveira Piromante', lv: [246, 252], spd: 2.9, rng: 8, atkInt: 2300, h: 2.8, shot: 'fire' }),
  um_esp: mcMob('esqueleto', { n: 'Pantanoso Espinhento', lv: [252, 258], spd: 2.6, rng: 3, atkInt: 1700, h: 3.4 }),
  um_zgue: mcMob('esqueleto', { n: 'Zumbi Guerreiro', lv: [258, 264], spd: 2.9, h: 2.8 }),
  um_pes: mcMob('esqueleto', { n: 'Caveira Cavaleiro Pesado', lv: [264, 272], spd: 2.5, rng: 3, atkInt: 1900, h: 3.3, sc: 1.2 }),
  um_mord: mcMob('esqueleto', { n: 'Mordomo Ossudo', lv: [270, 276], spd: 3.4, h: 2.7 }),
  um_cei: mcMob('esqueleto', { n: 'Caveira Ceifadora', lv: [278, 286], spd: 3.2, rng: 3.2, h: 2.9, rise: 8 }),
  um_lord: mcMob('esqueleto', { n: 'Caveira Lorde', lv: [286, 295], spd: 3.0, rng: 2.8, h: 3.0, sc: 1.1, rise: 8 }),
  um_b1: mcBoss('golem', { n: 'Senhor do Pântano', lv: [244, 244], sc: 1.0, h: 6.5, rng: 4.2 }),
  um_b2: mcBoss('esqueleto', { n: 'Corcel da Morte', lv: [266, 266], sc: 1.0, h: 5, spd: 3.4 }),
  um_b3: mcBoss('esqueleto', { n: 'Rei Caveira', lv: [296, 296], sc: 1.0, h: 6.5, rng: 4 }) });
for (const k in MT) if (k.startsWith('um_')) { MT[k].id = k; delete MT[k].def0; if (MT[k].def === 0) MT[k].def = Math.round(240 + (((MT[k].lv[0] + MT[k].lv[1]) / 2) - 100) * 5.2 * 1.15); }   /* guerreira: +15% de defesa (escudo) */
Object.assign(OG, {
  um_zb: { sf: 'do Errante', col: '#5a6a48', col2: '#1a2010', el: 'poison', ft: 'skull', vset: 2 },
  um_zba: { sf: 'da Vala', col: '#4a3a5a', col2: '#140a1a', el: 'poison', ft: 'skull', vset: 2 },
  um_pant: { sf: 'do Afogado', col: '#3a6a3a', col2: '#0a1a0a', el: 'poison', ft: 'eyes', vset: 2 },
  um_pir: { sf: 'do Corsário', col: '#4a5a5a', col2: '#0a1a1a', el: 'soul', ft: 'skull', vset: 2 },
  um_cvg: { sf: 'da Guarda Morta', col: '#8a8a7a', col2: '#1a1a14', el: 'soul', ft: 'skull', vset: 2 },
  um_lan: { sf: 'da Lança Fúnebre', col: '#7a7a6a', col2: '#1a1a10', el: 'soul', ft: 'skull', vset: 2 },
  um_zarq: { sf: 'da Sepultura', col: '#5a4a3a', col2: '#1a1008', el: 'poison', ft: 'skull', vset: 2 },
  um_bobo: { sf: 'do Bufão', col: '#8a5a7a', col2: '#2a0a1a', el: 'soul', ft: 'crown', vset: 2 },
  um_fant: { sf: 'do Lamento', col: '#4a8aaa', col2: '#08202a', el: 'ice', ft: 'eyes', vset: 2 },
  um_veu: { sf: 'do Véu', col: '#8ab8d8', col2: '#10202e', el: 'ice', ft: 'eyes', vset: 2 },
  um_vulto: { sf: 'do Vulto', col: '#2a2c30', col2: '#050608', el: 'soul', ft: 'eyes', vset: 2 },
  um_marm: { sf: 'do Penitente', col: '#b8b8b0', col2: '#2a2a28', el: 'soul', ft: 'rock', vset: 2 },
  um_noiva: { sf: 'da Noiva Afogada', col: '#3a5a50', col2: '#081410', el: 'ice', ft: 'eyes', vset: 2 },
  um_dama: { sf: 'da Dama Putrefata', col: '#5a6a3a', col2: '#101608', el: 'poison', ft: 'crown', vset: 2 },
  um_gordo: { sf: 'Inchado', col: '#7a5a3a', col2: '#201008', el: 'poison', ft: 'eyes', vset: 2 },
  um_cav: { sf: 'dos Cascos', col: '#9a9a8a', col2: '#1a1a18', el: 'soul', ft: 'skull', vset: 2 },
  um_brut: { sf: 'do Bruto', col: '#6a4a2a', col2: '#1a0a04', el: 'poison', ft: 'rock', vset: 2 },
  um_mago: { sf: 'Necromante', col: '#3a4a7a', col2: '#080a1a', el: 'soul', ft: 'crown', vset: 2 },
  um_fogo: { sf: 'Piromante', col: '#c86a2a', col2: '#2a0a04', el: 'fire', ft: 'crown', vset: 2 },
  um_esp: { sf: 'das Raízes Negras', col: '#2a5a2a', col2: '#041004', el: 'poison', ft: 'spikes', vset: 2 },
  um_zgue: { sf: 'do Lago Negro', col: '#5a6a5a', col2: '#101a10', el: 'poison', ft: 'skull', vset: 2 },
  um_pes: { sf: 'do Cavaleiro Pesado', col: '#6a6a7a', col2: '#10101a', el: 'soul', ft: 'crown', vset: 2 },
  um_mord: { sf: 'do Solar', col: '#2a2a3a', col2: '#04040a', el: 'soul', ft: 'crown', vset: 2 },
  um_cei: { sf: 'do Ceifador', col: '#3a2a4a', col2: '#08040e', el: 'soul', ft: 'skull', vset: 2 },
  um_lord: { sf: 'do Lorde Ossudo', col: '#8a7a3a', col2: '#1a1404', el: 'soul', ft: 'crown', vset: 2 },
  um_b1: { sf: 'do Senhor do Pântano', col: '#1a4a1a', col2: '#020a02', el: 'poison', ft: 'spikes', vset: 2 },
  um_b2: { sf: 'do Corcel da Morte', col: '#5a5a5a', col2: '#0a0a0a', el: 'soul', ft: 'skull', vset: 2 },
  um_b3: { sf: 'do Rei Caveira', col: '#6a1a1a', col2: '#140202', el: 'soul', ft: 'crown', vset: 2 } });
Object.assign(QNAME, { um_zb: 'zumbis errantes', um_zba: 'zumbis assassinos', um_pant: 'afogados do pântano', um_pir: 'caveiras piratas', um_cvg: 'caveiras guerreiras', um_lan: 'caveiras lanceiras',
  um_zarq: 'zumbis arqueiros', um_bobo: 'caveiras bufão', um_fant: 'fantasmas lamentosos', um_veu: 'espectros do véu', um_vulto: 'vultos encapuzados', um_marm: 'penitentes de mármore', um_noiva: 'noivas afogadas', um_dama: 'damas putrefatas', um_gordo: 'zumbis inchados', um_cav: 'cavalos esqueleto', um_brut: 'zumbis brutamontes',
  um_mago: 'zumbis necromantes', um_fogo: 'caveiras piromantes', um_esp: 'pantanosos espinhentos', um_zgue: 'zumbis guerreiros', um_pes: 'caveiras cavaleiro pesado', um_mord: 'mordomos ossudos',
  um_cei: 'caveiras ceifadoras', um_lord: 'caveiras lorde', um_b1: 'Senhor do Pântano', um_b2: 'Corcel da Morte', um_b3: 'Rei Caveira' });
ZONES.push(
  { t: 'um_zb', x: -64.0, z: -936.0, r: 12, n: 14, col: '#5a6a48', name: 'Cais dos Afogados' },
  { t: 'um_zb', x: -83.4, z: -894.3, r: 12, n: 12, col: '#5a6a48', name: 'Cais dos Afogados', twin: 1 },
  { t: 'um_zba', x: 32.0, z: -897.6, r: 12, n: 14, col: '#4a3a5a', name: 'Valas Rasas' },
  { t: 'um_zba', x: 39.3, z: -853.8, r: 12, n: 12, col: '#4a3a5a', name: 'Valas Rasas', twin: 1 },
  { t: 'um_pant', x: 39.3, z: -1005.8, r: 11, n: 14, col: '#3a6a3a', name: 'Foz Tóxica' },
  { t: 'um_pant', x: 39.0, z: -960.7, r: 11, n: 12, col: '#3a6a3a', name: 'Foz Tóxica', twin: 1 },
  { t: 'um_pir', x: -108.8, z: -1012.8, r: 11, n: 14, col: '#4a5a5a', name: 'Praia dos Ossos' },
  { t: 'um_pir', x: -78.1, z: -1003.8, r: 11, n: 12, col: '#4a5a5a', name: 'Praia dos Ossos', twin: 1 },
  { t: 'um_cvg', x: -236.8, z: -916.8, r: 12, n: 14, col: '#8a8a7a', name: 'Covas da Guarda' },
  { t: 'um_cvg', x: -206.5, z: -878.0, r: 12, n: 12, col: '#8a8a7a', name: 'Covas da Guarda', twin: 1 },
  { t: 'um_lan', x: -268.8, z: -1022.4, r: 12, n: 14, col: '#7a7a6a', name: 'Túmulos da Lança' },
  { t: 'um_lan', x: -267.5, z: -978.3, r: 12, n: 12, col: '#7a7a6a', name: 'Túmulos da Lança', twin: 1 },
  { t: 'um_zarq', x: -204.8, z: -974.4, r: 11, n: 14, col: '#5a4a3a', name: 'Sepulturas Rasas' },
  { t: 'um_zarq', x: -168.4, z: -962.5, r: 11, n: 12, col: '#5a4a3a', name: 'Sepulturas Rasas', twin: 1 },
  { t: 'um_bobo', x: -288.0, z: -888.0, r: 10, n: 14, col: '#8a5a7a', name: 'Jazigo do Bufão' },
  { t: 'um_bobo', x: -253.2, z: -856.1, r: 10, n: 12, col: '#8a5a7a', name: 'Jazigo do Bufão', twin: 1 },
  { t: 'um_fant', x: -211.2, z: -1046.4, r: 11, n: 14, col: '#4a8aaa', name: 'Campo dos Lamentos' },
  { t: 'um_fant', x: -231.8, z: -1020.5, r: 11, n: 12, col: '#4a8aaa', name: 'Campo dos Lamentos', twin: 1 },
  { t: 'um_gordo', x: -19.2, z: -864.0, r: 12, n: 14, col: '#7a5a3a', name: 'Cratera Podre' },
  { t: 'um_gordo', x: -40.6, z: -839.2, r: 12, n: 12, col: '#7a5a3a', name: 'Cratera Podre', twin: 1 },
  { t: 'um_cav', x: 64.0, z: -816.0, r: 13, n: 14, col: '#9a9a8a', name: 'Planície dos Cascos' },
  { t: 'um_cav', x: 77.0, z: -846.0, r: 13, n: 12, col: '#9a9a8a', name: 'Planície dos Cascos', twin: 1 },
  { t: 'um_brut', x: -76.8, z: -830.4, r: 12, n: 14, col: '#6a4a2a', name: 'Fosso dos Brutos' },
  { t: 'um_brut', x: -84.9, z: -798.9, r: 12, n: 12, col: '#6a4a2a', name: 'Fosso dos Brutos', twin: 1 },
  { t: 'um_mago', x: -166.4, z: -705.6, r: 12, n: 14, col: '#3a4a7a', name: 'Clareira dos Necromantes' },
  { t: 'um_mago', x: -206.2, z: -700.9, r: 12, n: 12, col: '#3a4a7a', name: 'Clareira dos Necromantes', twin: 1 },
  { t: 'um_fogo', x: -243.2, z: -657.6, r: 12, n: 14, col: '#c86a2a', name: 'Bosque em Chamas' },
  { t: 'um_fogo', x: -277.5, z: -685.9, r: 12, n: 12, col: '#c86a2a', name: 'Bosque em Chamas', twin: 1 },
  { t: 'um_esp', x: -108.8, z: -667.2, r: 12, n: 14, col: '#2a5a2a', name: 'Raízes Negras' },
  { t: 'um_esp', x: -119.4, z: -699.3, r: 12, n: 12, col: '#2a5a2a', name: 'Raízes Negras', twin: 1 },
  { t: 'um_zgue', x: 64.0, z: -720.0, r: 12, n: 14, col: '#5a6a5a', name: 'Margem do Lago Negro' },
  { t: 'um_zgue', x: 44.6, z: -747.8, r: 12, n: 12, col: '#5a6a5a', name: 'Margem do Lago Negro', twin: 1 },
  { t: 'um_pes', x: 192.0, z: -705.6, r: 12, n: 14, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros' },
  { t: 'um_pes', x: 174.6, z: -744.5, r: 12, n: 12, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros', twin: 1 },
  { t: 'um_mord', x: 244.6, z: -823.5, r: 11, n: 14, col: '#2a2a3a', name: 'Solar Abandonado' },
  { t: 'um_mord', x: 212.0, z: -822.4, r: 11, n: 12, col: '#2a2a3a', name: 'Solar Abandonado', twin: 1 },
  { t: 'um_cei', x: 192.0, z: -984.0, r: 10, n: 14, col: '#3a2a4a', name: 'Jardim dos Ceifadores' },
  { t: 'um_cei', x: 223.4, z: -1017.6, r: 10, n: 12, col: '#3a2a4a', name: 'Jardim dos Ceifadores', twin: 1 },
  { t: 'um_lord', x: 268.8, z: -897.6, r: 10, n: 14, col: '#8a7a3a', name: 'Muralha dos Lordes' },
  { t: 'um_lord', x: 292.6, z: -936.2, r: 10, n: 12, col: '#8a7a3a', name: 'Muralha dos Lordes', twin: 1 },
  { t: 'um_b1', x: -128.0, z: -792.0, r: 8, n: 1, col: '#1a4a1a', name: 'Covil do Senhor do Pântano' },
  { t: 'um_b2', x: 76.8, z: -782.4, r: 8, n: 1, col: '#5a5a5a', name: 'Estrebaria da Morte' },
  { t: 'um_b3', x: 224.0, z: -916.8, r: 8, n: 1, col: '#6a1a1a', name: 'Trono do Rei Caveira' });
NPCS.push(
  { id: 'portal_um', name: '💀 Portal para as Terras Mortas (Nv 200+)', icon: '💀', x: -132, z: -262, col: '#6a8a5a', tabs: [], greet: '', portal: { name: 'Porto Cinzento', lvl: 200, to: { x: -22, z: -980 } } },
  { id: 'um_portal', name: '🌊 Portal para a Vila da Maré', icon: '🌊', x: -22, z: -983, col: '#2ab8e0', tabs: [], greet: '', portal: { name: 'Vila da Maré', lvl: 0, to: { x: -128, z: -258 } } },
  { id: 'um_morwen', name: 'Capitão Morvan', icon: '⚓', x: -29, z: -968, col: '#4a5a6a', tabs: ['missoes'], greet: 'Você atravessou o portal? Então já está morto pela metade, como todos nós. O Porto Cinzento é o último lugar onde os vivos ainda acendem lanternas.', hat: '#2a2a30' },
  { id: 'um_padre', name: 'Padre Osric', icon: '🕯️', x: -21, z: -961, col: '#3a3a4a', tabs: ['missoes'], greet: 'Rezo pelos mortos que não descansam. Ultimamente, eles respondem.', hat: '#1a1a22' },
  { id: 'um_merc', name: 'Velha Hilde', icon: '💰', x: -14, z: -967, col: '#5a4a3a', tabs: ['comprar', 'vender'], greet: 'Poções, velas e ataduras. Os mortos não compram nada, então você é meu único cliente.', hat: '#3a2a20', shop: 'gelo' },
  { id: 'um_ferreiro', name: 'Ferreiro Cinzas', icon: '🔨', x: -12, z: -978, col: '#3a3a3a', tabs: ['forja', 'aprimorar', 'quebrar','caminho'], greet: 'O fogo daqui é frio. Mas o aço sai bom.', hat: '#1a1a1a', smith: true },
  { id: 'um_bau', name: 'Baú do Aventureiro', icon: '📦', x: -4, z: -982, col: '#8a6a43', tabs: ['bau'], greet: 'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.', chest: true },
  { id: 'um_coveiro', name: 'Coveiro Aldo', icon: '⚰️', x: -239.2, z: -851.6, col: '#5a5040', tabs: ['missoes'], greet: 'Enterrei essa gente toda com estas mãos. E agora eles cavam para fora. Não é justo.', hat: '#2a2418' },
  { id: 'um_brasa', name: 'Brasa, a Lenhadora', icon: '🪓', x: -47.2, z: -746.0, col: '#8a3a1a', tabs: ['missoes'], greet: 'A floresta queima há cem anos e nunca vira cinza. Alguma coisa alimenta esse fogo.', hat: '#3a1a0a' },
  { id: 'um_ermitao', name: 'Ermitão do Lago', icon: '🎣', x: 201.8, z: -775.8, col: '#3a4a5a', tabs: ['missoes'], greet: 'Não pesque no lago negro. O que morde a isca não é peixe.', hat: '#4a4a40' },
  { id: 'um_estudiosa', name: 'Estudiosa Lívia', icon: '📜', x: 19.2, z: -854.4, col: '#6a5a8a', tabs: ['missoes'], greet: 'Estas crateras não são de meteoro. Algo saiu daqui de baixo.', hat: '#3a2a4a' },
  { id: 'um_paladino', name: 'Sir Aldric, o Paladino Caído', icon: '🛡️', x: 154.0, z: -933.0, col: '#8a7a4a', tabs: ['missoes'], greet: 'Jurei proteger o mausoléu. Fracassei. O Rei Caveira acordou e minha ordem inteira agora marcha para ele.', hat: '#c8a84a' });
{ const UQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    UQ('um1', 'um_morwen', 'Mortos no Cais', 'Os afogados sobem do mar e cercam o porto. Elimine 30 zumbis errantes.', 'um_zb', 30, 202, E('boots', 203, 3)),
    UQ('um2', 'um_morwen', 'Lâminas na Vala', 'Alguns zumbis ainda lembram como usar uma faca. Elimine 30 zumbis assassinos.', 'um_zba', 30, 206, { sp: 1 }),
    UQ('um3', 'um_morwen', 'A Foz Envenenada', 'O rio tóxico despeja afogados na praia. Elimine 30.', 'um_pant', 30, 209, E('ring', 210, 3)),
    UQ('um4', 'um_morwen', 'Tripulação de Ossos', 'Caveiras piratas saqueiam o que sobrou da praia. Elimine 30.', 'um_pir', 30, 211, E('armor', 212, 3)),
    UQ('um5', 'um_morwen', 'O Senhor do Pântano', 'Tudo que apodrece aqui obedece a uma coisa só, nas raízes ao norte da floresta. Derrube o Senhor do Pântano.', 'um_b1', 1, 246, { ...E('weapon', 247, 3), sp: 3 }),
    UQ('um6', 'um_morwen', 'O Corcel da Morte', 'Um cavalo sem cavaleiro galopa perto do lago. Quem ouve os cascos não volta. Derrube-o.', 'um_b2', 1, 268, { ...E('helmet', 269, 3), sp: 3 }),
    UQ('um7', 'um_morwen', 'O Rei Caveira', 'O mausoléu da ilha é o coração disto tudo. Atravesse o fosso e derrube o Rei Caveira.', 'um_b3', 1, 296, { ...E('weapon', 298, 3), sp: 4 }),
    UQ('up1', 'um_padre', 'Almas Sem Descanso', 'Os fantasmas choram no campo ao sul do cemitério. Liberte 30 deles.', 'um_fant', 30, 226, { sp: 1 }),
    UQ('up2', 'um_padre', 'Mais Lamento', 'Eles não param de chegar. Liberte mais 45 fantasmas lamentosos.', 'um_fant', 45, 230, E('ring', 231, 3)),
    UQ('up3b', 'um_padre', 'Névoa sem Rosto', 'Espectros de véu cobrem os túmulos do sul e atacam de longe. Liberte 30 deles.', 'um_veu', 30, 232, E('boots', 233, 3)),
    UQ('up3', 'um_padre', 'Cinzas de Necromante', 'Os necromantes na clareira da floresta erguem os mortos. Elimine 30.', 'um_mago', 30, 244, E('helmet', 245, 3)),
    UQ('up4b', 'um_padre', 'Penitentes de Pedra', 'Rezaram tanto que viraram mármore, e agora andam. Elimine 30 penitentes.', 'um_marm', 30, 246, { sp: 1 }),
    UQ('uc1', 'um_coveiro', 'Covas Abertas', 'As caveiras guerreiras saem da terra quando alguém passa perto das covas. Elimine 30.', 'um_cvg', 30, 214, E('helmet', 215, 3)),
    UQ('uc2', 'um_coveiro', 'Lanças no Cemitério', 'Caveiras lanceiras guardam os túmulos do sul. Elimine 30.', 'um_lan', 30, 218, { sp: 1 }),
    UQ('uc3', 'um_coveiro', 'Flechas da Sepultura', 'Zumbis arqueiros atiram de dentro das covas rasas. Elimine 30.', 'um_zarq', 30, 220, E('weapon', 221, 3)),
    UQ('uc4', 'um_coveiro', 'O Jazigo do Bufão', 'Até o bobo da corte voltou. E está rindo. Elimine 30 caveiras bufão.', 'um_bobo', 30, 224, E('armor', 225, 3)),
    UQ('uc5', 'um_coveiro', 'Silêncio no Cemitério', 'Quero dormir uma noite inteira. Elimine mais 45 caveiras guerreiras.', 'um_cvg', 45, 228, { sp: 2 }),
    UQ('ue1', 'um_estudiosa', 'Coisas Inchadas', 'Os zumbis inchados da cratera explodem de podridão. Elimine 30 (de longe, se puder).', 'um_gordo', 30, 230, E('boots', 231, 3)),
    UQ('ue2', 'um_estudiosa', 'Cascos na Planície', 'Cavalos esqueleto correm pela planície das crateras. Elimine 30.', 'um_cav', 30, 234, { sp: 1 }),
    UQ('ue3', 'um_estudiosa', 'Os Brutos do Fosso', 'Zumbis enormes cavam fossos na planície. Elimine 30 brutamontes.', 'um_brut', 30, 238, E('ring', 239, 3)),
    UQ('ue4', 'um_estudiosa', 'O que Há Sob o Pano', 'Vultos encapuzados rondam a planície. São rápidos e difíceis de acertar. Elimine 30.', 'um_vulto', 30, 238, E('helmet', 239, 3)),
    UQ('ub1', 'um_brasa', 'Fogo que Não Apaga', 'As caveiras piromantes acendem a floresta toda noite. Elimine 30.', 'um_fogo', 30, 249, E('weapon', 250, 3)),
    UQ('ub2', 'um_brasa', 'Raízes Negras', 'Os pantanosos espinhentos estrangulam o que resta das árvores. Elimine 30.', 'um_esp', 30, 254, E('armor', 255, 3)),
    UQ('ub3', 'um_brasa', 'Cinza e Brasa', 'Mais piromantes chegaram. Elimine 45 caveiras piromantes.', 'um_fogo', 45, 256, { sp: 2 }),
    UQ('ub4', 'um_brasa', 'Até a Última Raiz', 'Elimine mais 45 pantanosos espinhentos e a floresta talvez respire.', 'um_esp', 45, 258, E('helmet', 259, 3)),
    UQ('ul1', 'um_ermitao', 'Guerreiros do Lago Negro', 'Zumbis de armadura saem do lago negro com machado e escudo. Elimine 30.', 'um_zgue', 30, 260, E('boots', 261, 3)),
    UQ('ul1b', 'um_ermitao', 'As Noivas do Lago', 'Elas se afogaram no lago negro e voltaram para buscar companhia. Elimine 30 noivas afogadas.', 'um_noiva', 30, 262, E('ring', 263, 3)),
    UQ('ul2', 'um_ermitao', 'Armaduras Vazias', 'Na trincheira ao norte marcham cavaleiros pesados de osso. Elimine 30.', 'um_pes', 30, 266, E('armor', 267, 3)),
    UQ('ul3', 'um_ermitao', 'O Solar Abandonado', 'Os mordomos do solar ainda servem um senhor que morreu há séculos. Elimine 30.', 'um_mord', 30, 272, { sp: 2 }),
    UQ('ul3b', 'um_ermitao', 'A Dona do Solar', 'Os mordomos servem a elas: as damas putrefatas do jardim. Elimine 30.', 'um_dama', 30, 278, E('weapon', 279, 3)),
    UQ('ul4', 'um_ermitao', 'Ferro e Osso', 'Mais cavaleiros pesados. Elimine 45.', 'um_pes', 45, 274, E('ring', 275, 3)),
    UQ('ua1', 'um_paladino', 'Ceifadores do Jardim', 'Os ceifadores colhem quem cruza a ponte do fosso. Elimine 30 caveiras ceifadoras.', 'um_cei', 30, 282, E('weapon', 283, 3)),
    UQ('ua2', 'um_paladino', 'Meus Antigos Irmãos', 'Os lordes de osso eram cavaleiros da minha ordem. Dê descanso a 30 deles.', 'um_lord', 30, 290, E('armor', 291, 3)),
    UQ('ua3', 'um_paladino', 'A Última Guarda', 'Antes do Rei, a guarda dele. Elimine mais 45 caveiras lorde.', 'um_lord', 45, 294, { ...E('helmet', 295, 3), sp: 3 }),
    UQ('ua4', 'um_paladino', 'Coroa de Ossos', 'Agora o Rei. Que a coroa dele vire pó.', 'um_b3', 1, 298, { ...E('ring', 299, 3), sp: 4 })); }
/* ===== fim TERRAS MORTAS ===== */
/* ===== v3.4: CALABOUÇOS DAS TERRAS MORTAS (Nv 200, 220, 240, 260, 280) =====
   Cada um usa a planta e as mecânicas de um calabouço antigo diferente (ondas+estátua+teleporte / cristais+runas+fenda /
   raios+geradores+alavancas+escolta / maré+sinos+conchas / espelhos+maré+placas+conchas), com tema, monstros e chefes novos.
   Ficam 800 m mais "para cima" (z) que as plantas originais. XP: ~18% acima dos monstros do mapa do mesmo nível (antes era +57%). */
{ const SH = (d, dz) => { const z2 = (a) => { if (Array.isArray(a) && a.length >= 2 && typeof a[1] === 'number') a[1] += dz; };
    const box = (b) => { if (Array.isArray(b) && b.length === 4) { b[1] += dz; b[3] += dz; } };
    d.rooms.forEach((r) => box(r.b)); (d.objs || []).forEach((o) => z2(o.at)); z2(d.pa); z2(d.pb); d.start.z += dz;
    for (const st of d.stages) { box(st.room); if (Array.isArray(st.at) && typeof st.at[0] === 'number') z2(st.at); else if (Array.isArray(st.at)) st.at.forEach(z2);
      for (const k of ['fires', 'path', 'plats']) if (Array.isArray(st[k])) st[k].forEach(z2);
      if (st.mech && st.mech.tide && st.mech.tide.plats) st.mech.tide.plats.forEach(z2); } };
  const UMDG = (src, o) => { const S0 = DUNGEONS.find((d) => d.id === src); let j = JSON.stringify(S0);
    const ids = [...new Set((j.match(/"dg_[a-z0-9_]+"/g) || []).map((q) => q.slice(1, -1)).filter((k) => MT[k]))], map = {};
    for (const k of ids) map[k] = o.pre + k.slice(4);
    for (const a in map) j = j.split('"' + a + '"').join('"' + map[a] + '"');
    const d = Object.assign(JSON.parse(j), o.d); SH(d, o.dz); d.start.x = d.cx;
    for (const k of ids) { const T = MT[k], L0 = (T.lv[0] + T.lv[1]) / 2, L = Math.round(o.lv + (L0 - S0.minLevel) * .8), A = dgS(L0), B = dgS(L), r = o.mob[k] || [T.n];
      const M = Object.assign({}, T, { id: map[k], n: r[0], lv: T.lv[0] === T.lv[1] ? [L, L] : [L, L + 2], hp: Math.round(T.hp / A.hp * B.hp * 1.25), atk: Math.round(T.atk / A.atk * B.atk * 1.1), def: Math.round(T.def / A.def * B.def),
        xp: Math.round(T.xp / xpNeed(L0) * xpNeed(L) * .75), gold: [Math.round(T.gold[0] / L0 * L), Math.round(T.gold[1] / L0 * L)] });
      if (r[1]) { const base = MT[r[2]]; M.ck = r[1]; M.model = base.model; delete M.tint; delete M.dive; M.sc = r[3] || (T.boss ? 1.1 : 1);
        if (r[1] === 'un_fant') M.fly = 1; else { delete M.fly; delete M.burst; }
        if (M.rng >= 4.5) M.shot = base.shot || 'dark'; }
      MT[map[k]] = M; OG[map[k]] = OG[r[2]] || OG[k]; if (T.boss) QNAME[map[k]] = r[0]; }
    (o.objn || []).forEach((n, i) => { if (d.objs[i] && n) d.objs[i].name = n; });
    (o.texts || []).forEach((t, i) => { if (t && d.stages[i]) Object.assign(d.stages[i], t); });
    for (const st of d.stages) if (st.mech) { const bn = (MT[st.t] || {}).n || 'O chefe';
      if (st.mech.shield && MT[st.mech.shield.t]) st.mech.shield.text = '🛡️ ' + bn + ' está protegido! Derrote: ' + MT[st.mech.shield.t].n + ' — para quebrar o escudo!';
      if (st.mech.overload && MT[st.mech.overload.t]) st.mech.overload.text = '⚠️ ' + bn + ' vai explodir! Destrua: ' + MT[st.mech.overload.t].n + ' — antes que seja tarde!'; }
    for (const st of d.stages) if (st.mech) for (const k in st.mech) { const v = st.mech[k]; if (v && typeof v === 'object' && v.c) v.c = o.col; if (o.mn && o.mn[k] && v && typeof v === 'object') v.name = o.mn[k]; }
    DUNGEONS.push(d); return d; };
  const T_ = (text, x) => Object.assign({ text }, x || {});
  UMDG('cidadela', { pre: 'u1_', dz: 800, lv: 200, col: '#7aff9a', mn: { rain: 'Chuva de Ossos', big: 'Golpe da Lápide', nova: 'Grito Sepulcral' },
    d: { id: 'catacumbas', name: 'Catacumbas do Coveiro', icon: '⚰️', reg: 1500, sellReg: 1500, minLevel: 200, price: 30000000, time: 3300, ilvl: [202, 218], cx: 1200, theme: 'crypt', tixMob: .0002, tixBoss: .001,
      desc: 'Corredores de ossos sob o cemitério: um cerco de mortos, a estátua do guardião, um coveiro gigante, uma viúva que se teleporta e o Senhor das Catacumbas. 8 etapas. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
      titles: { 1: 'Visitante das Catacumbas', 10: 'Coveiro de Honra', 50: 'Terror das Covas', 100: 'Lenda das Catacumbas' } },
    mob: { dg_na: ['Guarda das Catacumbas', 'un_cvg', 'um_cvg'], dg_nb: ['Lanceiro Sepulcral', 'un_lan', 'um_lan'], dg_nc: ['Arqueiro da Cova', 'un_zarq', 'um_zarq'], dg_nd: ['Necromante Aprendiz', 'un_mago', 'um_mago'],
      dg_ne: ['Zumbi das Valas', 'un_gordo', 'um_gordo'], dg_nm1: ['Coveiro-Mor', 'un_pes', 'um_pes', 1.2], dg_nm2: ['Viúva Necromante', 'un_mago', 'um_mago', 1.3], dg_nboss: ['Senhor das Catacumbas', 'un_lord', 'um_lord', 1.3] },
    texts: [T_('Elimine os Guardas das Catacumbas'), T_('Atravesse o Ossuário: elimine os Lanceiros'), T_('Resista ao Cerco dos Mortos'),
      T_('Fale com a Estátua do Guardião', { name: 'Estátua do Guardião', ask: '"Os arqueiros da cova vigiam o caminho. Derrube-os e eu abrirei a passagem."', wait: '"Ainda escuto as cordas dos arcos..."', fin: '"O caminho está livre. O Coveiro-Mor espera."' }),
      T_('Derrote o Coveiro-Mor'), T_('Limpe a Capela dos Necromantes'), T_('Derrote a Viúva Necromante'), T_('Derrote o Senhor das Catacumbas')] });
  UMDG('abismo', { pre: 'u2_', dz: 800, lv: 220, col: '#ff8a3a', mn: { rain: 'Chuva de Brasas', big: 'Explosão de Cinzas', nova: 'Nova Incandescente' },
    d: { id: 'cinzas', name: 'Bosque das Cinzas Vivas', icon: '🔥', reg: 1500, sellReg: 1500, minLevel: 220, price: 40000000, time: 3300, ilvl: [222, 238], cx: 1500, theme: 'ash', tixMob: .0002, tixBoss: .001,
      desc: 'O coração da floresta que nunca para de queimar: âncoras de brasa para quebrar, runas de fogo, uma fenda para selar e três guardiões em chamas. 8 etapas. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
      titles: { 1: 'Andarilho das Cinzas', 10: 'Apaga-Fogo', 50: 'Senhor das Brasas', 100: 'Lenda das Cinzas' } },
    mob: { dg_va: ['Fantasma de Fumaça', 'un_fant', 'um_fant'], dg_vb: ['Pantanoso em Brasa', 'un_esp', 'um_esp'], dg_vc: ['Cultista Piromante', 'un_fogo', 'um_fogo'], dg_vd: ['Brutamontes Carbonizado', 'un_brut', 'um_brut'],
      dg_vclone: ['Eco de Fumaça', 'un_fant', 'um_fant'], dg_vcrys: ['Âncora de Brasa'], dg_vm1: ['Lenhador Maldito', 'un_zgue', 'um_zgue', 1.3], dg_vm2: ['Árvore-Mãe Queimada', 'un_b1', 'um_b1', 1.0], dg_vboss: ['Arauto das Cinzas', 'un_cei', 'um_cei', 1.4] },
    objn: ['Runa da Brasa', 'Runa da Cinza', 'Runa do Carvão', 'Runa da Fagulha', 'Monólito Queimado', 'Fenda de Fogo'],
    texts: [T_('Elimine os Fantasmas de Fumaça'), T_('Cruze a Ponte Carbonizada: elimine os Pantanosos em Brasa'), T_('Destrua as Âncoras de Brasa'), T_('Ative as runas na ordem do monólito'),
      T_('Derrote o Lenhador Maldito'), T_('Feche a Fenda de Fogo'), T_('Derrote a Árvore-Mãe Queimada'), T_('Derrote o Arauto das Cinzas')] });
  UMDG('fabrica', { pre: 'u3_', dz: 800, lv: 240, col: '#9aff3a', mn: { rain: 'Chuva Ácida', big: 'Estouro Podre', nova: 'Onda Pútrida', sweep: 'Raio de Alma' },
    d: { id: 'coracao', name: 'Coração Podre da Cratera', icon: '🫀', reg: 1500, sellReg: 1500, minLevel: 240, price: 50000000, time: 3600, ilvl: [242, 258], cx: 1380, theme: 'rot', tixMob: .0002, tixBoss: .001,
      desc: 'Sob a cratera grande pulsa um coração gigante: raios de alma, pilares para acender, alavancas de osso, um espírito para escoltar e três monstruosidades podres. 10 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Explorador da Cratera', 10: 'Cirurgião das Trevas', 50: 'Matador de Carne', 100: 'Lenda do Coração Podre' } },
    mob: { dg_xa: ['Zumbi da Cratera', 'un_zb', 'um_zb'], dg_xb: ['Zumbi Assassino', 'un_zba', 'um_zba'], dg_xc: ['Fantasma Ácido', 'un_fant', 'um_fant'], dg_xd: ['Brutamontes da Cratera', 'un_brut', 'um_brut'],
      dg_xe: ['Cavalo da Peste', 'un_cav', 'um_cav'], dg_xcond: ['Veia Pulsante'], dg_xm1: ['Capataz Podre', 'un_brut', 'um_brut', 1.25], dg_xm2: ['Montanha de Carne', 'un_gordo', 'um_gordo', 1.5], dg_xboss: ['O Coração Podre', 'un_b1', 'um_b1', 1.15] },
    objn: ['Altar dos Raios', 'Pilar de Alma Oeste', 'Pilar de Alma Leste', 'Pilar de Alma Central', 'Alavanca de Osso Vermelha', 'Alavanca de Osso Amarela', 'Alavanca de Osso Azul'],
    texts: [T_('Elimine os Zumbis da Cratera'), T_('Atravesse os Raios de Alma e toque o altar'), T_('Acenda os pilares de alma (fique perto até carregar)'), T_('Elimine os Brutamontes'), T_('Derrote o Capataz Podre'),
      T_('Puxe as 3 alavancas de osso em até 18 s'), T_('Resista à enxurrada podre'), T_('Derrote a Montanha de Carne'), T_('Escolte o espírito até o fim do túnel'), T_('Derrote O Coração Podre')] });
  UMDG('naufragio', { pre: 'u4_', dz: 400, lv: 260, col: '#6a7aff', mn: { rain: 'Gotas Negras', big: 'Golpe das Profundezas', nova: 'Rugido Abissal', whirl: 'Redemoinho Negro' },
    d: { id: 'lagonegro', name: 'Abismo do Lago Negro', icon: '🌑', reg: 1500, sellReg: 1500, minLevel: 260, price: 65000000, time: 3600, ilvl: [262, 278], cx: 750, theme: 'abyss', tixMob: .0002, tixBoss: .001,
      desc: 'Debaixo do lago negro: maré de água escura que sobe, sinos afundados, pedras que cantam uma sequência e três senhores das profundezas — o último é o Corcel Abissal. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Mergulhador do Lago', 10: 'Sem Fôlego', 50: 'Senhor das Águas Negras', 100: 'Lenda do Lago Negro' } },
    mob: { dg_wa: ['Afogado do Lago', 'un_pant', 'um_pant'], dg_wb: ['Zumbi Guerreiro Afogado', 'un_zgue', 'um_zgue'], dg_wc: ['Fantasma do Lago', 'un_fant', 'um_fant'], dg_wd: ['Pantanoso das Profundezas', 'un_esp', 'um_esp'],
      dg_wm1: ['Mordomo do Fundo', 'un_mord', 'um_mord', 1.4], dg_wm2: ['Dama do Lago', 'un_mago', 'um_mago', 1.4], dg_wboss: ['Corcel Abissal', 'un_b2', 'um_b2', 1.0] },
    objn: ['Sino Afogado I', 'Sino Afogado II', 'Sino Afogado III', 'Sino Afogado IV', 'Sino Afogado V', 'Pedra que Geme', 'Pedra que Chora', 'Pedra que Ri', 'Pedra que Grita', 'Pedra que Reza'],
    texts: [T_('Elimine os Afogados do Lago'), T_('A água negra sobe! Suba nas plataformas quando ela vier'), T_('Toque os sinos afundados até que os 5 fiquem acesos (cada sino vira ele e os vizinhos)'), T_('Derrote o Mordomo do Fundo'),
      T_('Pedras que Cantam: toque as pedras na ordem em que elas cantam'), T_('Resista aos mortos do lago'), T_('Derrote a Dama do Lago'), T_('Elimine os Pantanosos das Profundezas'), T_('Derrote o Corcel Abissal')] });
  UMDG('gruta', { pre: 'u5_', dz: 400, lv: 280, col: '#ff4a6a', mn: { rain: 'Chuva de Almas', big: 'Lápide Explosiva', nova: 'Pulso da Coroa', whirl: 'Vórtice de Almas' },
    d: { id: 'mausoleu', name: 'Mausoléu do Rei Caveira', icon: '👑', reg: 1500, sellReg: 1500, minLevel: 280, price: 80000000, time: 3600, ilvl: [282, 300], cx: 1050, theme: 'tomb', tixMob: .0002, tixBoss: .001,
      desc: 'Dentro do mausoléu da ilha: espelhos que guiam a luz da lua até o olho da tumba, a maré de almas, placas de pressão, sinos de sepultura e a corte inteira do Rei Caveira. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Profanador de Tumbas', 10: 'Guarda Real Caído', 50: 'Matador de Reis', 100: 'Lenda do Mausoléu' } },
    mob: { dg_ga: ['Guarda do Mausoléu', 'un_cvg', 'um_cvg'], dg_gb: ['Cavaleiro Pesado Real', 'un_pes', 'um_pes'], dg_gc: ['Ceifadora da Corte', 'un_cei', 'um_cei'], dg_gd: ['Bufão Real', 'un_bobo', 'um_bobo'],
      dg_gm1: ['Lorde Ossudo', 'un_lord', 'um_lord', 1.3], dg_gm2: ['Bobo da Corte Morta', 'un_bobo', 'um_bobo', 1.6], dg_gboss: ['Rei Caveira Eterno', 'un_b3', 'um_b3', 1.1] },
    objn: ['Espelho de Prata I', 'Espelho de Prata II', 'Espelho de Prata III', 'Espelho de Prata IV', 'Espelho de Prata V', 'Espelho de Prata VI', 'Luz da Lua', 'Olho da Tumba', 'Placa Norte', 'Placa Leste', 'Placa Oeste', 'Placa Sul'],
    texts: [T_('Elimine os Guardas do Mausoléu'), T_('Gire os espelhos para levar a luz da lua até o Olho da Tumba'), T_('A maré de almas sobe: suba nas pedras'), T_('Derrote o Lorde Ossudo'),
      T_('Acenda as 4 placas ao mesmo tempo (ficam acesas 20 s sozinho ou 10 s em grupo depois que você sai)'), T_('Sinos de Sepultura: repita o canto'), T_('Derrote o Bobo da Corte Morta'), T_('Resista à corte do Rei'), T_('Derrote o Rei Caveira Eterno')] });
  for (const k in MT) MT[k].id = k; }
NPCS.push(
  { id: 'um_dg', name: 'Guardião das Tumbas', icon: '🗝️', x: -32, z: -978, col: '#4a4a5a', tabs: ['dungeon'], greet: 'Cinco portas levam para baixo destas terras. Vendo o ingresso de cada uma. O que tem lá embaixo, eu não vendo — você descobre.', hat: '#2a2a32' },
  { id: 'dg_catacumbas', name: '⚰️ Catacumbas do Coveiro (Nv 200+)', icon: '⚰️', x: -256.0, z: -974.4, col: '#7aff9a', tabs: [], greet: '', dungeon: 'catacumbas' },
  { id: 'dg_cinzas', name: '🔥 Bosque das Cinzas Vivas (Nv 220+)', icon: '🔥', x: -192.0, z: -676.8, col: '#ff8a3a', tabs: [], greet: '', dungeon: 'cinzas' },
  { id: 'dg_coracao', name: '🫀 Coração Podre da Cratera (Nv 240+)', icon: '🫀', x: 0.0, z: -794.4, col: '#9aff3a', tabs: [], greet: '', dungeon: 'coracao' },
  { id: 'dg_lagonegro', name: '🌑 Abismo do Lago Negro (Nv 260+)', icon: '🌑', x: 198.4, z: -734.4, col: '#6a7aff', tabs: [], greet: '', dungeon: 'lagonegro' },
  { id: 'dg_mausoleu', name: '👑 Mausoléu do Rei Caveira (Nv 280+)', icon: '👑', x: 224.0, z: -948.0, col: '#ff4a6a', tabs: [], greet: '', dungeon: 'mausoleu' });
{ const UQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    UQ('ud1', 'um_morwen', 'As Catacumbas', 'Embaixo do cemitério há corredores de ossos. Desça e derrote o Senhor das Catacumbas.', 'u1_boss', 1, 206, { ...E('armor', 207, 3), sp: 2 }),
    UQ('ud2', 'um_brasa', 'O Fogo Debaixo da Terra', 'O fogo da floresta vem de baixo. No Bosque das Cinzas Vivas, derrote o Arauto das Cinzas.', 'u2_boss', 1, 226, { ...E('weapon', 227, 3), sp: 2 }),
    UQ('ud3', 'um_estudiosa', 'O Coração da Cratera', 'Sob a cratera grande algo pulsa. Desça e destrua O Coração Podre.', 'u3_boss', 1, 246, { ...E('helmet', 247, 3), sp: 3 }),
    UQ('ud4', 'um_ermitao', 'O Fundo do Lago', 'Eu avisei para não pescar no lago. Agora desça até o fundo e derrote o Corcel Abissal.', 'u4_boss', 1, 266, { ...E('ring', 267, 3), sp: 3 }),
    UQ('ud5', 'um_paladino', 'A Corte dos Mortos', 'Entre no mausoléu e derrote o Rei Caveira Eterno no próprio trono.', 'u5_boss', 1, 286, { ...E('weapon', 288, 3), sp: 4 })); }
/* ===== fim CALABOUÇOS TM ===== */
{ /* v4.6.3: missões das Terras Mortas na ordem de nível de cada NPC (as dos calabouços entravam no fim da fila e ficavam presas) */
  const ix = [], L = [];
  QUESTS.forEach((q, i) => { if (!q.main && /^um_/.test(q.npc)) { ix.push(i); L.push(q); } });
  L.sort((a, b) => a.rec - b.rec); ix.forEach((i, k) => { QUESTS[i] = L[k]; }); }
/* ===== v4.8: ARQUIPÉLAGO CELESTE (Nv 300–400) =====
   Mapa separado ao sul das Terras Mortas (x -320..320, z -1110..-1650): ilhas flutuando acima das nuvens, ligadas por pontes.
   Só se chega pelo portal de Nevasca (Nv 300+) → Porto dos Ventos. Gerado por ferramentas/celeste (gen_ce.py + rules_ce.py).
   Monstros = modelos que já existiam, repintados para o céu (branco, turquesa, dourado; alguns com asas — `ck` no MT → CR.KEY no cliente).
   Itens: conjunto do VENTO (OG.wd = 1): atributos do Astral e +25% nos atributos base. */
const CE_REG = 2100, CEP = {};   /* CEP = pontos do mapa (ilhas, ilhotas…) para os sistemas do céu */
{ const P = {"npc":{"i1":[-113.2,-1164.0],"i2":[-232.7,-1185.6],"i3":[-257.0,-1305.8],"i4":[-154.5,-1395.4],"i5":[-24.2,-1285.2],"i6":[120.3,-1227.6],"i7":[257.0,-1191.8],"i8":[263.5,-1325.4],"i9":[155.5,-1437.4],"i10":[-6.7,-1473.6],"i11":[109.5,-1577.4],"i12":[-181.7,-1544.4]},"zones":{"i1":[[-125.4,-1146.7],[-88.0,-1173.4],[-107.1,-1193.4],[-142.3,-1153.7],[-90.4,-1157.1],[-147.2,-1177.4]],"i2":[[-210.7,-1206.9],[-255.0,-1162.7],[-230.8,-1208.3],[-239.6,-1173.0],[-271.7,-1196.4],[-208.6,-1181.0]],"i3":[[-262.0,-1287.4],[-292.7,-1310.3],[-251.4,-1323.1],[-277.3,-1326.6],[-247.3,-1299.1],[-275.2,-1295.3]],"i4":[[-152.6,-1420.2],[-186.9,-1386.0],[-134.2,-1387.4],[-167.8,-1379.9],[-190.6,-1403.4],[-131.9,-1409.0]],"i5":[[-30.1,-1324.8],[-37.5,-1271.2],[-53.2,-1281.9],[-59.4,-1304.3],[-37.0,-1308.0],[-4.3,-1292.5]],"i6":[[145.2,-1238.9],[97.7,-1208.9],[95.3,-1243.5],[129.0,-1207.8],[129.0,-1243.4],[96.6,-1260.4]],"i7":[[226.7,-1178.1],[277.0,-1211.9],[264.4,-1226.3],[228.6,-1205.4],[257.3,-1180.6],[246.1,-1226.8]],"i8":[[253.2,-1352.2],[285.9,-1317.9],[281.8,-1334.4],[230.8,-1321.3],[227.7,-1336.2],[276.1,-1300.4]],"i9":[[123.4,-1431.9],[169.8,-1414.2],[158.5,-1425.1],[140.5,-1424.0],[147.1,-1471.6],[182.9,-1446.8]],"i10":[[-5.5,-1459.3],[8.2,-1488.9],[4.2,-1504.8],[-32.7,-1453.6],[11.4,-1461.0],[-35.6,-1471.9]],"i11":[[128.1,-1589.0],[77.1,-1591.7],[103.6,-1554.1],[81.9,-1567.6],[130.0,-1568.7],[91.9,-1600.8]],"i12":[[-202.6,-1556.3],[-179.8,-1566.3],[-158.5,-1545.9],[-201.0,-1539.0],[-176.2,-1532.9],[-197.9,-1572.9]]},"dg":{"i2":[-258.1,-1171.6],"i4":[-185.6,-1412.6],"i6":[124.9,-1257.4],"i8":[286.0,-1324.3],"i12":[-202.2,-1563.4]},"portal":[-6,-1140],"town":[0,-1150],"isl":{"town":{"x":0,"z":-1150,"R":36,"name":"Porto dos Ventos","band":null},"i1":{"x":-118,"z":-1168,"R":40,"name":"Prados Flutuantes","band":[300,306]},"i2":{"x":-238,"z":-1190,"R":44,"name":"Bosque Suspenso","band":[306,314]},"i3":{"x":-262,"z":-1310,"R":42,"name":"Ruínas do Vento","band":[314,322]},"i4":{"x":-160,"z":-1400,"R":46,"name":"Ninho dos Grifos","band":[322,332]},"i5":{"x":-30,"z":-1290,"R":48,"name":"Mosteiro das Nuvens","band":[330,338]},"i6":{"x":115,"z":-1232,"R":44,"name":"Moinhos do Céu","band":[338,346]},"i7":{"x":252,"z":-1196,"R":42,"name":"Picos de Cristal","band":[346,354]},"i8":{"x":258,"z":-1330,"R":46,"name":"Campos da Tempestade","band":[354,366]},"i9":{"x":150,"z":-1442,"R":46,"name":"Santuário Alado","band":[362,372]},"i10":{"x":-12,"z":-1478,"R":44,"name":"Jardins do Oráculo","band":[372,384]},"i11":{"x":104,"z":-1582,"R":46,"name":"Trono Celeste","band":[384,398]},"i12":{"x":-186,"z":-1548,"R":36,"name":"Ilha Esquecida","band":[380,398]}},"boss":{"i4":[-168.2,-1420.6],"i8":[251.4,-1302.8],"i11":[93.7,-1584.1]},"islets":[[169.4,-1292.5],[-208.7,-1476.2],[45.2,-1373.9],[-69.1,-1562.5],[-133.5,-1268.7],[-82.0,-1385.7],[196.5,-1515.3],[87.0,-1509.5],[-295.0,-1585.7],[15.2,-1605.6]]}; Object.assign(CEP, P);
  const ceMob = (model, ck, o) => Object.assign(mcMob(model, o), { ck }), ceBoss = (model, ck, o) => Object.assign(mcBoss(model, o), ck ? { ck } : {});
  Object.assign(MT, {
    ce_harp: ceMob('espectro', 'ce_harp', { n: 'Grifo das Nuvens', lv: [300, 304], fly: 1, spd: 3.4, h: 2.4 }),
    ce_lobo: ceMob('lobo', 'ce_lobo', { n: 'Lobo dos Ventos', lv: [302, 306], spd: 3.8, eva: .1, h: 2.2 }),
    ce_vesp: ceMob('espectro', 'ce_vesp', { n: 'Vespa Celeste', lv: [306, 310], fly: 1, spd: 3.6, atkInt: 1200, h: 2.2 }),
    ce_sent: ceMob('esqueleto', 'ce_sent', { n: 'Sentinela Alada', lv: [310, 314], spd: 3, h: 2.8 }),
    ce_serp: ceMob('cobra', 'ce_serp', { n: 'Serpente do Céu', lv: [314, 318], spd: 3.2, rng: 2.6, h: 2.4 }),
    ce_gar: ceMob('golem', 'ce_gar', { n: 'Gárgula de Mármore', lv: [318, 322], spd: 2.7, h: 2.8 }),
    ce_mago: ceMob('esqueleto', 'ce_mago', { n: 'Mago do Vento', lv: [322, 326], spd: 2.8, rng: 8, atkInt: 2300, shot: 'wind', h: 2.7 }),
    ce_guar: ceMob('esqueleto', 'ce_guar', { n: 'Guarda do Mosteiro', lv: [326, 330], spd: 3, def: 0, h: 2.8 }),
    ce_golem: ceMob('golem', 'ce_golem', { n: 'Golem de Nuvem', lv: [330, 334], spd: 2.4, rng: 2.8, atkInt: 1900, h: 3.4, sc: 1.15 }),
    ce_peg: ceMob('lobo', 'ce_peg', { n: 'Corcel das Nuvens', lv: [334, 338], spd: 4.2, rng: 2.6, h: 2.6 }),
    ce_bobo: ceMob('esqueleto', 'ce_bobo', { n: 'Arlequim dos Ventos', lv: [338, 342], spd: 3.8, eva: .15, atkInt: 1150, h: 2.6 }),
    ce_elem: ceMob('elemental', 'ce_elem', { n: 'Elemental do Vento', lv: [342, 346], spd: 3, rng: 6, atkInt: 2000, shot: 'wind', h: 3 }),
    ce_assa: ceMob('esqueleto', 'ce_assa', { n: 'Lâmina do Vento', lv: [346, 350], spd: 3.8, eva: .15, atkInt: 1100, h: 2.6 }),
    ce_ogro: ceMob('yeti', 'ce_ogro', { n: 'Gigante das Nuvens', lv: [350, 354], spd: 2.4, rng: 3, atkInt: 1900, h: 3.8, sc: 1.2 }),
    ce_cav: ceMob('esqueleto', 'ce_cav', { n: 'Cavaleiro do Vento', lv: [354, 358], spd: 3, def: 0, h: 2.9 }),
    ce_dem: ceMob('demonio', 'ce_dem', { n: 'Anjo Caído', lv: [358, 362], spd: 3.2, rng: 2.6, h: 3 }),
    ce_fan: ceMob('espectro', 'ce_fan', { n: 'Espírito da Tempestade', lv: [362, 366], fly: 1, spd: 3.2, rng: 5, atkInt: 2000, shot: 'wind', h: 2.6 }),
    ce_col: ceMob('golem', 'ce_col', { n: 'Colosso de Cristal', lv: [366, 372], spd: 2.3, rng: 3, atkInt: 1900, h: 3.6, sc: 1.2 }),
    ce_sac: ceMob('sacerdote', 'ce_sac', { n: 'Oráculo de Mármore', lv: [372, 378], spd: 2.8, rng: 8, atkInt: 2300, shot: 'wind', h: 2.8 }),
    ce_arch: ceMob('esqueleto', 'ce_arch', { n: 'Arquimago da Tempestade', lv: [378, 384], spd: 2.8, rng: 8, atkInt: 2200, shot: 'wind', h: 2.8 }),
    ce_pal: ceMob('esqueleto', 'ce_pal', { n: 'Paladino do Trono', lv: [384, 390], spd: 2.8, rng: 2.6, def: 0, h: 3, sc: 1.1 }),
    ce_val: ceMob('esqueleto', 'ce_val', { n: 'Valquíria Celeste', lv: [390, 396], spd: 3.4, eva: .12, h: 2.9 }),
    ce_b1: ceBoss('espectro', 'ce_b1', { n: 'Rainha dos Grifos', lv: [332, 332], fly: 1, sc: 1.0, h: 5, rng: 4 }),
    ce_b2: ceBoss('golem', 'ce_b2', { n: 'Titã da Tempestade', lv: [366, 366], sc: 1.0, h: 7, rng: 4.4 }),
    ce_b3: ceBoss('dragao', null, { n: 'Dragão Celeste', lv: [398, 398], sc: 1.0, h: 7, rng: 5, tint: '#eaf6ff' }) });
  for (const k in MT) if (k.startsWith('ce_')) { MT[k].id = k; delete MT[k].def0; if (MT[k].def === 0) MT[k].def = Math.round(240 + (((MT[k].lv[0] + MT[k].lv[1]) / 2) - 100) * 5.2 * 1.15); }   /* com escudo: +15% de defesa */
  /* origem dos itens: conjunto do Vento (Astral +25%) */
  const OGC = { harp: '#e8f4ff', lobo: '#bfe8f4', vesp: '#3ad0d8', sent: '#f0f4f8', serp: '#2a9aa8', gar: '#d8dde4', mago: '#5ad8e0', guar: '#f0e2b8', golem: '#f4f8ff', peg: '#e4ecf6', bobo: '#7ae0e8',
    elem: '#9fe8ff', assa: '#2ab8c8', ogro: '#e8eef6', cav: '#e8c86a', dem: '#9a8ac8', fan: '#7ae8ff', col: '#6ad8e8', sac: '#f0e8d0', arch: '#ffd86a', pal: '#f6f0e0', val: '#bfe8ff', b1: '#fff0c8', b2: '#7ad8f0', b3: '#eaf6ff' };
  const SF = { harp: 'do Grifo', lobo: 'do Lobo dos Ventos', vesp: 'da Vespa Celeste', sent: 'da Sentinela', serp: 'da Serpente do Céu', gar: 'de Mármore', mago: 'do Mago do Vento', guar: 'do Mosteiro', golem: 'das Nuvens',
    peg: 'do Corcel Alado', bobo: 'do Arlequim', elem: 'da Brisa', assa: 'da Lâmina do Vento', ogro: 'do Gigante', cav: 'do Cavaleiro do Vento', dem: 'do Anjo Caído', fan: 'da Tempestade', col: 'de Cristal', sac: 'do Oráculo',
    arch: 'do Arquimago', pal: 'do Trono', val: 'da Valquíria', b1: 'da Rainha Grifo', b2: 'do Titã da Tempestade', b3: 'do Dragão Celeste' };
  const EL_ = { fan: 'ice', elem: 'ice', col: 'ice', b2: 'ice', dem: 'soul', mago: 'ice', arch: 'ice', sac: 'soul', b3: 'ice' };
  for (const k in OGC) if (MT['ce_' + k] && !MT['ce_' + k].tint) MT['ce_' + k].tint = OGC[k];   /* cor do monstro (o cliente pinta o modelo) */
  for (const k in OGC) OG['ce_' + k] = { sf: SF[k], col: OGC[k], col2: '#1a6a78', el: EL_[k] || 'ice', ft: /b[123]|pal|val|cav|sent/.test(k) ? 'crown' : 'eyes', vset: 2, wd: 1, am: 1.25 };
  Object.assign(QNAME, { ce_harp: 'grifos das nuvens', ce_lobo: 'lobos dos ventos', ce_vesp: 'vespas celestes', ce_sent: 'sentinelas aladas', ce_serp: 'serpentes do céu', ce_gar: 'gárgulas de mármore', ce_mago: 'magos do vento',
    ce_guar: 'guardas do mosteiro', ce_golem: 'golens de nuvem', ce_peg: 'corcéis das nuvens', ce_bobo: 'arlequins dos ventos', ce_elem: 'elementais do vento', ce_assa: 'lâminas do vento', ce_ogro: 'gigantes das nuvens',
    ce_cav: 'cavaleiros do vento', ce_dem: 'anjos caídos', ce_fan: 'espíritos da tempestade', ce_col: 'colossos de cristal', ce_sac: 'oráculos de mármore', ce_arch: 'arquimagos da tempestade', ce_pal: 'paladinos do trono',
    ce_val: 'valquírias celestes', ce_b1: 'Rainha dos Grifos', ce_b2: 'Titã da Tempestade', ce_b3: 'Dragão Celeste' });
  /* zonas: 2 tipos por ilha, 3 pontos de cada (os pontos vêm do gerador) */
  const ZT = { i1: ['harp', 'lobo'], i2: ['vesp', 'sent'], i3: ['serp', 'gar'], i4: ['mago', 'guar'], i5: ['golem', 'peg'], i6: ['bobo', 'elem'], i7: ['assa', 'ogro'], i8: ['cav', 'dem'], i9: ['fan', 'col'],
    i10: ['sac', 'arch'], i11: ['pal', 'val'], i12: ['arch', 'pal', 'val'] };
  for (const iid in ZT) P.zones[iid].forEach(([x, z], i) => { const t = 'ce_' + ZT[iid][i % ZT[iid].length]; ZONES.push({ t, x, z, r: 10, n: i < 2 ? 13 : 11, col: OG[t].col, name: P.isl[iid].name }); });
  ZONES.push({ t: 'ce_b1', x: P.boss.i4[0], z: P.boss.i4[1], r: 8, n: 1, col: OG.ce_b1.col, name: 'Ninho da Rainha' },
    { t: 'ce_b2', x: P.boss.i8[0], z: P.boss.i8[1], r: 8, n: 1, col: OG.ce_b2.col, name: 'Olho da Tempestade' },
    { t: 'ce_b3', x: P.boss.i11[0], z: P.boss.i11[1], r: 9, n: 1, col: OG.ce_b3.col, name: 'Trono do Dragão Celeste' });
  const Np = (id) => P.npc[id];
  NPCS.push(
    { id: 'portal_ce', name: '☁️ Portal para o Arquipélago Celeste (Nv 300+)', icon: '☁️', x: 268, z: 140, col: '#9fe7ff', tabs: [], greet: '', portal: { name: 'Porto dos Ventos', lvl: 300, to: { x: 0, z: -1156 } } },
    { id: 'ce_portal', name: '❄️ Portal para Nevasca', icon: '❄️', x: P.portal[0], z: P.portal[1], col: '#bfe8ff', tabs: [], greet: '', portal: { name: 'Vila da Nevasca', lvl: 0, to: { x: 272, z: 148 } } },
    { id: 'ce_cmd', name: 'Comandante Aeris', icon: '🪽', x: 6, z: -1146, col: '#e8f4ff', tabs: ['missoes'], greet: 'Bem-vindo ao Porto dos Ventos. Aqui em cima o chão é pouco e o céu é muito — e quase tudo que voa quer nos derrubar.', hat: '#2ab8c8' },
    { id: 'ce_merc', name: 'Mercadora Brisa', icon: '💰', x: -10, z: -1162, col: '#bfe8ff', tabs: ['comprar', 'vender'], greet: 'Poções, capas e caixas trazidas nas costas de um grifo. Não pergunte o preço do frete.', hat: '#e8c86a', shop: 'gelo' },
    { id: 'ce_ferreiro', name: 'Ferreiro Zéfiro', icon: '🔨', x: 12, z: -1160, col: '#d8dde4', tabs: ['forja', 'aprimorar', 'quebrar','caminho'], greet: 'Aço forjado no vento fica leve como pena e duro como a montanha.', hat: '#2a9aa8', smith: true },
    { id: 'ce_bau', name: 'Baú do Aventureiro', icon: '📦', x: -14, z: -1148, col: '#8a6a43', tabs: ['bau'], greet: 'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.', chest: true },
    { id: 'ce_dg', name: 'Guardião das Nuvens', icon: '🗝️', x: 2, z: -1166, col: '#9fe7ff', tabs: ['dungeon'], greet: 'Cinco portas se abrem entre as nuvens. Vendo o ingresso de cada uma — o que espera do outro lado, só o vento sabe.', hat: '#e8c86a' },
    { id: 'ce_aura', name: 'Pastora Aura', icon: '🐑', x: Np('i1')[0], z: Np('i1')[1], col: '#f0f4f8', tabs: ['missoes'], greet: 'Minhas ovelhas pastam nas nuvens. Os grifos acham que elas são o almoço.', hat: '#7ae0e8' },
    { id: 'ce_sylvan', name: 'Druida Sylvana', icon: '🌿', x: Np('i2')[0], z: Np('i2')[1], col: '#7aca8a', tabs: ['missoes'], greet: 'As raízes deste bosque não tocam o chão. Elas seguram a ilha inteira no ar.', hat: '#2a6a3a' },
    { id: 'ce_teo', name: 'Arqueólogo Téo', icon: '📜', x: Np('i3')[0], z: Np('i3')[1], col: '#d8c8a8', tabs: ['missoes'], greet: 'Estas ruínas são mais antigas que o próprio céu. Alguém as construiu aqui em cima — e sumiu.', hat: '#8a6a3a' },
    { id: 'ce_abade', name: 'Abade Celestino', icon: '🕯️', x: Np('i5')[0], z: Np('i5')[1], col: '#f0e8d0', tabs: ['missoes'], greet: 'O mosteiro reza pelo vento há mil anos. Ultimamente o vento responde com garras.', hat: '#e8c86a' },
    { id: 'ce_bento', name: 'Moleiro Bento', icon: '🌾', x: Np('i6')[0], z: Np('i6')[1], col: '#c8a878', tabs: ['missoes'], greet: 'Os moinhos daqui giram sozinhos. O problema é o que gira junto com eles.', hat: '#6a4a2a' },
    { id: 'ce_kael', name: 'Vigia Kael', icon: '🔭', x: Np('i8')[0], z: Np('i8')[1], col: '#9ab8d8', tabs: ['missoes'], greet: 'Daqui eu vejo a tempestade nascer. E ela está me olhando de volta.', hat: '#2a3a5a' },
    { id: 'ce_lume', name: 'Oráculo Lume', icon: '🔮', x: Np('i10')[0], z: Np('i10')[1], col: '#d8b8ff', tabs: ['missoes'], greet: 'Vi você chegar antes de você chegar. Também vi o que acontece se você falhar.', hat: '#6a4aa8' },
    { id: 'ce_seraph', name: 'Guardiã Seraphiel', icon: '⚔️', x: Np('i11')[0], z: Np('i11')[1], col: '#ffe8a8', tabs: ['missoes'], greet: 'Guardei este trono por séculos. Agora um dragão dorme nele — e minha ordem marcha ao lado dele.', hat: '#c8962a' });
  const UQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    UQ('ca1', 'ce_aura', 'Garras no Rebanho', 'Os grifos descem das nuvens e levam minhas ovelhas. Elimine 30 grifos.', 'ce_harp', 30, 301, E('boots', 302, 3)),
    UQ('ca2', 'ce_aura', 'Uivos no Vento', 'Lobos que correm sobre as nuvens cercam o pasto à noite. Elimine 30.', 'ce_lobo', 30, 304, { sp: 1 }),
    UQ('ca3', 'ce_aura', 'O Pasto em Paz', 'Mais grifos chegaram. Elimine 45 e talvez eu durma.', 'ce_harp', 45, 306, E('ring', 307, 3)),
    UQ('cb1', 'ce_sylvan', 'Ferrões Azuis', 'Vespas celestes fazem ninho nas copas. O veneno delas congela a seiva. Elimine 30.', 'ce_vesp', 30, 308, E('helmet', 309, 3)),
    UQ('cb2', 'ce_sylvan', 'Sentinelas sem Senhor', 'As sentinelas aladas ainda guardam um portão que ninguém mais usa. Elimine 30.', 'ce_sent', 30, 312, E('armor', 313, 3)),
    UQ('cb3', 'ce_sylvan', 'Raízes Livres', 'Elimine mais 45 sentinelas aladas e o bosque voltará a crescer.', 'ce_sent', 45, 314, { sp: 2 }),
    UQ('cc1', 'ce_teo', 'Escamas de Céu', 'Serpentes enormes nadam pelo ar entre as colunas. Elimine 30.', 'ce_serp', 30, 316, E('weapon', 317, 3)),
    UQ('cc2', 'ce_teo', 'Estátuas Acordadas', 'As gárgulas de mármore eram enfeite. Agora andam. Elimine 30.', 'ce_gar', 30, 320, E('boots', 321, 3)),
    UQ('cc3', 'ce_teo', 'Pedra sobre Pedra', 'Preciso estudar as ruínas sem ser esmagado. Elimine mais 45 gárgulas.', 'ce_gar', 45, 322, { sp: 2 }),
    UQ('cd1', 'ce_abade', 'Magos sem Fé', 'Os magos do vento deixaram o mosteiro e voltaram com raios nas mãos. Elimine 30.', 'ce_mago', 30, 324, E('ring', 325, 3)),
    UQ('cd2', 'ce_abade', 'A Guarda Traída', 'Nossos próprios guardas foram tomados pela tempestade. Liberte 30 deles.', 'ce_guar', 30, 328, E('helmet', 329, 3)),
    UQ('cd3', 'ce_abade', 'Gigantes de Algodão', 'Golens feitos de nuvem esmagam os jardins do mosteiro. Elimine 30.', 'ce_golem', 30, 332, E('armor', 333, 3)),
    UQ('cd4', 'ce_abade', 'Cascos no Céu', 'Corcéis das nuvens galopam pelas pontes e derrubam quem passa. Elimine 30.', 'ce_peg', 30, 336, { sp: 2 }),
    UQ('ce1', 'ce_bento', 'Palhaços no Moinho', 'Arlequins dos ventos se escondem nas pás dos moinhos. Elimine 30.', 'ce_bobo', 30, 340, E('weapon', 341, 3)),
    UQ('ce2', 'ce_bento', 'Vento Contra', 'Os elementais do vento giram os moinhos ao contrário. Elimine 30.', 'ce_elem', 30, 344, E('bracelet', 345, 3)),
    UQ('ce3', 'ce_bento', 'Calmaria', 'Elimine mais 45 elementais e os moinhos voltam a girar direito.', 'ce_elem', 45, 346, { sp: 2 }),
    UQ('cf1', 'ce_kael', 'Lâminas nos Picos', 'Assassinos que andam no vento vigiam os picos de cristal. Elimine 30.', 'ce_assa', 30, 348, E('boots', 349, 3)),
    UQ('cf2', 'ce_kael', 'Os Gigantes Descem', 'Gigantes das nuvens descem dos picos quando a tempestade chama. Elimine 30.', 'ce_ogro', 30, 352, E('earring', 353, 3)),
    UQ('cf3', 'ce_kael', 'Cavaleiros da Tempestade', 'Cavaleiros alados marcham pelos campos da tempestade. Elimine 30.', 'ce_cav', 30, 356, E('armor', 357, 3)),
    UQ('cf4', 'ce_kael', 'Asas Negras', 'Anjos caídos rondam os relâmpagos. Elimine 30.', 'ce_dem', 30, 360, { sp: 2 }),
    UQ('cg1', 'ce_lume', 'Vozes da Tempestade', 'Os espíritos da tempestade sussurram meu nome. Cale 30 deles.', 'ce_fan', 30, 364, E('ring', 365, 3)),
    UQ('cg2', 'ce_lume', 'Cristal que Anda', 'Colossos de cristal pisoteiam o santuário. Elimine 30.', 'ce_col', 30, 370, E('helmet', 371, 3)),
    UQ('cg3', 'ce_lume', 'Oráculos de Pedra', 'Os oráculos de mármore profetizam a sua morte. Prove que estão errados: elimine 30.', 'ce_sac', 30, 376, E('weapon', 377, 3)),
    UQ('cg4', 'ce_lume', 'Raios nos Jardins', 'Arquimagos da tempestade queimam os jardins com raios. Elimine 30.', 'ce_arch', 30, 382, { sp: 3 }),
    UQ('ch1', 'ce_seraph', 'Minha Antiga Ordem', 'Os paladinos do trono eram meus irmãos. Dê descanso a 30 deles.', 'ce_pal', 30, 388, E('armor', 389, 3)),
    UQ('ch2', 'ce_seraph', 'Asas de Valquíria', 'As valquírias celestes guardam o dragão. Elimine 30.', 'ce_val', 30, 394, E('boots', 395, 3)),
    UQ('ch3', 'ce_seraph', 'A Última Guarda Alada', 'Antes do dragão, a guarda dele. Elimine mais 45 valquírias.', 'ce_val', 45, 396, { ...E('ring', 397, 3), sp: 3 }),
    UQ('ch4', 'ce_seraph', 'O Dragão no Trono', 'Agora o dragão. Que o trono volte a ser só uma cadeira vazia no céu.', 'ce_b3', 1, 398, { ...E('weapon', 400, 3), sp: 5 }),
    UQ('cm1', 'ce_cmd', 'A Rainha dos Grifos', 'Todo grifo do arquipélago obedece a uma rainha, no ninho ao sudoeste. Derrube-a.', 'ce_b1', 1, 334, { ...E('helmet', 335, 3), sp: 3 }),
    UQ('cm2', 'ce_cmd', 'O Titã da Tempestade', 'A tempestade tem um coração, e ele anda: o Titã, nos campos a leste. Derrube-o.', 'ce_b2', 1, 368, { ...E('weapon', 369, 3), sp: 4 }),
    UQ('cm3', 'ce_cmd', 'Fim do Céu', 'O Dragão Celeste acordou no Trono, ao sul. Enquanto ele respirar, nenhuma ilha está segura. Derrube-o.', 'ce_b3', 1, 400, { ...E('armor', 400, 3), sp: 5 }));
  /* ---- 5 calabouços: plantas e mecânicas de calabouços antigos, com tema, monstros e chefes novos (z +1200 / +800) ---- */
  const SH = (d, dz) => { const z2 = (a) => { if (Array.isArray(a) && a.length >= 2 && typeof a[1] === 'number') a[1] += dz; };
    const box = (b) => { if (Array.isArray(b) && b.length === 4) { b[1] += dz; b[3] += dz; } };
    d.rooms.forEach((r) => box(r.b)); (d.objs || []).forEach((o) => z2(o.at)); z2(d.pa); z2(d.pb); d.start.z += dz;
    for (const st of d.stages) { box(st.room); if (Array.isArray(st.at) && typeof st.at[0] === 'number') z2(st.at); else if (Array.isArray(st.at)) st.at.forEach(z2);
      for (const k of ['fires', 'path', 'plats']) if (Array.isArray(st[k])) st[k].forEach(z2);
      if (st.mech && st.mech.tide && st.mech.tide.plats) st.mech.tide.plats.forEach(z2); } };
  const CEDG = (src, o) => { const S0 = DUNGEONS.find((d) => d.id === src); let j = JSON.stringify(S0);
    const ids = [...new Set((j.match(/"dg_[a-z0-9_]+"/g) || []).map((q) => q.slice(1, -1)).filter((k) => MT[k]))], map = {};
    for (const k of ids) map[k] = o.pre + k.slice(4);
    for (const a in map) j = j.split('"' + a + '"').join('"' + map[a] + '"');
    const d = Object.assign(JSON.parse(j), o.d); SH(d, o.dz); d.start.x = d.cx;
    for (const k of ids) { const T = MT[k], L0 = (T.lv[0] + T.lv[1]) / 2, L = Math.round(o.lv + (L0 - S0.minLevel) * .8), A = dgS(L0), B = dgS(L), r = o.mob[k] || [T.n];
      const M = Object.assign({}, T, { id: map[k], n: r[0], lv: T.lv[0] === T.lv[1] ? [L, L] : [L, L + 2], hp: Math.round(T.hp / A.hp * B.hp * 1.25), atk: Math.round(T.atk / A.atk * B.atk * 1.1), def: Math.round(T.def / A.def * B.def),
        xp: Math.round(T.xp / xpNeed(L0) * xpNeed(L) * .75), gold: [Math.round(T.gold[0] / L0 * L), Math.round(T.gold[1] / L0 * L)] });
      if (r[1]) { const base = MT[r[2]]; M.ck = r[1]; M.model = base.model; if (base.tint) M.tint = base.tint; else delete M.tint; delete M.dive; M.sc = r[3] || (T.boss ? 1.1 : 1);
        if (base.fly) M.fly = 1; else { delete M.fly; delete M.burst; }
        if (M.rng >= 4.5) M.shot = base.shot || 'wind'; }
      MT[map[k]] = M; OG[map[k]] = OG[r[2]] || OG[k]; if (T.boss) QNAME[map[k]] = r[0]; }
    (o.objn || []).forEach((n, i) => { if (d.objs[i] && n) d.objs[i].name = n; });
    (o.texts || []).forEach((t, i) => { if (t && d.stages[i]) Object.assign(d.stages[i], t); });
    for (const st of d.stages) if (st.mech) { const bn = (MT[st.t] || {}).n || 'O chefe';
      if (st.mech.shield && MT[st.mech.shield.t]) st.mech.shield.text = '🛡️ ' + bn + ' está protegido! Derrote: ' + MT[st.mech.shield.t].n + ' — para quebrar o escudo!';
      if (st.mech.overload && MT[st.mech.overload.t]) st.mech.overload.text = '⚠️ ' + bn + ' vai explodir! Destrua: ' + MT[st.mech.overload.t].n + ' — antes que seja tarde!'; }
    for (const st of d.stages) if (st.mech) for (const k in st.mech) { const v = st.mech[k]; if (v && typeof v === 'object' && v.c) v.c = o.col; if (o.mn && o.mn[k] && v && typeof v === 'object') v.name = o.mn[k]; }
    DUNGEONS.push(d); return d; };
  const T_ = (text, x) => Object.assign({ text }, x || {});
  CEDG('cidadela', { pre: 'c1_', dz: 1200, lv: 300, col: '#9fe7ff', mn: { rain: 'Chuva de Penas', big: 'Golpe do Vendaval', nova: 'Grito do Vento' },
    d: { id: 'torrevento', name: 'Torre dos Ventos', icon: '🌪️', reg: CE_REG, sellReg: CE_REG, minLevel: 300, price: 90000000, time: 3300, ilvl: [302, 318], cx: 1200, theme: 'sky', tixMob: .0002, tixBoss: .001,
      desc: 'Uma torre que gira com o vento: um cerco de criaturas aladas, a estátua do guardião, um cavaleiro gigante, uma feiticeira que se teleporta e o Senhor dos Ventos. 8 etapas. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
      titles: { 1: 'Escalador da Torre', 10: 'Dono dos Ventos', 50: 'Furacão', 100: 'Lenda da Torre dos Ventos' } },
    mob: { dg_na: ['Sentinela da Torre', 'ce_sent', 'ce_sent'], dg_nb: ['Lobo do Vendaval', 'ce_lobo', 'ce_lobo'], dg_nc: ['Grifo da Torre', 'ce_harp', 'ce_harp'], dg_nd: ['Aprendiz do Vento', 'ce_mago', 'ce_mago'],
      dg_ne: ['Gárgula da Torre', 'ce_gar', 'ce_gar'], dg_nm1: ['Cavaleiro do Vendaval', 'ce_cav', 'ce_cav', 1.2], dg_nm2: ['Feiticeira dos Ventos', 'ce_arch', 'ce_arch', 1.3], dg_nboss: ['Senhor dos Ventos', 'ce_pal', 'ce_pal', 1.35] },
    texts: [T_('Elimine as Sentinelas da Torre'), T_('Suba a escadaria: elimine os Lobos do Vendaval'), T_('Resista ao Cerco Alado'),
      T_('Fale com a Estátua do Guardião', { name: 'Estátua do Guardião', ask: '"Os grifos vigiam a subida. Derrube-os e eu abro a passagem."', wait: '"Ainda escuto as asas..."', fin: '"O caminho está livre. O Cavaleiro do Vendaval espera."' }),
      T_('Derrote o Cavaleiro do Vendaval'), T_('Limpe o Salão dos Aprendizes'), T_('Derrote a Feiticeira dos Ventos'), T_('Derrote o Senhor dos Ventos')] });
  CEDG('abismo', { pre: 'c2_', dz: 1200, lv: 320, col: '#c8a8ff', mn: { rain: 'Chuva de Relâmpagos', big: 'Explosão Trovejante', nova: 'Nova Elétrica' },
    d: { id: 'ninhotempestade', name: 'Ninho da Tempestade', icon: '⚡', reg: CE_REG, sellReg: CE_REG, minLevel: 320, price: 110000000, time: 3300, ilvl: [322, 338], cx: 1500, theme: 'storm', tixMob: .0002, tixBoss: .001,
      desc: 'Dentro da nuvem negra: âncoras de raio para quebrar, runas de trovão, uma fenda para selar e três senhores da tempestade. 8 etapas. Itens com SLOTS caem aqui. Tempo limite: 55 min.',
      titles: { 1: 'Caçador de Raios', 10: 'Para-raios', 50: 'Senhor do Trovão', 100: 'Lenda da Tempestade' } },
    mob: { dg_va: ['Espírito do Trovão', 'ce_fan', 'ce_fan'], dg_vb: ['Serpente da Tempestade', 'ce_serp', 'ce_serp'], dg_vc: ['Mago da Tempestade', 'ce_mago', 'ce_mago'], dg_vd: ['Golem Trovejante', 'ce_golem', 'ce_golem'],
      dg_vclone: ['Eco do Trovão', 'ce_fan', 'ce_fan'], dg_vcrys: ['Âncora de Raio'], dg_vm1: ['Gigante do Trovão', 'ce_ogro', 'ce_ogro', 1.2], dg_vm2: ['Rainha do Ninho', 'ce_b1', 'ce_b1', .8], dg_vboss: ['Arauto da Tempestade', 'ce_dem', 'ce_dem', 1.45] },
    objn: ['Runa do Raio', 'Runa do Trovão', 'Runa da Faísca', 'Runa da Nuvem', 'Monólito Elétrico', 'Fenda da Tempestade'],
    texts: [T_('Elimine os Espíritos do Trovão'), T_('Cruze a Ponte das Nuvens: elimine as Serpentes da Tempestade'), T_('Destrua as Âncoras de Raio'), T_('Ative as runas na ordem do monólito'),
      T_('Derrote o Gigante do Trovão'), T_('Feche a Fenda da Tempestade'), T_('Derrote a Rainha do Ninho'), T_('Derrote o Arauto da Tempestade')] });
  CEDG('fabrica', { pre: 'c3_', dz: 1200, lv: 340, col: '#ffd86a', mn: { rain: 'Chuva de Penas Douradas', big: 'Golpe Solar', nova: 'Onda de Luz', sweep: 'Raio Celeste' },
    d: { id: 'fortalezaceleste', name: 'Fortaleza Celeste', icon: '🏰', reg: CE_REG, sellReg: CE_REG, minLevel: 340, price: 130000000, time: 3600, ilvl: [342, 358], cx: 1380, theme: 'marble', tixMob: .0002, tixBoss: .001,
      desc: 'A fortaleza dourada dos guardiões do céu: raios de luz, pilares para acender, alavancas de bronze, um espírito para escoltar e três campeões alados. 10 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Invasor da Fortaleza', 10: 'Quebra-Muralhas', 50: 'Conquistador do Céu', 100: 'Lenda da Fortaleza Celeste' } },
    mob: { dg_xa: ['Guarda da Fortaleza', 'ce_guar', 'ce_guar'], dg_xb: ['Lâmina da Fortaleza', 'ce_assa', 'ce_assa'], dg_xc: ['Espírito Dourado', 'ce_fan', 'ce_fan'], dg_xd: ['Golem de Mármore', 'ce_gar', 'ce_gar'],
      dg_xe: ['Corcel Dourado', 'ce_peg', 'ce_peg'], dg_xcond: ['Coluna de Luz'], dg_xm1: ['Capitão Alado', 'ce_cav', 'ce_cav', 1.3], dg_xm2: ['Colosso Dourado', 'ce_col', 'ce_col', 1.45], dg_xboss: ['Campeão do Céu', 'ce_val', 'ce_val', 1.5] },
    objn: ['Altar da Luz', 'Pilar Celeste Oeste', 'Pilar Celeste Leste', 'Pilar Celeste Central', 'Alavanca de Bronze Vermelha', 'Alavanca de Bronze Amarela', 'Alavanca de Bronze Azul'],
    texts: [T_('Elimine os Guardas da Fortaleza'), T_('Atravesse os Raios de Luz e toque o altar'), T_('Acenda os pilares celestes (fique perto até carregar)'), T_('Elimine os Golens de Mármore'), T_('Derrote o Capitão Alado'),
      T_('Puxe as 3 alavancas de bronze em até 18 s'), T_('Resista ao ataque da guarnição'), T_('Derrote o Colosso Dourado'), T_('Escolte o espírito até o fim da muralha'), T_('Derrote o Campeão do Céu')] });
  CEDG('naufragio', { pre: 'c4_', dz: 800, lv: 360, col: '#7ad8ff', mn: { rain: 'Granizo', big: 'Golpe das Nuvens', nova: 'Rugido do Céu', whirl: 'Redemoinho de Nuvens' },
    d: { id: 'marnuvens', name: 'Mar de Nuvens', icon: '☁️', reg: CE_REG, sellReg: CE_REG, minLevel: 360, price: 160000000, time: 3600, ilvl: [362, 378], cx: 750, theme: 'cloudsea', tixMob: .0002, tixBoss: .001,
      desc: 'O casco de um navio voador encalhado nas nuvens: maré de nuvens que sobe, sinos de bronze, pedras que cantam uma sequência e três senhores do céu — o último é o Titã das Nuvens. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Navegante das Nuvens', 10: 'Capitão do Céu', 50: 'Senhor dos Ventos Altos', 100: 'Lenda do Mar de Nuvens' } },
    mob: { dg_wa: ['Grifo Pirata', 'ce_harp', 'ce_harp'], dg_wb: ['Corsário Alado', 'ce_assa', 'ce_assa'], dg_wc: ['Espírito das Nuvens', 'ce_fan', 'ce_fan'], dg_wd: ['Elemental da Névoa', 'ce_elem', 'ce_elem'],
      dg_wm1: ['Contramestre Gigante', 'ce_ogro', 'ce_ogro', 1.3], dg_wm2: ['Arlequim do Convés', 'ce_bobo', 'ce_bobo', 1.6], dg_wboss: ['Titã das Nuvens', 'ce_b2', 'ce_b2', .85] },
    objn: ['Sino de Bronze I', 'Sino de Bronze II', 'Sino de Bronze III', 'Sino de Bronze IV', 'Sino de Bronze V', 'Pedra do Norte', 'Pedra do Sul', 'Pedra do Leste', 'Pedra do Oeste', 'Pedra do Zênite'],
    texts: [T_('Elimine os Grifos Piratas'), T_('A maré de nuvens sobe! Suba nas plataformas quando ela vier'), T_('Toque os sinos de bronze até que os 5 fiquem acesos (cada sino vira ele e os vizinhos)'), T_('Derrote o Contramestre Gigante'),
      T_('Pedras que Cantam: toque as pedras na ordem em que elas cantam'), T_('Resista aos corsários do céu'), T_('Derrote o Arlequim do Convés'), T_('Elimine os Elementais da Névoa'), T_('Derrote o Titã das Nuvens')] });
  CEDG('gruta', { pre: 'c5_', dz: 800, lv: 380, col: '#ffe8a8', mn: { rain: 'Chuva de Estrelas', big: 'Lança Celeste', nova: 'Pulso do Trono', whirl: 'Vórtice Dourado' },
    d: { id: 'palaciotrono', name: 'Palácio do Trono Celeste', icon: '👑', reg: CE_REG, sellReg: CE_REG, minLevel: 380, price: 200000000, time: 3600, ilvl: [382, 400], cx: 1050, theme: 'palace', tixMob: .0002, tixBoss: .001,
      desc: 'O palácio por trás do trono: espelhos que guiam a luz do sol até o olho do dragão, a maré de nuvens, placas de pressão, sinos de cristal e a corte inteira do Dragão Celeste. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Visitante do Palácio', 10: 'Cavaleiro do Trono', 50: 'Matador de Dragões', 100: 'Lenda do Céu' } },
    mob: { dg_ga: ['Guarda do Palácio', 'ce_pal', 'ce_pal'], dg_gb: ['Valquíria Real', 'ce_val', 'ce_val'], dg_gc: ['Oráculo do Palácio', 'ce_sac', 'ce_sac'], dg_gd: ['Bufão do Rei', 'ce_bobo', 'ce_bobo'],
      dg_gm1: ['Arquimago Real', 'ce_arch', 'ce_arch', 1.35], dg_gm2: ['Colosso do Trono', 'ce_col', 'ce_col', 1.6], dg_gboss: ['Imperador dos Céus', 'ce_pal', 'ce_pal', 1.7] },
    objn: ['Espelho Celeste I', 'Espelho Celeste II', 'Espelho Celeste III', 'Espelho Celeste IV', 'Espelho Celeste V', 'Espelho Celeste VI', 'Luz do Sol', 'Olho do Dragão', 'Placa Norte', 'Placa Leste', 'Placa Oeste', 'Placa Sul'],
    texts: [T_('Elimine os Guardas do Palácio'), T_('Gire os espelhos para levar a luz do sol até o Olho do Dragão'), T_('A maré de nuvens sobe: suba nas pedras'), T_('Derrote o Arquimago Real'),
      T_('Acenda as 4 placas ao mesmo tempo (ficam acesas 20 s sozinho ou 10 s em grupo depois que você sai)'), T_('Sinos de Cristal: repita o canto'), T_('Derrote o Colosso do Trono'), T_('Resista à corte do Imperador'), T_('Derrote o Imperador dos Céus')] });
  for (const k in MT) MT[k].id = k;
  NPCS.push(
    { id: 'dg_torrevento', name: '🌪️ Torre dos Ventos (Nv 300+)', icon: '🌪️', x: P.dg.i2[0], z: P.dg.i2[1], col: '#9fe7ff', tabs: [], greet: '', dungeon: 'torrevento' },
    { id: 'dg_ninhotempestade', name: '⚡ Ninho da Tempestade (Nv 320+)', icon: '⚡', x: P.dg.i4[0], z: P.dg.i4[1], col: '#c8a8ff', tabs: [], greet: '', dungeon: 'ninhotempestade' },
    { id: 'dg_fortalezaceleste', name: '🏰 Fortaleza Celeste (Nv 340+)', icon: '🏰', x: P.dg.i6[0], z: P.dg.i6[1], col: '#ffd86a', tabs: [], greet: '', dungeon: 'fortalezaceleste' },
    { id: 'dg_marnuvens', name: '☁️ Mar de Nuvens (Nv 360+)', icon: '☁️', x: P.dg.i8[0], z: P.dg.i8[1], col: '#7ad8ff', tabs: [], greet: '', dungeon: 'marnuvens' },
    { id: 'dg_palaciotrono', name: '👑 Palácio do Trono Celeste (Nv 380+)', icon: '👑', x: P.dg.i12[0], z: P.dg.i12[1], col: '#ffe8a8', tabs: [], greet: '', dungeon: 'palaciotrono' });
  QUESTS.push(
    UQ('cdg1', 'ce_cmd', 'A Torre dos Ventos', 'No Bosque Suspenso há uma torre que gira com o vento. Suba e derrote o Senhor dos Ventos.', 'c1_boss', 1, 304, { ...E('armor', 305, 3), sp: 2 }),
    UQ('cdg2', 'ce_cmd', 'O Ninho da Tempestade', 'Perto do ninho dos grifos abre-se uma nuvem negra. Entre e derrote o Arauto da Tempestade.', 'c2_boss', 1, 324, { ...E('weapon', 325, 3), sp: 2 }),
    UQ('cdg3', 'ce_cmd', 'A Fortaleza Celeste', 'Nos Moinhos do Céu fica a porta da Fortaleza. Derrote o Campeão do Céu.', 'c3_boss', 1, 344, { ...E('helmet', 345, 3), sp: 3 }),
    UQ('cdg4', 'ce_cmd', 'O Mar de Nuvens', 'Um navio voador encalhou nas nuvens dos Campos da Tempestade. Derrote o Titã das Nuvens.', 'c4_boss', 1, 364, { ...E('ring', 365, 3), sp: 3 }),
    UQ('cdg5', 'ce_cmd', 'O Palácio do Trono', 'Na Ilha Esquecida fica a porta do palácio. Derrote o Imperador dos Céus.', 'c5_boss', 1, 384, { ...E('weapon', 386, 3), sp: 4 }));
  /* missões de cada NPC na ordem de nível */
  { const ix = [], L = []; QUESTS.forEach((q, i) => { if (!q.main && /^ce_/.test(q.npc)) { ix.push(i); L.push(q); } }); L.sort((a, b) => a.rec - b.rec); ix.forEach((i, k) => { QUESTS[i] = L[k]; }); }
}
/* ===== fim ARQUIPÉLAGO CELESTE ===== */
/* ===== v4.9: SISTEMAS DO CÉU (Arquipélago Celeste) — corrida aérea, baús das ilhotas, mensageiro alado =====
   Tudo passa pelo act() (funciona online e no modo offline). O chefe de mundo celeste (wb_c) fica em WBOSS. */
/* v4.9.1: no Arquipélago Celeste a XP é a metade — missões, monstros do mapa e dos 5 calabouços (o chefe de mundo não muda) */
{ const ce = (x, z) => x < 450 && z < -1095, ks = new Set();
  for (const z of ZONES) if (!z.wb && ce(z.x, z.z)) ks.add(z.t);
  for (const d of DUNGEONS) if (d.reg === CE_REG) { for (const k of [...(d.cm || []), ...(d.mm || [])]) ks.add(k); for (const m of JSON.stringify(d.stages || []).matchAll(/"t":"(\w+)"/g)) ks.add(m[1]); }
  for (const k of ks) if (MT[k] && !MT[k].wb && MT[k].xp) MT[k].xp = Math.max(1, Math.round(MT[k].xp * .5));
  for (const q of QUESTS) { const n = NPCS.find(x => x.id === q.npc); if (n && ce(n.x, n.z) && q.rw && q.rw.xp) q.rw.xp = Math.max(1, Math.round(q.rw.xp * .5)); } }
const SKY = (() => {
  const I = CEP.isl || {}, ord = ['town', 'i6', 'i7', 'i8', 'i9', 'i11', 'i10', 'i12', 'i4', 'i3', 'i2', 'i1', 'town'], rings = [];
  const ok = (x, z) => R.flyAt ? R.flyAt(x, z) : true;
  const put = (x, z) => { for (let r = 0; r < 30; r += 1.5) for (let a = 0; a < 6.28; a += .5) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) { rings.push([Math.round(px * 10) / 10, Math.round(pz * 10) / 10]); return; } } rings.push([x, z]); };
  for (let k = 1; k < ord.length; k++) { const a = I[ord[k - 1]], b = I[ord[k]]; if (!a || !b) continue;
    put((a.x + b.x) / 2, (a.z + b.z) / 2);
    if (k < ord.length - 1) put(b.x - (b.R || 30) * .35, b.z + (b.R || 30) * .3); else put(b.x - 4, b.z + 16); }
  const islets = (CEP.islets || []).map((p, i) => ({ id: 'il' + i, x: p[0], z: p[1] }));
  return { rings, R: 6, lim: 6 * 60e3, islets, cd: 6 * 3600e3, msgN: 3, msgNpc: ['ce_aura', 'ce_sylvan', 'ce_teo', 'ce_abade', 'ce_bento', 'ce_kael', 'ce_lume', 'ce_seraph'] };
})();
NPCS.push(
  { id: 'ce_corrida', name: 'Mestra Zéfira', icon: '🏁', x: -16, z: -1157, col: '#9fe7ff', tabs: ['corrida'], greet: 'Asas abertas? Passe pelos ' + SKY.rings.length + ' anéis de vento, na ordem, o mais rápido que conseguir. O tempo começa quando você aceitar.', hat: '#2ab8c8' },
  { id: 'ce_carteiro', name: 'Carteira Pluma', icon: '📨', x: 15, z: -1151, col: '#ffe8a8', tabs: ['carta'], greet: 'Cartas não esperam! Uma vez por dia preciso de alguém com asas para levar ' + SKY.msgN + ' cartas pelas ilhas — cada uma tem prazo.', hat: '#c8962a' },
  ...SKY.islets.map((p, i) => ({ id: 'ilbau' + i, name: '🎁 Baú das Nuvens', icon: '🎁', x: p.x, z: p.z, col: '#ffd86a', tabs: ['ibau'], greet: 'Um baú esquecido numa ilhota que nenhuma ponte alcança. Ele volta a se encher a cada 6 horas.', ibau: 1, isl: p.id })));
/** prêmio do céu: ouro, XP, Pena Celeste (e às vezes uma peça do Vento) */
function skyPrize(c, out, spawn, o) {
  const L = c.level, give = it => { if (!addItem(c.inv, it)) spawn.push({ item: it, life: 0 }); };
  const gold = Math.round(L * L * (o.g || 10) / 100) * 100; c.gold += gold;
  const xp = Math.round(xpNeed(Math.min(L, MAX_LEVEL)) * (o.xp || 0));
  if (xp > 0 && gainXp(c, xp)) out.push({ lvl: c.level });
  if (o.pena) give({ k: 'mat', id: 'penaceleste', n: o.pena });
  if (o.crist) give({ k: 'mat', id: 'cristalvento', n: o.crist });
  if (o.pot) give({ k: 'pot', id: 'hp2', n: o.pot });
  let eqn = '';
  if (o.eq && Math.random() < o.eq) { const it = genItem(pick(slotPool(c.cls)), Math.min(MAX_LEVEL, L), Math.random() < (o.ep || .25) ? 3 : 2, c.cls, c.cls, 0, true); give(it); eqn = ' + ' + it.name; }
  return `+${gold.toLocaleString('pt-BR')} 💰${xp > 0 ? ' • +' + xp.toLocaleString('pt-BR') + ' XP' : ''}${o.pena ? ' • ' + o.pena + ' 🪶' : ''}${o.crist ? ' • ' + o.crist + ' 💠' : ''}${eqn}`;
}
/** corrida: chamado a cada passo (servidor no "move"; cliente offline no updatePlayer). Só conta o anel passando voando. */
function raceStep(c, x, z, flying, now) {
  const r = c.rc; if (!r) return null;
  if (now - r.t0 > SKY.lim) { delete c.rc; return { out: [{ race: { st: 'fail' } }, { toast: '⏱️ A corrida acabou: tempo esgotado.' }], spawn: [] }; }
  if (!flying) return null; const g = SKY.rings[r.i]; if (!g || Math.hypot(x - g[0], z - g[1]) > SKY.R) return null;
  r.i++; const out = [{ race: { st: 'ring', i: r.i, n: SKY.rings.length, t0: r.t0 } }, { sfx: 'questAccept' }], spawn = [];
  if (r.i < SKY.rings.length) return { out, spawn };
  const ms = now - r.t0, wk = weekKey(now), dk = dayKey(now); delete c.rc;
  const best = !c.rcb || ms < c.rcb; if (best) c.rcb = ms;
  if (!c.rcw || c.rcw.wk !== wk || ms < c.rcw.b) c.rcw = { wk, b: ms };
  const tx = (ms / 1000).toFixed(1).replace('.', ',') + ' s';
  if (c.rcd !== dk) { c.rcd = dk; const pz = skyPrize(c, out, spawn, { g: 30, xp: .05, pena: 3, pot: 5 });
    out.push({ log: `<span style="color:#9fe7ff">🏁 Corrida aérea em <b>${tx}</b>${best ? ' — seu melhor tempo!' : ''} • prêmio do dia: ${pz}</span>` }); }
  else out.push({ log: `<span style="color:#9fe7ff">🏁 Corrida aérea em <b>${tx}</b>${best ? ' — seu melhor tempo!' : ''} (o prêmio é 1 vez por dia; o tempo vale para o ranking da semana)</span>` });
  out.push({ race: { st: 'end', ms, best: c.rcb, wk: c.rcw.b } }, { sfx: 'questDone' });
  return { out, spawn };
}
const skyMsgTime = (a, b) => Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 9 * 1.6 + 25) * 1000;   // voando a ~9 m/s, com folga
/** ações do céu (act): rcs/rcx corrida • ibau baú da ilhota • msg/msd mensageiro */
function skyAct(c, m, ctx, out, spawn) {
  const now = (ctx && ctx.now) || Date.now(), n = npcById(m.npc), near = nn => !ctx || !ctx.near || ctx.near(nn);
  const T = s => out.push({ toast: s }), L = s => out.push({ log: s });
  if (m.t === 'rcs' || m.t === 'rcx') {
    if (!n || n.id !== 'ce_corrida' || !near(n)) return 'Chegue perto da Mestra Zéfira.';
    if (m.t === 'rcx') { delete c.rc; out.push({ race: { st: 'fail' } }); T('Corrida cancelada.'); return true; }
    if (!c.wg) return '🪽 Você precisa de asas equipadas para correr.';
    c.rc = { t0: now, i: 0 }; out.push({ race: { st: 'go', i: 0, n: SKY.rings.length, t0: now } }, { sfx: 'questAccept' });
    L(`<span style="color:#9fe7ff">🏁 Valendo! Voe (2 toques no espaço e segure) pelos ${SKY.rings.length} anéis, na ordem. Limite: ${SKY.lim / 60000} min.</span>`); return true;
  }
  if (m.t === 'ibau') {
    if (!n || !n.ibau || !near(n)) return 'Chegue perto do baú.';
    c.isc = c.isc || {}; const until = c.isc[n.isl] || 0;
    if (until > now) { const h = Math.ceil((until - now) / 60000); return `O baú está vazio. Volta a se encher em ${h >= 60 ? Math.floor(h / 60) + ' h ' + (h % 60) + ' min' : h + ' min'}.`; }
    c.isc[n.isl] = now + SKY.cd; for (const k in c.isc) if (c.isc[k] < now) delete c.isc[k];
    const pz = skyPrize(c, out, spawn, { g: 12, pena: 2 + Math.floor(Math.random() * 3), crist: Math.random() < .5 ? 1 : 0, pot: 3, eq: .35, ep: .25 });
    L(`<span style="color:#ffd86a">🎁 Baú das Nuvens: ${pz}</span>`); out.push({ sfx: 'questDone' }, { ibau: { id: n.isl, until: c.isc[n.isl] } }); return true;
  }
  if (m.t === 'msg') {
    if (!n || n.id !== 'ce_carteiro' || !near(n)) return 'Chegue perto da Carteira Pluma.';
    if (c.msd === dayKey(now)) return 'Hoje as cartas já foram entregues. Volte amanhã!';
    if (!c.wg) return '🪽 Só quem tem asas consegue entregar a tempo.';
    const to = pick(SKY.msgNpc), tn = npcById(to); c.ms = { st: 0, to, from: n.id, until: now + skyMsgTime(n, tn) };
    out.push({ msgr: c.ms }); L(`<span style="color:#ffe8a8">📨 Leve a carta para <b>${tn.name}</b> em ${Math.round((c.ms.until - now) / 1000)} s!</span>`); return true;
  }
  if (m.t === 'msd') {
    const s = c.ms; if (!s || !n || n.id !== s.to) return 'Esta carta não é para esta pessoa.';
    if (!near(n)) return 'Chegue perto para entregar.';
    if (now > s.until) { delete c.ms; out.push({ msgr: null }); return '⏱️ Prazo esgotado! Volte à Carteira Pluma para tentar de novo.'; }
    s.st++;
    if (s.st >= SKY.msgN) { delete c.ms; c.msd = dayKey(now); const pz = skyPrize(c, out, spawn, { g: 25, xp: .06, pena: 4, crist: 1, eq: .5, ep: .3 });
      L(`<span style="color:#ffe8a8">📨 Todas as cartas entregues! ${pz}</span>`); out.push({ msgr: null }, { sfx: 'questDone' }); return true; }
    const nx = pick(SKY.msgNpc.filter(q => q !== n.id)), tn = npcById(nx); s.from = n.id; s.to = nx; s.until = now + skyMsgTime(n, tn);
    out.push({ msgr: s }, { sfx: 'questAccept' }); L(`<span style="color:#ffe8a8">📨 Carta ${s.st}/${SKY.msgN} entregue! Agora leve a próxima para <b>${tn.name}</b> em ${Math.round((s.until - now) / 1000)} s.</span>`); return true;
  }
  return null;
}
/* chefe de mundo celeste: só a SOMBRA aparece no chão (o dragão voa alto). Quem está no chão bate na sombra; quem voa leva bolas de fogo. */
MT.wb_c = wbMob('dragao', { br: 1.6, n: 'Dragão das Nuvens', lv: [385, 385], hp: 6000000, atk: 7000, def: 2100, rng: 0, atkInt: 1e9, spd: 0, aggro: 0, h: 9, sc: 1, invis: 1, xp: Math.round(xpNeed(385) * .12), gold: [0, 0], mats: { penaceleste: 1, cristalvento: 1, essencia: 1 } });
OG.wb_c = { sf: 'do Dragão das Nuvens', col: '#eaf6ff', col2: '#2ab8c8', el: 'ice', ft: 'crown', vset: 2, wd: 1, am: 1.25 };
QNAME.wb_c = 'Dragão das Nuvens';
if (CEP.isl && CEP.isl.i5) ZONES.push({ t: 'wb_c', x: CEP.isl.i5.x, z: CEP.isl.i5.z, r: 11, n: 1, wb: 1, sky: 1, col: '#9fe7ff', name: '☁️ Céu do Mosteiro das Nuvens' });
/* ===== fim SISTEMAS DO CÉU ===== */
NPCS.push({ id: 'asas', name: 'Serafim, o Vendedor de Asas', icon: '🪽', x: 40, z: -34, col: '#9ab8ff', tabs: ['asas'], greet: 'Asas não se compram com ouro... só com ouro E lendas. Derrote todos os grandes chefes dos campos do mundo e eu vendo as minhas.', hat: '#e8f0ff' });
for (const n of NPCS) if (n.tabs && n.tabs.includes('engastar') && !n.tabs.includes('gemasa')) n.tabs.push('gemasa');   // v3.4: aba de gemas de asa
/* ====================== FUNÇÕES DE REGRA ====================== */
const MON_TOWN_R = 15;
R.TOWN_R = MON_TOWN_R;
R.TOWNS = WORLD.CITY.filter((c) => c.safe).map((c) => ({ x: c.x, z: c.z, r: c.h, h: c.h, sq: 1 }));   // v3.0.0: zonas seguras = dentro dos muros (a Cidade das Máquinas não é segura)
R.TXP_HIT = 0.06;   // v3.3.0: 0,06% por golpe (antes 0,2%; e 0,5% na v2.5.2) • v2.5.2: XP técnica — % por golpe de habilidade (monstros e fantoche); 100% = +1 ponto de habilidade
R.inTown = (x, z) => { for (const t of R.TOWNS) if (Math.abs(x - t.x) < t.h && Math.abs(z - t.z) < t.h) return true; return false; };
const eff = (it, k) => (it[k] || 0) * (1 + .12 * (it.plus || 0));
const nm = it => it.k === 'wg' ? ((WINGS[it.id] || {}).n || 'Asas') : it.k === 'mt' ? 'Montaria: ' + ((MTS[it.id] || {}).n || '?') : it.k === 'fz' ? 'Fantasia: ' + ((FZS[it.id] || {}).n || '?') : it.k === 'pet' ? ((PETS[it.id] || {}).n || 'Mascote') : it.k === 'tix' ? 'Ingresso: ' + ((DUNGEONS.find(d => d.id === it.id) || {}).name || 'Calabouço') : it.k === 'eq' ? it.name + (it.plus ? ' +' + it.plus : '') + (it.sl ? ' ' + Array.from({ length: it.sl }, (_, i) => it.gm && it.gm[i] ? '◆' : '◇').join('') : '') : it.k === 'mat' ? MATS[it.id].n : it.k === 'pot' ? POTS[it.id].n : (it.n + ' ouro');
for (const d of DUNGEONS) d.price = Math.round(d.price / 3 / 100) * 100;   // v3.6.4: ingressos de TODOS os calabouços custam 1/3 do preço antigo
const sellPrice = it => it.bd || it.k === 'fz' || it.k === 'mt' ? 0 : it.k === 'wg' ? Math.round(((WINGS[it.id] || {}).price || 0) * .1) : it.k === 'pet' ? Math.round(((PETS[it.id] || {}).price || 0) * .1) : it.k === 'eq' && it.slot === 'cape' ? it.ilvl * 40 : it.k === 'eq' ? Math.round((it.ilvl * 5 + 5) * (1 + it.rar * 1.1) * (1 + it.plus * .6) * (1 + (it.sl || 0) * .5) * .5 * (it.wb ? 4 : 1)) : (it.k === 'mat' ? MATS[it.id].v : it.k === 'tix' ? Math.round(((DUNGEONS.find(d => d.id === it.id) || {}).price || 0) * .1) : POTS[it.id].v);
const MAXPLUS = 10;
/** chave de "modelo" do item para o histórico de preços do leilão: itens iguais (nome, nível, raridade, refino, engastes) compartilham o histórico */
const hkeyOf = it => it.k === 'eq' ? ['eq', it.slot, it.name, it.rar, it.ilvl, it.plus || 0, it.sl || 0].join('|') : it.k + ':' + it.id;
const upRate = p => [1, 1, 1, .85, .7, .55, .4, .3, .2, .12][p] || 0;
const upCost = it => { const p = it.plus || 0; return { ferro: p + 1, essencia: p >= 4 ? Math.floor(p / 2) : 0, gold: Math.round(40 * Math.pow(p + 1, 1.7)) }; };
const slotPool = cls => cls === 'cavaleiro' ? ['weapon', 'armor', 'helmet', 'boots', 'ring', 'bracelet', 'earring', 'weapon'] : ['weapon', 'armor', 'helmet', 'boots', 'ring', 'bracelet', 'earring', 'weapon'];
/** Origem sorteada para itens sem monstro (caixas, missões): um monstro com nível próximo do item. */
const originFor = ilvl => { const c = Object.keys(MT).filter(k => OG[k] && !k.startsWith('dg_') && !MT[k].wb && MT[k].lv[0] <= ilvl + 4 && MT[k].lv[1] >= ilvl - 8); return c.length ? pick(c) : undefined; };

/** Capas: sem raridade, atributos fixos. 'm' = estola azul (magos), 'p' = capa vermelha (físicos). */
/** Estilo da capa de cada classe: p = capa vermelha (físico), m = estola azul (mágico), a = manto encapuzado (assassino). */
const capeKind = cls => cls === 'assassino' ? 'a' : (bcOf(cls) === 'mago' || cls === 'arqueiro' || cls === 'pierrot') ? 'm' : 'p';
const isMag = cls => capeKind(cls) === 'm';
const CAPEWHO = { p: 'Tanque, Guerreiro e Cavaleiro Pesado', m: 'Arqueiro, Mago e Pierrot', a: 'Assassino' };
function capeStats(it) {
  const m = it.cs === 'm', a = it.cs === 'a', L = it.ilvl;
  it.rar = 0; it.plus = 0; it.atk = 0; it.def = Math.round(1 + L * (m ? .25 : a ? .35 : .5)); it.hp = Math.round(L * (m ? 3 : a ? 3.5 : 4));
  it.bon = a ? { agi: Math.max(1, Math.round(L / 5)), str: Math.max(1, Math.round(L / 9)), vit: Math.max(1, Math.round(L / 10)) } : m ? { int: Math.max(1, Math.round(L / 5)), agi: Math.max(1, Math.round(L / 10)), vit: Math.max(1, Math.round(L / 10)) } : { str: Math.max(1, Math.round(L / 6)), agi: Math.max(1, Math.round(L / 8)), vit: Math.max(1, Math.round(L / 10)) };
  it.icon = m ? '🧣' : a ? '🥷' : '🧥'; delete it.sl; delete it.gm; delete it.mo; return it;
}
function genCape(ilvl, cls, name) {
  ilvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(ilvl))); const tier = ilvl >= 68 ? 9 : ilvl >= 56 ? 8 : ilvl >= 44 ? 7 : Math.min(6, Math.floor(ilvl / 4)), kind = capeKind(cls), m = kind === 'm';
  const it = { k: 'eq', slot: 'cape', ilvl, rar: 0, req: Math.max(1, ilvl - 1), plus: 0, cs: kind, hp: 0, atk: 0, def: 0, bon: {} };
  it.name = kind === 'a' ? (tier > 6 ? XCA[tier - 7] : CAN[tier]) : tier > 6 ? (m ? XCM : XCP)[tier - 7] : (m ? CMN : CPN)[tier]; if (name) it.name = name; return capeStats(it);
}
function rarRoll(b) { b = b || 0; const r = Math.random(), k = 1 + b; if (r < .02 * k) return 3; if (r < .12 * k) return 2; if (r < .4 + .05 * b) return 1; return 0; }
/** Gera um equipamento. `cls` fixa a classe da arma; sem ela, 70% de chance de ser da classe do dono (`owner`). */
/* v2.3.3: o Cavaleiro não tem mais o espaço de escudo — a arma dele é "espada e escudo" num item só:
   ataque de arma + metade da defesa/vida que um escudo do mesmo nível daria. Escudos antigos somem (cleanItem). */
const KS_SH = .5;
/* v6.6.1: CADA CLASSE COM A SUA ARMA. Bardo, Clérigo, Lanceiro e Monge usam os itens da família de outra classe (mesmos atributos, mesmo leilão),
   mas o item aparece com o nome e o desenho da arma deles. cw = classe que dá o nome; quem é da família original volta a ver o nome original. */
const ARMA = { clerigo: ['Livro', '📖'], bardo: ['Alaúde', '🎻'], lanceiro: ['Lança', '🔱'], monge: ['Faixa', '👊'] };
const ARMAN = {
  clerigo: ['Livro de Orações', 'Livro de Salmos', 'Livro Arcano', 'Livro Rúnico', 'Livro Estelar', 'Livro Abissal', 'Livro Dracônico'],
  bardo: ['Alaúde de Madeira', 'Alaúde de Viagem', 'Alaúde Encantado', 'Alaúde Rúnico', 'Alaúde Estelar', 'Alaúde Abissal', 'Alaúde Dracônico'],
  lanceiro: ['Lança Enferrujada', 'Lança de Ferro', 'Lança de Aço', 'Lança Rúnica', 'Lança Lendária', 'Lança Abissal', 'Lança Dracônica'],
  monge: ['Faixa de Pano', 'Faixa de Couro', 'Faixa de Aço', 'Faixa Rúnica', 'Faixa do Eclipse', 'Faixa Abissal', 'Faixa Dracônica'] };
let ARMAT = null;
const armaT = () => { if (ARMAT) return ARMAT; ARMAT = {}; const gen = (n, w) => n.replace(/^\S+/, w).replace(/(Rúnic|Faraônic|Dracônic|Etern|Sombri|Alad|Solar)[oa]?\b/g, (m, q) => q === 'Solar' ? m : q + (/^(Lança|Faixa)/.test(w) ? 'a' : 'o'));
  for (const c in ARMA) { const f = CLASSES[c].bc, B = [...WN[f], ...XN.weapon[f], AXN.weapon[f], WXN.weapon[f], SXN.weapon[f]], M = B.map((n, i) => i < 7 ? ARMAN[c][i] : gen(n, ARMA[c][0])), V = B.map(n => n.replace(/^Cajado/, 'Livro')); (ARMAT[f] = ARMAT[f] || { B, C: {} }).C[c] = M; if (c === 'clerigo') ARMAT[f].V = V; }
  return ARMAT; };
/** põe no item da família o nome, o ícone e a marca da arma da classe cls (ou devolve o nome original) */
function armaDe(cls, it) {
  if (!it || it.k !== 'eq' || it.slot !== 'weapon' || !it.cls || it.wb) return it; const F = armaT()[it.cls]; if (!F || wcOf(cls) !== it.cls) return it;
  const al = ARMA[cls] ? cls : ''; if ((it.cw || '') === al && !(al === '' && /(^|★ )Livro /.test(it.name || ''))) return it;
  const alvo = al ? F.C[al] : F.B; let k = -1, de = ''; for (const L of [F.B, ...Object.values(F.C), F.V || []]) L.forEach((n, i) => { if (n.length > de.length && String(it.name || '').includes(n)) { k = i; de = n; } });
  if (k >= 0) it.name = it.name.replace(de, alvo[k]); else if (al) it.name = it.name.replace(/^(★ )?(Foice|Lâmina|Katana|Cajado|Montante|Adaga)\b/, '$1' + ARMA[al][0]); it.icon = al ? ARMA[al][1] : CLASSES[it.cls].wi; if (al) it.cw = al; else delete it.cw; return it;
}
/** mochila e equipamentos do personagem */
const armasDe = c => { if (!c) return c; for (const L of [c.inv, c.eq && Object.values(c.eq)]) if (L) for (const it of L) if (it && it.slot === 'weapon') armaDe(c.cls, it); return c; };
function genItem(slot, ilvl, rar, cls, owner, sl, mo) {
  if (slot === 'weapon' && ARMA[cls || owner]) { const q = cls || owner; return armaDe(q, genItem(slot, ilvl, rar, cls && bcOf(q), bcOf(q), sl, mo)); }   // v6.6.1
  if (slot === 'weapon' && (cls || owner) === 'druida' && (cls || Math.random() < .7)) return axw(genItem('weapon', ilvl, rar, 'tanque', 'tanque', sl, mo));   // v4.46.0
  if (cls) cls = bcOf(cls); if (owner) owner = bcOf(owner);   // v4.43.0: Necromante e Druida usam as armas do Mago
  rar = Math.max(0, Math.min(RAR.length - 1, rar | 0));   /* v4.6.3: raridade fora da tabela (ex.: 4) travava a entrega da missão */
  ilvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(ilvl) || 1));   // v4.4.4: nenhum item passa do nível máximo (caixas somavam até +2 ao seu nível)
  if (mo === true) mo = originFor(ilvl);
  let ax = null;   // v1.93: Astral — até 3 atributos aleatórios fora do engaste; quanto melhores, mais rara a peça
  if (mo && OG[mo] && OG[mo].vset === 2 && slot !== 'cape') { ax = rollAstralAttr(slot, slot === 'weapon' ? (cls || owner) : owner, rar); rar = Math.max(rar, ax.rar); }
  const tier = ilvl >= 120 ? 11 : ilvl >= 90 ? 10 : ilvl >= 68 ? 9 : ilvl >= 56 ? 8 : ilvl >= 44 ? 7 : Math.min(6, Math.floor(ilvl / 4)), mult = RAR[rar].m, j = () => rnd(.92, 1.08);
  const it = { k: 'eq', slot, ilvl, rar, req: Math.max(1, ilvl - 1), plus: 0, bon: {}, hp: 0, atk: 0, def: 0 };
  if (slot === 'weapon') { cls = cls || (Math.random() < .7 && owner ? owner : pick(Object.keys(CLASSES).filter((k) => !CLASSES[k].gm && !CLASSES[k].bc))); it.cls = cls; it.name = tier > 6 ? XN.weapon[cls][tier - 7] : WN[cls][tier]; it.atk = Math.round((3 + ilvl * 1.7) * mult * j()); it.icon = CLASSES[cls].wi;
    if (cls === 'cavaleiro') { it.def = Math.round((3 + ilvl * 1.3) * mult * j() * KS_SH); it.hp = Math.round(ilvl * 3 * mult * KS_SH); it.icon = '🗡️🛡️'; } }
  else if (slot === 'shield') { it.cls = 'cavaleiro'; it.name = tier > 6 ? XN.shield[tier - 7] : SHN[tier]; it.def = Math.round((3 + ilvl * 1.3) * mult * j()); it.hp = Math.round(ilvl * 3 * mult); it.icon = '🛡️'; }
  else if (slot === 'armor') { it.name = tier > 6 ? XN.armor[tier - 7] : AN[tier]; it.def = Math.round((2 + ilvl) * mult * j()); it.icon = '🥋'; }
  else if (slot === 'helmet') { it.name = tier > 6 ? XN.helmet[tier - 7] : HN[tier]; it.def = Math.round((1 + ilvl * .6) * mult * j()); it.icon = '🪖'; }
  else if (slot === 'boots') { it.name = tier > 6 ? XN.boots[tier - 7] : BN[tier]; it.def = Math.round((1 + ilvl * .5) * mult * j()); it.hp = Math.round(ilvl * 2 * mult); it.icon = '👢'; }
  else if (slot === 'bracelet') { it.name = tier > 6 ? XN.bracelet[tier - 7] : BRN[tier]; it.atk = Math.round((1 + ilvl * .45) * mult * j()); it.def = Math.round((1 + ilvl * .3) * mult * j()); it.icon = '📿'; }
  else if (slot === 'earring') { it.name = tier > 6 ? XN.earring[tier - 7] : ERN[tier]; it.hp = Math.round(ilvl * 5 * mult); it.def = Math.round((1 + ilvl * .25) * mult * j()); it.icon = '🧿'; }
  else { it.name = tier > 6 ? XN.ring[tier - 7] : RN[tier]; it.atk = Math.round((1 + ilvl * .6) * mult * j()); it.hp = Math.round(ilvl * 4 * mult); it.icon = '💍'; }
  if (mo && OG[mo] && OG[mo].vset === 2) {   // v1.92 — Astral: sempre o visual Astral e +12% nos atributos base
    const sb = OG[mo].dk && slot !== 'cape' && Math.random() >= DK_AST;   // v3.5.1: nas Terras Mortas cai Sombrio OU Astral
    it.name = (OG[mo].wd ? (slot === 'weapon' ? WXN.weapon[it.cls] : WXN[slot]) : sb ? (slot === 'weapon' ? SXN.weapon[it.cls] : SXN[slot]) : (slot === 'weapon' ? AXN.weapon[it.cls] : AXN[slot])) || it.name;   // v4.8: Vento
    if (sb) it.dc = Math.floor(Math.random() * DKC.length); else if (OG[mo].dk) it.ast = 1;
    const am = ogMult(mo); it.atk = Math.round(it.atk * am); it.def = Math.round(it.def * am); it.hp = Math.round(it.hp * am);
  } else if (mo && OG[mo] && OG[mo].vset) {   // v1.70 — Vulcânia: Dracônico (comum/incomum) ou Solar (raro/épico), no lugar do nome por nível
    const sol = rar >= 2, L = { weapon: [WN[it.cls] || [], (XN.weapon[it.cls] || [])], shield: [SHN, XN.shield], armor: [AN, XN.armor], helmet: [HN, XN.helmet], boots: [BN, XN.boots], bracelet: [BRN, XN.bracelet], earring: [ERN, XN.earring], ring: [RN, XN.ring] }[slot];
    if (L) it.name = (sol ? L[1][0] : L[0][6]) || it.name;
  }
  if (mo && OG[mo]) { it.mo = mo; it.name += ' ' + OG[mo].sf; }
  if (rar >= 2) { if (!it.mo) it.name += ' ' + pick(SUF); const st = ['str', 'agi', 'int', 'vit']; for (let n = 0; n < rar - 1; n++) { const s = pick(st); it.bon[s] = (it.bon[s] || 0) + Math.max(1, Math.round(ilvl / 3)); } }
  if (rar === 3) it.name = '★ ' + it.name;
  if (sl) it.sl = sl;            // encaixes (slots) para gemas — só caem em dungeons
  if (ax && ax.list.length) it.ax = ax.list;
  if (CAMC) camRoll(it);   // v5.2.0
  return weaponLook(it);
}

/* v3.5: mais monstros nas Terras Mortas — 40 zonas novas nas áreas vazias (o tipo é o da zona mais perto, então o nível da região não muda) */
ZONES.push(
  { t: 'um_zgue', x: -6.0, z: -646.0, r: 11, n: 12, col: '#5a6a5a', name: 'Margem do Lago Negro', twin: 1 },
  { t: 'um_cav', x: 126.0, z: -922.0, r: 11, n: 12, col: '#9a9a8a', name: 'Planície dos Cascos', twin: 1 },
  { t: 'um_pes', x: 278.0, z: -690.0, r: 11, n: 12, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros', twin: 1 },
  { t: 'um_pes', x: 134.0, z: -642.0, r: 11, n: 12, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros', twin: 1 },
  { t: 'um_zgue', x: -38.0, z: -726.0, r: 11, n: 12, col: '#5a6a5a', name: 'Margem do Lago Negro', twin: 1 },
  { t: 'um_cei', x: 306.0, z: -1034.0, r: 11, n: 12, col: '#3a2a4a', name: 'Jardim dos Ceifadores', twin: 1 },
  { t: 'um_bobo', x: -246.0, z: -774.0, r: 11, n: 12, col: '#8a5a7a', name: 'Jazigo do Bufão', twin: 1 },
  { t: 'um_mago', x: -174.0, z: -634.0, r: 11, n: 12, col: '#3a4a7a', name: 'Clareira dos Necromantes', twin: 1 },
  { t: 'um_mord', x: 142.0, z: -810.0, r: 11, n: 12, col: '#2a2a3a', name: 'Solar Abandonado', twin: 1 },
  { t: 'um_mord', x: 250.0, z: -754.0, r: 11, n: 12, col: '#2a2a3a', name: 'Solar Abandonado', twin: 1 },
  { t: 'um_pant', x: 106.0, z: -990.0, r: 11, n: 12, col: '#3a6a3a', name: 'Foz Tóxica', twin: 1 },
  { t: 'um_zgue', x: 62.0, z: -638.0, r: 11, n: 12, col: '#5a6a5a', name: 'Margem do Lago Negro', twin: 1 },
  { t: 'um_bobo', x: -306.0, z: -806.0, r: 11, n: 12, col: '#8a5a7a', name: 'Jazigo do Bufão', twin: 1 },
  { t: 'um_cvg', x: -142.0, z: -858.0, r: 11, n: 12, col: '#8a8a7a', name: 'Covas da Guarda', twin: 1 },
  { t: 'um_cvg', x: -194.0, z: -814.0, r: 11, n: 12, col: '#8a8a7a', name: 'Covas da Guarda', twin: 1 },
  { t: 'um_mord', x: 170.0, z: -874.0, r: 11, n: 12, col: '#2a2a3a', name: 'Solar Abandonado', twin: 1 },
  { t: 'um_gordo', x: -14.0, z: -782.0, r: 11, n: 12, col: '#7a5a3a', name: 'Cratera Podre', twin: 1 },
  { t: 'um_pes', x: 214.0, z: -650.0, r: 11, n: 12, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros', twin: 1 },
  { t: 'um_fogo', x: -306.0, z: -634.0, r: 11, n: 12, col: '#c86a2a', name: 'Bosque em Chamas', twin: 1 },
  { t: 'um_cei', x: 162.0, z: -1034.0, r: 11, n: 12, col: '#3a2a4a', name: 'Jardim dos Ceifadores', twin: 1 },
  { t: 'um_lan', x: -306.0, z: -1066.0, r: 11, n: 12, col: '#7a7a6a', name: 'Túmulos da Lança', twin: 1 },
  { t: 'um_mago', x: -190.0, z: -758.0, r: 11, n: 12, col: '#3a4a7a', name: 'Clareira dos Necromantes', twin: 1 },
  { t: 'um_zb', x: -134.0, z: -918.0, r: 11, n: 12, col: '#5a6a48', name: 'Cais dos Afogados', twin: 1 },
  { t: 'um_lord', x: 270.0, z: -986.0, r: 11, n: 12, col: '#8a7a3a', name: 'Muralha dos Lordes', twin: 1 },
  { t: 'um_zgue', x: 14.0, z: -698.0, r: 11, n: 12, col: '#5a6a5a', name: 'Margem do Lago Negro', twin: 1 },
  { t: 'um_esp', x: -54.0, z: -674.0, r: 11, n: 12, col: '#2a5a2a', name: 'Raízes Negras', twin: 1 },
  { t: 'um_zb', x: -10.0, z: -934.0, r: 11, n: 12, col: '#5a6a48', name: 'Cais dos Afogados', twin: 1 },
  { t: 'um_pes', x: 122.0, z: -754.0, r: 11, n: 12, col: '#6a6a7a', name: 'Trincheira dos Cavaleiros', twin: 1 },
  { t: 'um_esp', x: -94.0, z: -746.0, r: 11, n: 12, col: '#2a5a2a', name: 'Raízes Negras', twin: 1 },
  { t: 'um_bobo', x: -306.0, z: -938.0, r: 11, n: 12, col: '#8a5a7a', name: 'Jazigo do Bufão', twin: 1 },
  { t: 'um_lord', x: 302.0, z: -858.0, r: 11, n: 12, col: '#8a7a3a', name: 'Muralha dos Lordes', twin: 1 },
  { t: 'um_fogo', x: -246.0, z: -712.0, r: 11, n: 12, col: '#c86a2a', name: 'Bosque em Chamas', twin: 1 },
  { t: 'um_pir', x: -110.0, z: -962.0, r: 11, n: 12, col: '#4a5a5a', name: 'Praia dos Ossos', twin: 1 },
  { t: 'um_cei', x: 174.0, z: -934.0, r: 11, n: 12, col: '#3a2a4a', name: 'Jardim dos Ceifadores', twin: 1 },
  { t: 'um_fant', x: -254.0, z: -1070.0, r: 11, n: 12, col: '#4a8aaa', name: 'Campo dos Lamentos', twin: 1 },
  { t: 'um_cav', x: 118.0, z: -874.0, r: 11, n: 12, col: '#9a9a8a', name: 'Planície dos Cascos', twin: 1 },
  { t: 'um_mord', x: 218.0, z: -870.0, r: 11, n: 12, col: '#2a2a3a', name: 'Solar Abandonado', twin: 1 },
  { t: 'um_pant', x: 82.0, z: -942.0, r: 11, n: 12, col: '#3a6a3a', name: 'Foz Tóxica', twin: 1 },
  { t: 'um_fant', x: -174.0, z: -1018.0, r: 11, n: 12, col: '#4a8aaa', name: 'Campo dos Lamentos', twin: 1 },
  { t: 'um_zarq', x: -182.0, z: -918.0, r: 11, n: 12, col: '#5a4a3a', name: 'Sepulturas Rasas', twin: 1 },
  { t: 'um_veu', x: -182, z: -1056, r: 11, n: 14, col: '#8ab8d8', name: 'Névoa dos Véus' },
  { t: 'um_veu', x: -138, z: -984, r: 11, n: 12, col: '#8ab8d8', name: 'Névoa dos Véus', twin: 1 },
  { t: 'um_vulto', x: -42, z: -900, r: 11, n: 14, col: '#3a3c44', name: 'Vale dos Vultos' },
  { t: 'um_vulto', x: 78, z: -896, r: 11, n: 12, col: '#3a3c44', name: 'Vale dos Vultos', twin: 1 },
  { t: 'um_marm', x: -154, z: -820, r: 11, n: 14, col: '#b8b8b0', name: 'Procissão de Mármore' },
  { t: 'um_marm', x: -150, z: -748, r: 11, n: 12, col: '#b8b8b0', name: 'Procissão de Mármore', twin: 1 },
  { t: 'um_noiva', x: 2, z: -740, r: 11, n: 14, col: '#3a5a50', name: 'Véus do Lago Negro' },
  { t: 'um_noiva', x: 30, z: -660, r: 11, n: 12, col: '#3a5a50', name: 'Véus do Lago Negro', twin: 1 },
  { t: 'um_dama', x: 174, z: -832, r: 11, n: 14, col: '#5a6a3a', name: 'Jardim da Dama Putrefata' },
  { t: 'um_dama', x: 230, z: -788, r: 11, n: 12, col: '#5a6a3a', name: 'Jardim da Dama Putrefata', twin: 1 });
/* ====================== v3.5: CONJUNTO SOMBRIO (Terras Mortas) ======================
   Os itens "Astrais" que caem nas Terras Mortas e nos 5 calabouços dela (origens um_* e u1_..u5_) viram o conjunto SOMBRIO:
   metade cai Sombria e metade Astral (DK_AST, it.ast = 1); mesmo drop, mesma chance e mesmos atributos do Astral (OG.vset = 2, +12%), só muda o nome e o visual — peças PRETAS com detalhes coloridos.
   it.dc = cor dos detalhes (0 vermelho • 1 dourado • 2 roxo), sorteada no drop. Muda com as Tintas do ferreiro (50 milhões cada):
   clique na tinta na mochila e depois no item Sombrio (mochila ou equipado). Com a armadura Sombria a capa fica preta e com as pontas rasgadas. */
const DKC = [{ n: 'Vermelho', p: 'vermelhos', t: 'Tinta Vermelha', c: '#a8101e', g: '#ff1a2a' }, { n: 'Dourado', p: 'dourados', t: 'Tinta Dourada', c: '#c8962a', g: '#ffc83a' }, { n: 'Roxo', p: 'roxos', t: 'Tinta Roxa', c: '#6a2ac8', g: '#a050ff' }];
const DYE_PRICE = 5e7;
const SXN = { weapon: { tanque: 'Gancho Sombrio', pierrot: 'Florete Sombrio', assassino: 'Adaga Sombria', cavaleiro: 'Espada Sombria', guerreiro: 'Montante Sombrio', arqueiro: 'Arco Sombrio', mago: 'Cajado Sombrio' },
  armor: 'Armadura Sombria', helmet: 'Elmo Sombrio', boots: 'Botas Sombrias', ring: 'Anel Sombrio', bracelet: 'Bracelete Sombrio', earring: 'Brinco Sombrio', shield: 'Escudo Sombrio' };
for (const k in OG) if (/^(um|u[1-5])_/.test(k) && OG[k] && OG[k].vset === 2) OG[k] = Object.assign({}, OG[k], { dk: 1 });
DKC.forEach((d, i) => { MATS['tinta' + i] = { n: d.t, i: '🎨', v: Math.round(DYE_PRICE * .1), dye: i }; });
const isDk = it => !!(it && it.k === 'eq' && it.slot !== 'cape' && !it.ast && it.mo && OG[it.mo] && OG[it.mo].dk);
/** v3.5.1: chance de a peça das Terras Mortas vir ASTRAL (it.ast = 1: visual e nome Astral); o resto vem Sombrio */
const DK_AST = .5;
/** cor válida nos itens Sombrios; itens das Terras Mortas que caíram antes da v3.5 (nome Astral) ganham cor sorteada e o nome Sombrio */
const dkFix = it => { if (!it || it.k !== 'eq') return it; if (it.ast && !(it.mo && OG[it.mo] && OG[it.mo].dk && it.slot !== 'cape')) delete it.ast; else if (it.ast) it.ast = 1; if (isDk(it)) { if (!(Number.isInteger(it.dc) && it.dc >= 0 && it.dc < DKC.length)) { it.dc = Math.floor(Math.random() * DKC.length); it.name = dkName(it); } } else delete it.dc; return it; };
/** nome Sombrio da peça (troca o nome-base Astral, mantém origem e ★) */
const dkName = it => { const b = (it.slot === 'weapon' ? SXN.weapon[it.cls] : SXN[it.slot]), a = (it.slot === 'weapon' ? AXN.weapon[it.cls] : AXN[it.slot]);
  return b && a && typeof it.name === 'string' ? it.name.replace(a, b) : it.name; };
/* ====================== GEMAS (engastes ◇) ======================
   Cada gema ocupa UM engaste (◇) de um equipamento e dá um bônus fixo.
   Categoria: 'w' = só em ARMAS • 'a' = armaduras, elmo, botas, escudo e acessórios. O grau define o preço da gema.
   Regras: a mesma opção pode repetir em vários engastes do item; engaste ocupado pode ser trocado (a gema antiga é destruída); capas não têm engastes. */
const GRADES = [
  { id: 'low',  n: 'Bruta',     en: 'Rough',     p: 2e6,  c: '#8fd07a' },
  { id: 'med',  n: 'Polida',    en: 'Polished',  p: 5e6,  c: '#5fb4ff' },
  { id: 'high', n: 'Facetada',  en: 'Faceted',    p: 1e7,  c: '#c58bff' },
  { id: 'hst',  n: 'Radiante',  en: 'Radiant', p: 2e7,  c: '#ffb347' },
  { id: 'ext',  n: 'Suprema',   en: 'Supreme', p: 4e7,  c: '#ff5a5a' }];
const EXT_PRICE = 6e7, MAX_SLOTS = 3;
/** v = valor por gema • u = unidade • sc:1 = o valor é multiplicado pelo nível (ilvl) do equipamento • k = atributo afetado */
const GEMS = [
  // ---------- ARMA ----------
  { id: 'w_ampe', cat: 'w', g: 4, n: 'Gema da Lâmina Eterna',      o: 'Potência Física',          k: 'ampE', v: 8,   u: '%',  d: 'Cada 8 de Potência soma +100 de Ataque (vale nas habilidades e no ataque básico). Classes físicas: Guerreiro, Cavaleiro Pesado, Tanque, Assassino e Arqueiro.' },
  { id: 'w_ampm', cat: 'w', g: 4, n: 'Gema do Arcano Eterno',      o: 'Potência Arcana',          k: 'ampM', v: 8,   u: '%',  d: 'Cada 8 de Potência soma +100 de Ataque Mágico (vale nas habilidades e no ataque básico). Classes mágicas: Mago e Pierrot.' },
  { id: 'w_crit', cat: 'w', g: 4, n: 'Gema do Olho de Águia',      o: 'Chance de Crítico',                    k: 'crit', v: 4,   u: '%',  d: 'Aumenta a chance de acerto crítico.' },
  { id: 'w_cdmg', cat: 'w', g: 3, n: 'Gema da Fúria Rubra',        o: 'Impacto Crítico',                    k: 'cdmg', v: 15,  u: '%',  d: 'Aumenta o dano dos acertos críticos.' },
  { id: 'w_atk',  cat: 'w', g: 1, n: 'Gema da Presa Afiada',       o: 'Ataque',                          k: 'atkE', v: .38, sc: 1,  d: 'Soma ataque ao seu dano base (classes físicas: Guerreiro, Cavaleiro Pesado, Tanque, Assassino e Arqueiro). Cresce com o nível do equipamento.' },
  { id: 'w_matk', cat: 'w', g: 1, n: 'Gema da Chama Mística',      o: 'Ataque Mágico',                   k: 'atkM', v: .38, sc: 1,  d: 'Soma ataque mágico ao seu dano base (classes mágicas: Mago e Pierrot). Cresce com o nível do equipamento.' },
  { id: 'w_acc',  cat: 'w', g: 2, n: 'Gema da Pontaria Certeira',  o: 'Quebra de Armadura',                    k: 'pen',  v: 5,   u: '%',  d: 'Seus golpes ignoram parte da defesa do alvo (reduzida pelo "Anular Quebra de Armadura" do adversário).' },
  { id: 'w_add',  cat: 'w', g: 2, n: 'Gema do Golpe Sombrio',      o: 'Dano Bônus',                  k: 'add',  v: .17, sc: 1,  d: 'Soma dano fixo a CADA golpe, depois da defesa do alvo. Cresce com o nível do equipamento.' },
  { id: 'w_cmax', cat: 'w', g: 3, n: 'Gema do Limite Supremo',     o: 'Limite de Crítico',  k: 'cmax', v: 4,   u: '%',  d: 'Aumenta o limite máximo da chance de crítico (normalmente 52%, no máximo 95%).' },
  // ---------- ARMADURA (armadura, elmo, botas, escudo, anéis, braceletes e brincos) ----------
  { id: 'a_ampe', cat: 'a', g: 4, n: 'Gema do Guardião Eterno',    o: 'Potência Física',          k: 'ampE', v: 8,   u: '%',  d: 'Cada 8 de Potência soma +100 de Ataque (vale nas habilidades e no ataque básico). Classes físicas: Guerreiro, Cavaleiro Pesado, Tanque, Assassino e Arqueiro.' },
  { id: 'a_ampm', cat: 'a', g: 4, n: 'Gema do Sábio Eterno',       o: 'Potência Arcana',          k: 'ampM', v: 8,   u: '%',  d: 'Cada 8 de Potência soma +100 de Ataque Mágico (vale nas habilidades e no ataque básico). Classes mágicas: Mago e Pierrot.' },
  { id: 'a_cmax', cat: 'a', g: 3, n: 'Gema do Horizonte Infinito', o: 'Limite de Crítico',             k: 'cmax', v: 2,   u: '%',  d: 'Aumenta o limite máximo da chance de crítico (normalmente 52%, no máximo 95%).' },
  { id: 'a_crit', cat: 'a', g: 4, n: 'Gema da Visão Aguçada',      o: 'Chance de Crítico',                    k: 'crit', v: 2,   u: '%',  d: 'Aumenta a chance de acerto crítico.' },
  { id: 'a_hp',   cat: 'a', g: 0, n: 'Gema da Vida Plena',         o: 'Vida',                              k: 'hp',   v: 2,   sc: 1,  d: 'Aumenta a vida máxima. Cresce com o nível do equipamento.' },
  { id: 'a_mp',   cat: 'a', g: 0, n: 'Gema da Mente Clara',        o: 'Mana',                              k: 'mp',   v: 1.5, sc: 1,  d: 'Aumenta a mana máxima. Cresce com o nível do equipamento.' },
  { id: 'a_def',  cat: 'a', g: 1, n: 'Gema da Muralha',            o: 'Defesa',                          k: 'def',  v: .5,  sc: 1,  d: 'Aumenta a defesa. Cresce com o nível do equipamento.' },
  { id: 'a_drate',cat: 'a', g: 2, n: 'Gema do Baluarte',           o: 'Chance de Bloqueio',                  k: 'drate',v: 1.5, u: '%',  d: 'Chance de bloquear por completo um ataque (reduzida pelo "Anular Bloqueio" do adversário).' },
  { id: 'a_eva',  cat: 'a', g: 2, n: 'Gema do Vento Ligeiro',      o: 'Esquiva',                          k: 'eva',  v: .8,  u: '%',  d: 'Aumenta a chance de esquivar de ataques (reduzida pela Mira do adversário).' },
  { id: 'a_lhp',  cat: 'a', g: 2, n: 'Gema Sanguínea',             o: 'Roubo de Vida',                  k: 'lhp',  v: .5,  u: '%',  d: 'Você recupera vida igual a uma parte do dano que causa a cada golpe.' },
  { id: 'a_lmp',  cat: 'a', g: 1, n: 'Gema Lunar',                 o: 'Roubo de Mana',                  k: 'lmp',  v: .3,  u: '%',  d: 'Você recupera mana igual a uma parte do dano que causa.' },
  { id: 'a_rhp',  cat: 'a', g: 1, n: 'Gema da Seiva Viva',         o: 'Recuperação de Vida',               k: 'rhp',  v: .15, u: '%/s', d: 'Recupera vida a cada segundo, inclusive em combate.' },
  // ---------- NOVOS: ARMA ----------
  { id: 'w_hit',   cat: 'w', g: 2, n: 'Gema da Mira Perfeita',          o: 'Mira',                                  k: 'acc',      v: 2,   u: '%', d: 'Reduz a Esquiva do adversário em PvP (cada 1% de Mira tira 1% da Esquiva dele).' },
  { id: 'w_ircr',  cat: 'w', g: 3, n: 'Gema do Caçador Implacável',     o: 'Anular Guarda de Crítico',      k: 'ignRcrit', v: 2,   u: '%', d: 'Diminui a Guarda de Crítico do adversário (PvP).' },
  { id: 'w_ircd',  cat: 'w', g: 3, n: 'Gema do Golpe Devastador',       o: 'Anular Guarda de Impacto',     k: 'ignRcdmg', v: 3,   u: '%', d: 'Diminui a Guarda de Impacto do adversário (PvP).' },
  { id: 'w_irdm',  cat: 'w', g: 2, n: 'Gema do Rompe-Escudo',           o: 'Anular Amortecimento',                k: 'ignRdmg',  v: .25, sc: 1, d: 'Diminui o Amortecimento do adversário (PvP). Cresce com o nível do equipamento.' },
  { id: 'w_irbl',  cat: 'w', g: 2, n: 'Gema do Quebra-Guarda',          o: 'Anular Bloqueio',                        k: 'ignBlock', v: 2,   u: '%', d: 'Diminui a Chance de Bloqueio do adversário (PvP).' },
  // ---------- NOVOS: ARMADURA ----------
  { id: 'a_irpe',  cat: 'a', g: 3, n: 'Gema da Pele de Pedra',          o: 'Anular Quebra de Armadura',                      k: 'ignPen',   v: 2,   u: '%', d: 'Reduz a Quebra de Armadura do adversário contra você (PvP).' },
  { id: 'a_irac',  cat: 'a', g: 2, n: 'Gema do Olhar Turvo',            o: 'Anular Mira',                          k: 'ignAcc',   v: 2,   u: '%', d: 'Reduz a Mira do adversário contra você (PvP).' },
  { id: 'a_rdmg',  cat: 'a', g: 1, n: 'Gema da Pele Grossa',            o: 'Amortecimento',                        k: 'rdmg',     v: .25, sc: 1, d: 'Diminui uma quantidade fixa do dano de cada golpe recebido (mínimo 1). Cresce com o nível do equipamento.' },
  { id: 'a_rcrt',  cat: 'a', g: 3, n: 'Gema do Escudo Firme',           o: 'Guarda de Crítico',              k: 'rcrit',    v: 1.5, u: '%', d: 'Reduz a chance de o adversário acertar críticos em você (PvP).' },
  { id: 'a_rcdm',  cat: 'a', g: 3, n: 'Gema da Couraça Rubra',          o: 'Guarda de Impacto',             k: 'rcdmg',    v: 3,   u: '%', d: 'Reduz o dano extra dos críticos que você recebe (PvP).' },
  { id: 'a_ramp',  cat: 'a', g: 3, n: 'Gema do Véu Arcano',             o: 'Guarda de Potência',              k: 'ramp',     v: 3,   u: '%', d: 'Reduz a Potência das habilidades do adversário contra você (PvP).' },
  { id: 'a_lhpu',  cat: 'a', g: 3, n: 'Gema da Sede Rubra',             o: 'Sede de Vida',               k: 'lhpUp',    v: 1,   u: '%', d: 'Soma % ao Roubo de Vida. Com pelo menos 2% aqui, a Vida por Golpe passa a funcionar.' },
  { id: 'a_lmpu',  cat: 'a', g: 2, n: 'Gema da Sede Azul',              o: 'Sede de Mana',               k: 'lmpUp',    v: .5,  u: '%', d: 'Soma % ao Roubo de Mana. Com pelo menos 2% aqui, a Mana por Golpe passa a funcionar.' },
  { id: 'a_lhpl',  cat: 'a', g: 2, n: 'Gema do Cálice Vital',           o: 'Vida por Golpe',     k: 'lhpLim',   v: .2,  sc: 1, d: 'A cada golpe, recupera esse tanto de HP por monstro atingido. Só funciona com pelo menos 2% de Sede de Vida.' },
  { id: 'a_lmpl',  cat: 'a', g: 1, n: 'Gema do Cálice Arcano',          o: 'Mana por Golpe',     k: 'lmpLim',   v: .15, sc: 1, d: 'A cada golpe, recupera esse tanto de MP por monstro atingido. Só funciona com pelo menos 2% de Sede de Mana.' }];
/** v3.8.6: sem teto para a soma dos atributos (gemas, atributos do item, mascote e asas) — antes Amp. parava em 200, Chance de Crítico em 40 etc.
 *  Ficam só as travas de combate: Chance de Crítico no máximo 95% (CRIT_CAP + Limite de Crítico), Chance de Bloqueio 50% e Guarda de Impacto 90%. */
const GCAP = {}, GCAPL = {};
const CRIT_CAP = 52;   // chance de crítico máxima base (%) — sobe com "Limite de Crítico", no máximo 95%
const GEMD = {};
for (const g of GEMS) { GEMD[g.id] = g; MATS['g_' + g.id] = { n: g.n, i: '💎', v: Math.round(GRADES[g.g].p * .1), gem: g.id }; }
MATS.pcaminho = { n: 'Pedra do Caminho', i: '🧭', v: 1e5 };   // v5.2.0
MATS.g_ext = { n: 'Cinzel de Engaste', i: '🔳', v: Math.round(EXT_PRICE * .1), ext: 1 };
/* ====================== MASCOTES (v1.80) ======================
   Item k:'pet' (não empilha). Até 2 equipados por personagem (c.pets). Cada mascote tem engastes (◇) próprios: começa com
   rar+2 e o Cinzel de Engaste aumenta até 10. Só aceitam GEMAS DE MASCOTE (mesmos atributos das gemas normais, com 1/3 do valor),
   no máximo 2 gemas do mesmo atributo por mascote. Valor das gemas "por nível" usa PET_IL. Os mascotes pegam ouro do chão sozinhos
   e, conforme a configuração (c.pcf), itens por raridade. */
const PET_IL = 100, PET_MAXSL = 10, PET_EQ = 2, PET_DROP = .0001, PET_DROP_LV = 100;
const PRAR = [{ n: 'Comum', c: '#cfd6dd' }, { n: 'Incomum', c: '#6fdc7f' }, { n: 'Raro', c: '#5fb4ff' }, { n: 'Lendário', c: '#ffb347' }];
const PETS = {
  slime:  { n: 'Slime', i: '🟢', rar: 0, price: 5e7, mv: 'hop', sc: .62, d: 'Vai pulando atrás de você, com a coroa de ouro da Rainha Gosma.' },
  golem:  { n: 'Mini Golem', i: '🗿', rar: 1, price: 8.5e7, mv: 'walk', sc: .62, d: 'Anda pesado atrás de você, com runas azuis acesas no peito.' },
  coruja: { n: 'Coruja Sábia', i: '🦉', rar: 2, price: 1.15e8, mv: 'fly', sc: .56, d: 'Voa ao seu lado, com grandes olhos âmbar que não perdem nada.' },
  fant:   { n: 'Fantasminha', i: '👻', rar: 2, price: 1.15e8, mv: 'float', sc: .56, d: 'Espectro encapuzado que flutua atrás de você com a lanterna de chama azul.' },
  drag:   { n: 'Dragãozinho', i: '🐉', rar: 3, price: 1.5e8, mv: 'fly', sc: .56, d: 'Filhote de dragão que voa ao lado do seu ombro.' },
  fenix:  { n: 'Fênix Solar', i: '🐦', rar: 3, price: 1.5e8, mv: 'fly', sc: .56, d: 'Voa em círculos acima de você com asas de fogo.' }};
const newPet = id => ({ k: 'pet', id, sl: PETS[id].rar + 2 });
/* ====================== FANTASIAS (v1.82) ======================
   Item k:'fz' (n = 1, não empilha). Compradas com DIAMANTES (c.dia) na loja 💎 (GM: grátis). Só 1 equipada (c.fzq): troca a aparência do personagem
   inteiro (a arma da classe continua na mão) e esconde a capa/manto. A versão ♂ ou ♀ é escolhida pelo sexo do personagem. Sem atributos.
   Negociáveis por ouro na troca e no leilão; podem ir para o baú; não são vendidas ao comerciante. */
const FZ_PRICE = [500, 850, 1150, 1500];
const FZS = {
  escolar: { n: 'Academia Sakura', i: '🎒', rar: 0, m: 'Aluno (gakuran)', f: 'Aluna (marinheiro)' },
  soldado: { n: 'Patrulha de Elite', i: '🪖', rar: 0, m: 'Soldado', f: 'Soldada' },
  cowboy:  { n: 'Xerife do Deserto', i: '🤠', rar: 0, m: 'Cowboy', f: 'Cowgirl' },
  abobora: { n: 'Abóbora Encantada', i: '🎃', rar: 0, m: 'Rei Abóbora', f: 'Bruxinha da Abóbora' },
  pirata:  { n: 'Capitão dos Sete Mares', i: '☠️', rar: 1, m: 'Pirata', f: 'Corsária' },
  natal:   { n: 'Ajudante do Noel', i: '🎅', rar: 1, m: 'Noel', f: 'Mamãe Noel' },
  ninja:   { n: 'Sombra do Clã Kage', i: '🥷', rar: 1, m: 'Ninja', f: 'Kunoichi' },
  samurai: { n: 'Samurai da Lua', i: '⛩️', rar: 2, m: 'Samurai', f: 'Onna-bugeisha' },
  robo:    { n: 'Autômato de Engrenagens', i: '🤖', rar: 2, m: 'Autômato', f: 'Autômata' },
  vampiro: { n: 'Conde da Meia-Noite', i: '🧛', rar: 2, m: 'Conde', f: 'Condessa' },
  realeza: { n: 'Majestade de Valdoria', i: '👑', rar: 3, m: 'Rei', f: 'Rainha' },
  anjo:    { n: 'Anjo da Aurora', i: '😇', rar: 3, m: 'Anjo Guardião', f: 'Anjo da Aurora' },
  demonio: { n: 'Diabrete das Brasas', i: '😈', rar: 3, m: 'Diabrete', f: 'Diabinha' },
  /* v4.69.0 (nv = só no corpo novo) */
  viking:  { n: 'Jarl do Norte', i: '🪓', rar: 1, m: 'Jarl', f: 'Valquíria', nv: 1 },
  farao:   { n: 'Faraó Dourado', i: '🐍', rar: 2, m: 'Faraó', f: 'Rainha do Nilo', nv: 1 },
  kitsune: { n: 'Espírito da Raposa', i: '🦊', rar: 3, m: 'Sacerdote de cinco caudas', f: 'Sacerdotisa de sete caudas', nv: 1 },
  estelar: { n: 'Arquimago Estelar', i: '🌌', rar: 3, m: 'Arquimago', f: 'Astróloga', nv: 1 },
  /* v4.84.0: liberadas para todos. "gm: 1" numa linha = em teste, só a conta GM vê e pega */
  cacador:    { n: 'Caçador de Dragões', i: '🐲', rar: 2, m: 'Caçador', f: 'Caçadora', nv: 1 },
  inquisidor: { n: 'Inquisidor', i: '🎩', rar: 1, m: 'Inquisidor', f: 'Inquisidora', nv: 1 },
  gelo:       { n: 'Realeza do Gelo', i: '❄️', rar: 3, m: 'Rei do Gelo', f: 'Rainha do Gelo', nv: 1 },
  corsario:   { n: 'Capitão Corsário', i: '⚓', rar: 2, m: 'Corsário', f: 'Capitã Corsária', nv: 1 },
  caido:      { n: 'Cavaleiro Caído', i: '🔥', rar: 3, m: 'Cavaleiro Caído', f: 'Cavaleira Caída', nv: 1 },
  floresta:   { n: 'Guardião da Floresta', i: '🌿', rar: 2, m: 'Guardião', f: 'Guardiã', nv: 1 },
  lich:       { n: 'Rei Lich', i: '💀', rar: 3, m: 'Rei Lich', f: 'Rainha Lich', nv: 1 },
  cervo:      { n: 'Espírito do Cervo', i: '🦌', rar: 3, m: 'Espírito do Cervo', f: 'Espírito da Corça', nv: 1 },
  /* v4.82.0: fx = efeito que a fantasia solta o tempo todo (FZFX no index.html) */
  tempestade: { n: 'Senhor da Tempestade', i: '⛈️', rar: 3, m: 'Senhor da Tempestade', f: 'Senhora da Tempestade', nv: 1, fx: 'raio' },
  condutor:   { n: 'Condutor Arcano', i: '⚡', rar: 3, m: 'Condutor', f: 'Condutora', nv: 1, fx: 'choque' },
  nevasca:    { n: 'Arauto da Nevasca', i: '🌨️', rar: 3, m: 'Arauto da Nevasca', f: 'Arauta da Nevasca', nv: 1, fx: 'gelo' },
  cinzas:     { n: 'Andarilho das Cinzas', i: '🌫️', rar: 3, m: 'Andarilho', f: 'Andarilha', nv: 1, fx: 'fumaca' },
  inferno:    { cab: 1, n: 'Avatar do Inferno', i: '🌋', rar: 3, m: 'Avatar do Inferno', f: 'Avatar das Chamas', nv: 1, fx: 'fogo' },
  peste:      { n: 'Alquimista da Peste', i: '☣️', rar: 3, m: 'Alquimista', f: 'Alquimista da Peste', nv: 1, fx: 'veneno' },
  alvorada:   { n: 'Arauto da Alvorada', i: '🌅', rar: 3, m: 'Arauto da Alvorada', f: 'Arauta da Alvorada', nv: 1, fx: 'luz' },
  vazio:      { n: 'Arauto do Vazio', i: '🕳️', rar: 3, m: 'Arauto do Vazio', f: 'Arauta do Vazio', nv: 1, fx: 'vazio' }};
/* v4.83.0: caminho automático (A* na grade de 2 m) para o jogador, os bots e os monstros: fila em memória fixa, vizinhos pré-calculados e mapa de regiões ligadas
   (não procura o que não tem caminho). Mesmos caminhos de antes, ~10 a 35x mais rápido. okf(c, r) = casa andável; clear = linha reta livre. Medido contra o navcat 0.5: ~2,5 a 7x mais rápido */
const mkNav = (okf,clear)=>{const W=WORLD,NX=W.NX,NZ=W.NZ,CS=W.CS,N=NX*NZ,L=new Uint8Array(N);for(let r=0;r<NZ;r++)for(let c=0;c<NX;c++)L[r*NX+c]=okf(c,r)?1:0;
 const VZ=new Uint8Array(N),DI=[1,-1,NX,-NX,NX+1,-NX+1,NX-1,-NX-1],DC=[1,-1,0,0,1,1,-1,-1],DR=[0,0,1,-1,1,-1,1,-1],K=[1,1,1,1,1.4142,1.4142,1.4142,1.4142],q=(c,r)=>c>=0&&r>=0&&c<NX&&r<NZ&&L[r*NX+c];
 for(let r=0;r<NZ;r++)for(let c=0;c<NX;c++)if(L[r*NX+c]){let m=0;for(let d=0;d<8;d++)if(q(c+DC[d],r+DR[d])&&(d<4||q(c+DC[d],r)&&q(c,r+DR[d])))m|=1<<d;VZ[r*NX+c]=m;}
 const IL=new Int32Array(N),st=new Int32Array(N);let ni=0;for(let i=0;i<N;i++)if(L[i]&&!IL[i]){ni++;let n=0;st[n++]=i;IL[i]=ni;while(n){const k=st[--n],m=VZ[k];for(let d=0;d<8;d++)if(m>>d&1){const j=k+DI[d];if(!IL[j]){IL[j]=ni;st[n++]=j;}}}}
 const g=new Float32Array(N),fr=new Int32Array(N),se=new Int32Array(N),dn=new Int32Array(N),H=new Int32Array(1<<19),F=new Float32Array(1<<19);let S=0;
 const near=(c,r,il,mr=30)=>{const t=(a,b)=>q(a,b)&&(!il||IL[b*NX+a]===il)?b*NX+a:-1;let i=t(c,r);if(i>=0)return i;for(let R_=1;R_<mr;R_++){let b=-1,bd=1e9;for(let a=-R_;a<=R_;a++)for(const [x,y] of[[a,-R_],[a,R_],[-R_,a],[R_,a]]){i=t(c+x,r+y);if(i>=0&&x*x+y*y<bd){bd=x*x+y*y;b=i;}}if(b>=0)return b;}return -1;};
 function find(x0,z0,x1,z1,max=90000){if(clear(x0,z0,x1,z1))return[{x:x1,z:z1}];const c0=Math.floor((x0-W.X0)/CS),r0=Math.floor((W.Z1-z0)/CS),c1=Math.floor((x1-W.X0)/CS),r1=Math.floor((W.Z1-z1)/CS);let s=near(c0,r0),e0=near(c1,r1);if(s<0||e0<0)return null;
  if(IL[s]!==IL[e0]){const e=near(c1,r1,IL[s],5);if(e>=0)e0=e;else{const q_=near(c0,r0,IL[e0],5);if(q_<0)return null;s=q_;}}   // ponto numa casinha isolada: usa a vizinha que tem ligação
  const T=e0,tc=T%NX,tr=(T/NX)|0;S++;let n=0,it=0;const h=i=>{const a=Math.abs(i%NX-tc),b=Math.abs(((i/NX)|0)-tr);return (a>b?a+.4142*b:b+.4142*a)*1.05;};
  const push=(i,f)=>{let k=n++;while(k>0){const p=(k-1)>>1;if(F[p]<=f)break;F[k]=F[p];H[k]=H[p];k=p;}F[k]=f;H[k]=i;};
  se[s]=S;g[s]=0;fr[s]=-1;push(s,h(s));let ok=false;
  while(n&&it++<max){const i=H[0];n--;if(n){const f=F[n],v=H[n];let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(F[c]>=f)break;F[k]=F[c];H[k]=H[c];k=c;}F[k]=f;H[k]=v;}
   if(i===T){ok=true;break;}if(dn[i]===S)continue;dn[i]=S;const m=VZ[i],gi=g[i];for(let d=0;d<8;d++)if(m>>d&1){const j=i+DI[d];if(dn[j]===S)continue;const G=gi+K[d];if(se[j]===S&&G>=g[j])continue;se[j]=S;g[j]=G;fr[j]=i;push(j,G+h(j));}}
  if(!ok)return null;const P=[];for(let i=T;i!==-1;i=fr[i])P.push({x:W.X0+(i%NX+.5)*CS,z:W.Z1-(((i/NX)|0)+.5)*CS});P.reverse();P[P.length-1]={x:x1,z:z1};
  const out=[];let cur={x:x0,z:z0},k=0;while(k<P.length){let far=k;let a=k,b=Math.min(P.length-1,k+40);while(b>a){const m=(a+b+1)>>1;if(clear(cur.x,cur.z,P[m].x,P[m].z)){a=m;}else b=m-1;}far=a;out.push(P[far]);cur=P[far];k=far+1;}return out;}
 return{find,ni};};
const FXN = { raio: 'solta raios', choque: 'solta choques', gelo: 'solta gelo', fumaca: 'solta fumaça', fogo: 'solta fogo', veneno: 'solta veneno', luz: 'solta luz', vazio: 'solta energia do Vazio' };
/* v4.30.0: ARMAS — visual de cada arma pelo número da lista (1–143). it.mv = modelo da arma; it.sv = escudo do Cavaleiro. Só aparência: os atributos não mudam.
   FANTASIAS DE ARMA: mesmas regras das fantasias (k:'fz'), com wv = nº do modelo e cl = classes. À venda na loja (70% do preço do traje) e também caem em calabouços (FW_DROP por conclusão).
   Vestidas à parte (c.wfq = arma, c.sfq = escudo); a arma equipada continua valendo, muda só o visual. */
const FW_DROP = .003;
Object.assign(FZS, {
  w94: { n: 'Montante Rúnico Sombrio', i: '⚔️', rar: 3, wv: 94, cl: ['guerreiro', 'cavaleiro'] },
  w95: { n: 'Montante Sagrado', i: '⚔️', rar: 3, wv: 95, cl: ['guerreiro', 'cavaleiro'] },
  w96: { n: 'Espada de Gelo Eterno', i: '⚔️', rar: 3, wv: 96, cl: ['guerreiro', 'cavaleiro'] },
  w97: { n: 'Espada de Lava', i: '⚔️', rar: 3, wv: 97, cl: ['guerreiro', 'cavaleiro'] },
  w98: { n: 'Espada Rúnica Larga', i: '⚔️', rar: 2, wv: 98, cl: ['guerreiro', 'cavaleiro'] },
  w90: { n: 'Espada do Rubi', i: '⚔️', rar: 2, wv: 90, cl: ['guerreiro', 'cavaleiro'] },
  w92: { n: 'Arco de Cristal de Gelo', i: '🏹', rar: 3, wv: 92, cl: ['arqueiro'] },
  w93: { n: 'Arco Florido', i: '🏹', rar: 2, wv: 93, cl: ['arqueiro'] },
  w81: { n: 'Lâminas da Meia-Lua', i: '🗡️', rar: 3, wv: 81, cl: ['assassino'] },
  w73: { n: 'Escudo do Leão', i: '🛡️', rar: 2, wv: 73, cl: ['cavaleiro'], sh: 1 },
  w74: { n: 'Escudo Real Ornamentado', i: '🛡️', rar: 3, wv: 74, cl: ['cavaleiro'], sh: 1 },
  w75: { n: 'Escudo de Cristal', i: '🛡️', rar: 3, wv: 75, cl: ['cavaleiro'], sh: 1 },
  w88: { n: 'Escudo Celta', i: '🛡️', rar: 2, wv: 88, cl: ['cavaleiro'], sh: 1 },
  w99: { n: 'Escudo de Espinhos', i: '🛡️', rar: 3, wv: 99, cl: ['cavaleiro'], sh: 1 },
  /* v4.66.0: modelos próprios (armas_kg.glb) para todas as classes */
  /* v5.1.0: visual novo de cada classe (em teste, só GM) */
  warlord: { n: 'Senhor da Guerra', i: '⚔️', rar: 3, m: 'Guerreiro: placas vermelhas, pele de fera e duas espadas nas costas', f: 'Guerreira: placas vermelhas, pele de fera e duas espadas nas costas' },
  leao: { n: 'Leão da Aurora', i: '🦁', rar: 3, m: 'Cavaleiro: placas brancas, leões de ouro nos ombros', f: 'Cavaleira: placas brancas, leões de ouro nos ombros' },
  colosso: { n: 'Colosso Rúnico', i: '🗿', rar: 3, m: 'Tanque: armadura de rocha com runas acesas', f: 'Tanque: armadura de rocha com runas acesas' },
  gaviao: { n: 'Olho de Gavião', i: '🪶', rar: 3, m: 'Arqueiro: couro, manto de penas e coroa de folhas', f: 'Arqueira: couro, manto de penas e coroa de folhas' },
  eclipse: { n: 'Lua Negra', i: '🌒', rar: 3, m: 'Assassino: azul-noite com lua crescente de prata', f: 'Assassina: azul-noite com lua crescente de prata' },
  arquimago: { n: 'Arquimago das Runas', i: '🔮', rar: 3, m: 'Mago: manto rúnico, cristais e aro dourado nas costas', f: 'Maga: manto rúnico, cristais e aro dourado nas costas' },
  arlequim: { n: 'Arlequim Real', i: '🃏', rar: 3, m: 'Pierrot: losangos vermelhos e chapéu de guizos', f: 'Pierrot: losangos vermelhos e chapéu de guizos' },
  ossario: { n: 'Senhor do Ossário', i: '💀', rar: 3, m: 'Necromante: costelas de osso, caveiras e coroa de ossos', f: 'Necromante: costelas de osso, caveiras e coroa de ossos' },
  ancestral: { n: 'Guardião Ancestral', i: '🦌', rar: 3, m: 'Druida: casca de árvore, folhas e galhada', f: 'Druida: casca de árvore, folhas e galhada' },
  w128: { n: 'Cajado da Fênix', i: '🪄', rar: 3, wv: 128, cl: ['mago'] },
  w129: { n: 'Cajado da Lua de Prata', i: '🌙', rar: 2, wv: 129, cl: ['mago'] },
  w130: { n: 'Cajado do Dragão de Jade', i: '🐉', rar: 3, wv: 130, cl: ['mago'] },
  w131: { n: 'Cetro do Rei Caveira', i: '💀', rar: 3, wv: 131, cl: ['necromante'] },
  w132: { n: 'Foice da Colheita Sombria', i: '☠️', rar: 3, wv: 132, cl: ['necromante'] },
  w133: { n: 'Martelo do Trovão', i: '🔨', rar: 3, wv: 133, cl: ['tanque'] },
  w134: { n: 'Marreta do Titã de Magma', i: '🌋', rar: 3, wv: 134, cl: ['tanque'] },
  w135: { n: 'Âncora do Leviatã', i: '⚓', rar: 2, wv: 135, cl: ['tanque'] },
  w136: { n: 'Machado do Cervo Ancestral', i: '🦌', rar: 3, wv: 136, cl: ['druida'] },
  w137: { n: 'Machado do Coração de Âmbar', i: '🪓', rar: 2, wv: 137, cl: ['druida'] },
  w138: { n: 'Cetro do Coringa', i: '🃏', rar: 2, wv: 138, cl: ['pierrot'] },
  w139: { n: 'Florete do Baile de Máscaras', i: '🎭', rar: 3, wv: 139, cl: ['pierrot'] },
  w140: { n: 'Presas da Naja', i: '🐍', rar: 3, wv: 140, cl: ['assassino'] },
  w141: { n: 'Garras de Obsidiana', i: '🔮', rar: 2, wv: 141, cl: ['assassino'] },
  w142: { n: 'Arco do Dragão Rubro', i: '🐲', rar: 3, wv: 142, cl: ['arqueiro'] },
  w143: { n: 'Arco Asa do Sol', i: '☀️', rar: 2, wv: 143, cl: ['arqueiro'] } ,
  /* v4.82.0: armas com efeito contínuo (armas_ke.glb); gm = em teste */
  w144: { n: 'Montante da Tempestade', i: '⛈️', rar: 3, wv: 144, cl: ['guerreiro', 'cavaleiro'], fx: 'raio' },
  w145: { n: 'Lâmina das Cinzas', i: '🌫️', rar: 3, wv: 145, cl: ['guerreiro', 'cavaleiro'], fx: 'fumaca' },
  w146: { n: 'Garras do Choque', i: '⚡', rar: 3, wv: 146, cl: ['assassino'], fx: 'choque' },
  w147: { n: 'Arco da Nevasca', i: '🏹', rar: 3, wv: 147, cl: ['arqueiro'], fx: 'gelo' },
  w148: { n: 'Cajado do Inferno', i: '🔥', rar: 3, wv: 148, cl: ['mago'], fx: 'fogo' },
  w149: { n: 'Foice da Peste', i: '☣️', rar: 3, wv: 149, cl: ['necromante'], fx: 'veneno' },
  w150: { n: 'Martelo da Alvorada', i: '🔨', rar: 3, wv: 150, cl: ['tanque'], fx: 'luz' },
  w151: { n: 'Machado da Trovoada', i: '🪓', rar: 3, wv: 151, cl: ['druida'], fx: 'raio' },
  w152: { n: 'Cetro do Vazio', i: '🕳️', rar: 3, wv: 152, cl: ['pierrot'], fx: 'vazio' } });
const wfCls = (c) => ({ lanceiro: 'guerreiro', artifice: 'tanque', bardo: 'mago', xama: 'mago', clerigo: 'mago', monge: 'assassino' })[c] || c;   // v5.1.0: fantasias de arma das classes novas
const FWK = Object.keys(FZS).filter(k => FZS[k].wv && !FZS[k].gm);
const WVN = {'1':'Montante de placas','2':'Espada longa','3':'Montante rúnico','4':'Montante rúnico','5':'Espada curta','6':'Espada longa','7':'Espada vazada','8':'Espada vazada','9':'Adaga reta','10':'Punhal','12':'Lâmina meia-lua','13':'Arco de galho','14':'Arco de caça','15':'Arco curvo','16':'Arco curvo','17':'Cajado de orbe','18':'Cajado arcano','19':'Cajado arcano','20':'Cajado arcano','21':'Martelo de guerra','22':'Machado duplo','23':'Martelo com espigão','24':'Martelo de guerra','25':'Escudo redondo','26':'Escudo de brasão','27':'Escudo da estrela','28':'Escudo da estrela','29':'Escudo de brasão','30':'Escudo de brasão','31':'Espada longa','32':'Espada longa','33':'Espada vazada','34':'Espada vazada','35':'Montante rúnico','36':'Montante rúnico','37':'Escudo de brasão','38':'Escudo da estrela','39':'Escudo da estrela','40':'Escudo redondo','41':'Escudo redondo','42':'Escudo redondo','43':'Machado duplo','44':'Montante de placas','45':'Martelo com espigão','46':'Lâmina meia-lua','48':'Cajado de orbe','49':'Arco curvo','51':'Arco de galho','52':'Adaga reta','53':'Adaga de aço','54':'Lança','55':'Foice','56':'Machado de lenhador','57':'Flecha','59':'Espada serrilhada','60':'Espada serrilhada dourada','61':'Espada larga','62':'Espada larga dourada','63':'Adaga curva','64':'Machado de ferro','65':'Machado dourado','66':'Machado de duas lâminas','67':'Martelo duplo','68':'Martelo duplo dourado','69':'Arco de madeira escura','70':'Arco dourado','71':'Flecha de aço','72':'Flecha dourada','73':'Escudo do Leão','74':'Escudo Real Ornamentado','75':'Escudo de Cristal','76':'Escudo de aço','77':'Adaga serrilhada','78':'Adaga serrilhada larga','79':'Espada da gema azul','80':'Espada da gema rubra','81':'Lâminas da Meia-Lua','82':'Sai ornamentado','83':'Adaga fina','84':'Faca curva','88':'Escudo Celta','89':'Adaga longa','90':'Espada do Rubi','92':'Arco de Cristal de Gelo','93':'Arco Florido','94':'Montante Rúnico Sombrio','95':'Montante Sagrado','96':'Espada de Gelo Eterno','97':'Espada de Lava','98':'Espada Rúnica Larga','99':'Escudo de Espinhos','100':'Escudo de madeira','101':'Escudo do sol','102':'Adaga da noite','103':'Adaga dourada','104':'Faca de caça','105':'Machado de guerra','106':'Machado de batalha','107':'Arco sombrio','108':'Arco de ouro','109':'Arco simples','110':'Arco de freixo','111':'Claymore','112':'Adaga simples','113':'Adaga de guarda','114':'Adaga de ouro','115':'Martelo de ferro','116':'Marreta','117':'Cajado de aprendiz','118':'Cajado de gelo','119':'Cajado de madeira','120':'Espada de soldado','121':'Espada de guarda','122':'Montante de ferro','123':'Montante de ouro','124':'Lança do guardião','125':'Lança dourada','126':'Foice sombria','127':'Foice carmesim','128':'Cajado da Fênix','129':'Cajado da Lua de Prata','130':'Cajado do Dragão de Jade','131':'Cetro do Rei Caveira','132':'Foice da Colheita Sombria','133':'Martelo do Trovão','134':'Marreta do Titã de Magma','135':'Âncora do Leviatã','136':'Machado do Cervo Ancestral','137':'Machado do Coração de Âmbar','138':'Cetro do Coringa','139':'Florete do Baile de Máscaras','140':'Presas da Naja','141':'Garras de Obsidiana','142':'Arco do Dragão Rubro','143':'Arco Asa do Sol','144':'Montante da Tempestade','145':'Lâmina das Cinzas','146':'Garras do Choque','147':'Arco da Nevasca','148':'Cajado do Inferno','149':'Foice da Peste','150':'Martelo da Alvorada','151':'Machado da Trovoada','152':'Cetro do Vazio'};
const WVP = {guerreiro:[[1,122,121,61,111],[2,31,32,59,44,55],[3,35,79,80,55,126],[4,36,62,123,127]],cavaleiro:[[5,120,54],[6,34,59,54],[7,33,80,124],[8,60,79,125]],assassino:[[9,112,53,89,83],[10,84,77,78,104],[52,102,63,113,82],[12,46,103,114]],arqueiro:[[13,109,110,69],[14,51],[15,49,107],[16,70,108]],mago:[[17,119],[18,48,117],[19,118],[20]],tanque:[[21,115,105,56],[22,64,106,67],[23,45,66,116],[24,43,65,68]]}, WVE = [[25,40,41,100],[26,42,38,76],[27,37,39,28],[29,30,101]];
const LANCA = [54, 124, 125], FOICE = [55, 126, 127];
/** modelo sorteado para uma arma nova (os conjuntos especiais Astral/Sombrio/Vento têm arma própria) */
function weaponLook(it) { if (it.slot !== 'weapon' || !WVP[it.cls] || (OG[it.mo] && OG[it.mo].vset === 2)) return it; it.mv = pick(WVP[it.cls][it.rar]); if (it.cls === 'cavaleiro') it.sv = pick(WVE[it.rar]);
  if (LANCA.includes(it.mv)) { it.name = it.name.replace(/(Espada|Lâmina)/, 'Lança'); it.icon = '🔱🛡️'; }
  else if (FOICE.includes(it.mv)) { it.name = it.name.replace(/Montante( [A-ZÀ-Ý][^ ]*o(?= |$))?/, (m, a) => 'Foice' + (a ? a.slice(0, -1) + 'a' : '')); it.icon = '☠️'; } return it; }
const fwOk = (c, z, sh) => !!(z && FZS[z.id] && FZS[z.id].wv && !!FZS[z.id].sh === !!sh && FZS[z.id].cl.includes(wfCls(c.cls)));
/** fantasia de arma ao concluir um calabouço: 80% das vezes é da classe do jogador */
function rollFw(c) { const mine = FWK.filter(k => FZS[k].cl.includes(wfCls(c.cls))); return newFz(pick(mine.length && Math.random() < .8 ? mine : FWK)); }
/* ====================== MONTARIAS (v2.2.9) ======================
   v2.3.0: off: 1 = fora da loja por enquanto (modelos sendo refeitos com textura); quem já tem continua com o item, mas não chama.
   Item k:'mt' (n = 1, não empilha, vinculado: não vende, não troca, não vai a leilão). Compradas com DIAMANTES na loja 💎 (GM: grátis).
   Só 1 equipada (c.mtq). Montado: +30/45/60% de velocidade (pela raridade, MT_SPD). A montaria não leva dano. */
const MT_PRICE = [600, 1000, 1400, 2000];
const MT_SPD = [.30, .45, .60, .60];   // v2.3.1: +30% na comum, +15% a cada raridade
const MTS = {
  cavalo:  { n: 'Cavalo de Batalha', i: '🐎', rar: 0, d: 'Cavalo de guerra com armadura. Fiel e resistente.' },
  veado:   { n: 'Cervo da Floresta Real', i: '🦌', rar: 0, d: 'Cervo de galhada imponente, enfeitado com folhas.' },
  cavalo2: { n: 'Corcel Sombrio', i: '🐴', rar: 1, d: 'Cavalo negro de armadura violeta e olhos em brasa.' },
  lobo:    { n: 'Lobo da Tempestade', i: '🐺', rar: 1, d: 'Lobo cinzento com sela de couro e espinhos.' },
  porco:   { n: 'Javali Couraçado', i: '🐗', rar: 1, d: 'Javali de presas enormes e sela de batalha.' },
  ave:     { n: 'Grifo Batedor', i: '🦅', rar: 2, d: 'Ave de bico forte e penas douradas e azuis. Corre sobre duas patas.' },
  urso:    { n: 'Urso Blindado', i: '🐻', rar: 2, d: 'Urso pardo com escudos e sela reforçada.' },
  /* v4.36.0 */
  alazao:  { n: 'Alazão de Viagem', i: '🐎', rar: 0, d: 'Cavalo castanho de sela preta. Manso e ligeiro.' },
  branco:  { n: 'Corcel Branco', i: '🐎', rar: 1, d: 'Cavalo branco de crina longa e arreio negro.' },
  cerval:  { n: 'Cervo-Raposa Alado', i: '🦌', rar: 1, d: 'Galhada de cervo, cauda de raposa e asas de coruja.' },
  pegaso:  { n: 'Pégaso de Guerra', i: '🐎', rar: 2, d: 'Cavalo alado com arreio de batalha trabalhado em couro.' },
  pegelo:  { n: 'Pégaso de Gelo', i: '🐎', rar: 2, d: 'Corcel das nuvens, azul como gelo antigo.' },
  lobal:   { n: 'Lobo Alado', i: '🐺', rar: 2, d: 'Lobo dos ventos que aceitou a sela. Não aceita coleira.' },
  leal:    { n: 'Leão das Brasas', i: '🦁', rar: 2, d: 'Leão de asas de obsidiana com fogo entre as penas.' },
  /* v4.90.0: montarias com EFEITO, par das fantasias com efeito. gm: 1 = em teste, só a conta GM vê e compra */
  infernal:   { n: 'Pesadelo do Inferno', i: '🐎', rar: 3, fz: 'inferno', d: 'Cavalo de carvão rachado, com crina, cauda e cascos em chamas. Combina com o Avatar do Inferno.' },
  trovao:     { n: 'Lobo do Trovão', i: '🐺', rar: 3, fz: 'tempestade', d: 'Lobo de cristais e runas acesas, com raios correndo pelo corpo. Combina com o Senhor da Tempestade.' },
  glacial:    { n: 'Urso Glacial', i: '🐻‍❄️', rar: 3, fz: 'nevasca', d: 'Urso-polar coberto de cristais de gelo, sempre dentro da própria nevasca. Combina com o Arauto da Nevasca.' },
  bobinas:    { n: 'Corcel de Bobinas', i: '🐴', rar: 3, fz: 'condutor', d: 'Armadura de cobre com bobinas que soltam arcos elétricos. Combina com o Condutor Arcano.' },
  cinzento:   { n: 'Corcel das Cinzas', i: '🐴', rar: 3, fz: 'cinzas', d: 'Couraça queimada, brasas nas rachaduras e um rastro de fumaça. Combina com o Andarilho das Cinzas.' },
  pestilento: { n: 'Javali Pestilento', i: '🐗', rar: 3, fz: 'peste', d: 'Pústulas acesas, frascos na sela e um nevoeiro tóxico em volta. Combina com o Alquimista da Peste.' },
  solaris:    { n: 'Leão da Alvorada', i: '🦁', rar: 3, fz: 'alvorada', d: 'Leão alado de juba dourada, com um sol atrás da cabeça. Combina com o Arauto da Alvorada.' },
  cosmico:    { n: 'Cervo do Vazio', i: '🦌', rar: 3, fz: 'vazio', d: 'Um céu de estrelas dentro do pelo e galhada de cristal. Combina com o Arauto do Vazio.' }};
const newMt = id => ({ k: 'mt', id, n: 1 });
const mtPrice = id => MT_PRICE[(MTS[id] || { rar: 0 }).rar];
const mtSpd = id => MT_SPD[(MTS[id] || { rar: 0 }).rar] || .2;
const DIA_MAX = 1e9;
const DIA_GOLD = 1e6;   // v2.3.4: troca na Loja de Diamantes — 💰 1.000.000 = 💎 1  (💰 100 milhões = 💎 100); só de ouro para diamante
const DIA_XMAX = 100000;   // no máximo 💎 100 mil por troca
const newFz = id => ({ k: 'fz', id, n: 1 });
const fzPrice = id => { const Z = FZS[id] || { rar: 0 }, p = FZ_PRICE[Z.rar]; return Z.wv ? Math.round(p * .7) : p; };   // v4.87.0: fantasia de arma = 70% da fantasia de corpo da mesma raridade
/** drop raro de mascote: raridade sorteada 40/30/20/10 */
function rollPet() { const W = [40, 30, 20, 10]; let r = Math.random() * 100, rar = 0; for (; rar < 3; rar++) { if (r < W[rar]) break; r -= W[rar]; } return newPet(pick(Object.keys(PETS).filter(k => PETS[k].rar === rar))); }
/** gemas de mascote: uma por atributo (a versão mais forte entre arma/armadura), com 1/3 do valor e 1/3 do preço */
const PGEMS = [];
{ const byK = {}; for (const g of GEMS) { const b = byK[g.k]; if (!b || g.v > b.v) byK[g.k] = g; }
  for (const k in byK) { const b = byK[k]; const pg = { id: 'p_' + k, cat: 'p', g: b.g, b: b.id, n: 'Gema de Mascote: ' + b.o, o: b.o, k, v: Math.round(b.v / 3 * 100) / 100, u: b.u, sc: b.sc, d: b.d + ' Versão para MASCOTES: 1/3 do valor da gema normal.' };
    PGEMS.push(pg); GEMD[pg.id] = pg; MATS['g_' + pg.id] = { n: pg.n, i: '🐾', v: Math.round(GRADES[pg.g].p / 3 * .1), gem: pg.id }; } }
/* ====================== v3.4: ASAS ======================
   Item k:'wg' (não empilha). 1 equipada (c.wg); c.wgh = escondida (só a aparência; os bônus continuam). Compradas com OURO no Vendedor de Asas
   (Aurora) depois da missão "Caçador de Lendas": derrotar todos os chefes de spot do mundo (menos os das Terras Mortas) — c.wbk.
   Engastes: começam em rar×2+3 e o Cinzel de Engaste leva até 10. Só aceitam GEMAS DE ASA (as de ARMA e as de ARMADURA com metade do valor; atributo repetido só uma vez).
   Valor "por nível" usa WG_IL. */
const WG_MAXSL = 10, WG_IL = 300;
const WINGS = {
  a1c: { n: 'Asas do Serafim de Gelo', i: '🪽', rar: 0, price: 5e8, f: 'wg_a1c', d: 'Asas de penas brancas com pontas azuis de gelo.' },
  a1i: { n: 'Asas do Corvo Abissal', i: '🪽', rar: 1, price: 1e9, f: 'wg_a1i', d: 'Asas negras de penas longas com reflexo azul.' },
  a1r: { n: 'Asas da Tempestade Sombria', i: '🪽', rar: 2, price: 1.5e9, f: 'wg_a1r', d: 'Asas de penas escuras e lâminas de cristal azul.' },
  /* v4.87.0: modelos novos feitos no kit asas/ (base.py + faz.py). gm: 1 = em teste, só a conta GM vê e compra. fx = efeito vivo (FZFX, receita "asa") */
  dragao: { n: 'Asas do Dragão Rubro', i: '🪽', rar: 2, price: 2e9, f: 'wg_dragao', fx: 'brasa', d: 'Membrana vermelha com veias, ossos cobertos de escamas e garras.' },
  gelo: { n: 'Asas da Geada Eterna', i: '🪽', rar: 2, price: 2e9, f: 'wg_gelo', fx: 'neve', d: 'Lâminas de gelo puro em leque, sempre soltando flocos.' },
  mecanica: { n: 'Asas do Autômato', i: '🪽', rar: 2, price: 2e9, f: 'wg_mecanica', fx: 'vapor', d: 'Lâminas de latão e aço, engrenagens e canos que soltam vapor.' },
  floresta: { n: 'Asas do Bosque Antigo', i: '🪽', rar: 2, price: 2e9, f: 'wg_floresta', fx: 'folha', d: 'Galhos vivos, folhas de outono e flores que se soltam ao vento.' },
  mariposa: { n: 'Asas da Mariposa Lunar', i: '🪽', rar: 2, price: 2e9, f: 'wg_mariposa', fx: 'po', d: 'Quatro asas de mariposa gigante, com olhos pintados e pó brilhante.' },
  lich: { n: 'Asas do Lich', i: '🪽', rar: 3, price: 3.5e9, f: 'wg_lich', fx: 'alma', d: 'Ossos nus e membrana rasgada com fogo das almas.' },
  vazio: { n: 'Asas do Vazio Estelar', i: '🪽', rar: 3, price: 3.5e9, f: 'wg_vazio', fx: 'estrela', d: 'Penas negras com um céu de estrelas dentro.' },
  fenix: { n: 'Asas da Fênix', i: '🪽', rar: 3, price: 3.5e9, f: 'wg_fenix', fx: 'fogo', d: 'Penas de fogo com plumas longas; as pontas queimam de verdade.' },
  serafim: { n: 'Asas do Serafim Dourado', i: '🪽', rar: 3, price: 3.5e9, f: 'wg_serafim', fx: 'luz', d: 'Seis asas brancas de borda dourada e armação de ouro.' },
  /* asas feitas SÓ de efeito: a malha é um leque de lâminas vazias e o shader (FZFX.asaM) desenha o fogo, o raio etc. em movimento */
  efogo: { n: 'Asas de Chama Viva', i: '🪽', rar: 3, price: 5e9, f: 'wg_efogo', fx: 'efogo', d: 'Asas inteiras de fogo: cada pena é uma labareda.' },
  eraio: { n: 'Asas da Tempestade', i: '🪽', rar: 3, price: 5e9, f: 'wg_eraio', fx: 'eraio', d: 'Asas de relâmpago puro, com descargas correndo de ponta a ponta.' },
  enevasca: { n: 'Asas da Nevasca', i: '🪽', rar: 3, price: 5e9, f: 'wg_enevasca', fx: 'enevasca', d: 'Vento gelado em forma de asa, com neve e cristais no ar.' },
  eluz: { n: 'Asas da Aurora Divina', i: '🪽', rar: 3, price: 5e9, f: 'wg_eluz', fx: 'luz', d: 'Penas de luz dourada, com um brilho que corre até as pontas.' },
  esombra: { n: 'Asas da Escuridão', i: '🪽', rar: 3, price: 5e9, f: 'wg_esombra', fx: 'esombra', d: 'Fumaça negra viva, com a borda ardendo em roxo.' },
  earcano: { n: 'Asas do Espírito Arcano', i: '🪽', rar: 3, price: 5e9, f: 'wg_earcano', fx: 'earcano', d: 'Quatro véus de energia azul e violeta, com veias de magia pulsando.' } };
const newWg = id => ({ k: 'wg', id, sl: WINGS[id].rar * 2 + 3 });
const WGEMS = [];
// v3.9.7: além das de ARMA, as de ARMADURA também (metade do valor) — menos os atributos que já vieram das de arma (Amp., Chance de Crítico, Crít. Máxima)
const _wgK = new Set(GEMS.filter((g) => g.cat === 'w').map((g) => g.k));
for (const b of GEMS.filter((g) => g.cat === 'w' || (g.cat === 'a' && !_wgK.has(g.k)))) { const wg = { id: 'x_' + b.id.slice(2), cat: 'x', g: b.g, b: b.id, n: 'Gema de Asa: ' + b.o, o: b.o, k: b.k, v: Math.round(b.v / 2 * 1000) / 1000, u: b.u, sc: b.sc, d: b.d + ' Versão para ASAS: metade do valor da gema de ' + (b.cat === 'w' ? 'arma' : 'armadura') + '.' };
  WGEMS.push(wg); GEMD[wg.id] = wg; MATS['g_' + wg.id] = { n: wg.n, i: '🪽', v: Math.round(GRADES[wg.g].p / 2 * .1), gem: wg.id }; }
/** chefes que contam para a missão das asas: chefes de spot do mundo (sem chefes de mundo, calabouço e Terras Mortas) */
let WBQ_ = null;
const wbq = () => WBQ_ || (WBQ_ = [...new Set(ZONES.filter((z) => { const T = MT[z.t]; return T && T.boss && !T.nq && !T.wb && !T.dg && !T.dummy && z.x < 450 && !z.t.startsWith('um_'); }).map((z) => z.t))]);
const wgUnlocked = c => !!c.gm || wbq().every((k) => c.wbk && c.wbk[k]);
function wgBossKill(c, type) { if (!wbq().includes(type)) return []; c.wbk = c.wbk || {}; if (c.wbk[type]) return []; c.wbk[type] = 1;
  const n = wbq().filter((k) => c.wbk[k]).length, tot = wbq().length;
  return [{ log: `<span style="color:#b8d8ff">🪽 Caçador de Lendas: <b>${MT[type].n}</b> derrotado (${n}/${tot}).${n === tot ? ' <b>Todas as asas estão liberadas no Vendedor de Asas (Aurora)!</b>' : ''}</span>` }].concat(n === tot ? [{ toast: '🪽 Asas liberadas!' }] : []); }
const PCF0 = () => ({ e: [1, 1, 1, 1], m: 1, s: 1, p: 1, t: 1, x: 1 });
/** configuração da coleta: e = equipamentos por raridade (comum, incomum, raro, épico) • m = materiais • s = gemas • p = poções • t = ingressos • x = mascotes */
const cleanPcf = o => { const d = PCF0(); if (!o || typeof o !== 'object') return d; const b = v => v ? 1 : 0; return { e: [0, 1, 2, 3].map(i => b(Array.isArray(o.e) ? o.e[i] : 1)), m: b(o.m), s: b(o.s), p: b(o.p), t: b(o.t), x: b(o.x) }; };
/** o mascote deve pegar este item? (ouro: sempre) */
const petWants = (cf, it) => { if (!it) return false; if (it.k === 'gold') return true; cf = cf || PCF0();
  if (it.k === 'eq') return !!cf.e[Math.max(0, Math.min(3, it.rar || 0))]; if (it.k === 'mat') return MATS[it.id] && MATS[it.id].gem ? !!cf.s : !!cf.m;
  if (it.k === 'pot') return !!cf.p; if (it.k === 'tix') return !!cf.t; if (it.k === 'pet') return !!cf.x; return false; };
const gemVal = (g, ilvl) => g.sc ? Math.max(1, Math.round(g.v * ilvl)) : g.v;
const gemTxt = (g, ilvl) => '+' + gemVal(g, ilvl).toLocaleString('pt-BR') + (g.u || '');
const gemCat = it => it && (it.slot === 'weapon' || it.slot === 'ring') ? 'w' : 'a';   // anéis contam como ARMA para as gemas
/* ---------- v1.93: ATRIBUTOS ASTRAIS (fora do engaste) ----------
   it.ax = [[idDaGema, valor], ...] (até 3, opções diferentes). São as mesmas opções das gemas de engaste da categoria da peça,
   com valor de 1 "degrau" até o valor CHEIO de uma gema (ex.: Impacto Crítico 1% a 15%). Valores altos são bem mais raros
   (peso cai exponencialmente) e deixam a peça mais rara (Incomum → Raro → ★ Épico). Gemas "× nível" guardam a fração e crescem com o nível do item. */
/* v3.7.2: atributos que já vêm no item vão de 1 até o valor da gema (antes podiam começar em 1/10 do valor, abaixo de 1).
   Gema com valor menor que 1 continua como era (1/10 do valor até o valor). */
const axSteps = g => g.v < 1 ? 10 : (!g.sc && Number.isInteger(g.v)) ? g.v : 10;
const axValAt = (g, k) => { const n = axSteps(g); if (g.v < 1) return Math.round(g.v * k / n * 1e4) / 1e4; if (!g.sc && n === g.v) return k; return Math.round((1 + (g.v - 1) * (k - 1) / Math.max(1, n - 1)) * 1e4) / 1e4; };
const axOk = (g, v, cat) => g && g.cat === cat && Number.isFinite(v) && v > 0 && v <= g.v + 1e-9;
const axPool = (cat, cls) => { const sc = cls ? schoolOf(cls) : null; return GEMS.filter(g => g.cat === cat && !(sc === 'M' && (g.k === 'ampE' || g.k === 'atkE')) && !(sc === 'E' && (g.k === 'ampM' || g.k === 'atkM'))); };
const AX_N = [.55, .87, 1];   // chance acumulada de 1 / 2 / 3 atributos
/* v3.7.1: minRar = raridade que a peça já sorteou (drop/caixa). Antes um Épico (roxo) vinha com os mesmos atributos fracos de uma peça comum
   (média de 1,5 atributo a ~32% do teto). Agora a raridade garante quantidade e piso de qualidade: Raro ≥2 atributos a ≥45% do teto, Épico 3 atributos a ≥70%. */
const AX_MIN = [{ n: 1, lo: 0 }, { n: 1, lo: 0 }, { n: 2, lo: .45 }, { n: 3, lo: .7 }];
function rollAstralAttr(slot, cls, minRar) {
  const cat = gemCat({ slot }), pool = axPool(cat, cls).slice(), list = []; let score = 0;
  const M = AX_MIN[Math.max(0, Math.min(3, minRar | 0))], r = Math.random(), n = Math.max(M.n, r < AX_N[0] ? 1 : r < AX_N[1] ? 2 : 3);
  for (let i = 0; i < n && pool.length; i++) {
    const g = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], N = axSteps(g);
    const k0 = Math.max(1, Math.ceil(M.lo * N)), w = []; let tot = 0; for (let k = k0; k <= N; k++) { const x = Math.exp(-3.2 * (k - k0) / Math.max(1, N - 1)); w.push(x); tot += x; }
    let q = Math.random() * tot, k = k0; for (; k < N; k++) { if (q < w[k - k0]) break; q -= w[k - k0]; }
    list.push([g.id, axValAt(g, k)]); score += k / N;
    for (let j = pool.length - 1; j >= 0; j--) if (pool[j].k === g.k) pool.splice(j, 1);   // sem opção repetida
  }
  const rar = score >= 2.2 ? 3 : score >= 1.4 ? 2 : score >= .7 ? 1 : 0;
  return { list, rar };
}
/** o melhor possível: 3 atributos no valor cheio (Amp. da escola + Chance de Crítico + Impacto Crítico na arma/anel; Amp. + Chance de Crítico + Limite de Crítico nas demais) */
function astralBestAttr(slot, cls) {
  const cat = gemCat({ slot }), m = schoolOf(cls) === 'M';
  const ids = cat === 'w' ? [m ? 'w_ampm' : 'w_ampe', 'w_crit', 'w_cdmg'] : [m ? 'a_ampm' : 'a_ampe', 'a_crit', 'a_cmax'];
  return ids.map(id => [id, GEMD[id].v]);
}
/** v3.5: peça Sombria com os melhores atributos, cor dc e 3 engastes vazios (presente do GM) */
function shadowBest(slot, cls, ilvl, dc) {
  const it = genItem(slot, ilvl, 3, slot === 'weapon' ? cls : undefined, cls, MAX_SLOTS, 'um_b3'); it.ax = astralBestAttr(slot, cls);
  if (it.ast) { delete it.ast; it.name = dkName(it); } it.dc = dc;
  for (const k of ['atk', 'def', 'hp']) if (it[k] > 0) it[k] = 1e12;   // cleanItem corta no máximo possível do item
  it.bon = { [CLASSES[cls].main]: 1e6 }; return cleanItem(it) || it;   // bônus inteiro no atributo principal (o máximo que um ★ pode rolar)
}
/** v4.8: peça do conjunto do VENTO com os melhores atributos e 3 engastes vazios (presente do GM) */
function windBest(slot, cls, ilvl) {
  const it = genItem(slot, ilvl, 3, slot === 'weapon' ? cls : undefined, cls, MAX_SLOTS, 'ce_b3'); it.ax = astralBestAttr(slot, cls);
  for (const k of ['atk', 'def', 'hp']) if (it[k] > 0) it[k] = 1e12;   // cleanItem corta no máximo possível do item
  it.bon = { [CLASSES[cls].main]: 1e6 }; return cleanItem(it) || it;
}
/** peça Astral com os melhores atributos e 3 engastes vazios (presente do GM) */
function astralBest(slot, cls, ilvl) {
  const mo = 'mc_b3', it = genItem(slot, ilvl, 3, slot === 'weapon' ? cls : undefined, cls, MAX_SLOTS, mo);
  it.ax = astralBestAttr(slot, cls); return it;
}
/** linhas para mostrar: [{ o, txt, full }] */
/** v3.8.4: item perfeito = pelo menos 1 atributo que já veio no item está no valor máximo da gema (vale para itens com 1, 2 ou 3 atributos) */
function axPerfect(it) { return axList(it).some(a => a.full); }
function axList(it) {
  if (!it || !Array.isArray(it.ax)) return []; const cat = gemCat(it), out = [];
  for (const [id, v] of it.ax) { const g = GEMD[id]; if (!axOk(g, v, cat)) continue;
    const val = g.sc ? Math.max(1, Math.round(v * it.ilvl)) : v;
    out.push({ o: g.o, txt: '+' + (Math.round(val * 100) / 100).toLocaleString('pt-BR') + (g.u || ''), full: v >= g.v - 1e-9 }); }
  return out;
}
/** escola de habilidades da classe: 'E' = física (Espada) • 'M' = mágica */
const schoolOf = cls => (bcOf(cls) === 'mago' || cls === 'pierrot') ? 'M' : 'E';
/** ATRIBUTOS DE ITEM (fora do engaste): só vêm em drops de CHEFE. it.xa = { cdmg | ampE | ampM | cmax : valor }.
 *  p = chance (por equipamento de chefe) • v = valores possíveis (sorteados com peso 50/35/15) */
const AMP_ATK = 100;   // v2.3.7: Ataque ganho a cada 8 de Potência
const XA = { cdmg: { p: .10, v: [8, 10, 16], n: 'Impacto Crítico' }, amp: { p: .05, v: [4, 6, 8], n: 'Potência' }, cmax: { p: .05, v: [1, 2, 3], n: 'Limite de Crítico' } };
const XA_W = [.5, .85, 1];
const xaOk = (k, v) => (k === 'cdmg' && XA.cdmg.v.includes(v)) || ((k === 'ampE' || k === 'ampM') && XA.amp.v.includes(v)) || (k === 'cmax' && XA.cmax.v.includes(v));
/** v1.71: Impacto Crítico e Potência dos itens de chefe valem 30% do número sorteado (o forte agora são as gemas). Limite de Crítico não muda. */
const XA_K = { cdmg: .3, ampE: .3, ampM: .3, cmax: 1 };
const xaEff = (k, v) => Math.round(v * (XA_K[k] || 1) * 10) / 10;
const xaName = k => k === 'cdmg' ? 'Impacto Crítico' : k === 'cmax' ? 'Limite de Crítico' : k === 'ampM' ? 'Potência Arcana' : 'Potência Física';
/** Rola os atributos de item de um equipamento dropado por chefe (cada um é sorteado separadamente). */
function rollBossAttr(it, cls) {
  if (!it || it.k !== 'eq' || it.slot === 'cape') return it;
  const tier = () => { const r = Math.random(); return r < XA_W[0] ? 0 : r < XA_W[1] ? 1 : 2; };
  const xa = {};
  if (Math.random() < XA.cdmg.p) xa.cdmg = XA.cdmg.v[tier()];
  if (Math.random() < XA.amp.p) xa[schoolOf(cls || it.cls) === 'M' ? 'ampM' : 'ampE'] = XA.amp.v[tier()];
  if (Math.random() < XA.cmax.p) xa.cmax = XA.cmax.v[tier()];
  if (Object.keys(xa).length) it.xa = xa;
  return it;
}
/** soma dos bônus das gemas dos itens EQUIPADOS (já com os tetos) */
function gemTotals(c) {
  const t = { ampE: 0, ampM: 0, crit: 0, cdmg: 0, cmax: 0, atkE: 0, atkM: 0, pen: 0, add: 0, hp: 0, mp: 0, def: 0, drate: 0, eva: 0, lhp: 0, lmp: 0, rhp: 0, acc: 0, ignPen: 0, ignAcc: 0, ignRcrit: 0, ignRcdmg: 0, ignBlock: 0, ignRdmg: 0, rdmg: 0, rcrit: 0, rcdmg: 0, ramp: 0, lhpUp: 0, lmpUp: 0, lhpLim: 0, lmpLim: 0 };
  for (const k in c.eq) { const it = c.eq[k]; if (!it) continue; if (it.xa) for (const x in it.xa) if (x in t && xaOk(x, it.xa[x])) t[x] += xaEff(x, it.xa[x]);   // atributo de item (drop de chefe)
    if (Array.isArray(it.ax)) { const cat = gemCat(it); for (const [id, v] of it.ax) { const g = GEMD[id]; if (axOk(g, v, cat)) t[g.k] += g.sc ? Math.max(1, Math.round(v * it.ilvl)) : v; } }   // v1.93: atributos Astrais
    if (!Array.isArray(it.gm)) continue; for (const id of it.gm) { const g = id && GEMD[id]; if (g && g.cat !== 'p') t[g.k] += gemVal(g, it.ilvl); } }
  for (const it of (Array.isArray(c.pets) ? c.pets : [])) { if (!it || it.k !== 'pet' || !Array.isArray(it.gm)) continue; for (const id of it.gm) { const g = id && GEMD[id]; if (g && g.cat === 'p') t[g.k] += gemVal(g, PET_IL); } }   // v1.80: gemas dos mascotes equipados
  if (c.wg && c.wg.k === 'wg' && Array.isArray(c.wg.gm)) { const nk = {}; for (const id of c.wg.gm) { const g = id && GEMD[id]; if (g && g.cat === 'x' && (nk[g.k] = (nk[g.k] || 0) + 1) <= 2) t[g.k] += gemVal(g, WG_IL); } }   // v3.4: gemas da asa equipada (v3.6.2: no máximo 2 do mesmo atributo contam)   // v3.4: gemas da asa equipada
  return t;
}
/** Sorteia um pergaminho (drops raros). Graus altos são muito mais raros; evita gemas que a classe não usa (80%). */
function rollScroll(cls, mlvl) {
  const W = mlvl >= 90 ? [24, 28, 22, 16, 10] : mlvl >= 55 ? [34, 30, 20, 11, 5] : [46, 32, 15, 5, 2];
  let r = Math.random() * W.reduce((a, b) => a + b, 0), g = 0; for (; g < 4; g++) { if (r < W[g]) break; r -= W[g]; }
  const sc = schoolOf(cls); let pool = GEMS.filter(x => x.g === g && !((sc === 'M' && (x.k === 'ampE' || x.k === 'atkE')) || (sc === 'E' && (x.k === 'ampM' || x.k === 'atkM'))));
  if (!pool.length || Math.random() < .2) pool = GEMS.filter(x => x.g === g);
  return { k: 'mat', id: 'g_' + pick(pool).id, n: 1 };
}

/* ---------- CONJUNTOS (sets): peças com a mesma ORIGEM (mo) somam bônus a cada 2/4/6 peças ---------- */
const OGK = {};     // chave canônica da origem (dg_a = múmia, dg_boss = faraó ...)
for (const k in OG) OGK[k] = OG[k].vset === 2 ? 'astral' : Object.keys(OG).find(x => OG[x] === OG[k]);   // v1.92: todas as origens Astrais formam UM conjunto
const ASTRAL = { sf: 'Astral', col: '#6ab4ff', el: 'astral' }, setOG = key => key === 'astral' ? ASTRAL : OG[key];
/** n = peças necessárias • b = bônus (valores em % ou pontos, multiplicados pelo "tier" da origem) */
const SETB = {
  fire:      [{ n: 2, b: { dmgP: 4 } },            { n: 4, b: { crit: 4, cdmg: 10 } },     { n: 6, b: { ampX: 8, pen: 5 } }],
  ice:       [{ n: 2, b: { hpP: 5 } },             { n: 4, b: { defP: 6, eva: 2 } },       { n: 6, b: { drate: 5, rhp: .4 } }],
  poison:    [{ n: 2, b: { pen: 3 } },             { n: 4, b: { dmgP: 5, lhp: 1 } },       { n: 6, b: { ampX: 6, cdmg: 15 } }],
  lightning: [{ n: 2, b: { aspd: 4 } },            { n: 4, b: { crit: 4, aspd: 4 } },      { n: 6, b: { ampX: 8, eva: 3 } }],
  gold:      [{ n: 2, b: { gf: 10 } },             { n: 4, b: { gf: 10, dmgP: 3 } },       { n: 6, b: { gf: 15, hpP: 6 } }],
  soul:      [{ n: 2, b: { mpP: 6 } },             { n: 4, b: { lmp: 1, rhp: .2 } },       { n: 6, b: { ampX: 6, lhp: 1.5 } }],
  shadow:    [{ n: 2, b: { crit: 3 } },            { n: 4, b: { cdmg: 15, eva: 2 } },      { n: 6, b: { dmgP: 6, pen: 5 } }],
  astral:    [{ n: 2, b: { dmgP: 4, hpP: 4 } },    { n: 4, b: { defP: 6, crit: 4, cdmg: 12, pen: 4 } }, { n: 6, b: { ampX: 8, dmgP: 4, lhp: 1, eva: 2 } }]};   // v1.92: o conjunto mais forte
/** rótulo e unidade de cada bônus de conjunto */
const BLAB = { dmgP: ['Dano', '%'], hpP: ['Vida máxima', '%'], mpP: ['Mana máxima', '%'], defP: ['Defesa', '%'], aspd: ['Velocidade de ataque', '%'], gf: ['Ouro obtido', '%'], crit: ['Chance de Crítico', '%'], cdmg: ['Impacto Crítico', '%'], ampX: ['Potência (8 = +100 de Ataque)', ''], pen: ['Quebra de Armadura', '%'], eva: ['Esquiva', '%'], drate: ['Chance de Bloqueio', '%'], rhp: ['Recuperação de Vida', '%/s'], lhp: ['Roubo de Vida', '%'], lmp: ['Roubo de Mana', '%'] };
/** quanto o conjunto vale: origens de monstros mais fortes dão bônus maiores (0,5× a 1,6×) */
const setTf = key => { if (key === 'astral') return 1.8; const m = MT[key]; const L = m && m.lv ? m.lv[0] : 30; return Math.max(.5, Math.min(1.6, .5 + L / 90)); };
/** v1.71: bônus de conjunto de Chance de Crítico, Impacto Crítico e Amp. de habilidades valem só 30% (o forte agora são as gemas) */
const SET_SOFT = { crit: .3, cdmg: .3, ampX: .3 };
const setVal = (v, tf, k) => Math.round(v * tf * (SET_SOFT[k] || 1) * 10) / 10;
function setCounts(c) { const n = {}; for (const k in c.eq) { const it = c.eq[k]; if (it && it.mo && OGK[it.mo]) n[OGK[it.mo]] = (n[OGK[it.mo]] || 0) + 1; } return n; }
/** conjuntos do personagem: tot = soma dos bônus ativos • act = lista de conjuntos com ≥ 2 peças */
function setBonus(c) {
  const tot = {}, act = [], cnt = setCounts(c);
  for (const key in cnt) {
    const n = cnt[key]; if (n < 2) continue; const og = setOG(key), tf = setTf(key), on = [];
    for (const t of SETB[og.el] || []) if (n >= t.n) { on.push(t.n); for (const k in t.b) tot[k] = (tot[k] || 0) + setVal(t.b[k], tf, k); }
    act.push({ key, name: og.sf, el: og.el, n, on, tf });
  }
  return { tot, act };
}
/** descrição de um conjunto (para a janela de item): cada degrau com o texto do bônus */
function setInfo(key, have) {
  const og = setOG(OGK[key] || key); if (!og) return null; const tf = setTf(OGK[key] || key);
  return { name: 'Conjunto ' + og.sf, col: og.col, tiers: (SETB[og.el] || []).map(t => ({ n: t.n, on: have >= t.n, txt: Object.keys(t.b).map(k => '+' + setVal(t.b[k], tf, k) + (BLAB[k][1] === '%/s' ? '%/s' : '%') + ' ' + BLAB[k][0]).join(' • ') })) };
}

/* ---------- lojas (preço e item dependem do personagem c) ---------- */
const SHOPS = {
  aurora: [
    { id: 'hp', i: '🧪', n: 'Poção de Vida', d: 'Recupera 40% da vida', c: () => 25, mk: () => ({ k: 'pot', id: 'hp', n: 1 }) },
    { id: 'mp', i: '🔷', n: 'Poção de Mana', d: 'Recupera 40% da mana', c: () => 25, mk: () => ({ k: 'pot', id: 'mp', n: 1 }) },
    { id: 'hp5', i: '🧪', n: 'Poção de Vida ×5', d: 'Pacote econômico', c: () => 110, mk: () => ({ k: 'pot', id: 'hp', n: 5 }) },
    { id: 'capa', i: '🧥', n: 'Capa do Aventureiro (Nv 32)', d: 'Capa vermelha — Tanque, Guerreiro e Cavaleiro Pesado. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 50000, mk: () => genCape(32, 'guerreiro', 'Capa do Aventureiro') },
    { id: 'estola', i: '🧣', n: 'Estola do Aventureiro (Nv 32)', d: 'Estola azul fina — Arqueiro, Mago e Pierrot. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 50000, mk: () => genCape(32, 'mago', 'Estola do Aventureiro') },
    { id: 'manto', i: '🥷', n: 'Manto do Aventureiro (Nv 32)', d: 'Manto encapuzado — só para o Assassino. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 50000, mk: () => genCape(32, 'assassino', 'Manto do Aventureiro') },
    { id: 'box', i: '🎁', n: 'Caixa de Equipamento', d: 'Item aleatório do seu nível. Pode vir raro ou épico!', c: c => 200 + c.level * 25, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(1, c.level + ri(0, 1)), rarRoll(.5), undefined, c.cls, 0, true) }],
  gelo: [
    { id: 'capa3', i: '🧥', n: 'Capa Glacial (Nv 90)', d: 'Capa vermelha — Tanque, Guerreiro e Cavaleiro Pesado. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 1800000, mk: () => genCape(90, 'guerreiro') },
    { id: 'estola3', i: '🧣', n: 'Estola Glacial (Nv 90)', d: 'Estola azul fina — Arqueiro, Mago e Pierrot. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 1800000, mk: () => genCape(90, 'mago') },
    { id: 'manto3', i: '🥷', n: 'Manto Glacial (Nv 90)', d: 'Manto encapuzado — só para o Assassino. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 1800000, mk: () => genCape(90, 'assassino') },
    { id: 'hp3', i: '🍷', n: 'Poção de Vida Superior', d: 'Recupera 70% da vida', c: () => 1400, mk: () => ({ k: 'pot', id: 'hp2', n: 1 }) },
    { id: 'mp3', i: '💧', n: 'Poção de Mana Superior', d: 'Recupera 70% da mana', c: () => 1400, mk: () => ({ k: 'pot', id: 'mp2', n: 1 }) },
    { id: 'hp3x5', i: '🍷', n: 'Poção de Vida Superior ×5', d: 'Pacote da nevasca', c: () => 6200, mk: () => ({ k: 'pot', id: 'hp2', n: 5 }) },
    { id: 'mp3x5', i: '💧', n: 'Poção de Mana Superior ×5', d: 'Pacote da nevasca', c: () => 6200, mk: () => ({ k: 'pot', id: 'mp2', n: 5 }) },
    { id: 'box3', i: '🎁', n: 'Caixa Glacial', d: 'Equipamento de nível 75+ (qualquer peça). Boas chances de raro/épico.', c: c => (30000 + c.level * 300) * 10, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(75, c.level) + ri(0, 3), rarRoll(1.5), undefined, c.cls, 0, true) },
    { id: 'boxw3', i: '⚔️', n: 'Caixa de Arma Glacial', d: 'Uma arma da SUA classe, nível 78+.', c: c => (60000 + c.level * 500) * 10, box: 1, mk: c => genItem('weapon', Math.max(78, c.level + 2) + ri(0, 3), rarRoll(2), c.cls, c.cls, 0, true) },
    { id: 'boxe3', i: '👑', n: 'Caixa Eterna', d: 'Equipamento de nível 90+ com chance muito alta de raro e épico.', c: () => 2500000, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(90, c.level + 4) + ri(0, 4), rarRoll(4), undefined, c.cls, 0, true) }],
  solara: [
    { id: 'capa2', i: '🧥', n: 'Capa Solar (Nv 64)', d: 'Capa vermelha — Tanque, Guerreiro e Cavaleiro Pesado. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 75000, mk: () => genCape(64, 'guerreiro') },
    { id: 'estola2', i: '🧣', n: 'Estola Solar (Nv 64)', d: 'Estola azul fina — Arqueiro, Mago e Pierrot. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 75000, mk: () => genCape(64, 'mago') },
    { id: 'manto2', i: '🥷', n: 'Manto Solar (Nv 64)', d: 'Manto encapuzado — só para o Assassino. Sem raridade, atributos fixos; brilha junto com a sua armadura.', c: () => 75000, mk: () => genCape(64, 'assassino') },
    { id: 'hp2', i: '🍷', n: 'Poção de Vida Superior', d: 'Recupera 70% da vida', c: () => 90, mk: () => ({ k: 'pot', id: 'hp2', n: 1 }) },
    { id: 'mp2', i: '💧', n: 'Poção de Mana Superior', d: 'Recupera 70% da mana', c: () => 90, mk: () => ({ k: 'pot', id: 'mp2', n: 1 }) },
    { id: 'hp2x5', i: '🍷', n: 'Poção de Vida Superior ×5', d: 'Pacote do deserto', c: () => 400, mk: () => ({ k: 'pot', id: 'hp2', n: 5 }) },
    { id: 'mp2x5', i: '💧', n: 'Poção de Mana Superior ×5', d: 'Pacote do deserto', c: () => 400, mk: () => ({ k: 'pot', id: 'mp2', n: 5 }) },
    { id: 'box2', i: '🎁', n: 'Caixa Solar', d: 'Equipamento de nível 50+ (qualquer peça). Boas chances de raro/épico.', c: c => 6000 + c.level * 120, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(50, c.level) + ri(0, 3), rarRoll(1.5), undefined, c.cls, 0, true) },
    { id: 'boxw', i: '⚔️', n: 'Caixa de Arma Solar', d: 'Uma arma da SUA classe, nível 52+.', c: c => 12000 + c.level * 200, box: 1, mk: c => genItem('weapon', Math.max(52, c.level + 2) + ri(0, 3), rarRoll(2), c.cls, c.cls, 0, true) },
    { id: 'boxf', i: '👑', n: 'Caixa Faraônica', d: 'Equipamento de nível 60+ com chance muito alta de raro e épico.', c: () => 45000, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(60, c.level + 4) + ri(0, 4), rarRoll(4), undefined, c.cls, 0, true) }],
};

/** Loja dos gemólogos: pergaminhos de opção (por categoria e grau) + cinzel de engaste. `sec` agrupa na tela. */
/* v3.7.1: forja do Ferreiro Âncora (Praia, Nv 170–198) e do Ferreiro Cinzas (Terras Mortas, Nv 200–300) — antes abriam vazias.
   Materiais novos caem dos monstros dessas regiões. E lojas próprias para Vulcânia, Praia e Terras Mortas (antes usavam a loja de Nevasca, com capas Nv 90). */
{
  Object.assign(MATS, { escamacoral: { n: 'Escama de Coral', i: '🐚', v: 1100 }, perolanegra: { n: 'Pérola Negra', i: '⚫', v: 2600 },
    cinzaespectral: { n: 'Cinza Espectral', i: '🌫️', v: 1500 }, ossomaldito: { n: 'Osso Maldito', i: '☠️', v: 3200 },
    penaceleste: { n: 'Pena Celeste', i: '🪶', v: 2200 }, cristalvento: { n: 'Cristal do Vento', i: '💠', v: 4800 } });   /* v4.8: Arquipélago Celeste */
  const REG = (t) => { for (const z of ZONES) if (z.t === t) return WORLD.regAt(z.x, z.z); return null; };
  for (const t in MT) { const T = MT[t]; if (T.dummy || T.chest || T.dg || T.wb) continue; const rg = REG(t);
    if (rg === 1200) T.mats = Object.assign({}, T.mats, T.boss ? { escamacoral: 1, perolanegra: 1, essencia: 1 } : { escamacoral: .3, perolanegra: .05, essencia: .3 });
    else if (rg === 1500) T.mats = Object.assign({}, T.mats, T.boss ? { cinzaespectral: 1, ossomaldito: 1, essencia: 1 } : { cinzaespectral: .3, ossomaldito: .05, essencia: .3 });
    else if (rg === 2100) T.mats = Object.assign({}, T.mats, T.boss ? { penaceleste: 1, cristalvento: 1, essencia: 1 } : { penaceleste: .3, cristalvento: .05, essencia: .3 });
    if (rg === 1200 || rg === 1500 || rg === 2100) { if (T.boss && !T.matMax) T.matMax = 3; } }
  const E = (id, at, n, icon, d, ing, gold, slot, lv, own, mo) => ({ id, at, n, icon, d, ing, gold, out: (cls) => genItem(slot, lv, 3, own ? cls : undefined, own ? cls : undefined, 0, mo) });
  RECIPES.push(
    { id: 'm_pot', at: 'mare_ferr', n: 'Poção de Vida Superior ×10', icon: '🍷', d: 'Cura de 70%.', ing: { escamacoral: 2, erva: 10 }, gold: 20000, out: () => ({ k: 'pot', id: 'hp2', n: 10 }) },
    E('m_arma', 'mare_ferr', 'Arma de Coral (Nv 175)', '⚒️', 'Arma da sua classe • Épico', { escamacoral: 12, perolanegra: 4, essencia: 100 }, 4000000, 'weapon', 175, 1, 'b_cara'),
    E('m_arm', 'mare_ferr', 'Armadura do Abismo Marinho (Nv 178)', '🥋', 'Épico', { escamacoral: 14, perolanegra: 3, essencia: 90 }, 3600000, 'armor', 178, 0, 'b_gol'),
    E('m_elmo', 'mare_ferr', 'Elmo da Maré (Nv 182)', '🪖', 'Épico', { escamacoral: 12, perolanegra: 3, essencia: 90 }, 3800000, 'helmet', 182, 0, 'b_ser'),
    E('m_botas', 'mare_ferr', 'Botas de Espuma (Nv 186)', '👢', 'Épico', { escamacoral: 12, perolanegra: 4, essencia: 100 }, 4200000, 'boots', 186, 0, 'b_sapo'),
    E('m_anel', 'mare_ferr', 'Anel de Pérola Negra (Nv 190)', '💍', 'Épico', { perolanegra: 8, escamacoral: 6, essencia: 110 }, 4800000, 'ring', 190, 0, 'b_pir'),
    E('m_brinco', 'mare_ferr', 'Brinco da Iara (Nv 194)', '🧿', 'Épico', { perolanegra: 8, escamacoral: 8, essencia: 120 }, 5200000, 'earring', 194, 0, 'b_sac'),
    E('m_brac', 'mare_ferr', 'Bracelete Âncora (Nv 196)', '📿', 'Épico', { perolanegra: 10, escamacoral: 8, essencia: 120 }, 5600000, 'bracelet', 196, 0, 'b_gol'),
    { id: 'u_pot', at: 'um_ferreiro', n: 'Poção de Mana Superior ×10', icon: '💧', d: 'Restaura 70% da mana.', ing: { cinzaespectral: 2, erva: 10 }, gold: 30000, out: () => ({ k: 'pot', id: 'mp2', n: 10 }) },
    E('u_arma', 'um_ferreiro', 'Arma das Cinzas (Nv 210)', '⚒️', 'Arma da sua classe • Épico', { cinzaespectral: 14, ossomaldito: 4, essencia: 140 }, 7000000, 'weapon', 210, 1, true),
    E('u_arm', 'um_ferreiro', 'Armadura do Coveiro (Nv 220)', '🥋', 'Épico', { cinzaespectral: 16, ossomaldito: 4, essencia: 140 }, 7500000, 'armor', 220, 0, true),
    E('u_elmo', 'um_ferreiro', 'Elmo Espectral (Nv 230)', '🪖', 'Épico', { cinzaespectral: 16, ossomaldito: 5, essencia: 150 }, 8500000, 'helmet', 230, 0, true),
    E('u_botas', 'um_ferreiro', 'Botas da Névoa (Nv 240)', '👢', 'Épico', { cinzaespectral: 18, ossomaldito: 6, essencia: 160 }, 9500000, 'boots', 240, 0, true),
    E('u_anel', 'um_ferreiro', 'Anel do Osso Maldito (Nv 250)', '💍', 'Épico', { ossomaldito: 10, cinzaespectral: 10, essencia: 170 }, 11000000, 'ring', 250, 0, true),
    E('u_brinco', 'um_ferreiro', 'Brinco do Lamento (Nv 260)', '🧿', 'Épico', { ossomaldito: 12, cinzaespectral: 12, essencia: 180 }, 12500000, 'earring', 260, 0, true),
    E('u_brac', 'um_ferreiro', 'Bracelete da Cripta (Nv 270)', '📿', 'Épico', { ossomaldito: 14, cinzaespectral: 14, essencia: 190 }, 14000000, 'bracelet', 270, 0, true),
    E('u_arma2', 'um_ferreiro', 'Arma do Senhor dos Mortos (Nv 290)', '💀', 'Arma da sua classe • Épico', { ossomaldito: 20, cinzaespectral: 20, essencia: 250 }, 20000000, 'weapon', 290, 1, true),
    /* v4.8: Ferreiro Zéfiro (Arquipélago Celeste) — conjunto do Vento */
    { id: 'c_pot', at: 'ce_ferreiro', n: 'Poção de Vida Superior ×10', icon: '🍷', d: 'Cura de 70%.', ing: { penaceleste: 2, erva: 10 }, gold: 40000, out: () => ({ k: 'pot', id: 'hp2', n: 10 }) },
    E('c_arma', 'ce_ferreiro', 'Arma do Vento (Nv 310)', '⚒️', 'Arma da sua classe • Épico • conjunto do Vento', { penaceleste: 16, cristalvento: 4, essencia: 200 }, 25000000, 'weapon', 310, 1, 'ce_sent'),
    E('c_arm', 'ce_ferreiro', 'Armadura Alada (Nv 320)', '🥋', 'Épico • conjunto do Vento', { penaceleste: 18, cristalvento: 5, essencia: 200 }, 27000000, 'armor', 320, 0, 'ce_guar'),
    E('c_elmo', 'ce_ferreiro', 'Elmo Alado (Nv 330)', '🪖', 'Épico • conjunto do Vento', { penaceleste: 18, cristalvento: 6, essencia: 210 }, 30000000, 'helmet', 330, 0, 'ce_golem'),
    E('c_botas', 'ce_ferreiro', 'Botas do Vento (Nv 340)', '👢', 'Épico • conjunto do Vento', { penaceleste: 20, cristalvento: 6, essencia: 220 }, 33000000, 'boots', 340, 0, 'ce_bobo'),
    E('c_anel', 'ce_ferreiro', 'Anel do Vento (Nv 350)', '💍', 'Épico • conjunto do Vento', { cristalvento: 12, penaceleste: 12, essencia: 230 }, 37000000, 'ring', 350, 0, 'ce_ogro'),
    E('c_brinco', 'ce_ferreiro', 'Brinco do Vento (Nv 360)', '🧿', 'Épico • conjunto do Vento', { cristalvento: 14, penaceleste: 14, essencia: 240 }, 41000000, 'earring', 360, 0, 'ce_dem'),
    E('c_brac', 'ce_ferreiro', 'Bracelete do Vento (Nv 370)', '📿', 'Épico • conjunto do Vento', { cristalvento: 16, penaceleste: 16, essencia: 250 }, 45000000, 'bracelet', 370, 0, 'ce_col'),
    E('c_arma2', 'ce_ferreiro', 'Arma do Dragão Celeste (Nv 390)', '🐉', 'Arma da sua classe • Épico • conjunto do Vento', { cristalvento: 24, penaceleste: 24, essencia: 320 }, 60000000, 'weapon', 390, 1, 'ce_b3'));
  /* lojas por região: capas, poções e caixas no nível do mapa */
  const CP = 'Capa vermelha — Tanque, Guerreiro e Cavaleiro Pesado.', EP = 'Estola azul fina — Arqueiro, Mago e Pierrot.', MP_ = 'Manto encapuzado — só para o Assassino.', FX = ' Sem raridade, atributos fixos; brilha junto com a sua armadura.';
  const regShop = (tag, nm, capeLv, capeC, potC, boxLv, boxK, wLv, eLv, eC) => [
    { id: 'capa_' + tag, i: '🧥', n: `Capa ${nm} (Nv ${capeLv})`, d: CP + FX, c: () => capeC, mk: () => genCape(capeLv, 'guerreiro', `Capa ${nm}`) },
    { id: 'estola_' + tag, i: '🧣', n: `Estola ${nm} (Nv ${capeLv})`, d: EP + FX, c: () => capeC, mk: () => genCape(capeLv, 'mago', `Estola ${nm}`) },
    { id: 'manto_' + tag, i: '🥷', n: `Manto ${nm} (Nv ${capeLv})`, d: MP_ + FX, c: () => capeC, mk: () => genCape(capeLv, 'assassino', `Manto ${nm}`) },
    { id: 'hp_' + tag, i: '🍷', n: 'Poção de Vida Superior', d: 'Recupera 70% da vida', c: () => potC, mk: () => ({ k: 'pot', id: 'hp2', n: 1 }) },
    { id: 'mp_' + tag, i: '💧', n: 'Poção de Mana Superior', d: 'Recupera 70% da mana', c: () => potC, mk: () => ({ k: 'pot', id: 'mp2', n: 1 }) },
    { id: 'hp5_' + tag, i: '🍷', n: 'Poção de Vida Superior ×5', d: 'Pacote econômico', c: () => potC * 4.5, mk: () => ({ k: 'pot', id: 'hp2', n: 5 }) },
    { id: 'mp5_' + tag, i: '💧', n: 'Poção de Mana Superior ×5', d: 'Pacote econômico', c: () => potC * 4.5, mk: () => ({ k: 'pot', id: 'mp2', n: 5 }) },
    { id: 'box_' + tag, i: '🎁', n: `Caixa ${nm}`, d: `Equipamento de nível ${boxLv}+ (qualquer peça). Boas chances de raro/épico.`, c: c => Math.round(boxK * (1 + c.level / 100)), box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(boxLv, c.level) + ri(0, 3), rarRoll(1.5), undefined, c.cls, 0, true) },
    { id: 'boxw_' + tag, i: '⚔️', n: `Caixa de Arma ${nm}`, d: `Uma arma da SUA classe, nível ${wLv}+.`, c: c => Math.round(boxK * 2 * (1 + c.level / 100)), box: 1, mk: c => genItem('weapon', Math.max(wLv, c.level + 2) + ri(0, 3), rarRoll(2), c.cls, c.cls, 0, true) },
    { id: 'boxe_' + tag, i: '👑', n: `Caixa Lendária ${nm}`, d: `Equipamento de nível ${eLv}+ com chance muito alta de raro e épico.`, c: () => eC, box: 1, mk: c => genItem(pick(slotPool(c.cls)), Math.max(eLv, c.level + 4) + ri(0, 4), rarRoll(4), undefined, c.cls, 0, true) }];
  SHOPS.lava = regShop('lava', 'Vulcânica', 120, 3000000, 2000, 100, 400000, 104, 115, 4500000);
  SHOPS.mare = regShop('mare', 'das Marés', 175, 6000000, 3000, 170, 900000, 172, 185, 9000000);
  SHOPS.um = regShop('um', 'das Cinzas', 220, 10000000, 4000, 200, 1500000, 205, 230, 15000000);
  SHOPS.ce = regShop('ce', 'dos Ventos', 320, 16000000, 5000, 300, 2400000, 305, 330, 24000000);   /* v4.8: Arquipélago Celeste */
  for (const n of NPCS) if (n.tabs && n.tabs.includes('comprar') && (n.shop || 'aurora') === 'gelo') { const rg = WORLD.regAt(n.x, n.z); if (rg === -600) n.shop = 'lava'; else if (rg === 1200) n.shop = 'mare'; else if (rg === 1500) n.shop = 'um'; else if (rg === 2100) n.shop = 'ce'; }
}
SHOPS.scr = [
  ...[['w', 'Gemas de ARMA'], ['a', 'Gemas de ARMADURA / ACESSÓRIOS']].flatMap(([cat, title]) =>
    GRADES.flatMap((gr, gi) => GEMS.filter(g => g.cat === cat && g.g === gi).map(g => ({ id: 'g_' + g.id, i: '💎', n: g.n, sec: title + ' — ' + gr.n + 's', scr: g.id, d: g.o + ' ' + (g.sc ? '+' + g.v + ' × nível do item' : '+' + g.v + (g.u || '')), c: () => gr.p, mk: () => ({ k: 'mat', id: 'g_' + g.id, n: 1 }) })))),
  { id: 'g_ext', i: '🔳', n: 'Cinzel de Engaste', sec: 'Cinzel de Engaste', d: 'Cria +1 engaste ◇ em um equipamento (até ' + MAX_SLOTS + ' engastes) ou em um mascote (até ' + PET_MAXSL + '). Use na aba Engastar.', c: () => EXT_PRICE, mk: () => ({ k: 'mat', id: 'g_ext', n: 1 }) },
  ...GRADES.flatMap((gr, gi) => WGEMS.filter(g => g.g === gi).map(g => ({ id: 'g_' + g.id, i: '🪽', n: g.n, sec: '🪽 Gemas de ASA — ' + gr.n + 's', scr: g.id, wg: 1, d: g.o + ' ' + (g.sc ? '+' + gemVal(g, WG_IL) + ' (asa)' : '+' + g.v + (g.u || '')) + ' • ' + g.d, c: () => Math.round(GRADES[g.g].p / 2), mk: () => ({ k: 'mat', id: 'g_' + g.id, n: 1 }) }))),
  ...GRADES.flatMap((gr, gi) => PGEMS.filter(g => g.g === gi).map(g => ({ id: 'g_' + g.id, i: '🐾', n: g.n, sec: '🐾 Gemas de MASCOTE — ' + gr.n + 's', scr: g.id, d: g.o + ' ' + (g.sc ? '+' + gemVal(g, PET_IL) + ' (mascote)' : '+' + g.v + (g.u || '')) + ' • máx. 2 iguais por mascote', c: () => Math.round(gr.p / 3), mk: () => ({ k: 'mat', id: 'g_' + g.id, n: 1 }) })))];

SHOPS.mc = [
  { id: 'mhp', i: '🧪', n: 'Poção de Vida', d: 'Recupera 40% da vida', c: () => 40, mk: () => ({ k: 'pot', id: 'hp', n: 1 }) },
  { id: 'mmp', i: '🔷', n: 'Poção de Mana', d: 'Recupera 40% da mana', c: () => 40, mk: () => ({ k: 'pot', id: 'mp', n: 1 }) },
  { id: 'mhp2', i: '🍷', n: 'Poção de Vida Superior', d: 'Recupera 70% da vida', c: () => 170, mk: () => ({ k: 'pot', id: 'hp2', n: 1 }) },
  { id: 'mmp2', i: '💧', n: 'Poção de Mana Superior', d: 'Recupera 70% da mana', c: () => 170, mk: () => ({ k: 'pot', id: 'mp2', n: 1 }) },
  { id: 'mhp2x10', i: '🍷', n: 'Poção de Vida Superior ×10', d: 'Pacote de guerra', c: () => 1600, mk: () => ({ k: 'pot', id: 'hp2', n: 10 }) },
  { id: 'mmp2x10', i: '💧', n: 'Poção de Mana Superior ×10', d: 'Pacote de guerra', c: () => 1600, mk: () => ({ k: 'pot', id: 'mp2', n: 10 }) }];
/* ---------- inventário ---------- */
/* v1.79: itens que empilham até 99 — materiais, poções e ingressos de calabouço */
const STK = k => k === 'mat' || k === 'pot' || k === 'tix';
function canAdd(arr, it) { if (STK(it.k)) { if (arr.some(s => s && s.k === it.k && s.id === it.id && s.n < 99)) return true; } return arr.includes(null); }
function addItem(arr, it) {
  if (STK(it.k)) { for (const s of arr) { if (s && s.k === it.k && s.id === it.id && s.n < 99) { const a = Math.min(99 - s.n, it.n); s.n += a; it.n -= a; if (it.n <= 0) return true; } } }
  const i = arr.indexOf(null); if (i < 0) return false; arr[i] = it; return true;
}
const have = (c, id) => c.inv.reduce((a, s) => a + (s && s.id === id && (s.k === 'mat' || s.k === 'pot') ? s.n : 0), 0);
/* v1.79: ingressos de calabouço são itens da mochila (pilhas de 99). c.tix guarda só o que sobrou de saves antigos sem espaço na mochila */
const tixHave = (c, id) => ((c.tix && c.tix[id]) || 0) + c.inv.reduce((a, s) => a + (s && s.k === 'tix' && s.id === id ? s.n : 0), 0);
function tixTake(c, id) {
  if (c.tix && c.tix[id] > 0) { c.tix[id]--; if (c.tix[id] <= 0) delete c.tix[id]; return true; }
  for (let i = 0; i < c.inv.length; i++) { const s = c.inv[i]; if (s && s.k === 'tix' && s.id === id) { s.n--; if (s.n <= 0) c.inv[i] = null; return true; } }
  return false;
}
function tixGive(c, id, n = 1) { if (!addItem(c.inv, { k: 'tix', id, n })) { c.tix = c.tix || {}; c.tix[id] = (c.tix[id] || 0) + n; } }
function take(c, id, n) { for (let i = 0; i < c.inv.length && n > 0; i++) { const s = c.inv[i]; if (s && s.id === id && (s.k === 'mat' || s.k === 'pot')) { const a = Math.min(s.n, n); s.n -= a; n -= a; if (s.n <= 0) c.inv[i] = null; } } }

/* ---------- atributos derivados ---------- */
const NWB_V = 200;   /* v4.11.0: bênçãos da Guerra das Nações (+200 de ataque / +200 de defesa por 5 min; c.nwb.a/.d = até quando) */
function stats(c) {
  purgeExp(c);
  const C = CLASSES[c.cls];
  const st = { str: C.base.str + c.alloc.str, agi: C.base.agi + c.alloc.agi, int: C.base.int + c.alloc.int, vit: C.base.vit + c.alloc.vit };
  const gm = (c.gmu || 0) > Date.now();   // Buff do GM: +100 atributos, +1000 vida/mana, +200 dano/defesa
  let atk = 0, def = 0, hp = 0;
  for (const k in c.eq) { const it = c.eq[k]; if (!it) continue; atk += eff(it, 'atk'); def += eff(it, 'def'); hp += it.hp || 0; for (const s in it.bon) st[s] += it.bon[s]; }
  if (c.gm) for (const k of ['str', 'agi', 'int', 'vit']) st[k] *= 20;   // GM: atributos ×20
  if (gm) { st.str += 100; st.agi += 100; st.int += 100; st.vit += 100; }
  const kn = c.cls === 'cavaleiro', as = c.cls === 'assassino', tk = c.cls === 'tanque', pr = c.cls === 'pierrot', cz = c.cls === 'clerigo';   // v6.1.0: o Clérigo tem o mesmo corte de dano do Tanque (o papel dele é curar)
  // gemas engastadas + bônus de conjunto (peças com a mesma origem)
  const sch = schoolOf(c.cls), G = gemTotals(c), SB = setBonus(c).tot, sb = k => SB[k] || 0;
  atk += sch === 'M' ? G.atkM : G.atkE; def += G.def; hp += G.hp;
  // v2.3.7: Potência vira ATAQUE — cada 8 de Potência (gemas, itens de chefe e conjuntos) = +100 de Ataque (Espada ou Mágico); vale em tudo, inclusive no ataque básico
  const ampPts = (sch === 'M' ? G.ampM : G.ampE) + sb('ampX'), ampAtk = ampPts * AMP_ATK / 8; atk += ampAtk;
  return { ...st, gm, atk, def: (def + st.vit * .4) * (tk ? 2 : kn ? 1.4 : pr ? .8 : 1) * (1 + sb('defP') / 100) + (gm ? 200 : 0) + (c.nwb && c.nwb.d > Date.now() ? NWB_V : 0), hpBonus: hp,
    maxHp: Math.round((50 + st.vit * 10 + c.level * 8 + hp) * (tk ? 1.5 : kn ? 1.15 : as ? .9 : pr ? .85 : 1) * (1 + sb('hpP') / 100)) + (gm ? 1000 : 0),
    maxMp: Math.round((30 + st.int * 5 + c.level * 3 + (C.main === 'int' ? 20 : 0) + (kn ? 25 : as ? 20 : tk ? 15 : pr ? 10 : 0) + G.mp) * (1 + sb('mpP') / 100)) + (gm ? 1000 : 0),
    dmg: (st[C.main] * (tk || cz ? .8 : 1.0) + atk + c.level * 1.2) * (tk || cz ? .85 : pr ? .85 : as ? .8 : 1) * (1 + sb('dmgP') / 100) + (gm ? 200 : 0) + (c.nwb && c.nwb.a > Date.now() ? NWB_V : 0),
    luck: pr ? Math.round((10 + c.level * .3 + st.agi * .05) * 10) / 10 : 0, critMul: (pr ? 1.15 : 1.1) + (G.cdmg + sb('cdmg')) / 100,   // v1.72: base baixa (+10%, Pierrot +15%); o Impacto Crítico vem das gemas
    // Retornos decrescentes: crítico/esquiva/velocidade nunca disparam, por mais pontos que se invista.
    crit: 3 + (as ? 3 : 0) + (pr ? 5 : 0) + 10 * st.agi / (st.agi + 400) + G.crit + sb('crit'),   // v1.71: AGI dá bem pouco crítico (máx. ~10%); o forte são as gemas
    dodge: 25 * st.agi / (st.agi + 250) + G.eva + sb('eva'),
    atkSpd: (1 + .8 * st.agi / (st.agi + 300)) * (as ? 1.2 : 1) * (1 + sb('aspd') / 100),
    // novos (gemas/conjuntos): amp de habilidades, penetração, dano adicional, teto de crítico, redução de dano, absorção e regeneração
    amp: 0, ampPts, ampAtk, pen: Math.min(1, (G.pen + sb('pen')) / 100), add: G.add, cmax: G.cmax,
    drate: Math.min(.5, (G.drate + sb('drate')) / 100), lhp: (G.lhp + G.lhpUp + sb('lhp')) / 100, lmp: (G.lmp + G.lmpUp + sb('lmp')) / 100, rhp: (G.rhp + sb('rhp')) / 100, gf: sb('gf') / 100,
    // atributos de pergaminho (v1.40)
    critCap: Math.min(95, CRIT_CAP + G.cmax), acc: G.acc, ignPen: G.ignPen, ignAcc: G.ignAcc, ignRcrit: G.ignRcrit, ignRcdmg: G.ignRcdmg, ignBlock: G.ignBlock, ignRdmg: Math.round(G.ignRdmg),
    rdmg: Math.round(G.rdmg), rcrit: G.rcrit, rcdmg: G.rcdmg, ramp: G.ramp, lhpUp: G.lhpUp, lmpUp: G.lmpUp, lhpLim: G.lhpUp >= 2 ? Math.round(G.lhpLim) : 0, lmpLim: G.lmpUp >= 2 ? Math.round(G.lmpLim) : 0, lhpLimRaw: Math.round(G.lhpLim), lmpLimRaw: Math.round(G.lmpLim) };
}

/* ---------- TÍTULOS ---------- */
const TSTEPS = [1, 10, 50, 100], TCOL = { 1: '#9fe7b0', 10: '#7fd6ff', 50: '#c79bff', 100: '#ffb347', bright: '#ffe14a' };
const BRIGHT_SLOTS = ['weapon', 'armor', 'helmet', 'boots', 'ring', 'ring2', 'bracelet', 'bracelet2', 'earring', 'earring2'];
/** Progresso do título "O mais brilhante": todas as peças equipadas (exceto capa) em +10. */
function brightProg(c) {
  const need = BRIGHT_SLOTS; let n = 0;
  for (const s of need) if (c.eq && c.eq[s] && (c.eq[s].plus || 0) >= MAXPLUS) n++;
  return { n, total: need.length, ok: n === need.length };
}
/** Todos os títulos do jogo (com o estado para o personagem c). */
function titleList(c) {
  const out = [];
  for (const d of DUNGEONS) { const cur = (c.dgc && c.dgc[d.id]) || 0; for (const st of TSTEPS) if (d.titles && d.titles[st]) out.push({ id: d.id + ':' + st, t: d.titles[st], col: TCOL[st], dg: d.name, icon: d.icon, need: st, cur: Math.min(cur, st), have: cur >= st, desc: st === 1 ? 'Conclua ' + d.name + ' 1 vez' : 'Conclua ' + d.name + ' ' + st + ' vezes' }); }
  { const sp = specOf(c); if (sp) out.push({ id: 'sp:' + sp.id, t: sp.t, col: sp.c, dg: 'Caminho', icon: sp.i, need: 1, cur: 1, have: true, desc: 'Caminho escolhido: ' + sp.n }); }
  for (const f of [25, 50, 75, 100]) { const m = (c.tw && c.tw.m) | 0; out.push({ id: 'tw:' + f, t: TW_TIT[f][0], col: TW_TIT[f][1], dg: 'Torre de Brutus', icon: '🗼', need: f, cur: Math.min(m, f), have: m >= f, desc: 'Vença o andar ' + f + ' da Torre de Brutus' }); }
  { const d = !!(c.quests && c.quests.lg17 && c.quests.lg17.done), n = LGQ.filter(q => c.quests && c.quests[q.id] && c.quests[q.id].done).length; out.push({ id: 'lg:1', t: 'Caçador de Lendas', col: '#ffcf6b', dg: 'Ravena', icon: '🏆', need: LGQ.length, cur: n, have: d, desc: 'Complete todas as caçadas de Ravena, na Vila Aurora' }); }
  if (c.an27) out.push({ id: 'an:27', t: 'Estrela de 2027', col: '#ffe27a', dg: 'Ano Novo', icon: '🎆', need: 1, cur: 1, have: true, desc: 'Junte 250 faíscas no evento de Ano Novo' });
  const b = brightProg(c); out.push({ id: 'bright', t: 'O mais brilhante', col: TCOL.bright, dg: 'Aprimoramento', icon: '✨', need: b.total, cur: b.n, have: !!c.tb, desc: 'Todas as peças equipadas em +10 (a capa não conta)' });
  return out;
}
const titleInfo = id => { if (id === 'lg:1') return { t: 'Caçador de Lendas', col: '#ffcf6b' }; if (id === 'an:27') return { t: 'Estrela de 2027', col: '#ffe27a' }; if (/^tw:/.test(String(id))) { const q = TW_TIT[String(id).slice(3)]; return q ? { t: q[0], col: q[1] } : null; } if (id === 'bright') return { t: 'O mais brilhante', col: TCOL.bright, bright: 1 };
  if (String(id).startsWith('sp:')) { for (const k in SPECS) { const sp = SPECS[k].find(x => 'sp:' + x.id === id); if (sp) return { t: sp.t, col: sp.c }; } return null; } const [d, st] = String(id).split(':'), dg = DUNGEONS.find(x => x.id === d); return dg && dg.titles && dg.titles[st] ? { t: dg.titles[st], col: TCOL[st] || '#fff' } : null; };
const titleHave = (c, id) => titleList(c).some(x => x.id === id && x.have);
/** Servidor chama ao concluir uma dungeon. Devolve os títulos novos. */
function dgDone(c, def) {
  c.dgc = c.dgc || {}; const before = new Set(titleList(c).filter(x => x.have).map(x => x.id));
  c.dgc[def.id] = Math.min(9999, (c.dgc[def.id] || 0) + 1);
  return titleList(c).filter(x => x.have && !before.has(x.id));
}
function chkTitles(c, out) {
  if (!c.tb && brightProg(c).ok) { c.tb = 1; out.push({ toast: '🏅 Novo título: O mais brilhante!' }, { sfx: 'rare' }, { log: '<span style="color:#ffe14a">🏅 Título conquistado: <b>O mais brilhante</b> — todas as suas peças estão em +10! Abra com <b>T</b>.</span>' }); }
}

/** Custo (em pontos) de subir da rank r para r+1. */
const skCost = r => r < 3 ? 1 : r < 10 ? 2 : 3;
/** Sorte nos drops (só o Pierrot tem). `boost` = buff temporário (+60% = .6). */
const luckOf = (c, boost) => c.cls === 'pierrot' ? Math.round(stats(c).luck * (1 + (boost || 0)) * 10) / 10 : 0;
/** Pierrot: sorte extra no drop de CHEFE ou BAÚ quando o golpe final foi dele, com uma habilidade (ou com um clone). Soma com o Truque da Sorte. */
const FINISH_LUCK = .5;
/** Há alguma habilidade que o jogador pode melhorar agora? (usado para mostrar o aviso de pontos) */
/** v3.3.1: pontos que ainda faltam para deixar TODAS as habilidades da classe no máximo (descontando os pontos guardados). <= 0: a XP técnica não serve mais */
const skNeed = c => { const L = (CLASSES[c.cls] || { skills: [] }).skills; let n = 0; for (let i = 0; i < L.length; i++) for (let r = (c.sk && c.sk[i]) || 0; r < MAXRANK; r++) n += skCost(r); return n + (TK[c.cls] ? (tkMax(c.cls) - tkUsed(c)) * TKPC : 0) - (c.sp || 0); };   // v5.6.0: conta também os passos da árvore (até o poder final de todas)
const canSkillUp = c => CLASSES[c.cls].skills.some((s, i) => c.level >= s.lv && (c.sk[i] || 0) < MAXRANK && c.sp >= skCost(c.sk[i] || 0)) || (!c.gm && tvOn(c) && c.sp >= TKPC && TK[c.cls].some((_, i) => { const n = ((c.tk && c.tk[i]) || '').length; return n < 4 && (c.sk[i] || 0) >= TKR[n]; }));

/** Valores de uma habilidade conforme o rank. */
const ph = (k, a, b) => a * Math.min(k, 4) + b * Math.max(0, k - 4);        // ranks 1–5 rendem mais; do 6 ao 20 o ganho é menor
const BCAP = { hpf: 100000, pdmg: 1.2, pcrit: .8, pev: .6, pshd: .75, flat: 1000, aspd: .6, paspd: .6, phaste: .6, defloss: .6, shield: .75, evade: .6, haste: 1, crit: .8, dmg: 1.2, defdmg: 2.5, luck: 1.2 };
/* dano em área: habilidades que acertam vários alvos causam 30% menos dano (AOE_K) e a área (raio, e a marcação no chão junto) fica 20% menor (AOE_R) */
const AOE_K = .7, AOE_R = .8, AOE_T = { nuke: 1, wave: 1, aoeSelf: 1, aoeTarget: 1, aoeMulti: 1, thunder: 1, arcRay: 1, shieldThrow: 1, shieldBeam: 1, chainPull: 1, roll: 1, daggerFan: 1, starJump: 1, stab3: 1, hexStar: 1, bomb: 1 };
/* v1.78: Arqueiro e Mago — alcance (ataque e habilidades) e áreas 15% menores */
for (const k of ['arqueiro', 'mago']) {
  const C = CLASSES[k]; C.range = +(C.range * .85).toFixed(2);
  for (const s of C.skills) { if (s.range) s.range = +(s.range * .85).toFixed(2); if (s.radius) s.radius = +(s.radius * .85).toFixed(2); }
}
/* v3.2.7: ajuste de dano das habilidades por classe (multiplica o dano de todas as habilidades da classe) */
/* v4.48.0: as magias do Druida mudam conforme a forma. x = multiplica (dano, recarga); o resto substitui. t = texto para a tela de habilidades */
const FORMA_SK = {
  lobo: { 0: { x: { mult: .8, cd: .5 }, w: 1.6, t: 'recarga pela metade, corte estreito' }, 3: { hits: 6, x: { mult: .85, cd: .8 }, t: '6 golpes, recarga menor' }, 4: { x: { mult: .85, cd: .55 }, radius: 4, stun: 400, t: 'recarga quase pela metade, área menor' },
    5: { x: { mult: 1.8, cd: .75 }, stun: 1400, t: 'espinhos: +80% de dano, prende menos' }, 6: { x: { mult: .9, cd: .65 }, range: 15, w: 2.6, t: 'vai a 15 m, recarga menor' },
    8: { buffs: { pdmg: .10, pcrit: .16 }, t: '+16% de crítico e +10% de dano' }, 9: { x: { cd: .7 }, t: 'recarga 30% menor' }, 10: { hits: 8, gap: 170, x: { mult: .75 }, t: '8 raios rápidos' }, 11: { hits: 6, gap: 260, x: { mult: .78 }, t: '6 ondas rápidas' } },
  urso: {} };
/* v4.51.0: trava das formas. Lobisomem: ataque básico e as outras magias, menos virar urso e chamar a matilha. Urso: só o ataque básico (como a Fúria do Bárbaro). Devolve o aviso, ou '' se pode usar */
function formaTrava(cls, i, form) { if (cls !== 'druida' || !form) return ''; const sk = CLASSES.druida.skills[i]; if (!sk) return '';
  if (form === 'urso') return '🐻 Em forma de urso só o ataque básico funciona';
  if (sk.form) return sk.form === form ? '🐺 Você já está em forma de lobisomem' : '🐺 Volte ao normal antes de virar urso';
  return sk.type === 'clone' ? '🐺 A matilha só atende fora da forma de lobisomem' : ''; }
function skForma(cls, i, sk, form) { const v = cls === 'druida' && form && FORMA_SK[form] && FORMA_SK[form][i]; if (!v || !sk) return sk; const r = { ...sk, ...v, fm: form }; delete r.x; delete r.t; if (v.x) for (const k in v.x) if (sk[k]) r[k] = sk[k] * v.x[k]; if (v.clones) r.cloneN = v.clones; return r; }
/* v4.98.1: equilíbrio do dano das habilidades por classe, medido em 1 minuto contra um alvo só (nível 400, melhor equipamento, árvore completa).
   Vale contra MONSTROS; em PvP o skPvp desfaz o fator (os duelos já tinham o equilíbrio próprio deles em pvpK). */
const SK_DMG = { assassino: .8, guerreiro: 1.9, cavaleiro: .55, tanque: 4.9, lanceiro: 1.22, bardo: 1.35, xama: 1.55, clerigo: 1.15 }, SK_DMG1 = { assassino: 1, cavaleiro: .8 };   // SK_DMG1 = no rank 1: a redução cresce com o rank, quem está começando quase não sente
const skDmg = (cls, rank) => { const k = SK_DMG[cls] || 1, a = SK_DMG1[cls]; return a ? a + (k - a) * Math.min(1, Math.max(0, ((rank || 1) - 1) / 19)) : k; };
const skPvp = (cls, rank) => (cls === 'assassino' ? 1.4 : 1) / skDmg(cls, rank);
function skStat(cls, i, rank, s0) {
  const r = skStat0(cls, i, rank, s0), k = skDmg(cls, rank); if (k === 1) return r;
  if (r.mult) r.mult *= k; if (r.jmult) r.jmult *= k; return r;
}
/* v6.1.0: consumo de mana por classe (pedido do dono): Mago e Clérigo gastam mais, depois Necromante, Druida, Pierrot, Cavaleiro, Assassino, Arqueiro e, por último, Guerreiro.
   [no rank 1, no rank 20] — cresce com o rank porque a mana de quem usa Inteligência cresce muito com o nível */
const MP_K = { mago: [1.15, 2.3], clerigo: [1.5, 2.9], necromante: [1.15, 2.25], druida: [1, 2.2], bardo: [1, 2.1], xama: [1.1, 2.2], pierrot: [1, 1], cavaleiro: [.72, .62], assassino: [.72, .65], artifice: [.7, .7], arqueiro: [.52, .58], lanceiro: [.6, .6], monge: [.62, .62], tanque: [.75, .73], guerreiro: [.68, .78] };
const mpK = (cls, rank) => { const k = MP_K[cls]; return k ? k[0] + (k[1] - k[0]) * Math.min(1, Math.max(0, ((rank || 1) - 1) / 19)) : 1; };
function skStat0(cls, i, rank, s0) {
  const s = s0 || CLASSES[cls].skills[i], k = Math.max(1, rank || 0) - 1;
  const bf = {}; if (s.buffs) for (const a in s.buffs) bf[a] = Math.min((s.bcap && s.bcap[a]) || BCAP[a] || 9, s.buffs[a] * (s.fixBuff ? 1 : 1 + ph(k, .15, .05)));   // bcap: teto próprio da habilidade (Fúria do Bárbaro)
  if (s.flatMin != null) bf.flat = s.flatMin + (s.flatMax - s.flatMin) * Math.min(1, k / (MAXRANK - 1));
  if (s.evMin != null && bf.evade != null) bf.evade = s.evMin + (s.evMax - s.evMin) * Math.min(1, k / (MAXRANK - 1));
  const cc = x => x ? Math.round(x * Math.min(1.6, 1 + .05 * k)) : 0;
  return { ...s, mult: s.mult ? s.mult * (1 + ph(k, .2, .08)) * (AOE_T[s.type] ? AOE_K : 1) : 0, mp: Math.max(1, Math.round(s.mp * mpK(cls, rank) * (1 + ph(k, .06, .03)))), cd: s.cdMin != null ? s.cd - (s.cd - s.cdMin) * Math.min(1, k / (MAXRANK - 1)) : s.cd * (1 - Math.min(.5, ph(k, .04, .015))), radius: s.radius ? (s.radius + ph(k, .25, .1)) * (s.mult ? AOE_R : 1) : 0, pct: s.pct ? (s.fixPct ? s.pct : Math.min(.9, s.pct * (1 + ph(k, .15, .05)))) : 0, dur: s.dur ? (s.fixDur ? s.dur : s.dur * (1 + ph(k, .1, .03))) : 0, buffs: s.buffs ? bf : null, dag: s.dagMax ? s.dagMin + Math.round((s.dagMax - s.dagMin) * Math.min(1, k / (MAXRANK - 1))) : 0, slow: s.slow ? s.slow * (1 + ph(k, .1, .03)) : 0, defMult: s.defMult ? s.defMult * (1 + ph(k, .2, .08)) : 0, hits: s.hits ? (s.fixHits ? s.hits : s.hits + (k >= 4 ? 1 : 0) + (k >= 10 ? 1 : 0) + (k >= 16 ? 1 : 0)) : 0, stun: s.fixStun ? s.stun : cc(s.stun), root: s.fixRoot ? s.root : cc(s.root), lift: cc(s.lift), clones: s.cloneN || (s.cloneMult ? 1 + Math.floor(k / 4) : 0), cloneMult: s.cloneMult ? s.cloneMult * (1 + ph(k, .05, .02)) : 0 };
}

/** Dano de um golpe. d = stats(); o = {mult, defMult, exec, marked, buffs:{dmg,defdmg,crit,combo}}; mon = {def, hp, maxHp}. */
function hitDamage(d, o, mon) {
  const b = o.buffs || {}, V = mon.v || null;                         // V = atributos do DEFENSOR (só em PvP)
  const cres = V ? Math.max(0, (V.rcrit || 0) - (d.ignRcrit || 0)) : 0;   // Guarda de Crítico (menos o que o atacante ignora)
  const ccap = Math.min(.95, (d.critCap || (CRIT_CAP + (d.cmax || 0))) / 100);
  const crit = o.forceCrit || Math.random() < Math.min(ccap, (d.crit + (b.crit || 0) * 100 - cres) / 100);
  const rA = V && d.ampAtk ? d.ampAtk * Math.min(1, (V.ramp || 0) / 100) * (d.dmg ? 1 : 0) : 0;   // v2.3.7: Guarda de Potência (PvP) corta parte do Ataque que veio da Amp. do atacante
  const base = d.dmg - rA + (b.flat || 0) + (o.defMult ? d.def * o.defMult : 0) + (b.defdmg || 0) * d.def;
  let dmg = base * (1 + (b.dmg || 0)) * o.mult * rnd(.9, 1.1);
  const cmul = V ? 1 + ((d.critMul || 1.7) - 1) * (1 - Math.min(90, Math.max(0, (V.rcdmg || 0) - (d.ignRcdmg || 0))) / 100) : (d.critMul || 1.7);   // Guarda de Impacto
  if (crit) dmg *= cmul; if (o.marked) dmg *= 1.35; if (o.exec && mon.hp < mon.maxHp * .4) dmg *= 2; dmg *= (1 + (b.combo || 0));
  const pen = Math.max(0, (d.pen || 0) - (V ? (V.ignPen || 0) / 100 : 0));   // Quebra de Armadura (menos o "Anular Quebra de Armadura" do defensor)
  const mdef = mon.def * (1 - pen);
  return { dmg: Math.max(1, Math.round(dmg * 100 / (100 + mdef * 2) + (d.add || 0))), crit };   // Dano Bônus: fixo, depois da defesa
}
/** Defesa contra UM ataque. V = atributos de quem recebe • A = atributos de quem ataca (null = monstro) • evB = buff de esquiva (0..1).
 *  Devolve 'dodge' (Esquiva, reduzida pela Mira do atacante), 'block' (Chance de Bloqueio, reduzida por "Anular Bloqueio") ou null. */
function defRoll(V, A, evB) {
  const acc = Math.max(0, ((A && A.acc) || 0) - (V.ignAcc || 0));
  if (Math.random() * 100 < Math.max(0, (V.dodge || 0) + (evB || 0) * 100 - acc)) return 'dodge';
  if (Math.random() * 100 < Math.max(0, (V.drate || 0) * 100 - ((A && A.ignBlock) || 0))) return 'block';
  return null;
}
/** Amortecimento: tira um valor fixo do golpe recebido (menos o "Anular Amortecimento" do atacante). Mínimo 1. */
const flatRed = (V, A, dmg) => Math.max(1, Math.round(dmg - Math.max(0, (V.rdmg || 0) - ((A && A.ignRdmg) || 0))));
/** Absorção por golpe em UM monstro atingido: % do dano + o limite fixo (que só existe com ≥2% de Aumento de Absorção). */
const leech = (d, dmg) => ({ hp: dmg * (d.lhp || 0) + (d.lhpLim || 0), mp: dmg * (d.lmp || 0) + (d.lmpLim || 0) });

/* ---------- recompensas de combate ---------- */
/** XP de um monstro para um jogador (reduz se o jogador é muito mais forte que o monstro). */
function xpFor(T, mlvl, plvl) {
  const d = plvl - mlvl, pen = d >= 10 ? .05 : d >= 7 ? .25 : d >= 4 ? .6 : 1;
  return Math.max(1, Math.round(T.xp * (1 + .15 * (mlvl - T.lv[0])) * pen));
}
/** Em qual "casa" do equipamento o item entra (anéis, braceletes e brincos têm 2 casas). */
function eqKey(c, it, want) {
  const s = it.slot; if (!DUPKEY[s]) return s;
  if (want === s || want === s + '2') return want;
  if (!c.eq[s]) return s; if (!c.eq[s + '2']) return s + '2';
  const pw = x => x.ilvl * (1 + x.rar) + (x.plus || 0) * 3; return pw(c.eq[s + '2']) < pw(c.eq[s]) ? s + '2' : s;
}
/** Aparência compacta (vai para os outros jogadores): chave|origem|+n|raridade;... */
/* cor do equipamento SEM origem de monstro: uma cor por "linha" (nível do item) — Pano, Couro, Ferro/Malha, Aço/Placas, Rúnico, Abissal, Dracônico, Solar, Faraônico, Imortal e as duas linhas finais */
const tierOf = ilvl => ilvl >= 120 ? 11 : ilvl >= 90 ? 10 : ilvl >= 68 ? 9 : ilvl >= 56 ? 8 : ilvl >= 44 ? 7 : Math.min(6, Math.floor(ilvl / 4));
const TIERC = ['#cdbb93', '#9a6536', '#8d98a8', '#4f8fd6', '#22c4a6', '#3d3aa8', '#d8342a', '#f2b632', '#ff7a1a', '#eef2f8', '#e04fb8', '#74e044'];
const TIERC2 = ['#7d6f52', '#553314', '#4d5562', '#234a7a', '#0f6a5a', '#1a1858', '#701510', '#8a6210', '#8a3a06', '#8a94a6', '#7a1f60', '#2f7a14'];
function apOf(c) { const o = []; for (const k in c.eq) { const it = c.eq[k]; if (it) o.push(k + '|' + (it.mo || '') + '|' + (it.plus || 0) + '|' + it.rar + '|' + (it.ilvl || 0) + (isDk(it) ? '|' + (it.dc | 0) : '')); } if (c.fzq && FZS[c.fzq.id] && !c.fzh) { o.push('fz|' + c.fzq.id); if (c.fzc) o.push('fzc|' + (FZS[c.fzq.id].cab ? c.fzc : 1)); }   /* v3.6.9: fantasia escondida = não aparece para ninguém */
  { const w = c.eq.weapon; if (w && w.mv) o.push('wv|' + w.mv); if (w && w.sv) o.push('sv|' + w.sv); if (w && fwOk(c, c.wfq, 0)) o.push('wc|' + FZS[c.wfq.id].wv); if (w && fwOk(c, c.sfq, 1)) o.push('sc|' + FZS[c.sfq.id].wv); }   /* v4.30.0 */
  if (lkOk(c.lk)) o.push('lk|' + c.lk); if (c.hh) o.push('hh|1');
  if (c.gm) o.push('gm|1');   // v4.13.0: marca de GM no visual (teste: guerreiro com a espada nas duas mãos)
  if (c.wg && WINGS[c.wg.id] && !c.wgh) o.push('wg|' + c.wg.id);   // v3.4: asas (escondidas = não aparecem para ninguém)   // v1.95: visual escolhido e capacete escondido (os outros jogadores também veem)
  return o.join(';'); }
/* ====================== v1.95: PERSONALIZAÇÃO DO PERSONAGEM ======================
   c.lk = 6 dígitos: modelo do olho (0-2) • cor do olho (0-5) • cabelo (0-5) • cor do cabelo (0-5) • rosto (0-2) • pele (0-3).
   Escolhido na criação; personagens antigos escolhem antes de entrar (obrigatório). c.hh = capacete/chapéu escondido (só visual). */
// v2.0: visual novo — corpo novo, olhos/sobrancelhas/bocas desenhados (camadas), 18 cabelos unissex, 6 barbas.
// código: 'n' + olhos(0-8) + sobrancelha(0-8) + boca(0-5) + cabelo(00-18, 0 = sem cabelo) + cor do cabelo(0-5) + pele(0-3) + barba(0-6, 0 = sem)
const LOOK = {
  eyesN: 9, browsM: 9, browsF: 8, mouthsN: 6,
  hairs: ['Sem cabelo', 'Espetado', 'Repartido', 'Médio', 'Coque', 'Rabo alto', 'Cortina', 'Moicano', 'Cacheado', 'Militar', 'Meio preso', 'Franja lateral', 'Pixie', 'Rabo de cavalo', 'Ondulado', 'Longo', 'Trança', 'Franja + rabo alto', 'Franja + rabo baixo',
    /* v2.2: penteados novos (Quaternius, CC0) */ 'Raspado', 'Repartido com topete', 'Longo solto', 'Dois coques', 'Raspado curtinho'],
  hairCols: [['Preto', '#1e1a22'], ['Castanho', '#5a3418'], ['Loiro', '#e0b050'], ['Ruivo', '#b8461e'], ['Prata', '#d4d8e2'], ['Azul', '#3a6ad8']],
  skins: [['Clara', '#f8dcc4'], ['Média clara', '#e8b88e'], ['Morena', '#b47a4c'], ['Escura', '#6a3e26']],
  hairsOff: [19, 23],   // v4.6.2: v4.50.0: 1, 3, 6 e 8 voltaram (modelados de novo) • v2.2.1: cabelos tirados da escolha (quem já usa continua com ele; o número não muda)
  beards: ['Sem barba', 'Cavanhaque', 'Bigode', 'Bigode com voltinha', 'Cavanhaque + bigode', 'Barba + bigode', 'Barba grande + voltinha', 'Cavanhaque cheio']
};
const LK_DEF = 'n00002110';
/* v3.6: visual NOVO (v3.6.1: liberado para todos): olhos e bocas das fichas de referência (rosto3_m/f.png) e cabelos/barbas novos
   (cabelos2_m/f.glb, barbas2_m.glb). Índices novos continuam depois dos antigos: olho/sobrancelha 9+, boca 6+, cabelo 24+, barba 8+.
   Código longo: 'x' + olho(2) + sobrancelha(2) + boca(2) + cabelo(2) + cor(1) + pele(1) + barba(2). */
LOOK.x = { eyesM: 35, eyesF: 20, mouthsM: 23, mouthsF: 8,
  /* v4.6.0: cabelos novos EM TESTE (só GM): 24 em diante, arquivos cab3_m_N.glb / cab3_f_N.glb (um por cabelo) */
  hairs: ["Franja + rabo (anime)", "Cacheado volumoso", "Curto bagunçado", "Curto ondulado", "Topete curto", "Repicado lateral", "Raspado nas laterais", "Despenteado", "Longo com rabo", "Repartido médio", "Tigela", "Penteado para trás", "Ondulado com volume", "Franja cheia", "Espetado bagunçado", "Coque com cabelo longo", "Anime topete", "Anime folhas", "Anime rabo alto", "Anime chanel", "Anime repicado", "Anime espetado", "Anime coque", "Anime cuia", "Anime meio preso", "Longo para trás", "Viking undercut com trança", "Taper", "Slickback high fade", "Burst fade", "Edgar", "Viking undercut nagô", "Viking undercut feminino", "Longo com tiara", "Meio preso ondulado", "Chanel liso", "Coque alto bagunçado", "Oriental", "Mechas 1", "Mechas 2", "Mechas 3", "Mechas 4", "Mechas 5", "Mechas 6", "Mechas 7", "Mechas 8", "Mechas 9", "Mechas 10", "Mechas 11", "Mechas 12", "-", "-", "-", "-", "-", "-", "-", "Repicado médio", "Espetado para trás", "Franja longa de lado", "Topete com laterais curtas", "Chanel repicado", "Longo repicado com franja", "Rabo de cavalo alto", "Maria-chiquinha", "Ondulado longo", "Cortina média", "Samurai", "Juba de guerreiro", "Viking undercut", "Wolf cut", "Bear texture", "Fox taper", "Lion mane", "Man bun", "Man bun com mechas"],   // 74-80 vagos; 81-92 liberados para todos na v4.64.0 (v4.63.0) = mecha por mecha, cab3_u_N.glb serve para os dois sexos
  hairT: [93, 94, 95, 96, 97, 98, 99, 50, 51, 52, 53, 54, 55, 56, 57, 58, 60],   // v4.80.0: LIBERADOS para todos (teste: false) • v4.77.0: cabelos das fotos: arquivos cab3_t_N.glb (um para os dois sexos). 50-58 e 60 reaproveitam números que estavam vagos
  teste: false,   // true = hairT e beardT só para GM
  hairGM: false,   // v4.6.2: cabelos novos liberados para todos
  beards: ['Bigode cheio', 'Bigode guidão', 'Bigode fino', 'Bigode ferradura', 'Barba cheia curta', 'Cavanhaque com bigode', 'Barba rala', 'Barba quadrada', 'Barba longa', 'Barba viking com trança', 'Barba com duas tranças', 'Barba de mago',
    /* v4.79.0 (liberadas na v4.80.0): 20 a 34 */ 'Cerrada em degradê', 'Curta com tufo', 'Cheia arredondada', 'Por fazer com cavanhaque', 'Lenhador', 'Maxilar marcado', 'Cavanhaque longo e sombra', 'Média encorpada', 'Degradê na costeleta', 'Contorno e bigode', 'Cavanhaque redondo', 'Cheia quadrada', 'Mosqueteiro', 'Contorno fino', 'Van Dyke'],
  beardT: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34], beardV: 20,   // 20 em diante = arquivo próprio barba_t_N.glb (v4.79.1: 16-19 voltaram às originais, a pedido do dono)
    // v3.6.1: barbas 9 a 13 tiradas
  off: { e: [9 + 22], b: [9 + 27, 9 + 29], h: [61, 62, 64, 67, 74, 75, 76, 77, 78, 79, 80] } };   // v4.6.2: tirados 50-57, 60, 62, 64, 67 • v4.6.1: cabelos 58 e 61 tirados (avaliação do dono)   // v3.6.1: tirados da escolha — olho novo 23, sobrancelhas novas 28 e 30
const LKX = { e: 9, b: 9, m: 6, h: 24, bd: 8 };   // onde começam os itens novos
const lkMax = () => ({ e: LKX.e + LOOK.x.eyesM - 1, b: LKX.b + LOOK.x.eyesM - 1, m: LKX.m + LOOK.x.mouthsM - 1, h: LKX.h + LOOK.x.hairs.length - 1, bd: LKX.bd + LOOK.x.beards.length - 1 });
/** visual usa algum item novo (código longo 'x') */
const lkNew = o => !!o && (o.e >= LKX.e || o.b >= LKX.b || o.m >= LKX.m || o.h >= LKX.h || o.bd >= LKX.bd);
/** v4.6.0: cabelo em teste (só personagem GM) */
const lkGMHair = s => { const o = lkParse(s); return !!(o && (LOOK.x.teste && (LOOK.x.hairT.includes(o.h) || LOOK.x.beardT.includes(o.bd)) || LOOK.x.hairGM && o.h >= LKX.h)); };
/** tira o cabelo em teste de quem não é GM (volta para o cabelo 1) */
const lkNoGM = s => { const o = lkParse(s); if (!o || !lkGMHair(s)) return s; if (LOOK.x.hairT.includes(o.h) || LOOK.x.hairGM) o.h = 1; if (LOOK.x.beardT.includes(o.bd)) o.bd = 0; return lkStr(o); };
/* v2.1.9: o visual escolhido na criação é definitivo. Para liberar UMA nova edição para todos (ex.: atualização com cabelos/rostos novos),
   aumente LOOK_VER (0 -> 1 -> 2...): quem personalizou numa versão menor pode editar mais uma vez. */
const LOOK_VER = 6;   // v4.80.0: 17 cabelos e 15 barbas novos liberados -> mais uma edição para todos
// 5;   // v4.64.0: cabelos 81-92 liberados -> mais uma edição para todos
// 4:   // v4.44.0: cabelos e barbas refeitos + 4 barbas grandes -> mais uma edição para todos
//   // v4.6.2: cabelos novos liberados -> mais uma edição para todos • v2.2: cabelos novos -> todos podem editar o visual 1 vez • v3.6.1: olhos, bocas e barbas novos -> mais uma edição para todos
const lkCanEdit = c => !!c && (!!c.gm || !lkOk(c.lk) || (c.lkv | 0) < LOOK_VER);   // v3.6: GM edita quando quiser
const lkX = s => { if (typeof s !== 'string' || !/^x\d{8}[0-5][0-3]\d{2}$/.test(s)) return null; const M = lkMax();
  const o = { e: +s.slice(1, 3), b: +s.slice(3, 5), m: +s.slice(5, 7), h: +s.slice(7, 9), hc: +s[9], s: +s[10], bd: +s.slice(11, 13) };
  if (o.e > M.e) o.e = 0; if (o.b > M.b) o.b = 0; if (o.m > M.m) o.m = 0; if (o.h > M.h) o.h = 1; if (o.bd > M.bd) o.bd = 0;   // v3.6.1: item tirado -> padrão
  return o; };
const lkOk = s => typeof s === 'string' && (/^n[0-8][0-8][0-5](0\d|1\d|2[0-3])[0-5][0-3][0-7]$/.test(s) || !!lkX(s));
const lkParse = s => !lkOk(s) ? null : s[0] === 'x' ? lkX(s) : { e: +s[1], b: +s[2], m: +s[3], h: +s.slice(4, 6), hc: +s[6], s: +s[7], bd: +s[8] };
const lkStr = o => { const c = (v, mx) => Math.max(0, Math.min(mx, Math.floor(v) || 0)), M = lkMax();
  if (lkNew(o)) { const d2 = (v, mx) => String(c(v, mx)).padStart(2, '0'); return 'x' + d2(o.e, M.e) + d2(o.b, M.b) + d2(o.m, M.m) + d2(o.h, M.h) + c(o.hc, 5) + c(o.s, 3) + d2(o.bd, M.bd); }
  return 'n' + c(o.e, 8) + c(o.b, 8) + c(o.m, 5) + String(c(o.h, LOOK.hairs.length - 1)).padStart(2, '0') + c(o.hc, 5) + c(o.s, 3) + c(o.bd, LOOK.beards.length - 1); };
const lkFix = (s, fem) => { const o = lkParse(s); if (!o) return null; const OF = LOOK.x.off || {}; for (const k in OF) if (OF[k].includes(o[k])) o[k] = k === 'h' ? 2 : 0;   /* v4.6.2: cabelo tirado vira o cabelo 2 (não careca) */
  if (fem) { o.bd = 0; if (o.b < LKX.b) o.b = Math.min(o.b, LOOK.browsF - 1); o.e = Math.min(o.e, LKX.e + LOOK.x.eyesF - 1); o.b = Math.min(o.b, LKX.b + LOOK.x.eyesF - 1); o.m = Math.min(o.m, LKX.m + LOOK.x.mouthsF - 1); }
  return lkStr(o); };   // feminino: sem barba; 8 sobrancelhas antigas; menos olhos/bocas novos
/** Dungeons: itens raros/épicos têm 40% de chance de vir com um atributo extra (For/Agi/Int/Vit). */
/* v4.7.0: DIFICULDADE DOS CALABOUÇOS (1..10) — escolhida ao clicar no portão.
   Custo: ingresso + (nível − 1) × 5 milhões. Monstros: defesa e dano × nível (o perigo do ambiente também).
   Cada equipamento que cai (monstros e baús): chance c = 80% × (nível − 1) / 9 de virar Raro ou Épico (metade cada, nunca piora)
   e, se for peça com atributos (Astral), a mesma chance de vir PERFEITA (1 atributo no valor máximo). Nível 10 = 80%. */
const DG_DIFF = { max: 10, gold: 5e6, top: .8 };
const dgDiffGold = lv => Math.max(0, (Math.min(DG_DIFF.max, lv | 0) - 1)) * DG_DIFF.gold;
const dgDiffXp = lv => 1 + .5 * Math.max(0, Math.min(DG_DIFF.max, lv | 0) - 1);   /* v4.7.1: XP dos monstros do calabouço: Nv 2 = ×1,5 … Nv 10 = ×5,5 */
const dgDiffChance = lv => DG_DIFF.top * Math.max(0, Math.min(DG_DIFF.max, lv | 0) - 1) / (DG_DIFF.max - 1);
function dgDiffBoost(it, lv, cls) {
  if (!it || it.k !== 'eq' || it.slot === 'cape') return it; const c = dgDiffChance(lv); if (c <= 0) return it;
  if (Math.random() < c) { const want = Math.random() < .5 ? 3 : 2;
    if (want > (it.rar | 0)) { const keep = { plus: it.plus, sl: it.sl, ax: it.ax, xc: it.xc, cm: it.cm };
      const n = genItem(it.slot, it.ilvl, want, it.slot === 'weapon' ? it.cls : undefined, cls, it.sl || 0, it.mo);
      for (const k of Object.keys(it)) delete it[k]; Object.assign(it, n); if (keep.plus) it.plus = keep.plus; if (keep.sl) it.sl = Math.max(it.sl || 0, keep.sl);
      if ((!it.ax || !it.ax.length) && keep.ax && keep.ax.length) it.ax = keep.ax; if (keep.xc) it.xc = keep.xc; if (keep.cm) it.cm = keep.cm; dgAttrBoost(it); } }
  if (Array.isArray(it.ax) && it.ax.length && !axPerfect(it) && Math.random() < c) { const e = it.ax[Math.floor(Math.random() * it.ax.length)], g = GEMD[e[0]]; if (g) e[1] = g.v; }
  return it;
}
function dgAttrBoost(it) { if (it.rar >= 2 && Math.random() < .4) { const st = ['str', 'agi', 'int', 'vit'], k = pick(st); it.bon[k] = (it.bon[k] || 0) + Math.max(1, Math.round(it.ilvl / 3)); } }
const UP_DROP = { ferro: .08, essencia: .02, bFerro: .6, bEss: .3 };   // v2.4.1: chance menor — comum: ferro 8% / essência 2% • chefe: ferro 60% / essência 30%
function rollLoot(T, mlvl, cls, luck) {
  luck = luck || 0;
  const out = [];
  out.push({ k: 'gold', n: Math.round(ri(T.gold[0], T.gold[1]) * (1 + (mlvl - T.lv[0]) * .2)) });
  /* v1.70: materiais de CRIAÇÃO não caem mais dos monstros — vêm de QUEBRAR equipamentos. Todo monstro pode deixar só os de APRIMORAMENTO (Minério de Ferro e Essência Arcana), com chance menor que antes. */
  if (!T.chest && !T.dummy) {
    if (Math.random() < (T.boss ? UP_DROP.bFerro : UP_DROP.ferro)) out.push({ k: 'mat', id: 'ferro', n: T.boss ? ri(2, 4) : 1 });
    if (Math.random() < (T.boss ? UP_DROP.bEss : UP_DROP.essencia)) out.push({ k: 'mat', id: 'essencia', n: T.boss ? ri(1, 2) : 1 });
  }
  if (Math.random() < T.eq * (1 + luck / 100) * (T.dg ? 1.3 : 1)) { const slot = pick(slotPool(cls)); let rar = rarRoll((T.rb || 0) + (T.dg ? .35 : 0) + luck / 50); if (T.boss) rar = Math.max(2, rar); const lk = 1 + luck / 50, sl = T.dg ? (Math.random() < .022 * lk ? 2 : Math.random() < .11 * lk ? 1 : 0) : 0; { const it = genItem(slot, Math.max(1, mlvl + ri(T.dg ? 1 : 0, 2)), rar, undefined, cls, sl, astralMo(T.id, T.dg ? 'dg' : T.boss ? 'boss' : 'mob')); if (luck > 0 && rar === 3) it.plus = ri(0, 4); if (T.dg) dgAttrBoost(it); if (T.boss) rollBossAttr(it, cls); out.push(it); } }
  if (mlvl >= 6 && Math.random() < (T.boss ? .05 : T.dg ? .004 : .0025) * (1 + luck / 100)) out.push(genCape(mlvl + ri(0, 2), cls));
  if (T.boss && !T.chest && Math.random() < (T.dg ? .035 : .02) * (1 + luck / 100)) out.push(rollScroll(cls, mlvl));   // gema: chance mínima em chefes
  if (CAMC && T.boss && !T.chest && mlvl >= CAM.lv && Math.random() < CAM.boss) out.push({ k: 'mat', id: 'pcaminho', n: 1 });   // v5.2.0
  if (Math.random() < T.pot) out.push({ k: 'pot', id: (Math.random() < .65 ? 'hp' : 'mp') + (T.lv[0] >= 50 ? '2' : ''), n: ri(1, T.boss ? 4 : 1) });
  return out;
}

/** Loot de um baú de dungeon (tier 1..3). Pode ser bom OU ruim: nível menor, raridade comum e sem slot. */
function dgChestLoot(dg, tier, cls, luck) {
  luck = luck || 0; const lk = 1 + luck / 50;
  const out = [], mk = (bad) => {
    const ilvl = Math.max(1, ri(dg.ilvl[0], dg.ilvl[1]) + (tier - 1) - (bad ? ri(8, 16) : 0));
    const rar = bad ? (Math.random() < .75 ? 0 : 1) : rarRoll([.7, 1.3, 2.4][tier - 1] + .3 + luck / 50);
    const p2 = bad ? 0 : [.09, .15, .26][tier - 1] * lk, p1 = bad ? .04 : [.34, .42, .48][tier - 1] * lk, r = Math.random();
    const sl = r < p2 ? 2 : r < p2 + p1 ? 1 : 0;
    const mo = Math.random() < .7 ? (dg.cm || ['dg_s1', 'dg_s2', 'dg_boss'])[tier - 1] : pick(dg.mm || ['dg_a', 'dg_b', 'dg_c', 'dg_d']);
    const it = genItem(pick(slotPool(cls)), ilvl, rar, undefined, cls, sl, astralMo(mo, 'chest', tier)); if (luck > 0 && rar === 3) it.plus = ri(0, 4); if (!bad) dgAttrBoost(it); return it;
  };
  out.push(mk(Math.random() < [.30, .22, .12][tier - 1] / (1 + luck / 100)));
  if (tier === 3 && Math.random() < .4) out.push(mk(false));
  if (Math.random() < [.02, .04, .1][tier - 1] * (1 + luck / 100)) out.push(genCape(ri(dg.ilvl[0], dg.ilvl[1]), cls));
  out.push({ k: 'gold', n: ri(600, 1100) * tier });
  if (Math.random() < .5) out.push({ k: 'mat', id: 'essencia', n: ri(1, 1 + tier) });
  if (Math.random() < [.01, .02, .05][tier - 1] * (1 + luck / 100)) out.push(rollScroll(cls, dg.ilvl[1]));   // gema (raro)
  return out;
}
function gainXp(c, n) { if (c.level >= MAX_LEVEL) { c.level = MAX_LEVEL; c.xp = 0; return 0; } c.xp += n; let up = 0; while (c.level < MAX_LEVEL && c.xp >= xpNeed(c.level)) { c.xp -= xpNeed(c.level); c.level++; c.pts += PTS_PER_LEVEL; c.sp++; up++; } if (c.level >= MAX_LEVEL) c.xp = 0; return up; }
const npcById = id => NPCS.find(n => n.id === id);
function questKill(c, type) {
  const out = [];
  for (const q of QUESTS) { const st = c.quests[q.id]; if (st && !st.done && q.tg === type && st.n < q.qty) { st.n++; if (st.n >= q.qty) out.push({ toast: 'Missão concluída: ' + q.t, sfx: 'questDone', log: `<span style="color:#6fdc7f">📜 Missão "${q.t}" pronta! Fale com ${npcById(q.npc).name}.</span>` }); } }
  return out;
}

/* ====================== MISSÕES DIÁRIAS E SEMANAIS ======================
   Reiniciam às 04:00 (horário de Brasília). Cada personagem tem 5 missões por dia e 4 por semana (sorteadas de uma lista;
   a lista do dia é igual para todos da mesma faixa de nível). Cada missão concluída dá XP e ouro, e enche a barra de baús
   (Bronze / Prata / Ouro). Os valores acompanham o nível do personagem.
   c.dq / c.wq = { k: chave do período, q: [{ id, n, need, done, got, xp, gold, reg? }], pts, ch: [baú recebido ×3] }            */
const RESET_UTC_MS = 7 * 3600e3;                                       // 04:00 em Brasília (UTC−3)
const dayKey = t => Math.floor((t - RESET_UTC_MS) / 86400e3);
const weekKey = t => Math.floor((dayKey(t) + 3) / 7);                  // a semana começa na segunda-feira, 04:00
const dayEnd = t => (dayKey(t) + 1) * 86400e3 + RESET_UTC_MS;
const weekEnd = t => ((weekKey(t) + 1) * 7 - 3) * 86400e3 + RESET_UTC_MS;
const REGN = { 2100: 'o Arquipélago Celeste', 1500: 'as Terras Mortas', 0: 'as Planícies de Aurora', 300: 'Solara', '-300': 'Nevasca', '-600': 'Vulcânia', '-900': 'a Cidade das Máquinas', 1200: 'o Litoral da Maré' };
const regOf = (x, z) => WORLD.regAt(x, z || 0);   // v3.0.0: região pelo lugar no mapa (x e z)
const bandReg = L => (L < 50 ? 0 : L < 75 ? 300 : L < 100 ? -300 : L < 170 ? -600 : L < 200 ? 1200 : L < 300 ? 1500 : 2100);   /* v4.8: Terras Mortas e Arquipélago também */   // v3.0.4: 170+ patrulha a praia
const dwGold = L => Math.round((4000 + L * L * 45) / 100) * 100;      // ouro-base por nível (nível 100 ≈ 454 mil)
const DWT = {   // q(L, semanal) = quantidade • rw = peso da recompensa • min = nível mínimo
  kill:  { i: '⚔️', t: 'Caçada', d: n => `Derrote ${n} monstros em qualquer lugar.`, ev: 'kill', q: (L, w) => w ? 220 + Math.round(L * 3) : 24 + Math.round(L * .36), rw: 1 },
  reg:   { i: '🗺️', t: 'Patrulha', d: (n, q) => `Derrote ${n} monstros em ${REGN[q.reg]}.`, ev: 'kill', q: (L, w) => w ? 160 + Math.round(L * 2.4) : 18 + Math.round(L * .3), rw: 1.1 },
  boss:  { i: '👹', t: 'Caçador de Chefes', d: n => `Derrote ${n} chefes (de região ou de calabouço).`, ev: 'kill', q: (L, w) => w ? 10 : L < 30 ? 2 : 3, rw: 1.5 },
  dg:    { i: '🏺', t: 'Explorador de Calabouços', d: n => `Conclua ${n} calabouço${n > 1 ? 's' : ''}.`, ev: 'dg', q: (L, w) => w ? 3 : 1, rw: 2.2, min: 50 },
  wb:    { i: '☠️', t: 'Herói do Mundo', d: n => `Participe da derrota de ${n} Chefe${n > 1 ? 's' : ''} de Mundo.`, ev: 'wb', q: (L, w) => w ? 3 : 1, rw: 2.2 },
  enh:   { i: '⚒️', t: 'Mão de Ferreiro', d: n => `Aprimore equipamentos ${n} vez${n > 1 ? 'es' : ''} (com o Ferreiro).`, ev: 'enh', q: (L, w) => w ? 12 : 3, rw: 1 },
  craft: { i: '🔨', t: 'Forjador', d: n => `Forje ${n} item${n > 1 ? 'ns' : ''} (com o Ferreiro).`, ev: 'craft', q: (L, w) => w ? 8 : 2, rw: 1 },
  pot:   { i: '🧪', t: 'Alquimista', d: n => `Use ${n} poções.`, ev: 'pot', q: (L, w) => w ? 70 : 12, rw: .8 },
  sock:  { i: '💎', t: 'Lapidário', d: n => `Engaste ${n} gema${n > 1 ? 's' : ''} (com um Gemólogo).`, ev: 'sock', q: (L, w) => w ? 2 : 1, rw: 1.4, min: 60 }};
const DCH = [{ n: 'Bronze', need: 2, g: 2 }, { n: 'Prata', need: 4, g: 4 }, { n: 'Ouro', need: 5, g: 9 }];        // baú do dia: missões concluídas • g = × ouro-base
const WCH = [{ n: 'Bronze', need: 10, g: 14 }, { n: 'Prata', need: 22, g: 30 }, { n: 'Ouro', need: 36, g: 60 }];      // baú da semana: pontos (diária = 1, semanal = 4)
const dwHash = (a, b, c) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const dwRng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** v1.74: XP das diárias/semanais — diária ≈ meio nível, semanal ≈ 1,5 nível (do nível ATUAL; o peso da missão vale no máx. ×1,3) */
const dwXp = (L, w, id) => Math.max(10, Math.round(xpNeed(Math.max(1, L | 0)) * (w ? 1.5 : .5) * Math.min(1.3, (DWT[id] && DWT[id].rw) || 1)));
function dwGen(c, w, key) {
  const L = Math.max(1, c.level | 0), rng = dwRng(dwHash(key, Math.floor(L / 25), w ? 7 : 3));
  const pool = Object.keys(DWT).filter(k => k !== 'kill' && L >= (DWT[k].min || 0)), ids = ['kill'];
  for (let n = w ? 3 : 4; n > 0 && pool.length; n--) ids.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  const q = ids.map(id => {
    const T = DWT[id], need = Math.max(1, T.q(L, w)), o = { id, n: 0, need, done: 0, got: 0,
      xp: dwXp(L, w, id), gold: Math.round(dwGold(L) * (w ? 8 : 1) * T.rw / 100) * 100 };
    if (id === 'reg') o.reg = bandReg(L);
    return o; });
  return { k: key, q, pts: 0, ch: [0, 0, 0] };
}
/** garante que as missões do personagem são do dia/da semana atual (sorteia novas quando passa das 04:00) */
function dwSync(c, now) {
  now = now || Date.now(); const dk = dayKey(now), wk = weekKey(now);
  if (!c.dq || c.dq.k !== dk) c.dq = dwGen(c, 0, dk);
  if (!c.wq || c.wq.k !== wk) c.wq = dwGen(c, 1, wk);
  for (const w of [0, 1]) for (const q of (w ? c.wq : c.dq).q) if (!q.got) q.xp = Math.max(q.xp || 0, dwXp(c.level, w, q.id));   // missões antigas / subiu de nível: XP acompanha o nível atual
  return c;
}
/** um evento do jogo (abate, calabouço, aprimorar...) avança as missões do dia e da semana */
function dwEv(c, ev, a) {
  const out = []; if (!c) return out; dwSync(c); a = a || {};
  if (c.quests) { if (ev !== 'kill') out.push(...questKill(c, '@' + ev)); else if (a.boss) out.push(...questKill(c, '@boss')); }   // v4.70.0: missões por atividade
  if (c.of) out.push(...ofEv(c, ev, a));                         // v4.67.0: Guildas de Ofício
  if (c.spq) out.push(...spEv(c, ev, a));                       // Provação dos Caminhos (nível 100)
  for (const w of [0, 1]) { const box = w ? c.wq : c.dq;
    for (const q of box.q) {
      if (q.done) continue; const T = DWT[q.id]; if (!T || T.ev !== ev) continue;
      if (q.id === 'reg' && regOf(a.x, a.z) !== q.reg) continue;
      if (q.id === 'boss' && !a.boss) continue;
      q.n = Math.min(q.need, q.n + 1);
      if (q.n >= q.need) {
        q.done = 1; box.pts += w ? 4 : 1; if (!w) c.wq.pts += 1;
        const tx = DWT[q.id].t;
        out.push({ gp: w ? GP.wq : GP.dq, toast: `${w ? '🗓️' : '📅'} Missão ${w ? 'semanal' : 'diária'} concluída: ${tx}!`, sfx: 'questDone', log: `<span style="color:#7fe0ff">${w ? '🗓️ Semanal' : '📅 Diária'} "${tx}" concluída! Receba a recompensa na janela de missões (<b>Q</b>).</span>` });
      }
    } }
  return out;
}

/* ====================== CAMINHOS DE ESPECIALIZAÇÃO (nível 100) ======================
   Cada classe tem 3 caminhos que vão mudar o ESTILO de luta. Por enquanto só a escolha existe (os estilos virão depois):
   o caminho vira um selo ao lado do nome e um título. Para liberar a escolha o jogador faz a Provação dos Caminhos.
   c.spec = id do caminho • c.spq = { on, k: monstros, d: calabouço, w: chefes de mundo, ok: provas cumpridas } */
const SPEC_LV = 100, SPEC_COST = 5e6, SPEC_RESET = 1e7;
const SPQ = { kills: 300, kmin: 85, dg: 'abismo', wb: 1 };
const SPECS = {
 guerreiro: [
  { id: 'rubra', n: 'Lâmina Rubra', i: '🩸', c: '#e04848', t: 'O Furioso', d: 'Abre mão de defesa em troca de fúria: golpes brutais, sangramento e velocidade de ataque.' },
  { id: 'comandante', n: 'Senhor da Guerra', i: '📯', c: '#e0a030', t: 'O General', d: 'Comanda o campo de batalha com gritos de guerra, bônus para o grupo e golpes devastadores em área.' },
  { id: 'dancarino', n: 'Dançarino de Aço', i: '🌪️', c: '#5fb4ff', t: 'O Duelista', d: 'Giros e investidas encadeados: mobilidade, combos de lâmina e movimentos sem pausa.' }],
 arqueiro: [
  { id: 'elite', n: 'Atirador de Elite', i: '🎯', c: '#ffd24a', t: 'O Preciso', d: 'Alcance máximo, crítico altíssimo e tiros que atravessam as defesas.' },
  { id: 'cacador', n: 'Caçador Selvagem', i: '🌿', c: '#6fcf6a', t: 'O Rastreador', d: 'Armadilhas, venenos e feras companheiras: controle do campo e dano em vários alvos.' },
  { id: 'elemental', n: 'Arqueiro Elemental', i: '☄️', c: '#b06aff', t: 'O Arcano', d: 'Flechas carregadas de fogo, gelo e raio, com um efeito especial a cada disparo.' }],
 mago: [
  { id: 'piromante', n: 'Piromante', i: '🔥', c: '#ff6a3a', t: 'Chama Viva', d: 'Fogo em área e queimaduras: dano explosivo e contínuo.' },
  { id: 'criomante', n: 'Criomante', i: '❄️', c: '#6fd0ff', t: 'Frio Eterno', d: 'Gelo e controle: lentidão, congelamento e barreiras geladas.' },
  { id: 'arcanista', n: 'Arcanista', i: '⚡', c: '#c58bff', t: 'Poder Puro', d: 'Arcano e raio: rajadas rápidas, mana abundante e feitiços encadeados.' }],
 assassino: [
  { id: 'sombra', n: 'Sombra Mortal', i: '🌑', c: '#8a7aff', t: 'O Silencioso', d: 'Furtividade e golpes críticos fulminantes, surgindo do nada.' },
  { id: 'veneno', n: 'Mestre dos Venenos', i: '☠️', c: '#5adf6a', t: 'O Peçonhento', d: 'Lâminas envenenadas e armadilhas: dano contínuo que se acumula no alvo.' },
  { id: 'fantasma', n: 'Lâmina Fantasma', i: '🌀', c: '#7fe0ff', t: 'O Intocável', d: 'Esquiva e mobilidade extremas, sumindo e reaparecendo antes do golpe.' }],
 cavaleiro: [
  { id: 'paladino', n: 'Paladino da Aurora', i: '✨', c: '#ffe28a', t: 'A Luz', d: 'Luz sagrada: proteção, cura de aliados e golpes que queimam os profanos.' },
  { id: 'lanceiro', n: 'Lanceiro Real', i: '🐎', c: '#ffb347', t: 'A Carga', d: 'Investidas devastadoras e golpes de impacto: o cavaleiro que ataca primeiro.' },
  { id: 'sombrio', n: 'Cavaleiro Sombrio', i: '🌘', c: '#b07aff', t: 'A Sombra', d: 'Poder sombrio: drena a vida dos inimigos e troca defesa por dano.' }],
 tanque: [
  { id: 'bastiao', n: 'Bastião Inabalável', i: '🏰', c: '#9fb2c6', t: 'A Muralha', d: 'Provocação, defesa colossal e proteção do grupo inteiro.' },
  { id: 'vingador', n: 'Vingador de Ferro', i: '⚖️', c: '#ff7a5a', t: 'O Reflexo', d: 'Devolve o dano recebido: reflexo, contra-ataques e correntes punitivas.' },
  { id: 'guardiao', n: 'Guardião da Vida', i: '💚', c: '#6fe39a', t: 'O Protetor', d: 'Regeneração e resistência: sustenta o grupo e aguenta qualquer batalha.' }],
 pierrot: [
  { id: 'ilusionista', n: 'Ilusionista Sombrio', i: '🎭', c: '#c58bff', t: 'O Enganador', d: 'Ilusões e clones: confunde os inimigos e ataca de todos os lados.' },
  { id: 'cerimonias', n: 'Mestre de Cerimônias', i: '🎪', c: '#ff8fb1', t: 'O Anfitrião', d: 'Comanda o espetáculo: atrações, encantos de plateia e bônus para os aliados.' },
  { id: 'curinga', n: 'Curinga do Destino', i: '🃏', c: '#ffd24a', t: 'O Apostador', d: 'Aposta na sorte: críticos devastadores, mais drops e golpes imprevisíveis.' }]};
const specOf = c => { const l = SPECS[c.cls]; return l && c.spec ? l.find(x => x.id === c.spec) || null : null; };
/** Provação dos Caminhos: abate monstros de Nevasca (Nv ≥ kmin), conclui o Abismo e ajuda a derrotar um chefe de mundo. */
function spEv(c, ev, a) {
  const out = []; if (!c || !c.spq || !c.spq.on || c.spq.ok) return out; const q = c.spq; a = a || {};
  if (ev === 'kill') { if (regOf(a.x, a.z) !== -300 || (a.lvl || 0) < SPQ.kmin || q.k >= SPQ.kills) return out; q.k++; }
  else if (ev === 'dg') { if (a.id !== SPQ.dg || q.d) return out; q.d = 1; out.push({ toast: '🌌 Provação: o Abismo foi vencido!', sfx: 'questAccept' }); }
  else if (ev === 'wb') { if (q.w >= SPQ.wb) return out; q.w++; out.push({ toast: '☠️ Provação: chefe de mundo derrotado!', sfx: 'questAccept' }); }
  else return out;
  if (q.k >= SPQ.kills && q.d && q.w >= SPQ.wb) { q.ok = 1; out.push({ toast: '🌟 Provação dos Caminhos concluída!', sfx: 'questDone', log: '<span style="color:#ffe28a">🌟 <b>Provação dos Caminhos concluída!</b> Volte a um Mestre dos Caminhos para escolher o seu.</span>' }); }
  return out;
}

/* ====================== ÁRVORE DE HABILIDADES (v4.97.0; liberada para todos na v5.5.0, nível 100+) ======================
   Cada habilidade tem 3 ramos (a, b, c) → cada ramo abre 2 (1, 2) → cada um tem 2 atalhos (x, y) que se juntam no poder final (f).
   c.tk = { nº da habilidade: caminho }, ex.: 'a1xf'. Só UM caminho por habilidade; cada letra custa 1 ponto.
   TK[classe][i] = 'M:Raiz,Final 1,Final 2|M:...|M:...' — M = modelo do ramo (TKM: raiz | passo 1 | final 1 | passo 2 | final 2); ^n = criatura do poder final. */
const TV_GM = 0, TV_LV = 100, TV_RESET = 5e6;   // a árvore abre no nível 100 (decisão do dono, 31/12)
/* v4.98.0: cada modelo tem VARIAÇÕES; a 1ª vez que a classe usa a letra pega a 1ª, a 2ª vez pega a 2ª… assim os ramos não se repetem na mesma classe */
const TKM = {
  P: ['d:4|cr:4|d:6,ex:10|pv:8|cg:24', 'cg:18|ds:3|ds:5,d:4|cf:6|cf:10,pr:6', 'pv:12|ad:4|ad:6,d:4|lg:6|d:5,so:10', 'lg:6|af:6|af:9,d:4|ex:8|ex:12,km:2', 'ds:4|so:6|so:9,pr:6|cr:5|cr:6,cg:12'],        // potência
  A: ['r:8|zo:2|zo:3,r:4|st:0.3|on:15', 'on:9|em:2|zo:3,on:5|af:5|bm:16', 'cz:2|r:5|zo:4,cz:1|sl:1|cz:3,sl:1', 'bm:9|px:1|bm:12,px:1|r:5|on:12,ds:3'],                                                                 // área
  E: ['eco:9|cr:4|eco:8,d:3|px:1|eco:6,bm:8', 'eco:8|nr:6|eco:9,nr:4|pr:6|nr:10,pr:5', 'cg:20|ds:3|cg:16,eco:8|mn:3|eco:9,mn:3', 'nr:8|cg:12|eco:12|vc:15|nr:8,vt:10'],                                              // eco
  C: ['ch:2|cr:4|ch:2,ef:1|sl:1|ch:2,r:5', 'cz:2|st:0.3|cz:3,d:3|ch:1|ch:2,cz:1', 'ch:2|zo:2|zo:3,ch:1|af:6|ch:1,af:6', 'ch:1|em:2|ch:1,bm:9|ds:3|ch:2,ds:4'],                                                       // chuva
  R: ['ro:12|ef:1|ro:10,mt:12|px:1|ro:6,d:5', 'vt:9|cr:4|vt:11,ad:4|pv:8|ro:11,pv:6', 'ro:9|ad:5|ro:9,ad:5|st:0.3|vt:11,st:0.3'],                                                                                           // segue em frente / volta
  S: ['sa:2|sa:1|sa:2,ef:1|cr:4|cr:5,d:6', 'sa:2|af:6|sa:1,af:9|lg:6|lg:8,vt:8', 'sa:1|mk:1|sa:2,mk:1|km:1|km:2,d:6'],                                                                                                // corrente
  D: ['dr:1|pd:10|dr:2,pd:12|cu:1|cu:2,d:5', 'dr:1|mn:2|dr:1,mn:3,d:4|af:5|dr:2,af:7'],                                                                                                                                // dreno
  K: ['cd:-5|rc:0.1|rc:0.2,cd:-3|km:1|km:2,fd:4', 'nr:7|vc:15|nr:8,vc:10|cg:10|cd:-6,cg:10', 'cd:-4|pr:6|pr:10,cd:-2|mn:3|nr:9,mn:2', 'km:1|rz:0.5|rz:1,cd:-3|fd:4|fd:6,cr:3'],                                      // ritmo
  M: ['mk:2|cr:4|mk:3,ex:8|st:0.3|d:6,st:0.2', 'mk:2|cf:6|mk:2,cf:8|so:6|so:10,ad:3', 'ad:5|mk:1|mk:2,ad:4|pv:8|pv:12,cg:10'],                                                                                        // marca
  F: ['st:0.3|sl:1|st:0.4,d:4|px:1|px:1,zo:3', 'px:1|af:6|af:9,st:0.3|em:2|em:2,bm:12', 'sl:1|rt:0.5|rt:0.7,d:5|ad:4|ad:6,sl:1', 'rt:0.4|pt:5|rt:0.5,pt:8|sh:5|st:0.4,sh:5', 'em:2|st:0.3|em:1,on:13|cg:12|cg:18,st:0.2'],   // controle
  Z: ['zo:3|r:4|zo:3,ad:3|sl:1|zo:2,px:1', 'zo:3|af:5|zo:2,af:8|em:1|gi:4,zo:1', 'gi:4|dr:1|gi:4,dr:1|px:1|zo:4,px:1'],                                                                                                // chão ativo
  H: ['h:1|d:3|h:1,ef:1|cr:4|d:6', 'h:1|af:5|h:1,af:6|ds:3|ds:5,cz:1', 'h:1|cg:10|h:1,cg:10|km:1|pr:8,ch:1'],                                                                                                          // mais golpes
  X: ['ef:1|d:4|ef:2|cr:4|ef:1,al:1', 'ef:1|af:6|ef:1,af:8|mt:15|mt:20,al:1', 'ef:2|dr:1|ef:1,dr:1,d:4|ad:4|al:1,ad:5', 'ef:1|bm:8|ef:1,bm:12|pv:6|al:1,pv:10', 'af:6|ef:1|ef:1,cr:5|km:1|al:1,ef:1,km:1', 'ef:1|ex:8|ef:1,ex:12|sl:1|al:1,zo:2', 'ef:1|cf:5|ef:1,cf:8|pt:4|al:1,mt:15'],   // elemento
  T: ['sh:5|dr:1|sh:6,dr:1|cd:-4|fd:5,sh:4', 'sh:5|em:2|sh:5,em:1|cu:1|cu:2,sh:4'],                                                                                                                                    // proteção depois do golpe
  L: ['fe:1|fe:1|fe:2|dr:4|fe:1,dr:5', 'dr:5|fe:1|fe:1,dr:6|d:5|dr:10,d:4', 'h:1|fe:1|fe:1,h:1|dr:4|h:2,d:6'],                                                                                                                      // feixes do Dreno
  4: ['sh:5|vc:12|hl:5,sh:5|rz:1|hl:6'],                                                                                                                                                                              // cura só de quem usa
  1: ['fo:1|fl:1|fl:1,ef:1|af:6|sa:1,af:6'], 2: ['fo:2|fr:12|zo:4|st:0.3|bm:15'], 3: ['fo:3|pv:8|eco:10|ad:4|ex:10,rc:0.3'],                                                                                          // formas da Bola de Fogo
  U: ['bd:2|bc:2|bd:2,bc:2|du:2|bd:3', 'bc:2|vc:12|bc:2,ha:6|pr:6|bd:2,pr:8', 'bd:2|rv:0.3|bd:2,rv:0.4|mr:0.4|bc:3,mr:0.4'],                                                                                           // buff de ataque
  V: ['bs:3|bv:2|bs:4|mr:0.5|bs:2,mr:0.5', 'bs:2|rv:0.3|bs:3,rv:0.4|cu:2|bv:3,cu:3'],                                                                                                                                  // buff de defesa
  N: ['no:25|st:0.4|no:20,st:0.3|rz:1|no:10,rz:1', 'nf:25|sh:5|nf:25,sh:4|vc:12|nf:15,vc:12', 'no:20|px:1|no:25,px:1|cu:2|no:15,cu:3', 'no:15|pr:7|no:15,nf:18|cd:-4|pr:10,cd:-3', 'nf:20|mn:3|nf:22,mn:3|sh:4|no:20,sh:4'],   // explode ao usar / ao acabar
  W: ['au:3|du:2|au:3,du:1|mr:0.5|au:2,rz:1', 'au:2|bs:2|au:3,bs:2|vc:12|au:2,nf:18', 'au:2|rv:0.3|au:2,rv:0.4|bc:2|au:3,bc:2'],                                                                                       // aura que fere
  J: ['hl:4|hs:20|hl:5|du:1|hs:40'], O: ['hl:4|sh:5|hl:5,sh:4|cd:-4|hl:3,cd:-4'],                                                                                                                                    // cura
  G: ['gp:6|cd:-4|gp:8|fd:5|gp:4,fd:5', 'gp:5|sh:5|gp:6,sh:5|mn:3|gp:5,mn:4', 'gp:5|vc:15|gp:5,vc:10|rz:1|gp:6,rz:1'],                                                                                                // grupo
  Q: ['ha:8|bv:3|ha:10,bv:3|cd:-5|cd:-6,fd:4', 'vc:15|pr:6|ha:8,pr:8|bv:2|bv:4,cu:2'],                                                                                                                                // velocidade
  Y: ['cm:6|cd:-4|cm:9|hc:15|cm:6,hc:15', 'cm:5|pr:6|cm:6,pr:8|sh:4|cm:5,sh:5'],                                                                                                                                      // invocado mais forte
  B: ['cn:1|hc:10|cm:8|du:3|du:3,cm:5', 'cn:1|cm:5|cm:6,no:20|cd:-4|cd:-5,hc:12'],                                                                                                                                    // mais invocados
  I: ['de:3|dd:1|de:3,dd:1|st:0.3|mk:3', 'de:3|af:6|de:2,af:8|sl:1|rt:0.6,dd:1'] };                                                                                                                                   // maldição
/* atalhos (os dois pontinhos antes do poder final): um de dano e um de utilidade, sorteados sem repetir dentro da habilidade */
const TKSO = 'd:3 cr:3 ex:6 pv:6 af:5 so:6 cg:9 ds:3 pr:5 cf:5 lg:5 pt:5 pd:8 ad:3 fd:3 mt:12 bm:4 bc:2 bd:1.5 no:8 nf:10 cm:4 rz:0.5 hl:2 gp:3'.split(' ');
const TKSU = 'cd:-3 mp:-20 sh:4 vc:12 mn:2 cu:1 nr:4 dr:1 km:1 sl:1 em:1 rc:0.1 st:0.2 r:5 bs:2 bv:2 rv:0.2 du:1 hc:10 mr:0.3'.split(' ');
const TK = {
  guerreiro: [
    'P:Estocada Brutal,Golpe do Carrasco,Lâmina Certeira|E:Fôlego de Aço,Quatro Vezes Aço,Investida Contínua|X:Corte Fundo,Hemorragia,Sangue que se Espalha',
    'A:Giro Largo,Ciclone de Aço,Vendaval|E:Giro Duplo,Redemoinho,Olho do Ciclone|X:Lâminas Serrilhadas,Tempestade de Cortes,Chuva de Sangue',
    'P:Impacto Pesado,Aríete,Quebra-Linhas|R:Sem Freio,Atropelo,Carga Mortal|T:Avanço Protegido,Muro que Avança,Coragem',
    'U:Voz de Guerra,Brado do Rei,Eco do Exército|V:Peito Aberto,Pele de Ferro,Espírito Inabalável|N:Grito que Fere,Onda de Fúria,Comando de Guerra',
    'A:Fenda Maior,Chão Partido,Abalo Secundário|F:Tremor,Terra Presa,Garganta da Terra|R:Rachadura,Falha Geológica,Mordida da Terra',
    'V:Sangue Quente,Couro Grosso,Ferida Fechada|U:Sede de Sangue,Frenesi,Vingança|W:Sangue que Queima,Pacto de Guerra,Juramento',
    'U:Raiva Cega,Fúria Primordial,Raiva sem Fim|V:Couro Grosso,Imparável,Dor é Combustível|W:Calor da Fúria,Inferno Vivo,Presença Brutal',
    'A:Tempestade Aberta,Campo de Trovão,Segundo Trovão|S:Raio que Salta,Rede de Trovões,Descarga|M:Marca do Trovão,Sentença do Céu,Ira do Trovão',
    'R:Voo do Dragão,Dragão de Fogo^2,Garra do Dragão|X:Lâmina em Chamas,Fogo de Dragão,Incêndio|E:Duas Cabeças,Dragão Gêmeo,Rugido',
    'H:Quarto Abalo,Fim da Terra,Golpe Final|Z:Terra Viva,Chão em Ruínas,Abismo|F:Peso do Mundo,Montanha,Esmagamento'],
  arqueiro: [
    'P:Tiro na Cabeça,Olho da Morte,Flecha Perfeita|S:Ricochete,Flecha Viva,Quique Fatal|E:Corda Dupla,Flecha Gêmea,Tiro Rápido',
    'C:Mais Flechas,Dilúvio de Flechas,Nuvem Negra|A:Chuva Larga,Campo de Flechas,Segunda Salva|M:Alvo Marcado,Todos na Mira,Precisão da Chuva',
    'Q:Pés de Vento,Vento Livre,Sempre em Fuga|N:Pólvora Extra,Grande Explosão,Recuo Tático|T:Recuo Seguro,Fuga Perfeita,Contra-ataque',
    'U:Foco Total,Predador,Transe|Q:Reflexos,Instinto do Caçador,Respiração|N:Espírito Solto,Onda Espiritual,Chamado do Espírito',
    'S:Vento que Salta,Flechas do Furacão,Rajada Certeira|X:Vento Cortante,Mil Cortes,Vendaval Vermelho|K:Mão Leve,Vento sem Fim,Ritmo do Vento',
    'F:Rajada Forte,Prisão de Vento,Centro do Tufão|A:Tufão Aberto,Olho do Tufão,Rajada Dupla|X:Vento Gelado,Nevasca Repentina,Geada Viva',
    'S:Trovão que Salta,Corrente de Trovões,Descarga Certeira|A:Trovão Largo,Chão Elétrico,Eco do Trovão|P:Carga Máxima,Flecha do Juízo,Tensão Alta',
    'P:Ponta Negra,Flecha do Fim,Perfurar a Alma|X:Ponta Envenenada,Veneno Sombrio,Praga da Flecha|R:Sem Parar,Rasgo no Mundo,Dilacerar Tudo',
    'H:Mais Estrelas,Céu Aberto,Estrela Maior|C:Estrelas Soltas,Céu Estrelado,Chuva de Luz|Z:Chão de Estrelas,Constelação Viva,Gravidade Celeste',
    'R:Cauda do Cometa,Águia do Cometa^3,Impacto Estelar|E:Cometa Gêmeo,Dois Cometas,Órbita|X:Cometa Elétrico,Cauda de Raios,Rastro Vivo',
    'G:Bênção Maior,Floresta Viva,Canto da Mata|K:Bênção Rápida,Seiva Eterna,Vigor da Mata|N:Raízes Furiosas,Mata Desperta,Ciclo Natural',
    'U:Olhar Afiado,Visão do Falcão,Vigília|V:Voo Baixo,Penas de Aço,Céu Calmo|N:Grito do Falcão,Mergulho,Vento a Favor'],
  mago: [
    '1:Leque de Fogo,Tempestade de Brasas,Fogo Vivo|2:Bola Gigante,Coração de Vulcão,Sol em Miniatura|3:Lança Flamejante,Lança Dupla,Execução Solar',
    'A:Onda Larga,Era do Gelo,Segunda Nevasca|E:Nova Dupla,Nova Tripla,Olho da Nevasca|T:Abraço Gelado,Coração Congelado,Fôlego Frio',
    'V:Barreira Forte,Fortaleza Arcana,Fluxo Infinito|W:Lâminas em Órbita,Órbita Cortante,Giro Arcano|N:Escudo Explosivo,Colapso do Escudo,Domínio',
    'A:Impacto Maior,Mar de Lava,Cataclismo|C:Chuva de Meteoros,Céu em Chamas,Estrelas Cadentes|R:Meteoro Rolante,Fênix do Meteoro^1,Esmagamento',
    'S:Raio em Corrente,Teia de Raios,Descarga Total|X:Campo Elétrico,Campo Eterno,Gaiola de Trovões|D:Raio Sifão,Vampiro Arcano,Raio Perpétuo',
    'J:Cura Plena,Renascer,Fonte da Vida|4:Luz Interior,Milagre,Oração de Guerra|N:Luz que Fere,Aurora Cortante,Vida Infinita',
    'Z:Nevasca Longa,Dragão do Inverno^2,Olho do Furacão|C:Granizo,Mil Lâminas,Queda de Geleira|F:Prisão Gelada,Estátuas,Quebrar o Gelo',
    'C:Mais Fogo,Fim dos Tempos,Céu Vermelho|P:Força do Fim,Juízo Final,Foco Sombrio|K:Ritual Rápido,Apocalipse sem Fim,Pacto de Cinzas',
    'H:Mais Raios,Ira dos Céus,Olho do Trovão|M:Sentença,Réu Condenado,Tribunal de Raios|S:Corrente,Águia da Tempestade^3,Rede de Trovões',
    'F:Gravidade,Buraco Negro,Estrela Densa|P:Colapso,Anã Branca,Núcleo Denso|C:Estrelas Gêmeas,Via Láctea,Pulsar',
    'U:Força Arcana,Ascensão Arcana,Poder Constante|W:Aura Viva,Avatar do Raio,Mar de Mana|N:Despertar,Tempo Dobrado,Eco do Poder'],
  assassino: [
    'P:Corte Letal,Garganta Aberta,Corte Perfeito|X:Lâmina Envenenada,Peçonha,Veneno que se Espalha|E:Corte Sombra,Quatro Lâminas,Sombra Fiel',
    'P:Joelhada Cruel,Quebra-Ossos,Passo Mortal|K:Passo Leve,Sempre nas Costas,Sede de Caça|T:Passo Intocável,Pele de Sombra,Sumir e Voltar',
    'P:Pontas Afiadas,Adaga no Coração,Mão Precisa|X:Adagas Serrilhadas,Mil Feridas,Sangria|M:Alvo Cravado,Todos Cravados,Ponto Fraco',
    'A:Dança Aberta,Salão de Lâminas,Segundo Ato|E:Bis,Dança sem Fim,Valsa Cortante|D:Dança de Sangue,Beijo Vermelho,Ritmo Mortal',
    'M:Marca Profunda,Contrato de Morte,Execução|K:Marca Rápida,Lista Longa,Próximo Alvo|X:Marca de Sangue,Ferida Aberta,Morte Contagiosa',
    'U:Sombra Afiada,Mestre das Sombras,Noite Longa|V:Véu Denso,Intangível,Respirar no Escuro|Q:Pés de Gato,Vulto,Desaparecer',
    'P:Bote,Bote Fatal,Salto Certeiro|Q:Fumaça Leve,Fantasma,Troca Rápida|N:Bomba de Fumaça,Fumaça Cortante,Cortina',
    'A:Estrela Maior,Céu sem Lua,Estrela Dupla|P:Ponta Negra,Estrela da Morte,Sexto Corte|X:Estrela Peçonhenta,Noite Venenosa,Praga da Estrela',
    'H:Mais Lâminas,Furacão de Aço,Olho da Lâmina|A:Tempestade Larga,Chuva Cortante,Última Rajada|D:Lâminas Sedentas,Banquete,Fome de Aço',
    'R:Fantasma Livre,Corvo da Morte^3,Corte do Além|E:Dois Fantasmas,Legião Fantasma,Eco do Além|X:Toque Frio,Alma Podre,Assombração',
    'I:Corrente Pesada,Elo Eterno,Presa Marcada|X:Corrente Venenosa,Ferrugem Negra,Elo Podre|K:Corrente Veloz,Sem Escapatória,Caçada',
    'I:Maldição Funda,Ruína,Fraqueza Exposta|X:Sangue Amaldiçoado,Hemorragia Sombria,Maldição Viva|K:Sussurro Rápido,Mil Maldições,Prazer Sombrio'],
  cavaleiro: [
    'P:Escudo Pesado,Golpe do Juramento,Quina de Aço|F:Atordoar,Sino de Ferro,Contenção|T:Guarda Alta,Bloqueio Perfeito,Resposta',
    'P:Investida Firme,Muralha em Marcha,Aríete Sagrado|F:Derrubar,Ninguém Passa,Cerco|R:Sem Recuar,Marcha Pesada,Linha de Frente',
    'V:Pés no Chão,Fortaleza Viva,Vigília|W:Escudo de Espinhos,Mil Espinhos,Guarda Ardente|N:Impacto da Guarda,Onda de Escudo,Prontidão',
    'U:Força da Muralha,Bastião Eterno,Dever|W:Bastião em Chamas,Luz que Queima,Presença Sagrada|N:Selo Sagrado,Explosão do Bastião,Ordem',
    'A:Cratera,Terra Consagrada,Tremor Sagrado|F:Peso da Armadura,Chão que Prende,Gravidade|E:Salto Duplo,Martelada,Queda Pesada',
    'O:Vontade Maior,Inquebrável,Fôlego Santo|4:Coragem,Corpo de Escudo,Voto de Guerra|N:Vontade que Fere,Luz Interior,Persistência',
    'S:Escudo que Quica,Disco Sagrado,Lançamento Certeiro|E:Escudo Gêmeo,Dois Escudos,Vaivém|X:Escudo Ardente,Sol de Aço,Chama Sagrada',
    'P:Raio Puro,Julgamento da Luz,Feixe Concentrado|X:Luz Ardente,Fogo Sagrado,Purificação|D:Luz que Cura,Graça,Luz Constante',
    'N:Égide Explosiva,Estilhaço Sagrado,Guarda Rápida|W:Égide Ardente,Coroa de Luz,Halo|V:Égide Firme,Santuário Interior,Guarda Real',
    'A:Fortaleza Maior,Chão Sagrado,Segunda Queda|C:Pedras da Fortaleza,Muralha em Ruínas,Torres|P:Peso da Fé,Leão da Fortaleza^7,Sentença',
    'R:Onda sem Fim,Maré de Luz,Rompe-Fileiras|E:Onda Dupla,Duas Marés,Eco do Bastião|F:Onda Pesada,Todos de Joelhos,Correnteza',
    'V:Muralha Alta,Cidadela,Reza|T:Muralha Firme,Refúgio,Cruzada|N:Muralha Viva,Muralha Ardente,Chamado',
    'R:Corte da Maré,Tsunami,Correnteza Mortal|X:Água Gelada,Mar Congelado,Gelo Vivo|E:Duas Ondas,Ressaca,Redemoinho'],
  tanque: [
    'F:Gancho Pesado,Presa Firme,Puxão Brutal|P:Gancho Afiado,Fisgada,Ponta de Aço|K:Corrente Leve,Mão Rápida,Gosto de Briga',
    'A:Pisão Largo,Chão Rachado,Réplica|F:Tremor Forte,Ninguém de Pé,Terra Funda|E:Pisa de Novo,Marcha do Titã,Bate-Estaca',
    'V:Casca Dura,Rei da Provocação,Risada|W:Raiva que Queima,Fogueira Viva,Afronta|N:Urro,Urro do Titã,Chamar a Briga',
    'F:Elos Pesados,Prisão de Aço,Nó de Ferro|X:Elos Farpados,Arame Farpado,Rasgo|A:Teia de Correntes,Campo de Aço,Puxão Duplo',
    'P:Soco de Pedra,Direto ao Céu,Queixada|A:Impulso Largo,Terra que Sobe,Segundo Impulso|T:Pose de Titã,Corpo de Rocha,Revide',
    'V:Ferro Fundido,Muralha Eterna,Forja Interior|N:Muralha que Estoura,Aço em Pedaços,Guarda Constante|W:Muralha em Brasa,Fornalha,Aço Quente',
    'P:Rolo Pesado,Bola de Demolição,Sem Perdão|F:Rolo Esmagador,Panqueca,Atropelar|T:Casco de Colosso,Colosso Imortal,Embalo',
    'A:Martelo Maior,Mundo Partido,Terceira Batida|E:Bate e Volta,Quatro Marteladas,Bigorna|R:Martelo que Corre,Touro do Titã,Martelo do Fim',
    'R:Avalanche Longa,Deslizamento,Soterrar|F:Avalanche Presa,Preso até o Pescoço,Arrastar|C:Elos Caindo,Chuva de Ferro,Queda Livre'],
  pierrot: [
    'P:Estocada Fina,Touché,Ponta Mágica|X:Florete Farpado,Nariz Vermelho,Piada Sangrenta|S:Estocada Saltitante,Pula-Pula,Truque Certeiro',
    'P:Florete Pesado,Voo Mortal,Mira de Circo|S:Florete Quicante,Pinball,Tabela|Y:Clone Afiado,Duplo Perfeito,Ator Principal',
    'Q:Passo Leve,Balé,Sumiu!|N:Pirueta Explosiva,Confete,Bis|T:Passo Sortudo,Reverência,Improviso',
    'U:Trevo de Quatro Folhas,Sorte Grande,Maré de Sorte|N:Caixa Surpresa,Surpresa!,Truque Rápido|V:Pé de Coelho,Intocável,Fôlego de Artista',
    'P:Três Atos,Ato Final,Clímax|X:Pontas Tortas,Comédia Trágica,Contagiante|K:Ritmo de Palco,Sem Intervalo,Aplausos',
    'B:Elenco Maior,Trupe Completa,Temporada Longa|Y:Clones Ensaiados,Estrelas do Show,Dublês|N:Entrada Triunfal,Clones Explosivos,Troca de Elenco',
    'A:Lona Maior,Picadeiro,Volta Olímpica|E:Mais uma Volta,Carrossel,Roda-Gigante|D:Palco Vermelho,Vampiro de Circo,Encore',
    'P:Mais Pólvora,KBUM MESMO,Fogo Certeiro|C:Bombinhas,Festa Junina,Traque|X:Bomba Incendiária,Circo em Chamas,Espalha Fogo',
    'H:Quinto Ato,O Show Não Para,Estrela do Show|A:Palco Aberto,Arena Lotada,Bis Final|R:Saída Triunfal,Máscara Final^8,Cai o Pano',
    'H:Mais Facas,Mil Facas,Faca Dourada|C:Facas Perdidas,Faqueiro,Acertou!|M:Alvo Giratório,Bem no Meio,Roda da Morte'],
  necromante: [
    'P:Osso Afiado,Lança do Túmulo,Osso Certeiro|R:Lança sem Fim,Coluna de Ossos,Empalar|E:Duas Lanças,Fileira de Lanças,Ossário',
    'B:Mais Ossos,Batalhão,Vigília dos Mortos|Y:Ossos de Guerra,Guarda Real,Ossos Duros|N:Despertar Violento,Tumba Aberta,Chamado Rápido',
    'A:Explosão Maior,Vala Comum,Segunda Explosão|X:Sangue Podre,Carnificina,Contágio|P:Cadáver Fresco,Explosão Perfeita,Banquete Macabro',
    'L:Segundo Feixe,Sugar Todos,Laço de Sangue|L:Sede,Dois Bebem Mais,Vampirismo|L:Feixe Longo,Teia de Sangue,Fome Eterna',
    'I:Fraqueza Profunda,Ruína Total,Condenado|X:Maldição Tóxica,Corpo Podre,Epidemia|K:Maldição Breve,Ladainha,Prazer Cruel',
    'V:Ossos Grossos,Trono de Ossos,Medula|W:Costelas Vivas,Mandíbulas,Roda de Ossos|N:Ossos que Estouram,Estilhaços de Osso,Remontar',
    'F:Prisão Funda,Sepultura,Aperto|Z:Chão de Ossos,Cemitério,Areia Movediça|A:Prisão Larga,Catacumba,Segunda Jaula',
    'B:Mais um Zumbi,Horda,Não Descansam|Y:Zumbis Gigantes,Abominação,Carne Dura|N:Saída da Terra,Terra Podre,Fome Rápida',
    'X:Praga Forte,Peste Negra,Pandemia|A:Nuvem Maior,Pântano,Última Onda|H:Mais Praga,Praga sem Fim,Foco da Praga',
    'S:Almas Famintas,Enxame Vivo,Alma Guia|H:Mais Almas,Legião de Almas,Alma Antiga|D:Almas Ladras,Colheita de Almas,Coro',
    'U:Pacto Maior,Rei dos Mortos,Pacto Longo|W:Sombras em Volta,Corte dos Mortos,Aura Negra|N:Preço do Pacto,Explosão Sombria,Barganha',
    'H:Mais Mortos,Fim dos Vivos,General Morto|Z:Terra dos Mortos,Reino Morto,Mãos da Cova|R:Marcha dos Mortos,Senhor da Morte^4,Atropelo Morto'],
  druida: [
    'P:Espinho Maior,Espinho Rei,Ponta de Pedra|R:Raiz Longa,Floresta de Espinhos,Empalar|X:Espinho Farpado,Roseira Brava,Mato que Corta',
    'U:Garras Longas,Lua Cheia,Noite de Caça|Q:Patas Velozes,Vento da Mata,Faro|W:Uivo Cortante,Fera à Solta,Instinto',
    'U:Patas Pesadas,Urso Ancestral,Inverno Longo|V:Pelo Grosso,Montanha Viva,Hibernar|W:Rugido,Terror da Mata,Dono do Território',
    'P:Garras Afiadas,Rasgar,Mordida Certeira|D:Gosto de Sangue,Banquete da Fera,Fome|X:Garras Sujas,Ferida Feia,Matança',
    'A:Pancada Larga,Clareira,Segunda Pancada|F:Pata Pesada,Enterrar,Buraco|E:Duas Patas,Terremoto da Fera,Estouro',
    'F:Vinhas Fortes,Jaula Verde,Abraço Verde|X:Vinhas Venenosas,Planta Carnívora,Hera Viva|Z:Mato Alto,Selva,Pântano Verde',
    'R:Tornado Solto,Furacão,Olho do Tornado|E:Dois Tornados,Ventania,Tromba|A:Tornado Largo,Vento sem Fim,Vento de Volta',
    'B:Mais um Lobo,Matilha Completa,Caçada Longa|Y:Lobos Alfa,Lobos Gigantes,Lobos Antigos|N:Uivo de Chegada,Emboscada,Matilha Pronta',
    'U:Uivo Maior,Rei da Matilha,Uivo Longo|Q:Uivo do Vento,Lua Protetora,Uivo de Guerra|N:Uivo que Fere,Onda do Uivo,Chamado da Lua',
    'V:Casca Grossa,Tronco Antigo,Seiva|W:Farpas,Primavera Brava,Colheita|N:Pólen Ardente,Flor Explosiva,Ciclo da Vida',
    'H:Mais Trovões,Tempestade Eterna,Raio Verde|S:Raio que Salta,Rede da Tempestade,Raio Vivo|Z:Chuva Elétrica,Lago de Raios,Olho da Tempestade',
    'H:Mais Fúria,Fúria sem Fim,Fúria Pura|Z:Terra Zangada,Chão que Morde,Garganta da Mata|P:Coração da Mata,Lobo Ancestral^5,Peso da Mata'],
  monge: [
    'P:Punho Fechado,Quebra-Rocha,Punho Perfeito|E:Mão Dupla,Quatro Mãos,Eco do Punho|F:Punho Pesado,Parar o Sangue,Montanha no Punho',
    'P:Chegada Forte,Bico da Garça,Sola de Ferro|E:Voadora Dupla,Vendaval da Garça,Pé que Volta|K:Sem Parar,Correnteza,Passos sem Fim',
    'A:Perna Longa,Ciclone do Templo,Roda do Vento|E:Dois Giros,Redemoinho de Pernas,Giro Eterno|R:Chute que Corta,Lâmina do Vento,Rasgo do Giro',
    'U:Garra do Tigre,Fúria do Tigre,Caça do Tigre|W:Presença do Tigre,Tigre Faminto,Rei da Montanha|N:Rugido do Tigre,Salto do Tigre,Tigre Paciente',
    'S:Chute que Salta,Cem Pés,Perna Viva|F:Chute Pesado,Sino do Templo,Silêncio do Mestre|R:Onda Longa,Chute sem Fim,Romper o Ar',
    'Q:Ar Puro,Mar Calmo,Meditação|V:Fôlego Curto,Muralha de Ar,Pulmão de Aço|N:Soltar o Ar,Tempestade Interior,Vazio',
    'V:Pele de Bronze,Estátua Viva,Mil Dias de Treino|W:Aura do Templo,Peso do Templo,Sino Dourado|T:Calma na Luta,Equilíbrio,Raiz da Montanha',
    'A:Queda Larga,Avalanche do Templo,Segunda Montanha|Z:Chão Partido,Vale Profundo,Terra que Treme|P:Queda Certeira,Fim da Montanha,Peso do Céu',
    'R:Voo do Dragão,Dragão Dourado^2,Garra Longa|X:Dor que Fica,Costela Partida,Golpe Interno|E:Dois Dragões,Dragões Gêmeos,Cauda do Dragão',
    'H:Mais Golpes,Dois Mil Golpes,Golpes sem Fim|C:Chuva de Punhos,Cem Estrelas,Céu Rachado|M:Ponto Fraco,Mil Marcas,Último Punho'],
  lanceiro: [
    'R:Lança Longa,Fio Infinito,Atravessar Tudo|P:Ponta Afiada,Olho do Lanceiro,Estocada Real|X:Ponta Farpada,Ferida Aberta,Sangue na Haste',
    'A:Giro Largo,Roda da Lança,Vento Cortado|E:Volta Dupla,Hélice,Giro sem Fim|F:Pancada da Haste,Varrer o Chão,Quebra-Joelhos',
    'A:Queda Larga,Cratera,Terra Aberta|P:Mergulho,Presa de Aço,Queda Mortal|K:Saltar de Novo,Voo sem Fim,Caçada do Céu',
    'V:Escama Grossa,Couro Antigo,Coração de Pedra|W:Escama Afiada,Espinhos Vivos,Medo do Dragão|U:Sangue Fervendo,Ira Antiga,Pulso do Dragão',
    'Z:Lança Giratória,Moinho de Aço,Olho do Redemoinho|P:Mira do Caçador,Lança do Destino,Um Só Golpe|S:Lança que Salta,Haste Inquieta,Caçada em Cadeia',
    'U:Voz do Dragão,Rugido do Rei,Chamado Antigo|Q:Sangue Veloz,Ninho,Pacto das Escamas|N:Rugido que Fere,Onda do Rugido,Ira do Ninho',
    'F:Peso da Haste,Chão Partido,Esmagar|A:Roda Maior,Terra que Sobe,Desabamento|E:Duas Voltas,Moinho Eterno,Segunda Descida',
    'V:Pulso Forte,Sangue de Pedra,Coração Blindado|U:Fúria do Coração,Chama do Peito,Batalha Longa|W:Sangue Quente,Calor do Ninho,Promessa',
    'P:Perna de Ferro,Sola Pesada,Chute Perfeito|K:Impulso Curto,Pé na Haste,Sem Tocar o Chão|F:Queda do Chute,Derrubada,Bate-Estaca',
    'H:Mais Estocadas,Mil Pontas,Haste sem Fim|C:Chuva de Golpes,Cerco de Aço,Estrelas de Aço|M:Ponto Marcado,Sentença da Lança,Caça Real'],
  bardo: [
    'R:Nota Longa,Grito Agudo,Corda Partida|S:Nota que Salta,Eco da Sala,Canto em Roda|E:Nota Dupla,Refrão,Bis',
    'U:Tambor Forte,Marcha dos Heróis,Hino|Q:Coro,Vozes Unidas,Canto da Estrada|V:Ritmo Firme,Batida Viva,Compasso',
    'A:Som Largo,Praça Cheia,Barulho|F:Som Pesado,Ouvido Surdo,Queda do Tom|K:Refrão Curto,Nota Presa,De Novo',
    'V:Voz Doce,Acalanto,Muro de Som|W:Coro Firme,Roda de Amigos,Canção da Casa|Q:Última Nota,Brilho da Voz,Despertar',
    'S:Acorde em Cadeia,Cordas Irmãs,Harmônico|Z:Chão que Vibra,Palco Ressonante,Zumbido|P:Acorde Cheio,Nota Grave,Solo Pesado',
    'U:Compasso Rápido,Virtuose,Ritmo Quente|Q:Pé Leve,Sapateado,Dança da Estrada|V:Giro no Palco,Entrada Triunfal,Saída de Cena',
    'A:Sala Inteira,Vila Adormecida,Eco do Sono|F:Sono Pesado,Mil Noites,Pesadelo|K:Sonho Leve,Ovelha Negra,Fim do Sonho',
    'Q:Passo Largo,Estrada Aberta,Turnê Longa|V:Roda de Dança,Ninguém Fica,Último Passo|U:Abertura,Palmas,Aplausos',
    'H:Mais uma Nota,Improviso,Solo sem Fim|X:Nota Insistente,Corda Viva,Palco em Êxtase|P:Nota Alta,Nota Perfeita^1,Voz de Ouro',
    'H:Mais um Ato,Grande Final,Pedido de Bis|A:Teatro Cheio,Estádio,Onda de Som|Z:Palco Vivo,Chão de Luz,Vórtice Musical'],
  artifice: [
    'P:Martelo Pesado,Bate-Estaca,Peça Certa|F:Prego no Chão,Travar a Máquina,Marretada|E:Pistão Duplo,Martelo Automático,Repetição',
    'R:Jato Longo,Alta Pressão,Rasgar o Metal|X:Vapor Fervendo,Queimadura,Óleo Quente|A:Boca Larga,Névoa Quente,Válvula Aberta',
    'A:Mina Grande,Cratera de Aço,Segunda Carga|X:Óleo na Mina,Napalma,Fogo Grudento|C:Mais Minas,Campo Minado,Chuva de Pólvora',
    'R:Serra Longa,Linha de Corte,Rasto de Aço|X:Dente Farpado,Lâmina Quente,Óleo em Chamas|E:Serra Dupla,Partida Dupla,Motor sem Fim',
    'H:Mais Dentes,Engrenagem Mestra,Giro Total|A:Roda Grande,Máquina de Corte,Serra Viva|K:Bem Oleada,Sem Atrito,Movimento Perpétuo',
    'V:Placa Dupla,Bunker,Aço Frio|W:Placa Quente,Caldeira Viva,Choque Térmico|T:Trava Segura,Contrapeso,Base Firme',
    'U:Mais Pressão,Limite Vermelho,Motor de Guerra|W:Faíscas,Bobina Viva,Curto-Circuito|N:Descarga,Explodir a Caldeira,Reinício',
    'V:Solda Boa,Peça de Reposição,Oficina|N:Rebites Soltos,Couraça Explosiva,Kit do Mestre|Q:Placas Leves,Equipe de Campo,Mãos à Obra',
    'H:Mais Foguetes,Salva Total,Arsenal|C:Foguetes Soltos,Céu de Fogo,Fragmentos|S:Foguete Guiado,Perseguidor,Alvo Travado',
    'A:Martelo Maior,Terra Prensada,Segundo Impacto|F:Peso Bruto,Esmagar,Bigorna|P:Pressão Máxima,Touro de Aço^6,Obra-Prima'],
  xama: [
    'S:Raio que Salta,Teia de Raios,Raio Antigo|P:Voz do Trovão,Raio do Avô,Olho do Céu|X:Raio Vivo,Pele Carregada,Tempestade Baixa',
    'H:Fogo que Dura,Fogueira Eterna,Chama Alta|Z:Chão Quente,Círculo de Fogo,Boca do Vulcão|A:Fogueira Grande,Fogo na Mata,Vento Quente',
    'F:Água Pesada,Nascente Funda,Enxurrada|Z:Lama Fria,Cheia,Água da Aldeia|A:Onda Larga,Maré Alta,Espelho d\'Água',
    'V:Casca Grossa,Rocha Viva,Osso Antigo|W:Pedra Solta,Chuva de Pedras,Montanha Zangada|U:Sangue da Terra,Punho de Barro,Força do Chão',
    'R:Corrida Longa,Lobo do Avô^5,Mata Aberta|D:Mordida,Presa Faminta,Fera Faminta|E:Dois Espíritos,Alcateia,Uivo Duplo',
    'F:Raiz Funda,Terra Fechada,Punho da Terra|Z:Lama,Areia Movediça,Barro Vivo|M:Marca da Terra,Olho do Totem,Juízo do Totem',
    'U:Vento Forte,Asas do Vento,Furacão Amigo|Q:Vento nos Pés,Pluma,Corrida do Vento|T:Brisa,Vento da Aldeia,Sopro dos Avós',
    'H:Mais um Lobo,Grande Matilha,Lua Longa|P:Presa Antiga,Lobos de Pedra,Lobos do Avô|E:Uivo de Entrada,Emboscada Fria,Rastro',
    'S:Mais Saltos,Céu Aberto,Raio sem Fim|K:Trovão Rápido,Nuvem Cheia,Ritmo da Chuva|P:Raio Mestre,Raio Final,Trovão Único',
    'H:Mais uma Volta,Dança sem Fim,Roda Antiga|A:Roda Grande,Aldeia Inteira,Tambores|D:Dança da Vida,Beber a Lua,Banquete dos Avós'],
  clerigo: [
    'P:Luz Pura,Luz Certeira,Verdade|E:Luz Dupla,Reflexo,Vitral|D:Luz que Volta,Cálice,Comunhão',
    'J:Mãos Quentes,Graça,Fonte Sagrada|G:Luz Partilhada,Procissão,Casa Aberta|O:Mão que Guarda,Manto,Refúgio',
    'Z:Solo Vivo,Santuário,Jardim de Luz|H:Mais um Pulso,Luz sem Fim,Oração Longa|A:Círculo Maior,Catedral,Sinos',
    'V:Fé Firme,Rocha da Fé,Vigília|W:Escudo Vivo,Guarda,Sentinela|N:Luz que Estoura,Aurora Súbita,Vitral Partido',
    'F:Martelo Pesado,Joelhos no Chão,Peso da Lei|M:Marca do Culpado,Sentença,Tribunal|A:Martelo Maior,Praça da Justiça,Segundo Golpe',
    'U:Graça da Luta,Cruzada,Estandarte|G:Pão e Vinho,Grande Família,Abraço|W:Aura Dourada,Coroa de Luz,Luz do Meio-Dia',
    'I:Culpa,Confissão,Peso da Alma|D:Corrente que Cura,Laço,Resgate|K:Elos Leves,Correntes sem Fim,Chave do Templo',
    'T:Milagre,Grande Milagre,Rio de Luz|G:Todos Juntos,Cem Velas,Coro de Luz|N:Luz do Alto,Alvorada Forte,Renovo',
    'R:Raio Longo,Leão da Aurora^7,Horizonte|X:Luz que Queima,Meio-Dia,Sol na Pele|S:Raios da Manhã,Prisma,Sete Raios',
    'H:Mais uma Coluna,Céu em Chamas,Último Juízo|C:Chuva de Luz,Estrelas Santas,Mil Velas|Z:Chão Sagrado,Portão do Céu,Olho do Sol'] };
const TKCR = { 1: ['ave', 'uma fênix', '🐦‍🔥'], 2: ['dragao', 'um dragão', '🐉'], 3: ['aguia', 'uma ave gigante', '🦅'], 4: ['caveira', 'o Senhor da Morte', '💀'], 5: ['lobo', 'um lobo ancestral', '🐺'], 6: ['touro', 'um touro titânico', '🐂'], 7: ['leao', 'um leão sagrado', '🦁'], 8: ['mascara', 'a Máscara Final', '🎭'] };
/** efeito do elemento: fogo e luz queimam, gelo e água congelam, raio e arcano saltam, natureza e sombra envenenam, o resto sangra */
const TKEL = { fire: 'q', holy: 'l', ice: 'gl', water: 'gl', lightning: 'z', arcane: 'z', nature: 'v', shadow: 'v' };
const tkEl = fx => TKEL[fx] || 'sg';
/** elemento da habilidade na árvore (o efeito visual de algumas não combina com o nome delas) */
const TKFX = { guerreiro7: 'lightning', arqueiro1: 'steel', necromante9: 'shadow', arqueiro5: 'ice' };
const tkFx = (cls, i) => TKFX[cls + i] || CLASSES[cls].skills[i].fx;
const vg = v => String(v).replace('.', ',');
/** o que cada efeito faz (texto da janela) */
const TKD = { md: v => { const m = MDL[v]; return `a habilidade muda de estilo: ${m.d.slice(0, -1).replace(/^./, x => x.toLowerCase())}. Você perde ${m.perde}; recarga de ${m.cd}s`; }, d: v => `${v > 0 ? '+' : ''}${v}% de dano`, cd: v => `${v}% de recarga`, r: v => `+${v}% de área`, mp: v => `${v}% de custo de mana`, sl: v => `deixa lento por mais ${vg(v)}s`, st: v => `atordoa por mais ${vg(v)}s`,
  cr: v => `+${v}% de chance de crítico`, ex: v => `+${v}% de dano em alvos com menos de 40% da vida`, du: v => `dura mais ${v}s`, h: v => `+${v} golpe${v > 1 ? 's' : ''} (dano total +${7 * v}%)`,
  q: v => `incendeia: ${vg(1.2 * v)}% do golpe por segundo, por 4s`, l: v => `queima com luz: ${vg(1.2 * v)}% do golpe por segundo, por 4s`, sg: v => `faz sangrar: ${vg(1.2 * v)}% do golpe por segundo, por 4s`, v: v => `envenena: cada dose tira ${vg(.4 * v)}% do golpe por segundo e 2% da defesa (até 5 doses, 6s)`,
  gl: v => `deixa lento, e o 3º golpe congela por ${vg((.8 + .2 * v).toFixed(1))}s`, z: v => `um raio salta para 2 inimigos perto (${5 * v}% do dano)`, al: () => 'quem morre com o efeito passa ele para 2 inimigos perto',
  dr: v => `recupera ${v}% do dano em vida`, fe: v => `+${v} feixe${v > 1 ? 's' : ''}: suga mais ${v} inimigo${v > 1 ? 's' : ''} ao mesmo tempo (cada um com 60% da força)`, eco: v => `se repete logo depois com ${v}% do dano`, on: v => `uma segunda onda, 50% maior, com ${v}% do dano`,
  zo: v => `deixa o chão ativo por 4s: ${v}% do dano por segundo em quem ficar`, px: () => 'puxa os inimigos para o centro', sa: v => `salta em corrente para mais ${v} inimigos (15% do dano)`,
  ch: v => `+${v} impactos menores em volta (10% do dano cada)`, ro: v => `segue em linha reta com ${v}% do dano`, mk: v => `marca os atingidos por ${v}s (recebem 35% a mais de dano)`,
  rc: v => `cada inimigo atingido tira ${vg(v)}s da recarga (até 1,5s)`, rz: v => `ao usar, tira ${v}s da recarga das outras habilidades`, fd: v => `+${v}% de dano por 5s depois de usar`, sh: v => `recebe ${v}% menos dano por 4s depois de usar`,
  fo: v => ['', 'vira 3 bolas (36% do dano cada) que buscam inimigos diferentes', 'vira uma bola enorme e lenta que explode em área de 3 m (95% do dano)', 'vira um jato em linha reta que atravessa todos (40% do dano depois do primeiro)'][v], fl: v => `+${v} bola${v > 1 ? 's' : ''} no leque (dano total +${8 * v}%)`, fr: v => `+${v}% na área da explosão`,
  bs: v => `+${v}% de redução de dano`, bd: v => `+${v}% de dano durante o efeito`, bc: v => `+${v}% de crítico durante o efeito`, bv: v => `+${v}% de esquiva durante o efeito`, ha: v => `+${v}% de velocidade durante o efeito`, mr: v => `recupera ${vg(v)}% da mana por segundo durante o efeito`,
  asK: v => `poder final ${Math.round((v - 1) * 100)}% mais forte`, no: v => `explode em volta de você (${v}% da 1ª habilidade)`, au: v => `fere quem estiver perto a cada segundo (${v}% da 1ª habilidade)`, hl: v => `+${v}% da vida máxima curada`, hs: v => `+${v}% na cura contínua`, gp: v => `cura o grupo por perto em ${v}% da sua vida máxima`,
  lr: v => `a lança fica girando no lugar do alvo por 3s e fere todos em volta: ${v}% do dano a cada meio segundo`, cm: v => `+${v}% de dano dos invocados`, cn: v => `+${v} invocado (dano total +8%)`, hc: v => `+${v}% de vida dos invocados`, de: v => `+${v}% de redução da defesa do alvo`, dd: v => `a maldição dura mais ${v}s`, bi: v => `50% de chance de nascer ${TKCR[v][1]} do golpe, com mais 25% do dano em volta`,
  /* v4.98.0 */
  pv: v => `+${v}% de dano em quem está com mais de 80% da vida`, lg: v => `+${v}% de dano em alvos a mais de 6 m`, pt: v => `+${v}% de dano em alvos colados em você (até 3 m)`, cf: v => `+${v}% de dano em chefes`,
  af: v => `+${v}% de dano em quem já está queimando, sangrando, envenenado, lento ou atordoado`, so: v => `+${v}% de dano se o alvo estiver sozinho (ninguém a 4 m dele)`, pd: v => `+${v}% de dano enquanto você está com menos de metade da vida`,
  ds: v => `cada golpe tem ${v}% de chance de causar o dobro`, cg: v => `a cada 3 usos, um sai com +${v}% de dano`, nr: v => `${v}% de chance de não entrar em recarga`, pr: v => `a próxima habilidade causa +${v}% de dano (5s)`,
  vc: v => `+${v}% de velocidade por 3s depois de usar`, cu: v => `cura ${v}% da sua vida ao usar`, mn: v => `devolve ${v}% da mana ao usar`, em: v => `empurra os inimigos ${vg(v)} m para trás`, ad: v => `rasga a armadura: -${v}% de defesa por 5s`,
  bm: v => `deixa uma carga que explode 2,5s depois com ${v}% do dano`, mt: v => `quem morre com o golpe explode, com ${v}% do dano em volta`, km: v => `cada inimigo morto tira ${v}s da recarga (até 3s)`,
  cz: v => `4 impactos em cruz em volta (${v}% do dano cada)`, vt: v => `o golpe volta até você com ${v}% do dano`, gi: v => `lâminas giram em volta de você por 3s: ${v}% do dano por segundo`, rt: v => `prende no chão por ${vg(v)}s`,
  as: v => TKA[v][1], ab: v => TKA[v][1],
  rv: v => `recupera ${vg(v)}% da vida por segundo durante o efeito`, nf: v => `quando o efeito acaba, explode em volta (${v}% da 1ª habilidade)` };
/** nome e ícone dos passos do meio, pelo efeito principal */
const TKP = { md: ['Outro Estilo', '🔀'], d: ['Mais Força', '💪'], cr: ['Olho Clínico', '🎯'], ex: ['Sem Piedade', '🗡️'], r: ['Alcance Maior', '⭕'], zo: ['Marca no Chão', '🕳️'], st: ['Impacto', '💫'], px: ['Atração', '🧲'], ch: ['Mais Impactos', '🌠'], sa: ['Mais um Salto', '🔗'], dr: ['Dreno', '🩸'], fe: ['Mais um Feixe', '🩸'], cd: ['Ritmo', '⏱️'], rc: ['Embalo', '🔁'],
  mk: ['Marca Longa', '📍'], sl: ['Peso', '🐌'], h: ['Mais um Golpe', '⚔️'], eco: ['Eco', '📢'], ro: ['Avanço', '➡️'], on: ['Segunda Onda', '🌊'], fl: ['Mais uma Bola', '🎆'], fr: ['Explosão Maior', '💥'], sh: ['Guarda', '🛡️'], fd: ['Embalo de Guerra', '😠'], bc: ['Golpe Certo', '🎯'], bd: ['Fúria', '🔥'], bs: ['Guarda Firme', '🛡️'], bv: ['Esquiva', '💨'], du: ['Mais Tempo', '⏳'],
  mr: ['Fôlego', '💧'], rz: ['Prontidão', '⚡'], no: ['Estouro', '💥'], au: ['Aura', '🌀'], hl: ['Cura Maior', '💚'], hs: ['Cura Constante', '🌿'], gp: ['Cura do Grupo', '🤝'], ha: ['Pés Leves', '👟'], cm: ['Invocado Forte', '💪'], cn: ['Mais um', '➕'], hc: ['Invocado Resistente', '❤️'], de: ['Fraqueza', '📉'], dd: ['Maldição Longa', '⏳'], pv: ['Primeiro Sangue', '🩹'], lg: ['Longo Alcance', '🏹'], pt: ['Corpo a Corpo', '🥊'], cf: ['Mata-Chefes', '👹'], af: ['Oportunista', '😈'], so: ['Duelo', '🤺'], pd: ['Desespero', '💔'], ds: ['Golpe de Sorte', '🎲'], cg: ['Golpe Carregado', '🔋'], nr: ['Sem Descanso', '♻️'], pr: ['Preparação', '⏫'],
  vc: ['Arranque', '💨'], cu: ['Fôlego de Vida', '💗'], mn: ['Mana de Volta', '🔷'], em: ['Empurrão', '🫸'], ad: ['Rasga-Armadura', '🪓'], bm: ['Carga', '💣'], mt: ['Morte Explosiva', '☠️'], km: ['Ceifador', '⚰️'], cz: ['Cruz', '✴️'], vt: ['Vai e Volta', '🔄'], gi: ['Lâminas Giratórias', '🌪️'], lr: ['Lança Giratória', '🌀'], rt: ['Raízes', '🌱'], rv: ['Regeneração', '💞'], nf: ['Último Estouro', '🎇'],
  mp: ['Economia', '💧'], fo: ['Forma', '🔥'], bi: ['Criatura', '🐉'], al: ['Contágio', '🦠'],
  q: ['Brasas', '🔥'], l: ['Luz Ardente', '✨'], sg: ['Sangramento', '🩸'], v: ['Veneno', '☠️'], gl: ['Geada', '❄️'], z: ['Faísca', '⚡'] };
/* v5.0.0: ASSINATURAS dos poderes finais: cada uma acontece de um jeito diferente (servidor: tksig.ts; visual: ARV.sig). % = do dano da habilidade; nos buffs e curas, da 1ª habilidade da classe.
   número: [ícone, texto] */
const TKA = {
  1: ['🪐', 'três esferas giram em volta de você por até 15s; cada uma se atira em um inimigo perto, acerta uma vez (5%) e some'],
  2: ['🌪️', 'solta um redemoinho que anda sozinho atrás dos inimigos por 4s (2% a cada meio segundo)'],
  3: ['🕳️', 'abre um vórtice que suga todos para o centro e implode 1,2s depois (15%)'],
  4: ['🪃', 'arremessa um bumerangue que faz a curva e volta para a sua mão, batendo na ida e na volta (7% cada)'],
  5: ['🧱', 'ergue um muro no lugar do golpe por 4s: fere (4% por segundo) e deixa lento quem encosta'],
  6: ['🔏', 'grava um selo em cada inimigo atingido; 2s depois todos os selos estouram juntos (14%)'],
  7: ['🪭', 'cinco estilhaços saem em leque da sua mão e atravessam tudo (5% cada)'],
  8: ['🌀', 'uma espiral de três braços se abre a partir do golpe (até 3 acertos de 5%)'],
  9: ['👣', 'por 5s o chão por onde você passa fica ativo e fere quem pisa nele (3% por segundo)'],
  10: ['⚔️', 'dois cortes surgem dos lados do alvo, um depois do outro (7,5% cada)'],
  11: ['🗼', 'quatro lanças caem do céu, uma de cada vez, nos inimigos em volta (4% cada)'],
  12: ['🪤', 'deixa três armadilhas no chão por 8s, que estouram quando um inimigo chega perto (5% cada)'],
  13: ['⛓️', 'prende até 4 inimigos por elos, que queimam todos ao mesmo tempo por 3s (5% por segundo)'],
  14: ['👻', 'arranca uma alma de cada inimigo atingido (10%); cada alma volta para você e cura 1,2% da vida'],
  15: ['🦷', 'uma bocarra se fecha sobre o alvo (13%) e devora na hora quem ficar com menos de 10% da vida (menos chefes)'],
  16: ['🌋', 'uma coluna rompe o chão embaixo do alvo e pulsa 3 vezes (5% cada)'],
  17: ['🌿', 'o golpe se ramifica como galhos: três caminhos que se dividem em seis (13%)'],
  18: ['📡', 'três ondas saem de dentro do golpe, cada uma maior que a outra (5% cada)'],
  19: ['🗿', 'planta um totem que dispara cinco vezes no inimigo mais perto (3% cada)'],
  20: ['☄️', 'uma massa enorme cai sobre o lugar do golpe 1,4s depois e atordoa (15%)'],
  21: ['⛲', 'o chão explode em jatos embaixo de até 5 inimigos e joga cada um para o alto (até 14%)'],
  22: ['🌙', 'uma foice gigante dá a volta em torno do golpe e corta todos em volta (13%)'],
  23: ['🔮', 'fecha uma cúpula por 4s: quem está nela fica lento e perde 3% por segundo; dentro dela você recebe 12% menos dano'],
  24: ['🧚', 'quatro espíritos saem de você, cada um atrás de um inimigo diferente (4% cada)'],
  25: ['❌', 'dois cortes gigantes se cruzam em X no lugar do golpe (7,5% cada)'],
  26: ['🌊', 'uma onda nasce atrás de você e varre tudo à frente, empurrando os inimigos (13%)'],
  27: ['🌧️', 'uma nuvem gruda no alvo e chove sobre ele por 4s (1,8% a cada meio segundo)'],
  28: ['🔆', 'dois feixes giram a partir do golpe como um farol, dando a volta completa (até 4 acertos de 4,5%)'],
  40: ['🌩️', 'durante o efeito, a cada 2,5s o céu castiga os 2 inimigos mais perto (8%)'],
  41: ['🛰️', 'durante o efeito, três esferas te seguem e atiram no inimigo mais perto a cada 1,5s (7%)'],
  42: ['💥', 'durante o efeito, seus golpes críticos explodem em volta do alvo (5%)'],
  43: ['🐾', 'durante o efeito, o chão por onde você anda fica ativo e fere quem está perto (5% por segundo)'],
  44: ['⏳', 'durante o efeito, a cada 3s todas as suas recargas perdem 0,3s'],
  45: ['📈', 'durante o efeito, seu dano cresce 1% a cada 2s, até 8%'],
  46: ['⚰️', 'durante o efeito, cada inimigo morto solta uma alma: cura 2% da vida e dá +4% de dano por 6s'],
  47: ['💓', 'durante o efeito, a cada 4s uma onda sai de você, fere e deixa lento quem está perto (14%)'] };
/*TKF*/const TKF = {
  guerreiro: ['25 cg:30 eco:14 4 9 14', '22 2 28 1 27 al:1,ef:1,af:6', 'em:3,bm:10 pv:20,ad:4 13 26 5 sh:8,d:4', '41 bc:7 bv:7,cu:2 47 nf:40 no:35,st:0.4', 'cz:4 8 15 21 19 vt:16', '46 sh:9,bv:4 bd:5 42 fd:9 rz:1.5', '45 du:5,bd:1 44 bs:6 43 40', 'zo:4 gi:5 17 sa:3 6 12', 'd:5 7 ef:2,d:4 rt:0.8,af:8 10 18', '11 24 16 3 20 23'],
  arqueiro: ['ds:13 cg:30 7 4 eco:14 1', '11 ch:4 23 cf:16 mk:3,cr:5 pv:20,ad:4', 'bv:7,cu:2 ha:12,vc:12 no:35,st:0.4 mr:0.9,mn:4 bc:7 22', '45 46 24 43 47 nf:40', '8 sa:3 25 ef:2,d:4 km:2,ex:12 rc:0.4,cd:-6', 'em:3,bm:10 3 2 sh:8,d:4 27 mt:25,d:4', '13 17 on:16 18 lg:15 15', 'so:14,d:4 14 16 al:1,ef:1,af:6 26 ro:16', 'gi:5 h:1,ds:6 21 cz:4 5 zo:4', 'd:5 20 10 28 pr:12,mn:4 6', 'gp:9 fd:9 19 12 cd:-10 px:2,no:25', '42 41 bs:6 44 40 bd:5'],
  mago: ['27 so:14,d:4 16 28 7 25', '8 10 eco:14 1 5 sh:8,d:4', '44 bs:6 22 43 px:2,no:25 47', 'gi:5 20 cz:4 ch:4 d:5 vt:16', '13 sa:3 23 ef:2,d:4 14 dr:4,pd:14', 'hs:50 hl:8 fd:9 sh:9,cu:2 nf:40 no:35,st:0.4', 'd:5 2 24 bm:16 rt:0.8,af:8 21', '6 11 ds:13 cg:30 nr:14 pr:12,mn:4', 'mk:3,cr:5 h:1,ds:6 12 15 d:5 17', '3 em:3,bm:10 26 km:2,ex:12 19 18', 'bd:5 45 40 41 4 46'],
  assassino: ['so:14,d:4 cg:30 al:1,ef:1,af:6 27 25 eco:14', 'km:2,ex:12 9 pr:12,mn:4 19 10 gi:5', '11 28 26 mt:25,d:4 rt:0.8,af:8 mk:3,cr:5', 'cz:4 zo:4 4 cr:7,ex:14 dr:4,pd:14 7', '6 pv:20,ad:4 em:3,bm:10 rc:0.4,cd:-6 sh:8,d:4 sa:3', '42 45 bs:6 47 cd:-10 44', '17 28 10 5 18 22', '23 20 ds:13 bm:16 ch:4 2', '8 3 22 h:1,ds:6 on:16 15', 'd:5 ro:16 vt:16 1 14 21', '13 6 lg:15 cf:16 12 24', 'dd:2,de:3 de:5 16 ef:2,d:4 24 nr:14'],
  cavaleiro: ['km:2,ex:12 25 em:3,bm:10 bm:16 cg:30 sh:8,d:4', '9 15 20 5 vt:16 mk:3,cr:5', '44 19 40 41 px:2,no:25 47', 'bd:5 46 ha:12,vc:12 45 no:35,st:0.4 nf:40', 'on:16 zo:4 21 3 ch:4 24', 'sh:9,cu:2 hl:8 11 fd:9 cd:-10 1', '23 7 pr:12,mn:4 4 mt:25,d:4 6', '28 pv:20,ad:4 al:1,ef:1,af:6 lg:15 14 dr:4,pd:14', '22 12 au:5 43 bs:6 42', '8 10 cz:4 27 d:5 ds:13', 'gi:5 rt:0.8,af:8 18 eco:14 rc:0.4,cd:-6 13', 'bs:6 bv:7,cu:2 rz:1.5 mr:0.9,mn:4 16 bc:7', '26 ro:16 ef:2,d:4 17 cf:16 2'],
  tanque: ['15 16 pv:20,ad:4 km:2,ex:12 12 nr:14', '8 18 ch:4 21 9 24', '19 bv:7,cu:2 1 40 nf:40 no:35,st:0.4', 'rt:0.8,af:8 13 6 ef:2,d:4 25 10', '28 cg:30 2 gi:5 5 cz:4', 'rv:0.8,mr:0.4 44 22 47 41 43', 'so:14,d:4 ds:13 3 23 sh:8,d:4 14', 'on:16 zo:4 eco:14 4 d:5 17', '26 7 11 em:3,bm:10 27 20'],
  pierrot: ['so:14,d:4 25 ef:2,d:4 9 1 13', 'ds:13 28 4 sa:3 10 46', 'bv:7,cu:2 ha:12,vc:12 px:2,no:25 22 cd:-10 bc:7', '42 18 41 nf:40 44 sh:9,cu:2', '17 3 al:1,ef:1,af:6 mt:25,d:4 19 nr:14', '40 45 hc:30,cm:4 cm:11 no:35,st:0.4 47', 'zo:4 2 24 eco:14 15 14', 'bm:16 cg:30 12 21 27 16', 'h:1,ds:6 20 23 on:16 d:5 26', '11 7 ch:4 cz:4 6 8'],
  necromante: ['11 cg:30 ro:16 em:3,bm:10 vt:16 25', '24 41 hc:30,cm:4 42 px:2,no:25 fd:9', 'on:16 2 so:14,d:4 16 28 ds:13', 'fe:2 fe:1,dr:5 fe:2,dr:3 dr:10,d:4 fe:2,h:1 h:2,d:6', 'de:5 6 mt:25,d:4 ef:2,d:4 km:2,ex:12 pr:12,mn:4', 'bv:7,cu:2 44 au:5 47 22 18', 'rt:0.8,af:8 3 21 zo:4 23 nr:14', 'cn:1,cm:4 45 46 cm:11 rz:1.5 nf:40', '27 9 20 26 ch:4 7', '4 1 10 8 14 al:1,ef:1,af:6', 'du:5,bd:1 bd:5 40 43 no:35,st:0.4 ha:12,vc:12', 'gi:5 h:1,ds:6 19 5 d:5 17'],
  druida: ['so:14,d:4 ds:13 16 ro:16 6 mt:25,d:4', 'bd:5 du:5,bd:1 bv:7,cu:2 44 43 41', 'bc:7 42 bs:6 sh:9,cu:2 au:5 40', '25 cg:30 14 15 al:1,ef:1,af:6 ef:2,d:4', '19 10 23 3 eco:14 bm:16', 'rt:0.8,af:8 em:3,bm:10 11 13 5 zo:4', '26 2 vt:16 4 22 8', 'cn:1,cm:4 24 hc:30,cm:4 cm:11 nf:40 45', '46 47 1 mr:0.9,mn:4 18 px:2,no:25', '12 bs:6 nf:40 fd:9 no:35,st:0.4 rz:1.5', '27 28 ch:4 sa:3 17 km:2,ex:12', '7 h:1,ds:6 21 9 d:5 20'],
  monge: ['ds:13 cg:30 10 on:16 21 20', 'km:2,ex:12 ch:4 28 27 12 9', '8 2 13 4 26 22', '45 46 40 41 19 18', '17 sa:3 7 em:3,bm:10 14 vt:16', 'ha:12,vc:12 42 sh:9,cu:2 nf:40 px:2,no:25 no:35,st:0.4', 'bs:6 bv:7,cu:2 43 47 23 44', '3 zo:4 5 16 so:14,d:4 15', 'd:5 25 al:1,ef:1,af:6 ef:2,d:4 eco:14 1', '24 h:1,ds:6 cz:4 11 6 mk:3,cr:5'],
  lanceiro: ['4 26 3 km:2,ex:12 ef:2,d:4 mt:25,d:4', '2 22 10 vt:16 21 23', 'on:16 8 15 20 1 nr:14', 'bv:7,cu:2 44 41 43 45 47', 'lr:12 lr:6,px:1 cg:30 ds:13 sa:3 rc:0.4,cd:-6', '19 42 40 fd:9 18 no:35,st:0.4', '5 rt:0.8,af:8 zo:4 16 eco:14 on:16', 'sh:9,cu:2 bs:6 bc:7 46 12 fd:9', 'd:5 cf:16 rc:0.5,cd:-5 nr:14 15 20', '28 7 11 ch:4 6 mk:3,cr:5'],
  bardo: ['ro:16 26 10 2 1 vt:16', 'du:5,bd:1 bc:7 ha:12,vc:12 41 47 43', '25 on:16 27 al:1,ef:1,af:6 21 20', '23 4 19 fd:9 no:35,st:0.4 22', 'sa:3 17 5 zo:4 ds:13 28', 'bv:7,cu:2 44 42 bd:5 rz:1.5 px:2,no:25', 'em:3,bm:10 13 3 18 6 12', 'ha:12,vc:12 44 bs:5 fd:9 rz:1.5 mr:0.9,mn:4', 'h:1,ds:6 8 mt:25,d:4 7 d:5 15', '11 24 gi:5 cz:4 16 9'],
  artifice: ['ds:13 cg:30 em:3,bm:10 rt:0.8,af:8 17 4', 'vt:16 26 27 mt:25,d:4 on:16 2', 'zo:4 3 14 6 21 ch:4', 'ro:16 9 ef:2,d:4 al:1,ef:1,af:6 eco:14 nr:14', 'h:1,ds:6 8 25 22 12 1', 'bv:7,cu:2 44 41 au:5 18 23', 'bc:7 bd:5 43 40 px:2,no:25 19', 'bs:6 sh:9,cu:2 nf:40 no:35,st:0.4 ha:12,vc:12 24', '7 28 11 cz:4 13 bm:16', '16 10 20 5 d:5 15'],
  xama: ['13 sa:3 cg:30 3 ef:2,d:4 27', '11 7 zo:4 16 cz:4 on:16', 'rt:0.8,af:8 23 9 em:3,bm:10 18 eco:14', 'sh:9,cu:2 bs:6 40 41 bc:7 46', 'd:5 5 15 dr:4,pd:14 vt:16 10', '20 21 19 2 mk:3,cr:5 6', 'bd:5 22 43 44 sh:9,cu:2 4', 'h:1,ds:6 24 pv:20,ad:4 km:2,ex:12 bm:16 mt:25,d:4', '1 17 12 nr:14 so:14,d:4 ds:13', '8 28 25 gi:5 26 14'],
  clerigo: ['28 cg:30 eco:14 10 dr:4,pd:14 26', 'hs:50 23 rz:1.5 19 sh:9,cu:2 hl:8', 'zo:4 2 8 7 on:16 gi:5', 'bs:6 47 41 au:5 22 nf:40', '16 rt:0.8,af:8 pv:20,ad:4 11 25 cz:4', '45 42 4 44 43 40', 'de:5 14 13 15 pr:12,mn:4 12', '24 px:2,no:25 gp:9 fd:9 no:35,st:0.4 18', 'd:5 vt:16 27 al:1,ef:1,af:6 1 17', 'h:1,ds:6 6 20 21 5 3'] };/*FTKF*/
const TKC = {};
/** o bônus serve para este tipo de habilidade? */
function tkVale(k, sk, cls) {
  const dano = !!(sk.mult || sk.jmult) && sk.type !== 'cloak', dur = !!sk.dur && ['buff', 'pbuff', 'transform', 'dashBack', 'heal', 'taunt'].includes(sk.type), perto = ['aoeSelf', 'aoeMulti', 'stab3', 'xslash', 'roll', 'dash'].includes(sk.type) || (sk.range || 9) <= 5, clo = sk.type === 'clone' || !!sk.cloneMult;
  if (sk.ctl) return ['md', 'r', 'st', 'cd', 'mp', 'sh', 'vc', 'mn', 'pr', 'rz', 'fd', 'nr'].includes(k);   // v6.3.1: canções de controle do Bardo
  if (sk.type === 'dreno') return ['fe', 'h', 'd', 'cr', 'ex', 'pv', 'so', 'cf', 'ds', 'pd', 'af', 'cd', 'mp', 'mn', 'dr', 'km', 'pr', 'sh', 'vc'].includes(k); if (k === 'fe') return false;   // v5.9.3: o Dreno só suga (nada de explosões e armadilhas)
  if (sk.type === 'cloak' && ['d', 'cr', 'ex', 'pv', 'af', 'so', 'ds', 'cf', 'pt'].includes(k)) return true;
  switch (k) {
    case 'md': return true; case 'gp': return cls === 'arqueiro' || cls === 'clerigo';   // v5.9.5: curar o grupo é só do Arqueiro e do Clérigo
    case 'cd': case 'mp': case 'sh': case 'vc': case 'mn': case 'cu': case 'nr': case 'pr': case 'rz': case 'fd': case 'no': case 'as': case 'ab': return true;
    case 'nf': return dur || clo || sk.type === 'cloak' || !!sk.hotDur; case 'bs': case 'bv': case 'bc': case 'bd': case 'ha': case 'rv': case 'mr': case 'au': return dur || sk.type === 'cloak' && k !== 'mr' || sk.type === 'foilStep' && k !== 'mr';
    case 'du': return dur || clo || !!sk.hotDur; case 'hl': return sk.type === 'heal'; case 'hs': return !!sk.hot; case 'cm': case 'cn': case 'hc': return clo;
    case 'r': return dano && !!(sk.radius || sk.starR || sk.type === 'wave'); case 'h': return !!sk.hits; case 'lg': return dano && !perto; case 'pt': return dano && perto; case 'px': case 'st': return true;
    case 'de': case 'dd': return sk.type === 'debuff'; default: return dano;
  }
}
/* ====== v6.2.0: HABILIDADES DIFÍCEIS DE RAMIFICAR (pedido do dono) ======
   Bônus, curas, invocações, maldições, disfarces e o Dreno: no máximo 2 caminhos, cada um com UM poder final, sem repetir dentro da classe.
   Caminho a = reforça a habilidade (o ramo e o final escolhidos do desenho antigo). Caminho b = MUDA O ESTILO da magia: vira um ataque e perde o efeito original.
   [ramo+final mantido, [nome, ícone, modo, elemento, cor, 'o que ela passa a fazer', {extras}] ou nada]
   modo: b = esfera que estoura no alvo • o = onda em linha • n = explosão em volta de você • c = 4 rajadas na área do alvo */
const TKH = {
  guerreiro: { 3: ['a2', ['Brado da Tropa', '📯', 'B', 0, '#e0b070', 'o grito passa a valer para o grupo por perto: +18% de dano e 10% menos dano recebido', { buffs: { pdmg: .18, pshd: .1 }, dur: 20 }]], 5: ['b2', ['Sangue Frio', '🩸', 'B', 0, '#ff8a7a', 'a raiva vira calma: 22% menos dano recebido e +14% de crítico', { buffs: { shield: .22, crit: .14 }, dur: 0 }]], 6: ['a1'] },
  arqueiro: { 2: ['a1', ['Salva de Flechas', '🏹', 'c', 'wind', '#9fe7b0', 'você fica firme no lugar e 4 salvas de flechas de vento caem no alvo']], 3: ['a1', ['Olhos do Grupo', '👁️', 'B', 0, '#9fe7b0', 'a mira passa para o grupo por perto: +12% de crítico e +8% de dano', { buffs: { pcrit: .12, pdmg: .08 }, dur: 20 }]], 10: ['a1', ['Pele de Folhas', '🍃', 'B', 0, '#6fdc7f', 'em vez de curar, a bênção protege o grupo por perto: 15% menos dano recebido e +10% de esquiva', { buffs: { pshd: .15, pev: .1 }, dur: 20 }]], 11: ['a1', ['Instinto do Falcão', '🦅', 'B', 0, '#dff0e8', 'o falcão fica só com você: +30% de dano, +14% de crítico e +15% de velocidade de ataque', { buffs: { dmg: .3, crit: .14, aspd: .15 }, dur: 20 }]] },
  mago: { 2: ['a1', ['Escudo Partilhado', '💠', 'B', 0, '#c79bff', 'o escudo se abre para o grupo por perto: 15% menos dano recebido e +6% de dano', { buffs: { pshd: .15, pdmg: .06 }, dur: 18 }]], 5: ['a2'], 10: ['a1', ['Mente Acesa', '🔮', 'B', 0, '#b07aff', 'todo o poder fica com você: +35% de dano e +10% de crítico', { buffs: { dmg: .35, crit: .1 }, dur: 20 }]] },
  assassino: { 5: ['a1', ['Névoa da Irmandade', '🌫️', 'B', 0, '#9a90c0', 'o véu cobre o grupo por perto: +15% de esquiva e +8% de crítico', { buffs: { pev: .15, pcrit: .08 }, dur: 15 }]], 6: ['a1', ['Bomba de Fumaça', '💣', 'b', 'shadow', '#9a90c0', 'você arremessa a fumaça: ela estoura no alvo', { slow: 3000 }]], 10: ['a1', ['Fenda Sombria', '🌑', 'o', 'shadow', '#7a6aff', 'uma fenda de sombra corre em linha reta']], 11: ['a2', ['Explosão de Sangue', '🩸', 'n', 'blood', '#ff4a6a', 'o sangue em volta de você explode e fere todos por perto']] },
  cavaleiro: { 2: ['a1', ['Postura da Guarda', '⚔️', 'B', 0, '#ffe08a', 'a postura protege o grupo por perto: 16% menos dano recebido', { buffs: { pshd: .16 }, dur: 20 }]], 3: ['a1', ['Juramento do Bastião', '🏰', 'B', 0, '#ffd27a', 'a defesa fica inteira: +22% de dano e 15% menos dano recebido', { buffs: { dmg: .22, shield: .15 }, dur: 15 }]], 5: ['a2'], 8: ['c1', ['Estandarte do Guardião', '🚩', 'B', 0, '#ffe9a0', 'no lugar do escudo, um estandarte anima o grupo por perto: 12% menos dano recebido e +10% de dano', { buffs: { pshd: .12, pdmg: .1 }, dur: 20 }]], 11: ['b2'] },
  tanque: { 2: ['a2'], 5: ['a1', ['Muralha Viva', '🧱', 'B', 0, '#c8c0b0', 'a muralha inteira vai para o grupo por perto: 28% menos dano recebido e +6% de esquiva', { buffs: { pshd: .28, pev: .06 }, dur: 18 }]] },
  pierrot: { 2: ['a2', ['Bomba de Confete', '🎉', 'b', 'circus', '#ff7ad9', 'em vez do passo, uma bomba de confete estoura no alvo']], 3: ['a1', ['Plateia Animada', '🎉', 'B', 0, '#ffd27a', 'a sorte passa para o grupo por perto: +10% de crítico e +10% de dano', { buffs: { pcrit: .1, pdmg: .1 }, dur: 20 }]], 5: ['b1'] },
  necromante: { 1: ['b1', ['Lança de Ossos', '🦴', 'o', 'earth', '#e0d4b0', 'os ossos viram uma lança que atravessa tudo em linha reta']], 3: ['a1', ['Bola de Sangue', '🩸', 'b', 'blood', '#d03030', 'em vez do feixe, uma bola de sangue estoura no alvo e fere todos em volta']], 4: ['a1', ['Praga', '☣️', 'b', 'nature', '#9adf4a', 'a maldição vira um frasco de praga que estoura no alvo', { slow: 2500 }]], 5: ['a1', ['Ossuário', '🦴', 'B', 0, '#e0d4b0', 'os ossos cobrem o grupo por perto: 16% menos dano recebido', { buffs: { pshd: .16 }, dur: 20 }]], 7: ['a1', ['Mãos da Cova', '🪦', 'c', 'earth', '#b0b890', 'mãos mortas rompem o chão 4 vezes na área do alvo', { slow: 2500 }]], 10: ['a2', ['Pacto Solitário', '🌑', 'B', 0, '#a58cf0', 'o pacto é só seu: +34% de dano e +9% de crítico', { buffs: { dmg: .34, crit: .09 }, dur: 20 }]] },
  druida: { 1: ['a1'], 2: ['b1'], 7: ['a1'], 8: ['b2', ['Fúria do Alfa', '🐺', 'B', 0, '#dfe8d8', 'o uivo fica com você: +28% de dano e +15% de crítico', { buffs: { dmg: .28, crit: .15 }, dur: 20 }]], 9: ['a2', ['Bosque Protetor', '🌳', 'B', 0, '#9ad070', 'a casca cobre o grupo por perto: 15% menos dano recebido e +5% de esquiva', { buffs: { pshd: .15, pev: .05 }, dur: 16 }]] },
  monge: { 3: ['a1', ['Postura da Garça', '🦩', 'B', 0, '#e6e0d0', 'em vez de força, leveza: +24% de esquiva e +32% de velocidade de ataque', { buffs: { evade: .24, aspd: .32 }, dur: 15 }]], 5: ['a1'], 6: ['a1', ['Aura do Templo', '🛕', 'B', 0, '#d8c09a', 'a firmeza passa para o grupo por perto: 18% menos dano recebido', { buffs: { pshd: .18 }, dur: 15 }]] },
  lanceiro: { 3: ['a1', ['Ninho de Escamas', '🐲', 'B', 0, '#8fd0d0', 'as escamas cobrem o grupo por perto: 17% menos dano recebido', { buffs: { pshd: .17 }, dur: 18 }]], 5: ['a2', ['Ira Solitária', '🐉', 'B', 0, '#e8cfa0', 'o rugido fica com você: +32% de dano e +11% de crítico', { buffs: { dmg: .32, crit: .11 }, dur: 20 }]], 7: ['b1', ['Coração da Tropa', '❤️‍🔥', 'B', 0, '#e0a890', 'o coração bate pelo grupo por perto: +14% de dano e +6% de crítico', { buffs: { pdmg: .14, pcrit: .06 }, dur: 20 }]] },
  bardo: { 1: ['a2', ['Solo de Guerra', '🎻', 'B', 0, '#ffc07a', 'a canção vira um solo só seu: +30% de dano e +20% de velocidade de ataque', { buffs: { dmg: .3, aspd: .2 }, dur: 25 }]], 3: ['b2', ['Canto de Ferro', '🎼', 'B', 0, '#8fe0c0', 'a balada protege só você, com muito mais força: 34% menos dano recebido e +14% de esquiva', { buffs: { shield: .34, evade: .14 }, dur: 18 }]], 5: ['a1', ['Dueto', '👥', 'B', 0, '#c8f0d8', 'a inspiração passa para o grupo por perto: +14% de velocidade de ataque e +12% de dano', { buffs: { paspd: .14, pdmg: .12 }, dur: 20 }]], 2: ['a1'], 6: ['b1'], 7: ['a1'] },
  artifice: { 5: ['a2', ['Abrigo de Placas', '🛡️', 'B', 0, '#e0d0c0', 'as placas cobrem o grupo por perto: 17% menos dano recebido', { buffs: { pshd: .17 }, dur: 18 }]], 6: ['a2', ['Linha de Montagem', '⚙️', 'B', 0, '#9fd8ff', 'a caldeira move o grupo por perto: +14% de dano e +10% de velocidade de ataque', { buffs: { pdmg: .14, paspd: .1 }, dur: 18 }]], 7: ['a1', ['Reforço de Rebites', '🔩', 'B', 0, '#c0b0a0', 'as placas ficam todas em você: 35% menos dano recebido e +10% de dano', { buffs: { shield: .35, dmg: .1 }, dur: 18 }]] },
  xama: { 3: ['a2', ['Círculo de Pedras', '🪨', 'B', 0, '#c0a070', 'as pedras cercam o grupo por perto: 16% menos dano recebido', { buffs: { pshd: .16 }, dur: 18 }]], 6: ['a1', ['Vento nas Costas', '🌬️', 'B', 0, '#dff0ea', 'o vento sopra só para você: +24% de velocidade, +22% de dano e +12% de esquiva', { buffs: { haste: .24, dmg: .22, evade: .12 }, dur: 20 }]] },
  clerigo: { 1: ['c2'], 3: ['a1', ['Fé Compartilhada', '✨', 'B', 0, '#fff0b0', 'a fé protege o grupo por perto: 14% menos dano recebido e +6% de dano', { buffs: { pshd: .14, pdmg: .06 }, dur: 18 }]], 5: ['a1', ['Zelo', '📖', 'B', 0, '#ffe08a', 'a bênção fica com você: +30% de dano e +10% de crítico', { buffs: { dmg: .3, crit: .1 }, dur: 20 }]], 6: ['a1', ['Lança das Correntes', '⛓️', 'o', 'holy', '#ffe9a8', 'as correntes viram uma lança de luz em linha reta']], 7: ['b1'] } };
const MDK = { guerreiro: 1.15, mago: .75, assassino: .7, necromante: .85, druida: .78, pierrot: .8, monge: .7, artifice: .78, tanque: .85, clerigo: .8, cavaleiro: .11 };   // força dos ataques novos no mesmo nível dos outros da classe
const MDL = [null], MDIX = {}, MDP = { buff: 'o bônus', pbuff: 'o bônus do grupo', dreno: 'o roubo de vida', clone: 'os invocados', debuff: 'a maldição', cloak: 'a invisibilidade', dashBack: 'o recuo', foilStep: 'o passo', taunt: 'a provocação', heal: 'a cura' };
for (const c in TKH) for (const i in TKH[c]) { const m = TKH[c][i][1], s = CLASSES[c].skills[i]; if (!m) continue;
  if (m[2] === 'B') {   // v6.3.1: um bônus nunca vira ataque: o outro caminho é OUTRO bônus (só seu ou do grupo)
    const g = Object.keys(m[6].buffs).every(k => k[0] === 'p'), cd = Math.max(s.cd, 30);
    MDIX[c + i] = MDL.length; MDL.push({ n: m[0], i: m[1], lv: s.lv, cd, cdMin: cd, mp: s.mp, type: g ? 'pbuff' : 'buff', buffs: m[6].buffs, fixBuff: 1, dur: m[6].dur || s.dur, fixDur: 1, ...(g ? { radius: 17 } : {}), color: m[4], fx: s.fx || 'steel', d: m[5][0].toUpperCase() + m[5].slice(1) + `, por ${m[6].dur || s.dur}s.`, perde: 'o efeito original', cls: c, ix: +i }); continue; }
  const cd = Math.max(12, Math.min(40, s.cd)), T = (1.2 + .24 * cd) / (SK_DMG[c] || 1) * (MDK[c] || 1), k = m[2], f = k === 'b' ? { type: 'nuke', hits: 1, fixHits: 1, mult: T, radius: 4, range: 10, delay: 520 } : k === 'c' ? { type: 'nuke', hits: 4, fixHits: 1, gap: 300, delay: 420, mult: T * .28, radius: 4.4, range: 10 } : k === 'n' ? { type: 'aoeSelf', mult: T * 1.05, radius: 4.8, delay: 320 } : { type: 'wave', mult: T * 1.05, range: 11, w: 2.8, delay: 300 };
  MDIX[c + i] = MDL.length; MDL.push({ n: m[0], i: m[1], lv: s.lv, cd, mp: s.mp, ...f, ...(m[6] || {}), ...(m[6] && m[6].stun ? { fixStun: 1 } : {}), ...(c === 'cavaleiro' ? { defMult: 4 } : {}), color: m[4], fx: m[3], alt: k, sem: 1, d: m[5][0].toUpperCase() + m[5].slice(1) + '.', perde: MDP[s.type] || 'o efeito normal', cls: c, ix: +i }); }
const mdSk = id => MDL[id] || null;
/* poderes do caminho b: [passo, atalho de dano, atalho de utilidade] — variam por habilidade; o final usa uma assinatura que a classe ainda não tem */
const MDA = ['d:6', 'pv:10', 'ex:10', 'cr:5', 'ad:5', 'af:8', 'so:7'], MDX = ['cr:3', 'd:4', 'af:5', 'so:6', 'pv:6', 'ad:3', 'ex:6'], MDY = ['cd:-5', 'vc:12', 'sh:5', 'mn:3', 'pr:5', 'fd:3', 'km:1'], MDF = ['ds:13', 'cg:30', 'so:14,d:4', 'km:2,ex:12', 'pv:20,ad:4', 'ef:2,d:4', 'al:1,ef:1,af:6', 'rt:0.8,af:8'];
const TKTROCA = { lg: 'pt', pt: 'lg', dr: 'cu', cg: 'pr', km: 'cd', mr: 'mn', nf: 'no' }, TKVAL = { cd: -3 };
function tkNos(cls, i) {
  if (TKC[cls + i]) return TKC[cls + i]; if (!TK[cls] || !TK[cls][i] || !CLASSES[cls].skills[i]) return null;
  const vez = {}, usoA = {}, chave = Object.keys(CLASSES).indexOf(cls);                             // a classe inteira de uma vez: as variações e os atalhos dependem do que já saiu
  TK[cls].forEach((S, n) => { const sk = CLASSES[cls].skills[n], o = TKC[cls + n] = {}, el = tkEl(tkFx(cls, n)), aqui = new Set(), visto = new Set(), fila = [], bate = !!(sk.mult || sk.jmult);
    const le = t => { const op = {}; for (const q of t.split(',')) { let [k, v] = q.split(':'); if (TKTROCA[k] && !tkVale(k, sk, cls)) { k = TKTROCA[k]; if (TKVAL[k]) v = TKVAL[k]; } if (k === 'al' && (el === 'gl' || el === 'z')) { k = 'mt'; v = 12; } const kk = k === 'ef' ? el : k; aqui.add(k); op[kk] = Math.round(((op[kk] || 0) + +v) * 100) / 100; } return op; }, pas = op => TKP[Object.keys(op)[0]], fin = (n, q) => { const t = TKF[cls] && TKF[cls][n] && TKF[cls][n].split(' ')[q]; return t ? /^\d+$/.test(t) ? { [sk.mult ? 'as' : 'ab']: +t } : le(t) : null; };
    { const z = {}; for (const B of S.split('|')) { const mv = TKM[B[0]]; z[B[0]] = (z[B[0]] ?? (vez[B[0]] ?? -1)) + 1; visto.add(JSON.stringify(le(mv[z[B[0]] % mv.length].split('|')[0]))); } }   // as três raízes já contam
    S.split('|').forEach((B, b) => { const L = 'abc'[b], mv = TKM[B[0]], z = vez[B[0]] = (vez[B[0]] ?? -1) + 1, M = mv[z % mv.length].split('|').map(le), N = B.slice(2).split(','); o[L] = { n: N[0], i: pas(M[0])[1], op: M[0] };
      [1, 2].forEach(j => { let a = M[j * 2 - 1]; const ta = JSON.stringify(a), f = fin(n, b * 2 + j - 1) || { ...M[j * 2] }, [nf, cr] = N[j].split('^'), rep = visto.has(ta) || (usoA['m' + ta] || 0) > 1; if (cr) f.bi = +cr;
        if (rep) { const L2 = TKSO.concat(TKSU).filter(t => { const k = t.split(':')[0]; return k !== 'cd' && k !== 'mp' && k !== 'st' && !aqui.has(k) && tkVale(k, sk, cls); }).sort((x, y) => (usoA[x] || 0) - (usoA[y] || 0)); if (L2[0]) { const [k, v] = L2[0].split(':'); a = { [k]: +v }; aqui.add(k); usoA[L2[0]] = (usoA[L2[0]] || 0) + 1; } }
        const p1 = pas(a); visto.add(JSON.stringify(a)); usoA['m' + JSON.stringify(a)] = (usoA['m' + JSON.stringify(a)] || 0) + 1; o[L + j] = { n: p1[0], i: p1[1], op: a }; o[L + j + 'x'] = o[L + j + 'y'] = null;
        const q = { n: nf, i: cr ? TKCR[cr][2] : f.as || f.ab ? TKA[f.as || f.ab][0] : TKP[Object.keys(f)[0]][1], op: f, fim: 1 }; o[L + j + 'xf'] = o[L + j + 'yf'] = q; fila.push(L + j); }); });
    for (const [sf, P] of [['x', TKSO], ['y', TKSU]]) for (const k0 of fila) {                       // o menos usado na classe primeiro; nunca igual a outro bônus da mesma habilidade
      const L = P.map((t, m) => ({ t, k: t.split(':')[0], o: (usoA[t] || 0) * 100 + (m * 7 + chave * 5 + n * 3) % P.length })).filter(q => tkVale(q.k, sk, cls) && (q.k !== 'st' || bate)); L.sort((a, b) => (aqui.has(a.k) ? 1e4 : 0) + a.o - (aqui.has(b.k) ? 1e4 : 0) - b.o);
      const q = L[0]; let [k, v] = q.t.split(':'); v = +v; while (visto.has(JSON.stringify({ [k]: v }))) v = Math.round(v * 1.5 * 10) / 10; visto.add(JSON.stringify({ [k]: v })); aqui.add(k); usoA[q.t] = (usoA[q.t] || 0) + 1; o[k0 + sf] = { n: TKP[k][0], i: TKP[k][1], op: { [k]: v } }; } });
  if (TKH[cls]) {   // v6.2.0
    const us = new Set(), tx = new Set(), H = TKH[cls]; TK[cls].forEach((_, n) => { const o = TKC[cls + n], h = H[n]; for (const k in o) if (k.endsWith('xf') && (!h || k.startsWith(h[0]))) { if (o[k].op.as) us.add(o[k].op.as); tx.add(JSON.stringify(o[k].op)); } });
    const livre = [9, 12, 22, 18, 19, 5, 16, 6, 17, 13, 24, 23, 11, 4, 1, 21, 10, 3, 7, 8, 20, 25].filter(x => !us.has(x)), ops = MDF.slice(); let g = 0;
    TK[cls].forEach((_, n) => { const h = H[n]; if (!h) return; const o = TKC[cls + n], z = {}, [l, j] = h[0]; for (const [a, b] of [['', l], ['1', l + j], ['1x', l + j + 'x'], ['1y', l + j + 'y'], ['1xf', l + j + 'xf'], ['1yf', l + j + 'yf']]) z['a' + a] = o[b];
      if (h[1]) { const sk = MDL[MDIX[cls + n]], el = tkEl(sk.fx), le = t => { const op = {}; for (const q of t.split(',')) { let [k, v] = q.split(':'); if (k === 'al' && (el === 'gl' || el === 'z')) { k = 'mt'; v = 12; } op[k === 'ef' ? el : k] = +v; } return op; }, no = t => { const op = le(t), p = TKP[Object.keys(op)[0]]; return { n: p[0], i: p[1], op }; }, a = MDA[(g + chave) % 7]; let x = (g * 2 + chave + 1) % 7; while (MDX[x].split(':')[0] === a.split(':')[0]) x = (x + 1) % 7;
        z.b = { n: h[1][0], i: h[1][1], op: { md: MDIX[cls + n] } }; z.b1 = no(a); z.b1x = no(MDX[x]); z.b1y = no(MDY[(g + chave) % 7]); let f; if (livre.length) { const q = livre.shift(); f = { as: q }; } else { let t; do { t = ops.shift(); } while (t && tx.has(JSON.stringify(le(t)))); f = le(t || 'ds:10,d:5'); }
        z.b1xf = z.b1yf = { n: h[1][0] + ': Auge', i: f.as ? TKA[f.as][0] : TKP[Object.keys(f)[0]][1], op: f, fim: 1 }; g++; }
      TKC[cls + n] = z; }); }
  tkLimpa(cls);
  return TKC[cls + i];
}
/* v6.3.1: BÔNUS NÃO CAUSA DANO (regra do dono): em bônus, curas, formas, provocação e canções de controle, nada na árvore fere.
   O que feria (estouro, aura, último estouro, raios, esferas, rastro, onda) vira um reforço do próprio bônus, sem repetir na classe. */
const TKPAZ = { buff: 1, pbuff: 1, heal: 1, transform: 1, taunt: 1 }, TKFERE = ['no', 'au', 'nf', 'px', 'st', 'as', 'bm', 'em'];
const tkPaz = sk => !!sk && (!!sk.ctl || !!TKPAZ[sk.type]);
const PAZ_P = { b: ['bd:3', 'bs:3', 'bc:3', 'bv:3', 'ha:8', 'du:2', 'mr:0.4', 'rz:0.8', 'sh:5', 'mn:3', 'vc:14', 'cd:-4', 'pr:6', 'mp:-15', 'nr:5', 'fd:4', 'bd:2.5', 'bs:2.5', 'bc:2.5', 'bv:2.5', 'ha:6', 'sh:4', 'mn:2', 'vc:10', 'cd:-3', 'pr:5', 'mp:-20', 'nr:4', 'fd:3', 'rz:0.5'], c: ['r:8', 'st:0.3', 'cd:-4', 'sh:5', 'mn:3', 'vc:14', 'rz:0.8', 'mp:-15', 'pr:6', 'nr:5', 'r:6', 'st:0.2', 'cd:-3', 'sh:4', 'mn:2', 'vc:10', 'rz:0.5', 'mp:-20', 'pr:5', 'fd:3'] };
const PAZ_F = { b: ['du:5,bd:2', 'bs:5,sh:8', 'bc:6,ha:8', 'rz:2,cd:-5', 'bv:6,vc:14', 'bd:4,mn:4', 'fd:9,pr:8', 'bs:4,bv:4', 'nr:12,mp:-15', 'bd:3,bc:4', 'ha:12,bv:3', 'mr:0.9,du:3', 'bs:6,mn:3', 'bc:7,vc:10'], c: ['r:18,st:0.3', 'st:0.9', 'cd:-9,rz:1', 'r:12,sh:8', 'st:0.5,nr:10', 'cd:-6,pr:12'] };
function tkLimpa(cls) {
  if (cls === 'lanceiro') { const o = TKC.lanceiro4; if (o && o.a) { o.a.op = { lr: 12 }; o.a.i = '🌀'; o.a1.op = { d: 4 }; o.a1.n = 'Haste Pesada'; o.a1.i = '💪'; o.a2.op = { rc: 0.3 }; o.a2.n = 'Mão de Volta'; o.a2.i = '🔁'; } }   // a lança fica girando no lugar
  if (cls === 'bardo' && TKC.bardo6) { const o = TKC.bardo6, h = o.a; h.op = { st: 0.4 }; h.i = '💫'; }
  const us = new Set(), L = [];
  TK[cls].forEach((_, n) => { const o = TKC[cls + n], sk = CLASSES[cls].skills[n]; if (!o || !sk) return; for (const k in o) { const N = o[k]; if (!N) continue; const mb = k[0] === 'b' && o.b.op.md ? MDL[o.b.op.md] : null, q = mb || sk, t = JSON.stringify(N.op); if (!tkPaz(q)) { if (k.endsWith('xf')) us.add(t); continue; }
    const ruim = !N.op.md && Object.keys(N.op).some(e => (TKFERE.includes(e) && !(e === 'st' && q.ctl)) || (e === 'ab' && ![44, 45, 46].includes(N.op.ab)) || (e === 'ab' && q.ctl) || !tkVale(e, q, cls)); if (ruim) L.push([o, k, q]); else us.add(t); } });
  const feito = new Map(); for (const [o, k, q] of L) { const N = o[k]; if (feito.has(N)) continue; feito.set(N, 1); const g = q.ctl ? 'c' : 'b', P = (N.fim ? PAZ_F : PAZ_P)[g], mesmos = new Set(); for (const x in o) if (o[x] && o[x] !== N && x[0] === k[0]) for (const e in o[x].op) mesmos.add(e);
    const le = t => { const op = {}; for (const z of t.split(',')) { const [e, v] = z.split(':'); op[e] = +v; } return op; }, vale = t => Object.keys(le(t)).every(e => tkVale(e, q, cls));
    const t = P.find(t => vale(t) && !us.has(JSON.stringify(le(t))) && (N.fim || !mesmos.has(t.split(':')[0]))) || P.find(t => vale(t) && !us.has(JSON.stringify(le(t)))) || P.find(vale); N.op = le(t); us.add(JSON.stringify(N.op)); const p = TKP[Object.keys(N.op)[0]]; N.i = p[1]; if (!N.fim && k.length > 1) N.n = p[0]; }
}
const tkTxt = op => { const t = Object.keys(op).filter(k => op[k] && TKD[k]).map(k => TKD[k](op[k])).join('; ').replace(/(\d)\.(\d)/g, '$1,$2'); return t ? t[0].toUpperCase() + t.slice(1) + '.' : ''; };
/** a árvore vale para este personagem? */
const tvOn = c => !!(c && TK[c.cls] && (c.gm || (!TV_GM && c.level >= TV_LV)));
const tkMax = cls => TK[cls].length * 4;
/* v5.6.0: a árvore gasta PONTOS DE HABILIDADE (c.sp: XP técnica, níveis e missões), TKPC por passo, e cada passo pede um rank da própria habilidade */
const TKR = [5, 10, 15, 20], TKPC = 5;
const tkUsed = c => { let n = 0; if (c.tk) for (const k in c.tk) n += c.tk[k].length; return n; };
const TKO = new Map();
/* v5.9.2: VIDA NA ÁRVORE — os bônus que recuperam vida (dreno, cura ao usar, regeneração, cura do grupo, almas) só funcionam com um atributo de vida no
   equipamento: Roubo de Vida, Vida por Golpe ou Recuperação de Vida (gemas, conjuntos). As habilidades que já são de cura ou de dreno ficam de fora da regra. */
const TKVIDA = ['dr', 'cu', 'rv', 'gp'], tkCura = sk => !!sk && (sk.type === 'heal' || !!sk.heal || !!sk.drain), TVM = new WeakMap();
const tkDaVida = op => !!op && (TKVIDA.some(k => op[k]) || op.as === 14 || op.ab === 46);
function temVida(c) {
  const a = TVM.get(c), n = Date.now(); if (a && n - a.t < 400) return a.v; let v = false;
  try { const G = gemTotals(c), B = setBonus(c).tot; v = (G.lhp || 0) + (G.lhpUp || 0) + (G.lhpLim || 0) + (G.rhp || 0) + (B.lhp || 0) + (B.rhp || 0) > 0; } catch (e) {} TVM.set(c, { t: n, v }); return v;
}
/** sv = o caminho tem bônus de vida, mas falta o atributo no equipamento */
function tkSemVida(o) { if (!o._sv) { const q = { ...o, sv: 1 }; for (const k of TKVIDA) delete q[k]; Object.defineProperty(o, '_sv', { value: q }); } return o._sv; }
/** soma dos efeitos do caminho escolhido para a habilidade (null = nenhum) */
function tkOps(c, i) { const o = tkOps0(c, i); return o && tkDaVida(o) && !tkCura(CLASSES[c.cls].skills[i]) && !temVida(c) ? tkSemVida(o) : o; }
function tkOps0(c, i) {
  const p = tvOn(c) && c.tk && c.tk[i]; if (!p) return null; const K = c.cls + i + p; if (TKO.has(K)) return camAplica(c, i, p, TKO.get(K));
  const N = tkNos(c.cls, i), o = {}; if (!N) return null; for (let k = 1; k <= p.length; k++) { const q = N[p.slice(0, k)]; if (!q) return null; for (const e in q.op) o[e] = Math.round(((o[e] || 0) + q.op[e]) * 100) / 100; }
  TKO.set(K, o); return camAplica(c, i, p, o);
}
/* ====================== v5.2.0: ITENS DO CAMINHO ======================
   Equipamento de nível 100+ pode cair com uma habilidade (it.cm = {i}) e um bônus para CADA um dos 3 ramos dela na árvore; só vale o do ramo
   que o jogador escolheu. Arma, armadura, elmo e botas também passam a ter classe própria (it.xc). Joias servem a todos: o bônus vale para a
   habilidade de mesmo número da classe de quem usa. Junto com a árvore: enquanto ela é só do GM, os itens também são (tvOn). */
const CAM = { lv: 100, p: [0, .3, .65, 1], x: [0, .08, .12, .16], max: 3, own: .7, duel: .5, gold: 3e6, stone: 1e7, boss: .12 };
const CAMI = new Set(['md', 'fe', 'h', 'sa', 'ch', 'cz', 'px', 'al', 'bi', 'fo', 'fl', 'cn', 'em']);   // números inteiros: viram +% de dano
const CAMJ = new Set(['ring', 'bracelet', 'earring']);
let CAMC = null; const DUELO = { on: 0, s: new WeakSet() };
/** quem está recebendo itens agora (o servidor liga antes de sortear e desliga depois) */
const camCtx = c => { CAMC = c && tvOn(c) ? c : null; if (CAMC) Promise.resolve().then(() => { CAMC = null; }); };   // só vale até o fim da ação atual
function camRoll(it) {
  const c = CAMC; if (!c || !it || it.k !== 'eq' || it.ilvl < CAM.lv || it.slot === 'cape' || it.slot === 'shield') return it;
  const own = c.cls, L = Object.keys(CLASSES).filter(k => TK[k] && !CLASSES[k].gm && !CLS_OFF[k]);
  if (!CAMJ.has(it.slot)) { if (it.slot === 'weapon') { const M = L.filter(k => wcOf(k) === it.cls); it.xc = it.cls === wcOf(own) ? own : pick(M) || it.cls; } else it.xc = Math.random() < CAM.own ? own : pick(L); }
  if (Math.random() < CAM.p[it.rar | 0]) it.cm = { i: Math.floor(Math.random() * TK[it.xc || own].length) };
  return it;
}
const camOk = it => !!(it && it.k === 'eq' && it.cm && it.ilvl >= CAM.lv && it.rar > 0);
/** força somada das peças equipadas para a habilidade i (as 3 melhores) */
function camX(c, i) {
  let L = null; for (const k in c.eq || {}) { const it = c.eq[k]; if (camOk(it) && it.cm.i === i && (!it.xc || it.xc === c.cls)) (L = L || []).push(CAM.x[it.rar | 0]); }
  if (!L) return 0; L.sort((a, b) => b - a); const s = L.slice(0, CAM.max).reduce((a, b) => a + b, 0); return Math.round(s * (DUELO.on || DUELO.s.has(c) ? CAM.duel : 1) * 1000) / 1000;
}
const camSoma = (o, op, k, sk, cls) => { for (const e in op) { if (e === 'as' || e === 'ab') { o.asK = Math.round(((o.asK || 1) + k) * 100) / 100; continue; }
  if (CAMI.has(e)) { const z = sk.mult ? 'd' : 'cd'; o[z] = Math.round(((o[z] || 0) + (z === 'd' ? 1 : -1) * k * 8) * 10) / 10; } else o[e] = Math.round(((o[e] || 0) + op[e] * k) * 10) / 10; } return o; };
/** de onde sai o extra de cada ramo: a raiz; se ela for um número inteiro (saltos, golpes…) ou repetir a de outro ramo, um passo do próprio ramo */
const CAMB = {};
function camBase(cls, i, l) {
  const K = cls + i; if (!CAMB[K]) { const N = tkNos(cls, i), us = new Set(), o = CAMB[K] = {}; for (const b of 'abc') { if (!N[b]) continue; const L = [b, b + '1', b + '2', b + '1x', b + '1y', b + '2x', b + '2y'].map(k => N[k] && N[k].op).filter(Boolean), kk = q => Object.keys(q).filter(e => !CAMI.has(e) && e !== 'as' && e !== 'ab');
    let q = L.find(q => kk(q).length && !us.has(kk(q)[0])) || L.find(q => kk(q).length) || L[0]; const e = kk(q)[0]; o[b] = e ? { [e]: q[e] } : q; us.add(e); } } return CAMB[K][l]; }
/** bônus de UM ramo (a, b ou c): { n: nome do ramo, op: extra do ramo, f: [os 2 poderes finais], x: força do final em % } */
function camRamo(cls, i, l, x) { const N = tkNos(cls, i), sk = CLASSES[cls].skills[i]; if (!N || !N[l]) return null; return { n: N[l].n, i: N[l].i, op: camSoma({}, camBase(cls, i, l), x * 5, sk, cls), f: [N[l + '1xf'], N[l + '2xf']].filter(Boolean).map(q => q.n), x: Math.round(x * 125) }; }
function camAplica(c, i, p, o) {
  const x = camX(c, i); if (!x) return o; const K = 'c' + c.cls + i + p + '|' + x; if (TKO.has(K)) return TKO.get(K);
  const N = tkNos(c.cls, i), sk = CLASSES[c.cls].skills[i], q = { ...o }; camSoma(q, camBase(c.cls, i, p[0]), x * 5, sk, c.cls); if (p.length > 3) camSoma(q, N[p].op, x * 1.25, sk, c.cls);
  TKO.set(K, q); return q;
}
/** forma da Bola de Fogo ('' = normal) */
const tvForma = c => { const o = c.cls === 'mago' && tkOps(c, 0); return o && o.fo ? ['', 'f_leque', 'f_gig', 'f_fura'][o.fo] : ''; };
/** motivo para não poder escolher o caminho p na habilidade i ('' = pode) */
function tkWhy(c, i, p) {
  const N = tvOn(c) && tkNos(c.cls, i); if (!N || !Object.prototype.hasOwnProperty.call(N, p)) return 'Indisponível.';
  if (!(c.sk && c.sk[i] > 0) && !c.gm) return 'Aprenda a habilidade primeiro.';
  const was = (c.tk && c.tk[i]) || '', rk = c.gm ? MAXRANK : c.sk[i]; if (!c.gm && was && !p.startsWith(was)) return 'Para trocar de ramo, use Refazer todos (custa ' + fmtN(TV_RESET) + ' 💰).';
  if (rk < TKR[p.length - 1]) return `Precisa da habilidade no rank ${TKR[p.length - 1]} (está no ${rk}).`;
  const f = c.gm ? 0 : (p.length - was.length) * TKPC - (c.sp | 0); return f > 0 ? `Falta${f > 1 ? 'm' : ''} ${f} ponto${f > 1 ? 's' : ''} de habilidade.` : '';
}
function tkClean(c) {
  delete c.tv; if (!c.tk || typeof c.tk !== 'object' || !TK[c.cls]) { delete c.tk; return; }   // v4.97.0: o "Caminho" geral (c.tv) deixou de existir
  const o = {}; for (let i = 0; i < TK[c.cls].length; i++) { const p = c.tk[i], N = tkNos(c.cls, i); if (typeof p === 'string' && Object.prototype.hasOwnProperty.call(N, p)) o[i] = p; }
  if (!c.gm) for (const i in o) {   // v5.6.0: corta o que passa do rank; quem montou antes (pontos por nível) paga com os pontos guardados
    let p = o[i]; while (p && ((c.sk && c.sk[i]) || 0) < TKR[p.length - 1]) p = p.slice(0, -1); if (c.tks === 2) c.sp = (c.sp || 0) + (o[i].length - p.length) * TKPC; else { if (c.tks) c.sp = (c.sp || 0) + o[i].length; p = p.slice(0, Math.max(0, Math.floor((c.sp | 0) / TKPC))); c.sp = (c.sp || 0) - p.length * TKPC; }
    if (p) o[i] = p; else delete o[i]; }
  c.tk = o; if (!Object.keys(c.tk).length) delete c.tk;
}
/** a habilidade com o caminho escolhido aplicado: cliente e servidor usam a mesma conta */
function tvSk(c, i, sk) {
  const o = sk && tkOps(c, i); if (!o) return sk; if (o.md && MDL[o.md]) { const m = MDL[o.md]; if (c.cls !== m.cls) return sk; sk = skStat(c.cls, i, (c.sk && c.sk[i]) || 1, m); } const q = { ...sk }, k = 1 + (o.d || 0) / 100;
  if (o.d) { if (q.mult) q.mult *= k; if (q.jmult) q.jmult *= k; }
  if (o.cd) q.cd *= 1 + o.cd / 100; if (o.mp) q.mp = Math.round(q.mp * (1 + o.mp / 100)); if (o.r) { if (q.radius) q.radius *= 1 + o.r / 100; if (q.starR) q.starR *= 1 + o.r / 100; if (q.type === 'wave') q.w = (q.w || 2.4) * (1 + o.r / 50); }
  if (o.sl) q.slow = (q.slow || 0) + o.sl * 1000; if (o.st) q.stun = (q.stun || 0) + o.st * 1000;
  if (o.h && q.hits) { const n = q.hits, m = (n / (n + o.h)) * (1 + .07 * o.h); q.hits += o.h; q.mult *= m; }
  if (o.du) { if (q.hotDur) q.hotDur += o.du; else if (q.dur) q.dur += o.du; } if (o.hl) q.pct += o.hl / 100; if (o.hs && q.hot) q.hot = Math.round(q.hot * (1 + o.hs / 100));
  if (o.cm) q.cloneMult *= 1 + o.cm / 100; if (o.cn && q.clones) { q.cloneMult *= q.clones / (q.clones + o.cn) * 1.08; q.clones += o.cn; } if (o.hc && q.shp) q.shp *= 1 + o.hc / 100;
  if (o.de) q.ddown = (q.ddown || 0) + o.de / 100; if (o.de && !q.ddur) q.ddur = 5; if (o.dd) q.ddur = (q.ddur || 5) + o.dd;
  if (o.bs || o.bd || o.bc || o.bv || o.ha) { const b = q.buffs = { ...q.buffs }, so = (a, z, v) => { const kk = b[a] != null ? a : z; b[kk] = (b[kk] || 0) + v; };
    if (o.bd) { const kk = b.pdmg != null ? 'pdmg' : b.dmg != null ? 'dmg' : 'tkd'; b[kk] = (1 + (b[kk] || 0)) * (1 + o.bd / 100) - 1; }
    if (o.bs) so(b.pshd != null ? 'pshd' : 'shield', 'twshd2', o.bs / 100); if (o.bc) so('crit', 'pcrit', o.bc / 100); if (o.bv) so('evade', 'pev', o.bv / 100); if (o.ha) so('haste', 'haste', o.ha / 100); }
  return q;
}

/* ====================== GUILDAS ======================
   Fundação no NPC (10 milhões). Cada guilda tem chat próprio, baú compartilhado e um PRÊMIO COLETIVO semanal: tudo que os
   membros fazem rende Pontos de Guilda (PG); ao atingir cada faixa da semana, quem contribuiu resgata a recompensa (pelo Correio).
   Cargos: 2 = Líder • 1 = Oficial • 0 = Membro. */
const GUILD = { cost: 1e7, nmin: 3, nmax: 16, tmin: 2, tmax: 4, cap: 30, capL: 5, chest: 40, chestL: 6, wkMin: 100, maxLv: 10 };
const GP = { kill: 1, boss: 20, dg: 80, wb: 60, dq: 15, wq: 50 };
const GTIERS = [
  { n: 'Bronze',   i: '🥉', c: '#cd8b4a', per: 600,  rw: 'Ouro, poções e minério de ferro' },
  { n: 'Prata',    i: '🥈', c: '#c8d0d8', per: 1800, rw: 'Mais ouro, essências e 25% de chance de uma Gema (Nv 50+)' },
  { n: 'Ouro',     i: '🥇', c: '#ffd24a', per: 4000, rw: 'Equipamento Incomum+ do seu nível, bom ouro e 60% de chance de Gema' },
  { n: 'Lendário', i: '👑', c: '#ff7a4a', per: 8000, rw: 'Equipamento Raro+ do seu nível, muito ouro e uma Gema garantida (Nv 50+)' }];
/** nível da guilda pelos PG totais */
const guildLv = exp => Math.min(GUILD.maxLv, 1 + Math.floor(Math.sqrt(Math.max(0, exp) / 4000)));
const guildCap = lv => GUILD.cap + GUILD.capL * (lv - 1), guildChest = lv => GUILD.chest + GUILD.chestL * (lv - 1);
/** PG necessários para cada faixa nesta semana (cresce com o número de membros; mínimo 3) */
const guildNeed = (tier, members) => Math.round(GTIERS[tier].per * Math.max(3, members));
const guildNameOk = n => typeof n === 'string' && /^[A-Za-zÀ-ÿ0-9]+( [A-Za-zÀ-ÿ0-9]+)*$/.test(n) && n.length >= GUILD.nmin && n.length <= GUILD.nmax;
const guildTagOk = t => typeof t === 'string' && /^[A-Za-z0-9]+$/.test(t) && t.length >= GUILD.tmin && t.length <= GUILD.tmax;

/** prêmio do baú (i = 0 Bronze, 1 Prata, 2 Ouro) */
function dwChestLoot(c, w, i) {
  const L = Math.max(1, c.level | 0), CH = (w ? WCH : DCH)[i], items = [], k = w ? 2.5 : 1;
  items.push({ k: 'pot', id: L >= 75 ? 'hp2' : 'hp', n: (i + 1) * (w ? 10 : 5) });
  if (i >= 1) { items.push({ k: 'mat', id: 'ferro', n: Math.round((6 + L * .25) * i * k) }); items.push({ k: 'mat', id: 'essencia', n: Math.max(1, Math.round((1 + L * .08) * i * k)) }); }
  if (i === 2 || (w && i === 1)) items.push(genItem(pick(slotPool(c.cls)), Math.max(1, L + ri(0, 2)), w && i === 2 ? Math.max(2, rarRoll(2)) : rarRoll(w ? 2 : 1), c.cls, c.cls, 0, true));
  if (L >= 50 && Math.random() < (w ? [0, .3, 1][i] : [0, 0, .1][i])) items.push(rollScroll(c.cls, L));       // gema: raro no dia, garantido no baú Ouro da semana
  return { gold: Math.round(dwGold(L) * CH.g / 100) * 100, items };
}
/** prêmio coletivo semanal da guilda (i = 0 Bronze … 3 Lendário) — o servidor entrega pelo Correio */
function guildPrize(c, i) {
  const L = Math.max(1, c.level | 0), items = [], g = [8, 16, 30, 55][i];
  items.push({ k: 'pot', id: L >= 75 ? 'hp2' : 'hp', n: 10 * (i + 1) });
  items.push({ k: 'mat', id: 'ferro', n: Math.round((8 + L * .3) * (i + 1)) });
  if (i >= 1) items.push({ k: 'mat', id: 'essencia', n: Math.max(1, Math.round((1 + L * .06) * i)) });
  if (i >= 2) items.push(genItem(pick(slotPool(c.cls)), Math.max(1, L + ri(0, 3)), i === 3 ? Math.max(2, rarRoll(2)) : Math.max(1, rarRoll(1)), c.cls, c.cls, 0, true));
  if (L >= 50 && Math.random() < [0, .25, .6, 1][i]) items.push(rollScroll(c.cls, L));
  return { gold: Math.round(dwGold(L) * g / 100) * 100, items };
}
const dwSecs = (c, now) => { now = now || Date.now(); return { d: Math.max(0, Math.floor((dayEnd(now) - now) / 1000)), w: Math.max(0, Math.floor((weekEnd(now) - now) / 1000)) }; };

/* ====================== CHEFES DE MUNDO ======================
   Um chefe por região, em horários fixos (horário de Brasília). Todos lutam juntos na arena marcada no mapa:
   a vida do chefe cresce com o poder de quem entra na luta (assim 3 ou 30 jogadores levam um tempo parecido).
   Prêmio por correio, pelo ranking de dano. Chance pequena de uma RELÍQUIA: item Épico com 2 engastes e atributos muito altos. */
const WBOSS = [
  { id: 'wb_a', reg: 0, place: 'Planícies de Aurora (leste)', lv: 34, times: ['12:00', '18:00', '21:00'], life: 20, minLv: 10,
    intro: 'A gosma ancestral acorda no pântano do leste e engole tudo o que encontra.',
    mech: { rain: { n: 3, per: 6, every: 13000, r: 3.2, mult: 2.2, delay: 2200, c: '#7dff8f', name: 'Cuspe Ácido' }, big: { at: [.66, .33], r: 9, mult: 3, delay: 3000, c: '#b6ff4a', name: 'Explosão de Gosma' }, enrage: .2 } },
  { id: 'wb_s', reg: 300, place: 'Solara (extremo oeste do deserto)', lv: 76, times: ['12:30', '18:30', '21:30'], life: 20, minLv: 50,
    intro: 'O Escorpião-Rei emerge das dunas. O chão treme a cada passo.',
    mech: { rain: { n: 3, per: 5, every: 12000, r: 3.4, mult: 2.3, delay: 2200, c: '#ffd45a', name: 'Dardos de Areia' }, big: { at: [.75, .5, .25], r: 11, mult: 3.2, delay: 3000, c: '#ff9a3a', name: 'Terremoto' }, enrage: .2 } },
  { id: 'wb_n', reg: -300, place: 'Nevasca (extremo leste da geleira)', lv: 100, times: ['13:00', '19:00', '22:00'], life: 20, minLv: 75,
    intro: 'Um uivo gelado corta a nevasca. O Wendigo Primordial caça quem ousar subir a geleira.',
    mech: { rain: { n: 4, per: 5, every: 11000, r: 3.4, mult: 2.4, delay: 2200, c: '#9fe0ff', name: 'Estilhaços de Gelo' }, big: { at: [.75, .5, .25], r: 13, mult: 3.4, delay: 3000, c: '#7fd0ff', name: 'Uivo Congelante' }, enrage: .2 } },
  /* v4.9: chefe de mundo CELESTE — o dragão voa alto: no chão só se vê a sombra (é nela que se bate); quem voa leva bolas de fogo */
  { id: 'wb_c', reg: 2100, place: 'Arquipélago Celeste (céu do Mosteiro das Nuvens)', lv: 385, times: ['14:30', '20:30', '23:30'], life: 20, minLv: 300,
    intro: 'Uma sombra imensa cobre as ilhas: o Dragão das Nuvens sobrevoa o Mosteiro. Quem estiver no ar vira alvo das bolas de fogo dele — lute pelo chão!',
    sky: { r: 24, spd: 2.2, every: 2400, mult: 1.6, delay: 1100, reach: 90 },
    mech: { rain: { n: 0, per: 999, every: 1e9, r: 0, mult: 0, delay: 0, c: '#ff8a3a', name: '' }, big: { at: [], r: 0, mult: 0, delay: 0, c: '#ff8a3a', name: '' }, enrage: .2 } }];
{ const WB = {"wb_a": [125.1, 13.4], "wb_s": [-465.6, -142.4], "wb_n": [392.7, 165.9]}; for (const w of WBOSS) { const p = WB[w.id]; if (p) { w.x = p[0]; w.z = p[1]; } } }   // v3.0.0: lugares novos dos chefes de mundo
for (const d of WBOSS) { const T = MT[d.id]; d.name = T.n; const z = ZONES.find(q => q.t === d.id); d.x = z.x; d.z = z.z; d.hp = T.hp; }
const BRT_MS = 3 * 3600e3;
const wbHM = t => { const a = t.split(':'); return (+a[0] * 60 + +a[1]) * 60e3; };
/** inícios (ms UTC) dos horários do chefe, de ontem, hoje e amanhã (em ordem) */
const wbSlots = (d, now) => { const k = Math.floor((now - BRT_MS) / 86400e3), o = []; for (let i = -1; i <= 1; i++) for (const t of d.times) o.push((k + i) * 86400e3 + BRT_MS + wbHM(t)); return o.sort((a, b) => a - b); };
/** janela aberta agora (começou e ainda não acabou) → início dela; senão 0 */
const wbCur = (d, now) => { for (const s of wbSlots(d, now)) if (now >= s && now < s + d.life * 60e3) return s; return 0; };
/** próximo horário (início) depois de agora */
const wbNext = (d, now) => { for (const s of wbSlots(d, now)) if (s > now) return s; return 0; };
const wbById = id => WBOSS.find(d => d.id === id);
/** Relíquia de chefe de mundo: Épico com 2 engastes, valores-base bem acima do Épico comum e 4 bônus de atributo (favorecendo o atributo principal). */
function genRelic(cls, ilvl, mo, slot) {
  ilvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(ilvl)));
  const it = genItem(slot || pick(slotPool(cls).filter(x => x !== 'cape')), ilvl, 3, cls, cls, 2, mo), k = rnd(1.2, 1.32);
  for (const f of ['atk', 'def', 'hp']) if (it[f]) it[f] = Math.round(it[f] * k);
  const main = (CLASSES[cls] || {}).main || 'str', st = ['str', 'agi', 'int', 'vit'], q = Math.max(1, Math.round(ilvl / 3));
  it.bon = {}; it.bon[main] = Math.round(q * 2);
  for (let n = 0; n < 3; n++) { const s2 = n === 0 ? 'vit' : pick(st); it.bon[s2] = (it.bon[s2] || 0) + Math.max(1, q); }
  it.wb = 1; it.name = '✦ ' + it.name.replace(/^★ /, ''); return rollBossAttr(it, cls);
}
/** tabela de cor/nome de raridade (relíquias têm a sua) */
const rarOf = it => it && it.wb ? { n: 'Relíquia', c: '#ffcf4a', m: RAR[3].m } : RAR[it ? it.rar : 0];

/* ---------- criação / migração de personagens ---------- */
/** Barras de habilidade: 16 casas (1–8 e Shift+1–8); cada casa guarda o índice da habilidade (0–7) ou -1. */
const defBar = () => [0, 1, 2, 3, 4, 5, 6, 7, -1, -1, -1, -1, -1, -1, -1, -1];
const SK_MAX = 16;   // v3.7.0: até 16 habilidades por classe (as barras guardam o índice)
const DANCE_BASE = 100, DANCE_N = 4;   // v4.4.1: dança na barra = 100 + nº da dança (0–3)
function cleanBar(b) {
  const o = defBar().fill(-1), seen = new Set();
  if (!Array.isArray(b)) return defBar();
  for (let i = 0; i < 16; i++) { const v = Math.floor(b[i]); if (((v >= 0 && v < SK_MAX) || (v >= DANCE_BASE && v < DANCE_BASE + DANCE_N)) && !seen.has(v)) { o[i] = v; seen.add(v); } }
  return o;
}
/* v1.70: tamanho da mochila e do baú (cada um aparece em 2 abas) */
const INV_SIZE = 48, STASH_SIZE = 80;
/* v3.6.8: +2 abas temporárias (24 espaços cada) na mochila e no baú por 7 dias: contas novas e, para quem já jogava, a partir da primeira entrada depois da atualização.
   bagFit: com o prazo ativo completa os espaços extras; vencido, puxa os itens das abas extras para os espaços livres normais e devolve o que não coube (vai para o correio) */
const XBAG_N = 48, XBAG_MS = 7 * 864e5;
function bagFit(arr, base, on) {
  if (on) { while (arr.length < base + XBAG_N) arr.push(null); return []; }
  if (arr.length <= base) { while (arr.length < base) arr.push(null); return []; }
  const over = arr.splice(base), left = []; for (const it of over) if (it && !addItem(arr, it)) left.push(it); return left;
}
function newChar(cls, name, fem, lk) {
  const c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name, cls, v: R.VERSION, level: 1, xp: 0, pts: 0, sp: 1, sk: [1, 0, 0, 0, 0, 0, 0, 0], alloc: { str: 0, agi: 0, int: 0, vit: 0 }, gold: 50, inv: Array(INV_SIZE).fill(null), eq: { weapon: null, helmet: null, armor: null, boots: null, ring: null }, quests: {}, kills: 0 };
  c.pets = [null, null]; c.pcf = PCF0();   // v1.80: mascotes equipados + o que eles pegam do chão
  c.bar = defBar(); if (cls === 'pierrot') { c.prv = 1; c.bar[7] = -1; }
  if (cls === 'tanque') { c.tkv = 1; c.bar = c.bar.map(v => v >= CLASSES.tanque.skills.length ? -1 : v); }   // v1.95: o Tanque tem 7 habilidades (o atalho da 8ª travava a tela)
  c.eq.weapon = genItem('weapon', 1, 0, cls); c.eq.armor = genItem('armor', 1, 0);   // v2.3.3: estava dentro do comentário acima (personagem novo nascia sem arma e armadura)
  c.inv[0] = { k: 'pot', id: 'hp', n: 5 }; c.inv[1] = { k: 'pot', id: 'mp', n: 3 };
  c.tut = 0;   // v1.75: tutorial guiado (etapa atual; 99 = concluído/pulado)
  if (fem) c.fem = 1;   // v1.77: personagem feminino (só aparência; escolhido na criação, não muda depois)
  if (lkOk(lk)) { c.lk = lkFix(lk, fem); c.lkv = LOOK_VER; }   // v2.1.9: versão do visual (trava a edição)
  // v1.95: visual escolhido na criação (v1.96: feminino sem barba/bigode)
  return c;
}

const GM_GOLD = 999999999;
/** Personagem do GM: nível máximo, melhor equipamento +10, habilidades no máximo. */
function gmChar(cls, old) {
  const C = CLASSES[cls], c = old || newChar(cls, 'GM ' + C.n);
  c.gm = 1; c.gmu = 0; c.level = MAX_LEVEL; c.xp = 0; c.sp = 0; c.sk = Array(SK_MAX).fill(MAXRANK);
  const tot = PTS_PER_LEVEL * (MAX_LEVEL - 1), main = Math.round(tot * .6); c.alloc = { str: 0, agi: 0, int: 0, vit: tot - main }; c.alloc[C.main] += main; c.pts = 0;
  c.gold = GM_GOLD;
  const mk = (slot, w) => { const it = genItem(slot, MAX_LEVEL, 3, cls, cls, 0, true); if (slot === 'weapon') it.cls = wcOf(cls); it.plus = MAXPLUS; return it; };
  c.eq = { weapon: mk('weapon'), helmet: mk('helmet'), armor: mk('armor'), boots: mk('boots'), ring: mk('ring'), ring2: mk('ring'), bracelet: mk('bracelet'), bracelet2: mk('bracelet'), earring: mk('earring'), earring2: mk('earring'), cape: genCape(80, cls) };
  for (const k in c.eq) c.eq[k] = cleanItem(c.eq[k]);
  c.tb = 1; c.title = 'bright';
  c.inv = Array(INV_SIZE).fill(null); c.inv[0] = { k: 'pot', id: 'hp', n: 99 }; c.inv[1] = { k: 'pot', id: 'mp', n: 99 };
  c.bar = defBar(); c.v = R.VERSION;
  if (cls === 'tanque') { c.tkv = 1; c.sk[7] = 0; c.bar = [0, 1, 2, 3, 4, 5, 6, -1, -1, -1, -1, -1, -1, -1, -1, -1]; }
  if (cls === 'pierrot') { c.prv = 1; c.sk[7] = 0; c.bar = [0, 1, 2, 3, 4, 5, 6, -1, -1, -1, -1, -1, -1, -1, -1, -1]; }
  return c;
}
/** Limites máximos possíveis de um equipamento (para detectar itens editados). */
function itemMax(slot, ilvl, rar, cls) {
  const m = RAR[rar].m * 1.09, o = { atk: 0, def: 0, hp: 0 };
  if (slot === 'weapon') { o.atk = (3 + ilvl * 1.7) * m; if (cls === 'cavaleiro') { o.def = (3 + ilvl * 1.3) * m * KS_SH; o.hp = ilvl * 3 * RAR[rar].m * KS_SH; } }
  else if (slot === 'shield') { o.def = (3 + ilvl * 1.3) * m; o.hp = ilvl * 3 * RAR[rar].m; }
  else if (slot === 'armor') o.def = (2 + ilvl) * m;
  else if (slot === 'helmet') o.def = (1 + ilvl * .6) * m;
  else if (slot === 'boots') { o.def = (1 + ilvl * .5) * m; o.hp = ilvl * 2 * RAR[rar].m; }
  else if (slot === 'bracelet') { o.atk = (1 + ilvl * .45) * m; o.def = (1 + ilvl * .3) * m; }
  else if (slot === 'cape') { o.def = 1 + ilvl * .5; o.hp = ilvl * 4; }
  else if (slot === 'earring') { o.hp = ilvl * 5 * RAR[rar].m; o.def = (1 + ilvl * .25) * m; }
  else { o.atk = (1 + ilvl * .6) * m; o.hp = ilvl * 4 * RAR[rar].m; }
  return o;
}
/** Valida/corrige um item vindo de um save antigo. Devolve null se for inválido. */
function cleanItem(it) {
  if (!it || typeof it !== 'object') return null;
  if (it.k === 'mat') return MATS[it.id] && Number.isFinite(it.n) ? { k: 'mat', id: it.id, n: Math.max(1, Math.min(99, Math.floor(it.n))) } : null;
  if (it.k === 'pot') return POTS[it.id] && Number.isFinite(it.n) ? { k: 'pot', id: it.id, n: Math.max(1, Math.min(99, Math.floor(it.n))) } : null;
  if (it.k === 'pet') { const P = PETS[it.id]; if (!P) return null; const sl = Math.max(0, Math.min(PET_MAXSL, Number.isInteger(it.sl) ? it.sl : P.rar + 2)); const o = { k: 'pet', id: it.id, sl };
    if (Array.isArray(it.gm)) { const gm = it.gm.slice(0, sl).map(g => (g && GEMD[g] && GEMD[g].cat === 'p') ? g : null); while (gm.length < sl) gm.push(null); if (gm.some(Boolean)) o.gm = gm; } return o; }
  if (it.k === 'fz') return FZS[it.id] ? newFz(it.id) : null;
  if (it.k === 'mt') { if (!MTS[it.id]) return null; const q = newMt(it.id); if (Number.isFinite(it.bx) && it.bx > 0) { q.bd = 1; q.bx = it.bx; q.exp = it.bx; } return q; }   // v4.2.0: montaria temporária (indicação) vence em bx
  if (it.k === 'wg') { const W = WINGS[it.id]; if (!W) return null; const sl = Math.max(0, Math.min(WG_MAXSL, Number.isInteger(it.sl) ? it.sl : W.rar * 2 + 3)); const o = { k: 'wg', id: it.id, sl };
    if (Array.isArray(it.gm)) { const gm = it.gm.slice(0, sl).map(g => (g && GEMD[g] && GEMD[g].cat === 'x') ? g : null); while (gm.length < sl) gm.push(null); if (gm.some(Boolean)) o.gm = gm; } return o; }
  if (it.k === 'tix') return DUNGEONS.some(d => d.id === it.id) && Number.isFinite(it.n) ? { k: 'tix', id: it.id, n: Math.max(1, Math.min(99, Math.floor(it.n))) } : null;
  if (it.k === 'eq' && it.slot === 'shield') return null;   // v2.3.3: escudos não existem mais (o Cavaleiro usa espada e escudo num item só)
  if (it.k !== 'eq' || !SLOTS[it.slot] || !Number.isFinite(it.ilvl) || !(it.rar >= 0 && it.rar <= 3)) return null;
  it.ilvl = Math.max(1, Math.min(MAX_LEVEL, Math.floor(it.ilvl))); it.rar = Math.floor(it.rar);
  it.plus = Math.max(0, Math.min(MAXPLUS, Math.floor(it.plus || 0))); it.req = Math.max(1, Math.min(it.ilvl, Math.floor(it.req || it.ilvl - 1)));
  if (it.wb && it.rar === 3 && it.slot !== 'cape') it.wb = 1; else delete it.wb;       // relíquia de chefe de mundo: limites maiores
  if (it.slot === 'weapon' && it.cls === 'cavaleiro') {   // v2.3.3: espadas antigas do Cavaleiro ganham a parte do escudo
    const ak = ogMult(it.mo), rm = RAR[Math.max(0, Math.min(3, it.rar | 0))].m;
    if (!(it.def > 0)) it.def = Math.round((3 + it.ilvl * 1.3) * rm * KS_SH * ak); if (!(it.hp > 0)) it.hp = Math.round(it.ilvl * 3 * rm * KS_SH * ak); it.icon = '🗡️🛡️';
  }
  const mx = itemMax(it.slot, it.ilvl, it.rar, it.cls), wk = (it.wb ? 1.45 : 1) * ogMult(it.mo);   // v1.93: Astral +12%
  for (const k of ['atk', 'def', 'hp']) { const v = Number(it[k]) || 0; it[k] = Math.max(0, Math.min(Math.round(mx[k] * wk + 1), Math.round(v))); }
  const bmax = Math.max(1, Math.round(it.ilvl / 3)) * Math.max(0, it.rar - 1) * (it.wb ? 3 : 1), nb = {};
  for (const s of ['str', 'agi', 'int', 'vit']) if (it.bon && it.bon[s] > 0) nb[s] = Math.min(bmax, Math.floor(it.bon[s]));
  it.bon = nb;
  { const xa = {}; if (it.xa && typeof it.xa === 'object' && it.slot !== 'cape') for (const k in it.xa) if (xaOk(k, it.xa[k])) xa[k] = it.xa[k]; if (Object.keys(xa).length) it.xa = xa; else delete it.xa; }
  { const cat = gemCat(it), ax = [], seen = {}; if (Array.isArray(it.ax) && it.slot !== 'cape') for (const e of it.ax.slice(0, 3)) { const g = Array.isArray(e) && GEMD[e[0]]; let v = g && Number(e[1]); if (g && g.v >= 1 && v > 0 && v < 1) v = 1;   /* v3.7.2: mínimo 1 nos itens que já existiam */ if (axOk(g, v, cat) && !seen[g.k]) { seen[g.k] = 1; ax.push([g.id, v]); } } if (ax.length) it.ax = ax; else delete it.ax; }   // v1.93
  it.sl = Math.max(0, Math.min(MAX_SLOTS, Math.floor(it.sl || 0))); if (!it.sl || it.slot === 'cape') delete it.sl;
  { const cat = gemCat(it), gm = [];   // gemas engastadas: categoria certa (a mesma opção PODE repetir em vários engastes)
    for (let i = 0; i < (it.sl || 0); i++) { const id = Array.isArray(it.gm) ? it.gm[i] : null, g = typeof id === 'string' && GEMD[id]; if (g && g.cat === cat) gm.push(id); else gm.push(null); }
    if (gm.some(Boolean)) it.gm = gm; else delete it.gm; }
  if (!(typeof it.mo === 'string' && OG[it.mo])) delete it.mo;
  dkFix(it);   // v3.5: Sombrio
  if (it.bd) { it.bd = 1; if (!(Number.isFinite(it.bx) && it.bx > 0)) delete it.bx; it.exp = it.bx || EVT.end; } else { delete it.bd; delete it.exp; delete it.bx; }   // item de evento: vinculado + validade (v3.8.0: bx = validade própria, ex.: 7 dias da Caça aos Baús)
  if (it.slot === 'weapon' && WVP[it.cls]) { if (!WVP[it.cls].some(a => a.includes(it.mv))) delete it.mv; if (it.cls !== 'cavaleiro' || !WVE.some(a => a.includes(it.sv))) delete it.sv; } else { delete it.mv; delete it.sv; }   // v4.30.0
  if (!(it.xc && TK[it.xc] && it.ilvl >= CAM.lv && it.slot !== 'cape' && !CAMJ.has(it.slot) && (it.slot !== 'weapon' || wcOf(it.xc) === it.cls))) delete it.xc;   // v5.2.0
  if (it.cm && Number.isInteger(it.cm.i) && it.cm.i >= 0 && it.cm.i < SK_MAX && it.rar > 0 && it.ilvl >= CAM.lv && it.slot !== 'cape' && (it.xc || CAMJ.has(it.slot))) it.cm = { i: it.cm.i }; else delete it.cm;
  if (typeof it.name !== 'string') it.name = SLOTS[it.slot];
  it.name = it.name.slice(0, 60);
  if (it.slot === 'weapon' && !CLASSES[it.cls]) return null;
  if (it.slot === 'cape') { it.cs = it.cs === 'm' || it.cs === 'a' ? it.cs : 'p'; capeStats(it); }
  return it;
}
/** Atualiza personagens antigos para as regras atuais. Nunca apaga o personagem: só corrige/ajusta. */
function migrate(c) {
  try { armasDe(c); } catch (e) {}   // v6.6.1
  if (c && c.cls === 'druida' && c.eq && c.eq.weapon && c.eq.weapon.cls === 'mago') axw(c.eq.weapon);   // v4.46.0: o cajado do Druida virou machado
  if (!lkOk(c.lk)) delete c.lk; if (c.hh) c.hh = 1; else delete c.hh;   // v1.95: visual (sem visual = precisa personalizar antes de entrar)
  if (c.tut === undefined) c.tut = 99;   // v1.75: personagens que já existiam não fazem o tutorial
  if (!c.sk || !Array.isArray(c.sk)) { c.sk = Array(8).fill(0); c.sk[0] = 1; if (c.sp === undefined) c.sp = c.level; }
  while (c.sk.length < SK_MAX) c.sk.push(0); if (c.sp === undefined) c.sp = 0;
  if (c.cls === 'tanque' && !c.tkv) {            // Campo de Atração foi removido: Sentença do Colosso passa de 7 para 6
    c.tkv = 1; const old = c.sk[6] || 0; let rf = 0; for (let r = 0; r < old; r++) rf += skCost(r);
    c.sp = (c.sp || 0) + rf; c.sk[6] = c.sk[7] || 0; c.sk[7] = 0;
    const b0 = Array.isArray(c.bar) ? c.bar : defBar(), isDef = b0.slice(0, 8).every((v, i) => v === i);
    c.bar = isDef ? [0, 1, 2, 3, 4, 5, 6, -1, -1, -1, -1, -1, -1, -1, -1, -1] : b0.map(v => v === 6 ? -1 : v === 7 ? 6 : v);
  }
  if (c.cls === 'pierrot' && !c.prv) {           // v1.69: Grand Finale foi removido — devolve os pontos gastos nele e tira da barra
    c.prv = 1; const old = c.sk[7] || 0; let rf = 0; for (let r = 0; r < old; r++) rf += skCost(r);
    c.sp = (c.sp || 0) + rf; c.sk[7] = 0; if (Array.isArray(c.bar)) c.bar = c.bar.map(v => v === 7 ? -1 : v);
  }
  c.bar = cleanBar(c.bar); if (CLASSES[c.cls]) { const n = CLASSES[c.cls].skills.length; c.bar = c.bar.map(v => v >= n && v < DANCE_BASE ? -1 : v); }
  if (c.gm && CLASSES[c.cls]) {                 // v3.7.0: GM tem todas as habilidades no rank máximo; as que não estão na barra vão para os espaços livres
    const n = CLASSES[c.cls].skills.length; for (let i = 0; i < n; i++) c.sk[i] = MAXRANK;
    for (let i = 0; i < n; i++) if (!c.bar.includes(i)) { const j = c.bar.indexOf(-1); if (j >= 0) c.bar[j] = i; }
  }   // v1.95: atalho para habilidade que não existe
  c.quests = c.quests || {}; c.inv = Array.isArray(c.inv) ? c.inv : []; while (c.inv.length < INV_SIZE) c.inv.push(null);
  if (!c.ax1) { c.ax1 = 1; const fx = x => x && x.k === 'eq' && x.ax ? cleanItem(x) : x; c.inv = c.inv.map(fx); for (const k in (c.eq || {})) c.eq[k] = fx(c.eq[k]); }   // v3.7.2: atributos do item com mínimo 1 (mochila e equipados)   // v1.70: mochila dobrada (48 espaços, em 2 abas)
  for (const k of ['dq', 'wq']) { const b = c[k]; if (!(b && typeof b === 'object' && Array.isArray(b.q))) delete c[k]; else { b.k = Math.floor(b.k) || 0; b.pts = Math.max(0, Math.floor(b.pts) || 0); b.ch = [0, 1, 2].map(i => b.ch && b.ch[i] ? 1 : 0);
    b.q = b.q.slice(0, 8).filter(q => q && DWT[q.id]).map(q => ({ id: q.id, n: Math.max(0, Math.floor(q.n) || 0), need: Math.max(1, Math.floor(q.need) || 1), done: q.done ? 1 : 0, got: q.got ? 1 : 0, xp: Math.max(0, Math.floor(q.xp) || 0), gold: Math.max(0, Math.floor(q.gold) || 0), ...(q.reg !== undefined ? { reg: Number(q.reg) || 0 } : {}) })); } }
  c.id = c.id || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)); c.name = typeof c.name === 'string' ? c.name : CLASSES[c.cls].n;   // nome vazio = o jogador ainda vai escolher (não preencher)
  c.kills = Math.max(0, Math.floor(c.kills) || 0);
  if (c.of) ofClean(c);
  if (c.an27) c.an27 = 1; if (c.an) c.an = typeof c.an === 'object' ? { p: Math.max(0, Math.min(99999, Math.floor(Number(c.an.p)) || 0)), g: Math.max(0, Math.min(127, Math.floor(Number(c.an.g)) || 0)) } : { p: 0, g: 0 };
  if (c.tw) { const t = c.tw, I = (v, b) => Math.max(0, Math.min(b, Math.floor(Number(v)) || 0)); c.tw = t && typeof t === 'object' ? { m: I(t.m, TWN), wk: I(t.wk, 1e6), w: typeof t.w === 'string' ? t.w.replace(/[^01]/g, '').slice(0, TWN) : '', bf: I(t.bf, TWN), bt: I(t.bt, 999999) } : { m: 0 };
    if (t && typeof t === 'object') { if (I(t.mt, 999999)) c.tw.mt = I(t.mt, 999999); if (t.tm && typeof t.tm === 'object') { const q = {}; for (let f = 10; f <= TWN; f += 10) if (I(t.tm[f], 999999)) q[f] = I(t.tm[f], 999999); if (Object.keys(q).length) c.tw.tm = q; }
      const v = t.sv; if (v && typeof v === 'object' && I(v.f, TWN) > 0) c.tw.sv = { f: I(v.f, TWN), from: Math.max(1, I(v.from, TWN)), base: I(v.base, 999999), tot: I(v.tot, 999999), used: I(v.used, 9999), lives: I(v.lives, 20), bl: (Array.isArray(v.bl) ? v.bl : []).filter(x => TW_BL.some(b => b.id === x)).slice(0, 20), op: v.op ? 1 : 0, mobs: Array.isArray(v.mobs) ? v.mobs.filter(x => Array.isArray(x) && MT[x[0]]).slice(0, 40).map(x => [x[0], x[1] ? 1 : 0, Math.max(.01, Math.min(1, Number(x[2]) || 1))]) : null }; } }   // v4.85.0: tempos e subida pausada
  { const sl = SPECS[c.cls]; c.spec = typeof c.spec === 'string' && sl && sl.some(x => x.id === c.spec) ? c.spec : ''; if (!c.spec) delete c.spec;
    const q = c.spq; if (q && typeof q === 'object' && q.on) c.spq = { on: 1, k: Math.max(0, Math.min(SPQ.kills, Math.floor(q.k) || 0)), d: q.d ? 1 : 0, w: Math.max(0, Math.min(SPQ.wb, Math.floor(q.w) || 0)), ok: q.ok ? 1 : 0 }; else delete c.spq; }
  if (!c.tkh) { c.tkh = 1; if (c.tk && typeof c.tk === 'object' && TKH[c.cls]) { c.tk = { ...c.tk }; for (const i in TKH[c.cls]) if (typeof c.tk[i] === 'string') { if (!c.gm) c.sp = (c.sp || 0) + c.tk[i].length * (c.tks === 2 ? TKPC : 1); delete c.tk[i]; } if (!Object.keys(c.tk).length) delete c.tk; } }   // v6.2.0: esses caminhos mudaram: os pontos voltam
  if (!c.tkb) { c.tkb = 1; if (c.tk && typeof c.tk === 'object' && TK[c.cls]) { c.tk = { ...c.tk }; const tudo = c.cls === 'bardo' || c.cls === 'lanceiro'; for (const i in c.tk) { const sk = CLASSES[c.cls].skills[i]; if (typeof c.tk[i] === 'string' && sk && (tudo || (tkPaz(sk) && TKH[c.cls] && TKH[c.cls][i]))) { if (!c.gm) c.sp = (c.sp || 0) + c.tk[i].length * (c.tks === 2 ? TKPC : 1); delete c.tk[i]; } } if (!Object.keys(c.tk).length) delete c.tk; } }   // v6.3.1: caminhos dos bônus mudaram: os pontos voltam
  if (c.tv || c.tk) tkClean(c); c.tks = 2;   // v4.97.0; tks: 1 = passos pagos a 1 ponto (v5.6.0), 2 = a TKPC pontos (v5.6.1)
  { const n0 = v => Math.max(0, Math.min(99999999, Math.floor(v) || 0));
    if (c.dl && typeof c.dl === 'object') c.dl = { w: n0(c.dl.w), l: n0(c.dl.l) }; else delete c.dl;                                          // duelos: vitórias e derrotas
    if (c.pk && typeof c.pk === 'object') c.pk = { k: n0(c.pk.k), d: n0(c.pk.d), p: n0(c.pk.p), bs: n0(c.pk.bs) }; else delete c.pk; }        // Arena PK: abates, mortes, pontos e maior sequência
  c.gm = c.gm ? 1 : 0; c.gmu = (Number(c.gmu) || 0) > Date.now() ? Number(c.gmu) : 0;
  { const dc = {}; if (c.dgc && typeof c.dgc === 'object') for (const d of DUNGEONS) { const n = Math.floor(c.dgc[d.id]); if (n > 0) dc[d.id] = Math.min(9999, n); } c.dgc = dc; c.tb = c.tb ? 1 : 0; if (!c.tb && brightProg(c).ok) c.tb = 1; if (typeof c.title !== 'string' || (c.title && !titleHave(c, c.title))) c.title = ''; }
  { const fr = []; if (Array.isArray(c.fr)) for (const n of c.fr) { if (typeof n === 'string') { const t = n.trim().slice(0, 16); if (t && !fr.some(x => x.toLowerCase() === t.toLowerCase())) fr.push(t); } if (fr.length >= 50) break; } c.fr = fr; }
  { const tx = {}; if (c.tix && typeof c.tix === 'object') for (const d of DUNGEONS) { const n = Math.floor(c.tix[d.id]); if (n > 0) tx[d.id] = Math.min(9999, n); }
    for (const id in tx) { while (tx[id] > 0) { const it = { k: 'tix', id, n: Math.min(99, tx[id]) }, n0 = it.n; if (!addItem(c.inv, it)) { tx[id] -= n0 - it.n; break; } tx[id] -= n0; } if (tx[id] <= 0) delete tx[id]; }   // v1.79: ingressos antigos vão para a mochila (o que não couber fica guardado e entra quando houver espaço)
    c.tix = tx; }
  if (!(c.run && typeof c.run === 'object' && DUNGEONS.some(d => d.id === c.run.id))) delete c.run;
  if ((c.v || 0) < R.VERSION) {
    c.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(c.level) || 1));
    // novo equilíbrio: os pontos de atributo são devolvidos conforme a NOVA regra (você redistribui)
    c.alloc = { str: 0, agi: 0, int: 0, vit: 0 }; c.pts = PTS_PER_LEVEL * (c.level - 1);
    c.xp = Math.max(0, Math.min(Math.floor(c.xp) || 0, xpNeed(c.level) - 1));
    c.gold = Math.max(0, Math.min(Math.floor(c.gold) || 0, GOLD_MAX));
    c.sk = c.sk.map(r => Math.max(0, Math.min(MAXRANK, Math.floor(r) || 0))); c.sp = Math.max(0, Math.min(c.level + 270, Math.floor(c.sp) || 0));
    for (const k of Object.keys(c.eq || {})) { c.eq[k] = cleanItem(c.eq[k]); if (c.eq[k] && (!validKey(k) || c.eq[k].slot !== keyBase(k))) c.eq[k] = null; }
    c.inv = c.inv.map(cleanItem);
    for (const id in c.quests) if (!QUESTS.some(q => q.id === id)) delete c.quests[id];
    c.v = R.VERSION; c._respec = true;
  }
  // v2.3.3: sem escudos — o equipado e os da mochila somem; espadas do Cavaleiro passam a ser "espada e escudo"
  if (c.eq && 'shield' in c.eq) delete c.eq.shield;
  if (Array.isArray(c.inv)) c.inv.forEach(dkFix); if (c.eq) for (const k in c.eq) dkFix(c.eq[k]);   // v3.5: conjunto Sombrio
  if (Array.isArray(c.inv)) c.inv = c.inv.map(x => (x && x.k === 'eq' && x.slot === 'shield') ? null : (x && x.k === 'eq' && x.slot === 'weapon' && x.cls === 'cavaleiro' && !(x.def > 0)) ? cleanItem(x) : x);
  if (c.eq && c.eq.weapon && c.eq.weapon.cls === 'cavaleiro' && !(c.eq.weapon.def > 0)) c.eq.weapon = cleanItem(c.eq.weapon);
  if (!c.evt || typeof c.evt !== 'object' || typeof c.evt.got !== 'object') c.evt = { got: {} };
  /* v4.61.0: o evento acabou em 25/12 e foi reaberto: quem perdeu os itens naquele dia pode pegar os pacotes de novo (quem ainda tem os itens, não) */
  if (evtOn() && c.evt.ed !== EVT.ed) { const t = it => it && it.k === 'eq' && it.bd && !it.bx && String(it.name || '').startsWith('🎄'); if (!Object.values(c.eq || {}).some(t) && !(c.inv || []).some(t)) c.evt.got = {}; c.evt.ed = EVT.ed; }
  // v1.86: capítulos da história muito abaixo do seu nível (e não iniciados) ficam marcados como vividos, sem recompensa
  if (c.quests && typeof c.quests === 'object') for (const q of MAINQ) { if (c.quests[q.id]) continue; if (q.act < 5 && q.need <= c.level - 4) c.quests[q.id] = { n: q.qty, done: true, sk: 1 }; else break; }   // v4.70.0: os atos VI a VIII são novos: ninguém pula
  { const ps = Array.isArray(c.pets) ? c.pets.slice(0, PET_EQ).map(x => x ? cleanItem(x) : null).map(x => x && x.k === 'pet' ? x : null) : []; while (ps.length < PET_EQ) ps.push(null); c.pets = ps;   // v1.80: mascotes
    c.pcf = cleanPcf(c.pcf); if (c.acf) c.acf = cleanPcf(c.acf); }
  { const q = c.mtq ? cleanItem(c.mtq) : null; c.mtq = q && q.k === 'mt' ? q : null; }
  { const q = c.wg ? cleanItem(c.wg) : null; c.wg = q && q.k === 'wg' ? q : null; c.wgh = c.wgh ? 1 : 0; const b = {}; if (c.wbk && typeof c.wbk === 'object') for (const k in c.wbk) if (MT[k] && c.wbk[k]) b[k] = 1; c.wbk = b; }   // v3.4: asa equipada, escondida e chefes da missão   // v2.2.9: montaria equipada
  { const z = c.fzq ? cleanItem(c.fzq) : null; c.fzq = z && z.k === 'fz' && !FZS[z.id].wv ? z : null; for (const [k, h] of [['wfq', 0], ['sfq', 1]]) { const w = c[k] ? cleanItem(c[k]) : null; if (w && w.k === 'fz' && fwOk(c, w, h)) c[k] = w; else delete c[k]; } if (c.fzh) c.fzh = 1; else delete c.fzh; if (c.fzc) c.fzc = [1, 2, 3].includes(c.fzc) ? c.fzc : 1; else delete c.fzc; c.dia = Math.max(0, Math.min(DIA_MAX, Math.floor(Number(c.dia)) || 0)); }   // v1.82: fantasia equipada e diamantes
  purgeExp(c);
  return c;
}
function migrateStash(st) { st = Array.isArray(st) ? st : []; st = st.slice(0, STASH_SIZE + XBAG_N).map(cleanItem); while (st.length < STASH_SIZE) st.push(null); return st; }   // v1.70: baú dobrado (80 espaços, em 2 abas)


/* ====================== EVENTO: BÔNUS DE BOAS-VINDAS, INAUGURAÇÃO E NATAL ======================
   Até 31/12/2026 23:59:59 (horário de Brasília) o NPC de eventos da Vila Aurora entrega um pacote de presentes a cada 10 níveis (10, 20 ... 100).
   Pacote = conjunto completo +8 do nível, épico, com atributos e 2 engastes com gemas. Vinculado ao personagem, vence no fim do evento. */
const EVT = { ed: 2, end: Date.UTC(2027, 0, 1, 2, 59, 59),   // v4.61.0: reaberto até 31/12/2026 23:59:59 (Brasília); ed = edição
  lvs: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] };
const evtOn = () => Date.now() <= EVT.end;
function evtPack(cls, L) {
  const C = CLASSES[cls], r = Math.max(1, Math.round(L / 3)), amp = schoolOf(cls) === 'M' ? 'a_ampm' : 'a_ampe';
  const slots = ['weapon', 'armor', 'helmet', 'boots', 'ring', 'ring', 'bracelet', 'bracelet', 'earring', 'earring'];
  return slots.map(sl => {
    const it = genItem(sl, L, 3, cls, cls, 2, undefined);
    it.plus = 8; it.bon = C.main === 'vit' ? { vit: r, str: r } : { [C.main]: r, vit: r };
    const g = sl === 'weapon' || sl === 'ring' ? 'w_cdmg' : sl === 'bracelet' ? 'a_lhpl' : sl === 'earring' ? 'a_lhpu' : amp;
    it.sl = 2; it.gm = [g, g]; it.bd = 1; it.exp = EVT.end; it.name = '🎄 ' + it.name;
    return it;
  });
}
/** Fim do evento: os itens vinculados vencem (somem da mochila e do equipamento). Devolve quantos sumiram. */
function purgeExp(c) {
  const now = Date.now(), gone = it => it && it.bd && now > (it.bx || EVT.end); let n = 0;   // v3.8.0: cada item vence na própria data
  for (const k in c.eq) if (gone(c.eq[k])) { c.eq[k] = null; n++; }
  if (gone(c.mtq)) { c.mtq = null; n++; }   // v4.2.0: montaria temporária
  if (Array.isArray(c.inv)) for (let i = 0; i < c.inv.length; i++) if (gone(c.inv[i])) { c.inv[i] = null; n++; }
  return n;
}
/* ====================== v3.8.0: CAÇA AOS BAÚS ======================
   A cada 2 horas (horas pares de Brasília) aparecem 6 baús no mapa antigo e 6 nas Terras Mortas, em lugares aleatórios.
   Baú do Tesouro: 5, 10 ou 20 milhões de ouro, ou 1 peça Sombria da classe com os melhores atributos e 3 gemas (vinculada, 7 dias).
   Baú Amaldiçoado: uma punição. v3.8.1: todos os baús são iguais (mesma cor) — só abrindo para saber. */
const HUNT = { every: 2 * 36e5, n: 6, pBad: .4, id0: 2000000, days: 7,
  gold: [[5e6, 45], [1e7, 30], [2e7, 15]], itemW: 10,
  pun: [{ k: 1, n: 'Golpe Amaldiçoado', d: 'Perde 80% da vida atual e fica 1 minuto sem poder usar poções de vida.', nohp: 60 },
        { k: 2, n: 'Veneno do Baú', d: 'Leva 250 de dano por segundo durante 20 segundos e não pode usar poções de vida nesse tempo.', dot: 250, sec: 20, nohp: 20 },
        { k: 3, n: 'Correntes do Baú', d: 'Por 30 segundos: sem montaria, sem voltar para a cidade (B) e andando devagar.', lock: 30 }] };
MT.hunt_box = Object.assign({}, MT.dg_chest, { n: 'Baú Misterioso', dg: false, hunt: 1, tint: '#ffd24a' });   // v3.8.1: um baú só; tesouro ou maldição fica no servidor
const HUNT_GEMS = { weapon: ['w_cdmg', 'w_cdmg', 'w_cdmg'], ring: ['w_cdmg', 'w_cdmg', 'w_crit'], earring: ['a_cmax', 'a_cmax', 'a_hp'] };
/** peça Sombria da classe no nível do personagem, melhores atributos e 3 gemas — vinculada, vence em 7 dias */
function huntItem(cls, lvl) {
  const sl = pick(['weapon', 'armor', 'helmet', 'boots', 'ring', 'bracelet', 'earring']), amp = schoolOf(cls) === 'M' ? 'a_ampm' : 'a_ampe';
  const it = shadowBest(sl, cls, Math.max(1, Math.min(MAX_LEVEL, lvl)), Math.floor(Math.random() * DKC.length));
  it.sl = 3; it.gm = (HUNT_GEMS[sl] || [amp, amp, amp]).slice(); it.bd = 1; it.bx = Date.now() + HUNT.days * 864e5; it.name = '⏳ ' + it.name;
  return cleanItem(it) || it;
}
function huntRoll() { const W = HUNT.gold.reduce((a, g) => a + g[1], 0) + HUNT.itemW; let r = Math.random() * W; for (const g of HUNT.gold) { if (r < g[1]) return { gold: g[0] }; r -= g[1]; } return { item: 1 }; }
/* ====================== AÇÕES DE ECONOMIA ======================
   sess = { c: personagem, stash: baú da conta }; m = ação {t, ...}; ctx = { near(npc)->bool, now }.
   Devolve { ok, out:[{toast|log|sfx|lvl|heal}], spawn:[{item,life}] } e altera sess diretamente.
   O servidor chama isto para cada pedido do jogador; o modo offline chama o mesmo código. */
/** Junta pilhas e ordena uma lista de itens (mochila ou baú): equipamentos (por peça, classe, raridade, nível, aprimoramento), poções e materiais; sem buracos. */
function organizeList(list, cls) {
  const eq = [], rest = [], pots = {}, mats = {}, tixs = {}, tm = {}, ORD = ['weapon', 'armor', 'helmet', 'boots', 'ring', 'bracelet', 'earring', 'shield', 'cape'];
  for (const it of list) { if (!it) continue; if (it.k === 'eq') eq.push(it); else if (it.k === 'pot' || it.k === 'mat' || it.k === 'tix') { const g = it.k === 'pot' ? pots : it.k === 'tix' ? tixs : mats; g[it.id] = (g[it.id] || 0) + it.n; tm[it.k + it.id] = it; } else rest.push(it); }
  const foreign = it => Number(!!(it.cls && it.cls !== cls));
  eq.sort((a, b) => ORD.indexOf(a.slot) - ORD.indexOf(b.slot) || foreign(a) - foreign(b) || String(a.cls || '').localeCompare(String(b.cls || '')) || b.rar - a.rar || b.ilvl - a.ilvl || (b.plus || 0) - (a.plus || 0) || String(a.name).localeCompare(String(b.name)));
  const o = [...eq];
  const stacks = (g, k, ids) => { for (const id of ids) { let n = g[id]; while (n > 0) { const q = Math.min(99, n); o.push({ ...tm[k + id], n: q }); n -= q; } } };
  stacks(pots, 'pot', Object.keys(pots).sort()); stacks(tixs, 'tix', Object.keys(tixs).sort()); stacks(mats, 'mat', Object.keys(mats).sort((a, b) => String(MATS[a].n).localeCompare(String(MATS[b].n)))); o.push(...rest);
  while (o.length < list.length) o.push(null); list.splice(0, list.length, ...o.slice(0, list.length));
}
/* ---------- QUEBRAR ITEM ---------- */
let _brk = null;
function brkRecipe(it) {   // receita que produz esse tipo de item (slot + nível + raridade; arma ignora classe)
  if (!_brk) { _brk = {}; for (const r of RECIPES) { try { const o = r.out('guerreiro'); if (o && o.k === 'eq') _brk[o.slot + '|' + o.ilvl + '|' + o.rar] = r; } catch (e) {} } }
  return _brk[it.slot + '|' + it.ilvl + '|' + it.rar] || null;
}
const BRK_BR = [{ to: 30, m: ['ferro', 'couro', 'osso'], r: 'essencia' }, { to: 68, m: ['ferrao', 'linho', 'veneno'], r: 'cristalsol' }, { to: 99, m: ['pelepolar', 'runabar', 'ossogelo'], r: 'fiocristal' }, { to: 9999, m: ['escamamagma', 'ferraobs', 'nucleolava'], r: 'chamaeterna' }];   // v2.3.9: itens de Vulcânia viram materiais de Vulcânia
/** O que sai ao quebrar: lista [{k:'mat',id,n}] já somada. src: 'receita' | 'estimado' */
function breakReturn(it) {
  const acc = {}, add = (id, n) => { if (n > 0 && MATS[id]) acc[id] = (acc[id] || 0) + n; };
  const rc = brkRecipe(it);
  if (rc) { for (const id in rc.ing) add(id, rc.ing[id]); }
  else if (it.mo && MT[it.mo] && Object.keys(MT[it.mo].mats || {}).some(id => id !== 'ferro' && id !== 'essencia' && MATS[id])) {
    /* v1.70: os materiais de criação que antes caíam do monstro agora saem ao quebrar os equipamentos que ele deixa (mais raridade = mais material) */
    Object.keys(MT[it.mo].mats).filter(id => id !== 'ferro' && id !== 'essencia' && MATS[id]).forEach((id, i) => add(id, i ? 1 + it.rar : 2 + it.rar * 2));
  }
  else {
    const b = BRK_BR.find(x => it.ilvl < x.to), base = (it.ilvl * 5 + 5) * (1 + it.rar * 1.1) * .5 * .38;
    add(b.m[0], Math.max(1, Math.round(base * .6 / MATS[b.m[0]].v)));
    add(b.m[1], Math.max(1, Math.round(base * .4 / MATS[b.m[1]].v)));
    if (it.rar >= 2) add(b.r, it.rar - 1);
    if (it.rar >= 3) add(b.m[2], 1);
  }
  if (camOk(it) && it.rar === 3) add('pcaminho', 1);   // v5.2.0
  for (const g of (it.gm || [])) if (g && GEMD[g] && MATS['g_' + g]) add('g_' + g, 1);   // gemas engastadas voltam como pergaminho
  let fe = 0, es = 0;
  for (let p = 0; p < (it.plus || 0); p++) { const u = upCost({ plus: p }); fe += u.ferro; es += u.essencia; }
  if (it.plus > 0) { add('ferro', Math.max(1, Math.floor(fe / 2))); add('essencia', Math.floor(es / 2)); }   // 50% do material de aprimoramento
  return Object.keys(acc).map(id => ({ k: 'mat', id, n: Math.min(99, acc[id]) }));
}
const TUT_ITEM = 6, TUT_END = 9;
function act(sess, m, ctx) {
  const c = sess.c, stash = sess.stash, out = [], spawn = [];
  const T = s => out.push({ toast: s }), L = s => out.push({ log: s }), L2 = L, F = s => out.push({ sfx: s });
  if (c.gm) c.gold = GM_GOLD;   // GM: dinheiro infinito
  armasDe(c);   // v6.6.1: arma comprada, achada ou recebida ganha o nome da classe
  const fail = s => { if (s) T(s); if (c.gm) c.gold = GM_GOLD; return { ok: false, out, spawn }; };
  const done = () => { if (c.gm) c.gold = GM_GOLD; chkTitles(c, out); return { ok: true, out, spawn }; };
  const intIn = (v, a, b) => Number.isInteger(v) && v >= a && v < b;
  const colOf = it => it.k === 'eq' ? RAR[it.rar].c : '#fff';
  const npcFor = tab => { const n = npcById(m.npc); if (!n || !n.tabs.includes(tab)) return null; if (ctx && ctx.near && !ctx.near(n)) return null; return n; };
  const t = m && m.t;
  { const pn = purgeExp(c); if (pn) L('<span style="color:#ff9a6a">⏳ ' + pn + ' item(ns) com validade venceram e sumiram.</span>'); }
  const DW = ev => { const o = dwEv(c, ev); if (o.length) out.push(...o); };

  if (t === 'break') {
    /* v1.70: quebrar não precisa mais de ferreiro — pode ser feito direto pela mochila */
    const ii = Array.isArray(m.inv) ? [...new Set(m.inv)].filter(i => intIn(i, 0, c.inv.length)) : [];
    const si = Array.isArray(m.st) ? [...new Set(m.st)].filter(i => intIn(i, 0, stash.length)) : [];
    const inv2 = c.inv.map(x => x && { ...x }), ret = [], rm = [];
    if (ii.some(i => c.inv[i] && c.inv[i].bd)) return fail('🎄 Itens do evento não podem ser quebrados.');
    for (const i of ii) { const it = c.inv[i]; if (it && it.k === 'eq') { rm.push(['i', i]); ret.push(...breakReturn(it)); } }
    for (const i of si) { const it = stash[i]; if (it && it.k === 'eq') { rm.push(['s', i]); ret.push(...breakReturn(it)); } }
    if (!rm.length) return fail('Nenhum equipamento válido selecionado (só mochila e baú).');
    if (rm.length > 300) return fail('Itens demais de uma vez.');
    for (const [w, i] of rm) if (w === 'i') inv2[i] = null;
    const tot = {}; for (const r of ret) tot[r.id] = (tot[r.id] || 0) + r.n;
    for (const id in tot) { let n = tot[id]; while (n > 0) { const q = Math.min(99, n); if (!addItem(inv2, { k: 'mat', id, n: q })) return fail('Mochila cheia: libere espaço para os materiais.'); n -= q; } }
    for (let i = 0; i < c.inv.length; i++) c.inv[i] = inv2[i];
    for (const [w, i] of rm) if (w === 's') stash[i] = null;
    const txt = Object.keys(tot).map(id => `${MATS[id].i} ${MATS[id].n} ×${tot[id]}`).join(', ');
    L(`🔨 Você quebrou <b>${rm.length}</b> item(ns) e recebeu: ${txt}.`); T('Quebrado: ' + rm.length + ' item(ns)'); F('forge');
    return done();
  }
  if (t === 'evclaim') {
    if (!npcFor('evento')) return fail('Chegue perto do NPC de eventos.');
    if (!evtOn()) return fail('O evento terminou.');
    const L = Number(m.lv); if (!EVT.lvs.includes(L)) return fail();
    if (c.level < L) return fail('Você precisa estar no nível ' + L + ' para pegar este pacote.');
    if (!c.evt || typeof c.evt !== 'object' || typeof c.evt.got !== 'object') c.evt = { got: {} };
    if (c.evt.got[L]) return fail('Você já pegou este pacote.');
    const pack = evtPack(c.cls, L), inv2 = c.inv.map(x => x && { ...x });
    for (const it of pack) if (!addItem(inv2, it)) return fail('Mochila cheia: libere pelo menos ' + pack.length + ' espaços para o pacote.');
    for (const it of pack) addItem(c.inv, it);
    c.evt.got[L] = 1; F('upOk'); T('🎁 Pacote do nível ' + L + ' recebido!');
    L2('<span style="color:#ffd27a">🎁 Você recebeu o <b>Pacote de Presente do nível ' + L + '</b> (' + pack.length + ' itens +8 com engastes). Vencem em 31/12/2026 às 23:59.</span>');
    return done();
  }
  if (t === 'equip') {
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it || it.k !== 'eq') return fail();
    if (c.level < it.req) return fail('Nível ' + it.req + ' necessário');
    if (it.xc && it.xc !== c.cls) return fail('Item exclusivo da classe ' + CLASSES[it.xc].n);   // v5.2.0
    if (it.cls && it.cls !== wcOf(c.cls)) return fail('Item de outra classe');
    if (it.slot === 'cape' && it.cs !== capeKind(c.cls)) return fail((it.cs === 'm' ? 'Estola azul' : it.cs === 'a' ? 'Manto encapuzado' : 'Capa vermelha') + ': só para ' + CAPEWHO[it.cs]);
    const key = eqKey(c, it, m.key); const old = c.eq[key]; c.eq[key] = it; c.inv[m.i] = old || null; F('equip'); T('Equipado: ' + nm(it)); return done();
  }
  if (t === 'unequip') {
    const it = validKey(String(m.slot)) && c.eq[m.slot]; if (!it) return fail();
    const j = c.inv.indexOf(null); if (j < 0) return fail('Mochila cheia!'); c.inv[j] = it; c.eq[m.slot] = null; return done();
  }
  if (t === 'stat') { if (!STN[m.k] || c.pts <= 0) return fail(); c.alloc[m.k]++; c.pts--; F('ui'); return done(); }
  if (t === 'of') return ofAct(c, m, { T, L, F, fail, done, out, near: id => { const n = npcById(id); return !!n && (!ctx || !ctx.near || ctx.near(n)); }, xp: v => { if (v > 0 && gainXp(c, v)) out.push({ lvl: c.level }); } });   // v4.67.0: Guildas de Ofício
  if (t === 'an') return anAct(c, m, { T, L, F, fail, done, out });   // v4.71.0: Ano Novo
  if (t === 'title') { const id = String(m.id || ''); if (id && !titleHave(c, id)) return fail('Título bloqueado'); c.title = id; return done(); }
  if (t === 'bar') { if (!Array.isArray(m.bar) || m.bar.length !== 16) return fail(); c.bar = cleanBar(m.bar); return done(); }
  if (t === 'skup') {
    if (!intIn(m.i, 0, SK_MAX)) return fail(); const s = CLASSES[c.cls].skills[m.i]; if (!s) return fail(); const r = c.sk[m.i] || 0; if (r >= MAXRANK) return fail();
    if (c.level < s.lv) return fail('Nível ' + s.lv + ' necessário');
    const cost = skCost(r); if (c.sp < cost) return fail('Pontos de habilidade insuficientes');
    c.sp -= cost; c.sk[m.i] = r + 1; if (!r) { c.bar = cleanBar(c.bar); if (!c.bar.includes(m.i)) { const e = c.bar.indexOf(-1); if (e >= 0) c.bar[e] = m.i; } } F('learn'); T((r ? '⬆️ ' : '📖 ') + s.n + ' — Rank ' + (r + 1));
    L(`<span style="color:#ffe28a">${s.i} ${s.n} ${r ? 'melhorada para' : 'aprendida —'} rank ${r + 1}</span>`); return done();
  }
  if (t === 'pot') {
    const kind = m.kind; if (!POTS[kind]) return fail(); const now = (ctx && ctx.now) || 0;
    if (now && sess.potAt && now < sess.potAt + ((ctx && ctx.potCd) || 2500)) return fail();
    if (kind[0] === 'h' && sess.noHpUntil && Date.now() < sess.noHpUntil) return fail('🧰 Maldição do baú: você não pode usar poções de vida agora.');   // v3.8.0
    const idx = c.inv.findIndex(s => s && s.k === 'pot' && s.id === kind); if (idx < 0) return fail('Sem ' + POTS[kind].n);
    const s = c.inv[idx]; s.n--; if (s.n <= 0) c.inv[idx] = null; if (now) sess.potAt = now; out.push({ heal: kind }); DW('pot'); return done();
  }
  if (t === 'dropi') {
    if (!intIn(m.i, 0, c.inv.length) || !c.inv[m.i]) return fail(); const it = c.inv[m.i]; if (it.bd) return fail('🎄 Itens do evento são vinculados: não podem ser derrubados.'); c.inv[m.i] = null; spawn.push({ item: it, life: 30000 });
    L(`Você largou <b style="color:${colOf(it)}">${nm(it)}${it.n > 1 ? ' ×' + it.n : ''}</b> no chão — some em 30 s (E para pegar de volta).`); return done();
  }
  if (t === 'fadd') {
    const nm = String(m.name || '').trim().slice(0, 16); if (!nm) return fail();
    c.fr = Array.isArray(c.fr) ? c.fr : []; const k = nm.toLowerCase();
    if (k === String(c.name || '').toLowerCase()) return fail('Você não pode adicionar a si mesmo');
    if (c.fr.some(x => String(x).toLowerCase() === k)) return fail(nm + ' já está na sua lista');
    if (c.fr.length >= 50) return fail('Lista de amigos cheia (50)');
    c.fr.push(nm); T('🤝 ' + nm + ' adicionado aos amigos'); F('ui'); return done();
  }
  if (t === 'fdel') { const k = String(m.name || '').toLowerCase(); c.fr = (Array.isArray(c.fr) ? c.fr : []).filter(x => String(x).toLowerCase() !== k); T('Amigo removido'); return done(); }
  if (t === 'org') { organizeList(c.inv, c.cls); T('🧹 Mochila organizada'); return done(); }
  if (t === 'orgs') { if (!npcFor('bau')) return fail('Chegue perto do Baú.'); organizeList(stash, c.cls); T('🧹 Baú organizado'); return done(); }
  if (t === 'sell' || t === 'sellmany') {
    if (!npcFor('vender')) return fail('Chegue perto de um comerciante.');
    const idx = t === 'sell' ? [m.i] : (Array.isArray(m.idx) ? [...new Set(m.idx)] : []);
    const sN = npcById(m.npc), sK = !sN.tabs.includes('oficio') ? 1 : sN.of ? ofSell(c, sN.of) : Math.max(...Object.keys(OFG).map(g => ofSell(c, g)));   // v4.67.0: a guilda paga mais conforme o rank
    let total = 0, n = 0;
    for (const i of idx) { if (!intIn(i, 0, c.inv.length) || !c.inv[i] || c.inv[i].k === 'fz' || c.inv[i].k === 'mt') continue; const it = c.inv[i], q = (t === 'sell' && !m.all && it.n > 1) ? 1 : (it.n || 1);
      total += Math.round(sellPrice(it) * sK) * q; n++; if (t === 'sell' && !m.all && it.n > 1) it.n--; else c.inv[i] = null; }
    if (!n) return fail('Nada para vender.'); c.gold += total; F('coin');
    if (t === 'sellmany') { L(`💰 Você vendeu <b>${n}</b> item(ns) por <b style="color:#ffe28a">${total}</b> ouro.`); T('Vendido: ' + n + ' item(ns) por ' + total + ' 💰'); }
    return done();
  }
  if (t === 'buy') {
    if (!npcFor('comprar')) return fail('Chegue perto de um comerciante.');
    const sh = (SHOPS[npcById(m.npc).shop || 'aurora'] || []).find(x => x.id === m.id); if (!sh) return fail();
    if (sh.f && !sh.f(c)) return fail();
    const cost = c.gm ? 0 : sh.c(c); if (c.gold < cost) return fail('Ouro insuficiente');   // GM compra de graça
    const it = sh.mk(c); if (!canAdd(c.inv, it)) return fail('Mochila cheia!'); c.gold -= cost; addItem(c.inv, it); F('coin');
    if (sh.box) { T('Você abriu: ' + nm(it)); L(`🎁 A caixa continha <b style="color:${colOf(it)}">${nm(it)}</b>`); if (it.rar >= 2) F('rare'); } return done();
  }
  if (t === 'buypet') {                                                   // v1.80: Criadora de Mascotes (GM: grátis)
    if (!npcFor('mascotes')) return fail('Chegue perto da Criadora de Mascotes.');
    const P = PETS[m.id]; if (!P) return fail(); const cost = c.gm ? 0 : P.price;
    if (c.gold < cost) return fail('Ouro insuficiente.');
    if (!addItem(c.inv, newPet(m.id))) return fail('Mochila cheia: libere um espaço para o mascote.');
    c.gold -= cost; F('coin'); T('🐾 Novo mascote: ' + P.n);
    L(`<span style="color:${PRAR[P.rar].c}">🐾 Você adotou <b>${P.n}</b> (${PRAR[P.rar].n})! Equipe na janela de Mascotes (tecla P).</span>`); return done();
  }
  if (t === 'peteq') {                                                    // equipa um mascote da mochila (máx. 2)
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it || it.k !== 'pet') return fail('Escolha um mascote.');
    c.pets = Array.isArray(c.pets) ? c.pets : [null, null];
    let sI = intIn(m.s, 0, PET_EQ) ? m.s : c.pets.findIndex(x => !x); if (sI < 0) return fail('Você já tem 2 mascotes: desequipe um primeiro.');
    const old = c.pets[sI]; c.pets[sI] = it; c.inv[m.i] = old || null; T('🐾 ' + nm(it) + ' está com você!'); return done();
  }
  if (t === 'petun') {
    c.pets = Array.isArray(c.pets) ? c.pets : [null, null]; if (!intIn(m.s, 0, PET_EQ) || !c.pets[m.s]) return fail();
    if (!addItem(c.inv, c.pets[m.s])) return fail('Mochila cheia!'); T('🐾 ' + nm(c.pets[m.s]) + ' voltou para a mochila'); c.pets[m.s] = null; return done();
  }
  if (t === 'split') {                                                    // v1.81: separa parte de uma pilha (Ctrl + clique na mochila)
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; const n = Math.floor(Number(m.n));
    if (!it || !STK(it.k) || !(it.n > 1)) return fail('Só dá para separar pilhas.'); if (!(n >= 1 && n < it.n)) return fail('Quantidade inválida.');
    const j = c.inv.indexOf(null); if (j < 0) return fail('Mochila cheia: libere um espaço para separar.');
    it.n -= n; c.inv[j] = { ...it, n }; T('✂️ Pilha separada: ' + n + ' / ' + it.n); return done();
  }
  if (t === 'petcfg') { c.pcf = cleanPcf(m.cfg); return done(); }
  if (t === 'acfg') { c.acf = cleanPcf(m.cfg); return done(); }
  if (t === 'eqhide') { if (m.v) c.eqh = 1; else delete c.eqh; T(m.v ? '🔒 Seu equipamento está escondido dos outros jogadores.' : '👁️ Os outros jogadores podem ver seu equipamento.'); return done(); }   // v4.5.0   // v3.9.1: o que o personagem pega ao passar por cima
  if (t === 'gold2dia') {                                                 // v2.3.4: troca de ouro por diamantes (o servidor confere tudo)
    const n = m.n; if (!Number.isInteger(n) || n < 1 || n > DIA_XMAX) return fail('Quantidade inválida.');
    const cost = n * DIA_GOLD; if (!((c.gold || 0) >= cost)) return fail('💰 Ouro insuficiente: ' + n + ' 💎 custam ' + cost.toLocaleString('pt-BR') + ' de ouro.');
    if ((c.dia || 0) + n > DIA_MAX) return fail('💎 Limite de diamantes atingido.');
    c.gold -= cost; c.dia = (c.dia || 0) + n; F('coin'); T('💎 +' + n + ' diamante' + (n > 1 ? 's' : ''));
    L(`<span style="color:#7fd8ff">💱 Você trocou 💰 <b>${cost.toLocaleString('pt-BR')}</b> de ouro por 💎 <b>${n}</b> diamante${n > 1 ? 's' : ''}.</span>`); return done();
  }
  if (t === 'buyfz') {                                                    // v1.82: loja de fantasias (diamantes; GM grátis)
    const Z = FZS[m.id]; if (!Z) return fail(); if (Z.gm && !c.gm) return fail('Essa fantasia ainda não está disponível.'); const cost = c.gm ? 0 : fzPrice(m.id);
    if ((c.dia || 0) < cost) return fail('💎 Diamantes insuficientes.');
    if (!addItem(c.inv, newFz(m.id))) return fail('Mochila cheia: libere um espaço para a fantasia.');
    c.dia = (c.dia || 0) - cost; F('coin'); T('🎭 Nova fantasia: ' + Z.n);
    L(`<span style="color:${PRAR[Z.rar].c}">🎭 Você comprou a fantasia <b>${Z.n}</b> (${PRAR[Z.rar].n})${cost ? ' por 💎 ' + cost : ''}! Vista na janela 💎 Fantasias (tecla J).</span>`); return done();
  }
  if (t === 'fzeq') {                                                     // veste uma fantasia da mochila (só 1; a anterior volta para o mesmo espaço)
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it || it.k !== 'fz' || !FZS[it.id]) return fail('Escolha uma fantasia.');
    if (FZS[it.id].wv) { const Z = FZS[it.id], k = Z.sh ? 'sfq' : 'wfq'; if (!Z.cl.includes(wfCls(c.cls))) return fail('Essa fantasia é de outra classe: ' + Z.cl.map(x => CLASSES[x].n).join(', ')); const o2 = c[k] || null; c[k] = newFz(it.id); c.inv[m.i] = o2; T(Z.i + ' Visual da arma: ' + Z.n); return done(); }
    const old = c.fzq || null; c.fzq = newFz(it.id); c.inv[m.i] = old; T('🎭 Vestindo: ' + FZS[it.id].n); return done();
  }
  if (t === 'fwun') { const k = m.s ? 'sfq' : 'wfq'; if (!c[k]) return fail(); if (!addItem(c.inv, c[k])) return fail('Mochila cheia!'); T('⚔️ Fantasia de arma guardada na mochila'); delete c[k]; return done(); }
  if (t === 'fzun') {
    if (!c.fzq) return fail(); if (!addItem(c.inv, c.fzq)) return fail('Mochila cheia!'); T('🎭 Fantasia guardada na mochila'); c.fzq = null; return done();
  }
  if (t === 'buymt') {                                                    // v2.2.9: loja de montarias (diamantes; GM grátis)
    const Z = MTS[m.id]; if (!Z || Z.off || Z.gm && !c.gm) return fail('Essa montaria ainda não está à venda.'); const cost = c.gm ? 0 : mtPrice(m.id);
    if ((c.mtq && c.mtq.id === m.id) || c.inv.some(x => x && x.k === 'mt' && x.id === m.id)) return fail('Você já tem essa montaria.');
    if ((c.dia || 0) < cost) return fail('💎 Diamantes insuficientes.');
    if (!addItem(c.inv, newMt(m.id))) return fail('Mochila cheia: libere um espaço para a montaria.');
    c.dia = (c.dia || 0) - cost; F('coin'); T('🐎 Nova montaria: ' + Z.n);
    L(`<span style="color:${PRAR[Z.rar].c}">🐎 Você comprou a montaria <b>${Z.n}</b> (${PRAR[Z.rar].n})${cost ? ' por 💎 ' + cost : ''}! Equipe na janela 💎 (aba 🐎 Montaria) e chame com o botão 🐎.</span>`); return done();
  }
  if (t === 'mteq') {                                                     // equipa uma montaria da mochila (só 1; a anterior volta para o mesmo espaço)
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it || it.k !== 'mt' || !MTS[it.id]) return fail('Escolha uma montaria.');
    const old = c.mtq || null; c.mtq = cleanItem(it); c.inv[m.i] = old; T('🐎 Montaria equipada: ' + MTS[it.id].n); return done();
  }
  if (t === 'mtun') {
    if (!c.mtq) return fail(); if (!addItem(c.inv, c.mtq)) return fail('Mochila cheia!'); T('🐎 Montaria guardada na mochila'); c.mtq = null; return done();
  }
  if (t === 'buydye') {                                                   // v3.5: Tintas do conjunto Sombrio (ferreiro)
    if (!npcFor('tintas')) return fail('Chegue perto do Ferreiro.');
    const id = Number(m.id); if (!intIn(id, 0, DKC.length)) return fail(); const it = { k: 'mat', id: 'tinta' + id, n: 1 };
    const cost = c.gm ? 0 : DYE_PRICE; if (c.gold < cost) return fail('Ouro insuficiente.');
    if (!addItem(c.inv, it)) return fail('Mochila cheia: libere um espaço.'); c.gold -= cost; F('coin'); T('🎨 ' + DKC[id].t + ' comprada');
    L(`<span style="color:${DKC[id].g}">🎨 Você comprou <b>${DKC[id].t}</b>. Clique nela na mochila e depois no item Sombrio que quer pintar.</span>`); return done();
  }
  if (t === 'dye') {
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const d = c.inv[m.i]; const D = d && d.k === 'mat' && MATS[d.id]; if (!D || D.dye == null) return fail('Escolha uma tinta.');
    const ref = String(m.ref || ''); let it = null;
    if (ref.startsWith('eq:')) it = validKey(ref.slice(3)) && c.eq[ref.slice(3)]; else if (ref.startsWith('inv:')) { const i = +ref.slice(4); it = intIn(i, 0, c.inv.length) ? c.inv[i] : null; }
    if (!isDk(it)) return fail('A tinta só funciona nos itens do conjunto Sombrio.');
    if ((it.dc | 0) === D.dye) return fail('Esse item já tem os detalhes ' + DKC[D.dye].p + '.');
    it.dc = D.dye; d.n--; if (d.n <= 0) c.inv[m.i] = null; F('forge'); T('🎨 Detalhes ' + DKC[D.dye].p + ': ' + it.name);
    L(`<span style="color:${DKC[D.dye].g}">🎨 <b>${it.name}</b> agora tem os detalhes ${DKC[D.dye].p}.</span>`); return done();
  }
  if (t === 'buywg') {                                                    // v3.4: Vendedor de Asas (ouro; GM grátis)
    if (!npcFor('asas')) return fail('Chegue perto do Vendedor de Asas.');
    const W = WINGS[m.id]; if (!W || W.gm && !c.gm) return fail(); if (!wgUnlocked(c)) return fail('🪽 Complete a missão Caçador de Lendas: derrote todos os chefes de spot do mundo.');
    if ((c.wg && c.wg.id === m.id) || c.inv.some(x => x && x.k === 'wg' && x.id === m.id)) return fail('Você já tem essas asas.');
    const cost = c.gm ? 0 : W.price; if (c.gold < cost) return fail('Ouro insuficiente.');
    if (!addItem(c.inv, newWg(m.id))) return fail('Mochila cheia: libere um espaço.'); c.gold -= cost; F('rare'); T('🪽 ' + W.n + '!');
    L(`<span style="color:${PRAR[W.rar].c}">🪽 Você comprou <b>${W.n}</b> (${PRAR[W.rar].n}). Clique nelas na mochila para equipar.</span>`); return done();
  }
  if (t === 'wgeq') {
    if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it || it.k !== 'wg' || !WINGS[it.id]) return fail('Escolha umas asas.');
    const old = c.wg || null; c.wg = it; c.inv[m.i] = old; T('🪽 Asas equipadas: ' + WINGS[it.id].n); return done();
  }
  if (t === 'wgun') { if (!c.wg) return fail(); if (!addItem(c.inv, c.wg)) return fail('Mochila cheia!'); T('🪽 Asas guardadas na mochila'); c.wg = null; return done(); }
  if (t === 'fzhide') { if (c.fzh) delete c.fzh; else c.fzh = 1; T(c.fzh ? '🎭 Fantasia escondida (continua vestida)' : '🎭 Fantasia visível de novo'); return done(); }   // v3.6.9
  if (t === 'fzhead' && c.fzq && (FZS[c.fzq.id] || {}).cab) {   // v4.86.0: cabeça em duas partes (caveira e coroa): 0 = as duas, 1 = nenhuma, 2 = só a coroa (seu rosto e cabelo), 3 = só a caveira
    const v = [0, 1, 2, 3].includes(m.v) ? m.v : ({ 0: 2, 2: 3, 3: 1, 1: 0 })[c.fzc | 0]; if (v) c.fzc = v; else delete c.fzc; T(['💀👑 Caveira e coroa de fogo', '🙂 Caveira e coroa escondidas', '👑 Só a coroa de fogo (com o seu rosto e cabelo)', '💀 Só a caveira'][v]); return done(); }
  if (t === 'fzhead') { if (c.fzc) delete c.fzc; else c.fzc = 1; T(c.fzc ? '🎩 Parte da cabeça da fantasia escondida (mostra o seu cabelo)' : '🎩 Parte da cabeça da fantasia visível de novo'); return done(); }   // v4.13.3
  if (t === 'wghide') { c.wgh = c.wgh ? 0 : 1; T(c.wgh ? '🪽 Asas escondidas (os bônus continuam)' : '🪽 Asas visíveis'); return done(); }
  if (t === 'buyticket') {
    const n = npcFor('dungeon'); if (!n) return fail('Chegue perto do Guardião das Criptas.');
    const dg = DUNGEONS.find(x => x.id === m.id); if (!dg) return fail();
    const sr = dg.sellReg || dg.reg || 300; if (sr !== regOf(n.x, n.z)) return fail('Esse ingresso é vendido em ' + REGN[sr] + '.');
    if (c.level < dg.minLevel) return fail('Nível ' + dg.minLevel + ' necessário.');
    if (c.gold < dg.price) return fail('Ouro insuficiente');
    if (!addItem(c.inv, { k: 'tix', id: dg.id, n: 1 })) return fail('Mochila cheia: libere um espaço para o ingresso.');   // v1.79: o ingresso vai para a mochila (pilha de até 99)
    c.gold -= dg.price; F('coin'); T('🎟️ Ingresso comprado: ' + dg.name);
    L(`🎟️ Você comprou um ingresso para <b style="color:#ffd27a">${dg.name}</b>. ${dg.reg === -900 ? 'A entrada fica na Cidade das Máquinas (zona PK!).' : 'Vá até a entrada do calabouço e fale com o portal.'}`); return done();
  }
  if (t === 'craft') {
    const sm = npcFor('forja'); if (!sm) return fail('Chegue perto do Ferreiro.');
    const r = RECIPES.find(x => x.id === m.id); if (!r || (r.cls && r.cls !== wcOf(c.cls)) || (r.at || 'ferreiro') !== sm.id) return fail();
    if (!Object.keys(r.ing).every(k => have(c, k) >= r.ing[k]) || c.gold < r.gold) return fail('Materiais ou ouro insuficientes');
    const o = r.out(c.cls); if (!canAdd(c.inv, o)) return fail('Mochila cheia!');
    for (const k in r.ing) take(c, k, r.ing[k]); c.gold -= r.gold; addItem(c.inv, o); F('forge'); T('Forjado: ' + nm(o) + (o.n > 1 ? ' ×' + o.n : ''));
    L(`🔨 Você forjou <b style="color:${colOf(o)}">${nm(o)}</b>`); DW('craft'); return done();
  }
  if (t === 'up') {
    if (!npcFor('aprimorar')) return fail('Chegue perto do Ferreiro.');
    const ref = String(m.ref || ''); let it = null;
    if (ref.startsWith('eq:')) it = validKey(ref.slice(3)) && c.eq[ref.slice(3)]; else if (ref.startsWith('inv:')) { const i = +ref.slice(4); it = intIn(i, 0, c.inv.length) ? c.inv[i] : null; }
    if (!it || it.k !== 'eq') return fail(); if (it.slot === 'cape') return fail('Capas não podem ser aprimoradas — elas brilham junto com a armadura.'); if ((it.plus || 0) >= MAXPLUS) return fail(); const k = upCost(it);
    if (have(c, 'ferro') < k.ferro || have(c, 'essencia') < k.essencia || c.gold < k.gold) return fail('Materiais ou ouro insuficientes');
    take(c, 'ferro', k.ferro); if (k.essencia) take(c, 'essencia', k.essencia); c.gold -= k.gold; const p = it.plus || 0;
    if (Math.random() < upRate(p)) { F('upOk'); it.plus = p + 1; T('✨ Sucesso! ' + nm(it)); L(`<span style="color:#6fdc7f">⬆️ ${it.name} aprimorado para +${it.plus}!</span>`); }
    else { F('upFail'); if (p >= 5) { it.plus = p - 1; T('💥 Falhou! O item perdeu 1 nível'); L(`<span style="color:#ff6b6b">💥 Falha no aprimoramento! ${it.name} caiu para +${it.plus}.</span>`); } else { T('Falhou, mas o item está intacto'); L('<span style="color:#ffb86b">Falha no aprimoramento (item intacto).</span>'); } }
    DW('enh'); return done();
  }
  if (t === 'dep' || t === 'wd') {
    if (!npcFor('bau')) return fail('Chegue perto do Baú.');
    if (t === 'dep') { if (!intIn(m.i, 0, c.inv.length)) return fail(); const it = c.inv[m.i]; if (!it) return fail(); if (it.bd) return fail('🎄 Itens do evento são vinculados: não podem ir para o baú.'); if (!canAdd(stash, it)) return fail('Baú cheio!'); c.inv[m.i] = null; if (!addItem(stash, it)) { c.inv[m.i] = it; return fail('Baú cheio!'); } return done(); }
    if (!intIn(m.i, 0, stash.length)) return fail(); const it = stash[m.i]; if (!it) return fail(); stash[m.i] = null; if (!addItem(c.inv, it)) { stash[m.i] = it; return fail('Mochila cheia!'); } return done();
  }
  if (t === 'rcs' || t === 'rcx' || t === 'ibau' || t === 'msg' || t === 'msd') { const r = skyAct(c, m, ctx, out, spawn); return r === true ? done() : fail(typeof r === 'string' ? r : ''); }   // v4.9: céu
  if (t === 'qn') {   // v4.70.0: entregas (missões da mensageira Nina): fale com cada destinatário
    const n = npcById(m.npc); if (!n || (ctx && ctx.near && !ctx.near(n))) return fail('Chegue perto do NPC.'); let ok = 0;
    for (const q of QUESTS) { if (!q.via || !q.via.includes(n.id)) continue; const st = c.quests[q.id]; if (!st || st.done) continue; st.v = st.v || {}; if (st.v[n.id]) continue; st.v[n.id] = 1; ok = 1; st.n = q.via.filter(i => st.v[i]).length;
      if (st.n >= q.qty) { F('questDone'); T('Missão concluída: ' + q.t); L(`<span style="color:#6fdc7f">📜 Missão "${q.t}" pronta! Fale com ${npcById(q.npc).name}.</span>`); } else { F('questAccept'); T('✉️ Entrega feita'); } }
    return ok ? done() : fail(); }
  if (t === 'qa' || t === 'qt') {
    const q = QUESTS.find(x => x.id === m.id); if (!q) return fail(); const n = npcById(q.npc); if (ctx && ctx.near && !ctx.near(n)) return fail('Chegue perto do NPC.');
    if (!qOpen(c, q)) return fail();
    const st = c.quests[q.id];
    if (t === 'qa' && q.need && c.level < q.need) return fail('Missão disponível a partir do nível ' + q.need + '.');
    if (t === 'qa') { if (st) return fail(); c.quests[q.id] = { n: 0, done: false }; F('questAccept'); T('Missão aceita!'); return done(); }
    if (!st || st.done || st.n < q.qty) return fail();
    st.done = true; F('questDone'); c.gold += q.rw.gold; if (q.rw.sp) c.sp += q.rw.sp; if (q.rw.dia) c.dia = Math.min(DIA_MAX, (c.dia | 0) + q.rw.dia);
    const give = it => { if (!addItem(c.inv, it)) spawn.push({ item: it, life: 0 }); };
    if (q.rw.pot) give({ k: 'pot', id: q.rec >= 150 ? 'hp2' : 'hp', n: q.rw.pot.hp }); if (q.rw.wfz) { const K = FWK.filter(k => FZS[k].cl.includes(wfCls(c.cls)) && FZS[k].rar === 3); if (K.length) give(newFz(pick(K))); } if (q.rw.eq) give(genItem(q.rw.eq.slot, q.rw.eq.ilvl, q.rw.eq.rar, c.cls, c.cls, 0, true));
    L(`<span style="color:#6fdc7f">📜 Missão "${q.t}" concluída! Recompensa recebida.</span>`); T('Missão entregue!');
    if (gainXp(c, q.rw.xp)) out.push({ lvl: c.level });
    if (q.main) { const nx = storyNext(c), ae = !nx || nx.act !== q.act; L(ae ? `<span style="color:#ffe28a">📖 <b>${STORY_ACTS[q.act]}</b> concluído!${nx ? ' Começa o <b>' + STORY_ACTS[nx.act] + '</b>: fale com ' + npcById(nx.npc).name + ' (Nv ' + nx.need + ').' : ' O céu está em silêncio pela primeira vez em mil anos. A história continua em breve.'}</span>` : `<span style="color:#ffe28a">📖 Próximo capítulo: fale com <b>${npcById(nx.npc).name}</b>${c.level < nx.need ? ' (a partir do Nv ' + nx.need + ')' : ''}.</span>`); }
    return done();
  }
  if (t === 'cam_buy' || t === 'cam_set') {   // v5.2.0: Pedra do Caminho (ferreiros)
    if (!npcFor('caminho')) return fail('Chegue perto de um Ferreiro.'); if (!tvOn(c)) return fail('A árvore de habilidades ainda não está disponível.');
    if (t === 'cam_buy') { if (!c.gm && c.gold < CAM.stone) return fail('São necessários ' + fmtN(CAM.stone) + ' 💰.'); if (!addItem(c.inv, { k: 'mat', id: 'pcaminho', n: 1 })) return fail('Mochila cheia!'); if (!c.gm) c.gold -= CAM.stone; F('buy'); return done(); }
    const ref = String(m.ref || ''), i = +ref.slice(4), it = ref.startsWith('eq:') ? validKey(ref.slice(3)) && c.eq[ref.slice(3)] : ref.startsWith('inv:') && intIn(i, 0, c.inv.length) ? c.inv[i] : null;
    if (!camOk(it)) return fail('Escolha um item com Caminho (nível 100+).'); const cl = it.xc || c.cls; if (!intIn(m.i, 0, TK[cl].length)) return fail('Escolha a habilidade.'); if (it.cm.i === m.i) return fail('O item já é dessa habilidade.');
    const pi = c.inv.findIndex(s => s && s.k === 'mat' && s.id === 'pcaminho'); if (pi < 0) return fail('Você precisa de uma Pedra do Caminho.'); if (!c.gm && c.gold < CAM.gold) return fail('São necessários ' + fmtN(CAM.gold) + ' 💰.');
    if (!c.gm) c.gold -= CAM.gold; c.inv[pi].n--; if (c.inv[pi].n <= 0) c.inv[pi] = null; it.cm = { i: m.i };
    F('upOk'); T('🧭 ' + nm(it) + ': ' + CLASSES[cl].skills[m.i].n); return done();
  }
  if (t === 'socket' || t === 'extend') {
    if (!npcFor('engastar')) return fail('Chegue perto de um Gemólogo.');
    const ref = String(m.ref || ''); let it = null;
    if (ref.startsWith('eq:')) it = validKey(ref.slice(3)) && c.eq[ref.slice(3)]; else if (ref.startsWith('inv:')) { const i = +ref.slice(4); it = intIn(i, 0, c.inv.length) ? c.inv[i] : null; }
    else if (ref.startsWith('pet:')) { const i = +ref.slice(4); it = intIn(i, 0, PET_EQ) && Array.isArray(c.pets) ? c.pets[i] : null; }
    else if (ref === 'wg:0') it = c.wg || null;
    const isWg = !!(it && it.k === 'wg'), isPet = !!(it && it.k === 'pet'), MXS = isWg ? WG_MAXSL : isPet ? PET_MAXSL : MAX_SLOTS;
    if (!it || (it.k !== 'eq' && !isPet && !isWg)) return fail('Escolha um equipamento, mascote ou asas.');
    if (it.slot === 'cape') return fail('Capas não têm engastes.');
    if (t === 'extend') {
      if ((it.sl || 0) >= MXS) return fail('Este item já tem o máximo de ' + MXS + ' engastes.');
      const ei = c.inv.findIndex(s => s && s.k === 'mat' && s.id === 'g_ext'); if (ei < 0) return fail('Você precisa de um Cinzel de Engaste (60.000.000).');
      c.inv[ei].n--; if (c.inv[ei].n <= 0) c.inv[ei] = null;
      it.sl = (it.sl || 0) + 1; it.gm = Array.isArray(it.gm) ? it.gm.slice(0, it.sl - 1) : []; while (it.gm.length < it.sl) it.gm.push(null); if (!it.gm.some(Boolean)) delete it.gm;
      F('upOk'); T('🔳 Novo engaste! ' + nm(it)); L(`<span style="color:#c9a8ff">🔳 ${isPet || isWg ? nm(it) : it.name} ganhou um engaste: agora tem <b>${it.sl}</b>.</span>`); return done();
    }
    const si = m.si; if (!intIn(si, 0, it.sl || 0)) return fail('Escolha um engaste.');
    const gi = m.gi; if (!intIn(gi, 0, c.inv.length)) return fail(); const sc = c.inv[gi];
    if (!sc || sc.k !== 'mat' || !MATS[sc.id] || !MATS[sc.id].gem) return fail('Escolha uma gema.');
    const g = GEMD[MATS[sc.id].gem], cat = isWg ? 'x' : isPet ? 'p' : gemCat(it);
    if (g.cat !== cat && (isWg || g.cat === 'x')) return fail(isWg ? 'Asas só aceitam GEMAS DE ASA (aba 🪽 Gemas de Asa dos Gemólogos).' : 'Gemas de asa só servem em asas.');
    if (g.cat !== cat) return fail(cat === 'p' ? 'Mascotes só aceitam GEMAS DE MASCOTE (vendidas pelos Gemólogos).' : g.cat === 'p' ? 'Gemas de mascote só servem em mascotes.' : cat === 'w' ? 'Esta gema é de ARMADURA: não serve em armas nem em anéis.' : 'Esta gema é de ARMA: só serve em armas e anéis.');
    const gm = Array.isArray(it.gm) ? it.gm.slice(0, it.sl) : []; while (gm.length < it.sl) gm.push(null);
    if (gm[si] === g.id) return fail('Este engaste já tem essa mesma gema.');
    if ((isPet || isWg) && gm.filter((x, j) => j !== si && x && GEMD[x] && GEMD[x].k === g.k).length >= 2) return fail((isWg ? 'As asas aceitam' : 'Um mascote aceita') + ' no máximo 2 gemas do mesmo atributo.');   // v3.6.2: asas também
    if (it.bd && gm[si]) return fail('🎄 As gemas dos itens do evento não podem ser trocadas.');
    if (gm[si] && !m.rep) return fail('O engaste já está ocupado: confirme para substituir (a gema antiga é destruída).');
    sc.n--; if (sc.n <= 0) c.inv[gi] = null; gm[si] = g.id; it.gm = gm;
    F('upOk'); T('💎 Gema engastada: ' + g.o); L(`<span style="color:${GRADES[g.g].c}">💎 ${g.n} engastada em ${isPet || isWg ? nm(it) : it.name}: <b>${g.o} ${gemTxt(g, isWg ? WG_IL : isPet ? PET_IL : it.ilvl)}</b></span>`); DW('sock'); return done();
  }
  if (t === 'unsocket') {                                                  // SÓ GM: retira gemas engastadas quando quiser (volta o pergaminho)
    if (!c.gm) return fail('Só contas GM podem retirar gemas.');
    if (!npcFor('engastar')) return fail('Chegue perto de um Gemólogo.');
    const ref = String(m.ref || ''); let it = null;
    if (ref.startsWith('eq:')) it = validKey(ref.slice(3)) && c.eq[ref.slice(3)]; else if (ref.startsWith('inv:')) { const i = +ref.slice(4); it = intIn(i, 0, c.inv.length) ? c.inv[i] : null; }
    else if (ref.startsWith('pet:')) { const i = +ref.slice(4); it = intIn(i, 0, PET_EQ) && Array.isArray(c.pets) ? c.pets[i] : null; }
    else if (ref === 'wg:0') it = c.wg || null;
    if (!it || (it.k !== 'eq' && it.k !== 'pet' && it.k !== 'wg') || !Array.isArray(it.gm)) return fail('Esse item não tem gemas.');
    const idx = m.all ? it.gm.map((_, i) => i) : (intIn(m.si, 0, it.gm.length) ? [m.si] : []);
    const ids = idx.filter(i => it.gm[i]).map(i => it.gm[i]); if (!ids.length) return fail('Nenhuma gema nesse engaste.');
    const inv2 = c.inv.map(x => x && { ...x });
    for (const id of ids) if (!addItem(inv2, { k: 'mat', id: 'g_' + id, n: 1 })) return fail('Mochila cheia!');
    for (const id of ids) addItem(c.inv, { k: 'mat', id: 'g_' + id, n: 1 });
    for (const i of idx) it.gm[i] = null; if (!it.gm.some(Boolean)) delete it.gm;
    F('upOk'); T('💎 Gema(s) retirada(s): ' + ids.length); L(`<span style="color:#7fe0ff">💎 GM: ${ids.length} gema(s) retirada(s) de ${it.k === 'pet' || it.k === 'wg' ? nm(it) : it.name} (voltaram para a mochila).</span>`); return done();
  }
  if (t === 'tk_set' || t === 'tk_reset') {   // v4.96.0: caminho de uma magia (p = '' retira)
    if (!tvOn(c)) return fail('A árvore de habilidades ainda não está disponível.');
    if (t === 'tk_reset') { if (!c.tk) return fail(); if (!c.gm) { if (c.gold < TV_RESET) return fail('São necessários ' + fmtN(TV_RESET) + ' 💰.'); c.gold -= TV_RESET; c.sp = (c.sp || 0) + tkUsed(c) * TKPC; } delete c.tk; T('🌳 Caminhos das habilidades refeitos: os pontos voltaram.'); if (!c.gm) L(`🌳 Árvore refeita: <b>-${fmtN(TV_RESET)} 💰</b>`); return done(); }
    const i = m.i, p = String(m.p || '').slice(0, 4), was = (c.tk && c.tk[i]) || ''; if (!intIn(i, 0, (TK[c.cls] || []).length)) return fail();
    if (!c.gm && was && (!p.startsWith(was) || p === was)) return fail('Para trocar de caminho, refaça a árvore.');
    if (!p) { if (!was) return fail(); c.tk = { ...c.tk }; delete c.tk[i]; if (!Object.keys(c.tk).length) delete c.tk; return done(); }
    const w = tkWhy(c, i, p); if (w) return fail(w); if (!c.gm) c.sp -= (p.length - was.length) * TKPC; c.tk = { ...(c.tk || {}), [i]: p }; F(p.length > 3 ? 'levelUp' : 'upOk'); return done();
  }
  if (t === 'sp_start' || t === 'sp_pick' || t === 'sp_reset') {            // Mestre dos Caminhos (nível 100)
    if (!npcFor('caminhos')) return fail('Chegue perto do Mestre dos Caminhos.');
    if (c.level < SPEC_LV && !c.gm) return fail('Os Caminhos abrem no nível ' + SPEC_LV + '.');   // GM: qualquer nível
    if (t === 'sp_start') {
      if (c.spq || c.spec) return fail();
      c.spq = { on: 1, k: 0, d: 0, w: 0, ok: 0 }; F('questAccept'); T('📜 Provação dos Caminhos aceita!');
      L(`<span style="color:#c9a8ff">📜 <b>Provação dos Caminhos</b>: derrote ${SPQ.kills} monstros de Nevasca (Nv ${SPQ.kmin}+), conclua o ${(DUNGEONS.find(d => d.id === SPQ.dg) || {}).name || SPQ.dg} e ajude a derrotar ${SPQ.wb} Chefe de Mundo.</span>`); return done();
    }
    if (t === 'sp_pick') {
      const sp = (SPECS[c.cls] || []).find(x => x.id === m.id); if (!sp) return fail();
      // GM: escolhe (ou troca) o Caminho a qualquer hora, sem Provação e sem custo
      if (!c.gm) {
        if (c.spec) return fail('Você já trilha um Caminho. Use a Reconsagração para trocar.');
        if (!(c.spq && c.spq.ok)) return fail('Conclua a Provação dos Caminhos primeiro.');
        if (c.gold < SPEC_COST) return fail('São necessários ' + fmtN(SPEC_COST) + ' 💰.');
        c.gold -= SPEC_COST;
      } else if (c.spec === sp.id) return fail('Você já trilha esse Caminho.');
      else if (c.title && /^sp:/.test(c.title)) c.title = '';
      c.spec = sp.id; F('levelUp'); T(sp.i + ' Caminho escolhido: ' + sp.n + '!');
      L(`<span style="color:${sp.c}">${sp.i} Você trilha o Caminho <b>${sp.n}</b> — título <b>${sp.t}</b> liberado. (Os estilos de luta de cada Caminho chegam em breve.)</span>`); return done();
    }
    if (!c.spec) return fail('Você ainda não escolheu um Caminho.');
    if (!c.gm && c.gold < SPEC_RESET) return fail('São necessários ' + fmtN(SPEC_RESET) + ' 💰.');
    c.gold -= SPEC_RESET; const was = specOf(c); delete c.spec; if (c.title && /^sp:/.test(c.title)) c.title = '';
    T('Caminho reconsagrado.'); L(`<span style="color:#c9a8ff">🔄 Você deixou o Caminho ${was ? was.n : ''}. Escolha outro com o Mestre dos Caminhos.</span>`); return done();
  }
  if (t === 'tut') {   // v1.75: tutorial guiado — o cliente avisa a etapa; o servidor só dá os presentes uma vez
    const n = Number.isInteger(m.s) ? Math.max(0, Math.min(99, m.s)) : -1; if (n < 0 || (c.tut || 0) >= 99) return done();
    if (n >= TUT_ITEM && n < 99 && !c.tutI) { c.tutI = 1; const it = genItem('boots', 1, 1, c.cls); it.req = 1; if (!addItem(c.inv, it)) spawn.push({ item: it, life: 0 }); }
    if (n >= TUT_END && n < 99 && !c.tutR) { c.tutR = 1; c.gold = Math.min(GOLD_MAX, c.gold + 500); addItem(c.inv, { k: 'pot', id: 'hp', n: 5 }); T('🎓 Tutorial concluído! +500 💰 e 5 poções'); F('questDone'); }
    c.tut = Math.max(c.tut || 0, n); return done(); }
  if (t === 'dwsync') { dwSync(c); return done(); }
  if (t === 'dwclaim' || t === 'dwchest') {
    dwSync(c); const w = m.w ? 1 : 0, box = w ? c.wq : c.dq, i = m.i, give = it => { if (!addItem(c.inv, it)) spawn.push({ item: it, life: 0 }); };
    if (t === 'dwclaim') {
      const q = Number.isInteger(i) && box.q[i]; if (!q || !q.done || q.got) return fail();
      q.got = 1; c.gold = Math.min(GOLD_MAX, c.gold + q.gold); F('questDone'); T(`Recompensa recebida: ${fmtN(q.gold)} 💰 + ${fmtN(q.xp)} XP`);
      L(`<span style="color:#6fdc7f">${w ? '🗓️' : '📅'} "${DWT[q.id].t}" — recompensa: <b>${fmtN(q.gold)}</b> 💰 e <b>${fmtN(q.xp)}</b> XP.</span>`);
      if (gainXp(c, q.xp)) out.push({ lvl: c.level }); return done();
    }
    const CH = (w ? WCH : DCH)[i]; if (!CH || box.ch[i]) return fail();
    if ((w ? box.pts : box.q.filter(x => x.done).length) < CH.need) return fail('Ainda não alcançou os pontos deste baú.');
    box.ch[i] = 1; const loot = dwChestLoot(c, w, i); c.gold = Math.min(GOLD_MAX, c.gold + loot.gold); for (const it of loot.items) give(it);
    F('rare'); T(`🎁 Baú ${CH.n} aberto!`); L(`<span style="color:#ffd27a">🎁 Baú ${w ? 'da semana' : 'do dia'} <b>${CH.n}</b>: <b>${fmtN(loot.gold)}</b> 💰${loot.items.map(it => ' • ' + nm(it) + (it.n > 1 ? ' ×' + it.n : '')).join('')}</span>`);
    return done();
  }
  if (t === 'hh') {                                                        // v1.95: esconder/mostrar o capacete (o item continua equipado)
    c.hh = c.hh ? 0 : 1; if (!c.hh) delete c.hh;
    T(c.hh ? '🙈 Capacete escondido — o item continua equipado.' : '🪖 Capacete visível de novo.'); return done();
  }
  if (t === 'nation') {                                                    // v1.91: jurar lealdade a uma nação (Nv 50+, definitivo)
    if (!npcFor('nacao')) return fail('Fale com um Arauto das Nações.');
    const N = NATIONS[m.n]; if (!N) return fail();
    if (c.nat) return fail('Você já tem nação: ' + NATIONS[c.nat].full + '.');
    if (c.level < NAT_LV) return fail('Você precisa estar no nível ' + NAT_LV + '.');
    c.nat = N.id; F('questDone'); T(N.i + ' ' + N.full + '!');
    c.gold += NAT_RW.gold; if (!addItem(c.inv, { k: 'pot', id: 'hp', n: NAT_RW.hp })) spawn.push({ item: { k: 'pot', id: 'hp', n: NAT_RW.hp }, life: 0 });
    L(`<span style="color:${N.col}">${N.i} Você jurou lealdade: <b>${N.full}</b>! Seu nome agora aparece em <b>${N.n === 'Kharzun' ? 'vermelho' : 'azul'}</b>. Missão "O Chamado das Nações" concluída.</span>`);
    if (gainXp(c, NAT_RW.xp)) out.push({ lvl: c.level });
    return done();
  }
  if (t === 'died') {
    const loss = Math.floor(xpNeed(c.level) * .05); c.xp = Math.max(0, c.xp - loss);
    L(`<span style="color:#ff6b6b">Você morreu e perdeu ${loss} XP.</span>`); return done();
  }
  return fail();
}

/* ====================== PvP: DUELOS E ARENA PK ======================
   Dano entre jogadores = a MESMA fórmula das habilidades (hitDamage), só que com defesa suavizada e um fator por nível do
   atacante e por classe — calibrado por simulação para que lutas entre jogadores de nível/equipamento parecidos durem algo
   como 30 a 60 s em qualquer faixa de nível. Valores em um só lugar, fáceis de ajustar. */
const PVP = {
  def: .3,                                                   // só 30% da defesa do alvo entra na conta contra jogadores
  defMult: 0,                                                // v2.3.3: golpes que somam a DEFESA do atacante (Cavaleiro) — contra jogadores essa parte não entra
  defDmg: 0,                                                 // v2.3.3: idem para o Bastião (defesa vira força) contra jogadores
  kL: [[1, .09], [10, .098], [20, .12], [30, .135], [40, .17], [50, .19], [60, .22], [70, .255], [80, .32], [90, .375], [100, .39]],   // fator por nível do atacante
  cm: { guerreiro: .7, arqueiro: .52, mago: .62, assassino: .6, cavaleiro: .8, tanque: 2.15, pierrot: .21 },   // v2.3.3: Cavaleiro .93→.8, Arqueiro .26→.32, Guerreiro 1→1.12 (simulação 6x6 + duelos)                       // fator por classe (equilibra o dano total)
  potCd: 15000, potK: .5,                                    // poções em duelo/arena: recarga de 15 s e metade do efeito
  cc: { stun: 1000, root: 1500, slow: 2500, imm: 3000 },     // atordoar/prender/lentidão em jogadores (máx. em ms) e imunidade depois de um controle
  slack: 1.3                                                 // folga do verificador de vida do servidor (nunca pune um jogador honesto)
};
const pvpK = (cls, lv) => {
  const a = PVP.kL, L = Math.max(1, Math.min(MAX_LEVEL, Math.floor(lv) || 1)); let k = a[a.length - 1][1];
  for (let i = 1; i < a.length; i++) if (L <= a[i][0]) { const f = (L - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); k = a[i - 1][1] + (a[i][1] - a[i - 1][1]) * f; break; }
  return k * (PVP.cm[cls] || 1);
};
/* mortos-vivos (bônus do Clérigo) */
const MORTOV = {}, mortoVivo = (ty) => MORTOV[ty] === undefined ? (MORTOV[ty] = /esquelet|caveir|zumbi|múmia|cripta|espectr|fantasma|necr|lich|osso|vampir|morto|cadáver|carniçal|alma/i.test((MT[ty] && MT[ty].n) || '')) : MORTOV[ty];
const DUEL_NO = ['buff', 'pbuff', 'transform'], duelNo = (sk) => DUEL_NO.includes(sk.type) && !!(sk.buffs || sk.ward);   // v5.1.0: PvP (duelo) = sem buffs e sem poções de vida/mana • PK (Arena PK e guerra das nações) = vale tudo
const DUEL = { ask: 20000, count: 5000, limit: 300000, r: 32, maxDist: 45, out: 6000, spam: 1500, decl: 20000 };   // pedido vale 20 s • contagem 5 s • luta até 5 min • área de 32 m • 45 m para pedir • 6 s fora da área = derrota
const ARENA = { x: 1800, z: 0, r: 36, minLv: 20, prot: 5000, resp: 5000, leave: 8000, spawnR: 27, exit: { x: 1800, z: -31 },
  pts: { kill: 10, streak: 2, cap: 10, same: 3, sameMs: 600000 },    // 10 pts por abate + 2 por abate seguido (até 10) • no máximo 3 abates da mesma vítima a cada 10 min
  minPts: 50, prize: [6e6, 3e6, 1.5e6] };                            // prêmio semanal do ranking (ouro, por correio) — mínimo de 50 pontos
const arenaIn = x => x > 1650 && x <= 2600;   /* v4.11.0: acima de 2600 é a Guerra das Nações */
/* v3.2.0: Arena PK — muros de cobertura, moitas (quem está dentro fica invisível para os outros) e bônus que aparecem no chão.
   Coordenadas relativas ao centro da arena (ARENA.x, ARENA.z). Muro: [cx, cz, largura (x), profundidade (z)]. Moita: [x, z, raio]. */
ARENA.walls = [[-18, 6, 8, 1.2], [18, -6, 8, 1.2], [-6, -18, 1.2, 8], [6, 18, 1.2, 8], [-25, -12, 1.2, 5], [25, 12, 1.2, 5]];
ARENA.bushes = [[-22, -4, 3], [22, 4, 3], [4, -22, 3], [-4, 22, 3], [0, 0, 2.6], [-15, 17, 2.4], [15, -17, 2.4]];
ARENA.pw = { every: 9000, max: 4, life: 45000, pick: 1.4,
  T: { atk: { n: 'Bônus de Ataque', i: '⚔️', dur: 20, val: 0.3, d: '+30% de dano (físico e mágico)' },
       def: { n: 'Bônus de Defesa', i: '🛡️', dur: 20, val: 0.3, d: '-30% de dano recebido' },
       hp: { n: 'Bônus de Vida', i: '💚', dur: 10, val: 500, d: '+500 de vida por segundo' } } };
/** ponto (x,z) do mundo dentro de um muro da arena (com folga `pad`)? Devolve o muro ou null */
const arenaWallAt = (x, z, pad = 0) => { const lx = x - ARENA.x, lz = z - ARENA.z; for (const w of ARENA.walls) if (Math.abs(lx - w[0]) < w[2] / 2 + pad && Math.abs(lz - w[1]) < w[3] / 2 + pad) return w; return null; };
/** tira o ponto de dentro dos muros (empurra pelo lado mais curto) */
const arenaPush = (x, z, pad = 0.45) => { for (let k = 0; k < 3; k++) { const w = arenaWallAt(x, z, pad); if (!w) break; const lx = x - ARENA.x - w[0], lz = z - ARENA.z - w[1], ox = w[2] / 2 + pad - Math.abs(lx), oz = w[3] / 2 + pad - Math.abs(lz);
  if (ox < oz) x += Math.sign(lx || 1) * (ox + 0.01); else z += Math.sign(lz || 1) * (oz + 0.01); } return { x, z }; };
/** em qual moita está o ponto (índice) ou -1 */
const arenaBush = (x, z) => { if (!arenaIn(x)) return -1; const lx = x - ARENA.x, lz = z - ARENA.z; for (let i = 0; i < ARENA.bushes.length; i++) { const b = ARENA.bushes[i]; if (Math.hypot(lx - b[0], lz - b[1]) < b[2]) return i; } return -1; };
const arenaPrize = (c, i) => {
  const L = Math.max(1, c.level | 0), items = [{ k: 'pot', id: L >= 75 ? 'hp2' : 'hp', n: 10 * (3 - i) }];
  if (i === 0 && L >= 50) items.push(rollScroll(c.cls, L));
  return { gold: ARENA.prize[i] || 0, items };
};

const ANIM = { shield: 300, jump: 800, beam: 750, throw: 450, spin: 700, spin3: 1500, stomp: 600, sumo: 1100, stab: 600, sky: 700, charge: 700, blast: 420 };
/* cores dos conjuntos: cada conjunto (origem) fica com uma cor própria e bem diferente das outras, para dar para reconhecer a peça pelo visual.
   A cor original é mantida quando já é única; quando parece com a de um conjunto anterior, o matiz é girado até ficar distinta. colO/col2O guardam as originais. */
(() => {
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
  const unhsl = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, i = Math.floor(h / 60) % 6;
    const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][i]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
  const dist = (a, b) => { const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2], rm = (a[0] + b[0]) / 2; return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db); };
  const used = [], bySf = {}, seen = new Set(), LS = [.5, .66, .38, .58, .76, .44], SS = [.72, .55, .9];
  for (const k in OG) { const g = OG[k]; if (seen.has(g)) continue; seen.add(g); if (g.wd) continue;   /* v4.8: o conjunto do Vento mantém as cores do céu (branco/turquesa/dourado) */
    if (bySf[g.sf]) { g.colO = g.col; g.col2O = g.col2; g.col = bySf[g.sf][0]; g.col2 = bySf[g.sf][1]; continue; }
    let c = rgb(g.col), n = 0; const near = v => used.reduce((m, u) => Math.min(m, dist(u, v)), 1e9);
    if (near(c) < 110) { n = 1; let best = -1;      // parecida com um conjunto anterior: escolhe, entre matizes/tons possíveis, a cor mais distante de todas as já usadas
      for (let h = 0; h < 360; h += 10) for (const l of LS) for (const sv of SS) { const v = unhsl(h, sv, l), d = near(v); if (d > best) { best = d; c = v; } } }
    used.push(c);
    if (n) { g.colO = g.col; g.col2O = g.col2; g.col = hex(c); const [h, s2, l] = hsl(c); g.col2 = hex(unhsl(h, Math.min(1, s2 + .05), Math.max(.14, l * .48))); }
    bySf[g.sf] = [g.col, g.col2]; }
})();
/* tempo de exibição de cada habilidade (ms): enquanto ele não acaba, outra habilidade não pode ser lançada.
   x = { dist: distância até o alvo, n: nº de alvos (saltos), hits } — o servidor chama sem x (usa o mínimo), o cliente passa os valores reais */
/* v2.3.2: classes mais lentas nas habilidades (animação e lançamento) — guerreiro +40% */
// v2.3.6: Guerreiro com +60% de dano nas habilidades (Golpe 1.2, Giro 2.4, Investida 2.88, Terremoto 3.52, Trovão 9.6, Fúria +32%) e Chuva de Adagas do Assassino +50% (1.05)
// v2.3.9: classes fora da criação de personagem por enquanto (os personagens que já existem continuam funcionando)
const CLS_OFF = {};   // v6.6.2: Tanque liberado para todos
const SK_SLOW = { guerreiro: 1.4 };
const skSlow = cls => SK_SLOW[cls] || 1;
const castMs = (cls, i, x) => {
  const C = CLASSES[cls], s = C && C.skills[i]; if (!s) return 260; x = x || {};
  const a = ANIM[s.anim] || 0, hits = x.hits || s.hits || 1, fly = (x.dist || 0) / 24 * 1000, pr = s.proj || (C.ranged ? C.proj : null); let t;
  switch (s.type) {
    case 'single': t = pr === 'hook' ? 950 : s.charge ? (s.pre || 300) + fly + 250 : pr ? 250 + fly : 400; break;
    case 'multi': t = s.fan ? 580 + fly : (hits - 1) * 190 + 300 + (pr ? fly : 0); break;
    case 'stab3': t = 650; break;
    case 'aoeSelf': t = s.delay ? s.delay + 350 : 450; break;
    case 'aoeMulti': t = s.gap ? hits * s.gap : 200 + hits * 200 + 150; break;
    case 'foilThrow': t = 250 + (s.range || 9) / 22 * 1000; break;                    // arremesso + voo do florete
    case 'foilStep': t = 350; break;
    case 'aoeTarget': t = s.balls ? (s.balls - 1) * (s.gap || 420) + 850 : s.meteor ? 850 : 900; break;
    case 'barrage': t = 200 + hits * 130 + 200; break;
    case 'dash': t = 450; break;
    case 'dashBack': t = s.blast ? 520 : 400; break;
    case 'shieldThrow': t = 300 + 2 * ((s.range || 10) / (s.fspd || 16) * 1000) + (s.spin || 2) * 1000; break;   // ida + giro + volta
    case 'shieldBeam': t = 250 + (s.beam || 3) * 1000; break;                          // raio canalizado
    case 'daggerFan': t = 450; break;
    case 'starJump': t = 100 + (Math.max(1, x.n || 1) - 1) * 520 + 500; break;
    case 'hexStar': t = 1650; break;                                                  // v1.89: estrela de 6 pontas (8 trechos)
    case 'xslash': t = 400; break;
    case 'bomb': t = 500; break;
    case 'chainPull': t = s.gust ? 900 : 700; break;
    case 'thunder': t = 1000; break;
    case 'arcRay': t = 650; break;
    case 'roll': t = 600; break;
    case 'nuke': t = (s.delay || 500) + ((s.hits || 1) - 1) * (s.gap || 300) + 300; break;   // v3.7.0
    case 'wave': t = (s.delay || 250) + 400; break;
    case 'debuff': t = 450; break;
    case 'dreno': t = 700; break;
    default: t = 500;                                                                 // buff, cura, provocar, clones, metamorfose, manto, marca
  }
  return Math.round(Math.max(a, t) * skSlow(cls));
};
const animMs = (cls, i) => { const s = CLASSES[cls] && CLASSES[cls].skills[i]; return Math.round(((s && ANIM[s.anim]) || 260) * skSlow(cls)); };
/* v3.2.4: id dos monstros de calabouço = DG_ID0 + inst*200 + slot. Antes era só inst*200+slot e batia com o id dos monstros do mundo
   (que passam de 1.500): o servidor e o cliente confundiam os dois (dano sumia, monstro do mundo deixava de apanhar). */
const DG_ID0 = 1000000;
for (const n of NPCS) if (n.tabs.includes('aprimorar') && !n.tabs.includes('tintas')) n.tabs.push('tintas');   // v3.5: Tintas do conjunto Sombrio
Object.assign(R, { ARMA, armaDe, armasDe, DKC, DYE_PRICE, SXN, isDk, dkName, shadowBest });
Object.assign(R, { arenaWallAt, arenaPush, arenaBush, DG_ID0, SK_DMG, skDmg, skPvp, skNeed });
Object.assign(R, { LKX, lkNew, lkMax, lkGMHair, lkNoGM });
/** v3.9.9: debuffs que aparecem em cima da cabeça, no alvo e na barra lateral (bit = campo db de monstros e jogadores) */
const DEBUFFS = [
  { b: 1, k: 'stun', i: '😵', n: 'Atordoado', d: 'Não pode se mover nem atacar.' },
  { b: 2, k: 'root', i: '⛓️', n: 'Imobilizado', d: 'Não pode se mover, mas ainda ataca.' },
  { b: 4, k: 'lift', i: '🌪️', n: 'Lançado ao ar', d: 'Está no ar: não se move nem ataca.' },
  { b: 8, k: 'slow', i: '🐌', n: 'Lento', d: 'Anda mais devagar.' },
  { b: 16, k: 'ddown', i: '💀', n: 'Maldição Sombria', d: 'Defesa reduzida: recebe mais dano.' },
  { b: 32, k: 'mark', i: '🎯', n: 'Marcado', d: 'Recebe 35% a mais de dano dos golpes.' },
  { b: 64, k: 'dot', i: '🔥', n: 'Dano contínuo', d: 'Perde vida a cada segundo (veneno, fogo ou sangramento).' },
  { b: 256, k: 'conf', i: '🌀', n: 'Confuso', d: 'Anda sem rumo e não ataca.' },
  { b: 128, k: 'taunt', i: '😡', n: 'Provocado', d: 'Só consegue atacar quem o provocou.' }];
/* ====================== v4.27.0: CASAS ======================
   Uma casa por NPC (cidades e campo), calculada fora do jogo: a porta fica à vista da câmera, nenhuma casa tapa a porta de outra nem um portal.
   [cidade, npc, imagem, espelhada, âncora x, z, largura, altura, ponto da porta x, z (onde fica o NPC), caixa x, z, meia-largura x, z, soleira x, z, altura do topo da porta] */
R.CASAS = [["a","ferreiro","casa-aurora-serv-s-1",1,-24.66,-17.67,17.84,17.94,-23.27,-13.32,-29.2,-13.14,3.73,3.98,-24.37,-13.32,4.72],["a","mercador","casa-aurora-serv-s-3",0,3.15,-51.9,20.63,20.33,0.76,-52.26,-1.54,-47.4,3.89,3.96,0.76,-51.14,4.35],["a","capitao","casa-aurora-serv-s-7",0,38.19,-40.73,18.47,20.33,34.58,-41.5,34.29,-36.87,3.08,3.33,34.58,-40.4,4.67],["a","mestre","casa-aurora-media-s-4",0,31.93,-14.74,15.79,21,28.47,-15.93,27.36,-11.06,3.0,3.97,28.47,-14.73,4.05],["a","leilao","casa-aurora-serv-s-0",1,47.69,-3.41,17.1,20.33,49.35,-0.37,43.09,0.68,4.06,3.29,48.25,-0.37,4.07],["a","evento","casa-aurora-s-4",1,29.21,25.54,17.45,16.94,24.49,21.03,24.72,29.95,3.18,4.44,24.49,22.13,3.59],["a","mascotes","casa-aurora-serv-s-2",1,-30.53,23.89,18.17,16.05,-30.28,27.97,-35.51,28.73,4.32,4.15,-32.21,27.97,5.42],["a","gemas_a","casa-aurora-media-s-0",0,21.14,-44.25,16.49,21,16.62,-45.45,16.83,-40.2,3.0,4.0,16.62,-44.35,4.44],["a","guilda_a","casa-aurora-media-s-3",1,-18.19,-54.48,22.36,21,-15.55,-50.29,-23.21,-49.46,4.26,4.44,-16.65,-50.29,3.71],["a","arena_a","casa-aurora-media-s-5",1,47.37,17.17,19.88,21,48.9,22.2,42.66,21.47,3.3,4.35,47.8,22.2,4.52],["a","valen","casa-aurora-media-s-7",1,-27.48,-34.57,21.12,21,-26.52,-31.58,-31.82,-30.38,3.71,3.47,-27.62,-31.58,3.91],["a","arauto_a","casa-aurora-s-6",1,-43.05,0.51,19.92,20.33,-47.76,-1.29,-47.84,5.44,4.48,4.04,-47.76,-0.19,4.69],["a","asas","casa-aurora-media-s-1",0,50.53,-24.18,20.82,21,45.96,-26.27,45.3,-20.03,3.0,5.1,45.96,-25.17,4.21],["a","of_a","casa-aurora-media-s-2",0,-3.79,-11.41,18.43,21,-7.17,-12.38,-8.0,-7.08,3.48,3.56,-7.17,-11.28,4.07],["a","lenda","casa-aurora-serv-s-4",1,-45.74,-25.88,15.47,20.33,-43.78,-22.0,-49.56,-21.13,4.19,3.0,-44.88,-22.0,4.29],["a","nina","casa-aurora-serv-s-5",1,-5.69,8.13,19.34,21,-4.94,12.08,-10.74,12.4,3.0,5.02,-6.04,12.08,4.6],["a","of_cac","casa-aurora-media-s-6",0,11.33,18.64,19.04,21,6.93,17.14,6.61,22.38,3.0,4.16,6.93,18.24,4.27],["a","","casa-aurora-s-0",0,-3.05,-31.65,15.4,16.05,0.07,-27.6,-6.88,-27.68,3.51,3.0,-1.03,-27.6,3.88],["s","ferreira","casa-solara-s-5",1,-344.65,-169.95,19.52,16.05,-343.74,-167.57,-349.8,-165.27,3.43,5.11,-344.84,-167.57,4.11],["s","mercador2","casa-solara-s-7",1,-365.96,-140.29,22.95,17.94,-365.6,-135.0,-372.15,-134.15,5.65,5.36,-366.96,-135.0,5.64],["s","khalid","casa-solara-s-0",0,-373.79,-184.6,16.32,16.05,-370.95,-180.96,-378.11,-180.24,4.37,3.0,-372.05,-180.96,3.83],["s","gemas_s","casa-solara-s-1",1,-386.62,-148.3,21.03,17.94,-386.95,-142.61,-392.09,-143.41,4.24,4.92,-388.1,-142.61,6.0],["s","guilda_s","casa-solara-s-2",0,-365.83,-164.67,17.79,18,-365.54,-163.59,-370.18,-160.3,3.75,3.65,-366.67,-163.59,3.49],["s","arena_s","casa-solara-s-3",1,-346.67,-128.03,21.87,18,-344.64,-121.67,-352.52,-122.26,5.11,5.18,-345.74,-121.67,5.11],["s","arauto_s","casa-solara-s-4",0,-324.51,-168.47,17.25,18,-325.56,-169.2,-328.81,-164.3,4.01,3.15,-325.56,-168.1,3.28],["s","guarda_cripta","casa-solara-s-6",1,-339.27,-146.68,19.13,18,-338.6,-141.33,-344.14,-141.99,4.24,3.98,-339.7,-141.33,5.08],["n","ferreiro_gelo","casa-nevasca2-s-1",0,287.21,133.17,18.15,16.94,288.48,137.22,282.67,137.83,4.46,3.43,287.38,137.22,4.65],["n","mercador3","casa-nevasca-s-1",1,328.75,146.65,21.38,19,321.82,142.89,323.91,152.05,5.92,3.0,321.82,143.99,4.42],["n","astrid","casa-nevasca-s-4",1,291.35,194.11,14.92,19,287.1,191.4,287.71,198.43,3.62,3.0,287.1,192.5,3.94],["n","gemas_n","casa-nevasca-s-0",1,316.87,172.32,17.26,19,311.8,168.6,312.69,176.41,3.0,3.96,311.8,169.7,3.86],["n","guilda_n","casa-nevasca-s-2",0,299.14,154.66,17.49,19,296.46,152.46,295.29,158.61,3.05,3.43,296.46,153.56,3.5],["n","arena_n","casa-nevasca2-s-0",1,336.63,166.08,18.26,19,330.73,162.42,331.89,170.7,4.05,3.99,330.73,163.52,4.04],["n","guarda_gelo","casa-nevasca2-s-3",0,272.42,189.36,15.81,19,269.02,187.95,268.09,192.64,3.0,3.3,269.02,189.05,4.12],["n","of_her","casa-nevasca2-s-2",0,279.18,150.0,21.04,16.05,278.99,151.95,273.62,156.18,7.1,3.34,278.99,153.69,4.65],["n","","casa-nevasca2-s-4",0,272.01,170.27,17.95,19,268.82,167.2,267.1,174.62,3.0,4.94,268.82,168.3,2.97],["n","of_n","casa-nevasca-s-3",0,313.0,192.73,21.46,17.94,316.57,198.67,308.18,197.34,3.15,4.97,315.47,198.67,4.48],["v","ferreiro_lava","casa-vulcania-s-0",1,-282.87,230.44,16.87,19,-287.02,228.81,-286.92,234.66,3.33,3.56,-287.02,229.91,4.53],["v","mercador4","casa-vulcania-s-4",0,-246.75,199.44,20.83,19,-243.12,207.13,-252.1,204.67,4.21,4.98,-244.22,207.13,4.78],["v","gemas_v","casa-vulcania-s-6",0,-299.41,218.06,16.29,19,-304.39,216.66,-303.2,221.84,3.05,3.23,-304.39,217.76,4.58],["v","vc_ignis","casa-vulcania-s-3",1,-286.33,193.64,19.68,19,-285.79,197.66,-289.97,197.56,3.28,3.0,-287.52,197.66,4.8],["v","guarda_lava","casa-vulcania-s-1",0,-262.36,233.37,15.4,19,-265.51,232.9,-266.04,237.03,3.0,3.0,-265.51,234.0,4.03],["v","of_ass","casa-vulcania-s-2",0,-256.29,175.83,18.78,19,-260.01,174.91,-260.92,180.48,3.66,4.32,-260.01,176.01,4.26],["v","of_v","casa-vulcania-s-7",0,-237.9,220.29,18.84,19,-243.8,219.3,-242.31,224.58,3.65,3.75,-243.8,220.4,5.13],["m","mc_pot1","casa-maquinas-s-6",1,296.51,-123.82,22.62,21,298.95,-120.87,292.24,-119.39,4.2,3.21,297.85,-120.87,3.61],["m","mc_pot2","casa-maquinas-s-4",0,342.19,-71.39,18.05,21,338.33,-74.56,338.01,-67.16,3.19,3.83,338.33,-73.46,3.67],["m","of_m","casa-maquinas-s-0",0,334.2,-88.32,16.75,21,331.05,-90.83,328.7,-84.88,3.0,4.58,331.05,-89.73,3.66],["m","of_art","casa-maquinas-s-2",0,305.14,-64.03,21.77,21,302.41,-66.54,300.56,-59.48,4.05,3.78,302.41,-65.44,3.48],["m","","casa-maquinas-s-5",1,324.25,-125.14,22.5,21,326.67,-122.18,320.13,-119.31,5.56,3.0,325.57,-122.18,3.4],["m","","casa-maquinas-s-7",0,347.39,-108.37,20.87,21,344.5,-110.39,342.45,-105.19,3.0,3.85,344.5,-109.29,3.33],["p","mare_chefe","casa-mare-s-4",1,-85.84,-247.43,14.75,16,-91.92,-249.37,-89.7,-243.72,3.0,3.26,-91.92,-248.27,4.56],["p","mare_pesc","casa-mare-s-0",0,-136.12,-247.73,16.05,16,-132.46,-243.9,-139.96,-242.03,5.22,3.0,-133.56,-243.9,2.84],["p","mare_merc","casa-mare-s-5",0,-98.67,-269.25,17.3,16,-95.69,-266.16,-102.65,-263.7,5.21,3.0,-96.79,-266.16,2.9],["p","mare_ferr","casa-mare-s-2",0,-91.57,-226.76,15.41,16,-89.63,-220.59,-95.04,-222.45,3.46,3.0,-90.73,-220.59,4.43],["p","guarda_mare","casa-mare-s-1",1,-115.08,-232.84,17.81,16,-117.53,-234.95,-120.15,-228.51,3.0,5.08,-117.53,-233.85,2.99],["u","um_morwen","casa-mortas-s-1",1,-45.16,-957.08,14.12,17,-45.32,-956.9,-47.95,-952.31,3.29,3.0,-45.32,-955.8,2.98],["u","um_padre","casa-mortas-s-2",1,-42.4,-996.05,15.77,17,-40.47,-992.8,-45.85,-991.74,3.48,3.0,-41.57,-992.8,3.72],["u","um_merc","casa-mortas-s-0",0,-23.34,-949.76,17.52,17,-26.49,-951.72,-27.76,-945.76,3.0,4.13,-26.49,-950.62,3.67],["u","um_ferreiro","casa-mortas-s-5",1,-5.58,-967.8,18.5,17,-4.71,-964.35,-10.73,-963.8,3.0,4.82,-5.81,-964.35,4.06],["u","um_dg","casa-mortas-s-6",0,-36.32,-977.07,13.73,17,-39.0,-978.94,-39.27,-972.76,3.0,3.0,-39.0,-977.84,3.0],["c","ce_cmd","casa-ceu-s-5",0,1.15,-1175.79,19.6,16.4,-1.9,-1177.68,-2.94,-1171.92,3.0,3.77,-1.9,-1176.58,3.98],["c","ce_merc","casa-ceu-s-1",1,-16.79,-1179.7,26.93,18.91,-14.89,-1175.38,-22.86,-1173.76,4.99,5.82,-15.99,-1175.38,4.5],["c","ce_ferreiro","casa-ceu-s-0",0,21.59,-1173.22,20.77,16.56,18.77,-1175.03,16.78,-1168.56,3.65,4.62,18.77,-1173.93,3.92],["c","ce_dg","casa-ceu-s-3",1,32.32,-1140.78,26.33,19,33.99,-1136.8,26.8,-1135.22,5.08,4.8,32.89,-1136.8,4.39],["c","ce_corrida","casa-ceu-s-7",1,-21.67,-1138.09,23.55,19,-24.25,-1138.86,-26.78,-1132.96,4.57,4.48,-24.25,-1137.76,4.06],["c","ce_carteiro","casa-ceu-s-4",0,8.06,-1127.07,21.2,19,9.88,-1122.0,2.65,-1122.02,3.53,5.73,8.78,-1122.0,4.63],["c","of_c","casa-ceu-s-6",0,21.51,-1154.0,26.06,19,16.13,-1154.46,16.18,-1147.13,8.0,3.0,16.13,-1153.36,4.88],["-","elda","casa-aurora-s-7",0,-78.36,14.17,15.52,17,-75.0,18.0,-81.84,17.99,3.0,3.0,-76.1,18.0,3.37],["-","lyra","casa-aurora-s-1",1,54.86,-67.06,15.73,17,50.45,-71.23,51.35,-62.69,3.57,3.0,50.45,-70.13,3.1],["-","brum","casa-aurora-s-5",1,80.1,29.85,16.32,17,77.0,26.4,75.72,33.49,3.0,3.75,77.0,27.5,2.86],["-","anselmo","casa-aurora-serv-s-4",0,-69.33,48.36,12.93,17,-72.58,46.54,-73.9,51.65,3.0,3.5,-72.58,47.64,3.59],["-","kira","casa-aurora-s-2",0,-124.98,-19.92,16.02,17,-122.8,-16.1,-128.75,-16.26,3.0,3.0,-123.9,-16.1,3.68],["-","torg","casa-aurora-serv-s-6",1,107.28,-87.52,17.36,17,109.19,-85.63,102.95,-82.95,4.64,3.0,108.09,-85.63,3.17],["-","yuki","casa-aurora-s-3",0,-86.97,-126.71,19.72,17,-85.29,-123.44,-91.75,-121.66,4.91,3.66,-86.39,-123.44,3.83],["-","vulkan","casa-aurora-media-s-6",0,118.77,92.62,15.41,17,115.2,91.2,114.25,95.76,3.0,3.37,115.2,92.3,3.46],["-","orion","casa-aurora-serv-s-7",1,-132.83,121.78,15.44,17,-132.0,124.8,-136.37,125.56,3.0,3.0,-133.1,124.8,3.9],["-","nadir","casa-solara-s-5",1,-300.68,-175.64,19.52,16.05,-299.77,-173.25,-305.84,-170.95,3.43,5.11,-300.87,-173.25,4.11],["-","neferu","casa-solara-s-2",0,-416.7,-183.12,16.81,17,-416.4,-182.1,-420.85,-178.95,3.54,3.45,-417.5,-182.1,3.3],["-","zafira","casa-solara-s-1",0,-432.31,-116.7,19.93,17,-437.7,-116.4,-436.98,-111.48,4.66,4.02,-437.7,-115.3,5.68],["-","ibrahim","casa-solara-s-7",0,-282.89,-113.74,21.74,17,-287.9,-114.1,-288.74,-107.85,5.08,5.35,-287.9,-112.79,5.34],["-","anuket","casa-solara-s-6",0,-302.14,-250.11,18.07,17,-307.2,-250.8,-306.61,-245.48,3.76,4.01,-307.2,-249.7,4.8],["-","hamid","casa-solara-s-3",1,-366.38,-41.41,20.65,17,-364.4,-35.4,-371.94,-35.93,4.83,4.89,-365.5,-35.4,4.83],["-","bjorn","casa-nevasca-s-5",1,341.47,115.92,17.86,17,335.9,113.9,337.59,120.32,4.08,3.0,335.9,115.0,4.46],["-","skadi","casa-nevasca-s-3",1,240.52,140.54,20.33,17,234.9,137.1,236.12,145.15,4.71,3.0,234.9,138.2,4.24],["-","hilda","casa-nevasca2-s-3",0,246.74,206.98,14.14,17,243.7,205.6,242.49,210.01,3.0,3.0,243.7,206.7,3.69],["-","ingrid","casa-nevasca-s-7",0,355.88,195.96,16.43,17,357.2,198.9,350.98,199.58,3.0,4.25,356.1,198.9,3.42],["-","leif","casa-nevasca-s-6",0,297.27,84.03,15.0,17,300.0,88.4,293.25,87.36,3.0,3.0,298.9,88.4,3.51],["-","solveig","casa-nevasca2-s-5",0,360.64,57.26,15.39,17,362.7,60.3,356.84,60.92,3.1,3.1,361.6,60.3,3.23],["-","odin","casa-nevasca2-s-6",1,309.66,256.0,15.3,17,311.92,259.14,306.07,260.66,3.91,3.0,310.82,259.14,3.19],["-","vc_pyra","casa-vulcania-s-6",0,-212.84,166.57,14.57,17,-217.3,165.2,-216.57,170.13,3.0,3.0,-217.3,166.3,4.1],["-","vc_obsid","casa-vulcania-s-0",1,-325.88,179.98,15.1,17,-329.6,178.4,-329.58,183.81,3.0,3.19,-329.6,179.5,4.05],["-","vc_magnus","casa-vulcania-s-2",1,-331.24,238.27,16.81,17,-330.3,241.6,-335.47,242.47,3.86,3.27,-331.4,241.6,3.81],["-","vc_cinder","casa-vulcania-s-5",0,-213.16,237.35,12.94,17,-215.54,236.44,-216.9,240.99,3.0,3.0,-215.54,237.54,3.27],["-","vc_vulkar","casa-vulcania-s-1",1,-279.13,117.68,13.78,17,-278.6,120.5,-282.79,121.36,3.0,3.0,-279.7,120.5,3.6],["-","vc_ashen","casa-vulcania-s-7",0,-208.6,114.45,16.86,17,-213.87,113.45,-212.6,118.35,3.27,3.35,-213.87,114.55,4.59],["-","vc_drakon","casa-vulcania-s-4",0,-285.37,307.72,18.64,17,-282.0,314.6,-290.21,312.46,3.77,4.45,-283.1,314.6,4.28],["-","vc_kessa","casa-maquinas-s-6",0,-420.41,176.98,18.31,17,-422.8,174.8,-424.51,180.56,3.0,3.4,-422.8,175.9,2.92],["-","arauto_v","casa-vulcania-s-3",0,-384.11,210.11,17.61,17,-387.7,209.6,-388.0,213.5,3.0,3.0,-387.7,211.18,4.3],["-","um_coveiro","casa-mortas-s-4",0,-235.64,-849.09,15.35,17,-239.2,-851.6,-239.39,-845.35,3.02,3.17,-239.2,-850.5,3.61],["-","um_brasa","casa-mortas-s-0",0,-44.05,-744.05,17.52,17,-47.2,-746.0,-48.47,-740.04,3.0,4.13,-47.2,-744.9,3.67],["-","um_ermitao","casa-mortas-s-5",0,205.25,-774.94,18.5,17,201.8,-775.8,201.25,-769.79,4.82,3.0,201.8,-774.7,4.06],["-","um_estudiosa","casa-mortas-s-6",1,17.33,-858.58,13.73,17,19.2,-855.9,13.02,-855.63,3.0,3.0,18.1,-855.9,3.0],["-","um_paladino","casa-mortas-s-2",0,157.25,-931.07,15.77,17,154.0,-933.0,152.94,-927.62,3.0,3.48,154.0,-931.9,3.72],["-","ce_aura","casa-ceu-s-0",0,-110.38,-1162.19,20.77,16.56,-113.2,-1164.0,-115.19,-1157.54,3.65,4.62,-113.2,-1162.9,3.92],["-","ce_sylvan","casa-ceu-s-2",1,-233.94,-1188.16,18.07,17,-232.7,-1185.6,-237.85,-1184.86,3.0,3.0,-233.8,-1185.6,3.14],["-","ce_teo","casa-ceu-s-6",1,-257.53,-1310.62,23.32,17,-257.0,-1305.8,-264.05,-1305.4,3.0,7.55,-258.1,-1305.8,4.36],["-","ce_abade","casa-ceu-s-5",0,-18.38,-1282.17,19.6,16.4,-21.43,-1284.05,-22.47,-1278.3,3.0,3.77,-21.43,-1282.95,3.98],["-","ce_bento","casa-ceu-s-1",0,124.18,-1225.78,24.21,17,120.3,-1227.6,118.78,-1220.26,5.23,4.49,120.3,-1226.5,4.04],["-","ce_kael","casa-ceu-s-7",0,262.7,-1327.71,21.07,17,263.5,-1325.4,258.04,-1323.07,4.01,4.09,262.4,-1325.4,3.63],["-","ce_lume","casa-ceu-s-3",1,-8.31,-1477.17,23.55,17,-6.7,-1473.6,-13.32,-1472.13,4.55,4.3,-7.8,-1473.6,3.93],["-","ce_seraph","casa-ceu-s-4",1,114.04,-1575.65,18.97,17,109.5,-1577.4,109.45,-1570.75,5.13,3.16,109.5,-1576.3,4.14],["s","of_s","casa-solara-s-4",0,-384,-161,17.25,18,-385.05,-161.73,-388.3,-156.83,4.01,3.15,-385.05,-160.63,3.28],["p","of_exp","casa-mare-s-4",1,-122,-243,14.75,16,-128.08,-244.94,-125.86,-239.29,3,3.26,-128.08,-243.84,4.56],["p","of_p","casa-mare-s-2",0,-142,-234,15.41,16,-140.06,-227.83,-145.47,-229.69,3.46,3,-141.16,-227.83,4.43],["u","of_u","casa-mortas-s-2",1,-3,-988,15.77,17,-1.07,-984.75,-6.45,-983.69,3.48,3,-2.17,-984.75,3.72]];
R.CASA = {}; for (const q of R.CASAS) if (q[1]) R.CASA[q[1]] = q;
{ const G = WORLD.G, N = (id) => NPCS.find((n) => n.id === id); let p = 0; for (const d of [25492,1,1,1,1,1,455,1,1,1,1,6,1,1,1,1,1,455,1,1,1,1,6,1,1,1,1,1,455,1,1,1,1,6,1,1,1,1,1,455,1,1,1,1,2,1,1,2,1,1,1,1,1,1,1,453,1,1,1,1,2,1,1,6,1,1,1,453,1,1,1,1,2,1,1,6,1,1,1,932,1,469,1,469,1,13,1,469,1,469,1,910,1,1,468,1,1,468,1,1,1,1,1,1,467,1,1,1,755,1,1,1,17,1,1,1,447,1,1,1,9,1,7,1,1,1,447,1,1,1,2,7,1,7,1,1,1,155,1,296,4,1,1,1,1,7,1,1,1,155,1,296,4,1,1,1,166,1,300,1,1,1,168,1,1,295,1,1,1,1,1,168,1,1,295,1,172,1,1,295,1,5,2,1,9,1,1,1,457,1,9,1,1,1,184,1,272,1,9,1,1,1,184,1,282,1,1,1,158,1,1,1,1,466,1,1,1,1,466,1,1,1,1,466,1,1,1,1,15,262,1,188,1,1,1,1,15,262,1,188,1,1,1,1,277,1,1407,1,2,1,466,1,2,1,469,1,4708,1,10,1,1,1,456,1,10,1,1,1,467,1,1,1,19584,1,1,445,1,6,1,15,1,1,445,1,6,1,15,1,1,445,1,1888,1,21,1,1,1,445,1,21,1,1,1,9,1,1,452,1,1,2,1,1,1,9,1,1,440,1,1,1,9,1,1,14,1,1,435,1,1,3,1,1,1,9,1,1,10,1,1,1,438,1,1,3,1,1,1,10,1,10,1,1,1,2,1,1,1,433,1,1,1,1,14,1,10,1,1,1,2,1,1,1,417,1,1,1,1,15,1,30,1,1,1,417,1,1,1,1,15,1,26,1,1,1,1,1,1,1,417,1,1,1,1,28,14,1,1,1,1,420,1,1,1,1,7,1,1,29,1,1,1,1,1,1,1,1,420,1,1,1,1,1,1,5,1,1,29,1,1,1,1,1,1,1,1,423,1,1,1,2,1,2,1,1,29,1,1,1,1,1,1,1,1,1,422,1,1,1,2,1,37,1,1,1,1,1,463,1,1,1,4,427,1,35,1,1,1,425,1,1,4,1,3,1,1,1,29,1,1,1,425,1,1,8,1,1,1,457,1,1,8,1,1,1,455,1,1,1,1,1,7,1,1,1,26,1,428,1,1,1,1,1,7,1,2,1,1,1,1,22,1,428,1,1,1,1,1,7,1,2,1,1,1,1,1,1,22,1,1,1,1,1,1,421,1,1,1,1,1,10,1,1,1,1,19,1,1,3,1,1,1,1,1,1,421,1,1,1,1,1,10,1,1,1,1,19,1,1,5,1,1,1,1,421,1,1,1,1,1,6,1,1,1,1,1,1,1,1,26,1,1,1,1,1,1,1,1,417,1,1,1,8,1,1,1,23,1,1,3,1,2,1,1,1,1,1,1,1,1,417,1,1,1,8,1,1,1,23,1,1,3,1,2,1,1,1,1,1,1,1,1,417,1,1,1,34,1,1,431,1,46,1,422,1,21,25,1,422,1,1,1,1,1,21,4,1,1,439,1,1,1,1,18,1,6,1,1,439,1,1,1,1,18,1,1,1,1,1,2,1,1,15,424,1,1,1,1,16,1,3,1,1,1,20,1,422,1,1,1,1,1,1,1,13,1,3,1,1,1,4,439,1,1,1,1,1,1,1,13,1,3,1,1,1,21,1,1,420,1,1,33,1,1,1,10,1,1,420,1,1,33,1,1,1,450,1,1,1,1,1,1,11,1,1,1,450,1,1,1,1,1,1,464,1,1,1,1,1,1,11,2,1,1,1,467,1,1,1,449,1,1,3,1,1,1,10,1,1,1,2,1,1,432,1,4,1,3,1,1,2,1,1,3,1,1,1,10,1,1,1,2,1,1,432,1,4,1,3,1,1,7,1,1,1,4,1,2,1,1,9,1,1,429,1,4,1,12,1,1,1,4,1,2,1,1,4,1,1,3,1,1,454,1,2,1,1,4,1,1,3,1,1,1543,1,1,468,1,1,1,1,1,465,1,1,1,1,1,461,1,1,1,1,1,7,1,1,456,1,1,1,1,1,7,1,1,456,1,1,1,1,1,7,1,1,456,1,1,1,1,1,3,1,1,460,1,1,1,1,1,3,1,1,460,1,1,1,1,1,3,1,1,1861,1,1,1,1,466,1,1,1,1,466,1,1,1,1,466,1,1,1,1,466,1,1,1,1,1,1,1,1,1,466,1,1,1,1,466,1,1,1,1,466,1,1,1,1,466,1,1,1,1,1874,1,464,1,1,1,2,1,464,1,1,1,2,1,28,1,1,434,1,1,1,20,1,10,1,1,118,1,1,1,336,1,10,1,1,103,1,4,1,1,1,7,1,1,1,336,1,115,1,4,1,1,1,4,3,1,1,1,324,1,1,131,1,1,1,7,1,1,1,324,1,1,131,1,1,1,1,1,1,1,330,1,1,135,1,1,1,467,1,1,1,14,1,1,1,448,1,5,1,1,1,10,1,1,1,448,1,5,1,1,1,10,1,1,1,437,1,10,1,5,1,1,1,10,1,1,1,437,1,16,1,1,1,919,1,1,468,1,1,2822,467,1,1,1,467,1,1,1,497,1,469,1,469,1,909,1,469,1,2356,1,1,1,467,1,1,1,467,1,1,1,16100,1,469,1,2358,1,469,1,469,202634,1,1,1,468,1]) { p += d; G[p] |= 8; }   /* chão das casas antigas volta a ser livre */
  for (const q of R.CASAS) { const n = q[1] && N(q[1]); if (n) { n.x = q[8]; n.z = q[9]; } }
  for (const [b, m] of [['bau', 'mercador'], ['bau2', 'mercador2'], ['bau3', 'mercador3'], ['bau4', 'mercador4'], ['bau5', 'mare_merc'], ['um_bau', 'um_merc'], ['ce_bau', 'ce_merc']]) { const x = N(b), y = N(m); if (x && y) { x.x = y.x; x.z = y.z; x.na = m; } }   /* baú dentro da mercearia */
  const keep = NPCS.map((n) => [n.x, n.z]).concat(WORLD.CITY.map((c) => c.sp), R.CASAS.map((q) => [q[8], q[9]]));
  for (const q of R.CASAS) { if (q[0] === '-') continue; for (let x = q[10] - q[12] + .9; x <= q[10] + q[12] - .9; x += 1) for (let z = q[11] - q[13] + .9; z <= q[11] + q[13] - .9; z += 1) { if (keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < 2.2)) continue; const i = WORLD.cell(x, z); if (i >= 0) G[i] &= ~8; } } }
/* v4.29.0: dois chefes novos no mapa, perto dos bandos deles: Rainha Aranha (Aurora) e Rei Sapo (praia). Não entram na missão das asas (nq). */
{ const mk = (k, b, o, og, zt, nome, col) => { const M = Object.assign({}, MT[b], o); delete M.tint; delete M.ck; const f = o.hpK || 1; M.hp = Math.round(MT[b].hp * f); M.atk = Math.round(MT[b].atk * (o.atkK || 1)); M.xp = Math.round(MT[b].xp * (o.xpK || 1)); delete M.hpK; delete M.atkK; delete M.xpK; M.nq = 1; MT[k] = M; OG[k] = Object.assign({}, OG[zt], og); QNAME[k] = o.n;
    const Z = ZONES.filter((z) => z.t === zt), free = (x, z) => { for (let a = 0; a < 6.28; a += .785) for (const r of [0, 4, 7]) if (!WORLD.walk(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; return !WORLD.cityAt(x, z, 16) && !ZONES.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 6) && !R.CASAS.some((q) => Math.hypot(q[10] - x, q[11] - z) < 20) && !NPCS.some((n) => Math.hypot(n.x - x, n.z - z) < 14); };
    for (const z of Z) for (let r = z.r + 8; r < 60; r += 3) for (let a = 0; a < 6.28; a += .35) { const x = Math.round((z.x + Math.cos(a) * r) * 10) / 10, y = Math.round((z.z + Math.sin(a) * r) * 10) / 10; if (free(x, y)) { ZONES.push({ t: k, x, z: y, r: 5, n: 1, col, name: nome }); return; } } };
  mk('aranha_r', 'golem', { n: 'Rainha Aranha', model: 'aranha', lv: [20, 20], hpK: 1.8, atkK: 1.35, xpK: 1.5, spd: 2.9, rng: 3.4, aggro: 11 }, { sf: 'da Rainha Aranha', ft: 'crown' }, 'aranha', 'Ninho da Rainha Aranha', '#3a2f4a');
  mk('b_boss3', 'b_boss1', { n: 'Rei Sapo', model: 'orc', lv: [190, 190], hpK: .95, sc: 1.7, spd: 2.8 }, { sf: 'do Rei Sapo', ft: 'crown' }, 'b_sapo', 'Trono do Rei Sapo', '#c8683a');
  /* v4.36.0: três bichos alados novos no mapa, em bandos (dois pontos cada) */
  const bando = (k, M, og, zt, nome, col, qn) => { MT[k] = Object.assign(M, { id: k }); OG[k] = Object.assign({}, OG[zt], og); QNAME[k] = qn;
    const Z = ZONES.filter((z) => z.t === zt), livre = (x, z) => { for (let a = 0; a < 6.28; a += .785) for (const r of [0, 4, 8]) if (!WORLD.walk(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; return !WORLD.cityAt(x, z, 18) && !ZONES.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 11) && !R.CASAS.some((q) => Math.hypot(q[10] - x, q[11] - z) < 24) && !NPCS.some((n) => Math.hypot(n.x - x, n.z - z) < 18); };
    let n = 0; for (const z of Z) { if (n > 1) break; busca: for (let r = z.r + 12; r < 90; r += 3) for (let a = 0; a < 6.28; a += .35) { const x = Math.round((z.x + Math.cos(a) * r) * 10) / 10, y = Math.round((z.z + Math.sin(a) * r) * 10) / 10; if (livre(x, y)) { ZONES.push({ t: k, x, z: y, r: 9, n: 9, col, name: nome }); n++; break busca; } } } };
  bando('au_cervo', auMob('aranha', { n: 'Cervo-Raposa Alado', lv: [44, 48], model: 'lobo', spd: 3.8, eva: .12, h: 3, mats: { couro: .45, garra: .2 } }), { sf: 'do Cervo Alado', col: '#d8803a', col2: '#5a2a14', ft: 'horns' }, 'au_ara', 'Clareira dos Cervos Alados', '#8a5a2a', 'cervos-raposa alados');
  bando('grifo', Object.assign({}, MT.sacerdote, { n: 'Grifo das Dunas', lv: [72, 75], model: 'lobo', spd: 3.8, rng: 2.4, atkInt: 1300, h: 2.8 }), { sf: 'do Grifo', col: '#c89a5a', col2: '#4a3018', ft: 'eyes' }, 'sacerdote', 'Penhasco dos Grifos', '#a8804a', 'grifos das dunas');
  bando('vc_leao', Object.assign({}, MT.vc_cav, { n: 'Leão das Brasas', lv: [127, 131], model: 'lobo', spd: 3.8, rng: 2.6, h: 3.2, sc: 1 }), { sf: 'do Leão das Brasas', col: '#ffa03a', col2: '#3a2018', ft: 'fur' }, 'vc_cav', 'Covil dos Leões das Brasas', '#a8501a', 'leões das brasas'); }
/*FIMCASAS*/
/* ====================== GUILDAS DE OFÍCIO (v4.67.0) ======================
   Não confundir com a guilda dos jogadores. São 5 guildas de NPC; o personagem pode entrar em várias e cada uma tem o seu rank (E → SS).
   Entrar: cumprir a prova de entrada. Subir: OF_NEED[r] pontos de missão (fácil/média = 1, difícil = 2) e o rank sobe na hora (v4.73.0: sem prova de promoção).
   Quadro: 3 missões por guilda (fácil, média, difícil) sorteadas pelo personagem + nº de missões já feitas (cliente e servidor chegam às mesmas).
   Pagamento em ouro na entrega, no NPC; também dá XP e Selos (moeda da loja da guilda). Venda no NPC da guilda: +2,5% por rank (SS = +15%).
   c.of = { g: { id: { st: 0|1, r, n, tot, s: selos, q: missão ativa, rr, d: dia, dn: entregas do dia } }, sh: id mostrado ao lado do nome ('' = nenhum) }
   Missão q = { k, d: dificuldade, need, n, t?/reg?/m?/np?, end?, e: prova de entrada, ok } */
const OF_RK = ['E', 'D', 'C', 'B', 'A', 'S', 'SS'], OF_COL = ['#a8b0ba', '#8fcf7a', '#5fc8e0', '#5a94ff', '#b07aff', '#ffb03a', '#ff5a4a'];
const OF_NEED = [10, 20, 35, 55, 80, 120], OF_DAY = 15, OF_LV = 10, OF_DN = ['Fácil', 'Média', 'Difícil'];
const OFG = {
  cac: { n: 'Guilda dos Caçadores', s: 'Caçadores', i: '🏹', c: '#7fc85a', d: 'Mantém os monstros longe das estradas. Missões de caçada: espécies, regiões e feras-chefe.' },
  her: { n: 'Guilda dos Heróis', s: 'Heróis', i: '🛡️', c: '#ffcf4a', d: 'Para quem encara o que os outros evitam: chefes, calabouços e chefes de mundo.' },
  ass: { n: 'Guilda dos Assassinos', s: 'Assassinos', i: '🗡️', c: '#d05a8a', d: 'Contratos com hora marcada e, no quadro PvP, contratos contra outros jogadores: duelos e PK. Os de PvP pagam mais, contam 2 missões e não têm prazo.' },
  exp: { n: 'Guilda dos Exploradores', s: 'Exploradores', i: '🧭', c: '#5fc8e0', d: 'Mapas, entregas e tesouros: patrulhas em regiões, cartas para outras cidades e a Caça aos Baús.' },
  art: { n: 'Guilda dos Artesãos', s: 'Artesãos', i: '⚒️', c: '#e09a5a', d: 'Abastece Valdoria: entrega de materiais, forja, aprimoramentos e poções.' } };
/* monstros comuns e chefes do mapa, por nível (montado uma vez) */
let _ofM = null;
const ofMobs = () => { if (_ofM) return _ofM; const C = {}, B = {}; for (const z of ZONES) { const T = MT[z.t]; if (!T || T.wb || T.dummy || T.chest || T.node || /^(espantalho|wb_)/.test(z.t) || !T.lv) continue; const rg = regOf(z.x, z.z); if (!(rg in REGN) && rg !== 0) continue; ((T.boss ? B : C)[z.t] = (T.boss ? B : C)[z.t] || { t: z.t, lv: T.lv[1], reg: rg, n: 0, z: [] }).n += z.n || 1; } const S = o => Object.values(o).sort((a, b) => a.lv - b.lv); return (_ofM = { c: S(C).filter(x => x.n >= 5), b: S(B) }); };
const ofHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };
const ofNear = (L, list, up, rng, dn) => { let a = list.filter(x => x.lv >= L - (dn || 14) && x.lv <= L + up); if (a.length < 2) a = list.slice().sort((x, y) => Math.abs(x.lv - L) - Math.abs(y.lv - L)).slice(0, 3); return a[Math.floor(rng() * a.length)]; };
const ofEm = n => n.replace(/^o /, 'no ').replace(/^a /, 'na ').replace(/^as /, 'nas ').replace(/^(?!n[oa]s? )/, 'em ');
const OF_POST = [['mercador', 0, 'Mira (Vila Aurora)'], ['mercador2', 50, 'Hakim (Solara)'], ['mercador3', 75, 'Frida (Nevasca)'], ['mercador4', 100, 'Ember (Vulcânia)']];
/** cria uma missão: g = guilda, d = dificuldade 0..2, r = rank */
function ofMake(g, d, r, L, rng) {
  const M = ofMobs(), f = [1, 1.8, 3][d] * (1 + .22 * r), up = 2 + r + d * 2, N = (a) => Math.max(1, Math.round(a * f)), q = { d, n: 0, need: 1 };
  const kill = (a) => { const m = ofNear(L, M.c, up, rng, 14 - d * 3); q.k = 'mob'; q.t = m.t; q.need = N(a); };
  const boss = (a) => { const m = ofNear(L, M.b, up + 6, rng); q.k = 'mob'; q.t = m.t; q.need = Math.max(1, Math.round(a * (1 + .18 * r))); };
  const u = rng();
  if (g === 'cac') { if (d === 2 && r >= 2 && u < .5) boss(2); else if (u < .72) kill(14); else { q.k = 'reg'; q.reg = bandReg(L); q.need = N(18); } }
  else if (g === 'her') { if (d === 0) { if (u < .5 || L < 20) kill(16); else { q.k = 'boss'; q.need = 1 + (r >> 1); } } else if (d === 1) { if (u < .6 || L < 50) { q.k = 'boss'; q.need = 2 + Math.round(r * .8); } else { q.k = 'dg'; q.need = 1 + (r > 3 ? 1 : 0); } } else if (L < 50) { q.k = 'boss'; q.need = 4 + r; } else if (u < .7) { q.k = 'dg'; q.need = 2 + Math.round(r * .5); } else { q.k = 'wb'; q.need = 1 + (r >= 4 ? 1 : 0); } }
  else if (g === 'ass') { if (d === 2 && u < .55) { boss(1); q.min = Math.max(25, 45 - r * 3); } else { kill(d === 2 ? 11 : 12); q.min = Math.max(6, Math.round([10, 14, 18][d] - r * .5)); } }
  else if (g === 'exp') { if (d === 2 && u < .35) { q.k = 'bau'; q.need = 1 + (r > 2 ? 1 : 0); } else if (d < 2 && u < .45) { const P = OF_POST.filter(p => L >= p[1]), p = P[Math.floor(rng() * P.length)]; q.k = 'post'; q.np = p[0]; q.need = 1; } else { q.k = 'reg'; const R_ = [0, 300, -300, -600, 1200, 1500, 2100].filter((_, i) => L >= [1, 50, 75, 100, 170, 200, 300][i]); q.reg = R_[Math.max(0, R_.length - 1 - Math.floor(rng() * 2))]; q.need = N(15); } }
  else { const o = u < .5 ? 'mat' : u < .7 ? 'pot' : u < .87 || L < 20 ? 'enh' : 'craft'; q.k = o; if (o === 'mat') { const mb = ofNear(L, M.c, up, rng, 12), ks = Object.keys(MT[mb.t].mats || {}).filter(x => MATS[x] && x !== 'essencia'); q.m = ks.length ? ks[Math.floor(rng() * Math.min(2, ks.length))] : 'ferro'; q.need = N(10); q.from = mb.t; } else q.need = N(o === 'pot' ? 15 : 2); }
  return q;
}
/** quadro da guilda: 3 missões (sempre as mesmas até entregar uma ou pedir outras) */
function ofBoard(c, g) { const o = (c.of && c.of.g && c.of.g[g]) || {}, L = Math.max(1, c.level | 0); return [0, 1, 2].map(d => ofMake(g, d, o.r | 0, L, dwRng(ofHash(c.name + g + (o.tot | 0) + ':' + (o.rr | 0) + ':' + d)))).concat(g === 'ass' ? ofPvp(o.r | 0, L) : []); }
/* v4.72.0: contratos dos Assassinos contra jogadores. duelo = vencer duelos (cada adversário conta 1 vez por contrato); pk = abater jogadores na Arena PK, na Cidade das Máquinas ou na Guerra das Nações (a mesma vítima conta até OF_VT vezes). vt = { vítima: vezes } */
const OF_VT = { duelo: 1, pk: 3 };
const ofPvp = (r, L) => [{ d: 1, n: 0, need: 1 + (r >> 1), k: 'duelo', pv: 1 }].concat(L >= ARENA.minLv ? [{ d: 2, n: 0, need: 3 + r * 2, k: 'pk', pv: 1 }] : []);
const ofEntry = (c, g) => { const L = Math.max(1, c.level | 0), q = ofMake(g, 1, 0, L, dwRng(ofHash('entrada' + c.name + g))); if (g === 'exp') { q.k = 'post'; q.np = L >= 50 ? 'mercador2' : 'mercador'; q.need = 1; delete q.reg; } if (g === 'her') { q.k = 'boss'; q.need = 2; delete q.t; delete q.reg; } if (g === 'art') { q.k = 'mat'; q.m = 'ferro'; q.need = 20; } q.e = 1; return q; };
/** v4.73.0: sem prova de promoção: completou as missões, sobe na hora. O que passar da conta vale para o próximo rank, e a promoção paga um bônus (ouro e selos) */
const ofUpPay = (c, r) => ({ gold: Math.round(dwGold(Math.max(1, c.level | 0)) * 3 * (1 + .3 * r) / 100) * 100, s: 10 + r * 5 });
const ofUp = (c, o) => { let u = null; while (o.st && o.r < 6 && o.n >= OF_NEED[o.r]) { const b = ofUpPay(c, o.r); o.n -= OF_NEED[o.r]; o.r++; c.gold = Math.min(GOLD_MAX, c.gold + b.gold); o.s = (o.s | 0) + b.s; u = u || { gold: 0, s: 0 }; u.gold += b.gold; u.s += b.s; } return u; };
const ofTxt = q => { const n = q.need, M_ = q.t && MT[q.t]; return q.k === 'duelo' ? `Vença ${n} duelo${n > 1 ? 's contra jogadores diferentes' : ' contra outro jogador'}` : q.k === 'pk' ? `Abata ${n} jogadores na Arena PK, na Cidade das Máquinas ou na Guerra das Nações` : q.k === 'mob' ? `Derrote ${n}× ${M_ ? M_.n : q.t}` + (M_ ? ` (Nv ${M_.lv[0]}${M_.lv[1] !== M_.lv[0] ? '–' + M_.lv[1] : ''})` : '') : q.k === 'reg' ? `Derrote ${n} monstros ${ofEm(REGN[q.reg])}` : q.k === 'boss' ? `Derrote ${n} chefe${n > 1 ? 's' : ''} (de região ou de calabouço)` : q.k === 'dg' ? `Conclua ${n} calabouço${n > 1 ? 's' : ''}` : q.k === 'wb' ? `Participe da derrota de ${n} Chefe${n > 1 ? 's' : ''} de Mundo` : q.k === 'bau' ? `Abra ${n} baú${n > 1 ? 's' : ''} na Caça aos Baús` : q.k === 'post' ? `Leve uma carta lacrada para ${(OF_POST.find(p => p[0] === q.np) || [])[2]}` : q.k === 'mat' ? `Entregue ${n}× ${MATS[q.m].i} ${MATS[q.m].n}` + (q.from && MT[q.from] ? ` (cai de ${MT[q.from].n})` : '') : q.k === 'pot' ? `Use ${n} poções` : q.k === 'enh' ? `Aprimore equipamentos ${n} vezes` : `Forje ${n} ite${n > 1 ? 'ns' : 'm'}`; };
/** pagamento: acompanha o nível, a dificuldade e o rank */
const ofPay = (c, g, q) => { const L = Math.max(1, c.level | 0), r = ((c.of && c.of.g && c.of.g[g]) || {}).r | 0, k = q.e ? 1 : [.35, .6, 1.1][q.d] * (1 + .3 * r) * (q.pv ? 1.5 : 1); return { gold: Math.round(dwGold(L) * k / 100) * 100, xp: Math.max(10, Math.round(xpNeed(L) * (q.e ? .05 : [.04, .07, .14][q.d]))), s: q.e ? 1 : [1, 2, 4][q.d] + (r >> 1), pt: q.e ? 0 : q.d === 2 || q.pv ? 2 : 1 }; };
const ofSell = (c, g) => { const o = c.of && c.of.g && c.of.g[g]; return o && o.st ? 1 + .025 * Math.min(6, o.r | 0) : 1; };
/* loja de Selos: r = rank mínimo naquela guilda */
const OF_SHOP = [
  { id: 'pot', n: '10 poções de vida', i: '❤️', c: 3, r: 0, mk: c => ({ k: 'pot', id: c.level >= 75 ? 'hp2' : 'hp', n: 10 }) },
  { id: 'potm', n: '10 poções de mana', i: '💧', c: 3, r: 0, mk: c => ({ k: 'pot', id: c.level >= 75 ? 'mp2' : 'mp', n: 10 }) },
  { id: 'ess', n: '5 essências', i: '✨', c: 6, r: 1, mk: () => ({ k: 'mat', id: 'essencia', n: 5 }) },
  { id: 'eq', n: 'Equipamento Raro+ do seu nível', i: '🎁', c: 25, r: 2, mk: c => genItem(pick(slotPool(c.cls)), Math.max(1, c.level | 0), Math.max(2, rarRoll(2)), c.cls, c.cls, 0, true) },
  { id: 'scr', n: 'Gema de poder', i: '💎', c: 40, r: 3, lv: 50, mk: c => rollScroll(c.cls, c.level) },
  { id: 'fw', n: 'Fantasia de arma da sua classe', i: '⚔️', c: 400, r: 4, mk: c => newFz(pick(FWK.filter(k => FZS[k].cl.includes(wfCls(c.cls))))) },
  { id: 'pet', n: 'Mascote surpresa', i: '🐾', c: 600, r: 5, mk: () => rollPet() }];
const ofO = c => { if (!c.of || typeof c.of !== 'object') c.of = { g: {}, sh: '' }; if (!c.of.g) c.of.g = {}; return c.of; };
/** um evento do jogo avança as missões ativas (kill traz o tipo em a.tp) */
function ofEv(c, ev, a) {
  const out = []; if (!c || !c.of || !c.of.g) return out; a = a || {}; const now = Date.now();
  for (const g in c.of.g) { const o = c.of.g[g], q = o.q; if (!q || q.ok || !OFG[g]) continue;
    if (q.end && now > q.end) { o.q = null; out.push({ toast: `⌛ ${OFG[g].s}: o prazo do contrato acabou.`, log: `<span style="color:#ff9a6a">⌛ <b>${OFG[g].n}</b>: o prazo acabou e o contrato foi perdido. Pegue outro no quadro.</span>` }); continue; }
    if (ev === 'kill') { if (!(q.k === 'mob' ? a.tp === q.t : q.k === 'reg' ? regOf(a.x, a.z) === q.reg : q.k === 'boss' && a.boss)) continue; }
    else if (ev !== q.k || q.k === 'mat' || (ev === 'post' && a.np !== q.np)) continue;
    if (q.pv) { const v = String(a.v || ''), t = q.vt = q.vt || {}; if (!v || (t[v] | 0) >= OF_VT[q.k]) { out.push({ toast: `🗡️ ${a.vn || 'Esse jogador'} já contou o máximo neste contrato.` }); continue; } t[v] = (t[v] | 0) + 1; }
    q.n = Math.min(q.need, (q.n | 0) + 1);
    if (q.n >= q.need) { q.ok = 1; delete q.end; out.push({ toast: `${OFG[g].i} ${OFG[g].s}: missão cumprida! Volte ao quadro da guilda.`, sfx: 'questDone', log: `<span style="color:${OFG[g].c}">${OFG[g].i} <b>${OFG[g].n}</b>: "${ofTxt(q)}" cumprida. Entregue ao NPC da guilda para receber.</span>` }); } }
  return out;
}
/** ações da aba "Guildas de Ofício" (NPC com tabs 'oficio') */
function ofAct(c, m, H) {
  const { T, L, F, fail, done, near } = H, g = String(m.g || ''), G = OFG[g], op = m.op, now = Date.now();
  if (op === 'show') { const O = ofO(c); if (g && !(O.g[g] && O.g[g].st)) return fail('Você não faz parte dessa guilda.'); O.sh = g; T(g ? `Rank mostrado: ${G.s}` : 'Rank escondido'); return done(); }
  if (op === 'post') { if (!near(m.npc)) return fail(); const o = ofEv(c, 'post', { np: String(m.npc) }); if (!o.length) return fail(); H.out.push(...o); return done(); }
  if (!G) return fail(); if (op === 'drop') { const o = ofO(c).g[g]; if (!o || !o.q) return fail(); o.q = null; T('Missão abandonada'); return done(); }
  const n = npcById(m.npc); if (!n || !n.tabs.includes('oficio') || (n.of && n.of !== g) || !near(m.npc)) return fail('Fale com um representante dessa guilda.');
  if (c.level < OF_LV) return fail('As guildas aceitam aventureiros a partir do nível ' + OF_LV + '.');
  const O = ofO(c), o = O.g[g], dk = dayKey(now);
  if (op === 'join') { if (o) return fail('Você já começou aqui.'); O.g[g] = { st: 0, r: 0, n: 0, tot: 0, s: 0, rr: 0, d: dk, dn: 0, q: ofEntry(c, g) }; const q = O.g[g].q; if (q.min) q.end = now + q.min * 60000; F('questAccept'); T('📜 Prova de entrada: ' + ofTxt(q)); return done(); }
  if (!o) return fail('Primeiro faça a prova de entrada.');
  if (o.d !== dk) { o.d = dk; o.dn = 0; }
  if (op === 'take') { if (o.q) return fail('Você já tem uma missão desta guilda.'); let q;
    if (!o.st) q = ofEntry(c, g); else { if (o.dn >= OF_DAY) return fail(`Limite de ${OF_DAY} missões por dia nesta guilda. Volte amanhã (04:00).`); q = ofBoard(c, g)[m.i | 0]; }
    if (!q) return fail(); if (q.min) q.end = now + q.min * 60000; if (q.pv) q.vt = {}; o.q = q; F('questAccept'); T('📜 ' + ofTxt(q)); return done(); }
  if (op === 'reroll') { if (!o.st || o.q) return fail(); const cost = c.gm ? 0 : Math.round(dwGold(Math.max(1, c.level)) * .15 / 100) * 100; if (c.gold < cost) return fail('Ouro insuficiente'); c.gold -= cost; o.rr = ((o.rr | 0) + 1) % 1e6; F('coin'); return done(); }
  if (op === 'give') { const q = o.q; if (!q) return fail();
    if (q.k === 'mat') { if (have(c, q.m) < q.need) return fail('Faltam materiais.'); take(c, q.m, q.need); q.ok = 1; }
    if (!q.ok) return fail('A missão ainda não terminou.');
    const P = ofPay(c, g, q); c.gold += P.gold; o.s = (o.s | 0) + P.s; o.q = null; F('coin'); H.xp(P.xp); H.out.push(...questKill(c, '@of'));
    L(`<span style="color:${G.c}">${G.i} <b>${G.n}</b>: +${P.gold.toLocaleString('pt-BR')} 💰, +${P.xp.toLocaleString('pt-BR')} XP e +${P.s} selo${P.s > 1 ? 's' : ''}.</span>`);
    if (q.e) { o.st = 1; if (!O.sh) O.sh = g; F('levelUp'); T(`${G.i} Bem-vindo à ${G.n}! Rank E`); }
    else { o.tot = (o.tot | 0) + 1; o.dn = (o.dn | 0) + 1; o.n = Math.min(9999, (o.n | 0) + P.pt); T(`${G.i} +${P.gold.toLocaleString('pt-BR')} 💰`);
      const u = ofUp(c, o); if (u) { F('levelUp'); T(`🎖️ Promovido! ${G.s}: Rank ${OF_RK[o.r]}`); L(`<span style="color:${G.c}">🎖️ Rank ${OF_RK[o.r]}! Bônus: +${u.gold.toLocaleString('pt-BR')} 💰 e +${u.s} selos.</span>`); H.out.push({ ofup: { g, r: o.r } }); } }
    return done(); }
  if (op === 'buy') { const S_ = OF_SHOP.find(x => x.id === m.id); if (!S_ || !o.st) return fail(); if (o.r < S_.r) return fail('Precisa do rank ' + OF_RK[S_.r] + ' nesta guilda.'); if (S_.lv && c.level < S_.lv) return fail('Precisa do nível ' + S_.lv + '.'); if ((o.s | 0) < S_.c) return fail('Selos insuficientes.'); const it = S_.mk(c); if (!canAdd(c.inv, it)) return fail('Mochila cheia!'); o.s -= S_.c; addItem(c.inv, it); F('coin'); T('Trocado: ' + nm(it)); return done(); }
  return fail();
}
/** limpa o registro salvo (nunca confia no que veio do banco) */
function ofClean(c) { const o = c.of, I = (v, a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)) || 0)); if (!o || typeof o !== 'object' || typeof o.g !== 'object') { delete c.of; return; } const g = {}; for (const k in OFG) { const x = o.g && o.g[k]; if (!x || typeof x !== 'object') continue; const q = x.q; g[k] = { st: x.st ? 1 : 0, r: I(x.r, 0, 6), n: I(x.n, 0, 9999), tot: I(x.tot, 0, 1e6), s: I(x.s, 0, 1e6), rr: I(x.rr, 0, 1e6), d: I(x.d, 0, 1e6), dn: I(x.dn, 0, 99), q: q && typeof q === 'object' && typeof q.k === 'string' && (q.k !== 'mob' || MT[q.t]) && (q.k !== 'mat' || MATS[q.m]) && !q.p ? q : null }; ofUp(c, g[k]); } c.of = { g, sh: g[o.sh] && g[o.sh].st ? o.sh : '' }; }
/** texto sincronizado para os outros verem: "guilda:rank" */
const ofTag = c => { const o = c.of, k = o && o.sh, g = k && o.g[k]; return g && g.st ? k + ':' + (g.r | 0) : ''; };
/* ====================== TORRE DE BRUTUS (v4.68.0) ======================
   100 andares, sempre sozinho (v4.85.0: cada jogador tem a sua torre). Cada andar é uma sala: derrote tudo antes do tempo acabar. Subchefe a cada 5 andares, chefe a cada 10.
   Nível dos monstros = 4 × andar. Começa no andar 1 ou logo depois de um marco (10, 20...) já vencido. A cada 10 andares: descanso e uma Bênção à escolha.
   Prêmio por andar 1× por semana (reinicia segunda, 04:00) + prêmio único na primeira vez. A cada 10 andares do recorde: +1% de XP e ouro PERMANENTE.
   c.tw = { m: recorde, wk: semana, w: andares já premiados na semana ('0'/'1' × 100), bf: melhor andar da semana, bt: tempo total até ele,
     mt: tempo total até o recorde, tm: { 10: s, 20: s... } melhor tempo até cada marco, sv: subida pausada (ao sair, o relógio para; ao voltar, continua do mesmo ponto) } */
const TWN = 100, TW = { lives: 3, near: 15, prize: [100, 60, 40, 15, 15, 15, 15, 15, 15, 15] };
const TORRE = [['crypt', '#7aff9a'], ['lava', '#ff8a2a'], ['void', '#c070ff'], ['storm', '#c8a8ff'], ['palace', '#ffe8a8']].map(([theme, col], i) => ({ id: 'torre' + (i + 1), name: 'Torre de Brutus', icon: '🗼', theme, col, torre: 1, cx: 750 + i * 150, minLevel: 1, price: 0, time: 86400, ilvl: [1, 400],
  rooms: [{ b: [-20, 1560, 20, 1598], open: 0 }], start: { x: 750 + i * 150, z: 1568 }, pa: [0, 1562], pb: [0, 1596], objs: [], titles: {}, stages: [{ k: 'torre', text: 'Suba a torre', room: [-20, 1560, 20, 1598] }] }));
const dgDef = id => DUNGEONS.find(d => d.id === id) || TORRE.find(d => d.id === id);
/** pé da escada para o próximo andar (v4.74.0) */
const twEsc = def => ({ x: def.cx, z: 1596.4, r: 2.4 });
const twDef = f => TORRE[Math.min(4, Math.floor((f - 1) / 20))];
const twLv = f => Math.max(3, f * 4);
/** o que nasce no andar f para n jogadores */
function twFloor(f, n) {
  const M = ofMobs(), L = twLv(f), rng = dwRng(ofHash('torre' + f)), nr = (l, k) => l.slice().sort((a, b) => Math.abs(a.lv - L) - Math.abs(b.lv - L)).slice(0, k), pk = a => a.splice(Math.floor(rng() * a.length), 1)[0].t;
  const c = nr(M.c, L < 40 ? 3 : 6), chefe = f % 10 === 0, sub = !chefe && f % 5 === 0, q = 1 + .5 * (n - 1), N = Math.round((chefe ? 4 : sub ? 6 : 9 + f * .05) * q), a = pk(c), b = pk(c), list = [[a, Math.ceil(N * .6)], [b, Math.floor(N * .4)]];
  if (chefe || sub) list.push([pk(nr(M.b, chefe ? 1 : 3)), 1, 1]);
  return { f, L, chefe, sub, list, secs: chefe ? 240 : sub ? 180 : 120, hp: (1 + .35 * (n - 1)) * (1 + Math.max(0, f - 60) / 40), k: 1 + Math.max(0, f - 60) / 80 };
}
/** prêmio do andar (nível do prêmio = o da torre, no máximo o do jogador + 20) */
/* v4.85.0: cada andar paga sempre mais ouro e XP que o anterior (antes o chefe pagava 3× e o andar seguinte pagava menos; acima do nível do jogador o valor parava de subir). A soma de 10 andares continua parecida; chefes seguem com itens, essências e diamantes a mais */
const twPay = (c, f) => { const L = Math.min(twLv(f), Math.max(1, c.level | 0) + 20), k = 1.3 * (1 + f * .012); return { gold: Math.round(dwGold(L) * .4 * k / 10) * 10 + f * 10, xp: Math.max(10, Math.round(xpNeed(Math.max(1, Math.min(L, c.level | 0))) * .035 * k)) + f }; };
const twFirst = f => (f % 10 === 0 ? Math.round(f / 2) : 0);   // diamantes na primeira vez em cada marco de 10
function twSync(c, now) { const wk = weekKey(now || Date.now()); if (!c.tw || typeof c.tw !== 'object') c.tw = { m: 0 }; const t = c.tw; if (t.wk !== wk) { t.wk = wk; t.w = ''; t.bf = 0; t.bt = 0; } return t; }
const twStarts = c => { const m = (c.tw && c.tw.m) | 0, o = [1]; for (let f = 11; f <= Math.min(TWN, m + 1); f += 10) o.push(f); return o; };
const fmtHms = v => { v = Math.max(0, Math.round(v || 0)); const h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60, z = x => String(x).padStart(2, '0'); return h ? h + ':' + z(m) + ':' + z(v % 60) : m + ':' + z(v % 60); };
/** tempo já contado de quem começa num marco: o melhor tempo dele até ali; sem registro (recorde antigo), o limite de cada andar */
const twBase = (c, f) => { if (f <= 1) return 0; const t = c.tw && c.tw.tm && c.tw.tm[f - 1]; if (t) return t; let a = 0; for (let i = 1; i < f; i++) a += i % 10 === 0 ? 240 : i % 5 === 0 ? 180 : 120; return a; };
/** paga o andar vencido; devolve o que foi ganho (secs = tempo do andar, tot = tempo total desde o andar 1) */
function twClear(c, f, secs, tot) {
  tot = tot || secs;
  const t = twSync(c), out = [], P = twPay(c, f), r = { f, gold: 0, xp: 0, dia: 0, items: [], first: 0, weekly: 0, lvl: 0 }, w = (t.w || '').padEnd(TWN, '0');
  const put = it => { const tx = nm(it) + (it.n > 1 ? ' ×' + it.n : ''); if (addItem(c.inv, it)) r.items.push(tx); else { r.gold += 1000; } };
  if (w[f - 1] !== '1') { r.weekly = 1; t.w = w.slice(0, f - 1) + '1' + w.slice(f); r.gold += P.gold; r.xp += P.xp;
    if (f % 5 === 0) { put({ k: 'pot', id: c.level >= 75 ? 'hp2' : 'hp', n: 5 }); put({ k: 'mat', id: 'essencia', n: 1 + Math.floor(f / 20) }); }
    if (f % 10 === 0) { put(genItem(pick(slotPool(c.cls)), Math.max(1, Math.min(twLv(f), c.level + 5)), Math.max(2, rarRoll(1.2 + f / 60)), c.cls, c.cls, 0, true)); if (f >= 30 && Math.random() < f / 120) put(rollScroll(c.cls, Math.max(50, c.level))); } }
  out.push(...questKill(c, '@tw'));
  if (f % 10 === 0) { t.tm = t.tm || {}; if (!t.tm[f] || tot < t.tm[f]) t.tm[f] = tot; }
  if (f > (t.m | 0) || (f === t.m && (!t.mt || tot < t.mt))) { t.mt = tot; r.rec = 1; }
  if (f > (t.m | 0)) { t.m = f; r.first = 1; r.gold += P.gold; r.dia = twFirst(f); if (r.dia) c.dia = Math.min(DIA_MAX, (c.dia | 0) + r.dia); if (f % 25 === 0) { put(newFz(pick(FWK.filter(k => FZS[k].cl.includes(wfCls(c.cls)) && (f >= 75 ? FZS[k].rar === 3 : 1))))); } }
  if (f > (t.bf | 0) || (f === t.bf && tot < t.bt)) { t.bf = f; t.bt = tot; r.best = 1; }
  if (!c.gm) c.gold = Math.min(GOLD_MAX, c.gold + r.gold); if (r.xp && gainXp(c, r.xp)) { r.lvl = c.level; out.push({ lvl: c.level }); }
  chkTitles(c, out); return { r, out };
}
const twBonus = c => Math.floor(((c.tw && c.tw.m) | 0) / 10) * .01;
const TW_BL = [
  { id: 'furia', i: '🔥', n: 'Fúria', d: '+12% de dano', b: { twdmg: .12 } }, { id: 'olho', i: '🎯', n: 'Olho de Águia', d: '+8% de chance crítica', b: { twcrit: 8 } },
  { id: 'casca', i: '🛡️', n: 'Casca de Pedra', d: '−10% de dano recebido', b: { twshd: .10 } }, { id: 'vento', i: '💨', n: 'Passo do Vento', d: '+6% de esquiva', b: { twev: 6 } },
  { id: 'vigor', i: '❤️', n: 'Vigor', d: 'Cura completa agora e +1 vida', b: {}, heal: 1, life: 1 }, { id: 'tempo', i: '⏳', n: 'Ampulheta', d: '+20 s em cada andar', b: {}, secs: 20 }];
const TW_TIT = { 25: ['Aprendiz da Torre', '#9fe7b0'], 50: ['Escalador da Torre', '#7fd6ff'], 75: ['Senhor da Torre', '#c79bff'], 100: ['Lenda da Torre', '#ffb347'] };
Object.assign(R, { TWN, TW, TORRE, twBase, fmtHms, dgDef, twDef, twEsc, twLv, twFloor, twPay, twFirst, twSync, twStarts, twClear, twBonus, TW_BL, TW_TIT, weekEnd });
/* representantes: cada guilda tem a sede numa cidade e há um Emissário (todas as guildas) em cada uma das 8 cidades. v4.75.0: todos moram em casas (R.CASAS) */
NPCS.push(
  { id: 'of_cac', name: 'Rastreadora Isolde, dos Caçadores', icon: '🏹', x: -12, z: -12, col: '#4a7a3a', tabs: ['oficio', 'vender'], of: 'cac', img: 'skadi', greet: 'Toda fera deixa rastro. Mostre que sabe segui-lo e terá lugar entre os Caçadores.', hat: '#2f5a2a' },
  { id: 'of_her', name: 'Capitão Leandro, dos Heróis', icon: '🛡️', x: -6, z: -13, col: '#b08a2a', tabs: ['oficio', 'vender'], of: 'her', img: 'valen', greet: 'Um herói é só alguém que não recuou. Quer provar que é um?', hat: '#8a6a1a' },
  { id: 'of_ass', name: 'Véu, dos Assassinos', icon: '🗡️', x: 0, z: -13.5, col: '#6a2a4a', tabs: ['oficio', 'vender'], of: 'ass', img: 'vc_vulkar', greet: 'Nomes, prazos e silêncio. É só disso que cuidamos aqui.', hat: '#2a1020' },
  { id: 'of_exp', name: 'Cartógrafa Elia, dos Exploradores', icon: '🧭', x: 6, z: -13, col: '#3a8aa0', tabs: ['oficio', 'vender'], of: 'exp', img: 'kira', greet: 'Meus mapas têm muitos espaços em branco. Ajude-me a preenchê-los.', hat: '#1f5a70' },
  { id: 'of_art', name: 'Mestra Dorothea, dos Artesãos', icon: '⚒️', x: 12, z: -12, col: '#a8622a', tabs: ['oficio', 'vender'], of: 'art', img: 'vc_kessa', greet: 'Reino nenhum fica de pé sem quem o construa. Traga material e disposição.', hat: '#6a3a1a' });
for (const [i, im] of [['a', 'capitao'], ['s', 'arauto_s'], ['n', 'bjorn'], ['v', 'arauto_v'], ['m', 'torg'], ['p', 'mare_pesc'], ['u', 'anselmo'], ['c', 'arauto_a']]) { const p = { x: 0, z: 0 }; NPCS.push({ id: 'of_' + i, name: 'Emissário das Guildas', icon: '🎖️', x: p.x, z: p.z, col: '#8a6a3a', tabs: ['oficio', 'vender'], img: im, greet: 'Represento as cinco guildas nesta cidade. Pegue e entregue missões aqui mesmo.', hat: '#5a4420' }); }
const naCasa = () => { for (const n of NPCS) { const q = R.CASA[n.id]; if (q) { n.x = q[8]; n.z = q[9]; } } }; naCasa();   // v4.75.0
Object.assign(R, { OF_RK, OF_COL, OF_NEED, OF_DAY, OF_LV, OF_DN, OFG, OF_SHOP, ofPvp, OF_VT, ofBoard, ofEntry, ofUpPay, ofTxt, ofPay, ofEv, ofSell, ofTag, ofMobs, ofSede: g => { const n = NPCS.find(x => x.of === g), C = n && WORLD.cityAt(n.x, n.z, 20); return C ? C.name || C.n : ''; } });

/* ====================== v4.70.0 — MISSÕES NOVAS ======================
   @evento = conta uma atividade em vez de um monstro (dwEv: @dg @wb @bau @enh @craft @pot @sock; @boss = qualquer chefe; @tw = andar da torre; @of = missão entregue às Guildas de Ofício).
   via = entregas: falar com cada NPC da lista (ação 'qn'). História: atos VI a VIII (hs59 em diante). Ravena (lenda): caçadas de lendas. Nina (nina): cartas. */
Object.assign(QNAME, { '@dg': 'calabouços concluídos', '@wb': 'Chefes de Mundo', '@bau': 'baús do tesouro', '@enh': 'aprimoramentos', '@craft': 'itens forjados', '@pot': 'poções usadas', '@sock': 'gemas engastadas', '@boss': 'chefes', '@tw': 'andares da torre', '@of': 'missões das guildas', '@inv': 'invasões defendidas', '@via': 'entregas' });
STORY_ACTS.push('Ato VI — A Maré do Vazio', 'Ato VII — O Reino dos Ossos', 'Ato VIII — O Trono do Céu');
const LGQ = [];
{ const G = r => r < 50 ? r * 250 : r < 75 ? r * r * 2 : r < 100 ? r * r * 15 : r * r * 25;
  const S = [
  [5, 'capitao', 151, '@tw', 5, 'O Peso da Ordem', 'A rachadura fechou, mas o Vazio não morreu: ele caiu em estilhaços pelo mundo. Antes de caçá-los, treine com Brutus: vença 5 andares da torre.'],
  [5, 'vc_ashen', 154, 'vc_cav', 50, 'Vozes na Cinza', 'Os cavaleiros repetem uma palavra que eu nunca escrevi: maré. Cale 50 deles antes que alguém responda.', { pot: { hp: 15 } }],
  [5, 'solveig', 158, 'dg_vm2', 1, 'O que Ele Engoliu', 'O Devorador comeu um dos estilhaços. Volte ao Abismo, derrote-o e me traga o que restou dentro dele.'],
  [5, 'orion', 163, '@dg', 3, 'Livros Afogados', 'Os antigos já viram uma maré negra. O que escreveram sobre ela está perdido nos calabouços. Conclua 3 deles e traga as páginas.', { sp: 1 }],
  [5, 'mare_chefe', 169, 'b_cara', 30, 'A Maré Escura', 'Um estilhaço caiu no mar, bem diante da vila. Desde então os caranguejos saem da água com os olhos pretos. Elimine 30.'],
  [5, 'mare_pesc', 176, 'b_ser', 30, 'O Mar Está Fugindo', 'As serpentes sobem a costa como quem foge de algo pior. Afaste 30 e descubra de onde elas vêm.', { pot: { hp: 15 } }],
  [5, 'mare_chefe', 182, 'dg_wboss', 1, 'O Navio que Chegou Antes', 'O estilhaço afundou ao lado de um navio velho e acordou o que dormia no casco. Derrote o Leviatã Ancestral.', E('weapon', 184, 3)],
  [5, 'mare_pesc', 190, 'b_sac', 30, 'Rezas para o Fundo', 'As sacerdotisas rezam para o estilhaço, e ele responde. Interrompa 30 orações.'],
  [5, 'mare_chefe', 196, 'dg_gboss', 1, 'A Rainha e o Estilhaço', 'A Rainha das Marés usa o estilhaço como coroa. Tire-o dela. Se ela vencer, não haverá mais praia.', { ...E('armor', 198, 3), sp: 2 }],
  [6, 'um_morwen', 202, 'um_zb', 35, 'Quem Recolhe os Mortos', 'O mar devolveu os afogados, e eles não querem descansar. Elimine 35 no cais: alguém os chama do interior.'],
  [6, 'um_coveiro', 214, 'um_cvg', 35, 'Covas Vazias', 'Contei as covas: faltam mil e doze. Todas marcham na mesma direção. Pare 35 delas e veja o brasão que carregam.', { pot: { hp: 20 } }],
  [6, 'um_padre', 226, 'um_fant', 35, 'O Nome na Névoa', 'Os fantasmas sussurram o nome de um rei. Liberte 35 almas e eu saberei qual.'],
  [6, 'um_estudiosa', 238, 'um_brut', 35, 'Medidas de um Buraco', 'Esta cratera tem a forma exata de um estilhaço do Vazio. Limpe 35 brutos do fosso para eu descer com os instrumentos.', { sp: 1 }],
  [6, 'um_estudiosa', 246, 'u3_boss', 1, 'Um Coração sem Dono', 'O segundo estilhaço criou carne em volta de si. Destrua O Coração Podre e o reino vai sangrar.', E('helmet', 248, 3)],
  [6, 'um_brasa', 254, 'um_esp', 35, 'Raízes que Obedecem', 'A floresta inteira se curva para o mausoléu. Abata 35 pantanosos espinhentos e abra a estrada do sul.'],
  [6, 'um_ermitao', 266, 'u4_boss', 1, 'O Cavalo do Rei', 'Reis precisam de montaria. A dele espera no fundo do meu lago. Derrote o Corcel Abissal antes que o chamem.', { pot: { hp: 20 } }],
  [6, 'um_paladino', 282, 'um_cei', 35, 'O Jardim das Foices', 'Os ceifadores guardam o portão do mausoléu. Fui eu que os treinei. Elimine 35, e não me conte os nomes.', { sp: 2 }],
  [6, 'um_paladino', 296, 'um_b3', 1, 'O Fim do Rei Caveira', 'O terceiro estilhaço está na coroa. Derrube o Rei Caveira e solte o meu juramento.', { ...E('weapon', 299, 3), sp: 3 }],
  [7, 'ce_cmd', 302, 'ce_lobo', 35, 'A Luz que Subiu', 'Quando a coroa quebrou, uma luz negra subiu ao céu. Os lobos dos ventos foram os primeiros a enlouquecer. Elimine 35.'],
  [7, 'ce_teo', 316, 'ce_serp', 35, 'O Mural Quebrado', 'Este mural mostra um dragão de guarda diante de um trono vazio. Falta um pedaço. Afaste 35 serpentes para eu procurar.', { pot: { hp: 20 } }],
  [7, 'ce_abade', 328, 'ce_guar', 35, 'Ordens de Ninguém', 'A guarda obedece a uma voz que vem do trono, mas o trono está vazio há mil anos. Detenha 35 guardas.'],
  [7, 'ce_cmd', 344, 'c3_boss', 1, 'A Fortaleza sem Bandeira', 'A fortaleza baixou a nossa bandeira. Quem manda lá dentro não é mais dos nossos. Vença o Campeão do Céu.', E('armor', 346, 3)],
  [7, 'ce_kael', 356, 'ce_cav', 35, 'Vigília na Tempestade', 'De onde eu vigio dá para ver o trono. Ontem ele piscou. Segure 35 cavaleiros enquanto eu mando o aviso.', { pot: { hp: 20 } }],
  [7, 'ce_lume', 370, 'ce_col', 35, 'O que o Cristal Mostrou', 'Vi o último estilhaço: ele não caiu. Ele voltou para casa. Quebre 35 colossos e me traga o cristal mais claro.', { sp: 2 }],
  [7, 'ce_seraph', 384, 'c5_boss', 1, 'A Sala do Trono', 'O Vazio nasceu aqui, quando o primeiro rei do céu quis viver para sempre. Limpe o palácio dele.', E('helmet', 386, 3)],
  [7, 'ce_seraph', 394, 'ce_val', 35, 'As que Ficaram', 'Minhas irmãs juraram guardar o trono até o fim. Dê a 35 delas o fim que elas merecem.', { sp: 3 }],
  [7, 'capitao', 399, 'ce_b3', 1, 'O Último Amanhecer', 'O Dragão Celeste carrega o último estilhaço no peito. Subimos juntos até onde minhas pernas deixam. O resto é com você, Guardião.', { ...E('weapon', 400, 3), sp: 5, dia: 300 }]];
  S.forEach(([a, npc, rec, tg, qty, t, d, x], i) => { const q = { id: 'hs' + (59 + i), main: 1, act: a, npc, t, d, tg, qty, rec, need: rec, rw: { xp: Math.round(xpNeed(rec) * (qty === 1 ? .8 : .6)), gold: G(rec), ...(x || {}) } }; QUESTS.push(q); MAINQ.push(q); });
  const LG = [
  [10, '@boss', 3, 'O Primeiro Rastro', 'Toda lenda começa com um bicho grande e alguém teimoso. Derrote 3 chefes, de qualquer região.', { pot: { hp: 5 } }],
  [20, 'golem', 3, 'Pedra que Caminha', 'Dizem que o Golem Ancião não cai duas vezes para a mesma pessoa. Prove o contrário: três vezes.', { dia: 10 }],
  [30, 'dragao', 2, 'Hálito de Fogo', 'Meu mestre perdeu a barba para o Dragão Rubro. Vingue-a duas vezes.', { sp: 1 }],
  [40, '@boss', 15, 'Quinze Troféus', 'Minha parede tem espaço para quinze cabeças. Chefes de qualquer região servem.', { dia: 20 }],
  [50, '@wb', 1, 'O Dia em que o Chão Tremeu', 'Quando um Chefe de Mundo aparece, até os covardes ouvem. Ajude a derrubar 1.', { sp: 1 }],
  [60, '@dg', 3, 'Onde Não Bate Sol', 'As melhores lendas moram embaixo da terra. Conclua 3 calabouços.', { dia: 30 }],
  [75, 'farao', 2, 'O Rei que Não Aceita Morrer', 'O Faraó Imortal faz jus ao nome. Derrote-o 2 vezes para ele aprender.', { sp: 1 }],
  [90, '@tw', 10, 'Degraus de Brutus', 'Caçador que não treina vira caça. Vença 10 andares da Torre de Brutus.', { dia: 40 }],
  [100, 'dragao_gelo', 2, 'Escamas de Inverno', 'O Dragão Glacial troca de pele depois de cada derrota. Preciso de duas peles.', { sp: 2 }],
  [125, '@wb', 5, 'Cinco Terremotos', 'Uma vez é sorte. Ajude a derrubar 5 Chefes de Mundo.', { dia: 60 }],
  [150, '@boss', 40, 'A Parede Não Basta', 'Aluguei a casa do lado. Traga mais 40 chefes.', { sp: 2 }],
  [180, 'b_boss1', 2, 'O Capitão de Coral', 'Um pirata que o mar não quis. Afunde o Capitão Barba-Coral 2 vezes.', { dia: 80 }],
  [215, 'b_boss2', 2, 'O Filhote', 'Chamam o Leviatã de "jovem". Vá ver o tamanho do jovem. Duas vezes.', { sp: 2 }],
  [250, '@dg', 15, 'Mapa das Profundezas', 'Quero um mapa de tudo o que existe embaixo de nós. Conclua 15 calabouços.', { dia: 100 }],
  [285, 'um_b2', 2, 'Cascos sem Cavaleiro', 'O Corcel da Morte procura quem o monte. Convença-o a desistir, 2 vezes.', { sp: 3 }],
  [340, 'ce_b1', 3, 'A Rainha Acima das Nuvens', 'A Rainha dos Grifos nunca pousou diante de um humano. Derrube-a 3 vezes.', { dia: 150 }],
  [380, 'ce_b2', 3, 'A Última Lenda', 'Só falta o Titã da Tempestade. Vença-o 3 vezes e a próxima história que eu contar será a sua.', { dia: 300, sp: 5, wfz: 1 }]];
  LG.forEach(([rec, tg, qty, t, d, x], i) => { const q = { id: 'lg' + (i + 1), npc: 'lenda', t, d, tg, qty, rec, need: rec, rw: { xp: Math.round(xpNeed(rec) * .5), gold: Math.round(G(rec) * 1.5), ...x } }; QUESTS.push(q); LGQ.push(q); });
  const NI = [
  [2, ['elda', 'lyra', 'brum'], 'Três Cartas e um Bolo', 'Torci o pé e a bolsa está cheia. Leve a receita da Vovó Elda, o mapa da Lyra e o bolo do Brum. Não coma o bolo.', { pot: { hp: 5 } }],
  [10, ['anselmo', 'kira'], 'Velas e Corda', 'O Padre Anselmo pediu velas; a Kira, corda. Se trocar as encomendas, os dois vão reclamar.', { pot: { hp: 5 } }],
  [16, ['torg', 'yuki'], 'Uma Carta que Cheira a Orc', 'O Chefe Torg escreveu para o Ermitão Yuki. Ninguém sabe por quê. Leve também a resposta do Yuki... já veio pronta.', { dia: 5 }],
  [24, ['vulkan', 'orion', 'valen'], 'Correspondência de Sábios', 'Vulkan, Orion e Valen discutem por carta há dois anos. Esta é a parte em que todos têm razão.', { pot: { hp: 10 } }],
  [50, ['khalid', 'nadir', 'neferu'], 'Selo de Solara', 'Cartas para o deserto: Khalid, Nadir e Neferu. Proteja o papel do sol.', { dia: 10 }],
  [60, ['ibrahim', 'zafira', 'anuket', 'hamid'], 'Areia nas Botas', 'Mais quatro para Solara: Ibrahim, Zafira, Anuket e Hamid. O Hamid paga com moedas de três mil anos.', { pot: { hp: 10 } }],
  [76, ['astrid', 'bjorn', 'skadi'], 'Tinta Congelada', 'No Reino Congelado a tinta vira pedra. Entregue rápido: Asgeir, Bjorn e Skadi.', { dia: 15 }],
  [92, ['hilda', 'ingrid', 'leif', 'solveig', 'odin'], 'O Correio do Inverno', 'Cinco cartas, cinco pontas do norte: Halvar, Ingrid, Leif, Solveig e Odin.', { sp: 1 }],
  [102, ['vc_ignis', 'vc_pyra', 'vc_obsid', 'vc_magnus'], 'Papel à Prova de Fogo', 'Papel especial para Vulcânia: Ignis, Pyra, Obsid e Magnus. Se queimar, foi você que segurou torto.', { dia: 20 }],
  [126, ['vc_cinder', 'vc_vulkar', 'vc_ashen', 'vc_drakon'], 'Notícias da Cinza', 'Cinder, Vulkar, Ashen e Drakon não recebem uma carta desde o último inverno. Lembre a eles que existimos.', { sp: 1 }],
  [170, ['mare_chefe', 'mare_pesc'], 'Garrafas ao Mar', 'Iara e Joca preferem mensagens em garrafas. Não jogue: entregue.', { dia: 25 }],
  [202, ['um_morwen', 'um_padre', 'um_coveiro'], 'Cartas para Quem Restou', 'Morvan, Osric e Aldo ficaram nas Terras Mortas quando todos partiram. As famílias deles escreveram.', { sp: 2 }],
  [262, ['um_brasa', 'um_ermitao', 'um_estudiosa', 'um_paladino'], 'O Carteiro dos Mortos', 'Brasa, o Ermitão, Lívia e Sir Aldric. Quatro cartas que ninguém quis levar. Você é meu melhor carteiro.', { dia: 40 }],
  [304, ['ce_cmd', 'ce_aura', 'ce_sylvan', 'ce_teo'], 'Correio Aéreo', 'Consegui um selo para as ilhas do céu! Aeris, Aura, Sylvana e Téo.', { sp: 2 }],
  [390, ['ce_abade', 'ce_bento', 'ce_kael', 'ce_lume', 'ce_seraph'], 'A Última Bolsa', 'Celestino, Bento, Kael, Lume e Seraphiel. Depois disso não existe endereço em Valdoria que você não conheça.', { sp: 3, dia: 100 }]];
  NI.forEach(([rec, via, t, d, x], i) => { QUESTS.push({ id: 'ni' + (i + 1), npc: 'nina', t, d, tg: '@via', via, qty: via.length, rec, need: rec, rw: { xp: Math.round(xpNeed(rec) * .25), gold: Math.round(G(rec) * .8), ...x } }); }); }
NPCS.push(
  { id: 'lenda', name: 'Ravena, a Caçadora de Lendas', icon: '🏆', x: -4, z: 3.5, col: '#7a2f3a', tabs: ['missoes'], img: 'lyra', greet: 'Eu conto histórias de caçadas. As melhores são as que ainda não aconteceram.', hat: '#3a1a20' },
  { id: 'nina', name: 'Nina, a Mensageira', icon: '✉️', x: 3, z: 7.5, col: '#3a6aa8', tabs: ['missoes'], img: 'zafira', greet: 'Carta, pacote, recado, segredo: eu levo tudo. Bom... levava. Olha o meu pé!', hat: '#2a4a78' });
naCasa();
Object.assign(R, { LGQ });

/* ====================== v4.71.0 — EVENTOS DO MUNDO ======================
   Horários de Brasília. GH = Hora Dourada (+50% XP e ouro dos monstros). IV = Invasão do Vazio (fenda a leste de Aurora, 3 ondas; cada golpe vale 1, crítico 2: qualquer nível ajuda igual).
   ANV = Ano Novo (28/12 a 06/01): fogos caem dos monstros; soltar dá faíscas, e as faíscas valem presentes. Servidor: eventos.ts. */
const evClock = (H, now) => { const D = 864e5, B = 3 * 36e5, d0 = Math.floor((now - B) / D) * D + B, o = []; for (const d of [-1, 0, 1]) for (const h of H) { const [a, b] = h.split(':'); o.push(d0 + d * D + a * 36e5 + b * 6e4); } return o.sort((x, y) => x - y); };
const GH = { at: ['11:00', '17:00', '19:30', '22:30'], len: 30 * 6e4, k: .5, force: 0 };
const ghEnd = now => { now = now || Date.now(); if (now < GH.force) return GH.force; const s = evClock(GH.at, now).find(t => now >= t && now < t + GH.len); return s ? s + GH.len : 0; };
const ghOn = now => !!ghEnd(now), ghK = now => ghOn(now) ? GH.k : 0, ghNext = now => evClock(GH.at, now || Date.now()).find(t => t > (now || Date.now()));
const IV = { at: ['10:15', '16:15', '20:10'], len: 8 * 6e4, x: 84, z: 1, id0: 2500000, min: 10, pFz: .3, place: 'diante do portão leste da Vila Aurora' };
const ivNext = now => evClock(IV.at, now).find(t => t > now);
const ivPay = (lv, k, win) => ({ gold: Math.round(dwGold(lv) * 2 * k / 1000) * 1000, xp: Math.round(xpNeed(Math.max(1, lv)) * .18 * k), dia: win ? 5 : 0 });
{ const mk = (k, b, lk, o) => { const M = Object.assign({}, MT[b], { iv: 1, lk, nq: 1, lv: [1, 1], hp: 6, def: 0, eva: 0, xp: 0, gold: [0, 0], mats: {}, eq: 0, pot: 0, aggro: 16, leash: 34, boss: false }, o); delete M.wb; delete M.dg; delete M.rise; MT[k] = M; OG[k] = OG[b]; QNAME[k] = o.n; };
  mk('iv_a', 'vc_cav', 'vc_cav', { n: 'Soldado do Vazio', atk: .55, spd: 3.1, tint: '#9a6aff' });
  mk('iv_b', 'vc_dem', 'vc_dem', { n: 'Garra do Vazio', atk: .7, spd: 3.3, tint: '#7a3aff' });
  mk('iv_g', 'dg_vboss', 'dg_vboss', { n: 'General do Vazio', atk: 1.1, boss: true, spd: 2.7, aggro: 26, leash: 40 }); }
/** ataque de um monstro comum do nível do jogador (a invasão bate em cada um conforme o nível dele) */
let _ivA = null; const ivAtk = lv => { if (!_ivA) { _ivA = []; for (const z of ZONES) { const T = MT[z.t]; if (T && !T.boss && !T.wb && !T.dummy && !T.chest && T.lv && T.atk > 3) _ivA.push([(T.lv[0] + T.lv[1]) / 2, T.atk]); } } let b = _ivA[0], d = 1e9; for (const q of _ivA) { const e = Math.abs(q[0] - lv); if (e < d) { d = e; b = q; } } return b[1]; };
MATS.fogos = { n: 'Fogo de Artifício', i: '🎆', v: 50 };
const ANV = { ini: Date.UTC(2026, 11, 28, 3), end: Date.UTC(2027, 0, 7, 3), vir: Date.UTC(2027, 0, 1, 3), p: .05, pb: 3 };
const anOn = now => { now = now || Date.now(); return now >= ANV.ini && now < ANV.end; };
const AN_M = [[10, 'ouro', 3], [25, 'dia', 10], [50, 'ouro', 8], [80, 'dia', 25], [120, 'arma', 1], [180, 'dia', 50], [250, 'fz', 1]];
const anTxt = (c, q) => q[1] === 'ouro' ? '💰 ' + (dwGold(c.level) * q[2]).toLocaleString('pt-BR') + ' de ouro' : q[1] === 'dia' ? '💎 ' + q[2] + ' diamantes' : q[1] === 'arma' ? '⚔️ 1 fantasia de arma da sua classe' : '🎭 1 fantasia de personagem (sorteada)' + ' + título “Estrela de 2027”';
function anAct(c, m, H) {
  const { T, L, F, fail, done, out } = H; if (!anOn()) return fail('O evento de Ano Novo acontece de 28/12 a 06/01.'); const a = c.an = c.an || { p: 0, g: 0 };
  if (m.op === 'solta') { const n = Math.min(m.n === 10 ? 10 : 1, have(c, 'fogos')); if (n < 1) return fail('Você não tem fogos. Eles caem dos monstros durante o evento.'); take(c, 'fogos', n); a.p = Math.min(99999, (a.p | 0) + n); out.push({ fw: n }); return done(); }
  if (m.op === 'pega') { const i = m.i, q = AN_M[i]; if (!Number.isInteger(i) || !q || (a.g >> i) & 1 || (a.p | 0) < q[0]) return fail(); let it = null;
    if (q[1] === 'arma') it = rollFw(c); if (q[1] === 'fz') { const K = Object.keys(FZS).filter(k => !FZS[k].wv && !FZS[k].gm); it = newFz(pick(K)); }
    if (it && !addItem(c.inv, it)) return fail('Mochila cheia!'); a.g |= 1 << i; if (q[1] === 'ouro') c.gold = Math.min(GOLD_MAX, c.gold + dwGold(c.level) * q[2]); if (q[1] === 'dia') c.dia = Math.min(DIA_MAX, (c.dia | 0) + q[2]); if (q[1] === 'fz') c.an27 = 1;
    F('rare'); T('🎁 ' + (it ? nm(it) : anTxt(c, q))); L('<span style="color:#ffd24a">🎆 Presente de Ano Novo: ' + (it ? nm(it) : anTxt(c, q)) + '</span>'); return done(); }
  return fail(); }
{ const n = NPCS.find(n => n.id === 'evento'); n.tabs.push('anovo'); }
Object.assign(R, { GH, ghEnd, ghOn, ghK, ghNext, IV, ivNext, ivPay, ivAtk, evClock, ANV, anOn, AN_M, anTxt });
Object.assign(R, { TKH, MDL, MDIX, mdSk, tkCura, tkDaVida, temVida, TK, TKA, TKF, TKCR, TV_LV, TV_RESET, tvOn, tvForma, tvSk, tkNos, tkTxt, TKR, TKPC, tkMax, tkUsed, tkOps, tkWhy, tkClean, tkFx, tkVale });Object.assign(R, { DEBUFFS });Object.assign(R, { SKY, raceStep, windBest, WXN, CE_REG, DG_DIFF, dgDiffXp, dgDiffGold, dgDiffChance, dgDiffBoost, organizeList, axPerfect, HUNT, huntItem, huntRoll, REGN, WINGS, WG_MAXSL, WG_IL, WGEMS, newWg, wbq, wgUnlocked, wgBossKill, SK_SLOW, skSlow, LOOK, LK_DEF, LOOK_VER, lkCanEdit, lkOk, lkParse, lkStr, lkFix, AXN, ASTRAL, setOG, ASTRAL_P, ASTRAL_V, astralMo, rollAstralAttr, astralBest, astralBestAttr, axList, NATIONS, NAT_LV, NAT_RW, WAR, warIn, MAINQ, qChain, qOpen, storyNext, STORY_ACTS, EVT, evtOn, evtPack, purgeExp, PVP, pvpK, DUEL, ARENA, arenaIn, arenaPrize, weekEnd, guildPrize, SPEC_LV, SPEC_COST, SPEC_RESET, SPQ, SPECS, specOf, spEv, GUILD, GP, GTIERS, guildLv, guildCap, guildChest, guildNeed, guildNameOk, guildTagOk, dgGrid, dgCell, dgWalk, dgRoomAt, dgPorts, DGCS, WBOSS, wbSlots, wbCur, wbNext, wbById, genRelic, rarOf, DWT, DCH, WCH, REGN, dayKey, weekKey, dwSync, dwEv, dwChestLoot, dwSecs, dwGold, regOf, hkeyOf, GRADES, GEMS, GEMD, GCAP, GCAPL, EXT_PRICE, MAX_SLOTS, gemVal, gemTxt, gemCat, schoolOf, gemTotals, rollScroll, OGK, SETB, BLAB, setBonus, setCounts, setInfo, setTf, GOLD_MAX, animMs, castMs, tierOf, TIERC, TIERC2, ANIM, GM_GOLD, gmChar, titleList, titleInfo, titleHave, dgDone, brightProg, MAXPLUS, TCOL, genCape, isMag, capeKind, CAPEWHO, CPN, CMN, defBar, cleanBar, skCost, luckOf, canSkillUp, OG, keyBase, validKey, eqKey, apOf, originFor, BRN, ERN, DUNGEONS, dgChestLoot, xpNeed, PTS_PER_LEVEL, MAX_LEVEL, GOLD_CAP_PER_LEVEL, XN, RAR, SLOTS, STN, WN, AN, HN, BN, RN, SHN, SUF, MATS, POTS, MAXRANK, CLASSES, MT, ZONES, QUESTS, QNAME, RECIPES, NPCS,
  SK_MAX, XBAG_N, XBAG_MS, bagFit, SHOPS, eff, nm, sellPrice, tixHave, tixTake, tixGive, PETS, PRAR, PGEMS, FZS, FXN, mkNav, FWK, FW_DROP, rollFw, WVN, WVP, WVE, LANCA, FOICE, FZ_PRICE, fzPrice, newFz, MTS, MT_PRICE, MT_SPD, mtPrice, mtSpd, newMt, DIA_MAX, DIA_GOLD, DIA_XMAX, AMP_ATK, CLS_OFF, PET_IL, PET_MAXSL, PET_EQ, PET_DROP, PET_DROP_LV, newPet, rollPet, petWants, cleanPcf, PCF0, breakReturn, rollBossAttr, XA, xaName, xaEff, defRoll, flatRed, leech, CRIT_CAP, upRate, upCost, slotPool, rarRoll, genItem, canAdd, addItem, have, take, stats, skStat, FINISH_LUCK, TIX_DG, BASIC_HI, INV_SIZE, STASH_SIZE, UP_DROP, hitDamage, xpFor, rollLoot, gainXp, questKill, newChar, cleanItem, migrate, migrateStash, act, npcById });
root.RULES = R;
/* v4.3: monstros maiores em relação ao personagem. MON_SZ = fator de tamanho por monstro (1.5 = +50%; 2.25 = +50% duas vezes).
   sc = escala do modelo; h = altura da barra de nome (só o cliente usa). Aplicado DEPOIS de todas as variações (que copiam o MT base), para não aumentar os derivados. */
const MON_SZ = { esqueleto: 1.5, orc: 1.5, demonio: 1.5, au_gra: 1.5, vc_gol: 1.5, mumia: 1.5, chacal: 1.5, b_gol: 1.5,   // Esqueleto Amaldiçoado, Orc Guerreiro, Demônio Flamejante, Golem de Granito, Golem de Lava, Múmia Ancestral, Guardião Chacal, Golem de Coral
  esq_gelo: 1.5, b_pir: 1.5,   // Esqueleto Congelado, Pirata Afogado
  barbaro: 2.25, b_sac: 2.25 };   // Bárbaro das Neves, Sacerdotisa Abissal
for (const k in MON_SZ) { const m = MT[k]; m.h = Math.round(m.h * MON_SZ[k] * 10) / 10; m.sc = Math.round((m.sc || 1) * MON_SZ[k] * 100) / 100; }

/* v4.10.1: DIA E NOITE pelo relógio (igual para todos, cliente e servidor): ciclo de 48 min = 30 de dia, 3 anoitecendo, 12 de noite, 3 amanhecendo.
   nightF(t) = 0 (dia) … 1 (noite cheia). À noite, nos mapas abertos (não nos calabouços), os monstros ficam mais agressivos (NIGHT_AGGRO). */
const DAYN = { cyc: 48, day: 30, dusk: 3, night: 12, dawn: 3 };
const nightF = (t) => { const m = (((t || Date.now()) / 60000) % DAYN.cyc + DAYN.cyc) % DAYN.cyc, a = DAYN.day, b = a + DAYN.dusk, c = b + DAYN.night;
  return m < a ? 0 : m < b ? (m - a) / DAYN.dusk : m < c ? 1 : 1 - (m - c) / DAYN.dawn; };
const NIGHT_AGGRO = { range: 1.6, leash: 1.4, atkSpd: 1.18 };   // à noite: percebe de 60% mais longe, persegue 40% mais longe, ataca 18% mais rápido
Object.assign(R, { DAYN, nightF, NIGHT_AGGRO });


/* ====================== v4.11.0: GUERRA DAS NAÇÕES (arena estilo MOBA, até 15 × 15) ======================
   Mapa separado em x > 2600 (centro em NW.x, NW.z). Três rotas: topo (Nevasca), meio (Solara) e baixo (Vulcânia).
   Base inicial de cada nação num canto, com muros e 3 portas de energia; 7 bases neutras com guardião + cristal.
   Coordenadas das listas abaixo são relativas ao centro do mapa. A nação 2 é o espelho (−x, −z) da nação 1. */
/* v4.21.0: ARENA DA SOBREVIVÊNCIA (estilo Vampire Survivors) — mapa separado em x≈5000, uma arena por jogador (faixas em z). A partida roda no navegador;
   o servidor só controla entrada (2/dia), a faixa, o tempo real e o prêmio (1 milhão de ouro por minuto a partir de 5 min, teto de 30 min). */
R.SV = { x: 5000, H: 105, gap: 240, slots: 40, perDay: 2, minMin: 5, perMin: 1e6, maxMin: 0, gmOnly: false };   // v4.21.1: maxMin 0 = sem limite de tempo
R.svDay = (t) => new Date(t - 3 * 3600e3).toISOString().slice(0, 10);

const NW = { x: 3000, z: 0, H: 126, minLv: 100, id0: 3000000, buyP: 5e6, rpP: 1e6, team: 15, every: 4 * 3600e3, off: 3600e3, join: 10 * 60e3, wait: 60e3, fill: 20e3, gateMin: 7 * 60e3, len: 60 * 60e3,
  resp: 20e3, cap: 15e3, capR: 9, actR: 10, wall: 1.1, xpBonus: 0.2, prize: [50e6, 35e6, 20e6, 15e6, 10e6], buffMs: 5 * 60e3,
  pts: { gdmg: 20000, pdmg: 3000, pkill: 2, gkill: 5, cap: 2 } };
NW.HOME = { 1: { x: -104, z: -104 }, 2: { x: 104, z: 104 } };
/* bases: k = guardião (chefe do bioma), r = raio da plataforma, lane = rota, m = força (vida/ataque) */
NW.BASES = [
  { id: 0, n: 'Bastião do Norte', lane: 'top', x: -104, z: 0, r: 10, k: 'yeti_rei', m: 1 },
  { id: 1, n: 'Torre da Nevasca', lane: 'top', x: 0, z: 104, r: 10, k: 'yeti_rei', m: 1 },
  { id: 2, n: 'Obelisco do Sol', lane: 'mid', x: -46, z: -46, r: 10, k: 'colosso', m: 1 },
  { id: 3, n: 'Templo Central de Solara', lane: 'mid', x: 0, z: 0, r: 17, k: 'farao', m: 2.2, big: 1 },
  { id: 4, n: 'Pirâmide do Ocaso', lane: 'mid', x: 46, z: 46, r: 10, k: 'colosso', m: 1 },
  { id: 5, n: 'Forja das Cinzas', lane: 'bot', x: 0, z: -104, r: 10, k: 'vc_ifrit', m: 1 },
  { id: 6, n: 'Caldeira Rubra', lane: 'bot', x: 104, z: 0, r: 10, k: 'vc_ifrit', m: 1 },
  { id: 7, n: 'Fortaleza de Kharzun', lane: 'home', x: -106, z: -106, r: 8, k: 'au_tita', m: 1.5, home: 1 },
  { id: 8, n: 'Fortaleza de Azurath', lane: 'home', x: 106, z: 106, r: 8, k: 'au_tita', m: 1.5, home: 2 },
  { id: 9, n: 'Cidadela do Gelo Eterno', lane: 'top', x: -104, z: 104, r: 11, k: 'golem_gelo', m: 1.3 },   /* v4.11.2: quinas do topo e de baixo (3 bases por rota) */
  { id: 10, n: 'Forte do Magma', lane: 'bot', x: 104, z: -104, r: 11, k: 'vc_colosso', m: 1.3 }];
/* guardiões de cada base (posição relativa ao cristal) — a base inicial tem 2 */
NW.GPOS = { 7: [[7, 2], [2, 7]], 8: [[-7, -2], [-2, -7]] };
NW.GOFF = [0, -5];   /* bases neutras: guardião um pouco à frente do cristal */
/* portais de renascimento das bases iniciais (2 cada) */
NW.SPAWN = { 1: [{ x: -117, z: -109 }, { x: -109, z: -117 }], 2: [{ x: 117, z: 109 }, { x: 109, z: 117 }] };
/* muros [x1,z1,x2,z2] e portas de energia { id, nat, a:[x1,z1,x2,z2], out:[x,z] (lado de fora), in:[x,z] (lado de dentro) } */
NW.WALLS = []; NW.GATES = [];
(() => { const W1 = [[-124, -124, -84, -124], [-124, -124, -124, -84], [-124, -84, -109, -84], [-99, -84, -92, -84], [-84, -124, -84, -109], [-84, -99, -84, -92]];
  const G1 = [{ a: [-109, -84, -99, -84], out: [-104, -78], in: [-104, -90], lane: 'top' }, { a: [-84, -109, -84, -99], out: [-78, -104], in: [-90, -104], lane: 'bot' }, { a: [-92, -84, -84, -92], out: [-83, -83], in: [-93, -93], lane: 'mid' }];
  for (const w of W1) { NW.WALLS.push(w.slice()); NW.WALLS.push(w.map((v) => -v)); }
  let id = 0; for (const nat of [1, 2]) for (const g of G1) { const f = nat === 1 ? 1 : -1; NW.GATES.push({ id: id++, nat, lane: g.lane, a: g.a.map((v) => v * f), out: g.out.map((v) => v * f), in: g.in.map((v) => v * f), x: (g.a[0] + g.a[2]) / 2 * f, z: (g.a[1] + g.a[3]) / 2 * f }); } })();
/* rotas (para o desenho do chão e para os bots): pontos em ordem, da base 1 para a base 2 */
NW.LANES = { top: [[-104, -84], [-104, 104], [84, 104]], mid: [[-86, -86], [86, 86]], bot: [[-84, -104], [104, -104], [104, 84]] };
NW.LANE_BASES = { top: [0, 9, 1], mid: [2, 3, 4], bot: [5, 10, 6] };
const nwIn = (x) => x > 2600;
const nwHomeIn = (lx, lz) => { for (const n of [1, 2]) { const h = NW.HOME[n]; if (Math.abs(lx - h.x) < 20 && Math.abs(lz - h.z) < 20) return n; } return 0; };
/* distância de um ponto a um segmento */
const segD = (px, pz, a) => { const dx = a[2] - a[0], dz = a[3] - a[1], L = dx * dx + dz * dz || 1; let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); const qx = a[0] + dx * t, qz = a[1] + dz * t; return { d: Math.hypot(px - qx, pz - qz), qx, qz }; };
const segX = (ax, az, bx, bz, s) => { const d = (bx - ax) * (s[3] - s[1]) - (bz - az) * (s[2] - s[0]); if (Math.abs(d) < 1e-9) return false;
  const u = ((s[0] - ax) * (s[3] - s[1]) - (s[1] - az) * (s[2] - s[0])) / d, v = ((s[0] - ax) * (bz - az) - (s[1] - az) * (bx - ax)) / d; return u >= 0 && u <= 1 && v >= 0 && v <= 1; };
/** segmentos que bloqueiam (muros + portas fechadas). shut(g) = a porta g bloqueia este personagem? (coordenadas do mundo) */
const nwSegs = (shut) => { const L = NW.WALLS.slice(); for (const g of NW.GATES) if (shut && shut(g)) L.push(g.a); return L; };
/** move de (ox,oz) para (x,z) no mapa da guerra: não atravessa muro nem porta fechada, não sai do mapa. Devolve {x,z} já corrigido. */
const nwMove = (ox, oz, x, z, shut, pad) => { pad = pad == null ? 0.45 : pad; const X = NW.x, Z = NW.z, H = NW.H, T = NW.wall + pad;
  let lx = Math.max(-H, Math.min(H, x - X)), lz = Math.max(-H, Math.min(H, z - Z)); const olx = ox - X, olz = oz - Z, S = nwSegs(shut);
  for (const s of S) if (segX(olx, olz, lx, lz, s)) { lx = olx; lz = olz; break; }
  for (let k = 0; k < 3; k++) { let hit = false; for (const s of S) { const q = segD(lx, lz, s); if (q.d < T) { hit = true; const nx = (lx - q.qx) / (q.d || 1), nz = (lz - q.qz) / (q.d || 1); if (q.d < 1e-6) { lx = olx; lz = olz; } else { lx = q.qx + nx * (T + 0.01); lz = q.qz + nz * (T + 0.01); } } } if (!hit) break; }
  return { x: X + Math.max(-H, Math.min(H, lx)), z: Z + Math.max(-H, Math.min(H, lz)) }; };
/** próximo ponto do caminho (bots): sai/entra das bases iniciais pelas portas */
const nwNext = (x, z, tx, tz, nat) => { const lx = x - NW.x, lz = z - NW.z, ltx = tx - NW.x, ltz = tz - NW.z, a = nwHomeIn(lx, lz), b = nwHomeIn(ltx, ltz);
  const best = (n, px, pz) => { let g0 = null, bd = 1e9; for (const g of NW.GATES) if (g.nat === n) { const d = Math.hypot(g.out[0] - px, g.out[1] - pz) + Math.hypot(g.in[0] - lx, g.in[1] - lz) * 0.01; if (d < bd) { bd = d; g0 = g; } } return g0; };
  if (a && a !== b) { const g = best(a, ltx, ltz); const di = Math.hypot(g.in[0] - lx, g.in[1] - lz); if (di > 1.5 && segD(lx, lz, [g.in[0], g.in[1], g.out[0], g.out[1]]).d > 1.2) return { x: NW.x + g.in[0], z: NW.z + g.in[1] }; return { x: NW.x + g.out[0], z: NW.z + g.out[1] }; }
  if (b && a !== b) { const g = best(b, lx, lz); const dOut = Math.hypot(g.out[0] - lx, g.out[1] - lz); if (dOut > 2 && segD(lx, lz, [g.in[0], g.in[1], g.out[0], g.out[1]]).d > 1.2) return { x: NW.x + g.out[0], z: NW.z + g.out[1] }; return { x: NW.x + g.in[0], z: NW.z + g.in[1] }; }
  return { x: tx, z: tz }; };
/* tipos dos guardiões, cristais e portas (por dono: 0 neutro, 1 Kharzun, 2 Azurath). Ficam no fim (copiam o MT já com os tamanhos finais) */
const NW_TINT = { 0: null, 1: '#ff6a4a', 2: '#4ab0ff' };
const nwType = (k, o) => 'nw_' + k + '_' + o;
const NW_BOSS = []; for (const k in MT) { const T = MT[k]; if (T.boss && !T.wb && !T.dg && !T.chest && !k.startsWith('dg_') && T.lv && T.hp > 0 && T.atk > 0) NW_BOSS.push(T); }
NW_BOSS.sort((a, b) => a.lv[0] - b.lv[0]);
/** vida/ataque/defesa de um guardião para uma partida cujo nível médio é L (o chefe de nível mais perto, multiplicado) */
const nwStats = (kind, m, L) => { let B = NW_BOSS[0]; for (const T of NW_BOSS) if (Math.abs(T.lv[0] - L) < Math.abs(B.lv[0] - L)) B = T;
  const lv = Math.max(L, B.lv[0]) | 0;
  if (kind === 'crys') return { hp: Math.round(B.hp * 0.7 * m), atk: 0, def: Math.round(B.def * 1.2), lv };
  if (kind === 'gate') return { hp: Math.round(B.hp * 1.2), atk: 0, def: Math.round(B.def * 1.5), lv };
  return { hp: Math.round(B.hp * 1.3 * m), atk: Math.round(B.atk * 1.25 * Math.sqrt(m)), def: Math.round(B.def * 1.4), lv }; };
for (const o of [0, 1, 2]) {
  for (const k of ['yeti_rei', 'colosso', 'farao', 'vc_ifrit', 'au_tita', 'golem_gelo', 'vc_colosso']) { const B = MT[k]; if (!B) continue;
    MT[nwType(k, o)] = Object.assign({}, B, { id: nwType(k, o), n: (o ? NATIONS[o].i + ' ' : '') + 'Guardião: ' + B.n, tint: NW_TINT[o] || B.tint, xp: 0, gold: [0, 0], mats: {}, matMax: 0, eq: 0, pot: 0, rb: 0, resp: 999999, nw: 'g', fac: o, aggro: 11, leash: k === 'au_tita' ? 16 : 18, rise: 0 }); }
  MT[nwType('crys', o)] = Object.assign({}, MT.dg_vcrys || {}, { id: nwType('crys', o), n: (o ? NATIONS[o].i + ' Cristal de ' + NATIONS[o].n : 'Cristal Neutro'), model: 'crystal', tint: NW_TINT[o] || '#e8f4ff', node: true, rng: 0, atkInt: 999999, spd: 0, aggro: 0, h: 4.2, sc: 1.5, boss: false, xp: 0, gold: [0, 0], mats: {}, eq: 0, pot: 0, resp: 999999, nw: 'c', fac: o });
  MT[nwType('gate', o)] = Object.assign({}, MT.dg_xcond || {}, { id: nwType('gate', o), n: (o ? NATIONS[o].i + ' ' : '') + 'Porta de Energia', model: 'mcond', tint: NW_TINT[o] || '#9fe7ff', node: true, rng: 0, atkInt: 999999, spd: 0, aggro: 0, h: 4, fly: 0, burst: 0, dive: 0, boss: false, xp: 0, gold: [0, 0], mats: {}, eq: 0, pot: 0, resp: 999999, nw: 'd', fac: o }); }
/** horário da próxima guerra (e da atual): começa a cada 4 h (22h, 2h, 6h, 10h, 14h e 18h de Brasília) */
const nwStartOf = (t) => Math.floor(((t || Date.now()) - NW.off) / NW.every) * NW.every + NW.off;
/** fim de semana (sábado 04:00 até segunda 04:00, horário de Brasília)? e a chave da semana */
const nwWeekend = (t) => ((dayKey(t) + 3) % 7 + 7) % 7 >= 5;
/* bênçãos do Mercador de Guerra: vão para a mochila e só funcionam dentro da Guerra das Nações (clique para usar) */
MATS.nwba = { n: 'Bênção de Guerra: Ataque', i: '⚔️', v: 0, nwb: 'a', d: '+200 de ataque por 5 minutos. Só funciona dentro da Guerra das Nações.' };
MATS.nwbd = { n: 'Bênção de Guerra: Defesa', i: '🛡️', v: 0, nwb: 'd', d: '+200 de defesa por 5 minutos. Só funciona dentro da Guerra das Nações.' };
Object.assign(R, { NW, nwIn, nwHomeIn, nwMove, nwNext, nwSegs, nwType, nwStats, nwStartOf, nwWeekend, segD });

/* v4.39.4: revisão da colisão do mapa (bich/grade.py). ABRE = casas que estavam bloqueadas sem nada em cima (árvores e pedras do mapa antigo) e os morros baixos, que agora se sobe;
   SOL = casas ocupadas por um objeto sólido de verdade: o jogador bate no contorno do próprio desenho (client), e o caminho automático, monstros e bots desviam por aqui */
{ const de = (b) => { const raw = typeof Buffer !== 'undefined' ? Buffer.from(b, 'base64') : Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), o = []; let p = 0, v = 0, s = 0; for (const c of raw) { v |= (c & 127) << s; s += 7; if (!(c & 128)) { p += v; o.push(p); v = 0; s = 0; } } return o; };
  const G = WORLD.G, S = WORLD.SOL = new Uint8Array(G.length), A = de('thQBMAEFAZ4DATABBQGQAwENATABAwECAY8DAQ0BMAEBAQQBjwMBDQEwAQcBjgMBDgEvAQcCvwIBTQEOATABCALuAQsyARIBCA81AQoBAQIxAQIBBwTpAQELGxUWBAQPGBwBDQIwAQ8LSAkLGGkBJw4FA0QBGwEGAQUFLgEIAREUMwEJCxgBaAEFAUMBOAEZAQ0GLQEOAR8BMgEsAWcBCwE5ASgBBgEFAQcBGQENBi0BEwEBAQEBAgEQAQIBMgETARgBZwE6AUkBFwEOBi0BDgEQAQ4BMgEfAQwBZgEDAQQBXgEKARMBFQENAQEHAQEpARoBCAEDAQUBAgExAQ8BBAEXAWUBDQFcAQQBAQEWARMBEQcBASgBAwEKAQ0BAgEFAQoBMQEjAQgB4AEBBQEIAg8CAgEMAQIHAQEnARgBGAEwARsBEQHrAQEFAwoCDwEGAwQBJgEFAQUBCAEdAS8BBwEEAQEBAgEGARQBkgEBSwEEARAKAQMQAQoBJQEOAQIBEgEOAS4BLgFfAysBWQEWBQMBDQEJASQBAgETARYBBgEtARcBFgFSAwgDHwEFAQEBEgErARUBIAcUAQMBAgEiAQcBAgEcAQ0BLAEHBRABCwEGAVwBiQEBFgccASABIwEPAQMBKwEFCQcBGQGFAQEQAUEBJAcGAREBBAEeAQgBBAECARoBDAEqAQULIAFcARMBSAEPATEBAgUfARwBAgEBAQYBLgEoAQUNAQEKARIBYAESASMBCAFFAxYDFwECAQYCGQEIASABAgECAQwBJwEFDQMBBQFnASQBAwEfARcBBwECAScFEAECAQgBBwEWARYCEwElAQQBJQEGDXEBCQEVAw8BEgEhARQBFgcVAQMBIQISAiwBFAEiAgcNBQEBAQMBZAECAQIBAgEUCAIBBQEPAToBAQEYBxIBIQEIAg4CIwEUAQsBIAEKCyABUAEcCjoBHQETCSgBAgELAQYOGAEUAQMBAQEKAQUBAgEdAgsLBgECAQIBEwFQAQYBFQsHATYBBQEmCRcBAwEDAS8BCQE6AhkCDgkcAQEBAwFPAQIBGQsYAVIJIwECAQYBBAELAQEBEAEEARYBEgECAQIBAQENAhUCMQEJAU8BCQECAQ4NOAEbAQEBAQERCSABCQEPAQgBFgEZAQkBDAECAQkDEAIHATUBTgEdDCoBEAEBAQEBAQEMAQEBGQkcAQEBEgEWAQoBAQECASsBDAEBAQcDCgMHATcBTgEPAQ0LAgEDAS8BNQgUAQsBAwEHAQEBEgEKARcBBgEcAQMBCAECAQUKPQEBAQIBTQEJAQIBEgoqAQ4BBQEVAQsBCgcLAQwBCgEHARgBMgEMASUBMQEOAU0BBwEMAQsIHAEFARkBCQEnBRwBAQERAQIBAgEiAQcBLQEeASQBGAFNASIEIgENAQMBAQEEAQgBEQEJAQoBBQMNARMBAQECAQEBKAEVASYBCAE5AQQBCQEEAQcBTAEDAQsBqQEBCwEBAScBJQENAQsBSQEJBUwBCAEPASwBFwEEAQoBCQEQBAcBIAELAQIBBwEFAQYBBgEGAQsBAwEoAV8FUQENAQEBEAEGASMBCQEDARwFDAYLAQEBBAEQAQsBJQFAAQMBCwFJAlUBFQEVAUsGCwcOARsBDQEEAQIBBgEGAVgHOAEGAlYBJgEJATIBAwEQCAkIBgEmARMBAgEoAQMBMwkTAQgBIAFYARwBCwEDARwBBgEEAQgBGQgJCQoBHQEIAQEBAQEIAQYBAwEaAT8KCAEBAQUBKQJYAQgHEAESAUYICgoMARwBAgETARoBDQEJAS0LBAEPARYBBAEIAVkBCAkfATEBFwkKCgUBLgEHAQQBXgwNAQwBFwEEAVkBCAsFAUUBHAkLCwoBDAEJAQgBAwEBASgBAgEQAS8NDwEBASQBWQEJDGcJDAoCAQkBJwEJARgBKQENAQ0NHAEVAQMBWQEIDVMBDwEECA0KBAEnAQMBLAEBATwNDwEEAQwBEwFYAgkNOwIBAQ8BGQgOCi0BBAEOARcBLgECAQ8NDQEmAVgBCw07AhoBEAgMAQILBgEDATgBFgEwAQ0NBwEsAVcBDA05AQECBAEmCAEBDgsLASEBAwEHASUBOQsGAQoBAwENARABMQIjAg0NJAFDCAMBDAwGARsBBgEZARIBMQEQCggBBQELARkBMAECAh8CDw0CAQUBGwFDCRAMKgEKAQQBHQEFAQwBLQkGARABGwExAQQCGwIRDSQBQwkRDAIBGgEPAR0BCAEsARcHFgEPAQ0BMQEGAxUDEQECCwMBZQkSCw4BFgENAQYBFwEHARsBIgYIAQsBBgEJAQ8BMQEJBAsGFwsbAx4BAwEpCRILEQEWARUBAgEMASIBFAESAwgBBgEBAR4BBQEyAQcBBQsaAQMJawkTCh0BEAECAR8BBQEBAQoBGAELARQBMQEBATIBCQEuBgoBYQkUCgEBHQEHAQEBEgENAR0BGgEkAQoBCwEBAQEBCQEDATIBqwEIAQEBAQUBAwEGCiEBAQEKAQEBBAEOATsBHgELAQEBAgEaAQUBMgE4ARIBQwEOAQwIFAoeAR4BDgEIAQ0BBwERAQgBLgEFAQIBCAEGAQIBMgEmAUoDJQERCAsBCgkhAQIBCAEIAQEBCwEEARQBBQESARABBgEOAQ0BCQEBAQgBDgEyAQUBggEBDgETCBYJJwETARcBKwESARQBAgEDAQEBAwEKAQUBAgEHATIBJgIaAQgBXAECBwoBAgEJCikBBQEBATQBAQEPAQMBPQEUATIBBwEaAQMCFQEHAVEBBgEGAQQIGAkcARYBAgERAQEBEAERARMBBgEKATsBMgELARoCaAEBARcIBwEHAQgJGgEGAQkBDwECAQEBBAEdARQBBQEOAUEBMgGGAQECAQQBCAELAQEBAwgMAQ0JFAEYAQUBFQEOAQwBDgELAQYBRgEyATsBVQEXCA4BAQEJCQkBCAEMAQQBBgFAAQoBAwFLAgUBMQERARABJgE/AQwBCwEGCAIBGQgCAREBAwEPAQgBCgEBAQwBCwEGAQMBBAEaAUQCBgEwAY4BAQQBBQEOCAgBBAEPCBIFBQEDAQEBEQEFATEBBgEHAQoBAwEBAQEBBgExAgYBMAEDAZ4BAQQJBgEEAREIDwEBBwEBDgEBAREBFwENARQBAQFVATABDAEdAQIBeAkDARoJEAcGAQIBHwEBASIBAgECAQUBCQEFAQIBAwEEASEBHwEvARYBdwEKAQsJHwkKAQUHEAEHASYBCAEPAQQBCAEIASgBHwEvAQYBAQETARsBDwFOAQwJBQEbCRAFGwE1AQIBAQEJAQQBBQEBAQ0BHQEfAS8BBAEHAQEBJgFtCQsBAgEMAQYJBwEKARIBKgEMAQYBDAEKAQ4BDgETASABLgEIARcBDgFVAQwBDwogAQEJAQEMARABAgFHAQQBBQEDARQBCwETARgBCAEtASkBAwEFARYBVgoMAQEBDwEFCAkBCgEZAwcBFgEPAQEBAgEBAQEBAwEVARABBgEpAQcBAQEBAS0BFwFNARwBAgEDAQEBFQkYAQIBCgcYARAOFAEKAQIBAwERAQgBBQEFAQwBPwEsAQMBBwEBARcBDQFkAQcJDwEHAQgBCQMmFBUBDAENARIBBQFLAQMBKwEBAQMBPgI9ARsKAgEEAREBAgEHAQ0BAgEBAQkoEQEVAQ8BHwFAASoBCgEmAQYECAI/AQsBDAoRAQYBCQEKAQIBCTEWAQMBAQETAQ0BWQEpAQYBHwEEAQEBBwkGAjoBCQETCTg2CwEqAV0BAgInAQsBAQEjAQILUgELCQMBIAEFAQYBBjYPAQUBKAENAQkBQwEmAScBDAwLATIBCAEUCiEBBQEQKAQJDgEDAQEBAwEBAQwBEwEHAQUBUgIkAQkBCAEgDUkBEgkJARIBAgEZIA8FnwEDIQEEAS4NCQE5AQEBFQohAQEBBgEDAQEBBgECEh4CBwIJAQgBCgEBASwBTQQdATMNBAEHATACHAknAQUBBwEGChgBFAUJAQgBDgESAQgBCAEGAT0BEAMaATQMPQIbCiUBFwILAQoBHAgFAQQBBwERARQBNwErARkBHgEHAQ0LRAEEAQ8BAQkdAQEBJAETAQsBDQsMASIBBQFlARkBCQErCVwJIwEDAQEBEwESASAPOAEEAQQBVQEZAQQBGQENAQoFQQEcCRkBAQEBAQcBDgEBAQEBBgEGASsQBAEfAQwBYAEDARkBmgEILwECAQgBIwEVECQBBwFQARYBGQEDDEwBLwcHCRUBAQEFAQEBAwEFASkBAgEFARkQJgEHAQcBXAEaAwwDBAFTAQUBGQkGCSEBAwEBARcBGAEfDygBAgEEAVABEAEsAhIBNAEEASgLBQgTAQEBAwERAQIBDgEZASIPfgUOAS4CAgECAW0LBQgFARYBDAEHASgBAgEBAQEBGg0VAQkBBAEjBy4HCgECATABPAE1CwUIFQEIAQIBBQEFAQEBAwEFAQMBFwECASYJcQEMBw0BMQECAVEBBgEVCwQIJQE7ASEFZAYUCQwBMgEJATIBDgUgCwQIFQEBAQcBAgEOAQsBFgEqAQQDGAFeAQcJDAEzAUkHIAkECBsBEAEHAQsBEAFSAWIJDAE0AQcBAgEGARcBHgchBwQIBQEYAQoBEAEVAVIBAwFYAQEBBgcNATUBAwE8AQUJKwduASIEFQEWAhwBKgcCAQoBNgEFAQEBAwEFATMJKggSAQkBAwEBAQQBZwcrAhwBKwUPATYBIwEUAQsJCgEdCQIBIwEPAQkBDgE/CwUBAwEBAQMHMAEdAQ8BEQE2AQUBPgkCAQEBIgkUASoFBAElASAOBQEGCQ8BHwE/ATcBQwkTARIJHgEKAREBAwcBAQcBCwcRARwQCglvATcBDQE1CSQKAgErAQkBBwcUCAEBBwECAQIBHhIFAQEKbQEBATgBBAEFATcJBAECARwKBgEBARYBAQEFAQEBFAEBBxMJBwEKARsTBwliAQwBOAEPAQIBCgEPARIBAgcLARkJDgEfARIHAgEDAQsLBAEnFgUJAQECAVkBEAE4AQcBDAEFAQ4BAQEYBiUIAgEHAQ4BAwEFAQUBAQEPAQIBAwcIAQkLAgEWARIXBQcRAU8JBgE5AQsBOAMMAQUBAgEDAQ0HBQEBAQUBAQEQAQYBGwcFAQwLBAEFAQEBHxhpAwkDAwE5AQUBBwEGAQUBNgEDARgFCwEBAQUCGAEBAQEBEwcTCQMBKAsDDQkBLAEXAhYBDwIBATkBAQEOAQEBSwIOBBQCAwEHAQoBGgUQAQMJCAEBAQEBDwEQCQUNCwErARUCFAISAToBCAEQAT4BAQEDAg8CBwEBAQMBBwIbARcBAwESCQIBKwcIDDsBEAITAU8BJwE2AiIBJAEJARoBAgEDBwYBAQEBAQQBCQEWBQoLNgEHASEBUAGEAQEBAQIBDQEFAQYBFAEGARMFFgEFASQLCQEFASEBLAFRARIBAQEBAT4BBAEyARsBAQEuAQkBBAEdARQKLQEsAQEBUgEFARUBDwETARcBLgEBAQgBDgFsAQ8KBQEFAQEBTQFSAQIBOgEGAWABAQEKATcBBgEXARQKDgEUASIBEgFTAZABAQsBAwErAQQBCAEUAS8KAwEHAUwBUwEDAT8BEgFLBQIBBQEaARgBBQEgARUKBwEFARQBAQExAVQBCAGDAQETCCQBBgEaATIJAwEBARoBCAEaAREBUwESAUgFGgEGAR8JAgEOASYBAwEYAQsBDAEHAQIJEAFEAVMBLQEsBx0BIQsGAQ4BEwEHARIBMwkhAQEBMAFUAScBHgEOAQMIIAEBARwLJgEUATUBAwEDCR4BBwEBAQkCDgUMAVMBBgENAQEBIgEBAR0JLgEQCwIBAgEyAQwBJgEMCQQBHgEIAQUCBQEGCQoBUwFYCjIBDQkPASABEAEfAQIBDQEICQUBCgEPAQMBCQEPCwkBUwEQARkBAgEPARoJIgECAQEBFQEBAQIIAgEEASwBNQEQCRkBEgEQDQgBWQEqASYKEAEyBQYBKgEQATEBCQkoARMNCAFQAQsBAwEHARYBGAESCTkBCAEKAQMBKwEFAQMBAQEDAToIOw4IAVABDQEuARwKIwEBAVABAQECAQUBJgEJAQEBBgEEAQcILgEHAQEBAg8HAVABEQENAxgBHgkZASkBCQEyAQMBCQEcAR0JJQEBAQMBDg4IAU8BHwYDAQYBGAEJAQYJQQEEAQMBAQEEAQIBBgENARIBDQEfAQkBAQEMAQEBBQgOARABEgEIDQkBTQEXAQcHNAkTAWQBBQEFAQwBEgEDARQBAgEKCCQBBAERDQkBTAERAQ0JMwlEAQEBAQEIASoBBQEKARIDCwEFAQYBDwgHARYBAwEJAQMBBwEDCwoBSwEgCTIJEwEHASEBBQEzAQ8BAQECARMFAgELAQQBCAEEAQYIIwECAQoBCgkCAQkCRwIHARkJLwECCRgBCAEkAQUBAwEeAQ4BIAcJARgBBAgeAQ0BBgEDAQEBBAUOAkYBAwEfCR0BFAlxARABHAcSARQJIwECAQEBHgEJAUMDDgEWCDIIDAECAQEBAQEBAXQBAQETByEBBgg0AR0FMAIJAxQBEwcyCRsBBAE4ASUBIAYeAQoJHgEHARABBgETAzMJLAYyCRQBCAETAW8EBAEiAgEKLwEDAQcBFgFTAQEBAgEEAQwDGQEaCAwBAwEKAZcBARcPFwEpAUABHQFSCRMBBQEKAQ4DegEIAQEBBwEGEQkBMQEZAQ4CGwEgAQwBAQELAQMBMAkEAQEBBwERAREFDgEHAUsBLQECEicBLQIJAwIBGgEdARMBEAESARoIEgEEAQIBAgEHAQIBBAEEBwgBAQEGAkwBEwEDAQ0BCxUVARIBAwEMARsJBQEaARYBFgEMARMBBAEDARcJBwEGASMHEQJpAQsBCBYeAREBCgEmARoBDgE5AQgBHAobAQUBEAcZAUMBFgECARkYJgEEARMBDwEJAQYBGgFuCQkBDQEBARoFCQEGAVABEQEGARIBBAsBDSwBBAEtARoBIgEiAQQBAQEgCQ8BJgMNAQEBBQFhAQcBCwEHCwIOBwwHAQMBAQEHARUBDgEPARoBFQEBAQwBGwEOAQIBFAEECQoBAQEPAQoBAwEFARoBBwFCAQwBDgECAQQBEQsDJg0BLgEHARoBKQEhAQsBEgsZAQcBAgEIARgBUwEyCwUoDgoFCBsBGgEnAScBGQogARMBDgECAQcBAgFHAQkBGAESCwIBAysFHAcIDAEaAQcBCQ4TAQ4BAwEQARALHgEEAQYBAwEbAQIBagEYCghLBwkEBxoBDRYlAQEBBAELAQgNKAGGAQEiCQpLBxMaAQobCAEMARwBCQ8gARUBAQEUAQEBCgFiAQIBCQEJCAIBBQEDSgYTGycaAREBCREqAR0BVwIEASEBDgYLAQMLCjMHEh0mHgEDAQYBCBMGAQwBFQEDAQcBawIfATYBBAEHKwwRHScVAQ8BCBUnAQgBCAECAQEBDwFTAhMBBAEJATABEiUPER0oGAEQFwkBLwEgAVQBCwEHAUIBBRElDx0QCg8dAQgXBwEiAQIBAwERAQwBCAJlAQgBQwsJASQHBQEbBBgQIxcMAQEBAgEGAR0BBAEBAR0CSgELAQoBCgE4AQIBBww8ARkBHRAVAQsUBwEBAQMBJgEBAR4BewE7Dz4BGAEeAwILAgENAQYBBwYEBR4BAQEeAQgBAQF0AQcBIwEgFRYBBQEKARcBGAEcAQcLEgEGAQIHAwEVAQIBAQEHAQYBFgEfAX0BFQEcFUABBQESASULGggSARABJgEcAWkBOgMGEw0FMQUTASYLAQELAQkJDAENARcBGwFMAXAEBhIIAQMJRwEnChMMEAEPAQEBCQE9AYgBARgFBhENCi0BGAEoCREODQEHAQQBCwEYAQ4BfAE2AQgGDAkOC0YBDwEZCAIBDg8dAQ4BCgGQAQEqAQMBBwEJByMMRQEjAQYGEhANAQIBAgEEARQBBAEUARUHogEJIg1FAQ0BCgETAwgBCAEBESABCAEFASoKBgFBATABDgUEAQgBBQkjDRIBBwEBASgBAwERAR0BDhIQAQEBAgEBAQMBEAEFASYLRwEUAQQBBAEBARwJEAkkDUUBLAEXEAcBGQEIAQQBKA1GATwLBQEJCCUNJAEgAQ4BCgEUAQQBGQgEAVINNQJMCwMBCggnC0YBBQEiASkEEwECAQEBAQEDAQgBBgEIAR4NNAECARwBBAELAQIBAQEBARUNBQEDAQIIKAtGARUBIQEVAQcCBAQTAQ0BCAEBASELNQECASUBBQEPAQ4NBwEECCkJMgETARABFgEwCQgBGQEDASYKCwErAiABCQEDAQQBFw0LCCwGKQEdARIBGwEJAQYBCwENCQwBBwEJAQoBHQECAQMHAgEiAUUBGA4DAQcIKgE2ARcBMAERARcKGAFPAQ8BMQEJAQcBGw0KCE0BLAEBASkBBgEBARABAgEEAQQBCAoRAQMBGwFFARwCFgECAQEBBgEEARkNBAEFB3sBOAEXAQsKBQEWAQkBAQEmAQMBBQEEARcEXA0GAQIIewE/AQoBAQEGAQkLEQEDAQoBDgEpAVsBAgEcCwoHfQITARQBBQERAQEBAQEXCycBBAE1AUEBBwECASQLCQgBAQkBXQEVAgIBEQENAQ8BJw0FARUBMQEFAQUBSwENAR8JCQgLA0wBJwEDBRMBEwETAQ8BBg8EAUkBBAFAAzQBBgULCAoEdQMFAUYBBwEDEAUBGgECAQ0BFAEBAQsBFgRwCAsFfQEhARQBCQESEAUBEAEEAS8BCgECAXIBEAcMBnwBBwEJAQQBPREfAS8BawEYAQUHDgVaASECGgEfAQYBExAoAQUBGgEMAUEBPwgPA1QBKAIUASkBEwEEEBMBJwGaAQeQAQIZASABBQEHAQUBCg8PAS0BBwGOAQg+AVECRgEDAQoBBg0yAQ8BBAEDAQMBYQEhBy8BYQI1ARwBBwECDBUBngEBHQiRAQIGARoFCQENAR8NDQEaARMBAgEGAQMBawEaB5IBAh8JCQENAQkBEw0uAQYBEgEEAV4BBAEGARUBAgeSAQECAR0KEQEUAQEBCQECDTIBCAEDAQUBCQFiARwIkgEBHwsNAQgBFwELCEcBAQECAV0BAwEgB1oBNwEHAQIBFQsIAQEBBQEaAQwBAgY7AQYBDAFVAQIBIwECCI8BAyELFAECARcBBAEHAxsGEwEZAWIBBgEYCI4BASQLDQEZAQ8BDQESCRUBBAECAQEBDwFaASQIjgEBJAsrAQEBKQsFARoBAwEMAXwIjgEBCQEbCg0BBgERAS8MFgEBAXABAQEFAQUBDAEICI4BAScICwEEAQcBBQEDATQNCgERAQkBAQEDAWcBFwgVAXgBKQQQARYBCwEEASANBQEGAQcBAgESAVcBAgEBAQMBDwEQCI0BARoBBwEXAQ0BBwEoAQ0NAQEsAQoBDAFCAQYBBAEIAQ0IRAFHAUABEwECAQMBBQEmDRABBQEBAQkBAwEEARABBAEkAgEBIwEJARMIFQEvAUUCAgFbASoNCwEqAQ8BBAEWAQMCAwEVAQEBBgEEAQEBCQEPCAEBBQE9AUMCBwEmAS8BBwEDASAMCAExAQMBAQEbAQoCJAEYAQQJRQM4BAEEBwE8ARABDwERBBMLCwEEAQgBCAELAQcBDQEBATsBCAEKARQIhQEBPwE5BxIKFgEFAQ8BIAEPAQQBBAESAQ8BGwEBAQIJBQFwAVQBDwEaAQgGFAgOAQEBEwELAQgBFgEEAQIBOwEDARMIAgFxAw4BDQFrBxYFFgEVAREBCAELASgBEQEcAQIGJQFOAVMBNgguAQ8BKwEJASUBLgZzAV8BKggyAQIBBQEFAQcBBAEkAQMBOAEIAREDdAFcAQoBCgQJAQoJKAEUAQgBKgERASoBFwF7ARcBDAEFAUYGBQENCBgBFAEMAQUBKgEDAdIBAR0BPAEQAQIBAwcOAQIJEAEMASwBGwEMAQQBAwEfARYBMgFbASsBOQEMBxEIIAEZAQQBKgEYARIBCwEPAQkBhgEBcgcRBx4BCAEGAQYBAgEFAUEBHQECAaEBAV0BBwENBxEHEAEZAR8BHwERAQEBKAGbAQERAQwBVAcRBhUBBAEHAQ8BBQEHAQUBHgEUAQoBFQEHARcBBwGAAQEiAVAGEwIQAQMBCgELAQEBBAEKAQEBLgEIAQgBIAEeAQMBBQFpARIBHgEIAU0DGwMPAQ0BDgETAQMBKAEGAQYBAgEYARABlgEBkgEGGQEFAQMBAQEGAQYBAQECAQwBXgEPAQQBLAFCARMBHQEDAW8JHwEGAQUBPAEEAQYBAwEBARgBAwFJBFUBGwF2CREBAQENAQsBBAECAQUBAgEBAT0BBAFdBUMBDwEfAQgCbQYGAQcBBgEQAREBLAEBARIBGAFCAQkFLwMhASgCcAQaAQgBAwEBAQcBCQEBAS8BAwEFAQUBBAEDARMBAQFCBVMBKAJxBRsBGQIsASoBGAECAQMBIAENBFQBIAECAXgFDAELAQkBEQJGARkBGgESAW8BEwKHAQYRASECBAF0AXwBBwEVAoUBBh0BTQEHAQ0BFwGZAQEVAoUBBwQBAgECARgBDAEIAQEBPwG2AQEVAxQBbwgRAQUBAQEEAQwBIgEeAQoBVAFjARUDhQEIMAE9AQ0BAQEJAacBARUDBAFfASAJFQEeARsBJgEHAa8BARUEGAFJBxwJEAEQBUUBwgEBFQRhCRwJCwEMAQEBAgECBggBAQEEATEBDQEsBnEBEQEBARUEYAsQAQsKHQcCAQEBTQEBASYIhAEBFQRgCwwBEAsTAQEBBQcNAQcBMQEEAQkBJAcrAVkBFQQTAQ0BPgsKAQUBDA0VAQMHBQECAQEBBAE6AQgBBQEgCIUBARUEHwEQAS8LHQ4YBwEBPwEvAQgIhQEBFQQOASEBLwsVAQYRAgEIAQsFBAEVASQBCwEJAQMBDQQPCIYBARUFDwEBAUYBBgscBwEJBwEHARMBJwEZARwFDAECCH4BBwEVBV8LDwEMBwEKEAECAVYBBAEEAQwFAQENCIYBARUFCgFUCwUBAgEUBQMJAwEBAQQBSQQPARkFBgEICIYBARUFXwoeBAUJDgEGAQ0BHAESBRMBFAQJAQYIfgEFAQEBFQVXAQUBAgkoCQMBBQEGAUEFKQEDAQ0IhwEBFQUJAVABBgcpCQcBDAEuAQ4FEAEaAQYBBAEDCGYBHAEDARUFBwEGAVMFFQEVCQoBAQE4AQsFCQExCIEBAQUBFQVeATMJGAEaARYBBgUOASMBAQEGCIcBARUFgwEBDgoQATABAwEKBAkBDwECAR8IhwEBFQVuASQJAQEFAQUBEgEFARwBPgENCYYBARUFHgErAQsBPAkjASsBLgEHAQEBCAiAAQEFARUFAwFGARoBFAEZCA8BAQEGAT4BAQEBATMBAQiGAQEVBEsBCwICAQMBLwEFCAsBUQEfARMIBwF+ARUECwFLAggBAQEXARkIHAE1AS0BCgEFCH0BCAEVBF4BBgEMAQsBFggLAQYBCwEPAQIBJgEQAQ8BDQEJCIcBARQEAwGRAQgOAQgBBAFkAQcBAwEECIYBARQEXgEHARcBFggeAUkBDwELAQ0IhAEBAQEUBEIBLQEkCC4BWwEEAQIIGwFqARQEQgEeARsBCAEGAQcIEwENASgBOwEMBxABbAEIARQDXQE3CRUBUwEBAQkBAwEIAQgBAgEEBxcBbgEUA2ABGQEEARABBAkfAUQBGAEHAQEBAQEJCIUBARQDDAFNAQEBAQEHAR0BEAkiAQoBLAEDAQsBKQcTAXEBFAMGAQcBQwEOAREBDQEEAQ4IEgFWARUBBgEDAQIBBweGAQETAgkBaAEDAQgBEgECCX0BFwhUASsBBAETAloBKgEPCQQBSgEPARsBBwEEAQkBAwdrARkBEwIHARMBXAEbCSYBAwFcAQcBBweFAQETAWYBFgEVAQEJAQEBAQYBAQEIAQkBXAEQAQUBAwgfAWQBEwFoARoBEQgqAVUBAgEFAQIBAwEBAQYHGwEIAUkBFgESAYsBAQgJDAEPAXwIhAEBEgEUAQkBDAFRAQMBEgkBAQcBgQEBCQEDCIQBARIBDwEUAQMBFAE7AQoBBwEGCZsBBw0BKQEXATQBEgEhAScBHQEXAQ4BAQECCQsBAgEeAU4DCwEQCEsBOAERAgoBOwEEAUYIBQECAXMFDQECAQYBBAcgAVUBDQERAg0BEwEyARIBKQkLAQEBBwEFAWAFHAcyAVEBEQMRAQEBAQEiAQEBBQEDAUsIAgEDAXYGDAEMAQEIgwEBEQMgAR0BCwECAQYBOwgPAQ0BXwUdBwYBEgFpARMBEQF9CAwBBgEDAWYFGgEDBg4BHwFPAQQBFAE0ARwBAQEDATYIegEFAQQBGwZGAzoBFAEEAQIBNgFPCGoBOQMLAQgBMAU5ARQBAQEbAQIBCwEaAQUBCAE3B18BOwUHATcBDQUaAR4BFAFSAQEBBQEzB1QBLQEXB0wEOgEUASMBQgEnBgMBAQGVAQceBSkEOgEVASYBBwEgAT0GRwEVARIBKQkKAQ0BAggDAQcBHAMjARYBFgEDAScBKgEEAQUBAwEoBHADCwEcCQwBDglWAQ0BFgEuARwBAgG0AQEpCRABCglZAQoBFgE5AR4BBwFOAUIBOwccCTMBMAEWARoBFwEgAaEBAQEBGQEBARoHAQEbCAYBEQEDAUYBFwFhAYcBAUUFHwUlASYBGAEXASABGwEcAQIBiAEBrQEBKQEXAScBJgEcATgBPAECAwkBfAEKAQIBQQEXAR0BPgEMBR0HDgEDAUABVQKAAQEXASQBKwEXBxwHEgFPAUMFKgFVARcBDgERAQcBMgEMBxwHLQN1BzMBSgEZARIBCAE6ARAHHQURAXABIwgiAQQBBQFPARkBHgFBAQYHHgMIATQBaggpAQ0BOgEJARoDEwEBATYBDQEFAQMHLwEtAz8BKQl7AR0DFAEMAQUDNwcfAQIBAwE3Aj8CJgECCSwBMAEcASADAwEeBzUHMAFXBRIBAwEnCRcBYQEjAQ4BEQkdBwgBBAEDBS0BWgY/CUwBEAEWAQMBJAEPAQ4LGwkRA1MBNAdACCcBUAElAQwBBQEJDRkLJAF1CEEIOgE8ASYBEwEHDRoKCQEBAQUBiAEHQggQARMBJgUNAQwBDAEnAQkBAQENDhsJFAGGAQUgASMISQcWBgoBKAEGAQUBAgEIDxoJnAEDRQhJBxMBAQgJASgBFAEDDw8BCAEBCRMBHQEMAV4BKAEMARAIOwENBw4BBgkIASkBBgEQDxkJEAErAQEDMAFUAxQBBwk9AQIBBwcVCQgBKQEXDhsHEwEUAQoBBAEHAQQBggEBFAMHCEgHFAsHASkBGA07ARcBCQGiAQEICEQBBAUVCwcBKQEFARINMgElAbABCWILBwEpAQMBCgEKCx8BHQEWAbYBCGABAgkIASkBGgknAQMBIQEKAbMBCGMJCAEpAQwBAwECAQcHNwEMAU0BeghkBwkBKQEuAYQBAwMBdQhlBQoBKQECAUoBCgFbAUwDAwEoBkkBKwEpAQgBAQEFAToBKwGHAQeFAQEfASkBAQFhAZsBCKQBASgBBQEPATEBtwELogEBKQERAV0BAwGKAQyhAQEqAgYBIAEgAQ4BFAONAQuiAQEsAWwBjQEIpgEBLAENAS4BBgEYAVgBQwinAQEsAgMBLQGFAQFBB6cBASwCOgEEAQYFrwEGpwEBIwIHAgIBDwEyBwkBpQEEqAEBIQICAQYCCQECAS8BBwkOAaABAqkBAR8CBAEFA0QJxAIBFQEaBQcBBAIHATwLBgHSAgEZAQwBAwMVAQUBKAsKAc4CARkBDQUMAQUBBQEOAQMBGQsOAf0BA0oBGQEhAQUBIgECAQoJjAIFSQEZAVgJiwIHSAEZARQBJgEEAQEBFgeMAgdIARkBHQE8BY0CB0gBGQFSAZkCB0gBGQElARkFKQH+AQchASYBGQEKAR0BFQcnA/4BBQoBPgEZASsBEQkFASEC/wEDCQExAQ4BGQE9CRAB0QIBEgFXAQcBCQEEAQMBEAGqAwEFAb0CAggCIwFXAgoCAQIFARcBgAIDPAJtAiwC+gEBSAIHAlwCFAEJAgYDrgMCEwLCAwILAsoDAgQC0AME0gMDtfMDAQIBAgEJAQMDCwELAQMBDgELAQIBEAEDAfMHAQICAgIDAiYBoAMBEQIfAaEDARYCGgEPAgUBigMBGgIWAQcBBQIKAoYDAR4BBwELAQcFEwHwAgEEAQoBMgEKAhcB6wICCAEGATICJQEdAaUCASQBDQQxAioEFwGmAgFSAwQCCgFHAagCAQsCRgYKAUcBqwIBAwFQBAYCOwEMAQYB/AIBEAUvAgkBCAHDAwIFAgoB/AIBWQGsBwHLAwQHAcsDBNMDBAUBzQMEAwLOAwjdAgFxAgIC4QIDbQECAQMB4gIEaQMDAecCA8IEAdoCAdkDAnYB4gIC2QMBwwQBrAcB1QMBrAcB1QMBqwcB0wMC1AMB1QMB1QMBzAYBXwHMBgHVAwNdAfcCAlwB+AID1QMC1QMChAgBqgcBgQMBgBMB1hEB/QcBuwIBmAEBqgcB1AMBqAIBgQUB1QMBgAsB1QMBrAcB1QMB1gMB1w4BqgcB1QMBgQsB1QMBrAcB1QMB2A4B1QMB0gYBqwcBrgQB/gIBVQLVAwKAAwGlBwIsAYAHAeAFAasHAasHAc4iAf8KAeQFAcUBAQQBQgGLAwKQAgHEAQHUAwEEAksB2AYBBAHUAwFRAf4CAQQBjgIBxQEBqgcB1QMBLwHgAQH9AQGbAwHhBwHbAQH7DAHbAQHyBQH9CgGSBQHRBQHZAQGZAgGRBQHnBQHDAQH5AQHYAgGEAQH0AgNgAQ4BvgMCDAEDAbwGAY8IAtgDAbRdAbMzAdcOAQ=='), B = de('lxwB0wMBywoBAwGuAgEBAQEBTwFOATcBCAGpAgEaAg8CAwEzAkEBCQEBAU8CAwEOAYQBASMCLgIIAgQCQQI4ARUBAgEBAdkBAUMBFgECAgEFQgE9AgUBAgECAVkBxgEBGwIFBQECBQIFAWIBEwICAQIBAwEMAUgBlwEBIwImAQUCFQEqAQIBPwIPAgIBTgEPAXYCAwIMAkoCBAEIAQEBNwECAQECAwEpARoBCgMFAUQBBAGgAQE8AgECBgEDAgEBQAEDASwBCQINAQIBBQFfAZIBAjQCAgUBAQMBEwEFAQQBJQEGAQMBQAEWATkCEAHTAQIBBgQCAQMEAQgBDAEjATkCBQEBAVsBBQEBAQIBBQKmAQIrAQUCCAMDAggBAwIdAQQBCgI/AQIBEgEHAksBeAIqAgwBKQEKAQUCBQEJAhcBBgENAQMBLQEDAQECDAFiAXcDCgESAQUBAQIQAgwCHQENAygBAQEWAQMBAgEsAucBAwkDDQIJAxgCBAIgAwUBAwIPARgBAwEGAWoBMQGeAQEKAggDDgEKAQgBHgMEAgYBIQEPAT0CAwIBAhoBOQIMAYEBAQ8BEQEKAQkBCAEXAhABBAMoAUcBAQECAQMBIQFJAQoBcwESAQ0CCgEJAQgBEAIGARQCSAECASsBCAIWAQIBAQE9AgsCBAKHAQEEAQMBAQEEAwUBDAEaAgYCAQIPAisBAgEHAgcBCQEkARICJAIEASUBBwMQAQMBbgIGAQkCAwERARIBIQEPAgsBKgEDARICRAEJAkAEBwIEAgEBAwFkAQIBBAIGAwkCCgEFAQ4BBAE0BQgCJwEWAQkCAgIUARcBFAELAgsBPAFxAQgCTgELAQoEAwIEAi0BBwEIAQIBCgIGARABCAELARQBBQEKAQQCIQEbAgECAQISAlcBDwEGARsCDQIBAhIBBAIEAgwCNwIHAQMBDgEbAwcBJwEEAg0BHQExAQEBVQIJAQgDBQEIARICAwIIAQICDQEIAQkBDwM6AgIBAgECAQMBBAEHAQMBAQEPAgQBFgESAQIBAQQBASMBBQEqAlkBCQIBAQMBBAIJATkCAwIBAgEBFgUUAiAECQEHAQgBCAEWARkBCAILAQICBAEeATcBUgIFAgMBCAIHARIBLgIBAQEBDgEBAQUCNwMPARkBCQIBAQIBCgEHARgBBgMCAgECBQIMAQgCMQNXAgQCAgIJAQcCAgEEAQ4CBQEFARYCNgEaAQ8BBgIBARIBCgEWAgYBHwMFAwEBBgEKATsCAwFRBAIBAgEHASUCBQECAQQCBwINBAMBFQELAQwCHwIFAQYCGAETAR4BMgECAS4BYAQKAQIBCQICAQMCCQELAgUBAwMOAQkCCQEhAQYCDQEQAQMBDwEFASIBBwEsAh4BIAEDARcCUAMLAgYBBQIJAgkBCAIJAQ0BAgIBAQMBCQERAQkBCQEVARQBAQECAQEDPAElAggBOAEFAQgCBAEGAVEBCwEJAQ4BDAINAQ8CCQEBAQkBTAIKAgEBDwEXAQEBIgINAQQCBQEFAUMBCQICAUwBCAEOAisCAQEDAQkCAgECAgQBCAMlARwBAwEGAQMCAgEHAQUBBgENAQsBAwExAggBAgIiAQYBBgEVAQEBAgFgAQEBCgEEAgYBIwEJAgECAQMHAg4CEgEOAQEBBAEQAQcBAgIlAUABAwEKAQIBIwEGAQYCBQEOAWsCBQEPATACBAECAzUBGwECAgkBAwICAQYBBgEfAV4DEAEFAWQBBAIIAg8CAQEHARgBGQECAhcBFwEEAR0BAwEGAQwBAgEFASECAgIXAQcCCAEOAQwBBwEMAnwCAQMJAgUCCgIDAQYBEgIBAQYBAQIKARMCCwEJARECHAIFAQECAQMIAQYBAwEZAiICBwIIAQkCAQIEAgcBAQEFAQMBCAESAQoBWAEJAgEBCAEJAQIBCwICAQECHQIkARkBBgIFARsBAwEPAgIBGgENAQkBEQIEAwsCBAIFAgEBAgENAQQCBgELAQMBAwIIAVkBCQENAQ4CBwIPAgECEgEEAgQBHAIiASICAwMFAQMCHAEPARsDCwEFAwYBEAMBAgcCEwIHAWwBBQEPAQ8CBwICARIBBQEDAiwBBwELAQwBCAIFAQIBAwMqAg8BHAECARYBAQEMAQUCAQERAQ4BZQEKAk4DBAMlAQcBAwEJAR8CAgICAQgCGAEGASECDQEPAgIBBAEJAQUCAwITAggBAwFgAgMBEAIyARIBAwUJBCABBgEmAgMBEQEaAQEBVgEBAQMCCwIEAQEDawEFBEEBBwIPAgkDBwIRAQECAQIDAggBIwIEAQ4BFwECAR8CCgECAREEAgEQAgQCDAEJAQgBWQELAgYCRgIEAQwCJAETAQICLwEIARYBKwMCARUBAgEIARoBDwJwAjgCDwQNAxMCDwICAQMBAgIIASEBAgIHASUBJQIBAQoBBwEBAQkBAgEBAQgBAgIRAXEECAE7AQcCAQICBA0CFwEVAQgBGwEGAQwBDAESARUBFwIBAQkCBwEEAgEBCAEFAQsBDAE9AQMBRQExAQoCEwIRAgEBRgEKAQQBEQERAQwBHgIOAQwCEAIFAQkBQgE9AV0DDQEVAQMBBQELAQ0CBwEHAQwBDwIFBCQCBgEHAg4BAQEBARgBAQIEAgMBAgEBAm8BBQEJAjgBCgIIATMBFwEWARQBBwEMAQoBGgIHAicBBgEDAgUCCAIIAUMBDwEdAQYBOAICAQoCBAEfAhcCBAECAScCBAEDAQsBAgIMAQgBDAEYAgcBDAEKAQQCBQIBAR4BPwEqAmQCFQEDATkCCwICAQMBHwEFAQEBCgEEARMBCwEJAQoBBgIZAUQBCQExAggCUAIbARMCBAEDARwCAwEDAwQBBgEFAg0BHQEZAh0CBQEPAQYDAQEHAzYBOAESAT0BDQENAQoBAwMBAQICDAInAwkCBgEHAQUCBgEJAQ0BHAEeAQECCAEBAQIBGQJsAQMCEgEyAgQBCQIOAQUDBQIBAQIBCwELAgQBHgEDAQIBFgINAQkBCQEDAQYCEAIHAi0CAQEDAQECBwIFAmkCEgE2AQIBAgIBAhABGAEXAgIBJAEBAggBCAMLAQQBFAEFARIBEAEGAxUBAwIBAQEBAwEBAQEBBgJIATwBCAE0AgUCDgEUAQEBDQECAQ0CPgEXASsBDwQUAQIBAwMDAQoBBQECAUIBMQEIAQcCSAETAQEBAgICAQ0BPAEFAwEBMgERAQMBEQIQARkBTwEaARUCAwEHARABOAIJAgIBBgICAgUCDwEJAwEBHgIOAQcBAgEIAgkBDwIQAhABAgEGAwQBEAEFAWcBgwEBAQIHAwQBDgEHAgcBCQEhAQYBCQEOAgECBQITAQkBAgEOAQIBBQEKAQMBsAEBBQJDAQECBAECAQUBCAIBAQEBBwEOAgIBEAIKARkBCAIFARQCDgEMAQ4BCwEGAYMBARcBGQEBAQEBCAE/AQcCDwIGARQECgIPAQcCDAEDAQcBEAIuAQoBAwEMAYIBAQUCDwIbAwgBPwELBQgBBgIHAgQBHQIfAQUBCAECAQcDCwIKAgUCAwEfAQMDAQEDATcBxwECAwMCAx0CAQQUAR4BAgECARACHgIXAQwBAQEKAQMBAQNAATQBAgEFAScCBgIIAUsCFQEMAQMCKAEDAQIBAQIGAgUCEwEGAQ8CDQEDAQoCAwIBAQIBBQEGAQQBNAJHAhACCwERAgcCQQEEAgMCFwEFAigCCAIMAQIBHwEBARMBDgECAQECBAIJAQEBAwECAQMBBAE0AgoCOAENAQUBGwEBA1ACCgELAQMBAQMEASABAQEKARwBLQIIAQ4CBAEBAQQBAQEIAX0DAQETARoCAQIMAUYBBgELAw0BGwELAQMBJwIzAQEBAQIBAQkBBAEBAQIEfwIIAiUCIgI0AgIBBQEJAhICAQIMAQMCAQEDAQMBAwEDARcBBAIqAQsCBQIMAQoBDgFDAU4CDgEGAgECDwEBAgkCGQEfAQQCCQIBAQEBIwILAQwBEAECARUBJQECAQgBAwIOAQ4ChwEBEAICAgUBAgECAg8BAQIXASUCKgMLAQICBgICAQsBCgEDAR8BEgEDAQUBCAIBAQIBAQEBAQMBFQEBAQQBOgFEAgoCTQEjBBACAQEFARoCAgEpARcBGgECAQYBAwEBARMBBwIDAQEBBQEMARoBVwEFARkBDAIIAkwCDAEEAgEBFgIHAQQBQQEEARgBDAEMAhIBBQEIAgUBbAIDAwIBLAEDA1ABEAELAQQBDgQBAgICAgIHAQUBAQECAQcCAwIGAQoBIQIJAQsBDwEHAQoCCwEBAjkBOQElAgUBCQJCAQsBAwEJAQICAgIQAgUDBgIKAgIBEAECAQgBAwECAiIBBwIDAQEBEwENAVMCNQEfAQMEAwEOBDwBAgEIAQgCCwIEAiUCBQIMAhMBBQEgAQECJwFdAQMBKwEHAQEBIwEDAQoCPAEEAQgBAgMDAhECIgECAgUCAQIDAgcBBQEMAicBBQEXARABBgIEAQoBOwIwAgUBCAEUAQsCSAIHAgYCMQEBAQgBFQEBAQIBAwECAQQBLQECAgEBAwEBASABBwEFAUkBBAEuAQQBCAEhAU4BBAIXAQwBEgEBAhkBAQEDAQkBBAEIASYBEwFyAi4BQgE7AQEBQgECAQICAQQGAgQCBAExAQkBCAEBAQcEAgIgAQMBAwFDAgoCUwEKAQYBUQIIASQBAgEFAQYCCAEeAiABCgENAgQBDQEIAQQBAwEGAT0BAgFRAQ4BBAMEAVcBBAEoAxgBCwEKASkBCQIBAREBFAESAj4CTwITAQQBAQFGAQQCCQEnAwMBBQEaARICCwEkAQgBGQEEAgoBCQI+ATQBHQFlAjcBAQMBAQoBBwIBAQ8CHwIfAiABBAEEAQQBbwECAyIBAwEmAigCIAEeBAcBBwEGAQEBAQEFAgUCNwECAQMCCgEUAwoBEAFPAQMBJAEFAiQBAgEYAhABDgEYAQoBAgIjAQUBCgICAQcBGgIHAhkBCAEDAiACAQIEAQoBCAJBAQwBHQIEAgMBKgMBASACIAEPAQkDHQQGAgMBBAIoAQICAQEgAQQBAwEoAgIBBAEHAUsBCwIeARUBBwEHAQ4DDAEBAQkBCgENAgQCCgMQAgYCCAIlAQEBAQITARcBAQEWAwwBMAEBAgQBBgFKATwBBQENAQ4CDQEBAQkBBwECAQMCAwEOAgYDEgIIAQECCAEMAgECAQIQAgECDQIyAhEBAwEgARgBOgIMAQIBPwECATwBCwEPARcCAgMLAgYBFgICAQgBAQEBAQICCwEhAQEBHAIDAw4CEQIEAQcBBgFQAQECBgFvAgYCGQIOAgICAQIQAhUBCAIBAgECAgEDBQICBQEDARYCAQIHARUCDAINAhgCBAJEAQ8BBQE/AQcBFAEDAR4CAQINAQUCAQICAgoCCwELARcCBgICAQECOwEKAgkCEQIiAgQCBgELAQIBOQEKAkUCFAECAkUCGwEVBAYCAgENAgEBCAIVAiICBgEEAigBBQEHAUEBBgEKAwQCQQIGARQBCQIDAQoCBgEIAgkBCQILAgsBBwESAQICDwIHAQoCDwJTARMBQQEVAgUCPAEBAgIBBgEUAQIBBgIDAQQEBQIDAQECBQIoAQUBBgESAQQCBAEFAQ8CFQEsAyYCAQEQAUEBAgIBAQ8BQwIOASYBBgEBAQYCCwElAQMBEgEQAgIBRgEPAwQBJAEBAmUBRwEBAQICBAJQAg0CBgEXAggCAgQCAQEBRwEJAgkDFwEKAQICVQEHAVMBDQILAQcCAwICAgIBCQIHAgkCCQEOAgMBAgEHASMBDgIPAQcCHwMIAgkCGAEDAQEBBAECAgsCQgEDAwEBCwMJAzsCEQEYARECAgIHAw8EDgEBARoCBwIJAQgCDgQDARUBDwIBAwgCFAEQAQYBEQIEAUICBAIGAgQBBgNQAQ0CJAMQBA8BBQEfAgkBBAEMAgoCBwELAgEDAQELAQQBBQEFARwCEAFcAU4BFwINAgsBAQETAQIDAQEJAQUCGgEUAgcCCwIJAQgBHgECAgYCAgEEAgEEBAIWAQQBBQIDAgQCAwEIAVMBBgEKAT8BCQICAQgBEAIFAhoBAgIEBBUCBAEGAQECDgIFBAUDAgIPAgoBEgEBAQECBQEBAQMCBQICAgUBEQMEAhECBgMCAQIBVQEEAVQCAQIKAQ0BAQESAREEBAEmAQ4BEQECAg0CBAMFAQICDAEBAQoBBQEKAQMCFAEJAQgBCgIBAwIBAQEJARMBCAELARQFCQIRAT8CBgEFAgMCCAEFAQEBCAETAggDCwISAQQBBgIOAQYBAgEBAQMBAQERAgYBCwEJAQMEBQEVAhMBCgECAQMBAQEFAg0BCAIEAgwCCAEIAQECAwEEAgoCAQIHAwsBAQFEAQUEBAIFARwCCwQLAgQBAgECAhIBBQIBAQQCAQEQAgMCCAEWAQcCDAECAQIBAwEDAgQCAQE1AiECFQEuAg0DQQIGAwUBBQEOAQQCBgMXAgIBKAMTAQoDAwEZARUBCAIEAQMBQwEKASEBDQIEA2cCCwEBBAYBAQIMAQQCBgIQAQgDBgEwAhEBLgIJAgIBBgMBAQ4EBQIHAyMBBwMbAQkCBQUCAm8CAwILAQIBCQIOAhoBBQMcBAMBDAIWARsBCwEHAgEBBQEFAQEBAQIJAgUCBAMIAgICDQIDARQDHAEFAgIBBQECAo4BAgICKQMtAQIBAQEfAgkBDgEKAQIBBgEMAQEBAQQHAwEBCQEbARsBDAEPAgQDBQEaAgQCWwELAQECCAItAwkCJQEBAQ8CEwEMAQcBCwEIAhIEAQIFARABFAEFAQwBBAIOAwoBAwMXAg0CBAFbAgcBAQMmAgcCCQEIAS0BBwIEAhACEAIHAQMBAwIMAgUBAgIEBBgCBgEeAQcBDwIGAgIBAgGHAQEkAhECBQQ+AwcCDgEEAQEBGwEDARgCCQEEARcCAgIWAQEBBAIFAQEBAQErAgEBCwFlAjIBDQMFAQECPAMXAQEBCgEBAQsBCgEFAQ4BDwFDAQEBAgIMAQMBEwIBAQICBgVnATEBDQIQAjQCAwECAQsCEwELAQcCAQIEAQsBEAIzAQwCAgEEAgwBFwIOAWgCCQE1AQwBKgIOAgUCDAMFAgQCGAICAQUCCQEEAQUCHwIaAQIBBgMEAgEBBgIJAgEBAwOJAQEEAQYCIgNEAgoCBAMPAgUCDQESAQUCEAEkASMBAQELAQQBAwEFAQcDCwEHAgQBcwMBAgICEAERA0EBAgIgAgIBAQEHAQYCAQEFAQoDBQEIAQQBAwECAQQCDwIKAgsCBgIFAQMBEAIEAQ0BFwEBAgcCAgFsAW8BJAIBAgEBBwEGAwIFCgMFAhMBBAIsAQQBAgIBASQBAQEBAQIBAQERAgUCDwJlAhYBHgMLAiwCJAEBAQQCBwIEAwoCBAEDAg8BDQEiAQMBBAECAQQBIgEGAQEBBAEEAwQDBQEKAQIBXwEFAQcBAQEiAwsDRgEDAQUBBgEDAgMBAwEBAgMBCQIHAQUBBAIBAgsCBgEEAiYBEAEIARwBAQEGAwQDEQECAQIBhgEBHAE/AQwBEgECAQoBBAENAgkCBQIDAQsCBwIYAQ0CBwINAQoBCAEDAQIBAwEEAgEBAQEBAQ0BCAFuAgEBFwECAQECUgECAhYCAwIBAgQCGgIQAQQBCgEqAQgCBQIKAQUCDwEDAQsBAgF/AQECJwEMAhgCBAI4AgUBDwIFAxEBEAEOAz4BAwECAQQDEQEJAQMBHwEGAWIBBgIVAhEBBgFSAQUCAgIJAgICAwEBAQcBCQETAQMCBAQCAQoBCQERARUBCwMHARMBFwEIAWoBLAEBAQkCGAEaAQsCJgEoBAIBAgECAQgBDQEJAREBBgEEAQ0BDAEEAQQCLgEFAgQBYQIoAQsBFgIcASkBCQECAQEBBwEHAw8CCQELAQIBLAINAyoDAwEBAw8BAgEBAQsBZgENAQMBBQEYAgkBIgEsAgMCAgQEAQECBgEIAQMCCwIBAQMBAQEKAhQCBAICAggEBQIEAgEBBQURARABCAIEAocBAYABAhEBBwEVAgEBAQILAQUBBAILAhMEAwMHAgQCAgENARkBCAEEAgMCBQETAWwBDQEHAR4BGgEvAgYBDAIBAgEBBwIHAgIDBgIBAwUBCgEEAQoCBwIJAQQBBgMDAQEBAQICAgQBCgEFAQgDEwIDAQUFAgIEAQECBQQBAQUCcgJWAQYCBAENAgwCBQIVAgMEBAEGBQMCDgIDAgMCBAIHAQECAwIKAgMCCAEDAQYBDwEbAQMCCAQBAgMCBAMCBFABCAE/ARACIgIHAgcBGwIFAQECEAMCAgcBAQMHAQICAwETAgcBDgITAQMCEgIWAQQBAwEDAgUDAgEBAQgBBQEIAUoCJgEeAScBTgICAgECAwIJAgMCAwEGAgYBGAIUAQkCDQIlAQMDCQNgARABFgIEAUYBAwUmAgMCGAEEAgkCCwMRAQEBFQICAQgCEgEDAgkCIgEUAQIBBwEUAkYBDAFLAhsBBwEEARACBwIcAiQCIwEKAxICCgEmAQcBDQEBAgYBagFPAQ8BAwEDAgUBAQEKAggDDQIEAgIBGQIFAgMCEQIQBAkBAgECAQQDBQMTAgEBCQEWAQwBCQIDAQcCCwFWAgUBAQECAQMCDQIIARABHgIOAQICCgEMAhgBVQINAQcBAgIDAxwBAgIVAgwBCQIIAQIBBQEGAVYCIQEFAUACBAECAQwCIAFTAQIBCgIGAggBAQEPAQYBAgEBAgsBIgMIAQICCwEcAT0BDAEMAgMBFAImAQECBgQLAQICCwEYAQYCTgEKAgUBFAICAQ0BLQEEAyUCKgMbARICCAEHARADMgIHAgIBBgICAQQBEgRTAhICAQMDAQgDBAEGAQQBIwEPAQIBAgEEAgYCGgIEASMCDQEHARYBDAESAgQBAgI/AQwBBAN5AwQCBwIBAgkBBwIBAScBBAIDAQYCCgEFARkBJwIHATgCCAEgAQ0BEQIEAQoCBQJiAhICAQEBAQIBHwICAgEBAgEEASEBBAEEAQUCAwIHAQ4CCQEnAhsBIgEFAiYCCwENAQEBEgIUAwMCAwFJBBACBgERAgUBBgIFAQIBAwIhAQEBBwMDAgoCXwEdAQQBAwQEAS0BBAIKASkFBQFGAQwCCwQBAQICCgIIAQEBCQICAg4BBgEMAQMBAQEHAREBAwENAj8DDQEaAgoBAwEBAQUBDwEWBA0CCwECAQUCFAEEAkkCAgEDAQUBDQECAhoCDAEGAQECBAEEAQIBAwEGAQEBCgEuAUwBIQEDAQYCNgEGAgECBwIVBAUBAgFGAgECHwEYAgIBAQIbAQMBBgMiAUEBHwEnAUMBAQEFAQsBDQEDAQUBAQECAUYCBAMBAgECFQEYAhYBEwEIAQMBCQEBAgUCAQEGAQkBNAISAQUBEAEOAQICBAEKAgMCMwIEAQMDAwEcAQIBUQIFAgUBCQIfAQsBEQECAQECBAMEAQQDDwIGAVwCJgEBAQQBCwE8AiUBWAIFASkCCwEBAQQBAQEIAQIBAQEEAwIBHQIWAQsCSAEMAQYBEQECAk0CDwEFAQECSwMeAgECBQECAhICBAIDAQYCFgEGARYCCQEWAkECGgIRARYBCAELAhUDCAEZA00DBgEZAQcBHwEEAggBBAEEAgMBAgIDAQQBEAIMAVUBBAEYAQYCAwEGAS4BFQEDAQYBBAICAQ8BAQJaAggBCwI1AgMBCwMCAQQCDgEFA0EBFAEGARwCDgIMAQUCAwECASgCBwIJAhABAQENAVkCCAIEAS8CFwEEAgQBCQEFAkECHwIcASIDCwEhAQ0BHwIDAVsCBQM8AQQCFAICAQgCUQINAgEBJQIOAgYBAwEKAgMCHQEFAh0CawUCATsFCgIBAQ4CCAIfAQUBTQEKAwMBEAIEAgoBBQECAgIDAQIGARcBAQEDAQMBAgETAjgBGwEWAgwCMwIZAi8BBQJEAhEDAwEVBQsCBQEKAhoBAQEKAhIBOQEfASEBTQMgARQBSwILAwMECgIDAQECEgECAQsDGQEEAQMBAwJ2AQcBDAIUAgIBWQFUAhwEAwEMAQ4BBgECAQEBBwEFAhYBBQEZAQIBaQEMAgECFQEUAQwCBAMHApYBAQMCGAEHAQUCCQENARcCAgFLAysBCQEMAS0CEgMHAgICOwFFAQQBBQEEAhEBCwICAQkCFgIbARYBAwEwAjYCOAEPAQkBBAICAg4CHQILAk8CJgIDAQsBAQEIAjYBAQICAgYDTwEPAh4BDgEkARgCHQELAigBEwEOAhICFAIGAQkBBgIXAg4BFAEHAQUDUgEEAScBAwIJAQcCKAIKAVMCEgIOAg4BAQMCAQEBEwEOARUBAgIyAQUCUwEBAhQCEwEDAgcBCQIoAgQCawMJARUEAgEOAQYBAQIBAgMCFAEEARQBIQIEAWsDGAE+AgECAgETAQkBBgI4AhMBFwIgAQQBBgEIAgQBOQNMAQ4BBAEOBBcBCAE8AQMBDQEBAQQBAQIBAQUDBQEeAScCDAMfAQgBAQEBAgEBAgEQAQUBKQEFAl0BBAEEAysBRAITAgsCBAI0ARADDAITAQQBBwEYAgcCAwIrARoCTQEwAQEBFQINAQoCCgUEARQBAgEKAToBCwEIARADEQEBAQICEgEGAg4BLwEIAgECAwNFAgoDBgEoAQYBHwELAQwDFwEEAQ4BIgEiAQ4BBwITAhICAgIBAgEBAQEHAgUCBAICASECAgELAgQBRgIIAQIBAgEEAgEBHgEJAQMBKgILAQsEUgEhAQgBDAEFAggBFAEMAgEBBgMjAhACUwEDAQEBDgIWAgoBHQEBAgsCAgIEAQIBDAIPAQ0CHQEnAUEBAwEVAQYBKgICAQgCAgFJAgkBAgIcAQIBEwIDAg8CAwQlARABDQQDASkCGwEJAQYBBQEFASEBBwIEAgEDCQIdAQECDAEMAQUBVAEgAgIBBAEMARADBQITAQIBHgMNAQMCAQNGARICBgEEAQ0BGwEYARMCEQIKAwEBQQEBAgUCBgIeASsCBAECARQCDQIOAwQBDgQUAikBBgERAgIBAwIEARYBDAEeAhIBEQMKA0UCCgIEARsCAgEFAQQBDAMOAQgCAgIQAjMCYQEDARgBAQENAQgBCQEBASYBAgIEAgQBBAEgAlYBDAEDAgUDJAIBAgMCDAEHAXUBAgEGAgEBFQIBAhIBAgIJAgsBAQIdAhQBHgEhAQsBAwIBAiACAwINAgICGQILAQYCCwMHAQECAwECAggCDAJVAwEBPwEFAgECAwEgBAMDCwI1AQoCBwECAQUBHgESAgMCAgIGAgQCCwEhAQkDAgMKAwwCKwENAQ4CKQEEAQoBAQETASYBCQIEAgIBAgM4Aw0CCQICAR4CEAEPBAMDNgIEAwkCDQNTAQQBCAEFAR0BIAEKAwoDDQIEAQMCOAIPAiYCFQEBAgwCAgECAg8BJwEEAhoDUQEBAQQBDgEXAQcBAQEbAgsBCwIDBAECAQEDAQICAwJKAlEBQAEMAQUBCAE1AQ4CEwQCAQQBGQIBAgMDAgEQAgQBIgMJAgEBAgEEAgIBcgE2AioCDgEMBSkBCQEEARQBCgIDASMCAQMeAg8BGgICAWsCFwIpAwEBEAMFAiAGAwEDBT0BDgIMAQECBgEFAQ8BNAEGARkDCgFBAkgBCgIJAQUCEwMFAhoCAgkCASkBKgEUAQ8BAgIGAQUBAwIUAhcCBQIGAgEBCAKWAQIIBgEBAwMlAQMCEwICAwMCBgJgAgUBBQMFAQMBBwEEARcBGgIFAwgEBAIJAUQBCgE3Ag4DAQQDAhYBCgEEAQMCIAECA24BCgICAQMCDAIvAgEBCAMDAgQBAgICAUQBCgESATgEAwEWAjMBAwMvAS0DGgEGAgsBEQEGASUDdgEeAQ0DBgMJAicBHQMyAioBBAESAQUBFQErAgsBBgIBBAMCAgIBAmgBGwENAwYCCQMKAgYCCQEFAQMBHQICA1QBBQEDAhIBHgEvAQUCAQEIAgUCAwJVAQ0BBQEVAgsCBAITAQsCBwEPAR8CBAMqASEBBgIKAQMBBAERAQkBBAICATYDAgIDAgIBBQIGAQECSgEWAiYCCAEHAUIBXgIGAgUBBwEFAVsCBQIIAQQCAQECAlkBIwECAQIBEgIFAYMBAgIBJwMGARYBDAECAjkDBAQGAwkBSAILAgIBIwEFAQECDwJSAkwCEgMdAgcBAwIBAQUBCAErAwkBAQEEAgoBXwEGATMDSwM/AQwBBAIEAQUCCAEOAQgCBAEJAw0BGQIMAgECAwEFAQEDDwIBAVcCJgIFAgkCAQEDAkYDAwIvAQcBCAECAQUBAgEFAgECAQEKAQQBAQEHAQ4BBgETARYCEwEJBAMCAQIDAQMCBgFlAQwBCgEEAQIDCwIDAUgCNAEFAwsBBQELBAECDAMGAg4BBgETASsBCQQEAW0BBAICAQECCwIJAQQBAwEKAQYCUwMiAQsCHAIBAQQCCgMFAhUCEgEZARIBCQEHAQsBAwEBAlsBBwIsAQICAgJTAwQCJwIJAQUCBAEPAhgCAgELAwIBBAEkAQQBCAEOAQECEgEgAgICAQEJAgcCHQQBAQEBBAEKARICEwMQAU0CJwEKAQsBHAETAQgCAgEDAhMBFQIEASsCCQICAQ4CAgIBAQoBKwEGAQMCAQEFAgwCFgIDAQkCNgFTAgwBFAEWAQMBBQECAygCDQMJAgEBAwEEAgIEEwEDAggCEAIuAgEBBwEcAQQCBAMFAgkCNgEEAUECBAIEAgoCAQEDARQBFwJAAxACCgIMAQgBBQIDAg8DAwInAQQBAQEJAQ0BBgMBAQQCBAJNAgkCIgEHARMCAgEMAwwBBgEcAgUBDgEoAgEBAwEHAgUDBwMMAQICAgIBAQEBBgESAS4DBwEPAgMCAwUFAmEBJgIRAQIDAQINAQsBBwIHAQ0BAQEYAysBBQEFBAEBBQIKAgsBBgEBBAECAgEJAwICHAERAQkCEAEPAhgBSgEJAy0BCwEDAg8CEAENAQEBEgIFARwBFAIDAQYBCAEGAQ0CBgEHAgEBCQMJAhQCCwEDAQcCEQIBAQUBCQILAgsBVAMcAzUCDwEUAQUBAgIIARoCDwUBAg4DEQIRAgICBAECAQsCFAILAQQCBQIDAR0BDQJiAg8BDQIPAQkBDAIFAgMBKAIqARkCDgEFAgcCCAEHAgQBAQIBAigCEAIbAgEDFQETATkBDQMoAhcCCgEJAg0BHwEKAQICLwECAQYBBAIqAQkCAQEiAhQBGAMQAjACHwEKAgECLQEqAQ4BAwECAhcBCgIrAQkBAQIDAQYCBgIDAhQCBAIHAwIBCgEZARwBCwEDAhECMgEmAgECBAMXAQwBBQETAR0BCQELAhkBGwERARABAgIHAgYBAQISAgQCAQkCAQYCAgEZAg8CFgIVAgUCKwEYAQMCCAIIAhcBBQMDAgUBEgIBAi8DCAEPAhQBBgIEAQ4CAQIJAQUBCAIFAgUCCQEDAQQBAQQBAQEBAwECAQMCRAIdAQEBeQMLAREDGQIQAQIBBAEKAgcBBQEUAgwBAQEPAhgCDAEKAgECBgEEAQUBAgEFBBsBEAEJAQkCCQIUA1EBMwEGAggCQAINASQBBAIGAQwBAwINAhcCAQITAQMCAwEKAgECCgIPAQkBFAJoATMDBAJEAQYBLgIHAgMEBQICAQQCCAEGAgkBDwEUAwYDCQEJAgIBJwMRAZIBAwkDBQE4AyUCCAEQAwoBBgEGAQMCAwIJAQkDAwERBQQBGAMBAQsBFAEGAhECCwIOAj4CGgEMARkDBAI4AgIBJwIDAgcBBgIEAQIBBAIDAQIBBgEPAQcCBAMEAQoBAgIEAgQBFQECAgICCQILAgYCJgJOAgICJQMWAQQDGgEdAgUBHQECAQoCCgQEAQoBAQEMAwkEBQIEAgUBCAMFAg4CDwINAxEEAgIMAlcCDgMlAwQCVwEWAQ0BCgQHAQEBBQIGAQEBCAEDAgsDBAISAg0BGgIQAQYBBgEBAQoCCQMSAkYBDAIsAwwBEAFQARgCBAMCAQQBAgIGAQQBDAEdAQYBCwECAgEBGAEOAQcCBgMBAgYBCgMWAUMCDQImAQUBDQEQAWcBCQIBAgMBBAEGASUBBwIEAwQCBQECBQMBEwICAgMBAwESAQkDBwEOAgUCAwINAUMCgQECFwIUAQIBAQEKAgsBAwIBAgQCAQIBAQ8CCgEIAw4BBAQEARABCQIcAgUCDwMFAQ8BAgI3AgoDpQEBCAEFAgUBAwEGAQEBAQEBAQQBBQICAQ8BBgIJAgUBAQISAxYBBwEBAiMBCgMMAQ0DNQERAikBCQGGAQICAQkBAQEGAQgCAQIBAQkCEQIPAQIBBQIEAgMCAwEIAQICBgEBAQ4CHwMCAQkBRQKwAQEfAQcBGAIJARsBCQINARABAgEFAg4FAgIgAQoCEAJBAigBEgF1AgUBBAIIAh4CKQEOAhgCDwEFBhECBQIYAgUCPwEBATwBGwJeAhsBEQMxASUBAQEPAgEBCAERAhgBRgIGAlECTgEFARcBEwENAikCBwEEAgIBHAEBAxgCDQIQAVoCoQEBAQEDAQIBAQIGAQwBAwJKAQgBAwEeAgQCIgIIAQYCBAEHAkwBPQFmARABBQIBAQMCDAEhAh4DDQEKAgoDCAINAQEBEgIHAgYCWwEsAgUBCAEsATUBGwEYAT0CCAIDAQECBwIKAwgCDQEBASMBAgENAUsBHAEGAgcCOgI5ARcBDAEPARwCGAIEAwQCBgFOAgMBAgEDAggCZgIGAgYCDAEtA0IBBQICAgoBBQIMATgEAgMEAlQDCgI/AhABJQIHAQ0BAgEqAisBHQILAQIBAQIEAQcBAwM1AgUCBQJVAQsCPwIQARsBCQFYARcCLAEIAQQCQwIEAQUDEgIRATIBAgJNAh0CEQIJAjcCDAEBAhEBAwEPARkCAQERAQkBNQEBAQEBAgEIAgIBDQIRATIBAQRJAgECHAMgARsCHgFNAQwBAwEEAQQBMQIGAQgCBQEXAT4DSQEFAhkCEAEQAQ8CIAE+AQUBAwEXAQMCFQElAQEDBwENARgBNQEIAgMBRAEGAyoCQgEHAQQBCwEVAQ4CCQEIAQIBEAIUASICAQEKAgkBAwFOAVIBBgMbAQwCAgIBAUYBBAEIAgEBMwIGAgEBRgILAQQBJwJVAQMBBQENAhkBHwELAwwBRwECAQQCBQEJARsCEQECAVMBAQEEAQUBEgEDAQkBLwENARQBAwEFAQIBCgIaAioBBwEFAUcBDgEYAwsBAwIFAlwBBAEXAQYBOQEvAQ0CFQQDARoCEgEEAhMBKgEwAQwBEAIFAgwCGwIgAggBFwIIAQsCYwICAhEBAwMDAhcBAQMJAQwDAwINAiIBBgJEAgIESgERARoBAQIJAV4DDQICAhkCIwEBAwwDBQEMAiUBBwEGAQQBAwErAQkCBQE0Ag8DCgEFAhkBBwEEAUQCGAIOAgEBDgIJBCIEFQIwAQIBDgE1AQwECwEsAQQBBwILASoBBwEqARQCQwEBAgIBIQIXAjABDgE4AxkBGQIRAQsBAQIJAQQCIgIBATECBAIFASQCAgEKAhgBBQEbARACPANEAgYBDgIPAR8CAgIWAg8BAQEgAScCBwIBAQYDGwEDAg0COgENAgIBAgNOAyMBCQMCAQECBQIbAQEBHAIYAiABAgIDATECEQIJAw8CCwEfAwYCLAJBAg0CLgEEAQEBDgITATIDAgMgAQEBBQMGAQMBJAIcAzwDBgIWAQIBEAFSAxQBEgMWAQMEBgE9BAEBMwEDASMCVgE0AQUBDgI4AgMBAwIpAxYCUQEeAhUBIwILAT0DCQILASACBgETA1kBEwEYAQUCCAI1AQUBJgIGAQICNwILAgYCKAMBAgQBDgEZAREBBQIJAgEBOwEGARgBKQEFAgMBBgIPAQECJgEuATsCBwE3AUIBBQNHAUwBBwIDAkoCFwIHAQMBPQIKAQcBIAEJAQMCAgEBAjcCDQE6AVwBDwFUAgUBLgMPAQsCBgECAg8CCwIHAwYBAQEIAjwCHQIQAQ0BaQEbATsBAwEEAQIBAQIUAQ4DGwEbAgECEgExAR0DHQERAQwCJAEoAgwCKAE2AQQBBwEKAgUCBwIGAQ0DCAEEAggDLQEIASQBAwJ1ARwCAQEXAgkBRAEPAQwBBgEFAQQBAQICAgQDDwENAwgCAwMBAgQCBAMEAx8CAQIEAgcBGgEXAUwBDgIHAQkBCgIsAQ0BVgYJAQUCOQEKAwQCIQEHAQcDGgEHAVMCBQMNAw8CDAEtAQsBOgIhASECPQIrAxkCBgIPA0ADBQEQAgQBDQEJAhwCVwEbAQMBAQILATQBCAIMAQcCAwNaAz0CAQMOAwgBAQIWAgcCAQJPATgBCwIDAQEBAQIvAQcDDAIGAQIFBwEEAT0BDQRBARADCgEpASQBJQE1AgEBEgEBAgcCIAEOAgsCBgIZBDQBBwEEAwQBAQJGARIBGQEBAQICDwIRAgUCAwEzAiYCBgIDAQYBCwMVAQoBGgMHARoCDAIvAQIEBwILAhwCGwIRAQICFQEEAgUDBgMIAQgCCQEKAQYBTgUEARYCDgEDAQQBCwITAmUDCAEbAh8BCwMPAREBHAEwAQcCQwEBAgIDCAEQAg0CCAELAjsCPgElAisCIQIsAicCZQEkAgoBcAEJAQUBBgEBAgoDAQINAQ4CEQIIAwECAwEaAQEBBwE6AUUCCAIDARIBBQMmAgUBDAJpAQIBAwEPAgICHQIKAQIBAgMIAwkBCQFYAk4CAQEPAgMCIwIIAgoBAQIcAgUBQwEBARUBDwMRAgkCBQIKARQBFAECAgECHgEdARoDIQEEAgwCFAItAQoEFAIHAjUBAgEEAgkCCQEdAScBJgEJAQIBAwEOASUCJAMjAgECBQIaAw4BKgMUAgwBBQEuAQQCDQEZAQwBCwELAwoCBQEgBQEBCAMIASsCRwESARQCJQIrAhIBMQEBAwEBCgEXAQEBAwEBAQMBAgILARcBBAIeAQsCLwEHAgIBNgEQAhABDwEsAwMCKQJBAQgBBgIdAQcDAQEBAgYBEAQdAS4BGAEaASYCBgEQARkCBwEJAhQBBAICBCkCQwEFAwUBJQIFAhcDHQIcAQUBAwE7ARICGQIQAg0BAwEOAh8BVAEZAQIBBQEIAi4CCQMdAWIBDwEWARMBGAEMAwMDCgEIASQCRwIZAQIBBAIWAhgBBAEBAzUDEQE7AgUBBgEHAioBJQIQAgcCJAIpATUBCQITAQcBEQEKAgYBBAEqAQsBQwENAkACEwI/AiwBhAEDAQEFAR8CDANBAQ4CBQIOAikCOAHNAQIkAQQCDAINAwMBLgEHAggBAgIGAgUCNwIUAw0BBgIFAQYCEAExATEBJwECARYBFQEJAg0BJgM1AQgCCgEGASYDDwITBAgCAgIMAgYCPQEEATACJwEiARECAgIJAgMBJgIvAg4BGwQDARYCEAEJAg0CAwEJAl0COgELAQsCAwEOAwcBGQEJAgsCJQEnAyoCBQIdAxEBEgIJAgMCggECBAIKARsCBQIIARUBBQMIAhECJAInAicCAgIGAR0CMAEPASsCSgIWARYCBAMTAgEBDQMHAwYCCwEIAwgDAwEJASUCDQEcAgkCHQI1AQkCEAICAgYBIQMCAVQCEgIUAgEBEAEGAgYDCwEIAgkCAwIwAQwCBgEIAikCEQIUAxcBJgIVAQsCAwE9AS8CDQEBAg0BDQEFAg4DFgFCAwcDBQITAQ4BIgIEAjABCgECARcBSwEyAw0CDgEjAwsBCAMwAwkBBQERAgUCAwEHAjECNQIJAgECdwEPAQUBCAIuARMCCwIQASMBBgIKARcBBQMCAmwBHQF9AU0BCwEaAh8BMQFwAgcBAQESAl4BBAEMAQcBNQEVAgUCCQIaAiIBmgEBCgEBAgEBdwFDARECCQIEAxsCBwEjApkBAgkCCgE6ASoDFQFBAQIBAgMJAgYBEgEIAQECAgMBAcYBAgwCLAILAioCEAEXAwkDDwISAQQBBAIeAggEAgJbAo0BARUBBAI3ASABCAMJAiMDCAIZAgMCCQIDAVsDVgMzAhUBQwELARcCBQEpAgEBBAEMAQ8DcAFXAwQCIgEKAhcBBAIQAVQDKgIRAg8BCgJeA3UBEAIRAg8CAwUDAgECBgFUAj4CBAIUAl8BdQIQAQIBCgIPAQsDAgNIAVsBBQEPAdUBARUBCQMOAgUCBAKQAQMGARYC4wECBQIYAg8CBQJMAQIBRwIFAhYBtwEBMwIPAicBAwFEAUcB1QECMwIQAQoCGgICAm4BLwISAgcBmAEBDQIFAj0CAgEBAmUBGAEuARACBAIbApcBARQCQQEBAgwBawEzAg4DKwGoAQJEAQgBGQJFAjMBFAIxAe0BAiICRQEQASMBEQIBAZgCAyMBQQEJAhABIQMSAZoCAyICQgI8AQcBMQK1AQG1AQGeAgLuAQMPAqcBASkCTAFYAQUBQwELAgQCpwEBdwFeAQEBBQFGAwkBpwIBSwFPAw8C9QIBQQEKAhAClQIDCwJUAfYBAU4CKgMLAlQBIAH3BQG/AQEJAQYBEAIFAusBAb8BASECBQH9AgFcAfgCAQ8BMQENAgUCBAGtAgFUATcBDQIDA+kBAkcCRQE4AQoBAgEIAQoC6QECSwJCAQYCDQEhAQ0BBwMIA+kBASUFeAEDAQEBEgEiAgkCkAIFcgEFAQIBAQIOAQMBwQICHQIYAT4BBAL2AgIYASECNQGkAgJMAQMBJgIEAQoBJgGkAgFGAgUBAgIGAXUBBgLEAgMIAgUCdAIGAgoCpgIBEQILAioCTQIGAQsCjgIBFwEeAikDNAEDAgYBDAEGApoCAjUCbQEHAQsBBgLDAgIFAgYCbQERAvoBAkUBAwMDAgUDaAIDAQQBiAICSQbLAwEIAgECVQEUAecCAtQDAXgBCgHOhQQCAQIIAgIBEQEIAQIBCwIBAQMBAgEIAQIBFAH4AgITAQYBEgEMAQMBCgIIAQoBAQLpAgICAQECDAEDAQEBAwEKAR8BDwIOAU0BKgH3AQEBAgYBAgEQAQwCHQEDARIBBQJFAgMBrAIBAgEmAQgBBgMHARABTgIMApUCAQUCEQEDAQwBCQEGBAUBAgIDAQgBBwIJAVYClQIBAgEEAQsBAgEBAQsBBgEDAgYCAwINAQQBCAFQAQsBqgIBAwEDAQIBJQEEAw8BAgEKAVQBKwLwAQQDAhQBAQMDAg8BBwEDBAECAgEDAQUBBQEEAQIBAgEFAUkCSAHYAQEGAQgBCQEBAgMDBwEJAgkDBQEDAU4CFgJIAucBAQQBCQEBAwIBBAEHAQcBBQILAUwCFgIFAhoCDwHtAQICAgYBEwEQAQoBAwEGARABDAEUAQMBEgIMAQsBBQIIARsCCAIFAQoBFgHkAQIIAgIBGAEJAgwBCAEFAgECAgEDAh0CDAELAQoBAQIdAgYBEwEVAtgBAQUBAgECAQMBCAIFAQECBQIdAQYCBgIaARACBAJFAgMBFAENAdwBAQIBFwEJAhABCgECAQcBAwIBAQgBCAEDAQQBAQEHAgkBBAMDAbgCARMBBQEMAQEBEwESAQ4BCAELAQkDAgF8AgMDzgEBCgEQAgUCAQEDARcBCgERAgcBDgEEAQECFgJtA9kBAQQCCQIGAQYBBAEHAQUBCwEGAQMBBAEPBAIBBwICAgUBgwEC6QECCgEHAQ0BAwESAQQBBAIaAgMBJgEGAU8C5AEBDQMBAQEDAwEMAQwBBAEWAQ0BAwECAQMBAgIJA2oC6wECAwMCAQIBAwMFAhsBCwEHAQoBCQEDAQoBAwEJAi0BSgEIAdsBAxEBBgEDAgsBBAENAgQBCQIJAQMBBwELAQMBBgFzAeQBAg8BEwEhAgIBCgEDAgECCwEDAQkCAgIhAl4B1QEBBgEBAQUBCAIPAgoBCAEGAQYBAwEBAgYDAQEDAbMBAccBAgEBCQIIAQECEgEFAQIBAgEOAQcBAgEdAZYBAQUCwQEBGwEBAhgBDQEFAQUCDgEIAQUBAwKbAQK/AQIFAiMBEQIJAQUBAgECAQ8BBQIBAQEBBwIEAxUCbgHWAQIDAQQBDQEMAQgBBAIPAgoBEAIGAQMBCQMVAlQC6QEBEgEEAgECAQEGBAUBHgMDAQECAwEDAhICCQITAgEB5AIDHAEEAQMDBQIbAhwBzQICBQIHAQQBBQECASIBAQIPAgIBBQEKAR4BAwJ8ArUBARQECQEHAQ4DBwEDAgEEAgECAQgBEwIBAQICAwGCAQEgAggB2gECBgECAgcEBAIEAQIBCAEFAgECGQIJAhsCTgEEAhEBGAG9AQIJAREBBAEQAREBDAEBAgcCGwEcAk4BBALwAQEGAwgBBAENAgIBAwICAQ4CAgEGAwQCBgEFAX8CDQILAdYBAQcCAQEBAgECCAEKAREBCQEBAgIBBgMBAQ4BBAJ7AfIBAQQCAQECARQCAwIQAQEBAQIEAQEBDgELAQ0BGQFlAR4EBQHGAQIMAQMBIAILAUABCQJZAxMBCQEBAQYBsAEBHAEDAgcBCgMCAQEECQIHARcBNgJYBAwCyQEBEgECAQIBBgMGAwkCAgIBAQoBBgEDAQECBgEJAjMCBAIVAksCzAEBBgEOAQkBBwICAQEBAwEFARgBBgEBAgUDAwEKASgCAQIVAgMCOgITAcoBAQYBGAEFAQIBCwERAQUBCgMGAQEBIgIJAQQCBgEJARYBPQEUAtsBAQIBBQICAQoDBQIIAQUBCQIKAgUBHwIJAQwBXgHWAQEGARICEwEDAgoBAgECBAICAgEJAhYBMgFSAuQBAQQBDgEGAQcBCAEOAQIBBQICAQQBCQINARUCHwETAQgCMwMFAtgBAQkBEgEEAhABAgEaAREBGwIJAhIBCgEDAgMBCwE4AgIB1wEBIwIIAg0BBwIQAQ0CJgIFAh0DRQH2AQEMAR8CBQICAQQCAQEFAQcCAgEkAwMCxQIBGgERAQoCCQIBAisCFAMDAicClAIBBAEFAR8BBAEEAQQCBwEZAgUBLQEkAQgBAQK5AgIXAQQCAwEKARMBAgESAwkCEQIVAwUCnAIBBAI0AQgCBwIBAQUBBAEeAzMDBQExAuUBAiYCBAECAQgBBwIIAREBBQEEAgICEAILAx8CBgIHAS8BBQLmAQEjAQcCAgIuAwMCHQEeAQICDwEDATADnwIBEQECAQsCBAEEARUCAgEbAQgBCQE6AQMCMAHZAQEGAQsBAQICAQECEgIRARgCLQI0AioBDwHZAQEYAQECCAEMAQcBHwIQAR4BIAQQAgwBGwMDAucBAQECAwEKAQsBFwILAxECFwJYAhsCAwPuAQEBAgQEEgEKAQMECwIrARYBZQHwAQMFAQMCBAEEAQIBAgEGAggBDAImAiEBOgKqAgEyAg0CCAEiASEBDQIJARcD9AEBBAIEAQMBAgIQASsCDQIcAgcDJQENAgQBDAEPAe8BAQgCAQENAQIBCQEcAz0BCAIcARcBiwIBCwEMAQYBGwIGBAMDMwIFAigBFwEFAjMB0AEBAgIHAQQEBgICAiQBBQMRASEBAQIDAgMEPwKBAgETAQIBCgICAQUCAgICAVEBCQQEAQkCGgKVAgIRARMBAgEKAS4BLgECBAkBGAMuAQYC4AEBAQEGAQIBAwECAQgCDAEPASkBVwIKASMCBQPmAQIBAQIBEgERAjYCXQEyAeABAg4BAwIBAQYCBAEJAgQBAQEKAQoCFgFLAj8CAgLzAQIBAQMCBwEDAQMBBwEXAxwCBQIZAQwBBAIPAgwBGQL4AQIHAQICAwEDAQIBBQIQAQMBCAESAh0BBgEEAhMCCgMBAgIBAgEgAhIB9gEBEwEDAQIBBQELAhEBOwEKARsBJwGPAgIUAQECAQIEAQMBEQEyAgoCOQEKAhMBggICBAEHAQUBCAESAQgBMgFRAhIC4QEBJQMGAQIBAgEMARABAwIFAi0DCQMgATYBAgIRAQYB6QEFAgEWAQQBAgIHAQMCBAIuAwgEHwI3AgwBBgEGAuQBAhgBBAE6AhECKwM3AQwC0wECAgEbAhECCQIKAQIBAQIEAQMBFAMZARkBbAHiAQEBAQIBCwEFAgIBCAIVAQIBDwIbAoYBAdcBAQUBCQEDAgQBDgEKAQ0BCAEeAVABhwICCAEIAQQBDgIEAQQBCQECARQDBwEDAgYDBgEJARIDBQEMAQMBFQFAAdUBAQwBCgEDARUBEAEGAgQBAwMTAwYBHAMEAgsCFQECAk4BzAEBFgECARUBCAELAgECAQEGARIBJgEpASMCGwHZAQEDBCECAwEKAQQBCAEXAh8BFgI8AQkBGAECAgYCGQG7AQECAQMBAgEEAQMBAQIGAQMBCAEKAQYBAwEHAQICDAMgARYBCwEdAhIBDwMQAQ4CAQESAtABAgIBAwERAgEBAQIGAQsBAgECAQQDAQEBA0ICBwERAg8BFgIgAuoBARoBBQIWBAMCDwEHAxYCBwIRAQYBAwIFARABjwIDMwImAQQBAgEHAxYCIAICAzACHAHXAQMJAQkBAQEdAScBAwI8AQwCJQInA9wBARABFAI7AhoBGQIzASgCzwEBCwEnAhABKgFBAgoBAQEGAjYBCwILAcgBAQEBBAENAR4BBQENARwBBQJGAQECBQEIAS0CCwEMAQMBvAEBAwELAREBGQEYAQYBEwEBAzwBGgIMASACGwK6AQQCAQsBAQMIAgICCQECAgEBCAIYARoBAQM7AhQBEwIrAs0BAxkBAQESAgUBNAIBAT8CFAESAxkBDQEDAdABAxQEAQEJAQcDBAEKAQEBKAI6Ai8BAgELAgoBDQHiAQEDAQEBAQEDAQEBDQEDAw8BGQGAAQEKAi4CvQECDAICAgEDAwEBAQEBCgIHAQMBIwEjAjoBDgEDARcDEAMbAbsBAg4BEwEFAQsBAwEDASoCFwEFAywCBQEOAQMBKgHZAQECAgoCEwEFAQUBBQEDAQICKgEeAi0CQALhAQEVAREBAQENAQcBJQIRApQBA8QBAQsBBQEDAQMBDQEBAQQCBwECAikBUwITATcBAgIDA9QBASEBBwGUAQE/AtQBAQ4BEwEGAj0CKgIOAgsBLwHkAQEDAQUBAwElAUMBDAIcBQwCCwEKASQBEgHNAQECAgICBAIDARYCDAI1ARoCOgJAARMBzwECBQIxAh0BBgFPAVUBwQECDAIFAR0BAQEBAQ4BAQIrAQgBAwElAaoCAQcBAwEXASMCNwFAAUkCxQEEBwEDAQcBDgIQAhkDKAEFAgUCFgMKAgYBVQPAAQE/AQ4CAQIDBC4BAgMEAhMCEgIiATICygECAwEDAQQBCgIGAQMBEQMMAT0BBQIlAiQBRwEGAbwBAgoCBgERAQEBRgEmAQgCRQIJAwMCGQEGAboBAQEBCwIDAgEBEQMeAiYBLwIKAQUCJAEHAgUBCgIFAxEBCQGrAQEkAgcBDQEeAToBKAIvAQYBAgEMAgMDAgIXAasBASwCBAIBAQEBAgIBAQwBSQIRAggCCwESAhsCBgEPAQMDIQHIAQEJAQICAQEZAwgDHwEWAQUBEgEIAR8CBAICAQwCCAEMAwcDDgMMAcYBAgEBAwEJAQIEAQEQAQYCCQIgAQ8CBAIdAgIBJQIBAgwCCAENARYGAgEJAakBAQEBFgEFAhEBBQIIAUgBJAI5ATECAwEMAQUBoAEDAwERAQMBFQEKAgMDDwJaARQCCgEZAQoCBgEvAgUCuwEBBQEtAh8BEgERAxYBIQEFAQQCFwMGAdkBARICBAIFAQsDBQEDAgsCBwMdAhIBEAJAARwDCwIBAtMBAQMDAQICARMBBwMMAQQBDwEuAg4CBAIGAhgBPAMDAQYDAQEHAgQCBAENAgYBqgEDAgIBAQICBAIDAQcDBQEBARICRwEGAScBJQIKAgkCBAEGAgoCGAIGAQYBwQEBFgIHAQEBKQIYARcBEQIdAiADEQLuAQIWAgcDGgEFAgUEBQIfAggBEQEeAiADCgEGAgICywEBAwEPASkBJAEGAQEBBgIfAhQCIwIcAQQBCwEKARcCBQKrAQYIAgUBBAIRAw8BBAQiAikBDgIFASoCAQIRAwwBJAPEAQEbAwQCNAECASECCQIIAw4CEAIQARMCJwEIBMMBAgICGAEFAgQCLgEVAg0BFAJoAQYCCAPFAQECAg8BHQEWAg0CGQErAm4BBQQDAbcBAQEBAgIIAgMDEAILAyMCCwMKAioDcwOzAQMjAUoDrQEBtAEDAwMCAgcBCQUCAgEBLwEIATwBRAFAArYBAwMBHwEaAVYDQgEDAisCFwKuAQEDAhwEGgFWAwkBPAMrARcBqAEBHQEDAQMBEAIaAhICBQEPAQ8CGgETAQ4BBwERAhsB0QEBAQEKAg0DAwEDAQwCAgIGAREBAQISAgUBHwELAQsBAwISARICCgEHAQEBGQQEARYC0AEBBQIIAQUDCQMgAQwBDgEbAgsBAwIkAwkCBwEiAgYBCQIDAwYCxAEBCwEHAQQCBgImARsBIgEDASsDBgEBAzsC0QEBDgIBAQQCdAIyA4ACAQEBBAIIAgECCwIBAQQCFQIRAxMCNAIqARECKwEDArwBAR0CAgEFARADDgIRAy8BEwFPAeIBAQkBEwECAgUBAgIJAQsCBgIDAT8BEwEvAh0CHQPtAQEEAREBAwIHAQsCOAI8AgEBDwIdAgkDwwECBAEYAg8BBwENARQCFwEgAjwBCQIBAg4C5AECDgENAQIBOQIWAgkBFgEBAgIBIAEjAw0CFQEBAQECFQEKAqcBAQEBDQEHAQUEBQEIAQEBCQIdAhYCAwIEAQQBBgILAQICKQIZAiQHBQEaAq0BAg4BCQICAQIBFAEDAQQBCQIGAgIDFQIDAQUBBAENAQgCKQIkAhkJBgERAggCAQGnAQIOAQICBQICAQIBAwIDAQgCBQEBAhICBQEyAjIDJAIZCBkBCQEBAqsBARcBBwEFARECEgEYAjcBLQIGAgICBwEaBSgBqwECAQMJAQkBBgIFAREBBQEEASADEQJNAQQBBQIEASQEEAIGAdIBAQgCAwEYAiYCAgMLA00BCgEpBRwCtwEBBQEBAQQCBgIIAgIEDgIEAigBEQQMAQoBLgECAhsDCwIMAh0DDQKmAQMJAQUBHwEuASYDCQEtAgICCQESAQUCLwECAwcBAQIBA6YBAgoBBAQMAgkBAQECAgYCFwESAiEFQwITAxECIAECBAYBAgEBAr8BAR0BOQEIAhACIwEBAwgBJgNAB6wBARICAQEBAw8BBAQEAjMBBQIBARgBEgILAQECBgIeAQcDBAIUAuEBAQkBCwEXATMBBQIsAkQDFQEiAqoBBAkBBQEJAQoCAQEBAQgCAwEDAwQCBAEnARgBIgITAigDOAEBAagBAwMBCQEvAgUBEAEJAhEBGAEXAgkCDAMEAiMBBAI7AacBAgUBCAICAg8BAQESAgQCFwIDAQQCKgEwAygCIgIZAwICpgEBBQGGAQIXAhcBaQMCAqUBAgUBIgIDAwkBIwFHAggCWwEbAwICAgGlAQEuAhgBDwIBARUBMQEJAYEBAaUBAQgCBQMGAhEBAgIBARUCHQKAAQL+AQIFARoCBQIoBQgCGgIhAVsBGgGoAQELAQIEBAIEAgsDAwEHAwUBKQQJAhoBIQIzAQICHQIEARICEAGlAQIFAQICBAEGARkDEgEIASsCBwISAgcCIgEQAS4BEAIFA7YBAgMBAQEMAgEBCwEDAgkCAgICAgcCCgEIAQEBKQETAQgBAQIEAQcBEwEQATUB2AEBBAEEAQMBCQEVAgMDEwEBAU0CBgI/AQIC6QEBBQEJAQICHgMGAQUBFAEYAioCAQJFAQEBAgEmAsIBATMBDQETAhkBKQFLAgYBHQHGAQMVARMDBgJmASUBIwMHAxoCCwOwAQEBAQUDKQIgAXMCIQMJAhsCCwEBAa4BAQEBAQEFAQsBFAIBAQoCCwIQAQgCCAEhAjgCJwE4ArkBAQEBAQEPAQgCNAEJASEBOAIKAgIBOAEZArkBAwEBAgEMAR8BAgJTAzUBAwERAxoCBwIRAQcCwAEBDgEJBkoBaQMSAgcBGgG0AQEFAQcCBQEKAQMBCgIDARgBJAELAUYCDQEBAw8CBgIlAQICAQLEAQMCAQcBIQEGAhECGQI7ASUBAQIYAgoCGgQHArcBAQYCAwEHARsBBAIWAQIBEwMDAgMBAwIsAgECAQInAgMBEwEEASQCCAGcAgMHAgMBAwEoAh4CAgIPAQkBCQEDAgEC4gEBAQELAQEBFQERARsDBQIUAiIBCwI9ARACIgICAbYBAgEBDQEBASkBGAEJAhUCNQEBAQ0BNgEBAiUCtgECAQEBAQcBAgQRAQsBAQEGAgEBAQEWAQ4BCAEFAgEBRgE2AQYBCAHZAQETASICIwMGATMBWQEDAQQB0QEBAgICAhEDAwEBAQgCEQMaAQkCPgEUAQQBPwEEAQUC1gEBAwEQAhsCGgINATsBXgEBAgICFwG9AQIBAwcBAwECAQ0CNQJ2AQYDHQEBAxMCBQIHAgYBsQEBBQIFAQIBAwEEAgQBCgGiAQEGAh0CAgICAQIBHQGrAQIDAQwDBQQBAQIBBAEEAgkD0QECBwHIAQESBBkDpAEBGwIDAg8CywEBAQIQAwsBCwGnAQIfAg0BAgLJAQECAygBBwGoAQEFAiADHwKlAQEFAQQCCgIFAQsBAwEEAgEBAQMBAacBAgQDQgSlAQEUARECAwENAQYCnwECBAI+AQUDpQEBAgIDAQsCEQICAgwDogEBOwEMAgUBpwEBBgIfARACAwGhAQIeBAQBCQERAQMDqgECCgEIAQUBAQIKAQIBBgEHAQMCqgEBFQIBAQMCCQERAQMCrAEBCQIQAQMBAQIGAgcCBQGmAQEHAgEDQAGiAQEDAQsBAwIOBAYCBQQFAQEBrwEDBwEBAh0BCAIHAs0BAckBAggBAQEJAxMCCgHXAQEDAQYCyQEBBQMGAQwBuwEBCQH5AQIHAQwBEAKpAQEGAgEBDwEBAQsCFAGuAQIUAQUBIQGzAQIRAQkBAQELAQsBwQECBQIHAggCwQECEAIJAQ0CCgHvAQSmAQE7AQEB7wEBpgECIgIKAgcBAgKTAwEZAQMBAwEBAQUBAQEIAaADAQIEDgIDAQICAwMEAgEBCAGjAwEYAgYBBAIRAaQDAgEDBAIDAQECAwQMAQQBBAKuAwIZAqUDAgQCDAIBAQIEDgIJAQwBlwMCBwEPAQsBEwGcAwIBAQQCAQENAQsBBgIIBJ8DARQCCQGtAwEHAQgCEwMHAQgBAgGvAwIMAQMBBQGoAwIBAR4CAwEEAgUBnQMBAwMZAQsBrQMBGwEKApVyAg4CxQMBBwHHAwENAfAKAg4CCAK7AwEKAg0BxgMBkwMDBwIGAswDAkUCjQMCQwEHAcwDAgMBpQECBwHmAQLkAQEIAeYBASoCOwLlAgIFAmUCBwFxAgIB6AECQwInAQgBcQEDAQwBywECGgE4AjABawIbAsQBAhoCLAOmAQEIARMBzQECQAKSAwINAjABqAECHgLUAwKcAgGvAQLwBQGrAQELAckBAh4CNwKHAwPKAwMIARICNAGoAQHYAQICAgEBFQPfAQHYAQEDARcB4AEC1wEBAwESAaUBAQkCSgHZAQGlAQEIA0YBAwHXAQGxAQJGAdsBAfgBAQIB0AEBCQH3AQECAdABAgUCAQEBAtEDA8UDAQwDwwMBAgENAZcBAUgB4wEBAQKlAQEKAT0B4QECAwERA5wBAUEC4AECEgLhAQLdAQIGAQECCQHIAwECAQUB1QMBnAEC1QMB7gMC1AMBywMB1QMBDQHnCgGXCwHLAwEJAcsDAqMHAuAGAQwCLAGaAwE6Ad8GAlID1QMB+gYB1QMBmwYC0wMD0wMDEATAAwETA14B9AICXgMEAt0CAgkBZQEFAt0CAggCCAFZAgcC3QICEQLUAwK6AwNxAQICDQLOAgJ0BAsB4QICcgHhAgF1Ao0BAtUBA2cBBQGNAQIBAdQBAwMEVwIHAQUBegESAgEB1AECBARXAogBAfABAlkB/AIBUALlAgEaAQIBUAIDAZ8BAr8BAhoB7AECCgHAAQIZAlYBlQEBGgGwAQIJAQ8BWAHhAgEKAQ4CaQLbAgJyAeECAm8E6QICAQFyAZIBAQUCxgEDiwIBxgEE/AEB1QEByAUCzwEBDAL2AQLcAQEGApsHAdUDAeIFAdUDAdQDAtQDA/gMAdQDAtABAoICAhMCuwEBgwIBFAHFAQECAfYBAgkBZQNoAQIB+wECDgFbA2sB+gEBDwLIAQL5AQK1BwGrBwHVAwHCAwIRAcIDAQQB1QMBCQLPAwHVAwHrAwHVAwHcAwGiBwHUAwLkBAIBArgCAQcCgwECBgICAQICuAIBiwEDCAIDAtMDAq4CAZMBAcECARMCnAEB0QMCAgHQAwMBArwDARkBoQICCgQFAZ4BAa0CAqYBAZ0CAQ8BxQMBpQEB1gMCnwcBGQK6AwEZAfsCAT8B9QYBvwMCBgEMArkDAQUCEwI4ApoDATkBHgL0AgFfAe0CAQcBzQMB1QMB1AMDQgGIAwEDAQQBBgE8A4kDAgsBPAPZAwKHAwFMAg0BmgIBqAEBEQHPAwOTAwE/A5MDAbIDA9EDBRcC1AMCxgMD0wMDAgEPAcADApcLAZMHAtwOAe0LAfEFAcUDAQ0DxQMBBAEIAgEC0QMBAQO/AwHbAwEFAgoBwwMBBQELAtMDA5MHAskIA70CAZUBA70CAQcBjQEDxQIC1AMCgwECBwK9AgEIAYUBAgYCvQIBBgGHAQLRAgGCAQK6AgMJAgsBAQJ9AbsCAgYCAgMKAQEB0wMDgwQBZALuAgJkAe8CAkUB1AMC0wIDAgLPAwIEAXgBAgHYAgJ3AgEDHwG3AgJ3AgECIAHVAwHUAwPTAwKvAwEDAs8DAwICngIBsAEDAgKeAgGwAQIMAtMDAwwC0AMBAgPPAwICAs0DAqgDASoDAgKkAwEdAREC1AMCxQMC0wMD0wMCEwLUAwEEAtQDAfsKAQ==');
  for (let i = 0; i + 1 < A.length; i += 2) for (let k = A[i]; k < A[i + 1]; k++) G[k] = (G[k] | 8) & ~128;
  for (let i = 0; i + 1 < B.length; i += 2) for (let k = B[i]; k < B[i + 1]; k++) S[k] = 1; }
/* v4.54.0: RIOS — células de rio e lago do mapa principal: dá para entrar andando e atravessar, levando o mesmo dano da lava (RIO_DMG por segundo). O mar continua fechado. */
{ const raw = ((b) => typeof Buffer !== 'undefined' ? Buffer.from(b, 'base64') : Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))('qAwB1QMB1gMB1gMC1QMC1QMD1AME0wME0wME0wME0gME0gME0gME0QMF0QME0gME0gME0gME0QMF0QMF0gMH0AMIzwMJzgMJ0AMG0gMFhgIJwwEEhAILwwEEggINwwEEgAIIyQEF/gEIywEE7gEGCQjNAQTlAR7PAQTeASPQAQTdAQ4HDtIBBNsBDRAE1gEE2gEI8QEE1wEH9AEGwQEJCQf2AQi8ARr7AQm2ARv/AQi0AQcEDoICCcIBBocCB9EDBtIDBNIDBdIDBNIDBNIDBNIDBNIDBdIDBNIDBNIDBdIDDMoDDcsDDMsDDNMDBNMDA9IDBNIDBNIDBNMDBNIDBNIDBNIDBNMDBNIDBNEDBdADBs4DB8wDCcwDCM0DCM0DBs8DBdEDBNIDBNIDBNIDBNIDBNIDBNMDBNEDBdADBc0DCMgDDscDDscDDYABA8UCCYUBA8QCBYkBBMQCBIsBA8QCBIkBAQMBxAIEiQEDxQIEiQEFxAIEiAEFxQIEhwEGxQIEfw3GAgR8D8cCBHsPxwIEewUEBcgCBXoE0AIIegPPAgl6A9ACB3wD0AIFfgOwAgOfAQSvAgadAQOwAgebAQSwAgeaAQWyAgSaAQW1AgEDAZcBBbgCApcBBLgCA5cBBLcCBJYBBbcCBJUBBbgCBJEBCYsBAawBBY4BCowBAawBBY0BCrsCC4cBB70CDYIBAQMCwgIOgAECxwIOfwPJAgt+BM8CCXsEzwIJegTQAgl5BNACCngE1AIGeATVAgYGCGkEkAEBxQEFBQpnBZABAcYBFGUFkAEBxwEVYwaQAQHIAQwCBmMFkQEByQEIBgVjBJEBAcwBBAgFYwSRAQHYAQZiBJABAtgBB2EFjwEC2QEHYQWNAQLbAQdhBYsBA9wBCGAHiAED3gEGYQeGAQTfAQVjBoUBBN8BBWQGhAED4AEFZQWEAQPgAQVmBIMBBN8BBWYEhAEE3gEGZgSEAQPfAQVnBIMBBN8BBGgEgwEE3gEFZwSEAQPfAQVnBIQBA98BBWcEhgEB3wEGZgSDAQLiAQVmBIMBA+IBBGYEggEE4QEFZgWBAQPiAQVnBYABA+IBBWgEfwTiAQRpBH8E4QEFaQR/A+IBBWkEfgTgAQdpBH4E3AEKagR+A9oBDGsEfQTYAQ1sBnsE1wEMbgh5A9cBCnIKdQTXAQZ4CXQE1gEFfAhzA9cBBX4GcwPXAQSBAQVxBNcBBIIBBHEE1wEEggEEcQPXAQWCAQRwBNcBBYEBBXAE1wEFgQEEcQPXAQWCAQRwBNYBBoIBBW8E0wEJgQEGbwPSAQqBAQduBNEBCoEBCG4E0AEJgwEHUiDRAQZ4BAkGUyHRAQR4CQYFUyPPAQV3DAQFUiXOAQV2DwIEUgYbBs0BBXYQAQRRBh0GzAEFdQYCCQEDUQYfBssBBXQGBgYBAlEGIQbKAQVzBwgEUwYjBskBBHMHXwYlBsgBBHEIYAUnBcYBBnEHYgMpAwIBvwELcQZfAgMBKwIBA7wBDHIFXwQxBLkBDXMDYAYvBrYBCXkCYAYxBrQBCHsBYAYzBrIBCHwBXwY1BrABCH0CXQY3Bq8BBYABAlwGOQauAQR+BFwGOwatAQR+A1wGPQasAQR/AQMBWAY/BqsBBIIBAlgFQQWqAQWBAQRXBEMEqgEFgAEFVwRDBKoBBYABBVcEQwSpAQaAAQVXBEMEpAEKfwdXBEMEoQENfgdYBEMEoAENfghYBEMEoAELfwhZBEMEnwEIggEHWwRDBJ8BBIUBB1wEQwSeAQSGAQZdBEMEnQEFhgEIWwRDBJ0BBIgBCVkEQwSTAQMGBYkBClcEQwSPAQgCB4sBClYEQwSOARCPAQlVBEMEdwQTD5IBCFQEQwR2BBMPlQEGVARDBHUEAwIOBqABBVUDQwR1AwMDDgWhAQVVA0MEdQIDBA4EogEFVQNDBHUBAwUNBaIBBVQEQwR4Bg0FogEFVARDBHcGDgSiAQZUBEMEdwUOBaIBBVUEQwSJAQaiAQVVBEMEhwEHowEFVQRDBIYBB6QBBVUFQQWHAQakAQVVBj8GsQIGVQY9BrICB1UGOwa0AghUBjkGtgIIVAY3BrcCBgMBUwY1BroCAwMCVAYzBsACA1UGMQbAAgRWBi8GwQIEVwQvBsICBFgCAwErBsMCBFwDKQbEAgVaBScGxQIFWgYlBsYCBVsGIwbGAgZcBiEGxgIHXQYfBsUCCF8GHQbEAgpgBhsGxAIJYyXEAgllI8MCCWghxAIHax/FAgaGAQTFAgaGAQXFAgWGAQXGAgWFAQXHAgWFAQXIAgWDAQXJAgWCAQXKAgWBAQXLAgWBAQXMAgV/Bc0CBX4FzQIFfwTOAgV+Bc0CBn0FzgIGfAXOAgZ9Bc0CBn0FzgIGfAXOAgZ9BGkK3QEEfQVpDNwBA3wFaw3aAQJ8BXUF2AEDfAV3BNcBA3sFeQTWAQR6BHsGBgHMAQR5BH0QyAEEeQR/DsgBBXcEggEHAQXHAQZ0BY0BA8cBBnQEjwEDxwEGcgWPAQTGAQZxBZEBBcUBBXAFkwEGwwEGbwWUAQfCAQVuBZcBBsEBBW0FmgEGvwEFbQSdAQS+AQZsBZ4BBL0BBWwFoAEEuwEGawWiAQO8AQRsBaIBA70BA2sFpAEDvQEBawWlAQOoAgWmAQOoAgWnAQKnAgWoAQOlAgWqAQOkAgWrAQKjAgWtAQGiAgXQAwXRAwXQAwXQAwXRAwTRAwXQAwXQAwXRAwXQAwXQAwXRAwTRAwXQAwXRAwTSAwTSAwTSAwTSAwTSAwTRAwXRAwTSAwTSAwTSAwTSAwTSAwTRAwTSAwTSAwTSAwTSAwTSAwTSAwTRAwTSAwTSAwTVAwE='), M = WORLD.WAT = new Uint8Array(WORLD.G.length), o = []; let p = 0, v = 0, s = 0; for (const c of raw) { v |= (c & 127) << s; s += 7; if (!(c & 128)) { p += v; o.push(p); v = 0; s = 0; } }
  for (let i = 0; i + 1 < o.length; i += 2) for (let k = o[i]; k < o[i + 1]; k++) if (!(WORLD.G[k] & 8)) M[k] = 1; }
R.RIO_DMG = 250;
R.waterAt = (x, z) => { const i = WORLD.cell(x, z); return i >= 0 && WORLD.WAT[i] === 1; };
/** dá para passar a pé (chão ou rio) */
R.passAt = (x, z) => WORLD.walk(x, z) || R.waterAt(x, z);
/** andável e sem objeto sólido (para quem é guiado pelo computador); quem já está dentro de um sólido pode sair */
R.freeAt = (x, z, fx, fz) => { if (!WORLD.walk(x, z)) return false; const i = WORLD.cell(x, z); return !WORLD.SOL[i] || (fx !== undefined && WORLD.SOL[WORLD.cell(fx, fz)] === 1); };

/* v4.43.0: toda tabela por classe que tem 'mago' passa a valer também para as classes de teste */
R.mortoVivo = mortoVivo; R.CAM = CAM; R.CAMJ = CAMJ; R.camCtx = camCtx; R.camRoll = camRoll; R.camOk = camOk; R.camX = camX; R.camRamo = camRamo; R.DUELO = DUELO; R.wfCls = wfCls; R.duelNo = duelNo; R.FORMA_SK = FORMA_SK; R.skForma = skForma; R.formaTrava = formaTrava; R.bcOf = bcOf; R.wcOf = wcOf; R.AXW = AXW; R.CLS_GM = CLS_GM; R.CLS_BC = CLS_BC;
{ const vis = new Set(), anda = (o, n) => { if (!o || typeof o !== 'object' || vis.has(o) || n > 3 || o === WORLD || o === CLASSES || o === MT || ArrayBuffer.isView(o)) return; vis.add(o); if (!Array.isArray(o) && o.mago !== undefined) for (const k of CLS_BC) if (o[k] === undefined) o[k] = o[bcOf(k)]; if (Array.isArray(o) && o.length > 300) return; for (const k in o) anda(o[k], n + 1); };
  for (const k in R) if (typeof R[k] === 'object') anda(R[k], 0); for (const o of [WN, XN, AXN, WXN, SXN]) anda(o, 0); }

if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
