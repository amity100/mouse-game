#!/bin/bash
# sim.sh <tree> "<extra query>" <seed> ... : plays the game to the end without a picture (autopilot), prints clips, hazards, fails, page errors. Add &nobot&lives=99 to see that everything hits when nothing is done
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; Q=$2; shift 2; O=$S/shots/sim_$T; mkdir -p $O; cd $S/wtb/$T
for n in "$@"; do $S/w/slot.sh timeout 280 node $S/simlog.cjs "?sim=99,0&shot=1&seed=$n$Q" > $O/s$n.log 2>&1 & done; wait
for n in "$@"; do echo "== seed $n"; tr '|' '\n' < $O/s$n.log | grep -i "FAIL\|results\|error" | head -${SIMMAX:-20} | cut -c1-260; done
