// What stands, lies and hangs in the rooms, put down from the kit (modelled in Blender: tools/kit, src/look/kit.js). Every call says where and how big, as ever: (builder, x, y, z, ...).
// The functions that used to draw lots (rd) still draw as many, so that the rest of a room is dressed exactly as it was.
import { GEO } from './facet.js';
import './kit.js';

const h1 = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, PI = Math.PI, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const JARC = [0x5f7f4a, 0xb8762a, 0xd8c8a8, 0xb5653a, 0x6a7f96, 0x8a3a2a, 0xc9a23a, 0x4a6a5a];
/** the middle of the room that is being dressed: what grows on its walls looks this way */
export const ROOM = { x: -12, z: -28, dir: null };
const steel = (o) => (o && o.c !== undefined && o.m && ((o.c >> 16) - (o.c & 255)) < 40 ? 0x9a9aa8 : undefined);

export function pot(b, x, y, z, r, h, o, lid = null) {
  const s = r / 2.12, m = steel(o), ry = h1(x, z) * 6.3; b.put(r < 1.75 ? 'potS' : 'pot', { pos: [x, y, z], rot: [0, ry, 0], scale: [s, h / 3.45, s], metal: m });
  if (lid ?? (h1(z, x, y) < 0.3 && r > 1.4)) b.put('lid', { pos: [x, y + h * 1.02, z], rot: [0, ry + 1, 0], scale: [s * 0.98, s * 0.95, s * 0.98], metal: m });
}
export function casserole(b, x, y, z, s = 1) { b.put('casserole', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: s }); }
export function jar(b, x, y, z, r, h, c, rd) { if (rd) { rd(); rd(); rd(); } const s = r / 1.02; b.put(h1(x, y, z) < 0.3 ? 'crock' : 'jar', { pos: [x, y, z], rot: [0, h1(z, x) * 6.3, 0], scale: [s, h / 2.75, s], c }); }
export const jr = (b, x, y, z, r, h, c) => jar(b, x, y, z, r, h, c);
export function plates(b, x, y, z, n, r = 2.1) { const big = n >= 5, s = r / 2; b.put(big ? 'plates' : 'plates4', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: [s, cl(n / (big ? 8 : 4), 0.8, 1.6) * 1.12, s] }); }
export const stack = (b, x, y, z, n, r = 2.1) => plates(b, x, y, z, n, r);
const HEAP = [[1, 0, 0], [2, 1.05, 0], [3, 2.1, 0], [4, 3.14, 0], [5, 4.19, 0], [6, 5.24, 0]];
export function basket(b, x, y, z, s = 1, c = 0xb81a14) {
  const what = (c >> 8 & 255) > 100 ? 'lemon' : 'tomatoS', k = what === 'lemon' ? 1.16 : 1.04; b.put('basket', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: s * 0.96 });
  for (const [i, a] of HEAP) { const q = a + h1(x, i), t = h1(i, z); b.put(what, { pos: [x + Math.cos(q) * 1.95 * s, y + (1.25 + t * 0.3) * s, z + Math.sin(q) * 1.95 * s], rot: [Math.sin(q) * 0.35, i * 1.7, -Math.cos(q) * 0.35], scale: s * k * (0.92 + 0.16 * t) }); }
  for (let i = 0; i < 3; i++) { const q = i * 2.1 + h1(z, x) * 6; b.put(what, { pos: [x + Math.cos(q) * 0.92 * s, y + 2.45 * s, z + Math.sin(q) * 0.92 * s], rot: [h1(i, x) - 0.5, i * 2.6, h1(i, z) - 0.5], scale: s * k * 0.98 }); }
}
/** an open crate w x h x d; fill: what lies in it (null: empty, or something stands on it) */
export function crate(b, x, y, z, w, h, d, ry = 0, fill = undefined, k = 1) {
  b.put('crate', { pos: [x, y, z], rot: [0, ry, 0], scale: [w / 6, h / 4, d / 5], k }); const q = h1(x, z, y); if (fill === undefined) fill = w < 5 ? null : ['lemon', 'onion', 'aubergine', 'tomatoS', 'loaf'][(q * 5) | 0]; if (!fill) return;
  const long = fill === 'loaf', s = Math.min(w, d) / (long ? 6.2 : 5.4), nx = long ? 1 : Math.max(2, Math.round(w / 2.1)), nz = long ? 3 : Math.max(2, Math.round(d / 2.1));
  b.push([x, y, z], [0, ry, 0]); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const t = h1(i + x, j + z); b.put(fill, { pos: [(i - (nx - 1) / 2) * (w - 1.6) / nx + (t - 0.5) * 0.4, h * 0.62 + t * 0.35 * s, (j - (nz - 1) / 2) * (d - 1.4) / nz], rot: [fill === 'aubergine' ? 1.5 : (t - 0.5) * 0.7, t * 6.3, fill === 'aubergine' ? 0 : (h1(j, i) - 0.5) * 0.7], scale: s * (fill === 'aubergine' ? 0.8 : 1) * (0.9 + 0.2 * t) }); } b.pop();
}
export function sack(b, x, y, z, s = 1, ry = 0, flour = false) { b.put('sack', { pos: [x, y, z], rot: [0, ry, 0.05 * Math.sin(x + z)], scale: [s * 0.96, s * (0.94 + 0.1 * h1(x, z)), s * 0.96], tint: flour ? 0xffffff : undefined, k: flour ? 1.3 : 1 }); }
export function barrel(b, x, y, z, s = 1) { b.put('barrel', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: s }); }
export function ladle(b, x, y, z) { b.put(h1(x, z) < 0.6 ? 'ladle' : 'skimmer', { pos: [x, y, z], rot: [0, h1(z, x) * 6.3, 0] }); }
export function braid(b, x, y, z, n = 7) { b.put('braid', { pos: [x, y, z], rot: [0.03 * Math.sin(x * 3), h1(x, z) * 6.3, 0.04 * Math.cos(z)], scale: cl(n / 8.2, 0.62, 1.1) }); }
export function chilli(b, x, y, z, n = 13) { b.put('chillies', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0.05 * Math.sin(z * 2)], scale: cl(n / 13, 0.66, 1.15) }); }
export function loaf(b, x, y, z, ry = 0) { b.put(h1(x, z) < 0.6 ? 'loaf' : 'bread', { pos: [x, y, z], rot: [0, ry, 0], scale: 0.84 }); }
/** a hanging pan: its hook at (x, y, z) */
export function pan(b, x, y, z, r, ry) { const t = h1(x, z); b.put('saucepan', { pos: [x, y, z], rot: [0.05 * Math.sin(z), ry + (t - 0.5) * 0.7, 0.1 * Math.sin(x * 3)], scale: r / 1.6, k: 0.9 + 0.25 * t }); }
/** the shade, bulb and stem of a pendant lamp: (x, y, z) is the bulb; the chain goes up to `top` */
export function shade(b, x, y, z, top, copper = true, s = 1) { b.put('lamp', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: 0.96 * s, metal: copper ? undefined : 0x4c4652 }); if (top > y + 3.4) b.add(GEO.cyl(0.09, 0.09, top - y - 3.4 * s, 5, true), { pos: [x, (top + y + 3.4 * s) / 2, z], c: 0x1c1a20, tone: 0, mat: 'iron' }); }
export const lamp = (b, x, y, z, copper) => shade(b, x, y, z, y + 12, copper);
/** a wall lantern on its bracket: the flame at (x, y, z), the wall 1.7 behind it (dx, dz: the way out from the wall) */
export function lantern(b, x, y, z, dx, dz, s = 1) { const ry = Math.atan2(dx, dz); b.push([x, y, z], [0, ry, 0], s); b.put('lantern', { rot: [0, 0.2, 0] }); b.put('bracket', { pos: [0, 3.15, 0.02], scale: [1, 1, 0.98] }); b.pop(); }
export function bottle(b, x, y, z, c, s = 1) { const r = c >> 16, g = c >> 8 & 255, t = h1(x, z); const n = r > 150 && g > 130 ? 'oil' : r > g + 30 ? 'wine' : t < 0.24 ? 'fiasco' : 'green'; b.put(n, { pos: [x, y, z], rot: [0, (t - 0.5) * 2.4 + (z > ROOM.z ? PI : 0), 0], scale: n === 'fiasco' ? s * 0.8 : s }); }
/** (x, y, z): the middle of the fruit */
export function tomato(b, f, x, y, z, r, seed = 1) { b.put('tomato', { pos: [x, y - r * 0.82, z], rot: [0.12 * Math.sin(seed), seed * 1.3, 0.1 * Math.cos(seed)], scale: r, leaves: f }); }
export function garlic(b, x, y, z, s, seed = 0) { b.put('garlic', { pos: [x, y, z], rot: [0.1, seed, 0.1], scale: s * 0.62 }); }
/** a leaf folded along its midrib. p = stalk end, yaw / pitch, len */
export function leaf(f, p, yaw, pitch, len, c = 0x3f8a2a, wide = 0.36, e = 0) { f.put('leaf', { pos: p, rot: [pitch, yaw, 0], scale: [len * wide / 0.36, len, len], c, vary: 0.3 }); }
const side = (x, z, sx, sz) => ROOM.dir ?? (sx < sz ? (ROOM.x > x ? PI / 2 : -PI / 2) : ROOM.z > z ? 0 : PI);
/** bougainvillea falling from (x, y, z): 2 sx by 2 sz wide, `drop` long; ps: how big the flowers are */
export function bougainvillea(f, x, y, z, n, sx, drop, sz, rd, glow = 0.3, ps = 1) {
  for (let i = 0; i < n; i++) { for (let k = 0; k < 5; k++) rd(); if (rd() < 0.14) { rd(); rd(); rd(); rd(); } else for (let k = 0; k < 5; k++) rd(); }
  const w = Math.max(sx, sz), a = side(x, z, sx, sz), s = cl(ps * 0.98, 0.9, 1.75), cols = Math.max(1, Math.round(w / (2.5 * s))), rows = Math.max(1, Math.round(drop / (10.5 * s))), th = cl(Math.min(sx, sz) / 1.1, 0.8, 1.5);
  f.push([x, y, z], [0, a, 0]); if (w > 2.4) f.put('bougaintop', { pos: [0, 0.3, 0], scale: [w / 4.0, s, s * th] });
  // bunches of different lengths side by side - some short, with a strand of leaves running on below - and leaves at both edges, so the wall and the night between them stay to be seen (art/targets/p1)
  const kind = y > 27 ? 'bougainS' : 'bougain', step = rows > 1 ? drop * 0.55 / (rows - 1) : 0, hs = cl(drop / rows / 10.5 / s, 0.75, 1.35);
  for (let i = 0; i < cols; i++) {
    const t = h1(x + i * 1.7, z), len = cols < 2 ? rows : i % 2 ? Math.max(1, rows - 1 - (t < 0.4 ? 1 : 0)) : Math.max(1, rows - (t < 0.45 ? 1 : 0)), u = cols > 1 ? i / (cols - 1) - 0.5 : (t - 0.5) * 0.5, px = u * 1.35 * (w - 1.6 * s);
    for (let r = 0; r < len; r++) { const q = h1(x + i, z + r); f.put(kind, { pos: [px * (1 - 0.1 * r), 0.6 - r * step - q * 1.2, (q - 0.4) * 0.8], rot: [0, (q - 0.5) * 0.5, (h1(i, x) - 0.5) * 0.25], scale: [s * (1 - 0.14 * r) * (q > 0.5 ? 1 : -1), s * hs, s * th * (1 - 0.1 * r)] }); }
    if (len < rows) f.put('vine', { pos: [px, 0.6 - len * step + 2.5 * s, -0.3], rot: [0, (t - 0.5) * 1.4, 0], scale: [1.15 * (t > 0.5 ? 1 : -1), cl((rows - len) * step / 8, 0.6, 1.4), 1.1] });
  }
  for (const e of [-1, 1]) { const t = h1(x + e * 3.1, z); if (w > 1.6 && t > 0.3) f.put('vine', { pos: [e * (w * 0.68 + 0.6 * s), 1.2, 0.1 + t * 0.4], rot: [0, e * 0.5, e * 0.05], scale: [1.1 * e, cl(drop * (0.3 + 0.4 * t) / 11, 0.5, 1.4), 1.1] }); }
  f.pop();
}
export function vine(f, x, y, z, n, sx, drop, sz, rd) {
  for (let i = 0; i < n * 7; i++) rd(); const w = Math.max(sx, sz), a = side(x, z, sx, sz), cols = cl(Math.round(w / 1.7), 1, 4), long = drop > 14 ? 2 : 1; f.push([x, y, z], [0, a, 0]);
  for (let i = 0; i < cols; i++) { const t = h1(x + i, z); for (let k = 0; k < (t > 0.35 ? long : 1); k++) f.put('vine', { pos: [cols > 1 ? (i / (cols - 1) - 0.5) * 2 * (w - 0.8) : 0, 0.5 - k * drop * 0.48 - t * 2, t * 0.6], rot: [0, (t - 0.5) * 1.6, (t - 0.5) * 0.2], scale: [1.1 * (t > 0.5 ? 1 : -1), cl(drop / long / 11, 0.55, 1.5), 1.1] }); } f.pop();
}
export function basilPot(b, f, x, y, z, s, rd) { for (let i = 0; i < 182; i++) rd(); b.put('basil', { pos: [x, y, z], rot: [0, h1(x, z) * 6.3, 0], scale: s, leaves: f }); }
/** a wedge lying with its point at (x, y, z), L long */
export function cheeseWedge(b, x, y, z, ry, L = 2.6, w = 2.0, h = 1.5) { b.put('cheese', { pos: [x, y, z], rot: [0, ry, 0], scale: [L / 5, h / 3, w / 4.9] }); }
/** a towel over the edge of a counter: the edge at (x, y, z), hanging out to (dx, dz) */
export function towel(b, x, y, z, dx, dz, kind = 'towel', s = 1) { b.put(kind, { pos: [x, y, z], rot: [0, Math.atan2(dx, dz), 0], scale: s }); }
