#!/bin/bash
# vid.sh <tree> <name> <fps> "<from> <to> <query>" ... : films segments and joins them -> $S/vid/<name>.mp4 (about 6-8 s of machine time per second of film at 30 fps: use 15 fps for your own checks)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; N=$2; F=$3; shift 3; O=$S/vid; mkdir -p $O; W=$S/wtb/_v_$N; rm -rf $W; mkdir -p $W; cp -r $S/wtb/$T/docs $W/docs; cp -r /home/user/mouse-game/tools $W/tools; cd $W; i=0; : > $O/$N.txt
for a in "$@"; do set -- $a; nice -n 5 $S/w/slot.sh node tools/video.cjs $O/${N}_$i.mp4 $1 $2 $F "$3" 0 > $O/${N}_$i.log 2>&1 & echo "file ${N}_$i.mp4" >> $O/$N.txt; i=$((i+1)); done; wait
cd $O && ffmpeg -v error -y -f concat -safe 0 -i $N.txt -c copy $N.mp4 && ls -la $N.mp4; rm -rf $W $O/${N}_*_frames; rm -f $O/${N}_[0-9].mp4
