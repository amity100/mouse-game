"""People across the room (lod lo, partly mid): about a thousand triangles that keep the silhouette and the colours of the near model.

A general reducer makes shards of small and thin things, so these are built anew from what the fine model measures: hair as one closed shell
over all its locks, brows and moustaches as flat slips, arms from rings, hands as a palm, a forefinger, two blocks for the other fingers and a
thumb. Everything else is reduced and then pushed back out to the surface it came from (refit); share() gives each piece the triangles its shape needs."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import label
import tool, hands
from mesh import Mesh, normals, join
from head import nrm

tree = lambda m: BVHTree.FromPolygons(m.V.tolist(), m.F.tolist())
S3 = np.array([(1, 1, 1), (4, 1, 1), (1, 4, 1), (1, 1, 4)], float); S3 /= S3.sum(1, keepdims=True)


def refit(m, ref, it=4, most=.3, only=None):
    """a reduced piece loses volume on every bulge: moves its corners out again until its faces lie, on average, in the surface they stand for"""
    if not len(m.F): return m
    b = tree(ref); V0 = m.V.copy(); fix = np.zeros(len(m.V), bool); e = m.borders(); fix[np.unique(e)] = True if len(e) else False
    if only is not None: fix |= ~only
    for _ in range(it):
        t = m.V[m.F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(n, axis=1); n /= np.maximum(a, 1e-9)[:, None]; G = np.zeros((len(m.V), 3)); W = np.zeros(len(m.V))
        for i, (tri, q, ar) in enumerate(zip(t, n, a)):
            for s in S3:
                p = s @ tri; h, hn, _, d = b.find_nearest(Vector(p), most * 2)
                if h is None or np.dot(hn, q) < .35: continue
                g = np.dot(np.array(h) - p, q)
                for k in range(3): w = s[k] * ar; G[m.F[i, k]] += q * g * w; W[m.F[i, k]] += w
        D = G / np.maximum(W, 1e-9)[:, None]; m.V[~fix] += D[~fix] * 1.3; d = m.V - V0; l = np.linalg.norm(d, axis=1, keepdims=True); m.V = V0 + d * np.minimum(1, most / np.maximum(l, 1e-9))
    return m


def share(ms, budget, least=8, borderw=4.0, weigh=None):
    """{name: Mesh} -> {name: triangles}: reduces all of them together and counts what the reducer leaves to each; weigh: {name: times as important}; least: a number, or {name: number}"""
    names = list(ms); V = np.concatenate([ms[k].V for k in names]); o = 0; F, M, I = [], [], []
    for i, k in enumerate(names): F.append(ms[k].F + o); M.append(np.full(len(ms[k].F), i)); I.append(np.full(len(ms[k].V), (weigh or {}).get(k, 1.0))); o += len(ms[k].V)
    r = tool.decimate(V, np.concatenate(F), [budget], np.concatenate(M), None, np.concatenate(I), lenw=1e-3, borderw=borderw)[0]; c = np.bincount(r['mat'], minlength=len(names)); l = np.array([min(least.get(k, 8) if isinstance(least, dict) else least, len(ms[k].F)) for k in names]); n = np.maximum(l, c[:len(names)]); x = n.sum() - budget
    if x > 0: big = n - l; n = n - np.ceil(big * min(1, x / max(1, big.sum()))).astype(int)                                                       # (what the small ones got too much, the large ones give)
    if n.sum() > budget: n = np.maximum(np.floor(n * budget / n.sum()), 6)
    return {k: int(n[i]) for i, k in enumerate(names)}


def sink(m, over, d=.10, far=1.0, most=.5):
    """presses a piece in wherever another one lies on it: nothing pokes through between the corners of coarse cloth"""
    n = m.N; T = [tree(o) for o in over]
    for i, (v, q) in enumerate(zip(m.V.copy(), n)):
        g = 0
        for t in T:
            h, hn, _, k = t.ray_cast(Vector(v + q * far), Vector(-q), far + most)
            if h is not None: g = max(g, d - (far - k))
        if g > 0: m.V[i] = v - q * min(g, most)
    return m


# ------------------------------------------------------------------------------------------------------------------------- arms and hands
def ring(b, c, u, w, n=6, k=1.06, far=3.0, turn=0.0):
    """n points on the surface round c, in the plane of u and w; k makes up for the corners cut off"""
    R = []
    for a in np.arange(n) / n * 2 * np.pi + turn: d = u * np.cos(a) + w * np.sin(a); h, _, _, q = b.ray_cast(Vector(c), Vector(d), far); R.append(q if h is not None else np.nan)
    R = np.array(R); R = np.where(np.isnan(R), np.nanmean(R) if not np.isnan(R).all() else .5, R); a = np.arange(n) / n * 2 * np.pi + turn; return c + (u * np.cos(a)[:, None] + w * np.sin(a)[:, None]) * (R * k)[:, None]


def tubes(rows, cap=True, flip=False):
    """rings of the same number of points -> closed tube; the last one capped"""
    n = len(rows[0]); V = np.concatenate(rows); F = []
    for i in range(len(rows) - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; F += [(a, b, c), (a, c, d)]
    if cap: o = (len(rows) - 1) * n; F += [(o, o + j, o + j + 1) for j in range(1, n - 1)]
    F = np.array(F); return V, F[:, ::-1] if flip else F


def arms(T, m, t0=None, stops=(.35, .68, 1.0, 1.30, 1.62), n=6, name=None, fat=0.0, fingers=((2,), (3,), (4, 5)), joints=1, palm=True):
    """both arms from t0 (0 shoulder, 1 elbow, 2 wrist) to the finger tips. m: the fine piece (its paint is taken over); fingers: which ones make a block; joints: bends in a finger (1 or 2); palm: False = the arms end at the wrist (the hands are hands.py's)"""
    P, G, W0, up, fore = T.P[:13380], T.bm.G, T.W0, T.rig.p['up'], T.rig.p['fore']; at = T.armt()[:13380]; b = T.bvh; out = []; kd = m.V; PW = T.PW[:13380]
    for S, sg in (('L', 1), ('R', -1)):
        H = W0['hand' + S]; X, Y, Z = H[:3, 0], H[:3, 1], H[:3, 2]; sh, el, wr = (W0[k + S][:3, 3] for k in ('sh', 'el', 'hand')); mine = P[:, 0] * sg > 0; rows, share_ = [], []; pt = lambda t: sh + (el - sh) * t if t < 1 else el + (wr - el) * (t - 1); da, db = nrm(el - sh), nrm(wr - el)
        for t in [t0] + [q for q in stops if q > t0 + .16] + [1.96]:
            ax = nrm(da + db) if abs(t - 1) < .12 else da if t < 1 else db; u = nrm(X - ax * (X @ ax)); w = np.cross(ax, u); near = mine & (np.abs(at - t) < .07); near = near if near.any() else mine & (np.abs(at - t) < .2); rows.append(ring(b, pt(t), u, w, n) + 0); share_.append(np.tile(PW[near].mean(0), (n, 1)))
        if not palm: V, F = tubes(rows, True); out.append((V, F, np.concatenate(share_))); continue
        # the palm: from the wrist to the knuckles
        hand = G['hand' + S][:13380]; loc = lambda q: (q - H[:3, 3]) @ H[:3, :3]; q = loc(P[mine & (hand > .5)]); base = [loc(P[mine & (G[f'F{i}1{S}'][:13380] > .5)]) for i in range(2, 6)]; yk = np.mean([x[:, 1].max() for x in base]); K = loc(P[mine & (np.abs(loc(P)[:, 1] - yk) < .22) & (hand + sum(G[f'F{i}1{S}'][:13380] for i in range(2, 6)) > .6)]); c = np.array([(K[:, 0].min() + K[:, 0].max()) / 2, yk + .02, (K[:, 2].min() + K[:, 2].max()) / 2]); hw, hh = (K[:, 0].max() - K[:, 0].min()) / 2, (K[:, 2].max() - K[:, 2].min()) / 2
        a = np.arange(n) / n * 2 * np.pi; w = np.cross(db, nrm(X - db * (X @ db))); s_ = 1 if w @ Z > 0 else -1; k = np.stack([np.cos(a) * hw, np.zeros(n), s_ * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .5 * hh * .95], 1) + c; rows.append(k @ H[:3, :3].T + H[:3, 3]); share_.append(np.tile(T.w(**{'hand' + S: 1.0}), (n, 1))); V, F = tubes(rows, True); out.append((V, F, np.concatenate(share_)))
        # the fingers, each block a box of three rings; the thumb
        kn = nrm((T.bm.knuck[2] - T.bm.knuck[5]) * [sg, 1, 1])
        for fi in (*fingers, (1,)):
            seg = [sum(G[f'F{i}{j}{S}'][:13380] for i in fi) for j in (1, 2, 3)]; I = np.where(mine & (sum(seg) > .5))[0]; q = P[I]; e = np.stack([s[I] for s in seg], 1).argmax(1); p0, p1 = q[e == 0].mean(0), q[e == 2].mean(0); ax = nrm(p1 - p0); u = kn if fi != (1,) else np.cross(Z, ax) * sg * -1; u = nrm(u - ax * (u @ ax)); v = np.cross(ax, u); s = (q - p0) @ ax; j1 = (s[e == 0].max() + s[e == 1].min()) / 2; j2 = (s[e == 1].max() + s[e == 2].min()) / 2; L = s.max() - s.min(); st = [s.min() + .05 * L, j1, *([j2] if joints > 1 else []), s.max() - .07 * L]; R, WW = [], []
            for h, x in enumerate(st):
                r = np.abs(s - x) < .10 * L
                if r.sum() < 5: r = np.argsort(np.abs(s - x))[:8]
                y = np.stack([(q[r] - p0) @ u, (q[r] - p0) @ v], 1); lo, hi = y.min(0), y.max(0); cc, d = (lo + hi) / 2, (hi - lo) / 2 * [.93, .90] * ([1, 1] if h < len(st) - 1 else [.84, .72]); R.append(np.array([p0 + ax * (x if h < len(st) - 1 else s.max() - .01) + u * (cc[0] + d[0] * i) + v * (cc[1] + d[1] * k) for i, k in ((-1, -1), (1, -1), (1, 1), (-1, 1))])); WW.append(np.tile(PW[I[r]].mean(0), (4, 1)))
            V, F = tubes(R, True); out.append((V, F, np.concatenate(WW)))
    ms = []
    for V, F, W in out:
        t = V[F]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); c = V.mean(0)
        if (f * (t.mean(1) - c)).sum() < 0: F = F[:, ::-1]
        if fat: V = V + normals(V, F) * fat
        ms.append(Mesh(V, F, m.M[0] if name is None else name, W=W))
    o = join(ms); i = np.array([np.linalg.norm(kd - v, axis=1).argmin() for v in o.V])
    for k in ('blush', 'stub'): o.A[k] = m.A[k][i] if k in m.A else np.zeros((len(o.V), 1))
    return o


def along(T, m):
    """how far along an arm each corner of a piece lies (0 shoulder, 1 elbow, 2 wrist; -1: no arm)"""
    I = T.rig.idx; o = np.full(len(m.V), -1.0)
    for S in 'LR':
        A, B = np.linalg.inv(T.W0['el' + S]), np.linalg.inv(T.W0['sh' + S]); e = m.A['W'][:, [i for k, i in I.items() if k[-1] == S and k[:-1] in ('el', 'elH', 'hand', *hands.BONES)]].sum(1); u = m.A['W'][:, [I['sh' + S], I['shH' + S]]].sum(1); te = 1 - (m.V @ A[1, :3] + A[1, 3]) / T.rig.p['fore']; tu = -(m.V @ B[1, :3] + B[1, 3]) / T.rig.p['up']; w = e / np.maximum(e + u, 1e-9); o = np.where(e + u > .3, tu * (1 - w) + te * w, o)
    return o


# ------------------------------------------------------------------------------------------------------------------------- the head
def shell(locks, skin, na=52, ne=28, c=(0, 1.75, -.15), dip=.25, gap=.03, mat=None, low=None):
    """one closed cap over all locks, as the eye sees them from outside: the farthest hair in every direction from the middle of the skull; its edge dives into the skin. low: at the nape it ends at this elevation (loose curls would make a helmet of it)"""
    c = np.array(c, float); g = join(locks); hb, sb = tree(g), tree(skin); E = np.radians(np.linspace(-72, 84, ne)); A = np.arange(na) / na * 2 * np.pi; D = np.stack([np.cos(E)[:, None] * np.sin(A), np.sin(E)[:, None] * np.ones(na), np.cos(E)[:, None] * np.cos(A)], -1); RH, RS = np.zeros((ne, na)), np.zeros((ne, na))
    for i in range(ne):
        for j in range(na):
            d = Vector(D[i, j]); o = Vector(c) + d * 9
            for b, R in ((hb, RH), (sb, RS)): h, _, _, k = b.ray_cast(o, -d, 9); R[i, j] = 9 - k if h is not None else 0
    on = RH > np.maximum(RS - .02, .2)
    if low is not None: b = np.abs((A + np.pi) % (2 * np.pi) - np.pi) > 1.5; on &= (E[:, None] > np.radians(low)) | ~b; RH = np.where(b & (E[:, None] < .35), np.minimum(RH, RS + .44), RH)
    nb = lambda a, f, pad: f(np.stack([np.pad(np.roll(a, s, 1), ((1, 1), (0, 0)), constant_values=pad)[1 + r:1 + r + ne] for s in (-1, 0, 1) for r in (-1, 0, 1)]), 0)
    big = nb(on, np.max, False); full = nb(big, np.min, True) | on; R = np.where(on, RH, 0)
    for _ in range(3): w = nb(np.where(R > 0, 1.0, 0), np.sum, 0); s = nb(R, np.sum, 0); R = np.where((R == 0) & full & (w > 0), s / np.maximum(w, 1), R)
    m3 = nb(R, np.max, 0); R = np.where(full, np.maximum(R, R * (1 - dip) + m3 * dip), 0); w = nb(np.where(R > 0, 1.0, 0), np.sum, 0); R = np.where(full, R * .8 + .2 * nb(R, np.sum, 0) / np.maximum(w, 1), 0) + gap
    deep, k = np.zeros((ne, na)), full.copy()                                                                    # how many cells from the edge: hair rises from the hairline, steeper at the nape and over the ears
    for _ in range(8): deep += k; k = nb(k, np.min, True) & k
    front = np.clip((np.cos(A) + .1) / .5, 0, 1); R = np.where(full, np.minimum(R, RS + .06 + deep * (.12 * front + .34 * (1 - front)) + .5 * (deep > 6)), np.maximum(RS, .3) - .10); edge = nb(full, np.max, False)
    V = c + D * R[..., None]; q = lambda i, j: i * na + j % na; F = []
    for i in range(ne - 1):
        for j in range(na):
            if edge[i, j] and edge[i, (j + 1) % na] and edge[i + 1, j] and edge[i + 1, (j + 1) % na] and (full[i, j] or full[i, (j + 1) % na] or full[i + 1, j] or full[i + 1, (j + 1) % na]): F += [(q(i, j), q(i, j + 1), q(i + 1, j + 1)), (q(i, j), q(i + 1, j + 1), q(i + 1, j))]
    V = np.concatenate([V.reshape(-1, 3), [c + [0, R[-1].mean(), 0]]])
    if full[-1].any(): F += [(q(ne - 1, j), q(ne - 1, j + 1), ne * na) for j in range(na)]
    if not F: return None
    return Mesh(V, np.array(F), g.M[0] if mat is None else mat).used()


def mane(locks, skin, na=112, ne=60, c=(0, 1.75, -.15), deep=1.5, gap=.0, low=None, blur=2):
    """all the locks of a hairdo as ONE closed surface, strands and all: the farthest hair in every direction from the middle of the skull. No plank stands off, there is no gap to look through and no underside. deep: how much deeper the furrows between the strands are made; low: at the nape it ends at this elevation"""
    c = np.array(c, float); hb, sb = tree(join(locks)), tree(skin); E = np.radians(np.linspace(-74, 87, ne)); A = np.arange(na) / na * 2 * np.pi; D = np.stack([np.cos(E)[:, None] * np.sin(A), np.sin(E)[:, None] * np.ones(na), np.cos(E)[:, None] * np.cos(A)], -1); RH, RS = np.zeros((ne, na)), np.zeros((ne, na))
    for i in range(ne):
        for j in range(na):
            d = Vector(D[i, j]); o = Vector(c) + d * 9
            for b, R in ((hb, RH), (sb, RS)): h, _, _, k = b.ray_cast(o, -d, 9); R[i, j] = 9 - k if h is not None else 0
    on = RH > np.maximum(RS - .01, .2); back = np.abs((A + np.pi) % (2 * np.pi) - np.pi) > 1.5
    if low is not None: on &= (E[:, None] > np.radians(low)) | ~back
    ring = lambda a, pad: np.stack([np.pad(np.roll(a, s, 1), ((1, 1), (0, 0)), constant_values=pad)[1 + r:1 + r + ne] for s in (-1, 0, 1) for r in (-1, 0, 1)])
    big = ring(on, False).max(0); full = ring(big, True).min(0) | on; R = np.where(on, RH, 0)                       # (small gaps between the locks are closed)
    lab, nl = label(~full); rim = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    for i in range(1, nl + 1):
        if i not in rim and (lab == i).sum() < 60: full |= lab == i                                                  # (... and so is every hole in the middle of the hair)
    for _ in range(9): w = ring(np.where(R > 0, 1.0, 0), 0).sum(0); s = ring(R, 0).sum(0); R = np.where((R == 0) & full & (w > 0), s / np.maximum(w, 1), R)
    mean = lambda a: ring(np.where(full, a, 0), 0).sum(0) / np.maximum(ring(np.where(full, 1.0, 0), 0).sum(0), 1)
    M = R.copy()
    for _ in range(5): M = np.where(full, mean(M), 0)
    R = np.where(full, M + (R - M) * deep, 0)
    for _ in range(blur): R = np.where(full, R * .6 + .4 * mean(R), 0)
    dp, k = np.zeros((ne, na)), full.copy()                                                                      # how many cells from the edge: hair rises from the hairline
    for _ in range(10): dp += k; k = ring(k, True).min(0) & k
    R = np.where(full, np.maximum(np.minimum(R + gap, RS + .05 + dp * .11), RS + .035 * np.minimum(dp, 3)), np.maximum(RS, .3) - .10); edge = ring(full, False).max(0); V = c + D * R[..., None]; q = lambda i, j: i * na + j % na; F = []
    for i in range(ne - 1):
        for j in range(na):
            a, b, g, h = (i, j), (i, (j + 1) % na), (i + 1, (j + 1) % na), (i + 1, j)
            if edge[a] and edge[b] and edge[g] and edge[h] and (full[a] or full[b] or full[g] or full[h]):
                F += [(q(*a), q(*b), q(*g)), (q(*a), q(*g), q(*h))] if abs(R[a] - R[g]) < abs(R[b] - R[h]) else [(q(*a), q(*b), q(*h)), (q(*b), q(*g), q(*h))]          # (the diagonal runs along the strand, not across it)
    V = np.concatenate([V.reshape(-1, 3), [c + [0, R[-1].mean(), 0]]])
    if full[-1].any(): F += [(q(ne - 1, j), q(ne - 1, j + 1), ne * na) for j in range(na)]
    return Mesh(V, np.array(F), locks[0].M[0]).used()


def crest(x, R, k, n):
    """a lock (a tube: rings of points, their undersides last) as a ridge of n rings with k points across; a thin end closes to a tip"""
    m = R.shape[1]; pick = {4: [[0], [1], [2]], 5: [[0], [1, 2], [3]], 6: [[0], [1, 2, 3], [4]]}.get(m, [[0], [m // 4], [m // 2]])
    if k == 2: pick = [pick[0], pick[2]]
    if k == 4 and m in (5, 6): pick = [[0], [1], [2] if m == 5 else [3], [m - 2] if m == 5 else [4]]
    u = np.linspace(0, len(R) - 1, n); i = np.minimum(u.astype(int), len(R) - 2); t = (u - i)[:, None, None]; Q = R[i] * (1 - t) + R[i + 1] * t; P = np.stack([Q[:, j].mean(1) for j in pick], 1); k = P.shape[1]; w = np.linalg.norm(P[:, 0] - P[:, -1], axis=1); V = P.reshape(-1, 3); F = []
    if k == 2: V = V + np.repeat((Q[:, pick[0][0] + 1] - Q[:, [pick[0][0], pick[1][0]]].mean(1)) * .5, 2, 0)
    tip = w[-1] < .45 * w.max()
    if tip: V = np.concatenate([V[:-k], P[-1].mean(0, keepdims=True)])
    for a in range(n - 1):
        for b in range(k - 1):
            q = a * k + b
            if tip and a == n - 2: F.append((q, q + 1, len(V) - 1))
            else: F += [(q, q + 1, q + k + 1), (q, q + k + 1, q + k)]
    F = np.array(F); c = V[F].mean(1); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); mid = Q.mean(1); out = c - mid[np.linalg.norm(c[:, None] - mid[None], axis=2).argmin(1)] + (R[0].mean(0) - R[0][-1]) * .2
    if (out * fn).sum() < 0: F = F[:, ::-1]
    o = Mesh(V, F, x.M[0]); o.A = {q: np.repeat(v[:1], len(V), 0) for q, v in x.A.items()}; return o


def heap(ps, n, na=18, ne=11):
    """a pile of curls as one ball of n facets that follows them from outside; each facet in the colour of the curl it comes from"""
    g = join(ps); t = tree(g); c = ps[0].V.mean(0); r0 = np.linalg.norm(ps[0].V - c, axis=1).mean(); E = np.linspace(-1.35, 1.35, ne); A = np.arange(na) / na * 2 * np.pi; P = np.zeros((ne, na, 3))
    for i, e in enumerate(E):
        for j, a in enumerate(A + .5 * (i % 2) * 2 * np.pi / na): d = np.array([np.cos(e) * np.sin(a), np.sin(e), np.cos(e) * np.cos(a)]); h = t.ray_cast(Vector(c + d * 9), Vector(-d), 9); P[i, j] = c + d * max(r0, np.linalg.norm(np.array(h[0]) - c) if h[0] is not None else r0)
    rr = np.linalg.norm(P - c, axis=2); lim = np.minimum(rr, 1.12 * np.median(rr)); P = c + (P - c) * (lim / rr)[..., None]                                                          # (a curl that has slipped out of it makes no horn)
    V = np.concatenate([P.reshape(-1, 3), [c + [0, -r0, 0]], [c + [0, np.linalg.norm(P[-1] - c, axis=1).mean(), 0]]]); q = lambda i, j: i * na + j % na; F = [f for i in range(ne - 1) for j in range(na) for f in ((q(i, j), q(i, j + 1), q(i + 1, j + 1)), (q(i, j), q(i + 1, j + 1), q(i + 1, j)))] + [(q(0, j + 1), q(0, j), ne * na) for j in range(na)] + [(q(ne - 1, j), q(ne - 1, j + 1), ne * na + 1) for j in range(na)]
    F = np.array(F); fc = V[F].mean(1); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = np.where((((fc - c) * fn).sum(1) < 0)[:, None], F[:, ::-1], F); m = Mesh(V, F, ps[0].M[0]); m.A = {k: np.repeat(v[:1], len(V), 0) for k, v in ps[0].A.items()}; from portrait import thin; m = thin(m, n); m.A = {k: np.repeat(v[:1], len(m.V), 0) for k, v in ps[0].A.items()}
    for i, x in enumerate(m.V[m.F].mean(1)): k = t.find_nearest(Vector(x))[2]; m.M[i] = g.M[k]
    return m


def bloom(ps):
    """a rose for the middle distance: the small flower of blossom() lifted out of a ring of five petals, each a kite that curls outwards"""
    o = blossom(ps); c = ps[0].V.mean(0); r = np.linalg.norm(o.V[6:] - c, axis=1).mean(); ax = nrm(o.V[0] - c); x = nrm(np.cross([0, 1, .1], ax)); y = np.cross(ax, x); o.V = c + (o.V - c) * .66 + ax * r * .30; V, F = [], []
    for j in range(5):
        a = 2 * np.pi * (j + .3) / 5; d = np.cos(a) * x + np.sin(a) * y; s = np.cross(ax, d); b = len(V); V += [c + ax * r * .12 + d * r * .18, c + d * r * .78 + s * r * .52 + ax * r * .16, c + d * r * 1.16 - ax * r * (.10 + .08 * (j % 2)), c + d * r * .78 - s * r * .52 + ax * r * .10]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    V, F = np.array(V), np.array(F); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = np.where(((fn @ ax) < 0)[:, None], F[:, ::-1], F); m = Mesh(V, F, ps[0].M[0]); m.A = {q: np.repeat(v[:1], len(V), 0) for q, v in ps[0].A.items()}; return join([o, m])


def blossom(ps):
    """a rose (styles.rose: a ball and fourteen petals) as one faceted flower of fifteen triangles, facing away from the head"""
    b = ps[0].V; c = b.mean(0); V = np.concatenate([p.V for p in ps]); r = np.quantile(np.linalg.norm(V - c, axis=1), .9); ax = c - [0, 1.75, -.15]; ax /= np.linalg.norm(ax); x = np.cross([0, 1, .1], ax); x /= np.linalg.norm(x); y = np.cross(ax, x); a = np.arange(5) * 2 * np.pi / 5
    P = np.concatenate([[c + ax * r * .55], c + ax * r * .40 + (np.cos(a + .6)[:, None] * x + np.sin(a + .6)[:, None] * y) * r * .55, c - ax * r * .10 + (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y) * r]); F = [(0, 1 + j, 1 + (j + 1) % 5) for j in range(5)]
    for j in range(5): k = (j + 1) % 5; F += [(1 + j, 6 + j, 6 + k), (1 + j, 6 + k, 1 + k)]
    n = ps[0]; o = Mesh(P, np.array(F), n.M[0]); o.A = {q: np.repeat(v[:1], len(P), 0) for q, v in n.A.items()}; return o


def slip(p, skin, ring, stops=4, h=.80, out=.05, most=.12, tip=.35):
    """a brow as a flat slip: from rings of `ring` points to a band with a ridge, close over the reduced skin. p: the fine piece, left half first"""
    n = len(p.V) // 2; S = p.A['S']; b = tree(skin); V, F, SS, WW = [], [], [], []
    for side in (0, 1):
        R = p.V[side * n:(side + 1) * n].reshape(-1, ring, 3); Q = S[side * n:(side + 1) * n].reshape(len(R), ring, -1); W = p.A['W'][side * n:(side + 1) * n].reshape(len(R), ring, -1); c = R.mean(1); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); i0 = len(V)
        for k, t in enumerate(np.linspace(0, 1, stops)):
            i = int(np.abs(l / l[-1] - t).argmin()); r = R[i]; o = nrm(c[i] - [0, 1.75, -.6]); o = nrm(o * [1, .4, 1]); a = nrm(c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]); up = np.cross(o, a); up = nrm(up * np.sign(up[1])); y = (r - c[i]) @ up; hh = max((y.max() - y.min()) / 2, .05) * h * (1 if k < stops - 1 else tip)
            for d, z in ((-hh, 0), (hh, 0)):
                q = c[i] + up * ((y.max() + y.min()) / 2 + d); f, _, _, e = b.ray_cast(Vector(q + o * 1.5), Vector(-o), 3); g = (1.5 - e) if f is not None else 0; x = (q - c[i]) @ o; V.append(q + o * (g + out - 0)); SS.append(Q[i].mean(0)); WW.append(W[i].mean(0))
        for k in range(stops - 1): a, b_, c_, d = i0 + k * 2, i0 + k * 2 + 1, i0 + k * 2 + 3, i0 + k * 2 + 2; F += [(a, b_, c_), (a, c_, d)] if side else [(a, c_, b_), (a, d, c_)]
    V, F = np.array(V), np.array(F); V = clear(V, F, b, np.array([0, 0, 1.0]), .02, 2); t = V[F]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); bad = f[:, 2] < 0; F[bad] = F[bad][:, ::-1]; return Mesh(V, F, p.M[0], S=np.array(SS), W=np.array(WW), blush=np.zeros((len(V), 1)), stub=np.zeros((len(V), 1)))


def onto(b, q, d, out, far=1.5):
    """a point brought to `out` over the surface b, looking along -d"""
    h, _, _, k = b.ray_cast(Vector(q + d * far), Vector(-d), far * 2); return q + d * ((far - k if h is not None else 0) + out)


T3 = np.array([(a, b, 6 - a - b) for a in range(7) for b in range(7 - a)]) / 6


def clear(V, F, b, d, out=.012, it=3, far=.2):
    """raises a slip along d until nothing of the surface b, as far as it lies close by, comes through it"""
    for _ in range(it):
        for f in F:
            f = list(f)
            for w in T3:
                h, _, _, k = b.ray_cast(Vector(w @ V[f] + d * far), Vector(-d), far + .05)
                if h is not None and far - k + out > 0: V[f] += d * ((far - k + out) * (w > .15))[:, None]
    return V


def lidline(h, skin, k, one):
    """the dark line of the upper lid, both eyes; k: the person's own lashes"""
    from face import lashes
    v, _ = lashes(h, n=5, **{a: x for a, x in k.items() if a not in ('n',)}); r = v.reshape(-1, 3, 3); r[:, 0] = r[:, 0] * .8 + r[:, 2] * .2; r[:, 2] = r[:, 2] * 1.15 - r[:, 0] * .15; b = tree(skin); E = h.eyes[0]['pos']; V = []
    for a in r:
        for q in (a[0], a[2]): d = nrm(q - E); V.append(onto(b, q, d, .025, .5) if np.linalg.norm(q - E) < np.linalg.norm(onto(b, q, d, .025, .5) - E) else q)
    V = np.array(V); n = len(r); F = np.array([f for i in range(n - 1) for f in ((2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2))]); return two(V, F, one)


def two(V, F, one, mat=0):
    """a slip and its mirror image, both looking forward"""
    t = V[F]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); F = F.copy(); w = f[:, 2] < 0; F[w] = F[w][:, ::-1]; n = len(V); return Mesh(np.concatenate([V, V * [-1, 1, 1]]), np.concatenate([F, F[:, ::-1] + n]), mat, W=np.tile(one, (2 * n, 1)), blush=np.zeros((2 * n, 1)), stub=np.zeros((2 * n, 1)))


def mouth(m, skin, lm, lip, dark, one, high=1.0):
    """a closed mouth painted on the reduced skin: two lips and the line between them. m: the fine skin, lm: the middle of the mouth, high: how much of the lips' height shows (a man's look painted when they are shown in full)"""
    f = m.F[m.M == lip]; v = m.V[np.unique(f)]; v = v[v[:, 2] > lm[2] - .75]; hw = np.abs(v[:, 0]).max(); b = tree(skin); V, X = [], np.array([0, .34, .70, 1.0]); d = np.array([0, 0, 1.0]); c = v[np.abs(v[:, 0]) > hw * .9][:, 1].mean()
    for x in X:
        q = v[np.abs(np.abs(v[:, 0]) - x * hw) < .12 * hw]; hi, lo = (q[:, 1].max(), q[:, 1].min()) if x < 1 else (c, c); y = lm[1] + (c - lm[1]) * x ** 2; hi, lo = y + min((hi - y) * high, .20 if high < .9 else 1), y + (lo - y) * high; z = q[:, 2].max()
        for yy, o in ((hi, .015), (y, .03), (lo, .03)): V.append(onto(b, np.array([x * hw, yy, z]), d, o, .22))      # (from close by: a big nose hangs over the lip)
    V = np.array(V); F, M = [], []
    for i in range(3):
        a, e = i * 3, i * 3 + 3; F += [(a, a + 1, e + 1), (a + 1, a + 2, e + 1)] + ([(a, e + 1, e), (a + 2, e + 2, e + 1)] if i < 2 else [])
    V = clear(V, F, b, d)
    o = len(V); L = np.array([V[1] + [0, .028, .02], V[1] + [0, -.028, .02], V[4] + [0, .02, .02], V[4] + [0, -.02, .02], V[10] + [.02, 0, .02]]); F += [(o, o + 1, o + 2), (o + 1, o + 3, o + 2), (o + 2, o + 3, o + 4)]; V = np.concatenate([V, L]); F = np.array(F); k = two(V, F, one, lip); n = len(F); k.M[np.r_[n - 3:n, 2 * n - 3:2 * n]] = dark; return k
