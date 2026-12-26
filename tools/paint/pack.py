# pack.py <dir of layer pngs> <public/paint> : the sheets as webp, large (1024 a panel: computers) and small (512: phones)
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, out = sys.argv[1:3]
def one(f):
    im = Image.open(f'{src}/{f}').convert('RGB'); r = []
    for n, q in ((1024, 78), (512, 84)):
        d = f'{out}/{n}'; os.makedirs(d, exist_ok=True); a = im if n * 3 == im.width else Image.merge('RGB', im.split()).resize((n * 3, n * 2), Image.BOX); p = f'{d}/{f[:-4]}.webp'; a.save(p, quality=q, method=5); r.append(os.path.getsize(p) // 1024)
    return f'{f[:-4]} {r[0]}K {r[1]}K', r
with ThreadPoolExecutor(4) as ex: R = list(ex.map(one, sorted(f for f in os.listdir(src) if f.endswith('.png') and not f.startswith('_'))))
print(' | '.join(a for a, _ in R)); print('all:', sum(r[0] for _, r in R), 'K large,', sum(r[1] for _, r in R), 'K small')
