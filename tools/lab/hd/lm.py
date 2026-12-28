import sys, numpy as np
sys.path.insert(0,'/home/user/mouse-game/tools/people')
import bpy, cast
from head import Head, NB
import mh
q=cast.CAST[sys.argv[1]]; h=q['head']; hd=Head(h['base'](),h.get('feat',{}),h.get('eye',{}),h.get('ops',[]),**{k:h[k] for k in ('soft','size','ezoff','chin','zoom') if k in h})
print({k:np.round(v,3).tolist() for k,v in hd.lm.items()}); print('E0',np.round(hd.E0,3),'r0',round(hd.r0,3),'E1',np.round(hd.E1,3),'r1',round(hd.r1,3),'S',round(hd.S,3))
v=hd.carve(hd.raw)[:NB]; lm=hd.lm; f=mh.tris(mh.group('body'))
n=np.linalg.norm(v[f][:,1]-v[f][:,0],axis=1)
t=lm['nosetip']; c=v[f].mean(1)
for name,r in (('nose',(.25,.35,.4)),('cheek',(.3,.3,.4)),('brow',(.3,.15,.3)),('mouth',(.3,.2,.3))):
    p={'nose':t-[0,-.1,.15],'cheek':np.array([.5,t[1],.9]),'brow':lm['brow'],'mouth':lm['uplip']}[name]; m=(np.abs(c-p)<np.array(r)).all(1); print(name,'faces',m.sum(),'edge',round(float(np.median(n[m])),3))
# silhouettes: half width by height, and the profile
for y in np.arange(lm['menton'][1]-.2,lm['crown'][1]+.05,.15):
    m=(np.abs(v[:,1]-y)<.06)&(v[:,1]>lm['menton'][1]-1); 
    if m.sum(): i=np.argmax(np.where(m,np.abs(v[:,0]),-9)); j=np.argmax(np.where(m&(np.abs(v[:,0])<.08),v[:,2],-9)); print('y %.2f  half width %.2f at z %.2f   front z %.2f'%(y,abs(v[i,0]),v[i,2],v[j,2]))
