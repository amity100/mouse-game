#!/bin/bash
# k.sh <tree> <name> "<query>|<t1,t2,...>" ... : stills (up to 8 per run; seconds after the start of the run or of &from=<clip>; the autopilot plays) -> $S/shots/<name>/sheet_a.png, sheet_b.png ...
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; O=$S/shots/$2; shift 2; mkdir -p $O; rm -f $O/*; cd $S/wtb/$T; i=0; L=(a b c d e f)
for a in "$@"; do n=${L[$i]}; q="${a%%|*}"; t="${a#*|}"; $S/w/slot.sh timeout 280 node $S/frameat.cjs "$(case "$q" in *seed=*) ;; *) echo "&seed=1";; esac)$q" "$t" $O/$n "" "g=>1" > $O/$n.log 2>&1 & i=$((i+1)); done; wait
for ((j=0;j<i;j++)); do n=${L[$j]}; grep -i "error" $O/$n.log | cut -c1-300 | head -4; done
cd $S; for ((j=0;j<i;j++)); do python3 -I $S/sheets.py $O/ ${L[$j]}:8; done; ls $O/*.png | grep sheet
