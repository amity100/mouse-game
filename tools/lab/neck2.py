import sys, pickle, numpy as np
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'; sys.path.insert(0,'/home/user/mouse-game/tools/people'); sys.path.insert(0,S+'cream')
from rend import draw, rounded
def pic(who, lod, hy=None):
    d=pickle.load(open(S+f'people/mh/parts/{who}.pkl','rb')); b,h=d['body']['lods'][lod],d['head']['lods'][lod]; mats=d['mats']; B={n[0]:n for n in d['bones']}
    def at(n):
        p=np.zeros(3)
        while n: p=p+np.array(B[n][2]); n=B[n][1]
        return p
    H=at('head'); skin=mats.index('skin')
    parts=[]; 
    for m,off,c in ((b,np.zeros(3),(.25,.45,.9)),(h,H,(.9,.45,.3))):
        T=(m.V+off)[m.F]; col=np.where((np.asarray(m.M)==skin)[:,None],np.array(c),np.array((.5,.5,.5))); parts.append((T,np.repeat(col[:,None],3,1),None))
    cam=np.eye(4); a=np.radians(5); cam[:3,3]=H+[1.0,-1.0,11]; 
    return Image.fromarray(draw(parts,cam,28,620,620)),H
ims=[]
for who in sys.argv[1].split(','):
    for l in (0,1):
        im,H=pic(who,l); ims.append(im)
o=Image.new('RGB',(620*min(len(ims),4),620*((len(ims)+3)//4)))
for i,im in enumerate(ims): o.paste(im,((i%4)*620,(i//4)*620))
o.save(S+'c5.png'); print(o.size,H)
