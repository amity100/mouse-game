"""A whole head as one skinned mesh with expressions: skin (lips, dark mouth, blush, stubble), teeth, tongue, grown hair and beard, brows,
lashes, moustache, locks. Lives in the bind pose of a body (rig.py), stored relative to the head bone.

Expressions are morph shapes: every vertex carries A['S'] (shapes, 3), its way from the calm face to each full expression."""
import os
import numpy as np
import inspect
import mh, hair as H, tool, far
from face import Skin, brushed, lashes, mirrored, wrinkles
from head import NB, LM, topo, smooth, nrm
from mesh import Mesh, normals, join
from garments import mat

U = 'expression/units/caucasian/'
both = lambda n, k=1.0: {U + n.replace('*', 'left'): k, U + n.replace('*', 'right'): k}
SHAPES = {  # name: (MakeHuman's units, state of the lids, weight in the reducer)
    'smile': ({U + 'mouth-corner-puller': 1.0}, dict(squint=.3), .45), 'frown': ({U + 'mouth-depression': 1.0}, {}, .25), 'open': ({U + 'mouth-open': 1.0}, {}, .55), 'ee': ({U + 'mouth-retraction': 1.0, U + 'mouth-parling': 1.0}, {}, .3),
    'oo': (None, {}, .3), 'press': ({U + 'mouth-compression': 1.0}, {}, .1), 'upper': ({U + 'mouth-elevation': 1.0}, {}, .15), 'lower': ({U + 'mouth-depression-retraction': 1.0}, {}, .15), 'puff': (None, {}, .2),
    'sneer': ({**both('nose-*-elevation')}, dict(squint=.2), .2), 'squint': ({}, dict(squint=1.0), .2), 'half': ({}, dict(blink=.5), .2), 'blink': ({}, dict(blink=1.0), .4), 'wide': ({}, dict(wide=1.0), .15),
    'browUp': (None, {}, .2), 'browDown': (None, {}, .2), 'browSad': (None, {}, .2)}
NAMES = list(SHAPES)
MIXED = (dict(open=1.05, ee=.35, upper=.4, lower=.45), dict(open=.8, ee=.5, upper=.55, lower=.45, sneer=.9), dict(open=.66, smile=1, upper=.35), dict(open=.42, ee=.6, frown=.45, lower=.35), dict(open=.62, oo=.55), dict(open=.66, smile=1.5, upper=.35), dict(open=1.05, ee=.35, upper=.4, lower=.45, smile=.45))      # (screaming, raging, laughing, frightened, surprised mouths, as human.js mixes them)
HATS = ('cap', 'band', 'hat', 'scarf')
LIDS = ('squint', 'half', 'blink', 'wide')                    # these leave the brow alone


class Portrait:
    """spec: lipk, hairline (None: bald), scalp{...}, beard{mask{}, thick..}, stubble 0..1, brow{}, browB (another path), lash{}, mous{}, locks(p) -> [(v, f[, material])], paint [(channel, at, radii, k)], bound: more pieces fixed to the skin [(v, f, material)], teeth: how much deeper the upper row hangs"""
    def __init__(s, h, spec, bm, cut=.45):
        """h: Head; bm: the BodyMap of the body it was made with; cut: how far above the neck bone the head's mesh ends"""
        s.h, s.spec, s.bm = h, spec, bm; cut = spec.get('cut', cut); sk = s.sk = Skin(h); s.v0 = sk.v; s.hb = bm.rig.world()['head'][:3, 3]; M = H.masks(); s.G = np.clip(bm.G['head'], 0, 1)
        s.P = bm(h.raw, lambda v: h.to_head(h.neutral) + s.hb) - s.hb                       # all vertices, relative to the head bone
        s.shapes = np.stack([s.shape(n) for n in NAMES], 1); s.shapes *= s.G[:, None, None]; W = bm.weights(s.P + s.hb); I = bm.rig.idx; s.W = np.zeros((len(W), len(bm.rig.names))); s.W[:, I['head']], s.W[:, I['neck']] = W[:, I['head']], W[:, I['neck']]; s.W[:, I['chest']] = np.clip(1 - s.W.sum(1), 0, 1)
        # ---- the skin and what grows on it
        v0, n0 = sk.v, sk.n; D = np.zeros((NB, 3)); s.hairF = np.full(NB, -99.0); s.beardF = np.full(NB, -99.0)
        if spec.get('scalp') is not None: s.hairF, d = H.grow_scalp(v0, n0, **spec['scalp']); D += d
        if spec.get('beard') is not None: b = dict(spec['beard']); s.beardF = H.beard_mask(**b.pop('mask', {})); s.beardF = np.minimum(s.beardF, (s.P[:NB, 1] - s.P[LM['menton'], 1] - b.pop('floor')) * .9) if 'floor' in b else s.beardF; D += H.grow_beard(v0, n0, s.beardF, **b)
        T = topo(); q = mh.group('body'); sock = np.zeros(NB, bool); sock[T['socket']] = True; keep = ~sock[q].any(1); keep &= s.P[q][:, :, 1].max(1) > -(s.hb[1] - bm.rig.world()['neck'][1, 3]) + cut - .8; cav = np.concatenate([M['cavity'][keep]] * 2); f = mh.tris(q[keep]); s.D = D
        blush, stub = s.paint(); m = Mesh(s.P[:NB], f, mat('skin'), W=s.W[:NB], S=s.shapes[:NB].reshape(NB, -1), blush=blush[:, None], stub=stub[:, None], fld=np.stack([s.hairF / 10, s.beardF * 6, M['lipv'] / spec.get('lipk', 1.0) - 1.0, s.collarline(cut), s.flour()], 1), id=np.arange(NB * 1.0)[:, None], D=D); m.mir = mh.mirror()[:NB].copy(); m.cav = None; m.M[cav] = mat('mouth')
        m.keep(m.split(m.A['fld'][:, 3]))
        if spec.get('flour'): side = m.split(m.A['fld'][:, 4], .1); m.M[side & (m.M != mat('mouth'))] = mat('flour')
        for k, name in ((2, 'lip'), (0, 'hair'), (1, 'beard')):
            if (m.A['fld'][:, k] > 0).any(): side = m.split(m.A['fld'][:, k], .2); m.M[side & (m.M != mat('mouth'))] = mat(name)
        m.V = m.V + m.A.pop('D') * smooth(1.0, .70, m.A['fld'][:, 2] + 1)[:, None]; s.inside(m)                                                                             # (what grows starts outside the lips)
        for _ in range(3): i = np.zeros(len(m.V), bool); i[np.unique(m.F[m.M == mat('lip')])] = True; m.M[(m.M == mat('mouth')) & i[m.F].any(1)] = mat('lip')      # the inside of the lips is lip, too
        hairy = np.zeros(len(m.V), bool); hairy[np.unique(m.F[np.isin(m.M, [mat('hair'), mat('beard')])])] = True; m.A['blush'][hairy] *= .0; s.skin = m
        # ---- teeth and tongue
        row = lambda *each: [s.teeth('helper-upper-teeth', 1, dy=.01 - spec.get('teeth', 0), each=each[0]), s.teeth('helper-lower-teeth', -1, dy=-.17 + spec.get('teethL', 0), each=each[1]), s.tongue(spec.get('tongue', 0))]
        s.inner = s.milk(**spec['milk']) if 'milk' in spec else row(8, 6); s.inner2 = s.inner if 'milk' in spec else row(0, 0)
        # ---- brows, lashes, moustache, locks
        s.lids = {}; s.parts = []; s.slips = []; s.bits = []                                 # (slips: the brows of the far model, bits: what else rides on its skin)
        if callable(spec['brow']):
            for v, f in spec['brow'](s): s.bound(*mirrored(v, f), 'brow', still=LIDS, ring=5)
            for v, f in spec['brow'](s, far=True): s.slips.append((s.bound(*mirrored(v, f), 'brow', still=LIDS, ring=4), 4)); s.parts.pop()
        else:
            near, mid = brushed(sk, **spec['brow']); r = spec['brow'].get('sides', 5); P = [s.bound(*mirrored(*x), 'brow', still=LIDS, ring=r if i == 0 else 4) for i, x in enumerate(near)]; s.slips.append((P[0], r)); Q = [s.bound(*mirrored(*x), 'brow', still=LIDS, ring=4) for x in mid]; del s.parts[-len(Q):]          # (the middle model has a brow of its own: thinned out it would be a brick)
            for x in P: x.mid = ()
            P[0].mid = Q
        if spec.get('lash') is not None: s.lash(spec['lash'])
        s.lined = []
        if spec.get('lines'):
            a = s.bound(*mirrored(*wrinkles(s, **spec['lines'])), 'crease'); q = wrinkles(s, coarse=True, **spec['lines']); a.mid = (); s.lined = [a]
            if q: b = s.bound(*mirrored(*q), 'crease'); s.parts.pop(); a.mid = [b]; s.lined = [a, b]
        if spec.get('mous'): s.bits.append((s.bound(*mirrored(*H.moustache(sk, **spec['mous'])), 'beard', upper=True), 28))
        s.lm_nose = LM['nosetip']; s.hair_pivot = None; s.farhat = None
        for b in spec.get('bound', ()):
            m = s.bound(*(b(s) if callable(b) else b))
            if callable(b) and 'far' in inspect.signature(b).parameters: m = s.bound(*b(s, far=True)); s.parts.pop(); s.bits.append((m, 44))
            else: s.bits.append((m, max(8, int(len(m.F) * .25))))
        from mathutils.bvhtree import BVHTree
        s.sc = H.Scalp(BVHTree.FromPolygons((v0 + D).tolist(), sk.f.tolist())); s.locks = []
        if spec.get('locks'):
            for l in spec['locks'](s): s.locks.append(s.rigid(l[0], l[1], l[2] if len(l) > 2 else 'hair', l[3] if len(l) > 3 else 'head'))
        if getattr(s, 'ring', None) is not None: s.under(s.ring, spec.get('open', False))

    def under(s, R, open_=False):
        """the skull under a hat: what nobody can see is not made (its triangles go to the face), the rest stays inside the band, and an angry brow does not push the hair out through it. open_: a cap one can look into"""
        for m in [s.skin] + s.parts + [q for x in s.parts for q in getattr(x, 'mid', None) or ()]:
            p = m.V - R.c; h = p @ R.up; d = p - h[:, None] * R.up; rho = np.linalg.norm(d, axis=1); az = np.mod(np.arctan2(d @ R.x, d @ R.fw), 2 * np.pi); r = np.interp(az, np.append(R.az, 2 * np.pi), np.append(R.R, R.R[0])); m.A['S'] = m.A['S'] * smooth(.02, -.40, h)[:, None]
            if m is s.skin:
                m.V = m.V - d / np.maximum(rho, 1e-6)[:, None] * np.maximum(0, rho - (r - .12))[:, None] * smooth(-.10, .10, h)[:, None]
                if not open_: m.keep(~(h > .30)[m.F].all(1))

    def collarline(s, cut):
        """over 0 where the head's mesh ends and the body's begins; spec neck: how wide it may be down there (a child's shoulders are high, a bull's neck runs far out), or (how wide at the sides and behind, below which height over the neck bone)"""
        y = s.P[:NB, 1] + (s.hb[1] - s.bm.rig.world()['neck'][1, 3]); r = s.spec.get('neck'); z = s.P[:NB, 2] + s.hb[2] - s.bm.rig.world()['neck'][2, 3]
        if r is None: return y - cut
        if isinstance(r, tuple): r, y0 = r; z = np.minimum(z, 0)
        else: y0 = -.06
        return np.minimum(y - cut, np.maximum(r - np.hypot(s.P[:NB, 0], z), (y - y0) * 3))

    def inside(s, m):
        """the skin between the lips and the hollow of the mouth is lip: every face near the lips that is closer to the mouth than to the open face"""
        F, M = m.F, m.M; mo = mat('mouth'); lv = m.A['fld'][:, 2][F].max(1) + 1; E = {}; nb = [[] for _ in F]
        for i, t in enumerate(F):
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                j = E.setdefault((min(a, b), max(a, b)), i)
                if j != i: nb[i].append(j); nb[j].append(i)
        def far(seed, ok):
            d = np.full(len(F), 10 ** 6); q = list(np.where(seed)[0]); d[q] = 0
            for i in q:
                for j in nb[i]:
                    if ok[j] and d[j] > d[i] + 1: d[j] = d[i] + 1; q.append(j)
            return d
        near = lv >= .5; tip = np.zeros(len(F), bool); tip[np.argmin(np.linalg.norm(m.V[F].mean(1) - s.P[LM['nosetip']], axis=1))] = True; out = far(tip, ~near & (M != mo)) < 10 ** 6; r = ~out & (M != mo) & (np.abs(m.V[F].mean(1) - s.P[LM['stomU']]) < [.75, .5, .7]).all(1); a, b = far(out, r), far(M == mo, r); c = m.V[F].mean(1); M[r & ((b < a) | ((np.abs(c[:, 0]) < .42) & (c[:, 2] < s.P[LM['uplip']][2] - .15 - .9 * c[:, 0] ** 2)))] = mat('lip')

    def teeth(s, g, up, n=7, dy=0.0, each=0):
        """a row of teeth as one clean curved plane with a cutting edge and an underside. each: that many teeth, told apart by a shallow groove and a small notch (0: one smooth band, for the smaller models)"""
        from mesh import grid
        n = 2 * each + 1 if each else n; i = np.unique(mh.group(g)); v = s.P[i] + [0, dy, -.03]; hw = np.abs(v[:, 0]).max() * .90; y0, y1 = v[:, 1].min(), v[:, 1].max(); zf = v[:, 2].max(); zb = v[:, 2].min(); am = np.radians(74 if up > 0 else 36); a = np.linspace(-1, 1, n) * am; X = np.sin(a) / np.sin(np.radians(74)) * hw; Z = zf - (1 - np.cos(a)) / (1 - np.cos(np.radians(74))) * (zf - zb) * .92; cut, root = (y0, y1 + .36) if up > 0 else (y1 - .08, y1 - .27); bow = .05 * (a / am) ** 2
        gr = (np.arange(n) % 2 == 0) * 1.0 if each else np.zeros(n); Z = Z - .014 * gr; bow = bow + (.024 if up > 0 else -.013) * gr
        rows = [np.stack([X, np.full(n, root), Z - (0 if up > 0 else .03)], 1), np.stack([X, cut + bow, Z], 1), np.stack([X * .80, cut + bow + (root - cut) * .16, Z - .15], 1)]
        if up > 0: rows.insert(1, np.stack([X, y1 + s.spec.get('gum', .02) + .5 * bow - .03 * gr, Z + .004], 1))                    # (above the teeth: the gum)
        V, F = grid(np.array(rows), False, flip=up > 0); d = np.linalg.norm(V[:, None] - v[None], axis=2).argmin(1); S = s.shapes[i[d]]
        if up < 0: j = s.jawed(); j[NAMES.index('oo'), 1] -= s.spec.get('sink', .26); S = np.broadcast_to(j, S.shape).copy()                                 # (the lower row goes down as one piece: turned with the jaw, its teeth lay down flat)
        else: S = S.copy(); S[:, NAMES.index('open'), 1] -= .15; S[:, NAMES.index('oo'), 1] += .10                      # (behind the closed lips nothing of the upper row peeps out; it comes down as the mouth opens, less in an O)
        m = s.loose(V, F, 'teeth', S); m.row = n; m.low = up < 0
        if up > 0: m.M[(m.F < 2 * n).all(1)] = mat('gum')
        return m

    def jawed(s, show=.17):
        """how the lower teeth and the tongue go: with the edge of the lower lip, and when the mouth opens they come up from behind it by `show`"""
        r = s.shapes[LM['stomL']].copy() * [0, 1, 1]; r[NAMES.index('open')] += [0, show, 0]; return r

    def milk(s, up=.0, lo=.0, w=.075, h=.17, gap=.012, tilt=.05, gum=.10):
        """a baby's mouth: smooth gums, and in the lower one the first two teeth"""
        out = [s.teeth('helper-upper-teeth', 1, dy=.10 + up), s.teeth('helper-lower-teeth', -1), s.tongue()]; g = out[1]; i = np.unique(mh.group('helper-lower-teeth'))
        for m in out[:2]: m.M[:] = mat('gum')
        q = g.V[:, 1]; top = q.max(); g.V[:, 1] = s.P[LM['stomL']][1] - .09 + lo + (q - top) * .28                      # (it stays well above the chin, the teeth just show over the lip)
        V, F = [], []; y = g.V[:, 1].max(); z = g.V[:, 2].max()
        for k in (1, -1):
            c = k * (w + gap); o = len(V); q = [(-.88, -gum, .0), (.88, -gum, .0), (-1.0, h * .45, .035), (1.0, h * .45, .035), (-.72, h * .93, .0), (.72, h * .93, .0), (0, h, .01), (-.7, h * .86, -.10), (.7, h * .86, -.10), (-.9, 0, -.12), (.9, 0, -.12)]
            V += [(c + a * w * k + k * tilt * b, y + b, z + d) for a, b, d in q]; f = [(0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 6), (2, 6, 4), (4, 6, 7), (6, 8, 7), (6, 5, 8), (0, 2, 9), (2, 4, 9), (4, 7, 9), (1, 10, 3), (3, 10, 5), (5, 10, 8)]; F += [tuple(o + j for j in (t if k > 0 else t[::-1])) for t in f]
        V = np.array(V); d = np.linalg.norm(V[:, None] - s.P[i][None], axis=2).argmin(1); S = np.broadcast_to(s.shapes[i[d]].mean(0), (len(V),) + s.shapes.shape[1:]).copy(); g.add(s.loose(V, np.array(F), 'teeth', S)); return out

    def tongue(s, dy=0.0):
        """a soft mound behind the lower teeth; its tip goes down with the jaw, its root stays"""
        from mesh import grid
        i = np.unique(mh.group('helper-lower-teeth')); v = s.P[i]; hw = np.abs(v[:, 0]).max(); y1 = v[:, 1].max() - .15 + dy; zf = v[:, 2].max(); a = np.linspace(-1, 1, 5); rows, k = [], []
        for t, w, y in ((0, .34, -.20), (.07, .50, -.06), (.30, .60, .02), (.55, .60, -.06), (.85, .52, -.30)): rows.append(np.stack([a * hw * w, y1 + y - .15 * a ** 2 - .035 * np.exp(-(a / .3) ** 2), np.full(5, zf - .32 - t * .72)], 1)); k += [1 - .6 * t] * 5
        V, F = grid(np.array(rows), False, flip=False); f = s.jawed(.10); f[NAMES.index('oo'), 1] -= .77 * s.spec.get('sink', .26); return s.loose(V, F, 'tongue', f[None] * np.array(k)[:, None, None])

    def behind(s, t, skin, eps=.045, only=None, lips=None):
        """the teeth t kept behind the lips and cheeks of the reduced skin: in the calm face, in every single expression and in the wide open ones that mix several.
        only: these vertices of t. lips: t is the skin itself, 'only' are the walls of its mouth and these, the inner side of its lips (their own faces do not count, and the lips have no chin below them)"""
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        t0 = t; t = t.copy(); ns = len(NAMES); S = t.A['S'].reshape(len(t.V), ns, 3).copy(); K = skin.A['S'].reshape(len(skin.V), ns, 3); I = np.arange(len(t.V)) if only is None else only; F = skin.F[(skin.M != mat('mouth')) & (True if lips is None else ~np.isin(skin.F, I).any(1))]; c = t.V[I, 2].min() - .25; V0 = t.V.copy(); low = (V0[:, 1] < min(s.v0[LM['stomU'], 1], s.v0[LM['stomL'], 1])) & ~np.isin(np.arange(len(V0)), () if lips is None else lips)          # (only what lies under the line of the mouth can come out through the chin)
        def fix(P, V, raw=False):
            b = BVHTree.FromPolygons(V.tolist(), F.tolist()); o = np.zeros_like(P)
            for i in I:
                p = P[i]
                for d in (nrm(np.array([p[0] * 1.1, 0, p[2] - c])), np.array([0, -1.0, 0]))[:1 if only is None or not low[i] else 2]:            # out through the cheek, and down through the chin
                    q, n, _, k = b.ray_cast(Vector(p + d * 1.2), Vector(-d), 2.4)
                    if q is not None and np.array(n) @ d > .05:
                        g = (np.array(q) - p) @ d
                        if g > -.7: o[i] -= d * min(max(0, eps - g), .7)
            row = 0 if raw else getattr(t0, 'row', 0); h = len(P) // max(row, 1)
            if row and lips is None and len(P) == h * row and np.abs(o).max() > 0:                                    # (a tooth goes back upright and its neighbours come along: pushed corner by corner the row was crumpled)
                if t0.low: l = np.linalg.norm(o.reshape(h, row, 3), axis=2).max(0); o[:] = [0, 0, -min(.22, l[row // 2 - row // 4:row // 2 + row // 4 + 1].max())]; return o                      # (the lower row as one piece, by what its middle needs)
                q = o.reshape(h, row, 3); k = np.linalg.norm(q, axis=2).argmax(0); q = q[k, np.arange(row)]; l = np.linalg.norm(q, axis=1)
                for _ in range(3): e = np.pad(q, ((1, 1), (0, 0)), 'edge'); a = (e[:-2] + 2 * q + e[2:]) / 4; b = np.linalg.norm(a, axis=1); u = b > l; q[u] = a[u]; l[u] = b[u]
                o = np.tile(q, (h, 1))
            return o
        t.V = V0 + fix(V0, skin.V)
        if getattr(t0, 'low', False):                                                                  # (the lower row goes with the edge of the lip: what is behind it in the calm face stays behind it; roots that would come out through the chin of a wide open mouth are shorter)
            n = t0.row; r = np.arange(n); worst = np.zeros(n)
            for mix in MIXED: w = np.array([mix.get(k, 0) for k in NAMES]); worst = np.maximum(worst, np.linalg.norm(fix(t.V + np.tensordot(S, w, (1, 0)), skin.V + np.tensordot(K, w, (1, 0)), True)[r], axis=1))
            e = np.pad(worst, 1, 'edge'); worst = np.maximum(worst, (e[:-2] + e[2:]) / 2); t.V[r] += (t.V[n + r] + [0, -.05, -.03] - t.V[r]) * np.clip(worst / .14, 0, 1)[:, None]; t.A['S'] = S.reshape(len(t.V), -1); return t
        for i, n in enumerate(NAMES):
            if np.abs(S[:, i]).max() > 1e-4 or n in ('smile', 'ee', 'press', 'oo', 'frown', 'upper', 'lower'): S[:, i] += fix(t.V + S[:, i], skin.V + K[:, i])
        for mix in MIXED + MIXED[:2]:
            w = np.array([mix.get(n, 0) for n in NAMES]); S[:, NAMES.index('open')] += fix(t.V + np.tensordot(S, w, (1, 0)), skin.V + np.tensordot(K, w, (1, 0))) / max(.5, mix['open'])
        t.A['S'] = S.reshape(len(t.V), -1); return t

    def laid(s, p, o, up=.014):
        """the lines of the face, laid on the reduced skin o (any other piece as it is): the flat facets would swallow them"""
        if not any(p is q for q in s.lined): return p
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        F = o.F[o.M == mat('skin')]; b = BVHTree.FromPolygons(o.V.tolist(), F.tolist()); p = p.copy()
        for i, v in enumerate(p.V):
            q, n, _, d = b.find_nearest(Vector(v))
            if q is not None and d < .15: p.V[i] = np.array(q) + np.array(n) * up
        return p

    def folded(s, o):
        """the vertices of the lips' inner side: of no other colour, and in the calm face nobody can see them"""
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        I = np.setdiff1d(np.unique(o.F[o.M == mat('lip')]), np.unique(o.F[~np.isin(o.M, (mat('lip'), mat('mouth')))])); b = BVHTree.FromPolygons(o.V.tolist(), o.F.tolist()); D = [Vector(nrm(np.array(d, float))) for d in ((0, 0, 1), (.7, 0, .7), (-.7, 0, .7), (0, .6, .8), (0, -.6, .8), (.5, .4, .8), (-.5, .4, .8), (.5, -.4, .8), (-.5, -.4, .8))]
        return np.array([i for i in I if all(b.ray_cast(Vector(o.V[i]) + d * .012, d, 4)[0] is not None for d in D)], int)

    def narrow(s, o, walls, k=.28):
        """the walls of the mouth drawn in behind the lips: a hollow that widens there comes through the corners of a shouting mouth"""
        o = o.copy(); S = o.A['S'].reshape(len(o.V), -1, 3).copy(); q = 1 - k * smooth(.12, .5, np.abs(o.V[walls, 0])); o.V[walls, 0] *= q; S[walls, :, 0] *= q[:, None]; o.A['S'] = S.reshape(len(o.V), -1); return o

    def loose(s, V, F, name, S): return Mesh(V, F, mat(name), W=np.tile(s.one('head'), (len(V), 1)), S=np.asarray(S).reshape(len(V), -1), blush=np.zeros((len(V), 1)), stub=np.zeros((len(V), 1)))

    def one(s, b): r = np.zeros(len(s.bm.rig.names)); r[s.bm.rig.idx[b]] = 1; return r

    def rigid(s, v, f, name, bone='head'):
        """a piece fixed to the skull; bone: 'head', 'hairB' (it swings), or each vertex's share of the swinging bone"""
        n = len(v); w = np.tile(s.one(bone), (n, 1)) if isinstance(bone, str) else np.asarray(bone)[:, None] * s.one('hairB') + (1 - np.asarray(bone))[:, None] * s.one('head'); return Mesh(v, f, mat(name), W=w, S=np.zeros((n, len(NAMES) * 3)), blush=np.zeros((n, 1)), stub=np.zeros((n, 1)))

    def bound(s, v, f, name, still=(), ring=0, upper=False):
        """a piece that rides on the skin; ring: that many vertices in a row move as one (a brow is stiff across); upper: it belongs to the upper lip, whatever hangs over the lower one (a moustache)"""
        g = np.array(v, float)
        if upper:                                                                             # (it hangs from the skin that stays when the jaw drops: hair that took hold of the lower lip was drawn out into tusks)
            y = s.v0[LM['uplip']][1]; g[:, 1] = np.maximum(g[:, 1], y + .03 + .10 * smooth(.5, 1.0, np.abs(g[:, 0])) - .55 * smooth(1.0, 1.5, np.abs(g[:, 0])))
            if not hasattr(s, 'calm'): from face import Skin as K; s.calm = K.__new__(K); s.calm.v = s.sk.v; s.calm.f = s.sk.f[np.linalg.norm(s.shapes[:NB][s.sk.f][:, :, NAMES.index('open')], axis=2).max(1) < .09]; from mathutils.bvhtree import BVHTree; s.calm.bvh = BVHTree.FromPolygons(s.calm.v.tolist(), s.calm.f.tolist())
        I, B = (s.calm if upper else s.sk).bind(g); S = (s.shapes[I] * B[:, :, None, None]).sum(1); g = (s.G[I] * B).sum(1)
        if ring: q = S.reshape(-1, ring, *S.shape[1:]); i = np.abs(q).sum(-1).argmax(1); S = np.repeat(np.take_along_axis(q, i[:, None, :, None], 1), ring, 1).reshape(S.shape)
        for n in still: S[:, NAMES.index(n)] = 0
        off = ((s.P[I] - s.v0[I]) * B[:, :, None]).sum(1); m = Mesh(np.asarray(v) + off, f, mat(name), W=(s.W[I] * B[:, :, None]).sum(1), S=S.reshape(len(v), -1), blush=np.zeros((len(v), 1)), stub=np.zeros((len(v), 1))); s.parts.append(m); return m

    def lash(s, k):
        """lashes are built anew for each state of the lids; for the rest they ride along"""
        h = s.h; v, f = mirrored(*lashes(h, skin=s.sk, **k)); S = np.zeros((len(v), len(NAMES), 3))
        for i, n in enumerate(NAMES):
            st = SHAPES[n][1]
            if st: S[:, i] = mirrored(*lashes(h, dict(st), skin=Skin(h, h.neutral + h.morph(None, **st)), **k))[0] - v
        s.parts.append(Mesh(v, f, mat('lash'), W=np.tile(s.one('head'), (len(v), 1)), S=S.reshape(len(v), -1), blush=np.zeros((len(v), 1)), stub=np.zeros((len(v), 1))))

    # ---- the shapes
    def shape(s, n):
        """the way of every vertex to a full expression, head space"""
        h = s.h; spec, st, _ = SHAPES[n]; v = h.to_head(h.neutral)
        if spec is not None: return h.morph({**spec, **s.spec.get('more', {}).get(n, {})}, **st) * h.S * s.spec.get('amp', {}).get(n, 1.0)
        d = np.zeros_like(v); L = {k: v[i] for k, i in LM.items()}; mo = (L['stomU'] + L['stomL']) / 2; x, y, z = v.T
        if n == 'oo':
            w = np.exp(-(np.abs(x) / .80) ** 3 - (np.abs(y - mo[1]) / .62) ** 3) * smooth(mo[2] - 1.3, mo[2] - .35, z); li = np.exp(-(np.abs(x) / .5) ** 4) * w; d[:, 0] = -x * .46 * w; d[:, 2] = .30 * w; up = smooth(-.03, .03, y - mo[1]); d[:, 1] = li * (.10 * up - .15 * (1 - up)); t = np.unique(np.concatenate([mh.group(g).ravel() for g in ('helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue')])); d[t] = 0; lo = np.unique(mh.group('helper-lower-teeth')); d[lo, 1] = -.05; return d
        if n == 'puff':
            for k in (1, -1): c = np.array([.92 * k, mo[1] + .10, mo[2] - .55]); w = np.exp(-(((v - c) / [.62, .52, .75]) ** 2).sum(1)); out = nrm(v - np.array([0, mo[1] + .1, mo[2] - 1.35])); d += out * (.34 * w)[:, None]
            w = np.exp(-(np.abs(x) / .5) ** 3 - (np.abs(y - mo[1]) / .25) ** 3) * (z > mo[2] - .5); d[:, 2] += .05 * w; d[NB:] = 0; return d
        # brows: (inner, middle, outer) up, and the inner end to the middle
        (a, b, c), pinch, out_ = {'browUp': ((.32, .38, .30), 0.0, 0.0), 'browDown': ((-.46, -.24, .16), -.12, .08), 'browSad': ((.40, .06, -.20), -.05, .0)}[n]; k = s.spec.get('browk', 1.0); E = h.eyes[0]['pos']; r = h.eyes[0]['r']; yb = s.sk.v[LM['brow']][1]
        ax = np.abs(x); f = np.interp(ax, [0.0, .28, .72, 1.25, 1.7], [a * .8, a, b, c, 0]); lid = E[1] + r * .80; w = smooth(lid, lid + .30, y) * smooth(yb + 1.15, yb + .25, y) * smooth(E[2] - .9, E[2] - .2, z); w[NB:] = 0; dy = f * w * k; dx = -np.sign(x) * np.where(ax < .9, -pinch, 0) * np.exp(-((ax - .28) / .34) ** 2) * w * k * -1; dx = np.sign(x) * pinch * np.exp(-((ax - .30) / .36) ** 2) * w * k
        ids = np.where(np.abs(dy) + np.abs(dx) > 1e-4)[0]
        for i in ids:                                                       # the skin slides over the skull
            p0 = s.sk.ray([x[i], y[i], 6], [0, 0, -1], 12); p1 = s.sk.ray([x[i] + dx[i], y[i] + dy[i], 6], [0, 0, -1], 12); d[i] = (dx[i], dy[i], (p1[0][2] - p0[0][2]) * .9 + out_ * w[i] if p0 and p1 else 0)
        return d

    def paint(s):
        v = s.v0; M = H.masks(); b = np.zeros(NB); st = np.zeros(NB); lm = {k: v[i] for k, i in LM.items()}; mo = lm['stomU']; pal = s.spec.get('blushk', 1.0)
        for at, r, k in s.spec.get('blush', (((1.08, mo[1] + .52, .95), (.52, .40, .85), .60), ((0, lm['nosetip'][1], lm['nosetip'][2]), (.30, .26, .42), .55))):
            for sg in (1, -1): b = np.maximum(b, k * np.exp(-(((v - np.array(at) * [sg, 1, 1]) / np.array(r)) ** 2).sum(1)))
        b = np.maximum(b, .45 * M['ear']) * pal; stb = s.spec.get('stubble', 0)
        if stb: st = stb * smooth(-.06, .16, H.beard_mask(under=.34)) * smooth(1.15, .7, M['lipv'])
        return np.clip(b, 0, 1), st

    def flour(s):
        """where the baker has touched his face: over 0 inside a dab"""
        v = s.v0; f = np.full(NB, -1.0)
        for x, y, z, rx, ry, a in s.spec.get('flour', ()): q = (v - [x, y, z]) / [1, 1, 2.2]; c, n = np.cos(np.radians(a)), np.sin(np.radians(a)); u, w = q[:, 0] * c + q[:, 1] * n, q[:, 1] * c - q[:, 0] * n; f = np.maximum(f, 1 - np.sqrt((u / rx) ** 2 + (w / ry) ** 2 + (q[:, 2] / max(rx, ry)) ** 2) + .26 * np.sin(u * 17 + 3 * x) * np.sin(w * 23 + 5 * y) + .12 * np.sin(u * 31 + w * 9))
        return f

    # ---- to planes
    def importance(s):
        """what the reducer must keep: eyes, lips, nose; the skull may go"""
        T = topo(); v = s.v0; w = np.full(NB, .5); L = T['loops']; mir = T['mir']; lm = {k: v[i] for k, i in LM.items()}; mo = (lm['uplip'] + lm['lolip']) / 2; near = lambda c, r: np.exp(-(((np.abs(v[:, 0]) - c[0]) / r[0]) ** 2 + ((v[:, 1] - c[1]) / r[1]) ** 2 + ((v[:, 2] - c[2]) / r[2]) ** 2)); w += 2.2 * near(s.h.eyes[0]['pos'], (.75, .6, .8)) + 2.4 * near(mo, (.62, .34, .5)) + 1.6 * near(lm['nosetip'], (.42, .5, .6)) + .8 * near((1.0, mo[1] + .4, .9), (.6, .8, .8)); w[H.masks()['ear']] = .55; w[v[:, 1] < -.55] = .25; w[v[:, 2] < -.2] *= .5
        for r, k in ((10, 4.0), (9, 2.0), (11, 1.0), (5, 1.6)): w[L[r]] = np.maximum(w[L[r]], k); w[mir[L[r]]] = np.maximum(w[mir[L[r]]], k)
        w[(s.hairF > 3)] = .16; w[(s.beardF > .06)] = .5; return w

    def reduced(s, faces=(2400, 800, 260), locks=(1.0, .45, .16), small=(1.0, .5, 0.0), total=(4760, 1580, 430)):
        """-> one Mesh per level of detail. total: what does not fit is taken from the locks"""
        m = s.skin; ns = len(NAMES); imp = np.interp(np.arange(1), [0], [1]); w = s.importance(); wi = w[np.clip(m.A['id'][:, 0].round().astype(int), 0, NB - 1)]; S = m.A['S'].reshape(-1, ns, 3); used = [i for i in range(ns) if SHAPES[NAMES[i]][2] > 0]; at = np.concatenate([m.A['W'][:, [s.bm.rig.idx[b] for b in ('chest', 'neck', 'head')]], m.A['blush'], m.A['stub']], 1)
        cut = lambda m, at, wi, S, n: tool.decimate(m.V, m.F, n, m.M, at, wi, [m.V + S[:, i] for i in used], [SHAPES[NAMES[i]][2] for i in used], m.mir, lenw=2e-4); R = cut(m, at, wi, S, list(faces[:2])); out = []
        m2 = m.copy(); m2.mir = m.mir.copy(); m2.keep(m.M != mat('mouth')); u = m2.last; m2.M[m2.M == mat('lip')] = mat('skin'); q = (m2.V - s.v0[LM['nosetip']] * [0, 1, 1] - [0, .10, -.12]) / [.55, .50, .62]; R += cut(m2, at[u], wi[u] * (1 + 4 * np.exp(-(q ** 2).sum(1))), S[u], [faces[2]])          # (far away nobody opens his mouth: no hollow behind the lips)
        for l, r in enumerate(R):
            n = len(r['P']); SS = np.zeros((n, ns, 3)); SS[:, used] = np.transpose(r['shapes'] - r['P'][None], (1, 0, 2)); W = np.zeros((n, len(s.bm.rig.names))); a = np.clip(r['attr'], 0, 1); W[:, [s.bm.rig.idx[b] for b in ('chest', 'neck', 'head')]] = a[:, :3] / np.maximum(a[:, :3].sum(1, keepdims=True), 1e-9); o = Mesh(r['P'], r['F'], r['mat'], W=W, S=SS.reshape(n, -1), blush=a[:, 3:4], stub=a[:, 4:5]); walls = np.setdiff1d(np.unique(o.F[o.M == mat('mouth')]), np.unique(o.F[o.M != mat('mouth')])); fo = s.folded(o); o = s.behind(s.narrow(o, walls), o, .10, np.union1d(walls, fo), fo) if len(walls) and l < 2 else o; ps = [o]
            if l < 2: ps += [s.behind(q, o, (.045, .14)[i], np.arange(len(q.V)) if 'milk' in s.spec or i else None) for i, q in enumerate((s.inner, s.inner2)[l][:2])] + [s.behind(q, o, .07, np.arange(len(q.V))) for q in (s.inner, s.inner2)[l][2:]]
            if l == 2: far.refit(o, m, 3, .12); s.neckend(o); ps += [far.slip(p, o, r) for p, r in s.slips] + ([s.flat(far.lidline(s.h, o, s.spec['lash'], s.one('head')), 'lash')] if s.spec.get('lash') is not None else []) + [s.flat(far.mouth(m, o, (s.v0[LM['stomU']] + s.v0[LM['stomL']]) / 2, mat('lip'), mat('mouth'), s.one('head'), .95 if s.spec.get('lipk', 1) > 1.05 else .66))] + [far.refit(thin(p, n), p, 3, .08) for p, n in s.bits]          # (far away the neck ends at the collar)
            else: ps += [s.laid(p, o) for p in s.parts] if small[l] == 1 else [s.laid(q, o) for p in s.parts for q in getattr(p, 'mid', None) or (() if hasattr(p, 'mid') else (thin(p, max(8, int(len(p.F) * small[l]))),))]
            if s.locks and l == 2: ps += s.farhair(o, total[2] - sum(len(x.F) for x in ps))
            elif s.locks:
                hat = [x for x in s.locks if any(x.M[0] == mat(k) for k in HATS)]; hair = [x for x in s.locks if not any(x is y for y in hat)]; left = max((400, 220, 70)[l], total[l] - sum(len(x.F) for x in ps)); nh = sum(len(x.F) for x in hat); na = sum(len(x.F) for x in hair)
                if l == 0 and getattr(s, 'ridges', 0):                                      # (ringlets lie on the head: their undersides are not made)
                    hair = [far.crest(x, x.V.reshape(-1, 4, 3), 3, len(x.V) // 4) if int(x.F[0].max()) == 5 and len(x.F) == 2 * len(x.V) - 4 else x for x in hair]; na = sum(len(x.F) for x in hair)
                if l == 0:                                                                  # (spectacles are not hair: they keep their rings)
                    wire = [x for x in hair if x.M[0] == mat('steel')]; hair = [x for x in hair if x.M[0] != mat('steel')]; ps += wire; left -= sum(len(x.F) for x in wire); na = sum(len(x.F) for x in hair)
                if l == 1 and getattr(s, 'midmop', 0) and not s.spec.get('cap'): ps += [s.rigid(*x) for x in s.midmop]; hair = []
                if l == 1 and hair: ps += s.midhair(hair, int(left * (1 if not hat else na / (nh + na))), o); hair = []
                for g, n in ((hat, nh), (hair, na)):
                    if g: a = join(g); q = min(int(n * locks[l]), int(left * (1 if not hat or not hair else n / (nh + na)))); q = max(q, min(n, 300)) if l == 1 and g is hat and s.farhat else q; ps.append(a if q >= n else thin(a, q, borderw=(1, 3, 12)[l]))
            if l == 2 and os.environ.get('PEOPLE_CHECK'): import garments; print('    far head', [(garments.MATS[int(x.M[0])], len(x.F)) for x in ps])
            out.append(join(ps))
        return out

    def midhair(s, locks, left, skin=None):
        """the middle model's hair in `left` triangles: every lock keeps its line as a ridge of a few rings (nobody sees its underside), a pile of loose curls becomes one faceted ball, a flower a simple one"""
        kb = s.bm.rig.idx['hairB']; hues = (mat('hair'), mat('hair2'), mat('beard')); own = getattr(s, 'midbits', {}); pet, pile, bits, tubes, lumps, out = [], [], {}, [], [], [s.rigid(*q) for v in own.values() for q in v]
        for x in locks:
            k = int(x.M[0]); m = int(x.F[0].max()) - 1; n = len(x.V)
            if k == mat('petal'): pet.append(x)
            elif k not in hues: (bits.setdefault(k, []).append(x) if not any(k == mat(q) for q in own) else None)
            elif x.A['W'][:, kb].min() > .9: pile.append(x)
            elif 4 <= m <= 8 and n % m == 0 and len(x.F) == 2 * n - 4: tubes.append((x, x.V.reshape(-1, m, 3)))
            else: lumps.append(x)
        if len(pile) > 6 and not getattr(s, 'palm', 0): out.append(far.heap(pile, 96))
        else: lumps += pile
        fl = sorted((pet[i:i + 15] for i in range(0, len(pet) - 14, 15)), key=lambda q: -np.ptp(np.concatenate([x.V for x in q]), 0).max()); out += [far.bloom(q) if i < 3 else far.blossom(q) for i, q in enumerate(fl)]
        cap = s.spec.get('cap'); g = [x for x, R in tubes if cap or s.spec.get('mass') and abs(np.arctan2(R[0, :, 0].mean(), R[0, :, 2].mean() + .15)) > 1.6]
        if cap: g = [x for x, R in zip(g, (R for _, R in tubes)) if np.linalg.norm(R[:, 0] - R[:, (R.shape[1] + 1) // 2], axis=1).max() > .32]                       # (what has fallen loose keeps its own shape)
        if g:                                                                              # (the few locks that are left would stand apart like a comb: there is one closed mass behind them; mass: only at the nape, cap: over the whole head)
            m = far.mane(g, skin, low=s.spec.get('caplow'), deep=s.spec.get('deep', 1.5)) if cap else far.shell(g, skin, gap=-.05, mat=mat('hair')); a = join(g); d = np.linalg.norm(m.V[:, None] - a.V[None], axis=2).argmin(1); m.A = {k: x[d] for k, x in a.A.items()}; out.append(far.refit(thin(m, cap or s.spec['mass'], borderw=4), m, 3, .10))
        out += [thin(join(v), max(10, min(44, int(.4 * sum(len(x.F) for x in v))))) for v in bits.values()] + [thin(x, max(12, int(.3 * len(x.F)))) for x in lumps]; left -= sum(len(x.F) for x in out); T = []
        for x, R in tubes:
            if cap and any(x is y for y in g): continue
            w = np.linalg.norm(R[:, 0] - R[:, (R.shape[1] + 1) // 2], axis=1); T.append([x, R, np.linalg.norm(np.diff(R.mean(1), axis=0), axis=1).sum(), w.max(), 2 if w.max() < .30 else 3 if w.max() < .62 else 4])
        T.sort(key=lambda t: -t[2] * t[3]); cost = lambda t, d: 2 * (t[4] - 1) * (int(np.clip(1 + np.ceil(t[2] / d), 3, len(t[1]))) - 1); d = .22
        while T and sum(cost(t, d) for t in T) > left:
            d *= 1.06
            if d > 1.7: T.pop(); d = 1.2
        return out + [far.crest(x, R, k, int(np.clip(1 + np.ceil(l / d), 3, len(R)))) for x, R, l, w, k in T]

    def flat(s, m, name=None): m.A['S'] = np.zeros((len(m.V), len(NAMES) * 3)); m.M = m.M if name is None else np.full(len(m.F), mat(name)); return m

    def neckend(s, o):
        """far away the neck ends at the collar, and its last ring reaches down into the body"""
        y0 = s.bm.rig.world()['neck'][1, 3] - s.hb[1]; o.keep(o.split(o.V[:, 1] - .10 - y0)); e = np.unique(o.borders()); e = e[o.V[e, 1] < y0 + 1.0]; z = s.bm.rig.world()['neck'][2, 3] - s.hb[2]; o.V[e] = (o.V[e] - [0, 0, z]) * [.95, 1, .95] + [0, -.35, z]

    def farhair(s, skin, left):
        """hair, beard and headgear of the far model in `left` triangles: closed shells"""
        G, kb = {}, s.bm.rig.idx['hairB']; own = [x for x in s.locks if int(x.M[0]) in (mat('hair'), mat('hair2')) and x.A['W'][:, kb].min() > .9]
        for x in s.locks:
            if any(x is y for y in own): continue
            k = int(x.M[0]); k = mat('hair') if k == mat('hair2') else k; G.setdefault('hat' if any(k == mat(h) for h in HATS) else k if k in (mat('hair'), mat('beard')) else 'bits', []).append(x)
        ms = {}; o = []
        if s.farhat: G.pop('hat', 0); o = [s.rigid(l[0], l[1], *(l[2:4] if len(l) > 3 else (*l[2:3], 'head'))) for l in s.farhat]
        for k, g in G.items():
            if k == 'bits': continue
            m = join(g) if k == 'hat' else far.shell(g, skin, c=(0, 1.75, -.15) if k == mat('hair') else (0, .7, .1), mat=k, low=getattr(s, 'farlow', None) if k == mat('hair') else None)
            if m is None: continue
            if k != 'hat': d = np.linalg.norm(m.V[:, None] - join(g).V[None], axis=2).argmin(1); m.A = {a: x[d] for a, x in join(g).A.items()}
            ms[k] = m
        o += [far.heap(own, 30)] if len(own) > 6 and not getattr(s, 'palm', 0) else [thin(x, max(8, min(24, len(x.F) // 5))) for x in own]
        B = {}
        for x in G.get('bits', ()): B.setdefault(int(x.M[0]), []).append(x)
        for l in s.farhat or (): B.pop(mat(l[2]), None)                                    # (spectacles have a far model of their own)
        fl = B.pop(mat('petal'), []); o += sorted((far.blossom(fl[i:i + 15]) for i in range(0, len(fl) - 14, 15)), key=lambda q: -np.ptp(q.V, 0).max())[:3]          # (the three largest flowers)
        o += [thin(join(x), max(8, min(26, sum(len(y.F) for y in x)))) for x in B.values()]; left = max(36 if s.farhat else 80, left - sum(len(x.F) for x in o)); n = far.share(ms, left, 30) if ms else {}
        return o + [far.refit(thin(m, n[k], borderw=6), m, 3, .10) for k, m in ms.items()]


def astray(m, r, k=500):
    """how far the reduced mesh r (P, F) has left the surface it stands for: nearly the worst distance from a point of m"""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    if not len(r['F']): return 9.0
    t = m.V[m.F]; a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); c = np.cumsum(a); i = np.minimum(np.searchsorted(c, (np.arange(k) + .5) / k * c[-1]), len(t) - 1); b = BVHTree.FromPolygons(r['P'].tolist(), r['F'].tolist())
    return float(np.quantile([b.find_nearest(Vector(p))[3] for p in t[i].mean(1)], .97))


def thin(m, n, lenw=1e-3, borderw=1.0):
    """any piece to n faces, everything it carries interpolated; borderw: how firmly open edges (hems, necklines) hold their line"""
    if len(m.F) <= n: return m
    ks = [k for k in m.A if k != 'id']; at = np.concatenate([m.A[k].reshape(len(m.V), -1) for k in ks], 1); r = tool.decimate(m.V, m.F, [n], m.M, at, lenw=lenw, borderw=borderw)[0]
    e = astray(m, r)
    if len(r['F']) > n * 1.02 + 2 or e > .3:                                                                                                                                       # (it got stuck: what it could not take in a crumpled corner it has taken from the good cloth)
        q = tool.decimate(m.V, m.F, [n], m.M, at, lenw=lenw, borderw=borderw, loose=True)[0]; f = astray(m, q)
        if f < e * .75 or (len(q['F']) < len(r['F']) and f < e * 1.1): r = q
    o = Mesh(r['P'], r['F'], r['mat']); i = 0
    for k in ks: d = m.A[k].reshape(len(m.V), -1).shape[1]; o.A[k] = r['attr'][:, i:i + d].reshape((len(r['P']),) + m.A[k].shape[1:]); i += d
    if 'W' in o.A: o.A['W'] = np.maximum(o.A['W'], 0)
    return o
