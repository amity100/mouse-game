# tone.py <img> ... : brightness percentiles, colour share: how gold, how blue, how grey a picture is
import sys, numpy as np
from PIL import Image
print('%-34s %-38s  sat  gold  blue  red  grey  dark' % ('picture','luma p5 p25 p50 p75 p90 p95 p99'))
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB').resize((600,int(600*Image.open(f).height/Image.open(f).width))),float)/255; r,g,b=a[...,0],a[...,1],a[...,2]; L=.2126*r+.7152*g+.0722*b
    mx=a.max(-1); mn=a.min(-1); s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0); d=np.maximum(mx-mn,1e-6)
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    lit=mx>.18; gold=((h>22)&(h<52)&(s>.45)&(mx>.55)).mean(); blue=((h>195)&(h<285)&(s>.25)&lit).mean(); red=(((h>335)|(h<12))&(s>.5)&lit).mean(); grey=((s<.25)&lit).mean(); dark=(mx<.12).mean()
    print('%-34s %-38s %.2f  %4.1f  %4.1f  %4.1f  %4.1f  %4.1f' % ('/'.join(f.split('/')[-2:]), ' '.join('%3d'%(v*255) for v in np.percentile(L,[5,25,50,75,90,95,99])), s[lit].mean(), gold*100, blue*100, red*100, grey*100, dark*100))
