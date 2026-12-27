#!/bin/bash
# top.sh <tree> <outprefix> <t> "x,y,z,tx,ty,tz,fov[,near];..." [w] [h] [extra query] : any fixed camera at the moment t (plan views: same x and z in both points, near = 112-134 cuts the ceiling off)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; shift; cd $S/wtb/$T; $S/w/slot.sh timeout 280 node $S/top/top.cjs "$@"
