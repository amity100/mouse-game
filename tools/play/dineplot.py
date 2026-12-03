# python3 tools/play/dineplot.py <path_seedN.json> <out.png> : the top-down plot for dineplot.cjs
import sys, json, math
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1])); H = d['hall']; K = 5.0; M = 40
x0, x1, z0, z1 = H['x0'], H['x1'], H['z0'] - 6, H['z1'] + 14
Wd, Ht = int((x1 - x0) * K) + 2 * M, int((z1 - z0) * K) + 2 * M + 60
im = Image.new('RGB', (Wd, Ht), (250, 246, 238)); dr = ImageDraw.Draw(im)
P = lambda x, z: (M + (x1 - x) * K, M + 60 + (z - z0) * K)   # east (his left) drawn on the left: as he sees it running south (down the page)
dr.rectangle([P(H['x1'], H['z0']), P(H['x0'], H['z1'])], outline=(120, 110, 100), width=3)
def poly(cx, cz, w, dpt, h, **kw):
    c, s = math.cos(h), math.sin(h); pts = []
    for lx, lz in [(-w, -dpt), (w, -dpt), (w, dpt), (-w, dpt)]: pts.append(P(cx + lx * c + lz * s, cz - lx * s + lz * c))
    dr.polygon(pts, **kw)
for c in d['chairs']: poly(c['x'], c['z'], 3, 3, c['h'], fill=(214, 170, 96) if not c['live'] else (236, 120, 60), outline=(120, 80, 30))
for t in d['tables']:
    col = (176, 40, 52) if t['near'] else (214, 150, 150)
    if t['long']: dr.rectangle([P(t['x1'], t['z0']), P(t['x0'], t['z1'])], fill=col, outline=(90, 20, 26), width=2); cx, cz = t['x'], (t['z0'] + t['z1']) / 2
    else:
        a, b = P(t['x'] + t['r'], t['z'] - t['r']), P(t['x'] - t['r'], t['z'] + t['r']); dr.ellipse([a, b], fill=col, outline=(90, 20, 26), width=2); cx, cz = t['x'], t['z']
        if t['near']: a, b = P(t['x'] + 14, t['z'] - 14), P(t['x'] - 14, t['z'] + 14); dr.ellipse([a, b], outline=(176, 40, 52), width=1)
    dr.text((P(cx, cz)[0] - 8, P(cx, cz)[1] - 6), t['id'] + ('*' if t.get('dyn') else ''), fill=(255, 255, 255))
cols = [(60, 60, 60), (30, 110, 200), (20, 150, 90), (200, 60, 170), (220, 120, 20), (60, 60, 60)]
pts = d['pts']
for i in range(1, len(pts)):
    if pts[i][2] == pts[i - 1][2] or True: dr.line([P(pts[i - 1][0], pts[i - 1][1]), P(pts[i][0], pts[i][1])], fill=cols[pts[i][2]], width=4)
n = d['count']
dr.text((M, 8), f"TOPO! dining hall, seed {d['seed']}: the rat's actual way (autopilot run, fails={d['fails']})   {d['pick']}", fill=(20, 20, 20))
dr.text((M, 24), f"dark red = a table whose centre is within one table-width ({n['W']} units, the thin ring) of the middle lane of his way: {n['before']} before the uproar + {n['after']} in the uproar/out = {n['before'] + n['after']}", fill=(140, 20, 30))
dr.text((M, 40), "way: " + "  ".join(f"{c}" for c in d['clips']) + "   (grey / blue / green / magenta / orange / grey)   chairs: tan = seated diner's, orange = a live actor's   * = the table that goes over", fill=(20, 20, 20))
dr.text((P(H['x1'], H['z0'])[0] + 4, P(0, H['z0'])[1] - 14), "north wall (the hole)", fill=(90, 90, 90)); dr.text((P(H['x1'], H['z1'])[0] + 4, P(0, H['z1'])[1] + 3), "south wall (the front door)", fill=(90, 90, 90))
im.save(sys.argv[2])
