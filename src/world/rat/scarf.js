// THE SCARF'S TWO FLYING ENDS: cloth, twice 9 x 3 points held together by threads (lengthwise, across, diagonal, and stiffeners that skip one),
// hanging from the knot on his nape. Air pushes on them as it does on real cloth - hard on the flat side, hardly along it - so they stream
// when he runs, flutter, whip round when he darts, and settle on his back when he stops. They never go through his back or the floor.
// World units; S = his size. Position-based, small steps of at most 1/100 s, seeded noise: the same run gives the same cloth.
import * as THREE from 'three';
import { clamp, lerp, noise1, mulberry32 } from '../../engine/util.js';

const ROWS = 9, COLS = 3, PER = ROWS * COLS, LEN = [0.55, 0.45], ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** half its width at u (0 at the knot, 1 at its end): gathered in the knot, opening out (art/targets/p1, p3) */
const wide = (s, u) => 0.034 + (s ? 0.076 : 0.094) * ss(-0.12, 0.7, u) - (s ? 0.058 : 0.018) * ss(0.68, 1, u);
/** how much sooner or later than its middle length each of the three threads ends: one end is cut like a swallow's tail, the other runs out to a point */
const CUT = [[0.12, -0.2, 0.0], [-0.26, 0.07, -0.1]];
const rest = (s, r, c) => { const u = r / (ROWS - 1); return [(c - 1) * wide(s, u), LEN[s] * u * (1 + CUT[s][c] * ss(0.4, 1, u))]; };
/** drawn as four long pleats (A a M b B: the two in between are not simulated, they stand off the cloth by `ply`), each lit as one plane bending along its length, with a crisp fold between it and the next */
const ply = (u) => (0.013 + 0.017 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (1 - 0.7 * ss(0.65, 1, u)), TONE = [[0.7, 0.34, 0.52, 0.86], [0.42, 0.78, 0.3, 0.6]];
const CORNERS = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];          // (the two triangles of one piece of a pleat: along, across)
export class Scarf {
  constructor(material, colors) {
    const n = PER * 2; this.n = n; this.x = new Float64Array(n * 3); this.p = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.pin = new Float64Array(COLS * 2 * 3); this.pin0 = new Float64Array(COLS * 2 * 3); this.ready = false;
    // threads
    const A = [], B = [], L = [], K = [], at = (s, r, c) => s * PER + r * COLS + c;
    const tie = (s, r0, c0, r1, c1, k, f = 1) => { const a = rest(s, r0, c0), b = rest(s, r1, c1); A.push(at(s, r0, c0)); B.push(at(s, r1, c1)); L.push(Math.hypot(a[0] - b[0], a[1] - b[1]) * f); K.push(k); };
    for (let s = 0; s < 2; s++) { for (let r = 0; r + 1 < ROWS; r++) for (let c = 0; c < COLS; c++) tie(s, r, c, r + 1, c, 1); for (let r = 1; r < ROWS; r++) { tie(s, r, 0, r, 1, 0.9); tie(s, r, 1, r, 2, 0.9); tie(s, r, 0, r, 2, 0.35, 0.82); }
      for (let r = 0; r + 1 < ROWS; r++) { tie(s, r, 0, r + 1, 1, 0.5); tie(s, r, 1, r + 1, 0, 0.5); tie(s, r, 1, r + 1, 2, 0.5); tie(s, r, 2, r + 1, 1, 0.5); } for (let r = 0; r + 2 < ROWS; r++) for (let c = 0; c < COLS; c++) tie(s, r, c, r + 2, c, r === 0 ? 0.3 : 0.07); }
    this.A = Int16Array.from(A); this.B = Int16Array.from(B); this.L = Float64Array.from(L); this.K = Float64Array.from(K);
    this.Lr = new Float64Array(n); for (let s = 0; s < 2; s++) for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const a = rest(s, r, c), b = rest(s, r - 1, c); this.Lr[at(s, r, c)] = Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.04; }
    // the picture: every pleat its own corners, its own tone
    const m = 2 * (ROWS - 1) * 4 * 6, g = new THREE.BufferGeometry(), col = new Float32Array(m * 3), pbr = new Float32Array(m * 3), misc = new Uint8Array(m * 4), fac = new Uint8Array(m), c = new THREE.Color(), lit = new THREE.Color().setRGB(...colors.lit, THREE.SRGBColorSpace), red = new THREE.Color().setRGB(...colors.red, THREE.SRGBColorSpace), dark = new THREE.Color().setRGB(...colors.fold, THREE.SRGBColorSpace);
    this.q = new Float64Array(2 * ROWS * 5 * 3); this.nq = new Float64Array(2 * (ROWS - 1) * 4 * 3); let i = 0;
    for (let s = 0; s < 2; s++) for (let k = 0; k < 4; k++) for (let r = 0; r + 1 < ROWS; r++) for (const [dr, dk] of CORNERS) {
      const u = (r + dr) / (ROWS - 1), t = clamp(TONE[s][k] + 0.09 * Math.sin(u * 7 + k * 1.9 + s * 2.3) + 0.05 * dk); c.copy(dark).lerp(red, Math.min(1, 0.25 + 1.5 * t)).lerp(lit, Math.max(0, t - 0.5)).lerp(dark, 0.6 * Math.max(0, 1 - u * 5));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; pbr[i * 3] = 0.8; pbr[i * 3 + 1] = 0.55; misc[i * 4] = 255 * (1 - 0.35 * Math.max(0, 1 - u * 4)); misc[i * 4 + 1] = 80; misc[i * 4 + 2] = 255; misc[i * 4 + 3] = 0; fac[i] = Math.round(t * 255); i++;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3)); g.setAttribute('aMisc', new THREE.BufferAttribute(misc, 4, true)); g.setAttribute('aFacet', new THREE.BufferAttribute(fac, 1, true));
    this.mesh = new THREE.Mesh(g, material); this.mesh.name = 'scarf'; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }
  reset() { this.ready = false; }
  shift(dx, dy, dz) { const X = this.x, Q = this.pin; for (let i = 0; i < X.length; i += 3) { X[i] += dx; X[i + 1] += dy; X[i + 2] += dz; } for (let i = 0; i < Q.length; i += 3) { Q[i] += dx; Q[i + 1] += dy; Q[i + 2] += dz; } }
  /** pins: where the 2 x 3 points at the knot are now (world). o: { back, up, side, S, ground, body: Float64Array of spheres [x, y, z, r] x 5 along his back and head, speed, time, wind: extra air (Vector3), held: null | [x, y, z] (somebody holds both ends) } */
  step(dt, pins, o) {
    const X = this.x, P = this.p, V = this.v, S = this.S = o.S, Q = this.pin, Q0 = this.pin0, n = this.n, N = COLS * 2;
    if (!this.ready) { Q.set(pins); for (let s = 0; s < 2; s++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = (s * PER + r * COLS + c) * 3, a = (s * COLS + c) * 3, l = LEN[s] / (ROWS - 1) * r * S, sp = (s ? -1 : 1) * 0.3 * l + (c - 1) * (wide(s, r / (ROWS - 1)) - wide(s, 0)) * S; X[i] = pins[a] + o.back.x * l + o.side.x * sp; X[i + 1] = pins[a + 1] + o.back.y * l * 0.2; X[i + 2] = pins[a + 2] + o.back.z * l + o.side.z * sp; } V.fill(0); this.ready = true; }
    Q0.set(Q); Q.set(pins); if (dt <= 0) return this.draw();
    const m = Math.max(1, Math.min(5, Math.ceil(dt * 100 - 0.01))), h = dt / m, g = 11 * S, kn = 1 - Math.exp(-15 * h), kt = 1 - Math.exp(-3.4 * h), sp = o.speed * S, gust = 0.1 * S + 0.26 * sp, up = 0.19 * sp;          // (one end flies higher and to the side, the other streams along his back; up: his back throws the air upwards; the ends ride on it)
    for (let q = 1; q <= m; q++) {
      const f = q / m, t = o.time - dt * (1 - f);
      for (let s = 0; s < 2; s++) for (let c = 0; c < COLS; c++) { const a = (s * COLS + c) * 3, i = (s * PER + c) * 3; for (let k = 0; k < 3; k++) { X[i + k] = Q0[a + k] + (Q[a + k] - Q0[a + k]) * f; P[i + k] = X[i + k]; } }
      for (let s = 0; s < 2; s++) for (let r = 1; r < ROWS; r++) {
        const w1 = gust * noise1(t * 11 - r * 0.62 + s * 23.1), w2 = gust * 0.8 * noise1(t * 8.3 - r * 0.5 + s * 11.7 + 60), w3 = w2 + up * (1 - 0.35 * r / ROWS) * (s ? 0.55 : 1.3), w4 = w1 + (s ? -0.12 : 0.34) * sp, wx = o.side.x * w4 + o.up.x * w3 + o.wind.x, wy = o.up.y * w3 + o.wind.y, wz = o.side.z * w4 + o.up.z * w3 + o.wind.z;
        for (let c = 0; c < COLS; c++) {
          const i = (s * PER + r * COLS + c) * 3, ua = i - COLS * 3, ub = r + 1 < ROWS ? i + COLS * 3 : i, ca = c ? i - 3 : i, cb = c < 2 ? i + 3 : i;
          const ax = X[ub] - X[ua], ay = X[ub + 1] - X[ua + 1], az = X[ub + 2] - X[ua + 2], bx = X[cb] - X[ca], by = X[cb + 1] - X[ca + 1], bz = X[cb + 2] - X[ca + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9); nx *= l; ny *= l; nz *= l;
          const rx = wx - V[i], ry = wy - V[i + 1], rz = wz - V[i + 2], d = rx * nx + ry * ny + rz * nz; V[i] += nx * d * kn + rx * kt; V[i + 1] += ny * d * kn + ry * kt - g * h; V[i + 2] += nz * d * kn + rz * kt;
          P[i] = X[i]; P[i + 1] = X[i + 1]; P[i + 2] = X[i + 2]; X[i] += V[i] * h; X[i + 1] += V[i + 1] * h; X[i + 2] += V[i + 2] * h;
        }
      }
      const A = this.A, B = this.B, L = this.L, K = this.K, M = A.length;
      for (let it = 0; it < 4; it++) {
        for (let e = 0; e < M; e++) { const a = A[e] * 3, b = B[e] * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, pa = (A[e] % PER) < COLS ? 0 : 1, k = K[e] * (l - L[e] * S) / l * (pa ? 0.5 : 1); if (pa) { X[a] += dx * k; X[a + 1] += dy * k; X[a + 2] += dz * k; } X[b] -= dx * k; X[b + 1] -= dy * k; X[b + 2] -= dz * k; }
        if (it & 1) this.collide(o, S);
      }
      if (o.held) for (let s = 0; s < 2; s++) for (let c = 0; c < COLS; c++) { const i = ((s + 1) * PER - COLS + c) * 3, q = (c - 1) * 0.02 * S; X[i] = o.held[0] + o.side.x * q; X[i + 1] = o.held[1]; X[i + 2] = o.held[2] + o.side.z * q; }
      const air = Math.exp(-0.6 * h); for (let i = 0; i < n * 3; i++) V[i] = (X[i] - P[i]) / h * air;
    }
    // no thread is ever drawn long: from the knot outwards
    for (let s = 0; s < 2; s++) { for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = (s * PER + r * COLS + c) * 3, j = i - COLS * 3, l = this.Lr[s * PER + r * COLS + c] * S, dx = X[i] - X[j], dy = X[i + 1] - X[j + 1], dz = X[i + 2] - X[j + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > l) { const k = l / d; X[i] = X[j] + dx * k; X[i + 1] = X[j + 1] + dy * k; X[i + 2] = X[j + 2] + dz * k; } } }
    this.draw();
  }
  collide(o, S) {
    const X = this.x, C = o.body, fl = o.ground + 0.012 * S;
    for (let s = 0; s < 2; s++) for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = (s * PER + r * COLS + c) * 3; if (X[i + 1] < fl) X[i + 1] = fl;
      for (let k = 0; k + 1 < C.length / 4; k++) {
        const a = k * 4, b = a + 4, ex = C[b] - C[a], ey = C[b + 1] - C[a + 1], ez = C[b + 2] - C[a + 2], q = clamp(((X[i] - C[a]) * ex + (X[i + 1] - C[a + 1]) * ey + (X[i + 2] - C[a + 2]) * ez) / (ex * ex + ey * ey + ez * ez + 1e-9)), dx = X[i] - C[a] - ex * q, dy = X[i + 1] - C[a + 1] - ey * q, dz = X[i + 2] - C[a + 2] - ez * q, d2 = dx * dx + dy * dy + dz * dz, R = lerp(C[a + 3], C[b + 3], q);
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-6, m = (R - d) / d; X[i] += dx * m; X[i + 1] += dy * m; X[i + 2] += dz * m; }
      }
    }
  }
  /** points -> pleats -> triangles. The mesh hangs in the world (its own matrix is the identity) */
  draw() {
    const X = this.x, G = this.mesh.geometry.attributes, F = G.position.array, Nn = G.normal.array, Q = this.q, N = this.nq, W = ROWS * 5, V = (ROWS - 1) * 4;
    for (let s = 0; s < 2; s++) for (let r = 0; r < ROWS; r++) {
      const i = (s * PER + r * COLS) * 3, j = (s * PER + Math.max(0, r - 1) * COLS + 1) * 3, k = (s * PER + Math.min(ROWS - 1, r + 1) * COLS + 1) * 3, o = (s * W + r * 5) * 3, ax = X[k] - X[j], ay = X[k + 1] - X[j + 1], az = X[k + 2] - X[j + 2], bx = X[i + 6] - X[i], by = X[i + 7] - X[i + 1], bz = X[i + 8] - X[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const h = ply(r / (ROWS - 1)) * this.S * (s ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9); nx *= h; ny *= h; nz *= h;
      for (let e = 0; e < 3; e++) { const p = X[i + e], q = X[i + 3 + e], t = X[i + 6 + e], d = e ? e > 1 ? nz : ny : nx; Q[o + e] = p; Q[o + 3 + e] = (p + q) * 0.5 + d; Q[o + 6 + e] = q; Q[o + 9 + e] = (q + t) * 0.5 - d; Q[o + 12 + e] = t; }
    }
    for (let s = 0; s < 2; s++) for (let r = 0; r + 1 < ROWS; r++) for (let k = 0; k < 4; k++) {          // each pleat's own plane, row by row (from its two diagonals)
      const a = (s * W + r * 5 + k) * 3, b = a + 3, c = a + 15, d = a + 18, o = (s * V + r * 4 + k) * 3, ax = Q[d] - Q[a], ay = Q[d + 1] - Q[a + 1], az = Q[d + 2] - Q[a + 2], bx = Q[b] - Q[c], by = Q[b + 1] - Q[c + 1], bz = Q[b + 2] - Q[c + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9); N[o] = nx * l; N[o + 1] = ny * l; N[o + 2] = nz * l;
    }
    let f = 0; for (let s = 0; s < 2; s++) for (let k = 0; k < 4; k++) for (let r = 0; r + 1 < ROWS; r++) for (let q = 0; q < 6; q++) {
      const R = r + CORNERS[q][0], p = (s * W + R * 5 + k + CORNERS[q][1]) * 3, a = (s * V + Math.max(0, R - 1) * 4 + k) * 3, b = (s * V + Math.min(ROWS - 2, R) * 4 + k) * 3, x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1e-9);
      F[f] = Q[p]; F[f + 1] = Q[p + 1]; F[f + 2] = Q[p + 2]; Nn[f] = x * l; Nn[f + 1] = y * l; Nn[f + 2] = z * l; f += 3;
    }
    G.position.needsUpdate = true; G.normal.needsUpdate = true;
  }
}
