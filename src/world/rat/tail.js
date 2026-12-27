// THE TAIL: a chain of sixteen links with weight, drag and a will of its own. The root is held by the muscles (it wants to point where the pose
// says), towards the tip it is only carried: it lags, whips, lies down on the floor and slides over it, never through it.
// Everything is in world units; S = his size. It runs in small steps of at most 1/120 s.
import { clamp, lerp, noise1 } from '../../engine/util.js';

export class Tail {
  constructor(n, len, r0, r1) { this.n = n; this.len = len; this.r0 = r0; this.r1 = r1; this.x = new Float64Array((n + 1) * 3); this.v = new Float64Array((n + 1) * 3); this.p = new Float64Array((n + 1) * 3); this.d = new Float64Array(n * 3); this.ready = false; this.bx = 0; this.by = 0; this.bz = 0; this.e = new Float64Array(n); this.a = new Float64Array(n); this.g = new Float64Array(n + 1); this.hist = new Float64Array(64); this.way = 0; this.cell = -1; }
  reset() { this.ready = false; }
  /** o: { x, y, z: root; back, up, side: his axes (THREE.Vector3, world); S, ground, up0 (raised), curl, swing (to his left), whip, phase, wag, stiff, speed, time, held: null | [x, y, z] (somebody holds it), hi: at which link (n = the tip) } */
  step(dt, o) {
    const n = this.n, X = this.x, V = this.v, P = this.p, S = o.S, seg = this.len * S / n, B = o.back, U = o.up, D = o.side, run = clamp(o.speed / 4);
    // the shape he wants: elevation and sideways angle of every link
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, k = 0.25 + 0.75 * u; let e = -0.2 + o.up0 * 1.5 * (1 - 0.35 * u) + (0.1 - 0.3 * u) * (1 - run) + run * (0.12 - 0.26 * Math.sin(u * 2.6)) + o.curl * u * 2.4;          // (running: it leaves him a little raised, sags, and carries its tip)
      e += o.whip * 0.06 * Math.sin(o.phase - 1.6 - u * 4.4) * k; this.e[i] = clamp(e, -1.35, 2.6);
      this.a[i] = o.swing * (0.35 + 1.0 * u) + o.wag * Math.sin(o.time * 7 - u * 4) * k + 0.16 * noise1(o.time * 0.6 + u * 1.3) * u * (1 - 0.5 * run) + (0.08 + 0.2 * o.whip) * run * Math.sin(o.phase - 0.6 - u * 4.6) * k;          // (and a wave runs down it with every bound: what one sees from behind)
    }
    // the floor under each link: he may just have climbed onto something, or come down from it, while the tail is still over the edge. (Heights every 0.08 of his size of way)
    { const H = this.hist, C = 0.08; if (!this.ready || (this.fl0 < -1e8 && o.ground > -1e8)) { H.fill(o.ground); this.way = 0; this.cell = 0; } this.fl0 = o.ground;          // (nobody had told him where the floor is until now: the title)
      this.way += o.go || 0; const c = Math.floor(this.way / C); if (Math.abs(c - this.cell) > 60) H.fill(o.ground); else while (this.cell < c) { this.cell++; H[this.cell & 63] = o.ground; } H[this.cell & 63] = o.ground; for (let i = 0; i <= n; i++) { const j = i * 3, d = clamp(((X[j] - o.x) * B.x + (X[j + 2] - o.z) * B.z) / S + 0.25, 0, 4.9), a = d / C, k = Math.floor(a); this.g[i] = this.ready ? Math.max(-1e9, lerp(H[(this.cell - k) & 63], H[(this.cell - k - 1) & 63], a - k)) : o.ground; } }
    if (!this.ready) { X[0] = o.x; X[1] = o.y; X[2] = o.z; for (let i = 0; i < n; i++) { this.dir(i, B, U, D); const j = i * 3; X[j + 3] = X[j] + _d[0] * seg; X[j + 4] = Math.max(o.ground + this.r(i + 1) * S, X[j + 1] + _d[1] * seg); X[j + 5] = X[j + 2] + _d[2] * seg; } V.fill(0); this.bx = o.x; this.by = o.y; this.bz = o.z; this.ready = true; }
    const m = Math.max(1, Math.min(6, Math.ceil(dt * 120 - 0.01))), h = dt / m; if (dt <= 0) return this.dirs(seg);
    const x0 = this.bx, y0 = this.by, z0 = this.bz, dy = (o.y - y0) * 0.8 / m, g = 24 * S * lerp(1, 0.42, run), air = Math.exp(-1.6 * h);
    for (let s = 1; s <= m; s++) {
      const q = s / m; X[0] = x0 + (o.x - x0) * q; X[1] = y0 + (o.y - y0) * q; X[2] = z0 + (o.z - z0) * q;
      for (let i = 1; i <= n; i++) {
        const j = i * 3, u = i / n; P[j] = X[j]; P[j + 1] = X[j + 1]; P[j + 2] = X[j + 2]; V[j + 1] -= g * h; X[j] += V[j] * h; X[j + 1] += V[j + 1] * h + dy * (1 - 0.4 * u); X[j + 2] += V[j + 2] * h;
        // the muscles pull this link towards the direction it should have, seen from the link before
        this.dir(i - 1, B, U, D); const k = 1 - Math.exp(-h * o.stiff * lerp(95, 7, Math.pow(u, 0.55))); X[j] += (X[j - 3] + _d[0] * seg - X[j]) * k; X[j + 1] += (X[j - 2] + _d[1] * seg - X[j + 1]) * k; X[j + 2] += (X[j - 1] + _d[2] * seg - X[j + 2]) * k;
      }
      // it bends, it never breaks: every joint is pulled a little towards the straight line between its neighbours
      for (let i = 1; i < n; i++) { const j = i * 3, q = 0.16 + 0.2 * (1 - i / n); X[j] += ((X[j - 3] + X[j + 3]) * 0.5 - X[j]) * q; X[j + 1] += ((X[j - 2] + X[j + 4]) * 0.5 - X[j + 1]) * q; X[j + 2] += ((X[j - 1] + X[j + 5]) * 0.5 - X[j + 2]) * q; }
      const hi = o.held ? Math.min(n, o.hi || n) : -1; if (o.held) { const j = hi * 3; X[j] = o.held[0]; X[j + 1] = o.held[1]; X[j + 2] = o.held[2]; }
      for (let it = 0; it < 3; it++) for (let i = 1; i <= n; i++) {
        const j = i * 3, ax = X[j] - X[j - 3], ay = X[j + 1] - X[j - 2], az = X[j + 2] - X[j - 1], l = Math.sqrt(ax * ax + ay * ay + az * az) || 1e-6, wa = i === 1 ? 0 : i - 1 === hi ? 0 : i === hi ? 1 : 0.42, wb = i === hi ? 0 : i === 1 || i - 1 === hi ? 1 : 0.58, c = (l - seg) / l;
        X[j - 3] += ax * c * wa; X[j - 2] += ay * c * wa; X[j - 1] += az * c * wa; X[j] -= ax * c * wb; X[j + 1] -= ay * c * wb; X[j + 2] -= az * c * wb;
      }
      for (let i = 1; i <= n; i++) {
        const j = i * 3, fl = this.g[i] + this.r(i) * S;
        if (X[j + 1] < fl) { const sink = fl - X[j + 1]; X[j + 1] = fl; const f = Math.min(0.55, 0.12 + sink * 3 / S); X[j] += (P[j] - X[j]) * f * (1 - 0.7 * run); X[j + 2] += (P[j + 2] - X[j + 2]) * f * (1 - 0.7 * run); }          // it drags on the floor
        V[j] = (X[j] - P[j]) / h * air; V[j + 1] = (X[j + 1] - P[j + 1] - dy * (1 - 0.4 * i / n)) / h * air; V[j + 2] = (X[j + 2] - P[j + 2]) / h * air;
      }
    }
    // last: every link exactly as long as it is (from the root outwards)
    for (let i = 1; i <= n; i++) { if (o.held) break; const j = i * 3; let ax = X[j] - X[j - 3], ay = X[j + 1] - X[j - 2], az = X[j + 2] - X[j - 1]; const l = seg / (Math.sqrt(ax * ax + ay * ay + az * az) || 1e-6); ax *= l; ay *= l; az *= l; const lo = this.g[i] + this.r(i) * S - X[j - 2]; if (ay < lo) { ay = Math.min(lo, seg); const q = Math.sqrt(Math.max(0, seg * seg - ay * ay)), w = Math.sqrt(ax * ax + az * az); if (w > 1e-6) { ax *= q / w; az *= q / w; } else { ax = B.x * q; az = B.z * q; } } X[j] = X[j - 3] + ax; X[j + 1] = X[j - 2] + ay; X[j + 2] = X[j - 1] + az; }
    this.bx = o.x; this.by = o.y; this.bz = o.z; this.dirs(seg);
  }
  /** a jump of the whole rat (a cut): carry the chain along */
  shift(dx, dy, dz) { const X = this.x; for (let i = 0; i < X.length; i += 3) { X[i] += dx; X[i + 1] += dy; X[i + 2] += dz; } this.bx += dx; this.by += dy; this.bz += dz; }
  r(i) { const t = i / this.n; return this.r0 + (this.r1 - this.r0) * (1 - Math.pow(1 - t, 1.25)); }
  dir(i, B, U, D) { const e = this.e[i], a = this.a[i], c = Math.cos(e), ca = c * Math.cos(a), sa = c * Math.sin(a), se = Math.sin(e); _d[0] = B.x * ca + U.x * se + D.x * sa; _d[1] = B.y * ca + U.y * se + D.y * sa; _d[2] = B.z * ca + U.z * se + D.z * sa; }
  dirs() { const X = this.x, D = this.d; for (let i = 0; i < this.n; i++) { const j = i * 3, ax = X[j + 3] - X[j], ay = X[j + 4] - X[j + 1], az = X[j + 5] - X[j + 2], l = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1e-6); D[j] = ax * l; D[j + 1] = ay * l; D[j + 2] = az * l; } }
}
const _d = [0, 0, 0];
