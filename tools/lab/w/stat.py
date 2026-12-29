# stat.py <img...> : brightness bands, local contrast at three sizes, share of hues (red-orange, yellow, violet-pink, blue) and strength of colour
import sys, numpy as np
from PIL import Image, ImageFilter
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB').resize((1200, 676)); a = np.asarray(im).astype(float); Y = a @ [.3, .59, .11]; mx = a.max(2); mn = a.min(2); s = (mx - mn) / np.maximum(mx, 1)
    L = Image.fromarray(Y.astype('uint8')); lc = []
    for r in (2, 8, 30): lc.append(np.abs(Y - np.asarray(L.filter(ImageFilter.GaussianBlur(r))).astype(float)).mean())
    R, G, B = a[..., 0], a[..., 1], a[..., 2]; d = np.maximum(mx - mn, 1e-3); h = np.where(mx == R, ((G - B) / d) % 6, np.where(mx == G, (B - R) / d + 2, (R - G) / d + 4)) * 60; w = s * mx / (s * mx).sum()
    share = lambda lo, hi: 100 * (w * ((h >= lo) & (h < hi))).sum()
    print(f[-9:].rjust(9), 'Y%', *[f'{np.percentile(Y, p):4.0f}' for p in (5, 20, 40, 60, 80, 95, 99)], '| local', *[f'{v:4.1f}' for v in lc], '| hue red-orange %2.0f yellow %2.0f pink %2.0f violet %2.0f blue %2.0f' % (share(0, 28), share(28, 65), share(320, 360), share(260, 320), share(200, 260)), '| sat %.2f' % s.mean())
