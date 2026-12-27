"""Work clothes and headgear. The first half dresses the body (functions on a Tailor: bib aprons and their straps, jackets, kerchiefs, towels, clogs, boots,
gloves), the second half the head (functions on a Portrait, returning pieces for its 'locks': hats, caps, a headscarf, the hair that shows below them)."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import hair as H
from face import curve
from mesh import Mesh, grid, join, normals
from garments import mat
from rig import smooth, nrm


def facing(V, F, c):
    """faces turned so that they look away from c (one point, or one per face)"""
    t = V[F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); return F if (n * (t.mean(1) - c)).sum() > 0 else F[:, ::-1]


class Ground:
    """what is already worn, as something to lay cloth on"""
    def __init__(s, over): s.t = [BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()) for m in over]
    def near(s, p):
        b = None
        for t in s.t:
            q, n, i, d = t.find_nearest(Vector(p))
            if q is not None and (b is None or d < b[2]): b = (np.array(q), np.array(n), d)
        q, n, d = b; o = np.asarray(p) - q; return q, (nrm(o) if d > .02 and o @ n > 0 else n)
    def ray(s, o, d, far=14):
        b = None
        for t in s.t:
            q, n, i, k = t.ray_cast(Vector(o), Vector(d), far)
            if q is not None and (b is None or k < b[2]): b = (np.array(q), np.array(n), k)
        return b


def band(P, N, w, t, ends=True):
    """a flat strip along a path: w half its width, t how thick; the underside is left out"""
    P, N = np.asarray(P, float), np.asarray(N, float); n = len(P); T = nrm(np.gradient(P, axis=0)); N = nrm(N - (N * T).sum(1, keepdims=True) * T); S = np.cross(T, N); w, t = np.broadcast_to(w, n), np.broadcast_to(t, n); prof = ((-1, -.6), (-.93, 1), (.93, 1), (1, -.6)); V = np.stack([P + S * (w * a)[:, None] + N * (t * b)[:, None] for a, b in prof], 1).reshape(-1, 3); F = []
    for i in range(n - 1):
        for j in range(3): a, b, c, d = i * 4 + j, i * 4 + j + 1, i * 4 + 5 + j, i * 4 + 4 + j; F += [(a, b, c), (a, c, d)]
    if ends: F += [(0, 2, 1), (0, 3, 2), (n * 4 - 4, n * 4 - 3, n * 4 - 2), (n * 4 - 4, n * 4 - 2, n * 4 - 1)]
    F = np.array(F); f0 = F[:len(F) - (4 if ends else 0)]; t3 = V[f0]; nn = np.cross(t3[:, 1] - t3[:, 0], t3[:, 2] - t3[:, 0]); up = np.repeat(N[:-1], 6, 0); return V, F if (nn * up).sum() > 0 else F[:, ::-1]


TRUNK = ('hips', 'spine', 'chest', 'clavL', 'clavR')
# --------------------------------------------------------------------------------------------------------------- the body
def bib(T, over, name='apron', top=2.0, w0=2.2, w1=1.3, gap=.10, rows=9, cols=9, seed=3, folds=1.0):
    """the breast of an apron: laid on what is worn below, taut from hollow to hollow. top: that far below the collar"""
    G = Ground(over); nk = T.W0['neck'][1, 3]; y0, y1 = T.belt - .1, nk - top; u = np.linspace(0, 1, rows); Y = y0 + (y1 - y0) * u; hw = w1 + (w0 - w1) * (1 - u) ** 1.4; x = np.linspace(-1, 1, cols); X = hw[:, None] * x; Z = np.zeros_like(X)
    for i in range(rows):
        for j in range(cols): q = G.ray((X[i, j], Y[i], 9), (0, 0, -1)); Z[i, j] = q[0][2] if q else np.nan
    for i in range(rows):
        ok = ~np.isnan(Z[i]); Z[i] = np.interp(x, x[ok], Z[i][ok])
    for _ in range(8): e = np.pad(Z, 1, 'edge'); Z = np.maximum(Z, (e[1:-1, :-2] + e[1:-1, 2:]) / 2); Z = np.maximum(Z, (e[:-2, 1:-1] + e[2:, 1:-1]) / 2)
    r = np.random.RandomState(seed); f = np.zeros_like(Z)
    for k, (a, b, c, d) in enumerate(((-.95, .95, -.25, .1), (.95, .9, .30, .05), (-.5, .55, -.95, .1), (.55, .6, .98, .12))):      # drawn from the straps to the waist
        t = np.clip((b - u) / (b - d), 0, 1)[:, None]; xc = a + (c - a) * t; f = np.maximum(f, np.clip(1 - np.abs(x[None] - xc) * hw[:, None] / .34, 0, 1) * (.13 + .05 * r.rand()) * np.sin(np.pi * np.clip(t * .9 + .05, 0, 1)))
    P = np.stack([X, np.repeat(Y[:, None], cols, 1), Z + gap + f * folds], -1); P[-1, :, 1] -= .10 * (1 - x ** 2); V, F = grid(P); F = facing(V, F, np.array([0, V[:, 1].mean(), -9])); m = Mesh(V, F, mat(name), W=T.near(V, ('hips', 'spine', 'chest'))); m.rim(.09); T.bibC = [P[-1, -1], P[-1, 0]]; T.bibP = P; return m


def wrapbib(T, over, name='apron', top=2.0, a0=74, w1=1.3, gap=.10, rows=11, cols=13, seed=3, folds=1.0, tie=.5, high=1.2, press=()):
    """the breast of an apron that goes round the belly: taut from the straps down to the sides, and drawn in at the waist by its string, so that the belly stands out above it. a0: how far round it reaches at the waist (degrees), w1: half its width at the top, tie: how much of the way to the trousers the string pulls it in, press: the pieces under it, which are pressed in with it"""
    trees = [BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()) for m in over]; cen = np.array([0, 0, -.1]); nk = T.W0['neck'][1, 3]; y0, y1 = T.belt - .14, nk - top; u = np.linspace(0, 1, rows); Y = y0 + (y1 - y0) * u; x = np.linspace(-1, 1, cols); out = lambda t, y, a: T.outer(t, y, a, (0, -.1), 1.0)
    a1 = np.arctan2(w1, out(trees, y1, 0)); A = a1 + (np.radians(a0) - a1) * (1 - u) ** 1.7; R = np.array([[out(trees, max(y, T.belt + .3), a * q) for q in x] for y, a in zip(Y, A)])
    for _ in range(6): e = np.pad(R, 1, 'edge'); R = np.maximum(R, (e[1:-1, :-2] + e[1:-1, 2:]) / 2); R = np.maximum(R, (e[:-2, 1:-1] + e[2:, 1:-1]) / 2)
    low = np.array([out(trees[1:] or trees, T.belt - .35, A[0] * q) for q in x]); W0 = R[0] + (np.minimum(R[0], low + .28) - R[0]) * tie; W0 = (np.r_[W0[0], W0[:-1]] + 2 * W0 + np.r_[W0[1:], W0[-1]]) / 4; k = np.sin(np.pi / 2 * np.clip((Y - T.belt - .16) / high, 0, 1))[:, None]; R = W0[None] + (R - W0[None]) * k
    r = np.random.RandomState(seed); f = np.zeros_like(R); hw = (A[:, None] * R)
    for a, b, c, d in ((-.93, .97, -.42, .0), (.93, .95, .50, .0), (-.45, .5, -.86, .0), (.55, .55, .90, .0), (.05, .34, .02, .0)):      # drawn from the straps to the waist, gathered under the string
        t = np.clip((b - u) / (b - d), 0, 1)[:, None]; xc = a + (c - a) * t; f = np.maximum(f, np.clip(1 - np.abs(x[None] - xc) * hw / .46, 0, 1) * (.13 + .07 * r.rand()) * np.sin(np.pi * np.clip(t * .82 + .08, 0, 1)))
    G = R + gap + f * folds; az = A[:, None] * x[None]; P = np.stack([np.sin(az) * G, np.repeat(Y[:, None], cols, 1), cen[2] + np.cos(az) * G], -1); P[-1, :, 1] -= .10 * (1 - x ** 2); V, F = grid(P); F = facing(V, F, np.array([0, V[:, 1].mean(), -.6]))
    w = T.near(V, ('hips', 'spine', 'chest')); B = V.copy(); B[:, 1] = T.belt; t = smooth(T.belt + 1.3, T.belt + .1, V[:, 1])[:, None]; w = w * (1 - t) + T.near(B, ('hips', 'spine')) * t; m = Mesh(V, F, mat(name), W=w); m.rim(.09); T.bibC = [P[-1, -1], P[-1, 0]]; T.bibP = P          # (its hem goes with the string)
    for q in press:
        a = np.arctan2(q.V[:, 0], q.V[:, 2] - cen[2]); y = q.V[:, 1]; i = np.clip((y - y0) / (y1 - y0), 0, 1) * (rows - 1); i0 = np.minimum(i.astype(int), rows - 2); g = i - i0; aa = A[i0] * (1 - g) + A[i0 + 1] * g; j = np.clip((a / aa + 1) / 2, 0, 1) * (cols - 1); j0 = np.minimum(j.astype(int), cols - 2); h = j - j0
        lim = (R[i0, j0] * (1 - h) + R[i0, j0 + 1] * h) * (1 - g) + (R[i0 + 1, j0] * (1 - h) + R[i0 + 1, j0 + 1] * h) * g; d = np.hypot(q.V[:, 0], q.V[:, 2] - cen[2]); on = (y > T.belt - 1.2) & (y < T.belt + high + .5) & (np.abs(a) < aa + .25) & (d > lim); c = np.where(on, lim / np.maximum(d, 1e-6), 1); e = smooth(.25, .0, np.abs(a) - aa); c = 1 + (c - 1) * e; q.V = np.stack([q.V[:, 0] * c, y, cen[2] + (q.V[:, 2] - cen[2]) * c], 1)
    return m


def strap(T, over, pts, w=.17, t=.05, name='apron', n=14, bones=TRUNK + ('neck',), gap=.03, it=2):
    """a flat band laid over the clothes; pts: a rough path outside of them"""
    G = Ground(over); C = curve(np.array(pts, float), n); P, N = zip(*[G.near(p) for p in C]); P, N = np.array(P), np.array(N)
    for _ in range(it): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; N[1:-1] = nrm(N[1:-1] * .5 + (N[:-2] + N[2:]) * .25)
    lift = np.array([max(0, (q[0] - p) @ n_) if (q := G.ray(p + n_ * 1.2, -n_, 1.6)) else 0 for p, n_ in zip(P, N)]); lift = np.maximum(lift, (np.r_[lift[0], lift[:-1]] + np.r_[lift[1:], lift[-1]]) / 2); V, F = band(P + N * (lift + gap)[:, None], N, w, t); return Mesh(V, F, mat(name), W=T.near(V, bones))


def halter(T, over, name='apron', w=.17, button='gold'):
    """from the bib's corners round the back of the neck, with a brass button at each corner"""
    nk = T.W0['neck'][:3, 3]; L, R = T.bibC; q = lambda c, k: [c + [-.10 * k, -.22, .1], c + [-.05 * k, .3, .15], (1.32 * k, nk[1] - .55, 1.1), (1.15 * k, nk[1] + .45, .1)]; pts = q(L, 1) + [(0, nk[1] + .75, nk[2] - 1.6)] + q(R, -1)[::-1]; m = strap(T, over, pts, w, name=name, n=22, it=6)
    for c, k in ((L, 1), (R, -1)): p, n, _ = Ground([m] + over).ray((c[0] - .10 * k, c[1] - .16, 9), (0, 0, -1)); b = T.disc(p + n * .01, n, .15, .07, 6, button); b.A['W'] = np.tile(T.near(p[None], TRUNK), (len(b.V), 1)); m.add(b)
    return m


def braces(T, over, name='apron', w=.17, cross=True, button='gold', low=.35):
    """straps over both shoulders, crossed on the back, down to the apron's band"""
    nk = T.W0['neck'][:3, 3]; sh = T.W0['shL'][:3, 3]; out = []; b = T.belt + low
    for c, k in zip(T.bibC, (1, -1)):
        e = -.75 * k if cross else .85 * k; pts = [c + [-.1 * k, -.2, .1], c + [.02 * k, .35, .15], (sh[0] * .56 * k, sh[1] + .9, .75), (sh[0] * .56 * k, sh[1] + 1.4, -.2), (sh[0] * .5 * k, sh[1] + .4, -2.0), ((.3 * k if not cross else 0) + .1 * k, (sh[1] + b) / 2 + .2, -2.4), (e, b, -2.2)]; out.append(strap(T, over, pts, w, name=name, n=18, bones=TRUNK, it=5))
        if button: p, n, _ = Ground([out[-1]] + over).ray((c[0] - .08 * k, c[1] - .12, 9), (0, 0, -1)); q = T.disc(p + n * .01, n, .15, .07, 6, button); q.A['W'] = np.tile(T.near(p[None], TRUNK), (len(q.V), 1)); out.append(q)
    return join(out)


def neckband(T, over, w=.15, name='shirt', n=20):
    """the ribbed edge of a round neckline, laid along the edge that shirt(crew=..) has cut"""
    V = over[0].V; e = V[np.abs(T.crewf(V)) < .02]; c = e.mean(0); a = np.degrees(np.arctan2(e[:, 0] - c[0], e[:, 2] - c[2])); P = []
    for b in np.arange(n) * 360 / n - 180: d = np.abs((a - b + 180) % 360 - 180); q = np.exp(-(d / 12) ** 2) + 1e-9; P.append((e * q[:, None]).sum(0) / q.sum())
    P = np.array(P)
    for _ in range(2): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    N = nrm((P - [0, c[1], T.W0['neck'][2, 3]]) * [1, 0, 1]) * .8 + [0, .75, 0]; P, N = np.concatenate([P, P[:1]]), np.concatenate([N, N[:1]]); V, F = band(P + nrm(N) * .03, N, w, .08, ends=False); return Mesh(V, F, mat(name), W=T.near(V, TRUNK + ('neck',)))


def suspenders(T, over, name='strap', w=.15, x=1.05, fallen=0, metal='steel'):
    """straps from the waistband over the shoulders to the small of the back; fallen: the one (1 left, -1 right) that has slipped off and hangs in a loop at the hip"""
    sh = T.W0['shL'][:3, 3]; b = T.belt + .12; G = Ground(over); out = []
    for k in (1, -1):
        if k == fallen:
            f, h = np.array(G.ray((x * k, b, 9), (0, 0, -1))[0]), np.array(G.ray((.7 * k, b, -9), (0, 0, 1))[0]); m = np.array([T.HIP * 0 + (T.rig.p['hipx'] + 1.55) * k, b - 2.7, .1]); u = np.linspace(0, 1, 11)[:, None]; C = curve(np.array([f + [0, .05, .05], f + [.35 * k, -.9, .28], m + [-.10 * k, .30, .75], m, m + [-.12 * k, .35, -.75], h + [.45 * k, -.85, -.25], h + [0, .05, -.05]]), 14); N = nrm(np.stack([C[:, 0] * .9, 0 * C[:, 0], C[:, 2]], 1)); q = [G.ray(p + n * 3, -n, 3.6) for p, n in zip(C, N)]; C = np.array([p if h_ is None else p + n * max(0, (h_[0] - p) @ n + .09) for p, n, h_ in zip(C, N, q)]); v, fc = band(C, N, w, .05); m_ = Mesh(v, fc, mat(name)); dn = smooth(b - .3, b - 2.4, v[:, 1])[:, None]; I = T.rig.idx; W = np.tile(T.w(hips=1), (len(v), 1)) * (1 - .45 * dn); W[:, I['hip' + ('L' if k > 0 else 'R')]] += .45 * dn[:, 0]; m_.A['W'] = W; out.append(m_)
        else: pts = [(x * k, b, 2.2), (x * 1.08 * k, (sh[1] + b) / 2, 2.6), (sh[0] * .50 * k, sh[1] + .4, 1.6), (sh[0] * .52 * k, sh[1] + 1.4, -.2), (sh[0] * .46 * k, sh[1] + .3, -2.0), (.55 * k, (sh[1] + b) / 2, -2.4), (.62 * k, b, -2.2)]; out.append(strap(T, over, pts, w, name=name, n=18, bones=TRUNK, it=4))
        p, n, _ = G.ray((x * k, b + .10, 9), (0, 0, -1)); d = T.disc(p + n * .06, n, .17, .08, 5, metal); d.A['W'] = np.tile(T.near(p[None], TRUNK), (len(d.V), 1)); out.append(d)
    return join(out)


def kerchief(T, over, name='scarf', r=.20, h=.30, az=0, drop=.30, tips=1.1, out=.30, up=.0):
    """a cloth rolled round the foot of the neck and knotted; az: where the knot sits (0 front, 90 their left); out: how far off the neck"""
    nk = T.W0['neck'][:3, 3]; G = Ground(over); n = 18; A = np.radians(az) + np.linspace(0, 2 * np.pi, n, endpoint=False); C = np.array([0, 0, nk[2]]); P = []
    for a in A:
        d = np.array([np.sin(a), 0, np.cos(a)]); f = (1 + np.cos(a)) / 2; q, *_ = T.bvh.ray_cast(Vector(C + [0, nk[1] + .55, 0] + d * 4), Vector(-d), 6); R = np.linalg.norm((np.array(q) - C)[[0, 2]]) if q is not None else 1.1; P.append(C + d * (R + out + .22 * f) + [0, nk[1] + .52 + up - drop * f, 0])
    P = np.array(P)
    for _ in range(3): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    for i, p in enumerate(P):                                                              # it lies on the shoulders, not in them
        q = G.ray(p + [0, 3, 0], (0, -1, 0), 5); P[i, 1] = max(p[1], q[0][1] + h * .55) if q and q[0][1] < nk[1] + .9 else p[1]
        d = np.array([np.sin(A[i]), 0, np.cos(A[i])]); q = G.ray(P[i] + d * 5, -d, 6); P[i] = P[i] + d * max(0, (q[0] - P[i]) @ d + r * .4) if q and np.linalg.norm((q[0] - C)[[0, 2]]) < 2.1 else P[i]
    for _ in range(2): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    rng = np.random.RandomState(4); rows = []
    for k, (o, y) in enumerate(((-.3, h * .95), (.8, h * .75), (1.15, -.02), (.75, -h * .85), (-.3, -h))): j = rng.normal(0, .045, n) * (0 < k < 4); w = 1 + .16 * np.sin(A * 3 + k * 1.3); rows.append(np.stack([P[:, 0] + np.sin(A) * (r * o * w + j), P[:, 1] + y * w + j, P[:, 2] + np.cos(A) * (r * o * w + j)], 1))
    V, F = grid(np.array(rows), True); own = np.repeat(np.stack([P, P[(np.arange(n) + 1) % n]], 1).mean(1)[None], 4, 0).repeat(2, 1).reshape(-1, 3); ms = [Mesh(V, facing(V, F, own), mat(name))]
    d = np.array([np.sin(A[0]), 0, np.cos(A[0])]); k0 = P[0] + d * r * 1.1; x = np.cross([0, 1, 0], d); v, f = H.ball(k0 + d * .02, .25, 0)[0]; v = k0 + (v - k0) * [1, .85, 1]; ms.append(Mesh(v, f, mat(name)))
    for sg, l in ((1, tips), (-1, tips * .82)):
        q = np.array([k0, k0 + x * sg * .30 - np.array([0, .30, 0]) * l + d * .10, k0 + x * sg * .52 - np.array([0, .74, 0]) * l + d * .14, k0 + x * sg * .60 - np.array([0, 1.05, 0]) * l + d * .10]); hit = [G.ray(p + d * 4, -d) for p in q]; q = np.array([p if h_ is None else p + d * max(0, (h_[0] - p) @ d + .08) for p, h_ in zip(q, hit)]); v, f = band(q, np.tile(d + [0, .25, 0], (4, 1)), np.array([.12, .30, .27, .03]), .06); ms.append(Mesh(v, f, mat(name)))
    m = join(ms); m.A['W'] = np.tile(T.w(neck=.35, chest=.65), (len(m.V), 1)); return m


def dust(T, m, name='stub', at=(1.18, 1.9), seed=3, k=.9):
    """dabs of flour on the forearms"""
    t = T.armt(m.V[:, :]) if False else np.clip(T.armt(), -1, 9)[np.clip(m.A['id'][:, 0].round().astype(int), 0, 13379)]; q = m.V * 2.6 + seed; z = np.sin(q[:, 0] * 1.3 + np.sin(q[:, 1] * 1.7)) + np.sin(q[:, 1] * 1.1 + 2 * np.sin(q[:, 2])) ; m.A[name] = (k * smooth(.15, .75, z) * smooth(at[0], at[0] + .1, t) * smooth(at[1] + .1, at[1], t))[:, None]; return m


def stand(T, name='jacket', h=.62, r=.16, gap=9, n=16, drop=0.0):
    """a chef's stand-up collar, open by a finger in front"""
    nk = T.W0['neck'][:3, 3]; A = np.radians(np.linspace(gap, 360 - gap, n)); y0 = nk[1] + .12 + drop; C = np.array([0, 0, nk[2] - .02]); R = []
    for a in A: d = np.array([np.sin(a), 0, np.cos(a)]); q = C + [0, y0 + .25, 0]; p, *_ = T.bvh.ray_cast(Vector(q + d * 4), Vector(-d), 6); R.append(np.linalg.norm((np.array(p) - q)[[0, 2]]) if p is not None else 1.1)
    R = np.convolve(np.r_[R[0], R, R[-1]], [.25, .5, .25], 'valid') + r; b = (1 - np.cos(A)) / 2; rows = [np.stack([np.sin(A) * (R + o), C[1] + y0 + y * (1 + .25 * b) + .16 * b, C[2] + np.cos(A) * (R + o)], 1) for o, y in ((.12, -.12), (.10, h * .5), (.05, h), (-.05, h + .02), (-.10, h * .4))]; V, F = grid(np.array(rows)); F = facing(V[:n * 2], F[:(n - 1) * 2], C + [0, y0, 0]) if False else F
    t = V[F[:(n - 1) * 2]]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); F = F if (nn * (t.mean(1) - (C + [0, y0, 0]))).sum() > 0 else F[:, ::-1]; return Mesh(V, F, mat(name), W=np.tile(T.w(neck=.4, chest=.6), (len(V), 1)))


def double(T, V, top=None, x=.62, n=4, step=.92, r=.13, name='button', edge='jacket', y0=None):
    """two rows of buttons and the edge of a double-breasted jacket on the front of the garment V"""
    nk = T.W0['neck'][1, 3]; top = nk - .95 if top is None else top; ys = [top - step * i for i in range(n)]; m = T.buttons(V, [y for y in ys] * 2, x, r, name) if False else join([T.buttons(V, ys, x * k, r, name) for k in (1, -1)])
    y1 = T.belt - .3 if y0 is None else y0; pts = [(.12, nk - .05, 9), (.75, nk - .55, 9), (1.02, nk - 1.3, 9), (1.02, (nk + y1) / 2, 9), (1.0, y1, 9)]; c = curve(np.array(pts), 12); q = [T.front(V, p[1], p[0]) for p in c]; P, N = np.array([a for a, _ in q]), np.array([b for _, b in q]); v, f = band(P + N * .0, N, .07, .06); e = Mesh(v, f, mat(edge), W=T.near(v, TRUNK)); m.add(e); return m


def towel(T, over, a=62, w=.62, l=3.0, name='towel', stripe='stripe', up=.32, seed=1):
    """a kitchen towel pushed through the apron's string at the hip; a: where round the waist (degrees, 90 their left)"""
    bv = Ground(over); t = bv.t; y0 = T.belt; Y = np.concatenate([[y0 + .02, y0 + up, y0 + up * .9], y0 - np.array([.25, .9, 1.6, 2.1, 2.3, 2.55, 2.75]) * l / 2.75]); x = np.linspace(-1, 1, 5); rows = []; rng = np.random.RandomState(seed); R0 = 0
    for i, y in enumerate(Y):
        R = max(T.outer(t, y, np.radians(a + d), (0, -.1), .8) for d in (-12, 0, 12)); R0 = max(R, R0 if i > 2 else R); g = (.06, .10, .24)[i] if i < 3 else .24 + .05 * (i - 2); s = np.radians(a) + x * w * (1 + .10 * i / 9) / R0; f = np.array([0, .10, -.02, .12, 0]) * min(1, i / 4); rows.append(np.stack([np.sin(s) * (R0 + g + f), np.full(5, y) + rng.normal(0, .02, 5), -.1 + np.cos(s) * (R0 + g + f)], 1))
    V, F = grid(np.array(rows)); F = facing(V, F, np.array([0, y0 - 1, -.1])); M = np.full(len(F), mat(name)); r = np.arange(len(F)) // 8; M[(r == 6) | (r == 8)] = mat(stripe) if False else mat(stripe); M[r == 7] = mat(name); m = Mesh(V, F, M); az = np.full(len(V), np.radians(a)); m.A['W'] = T.hangweights(V, az, ()); m.rim(.08, mat=None); return m


def leg_ring(T, S, t, r, n=10):
    """points round the shin at t (1 knee .. 2 ankle)"""
    k, a = T.W0['knee' + S][:3, 3], T.W0['ankle' + S][:3, 3]; c = k + (a - k) * (t - 1); A = np.linspace(0, 2 * np.pi, n, endpoint=False); return c + np.stack([np.cos(A) * r, np.zeros(n), np.sin(A) * r + .02], 1)


def sock(T, S, t0=1.62, t1=2.02, r=.66, name='sock', n=9):
    rows = [leg_ring(T, S, t, q, n) for t, q in ((t0, r * 1.02), ((t0 + t1) / 2, r * .94), (t1, r * 1.0), (t1 + .06, r * .80))]; rows[1][:, 1] += np.random.RandomState(2).normal(0, .06, n); V, F = grid(np.array(rows), True); F = facing(V, F, np.array([0, V[:, 1].mean(), 0]) + T.W0['ankle' + S][:3, 3] * [1, 0, 1]); W = np.zeros((len(V), len(T.rig.names))); t = np.repeat([.0, .1, .6, .9], n); W[:, T.rig.idx['knee' + S]] = 1 - t; W[:, T.rig.idx['ankle' + S]] = t; return Mesh(V, F, mat(name), W=W)


def boot(T, S, top=1.22, r=1.0, name='boot', sole='sole', band_='bootband', n=11):
    """a rubber boot up to the calf"""
    sh = T.shoe(S, upper=name, sole=sole, lace=None, W=1.3, L=1.14, heel=.34, h=1.12, toe=1.25); rows = [leg_ring(T, S, t, q, n) for t, q in ((top, r * .92), (top, r * 1.12), (top + .05, r * 1.13), (top + .06, r * 1.04), (1.5, r * 1.0), (1.72, r * .88), (1.88, r * .82), (1.98, r * .66), (2.06, r * .42))]; rows[-1][:, 2] += .1; j = np.random.RandomState(3).normal(0, .045, (len(rows), n)); 
    for i in range(4, 8): rows[i][:, [0, 2]] += j[i][:, None] * nrm(rows[i] - rows[i].mean(0))[:, [0, 2]]
    V, F = grid(np.array(rows), True); F = facing(V, F, V.mean(0) * [1, 0, 1] + [0, 0, 0] + np.array([0, 1, 0]) * V[:, 1].mean()); M = np.full(len(F), mat(name)); M[:n * 6] = mat(band_); W = np.zeros((len(V), len(T.rig.names))); t = np.repeat([0, 0, 0, 0, 0, .15, .45, .8, 1], n); W[:, T.rig.idx['knee' + S]] = 1 - t; W[:, T.rig.idx['ankle' + S]] = t; m = Mesh(V, F, M, W=W); m.add(sh); return m


def glove(T, S, t=1.5, r=.86, name='glove', n=10):
    """the wide cuff of a rubber glove (its hand is the hand itself in the glove's colour)"""
    M = T.W0['el' + S]; f = T.rig.p['fore']; k = 1 if S == 'L' else -1; a = np.linspace(0, 2 * np.pi, n, endpoint=False); rows = np.array([[(np.cos(x) * q * k, -(tt - 1) * f, np.sin(x) * q) for x in a] for tt, q in ((t, r * .84), (t, r * 1.02), (t + .05, r * 1.02), (t + .06, r * .92), (t + .3, r * .78), (t + .45, r * .72))]); V, F = grid(rows, True); V = V @ M[:3, :3].T + M[:3, 3]; c = M[:3, 3] - M[:3, 1] * (t + .2 - 1) * f; F = facing(V, F, c); W = np.zeros((len(V), len(T.rig.names))); h = np.clip((np.repeat([t, t, t + .05, t + .06, t + .3, t + .45], n) - 1) * 3, 0, 3)
    I = T.rig.idx; names = ['el', 'foA', 'foB', 'hand']
    for i in range(3): w = np.clip(1 - np.abs(h - i), 0, 1); W[:, I[names[i] + S]] += w
    W[:, I['hand' + S]] += np.clip(h - 2, 0, 1); W /= W.sum(1, keepdims=True); return Mesh(V, F, mat(name), W=W)


# --------------------------------------------------------------------------------------------------------------- the head
class Ring:
    """where a hat sits: a tilted plane through the skull. f, b: elevation of its edge in front and behind (degrees), roll: more on one ear"""
    def __init__(s, p, f=46, b=14, gap=.07, roll=0.0, n=28, round_=.35):
        sc = p.sc; F, K = sc.at(0, f, gap)[0], sc.at(180, b, gap)[0]; fw = nrm(F - K); r = np.radians(roll); x = np.array([np.cos(r), np.sin(r), 0]); x = nrm(x - fw * (x @ fw)); s.up = np.cross(fw, x); s.x, s.fw, s.c, s.n = x, fw, (F + K) / 2, n; s.az = np.linspace(0, 2 * np.pi, n, endpoint=False); s.d = np.sin(s.az)[:, None] * x + np.cos(s.az)[:, None] * fw; R = []
        for d in s.d: q = sc.bvh.ray_cast(Vector(s.c + d * 9), Vector(-d), 9); R.append(np.linalg.norm(np.array(q[0]) - s.c) if q[0] is not None else 1.6)
        R = np.array(R)
        for _ in range(4): R = np.maximum(R * .5 + (np.roll(R, 1) + np.roll(R, -1)) * .25, (np.roll(R, 1) + np.roll(R, -1)) / 2)
        a, b_ = R[[n // 4, 3 * n // 4]].mean(), R[[0, n // 2]].mean(); e = a * b_ / np.sqrt((b_ * np.sin(s.az)) ** 2 + (a * np.cos(s.az)) ** 2); s.R = np.maximum(R, R * (1 - round_) + e * round_) + gap
    def row(s, k, h, out=0.0, lean=(0, 0), jit=0.0):
        """a ring of points: radius factor k, height h over the edge"""
        return s.c + s.up * np.reshape(h, (-1, 1)) + s.d * (s.R * k + out + jit)[:, None] + s.x * lean[0] + s.fw * lean[1]


def built(p, rows, name, k=None, cap=None, bone='head', under=None):
    """rings of points -> a closed piece (v, f, material, share of the bone that swings)"""
    P = np.array(rows); r, n = P.shape[:2]; V, F = grid(P, True); c = P.mean((0, 1)); mid = P.mean(1); own = np.repeat(mid[:-1] * .5 + mid[1:] * .5, 2 * n, 0); F = facing(V, F, own); w = np.zeros(len(V)) if k is None else np.repeat(k, n)
    if cap is not None: V = np.concatenate([V, [cap]]); w = np.append(w, 1.0 if k is not None else 0); i = (r - 1) * n; top = np.array([(i + j, i + (j + 1) % n, len(V) - 1) for j in range(n)]); top = facing(V, top, mid.mean(0)); F = np.concatenate([F, top])
    return (V, F, name, w if k is not None else 'head')


def height(p, R):
    """how high the skull, with the hair that grows on it, stands over the plane of the hat's edge"""
    h = [0.0]
    for u in (0, .25, .5, .7):
        for d, r in zip(R.d[::2], R.R[::2]):
            o = R.c + d * r * u; q = p.sc.bvh.ray_cast(Vector(o + R.up * 6), Vector(-R.up), 6); h.append((np.array(q[0]) - R.c) @ R.up if q[0] is not None else 0)
    return max(h)


def under(p, hat, hair, room=.05):
    """the hair that a hat presses down: over the hat's edge it stays inside the crown, below it it swells out again. -> hat + hair"""
    R = p.ring; out = []
    for m in hair:
        v = np.array(m[0], float); q = v - R.c; h = q @ R.up; r = q - h[:, None] * R.up; l = np.linalg.norm(r, axis=1); a = np.arctan2(r @ R.x, r @ R.fw) % (2 * np.pi)
        lim = np.interp(a, np.append(R.az, 2 * np.pi), np.append(R.R, R.R[0])) - room; s = np.clip((h + .56) / .32, 0, 1); s = s * s * (3 - 2 * s); k = 1 - s + s * np.minimum(1, lim / np.maximum(l, 1e-6)); out.append((R.c + h[:, None] * R.up + r * k[:, None],) + tuple(m[1:]))
    return hat + out


def toque(p, f=47, b=16, h=.95, shape=((1.02, .02), (1.30, .22), (1.52, .66), (1.48, 1.08), (1.10, 1.40), (.52, 1.50)), pleats=13, amp=.10, lean=(.05, -.35), sag=(0, 0, 0), top=1.46, band='band', cap='cap', seed=1, gap=.07, roll=0.0, jit=.03, flare=.02):
    """a cook's hat: a stiff band and a crown of pleats that puffs out above it. shape: (radius, height over the band); lean: where the crown goes; sag: (side, front, down) how it flops"""
    R = Ring(p, f, b, gap, roll, pleats * 2); p.ring = R; g = np.random.RandomState(seed); n = R.n; s = np.where(np.arange(n) % 2, 1, -1.0); big = 1 + g.normal(0, .06, n // 2).repeat(2)
    lo = [R.row(1, 0.0, -.10), R.row(1, 0.0, .0), R.row(1 + flare, h, .02), R.row(1 + flare, h + .02, -.10)]; out = [built(p, lo, band)]; rows, ks = [], []; T = shape[-1][1]
    for i, (k, y) in enumerate(shape):
        u = y / T; a = amp * (1.25, 1.0, .75, .55, .5, .3)[min(i, 5)]; j = g.normal(0, jit, n) * (i > 0); rad = k * (1 + a * s) * (1 + (big - 1) * min(1, u * 1.6)); q = R.row(rad, h + y + j * 1.2 + (.05 * s if 0 < i < 4 else 0) - (.02 if i == 0 else 0), 0, (lean[0] * u, lean[1] * u), j); side = np.clip((np.sin(R.az) * np.sign(sag[0] or 1) + 1) / 2, 0, 1); q = q + R.x * sag[0] * u * u + R.fw * sag[1] * u * u - np.array([0, 1, 0]) * (sag[2] * u ** 1.5 * side ** 1.5)[:, None]; rows.append(q); ks.append(min(1, u * .9))
    c = R.c + R.up * (h + top) + R.x * (lean[0] + sag[0]) + R.fw * (lean[1] + sag[1]) - np.array([0, 1, 0]) * sag[2] * .4; out.append(built(p, rows, cap, np.array(ks), c)); p.hair_pivot = (R.c + R.up * h * .9).tolist(); return out


def beanie(p, f=50, b=2, tall=1.35, name='hat', brim='band', ribs=11, seed=2, tip=(0, -.25)):
    """a knitted cap with a turned-up brim"""
    R = Ring(p, f, b, .05, 0, ribs * 2); p.ring = R; s = np.where(np.arange(R.n) % 2, 1, -1.0) * .022; g = np.random.RandomState(seed); out = [built(p, [R.row(1 + s, -.06, -.08), R.row(1 + s, -.08, .12), R.row(1 + s, .22, .19), R.row(1 + s, .50, .13), R.row(1 + s, .52, -.04)], brim)]
    rows = [R.row(k * (1 + s * z), y + g.normal(0, .02, R.n), .02, (tip[0] * y / tall, tip[1] * y / tall)) for k, y, z in ((1.0, .44, 1), (1.05, .72, 1), (.96, 1.05, .8), (.70, tall, .5), (.30, tall + .14, .2))]; out.append(built(p, rows, name, None, R.c + R.up * (tall + .16) + R.fw * tip[1])); return out


def flatcap(p, f=44, b=12, name='hat', seed=3, roll=4, peak=.72):
    """a flat cap: a wide soft crown pulled down on a short peak"""
    R = Ring(p, f, b, .06, roll, 24); p.ring = R; g = np.random.RandomState(seed); front = np.clip(np.cos(R.az), 0, 1) ** 1.5; out = [built(p, [R.row(1, -.02, -.08), R.row(1, -.03, .03), R.row(1, .30, .05), R.row(1, .32, -.05)], name)]; rows = []
    for k, y, o in ((1.02, .26, 0), (1.20, .42, .04), (1.24, .66, .06), (1.02, .92, .0), (.55, 1.04, 0)): rows.append(R.row(k * (1 + .06 * front) + g.normal(0, .018, R.n), y * (1 - .42 * front) + g.normal(0, .025, R.n), o, (0, .10)))
    def over(q, d=.24):                                                                    # never lower than the hair
        h = p.sc.bvh.ray_cast(Vector(q + R.up * 4), Vector(-R.up), 9); return q if h[0] is None else q + R.up * max(0, (np.array(h[0]) - q) @ R.up + d)
    rows[2:] = [np.array([over(q) for q in r]) for r in rows[2:]]
    out.append(built(p, rows, name, None, over(R.c + R.up * .98 + R.fw * .05, .30))); a = np.radians(np.linspace(-62, 62, 9)); d = np.sin(a)[:, None] * R.x + np.cos(a)[:, None] * R.fw; r0 = np.interp(a % (2 * np.pi), np.append(R.az, 2 * np.pi), np.append(R.R, R.R[0])); e = np.cos(np.linspace(-np.pi / 2, np.pi / 2, 9)) ** .55; q = lambda r, y: R.c + d * np.reshape(r, (-1, 1)) + R.up * np.reshape(y, (-1, 1)); rows = [q(r0 - .06, .20), q(r0 + .10 + peak * e * .55, .14 - .10 * e), q(r0 + .10 + peak * e, .02 - .24 * e), q(r0 + .06 + peak * e, -.05 - .24 * e), q(r0 - .06, .02)]
    V, F = grid(np.array(rows)); F = facing(V, F, np.tile(R.c + R.fw * (r0[4] + .3) + R.up * .03, (len(F), 1))); out.append((V, F, name)); return out


def paper(p, f=66, b=40, h=.62, name='cap', roll=-7, seed=1):
    """a small folded paper cap: a boat with a crease along its top"""
    R = Ring(p, f, b, .05, roll, 20); p.ring = R; w = np.abs(np.sin(R.az)); g = np.random.RandomState(seed); rows = [R.row(1, 0, -.08), R.row(1, -.02, .03), R.row(1.03, h * .62, .07), R.row(1.02, h * .64, .0)]; out = [built(p, rows, 'band')]; top = []
    for k, y in ((.98, .5), (.92, 1.0), (.5, 1.15)): z = np.where(np.arange(R.n) % 2, 1, -1) * .008; q = R.c + R.up * (h * y * (1 + .18 * np.cos(R.az) ** 2))[:, None] + np.sin(R.az)[:, None] * R.x * (R.R * k * (1 - .55 * max(0, y - .45)))[:, None] + np.cos(R.az)[:, None] * R.fw * (R.R * min(1, k + .06) * (1 + z))[:, None]; top.append(q)
    out.append(built(p, top, name, None, R.c + R.up * h * 1.02)); return out


def headscarf(p, name='scarf', w=(.46, .20), lift=.12, knot=(158, -14), tails=(1.5, 1.2), seed=2):
    """a cloth folded into a broad band, tied behind the ear: the hair shows in front and behind"""
    n = 26; az = np.linspace(-180, 180, n, endpoint=False); el = np.interp(np.abs(az), [0, 40, 70, 95, 120, 150, 180], [63, 57, 44, 27, 8, -10, -17]); hw = np.degrees(np.interp(np.abs(az), [0, 60, 110, 180], [w[0], w[0] * .92, w[1] * 1.3, w[1]])) * .62; g = np.random.RandomState(seed); rows = []
    for t, l in ((-1.0, -.06), (-1.0, .5), (-.45, 1.0), (.05, .72), (.5, 1.05), (1.0, .5), (1.0, -.06)): rows.append(p.sc.at(az, el + hw * t, 0) if False else np.array([p.sc.at(a, e, lift * l + .02 + (g.normal(0, .012) if abs(t) < 1 else 0))[0] for a, e in zip(az, el + hw * t)]))
    P = np.array(rows)
    for _ in range(2): P = P * .5 + (np.roll(P, 1, 1) + np.roll(P, -1, 1)) * .25
    V, F = grid(P, True); F = facing(V, F, H.C); out = [(V, F, name)]; c = p.sc.at([knot[0]], [knot[1]], [.22])[0]; d = nrm(c - H.C); v, f = H.ball(c, .24, 0)[0]; out.append((v, f, name)); x = nrm(np.cross([0, 1, 0], d))
    for sg, l, o in ((1, tails[0], .35), (-1, tails[1], .1)): q = np.array([c, c + x * sg * .32 + d * .20 - np.array([0, .10, 0]), c + x * sg * (.42 + o * .2) + d * .30 - np.array([0, .55 * l, 0]), c + x * sg * .5 + d * .26 - np.array([0, 1.0 * l, 0])]); v, f = band(q, np.tile(d + [0, .3, 0], (4, 1)), np.array([.10, .24, .30, .20]), .045); out.append((v, f, name, 'hairB')); v2, f2 = v - d * .012, f[:, ::-1]; out.append((v2, f2, name, 'hairB'))
    p.hair_pivot = c.tolist(); return out


def below(p, top=26, bottom=-6, az=(74, 180), n=6, w=.36, t=.22, lift=.12, flick=.0, seed=5, name='hair', wild=1.0):
    """the hair that shows under a hat: tufts from the ear round to the nape, their ends flicking out"""
    s = p.sc; R = np.random.RandomState(seed); L = []
    for k in (1, -1):
        for i in range(n):
            a = az[0] + (az[1] - az[0]) * (i + (.25 if k > 0 else .4)) / n; j = R.rand(4) - .5; e = bottom if 100 < a else bottom + 14; L.append(s.lock([(k * a, top + 6, .02), (k * (a + 3 + j[0] * 8), top - 8, lift * (1 + j[1])), (k * (a + 6 + j[2] * 10), (top + e) / 2 - 3, lift), (k * (a + 9 + 14 * j[3]), e + j[0] * 8, lift * .6 + flick * (.6 + j[1]))], w * (1 + .3 * j[2]), t, 6, base=.8, tip=.2))
    return [(v, f, name, 'head') for v, f in L]


def fore(p, el=44, n=4, span=(-34, 30), w=.24, t=.14, l=12, name='hair', seed=8, side=1):
    """a few locks on the forehead under a hat's edge"""
    s = p.sc; R = np.random.RandomState(seed); L = []
    for i in range(n): a = span[0] + (span[1] - span[0]) * i / max(1, n - 1); j = R.rand(3) - .5; L.append(s.lock([(a, el + 8, .02), (a + side * 5, el, .10), (a + side * (11 + 6 * j[0]), el - l * (.7 + .5 * j[1]), .10), (a + side * (20 + 8 * j[2]), el - l * 1.1, .05)], w, t, 6, base=.8, tip=.15))
    return [(v, f, name, 'head') for v, f in L]


def fringe(p, name='hair'):
    """an unruly fringe pushed to one side by a hat that is too big"""
    s = p.sc; return [(v, f, name, 'head') for v, f in (s.lock([(-24, 50, .02), (-16, 42, .14), (-4, 34, .16), (10, 30, .08)], .30, .17, 7, base=.8, tip=.1), s.lock([(-6, 50, .02), (4, 43, .16), (17, 36, .18), (32, 33, .10)], .32, .18, 7, base=.8, tip=.1), s.lock([(16, 50, .02), (26, 42, .12), (37, 34, .12), (48, 28, .06)], .26, .15, 6, base=.8, tip=.1), s.lock([(-38, 48, .02), (-34, 38, .10), (-26, 29, .10), (-19, 25, .04)], .24, .14, 6, base=.8, tip=.1), s.lock([(-50, 44, .02), (-50, 32, .10), (-46, 20, .08)], .24, .14, 6, base=.8, tip=.1))]


def freckles(p, name='freckle', seed=1, n=9, r=.045):
    """dots on nose and cheeks: small flat plates that ride on the skin (for spec['bound'])"""
    g = np.random.RandomState(seed); V, F = [], []; a = np.linspace(0, 2 * np.pi, 5, endpoint=False)
    for sg in (1, -1):
        for i in range(n):
            x, y = sg * (.30 + .85 * g.rand()), p.v0[p.lm_nose][1] + .30 * (g.rand() - .2) + .12; q = p.sk.ray([x, y, 6], [0, 0, -1], 12)
            if q is None: continue
            n_ = q[1]; u = nrm(np.cross([0, 1, 0], n_)); v = np.cross(n_, u); o = len(V); k = r * (.7 + .7 * g.rand()); V += [q[0] + n_ * .012 + (np.cos(b) * u + np.sin(b) * v) * k for b in a]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3), (o, o + 3, o + 4)]
    return np.array(V), np.array(F), name
