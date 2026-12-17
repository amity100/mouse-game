// ACT 3's SET: "VICO DEL FORNO", the alley behind the trattoria, at night - built to the owner's picture: a narrow Neapolitan
// vicolo, weathered pink / ochre / red plaster flaking off the brick, green persiane, iron balconies with geraniums, drainpipes,
// tangles of cable, air-conditioners, a red-and-white awning, bougainvillea; a builder's scaffold up the left-hand house with steel
// stair flights; at the far end a stone arch through a house into a little lit courtyard (a table with a checked cloth, a barrel,
// copper pans); balconies stacked up beyond with laundry and a chain across; chimneys, aerials, dishes; the moon over a lit castle
// on its hill. 1 unit = 7 cm, like everything else: a storey is ~3.1 m (44 units), the alley ~4.9 m wide.
// Built the way the rest of the new look is (src/look/facet.js, room.js, dining2.js): painted facets, the light of every lantern
// and window BAKED into the vertices, additive cards for glows; the wet basalt mirrors the lights. Built invisible and inert:
// enter() hands its mood, lights, floor mirrors and reflections to the game's systems, leave() takes them back.
//
// THE PLAN (local units; the set sits at ALLEY.O in the world). The alley runs +z. Looking down it (+z), +x is on the LEFT.
//   left  (+x, walls face -x): L0 z -200..-130 | L1 the trattoria z -130..40 (its back door at z -70, the lantern, the sign) |
//                              L2 the scaffold house z 40..205 (flat roof terrace at y 135) | the slot (a 1 m gap) z 205..219
//   right (-x, walls face +x): R0 z -200..-60 | R1 the red house z -60..110 (the drainpipe, the big window, the awning) | R2 z 110..219
//   end:  B, the house over the arch, z 219..262 across the whole alley (its roof terrace at y 126: the rats) | the courtyard |
//         C (z 320) and D (z 400) rows climbing the hill behind | the sky: moon, stars, the castle on its hill (painted, at infinity)
//   the scaffold: x 12..34 along L2; three steel stair flights (switchbacks, rise 45 over 72) from the alley to the roof's level
import * as THREE from 'three';
import {clamp} from '../engine/util.js';
import { FB, GEO, rng, sstep, hash, makeFacetMaterial, SET, WET } from './facet.js';
import { blocks, backing, tiles, bougainvillea, vine, leaf, IRON } from './room.js';
import { Rays } from './fx.js';
import { SHADE } from '../engine/pbr.js';
import { FACET_LOOK } from '../engine/charmat.js';
import { MOOD } from './set.js';

const PI = Math.PI, TAU = PI * 2;
const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.58 * vn(x, y) + 0.29 * vn(x * 2.13 + 5.2, y * 2.07 + 1.3) + 0.13 * vn(x * 4.31 + 9.1, y * 4.17 + 7.7);

// ================================================================================================ the plan
export const ALLEY = {
  O: [1400, 0, 0],                                   // where the set sits in the world (far from the other sets)
  xL: 35, xR: -35,                                   // the façade planes either side (the alley ~70 wide)
  door: { x: 36, z: 8, hw: 9, vA: 22 },              // the trattoria's back door (an arch in L1's face)
  scaf: { x0: 12, x1: 34, z0: 46, z1: 192, lift: 45, run: 72, fz0: 66, fz1: 138, xa: 18, xb: 28, land: 16 },   // flights at x xa (1, 3) and xb (2), from z fz0 to fz1
  roofL2: { y: 135, x0: 35, x1: 100, z0: 46, z1: 194, par: 4 },     // the scaffold house's roof terrace
  gap: { z0: 194, z1: 219 },                         // the slot between the roofs
  roofB: { y: 126, x0: -36, x1: 100, z0: 219, z1: 262, par: 4 },    // the house over the arch: the rats' terrace
  arch: { uc: 2, hw: 19, sill: 0, vA: 30 },          // the arch through B (u = x)
  // the way he goes: up the flights, along the top deck to the gate (z), through it onto the roof, round to x rx, up the builders' plank
  // laid over the parapet (z p0..p1: his springboard) and over the slot onto B's terrace; the laundry line across the slot (the chef)
  route: { gz: 149, gate: [141, 157], rx: 52, p0: 185, p1: 198, land: 225, line: { x: 52, y: 104 } },
  // THE RAT'S WAY UP - a rat's, not the builders' stairs: a crate of empties and a wheelie bin by the red house, onto its awning, up
  // three pipes beside it (copper water, the galvanised downpipe, the yellow gas pipe: one lane apart), onto an air-conditioner, along a
  // window sill, three more pipes at the corner of the house (copper, downpipe, the black conduit into a junction box), and the builders'
  // power cable from that box across the alley to the head of a scaffold standard; along the scaffold's top tube, down onto the deck and
  // through the gate. The game's route (src/game/alley.js) is built on these same numbers. u: along R1 (z), v: height, d: out of it.
  up: { crate: { x: -6, z: 36, s: 8 }, bin: { x: -15, z: 41, w: 9, d: 10, h: 15 }, p1: 69, ac: [79, 94], sill: 84, p2: 104, box: [107, 132],
        cab: { a: [-33, 135.3, 106.8], b: [12.3, 147.4, 135.7], sag: 2.4 }, front: 3.5, awn: { v: 36, d: 16, drop: 9 } },
};
/** the builders' power cable: its centre at t (0 at the junction box, 1 at the scaffold standard) */
export function cableAt(t, o = [0, 0, 0]) { const C = ALLEY.up.cab, a = C.a, b = C.b; o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t - 4 * C.sag * t * (1 - t); o[2] = a[2] + (b[2] - a[2]) * t; return o; }
const A = ALLEY, S = A.scaf;

// ================================================================================================ the mood: night, the moon up, the alley lit by its lamps
export const NIGHT = {
  ...MOOD, name: 'alley-night', night: true,
  bg: 0x050a26, fog: [0x1a1c4a, 0.0021], sun: [-0.22, 0.62, 0.75], keyCol: 0x8ea4ff, keyK: 0.55,
  hemi: [0x4a58b0, 0x423046, 0.61], fill: [0xffa56b, 0.29], fillDir: [0.3, 0.2, -0.9],
  amb: [0.05, 0.038, 0.075], setKey: 0.55, sunPatch: 0.6,
  wet: 2.4, floorAmb: 0.4, floorEnv: 0.7, dent: 0.12, envDiffuse: 0.32, envK: 0.8, skyGain: 1,
  flowerGlow: 0.22, leafGlow: 0.08,
  facet: { vary: 0.12, warm: 1.15, violet: 0.5, rim: 0.8 },
  grade: { exposure: 1.06, bloom: 0.32, threshold: 1.55, vig: 0.73, contrast: 1.13, grain: 0.02, satK: 1.16, shadowTint: [0.82, 0.9, 1.28], highTint: [1.12, 1.0, 0.84], lift: [0.012, 0.008, 0.04] },
};
NIGHT.fogCorr = NIGHT.fog; NIGHT.keyCorr = [NIGHT.keyCol, NIGHT.keyK]; NIGHT.hemiCorr = NIGHT.hemi; NIGHT.ambCorr = NIGHT.amb;

// palettes
const OCHRE = [0xc8945e, 0xd2a06c, 0xbd8a58, 0xd8ac78, 0xc49064];
const SALMON = [0xc8867a, 0xd09484, 0xb97a6c, 0xd8a28e, 0xc28070];
const ROSSO = [0x8e3430, 0x9a3c36, 0x822e2c, 0xa24640, 0x883632];
const ROSE = [0xc97c78, 0xd48a84, 0xbd706e, 0xdc9a90];
const CREAM = [0xd8c4a0, 0xe0ceac, 0xccb892, 0xe6d6b6];
const TERRA = [0xc0704a, 0xcc7c54, 0xb46642, 0xd48a60];
const PALE = [0xcfc6b8, 0xd8d0c2, 0xc4bcae];                       // the old plaster under the paint, where the paint has flaked
const BRICKS = [0x9a3a2a, 0x8a3226, 0xa8483a, 0x7a2c22, 0xb05a44, 0x6e2a22, 0x94452e];
const RUBBLE = [0x9a8a74, 0x8a7c6a, 0xa89880, 0x7c7064, 0xb0a28a, 0x8e8270, 0x968676];      // the trattoria's old stone
const BASALT = [0x3c3a40, 0x46424a, 0x34323a, 0x4a4650, 0x3a3640, 0x423e46, 0x2e2c34];
const GREENS = [0x2f5a3a, 0x355f40, 0x2a5236, 0x3a6646];                 // the persiane
const TRAV = [0xd4c6aa, 0xcabb9e, 0xdccfb4];                            // travertine sills and surrounds
const GALV = { c: 0x8c8e94, m: 0.75, r: 0.38, tone: 0.12, hue: 0.1 }, COPPERP = { c: 0xb86a3e, m: 0.85, r: 0.36, tone: 0.16, hue: 0.12, pair: false };
const FLOWER = { pink: [0xe0218a, 0xff3fa0, 0xc0147a, 0xf06ac0], red: [0xd8202a, 0xf03a3a, 0xc0141e, 0xff5a4a], white: [0xf4eef0, 0xffffff, 0xeae2ea] };

// ================================================================================================ walls
/** a wall plane. side 'L': x = k, faces -x (the alley's left) | 'R': x = k, faces +x | 'S': z = k, faces -z | 'N': z = k, faces +z.
 *  map(u, v, d): u along the wall (z for L / R, x for S / N), v = height, d = out of the wall */
function wall(side, k) {
  const F = { side, k };
  if (side === 'L') { F.map = (u, v, d) => [k - d, v, u]; F.yaw = -PI / 2; }
  if (side === 'R') { F.map = (u, v, d) => [k + d, v, u]; F.yaw = PI / 2; }
  if (side === 'S') { F.map = (u, v, d) => [u, v, k - d]; F.yaw = PI; }
  if (side === 'N') { F.map = (u, v, d) => [u, v, k + d]; F.yaw = 0; }
  F.out = (u, v) => F.map(u, v, 300);
  F.q = (b, u0, v0, u1, v1, d, o) => b.quad(F.map(u0, v0, d), F.map(u1, v0, d), F.map(u1, v1, d), F.map(u0, v1, d), { face: F.out((u0 + u1) / 2, (v0 + v1) / 2), ...o });
  /** a box sitting on the wall: centre (u, v), d = its centre's distance out; w along the wall, h up, dep out */
  F.box = (b, u, v, d, w, h, dep, o, r = 0.25) => b.add(r <= 0.15 || Math.min(w, h, dep) < 1.2 ? GEO.box(w, h, dep) : GEO.cbox(w, h, dep, r), { pos: F.map(u, v, d), rot: [0, F.yaw, 0], ...o });
  return F;
}

/** weathered plaster over brick: cells of plaster (each its own tone, mottled, dirtier low down and under the windows); where the
 *  noise says so the paint has flaked to the pale old plaster, or the plaster has gone altogether and the brick shows (recessed,
 *  with the broken edge of the plaster round it). o: { pal, keep(u, v), brick (threshold: higher = less brick), pale (threshold),
 *  seed, cell, streaks: [{ u, w, v, len }] } */
function plaster(b, F, U0, U1, V0, V1, o) {
  const cs = o.cell || 4, pal = o.pal.map((h) => new THREE.Color(h)), pale = PALE.map((h) => new THREE.Color(h)), K = new THREE.Color(), sd = o.seed * 3.17, m = F.map;
  const peel = (u, v) => fbm(u * 0.042 + sd, v * 0.055 - sd), bt = o.brick ?? 0.7;
  const isBrick = (u, v) => v > V0 + 5 && v < V1 - 3 && peel(u, v) > bt;
  const layerAt = (u, v) => (isBrick(u, v) ? 2 : peel(u, v) > bt - 0.07 || fbm(u * 0.05 - sd * 1.3, v * 0.06 + sd * 0.7) > (o.pale ?? 0.7) + 0.04 ? 1 : 0);      // 0 paint, 1 the pale under-coat (it rims every patch of brick), 2 brick
  const grime = (u, v) => 1 - 0.3 * sstep(0.46, 0.78, fbm(u * 0.07 + sd * 2.1, v * 0.032 + sd)) - 0.14 * sstep(0.55, 0.92, vn(u * 0.38 + sd, v * 0.011));
  const rel = (u, v) => 0.3 * vn(u * 0.31 + sd, v * 0.29);
  const dep = (L, u, v) => (L === 2 ? -0.8 : rel(u, v) - (L ? 0.22 : 0));
  const nu = Math.ceil((U1 - U0) / cs - 0.01), nv = Math.ceil((V1 - V0) / cs - 0.01);
  const cell = (i, j) => [U0 + i * cs, Math.min(U1, U0 + (i + 1) * cs), V0 + j * cs, Math.min(V1, V0 + (j + 1) * cs)];
  // pass 1: which cells are whole wall; the corners of cells that are all whole wobble (the flaking gets ragged outlines, never a staircase)
  const whole = [], C = [];
  for (let i = 0; i < nu; i++) { whole[i] = []; for (let j = 0; j < nv; j++) { const [ua, ub, va, vb] = cell(i, j); whole[i][j] = !o.keep ? 1 : fits(o.keep, ua, ub, va, vb) ? 1 : partly(o.keep, ua, ub, va, vb) || o.keep((ua + ub) / 2, (va + vb) / 2) ? 0 : -1; } }
  const W1 = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && whole[i][j] === 1, J = cs * 0.36;
  for (let i = 0; i <= nu; i++) { C[i] = []; for (let j = 0; j <= nv; j++) { const u = Math.min(U1, U0 + i * cs), v = Math.min(V1, V0 + j * cs); C[i][j] = i > 0 && j > 0 && i < nu && j < nv && W1(i - 1, j - 1) && W1(i, j - 1) && W1(i - 1, j) && W1(i, j) ? [u + (hash(i * 1.37 + sd, j * 2.11) - 0.5) * 2 * J, v + (hash(j * 1.91 + sd, i * 0.73 + 5) - 0.5) * 2 * J] : [u, v]; } }
  // the two triangles of a whole cell (the diagonal at random), each with its own layer; which triangle has which side of the cell
  const diag = (i, j) => hash(i * 0.91 + sd, j * 1.33 + 2) < 0.5;
  const tris = (i, j) => { const a = C[i][j], b2 = C[i + 1][j], c = C[i + 1][j + 1], d = C[i][j + 1]; return diag(i, j) ? [[a, b2, d], [b2, c, d]] : [[a, b2, c], [a, c, d]]; };
  const cen = (t) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
  const LT = [];
  for (let i = 0; i < nu; i++) { LT[i] = []; for (let j = 0; j < nv; j++) { if (whole[i][j] === 1) LT[i][j] = tris(i, j).map((t) => { const q = cen(t); return layerAt(q[0], q[1]); }); else if (whole[i][j] === 0) { const [ua, ub, va, vb] = cell(i, j), L = isBrick((ua + ub) / 2, (va + vb) / 2) ? 2 : 0; LT[i][j] = [L, L]; } } }
  // side -> triangle index: diag: A has bottom + left, B right + top; else A bottom + right, B top + left
  const triOf = (i, j, side) => (diag(i, j) ? (side === 'b' || side === 'l' ? 0 : 1) : (side === 'b' || side === 'r' ? 0 : 1));
  const nb = (i, j, side) => { const [ni, nj, ns] = side === 'b' ? [i, j - 1, 't'] : side === 't' ? [i, j + 1, 'b'] : side === 'l' ? [i - 1, j, 'r'] : [i + 1, j, 'l']; if (ni < 0 || nj < 0 || ni >= nu || nj >= nv || !LT[ni][nj]) return -1; return whole[ni][nj] === 1 ? LT[ni][nj][triOf(ni, nj, ns)] : LT[ni][nj][0]; };
  const colour = (L, u, v) => {
    if (L === 1) { const n = fbm(u * 0.02 - sd, v * 0.024), ia = Math.floor(n * pale.length * 0.999); K.copy(pale[ia]).lerp(pal[0], 0.25).multiplyScalar((0.74 + 0.1 * vn(u * 0.2, v * 0.2 + sd)) * (0.55 + 0.45 * grime(u, v))); }
    else { const n = fbm(u * 0.018 + sd, v * 0.02), ia = Math.floor(n * pal.length * 0.999), ib = (ia + 1) % pal.length; K.copy(pal[ia]).lerp(pal[ib], (n * pal.length) % 1).multiplyScalar((0.93 + 0.12 * vn(u * 0.16 + sd, v * 0.17)) * grime(u, v)); }
    const damp = sstep(V0 + 22, V0, v); if (damp > 0) { K.multiplyScalar(1 - 0.3 * damp); K.g *= 1 + 0.04 * damp; }
    for (const s of o.streaks || []) if (Math.abs(u - s.u) < s.w && v < s.v && v > s.v - s.len) K.multiplyScalar(1 - 0.2 * (1 - (s.v - v) / s.len) * (0.5 + 0.5 * vn(u * 0.7, 3.1)));
    const top = sstep(V1 - 10, V1, v); if (top > 0) K.multiplyScalar(1 - 0.22 * top);
    return K.clone();
  };
  const step = (p, q, L, Ln, fc) => { if (Ln <= L) return; b.quad(m(p[0], p[1], dep(L, p[0], p[1])), m(q[0], q[1], dep(L, q[0], q[1])), m(q[0], q[1], dep(Ln, q[0], q[1]) + (Ln === 2 ? 0.05 : 0)), m(p[0], p[1], dep(Ln, p[0], p[1])), { c: colour(Math.max(L, 1), p[0], p[1]).multiplyScalar(0.78), r: 0.95, tone: 0.05, face: m(fc[0], fc[1], 3) }); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    if (!LT[i][j]) continue;
    const [ua, ub, va, vb] = cell(i, j), uc = (ua + ub) / 2, vc = (va + vb) / 2;
    if (whole[i][j] === 0) {            // a cell on the edge of an opening: only the parts of it that are wall (down to a unit), in the cell's own paint
      const brk = LT[i][j][0] === 2, K2 = colour(0, uc, vc);
      split(o.keep, ua, ub, va, vb, (a0, a1, b0, b1) => { if (brk) brickCell(b, F, a0, a1, b0, b1); else b.quad(m(a0, b0, rel(a0, b0)), m(a1, b0, rel(a1, b0)), m(a1, b1, rel(a1, b1)), m(a0, b1, rel(a0, b1)), { c: K2, r: 0.93, tone: 0.05, face: F.out(uc, vc) }); });
      continue;
    }
    const T = tris(i, j), dg = diag(i, j);
    T.forEach((t, k) => {
      const L = LT[i][j][k], q = cen(t);
      if (L === 2) brickTri(b, F, t);
      else b.tri(m(t[0][0], t[0][1], dep(L, t[0][0], t[0][1])), m(t[1][0], t[1][1], dep(L, t[1][0], t[1][1])), m(t[2][0], t[2][1], dep(L, t[2][0], t[2][1])), { c: colour(L, q[0], q[1]), r: 0.93, tone: 0.05, face: F.out(q[0], q[1]) });
      // where this layer breaks off onto a deeper one: the broken edge
      const sides = dg ? (k ? [['r', 1, 2], ['t', 2, 0]] : [['b', 0, 1], ['l', 2, 0]]) : (k ? [['t', 1, 2], ['l', 2, 0]] : [['b', 0, 1], ['r', 1, 2]]);
      for (const [sd2, a1, a2] of sides) { const Ln = nb(i, j, sd2); if (Ln >= 0) step(t[a1], t[a2], L, Ln, q); }
      const Lo = LT[i][j][1 - k], dA = dg ? (k ? [t[2], t[0]] : [t[1], t[2]]) : (k ? [t[0], t[1]] : [t[2], t[0]]);
      step(dA[0], dA[1], L, Lo, q);
    });
  }
}
/** the brick inside one triangle of wall: the same global courses as brickCell, each brick clipped to the triangle; mortar behind */
const _side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
function clipTri(poly, t) {
  for (let e = 0; e < 3 && poly.length; e++) {
    const a = t[e], c = t[(e + 1) % 3], out = [];
    for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], sp = _side(a, c, p), sq = _side(a, c, q); if (sp >= 0) out.push(p); if ((sp >= 0) !== (sq >= 0)) { const f = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } }
    poly = out;
  }
  return poly;
}
function brickTri(b, F, t0) {
  const t = _side(t0[0], t0[1], t0[2]) < 0 ? [t0[0], t0[2], t0[1]] : t0, ch = 1.9, bl = 4.3, g = 0.16, m = F.map;
  const ua = Math.min(t[0][0], t[1][0], t[2][0]), ub = Math.max(t[0][0], t[1][0], t[2][0]), va = Math.min(t[0][1], t[1][1], t[2][1]), vb = Math.max(t[0][1], t[1][1], t[2][1]), f = F.out((ua + ub) / 2, (va + vb) / 2);
  b.tri(m(t[0][0], t[0][1], -0.8), m(t[1][0], t[1][1], -0.8), m(t[2][0], t[2][1], -0.8), { c: 0x5a4a44, r: 0.95, tone: 0.06, face: f });
  for (let c = Math.floor(va / ch); c * ch < vb; c++) {
    const y0 = c * ch + g / 2, y1 = (c + 1) * ch - g / 2, off = (c & 1) * bl / 2;
    for (let k = Math.floor((ua - off) / bl); k * bl + off < ub; k++) {
      const x0 = k * bl + off + g / 2, x1 = (k + 1) * bl + off - g / 2, P = clipTri([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], t); if (P.length < 3) continue;
      let A2 = 0; for (let q = 1; q < P.length - 1; q++) A2 += _side(P[0], P[q], P[q + 1]); if (A2 < 0.05) continue;
      const h = hash(k * 1.3 + F.k, c * 0.7), d = -0.62 + 0.18 * h;
      _bk.copy(BRC[Math.floor(h * 7.99) % BRC.length]).multiplyScalar(0.8 + 0.35 * hash(c, k * 2.1));
      b.poly(P.map((p) => m(p[0], p[1], d)), { c: _bk.clone(), r: 0.9, tone: 0.1, split: 0.06, face: f });
    }
  }
}
/** old rubble stone (the trattoria's base, the passage): rows of rough blocks, each a bevelled lump proud of the mortar, its corners
 *  wobbled; every stone its own tone, some warmer, some greyer; damp and darker low down. map(u, v, d) as wall(); o: { keep, pal, seed, rowH, minW, maxW, proud } */
function rubble(b, map, U0, U1, V0, V1, o) {
  const rd = rng(o.seed || 7), pal = o.pal.map((h) => new THREE.Color(h)), K = new THREE.Color(), g = 0.32, pr = o.proud ?? 0.9;
  let v = V0, row = 0;
  while (v < V1 - 0.05) {
    const h = Math.min(V1 - v, o.rowH * (0.7 + 0.6 * rd())); let u = U0 - (row % 2 ? o.maxW * 0.5 : 0) * rd();
    while (u < U1 - 0.05) {
      const w = o.minW + (o.maxW - o.minW) * rd(), ua = Math.max(u, U0), ub = Math.min(u + w, U1); u += w;
      if (ub - ua < 0.6 || (o.keep && !o.keep((ua + ub) / 2, v + h / 2))) continue;
      const va = v + g * (0.5 + rd()), vb = v + h - g * (0.5 + rd()), a0 = ua + g * (0.5 + rd()), a1 = ub - g * (0.5 + rd()), bev = Math.min(1.1, (a1 - a0) * 0.22, (vb - va) * 0.22), p = pr * (0.55 + 0.7 * rd());
      const j = () => (rd() - 0.5) * bev * 0.7, I = [[a0 + bev + j(), va + bev + j()], [a1 - bev + j(), va + bev + j()], [a1 - bev + j(), vb - bev + j()], [a0 + bev + j(), vb - bev + j()]], Ot = [[a0, va], [a1, va], [a1, vb], [a0, vb]];
      K.copy(pal[(rd() * pal.length) | 0]).multiplyScalar(0.78 + 0.4 * rd()); if (rd() < 0.12) K.lerp(new THREE.Color(0xb07a5a), 0.35); if (rd() < 0.1) K.multiplyScalar(0.7);
      const damp = sstep(V0 + 14, V0, v + h / 2); if (damp > 0) K.multiplyScalar(1 - 0.25 * damp);
      const c = K.clone(), cs2 = K.clone().multiplyScalar(0.8), dI = () => p + (rd() - 0.5) * 0.25, f = map((ua + ub) / 2, v + h / 2, 60);
      const IP = I.map((q) => map(q[0], q[1], dI())), OP = Ot.map((q) => map(q[0], q[1], (rd() - 0.3) * 0.2));
      b.quad(IP[0], IP[1], IP[2], IP[3], { c, r: o.r ?? 0.92, tone: 0.16, split: 0.06, face: f });
      for (let e = 0; e < 4; e++) b.quad(OP[e], OP[(e + 1) % 4], IP[(e + 1) % 4], IP[e], { c: e === 2 ? c : cs2, r: 0.93, tone: 0.12, face: map((ua + ub) / 2 + [0, 40, 0, -40][e], v + h / 2 + [-40, 0, 40, 0][e], 30) });
    }
    v += h; row++;
  }
}
/** is the whole rect wall (all four corners and the middle kept)? is any of it? split(): the kept parts, down to `min` */
const fits = (keep, a0, a1, b0, b1) => keep(a0, b0) && keep(a1, b0) && keep(a1, b1) && keep(a0, b1) && keep((a0 + a1) / 2, (b0 + b1) / 2);
const partly = (keep, a0, a1, b0, b1) => keep(a0, b0) || keep(a1, b0) || keep(a1, b1) || keep(a0, b1) || keep((a0 + a1) / 2, (b0 + b1) / 2);
function split(keep, a0, a1, b0, b1, emit, min = 0.8) {
  if (fits(keep, a0, a1, b0, b1)) return emit(a0, a1, b0, b1);
  if (!partly(keep, a0, a1, b0, b1) && a1 - a0 < 2.1) return;
  if (a1 - a0 <= min && b1 - b0 <= min) { if (keep((a0 + a1) / 2, (b0 + b1) / 2)) emit(a0, a1, b0, b1); return; }
  const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
  split(keep, a0, am, b0, bm, emit, min); split(keep, am, a1, b0, bm, emit, min); split(keep, a0, am, bm, b1, emit, min); split(keep, am, a1, bm, b1, emit, min);
}
/** dark mortar behind a wall (holes in the masonry show this, not the night) */
function backingFit(b, F, U0, U1, V0, V1, keep, cs = 6) {
  for (let u = U0; u < U1 - 0.01; u += cs) for (let v = V0; v < V1 - 0.01; v += cs) split(keep, u, Math.min(U1, u + cs), v, Math.min(V1, v + cs), (a0, a1, b0, b1) => b.quad(F.map(a0, b0, -0.9), F.map(a1, b0, -0.9), F.map(a1, b1, -0.9), F.map(a0, b1, -0.9), { c: 0x2a2020, r: 0.95, tone: 0, face: F.out((a0 + a1) / 2, (b0 + b1) / 2) }), 1);
}
const BRC = BRICKS.map((h) => new THREE.Color(h)), _bk = new THREE.Color();
/** the brick inside one cell: courses on a grid shared by the whole wall (a brick crossing cells keeps its colour), mortar behind */
function brickCell(b, F, ua, ub, va, vb) {
  const ch = 1.9, bl = 4.3, g = 0.16, m = F.map, f = F.out((ua + ub) / 2, (va + vb) / 2);
  b.quad(m(ua, va, -0.8), m(ub, va, -0.8), m(ub, vb, -0.8), m(ua, vb, -0.8), { c: 0x5a4a44, r: 0.95, tone: 0.06, face: f });
  for (let c = Math.floor(va / ch); c * ch < vb; c++) {
    const y0 = Math.max(va, c * ch + g / 2), y1 = Math.min(vb, (c + 1) * ch - g / 2); if (y1 - y0 < 0.1) continue;
    const off = (c & 1) * bl / 2;
    for (let k = Math.floor((ua - off) / bl); k * bl + off < ub; k++) {
      const x0 = Math.max(ua, k * bl + off + g / 2), x1 = Math.min(ub, (k + 1) * bl + off - g / 2); if (x1 - x0 < 0.1) continue;
      const h = hash(k * 1.3 + F.k, c * 0.7), d = -0.62 + 0.18 * h;
      _bk.copy(BRC[Math.floor(h * 7.99) % BRC.length]).multiplyScalar(0.8 + 0.35 * hash(c, k * 2.1));
      b.quad(m(x0, y0, d), m(x1, y0, d), m(x1, y1, d), m(x0, y1, d), { c: _bk.clone(), r: 0.9, tone: 0.1, split: 0.06, face: f });
    }
  }
}

/** an arched opening with a ring of stone voussoirs (room.js arch(), plus an elliptical option: A.rise). Returns nothing. */
function archRing(b, F, Ar, o) {
  const rise = Ar.rise ?? Ar.hw, rd = rng(o.seed || 3), pal = o.pal.map((h) => new THREE.Color(h)), n = o.n || 11, P = [], nj = Math.max(1, Math.round((Ar.vA - Ar.sill) / (o.block || 5)));
  for (let i = 0; i <= nj; i++) P.push([Ar.uc - Ar.hw, Ar.sill + (Ar.vA - Ar.sill) * i / nj, -1, 0]);
  for (let i = 1; i < n; i++) { const a = PI - i / n * PI, cx = Math.cos(a), sy = Math.sin(a), nx = cx / Ar.hw, ny = sy / rise, l = Math.hypot(nx, ny); P.push([Ar.uc + cx * Ar.hw, Ar.vA + sy * rise, nx / l, ny / l]); }
  for (let i = nj; i >= 0; i--) P.push([Ar.uc + Ar.hw, Ar.sill + (Ar.vA - Ar.sill) * i / nj, 1, 0]);
  const pr = o.proud ?? 1, m = F.map, mid = m(Ar.uc, (Ar.sill + Ar.vA) / 2, -o.depth / 2);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], c = P[i + 1], rw = o.ring * (0.85 + 0.35 * rd()), p = pr * (0.7 + 0.6 * rd()), col = pal[(rd() * pal.length) | 0], s = 0.05;
    const ia = [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s], ic = [c[0] + (a[0] - c[0]) * s, c[1] + (a[1] - c[1]) * s];
    const oa = [ia[0] + a[2] * rw, ia[1] + a[3] * rw], oc = [ic[0] + c[2] * rw, ic[1] + c[3] * rw];
    b.quad(m(ia[0], ia[1], p), m(ic[0], ic[1], p), m(oc[0], oc[1], p), m(oa[0], oa[1], p), { c: col, r: 0.9, tone: 0.16, face: F.out(Ar.uc, Ar.vA) });
    b.quad(m(oa[0], oa[1], p), m(oc[0], oc[1], p), m(oc[0], oc[1], -0.6), m(oa[0], oa[1], -0.6), { c: col, r: 0.9, tone: 0.16, face: m(oa[0] + a[2] * 50, oa[1] + a[3] * 50 + 20, 30) });
    if (o.depth > 0) b.quad(m(ia[0], ia[1], p), m(ic[0], ic[1], p), m(ic[0], ic[1], -o.depth), m(ia[0], ia[1], -o.depth), { c: o.reveal ? new THREE.Color(o.reveal) : col, r: 0.9, tone: 0.12, face: mid });
  }
  return P;
}

/** green persiane: one leaf hinged at u = hu (s = +1: it closes towards +u), height v0..v0 + H, wide w, opened by th (0 shut, ~2.9 flat back on the wall) */
function shutter(b, F, hu, s, v0, w, H, th, d0, col) {
  const ct = Math.cos(th), st = Math.sin(th), m = F.map;
  const P = (t, v, n) => m(hu + s * (t * ct - n * st), v, d0 + t * st + n * ct);
  const fc = P(w / 2, v0 + H / 2, 60), C = new THREE.Color(col), Cl = C.clone().multiplyScalar(1.22), Cd = C.clone().multiplyScalar(0.72);
  const Q = (t0, v0_, t1, v1, n0, n1, c, f = fc) => b.quad(P(t0, v0_, n0), P(t1, v0_, n0), P(t1, v1, n1), P(t0, v1, n1), { c, r: 0.7, tone: 0.1, split: 0.05, face: f });
  const fw = 0.8, rail = 1.2;
  Q(0, v0, fw, v0 + H, 0.3, 0.3, C); Q(w - fw, v0, w, v0 + H, 0.3, 0.3, C);             // stiles
  Q(fw, v0, w - fw, v0 + rail, 0.3, 0.3, C); Q(fw, v0 + H - rail, w - fw, v0 + H, 0.3, 0.3, C); Q(fw, v0 + H * 0.46, w - fw, v0 + H * 0.46 + rail * 0.8, 0.3, 0.3, C);
  for (const t of [0, w]) b.quad(P(t, v0, 0.3), P(t, v0 + H, 0.3), P(t, v0 + H, -0.3), P(t, v0, -0.3), { c: Cd, r: 0.7, tone: 0.08, face: P(t + (t ? 30 : -30), v0 + H / 2, 0) });
  for (let v = v0 + rail; v < v0 + H - rail - 0.4; v += 1.05) { if (Math.abs(v - (v0 + H * 0.46)) < 0.9) continue; Q(fw, v, w - fw, v + 0.82, -0.12, 0.34, v % 2.1 < 1.05 ? C : Cl); }
  b.quad(P(fw, v0, -0.25), P(w - fw, v0, -0.25), P(w - fw, v0 + H, -0.25), P(fw, v0 + H, -0.25), { c: 0x0e0c10, r: 0.9, tone: 0, face: fc });       // dark behind the slats
}

/** a terracotta pot with a geranium (or a green bush), at world p */
function potPlant(b, f, p, s, rd, kind = 'red') {
  b.add(GEO.lathe([[0, 0], [1.15, 0], [1.5, 2.1], [1.7, 2.2], [1.7, 2.6]], 7), { pos: p, scale: s, c: 0xb05a34, c2: 0xc8724a, r: 0.85, tone: 0.16 });
  const top = [p[0], p[1] + 2.4 * s, p[2]];
  for (let i = 0; i < 9; i++) leaf(f, [top[0] + (rd() - 0.5) * 2 * s, top[1] + rd() * 1.2 * s, top[2] + (rd() - 0.5) * 2 * s], rd() * TAU, -0.3 + rd() * 1.1, (1.5 + rd()) * s, rd() < 0.5 ? 0x3f7a2a : 0x2f6a26, 0.5, 0.04);
  if (kind === 'green') { for (let i = 0; i < 7; i++) leaf(f, [top[0] + (rd() - 0.5) * 2.4 * s, top[1] + (1 + rd() * 2.5) * s, top[2] + (rd() - 0.5) * 2.4 * s], rd() * TAU, 0.3 + rd() * 1.2, (1.8 + rd() * 1.4) * s, 0x4f8f2f, 0.45, 0.05); return; }
  const pal = FLOWER[kind] || FLOWER.red;
  for (let k = 0; k < 4; k++) {
    const cx = top[0] + (rd() - 0.5) * 2.4 * s, cy = top[1] + (1.4 + rd() * 1.6) * s, cz = top[2] + (rd() - 0.5) * 2.4 * s;
    for (let i = 0; i < 7; i++) { f.push([cx + (rd() - 0.5) * 1.1 * s, cy + (rd() - 0.5) * 0.9 * s, cz + (rd() - 0.5) * 1.1 * s], [rd() * 6, rd() * 6, rd() * 6], (0.5 + 0.3 * rd()) * s); f.quad([0, 0, 0], [0.9, 0.2, 0.4], [0.4, 0.2, 1.2], [-0.5, 0.3, 0.6], { c: pal[(rd() * pal.length) | 0], e: 0.22 + 0.2 * rd(), r: 0.6, tone: 0.2, split: 0.1 }); f.pop(); }
  }
}

// ================================================================================================ the sky (painted once: at infinity, it rides with the lens)
function skyTex() {
  const W = 4096, H = 1024, TH = 105, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rd = rng(77);
  const yOf = (e) => (90 - e) / TH * H, xOf = (deg) => ((deg % 360) + 360) % 360 / 360 * W;      // deg: azimuth phi (the sphere's: 90 = +z, the alley's end; screen-right = lower phi)
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#03061a'); g.addColorStop(yOf(55) / H, '#081446'); g.addColorStop(yOf(28) / H, '#102470'); g.addColorStop(yOf(10) / H, '#1c3184'); g.addColorStop(yOf(1) / H, '#3a2f78'); g.addColorStop(1, '#140f2c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const poly = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  // faceted sky: big translucent shards (the look's painted manner)
  for (let i = 0; i < 160; i++) { const px = rd() * W, py = rd() * yOf(8), s = 80 + rd() * 220; poly([[px, py], [px + s, py + (rd() - 0.5) * s * 0.5], [px + (rd() - 0.5) * s, py + s * 0.4]], `rgba(${40 + rd() * 50},${70 + rd() * 70},255,0.045)`); }
  // stars
  for (let i = 0; i < 2600; i++) { const px = rd() * W, py = rd() * yOf(12), s = rd() < 0.06 ? 2.6 : rd() < 0.3 ? 1.6 : 1.1; x.fillStyle = `rgba(${200 + rd() * 55},${215 + rd() * 40},255,${0.25 + rd() * 0.75 * (1 - py / H)})`; x.fillRect(px, py, s, s); }
  // the moon: high over the end of the alley, a little to the right
  const mphi = 95, me = 50, mx = xOf(mphi), my = yOf(me), mr = 12, sx = 1 / Math.cos(me * PI / 180);
  const halo = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 12); halo.addColorStop(0, 'rgba(190,215,255,0.65)'); halo.addColorStop(0.12, 'rgba(120,160,255,0.3)'); halo.addColorStop(0.45, 'rgba(70,110,240,0.08)'); halo.addColorStop(1, 'rgba(40,80,220,0)');
  x.save(); x.translate(mx, my); x.scale(sx, 1); x.translate(-mx, -my); x.fillStyle = halo; x.fillRect(mx - mr * 13, my - mr * 13, mr * 26, mr * 26);
  for (let i = 0; i < 16; i++) { const a0 = i / 16 * TAU, a1 = (i + 1) / 16 * TAU; poly([[mx, my], [mx + Math.cos(a0) * mr, my + Math.sin(a0) * mr], [mx + Math.cos(a1) * mr, my + Math.sin(a1) * mr]], `rgb(${226 + rd() * 26},${234 + rd() * 20},255)`); }
  for (const [dx, dy, r] of [[-9, -7, 7], [8, 5, 9], [-3, 12, 5], [12, -11, 4.5], [-14, 7, 4], [2, -2, 3]]) { x.fillStyle = 'rgba(160,184,230,0.45)'; x.beginPath(); x.arc(mx + dx, my + dy, r, 0, TAU); x.fill(); }
  x.restore();
  // clouds lit by the moon: soft banks with bright edges
  const cloud = (cx, cy, w, h, k) => { for (let i = 0; i < 14; i++) { const px = cx + (rd() - 0.5) * w, py = cy + (rd() - 0.5) * h, r = h * (0.35 + rd() * 0.5); const gg = x.createRadialGradient(px, py - r * 0.3, r * 0.1, px, py, r); gg.addColorStop(0, `rgba(150,170,230,${0.22 * k})`); gg.addColorStop(0.6, `rgba(70,90,170,${0.12 * k})`); gg.addColorStop(1, 'rgba(30,40,110,0)'); x.fillStyle = gg; x.fillRect(px - r, py - r, r * 2, r * 2); } };
  cloud(xOf(64), yOf(46), 260, 50, 1); cloud(xOf(98), yOf(52), 330, 46, 0.8); cloud(xOf(72), yOf(33), 380, 40, 0.6); cloud(xOf(118), yOf(40), 300, 50, 0.7); cloud(xOf(250), yOf(45), 600, 60, 0.6); cloud(xOf(330), yOf(30), 500, 50, 0.5);
  // the hill: rising behind the end of the alley, the town climbing it, the castle on top (lit gold from below)
  const hill = (phi) => { const d = ((phi - 86 + 540) % 360) - 180; return 4 + 32 * Math.exp(-((d / 21) ** 2)) + 4 * Math.exp(-(((d + 36) / 16) ** 2)); };
  { const pts = [[0, H]]; for (let i = 0; i <= 720; i++) { const phi = i / 2; pts.push([xOf(phi), yOf(hill(phi) + 0.5 * Math.sin(phi * 0.9))]); } pts.push([W, H]); poly(pts, '#0b0f34'); }
  const WALLS = ['#2a2b66', '#33367a', '#252658', '#3c3676', '#2e3270', '#46387a'], ROOFS = ['#3a2852', '#4a2e5c', '#2c2248'];
  const lights = [];
  for (let row = 0; row < 120; row++) {
    const phi = 30 + rd() * 115, top = hill(phi) - 1.2, e = top - Math.pow(rd(), 1.6) * (top + 1); if (e < -1) continue;
    const px = xOf(phi), py = yOf(e), w = (8 + rd() * 12) * (1 + e / 60), h = 6 + rd() * 10;
    poly([[px, py], [px + w, py], [px + w, py - h], [px, py - h]], WALLS[(rd() * WALLS.length) | 0]);
    poly([[px - 1.5, py - h], [px + w + 1.5, py - h], [px + w * 0.5, py - h - 3 - rd() * 3]], ROOFS[(rd() * ROOFS.length) | 0]);
    for (let k = 0; k < 3; k++) if (rd() < 0.75) lights.push([px + 1.5 + rd() * (w - 4), py - 2 - rd() * (h - 4)]);
  }
  for (let i = 0; i < 520; i++) { const phi = 20 + rd() * 140, e = rd() * (hill(phi) - 1.5); lights.push([xOf(phi) + rd() * 4, yOf(e)]); }
  for (const [lx, ly] of lights) { x.fillStyle = 'rgba(255,150,60,0.22)'; x.fillRect(lx - 2.2, ly - 2.2, 7, 7.5); x.fillStyle = ['#ffd070', '#ffb040', '#ffe6a0', '#ff9a3a'][(rd() * 4) | 0]; x.fillRect(lx, ly, 2.4 + rd() * 1.2, 2.6 + rd() * 1.4); }
  // the castle: curtain walls with crenels and towers on the crest, gold in the floodlights
  { const cphi = 88, ce = hill(cphi), cx = xOf(cphi), cy = yOf(ce - 0.4), k = W / 360 / Math.cos(ce * PI / 180) * 0.62;     // k: canvas px per degree (widened for the sphere's stretch)
    const glow = x.createRadialGradient(cx, cy - 18, 6, cx, cy - 18, 150); glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(0.4, 'rgba(255,150,70,0.18)'); glow.addColorStop(1, 'rgba(255,130,60,0)'); x.fillStyle = glow; x.fillRect(cx - 160, cy - 170, 320, 260);
    const wallF = (x0, x1, h, col) => { poly([[cx + x0 * k, cy], [cx + x1 * k, cy], [cx + x1 * k, cy - h], [cx + x0 * k, cy - h]], col); for (let u = x0; u < x1 - 0.2; u += 0.5) poly([[cx + u * k, cy - h], [cx + (u + 0.25) * k, cy - h], [cx + (u + 0.25) * k, cy - h - 4], [cx + u * k, cy - h - 4]], col); };
    wallF(-7.5, 7, 13, '#c88a52'); wallF(-6, 5.5, 19, '#dca062'); wallF(-3, 3, 26, '#e8b474');
    for (const [u, w, h] of [[-7.8, 1.4, 26], [6.6, 1.5, 24], [-1, 2.2, 40], [3.2, 1.2, 33], [-4.6, 1.2, 31]]) wallF(u, u + w, h, '#f0c080');
    { const sh2 = x.createLinearGradient(0, cy - 44, 0, cy); sh2.addColorStop(0, 'rgba(40,30,90,0.45)'); sh2.addColorStop(1, 'rgba(40,30,90,0)'); x.fillStyle = sh2; x.fillRect(cx - 9 * k, cy - 48, 18 * k, 48); }
    for (const [u, w, h] of [[-7.8, 0.6, 30], [-1, 0.9, 46], [3.2, 0.5, 38]]) poly([[cx + u * k, cy], [cx + (u + w) * k, cy], [cx + (u + w) * k, cy - h], [cx + u * k, cy - h]], 'rgba(150,70,40,0.45)');      // their shaded sides
    for (let i = 0; i < 40; i++) { x.fillStyle = rd() < 0.3 ? '#ffe4a0' : '#5a2a18'; x.fillRect(cx + (-6 + rd() * 12) * k, cy - 5 - rd() * 30, 1.6, 2.6); }
    const base = x.createLinearGradient(0, cy - 10, 0, cy + 30); base.addColorStop(0, 'rgba(255,170,80,0.5)'); base.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = base; x.fillRect(cx - 10 * k, cy - 10, 20 * k, 40);
  }
  // low roofs far off in every other direction (behind the lens, the sides)
  for (let i = 0; i < 260; i++) { const phi = rd() * 360, d = ((phi - 86 + 540) % 360) - 180; if (Math.abs(d) < 60) continue; const px = xOf(phi), py = yOf(0.5 + rd() * 3), w = 10 + rd() * 26, h = 6 + rd() * 18; poly([[px, py + 30], [px + w, py + 30], [px + w, py - h], [px, py - h]], '#0e1038'); if (rd() < 0.5) { x.fillStyle = '#ffb050'; x.fillRect(px + rd() * w, py - rd() * h, 2.4, 2.8); } }
  const gl = x.createLinearGradient(0, yOf(14), 0, yOf(-2)); gl.addColorStop(0, 'rgba(255,140,80,0)'); gl.addColorStop(1, 'rgba(255,130,80,0.16)'); x.fillStyle = gl; x.fillRect(0, yOf(14), W, yOf(-2) - yOf(14));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** canvas pictures: the street sign, the builder's tarp (the bay at night with the volcano), the trattoria's painted sign */
function signTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d');
  x.fillStyle = '#f2ece0'; x.fillRect(0, 0, 512, 320); x.strokeStyle = '#1e3c8a'; x.lineWidth = 14; x.strokeRect(14, 14, 484, 292); x.lineWidth = 3; x.strokeRect(34, 34, 444, 252);
  for (const [cx, cy] of [[60, 60], [452, 60], [60, 260], [452, 260]]) { x.fillStyle = '#f0c020'; x.beginPath(); x.ellipse(cx, cy, 15, 11, 0.5, 0, TAU); x.fill(); x.fillStyle = '#3a7a2a'; x.beginPath(); x.ellipse(cx + 12, cy - 10, 9, 5, -0.6, 0, TAU); x.fill(); }
  x.fillStyle = '#1a2e74'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 86px Georgia, "Times New Roman", serif'; x.fillText('VICO', 256, 118); x.font = 'bold 64px Georgia, "Times New Roman", serif'; x.fillText('DEL FORNO', 256, 208);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(90,70,50,${Math.random() * 0.06})`; x.fillRect(Math.random() * 512, Math.random() * 320, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function tarpTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d'), rd = rng(5);
  const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#1a2a6a'); g.addColorStop(0.55, '#5a5a9a'); g.addColorStop(0.62, '#c88a7a'); g.addColorStop(1, '#2a2a4a'); x.fillStyle = g; x.fillRect(0, 0, 512, 384);
  x.fillStyle = '#3a3460'; x.beginPath(); x.moveTo(40, 236); x.lineTo(210, 96); x.lineTo(250, 104); x.lineTo(300, 92); x.lineTo(470, 236); x.closePath(); x.fill();
  x.fillStyle = '#4a4070'; x.beginPath(); x.moveTo(210, 96); x.lineTo(250, 104); x.lineTo(300, 92); x.lineTo(330, 140); x.lineTo(190, 140); x.closePath(); x.fill();
  x.fillStyle = '#26264a'; x.fillRect(0, 236, 512, 148);
  for (let i = 0; i < 500; i++) { x.fillStyle = ['#ffd070', '#ffb040', '#ffe6a0'][(rd() * 3) | 0]; x.fillRect(rd() * 512, 236 + rd() * 70, 2, 2); }
  x.fillStyle = 'rgba(255,200,120,0.25)'; x.fillRect(0, 300, 512, 6);
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 30px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('EDILIZIA  ESPOSITO', 256, 352);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ================================================================================================ the set
/**
 * buildAlleySet(game): the alley. game: { scene, app }. Returns { root, update(dt, cam), reset(), enter(), leave(), anchors, mood, stats }.
 * Everything is built in the set's own units and moved to ALLEY.O at the end.
 */
export function buildAlleySet(game) {
  const app = game.app, scene = game.scene, M = NIGHT, rd = rng(4242), [OX, OY, OZ] = A.O;
  const awning=new FB(510);
  const sh = new FB(501), fl = new FB(502), sm = new FB(503), ds = new FB(504), fo = new FB(505), far = new FB(506), cb = new FB(507);     // shell (walls), wet floor, small solid dressing, double-sided (shutters, cloth, awning), foliage, the far rows
  for (const b of [sh, sm, far, cb]) b.dent = M.dent;
  const bake = [], wet = [], practicals = [], glows = [], signs = [], tarps = [];
  const warm = lin(0xffa456), lampC = lin(0xffb466), winC = lin(0xffa04a), deep = lin(0xff8a3a);
  const W = (p) => [p[0] + OX, p[1] + OY, p[2] + OZ];
  const glow = (p, s, c, k) => glows.push([p, s, c, k]);
  const wetL = (p, r, c, k) => wet.push({ p: W(p), r, c: c.map((v) => v * k) });

  // ------------------------------------------------------------------ the houses: fronts on the alley
  const Lw = (k) => wall('L', k), Rw = (k) => wall('R', k);
  const lit = []; // lit windows: [F, uc, v0, W, H]
  /** a window: stone surround, reveal, glass (lit or dark) or an open lit room, persiane, a sill (plain / on corbels) with pots, or a balcony */
  const windowAt = (F, w) => {
    const { uc, v0 } = w, Wd = w.W || 11, Ht = w.H || 19, m = F.map, b = sh, rr = rng(w.seed || (uc * 7 + v0) | 0);
    const fb = 1.7, sur = w.sur ?? TRAV[(rr() * 3) | 0], u0 = uc - Wd / 2, u1 = uc + Wd / 2;
    // surround (proud), its edges
    for (const [a0, b0, a1, b1] of [[u0 - fb, v0, u0, v0 + Ht], [u1, v0, u1 + fb, v0 + Ht], [u0 - fb, v0 + Ht, u1 + fb, v0 + Ht + fb + 0.4]]) F.q(b, a0, b0, a1, b1, 0.65, { c: sur, r: 0.88, tone: 0.1 });
    for (const [ua, va, ub, vb, fu, fv] of [[u0 - fb, v0, u0 - fb, v0 + Ht + fb + 0.4, -1, 0], [u1 + fb, v0 + Ht + fb + 0.4, u1 + fb, v0, 1, 0], [u0 - fb, v0 + Ht + fb + 0.4, u1 + fb, v0 + Ht + fb + 0.4, 0, 1]]) b.quad(m(ua, va, 0.65), m(ub, vb, 0.65), m(ub, vb, -0.1), m(ua, va, -0.1), { c: new THREE.Color(sur).multiplyScalar(0.8), r: 0.9, tone: 0.06, face: m((ua + ub) / 2 + fu * 30, (va + vb) / 2 + fv * 30, 5) });
    // reveal
    const rv = 3.2, rc = 0x6a5a50, mid = m(uc, v0 + Ht / 2, -rv - 5);
    b.quad(m(u0, v0, 0), m(u0, v0 + Ht, 0), m(u0, v0 + Ht, -rv), m(u0, v0, -rv), { c: rc, r: 0.95, tone: 0.06, face: mid }); b.quad(m(u1, v0, 0), m(u1, v0 + Ht, 0), m(u1, v0 + Ht, -rv), m(u1, v0, -rv), { c: rc, r: 0.95, tone: 0.06, face: mid });
    b.quad(m(u0, v0 + Ht, 0), m(u1, v0 + Ht, 0), m(u1, v0 + Ht, -rv), m(u0, v0 + Ht, -rv), { c: 0x4a3e3a, r: 0.95, tone: 0.06, face: mid });
    // what is in the opening
    const kind = w.kind || 'dark', fr = 0x3a2a20, fcol = kind === 'room' ? 0x4a3020 : 0x30241c;
    if (kind === 'room') {               // the open window of a lit kitchen: the room behind, two pendant lamps, copper pans on the wall
      const D = 16, bk = (a, c, d2, e2, col, o = {}) => b.quad(a, c, d2, e2, { c: col, r: 0.9, tone: 0.1, face: m(uc, v0 + Ht / 2, 5), ...o });
      bk(m(u0, v0, -D), m(u1, v0, -D), m(u1, v0 + Ht + 4, -D), m(u0, v0 + Ht + 4, -D), 0xd89a62, { e: 0.55 });
      bk(m(u0, v0, -rv), m(u0, v0 + Ht, -rv), m(u0, v0 + Ht, -D), m(u0, v0, -D), 0xc0804e, { e: 0.4 }); bk(m(u1, v0, -rv), m(u1, v0, -D), m(u1, v0 + Ht, -D), m(u1, v0 + Ht, -rv), 0xc0804e, { e: 0.4 });
      bk(m(u0, v0 + Ht, -rv), m(u0, v0 + Ht, -D), m(u1, v0 + Ht, -D), m(u1, v0 + Ht, -rv), 0x8a5a3a, { e: 0.25 }); bk(m(u0, v0, -rv), m(u1, v0, -rv), m(u1, v0, -D), m(u0, v0, -D), 0x6a4a34, { e: 0.2 });
      for (const [du, dv] of [[-2.4, 13], [2.6, 11]]) { sm.add(GEO.cyl(0.08, 0.08, Ht - dv + 2, 3), { pos: m(uc + du, v0 + (Ht + dv) / 2 + 1, -9), c: 0x1a1414 }); sm.add(GEO.lathe([[0.2, 1.4], [0.6, 1.0], [1.5, 0]], 7), { pos: m(uc + du, v0 + dv - 1, -9), c: 0x8a4a24, m: 0.9, r: 0.35, tone: 0.2 }); sm.add(GEO.ico(0.5, 0), { pos: m(uc + du, v0 + dv - 1.1, -9), c: 0xffe0a0, e: 12 }); glow(m(uc + du, v0 + dv - 1.2, -9), 6, lin(0xffc070), 0.5); bake.push({ p: m(uc + du, v0 + dv - 2, -9), c: lampC, k: 1.0, rad: 7 }); }
      for (const [du, dv, r] of [[-3.6, 6, 1.6], [0.3, 4.5, 1.9], [3.8, 6.5, 1.4]]) sm.add(GEO.cyl(r, r * 0.8, 0.5, 10), { pos: m(uc + du, v0 + dv, -D + 0.5), rot: [PI / 2, F.yaw, 0], ...COPPERP, e: 0.25 });
      // the casements, swung in
      for (const s of [-1, 1]) { const hu = s < 0 ? u0 + 0.3 : u1 - 0.3, a = 1.15; for (const [t0, t1] of [[0, 0.6], [Wd / 2 - 0.6, Wd / 2]]) { const P = (t, v) => m(hu - s * t * Math.cos(a), v, -rv + 0.2 - t * Math.sin(a)); b.quad(P(t0, v0 + 0.2), P(t1, v0 + 0.2), P(t1, v0 + Ht - 0.2), P(t0, v0 + Ht - 0.2), { c: fcol, r: 0.7, tone: 0.1, face: m(uc, v0 + Ht / 2, 10) }); } }
      lit.push([F, uc, v0, Wd, Ht, 1.6]);
    } else {
      const glass = kind === 'lit' ? { c: 0xffb45a, e: 1.25, r: 0.3, tone: 0.18 } : { c: 0x1e2236, m: 0.4, r: 0.12, tone: 0.14 };
      if (kind === 'lit') { const gk = { ...glass, c: 0xffd08a, e: 1.6 }; F.q(b, u0, v0 + Ht * 0.45, u1, v0 + Ht, -rv, gk); F.q(b, u0, v0, u1, v0 + Ht * 0.45, -rv, glass); lit.push([F, uc, v0, Wd, Ht, 1]); }
      else F.q(b, u0, v0, u1, v0 + Ht, -rv, glass);
      for (const du of [-Wd / 2 + 0.5, 0, Wd / 2 - 0.5]) F.box(sm, uc + du, v0 + Ht / 2, -rv + 0.5, du ? 1 : 0.8, Ht, 0.7, { c: fr, r: 0.7, tone: 0.1 }, 0.1);
      for (const dv of [0.5, Ht * 0.45, Ht - 0.5]) F.box(sm, uc, v0 + dv, -rv + 0.5, Wd, 0.7, 0.7, { c: fr, r: 0.7, tone: 0.1 }, 0.1);
    }
    // persiane
    if (w.shut) {
      const col = w.green ?? GREENS[(rr() * GREENS.length) | 0], th = w.shut === 'closed' ? 0.02 : w.shut === 'half' ? 1.75 + 0.3 * rr() : 2.75 + 0.25 * rr();
      for (const s of [1, -1]) shutter(ds, F, s > 0 ? u0 - 0.2 : u1 + 0.2, s, v0, Wd / 2 + 0.15, Ht, w.shut === 'closed' ? 0.02 : th * (s > 0 ? 1 : 0.97), w.shut === 'closed' ? -0.3 : 0.4, col);
    }
    // sill / balcony
    if (w.bal) {
      const bw = Wd + 12, bd = 9, bv = v0 - 1;
      F.box(sh, uc, bv - 0.9, bd / 2, bw, 1.8, bd, { c: TRAV[1], r: 0.85, tone: 0.12, jit: 0.1 });
      for (const du of [-bw / 2 + 2.5, bw / 2 - 2.5]) F.box(sh, uc + du, bv - 3.4, 2.6, 2, 3.4, 5, { c: TRAV[0], r: 0.88, tone: 0.12 });
      // the iron railing: verticals, a top and bottom rail, scrolls at the corners; returns to the wall
      const rh = 13, ir = { ...IRON, c: 0x26222a }, edge = bd - 0.6;
      for (let du = -bw / 2 + 0.6; du <= bw / 2 - 0.5; du += 1.6) F.box(sm, uc + du, bv + rh / 2, edge, 0.28, rh, 0.28, ir, 0.06);
      F.box(sm, uc, bv + rh, edge, bw, 0.6, 0.7, ir, 0.1); F.box(sm, uc, bv + 1.2, edge, bw, 0.4, 0.4, ir, 0.06); F.box(sm, uc, bv + rh - 2.4, edge, bw, 0.3, 0.3, ir, 0.06);
      for (const s of [-1, 1]) { F.box(sm, uc + s * (bw / 2 - 0.4), bv + rh, edge / 2, 0.6, 0.6, edge, ir, 0.1); for (let dd = 1.4; dd < edge; dd += 1.6) F.box(sm, uc + s * (bw / 2 - 0.4), bv + rh / 2, dd, 0.28, rh, 0.28, ir, 0.06); }
      for (let i = 0; i < 4; i++) sm.add(GEO.torus(1.1, 0.14, 3, 8), { pos: m(uc - bw / 2 + 3 + i * (bw - 6) / 3, bv + rh - 4.6, edge), rot: [0, F.yaw, 0], ...ir });
      const np = w.pots ?? 3;
      for (let i = 0; i < np; i++) potPlant(sm, fo, m(uc - bw / 2 + 3 + (i + 0.5) * (bw - 6) / np, bv, 3 + rr() * 3), 1.1 + rr() * 0.3, rr, ['red', 'green', 'pink', 'red'][(rr() * 4) | 0]);
      if (rr() < 0.5) vineW(F, uc + (rr() - 0.5) * bw * 0.6, bv - 1, edge + 0.4, 22, bw * 0.3, 10, 0.6, rr);
    } else if (w.sill !== false) {
      const big = w.sill === 'corbel', sw = Wd + (big ? 8 : 4.6), sd = big ? 6.6 : 3.4, st = big ? 2.2 : 1.4;
      F.box(sh, uc, v0 - st / 2, sd / 2 - 0.4, sw, st, sd, { c: TRAV[(rr() * 3) | 0], r: 0.86, tone: 0.12, jit: 0.08 });
      if (big) for (const du of [-sw / 2 + 2, sw / 2 - 2]) { F.box(sh, uc + du, v0 - st - 2.2, 2.4, 2.4, 4.4, 4.8, { c: TRAV[2], r: 0.88, tone: 0.14 }); F.box(sh, uc + du, v0 - st - 5.2, 1.2, 2.4, 1.6, 2.4, { c: TRAV[1], r: 0.88, tone: 0.14 }); }
      if (w.pots) for (let i = 0; i < w.pots; i++) potPlant(sm, fo, m(uc - sw / 2 + 2.5 + (i + 0.5) * (sw - 5) / w.pots, v0, sd * 0.5), big ? 1.25 : 0.9, rr, i % 2 ? 'green' : 'red');
    }
  };
  /** a house front: plaster (or old stone low down), windows on a grid of storeys, a cornice; o: { pal, brick, pale, seed, G, st, n, cols, wins(i, j) -> spec | null, stone, plinth } */
  const front = (F, U0, U1, H, o) => {
    const G = o.G ?? 46, st = o.st ?? 44, ops = [], specs = [];
    const cols = o.cols || (() => { const n = Math.max(1, Math.round((U1 - U0) / 30)); return Array.from({ length: n }, (_, i) => U0 + (i + 0.5) * (U1 - U0) / n); })();
    for (let j = 0; ; j++) {
      const base = G + j * st; if (base + 30 > H) break;
      cols.forEach((uc, i) => { const sp = o.wins ? o.wins(i, j, uc, base) : {}; if (sp === null) return; const w = { uc, v0: base + 11, kind: rd() < 0.42 ? 'lit' : 'dark', shut: rd() < 0.75 ? (rd() < 0.6 ? 'open' : rd() < 0.5 ? 'half' : 'closed') : null, sill: true, pots: rd() < 0.45 ? 2 : 0, ...sp }; specs.push(w); ops.push({ uc: w.uc, hw: (w.W || 11) / 2 + 1.7, sill: w.v0 - 0.2, vA: w.v0 + (w.H || 19) + 2.2, rect: true }); });
    }
    for (const d of o.doors || []) ops.push(d);
    const inOp = (u, v, m2 = 0) => ops.some((p) => Math.abs(u - p.uc) < p.hw + m2 && v > p.sill - m2 && (p.rect ? v < p.vA + m2 : (v < p.vA || (u - p.uc) ** 2 + (v - p.vA) ** 2 < (p.hw + m2) ** 2)));
    const keep = (u, v) => !inOp(u, v, -0.9);
    const sb = o.stone ?? 0;
    if (sb > 0) { rubble(sh, F.map, U0, U1, 0, sb, { keep: (u, v) => !inOp(u, v, 0.4), rowH: 3.9, minW: 3.6, maxW: 8, pal: RUBBLE, seed: o.seed + 3 }); backingFit(sh, F, U0, U1, 0, sb, keep); }
    const streaks = specs.map((w) => ({ u: w.uc, w: (w.W || 11) / 2 + 1, v: w.v0 - 2, len: 22 }));
    plaster(sh, F, U0, U1, sb, H, { pal: o.pal, keep, brick: o.brick, pale: o.pale, seed: o.seed, streaks, cell: o.cell });
    if (o.plinth) { F.box(sh, (U0 + U1) / 2, 3, 0.5, U1 - U0, 6, 1.2, { c: 0x6a5e56, r: 0.9, tone: 0.1, jit: 0.1 }); }
    // string course over the ground floor, the cornice at the eave
    if (!sb) F.box(sh, (U0 + U1) / 2, G - 1.2, 0.6, U1 - U0, 1.6, 1.4, { c: o.course ?? 0xd8c8a8, r: 0.88, tone: 0.1 });
    if (o.cornice !== false) { F.box(sh, (U0 + U1) / 2, H - 2.6, 0.8, U1 - U0, 2.2, 1.8, { c: 0xd0bc9c, r: 0.88, tone: 0.1 }); F.box(sh, (U0 + U1) / 2, H - 0.8, 1.7, U1 - U0 + 1, 1.8, 3.6, { c: 0xc8b494, r: 0.88, tone: 0.1 }); }
    for (const w of specs) windowAt(F, w);
    return { specs, inOp };
  };
  /** a pitched roof of coppi behind an eave: the eave along the front at height H (out ov), the slope rising away to the ridge (run in, rise up) */
  const tileRoof = (F, U0, U1, H, run, rise, ov = 6, seed = 1) => {
    const r2 = rng(seed), slope = rise / run, cw = 2.7, rowL = 4.6, m = F.map, yAt = (d) => H + 1.2 + (-d) * slope;      // d: out of the wall (negative = in over the house)
    const dTop = -run, dBot = ov, nrow = Math.ceil((dBot - dTop) / rowL);
    const tc = (k) => new THREE.Color([0x9a4a30, 0x8a3f2a, 0xa8583a, 0x7c3a28, 0xb4643e][k % 5]).multiplyScalar(0.8 + 0.35 * r2());
    for (let r = 0; r < nrow; r++) {
      const da = dBot - r * rowL, db = Math.max(dTop, da - rowL);
      far.quad(m(U0, yAt(da), da), m(U1, yAt(da), da), m(U1, yAt(db), db), m(U0, yAt(db), db), { c: 0x4a2a22, r: 0.8, tone: 0.06, face: m((U0 + U1) / 2, H + 300, 0) });
      for (let u = U0 + (r & 1) * 0.3; u < U1 - cw * 0.5; u += cw) {
        const c = tc((u * 7 + r * 3) | 0), up = [0, 1, 0], ua = u, ub = Math.min(U1, u + cw * 0.92), um = (ua + ub) / 2, h = 0.85, lift = 0.35;
        const A1 = m(ua, yAt(da) + lift, da), B1 = m(um, yAt(da) + lift + h, da), C1 = m(ub, yAt(da) + lift, da), A2 = m(ua + 0.15, yAt(db), db), B2 = m(um, yAt(db) + h * 0.8, db), C2 = m(ub - 0.15, yAt(db), db);
        far.quad(A1, B1, B2, A2, { c, r: 0.7, tone: 0.14, face: m(ua - 40, yAt(da) + 60, (da + db) / 2) }); far.quad(B1, C1, C2, B2, { c: c.clone().multiplyScalar(0.82), r: 0.7, tone: 0.14, face: m(ub + 40, yAt(da) + 60, (da + db) / 2) });
        if (r === 0) far.tri(A1, C1, B1, { c: 0x2a1410, r: 0.9, face: F.out(um, H) });
        void up;
      }
    }
    // the gutter and the fascia under the eave, the ridge tiles, the gables
    F.box(sm, (U0 + U1) / 2, yAt(ov) - 0.4, ov + 0.7, U1 - U0, 1.3, 1.4, GALV, 0.3);
    F.box(sh, (U0 + U1) / 2, H - 0.2, ov / 2, U1 - U0, 1.6, ov, { c: 0x3a2a24, r: 0.9, tone: 0.1 });
    far.add(GEO.cyl(1.1, 1.1, U1 - U0, 6), { pos: m((U0 + U1) / 2, yAt(dTop) + 0.6, dTop), rot: F.side === 'L' || F.side === 'R' ? [PI / 2, 0, 0] : [0, 0, PI / 2], c: 0x8a3f2a, r: 0.75, tone: 0.16 });
    for (const u of [U0, U1]) far.tri(m(u, H, 0.1), m(u, yAt(dTop), dTop), m(u, H, dTop), { c: 0x9a8070, r: 0.95, tone: 0.08, face: m(u + (u === U0 ? -50 : 50), H, dTop / 2) });
    return { yAt };
  };
  /** a flat roof terrace: tiles, a parapet with a coping round the given edges ('front' along the façade, or explicit world segments) */
  const terrace = (x0, x1, z0, z1, y, edges, rdT) => {
    tiles(far, x0, x1, z0, z1, y, 6.2, rdT, new THREE.Color(0.85, 0.75, 0.7), () => false, null, { pal: [0xa86a4a, 0x9a5e44, 0xb47a58, 0x8e5640, 0xa0705a], vary: 0.14 });
    for (const [ax, az, bx, bz, h] of edges) {
      const len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, yaw = Math.atan2(bx - ax, bz - az);
      sh.add(GEO.box(2.4, h, len), { pos: [cx, y + h / 2, cz], rot: [0, yaw, 0], c: 0xc8a08a, r: 0.92, tone: 0.1 });
      sm.add(GEO.cbox(3.4, 0.9, len + 1, 0.2), { pos: [cx, y + h + 0.45, cz], rot: [0, yaw, 0], c: TRAV[1], r: 0.86, tone: 0.12, jit: 0.06 });
    }
  };
  /** an end wall / side wall of a house (plain plaster, a few small windows) */
  const sideWall = (F, U0, U1, H, pal, seed, wins = []) => { const r = front(F, U0, U1, H, { pal, brick: 0.74, pale: 0.76, seed, cols: wins, cornice: false, wins: () => ({ shut: 'closed', sill: true, pots: 0, kind: 'dark' }), G: 60, st: 50, cell: 6 }); return r; };
  /** a chimney: a plastered stack with a little tiled hood */
  const chimney = (x, y, z, h = 14, smoke = false) => {
    far.add(GEO.cbox(4.4, h, 4.4, 0.2), { pos: [x, y + h / 2, z], c: [0xc89a7a, 0xb88a6a, 0xd0a888][(rd() * 3) | 0], r: 0.95, tone: 0.12, jit: 0.15 });
    far.add(GEO.cbox(5.6, 0.8, 5.6, 0.2), { pos: [x, y + h + 0.4, z], c: 0x8a7a6a, r: 0.9, tone: 0.1 });
    for (const s of [-1, 1]) far.add(GEO.box(0.7, 2.6, 0.7), { pos: [x + s * 2.2, y + h + 2.1, z + s * 2.2], c: 0x7a6a5a, tone: 0.1 });
    far.add(GEO.cone(4.4, 2.6, 4), { pos: [x, y + h + 4.6, z], rot: [0, PI / 4, 0], c: 0x8a3f2a, r: 0.8, tone: 0.14 });
    if (smoke) smokes.push([x, y + h + 5, z]);
  };
  const smokes = [];
  const aerial = (x, y, z, h = 16) => { far.add(GEO.cyl(0.18, 0.22, h, 4), { pos: [x, y + h / 2, z], ...GALV }); for (let i = 0; i < 4; i++) { const w = 8 - i * 1.5; far.add(GEO.box(w, 0.18, 0.18), { pos: [x, y + h - 1 - i * 1.6, z], rot: [0, 0.4, 0], ...GALV }); } far.add(GEO.box(0.18, 0.18, 6), { pos: [x, y + h - 3, z], rot: [0, 0.4, 0], ...GALV }); };
  const dish = (x, y, z, yaw, r = 3.6) => { sm.add(GEO.lathe([[0, 0], [r * 0.5, 0.12], [r, 0.7]], 10), { pos: [x, y, z], rot: [PI / 2 - 0.5, yaw, 0], c: 0xd8d8dc, m: 0.3, r: 0.4, tone: 0.1 }); sm.add(GEO.cyl(0.2, 0.2, r * 1.2, 4), { pos: [x + Math.sin(yaw) * r * 0.55, y + 0.2, z + Math.cos(yaw) * r * 0.55], rot: [PI / 2 - 0.5, yaw, 0], ...GALV }); sm.add(GEO.cyl(0.3, 0.3, 4, 4), { pos: [x, y - 2.5, z], ...GALV }); };
  /** a drainpipe down a wall from (u, top) to the ground, with collars, an offset at the cornice, a shoe at the foot */
  const drainpipe = (F, u, top, o = {}) => {
    const r = o.r ?? 1.25, mat = o.mat ?? GALV, m = F.map, d = r + 0.9, bot = o.bot ?? 0;
    sm.add(GEO.cyl(r, r, top - 6 - bot - 5, 8), { pos: m(u, (top - 6 + bot + 5) / 2, d), ...mat });
    sm.add(GEO.cyl(r, r, 7, 8), { pos: m(u, top - 3.5, d + 1.6), rot: F.side === 'L' ? [0, 0, 0.45] : F.side === 'R' ? [0, 0, -0.45] : F.side === 'S' ? [-0.45, 0, 0] : [0.45, 0, 0], ...mat });       // the swan-neck out to the gutter
    sm.add(GEO.cyl(r * 1.5, r, 2.4, 8), { pos: m(u, top - 0.4, d + 3.2), ...mat });
    for (let v = bot + 9; v < top - 8; v += 17) sm.add(GEO.cyl(r * 1.18, r * 1.18, 1.2, 8), { pos: m(u, v, d), ...mat, c: 0x6a6c72 });
    for (let v = bot + 12; v < top - 8; v += 34) F.box(sm, u, v, d / 2, 0.7, 0.7, d, IRON, 0.1);
    // the shoe: an elbow out onto the paving
    sm.add(GEO.cyl(r, r, 5, 8), { pos: m(u, bot + 4.5, d), ...mat }); sm.add(GEO.cyl(r, r, 4, 8), { pos: m(u, bot + 1.6, d + 1.6), rot: F.side === 'L' ? [0, 0, -1.0] : F.side === 'R' ? [0, 0, 1.0] : F.side === 'S' ? [1.0, 0, 0] : [-1.0, 0, 0], ...mat });
    sm.add(GEO.cyl(r * 1.2, r * 1.2, 1.4, 8), { pos: m(u, bot + 7.5, d), ...mat, c: 0x6a6c72 });
  };
  /** cables: a sagging bundle along a wall or across the alley (world points), n strands */
  const cable = (a, c, sag, n = 1, th = 0.22) => {
    for (let k = 0; k < n; k++) {
      const off = [(k - (n - 1) / 2) * 0.55, (k % 2) * 0.4, 0], N = Math.max(6, Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2], c[1] - a[1]) / 4)); let p0 = null;
      for (let i = 0; i <= N; i++) { const t = i / N, p = [a[0] + (c[0] - a[0]) * t + off[0] * (Math.abs(c[2] - a[2]) > Math.abs(c[0] - a[0]) ? 1 : 0), a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t) * (1 + 0.15 * k) + off[1], a[2] + (c[2] - a[2]) * t + off[0] * (Math.abs(c[2] - a[2]) > Math.abs(c[0] - a[0]) ? 0 : 1)]; if (p0) tube(sm, p0, p, th, 0x141216, 3); p0 = p; }
    }
  };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  /** a cylinder from a to c (scaffold tubes, rails, cables) */
  function tube(b, a, c, r, col, seg = 6, o = {}) {
    _d.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const len = _d.length(); if (len < 0.01) return; _d.divideScalar(len);
    _q.setFromUnitVectors(_y, _d); _e.setFromQuaternion(_q, 'YXZ');
    b.add(GEO.cyl(r, r, len, seg, true), { pos: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], rot: [_e.x, _e.y, _e.z], c: col, ...o });
  }
  /** a wall lantern on a curly iron bracket: wall point (u, v) on F, hangs out by `out` */
  const lantern = (F, u, v, out = 6, k = 1.7) => {
    const m = F.map, ir = { ...IRON, c: 0x1c1a20 };
    F.box(sm, u, v + 3, out / 2, 0.5, 0.5, out, ir, 0.1); F.box(sm, u, v + 3, 0.3, 2.2, 3.6, 0.6, ir, 0.1);
    sm.add(GEO.torus(1.5, 0.16, 3, 10, PI * 1.5), { pos: m(u, v + 1.2, out * 0.45), rot: [0, F.yaw + PI / 2, 0], ...ir }); sm.add(GEO.torus(0.8, 0.14, 3, 8, PI * 1.6), { pos: m(u, v + 4.4, out * 0.7), rot: [0, F.yaw + PI / 2, PI], ...ir });
    const p = m(u, v - 1.5, out), [x, y, z] = p;
    sm.add(GEO.cyl(0.12, 0.12, 2, 3), { pos: [x, y + 3.6, z], ...ir });
    sm.add(GEO.cone(2.1, 1.8, 6), { pos: [x, y + 2.6, z], ...ir }); sm.add(GEO.ico(0.4, 0), { pos: [x, y + 3.7, z], ...ir });
    sm.add(GEO.cyl(1.55, 1.15, 3.8, 6, true), { pos: [x, y, z], c: 0xffb060, c2: 0xffd496, e: 2.6, r: 0.5, tone: 0.2, pair: false }); sm.add(GEO.ico(0.55, 0), { pos: [x, y + 0.1, z], c: 0xffe4b0, e: 14 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sm.add(GEO.box(0.16, 4, 0.16), { pos: [x + Math.cos(a) * 1.4, y, z + Math.sin(a) * 1.4], ...ir }); }
    sm.add(GEO.cyl(1.3, 0.6, 1.0, 6), { pos: [x, y - 2.4, z], ...ir });
    bake.push({ p: [x, y, z], c: lampC, k: k * 1.4, rad: 9 }, { p: m(u, v - 6, out * 0.5), c: lampC, k: k * 0.7, rad: 26 }, { p: [x, 3, z], c: warm, k: k * 0.25, rad: 30 });
    glow(p, 13, lin(0xffa040), 0.24 * k); glow(p, 4.2, lin(0xffd090), 0.5 * k);
    wetL(p, 2.2, lin(0xffa040), 2.4 * k / 1.7);
    practicals.push({ x: x + OX, y: y - 2 + OY, z: z + OZ, color: 0xffb877, intensity: 260 * k, flicker: 0.08, keep: true, group: 'alley' });
  };
  /** a pendant / bulkhead lamp at a world point (under an arch, a balcony) */
  const pendant = (p, drop = 6, k = 1.4) => {
    const [x, y, z] = p; sm.add(GEO.cyl(0.1, 0.1, drop, 3), { pos: [x, y + drop / 2 + 1.5, z], c: 0x161418 });
    sm.add(GEO.lathe([[0.3, 1.6], [0.9, 1.2], [2.6, 0]], 9), { pos: [x, y, z], c: 0x2a2420, m: 0.9, r: 0.4, tone: 0.2 }); sm.add(GEO.lathe([[2.5, 0.02], [0.8, 1.15]], 9), { pos: [x, y, z], c: 0xffb060, e: 1.6 });
    sm.add(GEO.ico(0.6, 0), { pos: [x, y - 0.1, z], c: 0xffe0a0, e: 14 });
    bake.push({ p: [x, y - 1, z], c: lampC, k: k * 1.3, rad: 10 }, { p: [x, y - 16, z], c: warm, k: k * 0.5, rad: 26 });
    glow([x, y - 0.6, z], 12, lin(0xffa040), 0.24 * k); glow([x, y - 0.6, z], 3.6, lin(0xffd090), 0.5 * k);
    wetL([x, y, z], 2.2, lin(0xffa040), 2.2 * k / 1.4);
    practicals.push({ x: x + OX, y: y - 3 + OY, z: z + OZ, color: 0xffb877, intensity: 220 * k, flicker: 0.05, keep: true, group: 'alley' });
  };
  /** an air-conditioner on brackets, a fan behind a grille (F: wall, (u, v) its centre) */
  const aircon = (F, u, v) => {
    F.box(sm, u, v, 4.2, 12, 8.6, 4.4, { c: 0xd8d8d2, r: 0.6, tone: 0.08 }, 0.4);
    const m = F.map, c0 = m(u - 1.4, v, 6.45);
    for (let i = 0; i < 10; i++) { const a0 = i / 10 * TAU, a1 = (i + 1) / 10 * TAU, R2 = 3.2; sm.quad(c0, m(u - 1.4 + Math.cos(a0) * R2, v + Math.sin(a0) * R2, 6.45), m(u - 1.4 + Math.cos(a1) * R2, v + Math.sin(a1) * R2, 6.45), c0, { c: i % 2 ? 0x2a2a2e : 0x3a3a40, r: 0.6, tone: 0.1, face: F.out(u, v) }); }
    sm.add(GEO.torus(3.3, 0.25, 3, 12), { pos: m(u - 1.4, v, 6.5), rot: [0, F.yaw, 0], c: 0xb0b0aa, r: 0.5 });
    for (const du of [-4.5, 4.5]) { F.box(sm, u + du, v - 5, 2.6, 0.6, 0.6, 5.2, IRON, 0.1); }
    F.box(sm, u + 4.2, v + 1.5, 6.5, 2.2, 3, 0.4, { c: 0xc8c8c0, r: 0.6 }, 0.1);
  };
  /** bougainvillea / a vine on a wall: spread along it, thick out of it (the helpers spread in world x / z) */
  const along = (F) => F.side === 'L' || F.side === 'R';
  const bougie = (F, u, v, d, n, spread, drop, thick = 2.6, ps = 1.6) => { const p = F.map(u, v, d); along(F) ? bougainvillea(fo, p[0], p[1], p[2], n, thick, drop, spread, rd, M.flowerGlow, ps) : bougainvillea(fo, p[0], p[1], p[2], n, spread, drop, thick, rd, M.flowerGlow, ps); };
  const vineW = (F, u, v, d, n, spread, drop, thick = 1.4, r2 = rd) => { const p = F.map(u, v, d); along(F) ? vine(fo, p[0], p[1], p[2], n, thick, drop, spread, r2, M.leafGlow) : vine(fo, p[0], p[1], p[2], n, spread, drop, thick, r2, M.leafGlow); };
  const ebox = (F, u, v, w = 4.6, h = 6.2) => { F.box(sm, u, v, 1.3, w, h, 2.6, { c: 0xbcb8a8, r: 0.6, tone: 0.12 }, 0.3); F.box(sm, u, v - h / 2 - 3, 0.8, 1.4, 6, 1.2, { c: 0x2a2a2a }, 0.1); };

  // ================================================================== LEFT: L0, L1 (the trattoria), L2 (the scaffold house)
  const L0 = Lw(37), L1 = Lw(36), L2 = Lw(35);
  front(L0, -200, -130, 140, { pal: CREAM, brick: 0.72, pale: 0.8, seed: 11, cols: [-180, -150], G: 46 });
  // the trattoria's back: old stone to the first floor, warm ochre above; the back door (an arch), the lantern, the sign; bougainvillea over it
  const DOOR = { uc: A.door.z, hw: A.door.hw, sill: 0, vA: A.door.vA };
  front(L1, -130, 46, 150, { pal: OCHRE, brick: 0.64, pale: 0.68, seed: 21, stone: 48, cols: [-112, -82, -52, -22, 8, 34], G: 48, doors: [{ ...DOOR, hw: DOOR.hw + 3.2 }],
    wins: (i, j) => (j === 0 && i === 4 ? { kind: 'lit', shut: 'open', sill: 'corbel', pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'half', bal: true, pots: 3 } : j === 0 && i === 5 ? null : j === 1 && i === 2 ? { kind: 'dark', shut: 'open', bal: true } : {}) });
  archRing(sh, L1, DOOR, { ring: 3.6, depth: 4.5, proud: 1.1, pal: [0xb8a080, 0xa89070, 0xc4ac8a, 0x9a8466], n: 11, seed: 31, reveal: 0x5a4a3e });
  { // the door: one leaf of old planks swung in, the trattoria's back kitchen lit behind (shelves, pans, steam)
    const m = L1.map, D = 30, u0 = DOOR.uc - DOOR.hw, u1 = DOOR.uc + DOOR.hw, top = DOOR.vA + DOOR.hw;
    const room = (a, b2, c, d2, col, e) => sh.quad(a, b2, c, d2, { c: col, e, r: 0.9, tone: 0.1, face: m(DOOR.uc, 12, 10) });
    room(m(u0 - 4, 0, -D), m(u1 + 6, 0, -D), m(u1 + 6, top + 6, -D), m(u0 - 4, top + 6, -D), 0xc88a5a, 0.4);
    room(m(u0, 0, -4.5), m(u0, top, -4.5), m(u0 - 4, top + 6, -D), m(u0 - 4, 0, -D), 0xa87048, 0.28); room(m(u1, 0, -4.5), m(u1 + 6, 0, -D), m(u1 + 6, top + 6, -D), m(u1, top, -4.5), 0xa87048, 0.28);
    room(m(u0, 0.05, -4.5), m(u1, 0.05, -4.5), m(u1 + 6, 0.05, -D), m(u0 - 4, 0.05, -D), 0x8a5a3e, 0.35);
    for (let i = 0; i < 3; i++) { sm.add(GEO.box(16, 0.6, 3), { pos: m(DOOR.uc + 2, 12 + i * 7, -D + 1.6), rot: [0, L1.yaw, 0], c: 0x5a3a24, r: 0.8 }); for (let k = 0; k < 5; k++) sm.add(GEO.cyl(0.7, 0.7, 3 + rd() * 1.5, 6), { pos: m(DOOR.uc - 5 + k * 3.5, 14 + i * 7, -D + 1.6), c: [0x2a4a22, 0x5a1a1a, 0xd8c8a0][(k + i) % 3], r: 0.2, tone: 0.15, e: 0.2 }); }
    for (let k = 0; k < 4; k++) sm.add(GEO.cyl(2 - k * 0.3, 1.6 - k * 0.3, 0.6, 10), { pos: m(DOOR.uc - 4 + k * 3.2, 25, -D + 0.6), rot: [PI / 2, L1.yaw, 0], ...COPPERP, e: 0.35 });
    // (v56: the leaf is the game's - shut, until the chef bursts it open: game/alley.js)
    bake.push({ p: m(DOOR.uc, 16, -12), c: deep, k: 1.5, rad: 16 }, { p: m(DOOR.uc, 4, 8), c: warm, k: 1.3, rad: 18 }, { p: m(DOOR.uc, 2, 24), c: warm, k: 0.55, rad: 30 });
    glow(m(DOOR.uc, 14, -6), 34, lin(0xff9a40), 0.12); wetL(m(DOOR.uc, 14, -2), 7, lin(0xffa050), 1.4);
    practicals.push({ x: m(DOOR.uc, 0, 0)[0] - 9 + OX, y: 27, z: DOOR.uc + OZ, color: 0xffa860, intensity: 170, flicker: 0.12, keep: true, group: 'alley' });
    practicals.push({ x: m(DOOR.uc, 0, 0)[0] - 15 + OX, y: OY + 19, z: DOOR.uc - 8 + OZ, color: 0xffb27a, intensity: 0, flicker: 0.05, keep: true, group: 'alley', faceKey: true });      // (v56: the lantern's light on the chef's face at the door - up only while he rants)
    // a step of worn stone at the threshold, a crate of empties and a bin by the door
    sh.add(GEO.cbox(6, 1.4, DOOR.hw * 2 + 3, 0.3), { pos: m(DOOR.uc, 0.7, 2), c: 0xa89a88, r: 0.7, tone: 0.12 });
  }
  lantern(L1, DOOR.uc + 23, 40, 6.5, 2.0);
  { // the street sign: glazed tile on the wall between the door and the lantern
    const m = L1.map, u0 = DOOR.uc + 8, u1 = DOOR.uc + 21, v0 = 30, v1 = 38.2;
    sm.add(GEO.cbox(0.9, v1 - v0 + 1, u1 - u0 + 1, 0.3), { pos: m((u0 + u1) / 2, (v0 + v1) / 2, 0.4), c: 0x8a8278, r: 0.8 });
    const sb = new FB(551); sb.quad(m(u0, v0, 0.95), m(u1, v0, 0.95), m(u1, v1, 0.95), m(u0, v1, 0.95), { c: 0xffffff, r: 0.35, tone: 0, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], face: L1.out((u0 + u1) / 2, v0) });
    signs.push(sb);
  }
  bougie(L1, DOOR.uc + 14, 62, 3, 900, 15, 26, 3.2, 1.1); bougie(L1, DOOR.uc - 12, 58, 2.5, 420, 10, 18, 2.6, 1.0); vineW(L1, DOOR.uc + 6, 56, 2.2, 40, 12, 24, 1.6);
  drainpipe(L1, 43, 150, { mat: COPPERP, r: 1.0 }); ebox(L1, 38, 22); cable(L1.map(38, 28, 1), L1.map(38, 148, 1), 0, 3, 0.2);
  cable(L1.map(-130, 58, 1), L1.map(46, 60, 1), 2, 2, 0.24);
  lantern(L1, -100, 42, 6, 1.4);
  tileRoof(L1, -130, 46, 150, 50, 20, 7, 3); chimney(70, 162, -100, 16, true); chimney(76, 160, -20, 12); aerial(64, 165, -60, 18);

  // L2: dusty salmon, flaking to brick; its windows behind the scaffold; a flat roof terrace (the way across)
  const L2f = front(L2, 46, 194, 135, { pal: SALMON, brick: 0.62, pale: 0.68, seed: 41, cols: [62, 94, 126, 156, 180], G: 45, st: 45, cornice: true,
    wins: (i, j) => (j === 2 && i === 4 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'open', sill: 'corbel', pots: 2 } : { shut: rd() < 0.5 ? 'closed' : 'open', pots: 0 }) });
  void L2f;
  { const R = A.roofL2, G = A.route.gate; terrace(R.x0, R.x1, R.z0, R.z1, R.y, [[R.x0 + 1.2, 46, R.x0 + 1.2, G[0], 4], [R.x0 + 1.2, G[1], R.x0 + 1.2, R.z1, 4], [R.x0, R.z1 - 1.2, 100, R.z1 - 1.2, 1.2], [R.x0, 47.2, 100, 47.2, 4]], rng(77)); }
  { const R = A.route, y0 = A.roofL2.y, L2p = Math.hypot(R.p1 - R.p0, 2.6), a = Math.atan2(2.6, R.p1 - R.p0);       // the builders' plank over the parapet: his springboard
    for (const dx of [-1.6, 1.6]) sm.add(GEO.box(3.1, 0.6, L2p), { pos: [R.rx + dx, y0 + 1.6, (R.p0 + R.p1) / 2], rot: [-a, 0, 0], c: dx < 0 ? 0xa88052 : 0x9a7448, r: 0.85, tone: 0.2 });
    sm.add(GEO.box(6.6, 0.7, 0.9), { pos: [R.rx, y0 + 0.5, R.p0 + 1.2], c: 0x7a5a38 }); }
  chimney(70, 135, 90, 14, true); chimney(64, 135, 172, 11); aerial(86, 135, 130, 20); dish(58, 141, 120, -2.2, 3.4);
  drainpipe(L2, 191, 135, { r: 1.1 });
  // the slot between L2 and B (its walls, seen from the roofs)
  { const z0 = A.gap.z0, z1 = A.gap.z1, N = wall('N', z0); plaster(sh, N, 35, 100, 0, 135, { pal: SALMON, brick: 0.7, pale: 0.75, seed: 43, cell: 6 }); fl.quad([35, 0.1, z0], [100, 0.1, z0], [100, 0.1, z1], [35, 0.1, z1], { c: 0x1a1618, r: 0.5, face: [60, 100, 212] });
    // laundry lines across the slot (the chef ends up on one), a lamp on a bracket down in it
    const Ln = A.route.line;
    for (const [x, y, sag] of [[Ln.x, Ln.y, 2.2], [Ln.x + 13, Ln.y - 26, 1.8], [Ln.x - 9, Ln.y - 52, 2]]) {
      cable([x, y, z0 + 0.4], [x, y, z1 - 0.4], sag, 1, 0.14); N.box(sm, x, y + 0.6, 0.3, 1.2, 1.2, 0.6, IRON, 0.1); wall('S', z1).box(sm, x, y + 0.6, 0.3, 1.2, 1.2, 0.6, IRON, 0.1);
      for (let i = 0; i < 4; i++) { if (x === Ln.x && i === 1) continue; if (x === Ln.x && i === 2) { for (let k = 0; k < 5; k++) rd(); continue; }      // (the chef's line: room for him between the washing - the same draws, nothing hung)
        const za = z0 + 3 + i * 5.2 + rd() * 1.2, w = 3 + rd() * 1.6, h = 5 + rd() * 6, yy = y - sag * 4 * ((za + w / 2 - z0) / (z1 - z0)) * (1 - (za + w / 2 - z0) / (z1 - z0)), col = [0xf4f0ea, 0xe8e0d8, 0x8ab0d8, 0xf0d8d0, 0xd8483a][(rd() * 5) | 0];
        ds.quad([x, yy, za], [x, yy, za + w], [x + 0.4, yy - h, za + w + 0.2], [x + 0.3, yy - h * (0.9 + 0.2 * rd()), za], { c: col, r: 0.9, tone: 0.08, split: 0.1, face: [x - 40, yy, za] }); }
    }
    lantern(N, 64, 60, 4.5, 0.9);
  }

  // ================================================================== RIGHT: R0, R1 (the red house), R2
  const R0 = Rw(-37), R1 = Rw(-35), R2 = Rw(-38);
  front(R0, -200, -100, 140, { pal: TERRA, brick: 0.66, pale: 0.72, seed: 51, cols: [-182, -150, -118], G: 46, plinth: true, doors: [{ uc: -134, hw: 7, sill: 0, vA: 24 }] });
  archRing(sh, R0, { uc: -134, hw: 7, sill: 0, vA: 24 }, { ring: 2.6, depth: 3, proud: 0.8, pal: [0xb8a080, 0xa89070], n: 9, seed: 52, reveal: 0x4a3a30 });
  sh.poly(archRing(new FB(1), R0, { uc: -134, hw: 7, sill: 0, vA: 24 }, { ring: 0, depth: 0, pal: [0], n: 9 }).map((p) => R0.map(p[0], p[1], -3)), { c: 0x3a2418, r: 0.8, tone: 0.1, face: R0.out(-134, 12) });
  lantern(R0, -116, 44, 6, 1.3);
  tileRoof(R0, -200, -100, 140, 46, 18, 6, 5); chimney(-70, 150, -150, 14); aerial(-62, 156, -110, 16); dish(-44, 146, -90, 2.0, 3.2);
  // R1: deep red, flaking to brick and old pale plaster; the big drainpipe; the lit kitchen window with its sill on corbels; cables,
  // the meter box, the air-conditioner; a doorway under the red-and-white awning
  const R1f = front(R1, -100, 110, 142, { pal: ROSSO, brick: 0.56, pale: 0.6, seed: 61, cols: [-80, -48, -18, 22, 50, 84], G: 48, st: 46, plinth: true,
    doors: [{ uc: 50, hw: 8, sill: 0, vA: 26, rect: true }],
    wins: (i, j) => (j === 0 && i === 2 ? { kind: 'room', shut: 'open', sill: 'corbel', pots: 3, W: 13, H: 22, green: 0x2c6a44 } : j === 0 && i === 4 ? null : j === 0 && i === 3 ? { kind: 'dark', shut: 'closed' } : j === 1 && i === 2 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'half', bal: true } : j === 1 && i === 5 ? { kind: 'dark', shut: 'closed', sill: true, pots: 0 } : j === 0 && i === 5 ? { kind: 'lit', shut: 'half', sill: true, pots: 2 } : {}) });
  void R1f;
  { // the doorway under the awning: a plank door, a step, a small lamp; the awning on iron arms
    const m = R1.map, u0 = 42, u1 = 58;
    R1.q(sh, u0, 0, u1, 26, -2.4, { c: 0x3a2618, r: 0.85, tone: 0.18 }); for (let u = u0 + 2; u < u1; u += 2.6) R1.q(sm, u - 0.12, 0.5, u + 0.12, 25.5, -2.2, { c: 0x22160e, r: 0.9 });
    for (const [a0, b0, a1, b1] of [[u0 - 1.6, 0, u0, 27.6], [u1, 0, u1 + 1.6, 27.6], [u0 - 1.6, 26, u1 + 1.6, 27.6]]) R1.q(sh, a0, b0, a1, b1, 0.6, { c: TRAV[0], r: 0.88, tone: 0.1 });
    const aw = A.up.awn, n = 12;
    for (let i = 0; i < n; i++) {
      const ua = u0 - 6 + i * (u1 - u0 + 12) / n, ub = ua + (u1 - u0 + 12) / n, col = i % 2 ? 0xf0e8dc : 0xc0262a;
      const point=(u,k)=>m(u,aw.v-(aw.drop-.6)*k,.6+(aw.d-.6)*k);
      for(let j=0;j<6;j++){
        const l=j/6,h=(j+1)/6;
        awning.quad(point(ua,l),point(ub,l),point(ub,h),point(ua,h),
          { c:col, r:.83,tone:.055,split:.05,face:m((ua+ub)/2,aw.v+40,aw.d) });
      }
      // the scalloped valance
      const vb = aw.v - aw.drop, um = (ua + ub) / 2; ds.quad(m(ua, vb, aw.d), m(ub, vb, aw.d), m(ub, vb - 2.2, aw.d + 0.1), m(ua, vb - 2.2, aw.d + 0.1), { c: col, r: 0.85, tone: 0.06, face: R1.out(um, vb) }); ds.tri(m(ua, vb - 2.2, aw.d + 0.1), m(ub, vb - 2.2, aw.d + 0.1), m(um, vb - 3.4, aw.d + 0.12), { c: col, r: 0.85, face: R1.out(um, vb) });
    }
    for (const u of [u0 - 5, u1 + 5]) { tube(sm, m(u, aw.v - 14, 0.4), m(u, aw.v - aw.drop, aw.d), 0.28, 0x1c1a20, 4, { m: 0.7, r: 0.5 }); tube(sm, m(u, aw.v, 0.4), m(u, aw.v - aw.drop, aw.d), 0.2, 0x1c1a20, 4); }
    tube(sm, m(u0 - 6, aw.v - aw.drop, aw.d), m(u1 + 6, aw.v - aw.drop, aw.d), 0.3, 0x1c1a20, 5);
    pendant(m((u0 + u1) / 2, aw.v - aw.drop - 1, 8), 3, 0.8);
    sh.add(GEO.cbox(5, 1.2, u1 - u0 + 4, 0.3), { pos: m((u0 + u1) / 2, 0.6, 2), c: 0xa89a88, r: 0.7, tone: 0.12 });
    potPlant(sm, fo, m(u0 - 5, 0, 3.5), 2.0, rd, 'green'); potPlant(sm, fo, m(u1 + 5, 0, 3.5), 1.6, rd, 'red');
  }
  drainpipe(R1, 4, 142, { r: 1.6 });
  aircon(R1, -36, 30); ebox(R1, -8, 26); ebox(R1, -14, 25, 3.4, 4.6);
  cable(R1.map(-100, 64, 1), R1.map(110, 66, 1), 3, 3, 0.24); cable(R1.map(-8, 30, 1.2), R1.map(-8, 64, 1.2), 0, 2, 0.2); cable(R1.map(-32, 36, 4), R1.map(-12, 30, 1.4), 2, 1, 0.2); cable(R1.map(-11, 34, 1.4), R1.map(-11, 140, 1.4), 0, 2, 0.18);
  aircon(R1, 34, 100); aircon(R1, -64, 96);
  { // ---- THE RAT'S WAY UP (ALLEY.up): every hold where the game's route puts his feet
    const U = A.up, FR = U.front, GAS = { c: 0xd8b028, m: 0.35, r: 0.42, tone: 0.12 }, CONDUIT = { c: 0x1c1c20, m: 0.2, r: 0.55, tone: 0.1 }, WOOD = [0x9a7448, 0x8a6640, 0xa88052, 0x7e5a36];
    /** a straight service pipe up the wall (its front at FR, like the downpipes'), clipped every 22, its top elbowing into the wall */
    const pipeRun = (u, v0, v1, r, mat) => {
      const d = FR - r; sm.add(GEO.cyl(r, r, v1 - v0, 8), { pos: R1.map(u, (v0 + v1) / 2, d), ...mat });
      for (let v = v0 + 8; v < v1 - 2; v += 22) { R1.box(sm, u, v, d / 2, 0.55, 0.55, d, IRON, 0.1); sm.add(GEO.cyl(r * 1.25, r * 1.25, 0.9, 8), { pos: R1.map(u, v, d), ...mat, c: 0x55565c }); }
      sm.add(GEO.cyl(r, r, d + 0.2, 8), { pos: R1.map(u, v1, d / 2), rot: [0, 0, PI / 2], ...mat });
    };
    // a crate of empties and a wheelie bin by the wall at the awning's foot
    { const C = U.crate, h = C.s, w = C.s;
      for (let k = 0; k < 4; k++) { const y = 0.9 + k * 2.05; for (const [dx, dz, lw, ld] of [[0, -w / 2 + 0.35, w, 0.7], [0, w / 2 - 0.35, w, 0.7], [-w / 2 + 0.35, 0, 0.7, w - 1.4], [w / 2 - 0.35, 0, 0.7, w - 1.4]]) sm.add(GEO.box(lw, 1.6, ld), { pos: [C.x + dx, y, C.z + dz], c: WOOD[(k + (dx > 0 ? 1 : 0)) % 4], r: 0.88, tone: 0.18 }); }
      for (let k = 0; k < 5; k++) sm.add(GEO.box(w - 0.2, 0.5, 1.45), { pos: [C.x, h - 0.25, C.z - w / 2 + 0.85 + k * 1.58], c: WOOD[(k + 2) % 4], r: 0.86, tone: 0.2 });       // (a lid of slats: his landing)
      for (const [dx, dz] of [[-2, -2], [0.4, -2.2], [2.2, 1.6]]) sm.add(GEO.cyl(0.75, 0.75, 4.2, 7), { pos: [C.x + dx, h + 0.3, C.z + dz], rot: [0.08, 0, 0.1], c: 0x1e4a26, m: 0.2, r: 0.12, tone: 0.18, e: 0.06 });
    }
    { const B = U.bin, G2 = 0x2c4a30;
      sh.add(GEO.cbox(B.w, B.h - 1, B.d, 0.5), { pos: [B.x, (B.h - 1) / 2 + 0.6, B.z], c: G2, r: 0.55, tone: 0.12 });
      sh.add(GEO.cbox(B.w + 0.8, 1.0, B.d + 0.8, 0.3), { pos: [B.x, B.h + 0.1, B.z], c: 0x26402a, r: 0.5, tone: 0.12 });
      for (const dz of [-B.d / 2 + 1.4, B.d / 2 - 1.4]) sm.add(GEO.cyl(1.2, 1.2, 0.9, 8), { pos: [B.x + B.w / 2 - 0.4, 1.2, B.z + dz], rot: [0, 0, PI / 2], c: 0x18181a, r: 0.7 });
      sm.add(GEO.box(0.6, 0.8, B.d - 2), { pos: [B.x + B.w / 2 + 0.3, B.h - 1.2, B.z], c: 0x1e321f, r: 0.6 });
      sm.add(GEO.box(B.w - 2.5, 3.2, 0.2), { pos: [B.x, B.h * 0.55, B.z - B.d / 2 - 0.12], c: 0xe8e0cc, r: 0.7, tone: 0.08 });
    }
    // three pipes beside the awning: copper water (+z side ... -3), the galvanised downpipe, the yellow gas pipe
    pipeRun(U.p1 - 3, 0, 116, 0.85, COPPERP); drainpipe(R1, U.p1, 142, { r: 1.3 }); pipeRun(U.p1 + 3, 0, 104, 0.75, GAS);
    aircon(R1, U.ac[0], U.ac[1]);
    // three more at the corner of the house: copper, the downpipe, the black conduit into the junction box
    pipeRun(U.p2 - 3, 12, 138, 0.85, COPPERP); drainpipe(R1, U.p2, 142, { r: 1.3 }); pipeRun(U.p2 + 3, 0, U.box[1] - 3, 0.7, CONDUIT);
    R1.box(sm, U.box[0], U.box[1], 1.6, 5.4, 6, 3.2, { c: 0x9a9a90, r: 0.6, tone: 0.12 }, 0.3); R1.box(sm, U.box[0], U.box[1] + 1.2, 3.25, 3.6, 1.2, 0.2, { c: 0xd8c020, r: 0.6 }, 0.1);
    // the builders' power cable: out of the box, across the alley, lashed round the standard's head
    { let p0 = null; const N = 30; for (let i = 0; i <= N; i++) { const p = cableAt(i / N); if (p0) tube(cb, p0, p, 0.34, 0xd2601a, 5, { r: 0.5, tone: 0.14 }); p0 = p; }      // (a mesh of its own: the game whips it)
      const b = U.cab.b; for (let k = 0; k < 3; k++) sm.add(GEO.torus(0.75, 0.22, 4, 8), { pos: [b[0] + 0.3, b[1] - 0.5 - k * 0.55, b[2]], rot: [PI / 2, 0, 0], c: 0xd2601a, r: 0.5 });
      sm.add(GEO.box(1.4, 2.2, 1.4), { pos: [b[0] + 0.3, b[1] - 3.3, b[2]], c: 0x2a2a2a }); }
  }
  lantern(R1, -60, 42, 5.5, 1.5); lantern(R1, 30, 88, 5, 1.0);
  tileRoof(R1, -100, 110, 142, 48, 20, 7, 7); chimney(-72, 154, -40, 15, true); chimney(-80, 156, 60, 13); aerial(-60, 158, 10, 18); dish(-44, 150, -10, 1.8, 4.2); dish(-52, 152, 86, 2.4, 3.4);
  bougie(R1, 36, 138, 3, 420, 12, 40, 3, 1.0); bougie(R1, -46, 104, 3, 260, 9, 26, 3, 0.95);
  // R2: ochre-rose; balconies, laundry, a lamp under a balcony
  front(R2, 110, 219, 152, { pal: ROSE, brick: 0.7, pale: 0.74, seed: 71, cols: [128, 158, 190], G: 46, st: 46, plinth: true,
    wins: (i, j) => (j >= 1 ? { kind: rd() < 0.6 ? 'lit' : 'dark', shut: 'open', bal: rd() < 0.7, pots: 3 } : { kind: 'dark', shut: 'closed', sill: true }) });
  aircon(R2, 176, 120); aircon(R2, 140, 74);
  lantern(R2, 172, 40, 5, 1.2);
  tileRoof(R2, 110, 219, 152, 44, 18, 7, 9); chimney(-70, 166, 150, 14, true); aerial(-56, 170, 200, 22); dish(-48, 160, 170, 2.2, 3.8);
  bougie(R2, 150, 112, 4, 380, 10, 34, 3, 1.0);

  // ================================================================== THE END: B over the arch, the courtyard, the rows up the hill
  const BF = wall('S', A.roofB.z0);
  const AR = A.arch;
  front(BF, -38, 35, 126, { pal: ROSE, brick: 0.66, pale: 0.7, seed: 81, cols: [-24, 22], G: 52, st: 44, stone: 18, doors: [{ ...AR, hw: AR.hw + 3.4 }], wins: (i, j) => ({ kind: 'lit', shut: 'open', bal: j === 0, pots: 3 }) });
  front(BF, 35, 100, 126, { pal: ROSE, brick: 0.72, pale: 0.76, seed: 82, cols: [64], G: 52, st: 44, wins: () => ({ kind: 'dark', shut: 'closed' }) });
  archRing(sh, BF, AR, { ring: 4.4, depth: 2, proud: 1.4, pal: [0xb8a080, 0xa89070, 0xc4ac8a, 0x9a8466, 0xb09474], n: 15, seed: 83 });
  { // the passage under B: its walls and barrel vault, the far arch onto the courtyard
    const z0 = A.roofB.z0, z1 = A.roofB.z1, x0 = AR.uc - AR.hw, x1 = AR.uc + AR.hw;
    for (const [x, s] of [[x0, 1], [x1, -1]]) { rubble(sh, (u, v, d) => [x + s * d, v, u], z0 + 2, z1, 0, AR.vA, { rowH: 4.2, minW: 4, maxW: 9, pal: RUBBLE, seed: 84 + s, proud: 0.7 }); sh.quad([x - s * 0.6, 0, z0 + 2], [x - s * 0.6, 0, z1], [x - s * 0.6, AR.vA, z1], [x - s * 0.6, AR.vA, z0 + 2], { c: 0x2a2020, r: 0.95, tone: 0, face: [x + s * 30, 15, (z0 + z1) / 2] }); }
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * PI, a1 = (i + 1) / 12 * PI, P = (a, z) => [AR.uc + Math.cos(a) * AR.hw, AR.vA + Math.sin(a) * AR.hw, z]; for (let z = z0 + 2; z < z1; z += 8) sh.quad(P(a0, z), P(a1, z), P(a1, Math.min(z1, z + 8)), P(a0, Math.min(z1, z + 8)), { c: [0x8a7a68, 0x7a6a5a, 0x948472][(i + z) % 3], r: 0.95, tone: 0.12, face: [AR.uc, AR.vA, z + 4] }); }
    archRing(sh, wall('N', z1), AR, { ring: 3.6, depth: 0, proud: 1, pal: [0xb8a080, 0xa89070, 0xc4ac8a], n: 13, seed: 85 });
    pendant([AR.uc, AR.vA + AR.hw - 8, (z0 + z1) / 2], 6, 1.8);
  }
  // B's roof: the rats' terrace (parapet low on the gap side), its chimneys, laundry, plants, a little string of lights
  terrace(A.roofB.x0, A.roofB.x1, A.roofB.z0, A.roofB.z1, A.roofB.y, [[A.roofB.x0, A.roofB.z0 + 1.2, 35, A.roofB.z0 + 1.2, 4], [35, A.roofB.z0 + 1.2, A.roofB.x1, A.roofB.z0 + 1.2, 1.0], [A.roofB.x0 + 1.2, A.roofB.z0, A.roofB.x0 + 1.2, A.roofB.z1, 4]], rng(78));
  chimney(-20, 126, 250, 13, true); chimney(80, 126, 252, 11); aerial(8, 126, 254, 18);
  for (const [x, z, k] of [[-28, 236, 'red'], [-14, 230, 'green'], [74, 232, 'pink'], [90, 240, 'green']]) potPlant(sm, fo, [x, A.roofB.y, z], 2.2, rd, k);
  // the courtyard: lit, a table with a checked cloth, a barrel, crates of tomatoes, pans on a rack, a pendant, a lemon tree in a pot
  { const z0 = A.roofB.z1, z1 = 320, X0 = -36, X1 = 40;
    plaster(sh, wall('R', X0), z0, z1, 0, 120, { pal: OCHRE, brick: 0.7, pale: 0.75, seed: 91, cell: 5 }); plaster(sh, wall('L', X1), z0, z1, 0, 110, { pal: SALMON, brick: 0.7, pale: 0.75, seed: 92, cell: 5 });
    const tx = -10, tz = 286, th = 10.8;
    sm.add(GEO.cbox(16, 0.8, 11, 0.2), { pos: [tx, th, tz], c: 0x6a4428 }); for (const [dx, dz] of [[-6.5, -4], [6.5, -4], [-6.5, 4], [6.5, 4]]) sm.add(GEO.box(0.9, th, 0.9), { pos: [tx + dx, th / 2, tz + dz], c: 0x4a2e1c });
    const ck = (x0, z0_, x1, z1_, y, k) => ds.quad([x0, y, z0_], [x1, y, z0_], [x1, y, z1_], [x0, y, z1_], { c: k ? 0xc0202a : 0xf4ece0, r: 0.85, tone: 0.06, face: [tx, 100, tz] });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) ck(tx - 9 + i * 2.25, tz - 6.5 + j * 2.17, tx - 9 + (i + 1) * 2.25, tz - 6.5 + (j + 1) * 2.17, th + 0.45, (i + j) % 2);
    for (let i = 0; i < 8; i++) { const xa = tx - 9 + i * 2.25, xb = xa + 2.25; for (const zz of [tz - 6.5, tz + 6.5]) ds.quad([xa, th + 0.45, zz], [xb, th + 0.45, zz], [xb, th - 4.5, zz + (zz < tz ? -0.4 : 0.4)], [xa, th - 4.5, zz + (zz < tz ? -0.4 : 0.4)], { c: i % 2 ? 0xc0202a : 0xf4ece0, r: 0.85, tone: 0.06, face: [tx, th, zz + (zz < tz ? -50 : 50)] }); }
    sm.add(GEO.cyl(0.9, 1.0, 3.2, 7), { pos: [tx - 3, th + 2, tz], c: 0x2a4020, r: 0.15 }); sm.add(GEO.cyl(1.6, 1.3, 0.3, 9), { pos: [tx + 3, th + 0.6, tz + 1], c: 0xf0ece4 }); for (let k = 0; k < 4; k++) sm.add(GEO.ico(0.7, 0), { pos: [tx + 2.5 + k * 0.6, th + 1.3, tz + 1 + (k % 2) * 0.6], c: 0xd02a1a, r: 0.3 });
    // the barrel
    const bx = 14, bz = 278; sm.add(GEO.lathe([[0, 0], [4.2, 0], [4.9, 3], [5.2, 6.5], [4.9, 10], [4.2, 13], [0, 13]], 12), { pos: [bx, 0, bz], c: 0x6a4026, c2: 0x7a4c2e, r: 0.8, tone: 0.18 }); for (const y of [1.2, 4, 9, 11.8]) sm.add(GEO.torus(4.6 + (y > 3 && y < 10 ? 0.5 : 0), 0.25, 3, 14), { pos: [bx, y, bz], rot: [PI / 2, 0, 0], ...IRON });
    // crates of tomatoes
    for (const [x, z, y] of [[-26, 270, 0], [-26, 270, 7.2], [-14, 300, 0]]) { sm.add(GEO.cbox(12, 7, 8, 0.3), { pos: [x, y + 3.5, z], c: 0x9a7048, r: 0.85, tone: 0.2 }); for (let k = 0; k < 9; k++) sm.add(GEO.ico(1.2, 1), { pos: [x - 4 + (k % 3) * 4 + (rd() - 0.5), y + 7.4, z - 2.4 + Math.floor(k / 3) * 2.4], c: 0xc8201a, c2: 0xe8402a, r: 0.25, tone: 0.12 }); }
    // pans on a rack against the left wall, a pendant over the table, a lamp by the far wall, a lemon tree, a chair
    sm.add(GEO.box(1, 1, 30), { pos: [X1 - 1.4, 34, 292], ...IRON }); for (let k = 0; k < 6; k++) { const r = 2.2 + (k % 3) * 0.5, z = 280 + k * 5; sm.add(GEO.cyl(0.12, 0.12, 4, 3), { pos: [X1 - 2.2, 31.5, z], c: 0x1a1414 }); sm.add(GEO.cyl(r, r * 0.85, 0.6, 10), { pos: [X1 - 2.6, 29 - r, z], rot: [0, 0, PI / 2], ...COPPERP, e: 0.3 }); }
    pendant([tx, 36, tz], 10, 1.6); pendant([18, 40, 308], 8, 1.2);
    potPlant(sm, fo, [-28, 0, 306], 3.4, rd, 'green'); for (let i = 0; i < 30; i++) sm.add(GEO.ico(0.7, 0), { pos: [-28 + (rd() - 0.5) * 8, 12 + rd() * 8, 306 + (rd() - 0.5) * 8], c: 0xf0c820, r: 0.4, e: 0.1 });
    bake.push({ p: [0, 30, 290], c: warm, k: 0.6, rad: 46 });
    // the courtyard's far wall: C's ground floor
  }
  // C: the row behind the courtyard (fronts face -z, the alley), climbing; D further up the hill; their roofs, chimneys, aerials
  { const C = wall('S', 320), D = wall('S', 400);
    front(C, -90, -20, 176, { pal: CREAM, brick: 0.72, pale: 0.76, seed: 101, cols: [-72, -40], G: 46, plinth: true, wins: (i, j) => (j === 1 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : {}) });
    front(C, -20, 40, 196, { pal: SALMON, brick: 0.7, pale: 0.74, seed: 102, cols: [-6, 26], G: 46, plinth: true, wins: (i, j) => (j === 0 && i === 0 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 2 ? { kind: 'lit', shut: 'open', bal: true } : {}) });
    front(C, 40, 110, 164, { pal: TERRA, brick: 0.72, pale: 0.76, seed: 103, cols: [58, 90], G: 46, wins: (i, j) => (j === 1 && i === 0 ? { kind: 'lit', shut: 'half', bal: true } : {}) });
    tileRoof(C, -90, -20, 176, 36, 14, 6, 11); tileRoof(C, -20, 40, 196, 36, 14, 6, 12); tileRoof(C, 40, 110, 164, 36, 14, 6, 13);
    chimney(-60, 186, 350, 14, true); chimney(10, 206, 346, 13, true); chimney(76, 174, 352, 12); aerial(-36, 190, 344, 22); aerial(24, 210, 350, 18); dish(-10, 200, 332, 0.4, 3.8); dish(60, 170, 334, 0.6, 3.4);
    front(D, -140, -50, 224, { pal: OCHRE, brick: 0.8, pale: 0.8, seed: 111, cols: [-124, -96, -68], G: 70, cell: 7, cornice: true, wins: () => ({ kind: rd() < 0.55 ? 'lit' : 'dark', pots: 0, sill: true }) });
    front(D, -50, 30, 246, { pal: ROSE, brick: 0.8, pale: 0.8, seed: 112, cols: [-34, -8, 16], G: 80, cell: 7, wins: () => ({ kind: rd() < 0.55 ? 'lit' : 'dark', pots: 0, sill: true, bal: rd() < 0.3 }) });
    front(D, 30, 130, 216, { pal: CREAM, brick: 0.8, pale: 0.8, seed: 113, cols: [46, 76, 106], G: 70, cell: 7, wins: () => ({ kind: rd() < 0.5 ? 'lit' : 'dark', pots: 0, sill: true }) });
    tileRoof(D, -140, -50, 224, 34, 12, 6, 14); tileRoof(D, -50, 30, 246, 34, 12, 6, 15); tileRoof(D, 30, 130, 216, 34, 12, 6, 16);
    chimney(-100, 232, 430, 14); chimney(-14, 254, 426, 13, true); chimney(70, 224, 430, 12); aerial(-70, 232, 424, 20); aerial(50, 224, 424, 18);
    // the side walls of the rows that show between them
    sideWall(wall('L', 40), 320, 360, 196, SALMON, 104); sideWall(wall('R', -20), 320, 360, 196, SALMON, 105); sideWall(wall('L', 110), 320, 360, 164, TERRA, 106);
  }
  // the back rows either side, over the alley's roofs (they close the skyline): plain fronts, tiled roofs
  { /** a plain block with a gable roof along z, its wall towards the alley plastered with a few windows */
    const block = (x0, x1, z0, z1, H, pal, sd, rise = 20) => {
      const xm = (x0 + x1) / 2, F = x0 > 0 ? wall('L', x0) : wall('R', x1);
      front(F, z0, z1, H, { pal, brick: 0.8, pale: 0.8, seed: sd, G: 50, st: 46, cell: 8, cornice: false, wins: () => ({ kind: rd() < 0.5 ? 'lit' : 'dark', pots: 0, shut: rd() < 0.5 ? 'closed' : null }) });
      const ov = 4, ya = H + 1, yr = H + rise, c = 0x8a3f2a;
      for (const [xe, s2] of [[x0 - ov, -1], [x1 + ov, 1]]) far.quad([xe, ya, z0 - ov], [xm, yr, z0 - ov], [xm, yr, z1 + ov], [xe, ya, z1 + ov], { c, r: 0.8, tone: 0.12, face: [xe + s2 * 50, yr + 60, (z0 + z1) / 2] });
      for (const z of [z0, z1]) far.tri([x0, H, z], [xm, yr - 0.5, z], [x1, H, z], { c: pal[2], r: 0.95, tone: 0.06, face: [xm, H, z + (z === z0 ? -50 : 50)] });
      chimney(xm + (rd() - 0.5) * 20, H + rise * 0.4, z0 + 20 + rd() * (z1 - z0 - 40), 14, sd % 3 === 0); if (rd() < 0.6) aerial(xm, yr, (z0 + z1) / 2 + 10, 16);
    };
    block(105, 160, -130, 40, 172, CREAM, 121); block(102, 160, 40, 205, 160, OCHRE, 122); block(150, 210, 205, 330, 188, ROSE, 123);
    block(-160, -78, -130, 0, 168, OCHRE, 124); block(-170, -86, 0, 140, 176, CREAM, 125); block(-170, -90, 140, 300, 184, TERRA, 126);
    // the dead end behind the door: a house across the alley
    front(wall('N', -200), -40, 40, 150, { pal: OCHRE, brick: 0.7, pale: 0.76, seed: 131, cols: [-20, 20], G: 46, plinth: true });
  }

  // ================================================================== THE SCAFFOLD on L2: standards, ledgers, transoms, braces, couplers;
  // three steel stair flights with timber treads and lattice handrails; plank landings with toe boards and guard rails; the tarp
  {
    const T = (a, c, r = 0.34) => tube(sm, a, c, r, 0x8e9096, 6, { m: 0.75, r: 0.38, tone: 0.1, hue: 0.1 });
    const cpl = (p) => sm.add(GEO.box(1.1, 1.1, 1.1), { pos: p, c: 0x4a4c52, m: 0.6, r: 0.5, tone: 0.1 });
    const XO = S.x0 + 0.6, XI = S.x1 - 0.4, ZS = [S.z0, 76, 112, 136, 164, S.z1], LV = [0, 22.5, 45, 67.5, 90, 112.5, 135], TOP = 135 + 14;
    for (const z of ZS) for (const x of [XO, XI]) { T([x, 0, z], [x, TOP, z]); sm.add(GEO.box(2.4, 0.4, 2.4), { pos: [x, 0.2, z], c: 0x3a3c40 }); }
    for (const y of LV.slice(1)) for (const x of [XO, XI]) { T([x, y, S.z0], [x, y, S.z1]); }
    for (const y of [45, 90, 135]) for (const z of ZS) { if (z > S.fz0 && z < S.fz1) { cpl([XO, y, z]); cpl([XI, y, z]); continue; } T([XO - 1, y, z], [S.x1 + 0.6, y, z]); cpl([XO, y, z]); cpl([XI, y, z]); }
    T([XO, TOP - 4, S.z0], [XO, TOP - 4, S.z1]);
    // the façade braces: diagonals on the outer face, bay by bay
    for (let i = 0; i < ZS.length - 1; i++) for (let j = 0; j < 3; j++) { const ya = j * 45, yb = ya + 45, [za, zb] = (i + j) % 2 ? [ZS[i], ZS[i + 1]] : [ZS[i + 1], ZS[i]]; T([XO - 0.7, ya + 2, za], [XO - 0.7, yb - 2, zb], 0.3); }
    // ties into the wall
    for (const y of [40, 85, 130]) for (const z of [94, 166]) T([XI, y, z], [S.x1 + 1.2, y, z], 0.25);
    // landings and decks: planks with toe boards; guard rails
    const deck = (x0, x1, z0, z1, y) => {
      for (let x = x0; x < x1 - 0.2; x += 3.3) { const xb = Math.min(x1, x + 3.2); let z = z0 - (((x * 7) | 0) % 3) * 4; while (z < z1 - 0.2) { const za = Math.max(z0, z), zb = Math.min(z1, z + 30 + (((x + z) * 3) | 0) % 14); sm.add(GEO.box(xb - x - 0.12, 0.55, zb - za - 0.1), { pos: [(x + xb) / 2, y + 0.28, (za + zb) / 2], c: [0x9a7448, 0x8a6640, 0xa88052, 0x7a5a38][(((x + z) * 1.3) | 0) & 3], r: 0.85, tone: 0.18 }); z = zb; } }
    };
    const toe = (ax, az, bx, bz, y) => { const len = Math.hypot(bx - ax, bz - az); sm.add(GEO.box(0.35, 2.4, len), { pos: [(ax + bx) / 2, y + 1.4, (az + bz) / 2], rot: [0, Math.atan2(bx - ax, bz - az), 0], c: 0x8a6640, r: 0.85, tone: 0.16 }); };
    const rail = (ax, az, bx, bz, y) => { T([ax, y + 7, az], [bx, y + 7, bz], 0.3); T([ax, y + 13.5, az], [bx, y + 13.5, bz], 0.3); };
    // the landings: north (z fz1..fz1+land) at 45 and 135, south (z0..fz0) at 90; the top deck at 135 runs on to the end; a work deck at 45 and 90 beyond the stair
    const LN0 = S.fz1, LN1 = S.fz1 + S.land, LS0 = S.z0 + 2, LS1 = S.fz0;
    deck(S.x0, S.x1, LN0, LN1, 45); deck(S.x0, S.x1, LN0, S.z1, 135); deck(S.x0, S.x1, LS0, LS1, 90); deck(S.x0, S.x1, LN1, S.z1, 45); deck(S.x0, S.x1, LN1, S.z1, 90);
    for (const y of [45, 90, 135]) { const zA = y === 90 ? LS0 : LN0, zB = y === 90 ? LS1 : S.z1; toe(S.x0 + 0.2, zA, S.x0 + 0.2, zB, y); rail(XO - 0.7, zA, XO - 0.7, zB, y); }
    toe(S.x0, S.z1 - 0.2, S.x1, S.z1 - 0.2, 135); rail(S.x0, S.z1 - 0.6, S.x1, S.z1 - 0.6, 135);
    // the flights: stringers, timber treads, handrails with lattice; 1 and 3 at xa (+z), 2 at xb (-z)
    const flight = (xc, y0, zLow, zHigh) => {
      const n = 16, rise = 45 / n, dz = (zHigh - zLow) / n, hw = 4.9;
      for (const s of [-1, 1]) { const x = xc + s * (hw + 0.35); sm.add(GEO.box(0.5, 2.6, Math.hypot(zHigh - zLow, 45) + 2), { pos: [x, y0 + 22.5 - 0.6, (zLow + zHigh) / 2], rot: [-Math.atan2(45, zHigh - zLow), 0, 0], c: 0x5a5c62, m: 0.6, r: 0.45, tone: 0.1 }); }
      for (let i = 0; i < n; i++) { const z = zLow + (i + 0.5) * dz + (zHigh > zLow ? 0 : 0), y = y0 + (i + 1) * rise; sm.add(GEO.box(hw * 2, 0.7, Math.abs(dz) * 0.92), { pos: [xc, y - 0.35, z], c: [0x9a7448, 0x8a6640, 0xa88052][i % 3], r: 0.85, tone: 0.18 }); sm.add(GEO.box(hw * 2, 0.3, 0.3), { pos: [xc, y - 0.15, z + dz * 0.46], c: 0x4a4c52, m: 0.6, r: 0.4 }); }
      // handrails: posts every 4 steps, the rail, the lattice between
      for (const s of [-1, 1]) {
        const x = xc + s * (hw + 0.7), Pt = (k) => [x, y0 + k * 45, zLow + (zHigh - zLow) * k], up = 13;
        const k0 = 0.02, k1 = 0.98; T([...Pt(k0)].map((v, q) => v + (q === 1 ? up : 0)), [...Pt(k1)].map((v, q) => v + (q === 1 ? up : 0)), 0.32);
        T([...Pt(k0)].map((v, q) => v + (q === 1 ? 6.5 : 0)), [...Pt(k1)].map((v, q) => v + (q === 1 ? 6.5 : 0)), 0.22);
        for (let k = 0; k <= 4; k++) { const p = Pt(k0 + (k1 - k0) * k / 4); T(p, [p[0], p[1] + up, p[2]], 0.3); }
        for (let k = 0; k < 8; k++) { const a = Pt(k0 + (k1 - k0) * k / 8), c = Pt(k0 + (k1 - k0) * (k + 1) / 8); T([a[0], a[1] + 1, a[2]], [c[0], c[1] + up - 1, c[2]], 0.13); T([a[0], a[1] + up - 1, a[2]], [c[0], c[1] + 1, c[2]], 0.13); }
      }
    };
    flight(S.xa, 0, S.fz0, S.fz1); flight(S.xb, 45, S.fz1, S.fz0); flight(S.xa, 90, S.fz0, S.fz1);
    // the gate onto the roof: a gap in the parapet at z 150..168 with a plank over the cornice; the access ladder's head on the top deck
    sm.add(GEO.box(5.2, 0.6, 15), { pos: [35.4, 135.6, A.route.gz], c: 0x9a7448, r: 0.85, tone: 0.18 });
    // the tarp (printed with the bay at night, the volcano) on the outer face, a sheet of netting further up
    { const tb = new FB(552), x = S.x0 - 1.4, z0 = 160, z1 = 190, y0 = 52, y1 = 86, N = 6;
      for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const za = z0 + i * (z1 - z0) / N, zb = za + (z1 - z0) / N, ya = y1 - j * (y1 - y0) / 4, yb = ya - (y1 - y0) / 4, bw = (z, y) => x - 0.6 * Math.sin((z - z0) * 0.3) * Math.sin((y - y0) / (y1 - y0) * PI) - 0.25 * Math.sin(y * 0.4 + z * 0.2);
        tb.quad([bw(za, ya), ya, za], [bw(zb, ya), ya, zb], [bw(zb, yb), yb, zb], [bw(za, yb), yb, za], { c: 0xffffff, r: 0.8, tone: 0.06, uv: [[i / N, 1 - j / 4], [(i + 1) / N, 1 - j / 4], [(i + 1) / N, 1 - (j + 1) / 4], [i / N, 1 - (j + 1) / 4]], face: [x - 50, (ya + yb) / 2, (za + zb) / 2] }); }
      tarps.push(tb); for (const [y, z] of [[y1, z0], [y1, z1], [y0, z0], [y0, z1], [y1, (z0 + z1) / 2]]) sm.add(GEO.box(0.6, 1.4, 0.6), { pos: [x + 0.2, y, z], c: 0x1a1a1a }); }
    // what is on the decks: a builder's lamp (it lights the scaffold), buckets, a bag of cement, a wheelbarrow's tub, planks
    const workLamp = (x, y, z) => { sm.add(GEO.box(3, 2.4, 1.2), { pos: [x, y + 6, z], c: 0x2a2a2a }); sm.add(GEO.box(2.6, 2, 0.3), { pos: [x, y + 6, z - 0.7], c: 0xfff0c8, e: 8 }); T([x, y, z + 0.4], [x, y + 5, z + 0.4], 0.2); glow([x, y + 6, z - 1], 16, lin(0xffc080), 0.18); glow([x, y + 6, z - 1], 4, lin(0xfff0d0), 0.3); bake.push({ p: [x - 1, y + 5, z - 4], c: lin(0xffc890), k: 2.0, rad: 18 }, { p: [x - 6, y - 10, z - 10], c: warm, k: 0.4, rad: 30 }); practicals.push({ x: x + OX - 2, y: y + 4, z: z + OZ - 4, color: 0xffd8a0, intensity: 300, flicker: 0, keep: true, group: 'alley' }); };
    workLamp(30, 90, 180); workLamp(31, 135, 186);
    // festoon bulbs strung along the inner standards: they light the flights (the reference's scaffold glows)
    for (const y of [40, 85, 130]) { let p0 = null; for (let z = S.z0 + 4; z <= S.z1 - 4; z += 9) { const p = [XI - 0.6, y - 1.6 * Math.sin((z - S.z0) / 9 * PI) ** 2, z]; if (p0) tube(sm, p0, p, 0.1, 0x141216, 3); p0 = p;
      sm.add(GEO.ico(0.42, 0), { pos: [p[0], p[1] - 0.7, p[2]], c: 0xffd890, e: 9 }); glow([p[0], p[1] - 0.7, p[2]], 2.4, lin(0xffc070), 0.35); if ((z - S.z0) % 18 < 9) bake.push({ p: [p[0] - 3, p[1] - 3, p[2]], c: lampC, k: 0.75, rad: 13 }); }
      practicals.push({ x: XI - 3 + OX, y: y - 3, z: (S.z0 + S.z1) / 2 + OZ, color: 0xffc080, intensity: 160, flicker: 0.03, keep: true, group: 'alley' }); }
    for (const [x, y, z, c] of [[16, 45, 170, 0x2a4a8a], [20, 45, 176, 0x8a8a84], [26, 90, 46, 0x2a4a8a], [30, 135, 190, 0xb85a24]]) { sm.add(GEO.lathe([[0, 0], [1.6, 0], [2, 3.6], [2.05, 3.8]], 8), { pos: [x, y + 0.6, z], c, r: 0.6, tone: 0.12 }); }
    sm.add(GEO.cbox(6, 2.6, 4.2, 0.8), { pos: [27, 46.8, 190], rot: [0, 0.3, 0], c: 0xd8ccb0, r: 0.9, tone: 0.1 }); sm.add(GEO.cbox(6, 2.6, 4.2, 0.8), { pos: [27.5, 49.2, 190.5], rot: [0, 0.1, 0], c: 0xd0c4a8, r: 0.9, tone: 0.1 });
    for (let k = 0; k < 4; k++) sm.add(GEO.box(3.2, 0.5, 40), { pos: [16 + k * 0.4, 91 + k * 0.55, 165], rot: [0, 0.02 * k, 0], c: 0x9a7448, r: 0.85, tone: 0.2 });
  }
  // the laundry line and the chain across the alley (the scaffold's outer standard to R2)
  { const a = [S.x0 + 0.6, 120, 178], c = [-38 + 1, 124, 172];
    cable(a, c, 4, 1, 0.14);
    const N = 9; for (let i = 1; i < N; i++) { const t = (i + 0.5 * rd()) / N, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t - 16 * t * (1 - t), z = a[2] + (c[2] - a[2]) * t, w = 3 + rd() * 3, h = 5 + rd() * 6, col = [0xf4f0ea, 0xe8e0d8, 0x8ab0d8, 0xf0d8d0, 0xd8483a][(rd() * 5) | 0];
      ds.quad([x - w / 2, y, z - w * 0.15], [x + w / 2, y, z + w * 0.15], [x + w / 2 + 0.3, y - h, z + w * 0.15 + 0.4], [x - w / 2 + 0.3, y - h * (0.9 + 0.2 * rd()), z - w * 0.15 + 0.4], { c: col, r: 0.9, tone: 0.08, split: 0.1, face: [x, y, z - 40] }); }
    // the chain: links along a catenary, alternately turned
    const a2 = [S.x0 + 0.6, 108, 188], c2 = [-38 + 1, 112, 182], L = 2.8, len = Math.hypot(c2[0] - a2[0], c2[2] - a2[2]), n = Math.round(len / L);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = [a2[0] + (c2[0] - a2[0]) * t, a2[1] + (c2[1] - a2[1]) * t - 14 * 4 * t * (1 - t), a2[2] + (c2[2] - a2[2]) * t], sl = -14 * 4 * (1 - 2 * t) / len; sm.add(GEO.torus(1.15, 0.32, 4, 8), { pos: p, rot: [i % 2 ? PI / 2 : 0, Math.atan2(c2[0] - a2[0], c2[2] - a2[2]) + PI / 2, Math.atan(sl)], scale: [1.5, 1, 1], c: 0x3a3a40, m: 0.85, r: 0.4, tone: 0.15, hue: 0 }); }
    // cables across, high up
    cable([35, 104, 120], [-38, 108, 126], 6, 2, 0.2);      // (under the builders' cable, clear of the man hanging from it) cable([36, 98, 20], [-35, 104, 30], 5, 1, 0.2);
  }

  // ================================================================== the paving: big wet basalt setts (each its own tone and tilt; bevelled near his way), a gutter down the middle
  { const T0 = new THREE.Color(), rdF = rng(909), X0 = -38, X1 = 37, near = (x, z) => z > -70 && z < 225;
    fl.quad([X0, -0.2, -205], [X1, -0.2, -205], [X1, -0.2, 325], [X0, -0.2, 325], { c: 0x14121a, r: 0.5, tone: 0, face: [0, 100, 0] });
    for (let z = -205; z < 322;) {
      const dz = 2.6 + rdF() * 0.9; let x = X0 - rdF() * 3;
      while (x < X1) {
        const dx = 2.8 + rdF() * 1.8, xa = Math.max(X0, x) + 0.12, xb = Math.min(X1, x + dx) - 0.12, za = z + 0.12, zb = Math.min(322, z + dz) - 0.12; x += dx;
        if (xb - xa < 0.4 || (z > 219 && z < 262 && (xa < AR.uc - AR.hw || xb > AR.uc + AR.hw))) continue;
        T0.set(BASALT[(rdF() * BASALT.length) | 0]).multiplyScalar(0.78 + 0.32 * rdF()); if (rdF() < 0.08) T0.lerp(new THREE.Color(0x6a5a50), 0.4);
        const h = () => (rdF() - 0.5) * 0.12, o = { c: T0.clone(), r: rdF() < 0.75 ? 0.06 + 0.08 * rdF() : 0.25 + 0.25 * rdF(), tone: 0.18, split: 0.05, face: [xa, 1e4, za] }, gx = Math.abs((xa + xb) / 2 + 1) < 3 ? -0.25 : 0;
        if (!near(xa, za)) { fl.quad([xa, h() + gx, za], [xa, h() + gx, zb], [xb, h() + gx, zb], [xb, h() + gx, za], o); continue; }
        const hb = 0.1 + 0.06 * rdF() + gx, bv = Math.min(0.55, (xb - xa) * 0.18, (zb - za) * 0.18), e0 = 0.01 + gx;
        const i1 = [xa + bv, hb + h(), za + bv], i2 = [xa + bv, hb + h(), zb - bv], i3 = [xb - bv, hb + h(), zb - bv], i4 = [xb - bv, hb + h(), za + bv], o1 = [xa, e0, za], o2 = [xa, e0, zb], o3 = [xb, e0, zb], o4 = [xb, e0, za];
        fl.quad(i1, i2, i3, i4, o); fl.quad(o1, o2, i2, i1, o); fl.quad(o2, o3, i3, i2, o); fl.quad(o3, o4, i4, i3, o); fl.quad(o4, o1, i1, i4, o);
      }
      z += dz;
    }
    // kerb-like stones along the walls' feet
    for (const [x, z0, z1] of [[35.2, -200, 205], [-35.4, -200, 219]]) fl.add(GEO.cbox(2.6, 0.8, z1 - z0, 0.2), { pos: [x + (x > 0 ? -1.2 : 1.2), 0.3, (z0 + z1) / 2], c: 0x5a5458, r: 0.4, tone: 0.1 });
  }
  // a few things in the alley itself (the game places its own obstacles): a Vespa against the right wall, a bin, a crate of empties, a stray chair
  { const vx = -27, vz = 150; sm.push([vx, 0, vz], [0, 0.15, 0]);
    for (const s of [-8.5, 8.5]) sm.add(GEO.cyl(3.3, 3.3, 2.2, 10), { pos: [0, 3.3, s], rot: [0, 0, PI / 2], c: 0x17171a, tone: 0.05 });
    sm.add(GEO.ico(1, 1), { pos: [0, 8, -5.5], scale: [3.2, 4.2, 6.4], c: 0x7ab8a8, r: 0.3, tone: 0.08 }); sm.add(GEO.box(5.4, 1.6, 9), { pos: [0, 4.6, 0.5], c: 0x7ab8a8, r: 0.3 }); sm.add(GEO.box(7.2, 14, 2.2), { pos: [0, 10, 7.2], rot: [0.22, 0, 0], c: 0x7ab8a8, r: 0.3, tone: 0.08 });
    sm.add(GEO.box(5, 2, 11), { pos: [0, 13, -5], c: 0x2a1c16, tone: 0.1 }); sm.add(GEO.cyl(0.5, 0.5, 9, 5), { pos: [0, 17.4, 8.6], rot: [0, 0, PI / 2], c: 0x2a2a30 }); sm.add(GEO.ico(1.5, 0), { pos: [0, 14.6, 9.6], c: 0xfff0c0, e: 0.6 });
    sm.pop();
    sm.add(GEO.cyl(4, 3.6, 10, 10), { pos: [29, 5, -18], c: 0x3a4a3a, r: 0.5, tone: 0.12 }); sm.add(GEO.cyl(4.3, 4.3, 0.8, 10), { pos: [29, 10.3, -18], c: 0x2a3a2a, r: 0.5 });
    sm.add(GEO.cbox(10, 6, 7, 0.3), { pos: [-28, 3, -20], rot: [0, 0.2, 0], c: 0x2a6a3a, r: 0.6, tone: 0.15 }); for (let k = 0; k < 8; k++) sm.add(GEO.lathe([[0, 0], [0.7, 0], [0.75, 2.7], [0.3, 3.7], [0.28, 4.6]], 6), { pos: [-31 + (k % 4) * 2, 4, -22 + Math.floor(k / 4) * 3], c: k % 3 ? 0x2a4a22 : 0x5a1a1a, r: 0.12 });
    // big leaves by the door (the reference's foreground), a lemon tree in a tub
    potPlant(sm, fo, [30, 0, -88], 3.0, rd, 'green'); for (let i = 0; i < 26; i++) leaf(fo, [30 + (rd() - 0.5) * 6, 10 + rd() * 12, -88 + (rd() - 0.5) * 6], rd() * TAU, 0.2 + rd(), 5 + rd() * 4, rd() < 0.5 ? 0x2f6a26 : 0x3f7a2a, 0.5, 0.04);
    sm.add(GEO.lathe([[0, 0], [4, 0], [4.6, 6], [5, 6.6]], 10), { pos: [-28, 0, 18], c: 0xb05a34, r: 0.85, tone: 0.15 }); sm.add(GEO.cyl(0.6, 0.8, 12, 5), { pos: [-28, 12, 18], c: 0x5a3a24 }); for (let i = 0; i < 60; i++) leaf(fo, [-28 + (rd() - 0.5) * 12, 18 + rd() * 9, 18 + (rd() - 0.5) * 12], rd() * TAU, rd() * 1.5, 2.2 + rd() * 1.2, 0x2f6a26, 0.45, 0.03); for (let i = 0; i < 16; i++) sm.add(GEO.ico(0.55, 0), { pos: [-28 + (rd() - 0.5) * 11, 18 + rd() * 8, 18 + (rd() - 0.5) * 11], scale: [1, 1.25, 1], c: 0xc8a020, r: 0.4, e: 0.02 });
  }

  // ================================================================== lights of the windows; the alley's general warm bounce; the moon's wash is in the shade
  for (const [F, uc, v0, Wd, Ht, k] of lit) {
    bake.push({ p: F.map(uc, v0 + Ht * 0.6, -3), c: winC, k: 0.9 * k, rad: 7 }, { p: F.map(uc, v0 - 2, 5), c: warm, k: 0.35 * k, rad: 12 });
    glow(F.map(uc, v0 + Ht * 0.55, 1), 16 + 4 * k, lin(0xff9a40), 0.07 * k);
    if (v0 < 80 && wet.length < 22) wetL(F.map(uc, v0 + Ht * 0.6, -1), 3.5, lin(0xffa050), 0.9 * k);
  }
  bake.push({ p: [0, 10, -60], c: warm, k: 0.22, rad: 70 }, { p: [0, 12, 60], c: warm, k: 0.18, rad: 70 }, { p: [0, 14, 180], c: warm, k: 0.16, rad: 70 }, { p: [0, 30, 270], c: warm, k: 0.3, rad: 50 });
  // the arch's glow seen down the alley; a haze of warm light low in the alley
  glow([AR.uc, 18, A.roofB.z0 + 8], 60, lin(0xff9a50), 0.1); glow([0, 14, -50], 80, lin(0xff9050), 0.035); glow([10, 30, 120], 100, lin(0xff9060), 0.03);

  // ================================================================== bake + assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), matFloor = makeFacetMaterial({ wet: true });
  matFloor.envMapIntensity = M.floorEnv;
  const root = new THREE.Group(); root.name = 'alleySet'; root.visible = false;
  const meshes = {
    canvas:awning.mesh(matDS,shade,{cast:false,name:'alAwning'}),
    floor: fl.mesh(matFloor, shade, { cast: false, name: 'alFloor' }), shell: sh.mesh(mat, shade, { cast: false, name: 'alShell' }), small: sm.mesh(mat, shade, { cast: false, name: 'alSmall' }),
    ds: ds.mesh(matDS, shade, { cast: false, name: 'alCloth' }), foliage: fo.mesh(matDS, shade, { cast: false, name: 'alFoliage' }), far: far.mesh(mat, shade, { cast: false, name: 'alFar' }), cable: cb.mesh(mat, shade, { cast: false, name: 'alCable' }),
  };
  const sMat = makeFacetMaterial({ map: signTex() }), tMat = makeFacetMaterial({ map: tarpTex(), side: THREE.DoubleSide });
  meshes.sign = signs[0].mesh(sMat, shade, { cast: false, name: 'alSign' }); meshes.tarp = tarps[0].mesh(tMat, shade, { cast: false, name: 'alTarp' });
  for (const m of Object.values(meshes)) { m.geometry.translate(OX, OY, OZ); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); root.add(m); }
  // Store one weight per canvas vertex. The steel wall rail and front
  // tube remain rigid as the canvas ripples under the mouse.
  const pos=meshes.canvas.geometry.attributes.position;
  const base=Float32Array.from({length:pos.count},(_,i)=>pos.getY(i));
  const weights=Float32Array.from(base,(_,i)=>{
    const dx=pos.getX(i)-OX-A.xR, dz=pos.getZ(i)-OZ-46;
    const u=clamp((dx-.6)/(A.up.awn.d-.6));
    return Math.sin(Math.PI*u)*Math.exp(-.028*dz*dz);
  });
  let last=0;
  const flex=sag=>{
    if(last!==sag){
      for(let i=0;i<pos.count;i++)pos.setY(i,base[i]-sag*weights[i]);
      pos.needsUpdate=true;last=sag;
    }
    return sag*.82;
  };
  // the scaffold, the walls of the near houses and the big props cast the moon's shadows onto the floor and each other? no: the set is baked. Only the characters cast.
  const stats = Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.geometry.attributes.position.count / 3])); stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  // glows (world coordinates: the Rays shader ignores the mesh's matrix)
  const rays = new Rays(glows.length + 8); for (const [p, s, c, k] of glows) rays.glow(W(p), s, c, k); rays.mesh.name = 'alRays'; root.add(rays.mesh);
  // the sky: a dome that rides with the lens (the moon, the stars, the castle on its hill are at infinity)
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex(), fog: false, toneMapped: false, side: THREE.BackSide, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 16, 0, TAU, 0, 105 * PI / 180), skyMat); sky.name = 'alSky'; sky.renderOrder = -10; sky.frustumCulled = false; root.add(sky);
  sky.onBeforeRender = (r, sc, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };
  // smoke from the chimneys: a few soft cards that rise, drift and fade
  const smoke = makeSmoke(smokes.map(W)); root.add(smoke.mesh);
  scene.add(root);

  // ------------------------------------------------------------------ reflections: the alley itself, captured once
  let env = null;
  if (app.gfx?.renderer) {
    const tmp = new THREE.Scene(); tmp.background = new THREE.Color(0x0a0e2a); tmp.add(root); root.visible = true; rays.mesh.visible = false; smoke.mesh.visible = false; sky.position.set(OX, 0, OZ + 60);
    const pm = new THREE.PMREMGenerator(app.gfx.renderer);
    env = pm.fromScene(tmp, 0.02, 0.5, 900, { position: new THREE.Vector3(OX, 16, OZ + 40), size: 128 }).texture; pm.dispose();
    rays.mesh.visible = true; smoke.mesh.visible = true; scene.add(root); root.visible = false;
    for (const m of [mat, matDS, matFloor, sMat, tMat]) m.envMap = env;
  }

  // ------------------------------------------------------------------ in and out (as dining2.js)
  let saved = null;
  const rigPracticals = practicals.map((p) => ({ ...p, color: new THREE.Color(p.color), base: p.intensity, seed: hash(p.x, p.z) * 100, next: 99 }));
  const enter = () => {
    if (saved) return; const L = app.lights, Am = app.ambient, g = app.gfx, kfx = app.kitchen?.fx, cam = app.camera;
    saved = { mood: L?.mood, amood: Am?.mood, fogA: Am?.fogA, fogB: Am?.fogB, bg: scene.background?.clone?.(), env: scene.environment, envI: scene.environmentIntensity, envD: SHADE.envDiffuse.value, setKey: SET.key.value, wg: WET.gain.value, wa: WET.amb.value,
      facet: Object.fromEntries(Object.keys(M.facet).map((k) => [k, FACET_LOOK[k].value])), look: g ? Object.fromEntries(Object.keys(M.grade).map((k) => [k, g.look[k]])) : null, fog: scene.fog ? [scene.fog.color.clone(), scene.fog.density] : null,
      wet: kfx?.wet, prac: L ? L.practicals.slice() : null, far: cam?.far };
    root.visible = true;
    if (L?.setMood) L.setMood(M);
    if (L) { L.practicals.length = 0; L.practicals.push(...rigPracticals); }
    if (kfx) { kfx.wet = wet; if (Am) Am.wetT = 0; }
    if (Am) { Am.mood = M; Am.fogA = new THREE.Color(M.fog[0]); Am.fogB = new THREE.Color(M.fogCorr[0]); }
    if (scene.background?.isColor) scene.background.set(M.bg); else scene.background = new THREE.Color(M.bg);
    if (scene.fog) { scene.fog.color.set(M.fog[0]); scene.fog.density = M.fog[1]; }
    if (env) { scene.environment = env; scene.environmentIntensity = M.envK; }
    SHADE.envDiffuse.value = M.envDiffuse; SET.key.value = M.setKey; WET.gain.value = M.wet; WET.amb.value = M.floorAmb ?? 1;
    for (const k in M.facet) FACET_LOOK[k].value = M.facet[k];
    if (g) Object.assign(g.look, M.grade);
    if (cam) { cam.far = 900; cam.updateProjectionMatrix(); }
  };
  const leave = () => {
    if (!saved) return; const Sv = saved, L = app.lights, Am = app.ambient, g = app.gfx, kfx = app.kitchen?.fx, cam = app.camera; saved = null;
    root.visible = false;
    if (L?.setMood && Sv.mood) L.setMood(Sv.mood);
    if (L && Sv.prac) { L.practicals.length = 0; L.practicals.push(...Sv.prac); }
    if (kfx && Sv.wet) { kfx.wet = Sv.wet; if (Am) Am.wetT = 0; }
    if (Am) { Am.mood = Sv.amood; Am.fogA = Sv.fogA; Am.fogB = Sv.fogB; }
    if (Sv.bg && scene.background?.isColor) scene.background.copy(Sv.bg);
    if (Sv.fog && scene.fog) { scene.fog.color.copy(Sv.fog[0]); scene.fog.density = Sv.fog[1]; }
    scene.environment = Sv.env; scene.environmentIntensity = Sv.envI; SHADE.envDiffuse.value = Sv.envD; SET.key.value = Sv.setKey; WET.gain.value = Sv.wg; WET.amb.value = Sv.wa;
    for (const k in Sv.facet) FACET_LOOK[k].value = Sv.facet[k];
    if (g && Sv.look) Object.assign(g.look, Sv.look);
    if (cam && Sv.far) { cam.far = Sv.far; cam.updateProjectionMatrix(); }
  };
  let time = 0;
  const update = (dt, cam = app.camera) => {
    time += dt; rays.mat.uniforms.time.value = time; smoke.update(dt, time);
    if (cam) sky.position.copy(cam.position);
  };
  const reset = () => { time = 0; };
  const anchors = { ...A, O: [...A.O], W };
  return { root, flex, update, reset, enter, leave, anchors, mood: M, wet, practicals, faceKey: rigPracticals.find((p) => p.faceKey), stats, meshes, env, shade, sky, get entered() { return !!saved; } };
}
/** chimney smoke: soft billboards that rise from each pot, drift with the air, grow and fade (one draw call) */
function makeSmoke(src) {
  const N = 7, n = src.length * N, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4); src.forEach((p, i) => { for (let k = 0; k < N; k++) a.set([p[0], p[1], p[2], k / N + i * 0.37], (i * N + k) * 4); });
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: /* glsl */`attribute vec4 iP; uniform float time; varying vec2 vUv; varying float vA;
      void main(){ float t = fract(iP.w + time * 0.07); vUv = position.xy; vA = sin(3.14159 * t) * (1.0 - t * 0.5);
        vec3 c = iP.xyz + vec3(18.0 * t * t + 2.0 * sin(t * 6.0 + iP.w * 9.0), 26.0 * t, -6.0 * t * t); float s = 3.0 + 11.0 * t;
        vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += vec2(position.x, position.y - 0.5) * s; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying float vA; void main(){ float r = length(vec2(vUv.x, vUv.y - 0.5)) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.8) * vA * 0.32; gl_FragColor = vec4(vec3(0.42, 0.44, 0.58) * a, a); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 25; mesh.name = 'alSmoke';
  return { mesh, update: (dt, t) => { mat.uniforms.time.value = t; } };
}

/** baked light of a vertex: occlusion (the alley's floor by the walls, the walls low down, under balconies and eaves), the lamps and
 *  windows, the moon's cool wash on what faces it (roofs and the upper walls; the alley's floor is in the houses' shadow) */
function makeShade(bake, M) {
  const S0 = M.sun, sl = Math.hypot(...S0), mx = S0[0] / sl, my = S0[1] / sl, mz = S0[2] / sl, moonC = lin(0x9aacff, 0.5), am = M.amb;
  return (P, N, C, B, Rg, i) => {
    const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2], metal = Rg[i + 1] > 0.5;
    const inAlley = x > -38 && x < 38 && z > -205 && z < 322, floor = ny > 0.9 && y < 1;
    let ao = 1;
    if (inAlley) {
      if (floor) ao *= 0.5 + 0.5 * sstep(0, 9, Math.min(x + 37, 36 - x));
      else ao *= 0.62 + 0.38 * sstep(0, 26, y);
    }
    if (y > 100) ao *= 1; // (high up: open sky)
    C[i] *= Math.pow(ao, 1.25); C[i + 1] *= ao; C[i + 2] *= Math.pow(ao, 0.8);
    let br = 0, bg = 0, bb = 0;
    for (const l of bake) {
      const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.rad * l.rad * 16) continue;
      const d = Math.sqrt(d2) || 1, ndl = Math.max(0, (nx * dx + ny * dy + nz * dz) / d), f = l.k * (metal ? 0.06 + 0.9 * ndl * ndl : ndl * 0.85 + 0.15) / (1 + d2 / (l.rad * l.rad)) ** 1.5;
      if (metal) { br += l.c[0] * f; bg += Math.max(l.c[1], l.c[0] * 0.5) * f; bb += Math.max(l.c[2], l.c[0] * 0.25) * f; } else { br += l.c[0] * f; bg += l.c[1] * f; bb += l.c[2] * f; }
    }
    // the moon: on roofs and high walls (in the alley the houses opposite hide it; the higher, the more of it)
    const ndm = nx * mx + ny * my + nz * mz;
    if (ndm > 0) { const vis = inAlley ? sstep(70, 150, y) : sstep(40, 120, y) * 0.8 + 0.2; const f = ndm * vis * (metal ? 1.4 : 1); br += moonC[0] * f; bg += moonC[1] * f; bb += moonC[2] * f; }
    // the sky's cool light from above (tops of things), dimmer down in the alley
    const sky = Math.max(0, ny) * (0.3 + 0.7 * sstep(0, 140, y)) * 0.12;
    br += 0.35 * sky; bg += 0.45 * sky; bb += 0.95 * sky;
    if (metal) { const h = hash(Math.floor(i / 9) * 0.731, 3.3), k = 0.82 + 1.05 * h * h * h; br *= k; bg *= k; bb *= k; }
    B[i] = (br + am[0]) * ao; B[i + 1] = (bg + am[1]) * ao; B[i + 2] = (bb + am[2]) * ao;
  };
}
