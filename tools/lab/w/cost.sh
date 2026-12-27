#!/bin/bash
# cost.sh <tree> "<query>" "<t1,t2,...>" : draw calls and triangles of the frames at those moments (tier high; everything: shadows, mirror, picture)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; O=$S/shots/cost_$1; mkdir -p $O; cd $S/wtb/$1; $S/w/slot.sh timeout 280 node $S/frameat.cjs "&seed=1$2" "$3" $O/c "" "window.__app.gfx.stats" 2>&1 | cut -c1-200
