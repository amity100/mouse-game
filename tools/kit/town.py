"""town.py <gold|night> <out.png> [width] [samples]: the town on the hill that the windows look out on, modelled and rendered in Blender (Cycles), over a painted sky"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from PIL import Image
from lib import *
mood, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 1024; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32; Hh = round(W * 7 / 16); night = mood == 'night'
rs = np.random.default_rng(5); V, F, C, E = [], [], [], []; off = 0
def put(m, c, e=0.0, t=(0, 0, 0), ry=0.0, tone=.07):
    global off
    v, f = np.asarray(m[0], float), np.asarray(m[1], int); ca, sa = np.cos(ry), np.sin(ry); v = np.stack([v[:, 0] * ca + v[:, 2] * sa, v[:, 1], -v[:, 0] * sa + v[:, 2] * ca], -1) + np.asarray(t, float); V.append(v); F.append(f + off); off += len(v)
    k = 1 + tone * rs.uniform(-1, 1, (len(f), 1)); C.append(np.broadcast_to(lin(c) if not isinstance(c, np.ndarray) else c, (len(f), 3)) * k); E.append(np.full(len(f), e))
S = lambda a, b, x: ss(a, b, x)
def H(x, z):
    """the ground (z: away from us)"""
    x, z = np.asarray(x, float), np.asarray(z, float); right = np.exp(-((x - 120) / 120) ** 2); left = np.exp(-((x + 175) / 80) ** 2); h = 118 * S(30, 330, z) * right + 84 * S(60, 330, z) * left + 26 * S(20, 260, z); return h + 5 * np.sin(x * .05 + z * .03) + 3 * np.sin(x * .11 - z * .07) + 10 * S(220, 380, z)
# the ground itself
gx, gz = np.meshgrid(np.linspace(-330, 330, 90), np.linspace(-190, 420, 80), indexing='ij'); g = np.stack([gx, H(gx, gz), gz], -1).reshape(-1, 3); g += rs.normal(0, 1.1, g.shape) * [1, .8, 1]; gf = quads(90, 80); n = np.cross(g[gf[:, 1]] - g[gf[:, 0]], g[gf[:, 2]] - g[gf[:, 0]]); gf = np.where(n[:, 1:2] > 0, gf, gf[:, ::-1]); mid = g[gf].mean(1); put((g, gf), mix(0x4a6a30, 0x8a7a44, .5 + .5 * noise(mid, .03, 3)), tone=.16)
# far mountains
for d, h0, c, s in ((620, 120, 0x7a6a9a, 1), (900, 190, 0x9a86b4, 2)):
    x = np.linspace(-900, 900, 70); y = h0 * (.55 + .3 * np.sin(x * .0052 * s + s) + .22 * np.sin(x * .013 + s * 2) + .08 * rs.normal(0, 1, 70)); v = np.concatenate([np.stack([x, np.full(70, -60.), np.full(70, d - 60.)], -1), np.stack([x, y * .55 + rs.normal(0, 5, 70), np.full(70, d - 25.) + rs.normal(0, 9, 70)], -1), np.stack([x, y, np.full(70, float(d))], -1)]); f = quads(3, 70); put((v, f), c, tone=.1)
WALL = [0xe8c088, 0xf4dcb0, 0xd8a070, 0xf6e6c8, 0xe0a07c, 0xc8806a, 0xecc890, 0xd8b898, 0xe8d0a8]; ROOF = [0xb4583a, 0xa04a34, 0xc46a44, 0x8e4434]
bx = lambda w, h, d: box(w, h, d)
def house(x, z, w, d, h, ry, big=False):
    y = float(H(x, z)) - 3; c = WALL[rs.integers(len(WALL))]; put(move(bx(w, h + 3, d), (0, (h + 3) / 2, 0)), c, t=(x, y, z), ry=ry, tone=.05); top = y + h + 3
    if rs.random() < .66: rh = w * rs.uniform(.2, .32); e = .7; v = A([(-w / 2 - e, 0, -d / 2 - e), (w / 2 + e, 0, -d / 2 - e), (w / 2 + e, 0, d / 2 + e), (-w / 2 - e, 0, d / 2 + e), (0, rh, -d / 2 - e), (0, rh, d / 2 + e)]); put((v, A([(0, 4, 5), (0, 5, 3), (1, 2, 5), (1, 5, 4), (0, 1, 4), (3, 5, 2)])), ROOF[rs.integers(4)], t=(x, top, z), ry=ry, tone=.12)
    else: [put(move(bx(*q), p), c, t=(x, top, z), ry=ry) for q, p in (((w + .8, 1.4, .8), (0, .5, -d / 2)), ((.8, 1.4, d), (-w / 2, .5, 0)), ((.8, 1.4, d), (w / 2, .5, 0)))]
    nf = max(1, int(h / 5.2)); lit = .8 if night else .07
    for s, ww, dd in ((0, w, d), (1, d, w)):                                      # windows on the face that looks at us, and on one side
        nc = max(1, int(ww / 3.8)); ang = 0 if s == 0 else (PI / 2 if x < 0 else -PI / 2)
        for i in range(nc):
            for j in range(nf):
                if rs.random() < .16: continue
                u = (i - (nc - 1) / 2) * ww / nc + rs.normal(0, .15); vv = 4.6 + j * (h - 1.5) / nf; on = rs.random() < lit; wh = 2.6 if j else 3.3; q = move(bx(1.5, wh, .5), (u, vv, -dd / 2)); q = (rot(q[0], (0, ang, 0)), q[1]); put(q, (0xffc468 if night else 0xffb45a) if on else (0x4a3a5a if not night else 0x18183a), rs.uniform(2.5, 6) if on and night else (1.6 if on else 0), t=(x, y, z), ry=ry, tone=.1)
                if not on and rs.random() < .4:
                    for k in (-1, 1): q = move(bx(.7, wh, .35), (u + k * 1.2, vv, -dd / 2 - .3)); q = (rot(q[0], (0, ang, 0)), q[1]); put(q, [0x4a7a72, 0x3a5a7a, 0x7a4a3a][rs.integers(3)], t=(x, y, z), ry=ry)
    if rs.random() < .2: put(move(bx(1.4, 3.4, 1.4), (w * .25, 1.5, 0)), c, t=(x, top, z), ry=ry)
    if rs.random() < .16: blob(x + rs.normal(0, w * .3), y + h * .55, z - d / 2 - .8, 2.6, 0xd83a98)
ICO = ball(1, (1, 1, 1), 9)
def blob(x, y, z, r, c, s=(1, .8, .7)): v = ICO[0] * r * A(s) * (1 + .28 * noise(ICO[0] + rs.normal(0, 9, 3), 1.6, 0))[:, None]; put((v, ICO[1]), c, t=(x, y, z), tone=.2)
def cypress(x, z, h): y = float(H(x, z)); put(lathe([(0, 0), (h * .10, h * .08), (h * .12, h * .3), (h * .08, h * .66), (0, h)], 7), 0x2a4a2c if rs.random() < .6 else 0x3a5a30, t=(x, y, z), tone=.2)
LAMPS = []; P0 = []; tries = 0
while len(P0) < 330 and tries < 9000:
    tries += 1; z = 22 + 330 * rs.random() ** .8; x = rs.uniform(-270, 285); den = np.exp(-((x - 125) / 95) ** 2) + .75 * np.exp(-((x + 180) / 62) ** 2) + .22 * S(120, 40, z)
    if rs.random() > den: continue
    if any((x - a) ** 2 / 90 + (z - b) ** 2 / 95 < 1.35 for a, b in P0): continue
    P0.append((x, z)); w, d = rs.uniform(8, 14.5), rs.uniform(8, 12); ry_ = np.arctan2(-x, 260) * .5 + rs.normal(0, .22); house(x, z, w, d, rs.uniform(7, 15) * (1 + .3 * (rs.random() < .15)), ry_); LAMPS.append((x + rs.uniform(-3, 3), float(H(x, z - d / 2 - 4)) + rs.uniform(3.2, 5.5), z - d / 2 - rs.uniform(3.4, 5.4), rs.random()))
for x, z, k in ((138, 236, 1.25), (-172, 210, .95), (38, 150, .8)):                  # bell towers and domes
    y = float(H(x, z)); c = 0xf0cfa4; put(move(bx(11, 46, 11), (0, 21, 0)), c, t=(x, y, z), tone=.05); put(move(bx(13, 1.6, 13), (0, 32, 0)), 0xd8a880, t=(x, y, z)); put(move(bx(13, 1.6, 13), (0, 44.6, 0)), 0xd8a880, t=(x, y, z)); put(move(lathe([(6.2, 0), (6, 3), (4.4, 6.4), (1.6, 8.6), (.5, 10), (.3, 13), (0, 13)], 12), (0, 45, 0)), 0xb86a4a, t=(x, y, z)); [put(move(bx(3.6, 8, .5), (0, q, -5.6)), 0xffb050 if night else 0x5a4060, 4 if night else 0, t=(x, y, z)) for q in (38.5,)]; put(move(bx(26, 17, 20), (14, 8, 6)), c, t=(x, y, z)); put(move(lathe([(9, 0), (8.6, 4), (6, 8.6), (2, 11), (0, 11.5)], 14), (14, 16, 6)), 0xc07a54, t=(x, y, z))
for i in range(560 if night else 260):          # (at night the dark trees between the lit houses make the picture)
    z = 14 + 350 * rs.random(); x = rs.uniform(-300, 300)
    if min((x - a) ** 2 + (z - b) ** 2 for a, b in P0) > 30: (cypress(x, z, rs.uniform(12, 24)) if rs.random() < .5 else blob(x, float(H(x, z)) + 2.6, z, rs.uniform(3.4, 6), [0x4a6a34, 0x5c7a3a, 0x3a5a34, 0xd04a9a][min(3, rs.integers(5) % 4 if rs.random() < .25 else rs.integers(3))]))
for i in range(60): z = 30 + 300 * rs.random(); x = rs.uniform(-280, 280); L = rs.uniform(16, 44); put(move(bx(L, 5.5, 1.6), (0, .6, 0)), [0xb89474, 0xa88468, 0xc8a484][rs.integers(3)], t=(x, float(H(x, z)), z), ry=rs.normal(0, .12))      # terrace walls

v = np.concatenate(V); f = np.concatenate(F); c = np.concatenate(C); e = np.concatenate(E); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new('town'); me.from_pydata([(a, d, b) for a, b, d in v], [], [tuple(int(q) for q in (t[0], t[2], t[1])) for t in f]); at = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); at.data.foreach_set('color', np.concatenate([np.repeat(np.clip(c, 0, 1), 3, 0), np.repeat(e[:, None], 3, 0)], 1).astype(np.float32).ravel()); ob = bpy.data.objects.new('town', me); sc.collection.objects.link(ob)
m = bpy.data.materials.new('m'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); col = N.new('ShaderNodeVertexColor'); col.layer_name = 'col'; d = N.new('ShaderNodeBsdfDiffuse'); em = N.new('ShaderNodeEmission'); add = N.new('ShaderNodeAddShader'); hz = N.new('ShaderNodeEmission'); mx = N.new('ShaderNodeMixShader'); cam = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange'); o = N.new('ShaderNodeOutputMaterial'); pw = N.new('ShaderNodeMath')
K.new(col.outputs['Color'], d.inputs['Color']); K.new(col.outputs['Color'], em.inputs['Color']); K.new(col.outputs['Alpha'], em.inputs['Strength']); K.new(d.outputs[0], add.inputs[0]); K.new(em.outputs[0], add.inputs[1]); mr.inputs['From Min'].default_value = 230; mr.inputs['From Max'].default_value = 1500; K.new(cam.outputs['View Distance'], mr.inputs['Value']); pw.operation = 'POWER'; pw.inputs[1].default_value = .62; K.new(mr.outputs[0], pw.inputs[0]); K.new(pw.outputs[0], mx.inputs[0]); K.new(add.outputs[0], mx.inputs[1]); K.new(hz.outputs[0], mx.inputs[2]); K.new(mx.outputs[0], o.inputs[0])
hz.inputs['Color'].default_value = (*(lin(0x20306a) if night else lin(0xc89ac0)), 1); hz.inputs['Strength'].default_value = .5 if night else 1.0; me.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*(lin(0x3c48b4) if night else lin(0x8f7cf0)), 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8 if night else .46
s = bpy.data.lights.new('sun', 'SUN'); s.color = tuple(lin(0x86a4ff)) if night else tuple(lin(0xffb060)); s.energy = 1.5 if night else 9.0; s.angle = .02; so = bpy.data.objects.new('sun', s); so.rotation_euler = (1.13, 0, -1.12) if not night else (.8, 0, .7); sc.collection.objects.link(so)
if night:      # a lamp in every lane: the walls glow orange from below, as in the user's pictures of the hall
    for i, (lx, ly, lz, u) in enumerate(LAMPS + [(138, float(H(138, 236)) + 30, 226, .9), (138, float(H(138, 236)) + 6, 226, 1), (-172, float(H(-172, 210)) + 26, 200, .9), (-172, float(H(-172, 210)) + 5, 200, 1), (38, float(H(38, 150)) + 6, 140, 1), (38, float(H(38, 150)) + 27, 140, .8)]):
        l = bpy.data.lights.new('l%d' % i, 'POINT'); l.color = tuple(lin([0xffa03c, 0xff8c30, 0xffb450, 0xff8048][i % 4])); l.energy = 1500 * (.25 + 1.2 * u * u) * (1 if lz < 90 else 1.25); l.shadow_soft_size = 1.2; lo_ = bpy.data.objects.new('l%d' % i, l); lo_.location = (lx, lz, ly); sc.collection.objects.link(lo_)
ca = bpy.data.cameras.new('c'); ca.angle = 1.02; ca.clip_end = 3000; co = bpy.data.objects.new('c', ca); co.location = (0, -235, 26); co.rotation_euler = (PI / 2 + .115, 0, 0); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = W, Hh; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out + '.raw.png'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; bpy.ops.render.render(write_still=True)

# the sky: painted
im = np.asarray(Image.open(out + '.raw.png')).astype(float) / 255; a = im[..., 3:]; X, Y = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, Hh)); sr = lambda h: A([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.
def ramp(t, st): t = np.clip(t, 0, 1)[..., None]; o = np.zeros(t.shape[:-1] + (3,)); xs = [q[0] for q in st]; cs = A([sr(q[1]) for q in st]); return np.stack([np.interp(t[..., 0], xs, cs[:, k]) for k in range(3)], -1)
def fbm(x, y, s): o = 0; am = 1; tot = 0; 
def fb(x, y, seed, oc=5):
    o = np.zeros_like(x); am = 1.; tot = 0
    for k in range(oc): q = np.stack([x * 2 ** k, y * 2 ** k, np.full_like(x, seed + k * 3.7)], -1); o += am * noise(q.reshape(-1, 3), 1.0, seed + k).reshape(x.shape); tot += am; am *= .52
    return o / tot
if night:
    sky = ramp(Y, [(0, 0x0a1236), (.35, 0x142a66), (.62, 0x2a4c94), (1, 0x4a62a4)]); st = rs.random((Hh, W)); star = (st > .9982) * rs.random((Hh, W)) * S(.75, .2, Y); sky += star[..., None] * A([.9, .95, 1]); mx_, my = .505, .21; r = np.hypot((X - mx_) * 16 / 7, Y - my); moon = S(.074, .070, r); sky = sky * (1 - moon[..., None]) + moon[..., None] * (A([.93, .97, 1.0]) * (1 - .16 * (fb(X * 34, Y * 15, 4) > .1)[..., None])); sky += (np.exp(-(r / .16) ** 2) * .42 * (1 - moon))[..., None] * A([.45, .62, 1.0]); cl_ = S(.12, .5, fb(X * 7, Y * 9, 11)) * .5; sky = sky * (1 - cl_[..., None]) + cl_[..., None] * (sr(0x3a568e) + np.exp(-(r / .3) ** 2)[..., None] * .35)
else:
    sky = ramp(Y, [(0, 0x5a78d0), (.28, 0x9a92dc), (.5, 0xe0a0c8), (.7, 0xffb8a0), (1, 0xffd8a0)]); sx, sy = .40, .60; r = np.hypot((X - sx) * 2.0, (Y - sy)); sky += np.exp(-(r / .22) ** 2)[..., None] * A([.5, .34, .12]) + np.exp(-(r / .05) ** 2)[..., None] * A([.5, .5, .35]); n1 = fb(X * 6.4, Y * 9.5, 21); d1 = S(.04, .42, n1 + .1 * S(.9, .2, Y)); lit_ = np.clip((n1 - fb(X * 6.4 + .16, Y * 9.5 - .12, 21)) * 2.4 + .45, 0, 1); cc = sr(0xa884c4) * (1 - lit_[..., None]) + sr(0xffd0b0) * lit_[..., None]; sky = sky * (1 - .82 * d1[..., None]) + .82 * d1[..., None] * cc
rgb = im[..., :3] * a + np.clip(sky, 0, 1) * (1 - a)
land = im[..., :3].copy()
from scipy.ndimage import gaussian_filter as gf_
hot = np.clip(im[..., :3] * a - (.62 if night else .97), 0, 1) if night else None                                                   # what is lit glows
if night: rgb = 1 - (1 - np.clip(rgb, 0, 1)) * (1 - np.clip(sum(k * gf_(hot, (r * W / 900, r * W / 900, 0)) for r, k in ((2, .7), (7, 1.3), (18, 1.6))) * A([1.0, .62, .26]), 0, 1))
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(out)
if night:      # ...and the town alone, cut out, for the sky over the roofs (src/look/alley.js)
    gl = np.clip(sum(k * gf_(hot, (r * W / 900, r * W / 900, 0)) for r, k in ((2, .7), (7, 1.3), (18, 1.6))) * A([1.0, .62, .26]), 0, 1); L_ = 1 - (1 - np.clip(land, 0, 1)) * (1 - gl); Image.fromarray((np.clip(np.concatenate([L_, a], -1), 0, 1) * 255).astype(np.uint8)).save(out.replace('.png', '_land.png'))
os.remove(out + '.raw.png'); print(len(f), 'triangles', rgb.shape)
