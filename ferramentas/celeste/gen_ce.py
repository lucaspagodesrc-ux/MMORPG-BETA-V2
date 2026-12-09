# Arquipélago Celeste — gera terreno (world_3.png), objetos (world_3.json), mapa pintado (mapa_3.webp),
# a parte nova da grade do servidor (grid_ce.npy) e os pontos de NPC/zonas/portais (place_ce.json).
# uso: python3 gen_ce.py <pasta_saida>
import sys, json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from layout import ISL, BRIDGES

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(3031)
X0, Z1, IW, IH = -380, -1100, 380, 300          # terreno: x -380..380, z -1100..-1700, células de 2 m
VOID_H = -30.0
cx_ = X0 + 2 * np.arange(IW) + 1
cz_ = Z1 - 2 * np.arange(IH) - 1
XX, ZZ = np.meshgrid(cx_, cz_)
I = {i[0]: i for i in ISL}

# ---------- ilhas (borda irregular) ----------
own = np.full((IH, IW), -1, int)
walk = np.zeros((IH, IW), bool)
edge_d = np.full((IH, IW), 1e9)       # distância (normalizada) até a borda da ilha
for k, (iid, x, z, R, nm, band) in enumerate(ISL):
    ph = rng.uniform(0, 6.283, 4)
    dx, dz = XX - x, ZZ - z
    d = np.hypot(dx, dz); th = np.arctan2(dz, dx)
    r = R * (1 + .10 * np.sin(3 * th + ph[0]) + .07 * np.sin(5 * th + ph[1]) + .04 * np.sin(9 * th + ph[2]) + .03 * np.sin(13 * th + ph[3]))
    m = d < r
    walk |= m; own[m] = k
    edge_d = np.minimum(edge_d, np.where(m, r - d, 1e9))

# ---------- pontes ----------
def seg_dist(px, pz, ax, az, bx, bz):
    vx, vz = bx - ax, bz - az; L2 = vx * vx + vz * vz
    t = np.clip(((px - ax) * vx + (pz - az) * vz) / L2, 0, 1)
    return np.hypot(px - (ax + t * vx), pz - (az + t * vz)), t
bridge = np.zeros((IH, IW), bool)
bridges = []
def isl_at(x, z):
    j = int((x - X0) // 2); i = int((Z1 - z) // 2)
    if 0 <= i < IH and 0 <= j < IW: return own[i, j]
    return -1
for a, b in BRIDGES:
    A, B = I[a], I[b]
    d, t = seg_dist(XX, ZZ, A[1], A[2], B[1], B[2])
    m = (d < 2.0) & ~walk
    bridge |= m
    # pontos de saída/entrada (onde a reta sai da ilha A e entra na B)
    L = math.hypot(B[1] - A[1], B[2] - A[2]); ux, uz = (B[1] - A[1]) / L, (B[2] - A[2]) / L
    s0 = 0
    while isl_at(A[1] + ux * s0, A[2] + uz * s0) == ISL.index(A) and s0 < L: s0 += .5
    s1 = L
    while isl_at(A[1] + ux * s1, A[2] + uz * s1) == ISL.index(B) and s1 > 0: s1 -= .5
    bridges.append([round(A[1] + ux * (s0 - 1.5), 2), round(A[2] + uz * (s0 - 1.5), 2), round(A[1] + ux * (s1 + 1.5), 2), round(A[2] + uz * (s1 + 1.5), 2)])
walkable = walk | bridge

# ---------- chão: altura, textura (canal) e marcas ----------
H = np.full((IH, IW), VOID_H, np.float32)
# borda: anel de células não andáveis em volta da ilha (fora das pontes) fica em 0 (o boneco nunca fica "no ar")
from scipy.ndimage import binary_dilation, distance_transform_edt
rim = binary_dilation(walk, iterations=1) & ~walk
H[walk | rim] = 0.0
# lábio de pedra: a borda desce um pouco antes do penhasco
rim2 = binary_dilation(walk, iterations=2) & ~walk & ~rim & ~bridge
H[rim2] = -2.5
ch = np.zeros((IH, IW), np.uint8)
flag = np.zeros((IH, IW), np.uint8)
noise = rng.random((IH // 4 + 2, IW // 4 + 2))
nz = np.array(Image.fromarray((noise * 255).astype(np.uint8)).resize((IW, IH), Image.BICUBIC)) / 255.0
TEX = {'i3': 1, 'i11': 1, 'i7': 2, 'i8': 2}   # 1 = mármore (ruínas/trono) • 2 = neve de nuvem (picos/tempestade)
for k, (iid, x, z, R, nm, band) in enumerate(ISL):
    m = own == k
    if iid == 'town':
        ch[m & (np.hypot(XX - x, ZZ - z) < 25)] = 1
    elif iid in TEX:
        ch[m & (nz > .45)] = TEX[iid]
    else:
        ch[m & (nz > .72)] = 4      # terra
# caminhos de pedra (centro da ilha → saída de cada ponte)
for b in bridges:
    for (px, pz) in ((b[0], b[1]), (b[2], b[3])):
        k = isl_at(px, pz)
        if k < 0:
            # um pouco para dentro
            continue
        cxk, czk = ISL[k][1], ISL[k][2]
        d, t = seg_dist(XX, ZZ, cxk, czk, px, pz)
        m_ = (d < 1.6) & (own == k)
        if ISL[k][0] == 'town': m_ &= np.hypot(XX - cxk, ZZ - czk) > 25   # a praça da cidade já é de pedra
        flag[m_] |= 1
ch[bridge] = 6
flag[bridge] |= 2

# objetos grandes bloqueiam (casas, moinhos, torre)
props = []; types = []
def T(n):
    if n not in types: types.append(n)
    return types.index(n)
blocked = np.zeros((IH, IW), bool)
def free_spot(k, rmin, rmax, avoid, tries=60, mind=3.0):
    x, z, R = ISL[k][1], ISL[k][2], ISL[k][3]
    for _ in range(tries):
        a = rng.uniform(0, 6.283); r = R * np.sqrt(rng.uniform(rmin ** 2, rmax ** 2))
        px, pz = x + math.cos(a) * r, z + math.sin(a) * r
        j = int((px - X0) // 2); i = int((Z1 - pz) // 2)
        if not (0 <= i < IH and 0 <= j < IW) or own[i, j] != k or flag[i, j] & 1 or blocked[i, j]: continue
        if edge_d[i, j] < 2.5: continue
        if any(math.hypot(px - q[0], pz - q[1]) < q[2] for q in avoid): continue
        return px, pz
    return None
def block(px, pz, r):
    m = np.hypot(XX - px, ZZ - pz) < r
    blocked[m] = True; walkable[m & walk] = False

# ---------- pontos (NPC, zonas, calabouços, portal) ----------
place = {'npc': {}, 'zones': {}, 'dg': {}, 'portal': None, 'town': None, 'isl': {}}
avoid = []
T_ = I['town']
place['town'] = [T_[1], T_[2]]
place['portal'] = [T_[1] - 6, T_[2] + 10]
avoid.append((T_[1], T_[2], 26))
for k, (iid, x, z, R, nm, band) in enumerate(ISL):
    place['isl'][iid] = {'x': x, 'z': z, 'R': R, 'name': nm, 'band': band}
    if iid == 'town': continue
    # NPC da ilha: perto do centro (no caminho)
    npc = (x + R * .12, z + R * .1)
    place['npc'][iid] = [round(npc[0], 1), round(npc[1], 1)]
    av = [(npc[0], npc[1], 9)]
    zs = []
    for q in range(6):
        p = free_spot(k, .38, .78, av + [(a, b, 15) for a, b in zs], tries=200)
        if p: zs.append(p)
    place['zones'][iid] = [[round(a, 1), round(b, 1)] for a, b in zs]
    avoid.append((x, z, R))
# chefes: um ponto livre longe das zonas e do NPC
place['boss'] = {}
for iid in ('i4', 'i8', 'i11'):
    k = [q[0] for q in ISL].index(iid)
    av = [(place['npc'][iid][0], place['npc'][iid][1], 14)] + [(a, b, 13) for a, b in place['zones'][iid]]
    p = free_spot(k, .2, .7, av, tries=400) or free_spot(k, .1, .8, av[:1], tries=400)
    place['boss'][iid] = [round(p[0], 1), round(p[1], 1)]
# entradas de calabouço: numa borda de 5 ilhas
for iid, ang in (('i2', 2.4), ('i4', 3.6), ('i6', -1.2), ('i8', .2), ('i12', 3.9)):
    x, z, R = I[iid][1], I[iid][2], I[iid][3]
    place['dg'][iid] = [round(x + math.cos(ang) * R * .62, 1), round(z + math.sin(ang) * R * .62, 1)]

# ---------- objetos ----------
spots_taken = [(place['npc'][k][0], place['npc'][k][1], 6) for k in place['npc']] + [(p[0], p[1], 6) for p in place['dg'].values()]
for zl in place['zones'].values(): spots_taken += [(a, b, 5) for a, b in zl]
spots_taken.append((place['portal'][0], place['portal'][1], 6))
spots_taken += [(p[0], p[1], 8) for p in place['boss'].values()]
TREES = ['ctree1', 'ctree2', 'ctree3', 'ctree4', 'ctree5', 'stree1', 'stree2', 'birch1', 'birch2', 'birch3', 'willow1']
BUSH = ['bush1', 'bush2', 'sbush', 'berry1']
ROCK = ['mrock1', 'mrock2', 'mrock3', 'mrock4', 'srock1', 'srock2', 'srock3', 'srock4']
RUIN = ['mcol', 'mwall', 'mstag', 'rcol2', 'brokencol', 'mcol', 'mwall', 'grock3']   # ruínas claras (as do atlas 2 são pretas, das Terras Mortas)
SNOWR = ['snrock1', 'snrock2', 'snrock3', 'snrock4']
def put(n, x, z, s=1.0, y=0.0):
    props.append([T(n), round(float(x), 2), round(float(z), 2), round(float(y), 2), round(float(s), 2)])
mix = {'i1': (TREES, 18, BUSH, 26, ROCK, 8), 'i2': (TREES, 46, BUSH, 20, ROCK, 6), 'i3': (RUIN, 26, ROCK, 10, BUSH, 8),
       'i4': (ROCK, 20, TREES, 10, RUIN, 8), 'i5': (TREES, 14, BUSH, 14, RUIN, 8), 'i6': (TREES, 12, BUSH, 20, ROCK, 8),
       'i7': (SNOWR, 26, ROCK, 10, TREES, 4), 'i8': (SNOWR, 16, RUIN, 10, ROCK, 10), 'i9': (RUIN, 20, TREES, 12, BUSH, 10),
       'i10': (TREES, 20, BUSH, 30, RUIN, 6), 'i11': (RUIN, 30, ROCK, 6, BUSH, 6), 'i12': (RUIN, 14, ROCK, 14, TREES, 10)}
for k, (iid, x, z, R, nm, band) in enumerate(ISL):
    if iid == 'town':
        # casas em volta da praça, moinho, torre do sino, poço, barracas
        B_ = [('house4', 0, 30, 1.0), ('inn', 2.1, 30, .95), ('house2', 2.9, 29, 1.0), ('blacksmith', 3.6, 29, 1.0), ('house3', 4.4, 30, 1.0),
              ('mill', 5.1, 29, 1.0), ('house1', 5.8, 29, 1.0), ('bell_tower', .9, 29, 1.0)]
        for n, a, r, s in B_:
            px, pz = x + math.cos(a) * r, z + math.sin(a) * r
            if math.hypot(px - place['portal'][0], pz - place['portal'][1]) < 8: continue
            put(n, px, pz, s); block(px, pz, 4.2)
        put('well', x + 9, z - 7); block(x + 9, z - 7, 1.2)
        for q, (dx, dz) in enumerate([(-14, -12), (14, 12), (-15, 13), (15, -13)]): put('lamppost', x + dx, z + dz)
        put('marketstand_1', x - 12, z - 18); put('marketstand_2', x + 4, z - 20); put('gazebo', x + 17, z + 2); block(x + 17, z + 2, 2.2)
        continue
    A, na, B2, nb, C, nc = mix[iid]
    for L_, n_, sc in ((A, na, (1.0, 1.45)), (B2, nb, (.8, 1.2)), (C, nc, (.9, 1.3))):
        for _ in range(n_):
            p = free_spot(k, 0.0, .95, spots_taken, tries=40, mind=2)
            if not p: continue
            n = L_[rng.integers(len(L_))]; put(n, p[0], p[1], rng.uniform(*sc))
    if iid in ('i6', 'i5'):   # moinhos
        for q in range(4 if iid == 'i6' else 1):
            p = free_spot(k, .45, .85, spots_taken, tries=80)
            if p: put('mill', p[0], p[1], 1.0); block(p[0], p[1], 3.6)
    if iid == 'i5':
        put('bell_tower', x - 8, z - 6, 1.1); block(x - 8, z - 6, 3)
        put('gazebo', x + 10, z - 8, 1.1); block(x + 10, z - 8, 2.2)
# pedras flutuando no vazio (enfeite, em alturas diferentes)
FL = ['mrock3', 'mrock4', 'srock3', 'srock4', 'snrock3', 'snrock4', 'mrockg3', 'grock3']
n_fl = 0
while n_fl < 260:
    px, pz = rng.uniform(-370, 370), rng.uniform(-1690, -1105)
    j = int((px - X0) // 2); i = int((Z1 - pz) // 2)
    if walkable[i, j] or bridge[i, j] or H[i, j] > -5: continue
    if edge_d[max(0, i - 3):i + 4, max(0, j - 3):j + 4].min() < 1e8: continue
    put(FL[rng.integers(len(FL))], px, pz, rng.uniform(1.4, 4.2), rng.uniform(-7, 7)); n_fl += 1

# ---------- v4.9: ilhotas sem ponte (só se chega voando), cada uma com um baú no meio ----------
rng2 = np.random.default_rng(4242)
landish = binary_dilation(walk | bridge, iterations=7)          # longe de ilha e de ponte
place['islets'] = []
tries = 0
while len(place['islets']) < 10 and tries < 6000:
    tries += 1
    px, pz = rng2.uniform(-300, 300), rng2.uniform(-1635, -1125)
    j = int((px - X0) // 2); i = int((Z1 - pz) // 2)
    if landish[max(0, i - 5):i + 6, max(0, j - 5):j + 6].any(): continue
    if any(math.hypot(px - a, pz - b) < 42 for a, b in place['islets']): continue
    if math.hypot(px - place['portal'][0], pz - place['portal'][1]) < 60: continue
    R0 = rng2.uniform(6.5, 8.5); ph = rng2.uniform(0, 6.283, 2)
    d = np.hypot(XX - px, ZZ - pz); th = np.arctan2(ZZ - pz, XX - px)
    m = d < R0 * (1 + .12 * np.sin(3 * th + ph[0]) + .07 * np.sin(5 * th + ph[1]))
    walk |= m; walkable |= m; own[m] = -2
    place['islets'].append([round(px, 1), round(pz, 1)])
isl_m = own == -2
rimI = binary_dilation(isl_m, iterations=1) & ~isl_m
H[isl_m | rimI] = 0.0
H[binary_dilation(isl_m, iterations=2) & ~isl_m & ~rimI] = -2.5
ch[isl_m] = 0
props[:] = [p for p in props if not (abs(p[3]) > .5 and any(math.hypot(p[1] - a, p[2] - b) < 16 for a, b in place['islets']))]   # tira pedras voando em cima das ilhotas
for (a, b) in place['islets']:
    for q in range(4):
        ang = rng2.uniform(0, 6.283); r = rng2.uniform(3.2, 5.2)
        n = [*BUSH, 'mrock1', 'srock2', 'mcol'][rng2.integers(len(BUSH) + 3)]
        put(n, a + math.cos(ang) * r, b + math.sin(ang) * r, rng2.uniform(.7, 1.0))

# ---------- arquivos ----------
os.makedirs(OUT, exist_ok=True)
Hc = np.clip(np.round(H * 4 + 80), 0, 255).astype(np.uint8)
img = np.zeros((IH, IW, 3), np.uint8); img[..., 0] = Hc; img[..., 1] = (ch << 4); img[..., 2] = flag
Image.fromarray(img, 'RGB').save(os.path.join(OUT, 'world_3.png'), optimize=True)
json.dump({'types': types, 'props': props, 'bridges': bridges}, open(os.path.join(OUT, 'world_3.json'), 'w'), separators=(',', ':'))
# grade do servidor: linhas novas z -1090..-1700 (2 m), x -500..440 → 64 = região Celeste, +8 = andável
GNX = 470; rows = []
for r in range(720, 1025):
    zc = 350 - 2 * r - 1; row = np.full(GNX, 64, np.uint8)
    i = (-1100 - zc - 1) // 2
    if 0 <= i < IH:
        for c in range(GNX):
            j = c - 60
            if 0 <= j < IW and walkable[i, j]: row[c] = 72
            elif 0 <= j < IW and blocked[i, j] and walk[i, j]: row[c] = 64 | 128   # casa/moinho: quem voa também não passa
    rows.append(row)
np.save(os.path.join(OUT, 'grid_ce.npy'), np.array(rows))
json.dump(place, open(os.path.join(OUT, 'place_ce.json'), 'w'), ensure_ascii=False, indent=1)
# mapa pintado (1,5 px/m; x -320..320, z -1110..-1650)
K = 1.5; MW, MH = int(640 * K), int(540 * K)
mx = -320 + (np.arange(MW) + .5) / K; mz = -1110 - (np.arange(MH) + .5) / K
MX, MZ = np.meshgrid(mx, mz)
jj = np.clip(((MX - X0) // 2).astype(int), 0, IW - 1); ii = np.clip(((Z1 - MZ) // 2).astype(int), 0, IH - 1)
W_ = walk[ii, jj]; B_ = bridge[ii, jj]; C_ = ch[ii, jj]; F_ = flag[ii, jj]
cn = rng.random((MH // 40 + 2, MW // 40 + 2)); cn = np.array(Image.fromarray((cn * 255).astype(np.uint8)).resize((MW, MH), Image.BICUBIC).filter(ImageFilter.GaussianBlur(14))) / 255.0; cn = (cn - cn.min()) / (np.ptp(cn) + 1e-6)
sky = np.stack([120 + 70 * cn, 170 + 55 * cn, 220 + 30 * cn], -1)
grass = np.stack([np.full_like(MX, 118), np.full_like(MX, 168), np.full_like(MX, 92)], -1) * (0.9 + .2 * cn[..., None])
col = np.where(W_[..., None], grass, sky)
col[W_ & (C_ == 1)] = [214, 222, 232]
col[W_ & (C_ == 2)] = [226, 236, 246]
col[W_ & (C_ == 4)] = [150, 128, 92]
col[W_ & ((F_ & 1) > 0)] = [196, 204, 214]
col[B_] = [150, 110, 70]
im = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
# sombra da borda das ilhas
edge = Image.fromarray((W_ * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(3))
im.paste((70, 92, 110), mask=edge)
im.save(os.path.join(OUT, 'mapa_3.webp'), quality=82)
print('ilhas', len(ISL), 'pontes', len(bridges), 'objetos', len(props), 'tipos', len(types), 'andáveis', int(walkable.sum()))
