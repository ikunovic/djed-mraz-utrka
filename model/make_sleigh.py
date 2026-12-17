#!/usr/bin/env python3
"""Saonice s kotačima (low-poly), OBJ + UV + livreja (ENT / roboZebra / Robokacija) + fizički mesh + sjena.
Koordinate (izvorne): X naprijed, Y lijevo, Z gore, metri. LFS izvoz: Y naprijed (rotirano).
Pokretanje: python3 make_sleigh.py  (treba numpy, Pillow; matplotlib za pregled)"""
import math, os, sys, random
import numpy as np

verts = []; faces = []     # faces: (materijal, [indeksi od 1], oznaka)
TAG = ['other']
def V(p): verts.append(tuple(round(float(x), 4) for x in p)); return len(verts)
def quad(m, a, b, c, d): faces.append((m, [a, b, c, d], TAG[0]))

def loft(mat, sections, cap=True):
    idx = [[V(p) for p in s] for s in sections]
    for i in range(len(idx) - 1):
        for k in range(4):
            quad(mat, idx[i][k], idx[i][(k + 1) % 4], idx[i + 1][(k + 1) % 4], idx[i + 1][k])
    if cap:
        quad(mat, *idx[0][::-1]); quad(mat, *idx[-1])
def box(mat, x0, x1, y0, y1, z0, z1):
    loft(mat, [[(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)],
               [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)]])

def cylinder_y(mat, cx, cy, cz, r, w, n=16):
    """Kotač: valjak s osi duž Y (plašt kao lista četverokuta, poklopci kao n-terokuti)."""
    ring = lambda y: [V((cx + r * math.cos(2 * math.pi * k / n), y, cz + r * math.sin(2 * math.pi * k / n))) for k in range(n)]
    a = ring(cy - w / 2); b = ring(cy + w / 2)
    for k in range(n): quad(mat, a[k], b[k], b[(k + 1) % n], a[(k + 1) % n])
    faces.append((mat, a[::-1], TAG[0])); faces.append((mat, b, TAG[0]))

# ---- mjere
WR, WX_F, WX_R, WY = 0.30, 0.95, -1.00, 0.72      # polumjer, prednja/stražnja os, razmak kotača od osi
FZ = 0.50                                          # pod
L0, L1 = -1.45, 1.70

# ---- kotači (crna guma + zlatna glavčina) i osovine
TAG[0] = 'tire'
for x in (WX_F, WX_R):
    for s in (-1, 1): cylinder_y('tire', x, s * WY, WR, WR, 0.20)
TAG[0] = 'hub'
for x in (WX_F, WX_R):
    for s in (-1, 1): cylinder_y('gold', x, s * (WY + 0.105), WR, 0.12, 0.02, 12)
TAG[0] = 'other'
for x in (WX_F, WX_R): box('wood', x - 0.04, x + 0.04, -WY, WY, WR - 0.04, WR + 0.04)

# ---- pod, bokovi, naslon, vrat, sjedalo, obrub
TAG[0] = 'other'; box('wood', -1.45, 1.20, -0.52, 0.52, FZ, FZ + 0.05)
def side_top(x):
    base = FZ + 0.38
    if x > 0.9:
        t = (x - 0.9) / (L1 - 0.9); return base + 0.55 * (t ** 1.6)
    if x < -1.1:
        t = (-1.1 - x) / 0.35; return base + 0.18 * (t ** 1.5)
    return base
xs2 = np.linspace(L0, L1, 26)
for side, tag in ((1, 'sideL'), (-1, 'sideR')):
    TAG[0] = tag; y = side * 0.55; secs = []
    for x in xs2:
        zb = FZ + 0.05 + (0.12 * ((x - 1.2) / (L1 - 1.2)) ** 1.2 if x > 1.2 else 0)
        secs.append([(x, y - 0.03, zb), (x, y + 0.03, zb), (x, y + 0.03, side_top(x)), (x, y - 0.03, side_top(x))])
    loft('red', secs)
TAG[0] = 'back'; box('red', -1.48, -1.42, -0.55, 0.55, FZ, 1.25)
TAG[0] = 'other'; box('red', 1.17, 1.23, -0.55, 0.55, FZ, FZ + 0.55)
box('seat', -1.10, -0.35, -0.50, 0.50, FZ + 0.05, FZ + 0.20)
for side in (-1, 1):
    y = side * 0.55; secs = []
    for x in xs2: zt = side_top(x); secs.append([(x, y - 0.045, zt), (x, y + 0.045, zt), (x, y + 0.045, zt + 0.05), (x, y - 0.045, zt + 0.05)])
    loft('gold', secs)
# ukrasni klizači ispod bokova (da izgleda kao saonice na kotačima)
for side in (-1, 1):
    y = side * 0.62; secs = []
    for x in np.linspace(-1.35, L1 + 0.05, 20):
        z = 0.40 + (0.55 * (((x - 1.1) / 0.65) ** 2) if x > 1.1 else 0)
        secs.append([(x, y - 0.03, z - 0.03), (x, y + 0.03, z - 0.03), (x, y + 0.03, z + 0.03), (x, y - 0.03, z + 0.03)])
    TAG[0] = 'other'; loft('gold', secs)

MATS = {'red': (0.80, 0.07, 0.10), 'gold': (0.95, 0.74, 0.20), 'wood': (0.45, 0.30, 0.18), 'seat': (0.35, 0.08, 0.10), 'tire': (0.06, 0.06, 0.07)}
with open('saonice.mtl', 'w') as f:
    for k, c in MATS.items(): f.write(f'newmtl {k}\nKd {c[0]} {c[1]} {c[2]}\nKa 0 0 0\nKs 0.1 0.1 0.1\n\n')
tris = sum(len(i) - 2 for _, i, _ in faces)
print('vrhova', len(verts), 'trokuta', tris)

# ---- UV atlas 2048x2048 (v gore = 1 - py/2048); 650 px/m
PXM = 650.0
SIDE_H = 704
REG = {'sideL': (0, 0), 'sideR': (0, SIDE_H), 'back': (0, 2 * SIDE_H)}   # gornji lijevi kut u pikselima
FLAT = {'red': (1100, 1408), 'gold': (1388, 1408), 'wood': (1676, 1408), 'seat': (1100, 1696), 'tire': (1388, 1696)}  # kvadrati 288 px
XMIN, XMAX = L0, L1
def uv_for(m, tag, idx):
    pts = [verts[i - 1] for i in idx]
    outer = False
    if tag in ('sideL', 'sideR') and all(abs(p[1]) > 0.575 for p in pts): outer = True
    if tag == 'back' and all(p[0] < -1.475 for p in pts): outer = True
    out = []
    for p in pts:
        if outer and tag == 'sideL':
            u = (XMAX - p[0]) * PXM; vpx = (0.5 + SIDE_H / PXM - p[2]) * PXM
            out.append(((REG[tag][0] + u) / 2048, 1 - (REG[tag][1] + vpx) / 2048))
        elif outer and tag == 'sideR':
            u = (p[0] - XMIN) * PXM; vpx = (0.5 + SIDE_H / PXM - p[2]) * PXM
            out.append(((REG[tag][0] + u) / 2048, 1 - (REG[tag][1] + vpx) / 2048))
        elif outer and tag == 'back':
            u = (0.58 - p[1]) * PXM; vpx = (1.35 - p[2]) * PXM
            out.append(((REG[tag][0] + u) / 2048, 1 - (REG[tag][1] + vpx) / 2048))
        else:
            fx, fy = FLAT.get(m, FLAT['red'])
            out.append(((fx + 144) / 2048, 1 - (fy + 144) / 2048))
    return out
with open('sleigh_uv.obj', 'w') as f:
    f.write('# sleigh with wheels + UV (sleigh_tex_2048.jpg), X forward, Z up, metres\nmtllib saonice.mtl\n')
    for v in verts: f.write('v %s %s %s\n' % v)
    vts = []; lines = []; cur = None
    for m, idx, tag in faces:
        if m != cur: lines.append(f'usemtl {m}'); cur = m
        uvs = uv_for(m, tag, idx); ids = []
        for uv in uvs: vts.append(uv); ids.append(len(vts))
        lines.append('f ' + ' '.join(f'{i}/{t}' for i, t in zip(idx, ids)))
    for u, v in vts: f.write('vt %.4f %.4f\n' % (u, v))
    f.write('\n'.join(lines) + '\n')

# ---- tekstura / livreja
try:
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    random.seed(7)
    img = Image.new('RGB', (2048, 2048), (204, 18, 26)); d = ImageDraw.Draw(img)
    cols = {'red': (204, 18, 26), 'gold': (242, 188, 51), 'wood': (115, 76, 46), 'seat': (90, 20, 26), 'tire': (18, 18, 20)}
    for m, (fx, fy) in FLAT.items(): d.rectangle([fx, fy, fx + 287, fy + 287], fill=cols[m])
    fnt = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-%s.ttf' % ('Bold' if b else 'Regular'), s)
    here = os.path.dirname(os.path.abspath(__file__))
    LOGOS = {'zebra': os.path.join(here, '..', '..', '..', 'ponude', 'images', 'logo-robozebra.png'),
             'robokacija': '/home/user/robokacija/assets/logo-robokacija.png'}
    def logo_plate(name, height):
        bg = (255, 255, 255, 255) if name == 'zebra' else (22, 36, 58, 255)
        p = LOGOS[name]
        if not os.path.exists(p): return None
        lg = Image.open(p).convert('RGBA'); w = int(lg.width * height / lg.height); lg = lg.resize((w, height), Image.LANCZOS)
        pad = int(height * 0.25)
        plate = Image.new('RGBA', (w + 2 * pad, height + 2 * pad), (0, 0, 0, 0)); pd = ImageDraw.Draw(plate)
        pd.rounded_rectangle([0, 0, plate.width - 1, plate.height - 1], radius=pad, fill=bg)
        plate.alpha_composite(lg, (pad, pad)); return plate
    def paint_side(y0, mirror):
        d.rectangle([0, y0, 2047, y0 + SIDE_H - 1], fill=(204, 18, 26))
        for _ in range(2200):  # fini šum
            xx = random.randrange(2048); yy = y0 + random.randrange(SIDE_H); k = random.randint(-10, 10)
            d.line([xx, yy, xx + random.randint(10, 60), yy], fill=(204 + k, 18, 26), width=1)
        # zlatna pruga uz gornji rub tijela i bijeli "snijeg" na vrhu
        top = y0 + int((0.5 + SIDE_H / PXM - (FZ + 0.38 + 0.02)) * PXM)
        d.rectangle([0, top + 12, 2047, top + 22], fill=(242, 188, 51))
        # sadržaj: tekst "ENT" + "DJEČJI DAN 2026." + logotipi; raspored za desnu stranu zrcaljen po x
        fr = lambda x: (2047 - x) if not mirror else x      # lijeva traka: prednji kraj lijevo
        d.text((1100, y0 + 190), 'ENT', font=fnt(250), fill=(255, 255, 255), anchor='mm')
        d.text((1100, y0 + 360), 'DJEČJI DAN 2026.', font=fnt(80), fill=(255, 224, 140), anchor='mm')
        z = logo_plate('zebra', 80); r = logo_plate('robokacija', 80)
        tw = (z.width if z else 0) + 60 + (r.width if r else 0); x0 = 1100 - tw // 2
        if z: img.paste(z, (x0, y0 + 430), z)
        if r: img.paste(r, (x0 + (z.width if z else 0) + 60, y0 + 430), r)
        for sx in range(560, 1700, 200): d.text((sx, y0 + 610), '★', font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 80), fill=(255, 224, 140))
    paint_side(0, False)       # sideL (prednji kraj lijevo u slici)
    paint_side(SIDE_H, True)   # sideR (prednji kraj desno u slici)
    # zadnji panel
    by = 2 * SIDE_H
    d.rectangle([0, by, 760, by + 560], fill=(204, 18, 26))
    d.text((380, by + 150), 'ENT', font=fnt(220), fill=(255, 255, 255), anchor='mm')
    z = logo_plate('zebra', 52); r = logo_plate('robokacija', 52)
    if z: img.paste(z, (30, by + 330), z)
    if r: img.paste(r, (30, by + 330 + (z.height if z else 0) + 20), r)
    img.save('sleigh_tex_2048.jpg', quality=93); img.save('sleigh_tex_2048.png')
    img.resize((1024, 1024)).save('sleigh_tex_preview.png')
    print('tekstura spremljena')
except ImportError as e:
    print('PIL nedostaje:', e)

# ---- LFS izvoz: Y naprijed, trokuti, normale
os.makedirs('lfs', exist_ok=True)
rot = lambda p: (-p[1], p[0], p[2])
RP = np.array([rot(p) for p in verts])
def write_lfs(path, vertex_ids, tris_in, comment):
    sel = sorted(set(i for t in tris_in for i in t)); remap = {o: n + 1 for n, o in enumerate(sel)}
    with open(path, 'w') as f:
        f.write(f'# {comment}: triangles, Y forward, Z up, metres\n')
        for i in sel: f.write('v %.4f %.4f %.4f\n' % tuple(RP[i - 1]))
        ns = []
        for t in tris_in:
            a, b, c = RP[t[0] - 1], RP[t[1] - 1], RP[t[2] - 1]; n = np.cross(b - a, c - a); ln = np.linalg.norm(n)
            ns.append(n / ln if ln > 1e-12 else np.array([0, 0, 1.0]))
        for n in ns: f.write('vn %.4f %.4f %.4f\n' % tuple(n))
        for k, t in enumerate(tris_in, 1): f.write('f %d//%d %d//%d %d//%d\n' % (remap[t[0]], k, remap[t[1]], k, remap[t[2]], k))
    print(path, 'trokuta', len(tris_in))
body_t, wheel_t, all_t = [], [], []
for m, idx, tag in faces:
    for i in range(1, len(idx) - 1):
        t = (idx[0], idx[i], idx[i + 1]); all_t.append(t)
        (wheel_t if tag in ('tire', 'hub') else body_t).append(t)
write_lfs('lfs/sleigh.obj', None, all_t, 'sleigh with wheels (full)')
write_lfs('lfs/sleigh_body.obj', None, body_t, 'sleigh body without wheels')
write_lfs('lfs/sleigh_wheels.obj', None, wheel_t, 'four wheels (tire+hub), positioned')

def solid_boxes(boxes, path):
    pv = []; pf = []
    for (x0, x1, y0, y1, z0, z1) in boxes:
        b = len(pv)
        c = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        pv += [rot(p) for p in c]
        for q in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)]:
            pf.append((b+q[0]+1, b+q[1]+1, b+q[2]+1)); pf.append((b+q[0]+1, b+q[2]+1, b+q[3]+1))
    with open(path, 'w') as f:
        f.write('# collision mesh, Y forward\n')
        for p in pv: f.write('v %.4f %.4f %.4f\n' % p)
        for t in pf: f.write('f %d %d %d\n' % t)
    print(path, 'kutija', len(boxes), 'trokuta', len(pf))
solid_boxes([(-1.50, 1.25, -0.58, 0.58, 0.45, 1.00), (-1.50, -1.35, -0.58, 0.58, 1.00, 1.28),
             (1.25, 1.75, -0.58, 0.58, 0.55, 1.30), (-1.35, 1.25, -0.82, 0.82, 0.00, 0.45)], 'lfs/sleigh_phys.obj')
solid_boxes([(-1.55, 1.75, -0.85, 0.85, 0.00, 0.02)], 'lfs/sleigh_shadow.obj')

# ---- pregled
if '--no-preview' not in sys.argv:
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection
    P = np.array(verts); fig = plt.figure(figsize=(13, 5), dpi=110)
    for n, (el, az) in enumerate([(18, -55), (0, -90), (90, -90)]):
        ax = fig.add_subplot(1, 3, n + 1, projection='3d')
        polys = [[P[i - 1] for i in idx] for _, idx, _ in faces]; cols = [MATS[m] for m, _, _ in faces]
        ax.add_collection3d(Poly3DCollection(polys, facecolors=cols, edgecolors=(0, 0, 0, 0.25), linewidths=0.3))
        ax.set_xlim(-1.8, 1.8); ax.set_ylim(-1.8, 1.8); ax.set_zlim(0, 3.6); ax.set_box_aspect((1, 1, 1)); ax.view_init(el, az); ax.set_axis_off()
    fig.tight_layout(); fig.savefig('saonice-pregled.png')
