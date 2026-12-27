"""the things of the alley behind the restaurant: geraniums on the sills, the old air-conditioner, the junction box, the Vespa"""
from lib import *
from things import KIT, thing, leafs, stalks, bush, clay, iron, glass
import things


def heads(at, seed, s=1.0, per=11, cols=(0xd01420, 0xf03038, 0x9a0e1a, 0xff5a48)):
    """geranium flowers: round heads of small petals, dark where they sit inside"""
    rs = np.random.default_rng(seed); g = [([], [], []) for _ in cols]
    for c, up in at:
        c = A(c, float); up = nrm(A(up, float))
        for i in range(per):
            z = 1 - i / per * 1.45; a = i * 2.39996 + rs.normal(0, .2); q = np.sqrt(max(0, 1 - z * z)); x = nrm(np.cross(up, [.1, .2, 1])); y = np.cross(up, x); d = nrm(up * z + x * q * np.cos(a) + y * q * np.sin(a))
            k = int(rs.integers(len(cols))); V, F, C = g[k]; t = nrm(np.cross(d, rs.normal(0, 1, 3))); w = np.cross(d, t); b = c + d * .52 * s; L = s * rs.uniform(.34, .5); o = sum(len(v) for v in V)
            V.append(A([b - d * .1 * s, b + t * L + d * .1 * s, b + w * L + d * .14 * s, b - t * L + d * .1 * s, b - w * L + d * .06 * s])); F.append(A([(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1)]) + o); m = lin(cols[k]); C.append(A([m * .4, m * 1.2, m * 1.0, m * .85, m * .7]) * rs.uniform(.8, 1.25))
    return [P((np.concatenate(V), np.concatenate(F)), 'plain', 0xffffff, col=np.concatenate(C)[np.concatenate(F)], tone=.08, soft=.04, hue=.3, r=.6, e=.03, two=True, ao=.5) for V, F, C in g if V]


@thing('geranium')
def geranium():
    """a geranium in its clay pot: the pot 3.4 across and 2.6 high, the plant up to 6.4"""
    rs = np.random.default_rng(61); hs = [((np.sin(a) * r, y, np.cos(a) * r), (np.sin(a) * .5, 1, np.cos(a) * .5)) for a, r, y in ((.3, 1.1, 5.3), (1.7, 1.35, 4.7), (2.9, .9, 5.7), (4.1, 1.45, 4.9), (5.3, 1.2, 5.5), (0, .1, 6.0))]
    return [clay([(0, 0), (1.05, 0), (1.18, .1), (1.5, 1.95), (1.72, 2.0), (1.76, 2.5), (1.66, 2.58), (1.5, 2.54), (1.45, 2.3)], 20, 88, seed=61), P(lathe([(1.5, 2.3), (.8, 2.4), (0, 2.45)], 9), 'clay', 0x2c1a12, r=.95),
            stalks([[(0, 2.3, 0), (h[0] * .5, 3.8, h[2] * .5), (h[0], h[1], h[2])] for h, _ in hs], .06), leafs(bush(24, 1.9, 2.7, 2.2, 1.6, 62), 'basil', 0x24601c, 0x74a834, seed=62, cup=.1, bend=.5, seg=(0, 1, 3, 4), glow=.02), *heads(hs, 63)]


@thing('geraniumS')
def geraniumS():
    """the same, far away"""
    hs = [((np.sin(a) * r, y, np.cos(a) * r), (np.sin(a) * .5, 1, np.cos(a) * .5)) for a, r, y in ((.3, 1.1, 5.2), (2.3, 1.3, 4.8), (4.4, 1.3, 5.3))]
    return [clay([(0, 0), (1.05, 0), (1.5, 1.95), (1.74, 2.05), (1.74, 2.5), (1.5, 2.5)], 10, 40, seed=61), P(lathe([(1.5, 2.3), (0, 2.45)], 7), 'clay', 0x2c1a12, r=.95),
            leafs(bush(13, 1.9, 2.7, 2.2, 1.9, 64), 'basil', 0x24601c, 0x74a834, seed=64, cup=.1, bend=.5, seg=(0, 2, 4), glow=.02), *heads(hs, 65, 1.35, 6)]


@thing('aircon')
def aircon():
    """an old air-conditioner on its brackets: 12 wide, 8.6 high, 4.4 deep; its back at z 0, the middle of the body at y 0. The paint has gone yellow, rust runs from the screws"""
    W, H, D = 12, 8.6, 4.4; z0 = 1.2; body = cut(box(W, H, D, .42, 1), 120, .03, .8, 71); body = move(body, (0, 0, z0 + D / 2)); PA, PA2 = 0x9a9484, 0xd6d0bc
    fx, R = -1.55, 3.15; a = np.arange(20) / 20 * TAU; hole = P((np.concatenate([[(fx, 0, z0 + D + .06)], np.stack([fx + np.cos(a) * R, np.sin(a) * R, np.full(20, z0 + D + .06)], 1)]), A([(0, i + 1, (i + 1) % 20 + 1) for i in range(20)])), 'iron', 0x0c0c10, tone=.1, r=.8, ao=.2)
    bl = []
    for k in range(4):      # the blades, a hand behind the guard
        b = k * TAU / 4 + .4; n = 5; v = []
        for i in range(n): r = .7 + (R - 1.0) * i / (n - 1); t = b + .25 * i / (n - 1); w = .34 + .12 * np.sin(i / (n - 1) * PI); v += [(fx + np.cos(t - w) * r, np.sin(t - w) * r, z0 + D + .1), (fx + np.cos(t + w) * r, np.sin(t + w) * r, z0 + D + .34)]
        bl.append((A(v), A([q for i in range(n - 1) for q in ((i * 2, i * 2 + 1, i * 2 + 3), (i * 2, i * 2 + 3, i * 2 + 2))])))
    rings = [tube([(fx + np.cos(t) * r, np.sin(t) * r, z0 + D + .55 + .12 * (1 - r / R)) for t in np.linspace(0, TAU, max(10, int(9 + r * 4)))], .055, 3, close=False) for r in (.75, 1.35, 1.95, 2.55)]
    spokes = [tube([(fx + np.cos(t) * .6, np.sin(t) * .6, z0 + D + .66), (fx + np.cos(t) * R, np.sin(t) * R, z0 + D + .5)], .07, 3, close=False) for t in np.arange(8) / 8 * TAU]
    frame = tube([(fx + np.cos(t) * (R + .1), np.sin(t) * (R + .1), z0 + D + .34) for t in np.linspace(0, TAU, 21)], .2, 5, close=False)
    slats = [move(cut(box(2.5, .34, .5, .08, 1), 14), (4.3, y, z0 + D + .1), (.5, 0, 0)) for y in np.linspace(-2.9, .7, 7)]; plate = move(box(2.6, 1.5, .14, .04, 1), (4.3, 2.6, z0 + D + .05)); rs = np.random.default_rng(72)
    br = []
    for x in (-4.4, 4.4): br += [move(box(.55, 5.4, .3), (x, -2.6, .15)), move(box(.55, .4, D + z0), (x, -H / 2 - .2, (D + z0) / 2)), tube([(x, -H / 2 - 3.4 + 2.2, .2), (x, -H / 2 - .4, D + .2)], .2, 5)]
    run = P(join([(A([(x, y, z0 + D + .035), (x + w, y, z0 + D + .035), (x + w * .6, y - L, z0 + D + .035)]), A([(0, 2, 1)])) for x, y, w, L in ((-5.4, 3.7, .3, 3.2), (5.2, 3.7, .35, 2.4), (2.4, -1.2, .4, 2.6), (-5.2, -1.4, .3, 2.2), (3.2, 1.7, .25, 2.6))]), 'plain', 0x7a4224, 0x5a2c18, tone=.15, r=.9, two=True)
    pipe = tube(spline([(5.2, -2.6, z0 + 1), (6.6, -2.9, z0 + .8), (6.9, -4.6, z0 + .2), (6.4, -7.4, .5), (6.6, -10.5, .35)], 14), .32, 6)
    return [P(body, 'plaster', PA, PA2, tone=.08, soft=.2, r=.5, tile=.4), hole, P(join(bl), 'iron', 0x34343a, 0x6a6a70, tone=.18, r=.5, two=True), P(join(rings), 'iron', 0x6e6c66, tone=.1, r=.5, metal=.3, ao=.2), P(join(spokes), 'iron', 0x6e6c66, tone=.1, r=.5, metal=.3, ao=.2), P(frame, 'plaster', 0x8a8474, 0xbcb6a2, tone=.1, r=.5),
            P(join(slats), 'plaster', 0x4e4a42, 0xa8a290, tone=.12, r=.5), P(plate, 'plaster', 0x7a2a24, 0xa83c30, tone=.1, r=.5), iron(join(br), 0x2c2830), run, P(pipe, 'cloth', 0x8a8478, 0xc4bca8, tone=.12, r=.8)]


@thing('fusebox')
def fusebox():
    """a grey junction box on the wall: 5 wide, 6.6 high, 2.8 deep, its back at z 0"""
    b = move(cut(box(5, 6.6, 2.6, .3, 1), 60, .02, .8, 73), (0, 0, 1.4)); d = move(cut(box(4.3, 5.7, .35, .12, 1), 26), (0, 0, 2.8)); edge = (A([(-1.12, .28, 3.0), (1.12, .28, 3.0), (0, 2.2, 3.0)], float), A([(0, 1, 2)])); tri = (A([(-.88, .42, 3.02), (.88, .42, 3.02), (0, 1.93, 3.02)], float), A([(0, 1, 2)]))
    bolt = (A([(.16, 1.5, 3.05), (-.3, .98, 3.05), (.04, 1.0, 3.05), (-.16, .5, 3.05), (.32, 1.1, 3.05), (-.02, 1.08, 3.05)], float), A([(0, 1, 2), (3, 4, 5)]))          # (a flash on yellow: high voltage)
    slot = [move(box(2.7, .16, .1), (-.35, y, 3.0)) for y in (-1.3, -1.75, -2.2)]; hood = move(box(5.5, .3, 3.3), (0, 3.45, 1.6), (.09, 0, 0))
    return [P(b, 'plaster', 0x5c5e58, 0x8c8e84, tone=.1, soft=.16, r=.55), P(d, 'plaster', 0x6a6c64, 0x9c9e92, tone=.08, soft=.18, r=.5), P(tri, 'plain', 0xd8a818, 0xf0c838, tone=.05, r=.6), P(join([edge, bolt] + slot), 'plain', 0x18161a, tone=.05, r=.7), P(hood, 'plaster', 0x54565a, 0x7c7e80, tone=.12, soft=.1, r=.5), iron(join([move(box(.5, 1.1, .4), (1.6, -.4, 3.1)), move(box(.35, .5, .3), (-2.2, 1.9, 3.0)), move(box(.35, .5, .3), (-2.2, -1.9, 3.0))]), 0x26262a)]


@thing('vespa')
def vespa():
    """an old Vespa, mint green, on its stand: 19 long (z -9 back .. +10 front), 15 high to the handlebar"""
    G, G2 = 0x4c9484, 0x9cd8c4; CR = dict(tone=.2, hue=.25, r=.22, metal=1)
    def egg(c, s, n, seed): v, f = ball(1, (1, 1, 1), 26); return move(cut((v, f), n, .02, .8, seed), c, (0, 0, 0), s)
    tail = egg((0, 7.0, -5.4), (3.0, 3.7, 6.2), 150, 81); cowl = [egg((x, 6.0, -5.6), (1.7, 2.7, 4.5), 80, 82 + i) for i, x in enumerate((-2.3, 2.3))]
    path = spline([(0, 4.4, -1.5), (0, 3.7, 1.0), (0, 3.9, 3.6), (0, 6.2, 5.6), (0, 10.4, 6.6), (0, 12.6, 6.9)], 16); wd = np.interp(np.linspace(0, 1, 16), [0, .3, .5, .75, 1], [2.6, 2.7, 3.5, 3.6, 2.2]); V = []
    for p, w, t in zip(path, wd, np.gradient(path, axis=0)):
        n = nrm(np.cross([1, 0, 0], t)); u = np.linspace(-1, 1, 7); V.append(p + np.outer(u * w, [1, 0, 0]) - np.outer((u ** 2) * .9 * (1 if p[1] > 5 else .1), n))
    shield = cut(cloth((np.concatenate(V), quads(16, 7)), .28), 150)
    fork = tube([(0, 12.4, 6.6), (0, 7.5, 7.7), (0, 3.4, 8.8)], .5, 7); fend = move(cut((lambda m: (m[0], m[1][(m[0][m[1]][:, :, 1] > -.12).all(1)]))(ball(1, (1, 1, 1), 26)), 70), (0, 3.6, 9.0), (-.25, 0, 0), (1.7, 3.0, 3.9))
    def wheel(z): r = lathe([(1.0, -.9), (2.5, -1.0), (2.95, -.6), (3.05, 0), (2.95, .6), (2.5, 1.0), (1.0, .9)], 22); h = lathe([(0, -1.05), (1.1, -1.0), (1.9, -.85), (2.1, -.5), (2.1, .5), (1.9, .85), (1.1, 1.0), (0, 1.05)], 14); return [P(move((rot(cut(r, 130)[0], (0, 0, PI / 2)), cut(r, 130)[1]), (0, 3.05, z)), 'plain', 0x100f12, 0x242228, tone=.2, r=.75), P(move((rot(h[0], (0, 0, PI / 2)), h[1]), (0, 3.05, z)), 'copper', 0x8c9098, 0xd8dce4, **CR)]
    head = [P(egg((0, 13.6, 7.0), (1.5, 1.1, 1.7), 60, 85), 'glaze', G, G2, tone=.09, r=.3), P(tube([(-4.6, 14.4, 5.9), (-1.2, 14.0, 6.8), (1.2, 14.0, 6.8), (4.6, 14.4, 5.9)], .3, 6), 'copper', 0x8c9098, 0xe8ecf2, **CR), P(join([tube([(s * 3.4, 14.25, 6.2), (s * 4.9, 14.44, 5.8)], .42, 7) for s in (-1, 1)]), 'plain', 0x17151a, tone=.1, r=.7)]
    lamp = [P(move((rot(lathe([(0, 0), (.9, .1), (1.15, .5), (1.2, .7)], 14)[0], (PI / 2, 0, 0)), lathe([(0, 0), (.9, .1), (1.15, .5), (1.2, .7)], 14)[1]), (0, 13.6, 8.2)), 'copper', 0x8c9098, 0xe8ecf2, **CR), P(egg((0, 13.6, 8.85), (.98, .98, .32), 30, 86), 'glaze', 0xd8c890, 0xfff4cc, tone=.1, r=.1, e=.15)]
    seat = cut(box(3.6, 1.5, 7.6, .7, 1), 70, .05, .6, 87); v = seat[0].copy(); v[:, 1] += -.35 * np.sin((v[:, 2] + 3.8) / 7.6 * PI) + .25 * (v[:, 2] < -1); v[:, 0] *= 1 - .22 * ss(0, 3.8, v[:, 2])
    trim = [tube([(s * 3.0, 6.2, -8.6), (s * 4.0, 5.2, -5.6), (s * 3.0, 4.2, -2.4)], .16, 4) for s in (-1, 1)]; stand = join([tube([(s * .8, 3.0, -1.0), (s * 2.0, .1, .3)], .22, 5) for s in (-1, 1)]); mirror = [tube([(-3.2, 14.4, 6.3), (-3.9, 17.2, 6.0)], .12, 4)]
    return [P(tail, 'glaze', G, G2, tone=.09, soft=.14, r=.3), P(join(cowl), 'glaze', G, G2, tone=.09, soft=.14, r=.3), P(shield, 'glaze', G, G2, tone=.08, soft=.12, r=.3, uv='up'), P(fork, 'glaze', G, G2, tone=.08, r=.3), P(fend, 'glaze', G, G2, tone=.09, r=.3, two=True), *wheel(-5.6), *wheel(8.9), *head, *lamp,
            P((v + [0, 10.9, -3.8], seat[1]), 'cloth', 0x3a1c12, 0x7a4024, tone=.12, soft=.2, r=.55), P(join(trim), 'copper', 0x8c9098, 0xe8ecf2, **CR), iron(stand), P(join(mirror), 'copper', 0x8c9098, 0xe8ecf2, **CR), P(egg((-4.0, 17.9, 6.0), (.95, .95, .22), 24, 88), 'glaze', 0x4a5468, 0xa8b4cc, tone=.1, r=.08, metal=.5),
            P(egg((0, 8.4, -11.4), (.7, .5, .35), 16, 89), 'glaze', 0x8a0c0c, 0xd82a20, tone=.1, r=.15), P(move(box(2.0, 1.5, .1), (0, 6.6, -11.35), (-.25, 0, 0)), 'glaze', 0xd8d4c4, tone=.05, r=.5)]
