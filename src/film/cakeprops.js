// THE WEDDING CAKE, the trolley it stands on, a washtub, soap suds - and what is left of them all.
import * as THREE from 'three';
import { F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { KINDS } from '../game/debris.js';
import { lerp } from '../engine/util.js';

const C = PR.C, TAU = Math.PI * 2, H2 = Math.PI / 2;
export const CREAM = { color: 0xf0dccb, color2: 0xfff4e6, rough: 0.5, tone: 0.16, jit: 0.02 }, PINK = { color: 0xe58a96, color2: 0xf6b7bd, rough: 0.5, tone: 0.1 }, SPONGE = { color: 0xe0a850, color2: 0xf0c878, rough: 0.95, tone: 0.16, jit: 0.04 };
const BRASS = { color: C.brass ?? 0xb98a3a, metal: 1, rough: 0.3, tone: 0.2 }, WOOD = { color: 0x4a2c1c, color2: 0x6a4228, rough: 0.7, tone: 0.18, jit: 0.02 }, LINEN = { color: 0xf3ead9, color2: 0xfffaf0, rough: 0.9, tone: 0.08, mat: 'cloth' };

export function strawberry(b, x, y, z, k = 1, rx = 0, rz = 0) { b.put('strawberry', { pos: [x, y, z], rot: [rx, x * 3 + z, rz], scale: k }); }          // (it, the cake, the cream: sculpted in tools/kit/cake.py)

/** the four tiers (r: radius, h: height): each a mesh of its own, standing on its base */
export const TIERS = [{ r: 3.1, h: 2.3 }, { r: 2.4, h: 2.1 }, { r: 1.75, h: 1.9 }, { r: 1.15, h: 1.6 }];
export function tier(b, i) { b.put('cake' + i, { vary: 0 }); }
/** the two on top of it (his hat, her veil), arm in arm under a hoop of sugar roses. About 2.4 high */
export function couple(b) { b.put('sposi', { vary: 0 }); }

/** THE TROLLEY: its length along x (he pushes it from -x), brass posts, a shelf a hand above the tiles - and between the shelf and the top nothing at all: one looks right through it */
export const CART = { len: 12.6, depth: 6.6, shelf: [1.12, 1.52], top: 8.9, hem: 7.3, bar: 12.4, back: 8.2 };
export function trolley(b) {
  const { len, depth, shelf, top, hem, bar } = CART, hx = len / 2 - 0.45, hz = depth / 2 - 0.4;
  b.fadd(F.tbox(len, 0.42, depth, 0.04, 0.02), { pos: [0, top - 0.21, 0], ...LINEN });
  b.fadd(F.tbox(len - 0.5, shelf[1] - shelf[0], depth - 0.5, 0.02, 0.02), { pos: [0, (shelf[0] + shelf[1]) / 2, 0], ...WOOD });
  for (const s of [-1, 1]) { b.fadd(F.cyl(0.1, 0.1, len - 0.9, 5), { pos: [0, shelf[1] + 0.1, s * (hz + 0.1)], rot: [0, 0, H2], ...BRASS }); b.fadd(F.cyl(0.09, 0.09, len - 0.9, 5), { pos: [0, shelf[0] - 0.02, s * (hz + 0.1)], rot: [0, 0, H2], ...BRASS }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.fadd(F.cyl(0.2, 0.2, top - 0.9, 6), { pos: [sx * hx, (top + 0.7) / 2, sz * hz], ...BRASS }); b.fadd(F.ico(0.3, 1), { pos: [sx * hx, 1.3, sz * hz], ...BRASS });
    b.fadd(F.cyl(0.55, 0.55, 0.26, 9), { pos: [sx * hx, 0.55, sz * hz], rot: [H2, 0, 0], color: 0x1c1a1e, rough: 0.6, tone: 0.2 }); b.fadd(F.cyl(0.24, 0.24, 0.34, 6), { pos: [sx * hx, 0.55, sz * hz], rot: [H2, 0, 0], ...BRASS });
  }
  b.put('cartcloth', { pos: [0, top + 0.02, 0], vary: 0 });          // the cloth: white linen, a red hem in scallops all round
  const L2 = len / 2;
  // the push bar at his end, a pile of little plates and the silver slice beside the cake
  for (const s of [-1, 1]) PR.beam(b, [-L2 + 0.4, top, s * 2.3], [-L2 - 0.7, bar, s * 2.3], 0.24, BRASS); b.fadd(F.cyl(0.24, 0.24, 5.2, 6), { pos: [-L2 - 0.7, bar, 0], rot: [H2, 0, 0], ...WOOD });
  for (let i = 0; i < 6; i++) PR.plate(b, -L2 + 1.75, top + 0.02 + i * 0.22, -1.2, { r: 1.05 }); b.fadd(F.tris([[-L2 + 1.2, top + 0.06, 1.0], [-L2 + 2.6, top + 0.06, 0.7], [-L2 + 2.6, top + 0.06, 1.5]]), { color: 0xd8dde4, metal: 1, rough: 0.2 }); b.fadd(F.box(1.2, 0.12, 0.2), { pos: [-L2 + 3.2, top + 0.1, 1.1], ...BRASS });
}

/** cake and cream, flat out over the tiles and up his shoulders. In the trolley's frame, the side it fell to at +z (hz: his neck) */
export function wreck(b, hz) {
  b.put('creamshoulder', { vary: 0 });
  b.put('cakeruin', { pos: [5.7, 0.75, hz + 1.6], rot: [0.16, -0.75, -0.3] }); b.put('cakeruinS', { pos: [-5.3, 0.95, hz + 2.6], rot: [-0.35, 0.5, 0.85] });
  for (const [x, z, s, a] of [[-3.7, 1.9, 1.2, 0.4], [4.1, 2.9, 1.25, 2.1], [0.5, 3.0, 0.8, 4.0], [-7.0, 3.1, 0.85, 5.1], [7.6, 2.5, 0.9, 1.2]]) b.put('creamheap', { pos: [x, 0, hz + z], rot: [0, a, 0], scale: [s, s * 0.9, s] });
  for (const [x, y, z, a, s] of [[-2.9, 1.0, 2.7, 0.7, 1.0], [2.4, 0.95, 3.6, 2.2, 1.15], [7.9, 1.2, 2.6, 4.1, 0.85]]) b.put('cakebit', { pos: [x, y, hz + z], rot: [0.5 * Math.sin(a), a, 0.6 * Math.cos(a * 2)], scale: s });
  for (const [x, y, z] of [[-1.2, 0.42, 3.9], [3.4, 1.25, 3.5], [-3.6, 1.45, 1.7], [0.9, 0.95, 3.0], [-6.4, 0.95, 3.4], [5.0, 0.45, 4.7]]) strawberry(b, x, y, hz + z, 1.2, 1.2, x);
}

/** THE HEAD IN THE CAKE, in the head bone's own frame (its eyes at +-0.95, 2.4; his toque inside the tier on top; x, top, z: where the two of them come to stand). lids: over his eyes; plug: over his mouth */
export const HEADCAKE = { x: -1.1, top: 6.75, z: 3.0, tilt: 0.02 };
export function headCream(b) { b.put('creamhood', { vary: 0 }); b.put('cakehat', { pos: [0, 3.35, -0.15], rot: [-0.06, 0, 0.07], vary: 0 }); }
export function headLid(b, s) { b.put('creamlid', { pos: [s * 0.95, 2.55, 2.0], rot: [0, s * 0.3, s > 0 ? -0.15 : 2.9], vary: 0 }); }
export function headPlug(b) { b.put('creamplug', { pos: [0, 0.28, 2.0], vary: 0 }); }

/** a zinc washtub, standing on y 0: hoops, two handles */
export const TUB = { r: 3.0, h: 3.1 };
export function washtub(b) {
  const Z = { color: 0x9aa6b0, color2: 0xc4ced6, metal: 0.9, rough: 0.34, tone: 0.2 }, { r, h } = TUB;
  b.fadd(F.lathe([[0, 0.12], [r * 0.8, 0.1], [r * 0.82, 0], [r * 0.98, h], [r * 1.06, h + 0.06], [r * 1.04, h - 0.16], [r * 0.93, h - 0.1], [r * 0.78, 0.3], [0, 0.3]], 15), Z);
  for (const y of [0.55, 0.78]) b.fadd(F.torus(r * (0.82 + 0.16 * y) * 1.01, 0.09, 3, 15), { pos: [0, h * y, 0], rot: [H2, 0, 0], ...Z, color: 0x7f8b96 });
  for (const s of [-1, 1]) b.fadd(F.torus(0.55, 0.13, 4, 7, Math.PI), { pos: [s * r * 1.02, h * 0.78, 0], rot: [0.2, 0, -s * H2], ...Z, color: 0x6d7882 });
}
/** the suds heaped in it */
export function tubFoam(b) { for (const [x, z, r] of [[0, 0, 1.7], [1.4, 0.6, 1.1], [-1.3, 0.8, 1.2], [0.4, -1.4, 1.2], [-1.0, -1.1, 0.9], [1.5, -0.9, 0.8]]) foamLump(b, x, TUB.h - 0.15, z, r); }
export const FOAM = { color: 0xb9d2ee, color2: 0xffffff, rough: 0.28, tone: 0.1 };
export function foamLump(b, x, y, z, r, s = 1) { b.put('foam', { pos: [x, y, z], rot: [0, x * 2 + z + s, 0], scale: r / 0.62, seed: s + x * 3 + z }); }

Object.assign(KINDS, {
  cream: { build: (b) => b.put('dollop', { scale: 0.95, vary: 0 }), round: 'ball', r: 0.42, e: 0.02, mu: 1.2, m: 0.3, light: true, small: true },
  creamBig: { build: (b) => b.put('dollopB', { vary: 0 }), round: 'ball', r: 0.85, e: 0.02, mu: 1.4, m: 0.9, light: true },
  sponge: { build: (b) => b.put('cakebit', { pos: [0, -0.08, 0], scale: 0.88, vary: 0 }), box: [0.85, 0.5, 0.65], e: 0.04, mu: 1.0, m: 0.6, light: true },
  strawberry: { build: (b) => strawberry(b, 0, 0, 0, 1.15), round: 'ball', r: 0.36, e: 0.35, mu: 0.45, m: 0.2, light: true, small: true },
});
