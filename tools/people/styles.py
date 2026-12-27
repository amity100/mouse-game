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


def slick(p, vol=1.0, part=30):
    """combed back from a side parting: long strands over the skull, a little height over the forehead"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp'].get('pts', H.MEN), a) - 1; L = s.sweep([(a, hl(a)) for a in (part, 10, -12, -34, -50)], [(168, 14), (176, 6), (-176, 4), (-166, 8), (-150, 14)], 6, .42, .26 * vol, .03, .26 * vol, seed=2, pts=10, peak=.22, base=.7, tip=.35, wave=.05)
    L += s.sweep([(part + 6, hl(part + 6)), (50, hl(50) + 4), (58, hl(58) + 8)], [(150, 14), (140, 2), (132, -10)], 3, .34, .20, .00, .18, seed=3, pts=8, peak=.4, base=.25, tip=.35) + s.sweep([(-54, hl(54) + 8), (-60, hl(60) + 8)], [(-142, 4), (-132, -10)], 2, .34, .20, .00, .16, seed=4, pts=8, peak=.4, base=.25, tip=.35); return tag(L, 'hair')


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


def curls(p, seed=5, r=1.0, front=True, rows=((85, 3, .60), (67, 9, .62), (47, 14, .60), (28, 16, .54), (9, 15, .47), (-9, 11, .41), (-24, 6, .34)), second=.34):
    """a mop of ringlets: each is a flat lock that leaves the scalp, runs round and winds in on itself like a snail, its ridge up, and lies on the head all along; every row lies over the next. (Seen from a yard away they are hair, not a heap of stones.)"""
    s = p.sc; g = np.random.RandomState(seed); pts = p.spec['scalp']['pts']; out = []; pick = lambda: 'hair2' if g.rand() < second else 'hair'; p.ridges = True; p.midmop = []; q = np.linspace(0, 1, 8); lay_ = lambda P, h: s.on(H.nrm(P - H.C), h)
    def share(c): e = H.polar(np.asarray(c)[None])[1][0]; return np.clip((e - 20) / 60, 0, 1) * .55
    def curl(a, e, rad, wild, name, turn):
        """a, e: its middle on the scalp; wild: how far from 'downwards' the lock may start; turn: how far it winds"""
        c = s.at(a, e, -.02)[0]; n = H.nrm(c - H.C); down = H.nrm(np.array([0, -1.0, 0]) + n * n[1]); side = np.cross(n, down); t = np.pi + g.normal(0, wild); u = H.nrm(down * np.cos(t) + side * np.sin(t)); w = np.cross(n, u) * (1 if g.rand() < .5 else -1); an = np.radians(turn * q); od = np.cos(an)[:, None] * u + np.sin(an)[:, None] * w; k = share(c)
        P = lay_(c + od * (rad * (1.06 - .80 * q ** 1.15))[:, None], rad * np.interp(q, [0, .16, .45, .8, 1], [-.10, .20, .36, .46, .46])); N = H.nrm(H.nrm(P - H.C) + od * np.interp(q, [0, .5, 1], [.75, .55, .1])[:, None])
        v, f = tube(P, N, rad * np.interp(q, [0, .18, .5, .82, 1], [.16, .37, .40, .28, .06]), rad * np.interp(q, [0, .18, .5, .82, 1], [.10, .34, .40, .30, .08]), 4); out.append((v, f, name, np.full(len(v), k)))
        b = np.radians(np.arange(5) * 72 + g.uniform(0, 72)); V = np.concatenate([lay_(c + (np.cos(b)[:, None] * u + np.sin(b)[:, None] * side) * rad * 1.12, -.04), lay_((c + side * rad * g.normal(0, .25) + u * rad * g.normal(.1, .25))[None], rad * .40)]); F = np.array([(i, (i + 1) % 5, 5) for i in range(5)]); o = (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) @ n).sum(); p.midmop.append((V, F if o > 0 else F[:, ::-1], name, np.full(6, k)))          # (from a distance: a five-sided bump)
    for i, (el, n, rad) in enumerate(rows):
        for j in range(n):
            a = 360 * (j + .5 * (i % 2)) / n + g.normal(0, 5); a = (a + 180) % 360 - 180; e = el + g.normal(0, 3)
            if el >= H.hairline(pts, a) + 1: curl(a, e, rad * r * .82 * (1 + g.normal(0, .14)), 1.0, pick(), 330 + g.normal(0, 35))
    if front:                                                                              # the hairline: curls that fall into the forehead
        for a in (-47, -34, -20, -6, 9, 23, 36, 48): curl(a + g.normal(0, 2), H.hairline(pts, a) + 4 + g.normal(0, 2), .44 * r * (1 + g.normal(0, .15)), .6, pick(), 300)
    p.hair_pivot = (H.C + [0, .5, 0]).tolist(); return out


def mop(p, seed=5, k=1.0, second=.30):
    """thick curly hair in big shapes: every lock leaves the scalp, swells, and rolls up at its end like a wave breaking; the rows lie over one another like tiles from the crown down, the ends stand out all round the head. (Few and large: across a room they still read as curls.)"""
    s = p.sc; g = np.random.RandomState(seed); pts = p.spec['scalp']['pts']; out = []; p.ridges = True; p.midmop = []; hl = lambda a: H.hairline(pts, a); lay_ = lambda P, h: s.on(H.nrm(np.asarray(P) - H.C), h)
    def share(c): e = H.polar(np.asarray(c)[None])[1][0]; return np.clip((e - 20) / 60, 0, 1) * .55
    def wave(a, e, L, w, h, lean, name, wind=290):
        """a, e: where it springs from; L: length down the head; w: half its width; h: how high its back stands; lean: degrees off straight down"""
        c = s.at(a, e, 0)[0]; n = H.nrm(c - H.C); down = H.nrm(np.array([0, -1.0, 0]) + n * n[1] + 1e-3 * n); side = np.cross(n, down); t = np.radians(lean); d = H.nrm(down * np.cos(t) + side * np.sin(t)); x = np.cross(n, d)
        q = np.linspace(0, 1, 5); P = lay_(c + d * (L * q)[:, None], h * np.interp(q, [0, .25, .7, 1], [-.10, .34, .54, .50])); e0 = P[-1]; f = H.nrm(e0 - P[-2]); m = H.nrm(e0 - H.C); m = H.nrm(m - f * (m @ f)); r = h * .36; o = e0 - m * r                      # the roll: round a centre under its back
        P = np.concatenate([P, [o + (m * np.cos(b) + f * np.sin(b)) * r * (1 - .55 * b / 6.28) for b in np.radians(np.linspace(0, wind, 6)[1:])]]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.cross(np.tile(H.nrm(np.cross(d, m)), (len(P), 1)), T); N /= np.linalg.norm(N, axis=1)[:, None]; N = N if N[2] @ n > 0 else -N
        u = np.linspace(0, 1, len(P)); K = share(c); v, F = tube(P, N, w * np.interp(u, [0, .15, .4, .7, 1], [.40, .86, 1, .88, .46]), h * np.interp(u, [0, .15, .4, .6, 1], [.20, .42, .46, .36, .16]), 6); out.append((v, F, name, np.full(len(v), K)))
        # from a distance: a cushion
        b = lambda y, z, l: lay_((c + d * L * y + x * w * z)[None], l * h)[0]; V = np.array([b(-.12, 0, -.1), b(.35, 1.0, -.1), b(1.0, .95, -.05), b(1.42, 0, -.05), b(1.0, -.95, -.05), b(.35, -1.0, -.1), b(.30, .05, .74), b(1.0, .46, .92), b(1.0, -.46, .92)]); F = np.array([(0, 1, 6), (1, 7, 6), (1, 2, 7), (2, 3, 7), (3, 8, 7), (3, 4, 8), (4, 5, 8), (5, 6, 8), (5, 0, 6), (6, 7, 8)])
        O = (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) @ n).sum(); p.midmop.append((V, F if O > 0 else F[:, ::-1], name, np.full(9, K)))
    pick = lambda: 'hair2' if g.rand() < second else 'hair'
    rows = ((83, 3, .86, .56, .58), (64, 7, .98, .56, .60), (44, 11, 1.02, .58, .66), (24, 13, .95, .54, .60), (5, 12, .84, .48, .50), (-13, 9, .70, .42, .40))
    for i, (el, n, L, w, h) in enumerate(rows):
        for j in range(n):
            a = 360 * (j + .5 * (i % 2)) / n + g.normal(0, 5); a = (a + 180) % 360 - 180; e = el + g.normal(0, 3); z = (1 + g.normal(0, .13)) * k
            if el >= hl(a) + 5: wave(a, e, L * z, w * z, h * z, g.normal(0, 26), pick())
    for a in (-52, -38, -25, -11, 3, 17, 31, 45, 56): z = (1 + g.normal(0, .14)) * k; wave(a + g.normal(0, 2), hl(a) + 17 + g.normal(0, 2), .78 * z, .42 * z, .52 * z, g.normal(0, 24), pick(), 270)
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
