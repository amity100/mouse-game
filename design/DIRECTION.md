# TOPO! - the film rebuild: shared direction

One page of truth for everybody who works on the rebuild (branch `film-rebuild`). The old game stays untouched on `faceted-style`
and `v1-before-rebuild`. If something here and something in the code disagree, this page wins; if this page and the owner's words
disagree, the owner's words win.

## What it is
A phone game held upright (design size 412 x 915). A rat with a red scarf escapes from an Italian trattoria. It must feel as if the
player is INSIDE a mad animated feature film that is happening around him: the danger, the comedy and the play are one thing.
Runs in the browser (three.js), on an ordinary phone, at a steady 60 (30 on weak ones).

## The bar
* **Picture:** the owner's reference paintings are the target, strictly: `art/ref_golden.jpg`, `art/ref_night.jpg` (kitchen, rat, chef),
  the dining hall and the alley paintings. Sculpted facets that follow real anatomy and real folds; warm lamp light against deep
  blue-violet shadow; light that really falls, bounces and is blocked; glossy tiles with long streaks of light; haze, shafts, steam;
  something in the foreground; the rat big and beautiful. Not "generic low-poly", never flat light, never empty rooms.
  **Since 26 December the binding targets are the five paintings `art/targets/p1 … p5.jpg`** (two of the night hall, three of the kitchen): "exactly this level". What makes them:
  few large planes of very different sizes with a soft gradient inside each, crisp warm edges, deepest darks a warm red-brown; polished metal where every plane mirrors ONE thing;
  whites are mid-tones (rose, peach, lavender), only their lit edge comes near white; faces half in shade; a dark mauve rat with a ragged golden outline, a big knot in his scarf;
  glazed rose-brown tiles that mirror lamps only, as soft golden streaks of grains; dozens of small lights, glints and crumbs; dense dressing at the foot of everything, haze behind.
  It has to run smoothly on a phone AND a computer: what no lens ever sees is not drawn (`src/look/sight.js`), everything is prepared while the game loads (`src/engine/warm.js`).
* **People:** appealing, clearly designed characters with living faces. Nobody stands like a doll. Weight, breath, gaze, reaction.
  Their movement comes from recordings of real people, then pushed a little, as an animator would.
* **Events:** cause -> effect -> consequence. Everything that flies was thrown, dropped or knocked by someone, for a reason, from a real place.
* **Play:** the player causes the chaos. There is always something to do, he always understands why he was hit, and a daring dodge
  makes the giants wreck their own restaurant.

## The owner's rules (all in force)
1. No slow motion. The only exception: a slight one on blows that must be jumped over or slid under.
2. Never show where a blow will land (no marks, rings or arrows on the floor) and never explain "jump" or "slide" with signs. The act
   must be obvious from the look of the threat: low and wide = jump, at head height with clear air under it = slide, tall = go round.
   Only the tutorial (and the climb after one failure) may show a teaching hand.
3. Everything on the floor looks as if real work left it there. Logical for a restaurant, in the way, never crowded, never a course.
4. No new trolleys, nothing new on wheels.
5. People never pop in, vanish, or pass through walls and furniture. Hits need real contact; a clean dodge is never punished.
6. Frightened people are frightened first and angry second. Two people never react at the same instant or in the same way.
   They throw what is within reach, the way a panicking person does - not on cue like a boss.
7. The scene at the kitchen table where the chef throws dishes stays. So do the storeroom quarrel, the baby, the collapsing table,
   the climb with the chef behind and the leap between the roofs.
8. Generous: about 1.3 s from "I see it" to "I must have moved". Three hearts. A hit returns him close to where he was.
9. Italian shouts with a Hebrew line under them; everything on screen in Hebrew.
10. Original designs only.

## Characters (the cast)
| who | look | temper |
|---|---|---|
| **Topo**, the rat | blue-grey faceted back, cream chest and cheek tufts, big thin ears that glow pink against light, long pink tail, long red scarf with a knot | quick, cheeky, frightened and brave |
| **The chef** (owner) | huge moustache, thick brows, tall hat, white jacket, dark red apron, barrel chest, strong forearms | proud, explosive, desperate |
| **Rosa**, the cook with the head scarf | red scarf round dark bun, white shirt, blue-grey apron, slim | concentrates, then shrieks |
| **Beppe**, the bearded cook | short white cap, beard, round | slow, then clumsy panic |
| **The two storeroom men** | one broad, bearded, sleeves rolled, rolling pin; one young, thin, curly hair, burnt pan | mid-quarrel, hot |
| **Waiters** (two) | black waistcoat, white shirt, dark red long apron; one with a small beard, one clean and lanky | elegant until they are not |
| **The lady in red** | dark hair up with a red flower, gold earrings, off-the-shoulder red dress | in love, then on the chair |
| **The old gentleman** | grey hair and moustache, spectacles, dark suit, red wine | unshakeable |
| **Young man** in shirt and waistcoat, **grandmother**, **lady with a hat**, **man with a hat**, **round uncle** with a napkin in his collar | each with a clear silhouette | eating, talking, laughing |
| **The baby** | a real one-year-old, about 11 units tall sitting, round, romper, two teeth | delighted: a toy! |
| **The cleaner** and **the porter** | work clothes, mop / sacks | startled |

Proportions: stylised adults - head about a fifth larger than life, big clear eyes, strong hands and noses, slim ankles; the feel of a
feature film, not of a toy. 1 unit = 7 cm; a man is about 24-26 units tall, the rat about 3 units high at the shoulder when he runs.

## Light and colour per place
* **Kitchen - golden dusk.** Low sun through the west windows in real shafts, pendant lamps, fire in the oven; shadows violet-blue.
* **Lap / panic** the same room, hotter: more steam, flour in the air, lamps swinging.
* **Storeroom** one lamp and one shaft of light, deep teal darkness; a glowing crack is the way out.
* **Dining hall - night.** Chandeliers, candles, lanterns; blue moonlight and the lit hill town through the arches; reds and gold.
* **Alley "Vico del Forno" - night.** Moon, wet stone, lanterns, lit windows, washing, the chef's shadow on the wall.
* **Roofs** wide, blue, stars, warm windows below; the rats' party lit by a string of bulbs.

## Feel of the rat (controls)
Gestures only. Swipe = he does it NOW. Sideways: a dart that follows the finger (a flick = one step, a long pull = two, keep pulling
and he keeps weaving). Up: jump (hold a moment longer = higher), also in the middle of a dart. Down: slide, for as long as the finger
stays; down in the air = dive into a slide; up out of a slide = pop. Low things can be climbed and run over, legs and chairs squeezed
under, people gone round. A dodge at the last moment gives a kick of speed.

## How it is built
* `src/look/*` sets; light is computed offline (`tools/light`, C++ path tracer) into `docs/light/*.bin` and only shown by the phone.
* `src/world/human.js` the people's rig; `tools/people` builds the cast; `src/world/cast.js` names it.
* `tools/motion` turns recordings (CMU library, free for commercial use, credited in `docs/CREDITS.txt`) into `docs/motion.pack`;
  `src/world/motion.js` plays, blends, warps and grounds them.
* `src/game/*` the clips (scenes). Actions are timed to the rat's arrival, never to a clock.
* Build: `npx vite build` writes `docs/` (committed). Tests: see `tools/` - every scene must run with the autopilot with no fail, and
  every threat must really hit when nothing is done.
