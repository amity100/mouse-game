"""python try.py <out.png> [fine|mid|far] [fat wide long] : the hand in many poses, front and back"""
import sys, os, time; sys.path.insert(0, '/home/user/mouse-game/tools/people'); sys.path.insert(0, os.environ['S'] + '/cream')
import numpy as np, hands as H, rend
from PIL import Image
SH = dict(open=[-.1,.04,.05,.95,.02,-.12,.02,1], flat=[.04,.06,.12,.55,.05,.03,.05,.6], relax=[.3,.45,.32,.5,.28,.2,.34,.3], cup=[.72,.95,.62,.5,.35,.66,.85,.2], claw=[.3,.95,.15,.85,.5,.2,.9,.9], point=[1.3,1.6,.62,.2,.75,.02,.04,0], grip=[1.2,1.45,.68,.25,.75,1.15,1.35,.05], fist=[1.42,1.75,.85,.12,.9,1.4,1.75,0])
lv = dict(fine=H.FINE, mid=H.MID, far=H.FAR)[sys.argv[2] if len(sys.argv) > 2 else 'fine']; k = [float(x) for x in sys.argv[3:6]] or [1, 1, 1]; plump = len(sys.argv) > 6
pl = H.Plan(*k, plump=plump); t0 = time.time(); stub = lambda a, y: 1 / np.sqrt((np.cos(a) / (.50 + .10 * np.clip(y, 0, 1))) ** 2 + (np.sin(a) / (.40 + .10 * np.clip(y, 0, 1))) ** 2)
h = H.build(pl, lv, stub, nails=lv is H.FINE, log=True); print('faces', len(h['F']), 'corners', len(h['V']), round(time.time() - t0, 2), 's', 'own', {q: int((h['own'] == q).sum()) for q in 'imrpth'})
W, HH = 300, 380; rows = []; flat = '-flat' in sys.argv
for view in (0, 1, 2):
    row = []
    for n, c in SH.items():
        V, N, nl = H.posed(pl, h, c); T = V[h['F']]; C = np.array([.80, .42, .26]) * (1 - .55 * h['dim'][:, None]) * (1 - h['blush'][:, None] * [.05, .35, .4]); parts = [(T, C[h['F']], None if flat else N[h['F']])]
        if 'lines' in h: LL = h['lines']; parts.append((LL[0][LL[1]], np.full((len(LL[1]), 3, 3), [.40, .15, .09]), LL[2][LL[1]]))
        if nl is not None: parts.append((nl[0][nl[1]], np.full((len(nl[1]), 3, 3), [.9, .6, .5]), nl[2][nl[1]]))
        a = [0, np.pi, np.pi * 1.5][view]; R = H.Ry(a) @ H.Rx(-.18); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = np.array([.15, -1.35, .25]) + R @ np.array([0, 0, 9.0]); row.append(rend.draw(parts, M, 27, W, HH, light=[(*(R @ np.array(l[:3])), l[3]) for l in ((-.5, .75, .45, .8), (.6, .2, .7, .25))]))
    rows.append(np.concatenate(row, 1))
Image.fromarray(np.concatenate(rows)).save(sys.argv[1]); print(round(time.time() - t0, 2), 's')
