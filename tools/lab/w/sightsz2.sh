#!/bin/bash
# sights2.sh : more runs beside the ones there are (nothing is thrown away): the user's own window, and the alley again after a changed lens -> $S/sightz, then sightz.done
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/new; T=/home/user/mouse-game/tools/light/sight.cjs; rm -f $S/sightz.done
run() { MAXS=900 timeout 1200 node $T $S/wtb/new/docs $S/sightz "$@" > $S/sightz/$1.log 2>&1; }
( run p5 384 684 "&seed=8" 4 0.8 ) &
( run a1 412 700 "&seed=1&from=alley" 3 0; run a3 412 760 "&seed=3&from=alley" 4 0.6 ) &
( run a2 768 1024 "&seed=2&from=alley" 3 0.4 ) &
wait; touch $S/sightz.done
