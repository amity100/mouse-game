"""The game's skeleton, and the map that carries a MakeHuman body onto it.

Conventions (src/world/human.js, agreed with the motion side): Y up, facing +Z, the person's left at +X; every limb bone at identity hangs straight
down (-Y); elbows bend with -X, knees with +X; rest pose of the hands: palm to +Z, fingers -Y, the LEFT thumb at +X (away from the body).
The bind pose (bones' own rest rotation 'rot') has the arms out by 0.75 and the elbows bent a little: the cloth hangs best from there.
1 unit = 7 cm; MakeHuman works in decimetres.
"""
import numpy as np
import mh

DM = 1 / 0.7                      # game units per decimetre
ARM, ELB = 0.75, 0.42             # bind pose: arms out (z), elbows bent (-x)


def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def euler(r): return Rx(r[0]) @ Ry(r[1]) @ Rz(r[2])          # three.js order 'XYZ'
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


# ---------------------------------------------------------------------------------------------------------------- the bones
DEF = dict(thigh=5.75, shin=5.55, ankle=0.72, hipx=1.55, hipd=0.5, spine=1.45, chest=3.45, neck=3.62, neckL=1.45, neckz=0.2, headz=0.2, clavx=0.95, off=0.1, shx=3.05, shy=3.0, up=4.35, fore=4.05, hand=1.0, grow=1.0, toez=1.7, toey=0.45, apron=(1.5, 0.6, 1.2), belly=(0, 0.6, 1.9))


PALM = (1.6, .30)                 # the middle of the palm in the hand bone's own space: so far below the wrist, its skin so far in front (human.js: PALM)
def paw(a, z, g):
    """a hand g times as large that still holds things in the same place. a, z: how far a point of it lies below the wrist and in front of the bone"""
    w = smooth(0, PALM[0], a); return a * g - (g - 1) * PALM[0] * w, z * g - (g - 1) * PALM[1] * w


class Rig:
    def __init__(s, size=1.0, **k):
        """size: all lengths times this (the baby's clothes are cut on a dummy twice her size); grow: a big man's hands, without moving the middle of the palm"""
        s.p = p = {n: tuple(x * size for x in v) if isinstance(v, tuple) else v * size for n, v in {**DEF, **k}.items()}; s.size = size; s.given = k; s.HIP = p['hipd'] + p['thigh'] + p['shin'] + p['ankle']; h = p['hand']; hg = h * p['grow']; B = []
        add = lambda n, par, pos, rot=(0, 0, 0): B.append((n, par, tuple(float(x) for x in pos), tuple(float(x) for x in rot)))
        add('hips', None, (0, s.HIP, 0)); add('spine', 'hips', (0, p['spine'], 0)); add('chest', 'spine', (0, p['chest'], 0)); add('neck', 'chest', (0, p['neck'], p['neckz'])); add('head', 'neck', (0, p['neckL'], p['headz'])); add('hairB', 'head', (0, 2.6, -0.9)); add('belly', 'spine', p['belly'])
        for S, k in (('L', 1), ('R', -1)):
            r = (0, 0, ARM * k); e = (-ELB, 0, 0); cx, d = p['clavx'], p['off']; add('clav' + S, 'chest', (cx * k, p['shy'], d))
            add('shH' + S, 'clav' + S, ((p['shx'] - cx) * k, -d, -d), r); add('sh' + S, 'clav' + S, ((p['shx'] - cx) * k, -d, -d), r)
            add('elH' + S, 'sh' + S, (0, -p['up'], 0), e); add('el' + S, 'sh' + S, (0, -p['up'], 0), e)
            add('foA' + S, 'el' + S, (0, -p['fore'] * 0.35, 0)); add('foB' + S, 'el' + S, (0, -p['fore'] * 0.7, 0)); add('hand' + S, 'el' + S, (0, -p['fore'], 0))      # foA, foB: the forearm turns with the hand, a third and two thirds
            a, z = paw(1.42 * h, .02, p['grow']); b, y = paw(.42 * h, .16 * h, p['grow'])
            add('i1' + S, 'hand' + S, (0.42 * hg * k, -a, z), (-0.16, 0, 0)); add('i2' + S, 'i1' + S, (0, -0.72 * hg, 0), (-0.22, 0, 0))
            add('f1' + S, 'hand' + S, (-0.18 * hg * k, -a, z), (-0.2, 0, 0)); add('f2' + S, 'f1' + S, (0, -0.74 * hg, 0), (-0.26, 0, 0))
            add('thumb' + S, 'hand' + S, (0.42 * hg * k, -b, y), (-0.3, 0, 0.62 * k)); add('thumb2' + S, 'thumb' + S, (0, -0.95 * hg, 0), (-0.18, 0, 0))
        for S, k in (('L', 1), ('R', -1)):
            add('hipH' + S, 'hips', (p['hipx'] * k, -p['hipd'], 0)); add('hip' + S, 'hips', (p['hipx'] * k, -p['hipd'], 0)); add('kneeH' + S, 'hip' + S, (0, -p['thigh'], 0)); add('knee' + S, 'hip' + S, (0, -p['thigh'], 0)); add('ankle' + S, 'knee' + S, (0, -p['shin'], 0)); add('toe' + S, 'ankle' + S, (0, -p['toey'], p['toez']))
            add('apron' + S, 'hips', (p['apron'][0] * k, p['apron'][1], p['apron'][2])); add('apronK' + S, 'apron' + S, (0, -(p['thigh'] + p['hipd'] + p['apron'][1]), 0)); add('side' + S, 'hips', (p['hipx'] * k, -p['hipd'], 0))      # side: goes forward with the thigh, hardly back with it (the sides of an apron)
        for n, q in (('jaw', (0, .76, -.1)), ('browL', (.62, 2.45, 1.3)), ('browR', (-.62, 2.45, 1.3)), ('lidUL', (.7, 1.86, .9)), ('lidUR', (-.7, 1.86, .9)), ('lidDL', (.7, 1.86, .9)), ('lidDR', (-.7, 1.86, .9))): add(n, 'head', q)            # kept as nodes for the old code: nothing is skinned to them
        s.bones = B; s.idx = {b[0]: i for i, b in enumerate(B)}; s.names = [b[0] for b in B]

    def world(s, pose=None):
        """bone name -> 4x4; pose: {name: 3x3 local rotation} replaces the bind rotation (as the game does), 'hips.y' lowers the hips"""
        pose = pose or {}; W = {}
        for n, par, pos, rot in s.bones:
            m = np.eye(4); m[:3, :3] = pose[n] if n in pose else euler(rot); m[:3, 3] = pos
            if n == 'hips' and 'hips.y' in pose: m[1, 3] += pose['hips.y']
            W[n] = m if par is None else W[par] @ m
        return W

    def skin(s, V, W, pose):
        """linear blend skinning of bind-pose vertices with weights W (n, bones)"""
        A, B = s.world(), s.world(pose); M = np.stack([B[n] @ np.linalg.inv(A[n]) for n in s.names]); T = np.einsum('vb,bij->vij', W, M); return np.einsum('vij,vj->vi', T[:, :3, :3], V) + T[:, :3, 3]

    def full_pose(s, p):
        """the 33 numbers of the game (radians) -> local rotations, helpers included (mirrors Human.apply)"""
        g = lambda k, d=0.0: p.get(k, d); Q = {}; eul = lambda x, y, z: Ry(y) @ Rx(x) @ Rz(z); yzx = lambda x, y, z: Ry(y) @ Rz(z) @ Rx(x)
        Q['hips'] = eul(g('lean'), g('turn'), g('tilt')); Q['spine'] = eul(g('bend') * .5, g('twist') * .45, g('side') * .5); Q['chest'] = eul(g('bend') * .5, g('twist') * .55, g('side') * .5); Q['neck'] = eul(g('headP') * .35, g('headY') * .35, g('headR') * .35); Q['head'] = eul(g('headP') * .65, g('headY') * .65, g('headR') * .65); Q['hips.y'] = g('y')
        for S, k in (('L', 1), ('R', -1)):
            a = 'a' + S; l = 'l' + S; Q['sh' + S] = yzx(-g(a + 'p'), g(a + 't'), k * g(a + 'a')); Q['el' + S] = Rx(-g(a + 'e')); lift = max(0, g(a + 'a') - .6) + max(0, g(a + 'p') - 1.2) * .5; Q['clav' + S] = Rz(k * lift * .5); roll = g('roll' + S); Q['hand' + S] = Ry(-k * roll) @ Rx(-g('wr' + S)); Q['foA' + S] = Ry(-k * roll / 3); Q['foB' + S] = Ry(-k * roll * 2 / 3)
            gr = g('grip' + S); Q['f1' + S] = Q['i1' + S] = Rx(-(0.16 + gr * 1.15)); Q['f2' + S] = Q['i2' + S] = Rx(-(0.22 + gr * 1.45)); Q['thumb' + S] = Rx(-0.3 - gr * .35) @ Rz(k * (0.55 - gr * .5)); Q['thumb2' + S] = Rx(-(0.2 + gr * .7))
            Q['hip' + S] = yzx(-g(l + 'p'), 0, k * g(l + 's')); Q['knee' + S] = Rx(g(l + 'k')); Q['ankle' + S] = Rx(-g(l + 'a')); th = g(l + 'p'); Q['apron' + S] = Rx(-(max(0, th) * (0.8 + .2 * smooth(.4, 1.0, max(0, th))) + min(0, th) * .3)); th = max(0, th); Q['apronK' + S] = Rx(th * smooth(.5, 1.2, th)); q = g(l + 'p'); Q['side' + S] = yzx(-q * (1 if q > 0 else .3), 0, k * g(l + 's'))
            for j, hb in (('sh', 'shH'), ('el', 'elH'), ('hip', 'hipH'), ('knee', 'kneeH')): Q[hb + S] = half(euler(next(b[3] for b in s.bones if b[0] == j + S)), Q[j + S])
        return Q


def half(A, B):
    """half way from rotation A to rotation B"""
    D = A.T @ B; c = np.clip((np.trace(D) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-6: return A
    ax = np.array([D[2, 1] - D[1, 2], D[0, 2] - D[2, 0], D[1, 0] - D[0, 1]]); ax = ax / max(np.linalg.norm(ax), 1e-9); h = a / 2; K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return A @ (np.eye(3) + np.sin(h) * K + (1 - np.cos(h)) * K @ K)


# ---------------------------------------------------------------------------------------------------------------- MakeHuman -> game
FACE = ('head', 'jaw', 'special', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'temporalis', 'tongue', 'eye')
def group_weights():
    """MakeHuman's 139 bones gathered into the game's limbs: dict of (nv,) arrays, left and right"""
    W = mh.weights(); n = len(mh.base()['v']); G = {}
    def put(k, w): G[k] = G.get(k, np.zeros(n)) + w
    for b, w in W.items():
        S = b[-1] if b[-2:] in ('.L', '.R') else ''; c = b[:-2] if S else b
        if c.startswith(FACE): put('head', w)
        elif c.startswith('neck'): put('neck', w)
        elif c in ('root', 'spine05') or c.startswith('pelvis'): put('hips', w)
        elif c in ('spine04', 'spine03'): put('spine', w)
        elif c in ('spine02', 'spine01') or c.startswith('breast'): put('chest', w)
        elif c.startswith(('clavicle', 'shoulder')): put('clav' + S, w)
        elif c.startswith('upperarm'): put('sh' + S, w)
        elif c.startswith('lowerarm'): put('el' + S, w)
        elif c.startswith(('wrist', 'metacarpal')): put('hand' + S, w)
        elif c.startswith('finger'): f, k = int(c[6]), int(c[8]); put(f'F{f}{k}' + S, w)
        elif c.startswith('upperleg'): put('hip' + S, w)
        elif c.startswith('lowerleg'): put('knee' + S, w)
        elif c.startswith('foot'): put('ankle' + S, w)
        elif c.startswith('toe'): put('toe' + S, w)
        else: put('chest', w)
    return G


def frame(axis, ref):
    """orthonormal columns: axis, ref made perpendicular, their cross"""
    a = nrm(np.asarray(axis, float)); n = np.asarray(ref, float) - a * (a @ np.asarray(ref, float)); n = nrm(n); return np.stack([a, n, np.cross(a, n)], 1)


class BodyMap:
    """carries raw MakeHuman vertices (decimetres) into the bind pose of a Rig.
    look: { torso: [(height 0..1 from hip joint to shoulder joint, width, depth)], arm, fore, wrist, thigh, knee, calf, ank: thickness factors, handK, foot }"""
    def __init__(s, raw, rig, look=None):
        s.rig, s.raw = rig, raw; s.k = k = {**dict(torso=((-.25, 1, 1), (0, 1, 1), (.5, 1, 1), (1, 1, 1)), arm=1, elbow=1, fore=1, wrist=.92, thigh=1, knee=1, calf=1, ank=.95, foot=1, zoff=0.0, yk=()), **(look or {})}
        J, _ = mh.joints(raw); s.J = J; G = s.G = group_weights(); s.W0 = rig.world(); g = lambda b: s.W0[b][:3, 3]; s.sum = sum(G.values())
        j = lambda b: J[b][0]
        hip, sh, nb = j('upperleg01.L'), j('upperarm01.L'), j('neck01'); s.hip, s.sh = hip, sh
        # the trunk: heights through knots, widths and depths by a profile
        yh, ys = hip[1], sh[1]; s.Ky = [yh - 3.0, yh, ys, nb[1], nb[1] + 1.0]; gy = [g('hipL')[1] - 3.0 * DM, g('hipL')[1], g('shL')[1], g('neck')[1] + .1, g('neck')[1] + .1 + DM * 1.25]; s.Gy = gy
        body = raw[:13380]; tw = (G['hips'] + G['spine'] + G['chest'] + G['clavL'] + G['clavR'] + G['neck'])[:13380]; ys_ = np.linspace(yh - .6, nb[1] + .4, 24); s.zy = ys_; zc = []
        for y in ys_:
            m = (np.abs(body[:, 1] - y) < .22) & (tw > .5) & (np.abs(body[:, 0]) < 1.1); z = body[m, 2]; zc.append((z.max() + z.min()) / 2 if m.sum() > 6 else (zc[-1] if zc else 0))
        s.zc = np.convolve(np.pad(zc, 2, 'edge'), np.ones(5) / 5, 'valid')

    def trunk(s, p):
        k = s.k; y = np.interp(p[:, 1], s.Ky, s.Gy); t = (p[:, 1] - s.hip[1]) / (s.sh[1] - s.hip[1]); T = np.array(k['torso'], float); sx = np.interp(t, T[:, 0], T[:, 1]) * DM; sz = np.interp(t, T[:, 0], T[:, 2]) * DM; zc = np.interp(p[:, 1], s.zy, s.zc); up = smooth(.85, 1.2, t)
        o = np.stack([p[:, 0] * sx, y, (p[:, 2] - zc) * sz + 0.2 * up + k['zoff'] * (1 - up)], 1); d = np.zeros_like(o)
        for c, r, mv in k.get('swell', ()):                                                  # a belly, a bull's neck: the trunk pushed out around a point (both sides if it is off the middle)
            for sg in (1, -1) if c[0] else (1,): d += np.asarray(mv, float) * [sg, 1, 1] * (1 - smooth(0, 1, np.linalg.norm((o - np.array(c) * [sg, 1, 1]) / r, axis=1)))[:, None]
        return o + d

    def limb(s, p, O, axis, ref, O2, axis2, ref2, sa, rad):
        """an affine piece: along the bone by sa, across by rad (a number or per vertex)"""
        A = frame(axis, ref); B = frame(axis2, ref2); q = (p - O) @ A; q[:, 0] *= sa; q[:, 1:] *= np.reshape(rad, (-1, 1)) if np.ndim(rad) else rad; return O2 + q @ B.T

    def side(s, p, S):
        """the maps of one side's limbs for all points p: dict limb -> (n,3). Worked out for the left; the right is mirrored by the caller"""
        k, rig, W0, J = s.k, s.rig, s.W0, s.J; j = lambda b: J[b + '.L'][0]; g = lambda b: W0[b + 'L'][:3, 3]; X = lambda b, a: W0[b + 'L'][:3, a]; o = {}
        sh, el, wr = j('upperarm01'), j('lowerarm01'), j('wrist'); ua, fa = nrm(el - sh), nrm(wr - el); n = nrm(np.cross(ua, fa))
        # upper arm: the hinge of the elbow stays the hinge
        L = np.linalg.norm(el - sh); t = np.clip(((p - sh) @ ua) / L, 0, 1); rad = DM * np.interp(t, [0, .35, .75, 1], [k.get('delt', 1), k['arm'], (k['arm'] + k['elbow']) / 2, k['elbow']]); o['sh'] = s.limb(p, sh, ua, n, g('sh'), -X('sh', 1), -X('sh', 0), np.linalg.norm(g('el') - g('sh')) / L, rad)
        # the hand's own frame: fingers f, thumb side th, palm f x th
        f = nrm(j('finger3-1') - wr); th = nrm(j('finger2-1') - j('finger5-1')); th = nrm(th - f * (f @ th)); s.palm = np.cross(f, th)
        # forearm: turned about its own axis bit by bit, until the palm at the wrist faces +Z
        L = np.linalg.norm(wr - el); q = p - el; t = (q @ fa) / L; A = frame(fa, n); B = frame(-X('el', 1), -X('el', 0)); ph = lambda v, M: np.arctan2(v @ M[:, 2], v @ M[:, 1]); a0 = ph(th, A); a1 = ph(X('hand', 0), B); tw = (a1 - a0 + np.pi) % (2 * np.pi) - np.pi; s.twist = tw
        c = q @ A; ang = tw * smooth(0.02, 0.98, t); ca, sa = np.cos(ang), np.sin(ang); c = np.stack([c[:, 0], c[:, 1] * ca - c[:, 2] * sa, c[:, 1] * sa + c[:, 2] * ca], 1); rad = DM * np.interp(np.clip(t, 0, 1), [0, .28, .7, 1], [k['elbow'], k['fore'], (k['fore'] + k['wrist']) / 2, k['wrist']]); c[:, 0] *= np.linalg.norm(g('hand') - g('el')) / L; c[:, 1:] *= rad[:, None]; o['el'] = g('el') + c @ B.T
        hs = rig.p['hand'] * DM * k.get('handK', 1.18); H = np.stack([f, th, np.cross(f, th)], 1); H2 = np.stack([-X('hand', 1), X('hand', 0), X('hand', 2)], 1); hw = k.get('handW', 1.08); gr = rig.p['grow']
        def hm(q_): q = (q_ - wr) @ H * [hs, hs * hw, hs]; a, z = paw(q[:, 0], q[:, 2], gr); return g('hand') + np.stack([a, q[:, 1] * (1 + (gr - 1) * smooth(-.6, .9, q[:, 0])), z], 1) @ H2.T
        o['hand'] = hm(p); s.hm = hm; hs = hs * gr
        # fingers: every piece straightened onto a gentle fan
        K = {}; fan = {2: .05, 3: 0.0, 4: -.06, 5: -.13}
        for i in range(1, 6):
            P = [J[f'finger{i}-{a}.L'][0] for a in (1, 2, 3)] + [J[f'finger{i}-3.L'][1]]; Q0 = hm(np.array(P)); K[i] = (P, Q0)
        s.knuck = {i: K[i][1][0] for i in K}
        for i in range(2, 6):
            P, Q = K[i]; b1, b2 = ('i1', 'i2') if i == 2 else ('f1', 'f2'); base = Q[0]; R0 = W0['handL'][:3, :3]; curl = (0.16, 0.22) if i == 2 else (0.2, 0.26); fk = k.get('fingerL', 1.0) * (1.06 if i == 5 else 1); fw = hs * k.get('fingerW', 1.12); O2 = base; a = 0
            for m in range(3):
                a += (curl[0], curl[1], 0.16)[m]; D = R0 @ Rz(fan[i]) @ Rx(-a); ax = P[m + 1] - P[m]; l = np.linalg.norm(ax); o[f'F{i}{m + 1}'] = s.limb(p, P[m], ax, th, O2, -D[:, 1], D[:, 0], hs * fk, fw * k.get('fingerT', (1, 1, 1))[m]); O2 = O2 - D[:, 1] * l * hs * fk
        P, Q = K[1]; tb = W0['thumbL']; axs = []; O2 = tb[:3, 3]; nail = nrm(np.cross(P[2] - P[1], P[3] - P[2]))
        for m, b in enumerate(('thumb', 'thumb', 'thumb2')):
            D = W0[b + 'L'][:3, :3]; ax = P[m + 1] - P[m]; l = np.linalg.norm(ax); lk = {0: .62, 1: .75, 2: 1.0}[m] * k.get('thumbL', 1.0); bend = nrm(np.cross(P[1] - P[0], P[3] - P[1])); o[f'F1{m + 1}'] = s.limb(p, P[m], ax, bend, O2, -D[:, 1], -D[:, 0], hs * lk, hs * 1.12 * k.get('fingerT', (1, 1, 1))[m]); O2 = O2 - D[:, 1] * l * hs * lk
        # legs
        hp, kn, an = j('upperleg01'), j('lowerleg01'), j('foot'); fw = np.array([0, 0, 1.0]); L = np.linalg.norm(kn - hp); t = np.clip(((p - hp) @ nrm(kn - hp)) / L, -.3, 1); o['hip'] = s.limb(p, hp, kn - hp, fw, g('hip'), np.array([0, -1, 0]), fw, rig.p['thigh'] / L, DM * np.interp(t, [0, .4, 1], [k['thigh'], k['thigh'], k['knee']]))
        L = np.linalg.norm(an - kn); t = np.clip(((p - kn) @ nrm(an - kn)) / L, 0, 1); o['knee'] = s.limb(p, kn, an - kn, fw, g('knee'), np.array([0, -1, 0]), fw, rig.p['shin'] / L, DM * np.interp(t, [0, .3, .85, 1], [k['knee'], k['calf'], k['ank'], k['ank']]))
        ty = j('toe1-1') if 'toe1-1.L' in J else an; fd = nrm((ty - an) * [1, 0, 1]); up = np.array([0, 1.0, 0]); A = np.stack([np.cross(up, fd), up, fd], 1); a = np.radians(8); B = np.stack([[np.cos(a), 0, -np.sin(a)], up, [np.sin(a), 0, np.cos(a)]], 1); fl = s.raw[:13380, 1].min(); fk = k['foot'] * DM; q = (p - an) @ A * [fk, rig.p['ankle'] / max(an[1] - fl, .1), fk]; o['ankle'] = o['toe'] = g('ankle') + q @ B.T
        return o

    def __call__(s, v, headmap=None):
        """all vertices into the bind pose; headmap(v) -> positions for the head (blended over the neck)"""
        G = s.G; out = np.zeros_like(v); tot = np.zeros(len(v)); T = s.trunk(v)
        for g in ('hips', 'spine', 'chest', 'neck', 'clavL', 'clavR'): w = G[g]; out += T * w[:, None]; tot += w
        w = G['head']; out += (T if headmap is None else headmap(v)) * w[:, None]; tot += w
        for S, k in (('L', 1), ('R', -1)):
            m = np.array([k, 1, 1.0]); o = s.side(v * m, S)
            for n, q in o.items():
                w = G.get(n + S); 
                if w is not None: out += q * m * w[:, None]; tot += w
        return out / tot[:, None]

    # ---- skin weights on the game's bones
    def weights(s, V):
        """V: the vertices in bind pose. MakeHuman's own weights, with the half-turn helpers between limb and limb and the forearm's turn laid along it"""
        G, rig = s.G, s.rig; n = len(V); W = np.zeros((n, len(rig.names))); I = rig.idx; put = lambda b, w: W.__setitem__((slice(None), I[b]), W[:, I[b]] + w)
        def split(par, H, ch, wp, wc):                                                       # c: the child's share. Up to half: parent -> helper, then helper -> child
            t = wp + wc; c = np.where(t > 1e-9, wc / np.maximum(t, 1e-9), 0); a = np.where(c < .5, 1 - 2 * c, 0); b = np.where(c < .5, 2 * c, 2 - 2 * c); d = np.where(c < .5, 0, 2 * c - 1); return t * a, t * b, t * d
        for b in ('hips', 'spine', 'chest', 'neck', 'head'): put(b, G[b])
        for S in 'LR':
            # shoulder
            c, u, e = G['clav' + S], G['sh' + S], G['el' + S]; hand = G['hand' + S]; fing = sum(G[k] for k in G if k.startswith('F') and k.endswith(S)); arm = u + e + hand + fing
            # clavicle's share near the joint goes half to the helper
            a, b, d = split(None, None, None, c, u); put('clav' + S, a); sh_h, sh_u = b, d
            put('shH' + S, sh_h)
            # elbow
            a, b, d = split(None, None, None, sh_u, e); put('sh' + S, a); put('elH' + S, b); fo = d
            # the forearm turns with the hand: el -> foA -> foB -> hand along the bone
            M = np.linalg.inv(s.W0['el' + S]); t = -(V @ M[1, :3] + M[1, 3]) / rig.p['fore']; w = fo + hand; tt = np.clip(t, 0, 1) * 3; w0 = np.clip(1 - tt, 0, 1); w1 = np.clip(1 - np.abs(tt - 1), 0, 1); w2 = np.clip(1 - np.abs(tt - 2), 0, 1); w3 = np.clip(tt - 2, 0, 1); hw = smooth(.8, 1.02, t); w3 = np.maximum(w3, hw)
            q = w0 + w1 + w2 + w3; [put(b + S, w * x / q) for b, x in (('el', w0), ('foA', w1), ('foB', w2), ('hand', w3))]
            for i in range(1, 6):
                A = [G[f'F{i}{m}{S}'] for m in (1, 2, 3)]
                if i == 1: put('thumb' + S, A[0] + A[1]); put('thumb2' + S, A[2])
                else: b1, b2 = ('i1', 'i2') if i == 2 else ('f1', 'f2'); put(b1 + S, A[0]); put(b2 + S, A[1] + A[2])
        # legs
        for S in 'LR':
            h, k, a = G['hip' + S], G['knee' + S], G['ankle' + S] + G['toe' + S]; hips = W[:, I['hips']].copy(); side = V[:, 0] * (1 if S == 'L' else -1) > 0; near = np.where(side, hips, 0) * (h > 1e-6)
            x, y, z = split(None, None, None, near, h); W[:, I['hips']] += x - near; put('hipH' + S, y); th = z
            x, y, z = split(None, None, None, th, k); put('hip' + S, x); put('kneeH' + S, y); put('knee' + S, z)
            M = np.linalg.inv(s.W0['ankle' + S]); zz = V @ M[2, :3] + M[2, 3]; t = smooth(rig.p['toez'] - .26 * rig.p['toez'], rig.p['toez'] + .2 * rig.p['toez'], zz); put('ankle' + S, a * (1 - t)); put('toe' + S, a * t)
        return W / np.maximum(W.sum(1, keepdims=True), 1e-9)

    def times(s, k):
        """the same body k times as large, for the tailor: a small child's clothes are cut at a grown-up's size and then shrunk"""
        import copy
        o = copy.copy(s); o.rig = Rig(**{**s.rig.given, 'size': s.rig.size * k}); o.W0 = o.rig.world(); o.knuck = {i: q * k for i, q in s.knuck.items()}; return o
