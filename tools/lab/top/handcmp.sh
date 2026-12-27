#!/bin/bash
# handcmp.sh "<js1>;;<js2>;;<js3>": hands.sh, then the hands enlarged, a row per variant -> c7.png
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; timeout 290 $S/hands.sh "$1" 2>&1 | tail -n 3; n=$(ls $S/ga_?.png | wc -l)
for ((v=0;v<n;v++)); do python3 -I $S/crop.py $S/h${v}a.png 1.6 $S/ga_$v.png 0.52 0.12 0.86 0.68; python3 -I $S/crop.py $S/h${v}b.png 1.6 $S/gb_$v.png 0.2 0.12 0.7 0.9; python3 -I $S/crop.py $S/h${v}d.png 1.6 $S/gd_$v.png 0.2 0.0 1.0 0.8;  python3 -I $S/crop.py $S/h${v}c.png 1.6 $S/gc_$v.png 0.3 0.0 0.7 0.8; done > /dev/null; python3 -I - $n <<'PY'
import sys
from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
h=420; rows=[]; n=int(sys.argv[1])
for v in range(n):
    r=[Image.open(S+f'h{v}{k}.png').convert('RGB') for k in 'abcd']; rows.append([i.resize((int(i.width*h/i.height),h)) for i in r])
W=max(sum(i.width+6 for i in r) for r in rows); o=Image.new('RGB',(W,(h+6)*n)); y=0
for r in rows:
    x=0
    for i in r: o.paste(i,(x,y)); x+=i.width+6
    y+=h+6
o.save(S+'c7.png'); print(o.size)
PY
