"""THE GRADE FROM THE PICTURES. Reads frames of the game taken WITHOUT the grade (tools/lab/w/vary.cjs "L.lutK=0") and the pictures that set the style, finds the smallest move that
carries the one's colours onto the other's (sliced optimal transport, in OKLab), and writes it as a small smooth cube of colours into src/engine/luts.js.

  python tools/grade/match.py <name> <pictures,...> <frames,...> [smooth] [strength]        (a venv with numpy, scipy, PIL)
"""
import sys, re, base64, numpy as np
from PIL import Image
from pathlib import Path
import scipy.sparse as sp, scipy.sparse.linalg as spl
HERE = Path(__file__).resolve().parent; OUT = HERE.parents[1] / 'src/engine/luts.js'; N = 17
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]); M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, None); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
lab = lambda c: np.cbrt(np.clip(lin(c) @ M1.T, 0, None)) @ M2.T
rgb = lambda l: srgb((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)

def load(ps, n, ours):
    o = []
    for p in ps:
        a = np.asarray(Image.open(p).convert('RGB').resize((600, 338), Image.BOX), float) / 255; m = np.ones(a.shape[:2], bool)
        if ours: m[:52, :72] = 0; m[:40, 500:] = 0                         # (the counter, the hearts, the pause button)
        o.append(a[m])
    x = np.concatenate(o); return x[np.random.default_rng(1).permutation(len(x))[:n]]

def carry(X, R, rounds=200, step=.35, chroma=2.2):
    """the smallest move of the colours X that gives them the distribution of the colours R"""
    W = np.array([1, chroma, chroma]); y = lab(X) * W; z = lab(R) * W; r = np.random.default_rng(2)
    for _ in range(rounds):
        q, _q = np.linalg.qr(r.normal(size=(3, 3))); a = y @ q; b = z @ q; d = np.empty_like(a)
        for k in range(3): s = np.argsort(a[:, k]); d[s, k] = np.sort(b[:, k]) - a[s, k]
        y = y + (d @ q.T) * step
    return rgb(y / W)

def anchors(n):
    """what must not wander: a flame, a lamp, a white-hot streak stays a warm white; black stays black; a grey fur stays (nearly) grey"""
    r = np.random.default_rng(5); hot = np.stack([r.uniform(.93, 1, n), r.uniform(.72, 1, n), r.uniform(.4, 1, n)], 1); hot[:, 2] = np.minimum(hot[:, 2], hot[:, 1] * .97); w = hot.copy(); w[:, 2] = hot[:, 2] * .94; w[:, 0] = 1
    dark = r.uniform(0, .035, (n // 2, 3)); d = dark * [1, .5, .5]; return np.concatenate([hot, dark]), np.concatenate([w, d])

def feats(x):
    r, g, b = x.T; s = np.sqrt(np.clip(x, 0, 1)); return np.stack([np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, r * b, g * b, s[:, 0], s[:, 1], s[:, 2]], 1)

def cube(X, Y, smooth):
    """a grid of N x N x N colours through the moves: smooth, and where our frames have no such colour it follows a plain quadratic"""
    n = len(X); A = feats(X); lam = np.full(A.shape[1], .002 * n); lam[:4] = 1e-6 * n; C = np.linalg.solve(A.T @ A + np.diag(lam), A.T @ (Y - X))
    g = np.linspace(0, 1, N); B, G, R = np.meshgrid(g, g, g, indexing='ij'); c = np.stack([R, G, B], -1).reshape(-1, 3); base = c + feats(c) @ C       # (blue slowest, as the texture wants it)
    p = np.clip(X, 0, 1) * (N - 1); i = np.minimum(p.astype(int), N - 2); f = p - i; rows, cols, w = [], [], []
    for k in range(8):
        d = np.array([k & 1, k >> 1 & 1, k >> 2 & 1]); j = i + d; rows.append(np.arange(n)); cols.append(j[:, 0] + N * j[:, 1] + N * N * j[:, 2]); w.append(np.prod(np.where(d, f, 1 - f), 1))
    D = sp.csr_matrix((np.concatenate(w), (np.concatenate(rows), np.concatenate(cols))), (n, N ** 3)); I = sp.identity(N); T = sp.diags([1., -2., 1.], [0, 1, 2], (N - 2, N)); L = [sp.kron(sp.kron(I, I), T), sp.kron(sp.kron(I, T), I), sp.kron(sp.kron(T, I), I)]
    H = D.T @ D / n + smooth * sum(l.T @ l for l in L) + 3e-7 * sp.identity(N ** 3); out = np.empty((N ** 3, 3))
    for k in range(3): out[:, k], _ = spl.cg(H, D.T @ (Y[:, k] - (X[:, k] + A @ C[:, k])) / n, rtol=1e-6, maxiter=4000)
    out += base; out[0] = 0                                                  # (black is black: the cinema's bars, the eye's pupil)
    return np.clip(out, 0, 1), D

def apply(im, c):
    a = np.asarray(im.convert('RGB'), float) / 255; x = a.reshape(-1, 3); p = x * (N - 1); i = np.minimum(p.astype(int), N - 2); f = p - i; o = np.zeros_like(x)
    for k in range(8): d = np.array([k & 1, k >> 1 & 1, k >> 2 & 1]); j = i + d; o += c[j[:, 0] + N * j[:, 1] + N * N * j[:, 2]] * np.prod(np.where(d, f, 1 - f), 1)[:, None]
    return Image.fromarray((o.reshape(a.shape) * 255 + .5).astype(np.uint8))

if __name__ == '__main__':
    name, refs, srcs = sys.argv[1], sys.argv[2].split(','), sys.argv[3].split(','); smooth = float(sys.argv[4]) if len(sys.argv) > 4 else 2e-4; k = float(sys.argv[5]) if len(sys.argv) > 5 else 1
    X = load(srcs, 70000, 1); Y = carry(X, load(refs, 70000, 0)); Y = X + (Y - X) * k; ax, ay = anchors(int(len(X) * .05)); X = np.concatenate([X, ax]); Y = np.concatenate([Y, ay]); c, D = cube(X, Y, smooth); print(name, 'mean move %.3f, left over %.3f' % (np.sqrt(((Y - X) ** 2).mean()), np.sqrt(((D @ c - Y) ** 2).mean())))
    t = OUT.read_text() if OUT.exists() else '// The grades, as cubes of 17 x 17 x 17 colours (written by tools/grade/match.py from the pictures that set the style)\n'
    line = "export const %s = '%s';\n" % (name, base64.b64encode((c * 255 + .5).astype(np.uint8).tobytes()).decode()); t = re.sub(r"export const %s = '[^']*';\n" % name, '', t) + line; OUT.write_text(t)
    if len(sys.argv) > 6:
        for i, p in enumerate(srcs): apply(Image.open(p), c).save('%s_%d.png' % (sys.argv[6], i))
