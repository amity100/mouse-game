# pick.py <img> x0 y0 x1 y1 [name] ... : mean colour of boxes (fractions), whole and by four rows
import sys, numpy as np
from PIL import Image
f=sys.argv[1]; a=np.asarray(Image.open(f).convert('RGB'),float); H,W,_=a.shape; v=sys.argv[2:]
for i in range(0,len(v),5):
    x0,y0,x1,y1=map(float,v[i:i+4]); b=a[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]; rows=np.array_split(b,4,0)
    print('%-16s'%v[i+4], 'mean', b.mean((0,1)).astype(int), ' rows', [tuple(r.mean((0,1)).astype(int)) for r in rows])
