#!/bin/bash
# go.sh: build the rat, pose him sitting, draw him (under the last drawing)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd /home/user/mouse-game
node tools/rat/build.mjs --out=public/rat.pack 2>&1 | grep -v "corners, off flat\|INSIDE OUT. mouth" | tail -n 4
cp $S/st/dump.mjs tools/rat/_dump_tmp.mjs; node tools/rat/_dump_tmp.mjs $S/st/b.json ${1:-poster} ${2:-0.8} 2>&1 | grep -v "^verts"; rm -f tools/rat/_dump_tmp.mjs
[ -f $S/st/now.png ] && cp $S/st/now.png $S/st/was.png || cp $S/c4.png $S/st/was.png
$S/bl/v/bin/python -I $S/st/draw.py $S/st/b.json $S/st/now.png && python3 -I $S/gridn.py $S/c6.png 1 1800 $S/st/was.png $S/st/now.png
