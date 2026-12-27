#!/bin/bash
# faces.sh [mid|hi] [dist]: the heads of everybody -> fs1.png (kitchen), fs2.png (staff), fs3.png (guests, in the hall's light)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; L=${1:-mid}; Z=${2:-15}; D=$S/wtb/main/docs; cd $S/wtb/main; rm -f $S/fs?.png; export COLS=6
(timeout 280 node $S/w/facesheet.cjs $D $S/fs1.png chef,cookA,cookB,cookC,cookF,pastry,rosa,beppe,porter lamp $L "-35,35" $Z 2>&1 | grep -v "GL Dr") &
(timeout 280 node $S/w/facesheet.cjs $D $S/fs2.png cleaner,handA,handB,waiterB,waiterA,waiterK,waiterT,waitress,baby lamp $L "-35,35" $Z 2>&1 | grep -v "GL Dr") &
(timeout 280 node $S/w/facesheet.cjs $D $S/fs3.png lady,nonna,gent,elder,ladyHat,manHat,uncle,youth,waitress hall $L "-35,35" $Z 2>&1 | grep -v "GL Dr") & wait
