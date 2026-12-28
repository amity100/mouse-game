#!/bin/bash
# walkers2.sh <out.png> <yaw>: four of the walkers larger, five moments each
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; Y=${2:-40}; cd $S/wtb/main; export HIDE=1 CW=380 CH=560 COLS=5
T1="0.2,0.36,0.52,0.68,0.84"; T2="2.2,2.36,2.52,2.68,2.84"
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T1" "__dn.A.stepL.h" "$Y,4,66,12.8,28" $S/fo1.png > $S/fo1.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T2" "__dn.A.cplM.h" "$Y,4,66,12.8,28" $S/fo2.png > $S/fo2.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T1" "__dn.A.wGirl.h" "$Y,4,66,12.8,28" $S/fo3.png > $S/fo3.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=emerge" "$T1" "__dn.A.wCross.h" "$Y,4,66,12.8,28" $S/fo4.png > $S/fo4.log 2>&1) &
wait; cat $S/fo[1-4].log | head
python3 -I - "$1" <<PY
import sys
from PIL import Image
S="$S"; a=[Image.open(S+'/fo%d.png'%i) for i in (1,2,3,4)]; w=max(x.width for x in a); o=Image.new('RGB',(w,sum(x.height for x in a))); y=0
for x in a: o.paste(x,(0,y)); y+=x.height
o.save(sys.argv[1]); print(o.size)
PY
