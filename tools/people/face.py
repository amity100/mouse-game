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
    near = [main(9, sides), wisp([(A(.03), B(.03) - .10 * g, .28, .5), (A(.13), B(.13) + .36 * g, .40, .72), (A(.29), B(.29) + .78 * g, .05, .15)], 4), wisp([(A(.12), B(.12) + .05 * g, .32, .6), (A(.24), B(.24) + .52 * g, .34, .75), (A(.42), B(.42) + .84 * g * L, .05, .15)], 4)]
    for x in ((.32, .56) if not bushy else (.28, .46, .62)): near.append(wisp([(A(x), B(x) + .25 * g, .34, .6), (A(x + .15), B(x + .15) + .64 * g, .30, .65), (A(min(1, x + .34 * L)), B(min(1, x + .34 * L)) + .92 * g * L, .04, .12)], 4))
    near.append(wisp([(A(.66), B(.66) - .22 * g, .34, .5), (A(.86), B(.86) - .42 * g, .24, .4), (A(1) + .4 * g, B(1) - .75 * g, .04, .10)], 4))
    return near, [main(8, 4)]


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


def wrinkles(p, glab=0, fold=0, crow=0, bag=0, wing=0, front=0, chin=0, end=1.0, coarse=False):
    """the few dark lines a painter puts on a face, thin and tapered, lying on the skin (art/targets/p3): glab: upright between the brows; fold: from the wing of the nose past the corner of the mouth; crow: from the outer corner of the eye;
    bag: under the eye; wing: round the wing of the nose; front: across the forehead; chin: under the lower lip. Each number: how strong (0: not there); end: how far down the fold goes (a moustache hides the rest). coarse: the few that are still seen across the room. -> v, f of the left half and the middle"""
    sk, h = p.sk, p.h; E = np.asarray(h.eyes[0]['pos'], float); r = h.eyes[0]['r']; L = {k: sk.v[i] for k, i in LM.items()}; V, F = [], []; mo = (L['stomU'] + L['stomL']) / 2; k = lambda c: max(3, len(c) + (0 if coarse else 2))
    lip = sk.v[:, :][(np.abs(sk.v[:, 1] - mo[1]) < .25) & (hm()['lipv'] > 1)]; mw = float(np.abs(lip[:, 0]).max()) if len(lip) else .5
    z = lambda x, y: (lambda q: q[0][2] if q else -9)(sk.ray([x, y, 6], [0, 0, -1], 12)); xs = np.linspace(.08, .9, 42); zs = np.array([z(x, L['nosetip'][1] + .10) for x in xs]); d = np.gradient(zs, xs); steep = np.where(d < -.9)[0]; steep = steep[xs[steep] < .62]; nw = float(xs[steep[-1]]) if len(steep) else .30
    def ribbon(P, N, w):
        P, N = np.array(P), nrm(np.array(N)); 
        for _ in range(2): N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25
        N = nrm(N); t = nrm(np.gradient(P, axis=0)); al = nrm(np.cross(N, t)); u = np.linspace(0, 1, len(P)); w = w * np.minimum(1, np.minimum(u * 3.2 + .06, (1 - u) * 2.4 + .05)); P = P + N * .014; o = sum(len(v) for v in V); V.append(np.concatenate([P - al * w[:, None], P + al * w[:, None]])); c = len(P); f = []
        for i in range(c - 1): f += [(i, i + 1, c + i + 1), (i, c + i + 1, c + i)]
        f = np.array(f); q = V[-1][f]; s_ = np.einsum('ij,ij->', np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), N[np.minimum(f[:, 0] % c, c - 1)]); F.append((f if s_ > 0 else f[:, ::-1]) + o)
    def flat(pts, w):                                                                         # seen from the front: x, y
        c = curve(np.array(pts, float), k(pts)); H = [sk.ray([x, y, 6], [0, 0, -1], 12) for x, y in c]
        if all(H): ribbon([q[0] for q in H], [q[1] for q in H], w)
    def polar(pts, w):                                                                        # seen from the eyeball: azimuth, elevation
        c = np.radians(curve(np.array(pts, float), k(pts))); H = [sk.shoot_in(E, np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]), 6) for a, e in c]
        if all(H): ribbon([q[0] for q in H], [q[1] for q in H], w)
    def side(pts, a, w):                                                                      # seen from the side, a degrees off the front: u to the back, y
        a = np.radians(a); d = np.array([np.sin(a), 0, np.cos(a)]); e = np.array([np.cos(a), 0, -np.sin(a)]); c = curve(np.array(pts, float), k(pts)); H = [sk.ray(e * u + [0, y, 0] + d * 6, -d, 9) for u, y in c]
        if all(H): ribbon([q[0] for q in H], [q[1] for q in H], w)
    b, t = L['brow'], L['nosetip']
    if glab: flat([(.105, b[1] + .30), (.075, b[1] + .10), (.10, b[1] - .12), (.16, b[1] - .30)], .019 * glab); not coarse and flat([(.20, b[1] + .34), (.165, b[1] + .20), (.17, b[1] + .06)], .013 * glab)
    if fold: flat([(nw + .03, t[1] + .30), (nw + .17, t[1] + .10), (max(nw + .26, mw + .10), mo[1] + .16), (max(nw + .30, mw + .17), mo[1] - .14)][:4 if end >= 1 else 3], .024 * fold)
    if bag and not coarse: polar([(-11, -31), (2, -35), (16, -34), (33, -26)], .015 * bag)
    if coarse: return (np.concatenate(V), np.concatenate(F)) if V else None
    if crow:
        for a, w in (([(61, 12), (72, 17), (82, 24)], .012), ([(62, 2), (73, 3), (84, 5)], .014), ([(60, -9), (70, -13), (79, -20)], .012)): polar(a, w * crow)
    if wing:
        w0 = np.array([nw * .86, t[1] + .03, (t[2] + L['subnasale'][2]) / 2 - .06]); a = np.radians(58); u0 = w0[0] * np.cos(a) - w0[2] * np.sin(a); side([(u0 + .15 * -np.cos(x), w0[1] + .15 * np.sin(x)) for x in np.radians([205, 170, 125, 85, 55])], 58, .014 * wing)
    if front:
        for dy, x0, x1, w in ((.36, .10, .62, .014), (.54, .02, .50, .013), (.70, .16, .66, .011)): flat([(x0, b[1] + dy), ((x0 + x1) / 2, b[1] + dy + .05), (x1, b[1] + dy + .01)], w * front)
    if chin: flat([(.03, L['sulcus'][1] + .01), (.16, L['sulcus'][1] + .03), (.30, L['sulcus'][1] + .10)], .014 * chin)
    return np.concatenate(V), np.concatenate(F)


def hm():
    import hair; return hair.masks()


def mirrored(v, f): return np.concatenate([v, v * [-1, 1, 1]]), np.concatenate([f, f[:, ::-1] + len(v)])
