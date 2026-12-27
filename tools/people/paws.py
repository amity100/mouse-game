"""The hands: not cut from a scanned body but drawn, the way the painted pictures do it (art/targets/p3, p5: the chef's open hand):
thick fingers, each of three cushions with a crisp crease between them, blunt at the end; a broad palm with the ball of the thumb and
the heel of the hand, a hollow in the middle; four knuckles on the back; small nails. They hang on the same bones as before and hold
things in the same place (rig.PALM). Everything is drawn for a hand of size 1, the left one: x to the thumb, a = how far below the
wrist, z = in front (the palm)."""
import numpy as np
from mathutils import Vector
import garments as G, far
from mesh import Mesh, join
from rig import paw, smooth

ANG = np.radians([0, 42, 76, 106, 140, 180, 220, 256, 286, 320])          # ten corners round the wrist and the palm: thumb side, front, little finger's side, back
#        a     wl   wr   zf   zb   ball  heel   (half widths to the little finger and to the thumb, front, back, ball of the thumb, heel of the hand)
PALMS = [(.36, .66, .64, .30, .33, .17, .08), (.78, .84, .76, .26, .34, .20, .12), (1.10, .92, .82, .25, .32, .06, .08), (1.36, .93, .86, .27, .33, .02, .05), (1.55, .84, .78, .20, .22, 0, 0)]
FINGER = dict(                    # bone, x and a of the root, the three cushions, half width, half thickness, fan (radians, + to the thumb), curl of the last cushion
    i=('i', .62, 1.40, (.70, .43, .37), .238, .228, .10, .20), m=('f', .145, 1.46, (.74, .48, .38), .248, .236, .015, .22), r=('f', -.335, 1.41, (.73, .45, .37), .240, .226, -.075, .24), l=('f', -.765, 1.27, (.74, .34, .32), .208, .198, -.185, .26))
SIX = np.array([(1, .06), (.56, 1), (-.56, 1), (-1, .06), (-.60, -.94), (.60, -.94)])
EIGHT = np.array([(.95, .40), (.42, .95), (-.42, .95), (-.95, .40), (-.95, -.38), (-.42, -.92), (.42, -.92), (.95, -.38)])          # (a small child's fingers: rounder)
BOX = np.array([(.94, .82), (-.94, .82), (-.94, -.84), (.94, -.84)])


def loft(rows, tip=None):
    """rings of the same number of points -> an open tube, closed at its end by a point (or flat)"""
    n = len(rows[0]); V = np.concatenate(rows); F = []
    for i in range(len(rows) - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; F += [(a, b, c), (a, c, d)] if (i + j) % 2 else [(a, b, d), (b, c, d)]
    o = (len(rows) - 1) * n
    if tip is None: F += [(o, o + j, o + j + 1) for j in range(1, n - 1)]
    else: V = np.concatenate([V, [tip]]); F += [(o + j, o + (j + 1) % n, len(V) - 1) for j in range(n)]
    F = np.array(F); t = V[F]; v = np.einsum('ij,ij->', np.cross(t[:, 0] - V.mean(0), t[:, 1] - V.mean(0)), t[:, 2] - V.mean(0)); return V, F if v > 0 else F[:, ::-1]


def hand(T, S, fine=True, fat=1.0, wide=1.0, long=1.0, nails=True, plump=False):
    """one hand on T's bones. fat: how thick the fingers are, wide: the palm, long: the fingers; plump: a small child's - fingers thick at the root and thin at
    their round tips, spread, one deep fold in each, a cushion of a back"""
    k = 1 if S == 'L' else -1; p = T.rig.p; h, g = p['hand'], p['grow']; hg = h * g; W0 = T.W0; out = []; w = lambda **q: T.w(**{b + S: x for b, x in q.items()})
    def put(bone, q): q = np.asarray(q, float) * [k, 1, 1]; H = W0[bone + S]; return q @ H[:3, :3].T + H[:3, 3]
    def add(rows, tip, W, dim, blush, mat='skin'):
        V, F = loft(rows, tip); n = len(rows[0]); ex = lambda a: (lambda e: np.concatenate([e, [e[-n:].mean()]])[:len(V), None])(np.concatenate([np.broadcast_to(np.asarray(x, float), (n,)) for x in a]))
        out.append(Mesh(V, F, G.mat(mat), W=np.concatenate([np.concatenate([np.tile(x, (n, 1)) if np.ndim(x) == 1 else x for x in W]), [W[-1] if np.ndim(W[-1]) == 1 else W[-1].mean(0)]])[:len(V)], dim=ex(dim), blush=ex(blush), stub=np.zeros((len(V), 1))))
    # ---- the palm: two rings taken from the wrist itself, then drawn
    H = W0['hand' + S]; X, Y, Z = H[:3, 0] * k, H[:3, 1], H[:3, 2]; el = W0['el' + S][:3, 3]; wr = H[:3, 3]; ax = (wr - el) / np.linalg.norm(wr - el); rows, W, dim, bl = [], [], [], []; tree = T.bvh; sel = ANG if fine else ANG[[0, 1, 4, 5, 6, 9]]
    for t, m in ((-.42, .95), (-.06, 1.04)):
        c = wr + ax * t * h; r = []
        for a in sel: d = X * np.cos(a) + Z * np.sin(a); d = d - ax * (d @ ax); d /= np.linalg.norm(d); q = tree.ray_cast(Vector(c), Vector(d), 3.0 * hg); r.append(q[3] if q[0] is not None else .45 * hg)
        r = np.array(r); r = np.minimum(r, np.median(r) * 1.5); P = np.stack([c + (X * np.cos(a) + Z * np.sin(a)) * x * m for a, x in zip(sel, r)]); rows.append(P); I = [np.linalg.norm(T.P[:13380] - q, axis=1).argmin() for q in P]; W.append(T.PW[I]); dim.append(0); bl.append(0)
    for i, (a, wl, wr_, zf, zb, ball, heel) in enumerate(PALMS if fine else PALMS[1:2] + PALMS[3:]):
        c = np.array([(wr_, .02), (wr_ * .76, zf * .80 + ball), (wr_ * .22, zf * .84 + ball * .35), (-wl * .30, zf * .82), (-wl * .78, zf * .78 + heel), (-wl, .0), (-wl * .74, -zb * .84), (-wl * .26, -zb), (wr_ * .28, -zb * 1.02), (wr_ * .78, -zb * .88)]); c = c if fine else c[[0, 1, 4, 5, 6, 9]]
        x, z = c[:, 0] * wide, c[:, 1]; y = a - .17 * smooth(.15, .95, -x) * smooth(.6, 1.4, a) * a / 1.4; a2, z2 = paw(y * h, z * h, g); rows.append(put('hand', np.stack([x * h * (1 + (g - 1) * smooth(-.6, .9, y * h)), -a2, z2], 1))); W.append(w(hand=1.0)); hollow = np.array([0, .1, .55, .55, .1, 0, 0, 0, 0, 0]) * (.4 if i in (0, 4) else 1); dim.append(hollow if fine else 0); bl.append(np.array([.1, .2, .25, .25, .2, .1, .35, .35, .35, .35]) * (i >= 2) if fine else .1)
    a2, z2 = paw(1.62 * h, .0, g); add(rows, put('hand', [(-.06 * hg, -a2, z2)])[0] if fine else None, W, dim, bl)
    # ---- the fingers
    sec = EIGHT if fine and plump else SIX if fine else BOX
    def finger(b1, b2, root, piv, L, hw, ht, fan, curl, prof):
        """prof: (which cushion's length to add up, s offset, width, thickness, shade)"""
        d, e = np.array([np.sin(fan), -np.cos(fan), 0]), np.array([np.cos(fan), np.sin(fan), 0]); f = np.array([0, 0, 1.0]); st = np.concatenate([[0], np.cumsum(L)]); R, WW, D, B = [], [], [], []; ca, sa = np.cos(-curl), np.sin(-curl); hinge = root + d * st[min(2, len(L) - 1)]
        def at(s, u, v, one):
            q = root + d * s + np.outer(u, e) + np.outer(v, f)
            if one: return put(b1, q * hg)
            if s > st[min(2, len(L) - 1)] and len(L) > 2: q = q - hinge; q = np.stack([q[:, 0], q[:, 1] * ca - q[:, 2] * sa, q[:, 1] * sa + q[:, 2] * ca], 1) + hinge
            return put(b2, (q - piv) * hg)
        for s, kw, kt, dz, sh, b in prof(st):
            u, v = sec[:, 0] * hw * kw * fat, sec[:, 1] * ht * kt * fat + dz; j = st[1]
            if abs(s - j) < .035: R.append((at(s, u, v, True) + at(s, u, v, False)) / 2); WW.append(w(**{b1: .5, b2: .5}))
            elif s < j: R.append(at(s, u, v, True)); WW.append(w(**({b1: 1.0} if s > .05 else {b1: .5, 'hand': .5})))
            else: R.append(at(s, u, v, False)); WW.append(w(**{b2: 1.0}))
            D.append(sh); B.append(b)
        end = at(st[-1] + .015, np.array([0.0]), np.array([-.02]), False)[0]; add(R, end if fine else None, WW, D, B)
        if fine and nails:                                                                    # a nail: a small plate on the back of the last cushion
            l = L[-1]; m = st[-2]; q = [(m + l * .42, .36, -.86), (m + l * .42, -.36, -.86), (m + l * .80, -.29, -.71), (m + l * .80, .29, -.71)] if plump else [(m + l * .46, .50, -.985), (m + l * .46, -.50, -.985), (m + l * .92, -.40, -.76), (m + l * .92, .40, -.76)]; V = np.concatenate([at(s, np.array([x * hw * fat]), np.array([y * ht * fat - .012]), False) for s, x, y in q]); F = np.array([(0, 1, 2), (0, 2, 3)]); n = np.cross(V[1] - V[0], V[2] - V[0]); back = -W0[b2 + S][:3, 2]; F = F if n @ back > 0 else F[:, ::-1]; out.append(Mesh(V, F, G.mat('nail'), W=np.tile(w(**{b2: 1.0}), (4, 1)), dim=np.zeros((4, 1)), blush=np.zeros((4, 1)), stub=np.zeros((4, 1))))
    cush = (lambda st: [(-.24, .96, .92, 0, 0, 0), (.10, 1.0, 1.0, .0, 0, .1), (st[1] - .075, 1.05, 1.05, .012, 0, .15), (st[1], .88, .84, -.006, .7, .4), (st[1] + .075, 1.02, 1.0, .010, 0, .15), (st[2] - .06, 1.0, 1.0, .012, 0, .1), (st[2], .85, .81, -.006, .7, .4), (st[2] + .06, .96, .94, .008, 0, .15), (st[2] + (st[3] - st[2]) * .60, .99, .98, .012, 0, .3), (st[2] + (st[3] - st[2]) * .92, .70, .66, -.012, 0, .45)]) if fine else (lambda st: [(-.2, .96, .94, 0, 0, 0), (st[1], .99, .96, 0, .15, .2), (st[2], .95, .92, 0, .15, .2), (st[3] - .02, .80, .74, 0, 0, .4)])
    if plump and fine: cush = lambda st: [(-.24, 1.0, .98, 0, 0, 0), (.06, 1.13, 1.14, .01, 0, .1), (st[1] * .55, 1.16, 1.18, .015, 0, .12), (st[1] - .075, 1.05, 1.04, .01, 0, .2), (st[1], .92, .87, -.004, .55, .45), (st[1] + .075, 1.02, 1.0, .01, 0, .2), ((st[1] + st[2]) / 2, 1.04, 1.03, .012, 0, .12), (st[2] + .01, .93, .91, .004, .2, .3),
                                          (st[2] + (st[3] - st[2]) * .42, .92, .92, .01, 0, .32), (st[2] + (st[3] - st[2]) * .78, .77, .76, -.004, 0, .42), (st[2] + (st[3] - st[2]) * 1.02, .46, .44, -.014, 0, .5)]
    for q, (b, x, a, L, hw, ht, fan, curl) in FINGER.items():
        bx, pv = (.42, .72) if b == 'i' else (-.18, .74); L = tuple(l * long for l in L); finger(b + '1', b + '2', np.array([x * wide - bx, -(a - 1.42), -.02]), np.array([0, -pv, 0]), L, hw, ht, fan * (1.7 if plump else 1), curl, cush)
    th = (lambda st: [(-.34, 1.10, 1.05, .02, 0, 0), (.12, 1.32, 1.28, .03, 0, .1), (.55, 1.18, 1.16, .02, 0, .1), (st[1] - .08, 1.05, 1.05, .01, 0, .15), (st[1], .88, .84, 0, .7, .4), (st[1] + .08, 1.04, 1.0, .01, 0, .15), (st[1] + (st[2] - st[1]) * .56, 1.08, .94, .01, 0, .3), (st[1] + (st[2] - st[1]) * .92, .74, .62, -.012, 0, .45)]) if fine else (lambda st: [(-.3, 1.10, 1.05, 0, 0, 0), (.5, 1.14, 1.10, 0, 0, .1), (st[1], .98, .94, 0, .15, .2), (st[2] - .02, .80, .70, 0, 0, .4)])
    if plump and fine: th = lambda st: [(-.34, 1.10, 1.05, .02, 0, 0), (.12, 1.34, 1.30, .03, 0, .1), (.55, 1.24, 1.22, .02, 0, .1), (st[1] - .08, 1.08, 1.06, .01, 0, .2), (st[1], .94, .90, 0, .55, .45), (st[1] + .08, 1.04, 1.02, .01, 0, .2), (st[1] + (st[2] - st[1]) * .45, 1.02, .96, .01, 0, .3), (st[1] + (st[2] - st[1]) * .78, .84, .76, -.006, 0, .42), (st[1] + (st[2] - st[1]) * 1.0, .50, .44, -.016, 0, .5)]
    finger('thumb', 'thumb2', np.array([0, 0, 0.0]), np.array([0, -.95, 0]), (.95, .62 * long), .272, .250, 0.0, 0.0, th)
    return join(out)


def fit(T, O, fat=1.0, wide=1.0, long=1.0, at=1.95, plump=False):
    """takes the scanned hands off whatever skin somebody wears and puts the drawn ones on"""
    if 'gloves' in O.P: return
    for a in ('arms', 'hands', 'skin'):
        if a not in O.P: continue
        m = O.P[a]; O.far[a] = m.copy(); m = m.copy(); t = far.along(T, m); m.A['t'] = t[:, None]; m.cut(np.where(t > .3, at - t, 1.0)); t = m.A['t'][:, 0]; on = ~((t[m.F] > at - 1e-4).all(1)); n = O.n[a]; full = max(1, len(m.F)); m.keep(on); del m.A['t']; O.P[a] = m
        gone = {'arms': (760, 260), 'hands': (n[0], n[1]), 'skin': (700, 250)}[a]
        for i in range(2): n[i] = 0 if a == 'hands' else max(40, min(len(m.F), n[i] - gone[i]))
        P = [join([hand(T, S, f, fat, wide, long, plump=plump) for S in 'LR']) for f in (True, False)]; O.add('paws', P[0], None, len(P[1].F), 0); O.mids['paws'] = P[1]; return
