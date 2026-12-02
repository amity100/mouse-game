# python3 tools/play/sheet.py <frames_dir> <out.png> [step=2] [cols=8] [scale=0.4] [from=0] [label_fps=30] [t0=0]
import sys, glob
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
step = int(sys.argv[3]) if len(sys.argv) > 3 else 2; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 8
sc = float(sys.argv[5]) if len(sys.argv) > 5 else 0.4; fr = int(sys.argv[6]) if len(sys.argv) > 6 else 0
fps = float(sys.argv[7]) if len(sys.argv) > 7 else 30; t0 = float(sys.argv[8]) if len(sys.argv) > 8 else 0
fs = sorted(glob.glob(d + '/*.png'))[fr::step]
ims = []
for f in fs:
    im = Image.open(f); w, h = im.size; im = im.resize((int(w * sc), int(h * sc)))
    k = sorted(glob.glob(d + '/*.png')).index(f); ImageDraw.Draw(im).text((4, im.size[1] - 14), f'{t0 + k / fps:.2f}s', fill=(255, 255, 0))
    ims.append(im)
w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): S.paste(im, ((i % cols) * w, (i // cols) * h))
S.save(out); print(out, len(ims), 'frames')
