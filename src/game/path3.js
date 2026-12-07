// A route in three dimensions: up walls, along pipes and cables, across awnings - not only over floors. Distance along it is 3D
// arc length, so he goes up a drainpipe at the speed he runs (Path measures only the ground plan, so a wall would take no time).
// Built from control points:
//   { x, y, z,            the point (world)
//     r,                  round the corner here (a radius, as Path) - not at a hop's ends
//     hop,                the way INTO this point is a jump: a parabola from the last point, this high above the higher end
//     face: [fx, fz],     the way INTO this point is a climb: the direction into the wall (his belly to it; the lanes run along it)
//     bank,               on the way into this point the surface tilts across his way: dy per unit of lane offset (an awning)
//     lock,               on the way into this point he keeps to the middle (a hop, a cable, a sill: no room to step aside)
//     name }              remember the distance at this point (marks for threats, cameras, the chef)
// at(s, o) fills the same frame Path does (x, y, z, fx, fz, rx, rz, heading, s) plus pitch (his nose up, radians) and bank.
// fx / fz is the way he faces in plan: along the ground where he runs, into the wall where he climbs (smoothed through the turns).
import { clamp, lerp } from '../engine/util.js';

const STEP = 0.2, FINE = 0.04;

export class Path3 {
  constructor(pts) {
    const raw = [];      // dense points: [x, y, z, seg] (seg: index of the control point this stretch leads into; fractional along it)
    const push = (x, y, z, seg) => raw.push([x, y, z, seg]);
    const P = pts, n = P.length;
    const sharp = (i) => i === 0 || i === n - 1 || !P[i].r || P[i].hop || P[i + 1]?.hop;
    // where each straight stretch starts and ends once the corners are rounded (a corner eats a little of both legs)
    const cut = P.map(() => 0);
    for (let i = 1; i < n - 1; i++) {
      if (sharp(i)) continue;
      const a = P[i - 1], p = P[i], b = P[i + 1];
      const d1 = [p.x - a.x, p.y - a.y, p.z - a.z], d2 = [b.x - p.x, b.y - p.y, b.z - p.z], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
      const dot = clamp((d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / (l1 * l2), -1, 1), ang = Math.acos(dot);
      cut[i] = ang < 1e-3 ? 0 : Math.min(p.r * Math.tan(ang / 2), l1 * 0.45, l2 * 0.45);
    }
    const along = (a, b, t) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
    for (let i = 1; i < n; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (b.hop !== undefined) {      // a jump: straight in plan, a parabola in height through both ends, `hop` over the higher one
        const top = Math.max(a.y, b.y) + b.hop, d1 = Math.sqrt(top - a.y), d2 = Math.sqrt(top - b.y), up = d1 / (d1 + d2);
        const N = Math.max(8, Math.ceil((L + 2 * b.hop) / FINE));
        for (let k = 0; k <= N; k++) {
          const u = k / N, y = top - (top - (u < up ? a.y : b.y)) * Math.pow(u < up ? (up - u) / up : (u - up) / (1 - up), 2);
          push(a.x + (b.x - a.x) * u, y, a.z + (b.z - a.z) * u, i - 1 + u);
        }
        continue;
      }
      const t0 = cut[i - 1] / L, t1 = 1 - cut[i] / L;
      const N = Math.max(2, Math.ceil(L * (t1 - t0) / FINE));
      for (let k = 0; k <= N; k++) { const t = t0 + (t1 - t0) * k / N, q = along(a, b, t); push(q[0], q[1], q[2], i - 1 + t); }
      if (cut[i] > 0) {      // the corner at b: a quadratic from where this leg is cut to where the next one starts
        const c = P[i + 1], Lc = Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z), S = along(a, b, t1), E = along(b, c, cut[i] / Lc);
        const N2 = Math.max(4, Math.ceil(cut[i] * 2 / FINE));
        for (let k = 1; k < N2; k++) {
          const u = k / N2, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
          push(w0 * S[0] + w1 * b.x + w2 * E[0], w0 * S[1] + w1 * b.y + w2 * E[1], w0 * S[2] + w1 * b.z + w2 * E[2], u < 0.5 ? i - 1 + t1 + (1 - t1) * u * 2 : i + (cut[i] / Lc) * (u - 0.5) * 2);
        }
      }
    }
    // resample at an even spacing of 3D length
    const xs = [], ys = [], zs = [], seg = [];
    let acc = 0; xs.push(raw[0][0]); ys.push(raw[0][1]); zs.push(raw[0][2]); seg.push(raw[0][3]);
    for (let i = 1; i < raw.length; i++) {
      let [ax, ay, az, as] = raw[i - 1]; const [bx, by, bz, bs] = raw[i];
      let d = Math.hypot(bx - ax, by - ay, bz - az);
      while (acc + d >= STEP && d > 1e-9) {
        const k = (STEP - acc) / d; ax += (bx - ax) * k; ay += (by - ay) * k; az += (bz - az) * k; as += (bs - as) * k;
        xs.push(ax); ys.push(ay); zs.push(az); seg.push(as); d = Math.hypot(bx - ax, by - ay, bz - az); acc = 0;
      }
      acc += d;
    }
    const N = xs.length;
    this.xs = xs; this.ys = ys; this.zs = zs; this.n = N; this.length = (N - 1) * STEP;
    // per sample: the tangent; the pitch; the way he faces in plan; the bank; the lock; the hop
    const fx = new Float32Array(N), fz = new Float32Array(N), pitch = new Float32Array(N), bank = new Float32Array(N), lock = new Uint8Array(N), hopU = new Float32Array(N).fill(-1), vy = new Float32Array(N);
    let lastF = [0, 1];
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2);
      let tx = xs[b] - xs[a], ty = ys[b] - ys[a], tz = zs[b] - zs[a]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const j = Math.min(n - 1, Math.floor(seg[i]) + 1), cp = P[j], h = Math.hypot(tx, tz);
      pitch[i] = Math.asin(clamp(ty, -1, 1));
      let f = h > 0.35 ? [tx / h, tz / h] : cp.face ? cp.face : lastF;
      if (cp.face && h <= 0.9) f = cp.face;
      fx[i] = f[0]; fz[i] = f[1]; lastF = f;
      bank[i] = cp.bank ?? 0; lock[i] = cp.lock ? 1 : 0;
      if (cp.hop !== undefined && j === Math.floor(seg[i]) + 1) { hopU[i] = seg[i] - Math.floor(seg[i]); vy[i] = clamp(ty / 0.6, -1, 1); }
    }
    // smooth the facing and the bank through the turns (a window of ~3 units), the pitch over ~2
    const smooth = (arr, W) => { const out = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - W); k <= Math.min(N - 1, i + W); k++) { s += arr[k]; c++; } out[i] = s / c; } return out; };
    const sfx = smooth(fx, 15), sfz = smooth(fz, 15);
    for (let i = 0; i < N; i++) { const l = Math.hypot(sfx[i], sfz[i]) || 1; sfx[i] /= l; sfz[i] /= l; }
    this.fx = sfx; this.fz = sfz; this.pitch = smooth(pitch, 9); this.bank = smooth(bank, 10); this.lock = lock; this.hopU = hopU; this.vy = vy;
    // the marks: the distance at each named control point (the sample nearest it)
    this.marks = {};
    for (let i = 0; i < n; i++) {
      const p = P[i]; if (!p.name) continue;
      let best = 0, bd = 1e18;
      for (let k = 0; k < N; k++) { const sg = seg[k]; if (sg < i - 1.01 || sg > i + 1.01) continue; const d = (xs[k] - p.x) ** 2 + (ys[k] - p.y) ** 2 + (zs[k] - p.z) ** 2; if (d < bd) { bd = d; best = k; } }
      this.marks[p.name] = best * STEP;
    }
    // the game's hop hook (RunClip: path.yFn.air(s) -> { u, vy } while he is in the air between two holds)
    const self = this;
    this.yFn = Object.assign(() => 0, { air(s) { const i = Math.round(clamp(s, 0, self.length) / STEP); return self.hopU[i] >= 0 ? { u: self.hopU[i], vy: self.vy[i] } : null; } });
  }
  /** fills o: {x, y, z, fx, fz, rx, rz, heading, pitch, bank, s} */
  at(s, o = {}) {
    const f = clamp(s, 0, this.length - 1e-4) / STEP, i = Math.floor(f), k = f - i, j = Math.min(this.n - 1, i + 1);
    o.x = lerp(this.xs[i], this.xs[j], k); o.y = lerp(this.ys[i], this.ys[j], k); o.z = lerp(this.zs[i], this.zs[j], k);
    let fx = lerp(this.fx[i], this.fx[j], k), fz = lerp(this.fz[i], this.fz[j], k); const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    o.fx = fx; o.fz = fz; o.rx = -fz; o.rz = fx; o.heading = Math.atan2(fx, fz);
    o.pitch = lerp(this.pitch[i], this.pitch[j], k); o.bank = lerp(this.bank[i], this.bank[j], k); o.s = s;
    return o;
  }
  /** keep to the middle here? (RunClip asks this instead of lockFrom / lockTo) */
  locked(s) { return this.lock[Math.round(clamp(s, 0, this.length) / STEP)] === 1; }
  /** nearest distance to a world point in plan (coarse; build time) */
  nearest(x, z) { let best = 0, bd = 1e18; for (let i = 0; i < this.n; i++) { const d = (this.xs[i] - x) ** 2 + (this.zs[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } return best * STEP; }
}
