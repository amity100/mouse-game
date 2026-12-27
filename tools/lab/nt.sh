#!/bin/bash
# nt.sh "<js1>;;<js2>": the chef at night in four places -> c6.png, a row per variant
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="$1"; cd $S/wtb/main; export NOSLOT=1
v() { VW=412 VH=915 timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "$1" $2 $S/$3 "$J" > $S/$3.log 2>&1; }
rm -f $S/n[abcd]_?.png
v "&seed=1&from=climb2" 7.0 na & v "&seed=1&from=climb" 5.0 nb & v "&seed=1&from=climb2" 4.5 nc & v "&seed=1&from=cheer" 3.0 nd & wait
grep -h -i "shader\|error" $S/n?.log | grep -v undefined | head -5 | cut -c1-300
n=$(ls $S/na_?.png | wc -l); L=""; for ((i=0;i<n;i++)); do for k in a b c d; do L="$L $S/n${k}_$i.png"; done; done; python3 -I $S/gridn.py $S/c6.png $((n>1?8:4)) 300 $L
