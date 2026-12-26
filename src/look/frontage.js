// THE HOUSE ACROSS THE ALLEY, as the hall sees it through its open front door: the red house of the alley he is about to run into (src/look/alley.js has the whole street).
// Peach plaster with its bricks showing, stone at the foot, a plank door under a red-and-white awning with a lamp, windows with green shutters - one lit, geraniums on its sill -,
// wall lanterns, pipes, bougainvillea coming down from the roof, festoon bulbs strung over the wet setts, washing, and what stands along such a wall: a barrel, crates, a lemon tree.
import * as THREE from 'three';
import { GEO, rng, hash, oven } from './facet.js';
import { wall, shutter, potPlant, archLine, PESCA, TRAV, GREENS } from './alley.js';
import { plaster, stone, course, STONES, STONES_D } from './walls.js';
import { arch, inArch } from './room.js';
import { bougainvillea, lantern } from './things.js';

const PI = Math.PI, IR = { c: 0x26222a, m: 0.7, r: 0.5, tone: 0.1, mat: 'iron' };
/** b: the builder (double-sided); x: the door's axis; z0: the outer face of the hall's front wall; z: the house's face; place: whose light; rays: glows */
export function houseOpposite(b, { x, z0, z, place, rays, glowC }) {
  const F = wall('S', z), m = F.map, rd = rng(4407), U0 = x - 88, U1 = x + 88, H = 104, door = { uc: x + 27, hw: 6.4, sill: 0, vA: 20 };
  const WIN = [{ uc: x - 11, v0: 19, W: 12, H: 20, lit: true, th: 2.7, pots: 3 }, { uc: x + 27, v0: 59, W: 11, H: 19, lit: true, th: 1.8, pots: 2 }, { uc: x - 11, v0: 59, W: 11, H: 19, th: 2.8 }, { uc: x - 47, v0: 59, W: 11, H: 19, lit: true, th: 2.6, pots: 2 }, { uc: x - 47, v0: 19, W: 11, H: 20, th: 0.02 }, { uc: x + 66, v0: 19, W: 12, H: 20, lit: true, th: 2.5 }, { uc: x + 66, v0: 59, W: 11, H: 19, th: 0.02 }];
  const holes = WIN.map((w) => [w.uc - w.W / 2 - 0.8, w.v0 - 0.1, w.uc + w.W / 2 + 0.8, w.v0 + w.H + 1.2]), keep = (u, v, k = 0) => !inArch(u, v, door, k - 0.9);
  stone(b, F, U0, U1, 0, 11, { holes, keep, pal: STONES, seed: 46, fine: 12 });
  plaster(b, F, U0, U1, 11, H, { pal: PESCA, holes, keep, seed: 44, cell: 6.4, flake: 1, streaks: WIN.map((w) => ({ u: w.uc, w: w.W / 2 + 1, v: w.v0 - 2, len: 22 })), avoid: WIN.map((w) => [w.uc - w.W / 2 - 7, w.v0 - 6, w.uc + w.W / 2 + 7, w.v0 + w.H + 4]) });
  const cu = [...holes, [door.uc - door.hw - 1, -1, door.uc + door.hw + 1, door.vA + door.hw + 1]]; course(b, F, U0, U1, 11.5, 1.7, 1.5, { holes: cu, pal: STONES_D, seed: 3 }); course(b, F, U0, U1, 47.5, 1.6, 1.3, { holes: cu, seed: 8 });
  // the door: a ring of stone, planks, a step
  b.face = F.out(door.uc, door.vA); arch(b, m, door, { pal: STONES, ring: 2.8, depth: 2.2, proud: 0.7, n: 9, seed: 52 }); b.face = null;
  b.poly(archLine(door, 9).map((p) => m(p[0], p[1], -1.6)), { c: 0x2f5a44, c2: 0x3f7056, r: 0.7, tone: 0.12, mat: 'paint', face: F.out(door.uc, 10) }); for (let u = -4.8; u < 5; u += 2.4) F.box(b, door.uc + u, 12, -1.4, 0.16, 24, 0.2, { c: 0x1c3428, r: 0.8, tone: 0.05, mat: 'paint' }, 0.05);
  b.add(GEO.ico(0.5, 1), { pos: m(door.uc - 4.6, 10.5, -0.9), c: 0xd8a040, m: 0.9, r: 0.3 }); b.add(GEO.cbox(17, 1.2, 5, 0.3), { pos: m(door.uc, 0.6, 1.8), c: 0x94846e, r: 0.7, tone: 0.12, mat: 'stone' });
  // the windows
  for (const w of WIN) {
    const u0 = w.uc - w.W / 2, u1 = w.uc + w.W / 2, v1 = w.v0 + w.H, sur = TRAV[(rd() * 3) | 0], fb = 1.6, rv = 2.6;
    for (const [a0, b0, a1, b1] of [[u0 - fb, w.v0, u0, v1], [u1, w.v0, u1 + fb, v1], [u0 - fb, v1, u1 + fb, v1 + fb + 0.4]]) F.q(b, a0, b0, a1, b1, 0.65, { c: sur, r: 0.88, tone: 0.1, mat: 'stone' });
    const mid = m(w.uc, w.v0 + w.H / 2, -rv - 5), rc = { c: 0x6a5a50, r: 0.95, tone: 0.06, mat: 'plaster', face: mid }; b.quad(m(u0, w.v0, 0.6), m(u0, v1, 0.6), m(u0, v1, -rv), m(u0, w.v0, -rv), rc); b.quad(m(u1, w.v0, 0.6), m(u1, v1, 0.6), m(u1, v1, -rv), m(u1, w.v0, -rv), rc); b.quad(m(u0, v1, 0.6), m(u1, v1, 0.6), m(u1, v1, -rv), m(u0, v1, -rv), rc);
    const g = w.lit ? { c: 0xffb45a, e: 1.25, r: 0.3, tone: 0.18, mat: 'plain' } : { c: 0x1e2236, m: 0.4, r: 0.12, tone: 0.14, mat: 'plain' }; F.q(b, u0, w.v0, u1, w.v0 + w.H * 0.45, -rv, g); F.q(b, u0, w.v0 + w.H * 0.45, u1, v1, -rv, w.lit ? { ...g, c: 0xffd08a, e: 1.6 } : g); if (w.lit) oven(place, 'swin', m(w.uc, w.v0 + w.H / 2, 1.4), w.W * w.H / 300, { r: 4, d: [0, 0, -1, 0] });
    for (const du of [-w.W / 2 + 0.5, 0, w.W / 2 - 0.5]) F.box(b, w.uc + du, w.v0 + w.H / 2, -rv + 0.5, du ? 1 : 0.8, w.H, 0.7, { c: 0x3a2a20, r: 0.7, tone: 0.1, mat: 'wood' }, 0.1); for (const dv of [0.5, w.H * 0.45, w.H - 0.5]) F.box(b, w.uc, w.v0 + dv, -rv + 0.5, w.W, 0.7, 0.7, { c: 0x3a2a20, r: 0.7, tone: 0.1, mat: 'wood' }, 0.1);
    const col = GREENS[(rd() * GREENS.length) | 0]; for (const s of [1, -1]) shutter(b, F, s > 0 ? u0 - 0.2 : u1 + 0.2, s, w.v0, w.W / 2 + 0.15, w.H, w.th * (s > 0 ? 1 : 0.96), w.th < 0.1 ? -0.3 : 0.7, col);
    F.box(b, w.uc, w.v0 - 0.8, 1.6, w.W + 5, 1.5, 4, { c: TRAV[(rd() * 3) | 0], r: 0.86, tone: 0.12, mat: 'stone' }); for (let i = 0; i < (w.pots || 0); i++) potPlant(b, b, m(w.uc - w.W / 2 + (i + 0.5) * w.W / w.pots, w.v0, 2.2), 1.05, rd, i % 2 ? 'green' : 'red');
  }
  // the awning over the door on its iron arms, a lamp under it
  { const a0 = door.uc - 14, a1 = door.uc + 14, n = 11, v = 45, dr = 8.5, d = 13; for (let i = 0; i < n; i++) { const ua = a0 + i * (a1 - a0) / n, ub = ua + (a1 - a0) / n, c = i % 2 ? 0xe4d8c4 : 0xb42428, o = { c, r: 0.85, tone: 0.07, mat: 'cloth' }; b.quad(m(ua, v, 0.6), m(ub, v, 0.6), m(ub, v - dr, d), m(ua, v - dr, d), { ...o, split: 0.06, face: m((ua + ub) / 2, v + 40, d) }); b.quad(m(ua, v - dr, d), m(ub, v - dr, d), m(ub, v - dr - 2.2, d + 0.1), m(ua, v - dr - 2.2, d + 0.1), { ...o, face: F.out((ua + ub) / 2, v - dr) }); b.tri(m(ua, v - dr - 2.2, d + 0.1), m(ub, v - dr - 2.2, d + 0.1), m((ua + ub) / 2, v - dr - 3.4, d + 0.12), { ...o, face: F.out((ua + ub) / 2, v - dr) }); }
    for (const u of [a0 + 0.6, a1 - 0.6]) b.add(GEO.cyl(0.25, 0.25, Math.hypot(d, 6), 4), { pos: m(u, v - dr - 3, d / 2), rot: [Math.atan2(d, 6), 0, 0], ...IR });
    const L = m(door.uc, 33, 6); b.put('lamp', { pos: L, scale: 0.9 }); b.add(GEO.cyl(0.08, 0.08, 8, 3), { pos: [L[0], L[1] + 6, L[2]], ...IR }); oven(place, 'street', [L[0], L[1] - 0.8, L[2]], 0.9, { r: 1.2 }); rays.glow(L, 12, glowC, 0.3); }
  // lanterns, pipes, bougainvillea
  for (const [u, v, k] of [[x + 9, 33, 1], [x - 30, 34, 1], [x + 50, 34, 0.9]]) { const q = m(u, v, 3.0); lantern(b, q[0], q[1], q[2], 0, -1, 1.35); oven(place, 'street', q, k, { r: 1.2 }); rays.glow(q, 15, glowC, 0.26); }
  for (const [u, c, r, me] of [[x + 44, 0xb86a3e, 0.8, 0.85], [x + 47.2, 0x7c7e88, 1.25, 0.75], [x - 26, 0xc8a030, 0.7, 0], [x - 67, 0x7c7e88, 1.25, 0.75]]) { b.add(GEO.cyl(r, r, H, 7), { pos: m(u, H / 2, 1.8), c, m: me, r: 0.42, tone: 0.12, mat: me > 0.8 ? 'copper' : me ? 'iron' : 'paint' }); for (let v = 9; v < H; v += 17) F.box(b, u, v, 1.3, r * 3, 0.9, 1.6, { c: 0x2a2a30, m: 0.5, r: 0.5, tone: 0.1, mat: 'iron' }, 0.1); }
  bougainvillea(b, x - 29, 78, z - 1.6, 30, 13, 26, 2, rd, 0.3, 1.5);
  // along its foot
  b.put('barrel', { pos: m(x + 10, 0, 6), rot: [0, 0.6, 0] }); b.put('crate', { pos: m(x + 2.5, 0, 5.5), rot: [0, 0.16, 0], scale: [1.25, 1.2, 1.2] }); b.put('crate', { pos: m(x + 2.2, 4.8, 5.4), rot: [0, -0.1, 0], scale: [1.2, 1.1, 1.15] });
  potPlant(b, b, m(x + 38, 0, 4.4), 2.2, rd, 'green'); potPlant(b, b, m(x + 16.5, 0, 4.2), 1.45, rd, 'red'); potPlant(b, b, m(x - 22, 0, 4.4), 1.45, rd, 'red');
  // the festoon bulbs over the alley, from over the hall's door to the house
  for (const [xa, ya, xb, yb, sag] of [[x - 17, 51, x + 31, 55, 5], [x + 17, 51, x - 36, 54, 5], [x + 21, 52, x + 74, 56, 6]]) { const P = (t) => [xa + (xb - xa) * t, ya + (yb - ya) * t - 4 * sag * t * (1 - t), z0 + 1.5 + (z - z0 - 2) * t], n = 10; for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), 'YXZ');
    b.add(GEO.cyl(0.07, 0.07, l, 3, true), { pos: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [e.x, e.y, e.z], ...IR }); if (i) { b.add(GEO.ico(0.5, 1), { pos: [p[0], p[1] - 0.8, p[2]], c: 0xffd890, e: 9, mat: 'plain' }); rays.glow([p[0], p[1] - 0.8, p[2]], 3, glowC, 0.32); if (i % 3 === 1) oven(place, 'candle', [p[0], p[1] - 1, p[2]], 0.6, { r: 0.6 }); } } }
  // washing
  { const y = 74, n = 11, zw = z0 + 44; for (let i = 0; i < n; i++) { const u = x - 44 + i * 8, sag = 3 * Math.sin(i / (n - 1) * PI), w = 3.4 + 3 * hash(i, 9), h = 7 + 5 * hash(i, 4); b.quad([u, y - sag, zw], [u + w, y - sag, zw], [u + w * 0.96, y - sag - h, zw + 0.8], [u + 0.2, y - sag - h, zw + 0.5], { c: [0xe8e0d4, 0x9ab0c8, 0xd89a8a, 0xf0e8d8][i % 4], r: 0.9, tone: 0.08, mat: 'cloth', face: [x, 20, z0 - 200] }); } b.add(GEO.box(100, 0.16, 0.16), { pos: [x, y - 0.5, zw], ...IR }); }
}
