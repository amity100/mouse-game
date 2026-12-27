import sys,time,pickle; sys.path.insert(0,'/home/user/mouse-game/tools/kit')
import cake; from lib import *
names=sys.argv[1:]
for n in names:
    t=time.time()
    try:
        ps=[p for p in cake.KIT[n]() if p is not None]; t1=time.time(); b=bake(ps); pickle.dump([(q[0],q[1],p.tag) for p,q in zip(ps,b)],open(f'/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/cream/{n}.pkl','wb'))
    except Exception as e:
        import traceback; traceback.print_exc(); continue
    print(n,sum(len(p.f) for p in ps),[len(p.f) for p in ps][:12],'made',round(t1-t,1),'shade',round(time.time()-t1,1))
