"""What sits on the face: brows, lashes, moustache and beard shells, teeth. Every part is built on a finished Head and is BOUND to the skin
(each of its vertices knows a skin triangle and its place over it), so it takes part in every expression."""
import numpy as np
import bpy  # noqa: F401  (brings mathutils along)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import mh
from head import NB, LM, topo, smooth, nrm, ry


class Skin:
    """the calm skin of a head (game head-space) as something to shoot rays at and to bind to"""
    def __init__(s, h, v=None):
        T = topo(); q = mh.group('body'); sock = np.zeros(NB, bool); sock[T['socket']] = True
        s.h = h; s.v = h.to_head(h.neutral if v is None else v)[:NB]; f = q[~sock[q].any(1)]; c = s.v[f].mean(1); s.f = mh.tris(f[c[:, 1] > -4.5]); s.bvh = BVHTree.FromPolygons(s.v.tolist(), s.f.tolist())
        s.fn = nrm(np.cross(s.v[s.f[:, 1]] - s.v[s.f[:, 0]], s.v[s.f[:, 2]] - s.v[s.f[:, 0]])); s.n = np.zeros_like(s.v)
        for k in range(3): np.add.at(s.n, s.f[:, k], s.fn)
        s.n = nrm(s.n)

    def ray(s, o, d, far=20):
        """first hit from o along d -> (point, normal) or None"""
        p, n, i, _ = s.bvh.ray_cast(Vector(o), Vector(d), far); return None if p is None else (np.array(p), np.array(n))

    def shoot_in(s, o, d, far=20):
        """the outermost hit along direction d seen from o: a ray from outside"""
        o = np.asarray(o, float); d = nrm(np.asarray(d, float)); return s.ray(o + d * far, -d, far)

    def bind(s, P):
        """-> (n,3) skin vertices, (n,3) barycentric weights of the nearest skin point"""
        I = np.zeros((len(P), 3), int); B = np.zeros((len(P), 3))
        for k, p in enumerate(P):
            q, n, i, _ = s.bvh.find_nearest(Vector(p)); t = s.f[i]; a, b, c = s.v[t]; q = np.array(q); v0, v1, v2 = b - a, c - a, q - a
            d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; den = d00 * d11 - d01 * d01
            if abs(den) < 1e-14: w = (1, 0, 0)
            else: v = (d11 * d20 - d01 * d21) / den; w_ = (d00 * d21 - d01 * d20) / den; w = (1 - v - w_, v, w_)
            I[k] = t; B[k] = np.clip(w, 0, 1)
        return I, B / B.sum(1, keepdims=True)


def tube(path, nor, w, t, sides=5, up=1.0, down=0.35, close=True):
    """a chunky strip along a path: width w (across), thickness t (along nor); cross section a flattened polygon, its back down against
    the skin. path (n,3), nor (n,3), w, t (n,). -> v, f (closed, outward)"""
    path = np.asarray(path, float); n = len(path); tan = nrm(np.gradient(path, axis=0)); nor = nrm(nor - (nor * tan).sum(1, keepdims=True) * tan); side = np.cross(tan, nor)
    if sides == 5: prof = np.array([(-1, 0), (-0.55, 0.85), (0.35, 1.0), (1, 0.1), (0.0, -down)])
    elif sides == 4: prof = np.array([(-1, 0), (0, 1), (1, 0), (0, -down)])
    elif sides == 6: prof = np.array([(-1, 0), (-0.62, 0.8), (0.1, 1.05), (0.75, 0.7), (1, -0.05), (0.0, -down)])
    else: a = np.linspace(np.pi, -np.pi, sides, endpoint=False); prof = np.stack([np.cos(a), np.where(np.sin(a) > 0, np.sin(a), np.sin(a) * down)], 1)
    v = (path[:, None] + side[:, None] * (prof[:, 0][None, :, None] * np.asarray(w)[:, None, None]) + nor[:, None] * (prof[:, 1][None, :, None] * np.asarray(t)[:, None, None])).reshape(-1, 3); m = len(prof); f = []
    for i in range(n - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; f += [(a, b, b + m), (a, b + m, a + m)]
    if close:
        for i, s in ((0, 1), (n - 1, -1)):
            for j in range(1, m - 1): t3 = (i * m, i * m + j + 1, i * m + j); f.append(t3 if s > 0 else t3[::-1])
    f = np.array(f); 
    # outward: compare with the direction from the path
    c = v[f].mean(1); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); d = np.linalg.norm(c[:, None] - path[None], axis=2).argmin(1); out = ((c - path[d]) * fn).sum() < 0
    return v, f[:, ::-1] if out else f


def curve(P, n, k=0.5):
    """n points on a Catmull-Rom curve through P (rows may carry extra columns: width, height ...)"""
    P = np.asarray(P, float); m = len(P); t = np.linspace(0, m - 1, n); i = np.minimum(t.astype(int), m - 2); u = (t - i)[:, None]; g = lambda j: P[np.clip(j, 0, m - 1)]
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); a = np.where((i == 0)[:, None], 2 * b - c, a); d = np.where((i == m - 2)[:, None], 2 * c - b, d)
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))


def brow(skin, pts, n=8, w=0.14, t=0.10, sides=5, stand=0.02):
    """pts: rows (azimuth, elevation, width factor, thickness factor) seen from the left eyeball, from the nose outwards"""
    h = skin.h; E = h.eyes[0]['pos']; c = curve(pts, n * 3); P, N = [], []
    for a, e, *_ in c:
        a, e = np.radians(a), np.radians(e); d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); q = skin.shoot_in(E, d, 6); P.append(q[0]); N.append(q[1])
    P, N = np.array(P), np.array(N); P0 = P.copy()
    for _ in range(12):                                                                     # a brow bridges the dents of the skin
        P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25; N[1:-1] = N[1:-1] * 0.5 + (N[:-2] + N[2:]) * 0.25
    N = nrm(nrm(N) + [0, 0.1, 0.45]); out = nrm(P - E); under = ((P0 - P) * out).sum(1); P = P + out * (np.maximum(0, under) + stand)[:, None]; i = np.linspace(0, len(P) - 1, n).round().astype(int)
    return tube(P[i], N[i], c[i, 2] * w, c[i, 3] * t, sides)


def brushed(skin, pts, w=.14, t=.10, k=1.0, bushy=0.0, sides=5):
    """a brow the way a painter sees it. -> (near, middle), lists of (v, f), the long lock first (5 or 4 corners round, the others 4).
    One long lock, soft and narrow at the nose, full over the pupil, running out to a point; short hairs that stand up at its inner end; wisps that leave its upper edge outwards. k: how full; bushy: an old man's, the wisps longer"""
    c = curve(np.array(pts, float), 41); u = np.linspace(0, 1, 41); E = skin.h.eyes[0]['pos']; a, e = np.radians(c[16, 0]), np.radians(c[16, 1]); q = skin.shoot_in(E, np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]), 6)
    g0 = np.degrees(w / np.linalg.norm(q[0] - E)); g = g0 * k; c[:, 1] -= (g0 - g) * .62; A = lambda x: np.interp(x, u, c[:, 0]); B = lambda x: np.interp(x, u, c[:, 1]); wide = w * k; th = t * (.45 + .40 * k)
    full = np.interp(u, [0, .06, .22, .48, .76, 1], [.44, .70, 1.0, .98, .56, .05]); high = np.interp(u, [0, .15, .45, .8, 1], [.40, .85, 1, .55, .10])
    main = lambda n, s: brow(skin, np.stack([c[:, 0], c[:, 1], full, high], 1), n=n, w=wide, t=th, sides=s)
    wisp = lambda rows, n: brow(skin, rows, n=n, w=wide, t=th, sides=4, stand=.035); L = 1 + .5 * bushy
    up = lambda n: wisp([(A(0) + .15 * g, B(0) - .45 * g, .30, .5), (A(.05) + .35 * g, B(.05) + .30 * g, .42, .75), (A(.14) + .85 * g, B(.14) + .95 * g, .06, .15)], n)
    near = [main(9, sides), up(4), wisp([(A(.10), B(.10) + .05 * g, .32, .6), (A(.16) + .35 * g, B(.16) + .66 * g, .34, .75), (A(.27) + .8 * g, B(.27) + 1.12 * g * L, .05, .15)], 4)]
    for x in ((.30, .56) if not bushy else (.26, .44, .62)): near.append(wisp([(A(x), B(x) + .30 * g, .34, .6), (A(x + .14), B(x + .14) + .86 * g, .30, .65), (A(min(1, x + .30 * L)), B(min(1, x + .30 * L)) + 1.30 * g * L, .04, .12)], 4))
    near.append(wisp([(A(.66), B(.66) - .22 * g, .34, .5), (A(.86), B(.86) - .42 * g, .24, .4), (A(1) + .4 * g, B(1) - .75 * g, .04, .10)], 4))
    return near, [main(6, 4), up(3)]


def lashes(h, st=None, size=1.0, wing=1.0, n=9, thick=1.0, a0=0.0, a1=0.985, skin=None):
    """the dark line of the upper lid with its wing, for one eye state (st: kwargs of Head.rim); left eye, head-space.
    A ridge that lies on the front of the lid's edge: thickest above the outer third, running out into a wing"""
    e = h.eye; az, el = h.rim(**(st or {})); i1 = h.rim_i1; a = h.rim_a[:i1 + 1]; R = ry(np.radians(e['yaw'])); r = h.r1 * h.S; E = h.eyes[0]['pos']; th = e['lid'] * h.r1 / 0.2 * h.S
    u = np.linspace(a0, a1, n); o = np.argsort(a); A = np.interp(u, a[o], az[:i1 + 1][o]); L = np.interp(u, a[o], el[:i1 + 1][o]); dg = np.radians
    P = lambda az, el, rr: (np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1) * np.asarray(rr)[..., None]) @ R.T + E
    if wing: A = np.concatenate([[A[0] + dg(17 * wing)], A]); L = np.concatenate([[L[0] + dg(9 * wing)], L]); u = np.concatenate([[-0.15], u])
    k = np.interp(u, [-0.15, 0.0, 0.25, 0.6, 0.9, 1.0], [0.05, 0.8, 1.0, 0.75, 0.4, 0.15]) * size
    lo = P(A, L - dg(1.5), np.full(len(A), r + th * 0.25)); fr = P(A + dg(2.5) * k, L + dg(3.0) * k, r + th * (1.0 + 1.5 * thick * k)); up = P(A, L + dg(8.0) * k + dg(0.8), np.full(len(A), r + th * 1.02))
    v = np.stack([lo, fr, up], 1).reshape(-1, 3); m = 3; f = []
    if skin is not None and wing:                                                             # the wing lies on the skin beside the eye
        for i in range(9):
            d = nrm(v[i] - E); q = skin.shoot_in(E, d, 6); g = np.linalg.norm(v[i] - E); s_ = 0 if q is None else np.linalg.norm(q[0] - E); v[i] = v[i] if s_ < r * 0.9 else E + d * max(g, s_ + th * (0.0, 0.9, 0.25)[i % 3] * (0.4 if i < 3 else 1))
    for i in range(len(A) - 1):
        for j in range(3): p, q = i * m + j, i * m + (j + 1) % m; f += [(p, q, q + m), (p, q + m, p + m)]
    f += [(0, 2, 1), ((len(A) - 1) * m, (len(A) - 1) * m + 1, (len(A) - 1) * m + 2)]; f = np.array(f)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); c = v[f].mean(1); ctr = v.reshape(-1, 3, 3).mean(1); d = np.linalg.norm(c[:, None] - ctr[None], axis=2).argmin(1)
    return v, (f[:, ::-1] if ((c - ctr[d]) * fn).sum() < 0 else f)


def mirrored(v, f): return np.concatenate([v, v * [-1, 1, 1]]), np.concatenate([f, f[:, ::-1] + len(v)])
