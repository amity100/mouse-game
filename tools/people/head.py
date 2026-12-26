"""The head: anatomy (mh.py) -> caricature -> big cartoon eyes with real lids -> expressions.

Everything is one function warp(raw vertices, eye state), so an expression (a CC0 target, or one of ours) goes through exactly the
same caricature as the calm face, and the difference of the two is the morph.
Work space: MakeHuman's decimetres. to_head() turns it into the game's head-bone space (chin at about -0.3, crown at about 3.6).
"""
import numpy as np
import mh

NB = 13380                      # vertices of the body itself (helpers come after)
LM = dict(crown=881, hairline=983, brow=234, glabella=227, nasion=133, nosetip=5054, subnasale=343, uplip=455, stomU=520, stomL=523, lolip=496, sulcus=724, pogonion=5211, menton=747)
_t = {}


def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def topo():
    """the rings of 28 vertices around the left eye, from the brow bone (0) to the lid's rim (10) and into the socket (11 ..), all counted
    from the outer corner over the upper lid; ring k, place i is joined by an edge to ring k+1, place i"""
    if _t: return _t
    b = mh.base(); q = mh.group('body'); v = b['v']; VF = [[] for _ in range(NB)]; EA = [set() for _ in range(NB)]
    for i, f in enumerate(q):
        for a, c in zip(f, np.roll(f, -1)): VF[a].append(i); EA[a].add(int(c)); EA[c].add(int(a))
    def grow(cur, seen):
        nx = set()
        for a in cur:
            for fi in VF[a]: nx.update(int(x) for x in q[fi])
        return nx - seen
    cur = {7958}; seen = set(cur); R = [cur]                       # a vertex deep in the left socket
    for _ in range(20): cur = grow(cur, seen); seen |= cur; R.append(cur)
    cur = R[19]; seen = set(R[19]) | R[20]; L = []
    st = max(cur, key=lambda i: v[i][0]); up = max((x for x in EA[st] if x in cur), key=lambda i: v[i][1])
    for k in range(22):
        o = [st, up]
        while len(o) < len(cur): o.append(next(x for x in EA[o[-1]] if x in cur and x not in o))
        L.append(o); nx = grow(cur, seen); seen |= nx
        if k == 21: break
        st = next(x for x in EA[o[0]] if x in nx); up = next(x for x in EA[o[1]] if x in nx); cur = nx
    _t['loops'] = np.array(L); _t['mir'] = mh.mirror(); _t['EA'] = EA; _t['VF'] = VF
    rim = set(sum(L[:12], [])); inner = set().union(*[s for s in R[:12]], *[set(l) for l in L[12:]]) - rim; inner = np.array(sorted(inner)); _t['socket'] = np.unique(np.concatenate([inner, _t['mir'][inner]]))
    return _t


def eyeball(v, side='l'):
    p = v[np.unique(mh.group(f'helper-{side}-eye'))]; return (p.max(0) + p.min(0)) / 2, (p.max(0) - p.min(0)).max() / 2


def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


EYE = dict(bag=0.5, clearU=15, clearL=9, flat=(1.4, 2.4, 3.8, 6.0), soft=16, k=1.4, dx=0.03, dy=0.0, dz=0.0, yaw=9, up=30, lo=20, inn=47, out=52, tilt=4, apexU=0.0, apexL=0.12, pU=2.1, qU=1.5, pL=2.2, qL=1.4, lid=0.030, fold=0.35, reach=0.62, plain=0, broad=0.0)      # plain: that much smoother round the eyes, on the bridge of the nose and under the eyes (a child); broad: the bridge filled up


class Head:
    def __init__(s, macro, feat=None, eye=None, ops=(), soft=0, size=3.9, ezoff=1.25, chin=-0.3, zoom=1.0):
        """size: chin to crown in the game; chin: its height over the head bone; zoom: a child is first brought to a grown-up's size (all numbers here are meant for that)"""
        s.eye = {**EYE, **(eye or {})}; s.ops = list(ops); T = topo(); s.T = T
        s.raw = (mh.base()['v'] + mh.dense(macro)) * zoom + mh.dense(feat or {}); v = s.raw; s.E0, s.r0 = eyeball(v); s.lm = {k: v[i].copy() for k, i in LM.items()}
        s.near = s.mask_near(); s.softness = s.mask_face() if soft else None; s.soft = soft; s.E0, s.r0 = eyeball(s.carve(v)); e = s.eye; s.r1 = s.r0 * e['k']
        s.E1 = s.E0 + [e['dx'], e['dy'], s.r0 - s.r1 + e['dz']]                     # the bigger ball grows back into the head, its front stays
        s.neutral = s.warp(v); n = s.neutral
        s.S = size / (n[LM['crown'], 1] - n[LM['menton'], 1]); s.O = np.array([0, n[LM['menton'], 1] - chin / s.S, s.E1[2] - ezoff / s.S]); s.ezoff = ezoff
        s.eyes = [dict(pos=s.to_head(s.E1 * [k, 1, 1]), r=s.r1 * s.S, yaw=np.radians(e['yaw']) * k) for k in (1, -1)]

    def to_head(s, p): return (np.asarray(p) - s.O) * s.S

    # ---- relaxing the skin (uniform Laplacian, fixed masks: a linear step, so expressions pass through it like the calm face)
    def relax(s, v, w, it, lam=0.5):
        if not it: return v
        if 'edges' not in _t:
            q = mh.group('body'); e = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), axis=1), axis=0); _t['edges'] = e; _t['deg'] = np.bincount(e.ravel(), minlength=NB)
        e, deg = _t['edges'], _t['deg']; m = (w[e[:, 0]] > 0) | (w[e[:, 1]] > 0); e = e[m]; v = v.copy(); ids = np.where(w > 0)[0]
        for _ in range(it):
            a = np.zeros((NB, 3)); np.add.at(a, e[:, 0], v[e[:, 1]]); np.add.at(a, e[:, 1], v[e[:, 0]]); v[ids] += (a[ids] / deg[ids][:, None] - v[ids]) * (w[ids] * lam)[:, None]
        return v

    def mask_near(s):
        """the band of skin around the eye rings (outside of the lids), both sides"""
        T = s.T; L = T['loops']; seen = set(L[:12].ravel().tolist()) | set(T['socket'].tolist()); w = np.zeros(NB); w[L[0]] = 1; w[L[1]] = 1; w[L[2]] = 0.6; w[L[3]] = 0.25; cur = set(L[0].tolist())
        for g in (1.0, 1.0, 1.0, 0.9, 0.7, 0.45, 0.2):
            nx = set()
            for a in cur: nx |= T['EA'][a]
            nx -= seen; seen |= nx; cur = nx
            for i in nx: w[i] = max(w[i], g)
        m = T['mir'][:NB]; return np.maximum(w, w[m])

    def mask_face(s):
        """cheeks, brow, chin, cranium, neck: all that may be smooth; not lips, nostrils, nose tip, lids, ears"""
        v = s.raw[:NB]; T = s.T; w = (v[:, 1] > s.lm['menton'][1] - 1.0).astype(float); L = T['loops']
        hard = lambda c, r: smooth(0.6, 1.15, np.linalg.norm((v - c) / r, axis=1)); mo = (s.lm['uplip'] + s.lm['lolip']) / 2; w *= hard(mo - [0, 0, 0.1], np.array([.36, .17, .4])); w *= hard(s.lm['nosetip'] - [0, 0.06, 0.1], np.array([.24, .22, .3]))
        w[L[2:12].ravel()] = 0; w[T['mir'][L[2:12].ravel()]] = 0; w[T['socket']] = 0; W = mh.weights(); 
        ear = np.unique(np.concatenate([np.where(np.abs(mh.target(f'ears/{k}-ear-scale-incr')[:NB]).sum(1) > 1e-4)[0] for k in 'lr'])); w[ear] = 0; return w

    def carve(s, v):
        v = np.array(v, float)
        for op in s.ops: v = op(v, s)
        return v if s.softness is None else s.relax(v, s.softness, s.soft)

    # ---- the lids: 28 columns from the outer corner over the top to the inner corner and back below
    def rim(s, blink=0.0, wide=0.0, squint=0.0, low=0.0):
        """directions (azimuth, elevation) of the lid's rim; blink 0..1 closes it, wide opens it further, squint lifts the lower lid"""
        e = s.eye; a = s.rim_a; up = s.rim_up; el0 = e['tilt'] * (1 - a) - e['tilt'] * 0.4 * a
        def hump(a, p, q, sk): a = np.clip(a, 0, 1) ** (2.0 ** sk); return np.clip(1 - np.abs(2 * a - 1) ** p, 0, 1) ** (1 / q)
        hU = e['up'] * hump(a, e['pU'], e['qU'], -e['apexU']); hL = e['lo'] * hump(a, e['pL'], e['qL'], e['apexL'])
        U = el0 + hU * (1 + 0.22 * wide); L = el0 - hL * (1 + 0.14 * wide)
        L = L + (U - L) * (0.42 * squint); U = U - (U - L) * 0.16 * squint; U = U - (U - L) * low
        C = L + (U - L) * 0.16 + 1.5 * np.sin(np.pi * a) * -1                                     # where the lids meet: low on the ball, a gentle smile line
        el = np.where(up, U + (C - U) * blink, L + (C - L) * blink)
        return np.radians(e['out'] + (-e['inn'] - e['out']) * a), np.radians(el)

    def warp(s, v, blink=0.0, wide=0.0, squint=0.0, low=0.0):
        v = s.carve(v); T = s.T; e = s.eye; L = T['loops']; mir = T['mir']
        # 1. the whole eye region grows with the ball (both sides), dying out towards brow, nose and cheek
        for k in (1, -1):
            E = s.E0 * [k, 1, 1]; d = (v - E) / [1, 1.0, 1.5]; r = np.linalg.norm(d, axis=1); w = 1 - smooth(0.16, e['reach'], r)
            w = w * (1 - smooth(0.02, -0.12, v[:, 0] * k) * 1.0)                                    # (never across the nose)
            m = (v - E) * [e['k'] - 1, e['k'] - 1, (e['k'] - 1) * 0.35] * (1 - smooth(0.10, 0.9, r))[:, None] + (s.E1 - s.E0) * [k, 1, 1] * [1, 1, 0]
            v = v + m * w[:, None]
        # 2. the lids themselves, left eye; the right one is its mirror
        R = ry(np.radians(e['yaw'])); q = np.array([v[L[j]] for j in range(12)]); d = (q - s.E1) @ R; rad = np.linalg.norm(d, axis=2); az = np.arctan2(d[..., 0], d[..., 2]); el = np.arcsin(np.clip(d[..., 1] / rad, -1, 1))
        if not hasattr(s, 'rim_a'):                                                          # the natural spacing of the 28 columns between the corners
            i0 = 0; i1 = int(np.argmin(az[10])); s.rim_i1 = i1; s.rim_a = np.clip((az[10, i0] - az[10]) / (az[10, i0] - az[10, i1]), 0, 1); s.rim_up = np.arange(28) <= i1
            s.frac = None
        caz, cel = s.rim(blink, wide, squint, low); caz0, cel0 = s.rim(); th = e['lid'] * s.r1 / 0.2 * 1.0
        def step(j, j1): return np.hypot((az[j] - az[j1]) * np.cos(el[j]), el[j] - el[j1])
        cum = np.zeros((12, 28))
        for j in range(9, -1, -1): cum[j] = cum[j + 1] + step(j, j + 1)
        fr = cum[:11] / cum[3]                                                                # 0 at the rim (10), 1 at ring 3
        # outside of the rim each column walks outwards from the middle of the opening: rings 3..0 keep a growing distance from a wide open
        # rim (more above: a visible plate of lid under the brow)
        mid = np.radians((e['out'] - e['inn']) / 2); ux, uy = (caz0 - mid) * 0.8, cel0 - np.radians((e['up'] - e['lo']) * 0.35); un = np.hypot(ux, uy); ux, uy = ux / un, uy / un; bow = np.where(s.rim_up, np.sin(np.pi * s.rim_a), 0)
        need = [np.radians(e['clearL'] + (e['clearU'] - e['clearL']) * bow) * g for g in (1.0, 1.45, 1.9, 2.3)]
        naz, nel, nr = az.copy(), el.copy(), rad.copy()
        for j in (3, 2, 1, 0):
            proj = (az[j] - caz0) * ux + (el[j] - cel0) * uy; push = np.maximum(0, need[3 - j] - proj); naz[j] = az[j] + ux * push; nel[j] = el[j] + uy * push
            hi = s.r1 + th * e['flat'][3 - j]; k = np.where(s.rim_up, 1.0, 0.45) * (1.0, 0.9, 0.7, 0.4)[3 - j]; nr[j] = nr[j] - np.maximum(0, nr[j] - hi) * k       # the brow bone does not hang over the lid
            if j >= 1: nr[j] = np.where(s.rim_up, nr[j], np.maximum(nr[j], (s.r1 + th * 0.95) * (1 - e['bag']) + nr[j] * e['bag']))        # no groove under the eye without bags
        for j in range(10, 3, -1):
            f = np.clip(fr[j], 0, 1); f = f * 0.85 + 0.15 * (10 - j) / 7; naz[j] = caz + (naz[3] - caz) * f; nel[j] = cel + (nel[3] - cel) * f
            lift = {10: 0.10, 9: 0.55, 8: 0.95, 7: 1.05, 6: 1.1, 5: 1.1, 4: 1.0}[j]; ball = s.r1 + th * lift; wn = smooth(0.25, 1.0, np.full(28, f.mean()))
            shell = ball + np.clip(nr[j] - ball, 0, th * 0.5) * wn                                  # the lid is a clean shell over the ball; only its last ring starts to join the face
            fill = s.r1 + th * (0.95 + 0.12 * (9 - j) / 5); low_ = np.where(j <= 7, shell + (np.maximum(nr[j], fill) - shell) * (1 - e['bag']), shell)
            nr[j] = np.where(s.rim_up, shell, low_)
            # the fold of the upper lid: a groove under the brow bone
            if j in (5, 4): nr[j] -= th * e['fold'] * (1.0 if j == 5 else 0.6) * np.where(s.rim_up, np.sin(np.pi * s.rim_a), 0) * (1 - 0.8 * blink)
        naz[11] = naz[10] + (naz[10] - naz[9]) * 0.4; nel[11] = nel[10]; nr[11] = s.r1 * 0.97
        P = np.stack([np.sin(naz) * np.cos(nel), np.sin(nel), np.cos(naz) * np.cos(nel)], -1) * nr[..., None] @ R.T + s.E1
        old = v.copy()
        for j in range(12): v[L[j]] = P[j]; v[mir[L[j]]] = P[j] * [-1, 1, 1]
        v = s.relax(v, s.near, e['soft'])
        if e['plain']: v = s.child(v, e)
        # 3. nothing of the skin may dip into the eyeball
        for k in (1, -1):
            E = s.E1 * [k, 1, 1]; d = v[:NB] - E; r = np.linalg.norm(d, axis=1); m = (r < s.r1 * 1.004) & (d[:, 2] > 0); m[L[11]] = False; m[mir[L[11]]] = False; m[T['socket']] = False
            v[:NB][m] = E + d[m] / r[m][:, None] * s.r1 * 1.006
        return v

    def child(s, v, e):
        """no hollows, no lines: the skin round the eyes and over the bridge of the nose as taut and full as a one-year-old's"""
        if not hasattr(s, 'wchild'):
            n = v[:NB]; tip, br = n[LM['nosetip']], n[LM['brow']]; L = s.T['loops']; g = lambda c, r: np.exp(-(((np.abs(n[:, 0]) - c[0]) / r[0]) ** 2 + ((n[:, 1] - c[1]) / r[1]) ** 2 + ((n[:, 2] - c[2]) / r[2]) ** 2)); ey = s.E1
            w = np.maximum(g((0, (ey[1] + br[1]) / 2, tip[2] - .1), (.26, .34, .5)), np.maximum(g((ey[0] + .04, ey[1] - .34, ey[2] + .1), (.50, .30, .5)), g((ey[0], ey[1] + .36, ey[2] + .15), (.45, .20, .45)))); w = np.clip(w * 1.6, 0, 1); w *= smooth(.08, .24, np.linalg.norm((n - tip) / [1.1, 1, 1], axis=1)); w[n[:, 2] < ey[2] - .35] = 0; mo = (n[LM['uplip']] + n[LM['lolip']]) / 2; w *= smooth(.7, 1.3, np.linalg.norm((n - mo + [0, 0, .1]) / [.42, .19, .45], axis=1))
            for j in range(3, 12):                                                          # the plate of the lower lid melts into the cheek, the upper one stays a lid
                k = np.where(s.rim_up, (.5, .2, 0, 0, 0, 0, 0, 0, 0)[j - 3], (1, 1, .9, .7, .4, .15, 0, 0, 0)[j - 3]); w[L[j]] = k; w[s.T['mir'][L[j]]] = k
            w[s.T['socket']] = 0; s.wchild = np.clip(w, 0, 1); s.wbroad = g((0, ey[1] + .02, tip[2] - .12), (.17, .26, .4)) * smooth(tip[1] + .02, tip[1] + .20, n[:, 1])
        v = v.copy(); v[:NB, 2] += e['broad'] * s.wbroad; return s.relax(v, s.wchild, e['plain'])

    def morph(s, spec=None, **eye): return s.warp(s.raw + mh.dense(spec or {}), **eye) - s.neutral


# ---- the little chisels: ops for Head(ops=[...]); each returns a function (vertices, head) -> vertices. Places are landmark names or points
def _at(v, s, at, side):
    """a landmark, or a point whose numbers may be landmarks' names: (.5, 'stomU', .7) = at the height of the mouth"""
    p = s.lm[at] if isinstance(at, str) else np.array([s.lm[q][k] if isinstance(q, str) else q for k, q in enumerate(at)], float); return p * [side, 1, 1]


def grow(at, r, sc=(1, 1, 1), mv=(0, 0, 0), both=False, inner=0.0):
    """scale by sc and move by mv around a point, with a soft ellipsoidal edge of radii r"""
    r = np.broadcast_to(np.asarray(r, float), 3); sc = np.asarray(sc, float); mv = np.asarray(mv, float)
    def f(v, s):
        o = v.copy()
        for k in ((1, -1) if both else (1,)):
            c = _at(v, s, at, k); q = np.linalg.norm((v - c) / r, axis=1); w = (1 - smooth(inner, 1, q))[:, None]; o += ((v - c) * (sc - 1) + mv * [k, 1, 1]) * w
        return o
    return f


def level(y0, y1, sx=1.0, sz=1.0, zc=None, x0=0.0):
    """scale the width (and depth about zc) by a factor that comes in between the heights y0 (none) and y1 (full); landmark names allowed"""
    def f(v, s):
        a = s.lm[y0][1] if isinstance(y0, str) else y0; b = s.lm[y1][1] if isinstance(y1, str) else y1; w = np.clip((v[:, 1] - a) / (b - a), 0, 1); w = w * w * (3 - 2 * w); o = v.copy()
        o[:, 0] = v[:, 0] * (1 + (sx - 1) * w); z = s.E0[2] - 0.6 if zc is None else zc; o[:, 2] = z + (v[:, 2] - z) * (1 + (sz - 1) * w); return o
    return f


def squash(y0, y1, k):
    """the stretch of face between two heights becomes k times as tall; all above moves along"""
    def f(v, s):
        a = s.lm[y0][1] if isinstance(y0, str) else y0; b = s.lm[y1][1] if isinstance(y1, str) else y1; lo, hi = min(a, b), max(a, b); o = v.copy(); y = v[:, 1]
        # a smooth ramp instead of two kinks
        t = np.clip((y - lo) / (hi - lo), 0, 1); o[:, 1] = y + (k - 1) * (hi - lo) * (t * t * (3 - 2 * t)); return o
    return f


def seal(k=1.0, r=(.42, .26)):
    """closes lips that other chisels have pulled apart (the same step for every expression: an open mouth stays open)"""
    def f(v, s):
        if not hasattr(s, '_seal'):
            a, b = v[LM['stomU']], v[LM['stomL']]; m = (a + b) / 2; d = v - m; w = (1 - smooth(.35, 1, np.abs(d[:, 0]) / r[0])) * (1 - smooth(.15, 1, np.abs(d[:, 1]) / r[1])) * (d[:, 2] > -.6); s._seal = np.stack([0 * w, -np.sign(d[:, 1]) * w * max(0, a[1] - b[1] + .002) / 2 * k, -np.sign(d[:, 1]) * w * (a[2] - b[2]) * .35 * k], 1)
        return v + s._seal
    return f
