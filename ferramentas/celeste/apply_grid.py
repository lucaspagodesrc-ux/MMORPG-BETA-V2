# junta as linhas novas (grid_ce.npy) na grade do rules.js (RLE em base64) e põe a região 64 = Arquipélago Celeste
import sys, re, base64, numpy as np
rules, npy = sys.argv[1], sys.argv[2]
s = open(rules, encoding='utf-8').read()
m = re.search(r"const B64 = '([^']+)'", s); raw = base64.b64decode(m.group(1))
G = []
for i in range(0, len(raw), 2): G += [raw[i]] * raw[i + 1]
G = np.array(G, np.uint8); NX = 470; NZ0 = 720
G = G[:NX * NZ0] & 127                                  # sempre parte da grade antiga (pode rodar de novo)
new = np.load(npy); G2 = np.concatenate([G, new.reshape(-1)])
out = bytearray(); i = 0
while i < len(G2):
    v = G2[i]; n = 1
    while i + n < len(G2) and G2[i + n] == v and n < 255: n += 1
    out += bytes([v, n]); i += n
s = s[:m.start(1)] + base64.b64encode(bytes(out)).decode() + s[m.end(1):]
NZ = NZ0 + new.shape[0]; Z0 = 350 - 2 * NZ
s = re.sub(r"const X0 = -500, X1 = 440, Z0 = -?\d+, Z1 = 350, CS = 2, NX = 470, NZ = \d+;", f"const X0 = -500, X1 = 440, Z0 = {Z0}, Z1 = 350, CS = 2, NX = 470, NZ = {NZ};", s)
open(rules, 'w', encoding='utf-8').write(s)
print('NZ', NZ, 'Z0', Z0, 'bytes', len(out))
