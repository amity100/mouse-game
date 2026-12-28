#!/bin/bash
# crowdcams.sh <tree> <out.png> "<query>" <t,t,...> : the ten people of the kitchen at their stations, each from a lens of his own, at these moments
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; O=$2; Q=$3; I=0; L=""
CAMS="${CAMS:-8,21,-36,-12,15,-54,44;46,21,-36,27,15,-54,44;-42,19,-69,-21,15,-67,44;-5,19,-69,15,15,-67,44;86,20,-48,77,15,-25,44;-72,16,8,-92,11,-15,44;-76,17,6,-106,14,1.5,44;-20,20,3,-30,17,27,46;-60,18,52,-60,15,28,60;16,18,54,16,15,28,60}"
for t in ${4//,/ }; do ( cd $S/wtb/$T; VW=360 VH=420 NOSLOT=1 timeout 250 node $S/w/cams.cjs $S/wtb/$T/docs "$Q" $t $S/cc$I "$CAMS" "1" > $S/cc$I.log 2>&1 ) & L="$L $(for k in 0 1 2 3 4 5 6 7 8 9; do echo $S/cc${I}_0_$k.png; done)"; I=$((I+1)); done; wait
python3 -I $S/gridn.py $O 10 240 $L
