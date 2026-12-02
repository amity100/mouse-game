# Face tools

Scripts for sculpting and judging the heads (tools/sculpt/models/human.mjs, FACES). Run everything from the repo root.
All renders read **docs/models.pack** (not public/): the scripts copy their pack there; `npx vite build` puts public's back.
Work files go to `$W` (default `preview/face/work`).

## The rule: build named heads only, never the whole pack
`node tools/sculpt/build.mjs head.<name>` rebuilds one head (and its `.lo`) and keeps every other model from public/models.pack.
Never run build.mjs without a name: the models in the committed pack were built at different times and several do not match what
the source builds today, so a full rebuild silently changes heads and bodies nobody looked at. For the same reason check that the
chef is still byte-identical after any change to faceV2: `node tools/face/hash.mjs <pack> head.chef` must print
`ef0fb8f3a825` / `2ae92932fed1`.

## Iterate one head
    tools/face/iter.sh handB handB try1            # build head.handB -> $W/try1.pack, render, montage $W/try1/all.png
    node tools/face/views.cjs handB $W/v_handB cookE   # studio: profile, front, panic, back, blink, 5-step .lo jaw sweep, other wearers
Several heads at once: `tools/face/b3.sh <tag> handB cookC` (two builds at a time, merged over public/models.pack).
Install: `cp $W/<tag>.pack public/models.pack && npx vite build`.

Judge a head where the player sees it: the phone crop of the `.lo` head at 30-40 units, not only the close-up.
- `node tools/face/seen.cjs [q] [seed]` - who is on screen for how long, how near, on which LOD (per head name).
- `node tools/face/track.cjs <head> [q] [seed]` - where one head is over the run (clip, s, distance, screen position).
- `node tools/face/render.cjs <cast> <out> phone <clipIndex,s>` - that real frame, cropped on the head. Env: `Q=med,low,high`,
  `SEED`, `SKIN=<hex>` (pick a crowd wearer by skin colour), `CROP=<px>`, `SLOT=handA` (stand the cast member on handA's mark).
- `tools/face/sheet2.sh <head> <vN> "<note>" [otherWearer...]` - the two-row review sheet preview/face/<head>_<vN>.png.

## Line-up
    node tools/face/lineup.cjs $W/lu handA,cookB,cookF,cookD,waiterA,handB,cookE,cookA,cookC,handC med
    python3 tools/face/mont.py preview/face/lineup.png 300 $W/lu/handA_shout.png:handA $W/lu/cookB_shout.png:cookB ...
Every cast member in turn on handA's mark in the real table frame (.lo head, 38 units), hats recoloured the same: each person must
be told apart without the hat colour.

## Other
- `merge.mjs out.pack base.pack a.pack:head.x[,head.y] ...` - take named models (with their .lo) from other packs.
- `hash.mjs <pack> [prefix]` - a hash per model, to prove a model did not change.
- `mont.py out.png <height> img[:label] ...` - a labelled row of images.

## Lessons
- Shut mouths: teeth must stand a quarter of a unit clear of lips, walls and floor of the mouth, or the mesher ties them to
  jaw-weighted skin and a shout tears them into fangs. The same for hair across the mouth (moustache / beard).
- Colours must follow the wearer: use palette-derived materials (blush for noses, a tint towards stubble), not fixed ones.
