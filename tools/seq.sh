#!/bin/bash
# seq.sh <out.png> <tile e.g. 8x1> <thumbW> name=query ...   : shots from the repo in the CURRENT directory, glued into one contact sheet
# (run it from the root of your own workspace; every query is appended to index.html of ./docs, so build first)
out=$1; tile=$2; tw=$3; shift 3
dir=$(dirname "$out")/_$(basename "$out" .png); rm -rf "$dir"; mkdir -p "$dir"
node tools/shot.cjs "$dir" --w=412 --h=915 "$@" 2>&1 | grep -v "GPU stall" | grep -v "^[A-Za-z0-9_.]*: [0-9]*ms"
files=(); for a in "$@"; do files+=("$dir/${a%%=*}.png"); done
th=$(( tw * 915 / 412 ))
montage "${files[@]}" -tile $tile -geometry ${tw}x${th}+3+3 -background '#222' -depth 8 "$out" && echo "sheet: $out"
