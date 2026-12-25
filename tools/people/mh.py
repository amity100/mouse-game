"""The anatomical raw material: MakeHuman's CC0 base mesh with its CC0 morph targets (see fetch.py), as plain numpy.

A person starts as a Raw(): the base mesh plus a weighted sum of targets. Weights may go beyond 1 or below 0 - that is where the
caricature starts. Units here are MakeHuman's (decimetres, Y up, facing +Z, the person's LEFT at +x), later turned into the game's.
"""
import json, os
import numpy as np

DATA = os.environ.get('PEOPLE_DATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '.data')
_c = {}


def base():
    if 'base' not in _c:
        z = np.load(os.path.join(DATA, 'base.npz')); _c['base'] = {k: z[k] for k in z.files}; _c['base']['v'] = _c['base']['v'].astype(np.float64)
        _c['base']['names'] = [str(n) for n in _c['base']['names']]
    return _c['base']


def _targets():
    if 'tg' not in _c: _c['tg'] = np.load(os.path.join(DATA, 'targets.npz'))
    return _c['tg']


def has(name): return name + '.i' in _targets().files


def target(name):
    """one target as a dense (nv, 3) offset"""
    k = 't:' + name
    if k not in _c:
        z = _targets(); d = np.zeros((len(base()['v']), 3)); d[z[name + '.i']] = z[name + '.d']; _c[k] = d
    return _c[k]


def group(*names):
    """faces (quads) of the named groups"""
    b = base(); ids = [b['names'].index(n) for n in names]; return b['f'][np.isin(b['g'], ids)]


def mirror():
    """for every vertex the one on the other side"""
    if 'mir' not in _c:
        v = base()['v']; from_key = {}
        for i, p in enumerate(np.round(v * 500).astype(int)): from_key.setdefault(tuple(p), []).append(i)
        out = np.full(len(v), -1)
        for i, p in enumerate(v):
            q = p * [-1, 1, 1]; c = np.round(q * 500).astype(int); best = (1e9, -1)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for dz in (-1, 0, 1):
                        for j in from_key.get((c[0] + dx, c[1] + dy, c[2] + dz), ()):
                            d = np.abs(v[j] - q).sum()
                            if d < best[0]: best = (d, j)
            out[i] = best[1]
        assert (out >= 0).all(); _c['mir'] = out
    return _c['mir']


SIDED = ('eyes/', 'ears/', 'cheek/', 'armslegs/')


def dense(spec):
    """{ target name: weight } -> the summed offset. Two shorthands: 'eyes/eye-scale-incr' (no r-/l- prefix) sets both sides;
    'x/y-decr|incr': a signed weight picks the side ('nose/nose-hump-decr|incr': +0.5 = incr 0.5, -0.5 = decr 0.5)."""
    d = np.zeros((len(base()['v']), 3))
    for n, w in spec.items():
        if not w: continue
        if '|' in n:
            head, tail = n.rsplit('-', 1); a, b = tail.split('|'); n = f'{head}-{b if w > 0 else a}'; w = abs(w)
        g, t = n.split('/', 1) if '/' in n else ('', n)
        if g + '/' in SIDED and not t.startswith(('r-', 'l-')) and t != 'lowerlegs-height-incr' and has(f'{g}/l-{t}'):
            d += w * (target(f'{g}/l-{t}') + target(f'{g}/r-{t}'))
        else: d += w * target(n)
    return d


def macro(sex='male', age=(('young', 1.0),), muscle=0.5, weight=0.5, prop=0.0, cup=None, firm=0.5):
    """the whole-body blend: sex 'male' / 'female' / a number (0 = female .. 1 = male), age: ((name, weight), ...) of baby child young old,
    muscle and weight 0..1 (0.5 = average; beyond 1 exaggerates), prop -1..1 (uncommon .. ideal proportions)"""
    sx = [('male', 1.0)] if sex == 'male' else [('female', 1.0)] if sex == 'female' else [('male', sex), ('female', 1 - sex)]

    def tri(x, names):          # a value 0..1 as weights of (min, average, max); outside 0..1 it is carried on linearly
        lo, av, hi = names
        return [(lo, 1 - 2 * x), (av, 2 * x)] if x <= 0.5 else [(av, 2 - 2 * x), (hi, 2 * x - 1)]
    out = {}
    for s, ws in sx:
        for a, wa in age:
            out[f'macrodetails/caucasian-{s}-{a}'] = out.get(f'macrodetails/caucasian-{s}-{a}', 0) + ws * wa
            for m, wm in tri(muscle, ('minmuscle', 'averagemuscle', 'maxmuscle')):
                for w, ww in tri(weight, ('minweight', 'averageweight', 'maxweight')):
                    k = ws * wa * wm * ww
                    if not k: continue
                    out[f'macrodetails/universal-{s}-{a}-{m}-{w}'] = out.get(f'macrodetails/universal-{s}-{a}-{m}-{w}', 0) + k
                    if prop:
                        q = f'macrodetails/proportions/{s}-{a}-{m}-{w}-{"idealproportions" if prop > 0 else "uncommonproportions"}'
                        if has(q): out[q] = out.get(q, 0) + k * abs(prop)
    if cup is not None:
        for w, ww in tri(min(1, max(0, weight)), ('minweight', 'averageweight', 'maxweight')):
            for c, wc in tri(cup, ('mincup', 'averagecup', 'maxcup')):
                for f, wf in (('averagefirmness', 1 - firm), ('maxfirmness', firm)):
                    k = ww * wc * wf; q = f'breast/female-young-averagemuscle-{w}-{c}-{f}'
                    if k and has(q): out[q] = out.get(q, 0) + k
    return out


def joints(v):
    """bone name -> (head, tail) in the given shape: MakeHuman keeps its joints as little vertex groups that every target moves along"""
    if 'sk' not in _c: _c['sk'] = json.load(open(os.path.join(DATA, 'raw/rigs/default.mhskel')))
    sk = _c['sk']; J = {k: v[i].mean(0) for k, i in sk['joints'].items()}
    return {k: (J[b['head']], J[b['tail']]) for k, b in sk['bones'].items()}, {k: b['parent'] for k, b in sk['bones'].items()}


def weights():
    """bone name -> dense (nv,) skin weights (the CC0 default rig)"""
    if 'wt' not in _c:
        w = json.load(open(os.path.join(DATA, 'raw/rigs/default_weights.mhw')))['weights']; n = len(base()['v']); _c['wt'] = {}
        for b, l in w.items():
            a = np.zeros(n); q = np.array(l); a[q[:, 0].astype(int)] = q[:, 1]; _c['wt'][b] = a
    return _c['wt']


def tris(quads):
    """quads (or triangles with -1 as the fourth) -> triangles, the shorter-diagonal rule left to the caller (here: 0-1-2, 0-2-3)"""
    q = np.asarray(quads); t = [q[:, [0, 1, 2]]]; m = q[:, 3] >= 0; t.append(q[m][:, [0, 2, 3]]); return np.concatenate(t)
