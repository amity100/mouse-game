// THE STOREROOM'S MOVING THINGS: whatever falls, rolls, snaps or breaks in there (src/film/storeroom.js). Not part of the baked set: lit by the probes.
// Every builder works in the thing's own frame: x to its left, z ahead, y up from the floor it stands on.
import * as THREE from 'three';
import { F, TAU } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { KINDS } from '../game/debris.js';
import { ST } from '../look/storeroom.js';

const C = PR.C, H2 = Math.PI / 2, rnd = (n) => { const s = Math.sin(n * 91.17 + 13.7) * 43758.5453; return s - Math.floor(s); };
const OAK = 0x7a5232, OAK_D = 0x4e3320, OAK_L = 0xa37a4e, PINE = 0xb08a5a, IRON = { color: 0x2a282e, metal: 0.65, rough: 0.5, tone: 0.2, pair: false };
const wood = (c = OAK, t = 0.2) => ({ color: c, rough: 0.86, tone: t });

// ------------------------------------------------------------------ what becomes a body of its own (debris.js)
const disc = (r, h) => ({ round: 'disc', r, h });
Object.assign(KINDS, {
  stave: { build: (b) => b.add(F.tbox(4.6, 0.26, 0.95, 0.12, 0.05), { ...wood(OAK, 0.26), jit: 0.05 }), box: [2.3, 0.13, 0.47], e: 0.25, mu: 0.6, m: 0.8, snd: 'thunk', light: true },
  hoop: { build: (b) => b.add(F.torus(2.1, 0.16, 3, 12), { rot: [H2, 0, 0], ...IRON }), ...disc(2.15, 0.34), e: 0.4, mu: 0.3, m: 1, snd: 'clang', light: true },
  plank: { build: (b) => b.add(F.tbox(6.2, 0.5, 1.7, 0.03, 0.04), { ...wood(PINE, 0.24), jit: 0.04 }), box: [3.1, 0.25, 0.85], e: 0.2, mu: 0.55, m: 2, snd: 'thunk' },
  beam: { build: (b) => b.add(F.tbox(9, 0.8, 0.8, 0.02, 0.03), { ...wood(OAK_D, 0.22), jit: 0.04 }), box: [4.5, 0.4, 0.4], e: 0.18, mu: 0.55, m: 3, snd: 'thud' },
  brick: { build: (b) => b.add(F.tbox(1.9, 0.95, 1.0, 0.03, 0.04), { color: 0x9a5a40, rough: 0.95, tone: 0.24, jit: 0.05 }), box: [0.95, 0.47, 0.5], e: 0.12, mu: 0.7, m: 2, snd: 'thunk' },
  ham: { build: (b) => ham(b), box: [1.9, 3.6, 1.6], e: 0.12, mu: 0.6, m: 4, snd: 'thud' },
  salame: { build: (b) => salame(b, 5.4, 0.72), axis: 'x', ...disc(0.76, 5.2), e: 0.2, mu: 0.5, m: 1.6, snd: 'thud' },
  crumb: { build: (b) => b.add(F.ico(0.34, 0), { scale: [1.2, 0.8, 1], color: 0xf0d48a, rough: 0.8, tone: 0.24, jit: 0.1 }), round: 'ball', r: 0.24, e: 0.15, mu: 0.8, m: 0.06, light: true, small: true },
});

/** a leg of ham as it hangs: the shank up (origin: its middle) */
export function ham(b) {
  b.add(F.lathe([[0, -3.6], [1.1, -3.3], [1.9, -1.6], [1.75, 0.3], [0.95, 2.1], [0.55, 3.2], [0.62, 3.6], [0, 3.75]], 8), { scale: [1, 1, 0.82], color: 0x9c4a34, color2: 0xd9a884, rough: 0.6, tone: 0.2, jit: 0.08 });
  b.add(F.torus(0.6, 0.12, 3, 7), { pos: [0, 2.75, 0], rot: [H2, 0, 0], color: 0xd8c49a, rough: 1 }); b.add(F.cyl(0.3, 0.42, 0.7, 6), { pos: [0, 3.9, 0], color: 0xe8dcc4, rough: 0.7, tone: 0.1 });
}
/** a salame in its net, lying along x */
export function salame(b, len = 10.6, r = 1.05) {
  const h = len / 2, o = { rot: [0, 0, H2], rough: 0.7 };
  b.add(F.lathe([[0, -h], [r * 0.45, -h + 0.1], [r * 0.86, -h + r * 0.6], [r, -h + r * 1.6], [r * 1.04, 0], [r, h - r * 1.6], [r * 0.86, h - r * 0.6], [r * 0.45, h - 0.1], [0, h]], 9), { ...o, color: 0x8c2f22, color2: 0xa84a34, tone: 0.24, jit: 0.05 });
  const n = Math.round(len / 1.5); for (let i = 1; i < n; i++) b.add(F.torus(r * 1.04, 0.07, 3, 10), { pos: [-h + i * len / n, 0, 0], rot: [0, H2, 0], color: 0xe2d2aa, rough: 1, tone: 0.1 });
  for (const s of [-1, 1]) { b.add(F.cyl(0.16, 0.3, 0.7, 6), { pos: [s * (h + 0.25), 0, 0], rot: [0, 0, H2], color: 0xe2d2aa, rough: 1 }); b.add(F.torus(0.42, 0.08, 3, 7), { pos: [s * (h + 0.95), 0, 0], rot: [0.4, 0, 0], color: 0xe2d2aa, rough: 1 }); }
  for (let i = 0; i < 22; i++) { const a = rnd(i) * TAU, x = (rnd(i * 3.1) - 0.5) * len * 0.8; b.add(F.tbox(0.34, 0.03, 0.24), { pos: [x, Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0], rot: [a, 0, 0], color: 0xe9d8c4, rough: 0.9, tone: 0.1 }); }
}

// ------------------------------------------------------------------ the shelves that fall: a frame, and what stands on it
const S = ST.shelf, BY = [0.9, 6.9, 12.9, 18.9, 24.6];
/** origin: the middle of its foot. Open at the front and at the back, two crossed laths behind */
export function shelfFrame(b) {
  const hx = S.w / 2 - 0.35, hz = S.d / 2 - 0.35;
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) b.add(F.tbox(0.7, S.h, 0.7, 0.02), { pos: [x, S.h / 2, z], ...wood(OAK_D, 0.18), jit: 0.03 });
  for (const x of [-hx, hx]) for (const y of [4, 16]) b.add(F.box(0.36, 0.8, S.d - 0.8), { pos: [x, y, 0], ...wood(OAK_D) });
  BY.forEach((y, j) => { for (const z of [-1.1, 1.1]) b.add(F.tbox(S.w - 0.1, 0.5, 2.1, 0.005), { pos: [0, y, z], ...wood([OAK, 0x8a6238, 0x6e4a2e, OAK, OAK_D][j], 0.22), color2: OAK_L, jit: 0.03 }); });
  const dg = Math.atan2(S.h - 2, S.w - 1); for (const s of [-1, 1]) b.add(F.box(0.8, Math.hypot(S.h - 2, S.w - 1), 0.16), { pos: [0, S.h / 2, -S.d / 2 + 0.05 + 0.1 * s], rot: [0, 0, s * (H2 - dg)], ...wood(PINE, 0.2) });
}
const up = (k) => { const K = KINDS[k]; return K.round === 'ball' ? K.r : K.round === 'disc' ? (K.axis === 'x' ? K.r : K.h / 2) : K.box[1]; };
const row = (k, y, xs, z = 0, o = {}) => xs.map((x, i) => ({ k, x: x + 0.12 * Math.sin(i * 7 + y), y: y + 0.25 + (o.dy || 0) + up(k) * (o.s || 1), z: z + 0.25 * Math.sin(i * 3.3 + y * 2), ry: o.ry ?? i * 1.3 + y, s: o.s || 1 }));
/** what is on them, from the aisle's side (x > 0) outwards. Two loads, so that no two neighbours are the same */
export const LOADS = [
  [...row('sack', BY[0], [4.7, 1.0], 0, { ry: 0.3 }), ...row('crate', BY[0], [-4.0], 0, { ry: H2, s: 0.86 }), ...row('cheese', BY[1], [4.2, -0.8]), ...row('cheese', BY[1], [4.3, -0.7], 0, { dy: 1.5 }), ...row('cheese', BY[1], [4.1], 0, { dy: 3.0 }), ...row('jar', BY[1], [1.7, -3.9, -5.6]),
    ...row('jar', BY[2], [5.7, 4.0, 2.3, 0.6], 0.5, { s: 1.25 }), ...row('bottle', BY[2], [-1.6, -3.0, -4.4, -5.8]), ...row('pot', BY[3], [4.2], 0, { s: 0.92 }), ...row('can', BY[3], [1.2, -0.6, 0.3], 0, {}), ...row('box', BY[3], [-4.0], 0, { ry: 0.2, s: 0.9 }), ...row('salame', BY[4], [2.6], 0.6, { ry: 0.1 }), ...row('box', BY[4], [-3.6], 0, { ry: -0.3, s: 0.85 })],
  [...row('crate', BY[0], [3.6], 0, { ry: H2, s: 0.86 }), ...row('sack', BY[0], [-1.4, -5.0], 0, { ry: 1.2 }), ...row('bottle', BY[1], [5.9, 4.6, 3.3, 2.0]), ...row('jar', BY[1], [0.2, -1.6], 0, { s: 1.3 }), ...row('cheese', BY[1], [-4.7]), ...row('cheese', BY[1], [-4.6], 0, { dy: 1.5 }),
    ...row('box', BY[2], [4.3], 0, { ry: 0.12, s: 0.95 }), ...row('can', BY[2], [1.2, -0.7, -2.6]), ...row('jar', BY[2], [-4.6, -6.0]), ...row('jar', BY[3], [5.8, 4.1, 2.4]), ...row('loaf', BY[3], [-0.4], 0, { ry: 0.4 }), ...row('potS', BY[3], [-4.2], 0, { s: 1 }), ...row('cheese', BY[4], [3.4]), ...row('salame', BY[4], [-2.8], -0.4, { ry: -0.2 })],
];
/** its load as one still picture (exactly as its bodies will look). keep(item): which part of it */
export function loadOf(b, n, keep = () => true, flip = 1) { for (const i of LOADS[n]) if (keep(i)) { b.push([i.x * flip, i.y, i.z], [0, i.ry, 0], i.s); KINDS[i.k].build(b); b.pop(); } }

// ------------------------------------------------------------------ the great wheel, and what carries it over the mouth of the aisle
export const WHEEL = { R: 6.8, T: 7.2 };
/** lying on its axis (x), origin: its middle. The maker's pattern in dots all round the rind, a brand on each face */
export function parmesan(b) {
  const { R, T } = WHEEL, h = T / 2, seg = 17, rind = { rot: [0, 0, H2], rough: 0.5, pair: false };
  b.add(F.lathe([[0, -h], [R * 0.9, -h], [R * 0.965, -h + 0.45], [R, -h * 0.45], [R * 1.012, 0], [R, h * 0.45], [R * 0.965, h - 0.45], [R * 0.9, h], [0, h]], seg), { ...rind, color: 0xd59a34, color2: 0xe2ad48, tone: 0.16, jit: 0.05 });
  const n = 46; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = [2, 3, 1, 3, 2, 1, 3, 2, 3, 1, 2, 3, 0, 1][i % 14]; for (let j = -3; j <= 3; j++) { if (!((w * 7 + j * j * 3 + i) % 3)) continue; b.add(F.box(0.34, 0.1, 0.4), { pos: [j * 0.78, Math.cos(a) * R * 1.004, Math.sin(a) * R * 1.004], rot: [a, 0, 0], color: 0x7a4a18, rough: 0.8, tone: 0.2 }); } }
  for (const s of [-1, 1]) { b.add(F.torus(R * 0.62, 0.1, 3, 20), { pos: [s * (h + 0.01), 0, 0], rot: [0, H2, 0], color: 0x8a5a20, rough: 0.8 }); b.add(F.torus(R * 0.5, 0.07, 3, 18), { pos: [s * (h + 0.01), 0, 0], rot: [0, H2, 0], color: 0x8a5a20, rough: 0.8 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(F.box(0.1, 0.9, 0.34), { pos: [s * (h + 0.02), Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56], rot: [a, 0, 0], color: 0x7a4a18, rough: 0.8, tone: 0.2 }); }
    b.add(F.tbox(0.1, 1.5, 3.0, 0.05, 0.3), { pos: [s * (h + 0.02), 0, 0], color: 0x7a4a18, rough: 0.8 }); }
}
export const GANTRY = { y: 14.4, hx: 7.3, hz: 3.1 };
/** the trestle over the way: two pairs of splayed legs, a platform of thick boards with a cleat at the edge the wheel must not roll over. leg: which of the four legs is left out (it breaks) */
export function gantry(b, part) {
  const G = GANTRY;
  if (part !== 'leg') for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1]]) leg(b, sx, sz);
  else leg(b, 1, 1);
  if (part === 'leg') return;
  for (const s of [-1, 1]) { b.add(F.tbox(0.7, 0.9, 6.6, 0.01), { pos: [s * (G.hx + 0.35), 4.6, 0], ...wood(OAK) }); b.add(F.tbox(1.1, 1.1, 7.6, 0.01), { pos: [s * G.hx, G.y - 0.6, 0], ...wood(OAK_D) }); }
}
const leg = (b, sx, sz) => { const G = GANTRY, x0 = sx * (G.hx + 0.6), x1 = sx * G.hx, z0 = sz * (G.hz + 0.7), z1 = sz * G.hz, y = G.y - 1.0; b.add(F.tbox(1.15, y + 0.3, 1.15, 0.06), { pos: [(x0 + x1) / 2, y / 2, (z0 + z1) / 2], rot: [-Math.atan2(z0 - z1, y), 0, Math.atan2(x0 - x1, y)], ...wood(OAK, 0.22), color2: OAK_L, jit: 0.05 }); };
/** the platform (origin: the middle of its top) */
export function gantryTop(b) { const G = GANTRY; for (let i = 0; i < 4; i++) b.add(F.tbox(G.hx * 2 + 1.6 + 0.5 * Math.sin(i * 3), 0.8, 1.75, 0.01), { pos: [0.2 * Math.sin(i * 5), -0.4, -2.8 + i * 1.86], ...wood([OAK, 0x8a6238, OAK_D, OAK][i], 0.2), color2: OAK_L, jit: 0.04 }); }
export function wedge(b) { b.add(F.tris([[-2, 0, 0], [2, 0, 0], [2, 1.5, 0], [-2, 0, 0], [2, 1.5, 0], [-2, 1.5, 0], [-2, 0, 2.4], [2, 0, 0], [-2, 0, 0], [-2, 0, 2.4], [2, 0, 2.4], [2, 0, 0], [-2, 1.5, 0], [2, 1.5, 0], [2, 0, 2.4], [-2, 1.5, 0], [2, 0, 2.4], [-2, 0, 2.4], [2, 0, 0], [2, 0, 2.4], [2, 1.5, 0], [-2, 0, 0], [-2, 1.5, 0], [-2, 0, 2.4]]), wood(OAK_L)); }

// ------------------------------------------------------------------ the boards over the old arch (origin: the arch's foot, z = the wall's face, + z = into the wall)
const PL = [0x6a4a32, 0x5a3e2a, 0x7a5638, 0x624430];
const board = (b, x0, x1, y, h, i, tilt = 0) => { b.add(F.tbox(x1 - x0, h - 0.12, 0.5, 0.01), { pos: [(x0 + x1) / 2, y + h / 2, -0.62 - 0.1 * (i % 2)], rot: [0, 0, tilt], ...wood(PL[i % 4], 0.26), color2: 0x8a6a48, jit: 0.05 }); };
const nails = (b, x, y) => { for (const s of [-0.45, 0.45]) b.add(F.cyl(0.14, 0.14, 0.12, 5), { pos: [x, y + s, -1.0], rot: [H2, 0, 0], ...IRON }); };
/** part: 'top' what stays, 'low' what goes, 'rest' the stumps that are left of it */
export function boards(b, part) {
  const T = [0.012, -0.02, 0.016, -0.01, 0.03, -0.014, 0.01];
  for (let i = 0; i < 7; i++) {
    const y = 0.15 + i * 2.05, w = i < 5 ? 6.7 : i === 5 ? 6.1 : 4.6, low = i < 3;
    if (part === (low ? 'low' : 'top')) { board(b, -w, w, y, 2.0, i, T[i]); for (const s of [-1, 1]) nails(b, s * (w - 0.6), y + 1); }
    if (part === 'rest' && low) for (const s of [-1, 1]) {
      const L = [2.6, 3.0, 3.7][i] + 0.6 * rnd(i * 3 + s), x0 = s * w, x1 = s * (w - L); board(b, Math.min(x0, x1), Math.max(x0, x1), y, 2.0, i, T[i]); nails(b, s * (w - 0.6), y + 1);
      for (let k = 0; k < 4; k++) b.add(F.cone(0.3, 0.9 + 1.0 * rnd(k + i * 5 + s), 4), { pos: [x1 - s * 0.3, y + 0.35 + k * 0.45, -0.66], rot: [0, 0, s * H2], ...wood(OAK_L, 0.26) });
    }
  }
}

// ------------------------------------------------------------------ small things
/** a keg lying on its side along x (origin: its middle) */
export function keg(b, r = 2.3, len = 4.7) {
  const h = len / 2; b.push([0, 0, 0], [0, 0, H2]); b.add(F.lathe([[0, -h], [r * 0.8, -h], [r * 0.95, -h * 0.5], [r, 0], [r * 0.95, h * 0.5], [r * 0.8, h], [0, h]], 8), { ...wood(OAK, 0.3), color2: OAK_L, jit: 0.04 });
  for (const y of [-h * 0.78, -h * 0.4, h * 0.4, h * 0.78]) b.add(F.cyl(r * (Math.abs(y) > h * 0.5 ? 0.9 : 0.985), r * (Math.abs(y) > h * 0.5 ? 0.9 : 0.985), 0.36, 8, true), { pos: [0, y, 0], ...IRON });
  b.add(F.cyl(0.3, 0.36, 0.4, 6), { pos: [r + 0.05, 0, 0], rot: [0, 0, H2], ...wood(0xc49a62) }); b.pop();
}
/** the mousetrap: its board (+z: the end with the cheese). part 'bar': the bow that snaps, turning about its own x axis (origin on the board's middle, at y 0.42) */
export function trap(b, part) {
  if (part === 'bar') { for (const s of [-1, 1]) b.add(F.box(0.12, 0.12, 1.9), { pos: [s * 1.0, 0, -0.95], ...IRON }); b.add(F.box(2.12, 0.13, 0.13), { pos: [0, 0, -1.9], ...IRON }); return; }
  b.add(F.tbox(2.7, 0.36, 5.0, 0.01), { pos: [0, 0.18, 0], ...wood(0xc9a066, 0.14), color2: 0xdcb87e }); for (const s of [-1, 1]) b.add(F.torus(0.3, 0.1, 3, 6), { pos: [s * 0.72, 0.5, 0], rot: [0, H2, 0], ...IRON });
  b.add(F.box(1.0, 0.08, 1.1), { pos: [0, 0.42, 1.15], color: 0xb89a4a, metal: 0.8, rough: 0.4 }); b.add(F.cyl(0.06, 0.06, 2.2, 4), { pos: [0.35, 0.6, -0.9], rot: [H2, 0, 0], ...IRON });
  b.push([0, 0.46, 1.25], [0, 0.5, 0], 0.72); PR.cheeseWedge(b, { len: 1.9, w: 1.5, h: 1.15 }); b.pop();
}
/** a plait of garlic as it hangs (origin: where it is tied) */
export function plait(b, len = 5.2, seed = 1) { b.add(F.cyl(0.13, 0.2, len, 5), { pos: [0, -len / 2, 0], color: 0xb79a58, rough: 1, tone: 0.2 }); for (let i = 0; i < len / 0.62; i++) PR.garlic(b, 0.42 * Math.cos(i * 2.4 + seed), -len + 0.1 + i * 0.6, 0.42 * Math.sin(i * 2.4 + seed), 1.12 - 0.05 * (i % 3)); b.add(F.torus(0.26, 0.07, 3, 6), { pos: [0, 0, 0], color: 0xb79a58, rough: 1 }); }
/** a lantern on its chain (origin: the ring it hangs by at the end of the chain; the flame is 2.4 below) */
export function lantern(b, part) {
  if (part === 'glass') { b.add(F.cyl(0.95, 1.2, 2.5, 5, true), { pos: [0, -2.5, 0], color: 0xffb868, rough: 0.6, tone: 0.2, glow: 2.6, pair: false }); b.add(F.ico(0.5, 0), { pos: [0, -2.4, 0], color: 0xffe0b0, glow: 9, tone: 0.05 }); return; }
  b.add(F.cone(1.75, 1.3, 5), { pos: [0, -0.7, 0], ...IRON }); b.add(F.cyl(1.35, 1.1, 0.4, 5), { pos: [0, -3.9, 0], ...IRON }); b.add(F.torus(0.45, 0.11, 3, 7), { pos: [0, 0.2, 0], ...IRON }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(F.box(0.13, 2.7, 0.13), { pos: [1.12 * Math.sin(a), -2.5, 1.12 * Math.cos(a)], ...IRON }); }
}
/** the long pin for the pasta (il mattarello): along x, its near handle at the origin, the far end at x = len */
export function mattarello(b, len = 8.6, r = 0.5) { b.add(F.cyl(r, r, len - 2.6, 9), { pos: [len / 2, 0, 0], rot: [0, 0, H2], ...wood(0xb98a56, 0.12), color2: 0xd0a470 }); for (const s of [0, 1]) { b.add(F.cyl(r * 0.55, r * 0.55, 1.2, 7), { pos: [s ? len - 0.7 : 0.7, 0, 0], rot: [0, 0, H2], ...wood(0x8f6238, 0.12) }); b.add(F.ico(r * 0.62, 0), { pos: [s ? len - 0.1 : 0.1, 0, 0], ...wood(0x8f6238, 0.12) }); } }
/** the pan it is all about: black, and what was once a sauce in it */
export function burntPan(b, r = 2.0) { PR.fryingPan(b, 0, -0.2, 0, { r, color: 0x2a2a30, metal: 0.7, rough: 0.5 }); b.add(F.rock(1, 1, 4, 0.3), { pos: [0, 0.12, 0], scale: [r * 0.78, 0.22, r * 0.78], color: 0x120c0a, rough: 1, tone: 0.4 }); }
