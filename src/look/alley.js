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
import { washing } from './washing.js';
import * as THREE from 'three';
import { FB, GEO, rng, sstep, hash, makeFacetMaterial, SET, WET, oven, OVEN as BAKE } from './facet.js';
import { makeFloor, floorStandIn, mirrored, FLOOR } from './floor.js';
import { thrifty } from './proxy.js';
import { LF, useProbes, LIGHT } from '../engine/lightfield.js';
import { tiles, bougainvillea, vine, arch, inArch, IRON } from './room.js';
import { plaster, stone, course, quoins, STONES, STONES_D } from './walls.js';
import { townImage, townTexture, Rays, Blobs, lampCards, goldCards } from './fx.js';
import { SHADE } from '../engine/pbr.js';
import { PAINT } from '../engine/paint.js';
import { FACET_LOOK } from '../engine/charmat.js';
import { MOOD } from './set.js';
import { run as built } from '../engine/util.js';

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
  route: { gz: 149, gate: [141, 157], rx: 52, p0: 185, p1: 198, land: 225, line: { x: 52, y: 121.2 } },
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
  bg: 0x050a26, fog: [0x2d3861, 0.0034], haze: [[-0.22, 0.62, 0.75], 4, [0.055, 0.066, 0.165]], hazeCorr: 0, sun: [-0.22, 0.62, 0.75], keyCol: 0x8ea4ff, keyK: 0.55,
  hemi: [0x4a58b0, 0x3a2230, 0.52], fill: [0xff9a5a, 0.22], fillDir: [0.3, 0.2, -0.9],
  amb: [0.05, 0.038, 0.075], setKey: 0.55, sunPatch: 0.6,
  wet: 2.4, floorAmb: 0.4, floorEnv: 0.7, dent: 0.06, envDiffuse: 0.32, envK: 0.8, skyGain: 1,
  flowerGlow: 0.36, leafGlow: 0.14, curve: [0.5, 1.7, 1.15, 0.85],          // (pools of lamplight, blue night between them: LF.uSetCurve)
  facet: { vary: 0.12, warm: 1.15, violet: 0.5, rim: 0.8 },
  grade: { ...MOOD.grade, lut: 'moon', halo: 1, exposure: 1.42, bloom: 0.42, veil: 2.5, threshold: 1.4, vig: 0.5, shadowTint: [0.88, 0.95, 1.18], highTint: [1.05, 1.0, 0.93], lift: [0.01, 0.01, 0.036] },
};
NIGHT.fogCorr = NIGHT.fog; NIGHT.keyCorr = [NIGHT.keyCol, NIGHT.keyK]; NIGHT.hemiCorr = NIGHT.hemi; NIGHT.ambCorr = NIGHT.amb;

// palettes
const OCHRE = [0xc8945e, 0xd2a06c, 0xbd8a58, 0xd8ac78, 0xc49064];
const SALMON = [0xc8867a, 0xd09484, 0xb97a6c, 0xd8a28e, 0xc28070];
const ROSSO = [0xa65844, 0xb26450, 0x984e3e, 0xbc7058];
export const PESCA = [0xc98c66, 0xd59a76, 0xbc7e5a, 0xdca884, 0xc48460];
const BRUCE = [0xb4683e, 0xc07848, 0xa65a38, 0xcc8c5a, 0xb86e4a];          // the house he climbs: burnt sienna gone pale in patches
const ROSE = [0xc97c78, 0xd48a84, 0xbd706e, 0xdc9a90];
const CREAM = [0xd8c4a0, 0xe0ceac, 0xccb892, 0xe6d6b6];
const TERRA = [0xc0704a, 0xcc7c54, 0xb46642, 0xd48a60];
export const GREENS = [0x40604e, 0x466653, 0x3a5848, 0x4c6c5a];                 // the persiane
export const TRAV = [0xd4c6aa, 0xcabb9e, 0xdccfb4];                            // travertine sills and surrounds
const GALV = { c: 0x565862, m: 0.75, r: 0.38, tone: 0.2, hue: 0.06, mat: 'plain' }, COPPERP = { c: 0xa85c34, m: 0.85, r: 0.36, tone: 0.24, hue: 0.1, mat: 'plain' };      // (pipes: every side of them one long smooth plane)
const TIMBER = [0x8a6440, 0x7a5636, 0x966e48, 0x6c4a2e];

// ================================================================================================ walls
/** a wall plane. side 'L': x = k, faces -x (the alley's left) | 'R': x = k, faces +x | 'S': z = k, faces -z | 'N': z = k, faces +z.
 *  map(u, v, d): u along the wall (z for L / R, x for S / N), v = height, d = out of the wall */
export function wall(side, k) {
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

/** the outline of an arch, from the foot on the left over the top */
export const archLine = (Ar, n = 11) => { const P = [[Ar.uc - Ar.hw, Ar.sill]]; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; P.push([Ar.uc + Math.cos(a) * Ar.hw, Ar.vA + Math.sin(a) * Ar.hw]); } P.push([Ar.uc + Ar.hw, Ar.sill]); return P; };

/** green persiane: one leaf hinged at u = hu (s = +1: it closes towards +u), height v0..v0 + H, wide w, opened by th (0 shut, ~2.9 flat back on the wall) */
export function shutter(b, F, hu, s, v0, w, H, th, d0, col) {
  const ct = Math.cos(th), st = Math.sin(th), m = F.map;
  const P = (t, v, n) => m(hu + s * (t * ct - n * st), v, d0 + t * st + n * ct);
  const fc = P(w / 2, v0 + H / 2, 60), C = new THREE.Color(col), Cl = C.clone().multiplyScalar(1.22), Cd = C.clone().multiplyScalar(0.72);
  const Q = (t0, v0_, t1, v1, n0, n1, c, f = fc) => b.quad(P(t0, v0_, n0), P(t1, v0_, n0), P(t1, v1, n1), P(t0, v1, n1), { c, r: 0.7, tone: 0.1, split: 0.05, mat: 'paint', face: f });
  const fw = 0.8, rail = 1.2;
  Q(0, v0, fw, v0 + H, 0.3, 0.3, C); Q(w - fw, v0, w, v0 + H, 0.3, 0.3, C);             // stiles
  Q(fw, v0, w - fw, v0 + rail, 0.3, 0.3, C); Q(fw, v0 + H - rail, w - fw, v0 + H, 0.3, 0.3, C); Q(fw, v0 + H * 0.46, w - fw, v0 + H * 0.46 + rail * 0.8, 0.3, 0.3, C);
  for (const t of [0, w]) b.quad(P(t, v0, 0.3), P(t, v0 + H, 0.3), P(t, v0 + H, -0.3), P(t, v0, -0.3), { c: Cd, r: 0.7, tone: 0.08, mat: 'paint', face: P(t + (t ? 30 : -30), v0 + H / 2, 0) });
  for (let v = v0 + rail; v < v0 + H - rail - 0.4; v += 1.05) { if (Math.abs(v - (v0 + H * 0.46)) < 0.9) continue; Q(fw, v, w - fw, v + 0.82, -0.12, 0.34, v % 2.1 < 1.05 ? C : Cl); }
  b.quad(P(fw, v0, -0.25), P(w - fw, v0, -0.25), P(w - fw, v0 + H, -0.25), P(fw, v0 + H, -0.25), { c: 0x0e0c10, r: 0.9, tone: 0, face: fc });       // dark behind the slats
}

/** a flower pot at world p (tools/kit/street.py): geraniums, or something green; big ones hold a lemon tree. s: 1 = 3.4 across */
export function potPlant(b, f, p, s, rd, kind = 'red', near = false) {
  const ry = rd() * TAU, q = { pos: p, rot: [0, ry, 0], leaves: f };
  if (kind === 'green' && s >= 1.9) { b.put('floristpot', { ...q, scale: s * 0.44 }); b.put('lemontree', { ...q, pos: [p[0], p[1] + s * 2.3, p[2]], scale: s * 0.34 }); return; }
  if (kind === 'green') { b.put('basil', { ...q, scale: s * 0.72 }); return; }
  b.put(near || s >= 1.5 ? 'geranium' : 'geraniumS', { ...q, scale: s });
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
  for (let i = 0; i < 160; i++) { const px = rd() * W, py = rd() * yOf(8), s = 80 + rd() * 220; poly([[px, py], [px + s, py + (rd() - 0.5) * s * 0.5], [px + (rd() - 0.5) * s, py + s * 0.4]], `rgba(${40 + rd() * 50},${70 + rd() * 70},255,0.016)`); }
  // stars
  for (let i = 0; i < 2600; i++) { const px = rd() * W, py = rd() * yOf(12), s = rd() < 0.06 ? 2.6 : rd() < 0.3 ? 1.6 : 1.1; x.fillStyle = `rgba(${200 + rd() * 55},${215 + rd() * 40},255,${0.25 + rd() * 0.75 * (1 - py / H)})`; x.fillRect(px, py, s, s); }
  // the moon stands over the valley between the two hills of the town: here only its light on the air (the disc is a card of its own: moonTex)
  { const mx = xOf(MOON.phi), my = yOf(MOON.e), R = 300, halo = x.createRadialGradient(mx, my, 10, mx, my, R); halo.addColorStop(0, 'rgba(150,190,255,0.62)'); halo.addColorStop(0.2, 'rgba(104,146,255,0.30)'); halo.addColorStop(0.55, 'rgba(74,104,230,0.10)'); halo.addColorStop(1, 'rgba(40,70,210,0)'); x.fillStyle = halo; x.fillRect(mx - R, my - R, R * 2, R * 2); }
  // clouds lit by the moon: soft banks with bright edges
  const cloud = (cx, cy, w, h, k) => { for (let i = 0; i < 46; i++) { const u = rd() * 2 - 1, px = cx + u * w * 0.62, py = cy + (rd() - 0.5) * h * (1.1 - u * u * 0.7) + u * h * 0.22, r = h * (0.10 + rd() * 0.26) * (1.15 - 0.6 * u * u), sx = 3.4 + rd() * 4.6;      // (long thin veils that the moon catches along their upper edge, not round puffs)
    x.save(); x.translate(px, py); x.rotate(-0.05 + rd() * 0.07); x.scale(sx, 1); const gg = x.createRadialGradient(0, -r * 0.35, r * 0.05, 0, 0, r); gg.addColorStop(0, `rgba(150,172,236,${0.085 * k})`); gg.addColorStop(0.5, `rgba(84,104,188,${0.055 * k})`); gg.addColorStop(1, 'rgba(40,50,130,0)'); x.fillStyle = gg; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); } };
  cloud(xOf(64), yOf(48), 260, 44, 0.9); cloud(xOf(108), yOf(38), 330, 34, 1); cloud(xOf(80), yOf(27), 300, 26, 0.9); cloud(xOf(132), yOf(47), 300, 50, 0.7); cloud(xOf(250), yOf(45), 600, 60, 0.6); cloud(xOf(330), yOf(30), 500, 50, 0.5);
  // the hill: the town in its lamplight, modelled and rendered in Blender (tools/kit/town.py), climbing up behind the end of the alley
  const pic = townImage('hill'); if (pic) { const gg = x.createRadialGradient(xOf(86), yOf(4), 20, xOf(86), yOf(4), 640); gg.addColorStop(0, 'rgba(255,150,90,0.16)'); gg.addColorStop(0.5, 'rgba(200,110,150,0.08)'); gg.addColorStop(1, 'rgba(160,80,160,0)'); x.fillStyle = gg; x.fillRect(xOf(86) - 700, 0, 1400, H); }      // (the town itself is a band of its own before the dome: its light on the air here)
  // (without the picture: a painted hill with a castle on top, lit gold from below)
  if (!pic) {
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
  }
  // low roofs far off in every other direction (behind the lens, the sides)
  for (let i = 0; i < 260; i++) { const phi = rd() * 360, d = ((phi - 86 + 540) % 360) - 180; if (Math.abs(d) < 60) continue; const px = xOf(phi), py = yOf(0.5 + rd() * 3), w = 10 + rd() * 26, h = 6 + rd() * 18; poly([[px, py + 30], [px + w, py + 30], [px + w, py - h], [px, py - h]], '#0e1038'); if (rd() < 0.5) { x.fillStyle = '#ffb050'; x.fillRect(px + rd() * w, py - rd() * h, 2.4, 2.8); } }
  const gl = x.createLinearGradient(0, yOf(14), 0, yOf(-2)); gl.addColorStop(0, 'rgba(255,140,80,0)'); gl.addColorStop(1, 'rgba(255,130,80,0.16)'); x.fillStyle = gl; x.fillRect(0, yOf(14), W, yOf(-2) - yOf(14));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** where the moon stands (phi: the dome's; 90 = the alley's end, more = towards screen-left) and how high, in degrees */
const MOON = { phi: 97, e: 32, r: 2.3 };
/** the moon: a cut stone of light, its seas, its ring of haze */
function moonTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rd = rng(31), R = 112;
  const h = x.createRadialGradient(256, 256, R * 0.9, 256, 256, 254); h.addColorStop(0, 'rgba(190,216,255,0.62)'); h.addColorStop(0.22, 'rgba(140,178,255,0.26)'); h.addColorStop(0.6, 'rgba(110,146,255,0.07)'); h.addColorStop(1, 'rgba(90,120,255,0)'); x.fillStyle = h; x.fillRect(0, 0, 512, 512);
  x.save(); x.beginPath(); x.arc(256, 256, R, 0, TAU); x.clip(); x.fillStyle = '#eef4ff'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const a = rd() * TAU, q = Math.sqrt(rd()) * R, px = 256 + Math.cos(a) * q, py = 256 + Math.sin(a) * q, s = 14 + rd() * 30, v = rd(); x.fillStyle = v < 0.5 ? `rgba(255,255,255,${0.10 + rd() * 0.2})` : `rgba(196,212,246,${0.10 + rd() * 0.2})`; x.beginPath(); for (let k = 0; k < 3; k++) { const b = a + k * 2.1 + rd(); x[k ? 'lineTo' : 'moveTo'](px + Math.cos(b) * s, py + Math.sin(b) * s); } x.fill(); }
  for (const [px, py, s, k] of [[-44, -34, 40, 0.5], [-8, -52, 28, 0.42], [-62, 14, 32, 0.42], [34, -20, 26, 0.38], [48, 20, 20, 0.36], [-14, 40, 24, 0.3], [18, 66, 15, 0.26], [66, -48, 12, 0.3]]) { x.fillStyle = `rgba(136,164,222,${k})`; x.beginPath(); const n = 8; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = s * (0.72 + rd() * 0.5); x[i ? 'lineTo' : 'moveTo'](256 + px + Math.cos(a) * q, 256 + py + Math.sin(a) * q * 0.8); } x.fill(); }
  { const g = x.createRadialGradient(236, 236, R * 0.5, 256, 256, R); g.addColorStop(0, 'rgba(120,150,230,0)'); g.addColorStop(1, 'rgba(120,150,230,0.34)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
  x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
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
/** (a slice at a time: see look/set.js) */
export const buildAlleySet = (game) => built(alleySteps(game));
export function* alleySteps(game) {
  const app = game.app, scene = game.scene, M = NIGHT, rd = rng(4242), [OX, OY, OZ] = A.O;
  const sh = new FB(501), fl = new FB(502), sm = new FB(503), ds = new FB(504), fo = new FB(505), far = new FB(506), cb = new FB(507);     // shell (walls), wet floor, small solid dressing, double-sided (shutters, cloth, awning), foliage, the far rows
  const ground = { ys: [0, 126, 135], list: [] }; sm.ground = ground;
  for (const b of [sh, sm, far, cb]) b.dent = M.dent;
  const bake = [], cards = [], wet = [], practicals = [], glows = [], signs = [], tarps = [];
  const warm = lin(0xffa456), lampC = lin(0xffb466), winC = lin(0xffa04a), deep = lin(0xff8a3a);
  const W = (p) => [p[0] + OX, p[1] + OY, p[2] + OZ], ov = (k, p, i, o) => oven('alley', k, W(p), i, o);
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
    for (const [a0, b0, a1, b1] of [[u0 - fb, v0, u0, v0 + Ht], [u1, v0, u1 + fb, v0 + Ht], [u0 - fb, v0 + Ht, u1 + fb, v0 + Ht + fb + 0.4]]) F.q(b, a0, b0, a1, b1, 0.65, { c: sur, r: 0.88, tone: 0.1, mat: 'stone' });
    for (const [ua, va, ub, vb, fu, fv] of [[u0 - fb, v0, u0 - fb, v0 + Ht + fb + 0.4, -1, 0], [u1 + fb, v0 + Ht + fb + 0.4, u1 + fb, v0, 1, 0], [u0 - fb, v0 + Ht + fb + 0.4, u1 + fb, v0 + Ht + fb + 0.4, 0, 1]]) b.quad(m(ua, va, 0.65), m(ub, vb, 0.65), m(ub, vb, -0.1), m(ua, va, -0.1), { c: new THREE.Color(sur).multiplyScalar(0.8), r: 0.9, tone: 0.06, mat: 'stone', face: m((ua + ub) / 2 + fu * 30, (va + vb) / 2 + fv * 30, 5) });
    // reveal
    const rv = 3.2, rc = 0x6a5a50, mid = m(uc, v0 + Ht / 2, -rv - 5);
    b.quad(m(u0, v0, 0), m(u0, v0 + Ht, 0), m(u0, v0 + Ht, -rv), m(u0, v0, -rv), { c: rc, r: 0.95, tone: 0.06, mat: 'plaster', face: mid }); b.quad(m(u1, v0, 0), m(u1, v0 + Ht, 0), m(u1, v0 + Ht, -rv), m(u1, v0, -rv), { c: rc, r: 0.95, tone: 0.06, mat: 'plaster', face: mid });
    b.quad(m(u0, v0 + Ht, 0), m(u1, v0 + Ht, 0), m(u1, v0 + Ht, -rv), m(u0, v0 + Ht, -rv), { c: 0x4a3e3a, r: 0.95, tone: 0.06, mat: 'plaster', face: mid });
    // what is in the opening
    const kind = w.kind || 'dark', fr = 0x3a2a20, fcol = kind === 'room' ? 0x4a3020 : 0x30241c;
    if (kind === 'room') {               // the open window of a lit kitchen: the room behind, two pendant lamps, copper pans on the wall
      const D = 16, bk = (a, c, d2, e2, col, o = {}) => b.quad(a, c, d2, e2, { c: col, r: 0.9, tone: 0.1, mat: 'plaster', face: m(uc, v0 + Ht / 2, 5), ...o });
      bk(m(u0, v0, -D), m(u1, v0, -D), m(u1, v0 + Ht + 4, -D), m(u0, v0 + Ht + 4, -D), 0xd89a62, { e: 0.55 });
      bk(m(u0, v0, -rv), m(u0, v0 + Ht, -rv), m(u0, v0 + Ht, -D), m(u0, v0, -D), 0xc0804e, { e: 0.4 }); bk(m(u1, v0, -rv), m(u1, v0, -D), m(u1, v0 + Ht, -D), m(u1, v0 + Ht, -rv), 0xc0804e, { e: 0.4 });
      bk(m(u0, v0 + Ht, -rv), m(u0, v0 + Ht, -D), m(u1, v0 + Ht, -D), m(u1, v0 + Ht, -rv), 0x8a5a3a, { e: 0.25 }); bk(m(u0, v0, -rv), m(u1, v0, -rv), m(u1, v0, -D), m(u0, v0, -D), 0x6a4a34, { e: 0.2 });
      for (const [du, dv] of [[-2.4, 13], [2.6, 11]]) { sm.add(GEO.cyl(0.08, 0.08, Ht - dv + 2, 3), { pos: m(uc + du, v0 + (Ht + dv) / 2 + 1, -9), c: 0x1a1414 }); sm.put('lamp', { pos: m(uc + du, v0 + dv - 1.2, -9), scale: 0.62 }); glow(m(uc + du, v0 + dv - 1.2, -9), 6, lin(0xffc070), 0.5); bake.push({ p: m(uc + du, v0 + dv - 2, -9), c: lampC, k: 1.0, rad: 7 }); }
      for (const [du, dv, r] of [[-3.6, 6, 1.6], [0.3, 4.5, 1.9], [3.8, 6.5, 1.4]]) sm.put(r > 1.7 ? 'skillet' : 'saucepan', { pos: m(uc + du, v0 + dv + 3, -D + 1.0), rot: r > 1.7 ? [PI / 2, F.yaw, 0] : [0, F.yaw, 0], scale: r / 1.7, k: 1.3 });
      // the casements, swung in
      for (const s of [-1, 1]) { const hu = s < 0 ? u0 + 0.3 : u1 - 0.3, a = 1.15; for (const [t0, t1] of [[0, 0.6], [Wd / 2 - 0.6, Wd / 2]]) { const P = (t, v) => m(hu - s * t * Math.cos(a), v, -rv + 0.2 - t * Math.sin(a)); b.quad(P(t0, v0 + 0.2), P(t1, v0 + 0.2), P(t1, v0 + Ht - 0.2), P(t0, v0 + Ht - 0.2), { c: fcol, r: 0.7, tone: 0.1, mat: 'wood', face: m(uc, v0 + Ht / 2, 10) }); } }
      lit.push([F, uc, v0, Wd, Ht, 1.6]);
    } else {
      const glass = kind === 'lit' ? { c: 0xffb45a, e: 1.25, r: 0.3, tone: 0.18, mat: 'plain' } : { c: 0x1e2236, m: 0.4, r: 0.12, tone: 0.14, mat: 'plain' };
      if (kind === 'lit') {
        const lu = 0.3 + 0.4 * rr(), lv = 0.62 + 0.2 * rr(), nu = 4, nv = 6;          // (where its lamp hangs)
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = (i + 0.5) / nu, c = (j + 0.5) / nv, k = Math.exp(-(((a - lu) * 1.5) ** 2 + ((c - lv) * 2.1) ** 2) * 2.2), q = 0.16 + 0.84 * k; F.q(b, u0 + Wd * i / nu, v0 + Ht * j / nv, u0 + Wd * (i + 1) / nu, v0 + Ht * (j + 1) / nv, -rv, { ...glass, c: new THREE.Color(0xc8561c).lerp(new THREE.Color(0xffb858), k), e: 0.35 + 1.25 * q, tone: 0.1, edge: 0 }); }
        for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const e = s < 0 ? u0 : u1, wd = (t) => Wd * (0.17 + 0.2 * Math.abs(t - 0.42) ** 1.3 * 1.6), t0 = j / 4, t1 = (j + 1) / 4, z = -rv + 0.12; b.quad(m(e, v0 + Ht * t0, z), m(e - s * wd(t0), v0 + Ht * t0, z), m(e - s * wd(t1), v0 + Ht * t1, z), m(e, v0 + Ht * t1, z), { c: 0xe8a468, e: 0.42 + 0.2 * t1, r: 0.9, tone: 0.16, mat: 'cloth', face: m(uc, v0 + Ht / 2, 10) }); }      // (lace, lit from behind)
        if (rr() < 0.6) { const x = uc + Wd * 0.18 * (rr() < 0.5 ? -1 : 1), z = -rv + 0.2, dk = { c: 0x2a120c, r: 0.9, tone: 0, mat: 'plain', edge: 0, face: m(uc, v0 + 4, 10) }; b.quad(m(x - 0.8, v0 + 0.8, z), m(x + 0.8, v0 + 0.8, z), m(x + 1.05, v0 + 2.6, z), m(x - 1.05, v0 + 2.6, z), dk); for (const [du, h] of [[-1.2, 4.2], [-0.2, 5.4], [1.1, 4.6]]) b.quad(m(x + du * 0.2, v0 + 2.6, z), m(x + du + 0.7, v0 + h * 0.8, z), m(x + du, v0 + h, z), m(x + du - 0.6, v0 + h * 0.75, z), dk); }
        lit.push([F, uc, v0, Wd, Ht, 1]); }
      else F.q(b, u0, v0, u1, v0 + Ht, -rv, glass);
      for (const du of [-Wd / 2 + 0.5, 0, Wd / 2 - 0.5]) F.box(sm, uc + du, v0 + Ht / 2, -rv + 0.5, du ? 1 : 0.8, Ht, 0.7, { c: fr, r: 0.7, tone: 0.1, mat: 'wood' }, 0.1);
      for (const dv of [0.5, Ht * 0.45, Ht - 0.5]) F.box(sm, uc, v0 + dv, -rv + 0.5, Wd, 0.7, 0.7, { c: fr, r: 0.7, tone: 0.1, mat: 'wood' }, 0.1);
    }
    // persiane
    if (w.shut) {
      const col = w.green ?? GREENS[(rr() * GREENS.length) | 0], th = w.shut === 'closed' ? 0.02 : w.shut === 'half' ? 1.75 + 0.3 * rr() : 2.75 + 0.25 * rr();
      for (const s of [1, -1]) shutter(ds, F, s > 0 ? u0 - 0.2 : u1 + 0.2, s, v0, Wd / 2 + 0.15, Ht, w.shut === 'closed' ? 0.02 : th * (s > 0 ? 1 : 0.97), w.shut === 'closed' ? -0.3 : 0.4, col);
    }
    // sill / balcony
    if (w.bal) {
      const bw = Wd + 12, bd = 9, bv = v0 - 1;
      F.box(sh, uc, bv - 0.9, bd / 2, bw, 1.8, bd, { c: TRAV[1], r: 0.85, tone: 0.12, jit: 0.1, mat: 'stone' });
      for (const du of [-bw / 2 + 2.5, bw / 2 - 2.5]) F.box(sh, uc + du, bv - 3.4, 2.6, 2, 3.4, 5, { c: TRAV[0], r: 0.88, tone: 0.12, mat: 'stone' });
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
      F.box(sh, uc, v0 - st / 2, sd / 2 - 0.4, sw, st, sd, { c: TRAV[(rr() * 3) | 0], r: 0.86, tone: 0.12, jit: 0.08, mat: 'stone' });
      if (big) for (const du of [-sw / 2 + 2, sw / 2 - 2]) { F.box(sh, uc + du, v0 - st - 2.2, 2.4, 2.4, 4.4, 4.8, { c: TRAV[2], r: 0.88, tone: 0.14, mat: 'stone' }); F.box(sh, uc + du, v0 - st - 5.2, 1.2, 2.4, 1.6, 2.4, { c: TRAV[1], r: 0.88, tone: 0.14, mat: 'stone' }); }
      if (w.pots) for (let i = 0; i < w.pots; i++) potPlant(sm, fo, m(uc - sw / 2 + 2.5 + (i + 0.5) * (sw - 5) / w.pots, v0, sd * 0.5), big ? 1.25 : 0.9, rr, i % 2 ? 'green' : 'red');
    }
  };
  /** a house front: stone at the foot (stone: how high), painted plaster above it with islands of brick (flake), windows on a grid of storeys, courses, a cornice; o: { pal, seed, G, st, cols, wins(i, j) -> spec | null, stone, spal, flake, quoins: [[0 | 1 (which end), how high]], cell } */
  const ring = (F, Ar, o) => { sh.face = F.out(Ar.uc, Ar.vA); arch(sh, F.map, Ar, { pal: STONES, ...o }); sh.face = null; };
  const front = (F, U0, U1, H, o) => {
    const G = o.G ?? 46, st = o.st ?? 44, ops = [], specs = [];
    const cols = o.cols || (() => { const n = Math.max(1, Math.round((U1 - U0) / 30)); return Array.from({ length: n }, (_, i) => U0 + (i + 0.5) * (U1 - U0) / n); })();
    for (let j = 0; ; j++) {
      const base = G + j * st; if (base + 30 > H) break;
      cols.forEach((uc, i) => { const sp = o.wins ? o.wins(i, j, uc, base) : {}; if (sp === null) return; const w = { uc, v0: base + 11, kind: rd() < 0.42 ? 'lit' : 'dark', shut: rd() < 0.75 ? (rd() < 0.6 ? 'open' : rd() < 0.5 ? 'half' : 'closed') : null, sill: true, pots: rd() < 0.45 ? 2 : 0, ...sp }; specs.push(w); ops.push({ uc: w.uc, hw: (w.W || 11) / 2 + 1.7, sill: w.v0 - 0.2, vA: w.v0 + (w.H || 19) + 2.2, rect: true }); });
    }
    for (const d of o.doors || []) ops.push(d);
    const holes = ops.filter((p) => p.rect).map((p) => [p.uc - p.hw + 0.9, p.sill > 0 ? p.sill + 0.1 : -1, p.uc + p.hw - 0.9, p.vA - 0.9]), arcs = ops.filter((p) => !p.rect), keep = arcs.length ? (u, v, m2 = 0) => !arcs.some((p) => inArch(u, v, p, m2 - 0.9)) : null;
    const avoid = specs.map((w) => { const q = (w.W || 11) / 2 + (w.shut ? 7.6 : 3); return [w.uc - q, w.v0 - 6, w.uc + q, w.v0 + (w.H || 19) + 4]; }), sb = o.stone ?? 0, near = (o.cell || 5) < 6.5;
    if (sb > 0) stone(sh, F, U0, U1, 0, sb, { holes, keep, pal: o.spal, seed: o.seed + 3 });
    const streaks = specs.map((w) => ({ u: w.uc, w: (w.W || 11) / 2 + 1, v: w.v0 - 2, len: 22 }));
    plaster(sh, F, U0, U1, sb, H, { pal: o.pal, holes, keep, seed: o.seed, streaks, cell: o.cell || 5.6, flake: o.flake ?? (near ? 0.9 : 0), avoid });
    // string courses: on top of the stone, over the ground floor; the cornice at the eave; corner stones
    const cu = [...holes, ...arcs.map((p) => [p.uc - p.hw - 1, -1, p.uc + p.hw + 1, p.vA + p.hw + 1])]; if (sb > 0) course(sh, F, U0, U1, sb + 0.5, 1.7, 1.5, { holes: cu, pal: STONES_D, seed: o.seed });
    if (sb < G - 8) course(sh, F, U0, U1, G - 1.2, 1.6, 1.3, { holes: cu, seed: o.seed + 1 });
    for (const [q, d] of o.quoins || []) quoins(sh, F, q ? U1 : U0, q ? -1 : 1, sb > 0 ? sb + 1.4 : 0, d || H - 4, { seed: o.seed + 5 + q });
    if (o.cornice !== false) { F.box(sh, (U0 + U1) / 2, H - 2.6, 0.8, U1 - U0, 2.2, 1.8, { c: 0xb49a78, r: 0.88, tone: 0.1, mat: 'stone' }); F.box(sh, (U0 + U1) / 2, H - 0.8, 1.7, U1 - U0 + 1, 1.8, 3.6, { c: 0xa88e6e, r: 0.88, tone: 0.1, mat: 'stone' }); }
    for (const w of specs) windowAt(F, w);
    return { specs };
  };
  /** a pitched roof of coppi behind an eave: the eave along the front at height H (out ov), the slope rising away to the ridge (run in, rise up) */
  const tileRoof = (F, U0, U1, H, run, rise, ov = 6, seed = 1) => {
    const r2 = rng(seed), slope = rise / run, cw = 2.7, rowL = 4.6, m = F.map, yAt = (d) => H + 1.2 + (-d) * slope;      // d: out of the wall (negative = in over the house)
    const dTop = -run, dBot = ov, nrow = Math.ceil((dBot - dTop) / rowL);
    const tc = (k) => new THREE.Color([0x9a4a30, 0x8a3f2a, 0xa8583a, 0x7c3a28, 0xb4643e][k % 5]).multiplyScalar(0.8 + 0.35 * r2());
    for (let r = 0; r < nrow; r++) {
      const da = dBot - r * rowL, db = Math.max(dTop, da - rowL);
      far.quad(m(U0, yAt(da), da), m(U1, yAt(da), da), m(U1, yAt(db), db), m(U0, yAt(db), db), { c: 0x4a2a22, r: 0.8, tone: 0.06, mat: 'clay', face: m((U0 + U1) / 2, H + 300, 0) });
      for (let u = U0 + (r & 1) * 0.3; u < U1 - cw * 0.5; u += cw) {
        const c = tc((u * 7 + r * 3) | 0), up = [0, 1, 0], ua = u, ub = Math.min(U1, u + cw * 0.92), um = (ua + ub) / 2, h = 0.85, lift = 0.35;
        const A1 = m(ua, yAt(da) + lift, da), B1 = m(um, yAt(da) + lift + h, da), C1 = m(ub, yAt(da) + lift, da), A2 = m(ua + 0.15, yAt(db), db), B2 = m(um, yAt(db) + h * 0.8, db), C2 = m(ub - 0.15, yAt(db), db);
        far.quad(A1, B1, B2, A2, { c, r: 0.7, tone: 0.14, mat: 'clay', edge: 0, face: m(ua - 40, yAt(da) + 60, (da + db) / 2) }); far.quad(B1, C1, C2, B2, { c: c.clone().multiplyScalar(0.82), r: 0.7, tone: 0.14, mat: 'clay', edge: 0, face: m(ub + 40, yAt(da) + 60, (da + db) / 2) });
        if (r === 0) far.tri(A1, C1, B1, { c: 0x2a1410, r: 0.9, face: F.out(um, H) });
        void up;
      }
    }
    // the gutter and the fascia under the eave, the ridge tiles, the gables
    F.box(sm, (U0 + U1) / 2, yAt(ov) - 0.4, ov + 0.7, U1 - U0, 1.3, 1.4, GALV, 0.3);
    F.box(sh, (U0 + U1) / 2, H - 2.3, ov / 2, U1 - U0, 1.6, ov, { c: 0x3a2a24, r: 0.9, tone: 0.1 });
    far.add(GEO.cyl(1.1, 1.1, U1 - U0, 6), { pos: m((U0 + U1) / 2, yAt(dTop) + 0.6, dTop), rot: F.side === 'L' || F.side === 'R' ? [PI / 2, 0, 0] : [0, 0, PI / 2], c: 0x8a3f2a, r: 0.75, tone: 0.16 });
    for (const u of [U0, U1]) far.tri(m(u, H, 0.1), m(u, yAt(dTop), dTop), m(u, H, dTop), { c: 0x9a8070, r: 0.95, tone: 0.08, mat: 'plaster', face: m(u + (u === U0 ? -50 : 50), H, dTop / 2) });
    return { yAt };
  };
  const roofs = [];
  /** a flat roof terrace: tiles, a parapet with a coping round the given edges ('front' along the façade, or explicit world segments) */
  const terrace = (x0, x1, z0, z1, y, edges, rdT) => {
    roofs.push({ rects: [[OX + x0, OZ + z0, OX + x1, OZ + z1]], y: OY + y, place: 'alley', map: 1 + roofs.length, kind: 'tile', tile: y < 130 ? 4.3 : 5.4, org: [OX + x0 + 0.4, OZ + z0], pal: [0xb0694a, 0x94533c, 0xbf7e5a, 0x7e4636], joint: 0x2a1c1c, vary: 0.42, tilt: 1.1, polish: 0.86, wet: 0.7, mirror: 0.95, deep: 0.6, name: 'alRoof' + roofs.length });      // (real floors, wet from the evening's rain: they mirror the strings of lamps and the moon)
    for (const [ax, az, bx, bz, h] of edges) {
      const len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, yaw = Math.atan2(bx - ax, bz - az);
      sh.add(GEO.box(2.4, h, len), { pos: [cx, y + h / 2, cz], rot: [0, yaw, 0], c: 0xc8a08a, r: 0.92, tone: 0.1, mat: 'plaster' });
      sm.add(GEO.cbox(3.4, 0.9, len + 1, 0.2), { pos: [cx, y + h + 0.45, cz], rot: [0, yaw, 0], c: 0x74564e, r: 0.86, tone: 0.12, jit: 0.06, mat: 'stone' });
    }
  };
  /** an end wall / side wall of a house (plain plaster, a few small windows) */
  const sideWall = (F, U0, U1, H, pal, seed, wins = []) => { const r = front(F, U0, U1, H, { pal, seed, cols: wins, cornice: false, wins: () => ({ shut: 'closed', sill: true, pots: 0, kind: 'dark' }), G: 60, st: 50, cell: 6 }); return r; };
  /** a chimney: a plastered stack with a little tiled hood */
  const chimney = (x, y, z, h = 14, smoke = false) => {
    far.add(GEO.cbox(4.4, h, 4.4, 0.2), { pos: [x, y + h / 2, z], c: [0xc89a7a, 0xb88a6a, 0xd0a888][(rd() * 3) | 0], r: 0.95, tone: 0.12, jit: 0.15, mat: 'plaster' });
    far.add(GEO.cbox(5.6, 0.8, 5.6, 0.2), { pos: [x, y + h + 0.4, z], c: 0x8a7a6a, r: 0.9, tone: 0.1 });
    for (const s of [-1, 1]) far.add(GEO.box(0.7, 2.6, 0.7), { pos: [x + s * 2.2, y + h + 2.1, z + s * 2.2], c: 0x7a6a5a, tone: 0.1 });
    far.add(GEO.cone(4.4, 2.6, 4), { pos: [x, y + h + 4.6, z], rot: [0, PI / 4, 0], c: 0x8a3f2a, r: 0.8, tone: 0.14 });
    if (smoke) smokes.push([x, y + h + 5, z]);
  };
  const smokes = [];
  const aerial = (x, y, z, h = 16) => { far.add(GEO.cyl(0.18, 0.22, h, 4), { pos: [x, y + h / 2, z], ...GALV }); for (let i = 0; i < 4; i++) { const w = 8 - i * 1.5; far.add(GEO.box(w, 0.18, 0.18), { pos: [x, y + h - 1 - i * 1.6, z], rot: [0, 0.4, 0], ...GALV }); } far.add(GEO.box(0.18, 0.18, 6), { pos: [x, y + h - 3, z], rot: [0, 0.4, 0], ...GALV }); };
  const dish = (x, y, z, yaw, r = 3.6) => {          // a pressed tin bowl with a rim, its arm from the lower edge with the eye in front of it, a clamp and a post
    const e = 0.62, k = 0.3, c = [x, y, z], ax = [Math.sin(yaw) * Math.cos(e), Math.sin(e), Math.cos(yaw) * Math.cos(e)], dn = [Math.sin(yaw) * Math.sin(e), -Math.cos(e), Math.cos(yaw) * Math.sin(e)], at = (a, d) => c.map((v, q) => v + ax[q] * a * r + dn[q] * d * r);
    const rod = (a, b, w, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); sm.add(GEO.cyl(w, w, L, 5), { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [Math.acos(d[1] / L), Math.atan2(d[0], d[2]), 0], ...o }); };
    sm.add(GEO.lathe([[0, -0.16 * r], [r * 0.34, -0.13 * r], [r * 0.7, 0.02 * r], [r, 0.2 * r], [r * 1.03, 0.25 * r], [r * 0.97, 0.26 * r], [r * 0.66, 0.1 * r], [r * 0.32, -0.01 * r], [0, -0.04 * r]], 14), { pos: c, rot: [PI / 2 - e, yaw, 0], c: 0x8e8a92, m: 0.25, r: 0.42, tone: 0.12, mat: 'plain' });
    rod(at(0.2, 0.98), at(0.98, 0.3), 0.13, GALV); rod(at(0.98, 0.3), at(0.8, 0.22), 0.34, { c: 0x5c5a66, r: 0.6, tone: 0.1, mat: 'plain' }); rod(at(0.1, 0), [x - ax[0] * r * k, y - 0.5, z - ax[2] * r * k], 0.3, GALV); sm.add(GEO.cyl(0.26, 0.3, 5.4, 6), { pos: [x - ax[0] * r * k, y - 2.4, z - ax[2] * r * k], ...GALV });
  };
  /** a drainpipe down a wall from (u, top) to the ground, with collars, an offset at the cornice, a shoe at the foot */
  const drainpipe = (F, u, top, o = {}) => {
    const r = o.r ?? 1.25, mat = o.mat ?? GALV, m = F.map, d = r + 0.9, bot = o.bot ?? 0;
    sm.add(GEO.cyl(r, r, top - 6 - bot - 5, 8), { pos: m(u, (top - 6 + bot + 5) / 2, d), ...mat });
    sm.add(GEO.cyl(r, r, 7, 8), { pos: m(u, top - 3.5, d + 1.6), rot: F.side === 'L' ? [0, 0, 0.45] : F.side === 'R' ? [0, 0, -0.45] : F.side === 'S' ? [-0.45, 0, 0] : [0.45, 0, 0], ...mat });       // the swan-neck out to the gutter
    sm.add(GEO.cyl(r * 1.5, r, 2.4, 8), { pos: m(u, top - 0.4, d + 3.2), ...mat });
    for (let v = bot + 9; v < top - 8; v += 17) sm.add(GEO.cyl(r * 1.18, r * 1.18, 1.2, 8), { pos: m(u, v, d), ...mat, c: 0x3c3d46 });
    for (let v = bot + 12; v < top - 8; v += 34) F.box(sm, u, v, d / 2, 0.7, 0.7, d, IRON, 0.1);
    // the shoe: an elbow out onto the paving
    sm.add(GEO.cyl(r, r, 5, 8), { pos: m(u, bot + 4.5, d), ...mat }); sm.add(GEO.cyl(r, r, 4, 8), { pos: m(u, bot + 1.6, d + 1.6), rot: F.side === 'L' ? [0, 0, -1.0] : F.side === 'R' ? [0, 0, 1.0] : F.side === 'S' ? [1.0, 0, 0] : [-1.0, 0, 0], ...mat });
    sm.add(GEO.cyl(r * 1.2, r * 1.2, 1.4, 8), { pos: m(u, bot + 7.5, d), ...mat, c: 0x3c3d46 });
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
  const wash = (a, c, h, col, q0, what) => washing(ds, sm, a, c, h, col, q0, what);
  /** a wall lantern on a curly iron bracket: wall point (u, v) on F, hangs out by `out` */
  const lantern = (F, u, v, out = 6, k = 1.7) => {
    const m = F.map, ir = { ...IRON, c: 0x1c1a20, mat: 'iron' }, p = m(u, v - 1.5, out), [x, y, z] = p, q = 1.18;
    sm.push(p, [0, F.yaw, 0], q); sm.put('lantern', { rot: [0, 0.2, 0], e: 1.25 }); sm.pop();
    F.box(sm, u, v + 3.2, out / 2, 0.5, 0.5, out, ir, 0.1); F.box(sm, u, v + 3.2, 0.3, 2.0, 4.2, 0.6, ir, 0.15); for (const [d, dy, r, a] of [[0.5, 0.9, 1.35, 0], [0.34, 1.5, 0.7, PI]]) sm.add(GEO.torus(r, 0.15, 4, 12, PI * 1.55), { pos: m(u, v + 3.2 - dy, out * d - 0.6), rot: [0, F.yaw + PI / 2, a], ...ir });
    bake.push({ p: [x, y, z], c: lampC, k: k * 1.4, rad: 9 }, { p: m(u, v - 6, out * 0.5), c: lampC, k: k * 0.7, rad: 26 }, { p: [x, 3, z], c: warm, k: k * 0.25, rad: 30 });
    ov('lantern', p, k, { r: 1.2 }); cards.push({ x: x + OX, y: y - 1.9 + OY, z: z + OZ, w: 1.9, h: 3.9, c: [7, 3.4, 0.95] });
    glow(p, 13, lin(0xffa040), 0.24 * k); glow(p, 4.2, lin(0xffd090), 0.5 * k);
    wetL(p, 2.2, lin(0xffa040), 2.4 * k / 1.7);
    practicals.push({ x: x + OX, y: y - 2 + OY, z: z + OZ, color: 0xffb877, intensity: 260 * k, flicker: 0.08, keep: true, group: 'alley' });
  };
  /** a pendant / bulkhead lamp at a world point (under an arch, a balcony) */
  const pendant = (p, drop = 6, k = 1.4) => {
    const [x, y, z] = p; sm.add(GEO.cyl(0.1, 0.1, drop, 3), { pos: [x, y + drop / 2 + 2.6, z], c: 0x161418, mat: 'iron' }); sm.put('lamp', { pos: [x, y, z], rot: [0, 0.4, 0], scale: 0.9 });
    bake.push({ p: [x, y - 1, z], c: lampC, k: k * 1.3, rad: 10 }, { p: [x, y - 16, z], c: warm, k: k * 0.5, rad: 26 });
    ov('pendant', [x, y - 0.6, z], k, { r: 0.9 }); cards.push({ x: x + OX, y: y - 1.4 + OY, z: z + OZ, w: 1.8, h: 2.2, c: [7, 3.4, 0.95] });
    glow([x, y - 0.6, z], 12, lin(0xffa040), 0.24 * k); glow([x, y - 0.6, z], 3.6, lin(0xffd090), 0.5 * k);
    wetL([x, y, z], 2.2, lin(0xffa040), 2.2 * k / 1.4);
    practicals.push({ x: x + OX, y: y - 3 + OY, z: z + OZ, color: 0xffb877, intensity: 220 * k, flicker: 0.05, keep: true, group: 'alley' });
  };
  /** a string of bulbs from a to c; the pole it hangs from; a candle in a jar (the rats' feast, and the roof before it) */
  const bulbs = (a, c, sag, n) => { let p0 = a; for (let i = 1; i <= n * 2; i++) { const t = i / (n * 2), p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (c[2] - a[2]) * t]; tube(sm, p0, p, 0.08, 0x141216, 3); p0 = p; if (!(i & 1)) continue;
      sm.add(GEO.cyl(0.16, 0.2, 0.4, 5), { pos: [p[0], p[1] - 0.2, p[2]], c: 0x1c1a1c }); sm.add(GEO.ico(0.44, 0), { pos: [p[0], p[1] - 0.72, p[2]], c: 0xffb45a, e: 8 }); ov('bulb', [p[0], p[1] - 0.8, p[2]], 1.5, { r: 0.5 }); glow([p[0], p[1] - 0.72, p[2]], 3.2, lin(0xffa040), 0.4); cards.push({ x: p[0] + OX, y: p[1] - 0.72 + OY, z: p[2] + OZ, w: 0.75, h: 1.1, c: [7, 3.6, 1.1] }); if (i % 4 === 1) bake.push({ p: [p[0], p[1] - 4, p[2]], c: lampC, k: 0.7, rad: 14 }); } };
  const poleOn = (Y, x, z, h) => { sm.add(GEO.cyl(0.34, 0.42, h, 6), { pos: [x, Y + h / 2, z], c: 0x7a5636, r: 0.85, tone: 0.18, mat: 'wood' }); sm.add(GEO.cbox(2.2, 1.1, 2.2, 0.15), { pos: [x, Y + 0.55, z], c: TRAV[0], mat: 'stone' }); return [x, Y + h - 0.4, z]; };
  const cand = (x, y, z, s) => { sm.put('candlejar', { pos: [x, y, z], scale: s, e: 2.2 }); glow([x, y + 1.6 * s, z], 5 * s, lin(0xffa448), 0.34); cards.push({ x: x + OX, y: y + 0.9 * s + OY, z: z + OZ, w: 1.3 * s, h: 1.7 * s, c: [5, 2.3, 0.6] }); ov('bulb', [x, y + 1.7 * s, z], 1.6, { r: 0.4 }); bake.push({ p: [x, y + 2.4, z - 2], c: lampC, k: 0.7, rad: 9 }); };
  /** an air-conditioner on brackets, a fan behind a grille (F: wall, (u, v) its centre) */
  const aircon = (F, u, v) => {
    sm.put('aircon', { pos: F.map(u, v, 0), rot: [0, F.yaw, 0] });
  };
  /** bougainvillea / a vine on a wall: spread along it, thick out of it (the helpers spread in world x / z) */
  const along = (F) => F.side === 'L' || F.side === 'R';
  const bougie = (F, u, v, d, n, spread, drop, thick = 2.6, ps = 1.6) => { const p = F.map(u, v, d); along(F) ? bougainvillea(fo, p[0], p[1], p[2], n, thick, drop, spread, rd, M.flowerGlow, ps) : bougainvillea(fo, p[0], p[1], p[2], n, spread, drop, thick, rd, M.flowerGlow, ps); };
  const vineW = (F, u, v, d, n, spread, drop, thick = 1.4, r2 = rd) => { const p = F.map(u, v, d); along(F) ? vine(fo, p[0], p[1], p[2], n, thick, drop, spread, r2, M.leafGlow) : vine(fo, p[0], p[1], p[2], n, spread, drop, thick, r2, M.leafGlow); };
  const ebox = (F, u, v, w = 4.6, h = 6.2) => { sm.put('fusebox', { pos: F.map(u, v, 0), rot: [0, F.yaw, 0], scale: [w / 5, h / 6.6, 0.95] }); F.box(sm, u, v - h / 2 - 3, 0.6, 0.9, 6, 0.9, { c: 0x2a2a2a, mat: 'iron' }, 0.1); };

  yield;
  // ================================================================== LEFT: L0, L1 (the trattoria), L2 (the scaffold house)
  const L0 = Lw(37), L1 = Lw(36), L2 = Lw(35);
  front(L0, -200, -130, 140, { pal: CREAM, seed: 11, stone: 13, cols: [-180, -150], G: 46 });
  // the trattoria's back: old stone to the first floor, warm ochre above; the back door (an arch), the lantern, the sign; bougainvillea over it
  const DOOR = { uc: A.door.z, hw: A.door.hw, sill: 0, vA: A.door.vA };
  front(L1, -130, 46, 150, { pal: OCHRE, seed: 21, stone: 46, quoins: [[1, 146]], cols: [-112, -82, -52, -22, 8, 34], G: 48, doors: [{ ...DOOR, hw: DOOR.hw + 3.2 }],
    wins: (i, j) => (j === 0 && i === 4 ? { kind: 'lit', shut: 'open', sill: 'corbel', pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'half', bal: true, pots: 3 } : j === 0 && i === 5 ? null : j === 1 && i === 2 ? { kind: 'dark', shut: 'open', bal: true } : {}) });
  ring(L1, DOOR, { ring: 3.8, depth: 4.5, proud: 0.9, n: 11, seed: 31 });
  { // the door: one leaf of old planks swung in, the trattoria's back kitchen lit behind (shelves, pans, steam)
    const m = L1.map, D = 30, u0 = DOOR.uc - DOOR.hw, u1 = DOOR.uc + DOOR.hw, top = DOOR.vA + DOOR.hw;
    const room = (a, b2, c, d2, col, e) => sh.quad(a, b2, c, d2, { c: col, e, r: 0.9, tone: 0.1, mat: 'plaster', face: m(DOOR.uc, 12, 10) });
    room(m(u0 - 4, 0, -D), m(u1 + 6, 0, -D), m(u1 + 6, top + 6, -D), m(u0 - 4, top + 6, -D), 0xc88a5a, 0.4);
    room(m(u0, 0, -4.5), m(u0, top, -4.5), m(u0 - 4, top + 6, -D), m(u0 - 4, 0, -D), 0xa87048, 0.28); room(m(u1, 0, -4.5), m(u1 + 6, 0, -D), m(u1 + 6, top + 6, -D), m(u1, top, -4.5), 0xa87048, 0.28);
    room(m(u0, 0.05, -4.5), m(u1, 0.05, -4.5), m(u1 + 6, 0.05, -D), m(u0 - 4, 0.05, -D), 0x8a5a3e, 0.35);
    for (let i = 0; i < 3; i++) { sm.add(GEO.box(17, 0.6, 3), { pos: m(DOOR.uc + 2, 12 + i * 7, -D + 1.6), rot: [0, L1.yaw, 0], c: 0x5a3a24, r: 0.8, mat: 'wood' }); for (let k = 0; k < 6; k++) sm.put(['green', 'crock', 'oil', 'jar', 'wine', 'jug'][(k * 5 + i * 2) % 6], { pos: m(DOOR.uc - 5.4 + k * 3.1, 12.3 + i * 7, -D + 1.7), rot: [0, L1.yaw + k, 0], scale: 0.95, k: 1.2 }); }
    for (let k = 0; k < 4; k++) sm.put('saucepan', { pos: m(DOOR.uc - 4 + k * 3.2, 31, -9 - k), rot: [0, L1.yaw + 0.4 * k, 0], scale: 1.1 - k * 0.1, k: 1.25 });
    // (v56: the leaf is the game's - shut, until the chef bursts it open: game/alley.js)
    bake.push({ p: m(DOOR.uc, 16, -12), c: deep, k: 1.5, rad: 16 }, { p: m(DOOR.uc, 4, 8), c: warm, k: 1.3, rad: 18 }, { p: m(DOOR.uc, 2, 24), c: warm, k: 0.55, rad: 30 });
    ov('door', m(DOOR.uc, 24, -12), 1, { r: 2.5 }); glow(m(DOOR.uc, 14, -6), 34, lin(0xff9a40), 0.12); wetL(m(DOOR.uc, 14, -2), 7, lin(0xffa050), 1.4);
    practicals.push({ x: m(DOOR.uc, 0, 0)[0] - 9 + OX, y: 27, z: DOOR.uc + OZ, color: 0xffa860, intensity: 170, flicker: 0.12, keep: true, group: 'alley' });
    practicals.push({ x: m(DOOR.uc, 0, 0)[0] - 15 + OX, y: OY + 19, z: DOOR.uc - 8 + OZ, color: 0xffb27a, intensity: 0, flicker: 0.05, keep: true, group: 'alley', faceKey: true });      // (v56: the lantern's light on the chef's face at the door - up only while he rants)
    // a step of worn stone at the threshold, a crate of empties and a bin by the door
    sh.add(GEO.cbox(6, 1.4, DOOR.hw * 2 + 3, 0.3), { pos: m(DOOR.uc, 0.7, 2), c: 0x94846e, r: 0.7, tone: 0.12, mat: 'stone' });
  }
  lantern(L1, DOOR.uc + 23, 40, 6.5, 2.0);
  { // the street sign: glazed tile on the wall between the door and the lantern
    const m = L1.map, u0 = DOOR.uc + 8, u1 = DOOR.uc + 21, v0 = 30, v1 = 38.2;
    sm.add(GEO.cbox(0.9, v1 - v0 + 1, u1 - u0 + 1, 0.3), { pos: m((u0 + u1) / 2, (v0 + v1) / 2, 0.4), c: 0x8a8278, r: 0.8, mat: 'stone' });
    const sb = new FB(551, true); sb.quad(m(u0, v0, 0.95), m(u1, v0, 0.95), m(u1, v1, 0.95), m(u0, v1, 0.95), { c: 0xffffff, r: 0.35, tone: 0, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], face: L1.out((u0 + u1) / 2, v0) });
    signs.push(sb);
  }
  bougie(L1, DOOR.uc + 14, 62, 3, 900, 15, 26, 3.2, 1.1); bougie(L1, DOOR.uc - 12, 58, 2.5, 420, 10, 18, 2.6, 1.0); vineW(L1, DOOR.uc + 6, 56, 2.2, 40, 12, 24, 1.6);
  drainpipe(L1, 43, 150, { mat: COPPERP, r: 1.0 }); ebox(L1, 38, 22); cable(L1.map(38, 28, 1), L1.map(38, 148, 1), 0, 3, 0.2);
  cable(L1.map(-130, 58, 1), L1.map(46, 60, 1), 2, 2, 0.24);
  lantern(L1, -100, 42, 6, 1.4);
  tileRoof(L1, -130, 46, 150, 50, 20, 7, 3); chimney(70, 162, -100, 16, true); chimney(76, 160, -20, 12); aerial(64, 165, -60, 18);

  // L2: dusty salmon, flaking to brick; its windows behind the scaffold; a flat roof terrace (the way across)
  const L2f = front(L2, 46, 194, 135, { pal: SALMON, seed: 41, stone: 13, quoins: [[0, 130]], cols: [62, 94, 126, 156, 180], G: 45, st: 45, cornice: true,
    wins: (i, j) => (j === 2 && i === 4 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'open', sill: 'corbel', pots: 2 } : { shut: rd() < 0.5 ? 'closed' : 'open', pots: 0 }) });
  void L2f;
  { const R = A.roofL2, G = A.route.gate; terrace(R.x0, R.x1, R.z0, R.z1, R.y, [[R.x0 + 1.2, 46, R.x0 + 1.2, G[0], 4], [R.x0 + 1.2, G[1], R.x0 + 1.2, R.z1, 4], [R.x0, R.z1 - 1.2, 100, R.z1 - 1.2, 1.2], [R.x0, 47.2, 100, 47.2, 4]], rng(77)); }
  { const R = A.route, y0 = A.roofL2.y, L2p = Math.hypot(R.p1 - R.p0, 2.6), a = Math.atan2(2.6, R.p1 - R.p0);       // the builders' plank over the parapet: his springboard
    for (const dx of [-1.6, 1.6]) sm.add(GEO.box(3.1, 0.6, L2p), { pos: [R.rx + dx, y0 + 1.6, (R.p0 + R.p1) / 2], rot: [-a, 0, 0], c: dx < 0 ? 0x966e48 : 0x8a6440, r: 0.85, tone: 0.2, mat: 'wood' });
    sm.add(GEO.box(6.6, 0.7, 0.9), { pos: [R.rx, y0 + 0.5, R.p0 + 1.2], c: 0x7a5a38 }); }
  chimney(70, 135, 90, 14, true); chimney(84, 135, 178, 11); aerial(86, 135, 130, 20); dish(58, 141, 120, -2.2, 3.4);
  // what people keep on a roof, all of it by the walls, well away from the way across: the week's washing on its line, pots, a crate of tomatoes set out to dry, a stool
  { const y = A.roofL2.y, r = rng(6143), X = 39.4, za = 161, zb = 189.4, H = 12.6, sag = 0.9, at = (z) => y + H - 0.35 - 4 * sag * ((z - za) / (zb - za)) * (1 - (z - za) / (zb - za));
    for (const z of [za, zb]) { sm.add(GEO.cyl(0.3, 0.38, H, 6), { pos: [X, y + H / 2, z], c: 0x7a5636, r: 0.85, tone: 0.18, mat: 'wood' }); sm.add(GEO.box(3.2, 0.4, 0.4), { pos: [X, y + H - 0.2, z], c: 0x6a4a2e, r: 0.85, tone: 0.18, mat: 'wood' }); sm.add(GEO.cbox(1.9, 0.9, 1.9, 0.14), { pos: [X, y + 0.45, z], c: TRAV[0], mat: 'stone' }); }
    cable([X, y + H - 0.2, za], [X, y + H - 0.2, zb], sag, 1, 0.09);
    for (const [z0, z1, h, col, what] of [[162.6, 168.2, 7.4, 0xe8dfd0, 'sheet'], [169.4, 172.8, 5.8, 0xdcd0c0, 'shirt'], [174.0, 177.0, 6.4, 0xe8dfd0, 'towel'], [178.2, 183.8, 7.8, 0xe0c4b8, 'sheet'], [184.8, 187.8, 6.8, 0xe8dfd0, 'johns']]) wash([X, at(z0), z0], [X, at(z1), z1], h, col, r(), what);
    sm.put('basket', { pos: [42.4, y, 176.2], rot: [0, 0.8, 0], scale: 0.95 }); sm.add(GEO.ico(1.5, 1), { pos: [42.4, y + 1.7, 176.2], scale: [1.15, 0.5, 0.95], c: 0xe8dfd0, r: 0.9, tone: 0.16, jit: 0.1, mat: 'cloth' });
    potPlant(sm, fo, [44.0, y, 190.2], 1.12, r, 'red', true); potPlant(sm, fo, [41.6, y, 187.4], 1.35, r, 'green');
    sm.put('crate', { pos: [60.6, y, 188.8], rot: [0, 0.22, 0], scale: [1.15, 0.82, 1.0] }); sm.put('tomatoes', { pos: [59.6, y + 2.5, 188.9], rot: [0, 1.1, 0], scale: 0.9, leaves: fo }); sm.put('tomatoes', { pos: [61.9, y + 2.5, 188.4], rot: [0, 2.6, 0], scale: 0.8, leaves: fo });
    potPlant(sm, fo, [75.6, y, 189.8], 1.2, r, 'pink', true); potPlant(sm, fo, [84.6, y, 190.2], 0.95, r, 'red', true); potPlant(sm, fo, [79.8, y, 190.4], 1.25, r, 'green');      // (none nearer: the lens leaves the roof between them and the crate)
    // somebody lives up here: bulbs over the washing and along the chimney, candles by the pots, on the stool and on the parapet (all of it outside his way and the lens's)
    for (const z of [za, zb]) sm.add(GEO.cyl(0.24, 0.28, 3.2, 6), { pos: [X, y + H + 1.5, z], c: 0x7a5636, r: 0.85, tone: 0.18, mat: 'wood' });
    bulbs([X, y + H + 2.9, za], [X, y + H + 2.9, zb], 1.5, 6); { const p = poleOn(y, 82.4, 154, 14), q = poleOn(y, 81.2, 191, 13); bulbs(p, [82, y + 11.6, 178], 1.7, 5); bulbs([82, y + 11.6, 178], q, 1.0, 3); }
    cand(46.6, y, 187.6, 0.9); cand(44.6, y, 172.2, 0.8); cand(74.6, y, 187.2, 0.95); cand(77.4, y, 171.4, 0.85); cand(46.4, y + 2.1, 192.8, 0.75); cand(73, y + 2.1, 192.8, 0.8); cand(79.2, y + 2.1, 192.8, 0.65);
    potPlant(sm, fo, [79.4, y, 174.2], 1.3, r, 'red', true); potPlant(sm, fo, [80.6, y, 180.6], 2.1, r, 'green'); sm.put('stool', { pos: [75.4, y, 182.6], rot: [0, 0.5, 0], scale: 0.95 }); sm.put('bucket', { pos: [76.6, y, 177.6], rot: [0, 1.2, 0], scale: 0.9 });
  }
  drainpipe(L2, 191, 135, { r: 1.1 });
  // the slot between L2 and B (its walls, seen from the roofs)
  { const z0 = A.gap.z0, z1 = A.gap.z1, N = wall('N', z0); plaster(sh, N, 35, 100, 0, 135, { pal: [0x5e4e52, 0x54454a, 0x68575a, 0x5a4a50], seed: 43, cell: 6, flake: 1 }); fl.quad([35, 0.1, z0], [100, 0.1, z0], [100, 0.1, z1], [35, 0.1, z1], { c: 0x1a1618, r: 0.5, face: [60, 100, 212] });
    // laundry lines across the slot (the chef ends up on one), a lamp on a bracket down in it
    const Ln = A.route.line;
    for (const [x, y, sag] of [[Ln.x, Ln.y, 2.2], [Ln.x + 13, Ln.y - 43, 1.8], [Ln.x - 9, Ln.y - 69, 2]]) {
      cable([x, y, z0 + 0.4], [x, y, z1 - 0.4], sag, 1, 0.14); N.box(sm, x, y + 0.6, 0.3, 1.2, 1.2, 0.6, IRON, 0.1); wall('S', z1).box(sm, x, y + 0.6, 0.3, 1.2, 1.2, 0.6, IRON, 0.1);
      for (let i = 0; i < 4; i++) { if (x === Ln.x && i === 1) continue; if (x === Ln.x && i !== 3) { for (let k = 0; k < 5; k++) rd(); continue; }      // (the chef's line: room for him between the washing - the same draws, nothing hung)
        const za = z0 + 3 + i * 5.2 + rd() * 1.2, w = 3 + rd() * 1.6, h = 5 + rd() * 6, yy = y - sag * 4 * ((za + w / 2 - z0) / (z1 - z0)) * (1 - (za + w / 2 - z0) / (z1 - z0)), col = [0xe8dfd0, 0xdcd0c0, 0x7a98c0, 0xe0c4b8, 0xb83c34][(rd() * 5) | 0];
        wash([x, yy, za], [x, yy, za + w], h, col, rd(), x === Ln.x ? 'shirt' : null); }
    }
    lantern(N, 64, 60, 4.5, 0.9);
  }

  yield;
  // ================================================================== RIGHT: R0, R1 (the red house), R2
  const R0 = Rw(-37), R1 = Rw(-35), R2 = Rw(-38);
  front(R0, -200, -100, 140, { pal: ROSSO, seed: 51, stone: 13, cols: [-182, -150, -118], G: 46, doors: [{ uc: -134, hw: 7, sill: 0, vA: 24 }] });
  const RD = { uc: -134, hw: 7, sill: 0, vA: 24 }; ring(R0, RD, { ring: 2.8, depth: 3, proud: 0.7, n: 9, seed: 52 });
  sh.poly(archLine(RD, 9).map((p) => R0.map(p[0], p[1], -2.9)), { c: 0x3a2418, r: 0.8, tone: 0.1, mat: 'wood', face: R0.out(-134, 12) });
  lantern(R0, -116, 44, 6, 1.3);
  tileRoof(R0, -200, -100, 140, 46, 18, 6, 5); chimney(-70, 150, -150, 14); aerial(-62, 156, -110, 16); dish(-44, 146, -90, 2.0, 3.2);
  // R1: deep red, flaking to brick and old pale plaster; the big drainpipe; the lit kitchen window with its sill on corbels; cables,
  // the meter box, the air-conditioner; a doorway under the red-and-white awning
  const R1f = front(R1, -100, 110, 142, { pal: BRUCE, seed: 61, stone: 13, flake: 1.25, quoins: [[1, 138], [0, 138]], cols: [-80, -48, -18, 22, 50, 84], G: 48, st: 46,
    doors: [{ uc: 50, hw: 8, sill: 0, vA: 26, rect: true }],
    wins: (i, j) => (j === 0 && i === 2 ? { kind: 'room', shut: 'open', sill: 'corbel', pots: 3, W: 13, H: 22, green: 0x2c6a44 } : j === 0 && i === 4 ? null : j === 0 && i === 3 ? { kind: 'dark', shut: 'closed' } : j === 1 && i === 2 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 1 && i === 4 ? { kind: 'lit', shut: 'half', bal: true } : j === 1 && i === 5 ? { kind: 'dark', shut: 'closed', sill: true, pots: 0 } : j === 0 && i === 5 ? { kind: 'lit', shut: 'half', sill: true, pots: 2 } : {}) });
  void R1f;
  { // the doorway under the awning: a plank door, a step, a small lamp; the awning on iron arms
    const m = R1.map, u0 = 42, u1 = 58;
    R1.q(sh, u0, 0, u1, 26, -2.4, { c: 0x4a3020, r: 0.85, tone: 0.18, mat: 'wood' }); for (let u = u0 + 2; u < u1; u += 2.6) R1.q(sm, u - 0.12, 0.5, u + 0.12, 25.5, -2.2, { c: 0x22160e, r: 0.9, mat: 'wood' });
    for (const [a0, b0, a1, b1] of [[u0 - 1.6, 0, u0, 27.6], [u1, 0, u1 + 1.6, 27.6], [u0 - 1.6, 26, u1 + 1.6, 27.6]]) R1.q(sh, a0, b0, a1, b1, 0.6, { c: TRAV[0], r: 0.88, tone: 0.1, mat: 'stone' });
    const aw = A.up.awn, n = 12;
    for (let i = 0; i < n; i++) {
      const ua = u0 - 6 + i * (u1 - u0 + 12) / n, ub = ua + (u1 - u0 + 12) / n, col = i % 2 ? 0xe4d8c4 : 0xb42428, sag = (t) => 0.6 * Math.sin(PI * t);
      ds.quad(m(ua, aw.v, 0.6), m(ub, aw.v, 0.6), m(ub, aw.v - aw.drop + sag(0.5), aw.d), m(ua, aw.v - aw.drop + sag(0.5), aw.d), { c: col, r: 0.85, tone: 0.08, split: 0.06, mat: 'cloth', face: m((ua + ub) / 2, aw.v + 40, aw.d) });
      // the scalloped valance
      const vb = aw.v - aw.drop, um = (ua + ub) / 2; ds.quad(m(ua, vb, aw.d), m(ub, vb, aw.d), m(ub, vb - 2.2, aw.d + 0.1), m(ua, vb - 2.2, aw.d + 0.1), { c: col, r: 0.85, tone: 0.06, mat: 'cloth', face: R1.out(um, vb) }); ds.tri(m(ua, vb - 2.2, aw.d + 0.1), m(ub, vb - 2.2, aw.d + 0.1), m(um, vb - 3.4, aw.d + 0.12), { c: col, r: 0.85, mat: 'cloth', face: R1.out(um, vb) });
    }
    for (const u of [u0 - 5, u1 + 5]) { tube(sm, m(u, aw.v - 14, 0.4), m(u, aw.v - aw.drop, aw.d), 0.28, 0x1c1a20, 4, { m: 0.7, r: 0.5 }); tube(sm, m(u, aw.v, 0.4), m(u, aw.v - aw.drop, aw.d), 0.2, 0x1c1a20, 4); }
    tube(sm, m(u0 - 6, aw.v - aw.drop, aw.d), m(u1 + 6, aw.v - aw.drop, aw.d), 0.3, 0x1c1a20, 5);
    pendant(m((u0 + u1) / 2, aw.v - aw.drop - 1, 8), 3, 0.8);
    sh.add(GEO.cbox(5, 1.2, u1 - u0 + 4, 0.3), { pos: m((u0 + u1) / 2, 0.6, 2), c: 0x94846e, r: 0.7, tone: 0.12, mat: 'stone' });
    potPlant(sm, fo, m(u0 - 5, 0, 3.5), 2.0, rd, 'green'); potPlant(sm, fo, m(u1 + 5, 0, 3.5), 1.6, rd, 'red');
  }
  drainpipe(R1, 4, 142, { r: 1.6 });
  aircon(R1, -36, 30); ebox(R1, -8, 26); ebox(R1, -14, 25, 3.4, 4.6);
  cable(R1.map(-100, 64, 1), R1.map(110, 66, 1), 3, 3, 0.24); cable(R1.map(-8, 30, 1.2), R1.map(-8, 64, 1.2), 0, 2, 0.2); cable(R1.map(-32, 36, 4), R1.map(-12, 30, 1.4), 2, 1, 0.2); cable(R1.map(-11, 34, 1.4), R1.map(-11, 140, 1.4), 0, 2, 0.18);
  aircon(R1, 34, 100); aircon(R1, -64, 96);
  { // ---- THE RAT'S WAY UP (ALLEY.up): every hold where the game's route puts his feet
    const U = A.up, FR = U.front, GAS = { c: 0xb8861c, m: 0.35, r: 0.42, tone: 0.2, mat: 'plain' }, CONDUIT = { c: 0x1c1c20, m: 0.2, r: 0.55, tone: 0.16, mat: 'plain' };
    /** a straight service pipe up the wall (its front at FR, like the downpipes'), clipped every 22, its top elbowing into the wall */
    const pipeRun = (u, v0, v1, r, mat) => {
      const d = FR - r; sm.add(GEO.cyl(r, r, v1 - v0, 8), { pos: R1.map(u, (v0 + v1) / 2, d), ...mat });
      for (let v = v0 + 8; v < v1 - 2; v += 22) { R1.box(sm, u, v, d / 2, 0.55, 0.55, d, IRON, 0.1); sm.add(GEO.cyl(r * 1.25, r * 1.25, 0.9, 8), { pos: R1.map(u, v, d), ...mat, c: 0x34343c }); }
      sm.add(GEO.cyl(r, r, d + 0.2, 8), { pos: R1.map(u, v1, d / 2), rot: [0, 0, PI / 2], ...mat });
    };
    // two crates and a wine barrel with its lid on, by the wall at the awning's foot
    { const C = U.crate, B = U.bin, k = [C.s / 6.1, C.s / 8.0, C.s / 5.4];
      sm.put('crate', { pos: [C.x, 0, C.z], scale: k }); sm.put('crate', { pos: [C.x, C.s, C.z], rot: [PI, 0, 0], scale: k });
      sm.put('barrel', { pos: [B.x, 0, B.z], rot: [0, 0.6, 0], scale: [0.95, (B.h - 0.5) / 13.2, 0.95] }); for (let i = 0; i < 5; i++) { const w = 1.86, x = (i - 2) * w, l = 2 * Math.sqrt(Math.max(4, 4.75 * 4.75 - x * x * 0.8)); sm.add(GEO.cbox(w - 0.1, 0.7, l, 0.12), { pos: [B.x + x, B.h + 0.05, B.z], c: TIMBER[i % 4], r: 0.86, tone: 0.16, mat: 'wood' }); }
    }
    // three pipes beside the awning: copper water (+z side ... -3), the galvanised downpipe, the yellow gas pipe
    pipeRun(U.p1 - 3, 0, 136, 0.85, COPPERP); drainpipe(R1, U.p1, 142, { r: 1.3 }); pipeRun(U.p1 + 3, 0, 134, 0.75, GAS);
    aircon(R1, U.ac[0], U.ac[1]);
    // three more at the corner of the house: copper, the downpipe, the black conduit into the junction box
    pipeRun(U.p2 - 3, 12, 138, 0.85, COPPERP); drainpipe(R1, U.p2, 142, { r: 1.3 }); pipeRun(U.p2 + 3, 0, U.box[1] - 3, 0.7, CONDUIT);
    sm.put('fusebox', { pos: R1.map(U.box[0], U.box[1], 0), rot: [0, R1.yaw, 0], scale: [1.08, 0.92, 1.1] });
    // the builders' power cable: out of the box, across the alley, lashed round the standard's head
    { let p0 = null; const N = 30; for (let i = 0; i <= N; i++) { const p = cableAt(i / N); if (p0) tube(cb, p0, p, 0.34, 0xd2601a, 5, { r: 0.5, tone: 0.14 }); p0 = p; }      // (a mesh of its own: the game whips it)
      const b = U.cab.b; for (let k = 0; k < 3; k++) sm.add(GEO.torus(0.75, 0.22, 4, 8), { pos: [b[0] + 0.3, b[1] - 0.5 - k * 0.55, b[2]], rot: [PI / 2, 0, 0], c: 0xd2601a, r: 0.5 });
      sm.add(GEO.box(1.4, 2.2, 1.4), { pos: [b[0] + 0.3, b[1] - 3.3, b[2]], c: 0x2a2a2a }); }
  }
  { const x = A.xR - 1.6, y = 142.6, q = [[62, 11], [85, 10.2], [108, 11.4]].map(([z, h]) => poleOn(y, x, z, h)); bulbs(q[0], q[1], 1.6, 8); bulbs(q[1], q[2], 1.5, 8); for (const z of [68, 80, 92, 104]) bake.push({ p: [x + 3, y + 7.6, z], c: lampC, k: 0.75, rad: 15 }); }      // (somebody's little lights over the edge of the tiles: his way along the roof)
  lantern(R1, -60, 42, 5.5, 1.5); lantern(R1, 30, 88, 5, 1.0); lantern(R1, 60.5, 63, 5, 0.95); lantern(R1, 95.5, 116, 5, 0.95);          // (two on his way up: at the first pipes and at the last)
  tileRoof(R1, -100, 110, 142, 48, 20, 7, 7); chimney(-72, 154, -40, 15, true); chimney(-80, 156, 60, 13); aerial(-60, 158, 10, 18); dish(-44, 150, -10, 1.8, 4.2); dish(-52, 152, 86, 2.4, 3.4);
  bougie(R1, 85, 134.5, 2.4, 420, 13, 30, 3, 1.05); bougie(R1, 61, 112, 2.6, 260, 6.5, 38, 2.6, 0.95); bougie(R1, 36, 138, 3, 420, 12, 40, 3, 1.0); bougie(R1, -46, 104, 3, 260, 9, 26, 3, 0.95);
  // R2: ochre-rose; balconies, laundry, a lamp under a balcony
  front(R2, 110, 219, 152, { pal: ROSE, seed: 71, stone: 13, cols: [128, 158, 190], G: 46, st: 46,
    wins: (i, j) => (j >= 1 ? { kind: rd() < 0.6 ? 'lit' : 'dark', shut: 'open', bal: rd() < 0.7, pots: 3 } : { kind: 'dark', shut: 'closed', sill: true }) });
  aircon(R2, 176, 120); aircon(R2, 140, 74);
  lantern(R2, 172, 40, 5, 1.2);
  tileRoof(R2, 110, 219, 152, 44, 18, 7, 9); chimney(-70, 166, 150, 14, true); aerial(-56, 170, 200, 22); dish(-48, 160, 170, 2.2, 3.8);
  bougie(R2, 150, 112, 4, 380, 10, 34, 3, 1.0);

  yield;
  // ================================================================== THE END: B over the arch, the courtyard, the rows up the hill
  const BF = wall('S', A.roofB.z0);
  const AR = A.arch;
  front(BF, -38, 35, 126, { pal: ROSE, seed: 81, cols: [-24, 22], G: 52, st: 44, stone: 18, quoins: [[0, 120], [1, 120]], doors: [{ ...AR, hw: AR.hw + 3.4 }], wins: (i, j) => ({ kind: 'lit', shut: 'open', bal: j === 0, pots: 3 }) });
  front(BF, 35, 100, 126, { pal: ROSE, seed: 82, cols: [64], G: 52, st: 44, wins: () => ({ kind: 'dark', shut: 'closed' }) });
  ring(BF, AR, { ring: 4.8, depth: 2, proud: 1.1, n: 15, seed: 83 });
  { // the passage under B: its walls and barrel vault, the far arch onto the courtyard
    const z0 = A.roofB.z0, z1 = A.roofB.z1, x0 = AR.uc - AR.hw, x1 = AR.uc + AR.hw;
    for (const [x, s] of [[x0, 1], [x1, -1]]) stone(sh, wall(s > 0 ? 'R' : 'L', x), z0 + 2, z1, 0, AR.vA, { pal: STONES_D, seed: 84 + s, fine: 14 });
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * PI, a1 = (i + 1) / 12 * PI, P = (a, z) => [AR.uc + Math.cos(a) * AR.hw, AR.vA + Math.sin(a) * AR.hw, z]; for (let z = z0 + 2; z < z1; z += 8) sh.quad(P(a0, z), P(a1, z), P(a1, Math.min(z1, z + 8)), P(a0, Math.min(z1, z + 8)), { c: [0x8a7a68, 0x7a6a5a, 0x948472][(i + z) % 3], r: 0.95, tone: 0.12, mat: 'stone', face: [AR.uc, AR.vA, z + 4] }); }
    ring(wall('N', z1), AR, { ring: 3.8, depth: 0.5, proud: 0.9, n: 13, seed: 85 });
    pendant([AR.uc, AR.vA + AR.hw - 8, (z0 + z1) / 2], 6, 1.8);
  }
  // B's roof: the rats' terrace (parapet low on the gap side), its chimneys, laundry, plants, a little string of lights
  terrace(A.roofB.x0, A.roofB.x1, A.roofB.z0, A.roofB.z1, A.roofB.y, [[A.roofB.x0, A.roofB.z0 + 1.2, 35, A.roofB.z0 + 1.2, 4], [35, A.roofB.z0 + 1.2, A.roofB.x1, A.roofB.z0 + 1.2, 1.0], [A.roofB.x0 + 1.2, A.roofB.z0, A.roofB.x0 + 1.2, A.roofB.z1, 4], [36, A.roofB.z1 - 1.2, A.roofB.x1, A.roofB.z1 - 1.2, 2.2]], rng(78));
  chimney(-20, 126, 250, 13, true); chimney(88, 126, 254, 11); aerial(8, 126, 254, 18);
  for (const [x, z, k] of [[-28, 236, 'red'], [-14, 230, 'green'], [78, 236, 'pink'], [90, 244, 'green']]) potPlant(sm, fo, [x, A.roofB.y, z], 2.2, rd, k);
  party();
  // the courtyard: lit, a table with a checked cloth, a barrel, crates of tomatoes, pans on a rack, a pendant, a lemon tree in a pot
  { const z0 = A.roofB.z1, z1 = 320, X0 = -36, X1 = 40;
    plaster(sh, wall('R', X0), z0, z1, 0, 120, { pal: OCHRE, seed: 91, cell: 5 }); plaster(sh, wall('L', X1), z0, z1, 0, 110, { pal: SALMON, seed: 92, cell: 5 });
    const tx = -10, tz = 286, th = 10.8;
    sm.add(GEO.cbox(16, 0.8, 11, 0.2), { pos: [tx, th, tz], c: 0x6a4428, mat: 'wood' }); for (const [dx, dz] of [[-6.5, -4], [6.5, -4], [-6.5, 4], [6.5, 4]]) sm.add(GEO.box(0.9, th, 0.9), { pos: [tx + dx, th / 2, tz + dz], c: 0x4a2e1c });
    const ck = (x0, z0_, x1, z1_, y, k) => ds.quad([x0, y, z0_], [x1, y, z0_], [x1, y, z1_], [x0, y, z1_], { c: k ? 0xb01c28 : 0xe8dcc8, r: 0.85, tone: 0.06, mat: 'cloth', edge: 0, face: [tx, 100, tz] });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) ck(tx - 9 + i * 2.25, tz - 6.5 + j * 2.17, tx - 9 + (i + 1) * 2.25, tz - 6.5 + (j + 1) * 2.17, th + 0.45, (i + j) % 2);
    for (let i = 0; i < 8; i++) { const xa = tx - 9 + i * 2.25, xb = xa + 2.25; for (const zz of [tz - 6.5, tz + 6.5]) ds.quad([xa, th + 0.45, zz], [xb, th + 0.45, zz], [xb, th - 4.5, zz + (zz < tz ? -0.4 : 0.4)], [xa, th - 4.5, zz + (zz < tz ? -0.4 : 0.4)], { c: i % 2 ? 0xb01c28 : 0xe8dcc8, r: 0.85, tone: 0.06, mat: 'cloth', edge: 0, face: [tx, th, zz + (zz < tz ? -50 : 50)] }); }
    sm.put('fiasco', { pos: [tx - 3, th + 0.4, tz], scale: 0.95 }); sm.put('pasta', { pos: [tx + 3, th + 0.4, tz + 1.4] }); sm.put('candlejar', { pos: [tx, th + 0.4, tz - 1], e: 2 }); sm.put('bread', { pos: [tx - 5, th + 0.4, tz + 3], scale: 0.8 }); sm.put('winecup', { pos: [tx + 0.8, th + 0.4, tz + 2.6] });
    for (const [dx, dz, ry] of [[-3, 8.5, PI], [4, -8.5, 0], [11, 1, -PI / 2]]) sm.put('chairS', { pos: [tx + dx, 0, tz + dz], rot: [0, ry, 0] });
    sm.put('barrel', { pos: [14, 0, 278] });
    for (const [x, z, y] of [[-26, 270, 0], [-26, 270, 7.2], [-14, 300, 0]]) { sm.put('crate', { pos: [x, y, z], scale: [1.9, 1.75, 1.6] }); for (const dx of [-3, 3]) sm.put('tomatoes', { pos: [x + dx, y + 4.6, z], scale: 1.1, leaves: fo }); }
    // pans on a rack against the left wall, a pendant over the table, a lamp by the far wall, a lemon tree, a chair
    sm.add(GEO.box(1, 1, 30), { pos: [X1 - 1.4, 34, 292], ...IRON }); for (let k = 0; k < 6; k++) { const z = 280 + k * 5; sm.put(k % 2 ? 'skillet' : 'saucepan', { pos: [X1 - 2.4, k % 2 ? 29 : 33.6, z], rot: k % 2 ? [PI / 2, -PI / 2, 0] : [0, -PI / 2, 0], scale: 1.3, k: 1.3 }); }
    pendant([tx, 36, tz], 10, 1.6); pendant([18, 40, 308], 8, 1.2);
    potPlant(sm, fo, [-28, 0, 306], 3.4, rd, 'green');
    bake.push({ p: [0, 30, 290], c: warm, k: 0.6, rad: 46 });
    // the courtyard's far wall: C's ground floor
  }
  // C: the row behind the courtyard (fronts face -z, the alley), climbing; D further up the hill; their roofs, chimneys, aerials
  { const C = wall('S', 320), D = wall('S', 400);
    front(C, -90, -20, 176, { pal: CREAM, seed: 101, flake: 0.5, cols: [-72, -40], G: 46, wins: (i, j) => (j === 1 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : {}) });
    front(C, -20, 40, 196, { pal: SALMON, seed: 102, flake: 0.5, cols: [-6, 26], G: 46, wins: (i, j) => (j === 0 && i === 0 ? { kind: 'lit', shut: 'open', bal: true, pots: 3 } : j === 2 ? { kind: 'lit', shut: 'open', bal: true } : {}) });
    front(C, 40, 110, 108, { pal: TERRA, seed: 103, flake: 0.5, cols: [58, 90], G: 46, wins: (i, j) => (j === 1 && i === 0 ? { kind: 'lit', shut: 'half', bal: true } : {}) });
    tileRoof(C, -90, -20, 176, 36, 14, 6, 11); tileRoof(C, -20, 40, 196, 36, 14, 6, 12); tileRoof(C, 40, 110, 108, 36, 14, 6, 13);
    chimney(-60, 186, 350, 14, true); chimney(10, 206, 346, 13, true); chimney(96, 118, 350, 10, true); aerial(-36, 190, 344, 22); aerial(24, 210, 350, 18); dish(-10, 200, 332, 0.4, 3.8); 
    front(D, -140, -50, 224, { pal: OCHRE, seed: 111, cols: [-124, -96, -68], G: 70, cell: 7, cornice: true, wins: () => ({ kind: rd() < 0.55 ? 'lit' : 'dark', pots: 0, sill: true }) });
    front(D, -50, 30, 246, { pal: ROSE, seed: 112, cols: [-34, -8, 16], G: 80, cell: 7, wins: () => ({ kind: rd() < 0.55 ? 'lit' : 'dark', pots: 0, sill: true, bal: rd() < 0.3 }) });
    front(D, 30, 130, 104, { pal: CREAM, seed: 113, cols: [46, 76, 106], G: 46, cell: 7, wins: () => ({ kind: rd() < 0.5 ? 'lit' : 'dark', pots: 0, sill: true }) });
    tileRoof(D, -140, -50, 224, 34, 12, 6, 14); tileRoof(D, -50, 30, 246, 34, 12, 6, 15); tileRoof(D, 30, 130, 104, 34, 12, 6, 16);
    chimney(-100, 232, 430, 14); chimney(-14, 254, 426, 13, true); chimney(112, 112, 424, 10); aerial(-70, 232, 424, 20); 
    // the side walls of the rows that show between them
    sideWall(wall('L', 40), 320, 360, 196, SALMON, 104); sideWall(wall('R', -20), 320, 360, 196, SALMON, 105); sideWall(wall('L', 110), 320, 360, 108, TERRA, 106); sideWall(wall('L', 30), 400, 440, 246, ROSE, 107);
  }
  // the back rows either side, over the alley's roofs (they close the skyline): plain fronts, tiled roofs
  { /** a plain block with a gable roof along z, its wall towards the alley plastered with a few windows */
    const block = (x0, x1, z0, z1, H, pal, sd, rise = 20) => {
      const xm = (x0 + x1) / 2, F = x0 > 0 ? wall('L', x0) : wall('R', x1);
      front(F, z0, z1, H, { pal, seed: sd, G: 50, st: 46, cell: 8, cornice: false, wins: () => ({ kind: rd() < 0.5 ? 'lit' : 'dark', pots: 0, shut: rd() < 0.5 ? 'closed' : null }) });
      const ov = 4, ya = H + 1, yr = H + rise, c = 0x8a3f2a;
      for (const [xe, s2] of [[x0 - ov, -1], [x1 + ov, 1]]) far.quad([xe, ya, z0 - ov], [xm, yr, z0 - ov], [xm, yr, z1 + ov], [xe, ya, z1 + ov], { c, r: 0.8, tone: 0.12, face: [xe + s2 * 50, yr + 60, (z0 + z1) / 2] });
      for (const z of [z0, z1]) far.tri([x0, H, z], [xm, yr - 0.5, z], [x1, H, z], { c: pal[2], r: 0.95, tone: 0.06, face: [xm, H, z + (z === z0 ? -50 : 50)] });
      chimney(xm + (rd() - 0.5) * 20, H + rise * 0.4, z0 + 20 + rd() * (z1 - z0 - 40), 14, sd % 3 === 0); if (rd() < 0.6) aerial(xm, yr, (z0 + z1) / 2 + 10, 16);
    };
    block(105, 160, -130, 40, 172, CREAM, 121); block(102, 160, 40, 205, 160, OCHRE, 122); block(150, 210, 205, 330, 188, ROSE, 123);
    block(-160, -78, -130, 0, 168, OCHRE, 124); block(-170, -86, 0, 140, 176, CREAM, 125); block(-170, -90, 140, 300, 184, TERRA, 126);
    // the dead end behind the door: a house across the alley
    front(wall('N', -200), -40, 40, 150, { pal: OCHRE, seed: 131, stone: 13, cols: [-20, 20], G: 46 });
  }

  /** THE RATS' PARTY on B's terrace: strings of bulbs from pole to pole, a wine crate with a wheel of cheese on it, candles in jars, the parapet with its pots - and over it the town and the moon */
  function party() {
    const Y = A.roofB.y, pole = (x, z, h) => poleOn(Y, x, z, h);
    const a = pole(38.6, 258.6, 15.5), b = pole(68, 258.8, 17), c = pole(97, 256, 15), d = pole(39, 223.4, 15.5), e = pole(97, 224, 15);
    bulbs(a, b, 2.6, 7); bulbs(b, c, 2.4, 6); bulbs(a, d, 2.4, 7); bulbs(b, e, 3, 8);
    // the feast: a wheel of cheese on a wine crate, grapes, a candle in a jar; more candles along the parapet
    sm.put('crate', { pos: [64.5, Y, 256.6], rot: [0, 0.35, 0], scale: [1.25, 1.0, 1.15] }); sm.add(GEO.cbox(8.2, 0.3, 6.6, 0.08), { pos: [64.5, Y + 4.0, 256.6], rot: [0, 0.35, 0], c: 0x8a6440, r: 0.85, tone: 0.16, mat: 'wood' });
    sm.put('cheesewheelcut', { pos: [64.9, Y + 4.15, 256.8], rot: [0, 2.5, 0], scale: 0.92 }); sm.put('grapes', { pos: [62.2, Y + 4.15, 254.9], rot: [0, 0.8, 0], scale: 0.62, leaves: fo });
    cand(66.9, Y + 4.15, 254.4, 0.8); cand(43.4, Y, 257.8, 0.95); cand(45.6, Y, 258.5, 0.75); cand(57.4, Y + 3.1, 260.8, 0.85); cand(83, Y + 3.1, 260.8, 0.85);
    sm.put('basket', { pos: [41.2, Y, 254.6], rot: [0, 0.7, 0], scale: 0.86 }); sm.put('bread', { pos: [41.2, Y + 1.1, 254.6], rot: [0, 0.3, 0], scale: 0.74 }); sm.put('fiasco', { pos: [73.4, Y, 257.4], rot: [0, 1.2, 0], scale: 0.9 });
    for (const [x, k, s] of [[47.6, 'red', 1.25], [52.6, 'green', 1.1], [75.6, 'pink', 1.35], [79.4, 'red', 1.1]]) potPlant(sm, fo, [x, Y + 3.1, 260.8], s, rd, k, true);
  }

  yield;
  // ================================================================== THE SCAFFOLD on L2: standards, ledgers, transoms, braces, couplers;
  // three steel stair flights with timber treads and lattice handrails; plank landings with toe boards and guard rails; the tarp
  {
    const T = (a, c, r = 0.34) => tube(sm, a, c, r, 0x50525c, 6, { m: 0.75, r: 0.38, tone: 0.2, hue: 0.06, mat: 'plain' });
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
      for (let x = x0; x < x1 - 0.2; x += 3.3) { const xb = Math.min(x1, x + 3.2); let z = z0 - (((x * 7) | 0) % 3) * 4; while (z < z1 - 0.2) { const za = Math.max(z0, z), zb = Math.min(z1, z + 30 + (((x + z) * 3) | 0) % 14); sm.add(GEO.box(xb - x - 0.12, 0.55, zb - za - 0.1), { pos: [(x + xb) / 2, y + 0.28, (za + zb) / 2], c: TIMBER[(((x + z) * 1.3) | 0) & 3], r: 0.85, tone: 0.18, mat: 'wood' }); z = zb; } }
    };
    const toe = (ax, az, bx, bz, y) => { const len = Math.hypot(bx - ax, bz - az); sm.add(GEO.box(0.35, 2.4, len), { pos: [(ax + bx) / 2, y + 1.4, (az + bz) / 2], rot: [0, Math.atan2(bx - ax, bz - az), 0], c: 0x7a5636, r: 0.85, tone: 0.16, mat: 'wood' }); };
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
      for (let i = 0; i < n; i++) { const z = zLow + (i + 0.5) * dz + (zHigh > zLow ? 0 : 0), y = y0 + (i + 1) * rise; sm.add(GEO.box(hw * 2, 0.7, Math.abs(dz) * 0.92), { pos: [xc, y - 0.35, z], c: TIMBER[i % 3], r: 0.85, tone: 0.18, mat: 'wood' }); sm.add(GEO.box(hw * 2, 0.3, 0.3), { pos: [xc, y - 0.15, z + dz * 0.46], c: 0x4a4c52, m: 0.6, r: 0.4 }); }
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
    sm.add(GEO.box(5.2, 0.6, 15), { pos: [35.4, 135.6, A.route.gz], c: 0x8a6440, r: 0.85, tone: 0.18, mat: 'wood' });
    // the tarp (printed with the bay at night, the volcano) on the outer face, a sheet of netting further up
    { const tb = new FB(552, true), x = S.x0 - 1.4, z0 = 160, z1 = 190, y0 = 52, y1 = 86, N = 6;
      for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const za = z0 + i * (z1 - z0) / N, zb = za + (z1 - z0) / N, ya = y1 - j * (y1 - y0) / 4, yb = ya - (y1 - y0) / 4, bw = (z, y) => x - 0.6 * Math.sin((z - z0) * 0.3) * Math.sin((y - y0) / (y1 - y0) * PI) - 0.25 * Math.sin(y * 0.4 + z * 0.2);
        tb.quad([bw(za, ya), ya, za], [bw(zb, ya), ya, zb], [bw(zb, yb), yb, zb], [bw(za, yb), yb, za], { c: 0xffffff, r: 0.8, tone: 0.06, uv: [[i / N, 1 - j / 4], [(i + 1) / N, 1 - j / 4], [(i + 1) / N, 1 - (j + 1) / 4], [i / N, 1 - (j + 1) / 4]], face: [x - 50, (ya + yb) / 2, (za + zb) / 2] }); }
      tarps.push(tb); for (const [y, z] of [[y1, z0], [y1, z1], [y0, z0], [y0, z1], [y1, (z0 + z1) / 2]]) sm.add(GEO.box(0.6, 1.4, 0.6), { pos: [x + 0.2, y, z], c: 0x1a1a1a }); }
    // what is on the decks: a builder's lamp (it lights the scaffold), buckets, a bag of cement, a wheelbarrow's tub, planks
    const workLamp = (x, y, z) => { sm.add(GEO.cbox(3.2, 2.6, 1.3, 0.3), { pos: [x, y + 6, z], c: 0xb8861c, mat: 'paint' }); sm.add(GEO.box(2.5, 1.9, 0.3), { pos: [x, y + 6, z - 0.62], c: 0xffb04a, e: 4.5 }); for (const o of [-0.8, 0, 0.8]) sm.add(GEO.box(0.12, 2.3, 0.14), { pos: [x + o, y + 6, z - 0.86], c: 0x1a1a1c }); for (const o of [-0.5, 0.5]) sm.add(GEO.box(2.9, 0.12, 0.14), { pos: [x, y + 6 + o, z - 0.86], c: 0x1a1a1c }); T([x, y, z + 0.4], [x, y + 5, z + 0.4], 0.2); ov('work', [x, y + 6, z - 1.6], 1, { r: 1.2, d: [0, -0.25, -0.97, 0] }); glow([x, y + 6, z - 1.1], 9, lin(0xffa040), 0.16); glow([x, y + 6, z - 1.1], 3, lin(0xffc880), 0.22); bake.push({ p: [x - 1, y + 5, z - 4], c: lin(0xffc890), k: 2.0, rad: 18 }, { p: [x - 6, y - 10, z - 10], c: warm, k: 0.4, rad: 30 }); practicals.push({ x: x + OX - 2, y: y + 4, z: z + OZ - 4, color: 0xffd8a0, intensity: 300, flicker: 0, keep: true, group: 'alley' }); };
    workLamp(30, 90, 180); workLamp(31, 135, 186);
    // festoon bulbs strung along the inner standards: they light the flights (the reference's scaffold glows)
    for (const y of [40, 85, 130]) { let p0 = null; for (let z = S.z0 + 4; z <= S.z1 - 4; z += 9) { const p = [XI - 0.6, y - 1.6 * Math.sin((z - S.z0) / 9 * PI) ** 2, z]; if (p0) tube(sm, p0, p, 0.1, 0x141216, 3); p0 = p;
      sm.add(GEO.ico(0.42, 0), { pos: [p[0], p[1] - 0.7, p[2]], c: 0xffd890, e: 9 }); ov('bulb', [p[0], p[1] - 0.8, p[2]], 1, { r: 0.5 }); glow([p[0], p[1] - 0.7, p[2]], 2.4, lin(0xffc070), 0.35); if ((z - S.z0) % 18 < 9) bake.push({ p: [p[0] - 3, p[1] - 3, p[2]], c: lampC, k: 0.75, rad: 13 }); }
      practicals.push({ x: XI - 3 + OX, y: y - 3, z: (S.z0 + S.z1) / 2 + OZ, color: 0xffc080, intensity: 160, flicker: 0.03, keep: true, group: 'alley' }); }
    for (const [x, y, z, c] of [[16, 45, 170, 0x2a4a8a], [20, 45, 176, 0x8a8a84], [26, 90, 46, 0x2a4a8a], [30, 135, 190, 0xb85a24]]) { void c; sm.put('bucket', { pos: [x, y + 0.56, z], rot: [0, x, 0], scale: 0.72 }); }
    sm.put('sack', { pos: [26, 45.6, 189], rot: [0, 0.3, 0] }); sm.put('sack', { pos: [30, 45.6, 190.5], rot: [0, 1.9, 0], scale: 0.9 });
    for (let k = 0; k < 4; k++) sm.add(GEO.box(3.2, 0.5, 40), { pos: [16 + k * 0.4, 91 + k * 0.55, 165], rot: [0, 0.02 * k, 0], c: 0x8a6440, r: 0.85, tone: 0.2, mat: 'wood' });
  }
  // the laundry line and the chain across the alley (the scaffold's outer standard to R2)
  { const a = [S.x0 + 0.6, 120, 178], c = [-38 + 1, 124, 172];
    cable(a, c, 4, 1, 0.14);
    const N = 9; for (let i = 1; i < N; i++) { const t = (i + 0.5 * rd()) / N, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t - 16 * t * (1 - t), z = a[2] + (c[2] - a[2]) * t, w = 3 + rd() * 3, h = 5 + rd() * 6, col = [0xe8dfd0, 0xdcd0c0, 0x7a98c0, 0xe0c4b8, 0xb83c34][(rd() * 5) | 0];
      wash([x - w / 2, y, z - w * 0.15], [x + w / 2, y, z + w * 0.15], h, col, rd()); }
    // the chain: links along a catenary, alternately turned
    const a2 = [S.x0 + 0.6, 108, 188], c2 = [-38 + 1, 112, 182], L = 2.8, len = Math.hypot(c2[0] - a2[0], c2[2] - a2[2]), n = Math.round(len / L);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = [a2[0] + (c2[0] - a2[0]) * t, a2[1] + (c2[1] - a2[1]) * t - 14 * 4 * t * (1 - t), a2[2] + (c2[2] - a2[2]) * t], sl = -14 * 4 * (1 - 2 * t) / len; sm.add(GEO.torus(1.15, 0.32, 4, 8), { pos: p, rot: [i % 2 ? PI / 2 : 0, Math.atan2(c2[0] - a2[0], c2[2] - a2[2]) + PI / 2, Math.atan(sl)], scale: [1.5, 1, 1], c: 0x3a3a40, m: 0.85, r: 0.4, tone: 0.15, hue: 0 }); }
    // cables across, high up
    cable([35, 104, 120], [-38, 108, 126], 6, 2, 0.2);      // (under the builders' cable, clear of the man hanging from it) cable([36, 98, 20], [-35, 104, 30], 5, 1, 0.2);
  }

  yield;
  // ================================================================== the paving: big wet basalt setts (each its own tone and tilt; bevelled near his way), a gutter down the middle
  const FT = { rects: [[OX - 38, OZ - 205, OX + 37, OZ + 322]], y: OY, place: 'alley', map: 0, kind: 'sett', sett: [3.7, 3.0], pal: [0x4a4650, 0x3a3742, 0x57525a, 0x423e48], joint: 0x17151c, vary: 0.42, tilt: 0.9, polish: 0.96, wet: 0.95, mirror: 1.35, name: 'alFloor' };
  {
    // kerb-like stones along the walls' feet
    for (const [x, z0, z1] of [[35.2, -200, 205], [-35.4, -200, 219]]) fl.add(GEO.cbox(2.6, 0.8, z1 - z0, 0.2), { pos: [x + (x > 0 ? -1.2 : 1.2), 0.3, (z0 + z1) / 2], c: 0x5a5458, r: 0.4, tone: 0.1, mat: 'stone' });
  }
  // a few things in the alley itself (the game places its own obstacles): a Vespa against the right wall, a bin, a crate of empties, a stray chair
  { const vx = -27, vz = 150; sm.push([vx, 0, vz], [0, 0.15, 0]);
    sm.put('vespa', {});
    sm.pop();
    sm.put('barrel', { pos: [29, 0, -18], rot: [0, 1, 0] }); sm.put('crate', { pos: [-28, 0, -20], rot: [0, 0.2, 0], scale: [1.6, 1.4, 1.4] }); for (let k = 0; k < 8; k++) sm.put(k % 3 ? 'green' : 'wine', { pos: [-31 + (k % 4) * 2, 0.8, -21.4 + Math.floor(k / 4) * 2.8], rot: [0, k, 0.05 * (k % 3 - 1)] });
    sm.put('crate', { pos: [28.6, 0, -34], rot: [0, 1.4, 0], scale: 1.2 }); sm.put('sack', { pos: [29.4, 0, -44], rot: [0, 0.7, 0], scale: 1.1 });
    potPlant(sm, fo, [30, 0, -88], 3.0, rd, 'green'); potPlant(sm, fo, [-28, 0, 18], 2.7, rd, 'green'); potPlant(sm, fo, [-29.4, 0, 9], 1.7, rd, 'red'); potPlant(sm, fo, [-28.6, 0, 26], 1.5, rd, 'red');
  }

  yield;
  // ================================================================== lights of the windows; the alley's general warm bounce; the moon's wash is in the shade
  for (const [F, uc, v0, Wd, Ht, k] of lit) {
    bake.push({ p: F.map(uc, v0 + Ht * 0.6, -3), c: winC, k: 0.9 * k, rad: 7 }, { p: F.map(uc, v0 - 2, 5), c: warm, k: 0.35 * k, rad: 12 });
    { const a = F.map(uc, v0 + Ht * 0.55, 0), b = F.map(uc, v0 + Ht * 0.55, 1); ov('window', F.map(uc, v0 + Ht * 0.55, 0.9), k * Wd * Ht / 209, { r: 4, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2], 0] }); }
    glow(F.map(uc, v0 + Ht * 0.55, 1), 16 + 4 * k, lin(0xff9a40), 0.07 * k);
    if (v0 < 80 && wet.length < 22) wetL(F.map(uc, v0 + Ht * 0.6, -1), 3.5, lin(0xffa050), 0.9 * k);
  }
  bake.push({ p: [0, 10, -60], c: warm, k: 0.22, rad: 70 }, { p: [0, 12, 60], c: warm, k: 0.18, rad: 70 }, { p: [0, 14, 180], c: warm, k: 0.16, rad: 70 }, { p: [0, 30, 270], c: warm, k: 0.3, rad: 50 });
  // the arch's glow seen down the alley; a haze of warm light low in the alley
  glow([AR.uc, 18, A.roofB.z0 + 8], 60, lin(0xff9a50), 0.1); glow([0, 14, -50], 80, lin(0xff9050), 0.035); glow([10, 30, 120], 100, lin(0xff9060), 0.03);

  yield;
  // ================================================================== bake + assemble
  const shade = makeShade(bake, M);
  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), S1 = 'alley';
  const root = new THREE.Group(); root.name = 'alleySet'; root.visible = false;
  const meshes = {
    kerb: fl.mesh(mat, shade, { name: 'alKerb', set: S1 }), shell: sh.mesh(mat, shade, { name: 'alShell', set: S1 }), small: sm.mesh(mat, shade, { name: 'alSmall', set: S1 }),
    ds: ds.mesh(matDS, shade, { name: 'alCloth', set: S1 }), foliage: fo.mesh(matDS, shade, { name: 'alFoliage', set: S1, kind: 'leaf' }), far: far.mesh(mat, shade, { name: 'alFar', set: S1 }), cable: cb.mesh(mat, shade, { name: 'alCable', set: S1 }),
  };
  const sMat = makeFacetMaterial({ map: signTex() }), tMat = makeFacetMaterial({ map: tarpTex(), side: THREE.DoubleSide });
  meshes.sign = signs[0].mesh(sMat, shade, { name: 'alSign', set: S1 }); meshes.tarp = tarps[0].mesh(tMat, shade, { name: 'alTarp', set: S1 });
  for (const m of Object.values(meshes)) { m.geometry.translate(OX, OY, OZ); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); root.add(m); }
  for (const f of [FT, ...roofs]) root.add(makeFloor(f)); if (BAKE.raw) { const fb = new FB(6); for (const f of [FT, ...roofs]) floorStandIn(fb, f); fb.mesh(mat, null, { name: 'floorStandIn', set: S1, kind: 'floor' }); }
  // the gold in the wet floors (fx.js): each of the three floors has its own, for it is drawn over everything the floor's mirror sees
  const golds = [[0, (q, y) => y < 70, (y) => Math.max(0.6, y - 26)], [135, (q, y, z) => y > 135 && y < 165 && z > 40, (y) => (y < 152 ? 135.4 : y - 16)], [126, (q, y, z) => y > 126 && y < 165 && z > 196, (y) => (y < 146 ? 126.4 : y - 16)]].map(([Y, is, lo]) => {
    const l = cards.filter((q) => is(q, q.y - OY, q.z - OZ)).map((q) => ({ x: q.x, y: q.y + 0.4, z: q.z, k: q.w > 1.6 ? 1.3 : 0.9, w: q.w > 1.6 ? 1.3 : 0.75, lo: OY + lo(q.y - OY) })); if (!l.length) return null; const m = goldCards(l, 0.8); m.name = 'gold' + Y; m.userData.floor = OY + Y; root.add(m); return m; }).filter(Boolean);
  root.add(lampCards(cards)); if (!BAKE.raw) { const z = [-60, 18, 66, 112, 219].map((v) => v + OZ), y = [OY + 62, OY + 118]; for (const [k, cell, c] of [['shell', 3, { z, y }], ['small', 2.2, { z, y }], ['foliage', 0, { z, y }], ['ds', 3, null], ['far', 0, { z: [OZ + 60, OZ + 219] }], ['sign', 1, null], ['kerb', 0, null], ['tarp', 0, null]]) thrifty(meshes[k], { cuts: c, cell }); }
  // the scaffold, the walls of the near houses and the big props cast the moon's shadows onto the floor and each other? no: the set is baked. Only the characters cast.
  const stats = Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.geometry.attributes.position.count / 3])); stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  // glows (world coordinates: the Rays shader ignores the mesh's matrix)
  const touch = new Blobs(ground.list.map((b) => ({ ...b, x: b.x + OX, y: b.y + OY, z: b.z + OZ }))); touch.mesh.name = 'touchA'; touch.mesh.visible = !BAKE.raw; root.add(touch.mesh);
  const rays = new Rays(glows.length + 8); for (const [p, s, c, k] of glows) rays.glow(W(p), s, c, k); rays.mesh.name = 'alRays'; root.add(rays.mesh);
  // the sky: a dome that rides with the lens (the moon, the stars, the castle on its hill are at infinity)
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex(), fog: false, toneMapped: false, side: THREE.BackSide, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 16, 0, TAU, 0, 105 * PI / 180), skyMat); sky.name = 'alSky'; sky.renderOrder = -10; sky.frustumCulled = false;
  { const far_ = (g, map, k, n) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); m.material.color.setScalar(k); m.name = n; m.frustumCulled = false; sky.add(m); return m; };
    { const e = MOON.e * PI / 180, p = MOON.phi * PI / 180, d = [-Math.cos(p) * Math.cos(e), Math.sin(e), Math.sin(p) * Math.cos(e)], w = 2 * 590 * Math.tan(MOON.r * 256 / 112 * PI / 180), m = far_(new THREE.PlaneGeometry(w, w), moonTex(), 1.5, 'alMoon'); m.position.set(d[0] * 590, d[1] * 590, d[2] * 590); m.lookAt(0, 0, 0); m.renderOrder = -9; }
    if (townTexture('hill')) { const D2 = PI / 180, g = new THREE.SphereGeometry(585, 44, 14, 30 * D2, 112 * D2, 49 * D2, 49 * D2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); far_(g, townTexture('hill'), 1, 'alTown').renderOrder = -8; } }      // the town in its lamplight, modelled and rendered in Blender (tools/kit/town.py), climbing up behind the end of the alley
  root.add(mirrored(sky));
  sky.onBeforeRender = (r, sc, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };
  // smoke from the chimneys: a few soft cards that rise, drift and fade
  const smoke = makeSmoke(smokes.map(W)); root.add(smoke.mesh);
  scene.add(root);

  yield;
  // ------------------------------------------------------------------ reflections: the alley itself, captured once
  let env = null;
  if (app.gfx?.renderer) {
    const tmp = new THREE.Scene(); tmp.background = new THREE.Color(0x0a0e2a); tmp.add(root); root.visible = true; rays.mesh.visible = false; smoke.mesh.visible = false; sky.position.set(OX, 0, OZ + 60);
    const pm = new THREE.PMREMGenerator(app.gfx.renderer);
    env = pm.fromScene(tmp, 0.02, 0.5, 900, { position: new THREE.Vector3(OX, 16, OZ + 40), size: 128 }).texture; pm.dispose();
    rays.mesh.visible = true; smoke.mesh.visible = true; scene.add(root); root.visible = false;
    for (const m of [mat, matDS, sMat, tMat]) m.envMap = env;
  }

  // ------------------------------------------------------------------ in and out (as dining2.js)
  let saved = null;
  const rigPracticals = practicals.map((p) => ({ ...p, color: new THREE.Color(p.color), base: p.intensity, seed: hash(p.x, p.z) * 100, next: 99 }));
  const enter = () => {
    if (saved) return; const L = app.lights, Am = app.ambient, g = app.gfx, kfx = app.kitchen?.fx, cam = app.camera;
    saved = { mood: L?.mood, amood: Am?.mood, fogA: Am?.fogA, fogB: Am?.fogB, bg: scene.background?.clone?.(), env: scene.environment, envI: scene.environmentIntensity, envD: SHADE.envDiffuse.value, setKey: SET.key.value, wg: WET.gain.value, wa: WET.amb.value,
      facet: Object.fromEntries(Object.keys(M.facet).map((k) => [k, FACET_LOOK[k].value])), look: g ? Object.fromEntries(Object.keys(M.grade).map((k) => [k, g.look[k]])) : null, fog: scene.fog ? [scene.fog.color.clone(), scene.fog.density] : null,
      wet: kfx?.wet, prac: L ? L.practicals.slice() : null, far: cam?.far };
    root.visible = true; saved.probes = LIGHT.now; useProbes('alley'); saved.curve = LF.uSetCurve.value.clone(); LF.uSetCurve.value.set(...M.curve); saved.rim = LF.uFilmC.value.clone(); LF.uFilmC.value.set(0.5, 0.68, 1.12); saved.floor = LF.uFloorC.value.clone(); LF.uFloorC.value.set(0.34, 0.33, 0.55, 9);      // (out here it is the moon that edges them)
    saved.coat = PAINT.uPUnder.value[2].clone(); PAINT.uPUnder.value[2].set(0.30, 0.215, 0.165, 1);      // (what shows where the paint has flaked: an older, paler coat - in the kitchen it is dark)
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
    root.visible = false; FLOOR.planeY = 0; useProbes(Sv.probes || 'kitchen'); LF.uSetCurve.value.copy(Sv.curve); LF.uFilmC.value.copy(Sv.rim); LF.uFloorC.value.copy(Sv.floor); LF.uFloorY.value = 0; PAINT.uPUnder.value[2].copy(Sv.coat);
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
    if (cam) { sky.position.copy(cam.position); const y = cam.position.y - OY, z = cam.position.z - OZ; FLOOR.planeY = OY + (z < 206 ? (y > 135.3 ? 135 : 0) : y > 126.3 ? 126 : 0); LF.uFloorY.value = FLOOR.planeY; for (const m of golds) m.visible = m.userData.floor === FLOOR.planeY; }          // (which floor the lens stands over: the street, the scaffold house's roof, the rats' terrace)
  };
  const reset = () => { time = 0; };
  const anchors = { ...A, O: [...A.O], W };
  return { root, update, reset, enter, leave, anchors, mood: M, wet, practicals, faceKey: rigPracticals.find((p) => p.faceKey), stats, meshes, env, shade, sky, get entered() { return !!saved; } };
}
/** chimney smoke: soft billboards that rise from each pot, drift with the air, grow and fade (one draw call) */
function makeSmoke(src) {
  const N = 15, n = src.length * N, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4); src.forEach((p, i) => { for (let k = 0; k < N; k++) a.set([p[0], p[1], p[2], k / N + i * 0.37], (i * N + k) * 4); });
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: /* glsl */`attribute vec4 iP; uniform float time; varying vec2 vUv; varying float vA; varying float vS;
      void main(){ float t = fract(iP.w + time * 0.07); vUv = position.xy; vA = sin(3.14159 * t) * (1.0 - t * 0.5);
        vec3 c = iP.xyz + vec3(18.0 * t * t + 2.0 * sin(t * 6.0 + iP.w * 9.0), 26.0 * t, -6.0 * t * t); float s = 2.4 + 12.0 * t; vS = iP.w * 17.3;
        vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += vec2(position.x, position.y - 0.5) * s; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying float vA; varying float vS; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
      void main(){ vec2 p = vec2(vUv.x, vUv.y - 0.5); float r = length(p) * 2.0, q = ns(p * 4.0 + vS + vec2(0.0, -time * 0.35)) * 0.65 + ns(p * 9.0 - vS) * 0.35; float a = smoothstep(0.0, 0.9, 1.0 - r - q * 0.75) * vA * 0.26; gl_FragColor = vec4(vec3(0.34, 0.34, 0.5) * a, a); }`,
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
