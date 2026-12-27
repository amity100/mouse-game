// The new set: a compact vaulted trattoria kitchen (about 14 m x 9 m; 1 unit = 7 cm), built entirely from painted facets.
// Plan (x = east, z = towards the entrance; the hero camera stands on the raised tiled dais at the front and looks north):
//   back wall z=-64: tall arched window (west), jar niche + shelves (centre), brick oven (east)   |  barrel vault + timber tie beams
//   middle: copper cauldron on its hearth (west), teal island under the pan rail, stove + side table (east), prep table (west)
//   front (z > 8): a dais one step up (the still life and the rat are here)
import * as THREE from 'three';
import { FB, GEO, hash, rng, sstep, makeFacetMaterial } from './facet.js';

export const R = { x0: -100, x1: 100, z0: -64, z1: 64, spring: 60, crown: 74, daisZ: 8, daisH: 1.7 };
const VR = 153.3, VCY = -79.3;
export const vaultY = (z) => VCY + Math.sqrt(VR * VR - z * z);
export const HERO = { x: -5, z: 18, s: 0.8 };                                // where the hero camera stands (on the dais)
export const WIN = { uc: -48, hw: 17, sill: 20, vA: 43, z: -64 };
export const NICHE = { uc: -14, hw: 7, sill: 22, vA: 37 };
export const OVEN = { x: 62, z: -52, hw: 7, base: 14, vA: 19, x0: 46, x1: 78 };
export const CAULDRON = { x: -25.5, z: -5.5, rim: 10.4, k: 0.95 };
export const STOVE = { x0: 20.5, x1: 38.5, z0: -17, z1: -5, h: 12.5, pan: [23.8, 13.2, -7.5] };
export const ISLAND = { x0: -18, x1: 7, z0: -31, z1: -20, h: 12.5 };
export const RAIL = { x0: -14.5, x1: 10.5, y: 30, z: -14 };
export const LAMPS = [[-9.5, 19, -11], [2, 23, -22], [-7, 26, -40], [31, 24, -15], [-52, 27, -28], [46, 27, -31], [-62, 27, 30], [50, 27, 34], [2, 28, 44], [80, 27, -40], [-82, 27, -40], [-36, 26, 6]];
// wall lanterns (emissive + a baked pool of light on the masonry; no real light): x, y, z, and the side they hang out to
export const SCONCES = [[-99, 30, -36, 1, 0], [-99, 30, 4, 1, 0], [-99, 30, 40, 1, 0], [99, 30, 6, -1, 0], [99, 30, 44, -1, 0], [90, 33, -63, 0, 1], [-76, 33, -63, 0, 1], [-66, 30, 63, 0, -1], [30, 30, 63, 0, -1]];
// footprints that darken the floor around them (painted contact shadow): x0, x1, z0, z1
const OCC = [[-100, -89, -28, -4], [-18, 7, -31, -20], [20.5, 38.5, -17, -5], [40.5, 52.5, -17, -7], [46, 78, -64, -52], [-32.5, -18.5, -12.5, 1.5], [-62, -22, -64, -55], [-50, -24, -40, -30]];

export const COPPER = { c: 0xd27a50, m: 1, r: 0.3, tone: 0.2, hue: 0.12, pair: false }, IRON = { c: 0x24212a, m: 0.7, r: 0.5, tone: 0.2 }, STEEL = { c: 0xa9a9b4, m: 1, r: 0.3, tone: 0.15 };
export const WOOD = 0x7a5232, WOOD_D = 0x4a2f1c, WOOD_L = 0xa07a52, TEAL = 0x41786a, TEAL_D = 0x2f5e54, STONE = [0x8d8279, 0x7a7078, 0x9a8e80, 0x6f6a74, 0x857a70], BRICK = [0x9a5a40, 0x8a4a36, 0xa86a4a, 0x7d4634, 0x8d8279, 0xa3765a];
export const TILE = [0x8a4a30, 0x6c3a2a, 0x9c5a38, 0x5c3430, 0x7a4636, 0xa8643e, 0x4c2e2c, 0xb06a44, 0x80503a];
// THE GAME'S SET (src/look/set.js), matched to the two reference pictures: the walls are neutral dressed stone and old plaster -
// warm grey and beige, never orange: all the warmth comes from the light - and the floor is big, dark, wet terracotta / brown
// stone flags that vary in tone without ever reading as a checkerboard.
export const MASON = [0x968a7e, 0x8a7f74, 0xa39584, 0x7c736b, 0x8f8478, 0xaa9e8c, 0x83796f, 0x9c9184];
// the kitchen's own stone, and that of the rooms behind it: rose, umber, peach (art/targets/p4, p5)
export const KSTONE = [0x8c6a5a, 0x6c5254, 0xa8826a, 0x5a464c, 0x7e6052], KMASON = [0x9c7862, 0x775a52, 0xba947a, 0x625050, 0x8c6a5a, 0xc8a284, 0x6e5456, 0xa8826c], KARCH = [0xae8a72, 0x947060, 0xc4a084, 0x866660, 0xa27e68];
export const PLASTER = [0xa49888, 0x9a8f81, 0xaea291, 0x958a7d];
export const FLOOR_T = [0x74503a, 0x644634, 0x7c5640, 0x5a4032, 0x6e4c38, 0x825a42, 0x54402f, 0x70503c, 0x684a36];
const PLANK = [0x3a261c, 0x44291c, 0x30211c, 0x4c3020, 0x362620, 0x2a1e1c];

/** Baked look of a vertex: ambient occlusion (towards the floor, the corners and under the vault, and round furniture feet) and the light of every lamp and fire. */
export function makeShade(bake) {
  return (P, N, C, B, Rg, i) => {
    const x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2];
    const fy = z > R.daisZ ? R.daisH : 0, floor = ny > 0.93 && y < fy + 0.5 && y > fy - 0.5;
    let ao = 1; const metal = Rg[i + 1] > 0.5;
    const still = y < fy + 2.6 && Math.abs(x - HERO.x - 1) < 9 && z > HERO.z - 9 && z < HERO.z;      // the hero still life is lit by hand, not darkened like furniture feet
    if (!floor && !still) ao *= 0.5 + 0.5 * sstep(0, 9, y - fy);
    ao *= 0.6 + 0.4 * sstep(0, 14, Math.min(100 - Math.abs(x), 64 - Math.abs(z)));
    ao *= 1 - 0.4 * sstep(38, 72, y);
    if (floor) for (const o of OCC) ao *= 0.35 + 0.65 * sstep(-1, 6, Math.max(o[0] - x, x - o[1], o[2] - z, z - o[3]));
    C[i] *= Math.pow(ao, 1.3); C[i + 1] *= ao; C[i + 2] *= Math.pow(ao, 0.75);              // occluded = darker AND cooler
    let br = 0, bg = 0, bb = 0;
    for (const l of bake) {
      const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.rad * l.rad * 16) continue;
      // matt surfaces take the light softly (wrapped); metal only mirrors it: facets that face the source flare up, the others stay dark
      const d = Math.sqrt(d2) || 1, ndl = Math.max(0, (nx * dx + ny * dy + nz * dz) / d), f = l.k * (metal ? 0.06 + 0.9 * ndl * ndl : ndl * 0.85 + 0.15) / (1 + d2 / (l.rad * l.rad)) ** 1.5;
      // (a fire seen in metal is a bright orange-yellow reflection, not the deep red its light paints on a matt wall)
      if (metal) { br += l.c[0] * f; bg += Math.max(l.c[1], l.c[0] * 0.44) * f; bb += Math.max(l.c[2], l.c[0] * 0.2) * f; } else { br += l.c[0] * f; bg += l.c[1] * f; bb += l.c[2] * f; }
    }
    if (metal) { const h = hash(Math.floor(i / 9) * 0.731, 3.3), k = 0.82 + 1.05 * h * h * h, hot = sstep(0.8, 1, h); br *= k; bg *= k * (1.0 + 0.4 * hot); bb *= k * (1.0 + 0.9 * hot); }      // the brightest facets also go yellower, as a real highlight does
    B[i] = (br + bake.amb[0]) * ao; B[i + 1] = (bg + bake.amb[1]) * ao; B[i + 2] = (bb + bake.amb[2]) * ao;
  };
}

// ------------------------------------------------------------------ masonry
/** a wall face laid in courses of hand-cut stones: every one with chipped corners, bevelled edges and a face that is not quite flat. map(u, v, d) -> world point (d = out of the wall). o: { keep(u,v), rowH, minW, maxW, pal, relief, r } */
export function blocks(b, map, U0, U1, V0, V1, o) {
  const mt = o.mat ?? 'stone', rd = rng(o.seed || 7), pal = o.pal.map((h) => new THREE.Color(h)), rl = o.relief ?? 0.3, col = new THREE.Color();
  let v = V0, row = 0;
  while (v < V1 - 0.05) {
    const up = v > (o.fine ?? 14), sc = up ? 0.8 : 1; let h = Math.min(V1 - v, o.rowH * sc * (0.85 + 0.3 * rd())); if (V1 - v - h < 0.9) h = V1 - v;          // (no course so thin that nothing is left of it but its joints)
    let u = U0 - (row % 2 ? o.maxW * 0.5 : 0) * rd();          // (higher up, further from his eyes: smaller and simpler stones)
    while (u < U1 - 0.05) {
      const w = (o.minW + (o.maxW - o.minW) * rd()) * sc, ul = Math.max(u, U0), ur = Math.min(u + w, U1); u += w;
      let ua = ul, ub = ur; if (o.keep) { const n = Math.max(3, Math.ceil((ur - ul) / 0.45)), vm = v + h * 0.5; let s0 = -1, best = 0; for (let i = 0; i <= n; i++) { const ok = i < n && o.keep(ul + (ur - ul) * (i + 0.5) / n, vm); if (ok && s0 < 0) s0 = i; if (!ok && s0 >= 0) { if (i - s0 > best) { best = i - s0; ua = ul + (ur - ul) * s0 / n; ub = ul + (ur - ul) * i / n; } s0 = -1; } } if (!best) continue; }
      if (ub - ua < 0.7) continue;
      const g = (0.05 + 0.07 * rd()) * (o.gap ?? 0.6), x0 = ua + g, x1 = ub - g, y0 = v + g, y1 = v + h - g, W = x1 - x0, Hh = y1 - y0, m = Math.min(W, Hh), cut = () => m * (0.06 + 0.2 * rd() * rd()), bv = Math.min(o.bevel ?? 0.3, m * 0.095) * (0.75 + 0.5 * rd()), d0 = (rd() - 0.3) * rl, tu = (rd() - 0.5) * rl * 0.7, tv = (rd() - 0.5) * rl * 0.7;
      if (up) {
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, j = () => (rd() - 0.5) * 0.24, R = [[x0 + rd() * 0.16, y0 + rd() * 0.16], [x1 - rd() * 0.16, y0 + rd() * 0.16], [x1 - rd() * 0.16, y1 - rd() * 0.16], [x0 + rd() * 0.16, y1 - rd() * 0.16]], at = (p, q) => d0 + tu * (p - cx) / W * 2 + tv * (q - cy) / Hh * 2;
        const F = R.map(([p, q]) => { const a = p + Math.sign(cx - p) * bv * 1.2 + j() * bv, c = q + Math.sign(cy - q) * bv * 1.2 + j() * bv; return map(a, c, at(a, c)); }), E = R.map((q) => map(q[0], q[1], -(o.deep ?? 0.16))), mid = map(cx + j() * W, cy + j() * Hh, d0 + 0.1 * rl + 0.1 * rd());
        col.copy(pal[(rd() * pal.length) | 0]).multiplyScalar(0.88 + 0.24 * rd()); const op = { c: col, r: o.r ?? 0.9, tone: 0.1, mat: mt };
        for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; b.poly([mid, F[i], F[k]], { ...op, edge: 0, split: 0.05 }); b.poly([F[i], F[k], E[k], E[i]], { ...op, tone: 0.16, edge: 0, split: 0.02 }); }
        continue;
      }
      const C = [cut(), cut(), cut(), cut(), cut(), cut(), cut(), cut()], R = [[x0 + C[0], y0], [x1 - C[1], y0], [x1, y0 + C[2]], [x1, y1 - C[3]], [x1 - C[4], y1], [x0 + C[5], y1], [x0, y1 - C[6]], [x0, y0 + C[7]]];
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, I = R.map(([p, q]) => { const a = Math.sign(p - cx), c = Math.sign(q - cy), ip = p - a * bv * (Math.abs(p - cx) > W / 2 - 0.01 ? 1 : 0.45), iq = q - c * bv * (Math.abs(q - cy) > Hh / 2 - 0.01 ? 1 : 0.45); return [ip, iq, d0 + tu * (ip - cx) / W * 2 + tv * (iq - cy) / Hh * 2]; });
      col.copy(pal[(rd() * pal.length) | 0]).multiplyScalar(0.88 + 0.24 * rd()); const op = { c: col, r: o.r ?? 0.9, tone: 0.1, mat: mt }, lo = -(o.deep ?? 0.16);
      const mid = map(cx + (rd() - 0.5) * W * 0.3, cy + (rd() - 0.5) * Hh * 0.3, d0 + 0.1 * rl + 0.12 * rd()), F = I.map((q) => map(q[0], q[1], q[2])), E = R.map((q) => map(q[0], q[1], lo));
      for (let i = 0; i < 8; i += 2) b.poly([mid, F[i], F[i + 1], F[(i + 2) % 8]], { ...op, edge: 0, split: 0.05 });          // the face: four broad facets that meet off the middle
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.poly([F[i], F[j], E[j], E[i]], { ...op, tone: 0.16, edge: 0, split: 0.02 }); }
    }
    v += h; row++;
  }
}
/** the mortar behind the stones */
export function backing(b, map, U0, U1, V0, V1, keep, cell = 4, c = 0x6e5648, dp = 0.115) {
  const EX = 0.45, o = { c, tone: 0.1, r: 0.949, mat: 'plaster', edge: 0 };          // (0.949: the light oven knows it for mortar; EX: a little into the next wall, so that no slit is left in the corner)
  if (!keep) { const n = Math.max(1, Math.round((U1 - U0) / 12)); const m = Math.max(3, Math.round((V1 - V0) / 9)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = U0 + (U1 - U0) * i / n - (i ? 0 : EX), q = U0 + (U1 - U0) * (i + 1) / n + (i === n - 1 ? EX : 0), v0 = V0 + (V1 - V0) * j / m, v1 = V0 + (V1 - V0) * (j + 1) / m; b.quad(map(p, v0, -dp), map(q, v0, -dp), map(q, v1, -dp), map(p, v1, -dp), o); } return; }
  for (let u = U0; u < U1; u += cell) for (let v = V0; v < V1; v += cell) if (keep(u + cell / 2, v + cell / 2)) { const p = u - (u > U0 ? 0 : EX), q = u + cell >= U1 ? Math.max(u + cell, U1 + EX) : u + cell; b.quad(map(p, v, -dp), map(q, v, -dp), map(q, v + cell, -dp), map(p, v + cell, -dp), o); }
}
/** soft noise, 0..1, over a wall */
export const wallNoise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, h = (a, c) => { const q = Math.sin(a * 127.1 + c * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); }, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - w) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * w; };
export const RENDER = [0x8a6a68, 0xa9745a, 0xba8558, 0xa87054, 0xc49a6c, 0x94706a];
const _pc = new THREE.Color();
/** old plaster over the stones: large calm facets, a little uneven, their colour wandering from ochre to rose. Where it has come off (o.bare(u, v)) the masonry shows and it ends in a broken edge; o.open(u, v) is false in an opening.
 *  Gives back covered(u, v): true where no stone needs to be laid behind it. */
export function plastered(b, map, U0, U1, V0, V1, o = {}) {
  const sd = o.seed || 1, rd = rng(sd * 7 + 3), C = o.cell ?? 5.5, nu = Math.max(1, Math.round((U1 - U0) / C)), nv = Math.max(1, Math.round((V1 - V0) / C)), du = (U1 - U0) / nu, dv = (V1 - V0) / nv, d0 = o.proud ?? 0.34, rl = o.relief ?? 0.42, pal = (o.pal || RENDER).map((h) => new THREE.Color(h)), P = [], K = new Uint8Array(nu * nv);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i > 0 && i < nu, c = j > 0 && j < nv; P.push([U0 + du * (i + (a ? (rd() - 0.5) * 0.6 : 0)), V0 + dv * (j + (c ? (rd() - 0.5) * 0.6 : 0)), d0 + (rd() - 0.5) * rl]); }
  const at = (i, j) => P[i * (nv + 1) + j], bare = o.bare || (() => false), open = o.open || (() => true), on = (i, j) => i < 0 || j < 0 || i >= nu || j >= nv || K[i * nv + j] > 0, cell = (i, j) => [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], mid = (q) => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = cell(i, j), m = mid(q); K[i * nv + j] = !bare(m[0], m[1]) && open(m[0], m[1]) && q.every((p, k) => open(p[0], p[1]) && open((p[0] + q[(k + 1) % 4][0]) / 2, (p[1] + q[(k + 1) % 4][1]) / 2)) ? 1 : 0; }
  { // no strips and no crumbs: what stays is made of blocks two cells wide and high, and every patch is of some size (else it looks like cardboard nailed to the wall)
    const F = new Uint8Array(nu * nv), id = (i, j) => i * nv + j;
    for (let i = 0; i + 1 < nu; i++) for (let j = 0; j + 1 < nv; j++) if (K[id(i, j)] && K[id(i + 1, j)] && K[id(i, j + 1)] && K[id(i + 1, j + 1)]) F[id(i, j)] = F[id(i + 1, j)] = F[id(i, j + 1)] = F[id(i + 1, j + 1)] = 1;
    const seen = new Uint8Array(nu * nv), least = Math.max(5, Math.round((o.least ?? 150) / (du * dv)));
    for (let k = 0; k < F.length; k++) { if (!F[k] || seen[k]) continue; const Q = [k]; seen[k] = 1; for (let h = 0; h < Q.length; h++) { const i = (Q[h] / nv) | 0, j = Q[h] % nv; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + c; if (x < 0 || y < 0 || x >= nu || y >= nv) continue; const q = id(x, y); if (F[q] && !seen[q]) { seen[q] = 1; Q.push(q); } } } if (Q.length < least) for (const q of Q) F[q] = 0; }
    K.set(F);
  }
  const paint = (p) => { const t = Math.min(0.999, Math.max(0, wallNoise(p[0] / 13, p[1] / 10, sd) * 1.3 - 0.15)) * (pal.length - 1), k = t | 0; return _pc.clone().copy(pal[k]).lerp(pal[k + 1], t - k).multiplyScalar((0.8 + 0.4 * wallNoise(p[0] / 5, p[1] / 5, sd + 9)) * (0.7 + 0.3 * Math.min(1, Math.max(0, p[1] - V0) / 16))); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    if (!K[i * nv + j]) continue; const q0 = cell(i, j), m = mid(q0), turn = (i * 7 + j * 3 + sd) & 1;
    // the outline: a corner with nothing on either side has broken off; an open edge is bitten into
    const S = [!on(i, j - 1), !on(i + 1, j), !on(i, j + 1), !on(i - 1, j)], q = [], bare4 = [];
    for (let k = 0; k < 4; k++) {
      const p = q0[k], n = q0[(k + 1) % 4], l = q0[(k + 3) % 4], lp = (x, y, t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
      if (S[k] && S[(k + 3) % 4]) { q.push(lp(p, l, 0.24 + 0.3 * rd()), lp(p, n, 0.24 + 0.3 * rd())); bare4.push(1, S[k]); } else { q.push(p); bare4.push(S[k]); }
      if (S[k]) { const t = 0.35 + 0.3 * rd(), e = lp(p, n, t), w = 0.05 + 0.13 * rd(); q.push([e[0] + (m[0] - e[0]) * w, e[1] + (m[1] - e[1]) * w, e[2]]); bare4.push(1); }
    }
    const N = q.length, G = (p) => map(p[0], p[1], p[2]);
    if (N === 4) { const Q = turn ? [q[1], q[2], q[3], q[0]] : q; b.poly(Q.map(G), { c: pal[1], cs: Q.map(paint), r: o.r ?? 0.92, tone: 0.09, split: 0.06, mat: 'plaster', edge: 0 }); }
    else { const M = [m[0] + (rd() - 0.5) * du * 0.2, m[1] + (rd() - 0.5) * dv * 0.2, d0 + rl * 0.2 * rd()], cM = paint(M); for (let k = 0; k < N; k++) { const T = [M, q[k], q[(k + 1) % N]]; b.poly(T.map(G), { c: pal[1], cs: [cM, paint(T[1]), paint(T[2])], r: o.r ?? 0.92, tone: 0.07, split: 0, mat: 'plaster', edge: 0 }); } }
    for (let k = 0; k < N; k++) if (bare4[k]) { const p = q[k], s = q[(k + 1) % N], mu = (p[0] + s[0]) / 2, mv = (p[1] + s[1]) / 2; b.poly([G(p), G(s), map(s[0], s[1], -0.12), map(p[0], p[1], -0.12)], { c: 0xb49a84, r: 0.95, tone: 0.16, mat: 'plaster', edge: 0, face: map(mu + (mu - m[0]) * 40, mv + (mv - m[1]) * 40, 0) }); }
  }
  return (u, v) => { const i = Math.floor((u - U0) / du), j = Math.floor((v - V0) / dv); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (!on(i + a, j + c)) return false; return true; };
}
/** plaster and stone on one wall: stones at the foot, round every opening (keep(m): the test for openings widened by m) and in patches. Gives back where stones are laid. o: { seed, foot, ring, ragged, patch (0..1: higher = less bare stone), pal } */
export function facing(b, map, U0, U1, V0, V1, keep, o = {}) {
  const sd = o.seed || 1, foot = o.foot ?? 4.5, cov = plastered(b, map, U0, U1, V0, V1, { ...o, open: keep && keep(o.open ?? 1.9), bare: (u, v) => v < foot + 7 * wallNoise(u / 9, 0.5, sd) || (keep && !keep((o.ring ?? 3.4) + (o.ragged ?? 5) * wallNoise(u / 6, v / 6, sd + 2))(u, v)) || wallNoise(u / 13, v / 9, sd + 5) > (o.patch ?? 0.74) }), k2 = keep && keep(o.stone ?? 2.0);
  return (u, v) => (!k2 || k2(u, v)) && !cov(u, v);
}
export const inArch = (u, v, A, m = 0) => Math.abs(u - A.uc) < A.hw + m && v > A.sill - m && (v < A.vA || (u - A.uc) ** 2 + (v - A.vA) ** 2 < (A.hw + m) ** 2);
/** an arched opening with its stone surround (voussoirs), the reveal through the wall and optionally a back. */
export function arch(b, map, A, o) {
  const rd = rng(o.seed || 3), pal = o.pal.map((h) => new THREE.Color(h)), n = o.n || 9, P = [], nj = Math.max(1, Math.round((A.vA - A.sill) / (o.block || 4.2)));
  for (let i = 0; i <= nj; i++) P.push([A.uc - A.hw, A.sill + (A.vA - A.sill) * i / nj, -1, 0]);
  for (let i = 1; i < n; i++) { const a = Math.PI - i / n * Math.PI; P.push([A.uc + Math.cos(a) * A.hw, A.vA + Math.sin(a) * A.hw, Math.cos(a), Math.sin(a)]); }
  for (let i = nj; i >= 0; i--) P.push([A.uc + A.hw, A.sill + (A.vA - A.sill) * i / nj, 1, 0]);
  const pr = o.proud ?? 1, mid = map(A.uc, (A.sill + A.vA) / 2, -o.depth / 2), sv = b.face, mo = { c: 0x8c7666, tone: 0.1, r: 0.949, mat: 'plaster', edge: 0 };
  for (let i = 0; i < P.length - 1; i++) {          // the mortar behind the voussoirs, out into the wall, and in the reveal: nowhere does one see through between two stones
    const a = P[i], c = P[i + 1], q = (p, w, d) => map(p[0] + p[2] * w, p[1] + p[3] * w, d);
    b.quad(q(a, 0.06, pr * 0.42), q(c, 0.06, pr * 0.42), q(c, o.ring * 0.8, pr * 0.42), q(a, o.ring * 0.8, pr * 0.42), mo); if (!o.free) b.quad(q(a, 0.06, -0.17), q(c, 0.06, -0.17), q(c, o.ring * 1.5, -0.17), q(a, o.ring * 1.5, -0.17), mo);
    b.quad(q(a, 0.09, pr * 0.42), q(c, 0.09, pr * 0.42), q(c, 0.09, -o.depth), q(a, 0.09, -o.depth), { ...mo, face: mid });
  }
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], c = P[i + 1], rw = o.ring * (0.85 + 0.35 * rd()), p = pr * (0.7 + 0.6 * rd()), col = pal[(rd() * pal.length) | 0], s = 0.016;
    const ia = [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s], ic = [c[0] + (a[0] - c[0]) * s, c[1] + (a[1] - c[1]) * s];
    const oa = [ia[0] + a[2] * rw, ia[1] + a[3] * rw], oc = [ic[0] + c[2] * rw, ic[1] + c[3] * rw];
    const op = { c: col, r: 0.9, tone: 0.12, mat: 'stone' }, Q = [ia, ic, oc, oa], mx = (ia[0] + ic[0] + oc[0] + oa[0]) / 4, my = (ia[1] + ic[1] + oc[1] + oa[1]) / 4, bv = Math.min(0.36, pr * 0.5 + 0.12), lo = p - bv * 0.9;
    const I = Q.map((q) => { const dx = mx - q[0], dy = my - q[1], l = Math.hypot(dx, dy) || 1, t = bv * (1.1 + 0.7 * rd()) / l; return map(q[0] + dx * t, q[1] + dy * t, p + (rd() - 0.5) * 0.12); }), E = Q.map((q) => map(q[0], q[1], lo));
    b.poly(I, { ...op, edge: 0, split: 0.05 }); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.poly([I[k], I[j], E[j], E[k]], { ...op, tone: 0.16, edge: 0 }); }      // the face of the voussoir and its worn edges
    b.quad(map(oa[0], oa[1], lo), map(oc[0], oc[1], lo), map(oc[0], oc[1], -0.2), map(oa[0], oa[1], -0.2), { ...op, face: map(oa[0] + a[2] * 50, oa[1] + a[3] * 50 + 20, 30) });
    b.quad(map(ia[0], ia[1], lo), map(ic[0], ic[1], lo), map(ic[0], ic[1], -o.depth), map(ia[0], ia[1], -o.depth), { ...op, face: mid });      // reveal
  }
  if (o.back !== undefined) b.poly(P.map((p) => map(p[0], p[1], -o.depth)), { c: o.back, r: 0.95, tone: 0.05, mat: 'plaster', edge: 0 });
  b.face = sv;
}

/** terracotta tiles: every tile is its own slightly tilted facet with bevelled edges and a dark joint; tone and wetness differ tile by tile */
export function tiles(b, x0, x1, z0, z1, y, s, rd, tint, cx, cz, o2 = null) {
  const T = new THREE.Color();
  b.quad([x0, y - 0.16, z0], [x0, y - 0.16, z1], [x1, y - 0.16, z1], [x1, y - 0.16, z0], { c: T.set(0x1a100e).multiply(tint).clone(), tone: 0, r: 0.5, face: [0, 1e4, 0] });
  for (let x = x0; x < x1 - 0.05; x += s) for (let z = z0; z < z1 - 0.05; z += s) {
    const g = 0.016 * s, bv = 0.035 * s, xa = x + g, xb = Math.min(x + s, x1) - g, za = z + g, zb = Math.min(z + s, z1) - g, tl = 0.022 * s, wet = rd();
    const ha = y + (rd() - 0.5) * tl, hb = y + (rd() - 0.5) * tl, hc = y + (rd() - 0.5) * tl, hd = y + (rd() - 0.5) * tl, k = rd();
    if (o2) { const pal = o2.pal; T.set(pal[(rd() * pal.length) | 0]); T.multiplyScalar(1 - o2.vary + 2 * o2.vary * rd()); if (k < 0.1) T.multiplyScalar(0.82); else if (k > 0.93) T.lerp(_paleB, 0.18); T.multiply(tint); }      // (the game set: a calmer spread of tones, see FLOOR_T)
    else { T.set(TILE[(rd() * TILE.length) | 0]); T.multiplyScalar(0.72 + 0.56 * rd()); if (k < 0.12) T.multiplyScalar(0.62); else if (k > 0.9) T.lerp(_pale, 0.3); T.multiply(tint); }
    const o = { c: T.clone(), r: wet < 0.7 ? 0.1 + 0.1 * rd() : 0.26 + 0.3 * rd(), tone: 0.2, split: 0.04, face: [x, 1e4, z] };
    const near = typeof cx === "function" ? cx(x, z) : Math.abs(x - cx) < 46 && Math.abs(z - cz) < 60;                 // bevels only where the camera can come close
    if (!near) { b.quad([xa, ha, za], [xa, hb, zb], [xb, hc, zb], [xb, hd, za], o); continue; }
    const A = [xa + bv, ha, za + bv], B = [xa + bv, hb, zb - bv], C = [xb - bv, hc, zb - bv], D = [xb - bv, hd, za + bv], lo = y - 0.09, e = { ...o, c: T.clone().multiplyScalar(0.7), split: 0 };
    b.quad(A, B, C, D, o);
    b.quad([xa, lo, za], [xa, lo, zb], B, A, e); b.quad([xa, lo, zb], [xb, lo, zb], C, B, e); b.quad([xb, lo, zb], [xb, lo, za], D, C, e); b.quad([xb, lo, za], [xa, lo, za], A, D, e);
  }
}
const _pale = new THREE.Color(0xc98a62), _paleB = new THREE.Color(0xa08470);
/** a worn, wet wooden floor: long boards laid east-west with staggered butt joints; every board its own tone, tilt and sheen */
export function planks(b, x0, x1, z0, z1, y, rd, tint, cx) {
  const T = new THREE.Color();
  b.quad([x0, y - 0.14, z0], [x0, y - 0.14, z1], [x1, y - 0.14, z1], [x1, y - 0.14, z0], { c: 0x0c0808, tone: 0, r: 0.5, face: [0, 1e4, 0] });
  for (let z = z0; z < z1 - 0.05;) {
    const w = Math.min(z1 - z, 1.15 + 0.8 * rd()); let x = x0 - rd() * 8;
    while (x < x1 - 0.05) {
      const near = Math.abs(x - cx) < 40, len = near ? 5 + rd() * 7 : 24 + rd() * 16, xa = Math.max(x, x0) + 0.035, xb = Math.min(x + len, x1) - 0.035, za = z + 0.03, zb = z + w - 0.03, k = rd(); x += len;
      if (xb - xa < 0.3) continue;
      T.set(PLANK[(rd() * PLANK.length) | 0]); if (k < 0.15) T.multiplyScalar(0.7); else if (k > 0.88) T.multiplyScalar(1.3); T.multiply(tint);
      const t = () => y + (rd() - 0.5) * 0.035, o = { c: T.clone(), r: rd() < 0.75 ? 0.1 + 0.12 * rd() : 0.3 + 0.3 * rd(), tone: 0.16, split: 0.05, face: [xa, 1e4, za] };
      if (!near) { b.quad([xa, t(), za], [xa, t(), zb], [xb, t(), zb], [xb, t(), za], o); continue; }
      const n = Math.max(1, Math.round((xb - xa) / 4.5)); let ha = t(), hb = t();           // a long board is a few facets end to end: each mirrors the lamps a little differently
      for (let i = 0; i < n; i++) { const u0 = xa + (xb - xa) * i / n, u1 = xa + (xb - xa) * (i + 1) / n, hc = t(), hd = t(); b.quad([u0, ha, za], [u0, hb, zb], [u1, hc, zb], [u1, hd, za], o); ha = hd; hb = hc; }
    }
    z += w;
  }
}

// ------------------------------------------------------------------ props (all written into a builder at a position)
export * from './things.js';
import { pan, lamp, jar, plates, bottle, tomato, garlic, leaf, bougainvillea, vine, basilPot, cheeseWedge, JARC } from './things.js';
export function crumbs(b, x, y, z, n, spread, rd, c = 0xd89a4c) { for (let i = 0; i < n; i++) { const s = 0.06 + 0.16 * rd() * rd(); b.add(new THREE.TetrahedronGeometry(s), { pos: [x + (rd() - 0.5) * 2 * spread, y + s * 0.4, z + (rd() - 0.5) * 2 * spread], rot: [rd() * 6, rd() * 6, 0], c, r: 0.7, tone: 0.2, pair: false }); } }

// ------------------------------------------------------------------ the room
export function buildRoom(M) {
  const shade = makeShade(M.bake), rd = rng(11);
  const sh = new FB(1), pr = new FB(2), fo = new FB(3), cl = new FB(4), fl = new FB(5);        // shell, props, foliage (two-sided), cloth (textured), wet floor
  pr.dent = M.dent ?? 0.24;                                                                  // how hammered the metal is (read once, when the mesh is built)
  sh.face = [0, 28, 0];

  // ---- floors: wet terracotta, every tile a slightly tilted facet so that each mirrors a different piece of the room
  const tint = new THREE.Color().fromArray(M.floorTint || [1, 1, 1]);
  tiles(fl, R.x0, R.x1, R.z0, R.daisZ, 0, 4, rd, tint, HERO.x, HERO.z);
  if (M.planks) planks(fl, R.x0, R.x1, R.daisZ, R.z1, R.daisH, rd, new THREE.Color().fromArray(M.planks), HERO.x); else tiles(fl, R.x0, R.x1, R.daisZ, R.z1, R.daisH, 2.5, rd, tint, HERO.x, HERO.z);
  for (let x = R.x0; x < R.x1; x += 10) pr.add(GEO.cbox(9.8, R.daisH + 0.1, 1.4, 0.3), { pos: [x + 5, R.daisH / 2 - 0.02, R.daisZ - 0.3], c: STONE[(rd() * 5) | 0], r: 0.5, tone: 0.14, jit: 0.1 });

  // ---- walls
  const back = (u, v, d) => [u, v, R.z0 + d], front = (u, v, d) => [u, v, R.z1 - d], left = (u, v, d) => [R.x0 + d, v, u], right = (u, v, d) => [R.x1 - d, v, u];
  const ovenFace = (u, v, d) => [u, v, OVEN.z + d], mouth = { uc: OVEN.x, hw: OVEN.hw, sill: OVEN.base, vA: OVEN.vA };
  const keepBack = (m) => (u, v) => !inArch(u, v, WIN, m) && !inArch(u, v, NICHE, m) && !(u > OVEN.x0 && u < OVEN.x1 && v < 58);
  blocks(sh, back, R.x0, R.x1, 0, 17, { keep: keepBack(4.2), rowH: 4.4, minW: 6, maxW: 11, pal: STONE, relief: 0.5, seed: 21 });
  blocks(sh, back, R.x0, R.x1, 17, R.spring, { keep: keepBack(4.2), rowH: 3.0, minW: 4.5, maxW: 8.5, pal: BRICK, relief: 0.4, seed: 22 });
  backing(sh, back, R.x0, R.x1, 0, R.spring, keepBack(2.2));
  for (const [m, s] of [[front, 31], [left, 41], [right, 51]]) {
    const U0 = m === front ? R.x0 : R.z0, U1 = m === front ? R.x1 : R.z1, top = m === front ? R.spring : R.crown, keep = m === front ? null : (u, v) => v < vaultY(u) + 1;
    blocks(sh, m, U0, U1, 0, 17, { rowH: 4.4, minW: 6, maxW: 11, pal: STONE, relief: 0.5, seed: s, keep });
    blocks(sh, m, U0, U1, 17, top, { rowH: 3.2, minW: 5, maxW: 9, pal: BRICK, relief: 0.4, seed: s + 1, keep });
    backing(sh, m, U0, U1, 0, top, null);
  }
  arch(sh, back, WIN, { ring: 6.2, depth: 7, proud: 1.1, pal: STONE, n: 11, seed: 5 });
  pr.add(GEO.cbox(WIN.hw * 2 + 13, 2, 10.5, 0.4), { pos: [WIN.uc, WIN.sill - 1, R.z0 - 1.6], c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.15 });
  arch(sh, back, NICHE, { ring: 4.4, depth: 5, proud: 0.8, pal: STONE, n: 7, seed: 6, back: 0x4a3a34 });
  // window frame: dark mullions (bars are part of the props mesh so they throw shadow stripes)
  const wz = R.z0 - 4.5, bar = (x, y, w, h) => pr.add(GEO.box(w, h, 0.6), { pos: [x, y, wz], c: 0x100e18, r: 0.6, tone: 0.1 });
  for (const k of [-0.5, 0, 0.5]) bar(WIN.uc + k * WIN.hw, (WIN.sill + WIN.vA + WIN.hw * (k ? 0.87 : 1)) / 2, 0.75, WIN.vA + WIN.hw * (k ? 0.87 : 1) - WIN.sill);
  for (const k of [-1, 1]) bar(WIN.uc + k * (WIN.hw - 0.4), (WIN.sill + WIN.vA) / 2, 1.0, WIN.vA - WIN.sill); bar(WIN.uc, WIN.sill + 0.5, WIN.hw * 2, 1.0);
  pr.add(GEO.torus(WIN.hw - 0.4, 0.5, 4, 14, Math.PI), { pos: [WIN.uc, WIN.vA, wz], c: 0x100e18, tone: 0.1 });
  for (let y = WIN.sill + 6.75; y <= WIN.vA + 0.1; y += 6.75) bar(WIN.uc, y, WIN.hw * 2, 0.7);
  for (const a of [0.52, 1.05, 2.09, 2.62]) pr.add(GEO.box(WIN.hw * 0.5, 0.45, 0.45), { pos: [WIN.uc + Math.cos(a) * WIN.hw * 0.75, WIN.vA + Math.sin(a) * WIN.hw * 0.75, wz], rot: [0, 0, a], c: 0x1a1c2a, tone: 0.1 });
  pr.add(GEO.torus(WIN.hw * 0.5, 0.25, 4, 10, Math.PI), { pos: [WIN.uc, WIN.vA, wz], c: 0x1a1c2a, tone: 0.1 });

  // ---- barrel vault (brick) + stone ribs + timber tie beams
  const NA = 12, vp = (x, j) => { const z = R.z0 + (R.z1 - R.z0) * j / NA; return [x, vaultY(z) - (j % 2 ? 0 : 0.25), z]; };
  for (let x = R.x0; x < R.x1; x += 10) for (let j = 0; j < NA; j++) sh.quad(vp(x + 0.1, j), vp(x + 9.9, j), vp(x + 9.9, j + 1), vp(x + 0.1, j + 1), { c: BRICK[(rd() * 4) | 0], r: 0.95, tone: 0.2 });
  for (const x of [-64, -12, 40, 92]) for (let j = 0; j < NA; j++) { const a = vp(x, j), c = vp(x, j + 1); pr.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 1.2, (a[2] + c[2]) / 2], [-Math.atan2(c[1] - a[1], c[2] - a[2]), 0, 0]); pr.add(GEO.cbox(5, 2.6, Math.hypot(c[1] - a[1], c[2] - a[2]) * 0.98, 0.4), { c: STONE[(rd() * 5) | 0], r: 0.9, tone: 0.14, jit: 0.12 }); pr.pop(); }
  for (const x of [-78, -52, -26, 0, 26, 52, 78]) pr.add(GEO.cbox(4.2, 4.8, 127, 0.5), { pos: [x, 52 + 0.6 * Math.sin(x), 0], rot: [0, 0, 0.03 * Math.sin(x * 2)], c: WOOD_D, c2: 0x5a3a22, r: 0.85, tone: 0.2, jit: 0.3 });

  // ---- brick oven on the back wall (east), its fire lit from inside
  const keepOven = (m) => (u, v) => !inArch(u, v, mouth, m);
  blocks(sh, ovenFace, OVEN.x0, OVEN.x1, 0, 36, { keep: keepOven(2.4), rowH: 2.8, minW: 4, maxW: 7, pal: BRICK, relief: 0.4, seed: 61 }); backing(sh, ovenFace, OVEN.x0, OVEN.x1, 0, 36, keepOven(1.2), 2);
  for (const [x, s] of [[OVEN.x0, -1], [OVEN.x1, 1]]) { const m = (u, v, d) => [x + s * d, v, u]; sh.face = [x + s * 60, 20, -58]; blocks(sh, m, R.z0, OVEN.z, 0, 36, { rowH: 2.8, minW: 4, maxW: 7, pal: BRICK, seed: 63 + s }); backing(sh, m, R.z0, OVEN.z, 0, 36, null); }
  sh.face = [42, 30, 40];
  arch(sh, ovenFace, mouth, { ring: 3.4, depth: 10, proud: 0.7, pal: [0xa3563a, 0x8a4a36, 0xb86a4a], n: 9, seed: 8, block: 2.6, back: 0x2a1410 });
  sh.quad([OVEN.x - 7, OVEN.base, OVEN.z], [OVEN.x + 7, OVEN.base, OVEN.z], [OVEN.x + 7, OVEN.base, OVEN.z - 10], [OVEN.x - 7, OVEN.base, OVEN.z - 10], { c: 0x3a221a, face: [42, 1e3, -57] });
  for (let i = 0; i < 4; i++) {                                                           // the hood tapers up into the vault
    const t0 = i / 4, t1 = (i + 1) / 4, xa = (t) => OVEN.x0 + 9 * t, xb = (t) => OVEN.x1 - 9 * t, zf = (t) => OVEN.z - 7 * t, y = (t) => 37 + 24 * t, c = [0xb89a7c, 0xa88a6e, 0xc4a686][i % 3];
    sh.quad([xa(t0), y(t0), zf(t0)], [xb(t0), y(t0), zf(t0)], [xb(t1), y(t1), zf(t1)], [xa(t1), y(t1), zf(t1)], { c, r: 0.95, tone: 0.12 });
    sh.quad([xa(t0), y(t0), zf(t0)], [xa(t1), y(t1), zf(t1)], [xa(t1), y(t1), R.z0], [xa(t0), y(t0), R.z0], { c, r: 0.95, tone: 0.12, face: [-200, 40, -40] });
    sh.quad([xb(t0), y(t0), zf(t0)], [xb(t1), y(t1), zf(t1)], [xb(t1), y(t1), R.z0], [xb(t0), y(t0), R.z0], { c, r: 0.95, tone: 0.12, face: [300, 40, -40] });
  }
  sh.face = [0, 28, 0];
  pr.add(GEO.cbox(34.5, 1.6, 14.5, 0.4), { pos: [OVEN.x, 36.6, OVEN.z - 5.6], c: 0x8d8279, r: 0.8, tone: 0.12, jit: 0.15 });
  pr.add(GEO.cbox(20, 1.2, 4, 0.3), { pos: [OVEN.x, OVEN.base - 0.5, OVEN.z + 1.2], c: 0x9a8e80, r: 0.7, tone: 0.12, jit: 0.12 });
  for (let i = 0; i < 4; i++) pr.add(GEO.cyl(0.55, 0.7, 5.5, 5), { pos: [OVEN.x - 2.5 + i * 1.6, OVEN.base + 0.7 + (i % 2) * 0.7, OVEN.z - 5.5], rot: [1.57, 0.5 * i - 0.7, 0], c: 0x2a1610, e: 0.6, tone: 0.3 });

  // ---- the copper cauldron on its ember hearth: hammered facets (dark burnt base, bright shoulder), rolled rim, riveted loop handles
  const C = CAULDRON, ck = C.k;
  pr.push([C.x, 0, C.z], null, ck);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; pr.add(GEO.cbox(3.6, 2.0 + 0.5 * rd(), 2.2, 0.4), { pos: [Math.cos(a) * 6.0, 1.0, Math.sin(a) * 6.0], rot: [0, -a + 1.57, 0], c: STONE[(rd() * 5) | 0], r: 0.85, tone: 0.14, jit: 0.2 }); }
  pr.add(GEO.cyl(5.0, 5.0, 0.5, 9), { pos: [0, 0.6, 0], c: 0xff5a1a, e: 4, tone: 0.5, pair: false, jit: 0.2 });
  for (let i = 0; i < 7; i++) pr.add(GEO.cyl(0.5, 0.6, 5.2, 5), { pos: [Math.cos(i * 2.4) * 2.4, 1.0 + (i % 2) * 0.5, Math.sin(i * 2.4) * 2.4], rot: [1.57, i * 0.9, 0], c: 0x3a1c12, e: 0.5, tone: 0.3 });       // charred logs
  pr.add(GEO.lathe([[0, 2.5], [4.0, 2.55], [6.0, 2.9], [6.9, 3.6], [7.25, 4.6], [7.36, 5.8], [7.4, 7.0], [7.4, 8.2], [7.38, 9.4], [7.3, 10.6]], 40), { c: 0x8a4a2c, c2: 0xd88a5a, m: 1, r: 0.3, tone: 0.12, hue: 0.1, pair: false, jit: 0.1 });      // every triangle its own facet: hammered copper
  pr.add(GEO.torus(7.3, 0.6, 5, 24), { pos: [0, 10.7, 0], rot: [1.5708, 0, 0], c: 0xf0aa7c, m: 1, r: 0.22, tone: 0.16, hue: 0.1, e: 0.1 });
  pr.add(GEO.lathe([[6.9, 10.7], [6.4, 9.8], [0, 9.5]], 12), { c: 0x9a3a16, c2: 0x5a2410, m: 0.2, r: 0.3, tone: 0.25, e: 0.06 });
  for (const a of [0.95, -2.3]) {
    pr.push([Math.cos(a) * 7.45, 8.6, Math.sin(a) * 7.45], [0, 1.5708 - a, 0]);
    pr.add(GEO.torus(2.2, 0.42, 5, 9, Math.PI), { rot: [1.95, 0, 0], c: 0xf0a878, m: 1, r: 0.28, tone: 0.16, hue: 0.1, pair: false });
    for (const sx of [-2.2, 2.2]) pr.add(GEO.cbox(1.3, 1.7, 0.6, 0.15), { pos: [sx, 0, 0.1], c: 0xd08a5a, m: 1, r: 0.35, tone: 0.16, hue: 0.1 });
    pr.pop();
  }
  for (let i = 0; i < 3; i++) pr.add(GEO.box(0.9, 2.6, 0.9), { pos: [Math.cos(i * 2.09 + 0.5) * 4.6, 1.4, Math.sin(i * 2.09 + 0.5) * 4.6], ...IRON });
  pr.pop();

  // ---- the island: distressed teal paint, plates on its shelves, worn timber top
  const I = ISLAND, ix = (I.x0 + I.x1) / 2, iz = (I.z0 + I.z1) / 2, tl = (k) => ({ c: [0x2f584f, 0x366558, 0x2a4e47][k % 3], c2: [TEAL, TEAL_D, 0x4e8675][k % 3], r: 0.75, tone: 0.2, jit: 0.1 });
  pr.add(GEO.cbox(27.5, 1.6, 13.4, 0.4), { pos: [ix, I.h - 0.8, iz], c: 0x8a7458, c2: 0xb09a78, r: 0.6, tone: 0.14, jit: 0.14 });
  pr.add(GEO.cbox(24, 1.3, 10, 0.3), { pos: [ix, 0.65, iz], c: 0x3a3a34, tone: 0.15, jit: 0.1 });
  for (const x of [I.x0 + 0.9, I.x1 - 0.9]) for (const z of [I.z0 + 0.9, I.z1 - 0.9]) pr.add(GEO.cbox(1.7, 10.4, 1.7, 0.25), { pos: [x, 6.5, z], ...tl(1) });
  for (let i = 0; i < 4; i++) pr.add(GEO.cbox(2.3, 9.6, 0.6, 0.15), { pos: [I.x0 + 2.9 + i * 2.42, 6.4, I.z1 - 0.7], ...tl(i) });                 // solid plank front (west part)
  for (let i = 0; i < 10; i++) pr.add(GEO.cbox(2.4, 9.8, 0.5, 0.15), { pos: [I.x0 + 1.6 + i * 2.42, 6.4, I.z0 + 0.6], ...tl(i + 1) });               // back
  for (const x of [I.x0 + 0.5, I.x1 - 0.5]) for (let i = 0; i < 4; i++) pr.add(GEO.cbox(0.5, 9.8, 2.4, 0.15), { pos: [x, 6.4, I.z0 + 1.9 + i * 2.45], ...tl(i + 2) });
  for (const x of [-7.6, -0.4]) pr.add(GEO.cbox(0.8, 10, 9.6, 0.2), { pos: [x, 6.4, iz], ...tl(2) });
  for (const y of [1.6, 6.6, 10.9]) pr.add(GEO.cbox(15, 0.7, 9.8, 0.2), { pos: [-0.4, y, iz], ...tl(0) });
  plates(pr, -4, 2, I.z1 - 3.2, 7); plates(pr, 3.2, 2, I.z1 - 3.4, 4, 2.0); plates(pr, -4.2, 7, I.z1 - 3.2, 9); plates(pr, 3.4, 7, I.z1 - 3.3, 3, 1.8);
  pr.add(GEO.lathe([[0, 0], [1.0, 0], [1.9, 1.3]], 8), { pos: [3.6, 8.2, I.z1 - 3.3], ...COPPER });
  // on top: basket of tomatoes, oil, a pot of rosemary, a board with vegetables
  pr.add(GEO.lathe([[0, 0], [2.3, 0], [3.3, 2.1], [3.45, 2.2]], 9), { pos: [-2.5, I.h, iz + 1], c: 0x8a5a2a, c2: 0xb88a4a, r: 0.8, tone: 0.3, jit: 0.08 });
  for (let i = 0; i < 7; i++) tomato(pr, fo, -2.5 + Math.cos(i * 1.05) * (i < 6 ? 1.9 : 0), I.h + 2.3 + (i < 6 ? 0 : 0.9), iz + 1 + Math.sin(i * 1.05) * (i < 6 ? 1.9 : 0), 1.0, i);
  bottle(pr, 1.6, I.h, iz + 0.5, 0xb8a02a, 1.25, 0.5); bottle(pr, 4.6, I.h, iz - 1.5, 0x9aa89a, 1.15, 0.1); bottle(pr, 3.2, I.h, iz - 2.6, 0x3a5a2a, 1.0, 0.05);
  pr.add(GEO.cyl(1.3, 1.1, 2.4, 7), { pos: [3.4, I.h + 1.2, iz + 1.6], ...STEEL });
  for (let i = 0; i < 9; i++) leaf(fo, [3.4 + (rd() - 0.5), I.h + 2.3, iz + 1.6 + (rd() - 0.5)], rd() * 6.3, -1.2 + rd() * 0.5, 2.6 + rd() * 1.6, 0x4f7a3a, 0.1);
  pr.add(GEO.cbox(7, 0.5, 4.6, 0.15), { pos: [-11.5, I.h + 0.25, iz + 1.4], rot: [0, 0.15, 0], c: WOOD_L, r: 0.7, tone: 0.12, jit: 0.05 });
  for (let i = 0; i < 4; i++) tomato(pr, fo, -13 + i * 1.5, I.h + 1.2, iz + 1 + Math.sin(i * 2) * 0.9, 0.75, i + 3);
  for (let i = 0; i < 5; i++) pr.add(GEO.ico(0.8 + 0.4 * rd(), 0), { pos: [-9.5 + rd() * 2, I.h + 1.1, iz - 1.5 + rd() * 2], rot: [rd(), rd(), 0], c: [0x4f8f2f, 0x86b03a, 0xe0a82a, 0x7a2a5a][i % 4], r: 0.5, tone: 0.25, pair: false });

  // ---- prep table (west), stone counter under the window, stove + side table (east)
  const table = (x0, x1, z0, z1, h, c) => {
    pr.add(GEO.cbox(x1 - x0 + 1.6, 1.3, z1 - z0 + 1.2, 0.35), { pos: [(x0 + x1) / 2, h - 0.65, (z0 + z1) / 2], c, c2: WOOD_L, r: 0.7, tone: 0.16, jit: 0.14 });
    for (const x of [x0 + 1, x1 - 1]) for (const z of [z0 + 1, z1 - 1]) pr.add(GEO.cbox(1.5, h - 1.2, 1.5, 0.25), { pos: [x, (h - 1.2) / 2, z], c: WOOD_D, c2: c, r: 0.8, tone: 0.18, jit: 0.1 });
    pr.add(GEO.cbox(x1 - x0 - 2, 1.0, 0.7, 0.2), { pos: [(x0 + x1) / 2, 3.2, z0 + 1], c: WOOD_D, tone: 0.18, jit: 0.08 }); pr.add(GEO.cbox(x1 - x0 - 2, 1.0, 0.7, 0.2), { pos: [(x0 + x1) / 2, 3.2, z1 - 1], c: WOOD_D, tone: 0.18, jit: 0.08 });
  };
  table(-50, -24, -40, -30, 12.4, WOOD);
  pr.add(GEO.lathe([[0, 0], [2.6, 0], [3.0, 3.4], [3.2, 3.5]], 9), { pos: [-44, 12.4, -35], ...COPPER, jit: 0.08 }); pr.add(GEO.cbox(6, 0.5, 4, 0.15), { pos: [-33, 12.65, -34], c: WOOD_L, tone: 0.12 });
  for (let i = 0; i < 6; i++) pr.add(GEO.ico(0.7 + 0.5 * rd(), 0), { pos: [-35 + rd() * 5, 13.5, -35 + rd() * 2.4], rot: [rd(), rd(), 0], c: [0x4f8f2f, 0x86b03a, 0xc0392b][i % 3], r: 0.45, tone: 0.25, pair: false });
  pr.add(GEO.cbox(37, 11.6, 9.4, 0.5), { pos: [-44, 5.8, -59.2], c: 0x6f6a74, c2: 0x8d8279, r: 0.85, tone: 0.16, jit: 0.22 }); pr.add(GEO.cbox(38.4, 1.4, 10.4, 0.4), { pos: [-44, 12.3, -59], c: 0x9a8e80, r: 0.55, tone: 0.12, jit: 0.15 });
  pr.add(GEO.lathe([[0, 0], [2.2, 0], [2.6, 2.6], [2.2, 3.4], [2.4, 3.6]], 8), { pos: [-58, 13, -58], ...COPPER, jit: 0.07 }); for (let i = 0; i < 4; i++) jar(pr, -34 + i * 2.6, 13, -59 + (i % 2), 0.9 + 0.3 * rd(), 2.2 + rd(), JARC[(rd() * 8) | 0], rd);
  bottle(pr, -29, 13, -57, 0x3a5a2a, 1.2); bottle(pr, -52, 13, -60, 0xb8a02a, 1.1, 0.3);
  const S = STOVE, sx = (S.x0 + S.x1) / 2, sz = (S.z0 + S.z1) / 2;
  pr.add(GEO.cbox(18, 11.4, 12, 0.4), { pos: [sx, 5.9, sz], c: 0x3a1614, c2: 0x5a221c, r: 0.35, m: 0.3, tone: 0.16, jit: 0.1 }); pr.add(GEO.cbox(18.8, 1.0, 12.8, 0.3), { pos: [sx, S.h - 0.5, sz], c: 0x2a2630, m: 0.8, r: 0.4, tone: 0.2, jit: 0.08 });
  pr.add(GEO.cbox(12, 6, 0.5, 0.2), { pos: [sx, 5, S.z1 + 0.15], c: 0x2a1210, m: 0.4, r: 0.3, tone: 0.15 }); pr.add(GEO.cbox(10, 0.5, 0.9, 0.15), { pos: [sx, 8.6, S.z1 + 0.7], c: 0xb89a5a, m: 1, r: 0.3 });
  pr.add(GEO.cbox(9.4, 3.4, 0.3, 0.1), { pos: [sx, 5.2, S.z1 + 0.42], c: 0xc8401a, c2: 0xff8a30, e: 1.5, tone: 0.5, pair: false }); for (let i = 0; i < 7; i++) pr.add(GEO.box(0.6, 3.8, 0.3), { pos: [sx - 4.2 + i * 1.4, 5.2, S.z1 + 0.6], ...IRON });       // the firebox door: glowing embers behind iron bars
  for (let i = 0; i < 5; i++) pr.add(GEO.cyl(0.5, 0.6, 0.6, 6), { pos: [S.x0 + 2.5 + i * 3.2, 10.4, S.z1 + 0.3], rot: [1.57, 0, 0], c: 0xb89a5a, m: 1, r: 0.3, tone: 0.2 });
  for (const [x, z] of [[S.x0 + 4.6, S.z1 - 3.2], [S.x1 - 4.6, S.z1 - 3.2], [S.x0 + 4.6, S.z0 + 3.2], [S.x1 - 4.6, S.z0 + 3.2]]) pr.add(GEO.cyl(2.2, 2.4, 0.4, 8), { pos: [x, S.h + 0.2, z], ...IRON, c: 0x16141a });
  pr.add(GEO.lathe([[0, 0], [2.4, 0], [3.1, 1.1]], 10), { pos: S.pan, ...COPPER, jit: 0.06 }); pr.add(GEO.lathe([[3.0, 1.1], [2.3, 0.12], [0, 0.12]], 10), { pos: S.pan, c: 0x4a2a1a, m: 0.6, r: 0.4, e: 0.5 });
  pr.add(GEO.cbox(5, 0.4, 0.6, 0.12), { pos: [S.pan[0] - 5.2, S.pan[1] + 1.3, S.pan[2] + 0.6], rot: [0, 0.12, 0.1], ...IRON, c: 0x4a3a34 });
  pr.add(GEO.lathe([[0, 0], [2.5, 0], [2.6, 3.8], [2.8, 3.9]], 9), { pos: [S.x1 - 4.6, S.h + 0.4, S.z1 - 3.2], ...STEEL, jit: 0.05 });
  table(40.5, 52.5, -17, -7, 12.4, WOOD);
  basilPot(pr, fo, 48.5, 12.4, -11, 1.0, rd); pr.add(GEO.lathe([[0, 0], [2.0, 0], [2.0, 4.6], [1.6, 5.0]], 8), { pos: [43.5, 12.4, -13], ...STEEL, jit: 0.05 });
  pr.add(GEO.cyl(1.7, 1.7, 0.4, 8), { pos: [43.5, 17.5, -13], ...STEEL, c: 0x8a8a94 });

  // ---- niche shelves + wall shelves with jars; shelves of copper pots high on the east side
  for (const y of [NICHE.sill + 0.2, NICHE.sill + 7, NICHE.sill + 14]) {
    pr.add(GEO.cbox(NICHE.hw * 2 - 0.3, 0.6, 4.6, 0.15), { pos: [NICHE.uc, y, R.z0 - 2.4], c: WOOD, tone: 0.16, jit: 0.06 });
    for (let x = NICHE.uc - NICHE.hw + 1.4; x < NICHE.uc + NICHE.hw - 1; x += 2.4 + rd()) { const h = 2.2 + rd() * 2.2; if (y + h < NICHE.vA + 5) jar(pr, x, y + 0.3, R.z0 - 2.2 + rd(), 0.85 + 0.3 * rd(), h, JARC[(rd() * 8) | 0], rd); }
  }
  for (const y of [25, 33]) {
    pr.add(GEO.cbox(24, 0.8, 4.2, 0.2), { pos: [10, y, R.z0 + 2.3], c: WOOD, tone: 0.16, jit: 0.1 }); for (const x of [0.5, 19.5]) pr.add(GEO.cbox(0.7, 3, 3.4, 0.15), { pos: [x, y - 1.6, R.z0 + 1.9], c: WOOD_D, tone: 0.15 });
    for (let x = 0; x < 20; x += 2.5 + rd() * 1.2) jar(pr, x, y + 0.4, R.z0 + 2.2 + rd(), 0.9 + 0.35 * rd(), 2.4 + rd() * 2.4, JARC[(rd() * 8) | 0], rd);
  }
  pr.add(GEO.cbox(26, 0.8, 4.2, 0.2), { pos: [10, 41, R.z0 + 2.3], c: WOOD, tone: 0.16, jit: 0.1 });                                        // top shelf: copper pots and a row of bottles
  for (let i = 0; i < 5; i++) pr.add(GEO.lathe([[0, 0], [1.5 + (i % 3) * 0.35, 0], [1.8 + (i % 3) * 0.35, 2.4 + (i % 2)]], 8), { pos: [0.5 + i * 3.6, 41.4, R.z0 + 2.4], ...COPPER, jit: 0.06 });
  for (let i = 0; i < 4; i++) bottle(pr, 18 + i * 1.7, 41.4, R.z0 + 2.2 + (i % 2) * 0.6, [0x3a5a2a, 0xb8a02a, 0x6a2a2a, 0x9aa89a][i], 1.0, 0.1);
  pr.add(GEO.cbox(19, 0.9, 5, 0.2), { pos: [34.5, 30, R.z0 + 2.7], c: WOOD, tone: 0.16, jit: 0.1 }); for (let i = 0; i < 4; i++) pr.add(GEO.lathe([[0, 0], [1.8 + (i % 3) * 0.4, 0], [2.1 + (i % 3) * 0.4, 3 + (i % 2)]], 8), { pos: [27.5 + i * 4.7, 30.5, R.z0 + 2.8], ...COPPER, jit: 0.06 });

  // ---- the hanging rail: copper pans, ladles, a garlic braid, chillies
  const RL = RAIL; pr.add(GEO.cbox(RL.x1 - RL.x0, 0.55, 0.55, 0.12), { pos: [(RL.x0 + RL.x1) / 2, RL.y, RL.z], ...IRON, jit: 0.05 });
  for (const x of [RL.x0 + 1, -1.6, RL.x1 - 1]) pr.add(GEO.box(0.22, 50 - RL.y, 0.22), { pos: [x, (50 + RL.y) / 2, RL.z], ...IRON });
  [[-12, 2.5, 0.2, 5.5], [-7.6, 2.0, -0.5, 4.2], [-3.4, 2.7, 0.35, 6], [2.6, 2.3, -0.25, 4.6], [6.4, 2.0, 0.5, 5.6]].forEach(([x, r, ry, len]) => pan(pr, x, RL.y - 0.3, RL.z, r, ry, len));
  for (let i = 0; i < 9; i++) garlic(pr, 9.2 + Math.sin(i * 2.4) * 0.8, RL.y - 1.8 - i * 0.85, RL.z + Math.cos(i * 2.4) * 0.8, 1.25, i);
  pr.add(GEO.box(0.2, 9, 0.2), { pos: [9.2, RL.y - 4.5, RL.z], c: 0xb8a070, tone: 0.1 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4; pr.add(GEO.cone(0.3, 2.2, 4), { pos: [-0.3 + Math.cos(a) * 0.55, RL.y - 1.6 - i * 0.42, RL.z + Math.sin(a) * 0.55], rot: [Math.PI + Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], c: i % 3 ? 0xc81e14 : 0xe0401a, r: 0.25, tone: 0.2 }); }
  for (const x of [-9.8, 4.6]) { pr.add(GEO.box(0.3, 6.5, 0.2), { pos: [x, RL.y - 3.4, RL.z], rot: [0, 0, 0.06], ...STEEL }); pr.add(GEO.lathe([[0, 0], [0.8, 0.2], [1.1, 0.9]], 6), { pos: [x - 0.2, RL.y - 7.4, RL.z], rot: [1.2, 0, 0], ...COPPER }); }

  // ---- pendant lamps
  LAMPS.forEach((l, i) => lamp(pr, l[0], l[1], l[2], M.copperLamps || i === 0));

  // ---- vegetation: a vine pole running to the window, bougainvillea cascades, a hanging planter in the foreground
  const g = M.flowerGlow, wl = WIN.uc - WIN.hw, wr = WIN.uc + WIN.hw;
  bougainvillea(fo, wl - 5, 60, R.z0 + 1.8, 300, 5.5, 30, 1.6, rd, g); bougainvillea(fo, wl + 5, 64, R.z0 + 2, 160, 8, 7, 1.6, rd, g); bougainvillea(fo, wr + 3, 60, R.z0 + 1.8, 150, 4, 16, 1.4, rd, g);
  vine(fo, wl - 6, 58, R.z0 + 2, 40, 5, 36, 1.2, rd, M.leafGlow); vine(fo, wr + 4, 56, R.z0 + 2, 20, 3, 20, 1.2, rd, M.leafGlow);
  // a long trailing vine with big leaves down the left edge of the hero frame (golden reference), from a beam hook
  if (!M.night) { let vx = -11.7, vz = 12.5; for (let i = 0; i < 17; i++) { const y = 17 - i * 0.62; vx += (rd() - 0.5) * 0.4; leaf(fo, [vx, y, vz + (rd() - 0.5) * 0.6], (i % 2 ? 1.2 : -1.9) + (rd() - 0.5), 0.5 + rd() * 0.8, 1.3 + rd() * 1.2, [0x3f7a2a, 0x4f8f2f, 0x5a9a34, 0x2f6a26][i % 4], 0.46, M.leafGlow * 0.5); }
    pr.add(GEO.box(0.12, 11, 0.12), { pos: [-11.7, 11.8, 12.5], c: 0x4a5a2a, tone: 0.2, jit: 0.2 }); }
  // the planter that hangs into the top-left corner of the hero frame
  pr.add(GEO.lathe([[0, 0], [1.6, 0.3], [2.4, 2.2]], 7), { pos: [-19.2, 20.4, 2], c: 0xa8552e, r: 0.85, tone: 0.18, jit: 0.06 }); pr.add(GEO.box(0.14, 34, 0.14), { pos: [-19.6, 40, 2], ...IRON });
  bougainvillea(fo, -19.2, 21.4, 2, 520, 3.4, 8, 2.6, rd, g * 2.2, 0.75); vine(fo, -21, 22, 2, 22, 2.6, 8, 2.4, rd, M.leafGlow);
  // potted basil + geraniums on the window counter and the dais edge
  basilPot(pr, fo, -40, 13, -57, 0.8, rd); basilPot(pr, fo, 60, R.daisH, 14, 1.2, rd); basilPot(pr, fo, -70, R.daisH, 13, 1.3, rd);

  // ---- wall lanterns: an iron cage round a glowing core
  for (const [x, y, z, dx, dz] of SCONCES) {
    const px = x + dx * 1.6, pz = z + dz * 1.6;
    pr.add(GEO.box(0.3, 0.3, 2.2), { pos: [x + dx * 0.9, y + 2.4, z + dz * 0.9], rot: [0, dx ? 1.5708 : 0, 0], ...IRON });
    pr.add(GEO.cyl(0.9, 1.25, 2.6, 5, true), { pos: [px, y, pz], c: 0xffb060, e: 2.2, r: 0.6, tone: 0.3, pair: false }); pr.add(GEO.ico(0.5, 0), { pos: [px, y, pz], c: 0xffd9a0, e: 12, tone: 0.05 });
    pr.add(GEO.cone(1.7, 1.3, 5), { pos: [px, y + 1.95, pz], ...IRON }); pr.add(GEO.cyl(1.3, 1.0, 0.35, 5), { pos: [px, y - 1.45, pz], ...IRON });
  }
  // ---- a painted dresser on the west wall: plates, jars and copper (the long empty wall of the wide shots)
  pr.push([-96.5, 0, -16], [0, 1.5708, 0]); fo.push([-96.5, 0, -16], [0, 1.5708, 0]);
  pr.add(GEO.cbox(22, 12, 6.4, 0.4), { pos: [0, 6, 3.2], c: 0x366558, c2: TEAL, r: 0.75, tone: 0.2, jit: 0.12 }); pr.add(GEO.cbox(23.4, 1.1, 7.4, 0.3), { pos: [0, 12.5, 3.5], c: 0x8a7458, c2: 0xb09a78, r: 0.6, tone: 0.14, jit: 0.12 });
  for (const x of [-7.2, 0, 7.2]) pr.add(GEO.cbox(6.2, 9, 0.4, 0.15), { pos: [x, 6.2, 6.5], c: TEAL_D, c2: 0x4e8675, r: 0.75, tone: 0.2, jit: 0.06 });
  pr.add(GEO.cbox(22, 19, 0.6, 0.2), { pos: [0, 22.4, 0.6], c: WOOD_D, c2: WOOD, r: 0.85, tone: 0.2, jit: 0.1 }); for (const x of [-10.8, 10.8]) pr.add(GEO.cbox(0.9, 19, 4.4, 0.2), { pos: [x, 22.4, 2.4], c: TEAL_D, c2: TEAL, tone: 0.2, jit: 0.08 });
  pr.add(GEO.cbox(24, 1.2, 5.6, 0.3), { pos: [0, 32.4, 2.8], c: TEAL_D, c2: 0x4e8675, tone: 0.2, jit: 0.1 });
  for (const y of [19, 25.5]) { pr.add(GEO.cbox(21, 0.6, 4.2, 0.15), { pos: [0, y, 2.6], c: WOOD, tone: 0.16, jit: 0.06 }); for (let x = -9.4; x < 9.6; x += 2.3 + rd() * 0.8) { if (rd() < 0.35) pr.add(GEO.cyl(2.0, 2.0, 0.3, 9), { pos: [x, y + 2.4, 1.4], rot: [1.35, 0, 0], c: 0xece4d6, r: 0.28, tone: 0.1 }); else jar(pr, x, y + 0.3, 2.6 + rd(), 0.85 + 0.3 * rd(), 2.2 + rd() * 2, JARC[(rd() * 8) | 0], rd); } }
  for (let i = 0; i < 4; i++) pr.add(GEO.lathe([[0, 0], [1.6 + (i % 2) * 0.5, 0], [1.9 + (i % 2) * 0.5, 2.6 + (i % 3)]], 8), { pos: [-8 + i * 4.6, 13.1, 3.6], ...COPPER, jit: 0.06 });
  basilPot(pr, fo, 8.6, 13.1, 4, 0.8, rd);
  pr.pop(); fo.pop();

  // ---- a few barrels, sacks and crates so the far corners are not empty
  for (const [x, z, s] of [[-88, -52, 1], [-80, -56, 0.85], [86, 40, 1], [-88, 48, 1.1], [88, -10, 0.9]]) pr.add(GEO.lathe([[0, 0], [4.2, 0], [5.2, 5], [5.2, 8], [4.2, 13], [0, 13]], 9), { pos: [x, z > R.daisZ ? R.daisH : 0, z], scale: s, c: WOOD_D, c2: WOOD, r: 0.8, tone: 0.24, jit: 0.15 });
  for (const [x, z] of [[90, -56], [84, 52], [-74, 54], [70, 44]]) pr.add(GEO.cbox(9, 7, 8, 0.4), { pos: [x, (z > R.daisZ ? R.daisH : 0) + 3.5, z], rot: [0, x, 0], c: WOOD, c2: WOOD_L, r: 0.85, tone: 0.22, jit: 0.2 });
  table(60, 96, 36, 48, 12.4, WOOD); table(-96, -66, 30, 42, 12.4, WOOD);
  for (let i = 0; i < 5; i++) pr.add(GEO.lathe([[0, 0], [2 + (i % 2), 0], [2.4 + (i % 2), 3 + (i % 3)]], 8), { pos: [64 + i * 7, 12.4 + R.daisH * 0, 42], ...(i % 2 ? COPPER : STEEL), jit: 0.06 });

  // ---- the foreground still life on the dais, right in front of the hero camera
  // (built at HERO.s scale: the rat is only 2.4 units long, and the tomatoes have to be about his height)
  const HS = HERO.s; for (const q of [pr, fo, cl]) { q.push([HERO.x, R.daisH + 0.012, HERO.z - 1.3], null, HS); q.jitK = HS; }
  const hx = 0, hz = 0, y0 = 0;
  if (M.night) tomato(pr, fo, hx - 6.1, y0 + 0.92, hz - 3.9, 1.1, 1); tomato(pr, fo, hx + 7.3, y0 + 0.86, hz - 4.3, 1.04, 2); tomato(pr, fo, hx + 8.9, y0 + 0.6, hz - 6.0, 0.72, 4);
  cheeseWedge(pr, hx + 3.4, y0, hz - 5.6, 0.85, 3.2, 2.3, 1.7, 1); cheeseWedge(pr, hx + 2.0, y0, hz - 4.6, -0.5, 1.1, 0.8, 0.6, 5);
  crumbs(pr, hx + 3.4, y0, hz - 4.8, 26, 1.5, rd); crumbs(pr, hx + 0.6, y0, hz - 3.4, 9, 1.2, rd, 0xf0ead8);
  garlic(pr, hx + 5.7, y0, hz - 4.5, 1.15, 1); garlic(pr, hx - 8.6, y0, hz - 6.5, 0.8, 3);
  for (const [dx, dz, yw, pt, ln] of [[-3.6, -1.3, 2.2, -0.9, 1.5], [-3.1, -0.9, 1.4, -0.7, 1.3], [-4.0, -1.0, 2.9, -1.05, 1.6], [-3.4, -0.6, 0.9, -0.6, 1.3], [-4.3, -1.5, 3.3, -0.85, 1.4], [-2.7, -0.5, 1.9, -0.45, 1.1], [4.4, -3.9, 2.0, -0.3, 1.1], [5.0, -3.5, 3.4, -0.2, 0.9]]) leaf(fo, [hx + dx - (dx > 0 ? 0 : M.night ? 0.3 : 0.15), y0 + 0.12, hz + dz + (dx > 0 ? 0 : M.night ? 0.3 : 0.5)], yw, pt, ln * (dx > 0 ? 1 : M.night ? 0.72 : 0.66), 0x2f7f24, 0.56);      // (kept low in the corner: the rat's tail has to read above them)
  // the checked cloth: a folded sheet in the bottom right corner (its own tiny procedural texture)
  const NX = 14, NZ = 9, cp = (i, j) => {
    const u = i / NX, v = j / NZ, x = hx + 2.0 + u * 9.5 + v * 1.2 + 0.25 * Math.sin(v * 5 + u * 3), z = hz - 4.2 + v * 4.4 - u * 0.9 + 0.2 * Math.sin(u * 8);
    const fold = 0.42 * Math.max(0, Math.sin(u * 9 + v * 4)) * (0.35 + u) + 0.3 * Math.max(0, Math.sin(v * 8 - u * 5 + 1)) * (0.3 + u) + 0.5 * Math.exp(-((u - 0.62) ** 2 + (v - 0.45) ** 2) * 14);       // creases + one pushed-up bulge
    return [x, y0 + 0.05 + (fold + 1.7 * u * u * v) * sstep(0, 0.12, u) * sstep(0, 0.1, v), z];
  }, cuv = (i, j) => [i / NX * 7.5, j / NZ * 3.6];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) cl.quad(cp(i, j), cp(i + 1, j), cp(i + 1, j + 1), cp(i, j + 1), { c: 0xffffff, r: 0.9, tone: 0.12, split: 0.07, uv: [cuv(i, j), cuv(i + 1, j), cuv(i + 1, j + 1), cuv(i, j + 1)] });
  for (const q of [pr, fo, cl]) { q.pop(); q.jitK = 1; }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {            // the striped cloth over the edge of the island
    const q = (a, c) => [I.x0 + 5.5 + a * 0.95 + 0.12 * Math.sin(c * 1.7), c < 2 ? I.h + 0.08 : I.h - (c - 2) * 1.5, c < 2 ? I.z1 - 2.4 + c * 1.5 : I.z1 + 0.75 + 0.14 * Math.sin(a * 2.2 + c)];
    cl.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), { c: 0xf2ead8, r: 0.9, tone: 0.1, split: 0.06, uv: [[i * 0.5, 0.6 + j * 0.04], [(i + 1) * 0.5, 0.6 + j * 0.04], [(i + 1) * 0.5, 0.64 + j * 0.04], [i * 0.5, 0.64 + j * 0.04]] });
  }

  const mat = makeFacetMaterial(), matDS = makeFacetMaterial({ side: THREE.DoubleSide }), matCloth = makeFacetMaterial({ side: THREE.DoubleSide, map: gingham() });
  const stats = { shell: sh.tris, floor: fl.tris, props: pr.tris, foliage: fo.tris, cloth: cl.tris }; stats.total = sh.tris + fl.tris + pr.tris + fo.tris + cl.tris;
  const root = new THREE.Group();
  root.add(fl.mesh(makeFacetMaterial({ wet: true }), shade, { cast: false, name: 'floor' }), sh.mesh(mat, shade, { cast: true, name: 'shell' }), pr.mesh(mat, shade, { name: 'props' }), fo.mesh(matDS, shade, { name: 'foliage' }), cl.mesh(matCloth, shade, { name: 'cloth' }));
  return { root, stats };
}

/** red-and-white gingham, 64 px: the only image in the room */
export function gingham() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#f4ecdf'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(196,26,34,0.62)'; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32);
  for (let i = 0; i < 64; i += 2) { x.fillStyle = 'rgba(60,10,10,0.07)'; x.fillRect(i, 0, 1, 64); x.fillRect(0, i, 64, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
