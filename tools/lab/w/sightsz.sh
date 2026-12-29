#!/bin/bash
# sights.sh : all the runs of tools/light/sight.cjs, three at a time (from the build in wtb/new) -> $S/sightz, then sightz.done
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/new; T=/home/user/mouse-game/tools/light/sight.cjs; rm -f $S/sightz.done
run() { MAXS=900 timeout 1200 node $T $S/wtb/new/docs $S/sightz "$@" > $S/sightz/$1.log 2>&1; }
( run p1 412 883 "&seed=1" 4 0; run p3 412 883 "&seed=3" 4 1.5; run t1 768 1024 "&seed=5" 5 0.4 ) &
( run p2 412 883 "&seed=2" 4 0.8; run w2 1201 677 "&seed=2" 4 0.8; run q1 412 700 "&seed=4" 5 0.5 ) &
( run w1 1201 677 "&seed=1" 4 0; run u1 1600 680 "&seed=6" 5 0.4; run p4 412 915 "&seed=7" 4 2.5 ) &
wait; touch $S/sightz.done
