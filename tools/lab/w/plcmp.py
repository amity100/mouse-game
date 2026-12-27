import sys
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
out=sys.argv[1]; box=tuple(int(v) for v in sys.argv[2].split(',')); L=sys.argv[3:]
ims=[Image.open(p if p.startswith('/') else S+p).convert('RGB') for p in L]; w,h=box[2]-box[0],box[3]-box[1]
o=Image.new('RGB',(len(ims)*(w+10)-10,h),(255,255,255))
for i,im in enumerate(ims): o.paste(im.crop(box),(i*(w+10),0))
o.save(S+out)
