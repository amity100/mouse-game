# Where the work stopped: 2026-12-28, 14:48 UTC (the user asked to pause)

**Paused on purpose.** The hourly task `trig_01PbTTFxGA6UzFkbS8rDqq3Q` is switched off (not deleted). Go on only when the user says so; then switch it on again if the work is to continue after the credits renew.

- **Live:** version 26 = `1798466573-d659`, slug `5741b888-ac5d-46fe-8eb0-f02a1da20bb5` (folder `pub26` in the scratchpad).
- **Finished since, committed on `film-rebuild`, NOT live (will be version 27; VERSION in src/engine/diary.js is already '27'):**
  - the chef's entrance after the flour: his face and whole figure in the picture (src/film/kitchen.js) - it moves the camera
  - clean mouths for everybody (tools/people/portrait.py, cast.py -> public/cast.pack)
  - the light of kitchen, hall and alley baked at `final` (public/light/*.bin); compared with the old light: slightly warmer and cleaner, nothing broken
  - darker plates on the trolley; a real bottom on the flying stockpot (src/film/props.js)
- **Interrupted:** the new sight recording. p1, p2, w1 were done with the new build; p3, w2, u1 were cut off; p4, q1, t1 had not started; then p5, a1, a2, a3 (sights2.sh). `public/light/sight.bin` is STILL THE OLD ONE: without a new one, things may be missing from the picture at the chef's entrance.

## Next steps, in this order
1. `b.sh main`; copy wtb/main/docs to wtb/new/docs; run `sights.sh` whole (about 12 min), then `sights2.sh` (about 4 min); every log must say "done"; `node tools/light/sightpack.mjs $S/sight public/light/sight.bin 2`.
2. `b.sh main`, `b.sh rc`, `checks.sh rc pub27 ghost chase emerge alley`: all must pass (after these changes only two simulated runs of the chef's entrance were made; the full checks have not been run).
3. Update the live page (base_version above; changed files: index.html, new assets/index-*.js, data/{kitchen,dining,alley,sight}.light.txt; remove the old script), send a film or comparison picture, short Hebrew message.
4. Read the speed diary and the comments (at 14:42 UTC: no visit yet with version 25 or 26).

## Seen in the last comparison with the five pictures (widescreen), still open
- hall: more blue night windows and small lights at the sides, dressing in the front corners; the lady with the glass stands stiffly
- kitchen: far walls greyer and emptier than p3-p5 (shelves, pots, steam); front corners emptier; the chef's reach less wild than in p3
- smaller: uproar 4.0 s a hand over a guest's head; storeroom bubble "PRENDI QUESTO!" sometimes over an arm; handB's brows run into his fringe; long flat dark violet planes under sleeves
- nothing yet on the "for max" list

If the scratchpad is gone (new container): helper scripts are in tools/lab; tools/people/build.py needs its data folder again, everything the game itself needs is in the repository.
