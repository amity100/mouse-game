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
    L += s.sweep([(part + 6, hl(part + 6)), (50, hl(50) + 4), (58, hl(58) + 8)], [(150, 14), (140, 2), (132, -10)], 3, .34, .20, .02, .16, seed=3, pts=8, peak=.3, base=.7, tip=.35) + s.sweep([(-54, hl(54) + 8), (-60, hl(60) + 8)], [(-142, 4), (-132, -10)], 2, .34, .20, .02, .14, seed=4, pts=8, peak=.3, base=.7, tip=.35); return tag(L, 'hair')


def cropped(p, seed=7, n=(7, 6, 9), wild=1.0):
    """thick short tufts, pushed up from the forehead, falling to the sides"""
    s = p.sc; L = []; R = np.random.RandomState(seed)
    for i in range(n[0]): a = -58 + 116 * (i + .5) / n[0]; j = R.rand(3) - .5; L.append(s.lock([(a, H.hairline(p.spec['scalp'].get('pts', H.MEN), a) - 3, .0), (a + j[0] * 14, 58 + j[1] * 6, .34 * wild), (a * 1.3 + 22 * j[2], 74, .40 * wild), (a * 1.6 + 30 * j[0], 86, .30)], .36, .30, 6, base=.85, tip=.2))
    for i in range(n[1]): a = -150 + 300 * (i + .5) / n[1] + 9; j = R.rand(3) - .5; L.append(s.lock([(a * .55, 82, .05), (a * .8 + j[0] * 12, 68, .34 * wild), (a, 50 + j[1] * 8, .32 * wild), (a * 1.04, 32, .22)], .46, .30, 6, base=.8, tip=.25))
    for i in range(n[2]): a = 74 + 212 * i / (n[2] - 1); j = R.rand(3) - .5; L.append(s.lock([(a, 50, .05), (a + j[0] * 8, 34, .26 * wild), (a + j[1] * 10, 14, .22), (a + 3, -2 if 105 < a < 255 else 12, .12)], .40, .24, 6, base=.8, tip=.25))
    return tag(L, 'hair')
