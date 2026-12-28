#!/bin/bash
# dv.sh <seed>: the dive: trace (nobody dodges), table, three pictures from beside him -> c4.png
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/main; D=$S/wtb/main/docs
(timeout 100 node $S/w/blowtrace.cjs $D $1 3 0 none 0 ${T0:-0.7} -.5 .1 2>&1 | grep -v "^        " | cut -c1-170 & WHY=$WHY timeout 200 node $S/w/blowtest.cjs $D $1 3 .9,.6,.45,.38,.3,.25,.2,.15 &
rm -f $S/n?.png; i=0; for t in ${TT:-8.3 8.6 8.9}; do i=$((i+1)); (CW=700 CH=420 NOSLOT=1 timeout 200 node $S/w/near.cjs $D "&from=storeroom&seed=$1" $t $S/n$i.png "bone(H,'chest')" "g.people.find((h)=>h.tag==='shoutsBack')" "${VWS:-200,-10,26,50}" "1" > $S/n$i.log 2>&1) & done; wait)
python3 -I $S/gridn.py $S/c4.png ${CO:-1} 700 $(ls $S/n?.png)
