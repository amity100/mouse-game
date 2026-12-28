"""From a recipe (cast.py) to a finished person: the head, the clothes, three levels of detail, colours, contact shadows."""
import os, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import mh, tool, far
import rig as R, garments as G, portrait as PT, hands
from head import Head
from mesh import Mesh, join, normals, weld

# colour, roughness, metal, kind (skin, hair, cloth, hard). A person's own colours come on top
MAT = dict(
    skin=(0xdeb296, .62, 0, 'skin'), lip=(0xbe7666, .5, 0, 'skin'), mouth=(0x541c20, .5, 0, 'skin'), tongue=(0xc46060, .45, 0, 'skin'), gum=(0xd07c78, .42, 0, 'skin'), nail=(0xf0cfc0, .42, 0, 'skin'), crease=(0x7a3a28, .7, 0, 'skin'), teeth=(0xf4efe4, .35, 0, 'hard'),
    hair=(0x3c2822, .5, 0, 'hair'), hair2=(0x5a3c2c, .5, 0, 'hair'), beard=(0x3c2822, .55, 0, 'hair'), brow=(0x32221e, .55, 0, 'hair'), lash=(0x221818, .6, 0, 'cloth'), white=(0xf4eee6, .3, 0, 'hard'), iris=(0x2a1810, .25, 0, 'hard'),
    shirt=(0xe6e0d6, .85, 0, 'cloth'), collar=(0xeee9e0, .85, 0, 'cloth'), cuff=(0xeee9e0, .85, 0, 'cloth'), jacket=(0xe6e0d6, .85, 0, 'cloth'), vest=(0x2a2a32, .8, 0, 'cloth'), trousers=(0x33333d, .85, 0, 'cloth'), apron=(0x8e1c2c, .85, 0, 'cloth'), string=(0x8e1c2c, .85, 0, 'cloth'),
    dress=(0xb01c30, .7, 0, 'cloth'), ruffle=(0xba1a2a, .7, 0, 'cloth'), bow=(0x1c1c22, .6, 0, 'cloth'), tie=(0x9c1c2a, .6, 0, 'cloth'), scarf=(0xb4202c, .8, 0, 'cloth'), cap=(0xeae5da, .85, 0, 'cloth'), band=(0xf0ebe0, .85, 0, 'cloth'), hat=(0x4a4038, .85, 0, 'cloth'), towel=(0xe2dccb, .9, 0, 'cloth'), ribbon=(0xa02438, .7, 0, 'cloth'), skirt=(0x5c3050, .85, 0, 'cloth'), stocking=(0x4a3440, .7, 0, 'cloth'), lapel=(0x2a2c38, .8, 0, 'cloth'), linen=(0xece5da, .85, 0, 'cloth'), shawl=(0x6a4a5a, .9, 0, 'cloth'), napkin=(0xf0eae0, .85, 0, 'cloth'), lace=(0x8c8074, .8, 0, 'cloth'), stripe=(0xa83038, .9, 0, 'cloth'), sock=(0x7a2028, .9, 0, 'cloth'), belt=(0x3a2418, .5, 0, 'hard'),
    shoe=(0x241c1e, .42, 0, 'hard'), sole=(0x3c2c24, .8, 0, 'hard'), welt=(0x6a4a34, .7, 0, 'hard'), clog=(0xb88a5a, .7, 0, 'hard'), boot=(0xd8a828, .38, 0, 'hard'), bootband=(0xb88414, .5, 0, 'hard'), glove=(0xe2b23a, .42, 0, 'hard'), freckle=(0xb07050, .7, 0, 'skin'), flour=(0xf6f1e8, .95, 0, 'skin'), undershirt=(0xe8e4da, .9, 0, 'cloth'), button=(0xb8a284, .5, 0, 'hard'), gold=(0xe0ac4a, .32, .85, 'hard'), steel=(0xb8bcc2, .32, .85, 'hard'), petal=(0xbe1e30, .7, 0, 'cloth'), pearl=(0xf0ebe0, .25, 0, 'hard'))


BUDGET = (10500, 4010, 1098)                    # triangles of a whole person: near the lens, across the room, in the crowd


def lift(m, under, gap=.03, whole=False, up=.8, soft=3):
    """raises a piece that lies on others until none of their (reduced) facets comes through it, between its corners neither. whole: every loose part (a button) moves as one"""
    G = [BVHTree.FromPolygons(u.V.tolist(), u.F.tolist()) for u in under]; F = m.F; D = np.zeros_like(m.V); L = np.zeros(len(m.V))
    for i, p in enumerate(m.V):
        b = min((t.find_nearest(Vector(p)) for t in G), key=lambda q: q[3]); D[i] = b[1]
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); nr = lambda x: x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9)
    for _ in range(soft): a = D.copy(); np.add.at(a, E[:, 0], D[E[:, 1]]); np.add.at(a, E[:, 1], D[E[:, 0]]); D = nr(a)
    t3 = m.V[F]; fn = nr(np.cross(t3[:, 1] - t3[:, 0], t3[:, 2] - t3[:, 0])); top = np.where((fn * nr(D[F].mean(1))).sum(1) > .3)[0]; S = np.array([(1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (1, 1, 1), (.75, .25, 0), (0, .75, .25), (.25, 0, .75), (.25, .75, 0), (0, .25, .75), (.75, 0, .25)], float); S /= S.sum(1, keepdims=True)
    for f in top:
        for p, d in zip(S @ t3[f], nr(S @ D[F[f]])):
            for t in G:
                q, n, i, k = t.ray_cast(Vector(p + d * up), Vector(-d), up + gap)
                if q is not None and np.dot(n, d) > 0: L[F[f]] = np.maximum(L[F[f]], up - k + gap)
    if whole:                                                                              # loose parts: one direction, one height each
        r = np.arange(len(m.V)); ch = True
        while ch: q = r.copy(); np.minimum.at(q, E[:, 0], r[E[:, 1]]); np.minimum.at(q, E[:, 1], r[E[:, 0]]); ch = (q != r).any(); r = q
        for c in np.unique(r): i = r == c; L[i] = L[i].max(); D[i] = nr(D[i].mean(0))
    else:
        side = np.ones(len(L), bool); side[F[top]] = False                                 # edges and undersides go along with the top
        for _ in range(3): a = L.copy(); np.maximum.at(a, E[:, 0], L[E[:, 1]]); np.maximum.at(a, E[:, 1], L[E[:, 0]]); L = np.where(side, a, np.maximum(L, a * .55))
    m.V = m.V + D * L[:, None]; return m


THIN = ('shawl', 'napkin', 'apron', 'bib', 'tail', 'straps', 'kerchief', 'towel', 'frill', 'frills', 'bow at the back', 'buttons')      # cloth with two sides: nothing to push out
FAR = ('collar', 'chest', 'bow', 'straps', 'towel', 'neck')                    # small pieces the far model must not lose
WEIGH = {'collar': 3, 'shoes': 3, 'clogs': 3, 'trousers': .35, 'trunk': 2, 'apron': 3, 'bib': 2, 'kerchief': 5, 'bow at the back': 4, 'turnups': 2, 'skirt': 2, 'bodice': 2, 'tie': 3}
OVER = {'shirt': ('vest', 'bib', 'apron', 'rolls', 'napkin'), 'dress': ('shawl', 'sash'), 'jacket': ('collar', 'tie'), 'trousers': ('vest', 'apron'), 'vest': ('apron', 'sash')}                   # what lies on what, where nobody has said so
LEAST = {'collar': 24, 'straps': 28, 'kerchief': 22, 'bow at the back': 14, 'apron': 28, 'shoes': 60, 'turnups': 32, 'rolls': 40, 'tie': 8, 'napkin': 20, 'clogs': 30, 'boots': 30, 'skirt': 48, 'bodice': 40, 'trunk': 60, 'legs': 32, 'frill': 28, 'trousers': 70, 'shirt': 60}


# cloth cut the way a painter lays it down: (triangles per plane, how far a corner may move, how compact a plane is: near 0 it may run all the way down a leg). Everything large that hangs or is worn; what is designed plane by plane (hats, bows, buttons, shoes) stays as it is
FLAT = {**{k: (8.0, .36, .008) for k in ('trousers', 'romper', 'overall')}, **{k: (6.0, .32, .012) for k in ('shirt', 'jacket', 'dress', 'gown', 'skirt', 'coat', 'body', 'sleeves')}, **{k: (6.5, .24, .012) for k in ('vest', 'bodice', 'trunk', 'tail', 'apron', 'bib', 'shawl', 'napkin')}, 'arms': (4.6, .12, .03), 'gloves': (4.2, .10, .04), 'hands': (3.8, .08, .04), 'skin': (3.8, .08, .04)}


def flat(a, m, n):
    """a piece of n triangles laid into planes"""
    if a not in FLAT or n < 60 or os.environ.get('PEOPLE_FLAT') == '0': return m
    q, most, tog = FLAT[a]; m.V, _ = tool.planes(m.V, m.F, max(12, int(n / q)), m.M, together=tog, most=most); return m


class Outfit:
    """what somebody wears, piece by piece, each with its own number of triangles per level"""
    def __init__(s, T): s.T, s.P, s.n, s.on, s.far, s.least, s.mids, s.uncut, s.asis = T, {}, {}, [], {}, {}, {}, {}, set()
    def add(s, name, m, hi=None, mid=None, lo=None, on=(), gap=.03, whole=False, far=None, least=None, uncut=None):
        """hi: triangles near the lens (None: as built); mid: a third, lo: a tenth, unless given; 0: gone at that level. on: the pieces it lies on (it is lifted out of them at every level). far: another mesh for the far model; least: its triangles there, at least; uncut: the piece with what lies hidden under others still on it: the smaller models are made of that (a narrow strip that is left between two cuts would melt away)"""
        if isinstance(m, (list, tuple)):
            if m and all(hasattr(q, 'gauge') for q in m): import shoes; s.mids[name] = join([shoes.coarse(s.T, q.gauge) for q in m]); mid = len(s.mids[name].F); s.asis |= {name} if all('pump' in q.gauge for q in m) else set()          # (shoes: the middle model is drawn, not reduced)
            m = join(list(m))
        full = len(m.F); hi = full if hi is None else hi; mid = int(np.ceil(min(hi, full) * .36)) if mid is None else mid; lo = int(np.ceil(min(hi, full) * .1)) if lo is None else lo; m.A = {k: a for k, a in m.A.items() if k in ('W', 'blush', 'stub', 'dim')}; s.P[name] = m; s.n[name] = [min(hi, full), min(mid, full), min(lo, full)]
        if on: s.on.append((name, on, gap, whole))
        if far is not None: far.A = {k: a for k, a in far.A.items() if k in ('W', 'blush', 'stub')}; s.far[name] = far
        if least: s.least[name] = least
        if uncut is not None: uncut.A = {k: a for k, a in uncut.A.items() if k in ('W', 'blush', 'stub', 'dim')}; s.uncut[name] = uncut
        return m
    def small(s, name, m, mid=0, **k): return s.add(name, m, None, mid, 0, **k)
    def body(s, budget=(None, None, None)):
        """the whole outfit, one mesh per level. budget: that many triangles at most (big pieces give up more than small ones)"""
        if os.environ.get('PEOPLE_CHECK'):                                                 # do the faces look away from the skin? (1: all of them; two-sided things: .5)
            for name, m in s.P.items(): t = m.V[m.F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); q = np.array([s.T.bvh.find_nearest(Vector(c))[1] for c in t.mean(1)]); w = np.linalg.norm(n, axis=1); d = (n * q).sum(1); print('   ', name, round(float(w[d > 0].sum() / w.sum()), 2))
        out = []
        for k in range(2):
            n = {a: float(c[k]) for a, c in s.n.items() if c[k]}; keep = (200, 70)[k]; asis = {a: n.pop(a) for a in s.asis if a in n}; budget = [b - sum(asis.values()) if b and i == k else b for i, b in enumerate(budget)]          # (a lady's shoe is drawn, never worn down)
            if budget[k] and sum(n.values()) > budget[k]:
                fix = sum(min(v, keep) for v in n.values()); f = max(.3, (budget[k] - fix) / max(1, sum(n.values()) - fix)); n = {a: min(v, keep) + max(0, v - keep) * f for a, v in n.items()}; f = min(1, (budget[k] - 4) / sum(n.values())); n = {a: v * f for a, v in n.items()}
            l = {}; n.update(asis)
            for a, c in n.items():
                own = a == 'paws' or a in asis or (k and a in s.mids); m = (s.mids.get(a, s.uncut.get(a, s.P[a])) if k else s.P[a]).copy().plain(); m = m if own else flat(a, m, int(c)); l[a] = m if own else PT.thin(m, int(c), borderw=(1, 3)[k]); s.n[a][k] = len(l[a].F)
                if k and a not in THIN and not own: far.refit(l[a], m, 3, .12)
            out.append(s.dressed(l))
        out.append(s.dressed(s.distant(budget[2]), 2, .03)); return out

    def dressed(s, l, k=1, more=0):
        for name, on, gap, whole in s.on:
            if name in l and any(u in l for u in on): l[name] = lift(l[name].copy(), [l[u] for u in on if u in l], gap * k + more, whole)
        s.made = getattr(s, 'made', []) + [[(a, len(m.F)) for a, m in l.items()]]; m = join(list(l.values())); at, o = {}, 0
        for a, q in l.items(): at[a] = (o, o + len(q.V)); o += len(q.V)
        arm = next((a for a in ('gloves', 'arms', 'skin') if a in at), None); return hands.sew(s.T, m, at[arm], at['paws']) if arm and 'paws' in at and not more else m

    def distant(s, budget):
        """the pieces of the far model: arms and hands from rings, every other piece as many triangles as its shape needs"""
        P = {a: s.far.get(a, s.uncut.get(a, s.P[a])).copy().plain(False) for a, c in s.n.items() if c[2] or a in FAR}; l = {}
        for a in ('gloves', 'hands', 'arms', 'skin'):
            if a not in P or s.T.rig.size != 1 or (a == 'arms' and 'gloves' in P): continue
            m = P.pop(a); t = far.along(s.T, m); t0 = float(np.quantile(t[t > -.5], .02)) if a != 'skin' else .34; l[a] = far.arms(s.T, m, t0, fat=.05 if a == 'gloves' else 0, palm='paws' not in P)
            if a == 'skin': P['trunk'] = m.keep(~(t[m.F] > .46).all(1))
        if 'paws' in P: l['paws'] = P.pop('paws')
        n = far.share(P, budget - sum(len(m.F) for m in l.values()), {**LEAST, **s.least}, weigh=WEIGH)
        for a, m in P.items(): l[a] = PT.thin(m, n[a], borderw=6); l[a] = l[a] if a in THIN else far.refit(l[a], m, 4, .25)
        for a in s.n: s.n[a][2] = len(l[a].F) if a in l else 0
        for a in l:
            up = [l[b] for b in {b for b, on, *_ in s.on if a in on} | set(OVER.get(a, ())) if b in l and b != 'buttons']
            if up and a not in ('trunk',): far.sink(l[a], up)
        return l


def eyecaps(p, sides=7):
    """painted eyes for the people far away: a white cap with a dark middle and a spark of light in each socket"""
    out = []; w, i = G.mat('white'), G.mat('iris')
    for e in p.h.eyes:
        B = R.Ry(e['yaw']); c = np.asarray(e['pos'], float); r = e['r']; a = np.linspace(0, 2 * np.pi, sides, endpoint=False) + .2; at = lambda t, x, k=1.01: c + B @ (np.array([np.sin(t) * np.cos(x), np.sin(t) * np.sin(x), np.cos(t)]) * r * k); P = [at(0, 0)] + [at(t, x) for t in (.60, 1.25) for x in a]; F, M = [], []
        for j in range(sides): k = (j + 1) % sides; F += [(0, 1 + j, 1 + k), (1 + j, 1 + sides + j, 1 + sides + k), (1 + j, 1 + sides + k, 1 + k)]; M += [i, w, w]
        o = len(P); P += [at(.50, 1.9, 1.05), at(.16, 2.6, 1.06), at(.42, 1.1, 1.05)]; F.append((o, o + 1, o + 2)); M.append(w)
        V = np.array(P); out.append(Mesh(V, np.array(F), np.array(M), W=np.tile(p.one('head'), (len(V), 1)), S=np.zeros((len(V), len(PT.NAMES) * 3)), blush=np.zeros((len(V), 1)), stub=np.zeros((len(V), 1))))
    return join(out)


def make(q, log=print):
    """q: a recipe of cast.py -> dict(body, head): lods, contact shadow, bones, colours"""
    t0 = time.time(); h = q['head']; hd = Head(h['base'](), h.get('feat', {}), h.get('eye', {}), h.get('ops', []), **{k: h[k] for k in ('soft', 'size', 'ezoff', 'chin', 'zoom') if k in h}); R.ELB = .8; rg = R.Rig(**{'neckL': 1.2, **q.get('rig', {}), 'paws': q.get('paws')}); bm = R.BodyMap(hd.raw, rg, q.get('look', {})); p = PT.Portrait(hd, h['spec'], bm); z = q.get('grown', 1); T = G.Tailor(bm.times(z) if z != 1 else bm, (p.P + p.hb) * z); O = Outfit(T); q['wear'](T, O, p); [T.tied(O) for _ in 'x' if any(a in O.P for a in ('sash', 'waistband'))]; hands.fit(T, O)      # (grown: a child's clothes are cut that many times too large and shrunk)
    head = p.reduced(**h.get('faces', {})); head[2] = join([head[2], eyecaps(p)]); body = O.body([b - len(x.F) for b, x in zip(q.get('budget', BUDGET), head)])
    f = head[2]; S = f.A['S'].reshape(len(f.V), -1, 3)
    for k, v in h.get('mien', {}).items(): sd = {'L': 1, 'R': -1}.get(k[-1], 0); f.V = f.V + S[:, PT.NAMES.index(k[:-1] if sd else k)] * (v * (np.clip(.5 + f.V[:, :1] * sd * 2.5, 0, 1) if sd else 1))                                                                 # (the far model has no shapes: his usual look is built in)
    for m in body:
        m.V = m.V / z
        for k in ('blush', 'stub', 'dim'):
            if k not in m.A: m.A[k] = np.zeros((len(m.V), 1))
    # the neck: head and body are one skin
    ny = rg.world()['neck'][1, 3] + h['spec'].get('cut', .45); seam = [weld(b, x, p.hb, ny, G.mat('skin')) for b, x in zip(body, head)]
    # how open everything lies, against the whole person near the lens
    hv = head[0].V + p.hb; OV = np.concatenate([body[0].V, hv]); OF = np.concatenate([body[0].F, head[0].F + len(body[0].V)]); aos = []
    for ms, off in ((body, 0), (head, p.hb)):
        a = []
        for m in ms: V = m.V + off; a.append(tool.ao(V + m.N * .02, m.N, OV, OF, 80, 2.2, .03) * (1 - .55 * m.A['dim'][:, 0] if 'dim' in m.A else 1))
        for m, x in zip(ms, a): t = np.unique(m.F[np.isin(m.M, [G.mat('teeth')])]); x[t] = np.maximum(x[t], .80)                          # (teeth are white in a dark mouth)
        aos.append(a)
    for k, two in enumerate(seam):
        for i, j in two: aos[0][k][i] = aos[1][k][j] = (aos[0][k][i] + aos[1][k][j]) / 2
    col = {**{k: list(v) for k, v in MAT.items()}}
    for k, v in q.get('col', {}).items():
        if isinstance(v, int): col.setdefault(k, list(MAT['shirt']))[0] = v
        else: col[k] = list(v)
    if 'nail' not in q.get('col', {}): a, b = col['skin'][0], 0xffe6d8; col['nail'][0] = sum(int(((a >> i) & 255) * .82 + ((b >> i) & 255) * .18) << i for i in (16, 8, 0))
    a = col['skin'][0]; col['crease'][0] = sum(int(((a >> i) & 255) * k) << i for i, k in ((16, .62), (8, .42), (0, .38)))
    if 'iris' not in q.get('col', {}): a = q.get('iris', {}).get('iris', 0x4a2d16); col['iris'][0] = sum(int(((a >> b) & 255) * .5 + 10) << b for b in (16, 8, 0))
    bones = [(n, par, [round(x, 4) for x in pos], [round(x, 4) for x in rot]) for n, par, pos, rot in rg.bones]
    log(q['name'], 'body', [len(m.F) for m in body], 'head', [len(m.F) for m in head], {k: (v[0], v[2]) for k, v in O.n.items()}, round(time.time() - t0, 1), 's', flush=True)
    return dict(name=q['name'], seam=ny, pieces=O.made, body=dict(lods=body, ao=aos[0]), head=dict(lods=head, ao=aos[1], hb=p.hb.tolist(), hair=p.hair_pivot, eyes=[dict(pos=[round(float(x), 4) for x in e['pos']], r=round(float(e['r']), 4), yaw=round(float(e['yaw']), 4)) for e in hd.eyes]), bones=bones, names=rg.names, mats=list(G.MATS), col=col, eye=q.get('iris', {}), mien=h.get('mien', {}), stub=q.get('col', {}).get('stubble'), scale=q.get('scale', 1.0), share=q.get('share'), off=list(q.get('off', ())))
