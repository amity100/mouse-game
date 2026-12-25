"""The tailor's dummy: MakeHuman's tights helper, subdivided, as a clean quad skin round the whole body, with everything a tailor wants to know
about each point: which limb, how far along it, on which side. Garments are cut out of it, eased, and folded (garments.py)."""
import numpy as np
import mh
from mesh import Mesh, normals
from rig import smooth, nrm


class Sub:
    """one Catmull-Clark step as a linear map: Sub(quads, n)(X) -> new X; .Q the new quads"""
    def __init__(s, Q, n):
        Q = np.asarray(Q); s.Qo, s.n = Q, n; nf = len(Q); E = np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2); k = np.sort(E, 1); u, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); s.E, s.c = u, c; s.fe = inv.reshape(nf, 4)
        s.brd = c == 1; s.Q = np.stack([Q.ravel(), n + s.fe.ravel(), np.repeat(n + len(u) + np.arange(nf), 4), n + np.roll(s.fe, 1, 1).ravel()], 1)
        s.vb = np.zeros(n, bool); s.vb[u[s.brd].ravel()] = True; s.val = np.maximum(np.bincount(u.ravel(), minlength=n), 1); s.vf = np.maximum(np.bincount(Q.ravel(), minlength=n), 1)
    def __call__(s, X):
        X = np.asarray(X, float); sh = X.shape; X = X.reshape(len(X), -1); nf = len(s.Qo); fp = X[s.Qo].mean(1); em = X[s.E].mean(1); ef = np.zeros_like(em); np.add.at(ef, s.fe.ravel(), np.repeat(fp, 4, 0)); ep = np.where(s.brd[:, None], em, (em * 2 + ef) / 4)
        F = np.zeros_like(X); np.add.at(F, s.Qo.ravel(), np.repeat(fp, 4, 0)); F /= s.vf[:, None]; R = np.zeros_like(X); np.add.at(R, s.E[:, 0], em); np.add.at(R, s.E[:, 1], em); R /= s.val[:, None]; n = s.val[:, None]; vp = (F + 2 * R + (n - 3) * X) / n
        B = np.zeros_like(X); be = s.E[s.brd]; np.add.at(B, be[:, 0], X[be[:, 1]]); np.add.at(B, be[:, 1], X[be[:, 0]]); vp = np.where(s.vb[:, None], X * .75 + B / 8, vp); o = np.concatenate([vp, ep, fp]); return o.reshape((len(o),) + sh[1:])


class Shell:
    """the dummy in the bind pose. V, Q, F, N; W: weights on the game's bones; and per point:
    a[S], l[S]: how much it belongs to that arm / leg (0..1); at[S], lt[S]: how far along (0 shoulder, 1 elbow, 2 wrist; 0 hip, 1 knee, 2 ankle);
    aa[S], la[S]: the side of the limb in degrees (0 outside, 90 front, 180 inside, -90 back); y, az: height and azimuth on the trunk (0 front, 90 their left)"""
    def __init__(s, bm, P, level=1):
        q = mh.group('helper-tights'); u = np.unique(q); ix = np.full(len(P), -1); ix[u] = np.arange(len(u)); s.bm, s.rig = bm, bm.rig; W = bm.weights(P)[u]; X, Q = P[u], ix[q]
        for _ in range(level): sb = Sub(Q, len(X)); X, W, Q = sb(X), sb(W), sb.Q
        s.V, s.Q, s.F = X, Q, mh.tris(Q); s.W = np.maximum(W, 0); s.W /= s.W.sum(1, keepdims=True); s.N = normals(X, s.F); s.info()

    def bone(s, names, S=''): I = s.rig.idx; return sum(s.W[:, I[n + S]] for n in names)

    def info(s):
        r, W0, V = s.rig, s.bm.W0, s.V; s.a, s.l, s.at, s.lt, s.aa, s.la, s.ar, s.lr = {}, {}, {}, {}, {}, {}, {}, {}
        for S, k in (('L', 1), ('R', -1)):
            up = s.bone(['shH', 'sh'], S); lo = s.bone(['elH', 'el', 'foA', 'foB', 'hand', 'i1', 'i2', 'f1', 'f2', 'thumb', 'thumb2'], S); s.a[S] = np.clip(up + lo, 0, 1); A = np.linalg.inv(W0['sh' + S]); B = np.linalg.inv(W0['el' + S]); p, q = V @ A[:3, :3].T + A[:3, 3], V @ B[:3, :3].T + B[:3, 3]; w = smooth(-.12, .12, -(p[:, 1] + r.p['up']) / r.p['up'] * .5 - q[:, 1] / r.p['fore'] * .5)
            s.at[S] = (1 - w) * np.minimum(-p[:, 1] / r.p['up'], 1.15) + w * (1 + np.maximum(-q[:, 1] / r.p['fore'], -.15)); c = (1 - w)[:, None] * nrm(p[:, [0, 2]]) + w[:, None] * nrm(q[:, [0, 2]]); s.aa[S] = np.degrees(np.arctan2(c[:, 1], c[:, 0] * k)); s.ar[S] = (1 - w) * np.hypot(p[:, 0], p[:, 2]) + w * np.hypot(q[:, 0], q[:, 2])
            up = s.bone(['hipH', 'hip'], S); lo = s.bone(['kneeH', 'knee', 'ankle', 'toe'], S); s.l[S] = np.clip(up + lo, 0, 1); h, kn = W0['hip' + S][:3, 3], W0['knee' + S][:3, 3]; y = V[:, 1]; s.lt[S] = np.where(y > kn[1], (h[1] - y) / r.p['thigh'], 1 + (kn[1] - y) / r.p['shin']); d = V - h; s.la[S] = np.degrees(np.arctan2(d[:, 2], d[:, 0] * k)); s.lr[S] = np.hypot(d[:, 0], d[:, 2])
        s.arm = s.a['L'] + s.a['R']; s.leg = s.l['L'] + s.l['R']; s.y = V[:, 1]; s.az = np.degrees(np.arctan2(V[:, 0], V[:, 2]))

    def piece(s, **extra): m = Mesh(s.V, s.F, W=s.W, id=np.arange(len(s.V))[:, None], **extra); return m


# ---- folds
def ridge(u, v, path, w, h, lean=0.0, wrap=None):
    """a fold: a ridge with a sharp back along a polyline in the unrolled cloth. u, v in units; path rows (u, v[, height factor]); w: half width; lean -1..1: one flank steep.
    wrap: circumference (n,) or number: v runs round"""
    P = np.array([list(p) + [1] * (3 - len(p)) for p in path], float); best = np.full(len(u), 1e9); sg = np.zeros(len(u)); hh = np.zeros(len(u))
    for sh in ((0,) if wrap is None else (-1, 0, 1)):
        vv = v + (0 if wrap is None else sh * wrap)
        for a, b in zip(P[:-1], P[1:]):
            d = b[:2] - a[:2]; L = max(d @ d, 1e-9); t = np.clip(((u - a[0]) * d[0] + (vv - a[1]) * d[1]) / L, 0, 1); eu, ev = u - a[0] - t * d[0], vv - a[1] - t * d[1]; e = np.hypot(eu, ev); m = e < best; best[m] = e[m]; sg[m] = np.sign(eu * d[1] - ev * d[0])[m]; hh[m] = (a[2] + (b[2] - a[2]) * t)[m]
    ww = w * (1 + lean * sg); return np.clip(1 - best / np.maximum(ww, 1e-6), 0, 1) * h * hh
