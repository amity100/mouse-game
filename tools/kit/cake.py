"""the wedding cake and what becomes of it: the berries, the piped cream, the four tiers, the broken ones, the lumps that fly - and the mask of cream on the chef's face (chefhead.npz: his head at that moment, in the frame of its bone)"""
import os
from lib import *
from things import thing, leafs, KIT
from skimage.measure import marching_cubes

ICE = (0xe6cfc2, 0xfff4e8); ROSE = (0xd8647a, 0xf2a0aa); CRUMB = (0xb8722a, 0xe8b45c)
def icing(m, tone=.05, soft=.06, tag='soft', c=ICE, **k): k = dict(r=.42, hue=.25, ao=.7) | k; return P(m, 'plain', c[0], c[1], tone=tone, soft=soft, tag=tag, **k)


# ------------------------------------------------------------------------------------------------------------------------- soft things: a field, and its skin
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def capsule(p, a, b, ra, rb): a, b = A(a, float), A(b, float); ab = b - a; t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def egg(p, c, s): q = (p - A(c, float)) / A(s, float); l = np.linalg.norm(q, axis=-1); return (l - 1) * min(s)
def skin(fn, lo, hi, step):
    """the surface where fn(points) = 0 (below 0 is inside)"""
    g = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]; X = np.stack(np.meshgrid(*g, indexing='ij'), -1); q = fn(X.reshape(-1, 3)).reshape(X.shape[:3]); v, f, _, _ = marching_cubes(q, 0.0); return weld(v * step + A([a[0] for a in g]), f[:, ::-1]) if False else fix(*weld(v * step + A([a[0] for a in g]), f))
def drip(p, at, L, r, d=(0, -1, 0), bulb=1.25):
    """it runs down, thins, and ends in a drop"""
    at, d = A(at, float), nrm(A(d, float)); a = capsule(p, at, at + d * L * .72, r, r * .55); return smin(a, egg(p, at + d * L * .82, (r * bulb * .8, max(L * .2, r), r * bulb * .8)) if abs(d[1]) > .97 else capsule(p, at + d * L * .74, at + d * L * .9, r * bulb * .66, r * bulb * .8), .12)
def biggest(v, f):
    """without the crumbs that hang loose beside it"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    v, f = weld(v, f); e = np.concatenate([f[:, :2], f[:, 1:]]); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))), directed=False); k = np.bincount(l[f[:, 0]]).argmax(); return v, f[l[f[:, 0]] == k]
def outward(v, f, ref):
    """open pieces: every face turned away from its point of ref (one per face)"""
    q = v[f]; n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); w = ((q.mean(1) - ref) * n).sum(1) < 0; f = f.copy(); f[w] = f[w][:, ::-1]; return v, f
def folds(p, f, s=0): n = noise(p, f * .5, s) * 1.6; q = p[..., 0] * .8 + p[..., 1] * 1.1 - p[..., 2] * .5; return 1 - np.abs(np.sin(q * f * 1.4 + n * 2.2)) ** .7          # (what a spoon leaves in whipped cream: round backs, sharp valleys)


# ------------------------------------------------------------------------------------------------------------------------- berries, shells, swags
def berry(seg=9, seeds=20, seed=0, leaves=6):
    pr = [(0, -.47), (.13, -.42), (.265, -.25), (.35, -.02), (.355, .14), (.28, .3), (.12, .36), (0, .34)]; rs = np.random.default_rng(seed + 5); v, f = lathe(pr, seg); v = v * (1 + rs.uniform(-.03, .03, (len(v), 1)) * A([1, .4, 1])); o = [P((v, f), 'skin', 0xb8101c, 0xf04a34, tone=.10, soft=.10, hue=.6, r=.22, tag='soft', ao=.5, grad=(.45, 1.1))]
    if seeds:
        V, F = [], []
        for i in range(seeds):
            t = (i + .5) / seeds; y = -.38 + .6 * t; a = i * 2.39996; r = np.interp(y, [q[1] for q in pr[:6]], [q[0] for q in pr[:6]]) + .004; r2 = np.interp(y + .036, [q[1] for q in pr[:6]], [q[0] for q in pr[:6]]) + .012; r0 = np.interp(y - .036, [q[1] for q in pr[:6]], [q[0] for q in pr[:6]]) + .012; w = .019 / max(r, .1); c = lambda q, rr, yy: (np.sin(q) * rr, yy, np.cos(q) * rr)
            n = len(V); V += [c(a, r0, y - .036), c(a + w, r + .014, y + .01), c(a, r2, y + .036), c(a - w, r + .014, y + .01)]; F += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
        o.append(P((A(V), A(F)), 'skin', 0xf0b848, 0xffdc80, tone=.12, soft=0, r=.4, ao=0))
    if leaves: o.append(leafs([((0, .33, 0), (np.sin(a), .28, np.cos(a)), (0, 1, 0), .42) for a in np.arange(leaves) * TAU / leaves + .2], 'petal', 0x2a5a18, 0x5c9a34, cup=.1, bend=.6, seed=3 + seed, hue=.3))
    return o
@thing('strawberry')
def strawberry(): return berry()
def shells(r, y, n, s=1.0, a0=0.0):
    """a border of piped shells round a tier's foot: each a fat drop, the next one over its tail"""
    V, F, Q = [], [], []; w = TAU * r / n
    for i in range(n):
        a = a0 + i / n * TAU; sa, ca = np.sin(a), np.cos(a); T, N = A([ca, 0, -sa]), A([sa, 0, ca]); b = N * r + A([0, y, 0]); k = len(V)
        def at(u, q, rr): return b + T * (u * w) + N * (np.sin(q) * rr * .95 - .03) + A([0, np.cos(q) * rr, 0])
        V.append(at(-.60, 0, 0)); R = ((-.36, .24), (.02, .30), (.34, .17)); qs = (-.25, .75, 1.65, 2.75)
        for u, rr in R: V += [at(u, q, rr * s * (1.0 if j % 2 else 1.08)) for j, q in enumerate(qs)]
        V.append(at(.62, 1.5, .05 * s)); m = len(qs)
        F += [(k, k + 1 + j + 1, k + 1 + j) for j in range(m - 1)]
        for q in range(2): F += [t for j in range(m - 1) for t in ((k + 1 + q * m + j, k + 1 + q * m + j + 1, k + 1 + (q + 1) * m + j), (k + 1 + q * m + j + 1, k + 1 + (q + 1) * m + j + 1, k + 1 + (q + 1) * m + j))]
        F += [(k + 1 + 2 * m + j, k + 1 + 2 * m + j + 1, k + 1 + 3 * m) for j in range(m - 1)]; Q += [b] * (len(F) - len(Q))
    return outward(A(V), A(F), A(Q))
def swags(r, y, n, drop=.5, a0=0.0):
    """garlands of cream from point to point round a tier"""
    V, F, Q = [], [], []; m = 4; ns = 7
    for i in range(n):
        k = len(V)
        for j in range(ns + 1):
            u = j / ns; a = a0 + (i + u) / n * TAU; yy = y - drop * (1 - (2 * u - 1) ** 2) ; rr = (.07 + .10 * np.sin(PI * u)) * (1.12 if j % 2 else .86); N = A([np.sin(a), 0, np.cos(a)]); U = nrm(A([np.cos(a) * 0, 1, 0]) + 0)
            for q in (-.15, .8, 1.7, 2.9): V.append(N * (r + np.sin(q) * rr - .02) + A([0, yy + np.cos(q) * rr, 0]))
        for j in range(ns): F += [t for q in range(m - 1) for t in ((k + j * m + q, k + j * m + q + 1, k + (j + 1) * m + q), (k + j * m + q + 1, k + (j + 1) * m + q + 1, k + (j + 1) * m + q))]; u = (j + .5) / ns; a = a0 + (i + u) / n * TAU; Q += [A([np.sin(a) * (r - .06), y - drop * (1 - (2 * u - 1) ** 2), np.cos(a) * (r - .06)])] * (2 * (m - 1))
    return outward(A(V), A(F), A(Q))
def roses(r, y, n, s=.21, a0=0.0):
    """a turned blob of cream on every point"""
    o = []
    for i in range(n):
        a = a0 + i / n * TAU; N = A([np.sin(a), 0, np.cos(a)]); T = A([np.cos(a), 0, -np.sin(a)]); V = [N * (r + s * .95) + A([0, y + s * .06, 0])]
        for q, (h, rr) in enumerate(((.66, .52), (.1, 1.0))): V += [N * (r + s * h) + A([0, y, 0]) + (T * np.cos(b + q * .5 + i) + A([0, 1, 0]) * np.sin(b + q * .5 + i)) * s * rr for b in np.arange(6) * TAU / 6]
        F = [(0, 1 + j, 1 + (j + 1) % 6) for j in range(6)] + [t for j in range(6) for t in ((1 + j, 7 + j, 7 + (j + 1) % 6), (1 + j, 7 + (j + 1) % 6, 1 + (j + 1) % 6))]; o.append(outward(A(V), A(F), np.broadcast_to(N * r + A([0, y, 0]), (len(F), 3))))
    return join(o)
TIERS = [(3.1, 2.3), (2.4, 2.1), (1.75, 1.9), (1.15, 1.6)]
def wall(r, h, n, seed=0, top=True):
    rs = np.random.default_rng(seed); v, f = lathe([(r * .99, 0), (r * 1.004, h * .5), (r * .995, h - .16), (r * .965, h - .02)] + ([(r * .88, h + .01), (0, h + .015)] if top else []), n); return v * (1 + rs.uniform(-.006, .006, (len(v), 1)) * A([1, 0, 1])), f
def trim(r, h, i=0, a0=0.0, ns=None):
    n = round(r * 4 + 7); ns = ns or max(5, round(r * 3.2)); rb = lathe([(r * 1.0, h * .20), (r * 1.022, h * .215), (r * 1.022, h * .36), (r * 1.0, h * .375)], n)
    return [icing(shells(r, .22, round(r * 7.6), 1.0, a0)), P(rb, 'cloth', *ROSE, tone=.10, soft=.06, r=.45, ao=.4, tile=.8), icing(swags(r * 1.004, h - .20, ns, .42 + .05 * r, a0)), icing(roses(r * 1.0, h - .20, ns, .2, a0), tone=.10)]
def tier(i):
    r, h = TIERS[i]; o = [icing(wall(r, h, round(r * 4 + 7), i), tone=.045), *trim(r, h, i)]; up = TIERS[i + 1][0] if i < 3 else 0
    if i < 3:
        rr = (r + up) / 2 + .05; m = round(rr * 3.3)
        for k in range(m): a = k / m * TAU + i; o += placed(berry(8, 12, k % 3, 5), (np.cos(a) * rr, h + .36, np.sin(a) * rr), (.3 * np.sin(k * 2.1), k * 1.3, .3 * np.cos(k * 1.7)), .85)
    return o
for _i in range(4): thing(f'cake{_i}')(lambda i=_i: tier(i))


# ------------------------------------------------------------------------------------------------------------------------- broken
def layers(m, r=2.0, h=2.0):
    """a cut through a cake: crumb, jam, crumb, cream, crumb"""
    v, f = m; y = v[f][..., 1].mean(1) / h * 3; k = np.round(y); on = (np.abs(y - k) < .14); c = np.stack([lin(0xd89a48)] * len(f)) * (1 + .22 * noise(v[f].mean(1), 3.1, 4))[:, None]; c[on & (k == 1)] = lin(0xc8384c); c[on & (k == 2)] = lin(0xf6d9d2); return P(m, 'plain', 0xffffff, col=np.repeat(c[:, None], 3, 1), tone=.16, soft=.10, hue=.8, r=.95, ao=.9)
def broken(i, bites, seed):
    """a tier with pieces out of it: bites = [(centre, radius)]"""
    r, h = TIERS[i]; m = fix(*lathe([(0, 0), (r * .99, 0), (r * 1.0, h * .5), (r * .99, h - .14), (r * .95, h), (0, h)], round(r * 4 + 7))); inside = None
    for c, q in bites: b = lump(q, seed + len(str(c))); m = boolean(m, move(b, c))
    v, f = m; g = v[f]; mid = g.mean(1); n = nrm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])); rad = np.hypot(mid[:, 0], mid[:, 2]); face = (n[:, 1] > .9) & (mid[:, 1] > h - .06) | (n[:, 1] < -.9) & (mid[:, 1] < .06) | ((np.abs(n[:, 1]) < .5) & (rad > r * .955) & ((n[:, [0, 2]] * mid[:, [0, 2]]).sum(1) > .8 * rad)) | ((rad > r * .93) & (mid[:, 1] > h - .16) & (n[:, 1] > .2)); keep = lambda c: ~np.any([np.linalg.norm(c - A(p), axis=-1) < q * 1.02 for p, q in bites], axis=0)
    o = [icing((v, f[face]), tone=.05), layers((v, f[~face]), r, h)]
    for p in trim(r, h, i): c = p.v[p.f].mean(1); p.f = p.f[keep(c)]; o.append(p)
    return o
def lump(r, seed, n=60): v, f = ball(r, seg=16); return cut(fix(v + noise3(v, 1.6 / r, seed) * r * .16, f), n)


@thing('cakebit')
def cakebit():
    """a piece of it: two storeys of sponge with jam between, icing on top, the sides torn"""
    rs = np.random.default_rng(3); n = 11; a = (np.arange(n) + rs.uniform(-.2, .2, n)) / n * TAU; sq = lambda t: 1 / np.maximum(np.abs(np.sin(t)) / .70, np.abs(np.cos(t)) / .92) ** .9; ys = [-.56, -.10, .10, .52]; V = [np.stack([np.cos(a) * sq(a) * k * rs.uniform(.90, 1.08, n), y + rs.uniform(-.05, .05, n), np.sin(a) * sq(a) * k * rs.uniform(.90, 1.08, n)], -1) for y, k in zip(ys, (.94, 1.0, 1.0, .98))]
    v = np.concatenate(V + [A([[0, -.5, 0]])]); f = [t for q in range(3) for i in range(n) for t in ((q * n + i, q * n + (i + 1) % n, (q + 1) * n + i), (q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, (q + 1) * n + i))] + [(i, (i + 1) % n, 4 * n) for i in range(n)]; f = A(f); c = np.stack([lin(0xe0a450)] * len(f)) * (1 + .26 * noise(v[f].mean(1), 4, 3))[:, None]; c[2 * n:4 * n] = lin(0xc4304a)
    o = outward(v, f, np.zeros((len(f), 3))); return [P(o, 'plain', 0xffffff, col=np.repeat(c[:, None], 3, 1), tone=.16, soft=.12, hue=.8, r=.95), icing(cut(_slab(1.98, .34, 1.56) , 70) if False else move(cut(_slab(1.98, .30, 1.56), 70), (0, .62, 0)))]
def _slab(w, h, d): q = skin(lambda p: np.linalg.norm(np.maximum(np.abs(p) - A([w / 2 - .1, h / 2 - .1, d / 2 - .1]), 0), axis=-1) - .1 - .05 * noise(p, 2.6, 2), (-w / 2 - .2, -h / 2 - .2, -d / 2 - .2), (w / 2 + .2, h / 2 + .2, d / 2 + .2), .09); return q
@thing('dollop')
def dollop():
    """cream in the air: a fat drop with a curl for a tail"""
    q = lambda p: smin(smin(egg(p, (0, 0, 0), (.62, .46, .55)), egg(p, (.34, .16, .12), (.36, .3, .34)), .2), capsule(p, (-.3, .1, 0), (-.78, .42, .1), .24, .05), .22) - .03 * folds(p, 2.0, 2); return [icing(cut(skin(q, (-1.1, -.8, -.9), (1.0, .8, .9), .07), 130), tag='smooth')]
@thing('dollopB')
def dollopB():
    """a bigger one, crumb sticking to it"""
    q = lambda p: smin(smin(egg(p, (0, 0, 0), (1.25, .82, 1.1)), egg(p, (.8, .2, .4), (.62, .5, .6)), .35), egg(p, (-.7, .3, -.3), (.7, .52, .62)), .35) - .07 * folds(p, 1.3, 5); return [icing(cut(skin(q, (-1.9, -1.2, -1.7), (1.9, 1.3, 1.7), .12), 230), tag='smooth'), layers(move(lump(.62, 3, 40), (.55, .62, .2)), 1, 1.4)]


# ------------------------------------------------------------------------------------------------------------------------- the chef with his head in it
C0 = A([0, 1.55, -.1])
def headform():
    """how far his head reaches in every direction from its middle (both faces: shut, and roaring) -> f(direction) """
    d = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chefhead.npz')); T = np.concatenate([d['shut'], d['roar']]).astype(float); m = T.mean(1); T = T[(m[:, 1] < 3.9) & (np.abs(m[:, 0]) < 2.4)]; tree = BVHTree.FromPolygons([tuple(p) for p in T.reshape(-1, 3)], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(T))])
    na, ne = 144, 73; R = np.full((na, ne), np.nan)
    for i in range(na):
        for j in range(ne):
            a, e = i / na * TAU - PI, (j / (ne - 1) - .5) * PI; u = A([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); h = tree.ray_cast(tuple(C0 + u * 6), tuple(-u), 6)
            if h[0] is not None: R[i, j] = 6 - h[3]
    from scipy.ndimage import gaussian_filter
    R = np.where(np.isnan(R), 1.7, R); S = gaussian_filter(R, 1.6, mode=('wrap', 'nearest')); return R, np.maximum(S, R * .97)
def look(M, p):
    q = p - C0; r = np.linalg.norm(q, axis=-1) + 1e-9; a = np.arctan2(q[..., 0], q[..., 2]); e = np.arcsin(np.clip(q[..., 1] / r, -1, 1)); na, ne = M.shape; x = (a + PI) / TAU * na; y = (e / PI + .5) * (ne - 1); i = np.floor(x).astype(int); j = np.clip(np.floor(y).astype(int), 0, ne - 2); s, t = x - i, y - j
    return (M[i % na, j] * (1 - s) + M[(i + 1) % na, j] * s) * (1 - t) + (M[i % na, j + 1] * (1 - s) + M[(i + 1) % na, j + 1] * s) * t, r
DOWN = nrm(A([.56, -.81, -.12]))          # (what is down for him: his head hangs over to one side)
def drop(at, L, r, d=DOWN, seg=6, seed=0):
    """a run of cream: thick, thin, and a drop at its end (hand made, few faces)"""
    pr = [(r * 1.5, -.25), (r * 1.05, .12 * L), (r * .66, .42 * L), (r * .62, .62 * L), (r * .92, .80 * L), (r * .86, .93 * L), (r * .45, 1.0 * L), (0, 1.03 * L)]; v, f = lathe(pr, seg); v = aim(v * (1 + np.random.default_rng(seed).uniform(-.05, .05, (len(v), 1)) * A([1, 0, 1])), d) + A(at, float); ax = A(at, float) + nrm(A(d, float)) * (((v[f].mean(1) - A(at, float)) @ nrm(A(d, float)))[:, None]); return outward(v, f, ax)
@thing('creamhood')
def creamhood():
    """all over his head: a beard of whipped cream, a blob on his nose, a fringe under the hat. Free are the eyes with the brows (one band), the mouth, the ends of the moustache"""
    Rh, Rs = headform()
    def thick(p):
        r0, r = look(Rs, p); q = C0 + (p - C0) / r[..., None] * r0[..., None]; x, y, z = q[..., 0], q[..., 1], q[..., 2]; front = z > .2; ax = np.abs(x); wob = .10 * noise(np.stack([x, y * .6, z * 0], -1), 1.5, 5)
        lo = 1.66 + .10 * ax - .25 * np.exp(-((ax - 1.0) / .42) ** 2) + wob; hi = 3.42 - .10 * ax + .16 * np.sin(x * 3.1 + .6) + wob; band = smin(smin(y - lo, hi - y, .25), 1.78 + .1 * np.sin(y * 4) - ax, .3)
        mouth = (np.sqrt((x / .78) ** 2 + ((y - .26) / .60) ** 2) - 1) * .60; tash = (np.sqrt(((ax - 1.80) / .66) ** 2 + ((y - .86) / .30) ** 2) - 1) * .30; hole = np.where(front, np.minimum(np.minimum(-band, mouth), tash), 9)
        low = y + .80 + .22 * np.cos(x * 2.6 + .5) + .12 * noise(np.stack([x, x * 0, z], -1), 1.6, 3); back = z + 1.05 + .5 * noise(np.stack([y, x * 0, x * 0], -1), 1.3, 8); rim = np.minimum(np.minimum(hole, low), back * .8)
        k = np.clip(rim / .30, -1, 1); up = np.sqrt(np.clip(1 - (1 - np.clip(k, 0, 1)) ** 2, 0, 1)); ph = np.arctan2(x, .62 - y); rad = np.hypot(x, y - .5); beard = front * ss(1.5, .9, y) * ss(.55, .95, rad); rid = 1 - np.abs(np.sin(ph * 3.4 + .55 * noise(q, 1.3, 6) + .5 * rad)) ** 1.6
        T = .30 + .10 * noise(q, .9, 1) + beard * (.16 + .36 * rid) + .46 * np.exp(-(((x - .04) / .46) ** 2 + ((y - 1.22) / .40) ** 2)) * front + .22 * ss(3.1, 3.7, y) + (1 - beard) * .12 * folds(q, 1.5, 6); return np.where(k > 0, T * up, -.16 * np.minimum(1, -k * 3)), r0, r, rim
    f = lambda p: (lambda t: (t[2] - t[1] - t[0]) * .85)(thick(p)); v, t = skin(f, (-3.2, -2.4, -1.9), (3.2, 4.2, 3.9), .07); mid = v[t].mean(1); th, r0, r, rim = thick(mid); hid = (r < r0 - .02) & (th < .02); t = t[~hid]; v, t = biggest(v, t); o = [icing(cut((v, t), 1250), tone=.035, soft=.05, ao=.4)]
    for i, (a, L, w) in enumerate((((-1.15, -.72, 1.55), 1.0, .19), ((.55, -1.0, 1.75), 1.5, .22), ((1.85, -.35, .95), 1.15, .19))): o.append(icing(drop(a, L, w, seed=i), ao=.4))
    return o
@thing('creamlid')
def creamlid():
    """over an eye: round 0"""
    q = lambda p: smin(egg(p, (0, 0, 0), (1.02, .80, .44)), egg(p, (.35, -.50, .1), (.50, .42, .36)), .25) - .07 * folds(p, 1.4, 4); return [icing(cut(skin(q, (-1.4, -1.3, -.8), (1.4, 1.2, .9), .08), 170), tag='smooth', ao=.35)]
@thing('creamplug')
def creamplug():
    """over his mouth"""
    q = lambda p: smin(egg(p, (0, 0, 0), (1.02, .78, .56)), egg(p, (-.40, .30, .2), (.55, .42, .40)), .25) - .08 * folds(p, 1.4, 9); return [icing(cut(skin(q, (-1.5, -1.3, -1), (1.5, 1.3, 1.1), .08), 180), tag='smooth', ao=.35), icing(drop((.30, -.45, .15), .9, .2, seed=5), ao=.4)]
HAT = (3.8, 3.1)
@thing('cakehat')
def cakehat():
    """the tier he wears: his toque is inside it. Cream slumps over its edge, a piece of it is out in front, berries all round"""
    r, h = HAT; n = 24; bites = [((-1.5, -.15, 3.75), 1.05), ((3.3, .2, 2.0), .75)]; m = fix(*lathe([(0, .02), (r * .99, 0), (r * 1.0, h * .5), (r * .99, h), (0, h)], n))
    for i, (c, q) in enumerate(bites): m = boolean(m, move(lump(q, 11 + i), c))
    v, f = m; g = v[f]; mid = g.mean(1); nn = nrm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])); rad = np.hypot(mid[:, 0], mid[:, 2]); out = (np.abs(nn[:, 1]) < .5) & (rad > r * .95) & ((nn[:, [0, 2]] * mid[:, [0, 2]]).sum(1) > .8 * rad); top = (nn[:, 1] > .9) & (mid[:, 1] > h - .1)
    o = [icing((v, f[out]), tone=.05), layers((v, f[~out & ~top]), r, h)]; keep = lambda c: ~np.any([np.linalg.norm(c - A(p), axis=-1) < q * 1.05 for p, q in bites], axis=0)
    for i, p in enumerate(trim(r, h, 0, .15, 10)):
        if i < 2: c = p.v[p.f].mean(1); p.f = p.f[keep(c)]; o.append(p)
    def q(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; rr = np.hypot(x, z); a = np.arctan2(x, z); lap = .55 + .38 * np.sin(a * 5 + .8) + .25 * np.sin(a * 3 + 2.1); yb = y - h; e = np.sqrt((rr / (r + .52)) ** 2 + (yb / 1.35) ** 2)
        d = np.where(yb > 0, (e - 1) * 1.35, smin(np.abs(rr - (r + .08)) * 1.0 - .44, -yb - lap - .25, -.25) if False else np.hypot(np.maximum(np.abs(rr - (r + .06)) - .12, 0), np.maximum(-yb - lap, 0)) - .34); return d - .16 * folds(p, 1.0, 3) - .08 * noise(p, .8, 2)
    v, f = skin(q, (-r - 1, .4, -r - 1), (r + 1, h + 2.0, r + 1), .13); mid = v[f].mean(1); ins = np.hypot(mid[:, 0], mid[:, 2]) < r - .02; f = f[~(ins & (mid[:, 1] < h + .1))]; v, f = weld(v, f); o.append(icing(cut((v, f), 900), soft=.05, ao=.6))
    for i, (t, L) in enumerate(((-.62, 1.0), (.28, 1.5), (1.25, 1.1), (-1.7, 1.3))): o.append(icing(drop((np.sin(t) * (r + .30), h - .75, np.cos(t) * (r + .30)), L, .22, (0, -1, 0), seed=20 + i), ao=.4))
    for i, (t, y, k) in enumerate(((-.95, .10, 1.5), (-.30, -.12, 1.65), (.42, .16, 1.55), (1.12, -.10, 1.6), (1.95, .2, 1.4))):          # (stuck in the cream, their tips out)
        N = A([np.sin(t), 0, np.cos(t)]); d = nrm(-N * .86 + A([.12 * np.sin(i * 3), .42, 0]))
        for q in berry(10, 18, i % 3, 6): q.v = aim(q.v * k, d) + N * (r + .60) + A([0, h + y, 0]); o.append(q)
    return o
@thing('creamheap')
def creamheap():
    """what came down beside him, flat on the tiles: a thick middle, fingers all round"""
    def q(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; rr = np.hypot(x, z); a = np.arctan2(x, z); R = 2.25 + .30 * np.sin(a * 5 + .4) + .16 * np.sin(a * 8 + 2) + .2 * np.sin(a * 3 + 1); u = rr / R; top = .30 + .85 * np.exp(-(rr / 1.15) ** 2) + .34 * np.exp(-(((x - .9) / .6) ** 2 + ((z + .5) / .6) ** 2)); d = np.maximum(y - top * np.sqrt(np.clip(1 - u ** 4, 0, 1)), (u - 1) * .8); return d - .15 * folds(p, 1.3, 7) * (y > .05)
    v, f = skin(q, (-3.2, -.12, -3.2), (3.2, 1.9, 3.2), .1); f = f[~(v[f][..., 1] < .03).all(1)]; v, f = biggest(v, f); return [icing(cut((v, f), 330), ao=.6)]
@thing('creamshoulder')
def creamshoulder():
    """on his shoulder, in the trolley's frame: a good spoonful of it, running down his sleeve"""
    c = A([-4.2, 10.0, 9.4]); q = lambda p: smin(smin(egg(p, c, (2.1, .95, 1.7)), egg(p, c + A([1.5, .25, -.9]), (1.3, .9, 1.2)), .5), egg(p, c + A([-1.5, -.45, .7]), (1.1, .8, 1.0)), .5) - .20 * folds(p, 1.0, 3)
    v, f = skin(q, c - A([3.6, 2.2, 3.2]), c + A([3.8, 2.4, 3.2]), .14); o = [icing(cut((v, f), 360), ao=.5)]
    for i, (x, y, z, L) in enumerate(((-5.6, 9.5, 11.0, 1.9), (-4.5, 9.7, 11.2, 1.2), (-3.4, 9.8, 10.8, 1.6))): o.append(icing(drop((x, y, z), L, .26, (0, -.9, .32), seed=40 + i), ao=.3))
    return o + placed(berry(10, 18, 1, 6), (-3.7, 11.35, 9.5), (.5, .8, .35), 1.5)
@thing('cakeruin')
def cakeruin():
    """the biggest tier, a good third of it gone"""
    return broken(0, [((1.9, 1.7, 2.3), 1.75), ((-3.1, 2.2, .4), .9)], 2)
@thing('cakeruinS')
def cakeruinS():
    """the third one, broken in half"""
    return broken(2, [((-1.3, 1.0, .9), 1.5)], 5)


@thing('cartcloth')
def cartcloth():
    """the cloth on the cake's trolley, 12.6 x 6.6, from 0 down to -1.6: linen in soft folds, a crimson hem in scallops with a gold cord"""
    L, D, H = 6.3, 3.3, 1.05; rc = .35; per = []; q = [((L - rc, D), (-L + rc, D), (0, 1)), ((-L, D - rc), (-L, -D + rc), (-1, 0)), ((-L + rc, -D), (L - rc, -D), (0, -1)), ((L, -D + rc), (L, D - rc), (1, 0))]; n = (26, 14, 26, 14); O = []
    for (a, b, o), k in zip(q, n):
        for i in range(k): t = i / (k - 1); per.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); O.append(o)
    per, O = A(per), A(O, float); m = len(per); d = np.linalg.norm(np.diff(np.concatenate([per, per[:1]]), axis=0), axis=1); s = np.concatenate([[0], np.cumsum(d)[:-1]]); tot = d.sum(); w = np.sin(s / tot * TAU * 15 + .8 * np.sin(s * .9)); rs = np.random.default_rng(5); w2 = rs.uniform(-1, 1, m); ns = 26; sc = np.abs(np.sin(s / tot * PI * ns))
    row = lambda y, out, k: np.stack([per[:, 0] + O[:, 0] * (out + k * w), np.full(m, y) if np.isscalar(y) else y, per[:, 1] + O[:, 1] * (out + k * w)], -1); R = [row(0, -.12, 0), row(-.10, .02, .01), row(-.55 + .03 * w2, .07, .07), row(-H + .02 * w2, .11, .12), row(-H - .10, .125, .125), row(-H - .14 - .46 * sc ** .8, .13, .14)]
    f = quads(6, m, wrap=False); g = lambda i, j: np.concatenate([A([(a * m + b, a * m + (b + 1) % m, (a + 1) * m + b), (a * m + (b + 1) % m, (a + 1) * m + (b + 1) % m, (a + 1) * m + b)]) for a in range(i, j) for b in range(m)]); v = np.concatenate(R); c = np.zeros(3); ref = lambda f: np.stack([v[f].mean(1)[:, 0] * .8, v[f].mean(1)[:, 1] - .6, v[f].mean(1)[:, 2] * .8], -1)
    lin_, hem = g(0, 3), g(4, 5); gold = g(3, 4); top = (np.concatenate([R[0], [[0, 0, 0]]]), A([(i, (i + 1) % m, m) for i in range(m)])); V, F = top; n_ = np.cross(V[F][:, 1] - V[F][:, 0], V[F][:, 2] - V[F][:, 0]); F = np.where((n_[:, 1:2] < 0), F[:, ::-1], F)
    o1, o2, o3 = outward(v, lin_, ref(lin_)), outward(v, hem, ref(hem)), outward(v, gold, ref(gold)); cl = dict(tone=.07, soft=.08, r=.9, two=True, tag='soft'); return [P((V, F), 'cloth', 0xe8d8ca, 0xf2e6da, tone=.05, soft=.08, r=.9), P(o1, 'cloth', 0xd8c4b8, 0xfaf0e4, **cl), P(o2, 'cloth', 0x8e1420, 0xb82430, **cl), P(o3, 'cloth', 0xc08a34, 0xe0b050, tone=.2, r=.5, two=True)]


@thing('sposi')
def sposi():
    """the two on top of it, arm in arm under a hoop of sugar roses: 2.5 high"""
    o = [icing(lathe([(0, 0), (.88, 0), (.9, .1), (.8, .18), (0, .18)], 14))]; dark = dict(tone=.12, soft=.1, r=.45, tag='soft'); sk = dict(tone=.05, soft=.05, r=.5, tag='soft')
    g = lambda pr, n, at, mat, c, c2, **k: P(move(lathe(pr, n), at), mat, c, c2, **k)
    x, z = -.33, .05; o += [g([(0, .0), (.20, 0), (.17, .42), (.25, .74), (.22, .88), (.08, .93), (0, .93)], 9, (x, .18, z), 'plain', 0x17151f, 0x302c3c, **dark), g([(0, .0), (.10, .02), (.155, .12), (.16, .24), (.10, .36), (0, .39)], 9, (x, 1.09, z), 'plain', 0xd98a62, 0xf2b48c, **sk), g([(0, 0), (.25, 0), (.25, .03), (.155, .04), (.165, .30), (0, .30)], 10, (x, 1.40, z), 'plain', 0x17151f, 0x302c3c, **dark)]
    o.append(P((A([[x - .10, 1.03, z + .19], [x + .10, 1.03, z + .19], [x, .70, z + .27]]), A([(0, 2, 1)])), 'plain', 0xfff8f0, r=.6, ao=0, two=True)); o.append(P(tube([(x - .22, .98, z), (x - .30, .72, z + .06), (x - .16, .60, z + .22)], [.07, .06, .05], 5), 'plain', 0x17151f, 0x302c3c, **dark)); o.append(P(tube([(x - .09, 1.21, z + .165), (x, 1.235, z + .18), (x + .09, 1.21, z + .165)], [.015, .03, .015], 4), 'plain', 0x2a1a14, r=.7, ao=0))
    x, z = .33, .05; rs = np.random.default_rng(2); v, f = lathe([(0, 0), (.50, 0), (.42, .18), (.24, .52), (.155, .66), (.20, .84), (.17, .93), (.06, .97), (0, .97)], 14); a = np.arctan2(v[:, 0], v[:, 2]); v = v * (1 + .09 * np.sin(a * 7)[:, None] * A([1, 0, 1]) * (v[:, 1:2] < .5)) + A([x, .18, z]); o.append(P((v, f), 'plain', 0xe8dcd8, 0xfffaf4, tone=.06, soft=.06, r=.6, tag='soft')); o += [g([(0, .0), (.09, .02), (.145, .12), (.15, .23), (.09, .34), (0, .37)], 9, (x, 1.12, z), 'plain', 0xdc9068, 0xf6bc98, **sk), g([(0, 0), (.15, .02), (.20, .16), (.17, .30), (0, .37)], 9, (x, 1.17, z - .06), 'plain', 0x4a2412, 0x7a4424, **dark)]
    vl = A([[np.sin(q) * w + x, y, np.cos(q) * w * .8 - .10 + z] for y, w in ((1.56, .06), (1.30, .25), (.92, .33), (.42, .46)) for q in np.linspace(1.75, TAU - 1.75, 7)]); vf = quads(4, 7); o.append(P((vl, vf), 'plain', 0xf0e6ea, 0xffffff, tone=.05, soft=.05, r=.8, two=True, ao=.3)); o += blossoms_(x - .02, .72, z + .30, .13)
    o.append(P(tube([(x + .17, 1.0, z), (x + .24, .80, z + .10), (x + .03, .72, z + .24)], [.045, .04, .035], 5), 'plain', 0xdc9068, 0xf6bc98, **sk))
    A_ = np.linspace(0, PI, 15); arc = np.stack([np.cos(A_) * .98, .12 + np.sin(A_) * 2.12, 0 * A_ - .08], -1); o.append(P(tube(arc, .035, 4), 'plain', 0xf4ead8, 0xffffff, r=.5, ao=0))
    for i, q in enumerate(np.linspace(.12, PI - .12, 11)): o += blossoms_(np.cos(q) * .98, .12 + np.sin(q) * 2.12, -.08 + .05 * (-1) ** i, .17, i)
    return o
def blossoms_(x, y, z, s, i=0):
    """a sugar rose: a few faces"""
    v, f = ball(s, (1, .9, 1), 7); rs = np.random.default_rng(i); v = v * (1 + rs.uniform(-.14, .14, (len(v), 1))); return [P(move((v, f), (x, y, z), (.3 * i, i, 0)), 'plain', [0xd84862, 0xf0b0b8, 0xf6dcd4][i % 3], [0xf08090, 0xfcd8dc, 0xffffff][i % 3], tone=.22, soft=.1, r=.55, ao=0)]
