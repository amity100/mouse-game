#!/bin/bash
# who.sh <out.png> <yaw> "<from>|<t1,...>|<actor>" ...: one row per person of the hall, alone, in his scene (three at a time)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$1; Y=$2; shift 2; cd $S/wtb/main; export HIDE=${HIDE:-1} CW=${CW:-240} CH=${CH:-380} COLS=${COLS:-8}; n=0; L=""
for a in "$@"; do IFS='|' read -r f t w <<< "$a"; n=$((n+1)); L="$L $S/wh$n.png"
 (timeout 240 node $S/w/follow.cjs $S/wtb/main/docs "&see=all&from=$f" "$t" "__dn.A.$w.h" "$Y,${P:-4},${D:-66},${H:-12.8},28" $S/wh$n.png > $S/wh$n.log 2>&1) &
 if [ $((n%4)) = 0 ]; then wait; fi; done; wait; for i in $(seq 1 $n); do grep -v "^\[" $S/wh$i.log | head -3; done
python3 -I - $O $L <<'PY'
import sys
from PIL import Image
a=[Image.open(x) for x in sys.argv[2:]]; w=max(x.width for x in a); o=Image.new('RGB',(w,sum(x.height for x in a))); y=0
for x in a: o.paste(x,(0,y)); y+=x.height
o.save(sys.argv[1]); print(o.size)
PY
