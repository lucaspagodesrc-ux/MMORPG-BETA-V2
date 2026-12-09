import bpy, sys, os
src, outdir = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
mat = bpy.data.materials.new('HairTint'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.35, .2, .1, 1)
objs = [o for o in bpy.data.objects if o.name.startswith('Hair')]
names = {}
for o in objs: o.data.materials.clear(); o.data.materials.append(mat)
for o in objs:
    i, g = o.name[4:].split('_'); names[int(i)] = o.get('hname', '')
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; old = o.name; o.name = 'Hair' + i; o.data.name = 'Hair' + i
    bpy.ops.export_scene.gltf(filepath=os.path.join(outdir, 'cab3_%s_%s.glb' % (g, i)), export_format='GLB', use_selection=True, export_yup=True,
        export_materials='EXPORT', export_texcoords=False, export_normals=True, export_animations=False, export_skins=False)
    o.name = old
print('NOMES', sorted(names.items()))
