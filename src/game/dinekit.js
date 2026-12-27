// THE HALL'S THINGS (v71): what lies about a dining room in the middle of an evening service, at its real size (1 unit = 7 cm).
// As in the kitchen (lapkit.js), NOTHING HERE IS SET OUT FOR A GAME (the owner: "as if thrown or put down at random, like a real
// restaurant"): a lady's handbag set down by her chair, an old man's walking stick slid off the table's edge, the rolls a waiter
// dropped from his basket, a child's ball, an ice bucket knocked over in the panic. dining.js puts each where it has its reason.
// What the game asks of them is the kitchen's three words: what stands clearly taller than his jump -> round it; what lies low
// right across -> over it.
// Each builder works in the thing's own frame: x to his LEFT, z ahead, y up.
import { F } from '../world/facetprops.js';
import * as PR from '../world/props.js';

const C = PR.C, H2 = Math.PI / 2, TAU = Math.PI * 2;
const rnd = (n) => { const s = Math.sin(n * 91.17 + 13.7) * 43758.5453; return s - Math.floor(s); };
const GILT = { color: 0xd9a84a, metal: 0.9, rough: 0.3, tone: 0.2, pair: false };
const SILVER = { color: 0xc8ccd4, metal: 0.92, rough: 0.22, tone: 0.18, pair: false };

/** A LADY'S HANDBAG, set down on the tiles by her chair: a stiff little bag of burgundy leather standing on its base, the flap
 *  over its top with a gilt clasp, its handle up - and her silk scarf, tucked through the handle, trailing down on the floor */
export function handbag(b, x, z, { ry = 0, col = 0x6e1f2a, col2 = 0x93303c, scarf = 0xd8b45a } = {}) {
  b.push([x, 0, z], [0, ry, 0]);
  b.fadd(F.cbox(3.6, 2.5, 1.6, 0.42), { pos: [0, 1.27, 0], color: col, color2: col2, rough: 0.42, tone: 0.12 });      // the body
  b.fadd(F.cbox(3.9, 0.22, 1.9, 0.1), { pos: [0, 0.11, 0], color: 0x3a0e14, rough: 0.6, tone: 0.06 });                // its base
  b.fadd(F.tbox(3.72, 0.2, 1.72, 0.02, 0.02), { pos: [0, 2.55, 0], color: col2, rough: 0.36, tone: 0.1 });            // the flap: over the top ...
  b.fadd(F.tbox(3.62, 1.25, 0.14, 0.12, 0), { pos: [0, 1.98, 0.85], rot: [0.04, 0, 0], color: col2, rough: 0.36, tone: 0.1 });      // ... and down the front
  for (const sx of [-1, 1]) b.fadd(F.box(0.08, 1.2, 0.04), { pos: [sx * 1.72, 1.98, 0.93], color: 0x4a141c, rough: 0.6, tone: 0.04 });      // its stitched edges
  b.fadd(F.cbox(0.66, 0.42, 0.2, 0.07), { pos: [0, 1.46, 0.95], ...GILT });                                           // the clasp
  b.fadd(F.torus(1.05, 0.12, 4, 10, Math.PI), { pos: [0, 2.62, 0], color: col, rough: 0.48, tone: 0.1 });            // the handle
  for (const sx of [-1, 1]) b.fadd(F.cyl(0.17, 0.17, 0.2, 6), { pos: [sx * 1.05, 2.66, 0], ...GILT });               // ... and its rings
  // the scarf: through the handle, one end down the bag's side and out over the tiles in soft folds
  b.fadd(F.tbox(0.9, 0.16, 1.7, 0.2, 0.1), { pos: [0.5, 3.0, 0.1], rot: [0.2, 0.3, 0.5], color: scarf, color2: 0xeacb7a, rough: 0.7, tone: 0.14 });
  b.fadd(F.tbox(0.85, 2.2, 0.14, 0.12, 0), { pos: [1.95, 1.6, 0.2], rot: [0, 0.2, -0.16], color: scarf, color2: 0xeacb7a, rough: 0.7, tone: 0.14, jit: 0.04 });
  for (let i = 0; i < 4; i++) b.fadd(F.tbox(0.95, 0.12, 0.9, 0.1, 0.1), { pos: [2.4 + i * 0.55, 0.08 + 0.05 * (i % 2), 0.4 + i * 0.62], rot: [0.06 * (i % 2), 0.35 + i * 0.2, 0.08 * (1 - (i % 2))], color: i % 2 ? 0xeacb7a : scarf, rough: 0.7, tone: 0.12 });
  b.pop();
}

/** AN OLD MAN'S WALKING STICK, slid off the table's edge where he hooked it: polished chestnut, a crook handle, a rubber foot.
 *  It lies flat on the tiles along its own x (len long, crook at +x) - lower than a crumb of his jump */
export function cane(b, x, z, { ry = 0, len = 12.5 } = {}) {
  // (v71: a sturdy old man's stick of honey-coloured chestnut - thick enough, and light enough against the dark tiles, to be read from
  // a good way off as a thing lying across the way)
  const W = { color: 0xc08a48, color2: 0xe0b070, rough: 0.3, tone: 0.18 }, r = 0.4;      // (v73: stouter and paler still - a bar of light wood across the dark tiles)
  b.push([x, 0, z], [0, ry, 0]);
  b.fadd(F.cyl(r, r * 0.88, len, 7), { pos: [0, r, 0], rot: [0, 0, H2], ...W });                                       // the shaft
  b.fadd(F.torus(0.95, r, 5, 10, Math.PI * 1.15), { pos: [len / 2, r, -0.95], rot: [H2, 0, -0.2], ...W });            // the crook, flat on the floor
  b.fadd(F.cyl(r * 1.2, r * 1.2, 0.6, 7), { pos: [-len / 2 - 0.25, r * 1.1, 0], rot: [0, 0, H2], color: 0x161214, rough: 0.8, tone: 0.06 });      // the rubber foot
  b.fadd(F.cyl(r * 1.12, r * 1.12, 0.42, 7), { pos: [len / 2 - 0.45, r, 0], rot: [0, 0, H2], ...GILT });               // the silver-gilt collar
  b.fadd(F.cyl(1.1, 1.1, 0.02, 9), { pos: [0, 0.012, 0], scale: [len / 2.1, 1, 0.75], color: 0x140906, rough: 1, tone: 0 });      // (its shadow on the tiles)
  b.pop();
}

/** ROLLS off a waiter's bread basket: crusty little panini, a dusting of flour on their tops, crumbs about. pts: [x, z, turn] */
export function rolls(b, pts, { seed = 1 } = {}) {
  pts.forEach(([x, z, a = 0], i) => {
    const s = 0.92 + 0.16 * rnd(seed + i * 2.3);
    b.push([x, 0, z], [0, a, 0.05 * (rnd(i + seed) - 0.5)], s);
    b.fadd(F.rock(1, 1, seed * 3 + i * 1.9, 0.09), { pos: [0, 0.55, 0], scale: [1.05, 0.58, 0.78], color: C.crust, color2: C.bread, rough: 0.78, ao: 0.25, tone: 0.18, pair: false });
    b.fadd(F.rock(1, 0, seed + i * 3.7, 0.2), { pos: [0.05, 0.98, 0.02], scale: [0.7, 0.14, 0.42], color: 0xf2e6cc, rough: 0.95, tone: 0.08, pair: false });      // the flour on its top
    b.fadd(F.box(1.3, 0.06, 0.12), { pos: [0, 1.02, 0], rot: [0, 0.2, 0.06], color: 0xe9c98a, rough: 0.9, tone: 0.1 });      // the score across it
    b.pop();
    for (let k = 0; k < 4; k++) { const q = rnd(seed * 5 + i * 7 + k); b.fadd(F.ico(0.12 + 0.08 * q, 0), { pos: [x + Math.cos(q * 9) * (1.2 + q), 0.08, z + Math.sin(q * 9) * (1.1 + q)], color: C.crust, rough: 0.9, tone: 0.2 }); }
  });
}

/** A CHILD'S BALL that got away from the long table: soft rubber, blue with a white band and a yellow star, r ~1.5 (21 cm across) */
export function ball(b, x, z, { r = 1.5, spin = 0 } = {}) {
  b.push([x, r, z], [0.4, spin, 0.2]);
  b.fadd(F.ico(r, 2), { color: 0x1a4a94, color2: 0x2a66b8, rough: 0.55, tone: 0.16,      // (v73: blue - a red ball was lost on the hall's red tiles)
    paint: (px, py, pz, nx, ny, nz, c) => { const band = Math.abs(py) < r * 0.2, star = pz > r * 0.72 && Math.hypot(px, py) < r * 0.38; if (band) c.setRGB(0.62, 0.58, 0.52); else if (star) c.setRGB(0.80, 0.56, 0.10); return c; } });
  b.pop();
}

/** THE ICE BUCKET, gone over in the panic: the silver bucket on its side, its ice out across the tiles in a wet fan, the bottle
 *  rolled out of it; its iron stand down beside it. The bucket lies along x (mouth at +x) */
export function bucketDown(b, x, z, { ry = 0, seed = 3 } = {}) {
  b.push([x, 0, z], [0, ry, 0]);
  b.push([0, 1.52, 0], [0, 0, -H2 + 0.06]);
  b.fadd(F.lathe([[0, 0], [1.05, 0], [1.42, 2.4], [1.52, 2.5], [1.5, 2.62], [1.38, 2.5], [0.98, 0.2], [0, 0.2]], 12), { ...SILVER, color2: 0xe2e6ee });
  for (const sx of [-1, 1]) b.fadd(F.torus(0.42, 0.08, 3, 7, Math.PI), { pos: [sx * 1.4, 2.0, 0], rot: [0, sx * H2, 0], ...SILVER });      // the ring handles
  b.pop();
  b.fadd(F.cyl(3.2, 3.6, 0.04, 12), { pos: [3.4, 0.02, 0.2], scale: [1, 1, 0.75], color: 0x4a3a34, color2: 0x5a4a44, rough: 0.05, metal: 0.1, tone: 0.04 });      // the water: a glassy fan on the tiles
  for (let i = 0; i < 9; i++) { const q = rnd(seed + i * 1.7), a = (q - 0.5) * 1.6, d = 1.6 + 2.6 * rnd(seed * 2 + i); b.fadd(F.cbox(0.62, 0.5, 0.58, 0.12), { pos: [Math.cos(a) * d + 2.0, 0.26, Math.sin(a) * d * 1.2], rot: [q * 3, q * 5, q * 2], color: 0xdfeaf2, rough: 0.08, emit: 0.06, tone: 0.18 }); }      // ice
  // the bottle, rolled out of it (on its side, its neck towards the bucket)
  b.push([4.6, 0.62, -1.4], [0, 0.5, H2], 1);
  b.fadd(F.lathe([[0, -2.0], [0.6, -2.0], [0.62, 0.2], [0.24, 1.0], [0.21, 1.8], [0.27, 1.86], [0, 1.86]], 7), { color: 0x22301e, color2: 0x324430, rough: 0.12, tone: 0.2 });
  b.fadd(F.cyl(0.64, 0.64, 1.3, 7, true), { pos: [0, -0.9, 0], color: 0xece2c8, rough: 0.7, tone: 0.08 });
  b.fadd(F.cyl(0.24, 0.24, 0.5, 6), { pos: [0, 1.75, 0], ...GILT });
  b.pop();
  // the stand: its ring on the floor, two legs still on it, the third thrown off
  const IRON = { color: 0x2a282e, metal: 0.6, rough: 0.45, tone: 0.18, pair: false };
  b.fadd(F.torus(1.6, 0.13, 4, 12), { pos: [-2.6, 0.14, 1.9], rot: [H2, 0, 0.05], ...IRON });
  for (let i = 0; i < 2; i++) b.fadd(F.cyl(0.13, 0.13, 7.4, 4), { pos: [-2.6 - 1.4 + i * 2.6, 0.2, 1.9 - 3.6 - i * 0.4], rot: [H2, 0.15 - i * 0.4, 0], ...IRON });
  b.fadd(F.cyl(0.13, 0.13, 7.4, 4), { pos: [-6.2, 0.14, 0.4], rot: [H2, 1.2, 0], ...IRON });
  b.pop();
}
