# lmap.py <light.bin> <out.png> [map index] [gain] : a floor's baked light, as a picture (x to the right, z downwards)
import sys, gzip, json, struct, numpy as np
from PIL import Image
f, out = sys.argv[1:3]; mi = int(sys.argv[3]) if len(sys.argv) > 3 else 0; gain = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
b = open(f, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b
jl = struct.unpack('<I', b[:4])[0]; meta = json.loads(b[4:4 + jl]); base = 4 + jl; m = meta['maps'][mi]; w, h = m['w'], m['h']; n = w * h
src = np.frombuffer(b, np.uint8, n * 4, base + m['off']); pl = []
for c in range(4):
    s = src[c * n:(c + 1) * n].reshape(h, w); d = np.zeros((h, w), np.uint8)
    for y in range(h):
        row = s[y]; prev = d[y - 1] if y else None; a = 0; out_row = np.zeros(w, np.int64)
        for x in range(w):
            if y and x: p = (a + int(prev[x])) >> 1
            elif y: p = int(prev[x])
            else: p = a if x else 0
            a = (int(row[x]) + p) & 255; out_row[x] = a
        d[y] = out_row
    pl.append(d)
g = pl[0]; r = pl[1] + g; bb = pl[2] + g; rgb = np.stack([r, g, bb], -1).astype(float) / 255
lin = np.exp2(rgb * 14.0 - 8.0); np.save(out.replace('.png', '.npy'), lin); print(m, 'lum p10..p99', [round(float(v), 3) for v in np.percentile(lin @ np.array([.3, .59, .11]), [10, 30, 50, 70, 90, 99])])
v = np.clip(lin * gain, 0, 1) ** (1 / 2.2); Image.fromarray((v * 255).astype(np.uint8)).resize((w * 2, h * 2)).save(out)
