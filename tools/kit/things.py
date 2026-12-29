"""What is in the kit. Each function returns the pieces of one thing, standing on y = 0 (or hanging from y = 0), in units of 7 cm."""
from lib import *

COP, COPD, BRASS, BRONZE, IRON_, TIN = 0xe08a52, 0xa8552e, 0xd8a24a, 0x7c4a2c, 0x2c2730, 0xb9b4ba
KIT = {}
def thing(n): return lambda f: KIT.__setitem__(n, f) or f


# ------------------------------------------------------------------------------------------------------------------------- metal
def copper(m, c=COP, c2=None, **k): return P(m, 'copper', c, c2, tone=k.pop('tone', .13), hue=.35, soft=k.pop('soft', .22), r=k.pop('r', .30), metal=1, uv='round', **k)
def cu(m, c=COP, c2=None, **k): return copper(m, c, c2, tone=k.pop('tone', .09), soft=.12, r=k.pop('r', .22), flat=True, **k)          # (beaten in panels: polished)
def iron(m, c=IRON_, **k): return P(m, 'iron', c, tone=.18, r=k.pop('r', .46), metal=.8, **k)
def brass(m, **k): return P(m, 'copper', BRASS, tone=.2, hue=.4, r=.28, metal=1, **k)
def rivets(pts, r=.085, d=(0, 0, 1)): return brass(join([move((aim(ball(r, (1, .6, 1), 8)[0], d), ball(r, (1, .6, 1), 8)[1]), p) for p in pts]), ao=.4)
def loop(at, out, w, h, r=.13, seg=6, n=11):
    """a handle: an arc that stands off the wall of a pot. at: its middle, out: away from the wall, w: how wide, h: how far"""
    out = nrm(out); s = nrm(np.cross([0, 1, 0], out)); return tube(spline([A(at) - s * w / 2, A(at) - s * w * .42 + out * h * .7 + [0, .12 * h, 0], A(at) + out * h + [0, .2 * h, 0], A(at) + s * w * .42 + out * h * .7 + [0, .12 * h, 0], A(at) + s * w / 2], n), r, seg)

@thing('pot')
def pot():
    """a big hammered stockpot, 4.4 across, 3.6 high"""
    o = panels([(0, 0), (1.9, 0), (2.14, .12), (2.22, .5), (2.24, 1.7), (2.24, 2.9), (2.34, 3.24), (2.46, 3.4)], 22, .05, 1); i = panels([(2.42, 3.5), (2.2, 3.1), (2.1, .4), (1.8, .16), (0, .14)], 18, .02, 2)
    H = [iron(loop((s * 2.24, 2.75, 0), (s, 0, 0), 1.5, .75, .13), c=0x6a3a24) for s in (1, -1)]; R = [rivets([(s * 2.3, 2.78, z) for z in (-.78, .78)], .15, (s, 0, 0)) for s in (1, -1)]; return [cu(o, COPD, COP, grad=(0, .5)), cu(i, 0x9a6a52, r=.36), cu(ring(2.46, 3.48, .11, 22), 0xf0a070, r=.2, ao=.2), *H, *R]
@thing('potS')
def potS():
    """the same pot for the shelves, light"""
    o = panels([(0, 0), (2.05, 0), (2.22, .3), (2.24, 2.9), (2.46, 3.4)], 14, .04, 1); i = panels([(2.44, 3.5), (2.14, 3.0), (2.0, .3), (0, .2)], 11, 0, 2); return [cu(o, COPD, COP, grad=(0, .5)), cu(i, 0x9a6a52, r=.36), cu(ring(2.46, 3.46, .11, 14, 3), 0xf0a070, r=.2, ao=.2), *[iron(loop((s * 2.24, 2.75, 0), (s, 0, 0), 1.5, .75, .15, 4, 6), c=0x6a3a24) for s in (1, -1)]]
@thing('tureen')
def tureen():
    """a green glazed pot with a band of golden leaves, and its lid"""
    o = cut(lathe([(0, 0), (1.7, 0), (2.1, .3), (2.25, 1.1), (2.25, 2.3), (2.4, 2.5), (2.36, 2.66)], 36, 24), 200, .015, 1.2, 44); l = cut(lathe([(2.42, 2.62), (2.5, 2.78), (2.1, 3.2), (1.3, 3.62), (.4, 3.8), (.3, 3.95)], 34, 22), 130, .015, 1.2, 45); g = [];
    for i in range(16): a = i / 16 * TAU; q = 1 if i % 2 else -1; b = A([np.sin(a), 0, np.cos(a)]) * 2.285; t = A([np.cos(a), 0, -np.sin(a)]); m = b + [0, 1.65, 0]; g.append((A([m - t * .42 - [0, q * .32, 0], m + t * .05 - [0, q * .22, 0] + b * .012, m + t * .42 + [0, q * .32, 0], m - t * .05 + [0, q * .22, 0] + b * .012]), A([(0, 1, 2), (0, 2, 3)]) if q > 0 else A([(0, 2, 1), (0, 3, 2)])))
    return [P(o, 'glaze', 0x2a4e3e, 0x5c8a68, tone=.12, r=.16, uv='round'), P(l, 'glaze', 0x335c48, 0x74a07a, tone=.12, r=.16, uv='round'), P(join(g), 'glaze', 0xe0a070, tone=.14, r=.3, two=True, ao=.3), P(lathe([(.62, 3.72), (.34, 3.86), (.3, 4.12), (.44, 4.24)], 8), 'glaze', 0x35604a, 0x5a8a66, r=.18), brass(lathe([(.3, 4.2), (.62, 4.34), (.68, 4.6), (.46, 4.84), (0, 4.9)], 9)), *[brass(tube([(np.sin(a) * 2.27, y, np.cos(a) * 2.27) for a in np.linspace(0, TAU, 23)], .06, 3, close=False)) for y in (1.05, 2.25)], *[P(loop((s * 2.25, 1.9, 0), (s, 0, 0), 1.3, .55, .14, 4, 7), 'glaze', 0x2a5a40, r=.2) for s in (1, -1)]]
@thing('bracket')
def bracket():
    """what a wall lantern hangs from: the hook (the lantern's ring) at 0, the wall at z -1.8"""
    return [iron(tube(spline([(0, .12, .02), (0, .3, -.1), (0, .42, -.5), (0, .4, -1.2), (0, .3, -1.8)], 9), .13, 5)), iron(tube(spline([(0, .4, -.7), (0, -.1, -.85), (0, -.5, -1.2), (0, -1.1, -1.7)], 8), .1, 4)), iron(cut(box(.8, 2.4, .2, .06, 1), 20, 0), c=0x3a3038).__class__(move(box(.8, 2.4, .2, .06, 1), (0, -.3, -1.75)), 'iron', 0x3a3038, tone=.16, r=.5, metal=.8)]
@thing('slice')
def slice_():
    """a slice of a tree to cut on, 6 across, .9 high"""
    v, f = lathe([(0, 0), (2.8, 0), (3.0, .15), (3.0, .75), (2.85, .9), (0, .92)], 40, 10); a = np.arctan2(v[:, 0], v[:, 2]); k = 1 + .03 * np.sin(a * 3) + .02 * np.sin(a * 7 + 1); m = cut((v * np.stack([k, np.ones(len(v)), k], -1), f), 150, .025, 1, 46); q = m[0][m[1]].mean(1); n = np.cross(m[0][m[1][:, 1]] - m[0][m[1][:, 0]], m[0][m[1][:, 2]] - m[0][m[1][:, 0]]); top = nrm(n)[:, 1] > .7; bark = (np.abs(nrm(n)[:, 1]) < .5); c = mix(0xb07a48, 0xd8a66c, .5 + .5 * np.sin(np.hypot(q[:, 0], q[:, 2]) * 6)); c[bark] = lin(0x6a4226); return [P(m, 'wood', 0xffffff, tone=.08, soft=.15, r=.62, uv='x', col=np.repeat(c[:, None], 3, 1))]
def towel(stripes, w=2.8, over=1.6, drop=4.2, seed=0):
    """a cloth over an edge: the edge runs along x at 0, the cloth lies back over the top (z -over) and hangs down at z +.12"""
    P0 = [(-over, .06), (-over * .5, .09), (-.12, .08), (.10, -.06), (.14, -drop * .33), (.16, -drop * .66), (.13, -drop)]; nx = 15; v = []
    for j, (z, y) in enumerate(P0):
        for i in range(nx): u = i / (nx - 1); fo_ = np.sin(u * 13 + seed) * .16 * max(j - 2, 0) / 4; v.append(((u - .5) * w * (1 - .05 * max(j - 2, 0) / 4 * np.sin(seed + 2)), y + (.06 * np.sin(u * 7 + seed) if j == 6 else 0), z + fo_ + .02))
    m = (A(v), quads(7, nx)); q = A([[(f % nx).sum() / 3, 0] for f in m[1]])[:, 0]; row = A([(f // nx).sum() / 3 for f in m[1]]); red = np.zeros(len(q), bool)
    for a, b in stripes: red |= (q > a) & (q < b)
    red |= (row > 4.9) & (row < 5.4) if seed % 2 else False; n = np.cross(m[0][m[1][0][1]] - m[0][m[1][0][0]], m[0][m[1][0][2]] - m[0][m[1][0][0]]); F = m[1] if n[1] > 0 else m[1][:, ::-1]; mk = lambda k, c, c2: P((m[0], F[k]), 'cloth', c, c2, tone=.08, soft=.18, r=.92, two=True, uv='box', ao=.7); return [mk(~red, 0xd8c8b0, 0xf4e8d4), mk(red, 0xa82430, 0xd03a40)]
@thing('towel')
def towel1(): return towel([(1, 2), (12, 13), (3, 3.6), (10.4, 11)], seed=1)
@thing('towelred')
def towel2(): v = towel([], w=3.4, drop=3.4, seed=2); v[0].c = lin(0xa82430); v[0].c2 = lin(0xd83c40); return v[:1]
@thing('gingham')
def gingham():
    """a red checked cloth over an edge (as the towel), 7 wide"""
    w, over, drop, nx = 7.0, 3.0, 5.0, 21; pr = [(-over, .06), (-over * .66, .09), (-over * .33, .07), (-.1, .09), (.12, -.1), (.16, -drop * .25), (.2, -drop * .5), (.2, -drop * .75), (.16, -drop)]; v = []
    for j, (z, y) in enumerate(pr):
        for i in range(nx): u = i / (nx - 1); k = max(j - 3, 0) / 5; v.append(((u - .5) * w, y + .12 * np.sin(u * 9) * (j == 8), z + np.sin(u * 16) * .3 * k + .03))
    v = A(v); F = quads(9, nx); n = np.cross(v[F[0][1]] - v[F[0][0]], v[F[0][2]] - v[F[0][0]]); F = F if n[1] > 0 else F[:, ::-1]; o = []; col = {0: (0xe8dccc, 0xfaf0e2), 1: (0xc05058, 0xdc7276), 2: (0x9a1a24, 0xc4303a)}; lo = F.min(1); ci, cj = lo % nx, lo // nx; k = (ci % 2) + (cj % 2)
    for q, (a, b) in col.items(): o.append(P((v, F[k == q]), 'cloth', a, b, tone=.06, soft=.16, r=.92, two=True, uv='box', ao=.7))
    return o
@thing('cauldron')
def cauldron():
    """the big one on the embers: 14.8 across, its bottom at 2.5, its rim at 10.9"""
    o = panels([(0, 2.5), (4.0, 2.55), (6.0, 2.9), (6.9, 3.6), (7.25, 4.6), (7.4, 6.4), (7.4, 8.3), (7.3, 10.2)], 34, .1, 91); i = cut(lathe([(7.0, 10.6), (6.8, 9.8), (6.75, 9.0)], 40, 0), 90, .06, .5, 92); so = cut(lathe([(6.8, 9.6), (3.5, 9.7), (0, 9.62)], 30, 10), 90, .05, .5, 93)
    rim = tube([(np.sin(a) * 7.35, 10.55 + .06 * np.sin(a * 5), np.cos(a) * 7.35) for a in np.linspace(0, TAU, 41)], .52, 7, close=False); H = [tube(spline([(s * 7.5, 8.2, -2.2), (s * 8.4, 8.5, -2.0), (s * 9.3, 9.0, -1.0), (s * 9.3, 9.0, 1.0), (s * 8.4, 8.5, 2.0), (s * 7.5, 8.2, 2.2)], 14), .42, 7) for s in (1, -1)]; pl = [move(cut(box(.3, 2.2, 1.6, .1, 1), 24, .02), (s * 7.5, 8.2, z)) for s in (1, -1) for z in (-2.3, 2.3)]
    return [cu(o, 0x9a4e2a, COP, grad=(0, .6), r=.26), copper(i, 0x7a4a34), P(so, 'glaze', 0xa03a18, 0xc85a28, tone=.14, r=.25), copper(rim, 0xf0a878, r=.24), *[P(h, 'copper', 0xc8844e, tone=.2, r=.3, metal=1) for h in H], *[copper(q, 0x8a4c30) for q in pl], rivets([(s * 7.72, 8.2 + dy, z) for s in (1, -1) for z in (-2.3, 2.3) for dy in (-.7, .7)], .2, (1, 0, 0))]
@thing('lid')
def lid():
    o = panels([(2.4, -.06), (2.52, .02), (2.3, .3), (1.5, .72), (.5, .94), (.2, 1.0)], 20, .03, 3); k = panels([(.2, .98), (.22, 1.1), (.42, 1.26), (.42, 1.42), (.24, 1.54), (0, 1.56)], 10); return [cu(o, COP), cu(k, 0xf0a878), cu(ring(2.5, .02, .07, 20, 3), 0xf0a070, r=.2, ao=.2)]
@thing('saucepan')
def saucepan():
    """hanging: the hook at 0, the pan below it, looking to +z. radius 1.7"""
    r = 1.7; y = -3 - r * .8; T = dict(r=(PI / 2, 0, 0), t=(0, y, -.55)); o = panels([(0, -.05), (r * .88, 0), (r * .985, .13), (r, 1.2)], 18, .015, 4); i = panels([(r * .97, 1.22), (r * .95, .17), (r * .84, .08), (0, .02)], 18, 0, 5)
    H = P(tube(spline([(0, y + r * .98, .5), (0, y + r + .9, .42), (0, -1.2, .1), (0, -.35, 0)], 7), [.22, .19, .16, .15, .15, .17, .2], 5, flat=.5), 'iron', 0x4a3530, tone=.18, r=.5, metal=.7)
    eye = P(tube([(np.sin(a) * .24, -.2 + np.cos(a) * .26, 0) for a in np.linspace(0, TAU, 7)], .07, 3, close=False), 'iron', IRON_, r=.5, metal=.8); return [cu(move(o, **T), COP, ao=.6), cu(move(i, **T), 0xc8703e, r=.3, ao=.7), cu(move(ring(r * .99, 1.22, .085, 18, 3), **T), 0xf6b088, r=.2, ao=0), rivets([(-.2, y + r * .93, .62), (.2, y + r * .93, .62)], .1, (0, -1, 0)), H, eye]
@thing('casserole')
def casserole():
    """a wide low pan with its lid, 4.6 across"""
    o = panels([(0, 0), (2.0, 0), (2.2, .16), (2.26, 1.06), (2.36, 1.2)], 20, .02, 6)
    return [cu(o, COPD, COP), cu(ring(2.36, 1.24, .09, 20, 3), 0xf0a070, r=.2, ao=.2), *placed(lid(), (0, 1.28, 0), (0, .7, 0), .9), *[P(loop((s * 2.24, .9, 0), (s, 0, 0), 1.3, .7, .12), 'copper', BRASS, r=.3, metal=1) for s in (1, -1)]]
@thing('skillet')
def skillet():
    """a black pan on the stove (or in somebody's hand): the middle of its bottom at 0, the handle along +z. radius 2.4"""
    o = lathe([(0, 0), (1.7, 0), (2.0, .15), (2.4, .78), (2.5, .86), (2.42, .92)], 38, 18); i = lathe([(2.42, .92), (2.28, .76), (1.88, .22), (1.6, .12), (0, .12)], 32, 14); H = tube(spline([(0, .55, 2.15), (0, .75, 2.8), (0, 1.15, 4.4), (0, 1.32, 5.9), (0, 1.3, 6.5)], 14), [.34, .26, .24, .25, .27, .29, .3, .3, .3, .3, .31, .33, .3, .16], 7, flat=.5, side=(1, 0, 0))
    return [iron(cut(o, 130, .03, 1.2, 7), 0x26222a, uv='round'), iron(cut(i, 110, .03, 1.4, 8), 0x3a333c, r=.36, uv='round'), iron(H, 0x2a2026), rivets([(-.16, .62, 2.36), (.16, .62, 2.36)], .1, (0, .4, -1))]
@thing('skilletB')
def skillet_b():
    """the pan that somebody swings or throws, seen from close by (art/targets/p3): polished iron whose bed is beaten out in broad planes, some catching the lamp; a bright rim, a riveted steel strap, a long handle with an eye. As 'skillet': radius 2.4, handle along +z"""
    o = panels([(0, 0), (1.62, 0), (1.8, .04), (2.0, .16), (2.26, .56), (2.42, .84), (2.5, .92)], 26, .015, 3); w = panels([(2.42, .92), (2.3, .76), (2.08, .4), (1.9, .2), (1.74, .13)], 26, .012, 4)
    n = 9; a = (np.arange(n) + .5 * np.random.default_rng(6).random(n)) / n * TAU; tones = [0x2a2632, 0x4a444f, 0xa39aa6, 0x6b6470, 0x2f2a35, 0x3f3843, 0x8d8390, 0x37313b, 0x241f29]; bed = []
    for k in range(n):
        a0, a1 = a[k], a[(k + 1) % n] + (TAU if k == n - 1 else 0); m = 4; q = np.linspace(a0, a1, m); ri = np.stack([np.sin(q) * 1.76, np.full(m, .128), np.cos(q) * 1.76], -1); v = np.concatenate([[[.12, .2, -.1]], ri]); f = [(0, i + 1, i + 2) for i in range(m - 1)]
        bed.append(P((v, A(f)), 'iron', tones[k], tone=.05, hue=.4, soft=.16, r=.26, metal=.8, uv='round', ao=.35, seed=k))
    H = tube(spline([(0, .62, 2.3), (0, .8, 2.9), (0, 1.15, 4.4), (0, 1.34, 5.9), (0, 1.34, 6.7)], 13), [.3, .27, .27, .3, .34, .36, .36, .35, .34, .34, .35, .33, .16], 8, flat=.55, side=(1, 0, 0))
    strap = tube(spline([(0, .5, 2.16), (0, .72, 2.75), (0, .98, 3.7)], 6), [.42, .4, .34, .32, .32, .3], 6, flat=.5, side=(1, 0, 0)); eye = ring(.17, 0, .055, 10); eye = move(eye, (0, 1.42, 6.42), (.02, 0, 0))
    return [iron(o, 0x201c26, r=.34, uv='round'), iron(w, 0x3b3540, c2=0x2a2530, r=.28, uv='round'), *bed, P(ring(2.47, .92, .06, 30), 'iron', 0xd8ccd0, tone=.1, r=.16, metal=1, ao=.3), iron(H, 0x231d26, r=.4), P(strap, 'iron', 0x8b838d, tone=.12, r=.24, metal=1), P(eye, 'iron', 0xb9aeb6, r=.2, metal=1), rivets([(-.2, .66, 2.5), (.2, .66, 2.5), (0, .92, 3.35)], .09, (0, 1, -.3))]
@thing('ladle')
def ladle():
    """hanging from 0"""
    b = cut(move(lathe([(0, 0), (.6, .1), (.95, .45), (1.05, .95), (.98, .98), (.86, .5), (.5, .2), (0, .14)], 22, 18), (0, -6.6, .35), (.35, 0, 0)), 90, .02, 1.5, 9); H = tube(spline([(0, -5.75, -.55), (0, -4.4, -.22), (0, -1.2, 0), (0, -.35, 0), (0, -.05, .22), (0, -.3, .42)], 14), .12, 5, flat=.55, side=(1, 0, 0)); return [copper(b, r=.28), P(H, 'iron', 0x8f8a92, tone=.14, r=.35, metal=1)]
@thing('skimmer')
def skimmer():
    b = cut(move(lathe([(0, 0), (.8, .06), (1.2, .22), (1.24, .3), (.8, .16), (0, .1)], 22, 12), (0, -6.4, 0), (1.35, 0, 0)), 60, .02, 1.5, 10); H = tube(spline([(0, -5.2, .05), (0, -3.6, .02), (0, -1.2, 0), (0, -.35, 0), (0, -.05, .22), (0, -.3, .42)], 14), .11, 5, flat=.55, side=(1, 0, 0)); return [P(b, 'copper', BRASS, tone=.22, r=.3, metal=1), P(H, 'iron', 0x8f8a92, tone=.14, r=.35, metal=1)]
@thing('lamp')
def lamp_():
    """a pendant lamp: the bulb at 0, a bell of hammered bronze over it, a short stem above (the chain is the set's)"""
    n = 13; o = lathe([(3.62, -.72), (3.74, -.62), (3.66, -.46), (2.62, .42), (1.5, 1.2), (1.14, 1.5), (1.1, 2.42), (.96, 2.62), (.5, 2.72)], n); i = lathe([(.3, 1.72), (1.02, 1.5), (1.46, 1.06), (2.5, .28), (3.4, -.5), (3.62, -.72)], n)
    s = lathe([(.5, 2.7), (.42, 3.02), (.2, 3.24), (.2, 3.6), (0, 3.62)], 8); neck = lathe([(1.14, 1.98), (1.24, 2.04), (1.24, 2.2), (1.12, 2.26)], n); sock = lathe([(.34, 1.7), (.34, .74), (.44, .66), (.4, .5), (0, .46)], 7)
    return [P(o, 'copper', 0x5e3018, 0x9a5630, tone=.16, soft=.24, hue=.35, r=.34, metal=1, uv='round', flat=True), P(i, 'copper', 0xa84e16, 0xf0a044, tone=.12, r=.55, metal=.25, e=.95, uv='round', grad=(.0, .9), ao=0, flat=True), P(s, 'copper', 0x5a3828, tone=.2, r=.4, metal=1), P(neck, 'copper', 0xb87a42, tone=.12, r=.3, metal=1), P(sock, 'copper', 0x8a5a2a, r=.4, metal=1, e=.3, ao=0), P(cut(ball(.6, (1, 1.15, 1), 12), 44), 'plain', 0xffd488, tone=.03, r=.6, e=4.6, ao=0)]
@thing('lantern')
def lantern():
    """a wall lantern: the flame at 0, six-sided, hanging from a ring at y 3.1"""
    n = 6; a = np.arange(n) / n * TAU + PI / 6; pt = lambda r, y: np.stack([np.sin(a) * r, np.full(n, y), np.cos(a) * r], -1); lo, hi = pt(1.05, -1.5), pt(1.5, 1.3); g = []; 
    for i in range(n): j = (i + 1) % n; g.append((A([lo[i], lo[j], hi[j], hi[i]]) * [.97, 1, .97], A([(0, 1, 2), (0, 2, 3)])))
    fr = [tube([lo[i], hi[i]], .1, 4) for i in range(n)] + [tube([p[i], p[(i + 1) % n]], .1, 4) for p in (lo, hi, (lo * .45 + hi * .55)) for i in range(n)]; top = lathe([(1.85, 1.22), (1.9, 1.34), (1.1, 1.95), (.62, 2.2), (.7, 2.4), (.42, 2.62), (.12, 2.72), (0, 2.75)], 6); bot = lathe([(0, -2.25), (.16, -2.2), (.3, -1.95), (.75, -1.75), (1.2, -1.62), (1.2, -1.48), (0, -1.44)], 6); ring = tube([(np.sin(q) * .3, 2.98 + np.cos(q) * .3, 0) for q in np.linspace(0, TAU, 9)], .07, 4, close=False)
    turn = lambda m: (rot(m[0], (0, PI / 6, 0)), m[1]); return [P(join(g), 'glaze', 0xffb45a, 0xffd896, tone=.18, soft=.3, r=.3, e=2.4, ao=0), iron(join(fr), 0x241d22, ao=.4), iron(turn(top), 0x3a2c2a), iron(turn(bot), 0x2c2226), iron(ring, ao=0), P(cut(ball(.42, (1, 1.7, 1), 10), 36), 'plain', 0xffe2b0, tone=.03, e=13, ao=0)]


# ------------------------------------------------------------------------------------------------------------------------- glass and china
def glass(m, c, c2=None, **k): return P(m, 'glaze', c, c2, tone=k.pop('tone', .16), soft=.22, hue=1.2, r=k.pop('r', .10), uv='round', **k)
def blown(prof, wide=8, narrow=.2, amp=.0, seed=0):
    """blown glass: broad upright panes with a narrow bevel between them (the bevels catch the light: tall crisp streaks)"""
    v, f = lathe(prof, wide * 2); a = np.arctan2(v[:, 0], v[:, 2]); k = np.round(a / TAU * wide * 2).astype(int); st = TAU / wide; q = np.floor_divide(k, 2) * st + np.where(k % 2 == 0, st * narrow * .5, st * (1 - narrow * .5)); r = np.hypot(v[:, 0], v[:, 2]); return np.stack([np.sin(q) * r, v[:, 1], np.cos(q) * r], -1), f
def bottle(prof, n, lvl, inside, inside2, wall, wall2, seed, glow=.12):
    """a bottle one sees into: up to `lvl` it is full (the light glows through), above that it is only dark glass"""
    P0 = [list(q) for q in prof]; r = float(np.interp(lvl, [q[1] for q in P0], [q[0] for q in P0])); lo = [q for q in P0 if q[1] < lvl] + [[r, lvl]]; up = [[r, lvl]] + [q for q in P0 if q[1] > lvl]
    return [glass(blown(lo), inside, inside2, tone=.03, e=glow, r=.06, grad=(.05, .95)), glass(blown(up), wall2, wall, tone=.03, r=.05, e=.015)]
def cork(y, r, h=.5): return P(cut(lathe([(r, y), (r * 1.06, y + h * .7), (r * .8, y + h), (0, y + h)], 9), 22), 'wood', 0xb07a44, tone=.14, r=.8)
def label(prof, y0, y1, c=0xc8a876, wide=2.1, stripe=0x8a2a22, ink=0x4a2c20):
    """a paper label on a turned bottle: a thin coloured border, a diamond, two lines of print"""
    P0 = A(prof, float); h = y1 - y0; at = lambda y, a, d=.025: np.stack([(np.interp(y, P0[:, 1], P0[:, 0]) + d) * np.sin(a), np.broadcast_to(y, np.shape(a)), (np.interp(y, P0[:, 1], P0[:, 0]) + d) * np.cos(a)], -1)
    ys = A([y0, y0 + .08 * h, y0 + .5 * h, y1 - .08 * h, y1]); a = np.linspace(-wide / 2, wide / 2, 7); v = np.stack([at(y, a) for y in ys], 0).reshape(-1, 3); f = quads(5, 7, flip=True); q = f // 7; band = ((q.min(1) == 0) | (q.max(1) == 4)); o = [P((v, f[~band]), 'brush', c, tone=.05, r=.8, ao=.4), P((v, f[band]), 'brush', stripe, tone=.08, r=.8, ao=.4)]
    w = a[1] - a[0]; d = np.concatenate([at(y0 + .64 * h, A([-.7 * w, 0, .7 * w]), .034), at(y0 + .84 * h, A([0.]), .034), at(y0 + .44 * h, A([0.]), .034)]); o.append(P((d, A([(0, 1, 3), (1, 2, 3), (1, 0, 4), (2, 1, 4)])), 'brush', stripe, tone=.16, r=.7, ao=0))
    for y, k in ((.30, 2), (.17, 1)): b = a[3 - k:4 + k]; l = np.concatenate([at(y0 + y * h, b, .034), at(y0 + (y + .06) * h, b, .034)]); n = len(b); o.append(P((l, A([t for i in range(n - 1) for t in ((i, i + 1, n + i + 1), (i, n + i + 1, n + i))])), 'brush', ink, tone=.05, r=.8, ao=0))
    return o
OIL = [(0, 0), (.7, 0), (.81, .14), (.8, 2.5), (.68, 3.0), (.42, 3.4), (.3, 3.8), (.28, 4.6), (.38, 4.68), (.38, 4.84), (.27, 4.88)]
@thing('oil')
def oil(): return [*bottle(OIL, 100, 3.15, 0xa86408, 0xf0b028, 0x55601e, 0x8a9440, 20, .02), *label(OIL[2:6], .7, 2.1, 0xc9a56a), cork(4.85, .24)]
@thing('green')
def green(): return [*bottle(OIL, 96, 3.3, 0x0c3014, 0x2c7a34, 0x1c4a24, 0x3a7c40, 21, .02), *label(OIL[2:6], .7, 2.2, 0xc4ab7c, 2.2, 0x2a4a30), cork(4.85, .24)]
@thing('wine')
def wine(): return [*bottle(OIL, 96, 3.3, 0x38060e, 0x8a1c28, 0x3c5028, 0x5a6c38, 22, .02), *label(OIL[2:6], .7, 2.2, 0xcbb48c, 2.2, 0x9a6a22), P(lathe([(.3, 3.75), (.4, 4.66), (.4, 4.9), (0, 4.94)], 9), 'brush', 0x8a1a1e, r=.4)]
FIA = [(0, 0), (.9, 0), (1.5, .5), (1.72, 1.4), (1.5, 2.3), (.9, 3.1), (.45, 3.8), (.34, 5.2), (.46, 5.3), (.46, 5.5), (.3, 5.54)]
@thing('fiasco')
def fiasco():
    """the round-bellied bottle in its straw"""
    g = blown(FIA, 9); ro = []; 
    for k in range(7):
        y = .12 + k * .36; r = np.interp(y, [q[1] for q in FIA[1:6]], [q[0] for q in FIA[1:6]]) + .12; ro.append(tube([(np.sin(a) * (r + .03 * np.sin(a * 5 + k)), y + .05 * np.sin(a * 3 + k), np.cos(a) * (r + .03 * np.sin(a * 5 + k))) for a in np.linspace(0, TAU, 14)], .22, 4, close=False))
    up = tube(spline([(1.35, 2.3, 0), (1.0, 3.4, 0), (.6, 4.4, 0), (.42, 5.0, 0)], 8), .1, 4); return [glass(g, 0x16341a, 0x3f7a38, tone=.03, e=.02), P(join(ro), 'sack', 0xb8863a, 0xe0b45e, tone=.24, r=.85, uv='round', tile=.7), P(up, 'sack', 0xc89a4c, r=.85), cork(5.5, .28, .6)]
@thing('mill')
def mill():
    """the pepper mill: 3.2 high, .45 in radius at its foot; its wood takes any colour"""
    pr = [(0, 0), (.44, 0), (.46, .08), (.45, .26), (.36, .4), (.28, .75), (.27, 1.05), (.33, 1.35), (.36, 1.6), (.31, 1.9), (.33, 2.08), (.42, 2.2)]; hd = [(.42, 2.32), (.44, 2.44), (.42, 2.62), (.33, 2.8), (.18, 2.92), (.1, 2.95)]
    return [P(cut(lathe(pr, 26, 34), 250, .006, 3, 61), 'wood', 0xffffff, 0xffffff, tone=.13, r=.34, uv='round', tile=.35, tag='body'), P(cut(lathe(hd, 26, 14), 130, .006, 3, 62), 'wood', 0xffffff, tone=.13, r=.32, uv='round', tile=.35, tag='body'), brass(lathe([(.41, 2.19), (.46, 2.2), (.47, 2.26), (.46, 2.32), (.41, 2.33)], 24)), brass(lathe([(.45, .1), (.49, .11), (.49, .2), (.45, .21)], 24)), brass(move(ball(.17, (1, .85, 1), 12), (0, 3.06, 0))), brass(lathe([(.14, 2.9), (.13, 2.96), (.07, 3.0)], 12))]
@thing('rollingpin')
def rollingpin():
    """along x, 4.6 the body (radius .42), turned handles beyond"""
    t = lambda m: rot(m[0], (0, 0, -PI / 2)); B = lathe([(0, -2.3), (.33, -2.3), (.4, -2.2), (.42, -1.6), (.435, 0), (.42, 1.6), (.4, 2.2), (.33, 2.3), (0, 2.3)], 20, 20); o = [P(cut((t(B), B[1]), 170, .006, 2, 63), 'wood', 0xc89454, 0xe8c084, tone=.12, r=.5, uv='box', tile=.5)]
    for s in (1, -1): q = lathe([(.12, 2.28), (.13, 2.42), (.21, 2.62), (.24, 2.85), (.17, 3.1), (.2, 3.28), (.17, 3.42), (0, 3.46)], 12, 10); v = t(q) * [s, 1, 1]; o.append(P((v, q[1] if s > 0 else q[1][:, ::-1]), 'wood', 0x8a4e26, 0xa8683a, tone=.14, r=.45, uv='box', tile=.5))
    return o
@thing('jug')
def jug(): return [P(cut(lathe([(0, 0), (.95, 0), (1.4, .6), (1.55, 1.5), (1.2, 2.5), (.8, 3.1), (.78, 3.6), (1.0, 3.9), (.9, 3.94), (.66, 3.5), (.6, 3.2), (0, 3.0)], 24, 31), 170, .02, 1.3, 24), 'glaze', 0x2f6a5a, 0xe8dcc0, tone=.1, r=.2, uv='round', grad=(.45, .6)), P(tube(spline([(.75, 3.3, 0), (1.5, 3.5, 0), (2.0, 2.7, 0), (1.5, 1.7, 0)], 9), [.17, .18, .18, .18, .17, .17, .16, .15, .13], 6), 'glaze', 0xe0d2b4, r=.2)]
@thing('jar')
def jar():
    """a glazed jar under a wooden lid, 2.1 across, 2.9 high; its body can be any colour"""
    return [P(cut(lathe([(0, 0), (.86, 0), (1.0, .2), (1.06, 1.1), (.98, 1.9), (.7, 2.25), (.68, 2.5), (.78, 2.58), (.6, 2.62)], 22, 22), 120, .018, 1.4, 25), 'glaze', 0xffffff, tone=.12, r=.2, uv='round', tag='body'), P(cut(lathe([(.8, 2.55), (.84, 2.7), (.7, 2.86), (.26, 2.92), (.22, 3.06), (.26, 3.2), (0, 3.26)], 14, 14), 50), 'wood', 0x8a5c34, 0xb88650, tone=.16, r=.7)]
@thing('crock')
def crock():
    """a jar with a cloth tied over it"""
    top = cut((lambda m: (m[0] * np.stack([1 + .09 * np.sin(np.arctan2(m[0][:, 0], m[0][:, 2]) * 9) * ss(2.5, 2.1, m[0][:, 1]), np.ones(len(m[0])), 1 + .09 * np.sin(np.arctan2(m[0][:, 0], m[0][:, 2]) * 9) * ss(2.5, 2.1, m[0][:, 1])], -1), m[1]))(lathe([(1.1, 1.95), (.95, 2.2), (.78, 2.42), (.82, 2.62), (.6, 2.78), (0, 2.82)], 36, 14)), 110); return [P(cut(lathe([(0, 0), (.86, 0), (1.02, .2), (1.1, 1.0), (1.0, 1.9), (.74, 2.3), (.7, 2.5)], 22, 18), 100, .018, 1.4, 26), 'glaze', 0xffffff, tone=.12, r=.22, uv='round', tag='body'), P(top, 'cloth', 0xb8302a, 0xd84a38, tone=.14, r=.9), P(tube([(np.sin(a) * .8, 2.42, np.cos(a) * .8) for a in np.linspace(0, TAU, 13)], .07, 4, close=False), 'sack', 0xd8c090, r=.9)]
def ware(r, lower=False, seg=17):
    """a plate as thrown on the wheel: a foot, a hollow, a lip that catches the light. lower: one that stands under others in a stack (what nobody sees is left out)"""
    lip = [(r * .86, .0), (r * .955, .11), (r, .27)]          # (seen from the floor a stack is all undersides, dusky and close together, each with a bright rim; from above the rims lie on each other: no black slots between them)
    return lathe(lip + [(r * .8, .305)], seg) if lower else lathe(lip + [(r * .93, .3), (r * .64, .12), (0, .09)], seg)
CHINA = dict(tone=.05, soft=.5, r=.2, uv='round', ao=.3, grad=(.12, .92))
def china(i): return [(0x93604e, 0xf2e2cc), (0x885848, 0xeadac4), (0x9a6a58, 0xf6e8d6), (0x8e5e4c, 0xe8d4be)][i % 4]          # (dusky rose below, cream at the rim)
def plate(r=2.0, seed=0, n=66): return cut(lathe([(0, .0), (r * .55, .0), (r * .62, .05), (r * .98, .27), (r, .33), (r * .95, .35), (r * .62, .13), (r * .5, .1), (0, .1)], 26, 0), n, 0, 1, seed)
@thing('plates')
def plates():
    """a stack of eight"""
    rs = np.random.default_rng(3); o = []
    for i in range(8): o.append(P(move(ware(2.0 * (1 - .012 * i), i < 7, 15), (rs.normal(0, .045), i * .29, rs.normal(0, .045)), (0, rs.random() * 6, 0)), 'glaze', *china(i), **CHINA))
    return o
def fineware(r, lower=False, seg=30):
    """the same plate for the stack the lens stands beside in the opening: thrown rounder, its lip a rolled edge that takes the light in one thin line"""
    lip = [(r * .80, .0), (r * .93, .06), (r * .985, .145), (r, .215), (r * .985, .28)]
    return lathe(lip + [(r * .80, .262)], seg) if lower else lathe(lip + [(r * .93, .275), (r * .66, .13), (r * .3, .09), (0, .085)], seg)
@thing('platesF')
def platesF():
    """a stack of eight, for close pictures"""
    rs = np.random.default_rng(3); o = []
    for i in range(8): o.append(P(move(fineware(2.0 * (1 - .006 * i), i < 7), (rs.normal(0, .035), i * .29, rs.normal(0, .035)), (0, rs.random() * 6, 0)), 'glaze', *china(i), **{**CHINA, 'soft': 1, 'tone': .025}))
    return o
@thing('plates4')
def plates4(): return [P(move(ware(2.0, i < 3, 15), (.05 * np.sin(i * 2), i * .29, .05 * np.cos(i * 3)), (0, i * 1.7, 0)), 'glaze', *china(i + 1), **CHINA) for i in range(4)]
@thing('plate')
def plate1(): return [P(plate(2.0, 1, 100), 'glaze', 0xf4ecde, tone=.06, r=.18, uv='round', ao=.25), P(tube([(np.sin(a) * 1.72, .27, np.cos(a) * 1.72) for a in np.linspace(0, TAU, 27)], .07, 3, close=False, flat=.5), 'glaze', 0x2f5f9a, tone=.12, r=.2, ao=0)]
@thing('bowl')
def bowl(): return [P(lathe([(.9, 0), (1.0, .14), (1.55, .52), (1.95, 1.05), (2.12, 1.5), (2.2, 1.56), (2.08, 1.6), (1.6, .78), (0, .24)], 15), 'glaze', 0xd8c6a2, 0xf0e6d2, tone=.03, soft=.7, r=.2, uv='round')]
@thing('cup')
def cup(): return [P(cut(lathe([(0, 0), (.42, 0), (.5, .1), (.72, .7), (.74, 1.0), (.66, 1.0), (.6, .6), (.4, .16), (0, .14)], 16, 16), 80), 'glaze', 0xf2e8d8, tone=.08, r=.2), P(tube(spline([(.66, .8, 0), (1.05, .8, 0), (1.02, .42, 0), (.62, .3, 0)], 7), .07, 4), 'glaze', 0xf2e8d8, r=.2)]
@thing('winecup')
def winecup(wine=True):
    """a glass of red wine, 3 high: deep red with the light gathered in it, clear dusky glass above with crisp upright streaks, a bright lip, a thin stem on a round foot"""
    bowl = [(.09, 1.28), (.34, 1.42), (.58, 1.72), (.69, 2.1), (.67, 2.5), (.56, 3.0)]; lvl = 2.3; r = float(np.interp(lvl, [q[1] for q in bowl], [q[0] for q in bowl])); lo = [q for q in bowl if q[1] < lvl] + [(r, lvl)]; up = [(r, lvl)] + [q for q in bowl if q[1] > lvl]
    CL, CL2 = 0x54383e, 0x8a686a
    o = [glass(blown(lo, 6), 0x6a0816 if wine else CL, 0xb4182a if wine else CL2, tone=.05, r=.05, e=.09 if wine else .012, grad=(.1, .95)), glass(blown(up, 6), CL, CL2, tone=.05, r=.04, e=.012, two=True)]
    if wine: o.append(P(lathe([(r * .97, lvl), (0, lvl)], 10), 'plain', 0x8a1020, 0xa81c2c, tone=.08, r=.15, e=.05, ao=1))
    o.append(P(ring(.555, 3.0, .035, 12, 3), 'plain', 0xf4d4b8, tone=.05, r=.1, e=.22, ao=1)); o.append(glass(lathe([(.62, 0), (.6, .06), (.14, .14), (.06, .3), (.055, 1.1), (.1, 1.3)], 9), 0x7a5c60, 0xb49490, tone=.05, r=.05, e=.012))
    return o


# ------------------------------------------------------------------------------------------------------------------------- wood, straw, sacks
def board(w, h, d, seed=0, bev=.06, n=36, wear=.03): return cut(box(w, h, d, bev, 1), n, wear, .8, seed)
@thing('barrel')
def barrel():
    """5.2 round, 13 high: staves, each one bent and worn on its own, four iron hoops (a flat of them on every stave, their edges rubbed bright), sunken heads"""
    N = 16; rs = np.random.default_rng(5); o = []; H = 13.0; R = lambda y: 4.15 + 1.1 * np.sin(PI * np.clip(y / H, 0, 1)) ** 1.0; cols = [0x6e4426, 0x7e5230, 0x5c3820, 0x8a5c36, 0x744a2a]
    for i in range(N):
        a0, a1 = (i + .03) / N * TAU, (i + .97) / N * TAU; ys = np.linspace(0, H, 5); q = rs.normal(0, .035); v = []
        for y in ys:
            for t, dr in ((0, -.10), (.14, .02), (.86, .02), (1, -.10)): a = a0 + (a1 - a0) * t; r = R(y) + dr + q; v.append((np.sin(a) * r, y + (rs.normal(0, .06) if y in (0, H) else 0), np.cos(a) * r))
        for y in (0, H):                                                             # the top of the stave, and down inside to the head
            for t in (0, 1): a = a0 + (a1 - a0) * t; r = R(y) - .55; v.append((np.sin(a) * r, y, np.cos(a) * r))
        v = A(v); f = quads(5, 4, flip=True).tolist(); f += [(0, 20, 21), (0, 21, 3), (16, 23, 22), (16, 19, 23)]; d = len(v); v = np.concatenate([v, v[[22, 23]] - [0, .9, 0]]); f += [(22, d + 1, d), (22, 23, d + 1)]; o.append(P((v, A(f)), 'wood', cols[rs.integers(5)], tone=.14, soft=.2, r=.72, uv=None or 'up', tag='stave', seed=i))
    for y in (1.1, 3.5, 9.5, 11.9): o.append(iron(lathe([(R(y - .42) + .03, y - .42), (R(y - .42) + .17, y - .35), (R(y + .42) + .17, y + .35), (R(y + .42) + .03, y + .42)], N, 0), 0x463a3e, uv='round', r=.42, flat=True)); o.append(rivets([(np.sin(q) * (R(y) + .16), y, np.cos(q) * (R(y) + .16)) for q in (2.6, 2.75)], .12, (.5, 0, -.8)))
    for s, y in ((1, H - .85), (-1, .85)):
        for k in range(5): x0, x1 = -3.9 + k * 1.56 + .04, -3.9 + (k + 1) * 1.56 - .04; q = [(x, np.sqrt(max(3.9 ** 2 - x * x, .0))) for x in np.linspace(x0, x1, 4)]; v = A([(x, y, -z) for x, z in q] + [(x, y, z) for x, z in q[::-1]]); f = A([(0, i, i + 1) for i in range(1, 7)]); o.append(P((v, f if s < 0 else f[:, ::-1]), 'wood', mix(cols[(k * 2) % 5], 0xc08a50, .35), tone=.1, r=.8, uv='z', ao=.25)) if s > 0 else None
    q = np.linspace(0, TAU, 13)[:-1]; o.append(P((np.concatenate([[(0, H - .97, 0)], np.stack([np.sin(q) * 4.0, q * 0 + H - .97, np.cos(q) * 4.0], 1)]), A([(0, 1 + i, 1 + (i + 1) % 12) for i in range(12)])), 'wood', 0x2a1810, r=.95, ao=0))          # (behind the joints of the head: dark, not a hole)
    return o
@thing('crate')
def crate():
    """an open fruit crate, 6 x 4 x 5: slats with gaps, corner posts, nails; empty"""
    rs = np.random.default_rng(8); W, H, D = 6.0, 4.0, 5.0; C = [0xa87a48, 0xb88a56, 0x94683a, 0xc49a66, 0x9e7244]; o = []; nails = []
    def slat(w, h, d, at, r=(0, 0, 0), i=0): o.append(P(move(board(w, h, d, rs.integers(999), .05, 16, .04), at, A(r) + rs.normal(0, .012, 3)), 'wood', C[rs.integers(5)], tone=.12, soft=.2, r=.8, uv='x' if w > d else 'z'))
    for k in range(3):
        y = .72 + k * 1.28
        for s in (1, -1): slat(W, 1.08, .26, (0, y, s * D / 2)); slat(.26, 1.08, D - .3, (s * (W / 2 - .14), y, 0)); nails += [(x, y + q, s * (D / 2 + .14)) for x in (-W / 2 + .4, W / 2 - .4) for q in (-.25, .25)]
    for x in (-1, 1):
        for z in (-1, 1): slat(.6, H, .6, (x * (W / 2 - .55), H / 2, z * (D / 2 - .4)))
    for k in range(4): slat(1.36, .24, D - .3, (-W / 2 + .75 + k * 1.5, .16, 0))
    o.append(iron(join([move((aim(ball(.09, (1, .5, 1), 6)[0], (0, 0, np.sign(p[2]))), ball(.09, (1, .5, 1), 6)[1]), p) for p in nails]), ao=0)); return o
@thing('basket')
def basket():
    """woven, 6.8 across the rim, 2.3 high, two handles; empty"""
    a = np.arange(22) / 22 * TAU; ys = np.arange(7); prof = [(2.25, .0), (2.6, .5), (3.0, 1.1), (3.25, 1.7), (3.35, 2.25)]; v = []                      # the rods go in and out of the stakes
    for i, q in enumerate(a):
        for k in ys: y = .02 + k * .38; r = np.interp(y, [w[1] for w in prof], [w[0] for w in prof]) + .15 * (1 if (i + k) % 2 else -1); v.append((np.sin(q) * r, y, np.cos(q) * r))
    v = A(v); f = quads(22, 7, wrap=True); inn = v * [.93, 1, .93]; rim = [tube([(np.sin(q) * (3.4 + d), 2.34 + .06 * np.sin(q * 12 + p), np.cos(q) * (3.4 + d)) for q in np.linspace(0, TAU, 21)], .2, 4, close=False) for d, p in ((-.1, 0), (.12, PI))]
    H = [tube(spline([(s * 3.4, 2.2, -.9), (s * 3.9, 3.2, -.6), (s * 3.95, 3.45, .1), (s * 3.9, 3.2, .7), (s * 3.4, 2.2, .9)], 8), .17, 4) for s in (1, -1)]; bot = lathe([(0, .08), (2.3, .08)], 14); return [P((v, f), 'sack', 0x8a5c28, 0xcc984c, tone=.22, soft=.2, r=.8, uv='round', tile=.5), P((inn, f[:, ::-1]), 'sack', 0x6a4420, 0xa87838, tone=.2, r=.85, uv='round', tile=.5), P(join(rim + H), 'wood', 0xa8743a, tone=.2, r=.75), P((bot[0], bot[1][:, ::-1]) if np.cross(*(bot[0][bot[1][0]][1:] - bot[0][bot[1][0]][0]))[1] < 0 else bot, 'sack', 0x6a4822, r=.9)]
def sackshape(h=6.0, w=2.7, d=2.2, seed=0, open_=False):
    t = np.linspace(0, 1, 26); pr = [(np.interp(q, [0, .04, .14, .35, .6, .78, .86, .90, .95, 1], [0, .72, .97, 1.04, .98, .72, .36, .22, .34, .46]), q * h) for q in t] + ([] if open_ else [(.30, .975 * h), (.12, .945 * h), (0, .93 * h)]); v, f = lathe(pr, 44); a = np.arctan2(v[:, 0], v[:, 2]); y = v[:, 1] / h; fold = (.10 * np.sin(a * 5 + 1.3 + seed) + .07 * np.sin(a * 9 + seed * 2)) * ss(.45, .86, y) + .05 * np.sin(a * 3 + y * 7 + seed); k = 1 + fold; sq = .5 + .5 * np.minimum(1, 1 / np.maximum(np.abs(np.sin(a)), np.abs(np.cos(a)))); v = np.stack([v[:, 0] * w * k * sq, v[:, 1] - .12 * np.sin(a * 2 + seed) * (1 - y), v[:, 2] * d * k * sq], -1); return v + noise3(v, .5, seed) * A([.25, .12, .25]) * ss(0, .1, y)[:, None], f
def mark(m, x0, y0, R, c=0xb0281e, blue=0x2c4f96):
    """the mill's mark printed on the front (z+) of a sack: a ring with four sails in it, a blue band above and below"""
    q = m[0][m[1]]; q = q[nrm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]))[:, 2] > .05]
    def on(x, y):          # the front face there: along the ray towards the sack
        a, b, d = q[:, 0], q[:, 1], q[:, 2]; den = (b[:, 1] - d[:, 1]) * (a[:, 0] - d[:, 0]) + (d[:, 0] - b[:, 0]) * (a[:, 1] - d[:, 1]); den = np.where(np.abs(den) < 1e-9, 1e-9, den); l1 = ((b[:, 1] - d[:, 1]) * (x - d[:, 0]) + (d[:, 0] - b[:, 0]) * (y - d[:, 1])) / den; l2 = ((d[:, 1] - a[:, 1]) * (x - d[:, 0]) + (a[:, 0] - d[:, 0]) * (y - d[:, 1])) / den; l3 = 1 - l1 - l2; ok = (l1 > -1e-3) & (l2 > -1e-3) & (l3 > -1e-3)
        return (np.where(ok, l1 * a[:, 2] + l2 * b[:, 2] + l3 * d[:, 2], -9)).max() + .05 if ok.any() else 0.
    dr = lambda pts: A([(x, y, on(x, y)) for x, y in pts]); o = []; n = 25; th = np.linspace(0, TAU, n); g = np.concatenate([dr([(x0 + np.sin(t) * r, y0 + np.cos(t) * r) for t in th]) for r in (R * .8, R)]); o.append(P((g, quads(2, n)), 'brush', c, tone=.06, r=.92, ao=0, two=True))
    for i in range(4):
        b = i * PI / 2 + .4; d, e = np.array([np.sin(b), np.cos(b)]), np.array([np.cos(b), -np.sin(b)]); p = dr([np.array([x0, y0]) + R * k for k in (d * .10 - e * .04, d * .22 + e * .22, d * .66 + e * .26, d * .66 - e * .02)]) + [0, 0, .01]; o.append(P((p, A([(0, 2, 1), (0, 3, 2)])), 'brush', c, tone=.06, r=.92, ao=0, two=True))
    for y1, y2 in ((y0 + R * 1.22, y0 + R * 1.36), (y0 - R * 1.36, y0 - R * 1.22), (y0 - R * 1.62, y0 - R * 1.44)): xs = np.linspace(x0 - R * 1.5, x0 + R * 1.5, 21); g = np.concatenate([dr([(x, y + .04 * np.sin(x * 3)) for x in xs]) for y in (y1, y2)]); o.append(P((g, quads(2, 21)), 'brush', blue, tone=.06, r=.92, ao=0, two=True))
    return o
@thing('sack')
def sack():
    """a flour sack, tied at the neck, 6 high"""
    return [P(cut(sackshape(seed=1), 250), 'sack', 0xb09a72, 0xe8dcbc, tone=.12, soft=.18, r=.92), P(tube([(np.sin(a) * .66, 5.38 + .05 * np.sin(a * 2), np.cos(a) * .56) for a in np.linspace(0, TAU, 13)], .11, 5, close=False), 'sack', 0x7a5a34, r=.9), *mark(cut(sackshape(seed=1), 250), 0, 2.75, 1.0)]
@thing('opensack')
def opensack():
    """an open sack of flour, its mouth rolled down, 4.6 high"""
    v, f = lathe([(0, 0), (1.9, 0), (2.4, .5), (2.6, 1.8), (2.4, 3.45), (2.74, 3.7), (2.9, 4.08), (2.64, 4.38), (2.32, 4.05), (2.22, 3.4)], 44, 34); a = np.arctan2(v[:, 0], v[:, 2]); y = v[:, 1] / 4.4; v = v * np.stack([1 + .05 * np.sin(a * 6 + y * 3), np.ones(len(v)), 1 + .05 * np.sin(a * 5 + 1 - y * 4)], -1) + noise3(v, .6, 3) * .12; fl = lathe([(2.3, 3.55), (1.7, 3.85), (.8, 4.35), (0, 4.6)], 30, 14); fl = (fl[0] + noise3(fl[0], 1.2, 9) * .16, fl[1]); return [P(cut((v, f), 260), 'sack', 0xa88e64, 0xe0d0aa, tone=.12, soft=.18, r=.92), P(cut(fl, 70), 'brush', 0xf6efe2, tone=.05, soft=.05, r=.95)]
@thing('floursack')
def floursack():
    """a full sack of flour lying flat: 6.4 long (z), 4 wide, 2.24 high, sewn at both ends, two blue bands and the mill's red mark printed on it"""
    HZ, HW, HH, p = 2.92, 1.98, 1.13, .74; nu, na = 45, 52; rs = np.random.default_rng(12)
    def half(q): q = np.abs(q); return HW * (1 - .10 * ss(.7, 1, q)), HH * np.maximum(0, 1 - q ** 3.2) ** .55 + .035
    def crease(x, q): return (.10 * np.sin(x * 4.6 + 1.4 * np.sin(q * 2.6)) + .05 * np.sin(x * 9.4 + q * 3)) * ss(.42, .9, np.abs(q)) * ss(1.02, .9, np.abs(q)) + .035 * np.sin(q * 5.2 + x * 1.3)
    V = []
    for q in np.linspace(-1, 1, nu):
        a = np.linspace(0, TAU, na, endpoint=False); w, h = half(q); ca, sa = np.cos(a), np.sin(a); x = np.sign(ca) * np.abs(ca) ** p * w; y = np.sign(sa) * np.abs(sa) ** p * h; up = ss(-.1, .5, sa); y = y * np.where(y < 0, .97, 1) + crease(x, q) * up; z = np.full(na, q * HZ) + np.sign(q) * .30 * ss(.72, 1, np.abs(x) / w) * ss(.86, 1, abs(q)); V.append(np.stack([x, y + HH, z], -1))
    v = np.concatenate(V); f = quads(nu, na, wrap=True, flip=True); m = cut((v, f), 330, .02, .9, 91); mid = m[0][m[1]].mean(1); t = ss(.35, 2.1, mid[:, 1]); col = np.repeat((mix(0x9c835c, 0xf0e4c6, t) * (1 + .10 * noise(mid, .8, 5))[:, None])[:, None], 3, 1)
    top = lambda x, z: (lambda w, h: HH + h * np.maximum(0, 1 - np.minimum(1, np.abs(x) / w) ** (2 / p)) ** (p / 2) + crease(x, z / HZ))(*half(z / HZ)) + .045
    def band(z0, z1, c, X=1.86, n=17): xs = np.linspace(-X, X, n); g = np.concatenate([np.stack([xs, top(xs, np.full(n, z)), np.full(n, z)], -1) for z in (z0, z1)]); return P((g, quads(2, n)), 'brush', c, tone=.08, r=.92, ao=0)
    def patch(pts, c): pts = A(pts); g = np.stack([pts[:, 0], top(pts[:, 0], pts[:, 1]) + .012, pts[:, 1]], -1); k = len(g); return P((g, A([(0, i + 1, i) for i in range(1, k - 1)])), 'brush', c, tone=.06, r=.92, ao=0, two=True)
    o = [P(m, 'sack', 0xffffff, col=col, tone=.10, soft=.12, r=.93, uv='box', tile=.8), band(-1.98, -1.58, 0x2c4f96), band(-1.40, -1.26, 0x2c4f96), band(1.26, 1.40, 0x2c4f96), band(1.58, 1.98, 0x2c4f96)]
    th = np.linspace(0, TAU, 19); R0, R1 = .78, 1.0; ringv = np.concatenate([np.stack([np.sin(th) * r, top(np.sin(th) * r, np.cos(th) * r), np.cos(th) * r], -1) for r in (R0, R1)]); o.append(P((ringv, quads(2, 19)), 'brush', 0xb0281e, tone=.06, r=.92, ao=0, two=True))
    for i in range(4): b = i * PI / 2 + .4; d, e = np.array([np.sin(b), np.cos(b)]), np.array([np.cos(b), -np.sin(b)]); o.append(patch([d * .10 - e * .04, d * .22 + e * .22, d * .66 + e * .26, d * .66 - e * .02], 0xb0281e))      # the sails of the mill
    for s in (1, -1):      # the seam: a folded hem and its red thread
        xs = np.linspace(-1.76, 1.76, 9); h = np.stack([xs, HH + .03 * np.sin(xs * 5), np.full(9, s * (HZ + .06))], -1); h[[0, -1], 2] += s * .26; o.append(P(tube(h, .17, 6, flat=.42), 'sack', 0xe6d8b4, tone=.12, r=.93)); zz = np.linspace(-1.7, 1.7, 23); o.append(P(tube(np.stack([zz, HH + .10 + .05 * (np.arange(23) % 2), s * (HZ + .06 + .10 * ((np.arange(23) % 2) - .5))], -1), .03, 3), 'cloth', 0xb0281e, r=.9, ao=0))
    return o
@thing('bucket')
def bucket():
    """a wooden pail with two hoops and a rope, 5 across, 4.4 high"""
    N = 13; o = []; rs = np.random.default_rng(4); R = lambda y: 1.95 + .13 * y; C = [0x8a5c36, 0x7a4e2c, 0x9a6c42, 0x6e4628]
    for i in range(N):
        a0, a1 = (i + .02) / N * TAU, (i + .98) / N * TAU; v = []
        for y in (0, 2.2, 4.4 + rs.normal(0, .05)):
            for t in (0, .5, 1): a = a0 + (a1 - a0) * t; r = R(y) + (.05 if t == .5 else 0); v.append((np.sin(a) * r, y, np.cos(a) * r))
        for y in (4.4, .4):
            for t in (0, 1): a = a0 + (a1 - a0) * t; r = R(y) - .28; v.append((np.sin(a) * r, y, np.cos(a) * r))
        o.append(P((A(v), A(quads(3, 3, flip=True).tolist() + [(6, 10, 9), (6, 8, 10), (9, 12, 11), (9, 10, 12)])), 'wood', C[rs.integers(4)], tone=.12, soft=.2, r=.75, uv='up'))
    for y in (.8, 3.4): o.append(iron(cut(lathe([(R(y - .25) + .05, y - .25), (R(y + .25) + .1, y + .25)], 22), 60), 0x565058, uv='round', two=True))
    o.append(P(lathe([(R(.4) - .2, .42), (0, .42)], 13)[0:2], 'wood', 0x5a3a20, r=.9)) ; o.append(P(tube(spline([(2.45, 4.1, 0), (2.1, 5.6, .3), (0, 6.6, .5), (-2.1, 5.6, .3), (-2.45, 4.1, 0)], 15), .15, 5), 'sack', 0xc8a870, r=.9, tile=.4)); return o
@thing('cutboard')
def cutboard(): return [P(cut(box(5.2, .45, 3.2, .16, 1), 70, .03, .8, 40), 'wood', 0xb07c4a, 0xcf9c66, tone=.08, soft=.18, r=.6, uv='x')]
@thing('stool')
def stool():
    o = [P(cut(lathe([(0, 5.6), (1.7, 5.6), (1.9, 5.75), (1.9, 6.05), (1.7, 6.2), (0, 6.2)], 18), 60, .03, 1, 41), 'wood', 0x8a5a34, tone=.12, r=.6)]; L = [(1.15, .75), (-1.15, .75), (0, -1.3)]
    for x, z in L: o.append(P(tube([(x * 1.6, 0, z * 1.6), (x * 1.2, 3, z * 1.2), (x * .8, 5.7, z * .8)], [.24, .32, .28], 6), 'wood', 0x6e4426, tone=.14, r=.7))
    for i in range(3): a, b = L[i], L[(i + 1) % 3]; o.append(P(tube([(a[0] * 1.33, 2.2, a[1] * 1.33), (b[0] * 1.33, 2.2, b[1] * 1.33)], .17, 5), 'wood', 0x7a4e2c, r=.7))
    return o


# ------------------------------------------------------------------------------------------------------------------------- leaves and flowers
WID = {'basil': [(0, .08), (.18, .62), (.46, .74), (.74, .50), (1, .0)], 'ivy': [(0, .14), (.16, .66), (.45, .64), (.74, .34), (1, 0)], 'olive': [(0, .04), (.25, .17), (.55, .2), (.82, .12), (1, 0)], 'petal': [(0, 0), (.52, .62), (1, 0)]}
def leafs(places, kind='basil', c=0x2f7a22, c2=0x86c23c, cup=.22, bend=.35, seg=None, glow=0.0, hue=.5, seed=0, r=.38, mat='leaf', rib=True, tone=.2, two=False):
    """many leaves as one piece. places: [(stalk end, direction it grows, up, length), ...]; every leaf: two halves folded along the rib, bent over towards its tip"""
    rs = np.random.default_rng(seed); w = WID[kind]; w = w if seg is None else [w[i] for i in seg]; n = len(w); V, F, U, C = [], [], [], []; o = 0; c, c2 = lin(c), lin(c2)
    for at, d, up, L in places:
        d = nrm(A(d, float)); s = np.cross(d, up); s = nrm(s if np.linalg.norm(s) > .05 else np.cross(d, [1, 0, .2])); u = np.cross(s, d); cu, be, tw = cup * rs.uniform(.5, 1.5), bend * rs.uniform(.4, 1.7), rs.normal(0, .15); k = rs.uniform(.68, 1.25); q = rs.random(); base = c + (c2 - c) * q
        for i, (t, b) in enumerate(w):
            m = A(at) + d * L * (t - .12 * be * t * t) + u * L * (.10 * np.sin(t * PI) - be * t * t * .55); su = s + u * tw * t; V += [m - su * b * L * .62 + u * cu * b * L * .8, m, m + su * b * L * .62 + u * cu * b * L * .8]; g = .5 + .5 * b / max(x[1] for x in w); U += [(.5 - .5 * g * (b > 0), t), (.5, t), (.5 + .5 * g * (b > 0), t)]; sh = k * (.72 + .5 * t); C += [base * sh * rs.uniform(.85, 1.15), base * sh * (1.25 if rib else .8), base * sh * rs.uniform(.6, .9)]
        if two: F += [(o + 3, o + 1, o + 7), (o + 1, o + 5, o + 7)]; o += n * 3; continue          # a petal far off: two halves folded along the middle
        for i in range(n - 1):
            a = o + i * 3; last = w[i + 1][1] == 0; first = w[i][1] == 0
            for h in (0, 1):
                p, q_, r_, z = a + h, a + h + 1, a + h + 3, a + h + 4
                if last: F.append((p, q_, a + 4)); continue
                if first: F.append((a + 1, z, r_)); continue
                F += [(p, q_, z), (p, z, r_)] if h == 0 else [(p, q_, r_), (q_, z, r_)]
        o += n * 3
    V, F, U, C = A(V), A(F), A(U), A(C); f0 = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return P((V, F), mat, 0xffffff, tone=tone, hue=hue, soft=.0, r=r, e=glow, uv=U[F], col=C[F], two=True, ao=.8)
def stalks(paths, r=.07, c=0x4a6a24): return P(join([tube(spline(p, 5), np.linspace(r, r * .5, 5), 4, close=False) for p in paths]), 'leaf', c, tone=.15, r=.7, uv='box', ao=.6)
@thing('sprig')
def sprig():
    """a sprig of basil that has fallen on the floor, 4 long"""
    P0 = []; st = [[(0, .1, -1.6), (.1, .3, -.4), (0, .35, .8), (.1, .5, 1.5)]]
    for z, L, k in ((-.9, 1.5, 1), (-.7, 1.5, -1), (.1, 1.8, 1), (.35, 1.7, -1), (1.0, 1.4, 1), (1.15, 1.35, -1)): P0.append(((.05 * k, .32, z), (k * .9, .28, .5), (0, 1, 0), L))
    P0 += [((0, .5, 1.4), (.25, .35, 1), (0, 1, 0), 1.5), ((0, .5, 1.45), (-.4, .7, .7), (0, 1, .2), 1.0)]; return [leafs(P0, 'basil', 0x226420, 0x6cac30, seed=2, bend=.5, r=.28), stalks(st, .08)]
def bush(n, R, y0, H, L, seed=0, up=.55):
    """leaves over a round bush: outside, looking up and out"""
    rs = np.random.default_rng(seed); o = []
    for i in range(n): z = rs.random() ** .75; a = i * 2.39996 + rs.normal(0, .25); rr = R * np.sqrt(max(1 - (z * .9) ** 2, .05)) * rs.uniform(.55, 1); d = A([np.sin(a), 0, np.cos(a)]); o.append((d * rr * .72 + [0, y0 + H * z, 0], d * (1.0 - z * .55) + [0, up * (z * 1.3 - .35), 0] + rs.normal(0, .2, 3), d * .75 + [0, .8, 0], L * rs.uniform(.75, 1.25)))
    return o
def clay(prof, seg=26, n=150, c=0x9c4a28, c2=0xc8683a, seed=50, amp=.03): return P(cut(lathe(prof, seg, 24), n, amp, .9, seed), 'clay', c, c2, tone=.12, soft=.18, r=.8, uv='round')
@thing('basil')
def basil():
    """a pot of basil: the pot 4.7 across, 3.5 high, the bush up to 8.6"""
    st = [[(0, 3, 0), (np.sin(a) * .5, 4.4, np.cos(a) * .5), (np.sin(a) * 1.2, 6.2, np.cos(a) * 1.2)] for a in np.arange(5) * 1.257]; return [clay([(0, 0), (1.45, 0), (1.6, .1), (2.05, 2.7), (2.36, 2.78), (2.42, 3.4), (2.3, 3.5), (2.08, 3.44), (2.0, 3.1)]), P(lathe([(2.06, 3.1), (1.2, 3.25), (0, 3.3)], 12), 'clay', 0x2c1a12, r=.95), stalks(st, .1), leafs(bush(40, 2.5, 3.6, 4.4, 2.35, 7), 'basil', 0x1f5f1c, 0x6fb02c, seed=4, glow=.03)]
@thing('vine')
def vine():
    """hanging strands of small leaves, from 0 down to -11, about 3 wide: one long, two shorter beside it, lime at the ends"""
    rs = np.random.default_rng(11); o, st = [], []
    for x0, z0, L, n, w in ((0, .1, 11, 21, 1.0), (-.95, .25, 7.4, 12, .85), (.9, 0, 5.2, 8, .85)):
        ph = rs.random() * 6; path = [A([x0 + .32 * np.sin(ph + t * 5) * t ** .5 * w, -L * t, z0 + .22 * np.sin(ph * 2 + t * 4)]) for t in np.linspace(0, 1, 7)]; q = spline(path, n); st.append(path[::2])
        for i in range(n): s = 1 if i % 2 else -1; o.append((q[i], (s * rs.uniform(.45, 1.1), rs.uniform(-.95, -.1), rs.uniform(-.1, .75)), (0, .3, 1), rs.uniform(1.05, 1.75) * (1 - .25 * i / n)))
    return [leafs(o, 'ivy', 0x1f4410, 0x80ae2c, seed=5, seg=(0, 1, 3, 4), cup=.15, bend=.45, glow=.04), stalks(st, .07, 0x4a3a20)]
@thing('ivy')
def ivy():
    """a thick mat of leaves on a wall (looking to +z): 7 wide, 6 high round 0"""
    rs = np.random.default_rng(12); o = []
    for i in range(54): x, y = rs.normal(0, 1.7), rs.normal(0, 1.5); o.append(((x, y, .2 + .5 * rs.random() + .4 * np.exp(-(x * x + y * y) / 4)), (rs.normal(0, .8), rs.uniform(-1, .3), .35), (0, .2, 1), rs.uniform(1.1, 2.1)))
    return [leafs(o, 'ivy', 0x1f5a1a, 0x74b030, seed=6, cup=.12, bend=.3, glow=.03, seg=(0, 1, 2, 4))]
PINKS = [0xc01260, 0xe02c7e, 0x8c0c48, 0xee4c94, 0xcc1c66]
def blossoms(pts, s=1.0, seed=0, glow=.03, cheap=False):
    """bougainvillea: each flower three pointed papery bracts round a pale heart; every bract darker where it begins, its two halves folded and lit differently.
    pts: (place, the way it looks[, how much light gets there, 1 = outside]); cheap: half the triangles"""
    rs = np.random.default_rng(seed); g = [([], [], []) for _ in PINKS]; hv, hf, n0 = [], [], 0; HI = [0xf65ca4, 0xff80bc, 0xd03080, 0xffaad0, 0xfa6caa]
    for p, n, *q in pts:
        dk = q[0] if q else 1.0; n = nrm(A(n) + rs.normal(0, .35, 3)); x = nrm(np.cross(n, [0, 1, .1])); y = np.cross(n, x); a0 = rs.random() * 6; q = int(rs.integers(len(PINKS))); V, F, C = g[q]; lo, hi = lin(PINKS[q]) * dk, lin(HI[q]) * dk; mid = lo + (hi - lo) * rs.random()
        for k in range(3):
            a = a0 + k * TAU / 3 + rs.normal(0, .12); d = np.cos(a) * x + np.sin(a) * y; w = np.cross(n, d); L = s * rs.uniform(.78, 1.2); o = sum(len(v) for v in V); b = A(p) + n * .06; e = rs.uniform(.8, 1.2)
            if cheap: V.append(A([b, b + d * L * .52 + w * L * .42 + n * L * .34, b + d * L * 1.05 + n * L * rs.uniform(.12, .42), b + d * L * .52 - w * L * .42 + n * L * .34])); F.append(A([(0, 1, 2), (0, 2, 3)]) + o); C.append(A([lo * .42 * e, mid * 1.05 * e, hi * 1.15 * e, mid * .7 * e])); continue
            v = A([b, b + d * L * .46 + w * L * .40 + n * L * .34, b + d * L * 1.05 + n * L * rs.uniform(.12, .42), b + d * L * .46 - w * L * .40 + n * L * .34, b + d * L * .5 + n * L * .16]); V.append(v); F.append(A([(0, 1, 4), (1, 2, 4), (0, 4, 3), (4, 2, 3)]) + o)
            C.append(A([lo * .42 * e, mid * 1.12 * e, hi * 1.15 * e, mid * .74 * e, mid * .8 * e]))
        if cheap: continue
        hv.append(A([A(p) + n * .30 * s + x * .1 * s, A(p) + n * .30 * s - x * .05 * s + y * .09 * s, A(p) + n * .30 * s - x * .05 * s - y * .09 * s])); hf.append((n0, n0 + 1, n0 + 2)); n0 += 3
    o = [P((np.concatenate(V), np.concatenate(F)), 'plain', 0xffffff, col=np.concatenate(C)[np.concatenate(F)], tone=.05, soft=.04, hue=.3, r=.55, e=glow, two=True, ao=.5) for V, F, C in g if V]
    if hf: o.append(P((np.concatenate(hv), A(hf)), 'plain', 0xf6e4a0, tone=.05, e=.03, two=True, ao=.1))
    return o
def sprays(rs, twigs, per, r, back=(0, 0, 1)):
    """flowers in loose sprays round the ends of twigs, and leaves between them: (flowers, leaves)"""
    pts, lv = [], []
    for c, n in twigs:
        c = A(c, float); n = nrm(A(n, float))
        for _ in range(int(rs.integers(per[0], per[1] + 1))): d = rs.normal(0, 1, 3); d -= n * min(0, d @ n); d = nrm(d); k = rs.uniform(.45, 1) * r; pts.append((c + d * k * [1, 1.1, .8], nrm(d + n * .8), .5 + .5 * ss(-.2, .9, float(d @ n))))
        for _ in range(3): d = nrm(rs.normal(0, 1, 3) + n * .3); lv.append((c + d * r * .5, d + A(n) * .3, n + A([0, .3, 0]), rs.uniform(1.3, 2.2)))
    return pts, lv
# Bougainvillea as the target pictures have it: heavy hanging bunches, each a dense shell of SMALL blossoms round a dark core, lime leaves breaking out at the edges.
WINE = [0xa8083e, 0xc4104c, 0x780630, 0xd01c5a, 0x8a1060]; ROSE = [0xe4346e, 0xf65a90, 0xb41650, 0xff88ae, 0xc6449a]          # (measured in the pictures: crimson rather than violet - blue is half of red there, hardly any green)
BLUSH = [0xb4224a, 0xc83a62, 0x981a40, 0xd65c80, 0xa43a6a], [0xee6890, 0xfc8cac, 0xcc4a76, 0xffb6ca, 0xdc7cac]          # (the bouquets on the tables: roses)
def petals(pts, s, seed=0, glow=.03, cheap=False, pal=None):
    """small blossoms: three folded bracts and a cream heart (7 triangles), cheap: three plain bracts (3 triangles). pts: (place, the way it looks, light 0..1)"""
    rs = np.random.default_rng(seed); W_, R_ = pal or (WINE, ROSE); g = [([], [], []) for _ in W_]; hv, hf = [], []
    for p, n, dk in pts:
        n = nrm(A(n) + rs.normal(0, .26, 3)); x = nrm(np.cross(n, [0, 1, .1])); y = np.cross(n, x); a0 = rs.random() * 6; q = int(rs.choice(5, p=[.26, .26, .2, .16, .12])); V, F, C = g[q]; dk = dk ** 1.7; lo, hi = lin(W_[q]) * dk, lin(R_[q]) * dk; mid = lo + (hi - lo) * rs.random(); b = A(p) + n * .04; z = s * rs.uniform(.82, 1.2)
        for k in range(3):
            a = a0 + k * TAU / 3 + rs.normal(0, .1); d = np.cos(a) * x + np.sin(a) * y; w = np.cross(n, d); L = z * rs.uniform(.86, 1.14); o = sum(len(v) for v in V); e = rs.uniform(.78, 1.22); up = rs.uniform(.12, .5)
            if cheap == 'kite': V.append(A([b, b + d * L * .5 + w * L * .48 + n * L * .34, b + d * L * 1.08 + n * L * up, b + d * L * .5 - w * L * .48 + n * L * .34])); F.append(A([(0, 1, 2), (0, 2, 3)]) + o); C.append(A([lo * .45 * e, mid * 1.1 * e, hi * 1.1 * e, mid * .72 * e])); continue
            if cheap: V.append(A([b - d * L * .16 + w * L * .5 + n * L * .1, b + d * L * 1.08 + n * L * up, b - d * L * .16 - w * L * .5 + n * L * .1])); F.append(A([(0, 1, 2)]) + o); C.append(A([lo * .6 * e, hi * 1.1 * e, mid * .85 * e])); continue
            V.append(A([b, b + d * L * .5 + w * L * .46 + n * L * .34, b + d * L * 1.08 + n * L * up, b + d * L * .5 - w * L * .46 + n * L * .34])); F.append(A([(0, 1, 2), (0, 2, 3)]) + o); C.append(A([lo * .4 * e, mid * 1.1 * e, hi * 1.1 * e, mid * .72 * e]))
        if not cheap or rs.random() < .3: o = len(hv); h = b + n * .22 * s; hv += [h + x * .13 * s, h - x * .07 * s + y * .11 * s, h - x * .07 * s - y * .11 * s]; hf.append((o, o + 1, o + 2))
    o = [P((np.concatenate(V), np.concatenate(F)), 'plain', 0xffffff, col=np.concatenate(C)[np.concatenate(F)], tone=.04, soft=.04, hue=.3, r=.55, e=glow, two=True, ao=.62) for V, F, C in g if V]
    if hf: o.append(P((A(hv), A(hf)), 'plain', 0xf6e4a0, tone=.05, e=.03, two=True, ao=.1))
    return o
def bunch(rs, lobes, dens, s, turn=1.0, seg=5):
    """the shells of some hanging bunches (x, y, z of the top, length, radius): places for blossoms, leaves at the edges, dark cores.
    turn: how far round to the back (1 = only the front half and a little more)"""
    form = lambda t: (1 - np.clip(t, 0, 1)) ** .62 * (.62 + .38 * np.sin(np.clip(t * 1.7 + .25, 0, PI / 2))) * 1.12
    pts, lv, core = [], [], []; sway = [(rs.normal(0, .5), rs.uniform(.1, .5), rs.random() * 6) for _ in lobes]
    def axis(i, t): x, y, z, L, R = lobes[i]; q = sway[i]; return A([x + q[0] * t * t * R + .12 * R * np.sin(t * 5 + q[2]), y - L * t, z + q[1] * t * (1 - t) * R])
    for i, (x, y, z, L, R) in enumerate(lobes):
        n = int(L * R * 2.6 * dens)
        for k in range(n):
            t = ((k + rs.random()) / n) ** 1.12; a = (k * 2.39996 + rs.normal(0, .15)) % TAU; a = (a - PI) / PI * (PI / 2 + .45 * turn); r = R * form(t) * rs.uniform(.92, 1.1); d = A([np.sin(a), 0, np.cos(a) * .9]); p = axis(i, t) + d * r; hid = False
            for j in range(len(lobes)):          # (never what sits inside the next bunch)
                if j == i: continue
                X, Y, Z, L2, R2 = lobes[j]; u = (Y - p[1]) / L2
                if 0 < u < 1: c = axis(j, u); hid |= bool(np.hypot(p[0] - c[0], p[2] - c[2]) < R2 * form(u) * .86)
            if hid: continue
            pts.append((p, d + [0, .12 - .5 * t, .15], .62 + .38 * ss(-.5, .9, d[2]) * (1 - .25 * t)))
            if rs.random() < .15: lv.append((p + d * .1, d * .8 + A([rs.normal(0, .5), rs.uniform(-.9, .2), .2]), d + A([0, .4, .2]), rs.uniform(.7, 1.1)))
        rows = [0, .3, .68, .97]; ring = [[axis(i, t) + A([np.sin(a), 0, np.cos(a)]) * R * form(t) * .8 for a in np.arange(seg) / seg * TAU] for t in rows]; core.append((A(ring).reshape(-1, 3), quads(len(rows), seg, True, True)))
    return pts, lv, P(join(core), 'plain', 0x4c0a34, 0x7a1048, tone=.3, hue=.5, r=.9, two=True, ao=.8, e=.16)
@thing('bougain')
def bougain():
    """a cascade of bougainvillea hanging from 0: 7 wide, 12 long"""
    rs = np.random.default_rng(21); pts, lv, core = bunch(rs, [(-.2, .4, .5, 11.6, 1.75), (-2.1, .5, .2, 7.4, 1.45), (1.9, .6, .3, 8.8, 1.5), (.7, .7, 1.1, 5.0, 1.3)], 1.9, .62)
    for i in range(20): t = rs.random(); s = rs.choice([-1, 1]); lv.append(((s * rs.uniform(1.6, 3.0) * (1 - .4 * t), .8 - 8.5 * t, .2 + rs.random() * .5), (s * .8, rs.uniform(-1.2, -.2), .4), (0, .3, 1), rs.uniform(.8, 1.3)))
    return [core, *petals(pts, .62, 22), leafs(lv, 'basil', 0x263c0c, 0x9cac28, seed=9, glow=.03, seg=(0, 2, 4))]
@thing('bougainS')
def bougainS():
    """the same, for up high: fewer triangles"""
    rs = np.random.default_rng(23); pts, lv, core = bunch(rs, [(-.2, .4, .4, 11.8, 1.75), (-2.0, .5, .1, 7.2, 1.4), (1.8, .6, .2, 9.0, 1.45)], 1.18, .66, .7, 4)
    for i in range(15): t = rs.random(); s = rs.choice([-1, 1]); lv.append(((s * rs.uniform(1.5, 2.8) * (1 - .4 * t), .8 - 8.5 * t, .2 + rs.random() * .5), (s * .8, rs.uniform(-1.2, -.2), .4), (0, .3, 1), rs.uniform(.9, 1.4)))
    return [core, *petals(pts, .76, 24, cheap='kite'), leafs(lv, 'basil', 0x263c0c, 0x9cac28, seed=9, glow=.03, seg=(0, 2, 4))]
def cushion(rs, spots, n, squash=(1, 1, 1), back=-.25):
    """round heads of blossom (centre, radius), looking to +z and up: places, leaves, dark cores"""
    pts, lv, core = [], [], []; q = A(squash, float)
    for i, (c, R) in enumerate(spots):
        c = A(c, float); m = int(n * R * R)
        for k in range(m):
            y = 1 - 2 * (k + .5) / m; r = np.sqrt(1 - y * y); a = k * 2.39996; d = A([np.cos(a) * r, y, np.sin(a) * r])
            if d[2] < back: continue
            p = c + d * R * q * rs.uniform(.94, 1.08)
            if any(np.linalg.norm((p - A(o)) / q) < Q * .9 for j, (o, Q) in enumerate(spots) if j != i): continue
            pts.append((p, d + [0, .1, .1], .6 + .4 * ss(-.6, .7, d[1] * .5 + d[2] * .6)))
            if rs.random() < .12: lv.append((p + d * .1, d * .7 + rs.normal(0, .45, 3), d + A([0, .4, .2]), rs.uniform(.7, 1.15)))
        core.append((lambda b: (b[0] * R * .84 * q + c, b[1]))(cut(ball(1, (1, 1, 1), 8), 22)))
    return pts, lv, P(join(core), 'plain', 0x4c0a34, 0x7a1048, tone=.3, hue=.5, r=.9, ao=.8)
@thing('bougaintop')
def bougaintop():
    """a thick cushion of bougainvillea (over an arch, on a beam): 9 wide, 4 high round 0"""
    rs = np.random.default_rng(22); pts, lv, core = cushion(rs, [((-3.1, -.35, .3), 1.45), ((-1.35, .35, .7), 1.65), ((.7, .15, .9), 1.75), ((2.7, -.3, .4), 1.55), ((.0, -1.3, .8), 1.3), ((1.9, 1.0, .1), 1.1), ((-2.4, .9, .0), 1.05)], 26)
    for i in range(12): a = rs.uniform(-.4, PI + .4); lv.append(((np.cos(a) * rs.uniform(3.2, 4.6), np.sin(a) * rs.uniform(1.3, 2.2) - .3, .3), (np.cos(a), np.sin(a) * .8, .3), (0, .3, 1), rs.uniform(.8, 1.3)))
    return [core, *petals(pts, .64, 13), leafs(lv, 'basil', 0x263c0c, 0x9cac28, seed=19, glow=.03, seg=(0, 2, 4))]


# ------------------------------------------------------------------------------------------------------------------------- food
def lump(r, s=(1, 1, 1), n=90, amp=.03, f=1.4, seed=0, form=None):
    v, t = ball(1, (1, 1, 1), 26)
    if form: v = form(v)
    return cut((v * r * A(s), t), n, amp * r, f / r, seed)
def calyx(y, r, n=6, L=1.0, seed=0, c=0x1e4414, stem=True):
    rs = np.random.default_rng(seed); o = [((0, y, 0), (np.sin(a + rs.normal(0, .15)), rs.uniform(-.05, .55), np.cos(a)), (0, 1, 0), L * rs.uniform(.8, 1.15)) for a in np.arange(n) / n * TAU]; q = [leafs(o, 'olive', c, 0x3c6e22, cup=.1, bend=.5, seed=seed, seg=(0, 1, 3, 4), hue=.3)]
    return q + ([P(tube(spline([(0, y - .05, 0), (.03, y + .25 * L, .02), (.16 * L, y + .6 * L, .05)], 5), [.1, .08, .075, .08, .1], 5), 'leaf', 0x4a7a28, r=.6, uv='box', ao=0)] if stem else [])
def tomshape(v): a = np.arctan2(v[:, 0], v[:, 2]); q = np.hypot(v[:, 0], v[:, 2]); k = 1 + .055 * np.cos(a * 5) * q; return np.stack([v[:, 0] * k, v[:, 1] * .84 - .26 * np.exp(-(q / .32) ** 2) * (v[:, 1] > 0) + .84, v[:, 2] * k], -1)
@thing('tomato')
def tomato(): return [P(lump(1.0, n=130, amp=.03, form=tomshape, seed=60), 'skin', 0xa8120c, 0xf03a20, tone=.2, soft=.1, r=.15, uv='round'), *calyx(1.46, 1, 6, .95, 3)]
@thing('tomatoS')
def tomatoS():
    """one of many (in a basket)"""
    return [P(lump(1.0, n=92, amp=.02, form=tomshape, seed=66), 'skin', 0xb0140c, 0xe8321c, tone=.14, soft=.22, r=.16, uv='round'), leafs([((0, 1.46, 0), (np.sin(a), .3, np.cos(a)), (0, 1, 0), .85) for a in np.arange(5) * 1.257], 'petal', 0x1e4414, 0x3c6e22, cup=.1, bend=.5, seed=3, hue=.3)]
@thing('tomatoes')
def tomatoes():
    """five on the vine"""
    o = []; Q = [((-1.6, 0, .3), 1.0, .3), ((.3, 0, .9), 1.1, 1.2), ((1.9, 0, -.2), .95, 2.5), ((-.5, .05, -1.1), .95, 4), ((1.1, 1.2, -.5), .8, 5)]
    for i, (p, s, a) in enumerate(Q): o += placed([P(lump(1.0, n=112, amp=.03, form=tomshape, seed=61 + i), 'skin', [0xa8120c, 0xa00e0a, 0xb81e10][i % 3], [0xf03a20, 0xe8321c, 0xf4502e][i % 3], tone=.2, soft=.1, r=.15, uv='round'), *calyx(1.46, 1, 5, .9, 3 + i, stem=False)], p, (.12 * np.sin(a), a, .12 * np.cos(a)), s)
    st = [[(-2.6, 2.5, .3), (-1.4, 2.1, .2), (.1, 2.35, .2), (1.4, 2.6, -.3), (2.4, 2.3, -.4)], [(-1.6, 1.4, .3), (-1.5, 1.8, .3), (-1.2, 2.1, .2)], [(.3, 1.55, .9), (.3, 2, .6), (.2, 2.35, .2)], [(1.8, 1.35, -.2), (1.8, 1.9, -.2), (1.5, 2.55, -.3)], [(-.5, 1.4, -1.1), (-.4, 1.9, -.6), (-.2, 2.3, .1)]]; o.append(P(join([tube(spline(p, 7), .12, 5) for p in st]), 'leaf', 0x4a7a28, 0x7aa83c, r=.6, uv='box', ao=.4)); return o
def bulb(rings, seg, bend=(0, 0), rib=0.0, cl=7, seed=0, amp=.012):
    """an onion or a garlic: rings [(radius, y, how much of the ribs)], upright panels from the root to the tip, the neck leaning over by bend. -> v, f, the angle of every corner, its ring"""
    rs = np.random.default_rng(seed); a = np.arange(seg) / seg * TAU + .2; v, an, rg = [], [], []; top = rings[-1][1]; y0 = max(q[1] for q in rings if q[0] > .5)
    for i, t in enumerate(a):
        for j, (r, y, k) in enumerate(rings):
            q = r * (1 - rib * k * (1 - np.abs(np.cos(t * cl / 2)))) * (1 + rs.normal(0, amp)); b = np.clip((y - y0) / (top - y0), 0, 1) ** 1.6; v.append((np.sin(t) * q + bend[0] * b, y, np.cos(t) * q + bend[1] * b)); an.append(t); rg.append(j)
    return A(v), quads(seg, len(rings), wrap=True), A(an), A(rg)
def striped(R, an, tones, bend=(0, 0), rib=0.0, cl=7, amp=.01, seed=0):
    """a bulb whose upright panels stand at the angles `an`, every panel painted in one of the tones [(colour low, colour high)] from the root to the tip. -> v, f, colours of the triangles' corners, the heights of those corners"""
    n = len(an); rs = np.random.default_rng(seed); top = R[-1][1]; y0 = max(q[1] for q in R if q[0] > .5); wob = 1 + rs.normal(0, amp, (n, len(R))); v = []
    for i, t in enumerate(an):
        for j, (r, y, k) in enumerate(R): q = r * (1 - rib * k * (1 - np.abs(np.cos(t * cl / 2)) ** .7)) * wob[i, j]; b = np.clip((y - y0) / (top - y0), 0, 1) ** 1.6; v.append((np.sin(t) * q + bend[0] * b, y, np.cos(t) * q + bend[1] * b))
    v = A(v); f = quads(n, len(R), wrap=True); col = f // len(R); lo = col.min(1); hi = col.max(1); pan = np.where(hi - lo > 1, n - 1, lo); y = v[f][..., 1]; a, b = A([lin(tones[p][0]) for p in pan]), A([lin(tones[p][1]) for p in pan]); g = ss(.1, y0 + .55, y)[..., None]; return v, f, a[:, None] + (b - a)[:, None] * g, y
@thing('onion')
def onion():
    """a red onion as in art/targets/p5: deep purple panels, thin pale lines running from the root to the dry tip"""
    R = [(.1, .02, 0), (.52, .05, 0), (.92, .3, 0), (1.1, .7, 0), (1.05, 1.08, 0), (.76, 1.42, 0), (.38, 1.64, 0), (.18, 1.86, 0), (.13, 2.15, 0), (.03, 2.3, 0)]; rs = np.random.default_rng(7); an, tn = [], []
    for i in range(9): t = (i + rs.uniform(-.12, .12)) / 9 * TAU; an += [t, t + .10, t + .40]; k = rs.random(); tn += [(0xa8487c, 0xe8a8b8), (0x3c0a34, 0x8c2468) if k < .5 else (0x4a0f3c, 0xa03078), (0x34082e, 0x7a1e5e) if k < .6 else (0x44103a, 0x92286e)]
    v, f, c, y = striped(R, A(an), tn, (.2, .08), seed=70); c = c + (lin(0xa8683a) - c) * (ss(1.55, 1.85, y) * .9)[..., None]; c = c + (lin(0x7a4c2c) - c) * (ss(.14, .02, y) * .8)[..., None]
    return [P((v, f), 'skin', 0xffffff, tone=.07, soft=.12, r=.2, uv='round', col=c), P(join([tube([(0, .1, 0), (np.sin(a) * .2, -.04, np.cos(a) * .2)], .04, 3) for a in np.arange(5) * 1.257]), 'sack', 0xb08a58, r=.9)]
def clove(v): a = np.arctan2(v[:, 0], v[:, 2]); q = np.hypot(v[:, 0], v[:, 2]); k = 1 + .10 * np.abs(np.cos(a * 3.5)) * q - .08; return np.stack([v[:, 0] * k, v[:, 1] * .78 + .8 + 1.0 * np.exp(-(q / .23) ** 2) * (v[:, 1] > 0), v[:, 2] * k], -1)
@thing('garlic')
def garlic():
    """a whole head as in art/targets/p3: seven fat cloves under white paper with purple stripes, the dry stalk cut short"""
    R = [(.2, .0, 0), (.66, .04, .4), (1.08, .28, 1), (1.22, .66, 1.1), (1.12, 1.0, 1.1), (.76, 1.30, 1), (.38, 1.52, .6), (.22, 1.8, .1), (.25, 2.1, 0), (0, 2.13, 0)]; rs = np.random.default_rng(12); an, tn = [], []
    for i in range(7):
        t = i / 7 * TAU + PI / 7; w = TAU / 7; k = rs.random(2); an += [t + w * q for q in (0, .22, .38, .66)]          # (a groove between two cloves lies at t)
        tn += [(0x9a6a4a, 0xc8a480), (0xc0a090, 0xeedcc0) if k[0] < .5 else (0xa87890, 0xc898a4), (0xd0b4a0, 0xf4e6cc), (0x9c6484, 0xc48c9c) if k[1] < .6 else (0xc4a494, 0xeedcc4)]
    v, f, c, y = striped(R, A(an), tn, (.22, -.1), rib=.24, cl=7, seed=71); c = c + (lin(0xc8a068) - c) * (ss(1.5, 2.1, y) * .8)[..., None]; c = c + (lin(0x8a6240) - c) * (ss(.1, .0, y) * .7)[..., None]
    return [P((v, f), 'skin', 0xffffff, tone=.06, soft=.1, r=.42, uv='round', col=c), P(join([tube([(0, .1, 0), (np.sin(a) * .26, -.03, np.cos(a) * .26)], .05, 3) for a in np.arange(5) * 1.257]), 'sack', 0xb08a58, r=.9)]
@thing('braid')
def braid():
    """a string of garlic, hanging from 0 to -8.6"""
    rs = np.random.default_rng(31); o = [P(join([tube(spline([(np.sin(k * 2.1) * .16, 0, np.cos(k * 2.1) * .16)] + [(np.sin(k * 2.1 + y * 1.3) * .26, -y, np.cos(k * 2.1 + y * 1.3) * .26) for y in np.linspace(.5, 7.6, 9)], 11), .17, 3) for k in range(3)]), 'sack', 0xc8a866, tone=.16, r=.9, tile=.5)]; B = [lump(.86, n=38, amp=.012, seed=80 + i, form=clove) for i in range(3)]
    for i in range(12): a = i * 2.25 + rs.normal(0, .2); y = -1.5 - i * .58; d = A([np.sin(a), -.55, np.cos(a)]); m = B[i % 3]; o.append(P(move((aim(m[0], -d), m[1]), A([np.sin(a), 0, np.cos(a)]) * 1.35 + [0, y - .75, 0]), 'skin', 0xe0c6a8, 0xfff4e2, tone=.09, soft=.18, r=.42))
    return o
@thing('chillies')
def chillies():
    """a string of red chillies, hanging from 0 to -7.5"""
    rs = np.random.default_rng(32); g = [[], []]
    for i in range(22): a = i * 2.4; y = -.9 - i * .22; L = rs.uniform(1.6, 2.3); d = nrm(A([np.sin(a) * .55, -1, np.cos(a) * .55])); p = A([np.sin(a) * .18, y, np.cos(a) * .18]); s = nrm(np.cross(d, [0, 1, 0])) * rs.normal(0, .3); g[i % 2].append(tube(spline([p, p + d * L * .4 + [np.sin(a) * .22, 0, np.cos(a) * .22], p + d * L * .75 + s * .5, p + d * L + s], 4), [.18, .27, .19, .02], 3))
    return [P(join(g[0]), 'skin', 0xa8100c, 0xe03018, tone=.2, r=.2), P(join(g[1]), 'skin', 0xc8200e, 0xf05a20, tone=.2, r=.2), P(tube([(0, 0, 0), (0, -6, 0)], .07, 4), 'sack', 0x9a8a50, r=.9), P(join([tube([(np.sin(i * 2.4) * .1, -.75 - i * .22, np.cos(i * 2.4) * .1), (np.sin(i * 2.4) * .22, -.98 - i * .22, np.cos(i * 2.4) * .22)], [.06, .14], 3, close=False) for i in range(22)]), 'leaf', 0x4a7a28, r=.6, uv='box', ao=0)]
@thing('lemon')
def lemon(): return [P(lump(.86, n=90, amp=.02, seed=72, form=lambda v: np.stack([v[:, 0] * (1 + .32 * np.exp(-((1 - np.abs(v[:, 0])) / .16) ** 2)) * 1.2, v[:, 1] * .95 + .95, v[:, 2] * .95], -1)), 'skin', 0xd8940e, 0xffd83a, tone=.1, soft=.18, r=.3)]
@thing('aubergine')
def aubergine(): return [P(cut(lathe([(0, 0), (.5, .08), (.98, .7), (1.05, 1.5), (.78, 2.6), (.5, 3.4), (.36, 3.7), (0, 3.75)], 24, 24), 110, .02, 1, 73), 'skin', 0x240a2a, 0x4a1c50, tone=.16, soft=.25, r=.12, uv='round'), *calyx(3.62, 1, 5, .9, 9)]
@thing('grapes')
def grapes():
    """a bunch lying down, 4.6 long"""
    rs = np.random.default_rng(33); o = []; B = ball(.46, (1, 1.06, 1), 8); pts = []
    for z, n, w in ((-1.7, 4, .8), (-1.05, 6, 1.15), (-.4, 7, 1.25), (.25, 6, 1.1), (.9, 5, .85), (1.5, 3, .5), (2.0, 1, .05)):
        for k in range(n): a = k / n * PI * 1.3 - .25 + rs.normal(0, .08); pts.append((np.cos(a) * w, .42 + max(np.sin(a), 0) * w * .8, z + rs.normal(0, .08)))
    g = [[], [], []]
    for i, p in enumerate(pts): g[i % 3].append(move(B, p, rs.random(3) * 3))
    return [*[P(join(q), 'skin', c, c2, tone=.12, soft=.25, r=.2, grad=(0, 1)) for q, c, c2 in zip(g, (0x4a0e34, 0x5c1440, 0x3a0c30), (0x8a2a5a, 0xa03a6c, 0x74245a))], P(tube(spline([(0, .9, -1.6), (.1, 1.2, -2.3), (.5, 1.3, -2.9)], 6), .11, 5), 'wood', 0x6a5a30, r=.8), leafs([((.2, 1.1, -2.1), (.9, .4, -.3), (0, 1, 0), 2.2), ((0, 1.0, -2.1), (-.8, .3, -.5), (0, 1, 0), 1.8)], 'ivy', 0x3a7a20, 0x8abc3c, seed=8)]
@thing('olives')
def olives():
    """a few that rolled on the floor"""
    rs = np.random.default_rng(34); B = ball(.46, (1, .92, 1.2), 11); H = move(lathe([(0, .02), (.13, 0), (.15, -.05)], 6), (0, 0, .545), (PI / 2, 0, 0)); T = [((x, .4, z), (rs.normal(0, .2), rs.random() * 6, 0)) for x, z in ((0, 0), (1.3, .5), (.6, 1.7), (-1.1, 1.0))]
    return [P(join([move(B, *t) for t in T]), 'skin', 0x54600e, 0xb4b030, tone=.16, soft=.12, r=.14), P(join([move(H, *t) for t in T]), 'plain', 0x1c1808, tone=.1, r=.5, two=True)]
@thing('bread')
def bread():
    """a round country loaf with a cross cut into it, 4.6 across"""
    v, f = lathe([(0, 0), (1.9, 0), (2.25, .35), (2.3, .9), (1.9, 1.55), (1.2, 1.95), (0, 2.1)], 44, 34); q = np.minimum(np.abs(v[:, 0] + .1 * np.sin(v[:, 2] * 2)), np.abs(v[:, 2] + .1 * np.sin(v[:, 0] * 2))); cutk = ss(.34, .05, q) * ss(1.0, 1.5, v[:, 1]); w = v - [0, 1, 0] * np.ones((len(v), 1)) * (cutk * .32)[:, None]; w += [0, 1, 0] * (ss(.2, .42, q) * ss(.75, .45, q) * ss(1.0, 1.5, v[:, 1]) * .13)[:, None]; m = cut((w, f), 260, .035, 1.1, 74); mid = m[0][m[1]]; k = ss(.36, .12, np.minimum(np.abs(mid[..., 0]), np.abs(mid[..., 2]))) * ss(1.1, 1.5, mid[..., 1]); col = mix(0x8a4616, 0xd08a3a, ss(.1, 1.9, mid[..., 1])); col = col + (lin(0xf4deae) - col) * k[..., None]; return [P(m, 'cheese', 0xffffff, tone=.12, soft=.22, r=.75, col=col)]
@thing('loaf')
def loaf():
    """a long loaf with three cuts, 5.4 long"""
    v, f = ball(1, (1, 1, 1), 34); v = np.stack([v[:, 0] * 2.7, np.maximum(v[:, 1], -.62) * 1.05 + .65, v[:, 2] * 1.25], -1); s = v[:, 0] + v[:, 2] * .7; d = np.min([np.abs(s - c) for c in (-1.35, 0, 1.35)], 0); up = ss(1.0, 1.45, v[:, 1]); v[:, 1] += (-ss(.3, .05, d) * .22 + ss(.15, .36, d) * ss(.62, .4, d) * .12) * up; m = cut((v, f), 210, .03, 1.2, 75); q = m[0][m[1]]; s = q[..., 0] + q[..., 2] * .7; d = np.min([np.abs(s - c) for c in (-1.35, 0, 1.35)], 0); col = mix(0x9a5420, 0xdc9a48, ss(.2, 1.6, q[..., 1])); col = col + (lin(0xf6e2b6) - col) * (ss(.3, .1, d) * ss(1.0, 1.4, q[..., 1]))[..., None]; return [P(m, 'cheese', 0xffffff, tone=.12, soft=.22, r=.75, col=col)]
def holes(m, pts, seed=0):
    for p, r in pts: m = boolean(m, move(ball(r, (1, 1, 1), 10), p))
    return m
def inhole(m, pts):
    """which of its faces are the inside of one of those holes"""
    q = m[0][m[1]]; mid = q.mean(1); n = nrm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])); o = np.zeros(len(q), bool)
    for p, r in pts: d = A(p) - mid; l = np.linalg.norm(d, axis=1); o |= (l < r * 1.06) & ((n * d).sum(1) > .3 * l)
    return o
def hollow(m):
    """the inside of a cheese's hole: never black - the light comes through the cheese and leaves it a deep orange"""
    return P(m, 'skin', 0xb85a14, 0xd87a24, tone=.12, soft=.1, r=.6, e=.16, ao=.5)
@thing('cheese')
def cheese():
    """a wedge: the point at 0, the rind at x 5, 3 high"""
    L, H, a = 5.0, 3.0, .52; n = 9; v, f = [], []; ys = np.linspace(0, H, 4); X = np.linspace(.12, L, 7)
    g = np.stack(np.meshgrid(X, ys, np.linspace(-1, 1, 7), indexing='ij'), -1); hx = lambda q: np.stack([q[..., 0] * np.cos(q[..., 2] * a * (q[..., 0] / L)), q[..., 1], q[..., 0] * np.sin(q[..., 2] * a)], -1); S = []
    for ax, ix in ((0, 0), (0, -1), (1, 0), (1, -1), (2, 0), (2, -1)): q = np.take(g, ix, axis=ax); S.append((hx(q).reshape(-1, 3), quads(q.shape[0], q.shape[1])))
    m = fix(*weld(*join(S), 1e-4)); m = (m[0] + noise3(m[0], .8, 5) * .05, m[1]); w = lambda x, s: (x, 1.0, s * x * np.sin(a)); HO = [((2.0, 1.1, 2.0 * np.sin(a) * 1.02), .36), ((3.3, 2.0, 3.3 * np.sin(a) * 1.0), .5), ((4.2, .9, 4.2 * np.sin(a)), .38), ((1.3, 2.2, 1.3 * np.sin(a)), .24), ((2.3, 2.1, -2.3 * np.sin(a)), .42), ((3.7, 1.1, -3.7 * np.sin(a)), .52), ((1.5, .9, -1.5 * np.sin(a)), .28), ((3.0, 3.0, .3), .46), ((4.0, 3.02, -.9), .34), ((2.0, 3.0, -.3), .26), ((4.2, 3.0, 1.0), .24)]; m = holes(m, HO); m = cut(m, 300, 0, 1, 76); ho = inhole(m, HO); q = m[0][m[1]]; mid = q.mean(1); nn = nrm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])); rad = np.hypot(mid[:, 0], mid[:, 2]); rind = (rad > L * .955) & (np.hypot(nn[:, 0], nn[:, 2]) > .8)
    c = mix(0xf2b04e, 0xffdc9c, ss(.0, 1, mid[:, 1] / H)); dep = np.zeros(len(m[1])); col = np.repeat(np.where(rind[:, None], lin(0xc07a2a), c)[:, None], 3, 1); v, f = m; pp = lambda k, mat, r, tn: P((v, f[k]), mat, 0xffffff, tone=tn, soft=.10, r=r, col=col[k], ao=1.1); return [pp(~rind & ~ho, 'skin', .5, .06), pp(rind & ~ho, 'cheese', .7, .1), hollow((v, f[ho]))]
@thing('cheesewheel')
def cheesewheel(): return [P(cut(lathe([(0, 0), (2.7, 0), (2.95, .3), (3.0, 1.0), (2.9, 1.7), (2.6, 1.95), (0, 2.0)], 34, 24), 170, .035, .9, 77), 'cheese', 0xb8762a, 0xe0ac4c, tone=.1, soft=.16, r=.6, uv='round')]
@thing('cheesewheelcut')
def cheesewheelcut():
    """a wheel of cheese, 3 in radius, 2 high, a piece (a third) cut out of it towards +z: pale and full of holes inside"""
    a = 1.0; m = fix(*lathe([(0, 0), (2.7, 0), (2.95, .3), (3.0, 1.0), (2.9, 1.7), (2.6, 1.95), (0, 2.0)], 40, 14)); R = 4.2
    q = A([(0, -1, .0), (R * np.sin(a), -1, R * np.cos(a)), (0, -1, R * 1.2), (-R * np.sin(a), -1, R * np.cos(a))]); w = (np.concatenate([q, q + [0, 4, 0]]), A([(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]))
    m = boolean(m, fix(*w)); n1, n2 = A([np.cos(a), 0, -np.sin(a)]), A([-np.cos(a), 0, -np.sin(a)]); at = lambda s, r, y: (s * r * np.sin(a), y, r * np.cos(a))
    HO = [(at(1, .9, 1.2), .26), (at(1, 1.6, .7), .34), (at(1, 2.2, 1.35), .28), (at(-1, 1.0, .7), .3), (at(-1, 1.7, 1.3), .34), (at(-1, 2.3, .65), .24), (at(1, 2.45, .5), .16)]; m = holes(m, HO); m = cut(m, 260, 0, 1, 79); ho = inhole(m, HO); q = m[0][m[1]]; mid = q.mean(1); ins = (np.abs(mid @ n1) < .36) & (mid[:, 0] > -.05) | (np.abs(mid @ n2) < .36) & (mid[:, 0] < .05); ins &= (np.hypot(mid[:, 0], mid[:, 2]) < 2.86) & (mid[:, 1] > .06) & (mid[:, 1] < 1.93)
    v, f = m; return [P((v, f[ins & ~ho]), 'skin', 0xf2b04e, 0xffdc9c, tone=.07, soft=.1, r=.5), hollow((v, f[ho])), P((v, f[~ins & ~ho]), 'cheese', 0xb8762a, 0xe0ac4c, tone=.1, soft=.16, r=.6, uv='round')]
@thing('choppingboard')
def choppingboard():
    """a thick old board with a handle and a hole in it, 5.6 along x (the handle goes on to x 4.6), 3.6 deep, its top at .42"""
    m = move(box(5.6, .42, 3.6, .12, 2), (0, .21, 0)); h = move(box(2.0, .36, 1.1, .16, 2), (3.6, .21, 0)); m = boolean(m, h, 'UNION'); m = boolean(m, move(lathe([(0, -1), (.27, -1), (.27, 1), (0, 1)], 12), (4.15, .2, 0))); return [P(cut(m, 130, .02, .8, 90), 'wood', 0x9a6232, 0xd8a868, tone=.12, soft=.12, r=.6, uv='box', tile=.6)]
@thing('caution')
def caution():
    """a folding board, hand painted: a red triangle on cream (mind, it is wet), 3.6 wide, 6.8 high, open along z"""
    o = []; th = .27
    for s in (1, -1):
        T = lambda m, s=s: (rot(m[0], (-s * th, 0, 0)) + [0, 0, s * .06], m[1]); H = 6.9
        fr = [move(box(.42, H, .3, .05, 1), (x, -H / 2, 0)) for x in (-1.6, 1.6)] + [move(box(3.3, .5, .28, .05, 1), (0, y, 0)) for y in (-.35, -5.6)]; up = lambda m: (m[0] + [0, 6.65, 0], m[1])
        o.append(P(up(T(join(fr))), 'wood', 0x6a3c1e, 0xa06c3c, tone=.14, r=.6, uv='box', tile=.5)); o.append(P(up(T(move(box(2.9, 4.9, .12, .02, 1), (0, -2.95, 0)))), 'paint', 0xd8bc7a, 0xf0dca4, tone=.08, r=.55, uv='box'))
        z = s * .085; tri = lambda k, c=(0, -2.9): A([(c[0] - 1.05 * k, c[1] - .85 * k, z), (c[0] + 1.05 * k, c[1] - .85 * k, z), (c[0], c[1] + 1.05 * k, z)]); F = A([(0, 1, 2)]) if s > 0 else A([(0, 2, 1)])
        o.append(P(up(T((tri(1.0), F))), 'brush', 0xb01c1c, tone=.05, r=.5, two=True, ao=0)); z = s * .1; o.append(P(up(T((tri(.62, (0, -2.92)), F))), 'brush', 0xf0dca4, tone=.04, r=.5, two=True, ao=0)); z = s * .115; o.append(P(up(T((A([(-.09, -2.62, z), (.09, -2.62, z), (.05, -3.02, z), (-.05, -3.02, z), (-.07, -3.1, z), (.07, -3.1, z), (.07, -3.24, z), (-.07, -3.24, z)]), A([(0, 2, 1), (0, 3, 2), (4, 6, 5), (4, 7, 6)]) if s > 0 else A([(0, 1, 2), (0, 2, 3), (4, 5, 6), (4, 6, 7)])))), 'plain', 0x2a1414, r=.6, two=True, ao=0))
    o.append(iron(move((lambda m: (rot(m[0], (0, 0, PI / 2)), m[1]))(lathe([(0, -1.5), (.12, -1.5), (.12, 1.5), (0, 1.5)], 6)), (0, 6.62, 0)))); return o
def sheet_ring(y, w, d):
    """a narrow band round something flat: half width w along z, half depth d along x"""
    a = np.arange(16) / 16 * TAU; v = []
    for q in a: c, e = np.cos(q), np.sin(q); v += [(np.sign(c) * abs(c) ** .6 * d, y - .1, e * w), (np.sign(c) * abs(c) ** .6 * d, y + .1, e * w)]
    v = A(v); f = []
    for i in range(16): j = (i + 1) % 16; f += [(i * 2, j * 2 + 1, j * 2), (i * 2, i * 2 + 1, j * 2 + 1)]
    f = A(f); n = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]]); return (v, f if n @ (v[f[0]].mean(0) - [0, y, 0]) > 0 else f[:, ::-1])
@thing('mop')
def mop():
    """a string mop standing on y 0: the stick 19 long, the strands spread on the floor"""
    rs = np.random.default_rng(91); st = P(tube([(0, .8, 0), (.05, 6, .03), (-.04, 12, 0), (0, 19, 0)], [.2, .19, .18, .17], 7), 'wood', 0xa86a34, 0xe0ac70, tone=.1, r=.5, uv='round', tile=.5); g = [[], []]
    for i in range(30): a = i / 30 * TAU + rs.normal(0, .08); r = rs.uniform(1.5, 2.5); d = A([np.sin(a), 0, np.cos(a)]); g[i % 2].append(tube(spline([(d * .1 + [0, 1.3, 0]), (d * .55 + [0, 1.15, 0]), (d * (r * .72) + [0, .3, 0]), (d * r + [rs.normal(0, .15), .14, rs.normal(0, .15)])], 5), [.17, .2, .21, .2, .13], 4))
    return [st, P(join(g[0]), 'cloth', 0xa89c8c, 0xe8e0d0, tone=.12, r=.95, uv='box'), P(join(g[1]), 'cloth', 0x8a7e72, 0xd0c6b6, tone=.12, r=.95, uv='box'), iron(lathe([(.2, 1.0), (.42, 1.05), (.44, 1.5), (.24, 2.1), (.2, 2.1)], 9))]
@thing('broom')
def broom():
    """a rice-straw broom standing on y 0: a pale ash stick with a worn teal grip and a leather loop, 17.2 long; a flat fan of straw, 6 wide along z, bound with wire and sewn three times"""
    rs = np.random.default_rng(93); st = P(tube([(0, 3.6, 0), (.06, 7, .02), (-.05, 11.4, 0), (0, 14.4, 0)], [.40, .43, .42, .41], 9), 'wood', 0xa8743a, 0xdcac68, tone=.10, r=.42, uv='round', tile=.5); gr = P(tube([(0, 14.4, 0), (.02, 16.7, 0)], [.45, .44], 9), 'paint', 0x2f5a62, 0x4a8c9c, tone=.12, r=.5, uv='round'); cap = P(move(ball(.44, (1, .7, 1), 9), (.02, 16.75, 0)), 'wood', 0xb8844a, r=.5)
    loop = P(tube(spline([(.1, 16.3, 0), (.75, 16.9, .1), (.55, 17.7, .2), (-.1, 17.5, .1), (.02, 16.8, 0)], 8), .06, 4), 'cloth', 0x4a2a1a, 0x7a4a2c, r=.8)
    g = [[], [], []]
    for i in range(46):
        lay = i % 3 - 1; z = ((i // 3) % 16 - 7.5) / 7.5 + rs.normal(0, .03); x = lay * .24; top = (x * .7 + rs.normal(0, .03), 4.1 - .5 * z * z, z * .62); a = (x * 1.5, 2.9, z * 1.45); mid = (x * 2.0, 1.6, z * 2.15); bot = (x * 2.4 + rs.normal(0, .16), rs.uniform(-.05, .55), z * 2.95 + rs.normal(0, .14)); g[rs.integers(3)].append(tube([top, a, mid, bot], [.13, .20, .22, .10], 4))
    sew = [P(cut(sheet_ring(y, w, .5 + .05 * i), 40), 'cloth', 0x3a2418, 0x6a4a30, tone=.08) for i, (y, w) in enumerate(((3.0, 1.52), (2.6, 1.78), (2.2, 2.02)))]
    wire = P(join([tube([(np.sin(a) * .5, y, np.cos(a) * .66) for a in np.linspace(0, TAU, 13)], .09, 4, close=False) for y in (3.9, 4.08, 4.26)]), 'copper', 0x7a4a2a, 0xc88a54, metal=.9, r=.35)
    return [st, gr, cap, loop, wire, *[P(join(q), 'plain', c, c2, tone=.2, soft=.2, r=.9) for q, c, c2 in zip(g, (0x9a6a28, 0x7e5420, 0xb07c34), (0xd8a850, 0xbe8c40, 0xe8c070))], *sew, P(lathe([(.42, 3.6), (.62, 3.8), (.54, 4.3), (.44, 4.7), (.40, 4.75)], 9), 'plain', 0x8a5c24, 0xc08c40, tone=.12)]
def icoball(r, at, n=1, sq=1.0, turn=0.0):
    """a round ball without poles: 20 * 4^n triangles"""
    g = (1 + 5 ** .5) / 2; v = nrm(A([(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)], float))
    f = A([(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)])
    for _ in range(n): t = v[f]; m = nrm((t + np.roll(t, -1, 1)) / 2); a, b, c = t[:, 0], t[:, 1], t[:, 2]; d, e, h = m[:, 0], m[:, 1], m[:, 2]; q = np.stack([a, d, h, d, b, e, h, e, c, d, e, h], 1).reshape(-1, 3); v, f = weld(q, np.arange(len(q)).reshape(-1, 3))
    return move((v * r * [1, sq, 1], f), at, (.4 * turn, turn, .3 * turn))
@thing('cane')
def cane():
    """an old man's walking stick lying along x on y 0, 12.5 long: honey-coloured chestnut, a little crooked, with the knots where the twigs were cut; its handle bent round at +x (flat on the floor, towards +z), a brass collar, a rubber foot at -x"""
    R = 1.12; S = [(x, .06 * np.sin(x * .9 + 1) + .03 * np.sin(x * 2.3)) for x in np.linspace(-6.0, 4.6, 27)]; B = [(5.35 + np.sin(t) * R, R - np.cos(t) * R) for t in np.linspace(0, PI * 1.12, 15)]
    sh = [(x, .36, z) for x, z in S] + [(4.95, .36, .01)] + [(x, .36, z) for x, z in B]; rr = np.concatenate([np.linspace(.295, .345, len(S)), [.35], np.linspace(.355, .385, len(B) - 3), [.385, .37, .30]])
    v, f = tube(sh, rr, 11)
    for x, t, k in ((-4.7, .9, .13), (-3.2, 2.5, .15), (-1.5, .3, .16), (.1, 1.9, .14), (1.7, .8, .17), (3.1, 2.7, .13), (-2.4, 4.0, .1), (.9, 4.4, .1)):
        o = v - A([0, .36, 0]); d = np.maximum(0, np.cos(np.arctan2(o[:, 1], o[:, 2]) - t)) ** 3 * np.exp(-((v[:, 0] - x) / .2) ** 2) * k * (v[:, 0] < 4.6); g = nrm(o * [0, 1, 1]); v = v + g * d[:, None]
    m = cut((v, f), 430, .008, 2, 98); q = m[0][m[1]]; x = q[..., 0]; knot = np.max([np.exp(-((x - a) / .24) ** 2) for a in (-4.7, -3.2, -1.5, .1, 1.7, 3.1)], 0)
    c = mix(0xb06a2c, 0xf0bc74, ss(.04, .72, q[..., 1])); c = c * (1 - .26 * knot[..., None]) * (1 - .22 * ss(4.6, 6.4, x))[..., None]
    ring = lambda x, r, w: brass(rot2(lathe([(r - .05, -w), (r, -w), (r + .05, 0), (r, w), (r - .05, w)], 14), x)); foot = rot2(lathe([(0, -.5), (.32, -.5), (.39, -.42), (.38, .2), (.34, .42), (.27, .42)], 12), -6.1)
    return [P(m, 'wood', 0xffffff, tone=.12, soft=.12, r=.32, uv='box', tile=.45, col=c), ring(4.72, .41, .26), ring(4.28, .38, .07), ring(-5.52, .345, .1), P(foot, 'plain', 0x1c1614, 0x3a302c, tone=.12, r=.7)]
def rot2(m, x):
    """something turned round y, laid down along x at a stick's height"""
    v = rot(m[0], (0, 0, -PI / 2)); return v + [x, .36, 0], m[1]
@thing('foam')
def foam():
    """a heap of suds, 1.5 across: round bubbles of every size, what is inside another one left out (tag 'smooth': shaded round, not facet by facet)"""
    rs = np.random.default_rng(94); B = [(0, .06, 0, .50)]
    for i in range(4): a = i * 1.62 + .5; B.append((np.cos(a) * .42, .08 + .10 * (i % 2), np.sin(a) * .42, .30 + .05 * (i % 3)))
    for i in range(13): a = i * 2.39996; z = (i + .5) / 13; q = np.sqrt(max(0, 1 - z * z)); r = rs.uniform(.09, .19); B.append((np.cos(a) * q * .74, .02 + .62 * z, np.sin(a) * q * .74, r))
    o = []
    for i, (x, y, z, r) in enumerate(B):
        v, f = icoball(r, (x, y, z), 1 if r > .25 else 0, turn=i * 1.1); hid = np.zeros(len(v), bool)
        for j, (X, Y, Z, R) in enumerate(B):
            if j != i: hid |= np.linalg.norm(v - [X, Y, Z], axis=1) < R * .97
        hid |= v[:, 1] < -.12; k = ~hid[f].all(1); o.append((v, f[k]))
    return [P(join(o), 'plain', 0x8a98e6, 0xffffff, tone=.0, soft=.04, hue=.3, r=.18, ao=.7, tag='smooth')]
@thing('foamS')
def foamS():
    """the same suds for where a hundred heaps lie together (a third of the triangles): one round heap and six bubbles on it"""
    rs = np.random.default_rng(95); B = [(0, .06, 0, .56)]
    for i in range(6): a = i * 1.047 + .3; z = .15 + .45 * (i % 2); q = np.sqrt(1 - z * z); B.append((np.cos(a) * q * .56, .04 + .56 * z, np.sin(a) * q * .56, rs.uniform(.2, .3)))
    o = []
    for i, (x, y, z, r) in enumerate(B):
        v, f = icoball(r, (x, y, z), 1 if i == 0 else 0, turn=i * 1.1); hid = np.zeros(len(v), bool)
        for j, (X, Y, Z, R) in enumerate(B):
            if j != i: hid |= np.linalg.norm(v - [X, Y, Z], axis=1) < R * .97
        hid |= v[:, 1] < -.12; k = ~hid[f].all(1); o.append((v, f[k]))
    return [P(join(o), 'plain', 0x8a98e6, 0xffffff, tone=.0, soft=.04, hue=.3, r=.18, ao=.7, tag='smooth')]
@thing('ham')
def ham(): v, f = ball(1, (1, 1, 1), 30); t = v[:, 1]; k = np.interp(t, [-1, -.4, .3, .75, 1], [1, 1.25, .95, .52, .5]); v = np.stack([v[:, 0] * 1.5 * k, t * 3.4 - 4.2, v[:, 2] * 1.2 * k], -1); m = cut((v, f), 180, .05, .9, 78); q = m[0][m[1]]; col = mix(0xa84a30, 0x6a2c1c, noise(q.reshape(-1, 3), .9, 3).reshape(-1, 3) * .5 + .5); col = col + (lin(0xe8c89a) - col) * ss(.2, .6, noise(q.reshape(-1, 3), .7, 8).reshape(-1, 3))[..., None]; return [P(m, 'skin', 0xffffff, tone=.1, r=.4, col=col), P(join([tube([(0, 0, 0), (0, -1.1, 0)], .08, 4), tube([(np.sin(a) * .8, -1.35, np.cos(a) * .66) for a in np.linspace(0, TAU, 11)], .1, 4, close=False)]), 'sack', 0xd0b480, r=.9, ao=0)]

# ------------------------------------------------------------------------------------------------------------------------- the day's tuna
@thing('tuna')
def tuna():
    """a yellowfin tuna, 21 long, its head at -x: a torpedo of a body, ink blue above, silver below, a line of old gold where they meet; the head a shell of its own (its edge is the gill), a mouth that hangs open, a big eye, sickle fins and the small yellow ones before the tail"""
    R = spline([(-10.4, .02, .02, .1), (-10.15, .45, .5, .06), (-9.3, 1.0, 1.15, 0), (-7.8, 1.55, 1.95, 0), (-5.6, 1.95, 2.5, .02), (-3.0, 2.12, 2.72, .05), (-.4, 2.0, 2.6, .05), (2.2, 1.65, 2.15, .05), (4.6, 1.12, 1.45, .05), (6.6, .58, .78, .05), (8.0, .32, .42, .05), (9.0, .16, .5, .05)], 72)
    def at(x, a, out=0.0):
        """a point of the skin: x along the fish, a: the angle from the top (+ = the side of +z)"""
        x = np.asarray(x, float); w, h, y = [np.interp(x, R[:, 0], R[:, k]) for k in (1, 2, 3)]; w, h = w + out, h + out; return np.stack([x, y + np.cos(a) * h, np.sin(a) * w], -1)
    def shell(x0, x1, a0, a1, n, amp, seed, out=0.0, nu=46, na=24):
        """a piece of the skin; x0, x1, a0, a1: numbers, or functions of the angle / of x"""
        U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, na), indexing='ij'); A0 = a0 + (a1 - a0) * W; lo = x0(A0) if callable(x0) else x0; hi = x1(A0) if callable(x1) else x1; X = lo + (hi - lo) * U; G = at(X, A0, out); v, f = G.reshape(-1, 3), quads(nu, na)
        v, f = weld(v, f, 1e-4); q = v[f]; nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); m = q.mean(1); s = (nn[:, 1] * m[:, 1] + nn[:, 2] * m[:, 2]).sum(); f = f if s > 0 else f[:, ::-1]; return cut((v, f), n, amp, .7, seed)
    INK, DEEP, STEEL, GOLD, SILV, BELLY = lin(0x1c2c4c), lin(0x0d1526), lin(0x456293), lin(0xa8874e), lin(0x80828f), lin(0xc4bcb8)
    def height(v): return (v[..., 1] - np.interp(v[..., 0], R[:, 0], R[:, 3])) / np.maximum(np.interp(v[..., 0], R[:, 0], R[:, 2]), .1)
    def paint(m, back):
        t = m[0][m[1]]; h = height(t); n = noise(t.reshape(-1, 3), .9, 3).reshape(h.shape); q = ss(.35, .95, h)[..., None]; dark = STEEL * (1 - q) + INK * q; q = ss(.82, 1.0, h)[..., None]; dark = (dark * (1 - q) + DEEP * q) * (1 + .35 * n[..., None])
        q = ss(-.95, -.1, h)[..., None]; pale = BELLY * (1 - q) + SILV * q; q = (ss(.16, .34, h + .05 * n) * .75)[..., None]; pale = pale * (1 - q) + GOLD * q; return dark if back else pale * (1 + .16 * n[..., None])
    gill = lambda a: -6.75 - .75 * np.cos(a * 1.0 - .5 * np.sign(a) - .9 * np.sign(a)) ** 2 + .55 * np.abs(np.sin(a))            # (where the head's shell ends: a crescent)
    o = []; line = 1.08                                                                                                         # (the angle where the blue ends)
    def piece(m, back, **k): o.append(P(m, 'skin', 0xffffff, tone=.2, soft=.1, hue=.5, r=.24, uv='x', col=paint(m, back), **k))
    wave = .05
    piece(shell(-7.6, 9.0, -line, line, 130, .05, 1, .06, 50, 22), True)
    for s in (-1, 1): piece(shell(-7.6, 9.0, s * (line - .12), s * PI, 104, .05, 4 + s, 0, 50, 18), False)
    piece(shell(-10.4, gill, -line * .98, line * .98, 64, .03, 9, .13, 22, 22), True)
    for s in (-1, 1): piece(shell(-10.05, gill, s * (line * .98 - .1), s * PI * .8, 48, .03, 11 + s, .11, 20, 16), False)
    # the lower jaw: it hangs; the dark of the mouth between
    jaw = [(-9.95, -.98, 0), (-9.7, -1.1, 0), (-9.1, -1.3, 0), (-8.3, -1.62, 0), (-7.4, -1.86, 0)]
    m = cut(tube(spline(jaw, 14), np.interp(np.linspace(0, 1, 14), [0, .12, .5, 1], [.1, .32, .5, .46]), 10, flat=.8, side=(0, 0, 1)), 54, .015, 1, 2); o.append(P(m, 'skin', 0xffffff, tone=.12, soft=.1, hue=.5, r=.24, uv='x', col=paint(m, False)))
    o.append(P(cut(tube([(-10.0, -.52, 0), (-9.4, -.78, 0), (-8.3, -1.0, 0)], [.12, .66, .4], 8, flat=.6, side=(0, 0, 1)), 26), 'plain', 0x4a1216, 0x6d1f20, tone=.12, r=.4))
    for s in (-1, 1):
        # the eye: an iris of old gold round a big pupil, a glint; the dark slit behind the gill
        c = at(-9.0, s * 1.22, .1); n = nrm(A([-.25, .12, s * 1.0])); disc = lambda r, h, seg, d: (aim(lathe([(0, 0), (r, 0), (r * .92, h), (0, h * 1.35)], seg)[0], n) + c + n * d, lathe([(0, 0), (r, 0), (r * .92, h), (0, h * 1.35)], seg)[1])
        o.append(P(disc(.47, .1, 9, -.06), 'plain', 0x2a2c3a, tone=.05, r=.3, ao=0)); o.append(P(disc(.4, .14, 9, -.04), 'plain', 0xb9a26a, 0xe4d2a0, tone=.12, r=.14, ao=0)); o.append(P(disc(.25, .2, 8, -.02), 'plain', 0x07070b, tone=.02, r=.05, ao=0)); o.append(P(move(ball(.06, seg=6), c + n * .24 + A([-.08, .1, 0])), 'plain', 0xffffff, tone=0, r=.1, ao=0, e=.5))
    def fin(a0, a1, tip, sweep, z, w, c, c2, n=6, k=4, lean=0.0, seed=0):
        """a sickle of skin over its bones: from its root (a0 in front, a1 behind) out to the tip, both edges bent back by `sweep`; z: which side it stands on, w: how thick, lean: how far the tip leans to that side"""
        a0, a1, tip = A(a0, float), A(a1, float), A(tip, float); t = np.linspace(0, 1, n)[:, None]; L = a0 + (tip - a0) * t + A([-sweep, 0]) * (t * (1 - t)) * 1.6; T = a1 + (tip - a1) * t + A([-sweep, 0]) * (t * (1 - t)) * 3.0; u = np.linspace(0, 1, k)[None, :, None]; G = L[:, None] * (1 - u) + T[:, None] * u
        rib = (np.arange(k) % 2 * 2 - 1)[None, :] * w * .5 * (1 - t); th = w * (1 - .8 * t) * (1 - .6 * np.abs(u[..., 0] * 2 - 1)); S = []
        for s in (-1, 1): q = np.concatenate([G, (z + lean * t + rib + s * th)[..., None]], -1); v, f = q.reshape(-1, 3), quads(n, k); nz = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])[:, 2].sum(); S.append((v, f if nz * s > 0 else f[:, ::-1]))
        m = weld(*join(S)); y = m[0][m[1]]; d = np.linalg.norm(y[..., :2] - (a0 + a1) / 2, axis=-1) / np.linalg.norm(tip - (a0 + a1) / 2); q = ss(.1, .9, d)[..., None]; o.append(P(m, 'skin', 0xffffff, tone=.16, soft=.12, hue=.5, r=.34, uv='x', col=lin(c) * (1 - q) + lin(c2) * q, ao=.5, seed=seed))
    fin((-4.2, 2.62), (-1.0, 2.6), (-2.0, 4.9), .5, 0, .13, 0x1a2740, 0x40536f, 6, 5); fin((-.2, 2.5), (1.6, 2.15), (3.5, 5.5), 1.0, 0, .12, 0x8a6a26, 0xf0be3e, 7, 4); fin((1.0, -2.2), (2.6, -1.85), (4.4, -5.1), 1.0, 0, .12, 0x9a7a34, 0xf0be3e, 7, 4)
    for i in range(7):
        x = 2.9 + i * .78; h = np.interp(x, R[:, 0], R[:, 2]); g = .74 - .05 * i
        for s in (-1, 1): fin((x, s * (h - .06) + .05), (x + .42, s * (np.interp(x + .42, R[:, 0], R[:, 2]) - .06) + .05), (x + .74, s * (h + g * .72)), .12, 0, .07, 0xb08a2c, 0xffd24a, 3, 3)
    for s in (-1, 1):
        fin((-6.2, -.2), (-5.7, -.95), (-1.2, -1.15), -.2, s * 2.0, .1, 0x24324c, 0x55647e, 7, 4, lean=s * .55); fin((-5.0, -2.3), (-4.2, -2.4), (-3.3, -3.5), .3, s * .55, .08, 0x8d8a96, 0xc9b27a, 4, 3)
        fin((7.9, .05 + s * .3), (9.6, .05 + s * .02), (10.9, s * 4.1), .95, 0, .17, 0x1b2740, 0x6b6a62, 7, 4)
        o.append(P(cut(tube([(6.6, .05, s * .5), (7.7, .05, s * .62), (8.7, .05, s * .2)], [.05, .17, .05], 6), 20), 'skin', 0x24324c, tone=.1, r=.3))
    return o
@thing('salami')
def salami():
    """a salami on its string, hanging from 0 down to -7.2, floury skin tied round with twine"""
    v, f = lathe([(0, -7.2), (.5, -7.05), (.82, -6.5), (.92, -4.5), (.86, -2.2), (.62, -1.2), (.2, -.9), (0, -.86)], 16, 16); m = cut((v, f), 120, .04, .9, 79); q = m[0][m[1]]; col = mix(0x7a2a1e, 0xc88a78, np.clip(noise(q.reshape(-1, 3), 1.1, 3).reshape(-1, 3) * .7 + .35, 0, 1))
    return [P(m, 'plain', 0xffffff, col=col, tone=.12, soft=.1, r=.7), P(join([tube([(np.sin(a) * r, y, np.cos(a) * r) for a in np.linspace(0, TAU, 13)], .05, 3) for y, r in ((-1.9, .82), (-3.2, .91), (-4.5, .95), (-5.8, .9))] + [tube([(0, 0, 0), (0, -1.0, 0)], .07, 4)]), 'cloth', 0xb8a070, 0xe0d0a8, tone=.1)]
@thing('leaf')
def leaf1():
    """one leaf, 1 long, growing along +z, its face up; takes any colour"""
    p = leafs([((0, 0, 0), (0, 0, 1), (0, 1, 0), 1.0)], 'basil', 0xffffff, 0xffffff, cup=.16, bend=.3, seed=3, tone=.1); p.tag = 'body'; return [p]
@thing('cheesebit')
def cheesebit():
    """a bit broken off a cheese: a crooked little pyramid, no two sides alike (26 triangles, as many as it always had: the baked light counts them)"""
    rs = np.random.default_rng(12); n = 7; a = (np.arange(n) + rs.uniform(-.3, .3, n)) / n * TAU; ring = lambda r, lo, hi, y, dy: np.stack([np.cos(a) * r * rs.uniform(lo, hi, n), y + rs.uniform(-dy, dy, n), np.sin(a) * r * .9 * rs.uniform(lo, hi, n)], -1)
    b, m, top = ring(.86, .78, 1.12, 0, 0), ring(.6, .72, 1.16, .46, .17), A([[.14, 1.04, -.08]]); v = np.concatenate([b, m, top]); f = []
    for i in range(n): j = (i + 1) % n; f += [(i, n + i, j), (j, n + i, n + j), (n + i, 2 * n, n + j)]
    f += [(0, i, i + 1) for i in range(1, n - 1)]; m = fix(v, A(f, int)); q = m[0][m[1]]; k = ss(.0, 1, q[..., 1]); col = mix(0xf0a840, 0xffe2a8, k)
    return [P(m, 'skin', 0xffffff, tone=.16, soft=.1, r=.5, col=col)]
@thing('crumbs')
def crumbs():
    rs = np.random.default_rng(48); return [P(join([move((ball(1, (1, .8, 1), 6)[0] * r + rs.normal(0, r * .12, ball(1, (1, .8, 1), 6)[0].shape), ball(1, (1, .8, 1), 6)[1]), (x, r * .6, z), rs.random(3) * 3) for x, z, r in zip(rs.normal(0, .9, 11), rs.normal(0, .8, 11), rs.uniform(.07, .24, 11))]), 'skin', 0xf2b04e, 0xffdc9c, tone=.12, r=.6, ao=.3)]
@thing('baguette')
def baguette():
    """a long thin loaf lying along z round the origin, 7.6 long, five slanting cuts burst open"""
    v, f = ball(1, (1, 1, 1), 40); z = v[:, 2]; w = np.sqrt(np.maximum(1 - z ** 2, 0)); v = np.stack([v[:, 0] * .86 * (.75 + .25 * w), np.maximum(v[:, 1], -.66) * .78, z * 3.8 + .12 * np.sin(z * 3)], -1); s = v[:, 2] - v[:, 0] * 1.1; C = (-2.5, -1.25, 0, 1.25, 2.5); d = np.min([np.abs(s - c) for c in C], 0); up = ss(.22, .55, v[:, 1]); v[:, 1] += (-ss(.24, .04, d) * .13 + ss(.14, .3, d) * ss(.5, .34, d) * .1) * up; m = cut((v, f), 230, .025, 1.3, 75)
    q = m[0][m[1]]; s = q[..., 2] - q[..., 0] * 1.1; d = np.min([np.abs(s - c) for c in C], 0); col = mix(0x8a4818, 0xd8943e, ss(-.45, .7, q[..., 1])); tip = ss(3.0, 3.8, np.abs(q[..., 2])); col = col + (lin(0x7a3c14) - col) * (tip * .6)[..., None]; col = col + (lin(0xf6e4bc) - col) * (ss(.26, .08, d) * ss(.2, .5, q[..., 1]))[..., None]; return [P(m, 'cheese', 0xffffff, tone=.12, soft=.22, r=.72, col=col)]
@thing('dustmop')
def dustmop():
    """the head of a wide cotton mop on y 0, 8.6 long (z), its fringe spread on the floor all round; the socket for the stick in the middle"""
    rs = np.random.default_rng(97); g = [[], [], []]; n = 36
    for i in range(n):
        t = i / n * TAU; ex, ez = np.sin(t), np.cos(t); base = A([np.sign(ex) * min(abs(ex) * 2.2, .62), .72, np.clip(ez * 4.6, -3.5, 3.5) + rs.normal(0, .05)]); d = nrm(A([ex * 1.5 + np.sign(ex) * .25, 0, ez * .7 if abs(ez) > .8 else rs.normal(0, .18)])); r = rs.uniform(.95, 1.45)
        g[rs.integers(3)].append(tube(spline([base, base + d * r * .5 + [0, -.08, 0], base + d * r * .9 + [0, -.46, 0], base + d * (r * 1.12) + [rs.normal(0, .08), -.6, rs.normal(0, .1)]], 4), [.22, .28, .26, .1], 4))
    top = cut(move(box(1.5, .5, 7.4, .2), (0, .78, 0)), 60, .03, 1, 5)
    return [P(top, 'cloth', 0xb8ac9a, 0xefe8da, tone=.12, r=.95), *[P(join(q), 'cloth', c, c2, tone=.12, soft=.2, r=.95) for q, c, c2 in zip(g, (0xa89c8c, 0x948878, 0xbcb09e), (0xece4d4, 0xd8cebe, 0xf6f0e4))], P(tube([(0, .9, -2.7), (0, 1.24, -1.4), (0, 1.36, 0), (0, 1.24, 1.4), (0, .9, 2.7)], .1, 5), 'iron', 0x3a3a40, 0x7a7a84, r=.4, metal=.7), iron(lathe([(.36, 1.1), (.44, 1.2), (.4, 2.2), (.33, 2.25)], 9))]
@thing('mopstick')
def mopstick():
    """its stick: a pale round of wood from y .9 up, 15 long, a painted grip"""
    return [P(tube([(0, .9, 0), (.04, 5, .03), (-.04, 10, 0), (0, 13.6, 0)], [.3, .29, .28, .28], 8), 'wood', 0x9a6630, 0xd09a56, tone=.1, r=.45, uv='round', tile=.5), P(tube([(0, 13.6, 0), (0, 15.8, 0)], [.31, .28], 8), 'paint', 0x274a5a, 0x3a6a7c, tone=.08, r=.4, uv='round')]
