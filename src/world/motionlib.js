// The clip library: recorded human motion, cleaned and staged by tools/motion, one compressed file (public/motion.pack).
// A clip is a list of poses on the people's own bones (turns + the hips' place, 30 a second), when which foot stands, the moments
// that matter (marks: hit, release, peak ...), the shapes the hands take and a few face curves. See tools/motion/README.md.
import { gunzipSync } from 'fflate';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'shL', 'elL', 'handL', 'clavR', 'shR', 'elR', 'handR', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'];
export const NB = 19;
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17];
/** the skeletons the clips were made on (joint places, hips first): only their proportions matter, every body is measured against them */
export const CANON = {
  adult: [0, 11.8, 0, 0, 1.5, 0, 0, 3.7, 0, 0, 3.95, 0.2, 0, 1.55, 0.2, 1, 3.2, 0.1, 2.4, -0.1, -0.1, 0, -4.8, 0, 0, -4.5, 0, -1, 3.2, 0.1, -2.4, -0.1, -0.1, 0, -4.8, 0, 0, -4.5, 0, 1.75, -0.5, 0, 0, -5.4, 0, 0, -5.2, 0, -1.75, -0.5, 0, 0, -5.4, 0, 0, -5.2, 0],
  baby: [0, 4.7, 0, 0, 0.85, 0, 0, 1.35, 0, 0, 1.62, 0.1, 0, 0.62, 0.1, 0.35, 1.22, 0, 0.95, 0, 0, 0, -1.75, 0, 0, -1.45, 0, -0.35, 1.22, 0, -0.95, 0, 0, 0, -1.75, 0, 0, -1.45, 0, 0.8, -0.3, 0, 0, -2.15, 0, 0, -1.8, 0, -0.8, -0.3, 0, 0, -2.15, 0, 0, -1.8, 0],
};
const S2 = Math.SQRT1_2, A = Math.SQRT1_2 * Math.SQRT1_2;
/** the shoulders are stored against an arm held out half forward, half sideways: from there no arm is ever turned as far as 180 degrees */
export const REF = { 6: [-A, 0, A, S2], 10: [-A, 0, -A, S2] };

export class Pose {
  constructor() { this.p = new Float32Array(3); this.q = new Float32Array(NB * 4); this.root = new Float32Array(3); for (let i = 3; i < NB * 4; i += 4) this.q[i] = 1; }
  copy(o) { this.p.set(o.p); this.q.set(o.q); this.root.set(o.root); return this; }
}

export class Clip {
  constructor(name, m, bytes, base) {
    this.name = name; this.m = m; this.n = m.n; this.fps = m.fps; this.dur = (m.n - 1) / m.fps; this.loop = !!m.loop; this.speed = m.v || 0; this.rig = m.rig || 'adult'; this.marks = m.marks || {}; this.tags = m.tags || []; this.desc = m.desc || '';
    this.feet = m.on || [[], []]; this.grip = m.grip || null; this.face = m.face || null; this.moves = !!m.moves;
    this._b = bytes; this._o = base + m.o; this.q = null;
  }
  has(tag) { return this.tags.includes(tag); }
  /** unpacks itself when it is first used */
  open() {
    if (this.q) return this; const n = this.n, B = this._b, W = n * NB * 4; let o = this._o; const ch = new Int32Array(n);
    const next = () => {
      const k = B[o++]; let v = B[o] | (B[o + 1] << 8); if (v > 32767) v -= 65536; o += 2; ch[0] = v; if (k === 0) { ch.fill(v); return; }
      let d = 0; for (let i = 1; i < n; i++) { let z = B[o++]; if (z === 255) { z = B[o] | (B[o + 1] << 8) | (B[o + 2] << 16); o += 3; } const r = (z >>> 1) ^ -(z & 1); if (k === 1) v += r; else { d += r; v += d; } ch[i] = v; }
    };
    const P = this.p = new Float32Array(n * 3), up = 1 / this.m.up, uq = this.m.uq; for (let c = 0; c < 3; c++) { next(); for (let i = 0; i < n; i++) P[i * 3 + c] = ch[i] * up; }
    if (this.moves) { const R = this.r = new Float32Array(n * 3); for (let c = 0; c < 3; c++) { next(); for (let i = 0; i < n; i++) R[i * 3 + c] = ch[i] * (c < 2 ? up : 1 / 4096); } }
    const Q = this.q = new Int16Array(W), t = new Float64Array(n * 3);
    for (let b = 0; b < NB; b++) {
      const u = 1 / uq[b]; for (let c = 0; c < 3; c++) { next(); for (let i = 0; i < n; i++) t[i * 3 + c] = ch[i] * u; } const F = REF[b];
      for (let i = 0; i < n; i++) {
        let x = t[i * 3], y = t[i * 3 + 1], z = t[i * 3 + 2], w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z));
        if (F) { const [a, e, f, g] = F, X = g * x + a * w + e * z - f * y, Y = g * y - a * z + e * w + f * x, Z = g * z + a * y - e * x + f * w; w = g * w - a * x - e * y - f * z; x = X; y = Y; z = Z; }
        const j = (i * NB + b) * 4; Q[j] = Math.round(x * 32767); Q[j + 1] = Math.round(y * 32767); Q[j + 2] = Math.round(z * 32767); Q[j + 3] = Math.round(w * 32767);
      }
    }
    this._b = null; return this;
  }
  /** a time in the clip, brought inside it (loops go round) */
  wrap(t) { if (this.loop) { t %= this.dur; return t < 0 ? t + this.dur : t; } return t < 0 ? 0 : t > this.dur ? this.dur : t; }
  /** the pose at a moment (seconds) */
  sample(t, out) {
    if (!this.q) this.open(); const x = this.wrap(t) * this.fps, i = Math.min(this.n - 1, x | 0), j = Math.min(this.n - 1, i + 1), f = x - i, g = 1 - f, P = this.p, Q = this.q, q = out.q;
    out.p[0] = P[i * 3] * g + P[j * 3] * f; out.p[1] = P[i * 3 + 1] * g + P[j * 3 + 1] * f; out.p[2] = P[i * 3 + 2] * g + P[j * 3 + 2] * f;
    let a = i * NB * 4, b = j * NB * 4;
    for (let k = 0; k < NB * 4; k += 4, a += 4, b += 4) {
      const ax = Q[a], ay = Q[a + 1], az = Q[a + 2], aw = Q[a + 3], s = ax * Q[b] + ay * Q[b + 1] + az * Q[b + 2] + aw * Q[b + 3] < 0 ? -f : f, X = ax * g + Q[b] * s, Y = ay * g + Q[b + 1] * s, Z = az * g + Q[b + 2] * s, W = aw * g + Q[b + 3] * s, l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + W * W);
      q[k] = X * l; q[k + 1] = Y * l; q[k + 2] = Z * l; q[k + 3] = W * l;
    }
    this.rootAt(t, out.root); return out;
  }
  /** the person's own path at a moment: x, z, yaw from where the clip began (a cycle: from the start of this round) */
  rootAt(t, out) {
    if (this.r) { const x = this.wrap(t) * this.fps, i = Math.min(this.n - 1, x | 0), j = Math.min(this.n - 1, i + 1), f = x - i, R = this.r; for (let c = 0; c < 3; c++) out[c] = R[i * 3 + c] * (1 - f) + R[j * 3 + c] * f; }
    else { out[0] = 0; out[1] = this.speed ? this.speed * this.wrap(t) : 0; out[2] = 0; } return out;
  }
  /** does this foot (0 left, 1 right) stand at that moment? */
  stands(side, t) { t = this.wrap(t); const L = this.feet[side]; for (let i = 0; i < L.length; i += 2) if (t >= L[i] - 1e-4 && t <= L[i + 1] + 1e-4) return true; return false; }
  /** seconds until this foot next comes down (0 while it stands, -1 if it never does) */
  untilDown(side, t) { t = this.wrap(t); const L = this.feet[side]; if (!L.length) return -1; let best = -1; for (let i = 0; i < L.length; i += 2) { if (t >= L[i] && t <= L[i + 1]) return 0; let d = L[i] - t; if (d < 0) { if (!this.loop) continue; d += this.dur; } if (best < 0 || d < best) best = d; } return best; }
  /** seconds until this foot next leaves the floor (-1: it stays) */
  untilUp(side, t) { t = this.wrap(t); const L = this.feet[side]; for (let i = 0; i < L.length; i += 2) if (t >= L[i] && t <= L[i + 1]) { if (this.loop && L[i + 1] >= this.dur - 0.02 && L[0] <= 0.02) return L[1] >= this.dur - 0.02 ? -1 : L[i + 1] - t + L[1]; return L[i + 1] >= this.dur - 0.02 && !this.loop ? -1 : L[i + 1] - t; } return 0; }
  mark(name, or = -1) { const v = this.marks[name]; return v === undefined ? or : v; }
}

export class MotionLibrary {
  constructor() { this.clips = {}; this.aka = {}; }
  static async load(url = 'motion.pack') { const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url); let b; if (url.split('?')[0].endsWith('.txt')) { const s = atob((await r.text()).trim()); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); } else b = new Uint8Array(await r.arrayBuffer()); return new MotionLibrary().parse(b); }
  parse(b) {
    if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); const jl = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24), J = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jl)));
    for (const [k, m] of Object.entries(J.clips)) { const c = this.clips[k] = new Clip(k, m, b, 4 + jl); for (const a of m.aka || []) this.aka[a] = c; } return this;
  }
  has(name) { return !!(this.clips[name] || this.aka[name]); }
  get(name) { const c = this.clips[name] || this.aka[name]; if (!c) throw new Error('no clip ' + name); return c.q ? c : c.open(); }
  names(tag) { return Object.keys(this.clips).filter((k) => !tag || this.clips[k].tags.includes(tag)); }
  /** one of the clips with this tag, the same one for the same number (a person's seed), so neighbours differ (null: there is none) */
  /** the clip with this tag whose blow lands as far from where he stands as the target is (between equals each person has his own) */
  pickAt(tag, seed, dist) { const l = this.names(tag); let best = 1e9, n = null; for (let i = 0; i < l.length; i++) { const a = this.clips[l[i]].m.at, d = (a === undefined ? 4 : Math.abs(a - dist)) + 1.5 * ((((seed + i * 7) * 2654435761) >>> 0) / 4294967296); if (d < best) { best = d; n = l[i]; } } return n; }
  pick(tag, seed = 0) { const l = this.names(tag); if (!l.length) return null; return l[(((seed * 2654435761) >>> 0) + seed) % l.length]; }
}
