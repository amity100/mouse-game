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
import { blocks, backing, tiles, pan, MASON, STONE, PLASTER, FLOOR_T, WOOD, WOOD_D, WOOD_L, IRON, COPPER, JARC } from './room.js';
import { Rays } from './fx.js';
import { makeFloor, floorStandIn, mirrored } from './floor.js';
import { OVEN, ovenWin } from './facet.js';
import { MOOD } from './set.js';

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

export function buildStoreroomSet(M = MOOD) {
  const rd = rng(77), bake = [], wet = [], practicals = [];
  const sh = new FB(11), nf = new FB(12), wf = new FB(14);          // shell (no shadow), the middle's things (cast), floor (wet), the walls' dressing (cast)
  nf.dent = wf.dent = sh.dent = M.dent;
  const rays = new Rays(40), warm = lin(0xffb868), gold = lin(0xffc070), sunC = lin(0xffc27a), X0 = ST.x0, X1 = ST.x1, Z0 = ST.z0, Z1 = ST.z1, H = ST.h, D = ST.door, G = ST.gap;

  // ------------------------------------------------------------------ floor: big worn terracotta flags (the kitchen's own tint)
  const FT = { rects: [[X0, Z0, X1, Z1]], y: 0, place: 'kitchen', map: 1, tile: 4.75, org: [ST.cx - 2.375, 140], pal: [0x8a5e48, 0x745040, 0x987052, 0x66483a], joint: 0x30201a, vary: 0.36, tilt: 1.15, polish: 0.66, wet: 0.35, name: 'storeFloor' };
  { const n = (a, b) => { let k = 0; for (let x = a; x < b - 0.05; x += 6.5) k++; return k; }; for (let i = 9 * (n(D.x0 - 3, D.x1 + 3) * n(140, Z1) + (n(X0, D.x0 - 3) + n(D.x1 + 3, X1)) * n(Z0, Z1)); i > 0; i--) rd(); }     // (the dressing keeps its random numbers)

  // ------------------------------------------------------------------ walls: a stone base course, warm plaster above (the kitchen's palette)
  const C = [ST.cx, 10, (Z0 + Z1) / 2];
  const wall = (map, U0, U1, seed, V0 = 0) => {
    sh.face = C;
    if (V0 < 12) blocks(sh, map, U0, U1, V0, 12, { rowH: 4.2, minW: 5, maxW: 10, pal: STONE, relief: 0.5, seed });
    blocks(sh, map, U0, U1, Math.max(12, V0), H, { rowH: 5.5, minW: 9, maxW: 16, pal: [...PLASTER, ...PLASTER, MASON[2], MASON[5]], relief: 0.25, seed: seed + 1 });
    backing(sh, map, U0, U1, V0, H, null);
  };
  const west = (u, v, d) => [X0 + d, v, u], east = (u, v, d) => [X1 - d, v, u], north = (u, v, d) => [u, v, Z0 + d], south = (u, v, d) => [u, v, Z1 - d];
  const Wn = ST.window;
  wall(west, Z0, Wn.z - Wn.hw, 101); wall(west, Wn.z + Wn.hw, Z1, 102); wall(west, Wn.z - Wn.hw, Wn.z + Wn.hw, 103, Wn.y1);                // (the window's opening left out)
  blocks(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 0, 12, { rowH: 4.2, minW: 5, maxW: 10, pal: STONE, relief: 0.5, seed: 104 }); blocks(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 12, Wn.y0, { rowH: 5.5, minW: 9, maxW: 16, pal: PLASTER, relief: 0.25, seed: 105 }); backing(sh, west, Wn.z - Wn.hw, Wn.z + Wn.hw, 0, Wn.y0, null);
  wall(east, Z0, Z1, 106);
  wall(north, X0, D.x0, 107); wall(north, D.x1, X1, 108); wall(north, D.x0, D.x1, 109, D.h);          // (in pieces: the doorway's edges are clean)
  const BX0 = G.x - 6, BX1 = G.x + 6, BY = 7.6;                                                     // the old patch of boards the gap is in
  wall(south, X0, BX0, 110); wall(south, BX1, X1, 111); wall(south, BX0, BX1, 112, BY);
  sh.face = C;
  // the window: a deep reveal, iron bars, the evening sky
  { const z0 = Wn.z - Wn.hw, z1 = Wn.z + Wn.hw, a = Wn.y0, b = Wn.y1, o = { c: STONE[2], r: 0.9, tone: 0.16, face: C };
    sh.quad([X0, a, z0], [X0 - 3, a, z0], [X0 - 3, a, z1], [X0, a, z1], { ...o, c: 0xb8a088, face: [X0, 100, Wn.z] }); sh.quad([X0, b, z0], [X0, b, z1], [X0 - 3, b, z1], [X0 - 3, b, z0], { ...o, face: [X0, -100, Wn.z] });
    sh.quad([X0, a, z0], [X0, b, z0], [X0 - 3, b, z0], [X0 - 3, a, z0], { ...o, face: [X0, 25, Wn.z] }); sh.quad([X0, a, z1], [X0 - 3, a, z1], [X0 - 3, b, z1], [X0, b, z1], { ...o, face: [X0, 25, Wn.z] });
    sh.quad([X0 - 3, a, z0], [X0 - 3, b, z0], [X0 - 3, b, z1], [X0 - 3, a, z1], { c: 0xffc890, c2: 0xffe2b0, e: 1.6, r: 1, tone: 0.05, face: C });
    for (let i = 1; i < 4; i++) nf.add(GEO.box(0.4, b - a, 0.4), { pos: [X0 - 1.2, (a + b) / 2, z0 + i * (z1 - z0) / 4], ...IRON }); }
  // the doorway's reveal through the thick wall, a timber lintel on this side
  for (const x of [D.x0, D.x1]) sh.quad([x, 0, 137.4], [x, 0, Z0 + 0.4], [x, D.h, Z0 + 0.4], [x, D.h, 137.4], { c: STONE[1], r: 0.9, tone: 0.16, face: [ST.cx, 10, 138] });
  sh.quad([D.x0, D.h, 137.4], [D.x1, D.h, 137.4], [D.x1, D.h, Z0 + 0.4], [D.x0, D.h, Z0 + 0.4], { c: 0x3a2a20, tone: 0.1, face: [ST.cx, 0, 138] });
  nf.add(GEO.cbox(D.x1 - D.x0 + 6, 2.6, 2.0, 0.4), { pos: [ST.cx, D.h + 1.3, Z0 + 1.0], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.15 });

  // ------------------------------------------------------------------ THE GAP: a patch of old boards nailed over the foot of the wall,
  // weathered, one of them split and pushed in at the bottom - a dark ragged slot a rat can get through. Nothing points to it.
  {
    const bd = (x0, x1, y0, y1, c, tilt = 0) => nf.add(GEO.box(x1 - x0, y1 - y0, 0.5), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, Z1 - 0.35], rot: [0, 0, tilt], c, c2: 0x8a6a48, r: 0.85, tone: 0.24, jit: 0.06 });
    const PL = [0x6a4a32, 0x5a3e2a, 0x7a5638, 0x624430];
    for (let i = 0; i < 4; i++) { const y0 = i * 1.9, y1 = y0 + 1.8; if (i === 0) { bd(BX0, G.x - G.w / 2, y0, y1, PL[0], 0.02); bd(G.x + G.w / 2, BX1, y0, y1 - 0.2, PL[1], -0.03); } else if (i === 1) { bd(BX0, G.x - G.w / 2 + 0.6, y0, y1, PL[2], 0.01); bd(G.x + 1.2, BX1, y0 + 0.3, y1, PL[3], 0.02); } else bd(BX0, BX1, y0, y1, PL[(i + 1) % 4], 0.01 * (i - 2)); }
    // the split board: the broken-off end pushed in and tilted, splinters
    nf.add(GEO.box(2.3, 0.4, 1.7), { pos: [G.x - 0.6, G.h - 0.1, Z1 + 0.6], rot: [0.5, 0.2, -0.25], c: PL[2], r: 0.85, tone: 0.24 });
    for (let i = 0; i < 4; i++) nf.add(GEO.cone(0.18, 1.0 + 0.5 * rd(), 4), { pos: [G.x - G.w / 2 + 0.6 + i * 1.1, G.h - 0.25, Z1 - 0.35], rot: [Math.PI, 0, (rd() - 0.5) * 0.5], c: 0x8a6a48, r: 0.85, tone: 0.2 });
    // the slot itself: dark behind (the inside of the wall), the floor of it
    sh.quad([G.x - G.w / 2, 0.02, Z1 - 0.2], [G.x + G.w / 2, 0.02, Z1 - 0.2], [G.x + G.w / 2, 0.02, Z1 + 3], [G.x - G.w / 2, 0.02, Z1 + 3], { c: 0x1a120e, r: 0.95, tone: 0.1, face: [G.x, 10, Z1] });
    sh.quad([G.x - G.w / 2, 0, Z1 + 3], [G.x + G.w / 2, 0, Z1 + 3], [G.x + G.w / 2, G.h + 0.4, Z1 + 3], [G.x - G.w / 2, G.h + 0.4, Z1 + 3], { c: 0x120c0a, r: 0.95, tone: 0.05, face: [G.x, 2, Z1 - 10] });
    for (const s of [-1, 1]) sh.quad([G.x + s * G.w / 2, 0, Z1 - 0.2], [G.x + s * G.w / 2, G.h, Z1 - 0.2], [G.x + s * G.w / 2, G.h, Z1 + 3], [G.x + s * G.w / 2, 0, Z1 + 3], { c: 0x1e1612, r: 0.95, tone: 0.1, face: [G.x, 1, Z1 + 1] });
    sh.quad([G.x - G.w / 2, G.h, Z1 - 0.2], [G.x + G.w / 2, G.h, Z1 - 0.2], [G.x + G.w / 2, G.h, Z1 + 3], [G.x - G.w / 2, G.h, Z1 + 3], { c: 0x1e1612, r: 0.95, tone: 0.1, face: [G.x, -10, Z1 + 1] });
    // the flour sack slumped half in front of it (from the middle of the room it hides the slot), a crate on the other side
    nf.add(GEO.ico(1, 2), { pos: [ST.sack[0], 2.4, ST.sack[1]], rot: [0, 0.7, 0.12], scale: [2.6, 2.6, 2.0], c: 0xd8ccb0, c2: 0xece2cc, r: 0.9, tone: 0.16, jit: 0.25, pair: false });
    nf.add(GEO.cone(0.8, 1.3, 7), { pos: [ST.sack[0] + 0.4, 5.2, ST.sack[1]], rot: [0, 0, -0.3], c: 0xc4ae84, r: 0.9, tone: 0.15 });
    nf.add(GEO.ico(1.6, 1), { pos: [ST.sack[0] - 1.5, 0.2, ST.sack[1] - 2.2], scale: [1.6, 0.25, 1.3], c: 0xeae2d2, r: 1, tone: 0.1 });            // spilt flour
    crateAt(nf, G.x - 9, 0, Z1 - 3.5, 6, 4.4, 5, 0.08);
  }
  function crateAt(b, x, y, z, w, h, d, ry = 0) {
    b.push([x, y, z], [0, ry, 0]); b.add(GEO.box(w - 0.5, h - 0.4, d - 0.5), { pos: [0, h / 2, 0], c: 0x4a3020, tone: 0.2 });
    for (let i = 0; i < 3; i++) b.add(GEO.box(w, h * 0.25, d), { pos: [0, h * (0.17 + 0.33 * i), 0], c: [WOOD, 0x8a6238, WOOD_L][(i + ((x * 7) | 0) + 30) % 3], c2: WOOD_L, r: 0.85, tone: 0.22, jit: 0.12 });
    b.pop();
  }

  // ------------------------------------------------------------------ overhead: dark boards on heavy joists (across the room)
  sh.face = [ST.cx, 0, C[2]];
  for (let z = Z0; z < Z1 - 0.1; z += 6.4) for (let i = 0; i < 9; i++) { const xa = X0 + i * 8, xb = Math.min(X1, xa + 8); sh.quad([xa, H, z], [xb, H, z], [xb, H, Math.min(Z1, z + 6.4)], [xa, H, Math.min(Z1, z + 6.4)], { c: [0x4a3222, 0x54351f, 0x40291c, 0x5c3a24][(rd() * 4) | 0], r: 0.9, tone: 0.2 }); }
  for (let z = Z0 + 8; z < Z1 - 4; z += 16) sh.add(GEO.cbox(X1 - X0, 3.0, 2.4, 0.4), { pos: [ST.cx, H - 1.6, z], rot: [0, 0, 0.01 * Math.sin(z)], c: WOOD_D, c2: 0x6a4428, r: 0.85, tone: 0.22, jit: 0.2 });
  sh.face = C;

  // ------------------------------------------------------------------ stores (against the walls: `walls`)
  const sack = (b, x, y, z, s = 1, ry = 0, c = 0x8a6a44) => { b.add(GEO.ico(1, 2), { pos: [x, y + 2.7 * s, z], rot: [0, ry, 0.1], scale: [2.7 * s, 3.0 * s, 2.1 * s], c, c2: 0xc0a474, r: 0.9, tone: 0.16, jit: 0.28 * s, pair: false }); b.add(GEO.cone(0.8 * s, 1.4 * s, 7), { pos: [x, y + 5.9 * s, z], c: 0xc4ae84, r: 0.9, tone: 0.15 }); };
  const flour = (b, x, y, z, s = 1, ry = 0) => sack(b, x, y, z, s, ry, 0xe0d4b8);
  const barrel = (b, x, y, z, s = 1) => { b.add(GEO.lathe([[0, 0], [4.2, 0], [5.2, 5], [5.2, 8], [4.2, 13], [0, 13]], 12), { pos: [x, y, z], rot: [0, x, 0], scale: s, c: 0x6a4428, c2: WOOD, r: 0.8, tone: 0.24, jit: 0.15 }); for (const h of [3.4, 9.6]) b.add(GEO.cyl(5.0 * s, 5.0 * s, 0.7 * s, 12, true), { pos: [x, y + h * s, z], rot: [0, x, 0], ...IRON }); };
  const wheel = (b, x, y, z, r = 2.2, h = 1.4) => { b.add(GEO.cyl(r, r, h, 10), { pos: [x, y + h / 2, z], rot: [0, x * 3, 0], c: 0xd8a248, c2: 0xf0c470, r: 0.55, tone: 0.18, jit: 0.04 }); };
  const jar = (b, x, y, z, r, h) => { b.add(GEO.lathe([[0, 0], [r, 0], [r * 1.08, h * 0.5], [r * 0.95, h * 0.8], [r * 0.62, h * 0.9], [r * 0.62, h]], 7), { pos: [x, y, z], rot: [0, rd() * 3, 0], c: JARC[(rd() * 8) | 0], r: 0.22, tone: 0.2, jit: 0.03 }); };
  const bottle = (b, x, y, z, c) => b.add(GEO.lathe([[0, 0], [0.72, 0], [0.78, 2.7], [0.32, 3.7], [0.28, 4.7], [0.38, 4.8]], 7), { pos: [x, y, z], c, r: 0.12, tone: 0.2 });
  const shelves = (x, z0, z1) => {
    for (const z of [z0, z1]) wf.add(GEO.cbox(4.6, 27, 0.8, 0.2), { pos: [x, 13.5, z], c: WOOD_D, c2: WOOD, tone: 0.2, jit: 0.1 });
    for (let j = 0; j < 4; j++) {
      const y = 1.2 + j * 6.6; wf.add(GEO.box(4.6, 0.6, z1 - z0), { pos: [x, y, (z0 + z1) / 2], c: [WOOD, 0x8a6238][j % 2], r: 0.8, tone: 0.18, jit: 0.06 });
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
  barrel(wf, X0 + 5, 0, 143, 0.75); barrel(wf, X0 + 5, 0, 172.5, 0.72); flour(wf, X0 + 4.5, 0, 213, 0.85, 2.1); sack(wf, X0 + 4, 0, 250, 0.9, 0.6); barrel(wf, X0 + 5, 0, 283, 0.7);
  crateAt(wf, X1 - 4, 0, 143, 6, 4.4, 6.5, 0.06); crateAt(wf, X1 - 4.2, 4.4, 143.4, 5.4, 3.8, 5.6, -0.1); sack(wf, X1 - 4, 0, 179, 0.9, 1.3); barrel(wf, X1 - 5, 0, 188, 0.72); flour(wf, X1 - 4.4, 0, 220, 0.9, 0.3); barrel(wf, X1 - 5, 0, 266, 0.7); crateAt(wf, X1 - 4, 0, 279, 6, 4.4, 6, 0.1);
  // the dough table by the west wall where the row started (flour on it, a lump of dough, a second pin)
  wf.add(GEO.cbox(6, 0.8, 16, 0.2), { pos: [X0 + 3.6, 9.6, 186], c: WOOD_L, r: 0.75, tone: 0.16, jit: 0.06 }); for (const z of [179, 193]) wf.add(GEO.box(0.8, 9.2, 0.8), { pos: [X0 + 5.6, 4.6, z], c: WOOD_D, tone: 0.2 });
  wf.add(GEO.ico(1, 2), { pos: [X0 + 3.6, 10.6, 186], scale: [2.0, 0.8, 1.8], c: 0xf0e2c4, r: 0.9, tone: 0.1 }); wf.add(GEO.ico(1, 1), { pos: [X0 + 3.4, 10.05, 190], scale: [2.4, 0.08, 2.6], c: 0xf4ecdc, r: 1, tone: 0.05 });
  // copper on the walls (it catches the lamps), braids of garlic and strings of chillies
  for (const [x, z, dx] of [[X1 - 0.5, 175, -1], [X0 + 0.5, 233, 1], [X1 - 0.5, 262, -1]]) { for (let i = 0; i < 4; i++) pan(wf, x + dx * 0.7, 24, z + i * 3.6, 1.6 + (i % 2) * 0.4, 1.57, 2.6); wf.add(GEO.box(0.4, 0.4, 14), { pos: [x, 24.2, z + 5.4], ...IRON }); }
  // hanging from the joists over the sides: salami, prosciutto, garlic
  const hang = (x, z, kind) => {
    const top = H - 3.2, len = kind === 1 ? 9 : 6;
    wf.add(GEO.box(0.12, 2.2, 0.12), { pos: [x, top - 1.1, z], c: 0xb8a070, tone: 0.1 });
    if (kind === 1) wf.add(GEO.lathe([[0, 0], [1.2, 0.6], [2.1, 3.5], [1.8, 6.8], [0.7, 8.6], [0.3, 9]], 7), { pos: [x, top - 2.2 - len, z], rot: [0, x, 0.05], c: 0xb0583e, c2: 0xe8c4a8, r: 0.6, tone: 0.2, jit: 0.1 });
    else if (kind === 2) for (let i = 0; i < 5; i++) wf.add(GEO.ico(0.75, 1), { pos: [x + Math.sin(i * 2.4) * 0.5, top - 3 - i * 0.95, z + Math.cos(i * 2.4) * 0.5], c: 0xf4ecee, c2: 0xfaf4ee, r: 0.4, tone: 0.1, pair: false });
    else wf.add(GEO.cyl(0.75, 0.85, len, 7), { pos: [x, top - 2.2 - len / 2, z], rot: [0, 0, 0.04 * Math.sin(z)], c: 0x9c3426, c2: 0xb85a46, r: 0.55, tone: 0.2, jit: 0.06 });
  };
  for (let z = Z0 + 10; z < Z1 - 6; z += 7.5) { hang(X0 + 7 + (rd() - 0.5) * 1.5, z, (rd() * 3) | 0); hang(X1 - 7 + (rd() - 0.5) * 1.5, z + 3, (rd() * 3) | 0); }
  for (const x of [X0 + 7, X1 - 7]) wf.add(GEO.box(0.4, 0.4, Z1 - Z0 - 12), { pos: [x, H - 3.2, (Z0 + Z1) / 2], ...IRON });

  // ------------------------------------------------------------------ the light: three warm pendant lamps, the low sun through the window
  for (const [li, [x, y, z]] of ST.lamps.entries()) {
    nf.add(GEO.lathe([[0.4, 3.0], [1.0, 2.4], [3.2, 0.35], [3.5, 0]], 10), { pos: [x, y - 0.7, z], c: 0x8a4424, c2: 0xc87a44, m: 1, r: 0.4, tone: 0.3, pair: false, jit: 0.07 });
    nf.add(GEO.lathe([[3.4, 0.02], [0.95, 2.3], [0.2, 2.8]], 10), { pos: [x, y - 0.7, z], c: 0xc06a2c, c2: 0xe0904a, e: 1.4, r: 0.8, tone: 0.25, pair: false });
    nf.add(GEO.ico(0.55, 0), { pos: [x, y, z], c: 0xffd9a0, e: 10, tone: 0.05 });
    nf.add(GEO.box(0.16, H - y - 2.3, 0.16), { pos: [x, (H + y + 2.3) / 2, z], c: 0x1c1a20, tone: 0 });
    bake.push({ p: [x, y - 1, z], c: warm, k: 1.3, rad: 18 }, { p: [x, y - 14, z], c: warm, k: 0.55, rad: 24 });
    wet.push({ p: [x, y, z], r: 1.5, c: lin(0xffa040, 2.8) }); oven('storeroom', 'lamp', [x, y - 0.1, z], [0.7, 1.25, 0.6, 0.55][li], { r: 0.9 });
    rays.glow([x, y - 0.4, z], 9, lin(0xffa860), 0.2); rays.ray([x, y - 0.6, z], [0, -(y - 1), 0], 5.5, 19, lin(0xffa860), 0.3);
    practicals.push({ x, y: y - 4, z, color: 0xffc080, intensity: 520, flicker: 0.04, keep: true, group: 'store' });
  }
  ovenWin('storeroom', 'store', [X0 - 6, Wn.y0, Wn.z - Wn.hw], [X0 - 3.2, Wn.y1, Wn.z + Wn.hw]);
  { // the sun through the window: two shafts of dusty gold slanting down across the room, and the pool where they land
    const S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), T = [-S[0] / sl, -S[1] / sl, -S[2] / sl];
    for (let j = 0; j < 2; j++) { const y0 = Wn.y0 + 3 + j * 4, len = y0 / -T[1] * 0.97; rays.ray([X0 + 0.5, y0, Wn.z + (j ? 1.8 : -1.8)], T.map((c) => c * len), 4.0, 8.5 + 2 * j, lin(0xffc880), 0.55 - 0.15 * j, true); }
    const lx = X0 + 0.5 + T[0] * (Wn.y0 + 5) / -T[1], lz = Wn.z + T[2] * (Wn.y0 + 5) / -T[1];
    bake.push({ p: [lx, 2.5, lz], c: sunC, k: 1.6, rad: 7 }, { p: [X0 + 3, Wn.y0 + 3, Wn.z], c: sunC, k: 0.8, rad: 9 });
    wet.push({ p: [X0 - 2, Wn.y0 + 4, Wn.z], r: 4, c: lin(0xffc890, 1.6) });
  }
  // wall lanterns between the shelving (a glow and a pool on the plaster)
  for (const [x, z, dx] of [[X0 + 0.2, 172, 1], [X1 - 0.2, 220, -1], [X0 + 0.2, 252, 1], [X1 - 0.2, 168, -1]]) {
    const px = x + dx * 1.7; nf.add(GEO.box(2.2, 0.3, 0.3), { pos: [x + dx * 0.9, 24.4, z], ...IRON }); nf.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [px, 22, z], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false });
    nf.add(GEO.cone(1.7, 1.3, 5), { pos: [px, 23.95, z], ...IRON }); bake.push({ p: [px + dx * 1.2, 21.5, z], c: gold, k: 1.2, rad: 10 }); oven('storeroom', 'lantern', [px, 22, z], 1, { r: 1 }); rays.glow([px, 22, z], 7, lin(0xffa24a), 0.16);
  }
  bake.push({ p: [ST.cx, 18, Z0 + 4], c: warm, k: 0.35, rad: 14 });            // the corridor's light spilling in through the door
  { // a lantern on the far wall, west of the middle: the old boards by the floor are just readable in its light (nothing more)
    const x = G.x - 10, z = Z1 - 0.2; nf.add(GEO.box(0.3, 0.3, 2.2), { pos: [x, 24.4, z - 0.9], ...IRON }); nf.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [x, 22, z - 1.7], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false });
    nf.add(GEO.cone(1.7, 1.3, 5), { pos: [x, 23.95, z - 1.7], ...IRON }); bake.push({ p: [x, 20, z - 3], c: gold, k: 1.0, rad: 13 }); oven('storeroom', 'lantern', [x, 22, z - 1.7], 0.8, { r: 1 }); rays.glow([x, 22, z - 1.7], 7, lin(0xffa24a), 0.16);
  }

  // ------------------------------------------------------------------ assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), S = 'storeroom';
  const root = new THREE.Group(); root.name = 'storeroom';
  const walls = wf.mesh(mat, shade, { name: 'storeWalls', set: S }), shell = sh.mesh(mat, shade, { name: 'storeShell', set: S }), middle = nf.mesh(mat, shade, { name: 'storeMiddle', set: S }), floor = makeFloor(FT);
  const stats = { shell: sh.tris, middle: nf.tris, walls: wf.tris }; stats.total = stats.shell + stats.middle + stats.walls; for (const m of [walls, shell, middle]) mirrored(m);
  if (OVEN.raw) { const fb = new FB(13); floorStandIn(fb, FT); fb.mesh(mat, null, { name: 'floorStandIn', set: S, kind: 'floor' }); }
  // a breath of light from inside the gap (shown only once he is through it): a soft glow, its gain faded in by the scene
  const draught = new Rays(2); draught.glow([G.x, G.h * 0.4, Z1 + 1.2], 4.5, lin(0xffb870), 0.35); draught.mat.uniforms.gain.value = 0; draught.mesh.renderOrder = 6;
  root.add(floor, shell, middle, walls, rays.mesh, draught.mesh);
  return { root, walls, rays, draught, wet, practicals, stats };
}
