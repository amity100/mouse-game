import sys,json,pickle,numpy as np
from PIL import Image
D='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/cream/'; sys.path.insert(0,D)
from rend import draw,rounded
def load(n): return [(t,np.clip(c,0,1),rounded(t,.7) if tag=='soft' else None) for t,c,tag in pickle.load(open(D+n+'.pkl','rb'))]
def place(ps,M):
    M=np.asarray(M,float); N=np.linalg.inv(M[:3,:3]).T; o=[]
    for t,c,n in ps:
        n=n if n is not None else None; o.append((t@M[:3,:3].T+M[:3,3],c,None if n is None else n@N.T))
    return o
def look(eye,at,up=(0,1,0)): eye,at=np.array(eye,float),np.array(at,float); z=eye-at; z/=np.linalg.norm(z); x=np.cross(up,z); x/=np.linalg.norm(x); y=np.cross(z,x); M=np.eye(4); M[:3,0],M[:3,1],M[:3,2],M[:3,3]=x,y,z,eye; return M
def T(p=(0,0,0),r=(0,0,0),s=1.0):
    x,y,z=r; cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z); X=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Y=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Z=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); M=np.eye(4); M[:3,:3]=(X@Y@Z)*s; M[:3,3]=p; return M
def body(t):
    s=open(D+f'b{t}.log').read(); d=json.loads(s[s.index('TRI')+3:].split('\n')[0]); B=np.array(d['tri'],float).reshape(-1,3,3); return B,np.array(d['M']).reshape(4,4).T,np.array(d['cam']).reshape(4,4).T,d['fov'],d['asp']
def head(M,opened=False,lids=True,plug=True):
    o=place(load('creamhood'),M)+place(load('cakehat'),M@T((0,3.35,-.15),(-.06,0,.07)))
    if lids: o+=place(load('creamlid'),M@T((.95,2.55,2.0),(0,.3,-.15)))+place(load('creamlid'),M@T((-.95,2.55,2.0),(0,-.3,2.9)))
    if plug: o+=place(load('creamplug'),M@T((0,.28,2.0)))
    return o
if __name__=='__main__':
    if sys.argv[1]=='items':
        ims=[]
        for n,d,h in (('cake0',15,1.2),('cake2',9,1.0),('cakeruin',15,1.2),('cakeruinS',9,1.0),('creamheap',12,.4),('creamshoulder',16,10),('sposi',5.6,1.2),('cakehat',18,1.5)):
            ims.append(draw(load(n),look((d*.45+(-4 if n=='creamshoulder' else 0),h+d*(.35 if n!='sposi' else .05),d*.85+(9 if n=='creamshoulder' else 0)),((-4 if n=='creamshoulder' else 0),h,(9 if n=='creamshoulder' else 0))),36,460,460))
        Image.fromarray(np.vstack([np.hstack(ims[:4]),np.hstack(ims[4:])])).save(D+'items.png')
    else:
        ims=[]
        for t,l,p in (('3.3',True,True),('3.3',False,True),('4.05',False,False)):
            B,M,cam,fov,asp=body(t); g=np.ones((len(B),3,3))*np.array([.45,.2,.12]); H=1100; W=int(H*asp); im=draw([(B,g,None)]+place(load('creamshoulder'),T((62.4,0,18.9)))+place(load('sposi'),M@T((.1,3.35+3.1+1.05,.5),(-.02,.2,.05)))+head(M,lids=l,plug=p),cam,fov,W,H,ss=2); ims.append(im)
        Image.fromarray(np.hstack(ims)).save(D+'head.png')
