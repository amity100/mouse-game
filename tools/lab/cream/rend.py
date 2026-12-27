"""a small z-buffer renderer for looking at a sculpt before it goes into the game: draw([(tris (n,3,3), colours (n,3,3), normals (n,3,3) or None)], cam (4x4 world), fov, W, H)"""
import numpy as np, numba as nb
@nb.njit(cache=True)
def ras(P,C,N,W,H,Z,I,L,amb):
    for t in range(len(P)):
        a,b,c=P[t]
        if a[2]<=.1 or b[2]<=.1 or c[2]<=.1: continue
        x0=max(0,int(min(a[0],b[0],c[0]))); x1=min(W-1,int(max(a[0],b[0],c[0]))+1); y0=max(0,int(min(a[1],b[1],c[1]))); y1=min(H-1,int(max(a[1],b[1],c[1]))+1)
        d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if d>=0: continue
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                w1=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/d; w2=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/d; w0=1-w1-w2
                if w0<0 or w1<0 or w2<0: continue
                iz=w0/a[2]+w1/b[2]+w2/c[2]
                if iz<=Z[y,x]: continue
                Z[y,x]=iz; n=N[t,0]*w0+N[t,1]*w1+N[t,2]*w2; l=np.sqrt((n*n).sum())+1e-9; k=0.
                for q in range(len(L)): k+=max(0.,(n[0]*L[q,0]+n[1]*L[q,1]+n[2]*L[q,2])/l)*L[q,3]
                for q in range(3): I[y,x,q]=(C[t,0,q]*w0+C[t,1,q]*w1+C[t,2,q]*w2)*(amb+k)
def draw(parts,cam,fov,W,H,ss=2,light=((-.5,.75,.45,.8),(.6,.2,.7,.25)),amb=.25,bg=(.03,.03,.045)):
    W2,H2=W*ss,H*ss; Z=np.zeros((H2,W2)); I=np.ones((H2,W2,3))*np.array(bg); inv=np.linalg.inv(cam); f=H2/2/np.tan(np.radians(fov)/2)
    L=np.array([[*(np.array(l[:3])/np.linalg.norm(l[:3])),l[3]] for l in light])
    for T,C,N in parts:
        T=np.asarray(T,float); q=T@inv[:3,:3].T+inv[:3,3]; z=-q[...,2]; zz=np.maximum(z,1e-6); P=np.stack([W2/2+q[...,0]/zz*f,H2/2-q[...,1]/zz*f,z],-1)
        n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); n=np.repeat(n[:,None],3,1) if N is None else np.asarray(N,float)
        ras(P,np.broadcast_to(np.asarray(C,float),T.shape).copy(),n.copy(),W2,H2,Z,I,L,amb)
    I=I.reshape(H,ss,W,ss,3).mean((1,3)); return (np.clip(I,0,1)**(1/2.2)*255).astype(np.uint8)
def rounded(T,k=1.0):
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); u,inv=np.unique(np.round(T.reshape(-1,3)*500).astype(np.int64),axis=0,return_inverse=True); inv=inv.reshape(-1); s=np.zeros((len(u),3)); np.add.at(s,inv,np.repeat(n,3,0)); s/=np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-9); f=np.repeat((n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9))[:,None],3,1); r=s[inv].reshape(-1,3,3)*k+f*(1-k); return r/np.maximum(np.linalg.norm(r,axis=-1,keepdims=True),1e-9)
