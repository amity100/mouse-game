#!/bin/bash
# b.sh <tree> : builds the working tree $S/wt/<tree> ('main' = the main checkout) into $S/wtb/<tree>/docs (about 2 s)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; D=$S/wt/$T; [ $T = main ] && D=/home/user/mouse-game
[ $T = rc ] && { rm -rf $S/wtb/rc/docs; mkdir -p $S/wtb/rc; cp -r $S/wtb/main/docs $S/wtb/rc/docs && echo "rc = copy of main"; exit; }      # (the release copy: what main's build holds now)
[ -d $D ] || { echo "NO SUCH TREE $T"; exit 1; }
mkdir -p $S/wtb/$T; cd $D; L=$S/w/build_$T.log
if ./node_modules/.bin/vite build --logLevel warn --outDir $S/wtb/$T/docs --emptyOutDir > $L 2>&1; then echo "built $T"; else grep -v "INEFF\|vite-rep\|^$" $L | head -14 | cut -c1-260; echo "BUILD FAILED $T (the old build is still there)"; exit 1; fi
