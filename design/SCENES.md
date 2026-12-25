# TOPO! - the scenes, re-staged

Read `design/DIRECTION.md` first (the bar, the owner's rules, the cast, the light). This page is for whoever stages an act:
what the owner asked for, what we learned building the first act, the tools, and the script of every act.
**The reference is the kitchen's second half: `src/film/kitchen.js`** (the ride on the tray, nose to nose with the pastry cook,
the chase filmed from the front, the racks). Read it whole before you write a line. Yours must be at least as good.

## 0. The one sentence
The player is INSIDE a mad animated feature film: he causes the chaos, the giants wreck their own restaurant trying to get him,
and every second of it is something he does, sees coming, and understands.

## 1. What makes a scene good here (learned the hard way)
1. **Write it as a film scene first.** Who wants what? What is the turn? What is the picture everybody will remember? (kitchen: a
   white "ghost" rat nose to nose with a giant pastry cook, both terrified.) One such picture per act at least, and a face that
   comes down to the rat's lens every 4-5 seconds. Then put the play into it - not the other way round.
2. **Cause -> effect -> consequence, all on screen.** He knocks the jar -> it rings -> they fall silent -> one bends down and looks.
   A miss breaks something, and that is the next obstacle. Nothing falls, moves or appears without somebody or something doing it.
3. **One thing to do at a time, always something to do.** A threat about every 0.9-1.3 s, never two answers at once; the kinds
   alternate (round it - over it - under it - round it); between the big ones small choices (a daring line of cheese close past
   something). Never crowded, never a row of props: each thing is where real work left it, and really in the way.
4. **It must be readable without any sign.** Low and wide = jump. At head height with clear air and light under it = slide. Tall =
   go round. A man's whole body tells what is coming at least a second before: eyes, the weight going back, the arm.
5. **People react one after the other, frightened first, angry second.** Surprise is a sequence: sees - does not believe it - eyes
   go wide - the cry - the body jumps - then he does something stupid. Use `h.feel()` and `stare()` in close shots.
6. **The lens is part of the play.** Low and close to him. From the front when something is after him (his frightened face, the
   giant behind him). Shot and reverse shot when two see each other. A cut is better than a flight through furniture. Whip round
   only when he has nothing to do. The rat is never hidden: not by a leg, a table, a bubble, a man's back. A lens move never
   turns left and right round while the finger is busy (from the front the finger is mirrored by the game itself).
7. **Nobody and nothing blocks the lens or the way by accident.** Bystanders stand with their backs to the counters or walls. Who
   has done his part leaves the picture by himself, behind the lens.
8. **Timed to him, never to a clock.** Everything hangs on `tti` (seconds until he is there), so that it is right at every speed
   and after every retry.
9. **Fair.** What you see is what hits you; a clean dodge is never punished; what he has got past stays past. About 1.3 s from "I
   see it" to "I must have moved". After a hit he starts again a second or two before the thing that hit him, in the picture.
10. **Look at it.** You are done with a moment when you have looked at the frames (not at the code) and it would hold its own as a
    still from a feature film. Look at stills every 0.1 s around every hit and every cut, and at a 15 fps strip for the movement.
    Feet that slide, hands that do not touch what they hold, a stiff pause, a prop floating in the air, a leg through a table:
    not finished.

The owner has rejected, in his own words: obstacles that look "amateur", "messy", "crowded", "as if put there for the game", or
that "do not really disturb"; people who stand like dolls, "suddenly disappear", or throw on cue like a boss; hits without contact;
arms bent backwards; bodies through walls; scenes that play themselves; "a question mark what the right act is".

## 2. The tools
### A person: `src/film/actor.js`
`const a = new Actor(game, h, { voice, seed, rest, worker })` - `h` from `game.cast.<name>()` (or one of the kitchen's crowd).
`enter(x, z, heading, clip)` a cut: only while nobody is looking there. `leave()`. `update(dt)` once a frame, last.
`play(name | [names], { fade, marker, by, then, mask, root: 'stay' })` the first of the clips that exists; `marker` + `by`: that
mark of the clip comes in `by` seconds. `say(text, { key, at: [x, y], quiet, power, role })` a shout in a bubble, once per key.
`look(point)` eyes and head follow; `stare(point)` the whole face, for close-ups. `h.feel('fear' | 'rage' | ..., k, time)` the face.
`hold('R', mesh, HOLD.pan(reach))`, `letGo('R', 'pan', { v })` it becomes a real body. `pursue(path, s, gap, dt, { lat, style, base,
max })` runs after him. `blow(path, { s, id, lanes | aim: 'player', kind, clip, time, tool, step, y, from, until, how, onWind, onHit })`
**a blow where his hand really is**; `discBody`, `barBody`, `legsBody`, `handsBody` say what of him hurts.
`a.m` is the Mover (`src/world/motion.js`, read its header): `walkTo, walkAlong, turnTo, hit, handTo, bothHands, lean, flinch, sitOn ...`
The movements there are: `node tools/motion/list.mjs` (length, marks, reach); look at any of them with
`?motion=<clip>&body=chef&nogame=1`. More are being made; ask for what you need (section 5) and use a fallback meanwhile.
People: `?people=<name|all>&expr=fear&pose=&nogame=1`.

### Things: `src/film/stage.js`
`Solid` something in the way (boxes, may move with `tti`, may be a ramp, may be climbed: `top`, may be smashed: `soft`), `Falling` a
thing that lets go and comes down (a real body, hits only by contact), `Blow` a person's blow, `Stack` a pile that bursts,
`propMesh`, `mesh(fn)`, `win`. Real bodies: `src/game/debris.js` (`game.debris.spawn / toss / blast`, `KINDS`, `Toppling` for
something tall that goes over). Sets of props to build from: `src/world/facetprops.js` (`F`), `src/world/props.js` (`PR`),
`src/game/lapkit.js` (`K`), `src/game/dinekit.js`, `src/film/props.js`.

### Clips, lens, rat
`RunClip` (a stretch he runs: path, speed, hazards, camKeys, onEnter/onUpdate/onCam, `pose`, `place`, `pace(s)`), `CineClip` (a shot:
short, never longer than it is good; the player may skip). `game.director`: the rig's numbers are in each clip's camKeys; `free(...)`
places the lens by hand; `cut()`, `impact(k)`, `punch`, `headingInit = false` when the shot before was free.
Filming from the front: `yaw: Math.PI` in the camKeys (see FRONT in kitchen.js). `game.stop(0.05)` a hit-stop.
The rat: `mouse.setState(...)`; see `?rat=all&nogame=1` for what he can do; `mouse.lookBack`, `mouse.override = (p) => { p.eye; p.brow; p.mouth }`.
**The lanes are 3.0 apart** (`L.lane` is set to 3 when the game starts; read it at call time, not at import). His right is +.

### Pitfalls already paid for
* A tool in a fist lies along the hand's x axis: use `HOLD.pan(reach)` for the right hand, `a.tip('R', [..])` for the tool's end.
* `debris.blast(x, y, z, r, power)` takes numbers. One NaN and everything loose is gone.
* `game.quiet = true` in every clip, or the crowd shouts into your scene.
* Things that fall must fall towards him and stay in their line, or they roll along beside him and hit him after he dodged.
* People taken from the kitchen's crowd are skipped by the crowd while `h._film` is set (Actor does that).
* `Lying` obstacles need a FacetBuilder mesh; a FB (`src/look/facet.js`) has uv only with `new FB(seed, true)`.
* The light of a set is baked: a static thing you add or move needs a new bake (`tools/light`, three steps, see section 3); a thing
  you build in `src/film` is lit by the probes and needs none. Anything that moves or breaks must not be in the baked set.
* MeshStandardMaterial only, at most 15 varyings. No new textures if a painted facet can do it.

### Budget (a phone)
At most about 130 draw calls and 550,000 triangles in a frame, shadows and reflections included, at the high tier
(`w/cost.sh`); 8 people near at once. Merge what never moves apart. Nothing allocated per frame in update loops where it is easy to avoid.

## 3. How to work
Your own branch and working tree (`$S/wt/<tree>`). Build, film and test only with the scripts in `$S/w/` - they queue for the machine's
few cores, so run them freely in parallel but do not start browsers any other way:

    b.sh <tree>                                             build (2 s)
    k.sh <tree> <name> "&from=<clip>|t1,...,t8" ...           stills -> $S/shots/<name>/sheet_a.png (look at them with Read)
    vid.sh <tree> <name> 15 "<from> <to> &seed=1&from=<clip>"   film -> $S/vid/<name>.mp4 (then a strip of frames with ffmpeg)
    sim.sh <tree> "&from=<clip>" 1 2 3                        the autopilot plays to the end: no fails, no errors
    sim.sh <tree> "&from=<clip>&nobot&lives=99" 1             nobody plays: every threat must hit
    probe.sh <tree> "&seed=1&from=<clip>" "1,2" "<js: a, g>"   any value at any moment (your film: g.film.<name>)
    top.sh, cost.sh                                         a fixed camera / plan view; what a frame costs

Light: `node tools/light/dump.cjs $S/wtb/<tree>/docs $S/oven_<tree> kitchen|dining|alley`, then
`OVEN_PNG=1 node tools/light/oven.mjs $S/oven_<tree> <place> $S/bake public/light/<place>.bin draft 3`, then build again. Only when you
changed a set. (The storeroom is part of the place `kitchen`.) The final bakes are made at the end, by the lead.

Commit often to your branch, small steps, with a message that says what one now sees. Never push, never touch `docs/`, never change
what an exported function of `src/film/{actor,stage,props}.js` does for others (add new ones, or options with the old default).
Your act lives in its own file `src/film/<act>.js`; the hook in `src/game/story.js` / `chaos.js` / the old act's file stays a few lines.
Get others' news with `git merge film-rebuild` (also `film-motion`, `film-people`, `film-rat`). Leave the old act's file in place, unhooked.

## 4. The acts
Every act's owner words are in `$S/usermsgs.txt` (numbers = messages). Times are guides. Improve anything if the film gets better.

### ACT I - THE KITCHEN, first half (#3, #55, #57, #60, #65, #70, #71, #73, #113, #114, #118)
Opening, the finger's lesson, the first run (people begin to notice after about 10 s), the climb by chair, the table with the chef.
By the lead.

### ACT II - THE KITCHEN, second half: done (`kitchen.js`): the bowl, the tray, the ghost, the chase, the racks, and through the door.

### ACT III - THE STOREROOM, "La dispensa" (#65, #67, #70, #72, #73, #91) - about 22 s
Now: `src/game/storeroom.js`, clips `escape`, `storeroom`, `gap`. The set: `src/look/storeroom.js` (room x 28..96, z 138.6..286, h 36;
the corridor x 49..75, z 24..138 is part of `src/look/set.js`).
*The owner:* two men are already in the middle of a quarrel, a real Italian one, varied and natural; they notice him at different moments,
are frightened out of their wits, and attack in panic; every blow can be dodged; the low blow can be jumped as well as slid under; their
voices get louder as he comes nearer; the way out is a gap that looks natural.
1. **The corridor (5 s).** The door swings to behind him: the kitchen's noise is suddenly far away. Dark, one lantern swinging. Far ahead a lit
   doorway, two figures waving their arms, two voices. In his way what fell off the stores: two or three things, one at a time.
2. **Under the shelf (4 s).** The turn from chaos to stealth. He slips in under the lowest shelf along the wall and runs there on tiptoe, the lens
   beside / before him: between jars and baskets, close by, the two men's boots and calves, stamping, turning, the shadows of their hands on the
   floor, the whole quarrel right over our heads. Small obstacles of a storeroom (a jar on its side, a string of garlic hanging low, a
   **mousetrap** with a fine piece of cheese). Then a snap, or a jar that rolls and rings - his own doing. The quarrel stops in the middle of a word.
   Nothing. Four boots turn. And a huge face comes down, upside down, right in front of the lens.
3. **The panic (7 s).** He shoots out between them. The bearded one: the rolling pin, from above. The young one: both hands, on his knees. Both at once for
   the same tile: their heads meet (`bump_a` / `bump_b`), stars, one sits down. The pin low from the side (over it or flat under it) - it goes on into the leg
   of the big shelf.
4. **The dominoes (5 s).** A crack. The shelf leans. From the front: the rat running at us for his life, behind him shelf after shelf goes over
   against the next with everything on it - jars, sacks, hams, bottles - and out of the dust the great wheel of Parmesan, taller than he is by five times,
   rolling after him down the aisle. Round a barrel, under a shelf that has stuck across the way, over a rolling salami.
5. **The way out (2 s).** The last shelf's corner has gone through the old boarded-up arch in the end wall: a hole, gold light, music. He is through. The cheese is not:
   it jams the hole like a cork, and from behind it, very small: "TOPO!!!".

### ACT IV - THE HALL, "La sala" (#73, #79, #81, #91, #98, #101, #115-117) - about 38 s
Now: `src/game/dining.js`, clips `emerge`, `feet`, `chairs`, `baby`, `uproar`. The set: `src/look/dining2.js` + `diners2.js` (hall x -48..88, z 290..560, h 74; the door at
x 39, z 560). The picture to reach is the owner's painting (`$S/ref08.png`).
*The owner:* exactly the picture; people walk naturally and nearly step on him; somebody gets up and the chair comes back into his way; many tables; time to
react; a baby takes him for a toy and crawls after him under the table for a while, with baby sounds, and the slide saves him; then an adult sees what
she is after: "TOPO!", uproar, a table goes over and everything on it - readable, in order, a pleasure to play, never a heap; a waiter with a mop at the
door; no arrows. He called earlier versions "messy", "not built so that one can play and enjoy it".
1. **Wonder (3 s).** Quiet. He puts his nose out of the hole behind a flower pot. The lens rises from his ears: candles, chandeliers, the lit hill town in the arches, an
   accordion, laughter. He forgets for a moment that he is in danger. A shoe comes down beside his nose.
2. **Among the feet (8 s).** Not a course: an evening. The rhythm of legs: a waiter strides across with a covered dish, a couple comes arm in arm, a lady steps back
   without looking; a man gets up for a toast and his chair slides back - under it or round it. Someone's napkin floats down over him: for three
   seconds a white napkin runs through the best restaurant in town, and an old gentleman puts down his glass and takes off his spectacles.
3. **The tent (10 s).** In under the cloth of the long table: warm red light through it, two rows of knees and shoes, a foot that rubs another's calf, a hand that lets a crust fall.
   And the baby, sitting, two teeth, enchanted. From the front: he runs at us, she crawls after him, slapping her hands down left, right, left, squealing with joy. She gets
   him by the tail: nose to nose, she beams, he does not. A swipe, and he is out of her fist. The last pounce: flat, under the table's stretcher.
4. **The lady (2 s).** The cloth goes up. An elegant face, upside down, earrings hanging the wrong way: "Tesoro, dove sei ..." - and she sees who is
   looking at her. The scream; then the whole room.
5. **Uproar (12 s).** Up the chair, onto the long table: down the white cloth between candles, glasses and plates while everybody leaps back; a fork, a napkin, a hat comes down for him; a
   man takes hold of the cloth and pulls - the whole set table comes at him, in order: round the tureen, over the bread, under the candelabra that leans across.
   The table's end gives way, and he rides the cloth down like a slope with the crockery of eighty covers behind him (from the front).
   The floor. The door. The waiter with the mop: over it, between his legs, out into the night.

### ACT V - THE ALLEY AND THE ROOFS, "Vico del Forno" (#92-101, #103) - about 45 s
Now: `src/game/alley.js`, clips `out`, `alley`, `climb`, `chefup`, `climb2`, `leap`, `cheer`. The set: `src/look/alley.js` (origin x 1400). The picture: `$S/userimgs/09_2026-12-07T0727.jpeg`.
*The owner:* the chef comes out, out of his mind: he has ruined his restaurant (in Italian, with the Hebrew under it); a winding climb over pipes, air conditioners, sills; the
chef climbs after him like a furious human being, right behind him, all but catching him every second; never through a wall; serious, cinematic; and **he said the climb plays itself: the player must
really do it**; then a hard leap between the roofs with an interesting twist, and on the other side the rats cheer.
1. **The door (5 s).** Cold blue quiet, dripping. The door bursts off its hinge. The rant. He means it, one is almost sorry for him.
2. **Up (14 s).** Filmed from above him, looking down: his face, under it the chef's face, under that the lane, very far. Every hop is the player's: three ways up side by side (pipe, sills, pipe),
   left and right he leaps between them, up he leaps to the next hold, flat he lets something pass. A pan clangs on the pipe where he was. A shutter bursts open: an old woman in curlers, "MA CHE
   SUCCEDE?!" - with a flower pot. The chef's hand closes round the pipe a hair below his tail. The air conditioner the chef hangs on comes off the wall, with the chef.
3. **The line (6 s).** Across the alley on a washing line, among sheets and enormous underpants, the chef hand over hand behind him, making it leap: over the wave, under the wet sheet.
4. **The roofs (12 s).** Running on tiles that slide away, chimneys, aerials, a skylight that opens, the whole blue town. The edge. The leap (the twist: he jumps INTO the last washing line, it stretches under
   him like a bow - and lets go).
5. **The end (6 s).** The chef leaps too. One awning, two awnings, three - and the fishmonger's ice. He looks up. He begins, against his will, to laugh? Or shakes his fist. On the far roof thirty rats go wild.

## 5. What you need from others
Write it in `design/WANTED.md` in your branch (movement, person, prop, sound, spoken line with its role) and tell the lead in one message; go on with a stand-in.
Spoken lines: Italian, short, in capitals; those that exist are in `src/game/lines.js`; new ones are recorded together at the end.
