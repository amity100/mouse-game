"""holes.py [names...] : looks for faces that are turned the wrong way. Shoots rays at every model of the kit from all sides; what a ray meets first has to
show it its front (the game does not draw backs, unless the part says it is two-sided). Prints the models one can look through, worst first.
Run with the Blender python after build.py (reads its cache: KIT_CACHE)."""
import os, sys, glob, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy  # (brings mathutils)
from mathutils.bvhtree import BVHTree
from mathutils import Vector
C = os.environ.get('KIT_CACHE'); names = sys.argv[1:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(C + '/*.pkl')); rs = np.random.default_rng(3); out = []
for n in names:
    P = pickle.load(open(f'{C}/{n}.pkl', 'rb')); V = np.concatenate([np.asarray(p['pos'], float).reshape(-1, 3, 3) for p in P]); two = np.concatenate([np.full(len(np.asarray(p['pos']).reshape(-1, 9)), bool(p.get('two'))) for p in P]); part = np.concatenate([np.full(len(np.asarray(p['pos']).reshape(-1, 9)), i) for i, p in enumerate(P)])
    N = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); T = BVHTree.FromPolygons([tuple(q) for q in V.reshape(-1, 3)], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(V))]); lo, hi = V.reshape(-1, 3).min(0), V.reshape(-1, 3).max(0); c = (lo + hi) / 2; R = np.linalg.norm(hi - lo)
    hit = bad = 0; per = {}
    for _ in range(2500):
        d = rs.normal(size=3); d /= np.linalg.norm(d)
        if d[1] < -.35: d[1] = -d[1]                                   # (hardly anything is seen from below)
        t = lo + (hi - lo) * rs.random(3); o = t + d * R * 2; h = T.ray_cast(Vector(o), Vector(-d))
        if h[2] is None: continue
        hit += 1; i = h[2]
        if not two[i] and np.dot(N[i], d) < 0: bad += 1; per[part[i]] = per.get(part[i], 0) + 1
    out.append((bad / max(1, hit), n, hit, [(int(k), P[k].get('m') if isinstance(P[k].get('m'), str) else P[k].get('k'), v) for k, v in sorted(per.items(), key=lambda q: -q[1])[:4]]))
for b, n, h, p in sorted(out, key=lambda q: -q[0]):
    if b > .004: print(f'{b * 100:5.1f}%  {n:18s} {p}')
print(len(out), 'models looked at')
