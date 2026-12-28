#!/bin/bash
# chefstrip.sh <out.png> "<from>|<t1,t2,...>|<yaw,pitch,dist,fov (r: from his front)>" ... : the chef of the alley and the climb through time, one row each (env CW CH WD, Q: more of the query, BN: the bone looked at, JS)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$1; shift; I=0; L=""
for a in "$@"; do IFS='|' read -r r t v <<< "$a"; rm -f $S/ct$I.png; ( cd $S/wtb/${TREE:-main}; CW=${CW:-240} CH=${CH:-380} timeout 280 node $S/w/nearstrip.cjs $S/wtb/${TREE:-main}/docs "&seed=${SEED:-1}&see=all&from=$r$Q" "$t" $S/ct$I.png "bone(H,'${BN:-chest}')" "window.__al.chef.h" "$v" "${JS:-1}" > $S/ct$I.log 2>&1 ) & L="$L $S/ct$I.png"; I=$((I+1)); done; wait
rm -f $O; python3 -I $S/gridn.py $O 1 ${WD:-1920} $L; for ((k=0;k<I;k++)); do head -c 700 $S/ct$k.log; done
