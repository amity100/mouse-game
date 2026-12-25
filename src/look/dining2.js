// THE DINING HALL (la sala) at golden hour: the same moment as the kitchen and the storeroom, a few seconds later. The owner's
// reference is a night scene; the owner asked for the game's own time of day instead: the kitchen's evening sky (fx.js backdropTex,
// its non-night variant: blue, lilac, pink, warm orange low, the hill town), the same low sun from the west, the same grade.
// No moon, no night sky. The candles and chandeliers are lit: early evening service.
//
// WHERE: straight on through the storeroom's far wall. The rat crawls into the gap (ST.gap: x 49, z 286, at the foot of the
// storeroom's south wall) and comes out on the other side of that same wall (4 units of stone), through a hole where a stone is
// missing at the foot of the hall's north wall: a wine barrel and the couple's table on his left, the window side beyond (as in the
// reference), the fallen cheese board on his right.
// The run keeps going +z, so the cut is seamless: same heading, same floor level, the next room.
//
// THE PLAN (x = east = his LEFT while he runs +z; z = south, down the hall):
//   the main aisle  x ~39, a clear way from the hole to the front door (the route's long straight; the door is on its axis)
//   the arcade      a row of stone arches on piers along x 52..60, 13 units left of the aisle: it brings the reference's arches,
//                   bougainvillea, iron lanterns and the green grape banners INTO the run's narrow portrait lens (a wall 50+ units
//                   off to the side would only enter a 35 degree frame some 200 units ahead)
//   the window aisle x 60..88 behind the arcade: one table per bay (the couple by the first window), six tall arched windows in the
//                   east wall, the evening sky through them, bougainvillea spilling over
//   the main floor  x -48..27, three staggered columns of round tables on the rat's right
//   west wall       blind arches with gilded paintings, lanterns on the piers; high above them small arched windows where the low sun
//                   comes in: its shafts slant down across the hall and pool gold on the main aisle every 45 units
//   far wall        the front door (open), the terrace, the evening sky and the town beyond; banners and lanterns either side
//   overhead        heavy timber beams and joists; iron chandeliers ringed with candles along the aisle and over the tables
//   floor           big warm stone flags (the kitchen's palette, a touch rosier), polished to a wet shine: they mirror the lights
// Built like the rest of the new look (src/look/set.js, storeroom.js): painted facets, light baked into the vertices, additive
// cards for glows, shafts and flames. INERT until enter(): built invisible, its lights / floor mirrors / reflections are only
// handed to the game's systems by enter(), and taken back by leave().
import * as THREE from 'three';
import { FB, GEO, rng, sstep, hash, makeFacetMaterial, SET, WET, oven } from './facet.js';
import { blocks, backing, inArch, tiles, bougainvillea, vine, leaf, cheeseWedge, crumbs, IRON, STONE, MASON, PLASTER, WOOD, WOOD_D, WOOD_L } from './room.js';
import { Rays, Flames, Blobs, backdrops } from './fx.js';
import { SHADE } from '../engine/pbr.js';
import { FACET_LOOK } from '../engine/charmat.js';
import { buildDiners } from './diners2.js';
import { MOOD } from './set.js';
import { ST } from './storeroom.js';

const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const PI = Math.PI, TAU = PI * 2;

// ================================================================================================ the plan (world units, 1 = 7 cm)
export const HALL = { x0: -48, x1: 88, z0: 290, z1: 560, h: 74, ceil: 80.4 };          // h: top of the walls, where the beams sit
/** furniture numbers (shared with the characters' sitting / standing poses) */
export const DINE = { TABLE_H: 10.9, R: 7, SEAT_TOP: 6.6, SEAT_D: 6, SEAT_W: 6, CHAIR_R: 10.2, CHAIR_OUT: 13.4, BACK_TOP: 15.5, HEM: 0.4 };
const GAP = { x: ST.gap.x, z: HALL.z0, w: ST.gap.w, h: ST.gap.h };                     // the storeroom's gap, seen from this side of the wall
export const AISLE = 39;                                                               // the main aisle's line (and the front door's axis)
const ARC = { x: 56, hw: 4, spring: 30 };                                              // the arcade: pier faces at x 52 / 60, arches spring at 30
const PIERZ = [335, 380, 425, 470, 515], PD = 3.5, RD = 3;                             // free piers (7 deep), the responds at the end walls (3 deep)
const AZ0 = PIERZ[0] - PD;                                                             // the arcade starts at its first pier: the first bay (where he comes out) is open right across to the windows
const ARCS = (() => { const e = [...PIERZ.flatMap((z) => [z - PD, z + PD]).slice(1), HALL.z1 - RD], a = []; for (let i = 0; i < e.length; i += 2) a.push({ uc: (e[i] + e[i + 1]) / 2, hw: (e[i + 1] - e[i]) / 2, sill: 0, vA: ARC.spring }); return a; })();
const BAYS = [(HALL.z0 + AZ0) / 2, ...ARCS.map((a) => a.uc)];                         // 310.8 357.5 402.5 447.5 492.5 537.8
const EWIN = BAYS.map((z) => ({ uc: z, hw: 9, sill: 12, vA: 44 }));                    // east windows (u = z), tops at 53
const WNICHE = BAYS.map((z) => ({ uc: z, hw: 9.5, sill: 8, vA: 33 }));                 // blind arches in the west wall
const WCLER = BAYS.map((z) => ({ uc: z, hw: 5.5, sill: 51, vA: 61 }));                 // high west windows: the low sun comes in there
const DOOR = { uc: AISLE, hw: 15, sill: 0, vA: 33 };                                   // the front door's arch (top at 48)
const FARWIN = [{ uc: AISLE - 37, hw: 7, sill: 18, vA: 40 }, { uc: 74, hw: 7, sill: 18, vA: 40 }];
const SVC = { uc: -6, hw: 7.5, sill: 0, vA: 22 };                                      // the service door in the north wall (the waiters come and go there)
const BEAMZ = []; for (let z = HALL.z0 + 11.25; z < HALL.z1 - 5; z += 22.5) BEAMZ.push(z);
const NBAND = PIERZ.length + 1, band = (z) => PIERZ.filter((p) => z >= p).length;     // the hall in six bands along z, one per bay (the tables, chairs, their dressing and the crowd are split so what is out of view is skipped: update())

/** THE GAME'S PLAN (src/game/dining.js): the aisle from the hole (the feet), a right turn west between two rows of tables (the
 *  chairs), a left turn south UNDER the long banquet table by the west wall (the baby), out at its far end, a left turn east between
 *  the tables again (the uproar), a right turn onto the aisle and out of the front door. */
export const PLAN = { zB: 404, xT: -30, zD: 508, xE: 12, long: { x: -30, z0: 416, z1: 494, hw: 7.2, seatOut: 10.8, n: 8 } };
/** the rat's way (Path keys: { x, z, r = corner radius }) */
export const ROUTE = [{ x: GAP.x, z: HALL.z0 + 0.6 }, { x: GAP.x, z: 304, r: 8 }, { x: AISLE, z: 322, r: 14 }, { x: AISLE, z: PLAN.zB, r: 10 }, { x: PLAN.xT, z: PLAN.zB, r: 10 }, { x: PLAN.xT, z: PLAN.zD, r: 10 }, { x: PLAN.xE, z: PLAN.zD, r: 14 }, { x: AISLE, z: 552, r: 14 }, { x: AISLE, z: HALL.z1 + 18 }];
/** the tables: id, centre, seats (angles of the chairs round it, 0 = +z), who sits there ('d' a baked diner, '' empty, 'a' / 'a.<role>'
 *  a LIVE actor of the game's: its chair is a separate object that can be pushed back, nobody is baked on it). dyn: the table itself
 *  is a separate object (it is knocked over) */
const TABLES = [
  // the window aisle (his left, behind the arcade): one per bay
  { id: 'E1', x: 67, z: 324, a: [0.12, PI + 0.12, PI / 2 + 0.2], who: ['a.lady', 'a.gent', ''] },            // the couple by the first window: she faces back up the hall (towards the hole), he has his back to it
  { id: 'E2', x: 73, z: 357.5, a: [0.3, 3.4, 4.85], who: ['d', 'd', ''] },
  { id: 'E3', x: 75, z: 402.5, a: [0.2, 1.75, 3.3, 4.85], who: ['d', '', 'd', 'd'] },
  { id: 'E4', x: 73, z: 447.5, a: [0.1, 3.3, 4.8], who: ['d', 'd', 'd'] },
  { id: 'E5', x: 72, z: 492.5, a: [0.4, 2.0, 3.55, 5.1], who: ['d', 'd', '', 'd'] },
  { id: 'E6', x: 73, z: 536, a: [3.0, 4.6, 1.5], who: ['d', 'd', ''] },
  // by the aisle, his right (the feet)
  // (v36: HE THREADS THE TABLES. Four stand right ON the aisle, staggered right / left / right / left, their skirts a stride from his
  // outer lanes and their chairs round the far side, so the way from the hole is a slalom of red cloth and not a clear corridor)
  { id: 'F1', x: 26.5, z: 345, a: [3.76, 4.71, 5.66], who: ['d', 'a.elder', 'd'] },                         // the old man with his glass of red, facing the aisle
  { id: 'A1', x: 51.5, z: 357.5, a: [0.62, 2.52], who: ['d', 'd'] },                                          // in the arcade's second arch
  { id: 'F2', x: 26.5, z: 366, a: [3.76, 5.66], who: ['d', 'd'] },
  { id: 'A2', x: 51.5, z: 396.5, a: [0.62, 2.52], who: ['d', 'd'] },                                          // in the third arch: he turns west round it
  { id: 'W1', x: -32, z: 322, a: [0.9, 2.5, 4.05, 5.6], who: ['d', 'd', '', 'd'] },
  { id: 'W2', x: -34, z: 352, a: [0.2, 1.8, 3.35, 4.9], who: ['d', '', 'd', 'd'] },
  { id: 'W6', x: -6, z: 347, a: [0.3, 1.9, 3.45, 5.0], who: ['d', 'd', 'd', ''] },
  // the way west (z 404): a row either side of it, each with a chair backing onto his way
  { id: 'N1', x: -3, z: 385.2, a: [0, PI], who: ['a.push', 'd'] },                                           // (v39) THE MAN WHO GETS UP: one either side of his way, back to back across it (N1 and S1). Whichever is on the rat's side is the one
  { id: 'N3', x: 14, z: 391, a: [PI], who: ['d'] },                                                           // (v36) between the two that shove their chairs out: its skirt is the north side of his way
  { id: 'S0', x: 20, z: 417, a: [0.9, 5.38], who: ['d', 'd'] },                                               // (v36) close on his left as he turns in between the rows
  { id: 'S1', x: -3, z: 422.8, a: [PI, 1.5, 0.05, 4.75], who: ['a.push', 'd', '', 'd'] },
  { id: 'N2', x: -20, z: 383.0, a: [0, PI + 0.1, 4.7], who: ['d', 'd', 'd'] },
  // the middle of the floor
  { id: 'M1', x: 2, z: 456, a: [0.4, 2.0, 3.55, 5.1], who: ['d', 'd', '', 'd'] },
  { id: 'M2', x: 27, z: 443, a: [0.0, 1.6, 3.15, 4.7], who: ['d', '', 'd', 'd'] },
  { id: 'M3', x: 26, z: 474, a: [0.6, 2.2, 3.75, 5.3], who: ['d', 'd', 'd', ''] },
  // the way back east (z 508) and then slantwise through the tables to the front door: the uproar
  { id: 'DN', x: 17, z: 491.5, a: [4.21, 1.45], who: ['a.sit', 'a.sit'], dyn: true },      // (v41) THE TABLE THAT GOES OVER: beside the z 508 leg, ahead of him - it tips across the line of sight, seen in profile
  { id: 'S2', x: -18, z: 521.5, a: [0.0, 5.1], who: ['d', 'd'] },
  { id: 'R1', x: 38, z: 504, a: [1.35, 2.85], who: ['d', 'd'] },                         // THE TABLE THAT GOES OVER (v36): dead ahead of him all the way along the z 508 leg, so the lens is on it when it goes
  { id: 'R3', x: 7.6, z: 528.7, a: [3.9, 5.6], who: ['d', 'd'] },
  { id: 'L2', x: 47.5, z: 533.4, a: [1.2, 2.6], who: ['d', 'd'] },
  { id: 'R2', x: 18.5, z: 551.2, a: [PI, 4.5, 3.9], who: ['d', 'd', ''] },
  { id: 'W4', x: -34, z: 540, a: [1.6, 3.15, 4.7], who: ['d', 'd', 'd'] },
  { id: 'W5', x: -8, z: 550, a: [PI, 1.5, 4.7], who: ['d', 'd', 'd'] },
];
// the chandeliers (iron rings of candles hung from the beams): x, z, ring radius, bottom height (low over the aisle: the run's lens sees them)
const CHAND = [[AISLE, 357.5, 6.8, 40], [AISLE, 447.5, 6.8, 40], [AISLE, 537.8, 6.5, 41], [1, 335, 6, 45], [1, 425, 6, 45], [1, 515, 6, 45], [-23, 380, 5.5, 47], [-23, 470, 5.5, 47], [73, 425, 4.6, 44]];
// wall lanterns: x, y, z, the way they hang out (dx, dz)
const LANT = [];
for (const z of PIERZ) LANT.push([ARC.x - ARC.hw, 25, z, -1, 0], [ARC.x + ARC.hw, 25, z, 1, 0], [HALL.x0, 28, z, 1, 0]);
LANT.push([DOOR.uc - DOOR.hw - 6, 30, HALL.z1, 0, -1], [DOOR.uc + DOOR.hw + 6, 30, HALL.z1, 0, -1], [GAP.x - 13, 21, HALL.z0, 0, 1], [GAP.x + 13, 21, HALL.z0, 0, 1], [-30, 28, HALL.z0, 0, 1]);     // (two flank the hole: his first light)

// ================================================================================================ the mood
/** the hall's golden hour: the game's MOOD (set.js) as it is - the same low sun from the west, sky fill, haze, grade and facet dials.
 *  Only what a big candle-lit room needs differs. Both ends of the light rig's blend are the golden ones (the rig drifts to its
 *  'corridor' end once the action is past z 30: in the hall there is no corridor). */
export const GOLD = {
  ...MOOD, name: 'hall-golden', night: false,
  fogCorr: MOOD.fog, keyCorr: [MOOD.keyCol, MOOD.keyK], hemiCorr: MOOD.hemi, ambCorr: MOOD.amb,
  setKey: 0.3,                     // (how much of the real sun the baked set takes: the hall is roofed; its own pools of sun are baked through the high windows)
  wet: 3, floorTint: [0.62, 0.42, 0.38], floorAmb: 0.45,   // (a deep wine-red polished floor: darker under the lights so their shine and the sun pools stand out, as in the reference)
};

// palettes
const FLOOR_D = [0x7a4a3c, 0x6a4034, 0x845040, 0x5e3a32, 0x744638, 0x8a5644, 0x5a3a30, 0x76483a, 0x6e4436];          // the kitchen's flags (FLOOR_T), a touch rosier
const GILT = { c: 0xc8962e, m: 0.9, r: 0.32, tone: 0.18, hue: 0.15, pair: false }, BRASS = { c: 0xb8862e, m: 0.9, r: 0.3, tone: 0.2, hue: 0.12, pair: false };
const VELVET = 0x8a1622, VELVET_L = 0xb0283a, LINEN = 0xf2ece2, SKIRT = 0x7e1420, SKIRT_L = 0xa82030;
const PINK = [0xe0218a, 0xff3fa0, 0xc0147a, 0xf06ac0, 0xd81c6a];

// ================================================================================================ small builders
/** an arched opening with its stone ring (like room.js arch(), but the arch may be a flattened ellipse: A.rise = its height above the springing) */
function archE(b, map, A, o) {
  const rise = A.rise ?? A.hw, rd = rng(o.seed || 3), pal = o.pal.map((h) => new THREE.Color(h)), n = o.n || 9, P = [], nj = Math.max(1, Math.round((A.vA - A.sill) / (o.block || 4.6)));
  for (let i = 0; i <= nj; i++) P.push([A.uc - A.hw, A.sill + (A.vA - A.sill) * i / nj, -1, 0]);
  for (let i = 1; i < n; i++) { const a = PI - i / n * PI, cx = Math.cos(a), sy = Math.sin(a), nx = cx / A.hw, ny = sy / rise, l = Math.hypot(nx, ny); P.push([A.uc + cx * A.hw, A.vA + sy * rise, nx / l, ny / l]); }
  for (let i = nj; i >= 0; i--) P.push([A.uc + A.hw, A.sill + (A.vA - A.sill) * i / nj, 1, 0]);
  const pr = o.proud ?? 1, mid = map(A.uc, (A.sill + A.vA) / 2, -o.depth / 2), sv = b.face;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], c = P[i + 1], rw = o.ring * (0.85 + 0.35 * rd()), p = pr * (0.7 + 0.6 * rd()), col = pal[(rd() * pal.length) | 0], s = 0.06;
    const ia = [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s], ic = [c[0] + (a[0] - c[0]) * s, c[1] + (a[1] - c[1]) * s];
    const oa = [ia[0] + a[2] * rw, ia[1] + a[3] * rw], oc = [ic[0] + c[2] * rw, ic[1] + c[3] * rw];
    b.quad(map(ia[0], ia[1], p), map(ic[0], ic[1], p), map(oc[0], oc[1], p), map(oa[0], oa[1], p), { c: col, r: 0.9, tone: 0.16 });
    b.quad(map(oa[0], oa[1], p), map(oc[0], oc[1], p), map(oc[0], oc[1], -0.2), map(oa[0], oa[1], -0.2), { c: col, r: 0.9, tone: 0.16, face: map(oa[0] + a[2] * 50, oa[1] + a[3] * 50 + 20, 30) });
    if (o.depth > 0) b.quad(map(ia[0], ia[1], p), map(ic[0], ic[1], p), map(ic[0], ic[1], -o.depth - (o.back2 ? p : 0)), map(ia[0], ia[1], -o.depth - (o.back2 ? p : 0)), { c: col, r: 0.9, tone: 0.16, face: mid });
    if (o.back2) {             // the ring on the far face too
      const f = map(A.uc, A.vA, -o.depth - 60);
      b.quad(map(ia[0], ia[1], -o.depth - p), map(ic[0], ic[1], -o.depth - p), map(oc[0], oc[1], -o.depth - p), map(oa[0], oa[1], -o.depth - p), { c: col, r: 0.9, tone: 0.16, face: f });
      b.quad(map(oa[0], oa[1], -o.depth - p), map(oc[0], oc[1], -o.depth - p), map(oc[0], oc[1], -o.depth + 0.2), map(oa[0], oa[1], -o.depth + 0.2), { c: col, r: 0.9, tone: 0.16, face: map(oa[0] + a[2] * 50, oa[1] + a[3] * 50 + 20, -o.depth - 30) });
    }
  }
  if (o.back !== undefined) b.poly(P.map((p) => map(p[0], p[1], -o.depth)), { c: o.back, r: 0.95, tone: 0.05, face: map(A.uc, A.vA, 30) });
  b.face = sv;
  return P;
}

/** a ring of hanging cloth: top at y0 on radius r0, hanging `drop(a)` down, folds. o: { c, c2, n, rows, flare, folds, fold } */
function drape(b, x, z, y0, r0, drop, o) {
  const n = o.n || 28, rows = o.rows || 3, folds = o.folds || 9, fa = o.fold ?? 0.45, fl = o.flare ?? 0.5, ph = o.ph || 0;
  const pt = (i, j) => {
    const a = i / n * TAU, t = j / rows, d = drop(a), w = Math.sin(a * folds + ph) * 0.7 + Math.sin(a * folds * 2.3 + 1.3 + ph) * 0.3, r = r0 + t * fl + w * fa * Math.sqrt(t);
    return [x + Math.sin(a) * r, y0 - t * d + (j === rows ? Math.sin(a * folds * 1.7 + ph) * 0.12 : 0), z + Math.cos(a) * r];
  };
  const C = new THREE.Color(o.c), C2 = new THREE.Color(o.c2 ?? o.c), K = new THREE.Color();
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    K.copy(C2).lerp(C, (j + 0.5) / rows);
    const a = pt(i, j), b2 = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    b.quad(a, b2, c, d, { c: K, r: o.r ?? 0.85, tone: o.tone ?? 0.1, split: 0.05, face: [x + (a[0] - x) * 3, y0 - 2, z + (a[2] - z) * 3] });
  }
}

/** a gilt-framed painting on a wall: map(u, v, d), centre (u, v), size w x h; kind: 0 a hill town at dusk, 1 a portrait, 2 a still life */
function painting(b, map, u, v, w, h, kind) {
  const f = 1.2, o = (du, dv, d) => map(u + du, v + dv, d), q = (a, c, d, e, opt) => b.quad(a, c, d, e, opt), rd = rng(17 + kind * 5 + ((u * 3) | 0));
  for (const [u0, v0, u1, v1] of [[-w / 2 - f, -h / 2 - f, w / 2 + f, -h / 2], [-w / 2 - f, h / 2, w / 2 + f, h / 2 + f], [-w / 2 - f, -h / 2, -w / 2, h / 2], [w / 2, -h / 2, w / 2 + f, h / 2]]) {
    q(o(u0, v0, 0.9), o(u1, v0, 0.9), o(u1, v1, 0.9), o(u0, v1, 0.9), { ...GILT, face: o((u0 + u1) / 2, (v0 + v1) / 2, 50) });
    q(o(u0, v0, 0.05), o(u1, v0, 0.05), o(u1, v0, 0.9), o(u0, v0, 0.9), { ...GILT, c: 0x8a6420, face: o((u0 + u1) / 2, v0 - 30, 10) });
    q(o(u0, v1, 0.05), o(u1, v1, 0.05), o(u1, v1, 0.9), o(u0, v1, 0.9), { ...GILT, c: 0xe0b050, face: o((u0 + u1) / 2, v1 + 30, 10) });
  }
  const P = (pts, c) => b.poly(pts.map(([a, c2]) => o(a * w / 2, c2 * h / 2, 0.5)), { c, r: 0.7, tone: 0.12, face: o(0, 0, 60) });
  if (kind === 0) {
    P([[-1, 0.1], [1, 0.1], [1, 1], [-1, 1]], 0x6a7aa8); P([[-1, 0.5], [1, 0.3], [1, 1], [-1, 1]], 0xd8a0a8);
    P([[-1, -1], [1, -1], [1, 0.05], [0.3, 0.35], [-0.4, 0.15], [-1, 0.3]], 0x5a6a3a); P([[-1, -1], [1, -1], [1, -0.4], [-1, -0.2]], 0x7a6a38);
    for (let i = 0; i < 4; i++) { const cx = -0.6 + i * 0.35 + rd() * 0.1, cy = 0.05 + rd() * 0.15; P([[cx - 0.1, cy], [cx + 0.1, cy], [cx + 0.1, cy + 0.2], [cx - 0.1, cy + 0.2]], 0xf0c890); }
  } else if (kind === 1) {
    P([[-1, -1], [1, -1], [1, 1], [-1, 1]], 0x2a2018); P([[-0.7, -1], [0.7, -1], [0.55, -0.1], [-0.55, -0.1]], 0x7a1a1a);
    P([[-0.25, -0.1], [0.25, -0.1], [0.3, 0.45], [0, 0.62], [-0.3, 0.45]], 0xd8a888); P([[-0.32, 0.4], [0, 0.72], [0.32, 0.4], [0.2, 0.62], [-0.2, 0.62]], 0x2a1a12);
  } else {
    P([[-1, -1], [1, -1], [1, 1], [-1, 1]], 0x3a2a1e); P([[-1, -1], [1, -1], [1, -0.4], [-1, -0.4]], 0x8a6a4a);
    P([[-0.2, -0.4], [0.2, -0.4], [0.28, 0.2], [0.1, 0.45], [-0.1, 0.45], [-0.28, 0.2]], 0xb86a3a); P([[-0.75, -0.4], [-0.35, -0.4], [-0.45, -0.05], [-0.65, -0.05]], 0x5a2a5a); P([[0.35, -0.4], [0.8, -0.4], [0.7, -0.15], [0.45, -0.15]], 0xc8b040);
  }
}

/** the hall's own silver tray with a cloche (the stand-in waiter's; the character agent supplies the real one). Origin: the underside centre; the tray lies flat in its local XZ plane. */
export function clocheTray() {
  const b = new FB(91); b.dent = 0.3;
  b.add(GEO.cyl(3.2, 3.0, 0.25, 14), { pos: [0, 0.12, 0], c: 0xc8ccd4, m: 1, r: 0.22, tone: 0.2, hue: 0, pair: false });
  b.add(GEO.torus(3.15, 0.14, 4, 14), { pos: [0, 0.3, 0], rot: [PI / 2, 0, 0], c: 0xe0e4ea, m: 1, r: 0.2, tone: 0.2, hue: 0, pair: false });
  b.add(GEO.lathe([[2.5, 0], [2.45, 0.9], [2.1, 2.1], [1.3, 3.0], [0.4, 3.35], [0, 3.4]], 12), { pos: [0, 0.25, 0], c: 0xd8dce4, m: 1, r: 0.16, tone: 0.25, hue: 0, pair: false });
  b.add(GEO.ico(0.38, 0), { pos: [0, 3.85, 0], c: 0xe8ecf0, m: 1, r: 0.2, tone: 0.2 });
  return b.mesh(makeFacetMaterial(), (P, N, C, B, R, i) => { const k = 0.25 + 0.5 * Math.max(0, N[i + 1]) + 0.4 * Math.max(0, N[i + 2]); B[i] = k; B[i + 1] = k * 0.72; B[i + 2] = k * 0.5; }, { cast: true, name: 'clocheTray' });
}

// ================================================================================================ the hall
/**
 * buildDiningSet(game, X): the dining hall. game: { scene, app } (app: lights, ambient, kitchen, gfx, models, quality, camera).
 * X (optional): { diners: false } to leave the placeholder people out; { gap: { x } } if the storeroom's gap ever moves (the hole follows it).
 * Returns { root, update(dt, cam), reset(), enter(), leave(), setLodTier(tier), anchors, mood, stats, meshes, people }.
 * Built INVISIBLE and inert: call enter() when the lens comes through the gap, leave() to hand the game's systems back.
 */
export function buildDiningSet(game, X = {}) {
  const app = game.app, scene = game.scene, M = GOLD, rd = rng(1907);
  if (X.gap?.x !== undefined && Math.abs(X.gap.x - GAP.x) > 0.01) { if (Math.abs(X.gap.x - ST.gap.x) > 6) console.warn('dining2: the hall is dressed for a gap near x ' + ST.gap.x); GAP.x = X.gap.x; ROUTE[0].x = ROUTE[1].x = GAP.x; }
  const sh = new FB(301), fl = new FB(302), sm = new FB(304), fo = new FB(305), cl = new FB(306), fu = Array.from({ length: NBAND }, (_, i) => new FB(311 + i)), tb = Array.from({ length: NBAND }, (_, i) => new FB(321 + i));      // shell, wet floor, small dressing, foliage, cloth; per band: furniture (cast), the tables' cloths and settings
  const sm0 = sm;
  for (const b of [sh, sm, ...fu]) b.dent = M.dent;
  const bake = [], wet = [], practicals = [], flames = [], blobs = [], OCC = [];
  const rays = new Rays(220), warm = lin(0xffb468), candle = lin(0xffa850), sky = lin(0xd8a8c4), sunC = lin(M.keyCol, M.sunPatch), wc = lin(0xffa24a);
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: WH, ceil: CEIL } = HALL;
  const ZM = (Z0 + Z1) / 2, IN = [20, 24, ZM];

  // ------------------------------------------------------------------ the floor: big warm stone flags, polished wet (bevelled near the aisle)
  const tint = new THREE.Color().fromArray(M.floorTint), frd = rng(61);
  // (smaller tiles than the kitchen's flags, every one its own red-brown, dark joints between them; their edges are bevelled only along his way)
  const nearRoute = (x, z, d) => { for (let i = 0; i < ROUTE.length - 1; i++) { const a = ROUTE[i], b = ROUTE[i + 1], ux = b.x - a.x, uz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz))); if (Math.hypot(x - a.x - ux * t, z - a.z - uz * t) < d) return true; } return false; };
  tiles(fl, X0, X1, Z0, Z1, 0, 5.2, frd, tint, (x, z) => nearRoute(x + 2.6, z + 2.6, 11), null, { pal: FLOOR_D, vary: 0.2 });
  fl.quad([DOOR.uc - 70, -0.05, Z1 - 0.2], [DOOR.uc + 70, -0.05, Z1 - 0.2], [DOOR.uc + 70, -0.05, Z1 + 42], [DOOR.uc - 70, -0.05, Z1 + 42], { c: 0xa07a62, r: 0.3, tone: 0.1, face: [DOOR.uc, 100, Z1 + 20] });      // the terrace outside the door (from under the threshold: no gap to see through)
  fl.add(GEO.cbox(DOOR.hw * 2 + 2, 0.5, 6.5, 0.2), { pos: [DOOR.uc, 0.2, Z1 + 3.2], c: 0xb8987a, c2: 0xd0b090, r: 0.5, tone: 0.12 });      // a worn stone threshold

  // ------------------------------------------------------------------ walls: a base course of big stones, dressed stone above
  sh.face = IN;
  const north = (u, v, d) => [u, v, Z0 + d], south = (u, v, d) => [u, v, Z1 - d], west = (u, v, d) => [X0 + d, v, u], east = (u, v, d) => [X1 - d, v, u];
  const not = (list) => (m) => (u, v) => !list.some((w) => inArch(u, v, w, m));
  const SB = 13;
  const wall = (map, U0, U1, keep, seed, top = WH, V0 = 0) => {
    if (V0 < SB) blocks(sh, map, U0, U1, V0, SB, { keep: keep && keep(2.3), rowH: 4.4, minW: 6, maxW: 11, pal: STONE, relief: 0.5, seed });
    blocks(sh, map, U0, U1, Math.max(SB, V0), top, { keep: keep && keep(2.3), rowH: 4.6, minW: 6.5, maxW: 12, pal: MASON, relief: 0.4, seed: seed + 1 });
    backing(sh, map, U0, U1, V0, top, keep ? keep(1.2) : null, 8);
  };
  wall(east, Z0, Z1, not(EWIN), 401);
  wall(west, Z0, Z1, (m) => (u, v) => !WNICHE.some((w) => inArch(u, v, w, m - 1.6)) && !WCLER.some((w) => inArch(u, v, w, m)), 411);
  wall(south, X0, X1, not([DOOR, ...FARWIN]), 421);
  { // the north wall: the hole at its foot (a stone is missing: a dark slot into the wall, a little rubble), the service door
    const hx0 = GAP.x - GAP.w / 2, hx1 = GAP.x + GAP.w / 2, keepN = (m) => (u, v) => !inArch(u, v, SVC, m) && !(u > hx0 - 1.5 && u < hx1 + 1.5 && v < GAP.h + 1.4);
    wall(north, X0, X1, keepN, 431);
    for (const [a, c] of [[hx0 - 2.6, hx0], [hx1, hx1 + 2.8]]) sh.add(GEO.cbox(c - a, GAP.h + 1.4, 2.4, 0.3), { pos: [(a + c) / 2, (GAP.h + 1.4) / 2, Z0 + 0.6], c: STONE[(rd() * 5) | 0], r: 0.9, tone: 0.16, jit: 0.2 });
    sh.add(GEO.cbox(hx1 - hx0 + 5.6, 1.4, 2.4, 0.3), { pos: [GAP.x, GAP.h + 0.7, Z0 + 0.6], rot: [0, 0, 0.04], c: STONE[2], r: 0.9, tone: 0.16, jit: 0.2 });
    const S = (pts, c, f) => sh.poly(pts, { c, r: 0.95, tone: 0.08, face: f });
    S([[hx0, 0.02, Z0 - 4], [hx1, 0.02, Z0 - 4], [hx1, 0.02, Z0 + 0.4], [hx0, 0.02, Z0 + 0.4]], 0x1a110e, [GAP.x, 10, Z0]);
    S([[hx0, 0, Z0 - 4], [hx1, 0, Z0 - 4], [hx1, GAP.h, Z0 - 4], [hx0, GAP.h, Z0 - 4]], 0x0a0706, [GAP.x, 2, Z0 + 10]);
    for (const s of [-1, 1]) S([[GAP.x + s * GAP.w / 2, 0, Z0 - 4], [GAP.x + s * GAP.w / 2, GAP.h, Z0 - 4], [GAP.x + s * GAP.w / 2, GAP.h, Z0 + 0.4], [GAP.x + s * GAP.w / 2, 0, Z0 + 0.4]], 0x1e1612, [GAP.x, 1, Z0]);
    S([[hx0, GAP.h, Z0 - 4], [hx1, GAP.h, Z0 - 4], [hx1, GAP.h, Z0 + 0.4], [hx0, GAP.h, Z0 + 0.4]], 0x1e1612, [GAP.x, -10, Z0]);
    for (let i = 0; i < 7; i++) sh.add(GEO.ico(0.25 + 0.3 * rd(), 0), { pos: [GAP.x + (rd() - 0.5) * 7, 0.15, Z0 + 0.8 + rd() * 2.2], rot: [rd() * 3, rd() * 3, 0], c: STONE[(rd() * 5) | 0], r: 0.9, tone: 0.2 });
    // the service door: dark boards, iron studs (shut)
    archE(sh, north, SVC, { ring: 2.6, depth: 3, proud: 0.8, pal: STONE, n: 7, seed: 77, back: 0x2a1a12 });
    for (let i = 0; i < 5; i++) sh.quad([SVC.uc - SVC.hw + i * 3, 0, Z0 - 2.4], [SVC.uc - SVC.hw + (i + 1) * 3 - 0.1, 0, Z0 - 2.4], [SVC.uc - SVC.hw + (i + 1) * 3 - 0.1, SVC.vA + (i === 2 ? SVC.hw : 4), Z0 - 2.4], [SVC.uc - SVC.hw + i * 3, SVC.vA + (i === 2 ? SVC.hw : 4), Z0 - 2.4], { c: [0x4a2e1c, 0x3e2618, 0x55341f][i % 3], r: 0.85, tone: 0.2, face: IN });
    painting(sm, (u, v, d) => north(u, v, d), -28, 38, 14, 11, 0); painting(sm, (u, v, d) => north(u, v, d), 22, 38, 10, 13, 1);
  }
  sh.face = IN;
  // the east windows (behind the arcade): stone rings, deep reveals, iron glazing bars against the evening, a stone sill
  for (const [k, w] of EWIN.entries()) {
    archE(sh, east, w, { ring: 3.4, depth: 6, proud: 0.9, pal: STONE, n: 11, seed: 450 + k });
    const d = -4.2, o = { c: 0x16121a, r: 0.6, m: 0.3, tone: 0.1 }, bar = (u0, v0, u1, v1) => sh.quad(east(u0, v0, d), east(u1, v0, d), east(u1, v1, d), east(u0, v1, d), { ...o, face: [20, 30, w.uc] });
    for (const du of [-0.5, 0, 0.5]) { const u = w.uc + du * w.hw; bar(u - 0.22, w.sill, u + 0.22, w.vA + Math.sqrt(Math.max(0, 1 - du * du)) * w.hw); }
    for (let v = w.sill + 5; v < w.vA + w.hw * 0.9; v += 5) { const hw = v < w.vA ? w.hw : Math.sqrt(w.hw * w.hw - (v - w.vA) ** 2); bar(w.uc - hw, v - 0.12, w.uc + hw, v + 0.12); }
    sm.add(GEO.cbox(6.5, 1.3, w.hw * 2 + 5, 0.4), { pos: east(w.uc, w.sill - 0.65, 1.4), c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.15 });
    bake.push({ p: east(w.uc, w.vA - 4, 10), c: sky, k: 0.75, rad: 22 }, { p: east(w.uc, 2, 14), c: sky, k: 0.3, rad: 16 });
    wet.push({ p: east(w.uc, w.vA - 6, -6), r: 7, c: lin(0xffc0b0, 1.0) });
    rays.glow(east(w.uc, w.vA, -4), 24, lin(0xffc0a0), 0.09);
    const tp = east(w.uc - w.hw * 0.4, w.vA + w.hw + 3, 1.6), tq = east(w.uc + w.hw + 2, w.vA + w.hw * 0.4, 1.6);
    bougainvillea(fo, tp[0], tp[1], tp[2], 220, 1.8, 24, w.hw * 0.95, rd, M.flowerGlow, 1.35);
    if (k % 2) bougainvillea(fo, tq[0], tq[1], tq[2], 120, 1.5, 28, 2.8, rd, M.flowerGlow, 1.35); else vine(fo, tq[0], tq[1], tq[2], 22, 1.2, 28, 2.4, rd, M.leafGlow);
  }
  // the west wall's blind arches: a recess with a gilded painting in each
  for (const [k, w] of WNICHE.entries()) {
    archE(sh, west, w, { ring: 3.0, depth: 2.4, proud: 0.8, pal: STONE, n: 11, seed: 470 + k, back: PLASTER[k % 4] });
    painting(sm, (u, v, d) => west(u, v, d - 2.4), w.uc, w.sill + 19, 13, 15, k % 3);
    sm.add(GEO.cbox(3.4, 1.2, w.hw * 2 + 4, 0.3), { pos: west(w.uc, w.sill - 0.6, 0.5), c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.12 });
  }
  // the high west windows: the low sun. Iron bars against the sky; dusty gold shafts slanting down across the hall to pools on the aisle
  const SUN = (() => { const S = M.sun, l = Math.hypot(S[0], S[1], S[2]); return [S[0] / l, S[1] / l, S[2] / l]; })(), TR = SUN.map((c) => -c);
  const sunFloor = [];
  for (const [k, w] of WCLER.entries()) {
    archE(sh, west, w, { ring: 2.6, depth: 6, proud: 0.8, pal: STONE, n: 9, seed: 520 + k });
    const ob = { c: 0x16121a, r: 0.6, m: 0.3, tone: 0.1, face: [20, 30, w.uc] };
    for (const du of [-0.34, 0.34]) { const u = w.uc + du * w.hw, top = w.vA + Math.sqrt(1 - du * du) * w.hw; sh.quad(west(u - 0.18, w.sill, -4.2), west(u + 0.18, w.sill, -4.2), west(u + 0.18, top, -4.2), west(u - 0.18, top, -4.2), ob); }
    for (const v of [w.sill + 4.5, w.vA]) sh.quad(west(w.uc - w.hw, v - 0.12, -4.2), west(w.uc + w.hw, v - 0.12, -4.2), west(w.uc + w.hw, v + 0.12, -4.2), west(w.uc - w.hw, v + 0.12, -4.2), ob);
    for (let j = 0; j < 2; j++) { const y0 = j ? w.vA + 3 : w.sill + 3, len = y0 / -TR[1] * 0.97; rays.ray([X0 + 0.5, y0, w.uc + (j ? 1.6 : -1.6)], TR.map((c, q) => (c + (q === 1 ? (j - 0.5) * 0.03 : 0)) * len), 4.0, 9 + 2 * j, M.rayCol, M.rayK * (1.05 - 0.3 * j) * (k % 2 ? 0.85 : 1), true); }
    rays.glow(west(w.uc, w.vA, -3), 15, lin(0xffd0a0), 0.16);
    for (const yw of [w.sill + 1, (w.sill + w.vA) / 2 + 2, w.vA + w.hw * 0.6]) { const t = yw / -TR[1], p = [X0 + TR[0] * t, 0, w.uc + TR[2] * t]; if (p[2] > Z0 + 2) { bake.push({ p: [p[0], 1.2, p[2]], c: sunC, k: 1.1, rad: 5 }); sunFloor.push(p); } }
    wet.push({ p: west(w.uc, w.vA, -5), r: 5, c: lin(0xffc890, 1.6) });
  }
  // the far wall: the front door (its leaves stand open), the terrace and the evening beyond; a window either side
  archE(sh, south, DOOR, { ring: 4.2, depth: 8, proud: 1.2, pal: STONE, n: 15, seed: 480 });
  { const zf = Z1 + 4, o = { c: 0x3a2418, r: 0.6, tone: 0.16 }, ob = { c: 0x14101a, r: 0.6, m: 0.3, tone: 0.1 }, DW = DOOR.hw - 0.6, DH = DOOR.vA - 1;
    // the two leaves, swung open into the hall (glazed: a frame, a kick panel, iron bars)
    for (const s of [-1, 1]) {
      sm.push([DOOR.uc + s * (DOOR.hw - 0.5), 0, Z1 - 1.2], [0, -s * 1.75, 0]);
      const bx = (x0, y0, x1, y1, c, t = 0.5) => sm.add(GEO.box(Math.abs(x1 - x0), y1 - y0, t), { pos: [-s * (x0 + x1) / 2, (y0 + y1) / 2, 0], c, r: 0.6, tone: 0.16 });
      for (const x of [0, DW - 1.4]) bx(x, 0, x + 1.4, DH, 0x3a2418);
      for (const y of [0, 9, DH - 1.4]) bx(1.4, y, DW - 1.4, y + (y === 0 ? 3 : 1.4), 0x3a2418);
      bx(1.4, 3, DW - 1.4, 9, 0x2e1c12, 0.3);
      for (let i = 1; i < 3; i++) bx(i * DW / 3 - 0.15, 9, i * DW / 3 + 0.15, DH - 1.4, 0x14101a, 0.25);
      for (let y = 15; y < DH - 2; y += 6) bx(1.4, y - 0.12, DW - 1.4, y + 0.12, 0x14101a, 0.25);
      sm.add(GEO.cyl(0.25, 0.25, 4, 6), { pos: [-s * (DW - 2.2), 15, -0.6], ...BRASS });
      sm.pop();
    }
    // the fanlight: an iron sunburst in the arch over the door
    for (let i = 0; i < 7; i++) { const a = PI * (i + 0.5) / 7, r1 = DOOR.hw; sh.quad([DOOR.uc + Math.cos(a) * 2.5 - 0.15, DOOR.vA + Math.sin(a) * 2.5, zf], [DOOR.uc + Math.cos(a) * 2.5 + 0.15, DOOR.vA + Math.sin(a) * 2.5, zf], [DOOR.uc + Math.cos(a) * r1 + 0.15, DOOR.vA + Math.sin(a) * r1, zf], [DOOR.uc + Math.cos(a) * r1 - 0.15, DOOR.vA + Math.sin(a) * r1, zf], { ...ob, face: [DOOR.uc, 20, Z0] }); }
    sh.quad([DOOR.uc - DOOR.hw, DOOR.vA - 0.5, zf], [DOOR.uc + DOOR.hw, DOOR.vA - 0.5, zf], [DOOR.uc + DOOR.hw, DOOR.vA + 0.5, zf], [DOOR.uc - DOOR.hw, DOOR.vA + 0.5, zf], { ...o, face: [DOOR.uc, 20, Z0] });
    for (const [k, w] of FARWIN.entries()) {
      archE(sh, south, w, { ring: 3, depth: 6, proud: 0.8, pal: STONE, n: 9, seed: 490 + k });
      for (const du of [-0.33, 0.33]) sh.quad(south(w.uc + du * w.hw - 0.2, w.sill, -4), south(w.uc + du * w.hw + 0.2, w.sill, -4), south(w.uc + du * w.hw + 0.2, w.vA + w.hw * 0.94, -4), south(w.uc + du * w.hw - 0.2, w.vA + w.hw * 0.94, -4), { ...ob, face: [DOOR.uc, 20, Z0] });
      for (let v = w.sill + 5; v < w.vA + w.hw * 0.8; v += 5) { const hw = v < w.vA ? w.hw : Math.sqrt(w.hw * w.hw - (v - w.vA) ** 2); sh.quad(south(w.uc - hw, v - 0.12, -4), south(w.uc + hw, v - 0.12, -4), south(w.uc + hw, v + 0.12, -4), south(w.uc - hw, v + 0.12, -4), { ...ob, face: [DOOR.uc, 20, Z0] }); }
      bake.push({ p: south(w.uc, w.vA - 4, 8), c: sky, k: 0.6, rad: 16 }); wet.push({ p: south(w.uc, w.vA - 4, -4), r: 5.5, c: lin(0xffc8a8, 1.1) });
    }
    // outside: a low parapet against the sky (gives the view its depth), two cypresses in pots, lemon trees
    for (let x = DOOR.uc - 64; x < DOOR.uc + 64; x += 8) if (Math.abs(x + 4 - DOOR.uc) > 22) sh.add(GEO.box(7.9, 7, 2.4), { pos: [x + 4, 3.5, Z1 + 32], c: 0xd0a080, r: 0.9, tone: 0.18 });      // (dining18: open in front of the door - his way to the pavement, the kerb and the road)
    for (const x of [DOOR.uc - 30, DOOR.uc + 30]) { sh.add(GEO.cone(4, 28, 6), { pos: [x, 21, Z1 + 26], c: 0x2f4a34, r: 0.9, tone: 0.2, jit: 0.4 }); sh.add(GEO.cyl(3, 2.4, 5, 7), { pos: [x, 2.5, Z1 + 26], c: 0xb8643a, tone: 0.15 }); }
    bake.push({ p: [DOOR.uc, DOOR.vA + 6, Z1 - 6], c: lin(0xffd0b0), k: 1.0, rad: 28 }, { p: [DOOR.uc, 3, Z1 - 14], c: lin(0xffc8a0), k: 0.55, rad: 24 }, { p: [DOOR.uc - 40, 30, Z1 + 26], c: sunC, k: 1.4, rad: 44 }, { p: [DOOR.uc, 4, Z1 + 16], c: sunC, k: 1.2, rad: 30 });
    wet.push({ p: [DOOR.uc, DOOR.vA + 8, Z1 + 8], r: 11, c: lin(0xffc8a8, 1.3) }, { p: [DOOR.uc, 16, Z1 + 8], r: 10, c: lin(0xffd0a8, 1.0) });
    rays.glow([DOOR.uc, DOOR.vA - 6, Z1 + 2], 46, lin(0xffc8a0), 0.08);
    bougainvillea(fo, DOOR.uc + 4, DOOR.vA + DOOR.hw + 6, Z1 - 1.8, 380, DOOR.hw * 0.9, 26, 1.6, rd, M.flowerGlow, 1.8);
    vine(fo, DOOR.uc - DOOR.hw - 3, DOOR.vA + 6, Z1 - 1.8, 24, 2, 30, 1.2, rd, M.leafGlow);
  }

  // ------------------------------------------------------------------ the arcade: stone arches on piers along x 52..60, the window aisle behind
  const wA = (u, v, d) => [ARC.x - ARC.hw - d, v, u], eA = (u, v, d) => [ARC.x + ARC.hw + d, v, u];
  { const keepA = (m) => (u, v) => !ARCS.some((a) => inArch(u, v, a, m));
    sh.face = [ARC.x - 100, 30, ZM];
    blocks(sh, wA, AZ0, Z1, 0, SB, { keep: keepA(2.6), rowH: 4.4, minW: 3.5, maxW: 8, pal: STONE, relief: 0.5, seed: 501 });
    blocks(sh, wA, AZ0, Z1, SB, WH, { keep: keepA(2.6), rowH: 4.6, minW: 4, maxW: 11, pal: MASON, relief: 0.4, seed: 502 });
    backing(sh, wA, AZ0, Z1, 0, WH, keepA(1.2), 5);
    ARCS.forEach((a, k) => archE(sh, wA, a, { ring: 3.4, depth: ARC.hw * 2, proud: 1.1, pal: STONE, n: 15, seed: 540 + k, back2: true, block: 4.4 }));
    sh.face = [ARC.x + 100, 30, ZM];
    blocks(sh, eA, AZ0, Z1, 0, SB, { keep: keepA(2.6), rowH: 4.4, minW: 3.5, maxW: 8, pal: STONE, relief: 0.5, seed: 503 });
    blocks(sh, eA, AZ0, Z1, SB, WH, { keep: keepA(2.6), rowH: 4.6, minW: 4, maxW: 11, pal: MASON, relief: 0.4, seed: 504 });
    backing(sh, eA, AZ0, Z1, 0, WH, keepA(1.2), 5);
    // the arcade's open end: the first pier's north face, the whole height of the room (its banner faces the hole)
    const nP = (u, v, d) => [u, v, AZ0 - d]; sh.face = [ARC.x, 30, AZ0 - 100];
    blocks(sh, nP, ARC.x - ARC.hw, ARC.x + ARC.hw, 0, SB, { rowH: 4.4, minW: 3, maxW: 5, pal: STONE, relief: 0.5, seed: 505 });
    blocks(sh, nP, ARC.x - ARC.hw, ARC.x + ARC.hw, SB, WH, { rowH: 4.6, minW: 3, maxW: 5.5, pal: MASON, relief: 0.4, seed: 506 });
    backing(sh, nP, ARC.x - ARC.hw, ARC.x + ARC.hw, 0, WH, null);
    for (const [xa, s2] of [[ARC.x - ARC.hw, -1], [ARC.x + ARC.hw, 1]]) sh.quad([xa, 0, AZ0], [xa, WH, AZ0], [xa, WH, AZ0 + 0.6], [xa, 0, AZ0 + 0.6], { c: STONE[1], r: 0.9, tone: 0.1, face: [xa + s2 * 50, 30, AZ0] });
    sh.face = IN;
    // impost mouldings where the arches spring, a cornice under the beams, a plinth
    for (const z of PIERZ) { sm.add(GEO.cbox(ARC.hw * 2 + 2.4, 1.6, PD * 2 + 2.4, 0.3), { pos: [ARC.x, ARC.spring - 0.2, z], c: STONE[2], r: 0.85, tone: 0.14, jit: 0.08 }); sm.add(GEO.cbox(ARC.hw * 2 + 1.6, 1.8, PD * 2 + 1.6, 0.3), { pos: [ARC.x, 0.9, z], c: STONE[3], r: 0.85, tone: 0.14, jit: 0.08 }); OCC.push([ARC.x, z, 5]); }
    for (let z = AZ0; z < Z1 - 0.1; z += 15) for (const s of [-1, 1]) sh.add(GEO.cbox(1.8, 1.8, Math.min(15, Z1 - z) - 0.1, 0.3), { pos: [ARC.x + s * (ARC.hw + 0.7), WH - 0.6, z + Math.min(15, Z1 - z) / 2], c: STONE[(rd() * 5) | 0], r: 0.88, tone: 0.12, jit: 0.1 });
    // bougainvillea spilling over every arch on the aisle side (the run sees these on his left all the way down), vines between
    ARCS.forEach((a, k) => {
      const side = k % 2 ? 1 : -1, top = a.vA + a.hw;
      bougainvillea(fo, ARC.x - ARC.hw - 1.4, top + 4, a.uc + side * a.hw * 0.25, 230, 1.5, 20, a.hw * 0.75, rd, M.flowerGlow, 1.5);
      bougainvillea(fo, ARC.x - ARC.hw - 1.4, top - 4, a.uc + side * (a.hw + 1), 110, 1.4, 26, 3.2, rd, M.flowerGlow, 1.4);
      vine(fo, ARC.x - ARC.hw - 1.2, top + 2, a.uc - side * a.hw * 0.6, 18, 1, 14, 5, rd, M.leafGlow);
    });
  }
  /** a deep green banner hung from an iron rod on a face looking -z (towards the hole): swallow-tailed, gold fringe, a gold bunch of grapes (dining18: the old red banner with crossed cutlery read as a hammer and sickle from far off) */
  const banner = (x, z, top = 41, W = 9, H = 20) => {
    const o = (u, v, d = 0) => [x + u, top - v, z - d - 0.12 * Math.sin(u * 0.9) - 0.15 * Math.sin(v * 0.5 + u)];
    sm.add(GEO.cyl(0.3, 0.3, W + 3, 6), { pos: [x, top + 0.5, z - 0.3], rot: [0, 0, PI / 2], ...IRON }); for (const s of [-1, 1]) sm.add(GEO.ico(0.55, 0), { pos: [x + s * (W / 2 + 1.6), top + 0.5, z - 0.3], c: 0xc8962e, m: 0.9, r: 0.3 });
    const nu = 4, nv = 5, tail = (u) => H + 2.5 - 3 * Math.abs(Math.abs(u) / (W / 2) - 0.5) * 2;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u0 = -W / 2 + i * W / nu, u1 = u0 + W / nu, v0 = j * H / nv, v1 = v0 + H / nv, vb0 = j === nv - 1 ? tail(u0) : v1, vb1 = j === nv - 1 ? tail(u1) : v1;
      cl.quad(o(u0, v0), o(u1, v0), o(u1, vb1), o(u0, vb0), { c: j % 2 ? 0x1f4a36 : 0x1a4030, r: 0.85, tone: 0.12, split: 0.06, face: [x, top - 10, z - 50] });
    }
    for (let i = 0; i < 12; i++) { const u = -W / 2 + (i + 0.5) * W / 12; cl.add(GEO.cone(0.32, 1.3, 4), { pos: o(u, tail(u) + 0.5, 0.05), rot: [PI, 0, 0], c: 0xd8a838, m: 0.6, r: 0.4, tone: 0.2 }); }
    cl.quad(o(-W / 2, 0.2, 0.05), o(W / 2, 0.2, 0.05), o(W / 2, 1.0, 0.05), o(-W / 2, 1.0, 0.05), { c: 0xd8a838, m: 0.6, r: 0.4, tone: 0.15, face: [x, top, z - 50] });
    const k = W / 9, cy = H * 0.47, G = { c: 0xe0b040, m: 0.7, r: 0.35, tone: 0.15, e: 0.15, face: [x, top - cy, z - 50] }, gp = (pts) => cl.poly(pts.map(([u, v]) => o(u * k, cy + v * k, 0.15)), G);
    // the house's sign: a bunch of grapes in gold (round berries, 4-3-2-1, a stalk and one leaf) - nothing crossed, nothing red
    const disc = (cu, cv, r) => gp(Array.from({ length: 7 }, (_, q) => [cu + Math.cos(q * TAU / 7 + 0.3) * r, cv + Math.sin(q * TAU / 7 + 0.3) * r]));
    [4, 3, 2, 1].forEach((n, row) => { for (let q = 0; q < n; q++) disc((q - (n - 1) / 2) * 1.32, -1.3 + row * 1.16, 0.62); });
    gp([[-0.16, -3.6], [0.16, -3.6], [0.16, -2.0], [-0.16, -2.0]]); gp([[0.1, -3.2], [1.3, -4.3], [2.6, -3.6], [2.3, -2.5], [1.0, -2.3]]);
    bake.push({ p: [x, top - H * 0.5, z - 5], c: warm, k: 0.35, rad: 9 });
  };
  for (const z of [PIERZ[0], PIERZ[2], PIERZ[4]]) banner(ARC.x, z - PD - 0.2, 28.6, 7, 17);      // on the arcade's piers, facing up the hall (his way)
  banner(DOOR.uc - DOOR.hw - 15, Z1 - 0.5, 50, 9, 21); banner(DOOR.uc + DOOR.hw + 15, Z1 - 0.5, 50, 9, 21);        // either side of the front door

  // ------------------------------------------------------------------ overhead: heavy timber beams on stone corbels, joists, dark boards
  sh.face = [20, 0, ZM];
  for (let z = Z0; z < Z1 - 0.1; z += 9) for (let x = X0; x < X1 - 0.1; x += 13.6) { const xb = Math.min(X1, x + 13.6), zb = Math.min(Z1, z + 9); sh.quad([x, CEIL, z], [xb, CEIL, z], [xb, CEIL, zb], [x, CEIL, zb], { c: [0x3a2618, 0x44291b, 0x32211a, 0x4a2e1e][(rd() * 4) | 0], r: 0.9, tone: 0.2 }); }
  // the wall plate: the walls stop at WH, under the beams; close them up to the boards (else the evening sky shows through between the beams)
  const plate = (ax, az, bx, bz, n, face) => { for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, xa = ax + (bx - ax) * t0, za = az + (bz - az) * t0, xb = ax + (bx - ax) * t1, zb = az + (bz - az) * t1; sh.quad([xa, WH - 0.8, za], [xb, WH - 0.8, zb], [xb, CEIL + 0.3, zb], [xa, CEIL + 0.3, za], { c: [0x3a2618, 0x30201a][i % 2], r: 0.9, tone: 0.2, face }); } };
  plate(X0, Z0 - 0.3, X1, Z0 - 0.3, 14, [20, 77, Z0 + 100]); plate(X0, Z1 + 0.3, X1, Z1 + 0.3, 14, [20, 77, Z1 - 100]);
  plate(X0 - 0.3, Z0, X0 - 0.3, Z1, 28, [X0 + 100, 77, ZM]); plate(X1 + 0.3, Z0, X1 + 0.3, Z1, 28, [X1 - 100, 77, ZM]);
  for (const z of BEAMZ) {
    for (let i = 0; i < 4; i++) { const xa = X0 + i * (X1 - X0) / 4, xb = xa + (X1 - X0) / 4; sh.add(GEO.cbox(xb - xa + 0.2, 6.2, 4.8, 0.6), { pos: [(xa + xb) / 2, WH + 3.1 + 0.25 * Math.sin(z + i), z], rot: [0.02 * Math.sin(z * 3 + i), 0, 0.012 * Math.sin(z + i * 2)], c: WOOD_D, c2: 0x5e3c24, r: 0.85, tone: 0.22, jit: 0.35 }); }
    for (const x of [X0 + 1.4, X1 - 1.4]) sh.add(GEO.cbox(3.6, 4.4, 6.2, 0.4), { pos: [x, WH - 2.2, z], c: STONE[(rd() * 5) | 0], r: 0.9, tone: 0.14, jit: 0.15 });
  }
  for (let i = 0; i < BEAMZ.length - 1; i++) { const za = BEAMZ[i] + 2.4, zb = BEAMZ[i + 1] - 2.4; for (let x = X0 + 8; x < X1 - 4; x += 12) sh.add(GEO.box(2.2, 2.4, zb - za), { pos: [x, CEIL - 1.2, (za + zb) / 2], c: [WOOD_D, 0x553522][(i + ((x / 12) | 0)) % 2], r: 0.88, tone: 0.2, jit: 0.12 }); }
  for (const [x, s] of [[X0, 1], [X1, -1]]) for (let z = Z0; z < Z1 - 0.1; z += 15) sh.add(GEO.cbox(2.6, 1.8, Math.min(15, Z1 - z) - 0.1, 0.3), { pos: [x + s * 1.1, WH - 0.4, z + Math.min(15, Z1 - z) / 2], c: STONE[(rd() * 5) | 0], r: 0.88, tone: 0.12, jit: 0.1 });
  sh.face = IN;

  // ------------------------------------------------------------------ lights: chandeliers, wall lanterns
  for (const [x, z, r, y] of CHAND) {
    const R2 = r * 0.55, hang = CEIL - y - 4;
    sm.add(GEO.torus(r, 0.34, 4, 18), { pos: [x, y, z], rot: [PI / 2, 0, 0], ...IRON });
    sm.add(GEO.torus(R2, 0.24, 4, 12), { pos: [x, y + 3.2, z], rot: [PI / 2, 0, 0], ...IRON });
    sm.add(GEO.cyl(0.35, 0.5, 6, 6), { pos: [x, y + 1.6, z], ...IRON }); sm.add(GEO.ico(0.9, 0), { pos: [x, y - 1.6, z], ...IRON }); sm.add(GEO.cone(0.5, 1.6, 5), { pos: [x, y - 3, z], rot: [PI, 0, 0], ...IRON });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; sm.add(GEO.box(0.16, hang, 0.16), { pos: [x + Math.cos(a) * r * 0.3, y + 4 + hang / 2, z + Math.sin(a) * r * 0.3], rot: [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08], c: 0x1c1a20, tone: 0 }); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; sm.add(GEO.box(0.22, 0.22, r), { pos: [x + Math.cos(a) * r / 2, y + 1.6, z + Math.sin(a) * r / 2], rot: [0, -a, 0.4], ...IRON }); }
    const n = Math.round(r * 1.6);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      sm.add(GEO.cyl(0.5, 0.36, 0.5, 5), { pos: [px, y + 0.4, pz], ...IRON });
      sm.add(GEO.cyl(0.3, 0.3, 1.7, 5), { pos: [px, y + 1.5, pz], c: 0xf4ead0, e: 0.7, r: 0.6, tone: 0.06 });
      flames.push({ x: px, y: y + 2.4, z: pz, s: 0.46, h: 2.2 });
    }
    bake.push({ p: [x, y + 1, z], c: warm, k: 1.6, rad: 18 }, { p: [x, y - 22, z], c: warm, k: 0.55, rad: 34 }, { p: [x, CEIL - 6, z], c: warm, k: 0.8, rad: 14 }, { p: [x, CEIL - 14, z], c: warm, k: 0.45, rad: 34 });
    wet.push({ p: [x, y + 2.5, z], r: r * 0.85, c: lin(0xffa040, 2.6) }); for (let i = 0; i < 6; i++) oven('dining', 'chandelier', [x + Math.cos(i * 1.047) * r, y + 3, z + Math.sin(i * 1.047) * r], r / 10, { r: 1.4 });
    rays.glow([x, y + 2.4, z], r * 3.4, wc, 0.24); rays.glow([x, y + 2, z], r * 1.5, lin(0xffc070), 0.38);
    practicals.push({ x, y: y - 5, z, color: 0xffb877, intensity: 700, flicker: 0.05, keep: true, group: 'dining' });
  }
  for (const [x, y, z, dx, dz] of LANT) {
    const px = x + dx * 2.1, pz = z + dz * 2.1;
    sm.add(GEO.box(dx ? 2.6 : 0.3, 0.3, dz ? 2.6 : 0.3), { pos: [x + dx * 1.1, y + 2.9, z + dz * 1.1], ...IRON });
    sm.add(GEO.cyl(1.05, 1.4, 3.0, 6, true), { pos: [px, y, pz], c: 0xffb060, c2: 0xffd090, e: 2.4, r: 0.6, tone: 0.25, pair: false }); sm.add(GEO.ico(0.55, 0), { pos: [px, y, pz], c: 0xffe0a8, e: 12, tone: 0.05 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sm.add(GEO.box(0.16, 3.1, 0.16), { pos: [px + Math.cos(a) * 1.25, y, pz + Math.sin(a) * 1.25], ...IRON }); }
    sm.add(GEO.cone(1.9, 1.6, 6), { pos: [px, y + 2.3, pz], ...IRON }); sm.add(GEO.cyl(1.5, 1.1, 0.4, 6), { pos: [px, y - 1.7, pz], ...IRON }); sm.add(GEO.ico(0.35, 0), { pos: [px, y + 3.3, pz], ...IRON });
    bake.push({ p: [px + dx * 1.5, y - 0.5, pz + dz * 1.5], c: warm, k: 1.6, rad: 11 }, { p: [px + dx * 5, 4, pz + dz * 5], c: warm, k: 0.4, rad: 14 });
    wet.push({ p: [px, y, pz], r: 1.7, c: lin(0xffa040, 2.4) }); oven('dining', 'lantern', [px, y, pz], 1, { r: 1.1 }); rays.glow([px, y, pz], 10, wc, 0.22); rays.glow([px, y, pz], 3.4, lin(0xffd090), 0.42);
    practicals.push({ x: px + dx * 2, y: y - 1, z: pz + dz * 2, color: 0xffc890, intensity: 180, flicker: 0.1, keep: true, group: 'dining' });
  }

  // ------------------------------------------------------------------ the tables, the chairs, what is on them
  const T = DINE, tables = [];
  const chair = (b, x, z, h) => {            // red velvet on a gilt frame; h = heading (faces the table)
    b.push([x, 0, z], [0, h, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(GEO.cyl(0.3, 0.22, T.SEAT_TOP - 0.9, 4, true), { pos: [sx * 2.55, (T.SEAT_TOP - 0.9) / 2, sz * 2.55], rot: [sz * 0.06, 0, -sx * 0.06], ...GILT });
    b.add(GEO.box(T.SEAT_W + 0.4, 0.6, T.SEAT_D + 0.4), { pos: [0, T.SEAT_TOP - 1.15, 0], ...GILT });
    b.add(GEO.cbox(T.SEAT_W, 0.9, T.SEAT_D, 0.35), { pos: [0, T.SEAT_TOP - 0.45, 0.1], c: VELVET, c2: VELVET_L, r: 0.75, tone: 0.14, jit: 0.04 });
    for (const sx of [-1, 1]) b.add(GEO.cyl(0.28, 0.3, T.BACK_TOP - T.SEAT_TOP + 0.6, 4, true), { pos: [sx * 2.7, (T.BACK_TOP + T.SEAT_TOP) / 2 - 0.6, -3.0], rot: [-0.1, 0, 0], ...GILT });
    b.add(GEO.cbox(5.0, 6.0, 0.9, 0.4), { pos: [0, T.SEAT_TOP + 4.6, -3.05], rot: [-0.1, 0, 0], c: VELVET, c2: VELVET_L, r: 0.75, tone: 0.14 });
    b.add(GEO.box(6.2, 0.9, 0.9), { pos: [0, T.BACK_TOP - 0.3, -3.55], rot: [-0.1, 0, 0], ...GILT });
    b.add(GEO.cone(0.45, 0.8, 4), { pos: [0, T.BACK_TOP + 0.5, -3.6], ...GILT });
    b.pop();
  };
  const glass = (sm, x, y, z, wine) => {
    sm.add(GEO.cyl(0.45, 0.5, 0.08, 6, true), { pos: [x, y + 0.04, z], c: 0xd8e0ea, r: 0.15, m: 0.5, e: 0.1, tone: 0.1 });
    sm.add(GEO.cyl(0.06, 0.06, 1.0, 3, true), { pos: [x, y + 0.55, z], c: 0xd8e0ea, r: 0.15, m: 0.5, e: 0.1 });
    sm.add(GEO.lathe([[0.15, 0], [0.5, 0.25], [0.6, 0.9], [0.5, 1.45]], 6), { pos: [x, y + 1.05, z], c: 0xe8eef4, r: 0.1, m: 0.6, e: 0.18, tone: 0.15, pair: false });
    if (wine) sm.add(GEO.cyl(0.55, 0.32, 0.55, 6), { pos: [x, y + 1.42, z], c: 0x6a0a18, c2: 0x9a1424, r: 0.1, e: 0.15, tone: 0.1 });
  };
  const flowers = (sm, x, y, z, s) => {
    sm.add(GEO.lathe([[0, 0], [0.55, 0], [0.75, 0.9], [0.4, 1.7], [0.5, 2.0]], 6), { pos: [x, y, z], scale: s, c: 0xc8b49a, r: 0.3, tone: 0.15 });
    for (let i = 0; i < 8; i++) { const a = rd() * TAU, rr = rd() * 1.1 * s, h = (2.2 + rd() * 1.4) * s; sm.push([x + Math.cos(a) * rr, y + h, z + Math.sin(a) * rr], [rd() * 6, rd() * 6, rd() * 6], (0.6 + 0.4 * rd()) * s); sm.quad([0, 0, 0], [0.9, 0.25, 0.5], [0.35, 0.2, 1.3], [-0.6, 0.3, 0.6], { c: PINK[(rd() * 5) | 0], e: 0.25, r: 0.6, tone: 0.25, split: 0.12, face: [0, 10, 0] }); sm.pop(); }
    for (let i = 0; i < 3; i++) leaf(sm, [x, y + 1.9 * s, z], rd() * TAU, 0.6 + rd() * 0.6, 1.4 * s, 0x3f7a2a, 0.4);
  };
  const candleAt = (x, y, z, n = 1, sm = sm0) => {
    sm.add(GEO.lathe([[0, 0], [0.7, 0], [0.4, 0.3], [0.2, 1.4], [0.55, 1.6], [0.5, 1.8]], 6), { pos: [x, y, z], ...BRASS });
    for (let i = 0; i < n; i++) { const dx = n > 1 ? (i - (n - 1) / 2) * 0.9 : 0; sm.add(GEO.cyl(0.24, 0.26, 2.4, 5), { pos: [x + dx, y + 3.0, z], c: 0xf6ecd8, e: 0.5, r: 0.6, tone: 0.06 }); flames.push({ x: x + dx, y: y + 4.25, z, s: 0.38, h: 2.1 }); }
    rays.glow([x, y + 4.5, z], 4.6, lin(0xffb060), 0.34);
  };
  const plateAt = (sm, x, y, z, k) => {
    sm.add(GEO.cyl(1.65, 1.2, 0.22, 9), { pos: [x, y + 0.11, z], c: 0xf4efe6, r: 0.25, tone: 0.06 });
    const food = [0xd8a040, 0xc84a2a, 0xe8d090, 0x8a5a2a][k % 4]; sm.add(GEO.ico(0.8, 0), { pos: [x, y + 0.45, z], scale: [1, 0.45, 1], rot: [0, k, 0], c: food, r: 0.6, tone: 0.2 });
  };
  const isActor = (w) => /^a(\.|$)/.test(w || '');
  /** a round table's cloth: a long red skirt to the floor, a white square topper over it (its corners hang lower), the white top */
  const clothOn = (cl, x, z, rot) => {
    const R = T.R, top = T.TABLE_H;
    drape(cl, x, z, top + 0.05, R + 0.15, () => top + 0.05 - T.HEM, { c: SKIRT, c2: SKIRT_L, n: 22, rows: 3, folds: 9, fold: 0.5, flare: 0.9, ph: x });
    const S = R * 1.25, ext = (a) => S / Math.max(Math.abs(Math.cos(a - rot)), Math.abs(Math.sin(a - rot)));
    drape(cl, x, z, top + 0.18, R + 0.3, (a) => Math.max(0.6, Math.min(ext(a), S * 1.42) - R) * 1.05, { c: LINEN, c2: 0xfaf6ee, n: 24, rows: 2, folds: 8, fold: 0.22, flare: 0.35, ph: z });
    for (let i = 0; i < 14; i++) { const a0 = i / 14 * TAU, a1 = (i + 1) / 14 * TAU; cl.tri([x, top + 0.2, z], [x + Math.sin(a0) * (R + 0.3), top + 0.18, z + Math.cos(a0) * (R + 0.3)], [x + Math.sin(a1) * (R + 0.3), top + 0.18, z + Math.cos(a1) * (R + 0.3)], { c: LINEN, r: 0.8, tone: 0.05, face: [x, 100, z] }); }
  };
  const bottleAt = (sm, x, y, z, k = 0) => sm.add(GEO.lathe([[0, 0], [0.72, 0], [0.78, 2.7], [0.32, 3.7], [0.28, 4.7], [0.38, 4.8]], 6), { pos: [x, y, z], scale: 0.95, c: k % 2 ? 0x2a3a22 : 0x4a1420, r: 0.12, tone: 0.2 });
  const dynJobs = [];
  for (const t of TABLES) {
    const { x, z } = t, R = T.R, top = T.TABLE_H, rot = hash(x, z) * 0.6, fb = fu[band(z)], cl = tb[band(z)], sm = cl;
    if (!t.dyn) clothOn(cl, x, z, rot);
    OCC.push([x, z, R + 1.5]);
    if (!t.dyn) blobs.push({ x, y: 0, z, rx: R + 2.4, rz: R + 2.4, k: 0.55 });
    const tt = { id: t.id, x, z, r: R, rot, dyn: !!t.dyn, seats: [] };
    t.a.forEach((a, i) => {
      const cx = x + Math.sin(a) * T.CHAIR_R, cz = z + Math.cos(a) * T.CHAIR_R, h = Math.atan2(x - cx, z - cz), who = t.who[i] || '';
      if (isActor(who)) dynJobs.push({ id: `${t.id}.${i + 1}`, x: cx, z: cz, h }); else chair(fb, cx, cz, h);
      const px = x + Math.sin(a) * (R - 2.3), pz = z + Math.cos(a) * (R - 2.3);
      if (!t.dyn) { plateAt(sm, px, top + 0.2, pz, i + ((x * 3) | 0)); glass(sm, x + Math.sin(a + 0.45) * (R - 1.6), top + 0.2, z + Math.cos(a + 0.45) * (R - 1.6), (i + ((z | 0))) % 3 !== 0); }
      tt.seats.push({ id: `${t.id}.${i + 1}`, x: +cx.toFixed(2), z: +cz.toFixed(2), a, heading: +h.toFixed(3), seatY: T.SEAT_TOP, who, actor: isActor(who), role: isActor(who) ? who.slice(2) : '' });
    });
    if (!t.dyn) {
      candleAt(x + 0.8, top + 0.2, z - 0.6, t.a.length > 3 ? 3 : 1, sm); flowers(sm, x - 1.2, top + 0.2, z + 0.9, 0.9);
      bottleAt(sm, x + 1.6, top + 0.2, z + 1.8, (x + z) | 0);
    }
    bake.push({ p: [x + 0.8, top + 4.5, z - 0.6], c: candle, k: 0.8, rad: 7 }); if (!t.dyn) oven('dining', 'candle', [x + 0.8, top + 4.6, z - 0.6], t.a.length > 3 ? 1.4 : 0.8, { r: 0.8 });
    tables.push(tt);
  }
  // the long banquet table by the west wall (a family party): trestles, a white cloth hanging half way down its long sides (open
  // at the ends: the rat runs in under it at one end and out at the other, the whole length between two rows of shoes)
  { const { x, z0, z1, hw, seatOut, n } = PLAN.long, top = T.TABLE_H, zc = (z0 + z1) / 2, len = z1 - z0, fb = fu[band(zc)], cl = tb[band(zc)], sm = cl;
    fb.add(GEO.box(hw * 2, 0.7, len), { pos: [x, top - 0.38, zc], c: WOOD_D, c2: WOOD, r: 0.7, tone: 0.2 });
    for (let i = 0; i < 6; i++) { const z = z0 + 4 + i * (len - 8) / 5; for (const s of [-1, 1]) fb.add(GEO.cbox(1.0, top - 0.7, 1.0, 0.2), { pos: [x + s * (hw - 0.8), (top - 0.7) / 2, z], c: WOOD_D, c2: WOOD, r: 0.75, tone: 0.2 }); fb.add(GEO.box(hw * 2 - 1.6, 0.9, 0.7), { pos: [x, top - 1.2, z], c: WOOD_D, r: 0.8, tone: 0.2 }); }
    for (const s of [-1, 1]) fb.add(GEO.box(0.6, 1.3, len - 6), { pos: [x + s * (hw - 0.8), top - 1.35, zc], c: WOOD_D, r: 0.8, tone: 0.2 });
    const nseg = 30, hem = (i, s) => top - 3.6 - 0.7 * Math.sin(i * 1.3 + s) - 0.4 * Math.sin(i * 0.37 + 2 * s), out = (i, s) => hw + 0.55 + 0.4 * Math.sin(i * 2.1 + s * 1.7);
    for (let i = 0; i < nseg; i++) {
      const za = z0 - 0.8 + i * (len + 1.6) / nseg, zb = z0 - 0.8 + (i + 1) * (len + 1.6) / nseg;
      cl.quad([x - hw - 0.2, top + 0.14, za], [x + hw + 0.2, top + 0.14, za], [x + hw + 0.2, top + 0.14, zb], [x - hw - 0.2, top + 0.14, zb], { c: LINEN, r: 0.8, tone: 0.05, face: [x, 100, zc] });
      for (const s of [-1, 1]) cl.quad([x + s * (hw + 0.2), top + 0.14, za], [x + s * (hw + 0.2), top + 0.14, zb], [x + s * out(i + 1, s), hem(i + 1, s), zb], [x + s * out(i, s), hem(i, s), za], { c: i % 2 ? LINEN : 0xe6dfd2, r: 0.85, tone: 0.08, split: 0.05, face: [x + s * 100, 8, zc] });
    }
    for (const [ze, s] of [[z0 - 0.8, -1], [z1 + 0.8, 1]]) cl.quad([x - hw - 0.2, top + 0.14, ze], [x + hw + 0.2, top + 0.14, ze], [x + hw + 0.3, top - 1.5, ze + s * 0.3], [x - hw - 0.3, top - 1.5, ze + s * 0.3], { c: 0xe6dfd2, r: 0.85, tone: 0.06, face: [x, 8, ze + s * 100] });
    cl.quad([x - 1.6, top + 0.2, z0 - 0.6], [x + 1.6, top + 0.2, z0 - 0.6], [x + 1.6, top + 0.2, z1 + 0.6], [x - 1.6, top + 0.2, z1 + 0.6], { c: SKIRT, r: 0.85, tone: 0.1, face: [x, 100, zc] });      // a red runner down the middle
    const tt = { id: 'L', x, z: zc, r: hw, long: true, x0: x - hw, x1: x + hw, z0, z1, rot: 0, dyn: false, seats: [] };
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const cz = z0 + 5 + i * (len - 10) / (n - 1), cx = x + s * seatOut, h = -s * PI / 2, who = s > 0 && i === n - 1 ? 'a.mother' : s > 0 && i === n - 2 ? 'a.father' : hash(cx * 0.7, cz * 0.3) < 0.85 ? 'd' : '';
      if (isActor(who)) dynJobs.push({ id: `L.${tt.seats.length + 1}`, x: cx, z: cz, h }); else chair(fb, cx, cz, h);
      plateAt(sm, x + s * (hw - 2.2), top + 0.16, cz, i + (s > 0 ? 2 : 0)); glass(sm, x + s * (hw - 1.5), top + 0.16, cz + 2.2, (i + (s > 0 ? 1 : 0)) % 3 !== 0);
      tt.seats.push({ id: `L.${tt.seats.length + 1}`, x: cx, z: +cz.toFixed(2), a: s > 0 ? PI / 2 : -PI / 2, heading: h, seatY: T.SEAT_TOP, who, actor: isActor(who), role: isActor(who) ? who.slice(2) : '', side: s });
    }
    for (let i = 0; i < 3; i++) { const z = z0 + 11 + i * (len - 22) / 2; candleAt(x, top + 0.2, z, 3, sm); flowers(sm, x + (i % 2 ? 0.6 : -0.6), top + 0.2, z + 7, 1.0); bottleAt(sm, x - 0.5, top + 0.2, z - 6, i); bake.push({ p: [x, top + 4.5, z], c: candle, k: 0.9, rad: 9 }); oven('dining', 'candle', [x, top + 4.6, z], 1.4, { r: 0.8 }); }
    for (let z = z0 + 4; z < z1; z += 9) OCC.push([x, z, hw + 1.5]);
    for (let z = z0 + 3; z < z1; z += 9) bake.push({ p: [x, 2.6, z], c: candle, k: 0.8, rad: 12 });      // (v36) the floor's warm bounce under the cloth: the rat and the baby are READ in there
    blobs.push({ x, y: 0, z: zc, rx: hw + 2.6, rz: len / 2 + 2.5, k: 0.6 });
    tables.push(tt);
  }
  // ---- along his way: what a busy room leaves about (all static, baked with the rest)
  const napkin = (x, z, a, k = 1) => { cl.push([x, 0.06, z], [0, a, 0], k); cl.quad([-1.3, 0, -1.1], [1.2, 0.02, -1.3], [1.4, 0.3, 0.2], [-1.1, 0.02, 0.9], { c: LINEN, r: 0.85, tone: 0.1, split: 0.1, face: [0, 100, 0] }); cl.quad([-1.1, 0.03, 0.9], [1.4, 0.32, 0.2], [0.9, 0.05, 1.5], [-0.4, 0.04, 1.6], { c: 0xe2dbd0, r: 0.85, tone: 0.1, split: 0.1, face: [0, 100, 0] }); cl.pop(); };
  for (const [x, z, a] of [[AISLE + 10.5, 348, 0.4], [AISLE - 10, 377, 2.1], [12, PLAN.zB + 10.5, 1.2], [-9, PLAN.zB - 10.2, 4.0], [-24, PLAN.zB + 11, 0.3], [-10, PLAN.zD + 10.5, 2.6], [14, PLAN.zD - 10.4, 5.1], [35, 524, 1.0], [20, 543, 3.3]]) napkin(x, z, a);      // (v73: by the tables' feet, where they were dropped - none of them out beside his lanes, where a white thing on the tiles reads as something in his way)
  /** a wine cooler on its stand: a silver bucket, ice, the neck of a bottle */
  const cooler = (x, z) => {
    const b = fu[band(z)];
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; b.add(GEO.cyl(0.16, 0.16, 7.6, 4), { pos: [x + Math.cos(a) * 1.2, 3.7, z + Math.sin(a) * 1.2], rot: [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16], ...IRON }); }
    b.add(GEO.torus(1.7, 0.16, 4, 10), { pos: [x, 7.3, z], rot: [PI / 2, 0, 0], ...IRON });
    sm.add(GEO.lathe([[0, 0], [1.5, 0], [2.1, 3.4], [2.25, 3.5]], 10), { pos: [x, 6.6, z], c: 0xc8ccd4, m: 0.9, r: 0.25, tone: 0.2, hue: 0.1, pair: false });
    for (let i = 0; i < 5; i++) sm.add(GEO.ico(0.5, 0), { pos: [x + Math.cos(i * 1.9) * 1.1, 9.9, z + Math.sin(i * 1.9) * 1.1], c: 0xdfeaf2, r: 0.1, e: 0.12, tone: 0.2 });
    sm.add(GEO.lathe([[0, 0], [0.72, 0], [0.78, 2.7], [0.32, 3.7], [0.28, 4.7], [0.38, 4.8]], 6), { pos: [x + 0.3, 8.2, z], rot: [0.3, 0, 0.2], c: 0x2a3a22, r: 0.12, tone: 0.2 });
    OCC.push([x, z, 2.2]); blobs.push({ x, y: 0, z, rx: 2.6, rz: 2.6, k: 0.5 }); props.coolers.push({ x, z, r: 2.2 });
  };
  const props = { coolers: [], pots: [] };
  cooler(AISLE - 8.2, 346); cooler(-12, PLAN.zB + 8.5); cooler(PLAN.long.x + 13.5, PLAN.long.z1 + 4); cooler(AISLE + 9.5, 512);
  /** a big terracotta pot of bougainvillea */
  const pot = (x, z, s = 1) => {
    const b = fu[band(z)];
    b.add(GEO.lathe([[0, 0], [2.4, 0], [3.4, 4.8], [3.8, 5.0], [3.8, 5.8]], 9), { pos: [x, 0, z], scale: s, c: 0x9a4a2a, c2: 0xc06a3a, r: 0.85, tone: 0.16, jit: 0.06 });
    for (let i = 0; i < 26; i++) { const a = rd() * TAU, rr = rd() * 3.6 * s, h = (6 + rd() * 6.5) * s; leaf(fo, [x + Math.cos(a) * rr, h, z + Math.sin(a) * rr], a, -0.3 + rd() * 0.9, (2.0 + rd() * 1.4) * s, rd() < 0.5 ? 0x3f7a2a : 0x5a9a34, 0.42, 0.02); }
    for (let i = 0; i < 22; i++) { const a = rd() * TAU, rr = rd() * 3.8 * s, h = (7 + rd() * 6) * s; fo.push([x + Math.cos(a) * rr, h, z + Math.sin(a) * rr], [rd() * 6, rd() * 6, rd() * 6], (0.9 + 0.6 * rd()) * s); fo.quad([0, 0, 0], [0.9, 0.25, 0.5], [0.35, 0.2, 1.3], [-0.6, 0.3, 0.6], { c: PINK[(rd() * 5) | 0], e: 0.3, r: 0.6, tone: 0.25, split: 0.12, face: [0, 10, 0] }); fo.pop(); }
    OCC.push([x, z, 4 * s]); blobs.push({ x, y: 0, z, rx: 4.4 * s, rz: 4.4 * s, k: 0.6 }); props.pots.push({ x, z, r: 4 * s });
  };
  for (const z of [PIERZ[1], PIERZ[3]]) pot(ARC.x - ARC.hw - 3.2, z, 0.8);
  pot(X0 + 5, PLAN.zB - 2, 1); pot(X0 + 5, PLAN.zD + 6, 1); pot(AISLE + 19, Z1 - 5, 0.9); pot(AISLE - 24, Z1 - 4.5, 0.8);
  // the waiters' station on the arcade side, where he turns off the aisle: a dresser with stacked plates, glasses upside down, bottles, folded cloths
  { const x = ARC.x - ARC.hw - 3.4, z = PLAN.zB - 1.5, b = fu[band(z)];
    b.add(GEO.cbox(5.6, 9.6, 17, 0.35), { pos: [x, 4.8, z], c: WOOD_D, c2: WOOD, r: 0.7, tone: 0.2, jit: 0.06 }); b.add(GEO.box(6.2, 0.6, 17.6), { pos: [x, 9.9, z], c: WOOD, r: 0.6, tone: 0.15 });
    for (let i = 0; i < 3; i++) b.add(GEO.box(0.2, 7.4, 4.9), { pos: [x - 2.85, 4.6, z - 5.6 + i * 5.6], c: 0x3a2416, tone: 0.2 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6 - k * 2; i++) sm.add(GEO.cyl(1.7, 1.2, 0.22, 9), { pos: [x - 0.4, 10.3 + i * 0.26, z - 6 + k * 3.9], c: 0xf4efe6, r: 0.25, tone: 0.06 });
    for (let i = 0; i < 6; i++) glass(sm, x + 0.9 - (i % 2) * 1.6, 10.2, z + 0.6 + (i >> 1) * 1.5, false);
    for (let i = 0; i < 3; i++) bottleAt(sm, x - 0.6 + (i % 2) * 1.3, 10.2, z + 5.4 + i * 1.1, i);
    sm.add(GEO.cbox(2.6, 0.9, 3.2, 0.3), { pos: [x + 0.6, 10.65, z - 2.2], c: LINEN, r: 0.85, tone: 0.08 });
    candleAt(x - 1.2, 10.2, z + 3.6, 1); OCC.push([x, z - 5, 5], [x, z + 5, 5]); props.station = { x, z, w: 5.6, d: 17 };
  }

  // ------------------------------------------------------------------ by the hole: the barrel (his left), the fallen cheese board (his right), a crate, potted lemon trees
  { const bx = GAP.x + 11.5, bz = Z0 + 19, BS = 0.6, b = fu[0];                     // a wine barrel (a small one, 0.7 m) by the open first bay, the couple's table behind it
    b.push([bx, 0, bz], [0, 0, 0], BS);
    b.add(GEO.lathe([[0, 0], [4.2, 0], [5.2, 5], [5.2, 8], [4.2, 13], [0, 13]], 14), { pos: [0, 0, 0], rot: [0, 1.1, 0], c: 0x5a3a22, c2: WOOD, r: 0.75, tone: 0.24, jit: 0.15 });
    for (const h of [1.6, 3.6, 9.4, 11.4]) b.add(GEO.cyl(4.6 + 0.6 * Math.sin(h / 13 * PI), 4.6 + 0.6 * Math.sin(h / 13 * PI), 0.6, 14, true), { pos: [0, h, 0], ...IRON, c: 0x2a2428 });
    b.add(GEO.cyl(4.0, 4.0, 0.3, 14), { pos: [0, 13.05, 0], c: 0x6a4428, r: 0.8, tone: 0.2 });
    b.add(GEO.cyl(0.5, 0.5, 1.4, 6), { pos: [-3.9, 4.6, -3.0], rot: [0, 0.65, PI / 2], c: 0x8a6a48, tone: 0.2 });         // the tap
    b.pop();
    for (let i = 0; i < 3; i++) sm.add(GEO.lathe([[0, 0], [0.72, 0], [0.78, 2.7], [0.32, 3.7], [0.28, 4.7], [0.38, 4.8]], 6), { pos: [bx - 1.2 + i * 1.3, 13.2 * BS, bz + (i - 1) * 1.0], c: [0x2a3a22, 0x4a1420, 0x3a2a1a][i % 3], r: 0.12, tone: 0.2 });
    OCC.push([bx, bz, 5.5 * BS]); blobs.push({ x: bx, y: 0, z: bz, rx: 6.5 * BS, rz: 6.5 * BS, k: 0.75 }); props.barrel = { x: bx, z: bz, r: 5.3 * BS };
    // a crate and a second barrel on its side, against the wall in the window aisle behind
    b.push([66, 0, Z0 + 4.4], [0, 0.08, 0]); b.add(GEO.box(8, 6.4, 7), { pos: [0, 3.2, 0], c: 0x4a3020, tone: 0.2 }); for (let i = 0; i < 3; i++) b.add(GEO.box(8.4, 1.6, 7.4), { pos: [0, 1.0 + i * 2.2, 0], c: [WOOD, 0x8a6238, WOOD_L][i], c2: WOOD_L, r: 0.85, tone: 0.22, jit: 0.1 }); b.pop();
    b.add(GEO.lathe([[0, 0], [4.2, 0], [5.2, 5], [5.2, 8], [4.2, 13], [0, 13]], 12), { pos: [76, 4.6, Z0 + 5], rot: [0, 0, PI / 2], scale: 0.85, c: 0x5a3a22, c2: WOOD, r: 0.75, tone: 0.24, jit: 0.15 });
    props.crate = { x: 66, z: Z0 + 4.4 };
    // the cheese board that slid off a tray: the wedge, red grapes, crumbs, a vine leaf (on his right as he comes out)
    const cx = GAP.x - 5.4, cz = Z0 + 10.5; props.cheeseBoard = { x: cx, z: cz, r: 3.4 };      // (right of his centre line: the steering lanes only start past it, anchors.lanesFrom)
    b.add(GEO.cbox(6.2, 0.5, 4.2, 0.2), { pos: [cx - 0.4, 0.25, cz], rot: [0, -0.35, 0.03], c: WOOD_L, c2: 0xb88a58, r: 0.7, tone: 0.14 });
    cheeseWedge(sm, cx + 0.3, 0.5, cz + 0.2, PI - 0.9, 3.0, 2.3, 1.8, 7); cheeseWedge(sm, cx - 1.2, 0.01, cz + 2.4, 0.9, 1.6, 1.2, 0.9, 11);
    const grape = (gx, gy, gz, n, ax = -0.85, az = -0.53) => { for (let i = 0; i < n; i++) { const a = i * 2.4, l = i / n, rr = 1.05 * (1 - l) + 0.25, px = -az, pz = ax; sm.add(GEO.ico(0.66 + 0.1 * hash(i, gx), 1), { pos: [gx + ax * l * 3.2 + px * Math.cos(a) * rr, gy + 0.7 + Math.sin(a) * rr * 0.75 + (1 - l) * 0.35, gz + az * l * 3.2 + pz * Math.cos(a) * rr], c: [0x5a0c2a, 0x7a1636, 0x4a0a24][i % 3], c2: 0xc2405e, r: 0.14, tone: 0.22, pair: false }); } sm.add(GEO.cyl(0.08, 0.1, 1.3, 3), { pos: [gx - ax * 0.5, gy + 1.5, gz - az * 0.5], rot: [0, 0, 1.2], c: 0x5a4a22, tone: 0.2 }); };
    grape(cx - 1.2, 0.5, cz - 1.7, 16); grape(cx - 3.2, 0, cz + 0.2, 7, -0.4, 0.9);
    crumbs(sm, cx + 0.2, 0.02, cz + 2.0, 26, 2.0, rd);
    for (let i = 0; i < 3; i++) leaf(fo, [cx - 2.9, 1.8, cz - 1.4 + i * 0.9], 0.4 + i * 1.3, -0.3, 2.6, 0x4f8f2f, 0.5);
    // a potted lemon tree in the corner by the hole (the right edge of his first frame)
    const lemon = (lx, lz, s = 1) => {
      b.add(GEO.lathe([[0, 0], [2.6, 0], [3.6, 5.2], [4.0, 5.4], [4.0, 6.2]], 10), { pos: [lx, 0, lz], scale: s, c: 0x9a4a2a, c2: 0xc06a3a, r: 0.85, tone: 0.16, jit: 0.06 });
      b.add(GEO.cyl(0.4, 0.55, 9 * s, 5), { pos: [lx, 10 * s, lz], c: 0x5a4030, tone: 0.2 });
      for (let i = 0; i < 40; i++) { const a = rd() * TAU, rr = 1 + rd() * 5.5, h = (12 + rd() * 9) * s; leaf(fo, [lx + Math.cos(a) * rr * 0.6 * s, h, lz + Math.sin(a) * rr * 0.6 * s], a, -0.3 + rd() * 0.9, (2.4 + rd() * 1.6) * s, rd() < 0.5 ? 0x3f7a2a : 0x5a9a34, 0.42, 0.02); }
      for (let i = 0; i < 6; i++) sm.add(GEO.ico(0.75, 1), { pos: [lx + (rd() - 0.5) * 7 * s, (13 + rd() * 7) * s, lz + (rd() - 0.5) * 7 * s], scale: [1, 1.2, 1], c: 0xe8c42a, r: 0.4, tone: 0.15, e: 0.1 });
      OCC.push([lx, lz, 4.4 * s]); blobs.push({ x: lx, y: 0, z: lz, rx: 4.8 * s, rz: 4.8 * s, k: 0.6 });
    };
    lemon(GAP.x - 19, Z0 + 5);
    props.lemonTrees = [{ x: GAP.x - 19, z: Z0 + 5, r: 4.4 }];
    bake.push({ p: [GAP.x + 2, 6, Z0 + 12], c: warm, k: 0.7, rad: 14 });
  }
  // a sideboard by the north wall, west of the service door (seen when the lens looks back)
  { const x = -30, z = Z0 + 3.5; fu[0].add(GEO.cbox(20, 10, 6, 0.4), { pos: [x, 5, z], c: WOOD_D, c2: WOOD, r: 0.7, tone: 0.2, jit: 0.08 }); for (let i = 0; i < 5; i++) sm.add(GEO.cyl(1.7, 1.2, 0.22, 10), { pos: [x - 6, 10.2 + i * 0.3, z], c: 0xf4efe6, r: 0.25 }); candleAt(x + 6, 10, z, 3); OCC.push([x, z, 9]); props.sideboard = { x, z, w: 20, d: 6 }; }

  // ------------------------------------------------------------------ the haze: a few large faint warm glows in the air down the hall
  for (const [x, y, z, s, k] of [[AISLE - 6, 34, 400, 70, 0.05], [AISLE - 10, 30, 490, 80, 0.055], [AISLE, 26, 340, 50, 0.04]]) rays.glow([x, y, z], s, lin(0xffb070), k);

  // ------------------------------------------------------------------ bake + assemble
  bake.push({ p: [20, 40, 430], c: warm, k: 0.28, rad: 140 }, { p: [AISLE, 12, 380], c: warm, k: 0.16, rad: 80 }, { p: [72, 14, 430], c: sky, k: 0.18, rad: 90 });
  const shade = makeShade(bake, M, OCC);
  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), matFloor = makeFacetMaterial({ wet: true });
  matFloor.envMapIntensity = M.floorEnv;
  const root = new THREE.Group(); root.name = 'dining2'; root.visible = false;
  const meshes = {
    floor: fl.mesh(matFloor, shade, { cast: false, name: 'd2floor' }), shell: sh.mesh(mat, shade, { cast: false, name: 'd2shell' }),
    small: sm.mesh(mat, shade, { cast: false, name: 'd2small' }), foliage: fo.mesh(matDS, shade, { cast: false, name: 'd2foliage' }), cloth: cl.mesh(matDS, shade, { cast: false, name: 'd2cloth' }),
  };
  const furn = fu.map((b, i) => b.mesh(mat, shade, { cast: true, name: 'd2furniture' + i })), tabl = tb.map((b, i) => b.mesh(matDS, shade, { cast: false, name: 'd2tables' + i }));
  for (const m of [...Object.values(meshes), ...furn, ...tabl]) root.add(m);
  meshes.furniture = furn; meshes.tables = tabl;
  // the banded meshes are culled by their own tight boxes (a band runs right across the hall: its bounding sphere would reach far behind the lens)
  const banded = [...furn, ...tabl].map((m) => { m.geometry.computeBoundingBox(); m.frustumCulled = false; return { m, box: m.geometry.boundingBox.clone().expandByScalar(12) }; });
  const stats = { shell: meshes.shell.geometry.attributes.position.count / 3, floor: meshes.floor.geometry.attributes.position.count / 3, furniture: furn.reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0), tables: tabl.reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0),
    small: meshes.small.geometry.attributes.position.count / 3, foliage: meshes.foliage.geometry.attributes.position.count / 3, cloth: meshes.cloth.geometry.attributes.position.count / 3 };
  stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  // the evening through the windows and the door: the kitchen's own painting (fx.js backdropTex, golden-hour variant) behind the east
  // wall, beyond the terrace, and high behind the west wall
  const skyM = backdrops(M, [
    { a: [X1 + 190, -190, Z0 - 240], b: [X1 + 190, -190, Z1 + 260], h: 520, rep: 2.6 },
    { a: [DOOR.uc + 420, -190, Z1 + 330], b: [DOOR.uc - 420, -190, Z1 + 330], h: 520, rep: 2.2 },
    { a: [X0 - 16, 20, Z1 + 10], b: [X0 - 16, 20, Z0 - 10], h: 110, rep: 3 },
]); skyM.name = 'd2sky'; root.add(skyM);
  // ------------------------------------------------------------------ THE STREET OUTSIDE (dining18): a plain modern Italian street at the same golden hour - not a painting: low geometry, merged
  // into one mesh, hazed with distance. South of the front door: the pavement, a narrow asphalt road with a zebra crossing on the
  // door's axis, parked cars and two Vespas, the far pavement with street lamps, and the houses opposite (ochre, terracotta, cream;
  // shutters, iron balconies with plants; a bar with a striped awning, a tabaccheria). East, behind the windows: a side street, its
  // houses lit gold by the low sun. (The outdoors run comes next: the road is a real place, 1 unit = 7 cm like everything else.)
  const street = { road: { z0: Z1 + 44, z1: Z1 + 84, x0: DOOR.uc - 330, x1: DOOR.uc + 330 }, zebra: { x: DOOR.uc, w: 26 }, farWalk: { z0: Z1 + 84, z1: Z1 + 100 }, facadeZ: Z1 + 100, people: [], lamps: [] };
  { const sb = new FB(881), SUN = new THREE.Vector3(-0.8, 0.45, 0.25).normalize(), HZ = lin(0xf2b88c), srd = rng(4407);
    const shadeSt = (P, N, C, B, R, i) => {
      const d = Math.max(0, N[i] * SUN.x + N[i + 1] * SUN.y + N[i + 2] * SUN.z), up = 0.5 + 0.5 * N[i + 1], f = Math.min(0.5, Math.hypot(P[i] - DOOR.uc, P[i + 2] - Z1) / 700) + (R[i + 2] > 0.5 ? -1 : 0);
      B[i] = 0.34 + 0.3 * up + 1.25 * d; B[i + 1] = 0.3 + 0.27 * up + 0.92 * d; B[i + 2] = 0.4 + 0.3 * up + 0.5 * d;
      if (f > 0) { C[i] += (HZ[0] - C[i]) * f; C[i + 1] += (HZ[1] - C[i + 1]) * f; C[i + 2] += (HZ[2] - C[i + 2]) * f; }
    };
    const S = street, RZ0 = S.road.z0, RZ1 = S.road.z1, FZ = S.facadeZ, XA0 = S.road.x0, XA1 = S.road.x1, UPF = [0, 1e4, 0];
    const flat = (x0, x1, z0, z1, y, c, o = {}) => sb.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], { c, r: 0.85, tone: 0.06, face: UPF, ...o });
    for (let x = XA0; x < XA1; x += 60) { flat(x, x + 60, Z1 + 0.6, RZ0, -0.12, 0xa89a8c); flat(x, x + 60, RZ0, RZ1, -1.6, 0x3c3a40, { r: 0.6, tone: 0.1 }); flat(x, x + 60, RZ1, FZ, 0.0, 0x9c9084); }
    sb.add(GEO.box(XA1 - XA0, 1.8, 1.6), { pos: [DOOR.uc, -0.8, RZ0 + 0.6], c: 0xb8aea2, tone: 0.08 }); sb.add(GEO.box(XA1 - XA0, 1.8, 1.6), { pos: [DOOR.uc, -0.8, RZ1 - 0.6], c: 0xb8aea2, tone: 0.08 });
    for (let i = 0; i < 6; i++) flat(S.zebra.x - 13 + i * 4.6, S.zebra.x - 13 + i * 4.6 + 2.6, RZ0 + 3, RZ1 - 3, -1.52, 0xe8e2d6, { r: 0.7 });      // the zebra crossing, on the door's axis
    for (let x = XA0 + 10; x < XA1; x += 34) if (Math.abs(x + 8 - S.zebra.x) > 24) flat(x, x + 16, (RZ0 + RZ1) / 2 - 0.5, (RZ0 + RZ1) / 2 + 0.5, -1.54, 0xd8d2c6, { r: 0.7 });
    /** a house front on a map(u, v, d) (d: out of the wall, towards the street): storeys of shuttered windows, balconies, a cornice */
    const house = (map, u0, u1, H, col, seed, shop) => {
      const hr = rng(seed), q = (a, b, c, d2, o) => sb.quad(a, b, c, d2, o), nrm = map((u0 + u1) / 2, 30, 300);
      const W = (ua, ub, va, vb, d, c, o = {}) => q(map(ua, va, d), map(ub, va, d), map(ub, vb, d), map(ua, vb, d), { c, r: 0.9, tone: 0.07, face: nrm, ...o });
      const G = 46, st = 40, n = Math.floor((H - G) / st);
      for (let u = u0; u < u1 - 0.1; u += 40) for (let v = 0; v < H; v += 60) W(u, Math.min(u1, u + 40), v, Math.min(H, v + 60), 0, col, { tone: 0.09 });
      W(u0, u1, 0, 4, 0.6, 0x8a8078); W(u0, u1, G - 2.5, G, 0.9, 0xe8dcc8); W(u0, u1, H - 4, H, 1.6, 0xe8dcc8); W(u0 - 1, u1 + 1, H, H + 5, 3, 0xb2603c);      // plinth, string course, cornice, the tiles' edge
      const cols = Math.max(2, Math.round((u1 - u0) / 19)), du = (u1 - u0) / cols, SH = [0x3f6a4a, 0x6a4a34, 0x4a6a78, 0x7a3a30][seed % 4];
      for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) {
        const uc = u0 + (i + 0.5) * du, v0 = G + j * st + 9, open = hr() < 0.55, lit = hr() < 0.3;
        if (seed < 13 || seed === 22 || seed === 23) W(uc - 4.4, uc + 4.4, v0 - 1.2, v0 + 21.2, 0.3, 0xe8dcc8);         // the stone surround (the near houses)
        if (open) { W(uc - 3.4, uc + 3.4, v0, v0 + 20, 0.5, lit ? 0xffc070 : 0x2a2a34, lit ? { e: 1.1, r: 0.5 } : { r: 0.3 }); W(uc - 6.9, uc - 3.5, v0, v0 + 20, 0.9, SH); W(uc + 3.5, uc + 6.9, v0, v0 + 20, 0.9, SH); }
        else { W(uc - 3.4, uc, v0, v0 + 20, 0.7, SH); W(uc + 0.1, uc + 3.4, v0, v0 + 20, 0.7, SH, { tone: 0.12 }); }
        if (hr() < 0.42) {      // an iron balcony, a plant or two on it
          const a = map(uc, v0 - 1.4, 2.6); sb.push(a, [0, Math.atan2(nrm[0] - a[0], nrm[2] - a[2]), 0]); sb.add(GEO.box(13, 1, 5), { pos: [0, 0, 0], c: 0xd0c4b0, tone: 0.08 });
          sb.add(GEO.box(13, 0.5, 0.5), { pos: [0, 8.6, 2.3], c: 0x1e1c22, tone: 0 }); for (let k = 0; k < 4; k++) sb.quad([-6.3 + k * 4.2, 0.5, 2.3], [-6.3 + k * 4.2 + 0.5, 0.5, 2.3], [-6.3 + k * 4.2 + 0.5, 8.4, 2.3], [-6.3 + k * 4.2, 8.4, 2.3], { c: 0x1e1c22, tone: 0, face: [0, 4, 300] });
          for (const sx of [-4.5, 4]) if (hr() < 0.7) { sb.add(GEO.cyl(1.5, 1.1, 2.6, 6), { pos: [sx, 1.8, 1.2], c: 0xb0603a, tone: 0.1 }); sb.add(GEO.ico(2.4, 0), { pos: [sx, 4.6, 1.2], c: hr() < 0.4 ? 0xd8306a : 0x4a8a34, tone: 0.25 }); }
          sb.pop();
        }
      }
      shop?.(W, map, hr);
    };
    const SM = (u, v, d) => [u, v, FZ - d];           // the houses opposite the door (they face north, into the street)
    // the bar: a lit window and door, a striped awning, its sign; two little tables on the pavement
    house(SM, DOOR.uc - 62, DOOR.uc + 14, 172, 0xd8a24a, 11, (W, map) => {
      W(DOOR.uc - 54, DOOR.uc - 20, 5, 36, 0.4, 0xffc878, { e: 1.5, r: 0.4 }); W(DOOR.uc - 14, DOOR.uc + 2, 0.5, 38, 0.4, 0xffb860, { e: 1.2, r: 0.4 }); for (const u of [-37, -6]) W(DOOR.uc + u - 0.6, DOOR.uc + u + 0.6, 0.5, 38, 0.7, 0x3a2418);
      for (let i = 0; i < 12; i++) { const ua = DOOR.uc - 57 + i * 5.2; sb.quad(map(ua, 43, 0.5), map(ua + 5.2, 43, 0.5), map(ua + 5.2, 36, 12), map(ua, 36, 12), { c: i % 2 ? 0xf0e8d8 : 0xb02a2a, r: 0.85, tone: 0.06, face: [DOOR.uc, 300, Z1] }); sb.quad(map(ua, 36, 12), map(ua + 5.2, 36, 12), map(ua + 5.2, 33.5, 12), map(ua, 33.5, 12), { c: i % 2 ? 0xf0e8d8 : 0xb02a2a, r: 0.85, face: [DOOR.uc, 30, Z1] }); }
      for (const u of [-46, -30]) { sb.add(GEO.cyl(3.4, 3.4, 0.5, 8), { pos: map(DOOR.uc + u, 10.6, 9), c: 0xd8d4cc, m: 0.6, r: 0.3 }); sb.add(GEO.cyl(0.4, 1.6, 10.4, 5), { pos: map(DOOR.uc + u, 5.2, 9), c: 0x2a2a30 }); for (const k of [-1, 1]) sb.add(GEO.box(4.6, 6.4, 4.6), { pos: map(DOOR.uc + u + k * 6.4, 3.2, 9), c: 0x3a6a8a, tone: 0.12 }); }
    });
    // the tabaccheria: a narrow lit window and door, the blue sign with its white T hung out over the pavement
    house(SM, DOOR.uc + 14, DOOR.uc + 74, 140, 0xc86a44, 12, (W, map) => {
      W(DOOR.uc + 22, DOOR.uc + 40, 6, 34, 0.4, 0xffd090, { e: 1.3, r: 0.4 }); W(DOOR.uc + 44, DOOR.uc + 56, 0.5, 36, 0.4, 0x4a3424); W(DOOR.uc + 20, DOOR.uc + 58, 37, 43, 1.2, 0x1e2c5a);
      const a = map(DOOR.uc + 62, 52, 4.5); sb.add(GEO.box(8.5, 12, 1.2), { pos: a, c: 0x1c2a66, tone: 0.04 });
      for (const dz of [-0.75, 0.75]) { sb.add(GEO.box(5.6, 1.6, 0.2), { pos: [a[0], a[1] + 3.2, a[2] + dz], c: 0xf4f0e6, e: 0.9, tone: 0 }); sb.add(GEO.box(1.7, 7.4, 0.2), { pos: [a[0], a[1] - 0.6, a[2] + dz], c: 0xf4f0e6, e: 0.9, tone: 0 }); }
      W(DOOR.uc + 62, DOOR.uc + 70, 0.5, 34, 0.4, 0x8a8e94, { tone: 0.1 });      // (the shop next door: its shutter down)
    });
    house(SM, DOOR.uc - 132, DOOR.uc - 62, 150, 0xe6d2a8, 13, (W) => { W(DOOR.uc - 120, DOOR.uc - 98, 0.5, 36, 0.4, 0x8a8e94, { tone: 0.1 }); W(DOOR.uc - 90, DOOR.uc - 76, 0.5, 38, 0.4, 0x4a3424); });
    house(SM, DOOR.uc + 74, DOOR.uc + 150, 166, 0xe0c890, 14, (W) => { W(DOOR.uc + 84, DOOR.uc + 112, 5, 36, 0.4, 0xffc878, { e: 0.9, r: 0.4 }); W(DOOR.uc + 120, DOOR.uc + 134, 0.5, 38, 0.4, 0x3a4a34); });
    house(SM, DOOR.uc - 210, DOOR.uc - 132, 168, 0xc8784a, 15); house(SM, DOOR.uc + 150, DOOR.uc + 232, 148, 0xd89a52, 16); house(SM, DOOR.uc - 300, DOOR.uc - 210, 150, 0xe2c898, 17); house(SM, DOOR.uc + 232, DOOR.uc + 320, 170, 0xcf8a58, 18);
    // the side street behind the east windows: the houses across it take the low sun full in the face
    const EX = X1 + 112, EM = (u, v, d) => [EX - d, v, u];
    for (let x = X1 + 1; x < EX; x += 56) flat(x, Math.min(EX, x + 56), Z0 - 220, Z1 + 42, -0.4, 0x8c8078, { tone: 0.1 });
    [[Z0 - 220, Z0 - 130, 160, 0xd89a52, 21], [Z0 - 130, Z0 - 40, 150, 0xe6d2a8, 25], [Z0 - 40, 350, 168, 0xe0b868, 22], [350, 428, 146, 0xcf7a4c, 23], [428, 508, 172, 0xe6d2a8, 24], [508, Z1 + 42, 156, 0xd8a24a, 26]].forEach(([a, b2, H, c, sd]) => house(EM, a, b2, H, c, sd));
    // street lamps on the far pavement (and one each side of the door, on ours)
    const lamp = (x, z) => { sb.add(GEO.cyl(0.7, 1.1, 62, 6), { pos: [x, 31, z], c: 0x26262c, tone: 0.05 }); sb.add(GEO.box(1, 1, 9), { pos: [x, 61, z - 4], c: 0x26262c, tone: 0 }); sb.add(GEO.cyl(2.6, 1.2, 2.4, 6), { pos: [x, 59.6, z - 8], c: 0x26262c, tone: 0 }); sb.add(GEO.ico(1.7, 0), { pos: [x, 58, z - 8], c: 0xffe0a0, e: 9, tone: 0 }); rays.glow([x, 58, z - 8], 26, lin(0xffc070), 0.3); S.lamps.push({ x, z }); };
    for (const dx of [-170, -84, 26, 112, 196]) lamp(DOOR.uc + dx, RZ1 + 3);
    /** a small parked car (about 3.6 m), along x */
    const car = (x, z, c, hd = 0) => {
      sb.push([x, -1.6, z], [0, hd, 0]);
      sb.add(GEO.box(50, 9.5, 22), { pos: [0, 9.2, 0], c, r: 0.35, tone: 0.07 }); sb.add(GEO.cyl(13.5, 17.5, 9, 4), { pos: [-2, 18, 0], rot: [0, PI / 4, 0], scale: [1.1, 1, 0.82], c, r: 0.35, tone: 0.07 });
      sb.add(GEO.box(22, 5.4, 20.6), { pos: [-2, 18, 0], c: 0x1c2630, r: 0.15, tone: 0.1 });
      for (const sx of [-15.5, 15.5]) for (const sz of [-10.6, 10.6]) { sb.add(GEO.cyl(4.6, 4.6, 2.6, 8), { pos: [sx, 4.6, sz], rot: [PI / 2, 0, 0], c: 0x17171a, tone: 0.05 }); }
      for (const sz of [-7.5, 7.5]) { sb.add(GEO.box(0.6, 2.4, 4), { pos: [25.1, 10.5, sz], c: 0xfff0c0, e: 1.2 }); sb.add(GEO.box(0.6, 2.2, 3.4), { pos: [-25.1, 11, sz], c: 0xd82a20, e: 0.8 }); }
      sb.pop();
    };
    car(DOOR.uc - 96, RZ1 - 13.5, 0xb8322a); car(DOOR.uc + 88, RZ1 - 13.5, 0xe8e0cc, PI); car(DOOR.uc + 158, RZ1 - 13.5, 0x4a6a80); car(DOOR.uc - 190, RZ0 + 13.5, 0x2e3a34, PI); car(DOOR.uc + 250, RZ0 + 13.5, 0xd8a030);
    /** a Vespa on its stand, along x */
    const vespa = (x, z, c) => {
      sb.push([x, -1.6, z], [0, 0.12, 0]);
      for (const sx of [-8.5, 8.5]) sb.add(GEO.cyl(3.4, 3.4, 2.2, 9), { pos: [sx, 3.4, 0], rot: [PI / 2, 0, 0], c: 0x17171a, tone: 0.05 });
      sb.add(GEO.ico(1, 1), { pos: [-5.5, 8, 0], scale: [6.6, 4.2, 3.3], c, r: 0.3, tone: 0.08 }); sb.add(GEO.box(9, 1.6, 5.6), { pos: [0.5, 4.6, 0], c, r: 0.3 }); sb.add(GEO.box(2.2, 14, 7.4), { pos: [7.2, 10, 0], rot: [0, 0, -0.22], c, r: 0.3, tone: 0.08 });
      sb.add(GEO.box(11, 2, 5), { pos: [-5, 13, 0], c: 0x2a1c16, tone: 0.1 }); sb.add(GEO.cyl(0.5, 0.5, 9, 5), { pos: [8.6, 17.4, 0], rot: [PI / 2, 0, 0], c: 0x2a2a30 }); sb.add(GEO.ico(1.5, 0), { pos: [9.6, 14.6, 0], c: 0xfff0c0, e: 1 }); 
      sb.pop();
    };
    vespa(DOOR.uc - 26, RZ1 - 5.5, 0x8ec8b8); vespa(DOOR.uc + 34, RZ1 - 5.2, 0xc8322a);
    // a row of bollards and two planters on our pavement, either side of the door's way
    for (const dx of [-40, -28, 28, 40]) sb.add(GEO.cyl(1.1, 1.3, 9, 6), { pos: [DOOR.uc + dx, 4.5, RZ0 - 3], c: 0x2c2c32, tone: 0.05 });
    const sMesh = sb.mesh(mat, shadeSt, { cast: false, name: 'd2street' }); root.add(sMesh); meshes.street = sMesh; stats.street = sMesh.geometry.attributes.position.count / 3; stats.total += stats.street;
    S.people = [{ x: DOOR.uc - 44, z: RZ1 + 8, h: PI / 2, walk: 1 }, { x: DOOR.uc + 8, z: RZ1 + 9, h: -PI / 2, walk: 1 }, { x: DOOR.uc - 16, z: RZ1 + 11, h: 2.6, walk: 0 }];
  }
  const fl2 = new Flames(flames); fl2.mesh.name = 'd2flames'; root.add(rays.mesh, fl2.mesh);
  const bl = new Blobs(blobs); bl.mesh.name = 'd2blobs'; root.add(bl.mesh);
  rays.mesh.name = 'd2rays';
  scene.add(root);

  // ------------------------------------------------------------------ what moves (the game's: src/game/dining.js): each a mesh of its own, built in place (so the baked light is its place's) and then given its own origin
  let dynN = 0;
  /** fn(b): build with an FB at world (x, z) turned h -> a Mesh whose origin is (x, 0, z) / heading h */
  const dynOf = (fn, x, z, h = 0, o = {}) => {
    const b = new FB(700 + dynN++); b.dent = M.dent; fn(b);
    const m = b.mesh(o.ds ? matDS : mat, shade, { cast: !!o.cast, name: o.name || 'd2dyn' });
    m.geometry.applyMatrix4(new THREE.Matrix4().makeRotationY(-h).multiply(new THREE.Matrix4().makeTranslation(-x, -(o.y || 0), -z)));
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
    m.position.set(x, o.y || 0, z); m.rotation.y = h; m.userData.home = { x, y: o.y || 0, z, h }; root.add(m); return m;
  };
  const dyn = {
    chairs: Object.fromEntries(dynJobs.map((j) => [j.id, dynOf((b) => chair(b, j.x, j.z, j.h), j.x, j.z, j.h, { cast: true, name: 'd2chair' })])),
    /** a loose chair anywhere (x, z, heading) */
    chair: (x, z, h) => dynOf((b) => chair(b, x, z, h), x, z, h, { cast: true, name: 'd2chair' }),
    /** a round table as one object (its cloths and top; origin at its foot) */
    table: (t) => dynOf((b) => { clothOn(b, t.x, t.z, t.rot || 0); b.add(GEO.cyl(1.1, 2.6, T.TABLE_H - 0.6, 8), { pos: [t.x, (T.TABLE_H - 0.6) / 2, t.z], c: WOOD_D, r: 0.8, tone: 0.2 }); b.add(GEO.cyl(T.R, T.R, 0.5, 14), { pos: [t.x, T.TABLE_H - 0.3, t.z], c: WOOD_D, r: 0.8, tone: 0.15 }); }, t.x, t.z, 0, { ds: true, cast: true, name: 'd2table' }),
    /** small things, each its own object with its origin at its foot: at(x, y, z) is where it is built (lit) */
    plate: (x, y, z, k = 0) => dynOf((b) => plateAt(b, x, y, z, k), x, z, 0, { y, name: 'd2plate' }),
    glass: (x, y, z, wine = true) => dynOf((b) => glass(b, x, y, z, wine), x, z, 0, { y, name: 'd2glass' }),
    bottle: (x, y, z, k = 0) => dynOf((b) => bottleAt(b, x, y, z, k), x, z, 0, { y, name: 'd2bottle' }),
    vase: (x, y, z) => dynOf((b) => flowers(b, x, y, z, 0.9), x, z, 0, { y, ds: true, name: 'd2vase' }),
    cutlery: (x, y, z, a = 0) => dynOf((b) => { b.push([x, y, z], [0, a, 0]); b.add(GEO.box(0.22, 0.08, 2.6), { pos: [0, 0.05, 0], c: 0xd0d4dc, m: 0.9, r: 0.25, tone: 0.1 }); b.add(GEO.box(0.5, 0.08, 0.9), { pos: [0, 0.05, 1.5], c: 0xd0d4dc, m: 0.9, r: 0.25, tone: 0.1 }); b.pop(); }, x, z, 0, { y, name: 'd2fork' }),
    tray: (x, y, z) => dynOf((b) => { b.add(GEO.cyl(3.4, 3.2, 0.25, 14), { pos: [x, y + 0.12, z], c: 0xc8ccd4, m: 0.9, r: 0.25, tone: 0.15, hue: 0.1 }); b.add(GEO.torus(3.4, 0.14, 4, 14), { pos: [x, y + 0.26, z], rot: [PI / 2, 0, 0], c: 0xd8dce4, m: 0.9, r: 0.2 }); }, x, z, 0, { y, name: 'd2tray' }),
  };

  // ------------------------------------------------------------------ the anchors (the plan the game script builds on)
  const anchors = makeAnchors(tables, props, sunFloor);
  anchors.plan = { ...PLAN }; anchors.street = street;

  // ------------------------------------------------------------------ the people (placeholders from the existing cast; see diners2.js)
  const people = X.diners === false || !app.models ? null : buildDiners(game, anchors, { DINE, root, clocheTray, band, nb: NBAND });

  // ------------------------------------------------------------------ reflections: the hall itself, captured once at build (what the wet floor, the gilt and the metal mirror)
  let env = null;
  if (app.gfx?.renderer) {
    const tmp = new THREE.Scene(); tmp.background = new THREE.Color(0x8a5232); tmp.add(root); root.visible = true; skyM.visible = false;
    rays.mesh.visible = false; if (people) people.group.visible = false;
    const pm = new THREE.PMREMGenerator(app.gfx.renderer);
    env = pm.fromScene(tmp, 0.02, 0.5, 600, { position: new THREE.Vector3(AISLE - 6, 14, 410), size: 128 }).texture; pm.dispose();
    rays.mesh.visible = true; skyM.visible = true; if (people) people.group.visible = true; scene.add(root); root.visible = false;
    for (const m of [mat, matDS, matFloor]) m.envMap = env;
  }

  // ------------------------------------------------------------------ in and out: the hall's mood, lights, mirrors and reflections go to the game's systems only between enter() and leave()
  let saved = null;
  const rigPracticals = practicals.map((p) => ({ ...p, color: new THREE.Color(p.color), base: p.intensity, seed: hash(p.x, p.z) * 100, next: 99 }));
  /** switch the game over to the hall: show it, the light rig's mood and practicals, haze, grade, the wet floor's list of lights, the reflections */
  const enter = () => {
    if (saved) return; const L = app.lights, A = app.ambient, g = app.gfx, kfx = app.kitchen?.fx;
    saved = { mood: L?.mood, amood: A?.mood, fogA: A?.fogA, fogB: A?.fogB, bg: scene.background?.clone?.(), env: scene.environment, envI: scene.environmentIntensity, envD: SHADE.envDiffuse.value, setKey: SET.key.value, wg: WET.gain.value, wa: WET.amb.value,
      facet: Object.fromEntries(Object.keys(M.facet).map((k) => [k, FACET_LOOK[k].value])), look: g ? Object.fromEntries(Object.keys(M.grade).map((k) => [k, g.look[k]])) : null, fog: scene.fog ? [scene.fog.color.clone(), scene.fog.density] : null,
      wet: kfx?.wet, prac: L ? L.practicals.slice() : null };
    root.visible = true;
    if (L?.setMood) L.setMood(M);
    if (L) { L.practicals.length = 0; L.practicals.push(...rigPracticals); }
    if (kfx) { kfx.wet = wet; if (A) A.wetT = 0; }
    if (A) { A.mood = M; A.fogA = new THREE.Color(M.fog[0]); A.fogB = new THREE.Color(M.fogCorr[0]); }
    if (scene.background?.isColor) scene.background.set(M.bg); else scene.background = new THREE.Color(M.bg);
    if (scene.fog) { scene.fog.color.set(M.fog[0]); scene.fog.density = M.fog[1]; }
    if (env) { scene.environment = env; scene.environmentIntensity = M.envK; }
    SHADE.envDiffuse.value = M.envDiffuse; SET.key.value = M.setKey; WET.gain.value = M.wet; WET.amb.value = M.floorAmb ?? 1;
    for (const k in M.facet) FACET_LOOK[k].value = M.facet[k];
    if (g) Object.assign(g.look, M.grade);
  };
  /** back to whatever was there before enter() (a retry from an earlier section) */
  const leave = () => {
    if (!saved) return; const S = saved, L = app.lights, A = app.ambient, g = app.gfx, kfx = app.kitchen?.fx; saved = null;
    root.visible = false;
    if (L?.setMood && S.mood) L.setMood(S.mood);
    if (L && S.prac) { L.practicals.length = 0; L.practicals.push(...S.prac); }
    if (kfx && S.wet) { kfx.wet = S.wet; if (A) A.wetT = 0; }
    if (A) { A.mood = S.amood; A.fogA = S.fogA; A.fogB = S.fogB; }
    if (S.bg && scene.background?.isColor) scene.background.copy(S.bg);
    if (S.fog && scene.fog) { scene.fog.color.copy(S.fog[0]); scene.fog.density = S.fog[1]; }
    scene.environment = S.env; scene.environmentIntensity = S.envI; SHADE.envDiffuse.value = S.envD; SET.key.value = S.setKey; WET.gain.value = S.wg; WET.amb.value = S.wa;
    for (const k in S.facet) FACET_LOOK[k].value = S.facet[k];
    if (g && S.look) Object.assign(g.look, S.look);
  };

  // ------------------------------------------------------------------ detail by quality tier
  let tier = app.quality?.tier || 'high';
  const setLodTier = (t) => {
    tier = t;
    for (const m of furn) m.castShadow = t === 'high';      // (v36: med too - the tables and chairs stand on their painted blobs; a second pass of 30k triangles for shadows nobody misses)
    people?.setLodTier(t);
  };
  setLodTier(tier);

  let time = 0;
  const BANDFAR = { high: 1e9, med: 150, low: 105 };      // (v36) med / low: the bays of tables beyond this are not drawn (the hall's far end is haze and candle glow at that range)
  const frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
  const inView = (box) => frustum.intersectsBox(box);
  const update = (dt, cam = app.camera) => {
    time += dt;
    rays.mat.uniforms.time.value = time; fl2.mat.uniforms.time.value = time;
    if (cam) { cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const far = BANDFAR[tier], cz = cam.position.z; for (const b of banded) b.m.visible = inView(b.box) && Math.max(b.box.min.z - cz, cz - b.box.max.z) < far; }
    people?.update(dt, time, cam, cam ? inView : null);
  };
  const reset = () => { time = 0; people?.reset(); };

  return { root, update, reset, setLodTier, enter, leave, anchors, mood: M, wet, practicals, stats, meshes, people, env, dyn, shade, mats: { mat, matDS }, get entered() { return !!saved; } };
}

/** Baked look of a vertex: occlusion (floor near the walls, round the tables and piers, the corners, the dark under the ceiling), every candle, lantern and window, and the low sun through the high west windows (and, beyond the arcade, through its arches) */
function makeShade(bake, M, OCC) {
  const { x0, x1, z0, z1, ceil } = HALL, S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), sx = S[0] / sl, sy = S[1] / sl, sz = S[2] / sl, sunC = lin(M.keyCol, M.sunPatch);
  const edge = (u, v, w) => Math.min(w.hw - Math.abs(u - w.uc), v - w.sill, v < w.vA ? 9 : w.hw - Math.hypot(u - w.uc, v - w.vA));
  const AX = ARC.x - ARC.hw;
  return (P, N, C, B, Rg, i) => {
    const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2], metal = Rg[i + 1] > 0.5, inside = x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 1;
    const floor = ny > 0.93 && y < 0.5 && y > -0.5;
    let ao = 1;
    if (inside) {
      if (!floor) ao *= 0.62 + 0.38 * sstep(0, 7, y);
      ao *= 0.62 + 0.38 * sstep(0, 10, Math.min(x - x0, x1 - x, z - z0, z1 - z));
      ao *= 1 - 0.45 * sstep(52, ceil, y);
      if (floor) { for (const o of OCC) { const d = Math.hypot(x - o[0], z - o[1]) - o[2]; if (d < 6) ao *= 0.42 + 0.58 * sstep(-1.5, 6, d); } const da = Math.abs(x - ARC.x) - ARC.hw; if (da < 5) ao *= 0.7 + 0.3 * sstep(-0.5, 5, da); }
    }
    C[i] *= Math.pow(ao, 1.3); C[i + 1] *= ao; C[i + 2] *= Math.pow(ao, 0.75);
    let br = 0, bg = 0, bb = 0;
    for (const l of bake) {
      const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.rad * l.rad * 16) continue;
      const d = Math.sqrt(d2) || 1, ndl = Math.max(0, (nx * dx + ny * dy + nz * dz) / d), f = l.k * (metal ? 0.06 + 0.9 * ndl * ndl : ndl * 0.85 + 0.15) / (1 + d2 / (l.rad * l.rad)) ** 1.5;
      if (metal) { br += l.c[0] * f; bg += Math.max(l.c[1], l.c[0] * 0.5) * f; bb += Math.max(l.c[2], l.c[0] * 0.25) * f; } else { br += l.c[0] * f; bg += l.c[1] * f; bb += l.c[2] * f; }
    }
    // the sun: does the way to it lead through one of the high west windows (and, from the window aisle, through one of the arcade's arches)? (the floor gets soft pools instead: see the bake list)
    if (inside && !floor && !metal && x > x0 + 0.6) {
      const ndl = nx * sx + ny * sy + nz * sz;
      if (ndl > 0.03) {
        const t = (x0 - x) / sx, hy = y + sy * t, hz = z + sz * t; let lit = 0;
        for (const w of WCLER) { const e = edge(hz, hy, w); if (e > -1.2) { lit = sstep(-1.2, 1.6, e); break; } }
        if (lit > 0 && x > AX + 0.3) { const ta = (AX - x) / sx, ay = y + sy * ta, az = z + sz * ta; if (az > AZ0 && !ARCS.some((a) => inArch(az, ay, a, -0.5))) lit = 0; }
        if (lit > 0) { const f = lit * ndl * 0.9; br += sunC[0] * f; bg += sunC[1] * f; bb += sunC[2] * f; }
      }
    }
    if (metal) { const h = hash(Math.floor(i / 9) * 0.731, 3.3), k = 0.82 + 1.05 * h * h * h, hot = sstep(0.8, 1, h); br *= k; bg *= k * (1.0 + 0.4 * hot); bb *= k * (1.0 + 0.9 * hot); }
    const am = M.amb;
    B[i] = (br + am[0]) * ao; B[i + 1] = (bg + am[1]) * ao; B[i + 2] = (bb + am[2]) * ao;
  };
}

/** everything the game script needs to know about the hall, as plain data */
function makeAnchors(tables, props, sunFloor) {
  const R = DINE, OUT = R.CHAIR_OUT;
  const piers = PIERZ.map((z) => ({ x0: ARC.x - ARC.hw, x1: ARC.x + ARC.hw, z0: z - PD, z1: z + PD }));
  /** is a disc (x, z, r) on the floor clear of every table with its chairs, every pier, wall and prop? */
  const clear = (x, z, r = 0) => {
    if (x - r < HALL.x0 + 0.5 || x + r > HALL.x1 - 0.5 || z - r < HALL.z0 + 0.4 || z + r > HALL.z1 + 40) return false;
    if (z + r > HALL.z1 - 0.5 && Math.abs(x - DOOR.uc) > DOOR.hw - 2.5 - r) return false;            // (the far wall: only the door's opening, less its open leaves)
    if (z < HALL.z1 && x + r > ARC.x - ARC.hw && x - r < ARC.x + ARC.hw && (z + r > HALL.z1 - RD || piers.some((p) => z + r > p.z0 && z - r < p.z1))) return false;
    for (const t of tables) { if (t.long ? (x + r > t.x0 - 1 && x - r < t.x1 + 1 && z + r > t.z0 - 1 && z - r < t.z1 + 1) : Math.hypot(t.x - x, t.z - z) < t.r + 1 + r) return false; for (const s of t.seats) if (Math.hypot(s.x - x, s.z - z) < 4.6 + r) return false; }
    for (const p of [props.barrel, props.cheeseBoard, ...props.lemonTrees, ...props.coolers, ...props.pots]) if (Math.hypot(p.x - x, p.z - z) < p.r + r) return false;
    if (Math.abs(x - props.crate.x) < 4.2 + r && Math.abs(z - props.crate.z) < 3.7 + r) return false;
    if (Math.abs(x - props.sideboard.x) < 10 + r && z - r < props.sideboard.z + 3) return false;
    return true;
  };
  /** a walkway for a man (radius r) from a to b between the tables: a grid search (1 unit) inside the box, then pulled taut. Plain polyline, clear by construction */
  const walkway = (a, b, box, r = 2.4) => {
    const [x0, x1, z0, z1] = box, nx = Math.round(x1 - x0) + 1, nz = Math.round(z1 - z0) + 1, N = nx * nz;
    const ok = new Uint8Array(N); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[j * nx + i] = clear(x0 + i, z0 + j, r) ? 1 : 0;
    const id = (p) => Math.round(p.z - z0) * nx + Math.round(p.x - x0), s0 = id(a), s1 = id(b);
    const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), open = [[0, s0]]; g[s0] = 0; ok[s0] = ok[s1] = 1;
    const h = (k) => Math.hypot((k % nx) - (s1 % nx), Math.floor(k / nx) - Math.floor(s1 / nx));
    while (open.length) {
      let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q;
      const [, k] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (k === s1) break;
      const i = k % nx, j = Math.floor(k / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const kk = jj * nx + ii; if (!ok[kk] || (di && dj && (!ok[j * nx + ii] || !ok[jj * nx + i]))) continue;
        const gg = g[k] + (di && dj ? 1.4142 : 1); if (gg < g[kk]) { g[kk] = gg; from[kk] = k; open.push([gg + h(kk), kk]); }
      }
    }
    if (from[s1] < 0) return null;
    const cells = []; for (let k = s1; k >= 0; k = k === s0 ? -1 : from[k]) cells.push({ x: x0 + (k % nx), z: z0 + Math.floor(k / nx) }); cells.reverse();
    cells[0] = { x: a.x, z: a.z }; cells[cells.length - 1] = { x: b.x, z: b.z };
    const see = (p, q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 2); for (let t = 1; t < n; t++) if (!clear(p.x + (q.x - p.x) * t / n, p.z + (q.z - p.z) * t / n, r)) return false; return true; };
    const out = [cells[0]]; let c = 0;
    while (c < cells.length - 1) { let f = cells.length - 1; while (f > c + 1 && !see(cells[c], cells[f])) f--; out.push(cells[f]); c = f; }
    return out.map((p) => ({ x: +p.x.toFixed(1), z: +p.z.toFixed(1) }));
  };
  const XE = ARC.x - ARC.hw - 3, XW = HALL.x0 + 8;
  const cross = (za, zb) => walkway({ x: XE, z: za }, { x: XW, z: zb }, [XW - 2, XE + 2, Math.min(za, zb) - 26, Math.max(za, zb) + 26]);
  const crossA = cross(307, 307), crossB = null, crossC = null, zA = crossA ? crossA[0].z : 307;
  const DX = AISLE;
  return {
    hall: { ...HALL }, furniture: { ...R },
    /** where the rat comes out: the hole at the foot of the north wall, right through the wall from the storeroom's gap (ST.gap) */
    entry: { x: GAP.x, y: 0, z: GAP.z + 0.6, heading: 0, hole: { x: GAP.x, z: GAP.z, w: GAP.w, h: GAP.h, from: { x: ST.gap.x, z: ST.gap.z } } },
    /** the emergence shot (the owner's reference angle): low by the barrel, the window side on the left, looking down the hall. cam / look in world units, fovH in degrees (landscape; a portrait frame wants about 58) */
    hero: { cam: [GAP.x - 1.5, 1.7, HALL.z0 + 3.5], look: [GAP.x + 10, 21, HALL.z0 + 114], fovH: 96, rat: { x: GAP.x, z: HALL.z0 + 9, heading: -0.3 }, waiter: { x: AISLE - 4, z: HALL.z0 + 37, heading: -PI / 2 } },
    /** the emergence beat: up to this route distance he is on his centre line (the hero shot, the cheese at his right); the steering lanes (+-3) are clear from here on */
    lanesFrom: 16,
    /** the rat's way down the hall: Path keys (src/game/path.js) from the hole to the front door; laneClear = how far either side of it is clear (lanes at +-3) */
    route: ROUTE.map((p) => ({ ...p })), aisle: { x: AISLE, x0: 27.2 + 1, x1: ARC.x - ARC.hw }, laneClear: 9,
    tables,
    /** the way out: the open double door under the arch in the far wall; outside: the terrace */
    exit: { x: DX, y: 0, z: HALL.z1, w: DOOR.hw * 2, h: DOOR.vA + DOOR.hw, outside: { x: DX, z: HALL.z1 + 20 } },
    service: { x: SVC.uc, z: HALL.z0, w: SVC.hw * 2, h: SVC.vA + SVC.hw },
    /** walk lanes (polylines on the floor, checked clear of chairs, piers and props for a man of radius 2.4) */
    lanes: {
      waiters: {
        crossA: crossA,                                                    // right across his way, just out of the hole (the waiter with the cloche, from the reference): east to west
        crossB: crossB, crossC: crossC,                                    // the same further down, weaving between the staggered rows
        aisle: [{ x: DX + 2, z: HALL.z0 + 22 }, { x: DX + 2, z: HALL.z1 - 6 }],           // down the main aisle with him (towards the door) and back
        service: walkway({ x: SVC.uc, z: HALL.z0 + 3.5 }, crossA ? crossA[crossA.length - 1 - Math.floor(crossA.length / 2)] : { x: SVC.uc, z: zA }, [HALL.x0 + 4, XE, HALL.z0 + 2, HALL.z0 + 40]),   // in and out of the service door, onto crossA
      },
      guests: {
        arrive: [{ x: DX, z: HALL.z1 + 16 }, { x: DX, z: HALL.z1 - 10 }, { x: DX - 1, z: 470 }],      // in at the front door and up the aisle
        leave: [{ x: DX - 1, z: 470 }, { x: DX, z: HALL.z1 - 10 }, { x: DX, z: HALL.z1 + 16 }],
      },
    },
    clear,
    piers, arcade: { x0: ARC.x - ARC.hw, x1: ARC.x + ARC.hw, z0: AZ0, spring: ARC.spring, arches: ARCS.map((a) => ({ z0: a.uc - a.hw, z1: a.uc + a.hw, crown: a.vA + a.hw })) },
    props: { ...props },
    sunPools: sunFloor.map((p) => ({ x: +p[0].toFixed(1), z: +p[2].toFixed(1) })),
    chandeliers: CHAND.map(([x, z, r, y]) => ({ x, y, z, r })),
  };
}
