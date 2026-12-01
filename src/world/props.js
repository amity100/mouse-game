// The prop shop: every pot, tomato, bottle and crate in the kitchen is sculpted here - as a deliberate low-poly sculpture:
// few, well-placed facets, each its own tone (Builder.fadd), characteristic silhouettes, nothing a raw box or a perfect cylinder.
// Units: 1 unit = 7 cm (the mouse is ~1.6 units tall, a person ~25, a counter top is at 13).
// Every builder takes a Builder (b) and keeps its old signature, size and pivot: the game positions, spins and collides these.
import * as THREE from 'three';
import { F, FacetBuilder, VFACET, poly, hole, rnd, TAU, triCount, fmesh } from './facetprops.js';

export const C = {
  steel: 0xd3d8dc, steelDark: 0x7e868c, copper: 0xd47e3c, brass: 0xd9a83e, iron: 0x26262a, alu: 0xb9bdc1,
  tomato: 0xd4271c, basil: 0x3d8e2e, leaf: 0x62ad3b, lemon: 0xf3cf2c, garlic: 0xefe7d7, onion: 0xbb7430,
  carrot: 0xea7a1c, eggplant: 0x4b2454, pepperR: 0xcb2020, pepperY: 0xf1b41f, pepperG: 0x3f8a2b, olive: 0x4c5a22,
  cheese: 0xf6e2a4, rind: 0xc88a3a, bread: 0xd6a565, crust: 0x9c6328, dough: 0xf2e4c4, flour: 0xfbf7ee,
  pasta: 0xf2d172, egg: 0xf4e3c9, salami: 0x8c2a22, fat: 0xf1d9c9, sauce: 0xb8200f,
  wood: 0xa8683a, woodDark: 0x6a3f20, woodLight: 0xd9a560, ceramic: 0xf5f0e7, glassG: 0x35541f, oil: 0xcfa726,
  wine: 0x3b0c17, paper: 0xf6f0e1, rubber: 0x1c1c1f, redCloth: 0xc8231f, white: 0xf3f0ea, cream: 0xe7d5b0,
  plasticR: 0x9a3226, plasticB: 0x3a5a78, plasticY: 0xc29a3a, plasticG: 0x4a6a3c, cardboard: 0xa9834f,
  copperHi: 0xf2b68c, terracotta: 0xb5562f, crimson: 0xb8201c, doorGreen: 0x2c6a44,
};
const H = Math.PI / 2;
const shadeHex = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
/** a metal surface: hammered facets that differ in brightness and tilt, never in hue. (metal < 0.5: painted, plain facets)
 *  METAL_K: a full metal is kept a little short of 1, so that a fifth of its colour is still LIT like paint: copper mirroring a dark
 *  corner of the room would otherwise go black, and a thrown pan has to read at a glance */
const METAL_K = 0.8;
const MET = (color, metal = 1, rough = 0.3, dent = 0.2) => ({ color, metal: metal > 0.9 ? METAL_K : metal, rough, tone: metal > 0.5 ? 0.26 : 0.16, pair: false, dent: metal > 0.5 ? dent : 0 });
const WOODO = (color, tone = 0.2) => ({ color, rough: 0.75, tone });

// ---------- vegetables & fruit ----------
const lobes = (v) => {                    // a tomato: five soft lobes and a dimple under the stem
  const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z), k = 1 + 0.08 * Math.cos(a * 5) * Math.min(1, r * 3);
  v.x *= k; v.z *= k; if (v.y > 0.3) v.y -= (v.y - 0.3) * 0.5 * (1 - Math.min(1, r * 2.2));
};
export function tomato(b, x, y, z, s = 1, hi = false) {
  b.push([x, y + 0.42 * s, z], [0, x * 1.7 + z * 0.9, 0], [s, 0.84 * s, s]);
  b.fadd(F.lump(0.5, hi ? 1 : 0, lobes), { color: 0xc41c14, color2: 0xf04030, rough: 0.2, tone: hi ? 0.16 : 0.2, pair: false });
  for (let i = 0; i < 5; i++) { const a = i * 1.257; poly(b, [[0, 0.46, 0], [Math.cos(a - 0.34) * 0.2, 0.475, Math.sin(a - 0.34) * 0.2], [Math.cos(a + 0.08) * 0.43, 0.36, Math.sin(a + 0.08) * 0.43]], { color: 0x3f8a2a, rough: 0.5, tone: 0.22, up: true }); }      // the green star
  if (hi) b.fadd(F.cyl(0.03, 0.055, 0.2, 4), { pos: [0.02, 0.55, 0], rot: [0.3, 0, 0.2], color: 0x4a7a2a, tone: 0.1 });
  b.pop();
}
export function lemon(b, x, y, z, s = 1, ry = 0) {
  b.fadd(F.lump(0.42, 1, (v) => { v.x += Math.sign(v.x) * Math.max(0, Math.abs(v.x) - 0.26) * 0.9; }), { pos: [x, y + 0.4 * s, z], rot: [0, ry, 0], scale: [1.2 * s, 0.95 * s, 0.95 * s], color: C.lemon, rough: 0.45, tone: 0.14, pair: false });
}
export function garlic(b, x, y, z, s = 1) {
  b.push([x, y, z], [0.06, x * 2.1 + z, 0.05], s);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.fadd(F.ico(0.21, 0), { pos: [Math.cos(a) * 0.17, 0.27, Math.sin(a) * 0.17], rot: [0, -a, 0.25], scale: [0.95, 1.3, 0.8], color: i % 2 ? 0xdcc6de : 0xf4ecee, color2: 0xfaf4ee, rough: 0.4, tone: 0.1, pair: false }); }      // the cloves
  b.fadd(F.cone(0.11, 0.42, 5), { pos: [0, 0.68, 0], rot: [0.12, 0, 0.1], color: 0xe8dcc8, color2: 0xb8a888, rough: 0.6, tone: 0.1 });
  b.pop();
}
export function onion(b, x, y, z, s = 1) {
  b.fadd(F.lathe([[0, 0], [0.2, 0.02], [0.47, 0.3], [0.5, 0.52], [0.36, 0.8], [0.12, 0.98], [0.04, 1.3]], 7), { pos: [x, y, z], rot: [0.05, x + z, 0.04], scale: 0.92 * s, color: 0xb4622a, color2: 0xe6a858, rough: 0.35, tone: 0.2 });
}
export function pepper(b, x, y, z, s = 1, color = C.pepperR, ry = 0) {
  b.fadd(F.lathe([[0, 0.1], [0.3, 0], [0.47, 0.35], [0.5, 0.9], [0.4, 1.2], [0.1, 1.13]], 6), { pos: [x, y, z], rot: [0, ry, 0], scale: [0.95 * s, s, 0.95 * s], color, rough: 0.2, tone: 0.2 });
  b.fadd(F.cyl(0.05, 0.09, 0.36, 4), { pos: [x, y + 1.3 * s, z], rot: [0.3, ry, 0], scale: s, color: 0x35701f, rough: 0.7 });
}
export function eggplant(b, x, y, z, s = 1, ry = 0) {
  b.push([x, y + 0.5 * s, z], [0, ry, H - 0.1], s);
  b.fadd(F.lathe([[0, -1.18], [0.36, -1.0], [0.5, -0.4], [0.44, 0.4], [0.3, 0.95], [0.2, 1.18]], 6), { color: C.eggplant, rough: 0.2, tone: 0.22 });
  b.fadd(F.cone(0.4, 0.5, 5), { pos: [0, 1.2, 0], color: 0x3f7a26, rough: 0.7, tone: 0.18 });
  b.pop();
}
export function carrot(b, x, y, z, s = 1, ry = 0) {
  b.push([x, y + 0.22 * s, z], [0, ry, H], s);
  b.fadd(F.cone(0.22, 2.2, 6), { color: C.carrot, rough: 0.6, tone: 0.18 });
  b.fadd(F.cone(0.2, 0.9, 4), { pos: [0, -1.4, 0], rot: [Math.PI, 0, 0], color: 0x4f9a2c, rough: 0.8, tone: 0.2 });
  b.pop();
}
/** a leaf folded along its midrib (both sides), 1 long, 0.55 wide, centred */
export function leaf(b, x, y, z, s = 1, ry = 0, tilt = 0.4, color = C.basil) {
  const T = [0, 0, -0.5], Lf = [-0.27, 0.07, -0.05], R = [0.27, 0.07, -0.05], M = [0, -0.02, 0], P = [0, 0.05, 0.5], t = [T, M, R, T, Lf, M, Lf, P, M, M, P, R];
  b.fadd(F.tris(t.concat([...t].reverse())), { pos: [x, y, z], rot: [tilt, ry, 0], scale: s, color, color2: C.leaf, rough: 0.5, tone: 0.24, pair: false });
}
export function basilPot(b, x, y, z, s = 1, seed = 1) {
  b.push([x, y, z], null, s);
  b.fadd(F.lathe([[0, 0], [0.62, 0], [0.86, 1.2], [0.94, 1.2], [0.94, 1.34], [0.8, 1.34], [0.78, 1.2], [0, 1.2]], 8), { color: 0xa8552e, color2: 0xcc7440, rough: 0.85, tone: 0.16 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + seed, r = 0.25 + rnd(i + seed) * 0.6, h = 1.4 + rnd(i * 3 + seed) * 1.3;
    leaf(b, Math.cos(a) * r, h, Math.sin(a) * r, 0.75 + rnd(i * 7) * 0.5, a, 0.3 + rnd(i) * 0.8, i % 3 ? C.basil : C.leaf);
  }
  b.pop();
}

// ---------- pantry ----------
export function bottle(b, x, y, z, { h = 4, r = 0.5, color = C.glassG, cap = 0x8a1c18, labelColor = C.paper, s = 1 } = {}) {
  b.push([x, y, z], [0, x * 3.1, 0], s);
  b.fadd(F.lathe([[0, 0], [r, 0], [r * 1.04, h * 0.56], [r * 0.36, h * 0.78], [r * 0.3, h * 0.97], [0, h * 0.97]], 6), { color, rough: 0.12, tone: 0.22 });
  b.fadd(F.cyl(r * 1.08, r * 1.05, h * 0.26, 6, true), { pos: [0, h * 0.3, 0], color: labelColor, rough: 0.75, tone: 0.08 });
  b.fadd(F.cone(r * 0.4, h * 0.1, 5), { pos: [0, h * 1.0, 0], color: cap, rough: 0.4, metal: 0.4 });
  b.pop();
}
/** the pepper mill: a turned wooden profile, a brass collar and a brass knob */
export function mill(b, x, y, z, s = 1, color = 0x8a4a26) {
  b.push([x, y, z], null, s);
  b.fadd(F.lathe([[0, 0], [0.42, 0], [0.42, 0.3], [0.28, 0.9], [0.36, 1.5], [0.3, 2.0], [0.4, 2.3], [0.34, 2.7], [0.16, 2.9]], 7), { color, color2: shadeHex(color, 1.45), rough: 0.35, tone: 0.2 });
  b.fadd(F.cyl(0.44, 0.44, 0.14, 7, true), { pos: [0, 2.3, 0], ...MET(C.brass, 1, 0.3) });
  b.fadd(F.cyl(0.45, 0.45, 0.1, 7, true), { pos: [0, 0.12, 0], ...MET(C.brass, 1, 0.3) });
  b.fadd(F.ico(0.2, 0), { pos: [0, 3.0, 0], scale: [1, 0.8, 1], ...MET(C.brass, 1, 0.28) });
  b.pop();
}
/** a tin: ribbed tinplate, a paper label with a pale badge */
export function can(b, x, y, z, { r = 0.75, h = 1.7, color = C.plasticR, s = 1 } = {}) {
  b.push([x, y, z], [0, 0.3, 0], s);
  b.fadd(F.lathe([[0, 0], [r, 0], [r, h * 0.08], [r * 0.95, h * 0.1], [r * 0.95, h * 0.9], [r, h * 0.92], [r, h], [0, h]], 8), { ...MET(0xd8dade, 1, 0.3, 0.12), pair: true });
  b.fadd(F.cyl(r * 0.985, r * 0.985, h * 0.72, 8, true), { pos: [0, h / 2, 0], color, rough: 0.6, tone: 0.16 });
  b.push([0, 0, 0], [0, Math.PI / 8, 0]);
  for (const sz of [-1, 1]) { const a = r * 0.985 * Math.cos(Math.PI / 8) + 0.012; poly(b, [[-r * 0.27, h * 0.5, sz * a], [0, h * 0.3, sz * a], [r * 0.27, h * 0.5, sz * a], [0, h * 0.7, sz * a]], { color: 0xf4e6c4, rough: 0.6, tone: 0.06, out: [0, h / 2, 0] }); }
  b.pop(); b.pop();
}
export function jar(b, x, y, z, { r = 0.7, h = 1.9, content = C.sauce, s = 1 } = {}) {
  b.fadd(F.lathe([[0, 0], [r * 0.92, 0], [r, h * 0.12], [r, h * 0.82], [r * 0.82, h], [0, h]], 7), { pos: [x, y, z], rot: [0, x, 0], scale: s, color: content, rough: 0.12, tone: 0.2 });
  b.fadd(F.cyl(r * 0.86, r * 0.9, h * 0.16, 7), { pos: [x, y + h * s * 1.06, z], scale: s, ...MET(C.brass, 1, 0.35) });
}
export function sack(b, x, y, z, { ry = 0, s = 1, color = 0xc2a070 } = {}) {
  b.push([x, y, z], [0, ry, 0], s);
  b.fadd(F.lump(1, 1, (v) => { const k = 1 + 0.1 * Math.sin(v.x * 3.3 + 1) * Math.sin(v.z * 4.1) + 0.07 * Math.sin(v.y * 5 + v.x * 2); v.multiplyScalar(k); if (v.y < -0.82) v.y = -0.82 - (v.y + 0.82) * 0.1; if (v.y > 0.5) { const q = 1 - (v.y - 0.5) * 0.9; v.x *= q; v.z *= q; } }),
    { pos: [0, 2.1, 0], scale: [2.3, 2.5, 1.5], color: shadeHex(color, 0.78), color2: color, rough: 0.9, tone: 0.2, pair: false });
  b.fadd(F.lathe([[0.62, 0], [0.5, 0.3], [1.0, 0.85], [0.55, 0.92], [0, 0.8]], 5), { pos: [0, 4.2, 0], scale: [1.3, 1, 0.9], color: shadeHex(color, 0.9), rough: 0.9, tone: 0.2 });      // the tied neck
  b.fadd(F.cyl(0.56, 0.6, 0.22, 5, true), { pos: [0, 4.5, 0], scale: [1.3, 1, 0.9], color: 0x8b4a26, rough: 0.9, tone: 0.2 });                                // the cord
  b.pop();
}
/** a rough-sawn crate: every board its own tone, a hair out of true */
export function crate(b, x, y, z, { w = 6, h = 4, d = 8, ry = 0, color = C.wood, slats = true, open = true } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  const t = 0.3, dark = 0x6b4426;
  const tones = color === C.wood ? [0x9c6a3c, 0xb07c48, 0x8c5c34, 0xbc8a54] : [color, shadeHex(color, 0.86), shadeHex(color, 0.74)];
  b.fadd(F.box(w * 0.98, t, d * 0.98), { pos: [0, t / 2, 0], ...WOODO(dark) });
  const rows = slats ? Math.max(2, Math.round(h / 1.6)) : 1, sh = slats ? (h / rows) * 0.8 : h;
  let n = 0;
  const board = (gw, gd, px, yy, pz) => {
    const j = rnd(n * 3.1 + w * 1.7 + d) - 0.5, tone = tones[Math.floor(rnd(n++ * 7.3 + w + h) * tones.length) % tones.length], alongX = gw > gd;
    b.fadd(F.tbox(gw, sh, gd, alongX ? 0.012 * (1 + j) : 0, alongX ? 0 : 0.012 * (1 + j), 0), { pos: [px, yy + j * 0.07, pz], rot: alongX ? [0, 0, j * 0.022] : [j * 0.022, 0, 0], color: shadeHex(tone, 0.8), color2: tone, rough: 0.82, tone: 0.14, jit: 0.035 });
  };
  for (let i = 0; i < rows; i++) {
    const yy = slats ? (i + 0.5) * (h / rows) : h / 2;
    board(w, t, 0, yy, d / 2 - t / 2); board(w, t, 0, yy, -d / 2 + t / 2); board(t, d - 2 * t, w / 2 - t / 2, yy, 0); board(t, d - 2 * t, -w / 2 + t / 2, yy, 0);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.fadd(F.tbox(0.55, h, 0.55, 0.1), { pos: [sx * (w / 2 - 0.2), h / 2, sz * (d / 2 - 0.2)], ...WOODO(dark, 0.16), jit: 0.03 });
  if (!open) { const nb = Math.max(2, Math.round(d / 2.4)); for (let i = 0; i < nb; i++) b.fadd(F.tbox(w, t, d / nb * 0.93, 0.01, 0.06), { pos: [0, h - t / 2, -d / 2 + (i + 0.5) * d / nb], rot: [0, (rnd(i + w) - 0.5) * 0.02, 0], color: shadeHex(tones[(i * 3) % tones.length], 0.92), rough: 0.85, tone: 0.16, jit: 0.03 }); }
  b.pop();
}
export function cardboardBox(b, x, y, z, { w = 5, h = 4, d = 5, ry = 0 } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.tbox(w, h, d, 0.03), { pos: [0, h / 2, 0], color: C.cardboard, rough: 0.9, ao: 0.2, tone: 0.16, jit: 0.05 });
  b.fadd(F.box(w * 0.98, 0.06, 0.5), { pos: [0, h + 0.02, 0], color: 0xd9c9a4, rough: 0.6 });
  b.pop();
}

// ---------- cookware ----------
export function pot(b, x, y, z, { r = 2.2, h = 3, color = C.steel, metal = 1, rough = 0.28, lid = false, s = 1, inside = null, seg = 18 } = {}) {
  const n = Math.min(seg, 9), M = MET(color, metal, rough), hi = shadeHex(color, 1.3);
  b.push([x, y, z], [0, x * 0.7, 0], s);
  b.fadd(F.lathe([[0, 0], [r * 0.9, 0], [r, 0.3], [r * 1.01, h * 0.55], [r, h]], n), M);
  b.fadd(F.lathe([[r, h - 0.04], [r * 1.08, h + 0.04], [r * 1.08, h + 0.18], [r * 0.93, h + 0.18]], n), { ...M, color: hi, rough: rough * 0.8, pair: true });      // the bright rim
  if (!lid) b.fadd(F.lathe([[r * 0.93, h + 0.18], [r * 0.93, 0.3], [0, 0.3]], n), { ...M, color: shadeHex(color, 0.62) });
  for (const sx of [-1, 1]) b.fadd(F.torus(0.5, 0.12, 3, 3, Math.PI), { pos: [sx * (r + 0.08), h * 0.78, 0], rot: [H, 0, sx > 0 ? -H : H], ...MET(C.brass, 1, 0.3) });
  if (inside !== null) b.fadd(F.cyl(r * 0.93, r * 0.93, 0.05, n), { pos: [0, h * 0.82, 0], color: inside, rough: 0.25, tone: 0.14 });
  if (lid) {
    b.fadd(F.lathe([[r * 1.06, 0], [r * 1.02, 0.1], [r * 0.5, 0.38], [0, 0.46]], n), { pos: [0, h + 0.18, 0], ...M });
    b.fadd(F.ico(0.3, 0), { pos: [0, h + 0.86, 0], scale: [1, 0.8, 1], ...MET(C.brass, 1, 0.3) });
  }
  b.pop();
}
/** an iron handle riveted on with a brass plate: along +X from the rim (xr) */
function panHandle(b, xr, yy, len, dark = 0x241f22) {
  b.fadd(F.tbox(0.3, len, 0.36, 0.3, 0.3), { pos: [xr + len / 2 + 0.1, yy + 0.1, 0], rot: [0, 0, -H + 0.08], color: dark, metal: 0.5, rough: 0.5, tone: 0.2, jit: 0.02 });
  b.fadd(F.tbox(0.5, 0.26, 0.5, 0.2), { pos: [xr + 0.2, yy - 0.05, 0], ...MET(C.brass, 1, 0.3) });
}
export function saucepan(b, x, y, z, { r = 1.4, h = 1.5, color = C.steel, ry = 0, s = 1, inside = null } = {}) {
  const M = MET(color, 1, 0.28);
  b.push([x, y, z], [0, ry, 0], s);
  b.fadd(F.lathe([[0, 0], [r * 0.92, 0], [r, 0.2], [r, h]], 8), M);
  b.fadd(F.lathe([[r, h - 0.03], [r * 1.07, h + 0.1], [r * 0.93, h + 0.1]], 8), { ...M, color: shadeHex(color, 1.3), pair: true });
  b.fadd(F.lathe([[r * 0.93, h + 0.1], [r * 0.93, 0.24], [0, 0.24]], 8), { ...M, color: shadeHex(color, 0.62) });
  panHandle(b, r, h * 0.82, 2.6);
  if (inside !== null) b.fadd(F.cyl(r * 0.93, r * 0.93, 0.05, 8), { pos: [0, h * 0.75, 0], color: inside, rough: 0.3, tone: 0.14 });
  b.pop();
}
/** a frying pan. Copper (metal 1): hammered outside, tinned pale inside, a bright rim. Iron: black outside, a steel-grey bed, a warm rim */
export function fryingPan(b, x, y, z, { r = 1.9, ry = 0, color = C.iron, metal = 0.6, rough = 0.42, s = 1, tilt = 0, food = null } = {}) {
  const cu = metal >= 0.95, M = MET(color, cu ? 1 : 0.85, rough, 0.24);
  b.push([x, y, z], [tilt, ry, 0], s);
  b.fadd(F.lathe([[0, 0], [r * 0.8, 0], [r * 1.02, 0.54]], 9), M);
  b.fadd(F.lathe([[r * 1.02, 0.5], [r * 1.08, 0.6], [r * 0.98, 0.62]], 9), { ...M, color: cu ? C.copperHi : 0xd8a888, metal: 1, rough: 0.25, pair: true });
  b.fadd(F.lathe([[r * 0.98, 0.62], [r * 0.78, 0.14], [0, 0.14]], 9), { ...M, color: cu ? 0xe2cdb8 : 0x77737f, metal: cu ? 1 : 0.9, rough: cu ? 0.34 : 0.32 });
  panHandle(b, r, 0.52, 2.8);
  if (food !== null) b.fadd(F.cyl(r * 0.76, r * 0.76, 0.1, 8), { pos: [0, 0.2, 0], color: food, rough: 0.5, tone: 0.16 });
  b.pop();
}
export function bowl(b, x, y, z, { r = 2.1, h = 1.6, color = C.steel, metal = 1, rough = 0.2, s = 1, seg = 18 } = {}) {
  const n = Math.min(seg, 10), M = MET(color, metal, Math.max(rough, 0.26));
  b.push([x, y, z], null, s);
  b.fadd(F.lathe([[0, 0], [r * 0.42, 0], [r * 0.74, h * 0.34], [r * 0.95, h * 0.72], [r, h * 0.94]], n), M);
  b.fadd(F.lathe([[r, h * 0.92], [r * 1.05, h], [r * 0.95, h]], n), { ...M, color: shadeHex(color, 1.28), pair: true });
  b.fadd(F.lathe([[r * 0.95, h], [r * 0.9, h * 0.8], [r * 0.68, h * 0.4], [r * 0.36, 0.14], [0, 0.14]], n), { ...M, color: shadeHex(color, metal > 0.5 ? 0.66 : 0.9) });
  b.pop();
}
export function plate(b, x, y, z, { r = 1.9, color = C.ceramic, s = 1, rim = null } = {}) {
  b.push([x, y, z], [0, x * 1.3 + z, 0], s);
  b.fadd(F.lathe([[0, 0], [r * 0.55, 0], [r, 0.24], [r, 0.3], [r * 0.6, 0.16], [0, 0.14]], 9), { color, rough: 0.2, tone: 0.1 });
  if (rim !== null) b.fadd(F.lathe([[r * 0.99, 0.31], [r * 0.86, 0.265]], 9), { color: rim, rough: 0.3, tone: 0.1 });
  b.pop();
}
export function plateStack(b, x, y, z, n = 6, r = 1.9, color = C.ceramic) {
  for (let i = 0; i < n - 1; i++) b.fadd(F.cyl(r, r * 0.6, 0.17, 9, true), { pos: [x + (rnd(i + x) - 0.5) * 0.1, y + 0.1 + i * 0.17, z + (rnd(i * 3 + z) - 0.5) * 0.1], rot: [0, i * 0.5, 0], color: shadeHex(color, 0.9), color2: color, rough: 0.25, tone: 0.1 });
  b.fadd(F.lathe([[r, 0.1], [r, 0.3], [r * 0.6, 0.16], [0, 0.14]], 9), { pos: [x, y + (n - 1) * 0.17, z], color, rough: 0.2, tone: 0.1 });
}
/** a ladle: brass stem with a hook, a hammered copper bowl. Hangs from its hook at the origin */
export function ladle(b, x, y, z, { ry = 0, rz = 0, s = 1, color = C.copper } = {}) {
  const st = color === C.copper ? C.brass : color;
  b.push([x, y, z], [0, ry, rz], s);
  b.fadd(F.tbox(0.2, 3.5, 0.12, 0.45, 0.2), { pos: [0, -1.85, 0], rot: [0, 0, Math.PI], ...MET(st, 1, 0.3, 0.1), pair: true });
  b.push([0, -3.9, 0.3], [Math.PI - 0.5, 0, 0]);
  b.fadd(F.lathe([[0.62, 0], [0.56, 0.3], [0.3, 0.54], [0, 0.6]], 6), MET(color, 1, 0.3));
  b.fadd(F.lathe([[0, 0.5], [0.26, 0.44], [0.5, 0.24], [0.62, 0]], 6), { ...MET(shadeHex(color, 1.25), 1, 0.26) });
  b.pop();
  b.fadd(F.torus(0.17, 0.06, 3, 5), { pos: [0, 0.1, 0], ...MET(st, 1, 0.3, 0.1) });
  b.pop();
}
export function whisk(b, x, y, z, { ry = 0, rz = 0, s = 1 } = {}) {
  b.push([x, y, z], [0, ry, rz], s);
  b.fadd(F.cyl(0.13, 0.16, 1.7, 5), { pos: [0, -0.8, 0], ...WOODO(C.woodLight) });
  for (let i = 0; i < 3; i++) b.fadd(F.torus(0.42, 0.035, 3, 7), { pos: [0, -2.4, 0], rot: [0, i * Math.PI / 3, 0], scale: [1, 1.9, 1], ...MET(C.steel, 1, 0.3, 0.1) });
  b.pop();
}
export function knife(b, { len = 3.1, handle = 1.5, cleaver = false } = {}) {
  // lies along +X, blade edge down (-Y); origin at the junction of blade and handle
  const hgt = cleaver ? 1.5 : 0.62, sh = new THREE.Shape();
  if (cleaver) { sh.moveTo(0, 0.2); sh.lineTo(len, 0.2); sh.lineTo(len, -hgt + 0.3); sh.lineTo(len - 0.2, -hgt + 0.2); sh.lineTo(0.1, -hgt + 0.2); sh.lineTo(0, 0.2); }
  else { sh.moveTo(0, 0.14); sh.lineTo(len * 0.7, 0.12); sh.lineTo(len, -0.3); sh.lineTo(len * 0.6, -hgt + 0.12); sh.lineTo(0, -hgt + 0.14); sh.lineTo(0, 0.14); }
  const blade = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, steps: 1 }); blade.translate(0, 0, -0.035);
  b.fadd(blade, { ...MET(0xe6ebee, 1, 0.2, 0.08), tone: 0.14 });
  b.fadd(F.tbox(handle, 0.42, 0.3, 0.1, 0.2), { pos: [-handle / 2 - 0.05, -0.05, 0], ...WOODO(cleaver ? C.woodDark : 0x4a2a1a, 0.16) });
  b.fadd(F.box(0.14, 0.5, 0.34), { pos: [-0.02, -0.06, 0], ...MET(C.brass, 1, 0.3) });
}
/** a rolling pin along X, centred: a slightly barrelled body, turned handles */
export function rollingPin(b, { len = 4.6, r = 0.42 } = {}) {
  const L = len / 2;
  b.fadd(F.lathe([[0, -L], [r * 0.86, -L], [r, -L + 0.22], [r * 1.04, 0], [r, L - 0.22], [r * 0.86, L], [0, L]], 7), { rot: [0, 0, -H], color: 0xe2b070, rough: 0.55, tone: 0.18 });
  for (const sx of [-1, 1]) b.fadd(F.lathe([[0.1, 0], [0.13, 0.12], [0.22, 0.4], [0.15, 0.75], [0.23, 0.98], [0.12, 1.14], [0, 1.16]], 5), { pos: [sx * L, 0, 0], rot: [0, 0, -sx * H], color: 0xa05a2c, rough: 0.5, tone: 0.18 });
}
export function cuttingBoard(b, x, y, z, { w = 5, d = 3.4, ry = 0, color = C.woodLight } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.tbox(w, 0.32, d, 0.03, 0.04), { pos: [0, 0.16, 0], color: shadeHex(color, 0.85), color2: color, rough: 0.6, tone: 0.14, jit: 0.03 });
  b.pop();
}

// ---------- bakery, cheese, charcuterie ----------
export function baguette(b, x, y, z, { len = 6, ry = 0, s = 1 } = {}) {
  const L = len / 2;
  b.push([x, y + 0.5 * s, z], [0, ry, 0], s);
  b.fadd(F.lathe([[0, -L], [0.3, -L + 0.35], [0.5, -L * 0.5], [0.52, L * 0.4], [0.32, L - 0.35], [0, L]], 6), { rot: [0, 0, -H], scale: [1, 1, 0.88], color: C.bread, rough: 0.8, tone: 0.2, fleck: [0xf2e2bc, 0.14], jit: 0.03 });
  b.pop();
}
export function loaf(b, x, y, z, { ry = 0, s = 1 } = {}) {
  b.fadd(F.rock(1, 1, x + z, 0.07), { pos: [x, y + 0.8 * s, z], rot: [0, ry, 0], scale: [1.7 * s, 0.95 * s, 1.1 * s], color: C.crust, color2: C.bread, rough: 0.75, ao: 0.2, tone: 0.18, pair: false });
}
export function cheeseWheel(b, x, y, z, { r = 2.2, h = 1.3, s = 1, cut = false } = {}) {
  const arc = cut ? Math.PI * 1.62 : TAU, n = cut ? 8 : 9, o = { color: 0xb88a4a, color2: 0xcfa25e, rough: 0.66, tone: 0.16 };
  b.push([x, y, z], [0, x, 0], s);
  b.fadd(F.lathe([[0, 0], [r * 0.93, 0], [r, h * 0.16], [r, h * 0.84], [r * 0.93, h], [0, h]], n, 0, arc), o);
  if (cut) for (const a of [0, arc]) poly(b, [[0, 0, 0], [r * 0.93 * Math.sin(a), 0, r * 0.93 * Math.cos(a)], [r * Math.sin(a), h * 0.16, r * Math.cos(a)], [r * Math.sin(a), h * 0.84, r * Math.cos(a)], [r * 0.93 * Math.sin(a), h, r * 0.93 * Math.cos(a)], [0, h, 0]], { color: 0xf2dc9c, rough: 0.7, tone: 0.1, out: [Math.sin(arc / 2) * r * 0.5, h / 2, Math.cos(arc / 2) * r * 0.5] });
  b.pop();
}
/** a wedge of pale, crumbly cheese with holes, a darker rind and a broken tip; tip towards +Z, sits on y = 0 */
export function cheeseWedge(b, { len = 1.5, w = 1.2, h = 0.85, holes = true, seed = 1 } = {}) {
  const N = 3, S = [], cen = [0, h / 2, -len * 0.15], j = (i, k) => (rnd(i * 3.1 + k + seed * 7.7) - 0.5) * 0.1 * w, pale = { color: C.cheese, rough: 0.75, tone: 0.1, split: 0.08 };
  for (let i = 0; i <= N; i++) {                      // cross-sections from the tip (broken off short) back to the rind
    const t = i / N, zz = len / 2 - len * t, ww = w * (0.1 + 0.9 * t) / 2, hh = h * (0.82 + 0.18 * t) * (i === 0 ? 0.8 : 1);
    S.push([[-ww, 0, zz + (i ? j(i, 1) : 0)], [ww, 0, zz + (i ? j(i, 2) : 0)], [ww + j(i, 3) * 0.4, hh + j(i, 4), zz + j(i, 5) * (i < N ? 1 : 0)], [-ww + j(i, 6) * 0.4, hh + j(i, 7), zz + j(i, 8) * (i < N ? 1 : 0)]]);
  }
  for (let i = 0; i < N; i++) {
    const a = S[i], c = S[i + 1];
    poly(b, [a[0], c[0], c[3], a[3]], { ...pale, color: 0xf0d080, out: cen }); poly(b, [a[1], c[1], c[2], a[2]], { ...pale, color: 0xf4dc94, out: cen }); poly(b, [a[3], c[3], c[2], a[2]], { ...pale, out: cen });
    if (holes && i > 0) { hole(b, a[1], c[1], c[2], a[2], 0.3 + 0.4 * rnd(i + seed), 0.35 + 0.3 * rnd(i + seed + 1), 0.085 * h + 0.03 * i * h, cen); hole(b, a[0], c[0], c[3], a[3], 0.4 + 0.3 * rnd(i + seed + 4), 0.5, 0.075 * h + 0.03 * i * h, cen); hole(b, a[3], c[3], c[2], a[2], 0.5, 0.3 + 0.4 * rnd(i + seed + 2), 0.07 * h + 0.02 * i * h, cen); }
  }
  poly(b, S[0], { ...pale, color: 0xfaf0c8, out: cen });                                             // the broken tip
  poly(b, S[N], { color: C.rind, rough: 0.6, tone: 0.12, out: cen, split: 0.08 });                   // the rind
}
/** a salami along X: lumpy, flecked with fat, tied with twine */
export function salami(b, x, y, z, { len = 4, ry = 0, s = 1 } = {}) {
  const L = len / 2;
  b.push([x, y + 0.5 * s, z], [0, ry, 0], s);
  const pr = [[0, -L], [0.16, -L + 0.05], [0.2, -L + 0.3], [0.46, -L + 0.55]], nb = Math.max(3, Math.round(len / 0.9));
  for (let i = 1; i < nb; i++) pr.push([0.47 + 0.05 * rnd(i * 3.3 + len), -L + 0.55 + (len - 1.1) * i / nb]);
  pr.push([0.46, L - 0.55], [0.2, L - 0.3], [0.16, L - 0.05], [0, L]);
  b.push([0, 0, 0], [0, 0, -H]);
  b.fadd(F.lathe(pr, 6), { color: 0x9a2c22, rough: 0.5, tone: 0.22, pair: false });
  const pt = (i, j) => { const a = j / 6 * TAU; return [pr[i][0] * Math.sin(a), pr[i][1], pr[i][0] * Math.cos(a)]; };
  for (let i = 3; i < pr.length - 4; i++) for (let j = 0; j < 6; j++) {                    // flecks of fat: small pale chips set into the skin
    if (rnd(i * 7.1 + j * 3.3 + len) > 0.55) continue;
    hole(b, pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), 0.25 + 0.5 * rnd(i + j * 5.1), 0.25 + 0.5 * rnd(i * 2.3 + j), 0.07 + 0.05 * rnd(i * j + 1.7), [0, pr[i][1], 0], { color: 0xf0d2c4, sides: 4, lift: 0.015, rough: 0.6, tone: 0.1 });
  }
  b.pop();
  for (const k of [-1, 1]) b.fadd(F.cyl(0.24, 0.24, 0.1, 5, true), { pos: [k * (L - 0.3), 0, 0], rot: [0, 0, -H], color: 0xf2e6cc, rough: 0.8, tone: 0.08 });      // twine at the knotted ends
  b.pop();
}
export function egg(b, x, y, z, s = 1, color = C.egg) {
  b.fadd(F.lathe([[0, 0], [0.24, 0.12], [0.3, 0.34], [0.2, 0.62], [0, 0.75]], 6), { pos: [x, y, z], scale: s, color, rough: 0.5, tone: 0.1 });
}
/** a nest of tagliatelle: a plump ring, its facets the strands */
export function pastaNest(b, x, y, z, s = 1) {
  b.fadd(F.lathe([[0.72, 0], [0.74, 0.16], [0.5, 0.36], [0.16, 0.2]], 5), { pos: [x, y, z], rot: [0, x * 2 + z, 0], scale: s, color: 0xe2b850, color2: 0xf6dc86, rough: 0.6, tone: 0.24, pair: false });
}
export function doughBall(b, x, y, z, s = 1) {
  b.fadd(F.rock(0.9, 0, x + z + 1, 0.05), { pos: [x, y + 0.6 * s, z], rot: [0.4, x, 0.2], scale: [s, 0.72 * s, s], color: C.dough, rough: 0.75, ao: 0.15, tone: 0.1, pair: false });
}
export function flourPile(b, x, y, z, s = 1) {
  b.fadd(F.rock(1, 1, x + z, 0.16), { pos: [x, y, z], rot: [0, x, 0], scale: [1.3 * s, 0.34 * s, 1.1 * s], color: C.flour, rough: 0.95, tone: 0.06, pair: false });      // a heap, half sunk in the surface
}
// plate of pasta for the pass
export function pastaDish(b, x, y, z, s = 1, seed = 0) {
  plate(b, x, y, z, { s });
  b.fadd(F.rock(0.85, 1, seed + 2, 0.14), { pos: [x, y + 0.5 * s, z], scale: [s, 0.6 * s, s], color: 0xe2b850, color2: 0xf6dc86, rough: 0.5, tone: 0.24, pair: false });
  b.fadd(F.ico(0.45, 0), { pos: [x, y + 0.92 * s, z], scale: [s, 0.4 * s, s], color: C.sauce, rough: 0.3, tone: 0.16 });
  leaf(b, x + 0.1 * s, y + 1.12 * s, z, 0.5 * s, seed, 0.2);
}
export function pizza(b, x, y, z, s = 1, seed = 0) {
  b.push([x, y, z], [0, seed, 0], s);
  b.fadd(F.cyl(2.1, 2.1, 0.16, 9), { pos: [0, 0.08, 0], ...WOODO(C.woodLight, 0.14) });
  b.fadd(F.lathe([[1.95, 0.16], [1.9, 0.4], [1.55, 0.3]], 9), { color: C.bread, rough: 0.7, tone: 0.2 });
  b.fadd(F.cyl(1.6, 1.6, 0.14, 9), { pos: [0, 0.24, 0], color: 0xc92f17, rough: 0.45, tone: 0.16 });
  for (let i = 0; i < 6; i++) { const a = i * 0.9 + seed, r = 0.4 + rnd(i + seed) * 0.9; b.fadd(F.cyl(0.3, 0.34, 0.06, 5), { pos: [Math.cos(a) * r, 0.33, Math.sin(a) * r], color: 0xf6efdc, rough: 0.35, tone: 0.1 }); }
  for (let i = 0; i < 3; i++) leaf(b, Math.cos(i * 2.1 + seed) * 0.9, 0.42, Math.sin(i * 2.1 + seed) * 0.9, 0.5, i * 2.1, 0.1);
  b.pop();
}

// ---------- furniture ----------
/** a three-times-mended wooden stool: a thick round seat worn pale, four splayed legs, a brass foot ring */
export function stool(b, x, y, z, { h = 8, r = 2.2, ry = 0, color = C.woodDark } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.lathe([[0, h - 0.55], [r * 0.88, h - 0.55], [r, h - 0.34], [r, h - 0.1], [r * 0.92, h], [0, h]], 8), { color: 0xa8683a, rough: 0.6, tone: 0.16, paint: (px, py, pz, nx, ny, nz, c) => { if (ny > 0.5) c.multiplyScalar(1.3); else if (ny < -0.5) c.multiplyScalar(0.7); } });
  for (let i = 0; i < 4; i++) {
    const a = i * H + Math.PI / 4, lx = Math.cos(a), lz = Math.sin(a);
    b.fadd(F.cyl(0.2, 0.3, h - 0.4, 5), { pos: [lx * r * 0.82, (h - 0.5) / 2, lz * r * 0.82], rot: [lz * 0.1, i, -lx * 0.1], color: shadeHex(color, 0.85), color2: shadeHex(color, 1.25), rough: 0.55, tone: 0.18 });
  }
  b.fadd(F.torus(r * 0.8, 0.11, 3, 8), { pos: [0, h * 0.35, 0], rot: [H, 0, Math.PI / 8], ...MET(C.brass, 1, 0.32) });
  b.pop();
}
export function trashBin(b, x, y, z, { r = 3, h = 9, color = 0x4d5560 } = {}) {
  b.fadd(F.lathe([[0, 0], [r * 0.82, 0], [r, h], [r * 1.06, h], [r * 1.06, h + 0.3], [r * 0.94, h + 0.3], [r * 0.78, 0.3], [0, 0.3]], 8), { pos: [x, y, z], color, rough: 0.5, ao: 0.3, tone: 0.16 });
}
export function mopBucket(b, x, y, z, ry = 0) {
  b.push([x, y, z], [0, ry, 0]);
  b.fadd(F.lathe([[0, 0], [1.9, 0], [2.4, 4.2], [2.55, 4.2], [2.55, 4.5], [2.3, 4.5], [1.8, 0.3], [0, 0.3]], 8), { ...WOODO(C.wood, 0.22), ao: 0.25 });
  for (const yy of [1.2, 3.6]) b.fadd(F.cyl(1.9 + 0.5 * yy / 4.2 + 0.05, 1.9 + 0.5 * (yy - 0.3) / 4.2 + 0.05, 0.3, 8, true), { pos: [0, yy, 0], ...MET(C.brass, 1, 0.35) });
  b.fadd(F.cyl(0.14, 0.18, 16, 5), { pos: [0.6, 8.5, 0.4], rot: [0.12, 0, -0.1], ...WOODO(C.woodLight, 0.14) });
  b.fadd(F.rock(1, 1, 3, 0.15), { pos: [0.2, 3.6, 0.2], scale: [1.6, 0.9, 1.6], color: 0xb9b5aa, rough: 0.95, tone: 0.16, pair: false });
  b.pop();
}

// stand-alone dynamic meshes ----------------------------------------------------
export function mesh(fn, ...args) {
  const b = new FacetBuilder(); fn(b, ...args); return b.mesh(VFACET);
}
// ---- things the chef throws (game/hazards.js): all centred on their own origin
/** a pot lid, flat, knob up: hammered copper, a bright rolled rim, a brass knob */
export function potLid(b, { r = 1.5, color = C.copper } = {}) {
  const M = MET(color, 1, 0.3);
  b.fadd(F.lathe([[0, -0.05], [r * 0.9, -0.05], [r * 1.04, -0.02]], 9), { ...M, color: shadeHex(color, 0.7) });
  b.fadd(F.lathe([[r * 1.04, -0.02], [r * 1.04, 0.06], [r * 0.9, 0.1]], 9), { ...M, color: C.copperHi, rough: 0.25, pair: true });
  b.fadd(F.lathe([[r * 0.9, 0.1], [r * 0.5, 0.3], [0, 0.36]], 9), M);
  b.fadd(F.cyl(0.12, 0.17, 0.34, 5), { pos: [0, 0.46, 0], ...MET(C.brass, 1, 0.3) }); b.fadd(F.ico(0.3, 0), { pos: [0, 0.7, 0], scale: [1, 0.7, 1], ...MET(C.brass, 1, 0.28) });
}
/** a colander, upside down as it lands: a dome with rows of holes, a rolled rim, a foot ring on top and two ears */
export function colander(b, { r = 1.5, color = 0xd9dde0 } = {}) {
  const n = 8, M = MET(color, 1, 0.3, 0.14), R = [[r, 0], [r * 0.93, r * 0.42], [r * 0.66, r * 0.78], [r * 0.3, r * 0.95], [0, r * 0.97]], cen = [0, r * 0.3, 0];
  b.fadd(F.lathe(R, n), { ...M, pair: true });
  b.fadd(F.lathe([[0, r * 0.88], [r * 0.6, r * 0.7], [r * 0.9, 0]], n), { ...M, color: shadeHex(color, 0.55) });
  const pt = (k, i) => { const a = i / n * TAU; return [R[k][0] * Math.sin(a), R[k][1], R[k][0] * Math.cos(a)]; };
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) hole(b, pt(k, i), pt(k, i + 1), pt(k + 1, i + 1), pt(k + 1, i), 0.5, 0.5, r * (k ? 0.1 : 0.13), cen, { color: 0x17161c, sides: 4, lift: 0.02, rough: 0.9, tone: 0.05 });
  b.fadd(F.torus(r * 1.02, 0.1, 3, n), { pos: [0, 0.06, 0], rot: [H, 0, 0], ...M, color: shadeHex(color, 1.1) });
  b.fadd(F.cyl(r * 0.42, r * 0.47, 0.22, n, true), { pos: [0, r * 1.0, 0], ...M });
  for (const sx of [-1, 1]) b.fadd(F.torus(0.42, 0.09, 3, 4, Math.PI), { pos: [sx * (r + 0.05), 0.2, 0], rot: [H, 0, sx > 0 ? -H : H], ...MET(C.brass, 1, 0.3) });
}

// ---- pieces of the floor run and the set (game/hazards2.js, level1.js, standoff.js): wood, brass and copper instead of steel
/** a wooden cart wheel: iron tyre, plank disc, brass hub. Axis along X, centred */
export function wheel(b, r, w = 0.8) {
  // one closed octagon: iron tyre round the rim, plank faces (each facet its own tone: they show the wheel turning), a brass hub
  b.fadd(F.cyl(r, r, w, 8), { rot: [0, 0, H], color: C.wood, rough: 0.7, tone: 0.34, pair: false, paint: (px, py, pz, nx, ny, nz, c) => { if (Math.abs(nx) < 0.5) c.setHex(0x2c2628); } });
  b.fadd(F.cyl(r * 0.2, r * 0.3, w * 1.5, 4), { rot: [0, 0, H], ...MET(C.brass, 1, 0.3) });
}
/** a square timber between two points (posts, rails, handles) */
export function beam(b, p, q, t = 0.5, o = WOODO(C.woodDark)) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(...d), m = new THREE.Matrix4().lookAt(new THREE.Vector3(), new THREE.Vector3(...d), new THREE.Vector3(0.01, 1, 0.02));
  const e = new THREE.Euler().setFromRotationMatrix(m.multiply(new THREE.Matrix4().makeRotationX(-H)), 'YXZ');
  b.fadd(F.tbox(t, len, t, 0.1), { pos: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [e.x, e.y, e.z], jit: 0.03, ...o });
}
/** one leaf of the swing doors: deep green boards, a brass kick plate and push plate, a round porthole glowing warm. s = +1 / -1: which way it hangs */
export function swingDoor(b, s) {
  for (let i = 0; i < 4; i++) b.fadd(F.tbox(2.44, 29.4, 0.7, 0.004, 0.1), { pos: [s * (1.24 + i * 2.475), 14.8, 0], color: 0x1f5236, color2: i % 2 ? 0x3a8a5a : 0x2f7a4e, rough: 0.5, tone: 0.14, jit: 0.03 });
  for (const yy of [0.5, 9.5, 28.6]) b.fadd(F.tbox(9.9, 1.3, 0.9, 0.003, 0.15), { pos: [s * 4.95, yy + 0.65, 0], color: 0x1c4a30, rough: 0.5, tone: 0.16 });
  b.fadd(F.tbox(9.5, 4.2, 0.86, 0.01, 0.06), { pos: [s * 4.95, 3.2, 0], ...MET(0xe2b24e, 0.55, 0.4, 0.1), pair: true });      // (big flat plates: half metal, or they only mirror the dark)
  b.fadd(F.tbox(1.5, 5, 0.9, 0.06, 0.1), { pos: [s * 8.6, 14, 0], ...MET(0xe2b24e, 0.55, 0.36, 0.1), pair: true });
  b.fadd(F.torus(2.6, 0.42, 4, 8), { pos: [s * 4.95, 21, 0], rot: [0, 0, Math.PI / 8], ...MET(C.brass, 1, 0.3) });
  b.fadd(F.cyl(2.5, 2.5, 0.84, 8), { pos: [s * 4.95, 21, 0], rot: [H, Math.PI / 8, 0], color: 0xffc070, rough: 0.2, emit: 3.0, tone: 0.2, pair: false });      // the glass: lit from the dining room
  for (const rz of [0, H]) b.fadd(F.box(0.22, 4.9, 0.9), { pos: [s * 4.95, 21, 0], rot: [0, 0, rz], ...MET(C.brass, 1, 0.3, 0.05) });
}
/** what a tomato leaves on the floor */
export function tomatoSplat(b) {
  const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = (i % 2 ? 1.5 : 0.85) * (0.8 + 0.4 * rnd(i)); pts.push([Math.cos(a) * r * 1.1, 0.04, Math.sin(a) * r]); }
  for (let i = 0; i < 9; i++) poly(b, [[0.1, 0.12, 0.05], pts[i], pts[(i + 1) % 9]], { color: i % 2 ? 0xc4201a : 0xdc3020, rough: 0.2, tone: 0.16, up: true });
  b.fadd(F.lump(0.5, 0, lobes), { pos: [0.2, 0.1, 0.1], rot: [0.9, 0.3, 0.2], scale: [1, 0.5, 1], color: 0xd4271c, rough: 0.22, tone: 0.2, pair: false });
  for (let i = 0; i < 4; i++) b.fadd(F.cone(0.22, 0.1, 4), { pos: [Math.cos(i * 1.7) * 1.9, 0.05, Math.sin(i * 1.7) * 1.6], color: 0xc4201a, rough: 0.2, tone: 0.2 });
}
/** a cheese crumb to pick up: a tiny pale wedge and two crumbs beside it, lying on y = 0 (about 0.7 across) */
export function cheeseCrumb(b) {
  b.push([0, 0, 0], [0, 0.5, 0]); cheeseWedge(b, { len: 0.62, w: 0.5, h: 0.34, holes: false, seed: 3 }); b.pop();
  b.fadd(new THREE.TetrahedronGeometry(0.11), { pos: [0.36, 0.06, 0.12], rot: [0.5, 1, 0], color: 0xf8ecc0, rough: 0.7, tone: 0.2, pair: false });
  b.fadd(new THREE.TetrahedronGeometry(0.08), { pos: [-0.2, 0.05, 0.34], rot: [1.5, 0.3, 0], color: 0xf2dc9c, rough: 0.7, tone: 0.2, pair: false });
}

// =====================================================================================================================
// DEBUG LINE-UP   ?look=golden&lineup=1 (or night): every game prop in rows on the tiled floor of the look-dev room, in front of
// the dais with the sample's own still life and the rat, under the room's lights. &row=0..3 frames one row (0 thrown things and
// small fry, 1 crates and furniture, 2 carts, 3 doors), &cx=.. slides that camera sideways, &camo=x,y,z,tx,ty,tz,fov sets it freely.
// =====================================================================================================================
export async function lineup(app) {
  const [{ thrownMesh, Markers }, { buildCart, fallMesh, restMesh }, { HERO }] = await Promise.all([import('../game/hazards.js'), import('../game/hazards2.js'), import('../look/room.js')]);
  const scene = app.scene, P = app.params, X0 = HERO.x + 3, tris = {}, marks = new Markers(scene, 48); marks.begin(0);
  const ld = app.lookdev; if (ld.chef) ld.chef.root.visible = false; if (ld.pan) ld.pan.visible = false;          // (the chef leans right over this floor at night)
  const put = (name, o, x, z, { y = 0, ry = 0, rx = 0, rz = 0, sh = 2, k = 0.95 } = {}) => {
    o.position.set(X0 + x, y, z); o.rotation.set(rx, ry, rz); o.visible = true; scene.add(o); tris[name] = triCount(o);
    if (sh) marks.show(X0 + x, 0, z, k, sh, sh, 0, 0, 1);
    return o;
  };
  const M = (fn) => fmesh(fn);
  // row 0: what the chef throws; then the stolen wedge, the pickups, what falls off the counter and what is left of it
  const T = { pin: [-13, 0.5, 0, 0.5], salami: [-8.3, 0.5, 0, 0.3], lid: [-3.6, 0.9, 0.9, 0], ladle: [-0.8, 0, 0, 0], tin: [2, 1.05, 0, 0], mill: [4.6, 0, 0, 0], colander: [7.6, 0, 0, 0.4], pan: [11.4, 0, 0, 0.5] };
  for (const k in T) { const [x, y, rx, ry] = T[k]; put(k, thrownMesh(k), x, 4.6, { y, rx, ry, sh: k === 'salami' || k === 'pin' ? 0 : 3.4, k: 0.35 + 0.6 * ((x + 13) / 25) }); }      // (their shadows: from far to just landing)
  put('intro pin', M((b) => rollingPin(b, { len: 5, r: 0.5 })), -13.5, 1.6, { y: 0.5, ry: -0.4, sh: 0 });
  put('garlic rest', restMesh('garlic'), -9.3, 1.8, { sh: 1.3 }); put('tomato splat', restMesh('tomato'), -6.4, 1.6, { sh: 0 });
  put('wedge', M((b) => { b.push([0, 0, 0], [0, 0.6, 0], 0.5); cheeseWedge(b, { len: 1.5, w: 1.25, h: 0.9 }); b.pop(); }), -3.2, 1.8, { ry: -0.6, sh: 1.2 });
  put('wedge x2 (close-up size)', M((b) => cheeseWedge(b, { len: 1.5, w: 1.25, h: 0.9 })), -1.2, 1.8, { ry: -0.8, sh: 2 });
  for (let i = 0; i < 5; i++) put('pickup', M((b) => { b.push([0, 0, 0], null, 1.4); cheeseCrumb(b); b.pop(); }), 1.2 + i * 1.3, 1.5 + (i % 2) * 0.7, { ry: i * 1.3, sh: 1.2 });
  put('tomato (falling)', fallMesh('tomato'), 8.4, 1.8, { y: 0.52, sh: 1.6 }); put('garlic (falling)', fallMesh('garlic'), 10.4, 1.8, { y: 0.42, sh: 1.4 }); put('onion (falling)', fallMesh('onion'), 12.2, 1.8, { y: 0.55, sh: 1.5 });
  put('iron pan (kitchen hand)', M((b) => fryingPan(b, 0, 0, 0, { r: 1.35, color: 0x26262a, metal: 0.7, rough: 0.4 })), -17.5, 1.4, { ry: 2.4, sh: 3.4 });
  put('knife', M((b) => knife(b, { len: 3.3, handle: 1.5 })), -17.6, 4.9, { y: 0.1, rx: H, sh: 0 }); put('pasta dish', M((b) => pastaDish(b, 0, 0, 0, 1, 2)), 15.4, 1.6, { sh: 4.2 });
  // row 1: crates, stool, sack, the cloche
  put('pasta crate (falling)', fallMesh('crate'), -15.5, -4, { y: 1.6, ry: 0.5, sh: 7 }); put('pasta crate wreck', restMesh('crate'), -9, -3.4, { sh: 0 });
  put('delivery crate + cheese', M((b) => { crate(b, 0, 0, 0, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false }); cheeseWheel(b, -1.6, 4.5, -1.4, { r: 1.7, h: 1.2 }); cheeseWheel(b, -1.5, 5.7, -1.3, { r: 1.45, h: 1.0, cut: true }); }), -1.2, -4.5, { ry: 2.6, sh: 9 });
  put('stool (hop)', M((b) => stool(b, 0, 0, 0, { h: 8.5, r: 2.5, ry: 0.4 })), 5.6, -4, { sh: 6 }); put('chair hazard', M((b) => stool(b, 0, 0, 0, { h: 6.2, r: 1.9 })), 10.4, -3.6, { sh: 5 });
  put('sack', M((b) => sack(b, 0, 0, 0, {})), 15.2, -4.6, { sh: 6 });
  put('bowl / cloche', M((b) => bowl(b, 0, 0, 0, { r: 3.1, h: 2.5, seg: 26, color: C.copper })), 15.6, 5.2, { y: 2.5, rx: Math.PI, sh: 7 });
  // row 2: the carts; row 3: the swing doors (beside the cauldron)
  put('cart A (service trolley)', buildCart('A'), -13, -13, { ry: 2.6, sh: 13 }); put('hand truck', buildCart('truck'), -3, -12, { ry: -2.5, sh: 7 }); put('cart low (banquet)', buildCart('low'), 7, -13.5, { ry: 2.8, sh: 16 });
  for (const s of [1, -1]) put('door leaf', M((b) => swingDoor(b, s)), -28 - X0 - s * 9.95, 4.2, { sh: 0 });
  marks.end();
  const row = +(P.get('row') ?? -1), cx = +(P.get('cx') || 0), cam = app.camera, V = [[X0 + cx, 8, 14.5, X0 + cx, 0, 2.6, 64], [X0 + cx, 10, 11, X0 + cx, 2.5, -4, 62], [X0 + cx, 13, 9, X0 + cx, 6, -13, 60], [-28, 13, 27, -28, 14, 4, 60]];
  const c = P.has('camo') ? P.get('camo').split(',').map(Number) : V[row] || [X0 + 1 + cx, 16, 24, X0 + cx, 2, -4, 58];
  cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.fov = c[6] || 55; if (cam.aspect < 1) cam.fov = Math.min(86, cam.fov * 1.45); cam.updateProjectionMatrix(); app.gfx.look.dof = 0;
  ld.cam = { p: [c[0], c[1], c[2]], t: [c[3], c[4], c[5]] }; ld.onResize = () => {};
  window.__tris = tris; console.log('LINEUP tris ' + JSON.stringify(tris));
}
