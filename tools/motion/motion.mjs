// A piece of motion on our own skeleton while it is being worked on (60 frames a second):
//   p      the hips' position        q      turns of the bones, local (hips: in the world / root frame); legs excepted:
//   fp fq  where each ankle is and how the foot is turned (in the world / root frame): the legs are solved last (bake.mjs),
//          so the trunk can be pushed about freely and the feet stay where they stand
//   kn     which way each knee points,  on  how firmly each foot stands (0..1),  root  x, z, yaw of the person
import { BI, NB, RIGS, fk, PARENT } from './rig.mjs';
import { qslerp, qmul, qconj, qnorm, qlog, qexp, qdot, qrot, qy, qyaw, lerp, clamp, smooth, smoother, vlerp, add, sub, mul, dist, angleDiff, TAU } from './mathq.mjs';

export const FPS = 60;
export class Motion {
  constructor(n, rig = 'adult', fps = FPS) {
    this.n = n; this.fps = fps; this.rig = typeof rig === 'string' ? RIGS[rig] : rig;
    this.p = new Float64Array(n * 3); this.q = new Float64Array(n * NB * 4); this.fp = new Float64Array(n * 6); this.fq = new Float64Array(n * 8); this.kn = new Float64Array(n * 6);
    this.on = [new Float64Array(n), new Float64Array(n)]; this.root = new Float64Array(n * 3); this.marks = {}; this.meta = {};
    for (let i = 3; i < this.q.length; i += 4) this.q[i] = 1; for (let i = 3; i < this.fq.length; i += 4) this.fq[i] = 1;
  }
  get dur() { return (this.n - 1) / this.fps; }
  clone() { const m = new Motion(this.n, this.rig, this.fps); for (const k of ['p', 'q', 'fp', 'fq', 'kn', 'root']) m[k].set(this[k]); m.on[0].set(this.on[0]); m.on[1].set(this.on[1]); m.marks = structuredClone(this.marks); m.meta = structuredClone(this.meta); return m; }
  getQ(f, b) { const o = (f * NB + (typeof b === 'string' ? BI[b] : b)) * 4, q = this.q; return [q[o], q[o + 1], q[o + 2], q[o + 3]]; }
  setQ(f, b, v) { const o = (f * NB + (typeof b === 'string' ? BI[b] : b)) * 4, q = this.q; q[o] = v[0]; q[o + 1] = v[1]; q[o + 2] = v[2]; q[o + 3] = v[3]; }
  getP(f) { const o = f * 3, p = this.p; return [p[o], p[o + 1], p[o + 2]]; }
  setP(f, v) { this.p.set(v, f * 3); }
  getFp(f, s) { const o = f * 6 + s * 3, p = this.fp; return [p[o], p[o + 1], p[o + 2]]; }
  setFp(f, s, v) { this.fp.set(v, f * 6 + s * 3); }
  getFq(f, s) { const o = f * 8 + s * 4, p = this.fq; return [p[o], p[o + 1], p[o + 2], p[o + 3]]; }
  setFq(f, s, v) { this.fq.set(v, f * 8 + s * 4); }
  getKn(f, s) { const o = f * 6 + s * 3, p = this.kn; return [p[o], p[o + 1], p[o + 2]]; }
  setKn(f, s, v) { this.kn.set(v, f * 6 + s * 3); }
  getRoot(f) { const o = f * 3, p = this.root; return [p[o], p[o + 1], p[o + 2]]; }
  /** trunk and arms, where the bones are in frame f (without the legs, which are not solved yet) */
  fk(f, P = [], Q = []) { return fk(this.rig, this.getP(f), (b) => this.getQ(f, b), P, Q, 0, 13); }
  frame(t) { return clamp(Math.round(t * this.fps), 0, this.n - 1); }

  /** the pose at a fractional frame, written into frame g of motion m */
  sampleTo(x, m, g) {
    x = clamp(x, 0, this.n - 1); const i = Math.min(this.n - 1, Math.floor(x)), j = Math.min(this.n - 1, i + 1), t = x - i;
    if (t < 1e-9) return this.copyTo(i, m, g);
    for (const [k, w] of [['p', 3], ['fp', 6], ['kn', 6]]) for (let c = 0; c < w; c++) m[k][g * w + c] = lerp(this[k][i * w + c], this[k][j * w + c], t);
    m.root[g * 3] = lerp(this.root[i * 3], this.root[j * 3], t); m.root[g * 3 + 1] = lerp(this.root[i * 3 + 1], this.root[j * 3 + 1], t); m.root[g * 3 + 2] = this.root[i * 3 + 2] + angleDiff(this.root[i * 3 + 2], this.root[j * 3 + 2]) * t;
    for (let b = 0; b < NB; b++) m.setQ(g, b, qslerp(this.getQ(i, b), this.getQ(j, b), t));
    for (let s = 0; s < 2; s++) { m.setFq(g, s, qslerp(this.getFq(i, s), this.getFq(j, s), t)); m.on[s][g] = lerp(this.on[s][i], this.on[s][j], t); }
  }
  copyTo(i, m, g) {
    for (const [k, w] of [['p', 3], ['fp', 6], ['kn', 6], ['root', 3], ['fq', 8], ['q', NB * 4]]) for (let c = 0; c < w; c++) m[k][g * w + c] = this[k][i * w + c];
    m.on[0][g] = this.on[0][i]; m.on[1][g] = this.on[1][i];
  }
  /** a piece of it, seconds */
  cut(a, b) {
    const x0 = clamp(a * this.fps, 0, this.n - 1), x1 = clamp(b * this.fps, 0, this.n - 1), n = Math.round(x1 - x0) + 1, m = new Motion(n, this.rig, this.fps);
    for (let i = 0; i < n; i++) this.sampleTo(x0 + (x1 - x0) * (i / Math.max(1, n - 1)), m, i);
    m.marks = Object.fromEntries(Object.entries(this.marks).map(([k, t]) => [k, t - a]).filter(([, t]) => t >= -1e-6 && t <= b - a + 1e-6)); m.meta = structuredClone(this.meta); return m;
  }
  /** a new clock: map(new second) -> old second */
  retime(dur, map) {
    const n = Math.round(dur * this.fps) + 1, m = new Motion(n, this.rig, this.fps);
    for (let i = 0; i < n; i++) this.sampleTo(map(i / this.fps) * this.fps, m, i);
    for (const [k, t] of Object.entries(this.marks)) { let a = 0, b = dur; for (let s = 0; s < 40; s++) { const c = (a + b) / 2; if (map(c) < t) a = c; else b = c; } m.marks[k] = (a + b) / 2; }
    m.meta = structuredClone(this.meta); return m;
  }
  /** keys [[old second, new second], ...]: speeds in between run smoothly from one stretch to the next (monotone cubic) */
  warp(keys) {
    keys = keys.slice().sort((a, b) => a[0] - b[0]); const X = keys.map((k) => k[1]), Y = keys.map((k) => k[0]), dur = X[X.length - 1] - X[0], f = monotone(X.map((x) => x - X[0]), Y);
    return this.retime(dur, f);
  }
  speed(k) { return this.retime(this.dur / k, (t) => t * k); }
  /** left becomes right */
  mirror() {
    const m = this.clone(), mq = (q) => [q[0], -q[1], -q[2], q[3]], pair = (b) => (b >= 5 && b <= 8 ? b + 4 : b >= 9 && b <= 12 ? b - 4 : b >= 13 && b <= 15 ? b + 3 : b >= 16 ? b - 3 : b);
    for (let f = 0; f < this.n; f++) {
      m.p[f * 3] = -this.p[f * 3]; m.root[f * 3] = -this.root[f * 3]; m.root[f * 3 + 2] = -this.root[f * 3 + 2];
      for (let b = 0; b < NB; b++) m.setQ(f, pair(b), mq(this.getQ(f, b)));
      for (let s = 0; s < 2; s++) { const a = this.getFp(f, s), k = this.getKn(f, s); m.setFp(f, 1 - s, [-a[0], a[1], a[2]]); m.setKn(f, 1 - s, [-k[0], k[1], k[2]]); m.setFq(f, 1 - s, mq(this.getFq(f, s))); m.on[1 - s][f] = this.on[s][f]; }
    }
    return m;
  }
  /** move and turn the whole thing in the world (before the root is taken out) */
  place(dx, dz, yaw, dy = 0) {
    const Y = qy(yaw), mv = (v) => { const r = qrot(Y, v); return [r[0] + dx, r[1] + dy, r[2] + dz]; };
    for (let f = 0; f < this.n; f++) {
      this.setP(f, mv(this.getP(f))); this.setQ(f, 0, qmul(Y, this.getQ(f, 0)));
      for (let s = 0; s < 2; s++) { this.setFp(f, s, mv(this.getFp(f, s))); this.setFq(f, s, qmul(Y, this.getFq(f, s))); this.setKn(f, s, qrot(Y, this.getKn(f, s))); }
    }
    return this;
  }
}
/** smooth curve through points, never overshooting (Fritsch-Carlson) */
export function monotone(x, y) {
  const n = x.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (t) => {
    if (n < 2 || t <= x[0]) return y[0] + (t - x[0]) * 0; if (t >= x[n - 1]) return y[n - 1];
    let i = 0; while (i < n - 2 && t > x[i + 1]) i++; const h = x[i + 1] - x[i], u = (t - x[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * y[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
/** a value over time from keys [[t, v], ...]: ease in and out of every key (v a number or an array) */
export function curve(keys) {
  keys = keys.slice().sort((a, b) => a[0] - b[0]);
  const arr = Array.isArray(keys[0][1]);
  if (keys.length === 1) return () => keys[0][1];
  const x = keys.map((k) => k[0]);
  if (!arr) { const f = monotone(x, keys.map((k) => k[1])); return f; }
  const fs = keys[0][1].map((_, c) => monotone(x, keys.map((k) => k[1][c]))); return (t) => fs.map((f) => f(t));
}
