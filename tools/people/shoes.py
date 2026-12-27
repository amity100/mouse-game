"""Shoes for people a little way off (the middle model): drawn anew with few planes, not worn down from the fine ones. A reduced shoe is a crumpled lump; the rat runs
at the height of shoes, right between them, so each one needs its few planes in the right places: the edge of the sole, the heel, the toe, the vamp, and in a lady's shoe the foot.
A fine shoe hands over its measures (`gauge`), one row of sections along the foot."""
import numpy as np
import garments as G, trade as W
from mesh import Mesh, join
from rig import Ry, smooth


def coarse(T, q):
    """q: S side, Z sections (hw half widths, off, top heights over the welt, cr how broad the crest is), yb under the sole, st how thick it is, at the few sections to keep, block the heel's outline, foot what shows in a low-cut shoe"""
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
