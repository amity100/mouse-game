"""What stands in the dining hall: chairs in red velvet, tables under their cloths, candles, flowers, banners, the big painted vases. Same rules as things.py (y up, 7 cm, standing on y = 0)."""
from lib import *
from things import thing, KIT, copper, iron, brass, rivets, loop, glass, bottle, cork, label, clay, leafs, stalks, blossoms, sprays, petals, cushion, bush, lump, plate, OIL, PINKS, BLUSH

VEL, VEL2 = 0x480c1e, 0x801c36
def gilt(m, c=0xa8701c, c2=0xf4c25a, **k): return P(m, 'copper', c, c2, tone=.22, hue=.35, soft=.14, r=.30, metal=1, **k)
def walnut(m, c=0x34160c, c2=0x8a4a2a, **k): return P(m, 'wood', c, c2, tone=k.pop('tone', .16), soft=.2, r=.34, uv=k.pop('uv', 'up'), **k)
def velvet(m, c=VEL, c2=VEL2, **k): return P(m, 'cloth', c, c2, tone=k.pop('tone', .13), soft=k.pop('soft', .24), hue=.6, r=.82, **k)
def silver(m, c=0x8e94a4, c2=0xe6eaf2, tone=.2, **k): return P(m, 'copper', c, c2, tone=tone, hue=.25, soft=.1, r=.2, metal=1, uv='round', **k)
def sheet(G, wrap=False, out=None):
    """a surface through a grid of points (nu, nv, 3), turned so that it looks away from `out` (a point) or up"""
    G = A(G, float); nu, nv = G.shape[:2]; v = G.reshape(-1, 3); f = quads(nu, nv, wrap); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); d = v[f].mean(1) - (A(out, float) if out is not None else [0, -1e4, 0]); return (v, f if (n * d).sum() > 0 else f[:, ::-1])
def turned(prof, seg, n, seed=0, amp=.0): return cut(lathe(prof, seg, 0), n, amp, 1.2, seed) if n else lathe(prof, seg)


# ------------------------------------------------------------------------------------------------------------------------- the chair: faces +z, seat 6.6 high, back to 15.6
def backz(y): return np.interp(y, [0, 3, 6.2, 9.5, 12.4, 15.6], [-3.35, -2.95, -2.72, -3.0, -3.45, -4.0])
def archline(w, y0, yc, n, inset=0.0):
    """up one post, over the arch, down the other"""
    r = w - inset; h = np.linspace(y0, yc, n)[:-1]; a = np.linspace(PI, 0, n + 3); L = [(-(r - .38 * ss(yc, 4.5, y)), y) for y in h]; return A(L + [(np.cos(q) * r, yc + np.sin(q) * r) for q in a] + [(-x, y) for x, y in L[::-1]])
def pillow(w, y0, yc, nu, nv, puff, dips):
    ys = np.linspace(y0, yc + w - .02, nv); G = []
    for y in ys:
        hw = w if y < yc else np.sqrt(max(w * w - (y - yc) ** 2, .0004)); row = []
        for u in np.linspace(-1, 1, nu):
            x = u * hw; e = min(1, (1 - abs(u)) * 3.2) * min(1, (y - y0) / .8) * min(1, max(0, (yc + w - y) / .8)); b = puff * np.sqrt(max(e, 0)); 
            for dx, dy in dips: b -= puff * .62 * np.exp(-((x - dx) ** 2 + (y - dy) ** 2) / .20)
            row.append((x, y, backz(y) + .22 + b))
        G.append(row)
    return sheet(np.transpose(A(G), (1, 0, 2)), out=(0, (y0 + yc) / 2, -30))
def chair_(full):
    w, yc = 2.9, 12.55; L = archline(w, 0, yc, 7 if full else 4); path = np.stack([L[:, 0], L[:, 1], backz(L[:, 1])], -1); r = np.interp(L[:, 1], [0, .6, 5, 8, 15.6], [.26, .27, .38, .36, .42]); o = [walnut(tube(path, r, 5 if full else 3, flat=.8))]
    dips = [(-1.15, 9.9), (1.15, 9.9), (0, 11.5), (-1.15, 13.0), (1.15, 13.0)] if full else []; f = pillow(2.36, 8.0, yc, 23 if full else 9, 25 if full else 9, .62, dips); b = pillow(2.36, 8.0, yc, 9, 9, .22, []); bv = b[0].copy(); bv[:, 2] = 2 * (backz(bv[:, 1])) - bv[:, 2] + .1
    o += [velvet(cut(f, 130 if full else 22)), velvet(cut((bv, b[1][:, ::-1]), 26 if full else 10), 0x3e0818, 0x761428), walnut(move(box(5.2, .62, .5, .12 if full else 0, 1) if not full else cut(box(5.2, .62, .5, .12), 26), (0, 7.75, backz(7.75))), uv='x')]
    s = box(6.0, 1.5, 5.8, .6, 1); v = s[0]; v = v * np.stack([1 + .035 * v[:, 2] / 2.9, np.ones(len(v)), np.ones(len(v))], -1); up = v[:, 1] > 0; v[:, 1] += np.where(up, .30 * np.sqrt(np.clip(1 - (v[:, 0] / 3.1) ** 2, 0, 1) * np.clip(1 - (v[:, 2] / 3) ** 2, 0, 1)), 0); o.append(velvet(move(cut((v, s[1]), 84 if full else 26, .03 if full else 0, .8, 3), (0, 5.95, .05)), c=0x5e0a14, c2=0xcc2c3c))
    rail = box(6.05, .95, 5.7, .14, 1) if full else box(6.05, .95, 5.7); o.append(walnut(move(cut(rail, 40) if full else rail, (0, 4.85, .05)), uv='x'))
    lg = [(0, 4.9, 0), (0, 4.0, .16), (0, 2.5, .10), (0, 1.1, -.04), (0, .3, .14), (0, 0, .24)]; lr = [.52, .5, .32, .21, .26, .34]
    if not full: lg, lr = [lg[i] for i in (0, 2, 5)], [.5, .32, .28]
    for x in (-1, 1): o.append(walnut(tube(A(lg) + [x * 2.5, 0, 2.45], lr, 5 if full else 3)))
    if full:
        o += [gilt(tube([(x * 1.012, 5.36, z * 1.012 + .05) for x, z in ((-2.6, 2.85), (2.6, 2.85), (3.05, 2.4), (3.0, -2.4), (2.6, -2.85), (-2.6, -2.85), (-3.0, -2.4), (-3.05, 2.4), (-2.6, 2.85))], .1, 3, close=False), ao=.5)]
        q = archline(w, 8.1, yc, 4, .36); o.append(gilt(tube(np.stack([q[:, 0], q[:, 1], backz(q[:, 1]) + .26], -1), .1, 3, close=False), ao=.5)); o.append(gilt(join([move(ball(.16, (1, 1, .6), 6), (dx, dy, backz(dy) + .52)) for dx, dy in dips]), ao=.3))
        o += [walnut(tube([(x * 2.5, 2.0, 2.4), (x * 2.5, 2.05, backz(2.05))], .17, 4)) for x in (-1, 1)] + [walnut(tube([(-2.5, 2.05, -.2), (2.5, 2.05, -.2)], .17, 4)), gilt(cut(lathe([(0, 0), (.5, 0), (.62, .3), (.3, .55), (.34, .8), (0, 1.0)], 8), 40).__class__(move(cut(lathe([(0, 0), (.5, 0), (.62, .3), (.3, .55), (.34, .8), (0, 1.0)], 8), 40), (0, 15.62, backz(15.6)))))]
    return o
@thing('chair')
def chair(): return chair_(True)
@thing('chairS')
def chairS(): return chair_(False)


# ------------------------------------------------------------------------------------------------------------------------- tables under cloth: 7 round, 10.9 high
def linen(m, c=0xae9d90, c2=0xe4d8c6, **k): return P(m, 'cloth', c, c2, tone=.09, soft=.14, hue=.5, r=.86, two=True, **k)
def draped(m, light, shade, hem, y0, y1, seed=0, wide=.30, side=None, plane=None, deep=None, **k):
    """a hanging cloth as a painter sees it: of every fold one flank catches the light and the other is in shade, and the whole sinks into dusk towards the hem. side: None (round a table), or the way along a straight edge"""
    v, f = m; t = v[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); w = np.linalg.norm(n, axis=1) + 1e-9; n = n / w[:, None]; pl = np.unique(np.round(n * 14), axis=0, return_inverse=True)[1].reshape(-1) if plane is None else plane; k1 = pl.max() + 1
    mean = lambda a: np.stack([np.bincount(pl, a[:, i] * w, k1) for i in range(3)], -1)[pl] / np.bincount(pl, w, k1)[pl][:, None]; q = mean(t.mean(1)); out = nrm(q * [1, 0, 1]) if side is None else np.stack([np.sign(q[:, 0]), 0 * q[:, 0], 0 * q[:, 0]], -1)          # (one plane, one brushful, however many triangles it has)
    n = nrm(mean(n * np.where((n * (out + [0, .5, 0])).sum(1, keepdims=True) < 0, -1, 1))); along = np.stack([out[:, 2], 0 * out[:, 0], -out[:, 0]], -1); rs = np.random.default_rng(seed); own = rs.random(k1)[pl]; u = (n * along).sum(1) + .2 * (own * 2 - 1); top = n[:, 1] > .8
    c = lin(shade) + (lin(light) - lin(shade)) * ss(-wide, wide, u)[:, None]; c[top] = lin(light); c = np.repeat(c[:, None], 3, 1); h = ss(y0, y1, t[..., 1])[..., None]; c = c * (lin(hem) + (1 - lin(hem)) * h) * (1 if deep is None else deep[f][..., None]) * (1 + k.pop('tone', .07) * 2.4 * (((own * 7.31) % 1) - .5))[:, None, None]
    return P(m, 'cloth', light, tone=0, soft=.12, hue=.5, r=k.pop('r', .86), two=True, col=c, **k)
# A square cloth over a round table (art/targets/p1, p2). Its folds begin as nothing in the table's edge - which stays a clean round line - and open on the way down, so every flank is a tall narrow
# triangle or a broad quiet plane. At each of its four corners one fold stands out and hangs down in a point; beside it, now left, now right, a second; near the middle of the side, where the
# cloth is shortest, a shallow one. A ridge is a narrow strip that catches the light; the valley lies close behind it or far, so of every fold one flank is broad and the other steep. Under it a
# crimson cloth, laid with its corners where the white one is shortest: white points and red ones by turns, and below them the dark under the table, with its legs in it.
def pleats(seed, full=True):
    """the creases all round: [angle, lean (how far out for every unit it falls), side of the strip, 1 ridge | 0 valley]"""
    rs = np.random.default_rng(seed); G = []; u = rs.uniform
    for k in range(4):
        c = PI / 4 + k * PI / 2; G.append((c + u(-.03, .03), u(.115, .14)))
        if not full: G.append((c + PI / 4 + u(-.1, .1), u(.05, .08)))
        elif rs.random() < .5: G += [(c + u(.30, .42), u(.06, .09)), (c + PI / 4 + u(.02, .12), u(.045, .08))]
        else: G += [(c + PI / 4 - u(.02, .12), u(.045, .08)), (c + PI / 2 - u(.30, .42), u(.06, .09))]
    L = []
    for i, (a, l) in enumerate(G):
        b = G[(i + 1) % len(G)][0] + (TAU if i == len(G) - 1 else 0); d = .012 + .007 * rs.random(); f = u(.2, .34) if rs.random() < .6 else u(.66, .8); L += [(a - d, l, -1, 1), (a + d, l, 1, 1), (a + (b - a) * f, u(-.035, -.005), 0, 0)]
    return A(L)
def around(C, step):
    """the columns of the cloth: every crease, and what a round edge needs between them: [angle, lean (x, z), chord (x, z), ridge 0..1, whose flank]"""
    n = len(C); a, lean, sp, up = C.T; at = lambda q: A([np.sin(q), np.cos(q)]); D = [at(q) * l + A([np.cos(q), -np.sin(q)]) * e * .016 for q, l, e in zip(a, lean, sp)]; o = []
    for i in range(n):
        j = (i + 1) % n; b = a[j] + (TAU if j == 0 else 0); m = max(1, int(np.ceil((b - a[i]) / step - .2)))
        for q in range(m): u = q / m; o.append((a[i] + (b - a[i]) * u, *(D[i] * (1 - u) + D[j] * u), *(at(a[i]) * (1 - u) + at(b) * u), up[i] * (1 - u) + up[j] * u, i))
    return A(o)
def fall(W, R, d, H):
    """the cloth at the depths d (columns, rows) under the edge: round where it begins, flat from fold to fold lower down"""
    a = W[:, 0]; rim = np.stack([np.sin(a), np.cos(a)], -1); k = ss(0, 2.6, d)[..., None]; xz = (rim[:, None] * (1 - k) + W[:, None, 3:5] * k) * R + W[:, None, 1:3] * d[..., None]; return np.stack([xz[..., 0], H - d, xz[..., 1]], -1)
def corner(a, S, q=0.0): return S / np.maximum(np.abs(np.cos(a + q)), np.abs(np.sin(a + q))) - S          # (a square of half width S: how much longer it is in the direction a than across its middle)
def planes_of(nu, nv, wrap, side, seed=0, own=None):
    """which plane a triangle of the sheet belongs to: from edge to hem it is ONE for every flank (side: is this quad on a hanging part? own: whose flank a column is in)"""
    q = []; free = 10000
    for i in range(nu if wrap else nu - 1):
        for j in range(nv - 1):
            for h in (0, 1): free += 1; q.append((i if own is None else own[i]) if side(i, j) else free)
    return np.unique(q, return_inverse=True)[1].reshape(-1)
def flat3(xz, y): return np.stack([xz[:, 0], np.broadcast_to(y, len(xz)), xz[:, 1]], -1)
CREAM, DUSK, HEM = 0xfde2ae, 0xd49a80, 0xe0ac94          # the white cloth: in the light, in its own shade, and what is left of both down at the hem
def laid(seed, tint, full=True, R=7.0, H=11.0):
    W = around(pleats(seed, full), .23 if full else .40); a, up, own = W[:, 0], W[:, 5], W[:, 6].astype(int); n = len(W); rim = np.stack([np.sin(a), np.cos(a)], -1)
    hang = 4.5 + corner(a, 11.5) * .62 + .22 * up - .12; hem = (1 - .13 / hang) if full else None; t = np.stack([0 * a, .36 + 0 * a, *([hem] if full else []), 1 + 0 * a], 1); G = np.concatenate([np.stack([flat3(rim * .05, H + .07), flat3(rim * (R * .968), H + .07)], 1), fall(W, R, t * hang[:, None], H)], 1); nv = G.shape[1]
    dk = 1 + np.where(up[:, None] > .5, .06, -.30) * np.clip(t * 1.6, 0, 1); dk[:, 0] = 1.12; dk[:, -1] *= 1.32 if full else 1; white = draped(sheet(G, True, (0, -40, 0)), CREAM, DUSK, HEM, 1.6, 10.6, tint, wide=.2, plane=planes_of(n, nv, True, lambda i, j: j >= 2, tint, own), deep=np.concatenate([np.ones((n, 2)), dk], 1).reshape(-1))
    fell = 6.7 + corner(a, 13.7, PI / 4) * .40 + .15 * up - .1; t = np.stack([.44 + 0 * a, .74 + 0 * a, 1 + 0 * a] if full else [.44 + 0 * a, 1 + 0 * a], 1); G = fall(W, R - .2, t * fell[:, None], H); nv = G.shape[1]
    crimson = draped(sheet(G, True, (0, 0, 0)), 0xe04a5c, 0x80183a, 0x9a5a70, .6, 7.5, seed, wide=.32, tone=.10, plane=planes_of(n, nv, True, lambda i, j: True, seed, own), deep=np.repeat(np.where(up > .5, 1.06, .74), nv))
    leg = lathe([(.30, 0), (.40, .3), (.24, .9), (.34, 6.4), (.5, 10.6)] if full else [(.36, 0), (.44, 10.6)], 5 if full else 3); legs = join([move(leg, (np.sin(q) * 4.7, 0, np.cos(q) * 4.7), (0, q, 0)) for q in np.arange(4) * PI / 2 + .4])
    return [crimson, white, walnut(legs, 0x24100c, 0x4a2618)]
@thing('rtable')
def rtable(): return laid(1, 1)
@thing('rtable2')
def rtable2(): return laid(4, 5)
@thing('rtableS')
def rtableS(): return laid(2, 3, False)
@thing('longcloth')
def longcloth():
    """the cloth of the long table: 14.4 wide, 79.6 long, 11 high; it hangs 3.6 to 5.4 down the long sides, open at the ends. Its folds as those of the round ones: nothing in the straight edge, open at the hem, every few of them a long point"""
    G = []; pl = []; dk = []
    for s in (-1, 1):
        rs = np.random.default_rng(3 + s); K = 15; w = rs.choice([.7, .9, 1.1, 1.5, 1.9], K); w = w / w.sum() * 79.6; end = np.cumsum(w) - 39.8; L = [(-39.8, .02, 0, 0, 3.9)]
        for i in range(K - 1):
            big = i % 3 == 1; l = rs.uniform(.13, .17) if big else rs.uniform(.06, .10); h = rs.uniform(4.9, 5.4) if big else rs.uniform(4.0, 4.5); d = .10 + .05 * rs.random()
            L += [(end[i] - d, l, -1, 1, h), (end[i] + d, l, 1, 1, h), (end[i] + w[i + 1] * (rs.uniform(.2, .34) if rs.random() < .6 else rs.uniform(.66, .8)), rs.uniform(-.03, 0), 0, 0, rs.uniform(3.6, 4.0))]
        L.append((39.8, .02, 0, 0, 3.9)); z, lean, sp, up, hang = A(L).T; n = len(z); t = np.stack([0 * z, .36 + 0 * z, 1 - .13 / hang, 1 + 0 * z], 1); d = t * hang[:, None]
        H = np.stack([s * (7.2 + lean[:, None] * d), 11.0 - d, z[:, None] + (sp * .03)[:, None] * d], -1); G.append(sheet(np.concatenate([np.stack([flat3(np.stack([0 * z, z], -1), 11.06), flat3(np.stack([s * 6.95 + 0 * z, z], -1), 11.06)], 1), H], 1), out=(0, -400, 0)))
        pl.append(planes_of(n, 6, False, lambda i, j: j >= 2, 7) + 100000 * (s > 0)); k = 1 + np.where(up[:, None] > .5, .06, -.30) * np.clip(t * 1.6, 0, 1); k[:, 0] = 1.12; k[:, -1] *= 1.32; dk.append(np.concatenate([np.ones((n, 2)), k], 1).reshape(-1))
    v = np.concatenate([G[0][0], G[1][0]]); f = np.concatenate([G[0][1], G[1][1] + len(G[0][0])]); return [draped((v, f), CREAM, DUSK, HEM, 6.0, 10.9, 7, wide=.2, side=1, plane=np.unique(np.concatenate(pl), return_inverse=True)[1].reshape(-1), deep=np.concatenate(dk))]
@thing('runner')
def runner():
    """a red runner down the long table, 3.4 wide, 79 long, gold along its edges"""
    z = np.linspace(-39.4, 39.4, 40); G = lambda xs, y: sheet(A([np.stack([np.full(40, x), y + .015 * np.sin(z * 3 + x), z + .1 * np.sin(z + x)], -1) for x in xs])); return [velvet(cut(G((-1.7, -.6, .6, 1.7), 11.12), 110), 0x6a1024, 0x941c34, two=True, ao=.3), *[P(cut(G((s * 1.42, s * 1.6), 11.15), 40), 'cloth', 0xc8902c, 0xe8b850, r=.5, metal=.4, two=True, ao=.2) for s in (-1, 1)]]
@thing('napkin')
def napkin():
    """a napkin that fell off a lap, 2.8 across"""
    u, w = np.meshgrid(np.linspace(-1.4, 1.4, 11), np.linspace(-1.4, 1.4, 11), indexing='ij'); p = np.stack([u, 0 * u, w], -1).reshape(-1, 3); h = .22 + .24 * noise(p, .9, 4) + .12 * noise(p, 2, 9); q = p * [.92, 1, .92] + noise3(p, .8, 2) * [.35, 0, .35]; q[:, 1] = np.maximum(.03, h + .25 * np.exp(-((u + .4 * w).ravel() ** 2) * 3)); return [linen(cut(sheet(q.reshape(11, 11, 3)), 64), 0xd8ccbc, 0xfaf2e6)]


# ------------------------------------------------------------------------------------------------------------------------- what is eaten and drunk
@thing('underdish')
def underdish():
    """what one sees of a plate (r 1.72) that flies past: its foot, the dark hollow in it, a painted line round its back"""
    foot = P(lathe([(.80, .0), (.85, -.13), (.98, -.14), (1.05, .015)], 24), 'glaze', 0xd8c8b4, 0xf4ecde, tone=.08, r=.2, uv='round', ao=.3); hollow = P(lathe([(0, -.012), (.82, -.014)], 24), 'glaze', 0xa8907c, tone=.10, r=.3, uv='round', two=True, ao=0)
    line = [P(lathe([(a, .052 + (a - 1.07) * .355 - .014), (b, .052 + (b - 1.07) * .355 - .014)], 30), 'glaze', c, tone=.12, r=.22, uv='round', two=True, ao=0) for a, b, c in ((1.22, 1.29, 0xc8963c), (1.42, 1.60, 0x2f5f9a))]; return [foot, hollow, *line]
def dish(r=1.72): return P(plate(r, 7, 50), 'glaze', 0xf4ecde, tone=.05, r=.16, uv='round', ao=.3)
def parsley(n, r, y, L=.55, seed=0): rs = np.random.default_rng(seed); return leafs([((np.sin(a) * r * rs.random(), y, np.cos(a) * r * rs.random()), (np.sin(a), .5, np.cos(a)), (0, 1, 0), L * rs.uniform(.8, 1.3)) for a in rs.random(n) * TAU], 'basil', 0x2f7a22, 0x7cc03a, seed=seed, seg=(0, 2, 4), r=.35)
@thing('pasta')
def pasta():
    """a plate of spaghetti al pomodoro"""
    rs = np.random.default_rng(6); st = []
    for i in range(7): a0, r0 = rs.random() * 6, rs.uniform(.45, .92); st.append(tube([(np.sin(a0 + t * 4.4) * r0 * (1 + .1 * np.sin(t * 9 + i)), .36 + .10 * i * .62 + .06 * np.sin(t * 7 + i), np.cos(a0 + t * 4.4) * r0) for t in np.linspace(0, 1, 8)], .11, 3, close=False))
    return [dish(), P(cut(lathe([(0, .2), (1.02, .22), (.95, .42), (.5, .78), (0, .86)], 16, 8), 50, .06, 2, 1), 'cheese', 0xd89a3c, 0xf2c868, tone=.16, r=.5, uv='box'), P(join(st), 'cheese', 0xe8b450, 0xfad888, tone=.14, r=.4), P(move(cut(lump(.62, (1.1, .42, 1), 60, .08, 2, 3), 34), (0, .86, 0)), 'skin', 0x9a1c0c, 0xd83c1c, tone=.16, r=.25), parsley(2, .3, 1.02, .6, 2)]
@thing('roast')
def roast():
    """a roast with potatoes and herbs"""
    return [dish(), *[P(move(cut(lump(.62, (1.25, .42, .72), 60, .07, 1.6, 8 + i), 30), (-.35 + .34 * i, .48 + .10 * i, -.35 + .1 * i), (0, .5, .25)), 'skin', 0x7a3616, 0xc06a34, tone=.18, r=.35) for i in range(3)], *[P(move(cut(lump(.36, (1.2, .85, 1), 40, .05, 2, 20 + i), 22), p), 'skin', 0xc8882c, 0xf0c25e, tone=.16, r=.4) for i, p in enumerate([(.75, .5, .45), (.2, .5, .85), (.85, .48, -.25), (-.6, .48, .72)])], parsley(4, .9, .5, .6, 5)]
@thing('salad')
def salad():
    rs = np.random.default_rng(9); L = [((np.sin(a) * r, .32 + .3 * (1 - r), np.cos(a) * r), (np.sin(a) * .8 + rs.normal(0, .3), .55, np.cos(a) * .8), (0, 1, 0), rs.uniform(.8, 1.25)) for a, r in zip(np.arange(15) * 2.4, np.sqrt(rs.random(15)) * .85)]
    return [dish(), leafs(L, 'basil', 0x3a8a24, 0xa8d850, seed=3, seg=(0, 1, 3, 4), bend=.6, r=.35), *[P(move(cut(lump(.34, (1, .8, 1), 40, .03, 2, i), 22), p), 'skin', 0xb81a10, 0xec4024, tone=.12, r=.18) for i, p in enumerate([(.5, .62, .3), (-.5, .6, .1), (.05, .66, -.55)])]]
@thing('candle')
def candle():
    """a candle in a brass stick: the wick at y 4.15"""
    s = cut(lathe([(0, 0), (.95, 0), (1.0, .12), (.5, .3), (.22, .5), (.3, .72), (.17, .95), (.17, 1.35), (.42, 1.55), (.5, 1.75), (.34, 1.8)], 12), 110); return [brass(s, uv='round'), *wax(1.7, 2.3)]
def wax(y, h, r=.27, x=0.0, z=0.0, seg=7):
    """a candle that has burnt a while: the light shines through its upper end"""
    o = []; rs = np.random.default_rng(int(x * 100 + z * 37 + h * 50) % 999); 
    for y0, y1, e, c, c2 in ((0, .62, .10, 0xd8b078, 0xf0cf98), (.62, 1.0, 1.0, 0xf4b45c, 0xffe0a0)): m = lathe([(r * (1.06 if y0 == 0 else 1), y + h * y0), (r * (1 if y1 < 1 else .9), y + h * y1)] + ([(0, y + h * .98)] if y1 == 1 else []), seg); o.append(P(move(m, (x, 0, z)), 'plain', c, c2, tone=.06, soft=.1, r=.5, e=e, ao=.2))
    return o + [P(tube([(x, y + h * .96, z), (x + .02, y + h + .16, z)], .03, 3), 'plain', 0x1a1210, ao=0)]
def cup_(x, y, z, c=0x5a3a22): return P(move(lathe([(0, -.45), (.16, -.4), (.2, -.1), (.56, .05), (.6, .22), (.3, .2)], 7), (x, y, z)), 'copper', c, 0xb87a3c, tone=.2, r=.35, metal=1, uv='round', ao=.5)
@thing('candelabra')
def candelabra():
    """three candles on curved brass arms, 5 across; wicks at y 6.0 (middle), 5.2 (x +-1.9)"""
    o = [brass(cut(lathe([(0, 0), (1.15, 0), (1.2, .14), (.6, .36), (.26, .6), (.38, .9), (.2, 1.2), (.17, 2.4), (.3, 2.62), (.17, 2.9), (.2, 3.3), (.45, 3.42), (.5, 3.6), (.3, 3.62)], 11), 130), uv='round')]; o += wax(3.55, 2.3)
    for s in (-1, 1): o += [brass(tube(spline([(0, 2.4, 0), (s * .7, 1.95, 0), (s * 1.5, 2.1, 0), (s * 1.9, 2.75, 0)], 8), [.13, .12, .11, .1, .1, .1, .11, .13], 4)), P(move(lathe([(.1, -.1), (.42, .08), (.46, .24), (.28, .24)], 8), (s * 1.9, 2.8, 0)), 'copper', 0xb8862e, 0xf0c060, tone=.2, r=.3, metal=1), *wax(2.95, 2.1, .25, s * 1.9)]
    return o
@thing('candlejar')
def candlejar():
    """a small candle in a cut glass, all aglow"""
    return [P(cut(lathe([(0, 0), (.75, 0), (.82, .12), (.95, 1.5), (.98, 1.9), (.9, 1.92), (.86, 1.5), (.7, .4), (0, .3)], 12), 90), 'glaze', 0xc8580c, 0xffc458, tone=.34, soft=.3, hue=.6, r=.12, e=.9, uv='round', ao=0), P(lathe([(0, .3), (.6, .32), (.6, .9), (0, .95)], 7), 'plain', 0xffe2a8, tone=.05, e=2.4, ao=0)]
@thing('bouquet')
def bouquet():
    """roses in a little painted vase, 5 high: a round, full head"""
    rs = np.random.default_rng(31); pts, lv, core = cushion(rs, [((0, 3.35, 0), 1.45)], 19, back=-2); pts = [q for q in pts if q[0][1] > 2.3]
    L = [((np.sin(a) * .5, 2.25, np.cos(a) * .5), (np.sin(a), .1 + .3 * (i % 2), np.cos(a)), (0, 1, 0), 1.5) for i, a in enumerate(np.arange(9) / 9 * TAU)]; return [P(cut(lathe([(0, 0), (.5, 0), (.56, .1), (.82, .7), (.74, 1.4), (.42, 1.9), (.55, 2.2), (.45, 2.2)], 14), 90), 'glaze', 0xd8d4d8, 0xf6f0e6, tone=.06, r=.2, uv='round'), P(tube([(np.sin(a) * .84, .72, np.cos(a) * .84) for a in np.linspace(0, TAU, 13)], .06, 3, close=False), 'glaze', 0x2a4a9a, r=.2, ao=0), core, *petals(pts, .66, 33, .05, 'kite', BLUSH), leafs(L, 'basil', 0x263c0c, 0x9cac28, seed=8, seg=(0, 1, 3, 4))]
@thing('cooler')
def cooler():
    """a wine cooler on its stand, 10 high: silver, ice, a bottle's neck"""
    o = [silver(cut(lathe([(0, 6.4), (1.3, 6.4), (1.45, 6.6), (1.95, 8.6), (2.15, 9.9), (2.35, 10.0), (2.3, 10.12), (2.05, 10.0), (1.85, 8.8)], 20, 22), 200, .04, 1.4, 3))]
    for i in range(3): a = i / 3 * TAU + .4; o.append(iron(tube(spline([(np.sin(a) * 1.75, 7.2, np.cos(a) * 1.75), (np.sin(a) * 1.5, 5.6, np.cos(a) * 1.5), (np.sin(a) * .7, 3.4, np.cos(a) * .7), (np.sin(a) * 1.0, 1.4, np.cos(a) * 1.0), (np.sin(a) * 2.1, .1, np.cos(a) * 2.1)], 10), .15, 4), c=0x4a3830))
    o += [iron(tube([(np.sin(a) * q, y, np.cos(a) * q) for a in np.linspace(0, TAU, 13)], .13, 4, close=False), c=0x4a3830) for q, y in ((1.78, 7.2), (.78, 3.4))]; o += [silver(loop((s * 2.1, 9.2, 0), (s, .1, 0), 1.2, .55, .12)) for s in (-1, 1)]; rs = np.random.default_rng(2)
    o.append(P(join([move(cut(box(.8, .7, .8, .12, 1), 26), (np.sin(i * 1.7) * rs.uniform(.5, 1.35), 9.75 + rs.random() * .45, np.cos(i * 1.7) * rs.uniform(.5, 1.35)), rs.random(3) * 3) for i in range(8)]), 'glaze', 0xa8c4dc, 0xeaf6ff, tone=.25, r=.06, e=.03)); bo = placed([*bottle(OIL, 90, 3.3, 0x0f3a18, 0x2f8a3c, 0x2a7034, 0x48a04c, 21, .02), P(lathe([(.3, 3.75), (.4, 4.66), (.4, 4.9), (0, 4.94)], 9), 'brush', 0xc89a34, r=.4)], (.35, 8.0, .1), (.28, 0, -.26)); return o + bo
@thing('cloche')
def cloche():
    """a silver tray with its dome, 6.6 across"""
    a = np.linspace(0, TAU, 21); return [silver(cut(lathe([(0, 0), (2.9, 0), (3.3, .22), (3.34, .34), (3.1, .3), (2.8, .16), (0, .16)], 24), 130), 0x7a8090, 0xc8ced8), silver(cut(lathe([(2.55, .2), (2.62, .34), (2.5, 1.1), (2.05, 2.15), (1.25, 2.95), (.45, 3.3), (0, 3.34)], 26, 18), 170, .015, 1.2, 4), 0x767c8c, 0xf2f4fa), silver(tube([(np.sin(q) * 2.62, .3, np.cos(q) * 2.62) for q in a], .09, 4, close=False), ao=0), silver(move(cut(lathe([(0, 0), (.3, 0), (.16, .22), (.4, .5), (.34, .78), (0, .9)], 10), 50), (0, 3.3, 0)))]
@thing('salver')
def salver():
    """the silver tray he rides on, seen from close by: a bed of turned metal (it leans a breath this way and that, so that the light lies on it in two broad fans, as on every turned disc), two engraved rings, a beaded rim, two handles. 5 across, its bed at y .2"""
    n = 28; H = .011 * np.sin(np.arange(n) / n * TAU * 2 + .6) + .003 * np.sin(np.arange(n) / n * TAU * 5); v, f = lathe([(0, .02), (1.9, .02), (2.2, .07), (2.44, .36), (2.5, .46), (2.42, .52), (2.34, .44), (2.14, .2), (1.6, .2), (1.5, .2), (.74, .2), (.64, .2), (0, .2)], n)
    r = np.hypot(v[:, 0], v[:, 2]); k = np.round(np.arctan2(v[:, 0], v[:, 2]) / TAU * n).astype(int) % n; up = (v[:, 1] > .15) & (r < 2.4); v = v.copy(); v[:, 1] += np.where(up, H[k] * r / 2.14, 0); q = v[f].mean(1); rr = np.hypot(q[:, 0], q[:, 2]); top = q[:, 1] > .13; ring_ = top & (((rr > 1.5) & (rr < 1.6)) | ((rr > .64) & (rr < .74))); bed = top & ~ring_
    b = 40; bead = tube([(np.sin(t) * 2.46, .5, np.cos(t) * 2.46) for t in np.linspace(0, TAU, b + 1)], [.105 if i % 2 else .06 for i in range(b + 1)], 4, close=False)
    return [silver((v, f[bed]), 0xa8a4a8, 0xccc4c0, tone=.03, flat=True, ao=.3), silver((v, f[ring_]), 0x4a4244, 0x5c5250, tone=.05, ao=0), silver((v, f[~top]), 0x787476, 0xa8a098, tone=.05), silver(bead, 0xd8d0c8, 0xfaf0e2, tone=.1, ao=0)] + [silver(tube(spline([(s * 2.36, .46, -.66), (s * 2.78, .62, -.5), (s * 3.02, .68, 0), (s * 2.78, .62, .5), (s * 2.36, .46, .66)], 9), .115, 5), 0xa8a29c, 0xeae0d4, tone=.08, ao=.2) for s in (-1, 1)]
@thing('steelpot')
def steelpot():
    """a cook's big steel pot, as large as 'pot': upright polished panels, a turned bottom, a rolled rim, welded handles"""
    n = 16; H = .035 * np.sin(np.arange(n) / n * TAU * 2 + .9); v, f = lathe([(0, .16), (.9, .1), (1.96, .03), (2.2, .2), (2.25, .56), (2.25, 1.9), (2.25, 3.2), (2.38, 3.42), (2.4, 3.54), (2.26, 3.56)], n)
    r = np.hypot(v[:, 0], v[:, 2]); k = np.round(np.arctan2(v[:, 0], v[:, 2]) / TAU * n).astype(int) % n; v = v.copy(); v[:, 1] += np.where((v[:, 1] < .15) & (r > .1), H[k] * r / 1.96, 0)
    i = lathe([(2.26, 3.56), (2.15, 3.2), (2.1, .5), (1.86, .24), (0, .22)], 16)
    return [silver((v, f), 0x5e5a5e, 0xa8a09c, tone=.1, flat=True), silver(i, 0x46424a, 0x86807e, tone=.08, flat=True)] + [silver(tube(spline([(s * 2.2, 2.62, -.72), (s * 2.62, 2.72, -.66), (s * 2.9, 2.76, 0), (s * 2.62, 2.72, .66), (s * 2.2, 2.62, .72)], 8), .12, 5), 0x8a8480, 0xd8cec2, tone=.08, ao=.3) for s in (-1, 1)]
@thing('steellid')
def steellid():
    """its lid, polished in sectors; the rim at y 0, 4.6 across"""
    return [silver(lathe([(2.02, -.02), (2.32, .0), (2.34, .1), (2.1, .2), (1.5, .44), (.7, .62), (0, .66)], 20), 0x868c9a, 0xe4e8f2, flat=True), silver(tube(spline([(-.62, .5, 0), (-.5, .98, 0), (0, 1.12, 0), (.5, .98, 0), (.62, .5, 0)], 8), .11, 5), 0x9aa0ae, 0xe6eaf4, ao=.3), silver((lathe([(2.02, -.02), (1.4, .3), (0, .5)], 12)[0], lathe([(2.02, -.02), (1.4, .3), (0, .5)], 12)[1][:, ::-1]), 0x3a3c46, 0x6a6e7c, flat=True)]
@thing('dome')
def dome():
    """the bell of a waiter's cloche on its own (it falls and rolls): upright polished panels as in art/targets/p1, 4 across"""
    n = 18; v, f = lathe([(1.98, .02), (2.08, .0), (2.1, .1), (1.99, .2), (1.95, .76), (1.72, 1.42), (1.2, 1.95), (.5, 2.22), (0, 2.27)], n); iv, jf = lathe([(1.98, .02), (1.86, .76), (1.62, 1.38), (1.1, 1.86), (0, 2.14)], 12)
    return [silver((v, f), 0x767c8c, 0xf2f4fa, flat=True), silver((iv, jf[:, ::-1]), 0x3a3c46, 0x6a6e7c, flat=True), silver(lathe([(0, 2.2), (.14, 2.24), (.1, 2.36), (.3, 2.56), (.26, 2.78), (0, 2.88)], 9), 0xc8a060, 0xffe8b0, ao=.2)]
@thing('tray')
def tray(): return [silver(cut(lathe([(0, 0), (2.9, 0), (3.36, .24), (3.42, .38), (3.16, .34), (2.8, .16), (0, .16)], 24), 150), 0x7a8090, 0xd8dee8), silver(tube([(np.sin(q) * 3.4, .36, np.cos(q) * 3.4) for q in np.linspace(0, TAU, 19)], .1, 4, close=False), ao=0)]


# ------------------------------------------------------------------------------------------------------------------------- light
def bronze(m, **k): return P(m, 'iron', k.pop('c', 0x3c2a22), k.pop('c2', 0x8a5c34), tone=.24, hue=.4, r=.4, metal=.85, **k)
def fat(x, y, z, r=.8, h=2.0, seg=8, full=True):
    """a thick candle that has burnt for hours (the wick at y + h): the light stands in it, nearly white under the flame, amber further down, brown at the foot"""
    prof = [(r * 1.05, 0), (r, h * .3), (r, h * .72), (r * .97, h), (r * .7, h * .95), (0, h * .93)] if full else [(r * 1.04, 0), (r, h), (0, h * .97)]
    v, t = lathe(prof, seg); T = [0, .3, .72, 1.0]; K = A([[.16, .045, .014], [.46, .15, .035], [.86, .40, .10], [1.0, .66, .24]]); u = np.clip(v[t][:, :, 1] / h, 0, 1); col = np.stack([np.interp(u, T, K[:, i]) for i in range(3)], -1)
    return P((v + A([x, y, z]), t), 'plain', 0xffffff, col=col, tone=.05, soft=.1, r=.5, e=1.1, ao=.1)
def saucer(x, y, z, r, seg, full=True): return gilt(move(lathe([(0, -.55), (.22, -.45), (.28, -.18), (r, .06), (r * 1.06, .24), (r * .7, .16)] if full else [(.25, -.4), (r, .1), (r * .6, .16)], seg), (x, y, z)), 0x8a5520, 0xe8a84a, uv='round', ao=.4)
def chandelier_(full):
    """a crown of thick candles, as in the target pictures: 14 across, the ring at y 0; wicks at y 2.75 on r 6.75, every 40 degrees from 0; chains go up to a dish at y 8"""
    N = 9; R = 6.8; s = 24 if full else 13; band = lambda prof, seg=s: lathe(prof, seg); dark = lambda m: P(m, 'iron', 0x38202a, 0x64403a, tone=.2, hue=.5, soft=.2, r=.42, metal=.35, uv='round', ao=.3); g = lambda m, **k: gilt(m, k.pop('c', 0x8a5420), k.pop('c2', 0xe0a044), ao=k.pop('ao', .4), **k)
    o = [dark(band([(R + .3, -.72), (R + .3, .62)])), g(band([(R + .3, .62), (R - .36, .7), (R - .36, -.6), (R + .3, -.72)]), uv='round')]
    urn = [(0, -5.3), (.3, -5.0), (.18, -4.7), (.62, -4.35), (.5, -4.0), (1.7, -2.5), (1.95, -1.75), (1.3, -1.35), (.34, -1.1), (.26, 7.4)] if full else [(0, -5.2), (.5, -4.2), (1.9, -1.9), (.3, -1.1), (.26, 7.4)]
    o += [g(lathe(urn, 9 if full else 6), c=0x5c3418, c2=0xf0b050, uv='round', e=.1), g(lathe([(0, 7.2), (.4, 7.3), (1.2, 7.85), (1.25, 8.1), (0, 8.15)] if full else [(0, 7.2), (1.2, 7.9), (0, 8.1)], 9 if full else 5))]
    n = 6 if full else 4
    for i in range(n):
        d = A([np.sin(i / n * TAU + .35), 0, np.cos(i / n * TAU + .35)]); q = spline([d * .3 + [0, -1.2, 0], d * 3.0 + [0, -1.5, 0], d * 5.4 + [0, -.9, 0], d * 6.6 + [0, -.4, 0]], 7 if full else 3); o.append(g(tube(q, .17, 4 if full else 3)))
        if full: o.append(g(move(lathe([(0, -1.05), (.24, -.8), (.1, -.5), (.08, 0)], 5), d * (R + .02) + [0, -.62, 0])))
    for i in range(N): a = i / N * TAU; x, z = np.sin(a) * 6.75, np.cos(a) * 6.75; o += [saucer(x, .92, z, 1.12, 9 if full else 5, full), fat(x, 1.0, z, .8, 1.78, 8 if full else 6, full)]
    for i in range(4 if full else 3):
        a = i / (4 if full else 3) * TAU + .3; A0, B0 = A([np.sin(a) * 6.6, .7, np.cos(a) * 6.6]), A([np.sin(a) * 1.0, 7.9, np.cos(a) * 1.0]); k = 17 if full else 2; o.append(g(tube([A0 + (B0 - A0) * t for t in np.linspace(0, 1, k)], [.17 if q % 2 else .06 for q in range(k)] if full else .09, 3), ao=0))
    return o
@thing('chandelier')
def chandelier(): return chandelier_(True)
@thing('chandelierS')
def chandelierS(): return chandelier_(False)
@thing('sconce')
def sconce():
    """a wall light of three thick candles; the wall at z 0, it stands off to +z; wicks at (0, 3.0, 2.6) and (+-1.7, 2.3, 1.9)"""
    pl = cut(move((lambda m: (m[0] * [1, 1, .4], m[1]))(lathe([(0, -2.2), (.5, -1.9), (.85, -.8), (.75, .4), (.95, 1.0), (.5, 1.7), (0, 2.1)], 12)), (0, 0, .1)), 80); o = [gilt(pl, 0x6a4018, 0xd8a044)]
    for x, y, z in ((0, .75, 2.6), (-1.7, .05, 1.9), (1.7, .05, 1.9)): o += [gilt(tube(spline([(0, -.6, .3), (x * .5, -1.35, z * .5), (x * .95, -.9, z * .95), (x, y - .4, z)], 9), .15, 4), 0x6a4018, 0xd8a044), saucer(x, y + .05, z, .82, 8), fat(x, y + .14, z, .58, 2.08, 7)]
    return o


# ------------------------------------------------------------------------------------------------------------------------- on the walls
@thing('banner')
def banner():
    """a crimson banner on a rod: 9 wide, 21 high, hanging from y 0 (the wall behind at z -0.3); gold hem, a wreath with a fork and a spoon"""
    W, H = 9.0, 19.5; nu, nv = 25, 31; tail = lambda u: H + 2.6 * (1 - abs(u) / (W / 2)); wav = lambda x, y: .30 * np.sin(x * 1.25 + .6) * (y / H) ** .6 + .16 * np.sin(x * 2.7 + y * .12) + .15 * np.sin(y * .35 + x)
    on = lambda x, y, d=0.0: (x, -y, wav(x, y) * .55 + .45 + d); G = [[on(x, t * tail(x)) for t in np.linspace(0, 1, nv)] for x in np.linspace(-W / 2, W / 2, nu)]; m = cut(sheet(A(G), out=(0, -10, -90)), 200); gold = lambda pts, **k: P(A(pts) if False else pts, 'cloth', 0xc88a24, 0xf2c45a, tone=.16, hue=.4, r=.42, metal=.55, two=True, ao=.2, **k)
    poly = lambda q: (A([on(x, y, .07) for x, y in q]), A([(0, i, i + 1) for i in range(1, len(q) - 1)])); em = []; cy = 9.2
    for s in (-1, 1):
        for i in range(8):
            a = -1.2 + i * .33; x, y = s * np.cos(a) * 2.9, cy - np.sin(a) * 3.3; t = A([-s * np.sin(a), -np.cos(a)]); n = A([t[1], -t[0]]); L = .95
            for k in (-1, 1): d = nrm(t * .8 + n * k * .75); w = A([-d[1], d[0]]) * .24; p = A([x, y]); em.append(poly([p, p + d * L * .5 + w, p + d * L, p + d * L * .5 - w]))
        ring = [(s * np.cos(a) * 2.9, cy - np.sin(a) * 3.3) for a in np.linspace(-1.35, 1.25, 9)]
        for p, q in zip(ring[:-1], ring[1:]): em.append(poly([(p[0] - .07, p[1]), (p[0] + .07, p[1]), (q[0] + .07, q[1]), (q[0] - .07, q[1])]))
    # fork and spoon crossed (as in the target picture): each drawn upright round (0, 0), then turned about the crossing and laid on the cloth
    def turned(q, a, up): c, e = np.cos(a), np.sin(a); return A([on(u * c - v * e, cy - .15 + u * e + v * c, up) for u, v in q]), A([(0, i, i + 1) for i in range(1, len(q) - 1)])
    grip = [[(-a, p), (a, p), (b, q), (-b, q)] for (a, p), (b, q) in zip([(.12, -.5), (.13, .3), (.15, 1.1), (.18, 1.95)], [(.13, .3), (.15, 1.1), (.18, 1.95), (.21, 2.75)])]          # (in pieces: it lies on the folds)
    fork = [*grip, [(-.17, -.98), (.17, -.98), (.12, -.5), (-.12, -.5)], [(-.5, -1.5), (.5, -1.5), (.17, -.98), (-.17, -.98)], *[[(q - .1, -2.75), (q + .1, -2.75), (q + .125, -1.48), (q - .125, -1.48)] for q in (-.375, 0, .375)]]
    spoon = [*grip, [(-.17, -1.15), (.17, -1.15), (.12, -.5), (-.12, -.5)], [(np.sin(a) * .6 * (1 - .16 * np.cos(a)), -1.9 - np.cos(a) * .95) for a in np.arange(10) / 10 * TAU]]
    em += [turned(q, .56, .17) for q in fork] + [turned(q, -.56, .1) for q in spoon]
    ed = []; xs = np.linspace(-W / 2, W / 2, 11)
    for a, b in zip(xs[:-1], xs[1:]): ed += [poly([(a, tail(a) - .75), (b, tail(b) - .75), (b, tail(b)), (a, tail(a))]), poly([(a, .5), (b, .5), (b, 1.1), (a, 1.1)])]
    for s in (-1, 1):
        for y0, y1 in zip(np.linspace(1, H - .4, 9)[:-1], np.linspace(1, H - .4, 9)[1:]): ed.append(poly([(s * (W / 2 - .5), y0), (s * W / 2, y0), (s * W / 2, y1), (s * (W / 2 - .5), y1)]))
    fr = [move(lathe([(0, -.95), (.16, -.9), (.2, -.2), (.08, 0)], 4), A(on(x, tail(x))) + [0, 0, -.02]) for x in np.linspace(-W / 2 + .2, W / 2 - .2, 15)]; tas = move(cut(lathe([(0, -2.2), (.5, -2.1), (.42, -.8), (.24, -.6), (.36, -.3), (0, 0)], 8), 50), A(on(0, tail(0))) + [0, .1, 0])
    return [velvet(m, 0x6a0c1c, 0xa01c32, two=True, tone=.08, soft=.6), P(join(em), 'cloth', 0xd8a85c, 0xf6d99a, tone=.1, hue=.3, r=.5, metal=.25, two=True, ao=.1), gold(join(ed)), gold(join(fr)), gold(tas), walnut(tube([(-W / 2 - 1.2, .25, .4), (W / 2 + 1.2, .25, .4)], .3, 6), uv='x'), gilt(join([move(ball(.55, (1, 1, 1), 8), (s * (W / 2 + 1.5), .25, .4)) for s in (-1, 1)]), ao=0), P(tube([(-W / 2 + .3, .5, .4), (0, 2.6, .1), (W / 2 - .3, .5, .4)], .07, 3), 'sack', 0xc89a4c, r=.7, ao=0)]
@thing('frame')
def frame():
    """a carved gilt frame round an opening of 12 x 14 (centre 0, the wall at z 0)"""
    w, h = 6.0, 7.0; prof = [(0, .35), (.18, .75), (.55, .62), (.8, 1.15), (1.25, 1.25), (1.6, .8), (1.75, .1)]; o = []
    for i in range(len(prof) - 1):
        (a, za), (b, zb) = prof[i], prof[i + 1]; q = lambda d, z: A([(-w - d, -h - d, z), (w + d, -h - d, z), (w + d, h + d, z), (-w - d, h + d, z)]); A0, B0 = q(a, za), q(b, zb); v = np.concatenate([A0, B0]); f = [t for k in range(4) for t in ((k, 4 + k, 4 + (k + 1) % 4), (k, 4 + (k + 1) % 4, (k + 1) % 4))]; n = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]]); f = A(f); o.append(P((v, f if n[2] > 0 else f[:, ::-1]), 'copper', [0x8a5a1c, 0xe0aa44, 0x7a4e18, 0xd8a03c, 0xf0c060, 0x9a681f][i], tone=.16, hue=.3, r=.34, metal=1))
    for x in (-1, 1):
        for y in (-1, 1): o.append(gilt(cut(move((lambda m: (m[0] * [1, 1, .45], m[1]))(ball(1.15, (1, 1, 1), 14)), (x * (w + 1.0), y * (h + 1.0), 1.05)), 44, .12, 1.6, 3)))
    o.append(gilt(cut(move((lambda m: (m[0] * [1.6, 1, .45], m[1]))(ball(1.0, (1, 1, 1), 14)), (0, h + 1.35, 1.1)), 40, .15, 1.6, 5))); return o


# ------------------------------------------------------------------------------------------------------------------------- pots and plants
VASE = [(0, 0), (2.5, 0), (2.7, .3), (3.5, 2.2), (4.5, 4.4), (4.95, 6.2), (4.7, 8.2), (3.7, 9.9), (2.95, 10.8), (3.0, 11.3), (3.7, 11.7), (3.85, 12.2), (3.6, 12.55), (3.05, 12.4), (2.7, 11.6)]
@thing('lemonvase')
def lemonvase():
    """a big terracotta vase, 9.9 across, 12.5 high, a white band painted with lemons round its belly"""
    ys = A([p[1] for p in VASE[1:9]]); rr = A([p[0] for p in VASE[1:9]]); R = lambda y: np.interp(y, ys, rr); seg = 26; part = lambda y0, y1, n, k: cut(lathe([(R(y) + .0, y) for y in np.linspace(y0, y1, k)], seg), n)
    on = lambda a, y, d=.05: A([np.sin(a) * (R(y) + d), y, np.cos(a) * (R(y) + d)]); fan = lambda pts, c: (A([on(*c, .09), *[on(*p) for p in pts]]), A([(0, i + 1, (i + 1) % len(pts) + 1) for i in range(len(pts))]))
    o = [P(cut(lathe([p for p in VASE if p[1] <= 3.7] + [(R(3.7), 3.7)], seg), 90, .04, .9, 1), 'clay', 0x8a3c1e, 0xc4643a, tone=.14, soft=.2, r=.7, uv='round'), P(part(3.7, 8.5, 130, 7), 'glaze', 0xe4d8c4, 0xf6eede, tone=.05, soft=.08, r=.3, uv='round'), P(cut(lathe([(R(8.5), 8.5)] + [p for p in VASE[1:] if p[1] > 8.5], seg), 150, .04, .9, 2), 'clay', 0x9c4826, 0xd0724a, tone=.14, soft=.2, r=.7, uv='round')]
    for y, h in ((3.78, .30), (4.32, .12), (8.42, .30), (7.86, .12)): o.append(P(lathe([(R(y - h / 2) + .035, y - h / 2), (R(y + h / 2) + .035, y + h / 2)], seg), 'glaze', 0x2a4a9c, 0x3c64bc, tone=.1, r=.25, uv='round', ao=.3))
    st, blu = [], []; G = {k: [] for k in ('lm', 'ld', 'll', 'lf', 'lk', 'dk')}
    def pt(a, y, t, s, x, q, d=.05): c, e = np.cos(t), np.sin(t); return on(a + (x * c - q * e) * s / R(y), y + (x * e + q * c) * s, d)
    LE = [(1.08, 0), (.90, .20), (.66, .48), (.2, .66), (-.35, .62), (-.80, .36), (-1.06, .13), (-1.22, .05), (-1.22, -.05), (-1.06, -.13), (-.80, -.36), (-.35, -.62), (.2, -.66), (.66, -.48), (.90, -.20)]
    def lemon(a, y, t, s):
        n = len(LE); P0 = [pt(a, y, t, s, *p) for p in LE]; O = [pt(a, y, t, s, x * 1.09, q * 1.1, .03) for x, q in LE]; G['dk'].append((A(O), A([(0, i, i + 1) for i in range(1, n - 1)]))); m = [pt(a, y, t, s, x, q, .08) for x, q in ((.45, .06), (-.1, .12), (-.6, .04))]
        for i in range(n):
            j = (i + 1) % n; mx = (LE[i][0] + LE[j][0]) / 2; mm = m[0 if mx > .2 else 1 if mx > -.35 else 2]; up = (LE[i][1] + LE[j][1]) / 2; G['ll' if up > .34 else 'ld' if up < -.25 else 'lm'].append((A([P0[i], P0[j], mm]), A([(0, 1, 2)])))
        for u, v in ((0, 1), (1, 2)): G['lm'].append((A([m[u], m[v], P0[4 if u else 3], P0[11 if u else 12]]), A([(0, 1, 2), (0, 3, 1)])))
    LF = [(0, 0), (.2, .17), (.48, .27), (.78, .2), (1.15, 0)]
    def leaf_(a, y, t, s):
        top = [pt(a, y, t, s, x, q) for x, q in LF]; bot = [pt(a, y, t, s, x, -q) for x, q in LF]; r = [pt(a, y, t, s, x, 0, .07) for x, q in LF]
        for i in range(4): G['lf'].append((A([r[i], r[i + 1], top[i + 1], top[i]]), A([(0, 1, 2), (0, 2, 3)]))); G['lk'].append((A([r[i], r[i + 1], bot[i + 1], bot[i]]), A([(0, 1, 2), (0, 2, 3)])))
    def sprig_(a, y, t, s, k=3):
        for i in range(k): d = -1 if i % 2 else 1; blu.append((A([pt(a, y, t, s, i * .5, 0), pt(a, y, t, s, i * .5 + .35, d * .34), pt(a, y, t, s, i * .5 + .8, d * .3), pt(a, y, t, s, i * .5 + .5, d * .06)]), A([(0, 1, 2), (0, 2, 3)])))
    for k in range(4):
        a = k / 4 * TAU + .35; lemon(a - .06, 5.7, 1.62, 1.42); lemon(a + .32, 5.95, 1.42, 1.16)
        for da, y, t, s in ((.02, 7.35, 3.0, 1.75), (.05, 7.4, 2.35, 1.35), (.14, 7.45, .75, 1.2), (.2, 7.3, .12, 1.6), (-.12, 6.9, 3.75, 1.5), (.43, 6.8, -.75, 1.35), (.12, 5.2, 4.4, 1.25), (.44, 5.2, 5.1, 1.15)): leaf_(a + da, y, t, s)
        sprig_(a - .52, 7.1, .5, .95); sprig_(a - .62, 4.75, .15, .95); sprig_(a + .62, 4.8, 2.9, .85); sprig_(a + .78, 7.2, 2.4, .8)
        L = [(a - .3, 6.95), (a - .02, 7.35), (a + .22, 7.32), (a + .46, 6.8)]; st += [(A([on(p[0], p[1] + .05), on(q[0], q[1] + .05), on(q[0], q[1] - .05), on(p[0], p[1] - .05)]), A([(0, 2, 1), (0, 3, 2)])) for p, q in zip(L[:-1], L[1:])]
    pic = lambda l, c, c2, **k: P(join(l), 'glaze', c, c2, tone=k.pop('tone', .12), hue=.25, r=.28, ao=.2, two=True, **k)
    o += [pic(G['dk'], 0x6a4210, 0x7a4e14, tone=.04), pic(G['lm'], 0xe8ac1a, 0xf4c232, e=.012), pic(G['ll'], 0xf8d24c, 0xffe27a, e=.02), pic(G['ld'], 0xb87a0c, 0xd0921a), pic(G['lf'], 0x3c7a30, 0x5a9a40), pic(G['lk'], 0x1c4420, 0x2a5c28), pic(blu, 0x243c94, 0x3a5cb8), pic(st, 0x3a4a1a, 0x4a5a22)]; return o
@thing('floristpot')
def floristpot():
    """a plain big terracotta pot, 7.8 across, 6 high, earth in it"""
    return [clay([(0, 0), (2.4, 0), (2.55, .2), (3.35, 4.5), (3.8, 4.6), (3.92, 5.8), (3.75, 6.0), (3.4, 5.9), (3.3, 5.3)], 28, 200, seed=9), P(lathe([(3.35, 5.2), (1.5, 5.45), (0, 5.5)], 12), 'clay', 0x2a1a12, r=.95)]
@thing('bougainbush')
def bougainbush():
    """a bush of bougainvillea growing out of a pot: 10 across, from 0 up to 9, sprays hanging over the rim"""
    rs = np.random.default_rng(41); sp = [((0, 6.4, 0), 2.5), ((0, 3.4, 0), 2.6)]
    for k in range(6): a = k / 6 * TAU + .3; sp.append(((np.sin(a) * 3.0, 4.6 + 1.3 * np.sin(k * 2.3), np.cos(a) * 3.0), rs.uniform(1.6, 2.1)))
    for k in range(5): a = k / 5 * TAU + .5; sp.append(((np.sin(a) * 4.5, 1.7 - .9 * (k % 2), np.cos(a) * 4.5), rs.uniform(1.15, 1.5)))
    pts, lv, core = cushion(rs, sp, 15.0, back=-2); lv += bush(26, 4.9, 1.2, 7.4, 1.4, 42, .5); st = [[(0, 0, 0), (np.sin(a) * .8, 2.5, np.cos(a) * .8), (np.sin(a) * 2.2, 5.0, np.cos(a) * 2.2)] for a in np.arange(5) * 1.257]; q = rs.random(len(pts)) < .3; return [core, *petals([p for p, k in zip(pts, q) if k], .72, 43), *petals([p for p, k in zip(pts, q) if not k], .7, 45, cheap=True), leafs(lv, 'basil', 0x263c0c, 0x9cac28, seed=44, glow=.03, seg=(0, 2, 4)), stalks(st, .13, 0x5a4028)]
@thing('lemontree')
def lemontree():
    """a small lemon tree for a pot: from 0 (the earth) up to 15, crown 9 across"""
    rs = np.random.default_rng(51); L = [(p + [0, 0, 0], d, u, l) for p, d, u, l in bush(150, 4.7, 5.2, 9.0, 2.3, 52, .5)]; tr = [walnut(tube(spline([(0, 0, 0), (.3, 2.2, .1), (-.1, 4.6, .2), (.2, 6.6, 0)], 8), np.linspace(.5, .3, 8), 6), 0x4a3424, 0x7a5a3c)] + [walnut(tube(spline([(.1, 5.0, .1), (np.sin(a) * 1.2, 7.0, np.cos(a) * 1.2), (np.sin(a) * 2.6, 9.2, np.cos(a) * 2.6)], 6), np.linspace(.26, .1, 6), 4), 0x4a3424, 0x7a5a3c) for a in np.arange(4) * 1.57 + .4]
    le = []; 
    for i in range(15): a = i * 2.4; z = rs.uniform(.02, .82); rr = 4.1 * np.sqrt(1 - z * z * .8); m = cut(lump(.78, (.82, 1.15, .82), 60, .02, 1.5, i), 34); le.append(move(m, (np.sin(a) * rr, 5.2 + 7.5 * z, np.cos(a) * rr), (rs.normal(0, .2), a, rs.normal(0, .2))))
    return tr + [leafs(L, 'basil', 0x1f561c, 0x6aa62e, seed=53, glow=.03, seg=(0, 1, 2, 4)), P(join(le), 'plain', 0xf0a804, 0xffd420, tone=.14, hue=.2, r=.3, e=.04)]


# ------------------------------------------------------------------------------------------------------------------------- the waiters' dresser: 17 long, 5.6 deep, 9.9 high; its front looks to +z
@thing('dresser')
def dresser():
    W, H, D = 17.0, 9.3, 5.4; dark, mid = 0x2e160e, 0x6e3a22; o = [walnut(cut(box(W, H - .7, D, .1, 1), 40), dark, mid, uv='up')]; o[0].v = o[0].v + [0, (H - .7) / 2 + .7, 0]; kn = []
    o.append(walnut(move(cut(box(W + .5, .8, D + .4, .18, 1), 40), (0, .4, 0)), dark, mid, uv='x')); o.append(walnut(move(cut(box(W + 1.0, .65, D + .9, .2, 1), 60, .02, .7, 2), (0, H + .3, .1)), 0x4a2414, 0xa86438, uv='x', tile=1.3))
    def panel(x, y, w, h, z=D / 2): 
        o.append(walnut(move(box(w, h, .3), (x, y, z + .12)), 0x4a2616, 0x7e4628, uv='x' if w > h else 'up')); q = [(w / 2 - .22, h / 2 - .22, .27), (w / 2 - .5, h / 2 - .5, .12), (w / 2 - .8, h / 2 - .8, .12), (w / 2 - 1.05, h / 2 - 1.05, .3)]
        if h > 2.4: 
            for (a, b, c), (a2, b2, c2) in zip(q[:-1], q[1:]): v = A([(sx * a, sy * b, c) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(sx * a2, sy * b2, c2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); f = A([t for k in range(4) for t in ((k, (k + 1) % 4, 4 + (k + 1) % 4), (k, 4 + (k + 1) % 4, 4 + k))]); o.append(walnut((v + [x, y, z + .02], f), 0x34180e, 0x8a5030, tone=.2))
    for i in range(4): x = -W / 2 + 2.2 + i * 4.2; panel(x, 7.55, 3.8, 1.8); panel(x, 3.7, 3.8, 5.3); kn += [(x, 7.55, D / 2 + .45), (x + (1.35 if i % 2 == 0 else -1.35), 4.2, D / 2 + .5)]
    o.append(brass(join([move(ball(.26, (1, 1, .8), 8), p) for p in kn]), ao=.3)); return o
@thing('emptyglass')
def emptyglass(): return KIT['winecup'](False)
