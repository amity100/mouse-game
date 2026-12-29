#!/bin/bash
# perfs.sh <docs> <samples> "<from> <t>" ... : perf.cjs at each of these moments, one line each
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad
D=$1
N=$2
shift 2
for q in "$@"; do
  set -- $q
  timeout 100 node $S/w/perf.cjs $D "&from=$1" "$2" $N 2>&1 | grep clip: | cut -c1-240
done
