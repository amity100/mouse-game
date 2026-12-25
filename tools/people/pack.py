"""Writes the people into one file (public/cast.pack), read by src/engine/models.js (class Part).

[u32 length of the json][json {parts: {...}}][padding][streams], all gzipped. A part is a body or a head with its levels of detail.
Everything is stored on shared vertices with one material per face; the loader makes the flat-shaded triangles. Numbers that belong together lie
together (byte planes, differences to the one before), so that gzip finds them small."""
import gzip, json, struct
import numpy as np
from mesh import normals


def order(F, nv):
    """faces along the surface, vertices in the order they are first met: neighbours in space are neighbours in the file"""
    nf = len(F); by = [[] for _ in range(nv)]
    for i, t in enumerate(F.tolist()):
        for v in t: by[v].append(i)
    done = np.zeros(nf, bool); out = []; T = F.tolist(); start = 0
    while len(out) < nf:
        while start < nf and done[start]: start += 1
        st = [start]
        while st:
            f = st.pop()
            if done[f]: continue
            done[f] = True; out.append(f)
            for v in T[f]:
                for g in by[v]:
                    if not done[g]: st.append(g)
    F = F[np.array(out)]; new = np.full(nv, -1); n = 0; keep = []
    for v in F.ravel().tolist():
        if new[v] < 0: new[v] = n; n += 1; keep.append(v)
    return np.array(out), new[F], np.array(keep)


def planes(a):
    """u16 values as low bytes, then high bytes"""
    a = np.asarray(a).astype(np.uint16); return (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
def zig(d): d = d.astype(np.int64); return np.where(d >= 0, d * 2, -d * 2 - 1)


def four(W):
    """the four strongest bones of every vertex, as bytes that add up to 255"""
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = np.maximum(w, 0); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); b = np.round(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); i = np.where(b > 0, i, 0); return i.astype(np.uint8), b.astype(np.uint8)


class Pack:
    def __init__(s): s.blobs, s.off, s.parts = [], 0, {}
    def put(s, b): o = s.off; s.blobs.append(b); s.off += len(b); return o

    def lod(s, m, bones, mats, shapes=(), ao=None):
        """one level: m has A['W'] over `bones`; mats: the names (index = m.M)"""
        fo, F, keep = order(m.F, len(m.V)); V = m.V[keep]; M = m.M[fo]; lo = V.min(0); st = float((V.max(0) - lo).max() / 32000); q = np.round((V - lo) / st).astype(np.int64); d = np.diff(q, axis=0, prepend=np.zeros((1, 3), np.int64)); r = dict(nv=len(V), nf=len(F), lo=[round(float(x), 5) for x in lo], st=st)
        r['p'] = s.put(b''.join(planes(zig(d[:, k])) for k in range(3)))
        hi = 0; code = np.zeros(F.size, np.int64)                                                          # the next new vertex is 0, an old one its distance back
        for k, v in enumerate(F.ravel().tolist()):
            code[k] = hi - v
            if v == hi: hi += 1
        c = code.reshape(-1, 3); r['f'] = s.put(b''.join(planes(c[:, k]) for k in range(3))); r['m'] = s.put(M.astype(np.uint8).tobytes())
        i, w = four(m.A['W'][keep]); r['i'] = s.put(i.T.tobytes()); r['w'] = s.put(w.T.tobytes())
        for k, n in (('a', None), ('b', 'blush'), ('s', 'stub')):
            a = (np.ones(len(V)) if ao is None else ao[keep]) if n is None else m.A[n][keep, 0] if n in m.A else None
            if a is not None and (n is None or a.max() > .02): r[k] = s.put(np.round(np.clip(a, 0, 1) * (63 if n is None else 31)).astype(np.uint8).tobytes())
        if len(shapes):
            S = m.A['S'].reshape(len(m.V), -1, 3)[keep]; r['x'] = []
            for j in range(len(shapes)):
                D = S[:, j]; mx = np.abs(D).max(); u = np.where(np.abs(D).max(1) > max(.004, mx * .008))[0]
                if not len(u): r['x'].append(0); continue
                e = np.round(D[u] / mx * 127).astype(np.int8); r['x'].append([len(u), round(float(mx), 5), s.put(planes(np.diff(u, prepend=0)) + e.T.tobytes())])
        return r

    def part(s, name, bones, mats, lods, shapes=(), aos=None, **extra):
        """bones: [(name, parent, pos, rot[, scale])]; mats: [(name, colour, rough, metal, kind)]; lods: [Mesh, ...] fine to coarse"""
        s.parts[name] = dict(bones=bones, mats=mats, shapes=list(shapes), lods=[s.lod(m, bones, mats, shapes, None if aos is None else aos[k]) for k, m in enumerate(lods)], **extra)

    def bytes(s):
        j = json.dumps(dict(parts=s.parts), separators=(',', ':')).encode(); return struct.pack('<I', len(j)) + j + b'\0' * (-(4 + len(j)) % 4) + b''.join(s.blobs)
    def save(s, path):
        b = s.bytes(); z = gzip.compress(b, 9, mtime=0); open(path, 'wb').write(z); return len(b), len(z)
