# bands.py <label>=<img>[,<img>…] …   the mean colour of the pictures at each brightness, and how far the hues spread there
import sys, numpy as np
from PIL import Image
B=[0,15,25,35,50,65,80,100,125,155,190,225,256]
def load(f):
    i=Image.open(f).convert('RGB'); w=600; i=i.resize((w,int(i.height*w/i.width)),Image.BILINEAR); a=np.asarray(i).astype(float)
    if 'refs' not in f:                      # (leave out the counters at the top corners)
        h=a.shape[0]; m=np.ones(a.shape[:2],bool); m[:int(h*.15),:int(w*.12)]=False; m[:int(h*.15),int(w*.84):]=False; return a[m]
    return a.reshape(-1,3)
print('luma      '+'  '.join(f'{a:>3}-{b:<3}         ' for a,b in zip(B,B[1:])))
for arg in sys.argv[1:]:
    n,fs=arg.split('='); p=np.concatenate([load(f) for f in fs.split(',')]); l=p@np.array([.299,.587,.114]); r=[]
    for a,b in zip(B,B[1:]):
        q=p[(l>=a)&(l<b)]; r.append(('%3d,%3d,%3d %4.1f%%'%(*q.mean(0),100*len(q)/len(p))) if len(q) else '-'*17)
    print(f'{n:8}  '+'  '.join(r))
