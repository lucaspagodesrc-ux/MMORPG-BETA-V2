# v4.8.3: marca 128 na grade do servidor = "estrutura alta" (casa, muralha, torre, mausoléu, morro): quem voa NÃO passa por cima.
# O resto do que não é andável (rio, lago, mar, lava, cerca, vazio do Arquipélago) dá para sobrevoar.
# uso: python3 tall.py <repo> [grid_ce.npy com a marca 'alto' já posta pelo gen_ce]
import sys, re, json, base64, numpy as np
from PIL import Image
R = sys.argv[1].rstrip('/')
s = open(R + '/rules.js', encoding='utf-8').read()
m = re.search(r"const B64 = '([^']+)'", s); raw = base64.b64decode(m.group(1))
G = []
for i in range(0, len(raw), 2): G += [raw[i]] * raw[i + 1]
NX = 470; G = np.array(G, np.uint8).reshape(-1, NX); NZ = G.shape[0]
G &= 127                                            # tira marcas antigas
X0, Z1 = -500, 350
xc = X0 + 2 * np.arange(NX) + 1; zc = Z1 - 2 * np.arange(NZ) - 1
XX, ZZ = np.meshgrid(xc, zc)
tall = np.zeros_like(G, bool)
def heights(png, x0, z1):
    im = np.array(Image.open(png).convert('RGB')).astype(np.float32); H = (im[..., 0] - 80) / 4; ih, iw = H.shape
    j = np.floor((XX - x0) / 2).astype(int); i = np.floor((z1 - ZZ) / 2).astype(int); ok = (j >= 0) & (i >= 0) & (j < iw) & (i < ih)
    out = np.full(G.shape, -99.0); out[ok] = H[i[ok], j[ok]]; return out
# morros/montanhas (mundo e Terras Mortas)
H1 = heights(R + '/world_1.png', -620, 470); H2 = heights(R + '/world_2.png', -380, -540)
up = np.where(ZZ > -480, H1, np.where(ZZ > -1095, H2, -99))
tall |= up > 1.6
# casas e prédios grandes (objetos em imagem)
html = open(R + '/index.html', encoding='utf-8').read()
def atlas(name):
    i = html.index('const ' + name + '='); j = html.index('}}', i) + 2; return json.loads(html[i + len('const ' + name + '='):j])['n']
A1, A2 = atlas('PROPIMG'), atlas('PROPIMG2')
BIG = {'house1', 'house2', 'house3', 'house4', 'inn', 'stable', 'sawmill', 'blacksmith', 'bell_tower', 'mill', 'gazebo', 'mausoleum', 'crypt', 'crypt2', 'rhouse1', 'rhouse2', 'rhouse3', 'well', 'wellruin'}
def stamp(x, z, r):
    tall[(np.abs(XX - x) < r + 1) & (np.abs(ZZ - z) < r + 1) & (np.hypot(XX - x, ZZ - z) < r)] = True
for f, A in (('/world_1.json', A1), ('/world_2.json', A2)):
    D = json.load(open(R + f))
    for p in D['props']:
        n = D['types'][p[0]]
        if n in BIG:
            I = A.get(n) or A1.get(n) or A2.get(n); w = I[4] * p[4] if I else 6
            stamp(p[1], p[2], max(1.5, w * .42))
    for w in D.get('mwalls', []) + []:
        for t in np.linspace(0, 1, 40): stamp(w[0] + (w[2] - w[0]) * t, w[1] + (w[3] - w[1]) * t, 1.6)
    for t in D.get('towers', []): stamp(t[0], t[1], 2.6)
# muralhas e torres das cidades (WLDD no cliente)
i = html.index('const WLDD='); WD = json.loads(html[i + 11:html.index('};', i) + 1])
for w in WD['walls']:
    L = max(1, int(np.hypot(w[2] - w[0], w[3] - w[1]) / 1.0))
    for t in np.linspace(0, 1, L + 1): stamp(w[0] + (w[2] - w[0]) * t, w[1] + (w[3] - w[1]) * t, 1.4)
for t in WD['towers']: stamp(t[0], t[1], 2.4)
# Arquipélago: casas e moinhos (vem do gerador: grid_ce.npy com bit 128)
if len(sys.argv) > 2:
    ce = np.load(sys.argv[2]); r0 = 720; tall[r0:r0 + ce.shape[0]] |= (ce & 128) > 0
tall &= (G & 8) == 0                               # só marca o que já não é andável
# portões das cidades continuam abertos
G[tall] |= 128
flat = G.reshape(-1); out = bytearray(); i = 0
while i < len(flat):
    v = flat[i]; n = 1
    while i + n < len(flat) and flat[i + n] == v and n < 255: n += 1
    out += bytes([v, n]); i += n
s = s[:m.start(1)] + base64.b64encode(bytes(out)).decode() + s[m.end(1):]
open(R + '/rules.js', 'w', encoding='utf-8').write(s)
print('altas', int(tall.sum()), 'não andáveis', int(((G & 8) == 0).sum()), 'bytes', len(out))
