// THE GAME'S SET in the new look: the kitchen and the back corridor of src/world/layout.js rebuilt from painted facets
// (same floor plan, same heights: the prep table, the counters, the range line, the pass, the aisles, the door, the corridor).
//   north wall: the long cooking range under a plastered hood (stoves with glowing fireboxes, copper, a shelf of jars), a window in the west corner
//   west wall : five tall arched windows, one at the end of every aisle and of the table: the low sun comes in here (shafts + pools baked into the floor)
//   east wall : the brick oven with its fire at the end of the north aisle, two arched windows over the dish counter
//   south wall: the pass is an arcade of four stone arches (the service room glows through them), the arched door to the corridor
//   overhead  : heavy timber beams with shallow brick vaults between them, pendant lamps over the aisles, rails of copper over the table and the counter
// Light: everything static is baked per vertex (lamps, fires, window glow, sun pools); the LightRig adds the sun (with the shadows of
// furniture and characters), a violet sky fill and three roaming practicals, so the characters stand in the same light.
import * as THREE from 'three';
import { FB, GEO, rng, sstep, makeFacetMaterial, oven } from './facet.js';
import { blocks, backing, inArch, arch, tiles, pan, bottle, bougainvillea, vine, basilPot, gingham, cheeseWedge, JARC, COPPER, IRON, STEEL, WOOD, WOOD_D, WOOD_L, TEAL, TEAL_D, STONE, BRICK, MASON, PLASTER, FLOOR_T } from './room.js';
import { Rays, Flames, backdrops } from './fx.js';
import { makeFloor, floorStandIn, mirrored } from './floor.js';
import { OVEN as BAKE, ovenWin } from './facet.js';
import { L } from '../world/layout.js';

const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const R = L.room, A = L.A, BC = L.B, PS = L.pass, K = L.corr, HOT = L.hot;
const WH = 50, SB = 15;                                                  // wall height (the vaults spring at 44), height of the stone base course

/** every knob of the game's mood in one place: golden hour in the kitchen, a dim cool lantern-lit corridor */
export const MOOD = {
  name: 'golden', night: false, bg: 0x2a1a22, fog: [0x4a3650, 0.0042], fogCorr: [0x241f3a, 0.006],
  sun: [-0.8, 0.55, 0.22], keyCol: 0xffc888, keyK: 2.5, keyCorr: [0xa9a0d8, 0.85],                 // the low sun through the west windows; in the corridor only a cool spill is left
  hemi: [0x9aa6ba, 0x5e4444, 0.95], hemiCorr: [0x56649a, 0x2c2238, 0.6], fill: [0x6a78e0, 0.55], fillDir: [0.7, 0.4, -0.5],
  amb: [0.095, 0.07, 0.078], ambCorr: [0.02, 0.026, 0.05], sunPatch: 1.0, setKey: 0.8,
  wet: 1.15, floorTint: [0.8, 0.68, 0.46], corrTint: [0.56, 0.52, 0.5], floorEnv: 0.5, dent: 0.1, envDiffuse: 0.35, envK: 0.9,
  rayCol: lin(0xc4b4ff), rayK: 0.5, lampRay: 0.3, flowerGlow: 0.25, leafGlow: 0.16, skyGain: 1.05,
  facet: { vary: 0.12, warm: 1.25, violet: 0.6, rim: 0.7 },
  grade: { exposure: 1.3, bloom: 0.34, threshold: 1.5, vig: 0.62, contrast: 1.08, grain: 0.018, satK: 0.98, shadowTint: [0.88, 0.95, 1.16], highTint: [1.05, 1.0, 0.93], lift: [0.012, 0.008, 0.03] },
};

// openings (u along the wall, v up): west / east walls u = z, north / south walls u = x
const WWIN = [-59.5, -42.5, -25, -8, 9].map((z) => ({ uc: z, hw: 6.2, sill: 19, vA: 36.5 }));
const EWIN = [-25, 4].map((z) => ({ uc: z, hw: 7, sill: 20, vA: 34.5 }));
const NWIN = [{ uc: -88, hw: 8, sill: 20, vA: 33 }];
const PASSA = [-82.5, -47.5, -12.5, 22.5].map((x) => ({ uc: x, hw: 14.5, sill: PS.top, vA: 19 }));
const DOORA = { uc: (L.door.x0 + L.door.x1) / 2, hw: 7, sill: 0, vA: 23 };
const OVEN = { x: 79, uc: -59, hw: 6.5, sill: 12, vA: 17, z0: -72, z1: -46 };
const CAUL = { x: -99, z: 1.5, k: 0.95 };
const BEAMS = []; for (let x = R.x0 + 12; x < R.x1 - 4; x += 19.6) BEAMS.push(x);
const BAYS = [R.x0, ...BEAMS, R.x1];
const vaultY = (x) => { for (let i = 0; i < BAYS.length - 1; i++) if (x >= BAYS[i] && x <= BAYS[i + 1]) return 44 + 5 * Math.sin(Math.PI * (x - BAYS[i]) / (BAYS[i + 1] - BAYS[i])); return 44; };
// footprints that darken the floor round them (painted contact shadow): x0, x1, z0, z1
const OCC = [[BC.x0, BC.x1, BC.z0, BC.z1], [HOT.x0, HOT.x1, HOT.z0, HOT.z1], [PS.x0, PS.x1, PS.z0, PS.z1], [77, 88, -34, 6], [OVEN.x, 88, OVEN.z0, OVEN.z1], [CAUL.x - 6, CAUL.x + 6, CAUL.z - 6, CAUL.z + 6], [-100, -76, -80, -73]];
// what stops the baked sun (boxes: x0, x1, y0, y1, z0, z1)
const BOX = [[A.x0, A.x1, 11.6, 13, A.z0, A.z1], [BC.x0, BC.x1, 0, 13, BC.z0, BC.z1], [HOT.x0, HOT.x1, 0, 13, HOT.z0, HOT.z1], [PS.x0, PS.x1, 0, 13, PS.z0, PS.z1 + 2]];
const FLOOR_K = [0xa4482c, 0x8a3a28, 0xb85c38, 0x702f26];               // the big glazed clay tiles
const STN = [0x7f7772, 0x736c69, 0x887f79, 0x6b6563, 0x7a726e];              // worn pale stone: the tops things stand on
const BLOCK = [0x7c4f36, 0x6b4230, 0x8b5c40, 0x5e3a2b, 0x986849, 0x744a34];     // the big table's top: thick old butcher's-block planks

/** baked look of a vertex: ambient occlusion (floor, corners, under the vaults, round furniture), every lamp and fire, and the sun through the west windows */
function makeShade(bake, M) {
  const S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), sx = S[0] / sl, sy = S[1] / sl, sz = S[2] / sl, sunC = lin(M.keyCol, M.sunPatch);
  const edge = (u, v, w) => Math.min(w.hw - Math.abs(u - w.uc), v - w.sill, v < w.vA ? 9 : w.hw - Math.hypot(u - w.uc, v - w.vA));
  const blocked = (x, y, z) => {
    for (const b of BOX) {
      let t0 = 0.4, t1 = 400;
      for (let a = 0; a < 3 && t0 <= t1; a++) { const o = a === 0 ? x : a === 1 ? y : z, d = a === 0 ? sx : a === 1 ? sy : sz; let ta = (b[a * 2] - o) / d, tb = (b[a * 2 + 1] - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; }
      if (t0 <= t1) return true;
    }
    return false;
  };
  return (P, N, C, B, Rg, i) => {
    const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2];
    const corr = z > R.z1 + 0.2 && x > K.x0 - 0.5, floor = ny > 0.93 && y < 0.5 && y > -0.5, metal = Rg[i + 1] > 0.5;
    let ao = 1;
    if (!floor) ao *= 0.55 + 0.45 * sstep(0, 8, y);
    ao *= 0.62 + 0.38 * sstep(0, corr ? 7 : 12, corr ? Math.min(x - K.x0, K.x1 - x) : z > R.z1 ? 12 : Math.min(x - R.x0, R.x1 - x, z - R.z0, R.z1 - z));
    ao *= 1 - 0.5 * sstep(corr ? 22 : 31, corr ? 36 : 50, y);
    if (!corr && z < HOT.z1 + 1.6 && y > 13.5 && y < 33 && x > HOT.x0 - 2 && x < HOT.x1 + 2) ao *= 0.72;                // under the hood of the range
    if (floor && !corr) for (const o of OCC) ao *= 0.4 + 0.6 * sstep(-1, 5, Math.max(o[0] - x, x - o[1], o[2] - z, z - o[3]));
    C[i] *= Math.pow(ao, 1.3); C[i + 1] *= ao; C[i + 2] *= Math.pow(ao, 0.75);              // occluded = darker AND cooler
    let br = 0, bg = 0, bb = 0;
    for (const l of bake) {
      const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.rad * l.rad * 16) continue;
      const d = Math.sqrt(d2) || 1, ndl = Math.max(0, (nx * dx + ny * dy + nz * dz) / d), f = l.k * (metal ? 0.06 + 0.9 * ndl * ndl : ndl * 0.85 + 0.15) / (1 + d2 / (l.rad * l.rad)) ** 1.5;
      if (metal) { br += l.c[0] * f; bg += Math.max(l.c[1], l.c[0] * 0.44) * f; bb += Math.max(l.c[2], l.c[0] * 0.2) * f; } else { br += l.c[0] * f; bg += l.c[1] * f; bb += l.c[2] * f; }
    }
    // the sun: does the way to it lead through one of the west windows?
    if (!corr && z < R.z1 && x > R.x0 + 0.6 && !metal) {
      const ndl = nx * sx + ny * sy + nz * sz;
      if (ndl > 0.03) {
        const t = (R.x0 - x) / sx, hy = y + sy * t, hz = z + sz * t; let lit = 0;
        for (const w of WWIN) { const e = edge(hz, hy, w); if (e > -1.2) { lit = sstep(-1.2, 1.6, e); break; } }
        if (lit > 0 && !blocked(x, y, z)) { const f = lit * ndl; br += sunC[0] * f; bg += sunC[1] * f; bb += sunC[2] * f; }
      }
    }
    if (metal) { const h = ((Math.sin(Math.floor(i / 9) * 91.7) * 43758.5453) % 1 + 1) % 1, k = 0.82 + 1.05 * h * h * h, hot = sstep(0.8, 1, h); br *= k; bg *= k * (1.0 + 0.4 * hot); bb *= k * (1.0 + 0.9 * hot); }
    const am = corr ? M.ambCorr : M.amb;
    B[i] = (br + am[0]) * ao; B[i + 1] = (bg + am[1]) * ao; B[i + 2] = (bb + am[2]) * ao;
  };
}

export function buildSet(M = MOOD) {
  const rd = rng(31), fx = { flames: [], shafts: [], steam: [], practicals: [], mood: M }, bake = [], wet = [], fires = [];
  const sh = new FB(1), big = new FB(2), sm = new FB(3), fo = new FB(4), cl = new FB(5, true), co = new FB(7), cb = new FB(8), lp = new FB(9);     // shell, big furniture (throws shadows), small dressing, foliage, cloth, wet floor, corridor shell + dressing, corridor furniture
  big.dent = sm.dent = co.dent = cb.dent = lp.dent = M.dent;
  const rays = new Rays(176), warm = lin(0xffbe78), fire = lin(0xff9a4e), wc = lin(0xffa24a);
  const tl = (k) => ({ c: [0x6f6a50, 0x4a7a6e, 0x5a6a52][k % 3], c2: [TEAL, TEAL_D, 0x4a968a][k % 3], r: 0.75, tone: 0.2, jit: 0.1 });

  // ------------------------------------------------------------------ small props
  const pot = (b, x, y, z, r, h, o = COPPER) => b.add(GEO.lathe([[0, 0], [r, 0], [r * 1.04, h * 0.5], [r * 1.08, h], [r * 1.16, h * 1.04]], 16), { pos: [x, y, z], rot: [0, x, 0], ...o, jit: 0.06 });
  const jr = (b, x, y, z, r, h, c) => { b.add(GEO.lathe([[0, 0], [r, 0], [r * 1.06, h * 0.6], [r * 0.6, h * 0.9], [r * 0.6, h]], 11), { pos: [x, y, z], rot: [0, x, 0], c, r: 0.22, tone: 0.2, jit: 0.03 }); b.add(GEO.cyl(r * 0.7, r * 0.7, h * 0.12, 11), { pos: [x, y + h * 1.04, z], c: 0xb88a4a, r: 0.5, tone: 0.15 }); };
  const stack = (b, x, y, z, n, r = 2.1, caps = false) => { for (let i = 0; i < n; i++) b.add(GEO.cyl(r, r * 0.55, 0.3, 14, !caps && i < n - 1), { pos: [x + 0.08 * Math.sin(i * 2.3), y + 0.17 + i * 0.36, z + 0.08 * Math.cos(i * 1.7)], rot: [0, i * 0.5, 0], c: 0xece4d6, r: 0.28, tone: 0.1 }); };
  const basket = (b, x, y, z, s = 1, c = 0xb81a14, c2 = 0xe8392a, d = 1) => {          // (d: how round the fruit is - 2 near the runway, where the camera passes close)
    b.add(GEO.lathe([[0, 0], [2.3, 0], [3.3, 2.1], [3.45, 2.2]], 14), { pos: [x, y, z], scale: s, c: 0x8a5a2a, c2: 0xb88a4a, r: 0.8, tone: 0.3, jit: 0.08 });
    for (let i = 0; i < 7; i++) { const a = i * 1.05, rr = i < 6 ? 1.9 : 0; b.add(GEO.ico(1.0 * s, d), { pos: [x + Math.cos(a) * rr * s, y + (2.3 + (i < 6 ? 0 : 0.9)) * s, z + Math.sin(a) * rr * s], rot: [i, i * 2, 0], scale: [1, 0.88, 1], c, c2, r: 0.2, tone: 0.16, pair: false }); }
  };
  const crate = (b, x, y, z, w, h, d, ry = 0) => {
    b.push([x, y, z], [0, ry, 0]); b.add(GEO.box(w - 0.5, h - 0.4, d - 0.5), { pos: [0, h / 2, 0], c: 0x4a3020, tone: 0.2 });
    for (let i = 0; i < 3; i++) b.add(GEO.box(w, h * 0.25, d), { pos: [0, h * (0.17 + 0.33 * i), 0], c: [WOOD, 0x8a6238, WOOD_L][(i + ((x * 7) | 0) + 30) % 3], c2: WOOD_L, r: 0.85, tone: 0.22, jit: 0.12 });
    b.pop();
  };
  const sack = (b, x, y, z, s = 1, ry = 0) => { b.add(GEO.ico(1, 2), { pos: [x, y + 2.7 * s, z], rot: [0, ry, 0.1], scale: [2.7 * s, 3.0 * s, 2.1 * s], c: 0x7a6040, c2: 0xb09468, r: 0.9, tone: 0.16, jit: 0.28 * s, pair: false }); b.add(GEO.cone(0.8 * s, 1.4 * s, 9), { pos: [x, y + 5.9 * s, z], c: 0xc4ae84, r: 0.9, tone: 0.15 }); };
  const barrel = (b, x, y, z, s = 1) => { b.add(GEO.lathe([[0, 0], [4.2, 0], [5.2, 5], [5.2, 8], [4.2, 13], [0, 13]], 15), { pos: [x, y, z], rot: [0, x, 0], scale: s, c: WOOD_D, c2: WOOD, r: 0.8, tone: 0.24, jit: 0.15 }); for (const h of [3.4, 9.6]) b.add(GEO.cyl(5.0 * s, 5.0 * s, 0.7 * s, 15, true), { pos: [x, y + h * s, z], rot: [0, x, 0], ...IRON }); };
  const ladle = (b, x, y, z) => { b.add(GEO.box(0.3, 5.5, 0.2), { pos: [x, y - 2.9, z], rot: [0, 0, 0.06], ...STEEL }); b.add(GEO.lathe([[0, 0], [0.8, 0.2], [1.1, 0.9]], 11), { pos: [x - 0.2, y - 6.4, z], rot: [1.2, 0, 0], ...COPPER }); };
  const braid = (b, x, y, z, n = 7) => { b.add(GEO.box(0.2, n * 0.95 + 1, 0.2), { pos: [x, y - n * 0.47, z], c: 0xb8a070, tone: 0.1 }); for (let i = 0; i < n; i++) b.add(GEO.ico(0.78, 1), { pos: [x + Math.sin(i * 2.4) * 0.6, y - 1.2 - i * 0.95, z + Math.cos(i * 2.4) * 0.6], rot: [i, i * 1.3, 0], scale: [1, 1.15, 1], c: i % 2 ? 0xd9c4dc : 0xf4ecee, c2: 0xfaf4ee, r: 0.4, tone: 0.1, pair: false }); };
  const chilli = (b, x, y, z, n = 13) => { for (let i = 0; i < n; i++) { const a = i * 2.4; b.add(GEO.cone(0.32, 2.3, 6), { pos: [x + Math.cos(a) * 0.55, y - 1.4 - i * 0.44, z + Math.sin(a) * 0.55], rot: [Math.PI + Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], c: i % 3 ? 0xc81e14 : 0xe0401a, r: 0.25, tone: 0.2 }); } };
  const loaf = (b, x, y, z, ry = 0) => b.add(GEO.ico(1, 2), { pos: [x, y + 0.8, z], rot: [0, ry, 0], scale: [2.2, 0.95, 1.1], c: 0x9a5a26, c2: 0xd9a253, r: 0.8, tone: 0.16, jit: 0.1, pair: false });
  /** a row of jars, bottles, copper and plates between two floor points */
  const dress = (b, a, c, y, step = 2.9) => {
    const n = Math.floor(Math.hypot(c[0] - a[0], c[1] - a[1]) / step);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, k = rd();
      if (k < 0.38) jr(b, x, y, z, 0.85 + 0.3 * rd(), 2.2 + rd() * 2, JARC[(rd() * 8) | 0]); else if (k < 0.6) bottle(b, x, y, z, [0x3a5a2a, 0xb8a02a, 0x6a2a2a, 0x9aa89a][(rd() * 4) | 0], 0.9 + 0.3 * rd(), 0.1);
      else if (k < 0.82) pot(b, x, y, z, 1.1 + rd() * 0.5, 1.6 + rd()); else stack(b, x, y, z, 3 + ((rd() * 4) | 0), 1.3);
    }
  };
  /** pendant lamp: (x, y, z) is the bulb; it paints its pool into the set, mirrors in the floor and is a practical for the light rig */
  const lampAt = (b, x, y, z, top, o = {}) => {
    const cp = o.copper !== false;
    b.add(GEO.lathe([[0.4, 3.0], [1.0, 2.4], [3.2, 0.35], [3.5, 0]], 14), { pos: [x, y - 0.7, z], c: cp ? 0x7a3c20 : 0x241f2a, c2: cp ? 0xb86a3c : 0x3a3038, m: 1, r: 0.4, tone: 0.3, pair: false, jit: 0.07 });
    b.add(GEO.lathe([[3.4, 0.02], [0.95, 2.3], [0.2, 2.8]], 14), { pos: [x, y - 0.7, z], c: 0xa85424, c2: 0xd08040, e: 1.5, r: 0.8, tone: 0.25, pair: false, jit: 0.05 });       // the lit inside of the shade
    b.add(GEO.ico(0.55, 0), { pos: [x, y, z], c: 0xffd9a0, e: 14, tone: 0.05 });
    b.add(GEO.box(0.16, top - y - 2.3, 0.16), { pos: [x, (top + y + 2.3) / 2, z], c: 0x1c1a20, tone: 0 });
    const k = o.k ?? 1;
    bake.push({ p: [x, y - 1, z], c: warm, k: 0.55 * k, rad: 11 }, { p: [x, y + 3, z], c: warm, k: 0.2 * k, rad: 13 }); wet.push({ p: [x, y, z], r: 1.5, c: lin(0xffa040, 2.6 * k) });
    oven('kitchen', 'lamp', [x, y - 0.1, z], k, { r: 0.9 });
    rays.ray([x, y - 0.6, z], [0, -y * 0.97, 0], 5.5, 20, wc, M.lampRay * k); rays.glow([x, y - 0.2, z], 5, wc, 0.12);
    fx.practicals.push({ x, y: y - 3, z, color: 0xffc080, intensity: 250 * k, flicker: 0.03, keep: true, group: o.group });
  };
  /** a wall lantern: an iron cage round a glowing core, its pool of light baked on the masonry (dx, dz: the side it hangs out to) */
  const lanternAt = (b, x, y, z, dx, dz, k = 1, group = false) => {
    const px = x + dx * 1.7, pz = z + dz * 1.7;
    b.add(GEO.box(dx ? 2.2 : 0.3, 0.3, dz ? 2.2 : 0.3), { pos: [x + dx * 0.9, y + 2.4, z + dz * 0.9], ...IRON });
    b.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [px, y, pz], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false }); b.add(GEO.ico(0.5, 0), { pos: [px, y, pz], c: 0xffd9a0, e: 12, tone: 0.05 });
    b.add(GEO.cone(1.7, 1.3, 5), { pos: [px, y + 1.95, pz], ...IRON }); b.add(GEO.cyl(1.3, 1.0, 0.35, 5), { pos: [px, y - 1.45, pz], ...IRON });
    bake.push({ p: [px + dx * 1.2, y - 0.5, pz + dz * 1.2], c: warm, k: 1.5 * k, rad: 10 }); wet.push({ p: [px, y, pz], r: 1.6, c: lin(0xffa040, 2.4) }); rays.glow([px, y, pz], 8, wc, 0.16); oven(group === 'corr' ? 'corridor' : 'kitchen', 'lantern', [px, y, pz], k, { r: 1.0 });
    if (group !== false) fx.practicals.push({ x: px + dx * 2, y: y - 1, z: pz + dz * 2, color: 0xffc890, intensity: 210 * k, flicker: 0.1, keep: true, group });
  };
  /** an iron rail hung from the beams, loaded with copper pans, ladles, garlic braids and chilli strings */
  const rail = (x0, x1, y, z, step = 4.2, short = false) => {          // short: a lighter load (over the table run, where the camera looks along it)
    for (let x = x0; x < x1; x += 16) { const w = Math.min(16, x1 - x); sm.add(GEO.box(w, 0.5, 0.5), { pos: [x + w / 2, y, z], ...IRON, jit: 0.05 }); }
    for (const bx of BEAMS) if (bx > x0 && bx < x1) sm.add(GEO.box(0.22, 38.6 - y, 0.22), { pos: [bx, (38.6 + y) / 2, z], ...IRON });
    for (let x = x0 + 1.6; x < x1 - 1; x += step) {
      const k = rd(), xx = x + (rd() - 0.5);
      if (k < 0.5) pan(sm, xx, y - 0.3, z, 1.5 + rd() * 0.6, 1.57 + (rd() - 0.5) * 1.1, 2.6 + rd() * 1.2); else if (k < 0.64) ladle(sm, xx, y, z); else if (k < 0.82) braid(sm, xx, y - 0.3, z, short ? 3 + ((rd() * 2) | 0) : 5 + ((rd() * 3) | 0)); else chilli(sm, xx, y - 0.3, z, short ? 7 : 11);
    }
  };
  /** a stone top made of slabs (flat: things stand and run on it) */
  const slabs = (b, x0, x1, z0, z1, top, th, n, rows = 2) => { const w = (x1 - x0) / n, d = (z1 - z0) / rows; for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) b.add(GEO.box(w - 0.07, th, d - 0.07), { pos: [x0 + w * (i + 0.5), top - th / 2, z0 + d * (j + 0.5)], c: STN[(rd() * 5) | 0], r: 0.45, tone: 0.15, jit: 0 }); };
  const fireAt = (x, y, z, n, s, o = {}) => {              // a ring of flames + its baked glow + its mirror image + a practical
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; fires.push({ x: x + Math.cos(a) * (o.r ?? 1.3), y, z: z + Math.sin(a) * (o.r ?? 1.3), s, h: o.h ?? 2.0 }); }
    bake.push({ p: [x, y + 2.3, z], c: fire, k: o.bk ?? 1.2, rad: o.rad ?? 8 }); wet.push({ p: [x, y + 1.6, z], r: 2, c: lin(0xff7a28, 4) }); oven('kitchen', 'fire', [x, y + 2.6, z], o.bk ?? 1.2, { r: 1.6 });
    rays.glow([x, y + 1.6, z], o.glow ?? 13, lin(0xff7a28), 0.22);
    fx.practicals.push({ x, y: y + 3.5, z: z + (o.dz ?? 2), color: 0xff8c3a, intensity: o.pk ?? 520, flicker: 0.3, keep: true, flare: o.flare });
  };

  // ------------------------------------------------------------------ floors: wet terracotta in the kitchen, cool stone flags in the corridor
  const solidAt = (x, z) => OCC.some((o, i) => i < 5 && x > o[0] && x < o[1] && z > o[2] && z < o[3]);
  const FT = { rects: [[R.x0, R.z0, R.x1, R.z1], [K.x0, R.z1, K.x1, K.z1 + 2]], y: 0, place: 'kitchen', map: 0, tile: 4.75, org: [L.corrX - 2.375, L.aisleN - 2.375], pal: FLOOR_K, joint: 0x3a2219, vary: 0.34, tilt: 1, polish: 0.92, wet: 0.5, name: 'floor' };
  { const n = (a, b, s) => { let k = 0; for (let x = a; x < b - 0.05; x += s) k++; return k; }; for (let i = 9 * (n(R.x0, R.x1, 4) * n(R.z0, R.z1, 4) + n(K.x0, K.x1, 5.2) * n(R.z1, K.z1 + 2, 5.2)); i > 0; i--) rd(); }     // (...and the rest of the set is dressed exactly as before)

  // ------------------------------------------------------------------ walls: a stone base course, dressed stone above (warm grey / beige: the light brings the colour), arched openings
  const IN = [-12, 22, -28]; sh.face = IN;
  const north = (u, v, d) => [u, v, R.z0 + d], south = (u, v, d) => [u, v, R.z1 - d], west = (u, v, d) => [R.x0 + d, v, u], east = (u, v, d) => [R.x1 - d, v, u];
  const not = (list) => (m) => (u, v) => !list.some((w) => inArch(u, v, w, m));
  const wall = (b, map, U0, U1, keep, seed, top = WH, ring = 3.4, base = SB) => {
    blocks(b, map, U0, U1, 0, base, { keep: keep && keep(ring * 0.68), rowH: 4.4, minW: 6, maxW: 11, pal: STONE, relief: 0.5, seed });
    blocks(b, map, U0, U1, base, top, { keep: keep && keep(ring * 0.68), rowH: 3.9, minW: 5.5, maxW: 10.5, pal: MASON, relief: 0.4, seed: seed + 1 });
    backing(b, map, U0, U1, 0, top, keep ? keep(ring * 0.35) : null);
  };
  wall(sh, north, R.x0, R.x1, not(NWIN), 21); wall(sh, west, R.z0, R.z1, not(WWIN), 31); wall(sh, east, R.z0, R.z1, not(EWIN), 41); wall(sh, south, R.x0, R.x1, not([...PASSA, DOORA]), 51);
  const frame = (map, w) => {            // dark mullions against the sky
    const d = -3.6, o = { c: 0x14101a, r: 0.6, tone: 0.1 }, bar = (u0, v0, u1, v1) => sh.quad(map(u0, v0, d), map(u1, v0, d), map(u1, v1, d), map(u0, v1, d), o);
    bar(w.uc - 0.3, w.sill, w.uc + 0.3, w.vA + w.hw);
    for (const k of [-0.5, 0.5]) bar(w.uc + k * w.hw - 0.22, w.sill, w.uc + k * w.hw + 0.22, w.vA + w.hw * 0.86);
    for (let v = w.sill + 5.8; v < w.vA + 0.1; v += 5.8) bar(w.uc - w.hw, v - 0.22, w.uc + w.hw, v + 0.22);
  };
  const win = (map, w, seed, alongZ, sun) => {
    arch(sh, map, w, { ring: 3.4, depth: 5, proud: 0.8, pal: STONE, n: 9, seed }); frame(map, w);
    sm.add(GEO.cbox(alongZ ? 7.5 : w.hw * 2 + 6, 1.4, alongZ ? w.hw * 2 + 6 : 7.5, 0.4), { pos: map(w.uc, w.sill - 0.7, -1.6), c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.15 });
    bake.push({ p: map(w.uc, w.vA, 6), c: lin(0xffc488), k: sun ? 1.0 : 0.6, rad: 15 });
    for (const dv of [-9, 2]) wet.push({ p: map(w.uc, w.vA + dv, -3), r: 6, c: lin(0xffc890, sun ? 1.5 : 1.2) });
    const tp = map(w.uc - w.hw - 1.5, w.vA + w.hw + 2, 1.5), tq = map(w.uc + w.hw + 1.5, w.vA + w.hw + 1, 1.5), sx = alongZ ? 1.3 : 4.5, sz = alongZ ? 4.5 : 1.3;
    if (seed % 2) { bougainvillea(fo, tp[0], tp[1], tp[2], 150, sx, 20, sz, rd, M.flowerGlow); bougainvillea(fo, tq[0], tq[1] + 1, tq[2], 70, sx, 9, sz, rd, M.flowerGlow); vine(fo, tq[0], tq[1], tq[2], 14, sx * 0.7, 16, sz * 0.7, rd, M.leafGlow); }
    else { vine(fo, tp[0], tp[1], tp[2], 22, sx * 0.8, 22, sz * 0.8, rd, M.leafGlow); bougainvillea(fo, tq[0], tq[1], tq[2], 110, sx, 15, sz, rd, M.flowerGlow); }
  };
  for (const [m, l, k] of [[west, WWIN, 'west'], [east, EWIN, 'east'], [north, NWIN, 'north']]) for (const w of l) ovenWin('kitchen', k, m(w.uc - w.hw, w.sill, -5.2), m(w.uc + w.hw, w.vA + w.hw, -4.2));
  WWIN.forEach((w, i) => win(west, w, 5 + i, true, true)); EWIN.forEach((w, i) => win(east, w, 12 + i, true, false)); NWIN.forEach((w, i) => win(north, w, 17 + i, false, false));
  PASSA.forEach((w, i) => arch(sh, south, w, { ring: 3.2, depth: 2.6, proud: 0.7, pal: STONE, n: 11, seed: 61 + i }));
  arch(sh, south, DOORA, { ring: 3.2, depth: 0.15, proud: 1.7, pal: STONE, n: 9, seed: 66 });            // the wall is thin here (the corridor side keeps its old plane): the stone surround stands proud instead
  // the sun shafts of the five west windows
  { const S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), T = [-S[0] / sl, -S[1] / sl, -S[2] / sl];
    WWIN.forEach((w, i) => { for (let j = 0; j < 2; j++) { const y0 = w.sill + 7 + j * 13, len = y0 / -T[1] * 0.96; rays.ray([R.x0 + 0.5, y0, w.uc + (j ? 2.2 : -2.2)], T.map((c, k) => (c + (k === 1 ? (j - 0.5) * 0.05 : 0)) * len), 4.2, 8.5 + j * 2, M.rayCol, M.rayK * (1.25 - 0.35 * j) * (i % 2 ? 0.85 : 1), true); } }); }

  // ------------------------------------------------------------------ overhead: timber beams, shallow plastered vaults between them
  sh.face = [-12, 0, -28];
  for (let i = 0; i < BAYS.length - 1; i++) for (let s = 0; s < 5; s++) {
    const xa = BAYS[i] + (BAYS[i + 1] - BAYS[i]) * s / 5, xb = BAYS[i] + (BAYS[i + 1] - BAYS[i]) * (s + 1) / 5;
    for (let j = 0; j < 12; j++) { const z = R.z0 + j * 8.667, lo = (j + s) % 2 ? 0 : 0.2; sh.quad([xa, vaultY(xa) - lo, z + 0.08], [xb, vaultY(xb) - lo, z + 0.08], [xb, vaultY(xb) - lo, z + 8.59], [xa, vaultY(xa) - lo, z + 8.59], { c: PLASTER[(rd() * 4) | 0], r: 0.95, tone: 0.14 }); }
  }
  for (const x of BEAMS) {
    for (let j = 0; j < 6; j++) sh.add(GEO.cbox(4.4, 5.6, 17.4, 0.5), { pos: [x, 41.3 + 0.3 * Math.sin(x + j), R.z0 + 8.67 + j * 17.33], rot: [0, 0, 0.03 * Math.sin(x * 2 + j)], c: WOOD_D, c2: 0x5a3a22, r: 0.85, tone: 0.2, jit: 0.3 });
    for (const z of [R.z0 + 1.1, R.z1 - 1.1]) sh.add(GEO.cbox(5.4, 4.2, 2.4, 0.4), { pos: [x, 36.6, z], c: STONE[(rd() * 5) | 0], r: 0.9, tone: 0.14, jit: 0.15 });      // stone corbels under the beam ends
  }
  sh.face = IN;

  // ------------------------------------------------------------------ the service room behind the pass: a warm glow, a few silhouettes
  for (let i = 0; i < 10; i++) {
    const x = R.x0 + i * 15.8;
    sh.quad([x, 0, 58], [x + 15.8, 0, 58], [x + 15.8, 36, 58], [x, 36, 58], { c: 0xb87a4c, e: 0.3 + 0.25 * rd(), r: 0.9, tone: 0.2, face: [0, 10, 0] });
    sh.quad([x, 0, R.z1 + 2.6], [x + 15.8, 0, R.z1 + 2.6], [x + 15.8, 0, 58], [x, 0, 58], { c: 0x5a3426, r: 0.45, tone: 0.14, face: [0, 1e4, 30] });
    sh.quad([x, 36, R.z1 + 2.6], [x + 15.8, 36, R.z1 + 2.6], [x + 15.8, 36, 58], [x, 36, 58], { c: 0x2a1c1c, tone: 0.1, face: [0, -1e4, 30] });
  }
  for (const x of [R.x0, 46]) sh.quad([x, 0, R.z1 + 2.6], [x, 0, 58], [x, 36, 58], [x, 36, R.z1 + 2.6], { c: 0x7a5238, e: 0.3, tone: 0.1, face: [-30, 10, 40] });
  for (const x of [-92, -60, -30, 0, 30]) { sm.add(GEO.box(13, 24, 3), { pos: [x, 12, 55], c: 0x2a1810, tone: 0.2 }); for (const y of [8, 14, 20]) dress(sm, [x - 5.5, 53.2], [x + 5.5, 53.2], y + 0.4, 2.6); }
  for (const x of [-80, -30, 15]) oven('kitchen', 'room', [x, 27, 44], 1, { r: 3 });
  bake.push({ p: [-30, 20, 42], c: warm, k: 0.55, rad: 30 }, { p: [-80, 20, 42], c: warm, k: 0.45, rad: 30 }, { p: [15, 20, 42], c: warm, k: 0.45, rad: 30 });
  
  // ------------------------------------------------------------------ the range line on the north wall (the cooks stand at z = -64.5)
  const HZ0 = HOT.z0, HZ1 = HOT.z1, HC = (HZ0 + HZ1) / 2, T = HOT.top, STOVES = [0, 2, 3, 5, 6, 8, 10], FLAME = [2, 5, 8, 10];
  for (let i = 0; i < 11; i++) {
    const x = HOT.x0 + 6 + i * 12.2;
    if (STOVES.includes(i)) {
      big.add(GEO.cbox(11.8, 11.6, 11.4, 0.4), { pos: [x, 6.0, HC], c: 0x3a1614, c2: 0x5a221c, r: 0.35, m: 0.3, tone: 0.16, jit: 0.1 });
      big.add(GEO.cbox(12.3, 1.0, 12.2, 0.3), { pos: [x, T - 0.5, HC + 0.1], c: 0x2a2630, m: 0.8, r: 0.4, tone: 0.2, jit: 0 });
      sm.add(GEO.cbox(8.6, 5.6, 0.5, 0.2), { pos: [x, 5, HZ1 + 0.15], c: 0x2a1210, m: 0.4, r: 0.3, tone: 0.15 });
      sm.add(GEO.box(7.2, 3.2, 0.3), { pos: [x, 5.2, HZ1 + 0.42], c: 0xc8401a, c2: 0xff8a30, e: 1.5, tone: 0.5, pair: false });                // the firebox door: embers behind iron bars
      for (let k = 0; k < 5; k++) sm.add(GEO.box(0.6, 3.6, 0.3), { pos: [x - 3 + k * 1.5, 5.2, HZ1 + 0.6], ...IRON });
      sm.add(GEO.box(9, 0.5, 0.8), { pos: [x, 8.9, HZ1 + 0.7], c: 0xb89a5a, m: 1, r: 0.3 });
      for (let k = 0; k < 4; k++) sm.add(GEO.cyl(0.5, 0.6, 0.6, 6), { pos: [x - 3.6 + k * 2.4, 10.6, HZ1 + 0.3], rot: [1.57, 0, 0], c: 0xb89a5a, m: 1, r: 0.3, tone: 0.2 });
      bake.push({ p: [x, 4.5, HZ1 + 3.5], c: fire, k: 1.0, rad: 7 }); wet.push({ p: [x, 5.2, HZ1 + 0.6], r: 2.6, c: lin(0xff6a20, 3) }); oven('kitchen', 'embers', [x, 5.2, HZ1 + 2.0], 1, { r: 1.8 }); rays.glow([x, 5.2, HZ1 + 1], 13, lin(0xff6a20), 0.1);
      for (const [dx, dz] of [[-2.9, 2.9], [2.9, 2.9], [-2.9, -2.8], [2.9, -2.8]]) sm.add(GEO.cyl(2.0, 2.2, 0.4, 8), { pos: [x + dx, T + 0.2, HC + dz], ...IRON, c: 0x16141a });
      pot(sm, x - 2.9, T + 0.4, HC + 2.9, 2.2, 3.6, i % 3 ? COPPER : STEEL); fx.steam.push({ x: x - 2.9, y: T + 4.4, z: HC + 2.9, rate: 1.6, size: 2.2 });
      if (FLAME.includes(i)) {
        const px = x + 2.9, pz = HC - 2.8;
        sm.add(GEO.lathe([[0, 0], [2.4, 0], [3.1, 1.1]], 16), { pos: [px, T + 0.4, pz], ...COPPER, jit: 0.06 }); sm.add(GEO.lathe([[3.0, 1.1], [2.3, 0.12], [0, 0.12]], 16), { pos: [px, T + 0.4, pz], c: 0x4a2a1a, m: 0.6, r: 0.4, e: 0.5 });
        sm.add(GEO.box(4.6, 0.4, 0.6), { pos: [px - 0.6, T + 1.5, pz + 4.4], rot: [0, 1.4, 0.1], ...IRON, c: 0x4a3a34 });
        fireAt(px, T + 0.7, pz, 6, 1.7, { h: 2.2, flare: i === 5 || i === 10 });
      } else pot(sm, x + 2.9, T + 0.4, HC - 2.8, 1.8, 2.4, COPPER);
    } else {
      big.add(GEO.cbox(11.8, 11.6, 11.2, 0.4), { pos: [x, 6.0, HC], ...tl(i) });
      for (let k = 0; k < 4; k++) sm.add(GEO.cbox(2.5, 9.2, 0.5, 0.15), { pos: [x - 4.2 + k * 2.8, 6.2, HZ1 + 0.12], ...tl(i + k + 1) });
      big.add(GEO.cbox(12.3, 1.1, 12.3, 0.3), { pos: [x, T - 0.55, HC + 0.1], c: STN[i % 4], r: 0.5, tone: 0.14, jit: 0 });
      if (i % 3 === 1) { basket(sm, x - 2.5, T, HC - 1.5, 0.95); bottle(sm, x + 2.6, T, HC - 2.5, 0xb8a02a, 1.2, 0.4); bottle(sm, x + 4.2, T, HC - 1.2, 0x3a5a2a, 1.05, 0.05); }
      else { stack(sm, x - 3, T, HC - 2, 7, 2.0, true); pot(sm, x + 2.6, T, HC - 2.2, 2.0, 2.6); basilPot(sm, fo, x + 0.2, T, HC - 3.4, 0.7, rd); }
    }
  }
  const hx0 = HOT.x0 - 1, hx1 = HOT.x1 + 1, MAJ = [0xe8dcc0, 0x3f8a80, 0xd8b060, 0xe8dcc0, 0xb85a3a, 0xe8dcc0];
  for (let x = hx0; x < hx1 - 0.1; x += 3.09) for (let j = 0; j < 3; j++) sh.quad(north(x + 0.1, T + j * 3.1 + 0.1, 0.5), north(x + 3.0, T + j * 3.1 + 0.1, 0.5), north(x + 3.0, T + j * 3.1 + 3.0, 0.5), north(x + 0.1, T + j * 3.1 + 3.0, 0.5), { c: MAJ[(rd() * 6) | 0], r: 0.22, tone: 0.14 });      // old majolica behind the stoves
  for (let x = hx0; x < hx1 - 1; x += 17) { sm.add(GEO.cbox(16.9, 0.7, 4.2, 0.2), { pos: [x + 8.5, 23.4, HZ0 + 2.3], c: WOOD, tone: 0.16, jit: 0.08 }); sm.add(GEO.box(0.7, 2.6, 3.4), { pos: [x + 0.6, 21.9, HZ0 + 1.9], c: WOOD_D, tone: 0.15 }); }
  dress(sm, [hx0 + 1.5, HZ0 + 2.3], [hx1 - 1.5, HZ0 + 2.3], 23.8, 3.0);
  // the hood: a timber lintel on two stone piers, plaster rising into the vault; copper hangs from the lintel
  const LZ = HZ1 + 1.4;
  for (let x = hx0 - 1, k = 0; x < hx1; x += 17.25, k++) {
    sm.add(GEO.cbox(17.2, 2.6, 2.4, 0.4), { pos: [x + 8.62, 31, LZ + 0.2], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.2 });
    const c = [0xaa9c88, 0x9e9080, 0xb4a690][k % 3], xa = x, xb = x + 17.25;
    sh.quad([xa, 32.2, LZ + 1.2], [xb, 32.2, LZ + 1.2], [xb, 41, LZ - 4.6], [xa, 41, LZ - 4.6], { c, r: 0.95, tone: 0.12, face: [0, 30, 200] });
    sh.quad([xa, 41, LZ - 4.6], [xb, 41, LZ - 4.6], [xb, 50, LZ - 10.4], [xa, 50, LZ - 10.4], { c: [0xaa9c88, 0x9e9080, 0xb4a690][(k + 1) % 3], r: 0.95, tone: 0.12, face: [0, 30, 200] });
    sh.quad([xa, 32.1, HZ0 + 0.6], [xb, 32.1, HZ0 + 0.6], [xb, 32.1, LZ + 1.2], [xa, 32.1, LZ + 1.2], { c: 0x3a2620, tone: 0.1, face: [0, -1e4, -70] });
  }
  for (const [x, s] of [[hx0 - 1, -1], [hx1 + 0.75, 1]]) { sh.quad([x, 32.2, LZ + 1.2], [x, 50, LZ - 10.4], [x, 50, R.z0], [x, 32.2, R.z0], { c: 0x6f5a4a, r: 0.95, tone: 0.12, face: [x + s * 200, 40, -70] }); sm.add(GEO.cbox(2.4, 3.2, 12, 0.4), { pos: [x + s * 0.2, 28.2, HZ0 + 6], c: STONE[2], r: 0.9, tone: 0.16, jit: 0.2 }); }
  for (let x = hx0 + 2; x < hx1 - 2; x += 3.3) { const k = rd(), xx = x + (rd() - 0.5) * 0.8; if (k < 0.45) pan(sm, xx, 29.7, LZ - 0.4, 1.3 + rd() * 0.5, (rd() - 0.5) * 0.9, 2.0 + rd()); else if (k < 0.65) ladle(sm, xx, 29.7, LZ - 0.4); else if (k < 0.8) braid(sm, xx, 29.7, LZ - 0.4, 5); else if (k < 0.92) chilli(sm, xx, 29.7, LZ - 0.4, 10); }
  bake.push({ p: [-30, 24, HC + 3], c: warm, k: 0.5, rad: 22 }, { p: [10, 24, HC + 3], c: warm, k: 0.5, rad: 22 }, { p: [50, 24, HC + 3], c: warm, k: 0.5, rad: 22 });

  // ------------------------------------------------------------------ the long prep table: pale stone top (the runway), teal frame, a loaded lower shelf
  { // planks along the table; every plank is a chain of short boxes, so that the lamps' pools show on it
    for (let i = 0; i < 60; i++) rd(); const wr = rng(6021), x0 = A.x0 - 0.3, w = (A.x1 - A.x0 + 0.6) / 24, rows = 7, z0 = A.z0 - 0.3, d = (A.z1 - A.z0 + 0.6) / rows;
    for (let j = 0; j < rows; j++) { let c = BLOCK[(wr() * 6) | 0], left = 3 + ((wr() * 5) | 0), dy = 0; for (let i = 0; i < 24; i++) { const cut = --left <= 0; big.add(GEO.box(w - (cut ? 0.1 : 0), 1.3, d - 0.09), { pos: [x0 + w * (i + 0.5) - (cut ? 0.05 : 0), A.top - 0.65 + dy, z0 + d * (j + 0.5)], c, r: 0.42, tone: 0.1, jit: 0 }); if (cut) { c = BLOCK[(wr() * 6) | 0]; left = 4 + ((wr() * 5) | 0); dy = -wr() * 0.05; } } }
  }
  for (let i = 0; i <= 6; i++) for (const z of [A.z0 + 1.3, A.z1 - 1.3]) big.add(GEO.cbox(1.9, 11.8, 1.9, 0.3), { pos: [A.x0 + 1.4 + i * (A.x1 - A.x0 - 2.8) / 6, 5.9, z], ...tl(i) });
  for (let i = 0; i < 6; i++) {
    const w = (A.x1 - A.x0 - 2.8) / 6, x = A.x0 + 1.4 + (i + 0.5) * w;
    for (const z of [A.z0 + 1.0, A.z1 - 1.0]) big.add(GEO.box(w - 1.9, 2.3, 0.6), { pos: [x, 10.65, z], ...tl(i + 1), jit: 0.05 });
    big.add(GEO.box(w - 0.2, 0.7, A.z1 - A.z0 - 2.4), { pos: [x, 3.5, L.tableZ], c: [WOOD, 0x6a4a30, WOOD_L][i % 3], r: 0.8, tone: 0.18, jit: 0.06 });
  }
  for (const x of [A.x0 + 1.0, A.x1 - 1.0]) big.add(GEO.box(0.6, 2.3, A.z1 - A.z0 - 4), { pos: [x, 10.65, L.tableZ], ...tl(2), jit: 0.05 });
  for (let x = A.x0 + 5; x < A.x1 - 4; x += 6.4) for (const z of [A.z0 + 4.2, A.z1 - 4.2]) {
    const k = rd(), y = 3.85; if (k < 0.24) crate(sm, x, y, z, 5, 4, 5, (rd() - 0.5) * 0.4); else if (k < 0.44) basket(sm, x, y, z, 0.9, 0xc9a23a, 0xe8c85a); else if (k < 0.62) pot(sm, x, y, z, 2.0, 2.8); else if (k < 0.78) stack(sm, x, y, z, 7, 2.0); else if (k < 0.9) sack(sm, x, y, z, 0.62, rd() * 3);
  }
  // the top: dressed along both edges only, the middle strip is the runway (the chopping and the pastry cook have their own things on the north edge)
  const topItem = (x, z, k, s) => {
    const y = A.top;
    if (k < 0.16) basket(sm, x, y, z, 0.8, undefined, undefined, 2); else if (k < 0.3) { bottle(sm, x - 0.8, y, z, 0xb8a02a, 1.15, 0.4); bottle(sm, x + 0.6, y, z + 0.6 * s, 0x3a5a2a, 1.0, 0.05); jr(sm, x + 1.9, y, z, 0.8, 2.2, JARC[(rd() * 8) | 0]); }
    else if (k < 0.42) basilPot(sm, fo, x, y, z, 0.62, rd); else if (k < 0.54) stack(sm, x, y, z, 6, 1.8, true); else if (k < 0.66) { loaf(sm, x - 0.9, y, z, 0.3); loaf(sm, x + 1.6, y, z + 0.5 * s, -0.5); }
    else if (k < 0.78) { sm.add(GEO.cbox(5, 0.4, 3.2, 0.12), { pos: [x, y + 0.2, z], rot: [0, 0.1, 0], c: WOOD_L, r: 0.7, tone: 0.12 }); cheeseWedge(sm, x - 1.2, y + 0.4, z - 0.6, 0.6, 2.4, 1.8, 1.3, (x | 0) + 40); }
    else if (k < 0.9) pot(sm, x, y, z, 1.7, 2.2); else for (let i = 0; i < 4; i++) sm.add(GEO.ico(0.75 + 0.3 * rd(), 2), { pos: [x - 1.5 + i * 1.1, y + 0.75, z + (rd() - 0.5)], rot: [rd(), rd(), 0], c: [0x4f8f2f, 0x86b03a, 0xe0a82a, 0x7a2a5a][i % 4], r: 0.5, tone: 0.25, pair: false });
  };
  for (let x = A.x0 + 9; x < A.x1 - 15; x += 6.2) {
    if (Math.abs(x + 12) > 8.5 && Math.abs(x - 27) > 9.5) topItem(x + (rd() - 0.5), A.z0 + 2.4, rd(), 1);          // (stations of src/world/crowd.js: chop x = -12, pastry x = 27)
    const xs = x + 3 + (rd() - 0.5), ks = rd(); if (Math.abs(xs + 4) > 7.5) topItem(xs, A.z1 - 2.4, ks, -1);          // (keep the chef's station clear: his pot and board stand at x -6.4 .. -0.5)
  }
  for (const z of [L.tableZ - 4.7, L.tableZ + 4.7]) rail(-42, 54, 36.4, z, 4.2, true);          // (high and light: from the table camera they must not fill the top of the frame)

  // ------------------------------------------------------------------ the pasta counter: a teal cabinet with open plate shelves, pale stone top
  slabs(big, BC.x0 - 0.6, BC.x1 + 0.6, BC.z0 - 0.6, BC.z1 + 0.6, BC.top, 1.1, 18, 2);
  for (let i = 0; i < 5; i++) big.add(GEO.box(20.8, 11, 6), { pos: [BC.x0 + 10.5 + i * 21, 6.4, (BC.z0 + BC.z1) / 2], c: 0x2a2826, tone: 0.12 });
  big.add(GEO.box(BC.x1 - BC.x0 - 1, 0.9, BC.z1 - BC.z0 - 1), { pos: [(BC.x0 + BC.x1) / 2, 0.45, (BC.z0 + BC.z1) / 2], c: 0x1d1512, tone: 0.1 });
  for (let i = 0; i <= 14; i++) for (const [zf, s] of [[BC.z0, -1], [BC.z1, 1]]) {
    const xb = BC.x0 + 0.5 + i * 7.43;
    big.add(GEO.cbox(1.0, 11, 3.7, 0.2), { pos: [xb, 6.4, zf - s * 1.85], ...tl(i) });
    if (i === 14) continue;
    const x = xb + 3.7;
    if ((i + (s > 0 ? 1 : 0)) % 2) { for (let k = 0; k < 3; k++) sm.add(GEO.cbox(2.1, 10.2, 0.5, 0.15), { pos: [x - 2.15 + k * 2.15, 6.4, zf - s * 0.3], ...tl(i + k) }); continue; }
    for (const y of [1.3, 6.6]) { sm.add(GEO.box(6.5, 0.6, 3.5), { pos: [x, y, zf - s * 1.8], ...tl(i + 1), jit: 0.04 }); const k = rd(); if (k < 0.6) { stack(sm, x - 1.6, y + 0.3, zf - s * 1.9, 5 + ((rd() * 4) | 0), 1.9); if (rd() < 0.7) stack(sm, x + 1.9, y + 0.3, zf - s * 2.0, 3 + ((rd() * 3) | 0), 1.6); } else if (k < 0.85) { pot(sm, x - 1.4, y + 0.3, zf - s * 1.9, 1.6, 2.0); pot(sm, x + 1.7, y + 0.3, zf - s * 1.9, 1.2, 1.5); } else crate(sm, x, y + 0.3, zf - s * 1.9, 4.6, 3.2, 3, 0); }
  }
  for (let x = BC.x0 + 6; x < BC.x1 - 5; x += 8.5) {            // on top: kept on the north half (the scripted things fall from the south edge)
    const z = BC.z0 + 3.6 + (rd() - 0.5) * 2, k = rd(), y = BC.top;
    if (k < 0.2) basket(sm, x, y, z, 0.9); else if (k < 0.38) { stack(sm, x, y, z, 8, 2.0, true); pot(sm, x + 3.2, y, z, 1.4, 1.8); } else if (k < 0.54) basilPot(sm, fo, x, y, z, 0.7, rd); else if (k < 0.7) { bottle(sm, x, y, z, 0xb8a02a, 1.2, 0.4); bottle(sm, x + 1.4, y, z + 0.5, 0x6a2a2a, 1.05, 0.05); jr(sm, x - 1.6, y, z, 0.9, 2.6, JARC[(rd() * 8) | 0]); }
    else if (k < 0.85) { crate(sm, x, y, z, 5, 2.6, 5, (rd() - 0.5) * 0.4); for (let i = 0; i < 5; i++) sm.add(GEO.ico(0.85, 0), { pos: [x - 1.4 + (i % 3) * 1.4, y + 2.9, z - 0.8 + ((i / 3) | 0) * 1.5], rot: [i, i, 0], c: 0xd9b04a, c2: 0xe8c85a, r: 0.5, tone: 0.2, pair: false }); } else { sack(sm, x, y, z, 0.6, rd() * 3); loaf(sm, x + 3, y, z, 0.4); }
  }
  rail(-46, 42, 32.6, BC.z0 + 4);

  // ------------------------------------------------------------------ the pass: a teal counter under the arcade, lamps in the arches
  slabs(big, PS.x0, PS.x1, PS.z0 - 0.4, PS.z1 + 2.4, PS.top, 1.1, 24, 2);
  for (let i = 0; i < 7; i++) big.add(GEO.box(19.9, 11.9, 9.4), { pos: [PS.x0 + 10 + i * 20, 5.95, PS.z0 + 5.2], c: 0x2a2826, tone: 0.12 });
  for (let x = PS.x0, i = 0; x < PS.x1 - 0.1; x += 5, i++) sm.add(GEO.cbox(4.8, 11.3, 0.6, 0.15), { pos: [x + 2.5, 6.1, PS.z0 + 0.3], ...tl(i) });
  PASSA.forEach((w, i) => {
    lampAt(lp, w.uc, 27.2, PS.z0 + 5.5, vaultY(w.uc), { copper: i % 2 === 0, k: 0.9 });
    const y = PS.top; stack(sm, w.uc - 9, y, PS.z0 + 6, 6 + i, 2.0, true); stack(sm, w.uc - 4.6, y, PS.z0 + 7.4, 3 + i, 1.7, true); basket(sm, w.uc + 6.5, y, PS.z0 + 6.5, 0.9, i % 2 ? 0xc9a23a : 0xb81a14, i % 2 ? 0xe8c85a : 0xe8392a);
    pot(sm, w.uc + 1.5, y, PS.z0 + 7.2, 1.9, 2.4); bottle(sm, w.uc + 10.5, y, PS.z0 + 7, 0x3a5a2a, 1.2, 0.05); bottle(sm, w.uc + 11.8, y, PS.z0 + 6, 0xb8a02a, 1.1, 0.4);
  });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {            // gingham over the edge of the pass
    const q = (a, c) => [-67 + a * 1.25 + 0.12 * Math.sin(c * 1.7), c < 2 ? PS.top + 0.08 : PS.top - (c - 2) * 1.5, c < 2 ? PS.z0 + 2.2 - c * 1.5 : PS.z0 - 1.15 - 0.14 * Math.sin(a * 2.2 + c)], u = (a, c) => [a * 0.75, c * 0.75];
    cl.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), { c: 0xffffff, r: 0.9, tone: 0.1, split: 0.06, uv: [u(i, j), u(i + 1, j), u(i + 1, j + 1), u(i, j + 1)] });
  }

  // ------------------------------------------------------------------ east end: the dish counter under the windows, the brick oven, a dresser on the pier between them
  for (let i = 0; i < 4; i++) { big.add(GEO.cbox(11.4, 1.1, 9.95, 0.25), { pos: [82.4, 12.45, -29 + i * 10], c: STN[i], r: 0.5, tone: 0.1, jit: 0 }); big.add(GEO.cbox(10.2, 11.7, 9.9, 0.3), { pos: [82.9, 5.9, -29 + i * 10], ...tl(i) }); for (let k = 0; k < 4; k++) sm.add(GEO.cbox(0.5, 9.4, 2.3, 0.15), { pos: [77.6, 6.2, -32.7 + i * 10 + k * 2.47], ...tl(i + k + 1) }); }
  for (const z of [-26, -14]) sm.add(GEO.lathe([[0, 0], [2.6, 0], [3.4, 1.6], [3.6, 1.7]], 9), { pos: [82.5, 13, z], ...COPPER, jit: 0.08 });
  for (let i = 0; i < 3; i++) stack(sm, 82, 13, -4 + i * 4.2, 6 + i * 3, 1.9, true);
  pot(sm, 83.5, 13, -20, 2.2, 3.2); pot(sm, 84, 13, -32, 1.8, 2.4, STEEL); bottle(sm, 85.5, 13, -8, 0x3a5a2a, 1.2, 0.05); fx.steam.push({ x: 82.5, y: 14.5, z: -26, rate: 1.6, size: 2.6 });
  { // dresser shelves on the pier between oven and window
    for (const y of [16, 22.5, 29]) { sm.add(GEO.cbox(4.4, 0.7, 10.6, 0.2), { pos: [85.6, y, -40], c: WOOD, tone: 0.16, jit: 0.08 }); dress(sm, [85.4, -44.6], [85.4, -35.4], y + 0.4, 2.5); }
    for (const z of [-45.2, -34.8]) sm.add(GEO.cbox(4.4, 16, 0.8, 0.2), { pos: [85.7, 23, z], c: TEAL_D, c2: TEAL, tone: 0.2, jit: 0.08 });
    sack(sm, 83.5, 0, 10.5, 0.9, 0.5); barrel(big, 83, 0, 18, 0.9);
  }
  { // the brick oven: its mouth looks down the north aisle
    const OVB = [0x8a5e4c, 0x7a5444, 0x956a56, 0x6e4c40, 0x8a7668, 0x9a7a62];      // old, smoke-dulled brick (the fire in its mouth gives the colour)
    const O = OVEN, face = (u, v, d) => [O.x - d, v, u], mouth = { uc: O.uc, hw: O.hw, sill: O.sill, vA: O.vA }, keep = (m) => (u, v) => !inArch(u, v, mouth, m), PAL = [0xa3563a, 0x8a4a36, 0xb86a4a];
    sh.face = [20, 20, O.uc];
    blocks(sh, face, O.z0, O.z1, 0, 34, { keep: keep(2.4), rowH: 2.8, minW: 4, maxW: 7, pal: OVB, relief: 0.4, seed: 71 }); backing(sh, face, O.z0, O.z1, 0, 34, keep(1.2), 2);
    arch(sh, face, mouth, { ring: 3.4, depth: 8, proud: 0.7, pal: PAL, n: 9, seed: 8, block: 2.6, back: 0x2a1410 });
    sh.quad([O.x, O.sill, O.uc - O.hw], [O.x, O.sill, O.uc + O.hw], [O.x + 8, O.sill, O.uc + O.hw], [O.x + 8, O.sill, O.uc - O.hw], { c: 0x3a221a, face: [O.x, 1e3, O.uc] });
    for (const [z, s] of [[O.z0, -1], [O.z1, 1]]) { const m = (u, v, d) => [u, v, z + s * d]; sh.face = [83, 20, z + s * 60]; blocks(sh, m, O.x, R.x1, 0, 34, { rowH: 2.8, minW: 4, maxW: 7, pal: OVB, seed: 73 + s }); backing(sh, m, O.x, R.x1, 0, 34, null); }
    for (let i = 0; i < 3; i++) {            // the hood tapers up into the vault
      const t0 = i / 3, t1 = (i + 1) / 3, za = (t) => O.z0 + 7 * t, zb = (t) => O.z1 - 7 * t, xf = (t) => O.x + 5 * t, y = (t) => 35 + 15 * t, c = [0xb89a7c, 0xa88a6e, 0xc4a686][i];
      sh.quad([xf(t0), y(t0), za(t0)], [xf(t0), y(t0), zb(t0)], [xf(t1), y(t1), zb(t1)], [xf(t1), y(t1), za(t1)], { c, r: 0.95, tone: 0.12, face: [-100, 40, O.uc] });
      sh.quad([xf(t0), y(t0), za(t0)], [xf(t1), y(t1), za(t1)], [R.x1, y(t1), za(t1)], [R.x1, y(t0), za(t0)], { c, r: 0.95, tone: 0.12, face: [83, 40, -300] });
      sh.quad([xf(t0), y(t0), zb(t0)], [xf(t1), y(t1), zb(t1)], [R.x1, y(t1), zb(t1)], [R.x1, y(t0), zb(t0)], { c, r: 0.95, tone: 0.12, face: [83, 40, 300] });
    }
    sh.face = IN;
    sm.add(GEO.cbox(10.6, 1.7, O.z1 - O.z0 + 1.6, 0.4), { pos: [O.x + 4.4, 34.7, (O.z0 + O.z1) / 2], c: 0x8d8279, r: 0.8, tone: 0.12, jit: 0.15 });
    sm.add(GEO.cbox(3.6, 1.2, 18, 0.3), { pos: [O.x - 1.0, O.sill - 0.5, O.uc], c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.12 });
    for (let i = 0; i < 4; i++) sm.add(GEO.cyl(0.55, 0.7, 5.5, 5), { pos: [O.x + 4.5, O.sill + 0.7 + (i % 2) * 0.7, O.uc - 2.5 + i * 1.6], rot: [1.57, 0, 0.5 * i - 0.7 + 1.57], c: 0x2a1610, e: 0.6, tone: 0.3 });
    for (let i = 0; i < 7; i++) fires.push({ x: O.x + 4 + (i % 3) * 0.8, y: O.sill + 0.4, z: O.uc - 3.6 + i * 1.2, s: 2.0 + (i % 3) * 0.8, h: 1.7 });
    bake.push({ p: [O.x + 4, O.sill + 4, O.uc], c: fire, k: 2.0, rad: 6.5 }, { p: [O.x - 8, 15, O.uc], c: fire, k: 0.8, rad: 16 }); wet.push({ p: [O.x + 2, 17, O.uc], r: 4.5, c: lin(0xff6218, 4) }); oven('kitchen', 'oven', [O.x + 2.5, O.sill + 4, O.uc], 1, { r: 3 });
    rays.glow([O.x - 1, 18, O.uc], 26, lin(0xff6a20), 0.2); fx.practicals.push({ x: O.x - 6, y: 16, z: O.uc, color: 0xff8c3a, intensity: 620, flicker: 0.25, keep: true });
    for (const z of [O.z1 + 3.5, O.z0 - 3]) for (let i = 0; i < 5; i++) sm.add(GEO.cyl(0.9, 1.0, 6, 5), { pos: [84.5, 1 + ((i / 3) | 0) * 1.8, z + (i % 3) * 2.0 - 2 + ((i / 3) | 0)], rot: [0, 0, 1.57], c: 0x6a4a30, c2: 0x9a7448, tone: 0.25, jit: 0.1 });      // firewood
  }

  // ------------------------------------------------------------------ west end: the copper cauldron on its embers, barrels and sacks under the windows, the delivery corner
  {
    const C = CAUL; big.push([C.x, 0, C.z], null, C.k); sm.push([C.x, 0, C.z], null, C.k);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; big.add(GEO.cbox(3.6, 2.0 + 0.5 * rd(), 2.2, 0.4), { pos: [Math.cos(a) * 6.0, 1.0, Math.sin(a) * 6.0], rot: [0, -a + 1.57, 0], c: STONE[(rd() * 5) | 0], r: 0.85, tone: 0.14, jit: 0.2 }); }
    sm.add(GEO.cyl(5.0, 5.0, 0.5, 9), { pos: [0, 0.6, 0], c: 0xff5a1a, e: 2.2, tone: 0.5, pair: false, jit: 0.2 });
    big.add(GEO.lathe([[0, 2.5], [4.0, 2.55], [6.0, 2.9], [6.9, 3.6], [7.25, 4.6], [7.36, 5.8], [7.4, 7.0], [7.4, 8.2], [7.38, 9.4], [7.3, 10.6]], 28), { c: 0x8a4a2c, c2: 0xd88a5a, m: 1, r: 0.3, tone: 0.12, hue: 0.1, pair: false, jit: 0.1 });
    sm.add(GEO.torus(7.3, 0.6, 5, 20), { pos: [0, 10.7, 0], rot: [1.5708, 0, 0], c: 0xf0aa7c, m: 1, r: 0.22, tone: 0.16, hue: 0.1, e: 0.1 });
    sm.add(GEO.lathe([[6.9, 10.7], [6.4, 9.8], [0, 9.5]], 12), { c: 0x9a3a16, c2: 0x5a2410, m: 0.2, r: 0.3, tone: 0.25, e: 0.06 });
    for (const a of [0.95, -2.3]) { sm.push([Math.cos(a) * 7.45, 8.6, Math.sin(a) * 7.45], [0, 1.5708 - a, 0]); sm.add(GEO.torus(2.2, 0.42, 5, 9, Math.PI), { rot: [1.95, 0, 0], c: 0xf0a878, m: 1, r: 0.28, tone: 0.16, hue: 0.1, pair: false }); sm.pop(); }
    for (let i = 0; i < 3; i++) sm.add(GEO.box(0.9, 2.6, 0.9), { pos: [Math.cos(i * 2.09 + 0.5) * 4.6, 1.4, Math.sin(i * 2.09 + 0.5) * 4.6], ...IRON });
    big.pop(); sm.pop();
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; fires.push({ x: C.x + Math.cos(a) * 5.9 * C.k, y: 0.7, z: C.z + Math.sin(a) * 5.9 * C.k, s: 0.8, h: 1.4 }); }
    bake.push({ p: [C.x, 1.0, C.z], c: fire, k: 0.8, rad: 8 }, { p: [C.x + 6, 2, C.z - 5], c: fire, k: 0.5, rad: 7 }); wet.push({ p: [C.x + 3, 1.5, C.z - 4], r: 3, c: lin(0xff5a18, 2.2) }); for (let i = 0; i < 6; i++) oven('kitchen', 'cauldron', [C.x + Math.cos(i * 1.047) * 6.4 * C.k, 1.6, C.z + Math.sin(i * 1.047) * 6.4 * C.k], 1, { r: 1.2 }); rays.glow([C.x + 3, 2, C.z - 4], 20, lin(0xff5a18), 0.1);
    fx.steam.push({ x: C.x, y: 10.6, z: C.z, rate: 5, size: 5.5, big: true }); fx.practicals.push({ x: C.x + 7, y: 5, z: C.z - 6, color: 0xff8c3a, intensity: 420, flicker: 0.25, keep: true });
    barrel(big, -107, 0, -34, 0.95); barrel(big, -107.4, 0, 17.5, 1.0); barrel(big, -107.2, 0, -50.5, 0.8); sack(sm, -107.5, 0, -16.5, 1.0, 0.4); sack(sm, -108, 0, -11, 0.85, 1.9); crate(big, -107.6, 0, -25, 7, 4.4, 8, 0.05); crate(sm, -107.4, 4.4, -25.3, 6.2, 3.8, 6.4, -0.1); basket(sm, -107.4, 8.2, -25.3, 1.0);
    basilPot(sm, fo, -110.5, 19.7, -42.5, 0.75, rd); basilPot(sm, fo, -110.5, 19.7, -4, 0.7, rd); pot(sm, -110.6, 19.7, -27.5, 1.6, 2.2);
    // the north-west corner, where the film starts: a stone counter under the window, the delivery behind the cheese crate
    big.add(GEO.cbox(24, 11.6, 6.6, 0.5), { pos: [-88, 5.8, R.z0 + 3.4], c: 0x6f6a74, c2: 0x8d8279, r: 0.85, tone: 0.16, jit: 0.22 }); slabs(big, -100.4, -75.6, R.z0, R.z0 + 7.2, 12.6, 1.2, 4, 1);
    pot(sm, -96, 12.6, R.z0 + 3.6, 2.4, 3.2); dress(sm, [-92, R.z0 + 3.2], [-80, R.z0 + 3.2], 12.6, 2.6); basilPot(sm, fo, -78, 12.6, R.z0 + 3.6, 0.8, rd); basilPot(sm, fo, -92, 19.7, R.z0 - 1.2, 0.7, rd);
    crate(big, -107.3, 0, -71.5, 7, 4.5, 8, 0.1); crate(sm, -107, 4.5, -71.8, 6.2, 4, 6.6, -0.12); sack(sm, -106, 0, -77, 1.0, 0.3); sack(sm, -102.6, 0, -76.6, 0.9, -0.5); sack(sm, -104.6, 4.6, -77, 0.8, 1.2);
    barrel(big, -70, 0, R.z0 + 5.2, 0.9);
    bake.push({ p: [-100, 6, -66], c: lin(0xffa860), k: 0.7, rad: 12 }, { p: [-104.5, 5, -57.5], c: lin(0xffa860), k: 0.9, rad: 9 });
    crate(big, -108.2, 0, -60.4, 6, 3.6, 5.6, 0.06); basket(sm, -108.2, 3.6, -60.4, 0.95); basilPot(sm, fo, -108.6, 0, -55.4, 1.0, rd);            // behind the rat in his first close-up            // the sun pool on the floor bounces into the corner where the film starts
  }

  // ------------------------------------------------------------------ pendant lamps over the aisles; garlic and chillies from the beams
  for (const [z, x0] of [[L.aisleN, -84], [L.aisleS, -70], [L.aisleP, -84]]) for (let i = 0; i < 6; i++) { const x = x0 + i * 28; lampAt(lp, x, 31, z, vaultY(x), { copper: (i + (z > -30 ? 1 : 0)) % 3 !== 0 }); }
  for (let i = 0; i < 5; i++) { const x = -44 + i * 23; lampAt(lp, x, 32.5, L.tableZ + (i % 2 ? 1.2 : -0.8), vaultY(x), { copper: i % 2 === 0, k: 0.62 }); }          // over the big table
  for (const x of BEAMS) for (const z of [L.aisleP + 4.5, L.aisleS + 4.5, L.aisleN + 3.5, 12]) { const k = rd(); if (k < 0.4) braid(sm, x + 2.4, 38.2, z, 7); else if (k < 0.75) chilli(sm, x - 2.4, 38.2, z, 15); else { braid(sm, x + 2.4, 38.2, z, 6); chilli(sm, x + 2.4, 38.2, z + 2.5, 12); } }

  // wall lanterns on the piers between the windows and the arches (glow + baked pools only: the pendant lamps are the practicals)
  for (const z of [-51, -33.75, -16.5, 0.5]) lanternAt(lp, R.x0 + 0.2, 29, z, 1, 0); lanternAt(lp, R.x0 + 0.2, 25, -72.5, 1, 0); lanternAt(lp, R.x0 + 0.2, 27, 19, 1, 0);
  lanternAt(lp, R.x1 - 0.2, 28, -10.5, -1, 0); lanternAt(lp, R.x1 - 0.2, 28, 15, -1, 0); lanternAt(lp, -106, 27, R.z0 + 0.2, 0, 1); lanternAt(lp, -68, 27, R.z0 + 0.2, 0, 1);
  for (const x of [-65, -30, 5, 46]) lanternAt(lp, x, 27, R.z1 - 0.2, 0, -1);
  bougainvillea(fo, 53.5, 33, R.z1 - 2.4, 120, 3.5, 16, 1.0, rd, M.flowerGlow); vine(fo, 62, 34, R.z1 - 2.4, 26, 8, 6, 0.9, rd, M.leafGlow); vine(fo, 71, 32, R.z1 - 2.4, 16, 2, 16, 0.9, rd, M.leafGlow);

  // ------------------------------------------------------------------ the back corridor: stone and brick, low joists, wall lanterns, stores along the walls
  {
    const cw = (u, v, d) => [K.x0 + d, v, u], ce = (u, v, d) => [K.x1 - d, v, u], cn = (u, v, d) => [u, v, R.z1 + 0.3 + d * 0.5], cs = (u, v, d) => [u, v, K.z1 - d], Z0 = R.z1 + 0.3, FC = [62, 14, 80];
    co.face = FC;
    wall(co, cw, Z0, K.z1, null, 81, K.h, 3.2, 12); wall(co, ce, Z0, K.z1, null, 83, K.h, 3.2, 12);
    wall(co, cn, K.x0, K.x1, not([DOORA]), 85, K.h, 3.2, 12); arch(co, cn, DOORA, { ring: 3.2, depth: 0.3, proud: 0.3, pal: STONE, n: 9, seed: 67 });
    const keepS = () => (u, v) => !(u > K.x0 + 3 && u < K.x1 - 3 && v < 30.6); wall(co, cs, K.x0, K.x1, keepS, 87, K.h, 3.2, 12);
    co.add(GEO.cbox(22.6, 2.6, 2.4, 0.4), { pos: [62, 31.6, K.z1 - 0.6], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.2 });
    for (const x of [K.x0 + 2.2, K.x1 - 2.2]) co.add(GEO.cbox(1.8, 30.4, 2.2, 0.3), { pos: [x, 15.2, K.z1 - 0.6], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.15 });
    co.face = [62, 0, 80];
    for (let z = Z0; z < K.z1; z += 5.7) {
      for (let i = 0; i < 4; i++) co.quad([K.x0 + i * 6.5, K.h, z], [K.x0 + (i + 1) * 6.5, K.h, z], [K.x0 + (i + 1) * 6.5, K.h, z + 5.7], [K.x0 + i * 6.5, K.h, z + 5.7], { c: [0x3a261c, 0x44291c, 0x30211c, 0x4c3020][(rd() * 4) | 0], r: 0.9, tone: 0.2 });
      for (let i = 0; i < 2; i++) co.add(GEO.cbox(13, 3.4, 2.2, 0.4), { pos: [K.x0 + 6.5 + i * 13, K.h - 1.9, z + 2.85], rot: [0, 0, 0.02 * Math.sin(z + i)], c: WOOD_D, c2: 0x5a3a22, r: 0.85, tone: 0.22, jit: 0.25 });
    }
    co.face = FC;
    const lantern = (x, y, z, dx, k = 1) => lanternAt(co, x, y, z, dx, 0, k, 'corr');
    [38, 60, 82, 104, 124].forEach((z, i) => lantern(i % 2 ? K.x1 - 0.2 : K.x0 + 0.2, 23, z, i % 2 ? -1 : 1));
    lantern(K.x0 + 0.2, 24, K.z1 - 6, 1, 1.2); lantern(K.x1 - 0.2, 24, K.z1 - 6, -1, 1.2);            // the two that light the green doors
    bake.push({ p: [62, 18, K.z1 - 8], c: warm, k: 0.7, rad: 16 }, { p: [62, 16, Z0 + 2], c: warm, k: 0.6, rad: 14 });
    // the goal: a big lantern hangs right in front of the green doors and lights them (the brightest thing in the corridor)
    { const x = 62, y = 31, z = K.z1 - 7.5;
      co.add(GEO.box(0.2, K.h - y - 3.6, 0.2), { pos: [x, (K.h + y + 0.4) / 2, z], ...IRON }); co.add(GEO.cyl(1.2, 1.6, 3.2, 6, true), { pos: [x, y, z], c: 0xffb868, e: 2.4, r: 0.6, tone: 0.3, pair: false }); co.add(GEO.ico(0.7, 0), { pos: [x, y, z], c: 0xffe0b0, e: 14, tone: 0.05 });
      co.add(GEO.cone(2.2, 1.6, 6), { pos: [x, y + 2.4, z], ...IRON }); co.add(GEO.cyl(1.6, 1.2, 0.4, 6), { pos: [x, y - 1.8, z], ...IRON });
      bake.push({ p: [x, y - 1, z], c: warm, k: 1.3, rad: 13 }); wet.push({ p: [x, y, z], r: 2, c: lin(0xffa848, 3) }); oven('corridor', 'lantern', [x, y, z], 1.6, { r: 1.3 }); rays.glow([x, y, z], 11, wc, 0.2); rays.ray([x, y - 1, z], [0, -(y - 1) * 0.97, 0], 5, 17, wc, M.lampRay);
      fx.practicals.push({ x, y: y - 6, z: z + 1.5, color: 0xffe4b8, intensity: 620, flicker: 0.05, keep: true, group: 'corr' }); }
    // stores along the walls (never more than 5 units out: the hero runs down the middle)
    const shelfW = (z0, z1, left) => {
      const x = left ? K.x0 + 2.3 : K.x1 - 2.3;
      for (const z of [z0, z1]) cb.add(GEO.cbox(4.4, 26, 0.8, 0.2), { pos: [x, 13, z], c: WOOD_D, c2: WOOD, tone: 0.2, jit: 0.1 });
      for (let j = 0; j < 4; j++) { const y = 1.8 + j * 6.4; cb.add(GEO.box(4.4, 0.6, z1 - z0), { pos: [x, y, (z0 + z1) / 2], c: [WOOD, 0x6a4a30][j % 2], r: 0.8, tone: 0.18, jit: 0.06 }); if (j < 3 && rd() < 0.4) { crate(co, x, y + 0.3, z0 + 4, 3.8, 3.6, 5, 0); dress(co, [x, z0 + 8], [x, z1 - 1], y + 0.3, 2.6); } else dress(co, [x, z0 + 1.2], [x, z1 - 1.2], y + 0.3, 2.6); }
    };
    shelfW(K.z0 + 46, K.z0 + 62, true); shelfW(K.z0 + 66, K.z0 + 82, false); shelfW(K.z0 + 90, K.z0 + 102, true);
    barrel(cb, K.x0 + 4.4, 0, 54, 0.82); barrel(cb, K.x0 + 4.2, 0, 62.6, 0.78); barrel(cb, K.x1 - 4.3, 0, 116, 0.82); barrel(cb, K.x0 + 4.3, 0, 110, 0.8);
    crate(cb, K.x1 - 3.6, 0, 52, 6, 4.4, 7, 0.06); crate(co, K.x1 - 3.5, 4.4, 52.4, 5.4, 3.8, 6, -0.1); sack(co, K.x1 - 3.4, 0, 60, 0.9, 1.3); sack(co, K.x1 - 3.2, 0, 84 + 16, 0.95, 0.4); sack(co, K.x0 + 3.2, 0, 86, 0.9, 2.0); crate(cb, K.x0 + 3.6, 0, 120, 6, 4.2, 6, 0.1);
    braid(co, K.x0 + 1.4, 30, 76, 7); chilli(co, K.x0 + 1.4, 30, 79, 14); braid(co, K.x1 - 1.4, 30, 96, 6); chilli(co, K.x1 - 1.4, 29, 44, 13);
    for (const [x, z, dx] of [[K.x1 - 0.5, 34, -1], [K.x0 + 0.5, 100, 1]]) { for (let i = 0; i < 4; i++) pan(co, x + dx * 0.6, 26, z + i * 3.4, 1.6 + (i % 2) * 0.4, 1.57, 2.6); co.add(GEO.box(0.4, 0.4, 13), { pos: [x, 26.2, z + 5], ...IRON }); }
  }

  // ------------------------------------------------------------------ assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), matCloth = makeFacetMaterial({ side: THREE.DoubleSide, map: gingham() });
  const stats = { shell: sh.tris, big: big.tris, small: sm.tris, lamps: lp.tris, foliage: fo.tris, cloth: cl.tris, corridor: co.tris + cb.tris };
  stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  const root = new THREE.Group(); root.name = 'kitchen'; const S = 'kitchen', Sc = 'corridor';
  const small = sm.mesh(mat, shade, { name: 'small', set: S }), leaves = fo.mesh(matDS, shade, { name: 'foliage', set: S, kind: 'leaf' }), cloth = cl.mesh(matCloth, shade, { name: 'cloth', set: S }), lamps = lp.mesh(mat, shade, { name: 'lamps', set: S });
  const corr = co.mesh(mat, shade, { name: 'corridor', set: Sc }), corrBig = cb.mesh(mat, shade, { name: 'corridorBig', set: Sc }), shell = sh.mesh(mat, shade, { name: 'shell', set: S }), bigM = big.mesh(mat, shade, { name: 'big', set: S });
  const floor = makeFloor(FT); floor.name = 'floor';
  root.add(floor, shell, bigM, small, lamps, leaves, cloth, corr, corrBig); for (const m of [shell, bigM, lamps, corr, corrBig]) mirrored(m);
  if (BAKE.raw) { const fb = new FB(6); floorStandIn(fb, FT); fb.mesh(mat, null, { name: 'floorStandIn', set: S, kind: 'floor' }); }
  // the view through the windows: one painting behind each window wall
  root.add(mirrored(backdrops(M, [{ a: [R.x0 - 11, 1, R.z1 + 6], b: [R.x0 - 11, 1, R.z0 - 6], h: 62, rep: 2 }, { a: [R.x1 + 11, 1, R.z0 - 6], b: [R.x1 + 11, 1, R.z1 + 6], h: 62, rep: 2 }, { a: [R.x0 - 4, 1, R.z0 - 11], b: [-62, 1, R.z0 - 11], h: 62, rep: 1 }])));
  const flames = new Flames(fires); root.add(rays.mesh, flames.mesh); mirrored(flames.mesh);
  fx.rays = rays; fx.fire = flames; fx.wet = wet; fx.hide = [small, leaves, cloth]; fx.hideFar = [corr, corrBig];            // (merged meshes cannot be frustum-culled: the atmosphere switches the kitchen dressing off deep in the corridor, the corridor off in the far half of the kitchen)
  return { root, fx, mats: {}, mood: M, stats };
}
