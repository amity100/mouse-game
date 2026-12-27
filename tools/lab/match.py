# match.py ref1,ref2 our1,our2,... : per-channel curves that take our pictures' brightness spread to the references'
import sys, numpy as np
from PIL import Image
def load(l):
    o=[]
    for p in l.split(','):
        im=Image.open(p).convert('RGB'); a=np.asarray(im.resize((im.width//2,im.height//2)),float)/255; h=a.shape[0]
        a=a[int(h*.12):] if im.height>im.width else a[int(h*.1):]; a=a.reshape(-1,3); r=np.random.RandomState(1).choice(len(a),40000); o.append(a[r])
    return np.concatenate(o)
R=load(sys.argv[1]); O=load(sys.argv[2]); Q=[1,4,10,20,30,40,50,60,70,80,88,94,98]
for c,n in enumerate('RGB'):
    a=np.percentile(O[:,c],Q); b=np.percentile(R[:,c],Q); print(n,' '.join('%.2f>%.2f'%(x,y) for x,y in zip(a,b)))
l=lambda x:x@[.2126,.7152,.0722]
print('Y',' '.join('%.2f>%.2f'%(x,y) for x,y in zip(np.percentile(l(O),Q),np.percentile(l(R),Q))))
def sat(x): m=x.max(1); return ((m-x.min(1))/np.maximum(m,1e-3)).mean()
print('sat ours %.3f ref %.3f'%(sat(O),sat(R)))
