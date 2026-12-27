#!/bin/bash
# skf.sh "<js1>;;<js2>": faces everywhere: chase 4.5, cake 1.6, storeroom 4.0, emerge 3.0, uproar 3.2 -> c7.png
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="$1"; cd $S/wtb/main; export NOSLOT=1; rm -f $S/f[abcde]_?.png
v() { VW=1201 VH=677 timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "$1" $2 $S/$3 "$J" > $S/$3.log 2>&1; }
v "&seed=1&from=chase" 4.5 fa & v "&seed=1&from=cake" 1.6 fb & v "&seed=1&from=storeroom" 4.0 fc & wait; v "&seed=1&from=emerge" 3.0 fd & v "&seed=1&from=uproar" 3.2 fe & wait
grep -h -i "shader\|error" $S/f[abcde].log | grep -v undefined | head -5 | cut -c1-300
python3 -I - <<'PY'
from PIL import Image
import glob
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
def c(p,b,h=330):
    im=Image.open(p).convert('RGB'); W,H=im.size; k=im.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H))); return k.resize((int(h*k.width/k.height),h),Image.LANCZOS)
rows=[[c(S+'refs/p3.png',(.50,.0,.95,.62)),c(S+'refs/p5.png',(.55,.0,.98,.62)),c(S+'refs/p2.png',(.10,.20,.36,.62)),c(S+'refs/p1.png',(.0,.10,.30,.60)),c(S+'refs/p2.png',(.78,.18,1.0,.6))]]
n=len(glob.glob(S+'fa_?.png'))
for i in range(n): rows.append([c(S+'fa_%d.png'%i,(.28,.0,.62,.62)),c(S+'fb_%d.png'%i,(.30,.0,.80,.75)),c(S+'fc_%d.png'%i,(.0,.0,.60,.85)),c(S+'fd_%d.png'%i,(.15,.0,.68,.5)),c(S+'fe_%d.png'%i,(.15,.0,1.0,.6))])
W=max(sum(k.width for k in r) for r in rows); o=Image.new('RGB',(W,330*len(rows)))
for y,r in enumerate(rows):
    x=0
    for k in r: o.paste(k,(x,330*y)); x+=k.width
o.save(S+'c7.png'); print(o.size)
PY
