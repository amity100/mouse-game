#!/bin/bash
# skin.sh "<js1>;;<js2>": white shirts and hands under the lamps, upright -> c6.png, a row per variant
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="$1"; cd $S/wtb/main; export NOSLOT=1
v() { VW=412 VH=915 timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "$1" $2 $S/$3 "$J" > $S/$3.log 2>&1; }
rm -f $S/g[abcde]_?.png
v "&seed=1&from=cake" 1.6 ga & v "&seed=1&from=storeroom" 4.0 gb & v "&seed=1&from=chase" 7.4 gc & v "&seed=1&from=chase" 1.6 gd & wait; v "&seed=1&from=emerge" 5.0 ge
grep -h -i "shader\|error" $S/g?.log | grep -v undefined | head -5 | cut -c1-300
n=$(ls $S/ga_?.png | wc -l); L=""; for ((i=0;i<n;i++)); do for k in a b c d e; do L="$L $S/g${k}_$i.png"; done; done; python3 -I $S/gridn.py $S/c6.png 5 400 $L
