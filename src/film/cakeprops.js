// THE WEDDING CAKE, the trolley it stands on, a washtub, soap suds - and what is left of them all.
import * as THREE from 'three';
import { F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { KINDS } from '../game/debris.js';
import { lerp } from '../engine/util.js';

const C = PR.C, TAU = Math.PI * 2, H2 = Math.PI / 2;
export const CREAM = { color: 0xfff1dc, color2: 0xfffaf2, rough: 0.5, tone: 0.07, jit: 0.02 }, PINK = { color: 0xe58a96, color2: 0xf6b7bd, rough: 0.5, tone: 0.1 }, SPONGE = { color: 0xe0a850, color2: 0xf0c878, rough: 0.95, tone: 0.16, jit: 0.04 };
const BRASS = { color: C.brass ?? 0xb98a3a, metal: 1, rough: 0.3, tone: 0.2 }, WOOD = { color: 0x4a2c1c, color2: 0x6a4228, rough: 0.7, tone: 0.18, jit: 0.02 }, LINEN = { color: 0xf3ead9, color2: 0xfffaf0, rough: 0.9, tone: 0.08, mat: 'cloth' };

export function strawberry(b, x, y, z, k = 1, rx = 0, rz = 0) {
  b.push([x, y, z], [rx, x * 3 + z, rz], k);
  b.fadd(F.lathe([[0, -0.42], [0.2, -0.26], [0.34, 0.02], [0.33, 0.2], [0.18, 0.33], [0, 0.35]], 7), { color: 0xd21f28, color2: 0xf04a3a, rough: 0.35, tone: 0.16 });
  b.fadd(F.cone(0.3, 0.12, 5), { pos: [0, 0.36, 0], color: 0x3f8a34, rough: 0.7, tone: 0.2 });
  b.pop();
}

/** the four tiers (r: radius, h: height): each a mesh of its own, standing on its base */
export const TIERS = [{ r: 3.1, h: 2.3 }, { r: 2.4, h: 2.1 }, { r: 1.75, h: 1.9 }, { r: 1.15, h: 1.6 }];
export function tier(b, i, { r, h } = TIERS[i]) {
  const n = Math.max(9, Math.round(r * 5));
  b.fadd(F.cyl(r * 0.99, r, h, n), { pos: [0, h / 2, 0], ...CREAM });
  // piped beads round its foot, a pink ribbon, swags of cream hanging from the upper edge
  const nb = Math.round(r * 5.4); for (let k = 0; k < nb; k++) { const a = (k / nb) * TAU; b.fadd(F.ico(0.26, 0), { pos: [Math.cos(a) * r * 1.02, 0.2, Math.sin(a) * r * 1.02], rot: [0, a, 0], ...CREAM, tone: 0.12 }); }
  b.fadd(F.cyl(r * 1.012, r * 1.012, 0.34, n, true), { pos: [0, h * 0.33, 0], ...PINK });
  const ns = Math.max(6, Math.round(r * 3.2)); for (let k = 0; k < ns; k++) { const a = (k / ns) * TAU, w = (TAU * r) / ns; b.fadd(F.torus(w * 0.44, 0.1, 3, 5, Math.PI), { pos: [Math.cos(a) * r * 1.02, h * 0.95, Math.sin(a) * r * 1.02], rot: [0, H2 - a, Math.PI], ...CREAM, color: 0xfffdf6 }); b.fadd(F.ico(0.17, 0), { pos: [Math.cos(a + Math.PI / ns) * r * 1.04, h * 0.95, Math.sin(a + Math.PI / ns) * r * 1.04], color: 0xe2b54a, metal: 0.8, rough: 0.3, tone: 0.1 }); }
  // strawberries on the ledge that the next tier leaves free
  const up = TIERS[i + 1]?.r ?? 0; if (i < 3) { const rr = (r + up) / 2 + 0.05, m = Math.round(rr * 3.3); for (let k = 0; k < m; k++) { const a = (k / m) * TAU + i; strawberry(b, Math.cos(a) * rr, h + 0.32, Math.sin(a) * rr, 0.85, 0.3, 0.2 * Math.sin(k * 2)); } }
}
/** the two on top of it (his hat, her veil), arm in arm under a hoop of sugar roses. About 2.4 high */
export function couple(b) {
  b.fadd(F.cyl(0.8, 0.85, 0.16, 10), { pos: [0, 0.08, 0], ...CREAM });
  b.push([-0.3, 0.16, 0]); b.fadd(F.cyl(0.2, 0.26, 0.85, 6), { pos: [0, 0.42, 0], color: 0x15151c, rough: 0.6, tone: 0.1 }); b.fadd(F.tris([[-0.09, 0.8, 0.22], [0.09, 0.8, 0.22], [0, 0.5, 0.25]]), { color: 0xffffff, rough: 0.7 }); b.fadd(F.ico(0.2, 1), { pos: [0, 1.02, 0], color: 0xe8b48c, rough: 0.6, tone: 0.08 }); b.fadd(F.cyl(0.17, 0.17, 0.26, 6), { pos: [0, 1.27, 0], color: 0x15151c, rough: 0.5 }); b.fadd(F.cyl(0.27, 0.27, 0.05, 7), { pos: [0, 1.15, 0], color: 0x15151c, rough: 0.5 }); b.pop();
  b.push([0.32, 0.16, 0]); b.fadd(F.cone(0.46, 0.95, 8), { pos: [0, 0.46, 0], color: 0xffffff, color2: 0xf4eefc, rough: 0.7, tone: 0.06 }); b.fadd(F.ico(0.19, 1), { pos: [0, 0.98, 0], color: 0xedbd98, rough: 0.6, tone: 0.08 }); b.fadd(F.ico(0.21, 1), { pos: [0, 1.04, -0.06], color: 0x5a3018, rough: 0.7 }); b.fadd(F.cone(0.3, 0.8, 6), { pos: [0, 0.82, -0.16], rot: [-0.18, 0, 0], color: 0xffffff, rough: 0.8, tone: 0.04 }); b.pop();
  b.fadd(F.torus(0.95, 0.06, 4, 12, Math.PI), { pos: [0, 0.3, -0.05], color: 0xfffaf0, rough: 0.6 }); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.fadd(F.ico(0.15, 0), { pos: [Math.cos(a) * 0.95, 0.3 + Math.sin(a) * 0.95, 0], color: i % 2 ? 0xe04a62 : 0xf8c0c8, rough: 0.6, tone: 0.16 }); }
}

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
  // the cloth: white linen with a red hem, cut in scallops all round
  const side = (n, at, out) => { for (let i = 0; i < n; i++) { const [x0, z0] = at(i / n), [x1, z1] = at((i + 1) / n), o = 0.1 + 0.12 * (i % 2), y0 = top - 0.02, y1 = hem + 0.55, y2 = hem, xm = (x0 + x1) / 2 + out[0] * o, zm = (z0 + z1) / 2 + out[1] * o, dx = out[0] * 0.05, dz = out[1] * 0.05;
    const q = (A, B, Cc, D, o2) => b.fadd(F.tris([A, B, Cc, A, Cc, D, A, Cc, B, A, D, Cc]), { tone: 0.09, pair: false, ...o2 });
    q([x0 + dx, y0, z0 + dz], [x1 + dx, y0, z1 + dz], [x1 + dx, y1, z1 + dz], [x0 + dx, y1, z0 + dz], LINEN); b.fadd(F.tris([[x0 + dx, y1, z0 + dz], [x1 + dx, y1, z1 + dz], [xm, y2, zm], [x0 + dx, y1, z0 + dz], [xm, y2, zm], [x1 + dx, y1, z1 + dz]]), { color: 0xc22a30, color2: 0xd84038, rough: 0.9, tone: 0.12 }); } };
  const L2 = len / 2, D2 = depth / 2; side(9, (u) => [lerp(-L2, L2, u), D2], [0, 1]); side(9, (u) => [lerp(L2, -L2, u), -D2], [0, -1]); side(5, (u) => [L2, lerp(D2, -D2, u)], [1, 0]); side(5, (u) => [-L2, lerp(-D2, D2, u)], [-1, 0]);
  // the push bar at his end, a pile of little plates and the silver slice beside the cake
  for (const s of [-1, 1]) PR.beam(b, [-L2 + 0.4, top, s * 2.3], [-L2 - 0.7, bar, s * 2.3], 0.24, BRASS); b.fadd(F.cyl(0.24, 0.24, 5.2, 6), { pos: [-L2 - 0.7, bar, 0], rot: [H2, 0, 0], ...WOOD });
  for (let i = 0; i < 6; i++) PR.plate(b, -L2 + 1.75, top + 0.02 + i * 0.22, -1.2, { r: 1.05 }); b.fadd(F.tris([[-L2 + 1.2, top + 0.06, 1.0], [-L2 + 2.6, top + 0.06, 0.7], [-L2 + 2.6, top + 0.06, 1.5]]), { color: 0xd8dde4, metal: 1, rough: 0.2 }); b.fadd(F.box(1.2, 0.12, 0.2), { pos: [-L2 + 3.2, top + 0.1, 1.1], ...BRASS });
}

/** cake and cream, flat out over the tiles and up his shoulders. In the trolley's frame, the side it fell to at +z (hx, hz: his neck) */
export function wreck(b, hz) {
  const L = (x, y, z, r, sx = 1, sy = 0.7, sz = 1, s = 1) => b.fadd(F.rock(r, 1, s, 0.26), { pos: [x, y, z], rot: [0, x * 2.1, 0], scale: [sx, sy, sz], ...CREAM, tone: 0.09 });
  // over his back and round his neck
  L(0, 5.6, hz - 2.6, 2.6, 1.25, 0.75, 1, 1); L(-2.5, 5.0, hz - 1.9, 1.7, 1, 0.8, 1, 2); L(2.7, 4.9, hz - 1.7, 1.8, 1, 0.8, 1, 3); L(0.4, 3.4, hz - 0.2, 1.5, 1.4, 0.8, 0.8, 4); L(-4.2, 3.2, hz - 2.4, 1.3, 1, 1, 1, 5); L(4.4, 3.4, hz - 2.6, 1.4, 1, 1, 1, 6);
  // the heap on the tiles
  L(-4.4, 0.5, hz + 0.6, 2.3, 1.2, 0.55, 1, 7); L(4.7, 0.6, hz + 0.2, 2.5, 1.1, 0.6, 1.1, 8); L(1.6, 0.3, hz + 2.1, 1.4, 1.3, 0.4, 1, 9); L(-1.7, 0.25, hz + 2.6, 1.1, 1.2, 0.4, 1, 10); L(6.4, 0.3, hz + 2.4, 1.0, 1.4, 0.4, 1, 11); L(-6.6, 0.3, hz + 1.7, 1.2, 1.2, 0.4, 1, 12);
  // two of its tiers, broken: the sponge shows
  b.push([4.9, 1.3, hz + 1.3], [0.5, 0.6, -0.55]); b.fadd(F.cyl(2.35, 2.4, 1.7, 13), { ...CREAM }); b.fadd(F.cyl(2.2, 2.25, 0.3, 13), { pos: [0, 0.9, 0], ...SPONGE }); b.fadd(F.cyl(2.42, 2.42, 0.28, 13, true), { pos: [0, -0.2, 0], ...PINK }); b.pop();
  b.push([-4.9, 1.0, hz + 1.7], [-0.3, 0.2, 0.7]); b.fadd(F.cyl(1.7, 1.75, 1.5, 11), { ...CREAM }); b.fadd(F.cyl(1.6, 1.62, 0.3, 11), { pos: [0, 0.8, 0], ...SPONGE }); b.pop();
  for (const [x, y, z, s] of [[-2.9, 0.6, hz + 2.3, 0.9], [2.4, 0.5, hz + 3.0, 1.1], [6.9, 0.55, hz + 0.9, 0.8]]) b.fadd(F.rock(s, 0, x, 0.35), { pos: [x, y, z], rot: [x, z, 0], scale: [1.2, 0.8, 1], ...SPONGE });
  for (const [x, y, z] of [[-1.2, 0.5, hz + 3.5], [3.4, 0.45, hz + 3.3], [-3.6, 1.7, hz + 0.9], [5.6, 2.6, hz + 0.9], [0.9, 0.95, hz + 2.4], [-5.9, 0.7, hz + 2.8]]) strawberry(b, x, y, z, 1.05, 1.2, x);
}

/** THE HEAD IN THE CAKE, in the head bone's own frame (its eyes at +-0.82, 1.93; his toque inside the tier on top). lids: over his eyes; plug: over his mouth */
export const HEADCAKE = { top: 7.5, at: [0, 0, -0.9], tilt: -0.3 };
export function headCream(b) {
  const g = F.ico(1, 3), P = g.attributes.position, T = [], c = new THREE.Vector3(), pt = (i) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + 0.05 * Math.sin(x * 7 + 1) * Math.sin(y * 6) + 0.05 * Math.sin(z * 8 + y * 3); return [x * 2.72 * n, 1.7 + y * 2.75 * n, -0.2 + z * 2.75 * n]; };
  for (let i = 0; i < P.count; i += 3) {
    const A = pt(i), B = pt(i + 1), D = pt(i + 2); c.set((A[0] + B[0] + D[0]) / 3, (A[1] + B[1] + D[1]) / 3, (A[2] + B[2] + D[2]) / 3); if (c.y < -0.7 && c.z < 1.2) continue;
    if (c.z > 0.7 && Math.abs(Math.abs(c.x) - 0.88) < 0.8 && Math.abs(c.y - 2.0) < 0.72) continue; if (c.z > 0.8 && Math.abs(c.x) < 0.98 && c.y > -0.45 && c.y < 1.02) continue; T.push(A, B, D);
  }
  b.fadd(F.tris(T), { ...CREAM, tone: 0.08, pair: false });
  const L = (x, y, z, r, sx = 1, sy = 1, sz = 1, rz = 0, s = 1) => b.fadd(F.rock(r, 1, s + x, 0.18), { pos: [x, y, z], rot: [0, 0, rz], scale: [sx, sy, sz], ...CREAM, tone: 0.08 });
  // brows of cream, drawn together; a blob on his nose; cheeks; what drips off his chin and his moustache
  for (const s of [-1, 1]) { L(s * 1.05, 3.02, 1.95, 0.46, 1.7, 0.5, 0.7, s * 0.5, 2); L(s * 1.95, 1.15, 1.7, 0.62, 0.9, 1.1, 0.8, 0, 3); b.fadd(F.cone(0.26, 1.1, 5), { pos: [s * 1.7, -0.45, 1.55], rot: [Math.PI, 0, 0], ...CREAM }); }
  L(0, 1.28, 2.72, 0.5, 1, 0.8, 0.8, 0, 5); b.fadd(F.cone(0.24, 1.3, 5), { pos: [-0.5, -1.15, 1.95], rot: [Math.PI, 0, 0], ...CREAM }); b.fadd(F.cone(0.2, 0.9, 5), { pos: [0.75, -0.95, 1.85], rot: [Math.PI, 0, 0], ...CREAM });
  strawberry(b, 2.15, 2.5, 1.35, 1.0, 1.1, -0.6);
  // the tier he wears: his toque is inside it
  b.push([0, 3.55, -1.25], [HEADCAKE.tilt, 0, 0.07]); b.fadd(F.cyl(3.65, 3.72, 3.7, 17), { pos: [0, 1.85, 0], ...CREAM }); b.fadd(F.cyl(3.78, 3.78, 0.42, 17, true), { pos: [0, 1.4, 0], ...PINK });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; b.fadd(F.ico(0.36, 0), { pos: [Math.cos(a) * 3.7, 0.15, Math.sin(a) * 3.7], rot: [0, a, 0], ...CREAM, tone: 0.12 }); if (k % 2 && Math.sin(a) < 0.45) b.fadd(F.cone(0.26, 0.9 + 0.4 * Math.sin(k), 5), { pos: [Math.cos(a) * 3.3, -0.4, Math.sin(a) * 3.3], rot: [Math.PI, 0, 0], ...CREAM }); if (k % 4 === 0) strawberry(b, Math.cos(a) * 2.8, 4.05, Math.sin(a) * 2.8, 1.0, 0.3, 0.2); }
  b.pop();
}
export function headLid(b, s) { b.fadd(F.rock(0.66, 1, 3 + s, 0.14), { pos: [s * 0.84, 1.95, 1.95], scale: [1.05, 0.86, 0.6], ...CREAM, tone: 0.08 }); }
export function headPlug(b) { b.fadd(F.rock(0.95, 1, 7, 0.16), { pos: [0, 0.35, 1.95], scale: [1.15, 0.86, 0.62], ...CREAM, tone: 0.08 }); b.fadd(F.rock(0.5, 1, 2, 0.16), { pos: [-0.7, -0.1, 2.05], scale: [1, 0.8, 0.7], ...CREAM }); }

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
export function foamLump(b, x, y, z, r, s = 1) { b.fadd(F.rock(r, 1, s + x * 3 + z, 0.2), { pos: [x, y + r * 0.2, z], rot: [0, x * 2 + z, 0], scale: [1, 0.72, 1], ...FOAM }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x + z; b.fadd(F.ico(r * 0.42, 1), { pos: [x + Math.cos(a) * r * 0.75, y + r * 0.34, z + Math.sin(a) * r * 0.75], ...FOAM }); } }

Object.assign(KINDS, {
  cream: { build: (b) => { b.fadd(F.rock(0.62, 1, 2, 0.22), { scale: [1.15, 0.7, 1], ...CREAM }); }, round: 'ball', r: 0.42, e: 0.02, mu: 1.2, m: 0.3, light: true, small: true },
  creamBig: { build: (b) => { b.fadd(F.rock(1.25, 1, 4, 0.24), { scale: [1.1, 0.75, 1], ...CREAM }); b.fadd(F.rock(0.7, 0, 3, 0.3), { pos: [0.6, 0.5, 0.2], ...SPONGE }); }, round: 'ball', r: 0.85, e: 0.02, mu: 1.4, m: 0.9, light: true },
  sponge: { build: (b) => { b.fadd(F.tbox(1.7, 0.9, 1.3, 0.1, 0.1), { ...SPONGE }); b.fadd(F.tbox(1.74, 0.2, 1.34, 0.1, 0.02), { ...PINK }); b.fadd(F.tbox(1.8, 0.24, 1.4, 0.12, 0.04), { pos: [0, 0.52, 0], ...CREAM }); }, box: [0.85, 0.5, 0.65], e: 0.04, mu: 1.0, m: 0.6, light: true },
  strawberry: { build: (b) => strawberry(b, 0, 0, 0, 1.15), round: 'ball', r: 0.36, e: 0.35, mu: 0.45, m: 0.2, light: true, small: true },
});
