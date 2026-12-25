// HOW PEOPLE MOVE. A Mover takes a Human (human.js) over and plays recorded human motion on it (public/motion.pack, made by tools/motion):
// one body clip at a time, new ones taking over by letting the difference run out (nothing ever pops), gestures layered on top; feet
// that stand on the floor and step when they have to; blows that land on a place at a moment; eyes, head and body that look at things;
// breath, flinches, hands that hold tools. No randomness that is not seeded, no garbage per frame.
//
//   const lib = await MotionLibrary.load('motion.pack');
//   const m = new Mover(human, lib, { seed: 7, rest: 'idle_a' });          // rest: what he does when nothing else is asked of him
//   m.place(x, z, heading);  m.play('idle_a');
//   every frame:  m.update(dt)                                             // INSTEAD of human.apply(dt)
//   m.play('laugh_a', { fade: 0.4, speed: 1, at: 0, mirror: false, then: 'idle_a' });
//   m.play('wave_a', { mask: 'arms', weight: 1 });                         // over whatever the body is doing
//   m.walkTo(x, z, { style: 'walk_a', speed: 17, face: 1.2 });  m.walkAlong([[x, z], ...], { speed });  m.stop();  m.turnTo(heading);
//   const blow = m.hit('smash_a', { target: vec3, time: 0.8, side: 'R', tool: { tip: [0, -8, 0] } });  blow.time = 0.55 (each frame)
//   m.lookAt(vec3 | null, 1);  m.flinch(vec3, 1);  m.lean(x, z);  m.sway(k);  m.handTo('L', target);  m.bothHands('R', [0, -5, 0]);
//   m.release(0.3);                                                        // gives the bones back to human.apply
import * as THREE from 'three';
import { MotionLibrary, Pose, BONES, NB, PARENT, CANON } from './motionlib.js';
export { MotionLibrary };

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), smoother = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10)), ss = (a, b, x) => smooth((x - a) / (b - a));
const wrapA = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4;
const CLAV = [5, 9], SH = [6, 10], EL = [7, 11], HAND = [8, 12], HIP = [13, 16], KNEE = [14, 17], ANK = [15, 18], SGN = [1, -1];

// ------------------------------------------------------------------------------------------------ quaternions in flat arrays (x y z w)
function qmul(o, k, a, i, b, j) { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
/** o = conj(a) * b */
function qimul(o, k, a, i, b, j) { const ax = -a[i], ay = -a[i + 1], az = -a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function rot(o, k, q, i, x, y, z) { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[k] = x + w * tx + b * tz - c * ty; o[k + 1] = y + w * ty + c * tx - a * tz; o[k + 2] = z + w * tz + a * ty - b * tx; }
function irot(o, k, q, i, x, y, z) { const a = -q[i], b = -q[i + 1], c = -q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[k] = x + w * tx + b * tz - c * ty; o[k + 1] = y + w * ty + c * tx - a * tz; o[k + 2] = z + w * tz + a * ty - b * tx; }
/** o moves towards b by t (short way) */
function qto(o, k, b, j, t) { const s = o[k] * b[j] + o[k + 1] * b[j + 1] + o[k + 2] * b[j + 2] + o[k + 3] * b[j + 3] < 0 ? -t : t, u = 1 - t, x = o[k] * u + b[j] * s, y = o[k + 1] * u + b[j + 1] * s, z = o[k + 2] * u + b[j + 2] * s, w = o[k + 3] * u + b[j + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = w * l; }
const E4 = new Float64Array(8);
/** o = exp(x, y, z) * o : an extra turn (rotation vector) in the parent's frame */
function pre(o, k, x, y, z) { const a = Math.sqrt(x * x + y * y + z * z); if (a < 1e-9) return; const s = Math.sin(a / 2) / a; E4[0] = x * s; E4[1] = y * s; E4[2] = z * s; E4[3] = Math.cos(a / 2); qmul(E4, 4, E4, 0, o, k); o[k] = E4[4]; o[k + 1] = E4[5]; o[k + 2] = E4[6]; o[k + 3] = E4[7]; }
function post(o, k, x, y, z) { const a = Math.sqrt(x * x + y * y + z * z); if (a < 1e-9) return; const s = Math.sin(a / 2) / a; E4[0] = x * s; E4[1] = y * s; E4[2] = z * s; E4[3] = Math.cos(a / 2); qmul(E4, 4, o, k, E4, 0); o[k] = E4[4]; o[k + 1] = E4[5]; o[k + 2] = E4[6]; o[k + 3] = E4[7]; }
/** v = log(a * conj(b)) : the rotation vector that turns b into a (parent's frame) */
function diff(v, k, a, i, b, j) { const bx = -b[j], by = -b[j + 1], bz = -b[j + 2], bw = b[j + 3], ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3]; let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.sqrt(x * x + y * y + z * z), f = s < 1e-8 ? 2 : 2 * Math.atan2(s, w) / s; v[k] = x * f; v[k + 1] = y * f; v[k + 2] = z * f; }
/** a turn from the axes y and z of its frame (x follows): columns y = (a..), z = (d..) */
function qaxes(o, k, yx, yy, yz, zx, zy, zz) {
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx, t = xx + yy + zz;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; o[k] = (yz - zy) / s; o[k + 1] = (zx - xz) / s; o[k + 2] = (xy - yx) / s; o[k + 3] = s / 4; }
  else if (xx > yy && xx > zz) { const s = Math.sqrt(1 + xx - yy - zz) * 2; o[k] = s / 4; o[k + 1] = (yx + xy) / s; o[k + 2] = (zx + xz) / s; o[k + 3] = (yz - zy) / s; }
  else if (yy > zz) { const s = Math.sqrt(1 + yy - xx - zz) * 2; o[k] = (yx + xy) / s; o[k + 1] = s / 4; o[k + 2] = (zy + yz) / s; o[k + 3] = (zx - xz) / s; }
  else { const s = Math.sqrt(1 + zz - xx - yy) * 2; o[k] = (zx + xz) / s; o[k + 1] = (zy + yz) / s; o[k + 2] = s / 4; o[k + 3] = (xy - yx) / s; }
  const l = 1 / Math.sqrt(o[k] ** 2 + o[k + 1] ** 2 + o[k + 2] ** 2 + o[k + 3] ** 2); o[k] *= l; o[k + 1] *= l; o[k + 2] *= l; o[k + 3] *= l;
}
/** the last few percent of a limb come on softly: it never snaps straight */
const soft = (d, L, zone) => { const m = L * 0.998, d0 = L * (1 - zone); return d <= d0 ? d : m - (m - d0) * Math.exp(-(d - d0) / (m - d0)); };
const soften = (x, a, b, k) => (x > b - k ? b - k * Math.exp(-(x - b + k) / k) : x < a + k ? a + k * Math.exp((x - a - k) / k) : x);

// ------------------------------------------------------------------------------------------------ seeded noise
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = hash(i), b = hash(i + 1); return (a + (b - a) * u) * 2 - 1; };
function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** a critically damped follower: [x, v] in s at i goes to target; h = the time in which half the way is done */
function follow(s, i, target, h, dt) { const y = 1.3862943611 / (h + 1e-5), x = s[i] - target, j = s[i + 1] + x * y, e = Math.exp(-y * dt); s[i] = target + e * (x + j * dt); s[i + 1] = e * (s[i + 1] - j * y * dt); return s[i]; }
/** a loose spring (overshoots): [x, v] */
function spring(s, i, target, k, d, dt) { let n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n; while (n--) { s[i + 1] += (-(s[i] - target) * k - s[i + 1] * d) * h; s[i] += s[i + 1] * h; } return s[i]; }

// ------------------------------------------------------------------------------------------------ masks, hand shapes
const M = (o) => { const w = new Float32Array(NB); for (const [k, v] of Object.entries(o)) w[BONES.indexOf(k)] = v; return w; };
const armsM = { clavL: 1, shL: 1, elL: 1, handL: 1, clavR: 1, shR: 1, elR: 1, handR: 1 }, legsM = { hips: 1, hipL: 1, kneeL: 1, ankleL: 1, hipR: 1, kneeR: 1, ankleR: 1 };
export const MASKS = {
  full: M({ ...legsM, ...armsM, spine: 1, chest: 1, neck: 1, head: 1 }), upper: M({ spine: 0.75, chest: 1, neck: 1, head: 1, ...armsM }), lower: M(legsM), arms: M({ ...armsM, chest: 0.25 }), head: M({ neck: 1, head: 1 }),
  armL: M({ clavL: 1, shL: 1, elL: 1, handL: 1 }), armR: M({ clavR: 1, shR: 1, elR: 1, handR: 1 }), trunk: M({ spine: 1, chest: 1, neck: 1, head: 1 }),
};
/** shapes a hand can take: how far each part is curled, radians: [knuckles, middle joints, thumb in, thumb out to the side, thumb tip, index knuckle, index middle] */
export const HANDS = {
  relax: [0.3, 0.45, 0.32, 0.5, 0.28, 0.2, 0.34], open: [-0.1, 0.04, 0.05, 0.95, 0.02, -0.12, 0.02], flat: [0.04, 0.06, 0.12, 0.35, 0.05, 0.03, 0.05], fist: [1.42, 1.75, 0.85, 0.12, 0.9, 1.4, 1.75],
  grip: [1.2, 1.45, 0.68, 0.25, 0.75, 1.15, 1.35], cup: [0.72, 0.95, 0.62, 0.5, 0.35, 0.66, 0.85], pinch: [0.42, 0.62, 0.72, 0.35, 0.5, 0.85, 0.75], point: [1.3, 1.6, 0.62, 0.2, 0.75, 0.02, 0.04], claw: [0.3, 0.95, 0.15, 0.85, 0.5, 0.2, 0.9], spoon: [0.95, 1.2, 0.75, 0.22, 0.6, 0.78, 0.95],
};
const SHAPES = Object.keys(HANDS), SHAPE = Object.fromEntries(SHAPES.map((k, i) => [k, i])), SH_A = SHAPES.map((k) => HANDS[k]);

// ------------------------------------------------------------------------------------------------ measuring a body
const girths = new WeakMap();
/** how thick the trunk is at a few heights (half width, front, back), from the sculpted body itself: arms stay out of it */
function girthOf(h, off) {
  const mesh = h.meshes?.hi?.[0], g = mesh?.geometry; if (!g || !g.attributes?.position || !g.attributes.skinIndex) return null; let r = girths.get(g); if (r) return r;
  const P = g.attributes.position, I = g.attributes.skinIndex, Wt = g.attributes.skinWeight, bones = mesh.skeleton.bones, trunk = bones.map((b) => /^(hips|spine|chest|belly)$/.test(b.name)), y0 = off[1];
  const lv = [[HIPS, -off[1] * 0 - 0.04 * y0], [SPINE, 0.05 * y0], [CHEST, 0.075 * y0], [CHEST, 0.21 * y0]], at = [y0, y0 + off[4], y0 + off[4] + off[7], y0 + off[4] + off[7]]; r = [];
  const band = 0.075 * y0, W = lv.map(() => [0, 0, 0]), hist = lv.map(() => [[], [], []]);
  for (let i = 0; i < P.count; i++) {
    let w = 0; for (let c = 0; c < 4; c++) if (trunk[I.getComponent(i, c)]) w += Wt.getComponent(i, c); if (w < 0.6) continue;
    const y = P.getY(i); for (let k = 0; k < lv.length; k++) if (Math.abs(y - (at[k] + lv[k][1])) < band) { hist[k][0].push(Math.abs(P.getX(i))); const z = P.getZ(i); if (z > 0) hist[k][1].push(z); else hist[k][2].push(-z); }
  }
  for (let k = 0; k < lv.length; k++) for (let c = 0; c < 3; c++) { const a = hist[k][c].sort((x, y) => x - y); W[k][c] = a.length > 8 ? a[Math.floor(a.length * 0.985)] : [0.25, 0.2, 0.2][c] * y0; }
  r = lv.map(([b, y], k) => [b, y, W[k][0], W[k][1], W[k][2]]); girths.set(g, r); return r;
}

const _v = new THREE.Vector3();
let SEEDS = 1;

export class Mover {
  /**
   * o: seed (a number per person: noise, blinks, which variant he prefers), rest (clip he falls back to), floor (its height, or f(x, z)),
   *    stance (each foot this much further out), drive (false: the caller moves human.root himself and the Mover only keeps the feet standing)
   */
  constructor(human, library, o = {}) {
    this.h = human; this.lib = library; this.seed = o.seed ?? SEEDS++; this.rand = rng(this.seed + 17); this.rest = o.rest || null; this.floor = o.floor ?? 0; this.stance = o.stance ?? 0; this.drive = o.drive !== false;
    this._measure();
    const f64 = (n) => new Float64Array(n);
    this.time = 0; this.dt = 1 / 60; this.cur = new Pose(); this.prev = new Pose(); this.tmp = new Pose(); this.o = new Pose(); this.tmp2 = new Pose();
    this.P = f64(NB * 3); this.Q = f64(NB * 4);                                                      // the bones in the person's own frame, as they are now
    this.ox = f64(NB * 3 + 3); this.ov = f64(NB * 3 + 3); this.oh = 0.1;                                // what is left of the difference to the clip that played before
    this.x = 0; this.z = 0; this.yaw = 0; this.y = 0; this.vx = 0; this.vz = 0; this.vyaw = 0;           // the person in the world
    this.pin = f64(3); this.base = null; this.over = []; this.fresh = true; this.taken = 0; this.takeV = 0; this.takeBy = 1; this.own = false;
    this.feet = [0, 1].map(() => ({ on: false, lx: 0, lz: 0, ly: 0, dx: 0, dz: 0, da: 0, sx: 0, sz: 0, sa: 0, t: 0, T: 0, step: false, lift: 0, wx: 0, wz: 0, wa: 0, px: 0, pz: 0, pa: 0, vx: 0, vz: 0, va: 0, a: f64(3), q: f64(4), k: f64(3), up: 0, tw: 0 })); this.drop = 0; this.lastStep = -1;
    this.gz = { at: null, w: 0, want: 0, s: f64(16), blink: 0, last: 0, lastP: 0, ex: 0, ey: 0, body: 1 };
    this.fl = [f64(6), f64(6)]; this.fln = 0; this.leanS = f64(4); this.leanT = [0, 0]; this.swayK = 0; this.breath = { rate: 0.27, depth: 1, ph: hash(this.seed) }; this.life = 1; this.nT = hash(this.seed + 3) * 500;
    this.blinkT = 0.6 + this.rand() * 3; this.dartT = this.rand(); this.face = { mouth: null, brow: null, eye: null }; this.faceNow = f64(6);
    this.gripNow = [f64(7), f64(7)]; this.gripV = [f64(7), f64(7)]; this.hands = { L: null, R: null }; for (let s = 0; s < 2; s++) this.gripNow[s].set(SH_A[0]);
    this.goal = [this._goal(), this._goal()]; this.tool = null; this.apron = f64(4); this.belly = f64(2); this.hair = f64(4); this.lastV = f64(6);
    this.blow = null; this.way = null; this.turn = null; this.vec = f64(24); this.level = [0, 0];
    this.x = human.root.position.x; this.z = human.root.position.z; this.y = human.root.position.y; this.yaw = human.root.rotation.y; this._seen();
  }
  _goal() { return { at: null, w: 0, want: 0, rate: 8, q: null, out: 0, wrist: false }; }

  // -------------------------------------------------------------------------------------------------------------- the body
  _measure() {
    const h = this.h, B = h.B, off = (this.off = new Float64Array(NB * 3));
    this.bones = BONES.map((n) => B[n]);
    BONES.forEach((n, i) => { const p = i === 0 ? _v.set(0, h.HIP, 0) : B[n].userData.restPos || B[n].position; off[i * 3] = p.x; off[i * 3 + 1] = p.y; off[i * 3 + 2] = p.z; });
    const len = (i) => Math.hypot(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]); this.thigh = len(KNEE[0]); this.shin = len(ANK[0]); this.upper = len(EL[0]); this.fore = len(HAND[0]);
    this.s = h.root.scale.x; this.ankleH = off[1] + off[HIP[0] * 3 + 1] - this.thigh - this.shin; if (!(this.ankleH > 0.1 && this.ankleH < 2.5)) this.ankleH = 0.066 * (this.thigh + this.shin);
    this.kind = this.thigh + this.shin < 6 ? 'baby' : 'adult'; this.fit = {};
    for (const r of ['adult', 'baby']) { const c = CANON[r], th = -c[KNEE[0] * 3 + 1], sh = -c[ANK[0] * 3 + 1]; this.fit[r] = { c, k: (this.thigh + this.shin) / (th + sh), th, sh, hx: c[HIP[0] * 3], hy: -c[HIP[0] * 3 + 1], ank: c[1] + c[HIP[0] * 3 + 1] - th - sh }; }
    const k = this.fit[this.kind].k, u = this.kind === 'baby' ? 0.45 : 1; this.sole = { hz: -1.3 * u * k, bz: 1.75 * u * k, tz: 2.9 * u * k }; this.handS = h.opt?.handScale || 1; this.palm = [0, -1.6 * this.handS, 0.42 * this.handS]; this.big = k * u;
    this.rings = girthOf(h, off) || [[HIPS, -0.4, 3, 2.4, 2.7], [SPINE, 0.6, 3.05, 2.55, 2.5], [CHEST, 0.9, 3.15, 2.5, 2.3], [CHEST, 2.6, 3, 2.1, 2.2]].map((r) => [r[0], r[1] * k * u, r[2] * k * u, r[3] * k * u, r[4] * k * u]);
    this.armR = 0.085 * this.fit.adult.k * 11.3 * (this.kind === 'baby' ? 1.1 : 1); this.headR = 2.3 * (h.opt?.headScale || 1) * this.big; this.toe = [B.toeL || null, B.toeR || null]; this.hairB = B.hairB || null;
    this.half = { sh: [B.shHL, B.shHR], el: [B.elHL, B.elHR], hip: [B.hipHL, B.hipHR], knee: [B.kneeHL, B.kneeHR] };
    const C = this.fit[this.kind].c; let d = 0; for (const i of [CLAV[0], SH[0], EL[0], HAND[0], NECK, CHEST]) d += Math.hypot(off[i * 3] - C[i * 3] * k, off[i * 3 + 1] - C[i * 3 + 1] * k, off[i * 3 + 2] - C[i * 3 + 2] * k); this.odd = d > 0.25 * this.big;
    this.fingers = h.fingers || null; this.thumbX = this.fingers ? this.fingers.map((f) => Math.sign(f.thumb?.userData?.restPos?.x || 1)) : [1, -1];
    this.faceRig = !!(B.jaw && h.eyes);
  }
  _seen() { const r = this.h.root; this.rx = r.position.x; this.rz = r.position.z; this.ry = r.position.y; this.ra = r.rotation.y; }

  /** puts him somewhere at once (no steps) */
  place(x, z, heading = this.yaw, y = null) { this.x = x; this.z = z; this.yaw = heading; if (y !== null) this.y = y; const r = this.h.root; r.position.set(x, this.y, z); r.rotation.y = heading; this._seen(); for (const f of this.feet) { f.on = false; f.step = false; f.dx = f.dz = f.da = 0; } this.pin.fill(0); this.jump = true; return this; }

  // -------------------------------------------------------------------------------------------------------------- playing clips
  /**
   * o: fade (s), speed, at (s, or 'match': where the pose is most like the present one), mirror, loop (true / false: other than the clip's own), weight, mask,
   *    then (clip after it, default this.rest), root ('go': walks through the world as recorded, 'pin': his root stays), hold (true: stays in the last pose),
   *    on(mark) (called when a mark goes by), key (layers: a new one with the same key replaces the old)
   * Returns a handle: { clip, t, done, marks passed: passed(name), left(name) seconds, stop(fade), speed, weight }
   */
  play(name, o = {}) {
    const clip = this.lib.get(name), mask = o.mask && o.mask !== 'full' ? o.mask : null, t = this._track(clip, o); if (mask) return this._layer(t, mask, o);
    if (!o.keep) { this.way = o.way || null; this.turn = null; } if (this.blow && !o.blow) this.blow = null;
    this._switch(t, o.fade ?? 0.3); return t;
  }
  _track(clip, o) {
    const self = this, t = { clip, name: clip.name, t: 0, speed: o.speed ?? 1, rate: 1, mirror: !!o.mirror, loop: o.loop ?? clip.loop, weight: o.weight ?? 1, w: 0, ws: 0, then: o.then, hold: !!o.hold, root: o.root || 'go', on: o.on || null, done: false, ended: false, over: false, fadeIn: o.fade ?? 0.25, fadeOut: o.out ?? o.fade ?? 0.3, out: 0, key: o.key || null, mask: null, names: Object.keys(clip.marks), seen: 0, passed(n) { const m = clip.marks[n]; return m !== undefined && t.t >= m; }, left(n) { const m = clip.marks[n]; return m === undefined ? -1 : (m - t.t) / (t.speed * t.rate || 1); }, stop(f = 0.3) { if (t.mask) { t.fadeOut = f; t.over = true; } else if (self.base === t) self.play(self.rest || 'idle_a', { fade: f }); } };
    t.t = o.at === 'match' ? this._match(clip, t.mirror) : o.at || 0; return t;
  }
  /** the moment of a (cyclic) clip whose legs are most like his legs now */
  _match(clip, mirror) { let best = 1e9, at = 0; const c = this.cur, A = this.tmp2, n = Math.min(40, Math.ceil(clip.dur / 0.06)); for (let i = 0; i < n; i++) { const t = clip.dur * i / n; clip.sample(t, A); if (mirror) flip(A); let d = 0; for (const b of [HIP[0], HIP[1], KNEE[0], KNEE[1]]) { diff(this.vec, 0, c.q, b * 4, A.q, b * 4); d += Math.hypot(this.vec[0], this.vec[1], this.vec[2]); } if (d < best) { best = d; at = t; } } return at; }
  _switch(t, fade) {
    const A = this.tmp, B = this.tmp2, c = this.cur, p = this.prev; this._grab(); this._sample(t, t.t, A);
    if (this.jump || this.fresh) { this.ox.fill(0); this.ov.fill(0); this.jump = this.fresh && this.own ? false : this.jump; }
    if (!this.jump) {      // the new clip starts from where the body is and how it is moving; both differences die out
      const e = 1 / 60, dt = this.dt || e; this._sample(t, t.clip.loop || t.t + e < t.clip.dur ? t.t + e * t.speed : t.t, B); const lim = 9;
      for (let b = 0; b < NB; b++) { const i = b * 4, j = b * 3; diff(this.ox, j, c.q, i, A.q, i); if (this.moved) { diff(this.vec, 0, c.q, i, p.q, i); diff(this.vec, 3, B.q, i, A.q, i); for (let k = 0; k < 3; k++) this.ov[j + k] = clamp(this.vec[k] / dt - this.vec[k + 3] / e, -lim, lim); } else for (let k = 0; k < 3; k++) this.ov[j + k] = 0; }
      for (let k = 0; k < 3; k++) { this.ox[NB * 3 + k] = c.p[k] - A.p[k]; this.ov[NB * 3 + k] = this.moved ? clamp((c.p[k] - p.p[k]) / dt - (B.p[k] - A.p[k]) / e, -40, 40) : 0; }
    }
    this.oh = Math.max(0.012, fade / 3.4); this.base = t; this.jump = false; this.fresh = false;
  }
  /** first time (or after release): start from the pose the old system left on the bones */
  _grab() {
    if (this.own) return; const c = this.cur, h = this.h; for (let b = 0; b < NB; b++) { const q = this.bones[b].quaternion; c.q[b * 4] = q.x; c.q[b * 4 + 1] = q.y; c.q[b * 4 + 2] = q.z; c.q[b * 4 + 3] = q.w; } const p = h.j.hips.position; c.p[0] = p.x; c.p[1] = p.y; c.p[2] = p.z; this.prev.copy(c); this.moved = false; this.own = true;
    const r = h.root; if (!this.placed) { this.x = r.position.x; this.y = r.position.y; this.z = r.position.z; this.yaw = r.rotation.y; } this._seen();
  }
  _layer(t, mask, o) { t.mask = typeof mask === 'string' ? MASKS[mask] : mask; for (const l of this.over) if (o.key ? l.key === o.key : l.mask === t.mask) l.over = true; this.over.push(t); this._grab(); return t; }
  /** ends a gesture layer (all of them without a key) */
  hush(key, fade = 0.3) { for (const l of this.over) if (!key || l.key === key) { l.over = true; l.fadeOut = fade; } }

  /** a pose of a track in this body's size (the hips' height is measured from the ankles up) */
  _sample(t, time, out) { t.clip.sample(time, out); if (t.mirror) flip(out); const f = this.fit[t.clip.rig]; out.p[0] = out.p[0] * f.k; out.p[2] = out.p[2] * f.k; out.p[1] = (out.p[1] - f.hy - f.ank) * f.k - this.off[HIP[0] * 3 + 1] + this.ankleH; return out; }
  _stands(side, t = this.base) { return t.clip.stands(t.mirror ? 1 - side : side, t.t); }

  // -------------------------------------------------------------------------------------------------------------- walking
  /** walks along points [[x, z], ...] (from where he is). o: style (clip), speed (units / s; default the clip's own), face (heading at the end), stop (false: walks on past the end), onDone, loop */
  walkAlong(points, o = {}) {
    const style = o.style || this.lib.pick('walk', this.seed), clip = this.lib.get(style), own = clip.speed * this.fit[clip.rig].k * this.s, W = { style, clip, speed: o.speed || own, own, path: smoothPath(this.x, this.z, points, o.round ?? 5), s: 0, v: Math.hypot(this.vx, this.vz) * 0.9, face: o.face ?? null, stop: o.stop !== false, done: false, onDone: o.onDone || null, ending: false, start: 0, mirror: !!o.mirror };
    W.len = W.path.len; this.way = W; this.turn = null; if (!this.base || this.base.clip !== clip) { const t = this._track(clip, { mirror: W.mirror, at: W.v > 4 ? 'match' : undefined }); if (W.v <= 4) t.t = this._start(clip, t.mirror); this._switch(t, o.fade ?? 0.38); } return W;
  }
  walkTo(x, z, o = {}) { return this.walkAlong([[x, z]], o); }
  /** a moment of the walk to begin with: one foot just leaves the floor (the one that is further behind) */
  _start(clip, mirror) { const back = this.feet[0].on && this.feet[1].on ? this._behind() : this.seed & 1, side = mirror ? 1 - back : back, L = clip.feet[side]; return L.length ? clip.wrap(L[1] - 0.05) : 0; }
  _behind() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = (this.feet[0].lx - this.x) * s + (this.feet[0].lz - this.z) * c, b = (this.feet[1].lx - this.x) * s + (this.feet[1].lz - this.z) * c; return Math.abs(a - b) < 0.5 ? this.seed & 1 : a < b ? 0 : 1; }
  /** turns on the spot to a heading, with steps */
  turnTo(heading, o = {}) { this.turn = { to: heading, speed: o.speed || 3.2, v: 0 }; return this.turn; }
  /** stops walking (he takes the steps he needs) */
  stop(fade = 0.45) { if (this.way) this.way.ending = true; this.way = null; if (this.rest || this.lib.has('idle_a')) this.play(this.rest || 'idle_a', { fade }); }

  // -------------------------------------------------------------------------------------------------------------- blows, throws
  /**
   * A blow (or a throw, a kick, a grab) whose mark falls on a moment and a place: the wind-up is stretched or the top of it held, the blow itself keeps
   * its speed; the whole body goes towards the target, the arm only does the rest.
   * o: marker ('hit' / 'release'), time (seconds from now; keep setting handle.time as the rat comes), target (Vector3, read every frame, may be null), side ('R' / 'L' / 'footR'...),
   *    tool: { tip: [x, y, z] } the striking point in the hand's frame, step (how far he may step to reach it, default 4 units), aim (false: does not turn), reach (0..1: how exactly the tip goes to the target)
   */
  hit(name, o = {}) {
    const clip = this.lib.get(name), mk = o.marker || (clip.marks.hit !== undefined ? 'hit' : 'release'), tm = clip.marks[mk]; if (tm === undefined) throw new Error(`clip ${name} has no mark ${mk}`);
    const side = (o.side || clip.m.hands?.[0] || 'R'), t = this.play(name, { ...o, blow: true, fade: o.fade ?? 0.28 }), hold = clip.marks.hold ?? Math.max(0, tm - 0.3), foot = /^foot/.test(side), i = (/L$/.test(side) ? 0 : 1);
    const b = this.blow = { track: t, clip, tm, hold: t.mirror && 0 ? hold : hold, time: o.time ?? tm / t.speed, target: o.target || null, foot, side: i, tip: o.tool?.tip || clip.m.tool?.tip || null, step: o.step ?? 4, aim: o.aim !== false, reach: o.reach ?? 1, C: new Float64Array(3), yaw: 0, sx: 0, sz: 0, dyaw: 0, gx: 0, gz: 0, e: new Float64Array(3), hit: false, wait: 0, k: 0, onHit: o.onHit || null, x0: this.x, z0: this.z, a0: this.yaw, phase: 'wind' };
    this._contact(b); return b;
  }
  /** where the striking point is at the mark, measured from where the clip begins, in his own frame */
  _contact(b) {
    const A = this.tmp2, t = b.track; this._sample(t, b.tm, A); const p = this.P, q = this.Q; this._fk(A, 0, 13); this._fkLegs(A);
    const v = this.vec; if (b.foot) { const a = ANK[b.side]; rot(v, 0, q, a * 4, 0, -this.ankleH * 0.6, this.sole.tz * 0.8); for (let c = 0; c < 3; c++) b.C[c] = p[a * 3 + c] + v[c]; }
    else { const a = HAND[b.side], T = b.tip || this.palm; rot(v, 0, q, a * 4, T[0], T[1], T[2]); for (let c = 0; c < 3; c++) b.C[c] = p[a * 3 + c] + v[c]; }
    // the way his root goes between now and the mark
    const k = this.fit[t.clip.rig].k, R0 = this.vec.subarray(12, 15), R1 = this.vec.subarray(15, 18); t.clip.rootAt(t.t, R0); t.clip.rootAt(b.tm, R1); if (t.mirror) { R0[0] = -R0[0]; R0[2] = -R0[2]; R1[0] = -R1[0]; R1[2] = -R1[2]; }
    const y = R1[2] - R0[2], c0 = Math.cos(-R0[2]), s0 = Math.sin(-R0[2]), dx = (R1[0] - R0[0]) * k, dz = (R1[1] - R0[1]) * k, lx = dx * c0 + dz * s0, lz = -dx * s0 + dz * c0, cy = Math.cos(y), sy = Math.sin(y), X = b.C[0], Z = b.C[2];
    b.C[0] = X * cy + Z * sy + lx; b.C[2] = -X * sy + Z * cy + lz; b.ry = y;
  }

  // -------------------------------------------------------------------------------------------------------------- looking, flinching, leaning, holding
  /** looks at a point in the world (a Vector3 that may move; read every frame). weight 0..1; o.body: how much the trunk joins in (0..1). null: lets go */
  lookAt(point, weight = 1, o = {}) { const g = this.gz; if (!point) { g.want = 0; return; } g.at = point; g.want = weight; g.body = o.body ?? 1; g.eyes = o.eyes ?? 1; }
  /** an involuntary jerk away from a point (or straight back): added to whatever he does. strength 1 = a real fright */
  flinch(from = null, strength = 1) {
    const f = this.fl[this.fln = 1 - this.fln]; let x = 0, z = -1; if (from) { const dx = this.x - from.x, dz = this.z - from.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(-this.yaw), s = Math.sin(-this.yaw); x = (dx * c + dz * s) / l; z = (-dx * s + dz * c) / l; }
    f[0] = 1e-6; f[1] = strength; f[2] = x; f[3] = z; f[4] = hash(this.seed + this.time * 7) - 0.5; this.gz.blink = Math.max(this.gz.blink, strength > 0.5 ? 1 : 0);
  }
  /** leans his weight that way (in his own frame: x to his left, z forwards; 1 = as far as he can go without a step) */
  lean(x = 0, z = 0) { this.leanT[0] = x; this.leanT[1] = z; }
  /** keeps shifting his weight from side to side by himself (0..1) */
  sway(k = 1) { this.swayK = k; }
  /** brings a hand to a place in the world and keeps it there: at = Vector3 (live) or null to let go; o: w, rate (how fast, 1/s), q (the hand's turn in the world), out (elbow further out), wrist (true: the wrist goes there, not the palm) */
  handTo(side, at, o = {}) { const g = this.goal[side === 'L' ? 0 : 1]; if (!at) { g.want = 0; return; } g.at = at; g.want = o.w ?? 1; g.rate = o.rate ?? 9; g.q = o.q || null; g.out = o.out || 0; g.wrist = !!o.wrist; }
  /** both hands on one tool: `main` ('L' | 'R') carries it; the other one's palm goes to the point `at` of the main hand's frame. null: lets go. o.turn: keep that hand's own turn (default) or a quaternion in the main hand's frame */
  bothHands(main, at, o = {}) { if (!main) { if (this.tool) this.tool.want = 0; return; } this.tool = { m: main === 'L' ? 0 : 1, at, q: o.turn || null, w: this.tool ? this.tool.w : 0, want: o.w ?? 1, rate: o.rate ?? 7 }; }
  /** keeps what the hand carries level (a tray, a glass): 0..1 */
  keepLevel(side, w = 1) { this.level[side === 'L' ? 0 : 1] = w; }
  /** the shape of a hand ('grip', 'point', ... see HANDS), over what the clip says. null: back to the clip */
  shape(side, name) { this.hands[side] = name; }
  handPos(side, out = new THREE.Vector3()) { const i = side === 'L' || side > 0 ? 0 : 1; rot(this.vec, 0, this.Q, HAND[i] * 4, this.palm[0], this.palm[1], this.palm[2]); return this.toWorld(this.P[HAND[i] * 3] + this.vec[0], this.P[HAND[i] * 3 + 1] + this.vec[1], this.P[HAND[i] * 3 + 2] + this.vec[2], out); }
  headPos(out = new THREE.Vector3()) { rot(this.vec, 0, this.Q, HEAD * 4, 0, 1.8 * this.big, 0); return this.toWorld(this.P[12] + this.vec[0], this.P[13] + this.vec[1], this.P[14] + this.vec[2], out); }
  toWorld(x, y, z, out) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), k = this.s; return out.set(this.x + (x * c + z * s) * k, this.y + y * k, this.z + (-x * s + z * c) * k); }
  /** gives the bones back to human.apply over `fade` seconds (keep calling update until released is true, or let the next play() take over again) */
  release(fade = 0.3) { this.takeBy = -1 / Math.max(0.01, fade); }
  get released() { return !this.own; }

  // ============================================================================================================== every frame
  update(dt) {
    const h = this.h; dt = Math.max(0, Math.min(dt, 0.1)); this.time += dt; if (dt > 0) this.dt = dt; this.s = h.root.scale.x;
    if (!this.base) { if (!this.rest && !this.lib.has('idle_a')) { h.apply(dt); return; } this.play(this.rest || 'idle_a', { fade: 0 }); }
    this._external(); this._advance(dt); this._root(dt);
    const c = this.cur, t = this.base; this.prev.copy(c); this._sample(t, t.t, c);
    if (dt > 0 || !this.moved) this._settle(dt); this._apply(c); this.moved = true;
    const o = this.o.copy(c); this._layers(o, dt); this._pinned(o);
    this._feetWant(o); this._life(o, dt); this._blowBody(o, dt); this._gaze(o, dt); this._fk(o, 0, 5); this._feet(o, dt); this._fk(o, 0, 13); this._arms(o, dt); this._write(o, dt);
  }

  /** the caller moved the root himself: he is carried along (a small move) or put down anew (a big one) */
  _external() {
    const r = this.h.root, dx = r.position.x - this.rx, dz = r.position.z - this.rz, da = wrapA(r.rotation.y - this.ra), dy = r.position.y - this.ry; if (dy) this.y = r.position.y;
    if (Math.abs(dx) + Math.abs(dz) + Math.abs(da) < 1e-7) return; this.x += dx; this.z += dz; this.yaw += da; if (Math.hypot(dx, dz) > 6 * this.s || Math.abs(da) > 1.4) for (const f of this.feet) { f.on = false; f.step = false; f.dx = f.dz = f.da = 0; }
  }

  _advance(dt) {
    let t = this.base; const b = this.blow;
    if (b && b.track === t) this._time(b, dt);
    this.t0 = t.t; let v = dt * t.speed * t.rate; const c = t.clip; this._marks(t, t.t, t.t + v); t.t += v;
    if (!t.loop && t.t >= c.dur) { const over = t.t - c.dur; t.t = c.dur; t.done = true; if (!t.hold && !t.ended) { t.ended = true; const n = t.then !== undefined ? t.then : this.rest || (this.lib.has('idle_a') ? 'idle_a' : null); if (n) { const next = Array.isArray(n) ? n[0] : n, rest = Array.isArray(n) && n.length > 1 ? n.slice(1) : undefined; this.carry = true; this.play(next, { fade: 0.42, then: rest, keep: true }); this.base.t = this.base.clip.loop ? over : 0; t = this.base; this.t0 = t.t; } } }
    for (let i = this.over.length - 1; i >= 0; i--) {
      const l = this.over[i], v2 = dt * l.speed; this._marks(l, l.t, l.t + v2); l.t += v2; if (!l.loop && l.t >= l.clip.dur - l.fadeOut * l.speed && !l.hold) l.over = true; if (!l.loop && l.t > l.clip.dur) { l.t = l.clip.dur; l.done = true; }
      l.w = clamp(l.w + (l.over ? -dt / Math.max(0.02, l.fadeOut) : dt / Math.max(0.02, l.fadeIn))); if (l.over && l.w <= 0) { l.done = true; this.over.splice(i, 1); }
    }
  }
  _marks(t, a, b) { if (!t.on || b <= a) return; const m = t.clip.marks, D = t.clip.dur; for (const n of t.names) { const x = m[n]; if ((x >= a && x < b) || (t.loop && b > D && x < b - D)) t.on(n, t); } }

  /** when the blow must land in b.time seconds: how fast the clip has to run now */
  _time(b, dt) {
    const t = b.track; if (b.hit) { t.rate = 1; b.time -= dt; b.phase = 'after'; return; } const left = Math.max(0.0001, b.time), strike = b.tm - b.hold, now = t.t; let r;
    if (now >= b.hold) { r = (b.tm - now) / left; b.phase = r > 0.45 ? 'strike' : 'hold'; if (r < 0.45) r = Math.min(r, 0.06); if (r > 2.6) r = 2.6; }      // (too early at the top: he waits up there, trembling; then the blow comes at its own speed)
    else { const wind = b.hold - now, free = left - strike; r = free > 0.02 ? wind / free : 2.6; b.phase = 'wind'; if (r < 0.5) r = 0.5; if (free <= 0) r = Math.max(r, (b.tm - now) / left); if (r > 2.6) r = 2.6; if (now + dt * r > b.hold && free > dt) r = Math.max(0, wind / dt); }
    if (now >= b.hold && left > strike * 1.02) r = Math.min(r, (now - b.hold) < 0.01 ? 0.05 : r);
    b.wait = b.phase === 'hold' ? b.wait + dt : 0; t.rate = r; b.time = left - dt; if (now + dt * r >= b.tm - 1e-4 || b.time <= 0) { if (b.time <= 0.0005 || now + dt * r >= b.tm - 1e-4) { b.hit = true; if (b.time <= 0.0005) t.rate = Math.max(r, (b.tm - now) / Math.max(dt, 1e-4)); if (b.onHit) b.onHit(b); } }
  }

  /** where he is in the world: the clip's own way, a path, a turn on the spot */
  _root(dt) {
    const t = this.base, k = this.fit[t.clip.rig].k, x0 = this.x, z0 = this.z, a0 = this.yaw; let W = this.way; t.stride = 1;
    if (W && W.clip === t.clip) {
      const left = W.len - W.s, a = W.speed * 2.4; let v = W.speed; if (W.stop) v = Math.min(v, Math.sqrt(2 * W.speed * 1.5 * Math.max(0, left - 0.2)) + 0.6); W.v += clamp(v - W.v, -a * 1.3 * dt, a * dt); W.s += W.v * dt; W.start += dt;
      // the step rate follows the speed only part of the way, the length of the steps does the rest
      const f = W.v / W.own, r = clamp(Math.pow(Math.max(0.02, f), 0.5), 0.72, 1.45); t.rate = r; t.stride = clamp(f / r, 0, 1.6); this._along(W, dt); this._leave();
      if (W.stop && W.s >= W.len - 0.25) { W.done = true; this.way = null; this._final(W); } else if (!W.stop && W.s >= W.len) { W.done = true; this.way = null; if (W.onDone) W.onDone(W); }
    } else if (t.root === 'go' && this.drive) {
      if (!t.blow && !this.blow) t.rate = 1; const c = t.clip;
      if (c.moves || c.speed) { const A = this.vec.subarray(0, 3), B = this.vec.subarray(3, 6); c.rootAt(this.t0, A); c.rootAt(t.t, B); if (c.loop && t.t > this.t0 && c.wrap(t.t) < c.wrap(this.t0)) { if (c.speed) B[1] += c.speed * c.dur; else B.set(A); } if (t.mirror) { A[0] = -A[0]; A[2] = -A[2]; B[0] = -B[0]; B[2] = -B[2]; }
        const dx = (B[0] - A[0]) * k, dz = (B[1] - A[1]) * k, c0 = Math.cos(-A[2]), s0 = Math.sin(-A[2]), lx = dx * c0 + dz * s0, lz = -dx * s0 + dz * c0, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); this.x += (lx * cy + lz * sy) * this.s; this.z += (-lx * sy + lz * cy) * this.s; this.yaw += B[2] - A[2]; }
    }
    if (this.turn) { const T = this.turn, d = wrapA(T.to - this.yaw), want = clamp(d * 4.5, -T.speed, T.speed); T.v += clamp(want - T.v, -14 * dt, 14 * dt); this.yaw += T.v * dt; if (Math.abs(d) < 0.012 && Math.abs(T.v) < 0.12) this.turn = null; }
    if (this.blow && this.blow.track === t) this._approach(this.blow, dt);
    if (dt > 0) { const e = 1 - Math.exp(-dt * 14); this.vx += ((this.x - x0) / dt - this.vx) * e; this.vz += ((this.z - z0) / dt - this.vz) * e; this.vyaw += (wrapA(this.yaw - a0) / dt - this.vyaw) * e; }
    this.y = typeof this.floor === 'function' ? this.floor(this.x, this.z) : this.floor || this.y; const r = this.h.root; r.position.set(this.x, this.y, this.z); r.rotation.y = this.yaw; this._seen();
  }
  _leave() {}
  _along(W, dt) {
    const p = W.path, s = Math.min(W.s, W.len), A = this.vec; p.at(s, A, 0); const ex = A[0], ez = A[1]; p.at(Math.min(W.len, s + 2.2 + W.v * 0.12), A, 3); let head = Math.atan2(A[3] - ex, A[4] - ez); if (Math.hypot(A[3] - ex, A[4] - ez) < 0.3) head = Math.atan2(A[2 + 3 - 3 + 2] * 0 + p.dx, p.dz);
    this.x = ex; this.z = ez; const d = wrapA(head - this.yaw); W.w = W.w || 0; const want = clamp(d * 7, -5, 5); W.w += clamp(want - W.w, -40 * dt, 40 * dt); this.yaw += W.w * dt;
  }
  _final(W) { const n = this.rest || (this.lib.has('idle_a') ? 'idle_a' : null); if (W.face !== null) this.turnTo(W.face); const T = this.turn; if (n) this.play(n, { fade: 0.5 }); this.turn = T; if (W.onDone) W.onDone(W); }

  /** a blow: during the wind-up he turns to the target and steps to where the blow will reach it */
  _approach(b, dt) {
    const T = b.target; if (!T) return; const t = b.track, k = clamp(t.t / Math.max(0.05, b.hold)), go = b.hit ? 0 : 1; if (!go) return;
    // the target in the frame he will have had without help
    const f = this.vec, R0 = f.subarray(12, 15), R1 = f.subarray(15, 18); void R0; void R1; this._contact(b); const cx = b.C[0], cz = b.C[2];
    const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), wx = (T.x - this.x) / this.s, wz = (T.z - this.z) / this.s, tx = wx * c + wz * s, tz = -wx * s + wz * c;
    const left = Math.max(dt, (b.hold - t.t) / Math.max(0.2, t.rate) * 0.9), g = t.t < b.hold ? clamp(dt / left * 2.2, 0, 1) : clamp(dt * 5); void k;
    if (b.aim) { const a = wrapA(Math.atan2(tx, tz) - Math.atan2(cx, cz)); this.yaw += clamp(a, -1.6, 1.6) * g; }
    const rt = Math.hypot(tx, tz), rc = Math.hypot(cx, cz), dr = clamp(rt - rc, -b.step, b.step); if (Math.abs(dr) > 0.05 && b.step > 0) { const done = Math.hypot(b.gx, b.gz), a = Math.atan2(T.x - this.x, T.z - this.z), m = dr * g * this.s; if (done < b.step * this.s || dr * (b.dirS || 0) < 0) { this.x += Math.sin(a) * m; this.z += Math.cos(a) * m; b.gx += Math.sin(a) * m; b.gz += Math.cos(a) * m; b.dirS = Math.sign(dr); } }
  }

  /** what is left of the previous movement dies away */
  _settle(dt) { const h = this.oh, y = 1.3862943611 / (h + 1e-5), e = Math.exp(-y * dt), X = this.ox, V = this.ov; for (let i = 0; i < X.length; i++) { const x = X[i], v = V[i]; if (x === 0 && v === 0) continue; const j = v + x * y; X[i] = e * (x + j * dt); V[i] = e * (v - j * y * dt); if (Math.abs(X[i]) < 1e-6 && Math.abs(V[i]) < 1e-5) X[i] = V[i] = 0; } }
  _apply(c) { const X = this.ox; for (let b = 0; b < NB; b++) { const j = b * 3; if (X[j] !== 0 || X[j + 1] !== 0 || X[j + 2] !== 0) pre(c.q, b * 4, X[j], X[j + 1], X[j + 2]); } for (let k = 0; k < 3; k++) c.p[k] += X[NB * 3 + k]; }
  _layers(o) {
    for (const l of this.over) { const w = smooth(l.w) * l.weight; if (w <= 0) continue; const A = this._sample(l, l.t, this.tmp), m = l.mask; for (let b = 0; b < NB; b++) { const k = w * m[b]; if (k > 0) qto(o.q, b * 4, A.q, b * 4, k); } if (m[HIPS] > 0) for (let i = 0; i < 3; i++) o.p[i] += (A.p[i] - o.p[i]) * w * m[HIPS]; }
  }
  /** a clip that goes somewhere while his root is pinned: the body goes, the root stays */
  _pinned(o) {
    const t = this.base; if (t.root === 'pin' && (t.clip.moves || t.clip.speed)) { const A = this.vec.subarray(0, 3); t.clip.rootAt(t.t, A); const k = this.fit[t.clip.rig].k, m = t.mirror ? -1 : 1; this.pin[0] = A[0] * k * m; this.pin[1] = t.clip.loop && t.clip.speed ? 0 : A[1] * k; this.pin[2] = A[2] * m; }
    else if (this.pin[0] || this.pin[1] || this.pin[2]) { const e = Math.exp(-this.dt * 6); for (let i = 0; i < 3; i++) this.pin[i] = Math.abs(this.pin[i]) < 1e-3 ? 0 : this.pin[i] * e; }
    const p = this.pin; if (!p[0] && !p[1] && !p[2]) return; const c = Math.cos(p[2]), s = Math.sin(p[2]), x = o.p[0], z = o.p[2]; o.p[0] = x * c + z * s + p[0]; o.p[2] = -x * s + z * c + p[1]; pre(o.q, 0, 0, p[2], 0);
  }

  // -------------------------------------------------------------------------------------------------------------- bones in his own frame
  _fk(o, from, to) {
    const P = this.P, Q = this.Q, off = this.off, q = o.q;
    for (let b = from; b < to; b++) { const a = PARENT[b]; if (a < 0) { P[0] = o.p[0]; P[1] = o.p[1]; P[2] = o.p[2]; Q[0] = q[0]; Q[1] = q[1]; Q[2] = q[2]; Q[3] = q[3]; } else { const i = b * 3, j = a * 3; rot(P, i, Q, a * 4, off[i], off[i + 1], off[i + 2]); P[i] += P[j]; P[i + 1] += P[j + 1]; P[i + 2] += P[j + 2]; qmul(Q, b * 4, Q, a * 4, q, b * 4); } }
  }
  _fkLegs(o) { this._fk(o, 13, 19); }

  /** where the clip wants the feet (in his frame, this body's size) */
  _feetWant(o) {
    const F = this.fit[this.base.clip.rig], v = this.vec, stride = this.base.stride ?? 1, wide = (this.off[HIP[0] * 3] - F.hx * F.k) * 0.8 + this.stance; const T = this.w8 || (this.w8 = new Float64Array(16));
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s], sg = SGN[s]; rot(v, 0, o.q, 0, sg * F.hx * F.k, this.off[HIP[0] * 3 + 1], 0); let x = o.p[0] + v[0], y = o.p[1] + v[1], z = o.p[2] + v[2]; const hx = x, hy = y, hz = z;
      qmul(T, 0, o.q, 0, o.q, HIP[s] * 4); rot(v, 0, T, 0, 0, -F.th * F.k, 0); x += v[0]; y += v[1]; z += v[2]; const kx = x, ky = y, kz = z; qmul(T, 4, T, 0, o.q, KNEE[s] * 4); rot(v, 0, T, 4, 0, -F.sh * F.k, 0); x += v[0]; y += v[1]; z += v[2]; qmul(f.q, 0, T, 4, o.q, ANK[s] * 4);
      // the knee: off the line from hip to ankle (a straight leg: the way the thigh faces)
      const ax = x - hx, ay = y - hy, az = z - hz, L = 1 / (Math.hypot(ax, ay, az) || 1), n0 = ax * L, n1 = ay * L, n2 = az * L, d = (kx - hx) * n0 + (ky - hy) * n1 + (kz - hz) * n2; let px = kx - hx - n0 * d, py = ky - hy - n1 * d, pz = kz - hz - n2 * d; const l = Math.hypot(px, py, pz), w = ss(0.12 * F.k, 0.7 * F.k, l); rot(v, 0, T, 0, 0, 0, 1); const d2 = v[0] * n0 + v[1] * n1 + v[2] * n2, qx = v[0] - n0 * d2, qy = v[1] - n1 * d2, qz = v[2] - n2 * d2, lq = Math.hypot(qx, qy, qz) || 1, li = l > 1e-6 ? w / l : 0; f.k[0] = px * li + qx / lq * (1.0001 - w); f.k[1] = py * li + qy / lq * (1.0001 - w); f.k[2] = pz * li + qz / lq * (1.0001 - w);
      f.a[0] = x + sg * wide; f.a[1] = y; f.a[2] = stride === 1 ? z : o.p[2] + (z - o.p[2]) * stride;
    }
  }

  /** feet: they stand where they came down; in the air they go where the clip (or the next step) wants them; legs follow */
  _feet(o, dt) {
    const v = this.vec, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), S = this.s, big = this.big, t = this.base, P = this.P, Q = this.Q;
    let drop = 0;
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s], q = f.q; rot(v, 0, q, 0, 0, 0, 1); const pit = Math.asin(clamp(-v[1], -1, 1)), psi = Math.abs(v[1]) < 0.985 ? Math.atan2(v[0], v[2]) : f.pr || 0; f.pr = psi; f.pit = pit;
      // the footprint this foot belongs to: where it would lie flat
      const pz = pit < 0 ? this.sole.hz : this.sole.bz; rot(v, 0, q, 0, 0, -this.ankleH, pz); const lx = f.a[0] + v[0] - Math.sin(psi) * pz, lz = f.a[2] + v[2] - Math.cos(psi) * pz;
      const wx = this.x + (lx * cy + lz * sy) * S, wz = this.z + (-lx * sy + lz * cy) * S, wa = psi + this.yaw;
      if (dt > 0) { const e = 1 - Math.exp(-dt * 18); if (this.moved2) { f.vx += ((wx - f.wx) / dt - f.vx) * e; f.vz += ((wz - f.wz) / dt - f.vz) * e; f.va += (wrapA(wa - f.wa) / dt - f.va) * e; } } f.wx = wx; f.wz = wz; f.wa = wa;
      f.want = this._stands(s) && t.clip.feet[0].length + t.clip.feet[1].length > 0;
    }
    this.moved2 = true;
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s], g = this.feet[1 - s];
      if (f.step) {      // a small step of his own, to where the foot belongs now
        f.t += dt; const u = clamp(f.t / f.T), e = smoother(u), ahead = (1 - u) * f.T * 0.6; const tx = f.wx + f.vx * ahead * 0.8, tz = f.wz + f.vz * ahead * 0.8, ta = f.wa + f.va * ahead * 0.8; const x = lerp(f.sx, tx, e), z = lerp(f.sz, tz, e), a = f.sa + wrapA(ta - f.sa) * e; f.dx = x - f.wx; f.dz = z - f.wz; f.da = wrapA(a - f.wa); f.lift = Math.sin(Math.PI * Math.min(1, u * 1.04)) * f.high; f.tw = Math.sin(Math.PI * u);
        if (u >= 1) { f.step = false; f.on = true; f.lx = f.wx + f.dx; f.lz = f.wz + f.dz; f.la = f.wa + f.da; f.lift = 0; f.tw = 0; } else if (!f.want && u > 0.5) { f.step = false; f.on = false; f.t = 0; f.T = Math.max(0.12, this._down(s)); f.sx = f.dx; f.sz = f.dz; f.sa = f.da; }
      } else if (f.want) {
        if (!f.on) { f.on = true; if (this.jump0 === undefined || this.jumped) { f.dx = f.dz = f.da = 0; } f.lx = f.wx + f.dx; f.lz = f.wz + f.dz; f.la = f.wa + f.da; f.lift = 0; }
        f.dx = f.lx - f.wx; f.dz = f.lz - f.wz; f.da = wrapA(f.la - f.wa); const e = Math.hypot(f.dx, f.dz) / S, ea = Math.abs(f.da), up = t.clip.untilUp(t.mirror ? 1 - s : s, t.t) / (t.rate * t.speed || 1), lim = (g.step ? 2.6 : 0.95) * big, soon = up >= 0 && up < 0.22;
        const bad = Math.max(e / lim, ea / (g.step ? 1.3 : 0.62)), other = Math.max(Math.hypot(g.dx, g.dz) / S / (0.95 * big), Math.abs(g.da) / 0.62);
        if (bad > 1 && !soon && (g.on || bad > 2.2) && (g.step ? bad > 1 : this.lastStep !== s || other < 0.9 || bad > other * 1.5)) { f.step = true; f.t = 0; f.T = clamp(0.2 + 0.03 * e / big + 0.06 * ea, 0.2, 0.4); f.high = clamp(0.35 + 0.16 * e / big, 0.35, 1.2) * big; f.sx = f.lx; f.sz = f.lz; f.sa = f.la; this.lastStep = s; }
      } else {
        if (f.on) { f.on = false; f.t = 0; f.T = Math.max(0.1, this._down(s)); f.sx = f.dx; f.sz = f.dz; f.sa = f.da; } f.t += dt; const u = 1 - smoother(f.t / f.T); f.dx = f.sx * u; f.dz = f.sz * u; f.da = f.sa * u; f.lift = 0;
      }
      // the ankle in his frame: turned about the footprint, then moved
      const c = Math.cos(f.da), d = Math.sin(f.da), ix = f.dx / S, iz = f.dz / S, mx = ix * cy - iz * sy, mz = ix * sy + iz * cy, lx = (f.wx - this.x) / S, lz = (f.wz - this.z) / S, fx = lx * cy - lz * sy, fz = lx * sy + lz * cy, ax = f.a[0] - fx, az = f.a[2] - fz; f.a[0] = fx + ax * c + az * d + mx; f.a[2] = fz - ax * d + az * c + mz; f.a[1] += f.lift; if (f.da) pre(f.q, 0, 0, f.da, 0); if (f.tw) post(f.q, 0, 0.32 * f.tw, 0, 0); if (f.da) { const x = f.k[0], z = f.k[2]; f.k[0] = x * c + z * d; f.k[2] = -x * d + z * c; }
      // never through the floor (a shoe without a toe joint rolls over its tip)
      let low = 1e9; const Z = this.sole, tz = this.toe[s] ? Z.bz : Z.tz; rot(v, 0, f.q, 0, 0, -this.ankleH, Z.hz); low = Math.min(low, v[1]); rot(v, 0, f.q, 0, 0, -this.ankleH, Z.bz); low = Math.min(low, v[1]); rot(v, 0, f.q, 0, 0, -this.ankleH * 0.9, tz); low = Math.min(low, v[1]); if (f.a[1] + low < 0 && !this.nofloor) f.a[1] = -low;
      if (f.on || f.step) { rot(v, 0, o.q, 0, this.off[HIP[s] * 3], this.off[HIP[s] * 3 + 1], 0); const hx = o.p[0] + v[0], hy = o.p[1] + v[1], hz = o.p[2] + v[2], L = (this.thigh + this.shin) * 0.988, dh = Math.hypot(f.a[0] - hx, f.a[2] - hz), dy = hy - f.a[1]; if (dy > 0) drop = Math.max(drop, Math.min(0.28 * L, dy - (dh < L ? Math.sqrt(L * L - dh * dh) : 0))); }
    }
    this.jump0 = 1; this.jumped = false; this.drop = Math.max(drop, this.drop * Math.exp(-dt * 9)); o.p[1] -= this.drop; this._fk(o, 0, 5);
    for (let s = 0; s < 2; s++) this._leg(o, s, this.feet[s]);
  }
  _down(s) { const t = this.base, d = t.clip.untilDown(t.mirror ? 1 - s : s, t.t); return d < 0 ? 0.35 : d / (t.rate * t.speed || 1); }
  _leg(o, s, f) {
    const v = this.vec, P = this.P, Q = this.Q, H = HIP[s], K = KNEE[s], A = ANK[s], a = this.thigh, b = this.shin, off = this.off; rot(v, 0, Q, 0, off[H * 3], off[H * 3 + 1], off[H * 3 + 2]); const hx = P[0] + v[0], hy = P[1] + v[1], hz = P[2] + v[2];
    let x = f.a[0] - hx, y = f.a[1] - hy, z = f.a[2] - hz; const d0 = Math.hypot(x, y, z) || 1e-6, d = clamp(soft(d0, a + b, 0.035), 0.33 * (a + b), a + b); x /= d0; y /= d0; z /= d0;
    let px = f.k[0], py = f.k[1], pz = f.k[2], e = px * x + py * y + pz * z; px -= x * e; py -= y * e; pz -= z * e; let l = Math.hypot(px, py, pz); if (l < 1e-4) { px = 0; py = 0; pz = 1; e = z; px -= x * e; py -= y * e; pz -= z * e; l = Math.hypot(px, py, pz) || 1; } px /= l; py /= l; pz /= l;
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = x * ca + px * sa, uy = y * ca + py * sa, uz = z * ca + pz * sa, bx = px * ca - x * sa, by = py * ca - y * sa, bz = pz * ca - z * sa;      // (u: down the thigh, b: the way the knee faces, square to it)
    qaxes(Q, H * 4, -ux, -uy, -uz, bx, by, bz); qimul(o.q, H * 4, Q, 0, Q, H * 4); const fx = x * d - ux * a, fy = y * d - uy * a, fz = z * d - uz * a, phi = Math.acos(clamp((fx * ux + fy * uy + fz * uz) / b, -1, 1)), k = K * 4; o.q[k] = Math.sin(phi / 2); o.q[k + 1] = 0; o.q[k + 2] = 0; o.q[k + 3] = Math.cos(phi / 2);
    qmul(Q, k, Q, H * 4, o.q, k); qimul(o.q, A * 4, Q, k, f.q, 0); Q[A * 4] = f.q[0]; Q[A * 4 + 1] = f.q[1]; Q[A * 4 + 2] = f.q[2]; Q[A * 4 + 3] = f.q[3];
    P[H * 3] = hx; P[H * 3 + 1] = hy; P[H * 3 + 2] = hz; P[K * 3] = hx + ux * a; P[K * 3 + 1] = hy + uy * a; P[K * 3 + 2] = hz + uz * a; P[A * 3] = hx + x * d; P[A * 3 + 1] = hy + y * d; P[A * 3 + 2] = hz + z * d;
  }

  // -------------------------------------------------------------------------------------------------------------- breath, small unrest, flinch, lean
  _life(o, dt) {
    const q = o.q, B = this.breath, big = this.big, L = this.life; B.ph += dt * B.rate; const u = B.ph - Math.floor(B.ph), b = (u < 0.4 ? smooth(u / 0.4) : 1 - smooth((u - 0.4) / 0.6)) * B.depth, pant = B.depth;      // (in: quicker, out: longer)
    pre(q, CHEST * 4, -0.02 * b, 0, 0); pre(q, SPINE * 4, 0.006 * b, 0, 0); pre(q, NECK * 4, 0.012 * b, 0, 0); pre(q, CLAV[0] * 4, 0, 0, 0.03 * b); pre(q, CLAV[1] * 4, 0, 0, -0.03 * b); void pant;
    this.nT += dt; const t = this.nT; if (L > 0) {
      const a = 0.013 * L; pre(q, SPINE * 4, noise(t * 0.33) * a, noise(t * 0.27 + 40) * a * 1.3, noise(t * 0.3 + 80) * a); pre(q, HEAD * 4, noise(t * 0.55 + 120) * a * 1.5, noise(t * 0.45 + 160) * a * 2, noise(t * 0.4 + 200) * a * 1.3);
      for (let s = 0; s < 2; s++) { pre(q, SH[s] * 4, noise(t * 0.4 + 240 + s * 40) * a * 1.4, 0, noise(t * 0.35 + 320 + s * 40) * a); post(q, HAND[s] * 4, noise(t * 0.7 + 400 + s * 40) * a * 2, 0, 0); }
      const b2 = this.blow; if (b2 && b2.phase === 'hold') { const w = Math.min(1, b2.wait * 5) * 0.012, T = this.time * 9; for (let s = 0; s < 2; s++) { pre(q, SH[s] * 4, noise(T + s * 30) * w, 0, noise(T + 60 + s * 30) * w); } pre(q, CHEST * 4, noise(T * 0.8 + 100) * w, 0, 0); }
    }
    // weight from side to side, and leaning (the hips go, the trunk stays over the feet)
    let lx = this.leanT[0], lz = this.leanT[1]; if (this.swayK) { lx += noise(t * 0.21 + 500) * 0.55 * this.swayK; lz += noise(t * 0.17 + 600) * 0.25 * this.swayK; } const X = follow(this.leanS, 0, lx, 0.16, dt), Z = follow(this.leanS, 2, lz, 0.16, dt);
    if (Math.abs(X) + Math.abs(Z) > 1e-4) { o.p[0] += X * 1.5 * big; o.p[2] += Z * 1.3 * big; o.p[1] -= (X * X + Z * Z) * 0.18 * big; pre(q, 0, Z * 0.1, 0, -X * 0.07); pre(q, SPINE * 4, Z * 0.1, 0, X * 0.03); pre(q, CHEST * 4, Z * 0.09, 0, -X * 0.06); pre(q, HEAD * 4, -Z * 0.12, 0, X * 0.1); }
    for (const f of this.fl) {      // up in a twentieth of a second, down in half a second
      if (!f[0]) continue; f[0] += dt; const T = f[0], a = f[1] * (T < 0.07 ? smooth(T / 0.07) : Math.exp(-(T - 0.07) / 0.24)) ; if (T > 1.6) { f[0] = 0; continue; } const x = f[2], z = f[3], r = f[4], late = f[1] * (T < 0.12 ? smooth(T / 0.12) : Math.exp(-(T - 0.12) / 0.34));
      o.p[0] += x * 0.55 * a * big; o.p[2] += z * 0.75 * a * big; o.p[1] -= 0.45 * late * big; pre(q, 0, z * 0.05 * a, 0, -x * 0.05 * a); pre(q, SPINE * 4, z * 0.16 * a + 0.05 * a, r * 0.2 * a, -x * 0.12 * a); pre(q, CHEST * 4, z * 0.1 * a + 0.1 * a, r * 0.24 * a, -x * 0.1 * a); pre(q, NECK * 4, 0.16 * a, 0, 0); pre(q, HEAD * 4, -0.12 * a, -r * 0.3 * a, r * 0.12 * a);
      for (let s = 0; s < 2; s++) { const g = SGN[s], k = 1 + r * g * 0.6; pre(q, CLAV[s] * 4, 0, 0, g * 0.3 * a); pre(q, SH[s] * 4, -0.42 * late * k, 0, g * 0.2 * late); post(q, EL[s] * 4, -0.62 * late * k, 0, 0); }
    }
  }

  // -------------------------------------------------------------------------------------------------------------- the blow finds its place
  _blowBody(o, dt) {
    const b = this.blow; this.reachW = 0; if (!b || !b.target || b.track !== this.base) return; const t = b.track.t, S = b.tm - b.hold, w = t <= b.tm ? smoother((t - (b.tm - Math.max(0.16, S * 0.9))) / Math.max(0.16, S * 0.9)) : 1 - smoother((t - b.tm) / 0.3); if (w <= 0) { if (t > b.tm + 0.4) this.blow = null; return; }
    // how far the striking point would miss, in his frame
    this._fk(o, 0, 13); const v = this.vec, P = this.P, Q = this.Q, c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), wx = (b.target.x - this.x) / this.s, wz = (b.target.z - this.z) / this.s, tx = wx * c + wz * s, tz = -wx * s + wz * c, ty = (b.target.y - this.y) / this.s;
    if (b.foot) { this.footGoal = { s: b.side, x: tx, y: ty, z: tz, w: w * b.reach }; return; }
    // the miss is measured at the mark (where the clip's blow lands), so the path of the blow keeps its shape
    if (t <= b.tm) { this._sample(b.track, b.tm, this.tmp2); this._fk(this.tmp2, 0, 13); const a = HAND[b.side], T = b.tip || this.palm; rot(v, 0, Q, a * 4, T[0], T[1], T[2]); const cx = P[a * 3] + v[0], cy = P[a * 3 + 1] + v[1], cz = P[a * 3 + 2] + v[2]; const n = clamp(dt * 30); if (!b.e0) { b.e[0] = tx - cx; b.e[1] = ty - cy; b.e[2] = tz - cz; b.e0 = true; } else { b.e[0] += (tx - cx - b.e[0]) * n; b.e[1] += (ty - cy - b.e[1]) * n; b.e[2] += (tz - cz - b.e[2]) * n; } }
    const lim = 6 * this.big, el = Math.hypot(b.e[0], b.e[1], b.e[2]), g = (el > lim ? lim / el : 1) * w * b.reach; let ex = b.e[0] * g, ey = b.e[1] * g, ez = b.e[2] * g;
    // hips first (knees give), then the bend of the back, the arm does the rest
    const hx = clamp(ex * 0.35, -1.3, 1.3), hz = clamp(ez * 0.35, -1.5, 1.5), hy = clamp(ey * 0.5, -2.6, 0.4); o.p[0] += hx; o.p[1] += hy; o.p[2] += hz; ex -= hx; ey -= hy; ez -= hz;
    const lev = 7 * this.big, bend = clamp((-ey * 0.55 + ez * 0.25) / lev, -0.35, 0.45), side = clamp(-ex * 0.4 / lev, -0.25, 0.25); pre(o.q, SPINE * 4, bend * 0.5, 0, side * 0.5); pre(o.q, CHEST * 4, bend * 0.6, 0, side * 0.6); pre(o.q, HEAD * 4, -bend * 0.5, 0, 0);
    this.reachW = g; this.reachS = b.side; this.rx1 = b.e[0] * g; this.ry1 = b.e[1] * g; this.rz1 = b.e[2] * g; this.hx1 = 1;
  }

  // -------------------------------------------------------------------------------------------------------------- eyes, then head, then body
  _gaze(o, dt) {
    const g = this.gz, S = g.s, v = this.vec, P = this.P, Q = this.Q; const rate = g.want > g.w ? 7 : 3.5; g.w += clamp(g.want - g.w, -dt * rate, dt * rate); this._fk(o, 0, 5);
    let ey = 0, ep = 0;
    if (g.w > 1e-3 && g.at) {
      // where the point is, seen from the eyes, in the frame of the chest; and where the face points by itself
      rot(v, 0, Q, HEAD * 4, 0, 1.9 * this.big, 0.8 * this.big); const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), wx = (g.at.x - this.x) / this.s, wz = (g.at.z - this.z) / this.s, dx = wx * c + wz * s - P[12] - v[0], dy = (g.at.y - this.y) / this.s - P[13] - v[1], dz = -wx * s + wz * c - P[14] - v[2]; irot(v, 3, Q, CHEST * 4, dx, dy, dz);
      rot(v, 6, Q, HEAD * 4, 0, 0, 1); irot(v, 9, Q, CHEST * 4, v[6], v[7], v[8]); const L = Math.hypot(v[3], v[4], v[5]) || 1; let ty = Math.atan2(v[3], v[5]), tp = -Math.asin(clamp(v[4] / L, -1, 1)); const by = Math.atan2(v[9], v[11]), bp = -Math.asin(clamp(v[10], -1, 1));
      if (Math.abs(ty) > 2.6) ty = Math.sign(g.last || ty) * Math.min(2.6, Math.abs(ty));      // (right behind him: he does not flip from one shoulder to the other)
      let dY = clamp(ty, -2.2, 2.2) - by, dP = clamp(tp, -0.95, 0.95) - bp; const jump = Math.abs(dY - g.last) + Math.abs(dP - g.lastP); if (jump > 0.42 && dt > 0) { if (this.time - (g.tb || -9) > 0.5) { g.blink = 1; g.tb = this.time; } } g.last += (dY - g.last) * clamp(dt * 9); g.lastP += (dP - g.lastP) * clamp(dt * 9);
      dY *= g.w; dP *= g.w; const big = ss(0.35, 1.1, Math.abs(dY)) * g.body;
      // the head goes most of the way, the neck and the chest help when it is far; each a little later than the one before
      const hy = clamp(dY * (0.84 - 0.3 * big), -1.25, 1.25), cy = clamp(dY * 0.42 * big, -0.5, 0.5), hp = clamp(dP * 0.8, -0.65, 0.75), cp = clamp(dP - hp, -0.2, 0.35) * 0.6 * g.body; follow(S, 0, hy, 0.075, dt); follow(S, 2, hp, 0.08, dt); follow(S, 4, cy, 0.16, dt); follow(S, 6, cp, 0.18, dt);
      ey = dY - S[0] - S[4]; ep = dP - S[2] - S[6];
    } else { follow(S, 0, 0, 0.12, dt); follow(S, 2, 0, 0.12, dt); follow(S, 4, 0, 0.18, dt); follow(S, 6, 0, 0.18, dt); }
    if (Math.abs(S[4]) + Math.abs(S[6]) > 1e-4) { pre(o.q, SPINE * 4, S[6] * 0.4, S[4] * 0.4, 0); pre(o.q, CHEST * 4, S[6] * 0.6, S[4] * 0.6, 0); }
    if (Math.abs(S[0]) + Math.abs(S[2]) > 1e-4) { pre(o.q, NECK * 4, S[2] * 0.4, S[0] * 0.42, 0); pre(o.q, HEAD * 4, S[2] * 0.6, S[0] * 0.58, -S[0] * 0.08); }
    g.ex = clamp(ey, -0.55, 0.55) * g.w; g.ey = clamp(-ep, -0.42, 0.42) * g.w;
  }

  // -------------------------------------------------------------------------------------------------------------- arms
  _arms(o, dt) {
    const P = this.P, Q = this.Q, v = this.vec, W = this.W || (this.W = new Float64Array(12)), E = this.E || (this.E = new Float64Array(6)), tmp = this.aq || (this.aq = new Float64Array(8));
    for (let s = 0; s < 2; s++) for (let c = 0; c < 3; c++) { W[s * 3 + c] = P[HAND[s] * 3 + c]; E[s * 3 + c] = P[EL[s] * 3 + c]; }
    if (this.odd) this._touch(o, W);
    for (let s = 0; s < 2; s++) { this._keepOut(W, s * 3, 0.62 * this.armR); this._keepOut(E, s * 3, 0.55 * this.armR); }
    let dirty = 0;
    if (this.reachW > 0) { const s = this.reachS, a = HAND[s] * 3; /* the part of the miss that the body has not made up */ const b = this.blow, T = b?.tip || this.palm; rot(v, 0, Q, HAND[s] * 4, T[0], T[1], T[2]); if (b) { this._sample(b.track, b.track.t, this.tmp2); void T; W[s * 3] += this.rx1 - (this.bx || 0); W[s * 3 + 1] += this.ry1 - (this.by || 0); W[s * 3 + 2] += this.rz1 - (this.bz || 0); } void a; dirty |= 1 << s; }
    for (let s = 0; s < 2; s++) {
      const g = this.goal[s]; g.w += clamp(g.want - g.w, -g.rate * dt * 0.8, g.rate * dt); if (g.w > 0 && g.at) {
        const w = smooth(g.w), c = Math.cos(-this.yaw), d = Math.sin(-this.yaw), wx = (g.at.x - this.x) / this.s, wz = (g.at.z - this.z) / this.s; let x = wx * c + wz * d, y = (g.at.y - this.y) / this.s, z = -wx * d + wz * c; const h = HAND[s] * 4; if (g.q) { tmp[0] = 0; tmp[1] = Math.sin(-this.yaw / 2); tmp[2] = 0; tmp[3] = Math.cos(-this.yaw / 2); v[12] = g.q.x; v[13] = g.q.y; v[14] = g.q.z; v[15] = g.q.w; qmul(tmp, 4, tmp, 0, v, 12); qto(Q, h, tmp, 4, w); }
        if (!g.wrist) { rot(v, 0, Q, h, this.palm[0], this.palm[1], this.palm[2]); x -= v[0]; y -= v[1]; z -= v[2]; } W[s * 3] += (x - W[s * 3]) * w; W[s * 3 + 1] += (y - W[s * 3 + 1]) * w; W[s * 3 + 2] += (z - W[s * 3 + 2]) * w; if (g.out) E[s * 3] += SGN[s] * g.out * w; dirty |= 1 << s;
      }
      if (this.level[s] > 0) this._level(s, this.level[s]);
    }
    const T = this.tool, order = T && T.m === 0 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? order : 1 - order; if (i === 1 && T && T.w > 0) { const m = HAND[T.m], w = smooth(T.w); if (T.q) { v[12] = T.q.x; v[13] = T.q.y; v[14] = T.q.z; v[15] = T.q.w; qmul(tmp, 0, Q, m * 4, v, 12); qto(Q, HAND[s] * 4, tmp, 0, w); } rot(v, 0, Q, m * 4, T.at[0], T.at[1], T.at[2]); rot(v, 3, Q, HAND[s] * 4, this.palm[0], this.palm[1], this.palm[2]); for (let c = 0; c < 3; c++) { const k = P[m * 3 + c] + v[c] - v[3 + c]; W[s * 3 + c] += (k - W[s * 3 + c]) * w; } }
      const a = HAND[s] * 3, far = Math.abs(W[s * 3] - P[a]) + Math.abs(W[s * 3 + 1] - P[a + 1]) + Math.abs(W[s * 3 + 2] - P[a + 2]) + 0.5 * (Math.abs(E[s * 3] - P[EL[s] * 3]) + Math.abs(E[s * 3 + 1] - P[EL[s] * 3 + 1]) + Math.abs(E[s * 3 + 2] - P[EL[s] * 3 + 2])); if (far > 0.01 || dirty & (1 << s) || this.level[s] > 0) this._arm(o, s, W, s * 3, E, s * 3);
    }
    if (T) { T.w += clamp(T.want - T.w, -T.rate * dt, T.rate * dt); if (T.want === 0 && T.w <= 0) this.tool = null; }
  }
  /** hands that touch each other or the head on the recorded body touch on this one too, however wide its shoulders are */
  _touch(o, W) {
    const F = this.fit[this.kind], C = F.c, k = F.k, q = o.q, v = this.vec, A = this.ca || (this.ca = new Float64Array(NB * 3)), B = this.cq || (this.cq = new Float64Array(NB * 4)); B[8] = B[9] = B[10] = 0; B[11] = 1; A[6] = A[7] = A[8] = 0;
    for (let b = 3; b < 13; b++) { const p = PARENT[b], i = b * 3, j = p * 3; rot(A, i, B, p * 4, C[i] * k, C[i + 1] * k, C[i + 2] * k); A[i] += A[j]; A[i + 1] += A[j + 1]; A[i + 2] += A[j + 2]; qmul(B, b * 4, B, p * 4, q, b * 4); }
    const L = HAND[0] * 3, R = HAND[1] * 3, hh = Math.hypot(A[L] - A[R], A[L + 1] - A[R + 1], A[L + 2] - A[R + 2]) / this.big; rot(v, 0, B, HEAD * 4, 0, 1.9 * this.big, 0.2 * this.big); const hx = A[12] + v[0], hy = A[13] + v[1], hz = A[14] + v[2];
    for (let s = 0; s < 2; s++) { const i = HAND[s] * 3; const hd = Math.hypot(A[i] - hx, A[i + 1] - hy, A[i + 2] - hz) / this.big, w = Math.max(1 - ss(1.4, 5, hh), 1 - ss(3, 5.5, hd)); if (w <= 0.001) continue; rot(v, 0, this.Q, CHEST * 4, A[i], A[i + 1], A[i + 2]); for (let c = 0; c < 3; c++) W[s * 3 + c] += (this.P[CHEST * 3 + c] + v[c] - W[s * 3 + c]) * w; }
  }
  /** a point (wrist, elbow) of radius r is kept out of the trunk */
  _keepOut(X, i, r) {
    const R = this.rings, n = R.length, P = this.P, Q = this.Q, v = this.vec; let bx = 0, by = 0, bz = 0, ax = 0, ay = 0, az = 0, t = 0, k = 0;
    for (k = 0; k < n - 1; k++) { const a = R[k], b = R[k + 1]; rot(v, 0, Q, a[0] * 4, 0, a[1], 0); ax = P[a[0] * 3] + v[0]; ay = P[a[0] * 3 + 1] + v[1]; az = P[a[0] * 3 + 2] + v[2]; rot(v, 0, Q, b[0] * 4, 0, b[1], 0); bx = P[b[0] * 3] + v[0] - ax; by = P[b[0] * 3 + 1] + v[1] - ay; bz = P[b[0] * 3 + 2] + v[2] - az; t = ((X[i] - ax) * bx + (X[i + 1] - ay) * by + (X[i + 2] - az) * bz) / (bx * bx + by * by + bz * bz); if (t < 1) break; } if (k > n - 2) k = n - 2;
    const al = Math.hypot(bx, by, bz), over = t < 0 ? -t * al : t > 1 ? (t - 1) * al : 0, fade = t < 0 ? 1 - ss(0.35, 0.6, over / this.thigh) : t > 1 ? 1 - ss(0.04, 0.3, over / this.thigh) : 1; if (fade <= 0) return; const u = clamp(t), a = R[k], b = R[k + 1], q = (u < 0.5 ? a : b)[0] * 4, cx = ax + bx * t, cy = ay + by * t, cz = az + bz * t;
    irot(v, 0, Q, q, X[i] - cx, X[i + 1] - cy, X[i + 2] - cz); const w = lerp(a[2], b[2], u) + r, d = (v[2] > 0 ? lerp(a[3], b[3], u) : lerp(a[4], b[4], u)) + r, rho = Math.hypot(v[0] / w, v[2] / d), r0 = 1.16; if (rho >= r0 || rho < 1e-3) return; const g = lerp(1, (1 + (r0 - 1) * Math.exp((rho - r0) / (r0 - 1))) / rho, fade); rot(v, 3, Q, q, v[0] * g, v[1], v[2] * g); X[i] = cx + v[3]; X[i + 1] = cy + v[4]; X[i + 2] = cz + v[5];
  }
  _level(s, w) { const Q = this.Q, h = HAND[s] * 4, v = this.vec; rot(v, 0, Q, h, 0, 0, 1); /* the palm looks up under a tray: turn it so that it does exactly */ const up = v[1] >= 0 ? 1 : -1, x = v[1] * 0 - v[2] * up, z = v[0] * up - 0, l = Math.hypot(x, z), a = Math.atan2(l, Math.abs(v[1])); if (l < 1e-5) return; pre(Q, h, x / l * a * w, 0, z / l * a * w); }
  /** two-bone arm: wrist to X, elbow near E, the hand keeps the turn it has in Q */
  _arm(o, s, X, i, E, j) {
    const P = this.P, Q = this.Q, v = this.vec, S = SH[s], L = EL[s], H = HAND[s], a = this.upper, b = this.fore, sx = P[S * 3], sy = P[S * 3 + 1], sz = P[S * 3 + 2]; let x = X[i] - sx, y = X[i + 1] - sy, z = X[i + 2] - sz; const d0 = Math.hypot(x, y, z) || 1e-6, d = clamp(soft(d0, a + b, 0.03), Math.abs(a - b) + 0.09 * a, a + b); x /= d0; y /= d0; z /= d0;
    let px = E[j] - sx, py = E[j + 1] - sy, pz = E[j + 2] - sz, e = px * x + py * y + pz * z; px -= x * e; py -= y * e; pz -= z * e; const l = Math.hypot(px, py, pz), w = ss(0.025 * a, 0.17 * a, l); rot(v, 0, Q, S * 4, 0, 0, -1); e = v[0] * x + v[1] * y + v[2] * z; let qx = v[0] - x * e, qy = v[1] - y * e, qz = v[2] - z * e; const lq = Math.hypot(qx, qy, qz) || 1, li = l > 1e-6 ? w / l : 0; px = px * li + qx / lq * (1.0001 - w); py = py * li + qy / lq * (1.0001 - w); pz = pz * li + qz / lq * (1.0001 - w); const lp = Math.hypot(px, py, pz) || 1; px /= lp; py /= lp; pz /= lp;
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = x * ca + px * sa, uy = y * ca + py * sa, uz = z * ca + pz * sa, bx = x * sa - px * ca, by = y * sa - py * ca, bz = z * sa - pz * ca;      // (u: down the upper arm, b: the way the elbow folds)
    qaxes(Q, S * 4, -ux, -uy, -uz, bx, by, bz); qimul(o.q, S * 4, Q, CLAV[s] * 4, Q, S * 4); const fx = x * d - ux * a, fy = y * d - uy * a, fz = z * d - uz * a, phi = Math.acos(clamp((fx * ux + fy * uy + fz * uz) / b, -1, 1));
    P[L * 3] = sx + ux * a; P[L * 3 + 1] = sy + uy * a; P[L * 3 + 2] = sz + uz * a; P[H * 3] = sx + x * d; P[H * 3 + 1] = sy + y * d; P[H * 3 + 2] = sz + z * d;
    // the hand's turn: 62% of the twist in the forearm, the bend in the wrist, all of it inside what a wrist can do
    const T = this.fq || (this.fq = new Float64Array(16)); T[0] = -Math.sin(phi / 2); T[1] = 0; T[2] = 0; T[3] = Math.cos(phi / 2); qmul(T, 4, Q, S * 4, T, 0); qimul(T, 8, T, 4, Q, H * 4); const mid = -SGN[s] * 1.35; let tw = 2 * Math.atan2(T[9], T[11]); while (tw < mid - Math.PI) tw += TAU; while (tw > mid + Math.PI) tw -= TAU; const tl = clamp(tw, mid - 1.75, mid + 1.75), t1 = tl * 0.62;
    T[12] = 0; T[13] = Math.sin(-tw / 2); T[14] = 0; T[15] = Math.cos(-tw / 2); qmul(T, 0, T, 8, T, 12); if (T[3] < 0) { T[0] = -T[0]; T[1] = -T[1]; T[2] = -T[2]; T[3] = -T[3]; } const sn = Math.hypot(T[0], T[1], T[2]), fa = sn < 1e-8 ? 2 : 2 * Math.atan2(sn, T[3]) / sn, wx = soften(T[0] * fa, -1.15, 1.25, 0.25), wz = soften(T[2] * fa, -0.6, 0.6, 0.25);
    const q = o.q, el = L * 4, ha = H * 4; q[el] = -Math.sin(phi / 2); q[el + 1] = 0; q[el + 2] = 0; q[el + 3] = Math.cos(phi / 2); post(q, el, 0, t1, 0); q[ha] = 0; q[ha + 1] = 0; q[ha + 2] = 0; q[ha + 3] = 1; post(q, ha, 0, -t1, 0); post(q, ha, wx, 0, wz); post(q, ha, 0, tl, 0); qmul(Q, el, Q, S * 4, q, el); qmul(Q, ha, Q, el, q, ha);
  }

  // -------------------------------------------------------------------------------------------------------------- onto the bones
  _write(o, dt) {
    const h = this.h, q = o.q, B = this.bones, rel = this.takeBy < 0; this._faceIn(dt); h.apply(dt);
    let w = 1; if (rel) { this.taken = Math.max(0, (this.taken || 1) + this.takeBy * dt); w = smooth(this.taken); if (this.taken <= 0) { this.own = false; this.takeBy = 1; this.fresh = true; this.base = null; return; } } else this.taken = 1;
    const hp = h.j.hips.position; if (w >= 1) hp.set(o.p[0], o.p[1], o.p[2]); else hp.set(lerp(hp.x, o.p[0], w), lerp(hp.y, o.p[1], w), lerp(hp.z, o.p[2], w));
    for (let b = 0; b < NB; b++) { const k = b * 4, r = B[b].quaternion; if (w >= 1) r.set(q[k], q[k + 1], q[k + 2], q[k + 3]); else { const s = r.x * q[k] + r.y * q[k + 1] + r.z * q[k + 2] + r.w * q[k + 3] < 0 ? -w : w, u = 1 - w; r.set(r.x * u + q[k] * s, r.y * u + q[k + 1] * s, r.z * u + q[k + 2] * s, r.w * u + q[k + 3] * s).normalize(); } }
    const H = this.half; for (let s = 0; s < 2; s++) { half(H.sh[s], B[SH[s]]); half(H.el[s], B[EL[s]]); half(H.hip[s], B[HIP[s]]); half(H.knee[s], B[KNEE[s]]); if (this.toe[s]) { const f = this.feet[s]; this.toe[s].rotation.x = f.on || f.step ? -clamp(f.pit, 0, 0.9) : -clamp(f.pit, 0, 0.9) * 0.35; } }
    this._cloth(o, dt); this._fingers(dt);
  }
  /** apron, belly, hair go on moving when the body stops */
  _cloth(o, dt) {
    const B = this.h.B, v = this.vec, q = o.q, A = this.apron, V = this.lastV; for (let s = 0; s < 2; s++) { rot(v, 0, q, HIP[s] * 4, 0, -1, 0); const p = Math.atan2(v[2], -v[1]), ap = s ? B.apronR : B.apronL; if (ap) ap.rotation.x = -clamp(spring(A, s * 2, Math.max(0, p) * 0.62 + Math.min(0, p) * 0.12, 60, 7, dt), -0.3, 1.5); }
    if (dt > 0) { const vy = (o.p[1] - V[0]) / dt, acc = clamp((vy - V[1]) / dt, -600, 600); V[0] = o.p[1]; V[1] = V[2] === 1 ? vy : 0; V[2] = 1; this.belly[1] -= acc * dt * 0.05; } if (B.belly) { spring(this.belly, 0, 0, 90, 6.5, dt); const r = B.belly.userData.restPos; if (r) B.belly.position.set(r.x, r.y + clamp(this.belly[0], -0.45, 0.45) * this.big, r.z); }
    if (this.hairB && dt > 0) { rot(v, 0, this.Q, HEAD * 4, 0, 0, 1); const y = Math.atan2(v[0], v[2]), p = Math.asin(clamp(v[1], -1, 1)), k = this.hair; const vy = wrapA(y - V[3]) / dt, vp = (p - V[4]) / dt; V[3] = y; V[4] = p; spring(k, 0, clamp(-vy * 0.05, -0.5, 0.5), 110, 8, dt); spring(k, 2, clamp(vp * 0.05, -0.4, 0.4), 110, 8, dt); this.hairB.rotation.set(k[2], k[0], 0); }
  }
  /** fingers follow the clip's hand shapes, a held thing, or what was asked for */
  _fingers(dt) {
    const F = this.fingers; if (!F) return; const g = this.base.clip.grip, held = this.h.gripHold; for (let s = 0; s < 2; s++) {
      const S = s ? 'R' : 'L', now = this.gripNow[s], own = this.hands[S]; let a = 0, b = 0, u = 0; if (own) a = b = SHAPE[own] ?? 0; else if (held && held[s ? 'gripR' : 'gripL']) a = b = SHAPE.grip; else { let K = null, t = 0; const l = this._gripLayer(s); if (l) { K = l.clip.grip?.[l.mirror ? (s ? 'L' : 'R') : S]; t = l.clip.wrap(l.t); } if (!K && g) { K = g[this.base.mirror ? (s ? 'L' : 'R') : S]; t = this.base.clip.wrap(this.base.t); } if (K) { let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; a = b = SHAPE[K[i][1]] ?? 0; } } void b; void u;
      const T = SH_A[a], r = 1 - Math.exp(-dt * 16); for (let c = 0; c < 7; c++) now[c] += (T[c] - now[c]) * r; const f = F[s], x = this.thumbX[s]; if (f.f1) f.f1.rotation.x = -now[0]; if (f.f2) f.f2.rotation.x = -now[1]; if (f.thumb) f.thumb.rotation.set(-now[2], 0, x * now[3]); if (f.thumb2) f.thumb2.rotation.x = -now[4]; if (f.i1) f.i1.rotation.x = -now[5]; if (f.i2) f.i2.rotation.x = -now[6];
    }
  }
  _gripLayer(s) { for (let i = this.over.length - 1; i >= 0; i--) { const l = this.over[i]; if (l.w > 0.4 && l.mask[HAND[s]] > 0.5) return l; } return null; }
  /** the face: what the clip says (mouth, brow, eyes wide), over it what the game says (mover.face), blinks and small darts of the eyes */
  _faceIn(dt) {
    const h = this.h, p = h.pose, g = this.gz; if (!this.faceRig) return; const N = this.faceNow, F = this.face; let c = this.base, m = 0, b = 0, e = 1; for (const l of this.over) if (l.clip.face && l.w > 0.4) c = l; const K = c.clip.face; if (K) { const t = c.clip.wrap(c.t); m = keyed(K.mouth, t, 0); b = keyed(K.brow, t, 0); e = keyed(K.eye, t, 1); }
    for (const f of this.fl) if (f[0]) { const a = f[1] * Math.exp(-f[0] / 0.7); e = Math.max(e, 1 + 0.55 * a); m = Math.max(m, 0.4 * a); b = Math.min(b, -0.6 * a); }
    if (F.mouth !== null) m = F.mouth; if (F.brow !== null) b = F.brow; if (F.eye !== null) e = F.eye; const r = 1 - Math.exp(-dt * 26); N[0] += (m - N[0]) * r; N[1] += (b - N[1]) * r; N[2] += (e - (N[2] || 1)) * r + (N[2] ? 0 : 1); p.mouth = N[0]; p.brow = N[1]; p.eye = N[2];
    p.lookX = g.ex / 0.6; p.lookY = g.ey / 0.5; this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.4 + this.rand() * 4.2; g.blink = N[2] > 1.25 ? 0 : 1; } if (g.blink > 0 && h.blink !== undefined) { h.blink = Math.max(h.blink, 1); g.blink = 0; } if (h.blinkT !== undefined) h.blinkT = 1e6;
    this.dartT -= dt; if (this.dartT < 0) { this.dartT = 0.35 + this.rand() * 1.3; if (h.dartTo) h.dartTo.set((this.rand() - 0.5) * 0.13, (this.rand() - 0.5) * 0.08); } if (h.dartT !== undefined) h.dartT = 1e6;
  }
}

function half(b, j) { if (b) { const r = b.userData.rest; if (r) b.quaternion.copy(r).slerp(j.quaternion, 0.5); } }
function keyed(K, t, or) { if (!K || !K.length) return or; let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; if (!b || t <= a[0]) return a[1]; return a[1] + (b[1] - a[1]) * smooth((t - a[0]) / (b[0] - a[0])); }
/** left becomes right, in place */
const PAIR = [0, 1, 2, 3, 4, 9, 10, 11, 12, 5, 6, 7, 8, 16, 17, 18, 13, 14, 15];
function flip(o) { const q = o.q; o.p[0] = -o.p[0]; o.root[0] = -o.root[0]; o.root[2] = -o.root[2]; for (let b = 0; b < NB; b++) { const k = PAIR[b]; if (k < b) continue; const i = b * 4, j = k * 4; if (i === j) { q[i + 1] = -q[i + 1]; q[i + 2] = -q[i + 2]; continue; } const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; q[i] = q[j]; q[i + 1] = -q[j + 1]; q[i + 2] = -q[j + 2]; q[i + 3] = q[j + 3]; q[j] = x; q[j + 1] = -y; q[j + 2] = -z; q[j + 3] = w; } }

/** points to walk through, the corners rounded; at(s, out, i) writes x, z */
function smoothPath(x, z, points, round) {
  const p = [[x, z], ...points.map((q) => (Array.isArray(q) ? q : [q.x, q.z]))], r = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(round, l0 * 0.45, l1 * 0.45); if (d < 0.05) { r.push(b); continue; } const s = [b[0] + (a[0] - b[0]) * d / l0, b[1] + (a[1] - b[1]) * d / l0], e = [b[0] + (c[0] - b[0]) * d / l1, b[1] + (c[1] - b[1]) * d / l1]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; r.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } } if (p.length > 1) r.push(p[p.length - 1]);
  const L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); let k = 0; const o = { len: L[L.length - 1], dx: 0, dz: 1, at(s, out, i) { while (k > 0 && s < L[k]) k--; while (k < L.length - 2 && s > L[k + 1]) k++; const a = r[k], b = r[k + 1] || a, d = (L[k + 1] ?? L[k]) - L[k], t = d > 1e-6 ? clamp((s - L[k]) / d) : 0; out[i] = a[0] + (b[0] - a[0]) * t; out[i + 1] = a[1] + (b[1] - a[1]) * t; if (d > 1e-6) { o.dx = (b[0] - a[0]) / d; o.dz = (b[1] - a[1]) / d; } } }; return o;
}
