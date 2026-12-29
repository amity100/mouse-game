// WHAT LIES AND STANDS AT THE FOOT OF THE FURNITURE (art/targets/p4, p5: the corners of every picture are full of the kitchen's own things). Vegetables that came
// off the table, a pot put down where there was room, the end of a cheese on its slice of tree, flour by the sack. All of it hugs the counters, clear of where he runs.
import { rng } from './facet.js';

const PI = Math.PI;
/** flour on the tiles: a hundred specks, thick in the middle, thin at the edge */
export function flour(b, w, d, n, seed, { c = 0xf4e8d8, k: size = 1 } = {}) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = R() * PI * 2, q = Math.pow(R(), 0.72), x = Math.cos(a) * q * w, z = Math.sin(a) * q * d, s = size * (0.34 * (1 - q) + 0.07) * (0.6 + 0.9 * R()), m = 4 + ((R() * 3) | 0), ph = R() * 6, pts = [];
    for (let k = 0; k < m; k++) { const t = ph - k / m * PI * 2, r = s * (0.65 + 0.7 * R()); pts.push([x + Math.cos(t) * r * 1.3, 0.035 + 0.012 * (i % 3), z + Math.sin(t) * r]); }
    b.poly(pts, { c, r: 0.95, tone: 0.1, mat: 'plain', face: null, edges: 0 });
  }
}
const put = (b, n, x, y, z, s = 1, ry = 0, o = {}) => b.put(n, { pos: [x, y, z], rot: [o.rx || 0, ry, o.rz || 0], scale: s, leaves: o.fo, ...(o.metal ? { metal: o.metal } : {}), ...(n === 'leaf' ? { c: 0x3f8a2c, vary: 0.25 } : {}) });          // (the single leaf takes any colour: without one it is white)
/** The still lifes. Each in its own frame: z = 0 the counter's foot, +z into the room, x along it; never deeper than 2.7 */
export const STILL = {
  tomatoes(b, fo) { put(b, 'tomatoes', 0, 0, 1.25, 1.12, 0.6, { fo }); put(b, 'tomato', 2.7, 0, 1.75, 1.15, 2.1, { fo, rz: 0.5 }); put(b, 'leaf', -2.3, 0.05, 1.9, 1.5, 0.4, { fo }); put(b, 'leaf', -2.0, 0.09, 1.5, 1.25, 2.2, { fo }); },
  onions(b, fo) { put(b, 'onion', -1.5, 0, 1.2, 1.35, 0.7, { rz: 0.35 }); put(b, 'garlic', 0.7, 0, 1.55, 1.4, 1.9); put(b, 'onion', 2.6, 0, 0.95, 1.1, 2.6, { rz: -0.9 }); put(b, 'garlic', -3.3, 0, 1.0, 1.05, 3.1, { rz: 1.2 }); },
  cheese(b, fo) { put(b, 'slice', 0, 0, 1.35, [0.86, 0.7, 0.6], 0.25); put(b, 'cheese', -0.5, 0.62, 1.2, [0.92, 0.95, 0.72], 0.3); put(b, 'cheesebit', 1.9, 0.62, 1.8, 0.85, 1.1); put(b, 'crumbs', 1.2, 0.62, 2.05, 0.9, 0.3); put(b, 'cheesebit', 3.4, 0, 1.6, 0.6, 2.4); put(b, 'olives', -3.1, 0, 1.5, 1.0, 0.8, { fo }); },
  copper(b) { put(b, 'cutboard', 0, 0, 1.35, [0.9, 0.9, 0.62], 0.05); put(b, 'potS', -0.5, 0.5, 1.3, 1.0, 1.1); put(b, 'lid', 2.35, 0.95, 0.55, 0.72, 0, { rx: 1.25 }); put(b, 'olives', 2.7, 0, 2.0, 0.9, 1.7); },
  tureen(b, fo) { put(b, 'tureen', 0, 0, 1.35, 0.78, 0.6); put(b, 'garlic', 2.5, 0, 1.25, 1.25, 0.4); put(b, 'leaf', -2.3, 0.05, 1.8, 1.4, 1.2, { fo }); put(b, 'olives', 3.7, 0, 1.6, 0.85, 2.7); },
  oil(b, fo) { put(b, 'oil', -0.9, 0, 0.9, 1.15, 0.4); put(b, 'fiasco', 0.9, 0, 1.0, 1.0, 1.7); put(b, 'lemon', 2.6, 0, 1.5, 1.25, 0.9, { fo }); put(b, 'garlic', -2.8, 0, 1.4, 1.2, 2.4); },
  lemons(b, fo) { put(b, 'lemon', -1.2, 0, 1.3, 1.3, 0.3, { fo }); put(b, 'lemon', 1.0, 0, 0.95, 1.15, 2.0, { fo }); put(b, 'lemon', 2.9, 0, 1.8, 1.2, 4.0, { fo }); put(b, 'leaf', -3.0, 0.05, 1.7, 1.3, 0.9, { fo }); },
  flour(b, fo, sd) { put(b, 'sack', -1.6, 0, 1.45, [0.5, 0.52, 0.42], 0.3); b.push([1.0, 0, 1.7]); flour(b, 2.4, 0.85, 46, 31 + sd); b.pop(); put(b, 'ladle', 1.7, 0.18, 1.1, 0.7, 1.3, { rx: PI / 2 }); },
  veg(b, fo) { put(b, 'aubergine', -1.6, 0, 1.4, 1.1, 0.5, { fo }); put(b, 'tomato', 0.8, 0, 1.2, 1.15, 1.0, { fo }); put(b, 'garlic', 2.7, 0, 1.7, 1.25, 0.2); put(b, 'leaf', -3.6, 0.05, 1.5, 1.3, 2.0, { fo }); },
};
/** list: [what, x, z, turned (0: faces south / +z, PI: north, PI/2: east), mirrored] */
export function feet(b, fo, list) {
  list.forEach(([what, x, z, ry, m = 1], i) => { b.push([x, 0, z], [0, ry, 0], [m, 1, 1]); STILL[what](b, fo, i); b.pop(); });
}
