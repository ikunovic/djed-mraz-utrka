# -*- coding: utf-8 -*-
"""Saonice Djeda Mraza - gradi cijelu scenu u Blenderu (4.1+), od nule.

Pokretanje (bez otvaranja Blendera):
  "C:\\Program Files\\Blender Foundation\\Blender 4.1\\blender.exe" -b -P izgradi_saonice.py -- <izlazna_mapa> [--bez-rendera]

Rezultat u izlaznoj mapi:
  saonice-djed-mraz.blend     scena za daljnje uređivanje (kolekcije: Tijelo, Kotaci, Vreca i pokloni, Ukrasi, Scena)
  saonice-djed-mraz.obj/.mtl  model za LFS Editor (LFS osi: X desno, Y naprijed, Z gore; metri)
  saonice-tijelo.obj          sve osim kotača
  saonice-kotaci.obj          samo kotači (na pravim mjestima)
  paleta.png                  "skin": boje po materijalima, UV svakog lica pokazuje na svoju boju
  render-*.png                pregled

Osi u Blenderu: X naprijed, Y lijevo, Z gore (isto kao stari make_sleigh.py).
Kotači moraju ostati gdje ih očekuje fizika u LFS Editoru: X +0.95 / -1.00, Y ±0.72, r 0.30.
Model je vlastiti rad (lfs.net pravilo 2.2): bez tuđih modela, logotipa i marki.
"""
import os, bpy, bmesh, math, sys
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(next((a for a in argv if not a.startswith('--')), os.path.dirname(os.path.abspath(__file__))))
RENDER = '--bez-rendera' not in argv
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- materijali
#            ime              boja (lin. RGB)        metal  hrapavost
COL = {
    'crvena':        ((0.62, 0.015, 0.02), 0.0, 0.35),
    'tamnocrvena':   ((0.30, 0.01, 0.015), 0.0, 0.55),
    'zlatna':        ((0.83, 0.55, 0.12), 1.0, 0.30),
    'krzno':         ((0.92, 0.92, 0.90), 0.0, 0.95),
    'snijeg':        ((0.85, 0.90, 1.00), 0.0, 0.80),
    'zelena':        ((0.01, 0.22, 0.06), 0.0, 0.45),
    'guma':          ((0.015, 0.015, 0.015), 0.0, 0.85),
    'drvo':          ((0.25, 0.11, 0.04), 0.0, 0.70),
    'vreca':         ((0.36, 0.22, 0.09), 0.0, 0.95),
    'uze':           ((0.62, 0.48, 0.25), 0.0, 0.90),
    'poklon_plavi':  ((0.03, 0.15, 0.65), 0.0, 0.40),
    'poklon_zuti':   ((0.90, 0.65, 0.02), 0.0, 0.40),
    'poklon_ljub':   ((0.35, 0.05, 0.55), 0.0, 0.40),
    'bobica':        ((0.80, 0.00, 0.01), 0.0, 0.25),
    'papir':         ((0.88, 0.84, 0.70), 0.0, 0.90),
    'tinta':         ((0.02, 0.04, 0.25), 0.0, 0.60),
}
NAMES = list(COL)               # redoslijed = mjesto u paleti (4 x 4)
MATS = {}
def mat(name):
    if name not in MATS:
        (r, g, b), met, rough = COL[name]
        m = bpy.data.materials.new(name); m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (r, g, b, 1)
        p.inputs['Metallic'].default_value = met
        p.inputs['Roughness'].default_value = rough
        m.diffuse_color = (r, g, b, 1)
        MATS[name] = m
    return MATS[name]

def group(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); scene.collection.children.link(c)
    return c

def finish(name, bm, m, grp, bevel=0.0, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for poly in me.polygons: poly.use_smooth = True
    o = bpy.data.objects.new(name, me); me.materials.append(mat(m)); group(grp).objects.link(o)
    if bevel:
        mod = o.modifiers.new('Bevel', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    return o

# ---------------------------------------------------------------- oblici
def bm_box(bm, size, M=Matrix()):
    bmesh.ops.create_cube(bm, size=1.0, matrix=M @ Matrix.Diagonal((*size, 1)))

def box(name, x0, x1, y0, y1, z0, z1, m, grp, bevel=0.0):
    bm = bmesh.new()
    bm_box(bm, (x1 - x0, y1 - y0, z1 - z0), Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)))
    return finish(name, bm, m, grp, bevel)

def profile(name, pts, y0, y1, m, grp, bevel=0.0):
    """Bočni profil (x, z) izvučen po Y - stranica saonica."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y0, z)) for x, z in pts]
    b = [bm.verts.new((x, y1, z)) for x, z in pts]
    n = len(pts)
    caps = [bm.faces.new(a[::-1]), bm.faces.new(b)]
    for i in range(n):
        bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.triangulate(bm, faces=caps, quad_method='BEAUTY', ngon_method='EAR_CLIP')
    return finish(name, bm, m, grp, bevel)

AX = {'X': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'Y': Matrix.Rotation(math.pi / 2, 4, 'X'), 'Z': Matrix()}
def bm_cyl(bm, center, r, depth, axis='Z', seg=24, r2=None):
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth,
                          matrix=Matrix.Translation(center) @ AX[axis])

def bm_torus(bm, R, r, M=Matrix(), seg=32, sseg=8):
    rows = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        rows.append([bm.verts.new(M @ Vector(((R + r * math.cos(t)) * math.cos(a),
                                              (R + r * math.cos(t)) * math.sin(a), r * math.sin(t))))
                     for t in (2 * math.pi * j / sseg for j in range(sseg))])
    for i in range(seg):
        for j in range(sseg):
            bm.faces.new((rows[i][j], rows[(i + 1) % seg][j], rows[(i + 1) % seg][(j + 1) % sseg], rows[i][(j + 1) % sseg]))

def blob(bm, center, scale, sub=2):
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0,
                               matrix=Matrix.Translation(center) @ Matrix.Diagonal((*scale, 1)))

def tube(name, pts, r, m, grp, closed=False, res=6):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = closed
    for bp, co in zip(sp.bezier_points, pts):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); cu.materials.append(mat(m)); group(grp).objects.link(o)
    return o

BOLD = r'C:\Windows\Fonts\arialbd.ttf'
def text(name, s, loc, rot, size, m, grp, extrude=0.0, bold=False):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = s; cu.size = size; cu.extrude = extrude
    if bold and os.path.exists(BOLD):
        cu.font = bpy.data.fonts.load(BOLD, check_existing=True)
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_line = 1.1
    cu.resolution_u = 4   # manje sitnih trokuta (LFS ih odbacuje)
    o = bpy.data.objects.new(name, cu); o.location = loc; o.rotation_euler = rot
    cu.materials.append(mat(m)); group(grp).objects.link(o)
    return o

# ================================================================ TIJELO
T = 'Tijelo'
SIDE = [(-1.45, 0.28), (1.20, 0.28), (1.50, 0.40), (1.68, 0.62), (1.72, 0.85), (1.62, 1.02),
        (1.45, 1.06), (1.35, 0.98), (1.20, 0.80), (0.80, 0.72), (0.00, 0.70), (-0.90, 0.78),
        (-1.25, 1.00), (-1.45, 1.15), (-1.58, 1.10), (-1.55, 0.70)]
for s, nm in ((1, 'L'), (-1, 'D')):
    profile(f'stranica_{nm}', SIDE, s * 0.52, s * 0.58, 'crvena', T, bevel=0.012)
box('pod', -1.45, 1.25, -0.52, 0.52, 0.28, 0.34, 'crvena', T)
box('prednja_ploca', 1.15, 1.25, -0.52, 0.52, 0.34, 0.80, 'crvena', T, bevel=0.01)
box('straznja_ploca', -1.52, -1.42, -0.52, 0.52, 0.34, 1.10, 'crvena', T, bevel=0.01)
box('sjedalo', -1.10, -0.40, -0.50, 0.50, 0.34, 0.52, 'tamnocrvena', T, bevel=0.04)
box('naslon', -1.18, -1.02, -0.50, 0.50, 0.52, 0.98, 'tamnocrvena', T, bevel=0.04)
box('platforma', -2.05, -1.45, -0.55, 0.55, 0.38, 0.46, 'drvo', T, bevel=0.01)

# klizači (šine) - unutar kotača, s kovrčom naprijed
RUN = [(-2.05, 0.20), (-1.95, 0.08), (-1.50, 0.06), (-0.50, 0.05), (0.50, 0.05), (1.30, 0.06),
       (1.60, 0.12), (1.78, 0.28), (1.82, 0.45), (1.74, 0.55), (1.64, 0.50)]
for s, nm in ((1, 'L'), (-1, 'D')):
    tube(f'klizac_{nm}', [(x, s * 0.45, z) for x, z in RUN], 0.025, 'zlatna', T)
    bm = bmesh.new()
    for x, top in ((-1.90, 0.38), (-1.10, 0.28), (-0.20, 0.28), (0.70, 0.28)):
        bm_cyl(bm, (x, s * 0.45, (0.05 + top) / 2), 0.018, top - 0.05, 'Z', seg=10)
    finish(f'nosaci_{nm}', bm, 'zlatna', T)

# ================================================================ KOTACI (fizika: ne pomicati)
K = 'Kotaci'
for x, nx in ((0.95, 'P'), (-1.00, 'S')):
    for s, ny in ((1, 'L'), (-1, 'D')):
        c = Vector((x, s * 0.72, 0.30)); M = Matrix.Translation(c) @ AX['Y']
        bm = bmesh.new()
        bm_torus(bm, 0.245, 0.055, M @ Matrix.Diagonal((1, 1, 1.6, 1)), seg=32, sseg=10)
        finish(f'kotac_{nx}{ny}_guma', bm, 'guma', K, smooth=True)
        bm = bmesh.new()
        bm_torus(bm, 0.19, 0.022, M, seg=32, sseg=6)
        bm_cyl(bm, c, 0.065, 0.20, 'Y', seg=16)
        for i in range(8):                                       # žbice
            a = math.pi * i / 4
            R = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, 0, 0.125))
            bm_box(bm, (0.025, 0.03, 0.13), R)
        finish(f'kotac_{nx}{ny}_felga', bm, 'zlatna', K)
    bm = bmesh.new(); bm_cyl(bm, (x, 0, 0.30), 0.03, 1.30, 'Y', seg=10)
    finish(f'os_{nx}', bm, 'guma', K)

# ================================================================ UKRASI
U = 'Ukrasi'
TOP = [(1.68, 0.62), (1.72, 0.85), (1.62, 1.02), (1.45, 1.06), (1.35, 0.98), (1.20, 0.80), (0.80, 0.72),
       (0.00, 0.70), (-0.90, 0.78), (-1.25, 1.00), (-1.45, 1.15), (-1.58, 1.10)]
for s, nm in ((1, 'L'), (-1, 'D')):
    tube(f'zlatni_rub_{nm}', [(x, s * 0.55, z) for x, z in TOP], 0.035, 'zlatna', U)
    box(f'zelena_traka_{nm}', -1.40, 1.25, s * 0.582 - 0.004, s * 0.582 + 0.004, 0.36, 0.43, 'zelena', U)
    rot = Euler((math.pi / 2, 0, math.pi)) if s > 0 else Euler((math.pi / 2, 0, 0))
    text(f'natpis_{nm}', 'DJED MRAZ', (-0.15, s * 0.59, 0.55), rot, 0.17, 'zlatna', U, extrude=0.006)
    tube(f'zlatni_rub_platforme_{nm}', [(-2.05, s * 0.555, 0.465), (-1.45, s * 0.555, 0.465)], 0.02, 'zlatna', U)
tube('krzno_prednje', [(1.21, -0.52, 0.81), (1.21, 0.52, 0.81)], 0.05, 'krzno', U)
tube('krzno_straznje', [(-1.47, -0.52, 1.12), (-1.47, 0.52, 1.12)], 0.05, 'krzno', U)
tube('krzno_naslon', [(-1.10, -0.50, 1.00), (-1.10, 0.50, 1.00)], 0.045, 'krzno', U)

# imela / božikovina sprijeda
bm = bmesh.new()
for a in (-0.7, 0.0, 0.7):
    R = Matrix.Translation((1.262, 0, 0.60)) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation((0, 0, 0.07))
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=R @ Matrix.Diagonal((0.012, 0.035, 0.075, 1)))
finish('bozikovina_listovi', bm, 'zelena', U, smooth=True)
bm = bmesh.new()
for dy, dz in ((0, 0), (0.03, -0.02), (-0.03, -0.02)):
    blob(bm, (1.28, dy, 0.60 + dz), (0.022, 0.022, 0.022), sub=1)
finish('bozikovina_bobice', bm, 'bobica', U, smooth=True)

# snijeg
bm = bmesh.new()
for c, sc in (((1.22, 0.30, 0.855), (0.07, 0.10, 0.022)), ((1.22, -0.25, 0.855), (0.06, 0.09, 0.02)),
              ((-1.50, 0.35, 1.15), (0.08, 0.10, 0.03)), ((-1.98, -0.40, 0.47), (0.07, 0.10, 0.025)),
              ((-1.95, 0.42, 0.47), (0.06, 0.08, 0.02)), ((0.0, 0.56, 0.71), (0.18, 0.025, 0.018))):
    blob(bm, c, sc)
finish('snijeg', bm, 'snijeg', U, smooth=True)

# pisma djece na unutarnjoj strani prednje ploče (vidi ih vozač)
WISH = ['Dragi Djede Mraze,\nželim robota!', 'Dragi Djede Mraze,\nželim lego kocke!', 'Dragi Djede Mraze,\nželim bicikl!']
for i, (y, rx, w) in enumerate(zip((0.34, 0.0, -0.34), (-0.10, 0.06, 0.12), WISH)):
    # veća pisma i deblja slova (17.12.: s vozačevog mjesta se nisu čitala)
    R = Matrix.Translation((1.146, y, 0.585)) @ Matrix.Rotation(rx, 4, 'X')
    bm = bmesh.new(); bm_box(bm, (0.004, 0.32, 0.22), R); finish(f'pismo_{i+1}', bm, 'papir', U)
    t = text(f'pismo_{i+1}_tekst', w, R @ Vector((-0.0045, 0, 0)), Euler((math.pi / 2 + rx, 0, -math.pi / 2)), 0.05, 'tinta', U, bold=True)
    t.rotation_mode = 'XYZ'; t.rotation_euler = (Matrix.Rotation(rx, 4, 'X') @ Euler((math.pi / 2, 0, -math.pi / 2)).to_matrix().to_4x4()).to_euler()

# ================================================================ VOLAN
# LFS: volan je zaseban dio ('steer' u imenu), modeliran položen (os +Z), ishodište u središtu obruča;
# nagib od 45° daje Editor (Steering Wheel Pitch). Središte = gdje su vozačeve ruke (vozač FORWARD -0.773).
VOL = Vector((-0.18, 0.0, 0.96))
bm = bmesh.new()
bm_torus(bm, 0.17, 0.016, Matrix.Translation(VOL), seg=32, sseg=8)          # obruč
bm_cyl(bm, VOL, 0.035, 0.05, 'Z', seg=16)                                   # glavčina
for k in range(3):                                                         # 3 žbice (Y oblik)
    a = math.pi / 2 + k * 2 * math.pi / 3
    M = Matrix.Translation(VOL + Vector((math.cos(a), math.sin(a), 0)) * 0.085) @ Matrix.Rotation(a, 4, 'Z')
    bm_box(bm, (0.17, 0.022, 0.012), M)
o = finish('steering_wheel_volan', bm, 'zlatna', T)
o.data.transform(Matrix.Translation(-VOL)); o.location = VOL      # ishodište = središte obruča (os okretanja)
# stup volana (dio tijela, ne okreće se): od poda naprijed-dolje pod 45°, kao os volana
tube('stup_volana', [(0.42, 0.0, 0.34), (0.12, 0.0, 0.64), (VOL.x + 0.03, 0.0, VOL.z - 0.03)], 0.022, 'zlatna', T, res=4)

# ================================================================ VRECA I POKLONI
V = 'Vreca i pokloni'
VC, VS = Vector((-1.75, 0, 0.90)), Vector((0.36, 0.48, 0.44))
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
for v in bm.verts:
    x, y, z = v.co
    k = 1.0
    if z > 0.45: k = 1 - 0.45 * (z - 0.45) / 0.55                # sužava se prema otvoru
    lump = 1 + 0.05 * math.sin(5 * math.atan2(y, x)) * math.cos(3 * z)   # nabori
    z = max(min(z, 0.88), -0.92)                                  # ravno dno i otvor
    v.co = Vector((x * k * lump * VS.x, y * k * lump * VS.y, z * VS.z)) + VC
finish('vreca', bm, 'vreca', V, smooth=True)
bm = bmesh.new()
bm_torus(bm, 1.0, 0.09, Matrix.Translation(VC + Vector((0, 0, 0.88 * VS.z))) @ Matrix.Diagonal((0.20, 0.27, 0.35, 1)), sseg=8)
finish('vreca_rub', bm, 'uze', V, smooth=True)

GIFTS = [((-1.70, 0.10, 1.32), (0.22, 0.22, 0.22), (0.20, 0.30, 0.40), 'poklon_plavi', 'poklon_zuti'),
         ((-1.82, -0.13, 1.28), (0.18, 0.26, 0.16), (-0.30, 0.10, -0.50), 'zelena', 'bobica'),
         ((-1.62, -0.06, 1.38), (0.14, 0.14, 0.20), (0.10, -0.40, 0.90), 'poklon_ljub', 'zlatna'),
         ((-1.95, 0.30, 0.56), (0.18, 0.18, 0.18), (0.00, 0.00, 0.35), 'crvena', 'zlatna')]
for i, (c, sz, rot, m, rib) in enumerate(GIFTS):
    R = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    bm = bmesh.new(); bm_box(bm, sz, R); finish(f'poklon_{i+1}', bm, m, V)
    bm = bmesh.new()
    bm_box(bm, (sz[0] * 1.03, 0.03, sz[2] * 1.03), R)
    bm_box(bm, (0.03, sz[1] * 1.03, sz[2] * 1.03), R)
    for a in (0.6, -0.6):                                         # mašna
        bm_torus(bm, 0.035, 0.009, R @ Matrix.Translation((0, 0, sz[2] / 2 + 0.03)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
                 @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0.03, 0, 0)), seg=12, sseg=5)
    finish(f'poklon_{i+1}_vrpca', bm, rib, V)

# ================================================================ SCENA (samo za render, ne izvozi se)
S = 'Scena (ne izvozi)'
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30)
finish('tlo_snijeg', bm, 'snijeg', S)
world = bpy.data.worlds.new('Svijet'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.35, 0.45, 0.65, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
sun = bpy.data.objects.new('Sunce', bpy.data.lights.new('Sunce', 'SUN')); sun.data.energy = 3.5
sun.rotation_euler = Euler((math.radians(50), 0, math.radians(-35))); group(S).objects.link(sun)
target = bpy.data.objects.new('Cilj_kamere', None); target.location = (-0.1, 0, 0.6); group(S).objects.link(target)
cam = bpy.data.objects.new('Kamera', bpy.data.cameras.new('Kamera')); group(S).objects.link(cam)
cam.data.lens = 40; scene.camera = cam
tc = cam.constraints.new('TRACK_TO'); tc.target = target; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'

# ================================================================ PALETA ("skin")
CELL, GRID = 64, 4
img = bpy.data.images.new('paleta', CELL * GRID, CELL * GRID, alpha=False)
px = [0.0] * (CELL * GRID * CELL * GRID * 4)
def to_srgb(c): return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
for i, n in enumerate(NAMES):
    cx, cy = i % GRID, i // GRID
    r, g, b = (to_srgb(c) for c in COL[n][0])
    for yy in range(cy * CELL, (cy + 1) * CELL):
        for xx in range(cx * CELL, (cx + 1) * CELL):
            k = (yy * CELL * GRID + xx) * 4; px[k:k + 4] = (r, g, b, 1.0)
img.pixels = px
img.filepath_raw = os.path.join(OUT, 'paleta.png'); img.file_format = 'PNG'; img.save()
def uv_of(name):
    i = NAMES.index(name); return ((i % GRID + 0.5) / GRID, (i // GRID + 0.5) / GRID)

# ================================================================ IZVOZ OBJ (LFS osi)
def export(path, pick):
    dg = bpy.context.evaluated_depsgraph_get()
    lines = [f'# Saonice Djeda Mraza - (c) 2026 roboZebra & Robokacija\n# LFS osi: X desno, Y naprijed, Z gore\nmtllib {os.path.basename(path)[:-4]}.mtl\n']
    vi = 1; tris = 0; used = set()
    for o in sorted(bpy.data.objects, key=lambda o: o.name):
        if o.type not in ('MESH', 'CURVE', 'FONT') or S in [c.name for c in o.users_collection] or not pick(o):
            continue
        eo = o.evaluated_get(dg); me = eo.to_mesh()
        bm = bmesh.new(); bm.from_mesh(me); eo.to_mesh_clear()
        bm.transform(o.matrix_world)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)        # spoji iste točke (rubovi krivulja, poklopci)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-4)   # makni lica bez površine (LFS: "bad normal")
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 2e-7], context='FACES_ONLY')
        loose = [v for v in bm.verts if not v.link_faces]
        if loose: bmesh.ops.delete(bm, geom=loose, context='VERTS')
        mname = o.material_slots[0].material.name if o.material_slots else 'crvena'
        used.add(mname); u, v = uv_of(mname)
        lines.append(f'o {o.name}\nusemtl {mname}\n')
        lines += [f'v {-p.co.y:.5f} {p.co.x:.5f} {p.co.z:.5f}\n' for p in bm.verts]
        lines.append(f'vt {u:.4f} {v:.4f}\n')
        idx = {p: vi + k for k, p in enumerate(bm.verts)}
        for f in bm.faces:
            lines.append('f ' + ' '.join(f'{idx[p]}/1' for p in f.verts) + '\n')
            # vt indeks je lokalan po objektu - prepisuje se dolje
        tris += len(bm.faces); vi += len(bm.verts); bm.free()
    # vt: svaki objekt ima jedan vt; zamijeni '/1' pravim indeksom
    out, vt = [], 0
    for ln in lines:
        if ln.startswith('vt '): vt += 1
        if ln.startswith('f '): ln = ln.replace('/1', f'/{vt}')
        out.append(ln)
    open(path, 'w', encoding='utf-8').write(''.join(out))
    with open(path[:-4] + '.mtl', 'w', encoding='utf-8') as f:
        for n in NAMES:
            if n in used:
                r, g, b = COL[n][0]
                f.write(f'newmtl {n}\nKd {to_srgb(r):.3f} {to_srgb(g):.3f} {to_srgb(b):.3f}\nmap_Kd paleta.png\n\n')
    print(f'IZVOZ {os.path.basename(path)}: {tris} trokuta')
    return tris

is_wheel = lambda o: o.name.startswith(('kotac_', 'os_'))
export(os.path.join(OUT, 'saonice-djed-mraz.obj'), lambda o: True)
export(os.path.join(OUT, 'saonice-tijelo.obj'), lambda o: not is_wheel(o))
export(os.path.join(OUT, 'saonice-kotaci.obj'), is_wheel)

# najniži LOD / fizika za LFS: jedna kutija, najviše 24 vrha (LFS osi, obuhvaća i vreću straga)
with open(os.path.join(OUT, 'saonice-lod-fizika.obj'), 'w', encoding='utf-8') as f:
    x0, x1, y0, y1, z0, z1 = -0.62, 0.62, -2.10, 1.80, 0.30, 1.15
    f.write('# najnizi LOD / fizika: kutija 8 vrhova, LFS osi\n')
    for z in (z0, z1):
        for x, y in ((x1, y0), (x1, y1), (x0, y1), (x0, y0)):
            f.write(f'v {x:.4f} {y:.4f} {z:.4f}\n')
    f.write('f 1 4 3\nf 1 3 2\nf 5 6 7\nf 5 7 8\nf 1 2 6\nf 1 6 5\nf 3 4 8\nf 3 8 7\nf 2 3 7\nf 2 7 6\nf 4 1 5\nf 4 5 8\n')

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'saonice-djed-mraz.blend'))
print('SPREMLJENO', os.path.join(OUT, 'saonice-djed-mraz.blend'))

# ================================================================ RENDER
if RENDER:
    r = scene.render; r.resolution_x, r.resolution_y = 1280, 720; r.image_settings.file_format = 'PNG'
    try:
        r.engine = 'BLENDER_EEVEE'
    except TypeError:
        r.engine = 'BLENDER_EEVEE_NEXT'
    for nm, loc in (('render-sprijeda', (4.6, 3.6, 2.0)), ('render-straga', (-5.0, -3.4, 2.3)),
                    ('render-vozac', (-0.75, 0.0, 1.25))):
        cam.location = loc
        if nm == 'render-vozac':
            target.location = (1.2, 0, 0.62); cam.data.lens = 22
        r.filepath = os.path.join(OUT, nm + '.png')
        bpy.ops.render.render(write_still=True)
        print('RENDER', r.filepath)
    target.location = (-0.1, 0, 0.6); cam.data.lens = 40; cam.location = (4.6, 3.6, 2.0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'saonice-djed-mraz.blend'))
