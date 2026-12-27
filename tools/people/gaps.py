"""Looks for holes in the clothes: from every side, at every height between the knees and the collar, is there cloth or skin before the middle of the body, at each of the three levels?

    PEOPLE_DATA=... python gaps.py [names ...]"""
import os, pickle, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np, bpy  # noqa: F401
from mathutils import Vector
from mathutils.bvhtree import BVHTree
PARTS = os.path.join(os.environ.get('PEOPLE_DATA') or os.path.join(HERE, '.data'), 'parts'); names = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(PARTS) if f.endswith('.pkl'))
for n in names:
    r = pickle.load(open(os.path.join(PARTS, n + '.pkl'), 'rb'))
    if r.get('share'): continue
    B = {b[0]: b for b in r['bones']}; hip = B['hips'][2][1]; neck = hip + B['spine'][2][1] + B['chest'][2][1] + B['neck'][2][1]; out = []; by = []
    for k, m in enumerate(r['body']['lods']):
        t = BVHTree.FromPolygons(m.V.tolist(), m.F.tolist()); miss = []; own = np.concatenate([np.full(c, i) for i, (_, c) in enumerate(r['pieces'][k])]) if 'pieces' in r else None; T0, own0 = (T0, own0) if k else (t, own); who = {}
        for y in np.linspace(hip - .6, neck - .9, 26):
            for a in np.linspace(0, 2 * np.pi, 48, endpoint=False):
                d = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([0, y, 0]) + d * 14; p, nn, i, dist = t.ray_cast(Vector(o), Vector(-d), 14)
                q = m.V[m.F[i]] if p is not None else None
                if p is None or np.cross(q[1] - q[0], q[2] - q[0]) @ d < 0:
                    miss.append((round(y - hip, 1), int(np.degrees(a)))); j = T0.ray_cast(Vector(o), Vector(-d), 14)[2]
                    if j is not None and own0 is not None: w = r['pieces'][0][own0[j]][0]; who[w] = who.get(w, 0) + 1
        out.append(miss); by.append(who)
    print(f'{n:10s}', *[f'{len(x):3d}' for x in out], ' of 1248 ', *['level %d %s: %s' % (k, by[k], ' '.join('%s@%d' % q for q in x[:: max(1, len(x) // 4)][:4])) for k, x in enumerate(out) if len(x) > 3])
