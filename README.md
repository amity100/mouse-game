# TOPO! — The Great Kitchen Escape

A cinematic swipe-runner for phones: a tiny mouse steals a wedge of cheese and has to escape a furious Italian restaurant kitchen.
Level 1 ("La Cucina") is a scripted ~55 second film you play through with swipes: left / right to change lane, up to jump, down to slide.

Everything is generated in code — the 3D set and characters, textures, music, sound effects and voices. There are no asset files to download.

## Play

https://amity100.github.io/mouse-game/

## Develop

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

The build is written to `docs/`, which GitHub Pages serves from the `main` branch.

## Layout

- `src/engine` — renderer and post-processing, adaptive quality, input, particles, procedural textures, audio synth
- `src/world` — the kitchen set, props, the mouse, the human characters, lighting
- `src/game` — the film runner, player controls, camera director, hazards, actors and the level script (`level1.js`)
- `src/ui` — HUD, speech bubbles, title and results screens
- `tools/shot.cjs` — takes phone-sized screenshots at any point of the film (`?shot=1&sim=<clip>,<value>`)
