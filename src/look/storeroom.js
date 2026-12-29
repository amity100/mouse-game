// THE STOREROOM (the dispensa at the back): straight on through the open end of the back corridor (set.js leaves it open at
// z = 138, x 52..72). A long, low, warm room in the kitchen's golden-hour look: plastered walls over a stone base, terracotta
// flags, dark timber joists; shelves of flour sacks, jars, wine and cheese wheels along both walls, copper pans and braids of
// garlic and chillies, salami and prosciutto hanging over the sides; three warm pendant lamps down the middle and a small high
// window in the west wall where the low sun comes in (a shaft of dusty gold and its pool on the floor).
// At the foot of the far wall, off to one side and half behind a flour sack, an old patch of boards with one broken: the gap.
// Nothing marks it - it is just there; a breath of light shows inside it only once he is through (draught).
// Built like the game set (src/look/set.js): painted facets, light baked into the vertices, the same palettes.
// Plan (x = east, z = south; the run goes +z down the middle at x = 62, lanes 3 apart):
//   the runway   x 57..67 (+ the rat): never anything on it
//   the flanks   x 44..52 and 72..80: the two men run up and down here - kept clear too
//   the walls    shelves 5 deep, barrels / sacks / crates only against the walls (outside the strip a view down the corridor
//                from the kitchen shows: those are in `walls`, switched on once the lens is through the kitchen door)
import * as THREE from 'three';
import { FB, GEO, rng, sstep, makeFacetMaterial, oven } from './facet.js';
import { blocks, backing, facing, KMASON, KSTONE, WOOD, WOOD_D, WOOD_L, IRON, JARC } from './room.js';
import { ROOM, pan, crate, sack, barrel, bottle, braid, chilli, lantern, shade as pendant, jar as jarOf } from './things.js';
import './kit.js';
import { Rays, Blobs, goldCards } from './fx.js';
import { makeFloor, floorStandIn, mirrored } from './floor.js';
import { thrifty } from './proxy.js';
import { OVEN, ovenWin } from './facet.js';
import { MOOD } from './set.js';
import { run } from '../engine/util.js';
import { flour as dust } from './feet.js';

/** the room's plan, shared with the game script (src/game/storeroom.js) and the layout tool */
export const ST = {
  x0: 28, x1: 96, z0: 138.6, z1: 286, h: 36, cx: 62,
  door: { x0: 52, x1: 72, h: 30.6 },                 // = the corridor's open end (set.js keepS)
  gap: { x: 49, z: 286, w: 4.8, h: 3.4 },             // the broken board: the gap, low in the far wall, west of the middle
  sack: [51.2, 281.6],                                // the flour sack half in front of it (from the middle of the room it hides it)
  lamps: [[62, 28, 162], [62, 28, 204], [62, 28, 244], [64, 28, 276]],
  window: { z: 206, y0: 21, y1: 30, hw: 4.5 },        // high in the west wall: the low sun
  shelvesW: [[146, 166], [178, 198], [222, 242], [258, 278]],
  shelvesE: [[150, 172], [196, 214], [226, 258]],
};
const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** the baked look of a vertex: occlusion towards the floor, the walls and the ceiling; the lamps, the sun's pool; a warm ambient */
function makeShade(bake, M) {
  const AMB = [0.075, 0.052, 0.04];                                         // (the kitchen's warm ambient, a touch lower: a back room)
  return (P, N, C, B, Rg, i) => {
    const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2], floor = ny > 0.93 && y < 0.5;
    let ao = 1;
    if (!floor) ao *= 0.6 + 0.4 * sstep(0, 7, y);
    ao *= 0.66 + 0.34 * sstep(0, 8, Math.min(x - ST.x0, ST.x1 - x, z - ST.z0, ST.z1 - z));
    ao *= 1 - 0.4 * sstep(24, ST.h, y);
    C[i] *= Math.pow(ao, 1.25); C[i + 1] *= ao; C[i + 2] *= Math.pow(ao, 0.8);
    let br = 0, bg = 0, bb = 0;
    for (const l of bake) {
      const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.rad * l.rad * 16) continue;
      const d = Math.sqrt(d2) || 1, ndl = Math.max(0, (nx * dx + ny * dy + nz * dz) / d), f = l.k * (ndl * 0.85 + 0.15) / (1 + d2 / (l.rad * l.rad)) ** 1.5;
      br += l.c[0] * f; bg += l.c[1] * f; bb += l.c[2] * f;
    }
    B[i] = (br + AMB[0]) * ao; B[i + 1] = (bg + AMB[1]) * ao; B[i + 2] = (bb + AMB[2]) * ao;
  };
}

/** (a slice at a time: see look/set.js) */
export const buildStoreroomSet = (M) => run(storeroomSteps(M));
export function* storeroomSteps(M = MOOD) {
  const rd = rng(77), bake = [], wet = [], practicals = [], little = [];          // (little: lanterns and candles, for their streaks in the floor)
  const sh = new FB(11), nf = new FB(12), wf = new FB(14);          // shell (no shadow), the middle's things (cast), floor (wet), the walls' dressing (cast)
  const ground = { ys: [0], list: [] }; nf.ground = wf.ground = ground;
  nf.dent = wf.dent = sh.dent = M.dent;
  const rays = new Rays(40), warm = lin(0xffb868), gold = lin(0xffc070), sunC = lin(0xffc27a), X0 = ST.x0, X1 = ST.x1, Z0 = ST.z0, Z1 = ST.z1, H = ST.h, D = ST.door, G = ST.gap;

  const RM = { ...ROOM }; ROOM.x = ST.cx; ROOM.z = (Z0 + Z1) / 2; ROOM.dir = null;

  // ------------------------------------------------------------------ floor: big worn terracotta flags (the kitchen's own tint)
  const FT = { rects: [[X0, Z0, X1, Z1]], y: 0, place: 'kitchen', map: 1, tile: 3.1667, org: [ST.cx - 1.5833, 140], clay: [1.15, 1.7, 2.3, 1.1], pal: [0xb8623e, 0x97503a, 0xc8784c, 0x7a4034], joint: 0x2a1512, vary: 0.42, tilt: 1.1, polish: 0.92, wet: 0.5, deep: 0.56, mirror: 1.75, name: 'storeFloor' };
  { const n = (a, b) => { let k = 0; for (let x = a; x < b - 0.05; x += 6.5) k++; return k; }; for (let i = 9 * (n(D.x0 - 3, D.x1 + 3) * n(140, Z1) + (n(X0, D.x0 - 3) + n(D.x1 + 3, X1)) * n(Z0, Z1)); i > 0; i--) rd(); }     // (the dressing keeps its random numbers)

  yield;
  // ------------------------------------------------------------------ walls: a stone base course, warm plaster above (the kitchen's palette)
  oven('storeroom', 'spill', [ST.cx, 24, Z0 + 3], 1, { r: 2 });          // (what falls in from the lit passage behind him)
  const C = [ST.cx, 10, (Z0 + Z1) / 2];
  const wall = (map, U0, U1, seed, V0 = 0) => {
    sh.face = C;
    const K = facing(sh, map, U0, U1, V0, H, null, { seed, foot: 5, patch: 0.62, cell: 5, pal: [0x6c5458, 0x86624e, 0xa07854, 0x74585a, 0x5e5460] });
    if (V0 < 12) blocks(sh, map, U0, U1, V0, 12, { keep: K, rowH: 3.9, minW: 5, maxW: 9.5, pal: KSTONE, relief: 0.24, seed });
    blocks(sh, map, U0, U1, Math.max(12, V0), H, { keep: K, rowH: 3.7, minW: 4.8, maxW: 9.5, pal: KMASON, relief: 0.22, fine: 12, seed: seed + 1 });
    backing(sh, map, U0, U1, V0, H, null);
  };
  const west = (u, v, d) => [X0 + d, v, u], east = (u, v, d) => [X1 - d, v, u], north = (u, v, d) => [u, v, Z0 + d], south = (u, v, d) => [u, v, Z1 - d];
  const Wn = ST.window;
  wall(west, Z0, Wn.z - Wn.hw, 101); wall(west, Wn.z + Wn.hw, Z1, 102); wall(west, Wn.z - Wn.hw, Wn.z + Wn.hw, 103, Wn.y1);                // (the window's opening left out)
  blocks(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 0, 12, { rowH: 3.9, minW: 5, maxW: 9.5, pal: KSTONE, relief: 0.24, seed: 104 }); blocks(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 12, Wn.y0, { rowH: 3.7, minW: 4.5, maxW: 9, pal: KMASON, relief: 0.22, fine: 12, seed: 105 }); backing(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 0, Wn.y0, null);
  wall(east, Z0, Z1, 106);
  wall(north, X0, D.x0, 107); wall(north, D.x1, X1, 108); wall(north, D.x0, D.x1, 109, D.h);          // (in pieces: the doorway's edges are clean)
  const BX0 = G.x - 6, BX1 = G.x + 6, BY = 7.6;                                                     // the old patch of boards the gap is in
  wall(south, X0, BX0, 110); wall(south, BX1, X1, 111); wall(south, BX0, BX1, 112, BY);
  sh.face = C;
  // the window: a deep reveal, iron bars, the evening sky
  { const z0 = Wn.z - Wn.hw, z1 = Wn.z + Wn.hw, a = Wn.y0, b = Wn.y1, o = { c: KSTONE[2], r: 0.9, tone: 0.16, face: C };
    sh.quad([X0, a, z0], [X0 - 3, a, z0], [X0 - 3, a, z1], [X0, a, z1], { ...o, c: 0xb8a088, face: [X0, 100, Wn.z] }); sh.quad([X0, b, z0], [X0, b, z1], [X0 - 3, b, z1], [X0 - 3, b, z0], { ...o, face: [X0, -100, Wn.z] });
    sh.quad([X0, a, z0], [X0, b, z0], [X0 - 3, b, z0], [X0 - 3, a, z0], { ...o, face: [X0, 25, Wn.z] }); sh.quad([X0, a, z1], [X0 - 3, a, z1], [X0 - 3, b, z1], [X0, b, z1], { ...o, face: [X0, 25, Wn.z] });
    sh.quad([X0 - 3, a, z0], [X0 - 3, b, z0], [X0 - 3, b, z1], [X0 - 3, a, z1], { c: 0xffc890, c2: 0xffe2b0, e: 1.6, r: 1, tone: 0.05, face: C });
    for (let i = 1; i < 4; i++) nf.add(GEO.box(0.4, b - a, 0.4), { pos: [X0 - 1.2, (a + b) / 2, z0 + i * (z1 - z0) / 4], ...IRON }); }
  // the doorway's reveal through the thick wall, a timber lintel on this side
  for (const x of [D.x0, D.x1]) sh.quad([x, 0, 137.4], [x, 0, Z0 + 0.4], [x, D.h, Z0 + 0.4], [x, D.h, 137.4], { c: KSTONE[1], r: 0.9, tone: 0.16, face: [ST.cx, 10, 138] });
  sh.quad([D.x0, D.h, 137.4], [D.x1, D.h, 137.4], [D.x1, D.h, Z0 + 0.4], [D.x0, D.h, Z0 + 0.4], { c: 0x3a2a20, tone: 0.1, face: [ST.cx, 0, 138] });
  nf.add(GEO.cbox(D.x1 - D.x0 + 6, 2.6, 2.0, 0.4), { pos: [ST.cx, D.h + 1.3, Z0 + 1.0], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.15, mat: 'wood', edge: 2 });

  yield;
  // ------------------------------------------------------------------ THE GAP: a patch of old boards nailed over the foot of the wall,
  // weathered, one of them split and pushed in at the bottom - a dark ragged slot a rat can get through. Nothing points to it.
  {
    const bd = (x0, x1, y0, y1, c, tilt = 0) => nf.add(GEO.box(x1 - x0, y1 - y0, 0.5), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, Z1 - 0.35], rot: [0, 0, tilt], c, c2: 0x8a6a48, r: 0.85, tone: 0.24, jit: 0.06, mat: 'wood' });
    const PL = [0x6a4a32, 0x5a3e2a, 0x7a5638, 0x624430];
    for (let i = 0; i < 4; i++) { const y0 = i * 1.9, y1 = y0 + 1.8; if (i === 0) { bd(BX0, G.x - G.w / 2, y0, y1, PL[0], 0.02); bd(G.x + G.w / 2, BX1, y0, y1 - 0.2, PL[1], -0.03); } else if (i === 1) { bd(BX0, G.x - G.w / 2 + 0.6, y0, y1, PL[2], 0.01); bd(G.x + 1.2, BX1, y0 + 0.3, y1, PL[3], 0.02); } else bd(BX0, BX1, y0, y1, PL[(i + 1) % 4], 0.01 * (i - 2)); }
    // the split board: the broken-off end pushed in and tilted, splinters
    nf.add(GEO.box(2.3, 0.4, 1.7), { pos: [G.x - 0.6, G.h - 0.1, Z1 + 0.6], rot: [0.5, 0.2, -0.25], c: PL[2], r: 0.85, tone: 0.24, mat: 'wood' });
    for (let i = 0; i < 4; i++) nf.add(GEO.cone(0.18, 1.0 + 0.5 * rd(), 4), { pos: [G.x - G.w / 2 + 0.6 + i * 1.1, G.h - 0.25, Z1 - 0.35], rot: [Math.PI, 0, (rd() - 0.5) * 0.5], c: 0x8a6a48, r: 0.85, tone: 0.2 });
    // the slot itself: dark behind (the inside of the wall), the floor of it
    sh.quad([G.x - G.w / 2, 0.02, Z1 - 0.2], [G.x + G.w / 2, 0.02, Z1 - 0.2], [G.x + G.w / 2, 0.02, Z1 + 3], [G.x - G.w / 2, 0.02, Z1 + 3], { c: 0x1a120e, r: 0.95, tone: 0.1, face: [G.x, 10, Z1] });
    sh.quad([G.x - G.w / 2, 0, Z1 + 3], [G.x + G.w / 2, 0, Z1 + 3], [G.x + G.w / 2, G.h + 0.4, Z1 + 3], [G.x - G.w / 2, G.h + 0.4, Z1 + 3], { c: 0x120c0a, r: 0.95, tone: 0.05, face: [G.x, 2, Z1 - 10] });
    for (const s of [-1, 1]) sh.quad([G.x + s * G.w / 2, 0, Z1 - 0.2], [G.x + s * G.w / 2, G.h, Z1 - 0.2], [G.x + s * G.w / 2, G.h, Z1 + 3], [G.x + s * G.w / 2, 0, Z1 + 3], { c: 0x1e1612, r: 0.95, tone: 0.1, face: [G.x, 1, Z1 + 1] });
    sh.quad([G.x - G.w / 2, G.h, Z1 - 0.2], [G.x + G.w / 2, G.h, Z1 - 0.2], [G.x + G.w / 2, G.h, Z1 + 3], [G.x - G.w / 2, G.h, Z1 + 3], { c: 0x1e1612, r: 0.95, tone: 0.1, face: [G.x, -10, Z1 + 1] });
    // the flour sack slumped half in front of it (from the middle of the room it hides the slot), a crate on the other side
    sack(nf, ST.sack[0], -0.1, ST.sack[1], 0.94, 0.7, true); { const q = [ST.sack[0] - 1.5, 0, ST.sack[1] - 2.1]; for (const [x, z, w, h, d, t] of [[0, 0, 1.15, 0.42, 0.8, 0.4], [0.9, 0.35, 0.75, 0.26, 0.6, 1.7], [-0.75, -0.3, 0.6, 0.18, 0.5, 2.6]]) nf.add(GEO.ico(1, 1), { pos: [q[0] + x, -0.05, q[2] + z], rot: [0, t, 0], scale: [w, h, d], c: 0xcbb9a2, c2: 0xf6ecdc, r: 1, tone: 0.1, jit: 0.24, mat: 'plain' }); nf.push(q); dust(nf, 3.0, 1.9, 70, 77); nf.pop(); }            // a little spilt flour
    crateAt(nf, G.x - 9, 0, Z1 - 3.5, 6, 4.4, 5, 0.08);
  }
  function crateAt(b, x, y, z, w, h, d, ry = 0) { crate(b, x, y, z, w, h, d, ry, w > 5 && y > 1 ? undefined : null); }

  yield;
  // ------------------------------------------------------------------ overhead: dark boards on heavy joists (across the room)
  sh.face = [ST.cx, 0, C[2]];
  for (let z = Z0; z < Z1 - 0.1; z += 6.4) for (let i = 0; i < 9; i++) { const xa = X0 + i * 8, xb = Math.min(X1, xa + 8); sh.quad([xa, H, z], [xb, H, z], [xb, H, Math.min(Z1, z + 6.4)], [xa, H, Math.min(Z1, z + 6.4)], { c: [0x4a3222, 0x54351f, 0x40291c, 0x5c3a24][(rd() * 4) | 0], r: 0.9, tone: 0.2, mat: 'wood' }); }
  for (let z = Z0 + 8; z < Z1 - 4; z += 16) sh.add(GEO.cbox(X1 - X0, 3.0, 2.4, 0.4), { pos: [ST.cx, H - 1.6, z], rot: [0, 0, 0.01 * Math.sin(z)], c: WOOD_D, c2: 0x6a4428, r: 0.85, tone: 0.22, jit: 0.2, mat: 'wood', edge: 2 });
  sh.face = C;

  yield;
  // ------------------------------------------------------------------ stores (against the walls: `walls`)
  const flour = (b, x, y, z, s = 1, ry = 0) => sack(b, x, y, z, s, ry, true);
  const wheel = (b, x, y, z, r = 2.2, h = 1.4) => b.put('cheesewheel', { pos: [x, y, z], rot: [0, x * 3 + y, 0], scale: [r / 3, h / 2, r / 3], seed: y });
  const jar = (b, x, y, z, r, h) => { rd(); jarOf(b, x, y, z, r, h, JARC[(rd() * 8) | 0]); };
  const shelves = (x, z0, z1) => {
    for (const z of [z0, z1]) wf.add(GEO.cbox(4.6, 27, 0.8, 0.2), { pos: [x, 13.5, z], c: WOOD_D, c2: WOOD, tone: 0.2, jit: 0.1, mat: 'wood', edge: 2 });
    for (let j = 0; j < 4; j++) {
      const y = 1.2 + j * 6.6; wf.add(GEO.box(4.6, 0.6, z1 - z0), { pos: [x, y, (z0 + z1) / 2], c: [WOOD, 0x8a6238][j % 2], r: 0.8, tone: 0.18, jit: 0.06, mat: 'wood', edge: 2 });
      for (let z = z0 + 2.2; z < z1 - 1.5;) {
        const k = rd(), yy = y + 0.3;
        if (j === 0 && k < 0.5) { flour(wf, x, yy - 0.2, z + 1.4, 0.62, rd() * 3); z += 4.6; }
        else if (k < 0.32) { for (let i = 0; i < 3; i++) wheel(wf, x + (rd() - 0.5) * 0.6, yy + i * 1.45, z + 1.3, 1.9, 1.4); z += 4.6; }      // cheese wheels, stacked
        else if (k < 0.62) { jar(wf, x, yy, z + 0.6, 0.8 + 0.2 * rd(), 2.4 + 1.5 * rd()); z += 2.4; }
        else if (k < 0.85) { bottle(wf, x, yy, z + 0.4, [0x3a5a2a, 0xb8a02a, 0x6a2a2a][(rd() * 3) | 0]); z += 1.7; }
        else { crateAt(wf, x, yy, z + 1.8, 3.8, 3.0, 3.8, 0); z += 4.4; }
      }
    }
  };
  for (const [a, b] of ST.shelvesW) shelves(X0 + 2.6, a, b);
  for (const [a, b] of ST.shelvesE) shelves(X1 - 2.6, a, b);
  barrel(wf, X0 + 5, 0, 143, 0.75); barrel(wf, X0 + 5, 0, 172.5, 0.72); flour(wf, X0 + 10.4, 0, 220.0, 0.85, 2.1); sack(wf, X0 + 4, 0, 250, 0.95, 0.6); barrel(wf, X0 + 5, 0, 283, 0.7);
  crateAt(wf, X1 - 4, 0, 143, 6, 4.4, 6.5, 0.06); crateAt(wf, X1 - 4.2, 4.4, 143.4, 5.4, 3.8, 5.6, -0.1); sack(wf, X1 - 4, 0, 179, 0.9, 1.3); barrel(wf, X1 - 5, 0, 188, 0.72); flour(wf, X1 - 4.4, 0, 220, 0.9, 0.3); barrel(wf, X1 - 5, 0, 266, 0.7);
  // the far wall: the house wine. Five casks lying in a pyramid on their cradle, brass taps in the heads of the lower ones; above them a rack
  // of bottles lying in their pigeonholes; beside it copper on an iron rail. (In `nf`: one sees it down the corridor from the kitchen, too)
  {
    const zh = Z1 - 0.4, k = 0.6, R0 = 5.3 * k, L = 13.1 * k, y0 = 1.15 + R0, BR = { c: 0x7a4a16, c2: 0xd8a040, m: 0.85, r: 0.3, tone: 0.1, mat: 'copper' };
    for (const z of [Z1 - 6.9, Z1 - 1.9]) nf.add(GEO.cbox(27.4, 1.5, 1.3, 0.2), { pos: [80.6, 0.75, z], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.1, mat: 'wood', edge: 2 });
    for (const [x, y, t] of [[72.4, y0, 0.4], [80.6, y0, 2.1], [88.8, y0, 3.9], [76.5, y0 + 5.0, 5.2], [84.7, y0 + 5.0, 1.3]]) {
      nf.push([x, y, zh], [-Math.PI / 2, 0, 0]); nf.put('barrel', { rot: [0, t, 0], scale: k, seed: x }); nf.pop(); if (y > y0) continue;
      const zt = zh - L + 0.3, yt = y - 1.7; nf.add(GEO.cyl(0.3, 0.36, 1.7, 7), { pos: [x, yt, zt - 0.7], rot: [Math.PI / 2, 0, 0], ...BR }); nf.add(GEO.cyl(0.22, 0.28, 0.9, 6), { pos: [x, yt - 0.5, zt - 1.35], ...BR }); nf.add(GEO.cyl(0.13, 0.13, 0.7, 5), { pos: [x, yt + 0.5, zt - 1.0], ...BR }); nf.add(GEO.cbox(1.3, 0.3, 0.3, 0.08), { pos: [x, yt + 0.9, zt - 1.0], rot: [0, 0.3 * Math.sin(x), 0], ...BR });
    }
    // the rack: a frame, boards crossing, the bottles' necks looking out
    const xa = 69.6, xb = 91.6, ya = 14.2, yb = 24.2, dp = 3.4, W = { c: WOOD_D, c2: WOOD, r: 0.8, tone: 0.18, jit: 0.06, mat: 'wood', edge: 2 };
    for (const y of [ya, yb]) nf.add(GEO.cbox(xb - xa + 1.2, 0.8, dp, 0.15), { pos: [(xa + xb) / 2, y, Z1 - dp / 2 - 0.1], ...W }); for (const x of [xa, xb]) nf.add(GEO.cbox(0.8, yb - ya, dp, 0.15), { pos: [x, (ya + yb) / 2, Z1 - dp / 2 - 0.1], ...W });
    const st = 5.0, h = yb - ya, cut = (x0, s) => { let a = x0, b = x0 + s * h, u0 = 0, u1 = 1; const w = b - a; for (const [lim, sg] of [[xa, 1], [xb, -1]]) { const ta = (lim - a) / w; if (sg * (a - lim) < 0) u0 = Math.max(u0, ta); if (sg * (b - lim) < 0) u1 = Math.min(u1, ta); } if (u1 - u0 < 0.06) return; const l = (u1 - u0) * h * Math.SQRT2, m = (u0 + u1) / 2; nf.add(GEO.box(l, 0.36, dp - 0.3), { pos: [a + w * m, ya + h * m, Z1 - dp / 2 - 0.1], rot: [0, 0, s * Math.PI / 4], ...W }); };
    for (let x = xa - h; x < xb; x += st) cut(x, 1); for (let x = xa; x < xb + h; x += st) cut(x, -1);
    let n = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = xa + (i + 0.5) * st / 2, y = ya + (j + 0.5) * st / 2; if ((i + j) & 1 || x > xb - 1.2 || y > yb - 1.2) continue; const q = (i * 7 + j * 5) % 11; if (q === 3) continue; n++;      // (one in each diamond, two where there is room; one gone)
      for (const [dx, dy] of q % 3 ? [[0, -0.7]] : [[-0.62, -0.62], [0.66, -0.55]]) { nf.push([x + dx, y + dy, Z1 - 0.5], [-Math.PI / 2, 0, 0]); nf.put(q % 4 === 1 ? 'wine' : 'green', { rot: [0, q * 1.7, 0], scale: 0.82, seed: i * 9 + j }); nf.pop(); } }
    nf.add(GEO.box(13.4, 0.36, 0.36), { pos: [61.6, 24.6, Z1 - 1.9], ...IRON }); for (const x of [55.6, 67.6]) nf.add(GEO.box(0.4, 0.4, 1.9), { pos: [x, 24.6, Z1 - 0.95], ...IRON }); for (const [x, r] of [[56.6, 1.7], [60.0, 2.1], [63.8, 1.8], [67.0, 1.5]]) pan(nf, x, 24.4, Z1 - 1.9, r, 0);
    lantern(nf, 95.6 - 0.2 - 1.6, 20, Z1 - 9, -1, 0, 0.9); oven('storeroom', 'lantern', [93.8, 20, Z1 - 9], 0.9, { r: 1 }); rays.glow([93.8, 20, Z1 - 9], 7, lin(0xffa24a), 0.16);
    little.push([93.8, 20, Z1 - 9, 1], [80.6, y0 + R0 + 1.4, zh - 3.4, 0.7]); nf.put('candlejar', { pos: [80.6, y0 + R0 + 0.15, zh - 3.4], scale: 0.9, e: 2.2 }); oven('storeroom', 'lantern', [80.6, y0 + R0 + 2.4, zh - 3.9], 0.35, { r: 0.5 }); rays.glow([80.6, y0 + R0 + 1.3, zh - 3.6], 4.5, lin(0xffa24a), 0.24);
  }
  // the dough table by the west wall, under the window (flour on it, a lump of dough, the bread that came out this morning)
  { const T = 208; wf.add(GEO.cbox(6, 0.8, 16, 0.2), { pos: [X0 + 3.6, 9.6, T], c: WOOD_L, r: 0.6, tone: 0.16, jit: 0.06, mat: 'wood', edge: 2 }); for (const z of [T - 7, T + 7]) for (const x of [1.4, 5.6]) wf.add(GEO.box(0.8, 9.2, 0.8), { pos: [X0 + x, 4.6, z], c: WOOD_D, tone: 0.2, mat: 'wood', edge: 2 });
    wf.add(GEO.cbox(4.6, 0.5, 14, 0.1), { pos: [X0 + 3.5, 2.6, T], c: WOOD_D, c2: WOOD, r: 0.8, tone: 0.16, jit: 0.06, mat: 'wood', edge: 2 });
    wf.add(GEO.ico(1, 2), { pos: [X0 + 3.6, 10.6, T], scale: [2.0, 0.8, 1.8], c: 0xe2d2b6, r: 0.9, tone: 0.12, mat: 'plain' }); wf.push([X0 + 3.8, 10.0, T + 2.6]); dust(wf, 1.9, 3.2, 60, 78); wf.pop(); wf.put('basket', { pos: [X0 + 3.4, 10, T - 4.4], scale: 0.7, seed: 3 }); wf.put('loaf', { pos: [X0 + 3.4, 10.6, T - 4.6], rot: [0, 0.8, 0], scale: 0.7, seed: 4 }); wf.put('loaf', { pos: [X0 + 3.0, 11.3, T - 3.8], rot: [0.2, 2.1, 0], scale: 0.66, seed: 5 });
    wf.put('jug', { pos: [X0 + 4.4, 10, T + 6.2], rot: [0, 2.2, 0], scale: 0.8, seed: 6 }); wf.put('crock', { pos: [X0 + 3.2, 2.85, T - 4], scale: 1.2, seed: 7 }); wf.put('casserole', { pos: [X0 + 3.6, 2.85, T + 2.4], rot: [0, 0.4, 0], scale: 0.85, seed: 8 }); wf.put('stool', { pos: [X0 + 10.2, 0, T + 1.5], rot: [0, 0.5, 0], seed: 9 }); }
  yield;
  // ------------------------------------------------------------------ THE STOCK: what came in this week and is not put away yet, before the shelves. (Never nearer to the middle than x 43 and 81: the men run there. An rng of its own: everything else stays where it is)
  {
    const q = rng(515), turn = () => q() * 6.28, put = (n, x, z, k = 1, o = {}) => wf.put(n, { pos: [x, o.y || 0, z], rot: [o.rx || 0, o.ry ?? turn(), o.rz || 0], scale: k, seed: x * 3 + z });
    const pile = (x, z, n, t = 0) => { put('floursack', x, z - 2.2, 1, { ry: 1.57 + t }); put('floursack', x + 0.4, z + 2.2, 1, { ry: 1.5 + t }); if (n > 2) put('floursack', x - 0.3, z + 0.2, 0.97, { y: 2.15, ry: 0.12 + t }); if (n > 3) put('floursack', x + 0.2, z - 0.1, 0.94, { y: 4.25, ry: 1.75 + t }); };
    const wheels = (x, z, n, top) => { for (let i = 0; i < n; i++) put('cheesewheel', x + 0.25 * Math.sin(i * 2.4 + z), z + 0.25 * Math.cos(i * 1.9 + z), 1, { y: i * 2.0 }); if (top) put('cheesewheelcut', x, z, 1, { y: n * 2.0, ry: top }); };
    const demi = (x, z, k = 1.65) => put('fiasco', x, z, k), glow = (x, y, z) => { put('candlejar', x, z, 0.95, { y }); little.push([x, y + 1.2, z, 0.75]); oven('storeroom', 'lantern', [x, y + 2.2, z], 0.3, { r: 0.5 }); rays.glow([x, y + 1.2, z], 4.4, lin(0xffa24a), 0.24); };
    const box = (x, y, z, fill, ry = 0, w = 6, h = 4, d = 5.4) => crate(wf, x, y, z, w, h, d, ry, fill), few = (n, x, z, r, k, m) => { for (let i = 0; i < m; i++) { const a = turn(), d = r * (0.5 + 0.7 * q()); put(n, x + Math.cos(a) * d, z + Math.sin(a) * d, k * (0.85 + 0.3 * q()), { rz: q() < 0.4 ? 1.1 : 0.2 }); } };
    const full = (n, x, z, m, k, y = 1.05) => { for (let i = 0; i < m; i++) put(n, x + 1.35 * Math.cos(i * 6.28 / m + x), z + 1.25 * Math.sin(i * 6.28 / m + x), k, { y: y + 0.32 * (i % 2) }); };
    // --- the west side
    box(37.8, 0, 150.6, null, 0.08); box(38.0, 4, 150.3, 'lemon', -0.12, 5.6, 3.6, 5.0); put('opensack', 40.2, 157.2, 0.95); few('lemon', 41.8, 153.8, 0.5, 0.9, 2);
    demi(37.0, 161.8); demi(40.6, 164.4, 1.5); demi(37.0, 167.4, 1.7);
    wheels(40.0, 173.4, 3, 0.7); glow(33, 9.45, 172.5);
    pile(38.6, 183.0, 4); put('opensack', 39.6, 191.0, 0.9); few('onion', 42.0, 188.2, 0.4, 0.9, 2); put('basket', 38.2, 197.9, 0.95); put('loaf', 38.0, 197.7, 0.9, { y: 1.3 }); put('loaf', 38.8, 198.5, 0.85, { y: 2.1, rx: 0.3 }); put('baguette', 37.2, 198.1, 0.8, { y: 1.6, rx: -0.5 });
    box(38.4, 0, 227.6, 'aubergine', 0.1); box(38.0, 0, 234.4, null, -0.06); box(38.3, 4, 234.1, 'tomatoS', 0.14, 5.6, 3.6, 5.0); few('tomatoS', 42.0, 231.0, 0.5, 1.0, 2); put('opensack', 40.0, 241.4, 1.0);
    demi(38.4, 247.8, 1.7); demi(40.8, 251.6, 1.5); put('basket', 38.6, 257.6, 1.0); full('garlic', 38.6, 257.6, 4, 0.85); few('garlic', 42.0, 260.8, 0.4, 0.85, 1);
    put('slice', 39.6, 267.8, 1.05, { ry: 0.4 }); put('cheesewheelcut', 39.4, 267.6, 0.86, { y: 1.05, ry: 2.5 }); put('cheesebit', 41.6, 269.2, 0.8, { y: 1.05 }); put('crumbs', 42.0, 267.2, 0.8, { y: 1.05 }); put('cheesebit', 42.7, 271.2, 0.6);
    // --- the east side
    put('basket', 85.0, 147.0, 1.0); full('onion', 85.0, 147.0, 4, 0.85); put('opensack', 85.8, 154.4, 1.0); few('onion', 82.4, 151.4, 0.4, 0.9, 1);
    pile(86.0, 161.6, 3, 0.1); box(86.4, 0, 170.4, 'tomatoS', -0.1); few('tomatoS', 82.4, 168.6, 0.4, 1.0, 2);
    demi(86.0, 177.4, 1.7); demi(83.4, 181.0, 1.5); box(84.2, 0, 187.4, null, 0.12, 5.6, 3.2, 5.0); for (const [x, z, n] of [[82.9, 186.2, 'green'], [84.8, 186.0, 'wine'], [83.4, 188.6, 'wine'], [85.4, 188.4, 'green']]) put(n, x, z, 1.0, { y: 0.4 }); glow(91, 9.45, 188);
    wheels(86.2, 198.6, 4, 0); put('opensack', 84.6, 205.4, 0.95); box(86.2, 0, 212.4, 'lemon', 0.08);
    put('jug', 83.8, 217.6, 1.2); pile(85.6, 227.0, 4, -0.08); box(86.6, 0, 237.2, null, 0.05); box(86.3, 4, 237.4, 'aubergine', -0.13, 5.6, 3.6, 5.0); few('aubergine', 82.4, 234.2, 0.3, 0.8, 1);
    put('basket', 85.0, 245.2, 1.0); put('bread', 84.8, 245.0, 0.95, { y: 1.2 }); put('bread', 85.6, 246.0, 0.85, { y: 2.0, rx: 0.4 }); put('loaf', 84.0, 246.2, 0.8, { y: 1.8, rz: 0.3 }); demi(86.2, 252.6, 1.7); demi(83.6, 256.2, 1.5); put('opensack', 85.4, 262.8, 1.0); glow(91, 9.2, 266); wheels(84.6, 270.2, 2, 1.9);
    // --- what lies trodden into the flags after a morning's unloading, all of it flat: flour carried from the kneading table to the door and back, straw out of the crates, skins of onions, a leaf or two
    { const w = rng(77), n = (k) => (w() - 0.5) * 2 * k;
      for (const [x, z, a, d, m] of [[40, 209, 4.2, 3.2, 90], [47.5, 206, 3.4, 1.6, 40], [55, 200.5, 3.2, 1.5, 34], [61, 192, 2.6, 2.4, 34], [66, 181.5, 2.4, 2.2, 26], [71.5, 224, 3.6, 2.0, 46], [58, 238, 3.0, 2.4, 34], [52.4, 272, 3.6, 2.6, 60], [57.6, 277.5, 2.4, 1.6, 26], [73, 264, 2.8, 1.8, 30]]) { wf.push([x, 0, z], [0, n(0.7), 0]); const mid = Math.abs(x - 62) < 13; dust(wf, a * 1.15, d * 1.15, m, 900 + z, { c: mid ? 0x8e7462 : 0xb09680, k: mid ? 0.42 : 0.55 }); wf.pop(); }      // (trodden thin where one walks: dust, nothing to step round)
      const blade = (x, z, t, l, k) => { const c = Math.cos(t), s = Math.sin(t), b = 0.05 + 0.04 * w(), y = 0.05 + 0.05 * w(); wf.poly([[x - c * l - s * b, y, z - s * l + c * b], [x + n(0.2) - s * b, y + 0.1, z + n(0.2) + c * b], [x + c * l, y, z + s * l], [x - s * -b, y + 0.03, z - c * b]], { c: k < 0.5 ? 0xa8843e : k < 0.8 ? 0x8e6a2e : 0xc4a45c, r: 0.8, tone: 0.16, mat: 'plain', face: [x, 30, z], edges: 0 }); };
      for (let i = 0; i < 30; i++) { const z = 146 + i * 4.55, side = w() < 0.5 ? -1 : 1, x = 62 + side * (18 - 17 * w() * w()), t0 = w() * 6.28, m = 5 + ((w() * 7) | 0); for (let j = 0; j < m; j++) blade(x + n(2.6), z + n(2.2), t0 + n(0.9), 0.5 + 0.6 * w(), w()); }
      for (const [k, x0, z0, m] of [[0xa86030, 45, 190, 7], [0x8a4a48, 78, 151, 7], [0xb0703a, 67, 214, 5], [0x8a4a48, 56, 252, 5], [0x5a8a30, 48, 232, 5], [0x5a8a30, 76, 243, 4]]) for (let i = 0; i < m; i++) { const x = x0 + n(4.4), z = z0 + n(4), t = w() * 6.28, r = 0.34 + 0.3 * w(), c = Math.cos(t) * r, s = Math.sin(t) * r; wf.poly([[x - c, 0.05, z - s], [x - s * 0.6, 0.2, z + c * 0.6], [x + c, 0.06, z + s], [x + s * 0.5, 0.05, z - c * 0.5]], { c: k, r: 0.7, tone: 0.2, mat: 'plain', face: [x, 30, z], edges: 0 }); } }
    // --- the far wall between the old boards and the wine: two planks on iron brackets with the house's preserves (above the lens, which passes low before this wall at the end)
    { const xa = 54.2, xb = 68.0, zc = Z1 - 1.9, w = rng(31); for (const [y, set] of [[10.4, 0], [15.4, 1]]) {
        nf.add(GEO.cbox(xb - xa, 0.6, 3.2, 0.12), { pos: [(xa + xb) / 2, y, zc], c: WOOD_D, c2: WOOD, r: 0.8, tone: 0.18, jit: 0.06, mat: 'wood', edge: 2 });
        for (const x of [xa + 1.6, xb - 1.6]) { nf.add(GEO.box(0.35, 2.2, 0.35), { pos: [x, y - 1.3, Z1 - 0.5], ...IRON }); nf.add(GEO.box(0.3, 0.3, 3.2), { pos: [x, y - 1.2, zc], rot: [0.62, 0, 0], ...IRON }); }
        const row = set ? [['jar', 1.0], ['green', 0.9], ['wine', 0.9], ['jar', 1.0], ['crock', 1.0], ['jar', 0.9], ['wine', 0.9]] : [['crock', 1.15], ['cheesewheel', 0.66], ['jar', 1.05], ['jar', 0.95], ['jug', 0.85], ['wine', 0.95], ['crock', 1.0]];
        row.forEach(([k, z], i) => { const x = xa + 1.3 + i * (xb - xa - 2.6) / (row.length - 1); if (k === 'jar') jarOf(nf, x, y + 0.3, zc + 0.2, 0.85 * z, 2.7 * z, JARC[(i * 3 + set * 2) % 8]); else { nf.put(k, { pos: [x, y + 0.3, zc + 0.2], rot: [0, w() * 6.28, 0], scale: z, seed: i + 40 }); if (k === 'cheesewheel') nf.put(k, { pos: [x + 0.2, y + 0.3 + 2 * z, zc + 0.1], rot: [0, 2, 0], scale: z * 0.92, seed: i + 50 }); } }); } }
    // (candles where somebody was working a moment ago: on the kneading table and the stool before it, on the casks by the door and in the far corner, on the cheese)
    glow(33.4, 10, 212.0); glow(38.2, 6.3, 209.5); glow(33, 9.85, 143); glow(33, 9.2, 283); glow(86.2, 8.0, 198.6);
    // --- bunches on the joists, over the way (their ends above every head)
    for (let k = 0; k < 9; k++) { const z = Z0 + 8 + 16 * k; if (z > Z1 - 4) break; for (const x0 of [51.5, 55.0, 58.4, 65.4, 68.8, 72.4]) { const t = q(), x = x0 + (q() - 0.5) * 1.8, w = q(), a = turn(); if (t < 0.34 || ST.lamps.some((l) => Math.abs(l[2] - z) < 6 && Math.abs(l[0] - x) < 5.4)) continue; const n = ['braid', 'chillies', 'salami', 'chillies', 'braid'][(w * 5) | 0]; nf.add(GEO.box(0.1, 0.9, 0.1), { pos: [x, 32.6, z], c: 0xb8a070, tone: 0.1, mat: 'cloth' }); nf.put(n, { pos: [x, 32.3, z], rot: [0, a, 0], scale: n === 'braid' ? 0.52 : 0.6, seed: x + z, k: n === 'braid' ? 0.58 : 0.8 }); } }
  }
  // copper on the walls (it catches the lamps), braids of garlic and strings of chillies
  for (const [x, z, dx] of [[X1 - 0.5, 175, -1], [X0 + 0.5, 233, 1], [X1 - 0.5, 262, -1]]) { for (let i = 0; i < 4; i++) pan(wf, x + dx * 0.7, 24, z + i * 3.6, 1.6 + (i % 2) * 0.4, 1.57, 2.6); wf.add(GEO.box(0.4, 0.4, 14), { pos: [x, 24.2, z + 5.4], ...IRON }); }
  // hanging from the joists over the sides: salami, prosciutto, garlic
  const hang = (x, z, kind) => {
    const top = H - 3.2;
    wf.add(GEO.box(0.12, 2.2, 0.12), { pos: [x, top - 1.1, z], c: 0xb8a070, tone: 0.1, mat: 'cloth' });
    const y = top - 2.1; if (kind === 1) wf.put('ham', { pos: [x, y, z], rot: [0, x * 2 + z, 0.05], seed: z }); else if (kind === 2) (Math.sin(z * 3.1) > 0 ? braid : chilli)(wf, x, y, z); else wf.put('salami', { pos: [x, y, z], rot: [0.03 * Math.sin(z), z, 0], seed: z });
  };
  for (let z = Z0 + 10; z < Z1 - 6; z += 7.5) { hang(X0 + 7 + (rd() - 0.5) * 1.5, z, (rd() * 3) | 0); hang(X1 - 7 + (rd() - 0.5) * 1.5, z + 3, (rd() * 3) | 0); }
  for (const x of [X0 + 7, X1 - 7]) wf.add(GEO.box(0.4, 0.4, Z1 - Z0 - 12), { pos: [x, H - 3.2, (Z0 + Z1) / 2], ...IRON });

  yield;
  // ------------------------------------------------------------------ the light: three warm pendant lamps, the low sun through the window
  for (const [li, [x, y, z]] of ST.lamps.entries()) {
    pendant(nf, x, y, z, H);
    bake.push({ p: [x, y - 1, z], c: warm, k: 1.3, rad: 18 }, { p: [x, y - 14, z], c: warm, k: 0.55, rad: 24 });
    wet.push({ p: [x, y, z], r: 1.5, c: lin(0xffa040, 2.8) }); oven('storeroom', 'lamp', [x, y - 0.1, z], [0.7, 1.25, 0.6, 0.55][li], { r: 0.9 });
    rays.glow([x, y - 0.4, z], 6, lin(0xffa860), 0.14); rays.cone([x, y - 0.7, z], [0, -(y - 1) * 0.94, 0], 6.6, 25, lin(0xffa860), 0.4);
    practicals.push({ x, y: y - 4, z, color: 0xffc080, intensity: 520, flicker: 0.04, keep: true, group: 'store' });
  }
  ovenWin('storeroom', 'store', [X0 - 6, Wn.y0, Wn.z - Wn.hw], [X0 - 3.2, Wn.y1, Wn.z + Wn.hw]);
  { // the sun through the window: two shafts of dusty gold slanting down across the room, and the pool where they land
    const S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), T = [-S[0] / sl, -S[1] / sl, -S[2] / sl];
    for (let j = 0; j < 2; j++) { const y0 = Wn.y0 + 3 + j * 4, len = y0 / -T[1] * 0.97; rays.ray([X0 + 0.5, y0, Wn.z + (j ? 1.8 : -1.8)], T.map((c) => c * len), 4.0, 8.5 + 2 * j, lin(0xffa468), 0.4 - 0.12 * j, true); }
    const lx = X0 + 0.5 + T[0] * (Wn.y0 + 5) / -T[1], lz = Wn.z + T[2] * (Wn.y0 + 5) / -T[1];
    bake.push({ p: [lx, 2.5, lz], c: sunC, k: 1.6, rad: 7 }, { p: [X0 + 3, Wn.y0 + 3, Wn.z], c: sunC, k: 0.8, rad: 9 });
    wet.push({ p: [X0 - 2, Wn.y0 + 4, Wn.z], r: 4, c: lin(0xffc890, 1.6) });
  }
  // wall lanterns between the shelving (a glow and a pool on the plaster)
  for (const [x, z, dx] of [[X0 + 0.2, 172, 1], [X1 - 0.2, 220, -1], [X0 + 0.2, 252, 1], [X1 - 0.2, 168, -1]]) {
    const px = x + dx * 1.9; lantern(nf, px, 22, z, dx, 0); little.push([px, 21.5, z, 1]); bake.push({ p: [px + dx * 1.2, 21.5, z], c: gold, k: 1.2, rad: 10 }); oven('storeroom', 'lantern', [px, 22, z], 1, { r: 1 }); rays.glow([px, 22, z], 7, lin(0xffa24a), 0.16);
  }
  bake.push({ p: [ST.cx, 18, Z0 + 4], c: warm, k: 0.35, rad: 14 });            // the corridor's light spilling in through the door
  { // a lantern on the far wall, west of the middle: the old boards by the floor are just readable in its light (nothing more)
    const x = G.x - 10, z = Z1 - 0.2; lantern(nf, x, 22, z - 1.7, 0, -1); little.push([x, 21.5, z - 1.7, 1]); bake.push({ p: [x, 20, z - 3], c: gold, k: 1.0, rad: 13 }); oven('storeroom', 'lantern', [x, 22, z - 1.7], 0.8, { r: 1 }); rays.glow([x, 22, z - 1.7], 7, lin(0xffa24a), 0.16);
  }

  Object.assign(ROOM, RM);
  yield;
  // ------------------------------------------------------------------ assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), S = 'storeroom';
  const root = new THREE.Group(); root.name = 'storeroom';
  const walls = wf.mesh(mat, shade, { name: 'storeWalls', set: S }), shell = sh.mesh(mat, shade, { name: 'storeShell', set: S }), middle = nf.mesh(mat, shade, { name: 'storeMiddle', set: S }), floor = makeFloor(FT);
  const stats = { shell: sh.tris, middle: nf.tris, walls: wf.tris }; stats.total = stats.shell + stats.middle + stats.walls; if (!OVEN.raw) for (const m of [walls, shell, middle]) thrifty(m, { cell: 2.2 });
  if (OVEN.raw) { const fb = new FB(13); floorStandIn(fb, FT); fb.mesh(mat, null, { name: 'floorStandIn', set: S, kind: 'floor' }); }
  // a breath of light from inside the gap (shown only once he is through it): a soft glow, its gain faded in by the scene
  const draught = new Rays(2); draught.glow([G.x, G.h * 0.4, Z1 + 1.2], 4.5, lin(0xffb870), 0.35); draught.mat.uniforms.gain.value = 0; draught.mesh.renderOrder = 6;
  const touch = new Blobs(ground.list); touch.mesh.name = 'touchS'; touch.mesh.visible = !OVEN.raw;
  root.add(floor, shell, middle, walls, touch.mesh, rays.mesh, draught.mesh);
  root.add(goldCards(wet.map(({ p: [x, y, z], r }) => ({ x, y: y + 1, z, k: r > 3 ? 0.7 : 1, w: r > 3 ? 2.2 : 1, lo: y > 24 ? y - 14 : 2 })).concat(little.map(([x, y, z, k]) => ({ x, y: y + 0.8, z, k: 0.8 * k, w: 0.62 * k, lo: y > 15 ? y - 9 : 1.5 }))), 0.8));
  return { root, walls, rays, draught, wet, practicals, stats };
}
