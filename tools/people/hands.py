"""The hands, sculpted: one smooth body of palm, webs, pads and fingers (a field of distances, melted together), over which a cage is laid - rings of
corners round every finger where it bends, a patch of a few clean planes for the palm. After art/targets/p2 - p5: broad palm, thick fingers that grow
out of it with skin between them, three soft cushions each, round blunt ends, a big ball of the thumb.

Everything is drawn for the LEFT hand at size 1, laid open: x towards the thumb, y up the arm (the wrist is 0, the fingers go down), z in front (the
palm). Every finger has its own three joints (BONES); how far they curl is the game's business (src/world/human.js: curl)."""
import numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes
import tool
from mesh import Mesh, join

FINGERS = 'imrp'                                                             # index, middle, ring, little finger
BONES = ('t1', 't2', 't3') + tuple(f + n for f in FINGERS for n in '123')
#            root (x, y, z)        the three bones        fan    half width
LAY = dict(i=((.665, -1.400, -.02), (.700, .430, .400), .165, .246), m=((.160, -1.470, -.05), (.755, .480, .410), .030, .252),
           r=((-.345, -1.420, -.03), (.715, .455, .400), -.115, .243), p=((-.815, -1.265, .03), (.560, .345, .365), -.275, .212))
THUMB = dict(root=(.42, -.42, .16), L=(.640, .490, .440), dir=(.790, -.560, .250), pad=(-.62, .10, .78), hw=.268)


def nrm(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def euler(R): return (float(np.arctan2(-R[1, 2], R[2, 2])), float(np.arcsin(np.clip(R[0, 2], -1, 1))), float(np.arctan2(-R[0, 1], R[0, 0])))          # three.js order 'XYZ'
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


class Plan:
    """where the joints of somebody's hand are. fat: how thick the fingers, wide: the palm, long: the fingers"""
    def __init__(s, fat=1.0, wide=1.0, long=1.0, plump=False):
        s.fat, s.wide, s.long, s.plump = fat, wide, long, plump; s.f = {}
        for q, (o, L, fan, hw) in LAY.items(): s.f[q] = dict(o=np.array([o[0] * wide, o[1], o[2]]), L=np.array(L) * long, R=Rz(fan * (1.45 if plump else 1)), hw=hw * fat)
        t = THUMB; y = -nrm(t['dir']); z = np.array(t['pad'], float); z = nrm(z - y * (z @ y)); s.f['t'] = dict(o=np.array([t['root'][0] * wide, *t['root'][1:]]), L=np.array(t['L']) * (1, *(np.array([1, 1]) * (.5 + .5 * long))), R=np.stack([np.cross(y, z), y, z], 1), hw=t['hw'] * fat)
    def bones(s):
        """[(name, parent, position in the parent, rest rotation)]"""
        o = []
        for q in ('t', *FINGERS):
            f = s.f[q]; o.append((q + '1', 'hand', f['o'], euler(f['R']))); o += [(q + str(n), q + str(n - 1), np.array([0, -f['L'][n - 2], 0]), (0, 0, 0)) for n in (2, 3)]
        return o


# ---------------------------------------------------------------------------------------------------------------- the sculpture
def cone(p, a, b, ra, rb, flat=1.0):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); q = p - a - h[..., None] * d; q = q * [1, 1, 1 / flat]; return np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * h)
def ball(p, c, r, R=None):
    q = p - np.asarray(c, float); q = q if R is None else q @ R; r = np.asarray(r, float); k = np.linalg.norm(q / r, axis=-1); g = np.linalg.norm(q / (r * r), axis=-1); return k * (k - 1) / np.maximum(g, 1e-6)


#           along the finger: 0 the knuckle, 1 and 2 the joints, 3 the tip      half width | towards the palm | towards the back
PROFILE = np.array([(-.4, .98, .98, .98), (0, 1.02, 1.04, 1.06), (.32, 1.01, 1.07, .98), (.62, 1.0, 1.05, .93), (.88, 1.00, .98, .95), (1, 1.00, .92, .97), (1.14, .99, .95, .94), (1.45, .97, 1.00, .87), (1.82, .955, .95, .85), (2, .95, .915, .85), (2.16, .945, .94, .83), (2.42, .945, .985, .775), (2.7, .90, .93, .70), (3, .84, .84, .62)])
THUMBP = np.array([(-.4, 1.15, 1.10, 1.05), (0, 1.15, 1.15, 1.05), (.45, 1.08, 1.12, 1.00), (.85, 1.0, 1.02, 1.00), (1, .99, .99, 1.00), (1.4, .95, .99, .91), (1.82, .98, .96, .89), (2, 1.00, .925, .89), (2.18, 1.03, .96, .84), (2.42, 1.07, 1.01, .765), (2.7, 1.02, .95, .69), (3, .94, .85, .60)])
PLUMPP = np.array([(-.4, 1.08, 1.08, 1.05), (0, 1.12, 1.14, 1.05), (.5, 1.16, 1.20, 1.02), (.9, 1.04, 1.0, .98), (1, 1.00, .90, .97), (1.12, 1.02, .98, .95), (1.5, 1.02, 1.05, .90), (1.85, .95, .93, .86), (2, .93, .85, .84), (2.5, .88, .90, .74), (3, .74, .74, .60)])


def tube(p, f, prof, pw=2.35, cap=1.42):
    """a finger: its cross section between a circle and a rounded square; its last cushion narrows softly to a round, blunt end (never a ball on a stalk)"""
    q = (p - f['o']) @ f['R']; s = -q[..., 1]; L = f['L']; st = np.concatenate([[0], np.cumsum(L)]); hw = f['hw']; r = cap * hw * prof[-1, 1]; end = st[3] - r
    u = np.interp(np.minimum(s, end), [-.4 * L[0], *st], [-.4, 0, 1, 2, 3]); w, a, b = (np.interp(u, prof[:, 0], prof[:, k]) * hw for k in (1, 2, 3)); z = q[..., 2]; t = np.where(z > 0, a, b); m = (w + t) / 2
    k = (np.abs(q[..., 0] / w) ** pw + np.abs(z / t) ** pw) ** (1 / pw); over = np.maximum(s - end, 0) / r; under = np.maximum(-.35 * L[0] - s, 0) / hw; return (np.sqrt(k * k + over * over + under * under) - 1) * m


class Sculpt:
    def __init__(s, plan, stub=None):
        """stub(angle, y) -> how far the skin of the forearm lies from its middle line at height y (the hand grows out of the arm it belongs to)"""
        s.p, s.stub = plan, stub

    def finger(s, p, q): f = s.p.f[q]; return tube(p, f, PLUMPP if s.p.plump and q != 't' else THUMBP if q == 't' else PROFILE)

    def palm(s, p):
        P, w = s.p, s.p.wide; K = {q: P.f[q]['o'] for q in FINGERS}; fat = P.fat ** .5; d = None; pl = 1.12 if P.plump else 1
        for q, x, r0, r1 in (('i', .34, .30, .262), ('m', .11, .31, .266), ('r', -.13, .31, .258), ('p', -.34, .29, .238)): c = cone(p, (x * w, -.27, -.03), K[q] + [0, .04, 0], r0 * pl, r1 * fat * pl, .96); d = c if d is None else smin(d, c, .34)
        a = np.linspace(0, 1, 4); X = np.array([K[q] for q in FINGERS])
        for i in range(3): d = smin(d, cone(p, X[i] + [0, .07, .115], X[i + 1] + [0, .07, .115], .190 * fat, .190 * fat), .26); d = smin(d, cone(p, X[i] + [0, -.115, .03], X[i + 1] + [0, -.115, .03], .150 * fat, .150 * fat), .20)          # the cushions under the fingers; the webs
        t = P.f['t']; dt = -t['R'][:, 1]; M = t['o'] + dt * t['L'][0]; y = -dt; x = nrm(np.cross(y, [0, 0, 1.0])); B = np.stack([x, y, np.cross(x, y)], 1)
        d = smin(d, ball(p, t['o'] + dt * .34 + [-.10 * w, -.03, .055], (.33 * w * pl, .56, .29 * pl), B), .30)                                            # the ball of the thumb
        d = smin(d, cone(p, (-.40 * w, -.40, .055), (-.70 * w, -1.02, .085), .265 * pl, .22 * pl), .30)                                                      # the heel of the hand
        d = smax(d, -ball(p, (-.02, -1.00, 1.275), (.76 * w, .74, 1.06)), .32)                                                                               # the hollow
        if P.plump: d = smin(d, ball(p, (-.02, -.98, -.10), (.66 * w, .60, .36)), .2)                                                                        # (a small child: a cushion of a back)
        return d

    def arm(s, p):
        if s.stub is None: return np.full(p.shape[:-1], 9.0)
        a = np.arctan2(p[..., 2], p[..., 0]); r = np.hypot(p[..., 0], p[..., 2]); return np.maximum((r - s.stub(a, p[..., 1])) * .95, -(p[..., 1] + .12))

    def base(s, p):
        """everything but the four fingers: the arm's end, the palm, the thumb"""
        d = smin(s.palm(p), s.finger(p, 't'), .22); return d if s.stub is None else np.where(p[..., 1] > .34, s.arm(p), smin(d, s.arm(p), .24 * smooth(.34, .10, p[..., 1]) + 1e-3))

    def one(s, p, q, b=None):
        b = s.base(p) if b is None else b; return b if q == 't' else smin(s.finger(p, q), b, .115)
    def __call__(s, p): b = s.base(p); return np.min([s.one(p, q, b) for q in FINGERS], axis=0)

    def grad(s, p, e=.012, f=None):
        f = f or s; g = np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], -1); return nrm(g)
    def ray(s, o, d, f, far=1.1, n=56):
        """from inside outwards: where the skin is"""
        o, d = np.broadcast_arrays(np.asarray(o, float), np.asarray(d, float)); t = np.linspace(0, far, n); v = f(o[:, None] + d[:, None] * t[None, :, None]); out = v > 0; i = np.where(out.any(1), out.argmax(1), n - 1); i = np.maximum(i, 1); lo, hi = t[i - 1], t[i]
        for _ in range(18): m = (lo + hi) / 2; x = f(o + d * m[:, None]) > 0; hi = np.where(x, m, hi); lo = np.where(x, lo, m)
        return o + d * ((lo + hi) / 2)[:, None]


# ---------------------------------------------------------------------------------------------------------------- the cage
FINE = dict(n=8, rings=(('b', 0), (.5, 0), (1, -.105), (1, 0), (1, .105), (2, -.09), (2, 0), (2, .09), ('t', .52), ('t', .80), ('t', .955)), thumb=(('b', 0), (1.45, 0), (2, -.10), (2, 0), (2, .10), ('t', .50), ('t', .80), ('t', .955)), wrist=12, palm=250, h=.040)
MID = dict(n=6, rings=(('b', 0), (1, -.07), (1, .08), (2, .0), ('t', .74)), thumb=(('b', 0), (2, .0), ('t', .72)), wrist=8, palm=96, h=.055)
FAR = dict(n=4, rings=(('b', 0), (1, 0), ('t', .70)), thumb=(('b', 0), ('t', .70)), wrist=6, palm=36, h=.07)
BEND = .16                                                                  # half the length of skin that turns with a joint


def rims(m):
    """the open edges as rings of corners, in order"""
    E = m.borders(); nx = {}; out = []
    for a, b in E.tolist(): nx.setdefault(a, []).append(b)
    while nx:
        a = next(iter(nx)); l = [a]
        while True:
            b = nx[l[-1]].pop()
            if not nx[l[-1]]: del nx[l[-1]]
            if b == a or b not in nx: break
            l.append(b)
        out.append(np.array(l))
    return out


def starts(plan, S):
    """how far from the knuckle a finger's own rings begin: past the webs, where nothing but the finger itself is left all the way round"""
    o = {}; a = np.arange(16) / 16 * 2 * np.pi
    for q in (*FINGERS, 't'):
        f = plan.f[q]; R = f['R']; e = R[:, 0] * np.cos(a)[:, None] + R[:, 2] * np.sin(a)[:, None]; s = .34 * f['L'][0] if q != 't' else f['L'][0] * .95
        while s < f['L'][0] * (.8 if q != 't' else 1.5):
            x = S.ray(np.broadcast_to(f['o'] - R[:, 1] * s, (16, 3)), e, lambda p: S.one(p, q))
            if (np.abs(S(x)) < .006).all() and np.abs(np.hypot(*((x - f['o']) @ R)[:, [0, 2]].T) - f['hw']).max() < .10: break
            s += .02
        o[q] = float(s + .035)
    return o


def angles(n): return (np.arange(n) + (.5 if n in (4, 6) else 0)) / n * 2 * np.pi


def build(plan, o=FINE, stub=None, top=.40, nails=True, log=False):
    """-> dict(V, F, N: how the skin looks (smooth), W: {bone: weight}, dim, blush, nail: (V, F, N, W)): the left hand at size 1, laid open. top: how far up the arm it reaches"""
    S = Sculpt(plan, stub); n = o['n']; go = starts(plan, S); V, F, own, sv = [], [], [], []; loops = {}; nv = 0; an = angles(n); base = {}
    for q in (*FINGERS, 't'):
        f = plan.f[q]; L = f['L']; st = np.concatenate([[0], np.cumsum(L)]); R = f['R']; g = (lambda p, q=q: S.one(p, q)); rows = []; s0 = go[q]
        for a, d in o['thumb' if q == 't' else 'rings']:
            s_ = s0 if a == 'b' else st[2] + L[2] * d if a == 't' else np.interp(a, [0, 1, 2, 3], st) + d * (plan.long if a != 'b' else 1)
            if a in (.5, 1.45): s_ = (s0 + st[1 if a == .5 else 2] - .105 * plan.long) / 2          # (always between its neighbours: on thick, short fingers the web reaches past the middle of the first bone)
            c = f['o'] - R[:, 1] * s_; e = R[:, 0] * np.cos(an)[:, None] + R[:, 2] * np.sin(an)[:, None]
            if a == 't' and d > .7:                                                              # near the end the rays fan out, or the cap would get no corners
                c = f['o'] - R[:, 1] * (st[2] + L[2] * .50); k = (d - .5) / .5; e = nrm(e * np.cos(k * 1.30) * [1, 1, 1] - R[:, 1] * np.sin(k * 1.30))
            x = S.ray(np.broadcast_to(c, (n, 3)), e, (lambda p, q=q: S.finger(p, q)) if a == 't' or (a != 'b' and a >= 1) else g)
            if d == 0 and a in (1, 2) and q != 't' or (q == 't' and a == 2 and d == 0): k = smooth(.2, -.8, np.sin(an)) * (.15 if n > 6 else .10); x = x + (x - c) * k[:, None]          # (a knuckle stands out a little when the finger is straight: bent, it is round)
            rows.append(x)
        loops[q] = rows[0]; base[q] = s0; tip = S.ray((f['o'] - R[:, 1] * (st[2] + L[2] * .5))[None], -R[:, 1][None], lambda p, q=q: S.finger(p, q))
        X = np.concatenate([*rows, tip]); m = len(rows); T = []
        for i in range(m - 1):
            for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; T += [(a, b, c), (a, c, d)] if np.linalg.norm(X[a] - X[c]) < np.linalg.norm(X[b] - X[d]) else [(a, b, d), (b, c, d)]
        T += [((m - 1) * n + j, (m - 1) * n + (j + 1) % n, m * n) for j in range(n)]; T = np.array(T); t = X[T]; out = np.einsum('ij,ij->', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), t.mean(1) - (f['o'] - R[:, 1] * np.clip(-((t.mean(1) - f['o']) @ R[:, 1]), 0, 9)[:, None])); T = T if out > 0 else T[:, ::-1]
        V.append(X); F.append(T + nv); nv += len(X); own += [q] * len(X)
    # ---- the palm: the sculpture itself, cut off where the fingers' rings begin, thinned out to a few planes that end on their corners
    h = o['h']; lo = np.array([-1.35 * plan.wide, -2.05, -.62]); hi = np.array([1.62 * plan.wide, top + .16, 1.05]); ax = [np.arange(a, b, h) for a, b in zip(lo, hi)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = S(G.reshape(-1, 3)).reshape(G.shape[:3]); P, T, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); P = P + lo
    m = Mesh(P, T); t = m.V[m.F]; c = t.mean(1); m.F = m.F if np.einsum('ij,ij->', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), S.grad(c)) > 0 else m.F[:, ::-1]
    for q in (*FINGERS, 't'):
        f = plan.f[q]; loc = (m.V - f['o']) @ f['R']; sa = -loc[:, 1]; mine = np.argmin([S.finger(m.V, x) for x in (*FINGERS, 't')], 0) == 'imrpt'.index(q); fld = np.where(mine & (sa > base[q] - .5) & (np.hypot(loc[:, 0], loc[:, 2]) < f['hw'] * 2), base[q] - sa, 1.0); fld = m.cut(fld, .18); m.keep(~((fld[m.F] <= 1e-9).all(1)))
    fld = m.cut(top - m.V[:, 1], .18); m.keep(~((fld[m.F] <= 1e-9).all(1)))
    pn = o['wrist']; wa = (np.arange(pn) + .5) / pn * 2 * np.pi; W0 = S.ray(np.tile([0, top, 0], (pn, 1)), np.stack([np.cos(wa), 0 * wa, np.sin(wa)], 1), S, 1.4); loops['w'] = W0
    # the corners of the rings are pinned on the cut edges
    if log: print('loops', [(len(l), {q: int((np.linalg.norm(m.V[l][:, None] - X[None], axis=2).min(0) < .06).sum()) for q, X in loops.items()}) for l in rims(m)])
    E = m.borders(); bv = np.unique(E); lock = np.zeros(len(m.V), np.uint8); pin = {}
    ls = rims(m)
    for q, X in loops.items():
        bv = min(ls, key=lambda l: np.linalg.norm(m.V[l][:, None] - X[None], axis=2).min(0).mean())
        for j, x in enumerate(X):
            d = np.linalg.norm(m.V[bv] - x, axis=1) + 9 * lock[bv]; i = bv[d.argmin()]; m.V[i] = x; lock[i] = 1; pin[int(i)] = (q, j)
    fix = np.zeros(len(m.V), bool); fix[np.concatenate(ls)] = True; m.relax(6, .6, fixed=fix); d = S(m.V); m.V = np.where(fix[:, None], m.V, m.V - S.grad(m.V) * d[:, None])          # (even triangles: the slivers of the cubes would jam the thinning)
    r = tool.decimate(m.V, m.F, [o['palm']], None, np.zeros((len(m.V), 1)), lenw=2e-3, borderw=2.0, lock=lock, loose=True)[0]; Pm = Mesh(r['P'], r['F']); log and print({q: round(float(x), 3) for q, x in go.items()}, 'palm', len(m.F), '->', len(Pm.F), 'border corners', len(np.unique(Pm.borders())), 'pinned', int(lock.sum()))
    locked = {}
    for q, X in loops.items():
        for j, x in enumerate(X): locked[(q, j)] = int(np.linalg.norm(Pm.V - x, axis=1).argmin())
    pinned = set(locked.values())
    if log: inv = {i: k for k, i in locked.items()}; print('before', [''.join(f'{inv[i][0]}{inv[i][1]} ' if i in inv else '. ' for i in l.tolist()) for l in rims(Pm)])
    for _ in range(60):                                                                          # what the edges still have between two corners goes into the nearer one
        E = Pm.borders(); free = [(a, b) for a, b in E.tolist() if (a in pinned) != (b in pinned)]
        if not free: break
        L = [np.linalg.norm(Pm.V[a] - Pm.V[b]) for a, b in free]; a, b = free[int(np.argmin(L))]; a, b = (a, b) if a in pinned else (b, a); Pm.F = np.where(Pm.F == b, a, Pm.F); Pm.F = Pm.F[(Pm.F[:, 0] != Pm.F[:, 1]) & (Pm.F[:, 1] != Pm.F[:, 2]) & (Pm.F[:, 0] != Pm.F[:, 2])]
    if log: inv = {i: k for k, i in locked.items()}; print('after', [''.join(f'{inv[i][0]}{inv[i][1]} ' if i in inv else '. ' for i in l.tolist()) for l in rims(Pm)])
    Pm.M = np.zeros(len(Pm.F), int); X = Pm.V.copy(); free = np.array([i not in pinned for i in range(len(X))])
    for _ in range(3): d = S(X); X = np.where(free[:, None], X - S.grad(X) * d[:, None], X)          # back onto the skin
    # one skin: the patch's corners on a ring ARE the ring's
    start = {}; k = 0
    for q, x in zip((*FINGERS, 't'), V): start[q] = k; k += len(x)
    to = np.arange(len(X)) + nv
    for (q, j), i in locked.items():
        if q != 'w': to[i] = start[q] + j
    V.append(X); F.append(to[Pm.F]); own += ['h'] * len(X); V = np.concatenate(V); F = np.concatenate(F); own = np.array(own); u = np.unique(F); back = np.full(len(V), -1); back[u] = np.arange(len(u)); V, F, own = V[u], back[F], own[u]
    N = np.zeros_like(V)
    for q in (*FINGERS, 't', 'h'):
        i = own == q
        if i.any(): N[i] = S.grad(V[i], f=None if q == 'h' else (lambda p, q=q: S.one(p, q)))
    W, dim, blush = paint(plan, V, N, own); r = dict(V=V, F=F, N=N, W=W, dim=dim, blush=blush, own=own, S=S, loop=back[[to[locked[('w', j)]] for j in range(pn)]])
    if nails: r['nail'] = plates(plan, S); r['line'] = lines(plan, S, V, F, W)
    return r


def paint(plan, V, N, own):
    """which bone moves what, the creases, the blood under the skin"""
    n = len(V); B = {b: np.zeros(n) for b in ('hand', *BONES)}; loc = {}; g = {}; dim = np.zeros(n); bl = np.zeros(n)
    for q in (*FINGERS, 't'):
        f = plan.f[q]; x = (V - f['o']) @ f['R']; s = -x[:, 1]; loc[q] = (x, s); side = np.abs(x[:, 0]) / f['hw']; g[q] = np.where(own == q, 1.0, 0) if q != 't' else 0
        if q != 't': g[q] = np.where(own == q, 1.0, np.where(own == 'h', np.maximum(1.75 - side, 0) ** 2 * (side < 1.75), 0))
    tot = sum(g[q] for q in FINGERS)
    for q in FINGERS:
        x, s = loc[q]; f = plan.f[q]; L = f['L']; st = np.cumsum(L); sh = g[q] / np.maximum(tot, 1e-6); c = .155 * smooth(-.16, .16, x[:, 2]) + .02; k1 = smooth(c - .19, c + .19, s) * sh * np.minimum(1, tot / .05); k2 = smooth(st[0] - BEND, st[0] + BEND, s); k3 = smooth(st[1] - BEND * .85, st[1] + BEND * .85, s)
        B[q + '1'] = k1 * (1 - k2); B[q + '2'] = k1 * k2 * (1 - k3); B[q + '3'] = k1 * k2 * k3
        front = smooth(-.02, .12, x[:, 2]) * (own == q)
        for j, a in ((0, .34), (1, .28)): dim = np.maximum(dim, a * front * smooth(.075, .02, np.abs(s - st[j])))
        dim = np.maximum(dim, .16 * front * smooth(.10, .02, np.abs(s - .47 * L[0]))); bl += (own == q) * (.10 + .30 * smooth(st[1] + .06, st[2], s) + .22 * smooth(.14, .03, np.abs(s - st[0])) * smooth(.0, -.12, x[:, 2]))
    x, s = loc['t']; f = plan.f['t']; L = f['L']; st = np.cumsum(L); r = np.hypot(x[:, 0], x[:, 2]); k = np.where(own == 't', 1.0, np.where(own == 'h', smooth(.72, .30, r) * smooth(-.18, .40, s), 0)); rest = 1 - sum(B[q + n_] for q in FINGERS for n_ in '123'); k = k * np.where(own == 't', 1, np.clip(rest * 1.2, 0, 1)); k2 = smooth(st[0] - .20, st[0] + .16, s); k3 = smooth(st[1] - BEND * .9, st[1] + BEND * .9, s)
    B['t1'] = k * (1 - k2); B['t2'] = k * k2 * (1 - k3); B['t3'] = k * k2 * k3
    for q in FINGERS:
        for n_ in '123': B[q + n_] = B[q + n_] * (1 - k)
    B['hand'] = 1 - sum(B[b] for b in BONES); front = smooth(-.02, .12, x[:, 2]) * (own == 't'); dim = np.maximum(dim, .5 * front * smooth(.08, .02, np.abs(s - st[1]))); bl += (own == 't') * (.10 + .32 * smooth(st[1] + .05, st[2], s))
    h = own == 'h'; bl += h * (.16 * smooth(.0, .2, V[:, 2]) * smooth(-.1, -.5, V[:, 1]) + .16 * smooth(-.1, -.25, V[:, 2]) * smooth(-1.2, -1.42, V[:, 1])); dim += h * .16 * np.exp(-(((V[:, 0] + .02) / .42) ** 2 + ((V[:, 1] + .98) / .36) ** 2)) * smooth(0, .15, V[:, 2])
    return B, np.clip(dim, 0, 1), np.clip(bl, 0, 1)


def plates(plan, S):
    """the nails: small ovals that follow the back of the finger; their edge lies in the skin (dim), only the middle is pale"""
    V, F, N, W, D, k = [], [], [], [], [], 0; ring = [(-.98, .30), (-.72, .06), (0, 0), (.72, .06), (.98, .30), (1.0, .74), (.62, .97), (0, 1.03), (-.62, .97), (-1.0, .74)]; mid = [(-.40, .40), (.40, .40), (.42, .78), (-.42, .78)]
    T0 = [(0, 1, 10), (1, 2, 10), (2, 11, 10), (2, 3, 11), (3, 4, 11), (4, 5, 11), (5, 12, 11), (5, 6, 12), (6, 7, 12), (7, 13, 12), (7, 8, 13), (8, 9, 13), (9, 10, 13), (9, 0, 10), (10, 11, 12), (10, 12, 13)]
    for q in (*FINGERS, 't'):
        f = plan.f[q]; L = f['L']; st = np.concatenate([[0], np.cumsum(L)]); R = f['R']; fn = lambda p, q=q: S.finger(p, q); a0, a1, wd = (.30, .90, .62) if q != 't' else (.26, .88, .70); pts = []
        for x, t in ring + mid:
            s_ = st[2] + L[2] * (a0 + (a1 - a0) * t); an = -np.pi / 2 + x * wd; c = f['o'] - R[:, 1] * min(s_, st[2] + L[2] * .60); d = nrm(R[:, 0] * np.cos(an) + R[:, 2] * np.sin(an) - R[:, 1] * max(0, s_ - (st[2] + L[2] * .60)) / f['hw'] * 1.0); pts.append(S.ray(c[None], d[None], fn)[0])
        P = np.array(pts); G = S.grad(P, f=fn); P = P + G * np.array([.004] * 10 + [.020] * 4)[:, None]; T = np.array(T0); t = P[T]; T = T if np.einsum('ij,ij->', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), G[T].mean(1)) > 0 else T[:, ::-1]; V.append(P); F.append(T + k); N.append(G); W += [q + '3'] * len(P); D += [.55] * 10 + [0] * 4; k += len(P)
    return np.concatenate(V), np.concatenate(F), np.concatenate(N), np.array(W), np.array(D)


def hits(V, F, o, d):
    """where rays from inside leave the hand's own faces -> points (nan where they miss), normals, faces, shares of the three corners"""
    t = V[F]; e1, e2 = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; n = nrm(np.cross(e1, e2)); X, G = np.full((len(o), 3), np.nan), np.zeros((len(o), 3)); at = np.zeros(len(o), int); be = np.zeros((len(o), 3))
    for i, (a, b) in enumerate(zip(o, d)):
        h = np.cross(b, e2); det = (e1 * h).sum(1); ok = np.abs(det) > 1e-9; inv = np.where(ok, 1 / np.where(ok, det, 1), 0); s_ = a - t[:, 0]; u = (s_ * h).sum(1) * inv; q = np.cross(s_, e1); v = (q @ b) * inv; w = (e2 * q).sum(1) * inv; on = ok & (u > -1e-4) & (v > -1e-4) & (u + v < 1 + 1e-4) & (w > 1e-3) & (n @ b > 0)
        if on.any(): j = np.where(on, w, 9).argmin(); X[i] = a + b * w[j]; G[i] = n[j]; at[i] = j; be[i] = (1 - u[j] - v[j], u[j], v[j])
    return X, G, at, be


#        the lines of the palm: across it (thumb's side +), along it (down to the fingers): round the ball of the thumb, the head's line, the heart's line
PALM = [([(.74, -1.12), (.42, -1.10), (.16, -.96), (.00, -.72), (-.06, -.44), (-.04, -.20)], .026), ([(.66, -1.20), (.34, -1.20), (.02, -1.10), (-.30, -.98), (-.58, -.90)], .019), ([(-.86, -1.14), (-.62, -1.19), (-.34, -1.24), (-.02, -1.33), (.26, -1.50)], .022)]


def lines(plan, S, V, F, B):
    """the creases: thin dark lines that taper off, where a finger folds and in the palm (art/targets/p3: they are what makes it a hand and not a glove) -> V, F, normals, {bone: weight}"""
    P, T, N, W, k = [], [], [], {b: [] for b in B}, 0
    def ribbon(c, d, along, w):
        nonlocal k
        X, G, at, be = hits(V, F, c, d); ok = ~np.isnan(X[:, 0])
        if ok.sum() < 3: return
        X, G, w = X[ok], G[ok], w[ok]; al = np.broadcast_to(along, X.shape) if along is not None else None
        if al is None: tn = nrm(np.gradient(X, axis=0)); al = nrm(np.cross(G, tn))
        al = nrm(al - G * (al * G).sum(1, keepdims=True)); X = X + G * .012; m = len(X); P.append(np.concatenate([X - al * w[:, None], X + al * w[:, None]])); N.append(np.concatenate([G, G])); t = []
        for b in B: x = (B[b][F[at[ok]]] * be[ok]).sum(1); W[b].append(np.concatenate([x, x]))
        for i in range(m - 1): t += [(i, i + 1, m + i + 1), (i, m + i + 1, m + i)]
        t = np.array(t); tt = P[-1][t]; t = t if np.einsum('ij,ij->', np.cross(tt[:, 1] - tt[:, 0], tt[:, 2] - tt[:, 0]), N[-1][t].mean(1)) > 0 else t[:, ::-1]; T.append(t + k); k += 2 * m
    fine = .62 if plan.plump else float(np.clip(plan.fat, .62, 1.05)) ** 1.6          # (a child's hand and a lady's have finer ones)
    for q in (*FINGERS, 't'):
        f = plan.f[q]; L = f['L']; st = np.concatenate([[0], np.cumsum(L)]); R = f['R']
        for s_, reach, w in (((st[1], 1.1, .024), (st[2], 1.05, .021)) if plan.plump and q != 't' else ((st[1], 1.25, .024), (st[1] - .085 * plan.long, .72, .013), (st[2], 1.20, .021), (.57 * L[0], 1.0, .019)) if q != 't' else ((st[2], 1.25, .026), (st[2] - .09, .7, .014), (st[1] + .10, 1.0, .019))):
            a = np.linspace(-reach, reach, 7); e = R[:, 0] * np.sin(a)[:, None] + R[:, 2] * np.cos(a)[:, None]; c = f['o'] - R[:, 1] * s_ + R[:, 1] * (.028 * (1 - (a / reach) ** 2))[:, None]; ribbon(c, e, -R[:, 1], w * fine * (1 - np.abs(a / reach) ** 2.6 * .92))
    for pts, w in PALM:
        X = np.array(pts) * [plan.wide, 1]; u = np.linspace(0, len(X) - 1, 4 * len(X) - 3); i = np.clip(np.floor(u).astype(int), 0, len(X) - 2); g = (u - i)[:, None]; at = lambda j: X[np.clip(j, 0, len(X) - 1)]
        Y = .5 * (2 * at(i) + (at(i + 1) - at(i - 1)) * g + (2 * at(i - 1) - 5 * at(i) + 4 * at(i + 1) - at(i + 2)) * g ** 2 + (3 * at(i) - at(i - 1) - 3 * at(i + 1) + at(i + 2)) * g ** 3); v = np.linspace(0, 1, len(Y)); ribbon(np.stack([Y[:, 0], Y[:, 1], 0 * v - .02], 1), np.tile([0., 0, 1], (len(Y), 1)), None, w * fine * np.minimum(1, np.minimum(v * 5 + .12, (1 - v) * 3 + .06)))
    return np.concatenate(P), np.concatenate(T), np.concatenate(N), {b: np.concatenate(x) for b, x in W.items()}


# ---------------------------------------------------------------------------------------------------------------- how a hand is held (the same sums as src/world/human.js: curl)
def curl(c, side=1):
    """the seven numbers of a hand shape (src/world/motion.js: HANDS) and how far the fingers are spread -> a rotation for every joint"""
    k, m, tin, tout, ttip, ik, im = c[:7]; sp = c[7] if len(c) > 7 else 0; o = {}; e = np.clip(1 - abs(k - .45) / .6, 0, 1)
    for q, a, b, fan in (('i', ik, im, .165), ('m', k, m, .03), ('r', k + .07 * e + .02, m + .06 * e, -.115), ('p', k + .16 * e + .05, m * .94 + .08 * e, -.275)):
        d = .64 * b + .04 * np.clip(b * 10, 0, 1); o[q + '1'] = Rz(side * fan * sp) @ Rx(-a); o[q + '2'] = Rx(-b); o[q + '3'] = Rx(-d)
    o['t1'] = Rz(side * tout) @ Rx(-tin) @ Ry(-side * (.55 + .5 * np.clip(tin - .2, 0, .8))); o['t2'] = Rx(-(.12 + .55 * ttip)); o['t3'] = Rx(-(.05 + .85 * ttip)); return o


def posed(plan, h, c):
    """the hand's corners (and how the skin looks there) when it is held so"""
    A, B = {'hand': np.eye(4)}, {'hand': np.eye(4)}; q = curl(c)
    for b, par, pos, rot in plan.bones():
        M = np.eye(4); R0 = Rx(rot[0]) @ Ry(rot[1]) @ Rz(rot[2]); M[:3, :3] = R0; M[:3, 3] = pos; A[b] = A[par] @ M; M = M.copy(); M[:3, :3] = q[b]; B[b] = B[par] @ M
    X = {b: B[b] @ np.linalg.inv(A[b]) for b in A}; V = sum(h['W'][b][:, None] * (h['V'] @ X[b][:3, :3].T + X[b][:3, 3]) for b in X); N = nrm(sum(h['W'][b][:, None] * (h['N'] @ X[b][:3, :3].T) for b in X)); nl = None
    if 'nail' in h: P, F, G, W, _ = h['nail']; nl = (np.stack([X[b][:3, :3] @ p + X[b][:3, 3] for p, b in zip(P, W)]), F, np.stack([X[b][:3, :3] @ g for g, b in zip(G, W)]))
    if 'line' in h: P, F, G, W = h['line']; h['lines'] = (sum(W[b][:, None] * (P @ X[b][:3, :3].T + X[b][:3, 3]) for b in X), F, nrm(sum(W[b][:, None] * (G @ X[b][:3, :3].T) for b in X)))
    return V, N, nl


# ---------------------------------------------------------------------------------------------------------------- on somebody's arms
def forearm(T, n=48, ys=np.linspace(-.2, .8, 11)):
    """the skin of the left forearm round the wrist, measured from the hand bone's axis -> stub(angle, y) for a hand of size 1"""
    H = T.W0['handL']; h = T.rig.p['hand']; a = np.arange(n) / n * 2 * np.pi; R = np.zeros((len(ys), n))
    for i, y in enumerate(ys):
        c = H[:3, 3] + H[:3, 1] * y * h
        for j, x in enumerate(a): d = H[:3, 0] * np.cos(x) + H[:3, 2] * np.sin(x); q = T.bvh.ray_cast(Vector(c), Vector(d), 2.2 * h); R[i, j] = q[3] / h if q[0] is not None else np.nan
        m = np.nanmedian(R[i]); R[i] = np.where(np.isnan(R[i]), m, np.clip(R[i], m * .6, m * 1.5))
    for _ in range(2): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    def stub(x, y):
        u = np.mod(x, 2 * np.pi) / (2 * np.pi) * n; i = np.floor(u).astype(int) % n; f = u - np.floor(u); v = np.clip((y - ys[0]) / (ys[1] - ys[0]), 0, len(ys) - 1.001); k = np.floor(v).astype(int); g = v - k; at = lambda k: R[k, i] * (1 - f) + R[k, (i + 1) % n] * f; return at(k) * (1 - g) + at(k + 1) * g
    return stub


TOP = .42                                                                   # how far up the arm a hand's own skin reaches (inside the arm's, which ends a little lower)


def pair(T, o=FINE, mat='skin', stub=None):
    """both hands of this person, on T's bones"""
    import garments as G
    rg = T.rig; stub = stub or forearm(T); h = build(rg.plan, o, stub, TOP, nails=o is FINE and mat == 'skin'); I = rg.idx; H = T.W0['handL']; W = np.zeros((len(h['V']), len(rg.names)))
    for b, w in h['W'].items(): W[:, I[b + 'L']] = w
    P = rg.lay(h['V'], h['W']['t1'] + h['W']['t2'] + h['W']['t3']) @ H[:3, :3].T + H[:3, 3]; up = np.where((h['own'] == 'h') & (h['V'][:, 1] > -.25))[0]          # near the wrist the skin turns as the arm's does
    A = T.P[:13380]; near = np.where(np.linalg.norm(A - H[:3, 3], axis=1) < 2.2 * rg.p['hand'])[0]
    for i in up: u = smooth(-.25, .02, h['V'][i, 1]); W[i] = W[i] * (1 - u) + u * T.PW[near[np.linalg.norm(A[near] - P[i], axis=1).argmin()]]
    L = Mesh(P, h['F'], G.mat(mat), W=W, dim=h['dim'][:, None], blush=h['blush'][:, None] * (mat == 'skin'), stub=np.zeros((len(P), 1)))
    if 'nail' in h:
        v, f, _, w, dm = h['nail']; Q = rg.lay(v, np.array([x[0] == 't' for x in w], float)) @ H[:3, :3].T + H[:3, 3]; K = np.zeros((len(v), len(rg.names)))
        for i, b in enumerate(w): K[i, I[b + 'L']] = 1
        L = join([L, Mesh(Q, f, G.mat('nail'), W=K, dim=dm[:, None], blush=np.zeros((len(v), 1)), stub=np.zeros((len(v), 1)))])
        v, f, _, w = h['line']; Q = rg.lay(v, w['t1'] + w['t2'] + w['t3']) @ H[:3, :3].T + H[:3, 3]; K = np.zeros((len(v), len(rg.names)))
        for b, x in w.items(): K[:, I[b + 'L']] = x
        L = join([L, Mesh(Q, f, G.mat('crease'), W=K, dim=np.zeros((len(v), 1)), blush=np.zeros((len(v), 1)), stub=np.zeros((len(v), 1)))])
    R = L.copy(); R.V = R.V * [-1, 1, 1]; R.F = R.F[:, ::-1].copy(); to = [I[b[:-1] + {'L': 'R', 'R': 'L'}[b[-1]]] if b[-1] in 'LR' and b[:-1] + {'L': 'R', 'R': 'L'}[b[-1]] in I else i for i, b in enumerate(rg.names)]; R.A['W'] = L.A['W'][:, to]; return join([L, R])


def fit(T, O):
    """takes the scanned hands off whatever skin (or glove) somebody wears and puts the sculpted ones on, at all three levels"""
    import far
    for a in ('gloves', 'arms', 'hands', 'skin'):
        if a not in O.P or (a == 'arms' and 'gloves' in O.P): continue
        at = 2 - (TOP + .22) * T.rig.p['hand'] / T.rig.p['fore']; m = O.P[a]; O.far[a] = m.copy(); m = m.copy(); t = far.along(T, m); m.A['t'] = t[:, None]; m.cut(np.where(t > .3, at - t, 1.0)); t = m.A['t'][:, 0]; on = ~((t[m.F] > at - 1e-4).all(1)); n = O.n[a]; m.keep(on); del m.A['t']; O.P[a] = m; gone = {'arms': (760, 260), 'gloves': (700, 220), 'hands': (n[0], n[1]), 'skin': (700, 250)}[a]
        for i in range(2): n[i] = 0 if a == 'hands' else max(40, min(len(m.F), n[i] - gone[i]))
        st = forearm(T); mat = 'glove' if a == 'gloves' else 'skin'; P = [pair(T, o, mat, st) for o in (FINE, MID, FAR)]; O.add('paws', P[0], None, len(P[1].F), len(P[2].F)); O.mids['paws'] = P[1]; O.far['paws'] = P[2]; return


def sew(T, m, a, h):
    """closes the ring of open skin between the arm's end and the hand: one skin, so that the light runs over the wrist without a step. m: the two pieces (and others) joined; a, h: their corners' places in it"""
    ls = rims(m); new = []; mt = []
    for S in 'LR':
        H = T.W0['hand' + S]; c = H[:3, 3] + H[:3, 1] * TOP * T.rig.p['hand']; best = {}
        for k, (lo, hi) in dict(a=a, h=h).items():
            for l in ls:
                if l.min() >= lo and l.max() < hi and len(l) > 4:
                    d = np.linalg.norm(m.V[l].mean(0) - c)
                    if d < 1.2 * T.rig.p['hand'] and d < best.get(k, (9,))[0]: best[k] = (d, l)
        if len(best) < 2: continue
        A, B = best['a'][1], best['h'][1]; an = lambda l: np.arctan2((m.V[l] - c) @ H[:3, 2], (m.V[l] - c) @ H[:3, 0]); up = lambda x: np.concatenate([[0], np.cumsum(np.mod(np.diff(x) + np.pi, 2 * np.pi) - np.pi)])
        B = B[::-1]; x, y = up(an(A)), up(an(B))
        if x[-1] * y[-1] < 0: continue                                                          # (they should run round the same way once one of them is turned)
        k = np.abs(np.mod(an(B) - an(A)[0] + np.pi, 2 * np.pi) - np.pi).argmin(); B = np.roll(B, -k); sg = np.sign(x[-1]); x = np.concatenate([up(an(A)), [sg * 2 * np.pi]]) * sg; y = np.concatenate([up(an(B)), [sg * 2 * np.pi]]) * sg + (np.mod(an(B)[0] - an(A)[0] + np.pi, 2 * np.pi) - np.pi) * sg; i = j = 0; na, nb = len(A), len(B)
        while i < na or j < nb:
            if j >= nb or (i < na and x[i + 1] + x[i] <= y[j + 1] + y[j]): new.append((A[(i + 1) % na], A[i], B[j % nb])); i += 1          # (an open edge runs the way its face does: the new face takes it backwards)
            else: new.append((B[j], B[(j + 1) % nb], A[i % na])); j += 1
            mt.append(m.M[np.where((m.F == A[0]).any(1))[0][0]])
    if new: m.F = np.concatenate([m.F, np.array(new)]); m.M = np.concatenate([m.M, np.array(mt, m.M.dtype)])
    return m
