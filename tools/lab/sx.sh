#!/bin/bash
# sx.sh <out.png> <width> "<from>" "<t,…6>" "<t,…6>" "<t,…6>" [extra query]: 18 upright moments of one scene
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; unset VW VH; W=${PW:-412}; H=${PH:-883}
rm -rf $S/shots/sx1 $S/shots/sx2 $S/shots/sx3; i=0
for T in "$4" "$5" "$6"; do i=$((i+1)); [ -n "$T" ] && (VW=$W VH=$H NOSLOT=1 $S/w/kw.sh main sx$i "&seed=${SEED:-1}&see=all&from=$3$7|$T" > $S/sx$i.log 2>&1) & done; wait
python3 -I $S/gridn.py $1 ${CO:-6} $2 $(ls $S/shots/sx1/*.png 2>/dev/null | grep -v sheet | sort -V) $(ls $S/shots/sx2/*.png 2>/dev/null | grep -v sheet | sort -V) $(ls $S/shots/sx3/*.png 2>/dev/null | grep -v sheet | sort -V); grep -hi "error" $S/sx?.log | head -3
