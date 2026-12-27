#!/bin/bash
# big.sh <out.png> <columns> "<from or -> <t> [js]" ... : large upright stills (BW x BH, default 620x1240) side by side; at most 4 pages at a time
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; out=$1; col=$2; shift 2; k=0; L=""; export NOSLOT=1
T=${TREE:-main}
for q in "$@"; do set -- $q; f=$1; t=$2; [ "$f" = "-" ] && Q="&seed=1&see=all" || Q="&seed=1&see=all&from=$f"
  n=$(basename $out .png)_$k; rm -f $S/${n}_0.png
  (VW=${BW:-620} VH=${BH:-1240} timeout 260 node $S/w/vary.cjs $S/wtb/$T/docs "$Q${XQ:-}" $t $S/$n "${3:-1}" > $S/$n.log 2>&1) & L="$L $S/${n}_0.png"; k=$((k+1)); [ $((k % 4)) = 0 ] && wait
done; wait
python3 -I $S/gridn.py $out $col ${BW:-620} $L
