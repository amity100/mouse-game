#!/bin/bash
# nearcook.sh <out.png> <t> "<role>|<yaw,pitch,dist,fov;...>" ... : cooks of the crowd close up, two views each (yaw = world)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$1; t=$2; shift 2; I=0; L=""; Q=${QQ:-"&seed=1&see=all"}
for a in "$@"; do r=${a%%|*}; v=${a#*|}; rm -f $S/nc$I.png; ( cd $S/wtb/main; CW=${CW:-420} CH=${CH:-460} NOSLOT=1 timeout 250 node $S/w/near.cjs $S/wtb/main/docs "$Q" $t $S/nc$I.png "bone(H,'${BN:-chest}')" "(g.crowd||a.__crowd||window.__crowd).workers.find((w) => w.role === '$r').h" "$v" "H.skin.visible=true;H.farLod=false;''" > $S/nc$I.log 2>&1 ) & L="$L $S/nc$I.png"; I=$((I+1)); done; wait
python3 -I $S/gridn.py $O ${COL:-2} ${WD:-840} $L
