// Small math / animation toolbox shared by the whole game.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap = (x, a, b, c, d) => c + (d - c) * clamp((x - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ss = (a, b, x) => smooth((x - a) / (b - a));
// frame-rate independent exponential approach
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
export const dampAngle = (a, b, lambda, dt) => {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * (1 - Math.exp(-lambda * dt));
};
export const sign = (x) => (x < 0 ? -1 : 1);

export const ease = {
  linear: (t) => clamp(t),
  inQuad: (t) => { t = clamp(t); return t * t; },
  outQuad: (t) => { t = clamp(t); return 1 - (1 - t) * (1 - t); },
  inOutQuad: (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); },
  inCubic: (t) => { t = clamp(t); return t * t * t; },
  outCubic: (t) => { t = clamp(t); const u = 1 - t; return 1 - u * u * u; },
  inOutCubic: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  outQuart: (t) => { t = clamp(t); const u = 1 - t; return 1 - u * u * u * u; },
  inQuart: (t) => { t = clamp(t); return t * t * t * t; },
  outExpo: (t) => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
  inExpo: (t) => { t = clamp(t); return t <= 0 ? 0 : Math.pow(2, 10 * t - 10); },
  outBack: (t, s = 1.70158) => { t = clamp(t); const u = t - 1; return 1 + u * u * ((s + 1) * u + s); },
  inBack: (t, s = 1.70158) => { t = clamp(t); return t * t * ((s + 1) * t - s); },
  outElastic: (t) => {
    t = clamp(t); if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
  },
  outBounce: (t) => {
    t = clamp(t); const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

// 0..1 progress of t through [t0, t0+dur]
export const prog = (t, t0, dur) => clamp((t - t0) / dur);
// rises during [t0,t0+up], holds, falls during the last `down` seconds before t1
export const window01 = (t, t0, t1, up = 0.15, down = 0.15) =>
  Math.min(smooth((t - t0) / up), smooth((t1 - t) / down));

// deterministic RNG
export function mulberry32(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}

const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };
// smooth 1D value noise in [-1,1]
export function noise1(x) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return (lerp(hash1(i), hash1(i + 1), u)) * 2 - 1;
}
export const hash01 = hash1;

// Damped spring (semi-implicit Euler with sub-steps so it never explodes on a slow frame).
export class Spring {
  constructor(stiffness = 120, damping = 14, x = 0) {
    this.k = stiffness; this.d = damping; this.x = x; this.v = 0; this.target = x;
  }
  step(dt) {
    let n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n;
    while (n--) {
      this.v += (-(this.x - this.target) * this.k - this.v * this.d) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) { this.v += v; }
  snap(x) { this.x = x; this.target = x; this.v = 0; }
}
/** a long list of numbers that grows: a typed array inside, so that a whole place (some millions of numbers) neither fills the memory nor keeps the page busy tidying up */
export class Rows {
  constructor(T, n = 768) { this.T = T; this.a = new T(n); this.n = 0; }
  get length() { return this.n; }
  /** room for k more: where they go in .a */
  more(k) { const i = this.n, m = i + k; if (m > this.a.length) this._grow(m); this.n = m; return i; }
  _grow(m) {      // (a list that is done with is taken again by the next one: Rows.spare, emptied when everything stands)
    const L = Rows.spare.get(this.T) || []; let k = -1, c = this.a.length * 2; while (c < m) c *= 2; for (let j = 0; j < L.length; j++) if (L[j].length >= c && (k < 0 || L[j].length < L[k].length)) k = j;
    const b = k < 0 ? new this.T(c) : L.splice(k, 1)[0], old = this.a; b.set(old.subarray(0, this.n)); this.a = b; Rows.keep(old);
  }
  static keep(a) { if (a.length < 6000) return; const T = a.constructor, L = Rows.spare.get(T) || []; L.push(a); Rows.spare.set(T, L); }
  /** done with it */
  free() { Rows.keep(this.a); this.a = null; this.n = 0; }
  push2(x, y) { const i = this.more(2), a = this.a; a[i] = x; a[i + 1] = y; }
  push3(x, y, z) { const i = this.more(3), a = this.a; a[i] = x; a[i + 1] = y; a[i + 2] = z; }
  push4(x, y, z, w) { const i = this.more(4), a = this.a; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; }
  /** what is in it (no copy) */
  all() { return this.a.subarray(0, this.n); }
}
Rows.spare = new Map();
/** a builder that pauses between its parts (a generator), all in one go */
export const run = (steps) => { let r; do r = steps.next(); while (!r.done); return r.value; };
