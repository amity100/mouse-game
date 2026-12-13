// THE LAP'S THINGS (v63): what stands in the aisles of a working kitchen, at its real size (1 unit = 7 cm).
// THREE WORDS - the tutorial's own - and each looks the same every time it is met:
//   CRATES / A PILE: taller than he is, right down to the tiles          -> round it
//   A SACK OF FLOUR LYING ACROSS: low and long                           -> over it
//   THE RANGE'S OVEN DOOR LET DOWN: a slab at his head's height          -> under it
// NOTHING STANDS ALONE IN THE MIDDLE OF AN AISLE (the owner, of the pilot's things: "not logical ... as if for the game").
// Every thing here belongs to somebody's work and stands where that work is done: the morning's delivery put down along the
// foot of the prep table (produce, in the grower's pale crates) and of the pasta counter (flour, the mill's sacks), the range's own oven door, the cooks' own crates and stock pots at their feet. A thing fills the lanes it takes from the lane's
// edge right to the table's foot - a wall with a way past it, never an island with tiles all round.
// Each builder works in the thing's own frame: x to his LEFT, z ahead, y up. xi is the edge of the last lane it takes (it
// comes exactly up to it: the lane beside is free and looks it), xo the foot of the table it stands against.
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
export function crate(b, x, y, z, { w = CRATE.w, h = CRATE.h, d = CRATE.d, ry = 0, kind = null, mark = kind, seed = 1 } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  PR.crate(b, 0, 0, 0, { w, h, d, color: PINE, open: !!kind });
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
function tin(b, x, y, z, ry = 0, col = 0x2f6b3a) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.tbox(2.0, 3.1, 1.4, 0.02), { pos: [0, 1.55, 0], color: col, metal: 0.5, rough: 0.4, tone: 0.12, pair: false });
  b.fadd(F.box(2.02, 1.1, 1.42), { pos: [0, 1.7, 0], color: 0xe2b83a, metal: 0.5, rough: 0.4, tone: 0.08 });
  b.fadd(F.cyl(0.22, 0.22, 0.3, 6), { pos: [0.6, 3.25, 0], ...BRASS }); b.fadd(F.torus(0.34, 0.06, 4, 7, Math.PI), { pos: [-0.3, 3.1, 0], ...IRON });
  b.pop();
}
/** CRATES, from the lane's edge to the table's foot. IN the lanes they are one crate high, heaped (he is seen over it from behind,
 *  and it never fills the side of the picture as the lens passes); what room is left to the table's foot takes the tall part of
 *  the stack - a second crate end on with another on it - or the oil. flat: the crate in the lanes is boarded over and bare
 *  (he steps in right behind it: whatever lay on its lid stood between him and the lens). kinds: what is in them. */
export function crates(b, xi, xo, { kinds = ['tomato', 'lemon'], seed = 1, flat = false } = {}) {
  const dir = Math.sign(xo - xi), W = Math.abs(xo - xi), { w: CW, h: CH, d: CD } = CRATE, xa = xi + dir * (CW / 2 + 0.12), rest = W - CW - 0.12;
  crate(b, xa, 0, 0, { ry: 0.025 * dir, kind: flat ? null : kinds[0], mark: kinds[0], seed });
  if (rest > 3.6) {
    const xb = xi + dir * (CW + 0.4 + CD / 2);
    crate(b, xb, 0, -0.5, { ry: H2 + 0.07 * dir, kind: null, mark: kinds[1] || kinds[0], seed: seed + 2 });
    crate(b, xb + dir * 0.2, CH, -0.6, { w: CW - 0.6, h: CH - 0.4, d: CD - 0.4, ry: H2 - 0.1 * dir, kind: kinds[1] || kinds[0], seed: seed + 3 });
    if (rest > 5.4) tin(b, xo - dir * 0.6, 0, 2.4, 0.3);
  } else if (rest > 1.4) { const xt = xi + dir * (CW + 0.2 + rest / 2); tin(b, xt, 0, -0.9, H2 + 0.12); tin(b, xt + dir * 0.05, 0, 0.9, H2 - 0.2, 0x8a2a20); tin(b, xt, 3.12, -0.5, H2 + 0.5); }
}
/** A PILE OF FLOUR, the mill's own sacks: lying along the run one on another, a stack to each entry of `cols` (how many high)
 *  from the lane's edge outwards; tied ones standing behind them against the counter. Each sack's sewn end - its seam, its two
 *  ears - is what the lens sees of the ones that lie with their backs to it. */
export function sacks(b, xi, xo, sackBody, { cols = [3], seed = 1, k = 1 } = {}) {
  const dir = Math.sign(xo - xi), W = Math.abs(xo - xi), cw = 4.3 * k + 0.12;
  cols.forEach((n, c) => {
    const xa = xi + dir * (2.15 * k + 0.14 + c * cw);
    for (let i = 0; i < n; i++) {      // (each sinks a little into the one under it; the top one askew)
      const top = i === n - 1 && n > 1, back = (i + c) % 2 === 0;
      b.push([xa + dir * (top ? 0.4 : 0.1 * i), 1.5 * i, (i % 2 ? 0.7 : -0.5) + c * 0.8], [0, (back ? -1 : 1) * H2 + 0.07 * (rnd(seed + i + c * 5) - 0.5) + (top ? 0.2 * dir : 0), 0], [1, 1, k]);
      b.push([1.0, 0, 0]); sackBody(b, false); b.pop();
      b.fadd(F.box(0.06, 0.07, 2.7), { pos: [-4.88, 0.6, 0], color: 0xa8966c, rough: 0.9, tone: 0.1 });      // the seam across its sewn end ...
      for (const sz of [-1, 1]) b.fadd(F.cone(0.46, 1.0, 4), { pos: [-4.6, 0.62, sz * 1.72], rot: [0.5 * sz, 0, H2 * 0.8], color: 0xd9ccaa, color2: 0xefe6cc, rough: 0.95, tone: 0.1 });      // ... and its two ears
      b.pop();
    }
  });
  const rest = W - cols.length * cw - 0.14;
  if (rest > 2.4) { PR.sack(b, xo - dir * 1.7, 0, 2.2, { s: 0.82, ry: 0.4, color: 0xc9b083 }); PR.sack(b, xo - dir * 1.9, 0, -2.6, { s: 0.78, ry: -0.3, color: 0xbfa67a }); }
}
/** THE RANGE'S BREAD OVEN, ITS DOOR LET DOWN and the morning's loaves drawn out on it: a slab level at his head's height (y: its
 *  underside) - there is light under it, and the tiles run on: he goes flat. xr: the range's face; xt: how far out the door's
 *  lip reaches; w: along the run. The door's inside is cream enamel (it is seen from above: a pale slab over dark tiles, the
 *  fire's light on the floor under it), a black tin of loaves on it; behind it the mouth of the oven, the brightest thing on the range. */
export function ovenDoor(b, xr, xt, { w = 6.4, y = 2.35 } = {}) {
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
/** a cook's stock pot, off the fire and set down on the tiles at his heel: tall, bright steel, its lid on. z: where along the run */
export function stockpots(b, xi, xo, z = 0) {
  const dir = Math.sign(xo - xi), W = Math.abs(xo - xi), r = Math.min(1.6, (W - 0.5) / 2), x = xi + dir * (r + 0.25);
  PR.pot(b, x, 0, z, { r, h: 4.3, color: C.steel, lid: true, seg: 12 });
  b.fadd(F.cyl(0.5, 0.5, 0.03, 12), { pos: [x, 0.03, z], scale: [r * 2.9, 1, r * 2.9], color: 0x1a0d0a, rough: 1, tone: 0 });      // (its ring of wet on the tiles)
}
/** THE MOP MAN'S: his wet-floor trestle (a yellow A-board, the black figure on it) and his bucket, standing on what he has just washed */
export function wetFloor(b, x, z, ry = 0) {
  b.push([x, 0, z], [0, ry, 0]);
  const Y = { color: 0xf2c21c, color2: 0xffda3a, rough: 0.5, tone: 0.1 };
  for (const s of [-1, 1]) {
    b.push([0, 0, s * 1.7], [s * -0.27, 0, 0]);
    b.fadd(F.tbox(4.4, 8.2, 0.22, 0.12, 0), { pos: [0, 4.1, 0], ...Y });
    b.fadd(F.tris([[-1.3, 3.0, 0], [1.3, 3.0, 0], [0, 5.6, 0]].map((p) => [p[0], p[1], s * 0.13])), { color: 0x16130f, rough: 0.8, mono: true });      // the black triangle ...
    b.fadd(F.tris([[1.3, 3.0, 0], [-1.3, 3.0, 0], [0, 5.6, 0]].map((p) => [p[0], p[1], s * 0.13])), { color: 0x16130f, rough: 0.8, mono: true });
    b.fadd(F.box(0.3, 1.1, 0.05), { pos: [0, 4.05, s * 0.14], ...Y }); b.fadd(F.box(0.3, 0.3, 0.05), { pos: [0, 3.38, s * 0.14], ...Y });      // ... and its warning mark
    b.fadd(F.box(3.0, 0.5, 0.05), { pos: [0, 6.7, s * 0.13], color: 0x16130f, rough: 0.8 });
    b.pop();
  }
  b.fadd(F.box(4.0, 0.3, 0.3), { pos: [0, 8.05, 0], color: 0x16130f, rough: 0.6 });      // the hinge
  b.pop();
}
