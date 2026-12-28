#!/bin/bash
# same.sh <docs a> <docs b> "<from> <t>" … : the same moments of two builds; prints how far the pictures are apart (mean and share of points that differ by more than 24)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; A=$1; B=$2; shift 2; cd $S/wtb/main; k=0; L=""
for q in "$@"; do set -- $q; f="&seed=1&see=all"; [ "$1" != "-" ] && f="$f&from=$1"
  for d in a b; do D=$A; [ $d = b ] && D=$B; while [ $(jobs -rp | wc -l) -ge 4 ]; do sleep 0.5; done; (VW=412 VH=733 NOSLOT=1 timeout 200 node $S/w/vary.cjs $D "$f" $2 $S/same_${d}$k "1" > $S/same_${d}$k.log 2>&1) & done; L="$L $k:$1:$2"; k=$((k+1)); done; wait
python3 -I - $S $L <<'PY'
import sys
from PIL import Image, ImageChops
S=sys.argv[1]
for x in sys.argv[2:]:
    k,f,t=x.split(':'); a=Image.open(f"{S}/same_a{k}_0.png").convert('RGB'); b=Image.open(f"{S}/same_b{k}_0.png").convert('RGB'); d=ImageChops.difference(a,b).convert('L'); h=d.histogram(); n=sum(h); print(f, t, 'mean %.2f'%(sum(i*c for i,c in enumerate(h))/n), 'over 24: %.2f %%'%(100*sum(h[25:])/n))
PY
