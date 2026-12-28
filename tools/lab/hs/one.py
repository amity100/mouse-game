"""one.py <out.png> k m thumbs... : one hand shape, large, from several sides (the shape: the seven numbers of HANDS + spread)"""
import sys, os; sys.path.insert(0, '/home/user/mouse-game/tools/people'); sys.path.insert(0, os.environ['S'] + '/cream')
import numpy as np, hands as H, rend
from PIL import Image
c = [float(x) for x in sys.argv[2].split(',')]; k = [float(x) for x in sys.argv[3].split(',')]; plump = sys.argv[4] == '1'; pl = H.Plan(*k, plump=plump)
stub = lambda a, y: 1 / np.sqrt((np.cos(a) / (.50 + .10 * np.clip(y, 0, 1))) ** 2 + (np.sin(a) / (.40 + .10 * np.clip(y, 0, 1))) ** 2); h = H.build(pl, H.FINE, stub, nails=True); V, N, nl = H.posed(pl, h, c); T = V[h['F']]; row = []
for a, b in [tuple(float(y) for y in x.split(':')) for x in sys.argv[5].split(',')]:
    parts = [(T, np.array([.80, .42, .26]) * np.ones((len(V), 1))[h['F']], N[h['F']]), (nl[0][nl[1]], np.full((len(nl[1]), 3, 3), [.3, .5, .9]), nl[2][nl[1]]), (h['lines'][0][h['lines'][1]], np.full((len(h['lines'][1]), 3, 3), [.2, .9, .2]), h['lines'][2][h['lines'][1]])]
    R = H.Ry(a) @ H.Rx(b); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = np.array([.05, -1.2, .1]) + R @ np.array([0, 0, 8.0]); row.append(rend.draw(parts, M, 27, 620, 620, bg=(.04, .04, .06)) if True else 0)
Image.fromarray(np.concatenate(row, 1)).save(sys.argv[1])
