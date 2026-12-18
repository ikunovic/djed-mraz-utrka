# -*- coding: utf-8 -*-
"""Saonice -> LFS .sre s bojama (dodatak LFS SRE Tools, Blender 4.2+).

Pokretanje:
  blender-4.2\\blender.exe -b saonice-djed-mraz.blend -P izvoz_lfs_sre.py -- <LFS_EDITOR\\data> <ime>
Npr.:  ... -- C:\\LFS_EDITOR\\data djed_boja
Rezultat: <data>\\3dob\\<ime>.sre + stranice tekstura u <data>\\png. U Editoru zatim: Modeller, LOAD <ime>,
lod2/lod3 "auto-create collision mesh", SAVE kao sleigh_body.

Kotači iz kolekcije Kotaci se ne izvoze (LFS crta svoje kotače), ni Scena.
"""
import bpy, bmesh, math, os, sys
from mathutils import Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
DATA = argv[0] if argv else r'C:\LFS_EDITOR\data'
NAME = argv[1] if len(argv) > 1 else 'djed_boja'

# 1) samo ono što ide u LFS
for cname in ('Scena (ne izvozi)', 'Kotaci'):
    c = bpy.data.collections.get(cname)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)

# 2) krivulje i tekst u mesh, modifikatori primijenjeni, čišćenje, LFS osi (Y naprijed): +90° oko Z
dg = bpy.context.evaluated_depsgraph_get()
ROT = Matrix.Rotation(math.pi / 2, 4, 'Z')
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'CURVE', 'FONT'):
        continue
    eo = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(eo)
    bm = bmesh.new(); bm.from_mesh(me)
    steer = 'steer' in o.name.lower()
    loc = (ROT @ o.matrix_world).to_translation()
    # volan zadržava svoje ishodište (LFS ga okreće oko te točke), ostalo ide u 0,0,0
    bm.transform((Matrix.Translation(-loc) @ ROT @ o.matrix_world) if steer else (ROT @ o.matrix_world))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-4)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 2e-7], context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    # samo zatvorena tijela: ravnom tekstu (pisma) recalc bi okrenuo lica od vozača
    if bm.edges and all(e.is_manifold for e in bm.edges):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    mats = [s.material for s in o.material_slots]
    cols = list(o.users_collection)
    name = o.name
    bpy.data.objects.remove(o, do_unlink=True)
    n = bpy.data.objects.new(name, me)
    if steer: n.location = loc
    me.materials.clear()
    for m in mats: me.materials.append(m)
    for c in cols: c.objects.link(n)
print('LFS PRIPREMA:', len([o for o in bpy.data.objects if o.type == 'MESH']), 'objekata')

# 3) dodatak: mapa za stranice tekstura
for name, ad in bpy.context.preferences.addons.items():
    if 'lfs_sre' in name and ad.preferences is not None and hasattr(ad.preferences, 'png_dir'):
        ad.preferences.png_dir = os.path.join(DATA, 'png')
        print('LFS png_dir =', ad.preferences.png_dir)

bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = next(o for o in bpy.data.objects if o.type == 'MESH')
r = bpy.ops.lfs.auto_setup(); print('LFS auto_setup:', r)
r = bpy.ops.lfs.bake_textures(paint_mode='PLAIN', page_prefix='djedmraz', page_size='1024')
print('LFS bake:', r)
bpy.ops.object.select_all(action='SELECT')
out = os.path.join(DATA, '3dob', NAME + '.sre')
r = bpy.ops.export_scene.lfs_sre(filepath=out); print('LFS export:', r, out)
