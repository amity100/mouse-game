import sys, numpy as np
from PIL import Image
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB').resize((600,338) if 'refs' in p or True else None),float)/255
    h=a.shape[0]
    for nm,b in (('all',a),('floor',a[int(h*.68):])):
        x=b.reshape(-1,3); l=x@[.2126,.7152,.0722]; q=np.quantile(l,[0,.2,.4,.6,.8,.93,1])
        print(p[-22:],nm,' '.join('%3d/%3d/%3d'%tuple(x[(l>=q[i])&(l<=q[i+1])].mean(0)*255) for i in range(6)))
