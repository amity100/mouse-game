# The lab: scripts for looking at the game while working on it

They expect a scratch folder `$S` with this folder's files in it (`$S/w/*`, `$S/top/top.cjs`, the rest in `$S`), a work tree in `$S/wt/main` or the repository itself (tree name `main`), builds in `$S/wtb/<tree>/docs`.

- `w/b.sh <tree>`: build. `w/k.sh | w/kw.sh <tree> <name> "<query>|<t1,t2>" ...`: stills, upright and wide (`VW`, `VH`).
- `w/vary.cjs`: one moment, drawn again after each piece of js. `w/try.sh`: one moment with different url parameters. `w/top.sh`: fixed cameras.
- `w/sim.sh`: a whole run without pictures. `w/clash.cjs`: bodies through walls and each other. `w/lens.cjs`: what stands before the lens. `w/phone.cjs`, `bootcheck.cjs`, `pausetest.cjs`: a published folder in a phone-sized browser.
- `w/pub.sh <tree> <folder>`: packs a build for publishing (everything binary as text). `w/vid.sh`: films pieces of a run.
- `tone.py`, `pick.py`, `hue.py`: measure pictures. `sheetn.py`, `four.py`, `strip.py`, `crop.py`, `sidebyside.py`: put pictures together.

The five pictures in `art/targets/` are the look to reach (p1, p2 the hall; p3, p4, p5 the kitchen).
