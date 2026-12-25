// HOW HE RUNS. One clock (u: 0..1 per stride) and four feet that are really PUT DOWN: a foot that stands stays on its tile while he passes over
// it - also when he darts sideways (then the feet cross by themselves) or turns - and swings to where it will be needed next.
//   creep / walk   hind left, fore left, hind right, fore right; always two or three feet down
//   trot           the diagonal pairs
//   gallop         a rodent's bound: both hind feet together, a long stretched flight, the forepaws one just after the other, the back snaps round
//                  (a second, short flight with everything gathered under him) and the hind feet land AHEAD of where the forepaws stood
// Speeds are in his own lengths ("units": about 0.8 body length) per second. In the game he does about 6.4; 9 is flat out.
import { clamp, lerp, smooth, ss, noise1, TAU } from '../../engine/util.js';
import { cyc, trunk, stand } from './pose.js';

//                    fore left, fore right, hind left, hind right: when each strikes, and for how much of the stride it stays down
const TD = { walk: [0.25, 0.75, 0, 0.5], trot: [0.5, 1.0, 0, 0.5], run: [0.58, 0.66, 0, 0.07] };
const DUTY = { walk: [0.6, 0.6, 0.64, 0.64], trot: [0.42, 0.42, 0.44, 0.44], run: [0.25, 0.25, 0.3, 0.3] };
const FORE_ZERO = 0.6;          // (the game's phase 0 = the leading forepaw strikes)
// the body through one bound, from the moment the leading forepaw strikes: hips and shoulders above standing, arch of the back, tuck of the pelvis
const RUN = {
  hip: [0.075, 0.085, 0.075, 0.05, -0.03, -0.05, 0.02, 0.065], sh: [0.0, -0.055, -0.04, 0.03, 0.085, 0.105, 0.09, 0.045],
  arch: [-0.08, 0.2, 0.56, 0.8, 0.6, 0.12, -0.26, -0.3], tuck: [0.1, -0.06, -0.26, -0.42, -0.34, -0.04, 0.17, 0.2], nod: [0.05, 0.05, 0.0, -0.04, -0.05, 0.0, 0.02, 0.03],
};
/** strides per second at this speed */
export const cadence = (v) => (v < 2 ? 1.15 + 0.8 * v : 2.75 + (v - 2) * 0.13);

export class Gait {
  constructor(G) {
    this.G = G;          // { fore: [x, z], hind: [x, z] }: where the feet stand at rest
    this.u = 0; this.f = 0; this.v = 0; this.R = 0; this.T = 0; this.walk = 1; this.brk = 0; this.moving = false; this.slip = 0;
    this.on = new Uint8Array(4).fill(1); this.x = new Float64Array(4); this.y = new Float64Array(4); this.z = new Float64Array(4); this.p = new Float64Array(4); this.w = new Float64Array(4);
    this.lx = new Float64Array(4); this.lz = new Float64Array(4); this.l0 = new Float64Array(4); this.st = new Float64Array(4); this.down = new Float64Array(4); this.sh = new Float64Array(4).fill(-1); this.rel = new Uint8Array(4); this.pr = new Float64Array(4); this.home();          // st: the angle a foot left the floor with; sh: how far a foot is on its way home (< 0: it is not)
  }
  home() { for (let i = 0; i < 4; i++) { const h = this.h(i); this.x[i] = h[0]; this.z[i] = h[1]; this.y[i] = 0; this.p[i] = 0; this.on[i] = 1; this.st[i] = 0; this.w[i] = 0; this.sh[i] = -1; this.rel[i] = 0; } }
  /** the feet are where this pose has them: he runs on from any other movement without a jump */
  take(p) { for (let i = 0; i < 4; i++) { const h = this.h(i); this.x[i] = h[0] + (i === 0 ? p.pLx : i === 1 ? p.pRx : i === 2 ? p.fLx : p.fRx); this.z[i] = h[1] + (i === 0 ? p.pLz : i === 1 ? p.pRz : i === 2 ? p.fLz : p.fRz); const y = i === 0 ? p.pLy : i === 1 ? p.pRy : i === 2 ? p.fLy : p.fRy; this.p[i] = i === 0 ? p.pLp : i === 1 ? p.pRp : i === 2 ? p.fLp : p.fRp; this.w[i] = i === 0 ? p.pLw : i === 1 ? p.pRw : i === 2 ? p.fLw : p.fRw; this.y[i] = Math.max(0, y); this.on[i] = y < 0.02 ? 1 : 0; this.lx[i] = this.x[i]; this.lz[i] = this.z[i]; this.st[i] = this.p[i]; this.l0[i] = -1; this.sh[i] = -1; this.rel[i] = 0; this.down[i] = 0; } }
  renew() { this.u = 0; this.f = 0; this.v = 0; this.R = this.T = 0; this.walk = 1; this.moving = false; this.slip = 0; for (const a of [this.lx, this.lz, this.l0, this.down]) a.fill(0); this.home(); }
  h(i) { const a = i < 2 ? this.G.fore : this.G.hind; _h[0] = i & 1 ? -a[0] : a[0]; _h[1] = a[1]; return _h; }
  /** start the stride at this moment (0: the hind feet strike and push) */
  at(u) { this.u = u; }
  /**
   * o: { v, vx, w: his speed forwards, to his left, and the rate he turns; dz, dx, da: how far the floor moved under him in this frame;
   *      k: size of the movement; slip: 0..1 the feet race on a wet floor; hold: feet do not step }
   */
  step(dt, o) {
    const v = o.v, vx = o.vx, w = o.w, vf = Math.hypot(v, vx * 0.6) + Math.abs(w) * 0.16; this.v = v; this.slip = o.slip || 0;
    const R = this.R = ss(2.1, 3.3, vf), T = this.T = ss(0.9, 1.7, vf) * (1 - R); this.walk = 1 - R - T; const moving = vf > 0.1;
    if (moving && !this.moving) { if (v > 1.5) this.at(0.0); }
    this.moving = moving; this.f = cadence(vf) * (1 + 0.7 * this.slip); if (moving) { this.u += dt * this.f; this.u -= Math.floor(this.u); }
    const ca = Math.cos(o.da), sa = Math.sin(o.da), slide = 1 - 0.75 * this.slip; let air = 0; for (let i = 0; i < 4; i++) if (!this.on[i]) air++;
    for (let i = 0; i < 4; i++) {
      const fore = i < 2, td = this.walk * TD.walk[i] + T * TD.trot[i] + R * TD.run[i], reach = fore ? 0.26 : 0.34, h = this.h(i), side = i & 1 ? -1 : 1;
      let duty = this.walk * DUTY.walk[i] + T * DUTY.trot[i] + R * DUTY.run[i]; const lim = 2 * this.f * reach / Math.max(0.01, Math.hypot(v, vx)); if (duty > lim) duty = lim;
      // where it will come down: as far ahead of its place as he travels in half the time it will stand (at a gallop the hind feet push until they are far behind him)
      const S = duty / (2 * this.f), hx = h[0] * (fore ? lerp(0.86, 0.7, R) : lerp(0.9, 1.08, R)), hz = h[1] + (fore ? 0.0 : -0.05 * R); let tx = hx + (vx + w * hz) * S, tz = hz + (v - w * hx) * S;
      // the floor carries a standing foot backwards
      if (this.on[i]) { this.down[i] += dt; const x = this.x[i] - o.dx * slide, z = this.z[i] - o.dz * slide; this.x[i] = x * ca - z * sa; this.z[i] = x * sa + z * ca; this.y[i] = 0; const ex = this.x[i] - hx, ez = this.z[i] - hz, d = Math.hypot(ex, ez), mx = reach * 1.45; if (d > mx) { if (moving && !this.rel[i]) { this.rel[i] = 1; this.on[i] = 0; this.lx[i] = this.x[i]; this.lz[i] = this.z[i]; this.st[i] = this.p[i]; let r = this.u - td; r -= Math.floor(r); this.l0[i] = r; } else { this.x[i] = hx + ex * mx / d; this.z[i] = hz + ez * mx / d; } } }          // (he has run past it: it lets go)
      if (!moving) {          // standing: a foot that is not in its place steps home, one after the other
        if (this.on[i]) { const d = Math.hypot(this.x[i] - h[0], this.z[i] - h[1]); this.p[i] *= Math.exp(-18 * dt); this.w[i] *= Math.exp(-10 * dt); if (!o.hold && d > 0.04 && air < (d > 0.15 ? 2 : 1)) { this.on[i] = 0; this.sh[i] = -1; air++; } }
        else { if (this.sh[i] < 0) { this.sh[i] = 0; this.lx[i] = this.x[i]; this.lz[i] = this.z[i]; this.l0[i] = this.y[i]; this.st[i] = this.p[i]; } this.sh[i] += dt / 0.13; const q = Math.min(1, this.sh[i]), e = smooth(q); this.x[i] = lerp(this.lx[i], h[0], e); this.z[i] = lerp(this.lz[i], h[1], e); this.y[i] = this.l0[i] * (1 - q) * (1 - q) + 0.045 * Math.sin(Math.PI * q); this.p[i] = lerp(this.st[i], 0, e); if (q >= 1) { this.on[i] = 1; this.y[i] = 0; this.sh[i] = -1; this.down[i] = 0; } }
        continue;
      }
      if (this.sh[i] >= 0) { this.sh[i] = -1; this.lx[i] = this.x[i]; this.lz[i] = this.z[i]; this.st[i] = this.p[i]; this.l0[i] = clamp(this.u - td - Math.floor(this.u - td), duty, 0.8); }          // (he starts again while this foot was on its way home)
      let r = this.u - td; r -= Math.floor(r); if (r < this.pr[i] - 0.5) this.rel[i] = 0; this.pr[i] = r; if (this.l0[i] < 0) this.l0[i] = Math.min(r, 0.8);
      if (r < duty && !this.rel[i]) {
        if (!this.on[i]) { this.on[i] = 1; this.down[i] = 0; this.y[i] = 0; }
        const s = r / duty, push = fore ? 0.95 : 1.2; this.p[i] = lerp(this.p[i], push * Math.pow(s, 2.4), 1 - Math.exp(-60 * dt)); this.w[i] = lerp(this.w[i], 0, 1 - Math.exp(-30 * dt));
      } else {
        if (this.on[i]) { if (r > 0.86) continue; this.on[i] = 0; this.lx[i] = this.x[i]; this.lz[i] = this.z[i]; this.l0[i] = r; this.st[i] = this.p[i]; }
        const q = clamp((r - this.l0[i]) / Math.max(0.05, 1 - this.l0[i])), Ts = (1 - duty) / this.f, m = clamp(Math.hypot(v, vx) * Ts, 0, 1.05) / Math.max(1e-3, Math.hypot(v, vx));
        // it leaves the floor still moving with the floor, trails, is whipped forward past its mark, and comes back onto it at the floor's speed
        const q2 = q * q, q3 = q2 * q, a = 2 * q3 - 3 * q2 + 1, b = q3 - 2 * q2 + q, c = 3 * q2 - 2 * q3, d = q3 - q2, k0 = -(fore ? 0.55 : 1.5) * m, k1 = -(fore ? 0.95 : 0.55) * m;
        this.x[i] = a * this.lx[i] + (b * k0 + d * k1) * vx * 0.6 + c * tx; this.z[i] = a * this.lz[i] + (b * k0 + d * k1) * v + c * tz;
        const L = this.walk * 0.045 + T * 0.075 + R * (fore ? 0.12 : 0.13); this.y[i] = L * Math.sin(Math.PI * Math.pow(q, fore ? 0.75 : 0.95)) * (fore ? 1 : 1 + 0.25 * R);
        const top = fore ? lerp(1.15, 1.75, R) : lerp(1.5, 2.25, R), rise = smooth(q / 0.3), fall = smooth((q - (fore ? 0.3 : 0.5)) / (fore ? 0.4 : 0.42)); this.p[i] = lerp(lerp(this.st[i], top, rise), fore ? -0.12 : -0.06, fall); this.w[i] = 0.25 * Math.sin(Math.PI * q) * R;
      }
    }
  }
  /** writes the running pose. k: size of the movement; e: seeded noise clock */
  pose(p, o, time) {
    stand(p); p.hs = 1; const R = this.R, T = this.T, W = this.walk, k = o.k ?? 1, fast = ss(4, 8.5, this.v), q = this.u - FORE_ZERO, A = R * k * lerp(0.62, 1.12, ss(2.6, 8, this.v)), s1 = Math.sin(TAU * this.u), c1 = Math.cos(TAU * this.u), s2 = Math.sin(2 * TAU * this.u), c2 = Math.cos(2 * TAU * this.u);
    const live = 1 + 0.12 * noise1(time * 1.7 + 3.1);          // no two bounds are quite the same
    const go = this.moving ? 1 : 0, creep = W * go * ss(0.1, 0.5, this.v);
    const hip = A * live * cyc(RUN.hip, q) - 0.012 * R - 0.02 * creep + go * (0.012 * T * c2 - 0.006 * W * c2), sh = A * live * cyc(RUN.sh, q) - 0.03 * R - 0.025 * creep + go * (0.014 * T * Math.cos(2 * TAU * this.u - 0.9) + 0.006 * W * s2);
    trunk(p, hip, sh, A * live * cyc(RUN.arch, q) + 0.06 * R + 0.05 * (T + W) + 0.03 * T * go * s2, A * cyc(RUN.tuck, q) - 0.02, 0.72);
    p.squash = 1 + 0.035 * A * Math.cos(TAU * (q - 0.34)); p.long = 1 - 0.055 * A * Math.cos(TAU * (q - 0.34));          // gathered: short and tall, in flight: long and low
    p.twist = go * (0.13 * W * s1 + 0.1 * T * s1) + 0.09 * A * Math.sin(TAU * (q - 0.2)); p.sway = go * (0.07 * W * c1 + 0.05 * T * c1) + 0.1 * A * Math.sin(TAU * q); p.hipX = go * (0.012 * W * s1); p.rz = go * -0.03 * W * c1;
    p.headP = lerp(0.05, -0.02, R) + A * cyc(RUN.nod, q) + 0.1 * creep; p.headY = 0; p.headR = -0.04 * A * Math.sin(TAU * q); p.nz = 0.02 * fast - 0.03 * A * Math.cos(TAU * (q - 0.35)); p.nk = lerp(0.5, 0.42, R) - 0.12 * fast;
    for (let i = 0; i < 4; i++) this.put(p, i);
    p.earB = -0.08 * R + 0.08 * fast; p.earS = 0.06 * R + 0.08 * fast; p.earY = -0.34 * R;          // (seen from behind the big ears must stay UP: folded flat they would be two thin lines. Air and bounds make them flap)
    p.eye = 1.05 + 0.12 * R; p.brow = 0.1 * R; p.lookY = 0.03; p.tailUp = 0.05; p.tailW = R; p.whis = -0.25 * fast; p.breath = 1; p.pant = 0.3 * fast; p.squint = 0.12 * fast;
    return p;
  }
  put(p, i) {
    const h = this.h(i), x = this.x[i] - h[0], z = this.z[i] - h[1], y = this.y[i], a = this.p[i], w = this.w[i];
    if (i === 0) { p.pLx = x; p.pLy = y; p.pLz = z; p.pLp = a; p.pLw = w; } else if (i === 1) { p.pRx = x; p.pRy = y; p.pRz = z; p.pRp = a; p.pRw = w; } else if (i === 2) { p.fLx = x; p.fLy = y; p.fLz = z; p.fLp = a; p.fLw = w; } else { p.fRx = x; p.fRy = y; p.fRz = z; p.fRp = a; p.fRw = w; }
  }
}
const _h = [0, 0];
