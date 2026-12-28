#!/bin/bash
# ab.sh <old tree> <new tree> : sixteen moments of the game in both builds -> $S/c4.png (old, new, old, new) and how far they differ
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; rm -rf $S/shots/cA* $S/shots/cB*; export VW=412 VH=883 NOSLOT=1
for q in "1:&seed=1|2.0,9.0,16.0,19.2,23.5" "1b:&seed=1&from=sled|1.4,3.2,6.4" "2:&seed=1&from=traffic|1.4,4.0" "2b:&seed=1&from=feet|0.8,2.5" "2c:&seed=1&from=baby|2.6,5.5" "2d:&seed=1&from=uproar|2.6,5.0"; do echo "$1 cA${q%%:*} ${q#*:}"; echo "$2 cB${q%%:*} ${q#*:}"; done | xargs -P 4 -L 1 bash -c '"$0" "$1" "$2" "$3" > /dev/null 2>&1' $S/w/kw.sh
L=$(for k in 1 1b 2 2b 2c 2d; do ls $S/shots/cA$k/*.png | grep -v sheet | sort -V; done); rm -f $S/c4.png; python3 -I $S/gridn.py $S/c4.png 8 240 $(echo "$L" | head -8) $(echo "$L" | head -8 | sed 's#/cA#/cB#') $(echo "$L" | tail -8) $(echo "$L" | tail -8 | sed 's#/cA#/cB#')
$S/bl/v/bin/python -I - $L <<'PY'
import sys
from PIL import Image; import numpy as np
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(int); b=np.asarray(Image.open(f.replace('/cA','/cB')).convert('RGB')).astype(int); d=np.abs(a-b).max(2); print(f[-14:], 'mean %.2f'%d.mean(), 'over 24: %.2f%%'%(100*(d>24).mean()))
PY
