// The prop shop: every pot, tomato, bottle and crate in the kitchen is sculpted here from primitives.
// Units: 1 unit = 7 cm (the mouse is ~1.6 units tall, a person ~25, a counter top is at 13).
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';

export const C = {
  steel: 0xd3d8dc, steelDark: 0x7e868c, copper: 0xbd7748, brass: 0xcaa24a, iron: 0x26262a, alu: 0xb9bdc1,
  tomato: 0xd4271c, basil: 0x3d8e2e, leaf: 0x62ad3b, lemon: 0xf3cf2c, garlic: 0xefe7d7, onion: 0xbb7430,
  carrot: 0xea7a1c, eggplant: 0x4b2454, pepperR: 0xcb2020, pepperY: 0xf1b41f, pepperG: 0x3f8a2b, olive: 0x4c5a22,
  cheese: 0xf7c331, rind: 0xdb9b2a, bread: 0xd6a565, crust: 0x9c6328, dough: 0xf2e4c4, flour: 0xfbf7ee,
  pasta: 0xf2d172, egg: 0xf4e3c9, salami: 0x8c2a22, fat: 0xf1d9c9, sauce: 0xb8200f,
  wood: 0xa26a37, woodDark: 0x5e3a1d, woodLight: 0xd2a56b, ceramic: 0xf5f0e7, glassG: 0x35541f, oil: 0xcfa726,
  wine: 0x3b0c17, paper: 0xf6f0e1, rubber: 0x1c1c1f, redCloth: 0xc8231f, white: 0xf3f0ea, cream: 0xe7d5b0,
  plasticR: 0x9a3226, plasticB: 0x3a5a78, plasticY: 0xc29a3a, plasticG: 0x4a6a3c, cardboard: 0xa9834f,
};

const lathes = new Map();
const lathe = (key, profile, seg = 16) => {
  const k = key + ':' + seg; let g = lathes.get(k);
  if (!g) { g = G.lathe(profile, seg); lathes.set(k, g); }
  return g;
};
const rnd = (seed) => { const s = Math.sin(seed * 91.17 + 13.7) * 43758.5453; return s - Math.floor(s); };

// ---------- vegetables & fruit ----------
export function tomato(b, x, y, z, s = 1, hi = false) {
  const ws = hi ? 16 : 10, hs = hi ? 12 : 7;
  b.add(G.sphere(0.5, ws, hs), { pos: [x, y + 0.42 * s, z], scale: [s, 0.84 * s, s], color: C.tomato, color2: 0xe2392a, rough: 0.22 });
  b.add(G.cyl(0.03, 0.05, 0.16, 5), { pos: [x, y + 0.86 * s, z], scale: s, color: 0x3c6b22, rough: 0.8 });
  b.add(G.cone(0.2, 0.06, 5), { pos: [x, y + 0.8 * s, z], scale: s, color: 0x3c7a25, rough: 0.8 });
}
export function lemon(b, x, y, z, s = 1, ry = 0) {
  b.add(G.sphere(0.42, 10, 8), { pos: [x, y + 0.4 * s, z], rot: [0, ry, 0], scale: [1.35 * s, 0.95 * s, 0.95 * s], color: C.lemon, rough: 0.45 });
}
export function garlic(b, x, y, z, s = 1) {
  b.add(G.sphere(0.36, 9, 7), { pos: [x, y + 0.3 * s, z], scale: [s, 0.85 * s, s], color: C.garlic, rough: 0.7, ao: 0.2 });
  b.add(G.cone(0.1, 0.34, 6), { pos: [x, y + 0.68 * s, z], scale: s, color: 0xd9cdb5, rough: 0.8 });
}
export function onion(b, x, y, z, s = 1) {
  b.add(G.sphere(0.5, 10, 8), { pos: [x, y + 0.46 * s, z], scale: [s, 0.92 * s, s], color: C.onion, color2: 0xd69a4c, rough: 0.35 });
  b.add(G.cone(0.1, 0.3, 6), { pos: [x, y + 1.0 * s, z], scale: s, color: 0xa88a52, rough: 0.8 });
}
export function pepper(b, x, y, z, s = 1, color = C.pepperR, ry = 0) {
  b.add(G.sphere(0.5, 10, 8), { pos: [x, y + 0.6 * s, z], rot: [0, ry, 0], scale: [0.95 * s, 1.25 * s, 0.95 * s], color, rough: 0.18 });
  b.add(G.cyl(0.06, 0.08, 0.35, 5), { pos: [x, y + 1.3 * s, z], rot: [0.3, ry, 0], scale: s, color: 0x35701f, rough: 0.7 });
}
export function eggplant(b, x, y, z, s = 1, ry = 0) {
  b.push([x, y + 0.5 * s, z], [0, ry, Math.PI / 2 - 0.1], s);
  b.add(G.capsule(0.48, 1.4, 10, 5), { color: C.eggplant, rough: 0.16 });
  b.add(G.cone(0.42, 0.5, 7), { pos: [0, 1.2, 0], color: 0x3f7a26, rough: 0.7 });
  b.pop();
}
export function carrot(b, x, y, z, s = 1, ry = 0) {
  b.push([x, y + 0.22 * s, z], [0, ry, Math.PI / 2], s);
  b.add(G.cone(0.22, 2.2, 8), { color: C.carrot, rough: 0.6 });
  b.add(G.cone(0.2, 0.9, 5), { pos: [0, -1.4, 0], rot: [Math.PI, 0, 0], color: 0x4f9a2c, rough: 0.8 });
  b.pop();
}
export function leaf(b, x, y, z, s = 1, ry = 0, tilt = 0.4, color = C.basil) {
  b.add(G.sphere(0.5, 7, 5), { pos: [x, y, z], rot: [tilt, ry, 0], scale: [0.55 * s, 0.07 * s, 1.0 * s], color, color2: C.leaf, rough: 0.55 });
}
export function basilPot(b, x, y, z, s = 1, seed = 1) {
  b.push([x, y, z], null, s);
  b.add(lathe('tpot', [[0, 0], [0.62, 0], [0.86, 1.2], [0.92, 1.2], [0.92, 1.34], [0.8, 1.34], [0.78, 1.25], [0, 1.2]], 12), { color: 0xb5562f, rough: 0.8, ao: 0.25 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + seed, r = 0.25 + rnd(i + seed) * 0.6, h = 1.4 + rnd(i * 3 + seed) * 1.3;
    leaf(b, Math.cos(a) * r, h, Math.sin(a) * r, 0.75 + rnd(i * 7) * 0.5, a, 0.3 + rnd(i) * 0.8, i % 3 ? C.basil : C.leaf);
  }
  b.pop();
}

// ---------- pantry ----------
export function bottle(b, x, y, z, { h = 4, r = 0.5, color = C.glassG, cap = 0x8a1c18, labelColor = C.paper, s = 1 } = {}) {
  const k = `btl${h},${r}`;
  b.push([x, y, z], null, s);
  b.add(lathe(k, [[0, 0], [r, 0], [r, h * 0.56], [r * 0.9, h * 0.66], [r * 0.34, h * 0.8], [r * 0.3, h * 0.98], [r * 0.36, h], [0, h]], 12), { color, rough: 0.08, metal: 0.0 });
  b.add(G.cyl(r * 1.02, r * 1.02, h * 0.26, 12, true), { pos: [0, h * 0.3, 0], color: labelColor, rough: 0.75 });
  b.add(G.cyl(r * 0.34, r * 0.34, h * 0.07, 8), { pos: [0, h * 1.0, 0], color: cap, rough: 0.4, metal: 0.4 });
  b.pop();
}
export function mill(b, x, y, z, s = 1, color = C.woodDark) {
  b.push([x, y, z], null, s);
  b.add(lathe('mill', [[0, 0], [0.42, 0], [0.42, 0.3], [0.28, 0.9], [0.36, 1.5], [0.3, 2.0], [0.4, 2.3], [0.34, 2.7], [0.16, 2.9], [0.2, 3.1], [0, 3.15]], 10), { color, rough: 0.3 });
  b.pop();
}
export function can(b, x, y, z, { r = 0.75, h = 1.7, color = C.plasticR, s = 1 } = {}) {
  b.add(G.cyl(r, r, h, 12), { pos: [x, y + h * s / 2, z], scale: s, color: C.alu, rough: 0.3, metal: 1 });
  b.add(G.cyl(r * 1.01, r * 1.01, h * 0.72, 12, true), { pos: [x, y + h * s / 2, z], scale: s, color, rough: 0.6 });
}
export function jar(b, x, y, z, { r = 0.7, h = 1.9, content = C.sauce, s = 1 } = {}) {
  b.add(G.cyl(r, r, h, 12), { pos: [x, y + h * s / 2, z], scale: s, color: content, rough: 0.1 });
  b.add(G.cyl(r * 0.94, r * 0.94, h * 0.2, 12), { pos: [x, y + h * s * 1.06, z], scale: s, color: C.brass, rough: 0.35, metal: 1 });
}
export function sack(b, x, y, z, { ry = 0, s = 1, color = 0xb89a6c } = {}) {
  b.push([x, y, z], [0, ry, 0], s);
  b.add(G.sphere(1, 12, 9), { pos: [0, 2.3, 0], scale: [2.3, 2.5, 1.5], color, rough: 0.9, ao: 0.35 });
  b.add(G.sphere(1, 8, 6), { pos: [0, 4.9, 0], scale: [1.5, 0.5, 1.0], color: 0xa98c5e, rough: 0.9 });
  b.add(G.torus(0.75, 0.12, 5, 10), { pos: [0, 4.55, 0], rot: [Math.PI / 2, 0, 0], color: 0x8b6b3d, rough: 0.9 });
  b.pop();
}
const shadeHex = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
export function crate(b, x, y, z, { w = 6, h = 4, d = 8, ry = 0, color = C.wood, slats = true, open = true } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  const t = 0.28;
  const dark = 0x6b4a2c;
  // rough-sawn slats: every board its own tone, darker towards its lower edge, a hair out of true, nailed at both ends
  const tones = color === C.wood ? [0x8f7452, 0x9c8260, 0x84694a, 0xa58a66] : [color, 0xa5825a, shadeHex(color, 0.88)];
  b.add(G.box(w, t, d), { pos: [0, t / 2, 0], color: dark, rough: 0.8 });
  const rows = slats ? Math.max(2, Math.round(h / 1.4)) : 1;
  const sh = slats ? (h / rows) * 0.78 : h;
  let n = 0;
  const board = (gw, gd, px, yy, pz) => {
    const j = rnd(n * 3.1 + w * 1.7 + d) - 0.5, tone = tones[Math.floor(rnd(n++ * 7.3 + w + h) * tones.length) % tones.length], alongX = gw > gd;
    b.add(G.box(gw, sh, gd), { pos: [px, yy + j * 0.05, pz], rot: alongX ? [0, 0, j * 0.016] : [j * 0.016, 0, 0], color: shadeHex(tone, 0.74), color2: tone, rough: 0.82 });
    for (const e of [-1, 1]) for (const dy of [-0.26, 0.26]) {
      const off = e * ((alongX ? gw : gd) / 2 - 0.3), out = Math.sign(alongX ? pz : px) * (t / 2 + 0.01);
      b.add(G.box(alongX ? 0.13 : 0.03, 0.13, alongX ? 0.03 : 0.13), { pos: [alongX ? off : px + out, yy + dy * sh, alongX ? pz + out : off], color: 0x2a2520, rough: 0.5, metal: 0.6 });
    }
  };
  for (let i = 0; i < rows; i++) {
    const yy = slats ? (i + 0.5) * (h / rows) : h / 2;
    board(w, t, 0, yy, d / 2 - t / 2);
    board(w, t, 0, yy, -d / 2 + t / 2);
    board(t, d - 2 * t, w / 2 - t / 2, yy, 0);
    board(t, d - 2 * t, -w / 2 + t / 2, yy, 0);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    b.add(G.box(0.5, h, 0.5), { pos: [sx * (w / 2 - 0.25), h / 2, sz * (d / 2 - 0.25)], color: dark, rough: 0.8 });
  if (!open) { const nb = Math.max(2, Math.round(d / 1.9)); for (let i = 0; i < nb; i++) b.add(G.box(w, t, d / nb * 0.94), { pos: [0, h - t / 2, -d / 2 + (i + 0.5) * d / nb], color: shadeHex(tones[(i * 3) % tones.length], 0.8), rough: 0.85, paint: (px, py, pz, nx, ny, nz, c) => { if (px * pz > 0) c.multiplyScalar(1.12); } }); }
  b.pop();
}
export function cardboardBox(b, x, y, z, { w = 5, h = 4, d = 5, ry = 0 } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.add(G.rbox(w, h, d, 0.12, 1), { pos: [0, h / 2, 0], color: C.cardboard, rough: 0.9, ao: 0.2 });
  b.add(G.box(w * 1.005, 0.06, 0.5), { pos: [0, h, 0], color: 0xd9c9a4, rough: 0.6 });
  b.pop();
}

// ---------- cookware ----------
export function pot(b, x, y, z, { r = 2.2, h = 3, color = C.steel, metal = 1, rough = 0.28, lid = false, s = 1, inside = null, seg = 18 } = {}) {
  b.push([x, y, z], null, s);
  const k = `pot${r},${h}`;
  b.add(lathe(k, [[0, 0], [r * 0.97, 0], [r, 0.12], [r, h], [r * 1.05, h + 0.06], [r * 1.05, h + 0.16], [r * 0.93, h + 0.16], [r * 0.93, 0.3], [0, 0.3]], seg), { color, rough, metal });
  for (const sx of [-1, 1]) {
    b.add(G.torus(0.5, 0.11, 6, 10, Math.PI), { pos: [sx * (r + 0.08), h * 0.78, 0], rot: [Math.PI / 2, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2], color: C.steel, rough: 0.3, metal: 1 });
  }
  if (inside !== null) b.add(G.cyl(r * 0.93, r * 0.93, 0.05, seg), { pos: [0, h * 0.82, 0], color: inside, rough: 0.25 });
  if (lid) {
    b.add(lathe(`lid${r}`, [[0, 0.45], [r * 0.5, 0.36], [r * 1.02, 0.08], [r * 1.05, 0], [0, 0]], seg), { pos: [0, h + 0.16, 0], color, rough, metal });
    b.add(G.sphere(0.28, 8, 6), { pos: [0, h + 0.8, 0], color: C.iron, rough: 0.5 });
  }
  b.pop();
}
export function saucepan(b, x, y, z, { r = 1.4, h = 1.5, color = C.steel, ry = 0, s = 1, inside = null } = {}) {
  b.push([x, y, z], [0, ry, 0], s);
  b.add(lathe(`sp${r},${h}`, [[0, 0], [r * 0.96, 0], [r, 0.1], [r, h], [r * 1.05, h + 0.1], [r * 0.93, h + 0.1], [r * 0.93, 0.24], [0, 0.24]], 14), { color, rough: 0.25, metal: 1 });
  b.add(G.capsule(0.16, 2.4, 8, 3), { pos: [r + 1.3, h * 0.82, 0], rot: [0, 0, Math.PI / 2 - 0.12], color: C.iron, rough: 0.5 });
  if (inside !== null) b.add(G.cyl(r * 0.93, r * 0.93, 0.05, 14), { pos: [0, h * 0.75, 0], color: inside, rough: 0.3 });
  b.pop();
}
export function fryingPan(b, x, y, z, { r = 1.9, ry = 0, color = C.iron, metal = 0.6, rough = 0.42, s = 1, tilt = 0, food = null } = {}) {
  b.push([x, y, z], [tilt, ry, 0], s);
  b.add(lathe(`fp${r}`, [[0, 0], [r * 0.8, 0], [r, 0.5], [r * 1.04, 0.58], [r * 0.98, 0.6], [r * 0.78, 0.14], [0, 0.14]], 18), { color, rough, metal });
  b.add(G.capsule(0.17, 2.6, 8, 3), { pos: [r + 1.45, 0.62, 0], rot: [0, 0, Math.PI / 2 - 0.1], color: 0x1b1b1e, rough: 0.55 });
  b.add(G.cyl(0.22, 0.22, 0.5, 8), { pos: [r + 0.2, 0.5, 0], rot: [0, 0, Math.PI / 2], color: C.steel, rough: 0.3, metal: 1 });
  if (food !== null) b.add(G.cyl(r * 0.76, r * 0.76, 0.1, 14), { pos: [0, 0.2, 0], color: food, rough: 0.5 });
  b.pop();
}
export function bowl(b, x, y, z, { r = 2.1, h = 1.6, color = C.steel, metal = 1, rough = 0.2, s = 1, seg = 18 } = {}) {
  b.push([x, y, z], null, s);
  b.add(lathe(`bowl${r},${h}`, [[0, 0], [r * 0.42, 0], [r * 0.74, h * 0.34], [r * 0.95, h * 0.78], [r, h], [r * 0.95, h], [r * 0.9, h * 0.8], [r * 0.68, h * 0.4], [r * 0.36, 0.14], [0, 0.14]], seg), { color, rough, metal });
  b.pop();
}
export function plate(b, x, y, z, { r = 1.9, color = C.ceramic, s = 1, rim = null } = {}) {
  b.push([x, y, z], null, s);
  b.add(lathe(`plate${r}`, [[0, 0], [r * 0.55, 0], [r * 0.62, 0.08], [r, 0.24], [r, 0.3], [r * 0.6, 0.16], [0, 0.14]], 18), { color, rough: 0.15 });
  if (rim !== null) b.add(G.torus(r * 0.9, 0.035, 4, 20), { pos: [0, 0.29, 0], rot: [Math.PI / 2, 0, 0], color: rim, rough: 0.3 });
  b.pop();
}
export function plateStack(b, x, y, z, n = 6, r = 1.9, color = C.ceramic) {
  for (let i = 0; i < n; i++) plate(b, x + (rnd(i + x) - 0.5) * 0.06, y + i * 0.17, z + (rnd(i * 3 + z) - 0.5) * 0.06, { r, color });
}
export function ladle(b, x, y, z, { ry = 0, rz = 0, s = 1, color = C.steel } = {}) {
  b.push([x, y, z], [0, ry, rz], s);
  b.add(G.capsule(0.09, 3.6, 6, 2), { pos: [0, -1.8, 0], color, rough: 0.25, metal: 1 });
  b.add(G.hemi(0.6, 10, 5), { pos: [0, -3.9, 0.3], rot: [Math.PI - 0.5, 0, 0], color, rough: 0.25, metal: 1 });
  b.add(G.torus(0.16, 0.05, 4, 8), { pos: [0, 0.1, 0], color, rough: 0.3, metal: 1 });
  b.pop();
}
export function whisk(b, x, y, z, { ry = 0, rz = 0, s = 1 } = {}) {
  b.push([x, y, z], [0, ry, rz], s);
  b.add(G.capsule(0.14, 1.6, 6, 2), { pos: [0, -0.8, 0], color: C.steel, rough: 0.3, metal: 1 });
  for (let i = 0; i < 4; i++) b.add(G.torus(0.42, 0.03, 4, 12), { pos: [0, -2.4, 0], rot: [0, i * Math.PI / 4, 0], scale: [1, 1.9, 1], color: C.steel, rough: 0.3, metal: 1 });
  b.pop();
}
export function knife(b, { len = 3.1, handle = 1.5, cleaver = false } = {}) {
  // lies along +X, blade edge down (-Y); origin at the junction of blade and handle
  const hgt = cleaver ? 1.5 : 0.62;
  const shape = new THREE.Shape();
  if (cleaver) { shape.moveTo(0, 0.2); shape.lineTo(len, 0.2); shape.lineTo(len, -hgt + 0.2); shape.lineTo(0.1, -hgt + 0.2); shape.lineTo(0, 0.2); }
  else { shape.moveTo(0, 0.14); shape.lineTo(len * 0.7, 0.12); shape.quadraticCurveTo(len * 0.95, 0.02, len, -0.3); shape.quadraticCurveTo(len * 0.6, -hgt + 0.1, 0, -hgt + 0.14); shape.lineTo(0, 0.14); }
  const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.03, bevelSegments: 1, steps: 1, curveSegments: 6 });
  blade.translate(0, 0, -0.035);
  b.add(blade, { color: 0xe6ebee, rough: 0.14, metal: 1 });
  b.add(G.rbox(handle, 0.42, 0.3, 0.1, 2), { pos: [-handle / 2 - 0.05, -0.05, 0], color: cleaver ? C.woodDark : 0x1d1d20, rough: 0.5 });
  b.add(G.box(0.14, 0.5, 0.34), { pos: [-0.02, -0.06, 0], color: C.steel, rough: 0.3, metal: 1 });
  for (const px of [-handle * 0.3, -handle * 0.72]) b.add(G.cyl(0.05, 0.05, 0.32, 6), { pos: [px, -0.05, 0], rot: [Math.PI / 2, 0, 0], color: C.brass, rough: 0.3, metal: 1 });
}
export function rollingPin(b, { len = 4.6, r = 0.42 } = {}) {
  // along X, centred
  b.add(G.cyl(r, r, len, 14), { rot: [0, 0, Math.PI / 2], color: C.woodLight, rough: 0.55 });
  for (const sx of [-1, 1]) {
    b.add(G.capsule(0.17, 0.75, 8, 3), { pos: [sx * (len / 2 + 0.55), 0, 0], rot: [0, 0, Math.PI / 2], color: C.wood, rough: 0.5 });
    b.add(G.cyl(r * 0.92, r, 0.12, 14), { pos: [sx * (len / 2 + 0.04), 0, 0], rot: [0, 0, Math.PI / 2], color: 0xc59a5e, rough: 0.6 });
  }
}
export function cuttingBoard(b, x, y, z, { w = 5, d = 3.4, ry = 0, color = C.woodLight } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.add(G.rbox(w, 0.32, d, 0.12, 2), { pos: [0, 0.16, 0], color, color2: 0xdcb47c, rough: 0.6 });
  b.pop();
}

// ---------- bakery, cheese, charcuterie ----------
export function baguette(b, x, y, z, { len = 6, ry = 0, s = 1 } = {}) {
  b.push([x, y + 0.5 * s, z], [0, ry, 0], s);
  b.add(G.capsule(0.5, len - 1, 14, 5), { rot: [0, 0, Math.PI / 2], scale: [1, 0.92, 0.85], color: C.bread, rough: 0.8, paint: (px, py, pz, nx, ny, nz, c) => { if (ny > 0.5 && Math.sin(py * 5.2 + px * 3.5) > 0.6) c.setRGB(0.93, 0.83, 0.62); else if (ny < -0.1) c.multiplyScalar(0.72); else if (ny > 0.8) c.multiplyScalar(0.9); } });
  for (let i = 0; i < 5; i++) b.add(G.capsule(0.07, 0.75, 6, 2), { pos: [(i - 2) * (len - 2) / 5, 0.44, 0], rot: [Math.PI / 2, 0.7, 0], color: 0xf2e2bc, rough: 0.85 });
  b.pop();
}
export function loaf(b, x, y, z, { ry = 0, s = 1 } = {}) {
  b.add(G.sphere(1, 12, 9), { pos: [x, y + 0.8 * s, z], rot: [0, ry, 0], scale: [1.7 * s, 0.95 * s, 1.1 * s], color: C.crust, color2: C.bread, rough: 0.75, ao: 0.2 });
}
export function cheeseWheel(b, x, y, z, { r = 2.2, h = 1.3, s = 1, cut = false } = {}) {
  const arc = cut ? Math.PI * 1.62 : Math.PI * 2;
  const g = new THREE.CylinderGeometry(r, r, h, 20, 1, false, 0, arc);
  b.add(g, { pos: [x, y + h * s / 2, z], scale: s, color: 0xa98a56, color2: 0xbc9c66, rough: 0.66 });
  if (cut) {
    b.add(G.cyl(r * 0.985, r * 0.985, h * 0.98, 20), { pos: [x, y + h * s / 2, z], scale: [s * 0.999, s, s * 0.999], color: 0xd9c58c, rough: 0.6 });
  }
}
// wedge of cheese with holes; tip towards +Z, sits on y=0. Returns via builder at origin.
export function cheeseWedge(b, { len = 1.5, w = 1.2, h = 0.85, holes = true } = {}) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, -len / 2); sh.lineTo(w / 2, -len / 2); sh.lineTo(0.04, len / 2); sh.lineTo(-0.04, len / 2); sh.lineTo(-w / 2, -len / 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, steps: 1 });
  g.rotateX(-Math.PI / 2); // extrude up (y)
  b.add(g, { color: C.cheese, color2: 0xffd75a, rough: 0.42, paint: (px, py, pz, nx, ny, nz, c) => { if (pz > len / 2 - 0.12 && Math.abs(nz) > 0.5) c.setRGB(0.72, 0.42, 0.05); } });
  if (holes) {
    const hs = [[-0.25, 0.55, -0.1, 0.16], [0.2, 0.3, -0.35, 0.13], [0.05, 0.62, 0.25, 0.11], [-0.1, 0.25, 0.3, 0.09], [0.3, 0.6, -0.5, 0.1]];
    for (const [hx, hy, hz, hr] of hs) {
      const side = hx > 0 ? 1 : -1;
      // dark dimples on the sloped faces
      const zz = -hz, half = (w / 2) * (1 - (zz + len / 2) / len);
      b.add(G.sphere(hr, 8, 6), { pos: [side * (half - 0.0), hy * h / 0.85, zz], scale: [0.45, 1, 1], color: 0xc98a12, rough: 0.6 });
    }
    b.add(G.sphere(0.13, 8, 6), { pos: [0.1, h + 0.04, -0.25], scale: [1, 0.3, 1], color: 0xc98a12, rough: 0.6 });
    b.add(G.sphere(0.09, 8, 6), { pos: [-0.18, h + 0.04, -0.4], scale: [1, 0.3, 1], color: 0xc98a12, rough: 0.6 });
  }
}
export function salami(b, x, y, z, { len = 4, ry = 0, s = 1 } = {}) {
  b.push([x, y + 0.5 * s, z], [0, ry, 0], s);
  b.add(G.capsule(0.5, len - 1, 10, 4), { rot: [0, 0, Math.PI / 2], color: C.salami, rough: 0.5, paint: (px, py, pz, nx, ny, nz, c) => { if (Math.sin(py * 17 + pz * 13) * Math.sin(px * 11) > 0.55) c.setRGB(0.86, 0.72, 0.66); } });
  b.pop();
}
export function egg(b, x, y, z, s = 1, color = C.egg) {
  b.add(G.sphere(0.3, 8, 7), { pos: [x, y + 0.36 * s, z], scale: [s, 1.25 * s, s], color, rough: 0.5 });
}
export function pastaNest(b, x, y, z, s = 1) {
  for (let i = 0; i < 4; i++) b.add(G.torus(0.55 - i * 0.1, 0.1, 5, 12), { pos: [x, y + 0.12 * s + i * 0.12 * s, z], rot: [Math.PI / 2, 0, i], scale: s, color: C.pasta, rough: 0.6 });
}
export function doughBall(b, x, y, z, s = 1) {
  b.add(G.sphere(0.9, 12, 9), { pos: [x, y + 0.6 * s, z], scale: [s, 0.72 * s, s], color: C.dough, rough: 0.75, ao: 0.15 });
}
export function flourPile(b, x, y, z, s = 1) {
  b.add(G.sphere(1, 10, 6), { pos: [x, y, z], scale: [1.3 * s, 0.32 * s, 1.1 * s], color: C.flour, rough: 0.95 });
}
// plate of pasta for the pass
export function pastaDish(b, x, y, z, s = 1, seed = 0) {
  plate(b, x, y, z, { s });
  for (let i = 0; i < 5; i++) b.add(G.torus(0.62 - i * 0.07, 0.13, 5, 12), { pos: [x + (rnd(i + seed) - 0.5) * 0.3 * s, y + (0.3 + i * 0.13) * s, z + (rnd(i * 5 + seed) - 0.5) * 0.3 * s], rot: [Math.PI / 2 + (rnd(i) - 0.5) * 0.5, 0, i * 1.3], scale: s, color: C.pasta, rough: 0.5 });
  b.add(G.sphere(0.5, 8, 6), { pos: [x, y + 0.92 * s, z], scale: [s, 0.35 * s, s], color: C.sauce, rough: 0.3 });
  leaf(b, x + 0.1 * s, y + 1.08 * s, z, 0.5 * s, seed, 0.2);
}
export function pizza(b, x, y, z, s = 1, seed = 0) {
  b.add(G.cyl(2.1, 2.1, 0.16, 20), { pos: [x, y + 0.08 * s, z], scale: s, color: C.woodLight, rough: 0.6 });
  b.add(G.torus(1.75, 0.2, 6, 20), { pos: [x, y + 0.28 * s, z], rot: [Math.PI / 2, 0, 0], scale: s, color: C.bread, rough: 0.7 });
  b.add(G.cyl(1.75, 1.75, 0.14, 20), { pos: [x, y + 0.24 * s, z], scale: s, color: 0xc92f17, rough: 0.45 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + seed, r = 0.4 + rnd(i + seed) * 1.0;
    b.add(G.sphere(0.34, 7, 5), { pos: [x + Math.cos(a) * r * s, y + 0.33 * s, z + Math.sin(a) * r * s], scale: [s, 0.25 * s, s], color: 0xf6efdc, rough: 0.35 });
  }
  for (let i = 0; i < 4; i++) leaf(b, x + Math.cos(i * 1.7 + seed) * 0.9 * s, y + 0.4 * s, z + Math.sin(i * 1.7 + seed) * 0.9 * s, 0.5 * s, i * 2.1, 0.1);
}

// ---------- furniture ----------
export function stool(b, x, y, z, { h = 8, r = 2.2, ry = 0, color = C.woodDark } = {}) {
  b.push([x, y, z], [0, ry, 0]);
  b.add(G.cyl(r, r * 0.96, 0.5, 18), { pos: [0, h - 0.25, 0], color: 0x7a6044, rough: 0.6, paint: (px, py, pz, nx, ny, nz, c) => { if (ny > 0.5 && px * px + pz * pz < 0.1) c.multiplyScalar(1.4); else if (ny < 0.5) c.multiplyScalar(0.8); } });      // seat worn pale in the middle
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, lx = Math.cos(a), lz = Math.sin(a);
    b.add(G.cyl(0.2, 0.24, h - 0.4, 8), { pos: [lx * r * 0.82, (h - 0.5) / 2, lz * r * 0.82], rot: [lz * 0.1, 0, -lx * 0.1], color, rough: 0.5 });
  }
  b.add(G.torus(r * 0.78, 0.1, 5, 16), { pos: [0, h * 0.35, 0], rot: [Math.PI / 2, 0, 0], color: C.steelDark, rough: 0.35, metal: 1 });
  b.pop();
}
export function trashBin(b, x, y, z, { r = 3, h = 9, color = 0x4d5560 } = {}) {
  b.add(lathe(`bin${r},${h}`, [[0, 0], [r * 0.82, 0], [r, h], [r * 1.06, h], [r * 1.06, h + 0.3], [r * 0.94, h + 0.3], [r * 0.78, 0.3], [0, 0.3]], 16), { pos: [x, y, z], color, rough: 0.5, ao: 0.3 });
}
export function mopBucket(b, x, y, z, ry = 0) {
  b.push([x, y, z], [0, ry, 0]);
  b.add(lathe('bucket', [[0, 0], [1.9, 0], [2.4, 4.2], [2.55, 4.2], [2.55, 4.5], [2.3, 4.5], [1.8, 0.3], [0, 0.3]], 14), { color: C.plasticY, rough: 0.45, ao: 0.25 });
  b.add(G.cyl(0.16, 0.16, 16, 8), { pos: [0.6, 8.5, 0.4], rot: [0.12, 0, -0.1], color: C.woodLight, rough: 0.6 });
  b.add(G.sphere(1, 10, 7), { pos: [0.2, 3.6, 0.2], scale: [1.6, 0.9, 1.6], color: 0xb9b5aa, rough: 0.95 });
  b.pop();
}

// stand-alone dynamic meshes ----------------------------------------------------
export function mesh(fn, ...args) {
  const b = new Builder(); fn(b, ...args); return b.mesh(VPBR);
}
// ---- things the chef throws (game/hazards.js): all centred on their own origin
export function potLid(b, { r = 1.5, color = C.steel } = {}) {
  // flat, knob up
  b.add(G.cyl(r, r * 1.04, 0.1, 22), { color, rough: 0.25, metal: 1 });
  b.add(G.sphere(r * 0.86, 18, 6), { pos: [0, 0.03, 0], scale: [1, 0.2, 1], color, rough: 0.22, metal: 1 });
  b.add(G.cyl(0.12, 0.16, 0.36, 8), { pos: [0, 0.42, 0], color: C.iron, rough: 0.5 }); b.add(G.sphere(0.3, 10, 8), { pos: [0, 0.68, 0], scale: [1, 0.7, 1], color: C.iron, rough: 0.45 });
}
export function colander(b, { r = 1.5, color = 0xd9dde0 } = {}) {
  // upside down, as it lands: a dome full of holes with a foot ring on top and two ears
  b.add(G.hemi(r, 18, 8), { color, rough: 0.3, metal: 1, paint: (px, py, pz, nx, ny, nz, c) => { if (py > r * 0.18 && py < r * 0.9 && Math.sin(Math.atan2(pz, px) * 14) * Math.sin(py * 9) > 0.45) c.setRGB(0.05, 0.05, 0.06); } });
  b.add(G.torus(r * 1.02, 0.09, 6, 22), { pos: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0], color, rough: 0.3, metal: 1 });
  b.add(G.torus(r * 0.42, 0.1, 6, 16), { pos: [0, r * 0.93, 0], rot: [Math.PI / 2, 0, 0], color, rough: 0.3, metal: 1 });
  for (const sx of [-1, 1]) b.add(G.torus(0.42, 0.09, 6, 10, Math.PI), { pos: [sx * (r + 0.05), 0.2, 0], rot: [Math.PI / 2, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2], color, rough: 0.3, metal: 1 });
}
