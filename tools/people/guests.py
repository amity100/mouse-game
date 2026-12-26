"""The dining hall: the waiter with the tray, the waitress, the guests. A tailoring of its own: wide pressed trousers in big planes with turn-ups,
polished shoes with a welt and a heel, sleeves rolled into thick cuffs, waist aprons tied behind, dresses, suits. The rat sees all this from the floor."""
import numpy as np
from mathutils import Vector
import hair as H, styles as ST, trade as W, chef as CH
from face import curve, tube, mirrored
from garments import mat
from mesh import Mesh, grid, join
from rig import smooth, nrm, Ry
from head import grow, level, squash, seal
from cast import person, man, woman, both, eye, brow, hands, LASH_M, LASH_W, OLD, UNDER, LEATHER

# ------------------------------------------------------------------------------------------------------------------ trousers and shoes
SLACKS = [   # (path (t down the leg: 1 the knee, side in degrees: 90 the front[, height]), half width, height, lean): few and big, each becomes two or three planes
    ([(.00, 168, .6), (.16, 116, 1), (.32, 56, .3)], .80, .20, .3), ([(.08, 192, .6), (.30, 236, 1), (.54, 286, .3)], .85, .22, -.3),
    ([(1.02, -92, .5), (.86, -28, 1), (.74, 44, .2)], .72, .30, .35), ([(1.02, 268, .5), (.88, 208, 1), (.76, 138, .2)], .72, .30, -.35),
    ([(1.06, 62, .4), (1.32, 12, 1), (1.62, -34, .3)], .72, .24, .25), ([(1.04, -88, .4), (1.30, -140, 1), (1.60, -188, .3)], .72, .22, -.2)]
PRESS = lambda h: [([(.20, 90, .4), (.5, 90, 1), (.92, 90, .8), (1.3, 90, 1), (1.98, 90, 1)], .62, h, 0), ([(.35, -90, .3), (.6, -90, 1), (.98, -90, .4), (1.4, -90, 1), (1.98, -90, 1)], .62, h, 0)]
BREAK = [([(1.82, 20, .4), (1.74, 90, 1), (1.82, 160, .4)], .40, .20, .5), ([(1.66, -10, .2), (1.60, 50, 1), (1.68, 112, .2)], .44, .16, .4), ([(1.84, -40, .4), (1.78, -100, 1), (1.86, -160, .4)], .40, .16, .4)]


def slacks(T, prof=((0, 0), (.12, 1.15), (.3, 1.60), (.6, 1.58), (.88, 1.56), (1.02, 1.38), (1.14, 1.30), (1.45, 1.30), (1.75, 1.34), (2.0, 1.36), (2.3, 1.36)), ease=.12, folds=1.6, press=.30, hem=1.90, seed=2, name='trousers', top=None, brk=1.0):
    """wide pressed trousers: a crease before and behind, the cloth full above the knee, hollow under it, wide again over the shoe"""
    S = T.S; top = T.belt + .12 if top is None else top; V = T.soft(10); V = V + S.N * (ease + .05 * S.leg)[:, None]; H_ = np.zeros(len(V)); hem_ = np.ones(len(V))
    for k in 'LR':
        V = T.tube(V, k, 'leg', prof); H_ = np.maximum(H_, T.limbfolds(k, 'leg', SLACKS, 1.5, folds, seed)); H_ = np.maximum(H_, T.limbfolds(k, 'leg', PRESS(press), 1.5, 1, 99)); H_ = np.maximum(H_, T.limbfolds(k, 'leg', BREAK, 1.5, brk, seed)) if brk else H_
        hem_ = np.where(S.l[k] > .5, hem + .055 * np.cos(np.radians(S.la[k] + 90)) - S.lt[k], hem_)
    V = T.out(V, H_); m = T.cloth(V, name, [np.where(S.arm > .3, -1.0, top - S.y), hem_], rim=.12); T.lastT = V; return m


def turned(T, S, m, name='trousers', h=.82, out=.10, n=12, seed=0, far=False):
    """a turn-up one can put a finger into: a stiff band that stands off the trouser leg, its upper edge open"""
    I = T.rig.idx; k = 1 if S == 'L' else -1; q = m.V[m.V[:, 0] * k > 0]; q = q[q[:, 1] < q[:, 1].min() + h + .5]; low = q[q[:, 1] < q[:, 1].min() + .5]; c = np.array([low[:, 0].mean(), 0, low[:, 2].mean()]); a = np.linspace(0, 2 * np.pi, n, endpoint=False) + np.pi / 2; az = np.arctan2(q[:, 2] - c[2], q[:, 0] - c[0]); r = np.hypot(q[:, 0] - c[0], q[:, 2] - c[2])
    R, Y = np.zeros((2, n)), np.zeros(n)
    for j, x in enumerate(a):
        d = np.abs((az - x + np.pi) % (2 * np.pi) - np.pi); w = d < max(.32, d.min() + .02); Y[j] = q[w, 1].min()
        for i, (y0, y1) in enumerate(((-.1, .45), (h - .4, h + .3))): u = w & (q[:, 1] > Y[j] + y0) & (q[:, 1] < Y[j] + y1); R[i, j] = r[u].max() if u.any() else r[w].max()
    Y = (np.roll(Y, 1) + 2 * Y + np.roll(Y, -1)) / 4; g = np.random.RandomState(4 + seed + (S == 'R')); J = g.normal(0, .035, n); t = g.normal(0, .03, n); P = []
    for y, i, o in ((h - .10, 1, -.04), (h + .03, 1, out + .02), (h - .03, 1, out + .09), (.10, 0, out + .10), (-.05, 0, out + .03), (-.03, 0, -.14)): P.append([(c[0] + np.cos(x) * (R[i, j] + o + J[j]), Y[j] + y + t[j] * (i == 1), c[2] + np.sin(x) * (R[i, j] + o + J[j])) for j, x in enumerate(a)])
    V, F = grid(np.array(P), True); o = Mesh(V, F, mat(name)); w = np.zeros((len(V), len(T.rig.names))); w[:, I['knee' + S]] = .86; w[:, I['ankle' + S]] = .14; o.A['W'] = w; return o


def oxford(T, S, L=1.32, W_=1.16, heel=.50, h=1.04, upper='shoe', sole='sole', welt='welt', lace='lace', st=.14, turn=8, dress=True):
    """a polished shoe: a heel block, a sole with an edge that catches the light, a toe cap with a seam; dress: tongue, facings and laces (a piece of their own). -> (shoe, laces)"""
    k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; Z = np.array([-1.04, -.93, -.50, .12, .66, 1.14, 1.62, 2.02, 2.05, 2.46, 2.86, 3.12]); hw = np.array([.30, .54, .66, .58, .64, .78, .87, .85, .90, .82, .60, .26]) * W_; off = np.array([0, 0, 0, .02, .05, .08, .09, .06, .06, .03, -.02, -.04]); top = np.array([1.02, 1.34, 1.42, 1.44, 1.30, 1.00, .78, .68, .74, .68, .56, .36]) * h; cr = np.array([.5, .5, .45, .36, .30, .28, .30, .34, .34, .36, .40, .40])
    yb = np.interp(Z, [-1.1, .02, .30, 1.05, 2.0, 2.6, 3.12], [heel, heel, heel * .86, .04, .0, .08, .26])
    def ring(w, o, b, t, c): g = b + st; r = [(w * .94, b), (w * 1.10, b + .04), (w * 1.10, g), (w * .985, g + .02), (w * 1.0, g + t * .36), (w * (c + .42), g + t * .82), (w * c * .5, g + t)]; return [(-x + o, y) for x, y in r] + [(x + o, y) for x, y in r[::-1]]
    P = np.array([[(x, y - an, z * L) for x, y in ring(*q)] for z, q in zip(Z, zip(hw, off, yb, top, cr))]); n, c = P.shape[:2]; V = P.reshape(-1, 3); F, M = [], []; su, ss, sw = mat(upper), mat(sole), mat(welt)
    for i in range(n - 1):
        for j in range(c): a, b, d, e = i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j; F += [(a, b, d), (a, d, e)] if (i + j) % 2 else [(a, b, e), (b, d, e)]; M += [sw if j in (1, c - 3) else ss if j in (0, 2, c - 2, c - 4, c - 1) else su] * 2
    for i, fl in ((0, 1), (n - 1, 0)):
        ct = len(V); V = np.concatenate([V, P[i].mean(0)[None] + [0, 0, -.05 if fl else .04]])
        for j in range(c): a, b = i * c + j, i * c + (j + 1) % c; F.append((b, a, ct) if fl else (a, b, ct)); M.append(sw if j in (1, c - 3) else ss if j in (0, 2, c - 1, c - 2, c - 4) else su)
    a = np.linspace(0, np.pi, 6); O = np.concatenate([[(.60 * W_, .16 * L)], np.stack([np.cos(a) * .62 * W_, -.42 * L - np.sin(a) * .60 * L], 1), [(-.60 * W_, .16 * L)]]); rows = np.array([[(x * s, y - an, z * (1 if z > 0 else s)) for x, z in O] for s, y in ((.93, .0), (.97, .07), (1.0, .10), (1.06, heel + .05))]); v, f = grid(rows, True); f = W.facing(v, f, np.array([0, heel / 2 - an, -.45 * L])); o = len(V); V = np.concatenate([V, v]); F += (f + o).tolist(); M += [ss] * len(f); F += [(o, o + j, o + j + 1) for j in range(1, 7)]; M += [ss] * 6
    ms = [Mesh(V, np.array(F), np.array(M))]
    f = ms[0].F; t = ms[0].V[f]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); vol = (t[:, 0] * nn).sum()
    if vol < 0: ms[0].F = f[:, ::-1]
    if dress:
        at = lambda z, u, o=0: (lambda A: A[int(u)] * (1 - u % 1) + A[min(int(u) + 1, c - 1)] * (u % 1))(np.stack([np.interp(z, Z, P[:, j, q]) for j in range(c) for q in range(3)]).reshape(c, 3))
        def plate(zs, us, lift_, name): X = np.array([[at(z, u) + [0, lift_ * .8, 0] + np.array([np.sign(u - 6.5) * lift_ * .6 * (abs(u - 6.5) > 1.2), 0, 0]) for u in us] for z in zs]); v, f = grid(X); f = W.facing(v, f, np.array([0, .3 - an, .6])); q = Mesh(v, f, mat(name)); q.rim(.05); return q
        for us in ((4.6, 5.1, 6.02), (6.98, 7.9, 8.4)): ms.append(plate((.10, .62, 1.10, 1.34), us, .055, upper))
        ms.append(plate((.02, .5, 1.0), (6.0, 7.0), .02, upper)); q = ms[-1].V; q[:, 1] += .26 * smooth(.5 * L, .0, q[:, 2])
        for z in (.42, .74, 1.06): p0, p1 = at(z, 5.55), at(z + .05, 7.45); d = p1 - p0; up = np.array([0, .10, .02]); X = np.array([[p0 - d * .06, p0 + d * .30 + up, p0 + d * .70 + up, p1 + d * .06], [p0 - d * .06 + [0, 0, .11], p0 + d * .30 + up + [0, 0, .11], p0 + d * .70 + up + [0, 0, .11], p1 + d * .06 + [0, 0, .11]]]) + [0, .035, 0]; v, f = grid(X); f = W.facing(v, f, np.array([0, -an, z * L])); q = Mesh(v, f, mat(lace)); q.rim(.05); ms.append(q)
    R = Ry(np.radians(turn) * k); A = T.W0['ankle' + S]; out = []
    for m in ms:
        if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
        z = m.V[:, 2]; t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, z); m.V = m.V @ R.T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w; out.append(m)
    return out[0], join(out[1:]) if len(out) > 1 else None


def feet(T, O, hi=None, mid=340, lo=100, sock='sock', **k):
    a = [oxford(T, S, **k) for S in 'LR']; O.add('shoes', [x[0] for x in a], hi, mid, lo)
    if a[0][1] is not None: O.add('laces', [x[1] for x in a], None, 0, 0)
    if sock: O.add('socks', both(lambda S: W.sock(T, S, r=.60, name=sock)), None, 30, 0)


# ------------------------------------------------------------------------------------------------------------------ hair and moustache
def tache(x=1.0, k=1.0, up=.0, y=.0, mat_='beard', rows=((.00, .20, .07, .10, .10), (.26, .20, .12, .17, .16), (.58, .10, .13, .19, .18), (.90, -.08, .10, .145, .14), (1.16, -.13, .06, .09, .09), (1.32, .00, .03, .05, .05), (1.36, .16, .01, .012, .02))):
    """a full moustache with ends that turn up. x: how far it reaches, k: how thick, up: how high the ends stand"""
    def f(p, far=False):
        y0 = p.sk.v[H.LM['uplip']][1] + y; q = [(a * x, y0 + b + up * smooth(.8, 1.36, np.array(a)), l, w * k, t * k) for a, b, l, w, t in rows]; kw = dict(reach=1.30, back=.60, zmax=2.05); r = CH.lick(p.sk, q[1:-1] if far else q, 5 if far else 11, 4 if far else 6, **kw); L = [r]
        if not far: L.append(CH.lick(p.sk, [(a * x * .92 + .04, y0 + b + .09 + up * smooth(.8, 1.36, np.array(a)) * .8, l + .10 * k, w * k * .55, t * k * .6) for a, b, l, w, t in rows[:-1]], 8, 5, **kw))
        return (*mirrored(*H.join(L)), mat_, (), 0, True)
    return f


def waves(p, part=24, vol=1.0, seed=2, loose=True, nape=1.0, low=0):
    """black waves combed back from a side parting: thick strands that rise over the forehead, roll over the skull and end in curls at the nape; one has fallen forward"""
    s = p.sc; p.farlow = -16; hl = lambda a: H.hairline(p.spec['scalp'].get('pts', H.MEN), a) - 1; g = np.random.RandomState(seed); L, D = [], []; j = lambda k: float(g.normal(0, k))
    for i, (a0, w) in enumerate(((part - 2, .44), (4, .50), (-15, .50), (-33, .46), (-49, .40))):                      # over the top, to the far side
        b = a0 - 10 if a0 > -20 else a0 - 24; L.append(s.lock([(a0, hl(a0), .02), (a0 - 4 + j(2), hl(a0) + 11, .34 * vol), (b, 73, .36 * vol), (b * .4 - 118 + j(4), 74 - i * 3, .28 * vol), (-168 + i * 12 + j(3), 46 - i * 2, .24 * vol), (-176 + i * 14, 20 - i * 3, .22)], w * vol ** .5, .30 * vol, 11, 6, base=.62, tip=.22))
    for i, (a0, w) in enumerate(((part + 5, .44), (part + 15, .42), (part + 24, .36))): L.append(s.lock([(a0, hl(a0), .02), (a0 + 8 + j(2), hl(a0) + 9, .26 * vol), (a0 + 34, 60 - i * 12, .24 * vol), (118 + j(4), 46 - i * 14, .22 * vol), (152 + j(3), 26 - i * 10, .22)], w, .27 * vol, 10, 6, base=.5, tip=.2))
    for k in (1, -1):                                                                      # the temples, back over the ears
        for i, (a0, e0, e1, e2) in enumerate(((52, 8, 26, 12), (59, 13, 15, 0), (65, 20, 6, -10))): D.append(s.lock([(k * a0, hl(a0) + e0, .02), (k * (a0 + 16), hl(a0) + e0 + 3 + e1 * .25, .22), (k * 98, e1 + 6, .32), (k * 122, e2 + 2, .34), (k * 142, e2 - 6, .46)], .34, .22, 9, 5, base=.45, tip=.12))
        if nape:
            for a, e, l in ((112, 4, .46), (128, -6, .52), (146, -14, .56), (166, -18, .58)): D.append(s.lock([(k * (a - 10), e + 34, .06), (k * a, e + 14, .24), (k * (a + 7), e - 3 - low, .30), (k * (a + 14), e - 14 - low, .44 * nape), (k * (a + 19), e - 6 - low, .30 + l * nape), (k * (a + 12), e + 3 - low, .26 + l * nape)], .33, .23, 10, 5, base=.6, tip=.06))
    L += [s.lock([(-172, 54, .10), (178, 34, .32), (174, 12, .30), (178, -8, .26), (180, -20, .30)], .56, .28, 8, 6, base=.7, tip=.3), s.lock([(150, 44, .10), (154, 24, .30), (152, 6, .28), (156, -10, .28)], .44, .26, 8, 6, base=.6, tip=.25), s.lock([(-146, 42, .10), (-150, 22, .30), (-148, 4, .28), (-152, -12, .28)], .44, .26, 8, 6, base=.6, tip=.25)]
    for k in (1, -1): L.append(s.lock([(k * 46, hl(46) + 7, .02), (k * 72, 60, .24), (k * 112, 64, .24), (k * 146, 50, .22), (k * 166, 30, .20)], .50, .28, 9, 6, base=.45, tip=.3)); L.append(s.lock([(k * 53, hl(53) + 5, .02), (k * 72, 47, .20), (k * 104, 46, .22), (k * 136, 34, .20), (k * 158, 16, .20)], .46, .26, 9, 6, base=.45, tip=.25))
    if loose: D += [s.lock([(12, hl(12) + 1, .08), (6, hl(6) + 2, .40), (-4, 38, .46), (-12, 29, .30), (-9, 22, .16), (-4, 23, .14)], .15, .12, 10, 5, base=.7, tip=.05), s.lock([(20, hl(20) + 1, .08), (17, hl(17), .34), (11, 38, .34), (8, 32, .20)], .12, .10, 7, 5, base=.7, tip=.05)]
    return ST.tag(L, 'hair') + ST.tag(D, 'hair2')


def tuck(T, tr, d=.24):
    """the front of the thighs a little slimmer where an apron always hides them: it lies on them when they come up"""
    y = tr.V[:, 1]; k = np.clip((T.HIP - .4 - y) / 1.0, 0, 1) * np.clip((y - T.W0['kneeL'][1, 3] - .25) / .9, 0, 1) * np.clip(tr.N[:, 2] * 1.6 + .35, 0, 1); tr.V = tr.V - tr.N * (k * d)[:, None]; return tr


def waistapron(T, O, sh, ve, tr, a=(-120, 120), long=6.6, bow=.92, tails=(3.1, 2.5), seed=9):
    """a waiter's long apron: a few great folds, a broad string, a bow behind"""
    tuck(T, tr)
    ap = T.hang([tr, ve], 'apron', T.belt + .15, T.HIP - long, *a, cols=40, folds=((a[0] + 28, 1), (-40, .9), (18, 1), (a[1] - 46, 1)), depth=.95, width=1.5, flare=.30, corner=-.75, seed=seed, gap=.24, belly=.34)
    sa = T.sash([ve, tr, ap], 'string', T.belt - .05, .95); O.add('apron', ap, 260, 150, 76, on=('trousers', 'vest')); O.add('sash', sa, None, 66, 30, on=('trousers', 'vest', 'apron')); O.add('bow at the back', CH.bigbow(T, [sh, ve, tr, sa], y=T.belt - .02, k=bow, tails=tails), None, 80, 30)


# ------------------------------------------------------------------------------------------------------------------ the waiter with the tray
def wear_tray(T, O, p, apron=(-120, 120), long=6.6, bowtie=True, press=.30):
    """white shirt with the sleeves rolled into thick cuffs, waistcoat, wide pressed trousers with turn-ups, a long apron knotted behind, polished shoes"""
    at = T.armt(); sh = T.shirt('rolled', blouse=.10, heavy=True, end=.72, folds=1.1, seed=31, arm=((0, 0), (.10, .5), (.28, 1.24), (.46, 1.22), (.62, 1.06), (2.2, 1.0))); V = T.last; ve = T.waistcoat(over=V, points=False); vV = T.lastV; one = T.onecloth(sh, T.vestF, 'vest'); sh = T.under(sh, T.vestF); tr = slacks(T, press=press)
    O.add('trousers', tr, 520, 360, 120); O.add('turnups', [turned(T, S, tr) for S in 'LR'], None, 130, 36); feet(T, O); O.add('shirt', sh, 760, 330, 140, far=one); O.add('rolls', both(lambda S: CH.cuffs(T, S, t0=.56, t1=.98, R=1.10, name='shirt')), None, 150, 48); O.add('vest', ve, 420, 170, 0); O.add('collar', T.collar(), None, 40, 24, on=('shirt', 'vest'), gap=.01)
    if bowtie: O.small('bow', T.bowtie(k=1.1), 16)
    O.small('buttons', T.buttons(vV, [T.belt + .50 + .70 * i for i in range(5)], r=.115), on=('vest',), gap=0, whole=True)
    waistapron(T, O, sh, ve, tr, apron, long)
    O.add('arms', T.skin([np.where(at > .76, at - .94, -1)]), 1250, 420, 150)


person('waiterT', head=dict(base=man(muscle=.65, weight=.45), soft=4, size=4.35, faces=dict(faces=(2300, 720, 250), total=(4100, 1180, 400)),
        feat={'head/head-rectangular': .5, 'head/head-scale-horiz-decr': .3, 'eyebrows/eyebrows-trans-up': .7, 'nose/nose-hump-incr': .5, 'nose/nose-scale-depth-incr': .9, 'nose/nose-scale-vert-incr': .3, 'nose/nose-width1-decr': .4, 'nose/nose-point-width-incr': .2, 'chin/chin-prominent-incr': .6, 'chin/chin-width-incr': .5, 'chin/chin-bones-incr': .7, 'chin/chin-cleft-incr': .5, 'cheek/cheek-bones-incr': .9, 'cheek/cheek-volume-decr': .3, 'mouth/mouth-scale-horiz-incr': .3, 'eyes/eye-bag-decr': .8, 'ears/ear-scale-incr': .2},
        eye=eye(1.40, dx=.045, up=29, lo=18, tilt=4, bag=.3), ops=[level('brow', 'crown', 1.02, 1.03), squash('menton', 'sulcus', 1.10)],
        spec=dict(scalp=dict(pts=((0, 47), (16, 49), (32, 47), (46, 37), (55, 22), (62, 4), (72, -7), (82, -5), (88, 8), (98, 12), (108, 0), (118, -22), (150, -33), (180, -35)), vol=.16, edge=11, groove=.15), brow=brow([(-38, 40, 1.05, .95), (-14, 48, 1.2, 1.1), (17, 55, 1.1, 1.0), (45, 55, .75, .7), (70, 43, .2, .25)], .19, .15), lash=dict(size=.55, wing=.0, thick=.7), locks=waves, bound=[tache(x=.74, k=.92, up=.22)], stubble=.42, blushk=.8, amp=dict(smile=1.45)), mien=dict(browUpL=.3, smile=.22, half=.06)),
    rig=dict(shx=2.95, hipx=1.42, thigh=6.15, shin=5.95, spine=1.38, chest=3.45, neck=3.6, neckL=1.4, up=4.45, fore=4.15, hand=1.06), look=dict(torso=((-.25, .90, .96), (0, .88, .95), (.42, .86, .94), (.8, 1.04, 1.06), (1, 1.05, 1.02)), arm=1.0, delt=1.06, elbow=1.10, fore=1.26, wrist=1.06), wear=wear_tray,
    col=dict(skin=0xd8a888, lip=0xb46c5e, hair=0x231b1e, hair2=0x36282a, beard=0x2a2022, brow=0x1e1619, stubble=0x5c4844, shirt=0xe6ded2, collar=0xeee8de, vest=0x562a40, trousers=0x55494f, apron=0xe2d3b8, string=0xe2d3b8, bow=0x24181f, sock=0x4a2430, button=0xc09a5c, **LEATHER), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------ the waitress
def pump(T, S, L=1.10, W_=.90, heel=.62, h=1.0, upper='shoe', sole='sole', welt='welt', strap=True, st=.10, turn=7):
    """a lady's shoe: cut low over the instep, a strap with a button, a waisted heel"""
    k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; Z = np.array([-.98, -.86, -.45, .12, .66, 1.12, 1.55, 2.05, 2.55, 2.90, 3.08]); hw = np.array([.28, .50, .60, .50, .56, .72, .82, .80, .62, .38, .12]) * W_; off = np.array([0, 0, 0, .02, .05, .09, .11, .09, .02, -.03, -.05]); top = np.array([.98, 1.06, .86, .60, .52, .56, .64, .62, .50, .38, .24]) * h; cr = np.array([.5, .5, .5, .56, .60, .56, .40, .34, .34, .36, .4])
    yb = np.interp(Z, [-1.1, -.10, .40, 1.15, 2.0, 2.6, 3.08], [heel, heel * .97, heel * .74, .06, .0, .05, .18])
    def ring(w, o, b, t, c): g = b + st; r = [(w * .92, b), (w * 1.07, b + .03), (w * 1.07, g), (w * 1.0, g + .02), (w * 1.02, g + t * .45), (w * (c + .40), g + t * .90), (w * c * .6, g + t * (1.0 if c < .5 else .72))]; return [(-x + o, y) for x, y in r] + [(x + o, y) for x, y in r[::-1]]
    P = np.array([[(x, y - an, z * L) for x, y in ring(*q)] for z, q in zip(Z, zip(hw, off, yb, top, cr))]); n, c = P.shape[:2]; V = P.reshape(-1, 3); F, M = [], []; su, ss, sw = mat(upper), mat(sole), mat(welt)
    for i in range(n - 1):
        for j in range(c): a, b, d, e = i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j; F += [(a, b, d), (a, d, e)] if (i + j) % 2 else [(a, b, e), (b, d, e)]; M += [sw if j in (1, c - 3) else ss if j in (0, 2, c - 2, c - 4, c - 1) else su] * 2
    for i, fl in ((0, 1), (n - 1, 0)):
        ct = len(V); V = np.concatenate([V, P[i].mean(0)[None] + [0, 0, -.04 if fl else .03]])
        for j in range(c): a, b = i * c + j, i * c + (j + 1) % c; F.append((b, a, ct) if fl else (a, b, ct)); M.append(su)
    a = np.linspace(0, 2 * np.pi, 7, endpoint=False) + .3; rows = np.array([[(np.cos(x) * r * W_, y - an, zc * L + np.sin(x) * r * 1.08 * L) for x in a] for r, y, zc in ((.33, .0, -.62), (.31, .10, -.62), (.34, heel * .45, -.58), (.50, heel + .04, -.50))]); v, f = grid(rows, True); f = W.facing(v, f, np.array([0, heel / 2 - an, -.58 * L])); o = len(V); V = np.concatenate([V, v]); F += (f + o).tolist(); M += [ss] * len(f); F += [(o, o + j, o + j + 1) for j in range(1, 6)]; M += [ss] * 5; m = Mesh(V, np.array(F), np.array(M))
    t = m.V[m.F]; m.F = m.F[:, ::-1] if (t[:, 0] * np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])).sum() < 0 else m.F; ms = [m]
    if strap:                                                                              # over the instep, from side to side
        b = np.linspace(-.12 * np.pi, 1.12 * np.pi, 8); z0 = .46; r = float(np.interp(z0, Z, hw)); y0 = float(np.interp(z0, Z, yb)) + st + .42 * h - an; X = np.array([[(np.cos(x) * (r + .10) + .03, y0 + np.sin(x) * .92 * h, z0 * L + dz + .16 * np.sin(x)) for x in b] for dz in (0, .22)]); v, f = grid(X); f = W.facing(v, f, np.array([0, y0, z0 * L])); q = Mesh(v, f, su); q.rim(.05); ms.append(q); d = T.disc(np.array([r * .80 + .10, y0 + .62 * h, z0 * L + .22]), [1, .7, .2], .085, .05, 6, 'gold'); ms.append(d)
    m = join([Mesh(x.V, x.F, x.M) for x in ms]); A = T.W0['ankle' + S]
    if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
    z = m.V[:, 2]; t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, z); m.V = m.V @ Ry(np.radians(turn) * k).T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w; return m


def stockings(T, top, shoes, name='stocking', n=(300, 120, 34)):
    """the legs in stockings, from the skirt down into the shoes"""
    m = T.hide(T.skin([top - T.P[:, 1]], name), shoes, .5); return m


def updo(p, bun=(180, 42, .55), r=1.0, vol=1.0, flowers=((62, 44, .50), (74, 32, .40)), petal='petal', band=None, tie=None, strands=1.0, seed=3, dark=.35, high=.10, curly=26):
    """a woman's curls pinned up: locks swept up from the brow, the temples and the nape into a loose pile of curls behind the crown; strands have come down before the ears; flowers"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1; g = np.random.RandomState(seed); L, D = [], []; j = lambda k: float(g.normal(0, k)); ba, be, bl = bun; put = lambda x: (D if g.rand() < dark else L).append(x)
    for i, a in enumerate((-54, -38, -21, -4, 13, 30, 46)):                                # from the forehead: high, rolling back
        e = hl(a); put(s.lock([(a, e, .02), (a * 1.04 + j(2), e + 11, .36 * vol), (a * 1.25 + j(3), 70, .46 * vol), (a * 1.7 + j(3), 84, .40 * vol) if abs(a) < 25 else (a * 1.9 + j(3), 74, .40 * vol), (ba - np.sign(a) * (62 - abs(a) * .5), 66, .34 * vol), (ba - np.sign(a) * 26, be + 14, .28)], .42, .30 * vol, 10, 6, base=.6, tip=.35))
    for k in (1, -1):
        for a, e0, e1, e2 in ((60, 4, 26, 40), (66, 14, 14, 32), (92, 4, 30, 34), (110, 6, 14, 26), (128, 4, 4, 18), (146, 4, -4, 14), (165, 4, -8, 16)):
            e = hl(a) + e0; b = 180 - (180 - a) * .42; put(s.lock([(k * a, e, .02), (k * (a + (b - a) * .35), e + (e2 - e) * .42 + 5, .22 * vol), (k * (a + (b - a) * .7), e + (e2 - e) * .78 + 6, .30 * vol), (k * b, e2 + 6, .34 * vol), (k * (b + (180 - b) * .45), be - 6, .36)], .36, .24 * vol, 9, 5, base=.5, tip=.35))
        if strands: D.append(s.lock([(k * 58, hl(58) + 7, .05), (k * 63, 16, .26), (k * 69, 2, .24), (k * 66, -12, .30), (k * 59, -24, .28), (k * 62, -34, .36), (k * 70, -38, .42)], .13 * strands, .12 * strands, 11, 5, base=.7, tip=.05)); D.append(s.lock([(k * 118, hl(118) + 6, .03), (k * 120, -22, .20), (k * 114, -34, .26), (k * 118, -44, .40)], .10, .10, 7, 5, base=.7, tip=.05))
    if strands: D += [s.lock([(20, hl(20) + 2, .06), (14, hl(14) - 1, .30), (4, 40, .34), (-3, 32, .22), (2, 25, .15), (8, 27, .16)], .14, .11, 10, 5, base=.7, tip=.05), s.lock([(27, hl(27) + 2, .06), (26, hl(26) - 4, .24), (20, 37, .22), (22, 31, .14)], .10, .09, 7, 5, base=.7, tip=.05)]
    c = s.at([ba], [be], [bl])[0] + np.array([0, high, 0]); core = H.ball(c, r * .82, 0)[0]; bun_ = [(core[0], core[1], 'hair', 'hairB')]; up = nrm(c - H.C); n = curly; ga = np.pi * (3 - 5 ** .5)
    for i in range(n):                                                                     # the pile: curls all over a ball, none where it sits on the head
        y = 1 - 2 * (i + .5) / n; q = np.array([np.cos(ga * i) * (1 - y * y) ** .5, y, np.sin(ga * i) * (1 - y * y) ** .5])
        if q @ up < -.45: continue
        dn = nrm(np.array([0, -1.0, 0]) + q * q[1] + g.normal(0, .35, 3)); dn = nrm(dn - q * (dn @ q)); bun_.append((*ST.comma(c + q * r * .72, q, dn, 1 if g.rand() < .5 else -1, r * .40 * (1 + g.normal(0, .13)), th=.27 * r), 'hair2' if g.rand() < dark else 'hair', 'hairB'))
    out = ST.tag(L, 'hair') + ST.tag(D, 'hair2') + bun_; p.hair_pivot = (H.C + up * 1.1).tolist()
    if tie: x = nrm(np.cross(up, [1.0, 0, 0])); z = np.cross(x, up); b = np.linspace(0, 2 * np.pi, 15); q = c - up * r * .52; X = q + (np.cos(b)[:, None] * x + np.sin(b)[:, None] * z) * r * .98; out.append((*tube(X, nrm(X - q), np.full(15, .13), np.full(15, .12), 4, close=False), tie, 'hairB'))          # a ribbon round the pile's foot
    if band:                                                                               # a ribbon round the head, before the pile
        a = np.linspace(-108, 108, 15); el = 72 - 60 * (np.abs(a) / 108) ** 1.7; X = s.at(a, el, .50 * vol); N = nrm(X - H.C); out.append((*tube(X, N, np.full(15, .15), np.full(15, .10), 4), band))
    for az, el, sz in flowers: q = s.at([az], [el], [.42])[0]; out += ST.rose(q, sz, q - H.C, petal)
    return out


def wear_waitress(T, O, p):
    """white blouse with full sleeves in rolled cuffs, a close waistcoat, a long skirt that swings, a cream apron with a great bow, dark stockings, strapped shoes"""
    at = T.armt(); y = T.P[:, 1]; ank = T.W0['ankleL'][1, 3]; sh = T.shirt('rolled', blouse=.10, heavy=True, end=.80, folds=1.1, seed=41, arm=((0, 0), (.08, .62), (.24, 1.16), (.46, 1.24), (.66, 1.10), (.84, .92), (2.2, .86))); V = T.last; ve = T.waistcoat(over=V, points=False, vneck=3.1); vV = T.lastV; one = T.onecloth(sh, T.vestF, 'vest'); sh = T.under(sh, T.vestF)
    legs = T.skin([T.HIP - 1.0 - y]); hips = T.skin([T.HIP + 1.4 - y, .4 - np.where(at > 0, 1, 0)]); sk = T.hang([hips, ve], 'skirt', T.belt + .05, ank + 1.35, 0, 360, cols=54, rows=26, wrap=True, folds=[(a, .75 + .35 * (i % 2)) for i, a in enumerate(range(12, 360, 40))], depth=1.15, width=1.25, flare=1.55, cen=(0, 0), seed=17, gap=.16, belly=.0)
    ap = T.hang([sk, ve], 'apron', T.belt + .10, T.HIP - 8.0, -64, 64, cols=26, rows=20, folds=((-38, 1), (6, .8), (44, 1)), depth=.45, width=1.1, flare=.10, corner=-.7, seed=8, gap=.21, leg='hip'); sa = T.sash([ve, sk, ap], 'string', T.belt - .02, .85); shoes = [pump(T, S) for S in 'LR']
    f = np.minimum(np.radians(62) - np.abs((sk.A['uv'][:, 1] + np.pi) % (2 * np.pi) - np.pi), (sk.V[:, 1] - (T.HIP - 8.0)) * .3); far_ = T.painted(sk, f, 'apron', .10); sk.keep(~(np.minimum(f - .09, (sk.V[:, 1] - (T.HIP - 7.55)) * .3)[sk.F] > 0).all(1))          # (no skirt where the apron hides it: nothing can come through)
    O.add('shirt', sh, 700, 300, 130, far=one, least=150); O.add('rolls', both(lambda S: CH.cuffs(T, S, t0=.62, t1=1.0, R=.95, name='shirt')), None, 140, 44); O.add('vest', ve, 400, 160, 0); O.add('collar', T.collar(points=.55, spread=.42, h=.5), None, 40, 22, on=('shirt', 'vest'), gap=.01); O.small('bow', T.bowtie('ribbon', k=.95), 14); O.small('buttons', T.buttons(vV, [T.belt + .45 + .62 * i for i in range(4)], r=.10), on=('vest',), gap=0, whole=True)
    O.add('skirt', sk, 900, 420, 180, far=far_); O.add('apron', ap, 300, 130, 0, on=('skirt', 'vest'), gap=.05); O.add('sash', sa, None, 66, 28, on=('skirt', 'vest', 'apron')); O.add('bow at the back', CH.bigbow(T, [sh, ve, sk, sa], y=T.belt, k=1.12, tails=(6.4, 5.5)), None, 90, 34)
    O.add('shoes', shoes, None, 170, 56); O.add('legs', stockings(T, ank + 4.6, shoes), 260, 90, 26); O.add('arms', T.skin([np.where(at > .78, at - .96, -1)]), 1150, 400, 150)


person('waitress', head=dict(base=woman(), soft=7, size=4.35, faces=dict(faces=(2100, 700, 240), locks=(.70, .30, .12), total=(4300, 1300, 420)),
        feat={'head/head-oval': .5, 'head/head-invertedtriangular': .3, 'eyebrows/eyebrows-trans-up': 1.4, 'eyes/eye-bag-decr': 1, 'nose/nose-scale-vert-decr': .3, 'nose/nose-point-up': .5, 'nose/nose-hump-incr': .2, 'nose/nose-scale-depth-incr': .2, 'nose/nose-point-width-incr': .8, 'nose/nose-flaring-decr': .4, 'cheek/cheek-volume-incr': .4, 'cheek/cheek-bones-incr': .5, 'chin/chin-width-decr': .5, 'chin/chin-prominent-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-angles-up': .7, 'mouth/mouth-scale-horiz-incr': .7, 'ears/ear-scale-decr': .3},
        eye=dict(bag=0, k=1.55, dx=.055, dy=-.01, dz=.03, up=34, lo=22, inn=44, out=50, tilt=4, apexU=.1), ops=[level('brow', 'crown', 1.05, 1.04), squash('subnasale', 'nasion', .90), grow('nosetip', (.2, .16, .25), (1.2, 1.15, 1.0))],
        spec=dict(scalp=dict(pts=((0, 47), (25, 45), (42, 37), (54, 23), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.18, edge=10, groove=.2), brow=brow([(-34, 43, .9, .9), (-13, 51, 1.05, 1.0), (15, 57.5, 1.0, .95), (43, 56, .75, .7), (69, 44, .18, .2)], .115, .085), lash=LASH_W, blushk=1.3, amp=dict(smile=1.45, ee=1.1), locks=lambda p: updo(p, bun=(180, 46, .60), r=1.02, tie='ribbon', flowers=((54, 52, .60), (70, 42, .46), (126, 50, .50), (-128, 46, .44)))), mien=dict(smile=.35, browUpR=.12)),
    rig=dict(shx=2.35, hipx=1.45, thigh=5.85, shin=5.65, spine=1.35, chest=3.2, neck=3.35, neckL=1.45, up=4.05, fore=3.8, hand=.90), look=dict(torso=((-.25, .95, .98), (0, .92, .94), (.42, .74, .82), (.75, .93, .98), (1, .93, .95)), arm=.92, fore=.94), wear=wear_waitress,
    col=dict(skin=0xe2b49a, lip=0xc4504e, hair=0x33211f, hair2=0x523328, brow=0x2c1c1a, petal=0xb8243c, ribbon=0xa02438, shirt=0xeae3d8, collar=0xf0eae0, vest=0x562a40, skirt=0x5c3050, apron=0xe6dac2, string=0xe6dac2, stocking=(0x4a3440, .7, 0, 'cloth'), button=0xc8a468, **LEATHER), iris=dict(iris=0x3a2212))
