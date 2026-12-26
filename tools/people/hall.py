"""Sunday best: what the guests of the trattoria wear (functions on a Tailor), and what sits on their heads and noses (functions on a Portrait)."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import hair as H
import mh
from face import curve
from mesh import Mesh, grid, join
from garments import mat
from rig import smooth, nrm
from shell import ridge
from trade import Ground, band, facing, strap, TRUNK


# ----------------------------------------------------------------------------------------------------------------- the baby
def chubby(T, arm=((0, 1), (.30, 1.10), (.62, 1.22), (.86, 1.16), (.98, .98), (1.14, 1.24), (1.34, 1.34), (1.50, 1.26), (1.585, 1.02), (1.68, 1.22), (1.82, 1.24), (1.945, .88), (2.05, 1.05)),
           leg=((0, 1.05), (.25, 1.12), (.50, 1.16), (.62, .98), (.76, 1.12), (.92, 1.08), (1.05, 1.10), (1.30, 1.22), (1.52, 1.24), (1.72, 1.22), (1.86, .98), (1.95, 1.12), (2.05, 1.06))):
    """rolls of baby fat: the body's own arms and legs swell and are tied off by creases. (t, factor), t: 0 shoulder / hip, 1 elbow / knee, 2 wrist / ankle"""
    G, W0, r = T.bm.G, T.W0, T.rig.p; P = T.P; V = P.copy()
    for S in 'LR':
        for b, g, a0, L, prof in (('sh', G['sh' + S], 0, r['up'], arm), ('el', G['el' + S] + .5 * G['hand' + S], 1, r['fore'], arm), ('hip', G['hip' + S], 0, r['thigh'], leg), ('knee', G['knee' + S], 1, r['shin'], leg)):
            M = W0[b + S]; q = (P - M[:3, 3]) @ M[:3, :3]; t = a0 - q[:, 1] / L; c = curve(np.array(prof, float), 80); k = np.interp(t, c[:, 0], c[:, 1]); q[:, 0] *= k; q[:, 2] *= k; V += (q @ M[:3, :3].T + M[:3, 3] - P) * g[:, None]
    T.P = V; T.bvh = BVHTree.FromPolygons(V[:13380].tolist(), T.bodyF.tolist())


def romper(T, name='romper', ease=.16, sl=.44, lg=.42, seed=2):
    """one piece with puffed sleeves and legs, gathered at the elastics, over a round belly and a nappy"""
    S, r = T.S, T.rig.p; y, az = S.y, S.az; hy = T.W0['hipL'][1, 3]; V = T.soft(12); tr = 1 - np.clip(S.arm, 0, 1); c = np.cos(np.radians(az)); H_ = np.zeros(len(V)); g = np.random.RandomState(seed)
    nappy = np.exp(-((y - (hy + .5)) / 1.3) ** 2) * (.26 + .42 * smooth(.2, -.9, c)); belly = np.exp(-((y - (hy + 2.9)) / 2.0) ** 2) * .34 * smooth(-.2, .9, c); V = V + S.N * (ease + (nappy + belly) * tr)[:, None]
    for k in 'LR':
        V = T.tube(V, k, 'arm', [(0, 0), (.05, .9), (.14, 1.45), (.27, 1.58), (.38, 1.40), (sl, 1.18), (2.2, 1.16)]); V = T.tube(V, k, 'leg', [(0, 0), (.02, 1.9), (.14, 2.30), (.28, 2.28), (.38, 2.0), (lg, 1.80), (2.2, 1.78)])
        for limb, e, n, R, w, h in (('arm', sl, 9, 1.4, .34, .22), ('leg', lg, 12, 2.1, .42, .26)):
            F = [([(e + .02, a, 1), (e - .10, a + g.normal(0, 6), .9), (e - .22 - .06 * g.rand(), a + g.normal(0, 10), 0)], w, h * (.8 + .5 * g.rand()), 0) for a in np.arange(n) * 360 / n]; H_ = np.maximum(H_, T.limbfolds(k, limb, F, R, 1.0, seed))
    top = T.W0['neck'][1, 3] - .15; Q = lambda path, w, h, lean=0: ridge(-y, az * .045, [(-a, b * .045, d) for a, b, d in path], w, h, lean, wrap=360 * .045)
    for i in range(12): a = -180 + 30 * i + 15; H_ = np.maximum(H_, Q([(top - .2, a, .9), (top - 1.5, a * 1.02, .8), (top - 3.0 - g.rand(), a * 1.03, 0)], .48, .17) * tr)          # gathered under the collar
    for sg in (1, -1): H_ = np.maximum(H_, Q([(hy + .3, 46 * sg, .8), (hy + 1.2, 74 * sg, 1), (hy + 1.9, 104 * sg, .2)], .55, .22, .3 * sg) * tr); H_ = np.maximum(H_, Q([(hy + 1.2, 128 * sg, .3), (hy + 2.1, 156 * sg, 1), (hy + 2.5, 178 * sg, .5)], .6, .22, .3) * tr)
    V = T.out(V, H_); t = np.where(S.a['L'] > S.a['R'], S.at['L'], S.at['R']); l = np.where(S.l['L'] > S.l['R'], S.lt['L'], S.lt['R']); T.last = V
    return T.cloth(V, name, [np.where(S.arm > .5, sl - t, 1.0), np.where(S.leg > .5, lg - l, 1.0), np.where(S.arm > .4, 1.0, top + .55 - y)], rim=.10)


def frill(T, over, S, limb, t, out=.30, h=.42, n=11, name='collar', seed=0):
    """the ruffle below an elastic, laid round the sleeve or leg it ends"""
    b, L = ('sh', T.rig.p['up']) if limb == 'arm' else ('hip', T.rig.p['thigh']); M = T.W0[b + S]; G = Ground(over); m = n * 2; A = np.linspace(0, 2 * np.pi, m, endpoint=False); X, Y, Z = M[:3, 0], M[:3, 1], M[:3, 2]; c = M[:3, 3] - Y * t * L; R = []
    for a in A: d = np.cos(a) * X + np.sin(a) * Z; q = G.ray(c + Y * .06 + d * 5, -d, 5); R.append(5 - q[2] if q else np.nan)
    R = np.array(R); ok = ~np.isnan(R); R = np.interp(np.arange(m), np.where(ok)[0], R[ok]); R = (np.roll(R, 1) + R * 2 + np.roll(R, -1)) / 4; g = np.random.RandomState(seed + (S == 'R')); z = np.where(np.arange(m) % 2, 1, -1.0); rows = []
    for y, r, k in ((.05, -.10, 0), (.04, .07, 0), (-.03, .10, .3), (-h * .55, out * .6, .7), (-h, out, 1.0)): j = g.normal(0, .03, m) * k; rows.append(c + Y * (y + j)[:, None] + (np.cos(A)[:, None] * X + np.sin(A)[:, None] * Z) * (R + r + z * .10 * k + j)[:, None])
    V, F = grid(np.array(rows), True); F = facing(V, F, np.tile(c, (len(F), 1))); return Mesh(V, F, mat(name), W=T.near(V))


def peter(T, over, name='collar', w=1.25, t=.09, front=7, back=176, n=9, drop=0.0):
    """a round collar in two leaves, lying on the garment below"""
    nk = T.W0['neck'][:3, 3]; G = Ground(over); out = []; u = np.linspace(0, 1, n)
    for sg in (1, -1):
        A = np.radians(front + (back - front) * u); ww = w * (1 - .35 * np.sin(np.pi * u) ** 2) * np.interp(u, [0, .06, .18, .85, .95, 1], [.50, .82, 1, 1, .82, .50]); rows = []
        for s_, l in ((-.10, .0), (.0, t), (.5, t * 1.25), (.96, t * 1.1), (1.0, -.02)):
            r = []
            for a, q in zip(A, ww):
                f = (1 + np.cos(a)) / 2; o = np.array([np.sin(a) * sg, 0, np.cos(a)]); p = nk + [0, .28 - .25 * f - drop, 0] + o * (1.75 + .55 * s_ * q) + np.array([0, -.95 * f - .28, 0]) * s_ * q
                h, nn = G.near(p); r.append(h + nn * l + o * .02)
            rows.append(r)
        P = np.array(rows); V, F = grid(P); F = facing(V, F, np.tile(nk - [0, 1.5, 0], (len(F), 1))); out.append(Mesh(V, F, mat(name), W=T.near(V, TRUNK + ('neck',))))
    return join(out)


def tied(c, x, y, z, k=1.0, name='ribbon', bone='head', tails=0.0):
    """a tied bow: two full loops with a crease, a knot, and (tails > 0) two ends. x, y, z: its sideways, up and forward -> pieces for a head's locks"""
    c, B = np.asarray(c, float), np.stack([x, y, z], 1); V, F = [], []
    for sg in (1, -1):
        o = len(V); q = np.array([(.08, .11, .05), (.08, -.11, .05), (.40, .24, .20), (.40, -.22, .20), (.80, .38, .06), (.86, -.30, .06), (.46, .02, .30), (.08, .09, -.08), (.08, -.09, -.08), (.78, .34, -.12), (.84, -.28, -.12), (.95, .04, .02)]) * [sg, 1, 1]; V += q.tolist()
        f = [(0, 1, 6), (0, 6, 2), (1, 3, 6), (2, 6, 4), (6, 3, 5), (6, 5, 11), (6, 11, 4), (0, 2, 7), (2, 9, 7), (2, 4, 9), (1, 8, 3), (3, 8, 10), (3, 10, 5), (4, 11, 9), (11, 10, 9), (5, 10, 11), (7, 9, 10), (7, 10, 8)]; F += [tuple(o + i for i in (t[::-1] if sg > 0 else t)) for t in f]
        if tails:
            o = len(V); l = tails; q = np.array([(.05, -.05, .06), (.20, -.02, .10), (.30, -.55 * l, .16), (.58, -.45 * l, .12), (.40, -1.0 * l, .10), (.80, -.90 * l, .04), (.52, -.80 * l, .10)]) * [sg, 1, 1]; V += q.tolist(); F += [tuple(o + i for i in (t if sg > 0 else t[::-1])) for t in ((0, 2, 3), (0, 3, 1), (2, 4, 6), (2, 6, 3), (3, 6, 5))]
    o = len(V); q = np.array([(-.15, .15, .10), (.15, .15, .10), (.15, -.15, .10), (-.15, -.15, .10), (-.11, .11, .26), (.11, .11, .26), (.11, -.11, .26), (-.11, -.11, .26)]); V += q.tolist(); F += [tuple(o + i for i in t) for t in ((4, 7, 6), (4, 6, 5), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0))]
    V = np.array(V) * k; F = np.array(F); t3 = V[F]; nn = np.cross(t3[:, 1] - t3[:, 0], t3[:, 2] - t3[:, 0]); return (c + V @ B.T, F, name, bone)
