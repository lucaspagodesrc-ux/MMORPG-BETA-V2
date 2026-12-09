# extrai a cabeça do jogo (masculina e feminina) para npz, e confere o deslocamento da Head0 dos .blend
import bpy, sys, numpy as np
def headOf(path, blend=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if blend: bpy.ops.wm.open_mainfile(filepath=path)
    else: bpy.ops.import_scene.gltf(filepath=path)
    o=bpy.data.objects['Head0'];dg=bpy.context.evaluated_depsgraph_get()
    m=o.data; V=np.array([o.matrix_world@v.co for v in m.vertices]); F=[list(p.vertices) for p in m.polygons]
    return V,F
G='/home/claude/mmorpg-beta-v2/'
Vm,Fm=headOf(G+'guerreiro.glb'); Vf,Ff=headOf(G+'guerreiro_f.glb')
Vb,Fb=headOf('/mnt/user-data/uploads/cabelos/cabelos_encaixados.blend',True)
print('m',Vm.min(0),Vm.max(0),len(Vm));print('f',Vf.min(0),Vf.max(0),len(Vf));print('b',Vb.min(0),Vb.max(0),len(Vb))
d=Vb-Vm;print('offset médio',d.mean(0),'desvio',d.std(0))
tri=lambda F:np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)])
np.savez('heads.npz',Vm=Vm,Fm=tri(Fm),Vf=Vf,Ff=tri(Ff),off=d.mean(0))
