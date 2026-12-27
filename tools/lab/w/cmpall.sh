#!/bin/bash
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd /home/user/mouse-game; rm -f $S/cmp.done
( NOMIRROR=1 timeout 900 node tools/light/seecmp.cjs $S/wtb/new/docs $S/seecmp x11 412 883 "&seed=11" 40 1 170 > $S/cmp_x11.log 2>&1 ) & ( NOMIRROR=1 timeout 900 node tools/light/seecmp.cjs $S/wtb/new/docs $S/seecmp w12 1201 677 "&seed=12" 60 1 170 > $S/cmp_w12.log 2>&1 ) & wait; touch $S/cmp.done
