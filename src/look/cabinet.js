// THE FRONTS OF THE COUNTERS as an old trattoria has them (art/targets/p4, p5): drawers with brass knobs, ledged doors on iron straps, open bays with plates and
// copper, a towel on a brass rail. Everything is built in its own frame: x along the counter, y up, +z out into the room, z = 0 the plane of the boards' faces.
import { GEO } from './facet.js';

const DIM = { k: 0.62 };
const BRASS = { c: 0x6a4420, c2: 0xb08038, m: 0.95, r: 0.34, tone: 0.16, hue: 0.1, mat: 'copper' }, STRAP = { c: 0x2a2224, c2: 0x3a3034, m: 0.6, r: 0.5, tone: 0.2, mat: 'iron' };
const h1 = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/** a turned brass knob on a rose */
export function knob(b, x, y, z = 0.3, s = 1) { s *= 0.66; b.add(GEO.lathe([[0.27, 0], [0.24, 0.12], [0.2, 0.26], [0.38, 0.4], [0.42, 0.56], [0.27, 0.74], [0, 0.79]], 8), { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], scale: s, ...BRASS }); }
/** a cup handle, as on the wide drawers of a kitchen table */
export function cup(b, x, y, z = 0.3) { b.add(GEO.cyl(0.55, 0.62, 1.7, 6), { pos: [x, y, z + 0.1], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.8], ...BRASS }); }

/** a stack of drawers, w wide, from y0 to y1: each a raised field in a frame */
export function drawers(b, x, w, y0, y1, n, tl, k = 0) {
  const g = 0.34, hs = []; let sum = 0; for (let i = 0; i < n; i++) { const q = 1 + 0.32 * i; hs.push(q); sum += q; }           // (the deep ones below)
  let y = y1; for (let i = 0; i < n; i++) {
    const h = (y1 - y0) * hs[i] / sum, yc = y - h / 2, out = 0.09 * (h1(k + i, x) - 0.3); y -= h;
    b.add(GEO.cbox(w - g, h - g, 0.62, 0.14), { pos: [x, yc, 0 + out], ...tl(k + i) });
    b.add(GEO.cbox(w - 1.7, h - 1.45, 0.22, 0.09), { pos: [x, yc, 0.32 + out], ...tl(k + i + 1) });
    if (w > 6.4) { knob(b, x - w * 0.24, yc, 0.42 + out); knob(b, x + w * 0.24, yc, 0.42 + out); } else knob(b, x, yc, 0.42 + out, 1.08);
  }
}
/** a ledged door: upright boards, two ledges, iron straps on the hinge side (s: -1 left, 1 right), a brass knob on the other */
export function door(b, x, w, y0, y1, s, tl, k = 0) {
  const n = Math.max(2, Math.round(w / 1.9)), q = (w - 0.3) / n, h = y1 - y0 - 0.3, yc = (y0 + y1) / 2;
  for (let i = 0; i < n; i++) b.add(GEO.cbox(q - 0.1, h, 0.55, 0.1), { pos: [x - w / 2 + 0.15 + q * (i + 0.5), yc, 0.02 * (h1(i, x) - 0.5)], ...tl(k + i) });
  for (const f of [0.15, 0.83]) {
    const y = y0 + (y1 - y0) * f; b.add(GEO.cbox(w - 0.7, 1.25, 0.34, 0.1), { pos: [x, y, 0.4], ...tl(k + 2) });
    b.add(GEO.box(w * 0.46, 0.34, 0.12), { pos: [x + s * w * 0.25, y, 0.62], ...STRAP }); b.add(GEO.cyl(0.26, 0.26, 1.2, 6), { pos: [x + s * (w / 2 - 0.12), y, 0.45], ...STRAP });
  }
  knob(b, x - s * (w / 2 - 0.95), y0 + (y1 - y0) * 0.56, 0.3, 1.05);
}
/** an open bay: dark inside, two shelves; what stands in it (kind) */
export function bay(b, x, w, y0, y1, dp, tl, k = 0, kind = 0, near = false) {          // (near: the one beside which the film begins: its plates are thrown rounder)
  const inside = { c: 0x5c4236, c2: 0x7a5848, r: 0.9, tone: 0.16 }, ym = y0 + (y1 - y0) * 0.5;
  { const n = 4, bw = (w - 0.4) / n; for (let i = 0; i < n; i++) for (const [ya, yb] of [[y0, ym], [ym, y1]]) { const xa = x - w / 2 + 0.2 + i * bw + 0.03, xb = xa + bw - 0.06, z = -dp + 0.3 - 0.05 * h1(i, k); b.quad([xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], { ...inside, out: [x, (ya + yb) / 2, -dp - 5], tone: 0.2 }); } }      // (its back: upright boards - one great plane caught the light in a hard diagonal)
  for (const s of [-1, 1]) b.add(GEO.box(0.3, y1 - y0, dp - 0.3), { pos: [x + s * (w / 2 - 0.15), (y0 + y1) / 2, -dp / 2], ...inside });
  for (const y of [y0 + 0.3, ym]) { b.add(GEO.box(w - 0.5, 0.5, dp - 0.6), { pos: [x, y, -dp / 2 - 0.1], ...tl(k + 1) }); b.add(GEO.cbox(w - 0.3, 0.75, 0.4, 0.1), { pos: [x, y - 0.05, -0.05], ...tl(k + 2) }); }
  const zf = -dp * 0.5, lo = y0 + 0.55, hi = ym + 0.25, l = x - w * 0.24, r = x + w * 0.24, put = (n, X, y, z, s, ry = 0, o = {}) => b.put(n, { pos: [X, y, z], rot: [0, ry, 0], scale: s, ...o }), t = h1(x, k) * 6;
  if (kind === 0) { const P8 = near ? 'platesF' : 'plates'; put(P8, l, hi, zf, [1.0, 1.0, 1.0], t, DIM); put('plates4', r, hi, zf + 0.2, [0.92, 1.1, 0.92], t + 1, DIM); put(P8, l + 0.2, lo, zf, [1.08, 0.86, 1.08], t + 2, DIM); put('bowl', r, lo, zf + 0.3, 0.95, t, DIM); put('bowl', r, lo + 0.62, zf + 0.3, 0.95, t + 2, DIM); }
  else if (kind === 1) { put('potS', l, hi, zf, [0.86, 0.86, 0.86], t); put('plates4', r, hi, zf, [0.95, 1.2, 0.95], t, DIM); put('pot', l + 0.1, lo, zf - 0.1, [0.92, 0.94, 0.92], t + 2); put('potS', r + 0.2, lo, zf + 0.2, [0.72, 0.72, 0.72], t + 1); }
  else { put('crock', l - 0.5, hi, zf, [1.0, 1.0, 1.0], t); put('jar', l + 1.5, hi, zf + 0.3, [0.95, 1.05, 0.95], t); put('jar', r + 0.2, hi, zf - 0.2, [1.05, 1.15, 1.05], t + 3, { c: 0xb8762a }); put('plates', l, lo, zf, [1.05, 1.05, 1.05], t + 1, DIM); put('plates', r, lo, zf + 0.1, [0.95, 0.8, 0.95], t + 4, DIM); }
}
/** posts between the units, the rail under the top and the plinth. xs: the units' edges */
export function frame(b, xs, y0, y1, tl) {
  xs.forEach((x, i) => b.add(GEO.cbox(0.85, y1 - y0 + 1.1, 0.8, 0.16), { pos: [x, (y0 + y1) / 2 + 0.05, 0.12], ...tl(i + 1) }));
  for (let i = 0; i + 1 < xs.length; i++) b.add(GEO.box(xs[i + 1] - xs[i] - 0.8, 0.8, 0.5), { pos: [(xs[i] + xs[i + 1]) / 2, y1 + 0.32, 0.02], ...tl(i) });
}
/** the closed end of a counter: upright boards between two ledges, w wide; on it a brass rail with a towel, or hooks with a ladle and a pan (dress: 'towel' | 'towelred' | 'hooks') */
export function gable(b, w, y0, y1, tl, k = 0, dress = null) {
  const n = Math.round(w / 2.15), q = w / n, h = y1 - y0;
  for (let i = 0; i < n; i++) { const t = h1(i, k); b.add(GEO.cbox(q - 0.09, h - 0.12 * t, 0.6, 0.13), { pos: [-w / 2 + q * (i + 0.5), (y0 + y1) / 2 - 0.06 * t, 0.06 * (t - 0.5)], ...tl(k + i) }); }
  for (const y of [y0 + h * 0.13, y1 - h * 0.12]) { b.add(GEO.cbox(w - 0.5, 1.15, 0.36, 0.1), { pos: [0, y, 0.42], ...tl(k + 1) }); for (const s of [-1, 1]) b.add(GEO.ico(0.17, 0), { pos: [s * (w / 2 - 0.9), y, 0.62], ...STRAP }); }
  const Y = y1 - h * 0.12;
  if (dress === 'hooks') { b.add(GEO.box(w * 0.62, 0.3, 0.2), { pos: [0, Y, 0.68], ...STRAP }); for (const [x, kind, s] of [[-w * 0.22, 'ladle', 0.82], [w * 0.03, 'skimmer', 0.78], [w * 0.24, 'saucepan', 0.92]]) { b.add(GEO.box(0.16, 0.42, 0.5), { pos: [x, Y - 0.1, 0.95], ...STRAP }); b.put(kind, { pos: [x, Y - 0.2, kind === 'saucepan' ? 1.0 : 1.12], rot: [0, kind === 'saucepan' ? Math.PI : 0.3, 0], scale: s, seed: x }); } }
  else if (dress) { towelRail(b, 0, w * 0.5, Y - 0.1, 1.15); b.put(dress, { pos: [w * 0.06, Y + 0.12, 1.15], scale: 0.86, seed: k }); }
}
/** a brass rail for the towels */
export function towelRail(b, x, w, y, z = 0.9) { b.add(GEO.cyl(0.2, 0.2, w, 7), { pos: [x, y, z], rot: [0, 0, Math.PI / 2], ...BRASS }); for (const s of [-1, 1]) { b.add(GEO.ico(0.36, 0), { pos: [x + s * w / 2, y, z], ...BRASS }); b.add(GEO.box(0.3, 0.3, z), { pos: [x + s * (w / 2 - 0.5), y, z / 2], ...BRASS }); } }
