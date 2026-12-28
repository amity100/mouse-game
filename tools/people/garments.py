"""The wardrobe. Garments are cut out of the dummy (shell.py) or built as sheets round it; each is a Mesh with skin weights ('W') in the bind pose,
its folds sculpted as ridges with sharp backs, laid where cloth really folds: armpit, crook of the elbow, cuff, waistband, crotch, back of the knee,
break over the shoe. The reducer (tool.py) then turns them into planes."""
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import mh
from mesh import Mesh, normals, grid, join
from shell import Shell, ridge
from rig import smooth, nrm, Rx, Ry, Rz

MATS = []
def mat(n):
    if n not in MATS: MATS.append(n)
    return MATS.index(n)


SLEEVE = [  # path (t, side in degrees[, height]), half width, height, lean. Few and big: each becomes two or three planes
    ([(.10, 175, .6), (.40, 120, 1), (.78, 62, .3)], .60, .24, .35), ([(.16, 195, .6), (.50, 240, 1), (.86, 292, .4)], .60, .22, -.35),
    ([(.98, 92, .2), (.86, 36, 1), (.66, -25, .3)], .50, .27, .35), ([(1.04, 92, .2), (1.10, 22, 1), (1.14, -52, .4)], .42, .24, 0), ([(.98, 97, .2), (.84, 155, 1), (.70, 210, .3)], .48, .24, -.3), ([(1.07, 97, .2), (1.22, 165, 1), (1.36, 230, .3)], .46, .22, .3),
    ([(.90, -100, .5), (1.02, -88, 1), (1.14, -76, .5)], .60, .22, 0), ([(1.30, 60, .2), (1.46, -5, 1), (1.62, -70, .3)], .46, .20, .2)]
TROUSER = [
    ([(-.02, 165, .5), (.12, 110, 1), (.20, 45, .2)], .45, .16, .3), ([(.06, 168, .5), (.28, 122, 1), (.50, 78, .2)], .45, .14, .3), ([(.02, 195, .5), (.18, 240, 1), (.34, 290, .2)], .5, .15, -.3), ([(.20, 185, .3), (.42, 225, 1), (.62, 262, .2)], .45, .13, -.2),
    ([(1.00, -90, .3), (.86, -40, 1), (.76, 10, .2)], .45, .18, .3), ([(1.02, -90, .3), (1.14, -38, 1), (1.30, 12, .2)], .45, .18, -.3), ([(1.00, 270, .3), (.88, 218, 1), (.80, 170, .2)], .45, .17, -.3), ([(1.03, 270, .3), (1.16, 215, 1), (1.32, 165, .2)], .45, .17, .3),
    ([(1.42, 60, .2), (1.56, 0, 1), (1.72, -60, .3)], .42, .13, .2), ([(1.46, 110, .2), (1.60, 170, 1), (1.74, 230, .3)], .42, .13, -.2)]


class Tailor:
    def __init__(s, bm, P, level=1):
        """P: all of MakeHuman's vertices in the bind pose"""
        s.bm, s.rig, s.P = bm, bm.rig, P; s.sh = s.S = Shell(bm, P, level); s.W0 = bm.W0; s.bodyF = mh.tris(mh.group('body')); s.bvh = BVHTree.FromPolygons(P[:13380].tolist(), s.bodyF.tolist()); s.PW = bm.weights(P); I = s.rig.idx
        s.HIP = s.rig.HIP; s.belt = s.HIP + s.rig.p.get('belt', 1.55); s.wx = np.zeros(len(s.rig.names))

    # ---- helpers
    def w(s, **k):
        """one row of weights: w(chest=.5, spine=.5)"""
        r = np.zeros(len(s.rig.names))
        for n, v in k.items(): r[s.rig.idx[n]] = v
        return r / r.sum()

    def near(s, X, only=None):
        """weights of the body's skin nearest to the points"""
        F = s.bodyF; out = np.zeros((len(X), s.PW.shape[1]))
        for i, x in enumerate(X):
            p, n, f, d = s.bvh.find_nearest(Vector(x)); t = F[f]; A = s.P[t]; e = 1 / (np.linalg.norm(A - np.array(p), axis=1) + .02); out[i] = (s.PW[t] * e[:, None]).sum(0) / e.sum()
        if only is not None:
            m = np.zeros(out.shape[1], bool); m[[s.rig.idx[n] for n in only]] = True; out[:, ~m] = 0
        return out / np.maximum(out.sum(1, keepdims=True), 1e-9)

    def soft(s, it=6, lam=.5):
        """the dummy without its muscles"""
        m = Mesh(s.S.V, s.S.F); m.relax(it, lam); return m.V

    def tube(s, V, S, limb, prof, sag=0.0):
        """widens a limb of the shell to a profile [(t, radius)] (never inside what is there)"""
        sh, r, W0 = s.S, s.rig, s.W0; T = np.array(prof, float); t = (sh.at if limb == 'arm' else sh.lt)[S]; w = (sh.a if limb == 'arm' else sh.l)[S]; R = np.interp(t, T[:, 0], T[:, 1]); out = np.zeros_like(V); tot = np.zeros(len(V))
        for b, a0, a1 in ((('sh', 0, 1), ('el', 1, 2)) if limb == 'arm' else (('hip', 0, 1), ('knee', 1, 2))):
            M = W0[b + S]; q = (V - M[:3, 3]) @ M[:3, :3]; rr = np.hypot(q[:, 0], q[:, 2]); g = np.maximum(rr, R) / np.maximum(rr, 1e-6); X = np.stack([q[:, 0] * g, q[:, 1], q[:, 2] * g], 1) @ M[:3, :3].T + M[:3, 3]; k = smooth(.86, 1.14, t); k = k if a0 else 1 - k; out += X * k[:, None]; tot += k
        X = out / tot[:, None]; X[:, 1] -= sag * np.clip(R - .5, 0, 9) * (sh.N[:, 1] < 0); k = smooth(.55, .98, w)[:, None]; return V * (1 - k) + X * k

    def limbfolds(s, S, limb, folds, R=1.0, k=1.0, seed=0):
        """height field of a list of folds on a limb"""
        sh = s.S; t = (sh.at if limb == 'arm' else sh.lt)[S]; a = (sh.aa if limb == 'arm' else sh.la)[S]; w = (sh.a if limb == 'arm' else sh.l)[S]; L = (s.rig.p['up'], s.rig.p['fore']) if limb == 'arm' else (s.rig.p['thigh'], s.rig.p['shin']); al = lambda x: np.where(x < 1, x * L[0], L[0] + (x - 1) * L[1]); rad = np.pi / 180 * R; rng = np.random.RandomState(seed + (S == 'R') * 17); H = np.zeros(len(t)); j = .35
        for path, wd, h, lean in folds:
            d = rng.rand(4) - .5; p = [(float(al(np.array(q[0] + d[0] * .06 * j * 2))), (q[1] + d[1] * 22 * j * 2) * rad, q[2] if len(q) > 2 else 1) for q in path]; H = np.maximum(H, ridge(al(t), a * rad, p, wd * (1 + d[2] * .3), h * (1 + d[3] * .5), lean, wrap=2 * np.pi * R))
        return H * k * smooth(.1, .5, w)

    def zigzag(s, S, limb, t0, t1, n, h, w, R=1.0, phase=0.0, seed=0):
        """cloth stacked against a stop (cuff, shoe): short folds that lean over by turns, round the limb"""
        rng = np.random.RandomState(seed); P = []
        for i in range(n): a = 360 * (i + phase) / n; j = rng.rand(3) - .5; P.append(([(t0, a + j[0] * 12, .9), ((t0 + t1) / 2 + j[1] * .04, a + 150 / n * (1 if i % 2 else -1), 1), (t1, a + 200 / n * (1 if i % 2 else -1), .1)], w, h * (1 + j[2] * .5), .2))
        return s.limbfolds(S, limb, P, R, 1.0, seed)

    def out(s, V, H, N=None): return V + (s.S.N if N is None else N) * np.reshape(H, (-1, 1))

    def cloth(s, V, name, keep, rim=.10):
        """cuts a garment out of the dummy: keep = fields, a point belongs to the cloth where all are positive"""
        m = Mesh(V, s.S.F, mat(name), W=s.S.W, id=np.arange(len(V))[:, None].astype(float))
        fs = [np.asarray(f, float) for f in keep]
        m.A['cut'] = np.stack(fs, 1)
        for i in range(len(fs)): side = m.split(m.A['cut'][:, i]); m.keep(side)
        if rim: m.rim(rim)
        del m.A['cut']; return m

    # ---- garments
    def shirt(s, sleeves='long', ease=.13, blouse=.34, r=1.0, seed=1, folds=1.0, body=True, name='shirt', length=None, open_=0.0, end=None, heavy=False, crew=0.0, arm=None, high=0.0):
        """long: buttoned cuffs with links; rolled: up over the elbow; short: a T-shirt's. blouse: how far it hangs over the belt; heavy: few, large folds; crew: how far below the neck a round neckline lies in front; arm: the sleeve's own profile, (t, radius); high: how much further up the neck it is cut (sloping shoulders)"""
        S, rig = s.S, s.rig; V = s.soft(5); V9 = s.soft(26); V = V * S.arm[:, None] + V9 * (1 - S.arm[:, None]); belt = s.belt if length is None else length; tr = 1 - np.clip(S.arm, 0, 1); d = S.y - belt; e = ease + .10 * S.arm + blouse * tr * np.exp(-((d - .75) / .75) ** 2) * (d > -1); V = V + S.N * e[:, None]; out = []
        end = {'long': 1.93, 'rolled': 1.16, 'short': .60}[sleeves] if end is None else end; H = np.zeros(len(V)); big = lambda L, i: [(q, w * 1.5, h * 1.35, l) for q, w, h, l in (L[j] for j in i)]; SL = {'long': SLEEVE, 'rolled': SLEEVE[:3] + SLEEVE[4:5], 'short': SLEEVE[:2]}[sleeves]; SL = big(SLEEVE, (0, 1, 3, 5, 6) if sleeves == 'long' else (0, 1, 2)) if heavy else SL
        for k in 'LR':
            V = s.tube(V, k, 'arm', arm if arm else [(0, 0), (.12, .2), (.32, .96 * r), (.7, .96 * r), (1.0, 1.02 * r), (1.35, 1.0 * r), (1.72, .94 * r), (1.86, .74 * r), (1.93, .60 * r), (2.2, .6 * r)] if sleeves == 'long' else [(0, 0), (.12, .2), (.32, .88 * r), (.62, 1.0 * r), (2.2, 1.0 * r)] if sleeves == 'short' else [(0, 0), (.12, .2), (.32, 1.1 * r), (.7, 1.12 * r), (1.0, 1.15 * r), (2.2, 1.1 * r)], sag=.18)
            H = np.maximum(H, s.limbfolds(k, 'arm', SL, 1.0 * r, folds * 1.15, seed))
            if sleeves == 'long': H = np.maximum(H, s.zigzag(k, 'arm', 1.88, 1.60, 5, .22 * folds, .44, .9 * r, .2, seed))
        if body:
            az = S.az; y = S.y; ah = s.W0['shL'][1, 3] - 1.55; T = lambda path, w, h, lean=0: ridge(-y, az * .034, [(-a, b * .034, c) for a, b, c in path], w, h, lean, wrap=360 * .034)
            for sg in (1, -1) if heavy else ():                                           # from the armpit to the buttons, from the shoulder blade to the small of the back
                for path, w, h, l in (([(ah + .2, 70 * sg, .6), (ah - 1.5, 46 * sg, 1), (belt + 1.0, 14 * sg, .3)], 1.15, .34, .35), ([(ah - .8, 88 * sg, .6), (belt + 1.6, 74 * sg, 1), (belt + .3, 56 * sg, .7)], .95, .26, .2), ([(ah + .1, 112 * sg, .6), (ah - 1.7, 134 * sg, 1), (belt + .6, 160 * sg, .4)], 1.15, .32, -.35)): H = np.maximum(H, T(path, w, h * folds, l * sg) * tr)
            for sg in (1, -1) if not heavy else ():
                for path, w, h, l in (([(ah, 66 * sg, .5), (ah - 1.6, 48 * sg, 1), (belt + 1.1, 26 * sg, .2)], .66, .20, .3), ([(ah - .3, 80 * sg, .5), (ah - 2.2, 76 * sg, 1), (belt + .5, 62 * sg, .4)], .5, .15, 0), ([(ah, 112 * sg, .5), (ah - 1.7, 130 * sg, 1), (belt + .9, 150 * sg, .3)], .66, .20, -.3), ([(ah - .4, 98 * sg, .4), (ah - 2.4, 106 * sg, 1), (belt + .4, 118 * sg, .5)], .5, .14, 0)): H = np.maximum(H, T(path, w, h * folds, l * sg) * tr)
            rng = np.random.RandomState(seed)
            if heavy:
                for i in range(5): a = -152 + 72 * i + rng.rand() * 20; q = rng.rand(); H = np.maximum(H, T([(belt - .05, a, 1), (belt + 1.0 + q * .4, a + 14 * (q - .5), 1), (belt + 2.5 + q, a + 26 * (q - .5), 0)], .95, .32 * folds, .3) * tr)
            for i in range(0 if heavy else 9): a = -170 + 40 * i + rng.rand() * 14; q = rng.rand(); H = np.maximum(H, T([(belt - .05, a, 1), (belt + .8 + q * .5, a + 9 * (q - .5), 1), (belt + 1.9 + q, a + 18 * (q - .5), 0)], .52, .20 * folds) * tr)
        V = s.out(V, H); q = smooth(belt + .30, belt - .10, S.y) * tr; V = V * (1 - q[:, None]) + (s.soft(6) + S.N * .03) * q[:, None]              # tucked in: inside the trousers from the belt down
        top = s.W0['neck'][1, 3] + .30 + high; keep = [np.where(S.arm > .5, 1.0, S.y - (belt - .5)), np.where(S.arm > .4, 1.0, top - S.y - .10 * np.abs(S.az) / 180), np.where(S.arm > .5, end - np.where(S.a['L'] > S.a['R'], S.at['L'], S.at['R']), 1.0)]
        if open_: keep.append(np.where((np.abs(S.az) < 90) & (S.y > top - 6), np.abs(V[:, 0]) - np.clip((S.y - (top - open_)) * .42, -1, 9), 1.0))
        if crew: nk = s.W0['neck'][:3, 3]; s.crewf = lambda V: np.maximum((nk[1] - crew) - V[:, 1], np.hypot(V[:, 0] / 1.12, V[:, 2] - nk[2] - .10) - 1.16); keep.append(np.where(S.arm < .5, s.crewf(V), 1.0))
        if not body: keep.append(S.arm - .02)
        m = s.cloth(V, name, keep); s.last = V; return m

    def cuff(s, S, t0=1.88, t1=2.06, r=.60, name='cuff', n=10, flare=.07, link='gold', oval=.86):
        """a stiff double cuff with a link"""
        M = s.W0['el' + S]; f = s.rig.p['fore']; k = 1 if S == 'L' else -1; rows = [(t0 - .01, r - .10), (t0, r + .02), (t0 + .01, r + .06), (t1, r + flare + .05), (t1 + .005, r + flare - .02), (t1 - .05, r - .06)]; a = np.linspace(0, 2 * np.pi, n, endpoint=False) + .3; P = np.array([[(np.cos(x) * q * oval * k, -(t - 1) * f, np.sin(x) * q) for x in a] for t, q in rows]); V, F = grid(P, True, flip=k < 0); m = Mesh(V @ M[:3, :3].T + M[:3, 3], F, mat(name)); t = np.repeat([x[0] for x in rows], n); W = np.zeros((len(V), len(s.rig.names))); I = s.rig.idx; h = smooth(1.8, 2.1, t); W[:, I['hand' + S]] = .55 + .3 * h; W[:, I['foB' + S]] = .45 - .3 * h; m.A['W'] = W
        if link: q = np.array([-.02 * k, -((t0 + t1) / 2 - 1) * f, -(r + .12)]); b = s.disc(q, [0, 0, -1], .085, .06, 6, link); b.V = b.V @ M[:3, :3].T + M[:3, 3]; b.A['W'] = np.tile(W[n * 2], (len(b.V), 1)); m.add(b)
        return m

    def disc(s, c, n, r, h, k=6, name='button'):
        """a button"""
        n = nrm(np.array(n, float)); x = nrm(np.cross([0.1, 1, .05], n)); y = np.cross(n, x); a = np.linspace(0, 2 * np.pi, k, endpoint=False); R = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y; V = np.concatenate([c + R * r, c + R * r * .8 + n * h, [c + n * h]]); F = [(i, (i + 1) % k, k + (i + 1) % k) for i in range(k)] + [(i, k + (i + 1) % k, k + i) for i in range(k)] + [(k + i, k + (i + 1) % k, 2 * k) for i in range(k)]; return Mesh(V, np.array(F), mat(name), W=np.zeros((len(V), len(s.rig.names))))

    def rolled(s, S, t=1.12, r=.86, name='shirt', n=9, turns=2, seed=0, fat=1.0):
        """a sleeve rolled up over the elbow (t > 1) or left above it (t < 1): a fat band of turns"""
        above = t < .97; M = s.W0[('sh' if above else 'el') + S]; f = s.rig.p['up' if above else 'fore']; t0 = 0 if above else 1; k = 1 if S == 'L' else -1; q = 4.05 / f; rows = [(t + .13 * q, r - .22), (t + .145 * q, r - .02)]
        for i in range(turns): h = t + (.13 - .105 * fat * i) * q; rows += [(h, r + .10 * fat + .07 * i), (h - .075 * fat * q, r + .15 * fat + .07 * i), (h - .10 * fat * q, r + .03 + .06 * i)]
        rows += [(rows[-1][0] - .02, r - .1)]; rng = np.random.RandomState(seed + (S == 'R')); a = np.linspace(0, 2 * np.pi, n, endpoint=False); J = rng.normal(0, .035 * fat, (len(rows), n)); P = np.array([[(np.cos(x + .35 * (i // 3)) * (q_ + J[i, j]) * k, -(tt - t0 + .02 * np.sin(x + i)) * f, np.sin(x + .35 * (i // 3)) * (q_ + J[i, j]) + .03) for j, x in enumerate(a)] for i, (tt, q_) in enumerate(rows)]); V, F = grid(P, True, flip=k > 0); m = Mesh(V @ M[:3, :3].T + M[:3, 3], F, mat(name)); T = -V[:, 1] / f + t0; W = np.zeros((len(V), len(s.rig.names))); I = s.rig.idx
        if above: h = smooth(.72, 1.04, T); W[:, I['sh' + S]] = 1 - .5 * h; W[:, I['elH' + S]] = .5 * h
        else: h = smooth(.75, 1.22, T); W[:, I['el' + S]] = .4 + .5 * h; W[:, I['elH' + S]] = .6 - .6 * h; W[:, I['foA' + S]] = .1 * h
        m.A['W'] = W / W.sum(1, keepdims=True); return m

    def trousers(s, prof=((0, 0), (.12, 1.2), (.3, 1.62), (.6, 1.56), (1, 1.42), (1.5, 1.36), (2.0, 1.34), (2.3, 1.34)), ease=.12, folds=1.0, crease=.13, brk=.16, hem=2.03, seed=2, name='trousers', top=None, zfit=.06):
        S = s.S; top = s.belt + .12 if top is None else top; V = s.soft(6); V = V + S.N * (ease + .05 * S.leg)[:, None]; H = np.zeros(len(V))
        for k in 'LR':
            V = s.tube(V, k, 'leg', prof); H = np.maximum(H, s.limbfolds(k, 'leg', TROUSER, 1.45, folds * 1.1, seed))
            if crease: H = np.maximum(H, s.limbfolds(k, 'leg', [([(.22, 90, .3), (.5, 90, 1), (1, 90, .7), (1.9, 90, 1)], .55, crease * 1.6, 0), ([(.3, -90, .3), (.5, -90, 1), (1, -90, .5), (1.95, -90, 1)], .55, crease * 1.6, 0)], 1.45, 1, 99))
            if brk: H = np.maximum(H, s.limbfolds(k, 'leg', [([(1.84, 30, .4), (1.78, 90, 1), (1.84, 150, .4)], .34, brk * 1.3, .4), ([(1.70, 10, .1), (1.64, 60, 1), (1.72, 120, .2)], .34, brk, .4), ([(1.86, -40, .4), (1.80, -100, 1), (1.88, -160, .4)], .34, brk, .4)], 1.4, 1, seed))
        V = s.out(V, H); hemf = 1.0 + np.zeros(len(V))
        for k in 'LR': hemf = np.where(S.l[k] > .5, hem + .05 * np.cos(np.radians(S.la[k] + 90)) - S.lt[k], hemf)
        crotch = S.leg * 0 + 1; m = s.cloth(V, name, [np.where(S.arm > .3, -1.0, top - S.y), hemf], rim=.10); s.lastT = V; return m

    def turnup(s, S, m, name='trousers', h=.62, out=.09, n=12):
        """a turned-up hem: a band round the end of the trouser leg"""
        I = s.rig.idx; k = 1 if S == 'L' else -1; c = s.W0['ankle' + S][:3, 3]; sel = m.V[m.V[:, 0] * k > 0]; y0 = sel[:, 1].min(); sel = sel[sel[:, 1] < y0 + 1.1]; a = np.linspace(0, 2 * np.pi, n, endpoint=False); cc = np.array([sel[:, 0].mean(), 0, sel[:, 2].mean()]); az = np.arctan2(sel[:, 2] - cc[2], sel[:, 0] - cc[0]); R = np.array([np.hypot(*(sel[(w := np.abs((az - x + np.pi) % (2 * np.pi) - np.pi)) < max(.35, w.min() + .01)][:, [0, 2]] - cc[[0, 2]]).T).max() for x in a]); P = []
        for dy, g in ((h, -.06), (h + .02, out), (h * .5, out + .05), (-.06, out + .02), (-.04, -.10)): P.append([(cc[0] + np.cos(x) * (r + g), y0 + dy + .07 * np.cos(x - np.pi / 2), cc[2] + np.sin(x) * (r + g)) for x, r in zip(a, R)])
        V, F = grid(np.array(P), True); o = Mesh(V, F, mat(name)); W = np.zeros((len(V), len(s.rig.names))); W[:, I['knee' + S]] = .85; W[:, I['ankle' + S]] = .15; o.A['W'] = W; return o

    def under(s, m, fields, margin=.16, sink=.13):
        """takes away the cloth of m (cut from the dummy) that lies hidden under another garment (fields = that garment's keep fields on the dummy); the rim that stays dives under it"""
        f = np.min(np.stack(fields, 1), 1); i = m.A['id'][:, 0].round().astype(int); g = f[np.clip(i, 0, len(f) - 1)]; hid = (g[m.F] > margin).all(1); m.V = m.V - m.N * (np.clip(g / margin, 0, 1.5) * sink)[:, None]; return m.keep(~hid)

    def painted(s, m, f, name, out=.09):
        """for the far model: a garment painted on another where the field f (per vertex of m) is positive. Two thin layers in a hundred triangles would only cut through each other"""
        o = m.copy(); side = o.split(np.asarray(f, float)); o.M = np.where(side, mat(name), o.M); on = np.zeros(len(o.V)); on[np.unique(o.F[side])] = 1; o.V = o.V + o.N * (on * out)[:, None]; return o

    def onecloth(s, m, fields, name, out=.09):
        """painted() for two garments cut from the dummy. fields: the keep fields of the upper one"""
        f = np.min(np.stack(fields, 1), 1); return s.painted(m, f[np.clip(m.A['id'][:, 0].round().astype(int), 0, len(f) - 1)], name, out)

    def waistcoat(s, name='vest', vneck=3.6, ease=.24, y1=None, seed=3, front=.36, open_=0.0, back='vest', slack=.5, over=None, points=True):
        """over: the shirt's surface (s.last) - the vest is laid outside it"""
        S = s.S; V = s.soft(8); az, y = S.az, S.y; b = s.belt; H = np.zeros(len(V)); T = lambda path, w, h, lean=0: ridge(-y, az * .034, [(-a, c * .034, d) for a, c, d in path], w, h, lean, wrap=360 * .034); ah = s.W0['shL'][1, 3] - 1.7
        for sg in (1, -1): H = np.maximum(H, T([(b + 1.9, 8 * sg, .8), (b + 2.4, 40 * sg, 1), (b + 2.6, 80 * sg, .2)], .42, .10)); H = np.maximum(H, T([(b + 1.7, 8 * sg, .8), (b + 1.1, 40 * sg, 1), (b + .9, 85 * sg, .2)], .42, .10)); H = np.maximum(H, T([(ah, 118 * sg, .4), (ah - 1.6, 140 * sg, 1), (b + 1.2, 164 * sg, .3)], .5, .12))
        V = V + S.N * (ease + H)[:, None]; top = s.W0['neck'][1, 3] + .1
        if over is not None: d = ((over - V) * S.N).sum(1); tr = smooth(.35, .1, S.arm); V = V + S.N * (np.clip(np.minimum(d, .34) + .11, 0, 9) * tr)[:, None]
        front_ = np.abs(az) < 90; x = np.abs(V[:, 0]); neck = np.where(front_, x - np.clip((y - (top - vneck)) * .46, -.5, 3), np.maximum(x - 1.1, top - .16 + .30 * (x / 1.1) ** 2 - y)); bottom = np.where(front_, y - (b - .28 - .62 * np.clip(1 - np.abs(x - .55) / 1.1, 0, 1)), y - (b - .15)) if points else y - (b - .3); s.vestF = [bottom, neck, .24 - S.arm, top + .35 - y]; m = s.cloth(V, name, s.vestF, rim=.13); s.lastV = V; return m

    def front(s, V, y, x=0.0):
        """a point on the front of a garment (V: its vertices) at height y; -> point, normal"""
        F = s.S.F; t = BVHTree.FromPolygons(V.tolist(), F.tolist()) if not hasattr(s, '_f') or s._f[0] is not V else s._f[1]; s._f = (V, t); p, n, i, d = t.ray_cast(Vector((x, y, 9)), Vector((0, 0, -1)), 20); return np.array(p), np.array(n)

    def buttons(s, V, ys, x=0.0, r=.10, name='button', h=.06, bones=('spine', 'chest', 'hips')):
        o = []
        for y in ys: p, n = s.front(V, y, x); b = s.disc(p + n * .01, n, r, h, 6, name); b.A['W'] = np.tile(s.near(p[None], bones), (len(b.V), 1)); o.append(b)
        return join(o)

    def collar(s, name='shirt', h=.62, r=.18, points=.75, spread=.55, stand=.16, n=14, tilt=0.0, drop=.0):
        """a shirt collar: a stand round the neck and two leaves that fold down to points"""
        nk = s.W0['neck'][:3, 3]; y0 = nk[1] + .22 + drop; a = np.radians(np.linspace(-178, 178, n)); a = np.sign(a) * np.radians(8 + 172 * (np.abs(a) / np.radians(178))); a = np.concatenate([np.linspace(-172, -10, n // 2), np.linspace(10, 172, n // 2)]); order = np.concatenate([np.linspace(10, 180, n // 2), np.linspace(-172, -10, n // 2)]); A = np.radians(order); C = np.array([0, 0, nk[2] - .02]); R = []
        for x in A:
            d = np.array([np.sin(x), 0, np.cos(x)]); q = C + [0, y0 + .15, 0]; p, *_ = s.bvh.ray_cast(Vector(q + d * 4), Vector(-d), 6); R.append(np.linalg.norm((np.array(p) - q)[[0, 2]]) if p is not None else 1.1)
        R = np.convolve(np.r_[R[0], R, R[-1]], [.25, .5, .25], 'valid') + r; back = (1 - np.cos(A)) / 2; rows = []
        f = np.exp(-(np.degrees(np.abs(A)) / 34) ** 2)                                                                    # towards the points
        for k, (rr, yy) in enumerate((( -.06, -.10), (-.04, h * .62), (.05, h * .72))): rows.append([C + [np.sin(x) * (q + rr), y0 + yy * (1 + .35 * b) + .12 * b, np.cos(x) * (q + rr)] for x, q, b in zip(A, R, back)])
        low = [C + [np.sin(x) * (q + .26 + .12 * g) + np.sign(np.sin(x)) * spread * g, y0 - .06 - points * g - .12 * b, np.cos(x) * (q + .24) + .16 * g] for x, q, b, g in zip(A, R, back, f)]; low = s.lie(low) if getattr(s, 'last', None) is not None else low; rows.append(low); rows.append([p - np.array([np.sin(x) * .1, -.05, np.cos(x) * .1]) for p, x in zip(low, A)]); V, F = grid(np.array(rows), False, flip=True); m = Mesh(V, F, mat(name)); W = np.tile(s.w(neck=.45, chest=.55), (len(V), 1)); m.A['W'] = W; return m

    def lie(s, P, off=.09, reach=.75):
        """the edge of a collar's leaves comes to rest on the shirt"""
        t = BVHTree.FromPolygons(s.last.tolist(), s.S.F.tolist()); o = []
        for p in P: q, n, i, d = t.find_nearest(Vector(p)); q, n = np.array(q), np.array(n); k = float(smooth(reach, reach * .6, d)); o.append(np.array(p) * (1 - k) + (q + n * off) * k)
        o = np.array(o); m = o.copy(); m[1:-1] = .25 * o[:-2] + .5 * o[1:-1] + .25 * o[2:]; return list(m)

    def bowtie(s, name='bow', y=.30, z=.38, k=1.0):
        nk = s.W0['neck'][:3, 3]; p, *_ = s.bvh.ray_cast(Vector((0, nk[1] + y, 6)), Vector((0, 0, -1)), 9); c = np.array(p) + [0, 0, z]; V, F = [], []
        for sg in (1, -1):
            o = len(V); q = np.array([(.10, .10, .06), (.10, -.10, .06), (.42, .16, .14), (.42, -.18, .14), (.72, .30, .02), (.72, -.32, .02), (.44, .0, .22), (.10, .08, -.05), (.10, -.08, -.05), (.72, .28, -.08), (.72, -.30, -.08)]) * k * [sg, 1, 1]; V += (c + q).tolist(); f = [(0, 1, 6), (0, 6, 2), (1, 3, 6), (2, 6, 4), (6, 3, 5), (6, 5, 4), (0, 2, 7), (2, 9, 7), (2, 4, 9), (1, 8, 3), (3, 8, 10), (3, 10, 5), (4, 5, 10), (4, 10, 9), (7, 9, 10), (7, 10, 8)]; F += [tuple(o + i for i in (t if sg > 0 else t[::-1])) for t in f]
        F = [t[::-1] for t in F]; o = len(V); q = np.array([(-.14, .13, .10), (.14, .13, .10), (.14, -.13, .10), (-.14, -.13, .10), (-.1, .1, .22), (.1, .1, .22), (.1, -.1, .22), (-.1, -.1, .22)]) * k; V += (c + q).tolist(); F += [tuple(o + i for i in t) for t in ((4, 7, 6), (4, 6, 5), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0))]; V = np.array(V); return Mesh(V, np.array(F), mat(name), W=np.tile(s.w(neck=.45, chest=.55), (len(V), 1)))

    def pin(s, V, F, name, bones=None, W=None):
        """a loose piece that follows the body next to it"""
        return Mesh(V, F, mat(name), W=s.near(V, bones) if W is None else W)

    def bodice(s, name='dress', ease=.10, top=None, seed=4, dip=.62, bust=.30, low=None, back=.9):
        """a strapless bodice with a heart-shaped neckline"""
        S = s.S; V = s.soft(16, .5); az, y = S.az, S.y; b = s.belt - .3 if low is None else low; top = s.W0['shL'][1, 3] - 1.05 if top is None else top; H = np.zeros(len(V)); T = lambda path, w, h, lean=0: ridge(-y, az * .030, [(-a, c * .030, d) for a, c, d in path], w, h, lean, wrap=360 * .030)
        for sg in (1, -1):
            H = np.maximum(H, T([(top - 1.7, 26 * sg, .5), (b + 1.2, 12 * sg, 1), (b, 6 * sg, .6)], .40, .13, .3 * sg)); H = np.maximum(H, T([(top - 1.3, 60 * sg, .5), (top - 2.6, 40 * sg, 1), (b + .4, 26 * sg, .5)], .42, .13, .3 * sg)); H = np.maximum(H, T([(top - .8, 84 * sg, .6), (b + 1.4, 70 * sg, 1), (b, 58 * sg, .4)], .42, .10)); H = np.maximum(H, T([(top - 1.2, 120 * sg, .4), (b + .9, 150 * sg, 1), (b, 160 * sg, .4)], .5, .10))
        f = np.cos(np.radians(az)); fr = smooth(.1, .8, f); V = V + S.N * (ease + H)[:, None]; heart = top - dip * np.exp(-(V[:, 0] / .42) ** 2) * fr + .22 * np.exp(-((np.abs(V[:, 0]) - 1.0) / .55) ** 2) * fr - back * smooth(.1, -.7, f); s.bodF = [y - b, heart - y, .5 - S.arm]; m = s.cloth(V, name, s.bodF, rim=0); s.lastB = V; s.heart = heart; return m

    def necklace(s, name='gold', drop=.55, r=.045, n=22, pend=.13):
        """a thin chain on the skin with a pendant"""
        nk = s.W0['neck'][:3, 3]; a = np.linspace(0, 2 * np.pi, n, endpoint=False); P, N = [], []
        for x in a: f = (1 + np.cos(x)) / 2; o = np.array([0, nk[1] + .30 - (drop + .55) * f ** 1.6, nk[2] - .1]); d = np.array([np.sin(x), .25 * f, np.cos(x)]); p, q, *_ = s.bvh.ray_cast(Vector(o + d * 5), Vector(-d), 6); P.append(np.array(p) + np.array(q) * .03); N.append(np.array(q))
        from face import tube
        P, N = np.array(P + P[:1]), np.array(N + N[:1]); V, F = tube(P, N, np.full(n + 1, r), np.full(n + 1, r), 4, close=False); m = Mesh(V, F, mat(name), W=s.near(V, ('neck', 'chest', 'clavL', 'clavR')))
        if pend: c = P[0] + N[0] * .05 - [0, pend * 1.2, 0]; q = np.array([(0, pend, 0), (pend * .7, 0, 0), (0, -pend * 1.1, 0), (-pend * .7, 0, 0), (0, 0, pend * .6)]) + c; m.add(Mesh(q, np.array([(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)])[:, ::-1], mat(name), W=np.tile(m.A['W'][0], (5, 1))))
        return m

    # ---- things that hang from the waist
    def outer(s, Vs, y, az, cen=(0, 0), r0=.4):
        """how far out the clothes reach at this height, in this direction"""
        d = np.array([np.sin(az), 0, np.cos(az)]); q = np.array([cen[0], y, cen[1]]); best = r0
        for t in Vs:
            p, n, i, dist = t.ray_cast(Vector(q + d * 9), Vector(-d), 9 - r0)
            if p is not None: best = max(best, np.linalg.norm((np.array(p) - q)[[0, 2]]))
        return best

    def hang(s, over, name, top, bottom, a0=-110, a1=110, cols=34, rows=22, gap=.10, flare=.35, folds=((-70, .5), (-38, .7), (-8, .5), (24, .75), (55, .6), (88, .5)), depth=.42, width=.62, corner=0.0, seed=5, wrap=False, rim=.09, cen=(0, -.1), swing=0.0, smoothx=2, belly=0.0, leg=None):
        """a sheet that hangs from the waist over what is worn below: apron, skirt. Falls straight from the widest point, opens in cone folds. belly: room in front for a thigh that comes up"""
        T = [BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()) for m in over]; A = np.linspace(a0, a1, cols, endpoint=not wrap); rng = np.random.RandomState(seed); Y = top + (bottom - top) * np.linspace(0, 1, rows) ** 1.12; R = np.zeros((rows, cols))
        for i, y in enumerate(Y):
            for j, a in enumerate(A): R[i, j] = s.outer(T, y, np.radians(a), cen, 1.0) + gap
        for i in range(1, rows): R[i] = np.maximum(R[i], R[i - 1] * (1 if i > 2 else 1))
        for _ in range(smoothx): e = np.pad(R, ((0, 0), (1, 1)), 'wrap' if wrap else 'edge'); R = np.maximum(R, (e[:, :-2] + e[:, 1:-1] * 2 + e[:, 2:]) / 4)
        u = (top - Y) / (top - bottom); R = R + (flare * u ** 1.3)[:, None]; H = np.zeros_like(R)
        for a, k in folds:
            j = rng.rand(3) - .5; c = a + (j[0] * 14) * u; w = width * (.35 + .65 * u) * (1 + j[1] * .3); d = np.abs((A[None] - c[:, None] + 180) % 360 - 180) * np.pi / 180 * R; H = np.maximum(H, np.clip(1 - d / w[:, None], 0, 1) * (depth * k * (1 + j[2] * .4) * u ** .8)[:, None])
        R = R + H - depth * .22 * u[:, None]; R = R + belly * np.exp(-((u - .28) / .22) ** 2)[:, None] * np.exp(-((A - (a0 + a1) / 2) / 55) ** 2)[None] if belly else R; yy = np.repeat(Y[:, None], cols, 1)
        if corner: yy = yy + corner * (np.abs(A[None] - (a0 + a1) / 2) / ((a1 - a0) / 2)) ** 3 * u[:, None]
        P = np.stack([cen[0] + np.sin(np.radians(A))[None] * R, yy, cen[1] + np.cos(np.radians(A))[None] * R], -1); V, F = grid(P, wrap, flip=True); m = Mesh(V, F, mat(name)); m.A['uv'] = np.stack([np.repeat(u, cols), np.tile(np.radians(A), rows)], 1); m.A['W'] = s.hangweights(V, m.A['uv'][:, 1], over, leg or ('side' if name == 'apron' else 'hip'))
        if rim: m.rim(rim)
        return m

    def hangweights(s, V, az, over=(), leg='hip'):
        """skin of a hanging sheet: the waist to the hips, the front to the apron bones (they lie down on the thighs when these come up), below the knee it falls again. rig drape: the front is hinged at the string itself and falls straight down from that far below it (human.js _follow works out how far the knee pushes it)"""
        I = s.rig.idx; n = len(s.rig.names); W = np.zeros((len(V), n)); hy = s.W0['hipL'][1, 3]; ky = s.W0['kneeL'][1, 3]; y = V[:, 1]; lr = smooth(-.85, .85, V[:, 0]); fr = smooth(-.35, .45, np.cos(az)); dr = s.rig.p.get('drape'); bend = s.HIP + s.rig.p['apron'][1] - (dr or 0); lo = smooth(bend + 1.1, bend - 1.1, y) if dr else smooth(ky + .45, ky - .75, y); up = np.tile(s.w(hips=1), (len(V), 1)); m = None
        for o in over:                                                                      # the leg of the trousers (or the leg itself) right under it
            if any((o.A['W'][:, I[b]] > .3).any() for b in ('hipL', 'hipR')): m = o
        if m is not None:
            T = BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()); q = np.stack([V[:, 0] * .92, V[:, 1], V[:, 2] * .92], 1)
            for i, p in enumerate(q):
                h, nn, f, d = T.find_nearest(Vector(p)); t = m.F[f]; e = 1 / (np.linalg.norm(m.V[t] - np.array(h), axis=1) + .02); up[i] = (m.A['W'][t] * e[:, None]).sum(0) / e.sum()
            for S in 'LR': up[:, I['hip' + S]] += up[:, I['kneeH' + S]] + up[:, I['knee' + S]]; up[:, I['kneeH' + S]] = up[:, I['knee' + S]] = 0
            mid = np.exp(-(V[:, 0] / .75) ** 2)[:, None]; sw = up.copy(); l_, r_ = [[I[b + S] for b in ('hipH', 'hip')] for S in 'LR']; sw[:, l_], sw[:, r_] = (up[:, l_] + up[:, r_]) / 2, (up[:, l_] + up[:, r_]) / 2; up = up * (1 - mid) + sw * mid; up /= up.sum(1, keepdims=True)
        for S, k in (('L', lr), ('R', 1 - lr)): W[:, I['apron' + S]] = k * fr * (1 - lo); W[:, I['apronK' + S]] = k * fr * lo; W[:, I[leg + S]] = k * (1 - fr) * (1 - lo * .7); W[:, I['knee' + S]] = k * (1 - fr) * lo * .7
        if dr: dn = smooth(s.belt - .1, s.belt - 1.5, y)[:, None]
        else: dn = smooth(hy - .6, hy - 2.6, y)[:, None]
        W = up * (1 - dn) + W * dn; return W / W.sum(1, keepdims=True)

    def tied(s, O, y=None, up=1.6, down=1.0):
        """what is tied round the waist stays on the pelvis: the string, the top of the skirt, the hem of the bib, the shirt that is tucked in. Above it the cloth goes over into the trunk's own movement, below it into the legs'"""
        I = s.rig.idx; y = s.belt if y is None else y; T = [I[b] for b in ('spine', 'chest', 'belly')]; L = [I[b] for b in I if b.startswith(('hip', 'apron', 'knee')) and b != 'hips']; h = I['hips']
        for m in list(O.P.values()) + list(O.far.values()) + list(O.uncut.values()):
            W = m.A['W'].copy(); q = m.V[:, 1] - y; t = smooth(up, .12, q); k = smooth(-down, -.25, q)
            for B, f in ((T, t), (L, k)): g = W[:, B] * f[:, None]; W[:, B] -= g; W[:, h] += g.sum(1)
            m.A['W'] = W

    def sash(s, over, name, y, h=.9, gap=.12, n=22, cen=(0, -.1), thick=.12, sink=0.0, bones=None):
        """a band round the waist: apron string, belt, sash"""
        T = [BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()) for m in over]; A = np.linspace(0, 2 * np.pi, n, endpoint=False); rows = []; ys = (h / 2, h / 2 - .03, 0, -h / 2 + .03, -h / 2); Q = np.array([[s.outer(T, y + q, a, cen, .8) for a in A] for q in (h / 2, 0, -h / 2)]); Q = np.maximum(Q, (np.roll(Q, 1, 1) + Q * 2 + np.roll(Q, -1, 1)) / 4); Q[1] = np.maximum(Q[1], (Q[0] + Q[2]) / 2); R = Q[1]          # (it lies on what is above the waist and on what is below: no hoop)
        for q, g, k in zip(ys, (-.10, gap, gap + thick * .4, gap, -.10), (0, 0, 1, 2, 2)): rows.append([(cen[0] + np.sin(a) * (r + g), y + q + sink * (1 - np.cos(a)) / 2, cen[1] + np.cos(a) * (r + g)) for a, r in zip(A, Q[k])])
        V, F = grid(np.array(rows), True, flip=True); m = Mesh(V, F, mat(name)); m.A['W'] = s.near(V, bones or ('hips', 'spine')); s.sashR = lambda a: float(np.interp(a % (2 * np.pi), np.append(A, 2 * np.pi), np.append(R, R[0]))) + gap; return m

    def bow(s, name, c, k=1.0, d=(0, 0, -1), tails=(2.6, 2.1), bone='hips'):
        """a bow at the small of the back: two loops, a knot, two tails"""
        d = nrm(np.array(d, float)); x = nrm(np.cross([0, 1, 0], d)); y = np.cross(d, x); B = np.stack([x, y, d], 1); V, F, out = None, None, []
        for sg in (1, -1):
            u = np.linspace(0, 1, 7); th = 2 * np.pi * u; L = np.stack([sg * (.12 + .62 * (1 - np.cos(th))) * 1.0, .10 + .34 * np.sin(th) - .12 * (1 - np.cos(th)) + .02 * sg, .20 + .24 * np.sin(np.pi * u)], 1); wd = .16 + .22 * np.sin(np.pi * u); P = np.stack([L - np.array([0, 0, .5]) * wd[:, None] - np.array([0, .30, 0]) * wd[:, None], L + np.array([0, 0, .5]) * wd[:, None] + np.array([0, .30, 0]) * wd[:, None] * 1.0], 1); q = P.reshape(-1, 3) * k; f = []
            for i in range(6): a, b, c_, e = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2; f += [(a, b, c_), (a, c_, e), (a, c_, b), (a, e, c_)]
            out.append((q, np.array(f)))
        for i, l in enumerate(tails):
            sg = 1 if i == 0 else -1; u = np.linspace(0, 1, 5); L = np.stack([sg * (.08 + .42 * u + .10 * np.sin(u * 5 + i)), -.1 - l * u, .20 + .16 * np.sin(u * 4 + i)], 1); wd = .15 + .26 * u; P = np.stack([L - np.stack([wd, 0 * u, .1 * np.sin(u * 7)], 1), L + np.stack([wd, 0 * u, .1 * np.sin(u * 7)], 1)], 1); P[-1, 0, 1] -= .30; q = P.reshape(-1, 3) * k; f = []
            for j in range(4): a, b, c_, e = 2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2; f += [(a, b, c_), (a, c_, e), (a, c_, b), (a, e, c_)]
            out.append((q, np.array(f)))
        q = np.array([(-.2, .2, .1), (.2, .2, .1), (.2, -.2, .1), (-.2, -.2, .1), (-.13, .13, .36), (.13, .13, .36), (.13, -.13, .36), (-.13, -.13, .36)]) * k; out.append((q, np.array([(4, 7, 6), (4, 6, 5), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0)])))
        ms = [Mesh(np.array(c) + v @ B.T, f, mat(name), W=np.tile(s.w(**{bone: 1}), (len(v), 1))) for v, f in out]; return join(ms)

    def shoe(s, S, style='oxford', upper='shoe', sole='sole', L=1.14, W=1.18, heel=.26, h=1.0, toe=1.0, lace='lace', cap=None):
        """a leather shoe: sole with a heel block, upper with a toe cap, tongue and laces. Ankle bone at height rig.ankle"""
        k = 1 if S == 'L' else -1; an = s.rig.p['ankle']; z = np.array([-1.02, -.86, -.45, .15, .75, 1.35, 1.95, 2.55, 2.95, 3.12]) * L; hw = np.array([.34, .58, .66, .62, .66, .80, .84, .70, .44, .16]) * W; off = np.array([0, 0, 0, .02, .05, .08, .08, .03, -.02, -.04]); top = np.array([.62, 1.10, 1.32, 1.36, 1.22, .98, .82, .76, .62, .42]) * h * toe ** .5; st = heel; y0 = -an
        # cross-sections: bottom of the sole, top of the sole (welt), side, shoulder, crest
        secs = []; soleh = np.where(z < .1, st, .15); spring = np.array([.02, 0, 0, .06, .10, .03, 0, .05, .14, .20])
        def ring(i): w, t = hw[i], top[i]; b = spring[i]; o = off[i]; g = soleh[i] + b; return [(-w * .92 + o, b), (-w * 1.06 + o, g - .02), (-w * 1.0 + o, g + .02), (-w * .98 + o, g + (t - g) * .42), (-w * .62 + o, g + (t - g) * .86), (o * .6, t + .02), (w * .62 + o, g + (t - g) * .86), (w * .98 + o, g + (t - g) * .42), (w * 1.0 + o, g + .02), (w * 1.06 + o, g - .02), (w * .92 + o, b)]
        P = np.array([[(x, y + y0, zz) for x, y in ring(i)] for i, zz in enumerate(z)]); r, c = P.shape[:2]; V = P.reshape(-1, 3); F, M = [], []; su, ss = mat(upper), mat(sole)
        for i in range(r - 1):
            for j in range(c - 1): a, b, d, e = i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j; m = ss if j in (0, 1, c - 2, c - 3) else mat(cap) if cap and i >= 6 else su; F += [(a, b, d), (a, d, e)] if (i + j) % 2 else [(a, b, e), (b, d, e)]; M += [m, m]
            a, b, d, e = i * c + c - 1, i * c, (i + 1) * c, (i + 1) * c + c - 1; F += [(a, b, d), (a, d, e)]; M += [ss, ss]
        for i, fl in ((0, 1), (r - 1, 0)):
            ct = len(V); V = np.concatenate([V, P[i].mean(0)[None] + [0, 0, -.06 if fl else .05]])
            for j in range(c): a, b = i * c + j, i * c + (j + 1) % c; F.append((b, a, ct) if fl else (a, b, ct)); M.append(ss if j in (0, 1, c - 1, c - 2, c - 3) else mat(cap) if cap and not fl else su)
        V[:, 0] *= k; F = np.array(F); F = F[:, ::-1] if k > 0 else F; m = Mesh(V, F, np.array(M))
        # the edge of the heel block
        if lace:
            for q in range(3): zz = .95 + .42 * q; t = np.interp(zz * L, z, top) - an + .05; w = .30; v = np.array([(-w, -.08, 0), (w, -.08, .12), (w, -.08, .24), (-w, -.08, .12), (0, .05, .06), (0, .05, .18)]) + [0, t, zz * L]; f = np.array([(0, 4, 1), (1, 4, 5), (1, 5, 2), (3, 5, 4), (3, 4, 0), (3, 2, 5)]); v[:, 0] *= k; m.add(Mesh(v, f[:, ::-1] if k > 0 else f, mat(lace)))
        a = np.radians(8) * k; R = Ry(a); A = s.W0['ankle' + S]; m.V = m.V @ R.T + A[:3, 3]; loc = (m.V - A[:3, 3])[:, 2]; W_ = np.zeros((len(m.V), len(s.rig.names))); t = smooth(s.rig.p['toez'] - .5, s.rig.p['toez'] + .3, loc); W_[:, s.rig.idx['toe' + S]] = t; W_[:, s.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = W_
        m.gauge = dict(S=S, L=L, W=W, Z=z / L, hw=hw, off=off, top=np.maximum(.12, top - soleh - spring), cr=np.where(z < .6 * L, .34, .32), yb=spring, st=soleh, at=(-1.0, -.45, .20, 1.0, 1.95, 2.72, 3.12), mats=(upper, sole, sole), cap=cap, turn=8); return m

    def skin(s, keep, name='skin'):
        """bare skin of the body: keep = field(s) on MakeHuman's own vertices"""
        F = s.bodyF; G = s.bm.G; b = np.zeros(13380)                                          # fingertips, knuckles and elbows are rosier
        for S in 'LR':
            for i in range(1, 6): b = np.maximum(b, .42 * G[f'F{i}3' + S][:13380]); q = s.bm.knuck[i] * [1 if S == 'L' else -1, 1, 1]; b = np.maximum(b, .34 * np.exp(-(np.linalg.norm(s.P[:13380] - q, axis=1) / .26) ** 2))
            q = s.W0['el' + S][:3, 3] - s.W0['el' + S][:3, 2] * .5; b = np.maximum(b, .4 * np.exp(-(np.linalg.norm(s.P[:13380] - q, axis=1) / .5) ** 2))
        m = Mesh(s.P[:13380], F, mat(name), W=s.PW[:13380], id=np.arange(13380.)[:, None], blush=b[:, None]); m.A['cut'] = np.stack([np.asarray(f, float)[:13380] for f in keep], 1)
        for i in range(m.A['cut'].shape[1]): m.keep(m.split(m.A['cut'][:, i]))
        del m.A['cut']; return m

    def hide(s, m, over, d=.75, tuck=.05, rings=1):
        """takes away the parts of m that lie well under other pieces, and sinks what is left near their edges a little"""
        n = m.N; T = [BVHTree.FromPolygons(o.V.tolist(), o.F.tolist()) for o in over]; c = np.zeros(len(m.V), bool)
        for i, (v, q) in enumerate(zip(m.V, n)):
            for t in T:
                h = t.ray_cast(Vector(v - q * .12), Vector(q), d)
                if h[0] is not None: c[i] = True; break
        E = np.unique(np.sort(np.concatenate([m.F[:, [0, 1]], m.F[:, [1, 2]], m.F[:, [2, 0]]]), 1), axis=0); u = ~c                     # grow the open part by one ring: the edge stays under the cloth
        for _ in range(rings): g = u.copy(); np.logical_or.at(g, E[:, 0], u[E[:, 1]]); np.logical_or.at(g, E[:, 1], u[E[:, 0]]); u = g
        m.V = m.V - n * (tuck * c)[:, None]; return m.keep(u[m.F].all(1))

    def armt(s, V=None):
        """how far along the arm each body vertex is (0..2; -1: not an arm), signed limbs"""
        V = s.P if V is None else V; o = np.full(len(V), -1.0)
        for S in 'LR': A = np.linalg.inv(s.W0['el' + S]); B = np.linalg.inv(s.W0['sh' + S]); G = s.bm.G; e = G['el' + S] + G['hand' + S] + sum(G[k] for k in G if k[0] == 'F' and k.endswith(S)); u = G['sh' + S]; te = 1 - (V @ A[1, :3] + A[1, 3]) / s.rig.p['fore']; tu = -(V @ B[1, :3] + B[1, 3]) / s.rig.p['up']; w = e / np.maximum(e + u, 1e-9); o = np.where(e + u > .3, tu * (1 - w) + te * w, o)
        return o
