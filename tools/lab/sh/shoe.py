# shoe.py <who> <out.png> [level 0|1] : one lady's left shoe with her leg, from eight sides, straight from the recipe (run with hd/run.sh)
import sys, os, time, pickle, numpy as np
S = os.environ.get('S') or '/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad'
sys.path[:0] = ['/home/user/mouse-game/tools/people', S + '/cream']
import cast, wardrobe as WD, garments as G, rig as R, portrait as PT, guests as GU
from head import Head
import rend
from PIL import Image
who, out = sys.argv[1], sys.argv[2]; lev = int(sys.argv[3]) if len(sys.argv) > 3 else 0
q = {**cast.CAST[who], 'name': who}; h = q['head']; hd = Head(h['base'](), h.get('feat', {}), h.get('eye', {}), h.get('ops', []), **{k: h[k] for k in ('soft', 'size', 'ezoff', 'chin', 'zoom') if k in h}); R.ELB = .8
rg = R.Rig(**{'neckL': 1.2, **q.get('rig', {}), 'paws': q.get('paws')}); bm = R.BodyMap(hd.raw, rg, q.get('look', {})); p = PT.Portrait(hd, h['spec'], bm); T = G.Tailor(bm, p.P + p.hb)
kw = dict(lady=dict(foot='skin'), nonna=dict(W_=1.04, heel=.34), waitress={}).get(who, {}); an = T.rig.p['ankle']; print('ankle', an, 'world', T.W0['ankleL'][:3, 3])
sh = GU.pump(T, 'L', **kw); sh2 = GU.pump(T, 'R', **kw); leg = GU.stockings(T, an + 4.6, [sh, sh2], 'skin'); parts = [sh, leg]
if lev:
    import shoes as SH; parts = [SH.coarse(T, sh.gauge), leg]
if os.environ.get('RAD'):
    from mathutils import Vector
    for y in np.arange(1.2, 3.61, .3):
        r = []
        for a in (0, 90, 180, -90):
            d = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]); A = T.W0['ankleL'][:3, 3]; hit = T.bvh.ray_cast(Vector(np.array([A[0], y, A[2]]) + d * 1.6), Vector(-d), 1.6); r.append(round(float(np.linalg.norm((np.array(hit[0]) - [A[0], y, A[2]])[[0, 2]])), 2) if hit[0] is not None else None)
        print(round(float(y), 1), 'front, outer, back, inner', r)
print('shoe', len(sh.F), 'coarse', None if not lev else len(parts[0].F))
col = {**{k: v for k, v in WD.MAT.items()}}; colr = {**{k: v[0] for k, v in col.items()}, **{k: v if isinstance(v, int) else v[0] for k, v in q.get('col', {}).items()}}
lin = lambda x: np.array([(((x >> i) & 255) / 255) ** 2.2 for i in (16, 8, 0)])
tr, cc = [], []
for m in parts:
    tr.append(m.V[m.F]); cc.append(np.array([lin(colr.get(G.MATS[int(k)], 0x888888)) for k in m.M]))
tr = np.concatenate(tr); cc = np.concatenate(cc); A = T.W0['ankleL'][:3, 3]; c = np.array([A[0], .9, A[2] + .7]); ims = []
def cam(yaw, pitch, d):
    y, p = np.radians(yaw), np.radians(pitch); f = np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)]); e = c + f * d; r = np.cross([0, 1, 0], f); r /= np.linalg.norm(r); u = np.cross(f, r); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = r, u, f, e; return M
for yaw, pitch in ((0, 14), (40, 14), (90, 8), (140, 14), (180, 14), (-60, 20), (0, 50), (90, 60)):
    M = cam(yaw, pitch, 11); L = M[:3, 3] + M[:3, 0] * -5 + M[:3, 1] * 7; ims.append(rend.draw([(tr, cc[:, None, :], None)], M, 34, 420, 380, ss=2, light=((*(M[:3, 2] * .5 + M[:3, 1] * .75 - M[:3, 0] * .45), .85), (*M[:3, 0], .2)), amb=.3, bg=(.05, .05, .07)))
rows = [np.concatenate(ims[i:i + 4], 1) for i in (0, 4)]; Image.fromarray(np.concatenate(rows, 0)).save(out)
