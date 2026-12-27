#!/bin/bash
# rat.sh "<js2>;;<js3>" : the rat in four places, as he is and with the changes
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; export NOSLOT=1 VW=1201 VH=677; cd $S/wtb/main; J="1${1:+;;$1}"
(for q in "feet 0.8 va" "sled 1.4 vb" "emerge 1.4 vc" "chase 8.4 vd"; do set -- $q; (timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "&seed=1&from=$1" $2 $S/$3 "$J" 2>&1 | grep -v GL | grep -i "error\|warn" | head -3 | cut -c1-300) & done; wait) 2>/dev/null
$S/bl/v/bin/python -I - "$J" <<'PY'
import sys
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
n=len(sys.argv[1].split(';;')); B={'va':(.38,.64,.6,1),'vb':(.3,.62,.62,1),'vc':(.3,.42,.72,.98),'vd':(.4,.64,.62,1)}; h=430; rows=[]
def c(p,b):
    im=Image.open(p).convert('RGB'); W,H=im.size; im=im.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H))); return im.resize((int(im.width*h/im.height),h),Image.LANCZOS)
rows.append([c(S+'refs/p1.png',(0.0,.5,.45,.98)),c(S+'refs/p2.png',(0,.45,.45,1))])
for i in range(n): rows.append([c(S+f'{k}_{i}.png',b) for k,b in B.items()])
W=max(sum(i.width+6 for i in r) for r in rows); o=Image.new('RGB',(W,(h+6)*len(rows))); y=0
for r in rows:
    x=0
    for i in r: o.paste(i,(x,y)); x+=i.width+6
    y+=h+6
o.save(S+'c7.png'); print(o.size)
PY
