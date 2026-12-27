# lamps.py <img> x0 y0 x1 y1 ... : how the lights in a floor look: colours at the 80 90 95 98 percentile, the share of bright pixels, and the mean width in pixels of a bright run along a row (at 1201 wide)
import sys, numpy as np
from PIL import Image
p=sys.argv[1]; im=Image.open(p).convert('RGB'); im=im.resize((1201,round(im.height*1201/im.width))) if im.width!=1201 else im; a=np.asarray(im,float); H,W=a.shape[:2]; v=list(map(float,sys.argv[2:]))
for i in range(0,len(v),4):
    x=a[int(v[i+1]*H):int(v[i+3]*H),int(v[i]*W):int(v[i+2]*W)]; l=x@[.2126,.7152,.0722]; f=x.reshape(-1,3); o=np.argsort(l.ravel()); n=len(o)
    q=[tuple(int(c) for c in f[o[int(n*(k-.01)):int(n*(k+.01))]].mean(0)) for k in (.8,.9,.95,.98)]
    b=l>125; runs=[]
    for r in b:
        d=np.diff(np.concatenate([[0],r.astype(int),[0]])); s=np.where(d==1)[0]; e=np.where(d==-1)[0]; runs+=list(e-s)
    print(p.split('/')[-1][:12].ljust(12),v[i:i+4],q,'bright %.1f%%'%(100*b.mean()),'runs/row %.1f'%(len(runs)/len(b)),'width med %.0f mean %.1f'%(np.median(runs) if runs else 0,np.mean(runs) if runs else 0))
