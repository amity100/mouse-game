#!/bin/bash
# kw.sh <tree> <name> "<query>|<t1,...>" ... : like k.sh, but a wide picture (computer), 1200 x 677
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; O=$S/shots/$2; shift 2; mkdir -p $O; rm -f $O/*; cd $S/wtb/$T; i=0; L=(a b c d e f); export VW=${VW:-1200} VH=${VH:-677}
for a in "$@"; do n=${L[$i]}; q="${a%%|*}"; t="${a#*|}"; $S/w/slot.sh timeout 280 node $S/frameat.cjs "$(case "$q" in *seed=*) ;; *) echo "&seed=1";; esac)$q" "$t" $O/$n "" "g=>1" > $O/$n.log 2>&1 & i=$((i+1)); done; wait
grep -il "error" $O/*.log | head; ls $O/*.png
