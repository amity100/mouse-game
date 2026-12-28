"""A small triangle-mesh container: vertices with any number of extra arrays riding along (morph shapes, skin weights, paint, fields),
faces with a material each. cut() splits triangles along the zero line of a field: hairlines, hems and necklines come out clean."""
import numpy as np


def normals(V, F):
    n = np.zeros_like(V, float); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(n, F[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


RIM = 1024                      # added to the material of a turned-in edge, so that the coarsest models can leave it out (plain())


class Mesh:
    def __init__(s, V, F, M=0, **A):
        """A: per-vertex arrays (n, ...) - interpolated by cut(), kept by everything"""
        s.V = np.asarray(V, float); s.F = np.asarray(F, int).reshape(-1, 3); s.M = np.full(len(s.F), M) if np.ndim(M) == 0 else np.asarray(M).copy(); s.A = {k: np.asarray(a, float) for k, a in A.items()}

    def copy(s): return Mesh(s.V.copy(), s.F.copy(), s.M.copy(), **{k: a.copy() for k, a in s.A.items()})
    @property
    def N(s): return normals(s.V, s.F)

    def used(s):
        """drops vertices no face uses"""
        u = np.unique(s.F); i = np.full(len(s.V), -1); i[u] = np.arange(len(u)); s.V = s.V[u]; s.F = i[s.F]; s.A = {k: a[u] for k, a in s.A.items()}; s.last = u
        if getattr(s, 'mir', None) is not None: m = s.mir[u]; s.mir = np.where(m >= 0, i[m], -1)
        return s

    def keep(s, faces): s.F = s.F[faces]; s.M = s.M[faces]; return s.used()

    def cut(s, f, snap=0.12):
        """splits every triangle that the zero line of the vertex field f crosses. -> the field on the new vertices (0 on the line)"""
        f = np.asarray(f, float).copy(); F = s.F; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); a, b = f[E[:, 0]], f[E[:, 1]]; cr = a * b < 0; t = np.where(cr, a / np.where(cr, a - b, 1), 0); f[E[cr & (t < snap), 0]] = 0; f[E[cr & (t > 1 - snap), 1]] = 0
        new, nv = {}, len(s.V); pa, pb, pt = [], [], []
        def mid(i, j):
            nonlocal nv
            k = (min(i, j), max(i, j))
            if k not in new: t = f[k[0]] / (f[k[0]] - f[k[1]]); new[k] = nv; nv += 1; pa.append(k[0]); pb.append(k[1]); pt.append(t)
            return new[k]
        g = np.sign(f); sg = g[F]; hit = (sg.max(1) > 0) & (sg.min(1) < 0); keepF, keepM = F[~hit], s.M[~hit]; nf, nm = [], []
        for tri, m in zip(F[hit], s.M[hit]):
            q = [int(x) for x in tri]; sq = [g[x] for x in q]
            if 0 in sq:                                        # one corner on the line: two triangles
                while g[q[0]] != 0: q = q[1:] + q[:1]
                p = mid(q[1], q[2]); nf += [(q[0], q[1], p), (q[0], p, q[2])]; nm += [m, m]
            else:                                              # one corner alone on its side: three
                k = next(i for i in range(3) if sq[i] != sq[(i + 1) % 3] and sq[i] != sq[(i + 2) % 3]); q = q[k:] + q[:k]; p, r = mid(q[0], q[1]), mid(q[0], q[2]); nf.append((q[0], p, r)); nm.append(m)
                nf += [(p, q[1], q[2]), (p, q[2], r)]; nm += [m, m]
        if pa:
            pa, pb, pt = np.array(pa), np.array(pb), np.array(pt); mix = lambda x: np.concatenate([x, x[pa] * (1 - pt).reshape((-1,) + (1,) * (x.ndim - 1)) + x[pb] * pt.reshape((-1,) + (1,) * (x.ndim - 1))]); s.V = mix(s.V); s.A = {k: mix(a) for k, a in s.A.items()}; f = np.concatenate([f, np.zeros(len(pa))])
            if getattr(s, 'mir', None) is not None:        # mirrored edges make mirrored vertices
                m = s.mir; add = np.array([new.get((min(m[a], m[b]), max(m[a], m[b])), -1) if m[a] >= 0 and m[b] >= 0 else -1 for a, b in zip(pa, pb)]); s.mir = np.concatenate([m, add])
        s.F = np.concatenate([keepF, np.array(nf, int).reshape(-1, 3)]); s.M = np.concatenate([keepM, np.array(nm, s.M.dtype)]); return f

    def split(s, f, snap=0.12):
        """cut along f = 0 and say which faces are on the plus side"""
        f = s.cut(f, snap); return f[s.F].sum(1) > 0

    def add(s, o):
        """joins another mesh (arrays the other lacks are filled with 0)"""
        n = len(s.V); keys = set(s.A) | set(o.A); fill = lambda m, k, r: m.A[k] if k in m.A else np.zeros((len(m.V),) + r.A[k].shape[1:]); s.A = {k: np.concatenate([fill(s, k, o), fill(o, k, s)]) for k in keys}; s.V = np.concatenate([s.V, o.V]); s.F = np.concatenate([s.F, o.F + n]); s.M = np.concatenate([s.M, o.M]); return s

    def borders(s):
        """directed open edges (a, b), the way their face runs"""
        E = np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]); k = np.sort(E, 1); u, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); return E[c[inv.ravel()] == 1]

    def rim(s, d, which=None, mat=None, n=None, back=0.0):
        """turns the cloth in at its open borders: a strip of width d inwards (against the normal), so that an edge has a thickness. which(loop points) -> bool"""
        n = s.N if n is None else n; E = s.borders()
        if which is not None: E = E[which(s.V[E[:, 0]])]
        if not len(E): return s
        u = np.unique(E); i = {int(v): len(s.V) + k for k, v in enumerate(u)}; V2 = s.V[u] - n[u] * d
        F = np.concatenate([np.array([(b, a, i[int(a)]) for a, b in E]), np.array([(b, i[int(a)], i[int(b)]) for a, b in E])]); fa = {}
        for f, m in zip(s.F, s.M):
            for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): fa[(int(a), int(b))] = m
        m = np.array([fa[(int(a), int(b))] for a, b in E]); s.V = np.concatenate([s.V, V2]); s.A = {k: np.concatenate([a, a[u]]) for k, a in s.A.items()}; s.F = np.concatenate([s.F, F]); s.M = np.concatenate([s.M, (m % RIM) + RIM, (m % RIM) + RIM] if mat is None else [s.M, np.full(len(F), mat + RIM)]); return s

    def plain(s, rims=True):
        """the materials without the mark of the edges; rims=False: without the edges themselves"""
        if not rims and (s.M >= RIM).any(): s = s.copy().keep(s.M < RIM)
        s.M = s.M % RIM; return s

    def relax(s, it=5, lam=.5, w=None, fixed=None):
        E = np.unique(np.sort(np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]), 1), axis=0); deg = np.maximum(np.bincount(E.ravel(), minlength=len(s.V)), 1); w = np.ones(len(s.V)) if w is None else np.asarray(w, float).copy()
        if fixed is not None: w[fixed] = 0
        for _ in range(it):
            a = np.zeros_like(s.V); np.add.at(a, E[:, 0], s.V[E[:, 1]]); np.add.at(a, E[:, 1], s.V[E[:, 0]]); s.V = s.V + (a / deg[:, None] - s.V) * (w * lam)[:, None]
        return s


def join(ms):
    o = ms[0].copy()
    for m in ms[1:]: o.add(m)
    return o


def grid(P, wrap=False, flip=False):
    """a sheet from a grid of points (rows, columns, 3)"""
    r, c = P.shape[:2]; F = []; cc = c if wrap else c - 1
    for i in range(r - 1):
        for j in range(cc): a, b, d, e = i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j; F += [(a, b, d), (a, d, e)] if (i + j) % 2 else [(a, b, e), (b, d, e)]
    F = np.array(F); return P.reshape(-1, 3), F[:, ::-1] if flip else F


def _part(m, e, t):
    """puts a vertex into the open edge e = (a, b) of m, t of the way along: the face behind it becomes two. -> its number"""
    a, b = e; n = len(m.V); i = next(k for k, f in enumerate(m.F) if any(f[j] == a and f[(j + 1) % 3] == b for j in range(3))); c = next(int(x) for x in m.F[i] if x != a and x != b)
    m.V = np.concatenate([m.V, (m.V[a] * (1 - t) + m.V[b] * t)[None]]); m.A = {k: np.concatenate([x, (x[a] * (1 - t) + x[b] * t)[None]]) for k, x in m.A.items()}
    if getattr(m, 'mir', None) is not None: m.mir = np.concatenate([m.mir, [-1]])
    m.F[i] = (a, n, c); m.F = np.concatenate([m.F, [(n, b, c)]]); m.M = np.concatenate([m.M, [m.M[i]]]); return n


def weld(a, b, off, y, mat, far=.30, span=.30, snap=.10, fixed=False):
    """Two pieces of skin that end on the same line (the body's and the head's, at the neck) get the same vertices along it, however coarse each of them is: no slit, no step.
    b lies at off; y: the height of the line; mat: the skin's material. -> pairs (vertex of a, vertex of b). (Where only one of them has an edge, under a collar, nothing happens.) fixed: a stays as it is (somebody else's body), b alone gives way"""
    A, B = (a, np.zeros(3)), (b, np.asarray(off, float)); two = []; mats = {id(a): mat, id(b): mat} if isinstance(mat, (int, np.integer)) else {id(a): mat[0], id(b): mat[1]}
    def rim(m, o):
        skin = Mesh(m.V, m.F[m.M == mats[id(m)]]); E = skin.borders(); Y = m.V[:, 1] + o[1]; return [(int(p), int(q)) for p, q in E if abs(Y[p] - y) < span and abs(Y[q] - y) < span]
    def foot(E, m, o, p):
        """the nearest point of the open edges E to p: (distance, edge, how far along)"""
        if not E: return 9, None, 0
        P = m.V[[e[0] for e in E]] + o; Q = m.V[[e[1] for e in E]] + o; D = Q - P; t = np.clip(((p - P) * D).sum(1) / np.maximum((D * D).sum(1), 1e-12), 0, 1); d = np.linalg.norm(P + D * t[:, None] - p, axis=1); i = int(d.argmin()); return d[i], E[i], t[i]
    for (m, o), (n, r), turn in ((B, A, 1), (A, B, 0)):
        done = {q[turn] for q in two}; mine = sorted({v for e in rim(m, o) for v in e} - done)
        for v in mine:
            E = rim(n, r); d, e, t = foot(E, n, r, m.V[v] + o)
            if d > far: continue
            taken = {q[1 - turn] for q in two}; L = np.linalg.norm(n.V[e[0]] - n.V[e[1]]); w = None
            if t * L < snap or t <= 0: w = e[0]
            elif (1 - t) * L < snap or t >= 1: w = e[1]
            if w is not None and w in taken:                                       # that place is somebody's already
                if t <= 0 or t >= 1: continue
                w = None
            if w is None and turn and fixed:                                       # (a's edge may not be parted: b's corner is laid on it)
                m.V[v] = n.V[e[0]] * (1 - t) + n.V[e[1]] * t + r - o; m.A['W'][v] = n.A['W'][e[0]] * (1 - t) + n.A['W'][e[1]] * t; continue
            if w is None: w = _part(n, e, min(.96, max(.04, t)))
            two.append((w, v) if turn else (v, w))
    if two:
        i, j = np.array(two).T; mid = a.V[i] if fixed else (a.V[i] + b.V[j] + off) / 2; a.V[i] = mid; b.V[j] = mid - off
        for k in ('blush', 'stub'):
            if k in a.A and k in b.A: x = a.A[k][i] if fixed else (a.A[k][i] + b.A[k][j]) / 2; a.A[k][i] = x; b.A[k][j] = x
        if fixed: b.A['W'][j] = a.A['W'][i]
        else: a.A['W'][i] = b.A['W'][j]
    return two
