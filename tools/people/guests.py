"""The dining hall: the waiter with the tray, the waitress, the guests. A tailoring of its own: wide pressed trousers in big planes with turn-ups,
polished shoes with a welt and a heel, sleeves rolled into thick cuffs, waist aprons tied behind, dresses, suits. The rat sees all this from the floor."""
import os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import far, tool, hair as H, styles as ST, trade as W, chef as CH, shoes as SH
from face import curve, tube, mirrored
from garments import mat
from mesh import Mesh, grid, join
from rig import smooth, nrm, Ry
from garments import ridge as G_ridge
from head import grow, level, squash, seal
from cast import person, man, woman, both, eye, brow, hands, LASH_M, LASH_W, OLD, UNDER, LEATHER, CAST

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
    gauge = dict(S=S, L=L, W=W_, Z=Z, hw=hw, off=off, top=top, cr=cr, yb=yb, st=st, at=(-1.02, -.52, .22, 1.04, 1.90, 2.72, 3.12), block=(SH.ROUND, .95, heel, -.45), mats=(upper, sole, welt), turn=turn)
    R = Ry(np.radians(turn) * k); A = T.W0['ankle' + S]; out = []
    for m in ms:
        if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
        z = m.V[:, 2]; t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, z); m.V = m.V @ R.T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w; out.append(m)
    out[0].gauge = gauge; return out[0], join(out[1:]) if len(out) > 1 else None


def polished(m, upper='shoe', k=30, most=.13, together=.02):
    """polished leather in a few broad planes, each of which mirrors one thing (art/targets/p1): only the upper; the edge of the sole keeps its line"""
    if os.environ.get('PEOPLE_FLAT') == '0': return m
    u = np.where(m.M == mat(upper))[0]; F = m.F[u]; ids, inv = np.unique(F, return_inverse=True); other = np.setdiff1d(np.arange(len(m.F)), u); fixed = np.isin(ids, np.unique(m.F[other]))
    v, _ = tool.planes(m.V[ids], inv.reshape(-1, 3), k, together=together, most=most); v[fixed] = m.V[ids[fixed]]; m.V[ids] = v; return m


def feet(T, O, hi=None, mid=340, lo=100, sock='sock', **k):
    a = [oxford(T, S, **k) for S in 'LR']; [polished(x[0], k.get('upper', 'shoe')) for x in a]; O.add('shoes', [x[0] for x in a], hi, mid, lo)
    if a[0][1] is not None: O.add('laces', [x[1] for x in a], None, 0, 0)
    if sock: O.add('socks', both(lambda S: W.sock(T, S, r=.60, name=sock)), None, 30, 0)


# ------------------------------------------------------------------------------------------------------------------ hair and moustache
def tache(x=1.0, k=1.0, up=.0, y=.0, mat_='beard', rows=((.00, .23, .03, .03, .03), (.11, .22, .08, .10, .10), (.28, .19, .12, .17, .16), (.58, .10, .13, .19, .18), (.90, -.08, .10, .145, .14), (1.16, -.13, .06, .09, .09), (1.32, .00, .03, .05, .05), (1.36, .16, .01, .012, .02))):
    """a full moustache with ends that turn up. x: how far it reaches, k: how thick, up: how high the ends stand"""
    def f(p, far=False):
        y0 = p.sk.v[H.LM['uplip']][1] + y; q = [(a * x, y0 + b + up * smooth(.8, 1.36, np.array(a)), l, w * k, t * k) for a, b, l, w, t in rows]; kw = dict(reach=1.30, back=.60, zmax=2.05); r = CH.lick(p.sk, q[1:-1] if far else q, 5 if far else 11, 4 if far else 6, **kw); L = [r]
        if not far: L.append(CH.lick(p.sk, [(a * x * .92 + .04, y0 + b + .09 + up * smooth(.8, 1.36, np.array(a)) * .8, l + .10 * k * min(1, .4 + 2 * a), w * k * .55 * min(1, .3 + 2.5 * a), t * k * .6) for a, b, l, w, t in rows[1:-1]], 8, 5, **kw))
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
            for a, e, l in ((112, 4, .46), (128, -6, .52), (146, -14, .56), (166, -18, .58)): D.append(s.lock([(k * (a - 10), e + 34, .06), (k * a, e + 14, .24), (k * (a + 7), e - 3 - low, .30), (k * (a + 13), e - 13 - low, .32 * nape), (k * (a + 18), e - 17 - low, .30 + .34 * l * nape), (k * (a + 23), e - 14 - low, .30 + .62 * l * nape)], .33, .24, 10, 5, base=.6, tip=.22))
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


person('waiterT', head=dict(base=man(muscle=.65, weight=.45), soft=4, size=4.35, faces=dict(faces=(2300, 720, 250), total=(4100, 1260, 400)),
        feat={'head/head-rectangular': .5, 'head/head-scale-horiz-decr': .3, 'eyebrows/eyebrows-trans-up': .7, 'nose/nose-hump-incr': .5, 'nose/nose-scale-depth-incr': .9, 'nose/nose-scale-vert-incr': .3, 'nose/nose-width1-decr': .4, 'nose/nose-point-width-incr': .2, 'chin/chin-prominent-incr': .6, 'chin/chin-width-incr': .5, 'chin/chin-bones-incr': .7, 'chin/chin-cleft-incr': .5, 'cheek/cheek-bones-incr': .9, 'cheek/cheek-volume-decr': .3, 'mouth/mouth-scale-horiz-incr': .3, 'eyes/eye-bag-decr': .8, 'ears/ear-scale-incr': .2},
        eye=eye(1.40, dx=.045, up=29, lo=18, tilt=4, bag=.3), ops=[level('brow', 'crown', 1.02, 1.03), squash('menton', 'sulcus', 1.10)],
        spec=dict(scalp=dict(pts=((0, 47), (16, 49), (32, 47), (46, 37), (55, 22), (62, 4), (72, -7), (82, -5), (88, 8), (98, 12), (108, 0), (118, -22), (150, -33), (180, -35)), vol=.16, edge=11, groove=.15), brow=brow([(-38, 40, 1.05, .95), (-14, 48, 1.2, 1.1), (17, 55, 1.1, 1.0), (45, 55, .75, .7), (70, 43, .2, .25)], .19, .15), lash=dict(size=.55, wing=.0, thick=.7), locks=waves, cap=500, bound=[tache(x=.74, k=.92, up=.22)], stubble=.42, blushk=.8, amp=dict(smile=1.45)), mien=dict(browUpL=.3, smile=.22, half=.06)),
    rig=dict(shx=2.95, hipx=1.42, thigh=6.15, shin=5.95, spine=1.38, chest=3.45, neck=3.6, neckL=1.4, up=4.45, fore=4.15, hand=1.06), look=dict(torso=((-.25, .90, .96), (0, .88, .95), (.42, .86, .94), (.8, 1.04, 1.06), (1, 1.05, 1.02)), arm=1.0, delt=1.06, elbow=1.10, fore=1.26, wrist=1.06), wear=wear_tray,
    col=dict(skin=0xd8a888, lip=0xb46c5e, hair=0x231b1e, hair2=0x36282a, beard=0x2a2022, brow=0x1e1619, stubble=0x5c4844, shirt=0xe6ded2, collar=0xeee8de, vest=0x6a3452, trousers=0x6c6272, apron=0xe2d3b8, string=0xe2d3b8, bow=0x24181f, sock=0x7a3448, button=0xc09a5c, **LEATHER), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------ the waitress
def pump(T, S, L=1.10, W_=.90, heel=.62, h=1.0, upper='shoe', sole='sole', welt='welt', strap=True, st=.10, turn=7, foot='stocking'):
    """a lady's shoe: cut low over the instep, a strap with a button, a waisted heel"""
    k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; Z = np.array([-.98, -.86, -.45, .12, .66, 1.12, 1.55, 2.05, 2.55, 2.90, 3.08]); hw = np.array([.28, .50, .60, .50, .56, .72, .82, .80, .62, .38, .12]) * W_; off = np.array([0, 0, 0, .02, .05, .09, .11, .09, .02, -.03, -.05]); top = np.array([.62, .72, .70, .56, .52, .56, .64, .62, .50, .38, .24]) * h; cr = np.array([.5, .5, .5, .56, .60, .56, .40, .34, .34, .36, .4])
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
    if strap:                                                                              # over the instep, from side to side, on the skin
        b = np.linspace(-.10 * np.pi, 1.10 * np.pi, 9); z0 = .46; r = float(np.interp(z0, Z, hw)); y0 = float(np.interp(z0, Z, yb)) + st + .42 * h - an; X = np.array([[np.cos(x) * (r + .10) + .03, y0 + np.sin(x) * .60 * h, z0 * L + .11 + .10 * np.sin(x)] for x in b]); R_, A_ = Ry(np.radians(turn) * k), T.W0['ankle' + S][:3, 3]; flip = np.array([k, 1, 1]); up = np.stack([np.cos(b), np.sin(b), 0 * b + .15], 1)
        for q in range(1, 8): w0 = (X[q] * flip) @ R_.T + A_; o = nrm((up[q] * flip) @ R_.T); hit = T.bvh.ray_cast(Vector(w0 + o * .8), Vector(-o), 2.0); X[q] = ((np.array(hit[0]) + o * .07 - A_) @ R_) * flip if hit[0] is not None else X[q]
        v, f = W.band(X, up, .11, .05); ms.append(Mesh(v, W.facing(v, f, np.array([0, y0 - .3, z0 * L])), su)); d = T.disc(X[1] + nrm(up[1]) * .06, up[1], .085, .05, 6, 'gold'); ms.append(d)
    m = join([Mesh(x.V, x.F, x.M) for x in ms]); A = T.W0['ankle' + S]
    if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
    z = m.V[:, 2]; t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, z); m.V = m.V @ Ry(np.radians(turn) * k).T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w
    m.gauge = dict(S=S, L=L, W=W_, Z=Z, hw=hw, off=off, top=top, cr=np.minimum(cr, .5), yb=yb, st=st, at=(-.96, -.45, .12, .72, 1.30, 1.95, 2.62, 3.08), block=(SH.NEAT, .62, heel, -.60), mats=(upper, sole, welt), turn=turn, foot=foot, open=1.3, strap=.42 if strap else None); return m


def stockings(T, top, shoes, name='stocking', n=(300, 120, 34)):
    """the legs in stockings, from the skirt down into the shoes"""
    q = T.P; f = np.full(len(q), 9.0); an = T.rig.p['ankle']
    for S in 'LR': A = T.W0['ankle' + S][:3, 3]; near = np.hypot(q[:, 0] - A[0], q[:, 2] - A[2] - .6) < 2.6; f = np.where(near, q[:, 1] - (A[1] - an) - .80 + .42 * smooth(-.2, .9, q[:, 2] - A[2]), f)          # (no sole under the arch of the shoe)
    return T.hide(T.skin([top - q[:, 1], f], name), shoes, .5)


def pile(c, r, n, g, dark=.35, squash=1.0):
    """curls all over a ball, none where it sits on the head"""
    core = H.ball(c, r * .93, 0)[0]; out = [(core[0], core[1], 'hair', 'hairB')]; up = nrm(c - H.C); ga = np.pi * (3 - 5 ** .5)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; q = np.array([np.cos(ga * i) * (1 - y * y) ** .5, y, np.sin(ga * i) * (1 - y * y) ** .5])
        if q @ up < -.45: continue
        dn = nrm(np.array([0, -1.0, 0]) + q * q[1] + g.normal(0, .35, 3)); dn = nrm(dn - q * (dn @ q)); out.append((*ST.comma(c + q * r * .72 * [1, squash, 1], q, dn, 1 if g.rand() < .5 else -1, r * .40 * (1 + g.normal(0, .13)), th=.31 * r, start=-60, turn=235), 'hair2' if g.rand() < dark else 'hair', 'hairB'))
    return out


def updo(p, bun=(180, 42, .55), r=1.0, vol=1.0, flowers=((62, 44, .50), (74, 32, .40)), petal='petal', band=None, tie=None, strands=1.0, seed=3, dark=.35, high=.10, curly=26, wisps=0):
    """a woman's curls pinned up: locks swept up from the brow, the temples and the nape into a loose pile of curls behind the crown; strands have come down before the ears; flowers"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1; g = np.random.RandomState(seed); L, D = [], []; j = lambda k: float(g.normal(0, k)); ba, be, bl = bun; put = lambda x: (D if g.rand() < dark else L).append(x)
    for i, a in enumerate((-54, -38, -21, -4, 13, 30, 46)):                                # from the forehead: high, rolling back
        e = hl(a); put(s.lock([(a, e, .02), (a * 1.04 + j(2), e + 11, .36 * vol), (a * 1.25 + j(3), 70, .46 * vol), (a * 1.7 + j(3), 84, .40 * vol) if abs(a) < 25 else (a * 1.9 + j(3), 74, .40 * vol), (ba - np.sign(a) * (62 - abs(a) * .5), 66, .34 * vol), (ba - np.sign(a) * 26, be + 14, .28)], .42, .30 * vol, 10, 6, base=.6, tip=.35))
    for k in (1, -1):
        for a, e0, e1, e2 in ((60, 4, 26, 40), (66, 14, 14, 32), (92, 4, 30, 34), (110, 6, 14, 26), (128, 4, 4, 18), (146, 4, -4, 14), (165, 4, -8, 16)):
            e = hl(a) + e0; b = 180 - (180 - a) * .42; put(s.lock([(k * a, e, .02), (k * (a + (b - a) * .35), e + (e2 - e) * .42 + 5, .22 * vol), (k * (a + (b - a) * .7), e + (e2 - e) * .78 + 6, .30 * vol), (k * b, e2 + 6, .34 * vol), (k * (b + (180 - b) * .45), be - 6, .36)], .36, .24 * vol, 9, 5, base=.5, tip=.35))
        if strands: D.append(s.lock([(k * 58, hl(58) + 7, .05), (k * 63, 16, .26), (k * 69, 2, .24), (k * 66, -12, .30), (k * 59, -24, .28), (k * 62, -34, .36), (k * 70, -38, .42)], .13 * strands, .12 * strands, 11, 5, base=.7, tip=.05)); D.append(s.lock([(k * 118, hl(118) + 6, .03), (k * 120, -22, .20), (k * 114, -34, .26), (k * 118, -44, .40)], .10, .10, 7, 5, base=.7, tip=.05))
    if strands: D += [s.lock([(20, hl(20) + 2, .06), (14, hl(14) - 1, .30), (4, 40, .34), (-3, 32, .22), (2, 25, .15), (8, 27, .16)], .14, .11, 10, 5, base=.7, tip=.05), s.lock([(27, hl(27) + 2, .06), (26, hl(26) - 4, .24), (20, 37, .22), (22, 31, .14)], .10, .09, 7, 5, base=.7, tip=.05)]
    c = s.at([ba], [be], [bl])[0] + np.array([0, high, 0]); up = nrm(c - H.C); bun_ = pile(c, r, curly, g, dark)
    out = ST.tag(L, 'hair') + ST.tag(D, 'hair2') + bun_; p.hair_pivot = (H.C + up * 1.1).tolist()
    for i in range(wisps): k = 1 if i % 2 else -1; q = (12 + 9 * i) * k; out += ST.tag([s.lock([(ba + q * .5, be + 8, bl + r * .70), (ba + q, be + 16 - 5 * i, bl + r * 1.02), (ba + q * 1.5, be + 10 - 6 * i, bl + r * 1.17), (ba + q * 1.75, be - 3 - 6 * i, bl + r * 1.10)], .16, .12, 6, 5, base=.6, tip=.05)], 'hair2', 'hairB')          # (curls that have slipped out of the pile)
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
    f = np.minimum(np.radians(62) - np.abs((sk.A['uv'][:, 1] + np.pi) % (2 * np.pi) - np.pi), (sk.V[:, 1] - (T.HIP - 8.0)) * .3); far_ = T.painted(sk, f, 'apron', .10); n_ = np.minimum(f, (sk.V[:, 1] - (T.HIP - 7.8)) * .3); sk.V = sk.V - sk.N * (np.clip(n_ / .05, 0, 1) * .34)[:, None]; sk.keep(~sk.split(np.minimum(f - .045, (sk.V[:, 1] - (T.HIP - 7.55)) * .3)))          # (no skirt where the apron hides it, and what is left at its edges dives under: nothing can come through)
    O.add('shirt', sh, 700, 300, 130, far=one, least=150); O.add('rolls', both(lambda S: CH.cuffs(T, S, t0=.62, t1=1.0, R=.95, name='shirt')), None, 140, 44); O.add('vest', ve, 400, 160, 0); O.add('collar', T.collar(points=.55, spread=.42, h=.5), None, 40, 22, on=('shirt', 'vest'), gap=.01); O.small('bow', T.bowtie('ribbon', k=.95), 14); O.small('buttons', T.buttons(vV, [T.belt + .45 + .62 * i for i in range(4)], r=.10), on=('vest',), gap=0, whole=True)
    O.add('skirt', sk, 900, 420, 180, far=far_); O.add('apron', ap, 300, 130, 0, on=('skirt', 'vest'), gap=.05); O.add('sash', sa, None, 66, 28, on=('skirt', 'vest', 'apron')); O.add('bow at the back', CH.bigbow(T, [sh, ve, sk, sa], y=T.belt, k=1.12, tails=(6.4, 5.5)), None, 90, 34)
    O.add('shoes', shoes, None, 170, 56); O.add('legs', stockings(T, ank + 4.6, shoes), 260, 90, 26); O.add('arms', T.skin([np.where(at > .78, at - .96, -1)]), 1150, 400, 150)


person('waitress', head=dict(base=woman(), soft=7, size=4.35, faces=dict(faces=(2100, 700, 240), locks=(.70, .30, .12), total=(4300, 1540, 420)),
        feat={'head/head-oval': .5, 'head/head-invertedtriangular': .3, 'eyebrows/eyebrows-trans-up': 1.4, 'eyes/eye-bag-decr': 1, 'nose/nose-scale-vert-decr': .3, 'nose/nose-point-up': .5, 'nose/nose-hump-incr': .2, 'nose/nose-scale-depth-incr': .2, 'nose/nose-point-width-incr': .8, 'nose/nose-flaring-decr': .4, 'cheek/cheek-volume-incr': .4, 'cheek/cheek-bones-incr': .5, 'chin/chin-width-decr': .5, 'chin/chin-prominent-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-angles-up': .7, 'mouth/mouth-scale-horiz-incr': .7, 'ears/ear-scale-decr': .3},
        eye=dict(bag=0, k=1.55, dx=.055, dy=-.01, dz=.03, up=34, lo=22, inn=44, out=50, tilt=4, apexU=.1), ops=[level('brow', 'crown', 1.05, 1.04), squash('subnasale', 'nasion', .90), grow('nosetip', (.2, .16, .25), (1.2, 1.15, 1.0))],
        spec=dict(scalp=dict(pts=((0, 47), (25, 45), (42, 37), (54, 23), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.18, edge=10, groove=.2), brow=brow([(-34, 43, .9, .9), (-13, 51, 1.05, 1.0), (15, 57.5, 1.0, .95), (43, 56, .75, .7), (69, 44, .18, .2)], .115, .085), lash=LASH_W, blushk=1.3, amp=dict(smile=1.45, ee=1.1), locks=lambda p: updo(p, bun=(180, 27, .56), r=1.02, tie='ribbon', flowers=((56, 50, .56), (116, 44, .46), (143, 25, .72), (-132, 40, .54)))), mien=dict(smile=.35, browUpR=.12)),
    rig=dict(shx=2.35, hipx=1.45, thigh=5.85, shin=5.65, spine=1.35, chest=3.2, neck=3.35, neckL=1.45, up=4.05, fore=3.8, hand=.90), look=dict(torso=((-.25, .95, .98), (0, .92, .94), (.42, .74, .82), (.75, .93, .98), (1, .93, .95)), arm=.92, fore=.94), wear=wear_waitress,
    col=dict(skin=0xe2b49a, lip=0xc4504e, hair=0x643e2c, hair2=0x8a5a3e, brow=0x3e2820, petal=0xb8243c, ribbon=0xa02438, shirt=0xeae3d8, collar=0xf0eae0, vest=0x6a3452, skirt=0x6e3c60, apron=0xe6dac2, string=0xe6dac2, stocking=(0x6c4e5e, .7, 0, 'cloth'), button=0xc8a468, **LEATHER), iris=dict(iris=0x3a2212))


# ------------------------------------------------------------------------------------------------------------------ the suit
def suit(T, name='jacket', ease=.26, pad=.14, yb=None, hem=None, end=1.88, seed=6, r=.93, wide=.40, folds=1.0, tie=True):
    """a suit jacket: padded shoulders, two-piece sleeves that end above the shirt's cuff, the fronts curved away under the button. -> (jacket, shirt front, far model); T.lastJ: its surface, T.vee(y): how wide it is open"""
    S = T.S; V = T.soft(6); V9 = T.soft(22); V = V * S.arm[:, None] + V9 * (1 - S.arm[:, None]); y, az = S.y, S.az; tr = 1 - np.clip(S.arm, 0, 1); yb = T.belt + .75 if yb is None else yb; hem = T.HIP - 1.45 if hem is None else hem; nk = T.W0['neck'][1, 3]; top = nk + .18; ah = T.W0['shL'][1, 3] - 1.6
    e = ease + .08 * S.arm + tr * (.10 * np.exp(-((y - (yb + 2.6)) / 1.5) ** 2) + .20 * smooth(T.belt - .1, hem, y)); V = V + S.N * e[:, None]; H_ = np.zeros(len(V)); P = lambda path, w, h, lean=0: G_ridge(-y, az * .034, [(-a, b * .034, c) for a, b, c in path], w, h, lean, wrap=360 * .034)
    for k in 'LR':
        V = T.tube(V, k, 'arm', [(0, 0), (.08, .5), (.24, 1.20 * r), (.46, 1.20 * r), (.80, 1.10 * r), (1.0, 1.08 * r), (1.35, .98 * r), (1.75, .86 * r), (2.2, .82 * r)], sag=.10); H_ = np.maximum(H_, T.limbfolds(k, 'arm', SUIT, 1.0, folds, seed)); c = T.W0['sh' + k][:3, 3]; d = np.linalg.norm((V - c - [(.35 if k == 'L' else -.35), .55, 0]) / [1.15, 1.0, 1.2], axis=1); V = V + np.array([(.35 if k == 'L' else -.35), 1.0, 0]) * (pad * np.exp(-d ** 2))[:, None]
    for sg in (1, -1):                                                                     # drawn from the button to the sides, from the armpits down; the pockets
        for path, w, h, l in (([(yb + .05, 7 * sg, 1), (yb + .55, 34 * sg, .9), (yb + 1.3, 72 * sg, .2)], .62, .17, .3), ([(yb - .1, 9 * sg, 1), (yb - .35, 38 * sg, .8), (yb - .3, 78 * sg, .2)], .55, .14, -.3), ([(ah + .1, 74 * sg, .6), (ah - 1.3, 62 * sg, 1), (yb + .6, 40 * sg, .2)], .85, .18, .3), ([(ah + .2, 112 * sg, .6), (ah - 1.5, 132 * sg, 1), (yb + .3, 158 * sg, .3)], 1.0, .20, -.35), ([(yb - .1, 128 * sg, .8), (hem + .6, 118 * sg, .9), (hem, 112 * sg, 1)], .75, .16, 0)): H_ = np.maximum(H_, P(path, w, h * folds, l * sg) * tr)
    V = T.out(V, H_); x = np.abs(V[:, 0]); fr = np.abs(az) < 90; T.vee = lambda q: np.where(np.asarray(q) > yb, (np.asarray(q) - yb) * wide - .02, np.clip((yb - np.asarray(q)) * .42 - .10, -1, 9)); op = np.where(fr, x - T.vee(y), 1.0); keep = [np.where(S.arm > .5, 1.0, y - hem - .30 * smooth(20, 70, np.abs(az)) + .30), np.where(S.arm > .4, 1.0, top + .10 - y - .16 * smooth(60, 150, np.abs(az))), np.where(S.arm > .5, end - np.where(S.a['L'] > S.a['R'], S.at['L'], S.at['R']), 1.0)]
    j = T.cloth(V, name, keep + [op], rim=.12); T.lastJ = V; full = T.cloth(V, name, keep, rim=0); ax, fy = np.abs(full.V[:, 0]), full.V[:, 1]; fz = (full.V[:, 2] > 0) & (fy > yb - .3); far_ = T.painted(full, np.where(fz, (fy - yb) * wide * .74 - ax, -1.0), 'linen', -.05); ax, fy = np.abs(far_.V[:, 0]), far_.V[:, 1]; far_ = T.painted(far_, np.where((far_.V[:, 2] > 0) & (fy > yb - .3), np.minimum(.20 + (nk - .2 - fy) * .05 - ax, (fy - yb) * wide * .74 - ax), -1.0), 'tie', .0) if tie else far_
    U = T.soft(16) + S.N * .10; w_ = np.minimum(T.vee(y) + .30, 1.62); li = T.cloth(U, 'linen', [np.where(fr, w_ - x, -1.0), np.where(S.arm > .4, -1.0, nk + .22 - y), y - (T.belt - .5)], rim=0); T.lastL = U; far.sink(li, [j], .09); li.M = np.where(li.V[li.F][:, :, 1].mean(1) < yb - .05, mat('trousers'), li.M); return j, li, far_          # (below the button: the trousers' front)


SUIT = [([(.20, 120, .3), (.34, 60, 1), (.52, 10, .3)], .85, .24, .3), ([(.62, -60, .3), (.84, 10, 1), (1.02, 92, .8), (1.10, 150, .2)], .72, .26, .35), ([(1.30, -40, .3), (1.10, 40, 1), (1.04, 110, .5)], .66, .24, -.35), ([(1.34, 150, .3), (1.52, 210, 1), (1.72, 262, .3)], .72, .20, .3), ([(1.62, 20, .3), (1.76, 90, 1), (1.84, 150, .3)], .55, .16, .3)]


def revers(T, name='lapel', yb=None, w=1.12, gap=.10, over=()):
    """lapels with a notch, and the collar that runs on round the neck"""
    yb = T.belt + .75 if yb is None else yb; nk = T.W0['neck'][:3, 3]; y1 = nk[1] - .10; ms = []; n = 10
    for k in (1, -1):
        rows = []
        for i, t in enumerate(np.linspace(0, 1, n)):                                       # from the button up to the notch
            y = yb - .06 + (y1 - .94 - yb) * t; x0 = float(T.vee(y)) - .02; q = w * (np.clip(t / .16, 0, 1) ** .7 * .42 + .58 * t ** .9) ; rows.append([(max(.03, x0) * k, y), ((x0 + q * .55) * k, y + .10 * t), ((x0 + q) * k, y + .16 * t + (.06 if i == n - 1 else 0))])
        P = np.array([[(lambda a: a[0] + a[1] * (gap + g))(T.front(T.lastJ, y, x)) for (x, y), g in zip(r, (.06, .10, .04))] for r in rows]); v, f = grid(P); f = W.facing(v, f, np.array([0, yb + 1, -1.0])); m = Mesh(v, f, mat(name)); m.rim(.06); ms.append(m)
    # the collar: a height field seen from the middle of the chest, from the notch round the neck to the other notch
    G = W.Ground([Mesh(T.lastJ, T.S.F), Mesh(T.lastL, T.S.F)] + list(over)); c = np.array([0, nk[1] - 1.9, nk[2] - .25]); yn = nk[1] - .90; X = float(T.vee(yn)) - .12; Z = float(T.front(T.lastJ, yn, X + .3)[0][2] - nk[2])
    a = curve(np.array([(0, .84, -1.30), (1.02, .76, -.80), (1.36, .48, .10), (1.38, -.02, .95), (X, yn - nk[1], Z)], float), 11); b = curve(np.array([(0, .10, -2.0), (1.55, .16, -1.35), (2.10, .10, .10), (2.12, -.12, 1.15), (X + .84, yn - nk[1] + .34, Z)], float), 11)
    for k in (1, -1):
        D, R = [], []
        for t in (0, .5, 1):
            d = nrm((a + (b - a) * t) + nk - c) * [k, 1, 1]; D.append(d); R.append([(np.linalg.norm(h[0] - c) if (h := G.ray(c + x * 9, -x, 9)) else np.nan) for x in d])
        D, R = np.array(D), np.array(R); R = np.where(np.isnan(R), np.nanmean(R), R)
        for _ in range(3): e = np.pad(R, 1, 'edge'); R = np.maximum(R, (e[1:-1, :-2] + e[1:-1, 2:] + e[:-2, 1:-1] + e[2:, 1:-1]) / 4 - .02)
        P = c + D * (R + gap + np.array([.12, .12, .02])[:, None])[..., None]; V, F = grid(np.concatenate([[P[0] - D[0] * .22], P])); F = W.facing(V, F, np.repeat(c[None], len(F), 0)); m = Mesh(V, F, mat(name)); m.rim(.07); ms.append(m)
    o = join(ms); o.A['W'] = T.near(o.V, W.TRUNK + ('neck',)); return o


def necktie(T, name='tie', w=(.17, .40), y1=None, knot=.26, y0=None):
    """a tie: the knot between the points of the collar, the blade tucked into the jacket"""
    nk = T.W0['neck'][:3, 3]; y0 = nk[1] + .12 if y0 is None else y0; y1 = T.belt + .3 if y1 is None else y1; n = 8; P = []
    for t in np.linspace(0, 1, n): y = y0 - .22 + (y1 - y0 + .22) * t; q, nn = T.front(T.lastL, y, 0); b = w[0] + (w[1] - w[0]) * t ** .8; g = .10 + .05 * np.sin(t * 9); P.append([q + [-b, 0, g - .05], q + [-.02, .03, g + .07], q + [b, 0, g - .05]])
    v, f = grid(np.array(P)); f = W.facing(v, f, np.array([0, y1, -2.0])); m = Mesh(v, f, mat(name)); m.rim(.05); q, nn = T.front(T.lastL, y0, 0); c = q + [0, 0, .20]; k = knot; X = np.array([(-k, .20, 0), (k, .20, 0), (k * .55, -.26, .04), (-k * .55, -.26, .04), (-k * .75, .16, .16), (k * .75, .16, .16), (k * .35, -.22, .15), (-k * .35, -.22, .15)]) + c; F = np.array([(4, 7, 6), (4, 6, 5), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0)]); m = join([m, Mesh(X, W.facing(X, F, c - [0, 0, .5]), mat(name))]); m.A['W'] = T.near(m.V, ('spine', 'chest')); return m


def wear_suit(T, O, p, hem=None):
    """jacket with lapels, white shirt, tie (left out by those who wear none), wide pressed trousers, polished shoes"""
    at = T.armt(); j, li, far_ = suit(T, hem=hem); tr = slacks(T, folds=1.4); yb = T.belt + .75
    O.add('trousers', tr, 520, 360, 100); O.add('turnups', [turned(T, S, tr) for S in 'LR'], None, 130, 32); feet(T, O); O.add('jacket', j, 1350, 600, 190, far=far_, least=190); O.add('linen', li, 160, 70, 0); co = T.collar('linen', h=.56, points=.62); O.add('lapels', revers(T, yb=yb, over=[co]), None, 90, 0, on=('jacket', 'linen'), gap=.02); O.add('collar', co, None, 40, 24, on=('linen',), gap=.01)
    O.add('tie', necktie(T, y1=yb - .2), None, 20, 0, on=('linen',), gap=.01); O.add('cuffs', both(lambda S: T.cuff(S, t0=1.86, t1=1.99, r=.60, name='linen', link='gold')), None, 60, 0); q, n = T.front(T.lastJ, yb + 2.15, 1.72)
    w = nrm(np.cross([0, 1, 0], n)); V = np.array([(-.34, -.10, .02), (.34, -.10, .02), (.30, .16, .10), (.10, .42, .05), (-.06, .14, .13), (-.24, .34, .04), (-.32, .10, .08)]); V = q + V[:, :1] * w + V[:, 1:2] * np.array([0, 1, 0]) + V[:, 2:] * n; F = np.array([(0, 1, 2), (0, 2, 4), (2, 3, 4), (0, 4, 6), (4, 5, 6)]); m = Mesh(V, W.facing(V, F, q - n), mat('linen')); m.A['W'] = np.tile(T.w(chest=1), (len(V), 1)); O.small('pocket square', m, 5, on=('jacket',), gap=0, whole=True)
    O.small('buttons', T.buttons(T.lastJ, [yb - .02, yb - .80], .06, r=.13), on=('jacket',), gap=0, whole=True); hands(T, O)


def fedora(p, f=40, b=8, tall=1.02, brim=.86, name='hat', band='band', roll=-4, seed=2, dent=.24, n=26, up=(.10, .22, -.10)):
    """a felt hat: a crown with a crease along its top, pinched in front, a ribbon, a brim that turns up at the sides and behind and dips in front (up: side, back, front)"""
    R = p.ring = W.Ring(p, f, b, .05, roll, n); tall = max(tall, (W.height(p, R) + .06 + dent * .8) / 1.03); g = np.random.RandomState(seed); c, s = np.cos(R.az), np.sin(R.az); fr, bk = np.clip(c, 0, 1), np.clip(-c, 0, 1); pin = 1 - .16 * np.exp(-((np.abs(np.degrees(np.arctan2(s, c))) - 34) / 20) ** 2); J = lambda k: g.normal(0, k, n); out = []
    rows = [R.row(1, -.02, .0), R.row(1.0, .30, .03), R.row(.955 * pin ** .5, tall * .60, .02, jit=J(.015)), R.row(.86 * pin, tall * (.97 + .10 * fr), .0, jit=J(.02)), R.row(.74 * pin, tall * (1.02 + .10 * fr), .0)]; top = R.c + R.up * tall * 1.02; ridge_ = np.abs(s) ** .8; rows.append(R.c + R.up * (tall * (1.03 + .08 * fr) - dent * (1 - ridge_ * .75))[:, None] + s[:, None] * R.x * (R.R * .40)[:, None] + c[:, None] * R.fw * (R.R * .62)[:, None])
    out.append(W.built(p, rows, name, None, R.c + R.up * (tall * 1.03 - dent)))
    h = up[0] * np.abs(s) ** 2 + up[1] * bk ** 1.5 + up[2] * fr ** 1.5; w = brim * (1 + .10 * fr); rows = [R.row(1, .02, -.05), R.row(1, .06, w * .5) + R.up * (h * .35)[:, None], R.row(1, .06, w) + R.up * (h + J(.015))[:, None], R.row(1, .00, w + .02) + R.up * (h - .02)[:, None], R.row(1, -.05, w * .5) + R.up * (h * .35)[:, None], R.row(1, -.06, -.05)]; P = np.array(rows); V, F = grid(P, True); F = W.facing(V, F, np.tile(R.c + R.d * (R.R + w * .5)[:, None], (5, 1)).repeat(2, 0)); out.append((V, F, name))
    out.append(W.built(p, [R.row(1, .05, .02), R.row(1, .06, .07), R.row(1.0, .33, .07), R.row(1.0, .34, .02)], band)); return out


CHEVRON = lambda p, far=False: tache(x=.70, k=1.45, up=-.20, y=.0)(p, far)          # a thick one that hangs over the lip


def full(under=.10, thick=.24, chin=.26, k=8, line=((0, .52), (.2, .50), (.32, .42), (.42, .36), (.54, .36), (.585, .48), (.62, .80), (.64, 1.0), (.95, 1.08))): return dict(mask=dict(line=line, under=under), thick=thick, chin=chin, k=k)


SUITED = dict(rig=dict(shx=2.95, hipx=1.42, thigh=5.95, shin=5.75, spine=1.38, chest=3.45, neck=3.6, neckL=1.4, up=4.4, fore=4.1, hand=1.04), look=dict(torso=((-.25, .92, .96), (0, .90, .95), (.42, .88, .94), (.8, 1.04, 1.04), (1, 1.05, 1.02))), wear=wear_suit)
SUIT_COL = dict(jacket=0x423c46, lapel=0x534a56, linen=0xece5da, tie=0x7a2436, trousers=0x4c4448, sock=0x6a3044, button=0x1c1c26, **LEATHER)


person('gent', head=dict(base=man(muscle=.5, weight=.42), soft=4, size=4.35, faces=dict(faces=(2300, 720, 250), total=(4200, 1330, 400)),
        feat={'head/head-rectangular': .35, 'head/head-scale-horiz-decr': .4, 'eyebrows/eyebrows-trans-up': .6, 'nose/nose-scale-vert-incr': .5, 'nose/nose-scale-depth-incr': 1.25, 'nose/nose-hump-incr': .2, 'nose/nose-width1-decr': .5, 'nose/nose-width3-decr': .2, 'nose/nose-point-width-decr': .2, 'chin/chin-prominent-incr': .9, 'chin/chin-width-incr': .4, 'chin/chin-bones-incr': .6, 'chin/chin-height-incr': .3, 'cheek/cheek-bones-incr': .9, 'cheek/cheek-volume-decr': .6, 'mouth/mouth-scale-horiz-incr': .2, 'eyes/eye-bag-decr': .7},
        eye=eye(1.36, dx=.045, up=27, lo=17, tilt=5, bag=.25), ops=[level('brow', 'crown', 1.02, 1.02)],
        spec=dict(scalp=dict(pts=((0, 46), (16, 48), (32, 46), (46, 36), (55, 20), (62, 0), (72, -14), (82, -11), (88, 8), (98, 12), (108, 0), (118, -22), (150, -33), (180, -35)), vol=.18, edge=11, groove=.18), brow=brow([(-38, 41, 1.0, .95), (-14, 48, 1.15, 1.05), (17, 54, 1.0, 1.0), (45, 53, .7, .7), (70, 41, .2, .25)], .17, .13), lash=dict(size=.55, wing=.0, thick=.7), locks=lambda p: waves(p, part=-20, vol=1.18, seed=11, nape=1.25), cap=500, bound=[tache(x=.52, k=.36, up=.02)], stubble=1.0, blushk=.8, amp=dict(smile=1.4)), mien=dict(browUpR=.35, smileL=.30, smileR=.12, half=.14)),
    **SUITED, col=dict(skin=0xd9a98a, lip=0xb06a5c, hair=0x33221f, hair2=0x553a30, beard=0x33231f, brow=0x271a18, stubble=0x2c3448, **SUIT_COL), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------ two more in his jacket
def silver(p):
    """white waves combed back from a high forehead, darker underneath, curling at the nape"""
    return waves(p, part=26, vol=.86, seed=21, loose=False, nape=1.05)


person('elder', share='gent', head=dict(base=man(muscle=.5, weight=.55, age=OLD(.62)), soft=4, size=4.35, faces=dict(faces=(2300, 740, 250), total=(4200, 1330, 400)),
        feat={'head/head-rectangular': .3, 'head/head-square': .3, 'eyebrows/eyebrows-trans-up': .3, 'nose/nose-scale-vert-incr': .2, 'nose/nose-scale-depth-incr': .9, 'nose/nose-hump-incr': .7, 'nose/nose-point-width-incr': .7, 'nose/nose-volume-incr': .3, 'chin/chin-prominent-incr': .4, 'chin/chin-width-incr': .4, 'cheek/cheek-bones-incr': .7, 'cheek/cheek-volume-incr': .3, 'eyes/eye-bag-incr': .3, 'ears/ear-scale-incr': .7},
        eye=eye(1.32, dx=.045, up=25, lo=16, tilt=-3, bag=.7), ops=[level('brow', 'crown', 1.02, 1.0)],
        spec=dict(scalp=dict(pts=((0, 58), (14, 60), (28, 55), (42, 42), (54, 24), (62, 6), (72, -8), (82, -6), (88, 8), (98, 12), (108, 0), (118, -20), (150, -31), (180, -33)), vol=.16, edge=11, groove=.18), brow=brow([(-40, 38, 1.0, 1.1), (-15, 46, 1.25, 1.35), (16, 52, 1.2, 1.3), (45, 51, .95, 1.0), (72, 38, .35, .4)], .22, .20), lash=LASH_M, locks=silver, cap=500, beard=full(), bound=[tache(x=.80, k=1.12, up=.02, y=-.02)], blushk=1.35, amp=dict(smile=1.4)), mien=dict(smile=.40, squint=.12, browUp=.12)),
    **SUITED, col=dict(skin=0xdba88a, lip=0xb4685a, hair=0xd6d0ca, hair2=0xa9a19e, beard=0xdedad4, brow=0x5c5452, **{**SUIT_COL, 'jacket': 0x4a4246, 'lapel': 0x5c5254, 'tie': 0xa02434, 'trousers': 0x4c3a3c}), iris=dict(iris=0x4a3a28))

person('manHat', share='gent', head=dict(base=man(muscle=.45, weight=.40, age=OLD(.28)), soft=4, size=4.35, faces=dict(faces=(2200, 700, 240), total=(4100, 1270, 400)),
        feat={'head/head-oval': .5, 'head/head-scale-horiz-decr': .5, 'eyebrows/eyebrows-trans-up': .5, 'nose/nose-scale-vert-incr': .8, 'nose/nose-scale-depth-incr': 1.1, 'nose/nose-hump-incr': 1.1, 'nose/nose-point-down': .5, 'nose/nose-width1-decr': .3, 'chin/chin-prominent-decr': .1, 'chin/chin-width-decr': .5, 'chin/chin-height-incr': .3, 'cheek/cheek-bones-incr': .8, 'cheek/cheek-volume-decr': .8, 'ears/ear-scale-incr': .7},
        eye=eye(1.34, dx=.04, up=24, lo=18, tilt=0, bag=.7), ops=[level('brow', 'crown', 1.0, .98)],
        spec=dict(scalp=dict(pts=UNDER, vol=.14, edge=10, groove=.12), brow=brow([(-38, 41, 1.0, 1.0), (-14, 50, 1.2, 1.1), (17, 55, 1.05, 1.0), (45, 51, .8, .8), (70, 38, .25, .3)], .18, .15), lash=LASH_M, locks=lambda p: W.under(p, fedora(p), W.below(p, top=22, bottom=-14, n=6, w=.40, t=.26, lift=.20, flick=.22, seed=4) + W.fore(p, el=40, n=3, span=(-34, 24), w=.26, l=10)), bound=[CHEVRON], stubble=.8, blushk=.9, amp=dict(smile=1.4)), mien=dict(smile=.20, browUpL=.35)),
    **SUITED, col=dict(skin=0xd6a486, lip=0xae6858, hair=0x2c1f1e, hair2=0x43302a, beard=0x3a2a26, brow=0x2a1d1b, stubble=0x2c3448, hat=0x6a5a4e, band=0x3a2430, **{**SUIT_COL, 'jacket': 0x66564c, 'lapel': 0x786658, 'tie': 0xb0803a, 'trousers': 0x4a4244}), iris=dict(iris=0x44301c))


# ------------------------------------------------------------------------------------------------------------------ the ladies
def chignon(p, part=24, vol=1.0, bun=(179, -7, .82), r=1.10, curly=24, seed=5, dark=.30, roses=((97, 26, .60, .80), (113, 9, .62, .46), (-126, 14, .60, .62)), petal='petal', drops='drop', k=1.0, strands=1.0):
    """dark waves from a side parting, high over the forehead, swept back over the ears into a full knot of curls at the nape; roses behind the ear"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1; g = np.random.RandomState(seed); L, D = [], []; v = vol; ba, be, bl = bun; z = lambda a: a - 360 if a > 0 else a
    # over the forehead to her right: each wave rises, dips over the temple and runs back
    L.append(s.lock([(part, hl(part) + 1, .04), (part - 14, 54, .44 * v), (-12, 50, .60 * v), (-34, 38, .56 * v), (-53, 21, .40 * v), (-72, 6, .36 * v), (-98, -2, .38 * v), (-136, -7, .42)], .46, .34 * v, 13, 6, base=.6, tip=.5))
    L.append(s.lock([(part + 3, 60, .08), (0, 65, .54 * v), (-30, 59, .62 * v), (-58, 42, .50 * v), (-84, 23, .40 * v), (-114, 9, .40 * v), (-148, 0, .44)], .52, .36 * v, 12, 6, base=.6, tip=.5))
    L.append(s.lock([(part + 7, 70, .10), (-10, 77, .52 * v), (-54, 71, .54 * v), (-92, 48, .46 * v), (-121, 26, .42 * v), (-152, 9, .46)], .56, .36 * v, 11, 6, base=.6, tip=.5))
    L.append(s.lock([(part + 14, 80, .10), (-70, 86, .46 * v), (-128, 62, .46 * v), (-152, 38, .44 * v), (-170, 16, .44)], .58, .36 * v, 10, 6, base=.6, tip=.5))
    D.append(s.lock([(part - 2, hl(part) + 4, .10), (4, 57, .62 * v), (-22, 51, .74 * v), (-46, 34, .60 * v), (-66, 14, .46 * v), (-90, 3, .46 * v)], .17, .16, 11, 5, base=.6, tip=.1)); D.append(s.lock([(8, 73, .52 * v), (-40, 67, .66 * v), (-74, 44, .56 * v), (-104, 21, .48 * v), (-132, 8, .48)], .18, .16, 10, 5, base=.3, tip=.1))
    # on the other side down over the ear
    L.append(s.lock([(part + 4, hl(part) + 1, .04), (43, 49, .40 * v), (60, 36, .46 * v), (75, 20, .38 * v), (93, 9, .36 * v), (124, 0, .38 * v), (152, -6, .42)], .44, .32 * v, 12, 6, base=.6, tip=.5)); L.append(s.lock([(part + 8, 62, .10), (58, 61, .48 * v), (84, 44, .46 * v), (109, 25, .40 * v), (140, 8, .42)], .52, .34 * v, 11, 6, base=.6, tip=.5)); L.append(s.lock([(part + 14, 74, .10), (88, 73, .46 * v), (124, 50, .44 * v), (152, 24, .44)], .56, .34 * v, 9, 6, base=.6, tip=.5))
    D.append(s.lock([(part + 5, hl(part) + 6, .10), (52, 47, .56 * v), (68, 30, .56 * v), (84, 15, .46 * v), (108, 6, .46 * v)], .17, .16, 10, 5, base=.6, tip=.1))
    L.append(s.lock([(part + 34, 82, .16), (120, 80, .36 * v), (160, 62, .42 * v), (172, 38, .42 * v), (176, 16, .42)], .66, .36, 9, 6, base=.7, tip=.6)); L.append(s.lock([(60, 78, .10), (104, 66, .36 * v), (138, 44, .40 * v), (160, 20, .42)], .56, .34, 9, 6, base=.6, tip=.6))
    L.append(s.lock([(-176, 66, .20), (180, 40, .42 * v), (180, 14, .42)], .62, .34, 8, 6, base=.7, tip=.6)); L.append(s.lock([(162, 56, .20), (164, 32, .42 * v), (168, 10, .42)], .5, .32, 8, 6, base=.7, tip=.6)); L.append(s.lock([(-156, 58, .20), (-160, 32, .42 * v), (-166, 10, .42)], .5, .32, 8, 6, base=.7, tip=.6))
    for q in (1, -1):                                                                      # up from the nape
        for a in (128, 146, 164): L.append(s.lock([(q * a, hl(a) - 1, .02), (q * (a + 6), hl(a) + 11, .22), (q * (a + 12), -8, .34)], .36, .24, 7, 5, base=.6, tip=.5))
        if strands: D.append(s.lock([(q * 60, hl(60) + 9, .06), (q * 64, 14, .28), (q * 71, 0, .26), (q * 67, -14, .34), (q * 60, -26, .30), (q * 64, -36, .40), (q * 72, -39, .46)], .14 * strands, .12 * strands, 11, 5, base=.7, tip=.05))
    if strands: D.append(s.lock([(part - 5, hl(part) + 3, .06), (12, hl(12) + 1, .40), (2, 42, .42), (-3, 33, .24), (3, 27, .18), (9, 30, .20)], .13, .10, 10, 5, base=.7, tip=.05))
    c = s.at([ba], [be], [bl])[0]; out = ST.tag(L, 'hair') + ST.tag(D, 'hair2') + pile(c, r, curly, g, dark, .92); p.hair_pivot = (H.C + nrm(c - H.C) * 1.1).tolist()
    for az, el, up, sz in roses: q = s.at([az], [el], [up])[0]; out += ST.rose(q, sz, q - H.C + [0, .1, 0], petal)
    for sd in (1, -1): out += ST.earring(p, sd, kind=drops, k=k)
    return out


def neckline(T, bo, name='ruffle', r=.08, n=84):
    """a rolled edge that runs exactly along the upper hem of the bodice bo; the hem itself is pulled onto the same smooth line"""
    m = bo; to = {int(a): int(b) for a, b in m.borders()}; v = max(to, key=lambda q: m.V[q, 1]); L = [v]
    while (v := to.get(v)) is not None and v != L[0] and len(L) < 4000: L.append(v)
    P, N = m.V[L], m.N[L]; P, N = np.concatenate([P, P[:1]]), np.concatenate([N, N[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, s[-1], n + 1); X, M = [np.stack([np.interp(u, s, q[:, k]) for k in range(3)], 1)[:-1] for q in (P, N)]
    for _ in range(3): X, M = [(np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4 for q in (X, M)]                    # (no kinks where the hem has a stray corner)
    X, M = [np.concatenate([q, q[:1]]) for q in (X, M)]; m.V[L] = np.stack([np.interp(s[:-1], u, X[:, k]) for k in range(3)], 1); v, f = tube(X + M * r * .2 + [0, .03, 0], M, np.full(n + 1, r), np.full(n + 1, r), 5, close=False); return Mesh(v, f, mat(name), W=T.near(v, ('chest', 'spine', 'clavL', 'clavR')))


def frill(T, S, name='ruffle', t0=.17, t1=.58, r=.80, out=.40, waves_=6, seed=0):
    """a soft frill round the upper arm, gathered above, falling in deep waves; a second, shorter one over it"""
    M = T.W0['sh' + S]; L = T.rig.p['up']; k = 1 if S == 'L' else -1; I = T.rig.idx; ms = []; n = waves_ * 4 + 2
    for l, (e, o, g0) in enumerate(((t1, out, 0), (t0 + (t1 - t0) * .62, out * .92, .10))):
        g = np.random.RandomState(seed + l * 5 + (S == 'R') * 3); a = np.linspace(0, 2 * np.pi, n, endpoint=False); w = np.sin(a * waves_ + g.normal(0, .25, n) + l * 1.9); amp = 1 + .35 * np.sin(a * 2 + l); P = []
        for t, q, z in ((t0 + .03, r - .14 + g0, 0), (t0 - .035, r + .02 + g0, .02), (t0 + .01, r + .14 + g0, .05), (t0 + (e - t0) * .5, r + o * .62 + g0, .13), (e, r + o + g0, .15)): u = (t - t0) / (e - t0); ins = lambda x: 1 - .34 * max(0, -np.cos(x)) ** 1.5 * (1 - .5 * max(0, u)); P.append([(np.cos(x) * (q + w[j] * z * amp[j]) * k * ins(x), -(t + .07 * np.cos(x) * max(0, u) + .010 * w[j] * max(0, u)) * L, np.sin(x) * (q + w[j] * z * amp[j]) * ins(x)) for j, x in enumerate(a)])          # (ins: on the side of the body it lies close, or it would come out of her chest)
        V, F = grid(np.array(P), True, flip=k < 0); W_ = np.zeros((len(V), len(T.rig.names))); W_[:, I['sh' + S]] = .75; W_[:, I['shH' + S]] = .25; ms.append(Mesh(V @ M[:3, :3].T + M[:3, 3], F, mat(name), W=W_))
    return join(ms)


def wear_gown(T, O, p, long=2.5):
    """a gown off the shoulders: a heart-shaped bodice with a rolled edge, frills round the arms, a sash, a long skirt that falls in deep folds; strapped shoes, a fine chain"""
    y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; at = T.armt(); ank = T.W0['ankleL'][1, 3]; bo = T.bodice(low=T.belt - .35); hips = T.skin([T.HIP + 1.4 - y, .4 - np.where(at > 0, 1, 0)])
    sk = T.hang([hips], 'dress', T.belt + .05, ank + long, 0, 360, cols=54, rows=24, wrap=True, folds=((6, .55), (38, .95), (63, .38), (104, .8), (139, .5), (178, 1.0), (207, .42), (251, .85), (287, .4), (322, .9)), depth=.78, width=1.35, flare=1.25, cen=(0, 0), seed=23, gap=.12); shoes = [pump(T, S, foot='skin') for S in 'LR']; legs = stockings(T, ank + long + 2.0, shoes, 'skin')
    ne = neckline(T, bo); O.add('bodice', bo, 620, 210, 64); O.add('neckline', ne, None, 60, 0); O.add('skirt', sk, 820, 380, 130); O.add('sash', T.sash([bo, sk], 'ruffle', T.belt + .02, .80, gap=.10), None, 60, 24, on=('bodice', 'skirt')); O.add('frill', [frill(T, S) for S in 'LR'], None, 180, 56); O.small('chain', T.necklace()); O.add('shoes', shoes, None, 170, 56)
    O.add('skin', T.hide(T.skin([nk + .45 - y, np.where(at > .3, 1.0, y - (T.W0['shL'][1, 3] - 2.6))]), [bo], .45, tuck=.15, rings=2), 1700, 520, 170); O.add('legs', legs, 260, 100, 30)


GOWN = dict(rig=dict(shx=2.35, up=3.95, fore=3.7, hipx=1.45, thigh=5.75, shin=5.55, hand=.88), look=dict(torso=((-.25, .96, .98), (0, .95, .97), (.42, .78, .85), (.75, .95, 1), (1, .95, .95))), wear=wear_gown)
GOWN_COL = dict(dress=0x7c1c34, ruffle=0x8e2442, shoe=(0x6e1a28, .34, 0, 'hard'), sole=(0x2a2020, .55, 0, 'hard'), welt=(0x4a1620, .5, 0, 'hard'))

person('lady', head=dict(base=woman(), soft=8, size=4.35, faces=dict(faces=(2100, 700, 240), locks=(.72, .30, .12), total=(4300, 1720, 420)),
        feat={'head/head-invertedtriangular': .5, 'head/head-oval': .3, 'eyebrows/eyebrows-trans-up': 1.6, 'eyes/eye-bag-decr': 1, 'nose/nose-scale-vert-decr': .5, 'nose/nose-point-up': .4, 'nose/nose-base-up': .1, 'nose/nose-scale-horiz-decr': .1, 'nose/nose-point-width-incr': .9, 'nose/nose-scale-depth-decr': .5, 'nose/nose-curve-concave': .3, 'nose/nose-flaring-decr': .5, 'cheek/cheek-volume-incr': .8, 'cheek/cheek-trans-up': .3, 'chin/chin-width-decr': .8, 'chin/chin-height-decr': .5, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .4, 'mouth/mouth-angles-up': 1.0, 'mouth/mouth-scale-horiz-incr': .5, 'ears/ear-scale-decr': .4},
        eye=dict(bag=0, k=1.58, dx=.055, dy=-.01, dz=.03, up=35, lo=23, inn=44, out=50, tilt=5, apexU=.1), ops=[level('brow', 'crown', 1.08, 1.05), squash('subnasale', 'nasion', .84), grow('nosetip', (.2, .16, .25), (1.2, 1.15, 1.0))],
        spec=dict(scalp=dict(pts=((0, 43), (25, 41), (42, 34), (54, 22), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.2, edge=10, groove=.2), brow=brow([(-33, 44, .85, .85), (-13, 52, 1.0, 1.0), (15, 58.5, 1.0, .95), (43, 57, .7, .7), (69, 44, .18, .2)], .15, .11), lash=LASH_W, locks=chignon, blushk=2.1, amp=dict(smile=1.45, ee=1.15)), mien=dict(smile=.4, browUpL=.15)),
    **GOWN, col=dict(skin=0xe0b095, lip=0xbe3c42, hair=0x2f1d1b, hair2=0x55342a, brow=0x2a1a18, petal=0xb41c30, **GOWN_COL), iris=dict(iris=0x2c1a10))


def straw(p, f=44, b=14, tall=.86, brim=1.75, name='hat', band='ribbon', roll=-7, seed=6, n=26, flowers=((62, .62, 'petal'), (84, .46, 'petal'), (44, .40, 'petal'))):
    """a wide straw hat: a low round crown, a ribbon with flowers, a brim that dips and lifts in slow waves"""
    R = p.ring = W.Ring(p, f, b, .06, roll, n); tall = max(tall, W.height(p, R) + .12); g = np.random.RandomState(seed); c = np.cos(R.az); J = lambda k: g.normal(0, k, n); out = [W.built(p, [R.row(1, -.02, .0), R.row(1.0, .34, .03), R.row(.97, tall * .66, .03, jit=J(.012)), R.row(.78, tall * .93, .0, jit=J(.015)), R.row(.42, tall * 1.02, .0)], name, None, R.c + R.up * tall * 1.04)]
    w = brim * (1 + .06 * np.sin(R.az * 3 + 1)); h = .20 * np.sin(R.az * 2 + .6) + .10 * np.sin(R.az * 3 + 2.0) - .16 - .10 * c; ro = lambda y, k, d=0: R.row(1, y, w * k + d) + R.up * (h * k ** 1.6)[:, None]; rows = [ro(.02, 0, -.05), ro(.05, .42), ro(.04, .75), ro(.04, 1), ro(-.02, 1, .02), ro(-.04, .75), ro(-.05, .42), ro(-.07, 0, -.05)]; V, F = grid(np.array(rows), True); F = W.facing(V, F, np.tile(R.c + R.d * (R.R + w * .55)[:, None], (7, 1)).repeat(2, 0)); out.append((V, F, name))
    out.append(W.built(p, [R.row(1, .06, .02), R.row(1, .07, .08), R.row(1.0, .36, .09), R.row(1.0, .37, .02)], band))
    for a, sz, m in flowers: a = np.radians(a); d = np.sin(a) * R.x + np.cos(a) * R.fw; k = R.R[int(round(a / (2 * np.pi) * n)) % n]; q = R.c + d * (k + .20) + R.up * .26; out += ST.rose(q, sz, d + R.up * .55, m)
    return out


def bob(p, part=-18, seed=8, vol=1.0, dark=.35):
    """chestnut waves down to the jaw, under a hat"""
    s = p.sc; g = np.random.RandomState(seed); L, D = [], []; j = lambda k: float(g.normal(0, k)); hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1
    for q in (1, -1):
        for i, a in enumerate((58, 72, 88, 106, 124, 142, 160, 176)):                      # from under the hat's edge, out over the ear, in at the jaw, a flick at the end
            e = 34 - abs(a - 60) * .10; b = -20 - 7 * smooth(60, 110, np.array(float(a))); o = .52 if a < 130 else .42; (D if g.rand() < dark else L).append(s.lock([(q * a, e, .06), (q * (a + 3 + j(2)), 18, .34 * vol), (q * (a + 1), 2, (o + .06) * vol), (q * (a - 4 + j(2)), -13, o * vol), (q * (a - 1), b, (o - .10) * vol), (q * (a + 8), b - 8, (o + .10 + j(.05)) * vol)], .36, .26, 11, 6, base=.6, tip=.12))
    for a0, a1 in ((part, 30), (part - 6, -44)): L.append(s.lock([(a0, hl(a0) + 3, .06), ((a0 + a1) / 2, 41, .30), (a1, 31, .32), (a1 * 1.45, 15, .34), (a1 * 1.62, -2, .40)], .34, .22, 10, 6, base=.6, tip=.2))
    return ST.tag(L, 'hair') + ST.tag(D, 'hair2')


person('ladyHat', share='lady', head=dict(base=woman(age=OLD(.22)), soft=7, size=4.35, faces=dict(faces=(2000, 660, 232), locks=(.70, .32, .12), total=(4200, 1700, 410)),
        feat={'head/head-oval': .6, 'head/head-scale-horiz-decr': .3, 'eyebrows/eyebrows-trans-up': 1.8, 'eyes/eye-bag-decr': .6, 'nose/nose-scale-vert-incr': .3, 'nose/nose-point-up': .3, 'nose/nose-hump-incr': .4, 'nose/nose-scale-depth-incr': .5, 'nose/nose-width1-decr': .4, 'nose/nose-flaring-decr': .4, 'cheek/cheek-bones-incr': 1.0, 'cheek/cheek-volume-decr': .3, 'chin/chin-width-decr': .7, 'chin/chin-prominent-incr': .3, 'chin/chin-height-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-upperlip-volume-incr': .2, 'mouth/mouth-angles-up': .6, 'ears/ear-scale-decr': .3},
        eye=dict(bag=0, k=1.48, dx=.055, dy=-.01, dz=.03, up=32, lo=20, inn=44, out=52, tilt=7, apexU=.1), ops=[level('brow', 'crown', 1.05, 1.02), squash('subnasale', 'nasion', .94), grow('nosetip', (.2, .16, .25), (1.1, 1.1, 1.0))],
        spec=dict(scalp=dict(pts=((0, 47), (25, 45), (42, 37), (54, 23), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.18, edge=10, groove=.2), brow=brow([(-33, 44, .7, .7), (-13, 54, .85, .85), (15, 61, .8, .8), (43, 57, .55, .55), (69, 42, .15, .18)], .11, .08), lash=LASH_W, blushk=1.6, amp=dict(smile=1.4, ee=1.1), locks=lambda p: W.under(p, straw(p), bob(p)) + [x for k in (1, -1) for x in ST.earring(p, k, 'pearl', 'stud', 1.5)]), mien=dict(smile=.30, browUp=.15, half=.12)),
    **GOWN, col=dict(skin=0xe2b69c, lip=0xb8424a, hair=0x6a3322, hair2=0x8a4a30, brow=0x5a2c20, hat=(0xd8b878, .9, 0, 'cloth'), ribbon=0xb85a72, petal=0xc8647e, **{**GOWN_COL, 'dress': 0xd0cdcc, 'ruffle': 0xdedad8, 'shoe': (0x7a4a34, .4, 0, 'hard')}), iris=dict(iris=0x3c5a3a))


# ------------------------------------------------------------------------------------------------------------------ the young man: the tray man's clothes without the apron
def quiff(p):
    """short at the sides, long on top, pushed up from the forehead with the fingers"""
    s = p.sc; g = np.random.RandomState(14); hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1; L, D = [], []; j = lambda k: float(g.normal(0, k))
    for i, (a, w) in enumerate(((36, .40), (20, .42), (3, .44), (-14, .42), (-31, .40), (-46, .34))): (D if i in (1, 4) else L).append(s.lock([(a, hl(a) - 1, .02), (a - 3 + j(3), hl(a) + 8, .46), (a * 1.1 - 8 + j(4), 66, .62), (a * 1.5 - 20 + j(8), 80, .50), (a * 2.1 - 50 + j(8), 78, .34)], w, .34, 9, 6, base=.8, tip=.15))
    for i, a in enumerate(range(-160, 200, 40)): (D if i % 3 == 1 else L).append(s.lock([(a * .5, 84, .10), (a * .8 + j(6), 70, .42), (a + j(5), 52 + j(3), .42), (a * 1.03 + j(5), 38, .30), (a * 1.05, 30, .30 + abs(j(.05)))], .46, .32, 8, 6, base=.8, tip=.18))
    for i, a in enumerate(range(70, 300, 21)): b = a if a < 180 else a - 360; e = 2 if 105 < a < 255 else 16; (D if i % 4 == 2 else L).append(s.lock([(b, 48, .08), (b + j(4), 32, .26), (b + j(4), 14, .20), (b + 3 * np.sign(b), e - 12, .10)], .38, .22, 7, 5, base=.8, tip=.25))
    D.append(s.lock([(14, hl(14), .06), (8, 44, .36), (-2, 36, .30), (-6, 30, .16)], .14, .11, 8, 5, base=.7, tip=.05)); return ST.tag(L, 'hair') + ST.tag(D, 'hair2')


person('youth', share='waiterT', off=('apron', 'string', 'bow'), head=dict(base=man(muscle=.4, weight=.32, age=(('young', .92), ('child', .08))), soft=4, size=4.35, faces=dict(faces=(2200, 700, 250), total=(4100, 1330, 410)),
        feat={'head/head-oval': .4, 'head/head-scale-horiz-decr': .2, 'eyebrows/eyebrows-trans-up': .8, 'nose/nose-scale-depth-incr': .6, 'nose/nose-hump-incr': .2, 'nose/nose-point-up': .3, 'nose/nose-point-width-incr': .4, 'mouth/mouth-scale-horiz-incr': .6, 'mouth/mouth-lowerlip-volume-incr': .4, 'chin/chin-prominent-incr': .5, 'chin/chin-width-incr': .1, 'chin/chin-bones-incr': .3, 'cheek/cheek-bones-incr': .5, 'ears/ear-scale-incr': .4, 'ears/ear-wing-incr': .3, 'eyes/eye-bag-decr': 1},
        eye=eye(1.46, dx=.045, up=31, lo=20, tilt=3, bag=.1), ops=[level('brow', 'crown', 1.02, 1.0)],
        spec=dict(scalp=dict(pts=((0, 46), (16, 47), (32, 45), (46, 36), (55, 21), (62, 4), (72, -4), (82, -4), (88, 8), (98, 12), (108, 2), (118, -18), (150, -28), (180, -30)), vol=.18, edge=12, groove=.15), brow=brow([(-36, 41, 1.0, .95), (-13, 49, 1.15, 1.05), (16, 55, 1.05, 1.0), (45, 53, .75, .75), (69, 41, .2, .25)], .17, .13), lash=dict(size=.5, wing=.0, thick=.7), locks=quiff, blushk=1.2, stubble=.12, amp=dict(smile=1.5)), mien=dict(smile=.35, browUpL=.25)),
    rig=CAST['waiterT']['rig'], look=CAST['waiterT']['look'], wear=wear_tray,
    col=dict(CAST['waiterT']['col'], skin=0xddae90, lip=0xb8705f, hair=0x3a2620, hair2=0x5c3c2e, brow=0x2c1c18, stubble=0x3a4252, vest=0x5e3a4c, trousers=0x5a5054, shirt=0xe8e1d6), iris=dict(iris=0x46301c))


# ------------------------------------------------------------------------------------------------------------------ the round uncle
def napkin(T, V, name='napkin', y0=None, long=3.6, w=((0, .26), (.10, .85), (.34, 1.42), (.75, 1.62), (1, 1.60)), rows=9, cols=9, gap=.10, seed=3):
    """a napkin tucked into the collar: it fans out over the chest in folds"""
    nk = T.W0['neck'][1, 3]; y0 = nk + .02 if y0 is None else y0; g = np.random.RandomState(seed); u = np.linspace(-1, 1, cols); P = []; ph = g.rand() * 3
    for t in np.linspace(0, 1, rows):
        b = np.interp(t, [a for a, _ in w], [a for _, a in w]); r = []
        for x in u: y = y0 - long * t - .38 * t * abs(x) ** 1.5 + .10 * np.sin(x * 5 + ph) * t; q, n = T.front(V, y, float(x * b)); f = .15 * t ** .6 * (np.cos(x * 7.5 + ph) + .4 * np.sin(x * 13)); r.append(q + n * (gap + max(-.04, f)))
        P.append(r)
    v, f = grid(np.array(P)); f = W.facing(v, f, np.array([0, y0 - long / 2, -2.0])); m = Mesh(v, f, mat(name)); m.rim(.06); m.A['W'] = T.near(m.V, ('spine', 'chest', 'neck')); return m


def wear_uncle(T, O, p):
    """shirt with rolled sleeves over a great belly, waistcoat with a watch chain, wide trousers, a napkin in his collar"""
    at = T.armt(); sh = T.shirt('rolled', blouse=.10, heavy=True, end=.72, folds=1.2, seed=37, arm=((0, 0), (.10, .6), (.28, 1.34), (.46, 1.34), (.62, 1.18), (2.2, 1.1))); V = T.last; ve = T.waistcoat(over=V, vneck=3.0); vV = T.lastV; one = T.onecloth(sh, T.vestF, 'vest'); sh = T.under(sh, T.vestF)
    tr = slacks(T, prof=((0, 0), (.12, 1.3), (.3, 1.84), (.6, 1.78), (.88, 1.72), (1.02, 1.54), (1.14, 1.46), (1.45, 1.42), (1.75, 1.44), (2.0, 1.44), (2.3, 1.44)), folds=1.7, seed=9); O.add('trousers', tr, 560, 360, 110); O.add('turnups', [turned(T, S, tr) for S in 'LR'], None, 130, 34); feet(T, O, W_=1.26, L=1.28)
    O.add('shirt', sh, 760, 330, 150, far=one, least=130); O.add('rolls', both(lambda S: CH.cuffs(T, S, t0=.56, t1=.98, R=1.20, name='shirt')), None, 150, 44); O.add('vest', ve, 460, 190, 0); O.add('collar', T.collar('shirt', points=.62, spread=.6), None, 40, 24, on=('shirt', 'vest'), gap=.01); O.add('napkin', napkin(T, np.maximum(vV, V) if False else vV), None, 60, 22, on=('shirt', 'vest'), gap=.05)
    O.small('buttons', T.buttons(vV, [T.belt + .10 + .66 * i for i in range(3)], r=.12), on=('vest',), gap=0, whole=True); b = T.belt + .42; X, N = [], []
    for t in np.linspace(0, 1, 9): q, n = T.front(vV, b + .30 * t - 1.0 * np.sin(np.pi * t) * .55, .05 + 1.55 * t); X.append(q + n * .06); N.append(n)
    v, f = tube(np.array(X), np.array(N), np.full(9, .055), np.full(9, .05), 4); O.small('chain', Mesh(v, f, mat('gold'), W=T.near(v, ('spine', 'chest', 'hips'))), 24, on=('vest',), gap=.01, whole=True); O.add('arms', T.skin([np.where(at > .76, at - .94, -1)]), 1250, 420, 150)


person('uncle', head=dict(base=man(muscle=.55, weight=1.0, age=OLD(.5)), soft=5, size=4.35, faces=dict(faces=(2200, 700, 250), total=(4000, 1270, 410)),
        feat={'head/head-round': .5, 'head/head-square': .3, 'head/head-fat-incr': 1.0, 'stomach/stomach-pregnant-incr': .6, 'eyebrows/eyebrows-trans-up': .5, 'nose/nose-volume-incr': 1.2, 'nose/nose-scale-horiz-incr': .9, 'nose/nose-point-width-incr': 1.1, 'nose/nose-scale-depth-incr': .5, 'nose/nose-point-down': .2, 'cheek/cheek-volume-incr': 1.0, 'chin/chin-width-incr': .9, 'neck/neck-double-incr': 1.0, 'neck/neck-scale-horiz-incr': .8, 'eyes/eye-bag-incr': .5, 'ears/ear-scale-incr': .8},
        eye=eye(1.26, dx=.05, up=23, lo=17, tilt=-4, bag=.8), ops=[level('brow', 'crown', .98, .98), grow('nosetip', (.34, .28, .38), (1.35, 1.25, 1.12), (0, 0, .03))],
        spec=dict(scalp=dict(pts=UNDER, vol=.13, edge=12, groove=.15), brow=brow([(-38, 39, 1.0, 1.0), (-15, 46.5, 1.25, 1.2), (16, 52, 1.2, 1.2), (45, 49, .9, .9), (71, 36, .3, .35)], .22, .19), lash=LASH_M, bound=[tache(x=.92, k=1.35, up=-.06)], blushk=2.2, stubble=.45, amp=dict(smile=1.4), locks=lambda p: W.under(p, W.flatcap(p, 46, 12), W.below(p, 24, -12, az=(97, 180), n=5, w=.30, t=.13, lift=.09, seed=9))), mien=dict(smile=.40, squint=.15, browUpR=.25)),
    rig=dict(shx=3.1, hipx=1.7, thigh=5.3, shin=5.1, neckL=1.05, up=4.15, fore=3.85, belly=(0, .5, 2.4)), look=dict(torso=((-.25, 1.22, 1.2), (0, 1.30, 1.3), (.35, 1.32, 1.42), (.7, 1.14, 1.2), (1, 1.0, 1.0)), arm=1.08, fore=1.22), wear=wear_uncle,
    col=dict(skin=0xdba588, lip=0xb46456, hair=0x9a928c, hair2=0x7c7470, beard=0xb4ada6, brow=0x6a605a, stubble=0x8c90a0, shirt=0xd6dade, vest=0x6c5a36, trousers=0x6a5c5e, napkin=0xf0eae0, hat=0x5c5446, button=0x3a2e24, sock=0x7a2a30, **LEATHER), iris=dict(iris=0x3c5260))


# ------------------------------------------------------------------------------------------------------------------ the grandmother
def spectacles(p, name='steel', k=1.16, far=False, n=8):
    """round spectacles: two rings, a bridge over the nose, temples to the ears"""
    from rig import Ry as ry; out = []; C_ = []; n = n if far else 16
    for e in p.h.eyes:
        r = e['r'] * k; sg = np.sign(e['pos'][0]); c = np.asarray(e['pos'], float) + [.05 * sg, -.05, e['r'] * 1.22]; B = ry(e['yaw'] * .55); a = np.linspace(0, 2 * np.pi, n + 1); d = np.stack([np.cos(a), np.sin(a), 0 * a], 1) @ B.T; C_.append((c, r, sg))
        if far: V = np.concatenate([c + d[:-1] * r, c + d[:-1] * (r - .11)]); F = [t for i in range(n) for t in ((i, (i + 1) % n, n + (i + 1) % n), (i, n + (i + 1) % n, n + i))]; out.append((V, np.array(F), name))
        else: out.append((*tube(c + d * r, d, np.full(n + 1, .045), np.full(n + 1, .045), 4, close=False), name)); q = p.v0[np.where(H.masks()['ear'] & (p.v0[:, 0] * sg > 0))[0]]; t = q[q[:, 1].argmax()]; X = np.array([c + [r * sg, .12, 0], (c + [r * sg, .12, 0] + t) / 2 + [.14 * sg, .06, 0], t + [.10 * sg, -.10, .05]]); out.append((*tube(X, np.tile([sg, 0, 0], (3, 1)), np.full(3, .05), np.full(3, .035), 4), name))
    (a, ra, sa), (b, rb, sb) = C_; X = np.array([a - [ra * sa, -.05, 0], (a + b) / 2 + [0, .14, .10], b - [rb * sb, -.05, 0]]); out.append((*tube(X, np.tile([0, .3, 1], (3, 1)), np.full(3, .045), np.full(3, .045), 3 if far else 4), name)); return out


def silverbun(p):
    p.farhat = spectacles(p, far=True); p.midbits = {'steel': spectacles(p, far=True, n=11)}; return updo(p, bun=(180, 50, .46), r=.80, vol=.82, flowers=(), curly=15, strands=.75, seed=12, dark=.45) + spectacles(p) + [x for k in (1, -1) for x in ST.earring(p, k, 'pearl', 'stud', 1.4)]


def drape(P, ground, gap=.14, slack=.30, it=26, pull=.35, hold=(), closed=False):
    """a sheet of points (rows, columns) settles on what is worn under it: it evens itself out, stays outside, falls against it. hold: rows that keep their place"""
    P = np.array(P, float); r, n = P.shape[:2]; P0 = P.copy()
    for k in range(it):
        e = np.pad(P, ((1, 1), (1, 1), (0, 0)), 'edge'); m = (e[1:-1, :-2] + e[1:-1, 2:] + e[:-2, 1:-1] + e[2:, 1:-1]) / 4; w = .45 if k < it - 4 else .15; edge = np.zeros((r, n), bool); edge[0] = edge[-1] = True; edge[:, 0] = edge[:, -1] = True; P = P + (m - P) * np.where(edge, w * .25, w)[..., None]
        for q in hold: P[q] = P0[q] * .6 + P[q] * .4
        for a in range(r):
            for b in range(n):
                q, o = ground.near(P[a, b]); d = (P[a, b] - q) @ o; P[a, b] += o * ((gap - d) if d < gap else -(d - gap - slack) * pull if d > gap + slack else 0)
    return P


def shawl(T, over, name='shawl', gap=.15, seed=5, n=17):
    """a knitted shawl round the shoulders: a point in the back, over the arms, its ends crossed on the breast, a zigzag edge"""
    nk = T.W0['neck'][:3, 3]; ground = W.Ground(list(over)); g = np.random.RandomState(seed); s = T.W0['shL'][:3, 3] - nk; e = T.W0['elL'][:3, 3] - nk; u = nrm(e - s); o = np.array([-u[1], u[0], 0]); arm = lambda t, up, z: s + (e - s) * t + o * up + [0, 0, z]
    a = curve(np.array([(0, .60, -1.35), (1.15, .52, -.85), (1.45, .24, .10), (1.12, -.70, 1.20), (-.10, -2.10, 1.95)], float), n); b = curve(np.array([(0, -4.7, -2.3), (1.7, -3.7, -2.35), tuple(arm(.40, -.35, -1.2)), tuple(arm(.52, 1.02, 0)), tuple(arm(.40, -.35, 1.25)), (2.0, -3.6, 2.0), (-.55, -4.1, 2.45)], float), n)
    X = []
    for t in (0, .20, .42, .64, .84, 1):
        h = a + (b - a) * t + [0, .55 * np.sin(np.pi * t), 0] * np.ones((n, 1)); X.append(np.concatenate([h[:0:-1] * [-1, 1, 1], h]))
    P = drape(np.array(X) + nk, ground, gap, hold=()); m_ = 2 * n - 1; f = np.sin(np.arange(m_) * 1.35 + g.normal(0, .35, m_)); q = np.zeros_like(P)
    for i in range(len(P)):
        for c in range(m_): q[i, c] = ground.near(P[i, c])[1]
    P = P + q * (np.array([.02, .05, .08, .10, .11, .10])[:, None] * (f + 1))[..., None]; over_ = smooth(n * .55, n - 1.0, np.arange(m_) - (n - 1.0)); P = P + q * (.13 * over_)[None, :, None]; P[-1] += (P[-1] - P[-2]) * (.16 * np.where(np.arange(m_) % 2, 1, -1))[:, None]      # folds, the end that lies on top, the zigzag
    V, F = grid(np.concatenate([[P[0] - q[0] * .22 - [0, .04, 0]], P])); F = W.facing(V, F, np.repeat((nk - [0, 1.9, .15])[None], len(F), 0)); m = Mesh(V, F, mat(name)); G_ = T.near(V, W.TRUNK + ('neck', 'shL', 'shR', 'shHL', 'shHR')).reshape(len(P) + 1, m_, -1)
    for _ in range(3): x = np.pad(G_, ((1, 1), (1, 1), (0, 0)), 'edge'); G_ = G_ * .5 + (x[1:-1, :-2] + x[1:-1, 2:] + x[:-2, 1:-1] + x[2:, 1:-1]) / 8
    m.A['W'] = G_.reshape(len(V), -1); m.rim(.08); return m


def wear_nonna(T, O, p, long=2.2):
    """a dark dress with long sleeves and a lace collar, a knitted shawl, a long skirt, thick stockings, stout shoes"""
    y = T.P[:, 1]; at = T.armt(); ank = T.W0['ankleL'][1, 3]; sh = T.shirt('long', blouse=.12, heavy=True, name='dress', folds=1.1, seed=51, length=T.belt - .1); V = T.last; hips = T.skin([T.HIP + 1.4 - y, .4 - np.where(at > 0, 1, 0)])
    sk = T.hang([hips, sh], 'dress', T.belt + .10, ank + long, 0, 360, cols=48, rows=20, wrap=True, folds=[(a, .7 + .4 * (i % 2)) for i, a in enumerate(range(10, 360, 45))], depth=.9, width=1.25, flare=.95, cen=(0, 0), seed=27, gap=.12); shoes = [pump(T, S, W_=1.04, heel=.34, strap=True) for S in 'LR']
    O.add('dress', sh, 900, 380, 110); O.add('skirt', sk, 760, 340, 120); O.add('sash', T.sash([sh, sk], 'dress', T.belt + .05, .70, gap=.08), None, 50, 22, on=('dress', 'skirt')); O.add('shawl', shawl(T, [sh, sk]), None, 220, 96, on=('dress',), gap=.05, least=86); O.add('collar', T.collar('linen', h=.42, points=.50, spread=.7), None, 40, 22, on=('dress', 'shawl'), gap=.02)
    q, n = T.front(V, T.W0['neck'][1, 3] - .10, 0); d = T.disc(q + n * .16, n, .20, .10, 7, 'gold'); d.A['W'] = np.tile(T.w(chest=.6, neck=.4), (len(d.V), 1)); O.small('brooch', d, 8, on=('dress', 'collar'), gap=.02, whole=True); O.add('shoes', shoes, None, 170, 56); O.add('legs', stockings(T, ank + long + 2.0, shoes), 260, 100, 28); hands(T, O)


person('nonna', head=dict(base=woman(age=OLD(.80), weight=.8), soft=6, size=4.3, faces=dict(faces=(2200, 700, 250), locks=(.70, .34, .14), total=(4200, 1720, 420)),
        feat={'head/head-round': .6, 'head/head-fat-incr': .4, 'eyebrows/eyebrows-trans-up': 1.2, 'eyes/eye-bag-incr': .3, 'nose/nose-scale-vert-decr': .2, 'nose/nose-volume-incr': .5, 'nose/nose-point-width-incr': 1.0, 'nose/nose-point-down': .2, 'nose/nose-scale-depth-incr': .3, 'cheek/cheek-volume-incr': .9, 'cheek/cheek-bones-incr': .4, 'chin/chin-prominent-incr': .5, 'chin/chin-height-decr': .2, 'mouth/mouth-angles-up': .9, 'neck/neck-double-incr': .5, 'ears/ear-scale-incr': .4},
        eye=dict(bag=.5, k=1.34, dx=.05, dy=-.01, dz=.03, up=27, lo=18, inn=44, out=50, tilt=-3, apexU=.05), ops=[level('brow', 'crown', 1.02, 1.0), grow('nosetip', (.24, .20, .28), (1.2, 1.15, 1.05))],
        spec=dict(scalp=dict(pts=((0, 48), (25, 46), (42, 38), (54, 24), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.16, edge=10, groove=.2), brow=brow([(-34, 43, .8, .85), (-13, 51, 1.0, 1.0), (15, 57, .95, .95), (43, 54, .7, .7), (68, 42, .2, .22)], .13, .11), lash=dict(size=.6, wing=.4), blushk=1.7, amp=dict(smile=1.4), locks=silverbun), mien=dict(smile=.50, squint=.12, browUp=.15)),
    rig=dict(shx=2.50, hipx=1.55, thigh=4.95, shin=4.75, spine=1.3, chest=3.1, neck=3.25, neckL=1.15, up=3.8, fore=3.5, hand=.88, belly=(0, .3, 1.7)), look=dict(torso=((-.25, 1.18, 1.14), (0, 1.16, 1.18), (.42, 1.08, 1.18), (.75, 1.10, 1.18), (1, 1.0, 1.0)), arm=1.04), wear=wear_nonna,
    col=dict(skin=0xe0b098, lip=0xb8605a, hair=0xc9c3bd, hair2=0xa39c98, brow=0x8a827e, dress=0x54384a, shawl=0x8c5a50, linen=0xeee7dc, steel=(0xd2a850, .30, .85, 'hard'), stocking=0x6a5660, shoe=(0x34262a, .34, 0, 'hard'), sole=(0x2a2020, .55, 0, 'hard'), welt=(0x4a342c, .5, 0, 'hard')), iris=dict(iris=0x5a4028))
