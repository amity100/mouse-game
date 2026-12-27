// THE LAP'S THINGS (v64): what stands and lies about a working kitchen in the middle of service, at its real size (1 unit = 7 cm).
// NOTHING HERE IS SET OUT FOR A GAME (the owner: "as if thrown or put down at random, like a real restaurant - not as if a waiter
// had built the rat an obstacle course"): the builders below make single things - a crate, a crate gone over, a wheel of cheese,
// a demijohn, a billet of firewood, what rolls out of a crate, what gets trodden into the tiles. lap.js heaps them: several to a
// heap, each at its own turn, each heap with its reason.
// What the game asks of a heap is only this: what is in a lane it blocks stands clearly taller than his jump (round it); what lies
// right across is clearly lower (over it); the oven door is a slab at his head's height with light under it (under it).
// Each builder works in the thing's own frame: x to his LEFT, z ahead, y up.
import { F } from '../world/facetprops.js';
import * as PR from '../world/props.js';

const C = PR.C, H2 = Math.PI / 2;
const rnd = (n) => { const s = Math.sin(n * 91.17 + 13.7) * 43758.5453; return s - Math.floor(s); };
const PINE = 0xc8ad80;      // the delivery's crates: pale poplar - they stand out from the dark red tiles and the teal tables
const IRON = { color: 0x2a282e, metal: 0.65, rough: 0.5, tone: 0.2, pair: false };
const IRON_L = { color: 0x4a4650, metal: 0.6, rough: 0.55, tone: 0.14, pair: false };
const BRASS = { color: C.brass, metal: 0.92, rough: 0.3, tone: 0.24, pair: false, dent: 0.16 };
export const CRATE = { w: 6.4, h: 3.5, d: 4.6 };      // a produce crate: 45 x 25 x 32 cm

// what is heaped in a crate: [its builder, its size, the room one takes]
const HEAP = {
  tomato: { step: 1.14, col: C.tomato, put: (b, x, y, z, k) => PR.tomato(b, x, y, z, 1.14 * k, true) },
  lemon: { step: 1.12, col: C.lemon, put: (b, x, y, z, k, i) => PR.lemon(b, x, y, z, 1.12 * k, i * 1.3) },
  onion: { step: 1.2, col: C.onion, put: (b, x, y, z, k) => PR.onion(b, x, y, z, 1.18 * k) },
  pepper: { step: 1.34, col: C.pepperY, put: (b, x, y, z, k, i) => PR.pepper(b, x, y, z, 0.98 * k, [C.pepperR, C.pepperY, C.pepperG][i % 3], i * 0.9) },
  eggplant: { step: 1.5, col: C.eggplant, put: (b, x, y, z, k, i) => PR.eggplant(b, x, y, z, 1.05 * k, 0.5 * ((i % 3) - 1)) },
};
function heap(b, iw, id, y, kind, seed) {
  const K = HEAP[kind], nx = Math.max(2, Math.floor(iw / K.step)), nz = Math.max(2, Math.floor(id / K.step)); let i = 0;
  b.fadd(F.box(iw, 0.2, id), { pos: [0, y - 0.1, 0], color: 0x2e1a10, rough: 0.9, tone: 0.1 });      // (the bed of the heap, in the boards' shadow)
  for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++, i++) K.put(b, (a + 0.5) / nx * iw - iw / 2 + (rnd(seed * 3.1 + i) - 0.5) * 0.16, y, (c + 0.5) / nz * id - id / 2 + (rnd(seed + i * 1.7) - 0.5) * 0.16, 0.94 + 0.12 * rnd(i * 5.3 + seed), i);
  for (let a = 0; a < nx - 1; a++) for (let c = 0; c < nz - 1; c++, i++) { if (rnd(seed * 7.7 + i) < 0.22) continue; K.put(b, (a + 1) / nx * iw - iw / 2, y + K.step * 0.6, (c + 1) / nz * id - id / 2, 0.92, i); }      // the heap over them
  if (kind === 'tomato') { PR.leaf(b, -iw * 0.2, y + K.step * 1.15, 0.1, 1.5, 0.6, 0.5, C.basil); PR.leaf(b, iw * 0.24, y + K.step * 1.1, 0.5, 1.3, 2.4, 0.4, C.basil); }
}
/** one of the delivery's crates (w across its own x): heaped with `kind`, or boarded over (it carries another); the grower's
 *  label - kraft paper, his mark in the colour of what is inside, his lines of type - on both long faces */
export function crate(b, x, y, z, { w = CRATE.w, h = CRATE.h, d = CRATE.d, ry = 0, kind = null, mark = kind, seed = 1, open = !!kind, color = PINE } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  PR.crate(b, 0, 0, 0, { w, h, d, color, open });
  if (kind) heap(b, w - 0.95, d - 0.95, h - 0.8, kind, seed);
  for (const f of [-1, 1]) {
    b.push([0, 0, 0], [0, f > 0 ? Math.PI : 0, 0]); const zf = -d / 2 - 0.03, ly = h * 0.5;
    b.fadd(F.box(2.7, 1.3, 0.05), { pos: [0.3 * f, ly, zf], rot: [0, 0, 0.03 * f], color: 0xc4ad84, color2: 0xdccaa2, rough: 0.9, tone: 0.05 });
    b.fadd(F.cyl(0.4, 0.4, 0.04, 9), { pos: [0.3 * f - 0.8, ly, zf - 0.03], rot: [H2, 0, 0], color: HEAP[mark]?.col ?? 0xb3241c, rough: 0.6, tone: 0.05 });
    for (let i = 0; i < 3; i++) b.fadd(F.box(1.0 - i * 0.2, 0.12, 0.04), { pos: [0.3 * f + 0.5, ly + 0.32 - i * 0.3, zf - 0.03], color: 0x5a2a1a, rough: 0.9, tone: 0.05 });
    b.pop();
  }
  b.pop();
}
/** an oil tin (5 litres: green and gold, its cap and its handle) */
export function tin(b, x, y, z, ry = 0, col = 0x2f6b3a) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.tbox(2.0, 3.1, 1.4, 0.02), { pos: [0, 1.55, 0], color: col, metal: 0.5, rough: 0.4, tone: 0.12, pair: false });
  b.fadd(F.box(2.02, 1.1, 1.42), { pos: [0, 1.7, 0], color: 0xe2b83a, metal: 0.5, rough: 0.4, tone: 0.08 });
  b.fadd(F.cyl(0.22, 0.22, 0.3, 6), { pos: [0.6, 3.25, 0], ...BRASS }); b.fadd(F.torus(0.34, 0.06, 4, 7, Math.PI), { pos: [-0.3, 3.1, 0], ...IRON });
  b.pop();
}
/** loose produce on the tiles, as it rolled: [x, z, size] each */
export function spill(b, kind, pts, seed = 1) { const K = HEAP[kind]; pts.forEach(([x, z, k = 1], i) => K.put(b, x, 0, z, k, i + seed)); }
/** a crate gone over onto its long side - its open top faces +z of its own frame (ry turns it); a few of what it held still in it */
export function crateTipped(b, x, z, { w = 5.0, h = CRATE.h, d = CRATE.d, ry = 0, kind = 'lemon', seed = 1, color = PINE } = {}) {
  b.push([x, 0, z], [0, ry, 0]);
  b.push([0, d / 2, -h / 2], [H2, 0, 0]); crate(b, 0, 0, 0, { w, h, d, kind: null, mark: kind, open: true, seed, color }); b.pop();
  const K = HEAP[kind]; for (let i = 0; i < 4; i++) K.put(b, (i - 1.5) * w * 0.2 + (rnd(seed + i) - 0.5) * 0.3, 0.32, -h * 0.12 + rnd(seed * 3 + i) * h * 0.4, 0.95, i);      // (what has not rolled out: on the side that is now its floor)
  b.pop();
}
/** A WHEEL OF PARMIGIANO (38 cm across, 20 high): the gold rind, the dairy's brand burnt round it in a band, the consortium's oval
 *  on its face. lean: tipped up on its rim (rad from flat) - it rests against whatever stands at its +x */
export function wheel(b, x, y, z, { r = 2.7, h = 2.9, ry = 0, lean = 0, seed = 1 } = {}) {
  b.push([x, y, z], [0, ry, 0]); b.push([0, lean ? r * Math.sin(lean) : 0, 0], [0, 0, lean]);
  b.fadd(F.lathe([[0, 0], [r * 0.93, 0], [r, h * 0.12], [r * 1.015, h * 0.5], [r, h * 0.88], [r * 0.93, h], [0, h]], 12), { color: 0xc99636, color2: 0xe6bd62, rough: 0.6, tone: 0.16, jit: 0.012, pair: false });
  b.fadd(F.cyl(r * 1.025, r * 1.025, h * 0.3, 12, true), { pos: [0, h * 0.5, 0], color: 0xa9782a, color2: 0xbd8a34, rough: 0.7, tone: 0.1 });      // the brand, round it
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + seed; b.fadd(F.box(0.5, h * 0.12, 0.06), { pos: [Math.sin(a) * r * 1.035, h * 0.5, Math.cos(a) * r * 1.035], rot: [0, a, 0], color: 0x6e4a18, rough: 0.8, tone: 0.05 }); }
  b.fadd(F.cyl(r * 0.36, r * 0.36, 0.05, 9), { pos: [r * 0.2, h + 0.01, -r * 0.1], scale: [1.5, 1, 1], rot: [0, seed, 0], color: 0x8c2f1c, rough: 0.7, tone: 0.06 });      // the oval
  b.pop(); b.pop();
}
/** A DAMIGIANA: the cellar's green glass demijohn in its straw basket - two ears, a cork */
export function demijohn(b, x, y, z, { r = 2.1, h = 6.3, ry = 0, glass = C.glassG, straw = 0xb48a48 } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.lathe([[0, 0.1], [r * 0.7, 0.1], [r * 0.97, h * 0.16], [r, h * 0.34], [r * 0.9, h * 0.5], [r * 0.56, h * 0.66], [r * 0.2, h * 0.77], [r * 0.17, h * 0.93], [r * 0.24, h * 0.95], [r * 0.24, h * 0.985], [0, h * 0.985]], 10), { color: glass, rough: 0.1, metal: 0.1, tone: 0.24, pair: false });
  b.fadd(F.lathe([[0, 0], [r * 0.76, 0], [r * 1.04, h * 0.16], [r * 1.06, h * 0.34], [r * 0.97, h * 0.47], [r * 0.93, h * 0.5]], 10), { color: straw, color2: 0xd8b672, rough: 0.9, tone: 0.2, jit: 0.02, ao: 0.3,
    paint: (px, py, pz, nx, ny, nz, c) => c.multiplyScalar(0.86 + 0.16 * Math.abs(Math.sin(py * 7.5)) ) });      // the basket, its rows of plait
  b.fadd(F.torus(r * 0.95, 0.15, 4, 10), { pos: [0, h * 0.49, 0], rot: [H2, 0, 0], color: 0x9a7438, rough: 0.9, tone: 0.14 });
  for (const sx of [-1, 1]) b.fadd(F.torus(0.62, 0.11, 3, 6, Math.PI), { pos: [sx * r * 0.97, h * 0.5, 0], rot: [0, 0, 0], color: 0x9a7438, rough: 0.9, tone: 0.14 });      // its ears
  b.fadd(F.cyl(0.2, 0.26, 0.5, 6), { pos: [0, h + 0.14, 0], color: 0xb08a5a, rough: 0.9, tone: 0.1 });      // the cork
  b.pop();
}
/** a billet of firewood for the bread oven (its length along its own x): bark, the pale ends where it was sawn; half: split down its length */
export function billet(b, x, y, z, { len = 5.6, r = 0.8, ry = 0, rz = 0, seed = 1 } = {}) {
  b.push([x, y + r, z], [0, ry, rz]);
  b.fadd(F.cyl(r, r * (0.86 + 0.14 * rnd(seed)), len, 7), { rot: [0, 0, H2], scale: [1, 1, 0.9 + 0.2 * rnd(seed * 3)], color: 0x80562e, color2: 0xa87a48, rough: 0.95, tone: 0.2, jit: 0.07, pair: false });
  for (const sx of [-1, 1]) { b.fadd(F.cyl(r * 0.84, r * 0.84, 0.07, 7), { pos: [sx * (len / 2 + 0.01), 0, 0], rot: [0, 0, H2], color: 0xd2ac74, color2: 0xe8cc9a, rough: 0.9, tone: 0.1 }); b.fadd(F.cyl(r * 0.3, r * 0.3, 0.09, 5), { pos: [sx * (len / 2 + 0.02), 0, 0.05], rot: [0, 0, H2], color: 0xa87c48, rough: 0.9, tone: 0.06 }); }
  b.pop();
}
/** small flat things trodden into the tiles: [x, z] each (leaf scraps, onion skin, bark) */
export function scraps(b, pts, color = 0x9a7a48, k = 1) { pts.forEach(([x, z], i) => b.fadd(F.tris([[-0.36 * k, 0.1 * k, -0.02 * k], [0.02 * k, 0, 0.26 * k], [0.04 * k, 0.02 * k, -0.2 * k], [0.04 * k, 0.02 * k, -0.2 * k], [0.02 * k, 0, 0.26 * k], [0.32 * k, 0.13 * k, 0.06 * k]]), { pos: [x, 0.035 + 0.004 * (i % 3), z], rot: [0, i * 2.4, 0], scale: 0.85 + 0.12 * (i % 4), color, rough: 0.9, tone: 0.28, pair: false })); }
/** flour out over the tiles: a thin white patch, no two the same */
export function dusting(b, x, z, sx = 2, sz = 3, ry = 0, seed = 1) { b.fadd(F.rock(1, 1, seed, 0.28), { pos: [x, 0.012, z], rot: [0, ry, 0], scale: [sx, 0.035, sz], color: 0xd9d1bd, color2: C.flour, rough: 1, tone: 0.04, pair: false }); }
/** a kitchen cloth dropped on the tiles: flat, grey with use, the house's red stripe gone dull (nothing a rat would go round) */
export function cloth(b, x, z, ry = 0) {
  b.push([x, 0, z], [0, ry, 0]);
  b.fadd(F.tbox(2.3, 0.05, 1.6, 0.04, 0.02), { pos: [0, 0.035, 0], color: 0x8d8470, color2: 0x9c937e, rough: 1, tone: 0.05, jit: 0.04 });
  b.fadd(F.tbox(0.9, 0.05, 1.2, 0.04, 0.02), { pos: [0.85, 0.06, 0.25], rot: [0, 0.35, 0], color: 0x857c69, color2: 0x968d78, rough: 1, tone: 0.05, jit: 0.04 });      // (a corner of it lying over itself)
  b.fadd(F.box(2.32, 0.012, 0.2), { pos: [0, 0.066, -0.45], color: 0x6f2a22, rough: 1, tone: 0.03 });
  b.pop();
}
/** a wooden spoon lying where it was dropped */
export function spoon(b, x, z, ry = 0) {
  b.push([x, 0.14, z], [0, ry, 0]);
  b.fadd(F.cyl(0.11, 0.14, 3.2, 5), { rot: [0, 0, H2], color: 0xb08350, color2: 0xcfa26a, rough: 0.8, tone: 0.12 });
  b.fadd(F.ico(0.5, 0), { pos: [1.9, 0, 0], scale: [1.15, 0.3, 0.8], color: 0xb08350, color2: 0xcfa26a, rough: 0.8, tone: 0.12 });
  b.pop();
}
/** a potato (a lump, earth on it) */
export function potato(b, x, y, z, k = 1, i = 0) { b.fadd(F.rock(0.62 * k, 0, 3 + i * 1.7, 0.2), { pos: [x, y + 0.42 * k, z], rot: [0, i * 1.9, 0], scale: [1.35, 0.8, 1], color: 0x8f6f42, color2: 0xb69562, rough: 0.95, tone: 0.16, pair: false }); }

/** THE RANGE'S BREAD OVEN, ITS DOOR LET DOWN and the morning's loaves drawn out on it: a slab level at his head's height (y: its
 *  underside) - there is light under it, and the tiles run on: he goes flat. xr: the range's face; xt: how far out the door's
 *  lip reaches; w: along the run. The door's inside is cream enamel (it is seen from above: a pale slab over dark tiles, the
 *  fire's light on the floor under it), a black tin of loaves on it; behind it the mouth of the oven, the brightest thing on the range. */
export function ovenDoor(b, xr, xt, { w = 6.4, y = 2.6 } = {}) {
  const dir = Math.sign(xt - xr), len = Math.abs(xt - xr), mh = 6.6, top = y + mh + 0.5;
  // the mouth in the range's face: an iron surround, the glow, the rack
  b.fadd(F.box(0.5, 0.8, w + 1.5), { pos: [xr + dir * 0.1, top + 0.2, 0], ...IRON });
  for (const sz of [-1, 1]) b.fadd(F.box(0.5, mh + 0.9, 0.75), { pos: [xr + dir * 0.1, y + (mh + 0.9) / 2 - 0.3, sz * (w / 2 + 0.38)], ...IRON });
  b.fadd(F.box(0.24, mh + 0.2, w), { pos: [xr - dir * 0.02, y + mh / 2 + 0.2, 0], color: 0xff7a1c, color2: 0xffb040, rough: 1, tone: 0.3, emit: 3.4, pair: false });
  b.fadd(F.box(0.26, mh * 0.42, w * 0.6), { pos: [xr + dir * 0.02, y + mh * 0.3, 0], color: 0xffd070, rough: 1, tone: 0.2, emit: 6 });      // (the heart of the fire)
  for (let i = 0; i < 3; i++) b.fadd(F.box(0.3, 0.16, w + 0.1), { pos: [xr + dir * 0.2, y + 1.5 + i * (mh - 1.6) / 2.2, 0], ...IRON });
  // the door: hinged on the range at y, level (its lip a hair low), its inside face up; under its lip the brass rail it is opened by
  b.push([xr, y, 0], [0, 0, -dir * 0.03]);
  b.fadd(F.tbox(len, 0.44, w, 0, 0.015), { pos: [dir * len / 2, 0.22, 0], ...IRON });
  b.fadd(F.box(len - 0.9, 0.1, w - 0.9), { pos: [dir * len / 2, 0.47, 0], color: 0xe9dfc6, color2: 0xf6efdc, rough: 0.35, tone: 0.06, pair: false });      // the enamel
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) b.fadd(F.cyl(0.14, 0.14, 0.1, 5), { pos: [dir * (0.6 + i * (len - 1.2) / 2), 0.5, sz * (w / 2 - 0.22)], ...BRASS });
  PR.beam(b, [dir * (len - 0.3), -0.3, -w * 0.3], [dir * (len - 0.3), -0.3, w * 0.3], 0.3, BRASS);
  for (const sz of [-1, 1]) b.fadd(F.box(0.24, 0.5, 0.24), { pos: [dir * (len - 0.3), -0.1, sz * w * 0.3], ...BRASS });
  // the tin, and the loaves: four of them, gold, slashed
  const tx = dir * (len * 0.52), tw = len - 2.2, td = w - 1.6;
  b.fadd(F.tbox(tw, 0.5, td, -0.03, -0.03), { pos: [tx, 0.78, 0], color: 0x1c1a1e, metal: 0.6, rough: 0.45, tone: 0.16, pair: false });
  for (let i = 0; i < 4; i++) { const lx = tx + ((i % 2) - 0.5) * tw * 0.5, lz = (i < 2 ? -0.5 : 0.5) * td * 0.5; PR.loaf(b, lx, 1.02, lz, { ry: 0.25 * ((i % 3) - 1), s: 0.62 }); }
  b.pop();
  for (const sz of [-1, 1]) PR.beam(b, [xr + dir * 2.3, y + 0.4, sz * (w / 2 - 0.08)], [xr + dir * 0.25, y + 2.7, sz * (w / 2 + 0.1)], 0.16, IRON_L);      // its two stays, short, by the hinge
  b.fadd(F.cyl(0.5, 0.5, 0.03, 14), { pos: [xr + dir * len * 0.42, 0.035, 0], scale: [len * 0.95, 1, w * 0.62], color: 0xff8a2a, rough: 1, tone: 0.06, emit: 0.7 });      // the fire's light on the tiles under it
}
/** what a cook has set down on the tiles at his heel, off the fire. steel: his tall stock pot, its lid on. copper: the wide
 *  copper pan of stock, its lid off and leaning on it, the ladle standing in it. z: where along the run */
export function stockpots(b, xi, xo, z = 0, copper = false) {
  const dir = Math.sign(xo - xi), W = Math.abs(xo - xi), r = Math.min(copper ? 1.42 : 1.6, (W - 0.5) / 2), x = xi + dir * (r + (copper ? 0.12 : 0.25));
  if (!copper) PR.pot(b, x, 0, z, { r, h: 4.3, color: C.steel, lid: true, seg: 12 });
  else {
    PR.pot(b, x, 0, z, { r, h: 3.7, color: C.copper, metal: 1, rough: 0.3, seg: 12, inside: 0x8a5a22 });
    b.fadd(F.cyl(0.11, 0.13, 4.4, 5), { pos: [x + 0.5, 4.3, z - 0.3], rot: [0.3, 0, -0.42], color: C.steel, metal: 0.9, rough: 0.3, tone: 0.15 });      // the ladle's handle
    b.push([x + dir * (r + 0.55), 0, z + 1.0], [0, 0.5, 0]); b.push([0, 1.38, 0], [0, 0, dir * 1.2]); PR.potLid(b, { r: r * 1.02, color: C.copper }); b.pop(); b.pop();      // its lid, stood against it
  }
  b.fadd(F.cyl(0.5, 0.5, 0.03, 12), { pos: [x, 0.03, z], scale: [r * 2.9, 1, r * 2.9], color: 0x1a0d0a, rough: 1, tone: 0 });      // (its ring of wet on the tiles)
}

// ------------------------------------------------------------------------------------------------ the cleaner's things (the first run)
const ZINC = { color: 0x8a9498, color2: 0xa9b2b4, metal: 0.6, rough: 0.48, tone: 0.18, pair: false, dent: 0.12 };
/** THE CLEANER'S PAIL (30 cm high, 32 across): galvanised, a rolled rim and two hoops, its wire bail fallen to one side, the
 *  wringer - a perforated cone in an iron frame - hooked over the rim, its lever standing up; grey water, a scum of suds */
export function pail(b, x, z, { ry = 0, r = 2.15, h = 4.3 } = {}) {
  b.push([x, 0, z], [0, ry, 0]);
  b.fadd(F.lathe([[0, 0], [r * 0.76, 0], [r * 0.8, 0.14], [r, h], [r * 1.05, h], [r * 1.05, h + 0.16], [r * 0.94, h + 0.16], [r * 0.74, 0.42], [0, 0.42]], 12), ZINC);
  for (const yy of [0.9, h * 0.62]) { const rr = r * (0.8 + 0.2 * yy / h) + 0.04; b.fadd(F.cyl(rr, rr - 0.012, 0.2, 12, true), { pos: [0, yy, 0], color: 0x737c80, metal: 0.6, rough: 0.5, tone: 0.1 }); }
  b.fadd(F.cyl(r * 0.9, r * 0.9, 0.04, 12), { pos: [0, h * 0.74, 0], color: 0x6f766f, color2: 0x858b82, rough: 0.25, metal: 0.2, tone: 0.06 });      // the water he has done half the floor with
  for (let i = 0; i < 5; i++) { const a = 0.7 + i * 1.17, q = r * (0.35 + 0.4 * rnd(i * 3.3)); b.fadd(F.rock(0.42 + 0.2 * rnd(i), 1, i + 2, 0.2), { pos: [Math.sin(a) * q, h * 0.74 + 0.08, Math.cos(a) * q], scale: [1, 0.35, 1], color: 0xd8d6cc, rough: 0.9, tone: 0.08, pair: false }); }      // suds
  for (const sx of [-1, 1]) b.fadd(F.box(0.34, 0.5, 0.14), { pos: [sx * (r * 1.0), h - 0.3, 0], ...IRON_L });      // the bail's ears
  b.fadd(F.torus(r * 1.03, 0.07, 3, 10, Math.PI), { pos: [0, h - 0.28, 0], rot: [-1.32, 0, 0], ...IRON_L });      // ... and the bail, down against its side
  // the wringer: on the rim at its far side (+z), the lever up and back
  b.push([0, h + 0.1, r * 0.5], [0.06, 0, 0]);
  b.fadd(F.tbox(r * 1.5, 1.7, r * 0.95, -0.12, -0.2), { pos: [0, 0.3, 0], ...ZINC, color: 0x7b858a, color2: 0x98a2a5 });
  for (let i = 0; i < 4; i++) b.fadd(F.box(r * 1.3, 0.13, 0.06), { pos: [0, -0.3 + i * 0.38, -r * 0.5 - 0.02 + i * 0.03], color: 0x23272a, rough: 0.6, tone: 0.04 });      // its slots
  b.fadd(F.rock(1, 1, 7, 0.22), { pos: [-r * 0.3, 1.05, -0.1], scale: [r * 0.62, 0.42, r * 0.5], color: 0x8d8470, color2: 0xa29983, rough: 1, tone: 0.1, pair: false });      // the floor cloth he wrung out, left in it
  b.fadd(F.tbox(r * 0.7, 1.5, 0.1, 0.1, 0), { pos: [-r * 0.36, 0.25, -r * 0.5 - 0.1], rot: [0.1, 0, 0.05], color: 0x8d8470, color2: 0x9c937e, rough: 1, tone: 0.06, jit: 0.03 });      // ... a corner of it hanging out over the front
  b.fadd(F.cyl(0.12, 0.12, r * 1.7, 5), { pos: [0, 1.15, 0.1], rot: [0, 0, H2], ...IRON });      // the pivot
  b.fadd(F.cyl(0.13, 0.15, 4.4, 5), { pos: [r * 0.78, 3.1, 0.75], rot: [0.34, 0, 0], ...IRON_L });      // the lever
  b.fadd(F.cyl(0.24, 0.24, 1.1, 6), { pos: [r * 0.78, 5.35, 1.55], rot: [0.34, 0, 0], color: 0xb3241c, rough: 0.6, tone: 0.1 });      // its red grip
  b.pop();
  b.pop();
}
/** THE LINEN BASKET: wicker, two rope handles, the morning's kitchen whites thrown in - an apron's strings over the rim */
export function hamper(b, x, z, { ry = 0, r = 2.5, h = 4.6 } = {}) {
  b.push([x, 0, z], [0, ry, 0]);
  b.fadd(F.lathe([[0, 0], [r * 0.8, 0], [r * 0.86, 0.2], [r, h], [r * 1.06, h + 0.1], [r * 0.98, h + 0.3], [r * 0.9, h], [0, h - 0.5]], 11), { color: 0x9a7438, color2: 0xc49a56, rough: 0.9, tone: 0.2, jit: 0.02, ao: 0.3, pair: false,
    paint: (px, py, pz, nx, ny, nz, c) => c.multiplyScalar(0.84 + 0.18 * Math.abs(Math.sin(py * 6.5))) });      // its rows of plait
  for (const yy of [0.25, h * 0.5, h + 0.15]) { const rr = r * (0.86 + 0.14 * yy / h) + 0.05; b.fadd(F.torus(rr, 0.14, 4, 11), { pos: [0, yy, 0], rot: [H2, 0, 0], color: 0x7d5c2a, rough: 0.9, tone: 0.14 }); }
  for (const sx of [-1, 1]) b.fadd(F.torus(0.6, 0.1, 3, 6, Math.PI), { pos: [sx * r * 1.04, h * 0.8, 0], rot: [0, H2, 0], color: 0xcdb98c, rough: 0.9, tone: 0.1 });      // rope handles
  // the whites: a heap of them, a cloth with the house's red stripe on top, an apron hanging out over the rim by its strings
  b.fadd(F.rock(1, 1, 5, 0.2), { pos: [-0.2, h + 0.2, 0.1], scale: [r * 0.82, 1.0, r * 0.8], color: 0xcfc8b6, color2: 0xe6dfcd, rough: 0.95, tone: 0.14, pair: false });
  b.fadd(F.rock(1, 1, 9, 0.24), { pos: [0.7, h + 0.85, -0.5], scale: [r * 0.5, 0.55, r * 0.46], color: 0xd8d2c2, color2: 0xeee8d8, rough: 0.95, tone: 0.12, pair: false });
  b.fadd(F.box(r * 0.9, 0.05, 0.3), { pos: [0.7, h + 1.3, -0.5], rot: [0.1, 0.5, 0.08], color: 0x9e2a20, rough: 0.9, tone: 0.05 });
  b.fadd(F.tbox(1.9, 2.6, 0.12, 0.1, 0), { pos: [-0.5, h - 1.0, r * 0.98 + 0.08], rot: [0.14, 0, 0.06], color: 0xc9c2b0, color2: 0xe0d9c7, rough: 0.95, tone: 0.1, jit: 0.04 });
  for (const sx of [-1, 1]) b.fadd(F.box(0.1, 1.9, 0.05), { pos: [-0.5 + sx * 0.8 + 0.15 * sx, h - 3.0, r * 0.98 + 0.2], rot: [0.06, 0, 0.12 * sx], color: 0xb9b2a0, rough: 0.95, tone: 0.06 });
  b.pop();
}

