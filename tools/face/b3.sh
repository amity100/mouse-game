#!/bin/bash
# tools/face/b3.sh <tag> head... : build the NAMED heads (two at a time), merge them over public/models.pack into $W/<tag>.pack and copy
# that to docs/ for the renders. Install it with: cp $W/<tag>.pack public/models.pack && npx vite build
cd "$(dirname "$0")/../.."; T=tools/face; W=${W:-preview/face/work}; mkdir -p $W; TAG=$1; shift; args=""
i=0; for h in "$@"; do (node tools/sculpt/build.mjs head.$h --out=$W/b_$h.pack 2>&1 | grep -v "^   hair\|pulled\|models.pack" > $W/b_$h.log) & i=$((i+1)); [ $((i%2)) = 0 ] && wait; args="$args $W/b_$h.pack:head.$h"; done; wait
for h in "$@"; do grep "tris\|rror" $W/b_$h.log; done; node $T/merge.mjs $W/$TAG.pack public/models.pack $args && cp $W/$TAG.pack docs/models.pack
