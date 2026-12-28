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
import { KSTONE, KMASON, KARCH, blocks, backing, facing, inArch, arch, tiles, pan, bottle, bougainvillea, vine, basilPot, gingham, cheeseWedge, JARC, pot, jr, stack, basket, crate, sack, barrel, ladle, braid, chilli, loaf, shade as lampShade, lantern as lanternOn, towel, ROOM, COPPER, IRON, STEEL, WOOD, WOOD_D, WOOD_L, TEAL, TEAL_D, STONE, BRICK, MASON, PLASTER, FLOOR_T } from './room.js';
import { Rays, Flames, Steam, Blobs, emberWall, backdrops, goldCards } from './fx.js';
import { makeFloor, floorStandIn, mirrored } from './floor.js';
import { drawers, door, bay, gable, frame as posts } from './cabinet.js';
import { feet } from './feet.js';
import { thrifty } from './proxy.js';
import { OVEN as BAKE, ovenWin } from './facet.js';
import { L } from '../world/layout.js';
import { run } from '../engine/util.js';

const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const R = L.room, A = L.A, BC = L.B, PS = L.pass, K = L.corr, HOT = L.hot;
const WH = 50, SB = 15;                                                  // wall height (the vaults spring at 44), height of the stone base course

/** every knob of the game's mood in one place: golden hour in the kitchen, a dim cool lantern-lit corridor */
export const MOOD = {
  name: 'golden', night: false, bg: 0x2a1a22, fog: [0x534b63, 0.0052], fogCorr: [0x423a55, 0.0058], haze: [[-0.96, 0.27, 0.1], 5, [0.28, 0.16, 0.05]],          // the air: cool and bluish with the distance, golden towards the west windows (p4, p5); the corridor and the storeroom violet (p3)
 
  sun: [-0.9, 0.37, 0.05], keyCol: 0xffc888, keyK: 2.5, keyCorr: [0xa9a0d8, 0.85],                 // the low sun through the west windows; in the corridor only a cool spill is left
  hemi: [0x9aa6ba, 0x5e4444, 0.95], hemiCorr: [0x56649a, 0x2c2238, 0.6], fill: [0x6a78e0, 0.55], fillDir: [0.7, 0.4, -0.5],
  amb: [0.095, 0.07, 0.078], ambCorr: [0.02, 0.026, 0.05], sunPatch: 1.0, setKey: 0.8,
  wet: 1.15, floorTint: [0.8, 0.68, 0.46], corrTint: [0.56, 0.52, 0.5], floorEnv: 0.5, dent: 0.05, envDiffuse: 0.35, envK: 0.9,
  rayCol: lin(0xffc47c), rayK: 0.36, lampRay: 0.36, flowerGlow: 0.25, leafGlow: 0.2, skyGain: 0.7,
  facet: { vary: 0.12, warm: 1.25, violet: 0.4, rim: 0.7 },
  grade: { lut: 'golden', halo: 0, exposure: 1.27, bloom: 0.36, veil: 0, threshold: 1.5, vig: 0.5, contrast: 1.17, grain: 0.018, satK: 0.98, shadowTint: [0.97, 0.95, 1.06], highTint: [1.05, 1.0, 0.93], lift: [0.012, 0.008, 0.02] },
};

// openings (u along the wall, v up): west / east walls u = z, north / south walls u = x
// the stone of this kitchen: rose, umber and peach, every block its own tone (light ones beside dark ones - an even grey wall is a backdrop, not a wall)
const KSILL = 0xa8856e, KSILL_D = 0x80624f;
const WWIN = [-59.5, -42.5, -25, -8, 9].map((z) => ({ uc: z, hw: 6.2, sill: 19, vA: 36.5 }));
const EWIN = [-25, 4].map((z) => ({ uc: z, hw: 7, sill: 20, vA: 34.5 }));
const NWIN = [{ uc: -88, hw: 8, sill: 20, vA: 33 }];
const PASSA = [-82.5, -47.5, -12.5, 22.5].map((x) => ({ uc: x, hw: 14.5, sill: PS.top, vA: 19 }));
const DOORA = { uc: (L.door.x0 + L.door.x1) / 2, hw: 7, sill: 0, vA: 23 };
const CWIN = [64, 93].map((z) => ({ uc: z, hw: 4.6, sill: 13.5, vA: 25 })), CEIN = [50, 74, 121].map((z) => ({ uc: z, hw: 4.8, sill: 13.5, vA: 25 }));          // the corridor's
const OVEN = { x: 79, uc: -60, hw: 5.5, sill: 12, vA: 16.6, z0: -75, z1: -46 };
const CAUL = { x: -99, z: 1.5, k: 0.95 };
const BEAMS = []; for (let x = R.x0 + 12; x < R.x1 - 4; x += 19.6) BEAMS.push(x);
const BAYS = [R.x0, ...BEAMS, R.x1];
const vaultY = (x) => { for (let i = 0; i < BAYS.length - 1; i++) if (x >= BAYS[i] && x <= BAYS[i + 1]) return 44 + 5 * Math.sin(Math.PI * (x - BAYS[i]) / (BAYS[i + 1] - BAYS[i])); return 44; };
// footprints that darken the floor round them (painted contact shadow): x0, x1, z0, z1
const OCC = [[BC.x0, BC.x1, BC.z0, BC.z1], [HOT.x0, HOT.x1, HOT.z0, HOT.z1], [PS.x0, PS.x1, PS.z0, PS.z1], [77, 88, -34, 6], [OVEN.x, 88, OVEN.z0, OVEN.z1], [CAUL.x - 6, CAUL.x + 6, CAUL.z - 6, CAUL.z + 6], [-100, -76, -80, -73]];
// what stops the baked sun (boxes: x0, x1, y0, y1, z0, z1)
const BOX = [[A.x0, A.x1, 11.6, 13, A.z0, A.z1], [BC.x0, BC.x1, 0, 13, BC.z0, BC.z1], [HOT.x0, HOT.x1, 0, 13, HOT.z0, HOT.z1], [PS.x0, PS.x1, 0, 13, PS.z0, PS.z1 + 2]];
const FLOOR_K = [0x9e4e32, 0x843c2a, 0xb45e3a, 0x6a322a];               // the big glazed clay tiles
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

/** (every place is built a slice at a time: the generator pauses between its parts, so that the loading bar can move; engine/util.js run() does it in one go) */
export const buildSet = (M) => run(setSteps(M));
export function* setSteps(M = MOOD) {
  const rd = rng(31), fx = { flames: [], shafts: [], steam: [], practicals: [], mood: M }, bake = [], wet = [], fires = [];
  const sh = new FB(1), big = new FB(2), sm = new FB(3), fo = new FB(4), cl = new FB(5, true), co = new FB(7), cb = new FB(8), lp = new FB(9);     // shell, big furniture (throws shadows), small dressing, foliage, cloth, wet floor, corridor shell + dressing, corridor furniture
  const ground = { ys: [0], list: [] }, groundC = { ys: [0], list: [] }; sm.ground = big.ground = ground; co.ground = cb.ground = groundC;
  big.dent = sm.dent = co.dent = cb.dent = lp.dent = M.dent;
  const rays = new Rays(176), warm = lin(0xffbe78), fire = lin(0xff9a4e), wc = lin(0xffa24a);
  const tl = (k) => ({ c: [0x2f584f, 0x366558, 0x2a4e47][k % 3], c2: [TEAL, TEAL_D, 0x4e8675][k % 3], r: 0.75, tone: 0.2, jit: 0.1 });

  // ------------------------------------------------------------------ small props
  ROOM.x = -12; ROOM.z = -28; ROOM.dir = null;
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
    lampShade(b, x, y, z, top, cp);
    const k = o.k ?? 1;
    bake.push({ p: [x, y - 1, z], c: warm, k: 0.55 * k, rad: 11 }, { p: [x, y + 3, z], c: warm, k: 0.2 * k, rad: 13 }); wet.push({ p: [x, y, z], r: 1.5, c: lin(0xffa040, 2.6 * k) });
    oven('kitchen', 'lamp', [x, y - 0.1, z], k, { r: 0.9 });
    rays.cone([x, y - 0.7, z], [0, -y * 0.92, 0], 6.6, 27, wc, M.lampRay * 1.5 * k * (o.cone ?? 1)); rays.glow([x, y - 0.2, z], 4, wc, 0.1);
    fx.practicals.push({ x, y: y - 3, z, color: 0xffc080, intensity: 250 * k, flicker: 0.03, keep: true, group: o.group });
  };
  /** a wall lantern: an iron cage round a glowing core, its pool of light baked on the masonry (dx, dz: the side it hangs out to) */
  const lanternAt = (b, x, y, z, dx, dz, k = 1, group = false) => {
    const px = x + dx * 1.7, pz = z + dz * 1.7;
    lanternOn(b, px, y, pz, dx, dz, 0.92);
    bake.push({ p: [px + dx * 1.2, y - 0.5, pz + dz * 1.2], c: warm, k: 1.5 * k, rad: 10 }); wet.push({ p: [px, y, pz], r: 1.6, c: lin(0xffa040, 2.4) }); rays.glow([px, y, pz], 8, wc, 0.16); oven(group === 'corr' ? 'corridor' : 'kitchen', 'lantern', [px, y, pz], k, { r: 1.0 });
    if (group !== false) fx.practicals.push({ x: px + dx * 2, y: y - 1, z: pz + dz * 2, color: 0xffc890, intensity: 210 * k, flicker: 0.1, keep: true, group });
  };
  /** an iron rail hung from the beams, loaded with copper pans, ladles, garlic braids and chilli strings */
  const rail = (x0, x1, y, z, step = 4.2, short = false) => {          // short: a lighter load (over the table run, where the camera looks along it)
    for (let x = x0; x < x1; x += 16) { const w = Math.min(16, x1 - x); sm.add(GEO.box(w, 0.5, 0.5), { pos: [x + w / 2, y, z], ...IRON, jit: 0.05 }); }
    for (const bx of BEAMS) if (bx > x0 && bx < x1) sm.add(GEO.box(0.22, 38.6 - y, 0.22), { pos: [bx, (38.6 + y) / 2, z], ...IRON });
    for (let x = x0 + 1.6; x < x1 - 1; x += step) {
      const k = rd(), xx = x + (rd() - 0.5);
      if (k < 0.5) pan(sm, xx, y - 0.3, z, 1.5 + rd() * 0.6, (Math.sin(xx * 12.9 + z) > -0.4 ? -1.57 : 1.57) + (rd() - 0.5) * 1.1, 2.6 + rd() * 1.2); else if (k < 0.64) ladle(sm, xx, y, z); else if (k < 0.82) braid(sm, xx, y - 0.3, z, short ? 3 + ((rd() * 2) | 0) : 5 + ((rd() * 3) | 0)); else chilli(sm, xx, y - 0.3, z, short ? 7 : 11);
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

  yield;
  // ------------------------------------------------------------------ floors: wet terracotta in the kitchen, cool stone flags in the corridor
  const solidAt = (x, z) => OCC.some((o, i) => i < 5 && x > o[0] && x < o[1] && z > o[2] && z < o[3]);
  const FT = { rects: [[R.x0, R.z0, R.x1, R.z1], [K.x0, R.z1, K.x1, K.z1 + 2]], y: 0, place: 'kitchen', map: 0, tile: 3.1667, org: [L.corrX - 1.5833, L.aisleN - 1.5833], clay: [1.2, 1.75, 2.3, 1.1], bend: 0.3, pal: FLOOR_K, joint: 0x2c1812, vary: 0.34, tilt: 1, polish: 0.92, wet: 0.5, deep: 0.76, mirror: 1.6, name: 'floor' };
  { const n = (a, b, s) => { let k = 0; for (let x = a; x < b - 0.05; x += s) k++; return k; }; for (let i = 9 * (n(R.x0, R.x1, 4) * n(R.z0, R.z1, 4) + n(K.x0, K.x1, 5.2) * n(R.z1, K.z1 + 2, 5.2)); i > 0; i--) rd(); }     // (...and the rest of the set is dressed exactly as before)

  yield;
  // ------------------------------------------------------------------ walls: a stone base course, dressed stone above (warm grey / beige: the light brings the colour), arched openings
  const IN = [-12, 22, -28]; sh.face = IN;
  const north = (u, v, d) => [u, v, R.z0 + d], south = (u, v, d) => [u, v, R.z1 - d], west = (u, v, d) => [R.x0 + d, v, u], east = (u, v, d) => [R.x1 - d, v, u];
  const not = (list) => (m) => (u, v) => !list.some((w) => inArch(u, v, w, m));
  const RENDER_K = [0x745c64, 0x9c7a68, 0xb48c6c, 0x826872, 0xc09872, 0x6c5866], RENDER_C = [0x7c6264, 0x94705c, 0xa47c60, 0x6c5a68, 0xa88668];          // the old plaster: slate and umber in the kitchen, warmer in the passage
  const wall = (b, map, U0, U1, keep, seed, top = WH, ring = 3.4, base = SB) => {
    const K2 = facing(b, map, U0, U1, 0, top, keep, { seed, foot: 6, open: ring * 0.6, stone: ring * 0.78, ring: ring, ragged: 4, ...(seed > 80 ? { cell: 3.2, patch: 0.64, proud: 0.24, relief: 0.24, pal: RENDER_C } : { cell: 4, patch: 0.6, proud: 0.28, relief: 0.26, pal: RENDER_K }) });
    blocks(b, map, U0, U1, 0, base, { keep: K2, rowH: 3.9, minW: 5, maxW: 9.5, pal: KSTONE, relief: 0.24, seed });
    blocks(b, map, U0, U1, base, top, { keep: K2, rowH: 3.6, minW: 4.6, maxW: 9, pal: KMASON, relief: 0.22, seed: seed + 1 });
    backing(b, map, U0, U1, 0, top, keep ? keep(ring * 0.35) : null);
  };
  wall(sh, north, R.x0, R.x1, not(NWIN), 21); wall(sh, west, R.z0, R.z1, not(WWIN), 31); wall(sh, east, R.z0, R.z1, not(EWIN), 41); wall(sh, south, R.x0, R.x1, not([...PASSA, DOORA]), 51);
  const frame = (map, w, sh_ = sh, D = -3.4) => {            // iron bars with a depth of their own: uprights, cross bars, and the fan in the arch
    const o = { c: 0x2c2430, r: 0.5, m: 0.5, tone: 0.12, mat: 'iron', edge: 1 }, bar = (u0, v0, u1, v1, t = 0.2, dp = 0.55) => {
      const l = Math.hypot(u1 - u0, v1 - v0) || 1, pu = -(v1 - v0) / l * t, pv = (u1 - u0) / l * t, q = (s, k, d) => map((k ? u1 : u0) + pu * s, (k ? v1 : v0) + pv * s, d);
      sh_.quad(q(-1, 0, D), q(-1, 1, D), q(1, 1, D), q(1, 0, D), o); for (const s of [-1, 1]) sh_.quad(q(s, 0, D), q(s, 1, D), q(s, 1, D - dp), q(s, 0, D - dp), { ...o, face: q(s * 40, 0.5, D + 8) });
    };
    const arc = (r, t, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = (i + 1) / n * Math.PI; bar(w.uc + Math.cos(a) * r, w.vA + Math.sin(a) * r, w.uc + Math.cos(c) * r, w.vA + Math.sin(c) * r, t); } };
    for (const k of [-0.5, 0, 0.5]) bar(w.uc + k * w.hw, w.sill, w.uc + k * w.hw, w.vA, k ? 0.17 : 0.26); for (let v = w.sill + 0.25; v < w.vA - 2; v += 4.4) bar(w.uc - w.hw, v, w.uc + w.hw, v, 0.17);
    bar(w.uc - w.hw, w.vA, w.uc + w.hw, w.vA, 0.28); arc(w.hw * 0.5, 0.17, 8); arc(w.hw - 0.15, 0.24, 14); for (const u of [-1, 1]) bar(w.uc + u * (w.hw - 0.15), w.sill, w.uc + u * (w.hw - 0.15), w.vA, 0.22);
    for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI, r0 = i === 3 ? 0 : w.hw * 0.5; bar(w.uc + Math.cos(a) * r0, w.vA + Math.sin(a) * r0, w.uc + Math.cos(a) * w.hw, w.vA + Math.sin(a) * w.hw, 0.17); }
  };
  const win = (map, w, seed, alongZ, sun) => {
    arch(sh, map, w, { ring: 3.4, depth: 5, proud: 0.8, pal: KARCH, n: 9, seed }); frame(map, w);
    sm.add(GEO.cbox(alongZ ? 7.5 : w.hw * 2 + 6, 1.4, alongZ ? w.hw * 2 + 6 : 7.5, 0.4), { pos: map(w.uc, w.sill - 0.7, -1.6), c: KSILL, r: 0.7, tone: 0.12, jit: 0.15 });
    sm.add(GEO.cbox(alongZ ? 5.4 : w.hw * 2 + 4.6, 2.2, alongZ ? w.hw * 2 + 4.6 : 5.4, 0.35), { pos: map(w.uc, w.sill - 2.4, -1.3), c: KSILL_D, r: 0.85, tone: 0.12, jit: 0.12, mat: 'stone' });      // (the course under it: no light comes through below a sill)
    bake.push({ p: map(w.uc, w.vA, 6), c: lin(0xffc488), k: sun ? 1.0 : 0.6, rad: 15 });
    for (const dv of [-9, 2]) wet.push({ p: map(w.uc, w.vA + dv, -3), r: 6, c: lin(0xffc890, sun ? 1.5 : 1.2) });
    const tp = map(w.uc - w.hw - 1.5, w.vA + w.hw + 2, 1.5), tq = map(w.uc + w.hw + 1.5, w.vA + w.hw + 1, 1.5), sx = alongZ ? 1.3 : 4.5, sz = alongZ ? 4.5 : 1.3;
    if (seed % 2) { bougainvillea(fo, tp[0], tp[1], tp[2], 150, sx, 20, sz, rd, M.flowerGlow); bougainvillea(fo, tq[0], tq[1] + 1, tq[2], 70, sx, 9, sz, rd, M.flowerGlow); vine(fo, tq[0], tq[1], tq[2], 14, sx * 0.7, 16, sz * 0.7, rd, M.leafGlow); }
    else { vine(fo, tp[0], tp[1], tp[2], 22, sx * 0.8, 22, sz * 0.8, rd, M.leafGlow); bougainvillea(fo, tq[0], tq[1], tq[2], 110, sx, 15, sz, rd, M.flowerGlow); }
  };
  for (const [m, l, k] of [[west, WWIN, 'west'], [east, EWIN, 'east'], [north, NWIN, 'north']]) for (const w of l) ovenWin('kitchen', k, m(w.uc - w.hw, w.sill, -5.2), m(w.uc + w.hw, w.vA + w.hw, -4.2));
  WWIN.forEach((w, i) => win(west, w, 5 + i, true, true)); EWIN.forEach((w, i) => win(east, w, 12 + i, true, false)); NWIN.forEach((w, i) => win(north, w, 17 + i, false, false));
  PASSA.forEach((w, i) => arch(sh, south, w, { ring: 3.2, depth: 2.6, proud: 0.7, pal: KARCH, n: 11, seed: 61 + i }));
  arch(sh, south, DOORA, { ring: 3.2, depth: 0.15, proud: 1.7, pal: KARCH, n: 9, seed: 66 });            // the wall is thin here (the corridor side keeps its old plane): the stone surround stands proud instead
  // the sun shafts of the five west windows
  { const S = M.sun, sl = Math.hypot(S[0], S[1], S[2]), T = [-S[0] / sl, -S[1] / sl, -S[2] / sl];
    WWIN.forEach((w, i) => { for (let j = 0; j < 2; j++) { const y0 = w.sill + 7 + j * 13, len = y0 / -T[1] * 0.96; rays.ray([R.x0 + 0.5, y0, w.uc + (j ? 2.2 : -2.2)], T.map((c, k) => (c + (k === 1 ? (j - 0.5) * 0.05 : 0)) * len), 4.2, 8.5 + j * 2, M.rayCol, M.rayK * (1.25 - 0.35 * j) * (i % 2 ? 0.85 : 1), true); } }); }

  yield;
  // ------------------------------------------------------------------ overhead: timber beams, shallow plastered vaults between them
  sh.face = [-12, 0, -28];
  for (let i = 0; i < BAYS.length - 1; i++) for (let s = 0; s < 10; s++) {      // old boards, their joints staggered; above them it is dark (nothing shines through a gap)
    const w = BAYS[i + 1] - BAYS[i], xa = BAYS[i] + w * s / 10, xb = BAYS[i] + w * (s + 1) / 10, ya = vaultY(xa), yb = vaultY(xb), L = (R.z1 - R.z0) / 6;
    for (let j = 0; j < 6; j++) { const z0 = Math.max(R.z0, R.z0 + (j - (s % 2) * 0.5) * L), z1 = j === 5 ? R.z1 : R.z0 + (j + 1 - (s % 2) * 0.5) * L, lo = ((j * 3 + s * 5) % 4) * 0.11, g = 0.05; sh.quad([xa + g, ya - lo, z0 + g], [xb - g, yb - lo, z0 + g], [xb - g, yb - lo, z1 - g], [xa + g, ya - lo, z1 - g], { c: [0x4e3626, 0x5c3d28, 0x432d20, 0x67472e][(rd() * 4) | 0], c2: 0x6a4a32, r: 0.9, tone: 0.2, mat: 'wood', edge: 1 }); }
    if (s % 2) { const x0 = xa - w / 10; sh.quad([x0, vaultY(x0) + 0.3, R.z0], [xb, yb + 0.3, R.z0], [xb, yb + 0.3, R.z1], [x0, vaultY(x0) + 0.3, R.z1], { c: 0x130c0a, r: 1, tone: 0, mat: 'plain' }); }
  }
  for (const x of BEAMS) {
    for (let j = 0; j < 6; j++) sh.add(GEO.cbox(4.4, 5.6, 17.4, 0.5), { pos: [x, 41.3 + 0.3 * Math.sin(x + j), R.z0 + 8.67 + j * 17.33], rot: [0, 0, 0.03 * Math.sin(x * 2 + j)], c: WOOD_D, c2: 0x5a3a22, r: 0.85, tone: 0.2, jit: 0.3 });
    for (const z of [R.z0 + 1.1, R.z1 - 1.1]) sh.add(GEO.cbox(5.4, 4.2, 2.4, 0.4), { pos: [x, 36.6, z], c: KSTONE[(rd() * 5) | 0], r: 0.9, tone: 0.14, jit: 0.15 });      // stone corbels under the beam ends
  }
  sh.face = IN;

  yield;
  // ------------------------------------------------------------------ the service room behind the pass: a warm glow, a few silhouettes
  for (let i = 0; i < 10; i++) {
    const x = R.x0 + i * 15.8;
    sh.quad([x, 0, R.z1 + 2.6], [x + 15.8, 0, R.z1 + 2.6], [x + 15.8, 0, 58], [x, 0, 58], { c: 0x5a3426, r: 0.45, tone: 0.14, mat: 'cotto', face: [0, 1e4, 30] });
    sh.quad([x, 36, R.z1 + 2.6], [x + 15.8, 36, R.z1 + 2.6], [x + 15.8, 36, 58], [x, 36, 58], { c: 0x3a2620, tone: 0.1, mat: 'wood', face: [0, -1e4, 30] });
  }
  { const back = (u, v, d) => [u, v, 58 - d]; blocks(sh, back, R.x0, 46, 0, 36, { rowH: 4.8, minW: 7, maxW: 13, pal: [0x9a7458, 0x86624c, 0xa8805e, 0x745646], relief: 0.3, seed: 83, fine: 0 }); backing(sh, back, R.x0, 46, 0, 36, null, 8); }
  for (const x of [R.x0, 46]) sh.quad([x, 0, R.z1 + 2.6], [x, 0, 58], [x, 36, 58], [x, 36, R.z1 + 2.6], { c: 0x8a6248, tone: 0.1, mat: 'plaster', face: [-30, 10, 40] });
  for (const x of [-92, -60, -30, 0, 30]) { sm.add(GEO.box(13, 24, 3), { pos: [x, 12, 55.6], c: 0x4a2e1e, tone: 0.2, mat: 'wood' }); for (const y of [7.6, 13.6, 19.6, 24.2]) sm.add(GEO.box(13.6, 0.5, 4.4), { pos: [x, y, 54.4], c: 0x7a5234, c2: 0x9a6a42, tone: 0.16, mat: 'wood' }); for (const s of [-6.6, 6.6]) sm.add(GEO.box(0.6, 24.4, 4.4), { pos: [x + s, 12.2, 54.4], c: 0x6a462c, tone: 0.16, mat: 'wood' }); for (const y of [8, 14, 20]) dress(sm, [x - 5.5, 53.2], [x + 5.5, 53.2], y + 0.4, 2.6); }
  for (const x of [-80, -30, 15]) oven('kitchen', 'room', [x, 27, 44], 1, { r: 3 });
  bake.push({ p: [-30, 20, 42], c: warm, k: 0.55, rad: 30 }, { p: [-80, 20, 42], c: warm, k: 0.45, rad: 30 }, { p: [15, 20, 42], c: warm, k: 0.45, rad: 30 });
  
  yield;
  // ------------------------------------------------------------------ the range line on the north wall (the cooks stand at z = -64.5)
  const HZ0 = HOT.z0, HZ1 = HOT.z1, HC = (HZ0 + HZ1) / 2, T = HOT.top, STOVES = [0, 2, 3, 5, 6, 8, 10], FLAME = [2, 5, 8, 10];
  for (let i = 0; i < 11; i++) {
    const x = HOT.x0 + 6 + i * 12.2;
    if (STOVES.includes(i)) {
      big.add(GEO.cbox(11.8, 11.6, 11.4, 0.4), { pos: [x, 6.0, HC], c: 0x4e1c18, c2: 0x7a2c22, r: 0.35, m: 0.25, tone: 0.2, jit: 0.12, mat: 'iron' });
      big.add(GEO.cbox(12.3, 1.0, 12.2, 0.3), { pos: [x, T - 0.5, HC + 0.1], c: 0x2a2630, m: 0.8, r: 0.4, tone: 0.2, jit: 0 });
      sm.add(GEO.cbox(8.6, 5.6, 0.5, 0.2), { pos: [x, 5, HZ1 + 0.15], c: 0x2a1614, m: 0.4, r: 0.3, tone: 0.18, mat: 'iron' });
      sm.add(GEO.box(7.2, 3.4, 0.2), { pos: [x, 5.2, HZ1 + 0.36], c: 0x5c3810, c2: 0x2c0c04, e: 14, tone: 0.3, pair: false, mat: 'plain', edge: 0 });                // the firebox: a glow, golden below and dark red above, a bed of coals, flames behind iron bars
      for (let k = 0; k < 11; k++) { const hot = k % 3 === 1, r1 = rd(), r2 = rd(), r3 = rd(); sm.add(GEO.ico(hot ? 0.3 : 0.42 + 0.16 * r1, 0), { pos: [x - 3.2 + k * 0.64, 3.66 + 0.26 * r2 + (hot ? 0.2 : 0), HZ1 + 0.44], rot: [r1 * 3, r2 * 3, r3 * 3], scale: [1.15, 0.8, 0.6], c: hot ? 0x7a3c0c : 0x3a120a, c2: hot ? 0x9a5a16 : 0x140808, e: hot ? 9 : 1.2, tone: 0.5, mat: 'plain', edge: 0 }); }
      for (let k = 0; k < 6; k++) { rd(); rd(); } fires.push({ x, y: 3.62, z: HZ1 + 0.5, w: 3.3, H: 3.3, n: 8, fix: [1, 0] });
      for (let k = 0; k < 5; k++) sm.add(GEO.box(0.6, 3.6, 0.3), { pos: [x - 3 + k * 1.5, 5.2, HZ1 + 0.6], ...IRON });
      sm.add(GEO.cyl(0.3, 0.3, 9.4, 8), { pos: [x, 8.9, HZ1 + 0.95], rot: [0, 0, Math.PI / 2], c: 0x9a6c30, m: 1, r: 0.3, tone: 0.18, mat: 'copper' }); for (const s of [-1, 1]) sm.add(GEO.box(0.4, 0.4, 0.8), { pos: [x + s * 4.1, 8.9, HZ1 + 0.6], c: 0x7a5426, m: 1, r: 0.3, mat: 'copper' });          // the brass rail for the cloths
      for (let k = 0; k < 4; k++) sm.add(GEO.cyl(0.32, 0.42, 0.5, 9), { pos: [x - 3.6 + k * 2.4, 10.6, HZ1 + 0.28], rot: [1.57, 0, 0], c: 0x8a5e2a, m: 1, r: 0.32, tone: 0.18, jit: 0.02, mat: 'copper' });
      bake.push({ p: [x, 4.5, HZ1 + 3.5], c: fire, k: 1.0, rad: 7 }); wet.push({ p: [x, 5.2, HZ1 + 0.6], r: 2.6, c: lin(0xff6a20, 3) }); oven('kitchen', 'embers', [x, 5.2, HZ1 + 2.0], 1, { r: 1.8 }); rays.glow([x, 5.2, HZ1 + 1], 13, lin(0xff6a20), 0.1);
      for (const [dx, dz] of [[-2.9, 2.9], [2.9, 2.9], [-2.9, -2.8], [2.9, -2.8]]) sm.add(GEO.cyl(2.0, 2.2, 0.4, 8), { pos: [x + dx, T + 0.2, HC + dz], ...IRON, c: 0x16141a });
      pot(sm, x - 2.9, T + 0.4, HC + 2.9, 2.2, 3.6, i % 3 ? COPPER : STEEL); fx.steam.push({ x: x - 2.9, y: T + 3.6, z: HC + 2.9, w: 3.4, H: 11, k: 0.62, mouth: 0.5 });
      if (FLAME.includes(i)) {
        const px = x + 2.9, pz = HC - 2.8;
        sm.put('skillet', { pos: [px, T + 0.55, pz], rot: [0, 1.4 + 0.5 * Math.sin(i), 0], scale: 1.22, metal: i % 3 ? undefined : 0x8a5a40 });
        fireAt(px, T + 0.7, pz, 6, 1.7, { h: 2.2, flare: i === 5 || i === 10 });
      } else pot(sm, x + 2.9, T + 0.4, HC - 2.8, 1.8, 2.4, COPPER);
    } else {
      big.add(GEO.cbox(11.8, 11.6, 11.2, 0.4), { pos: [x, 6.0, HC], ...tl(i) });
      sm.push([x, 0, HZ1 - 0.05]); { const s = i % 2 ? 1 : -1; drawers(sm, s * 2.85, 5.5, 1.2, 11.0, i % 3 ? 4 : 3, tl, i); door(sm, -s * 2.85, 5.6, 1.2, 11.0, -s, tl, i + 1); } sm.pop();
      big.add(GEO.cbox(12.3, 1.1, 12.3, 0.3), { pos: [x, T - 0.55, HC + 0.1], c: STN[i % 4], r: 0.5, tone: 0.14, jit: 0 });
      if (i % 3 === 1) { basket(sm, x - 2.5, T, HC - 1.5, 0.95); bottle(sm, x + 2.6, T, HC - 2.5, 0xb8a02a, 1.2, 0.4); bottle(sm, x + 4.2, T, HC - 1.2, 0x3a5a2a, 1.05, 0.05); }
      else { stack(sm, x - 3, T, HC - 2, 7, 2.0, true); pot(sm, x + 2.6, T, HC - 2.2, 2.0, 2.6); basilPot(sm, fo, x + 0.2, T, HC - 3.4, 0.7, rd); }
    }
  }
  const hx0 = HOT.x0 - 1, hx1 = HOT.x1 + 1, MAJ = [0xe8dcc0, 0x3f7f92, 0xd8b060, 0xe8dcc0, 0xb85a3a, 0xe8dcc0];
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
  for (const [x, s] of [[hx0 - 1, -1], [hx1 + 0.75, 1]]) { sh.quad([x, 32.2, LZ + 1.2], [x, 50, LZ - 10.4], [x, 50, R.z0], [x, 32.2, R.z0], { c: 0x6f5a4a, r: 0.95, tone: 0.12, face: [x + s * 200, 40, -70] }); sm.add(GEO.cbox(2.4, 3.2, 12, 0.4), { pos: [x + s * 0.2, 28.2, HZ0 + 6], c: KSTONE[2], r: 0.9, tone: 0.16, jit: 0.2 }); }
  for (let x = hx0 + 2; x < hx1 - 2; x += 3.3) { const k = rd(), xx = x + (rd() - 0.5) * 0.8; if (k < 0.45) pan(sm, xx, 29.7, LZ - 0.4, 1.3 + rd() * 0.5, (Math.sin(xx * 9.7) > 0 ? -0.75 : 0.75) + (rd() - 0.5) * 0.9, 2.0 + rd()); else if (k < 0.65) ladle(sm, xx, 29.7, LZ - 0.4); else if (k < 0.8) braid(sm, xx, 29.7, LZ - 0.4, 5); else if (k < 0.92) chilli(sm, xx, 29.7, LZ - 0.4, 10); }
  bake.push({ p: [-30, 24, HC + 3], c: warm, k: 0.5, rad: 22 }, { p: [10, 24, HC + 3], c: warm, k: 0.5, rad: 22 }, { p: [50, 24, HC + 3], c: warm, k: 0.5, rad: 22 });

  yield;
  // ------------------------------------------------------------------ the long prep table: pale stone top (the runway), teal frame, a loaded lower shelf
  { // planks along the table; every plank is a chain of short boxes, so that the lamps' pools show on it
    for (let i = 0; i < 60; i++) rd(); big.boards(A.x0 - 0.3, A.x1 + 0.3, A.z0 - 0.3, A.z1 + 0.3, A.top, { pal: BLOCK, rows: 7, rd: rng(6021), cuts: 4, th: 1.3, r: 0.38 });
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
    else if (k < 0.78) { sm.put('slice', { pos: [x, y, z], rot: [0, x, 0], scale: [0.62, 0.5, 0.52] }); cheeseWedge(sm, x - 1.5, y + 0.46, z - 0.3, 0.35, 2.7, 2.2, 1.7); sm.put('cheesebit', { pos: [x - 1.6, y + 0.46, z + 0.8], rot: [0, 1, 0], scale: 0.6 }); sm.put('crumbs', { pos: [x - 0.6, y + 0.46, z + 0.9], scale: 0.7 }); }
    else if (k < 0.9) pot(sm, x, y, z, 1.7, 2.2); else for (let i = 0; i < 4; i++) { const q = 0.8 + 0.25 * rd(); sm.put(['onion', 'garlic', 'lemon', 'tomato'][i], { pos: [x - 2 + i * 1.5, y, z + (rd() - 0.5)], rot: [0.2 * rd(), rd() * 6, 0], scale: q, leaves: fo }); }
  };
  for (let x = A.x0 + 9; x < A.x1 - 15; x += 6.2) {
    if (Math.abs(x + 12) > 8.5 && Math.abs(x - 27) > 9.5) topItem(x + (rd() - 0.5), A.z0 + 2.4, rd(), 1);          // (stations of src/world/crowd.js: chop x = -12, pastry x = 27)
    const xs = x + 3 + (rd() - 0.5), ks = rd(); if (Math.abs(xs + 4) > 7.5) topItem(xs, A.z1 - 2.4, ks, -1);          // (keep the chef's station clear: his pot and board stand at x -6.4 .. -0.5)
  }
  for (const z of [L.tableZ - 4.7, L.tableZ + 4.7]) rail(-42, 54, 36.4, z, 4.2, true);          // (high and light: from the table camera they must not fill the top of the frame)

  yield;
  // ------------------------------------------------------------------ the pasta counter: a teal cabinet with open plate shelves, pale stone top
  for (let i = 0; i < 36; i++) rd(); big.boards(BC.x0 - 0.6, BC.x1 + 0.6, BC.z0 - 0.6, BC.z1 + 0.6, BC.top, { pal: BLOCK, rows: 5, rd: rng(6022), cuts: 3, th: 1.4, r: 0.4 });
  for (let i = 0; i < 5; i++) big.add(GEO.box(20.8, 11, 6), { pos: [BC.x0 + 10.5 + i * 21, 6.4, (BC.z0 + BC.z1) / 2], c: 0x66493c, c2: 0x7a5848, tone: 0.12 });
  big.add(GEO.box(BC.x1 - BC.x0 - 1, 0.9, BC.z1 - BC.z0 - 1), { pos: [(BC.x0 + BC.x1) / 2, 0.45, (BC.z0 + BC.z1) / 2], c: 0x1d1512, tone: 0.1 });
  for (let i = 0; i <= 14; i++) for (const [zf, s] of [[BC.z0, -1], [BC.z1, 1]]) {
    const xb = BC.x0 + 0.5 + i * 7.43;
    big.add(GEO.cbox(1.0, 11, 3.7, 0.2), { pos: [xb, 6.4, zf - s * 1.85], ...tl(i) });
    if (i === 14) continue;
    const x = xb + 3.7;
    if ((i + (s > 0 ? 1 : 0)) % 2) { sm.push([x, 0, zf - s * 0.32], [0, s > 0 ? 0 : Math.PI, 0]); if ((i >> 1) % 2) door(sm, 0, 6.3, 1.2, 11.6, i % 4 ? 1 : -1, tl, i); else drawers(sm, 0, 6.3, 1.2, 11.6, 3, tl, i); sm.pop(); continue; }
    for (const y of [1.3, 6.6]) { oven('kitchen', 'bay', [x, y + 2.6, zf - s * 0.1], 1, { r: 0.8 }); sm.add(GEO.box(6.5, 0.6, 3.5), { pos: [x, y, zf - s * 1.8], ...tl(i + 1), jit: 0.04 }); const k = rd(); if (k < 0.6) { stack(sm, x - 1.6, y + 0.3, zf - s * 1.9, 5 + ((rd() * 4) | 0), 1.9); if (rd() < 0.7) stack(sm, x + 1.9, y + 0.3, zf - s * 2.0, 3 + ((rd() * 3) | 0), 1.6); } else if (k < 0.85) { pot(sm, x - 1.4, y + 0.3, zf - s * 1.9, 1.6, 2.0); pot(sm, x + 1.7, y + 0.3, zf - s * 1.9, 1.2, 1.5); } else crate(sm, x, y + 0.3, zf - s * 1.9, 4.6, 3.2, 3, 0, undefined, 0.42); }
  }
  for (const [x, d, k] of [[BC.x1 + 0.12, 1, 'towelred'], [BC.x0 - 0.12, -1, 'hooks']]) { sm.push([x, 0, (BC.z0 + BC.z1) / 2], [0, d * Math.PI / 2, 0]); gable(sm, BC.z1 - BC.z0 - 0.1, 0.9, 11.85, tl, d + 2, k); sm.pop(); }          // its two ends
  for (let x = BC.x0 + 6; x < BC.x1 - 5; x += 8.5) {            // on top: kept on the north half (the scripted things fall from the south edge)
    const z = BC.z0 + 3.6 + (rd() - 0.5) * 2, k = rd(), y = BC.top;
    if (k < 0.2) basket(sm, x, y, z, 0.9); else if (k < 0.38) { stack(sm, x, y, z, 8, 2.0, true); pot(sm, x + 3.2, y, z, 1.4, 1.8); } else if (k < 0.54) basilPot(sm, fo, x, y, z, 0.7, rd); else if (k < 0.7) { bottle(sm, x, y, z, 0xb8a02a, 1.2, 0.4); bottle(sm, x + 1.4, y, z + 0.5, 0x6a2a2a, 1.05, 0.05); jr(sm, x - 1.6, y, z, 0.9, 2.6, JARC[(rd() * 8) | 0]); }
    else if (k < 0.85) { crate(sm, x, y, z, 5, 2.6, 5, (rd() - 0.5) * 0.4); } else { sack(sm, x, y, z, 0.6, rd() * 3); loaf(sm, x + 3, y, z, 0.4); }
  }
  rail(-46, 42, 32.6, BC.z0 + 4);
  for (const [x, z, s, k] of [[BC.x0 + 14, BC.z0 - 0.6, -1, 'towel'], [BC.x0 + 47, BC.z0 - 0.6, -1, 'towelred'], [BC.x0 + 80, BC.z0 - 0.6, -1, 'towel'], [BC.x0 + 26, BC.z1 + 0.6, 1, 'towel'], [BC.x0 + 62, BC.z1 + 0.6, 1, 'towelred'], [BC.x0 + 92, BC.z1 + 0.6, 1, 'towel']]) towel(sm, x, BC.top, z, 0, s, k);

  yield;
  // ------------------------------------------------------------------ the pass: a teal counter under the arcade, lamps in the arches
  slabs(big, PS.x0, PS.x1, PS.z0 - 0.4, PS.z1 + 2.4, PS.top, 1.1, 24, 2);
  { // its front, as the pictures have it: doors, drawers, open bays. (Its frame looks north: x runs the other way, from the counter's east end.)
    const UN = [['o', 8.6, 0], ['w', 6.2], ['d', 9.4], ['w', 6.2], ['o', 9.0, 1], ['d', 9.4], ['w', 7.2], ['o', 8.6, 2], ['d', 9.4], ['w', 6.2], ['o', 9.0, 0], ['d', 9.4], ['w', 6.2], ['d', 9.4], ['o', 8.6, 1], ['w', 7.2]], Z = PS.z0 + 0.62, W = UN.reduce((q, u) => q + u[1], 0), kx = (PS.x1 - PS.x0 - 0.8) / W, xs = [0];
    const core = (x, w) => big.add(GEO.box(w, 11.9, 9), { pos: [x, 5.95, Z + 0.35 + 4.5], c: 0x2a2826, tone: 0.12 });
    sm.push([PS.x1 - 0.4, 0, Z], [0, Math.PI, 0]); let x = 0; UN.forEach(([t, w0, k], i) => {
      const w = w0 * kx, c = x + w / 2, X = PS.x1 - 0.4 - c; x += w; xs.push(x);
      if (t === 'o') { bay(sm, c, w, 0.9, 11.4, 5.4, tl, i, k, i === 0); for (const y of [3.7, 9.0]) oven('kitchen', 'bay', [X, y, Z + 0.1], 1, { r: 0.8 }); big.add(GEO.box(w, 11.9, 3.6), { pos: [X, 5.95, Z + 7.5], c: 0x66493c, tone: 0.12 }); big.add(GEO.box(w, 0.9, 5), { pos: [X, 0.45, Z + 3.2], c: 0x1d1512, tone: 0.1 }); }
      else { core(X, w); if (t === 'w') drawers(sm, c, w - 0.8, 1.0, 11.3, i % 3 ? 4 : 3, tl, i); else for (const s of [-1, 1]) door(sm, c + s * (w - 0.8) / 4, (w - 0.8) / 2, 1.0, 11.3, s, tl, i + (s > 0 ? 2 : 0)); }
    });
    posts(sm, xs, 0.9, 11.3, tl); sm.pop();
    sm.push([PS.x1 - 0.1, 0, (Z + PS.z1) / 2 + 0.1], [0, Math.PI / 2, 0]); gable(sm, PS.z1 - Z - 0.5, 0.7, 11.8, tl, 3, 'towel'); sm.pop();
  }
  PASSA.forEach((w, i) => {
    lampAt(lp, w.uc, 27.2, PS.z0 + 5.5, vaultY(w.uc), { copper: i % 2 === 0, k: 0.9 });
    const y = PS.top; stack(sm, w.uc - 9, y, PS.z0 + 6, 6 + i, 2.0, true); stack(sm, w.uc - 4.6, y, PS.z0 + 7.4, 3 + i, 1.7, true); basket(sm, w.uc + 6.5, y, PS.z0 + 6.5, 0.9, i % 2 ? 0xc9a23a : 0xb81a14, i % 2 ? 0xe8c85a : 0xe8392a);
    pot(sm, w.uc + 1.5, y, PS.z0 + 7.2, 1.9, 2.4); bottle(sm, w.uc + 10.5, y, PS.z0 + 7, 0x3a5a2a, 1.2, 0.05); bottle(sm, w.uc + 11.8, y, PS.z0 + 6, 0xb8a02a, 1.1, 0.4);
  });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {            // gingham over the edge of the pass
    const q = (a, c) => [-67 + a * 1.25 + 0.12 * Math.sin(c * 1.7), c < 2 ? PS.top + 0.08 : PS.top - (c - 2) * 1.5, c < 2 ? PS.z0 + 2.2 - c * 1.5 : PS.z0 - 1.15 - 0.14 * Math.sin(a * 2.2 + c)], u = (a, c) => [a * 0.75, c * 0.75];
    cl.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), { c: 0xffffff, r: 0.9, tone: 0.1, split: 0.06, uv: [u(i, j), u(i + 1, j), u(i + 1, j + 1), u(i, j + 1)] });
  }

  for (const [x, k] of [[-96, 'towel'], [-36, 'gingham'], [-2, 'towelred'], [34, 'towel']]) towel(sm, x, PS.top, PS.z0 - 0.4, 0, -1, k);
  for (const i of [2, 5, 8]) towel(sm, HOT.x0 + 9 + i * 12.2, 9.2, HZ1 + 1.0, 0, 1, i === 5 ? 'towelred' : 'towel', 0.8);

  yield;
  // ------------------------------------------------------------------ east end: the dish counter under the windows, the brick oven, a dresser on the pier between them
  for (let i = 0; i < 4; i++) { big.add(GEO.cbox(11.4, 1.1, 9.95, 0.25), { pos: [82.4, 12.45, -29 + i * 10], c: STN[i], r: 0.5, tone: 0.1, jit: 0 }); big.add(GEO.cbox(10.2, 11.7, 9.9, 0.3), { pos: [82.9, 5.9, -29 + i * 10], ...tl(i) }); for (let k = 0; k < 4; k++) sm.add(GEO.cbox(0.5, 9.4, 2.3, 0.15), { pos: [77.6, 6.2, -32.7 + i * 10 + k * 2.47], ...tl(i + k + 1) }); }
  for (const z of [-26, -14]) sm.add(GEO.lathe([[0, 0], [2.6, 0], [3.4, 1.6], [3.6, 1.7]], 9), { pos: [82.5, 13, z], ...COPPER, jit: 0.08 });
  for (let i = 0; i < 3; i++) stack(sm, 82, 13, -4 + i * 4.2, 6 + i * 3, 1.9, true);
  pot(sm, 83.5, 13, -20, 2.2, 3.2); pot(sm, 84, 13, -32, 1.8, 2.4, STEEL); bottle(sm, 85.5, 13, -8, 0x3a5a2a, 1.2, 0.05); fx.steam.push({ x: 82.5, y: 13.6, z: -26, w: 4.6, H: 12, k: 0.5, mouth: 0.6, c: [0.7, 0.56, 0.6] });
  { // dresser shelves on the pier between oven and window
    for (const y of [16, 22.5, 29]) { sm.add(GEO.cbox(4.4, 0.7, 10.6, 0.2), { pos: [85.6, y, -40], c: WOOD, tone: 0.16, jit: 0.08 }); dress(sm, [85.4, -44.6], [85.4, -35.4], y + 0.4, 2.5); }
    for (const z of [-45.2, -34.8]) sm.add(GEO.cbox(4.4, 16, 0.8, 0.2), { pos: [85.7, 23, z], c: TEAL_D, c2: TEAL, tone: 0.2, jit: 0.08 });
    sack(sm, 83.5, 0, 10.5, 0.9, 0.5); barrel(big, 83, 0, 18, 0.9);
  }
  { // the bread oven: a dome in old broken-tile mosaic on a brick base, two rings of red brick round its mouth; it looks down the north aisle
    const OVB = [0x8a5e4c, 0x7a5444, 0x956a56, 0x6e4c40, 0x8a7668, 0x9a7a62];      // old, smoke-dulled brick
    const O = OVEN, face = (u, v, d) => [O.x - d, v, u], PAL = [0x9c3a26, 0x84301f, 0xb04a30, 0x742a1e], top = O.sill - 0.6;
    sh.face = [20, 20, O.uc];
    const nook = { uc: O.uc, hw: 4.6, sill: 0, vA: 3.4 }, nk = (m) => (u, v) => !inArch(u, v, nook, m); blocks(sh, face, O.z0, O.z1, 0, top, { keep: nk(1.3), rowH: 2.8, minW: 4, maxW: 7, pal: OVB, relief: 0.4, seed: 71 }); backing(sh, face, O.z0, O.z1, 0, top, nk(0.8), 2);
    arch(sh, face, nook, { ring: 1.8, depth: 6, proud: 0.4, pal: PAL, n: 9, seed: 12, block: 1.8, back: 0x2a1a16 });
    for (let i = 0; i < 9; i++) sm.add(GEO.cyl(0.75, 0.85, 5.6, 6), { pos: [O.x + 2.2 + 0.5 * rd(), 0.85 + ((i / 4) | 0) * 1.55, O.uc - 3 + (i % 4) * 1.75 + ((i / 4) | 0) * 0.8], rot: [0, (rd() - 0.5) * 0.12, 1.57], c: 0x7a5434, c2: 0xa87c4c, tone: 0.25, jit: 0.1 });      // the firewood under it
    for (const [z, s] of [[O.z0, -1], [O.z1, 1]]) { const m = (u, v, d) => [u, v, z + s * d]; sh.face = [83, 20, z + s * 60]; blocks(sh, m, O.x, R.x1, 0, top, { rowH: 2.8, minW: 4, maxW: 7, pal: OVB, seed: 73 + s }); backing(sh, m, O.x, R.x1, 0, top, null); }
    sh.face = [20, 20, O.uc];
    sh.quad([O.x - 1, top, O.z0], [O.x - 1, top, O.z1], [R.x1, top, O.z1], [R.x1, top, O.z0], { c: 0x6a5a50, r: 0.8, mat: 'stone', face: [O.x, 1e3, O.uc] });      // the slab it stands on
    const front = (u, v, d) => [O.x - 1.4 - d, v, u], in1 = { uc: O.uc, hw: O.hw, sill: O.sill, vA: O.vA }, in2 = { ...in1, hw: O.hw + 1.85 };
    arch(sh, front, in1, { ring: 1.75, depth: 9, proud: 1.2, pal: PAL, n: 13, seed: 8, block: 1.5, back: 0x6a2c16, free: true });
    arch(sh, front, in2, { ring: 1.7, depth: 5, proud: 0.5, pal: PAL, n: 17, seed: 9, block: 1.5, free: true });
    { // the outside of the two rings, back into the dome
      const r = O.hw + 3.5, P = [[-r, 0], [-r, O.vA - O.sill]]; for (let k = 1; k <= 16; k++) { const a = Math.PI - k / 16 * Math.PI; P.push([Math.cos(a) * r, O.vA - O.sill + Math.sin(a) * r]); } P.push([r, 0]);
      for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], q = (p, x) => [x, O.sill + p[1], O.uc + p[0]]; for (let g = 0; g < 2; g++) sh.quad(q(a, O.x - 1.5 + g * 3.4), q(b, O.x - 1.5 + g * 3.4), q(b, O.x + 1.8 + g * 3.4), q(a, O.x + 1.8 + g * 3.4), { c: PAL[(rd() * 4) | 0], r: 0.9, tone: 0.16, mat: 'stone', face: [O.x + 2, O.sill + (a[1] + b[1]) * 20 + 40, O.uc + (a[0] + b[0]) * 40] }); } }
    { // the dome: rows of broken tiles, no two alike, in dark grout
      const cx = R.x1 + 0.4, cz = (O.z0 + O.z1) / 2, rx = 11.6, ry = 25, rz = 14.4, at = (t, p, k = 1) => [cx - Math.cos(t) * Math.cos(p) * rx * k, top + Math.sin(t) * ry * k, cz + Math.cos(t) * Math.sin(p) * rz * k], TILE = [0xd2b09a, 0xbe8e78, 0xa8705c, 0xe0c8b0, 0x9a5e4e, 0xc8a48c, 0xb4826a], N = 11;
      const cut = (y, z) => { const v = y - O.vA, r = O.hw + 3.1; return v < 0 ? Math.abs(z - O.uc) < r : (z - O.uc) ** 2 + v * v < r * r; };
      for (let i = 0; i < N; i++) {
        const t0 = i / N * 1.5, t1 = (i + 1) / N * 1.5, n = Math.max(4, Math.round(Math.PI * rz * Math.cos(t0) / 2.2)), sft = rd();
        for (let k = -1; k < n; k++) {
          const p0 = Math.max(-1.57, -1.57 + (k + sft) / n * 3.14), p1 = Math.min(1.57, -1.57 + (k + 1 + sft) / n * 3.14); if (p1 - p0 < 0.02) continue; const m = at((t0 + t1) / 2, (p0 + p1) / 2); if (cut(m[1], m[2]) && m[0] < O.x + 5) continue;
          const o = { r: 0.95, face: [m[0] + (m[0] - cx) * 9, m[1] + (m[1] - top) * 9 + 4, m[2] + (m[2] - cz) * 9] }; sh.quad(at(t0, p0, 0.985), at(t0, p1, 0.985), at(t1, p1, 0.985), at(t1, p0, 0.985), { ...o, c: 0x54362c, tone: 0.05, mat: 'plain', edge: 0 });
          const g = 0.007, h = 0.034 / Math.max(0.3, Math.cos(t0)), j = () => (rd() - 0.5) * 0.045, up = 1.004 + 0.012 * rd(), c = TILE[(rd() * TILE.length) | 0]; const q = [at(t0 + g + j() * 0.5, p0 + h * 0.4 + j(), up), at(t0 + g + j() * 0.5, p1 - h * 0.4 + j(), up + 0.006 * rd()), at(t1 - g + j() * 0.5, p1 - h * 0.4 + j(), up), at(t1 - g + j() * 0.5, p0 + h * 0.4 + j(), up + 0.006 * rd())];
          sh.quad(q[0], q[1], q[2], q[3], { ...o, c, r: 0.35, tone: 0.2, mat: 'glaze', split: 0.2 });
        }
      }
      for (let i = 0; i < 3; i++) sh.add(GEO.cbox(6.4 - i * 0.2, 3.6, 7.4 - i * 0.2, 0.3), { pos: [R.x1 - 3, top + 25 + i * 3.7, cz], rot: [0, (rd() - 0.5) * 0.05, 0], c: PAL[i % 4], r: 0.9, tone: 0.18, jit: 0.15, mat: 'stone' }); }      // its flue
    sh.quad([O.x - 1.4, O.sill, O.uc - O.hw], [O.x - 1.4, O.sill, O.uc + O.hw], [O.x + 8, O.sill, O.uc + O.hw], [O.x + 8, O.sill, O.uc - O.hw], { c: 0x5a3222, r: 0.9, mat: 'stone', face: [O.x, 1e3, O.uc] });
    sh.face = IN;
    sm.add(GEO.cbox(3.4, 1.2, 24, 0.3), { pos: [O.x - 1.4, O.sill - 0.6, O.uc], c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.12 });
    for (let i = 0; i < 4; i++) sm.add(GEO.cyl(0.55, 0.7, 5.5, 5), { pos: [O.x + 4.5, O.sill + 0.7 + (i % 2) * 0.7, O.uc - 2.5 + i * 1.6], rot: [1.57, 0, 0.5 * i - 0.7 + 1.57], c: 0x2a1610, e: 0.6, tone: 0.3 });
    fires.push({ x: O.x + 5.6, y: O.sill + 0.5, z: O.uc + 0.6, w: 4.6, H: 8.6, n: 8 }, { x: O.x + 3.8, y: O.sill + 0.4, z: O.uc - 0.8, w: 4.2, H: 4.6, n: 8 });
    fx.embers = emberWall((u, v) => [O.x + 7.3, O.sill + v, O.uc + u], O.hw, O.vA - O.sill, [0.6, 2.6]);
    bake.push({ p: [O.x + 4, O.sill + 4, O.uc], c: fire, k: 2.0, rad: 6.5 }, { p: [O.x - 8, 15, O.uc], c: fire, k: 0.8, rad: 16 }); wet.push({ p: [O.x + 2, 17, O.uc], r: 4.5, c: lin(0xff6218, 4) }); oven('kitchen', 'oven', [O.x + 2.5, O.sill + 4, O.uc], 1, { r: 3 });
    rays.glow([O.x - 1, 18, O.uc], 26, lin(0xff6a20), 0.2); fx.practicals.push({ x: O.x - 6, y: 16, z: O.uc, color: 0xff8c3a, intensity: 620, flicker: 0.25, keep: true });
    for (const z of [O.z1 + 3.5]) for (let i = 0; i < 5; i++) sm.add(GEO.cyl(0.9, 1.0, 6, 5), { pos: [84.5, 1 + ((i / 3) | 0) * 1.8, z + (i % 3) * 2.0 - 2 + ((i / 3) | 0)], rot: [0, 0, 1.57], c: 0x6a4a30, c2: 0x9a7448, tone: 0.25, jit: 0.1 });      // firewood
  }

  yield;
  // ------------------------------------------------------------------ west end: the copper cauldron on its embers, barrels and sacks under the windows, the delivery corner
  {
    const C = CAUL; big.push([C.x, 0, C.z], null, C.k); sm.push([C.x, 0, C.z], null, C.k);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; big.add(GEO.cbox(3.6, 2.0 + 0.5 * rd(), 2.2, 0.4), { pos: [Math.cos(a) * 6.0, 1.0, Math.sin(a) * 6.0], rot: [0, -a + 1.57, 0], c: KSTONE[(rd() * 5) | 0], r: 0.85, tone: 0.14, jit: 0.2 }); }
    sm.add(GEO.cyl(5.0, 5.0, 0.5, 9), { pos: [0, 0.6, 0], c: 0xff5a1a, e: 2.2, tone: 0.5, pair: false, jit: 0.2 });
    big.put('cauldron', { rot: [0, 0.62, 0] });
    for (let i = 0; i < 3; i++) sm.add(GEO.box(0.9, 2.6, 0.9), { pos: [Math.cos(i * 2.09 + 0.5) * 4.6, 1.4, Math.sin(i * 2.09 + 0.5) * 4.6], ...IRON });
    big.pop(); sm.pop();
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; fires.push({ x: C.x + Math.cos(a) * 5.7 * C.k, y: 0.6, z: C.z + Math.sin(a) * 5.7 * C.k, w: 1.5, H: 2.3 + 0.7 * (i % 3), n: 4 }); }
    bake.push({ p: [C.x, 1.0, C.z], c: fire, k: 0.8, rad: 8 }, { p: [C.x + 6, 2, C.z - 5], c: fire, k: 0.5, rad: 7 }); wet.push({ p: [C.x + 3, 1.5, C.z - 4], r: 3, c: lin(0xff5a18, 2.2) }); for (let i = 0; i < 6; i++) oven('kitchen', 'cauldron', [C.x + Math.cos(i * 1.047) * 6.4 * C.k, 1.6, C.z + Math.sin(i * 1.047) * 6.4 * C.k], 1, { r: 1.2 }); rays.glow([C.x + 3, 2, C.z - 4], 20, lin(0xff5a18), 0.1);
    for (const [dx, dz, w, H, k] of [[-0.4, -3.7, 4.6, 19, 0.5], [0.4, 3.9, 4.8, 21, 0.52], [1.6, 0.2, 6.4, 7.5, 0.4]]) fx.steam.push({ x: C.x + dx, y: 9.3, z: C.z + dz, w, H, k, mouth: 0.5, c: [0.74, 0.47, 0.37] });      // (to both sides of the man who stirs it, and a low veil between: his face stays free)
    fx.practicals.push({ x: C.x + 7, y: 5, z: C.z - 6, color: 0xff8c3a, intensity: 420, flicker: 0.25, keep: true });
    barrel(big, -107, 0, -34, 0.95); barrel(big, -107.4, 0, 17.5, 1.0); barrel(big, -107.2, 0, -50.5, 0.8); sack(sm, -107.5, 0, -16.5, 1.0, 0.4); sack(sm, -108, 0, -11, 0.85, 1.9); crate(big, -107.6, 0, -25, 7, 4.4, 8, 0.05, null); crate(sm, -107.4, 4.4, -25.3, 6.2, 3.8, 6.4, -0.1, null); basket(sm, -107.4, 8.2, -25.3, 1.0);
    basilPot(sm, fo, -110.5, 19.7, -42.5, 0.75, rd); basilPot(sm, fo, -110.5, 19.7, -4, 0.7, rd); pot(sm, -110.6, 19.7, -27.5, 1.6, 2.2);
    // what lies at the counters' feet (feet.js), clear of the lanes and of where the cooks stand (crowd.js STATIONS)
    const N = Math.PI; feet(sm, fo, [
      ['copper', -46, -67.6, 0], ['onions', -31, -67.7, 0], ['oil', -2, -67.8, 0, -1], ['tureen', 34.5, -67.6, 0], ['veg', 50, -67.7, 0, -1], ['lemons', 63, -67.7, 0],          // the stoves
      ['tomatoes', -36, -51.3, N], ['cheese', -23, -51.2, N, -1], ['onions', 8, -51.2, N], ['veg', 45, -51.3, N],          // the long table, north side
      ['veg', -45, -33.6, 0], ['copper', -24, -33.4, 0, -1], ['tomatoes', 23, -33.6, 0], ['cheese', 40, -33.5, 0],          // ... and south
      ['flour', -47, -16.9, N], ['lemons', -31, -16.9, N], ['tureen', -13, -16.9, N, -1], ['onions', 10, -16.9, N], ['oil', 27, -16.9, N], ['tomatoes', 42, -16.9, N, -1],          // the pasta counter, north side
      ['tomatoes', -11, -2.1, 0, -1], ['lemons', 39, -2.1, 0],          // ... and south: the first run, which has its own things there (story.js aisleDress)
      ['veg', -88, 13.2, N], ['onions', -63, 13.2, N, -1], ['tureen', -37, 13.2, N], ['oil', 21, 13.2, N, -1],          // the pass
    ]);
    // the north-west corner, where the film starts: a stone counter under the window, the delivery behind the cheese crate
    for (let i = 0; i < 24; i++) rd();
    {  // two brick-arched niches in it: the firewood for the cauldron, the big copper and the wine
      const F = (u, v, d) => [u, v, R.z0 + 6.55 + d], N = [-94.1, -81.9].map((uc) => ({ uc, hw: 4.0, sill: 0, vA: 4.3 })), free = (m) => (u, v) => !N.some((a) => inArch(u, v, a, m)), qd = rng(6127), P0 = { rowH: 2.35, minW: 2.2, maxW: 4.6, gap: 0.42, relief: 0.26, pal: STONE };
      blocks(big, F, -100, -76, 0, 11.3, { ...P0, keep: free(1.15), seed: 611 }); backing(big, F, -100, -76, 0, 11.3, free(0.95), 1.3, 0x7d6656, 0.1);
      for (const s of [-1, 1]) { const side = (u, v, d) => [-88 + s * (12 + d), v, u]; blocks(big, side, R.z0, R.z0 + 6.6, 0, 11.3, { ...P0, seed: 612 + s }); backing(big, side, R.z0, R.z0 + 6.6, 0, 11.3, () => true, 3.3, 0x7d6656); }
      N.forEach((a, k) => { arch(big, F, a, { ring: 1.35, depth: 5.8, proud: 0.34, pal: BRICK, n: 11, block: 1.5, seed: 621 + k, back: 0x2c211f }); oven('kitchen', 'bay', [a.uc, 5.4, R.z0 + 5.6], 2.4, { r: 0.8 }); });
      const [A, B] = N; for (let r = 0, y = 0.72; r < 4; r++, y += 1.24) for (let k = 0, n = [5, 5, 4, 3][r]; k < n; k++) { const q = 0.56 + 0.14 * qd(); sm.add(GEO.cyl(q, q * 1.06, 4.4, 6), { pos: [A.uc + (k - (n - 1) / 2) * 1.46 + 0.16 * (qd() - 0.5), y, R.z0 + 3.9 + 0.7 * qd()], rot: [Math.PI / 2, (qd() - 0.5) * 0.06, 0], c: 0x5c3d28, c2: [0xd29a62, 0xc08850, 0xdcab74][(qd() * 3) | 0], r: 0.9, tone: 0.18, jit: 0.1, mat: 'wood' }); }
      sm.put('pot', { pos: [B.uc - 1.1, 0, R.z0 + 3.9], rot: [0, 0.5, 0], scale: 0.82 }); sm.put('fiasco', { pos: [B.uc + 2.3, 0, R.z0 + 4.7], rot: [0, 1.1, 0], scale: 0.92 }); sm.put('crock', { pos: [B.uc + 2.2, 0, R.z0 + 2.6], rot: [0, 0.3, 0], scale: 0.9 });
      feet(sm, fo, [['copper', -88.1, R.z0 + 6.9, 0], ['onions', -99.2, R.z0 + 6.9, 0]]);
    }
    big.boards(-101, -75, R.z0, R.z0 + 7.6, 12.6, { pal: BLOCK, rows: 3, rd: rng(6023), cuts: 2, th: 1.25, r: 0.42, lip: [0, 1, 1, 1] });
    pot(sm, -96, 12.6, R.z0 + 3.6, 2.4, 3.2); dress(sm, [-92, R.z0 + 3.2], [-80, R.z0 + 3.2], 12.6, 2.6); basilPot(sm, fo, -78, 12.6, R.z0 + 3.6, 0.8, rd); basilPot(sm, fo, -92, 19.7, R.z0 - 1.2, 0.7, rd);
    crate(big, -107.3, 0, -71.5, 7, 4.5, 8, 0.1, null); crate(sm, -107, 4.5, -71.8, 6.2, 4, 6.6, -0.12); sack(sm, -106, 0, -77, 1.0, 0.3); sack(sm, -102.6, 0, -76.6, 0.9, -0.5); sack(sm, -104.6, 4.6, -77, 0.8, 1.2);
    barrel(big, -70, 0, R.z0 + 5.2, 0.9);
    bake.push({ p: [-100, 6, -66], c: lin(0xffa860), k: 0.7, rad: 12 }, { p: [-104.5, 5, -57.5], c: lin(0xffa860), k: 0.9, rad: 9 });
    crate(big, -108.2, 0, -60.4, 6, 3.6, 5.6, 0.06, null); basket(sm, -108.2, 3.6, -60.4, 0.95); basilPot(sm, fo, -108.6, 0, -55.4, 1.0, rd);            // behind the rat in his first close-up            // the sun pool on the floor bounces into the corner where the film starts
  }

  yield;
  // ------------------------------------------------------------------ pendant lamps over the aisles; garlic and chillies from the beams
  for (const [z, x0] of [[L.aisleN, -84], [L.aisleS, -70], [L.aisleP, -84]]) for (let i = 0; i < 6; i++) { const x = x0 + i * 28; lampAt(lp, x, 31, z, vaultY(x), { copper: (i + (z > -30 ? 1 : 0)) % 3 !== 0 }); }
  lampAt(lp, -94, 31, -41.5, vaultY(-94), { copper: true });          // the aisle under the great windows: the chase comes up it straight at the lens - he and the man behind him stand in warm light there, on a floor that shines (art/targets/p5)
  for (let i = 0; i < 5; i++) { const x = -44 + i * 23; lampAt(lp, x, 32.5, L.tableZ + (i % 2 ? 1.2 : -0.8), vaultY(x), { copper: i % 2 === 0, k: 0.62, cone: 0.55 }); }          // over the big table
  for (const x of BEAMS) for (const z of [L.aisleP + 4.5, L.aisleS + 4.5, L.aisleN + 3.5, 12]) { const k = rd(); if (k < 0.4) braid(sm, x + 2.4, 38.2, z, 7); else if (k < 0.75) chilli(sm, x - 2.4, 38.2, z, 15); else { braid(sm, x + 2.4, 38.2, z, 6); chilli(sm, x + 2.4, 38.2, z + 2.5, 12); } }

  // wall lanterns on the piers between the windows and the arches (glow + baked pools only: the pendant lamps are the practicals)
  for (const z of [-51, -33.75, -16.5, 0.5]) lanternAt(lp, R.x0 + 0.2, 29, z, 1, 0); lanternAt(lp, R.x0 + 0.2, 25, -72.5, 1, 0); lanternAt(lp, R.x0 + 0.2, 27, 19, 1, 0);
  lanternAt(lp, R.x1 - 0.2, 28, -10.5, -1, 0); lanternAt(lp, R.x1 - 0.2, 28, 15, -1, 0); lanternAt(lp, -106, 27, R.z0 + 0.2, 0, 1); lanternAt(lp, -68, 27, R.z0 + 0.2, 0, 1);
  for (const x of [-65, -30, 5, 46]) lanternAt(lp, x, 27, R.z1 - 0.2, 0, -1); for (const q of [-1, 1]) lanternAt(lp, DOORA.uc + q * 11.6, 19, R.z1 - 0.2, 0, -1, 1.15);          // (a pair by the door to the corridor: the cake comes past under them)
  bougainvillea(fo, 53.5, 33, R.z1 - 2.4, 120, 3.5, 16, 1.0, rd, M.flowerGlow); vine(fo, 62, 34, R.z1 - 2.4, 26, 8, 6, 0.9, rd, M.leafGlow); vine(fo, 71, 32, R.z1 - 2.4, 16, 2, 16, 0.9, rd, M.leafGlow);

  yield;
  // ------------------------------------------------------------------ the back corridor: stone and brick, low joists, wall lanterns, stores along the walls
  {
    const cw = (u, v, d) => [K.x0 + d, v, u], ce = (u, v, d) => [K.x1 - d, v, u], cn = (u, v, d) => [u, v, R.z1 + 0.3 + d * 0.5], cs = (u, v, d) => [u, v, K.z1 - d], Z0 = R.z1 + 0.3, FC = [62, 14, 80];
    co.face = FC;
    wall(co, cw, Z0, K.z1, not(CWIN), 81, K.h, 3.2, 12); wall(co, ce, Z0, K.z1, not(CEIN), 83, K.h, 3.2, 12);
    for (const [m, l, k, sx] of [[cw, CWIN, 'cwest', 1], [ce, CEIN, 'ceast', -1]]) l.forEach((w, i) => {            // the last light falls across the corridor
      arch(co, m, w, { ring: 3.0, depth: 4, proud: 0.7, pal: KARCH, n: 9, seed: 91 + i + (sx < 0 ? 4 : 0) }); frame(m, w, co, -2.6); co.add(GEO.cbox(5.4, 1.2, w.hw * 2 + 4.4, 0.35), { pos: m(w.uc, w.sill - 0.6, -0.9), c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.12 });
      ovenWin('corridor', k, m(w.uc - w.hw, w.sill, -4.2), m(w.uc + w.hw, w.vA + w.hw, -3.4)); wet.push({ p: m(w.uc, w.vA - 2, -2), r: 5, c: lin(sx > 0 ? 0xffb890 : 0xa8a4ff, 1.4) });
      const S = M.sun, sl = Math.hypot(...S), T = S.map((c) => -c / sl); if (sx > 0) for (let j = 0; j < 2; j++) { const y0 = w.sill + 5 + j * 7; rays.ray([K.x0 + 0.5, y0, w.uc + (j ? 1.6 : -1.6)], T.map((c) => c * Math.min(y0 / -T[1], 26 / T[0]) * 0.98), 3.6, 6 + j, M.rayCol, M.rayK * (1.3 - 0.3 * j), true); }
    });
    for (const [x, d] of [[DOORA.uc - 11.2, 0], [DOORA.uc + 11.2, 0]]) lanternAt(co, x, 20.5, Z0 + 0.4, d, 1, 1.15, 'corr');            // two lanterns by the kitchen's door
    wall(co, cn, K.x0, K.x1, not([DOORA]), 85, K.h, 3.2, 12); arch(co, cn, DOORA, { ring: 3.2, depth: 0.3, proud: 0.3, pal: KARCH, n: 9, seed: 67 });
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
      co.add(GEO.box(0.2, K.h - y - 3.6, 0.2), { pos: [x, (K.h + y + 0.4) / 2, z], ...IRON }); co.put('lantern', { pos: [x, y, z], scale: 1.28 });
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
    crate(cb, K.x1 - 3.6, 0, 52, 6, 4.4, 7, 0.06, null); crate(co, K.x1 - 3.5, 4.4, 52.4, 5.4, 3.8, 6, -0.1); sack(co, K.x1 - 3.4, 0, 60, 0.9, 1.3); sack(co, K.x1 - 3.2, 0, 84 + 16, 0.95, 0.4); sack(co, K.x0 + 3.2, 0, 86, 0.9, 2.0); crate(cb, K.x0 + 3.6, 0, 120, 6, 4.2, 6, 0.1);
    braid(co, K.x0 + 1.4, 30, 76, 7); chilli(co, K.x0 + 1.4, 30, 79, 14); braid(co, K.x1 - 1.4, 30, 96, 6); chilli(co, K.x1 - 1.4, 29, 44, 13);
    for (const [x, z, dx] of [[K.x1 - 0.5, 34, -1], [K.x0 + 0.5, 100, 1]]) { for (let i = 0; i < 4; i++) pan(co, x + dx * 0.6, 26, z + i * 3.4, 1.6 + (i % 2) * 0.4, 1.57, 2.6); co.add(GEO.box(0.4, 0.4, 13), { pos: [x, 26.2, z + 5], ...IRON }); }
  }

  yield;
  // ------------------------------------------------------------------ assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), matCloth = makeFacetMaterial({ side: THREE.DoubleSide, map: gingham() });
  const stats = { shell: sh.tris, big: big.tris, small: sm.tris, lamps: lp.tris, foliage: fo.tris, cloth: cl.tris, corridor: co.tris + cb.tris };
  stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  const root = new THREE.Group(); root.name = 'kitchen'; const S = 'kitchen', Sc = 'corridor';
  const CUT = [-62, -14, 34], smalls = sm.split(0, CUT).map((f, i) => f.mesh(mat, shade, { name: 'small' + i, set: S })), leaves = fo.split(0, CUT).map((f, i) => f.mesh(matDS, shade, { name: 'foliage' + i, set: S, kind: 'leaf' })), cloth = cl.mesh(matCloth, shade, { name: 'cloth', set: S }), lamps = lp.mesh(mat, shade, { name: 'lamps', set: S });
  const corr = co.mesh(mat, shade, { name: 'corridor', set: Sc }), corrBig = cb.mesh(mat, shade, { name: 'corridorBig', set: Sc }), shell = sh.mesh(mat, shade, { name: 'shell', set: S }), bigM = big.mesh(mat, shade, { name: 'big', set: S });
  const floor = makeFloor(FT); floor.name = 'floor';
  root.add(floor, shell, bigM, ...smalls, lamps, ...leaves, cloth, corr, corrBig);
  if (!BAKE.raw) { for (const m of smalls) thrifty(m, { cuts: { z: [-34, 2] }, cell: 1.8 }); for (const m of leaves) thrifty(m, { cell: 0 }); thrifty(shell, { cuts: { x: [-40, 22], z: [-30] }, cell: 3 }); thrifty(bigM, { cuts: { x: [-40, 22] }, cell: 2.4 }); thrifty(lamps, { cuts: { x: [-40, 22] }, cell: 1.5 }); thrifty(corr, { cell: 2 }); thrifty(corrBig, { cell: 2.4 }); thrifty(cloth, { cell: 0 }); }
  if (BAKE.raw) { const fb = new FB(6); floorStandIn(fb, FT); fb.mesh(mat, null, { name: 'floorStandIn', set: S, kind: 'floor' }); }
  // the view through the windows: one painting behind each window wall
  root.add(mirrored(backdrops(M, [{ a: [K.x0 - 9, 2, K.z1 + 4], b: [K.x0 - 9, 2, 59], h: 60, th: 40, lo: 11, at: 0.3 }, { a: [K.x1 + 9, 2, K.z0 + 4], b: [K.x1 + 9, 2, K.z1 + 4], h: 60, th: 40, lo: 11, at: 0.55 }, { a: [R.x0 - 11, 1, R.z1 + 6], b: [R.x0 - 11, 1, R.z0 - 6], h: 74, th: 40, lo: 14, at: 0.12 }, { a: [R.x1 + 11, 1, R.z0 - 6], b: [R.x1 + 11, 1, R.z1 + 6], h: 74, th: 40, lo: 14, at: 0.4 }, { a: [R.x0 - 4, 1, R.z0 - 11], b: [-62, 1, R.z0 - 11], h: 74, th: 40, lo: 14, at: 0.5 }])));
  const [touch, touchC] = [ground, groundC].map((G, i) => { const t = new Blobs(G.list); t.mesh.name = 'touch' + i; t.mesh.visible = !BAKE.raw; return t; });          // (the soft dark where things stand on the tiles)
  const flames = new Flames(fires), steam = new Steam(fx.steam); root.add(touch.mesh, touchC.mesh, rays.mesh, flames.mesh, steam.mesh, fx.embers); mirrored(flames.mesh);
  root.add(goldCards(wet.filter((q) => q.c[0] > q.c[2]).map(({ p: [x, y, z], r }) => ({ x, y: y + 1, z, k: r > 4 ? 0.8 : 1.3, w: r > 4 ? 2.4 : 1, lo: y > 24 ? y - 14 : 2 })), 0.8));          // (the lamps', fires' and windows' gold in the floor)
  fx.rays = rays; fx.fire = flames; fx.vapour = steam; fx.steam = []; fx.wet = wet; fx.hide = [...smalls, ...leaves, cloth, touch.mesh]; fx.hideFar = [corr, corrBig, touchC.mesh];            // (merged meshes cannot be frustum-culled: the atmosphere switches the kitchen dressing off deep in the corridor, the corridor off in the far half of the kitchen)
  return { root, fx, mats: {}, mood: M, stats };
}
