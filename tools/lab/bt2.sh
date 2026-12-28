#!/bin/bash
# bt2.sh <seed>: traces of the swing and of the dive, and their table
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/main; D=$S/wtb/main/docs
(timeout 100 node $S/w/blowtrace.cjs $D $1 2 0 none 0 1.5 -0.7 0.1 > $S/t2.log 2>&1 & timeout 100 node $S/w/blowtrace.cjs $D $1 3 0 none 0 1.8 -0.7 0.1 > $S/t3.log 2>&1 & timeout 200 node $S/w/blowtest.cjs $D $1 23 .9,.6,.45,.3,.2 > $S/btB.log 2>&1 & wait)
echo SWING; paste -d' ' <(grep -v "^        " $S/t2.log | cut -c1-8) <(grep "^        " $S/t2.log); echo DIVE; grep -v "^        " $S/t3.log; cut -c1-420 $S/btB.log
