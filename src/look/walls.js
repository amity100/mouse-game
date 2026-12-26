// THE TOWN'S WALLS, seen from close by: painted plaster (broad soft facets, the colour runs from corner to corner), islands where it has come off the brick - the broken rim of the plaster stands round them -,
// hand-laid stone at the foot, courses and corner stones. F: a wall plane (map(u, v, d) -> point, out(u, v) -> a point far in front of it, box(...)), as src/look/alley.js makes them. u along the wall, v up, d out of it.
import * as THREE from 'three';
import { rng, sstep, hash } from './facet.js';
import { blocks } from './room.js';

const PI = Math.PI, TAU = PI * 2;
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.58 * vn(x, y) + 0.29 * vn(x * 2.13 + 5.2, y * 2.07 + 1.3) + 0.13 * vn(x * 4.31 + 9.1, y * 4.17 + 7.7);
const PALE = [0xb8a892, 0xc6b6a0, 0xa89882].map((h) => new THREE.Color(h));                                                          // the grey under-coat where the paint has gone
const BRICK = [0x9a4c34, 0x8a4230, 0xa8583e, 0x7a3a2c, 0xb06a4c, 0x743a30, 0x945038, 0xa4664e].map((h) => new THREE.Color(h));
export const STONES = [0xa48464, 0x94785e, 0xb29070, 0x887068, 0x9c7c5e, 0xac8c70, 0x8e746c, 0xa0805c], STONES_D = [0x8a705c, 0x7c665c, 0x947860, 0x746470, 0x866a58], MORTAR = 0x86705c;
const LAID = { relief: 0.24, gap: 0.5, deep: 0.13 };

/** a rectangle [u0, u1, v0, v1] without the holes [u0, v0, u1, v1]: what is left of it, in rectangles */
export function cut(rect, holes) {
  let L = [rect];
  for (const [a, c, d, e] of holes) {
    const N = [];
    for (const [u0, u1, v0, v1] of L) {
      if (d <= u0 || a >= u1 || e <= v0 || c >= v1) { N.push([u0, u1, v0, v1]); continue; }
      if (c > v0) N.push([u0, u1, v0, c]); if (e < v1) N.push([u0, u1, e, v1]);
      const p = Math.max(v0, c), q = Math.min(v1, e); if (a > u0) N.push([u0, a, p, q]); if (d < u1) N.push([d, u1, p, q]);
    }
    L = N;
  }
  return L.filter(([a, b, c, d]) => b - a > 0.02 && d - c > 0.02);
}
const fits = (keep, a0, a1, b0, b1) => keep(a0, b0) && keep(a1, b0) && keep(a1, b1) && keep(a0, b1) && keep((a0 + a1) / 2, (b0 + b1) / 2);
const partly = (keep, a0, a1, b0, b1) => keep(a0, b0) || keep(a1, b0) || keep(a1, b1) || keep(a0, b1) || keep((a0 + a1) / 2, (b0 + b1) / 2);
/** the parts of a rectangle that keep() wants (round an arch), down to `min` */
export function split(keep, a0, a1, b0, b1, emit, min = 0.8) {
  if (fits(keep, a0, a1, b0, b1)) return emit(a0, a1, b0, b1);
  if (!partly(keep, a0, a1, b0, b1) && a1 - a0 < 2.1) return;
  if (a1 - a0 <= min && b1 - b0 <= min) { if (keep((a0 + a1) / 2, (b0 + b1) / 2)) emit(a0, a1, b0, b1); return; }
  const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
  split(keep, a0, am, b0, bm, emit, min); split(keep, am, a1, b0, bm, emit, min); split(keep, a0, am, bm, b1, emit, min); split(keep, am, a1, bm, b1, emit, min);
}

/** the paint of a wall at (u, v): mottled, washed out in long streaks by the rain, damp at the foot, sooty under the eaves */
export function painter(o, V0, V1) {
  const pal = o.pal.map((h) => new THREE.Color(h)), K = new THREE.Color(), sd = o.seed * 3.17;
  return (u, v) => {
    const n = fbm(u * 0.019 + sd, v * 0.021) * pal.length * 0.999, a = Math.floor(n), b = (a + 1) % pal.length;
    K.copy(pal[a]).lerp(pal[b], n % 1).multiplyScalar((0.93 + 0.14 * vn(u * 0.15 + sd, v * 0.16)) * (1 - 0.26 * sstep(0.46, 0.8, fbm(u * 0.07 + sd * 2.1, v * 0.03 + sd)) - 0.12 * sstep(0.55, 0.92, vn(u * 0.33 + sd, v * 0.012))));
    const damp = sstep(V0 + 24, V0, v); if (damp > 0) { K.multiplyScalar(1 - 0.32 * damp); K.b *= 1 + 0.1 * damp; }
    for (const s of o.streaks || []) if (Math.abs(u - s.u) < s.w && v < s.v && v > s.v - s.len) K.multiplyScalar(1 - 0.22 * (1 - (s.v - v) / s.len) * (0.5 + 0.5 * vn(u * 0.7, 3.1)));
    const top = sstep(V1 - 12, V1, v); if (top > 0) K.multiplyScalar(1 - 0.28 * top);
    return K.clone();
  };
}

/** painted plaster from (U0, V0) to (U1, V1). o: { pal, seed, holes: [[u0, v0, u1, v1]], keep(u, v) (only for arches), cell, streaks: [{ u, w, v, len }], flake: how much of it has come off (1 = one island per 1500 square units), avoid: rectangles that stay whole } */
export function plaster(b, F, U0, U1, V0, V1, o) {
  const sz = o.cell || 6, sd = o.seed * 3.17, m = F.map, paint = painter(o, V0, V1), holes = o.holes || [], nu = Math.max(1, Math.round((U1 - U0) / sz)), nv = Math.max(1, Math.round((V1 - V0) / sz)), du = (U1 - U0) / nu, dv = (V1 - V0) / nv, op = { r: 0.93, tone: 0.04, split: 0.012, mat: 'plaster', edge: 0 };
  const W = [], C = [];
  for (let i = 0; i < nu; i++) { W[i] = []; for (let j = 0; j < nv; j++) { const a = U0 + i * du, c = V0 + j * dv; W[i][j] = !holes.some((h) => h[2] > a && h[0] < a + du && h[3] > c && h[1] < c + dv) && (!o.keep || fits(o.keep, a, a + du, c, c + dv)); } }
  for (let i = 0; i <= nu; i++) { C[i] = []; for (let j = 0; j <= nv; j++) { const u = U0 + i * du, v = V0 + j * dv, free = i > 0 && j > 0 && i < nu && j < nv && W[i - 1][j - 1] && W[i][j - 1] && W[i - 1][j] && W[i][j], x = free ? u + (hash(i * 1.37 + sd, j * 2.11) - 0.5) * 0.7 * du : u, y = free ? v + (hash(j * 1.91 + sd, i * 0.73 + 5) - 0.5) * 0.7 * dv : v; C[i][j] = [m(x, y, free ? 0.34 * vn(x * 0.27 + sd, y * 0.25) : 0), paint(x, y)]; } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = U0 + i * du, c = V0 + j * dv, face = F.out(a + du / 2, c + dv / 2);
    if (W[i][j]) { const q = [C[i][j], C[i + 1][j], C[i + 1][j + 1], C[i][j + 1]]; if (hash(i * 0.91 + sd, j * 1.33 + 2) < 0.5) q.push(q.shift()); b.poly(q.map((p) => p[0]), { ...op, cs: q.map((p) => p[1]), face }); continue; }
    const quad = (a0, a1, b0, b1) => b.quad(m(a0, b0, 0), m(a1, b0, 0), m(a1, b1, 0), m(a0, b1, 0), { ...op, cs: [paint(a0, b0), paint(a1, b0), paint(a1, b1), paint(a0, b1)], face });
    for (const r of cut([a, a + du, c, c + dv], holes)) if (o.keep) split(o.keep, ...r, quad); else quad(...r);
  }
  if (o.flake) islands(b, F, U0, U1, V0, V1, o, paint);
}

/** where the plaster has come off: scattered, never through a window or a shutter, more of them near the ground */
function islands(b, F, U0, U1, V0, V1, o, paint) {
  const rd = rng(o.seed * 97 + 5), n = Math.round((U1 - U0) * (V1 - V0) / 1500 * o.flake), L = [], no = [...(o.holes || []), ...(o.avoid || [])];
  for (let t = 0; t < n * 16 && L.length < n; t++) {
    const R = 3.4 + 6.4 * rd() * rd(), k = 1.05 + 0.75 * rd(), ex = R * k * 1.25 + 1, ey = R * 1.25 + 1; if (U1 - U0 < 2 * ex || V1 - V0 < 2 * ey) continue;
    const u = U0 + ex + rd() * (U1 - U0 - 2 * ex), v = V0 + ey + Math.pow(rd(), 1.35) * (V1 - V0 - 2 * ey);
    if (no.some((h) => h[0] < u + ex && h[2] > u - ex && h[1] < v + ey && h[3] > v - ey) || (o.keep && !fits(o.keep, u - ex, u + ex, v - ey, v + ey)) || L.some((q) => Math.abs(q[0] - u) < q[2] * 1.7 + ex && Math.abs(q[1] - v) < q[2] * 1.2 + ey)) continue;
    L.push([u, v, R]); island(b, F, u, v, R, k, rd, paint);
  }
}
/** one of them: the bed of mortar, the bricks of the wall (their courses run on from island to island), the rim of broken plaster round it, a crack or two that go on into the wall */
export function island(b, F, u, v, R, k, rd, paint) {
  const N = 15 + 2 * ((R / 3) | 0), m = F.map, p1 = rd() * TAU, p2 = rd() * TAU, f1 = 0.14 + 0.14 * rd(), f2 = 0.1 + 0.1 * rd(), k1 = 2 + ((rd() * 2) | 0), k2 = 4 + ((rd() * 3) | 0), rad = [], face = F.out(u, v), K = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = i / N * TAU; rad[i] = R * (0.85 + f1 * Math.sin(k1 * a + p1) + f2 * Math.sin(k2 * a + p2) + (rd() - 0.5) * 0.24); }
  const at = (i, off) => { const q = i % N, a = q / N * TAU, r = rad[q] + off; return [u + Math.cos(a) * r * k, v + Math.sin(a) * r]; };
  const inside = (x, y, off) => { let a = Math.atan2(y - v, (x - u) / k); if (a < 0) a += TAU; const q = a / TAU * N, i = Math.floor(q) % N, t = q - Math.floor(q); return Math.hypot((x - u) / k, y - v) < rad[i] + (rad[(i + 1) % N] - rad[i]) * t + off; };
  const mort = new THREE.Color(0x6a5444), bed = { r: 0.95, tone: 0.1, mat: 'plaster', edge: 0, face };
  for (let i = 0; i < N; i++) { const p = at(i, 0.1), q = at(i + 1, 0.1); b.poly([m(u, v, 0.38), m(p[0], p[1], 0.38), m(q[0], q[1], 0.38)], { ...bed, c: mort }); }
  // the rim: out of the wall, up to the broken edge, down to the brick
  for (let i = 0; i < N; i++) {
    const j = i + 1, w = (q) => 0.55 + 0.75 * hash(q % N, R * 7.7), o0 = at(i, w(i) + 0.75), o1 = at(j, w(j) + 0.75), c0 = at(i, w(i) * 0.45 + 0.1), c1 = at(j, w(j) * 0.45 + 0.1), i0 = at(i, -0.12), i1 = at(j, -0.12), pl = PALE[(hash(i, u) * 3) | 0];
    b.quad(m(...o0, 0.05), m(...o1, 0.05), m(...c1, 0.78), m(...c0, 0.78), { r: 0.93, tone: 0.06, mat: 'plaster', edge: 0, cs: [paint(...o0), paint(...o1), paint(...c1).lerp(pl, 0.45), paint(...c0).lerp(pl, 0.45)], face });
    b.quad(m(...c0, 0.78), m(...c1, 0.78), m(...i1, 0.36), m(...i0, 0.36), { r: 0.95, tone: 0.1, mat: 'plaster', edge: 0, cs: [pl, pl, K.copy(pl).multiplyScalar(0.6).clone(), K.clone()], face });
  }
  // the bricks
  const ch = 1.95, bl = 4.4, g = 0.13, eu = (Math.max(...rad)) * k + 1, ev = Math.max(...rad) + 1;
  for (let c = Math.floor((v - ev) / ch); c * ch < v + ev; c++) {
    const y0 = c * ch + g, y1 = (c + 1) * ch - g, ym = (y0 + y1) / 2, off = (c & 1) * bl / 2 + (hash(c, 3.3) - 0.5) * 0.5;
    for (let q = Math.floor((u - eu - off) / bl); q * bl + off < u + eu; q++) {
      const a = q * bl + off + g, z = (q + 1) * bl + off - g, n = 9; let s0 = -1, best = 0, x0 = 0, x1 = 0;
      for (let i = 0; i <= n; i++) { const x = a + (z - a) * (i + 0.5) / n, ok = i < n && inside(x, ym, 0.25) && (inside(x, y0, 0.2) || inside(x, y1, 0.2)); if (ok && s0 < 0) s0 = i; if (!ok && s0 >= 0) { if (i - s0 > best) { best = i - s0; x0 = a + (z - a) * s0 / n; x1 = a + (z - a) * i / n; } s0 = -1; } }
      if (x1 - x0 < 0.8 || !best) continue;
      const h = hash(q * 1.3 + F.k, c * 0.7), d = 0.56 + 0.26 * h, bv = 0.13, w = x1 - x0, j = (s) => (hash(q * 3.1 + s, c * 1.7) - 0.5), tu = j(1) * 0.16, tv = j(2) * 0.14;
      K.copy(BRICK[Math.floor(h * 7.99)]).multiplyScalar(0.78 + 0.45 * hash(c, q * 2.1)); if (h > 0.8) K.lerp(PALE[1], 0.25);
      const op = { c: K.clone(), r: 0.9, tone: 0.08, mat: 'clay', edge: 0, face }, X = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]], I = X.map(([x, y, sx, sy], i) => m(x + sx * bv * (1 + j(i + 5)), y + sy * bv * (1 + j(i + 9)), d + tu * -sx + tv * -sy)), E = X.map(([x, y]) => m(x, y, 0.37)), mid = m((x0 + x1) / 2 + j(13) * w * 0.4, ym + j(14) * 0.5, d + 0.05);
      for (let i = 0; i < 4; i++) { const n2 = (i + 1) % 4; b.poly([mid, I[i], I[n2]], { ...op, split: 0.05 }); b.poly([I[i], I[n2], E[n2], E[i]], { ...op, tone: 0.14, face: undefined, out: undefined, ...sideOf(m, x0, x1, y0, y1, i) }); }
    }
  }
  // the cracks
  for (let q = 0, n = 1 + ((rd() * 2.4) | 0); q < n; q++) {
    let i = (rd() * N) | 0, a = i / N * TAU, [x, y] = at(i, 0.8), w = 0.17; const len = 1.3 + 1.5 * rd(), dir = Math.atan2(Math.sin(a), Math.cos(a) * 1.0);
    for (let s = 0; s < 4; s++) { const a2 = dir + (rd() - 0.5) * 1.5, x2 = x + Math.cos(a2) * len, y2 = y + Math.sin(a2) * len, w2 = w * 0.62, px = -Math.sin(a2), py = Math.cos(a2); b.quad(m(x + px * w, y + py * w, 0.37), m(x - px * w, y - py * w, 0.37), m(x2 - px * w2, y2 - py * w2, 0.37), m(x2 + px * w2, y2 + py * w2, 0.37), { c: 0x3a2822, r: 1, tone: 0.05, mat: 'plaster', edge: 0, face }); x = x2; y = y2; w = w2; }
  }
}
const sideOf = (m, x0, x1, y0, y1, i) => ({ face: m((x0 + x1) / 2 + [0, 40, 0, -40][i], (y0 + y1) / 2 + [-40, 0, 40, 0][i], 25) });

/** hand-laid stone from (U0, V0) to (U1, V1). keep(u, v, m): is this wall, m units clear of every opening? */
export function stone(b, F, U0, U1, V0, V1, o = {}) {
  const sv = b.face, um = (U0 + U1) / 2, vm = (V0 + V1) / 2, holes = o.holes || []; b.face = F.out(um, vm);
  blocks(b, F.map, U0, U1, V0, V1, { keep: o.keep || holes.length ? (u, v) => !holes.some((h) => u > h[0] - 0.4 && u < h[2] + 0.4 && v > h[1] - 0.4 && v < h[3] + 0.4) && (!o.keep || o.keep(u, v, 0.5)) : null, rowH: o.rowH ?? 3.6, minW: o.minW ?? 4.4, maxW: o.maxW ?? 9.2, pal: o.pal || STONES, ...LAID, relief: o.relief ?? LAID.relief, fine: o.fine ?? 9, seed: o.seed || 7 });
  const mo = { c: MORTAR, tone: 0.08, r: 0.95, mat: 'plaster', edge: 0 }, q = (a0, a1, b0, b1) => b.quad(F.map(a0, b0, -0.09), F.map(a1, b0, -0.09), F.map(a1, b1, -0.09), F.map(a0, b1, -0.09), mo), n = Math.max(1, Math.round((U1 - U0) / 16));
  for (let i = 0; i < n; i++) for (const r of cut([U0 + (U1 - U0) * i / n, U0 + (U1 - U0) * (i + 1) / n, V0, V1], holes)) if (o.keep) split((u, v) => o.keep(u, v, 0), ...r, q, 1); else q(...r);
  b.face = sv;
}
/** a course of dressed stones along the wall at height v (h high, dep proud), left out where a hole is */
export function course(b, F, U0, U1, v, h, dep, o = {}) {
  const rd = rng(o.seed || 5), pal = (o.pal || STONES).map((c) => new THREE.Color(c)); let S = [[U0, U1]];
  for (const [a, c, d, e] of o.holes || []) if (c < v + h / 2 && e > v - h / 2) S = S.flatMap(([p, q]) => (d <= p || a >= q ? [[p, q]] : [[p, Math.max(p, a)], [Math.min(q, d), q]])).filter(([p, q]) => q - p > 0.3);
  for (const [p, q] of S) { const n = Math.max(1, Math.round((q - p) / (o.len ?? 11))); for (let i = 0; i < n; i++) { const a = p + (q - p) * i / n, z = p + (q - p) * (i + 1) / n, k = pal[(rd() * pal.length) | 0]; F.box(b, (a + z) / 2, v, dep / 2 - 0.1, z - a - 0.09, h, dep + 0.2, { c: k, r: 0.88, tone: 0.1, mat: 'stone', edge: 0, jit: 0.05 }, 0.22); } }
}
/** corner stones up the end of a house at u (s: +1, the wall goes on towards +u), long and short in turn */
export function quoins(b, F, u, s, V0, V1, o = {}) {
  const rd = rng(o.seed || 9), pal = (o.pal || STONES).map((c) => new THREE.Color(c)); let i = 0;
  for (let v = V0; v < V1 - 1; i++) { const h = Math.min(V1 - v, 4.6 + 1.4 * rd()), w = i % 2 ? 4.2 : 7.0; F.box(b, u + s * w / 2, v + h / 2, 0.14, w, h - 0.14, 0.9, { c: pal[(rd() * pal.length) | 0], r: 0.88, tone: 0.12, mat: 'stone', edge: 0, jit: 0.06 }, 0.26); v += h; }
}
