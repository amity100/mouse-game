"""The kit: the things of the restaurant, modelled with Blender as a library (bpy). A thing = a list of pieces (P); a piece = triangles of one surface, painted corner by corner.
Shapes are made smooth and dense, then cut down to a few irregular facets (Blender's decimate), so that the facets lie as a sculptor would cut them.
y is up, 1 unit = 7 cm, colours are given as 0xrrggbb and kept linear."""
import numpy as np, bpy
from mathutils.bvhtree import BVHTree

KIND = {k: i for i, k in enumerate(['plain', 'stone', 'plaster', 'wood', 'paint', 'copper', 'iron', 'clay', 'cotto', 'cloth', 'sack', 'leaf', 'skin', 'glaze', 'cheese', 'brush'])}
TILE = [8, 13, 26, 9, 12, 5.5, 8, 10, 16, 6, 8, 3, 5, 9, 4.5, 8]
A = np.array; PI = np.pi; TAU = 2 * np.pi


def lin(h):
    if not isinstance(h, (int, np.integer)): return np.asarray(h, float)
    c = A([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mix(a, b, t): return lin(a) + (lin(b) - lin(a)) * np.asarray(t)[..., None]
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def nrm(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _h(i, j, k, s): x = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 53.3) * 43758.5453; return x - np.floor(x)
def noise(p, f=1.0, s=0):
    """smooth noise, -1 .. 1, of points p (n, 3)"""
    q = np.asarray(p, float) * f + 100; i = np.floor(q); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, s) * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return r * 2 - 1
def noise3(p, f=1.0, s=0): return np.stack([noise(p, f, s), noise(p, f, s + 17), noise(p, f, s + 31)], -1)


# ------------------------------------------------------------------------------------------------------------------------- shapes: (v, f)
def join(ms):
    v, f, o = [], [], 0
    for a, b in ms: v.append(a); f.append(np.asarray(b) + o); o += len(a)
    return np.concatenate(v), np.concatenate(f)
def quads(nu, nv, wrap=False, flip=False):
    """the triangles of a grid of (nu, nv) points, u running slowest"""
    q = []; m = nu if wrap else nu - 1
    for i in range(m):
        for j in range(nv - 1):
            a, b, c, d = i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + j + 1, i * nv + j + 1; q += [(a, b, c), (a, c, d)] if (i + j) % 2 else [(a, b, d), (b, c, d)]
    q = A(q); return q[:, ::-1] if flip else q
def resample(pts, n):
    pts = A(pts, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, pts[:, k]) for k in range(pts.shape[1])], -1)
def spline(pts, n):
    """a smooth curve through the points (Catmull-Rom), n samples evenly along it"""
    P = A(pts, float); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, 12, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return resample(o + [P[-1]], n)
def lathe(prof, seg=48, fine=None, wob=None):
    """a turned shape: prof = [(radius, y) ...], from the bottom outside to the top outside (then down inside, if it is hollow). fine: that many steps along the profile"""
    p = resample(prof, fine) if fine else A(prof, float); a = np.arange(seg) / seg * TAU; r = np.maximum(p[:, 0], 0)
    v = np.stack([np.outer(np.sin(a), r), np.tile(p[:, 1], (seg, 1)), np.outer(np.cos(a), r)], -1).reshape(-1, 3); f = quads(seg, len(p), wrap=True); return weld(v, f)
def panels(prof, seg, amp=0.0, seed=0):
    """a turned shape beaten out of upright panels: clean facets, every corner a hair out of true"""
    v, f = lathe(prof, seg); rs = np.random.default_rng(seed); k = 1 + amp * (rs.random(len(v)) * 2 - 1) / np.maximum(np.hypot(v[:, 0], v[:, 2]), .5); return v * np.stack([k, np.ones(len(v)), k], -1), f
def ring(r, y, w, seg=24, sides=4):
    """a hoop round the y axis, without a seam"""
    a = np.arange(seg) / seg * TAU; b = np.linspace(0, TAU, sides + 1) + PI / 4; q = r + w * np.cos(b); return weld(np.stack([np.outer(np.sin(a), q), np.tile(y + w * np.sin(b), (seg, 1)), np.outer(np.cos(a), q)], -1).reshape(-1, 3), quads(seg, sides + 1, wrap=True))
def ball(r=1.0, s=(1, 1, 1), seg=28): return lathe([(np.sin(t) * r, -np.cos(t) * r) for t in np.linspace(0, PI, seg // 2 + 1)], seg)[0] * A(s), lathe([(np.sin(t) * r, -np.cos(t) * r) for t in np.linspace(0, PI, seg // 2 + 1)], seg)[1]
def weld(v, f, eps=1e-5):
    """joins corners that lie on the same spot and drops what has no area"""
    k = np.round(v / eps).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]; v = v[i]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); return v, f[ok]
def frames(P):
    """along a path: tangents and two sides that do not twist (a path that comes back to its start closes without a seam)"""
    T = np.gradient(P, axis=0)
    if len(P) > 3 and np.linalg.norm(P[0] - P[-1]) < 1e-6: T[0] = T[-1] = P[1] - P[-2]
    T = nrm(T); u = np.cross(T[0], [0, 1, 0]); u = u if np.linalg.norm(u) > .2 else np.cross(T[0], [1, 0, 0]); U = [nrm(u)]
    for i in range(1, len(P)): w = U[-1] - T[i] * (U[-1] @ T[i]); U.append(nrm(w))
    U = A(U); return T, U, np.cross(T, U)
def tube(P, r, seg=10, close=True, flat=1.0, side=None):
    """a rod along the points P; r: radius (one, or one per point); flat: squashed to a band across `side`"""
    P = A(P, float); r = np.broadcast_to(np.asarray(r, float), (len(P),)); T, U, W = frames(P)
    if side is not None: U = nrm(np.asarray(side, float) - T * (T @ np.asarray(side, float))[:, None]); W = np.cross(T, U)
    a = np.arange(seg) / seg * TAU; v = P[:, None] + (np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * W[:, None] * flat) * r[:, None, None]; f = quads(len(P), seg + 1); f = np.where(f % (seg + 1) == seg, f - seg, f); f = f // (seg + 1) * seg + f % (seg + 1); v = v.reshape(-1, 3)
    if close:
        n = len(v); v = np.concatenate([v, P[:1], P[-1:]]); m = (len(P) - 1) * seg; f = np.concatenate([f, [(n, (i + 1) % seg, i) for i in range(seg)], [(n + 1, m + i, m + (i + 1) % seg) for i in range(seg)]])
    f = f[:, ::-1]; return fix(v, f) if close else (v, f)
def box(w, h, d, bev=.0, div=1):
    """a box round the origin; bev: its edges are cut; div: dense enough to be bent"""
    x, y, z = w / 2, h / 2, d / 2
    if not bev and div == 1:
        v = A([(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], float); f = A([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]); return fix(v, f)
    n = [max(2, int(np.ceil(q / max(max(w, h, d) / (8 * div), 1e-3))) + 1) for q in (w, h, d)]; S = []
    for ax in range(3):
        u, vv = [k for k in range(3) if k != ax]; gu = np.linspace(-1, 1, n[u]); gv = np.linspace(-1, 1, n[vv]); hx = A([x, y, z])
        def g(q, b, k): return np.clip(q * (hx[k]), -hx[k] + b, hx[k] - b)
        for s in (-1, 1): p = np.zeros((n[u], n[vv], 3)); p[..., u] = (gu * hx[u])[:, None]; p[..., vv] = (gv * hx[vv])[None]; p[..., ax] = s * hx[ax]; S.append((p.reshape(-1, 3), quads(n[u], n[vv])))
    v, f = weld(*join(S)); v, f = fix(v, f)
    if bev: c = np.clip(v, -A([x, y, z]) + bev, A([x, y, z]) - bev); d_ = v - c; v = c + nrm(d_) * bev * (np.linalg.norm(d_, axis=1) > 1e-9)[:, None] * np.minimum(1, np.linalg.norm(d_, axis=1) / bev)[:, None]
    return v, f
def fix(v, f):
    """a closed lump: all faces look outwards"""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; ob = _mesh(v, f); import bmesh; bm = bmesh.new(); bm.from_mesh(ob); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); f = A([[q.index for q in t.verts] for t in bm.faces]); bm.free(); bpy.data.meshes.remove(ob); return v, f
def move(m, t=(0, 0, 0), r=(0, 0, 0), s=1.0): v, f = m; return rot(v * np.asarray(s, float), r) + A(t, float), (f if np.prod(np.sign(np.broadcast_to(np.asarray(s, float), 3))) > 0 else f[:, ::-1])
def rot(v, r):
    """turned about x, then y, then z (radians)"""
    x, y, z = r; cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z); X = A([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = A([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = A([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return np.asarray(v, float) @ (Z @ Y @ X).T
def aim(v, d, up=(0, 0, 1)):
    """y of the shape turned to the direction d"""
    d = nrm(d); x = np.cross(d, up); x = nrm(x if np.linalg.norm(x) > .05 else np.cross(d, [1, 0, 0])); z = np.cross(x, d); return np.asarray(v, float) @ np.stack([x, d, z])


# ------------------------------------------------------------------------------------------------------------------------- Blender's part
def _mesh(v, f): me = bpy.data.meshes.new('k'); me.from_pydata([tuple(p) for p in np.asarray(v, float)], [], [tuple(int(i) for i in t) for t in f]); me.update(); return me
def _apply(v, f, mods):
    me = _mesh(v, f); ob = bpy.data.objects.new('k', me); bpy.context.scene.collection.objects.link(ob)
    for ty, o in mods:
        m = ob.modifiers.new('m', ty)
        for k, x in o.items(): setattr(m, k, x)
    dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); F = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', F); e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return V.reshape(-1, 3), F.reshape(-1, 3)
def cut(m, n, amp=0.0, f=1.0, seed=0, fine=0):
    """down to n irregular facets. amp, f: the surface is first uneven by so much, in lumps of 1/f units"""
    v, t = m
    if fine: v, t = _apply(v, t, [('SUBSURF', dict(levels=fine, subdivision_type='SIMPLE'))])
    if amp: v = v + noise3(v, f, seed) * amp
    if len(t) > n: v, t = _apply(v, t, [('DECIMATE', dict(ratio=n / len(t), use_collapse_triangulate=True))])
    return weld(v, t)
def cloth(m, thick): return _apply(*m, [('SOLIDIFY', dict(thickness=thick, offset=0))])
def boolean(a, b, op='DIFFERENCE'):
    mb = _mesh(*b); ob = bpy.data.objects.new('b', mb); bpy.context.scene.collection.objects.link(ob); r = _apply(*a, [('BOOLEAN', dict(object=ob, operation=op, solver='EXACT'))]); bpy.data.objects.remove(ob); bpy.data.meshes.remove(mb); return r


# ------------------------------------------------------------------------------------------------------------------------- pieces and paint
class P:
    """triangles of one surface. c, c2: colour (c2 at the top); tone: how much the facets differ; soft: how much the colour wanders inside them; r, m, e: rough, metal, glow;
    uv: 'box' (each facet from the side it faces), 'round' (round the y axis), 'up' (box, the grain upright), 'x' / 'z' (box, the grain along x / z) or an array (n tris, 3, 2) in pictures; tag: a name whoever uses it can recolour"""
    def __init__(s, m, mat, c, c2=None, tone=.1, soft=.10, hue=1.0, r=.8, metal=0.0, e=0.0, uv='box', tile=1.0, tag='', ao=1.0, col=None, seed=0, grad=(0, 1), two=False, flat=False):
        s.v, s.f = np.asarray(m[0], float), np.asarray(m[1], int); s.mat, s.c, s.c2, s.tone, s.soft, s.hue, s.r, s.metal, s.e, s.uv, s.tile, s.tag, s.ao, s.col, s.seed, s.grad, s.two, s.flat = mat, c, c2, tone, soft, hue, r, metal, e, uv, tile, tag, ao, col, seed, grad, two, flat
def placed(ps, t=(0, 0, 0), r=(0, 0, 0), s=1.0):
    """the pieces again, somewhere else"""
    o = []
    for p in ps: q = P.__new__(P); q.__dict__.update(p.__dict__); q.v, q.f = move((p.v, p.f), t, r, s); o.append(q)
    return o


def uvs(p, rng):
    v = p.v[p.f]; T = TILE[KIND[p.mat]] * p.tile; n = np.abs(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]))
    if not isinstance(p.uv, str): return np.asarray(p.uv, float)
    if p.uv == 'round':
        a = np.arctan2(v[..., 0], v[..., 2]) / TAU; a = a - np.round(a - a[:, :1]); r = np.percentile(np.hypot(p.v[:, 0], p.v[:, 2]), 80); k = r * TAU / T; k = max(1, round(k)) if k > .75 else k; flat = n[:, 1] > 2.5 * (n[:, 0] + n[:, 2]); u = np.stack([a * k, v[..., 1] / T], -1)
        u[flat] = np.stack([v[..., 0], v[..., 2]], -1)[flat] / T; return grainy(p, u)
    X = (n[:, 0] >= n[:, 1]) & (n[:, 0] >= n[:, 2]); Y = ~X & (n[:, 1] >= n[:, 2]); u = np.stack([v[..., 0], v[..., 1]], -1); u[X] = np.stack([v[..., 2], v[..., 1]], -1)[X]; u[Y] = np.stack([v[..., 0], v[..., 2]], -1)[Y]
    if p.uv == 'up': u[~Y] = u[~Y][..., ::-1]
    if p.uv == 'z': u[Y] = u[Y][..., ::-1]
    return u / T + rng.random(2)
def grainy(p, u): return u[..., ::-1] if p.mat in ('wood', 'paint') else u


def dirs(n): i = np.arange(n) + .5; z = 1 - i / n; a = i * 2.39996; r = np.sqrt(1 - z * z); return np.stack([r * np.cos(a), r * np.sin(a), z], -1)
def bake(pieces, rays=26, reach=3.0, ground=True, seed=1):
    """paints the pieces: per piece the corners' positions (n, 3, 3), colours (n, 3, 3), places on the picture (n, 3, 2)"""
    rng = np.random.default_rng(seed); V, F = join([(p.v, p.f) for p in pieces]); tree = BVHTree.FromPolygons([tuple(q) for q in V], [tuple(int(i) for i in t) for t in F]); D = dirs(rays); out = []; y0 = V[:, 1].min()
    for k, p in enumerate(pieces):
        t = p.v[p.f]; n = nrm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])); m = len(t); c = np.broadcast_to(lin(p.c), (m, 3, 3)).copy() if p.col is None else np.asarray(p.col, float).copy()
        if p.c2 is not None: y = t[..., 1]; lo, hi = p.v[:, 1].min(), p.v[:, 1].max(); q = ss(p.grad[0], p.grad[1], (y - lo) / max(hi - lo, 1e-6)); c = c + (lin(p.c2) - lin(p.c)) * q[..., None]
        r1, r2 = rng.random(m), rng.random(m)
        if p.flat: k8 = np.round(np.concatenate([n * 5, (n * t.mean(1)).sum(1, keepdims=True) * 2.5], 1)).astype(int); _, g8 = np.unique(k8, axis=0, return_inverse=True); g8 = g8.reshape(-1); r1, r2 = r1[g8], r2[g8]      # (flat: the two halves of a panel share one tone)
        a = 1 + p.tone * (r1 * 2 - 1); w = p.tone * .6 * p.hue * (r2 * 2 - 1); c *= np.stack([a * (1 + w), a, a * (1 - w)], -1)[:, None]
        ext = max((p.v.max(0) - p.v.min(0)).max(), .1); c *= (1 + p.soft * noise(t.reshape(-1, 3), 3.2 / ext, 5 + k).reshape(m, 3))[..., None]
        if p.ao and rays:                                                                 # how much of the open each corner sees
            occ = np.zeros((m, 3)); B = np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); B = nrm(B); C = np.cross(n, B); mid = t.mean(1)
            for i in range(m):
                Rd = B[i] * D[:, 0:1] + C[i] * D[:, 1:2] + n[i] * D[:, 2:3]
                for j in range(3):
                    o = t[i, j] * .88 + mid[i] * .12 + n[i] * .012 * ext; h = 0
                    for d in Rd:
                        hit = tree.ray_cast(o, d, reach)
                        if hit[0] is not None: h += 1 - .75 * (hit[3] / reach)
                        elif ground and d[1] < 0 and (o[1] - y0) < -d[1] * reach * .6: h += .55
                    occ[i, j] = h / rays
            q = np.clip(1 - occ * 1.05 * p.ao, .2, 1); c *= np.stack([q ** 1.15, q, q ** .82], -1)
        out.append((t, np.clip(c, 0, 4), uvs(p, rng)))
    return out
