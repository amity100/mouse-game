#!/bin/bash
# fl2.sh "<js2>;;<js3>": the floors in three upright moments and one wide one -> sheet c6.png (one row per variant)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="$1"; cd $S/wtb/main; export NOSLOT=1
v() { VW=$1 VH=$2 timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "$3" $4 $S/$5 "$J" > $S/$5.log 2>&1; }
rm -f $S/f[abcd]_?.png
v 412 915 "&seed=1&from=emerge" 3.4 fa & v 412 915 "&seed=1&from=chase" 9.4 fb & v 412 915 "&seed=1&from=storeroom" 4.0 fc & v 900 508 "&seed=1&from=feet" 0.8 fd & wait
grep -h -i "shader\|error" $S/f?.log | grep -v undefined | head -5 | cut -c1-300
$S/bl/v/bin/python -I - <<'PY'
from PIL import Image
import glob
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'; rows=[]
n=len(glob.glob(S+'fa_?.png'))
for i in range(n):
    r=[Image.open(S+f'f{k}_{i}.png').convert('RGB') for k in 'abcd']; h=640; r=[q.resize((int(q.width*h/q.height),h)) for q in r]; rows.append(r)
W=max(sum(q.width+6 for q in r) for r in rows); o=Image.new('RGB',(W,len(rows)*646))
for j,r in enumerate(rows):
    x=0
    for q in r: o.paste(q,(x,j*646)); x+=q.width+6
o.save(S+'c6.png'); print(o.size)
PY
