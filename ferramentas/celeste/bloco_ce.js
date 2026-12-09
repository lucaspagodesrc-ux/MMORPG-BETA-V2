/* ===== v4.8: ARQUIPÉLAGO CELESTE (Nv 300–400) =====
   Mapa separado ao sul das Terras Mortas (x -320..320, z -1110..-1650): ilhas flutuando acima das nuvens, ligadas por pontes.
   Só se chega pelo portal de Nevasca (Nv 300+) → Porto dos Ventos. Gerado por ferramentas/celeste (gen_ce.py + rules_ce.py).
   Monstros = modelos que já existiam, repintados para o céu (branco, turquesa, dourado; alguns com asas — `ck` no MT → CR.KEY no cliente).
   Itens: conjunto do VENTO (OG.wd = 1): atributos do Astral e +25% nos atributos base. */
const CE_REG = 2100, CEP = {};   /* CEP = pontos do mapa (ilhas, ilhotas…) para os sistemas do céu */
{ const P = __PLACE__; Object.assign(CEP, P);
  const ceMob = (model, ck, o) => Object.assign(mcMob(model, o), { ck }), ceBoss = (model, ck, o) => Object.assign(mcBoss(model, o), ck ? { ck } : {});
  Object.assign(MT, {
    ce_harp: ceMob('espectro', 'ce_harp', { n: 'Harpia das Nuvens', lv: [300, 304], fly: 1, spd: 3.4, h: 2.4 }),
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
    ce_b1: ceBoss('espectro', 'ce_b1', { n: 'Rainha das Harpias', lv: [332, 332], fly: 1, sc: 1.0, h: 5, rng: 4 }),
    ce_b2: ceBoss('golem', 'ce_b2', { n: 'Titã da Tempestade', lv: [366, 366], sc: 1.0, h: 7, rng: 4.4 }),
    ce_b3: ceBoss('dragao', null, { n: 'Dragão Celeste', lv: [398, 398], sc: 1.0, h: 7, rng: 5, tint: '#eaf6ff' }) });
  for (const k in MT) if (k.startsWith('ce_')) { MT[k].id = k; delete MT[k].def0; if (MT[k].def === 0) MT[k].def = Math.round(240 + (((MT[k].lv[0] + MT[k].lv[1]) / 2) - 100) * 5.2 * 1.15); }   /* com escudo: +15% de defesa */
  /* origem dos itens: conjunto do Vento (Astral +25%) */
  const OGC = { harp: '#e8f4ff', lobo: '#bfe8f4', vesp: '#3ad0d8', sent: '#f0f4f8', serp: '#2a9aa8', gar: '#d8dde4', mago: '#5ad8e0', guar: '#f0e2b8', golem: '#f4f8ff', peg: '#e4ecf6', bobo: '#7ae0e8',
    elem: '#9fe8ff', assa: '#2ab8c8', ogro: '#e8eef6', cav: '#e8c86a', dem: '#9a8ac8', fan: '#7ae8ff', col: '#6ad8e8', sac: '#f0e8d0', arch: '#ffd86a', pal: '#f6f0e0', val: '#bfe8ff', b1: '#fff0c8', b2: '#7ad8f0', b3: '#eaf6ff' };
  const SF = { harp: 'da Harpia', lobo: 'do Lobo dos Ventos', vesp: 'da Vespa Celeste', sent: 'da Sentinela', serp: 'da Serpente do Céu', gar: 'de Mármore', mago: 'do Mago do Vento', guar: 'do Mosteiro', golem: 'das Nuvens',
    peg: 'do Corcel Alado', bobo: 'do Arlequim', elem: 'da Brisa', assa: 'da Lâmina do Vento', ogro: 'do Gigante', cav: 'do Cavaleiro do Vento', dem: 'do Anjo Caído', fan: 'da Tempestade', col: 'de Cristal', sac: 'do Oráculo',
    arch: 'do Arquimago', pal: 'do Trono', val: 'da Valquíria', b1: 'da Rainha Harpia', b2: 'do Titã da Tempestade', b3: 'do Dragão Celeste' };
  const EL_ = { fan: 'ice', elem: 'ice', col: 'ice', b2: 'ice', dem: 'soul', mago: 'ice', arch: 'ice', sac: 'soul', b3: 'ice' };
  for (const k in OGC) if (MT['ce_' + k] && !MT['ce_' + k].tint) MT['ce_' + k].tint = OGC[k];   /* cor do monstro (o cliente pinta o modelo) */
  for (const k in OGC) OG['ce_' + k] = { sf: SF[k], col: OGC[k], col2: '#1a6a78', el: EL_[k] || 'ice', ft: /b[123]|pal|val|cav|sent/.test(k) ? 'crown' : 'eyes', vset: 2, wd: 1, am: 1.25 };
  Object.assign(QNAME, { ce_harp: 'harpias das nuvens', ce_lobo: 'lobos dos ventos', ce_vesp: 'vespas celestes', ce_sent: 'sentinelas aladas', ce_serp: 'serpentes do céu', ce_gar: 'gárgulas de mármore', ce_mago: 'magos do vento',
    ce_guar: 'guardas do mosteiro', ce_golem: 'golens de nuvem', ce_peg: 'corcéis das nuvens', ce_bobo: 'arlequins dos ventos', ce_elem: 'elementais do vento', ce_assa: 'lâminas do vento', ce_ogro: 'gigantes das nuvens',
    ce_cav: 'cavaleiros do vento', ce_dem: 'anjos caídos', ce_fan: 'espíritos da tempestade', ce_col: 'colossos de cristal', ce_sac: 'oráculos de mármore', ce_arch: 'arquimagos da tempestade', ce_pal: 'paladinos do trono',
    ce_val: 'valquírias celestes', ce_b1: 'Rainha das Harpias', ce_b2: 'Titã da Tempestade', ce_b3: 'Dragão Celeste' });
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
    { id: 'ce_ferreiro', name: 'Ferreiro Zéfiro', icon: '🔨', x: 12, z: -1160, col: '#d8dde4', tabs: ['forja', 'aprimorar', 'quebrar'], greet: 'Aço forjado no vento fica leve como pena e duro como a montanha.', hat: '#2a9aa8', smith: true },
    { id: 'ce_bau', name: 'Baú do Aventureiro', icon: '📦', x: -14, z: -1148, col: '#8a6a43', tabs: ['bau'], greet: 'O mesmo baú da Vila Aurora: seus itens guardados aqui são compartilhados com todos os seus personagens.', chest: true },
    { id: 'ce_dg', name: 'Guardião das Nuvens', icon: '🗝️', x: 2, z: -1166, col: '#9fe7ff', tabs: ['dungeon'], greet: 'Cinco portas se abrem entre as nuvens. Vendo o ingresso de cada uma — o que espera do outro lado, só o vento sabe.', hat: '#e8c86a' },
    { id: 'ce_aura', name: 'Pastora Aura', icon: '🐑', x: Np('i1')[0], z: Np('i1')[1], col: '#f0f4f8', tabs: ['missoes'], greet: 'Minhas ovelhas pastam nas nuvens. As harpias acham que elas são o almoço.', hat: '#7ae0e8' },
    { id: 'ce_sylvan', name: 'Druida Sylvan', icon: '🌿', x: Np('i2')[0], z: Np('i2')[1], col: '#7aca8a', tabs: ['missoes'], greet: 'As raízes deste bosque não tocam o chão. Elas seguram a ilha inteira no ar.', hat: '#2a6a3a' },
    { id: 'ce_teo', name: 'Arqueólogo Téo', icon: '📜', x: Np('i3')[0], z: Np('i3')[1], col: '#d8c8a8', tabs: ['missoes'], greet: 'Estas ruínas são mais antigas que o próprio céu. Alguém as construiu aqui em cima — e sumiu.', hat: '#8a6a3a' },
    { id: 'ce_abade', name: 'Abade Celestino', icon: '🕯️', x: Np('i5')[0], z: Np('i5')[1], col: '#f0e8d0', tabs: ['missoes'], greet: 'O mosteiro reza pelo vento há mil anos. Ultimamente o vento responde com garras.', hat: '#e8c86a' },
    { id: 'ce_bento', name: 'Moleiro Bento', icon: '🌾', x: Np('i6')[0], z: Np('i6')[1], col: '#c8a878', tabs: ['missoes'], greet: 'Os moinhos daqui giram sozinhos. O problema é o que gira junto com eles.', hat: '#6a4a2a' },
    { id: 'ce_kael', name: 'Vigia Kael', icon: '🔭', x: Np('i8')[0], z: Np('i8')[1], col: '#9ab8d8', tabs: ['missoes'], greet: 'Daqui eu vejo a tempestade nascer. E ela está me olhando de volta.', hat: '#2a3a5a' },
    { id: 'ce_lume', name: 'Oráculo Lume', icon: '🔮', x: Np('i10')[0], z: Np('i10')[1], col: '#d8b8ff', tabs: ['missoes'], greet: 'Vi você chegar antes de você chegar. Também vi o que acontece se você falhar.', hat: '#6a4aa8' },
    { id: 'ce_seraph', name: 'Guardiã Seraphiel', icon: '⚔️', x: Np('i11')[0], z: Np('i11')[1], col: '#ffe8a8', tabs: ['missoes'], greet: 'Guardei este trono por séculos. Agora um dragão dorme nele — e minha ordem marcha ao lado dele.', hat: '#c8962a' });
  const UQ = (id, npc, t, d, tg, qty, rec, x) => { const q = Q(id, npc, t, d, tg, qty, rec, 0, Math.round(rec * rec * 25), x); q.need = rec - 2; q.rw.xp = Math.max(20, Math.round(q.rw.xp * .6)); return q; };
  QUESTS.push(
    UQ('ca1', 'ce_aura', 'Garras no Rebanho', 'As harpias descem das nuvens e levam minhas ovelhas. Elimine 30 harpias.', 'ce_harp', 30, 301, E('boots', 302, 3)),
    UQ('ca2', 'ce_aura', 'Uivos no Vento', 'Lobos que correm sobre as nuvens cercam o pasto à noite. Elimine 30.', 'ce_lobo', 30, 304, { sp: 1 }),
    UQ('ca3', 'ce_aura', 'O Pasto em Paz', 'Mais harpias chegaram. Elimine 45 e talvez eu durma.', 'ce_harp', 45, 306, E('ring', 307, 3)),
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
    UQ('cm1', 'ce_cmd', 'A Rainha das Harpias', 'Toda harpia do arquipélago obedece a uma rainha, no ninho ao sudoeste. Derrube-a.', 'ce_b1', 1, 334, { ...E('helmet', 335, 3), sp: 3 }),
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
    mob: { dg_na: ['Sentinela da Torre', 'ce_sent', 'ce_sent'], dg_nb: ['Lobo do Vendaval', 'ce_lobo', 'ce_lobo'], dg_nc: ['Harpia da Torre', 'ce_harp', 'ce_harp'], dg_nd: ['Aprendiz do Vento', 'ce_mago', 'ce_mago'],
      dg_ne: ['Gárgula da Torre', 'ce_gar', 'ce_gar'], dg_nm1: ['Cavaleiro do Vendaval', 'ce_cav', 'ce_cav', 1.2], dg_nm2: ['Feiticeira dos Ventos', 'ce_arch', 'ce_arch', 1.3], dg_nboss: ['Senhor dos Ventos', 'ce_pal', 'ce_pal', 1.35] },
    texts: [T_('Elimine as Sentinelas da Torre'), T_('Suba a escadaria: elimine os Lobos do Vendaval'), T_('Resista ao Cerco Alado'),
      T_('Fale com a Estátua do Guardião', { name: 'Estátua do Guardião', ask: '"As harpias vigiam a subida. Derrube-as e eu abro a passagem."', wait: '"Ainda escuto as asas..."', fin: '"O caminho está livre. O Cavaleiro do Vendaval espera."' }),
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
    mob: { dg_wa: ['Harpia Pirata', 'ce_harp', 'ce_harp'], dg_wb: ['Corsário Alado', 'ce_assa', 'ce_assa'], dg_wc: ['Espírito das Nuvens', 'ce_fan', 'ce_fan'], dg_wd: ['Elemental da Névoa', 'ce_elem', 'ce_elem'],
      dg_wm1: ['Contramestre Gigante', 'ce_ogro', 'ce_ogro', 1.3], dg_wm2: ['Arlequim do Convés', 'ce_bobo', 'ce_bobo', 1.6], dg_wboss: ['Titã das Nuvens', 'ce_b2', 'ce_b2', .85] },
    objn: ['Sino de Bronze I', 'Sino de Bronze II', 'Sino de Bronze III', 'Sino de Bronze IV', 'Sino de Bronze V', 'Pedra do Norte', 'Pedra do Sul', 'Pedra do Leste', 'Pedra do Oeste', 'Pedra do Zênite'],
    texts: [T_('Elimine as Harpias Piratas'), T_('A maré de nuvens sobe! Suba nas plataformas quando ela vier'), T_('Toque os sinos de bronze até que os 5 fiquem acesos (cada sino vira ele e os vizinhos)'), T_('Derrote o Contramestre Gigante'),
      T_('Pedras que Cantam: toque as pedras na ordem em que elas cantam'), T_('Resista aos corsários do céu'), T_('Derrote o Arlequim do Convés'), T_('Elimine os Elementais da Névoa'), T_('Derrote o Titã das Nuvens')] });
  CEDG('gruta', { pre: 'c5_', dz: 800, lv: 380, col: '#ffe8a8', mn: { rain: 'Chuva de Estrelas', big: 'Lança Celeste', nova: 'Pulso do Trono', whirl: 'Vórtice Dourado' },
    d: { id: 'palaciotrono', name: 'Palácio do Trono Celeste', icon: '👑', reg: CE_REG, sellReg: CE_REG, minLevel: 380, price: 200000000, time: 3600, ilvl: [382, 400], cx: 1050, theme: 'palace', tixMob: .0002, tixBoss: .001,
      desc: 'O palácio por trás do trono: espelhos que guiam a luz do sol até o olho do dragão, a maré de nuvens, placas de pressão, sinos de cristal e a corte inteira do Dragão Celeste. 9 etapas. Itens com SLOTS caem aqui. Tempo limite: 60 min.',
      titles: { 1: 'Visitante do Palácio', 10: 'Cavaleiro do Trono', 50: 'Matador de Dragões', 100: 'Lenda do Céu' } },
    mob: { dg_ga: ['Guarda do Palácio', 'ce_pal', 'ce_pal'], dg_gb: ['Valquíria Real', 'ce_val', 'ce_val'], dg_gc: ['Oráculo do Palácio', 'ce_sac', 'ce_sac'], dg_gd: ['Bufão do Rei', 'ce_bobo', 'ce_bobo'],
      dg_gm1: ['Arquimago Real', 'ce_arch', 'ce_arch', 1.35], dg_gm2: ['Colosso do Trono', 'ce_col', 'ce_col', 1.6], dg_gboss: ['Imperador dos Céus', 'ce_pal', 'ce_pal', 1.7] },
    objn: ['Espelho Celeste I', 'Espelho Celeste II', 'Espelho Celeste III', 'Espelho Celeste IV', 'Espelho Celeste V', 'Espelho Celeste VI', 'Luz do Sol', 'Olho do Dragão', 'Placa Norte', 'Placa Leste', 'Placa Oeste', 'Placa Sul'],
    texts: [T_('Elimine os Guardas do Palácio'), T_('Gire os espelhos para levar a luz do sol até o Olho do Dragão'), T_('A maré de nuvens sobe: suba nas pedras'), T_('Derrote o Arquimago Real'),
      T_('Acenda as 4 placas ao mesmo tempo (cada uma fica acesa por 9 s depois que você sai)'), T_('Sinos de Cristal: repita o canto'), T_('Derrote o Colosso do Trono'), T_('Resista à corte do Imperador'), T_('Derrote o Imperador dos Céus')] });
  for (const k in MT) MT[k].id = k;
  NPCS.push(
    { id: 'dg_torrevento', name: '🌪️ Torre dos Ventos (Nv 300+)', icon: '🌪️', x: P.dg.i2[0], z: P.dg.i2[1], col: '#9fe7ff', tabs: [], greet: '', dungeon: 'torrevento' },
    { id: 'dg_ninhotempestade', name: '⚡ Ninho da Tempestade (Nv 320+)', icon: '⚡', x: P.dg.i4[0], z: P.dg.i4[1], col: '#c8a8ff', tabs: [], greet: '', dungeon: 'ninhotempestade' },
    { id: 'dg_fortalezaceleste', name: '🏰 Fortaleza Celeste (Nv 340+)', icon: '🏰', x: P.dg.i6[0], z: P.dg.i6[1], col: '#ffd86a', tabs: [], greet: '', dungeon: 'fortalezaceleste' },
    { id: 'dg_marnuvens', name: '☁️ Mar de Nuvens (Nv 360+)', icon: '☁️', x: P.dg.i8[0], z: P.dg.i8[1], col: '#7ad8ff', tabs: [], greet: '', dungeon: 'marnuvens' },
    { id: 'dg_palaciotrono', name: '👑 Palácio do Trono Celeste (Nv 380+)', icon: '👑', x: P.dg.i12[0], z: P.dg.i12[1], col: '#ffe8a8', tabs: [], greet: '', dungeon: 'palaciotrono' });
  QUESTS.push(
    UQ('cdg1', 'ce_cmd', 'A Torre dos Ventos', 'No Bosque Suspenso há uma torre que gira com o vento. Suba e derrote o Senhor dos Ventos.', 'c1_boss', 1, 304, { ...E('armor', 305, 3), sp: 2 }),
    UQ('cdg2', 'ce_cmd', 'O Ninho da Tempestade', 'Perto do ninho das harpias abre-se uma nuvem negra. Entre e derrote o Arauto da Tempestade.', 'c2_boss', 1, 324, { ...E('weapon', 325, 3), sp: 2 }),
    UQ('cdg3', 'ce_cmd', 'A Fortaleza Celeste', 'Nos Moinhos do Céu fica a porta da Fortaleza. Derrote o Campeão do Céu.', 'c3_boss', 1, 344, { ...E('helmet', 345, 3), sp: 3 }),
    UQ('cdg4', 'ce_cmd', 'O Mar de Nuvens', 'Um navio voador encalhou nas nuvens dos Campos da Tempestade. Derrote o Titã das Nuvens.', 'c4_boss', 1, 364, { ...E('ring', 365, 3), sp: 3 }),
    UQ('cdg5', 'ce_cmd', 'O Palácio do Trono', 'Na Ilha Esquecida fica a porta do palácio. Derrote o Imperador dos Céus.', 'c5_boss', 1, 384, { ...E('weapon', 386, 3), sp: 4 }));
  /* missões de cada NPC na ordem de nível */
  { const ix = [], L = []; QUESTS.forEach((q, i) => { if (!q.main && /^ce_/.test(q.npc)) { ix.push(i); L.push(q); } }); L.sort((a, b) => a.rec - b.rec); ix.forEach((i, k) => { QUESTS[i] = L[k]; }); }
}
/* ===== fim ARQUIPÉLAGO CELESTE ===== */
