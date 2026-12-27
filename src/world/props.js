// The prop shop: every pot, tomato, bottle and crate in the kitchen is sculpted here - as a deliberate low-poly sculpture:
// few, well-placed facets, each its own tone (Builder.fadd), characteristic silhouettes, nothing a raw box or a perfect cylinder.
// Units: 1 unit = 7 cm (the mouse is ~1.6 units tall, a person ~25, a counter top is at 13).
// Every builder takes a Builder (b) and keeps its old signature, size and pivot: the game positions, spins and collides these.
import * as THREE from 'three';
import { KIT } from '../look/kit.js';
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

// ---------- the things modelled in Blender (tools/kit, src/look/kit.js) ----------
/** puts one down; metal: undefined = copper, else the colour of the other metal */
const kit = (b, name, x, y, z, rot, scale, o) => b.put(name, { pos: [x, y, z], rot, scale, seed: x * 0.71 + y * 1.37 + z * 0.93 + 0.37, ...o });
const STEEL = 0xa2a2ae, metalOf = (c) => { const r = c >> 16, bl = c & 255; return r - bl > 60 ? undefined : r > 110 ? STEEL : 0x47424c; };
/** a pan with its handle along +x, standing on y 0 (in the kit it hangs from its hook) */
function panFlat(b, r, h, metal) { const s = r / 1.7, d = h / 1.25; b.push([0, 0, 0], [0, -H, 0]); b.push([0, 0, 0], [-H, 0, 0]); b.put('saucepan', { pos: [0, 4.36 * s, 0.58 * d], scale: [s, s, d], metal, seed: r + h }); b.pop(); b.pop(); }

// ---------- vegetables & fruit ----------
export function tomato(b, x, y, z, s = 1, hi = false) { kit(b, hi || s > 1.3 ? 'tomato' : 'tomatoS', x, y, z, [0, x * 1.7 + z * 0.9, 0], 0.53 * s); }
export function lemon(b, x, y, z, s = 1, ry = 0) { kit(b, 'lemon', x, y, z, [0, ry, 0], 0.5 * s); }
export function garlic(b, x, y, z, s = 1) { kit(b, 'garlic', x, y, z, [0.06, x * 2.1 + z, 0.05], 0.4 * s); }
export function onion(b, x, y, z, s = 1) { kit(b, 'onion', x, y, z, [0.05, x + z, 0.04], 0.48 * s); }
export function pepper(b, x, y, z, s = 1, color = C.pepperR, ry = 0) {
  b.fadd(F.lathe([[0, 0.1], [0.3, 0], [0.47, 0.35], [0.5, 0.9], [0.4, 1.2], [0.1, 1.13]], 6), { pos: [x, y, z], rot: [0, ry, 0], scale: [0.95 * s, s, 0.95 * s], color, rough: 0.2, tone: 0.2 });
  b.fadd(F.cyl(0.05, 0.09, 0.36, 4), { pos: [x, y + 1.3 * s, z], rot: [0.3, ry, 0], scale: s, color: 0x35701f, rough: 0.7 });
}
export function eggplant(b, x, y, z, s = 1, ry = 0) { b.push([x, y + 0.5 * s, z], [0, ry, H - 0.1], s); b.put('aubergine', { pos: [0, -1.15, 0], scale: [0.48, 0.56, 0.48], seed: x + z }); b.pop(); }
export function carrot(b, x, y, z, s = 1, ry = 0) {
  b.push([x, y + 0.22 * s, z], [0, ry, H], s);
  b.fadd(F.cone(0.22, 2.2, 6), { color: C.carrot, rough: 0.6, tone: 0.18 });
  b.fadd(F.cone(0.2, 0.9, 4), { pos: [0, -1.4, 0], rot: [Math.PI, 0, 0], color: 0x4f9a2c, rough: 0.8, tone: 0.2 });
  b.pop();
}
/** a leaf folded along its midrib (both sides), 1 long, 0.55 wide, centred */
export function leaf(b, x, y, z, s = 1, ry = 0, tilt = 0.4, color = C.basil) { b.push([x, y, z], [tilt, ry, 0], s); b.put('leaf', { pos: [0, 0, -0.5], scale: [0.62, 1, 1], c: color, seed: x * 3.1 + z, vary: 0.4 }); b.pop(); }
export function basilPot(b, x, y, z, s = 1, seed = 1) { kit(b, 'basil', x, y, z, [0, seed * 1.9, 0], 0.385 * s); }

// ---------- pantry ----------
export function bottle(b, x, y, z, { h = 4, r = 0.5, color = C.glassG, s = 1 } = {}) {
  const R = color >> 16, G = (color >> 8) & 255, n = R > 140 && G > 110 ? 'oil' : R > G + 24 ? 'wine' : 'green', k = (r * 1.12) / 0.82;
  kit(b, n, x, y, z, [0, x * 3.1, 0], [k * s, h / 5.1 * s, k * s]);
}
/** the pepper mill: a turned wooden profile, a brass collar and a brass knob */
export function mill(b, x, y, z, s = 1, color = 0x8a4a26) { kit(b, 'mill', x, y, z, [0, x, 0], s, { c: color }); }
/** a tin: ribbed tinplate, a paper label with a pale badge */
export function can(b, x, y, z, { r = 0.75, h = 1.7, color = C.plasticR, s = 1 } = {}) {
  b.push([x, y, z], [0, 0.3, 0], s);
  b.fadd(F.lathe([[0, 0], [r, 0], [r, h * 0.08], [r * 0.95, h * 0.1], [r * 0.95, h * 0.9], [r, h * 0.92], [r, h], [0, h]], 8), { ...MET(0xd8dade, 1, 0.3, 0.12), pair: true });
  b.fadd(F.cyl(r * 0.985, r * 0.985, h * 0.72, 8, true), { pos: [0, h / 2, 0], color, rough: 0.6, tone: 0.16 });
  b.push([0, 0, 0], [0, Math.PI / 8, 0]);
  for (const sz of [-1, 1]) { const a = r * 0.985 * Math.cos(Math.PI / 8) + 0.012; poly(b, [[-r * 0.27, h * 0.5, sz * a], [0, h * 0.3, sz * a], [r * 0.27, h * 0.5, sz * a], [0, h * 0.7, sz * a]], { color: 0xf4e6c4, rough: 0.6, tone: 0.06, out: [0, h / 2, 0] }); }
  b.pop(); b.pop();
}
export function jar(b, x, y, z, { r = 0.7, h = 1.9, content = C.sauce, s = 1 } = {}) { kit(b, 'jar', x, y, z, [0, x, 0], [r / 1.04 * s, h * 1.12 / 3.26 * s, r / 1.04 * s], { c: content }); }
export function sack(b, x, y, z, { ry = 0, s = 1, color = 0xc2a070 } = {}) { kit(b, 'sack', x, y, z, [0, ry, 0], [0.82 * s, 0.82 * s, 0.7 * s], { k: ((color >> 8) & 255) > 180 ? 1.25 : 1 }); }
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
export function pot(b, x, y, z, { r = 2.2, h = 3, color = C.steel, lid = false, s = 1, inside = null } = {}) {
  const k = r / 2.26, metal = metalOf(color);
  b.push([x, y, z], [0, x * 0.7, 0], s); if (metal === STEEL) b.put('steelpot', { scale: [k, (h + 0.18) / 3.62, k], seed: x + z + r }); else b.put(r * s > 1.3 ? 'pot' : 'potS', { scale: [k, (h + 0.18) / 3.62, k], metal, seed: x + z + r });
  if (inside !== null) b.fadd(F.cyl(r * 0.96, r * 0.96, 0.05, 14), { pos: [0, h * 0.82, 0], color: inside, rough: 0.25, tone: 0.14 });
  if (lid) b.put(metal === STEEL ? 'steellid' : 'lid', { pos: [0, h + 0.2, 0], scale: k, metal: metal === STEEL ? undefined : metal, seed: x + z });
  b.pop();
}
export function saucepan(b, x, y, z, { r = 1.4, h = 1.5, color = C.steel, ry = 0, s = 1, inside = null } = {}) {
  b.push([x, y, z], [0, ry, 0], s); panFlat(b, r * 1.02, h, metalOf(color)); if (inside !== null) b.fadd(F.cyl(r * 0.93, r * 0.93, 0.05, 14), { pos: [0, h * 0.75, 0], color: inside, rough: 0.3, tone: 0.14 }); b.pop();
}
/** a frying pan. Copper (metal 1): hammered outside, tinned pale inside, a bright rim. Iron: black outside, a steel-grey bed, a warm rim */
export function fryingPan(b, x, y, z, { r = 1.9, ry = 0, color = C.iron, metal = 0.6, s = 1, tilt = 0, food = null } = {}) {
  b.push([x, y, z], [tilt, ry, 0], s); if (metal >= 0.95) panFlat(b, r * 1.04, 0.72, metalOf(color)); else b.put('skilletB', { rot: [0, H, 0], scale: r * 1.05 / 2.4, seed: r + x });
  if (food !== null) b.fadd(F.cyl(r * 0.76, r * 0.76, 0.1, 14), { pos: [0, 0.2, 0], color: food, rough: 0.5, tone: 0.16 }); b.pop();
}
export function bowl(b, x, y, z, { r = 2.1, h = 1.6, color = C.steel, metal = 1, rough = 0.2, s = 1 } = {}) {
  if (metal < 0.5) { kit(b, 'bowl', x, y, z, [0, x + z, 0], [r / 2.1 * s, h / 1.55 * s, r / 2.1 * s], { tint: shadeHex(color, 1.08) }); return; }
  const n = 20, M = MET(color, metal, Math.max(rough, 0.26));
  b.push([x, y, z], null, s);
  b.fadd(F.lathe([[0, 0], [r * 0.42, 0], [r * 0.62, h * 0.18], [r * 0.8, h * 0.44], [r * 0.93, h * 0.72], [r, h * 0.94]], n), M);
  b.fadd(F.lathe([[r, h * 0.92], [r * 1.05, h], [r * 0.95, h]], n), { ...M, color: shadeHex(color, 1.28), pair: true });
  b.fadd(F.lathe([[r * 0.95, h], [r * 0.9, h * 0.8], [r * 0.74, h * 0.46], [r * 0.52, h * 0.2], [r * 0.3, 0.14], [0, 0.14]], n), { ...M, color: shadeHex(color, 0.66) });
  b.pop();
}
export function plate(b, x, y, z, { r = 1.9, color = C.ceramic, s = 1 } = {}) { kit(b, 'plate', x, y, z, [0, x * 1.3 + z, 0], r / 2 * s, color === C.ceramic ? undefined : { tint: color }); }
export function plateStack(b, x, y, z, n = 6, r = 1.9, o = undefined) { const big = n >= 6; kit(b, big ? 'plates' : 'plates4', x, y, z, [0, x + z, 0], [r / 2, (0.17 * n + 0.2) / (big ? 2.2 : 1.12), r / 2], o); }
/** a ladle: brass stem with a hook, a hammered copper bowl. Hangs from its hook at the origin */
export function ladle(b, x, y, z, { ry = 0, rz = 0, s = 1, color = C.copper } = {}) { b.push([x, y + 0.1 * s, z], [0, ry, rz], s); b.put('ladle', { scale: 0.68, metal: metalOf(color), seed: x + z }); b.pop(); }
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
export function rollingPin(b, { len = 4.6, r = 0.42 } = {}) { b.put('rollingpin', { scale: [len / 4.6, r / 0.42, r / 0.42], seed: len }); }
export function cuttingBoard(b, x, y, z, { w = 5, d = 3.4, ry = 0, color = C.woodLight } = {}) {
  if (Math.min(w, d) > 2 && w < 8) { b.push([x, y, z], [0, ry, 0]); b.put('choppingboard', { scale: [w / 6.4, 0.78, d / 3.6], pos: [-w * 0.06, 0, 0], seed: x + z }); b.pop(); return; }
  b.push([x, y, z], [0, ry, 0]); b.fadd(F.tbox(w, 0.32, d, 0.03, 0.04), { pos: [0, 0.16, 0], color: shadeHex(color, 0.85), color2: color, rough: 0.6, tone: 0.14, jit: 0.03, mat: 'wood' }); b.pop();
}

// ---------- bakery, cheese, charcuterie ----------
export function baguette(b, x, y, z, { len = 6, ry = 0, s = 1 } = {}) {
  kit(b, 'baguette', x, y + 0.5 * s, z, [0, ry + H, 0], [0.7 * s, 0.7 * s, s * len / 7.6]);
}
export function loaf(b, x, y, z, { ry = 0, s = 1 } = {}) { kit(b, 'bread', x, y, z, [0, ry, 0], [0.74 * s, 0.82 * s, 0.58 * s]); }
export function cheeseWheel(b, x, y, z, { r = 2.2, h = 1.3, s = 1, cut = false } = {}) {
  if (!cut) { kit(b, 'cheesewheel', x, y, z, [0, x, 0], [r / 3 * s, h / 2 * s, r / 3 * s]); return; }
  b.push([x, y, z], [0, x, 0], s); b.put('cheesewheelcut', { rot: [0, Math.PI * 1.81, 0], scale: [r / 3, h / 2, r / 3], seed: r }); b.pop();
}
/** a wedge of pale, crumbly cheese with holes, a darker rind and a broken tip; tip towards +Z, sits on y = 0 */
export function cheeseWedge(b, { len = 1.5, w = 1.2, h = 0.85, seed = 1 } = {}) { b.put('cheese', { pos: [0, 0, len / 2], rot: [0, H, 0], scale: [len / 5, h / 3, w / 4.9], seed }); }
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
export function flourPile(b, x, y, z, s = 1, o = {}) {
  // a low heap of real facets, bitten at its edge, thinning out into dabs and a cloud of specks (never one flat white shape: that is a sheet of paper)
  let q = ((Math.abs(x * 97.3 + z * 57.1 + s * 13.7 + (o.seed || 0) * 31.9) * 1000) | 0) + 13; const R = () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return (q >>> 8) / 16777216; }; for (let i = 0; i < 4; i++) R();
  const W = o.w ?? 1.15 * s, D = o.d ?? 0.95 * s, H = o.h ?? 0.3 * s, m = Math.max(10, Math.min(16, Math.round(9 + 2 * Math.max(W, D)))), wob = Array.from({ length: m * 2 }, () => 0.82 + 0.34 * R()), TA = Math.PI * 2, T = [];
  const P = (k, r, h, f) => { const a = -(k + f) / m * TA, w = r > 0.9 ? wob[k % m] : 0.72 + 0.28 * wob[m + k % m]; return [x + Math.cos(a) * r * W * w, y + h, z + Math.sin(a) * r * D * w]; }, ap = [x + 0.12 * W * (R() - 0.5), y + H, z + 0.12 * D * (R() - 0.5)];
  for (let k = 0; k < m; k++) { const A = P(k, 1, 0, 0), B = P(k + 1, 1, 0, 0), d = P(k, 0.62, H * 0.42, 0.5), e = P(k + 1, 0.62, H * 0.42, 0.5), f = P(k, 0.27, H * 0.88, 0), g = P(k + 1, 0.27, H * 0.88, 0); T.push(A, B, d, B, e, d, d, e, g, d, g, f, f, g, ap); }
  b.fadd(F.tris(T), { color: 0xa07c68, color2: 0xf2e7d6, rough: 1, tone: 0.1, jit: 0.02 });          // (at its edge the tiles shine through)
  for (let i = 0, n = Math.round((o.n ?? 22) * (0.7 + 0.5 * Math.max(W, D))); i < n; i++) {
    const a = R() * TA, far = R() * R(), r = 0.98 + 0.95 * far, d = (0.035 + 0.075 * R()) * (1.25 - 0.7 * far) * Math.min(1.5, 0.5 + 0.5 * Math.max(W, D)), k = 4 + (R() * 2 | 0), X = x + Math.cos(a) * r * W, Z = z + Math.sin(a) * r * D, ph = R() * 6, Q = [], V = (j) => [X + Math.cos(ph - j / k * TA) * d * (0.7 + 0.6 * Math.abs(Math.sin(j * 5 + i))), y + 0.012, Z + Math.sin(ph - j / k * TA) * d * 1.2];
    for (let j = 1; j < k - 1; j++) Q.push(V(0), V(j), V(j + 1)); b.fadd(F.tris(Q), { color: 0xc9b09a, color2: 0xd8c4ae, rough: 1, tone: 0.16, pair: false });
  }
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
  for (const [x, z, s, t] of [[0.37, 0.14, 0.075, 0.6], [-0.22, 0.35, 0.055, 2.1]]) b.fadd(new THREE.OctahedronGeometry(1), { pos: [x, s * 0.6, z], rot: [0.5, t, 0.3], scale: [s, s * 0.75, s * 0.9], color: 0xf2b04e, color2: 0xffdc9c, rough: 0.6, tone: 0.2, pair: false, mat: 'skin' });          // (what broke off it: little lumps, not chips of paper)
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
