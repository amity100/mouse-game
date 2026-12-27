# seediff.py <out.png> <n> [label]: the kept pairs of seecmp.cjs side by side: as it is, whole, what differs (x6)
import sys, glob, numpy as np
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad'; out,n=sys.argv[1],int(sys.argv[2]); lab=sys.argv[3] if len(sys.argv)>3 else ''
A=sorted(glob.glob(f'{S}/seecmp/{lab}*_a.png')); R=[]
for a in A:
    x=np.asarray(Image.open(a).convert('RGB')).astype(int); y=np.asarray(Image.open(a.replace('_a.','_b.')).convert('RGB')).astype(int); d=np.abs(x-y).sum(2); R.append(((d>36).sum(),a,x,y,d))
R.sort(key=lambda r:-r[0]); ims=[]
for m,a,x,y,d in R[:n]:
    print(a.split('/')[-1], m, 'px'); e=np.clip(d*3,0,255).astype('uint8'); ims+=[Image.fromarray(x.astype('uint8')),Image.fromarray(y.astype('uint8')),Image.fromarray(np.stack([e,e//2+x.mean(2).astype('uint8')//5,x.mean(2).astype('uint8')//4],2))]
w,h=ims[0].size; o=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): o.paste(im,(i*w,0))
o.save(out)
