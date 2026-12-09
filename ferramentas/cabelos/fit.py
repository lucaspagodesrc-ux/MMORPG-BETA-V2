"""v4.6.0 — cabelos novos (teste do GM): pega cabelos de arquivos variados, tira cabeça/rosto, encaixa na cabeça do jogo
(masculina e feminina) e grava um .blend com Hair_m/Hair_f de cada um (depois exportado por export.py).
Uso: python3 -I fit.py -- itens.json saida.blend"""
import bpy, bmesh, sys, json, re, math, numpy as np, mathutils
from mathutils.bvhtree import BVHTree
cfg_path, out = sys.argv[-2], sys.argv[-1]
ITEMS = json.load(open(cfg_path))
H = np.load('/tmp/claude-0/-home-claude/bc056803-ee3c-594d-93aa-6f206466d702/scratchpad/hair/heads.npz')
UP = '/mnt/user-data/uploads/cabelos/'
def cran(V):
    """crânio: parte de cima da cabeça -> centro x/y, topo z, largura x, profundidade y"""
    z0, z1 = V[:, 2].min(), V[:, 2].max(); T = V[V[:, 2] > z0 + .5 * (z1 - z0)]
    return dict(z0=z0, cx=(T[:, 0].min() + T[:, 0].max()) / 2, cy=(T[:, 1].min() + T[:, 1].max()) / 2, top=z1, w=np.ptp(T[:, 0]), d=np.ptp(T[:, 1]), h=z1 - z0)
GM, GF = cran(H['Vm']), cran(H['Vf'])
def bvh(V, F): return BVHTree.FromPolygons([tuple(v) for v in V], [tuple(f) for f in F])
BM, BF = bvh(H['Vm'], H['Fm']), bvh(H['Vf'], H['Ff'])
def gather(objs):
    """junta as malhas (já com a transformação do mundo) em arrays"""
    Vs, Fs, n = [], [], 0; dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        e = o.evaluated_get(dg); m = e.to_mesh(); M = np.array(o.matrix_world)
        v = np.array([tuple(x.co) for x in m.vertices]).reshape(-1, 3); v = v @ M[:3, :3].T + M[:3, 3]
        f = [[i + n for i in p.vertices] for p in m.polygons]; Vs.append(v); Fs += f; n += len(v); e.to_mesh_clear()
    return (np.concatenate(Vs) if Vs else np.zeros((0, 3))), Fs
def mkobj(name, V, F):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.validate(); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def loose_parts(V, F):
    """componentes conectados (para arquivos onde cabeça e cabelo estão na mesma malha)"""
    par = np.arange(len(V))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for f in F:
        r = fd(f[0])
        for i in f[1:]:
            q = fd(i)
            if q != r: par[q] = r
    roots = np.array([fd(i) for i in range(len(V))]); return roots
def rotm(rx, ry, rz): return np.array(mathutils.Euler((math.radians(rx), math.radians(ry), math.radians(rz))).to_matrix())
FACE = dict(y=-.10, z=1.99, x=.24)   # rosto do jogo: na frente, abaixo da linha do cabelo (z 1,99)
def push_out(o, tree, margin, cutFace=True):
    """vértice do cabelo que entra na cabeça vai para fora da pele (margin); o que estiver dentro na região do rosto é apagado
    (senão vira uma 'máscara' de cabelo em cima do rosto)"""
    me = o.data; n = 0; kill = set()
    for v in me.vertices:
        loc, nor, idx, dist = tree.find_nearest(v.co)
        if loc is None: continue
        d = (v.co - loc).dot(nor)
        if d < margin:
            if cutFace and loc.y < FACE['y'] and loc.z < FACE['z'] and abs(loc.x) < FACE['x']: kill.add(v.index); continue
            v.co = loc + nor * margin; n += 1
    me.update()
    for it_ in range(4):   # v4.6.1: o centro de cada face também precisa ficar fora da cabeça
        moved = 0; best = {}
        for p in me.polygons:
            if any(i in kill for i in p.vertices): continue
            c = mathutils.Vector(p.center); loc, nor, idx, dist = tree.find_nearest(c)
            if loc is None: continue
            d = (c - loc).dot(nor)
            if d < margin * .8 and d > -.08:   # só o que está pouco para dentro (pedaço muito fundo não é puxado)
                push = nor * min(margin - d, .03)
                for i in p.vertices:
                    if i not in best or push.length > best[i].length: best[i] = push   # o maior empurrão de cada vértice, uma vez só
                moved += 1
        for i, v in best.items(): me.vertices[i].co += v
        me.update()
        if not moved: break
    if kill:
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in kill], context='VERTS'); bm.to_mesh(me); bm.free(); me.update()
    return n, len(kill)
CAPALL = False
def scalp_cap(o, V, F, off):
    """v4.6.1: copia as faces da cabeça que ficam por baixo do cabelo, afastadas 'off' da pele, e junta ao cabelo"""
    me = o.data; hv = [tuple(v.co) for v in me.vertices]; hf = [tuple(p.vertices) for p in me.polygons]
    ht = BVHTree.FromPolygons(hv, hf); Vh = np.array(V); Fh = np.array(F)
    # normal de cada vértice da cabeça (média das faces)
    N = np.zeros_like(Vh); a = Vh[Fh[:, 1]] - Vh[Fh[:, 0]]; b = Vh[Fh[:, 2]] - Vh[Fh[:, 0]]; fn = np.cross(a, b)
    for k in range(3): np.add.at(N, Fh[:, k], fn)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    keep = []
    for t in Fh:
        c = Vh[t].mean(0); n = N[t].mean(0); n /= np.linalg.norm(n) + 1e-9
        hit = ht.ray_cast(mathutils.Vector(c + n * .002), mathutils.Vector(n), .09)
        if CAPALL: ok = c[2] > 1.99 or (c[2] > 1.86 and c[1] > -.12) or (c[2] > 1.74 and c[1] > .08)   # couro cabeludo inteiro (linha do cabelo)
        else: ok = hit[0] is not None and c[2] > 1.80
        if ok: keep.append(t)
    if not keep: return 0
    keep = np.array(keep); used = np.unique(keep); mp = -np.ones(len(Vh), int); mp[used] = np.arange(len(used))
    CV = Vh[used] + N[used] * off; base = len(me.vertices)
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    nv = [bm.verts.new(tuple(v)) for v in CV]
    for t in keep:
        try: bm.faces.new([nv[mp[i]] for i in t])
        except ValueError: pass
    bm.to_mesh(me); bm.free(); me.update()
    print('   touca: vértices novos', len(CV), 'faixa', CV.min(0).round(2), CV.max(0).round(2), 'base', base, 'total', len(me.vertices))
    return len(keep)
def face_clean(V, F, nape=False):
    """v4.6.1: pedaços soltos pequenos na frente do rosto (abaixo da linha do cabelo) saem"""
    roots = loose_parts(V, F); ids, cnt = np.unique(roots, return_counts=True); bad = set()
    for r, c in zip(ids, cnt):
        P = V[roots == r]; m = P.mean(0)
        if m[1] < -.12 and m[2] < 1.99 and abs(m[0]) < .26 and P[:, 2].max() < 2.03: bad.add(r)
        if c <= 6 and m[1] < -.10 and P[:, 2].max() < 2.12: bad.add(r)   # v4.6.2: pontinhos na testa
        if c <= 6 and P[:, 2].max() < 1.80: bad.add(r)                   # v4.6.2: pontinhos soltos embaixo
        if nape and P[:, 2].min() < 1.70 and m[1] > .10 and abs(m[0]) < .2: bad.add(r)   # v4.6.2: placa na nuca
    keep = ~np.isin(roots, list(bad)); mp = -np.ones(len(V), int); mp[keep] = np.arange(keep.sum())
    return V[keep], [[mp[i] for i in f] for f in F if all(keep[i] for i in f)], len(bad)
def decimate(o, maxv):
    nv = len(o.data.vertices)
    if nv <= maxv: return
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = max(.02, maxv / nv)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
srcs = {}
res = []
for it in ITEMS:
    f = it['file']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if f.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=UP + f)
    else: bpy.ops.import_scene.gltf(filepath=UP + f)
    allm = [o for o in bpy.data.objects if o.type == 'MESH']
    rx = re.compile(it.get('hair', '.*')); ex = re.compile(it.get('skip', '^$')); hd = re.compile(it.get('head', '^$'))
    hairO = [o for o in allm if rx.search(o.name) and not ex.search(o.name) and not hd.search(o.name)]
    headO = [o for o in allm if hd.search(o.name)]
    V, F = gather(hairO); HV, _ = gather(headO) if headO else (None, None)
    if it.get('split'):   # cabeças/corpos e cabelos na mesma malha: separa por pedaços e pelo eixo x
        roots = loose_parts(V, F); ids, cnt = np.unique(roots, return_counts=True)
        big = set(ids[cnt >= it['split']['body']])   # pedaços grandes = cabeça/corpo
        xs = it['split']['x']; k = it['split']['k']; lo, hi = xs[k], xs[k + 1]
        cx = {r: V[roots == r, 0].mean() for r in ids}
        keepH = np.array([(roots[i] not in big) and lo <= cx[roots[i]] < hi for i in range(len(V))])
        keepB = np.array([(roots[i] in big) and lo <= cx[roots[i]] < hi for i in range(len(V))])
        HV = V[keepB] if keepB.any() else None
        if HV is not None and it['split'].get('headTop'):   # corpo inteiro: só a cabeça (parte de cima)
            zt = HV[:, 2].max(); HV = HV[HV[:, 2] > zt - it['split']['headTop']]
        mp = -np.ones(len(V), int); mp[keepH] = np.arange(keepH.sum()); V = V[keepH]
        F = [[mp[i] for i in f] for f in F if all(keepH[i] for i in f)]
    if it.get('grid'):   # várias cabeças com cabelo na mesma malha: cabeça = pedaço grande mais perto de 'hc'; cabelo = pedaços pequenos em volta
        g = it['grid']; roots = loose_parts(V, F); ids, cnt = np.unique(roots, return_counts=True)
        cen = {r: V[roots == r].mean(0) for r in ids}; big = [r for r, c in zip(ids, cnt) if c >= g['big']]
        hr = min(big, key=lambda r: (cen[r][0] - g['hc'][0]) ** 2 + (cen[r][1] - g['hc'][1]) ** 2); hc = cen[hr]; HV = V[roots == hr]
        cn = dict(zip(ids, cnt)); zb = HV[:, 2].min()
        ext = {r: np.ptp(V[roots == r][:, :2], axis=0).max() for r in ids}
        hy0 = HV[:, 1].min(); ok = {r for r in ids if not (cen[r][2] < zb + 2 and ext[r] > g.get('wmax', 9)) and not (cen[r][2] < zb and cen[r][1] < hy0 + 3) and r != hr and r not in big and cn[r] < g.get('maxc', 800) and (cen[r][0] - hc[0]) ** 2 + (cen[r][1] - hc[1]) ** 2 < g['R'] ** 2 and cen[r][2] > HV[:, 2].min() - g.get('below', 0)}
        keep = np.isin(roots, list(ok)); mp = -np.ones(len(V), int); mp[keep] = np.arange(keep.sum()); V = V[keep]
        F = [[mp[i] for i in f] for f in F if all(keep[i] for i in f)]
    if it.get('xr'):   # vários cabelos lado a lado no mesmo arquivo: pega um intervalo de x
        lo, hi = it['xr']; roots = loose_parts(V, F); ids = np.unique(roots); cx = {r: V[roots == r, 0].mean() for r in ids}
        keep = np.array([lo <= cx[roots[i]] < hi for i in range(len(V))]); mp = -np.ones(len(V), int); mp[keep] = np.arange(keep.sum()); V = V[keep]
        F = [[mp[i] for i in f] for f in F if all(keep[i] for i in f)]
    R = rotm(*it.get('rot', (0, 0, 0)));
    V = V @ R.T
    if HV is not None: HV = HV @ R.T
    if it.get('off'): V = V - np.array(it['off'])   # .blend já encaixado: só tira o deslocamento
    else:
        if HV is not None:
            if it.get('hcut'): HV = HV[HV[:, 2] > HV[:, 2].max() - it['hcut'] * np.ptp(HV[:, 2])]   # só o alto da malha (cabeça + corpo juntos)
            C = cran(HV)
            if it.get('front'):   # malha só do rosto: alinha pela frente do rosto e usa só a largura
                C['d'] = C['w'] * GM['d'] / GM['w']; fy = HV[HV[:, 2] > HV[:, 2].min() + .5 * np.ptp(HV[:, 2])][:, 1].min()
                gfy = H['Vm'][H['Vm'][:, 2] > GM['z0'] + .5 * GM['h']][:, 1].min(); C['cy'] = fy + (GM['cy'] - gfy) * C['w'] / GM['w']
        else:   # só cabelo: estima o crânio por dentro do cabelo (procura o maior crânio que quase não atravessa o cabelo)
            zt = V[:, 2].max(); zr = np.ptp(V[:, 2]); T0 = V[V[:, 2] > zt - .25 * zr]; w0 = np.ptp(T0[:, 0])
            CAP = V[V[:, 2] > zt - it['cap'] * w0] if it.get('cap') else V   # só a 'touca' de cima (rabos e mechas longas não contam)
            C0 = cran(CAP); best = None; smp = V[np.random.default_rng(1).choice(len(V), min(3000, len(V)), replace=False)]
            for k in ([it.get('k', .82)] if not it.get('auto') else np.arange(.92, .5, -.02)):
                C = dict(C0); C['w'] *= k; C['d'] *= k; C['top'] -= it.get('topk', .1) * C['w']
                s_ = (GM['w'] / C['w'] + GM['d'] / C['d']) / 2
                P = (smp - np.array([C['cx'], C['cy'], C['top']])) * s_ + np.array([GM['cx'], GM['cy'], GM['top']])
                ins = 0
                for q in P:
                    loc, nor, i_, d_ = BM.find_nearest(mathutils.Vector(q))
                    if loc is not None and (mathutils.Vector(q) - loc).dot(nor) < 0: ins += 1
                best = C
                if ins / len(P) <= it.get('pen', .04): break
            C = best; print('  k', round(float(k), 2), 'dentro', ins, '/', len(P))
        s = (GM['w'] / C['w'] + GM['d'] / C['d']) / 2 * it.get('s', 1)
        V = (V - np.array([C['cx'], C['cy'], C['top']])) * s + np.array([GM['cx'], GM['cy'] + it.get('dy', 0), GM['top'] + it.get('dz', 0)])
    if it.get('grid'):   # sobras soltas abaixo do queixo, na frente do peito (pedaços de roupa) saem
        roots = loose_parts(V, F); ids = np.unique(roots); bad = set()
        for r in ids:
            P = V[roots == r]
            if P[:, 2].max() < 1.62 and P[:, 1].mean() < .08: bad.add(r)
        keep = ~np.isin(roots, list(bad)); mp = -np.ones(len(V), int); mp[keep] = np.arange(keep.sum()); V = V[keep]
        F = [[mp[i] for i in f] for f in F if all(keep[i] for i in f)]
    o = mkobj('src', V, F); decimate(o, it.get('maxv', 12000))
    if it.get('maxarea'):   # v4.6.1: placas enormes (tampas lisas do modelo) saem
        bm = bmesh.new(); bm.from_mesh(o.data); big = [f for f in bm.faces if f.calc_area() > it['maxarea']]
        print('  placas grandes tiradas', len(big)); bmesh.ops.delete(bm, geom=big, context='FACES_ONLY'); bm.to_mesh(o.data); bm.free(); o.data.update()
    Vm = np.array([tuple(v.co) for v in o.data.vertices]); Fm = [list(p.vertices) for p in o.data.polygons]
    if it.get('fclean'): Vm, Fm, nb = face_clean(Vm, Fm, it.get('nape')); print('  pedaços no rosto tirados', nb)
    om = mkobj('m', Vm, Fm); pm = push_out(om, BM, it.get('margin', .012))
    CAPALL = bool(it.get('capall'))
    if it.get('scalp'): print('  touca m', scalp_cap(om, H['Vm'], H['Fm'], it['scalp']))
    # feminino: leva do crânio masculino para o feminino e encosta na cabeça feminina
    sf = (GF['w'] / GM['w'] + GF['d'] / GM['d']) / 2
    Vf = (Vm - np.array([GM['cx'], GM['cy'], GM['top']])) * sf + np.array([GF['cx'], GF['cy'], GF['top']])
    of = mkobj('f', Vf, Fm); pf = push_out(of, BF, it.get('margin', .012))
    if it.get('scalp'): print('  touca f', scalp_cap(of, H['Vf'], H['Ff'], it['scalp']))
    if it.get('maxarea'):
        for x in (om, of):
            bm = bmesh.new(); bm.from_mesh(x.data); big = [f for f in bm.faces if f.calc_area() > it['maxarea']]
            print('  placas grandes tiradas (depois)', len(big)); bmesh.ops.delete(bm, geom=big, context='FACES_ONLY'); bm.to_mesh(x.data); bm.free(); x.data.update()
    for x in (om, of): smooth(x)
    gv = lambda o: np.array([tuple(v.co) for v in o.data.vertices]); gf = lambda o: [list(p.vertices) for p in o.data.polygons]
    res.append(dict(id=it['id'], name=it['name'], Vm=gv(om), Fm=gf(om), Vf=gv(of), Ff=gf(of)))
    print('ITEM', it['id'], it['name'], 'vért', len(Vm), 'empurrados', pm, pf, flush=True)
# grava tudo num .blend limpo
bpy.ops.wm.read_factory_settings(use_empty=True)
for r in res:
    for g in ('m', 'f'):
        o = mkobj('Hair%d_%s' % (r['id'], g), r['V' + g], r['F' + g]); smooth(o); o['hname'] = r['name']
bpy.ops.wm.save_as_mainfile(filepath=out)
print('SALVO', out, len(res))
