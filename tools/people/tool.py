"""python side of meshtool.cpp: decimate(), planes() and ao()"""
import os, subprocess, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))


def _exe():
    src = os.path.join(HERE, 'meshtool.cpp'); d = os.environ.get('PEOPLE_DATA') or os.path.join(HERE, '.data'); exe = os.path.join(d, 'meshtool')
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src): subprocess.run(['g++', '-O3', '-std=c++17', '-pthread', '-o', exe, src], check=True)
    return exe


def _run(cmd, parts):
    with tempfile.TemporaryDirectory() as t:
        i, o = os.path.join(t, 'i'), os.path.join(t, 'o')
        with open(i, 'wb') as f:
            for p in parts: f.write(np.ascontiguousarray(p).tobytes())
        subprocess.run([_exe(), cmd, i, o], check=True); return open(o, 'rb').read()


def decimate(P, F, targets, mat=None, attr=None, imp=None, shapes=(), weights=(), mirror=None, lock=None, lenw=2e-4, borderw=1.0, loose=False):
    """P (nv,3), F (nf,3), targets [faces, ...] falling. shapes: more positions (nv,3) of the same vertices with their weights.
    -> list of dict(P, shapes (ns,nv,3), attr, F, mat, orig)"""
    nv, nf = len(P), len(F); S = np.stack([P, *shapes]).astype(np.float32); na = 0 if attr is None else attr.shape[1]; w = np.array([1.0, *weights], np.float32)
    b = _run('decimate', [np.array([nv, nf, len(S), na, len(targets), mirror is not None, loose, 0], np.int32), np.array([lenw, borderw], np.float32), np.array(targets, np.int32), w, S,
                          np.zeros(0, np.float32) if attr is None else attr.astype(np.float32), (np.ones(nv) if imp is None else imp).astype(np.float32), F.astype(np.int32), (np.zeros(nf) if mat is None else mat).astype(np.int32),
                          (np.full(nv, -1) if mirror is None else mirror).astype(np.int32), (np.zeros(nv) if lock is None else lock).astype(np.uint8)])
    out, o = [], 0
    def take(n, t, sh): nonlocal o; a = np.frombuffer(b, t, n, o).reshape(sh); o += n * 4; return a.copy()
    for _ in targets:
        n, m = np.frombuffer(b, np.int32, 2, o); o += 8; s = take(len(S) * n * 3, np.float32, (len(S), n, 3)); a = take(n * na, np.float32, (n, na)); f = take(m * 3, np.int32, (m, 3)); mm = take(m, np.int32, (m,)); g = take(n, np.int32, (n,))
        out.append(dict(P=s[0], shapes=s[1:], attr=a, F=f, mat=mm, orig=g))
    return out


def planes(V, F, k, mat=None, it=16, together=.05, stiff=.015, most=.22):
    """the surface laid into k flat patches that meet in sharp folds. together: how much a patch wants to stay compact; most: how far a corner may move -> new corners, the patch of every face"""
    b = _run('planes', [np.array([len(V), len(F), k, it], np.int32), np.array([together, stiff, most], np.float32), V.astype(np.float32), F.astype(np.int32), (np.zeros(len(F)) if mat is None else mat).astype(np.int32)]); n = len(V) * 3
    return np.frombuffer(b, np.float32, n).reshape(-1, 3).astype(float).copy(), np.frombuffer(b, np.int32, len(F), n * 4).copy()


def ao(P, N, V, F, rays=96, far=2.5, eps=0.02):
    """how open the sky is over each point (0..1), against the triangles V, F"""
    return np.frombuffer(_run('ao', [np.array([len(P), len(V), len(F), rays], np.int32), np.array([far, eps], np.float32), np.concatenate([P, N], 1).astype(np.float32), V.astype(np.float32), F.astype(np.int32)]), np.float32).copy()


def normals(V, F):
    n = np.zeros_like(V, float); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(n, F[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
