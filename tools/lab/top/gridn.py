# gridn.py <out> <columns> <width of one> <img>... : a contact sheet in the order given
import sys
from PIL import Image
out, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); I = [Image.open(p).convert('RGB') for p in sys.argv[4:]]; h = round(w * I[0].height / I[0].width)
o = Image.new('RGB', (n * w, ((len(I) + n - 1) // n) * h))
for i, im in enumerate(I): o.paste(im.resize((w, h), Image.LANCZOS), ((i % n) * w, (i // n) * h))
o.save(out)
