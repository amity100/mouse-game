"""Hair, beards, moustaches: sculpted chunks.

Two kinds of hair:
 * GROWN: the skin itself is pushed out and changes its material (scalp, beard, stubble). It costs nothing and moves with every expression;
 * LOCKS: chunky pointed strips laid over the head along paths given as (azimuth, elevation, lift, width, thickness) in degrees and
   head units: azimuth 0 = the face, +90 = the left ear, 180 = the nape; elevation 90 = the crown. The silhouette comes from these.
"""
import numpy as np
import mh
from mathutils import Vector
from head import NB, LM, smooth, nrm, topo
from face import curve, tube

C = np.array([0, 1.75, -0.15])          # the middle of the skull in head space


def dirs(az, el): az, el = np.radians(az), np.radians(el); return np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1)
def polar(p): d = p - C; r = np.linalg.norm(d, axis=-1); return np.degrees(np.arctan2(d[..., 0], d[..., 2])), np.degrees(np.arcsin(np.clip(d[..., 1] / np.maximum(r, 1e-9), -1, 1))), r


_m = {}
def masks():
    """fixed vertex sets of the topology: lips, mouth cavity faces, ears"""
    if _m: return _m
    b = mh.base(); g = b['names'].index('body'); m = b['g'] == g; f = b['f'][m]; ft = b['ft'][m]; par = np.arange(len(b['uv']))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for t in ft:
        r = find(t[0])
        for x in t[1:]: par[find(x)] = r
    root = np.array([find(t[0]) for t in ft]); cav = root[np.where((f == 673).any(1))[0][0]]; _m['cavity'] = root == cav
    e = np.maximum(np.abs(mh.target('ears/l-ear-wing-incr')[:NB]).sum(1), np.abs(mh.target('ears/r-ear-wing-incr')[:NB]).sum(1)); _m['ear'] = _m['earIn'] = e > .02 * e.max(); _m['lobe'] = e > .22 * e.max()      # (the target that folds the ear out moves the ear and nothing else)
    r = b['v'] + mh.dense(mh.macro('male')); _m['ref'] = r[:NB]; _m['refl'] = {k: r[i] for k, i in LM.items()}
    # the red of the lips, drawn: from corner to corner, a bow above, a full curve below. 1 on its outline, more inside, 0 a finger's breadth outside
    v = _m['ref']; o = _m['refl']['stomU']; x, y = np.abs(v[:, 0]) / .236, v[:, 1] - o[1]; line = lambda P: (lambda c: np.interp(x, c[:, 0], c[:, 1], right=-.017))(curve(np.array(P, float), 40)); up = line([(0, .076), (.12, .083), (.27, .094), (.50, .077), (.75, .042), (.92, .006), (1, -.017)]); lo = line([(0, -.108), (.25, -.106), (.50, -.093), (.75, -.066), (.92, -.036), (1, -.017)])
    _m['lipv'] = np.where((x < 1.35) & (v[:, 2] > o[2] - .55) & (np.abs(y) < .3), np.clip(1 + np.minimum(np.minimum(up - y, y - lo), (1.03 - x) * .30) / .034, 0, 3.5), 0)
    return _m


def _offear():
    """how far every vertex is from the ear (a beard goes round it in a curve: a border along whole faces would be a staircase)"""
    M = masks()
    if 'off' not in M: P = M['ref'][M['lobe']]; M['off'] = np.array([np.sqrt(((P - q) ** 2).sum(1).min()) for q in M['ref']])
    return M['off']


def beard_mask(line=((0, .52), (.2, .50), (.34, .45), (.45, .48), (.54, .58), (.59, .74), (.635, 1.0), (.95, 1.08)), under=.30, back=((-.3, .50), (.0, .40), (.30, .40), (.60, .60), (1.1, .60))):
    """0..1 on the skin (NB,), and how deep inside the beard a vertex is (in face heights): below the cheek line, round the lips, down to the throat; back: how far to the rear it goes (z) at each height: under the jaw to the neck, before the ear not behind it"""
    M = masks(); v, L = M['ref'], M['refl']; t = (v[:, 1] - L['menton'][1]) / (L['nasion'][1] - L['menton'][1]); ax = np.abs(v[:, 0]); T = np.interp(ax, [a for a, _ in line], [b for _, b in line]); T = np.maximum(T, 1.05 * smooth(.80, .68, v[:, 2]) * smooth(.40, .52, ax)) if line[-1][1] > .9 else T          # (behind the side of the jaw the head grows narrower again: that is no cheek)
    front = v[:, 2] - np.interp(t, [a for a, _ in back], [b for _, b in back]); d = np.minimum(T - t, front * 0.9); d = np.minimum(d, (t + under + 0.35 * np.clip(v[:, 2] - 0.9, 0, 1)) * 0.9); d = np.minimum(d, (_offear() - .035) * .9); d = np.where(v[:, 2] < 0, -1, d); d = np.minimum(d, (1.0 - M['lipv']) * .30)
    return d


def grow_beard(sk_v, n, d, thick=0.30, chin=0.25, k=9, rough=0.45, edge=0.10, seed=1):
    """displacement (NB,3) that grows the beard out of the skin: thick at the jaw, longest at the chin, grooved like tufts"""
    M = masks(); v, L = M['ref'], M['refl']; t = (v[:, 1] - L['menton'][1]) / (L['nasion'][1] - L['menton'][1]); w = smooth(0, edge, d); a = np.arctan2(v[:, 0], v[:, 2] - 0.55); s = np.abs(((a * k / np.pi + 0.5 * np.sin(t * 7 + seed) * 0.35) % 1) - 0.5) * 2
    low = smooth(.42, -.02, t); mid = np.exp(-(v[:, 0] / .32) ** 2); T = thick * (0.45 + 0.75 * low) * (1 - rough + rough * s) * w
    D = nrm(n + [0, -0.35, 0]) * T[:, None]; D += np.array([0, -1, 0.42]) * (chin * low ** 1.5 * (0.35 + 0.65 * mid) * w * (0.75 + 0.5 * s))[:, None]; return D


def hairline(pts, az):
    """elevation of the hairline at an azimuth; pts for one side (mirrored), 0..180"""
    p = np.array(pts, float); return np.interp(np.abs(az), p[:, 0], p[:, 1])


MEN = ((0, 45), (18, 48), (34, 45), (46, 34), (54, 20), (62, 4), (72, -6), (82, -4), (88, 8), (98, 12), (108, 0), (118, -22), (150, -33), (180, -35))
WOMEN = ((0, 50), (25, 48), (42, 40), (54, 26), (62, 10), (70, 2), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34))


def grow_scalp(v, n, pts=MEN, vol=0.16, edge=14, groove=0.0, k=11, top=0.0, back=0.0):
    """-> (inside (NB,) degrees above the hairline, displacement)"""
    az, el, r = polar(v); d = el - hairline(pts, az); d = np.where(masks()['earIn'], -30, d); w = smooth(0, edge, d); g = 1 - groove + groove * np.abs(((az * k / 360) % 1) - 0.5) * 2
    T = (vol + top * smooth(35, 80, el) + back * smooth(90, 160, np.abs(az)) * smooth(-20, 25, el)) * w * g; return d, n * T[:, None]


class Scalp:
    """the finished skull (skin + grown hair) as the ground on which locks are laid"""
    def __init__(s, bvh): s.bvh = bvh
    def on(s, d, lift=0.0):
        """points over the skull in the directions d"""
        d = np.atleast_2d(d); P = []
        for q, l in zip(d, np.broadcast_to(lift, len(d))):
            p, n, i, dist = s.bvh.ray_cast(Vector(C + q * 9), Vector(-q), 9); r = np.linalg.norm(np.array(p) - C) if p is not None else 1.6; P.append(C + q * (r + l))
        return np.array(P)
    def at(s, az, el, lift=0.0): return s.on(dirs(np.atleast_1d(az), np.atleast_1d(el)), lift)

    def lock(s, pts, w=0.3, t=0.2, n=7, sides=5, tip=0.12, base=0.6, relax=2, belly=0.4, xyz=None):
        """pts rows: az, el, lift [, width factor [, thickness factor]]; the tip runs out thin, the root starts at base width. xyz: more points (absolute) after the last"""
        P = np.array([list(p) + [1, 1][len(p) - 3:] for p in pts], float); c = curve(np.concatenate([dirs(P[:, 0], P[:, 1]), P[:, 2:]], 1), n * 3); X = s.on(nrm(c[:, :3]), c[:, 3])
        for _ in range(relax * 3): X[1:-1] = X[1:-1] * .5 + (X[:-2] + X[2:]) * .25
        if xyz is not None: X = curve(np.concatenate([X[::3], np.array(xyz, float)]), n * 3)
        i = np.linspace(0, len(X) - 1, n).round().astype(int); X = X[i]; u = np.linspace(0, 1, n); shape = np.interp(u, [0, .25 + .2 * belly, .75, 1], [base, 1, .72, tip]); N = nrm(X - C); return tube(X, N, w * c[i, 4] * shape, t * c[i, 5] * np.interp(u, [0, .3, .8, 1], [base, 1, .75, tip]), sides)

    def sweep(s, a, b, n, w=.3, t=.2, lift=.12, hump=.15, wave=0.0, seed=0, pts=7, peak=.5, **k):
        """n locks side by side: from the row a (list of az, el) to the row b, straight over the skull; hump: how high they rise, peak: where"""
        A = nrm(curve(dirs(*np.array(a, float).T), n)); B = nrm(curve(dirs(*np.array(b, float).T), n)); out = []; R = np.random.RandomState(seed)
        for i in range(n):
            u = np.linspace(0, 1, 6); q = nrm(A[i][None] * (1 - u[:, None]) + B[i][None] * u[:, None] + 1e-6); j = R.rand(4) - .5; sd = np.cross(A[i], B[i]); q = nrm(q + sd[None] * (wave * np.sin(u * 5 + i * 2.1))[:, None]); az = np.degrees(np.arctan2(q[:, 0], q[:, 2])); el = np.degrees(np.arcsin(np.clip(q[:, 1], -1, 1)))
            h = np.where(u < peak, np.sin(np.pi / 2 * u / peak), np.cos(np.pi / 2 * (u - peak) / (1 - peak))); out.append(s.lock([(x + j[0] * 4, y + j[1] * 3, lift + hump * hh * (1 + j[2] * .5)) for x, y, hh in zip(az, el, h)], w * (1 + j[3] * .35), t, pts, **k))
        return out


def ball(c, r, nlocks=7, w=.42, t=.22, turn=1.1, axis=(0, 0, 1), seed=3, pts=7, squash=1.0):
    """a bun: a core and thick strands wound over it. c: its middle (head space)"""
    ax = nrm(np.array(axis, float)); x = nrm(np.cross([0, 1, 0.01], ax)); y = np.cross(ax, x); out = []; R = np.random.RandomState(seed)
    for i in range(nlocks):
        a0 = 2 * np.pi * i / nlocks + R.rand() * .3; u = np.linspace(0, 1, pts); th = .35 + u * 1.75; a = a0 + turn * u * 2.0; d = np.sin(th)[:, None] * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y) + np.cos(th)[:, None] * ax; P = np.array(c) + d * r * [1, squash, 1]; sh = np.interp(u, [0, .4, 1], [.45, 1, .55]); out.append(tube(P, d, w * r * sh, t * r * np.interp(u, [0, .4, 1], [.6, 1, .5]), 5))
    # the core
    import bmesh, bpy
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r * .97); v = np.array([q.co[:] for q in bm.verts]) * [1, squash, 1] + c; f = np.array([[q.index for q in g.verts] for g in bm.faces]); bm.free(); return [(v, f), *out]


def join(parts):
    V, F, o = [], [], 0
    for v, f in parts: V.append(v); F.append(np.asarray(f) + o); o += len(v)
    return np.concatenate(V), np.concatenate(F)


def moustache(skin, w=.16, t=.15, span=.62, drop=.10, up=.0, n=7, gap=.03, y=None, sides=5, tip=.15):
    """two tufts from under the nose, where they meet in a point, out over the corners of the mouth (head space); up: the ends curl upwards"""
    h = skin.h; m = h.to_head(h.neutral[LM['uplip']]); s0 = h.to_head(h.neutral[LM['subnasale']]); y0 = (m[1] * .45 + s0[1] * .55) if y is None else y; u = np.linspace(0, 1, n * 3); X = gap + span * u; Y = y0 - drop * u ** 1.6 + up * u ** 3; P, N = [], []
    for x, yy in zip(X, Y):
        q = skin.ray([x, yy, 6], [0, 0, -1], 12); P.append(q[0]); N.append(q[1])
    P, N = np.array(P), np.array(N)
    for _ in range(6): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25
    i = np.linspace(0, len(P) - 1, n).round().astype(int); u = u[i]; return tube(P[i] + N[i] * .02, nrm(N[i] + [0, .12, .3]), w * np.interp(u, [0, .14, .34, .7, 1], [.26, .82, 1, .7, tip]), t * np.interp(u, [0, .14, .34, .7, 1], [.30, .84, 1, .7, tip]), sides)
