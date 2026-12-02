#!/bin/bash
# tools/face/iter.sh <head> <castName> <tag> [sim=2,24] [build=1] : build ONE head into $W/<tag>.pack, copy it to docs/, render the night
# beauty (hi + .lo) and the phone crops, and montage them to $W/<tag>/all.png.   W = work folder (default preview/face/work)
set -e; cd "$(dirname "$0")/../.."; T=tools/face
H=$1; C=$2; TAG=$3; SIM=${4:-2,24}; W=${W:-preview/face/work}; mkdir -p $W
if [ "${5:-1}" = 1 ]; then node tools/sculpt/build.mjs head.$H --out=$W/$TAG.pack | grep -v "^   hair"; fi
cp $W/$TAG.pack docs/models.pack
node $T/render.cjs $C $W/$TAG beauty,phone $SIM 0 all
node $T/render.cjs $C $W/${TAG}_lo beauty $SIM 1 34
python3 $T/mont.py $W/$TAG/all.png 420 $W/$TAG/beauty_34_shout.png:shout $W/$TAG/beauty_34_neutral.png:neutral $W/$TAG/beauty_front_neutral.png:front $W/$TAG/beauty_front_shout.png $W/$TAG/beauty_side_neutral.png:side $W/${TAG}_lo/beauty_34_neutral.png:.lo $W/$TAG/phone_med_head.png:med $W/$TAG/phone_low_head.png:low
