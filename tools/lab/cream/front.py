import numpy as np
from PIL import Image, ImageDraw
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/cream/'
K=78; o=Image.new('RGB',(1920,860),(40,40,48)); d=ImageDraw.Draw(o)
for k,(t,v) in enumerate((('3.0',0),('4.05',0),('3.0',1),('4.05',1))):
    T=np.load(S+f'd{t}.npy'); c=T.mean(1); T=T[(np.abs(c[:,0])<3.4)&(c[:,1]>-2.6)&(c[:,1]<7.5)&(np.abs(c[:,2]+.3)<4)&(np.linalg.norm(T.max(1)-T.min(1),axis=1)<3)]
    if v==0: T=T[T.mean(1)[:,2]>-1.5]
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    ax,sg,sh,ds=((0,1,2,1),(2,-1,0,1))[v]; order=np.argsort(T[:,:,sh].mean(1)); cx=k*480+240
    L=np.array([.4,.6,.7]) if v==0 else np.array([.8,.5,.3])
    for i in order:
        if n[i][sh]<=0: continue
        c=int(40+200*max(0,n[i]@L)); d.polygon([(cx+p[ax]*sg*K,560-p[1]*K) for p in T[i]],fill=(min(c,255),)*3)
    for y in range(-2,8): d.line([(cx-235,560-y*K),(cx+235,560-y*K)],fill=(200,60,60) if y==0 else (110,60,60)); d.text((cx-232,560-y*K),str(y),fill=(255,220,0))
    for x in range(-3,4): d.line([(cx+x*K*sg,0),(cx+x*K*sg,860)],fill=(60,60,200) if x==0 else (60,60,110)); d.text((cx+x*K*sg+2,845),str(x),fill=(0,255,220))
o.save(S+'front.png')
