#!/bin/bash
# probe.sh <tree> "<query>" "<t1,t2,...>" "<js expression; a = app, g = game>" : its value at those moments (autopilot plays)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/$1; $S/w/slot.sh timeout 280 node $S/probe.cjs "$2" "$3" "$4" 2>&1 | cut -c1-1200
