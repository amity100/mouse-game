# draw.py <in.json> <out.png> [near|far]: the posed rat from front, three quarters, side and back; one lamp; flat facets
import json, sys, numpy as np
from numba import njit
from PIL import Image
J = json.load(open(sys.argv[1])); M = J[sys.argv[3] if len(sys.argv) > 3 else 'near']; q = np.array(M['q']).reshape(-1, 3); ix = np.array(M['ix']).reshape(-1, 3); col = np.array(M['col']).reshape(-1, 3); fur = np.array(M['fur'])
if q.max() > 100: raise SystemExit('scale?')
keep = ~((fur[ix] > .88).all(1)); ix = ix[keep]
@njit
def ras(P, F, C, W, H, img, zb):
    for t in range(len(F)):
        a, b, c = P[F[t, 0]], P[F[t, 1]], P[F[t, 2]]; ar = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(ar) < 1e-9: continue
        x0 = max(0, int(min(a[0], b[0], c[0]))); x1 = min(W-1, int(max(a[0], b[0], c[0]))+1); y0 = max(0, int(min(a[1], b[1], c[1]))); y1 = min(H-1, int(max(a[1], b[1], c[1]))+1)
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                px, py = x+.5, y+.5; w0 = ((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/ar; w1 = ((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/ar; w2 = 1-w0-w1
                if w0 < 0 or w1 < 0 or w2 < 0: continue
                z = w0*a[2]+w1*b[2]+w2*c[2]
                if z > zb[y, x]: zb[y, x] = z; img[y, x] = C[t]
def view(yaw, pitch, dist=4.2, tgt=(0, .62, .05), fov=22, W=520, H=640):
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch); f = -np.array([sy*cp, sp, cy*cp]); eye = np.array(tgt)-f*dist; r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    d = q-eye; x, y, z = d@r, d@u, d@f; k = H/2/np.tan(np.radians(fov/2)); P = np.stack([W/2+k*x/z, H/2-k*y/z, 1/z], 1)
    n = np.cross(q[ix[:, 1]]-q[ix[:, 0]], q[ix[:, 2]]-q[ix[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); L = np.array([.45, .75, .5]); L = L/np.linalg.norm(L); l = np.clip(n@L, 0, 1); s = .25+.2*np.clip(n[:, 1]*.5+.5, 0, 1)+.75*l
    c = np.clip(col[ix].mean(1), 0, 1)**.45*.6+.4; C = np.clip(c*s[:, None], 0, 1)*255; img = np.full((H, W, 3), 40.); zb = np.zeros((H, W)); ras(P, ix, C, W, H, img, zb); return img.astype(np.uint8)
V = [view(0, -.05), view(.7, .05), view(1.57, .0), view(3.14, .1)]
Image.fromarray(np.concatenate(V, 1)).save(sys.argv[2])
