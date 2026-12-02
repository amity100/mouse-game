# python3 mont.py out.png tile_h img[:label] ...  -> a row of images, each scaled to tile_h (nearest for small ones), labelled
import sys
from PIL import Image, ImageDraw, ImageFont
out, th = sys.argv[1], int(sys.argv[2]); ims = []
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: font = ImageFont.load_default()
for a in sys.argv[3:]:
    f, _, lab = a.partition(':'); im = Image.open(f).convert('RGB'); w, h = im.size
    im = im.resize((round(w * th / h), th), Image.NEAREST if h < th / 2 else Image.LANCZOS)
    if lab:
        d = ImageDraw.Draw(im); tw = d.textlength(lab, font=font); d.rectangle((6, 6, 16 + tw, 30), fill=(0, 0, 0)); d.text((11, 9), lab, fill=(255, 255, 255), font=font)
    ims.append(im)
W = sum(i.size[0] for i in ims) + 6 * (len(ims) - 1); S = Image.new('RGB', (W, th), (20, 20, 20)); x = 0
for im in ims: S.paste(im, (x, 0)); x += im.size[0] + 6
S.save(out); print(out, S.size)
