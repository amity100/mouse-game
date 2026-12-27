# The people of the trattoria

These scripts make every person of the game: 25 characters with faces, hair, hands and clothes, each in three levels of detail, on the
one skeleton that all poses, recorded motion and scenes use. The result is one file, `public/cast.pack`.

    recipe (cast.py, guests.py) -> head + body + clothes -> three levels of detail -> public/cast.pack -> src/engine/people.js -> src/world/human.js

## Build

You need a Python with `numpy` and `bpy` (Blender as a module; 5.3 was used), a C++ compiler (`g++`, for `meshtool.cpp`) and a data folder
outside the repository.

    export PEOPLE_DATA=/some/folder                 # raw material, tools and finished people are kept there
    python3 -I tools/people/fetch.py $PEOPLE_DATA   # once: MakeHuman's CC0 assets (about 50 MB of plain text), packed into two .npz files

    python tools/people/build.py                    # everybody whose recipe or tools have changed
    python tools/people/build.py waiterT lady       # these; the others as they were
    python tools/people/build.py --all              # everybody anew (about a minute on four cores)
    python tools/people/build.py --pack             # only write the pack from the finished people
    python tools/people/build.py --all --out=/tmp/x.pack

* The build is deterministic: the same scripts give the same file, byte for byte, also from a fresh data folder.
* Four people are heads on somebody else's body (`share`: elder and manHat wear the gent's suit, ladyHat the lady's gown, youth waiterT's
  shirt and trousers) in their own colours. After a change to an owner build the sharers as well.
* `PEOPLE_JOBS=2` sets how many are built at once (3). `PEOPLE_CHECK=1` prints for every garment how much of it faces outwards (1 = all,
  about .5 = two-sided cloth) and what the far head is made of.
* Only MakeHuman's **assets** are used, and they are CC0. Its source code is AGPL: none of it is here, do not copy any.

## Limits

| | near (`hi`) | room (`mid`) | crowd (`lo`) |
|---|---|---|---|
| triangles, eyes not counted | 10,000 | 3,600 | 1,100 |
| expressions | all | all | none (the usual look of the face is built in) |
| eyes | glossy, they move | glossy, they move | painted caps |

The pack stays under 6.5 MB unpacked (now 6.04 MB, 2.52 MB as a download). A person is two draw calls: one mesh for body, head and clothes,
one for both eyes. `build.py` prints the numbers of everybody.

## The scripts

| file | what it does |
|---|---|
| `fetch.py` | downloads the raw material and packs it |
| `mh.py` | base mesh, morph targets, weights as numpy arrays (`macro`, `target`, `mirror`) |
| `rig.py` | the game's skeleton, and `BodyMap`, which carries a MakeHuman body onto it |
| `head.py` | anatomy -> caricature -> big eyes with real lids -> expressions |
| `portrait.py` | a whole head as one mesh: skin, lips, teeth, tongue, hair, brows, lashes, beard, painted blush and stubble, 17 shapes (left and right apart) |
| `face.py`, `hair.py`, `styles.py` | brows, lashes, moustaches; locks of hair; hairdos, flowers, ribbons |
| `shell.py` | the tailor's dummy: a clean quad skin round the body that knows limb, side and height of every point |
| `garments.py` | the tailor: shirts, trousers, waistcoats, collars, bodices, sashes, bows, shoes, with sculpted folds |
| `trade.py`, `hall.py` | work clothes, hats, kerchiefs, clogs, gloves; Sunday best, spectacles |
| `chef.py`, `cast.py`, `guests.py` | the recipes: the chef; crew, storeroom and baby; the waiters of the hall, the waitress, the guests |
| `far.py` | the crowd model: arms from rings, hands as a palm and blocks, hair as one closed shell, brows as slips |
| `wardrobe.py` | from a recipe to a finished person: colours, layers of cloth, budgets, contact shadows |
| `meshtool.cpp`, `tool.py` | the mesh reducer (symmetric, it keeps the shapes of the expressions) and ray-cast contact shadows |
| `mesh.py`, `pack.py`, `build.py` | a small mesh container; the file format; the build itself |
| `sheet.cjs` | contact sheets through the viewer |

## A recipe

`person(name, ...)` in `cast.py` or `guests.py`. The parts:

* `head`: `base` (a MakeHuman mix: sex, age, weight, muscle), `feat` (its feature targets; more than 1 is caricature), `eye` (size and
  opening of the eyes), `ops` (further caricature: `grow`, `level`, `squash`, `seal`), `size`, `faces` (triangles of skin, hair and the whole head per
  level), `mien` (the usual look of the face), `spec` for the portrait: `scalp`, `brow`, `lash`, `bound` (moustaches), `locks`, `beard`, `stubble`,
  `blushk`, `amp` (how strongly an expression shows).
* `rig`: lengths of the limbs. `look`: widths and depths of the trunk, arms and legs. Joints stay where the recorded motion expects them.
* `wear(T, O, p)`: `T` cuts and sews (`garments.Tailor`), `O.add(name, mesh, hi, mid, lo, on=...)` takes a piece and its triangles per level;
  `on` names the pieces it lies on (it is lifted out of them at every level).
* `col`: colour per material, `0xrrggbb` or `(colour, roughness, metal, kind)`; `iris`; `share`: the owner of the body.

To add somebody: write the recipe, build it, add a line in `src/world/cast.js` and the name to `EVERYBODY` there.

## In the game

`src/world/cast.js` gives everybody by name (`cast.waiterT()`, `cast.lady({ scale: .98, palette: { dress: 0x2a4a8a } })`). `palette` recolours by
material name; `body` and `head` can be mixed. What a `Human` (`src/world/human.js`) can do beyond its 33 pose numbers:

* `h.feel('fear')`, `h.feel({ smile: .5, surprise: .4 }, 1, .3)`: a mood, blended in over a time and kept. Names: `calm smile delight laugh talk
  surprise fear rage anger disgust sad sleepy chew sly curious scream puff`. `h.face = { browUpL: .8, open: .3 }` adds single shapes; `h.talk = 1` speaks.
* `h.hand[0]` (left) and `h.hand[1]`: `grip`, `index`, `thumb`, `spread`, `turn`, `wrist`; `null` leaves it to the pose. Open hands curl by themselves.
* `HQ.alarmed(p, k, t, style, load, h.hand)`: a frightened stand, three kinds (0..2); `load` = the side that carries something.
* `h.reach(side, target, pole)` and `h.step(side, target)`: a hand or a foot exactly there. The point that is brought there is the palm.
* The level of detail follows the size in the picture and is chosen at the moment of drawing, so the first picture after a cut is already right.
  `h.setLod('hi')` fixes it; `{ close: true }` prepares the finest model at once for somebody who starts close to the lens. `LENS` holds the distances.
* The seated crowd (`src/look/diners2.js`) is the same people, posed once and baked: one mesh for all of them far away, twelve places for
  those near the lens, with eyes and an expression.

## Looking at them

    ?people=lady&expr=laugh&pose=stand&light=hall&nogame=1          (&cam=yaw,pitch,distance,height  &lod=hi|mid|lo  &turn=20)

    node tools/people/sheet.cjs <folder of the built game> out.png spec.json

`spec.json` is `{ "w": 400, "h": 480, "cols": 4, "all": { "light": "day" }, "cells": [ { "who": "waiterA", "pose": "carry", "expr": "smile", "yaw": -30 } ] }`. A cell
may have `who pose expr light yaw pitch dist at bone eyeY fov lod label face hands t`. Poses: `rest stand carry sit up reach lunge squat run dive stride point
fist alarm0 alarm1 alarm2 alarmed`. Lights: `kitchen lamp store range window hall aisle alley day` (`day` is neutral and good for judging shapes).

## Learnt the hard way

* **Which way a piece is wound matters.** The material draws both sides, so a piece that is inside out looks right until it stands in the
  sun: then it shadows itself in a pattern of dots. `PEOPLE_CHECK=1` finds it.
* Colours are clean albedo: no painted light, no dirt. Under the candles mustard and cream cloth takes the colour of skin, strong turquoise becomes
  neon, very dark cloth becomes a hole. The loader therefore lifts every cloth to about 80 of 255 in its brightest channel (`lit` in `src/engine/people.js`).
* Skin that lies under cloth is cut away and sunk (`Tailor.hide`); what is left has to reach a ring or two under the hem, or there is a hole.
* The dummy stands with its arms 45 degrees out, the game's rest pose has them hanging: look at sleeves and shawls in both.
* A lip that rolls outwards on a wide smile brings its inner side through the cheek: `portrait.behind` holds it back.
* Judge from the floor. The rat sees chins, hands, aprons, trouser hems and shoes.
