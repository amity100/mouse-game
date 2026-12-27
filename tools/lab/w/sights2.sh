#!/bin/bash
# the two that stopped, once the others are through
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/new; T=/home/user/mouse-game/tools/light/sight.cjs; while [ ! -f $S/sight.done ]; do sleep 3; done; rm -f $S/sight.done2
( MAXS=900 timeout 1200 node $T $S/wtb/new/docs $S/sight p2 412 883 "&seed=2" 4 0.8 > $S/sight/p2.log 2>&1 ) & ( MAXS=900 timeout 1200 node $T $S/wtb/new/docs $S/sight w2 1201 677 "&seed=2" 4 0.8 > $S/sight/w2.log 2>&1 ) & wait; touch $S/sight.done2
