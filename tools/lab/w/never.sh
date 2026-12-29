#!/bin/bash
# never.sh <docs> <from> <clip at which to stop> <every n-th picture> : what is drawn and never seen in a scene, on a phone, a tablet and a very wide screen (waste.cjs three times)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad
sed "s/if (g.state === 'results') return true;/if (g.state === 'results' || g.clip?.name === '$3') return true;/" $S/w/waste.cjs > $S/w/waste_$2.cjs; rm -f $S/wk_[abc].txt
n=3; for v in "384 684 a" "768 1024 b" "1700 700 c"; do set -- "$1" "$2" "$3" "$4"; read W H K <<< "$v"; n=$((n+1)); timeout 290 node $S/w/waste_$2.cjs $1 $n $W $H $2 $4 > $S/wk_$K.txt 2>&1 & done; wait
python3 -I - <<PY
import re
R=[]
for k in 'abc':
    d={}; cur=None
    for l in open('$S/wk_%s.txt'%k):
        m=re.match(r'== (\w+)',l)
        if m: cur=m[1]; continue
        m=re.match(r'\s+drawn (\d+) seen (\d+) \(most (\d+) points\) (\d+) tris\s+(.*)',l)
        if m: d[(cur,re.sub(r'@\S+','',m[5].strip()))]=(int(m[1]),int(m[2]),int(m[4]))
    R.append(d)
for key in sorted(set().union(*R)):
    v=[r.get(key) for r in R]
    if all(x is None or x[1]==0 for x in v): print(key[0],key[1],v)
PY
