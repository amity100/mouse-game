"""art.py <out.webp> <town picture> [samples]: the three paintings on the walls of the dining hall, side by side (320 x 384 each): the town at dusk, a still life with lemons, cypresses by the sea.
The still life is the kit's own things, rendered in Blender; then all three are brushed over."""
import sys, os, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, cv2, numpy as np
from PIL import Image
from lib import *
out, town = sys.argv[1:3]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 40; cache = os.environ.get('KIT_CACHE', '/tmp/kitcache'); W, H = 320, 384
def scene(tris, cols, sun, world, cam, at, ang, name):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; v = np.concatenate(tris).reshape(-1, 3); c = np.concatenate(cols).reshape(-1, 3); n = len(v) // 3
    me = bpy.data.meshes.new('m'); me.from_pydata([(a, -d, b) for a, b, d in v], [], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(n)]); at_ = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); at_.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).ravel())
    m = bpy.data.materials.new('m'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); q = N.new('ShaderNodeVertexColor'); q.layer_name = 'col'; d = N.new('ShaderNodeBsdfDiffuse'); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .3; mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .09; o = N.new('ShaderNodeOutputMaterial')
    K.new(q.outputs[0], d.inputs[0]); K.new(d.outputs[0], mx.inputs[1]); K.new(g.outputs[0], mx.inputs[2]); K.new(mx.outputs[0], o.inputs[0]); me.materials.append(m); ob = bpy.data.objects.new('m', me); sc.collection.objects.link(ob)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*lin(world[0]), 1); w.node_tree.nodes['Background'].inputs[1].default_value = world[1]
    s = bpy.data.lights.new('s', 'SUN'); s.color = tuple(lin(sun[0])); s.energy = sun[1]; s.angle = .12; so = bpy.data.objects.new('s', s); so.rotation_euler = sun[2]; sc.collection.objects.link(so)
    ca = bpy.data.cameras.new('c'); ca.angle = ang; ca.clip_end = 4000; co = bpy.data.objects.new('c', ca); co.location = (cam[0], -cam[2], cam[1]); from mathutils import Vector; co.rotation_euler = (Vector((at[0], -at[2], at[1])) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out + f'.{name}.png'; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(sc.render.filepath).convert('RGB')).astype(np.float32) / 255
T, C = [], []
def put(name, p, ry=0.0, s=1.0):
    for q in pickle.load(open(f'{cache}/{name}.pkl', 'rb')): a = q['pos'].reshape(-1, 3) * s; T.append(rot(a, (0, ry, 0)) + A(p, float)); C.append(q['col'].reshape(-1, 3))
def add(m, c, c2=None, p=(0, 0, 0)):
    v = np.asarray(m[0], float) + A(p, float); t = v[m[1]]; T.append(t.reshape(-1, 3)); y = t[..., 1]; k = (y - y.min()) / max(np.ptp(y), 1e-6); C.append((lin(c) + (lin(c2 if c2 is not None else c) - lin(c)) * k[..., None]).reshape(-1, 3) * (1 + .08 * np.repeat(np.random.default_rng(len(T)).uniform(-1, 1, (len(t), 1)), 3, 0)))
# 1: lemons, a jug, wine, grapes and bread on a dark table
add(box(40, 2, 16), 0x4a2a1a, 0x7a4a2c, (0, -1, 0)); add(box(60, 40, 1), 0x2a1c1a, 0x4a3026, (0, 18, -9)); put('jug', (-3.2, 0, -1.5), .5, 1.5); put('wine', (1.2, 0, -2.6), .4, 1.25); put('gingham', (4.6, .05, 1.2), .4, .55); put('bread', (4.2, 0, -.6), .7, .8); put('grapes', (-.2, 0, 1.6), 2.2, 1.0)
for x, z, r in ((-4.6, 2.2, .3), (-3.0, 2.9, 1.4), (-5.6, .8, 2.2), (2.6, 2.6, .9)): put('lemon', (x, .6, z), r, .95)
still = scene(T, C, (0xffc880, 5.2, (.75, -.75, 0)), (0x6a5a8a, .32), (0, 6.2, 21), (-.4, 3.0, 0), .62, 'still')
# 2: a road of cypresses down to the sea, the low sun
T, C = [], []; gx, gz = np.meshgrid(np.linspace(-90, 90, 60), np.linspace(-130, 20, 60), indexing='ij'); hh = lambda x, z: 7 * np.exp(-((x + 42) / 26) ** 2) * np.exp(-((z + 50) / 34) ** 2) * 2.2 + 5 * np.exp(-((x - 44) / 22) ** 2) * np.exp(-((z + 34) / 26) ** 2) * 2 + .05 * z * 0
g = np.stack([gx, hh(gx, gz) + .5 * noise(np.stack([gx, 0 * gx, gz], -1).reshape(-1, 3), .12, 1).reshape(gx.shape), gz], -1).reshape(-1, 3); q = quads(60, 60); n = np.cross(g[q[0][1]] - g[q[0][0]], g[q[0][2]] - g[q[0][0]]); q = q if n[1] > 0 else q[:, ::-1]; mid = g[q].mean(1); path = np.abs(mid[:, 0] - 9 * np.sin(mid[:, 2] * .045)) < 3.2; add((g, q[~path]), 0x9a7a34, 0xc89a48); add((g, q[path]), 0xe0b888, 0xf0cfa0)
rs = np.random.default_rng(3)
for i in range(26): z = -112 + 118 * i / 26; s_ = 1 if i % 2 else -1; x = 9 * np.sin(z * .045) + s_ * rs.uniform(5.5, 8.5); h = rs.uniform(9, 15); add(lathe([(0, 0), (h * .10, h * .08), (h * .13, h * .3), (h * .08, h * .66), (0, h)], 9), 0x1e3420, 0x4a5a2c, (x, hh(x, z), z))
for x, z, w, h in ((-30, -58, 11, 8), (-41, -60, 8, 12), (38, -40, 10, 7)): y = float(hh(x, z)) - 1; add(box(w, h, 8), 0xd89a68, 0xf0c490, (x, y + h / 2, z)); add((A([(-w / 2 - 1, 0, -5), (w / 2 + 1, 0, -5), (w / 2 + 1, 0, 5), (-w / 2 - 1, 0, 5), (0, 3, -5), (0, 3, 5)], float), A([(0, 5, 4), (0, 3, 5), (1, 4, 5), (1, 5, 2), (3, 2, 5), (0, 4, 1)])), 0x9a4a30, 0xc06a44, (x, y + h, z))
add((A([(-900, 0, -900), (900, 0, -900), (900, 0, -128), (-900, 0, -128)], float), A([(0, 2, 1), (0, 3, 2)])), 0x4a6a9a, None, (0, -1.4, 0))
sea = scene(T, C, (0xffb060, 6.0, (1.15, .55, 0)), (0xb088c0, .75), (3, 13, 34), (0, 7.5, -60), .72, 'sea'); yy = np.linspace(0, 1, H)[:, None, None]; sr = lambda h: A([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255; sky = np.where(yy < .36, sr(0x6a6ab0) + (sr(0xf0b080) - sr(0x6a6ab0)) * (yy / .36) ** 1.4, sr(0xffd090)); base = sr(0xb088c0); msk = cv2.GaussianBlur((np.abs(sea - cv2.blur(sea[:14, :14], (3, 3)).mean((0, 1))).max(2) < .045).astype(np.float32), (0, 0), .8)[..., None] * (yy < .47); sea = sea * (1 - msk) + sky * msk
t = np.asarray(Image.open(town).convert('RGB')).astype(np.float32) / 255; h, w = t.shape[:2]; cw = int(h * .8 * W / H); x0 = int(w * .56); t = cv2.resize(t[int(h * .12):int(h * .92), x0:x0 + cw], (W, H), interpolation=cv2.INTER_AREA)
def brushed(im, seed):
    """a canvas: the colours pushed about in short strokes, a little varnish"""
    r = np.random.default_rng(seed); a = im.copy(); u8 = lambda q: np.clip(q * 255, 0, 255).astype(np.uint8); a = cv2.medianBlur(u8(a), 5).astype(np.float32) / 255; gy = cv2.cvtColor(u8(cv2.GaussianBlur(im, (0, 0), 5)), cv2.COLOR_RGB2GRAY).astype(np.float32); an = np.arctan2(cv2.Sobel(gy, cv2.CV_32F, 0, 1), cv2.Sobel(gy, cv2.CV_32F, 1, 0)) + PI / 2; o = a.copy()
    for k in range(5200):
        x, y = r.integers(W), r.integers(H); q = float(an[y, x]) + r.normal(0, .3); L = r.uniform(5, 13); d = A([np.cos(q), np.sin(q)]) * L / 2; c = a[y, x] * (1 + r.normal(0, .06)); cv2.line(o, (int(x - d[0]), int(y - d[1])), (int(x + d[0]), int(y + d[1])), [float(v) for v in c], int(r.integers(2, 5)), cv2.LINE_AA)
    return np.clip((o * .72 + im * .28) * [1.04, .99, .88], 0, 1)
A3 = np.concatenate([brushed(t, 1), brushed(still, 2), brushed(sea, 3)], 1); Image.fromarray((A3 * 255).astype(np.uint8)).save(out, quality=82, method=5); print(out, os.path.getsize(out) // 1024, 'kB')
