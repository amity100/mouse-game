"""build.py [names ...]: makes the kit (tools/kit/things.py, hall.py, street.py) and writes public/kit.pack. With names: only those are made again, the others come from the last run (cache next to the pack in $KIT_CACHE)"""
import sys, os, json, gzip, time, pickle, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import things
try: import hall
except ImportError: hall = None
import street, cake
KIT = things.KIT; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'kit.pack'); cache = os.environ.get('KIT_CACHE', '/tmp/kitcache'); os.makedirs(cache, exist_ok=True); only = sys.argv[1:]; meta, blob, tot = {}, bytearray(), 0
for name, f in KIT.items():
    fn = os.path.join(cache, name + '.pkl'); t0 = time.time()
    if (only and name not in only) and os.path.exists(fn): parts = pickle.load(open(fn, 'rb'))
    else:
        ps = [p for p in f() if p is not None]; parts = [dict(k=KIND[p.mat], r=p.r, m=p.metal, e=p.e, tag=p.tag, two=int(p.two), pos=a.astype(np.float32), col=c.astype(np.float32), uv=u.astype(np.float32)) for p, (a, c, u) in zip(ps, bake(ps))]; pickle.dump(parts, open(fn, 'wb')); print(f'{name:14s} {sum(len(p["pos"]) for p in parts):5d} triangles  {time.time() - t0:.1f}s', flush=True)
    # pieces of the same stuff are one part
    g = {}
    for p in parts: g.setdefault((p['k'], round(p['r'], 2), round(p['m'], 2), round(p['e'], 2), p['tag'] if p['tag'] in ('body', 'smooth', 'soft') else '', p['two']), []).append(p)
    ext = max(float(np.abs(p['pos']).max()) for p in parts); ml = []
    for (k, r, m, e, tag, two), l in g.items():
        a = np.concatenate([p['pos'] for p in l]).reshape(-1, 3); c = np.concatenate([p['col'] for p in l]).reshape(-1, 3); u = np.concatenate([p['uv'] for p in l]); u = u - np.floor(u.mean(1, keepdims=True)); n = len(a) // 3
        ml.append([n, k, r, m, e, tag, two]); blob += np.round(a / ext * 32767).astype('<i2').tobytes(); blob += np.round(np.clip(u.reshape(-1, 2), -15.9, 15.9) * 2047.9375).astype('<i2').tobytes(); blob += np.round(np.sqrt(np.clip(c / 2, 0, 1)) * 255).astype(np.uint8).tobytes(); blob += b'\0' * (-len(blob) % 4); tot += n
    lo = np.min([p['pos'].min((0, 1)) for p in parts], 0); hi = np.max([p['pos'].max((0, 1)) for p in parts], 0); meta[name] = dict(ext=ext, parts=ml, lo=[round(float(x), 3) for x in lo], hi=[round(float(x), 3) for x in hi])
j = json.dumps(dict(kit=meta), separators=(',', ':')).encode(); j += b' ' * (-(4 + len(j)) % 4); raw = len(j).to_bytes(4, 'little') + j + bytes(blob); z = gzip.compress(raw, 9, mtime=0); open(out, 'wb').write(z); print(f'{len(meta)} things, {tot} triangles, {len(raw) // 1024} kB raw, {len(z) // 1024} kB packed')
