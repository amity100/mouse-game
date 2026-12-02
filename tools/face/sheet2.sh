#!/bin/bash
# tools/face/sheet2.sh <head> <vN> <note for the phone panel> [otherWearer...] : the two-row sheet preview/face/<head>_<vN>.png from
# $W/f_<head> (render.cjs beauty,phone with Q=med,low,high), $W/f_<head>_lo (beauty, lo=1) and $W/v_<head> (views.cjs).
# REF = reference image(s) for the last panel (default art/feedback/ref_night.jpg)
cd "$(dirname "$0")/../.."; T=tools/face; W=${W:-preview/face/work}; H=$1; V=$2; N=$3; shift 3; F=$W/f_$H; S=$W/v_$H; alts=()
for a in "$@"; do alts+=("$S/alt_$a.png:other wearer $a (.lo)" "$S/alt_${a}_shout.png"); done
refs=(); for r in ${REF:-art/feedback/ref_night.jpg}; do refs+=("$r:3 REFERENCE $(basename $r)"); done
python3 $T/mont.py $W/_r1.png 440 "$F/beauty_34_shout.png:1 NIGHT BEAUTY head.$H $V - shout" "$F/beauty_34_neutral.png:neutral" "${F}_lo/beauty_34_neutral.png:.lo head, same light" "$F/phone_med_head.png:2 IN GAME q=med $N" "$F/phone_low_head.png:q=low" "$F/phone_high_head.png:q=high" "${refs[@]}" >/dev/null
python3 $T/mont.py $W/_r2.png 330 "$S/profile.png:studio: profile" "$S/front.png:front" "$S/panic.png:panic" "$S/jaw0.png:.lo jaw sweep 0" "$S/jaw1.png:0.3" "$S/jaw2.png:0.6" "$S/jaw3.png:0.9" "$S/jaw4.png:1.2" "$S/blink_lo.png:.lo blink" "${alts[@]}" >/dev/null
python3 - <<PY
from PIL import Image
a=Image.open('$W/_r1.png'); b=Image.open('$W/_r2.png'); w=max(a.size[0],b.size[0]); S=Image.new('RGB',(w,a.size[1]+b.size[1]+6),(20,20,20)); S.paste(a,(0,0)); S.paste(b,(0,a.size[1]+6))
k=2800
if w>k: S=S.resize((k, round(S.size[1]*k/w)), Image.LANCZOS)
S.save('preview/face/${H}_$V.png', optimize=True); print('preview/face/${H}_$V.png', S.size)
PY
