// THE STOREROOM (la dispensa): straight on through the open end of the back corridor (set.js leaves it open at z = 138, x 52..72).
// A long, low, warm room: plastered walls over a stone base, terracotta flags, dark timber joists, shelves of flour, jars, wine and
// cheese, salami and prosciutto hanging over the sides, lamps on long rods, a small high window in the west wall with the last sun in it.
// Plan (x = east, z = south; the film: src/film/storeroom.js):
//   the floor    x 34..77, z 142..205: open - the two men, and the ring he runs round them
//   the bench    x 77.5..87.5, z 154..193: the week's sacks and crates on heavy planks over brick piers. He hides under it
//   the aisle    x 43..55, z 206..286, between rows of tall shelves that stand across the room like books. THEY FALL: they, what is on them,
//                the great wheel over the aisle's mouth and the boards on the end wall are not in this set (src/film/storeprops.js) - only their places are (ST)
//   the arch     in the end wall (x 49): bricked up ages ago, boarded over; low down some of the bricks have dropped out. Nobody knows. Nothing shows
// Built like the game set (src/look/set.js): painted facets, its light baked (tools/light, place 'kitchen').
import * as THREE from 'three';
import { FB, GEO, rng, sstep, makeFacetMaterial, oven } from './facet.js';
import { blocks, backing, arch, inArch, pan, MASON, STONE, BRICK, PLASTER, WOOD, WOOD_D, WOOD_L, IRON, JARC } from './room.js';
import { Rays } from './fx.js';
import { makeFloor, floorStandIn, mirrored } from './floor.js';
import { OVEN, ovenWin } from './facet.js';
import { MOOD } from './set.js';

/** the room's plan, shared with the film (src/film/storeroom.js), the hall behind the end wall (dining2.js: gap) and the layout tool */
export const ST = {
  x0: 28, x1: 96, z0: 138.6, z1: 286, h: 36, cx: 62,
  door: { x0: 52, x1: 72, h: 30.6 },                 // = the corridor's open end (set.js keepS)
  gap: { x: 49, z: 286, w: 4.8, h: 3.4 },             // the hole low in the bricked-up arch (its other end is in the hall's north wall)
  arch: { uc: 49, hw: 6, sill: 0, vA: 7.5 },          // ... and the arch: boarded over
  lamps: [[66, 28, 182], [55, 28, 154], [49, 28, 212], [49, 28, 240], [49, 28, 268]],
  window: { z: 197, y0: 21, y1: 30, hw: 4.5 },        // high in the west wall: the low sun, right across the floor
  bench: { x0: 77.5, x1: 87.5, z0: 154, z1: 193, y: 7.4, top: 8.3 },
  shelvesW: [[145, 163], [167, 189]],
  shelvesE: [[143, 163], [172, 192], [198, 216], [224, 242], [246, 264], [268, 283]],
  aisle: { x: 49, hw: 6 }, mouth: 206,                // the aisle between the rows, and where the great wheel stands over it
  rows: [217, 229, 241, 253, 265, 277], cols: [35.6, 62.4, 76.8], shelf: { w: 13.8, d: 4.4, h: 25 },      // the shelves that fall (their middles)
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
  const A = ST.arch, out = (m) => (u, v) => !inArch(u, v, A, m);
  wall(south, X0, 41, 110); wall(south, 57, X1, 111); blocks(sh, south, 41, 57, 0, 12, { rowH: 2.6, minW: 2.6, maxW: 5, pal: STONE, relief: 0.4, seed: 113, keep: out(0.8) }); blocks(sh, south, 41, 57, 12, H, { rowH: 4.2, minW: 5, maxW: 9, pal: [...PLASTER, MASON[2]], relief: 0.25, seed: 114, keep: out(0.8) }); backing(sh, south, 41, 57, 0, H, out(-0.5), 1);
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

  // ------------------------------------------------------------------ THE OLD ARCH: bricked up, boarded over (the boards: storeprops.js). At its foot a few bricks have dropped out
  {
    const N0 = 1.4, N1 = 4, back = (u, v, d) => [u, v, Z1 + N0 - d], hx0 = G.x - G.w / 2, hx1 = G.x + G.w / 2, inHole = (u, v, m = 0) => u > hx0 - m && u < hx1 + m && v < G.h + m;
    arch(sh, south, A, { ring: 2.0, depth: N0, proud: 0.45, pal: STONE, n: 9, seed: 31, block: 2.6 });
    sh.face = [G.x, 8, Z1 - 30]; blocks(sh, back, 42.8, 55.2, 0, 13.8, { rowH: 1.35, minW: 1.9, maxW: 3.3, pal: BRICK, relief: 0.35, seed: 115, keep: (u, v) => inArch(u, v, A, 1) && !inHole(u, v, 0.25) });
    for (const [a, b, c, d] of [[42.5, hx0, 0, 14], [hx1, 55.5, 0, 14], [hx0, hx1, G.h, 14]]) sh.quad([a, c, Z1 + N0 + 0.4], [b, c, Z1 + N0 + 0.4], [b, d, Z1 + N0 + 0.4], [a, d, Z1 + N0 + 0.4], { c: 0x241816, tone: 0.05 });
    // the hole right through the wall, and what shines in at its other end
    const t = { c: 0x5a3a2a, r: 0.95, tone: 0.2 }, za = Z1 + N0, zb = Z1 + N1;
    for (const s of [-1, 1]) sh.quad([G.x + s * G.w / 2, 0, za], [G.x + s * G.w / 2, G.h, za], [G.x + s * G.w / 2, G.h, zb], [G.x + s * G.w / 2, 0, zb], { ...t, face: [G.x, 1.7, 288] });
    sh.quad([hx0, G.h, za], [hx1, G.h, za], [hx1, G.h, zb], [hx0, G.h, zb], { ...t, face: [G.x, 0, 288] }); sh.quad([42.5, 0.01, Z1 - 0.2], [55.5, 0.01, Z1 - 0.2], [55.5, 0.01, zb], [42.5, 0.01, zb], { ...t, c: 0x4a3226, face: [G.x, 10, 288] });
    sh.quad([hx0 - 2, -0.5, zb + 0.5], [hx1 + 2, -0.5, zb + 0.5], [hx1 + 2, G.h + 1.6, zb + 0.5], [hx0 - 2, G.h + 1.6, zb + 0.5], { c: 0xffb050, e: 2.6, r: 1, tone: 0.04, face: [G.x, 2, 280] });      // (the hall's light, as one sees it from in here)
    // the wall on the hall's side, as much of it as his last look back shows (dining2.js has it all, the same way: a frame of rough stones round the hole)
    sh.face = [G.x, 8, 340]; const hall = (u, v, d) => [u, v, zb + d];
    blocks(sh, hall, 35, 63, 0, 6.6, { rowH: 3.3, minW: 4, maxW: 8, pal: STONE, relief: 0.4, seed: 116, keep: (u, v) => !inHole(u, v, 2.0) }); blocks(sh, hall, 35, 63, 6.6, 24, { rowH: 5.5, minW: 8, maxW: 14, pal: PLASTER, relief: 0.2, seed: 117 });
    for (const [a, b, c, d] of [[35, hx0, 0, 24], [hx1, 63, 0, 24], [hx0, hx1, G.h, 24]]) sh.quad([a, c, zb - 0.1], [b, c, zb - 0.1], [b, d, zb - 0.1], [a, d, zb - 0.1], { c: 0x2a1e1a, tone: 0 });
    for (const [a, c] of [[hx0 - 2.6, hx0], [hx1, hx1 + 2.8]]) sh.add(GEO.cbox(c - a, G.h + 1.4, 1.6, 0.3), { pos: [(a + c) / 2, (G.h + 1.4) / 2, zb + 0.6], c: STONE[(a > G.x ? 1 : 3)], r: 0.9, tone: 0.16, jit: 0.2 });
    sh.add(GEO.cbox(G.w + 5.6, 1.4, 1.6, 0.3), { pos: [G.x, G.h + 0.7, zb + 0.6], rot: [0, 0, 0.04], c: STONE[2], r: 0.9, tone: 0.16, jit: 0.2 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) sh.quad([35 + i * 4.7, 0, zb + j * 4.7], [39.6 + i * 4.7, 0, zb + j * 4.7], [39.6 + i * 4.7, 0, zb + 4.6 + j * 4.7], [35 + i * 4.7, 0, zb + 4.6 + j * 4.7], { c: [0x8a5e48, 0x745040, 0x987052][(i * 2 + j) % 3], r: 0.5, tone: 0.2, face: [G.x, 40, 300] });
    oven('storeroom', 'lantern', [G.x - 1, 10, zb + 11], 2.2, { r: 1.4 }); sh.face = C;
    for (let i = 0; i < 9; i++) sh.add(GEO.cbox(1.5 + rd(), 0.9, 0.9, 0.12), { pos: [G.x + (rd() - 0.5) * 7, 0.4, Z1 + 0.2 + rd() * 0.9], rot: [rd() * 0.6, rd() * 3, 0], c: BRICK[(rd() * 6) | 0], r: 0.95, tone: 0.2 });      // (the bricks that dropped out: behind the boards)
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
  barrel(wf, X0 + 4.6, 0, 193, 0.7); sack(wf, X0 + 4, 0, 201.5, 0.85, 0.6); flour(wf, X0 + 3.8, 0, 206.5, 0.7, 2.1);
  crateAt(wf, X1 - 4, 0, 167.4, 6, 4.4, 6.5, 0.06); crateAt(wf, X1 - 4.2, 4.4, 167.6, 5.4, 3.8, 5.6, -0.1); barrel(wf, X1 - 4.8, 0, 195, 0.62); sack(wf, X1 - 4, 0, 220, 0.9, 1.3); flour(wf, X1 - 4.4, 0, 244, 0.75, 0.3); barrel(wf, X1 - 4, 0, 266, 0.34);
  // the dough table against the north wall, west of the door, where it all began: flour on it, a lump of dough - and behind it on the wall his rolling pins, by size, one hook empty
  wf.add(GEO.cbox(15, 0.8, 6, 0.2), { pos: [40, 9.6, Z0 + 3.8], c: WOOD_L, r: 0.75, tone: 0.16, jit: 0.06 }); for (const x of [33.4, 46.6]) wf.add(GEO.box(0.9, 9.2, 0.9), { pos: [x, 4.6, Z0 + 6], c: WOOD_D, tone: 0.2 });
  wf.add(GEO.ico(1, 2), { pos: [39, 10.6, Z0 + 4], scale: [2.0, 0.8, 1.8], c: 0xf0e2c4, r: 0.9, tone: 0.1 }); wf.add(GEO.ico(1, 1), { pos: [42.6, 10.05, Z0 + 3.8], scale: [2.8, 0.08, 2.2], c: 0xf4ecdc, r: 1, tone: 0.05 });
  wf.add(GEO.box(12, 0.5, 0.4), { pos: [39.6, 20.4, Z0 + 0.4], c: WOOD_D, tone: 0.2 }); for (let i = 0; i < 6; i++) if (i !== 3) wf.add(GEO.cyl(0.32 + 0.05 * i, 0.32 + 0.05 * i, 4.2 + 0.7 * i, 7), { pos: [34.6 + i * 2, 20 - (4.2 + 0.7 * i) / 2, Z0 + 0.9], c: [0xa87848, 0x8f6238, 0xb98a56][i % 3], r: 0.7, tone: 0.14 });
  flour(wf, 84.2, 0, 142.4, 0.8, 1.9); sack(wf, 88.6, 0, 142.6, 0.75, 1.2, 0x9a7a50);
  // THE BENCH: heavy planks on brick piers, clear of the wall for the air, and the week's stores on it. Underneath: him
  {
    const N = ST.bench, zm = (N.z0 + N.z1) / 2, L = N.z1 - N.z0, n = 5, w = (N.x1 - N.x0) / n;
    for (let i = 0; i < n; i++) nf.add(GEO.cbox(w - 0.22, N.top - N.y, L + 0.8 * Math.sin(i * 2.3), 0.14), { pos: [N.x0 + (i + 0.5) * w, (N.y + N.top) / 2, zm + 0.5 * Math.sin(i * 1.7)], rot: [0, 0, 0.006 * Math.sin(i * 5)], c: [WOOD, 0x8a6238, WOOD_D, 0x7a5638, WOOD][i], c2: WOOD_L, r: 0.85, tone: 0.2, jit: 0.05 });
    for (let k = 0; k < 4; k++) {
      const z = N.z0 + 2 + k * (L - 4) / 3; nf.add(GEO.cbox(N.x1 - N.x0 - 0.6, 0.9, 1.3, 0.12), { pos: [(N.x0 + N.x1) / 2, N.y - 0.45, z], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.06 });
      for (const x of [N.x0 + 1.4, N.x1 - 1.2]) for (let j = 0; j < 4; j++) nf.add(GEO.cbox(2.2 + 0.12 * Math.sin(j * 3 + k), 1.55, 2.2, 0.14), { pos: [x + 0.08 * Math.sin(j * 5 + k), 0.8 + j * 1.6, z + 0.07 * Math.cos(j * 4 + k)], rot: [0, 0.05 * Math.sin(j * 2 + k * 3), 0], c: BRICK[(j * 2 + k) % 6], r: 0.95, tone: 0.2, jit: 0.05 });
    }
    // on it (the men's side is where one works: the high things stand at the back)
    const y = N.top; flour(nf, 84.6, y, 157, 0.8, 0.4); flour(nf, 84.2, y, 161.6, 0.86, 2.1); flour(nf, 84.4, y + 4.6, 159.4, 0.72, 1.1); crateAt(nf, 81.8, y, 167.4, 8.4, 4.2, 5.6, 0.05); crateAt(nf, 83.2, y + 4.2, 167.0, 5.6, 3.6, 5, -0.12);
    for (let i = 0; i < 4; i++) wheel(nf, 84, y + i * 1.75, 174.2, 2.7 - 0.05 * i, 1.7); wheel(nf, 80, y, 175.4, 2.1, 1.5); jar(nf, 80.2, y, 171.6, 1.1, 3.8); sack(nf, 84.2, y, 180.4, 0.85, 1.4); sack(nf, 83.9, y, 185.4, 0.8, 0.3, 0x9a7a50); crateAt(nf, 83.6, y, 190, 6, 4.2, 4.6, -0.06);
    for (let i = 0; i < 3; i++) bottle(nf, 80.1 + 0.5 * (i % 2), y, 188.2 + i * 1.7, [0x3a5a2a, 0x6a2a2a, 0x3a5a2a][i]);
    // what hangs down over its edge on the men's side, and what one finds under a bench at this height: a cork, half a walnut, a bean or two, straw
    for (const [z, wz, h] of [[161.4, 3.6, 2.6], [172.6, 2.4, 1.7], [186.8, 3.2, 2.1]]) for (let i = 0; i < 4; i++) { const zz = z + (i / 3 - 0.5) * wz, hh = h * (0.7 + 0.3 * Math.sin(i * 2.6 + z)); nf.add(GEO.box(0.14, hh, wz / 3.4), { pos: [N.x0 - 0.12 + 0.1 * (i % 2), N.y + 0.5 - hh / 2, zz], rot: [0.04 * Math.sin(i * 3), 0, 0.05], c: 0x9a7a4e, c2: 0xb89a6a, r: 1, tone: 0.2, jit: 0.06 }); }
    for (const [x, z, k] of [[80.4, 158.6, 0], [85.6, 164.2, 1], [79.6, 170.4, 1], [85.9, 176.4, 0], [84.9, 186.8, 1], [80.9, 189.6, 0]]) if (k) nf.add(GEO.ico(0.42, 1), { pos: [x, 0.2, z], scale: [1.1, 0.7, 0.9], c: 0x8a5a34, r: 0.8, tone: 0.25, jit: 0.05 }); else nf.add(GEO.cyl(0.32, 0.36, 0.95, 7), { pos: [x, 0.34, z], rot: [1.57, z, 0], c: 0xc49a62, r: 0.95, tone: 0.2 });
    for (let i = 0; i < 26; i++) nf.add(GEO.box(0.07, 0.05, 0.9 + rd()), { pos: [78.6 + rd() * 8, 0.05, 155 + rd() * 37], rot: [0, rd() * 3, 0], c: 0xc0a060, r: 1, tone: 0.25 });
  }
  // copper on the walls (it catches the lamps), braids of garlic and strings of chillies
  for (const [x, z, dx] of [[X1 - 0.5, 174, -1], [X0 + 0.5, 170, 1]]) { for (let i = 0; i < 4; i++) pan(wf, x + dx * 0.7, 24, z + i * 3.6, 1.6 + (i % 2) * 0.4, 1.57, 2.6); wf.add(GEO.box(0.4, 0.4, 14), { pos: [x, 24.2, z + 5.4], ...IRON }); }
  // hanging from the joists over the sides: salami, prosciutto, garlic
  const hang = (x, z, kind) => {
    const top = H - 3.2, len = kind === 1 ? 9 : 6;
    wf.add(GEO.box(0.12, 2.2, 0.12), { pos: [x, top - 1.1, z], c: 0xb8a070, tone: 0.1 });
    if (kind === 1) wf.add(GEO.lathe([[0, 0], [1.2, 0.6], [2.1, 3.5], [1.8, 6.8], [0.7, 8.6], [0.3, 9]], 7), { pos: [x, top - 2.2 - len, z], rot: [0, x, 0.05], c: 0xb0583e, c2: 0xe8c4a8, r: 0.6, tone: 0.2, jit: 0.1 });
    else if (kind === 2) for (let i = 0; i < 5; i++) wf.add(GEO.ico(0.75, 1), { pos: [x + Math.sin(i * 2.4) * 0.5, top - 3 - i * 0.95, z + Math.cos(i * 2.4) * 0.5], c: 0xf4ecee, c2: 0xfaf4ee, r: 0.4, tone: 0.1, pair: false });
    else wf.add(GEO.cyl(0.75, 0.85, len, 7), { pos: [x, top - 2.2 - len / 2, z], rot: [0, 0, 0.04 * Math.sin(z)], c: 0x9c3426, c2: 0xb85a46, r: 0.55, tone: 0.2, jit: 0.06 });
  };
  for (let z = Z0 + 10; z < Z1 - 6; z += 7.5) { if (z < 200) hang(X0 + 7 + (rd() - 0.5) * 1.5, z, (rd() * 3) | 0); hang(X1 - 7 + (rd() - 0.5) * 1.5, z + 3, (rd() * 3) | 0); }
  wf.add(GEO.box(0.4, 0.4, 62), { pos: [X0 + 7, H - 3.2, Z0 + 36], ...IRON }); wf.add(GEO.box(0.4, 0.4, Z1 - Z0 - 12), { pos: [X1 - 7, H - 3.2, (Z0 + Z1) / 2], ...IRON });

  // ------------------------------------------------------------------ the light: three warm pendant lamps, the low sun through the window
  for (const [li, [x, y, z]] of ST.lamps.entries()) {
    nf.add(GEO.lathe([[0.4, 3.0], [1.0, 2.4], [3.2, 0.35], [3.5, 0]], 10), { pos: [x, y - 0.7, z], c: 0x8a4424, c2: 0xc87a44, m: 1, r: 0.4, tone: 0.3, pair: false, jit: 0.07 });
    nf.add(GEO.lathe([[3.4, 0.02], [0.95, 2.3], [0.2, 2.8]], 10), { pos: [x, y - 0.7, z], c: 0xc06a2c, c2: 0xe0904a, e: 1.4, r: 0.8, tone: 0.25, pair: false });
    nf.add(GEO.ico(0.55, 0), { pos: [x, y, z], c: 0xffd9a0, e: 10, tone: 0.05 });
    nf.add(GEO.box(0.16, H - y - 2.3, 0.16), { pos: [x, (H + y + 2.3) / 2, z], c: 0x1c1a20, tone: 0 });
    bake.push({ p: [x, y - 1, z], c: warm, k: 1.3, rad: 18 }, { p: [x, y - 14, z], c: warm, k: 0.55, rad: 24 });
    wet.push({ p: [x, y, z], r: 1.5, c: lin(0xffa040, 2.8) }); oven('storeroom', 'lamp', [x, y - 0.1, z], [1.35, 0.5, 0.62, 0.55, 0.5][li], { r: 0.9 });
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
  for (const [x, z, dx] of [[X0 + 0.2, 165, 1], [X1 - 0.2, 194.6, -1], [X1 - 0.2, 244, -1]]) {
    const px = x + dx * 1.7; nf.add(GEO.box(2.2, 0.3, 0.3), { pos: [x + dx * 0.9, 24.4, z], ...IRON }); nf.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [px, 22, z], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false });
    nf.add(GEO.cone(1.7, 1.3, 5), { pos: [px, 23.95, z], ...IRON }); bake.push({ p: [px + dx * 1.2, 21.5, z], c: gold, k: 1.2, rad: 10 }); oven('storeroom', 'lantern', [px, 22, z], 1, { r: 1 }); rays.glow([px, 22, z], 7, lin(0xffa24a), 0.16);
  }
  bake.push({ p: [ST.cx, 18, Z0 + 4], c: warm, k: 0.35, rad: 14 });            // the corridor's light spilling in through the door
  { // a lantern on the far wall, west of the arch: the old boards are just readable in its light (nothing more)
    const x = G.x - 11, z = Z1 - 0.2; nf.add(GEO.box(0.3, 0.3, 2.2), { pos: [x, 24.4, z - 0.9], ...IRON }); nf.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [x, 22, z - 1.7], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false });
    nf.add(GEO.cone(1.7, 1.3, 5), { pos: [x, 23.95, z - 1.7], ...IRON }); bake.push({ p: [x, 20, z - 3], c: gold, k: 1.0, rad: 13 }); oven('storeroom', 'lantern', [x, 22, z - 1.7], 0.8, { r: 1 }); rays.glow([x, 22, z - 1.7], 7, lin(0xffa24a), 0.16);
  }

  // ------------------------------------------------------------------ assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), S = 'storeroom';
  const root = new THREE.Group(); root.name = 'storeroom';
  const walls = wf.mesh(mat, shade, { name: 'storeWalls', set: S }), shell = sh.mesh(mat, shade, { name: 'storeShell', set: S }), middle = nf.mesh(mat, shade, { name: 'storeMiddle', set: S }), floor = makeFloor(FT);
  const stats = { shell: sh.tris, middle: nf.tris, walls: wf.tris }; stats.total = stats.shell + stats.middle + stats.walls; for (const m of [walls, shell, middle]) mirrored(m);
  if (OVEN.raw) { const fb = new FB(13); floorStandIn(fb, FT); fb.mesh(mat, null, { name: 'floorStandIn', set: S, kind: 'floor' }); }
  // the hall's light through the hole, once the boards have gone (its gain: the film): fingers of gold in the dust, low over the floor
  const draught = new Rays(12), gc = lin(0xffb45c); draught.glow([G.x, G.h * 0.55, Z1 + 1.0], 11, gc, 0.5); draught.glow([G.x, G.h * 0.5, Z1 - 1], 26, gc, 0.12);
  for (const [dx, dy, w, k] of [[-0.34, 0.16, 7, 0.5], [-0.14, 0.06, 9, 0.7], [0.03, 0.2, 8, 0.6], [0.2, 0.05, 9, 0.7], [0.4, 0.13, 7, 0.45]]) draught.ray([G.x + dx * 4, G.h * 0.55, Z1 + 1], [dx * 34, dy * 30, -34], 2.2, w, gc, k);
  draught.mat.uniforms.gain.value = 0; draught.mesh.renderOrder = 6; draught.mesh.visible = false;
  root.add(floor, shell, middle, walls, rays.mesh, draught.mesh);
  return { root, walls, rays, draught, wet, practicals, stats };
}
