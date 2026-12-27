import numpy as np, sys
from PIL import Image
for p in sys.argv[1:]:
    im=np.asarray(Image.open(p).convert('RGB').resize((600,int(600*Image.open(p).height/Image.open(p).width)))).astype(float); l=im@[.3,.59,.11]
    q=np.percentile(l,[5,25,50,75,90,95,99]).astype(int); mx=im.max(2); mn=im.min(2); s=((mx-mn)/np.maximum(mx,1)); H=l.shape[0]; up=np.percentile(l[:H//2],[25,50,75]).astype(int); lo=np.percentile(l[H//2:],[25,50,75]).astype(int)
    print('%-14s'%p.split('/')[-1], 'luma', list(q), ' upper', list(up), ' lower', list(lo), ' sat %.2f'%s.mean())
