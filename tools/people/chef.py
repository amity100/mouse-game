"""The chef, the rat's great adversary: a bull of a man, made with chisels of his own. Barrel chest, belly over the apron string, forearms like
hams, a heavy jaw, a brow ridge with angry brows, a hooked nose over a curled moustache, a tall pleated hat, a red neckerchief."""
import numpy as np
from mathutils import Vector
import hair as H, styles as ST, trade as W
from face import curve, tube, mirrored
from garments import mat
from head import LM
from mesh import Mesh, grid, join
from rig import smooth, nrm

ROLL = .86                        # where his rolled sleeves end (1: the elbow)


# ------------------------------------------------------------------------------------------------------------------ the bones of his face
def beak(hump=.17, tip=.15, droop=.13, bridge=.95, ball=1.10, wing=1.0, round_=.105):
    """a big hooked nose the way he is painted: a narrow bridge with a hump, that widens into a heavy round ball hanging over the moustache; the wings are small, sit behind it and higher (decimetres of the raw head).
    bridge, ball, wing: how wide each becomes, against what the head had"""
    def f(v, s):
        n, t, b = s.lm['nasion'], s.lm['nosetip'], s.lm['subnasale']; x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; u = (n[1] + .12 - y) / (n[1] + .12 - t[1]); o = v.copy()
        a = np.exp(-(x / np.interp(u, [0, .5, .9, 1.4], [.13, .15, .25, .26])) ** 4) * smooth(-.35, .1, u) * smooth(1.62, 1.25, u) * smooth(b[2] - .22, b[2] - .02, z)
        w = np.exp(-(x / np.interp(u, [0, .5, .9, 1.4], [.24, .27, .34, .34])) ** 6) * smooth(-.30, .12, u) * smooth(1.55, 1.25, u) * smooth(b[2] - .30, b[2] - .10, z)          # the nose with its wings: what is made narrower
        q = np.linalg.norm((v - t + [0, .01, .07]) / [.17, .17, .20], axis=1); k = smooth(1.25, .55, q); side = smooth(.09, .17, x) * smooth(.62, .85, u) * (1 - k)
        nar = np.interp(u, [-.2, .15, .62, .95], [1, bridge, bridge * 1.04, ball]); nar = nar + (wing - nar) * side; o[:, 0] = v[:, 0] * (1 + (nar - 1) * w)
        o[:, 2] += a * (hump * np.exp(-((u - .42) / .24) ** 2) + tip * smooth(.45, 1.0, u)); o[:, 1] -= a * droop * smooth(.35, 1.05, u) * (1 - .55 * side); o[:, 2] -= .05 * side * w
        c = t + [0, -.02 - droop * .9, tip * .45]; d = o - c; l = np.linalg.norm(d, axis=1, keepdims=True); o += d / np.maximum(l, 1e-6) * (round_ * k)[:, None]; return o          # (the ball swells evenly to all sides)
    return f


def shelf(out=.13, down=.05, h=.13):
    """the ridge of bone the brows grow on, hanging over the eyes, with a hollow over it"""
    def f(v, s):
        b = s.lm['brow']; x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; c = b[1] - .03 + .05 * smooth(.1, .55, x) - .16 * smooth(.55, .85, x); w = np.exp(-((y - c) / h) ** 2) * smooth(.95, .62, x) * smooth(b[2] - .75, b[2] - .45, z); o = v.copy(); o[:, 2] += out * w; o[:, 1] -= down * w; o[:, 0] += v[:, 0] * .05 * w; return o
    return f


def jaw(wide=.13, low=.15, chin=.19):
    """a heavy square jaw: its corners out, its edge down, the chin forward"""
    def f(v, s):
        m, st, p = s.lm['menton'], s.lm['stomU'], s.lm['pogonion']; x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; o = v.copy(); sg = np.sign(v[:, 0])
        w = smooth(st[1] + .42, m[1] + .12, y) * smooth(m[1] - .42, m[1] - .02, y); c = np.exp(-(((x - .62) / .34) ** 2 + ((z - .95) / .45) ** 2)); o[:, 0] += sg * wide * w * np.maximum(c, .55 * smooth(.12, .45, x) * smooth(.4, .9, z)); q = np.exp(-(np.linalg.norm((v - p) / [.36, .24, .34], axis=1)) ** 3)
        o[:, 1] -= low * smooth(st[1], m[1] + .02, y) * smooth(m[1] - .35, m[1] - .05, y) * smooth(.35, .9, z); o[:, 2] += chin * q; o[:, 0] += v[:, 0] * .22 * q; return o
    return f


def throat(back=.20):
    """the front of a thick neck goes back, so that the jaw stands clear of it"""
    def f(v, s):
        m = s.lm['menton'][1]; x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; o = v.copy(); o[:, 2] -= back * smooth(m + .06, m - .22, y) * smooth(m - 1.5, m - .8, y) * smooth(.45, 1.1, z) * smooth(.85, .35, x); return o
    return f


# ------------------------------------------------------------------------------------------------------------------ brows and moustache
def _laid(sk, X, Y, lift, relax=4, reach=9, back=.62, zmax=9):
    """points of the face (x, y), found by looking at it from the front; past `reach` the path leaves the face and runs back beside it"""
    P, N = [], []
    for x, y in zip(X, Y):
        q = sk.ray([min(x, reach), y, 6], [0, 0, -1], 12); z = q[0][2] if q else (P[-1][2] if P else 1.5); P.append([x, y, min(z, zmax) - max(0, x - reach) * back]); N.append(q[1] if q else N[-1])
    P, N = np.array(P), np.array(N, float); Z = P[:, 2].copy()
    for _ in range(relax): P[1:-1, 2] = P[1:-1, 2] * .5 + (P[:-2, 2] + P[2:, 2]) * .25; N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25
    P[:, 2] = np.maximum(P[:, 2], Z) + lift; return P, nrm(N)


def lick(sk, rows, n, sides=5, relax=6, **k):
    """a strand on the face. rows: x, y, lift, half width, thickness"""
    c = curve(np.array(rows, float), n * 3); P, N = _laid(sk, c[:, 0], c[:, 1], c[:, 2], relax, **k); i = np.linspace(0, len(c) - 1, n).round().astype(int); return tube(P[i], nrm(N[i] + [0, .10, .55]), c[i, 3], c[i, 4], sides)


def brows(p, far=False):
    """angry brows that grow out of the ridge: three flat locks, low and heavy at the nose, a peak over the outer corner, a short tail"""
    E = p.h.eyes[0]['pos']; r = p.h.eyes[0]['r']; q = lambda rows: [(E[0] + u * r, E[1] + v * r, l, w, t) for u, v, l, w, t in rows]
    if far: return [lick(p.sk, q([(-1.02, .74, .03, .10, .05), (-.30, 1.02, .03, .19, .07), (.45, 1.50, .03, .17, .07), (1.22, 1.62, .03, .02, .02)]), 5, 4)]
    return [lick(p.sk, q([(-1.22, .50, .01, .025, .02), (-.92, .70, .02, .125, .05), (-.52, .90, .03, .20, .08), (.02, 1.17, .03, .215, .09), (.52, 1.48, .03, .16, .07), (1.00, 1.84, .02, .02, .02)]), 10, 5),
            lick(p.sk, q([(-1.02, .92, .02, .02, .02), (-.70, 1.02, .04, .09, .06), (-.25, 1.22, .05, .10, .06), (.15, 1.48, .03, .02, .02)]), 5, 4),
            lick(p.sk, q([(-.55, 1.04, .02, .05, .04), (.04, 1.36, .05, .12, .07), (.50, 1.72, .05, .08, .05), (.76, 2.08, .04, .01, .02)]), 6, 5),
            lick(p.sk, q([(.05, 1.12, .03, .09, .06), (.62, 1.42, .05, .15, .075), (1.14, 1.48, .04, .09, .055), (1.58, 1.20, .02, .01, .02)]), 6, 5)]


def tash(p, far=False):
    """a thick moustache: two great lobes from under the nose, broad over the mouth, whose ends curl up on the cheeks (they stay with the face: longer ones ran through his collar); a lock over them, loose hair along the lower edge"""
    k = dict(reach=1.20, back=1.10, zmax=2.05); y = p.sk.v[LM['uplip']][1]; q = lambda rows: [(a, y + b, l, w, t) for a, b, l, w, t in rows]
    if far: v, f = lick(p.sk, q([(.0, .20, .10, .20, .18), (.66, .20, .18, .33, .28), (1.30, -.08, .14, .25, .22), (1.80, -.06, .06, .15, .13), (1.98, .40, .02, .02, .03)]), 6, 4, **k); return (*mirrored(v, f), 'beard', (), 0, True)
    S = [lick(p.sk, q([(.00, .24, .04, .05, .05), (.16, .25, .11, .15, .15), (.42, .24, .17, .25, .24), (.82, .15, .19, .32, .28), (1.20, -.06, .15, .27, .24), (1.52, -.17, .09, .185, .17), (1.76, -.05, .04, .11, .10), (1.87, .20, .01, .055, .05), (1.79, .40, -.01, .010, .015)]), 14, 6, **k),
         lick(p.sk, q([(.52, .40, .17, .02, .02), (.80, .37, .30, .12, .10), (1.08, .23, .29, .145, .12), (1.36, .06, .22, .10, .09), (1.64, .02, .13, .015, .02)]), 8, 5, **k),
         lick(p.sk, q([(.50, .02, .15, .10, .10), (.82, -.10, .18, .16, .14), (1.12, -.29, .13, .11, .10), (1.34, -.47, .06, .012, .02)]), 7, 5, **k)]
    return (*mirrored(*H.join(S)), 'beard', (), 0, True)


# ------------------------------------------------------------------------------------------------------------------ the hat and the hair
def mushroom(p, f=43, b=18, h=1.52, shape=((1.0, .0), (1.32, .0), (1.60, .24), (1.76, .70), (1.66, 1.20), (1.26, 1.58), (.66, 1.78)), top=1.82, m=13, deep=(.0, .105, .085, .055, .04, .05, .07), lean=(.12, -.34), seed=3, gap=.05, far=False):
    """a cook's hat as painters see it: a tall plain band, and a wide soft crown. Its pleats are sharp and dark where they leave the band and die out on the way up: the crown itself is a few broad, quiet planes. far: the same in a hundred triangles"""
    if far: m, shape, deep = 6, ((1.0, .0), (1.60, .02), (1.80, .66), (1.40, 1.50)), (.0, .08, .04, .04)
    # a pleat: a broad flat back between two narrow valleys (he bends down so often that one sees the crown from above, and from the floor one sees its underside)
    q = 2 if far else 3; R = W.Ring(p, f, b, gap, 0, m * q); g = np.random.RandomState(seed); s = np.array([-1.0, 1.0] if far else [-1.35, .7, .7])[np.arange(R.n) % q]; big = 1 + g.normal(0, .03, m).repeat(q); B = W.Ring(p, f, b, gap, 0, 8 if far else 16); bw = 1.06 if far else 1
    A = np.linspace(0, 2 * np.pi, R.n, endpoint=False); wob = .055 * np.sin(2 * A + 1.1) + .045 * np.sin(3 * A - .6)                       # (it has been worn: it hangs a little to one side)
    out = [W.built(p, [B.row(bw, .0, .0), B.row(1.05 * bw, h, .0)] if far else [B.row(1, .0, -.10), B.row(1, .0, .0), B.row(1.03, h, .0), B.row(1.03, h, -.12)], 'band')]; rows, ks = [], []; T = shape[-1][1]
    for i, ((k, y), a) in enumerate(zip(shape, deep)):
        u = max(0, y / T); w = min(1, 2.2 * u + .15 * (i > 0)); r = R.row(1.03 * k * (1 + a * s) * (1 + ((big - 1) + wob) * w), h + y + .05 * s * (a > .06) + 1.1 * wob * u, 0, (lean[0] * u, lean[1] * u)); rows.append(r); ks.append(.10 + .55 * u)
    c = R.c + R.up * (h + top) + R.x * lean[0] + R.fw * lean[1]; out.append(W.built(p, rows, 'cap', np.array(ks), c)); p.hair_pivot = (R.c + R.up * h * .9).tolist(); p.ring = B; return out


def do(p):
    """what shows under the hat: sideburns, wings over the ears, curls at the nape"""
    s = p.sc; p.farhat = mushroom(p, far=True); L = mushroom(p); hair = []
    for k in (1, -1):
        # the sideburn: one mass that narrows to a point beside the lobe, small tufts along its front, a few hairs that fly off
        hair += [s.lock([(k * 63, 38, .02), (k * 68, 22, .10), (k * 72, 6, .12), (k * 73, -9, .03)], .27, .15, 7, base=.9, tip=.04), s.lock([(k * 72, 34, .04), (k * 77, 20, .14), (k * 78, 7, .14), (k * 76, -3, .05)], .17, .12, 6, tip=.05),
                 s.lock([(k * 57, 37, .02), (k * 59, 27, .09), (k * 62, 17, .10), (k * 61, 8, .02)], .13, .08, 5, tip=.04), s.lock([(k * 63, 20, .07), (k * 65, 9, .12), (k * 66, -1, .11), (k * 63, -9, .02)], .11, .08, 5, tip=.04), s.lock([(k * 70, 8, .10), (k * 74, -3, .12), (k * 72, -13, .05), (k * 68, -18, .01)], .10, .07, 5, tip=.04),
                 s.lock([(k * 80, 27, .10), (k * 85, 25, .24), (k * 89, 27, .35)], .045, .035, 4, sides=4, tip=.15), s.lock([(k * 78, 22, .12), (k * 83, 17, .26), (k * 88, 16, .36)], .04, .03, 4, sides=4, tip=.15), s.lock([(k * 102, 20, .32), (k * 109, 19, .48), (k * 113, 23, .60)], .045, .035, 4, sides=4, tip=.15),
                 s.lock([(k * 80, 36, .02), (k * 92, 28, .20), (k * 106, 18, .34), (k * 116, 12, .42), (k * 122, 18, .60)], .30, .20, 9, tip=.05), s.lock([(k * 100, 32, .02), (k * 114, 14, .24), (k * 124, 0, .36), (k * 134, -4, .52), (k * 140, 6, .70)], .32, .22, 9, tip=.05),
                 s.lock([(k * 118, 30, .02), (k * 130, 6, .20), (k * 138, -12, .30), (k * 146, -20, .50), (k * 152, -10, .72)], .36, .24, 9, tip=.05), s.lock([(k * 142, 30, .02), (k * 150, 4, .18), (k * 155, -16, .26), (k * 162, -28, .46), (k * 168, -20, .68)], .40, .25, 9, tip=.05), s.lock([(k * 168, 30, .02), (k * 171, 2, .18), (k * 173, -18, .24), (k * 178, -32, .42)], .42, .25, 8, tip=.05)]
    return L + ST.tag(hair, 'hair')


# ------------------------------------------------------------------------------------------------------------------ what he wears
def cuffs(T, S, t0=.46, t1=ROLL, R=1.60, name='jacket', n=11, seed=0):
    """a sleeve turned back into a thick band over the elbow, the end of the first turn showing under the second"""
    M = T.W0['sh' + S]; f = T.rig.p['up']; k = 1 if S == 'L' else -1; g = np.random.RandomState(5 + seed + (S == 'R'))
    rows = [(t0 + .05, -.20), (t0 - .01, .06), (t0 + .02, .27), (t0 + .13, .38), (t1 - .15, .42), (t1 - .05, .38), (t1 - .03, .18), (t1 + .02, .20), (t1 + .06, .08), (t1 + .045, -.12), (t1 - .10, -.36)]
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); J = g.normal(0, .055, (len(rows), n)); J[4:] = J[4:] * .6 + J[3] * .6; ty = g.normal(0, .018, n); P = np.array([[(np.cos(x) * (R + o + J[i, j] * (1 < i < 8)) * k, -(t + ty[j] * (i < 8) + .035 * np.cos(x)) * f, np.sin(x) * (R + o + J[i, j] * (1 < i < 8)) * .97 + .04) for j, x in enumerate(a)] for i, (t, o) in enumerate(rows)])
    V, F = grid(P, True, flip=k < 0); m = Mesh(V @ M[:3, :3].T + M[:3, 3], F, mat(name)); h = smooth(.70, 1.04, -V[:, 1] / f); Q = np.zeros((len(V), len(T.rig.names))); Q[:, T.rig.idx['sh' + S]] = 1 - .5 * h; Q[:, T.rig.idx['elH' + S]] = .5 * h; m.A['W'] = Q; return m


def lapels(T, over, name='jacket', gap=.15):
    """an open shirt collar: two leaves that lie flat on the shoulders and run out into points on the breast. A height field seen from the middle of the chest: it cannot crumple"""
    nk = T.W0['neck'][:3, 3]; G = W.Ground(list(over) + [Mesh(T.P[:13380], T.bodyF)]); c = np.array([0, nk[1] - 1.9, nk[2] - .25]); ms = []
    for k in (1, -1):
        a = curve(np.array([(0, .72, -1.75), (1.20, .74, -1.10), (1.66, .62, .05), (1.28, .10, 1.35), (.78, -.70, 2.2)], float), 10); b = curve(np.array([(0, -.20, -2.9), (2.1, .0, -1.9), (2.95, .05, .15), (2.60, -.45, 1.9), (1.95, -1.55, 3.0)], float), 10); D, R = [], []
        for t in (0, .33, .67, 1):
            d = nrm((a + (b - a) * t) * [k, 1, 1] + nk - c); D.append(d); R.append([(np.linalg.norm(h[0] - c) if (h := G.ray(c + x * 9, -x, 9)) else np.nan) for x in d])
        D, R = np.array(D), np.array(R); R = np.where(np.isnan(R), np.nanmean(R), R)
        for _ in range(5): e = np.pad(R, 1, 'edge'); R = np.maximum(R, (e[1:-1, :-2] + e[1:-1, 2:] + e[:-2, 1:-1] + e[2:, 1:-1]) / 4 - .02)
        P = c + D * (R + gap + np.array([.10, .15, .14, .08])[:, None])[..., None]; V, F = grid(np.concatenate([[P[0] - D[0] * .16], P])); F = W.facing(V, F, np.repeat(c[None], len(F), 0)); m = Mesh(V, F, mat(name)); m.rim(.08); ms.append(m)
    m = join(ms); t = smooth(nk[1] + .2, nk[1] - 1.0, m.V[:, 1])[:, None]; m.A['W'] = T.near(m.V, W.TRUNK + ('neck',)) * t + T.w(neck=.30, chest=.70) * (1 - t); return m


def neckerchief(T, over, name='scarf', out=.30, r=.34, back=.34, knot=-1.10, l=2.7, seed=4):
    """a red cloth rolled round the neck inside the open collar, knotted over the breastbone, its two ends hanging over the chest like leaves"""
    nk = T.W0['neck'][:3, 3]; G = W.Ground(over); n = 20; A = np.linspace(0, 2 * np.pi, n, endpoint=False); f = ((1 + np.cos(A)) / 2) ** 2.2; Y = nk[1] + back + (knot - back) * f; P = []
    for a, y in zip(A, Y):
        d = np.array([np.sin(a), 0, np.cos(a)]); c = np.array([0, y, nk[2]]); q = T.bvh.ray_cast(Vector(c + d * 5), Vector(-d), 5); R = np.linalg.norm(np.array(q[0]) - c) if q[0] is not None else 1.4; P.append(c + d * (min(R, 1.62 + .30 * (1 + np.cos(a)) / 2) + out))
    P = np.array(P)
    for i, a in enumerate(A): q = G.ray(P[i] + [0, 4, 0], (0, -1, 0), 7); P[i, 1] = max(P[i, 1], q[0][1] + r * .75) if q else P[i, 1]
    for _ in range(3): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    g = np.random.RandomState(seed); rows = [np.stack([P[:, 0] + np.sin(A) * o * r, P[:, 1] + u * r * (1 - .3 * f) + j, P[:, 2] + np.cos(A) * o * r], 1) for o, u, j in ((-.7, 1.3, 0), (.7, 1.15, g.normal(0, .05, n)), (1.25, .1, g.normal(0, .07, n)), (.9, -1.1, g.normal(0, .05, n)), (-.7, -1.5, 0))]; V, F = grid(np.array(rows), True); own = np.repeat(np.stack([P, np.roll(P, -1, 0)], 1).mean(1)[None], 4, 0).repeat(2, 1).reshape(-1, 3); ms = [Mesh(V, W.facing(V, F, own), mat(name))]
    k0 = P[0] + [0, -.02, r * 1.0]; v, fc = H.ball(k0, .42, 0)[0]; ms.append(Mesh(k0 + (v - k0) * [1.05, .85, .8], fc, mat(name)))
    for sg, ln, sp in ((1, l, .56), (-1, l * .84, .62)):
        u = np.linspace(0, 1, 7); C = np.stack([k0[0] + sg * (.10 + sp * ln * u ** .8 * .62), k0[1] - .10 - ln * u, np.full(7, k0[2])], 1); w = ln * np.array([.06, .16, .26, .30, .25, .13, .0]); L, Q, E = [], [], []
        for q, h_ in zip(C, w):
            z = [(t[0][2] if (t := G.ray((q[0] + e * h_, q[1], 9), (0, 0, -1))) else q[2] - .3) for e in (-1, 0, 1)]; z = max(z) + .07; x = np.array([1, .22 * sg, 0]); L.append(q * [1, 1, 0] + [0, 0, z + .02] - x * h_); Q.append(q * [1, 1, 0] + [0, 0, z + .10 + h_ * .30]); E.append(q * [1, 1, 0] + [0, 0, z] + x * h_)
        V, F = grid(np.array([L, Q, E]).transpose(1, 0, 2)); F = W.facing(V, F, np.array([0, V[:, 1].mean(), -9])); m = Mesh(V, F, mat(name)); m.rim(.07); ms.append(m)
    m = join(ms); y = m.V[:, 1]; t = smooth(nk[1] + .3, nk[1] - .6, y)[:, None]; m.A['W'] = T.w(neck=.42, chest=.58) * (1 - t) + T.w(chest=1) * t; return m


def bigbow(T, over, name='string', y=None, k=1.0, tails=(5.6, 4.9), seed=6):
    """the great bow at the small of his back: two full loops, a knot, two broad ends that hang to the hem of the apron and lie on what is below them"""
    G = W.Ground(over); y = T.belt if y is None else y; c = np.array([0, y, -.12 - T.sashR(np.pi)]); ms = []; g = np.random.RandomState(seed)
    for sg in (1, -1):                                                                       # a loop: a flattened pouch, wide in the middle, seen from behind
        u = np.linspace(0, 1, 6); mid = np.stack([c[0] + sg * (.18 + 1.55 * u) * k, c[1] + (.30 * np.sin(np.pi * u) - .34 * u ** 2) * k, c[2] - (.10 + .34 * np.sin(np.pi * u ** .8)) * k], 1); w = k * np.array([.16, .44, .62, .64, .50, .12]); d = k * np.array([.07, .20, .27, .26, .18, .05]); rows = []
        for q, a, b in zip(mid, w, d): rows.append([q + [0, a, 0], q + [0, a * .45, -b], q + [0, -a * .35, -b * .9], q + [0, -a, 0], q + [0, -a * .3, b * .7], q + [0, a * .5, b * .7]])
        V, F = grid(np.array(rows), True); F = W.facing(V, F, np.repeat((mid[:-1] + mid[1:]) / 2, 12, 0)); ms.append(Mesh(V, F, mat(name)))
    v, f = H.ball(c + [0, .02 * k, -.22 * k], .30 * k, 0)[0]; ms.append(Mesh(v, f, mat(name)))
    for sg, l in ((1, tails[0]), (-1, tails[1])):
        u = np.linspace(0, 1, 9); x = c[0] + sg * (.10 + .62 * u ** .7 + .16 * np.sin(u * 6 + sg)) * k; Y = c[1] - .1 - l * u; hw = k * np.interp(u, [0, .15, .6, 1], [.14, .34, .46, .50]); L, Q, E = [], [], []
        for i, (a, b, h_) in enumerate(zip(x, Y, hw)):
            z = [(t[0][2] if (t := G.ray((a + e * h_, b, -9), (0, 0, 1))) else c[2] + .15) for e in (-1, 0, 1)]; z = min(min(z), c[2] + .30) - .08; j = .10 * np.sin(u[i] * 9 + sg) * k; cut = -.30 * k * (i == 8); L.append([a - h_, b + cut * (sg < 0), z - .02 - j]); Q.append([a, b + cut * .5, z - .13 * k]); E.append([a + h_, b + cut * (sg > 0), z - .02 + j])
        V, F = grid(np.array([L, Q, E]).transpose(1, 0, 2)); F = W.facing(V, F, np.array([0, V[:, 1].mean(), 9])); m = Mesh(V, F, mat(name)); m.rim(.06); ms.append(m)
    m = join(ms); lo = smooth(T.HIP - .5, T.HIP - 6, m.V[:, 1])[:, None] * .35; s_ = np.sign(m.V[:, 0]); m.A['W'] = T.w(hips=1) * (1 - lo) + (np.where((m.V[:, 0] > 0)[:, None], T.w(hipL=1), T.w(hipR=1))) * lo; return m


def wear(T, O, p):
    """white shirt with thick rolled cuffs and an open collar, red neckerchief, burgundy apron with bib, wide strings and a great bow, dark trousers, heavy shoes"""
    from cast import both, laced
    at = T.armt(); y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; bow_y = T.belt - .02
    sh = T.shirt('rolled', name='jacket', blouse=.62, open_=2.7, high=.62, seed=21, end=.58, heavy=True, folds=1.25, arm=((0, 0), (.10, 1.1), (.28, 1.98), (.44, 1.80), (.56, 1.50), (2.2, 1.46))); tr = T.trousers(prof=((0, 0), (.12, 1.35), (.3, 1.98), (.6, 1.84), (1, 1.60), (1.5, 1.46), (2.0, 1.40), (2.3, 1.40)), crease=0, hem=2.0, folds=1.45, seed=22); worn = [sh, tr]
    tl = T.hang(worn, 'jacket', T.belt + .05, T.belt - 5.0, 112, 248, cols=16, rows=9, folds=((140, .8), (178, .6), (216, .9)), depth=.40, flare=.42, width=.7, corner=-.5, seed=30); worn.append(tl)
    b = W.wrapbib(T, [sh, tr], a0=76, w1=2.05, top=3.0, tie=.55, press=(sh,))
    ap = [T.hang(worn, 'apron', T.belt + .1, T.HIP - 6.9, -112, 112, folds=((-84, .9), (-46, 1), (-6, .8), (40, 1), (82, .9)), depth=.62, width=.95, flare=.55, seed=25)]
    lp = lapels(T, [sh]); st = W.halter(T, worn + [b], w=.27); st.keep((st.V[st.F][:, :, 1] < nk - .5).all(1)); st = T.hide(st, [lp], .7, .14, 3); whole = sh.copy(); sh2 = T.hide(sh, [b], .6)
    O.add('trousers', tr, 620, 280, 90); O.add('tail', tl, 80, 40, 14); O.add('shirt', sh2, 720, 360, 120, uncut=whole); O.add('bib', b, 210, 92, 32, on=('trousers', 'shirt'), gap=.04)
    O.add('chest', T.hide(T.skin([1.9 - np.abs(T.P[:, 0]), y - (nk - 2.6), nk - .3 - y, T.P[:, 2] - .2]), [sh], .9, .14), 150, 50, 12)
    O.add('straps', st, None, 74, 26, on=('shirt', 'bib'), gap=.035); O.add('collar', lp, None, 44, 16, on=('shirt', 'bib', 'straps'), gap=.04); O.add('kerchief', neckerchief(T, [sh, b, O.P['chest']]), None, 130, 40, on=('shirt', 'chest', 'bib', 'straps', 'collar'), gap=.03)
    O.add('apron', ap, 420, 190, 66, on=('trousers',)); sa = T.sash(worn + ap + [b], 'string', bow_y, .50, gap=.02, thick=.10); O.add('sash', sa, None, 66, 24, on=('trousers', 'shirt', 'tail', 'apron', 'bib')); O.add('bow at the back', bigbow(T, [sh, tr, tl, sa], y=bow_y, k=1.32), None, 80, 28)
    laced(T, O, W=1.52, L=1.28, h=1.14, heel=.36, toe=1.15); O.add('rolls', both(lambda S: cuffs(T, S)), None, 150, 44); O.add('arms', T.skin([np.where(at > ROLL - .24, at - (ROLL - .04), -1)]), 1700, 620, 200)
