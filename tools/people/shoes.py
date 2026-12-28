"""Shoes for people a little way off (the middle model): drawn anew with few planes, not worn down from the fine ones. A reduced shoe is a crumpled lump; the rat runs
at the height of shoes, right between them, so each one needs its few planes in the right places: the edge of the sole, the heel, the toe, the vamp, and in a lady's shoe the foot.
A fine shoe hands over its measures (`gauge`), one row of sections along the foot."""
import numpy as np
import garments as G, trade as W
from mathutils import Vector
from mesh import Mesh, join
from rig import Ry, smooth


def coarse(T, q):
    """q: S side, Z sections (hw half widths, off, top heights over the welt, cr how broad the crest is), yb under the sole, st how thick it is, at the few sections to keep, block the heel's outline, foot what shows in a low-cut shoe"""
    if 'pump' in q: return pump(T, level=1, **q['pump'])
    S, L, W_ = q['S'], q['L'], q['W']; k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; z = np.array(q['at'], float); f = lambda a: np.interp(z, q['Z'], a); w, o, t, c, b = f(q['hw']), f(q['off']), f(q['top']), f(q['cr']), f(q['yb']); g = b + (f(q['st']) if np.ndim(q['st']) else q['st'] * 1.2); low = q.get('foot'); ed = q.get('open', 1.3)
    rows = []
    for i in range(len(z)):
        r = [(w[i] * .94, b[i]), (w[i] * 1.09, g[i]), (w[i] * 1.0, g[i] + t[i] * .46), (w[i] * (c[i] + .30), g[i] + t[i] * .95)]; p = [(-x + o[i], y) for x, y in r]
        if low: p.append((o[i] * .6, max(g[i] + t[i] * 1.02, np.interp(z[i], [-.7, .1, .55, 1.0, ed], [an + .30, an + .52, an + .16, g[i] + t[i] * 1.5, 0])) if z[i] < ed else g[i] + t[i] * 1.04))
        rows.append([(x, y - an, z[i] * L) for x, y in p + [(x + o[i], y) for x, y in r[::-1]]])
    P = np.array(rows); n, m = P.shape[:2]; V = P.reshape(-1, 3); F, M = [], []; up, so, we = (G.mat(x) for x in q['mats']); cap = G.mat(q['cap']) if q.get('cap') else up; ft = G.mat(low) if low else up
    for i in range(n - 1):
        for j in range(m):
            a_, b_, d, e = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j; F += [(a_, b_, d), (a_, d, e)] if (j < m / 2) == (i % 2 == 0) else [(a_, b_, e), (b_, d, e)]
            M += [so if j == m - 1 else we if j in (0, m - 2) else ft if low and j in (3, 4) and z[i + 1] <= ed + .01 else cap if z[i] > 1.8 else up] * 2
    for i, fl in ((0, 1), (n - 1, 0)):
        ct = len(V); V = np.concatenate([V, P[i].mean(0)[None] + [0, 0, -.05 if fl else .04]])
        for j in range(m): a_, b_ = i * m + j, i * m + (j + 1) % m; F.append((b_, a_, ct) if fl else (a_, b_, ct)); M.append(we if j in (0, m - 1, m - 2) else up if fl else cap)
    F = np.array(F); x = V[F]; F = F[:, ::-1] if (x[:, 0] * np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])).sum() < 0 else F; ms = [Mesh(V, F, np.array(M))]
    if q.get('block'):                                                                      # the heel: a block of its own, so that there is an arch before it
        O, taper, h, zc = q['block']; O = np.array(O, float) * [W_, L]; m = len(O); v = np.array([[(x * s, y - an, zc * L + (u - zc * L) * s) for x, u in O] for s, y in ((taper, .0), (1.0, h + .06))]).reshape(-1, 3); fc = []
        for j in range(m): a_, b_ = j, (j + 1) % m; fc += [(a_, b_, b_ + m), (a_, b_ + m, a_ + m)]
        fc += [(0, j, j + 1) for j in range(1, m - 1)]; ms.append(Mesh(v, W.facing(v, np.array(fc), np.array([0, h / 2 - an, zc * L])), np.full(len(fc), so)))
    if q.get('strap') is not None and low:                                                   # over the instep, with a crisp edge
        zz = q['strap']; at = lambda s, j: np.array([np.interp(s, z, P[:, j, a]) for a in range(3)]); v = np.array([[at(s, j) + [(-.05, 0, .05)[i], (.02, .07, .02)[i], 0] for i, j in enumerate((3, 4, 5))] for s in (zz - .13, zz + .13)]).reshape(-1, 3); fc = [(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)]; ms.append(Mesh(v, W.facing(v, np.array(fc), np.array([0, -an, zz * L])), np.full(4, up)))
    m = join(ms); A = T.W0['ankle' + S]
    if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
    zz = m.V[:, 2]; t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, zz); m.V = m.V @ Ry(np.radians(q.get('turn', 8)) * k).T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w; return m


ROUND = [(.60, .16), (.62, -.45), (.38, -1.0), (-.38, -1.0), (-.62, -.45), (-.60, .16)]            # a man's heel from above
NEAT = [(.36, -.30), (.46, -.62), (.20, -.98), (-.20, -.98), (-.46, -.62), (-.36, -.30)]             # a lady's


# ------------------------------------------------------------------------------------------------- a lady's shoe, cut low, and the foot in it
# The foot over the shoe: sections at a height above the floor (half width, middle, how far back, how far forward). The skin of the body ends
# in a stump there, because its ankle joint lies low; the foot, the edge of the shoe and the strap are all cut out of this one shape, so they always fit.
_Y = np.array([.45, .70, .90, 1.10, 1.32, 1.55, 1.80, 2.05, 2.30]); _HW = np.array([.55, .54, .51, .49, .45, .40, .365, .39, .42]); _CX = np.array([0, 0, 0, .02, .05, .09, .13, .145, .15]); LEG = 2.30
_BK = np.array([-.88, -.92, -.94, -.91, -.82, -.69, -.60, -.63, -.69]); _FR = np.array([2.50, 2.08, 1.66, 1.28, .92, .62, .38, .30, .30])


def _foot(y, a, out=0, W_=1.0):
    """points of the foot at the heights y, seen from its middle at the angles a (0 = the toes, 180 = the heel), `out` over the skin"""
    y, a = np.asarray(y, float), np.radians(np.asarray(a, float)); w, b, f = (np.interp(y, _Y, q) for q in (_HW, _BK, _FR)); c = b + .42 * (f - b); z = np.where(np.cos(a) > 0, c + (f - c) * np.cos(a), c + (c - b) * np.cos(a)); x = w * W_ * np.sin(a) * (1 + .30 * smooth(.5, 1.6, z)); n = np.stack([np.sin(a), np.cos(a)], -1)
    return np.stack([np.interp(y, _Y, _CX) + x + n[..., 0] * out, y, z + n[..., 1] * out], -1)


def _edge(a, heel):
    """how high the shoe reaches at an angle: a deep curve from the counter at the heel down to the toes"""
    return np.interp(np.abs(a), [0, 28, 52, 82, 118, 150, 180], [.72, .71, .72, heel * .74 + .33, heel + .31, heel + .47, heel + .53])


def pump(T, S, L=1.10, W_=.90, heel=.62, h=1.0, upper='shoe', sole='sole', welt='welt', strap=True, st=.10, turn=7, foot='stocking', level=0):
    """a lady's shoe: a slim sole, an upper of a few clean planes drawn round the foot, a strap with a button, a waisted heel"""
    k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; hi = level == 0; su, ss, sw = G.mat(upper), G.mat(sole), G.mat(welt)
    Z = np.array([-.98, -.86, -.45, .12, .66, 1.12, 1.55, 2.05, 2.55, 2.90, 3.10]); hw = np.array([.22, .46, .58, .47, .52, .70, .80, .76, .56, .30, .05]) * W_; off = np.array([0, 0, 0, .02, .05, .09, .11, .09, .02, -.04, -.07])
    under = lambda z: np.interp(z, [-1.1, -.10, .40, 1.15, 2.0, 2.6, 3.10], [heel, heel * .97, heel * .74, .06, .0, .05, .16])
    zs, an_ = ((-.98, -.86, -.45, .12, .72, 1.25, 1.75, 2.22, 2.62, 2.92, 3.10), (180, 155, 124, 98, 74, 54, 37, 24, 13, 5, 0)) if hi else ((-.98, -.55, .25, 1.15, 1.98, 2.68, 3.10), (180, 132, 92, 56, 30, 11, 0))
    zs = np.array(zs + zs[-2:0:-1]); n = len(an_); sd = np.array([1.0] * n + [-1.0] * (n - 2)); a = np.array(an_ + an_[-2:0:-1], float) * sd; m = len(a)      # (round the shoe: heel, outer side, toe, inner side)
    w, o, b = np.interp(zs, Z, hw), np.interp(zs, Z, off), under(zs); at = lambda q, y: np.stack([sd * w * q * (np.abs(a) < 179) * (np.abs(a) > 1) + o + (sd * w * q * 0), y, zs * L], 1); top = _foot(_edge(a, heel), a, .055 if hi else .085, W_ / .90)
    up = smooth(1.0, 2.5, zs); nr = np.stack([np.sin(np.radians(a)), 0 * a, np.cos(np.radians(a))], 1); base = at(1.0, b + st + .015); mid = lambda t: base * (1 - t) + top * t + (nr * (.075 - .03 * up)[:, None] + np.array([0, 1, 0]) * (.21 * up)[:, None]) * np.sin(np.pi * t) ** .8
    rows = [at(.92, b), at(1.07, b + st), base, mid(.48), top, _foot(_edge(a, heel) - .05, a, -.03, W_ / .90)] if hi else [at(.94, b), at(1.08, b + st * 1.15), mid(.48), top, _foot(_edge(a, heel) - .06, a, -.04, W_ / .90)]; kind = [sw, sw, su, su, su] if hi else [sw, su, su, su]
    V = np.concatenate(rows); F, M = [], []
    for i in range(len(rows) - 1):
        for j in range(m): q, r = i * m + j, i * m + (j + 1) % m; F += [(q, r, r + m), (q, r + m, q + m)] if (j < m / 2) == (i % 2 == 0) else [(q, r, q + m), (r, r + m, q + m)]; M += [kind[i]] * 2
    for j in range(n - 1):                                                                 # the sole from below
        q, r, q2, r2 = j, j + 1, (m - j) % m, (m - j - 1) % m; F += [(q, r2, r)] if j == 0 else [(q, q2, r)] if r == r2 else [(q, q2, r2), (q, r2, r)]; M += [ss] * (1 if j == 0 or r == r2 else 2)
    V = V - [0, an, 0]; F = np.array(F); x = V[F]; ms = [Mesh(V, F if (x[:, 0] * np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])).sum() > 0 else F[:, ::-1], np.array(M))]
    # the heel: narrow at its waist, a little wider where it stands
    c = 7 if hi else 5; g = np.linspace(0, 2 * np.pi, c, endpoint=False) + .3; R_ = ((.255, .0, -.66), (.235, .11, -.66), (.255, heel * .5, -.63), (.47, heel + .035, -.52)) if hi else ((.25, .0, -.66), (.26, heel * .5, -.63), (.46, heel + .035, -.52)); v = np.array([[(np.cos(t) * r * W_, y - an, zc * L + np.sin(t) * r * 1.02 * L) for t in g] for r, y, zc in R_]).reshape(-1, 3); f = []
    for i in range(len(R_) - 1): f += [q for j in range(c) for q in ((i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c), (i * c + j, (i + 1) * c + (j + 1) % c, (i + 1) * c + j))]
    f += [(0, j, j + 1) for j in range(1, c - 1)]; ms.append(Mesh(v, W.facing(v, np.array(f), np.array([0, heel / 2 - an, -.62 * L])), np.full(len(f), ss)))
    if strap:                                                                              # over the instep, on the skin
        e = np.linspace(-80, 80, 9); y = _edge(e, heel) - .05 + (1.30 - _edge(e, heel)) * np.cos(np.radians(e * 90 / 80)) ** 1.5; r = ((-.075, .015), (0, .065), (.075, .015)) if hi else ((-.08, .06), (.08, .06)); v = np.concatenate([_foot(y + u, e, q, W_ / .90) for u, q in r]) - [0, an, 0]; c = len(e); f = [q for i in range(len(r) - 1) for j in range(c - 1) for q in ((i * c + j, i * c + j + 1, (i + 1) * c + j + 1), (i * c + j, (i + 1) * c + j + 1, (i + 1) * c + j))]; ms.append(Mesh(v, W.facing(v, np.array(f), np.array([0, .9 - an, .2])), np.full(len(f), su)))
        if hi: q = _foot(np.array([y[-2]]), np.array([e[-2]]), .075, W_ / .90)[0] - [0, an, 0]; ms.append(T.disc(q, np.array([.94, .2, .28]), .085, .05, 6, 'gold'))
    q = join([Mesh(x.V, x.F, x.M) for x in ms]); q = _shod(T, q, S, turn)
    q.gauge = dict(pump=dict(S=S, L=L, W_=W_, heel=heel, h=h, upper=upper, sole=sole, welt=welt, strap=strap, st=st, turn=turn, foot=foot)); return q


def _shod(T, m, S, turn):
    """from the shoe's own frame to the foot of the body; the toes bend"""
    k = 1 if S == 'L' else -1; A = T.W0['ankle' + S]
    if k < 0: m.V = m.V * [-1, 1, 1]; m.F = m.F[:, ::-1]
    t = smooth(T.rig.p['toez'] - .5, T.rig.p['toez'] + .3, m.V[:, 2]); m.V = m.V @ Ry(np.radians(turn) * k).T + A[:3, 3]; w = np.zeros((len(m.V), len(T.rig.names))); w[:, T.rig.idx['toe' + S]] = t; w[:, T.rig.idx['ankle' + S]] = 1 - t; m.A['W'] = w; return m


def leg(T, q, top, name='skin', c=14):
    """the leg from the height `top` down to its foot in a pump, one skin: the body's own leg down to the ankle, then the foot, to just under the shoe's edge"""
    q = q['pump']; S, heel, W_, turn = q['S'], q['heel'], q['W_'], q['turn']; k = 1 if S == 'L' else -1; an = T.rig.p['ankle']; A = T.W0['ankle' + S][:3, 3]; B = Ry(np.radians(turn) * k); a = np.arange(c) * 360 / c; a = np.where(a > 180, a - 360, a); dn = np.stack([np.sin(np.radians(a)), 0 * a, np.cos(np.radians(a))], 1); rows = []
    def ray(o, d): hit = T.bvh.ray_cast(Vector(((o - [0, an, 0]) * [k, 1, 1]) @ B.T + A), Vector((d * [k, 1, 1]) @ B.T), 1.6); return None if hit[0] is None else ((np.array(hit[0]) - A) @ B) * [k, 1, 1] + [0, an, 0]
    n = max(2, int(round((top - LEG) / 1.1))); o = np.array([.15, 0, -.2]); up = []
    for y in np.linspace(LEG, top, n + 1)[1:]:                                             # (its middle wanders out and back: every ring starts from the one below)
        for _ in range(3): P = np.array([p if (p := ray(np.array([o[0], y, o[2]]), d)) is not None else [o[0], y, o[2]] + d * .4 for d in dn]); o = np.array([(P[:, 0].max() + P[:, 0].min()) / 2, 0, (P[:, 2].max() + P[:, 2].min()) / 2])
        up.append(P)
    rows = up[::-1]
    for t in (0, .16, .36, .58, .80, 1):
        y = LEG + (_edge(a, heel) - .15 - LEG) * t; P = _foot(y, a, -.09 * smooth(.7, 1, t), W_ / .90); g = smooth(1.45, 2.0, y)
        for j in range(c):
            if g[j] <= 0: continue
            p = ray(np.array([np.interp(y[j], _Y, _CX), y[j], np.interp(y[j], _Y, _BK) * .58 + np.interp(y[j], _Y, _FR) * .42]), dn[j])
            if p is not None: P[j] = P[j] * (1 - g[j]) + p * g[j]
        rows.append(P)
    V = np.concatenate(rows) - [0, an, 0]; F = []
    for i in range(len(rows) - 1):
        for j in range(c): x, y = i * c + j, i * c + (j + 1) % c; F += [(x, y, y + c), (x, y + c, x + c)] if (i + j) % 2 else [(x, y, x + c), (y, y + c, x + c)]
    F = np.array(F); x = V[F]; F = F if (np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]) * (x.mean(1) - [.15, 0, 0]) * [1, 0, 1]).sum() > 0 else F[:, ::-1]; h = V[:, 1] + an
    m = _shod(T, Mesh(V, F, np.full(len(F), G.mat(name))), S, turn); g = smooth(1.45, LEG - .02, h)[:, None]; m.A['W'] = m.A['W'] * (1 - g) + T.near(m.V, T.rig.names) * g; return m
