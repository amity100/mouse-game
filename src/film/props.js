// What the new scenes are played with: a waiter's silver tray, a pasta board, the day's tuna, flour in sacks. Low, faceted, painted like everything else.
import * as THREE from 'three';
import { F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { KINDS } from '../game/debris.js';
import { lerp, clamp } from '../engine/util.js';

const C = PR.C, TAU = Math.PI * 2, H2 = Math.PI / 2;
export const SILVER = { color: 0x6e7078, color2: 0xa2a4ac, metal: 1, rough: 0.3, tone: 0.22 };          // (old hotel silver: its light comes from the lamps it mirrors)

/** rings of points along z -> flat facets. rings: [{ z, x, y, rx, ry, ryb }] (ryb: the half below the middle), paint(a, u) -> colour; a: the angle (0 = up) */
export function loft(b, rings, seg, paint, o = {}) {
  const P = (r, a) => { const s = Math.sin(a), c = Math.cos(a); return [(r.x || 0) + s * r.rx, (r.y || 0) + c * (c >= 0 ? r.ry : r.ryb ?? r.ry), r.z]; }, by = new Map();
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * TAU, a1 = ((k + 1) / seg) * TAU, A = P(rings[i], a0), B = P(rings[i], a1), D = P(rings[i + 1], a0), E = P(rings[i + 1], a1), col = paint((a0 + a1) / 2, (i + 0.5) / (rings.length - 1), i, k);
    if (!by.has(col)) by.set(col, []); const T = by.get(col); if (rings[i].rx > 1e-3) T.push(A, B, D); if (rings[i + 1].rx > 1e-3) T.push(B, E, D);
  }
  for (const [col, T] of by) b.fadd(F.tris(T), { color: col, rough: 0.4, tone: 0.16, ...o });
}

/** a waiter's round silver tray, face up at y 0 (r: its radius) */
export const TRAY = { r: 2.45, y: 0.3 };
export function tray(b, r = TRAY.r) { b.put('salver', { scale: r / 2.45, seed: 4 }); }

/** a big pasta board, one end down on the floor (z 0), the other up on whatever it leans on (z len, y rise): floury, with a batten under it */
export function board(b, { w = 3.6, len = 8.6, rise = 2.6, seed = 1 } = {}) {
  const a = Math.asin(rise / len), run = len * Math.cos(a); b.push([0, 0, 0], [-a, 0, 0]);
  const n = 4, pw = w / n; for (let i = 0; i < n; i++) b.fadd(F.tbox(pw - 0.05, 0.34, len, 0.02), { pos: [-w / 2 + pw * (i + 0.5), 0.02, len / 2], color: [0x7d5733, 0x6f4b2a, 0x87603a, 0x765130][(i + seed) % 4], color2: 0x9a7348, rough: 0.9, tone: 0.16, jit: 0.03 });
  for (const z of [len * 0.18, len * 0.8]) b.fadd(F.box(w * 0.96, 0.3, 0.7), { pos: [0, -0.28, z], color: 0x8a5e30, rough: 0.9, tone: 0.1 });
  // the flour on it: a low heap of real facets where it was tipped out, thinning into dabs, a cloud of specks and the smear of the baker's hand
  let q = seed * 7919 + 13; const R = () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return (q >>> 8) / 16777216; }, top = 0.2;
  for (const [x, z, s] of [[-0.55, len * 0.36, 1.0], [0.85, len * 0.63, 0.72], [-0.95, len * 0.8, 0.5]]) {
    const m = 9, P = (k, r, h, o) => { const a = -(k + o) / m * TAU, w = 0.78 + 0.44 * Math.sin(k * 2.3 + z) * Math.sin(k * 1.1 + x * 3); return [x + Math.cos(a) * r * s * w, top + h * s, z + Math.sin(a) * r * s * w * 1.35]; }, T = [], c = [x + 0.08 * s, top + 0.3 * s, z - 0.1 * s];
    for (let k = 0; k < m; k++) { const A = P(k, 1.05, 0, 0), B = P(k + 1, 1.05, 0, 0), D = P(k, 0.52, 0.2 + 0.05 * Math.sin(k * 3.1), 0.5), E = P(k + 1, 0.52, 0.2 + 0.05 * Math.sin((k + 1) * 3.1), 0.5); T.push(A, B, D, B, E, D, D, E, c); }
    b.fadd(F.tris(T), { color: 0xd9c9b4, color2: 0xf1e6d6, rough: 1, tone: 0.16, jit: 0.02 });
    for (let i = 0; i < 26; i++) { const a = R() * TAU, r = s * (0.95 + 1.5 * R() * R()), d = (0.05 + 0.13 * R()) * (1.4 - Math.min(1, r / (2.4 * s))), n = 4 + (R() * 2 | 0), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r * 1.45, ph = R() * 6, Q = []; if (Math.abs(X) > w / 2 - 0.12 || Z < 0.2 || Z > len - 0.2) continue;
      const V = (k) => [X + Math.cos(ph - k / n * TAU) * d * (0.7 + 0.6 * Math.abs(Math.sin(k * 5 + i))), top + 0.012, Z + Math.sin(ph - k / n * TAU) * d * 1.3]; for (let k = 1; k < n - 1; k++) Q.push(V(0), V(k), V(k + 1)); b.fadd(F.tris(Q), { color: 0xe4d7c4, color2: 0xf1e6d6, rough: 1, tone: 0.1, pair: false }); }
  }
  b.pop(); return run;
}

/** a flour sack, full, lying on its belly (its neck along +z): the mill's plump sacks in a stack */
export function sackLying(b, x, y, z, { s = 1, ry = 0, color = 0xd9cfb4 } = {}) {
  b.push([x, y, z], [0, ry, 0], s);
  loft(b, [{ z: -3.1, rx: 0, ry: 0, y: 1.15 }, { z: -2.95, rx: 1.35, ry: 0.72, y: 1.15 }, { z: -1.9, rx: 2.0, ry: 1.1, ryb: 1.1, y: 1.12 }, { z: 0, rx: 2.15, ry: 1.22, ryb: 1.12, y: 1.12 }, { z: 1.8, rx: 1.95, ry: 1.12, ryb: 1.1, y: 1.12 }, { z: 2.75, rx: 1.1, ry: 0.72, ryb: 0.7, y: 1.2 }, { z: 3.05, rx: 0.42, ry: 0.36, y: 1.35 }, { z: 3.65, rx: 0.75, ry: 0.5, y: 1.55 }, { z: 3.7, rx: 0, ry: 0, y: 1.55 }],
    8, (a, u) => (u > 0.78 && u < 0.88 ? 0x9a6a34 : a > 1.7 && a < 4.6 ? 0xb8ac8c : color), { rough: 0.95, tone: 0.12, jit: 0.05 });
  // the mill's stencil: a red band and a wheat ear
  b.fadd(F.tris([[-1.25, 2.36, -0.9], [1.25, 2.36, 0.9], [1.25, 2.36, -0.9], [-1.25, 2.36, -0.9], [-1.25, 2.36, 0.9], [1.25, 2.36, 0.9]]), { color: 0xa8362a, rough: 0.95, tone: 0.1 });
  b.pop();
}

/** THE TUNA: as long as a man is tall, along x (its head at -x), its middle at the origin */
export const TUNA = { len: 21, ry: 2.7 };
export function tuna(b) {
  const R = [[-10.4, 0, 0, 0.1], [-10.2, 0.42, 0.5, 0.05], [-9.3, 1.0, 1.15, 0], [-7.8, 1.55, 1.95, 0], [-5.6, 1.95, 2.5, 0.02], [-3.0, 2.12, 2.72, 0.05], [-0.4, 2.0, 2.6, 0.05], [2.2, 1.65, 2.15, 0.05], [4.6, 1.12, 1.45, 0.05], [6.6, 0.58, 0.78, 0.05], [8.0, 0.3, 0.42, 0.05], [8.9, 0.34, 0.34, 0.05]];
  b.push([0, 0, 0], [0, H2, 0]);      // (the loft runs along z: turned onto x, head at -x)
  loft(b, R.map(([x, w, h, y]) => ({ z: x, rx: w, ry: h, ryb: h * 0.96, y })), 10, (a, u) => { const c = Math.cos(a); return c > 0.55 ? 0x1f3050 : c > 0.05 ? 0x3d5f86 : c > -0.45 ? 0x9db2c2 : 0xdfe3e2; }, { rough: 0.22, metal: 0.25, tone: 0.2 });
  // gill cover, mouth, eyes
  for (const s of [-1, 1]) {
    b.fadd(F.tris([[s * 1.62, 1.35, -7.0], [s * 2.02, 0.1, -6.5], [s * 1.6, -1.5, -7.0], [s * 1.62, 1.35, -7.0], [s * 1.6, -1.5, -7.0], [s * 1.5, 0, -7.6]].map((p, i, A) => (s > 0 ? p : A[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]))), { color: 0x54718e, rough: 0.25, metal: 0.25, tone: 0.1 });
    b.fadd(F.ico(0.52, 1), { pos: [s * 1.12, 0.55, -8.55], scale: [0.55, 1, 1], color: 0xf0e8c8, rough: 0.12, tone: 0.04 }); b.fadd(F.ico(0.32, 1), { pos: [s * 1.36, 0.55, -8.6], scale: [0.5, 1, 1], color: 0x0b0b10, rough: 0.06, tone: 0.02 }); b.fadd(F.ico(0.09, 0), { pos: [s * 1.5, 0.7, -8.68], color: 0xffffff, rough: 0.1, tone: 0 });
    // the long pectoral fin
    b.fadd(F.tris(s > 0 ? [[1.95, -0.3, -5.4], [2.5, -0.9, -1.2], [1.95, -1.0, -4.7]] : [[-1.95, -0.3, -5.4], [-1.95, -1.0, -4.7], [-2.5, -0.9, -1.2]]), { color: 0x24344e, rough: 0.4, tone: 0.1 });
    b.fadd(F.tris(s < 0 ? [[1.95, -0.3, -5.4], [2.5, -0.9, -1.2], [1.95, -1.0, -4.7]].map(([x, y, z]) => [-x + 0.06, y, z]) : [[-1.95, -0.3, -5.4], [-1.95, -1.0, -4.7], [-2.5, -0.9, -1.2]].map(([x, y, z]) => [-x - 0.06, y, z])), { color: 0x24344e, rough: 0.4, tone: 0.1 });
  }
  b.fadd(F.cone(0.62, 1.1, 5), { pos: [0, -0.42, -10.0], rot: [-H2 + 0.5, 0, 0], scale: [1, 1, 0.45], color: 0x7d2b2b, rough: 0.5, tone: 0.1 });
  const fin = (pts, col) => { const [A, B, D] = pts, w = 0.12; b.fadd(F.tris([[w, ...A], [w, ...B], [w, ...D], [-w, ...A], [-w, ...D], [-w, ...B]].map(([x, y, z]) => [x, y, z])), { color: col, rough: 0.4, tone: 0.12 }); };
  fin([[2.5, -2.8], [4.7, -0.7], [2.5, 0.2]], 0x24344e); fin([[2.35, 0.9], [4.9, 2.6], [2.1, 2.2]], 0xe2b52a); fin([[-2.0, 1.4], [-2.1, 2.6], [-4.3, 3.2]], 0xe2b52a);
  for (let i = 0; i < 5; i++) { const z = 3.4 + i * 0.95, h = lerp(1.75, 0.55, i / 4); fin([[h, z], [h + 0.62, z + 0.62], [h - 0.1, z + 0.5]], 0xf0c83a); fin([[-h, z], [-h + 0.1, z + 0.5], [-h - 0.62, z + 0.62]], 0xf0c83a); }
  fin([[0.05, 8.3], [4.1, 10.6], [0.05, 9.4]], 0x24344e); fin([[0.05, 8.3], [0.05, 9.4], [-4.1, 10.6]], 0x24344e);
  b.pop();
}

// ---- the same things as bodies that fall (debris.js)
const steel = { metal: 1, rough: 0.26, tone: 0.16 };
export const FILM_KINDS = {
  flourSack: { build: (b) => b.put('floursack', { pos: [0, -1.12, 0] }), box: [2.0, 1.1, 2.9], e: 0.03, mu: 0.9, m: 7, snd: 'thud' },
  silver: { build: (b) => { b.push([0, -0.28, 0]); tray(b); b.pop(); }, round: 'disc', r: 2.5, h: 0.5, e: 0.34, mu: 0.22, m: 1.6, snd: 'clang' },
  stockpot: { build: (b) => PR.pot(b, 0, -1.7, 0, { r: 1.75, h: 3.4, color: 0xb9bec6, seg: 14, ...steel }), round: 'disc', r: 1.8, h: 3.4, e: 0.3, mu: 0.3, m: 4, snd: 'clang' },
};
Object.assign(KINDS, FILM_KINDS);

/** a hanging rack of iron, as over every range: a frame with bars and hooks, hung on two chains (its top at y 0, the frame at -drop; long: its length along x) */
export function rack(b, { long = 8.6, wide = 2.0, drop = 4.2, load = [] } = {}) {
  const I = { color: 0x35302f, color2: 0x55504e, metal: 0.8, rough: 0.5, tone: 0.18 };
  for (const s of [-1, 1]) { b.fadd(F.cyl(0.13, 0.13, long, 6), { pos: [0, -drop, (s * wide) / 2], rot: [0, 0, H2], ...I }); b.fadd(F.box(0.22, 0.22, wide), { pos: [(s * long) / 2, -drop, 0], ...I }); }
  b.fadd(F.cyl(0.11, 0.11, long, 5), { pos: [0, -drop, 0], rot: [0, 0, H2], ...I });
  for (const l of load) { b.push([l.x, -drop - 0.15, l.z ?? 0], [0, l.ry ?? 0, 0], l.s ?? 1); b.fadd(F.torus(0.28, 0.06, 3, 6, Math.PI * 1.4), { pos: [0, -0.2, 0], ...I }); l.build(b); b.pop(); }
}
/** its chains: from the ceiling (y 0) down to the frame, one at each end */
export function chain(b, drop = 4.2, h = 0) { const n = Math.round((drop + h) / 0.62); for (let i = 0; i < n; i++) b.fadd(F.torus(0.2, 0.055, 3, 5), { pos: [0, h - 0.3 - i * 0.62, 0], rot: [0, (i % 2) * H2, 0], scale: [0.8, 1.35, 1], color: 0x4a4442, metal: 0.8, rough: 0.5, tone: 0.15 }); }
/** a pan as it hangs: by the end of its handle, face to the side (its hook at the origin) */
export const hung = {
  pan: (r = 1.6, col = C.copper) => (b) => { b.push([0, -(r + 2.9), 0], [0, 0, H2]); PR.fryingPan(b, 0, 0, 0, { r, color: col, metal: 1, rough: 0.3 }); b.pop(); },
  ladle: () => (b) => PR.ladle(b, 0, 0.1, 0, { s: 0.95 }),
  pot: (r = 1.2, col = C.copper) => (b) => { b.push([0, -(r + 2.7), 0], [0, 0, H2]); PR.saucepan(b, 0, 0, 0, { r, h: 1.4, color: col }); b.pop(); },
  garlic: () => (b) => { for (let i = 0; i < 5; i++) PR.garlic(b, 0.3 * Math.sin(i * 2.4), -0.7 - i * 0.72, 0.3 * Math.cos(i * 2.4), 0.95); },
};
