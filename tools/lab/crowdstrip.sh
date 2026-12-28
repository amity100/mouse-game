#!/bin/bash
# crowdstrip.sh <out.png> "<role>|<t1,t2,...>|<yaw,pitch,dist,fov (r: from his front)>" ... : the kitchen's people through time, one row each
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$1; shift; I=0; L=""; Q=${QQ:-"&seed=1&see=all"}
for a in "$@"; do IFS='|' read -r r t v <<< "$a"; rm -f $S/cs$I.png; ( cd $S/wtb/main; CW=${CW:-240} CH=${CH:-380} timeout 270 node $S/w/nearstrip.cjs $S/wtb/main/docs "$Q" "$t" $S/cs$I.png "bone(H,'${BN:-chest}')" "window.__crowd.workers.find((w) => w.role === '$r').h" "$v" "${JS:-1}" > $S/cs$I.log 2>&1 ) & L="$L $S/cs$I.png"; I=$((I+1)); done; wait
python3 -I $S/gridn.py $O 1 ${WD:-1920} $L; for ((k=0;k<I;k++)); do head -c 600 $S/cs$k.log; done
