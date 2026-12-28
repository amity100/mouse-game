"""spike.py <who> [level] [x0 x1 y0 y1 z0 z1]: faces of the body whose normal is far from their neighbours' (spikes, folded cloth), by material"""
import sys, pickle, os; sys.path.insert(0, '/home/user/mouse-game/tools/people')
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)) + '/people/mh/parts/'
for who in sys.argv[1].split(','):
    r = pickle.load(open(D + who + '.pkl', 'rb')); k = int(sys.argv[2]) if len(sys.argv) > 2 else 0; m = r['body']['lods'][k]; mats = r['mats']; V, F = m.V, m.F
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); a = np.linalg.norm(n, axis=1); n = n / np.maximum(a[:, None], 1e-9); E = {}
    for t, f in enumerate(F):
        for i in range(3): E.setdefault((min(f[i], f[(i + 1) % 3]), max(f[i], f[(i + 1) % 3])), []).append(t)
    nb = [[] for _ in F]
    for v in E.values():
        if len(v) == 2: nb[v[0]].append(v[1]); nb[v[1]].append(v[0])
    nk = r['seam']; out = []
    for t in range(len(F)):
        if len(nb[t]) < 2: continue
        d = max(n[t] @ n[u] for u in nb[t]); c = V[F[t]].mean(0)
        if d < .45 and a[t] > .02: out.append((round(float(d), 2), mats[int(m.M[t])], [round(float(x), 2) for x in c], round(float(a[t]), 3)))
    out = [o for o in out if o[1] not in ('laces', 'lace', 'button', 'gold', 'string', 'bow')]; print(who, 'neck', round(nk, 2), len(out)); [print('  ', o) for o in sorted(out)[:22]]
