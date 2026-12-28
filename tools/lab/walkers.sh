#!/bin/bash
# walkers.sh <out.png> <yaw>: the five walkers of the hall, ten moments each
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; Y=${2:-60}; cd $S/wtb/main; export HIDE=1 CW=200 CH=330 COLS=10
T1="0.2,0.31,0.42,0.53,0.64,0.75,0.86,0.97,1.08,1.19"; T2="2.2,2.31,2.42,2.53,2.64,2.75,2.86,2.97,3.08,3.19"
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T1" "__dn.A.stepL.h" "$Y,4,70,12.8,28" $S/fo1.png > $S/fo1.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T2" "__dn.A.cplM.h" "$Y,4,70,12.8,28" $S/fo2.png > $S/fo2.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=feet" "$T1" "__dn.A.wGirl.h" "$Y,4,70,12.8,28" $S/fo3.png > $S/fo3.log 2>&1) &
wait
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=emerge" "$T2" "__dn.A.wTray.h" "$Y,4,70,12.8,28" $S/fo4.png > $S/fo4.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=emerge" "$T1" "__dn.A.cplN.h" "$Y,4,70,12.8,28" $S/fo5.png > $S/fo5.log 2>&1) &
(timeout 200 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=emerge" "$T1" "__dn.A.wCross.h" "$Y,4,70,12.8,28" $S/fo6.png > $S/fo6.log 2>&1) &
wait; cat $S/fo[1-6].log | head -20
python3 -I - "$1" <<PY
import sys
from PIL import Image
S="$S"; a=[Image.open(S+'/fo%d.png'%i) for i in (1,2,3,4,5,6)]; w=max(x.width for x in a); o=Image.new('RGB',(w,sum(x.height for x in a))); y=0
for x in a: o.paste(x,(0,y)); y+=x.height
o.save(sys.argv[1]); print(o.size)
PY
