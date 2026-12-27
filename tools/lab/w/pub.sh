#!/bin/bash
# pub.sh <tree> <out folder> : the page folder for the artifact, from a build
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; D=$S/wtb/$1/docs; O=$2; rm -rf "$O"; mkdir -p $O/assets $O/data $O/audio $O/paint/512 $O/paint/1024 $O/town
js=$(basename $(ls $D/assets/index-*.js | head -1)); css=$(basename $(ls $D/assets/index-*.css | head -1))
cp $D/assets/$js $D/assets/$css $D/assets/*.woff $D/assets/*.woff2 $O/assets/; cp $D/audio/* $O/audio/; cp $D/paint/512/*.webp $O/paint/512/; cp $D/paint/1024/*.webp $O/paint/1024/; cp $D/town/*.webp $O/town/
for n in models cast motion rat kit; do base64 -w0 $D/$n.pack > $O/data/$n.b64.txt; done; for n in kitchen dining alley sight; do base64 -w0 $D/light/$n.bin > $O/data/$n.light.txt; done
sed -e "s/index-[A-Za-z0-9_-]*\.js/$js/; s/index-[A-Za-z0-9_-]*\.css/$css/" -e 's#window.__modelsUrl = [^\n]*#window.__modelsUrl = "data/models.b64.txt"; window.__castUrl = "data/cast.b64.txt"; window.__motionUrl = "data/motion.b64.txt"; window.__ratUrl = "data/rat.b64.txt"; window.__kitUrl = "data/kit.b64.txt"; window.__lightUrl = "data/*.light.txt";#' $S/pubnew/index.html > $O/index.html
grep -n "assets/\|__kitUrl" $O/index.html | cut -c1-240; du -sh $O; find $O -type f | wc -l; ls $O/assets | head; (cd $O && find . -type f -size +3M | xargs ls -la | awk '{print $5,$9}')
cp $S/thumb.jpg $O/thumb.jpg
