# sheetn.py <out> <columns> <w> <dir>...: all stills [abc]_*.png of these shot folders on one sheet
import glob,sys
from PIL import Image, ImageDraw
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad'
F=[f for d in sys.argv[4:] for f in sorted(glob.glob(f'{S}/shots/{d}/[a-f]_*.png'), key=lambda p:(p.split('/')[-1][0], float(p.split('_')[-1][:-4])))]
n=int(sys.argv[2]); W=int(sys.argv[3]); a=Image.open(F[0]); H=round(W*a.height/a.width); rows=(len(F)+n-1)//n
o=Image.new('RGB',(W*n,H*rows))
for i,f in enumerate(F):
    im=Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS); ImageDraw.Draw(im).text((W-90,H-16),f.split('/')[-2]+' '+f.split('/')[-1][:-4],fill=(255,255,0)); o.paste(im,(W*(i%n),H*(i//n)))
o.save(sys.argv[1]); print(o.size,len(F))
