#!/bin/bash
# hands.sh "<js1>;;<js2>": hands and faces of the chef in five places (wide), under the pictures' -> c6.png, a row per variant
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="$1"; cd $S/wtb/main; export NOSLOT=1 VW=1201 VH=677
v() { timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "$1" $2 $S/$3 "$J" > $S/$3.log 2>&1; }
rm -f $S/g[abcde]_?.png
v "&seed=1&from=table" 1.2 ga & v "&seed=1&from=cake" 1.6 gb & v "&seed=1&from=chase" 4.5 gc & wait; v "&seed=1&from=bowl" 7.5 gd & v "&seed=1&from=chase" 8.8 ge & wait
grep -h -i "shader\|error" $S/g?.log | grep -v undefined | head -5 | cut -c1-300
n=$(ls $S/ga_?.png | wc -l); L=""; for ((i=0;i<n;i++)); do for k in a b c d e; do L="$L $S/g${k}_$i.png"; done; done; python3 -I $S/gridn.py $S/c6.png 5 500 $L
