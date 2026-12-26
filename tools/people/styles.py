"""Hairdos, hats and jewellery. Each takes the Portrait and returns pieces (v, f, material[, bone])."""
import numpy as np
import hair as H
from face import tube, curve
from mesh import grid

nrm = H.nrm
def tag(parts, m, bone='head'): return [(v, f, m, bone) for v, f in parts]


def rose(c, r, ax, m='petal'):
    """a flower of folded petals, facing ax"""
    ax = nrm(np.array(ax, float)); x = nrm(np.cross([0, 1, 0.1], ax)); y = np.cross(ax, x); out = []; v, f = H.ball(c - ax * r * .12, r * .62, 0)[0]; out.append((v, f, m))
    for ring, (n, rad, h, tilt, sz) in enumerate([(3, .10, .55, .25, .62), (5, .34, .34, .62, .74), (6, .56, .05, 1.05, .84)]):
        for i in range(n):
            a = 2 * np.pi * (i + ring * .37) / n; d = np.cos(a) * x + np.sin(a) * y; tn = np.cross(ax, d); up = np.cos(tilt) * ax + np.sin(tilt) * d; o = np.cross(tn, up); s = sz * r; p = np.array(c) + d * rad * r + ax * (h - .35) * r
            q = np.array([p - tn * s * .42, p + tn * s * .42, p + tn * s * .64 + up * s * .5 - o * s * .16, p + tn * s * .3 + up * s * .92, p - tn * s * .3 + up * s * .92, p - tn * s * .64 + up * s * .5 - o * s * .16, p + up * s * .48 + o * s * .20]); b = q - o * s * .12; F = [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)]; F = F + [(a_ + 7, c_ + 7, b_ + 7) for a_, b_, c_ in F] + [(i_, (i_ + 1) % 6 + 7, (i_ + 1) % 6) for i_ in range(6)] + [(i_, i_ + 7, (i_ + 1) % 6 + 7) for i_ in range(6)]; out.append((np.concatenate([q, b]), np.array(F), m))
    return out


def earring(p, side, m='gold', kind='drop', k=1.0):
    """a gold drop that hangs from the lobe"""
    v = p.v0; e = H.masks()['ear']; e = np.where(e & (v[:, 0] * side > 0))[0]; q = v[e[np.argmin(v[e, 1] - .3 * v[e, 2])]] + [0.03 * side, .02, .02]; out = []
    if kind == 'drop':
        a = np.linspace(0, 2 * np.pi, 9)[:-1]; ring = lambda c, r, t: tube(np.array([c + [0, np.cos(x) * r[1], np.sin(x) * r[0]] for x in np.linspace(0, 2 * np.pi, 9)]), np.tile([side, 0, 0], (9, 1)), np.full(9, t), np.full(9, t * .8), 4, close=False); out.append((*ring(q + np.array([.02 * side, -.44 * k, 0]), (.17 * k, .25 * k), .045), m)); out.append((*tube(np.array([q, q + [.02 * side, -.10, 0], q + [.02 * side, -.2 * k, 0]]), np.tile([side, 0, 0], (3, 1)), np.full(3, .035), np.full(3, .035), 4), m)); b, f = H.ball(q + np.array([.02 * side, -.42 * k, 0]), .075 * k, 0)[0]; out.append((b, f, m))
    elif kind == 'hoop': out.append((*tube(np.array([q + np.array([.02 * side, -.26 * k + np.cos(x) * .26 * k, np.sin(x) * .26 * k]) for x in np.linspace(0, 2 * np.pi, 11)]), np.tile([side, 0, 0], (11, 1)), np.full(11, .035), np.full(11, .035), 4, close=False), m))
    else: b, f = H.ball(q + np.array([.02 * side, -.03, 0]), .09 * k, 0)[0]; out.append((b, f, m))
    return out


def lady(p):
    """side parting, big waves swept back over the ears into a low bun, a red rose, gold drops"""
    s = p.sc; L = []
    L += tag([s.lock([(24, 52, .10), (2, 48, .34), (-26, 40, .42), (-50, 26, .38), (-68, 8, .32), (-80, -8, .40)], .46, .30, 9), s.lock([(28, 62, .12), (-2, 61, .40), (-38, 54, .48), (-66, 36, .42), (-88, 14, .36), (-104, -4, .34)], .52, .32, 9), s.lock([(38, 78, .12), (-20, 82, .40), (-80, 62, .44), (-108, 34, .36), (-128, 8, .30)], .56, .32, 9)], 'hair')
    L += tag([s.lock([(20, 47, .04), (0, 43, .24), (-24, 34, .32), (-45, 18, .30), (-58, 2, .26), (-66, -14, .36), (-60, -26, .52)], .20, .20, 9)], 'hair2')
    L += tag([s.lock([(25, 52, .08), (43, 46, .34), (61, 34, .38), (79, 20, .34), (100, 9, .32), (126, 0, .3)], .42, .28, 9), s.lock([(34, 76, .1), (84, 70, .38), (120, 50, .36), (150, 24, .3)], .54, .30, 8)], 'hair') + tag([s.lock([(28, 63, .1), (54, 59, .40), (82, 44, .40), (108, 26, .34), (136, 8, .3)], .46, .28, 9)], 'hair2')
    L += tag(s.sweep([(-100, 78), (-150, 80), (160, 80)], [(-150, 0), (-172, 0), (168, 2)], 3, .54, .28, .10, .24, seed=4) + s.sweep([(-112, 28), (-128, 16), (-132, -4)], [(-158, 0), (-165, -8), (-168, -18)], 3, .38, .26, .10, .15, seed=5) + s.sweep([(124, 28), (128, 8), (126, -10)], [(160, 2), (164, -10), (168, -20)], 3, .36, .24, .08, .12, seed=6), 'hair')
    c = s.at([177], [-15], [.66])[0]; L += tag(H.ball(c, 1.02, 7, .5, .26, 1.0, axis=(0.1, .1, -1), squash=.92), 'hair', 'hairB'); rc = s.at([93], [27], [.50])[0]; L += rose(rc, .58, rc - H.C)
    for sd in (1, -1): L += earring(p, sd)
    return L


def slick(p, vol=1.0, part=30):
    """combed back from a side parting: long strands over the skull, a little height over the forehead"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp'].get('pts', H.MEN), a) - 1; L = s.sweep([(a, hl(a)) for a in (part, 10, -12, -34, -50)], [(168, 14), (176, 6), (-176, 4), (-166, 8), (-150, 14)], 6, .42, .26 * vol, .03, .26 * vol, seed=2, pts=10, peak=.22, base=.7, tip=.35, wave=.05)
    L += s.sweep([(part + 6, hl(part + 6)), (50, hl(50) + 4), (58, hl(58) + 8)], [(150, 14), (140, 2), (132, -10)], 3, .34, .20, .00, .18, seed=3, pts=8, peak=.4, base=.25, tip=.35) + s.sweep([(-54, hl(54) + 8), (-60, hl(60) + 8)], [(-142, 4), (-132, -10)], 2, .34, .20, .00, .16, seed=4, pts=8, peak=.4, base=.25, tip=.35); return tag(L, 'hair')


def cropped(p, seed=7, n=(7, 6, 9), wild=1.0):
    """thick short tufts, pushed up from the forehead, falling to the sides"""
    s = p.sc; L = []; R = np.random.RandomState(seed)
    for i in range(n[0]): a = -58 + 116 * (i + .5) / n[0]; j = R.rand(3) - .5; L.append(s.lock([(a, H.hairline(p.spec['scalp'].get('pts', H.MEN), a) - 3, .0), (a + j[0] * 14, 58 + j[1] * 6, .34 * wild), (a * 1.3 + 22 * j[2], 74, .40 * wild), (a * 1.6 + 30 * j[0], 86, .30)], .36, .30, 6, base=.85, tip=.2))
    for i in range(n[1]): a = -150 + 300 * (i + .5) / n[1] + 9; j = R.rand(3) - .5; L.append(s.lock([(a * .55, 82, .05), (a * .8 + j[0] * 12, 68, .34 * wild), (a, 50 + j[1] * 8, .32 * wild), (a * 1.04, 32, .22)], .46, .30, 6, base=.8, tip=.25))
    for i in range(n[2]): a = 74 + 212 * i / (n[2] - 1); j = R.rand(3) - .5; L.append(s.lock([(a, 50, .05), (a + j[0] * 8, 34, .26 * wild), (a + j[1] * 10, 14, .22), (a + 3, -2 if 105 < a < 255 else 12, .12)], .40, .24, 6, base=.8, tip=.25))
    return tag(L, 'hair')


def tousled(p, seed=11, vol=1.0):
    """thick and unruly: pushed back off the forehead in heavy, overlapping waves, short at the sides, two tufts that have fallen forward"""
    s = p.sc; pts = p.spec['scalp']['pts']; hl = lambda a: H.hairline(pts, a) - 2; L = []
    L += s.sweep([(a, hl(a)) for a in (46, 26, 6, -14, -32, -48)], [(128, 44), (152, 38), (174, 36), (-168, 36), (-146, 40), (-124, 46)], 7, .50, .34 * vol, .06, .40 * vol, seed=seed, pts=9, peak=.24, base=.8, tip=.4, wave=.10)
    L += s.sweep([(106, 52), (140, 60), (180, 62), (-140, 60), (-106, 52)], [(118, 0), (144, -20), (178, -26), (-144, -20), (-118, 0)], 7, .48, .28, .08, .16, seed=seed + 1, pts=7, peak=.35, base=.75, tip=.35, wave=.06)
    for k in (1, -1): L += s.sweep([(k * 50, hl(50) + 5), (k * 58, hl(58) + 9), (k * 66, hl(66) + 16)], [(k * 112, 30), (k * 112, 12), (k * 108, 2)], 3, .38, .24, .0, .20, seed=seed + 2 + k, pts=8, peak=.45, base=.25, tip=.3)
    L += [s.lock([(12, 47, .04), (0, 45, .30), (-12, 38, .34), (-20, 30, .22)], .27, .20, 7, base=.8, tip=.1), s.lock([(24, 48, .04), (16, 44, .26), (8, 37, .30), (6, 31, .20)], .22, .17, 6, base=.8, tip=.1)]
    return tag(L, 'hair')


def comma(c, n, u, k, rad, th=.32, turn=265, start=-70, grow_=.35):
    """one fat curl. c: its foot, n: away from the scalp, u: which way it rolls -> (v, f)"""
    w = np.cross(n, u); a = np.radians(np.linspace(start, start + turn, 6)); q = np.linspace(0, 1, 6); R = rad * (1 - .45 * q); m = c + n * rad * .55 + u * rad * .25; P = m + np.cos(a)[:, None] * u * R[:, None] + np.sin(a)[:, None] * n * R[:, None] + w * (k * grow_ * (q - .5))[:, None]; N = H.nrm(P - m - w * (k * grow_ * (q - .5))[:, None] + 1e-6)
    return tube(P, N, rad * np.interp(q, [0, .3, .75, 1], [.70, .92, .74, .30]), th * np.interp(q, [0, .3, .75, 1], [.7, 1, .85, .35]), 5)


def curls(p, seed=5, r=1.0, front=True, rows=((86, 3, .62), (68, 8, .66), (48, 12, .62), (28, 13, .54), (8, 11, .46), (-12, 8, .36)), low=-26, second=.34):
    """a mop of fat curls: each one a thick comma that springs from the scalp and rolls back to it, every row lying over the next"""
    s = p.sc; g = np.random.RandomState(seed); pts = p.spec['scalp']['pts']; out = []; pick = lambda: 'hair2' if g.rand() < second else 'hair'
    def curl(c, n, u, k, rad, name, th=.32, turn=265, start=-70, grow_=.35):
        """c: its foot, n: away from the scalp, u: which way it rolls"""
        w = np.cross(n, u); a = np.radians(np.linspace(start, start + turn, 6)); q = np.linspace(0, 1, 6); R = rad * (1 - .45 * q); m = c + n * rad * .55 + u * rad * .25; P = m + np.cos(a)[:, None] * u * R[:, None] + np.sin(a)[:, None] * n * R[:, None] + w * (k * grow_ * (q - .5))[:, None]; N = H.nrm(P - m - w * (k * grow_ * (q - .5))[:, None] + 1e-6); from face import tube
        v, f = tube(P, N, rad * np.interp(q, [0, .3, .75, 1], [.70, .92, .74, .30]), th * np.interp(q, [0, .3, .75, 1], [.7, 1, .85, .35]), 5); out.append((v, f, name, np.full(len(v), share(c))))
    def share(c): e = H.polar(np.asarray(c)[None])[1][0]; return np.clip((e - 20) / 60, 0, 1) * .55
    for i, (el, n, rad) in enumerate(rows):
        for j in range(n):
            a = 360 * (j + .5 * (i % 2)) / n + g.normal(0, 5); a = (a + 180) % 360 - 180; h = H.hairline(pts, a)
            if el < h + 1: continue
            e = el + g.normal(0, 3); c = s.at(a, e, -.02)[0]; nn = H.nrm(c - H.C); down = H.nrm(np.array([0, -1.0, 0]) + nn * (nn @ [0, 1, 0])); side = np.cross(nn, down); t = g.normal(0, .8); u = H.nrm(down * np.cos(t) + side * np.sin(t)); curl(c, nn, u, 1 if g.rand() < .5 else -1, rad * r * .72 * (1 + g.normal(0, .12)), pick())
    if front:                                                                              # the hairline: curls that fall into the forehead
        for a in (-47, -34, -20, -6, 9, 23, 36, 48): h = H.hairline(pts, a); c = s.at(a + g.normal(0, 2), h + 3 + g.normal(0, 2), -.02)[0]; nn = H.nrm(c - H.C); down = H.nrm(np.array([0, -1.0, 0]) + nn * (nn @ [0, 1, 0])); side = np.cross(nn, down); t = g.normal(0, .5); u = H.nrm(down * np.cos(t) + side * np.sin(t)); curl(c, nn, u, 1 if g.rand() < .5 else -1, .40 * r * (1 + g.normal(0, .15)), pick(), turn=230)
    p.hair_pivot = (H.C + [0, .5, 0]).tolist(); return out


def sprout(p, at=(0, 80), n=6, k=1.0, seed=3):
    """a baby's hair: a soft fringe swept to one side, short locks round the ears, and on the crown a little palm tree tied with a red bow"""
    from hall import tied
    s = p.sc; g = np.random.RandomState(seed); L = []; hl = lambda a: H.hairline(p.spec['scalp']['pts'], a)
    fr = lambda a0, a1, w, e, t=.12, m='hair': tag([s.lock([(a0, 82, .02), ((a0 + a1) / 2 - 3, 69, .13), (a1 - 4, hl(a1) + 10, .16), (a1 + 4, hl(a1) - 2, .11), (a1 + 11, hl(a1) - e * .7, .06), (a1 + 20, hl(a1) - e, .08)], w, .14, 8, base=.7, tip=t)], m)
    for a0, a1, w, e in ((-96, -58, .34, 12), (-74, -42, .36, 15), (-54, -27, .38, 18), (-32, -11, .38, 21), (-8, 4, .37, 18), (22, 18, .35, 14), (46, 31, .33, 11), (68, 43, .32, 9)): L += fr(a0, a1, w, e)
    for a0, a1, w, e in ((-64, -36, .15, 21), (-20, -3, .15, 26), (34, 24, .14, 18), (-86, -52, .13, 17)): L += fr(a0, a1, w, e, .03, 'hair2')                                                  # (fine hair that goes its own way)
    for sd in (1, -1): L += tag([s.lock([(sd * a0, 76, .02), (sd * (a0 * .4 + a1 * .6), 54, .13), (sd * a1, 30, .14), (sd * (a1 + d), e, .10), (sd * (a1 + 1.8 * d), e - 9, f)], w, .15, 7, base=.7, tip=.12) for a0, a1, e, d, w, f in ((72, 58, 14, -3, .32, .06), (88, 72, 17, 3, .32, .10), (104, 88, 13, 5, .34, .14), (118, 104, 5, 6, .36, .18), (134, 120, -3, 6, .38, .20), (150, 136, -9, 6, .38, .20), (166, 153, -13, 5, .38, .18))], 'hair')
    L += tag([s.lock([(180, 76, .02), (180, 50, .14), (178, 24, .15), (176, -4, .10), (174, -19, .20)], .42, .15, 7, base=.7, tip=.12)], 'hair')
    c = s.at(at[0], at[1], -.02)[0]; up = nrm(c - H.C + [0, .5, .12]); x = nrm(np.cross(up, [0, 0, 1.0])); y = np.cross(x, up); fz = y if y[2] > 0 else -y; x = x if x[0] > 0 else -x; stem = np.array([c - up * .08, c + up * .12 * k, c + up * .24 * k, c + up * .36 * k]); L.append((*tube(stem, np.tile(fz, (4, 1)), np.array([.34, .20, .17, .22]) * k, np.array([.34, .20, .17, .22]) * k, 7), 'hair', 'hairB'))
    for i in range(n):                                                                     # the palm's leaves
        a = 2 * np.pi * (i + .5) / n + g.normal(0, .10); d = np.cos(a) * x + np.sin(a) * fz; l = (1.0 + g.normal(0, .10)) * k; b = c + up * .28 * k; P = np.array([b, b + up * .34 * l + d * .12 * l, b + up * .54 * l + d * .38 * l, b + up * .48 * l + d * .72 * l, b + up * .22 * l + d * .98 * l]); P = curve(P, 6); L.append((*tube(P, nrm(P - b + up * .5), np.array([.10, .20, .25, .22, .15, .05]) * k, np.array([.08, .12, .13, .11, .08, .03]) * k, 5), 'hair2' if i % 3 == 1 else 'hair', 'hairB'))
    L.append((*tube(np.array([c + up * .30 * k, c + up * .62 * k, c + up * .92 * k, c + up * 1.12 * k + fz * .10]), np.tile(fz, (4, 1)), np.array([.10, .20, .16, .04]) * k, np.array([.09, .15, .12, .03]) * k, 5), 'hair', 'hairB'))
    L.append(tied(c + up * .24 * k + fz * .30 * k, x, nrm(up - fz * .15), fz, .92 * k, 'ribbon', 'hairB')); p.hair_pivot = c.tolist(); p.palm = True; p.midbits = {'ribbon': [L[-1]]}; return L
