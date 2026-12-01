#!/bin/sh
# sheet.sh <framesDir> <out.jpg> <from> <to> <step> <cols> <cellWidth> : a contact sheet of consecutive video frames (numbered)
d=$1; out=$2; from=$3; to=$4; step=$5; cols=$6; w=$7; files=""
i=$from; while [ $i -le $to ]; do f=$(printf "%s/f%05d.png" $d $i); [ -f $f ] && files="$files $f"; i=$((i+step)); done
montage -label '%t' -pointsize 11 $files -tile ${cols}x -geometry ${w}x+2+2 -background '#111' -fill white $out
