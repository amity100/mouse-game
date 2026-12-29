#!/bin/bash
# loses.sh <docs> <out prefix> "<from> <clip>" ... : lose.cjs for each, one after another
D=$1
O=$2
shift 2
for c in "$@"; do set -- $c; timeout 140 node /home/user/mouse-game/tools/lab/w/lose.cjs $D $1 $2 ${O}_$2 2>&1 | grep -v GL; done
