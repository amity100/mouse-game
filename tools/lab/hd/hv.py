"""hv.py <out.png> <who> "<expr;expr;...>" "<yaw/pitch,...>" [raw|0|1] [cell]: a head as the recipe makes it (no body, no browser): one row per expression.
expr: calm, rage, scream, smile ... or open=1,ee=.5"""
import sys, os, pickle, time, numpy as np
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'; sys.path.insert(0,'/home/user/mouse-game/tools/people'); sys.path.insert(0,S+'cream')
import bpy
from PIL import Image
from rend import draw
import cast, wardrobe, rig as R, portrait as PT, garments as G
from head import Head
from mesh import join
E=dict(calm={},smile=dict(smile=.75,squint=.12),laugh=dict(smile=1,open=.66,upper=.35,squint=.4,browUp=.4),surprise=dict(open=.62,oo=.55,browUp=1,wide=1),fear=dict(open=.42,ee=.6,frown=.45,lower=.35,browSad=1,browUp=.35,wide=1),rage=dict(open=.8,ee=.5,lower=.45,upper=.55,sneer=.9,browDown=1.1,wide=.25),anger=dict(press=.7,frown=.45,sneer=.35,browDown=1,squint=.35),scream=dict(open=1.05,ee=.35,lower=.45,upper=.4,browUp=.7,browSad=.5,wide=1.1),shout=dict(open=1.35,ee=.35,lower=.45,upper=.55,sneer=.9,browDown=1.1,wide=.25))
out,who,ex,ya=sys.argv[1:5]; lod=sys.argv[5] if len(sys.argv)>5 else 'raw'; C=int(sys.argv[6]) if len(sys.argv)>6 else 520; t0=time.time()
q=cast.CAST[who]; h=q['head'];
if os.environ.get('SPEC'): h['spec'].update(eval('dict('+os.environ['SPEC']+')'))
hd=Head(h['base'](),h.get('feat',{}),h.get('eye',{}),h.get('ops',[]),**{k:h[k] for k in ('soft','size','ezoff','chin','zoom') if k in h}); R.ELB=.8; rg=R.Rig(**{'neckL':1.2,**q.get('rig',{}),'paws':q.get('paws')}); bm=R.BodyMap(hd.raw,rg,q.get('look',{})); p=PT.Portrait(hd,h['spec'],bm)
if lod=='raw':
    ps=[p.skin]+list(p.inner)+list(p.parts)+list(p.locks); L=[]
    for m in ps: m=m.copy(); m.A={k:v for k,v in m.A.items() if k in ('S',)}; L.append(m)
    M=join(L)
else: M=p.reduced(**h.get('faces',{}))[int(lod)]
col={k:v[0] for k,v in wardrobe.MAT.items()}; col.update({k:(v if isinstance(v,int) else v[0]) for k,v in q.get('col',{}).items()}); a=col['skin']; col['crease']=sum(int(((a>>i)&255)*k)<<i for i,k in ((16,.62),(8,.42),(0,.38)))
lin=lambda c: np.array([((c>>i)&255)/255 for i in (16,8,0)])**2.2
CM=np.array([lin(col.get(n,0x888888)) for n in G.MATS]); N=PT.NAMES; ns=len(N); SS=M.A['S'].reshape(len(M.V),ns,3); print('faces',len(M.F),round(time.time()-t0,1),'s')
def pose(e):
    d=E[e] if e in E else {a.split('=')[0]:float(a.split('=')[1]) for a in e.split(',')}; w=np.zeros(ns)
    for k,v in d.items(): w[N.index(k)]=v
    return M.V+np.tensordot(SS,w,(1,0))
def smoothn(V):
    T=V[M.F]; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); u,inv=np.unique(np.concatenate([np.round(V*400).astype(np.int64),np.zeros((len(V),1),np.int64)],1),axis=0,return_inverse=True); inv=inv.reshape(-1); s=np.zeros((len(u),3))
    for k in range(3): np.add.at(s,inv[M.F[:,k]],n)
    s/=np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-9); f=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); return s[inv][M.F]*.8+f[:,None]*.2
rows=[]
for e in ex.split(';'):
    V=pose(e); T=V[M.F]; Cc=np.repeat(CM[M.M][:,None],3,1).copy(); sk=np.asarray(M.M)==G.mat('skin'); hair=np.isin(M.M,[G.mat(k) for k in ('hair','beard','brow')]); NN=smoothn(V); cells=[]
    f=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); f/=np.maximum(np.linalg.norm(f,axis=1,keepdims=True),1e-9); NN[~sk]=NN[~sk]*.5+f[~sk][:,None]*.5
    eyes=[]
    for i in hd.eyes:                      # the ball with its iris
        import hair as H
        bv,bf=H.ball(np.array(i['pos']),i['r']*.995,3)[0]; ct=np.array(i['pos']); d=(bv-ct)/i['r']; ax=np.array([np.sin(i['yaw']),0,np.cos(i['yaw'])]); c=np.arccos(np.clip((d@ax),-1,1)); eyes.append((bv[bf],np.where((c[bf].mean(1)<.60)[:,None,None],lin(q.get('iris',{}).get('iris',0x6a3a18))[None,None],np.where((c[bf].mean(1)<.22)[:,None,None],0,.85)),None))
    for y in ya.split(','):
        yw,pt=(list(map(float,y.split('/')))+[4])[:2]; yw,pt=np.radians(yw),np.radians(pt); c=np.array([0,float(os.environ.get('AY',1.25)),.1]); D=float(os.environ.get('D',13.5)); fw=np.array([np.sin(yw)*np.cos(pt),np.sin(pt),np.cos(yw)*np.cos(pt)]); r=np.cross([0,1,0],fw); r/=np.linalg.norm(r); up=np.cross(fw,r); cam=np.eye(4); cam[:3,0],cam[:3,1],cam[:3,2],cam[:3,3]=r,up,fw,c+fw*D
        cells.append(draw([(T,Cc,NN)]+eyes,cam,28,C,C,2,light=((-.55,.55,.62,1.15),(.8,.1,.35,.18)),amb=.12))
    rows.append(np.concatenate(cells,1))
Image.fromarray(np.concatenate(rows,0)).save(out); print(out,round(time.time()-t0,1),'s')
