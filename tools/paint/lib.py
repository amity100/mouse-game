# Periodic (tileable) picture tools for the painted surfaces: noise, cells, strokes, relief, and a painter's filter.
import numpy as np, cv2
from scipy.spatial import cKDTree

N = 1024
def size(n):
    global N; N = n
def grid():
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; return x, y
def rs(seed): return np.random.default_rng(seed)
def sst(a, b, x): d = np.asarray(b - a, np.float32); t = np.clip((x - a) / np.where(np.abs(d) < 1e-9, 1e-9, d), 0, 1); return t * t * (3 - 2 * t)
def pad(img, p): return np.pad(img, ((p, p), (p, p)) + ((0, 0),) * (img.ndim - 2), mode='wrap')

def noise(seed, fx, fy=None):
    """smooth noise, fx x fy bumps over the tile, about 0..1"""
    fy = fy or fx; g = rs(seed).random((fy, fx)).astype(np.float32); p = 3; g = pad(g, p) if min(fx, fy) >= p else np.tile(g, (2 * (p // fy + 1) + 1, 2 * (p // fx + 1) + 1))[(p // fy + 1) * fy - p:(p // fy + 1) * fy + fy + p, (p // fx + 1) * fx - p:(p // fx + 1) * fx + fx + p]
    x, y = grid(); return np.clip(cv2.remap(g, x * fx + p - 0.5 + 0.5 * 0, y * fy + p - 0.5 + 0.5 * 0, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 1)
def fbm(seed, fx, fy=None, o=5, gain=0.5):
    fy = fy or fx; v = 0; w = 0; k = 1.0
    for i in range(o):
        if fx * 2 ** i > N // 2 or fy * 2 ** i > N // 2: break
        v = v + noise(seed + i * 17, fx * 2 ** i, fy * 2 ** i) * k; w += k; k *= gain
    v = v / w; m, s = v.mean(), v.std(); return np.clip(0.5 + (v - m) / (s * 4.5), 0, 1)
def warp(img, dx, dy):
    """moves a picture by dx, dy (in tiles)"""
    x, y = np.meshgrid(np.arange(N, dtype=np.float32), np.arange(N, dtype=np.float32)); return cv2.remap(img.astype(np.float32), (x + dx * N).astype(np.float32) % N, (y + dy * N).astype(np.float32) % N, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def blur(img, s, sy=None):
    p = int(min(N, 4 * max(s, sy or s) + 2)); return cv2.GaussianBlur(pad(img.astype(np.float32), p), (0, 0), s, sigmaY=sy or s)[p:-p, p:-p]
def norm(v, lo=1, hi=99): a, b = np.percentile(v, [lo, hi]); return np.clip((v - a) / (b - a + 1e-9), 0, 1)

def cells(seed, n, ax=1.0, dx=0, dy=0, relax=1):
    """n irregular polygons (ax > 1: longer along x). returns id, distance to the border (in tiles, across), vector from the cell's middle, F1"""
    r = rs(seed); box = np.array([1.0, ax]); P = r.random((n, 2)) * box
    for _ in range(relax):          # a little order, so that no polygon is a splinter
        t = cKDTree(P, boxsize=box); d, i = t.query(P, k=2); v = P - P[i[:, 1]]; v -= np.round(v / box) * box; P = (P + v * 0.18) % box
    x, y = grid(); Q = np.stack([((x + dx) % 1), ((y + dy) % 1) * ax], -1).reshape(-1, 2) % box
    d, i = cKDTree(P, boxsize=box).query(Q, k=3, workers=4); per = lambda v: v - np.round(v / box) * box
    a, b, c = P[i[:, 0]], P[i[:, 1]], P[i[:, 2]]; ab = np.linalg.norm(per(b - a), axis=1) + 1e-9; ac = np.linalg.norm(per(c - a), axis=1) + 1e-9
    e = np.minimum((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * ab), (d[:, 2] ** 2 - d[:, 0] ** 2) / (2 * ac)); v = per(Q - a)
    S = (N, N); return i[:, 0].reshape(S), e.reshape(S).astype(np.float32), v[:, 0].reshape(S).astype(np.float32), v[:, 1].reshape(S).astype(np.float32), d[:, 0].reshape(S).astype(np.float32)
def facets(seed, n, ax=1.0, dx=0, dy=0, relax=1, amp=1.0):
    """a crumpled sheet: random heights joined by flat triangles (no steps: creases only). returns the height (-.5...5 times amp), and a number per triangle (0..1, twice)"""
    from scipy.spatial import Delaunay
    r = rs(seed); box = np.array([1.0, ax]); P = r.random((n, 2)) * box
    for _ in range(relax): t = cKDTree(P, boxsize=box); d, i = t.query(P, k=2); v = P - P[i[:, 1]]; v -= np.round(v / box) * box; P = (P + v * 0.2) % box
    z = r.random(n) - 0.5; Q = np.concatenate([P + np.array([a, b]) * box for a in (-1, 0, 1) for b in (-1, 0, 1)]); Z = np.tile(z, 9); keep = ((Q > -0.35 * box) & (Q < 1.35 * box)).all(1); Q, Z = Q[keep], Z[keep]; D = Delaunay(Q)
    x, y = grid(); W = np.stack([(x + dx) % 1, ((y + dy) % 1) * ax], -1).reshape(-1, 2).astype(np.float64); s = D.find_simplex(W); T = D.transform[s]; b = np.einsum('ijk,ik->ij', T[:, :2], W - T[:, 2]); b = np.c_[b, 1 - b.sum(1)]; h = (Z[D.simplices[s]] * b).sum(1)
    c = Q[D.simplices].mean(1) / box % 1; k = np.sin(np.round(c[:, 0] * 997) * 12.9898 + np.round(c[:, 1] * 997) * 78.233) * 43758.5453; k = k - np.floor(k); k2 = (k * 7919.17) % 1; S = (N, N)          # (the same triangle on both sides of the seam has the same number)
    return (h.reshape(S) * amp).astype(np.float32), k[s].reshape(S).astype(np.float32), k2[s].reshape(S).astype(np.float32)
def per(idx, n, seed): return rs(seed).random(n).astype(np.float32)[idx]

def paint(rgb, r=5, q=7, soft=0.0, ax=1):
    """the painter's filter (generalized Kuwahara, 8 sectors): small even patches with crisp edges, as a brush leaves them. ax > 1: strokes longer along x"""
    img = rgb if rgb.ndim == 3 else rgb[..., None]; R = int(r * max(1, ax)) + 1; I = pad(img.astype(np.float32), 2 * R); num = 0; den = 0; yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32); xs = xx / ax; rad = np.hypot(xs, yy); ang = np.arctan2(yy, xs); g = I.mean(-1)
    for k in range(8):
        da = (ang - k * np.pi / 4 + np.pi) % (2 * np.pi) - np.pi; w = np.exp(-(rad / (r * 0.6)) ** 2 * 0.5) * np.exp(-(da / 0.42) ** 2 * 0.5) * (rad <= r + 0.5); w /= w.sum(); m = cv2.filter2D(I, -1, w); m = m if m.ndim == 3 else m[..., None]
        v = np.maximum(cv2.filter2D(g * g, -1, w) - cv2.filter2D(g, -1, w) ** 2, 0); a = 1 / (1e-4 + np.sqrt(v)) ** q; a = a / 1e8; num = num + m * a[..., None]; den = den + a
    out = (num / den[..., None])[2 * R:-2 * R, 2 * R:-2 * R]; out = out * (1 - soft) + img * soft; return out if rgb.ndim == 3 else out[..., 0]
def smear(img, ang, L=14):
    """drags the paint along the angle field (brush marks)"""
    out = img.copy(); w = 1.0; cx, cy = np.cos(ang).astype(np.float32), np.sin(ang).astype(np.float32); x0, y0 = np.meshgrid(np.arange(N, dtype=np.float32), np.arange(N, dtype=np.float32))
    for s in (1, -1):
        for t in range(1, L + 1): k = 1 - t / (L + 1); out = out + cv2.remap(img, (x0 + cx * t * s) % N, (y0 + cy * t * s) % N, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP) * k; w += k
    return out / w
def normal(h, k):
    """relief -> slopes. h in units of the tile, k = exaggeration"""
    d = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) * 0.5 * N; nx, ny = -d(h, 1) * k, -d(h, 0) * k; l = np.sqrt(nx * nx + ny * ny + 1); return nx / l, ny / l
def cavity(h, s): """> 0 on ridges, < 0 in hollows"""; v = h - blur(h, s); return v / (np.abs(v).mean() * 3 + 1e-9)
def tint(v, warm): """a grey picture v (1 = as it is) with a warm / cool shift (-1..1) -> rgb multiplier"""; return np.stack([v * (1 + 0.16 * warm), v, v * (1 - 0.2 * warm)], -1)
