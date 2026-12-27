#!/bin/bash
# try.sh <out.png> <w> <h> "<scene query>|<t>" "<params 1>" "<params 2>" ... : the same moment with different url parameters, side by side
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$1; W=$2; H=$3; Q="${4%%|*}"; T="${4#*|}"; shift 4; i=0; L=(); N=$(basename $O .png)
for p in "$@"; do VW=$W VH=$H $S/w/slot.sh timeout 200 node $S/w/vary.cjs $S/wtb/main/docs "$Q$p" $T $S/_$N$i "1" > $S/_$N$i.log 2>&1 & L+=($S/_$N${i}_0.png); i=$((i+1)); done; wait; grep -h "error" $S/_$N?.log | head -3; python3 -I $S/four.py $O $W $H "${L[@]}"
