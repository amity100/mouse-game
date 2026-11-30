#!/bin/bash
# filmsheets.sh <framesDir> <outPrefix> [step=0.3] [from=0] [to=9999] : labelled contact sheets (30 frames each) from frames saved by film.cjs
d=$1; out=$2; step=${3:-0.3}; from=${4:-0}; to=${5:-9999}
cd "$d" || exit 1
ls f*.png | sort | awk -v a=$from -v b=$to -v st=$step '{n=substr($0,2,3)+0; t=n*st; if (t>=a && t<=b) print}' > _sel.txt
rm -f _part_*; split -l 30 -d _sel.txt _part_
for p in _part_*; do k=${p#_part_}; args=""; while read f; do n=${f%%_*}; n=${n#f}; t=$(echo "scale=1; $((10#$n)) * $step" | bc); c=${f#*_}; c=${c%.png}; args="$args -label ${t}s_$c $f"; done < $p
  montage $args -tile 10x3 -geometry 200x444+2+2 -background '#222' -fill white -pointsize 13 -depth 8 "${out}_$k.jpg" && echo "sheet: ${out}_$k.jpg"; done
