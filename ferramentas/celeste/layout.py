# Arquipélago Celeste (Nv 300-400) — planta do mapa (usada pelo gen_ce.py e pelo rules_ce.py)
# x -320..320, z -1110..-1650. Ilhas = blobs com borda irregular; pontes ligam as ilhas.
ISL = [  # id, cx, cz, R, nome, faixa
 ('town', 0, -1150, 36, 'Porto dos Ventos', None),
 ('i1', -118, -1168, 40, 'Prados Flutuantes', (300, 306)),
 ('i2', -238, -1190, 44, 'Bosque Suspenso', (306, 314)),
 ('i3', -262, -1310, 42, 'Ruínas do Vento', (314, 322)),
 ('i4', -160, -1400, 46, 'Ninho das Harpias', (322, 332)),
 ('i5', -30, -1290, 48, 'Mosteiro das Nuvens', (330, 338)),
 ('i6', 115, -1232, 44, 'Moinhos do Céu', (338, 346)),
 ('i7', 252, -1196, 42, 'Picos de Cristal', (346, 354)),
 ('i8', 258, -1330, 46, 'Campos da Tempestade', (354, 366)),
 ('i9', 150, -1442, 46, 'Santuário Alado', (362, 372)),
 ('i10', -12, -1478, 44, 'Jardins do Oráculo', (372, 384)),
 ('i11', 104, -1582, 46, 'Trono Celeste', (384, 398)),
 ('i12', -186, -1548, 36, 'Ilha Esquecida', (380, 398)),
]
BRIDGES = [('town','i1'),('i1','i2'),('i2','i3'),('i3','i4'),('i4','i5'),('town','i5'),('town','i6'),('i5','i6'),('i6','i7'),('i7','i8'),
 ('i8','i9'),('i9','i10'),('i5','i10'),('i10','i11'),('i9','i11'),('i10','i12'),('i4','i12')]
