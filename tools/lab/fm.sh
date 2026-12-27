#!/bin/bash
# fm.sh <variants>: colours of the chef's face in fa_i / fb_i at percentiles
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad
$S/bl/v/bin/python -I - "$1" <<'PY'
import numpy as np, sys
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
def reg(p,b):
    im=np.asarray(Image.open(p).convert('RGB')); H,W=im.shape[:2]; k=im[int(b[1]*H):int(b[3]*H),int(b[0]*W):int(b[2]*W)].reshape(-1,3); l=k@[.3,.59,.11]; o=np.argsort(l); return [tuple(int(v) for v in np.median(k[o[int(len(o)*(q-.05)):int(len(o)*(q+.05))]],0)) for q in (.1,.3,.5,.7,.9)]
print('p3 face    ',reg(S+'refs/p3.png',(.655,.19,.715,.31)))
for i in range(int(sys.argv[1])): print('ours chase',i,reg(S+'fa_%d.png'%i,(.385,.07,.485,.26)))
PY
