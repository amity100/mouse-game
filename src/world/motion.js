// HOW PEOPLE MOVE. A Mover takes a Human (human.js) over and plays recorded human motion on it (public/motion.pack, made by tools/motion):
// one body clip at a time, new ones taking over by letting the difference run out (nothing ever pops), gestures layered on top; feet
// that stand on the floor and step when they have to; blows that land on a place at a moment; eyes, head and body that look at things;
// breath, flinches, hands that hold tools. No randomness that is not seeded, no garbage per frame. See tools/motion/README.md.
//
//   const lib = await MotionLibrary.load('motion.pack');
//   const m = new Mover(human, lib, { seed: 7, rest: 'idle_a' });          // rest: what he does when nothing else is asked of him
//   m.place(x, z, heading);  m.play('idle_a');
//   every frame:  m.update(dt)                                             // INSTEAD of human.apply(dt)
//   m.play('laugh_a', { fade: 0.4, speed: 1, at: 0, mirror: false, then: 'idle_a' });
//   m.play('wave_a', { mask: 'arms', weight: 1 });                         // over whatever the body is doing
//   m.play('notice', { marker: 'peak', by: 0.6 });                         // the mark falls in 0.6 s (keep correcting handle.by); m.timeTo('peak')
//   m.play('startle_back')                                                 // a family (startle_back_a, _b, _c): each person has his own version
//   m.walkTo(x, z, { style: 'walk_a', speed: 17, face: 1.2 });             // or { time: 2.4 }: he is there in 2.4 s (keep correcting handle.time)
//   m.walkAlong([[x, z], ...], { speed });  m.stop();  m.turnTo(heading);
//   const blow = m.hit('smash_a', { target: vec3, time: 0.8, side: 'R', tool: { tip: [0, -8, 0] } });  blow.time = 0.55 (each frame)
//   m.lookAt(vec3 | null, 1);  m.flinch(vec3, 1);  m.lean(x, z);  m.sway(k);  m.handTo('L', target);  m.bothHands('R', [0, -5, 0]);
//   m.crowd = true  (or m.distance(d) every frame)                         // far away: 16 poses a second, blended, feet as recorded
//   m.release(0.3);                                                        // gives the bones back to human.apply
import * as THREE from 'three';
import { MotionLibrary, Pose, BONES, NB, PARENT, CANON } from './motionlib.js';
import { curl } from './human.js';
import { noise1 } from '../engine/util.js';
export { MotionLibrary };

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), smoother = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10)), ss = (a, b, x) => smooth((x - a) / (b - a));
const wrapA = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, HIPS = 0;
const CLAV = [5, 9], SH = [6, 10], EL = [7, 11], HAND = [8, 12], HIP = [13, 16], KNEE = [14, 17], ANK = [15, 18], SGN = [1, -1], SIDES = ['L', 'R'];
const PLANTED = 0, SWING = 1, STEP = 2;      // what a foot is doing: it stands; the clip carries it through the air; it takes a step of its own to where it belongs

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
const soft = (d, L, zone) => { const m = L * 0.9988, d0 = L * (1 - zone); return d <= d0 ? d : m - (m - d0) * Math.exp(-(d - d0) / (m - d0)); };
const soften = (x, a, b, k) => (x > b - k ? b - k * Math.exp(-(x - b + k) / k) : x < a + k ? a + k * Math.exp((x - a - k) / k) : x);

// ------------------------------------------------------------------------------------------------ seeded noise
const hash = (n) => { let h = Math.imul(Math.round(n * 8), 374761393) ^ 668265263; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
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
const LEGS = new Float32Array(NB), NEAR = new Float32Array(NB); for (let b = 0; b < NB; b++) { NEAR[b] = b === 0 ? 1.5 : b < 5 ? 1 : b < 13 ? (b === 5 || b === 9 ? 0.5 : b === 8 || b === 12 ? 0.4 : 1) : b === 15 || b === 18 ? 0.3 : 0.8; if (b >= 13 && b !== 15 && b !== 18) LEGS[b] = 1; }
/** the mark a clip is made for */
const mainMark = (c) => { for (const n of ['hit', 'release', 'grab', 'land', 'peak']) if (c.marks[n] !== undefined) return n; return Object.keys(c.marks)[0] || 'hit'; };
/** shapes a hand can take: how far each part is curled, radians: [knuckles, middle joints, thumb in, thumb out to the side, thumb tip, index knuckle, index middle], and how far the fingers are spread (0..1) */
export const HANDS = {
  relax: [0.34, 0.5, 0.32, 0.48, 0.3, 0.2, 0.36, 0.3], open: [-0.12, 0.05, 0.04, 0.95, 0.03, -0.14, 0.04, 1], flat: [0.05, 0.08, 0.12, 0.5, 0.08, 0.03, 0.07, 0.55], fist: [1.42, 1.75, 0.85, 0.12, 0.9, 1.4, 1.75, 0],
  grip: [1.2, 1.45, 0.68, 0.25, 0.75, 1.12, 1.35, 0.05], cup: [0.72, 0.95, 0.62, 0.5, 0.35, 0.62, 0.85, 0.2], pinch: [0.42, 0.62, 0.72, 0.35, 0.5, 0.85, 0.75, 0.3], point: [1.3, 1.6, 0.62, 0.2, 0.75, 0.0, 0.06, 0.1], claw: [0.24, 0.95, 0.15, 0.85, 0.5, 0.14, 0.9, 1], spoon: [0.95, 1.2, 0.75, 0.22, 0.6, 0.78, 0.95, 0.1],
  stem: [0.95, 1.2, 0.61, 0.26, 0.64, 0.72, 0.92, 0], tray: [0.1, 0.3, 0.1, 0.75, 0.12, 0.06, 0.28, 0.9],
};
/** how somebody carries a thing while he walks: the wrist from the shoulder (out, up, ahead), the elbow from the shoulder (out, up, ahead), the way the fingers point (from straight ahead outwards), for a glass how far the fingers dip */
const CARRY = { tray: [1.9, -2.3, 3.5, 1.3, -4.7, -0.7, 0.3], glass: [0.5, -4.2, 4.5, 1.1, -4.8, -0.9, -0.35, 0.1] };
const SHAPES = Object.keys(HANDS), SHAPE = Object.fromEntries(SHAPES.map((k, i) => [k, i])), SH_A = SHAPES.map((k) => HANDS[k]);

// ------------------------------------------------------------------------------------------------ measuring a body
const STIR = new Float32Array(8), girths = new WeakMap();
/** how thick the trunk is at a few heights (half width, front, back), from the sculpted body itself: arms stay out of it */
function girthOf(h, off) {
  const mesh = h.meshes?.hi?.[0], g = mesh?.geometry; if (!g || !g.attributes?.position || !g.attributes.skinIndex) return null; let r = girths.get(g); if (r) return r;
  const P = g.attributes.position, I = g.attributes.skinIndex, Wt = g.attributes.skinWeight, bones = mesh.skeleton.bones, trunk = bones.map((b) => /^(hips|spine|chest|belly|hipH[LR])$/.test(b.name)), y0 = off[1];
  const lv = [[HIPS, -0.04 * y0], [SPINE, 0.05 * y0], [CHEST, 0.075 * y0], [CHEST, 0.21 * y0]], at = [y0, y0 + off[4], y0 + off[4] + off[7], y0 + off[4] + off[7]]; r = [];
  const band = 0.075 * y0, W = lv.map(() => [0, 0, 0]), hist = lv.map(() => [[], [], []]);
  const p = P.array, ia = I.array, wa = Wt.array, ws = Wt.normalized ? 1 / 255 : 1, lo = Math.min(...lv.map((l, k) => at[k] + l[1])) - band, hi = Math.max(...lv.map((l, k) => at[k] + l[1])) + band;
  for (let i = 0; i < P.count; i++) {
    const y = p[i * 3 + 1]; if (y < lo || y > hi) continue; let w = 0; for (let c = i * 4; c < i * 4 + 4; c++) if (trunk[ia[c]]) w += wa[c] * ws; if (w < 0.6) continue;
    for (let k = 0; k < lv.length; k++) if (Math.abs(y - (at[k] + lv[k][1])) < band) { hist[k][0].push(Math.abs(p[i * 3])); const z = p[i * 3 + 2]; if (z > 0) hist[k][1].push(z); else hist[k][2].push(-z); }
  }
  for (let k = 0; k < lv.length; k++) for (let c = 0; c < 3; c++) { const a = hist[k][c].sort((x, y) => x - y); W[k][c] = a.length > 8 ? a[Math.floor(a.length * 0.985)] : [0.25, 0.2, 0.2][c] * y0; } W[0][0] = Math.max(W[0][0], W[1][0] * 0.96);
  r = lv.map(([b, y], k) => [b, y, W[k][0], W[k][1], W[k][2]]); girths.set(g, r); return r;
}

const _v = new THREE.Vector3();
/** the body's own lengths: where every bone sits in the one before it */
function offsets(h) { const off = new Float64Array(NB * 3), B = h.B; BONES.forEach((n, i) => { const p = i === 0 ? _v.set(0, h.HIP, 0) : B[n].userData.restPos || B[n].position; off[i * 3] = p.x; off[i * 3 + 1] = p.y; off[i * 3 + 2] = p.z; }); return off; }
/** measures him before he is needed (src/engine/warm.js) */
export const measure = (h) => { girthOf(h, offsets(h)); };
let SEEDS = 1; const missing = new Set();

export class Mover {
  /**
   * o: seed (a number per person: noise, blinks, tempo, which moment of a loop he begins with), rest (the clip he falls back to), floor (f(x, z) -> height; default: where human.root stands),
   *    stance (each foot this much further out), drive (false: the caller moves human.root himself, the Mover only keeps the feet standing)
   */
  constructor(human, library, o = {}) {
    this.h = human; this.lib = library; this.seed = o.seed ?? SEEDS++; this.rand = rng(this.seed + 17); this.rest = o.rest || null; this.floor = o.floor || null; this.stance = o.stance ?? 0; this.drive = o.drive !== false;
    this._measure(); const f64 = (n) => new Float64Array(n), sd = this.seed;
    this.time = 0; this.dt = 1 / 60; this.tempo = 0.94 + 0.12 * hash(sd * 3 + 1);
    // poses: cur = the clip and what is left of the movement before it (prev: a frame ago), o = what is being built on top of it now, tA / tB = scratch
    this.cur = new Pose(); this.prev = new Pose(); this.o = new Pose(); this.tA = new Pose(); this.tB = new Pose(); this.P = f64(NB * 3); this.Q = f64(NB * 4);      // (P, Q: the bones in his own frame)
    this.ox = f64(NB * 3 + 3); this.ov = f64(NB * 3 + 3); this.oh = 0.1; this.unrest = 0; this.v = f64(24); this.rA = f64(3); this.rB = f64(3); this.w8 = f64(16); this.fq = f64(16); this.aq = f64(8); this.W = f64(6); this.E = f64(6); this.ca = f64(NB * 3); this.cq = f64(NB * 4);
    // the person in the world, how he is moving, what is left of the way he was going, how hard he is being pushed
    this.x = 0; this.z = 0; this.yaw = 0; this.y = 0; this.vx = 0; this.vz = 0; this.va = 0; this.gx = 0; this.gz = 0; this.ga = 0; this.gk = 6; this.took = false; this.lead = 0; this.leadS = f64(4); this.pin = f64(3);
    this.base = null; this.over = []; this.own = false; this.taken = 0; this.takeBy = 0; this.cut = true; this.t0 = 0;
    this.sink = 0;      // (how much of him gives way when he lies with all his weight on the floor)
    this.feet = [0, 1].map(() => ({ mode: -1, want: false, a: f64(3), q: f64(4), k: f64(3), by: null, air: false, fx: 0, fz: 0, ox: 0, oz: 0, pz: 0, psi: 0, pit: 0, low: 0, wh: 0, wx: 0, wz: 0, wa: 0, vx: 0, vz: 0, va: 0, lx: 0, lz: 0, la: 0, sx: 0, sz: 0, sa: 0, sh: 0, t: 0, T: 0.2, high: 0.5, far: 0, h: 0, ho: 0, bad: 0, tw: 0, up0: 0, px: 0, py: 0, pa: 0, extra: 0, x: 0, z: 0, ang: 0, up: 9, down: 0, fl: 0 })); this.drop = 0; this.lastStep = -1; this.landed = -9; this.sh = f64(4);
    this.gaze = { at: null, now: null, w: 0, want: 0, body: 1, eyes: 1, s: f64(8), last: 0, lastP: 0, ex: 0, ey: 0, blink: 0, tb: -9 };
    this.fl = [f64(5), f64(5)]; this.fln = 0; this.leanS = f64(4); this.leanT = [0, 0]; this.swayK = 0; this.breath = { rate: 0.24 + 0.07 * hash(sd * 3 + 2), depth: 1, ph: hash(sd) }; this.life = 1; this.nT = hash(sd * 3 + 3) * 500;
    this.blinkT = 0.6 + this.rand() * 3; this.dartT = this.rand(); this.face = { mouth: null, brow: null, eye: null }; this.faceNow = f64(3); this.faceNow[2] = 1;
    this.gripNow = [f64(8), f64(8)]; this.hands = { L: null, R: null }; for (let s = 0; s < 2; s++) this.gripNow[s].set(SH_A[0]);
    this.goal = [0, 1].map(() => ({ at: null, w: 0, want: 0, rate: 8, q: null, out: 0, pole: null, elbow: null, wrist: false })); this.tool = null; this.level = [0, 0]; this.apron = f64(4); this.belly = f64(2); this.hair = f64(4); this.lastV = f64(6); this.hasV = false;
    this.blow = null; this.strike = 0; this.strikeS = 1; this.wp = f64(3); this.wp2 = f64(3); this.sq2 = f64(4); this.tipT = f64(3); this.want = f64(4); this.kick = f64(3); this.kickS = -1; this.kickW = 0; this.kickT = null; this.sq = f64(4); this.way = null; this.turn = null; this.seat = f64(2); this.seatT = null; this.led = null; this.ledV = f64(1); this.reaching = null; this.queue = []; this.free = false; this.placed = false; this.moved = false; this.acc = 0;
    this.carry = null; this.crowd = false; this.ck = { on: false, t: 0, A: new Float32Array(NB * 4 + 6), B: new Float32Array(NB * 4 + 6) };
    const r = human.root; this.x = r.position.x; this.y = r.position.y; this.z = r.position.z; this.yaw = r.rotation.y; this._seen();
  }

  // -------------------------------------------------------------------------------------------------------------- the body
  _measure() {
    const h = this.h, B = h.B, off = (this.off = offsets(h)); this.bones = BONES.map((n) => B[n]);
    const len = (i) => Math.hypot(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]); this.thigh = len(KNEE[0]); this.shin = len(ANK[0]); this.upper = len(EL[0]); this.fore = len(HAND[0]); this.leg = this.thigh + this.shin;
    this.s = h.root.scale.x; this.ankleH = off[1] + off[HIP[0] * 3 + 1] - this.leg; if (!(this.ankleH > 0.1 && this.ankleH < 2.5)) this.ankleH = 0.066 * this.leg;
    // how the skeletons of the clips fit this body: k = its legs against theirs
    this.kind = this.leg < 6 ? 'baby' : 'adult'; this.fit = {}; for (const r of ['adult', 'baby']) { const c = CANON[r], th = -c[KNEE[0] * 3 + 1], sh = -c[ANK[0] * 3 + 1]; this.fit[r] = { c, k: this.leg / (th + sh), th, sh, hx: c[HIP[0] * 3], hy: -c[HIP[0] * 3 + 1], ank: c[1] + c[HIP[0] * 3 + 1] - th - sh }; }
    const k = this.fit[this.kind].k, u = this.kind === 'baby' ? 0.45 : 1; this.big = k * u; this.sole = { hz: -1.3 * this.big, bz: 1.75 * this.big, tz: 2.9 * this.big }; this.handS = B.handR.scale.x; this.palm = [0, -1.6 * this.handS, 0.42 * this.handS]; this.lift = 0;
    this.rings = girthOf(h, off) || [[HIPS, -0.4, 3, 2.4, 2.7], [SPINE, 0.6, 3.05, 2.55, 2.5], [CHEST, 0.9, 3.15, 2.5, 2.3], [CHEST, 2.6, 3, 2.1, 2.2]].map((r) => [r[0], ...r.slice(1).map((x) => x * this.big)]);
    this.armR = 0.96 * this.big * (this.kind === 'baby' ? 1.1 : 1); this.toe = [B.toeL || null, B.toeR || null]; this.hairB = B.hairB || null; this.fore2 = !!B.foAL; this.half = { sh: [B.shHL, B.shHR], el: [B.elHL, B.elHR], hip: [B.hipHL, B.hipHR], knee: [B.kneeHL, B.kneeHR] };
    // a body whose shoulders or trunk are built differently from the clips' skeleton: hands that touch each other or the face need help (_touch)
    const C = this.fit[this.kind].c; let d = 0; for (const i of [CLAV[0], SH[0], EL[0], HAND[0], NECK, CHEST]) d += Math.hypot(off[i * 3] - C[i * 3] * k, off[i * 3 + 1] - C[i * 3 + 1] * k, off[i * 3 + 2] - C[i * 3 + 2] * k); this.odd = d > 0.25 * this.big;
    this.fingers = h.fingers || null; this.faceRig = !!(B.jaw && h.eyes);
  }
  _seen() { const r = this.h.root; this.rx = r.position.x; this.rz = r.position.z; this.ry = r.position.y; this.ra = r.rotation.y; }

  /** puts him somewhere at once, no steps (a cut) */
  place(x, z, heading = this.yaw, y = null) { this.x = x; this.z = z; this.yaw = heading; if (y !== null) this.y = y; const r = this.h.root; r.position.set(x, this.y, z); r.rotation.y = heading; this._seen(); this.placed = true; this.cut = true; this.pin.fill(0); this.gx = this.gz = this.ga = this.vx = this.vz = this.va = 0; this.way = this.turn = null; return this; }

  // -------------------------------------------------------------------------------------------------------------- playing clips
  /**
   * o: fade (s; 0 = a cut), speed, at (second to begin with; 'match': where the legs are most like now; default: the beginning, loops begin somewhere of his own), mirror, loop (other than the
   *    clip's own), weight, mask ('upper' | 'lower' | 'arms' | 'armL' | 'armR' | 'head' | 'trunk': plays over the body clip), then (what comes after it: a name, 'name@second', or a list; default this.rest),
   *    root ('go': he goes where the recording went; 'pin': he stays on the spot), travel (0..1: only so much of the way it went: there is a wall behind him), hold (true: stays in the last pose), on(mark, handle) (called as marks go by), key (layers: replaces the one with the same key)
   * Returns the handle { clip, t, speed, weight, done, passed(mark), left(mark) in seconds, stop(fade) }
   */
  play(name, o = {}) {
    const t = this._track(this._clip(name), o); if (o.mask && o.mask !== 'full') return this._layer(t, o);
    if (!o.keep) { this.way = this.turn = null; } if (!o.blow) this.blow = null; this._switch(t, o.fade ?? 0.3); return t;
  }
  /** a clip by its name, or by the name of its family: then this person has his own one of it (a blow: the one that reaches as far as the target is) */
  _clip(name, dist = -1) {
    const L = this.lib, n = L.has(name) ? name : dist >= 0 ? L.pickAt(name, this.seed, dist) : L.pick(name, this.seed); if (n) return L.get(n); if (!missing.has(name)) { missing.add(name); console.warn('motion.pack has no clip ' + name); }      // (never a reason to stop the film)
    return L.get(L.has(this.rest) ? this.rest : L.has('idle_a') ? 'idle_a' : L.names()[0]);
  }
  _track(clip, o) {
    const self = this, loop = o.loop ?? clip.loop, mk = o.marker || (o.by !== undefined ? mainMark(clip) : null), tm = mk ? clip.marks[mk] : -1; if (mk && tm === undefined && !missing.size) throw new Error(`clip ${clip.name} has no mark ${mk}`);
    const t = { clip, name: clip.name, t: 0, speed: (o.speed ?? 1) * (loop && !clip.speed && o.speed === undefined ? this.tempo : 1), rate: 1, stride: 1, mirror: !!o.mirror, loop, weight: o.weight ?? 1, w: 0, then: o.then, hold: !!(o.hold ?? clip.m.hold), low: o.low || 0, root: o.root || 'go', travel: o.travel ?? 1, on: o.on || null, done: false, ended: false, over: false, fadeIn: o.fade ?? 0.25, fadeOut: o.out ?? o.fade ?? 0.3, key: o.key || null, mask: null, names: Object.keys(clip.marks),
      mk, tm, top: tm >= 0 ? clip.marks.hold ?? Math.max(0, tm - 0.3) : 0, by: o.by ?? null, quick: o.quick || 0, phase: '', wait: 0, met: false,
      passed(n) { const m = clip.marks[n]; return m !== undefined && t.t >= m; }, left(n) { const m = clip.marks[n]; if (m === undefined) return -1; return t.by !== null && !t.met && m === tm ? t.by : (m - t.t) / (t.speed * t.rate || 1); }, stop(f = 0.3) { if (t.mask) { t.fadeOut = f; t.over = true; } else if (self.base === t) self.play(self._rest(), { fade: f }); } };
    t.t = o.at === 'match' || o.at === 'near' ? this._match(clip, t.mirror, o.at === 'near') : o.at !== undefined ? o.at : loop && !clip.speed ? hash(this.seed * 5 + clip.n) * clip.dur : 0;
    if (t.by !== null && o.at === undefined && tm > 0) { const strike = tm - t.top, wind = Math.max(0, t.by - strike) * 2.2; t.t = Math.max(0, t.top - wind); }      // (no time for the whole wind-up: he begins in the middle of it)
    return t;
  }
  /** seconds until the body clip comes to one of its marks (-1: it has no such mark) */
  timeTo(marker) { return this.base ? this.base.left(marker) : -1; }
  /** exactly this moment of a clip with nothing left of what was before (scrubbing, tests); o.x, z, heading: where the clip began */
  show(name, at, o = {}) {
    const t = this._track(this._clip(name), { ...o, at }); this._grab(); this.over.length = 0; this.way = this.turn = this.blow = null; this.ox.fill(0); this.ov.fill(0); this.unrest = 0; this.base = t; this.took = false; const R = this.rA; t.clip.rootAt(at, R); if (t.mirror) { R[0] = -R[0]; R[2] = -R[2]; }
    const k = this.fit[t.clip.rig].k * this.s, a = o.heading ?? this.yaw, c = Math.cos(a), s = Math.sin(a), go = t.root === 'go' ? 1 : 0; this.place((o.x ?? this.x) + (R[0] * c + R[1] * s) * k * go, (o.z ?? this.z) + (-R[0] * s + R[1] * c) * k * go, a + R[2] * go); this.update(0); return t;
  }
  _rest() { return this.rest || (this.lib.has('idle_a') ? 'idle_a' : this.lib.names()[0]); }
  /** the moment of a clip that is most like how he is now (the legs only, or all of him) */
  _match(clip, mirror, all) {
    this._grab(); let best = 1e9, at = 0; const c = this.cur, A = this.tB, n = Math.min(60, Math.ceil(clip.dur / 0.06)), v = this.v, W = all ? NEAR : LEGS;
    for (let i = 0; i < n; i++) { const t = clip.dur * i / n; clip.sample(t, A); if (mirror) flip(A); let d = 0; for (let b = 0; b < NB; b++) { if (W[b] === 0) continue; diff(v, 0, c.q, b * 4, A.q, b * 4); d += W[b] * (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); } if (d < best) { best = d; at = t; } } return at;
  }
  /** a new body clip starts from where the body is and how it is moving; both differences die out within about `fade` seconds */
  _switch(t, fade) {
    this._grab(); const A = this.tA, B = this.tB, c = this.cur, p = this.prev, X = this.ox, V = this.ov, v = this.v, e = 1 / 60, dt = this.dt; this._sample(t, t.t, A);
    if (this.cut || fade <= 0) { X.fill(0); V.fill(0); this.cut = true; this.unrest = 0; }
    else {
      this.unrest = fade * 3.2;
      this._sample(t, t.clip.loop || t.t + e < t.clip.dur ? t.t + e * t.speed : t.t, B);
      for (let b = 0; b < NB; b++) { const i = b * 4, j = b * 3; diff(X, j, c.q, i, A.q, i); if (!this.moved) { V[j] = V[j + 1] = V[j + 2] = 0; continue; } diff(v, 0, c.q, i, p.q, i); diff(v, 3, B.q, i, A.q, i); for (let k = 0; k < 3; k++) V[j + k] = clamp(v[k] / dt - v[k + 3] / e, -9, 9); }
      for (let k = 0; k < 3; k++) { X[NB * 3 + k] = c.p[k] - A.p[k]; V[NB * 3 + k] = this.moved ? clamp((c.p[k] - p.p[k]) / dt - (B.p[k] - A.p[k]) / e, -30, 30) : 0; }
    }
    this.oh = Math.max(0.012, fade / 3.4); this.gk = 1 / (0.05 + 0.32 * fade); this.took = true; this.base = t;
  }
  /** first time (or after release): start from the pose the old system left on the bones */
  _grab() {
    if (this.own) return; const c = this.cur, h = this.h, p = h.j.hips.position; for (let b = 0; b < NB; b++) { const q = this.bones[b].quaternion; c.q[b * 4] = q.x; c.q[b * 4 + 1] = q.y; c.q[b * 4 + 2] = q.z; c.q[b * 4 + 3] = q.w; } c.p[0] = p.x; c.p[1] = p.y; c.p[2] = p.z; this.prev.copy(c); this.moved = false; this.own = true; this.takeBy = 0; this.taken = 1; this.free = false;
    const r = h.root; if (!this.placed) { this.x = r.position.x; this.y = r.position.y; this.z = r.position.z; this.yaw = r.rotation.y; this.cut = false; for (const f of this.feet) f.mode = -1; } this._seen();
  }
  _layer(t, o) { t.mask = typeof o.mask === 'string' ? MASKS[o.mask] : o.mask; for (const l of this.over) if (o.key ? l.key === o.key : l.mask === t.mask) l.over = true; this.over.push(t); return t; }
  /** ends a gesture layer (all of them without a key) */
  hush(key, fade = 0.3) { for (const l of this.over) if (!key || l.key === key) { l.over = true; l.fadeOut = fade; } }
  /** a pose of a track in this body's size (the hips' height is measured from the ankles up) */
  _sample(t, time, out) { t.clip.sample(time, out); if (t.mirror) flip(out); const f = this.fit[t.clip.rig]; out.p[0] *= f.k; out.p[2] *= f.k; out.p[1] = (out.p[1] - f.hy - f.ank) * f.k - this.off[HIP[0] * 3 + 1] + this.ankleH; return out; }

  // -------------------------------------------------------------------------------------------------------------- walking
  /**
   * His place and heading are the game's (to = { x, z, yaw }, read every frame): the clips only pose him, their own way is left out; his feet keep standing where they came down, and a gait (one that goes
   * backwards too) keeps step with how fast he really goes. null: he goes by himself again
   */
  ledBy(to) { this.led = to; this.ledV[0] = 0; if (to) { this.way = this.turn = null; this.gx = this.gz = this.ga = 0; } }
  /**
   * Walks along points [[x, z], ...] from where he is; the corners are rounded. o: style (a walk or run clip), speed (units / s; default the clip's own), time (seconds until he is there: the speed
   * follows from it; keep correcting handle.time), face (heading at the end), stop (false: keeps his speed past the end), onDone, round (corner radius), fade
   */
  walkAlong(points, o = {}) {
    const path = smoothPath(this.x, this.z, points, o.round ?? 5), clip = o.style ? this._clip(o.style) : this._gait(o.speed || (o.time ? path.len / Math.max(0.2, o.time - 0.35) : 0)), own = clip.speed * this.fit[clip.rig].k * this.s, moving = this.base && this.base.clip.speed > 0 && Math.hypot(this.vx, this.vz) > 0.35 * own;
    path.at(0, this.rA); const v0 = Math.max(0, this.vx * path.dx + this.vz * path.dz), W = { clip, own, speed: o.speed || own, path, len: path.len, s: 0, v: v0, w: this.va, face: o.face ?? null, stop: o.stop !== false, stopT: o.stopT ?? 0, time: o.time ?? null, then: o.then || null, done: false, ending: false, low: false, top: null, x1: 0, z1: 0, a1: 0, rest: 0, off: new Float64Array(4), max: o.max ?? 3.5 * own, onDone: o.onDone || null }; W.stopT ||= clamp(0.48 + W.speed / (110 * this.s), 0.56, 0.95); if (W.time !== null) W.speed = this._pace(W, W.len);
    if (clip.has('run') && v0 < 0.45 * own) { const g = this._gait(0.42 * own, 'walk'); W.top = { clip, own }; W.low = true; W.clip = g; W.own = g.speed * this.fit[g.rig].k * this.s; }      // (nobody runs from a stand: the first steps are strides)
    W.off[1] = this.vx - path.dx * v0; W.off[3] = this.vz - path.dz * v0; this.way = W; this.turn = null; this.blow = null; this.gx = this.gz = this.ga = 0;
    if (W.stop && W.len < 5.5 * this.s && !moving) { this._arrive(W, W.time ?? 0.42 + 0.07 * W.len / this.s); return W; }      // (that near: only a step or two)
    if (!this.base || this.base.clip !== W.clip) { const t = this._track(W.clip, { mirror: o.mirror, at: moving ? 'match' : 0 }); if (!moving) t.t = this._start(W.clip, t.mirror, wrapA(Math.atan2(path.dx, path.dz) - this.yaw)); this._switch(t, o.fade ?? 0.42); } this.took = false; return W;
  }
  walkTo(x, z, o = {}) { return this.walkAlong([[x, z]], o); }
  /** the walk or run whose own pace is nearest to a speed (0: one of the walks); people differ */
  _gait(speed, tag = 'gait') { const L = this.lib; if (!speed) return this._clip('walk'); const w = L.names(tag); let best = 1e9, c = null; for (let i = 0; i < w.length; i++) { const g = L.clips[w[i]], d = Math.abs(Math.log(speed / (g.speed * this.s))) + 0.16 * hash(this.seed * 11 + i * 3); if (d < best) { best = d; c = w[i]; } } return c ? L.get(c) : this._clip('walk'); }
  /** the moment of the walk to begin with: one foot carries him, the other one is just passing it (so he starts with half a step). Off to a side: the foot on that side goes first */
  _start(clip, mirror, turn) { const F = this.feet; let go = this.seed & 1; if (Math.abs(turn) > 0.4) go = turn > 0 ? 0 : 1; else { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = (F[0].lx - this.x) * s + (F[0].lz - this.z) * c, b = (F[1].lx - this.x) * s + (F[1].lz - this.z) * c; if (Math.abs(a - b) > 0.6) go = a < b ? 0 : 1; } const stand = 1 - go; return clip.m.mid ? clip.m.mid[mirror ? 1 - stand : stand] : 0; }
  /** turns on the spot to a heading, with steps */
  turnTo(heading, o = {}) { this.turn = { to: heading, speed: o.speed || 3.6, v: this.va, done: false }; return this.turn; }
  /** somebody pushes him: he staggers off and catches himself. from: a point (the push comes from there) or null (from the front); speed: units / s */
  shove(from = null, speed = 16) { let x = -Math.sin(this.yaw), z = -Math.cos(this.yaw); if (from) { const dx = this.x - from.x, dz = this.z - from.z, l = Math.hypot(dx, dz) || 1; x = dx / l; z = dz / l; } this.gx += x * speed * this.s; this.gz += z * speed * this.s; this.gk = Math.min(this.gk, 4.2); this.flinch(from, 0.45); }
  /** stops walking (he takes the steps he needs) */
  stop(fade = 0.45) { this.play(this._rest(), { fade }); }
  /** the speed that brings him there in time, starting and stopping included */
  _pace(W, left) { let V = W.speed; const T = Math.max(0.05, W.time); for (let i = 0; i < 5; i++) { const u = Math.max(0, V - W.v), lost = (W.stop ? W.stopT / 2 : 0) + u * u / (2 * V * Math.min(2.4 * V, 62 * this.s)); V = T > lost + 0.02 ? clamp(left / (T - lost), 1, W.max) : W.max; } return V; }

  // -------------------------------------------------------------------------------------------------------------- blows, throws
  /**
   * A blow (or a throw, a kick, a grab) whose mark falls on a moment and a place: the wind-up is stretched, the top of it held, the blow itself keeps its speed; he turns
   * and steps to where it will reach, the whole body goes towards the target, the arm only does the rest.
   * o: marker ('hit' / 'release'), time (seconds from now; keep correcting handle.time as the rat comes), target (Vector3, read every frame, may be null), side ('R' / 'L' / 'both' / 'footR' / 'footL' / 'head'),
   *    tool: { tip: [x, y, z] } the striking point in the hand's frame, step (how far he may move to reach it, default 5 units), aim (false: does not turn), reach (0..1: how exactly it goes to the target), dip (radians: how steeply the tool points down from the hand as it lands - the hand stays that much higher), onHit
   */
  hit(name, o = {}) {
    let clip = this._clip(name, o.target ? Math.hypot(o.target.x - this.x, o.target.z - this.z) / (this.s * this.fit[this.kind].k) : -1); if (missing.has(name) && this.lib.has('smash_a')) clip = this._clip('smash_a'); const mk = o.marker && !missing.has(name) ? o.marker : mainMark(clip), tm = clip.marks[mk]; if (tm === undefined) throw new Error(`clip ${name} has no mark ${mk}`);
    const t = this.play(clip.name, { ...o, mask: null, marker: mk, by: o.time ?? o.by ?? tm, fade: o.fade ?? 0.28, blow: true }); let side = o.side || clip.m.hands || 'R'; if (!o.side && t.mirror) side = side.replace(/[LR]$/, (c) => (c === 'L' ? 'R' : 'L'));
    const foot = side.startsWith('foot'), head = side === 'head', hs = foot || head ? 1 : this.handS, tl = o.tool?.tip || clip.m.tip || null, b = this.blow = { track: t, clip, tm, top: t.top, target: o.target || null, throw: mk === 'release', dir: (clip.m.dir || 0) * (t.mirror ? -1 : 1), foot, head, both: mk !== 'release' && !foot && !head && clip.has('two-hands'), side: side.endsWith('L') ? 0 : 1, tip: tl ? [tl[0] * hs, tl[1] * hs, tl[2] * hs] : null, step: (o.step ?? 5) * this.s, aim: o.aim !== false, reach: o.reach ?? 1, dip: o.dip ?? null, look: o.look !== false, C: new Float64Array(3), e: new Float64Array(3), E: new Float64Array(4), yet: 0, ma: 0, mx: 0, mz: 0, go: false, gone: 0, set: false, fire: false, onHit: o.onHit || null,
      get time() { return t.by; }, set time(v) { t.by = v; }, get hit() { return t.met; }, get phase() { return t.phase; }, get done() { return t.done; } };
    return b;
  }

  // -------------------------------------------------------------------------------------------------------------- looking, flinching, leaning, holding
  /** looks at a point in the world (a Vector3 that may move; read every frame). weight 0..1; o.body: how much the trunk joins in (0..1). null: lets go */
  lookAt(point, weight = 1, o = {}) { const g = this.gaze; if (!point) { g.want = 0; return; } g.at = point; g.want = weight; g.body = o.body ?? 1; }
  /** an involuntary jerk away from a point (or straight back), added to whatever he does. strength 1 = a real fright */
  flinch(from = null, strength = 1) {
    const f = this.fl[this.fln = 1 - this.fln]; let x = 0, z = -1; if (from) { const dx = this.x - from.x, dz = this.z - from.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(this.yaw), s = Math.sin(this.yaw); x = (dx * c - dz * s) / l; z = (dx * s + dz * c) / l; }
    f[0] = 1e-6; f[1] = strength; f[2] = x; f[3] = z; f[4] = hash(this.seed * 7 + Math.round(this.time * 60)) - 0.5; if (strength > 0.5) this.gaze.blink = 1;
  }
  /** leans his weight that way (in his own frame: x to his left, z forwards; 1 = as far as he can go without a step) */
  lean(x = 0, z = 0) { this.leanT[0] = x; this.leanT[1] = z; }
  /** keeps shifting his weight from side to side by himself (0..1) */
  sway(k = 1) { this.swayK = k; }
  /** brings a hand to a place in the world and keeps it there: at = Vector3 (live) or null to let go; o: w, rate (how fast, 1 / s), q (the hand's turn in the world), out (elbow further out), pole ([x, y, z] in his own frame: the way the elbow is pulled), elbow ([x, y, z] in his own frame, from the shoulder: that way it points whatever the clip does), wrist (true: the wrist goes there, not the palm) */
  handTo(side, at, o = {}) { const g = this.goal[side === 'L' ? 0 : 1]; if (!at) { g.want = 0; return; } g.at = at; g.want = o.w ?? 1; g.rate = o.rate ?? 9; g.q = o.q || null; g.out = o.out || 0; g.pole = o.pole || null; g.elbow = o.elbow || null; g.wrist = !!o.wrist; }
  /** both hands on one tool: `main` ('L' | 'R') carries it; the other palm goes to the point `at` of the main hand's frame. null: lets go. o.turn: a quaternion for that hand in the main hand's frame */
  bothHands(main, at, o = {}) { if (!main) { if (this.tool) this.tool.want = 0; return; } const hs = this.handS; this.tool = { m: main === 'L' ? 0 : 1, at: [at[0] * hs, at[1] * hs, at[2] * hs], q: o.turn || null, w: this.tool ? this.tool.w : 0, want: o.w ?? 1, rate: o.rate ?? 7 }; }
  /** keeps what the hand carries level (a tray, a glass): 0..1 */
  keepLevel(side, w = 1) { this.level[side === 'L' ? 0 : 1] = w; }
  /** the shape of a hand ('grip', 'point', ... see HANDS), over what the clip says. null: back to the clip */
  shape(side, name) { this.hands[side] = name; }
  /** the height of what he sits on (world units over his floor): the seated clips are let down or raised to it. null: as recorded */
  sitOn(height) { this.seatT = height; }
  handPos(side, out = new THREE.Vector3()) { const i = side === 'L' || side > 0 ? 0 : 1, v = this.v, P = this.P, h = HAND[i] * 3; rot(v, 0, this.Q, HAND[i] * 4, this.palm[0], this.palm[1], this.palm[2]); return this.toWorld(P[h] + v[0], P[h + 1] + v[1], P[h + 2] + v[2], out); }
  headPos(out = new THREE.Vector3()) { const v = this.v, P = this.P; rot(v, 0, this.Q, HEAD * 4, 0, 1.8 * this.big, 0); return this.toWorld(P[12] + v[0], P[13] + v[1], P[14] + v[2], out); }
  /**
   * Where a shoulder is in this very frame. `reaching` (a function the scene may set) is called when his body stands and before his arms go out: a hand whose way hangs on his own shoulder (a throw) is
   * told there where to go (goal[0 | 1]: at, q, w)
   */
  shoulder(side, out = new THREE.Vector3()) { const i = SH[side === 'L' || side > 0 ? 0 : 1] * 3, P = this.P; return this.toWorld(P[i], P[i + 1], P[i + 2], out); }
  toWorld(x, y, z, out) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), k = this.s; return out.set(this.x + (x * c + z * s) * k, this.y + y * k, this.z + (-x * s + z * c) * k); }
  /** gives the bones back to human.apply over `fade` seconds (keep calling update; `released` tells when it is done; the next play() takes over again) */
  release(fade = 0.3) { this.takeBy = -1 / Math.max(0.01, fade); }

  // -------------------------------------------------------------------------------------------------------------- a recorded body over somebody else's legs
  /**
   * For people whose place and feet are planned to the second by the game (the walks in the hall: a footfall there is a threat that lands on a spot at a moment). The caller moves human.root and
   * puts the feet down himself; wear() lays the recorded trunk, head and arms over that, as a function of the clips' seconds only (so a rewind costs nothing); then the caller says where the hips are
   * (pose.p, in his own frame) and worn() puts it all on the bones - and after it the caller's legs.
   * list: [[clip, second, weight, mask], ...]; o: turn (his head to the side), nod (down), twist (the chest goes along), carry ({ side: 'L' | 'R', kind: 'tray' | 'glass', bob })
   */
  wear(dt, list, o = {}) {
    const r = this.h.root, P = this.o; dt = clamp(dt || 0, 0, 0.1); this.s = r.scale.x; if (!this.own) this._grab(); const far = Math.hypot(r.position.x - this.x, r.position.z - this.z) > 6 * this.s;
    this.x = r.position.x; this.y = r.position.y; this.z = r.position.z; this.yaw = r.rotation.y; this._seen(); this.time += dt; if (dt > 0) this.dt = dt; if (far || !this.moved) { this.cut = true; for (const S of [this.gaze.s, this.leadS, this.leanS, this.apron, this.hair]) S.fill(0); }
    const W = this.worn4 || (this.worn4 = {}); let sum = 0, top = -1;
    for (const [name, at, w, mask] of list) {
      if (w <= 0.001) continue; const t = W[name] || (W[name] = this._track(this._clip(name), { at: 0 })), A = sum > 0 ? this.tA : P; t.t = t.clip.wrap(at); this._sample(t, t.t, A);
      if (mask) { for (let b = 0; b < NB; b++) if (mask[b] > 0) qto(P.q, b * 4, A.q, b * 4, w * mask[b]); continue; }      // (one of MASKS: laid over what there is so far, on those bones only)
      if (sum > 0) { const k = w / (sum + w); for (let b = 0; b < NB; b++) qto(P.q, b * 4, A.q, b * 4, k); for (let c = 0; c < 3; c++) P.p[c] += (A.p[c] - P.p[c]) * k; } sum += w; if (w > top) { top = w; this.base = t; }
    }
    const q = P.q, y = o.turn || 0, tw = o.twist || 0, v = this.v; let n = o.nod || 0; this._life(P, dt);
    // (a recorded walker looks at whatever there was in his hall: most of that is taken out again, he looks where he is going - a little down)
    this._fk(P, 0, 5); rot(v, 0, this.Q, HEAD * 4, 0, 0, 1); n += (Math.asin(clamp(v[1], -1, 1)) - (o.level ?? -0.07)) * (o.calm ?? 0.8);
    { pre(q, SPINE * 4, n * 0.08, y * 0.1 + tw * 0.45, 0); pre(q, CHEST * 4, n * 0.12, y * 0.16 + tw * 0.55, 0); pre(q, NECK * 4, n * 0.32, y * 0.36, 0); pre(q, HEAD * 4, n * 0.48, y * 0.46, -y * 0.07); }
    this._gaze(P, dt); this.carry = o.carry || null; return P;
  }
  /** the arm that carries something: held off the body, the thing level, whatever the walk does under it (the hand goes with the shoulder, not with every turn of the chest). Returns the side */
  _carry(C) {
    const s = C.side === 'L' ? 0 : 1, g = SGN[s], P = this.P, W = this.W, E = this.E, big = this.big, j = s * 3, S = SH[s] * 3, T = C.kind === 'tray', K = C.at || CARRY[C.kind], f = K[6] * g, c = Math.cos(f), n = Math.sin(f), w = C.w === undefined ? 1 : smooth(C.w), q = this.aq;      // (w: how far the arm has taken it up)
    W[j] += (P[S] + g * K[0] * big - W[j]) * w; W[j + 1] += (P[S + 1] + (K[1] + (C.bob || 0)) * big - W[j + 1]) * w; W[j + 2] += (P[S + 2] * 0.6 + K[2] * big - W[j + 2]) * w; E[j] += (P[S] + g * K[3] * big - E[j]) * w; E[j + 1] += (P[S + 1] + K[4] * big - E[j + 1]) * w; E[j + 2] += (P[S + 2] + K[5] * big - E[j + 2]) * w;
    if (T) qaxes(q, 0, -n, 0, -c, 0, 1, 0); else { const d = Math.sin(K[7]), e = Math.cos(K[7]); qaxes(q, 0, -n * e, d, -c * e, -g * c, 0, g * n); }      // (a tray: the palm up. A glass: the thumb up, the palm to the middle)
    qto(this.Q, HAND[s] * 4, q, 0, w); return s;
  }
  /** ... and onto the bones; toes: how far each heel is up (radians) */
  worn(dt, toes) {
    const o = this.o; dt = clamp(dt || 0, 0, 0.1); this._fk(o, 0, 13); this._arms(o, dt); this._write(o, dt); if (toes) for (let s = 0; s < 2; s++) if (this.toe[s]) this.toe[s].rotation.x = -clamp(toes[s], 0, 0.9); this.cut = false; this.moved = true; this._seen();
  }
  get released() { return !this.own; }

  // ============================================================================================================== every frame
  update(dt) {
    const h = this.h; dt = clamp(dt || 0, 0, 0.1); this.s = h.root.scale.x;
    if (!this.base) { if (this.free || !this.rest) { h.apply(dt); this._seen(); return; } this.play(this.rest, { fade: this.placed ? 0 : 0.3 }); }
    if (this.crowd && this.own && this.taken >= 1 && this.takeBy === 0) { this._far(dt); return; } if (this.ck.on) { this.ck.on = false; if (!this.cut) { dt = Math.min(0.1, dt + this.ck.t); } this.feet[0].mode = this.feet[1].mode = -1; }
    this._tick(dt, true); this._tell();
  }
  /** one step of everything. near: feet that stand, hands that reach (far away nobody sees them) */
  _tick(dt, near) {
    this.time += dt; if (dt > 0) this.dt = dt; this._external(); this._advance(dt); this._root(dt);
    const c = this.cur, t = this.base, o = this.o; this.prev.copy(c); this._sample(t, t.t, c); if (near && this.unrest > 0) this._homes(c); if (dt > 0) this._settle(dt); this._apply(c);
    o.copy(c); this._layers(o); this._pinned(o); this._feetWant(o); this._sit(o, dt); this._life(o, dt); this._gaze(o, dt); this._blowBody(o); this._ground(o); if (near || this.blow) this._feet(o, dt); this._fk(o, 0, 13); if (this.reaching) this.reaching(dt); if (near || this.tool || this.goal[0].want || this.goal[1].want || this.carry) this._arms(o, dt); this._write(o, dt); this.cut = false; this.moved = true;
  }
  /** far from the camera: 16 poses a second, blended in between */
  _far(dt) {
    const K = this.ck, T = 1 / 16; if (!K.on || this.cut) { if (this.cut || !K.on) this._tick(K.on ? 0 : dt, false); this._keep(K.B); K.A.set(K.B); K.on = true; K.t = T * hash(this.seed * 13 + 5); this._tell(); return; }
    K.t += dt; while (K.t >= T) { K.t -= T; const a = K.A; K.A = K.B; K.B = a; this._put(K.A); this._tick(T, false); if (!this.own) { K.on = false; this._tell(); return; } this._keep(K.B); }
    const A = K.A, B = K.B, u = K.t / T, g = 1 - u, bones = this.bones, n = NB * 4; for (let b = 0; b < NB; b++) { const i = b * 4, s = A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3] < 0 ? -u : u, x = A[i] * g + B[i] * s, y = A[i + 1] * g + B[i + 1] * s, z = A[i + 2] * g + B[i + 2] * s, w = A[i + 3] * g + B[i + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); bones[b].quaternion.set(x * l, y * l, z * l, w * l); }
    bones[0].position.set(A[n] * g + B[n] * u, A[n + 1] * g + B[n + 1] * u, A[n + 2] * g + B[n + 2] * u); const r = this.h.root; r.position.set(A[n + 3] * g + B[n + 3] * u, this.y, A[n + 4] * g + B[n + 4] * u); r.rotation.y = A[n + 5] + wrapA(B[n + 5] - A[n + 5]) * u; this._seen(); this._halves(); this._tell();
  }
  _keep(K) { const n = NB * 4, p = this.bones[0].position; for (let b = 0; b < NB; b++) { const q = this.bones[b].quaternion, i = b * 4; K[i] = q.x; K[i + 1] = q.y; K[i + 2] = q.z; K[i + 3] = q.w; } K[n] = p.x; K[n + 1] = p.y; K[n + 2] = p.z; K[n + 3] = this.x; K[n + 4] = this.z; K[n + 5] = this.yaw; }
  _put(K) { const n = NB * 4, r = this.h.root; r.position.x = K[n + 3] + (r.position.x - this.rx); r.position.z = K[n + 4] + (r.position.z - this.rz); r.rotation.y = K[n + 5] + wrapA(r.rotation.y - this.ra); this.rx = K[n + 3]; this.rz = K[n + 4]; this.ra = K[n + 5]; }
  /** call it with the distance to the camera: the crowd in the background costs less */
  distance(d) { if (d > 44) this.crowd = true; else if (d < 38) this.crowd = false; }
  /** what happened this frame is told when the pose is on the bones: a hand is where it lets go */
  _tell() { const b = this.blow, Q = this.queue; if (b && b.fire) { b.fire = false; if (b.onHit) b.onHit(b); } if (Q.length) { for (let i = 0; i < Q.length; i += 2) Q[i].on(Q[i + 1], Q[i]); Q.length = 0; } }

  /** the caller moved the root himself: he is carried along (a small move) or put down anew (a big one) */
  _external() {
    const r = this.h.root, dx = r.position.x - this.rx, dz = r.position.z - this.rz, da = wrapA(r.rotation.y - this.ra); if (r.position.y !== this.ry) this.y = r.position.y;
    if (Math.abs(dx) + Math.abs(dz) + Math.abs(da) < 1e-7) return; this.x += dx; this.z += dz; this.yaw += da; if (Math.hypot(dx, dz) > 6 * this.s || Math.abs(da) > 1.4) this.feet[0].mode = this.feet[1].mode = -1;
  }

  _advance(dt) {
    let t = this.base; this.t0 = t.t; if (dt <= 0) return;
    if (t.by !== null) { this._time(t, dt); if (this.blow && this.blow.track === t && t.met && t.phase !== 'after') this.blow.fire = true; }
    const v = dt * t.speed * t.rate, c = t.clip; this._marks(t, t.t, t.t + v); t.t += v; if (t.loop && t.t >= c.dur) { t.t -= c.dur; if (this.t0 >= c.dur) this.t0 -= c.dur; }
    if (!t.loop && t.t >= c.dur) {
      t.t = c.dur; t.done = true;
      if (!t.hold && !t.ended) { t.ended = true; const n = t.then !== undefined ? t.then : c.m.then || this._rest(); if (n) { const list = Array.isArray(n), [next, from] = (list ? n[0] : n).split('@'); this.play(next, { fade: from ? 0.15 : 0.5, at: from ? +from : this._clip(next).loop ? 'near' : 0, then: list && n.length > 1 ? n.slice(1) : undefined, keep: true, blow: true }); this.t0 = this.base.t; } }
    }
    for (let i = this.over.length - 1; i >= 0; i--) {
      const l = this.over[i], D = l.clip.dur; if (l.by !== null) this._time(l, dt); const v2 = dt * l.speed * l.rate; this._marks(l, l.t, l.t + v2); l.t += v2; if (!l.loop) { if (l.t >= D - l.fadeOut * l.speed && !l.hold) l.over = true; if (l.t > D) { l.t = D; l.done = true; } } else if (l.t >= D) l.t -= D;
      l.w = clamp(l.w + (l.over ? -dt / Math.max(0.02, l.fadeOut) : dt / Math.max(0.02, l.fadeIn))); if (l.over && l.w <= 0) { l.done = true; this.over.splice(i, 1); }
    }
  }
  _marks(t, a, b) { if (!t.on || b <= a) return; const m = t.clip.marks, D = t.clip.dur; for (let i = 0; i < t.names.length; i++) { const x = m[t.names[i]]; if (((x > a + 1e-6 || (a === 0 && x === 0)) && x <= b + 1e-6) || (t.loop && b > D && x <= b - D)) this.queue.push(t, t.names[i]); } }

  /** a mark has to fall in t.by seconds: how fast the clip runs now. The wind-up is stretched or hurried, at the top he waits; the blow itself keeps (nearly) its own speed */
  _time(t, dt) {
    if (t.met) { t.by -= dt; t.rate = 1; t.phase = 'after'; t.wait = 0; return; } const left = t.by, tm = t.tm, strike = (tm - t.top) / t.speed, now = t.t, k = 1 / t.speed; let r;
    if (now < t.top - 1e-4) { const wind = (t.top - now) * k, free = left - strike; t.phase = 'wind'; r = free > dt ? clamp(Math.max(wind / free, t.quick || 0), 0.5, 2.8) : 2.8; if (now + dt * r * t.speed > t.top) r = free > dt * 2 ? wind / dt : r; }
    else if (left > strike * 1.05 + dt && (now < t.top + 0.03 || t.phase === 'hold')) { t.phase = 'hold'; r = clamp((t.top + 0.03 - now) * k / (left - strike), 0, 0.02); }      // (it creeps on, however long he has to wait)
    else { t.phase = 'strike'; r = clamp((tm - now) * k / Math.max(left, 1e-4), 0.5, 3); }
    t.wait = t.phase === 'hold' ? t.wait + dt : 0; t.by = left - dt; if (t.by <= dt * 0.5 || now + dt * r * t.speed >= tm - 1e-5) { r = Math.max(0, tm - now) * k / dt; t.met = true; t.by = 0; } t.rate = r;
  }

  // -------------------------------------------------------------------------------------------------------------- his place in the world
  _root(dt) {
    const t = this.base, x0 = this.x, z0 = this.z, a0 = this.yaw, T = this.turn; let acc = 0; this.lead = 0; if (dt <= 0) return;
    if (this.led) acc = this._ledTo(this.led, dt);
    else if (this.way) acc = this._walk(this.way, dt);
    else if (this.drive) {
      const c = t.clip; let ax = 0, az = 0, aa = 0;
      if (t.root === 'go' && (c.moves || c.speed)) {
        const A = this.rA, B = this.rB, k = this.fit[c.rig].k * this.s * t.travel; c.rootAt(this.t0, A); c.rootAt(t.t, B); if (c.speed && c.loop && t.t < this.t0) B[1] += c.speed * c.dur; if (t.mirror) { A[0] = -A[0]; A[2] = -A[2]; B[0] = -B[0]; B[2] = -B[2]; }
        const dx = (B[0] - A[0]) * k, dz = (B[1] - A[1]) * k * (c.speed ? t.stride : 1), a = this.yaw - A[2], cy = Math.cos(a), sy = Math.sin(a); ax = dx * cy + dz * sy; az = -dx * sy + dz * cy; aa = B[2] - A[2];
      }
      // what is left of the way he was going before this clip took over
      if (this.took) { this.took = false; this.gx = this.vx - ax / dt; this.gz = this.vz - az / dt; this.ga = this.va - aa / dt; }
      const e = Math.exp(-this.gk * dt), m = (1 - e) / this.gk; this.x += ax + this.gx * m; this.z += az + this.gz * m; this.yaw += aa + this.ga * m; if (this.gx * this.gx + this.gz * this.gz > 1) acc = -(this.gx * Math.sin(this.yaw) + this.gz * Math.cos(this.yaw)) * this.gk * 0.5; this.gx *= e; this.gz *= e; this.ga *= e;
    }
    if (T) { const d = wrapA(T.to - this.yaw), want = clamp(d * 5.5, -T.speed, T.speed); T.v += clamp(want - T.v, -22 * dt, 22 * dt); this.yaw += T.v * dt; this.lead = clamp(d, -0.75, 0.75); if (Math.abs(d) < 0.01 && Math.abs(T.v) < 0.12) { this.turn = null; T.done = true; } }
    if (this.blow && this.blow.track === t) this._approach(this.blow, dt);
    const e = 1 - Math.exp(-dt * 30); this.vx += ((this.x - x0) / dt - this.vx) * e; this.vz += ((this.z - z0) / dt - this.vz) * e; this.va += (wrapA(this.yaw - a0) / dt - this.va) * e;
    this.acc = clamp(acc / (150 * this.s), -0.2, 0.22); if (this.floor) this.y = this.floor(this.x, this.z); const r = this.h.root; r.position.set(this.x, this.y, this.z); r.rotation.y = this.yaw; this._seen();
  }

  /** where the game has him now; a gait takes as many steps, and as long ones, as that is far (the other way round when he goes backwards) */
  _ledTo(K, dt) {
    const t = this.base, c = t.clip, dx = K.x - this.x, dz = K.z - this.z, f = this.ledV; this.x = K.x; this.z = K.z; this.yaw = K.yaw; this.took = false; const v = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / dt, was = f[0]; f[0] += (v - f[0]) * (1 - Math.exp(-dt * 14));
    if (c.speed) { const k = Math.max(0, f[0] / (c.speed * this.fit[c.rig].k * this.s)), r = clamp(Math.sqrt(Math.max(k, 0.01)), 0.74, 1.45); t.rate = r / t.speed; t.stride = clamp(k / r, 0, 1.7); } return (f[0] - was) / dt;
  }
  /** along a path: gets going, keeps the pace, comes to a stand exactly there (and exactly then). Returns his acceleration */
  _walk(W, dt) {
    const p = W.path, A = this.rA, v0 = W.v, S = this.s; let done = false;
    if (W.ending) {      // the last steps: from his speed now to a stand
      const L = W.len - W.s, T = W.v > 0.01 ? Math.min(W.time, 2.9 * L / W.v) : W.time;
      if (W.time <= dt * 1.01) { W.s = W.len; W.v = 0; this.yaw = W.a1; W.w = 0; done = true; }
      else {
        if (T > dt) { const a = (3 * L - 2 * W.v * T) / (T * T), b = (W.v * T - 2 * L) / (T * T * T); W.s += dt * (W.v + dt * (a + b * dt)); W.v += dt * (2 * a + 3 * b * dt); } else { W.s = W.len; W.v = 0; }
        const R = W.time, d = wrapA(W.a1 - this.yaw), a = (3 * d - 2 * W.w * R) / (R * R), b = (W.w * R - 2 * d) / (R * R * R); this.yaw += dt * (W.w + dt * (a + b * dt)); W.w += dt * (2 * a + 3 * b * dt); this.lead = clamp(d, -0.6, 0.6);
      }
      W.time -= dt;
    } else {
      if (W.time !== null) { W.speed += (this._pace(W, W.len - W.s) - W.speed) * (1 - Math.exp(-dt * 12)); W.time -= dt; }
      p.at(Math.min(W.len, W.s + 2 * S + W.v * 0.14), A); let hx = A[0] - this.x, hz = A[1] - this.z; if (Math.hypot(hx, hz) < 0.5 * S) { hx = p.dx; hz = p.dz; } const d = wrapA(Math.atan2(hx, hz) - this.yaw), V = W.speed, slow = 0.2 + 0.8 * ss(-0.1, 0.8, Math.cos(d));      // (he turns before he runs off)
      if (W.low && W.v > 0.5 * W.top.own) { const c = W.top.clip; W.clip = c; W.own = W.top.own; W.low = false; const t = this._track(c, { mirror: this.base.mirror, at: 'match' }); this._switch(t, 0.3); this.took = false; }
      W.v += clamp(V * slow - W.v, -3 * V * dt, Math.min(2.4 * V, 62 * S) * dt); W.s += W.v * dt; W.w += clamp(clamp(d * 7, -6, 6) - W.w, -45 * dt, 45 * dt); this.yaw += W.w * dt; p.at(Math.min(W.len, W.s + 6 * S + W.v * 0.35), A); hx = A[0] - this.x; hz = A[1] - this.z; if (Math.hypot(hx, hz) > S) this.lead = clamp(wrapA(Math.atan2(hx, hz) - this.yaw), -0.7, 0.7);
      // the step rate follows the speed only part of the way, the length of the steps does the rest
      const t = this.base, f = W.v / W.own, r = clamp(Math.sqrt(Math.max(f, 0.01)), 0.74, 1.45); t.rate = r / t.speed; t.stride = clamp(f / r, 0, 1.7);
      if (W.stop) { const T = 2 * (W.len - W.s) / Math.max(W.v, 0.6 * S), F = this.feet; let off = false; for (let s = 0; s < 2; s++) if (F[s].mode === SWING && F[s].t < 0.45 * F[s].T) off = true; if (T < W.stopT * 0.8 || (T < W.stopT * 1.12 && off)) this._arrive(W, W.time !== null ? Math.max(W.time, 0.12) : T); } else if (W.s >= W.len) done = true;
    }
    p.at(Math.min(W.s, W.len), A); follow(W.off, 0, 0, 0.14, dt); follow(W.off, 2, 0, 0.14, dt); this.x = A[0] + W.off[0]; this.z = A[1] + W.off[2]; const acc = (W.v - v0) / dt;
    if (done) { W.done = true; this.way = null; if (W.stop && W.rest) this.turnTo(this.yaw + W.rest); if (W.onDone) W.onDone(W); } return acc;
  }
  /** the end of the way: from here on the body stands up into the clip he comes to rest with, the feet go straight to where they will stand */
  _arrive(W, T) {
    W.ending = true; W.time = T; W.path.at(W.len, this.rA); W.x1 = this.rA[0]; W.z1 = this.rA[1]; const a = W.len > 0.5 * this.s ? Math.atan2(W.path.dx, W.path.dz) : this.yaw, from = wrapA(a - this.yaw), turn = W.face === null ? from : from + wrapA(W.face - a), now = clamp(turn, -1.25, 1.25); W.a1 = this.yaw + now; W.rest = Math.abs(turn - now) > 0.02 ? turn - now : 0;
    this._switch(this._track(this._clip(W.then || this._rest()), { at: 'near' }), clamp(W.time * 0.95, 0.35, 0.8)); this.took = false;
  }
  /** where he will be in `a` seconds (a foot in the air comes down for him then) */
  _ahead(a, out) {
    const W = this.way, T = this.turn, b = this.blow; if (W && W.ending) {      // (his last steps lead to where he will stand; from a run it takes more than one)
      const L = W.len - W.s, T = Math.max(0.02, W.time), t = Math.min(a, T), v = Math.min(W.v, 2.9 * L / T), q = (3 * L - 2 * v * T) / (T * T), b = (v * T - 2 * L) / (T * T * T), s = t * (v + t * (q + b * t)) + 0.22 * (v + t * (2 * q + 3 * b * t)), k = L > 0.05 ? clamp(s / L) : 1; out[0] = this.x + (W.x1 - this.x) * k; out[1] = this.z + (W.z1 - this.z) * k; out[2] = W.a1 + W.rest * 0.5; return;
    }
    const e = (1 - Math.exp(-this.gk * a)) / this.gk; let x = this.x + (this.vx - this.gx) * a + this.gx * e, z = this.z + (this.vz - this.gz) * a + this.gz * e, y = this.yaw + (this.va - this.ga) * a + this.ga * e;
    if (T) { const d = wrapA(T.to - this.yaw), m = T.speed * (a + 0.16); y = this.yaw + clamp(d, -m, m); } if (b && b.go && b.track === this.base) { x = this.x + b.mx; z = this.z + b.mz; y = this.yaw + b.ma; } out[0] = x; out[1] = z; out[2] = y;
  }

  /** where the striking point will be at the mark, seen from where he is now (own frame) */
  _contact(b) {
    const t = b.track, A = this.tB, C = b.C; b.yet = 0; this._sample(t, b.tm, A); this._tip(b, A, C); if (t.root !== 'go' || !t.clip.moves) return; const R0 = this.rA, R1 = this.rB, k = this.fit[t.clip.rig].k * t.travel; t.clip.rootAt(t.t, R0); t.clip.rootAt(b.tm, R1); if (t.mirror) { R0[0] = -R0[0]; R0[2] = -R0[2]; R1[0] = -R1[0]; R1[2] = -R1[2]; }
    const y = (b.yet = R1[2] - R0[2]), c0 = Math.cos(R0[2]), s0 = Math.sin(R0[2]), dx = (R1[0] - R0[0]) * k, dz = (R1[1] - R0[1]) * k, cy = Math.cos(y), sy = Math.sin(y), X = C[0], Z = C[2]; C[0] = X * cy + Z * sy + dx * c0 - dz * s0; C[2] = -X * sy + Z * cy + dx * s0 + dz * c0;
  }
  /** the striking point of a pose (own frame): the tip of the tool, the palm, the toe */
  _tip(b, pose, out) {
    const P = this.P, Q = this.Q, v = this.v, T = b.tip; let a; if (b.head) { this._fk(pose, 0, 5); a = HEAD; rot(v, 0, Q, a * 4, 0, 2.35 * this.big, 0); v[2] += 2.35 * this.big; } else if (b.foot) { this._fk(pose, 0, 1); this._fk(pose, 13, 19); a = ANK[b.side]; if (T) rot(v, 0, Q, a * 4, T[0], T[1], T[2]); else rot(v, 0, Q, a * 4, 0, -this.ankleH * 0.5, this.sole.tz * 0.85); } else { this._fk(pose, 0, 13); a = HAND[b.side]; const U = T || this.palm; rot(v, 0, Q, a * 4, U[0], U[1], U[2]); }
    out[0] = P[a * 3] + v[0]; out[1] = P[a * 3 + 1] + v[1]; out[2] = P[a * 3 + 2] + v[2];
  }
  /** while he winds up he turns and steps to where the blow will reach the target (which may run) */
  _approach(b, dt) {
    const T = b.target, t = b.track; b.go = false; if (!T || b.set) return; this._contact(b); if (t.met) return; const S = this.s, c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = (T.x - this.x) / S, wz = (T.z - this.z) / S, tx = wx * c - wz * s, tz = wx * s + wz * c, rt = Math.hypot(tx, tz), rc = Math.hypot(b.C[0], b.C[2]), E = b.E;
    const until = Math.max(0, t.by - (b.tm - b.top) * 0.7), h = clamp(until * 0.26, 0.04, 0.2); let da = 0, dr = 0;
    if (b.aim && rt > 0.8) { const a = wrapA(Math.atan2(tx, tz) - (b.throw ? b.dir + b.yet : Math.atan2(b.C[0], b.C[2]))); E[0] = a; follow(E, 0, 0, h, dt); da = clamp(a - E[0], -8 * dt, 8 * dt); b.ma = clamp(a - da, -1.9, 1.9); this.yaw += da; } else b.ma = 0;
    if (!b.throw && b.step > 0) { const room = b.step / S, want = clamp(rt - rc, -room - b.gone, room - b.gone), nx = wx / (rt || 1), nz = wz / (rt || 1); E[2] = want; follow(E, 2, 0, h, dt); dr = clamp(want - E[2], -20 * dt, 20 * dt); b.gone += dr; this.x += nx * dr * S; this.z += nz * dr * S; b.mx = nx * (want - dr) * S; b.mz = nz * (want - dr) * S; } else b.mx = b.mz = 0; b.go = true;
  }

  // -------------------------------------------------------------------------------------------------------------- the pose
  /** what is left of the previous movement dies away */
  _settle(dt) { const y = 1.3862943611 / (this.oh + 1e-5), e = Math.exp(-y * dt), X = this.ox, V = this.ov, n = X.length; if (this.unrest <= 0) return; this.unrest -= dt; if (this.unrest <= 0) { X.fill(0); V.fill(0); return; } for (let i = 0; i < n; i++) { const x = X[i], v = V[i], j = v + x * y; X[i] = e * (x + j * dt); V[i] = e * (v - j * y * dt); } }
  _apply(c) { if (this.unrest <= 0) return; const X = this.ox, n = NB * 3; for (let b = 0; b < NB; b++) { const j = b * 3; if (X[j] !== 0 || X[j + 1] !== 0 || X[j + 2] !== 0) pre(c.q, b * 4, X[j], X[j + 1], X[j + 2]); } c.p[0] += X[n]; c.p[1] += X[n + 1]; c.p[2] += X[n + 2]; for (let s = 0; s < 2; s++) { this._hinge(c.q, EL[s] * 4, -1); this._hinge(c.q, KNEE[s] * 4, 1); } }
  /** an elbow (or a knee) that would bend the wrong way while one movement runs into the next is held straight */
  _hinge(q, k, way) { const v = this.v; rot(v, 0, q, k, 0, -1, 0); if (v[2] * way > 0) pre(q, k, Math.atan2(v[2], -v[1]), 0, 0); }
  _layers(o) {
    const T = this.aq; for (let i = 0; i < this.over.length; i++) {
      const l = this.over[i], w = smooth(l.w) * l.weight; if (w <= 0) continue; const A = this._sample(l, l.t, this.tA), m = l.mask;
      // (the trunk stands as it did in the gesture's own recording, whatever the hips are doing now: someone who sits does not lean back because the gesture was made standing)
      if (m[SPINE] > 0 && m[HIPS] === 0) { qmul(T, 0, A.q, 0, A.q, SPINE * 4); qimul(T, 4, o.q, 0, T, 0); for (let c = 0; c < 4; c++) A.q[SPINE * 4 + c] = T[4 + c]; }
      for (let b = 0; b < NB; b++) { const k = w * m[b]; if (k > 0) qto(o.q, b * 4, A.q, b * 4, k); } if (m[HIPS] > 0) for (let c = 0; c < 3; c++) o.p[c] += (A.p[c] - o.p[c]) * w * m[HIPS];
    }
  }
  /** a clip that goes somewhere while his root is pinned: the body goes, the root stays */
  _pinned(o) {
    const t = this.base, p = this.pin; if (t.root === 'pin' && t.clip.moves) { const A = this.rA, k = this.fit[t.clip.rig].k * t.travel, m = t.mirror ? -1 : 1; t.clip.rootAt(t.t, A); p[0] = A[0] * k * m; p[1] = A[1] * k; p[2] = A[2] * m; }
    else if (p[0] || p[1] || p[2]) { const e = Math.exp(-this.dt * 6); for (let i = 0; i < 3; i++) p[i] = Math.abs(p[i]) < 1e-3 ? 0 : p[i] * e; } else return;
    const c = Math.cos(p[2]), s = Math.sin(p[2]), x = o.p[0], z = o.p[2]; o.p[0] = x * c + z * s + p[0]; o.p[2] = -x * s + z * c + p[1]; pre(o.q, 0, 0, p[2], 0);
  }
  /** what he sits on is higher or lower than the recorded chair */
  _sit(o, dt) { const t = this.base, m = t.clip.m.seat; let off = 0; if (m && this.seatT !== null) { const F = this.fit[t.clip.rig], y = (m.y - F.hy - F.ank) * F.k - this.off[HIP[0] * 3 + 1] + this.ankleH; off = keyed(m.w, t.t, 1) * (this.seatT / this.s + 1.45 * this.big - y); } follow(this.seat, 0, off, 0.045, dt); o.p[1] += this.seat[0]; }

  /** the bones in his own frame */
  /** who lies, sits or crawls on the floor lies on it, not in it: as thick as this body is there (its hands stay where they lean) */
  _ground(o) {
    this.lift = 0; if (o.p[1] > this.off[1] * 0.68 || this.seatT !== null) return; const P = this.P, Q = this.Q, v = this.v, R = this.rings, big = this.big; this._fk(o, 0, 5); let d = 0;
    for (let i = 0; i < R.length; i++) { const r = R[i], b = r[0]; rot(v, 0, Q, b * 4, 0, r[1], 0); const y = P[b * 3 + 1] + v[1]; const q = b * 4, x0 = Q[q], y0 = Q[q + 1], z0 = Q[q + 2], w0 = Q[q + 3], gx = -2 * (x0 * y0 + w0 * z0), gz = -2 * (y0 * z0 - w0 * x0); d = Math.max(d, 0.9 * Math.hypot(r[2] * gx, (gz > 0 ? r[3] : r[4]) * gz) - y); }
    rot(v, 0, Q, HEAD * 4, 0, 1.9 * big, 0.25 * big); d = Math.max(d, 2.05 * big - P[HEAD * 3 + 1] - v[1]); d -= this.sink * big; if (d > 0) { this.lift = d; o.p[1] += d; }
  }
  _fk(o, from, to) {
    const P = this.P, Q = this.Q, off = this.off, q = o.q;
    for (let b = from; b < to; b++) { const a = PARENT[b]; if (a < 0) { P[0] = o.p[0]; P[1] = o.p[1]; P[2] = o.p[2]; Q[0] = q[0]; Q[1] = q[1]; Q[2] = q[2]; Q[3] = q[3]; } else { const i = b * 3, j = a * 3; rot(P, i, Q, a * 4, off[i], off[i + 1], off[i + 2]); P[i] += P[j]; P[i + 1] += P[j + 1]; P[i + 2] += P[j + 2]; qmul(Q, b * 4, Q, a * 4, q, b * 4); } }
  }

  // -------------------------------------------------------------------------------------------------------------- feet
  /** where the clip wants the feet (his own frame, this body's size) */
  _feetWant(o) {
    const F = this.fit[this.base.clip.rig], v = this.v, k = F.k, stride = this.base.stride, wide = (this.off[HIP[0] * 3] - F.hx * k) * 0.8 + this.stance, T = this.w8, q = o.q;
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s], sg = SGN[s]; rot(v, 0, q, 0, sg * F.hx * k, this.off[HIP[0] * 3 + 1], 0); let x = o.p[0] + v[0], y = o.p[1] + v[1], z = o.p[2] + v[2]; const hx = x, hy = y, hz = z;
      qmul(T, 0, q, 0, q, HIP[s] * 4); rot(v, 0, T, 0, 0, -F.th * k, 0); x += v[0]; y += v[1]; z += v[2]; const kx = x - hx, ky = y - hy, kz = z - hz; qmul(T, 4, T, 0, q, KNEE[s] * 4); rot(v, 0, T, 4, 0, -F.sh * k, 0); x += v[0]; y += v[1]; z += v[2]; qmul(f.q, 0, T, 4, q, ANK[s] * 4);
      // the way the knee points: off the line from hip to ankle (a straight leg: the way the thigh faces)
      const ax = x - hx, ay = y - hy, az = z - hz, L = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1), n0 = ax * L, n1 = ay * L, n2 = az * L, d = kx * n0 + ky * n1 + kz * n2, px = kx - n0 * d, py = ky - n1 * d, pz = kz - n2 * d, l = Math.sqrt(px * px + py * py + pz * pz); rot(v, 0, T, 0, 0, 0, 1);
      const d2 = v[0] * n0 + v[1] * n1 + v[2] * n2, qx = v[0] - n0 * d2, qy = v[1] - n1 * d2, qz = v[2] - n2 * d2, m = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz) || 1), w = ss(0.12 * k, 0.7 * k, (px * qx + py * qy + pz * qz) * m), lq = (1.0001 - w) * m, li = l > 1e-6 ? w / l : 0; f.k[0] = px * li + qx * lq; f.k[1] = py * li + qy * lq; f.k[2] = pz * li + qz * lq;
      // (a pitcher's leg, thrown up to his chest, is for the ball field: low = how high over the floor this foot goes at the most)
      const low = this.base.low, up = y - this.ankleH;
      if (low > 0 && up > 0) { y = this.ankleH + low * (1 - Math.exp(-up / low)); rot(v, 0, f.q, 0, 0, 0, 1); const h = Math.hypot(v[0], v[2]) || 1, p = Math.asin(clamp(v[1], -1, 1)), d = p > 0 ? p - 0.45 * (1 - Math.exp(-p / 0.45)) : 0; if (d > 0) pre(f.q, 0, v[2] / h * d, 0, -v[0] / h * d); }
      f.a[0] = x + sg * wide; f.a[1] = y; f.a[2] = z * stride;
    }
  }
  /** a foot as it is held now: its pitch and heading, the lowest point of the sole under the ankle */
  _hold(f, s) {
    const v = this.v, q = f.q, Z = this.sole, A = this.ankleH; rot(v, 0, q, 0, 0, 0, 1); f.pit = Math.asin(clamp(-v[1], -1, 1)); f.psi = 2 * Math.atan2(q[1], q[3]); rot(v, 0, q, 0, 0, -A, Z.hz); let low = v[1]; rot(v, 0, q, 0, 0, -A, Z.bz); if (v[1] < low) low = v[1]; rot(v, 0, q, 0, 0, -A * 0.9, this.toe[s] ? Z.bz : Z.tz); if (v[1] < low) low = v[1]; f.low = low;
    // the footprint it belongs to: where it would lie if it were put down flat (it rolls over the ball, or over the heel)
    f.pz = f.pit < 0 ? Z.hz : Z.bz; rot(v, 0, q, 0, 0, -A, f.pz); f.ox = Math.sin(f.psi) * f.pz - v[0]; f.oz = Math.cos(f.psi) * f.pz - v[2];
  }
  /** where the clip itself puts the feet, without what is left of the movement before it: a step of his own goes there */
  _homes(c) { this._feetWant(c); for (let s = 0; s < 2; s++) { const f = this.feet[s]; this._hold(f, s); f.px = f.a[0] - f.ox; f.py = f.a[2] - f.oz; f.pa = f.psi; } }
  /** begins a step of his own */
  _step(f, s, T) { f.mode = STEP; f.t = 0; f.T = T; f.sx = f.x; f.sz = f.z; f.sa = f.ang; f.sh = f.h; f.air = f.h > 0.12 * this.big; this.lastStep = s; const R = this.rA; this._goal(f, T, R); const d = Math.hypot(R[0] - f.x, R[1] - f.z) / this.s; f.high = clamp(0.24 + 0.075 * d / this.big, 0.24, 0.85) * this.big; f.far = clamp(d / (3.5 * this.big)); if (!f.air) f.vx = f.vz = f.va = 0; }
  /** the footprint a foot will belong to in `a` seconds (world) */
  _goal(f, a, R) { this._ahead(a, R); const c = Math.cos(R[2]), s = Math.sin(R[2]), S = this.s, x = R[0] + (f.px * c + f.py * s) * S, z = R[1] + (-f.px * s + f.py * c) * S; R[0] = x; R[1] = z; R[2] += f.pa; }

  /** feet stand where they came down; in the air they go where the clip (or the next step) wants them; the hips give if a leg is too short; the legs follow */
  _feet(o, dt) {
    const F = this.feet, v = this.v, R = this.rA, t = this.base, c = t.clip, S = this.s, big = this.big, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), W = this.way, end = W !== null && W.ending === true, b = this.blow, aim = b !== null && b.go === true, loco = c.speed !== 0, known = c.feet[0].length + c.feet[1].length > 0, spd = t.rate * t.speed || 1, vel = Math.hypot(this.vx, this.vz) / S, lim = (end ? 0.3 : aim ? 0.55 : this.turn ? 0.6 : 0.95) * big, alim = end || this.turn ? 0.22 : 0.55, high = !!c.m.high;
    for (let s = 0; s < 2; s++) {
      const f = F[s], m = t.mirror ? 1 - s : s; this._hold(f, s); f.fx = f.a[0] - f.ox; f.fz = f.a[2] - f.oz; if (this.unrest <= 0) { f.px = f.fx; f.py = f.fz; f.pa = f.psi; } f.wh = f.a[1] + f.low; f.wx = this.x + (f.fx * cy + f.fz * sy) * S; f.wz = this.z + (-f.fx * sy + f.fz * cy) * S; f.wa = f.psi + this.yaw;
      f.want = known && c.stands(m, t.t); const up = c.untilUp(m, t.t), dn = c.untilDown(m, t.t); f.up = up < 0 ? 9 : up / spd; f.down = dn < 0 ? 0.35 : dn / spd; f.fl = this.floor ? (this.floor(f.mode < 0 ? f.wx : f.x, f.mode < 0 ? f.wz : f.z) - this.y) / S : 0;
      if (this.cut || f.mode < 0) { f.mode = f.want ? PLANTED : SWING; f.by = t; f.sx = f.sz = f.sa = f.ho = 0; f.t = 0; f.T = 0.3; f.x = f.lx = f.wx; f.z = f.lz = f.wz; f.ang = f.la = f.wa; f.h = Math.max(0, f.wh); f.vx = f.vz = f.va = 0; }
      this._goal(f, 0.24, R); f.bad = f.mode === PLANTED ? Math.max(Math.hypot(R[0] - f.lx, R[1] - f.lz) / S / lim, Math.abs(wrapA(R[2] - f.la)) / alim) : 0;
    }
    const turn = this.turn ? wrapA(this.turn.to - this.yaw) : aim ? b.ma : 0, first = Math.abs(turn) > 0.25 && this.lastStep < 0 ? (turn > 0 ? 0 : 1) : F[0].bad > F[1].bad ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? first : 1 - first, f = F[s], g = F[1 - s], x0 = f.x, z0 = f.z, a0 = f.ang; f.tw = 0;
      if (f.mode === SWING) {
        if (!f.want) { f.by = t; f.t += dt; const u = 1 - smoother(f.t / f.T); f.x = f.wx + f.sx * u; f.z = f.wz + f.sz * u; f.ang = f.wa + f.sa * u; f.h = Math.max(f.fl, f.wh + f.ho * u); if (f.up0) { const c = f.fl + 0.42 * big * Math.sin(Math.PI * Math.pow(clamp(f.t / f.T), 0.8)); if (f.h < c) f.h = c; } }
        else if (f.by === t || (f.h < 0.15 * big && Math.hypot(f.wx - f.x, f.wz - f.z) < 0.5 * big * S)) { if (f.by === t) { const u = 1 - smoother((f.t + dt) / f.T); f.x = f.wx + f.sx * u; f.z = f.wz + f.sz * u; f.ang = f.wa + f.sa * u; } f.mode = PLANTED; f.lx = f.x; f.lz = f.z; f.la = f.ang; }
        else this._step(f, s, clamp(f.T - f.t, 0.16, 0.36));      // (it is still in the air, but what he does now wants it on the floor)
      }
      if (f.mode === PLANTED) {
        const gone = Math.hypot(f.lx - f.wx, f.lz - f.wz) / S;
        if (!f.want && !(f.down < 0.13 && gone > 0.5 * big)) { f.up0 = f.by === t ? 0 : 1; f.mode = SWING; f.by = t; f.t = 0; f.T = Math.max(0.12, f.down); f.sx = f.lx - f.wx; f.sz = f.lz - f.wz; f.sa = wrapA(f.la - f.wa); f.ho = f.h - f.wh; }
        else { f.x = f.lx; f.z = f.lz; f.ang = f.la; f.h = high ? Math.max(f.fl, f.wh) : f.fl; if (f.want && !loco && f.bad > 1 && f.up > 0.24 && (g.mode === PLANTED || (g.mode === STEP && g.t > 0.84 * g.T))) { const d = Math.hypot(f.wx - f.lx, f.wz - f.lz) / S / big; this._step(f, s, (end ? clamp(W.time * (g.bad > 1 ? 0.62 : 0.96), 0.2, 0.36) : clamp(0.24 + 0.018 * d + 0.05 * Math.abs(wrapA(f.wa - f.la)), 0.24, 0.42) * (1 - 0.35 * clamp(vel / 18)))); } }
      }
      if (f.mode === STEP) {
        if (!f.want && !end && f.t > 0.4 * f.T && f.down > 0.1) { f.mode = SWING; f.by = t; f.t = 0; f.T = Math.max(0.12, f.down); f.sx = f.x - f.wx; f.sz = f.z - f.wz; f.sa = wrapA(f.ang - f.wa); f.ho = f.h - f.wh; }
        else {
          f.t += dt; const u = clamp(f.t / f.T), e = f.air ? u : clamp((u - 0.1) / 0.86), e2 = e * e, h1 = e2 * (3 - 2 * e), h0 = 1 - h1, hv = (e2 * e - 2 * e2 + e) * f.T; this._goal(f, (1 - u) * f.T, R); f.x = f.sx * h0 + R[0] * h1 + f.vx * hv; f.z = f.sz * h0 + R[1] * h1 + f.vz * hv; f.ang = f.sa + wrapA(R[2] - f.sa) * h1 + f.va * hv;
          f.h = f.fl + f.sh * (1 - smooth(u)) + f.high * (f.air ? 0.35 : 1) * 0.5 * (1 - Math.cos(TAU * Math.pow(u, 0.85))); const fwd = clamp(((R[0] - f.sx) * Math.sin(R[2]) + (R[1] - f.sz) * Math.cos(R[2])) / S / (3 * big), -1, 1), land = ss(0.4, 0.72, u) * (1 - ss(0.86, 1, u)); f.tw = f.far * ((f.air ? 0 : 0.3 * (1 - Math.cos(TAU * clamp(u / 0.62)))) - 0.3 * Math.max(0, fwd) * land + 0.35 * Math.max(0, -fwd) * land);
          if (u >= 1) { f.mode = PLANTED; f.lx = f.x; f.lz = f.z; f.la = f.ang; f.h = f.fl; f.tw = 0; this.landed = this.time; }
        }
      }
      if (f.mode !== STEP && dt > 0) { f.vx = (f.x - x0) / dt; f.vz = (f.z - z0) / dt; f.va = wrapA(f.ang - a0) / dt; }
    }
    if (F[0].mode === PLANTED && F[1].mode === PLANTED && F[0].bad < 1 && F[1].bad < 1) this.lastStep = -1;
    // the weight goes over the foot that stays while the other one steps
    let hx = 0, hz = 0; for (let s = 0; s < 2; s++) { const f = F[s], g = F[1 - s]; if (f.mode !== STEP || f.air) continue; const k = 1 - ss(0.45, 1, f.t / f.T), dx = (g.x - this.x) / S, dz = (g.z - this.z) / S; hx += (dx * cy - dz * sy - o.p[0]) * 0.34 * k; hz += (dx * sy + dz * cy - o.p[2]) * 0.12 * k; } follow(this.sh, 0, clamp(hx, -1.1 * big, 1.1 * big), 0.06, dt); follow(this.sh, 2, clamp(hz, -0.8 * big, 0.8 * big), 0.06, dt); o.p[0] += this.sh[0]; o.p[2] += this.sh[2];
    let drop = 0; const L = this.leg * 0.9965, off = this.off;
    for (let s = 0; s < 2; s++) {
      const f = F[s], da = wrapA(f.ang - f.wa); if (da) { pre(f.q, 0, 0, da, 0); const ca = Math.cos(da * 0.7), sa = Math.sin(da * 0.7), x = f.k[0], z = f.k[2]; f.k[0] = x * ca + z * sa; f.k[2] = -x * sa + z * ca; } if (f.mode !== PLANTED && f.extra) { const k = f.t / Math.min(0.2, f.T * 0.7); if (k >= 1) f.extra = 0; else f.tw += f.extra * (1 - smooth(k)); } if (f.tw) post(f.q, 0, f.tw, 0, 0); if (da || f.tw) this._hold(f, s);
      const dx = (f.x - this.x) / S, dz = (f.z - this.z) / S; f.a[0] = dx * cy - dz * sy + f.ox; f.a[2] = dx * sy + dz * cy + f.oz; f.a[1] = f.h - f.low; if (this.kickS === s) { const T = this.kickT, K = this.kick, w = this.kickW; if (T) rot(v, 0, f.q, 0, T[0], T[1], T[2]); else rot(v, 0, f.q, 0, 0, -this.ankleH * 0.5, this.sole.tz * 0.85); f.a[0] += (K[0] - v[0] - f.a[0]) * w; f.a[1] = Math.max(f.a[1] + (K[1] - v[1] - f.a[1]) * w, -f.low); f.a[2] += (K[2] - v[2] - f.a[2]) * w; }
      const near = f.mode === PLANTED ? 1 : f.mode === STEP ? ss(0.6, 1, f.t / f.T) : f.want || !loco ? 0 : 1 - ss(0, 0.14, f.down); if (near <= 0) continue; rot(v, 0, o.q, 0, off[HIP[s] * 3], off[HIP[s] * 3 + 1], off[HIP[s] * 3 + 2]); const x = o.p[0] + v[0], y = o.p[1] + v[1], z = o.p[2] + v[2]; if (f.mode === PLANTED) { f.extra = 0; this._heel(f, s, x, y, z, L); }
      const dh = Math.hypot(f.a[0] - x, f.a[2] - z), dy = y - f.a[1]; if (dy > 0) { const n = (dy - (dh < L ? Math.sqrt(L * L - dh * dh) : 0)) * near; if (n > drop) drop = n; }
    }
    this.kickS = -1; drop = Math.min(drop, 0.3 * L); this.drop = drop > this.drop ? this.drop + (drop - this.drop) * (1 - Math.exp(-dt * 45)) : Math.max(drop, this.drop * Math.exp(-dt * 9)); o.p[1] -= this.drop; this._fk(o, 0, 1); this._leg(o, 0, F[0]); this._leg(o, 1, F[1]); this._knees(o, F);
  }
  /** a leg that is too short for a foot behind him lifts its heel (over the ball) before the hips have to come down */
  _heel(f, s, hx, hy, hz, L) {
    let dx = f.a[0] - hx, dy = f.a[1] - hy, dz = f.a[2] - hz; const L2 = L * L; if (dx * dx + dy * dy + dz * dz <= L2) return; const fwd = dx * Math.sin(f.psi) + dz * Math.cos(f.psi), most = (0.9 - f.pit) * (1 - ss(0.04 * L, 0.22 * L, fwd)); if (most <= 0.01) return;
    const v = this.v, T = this.w8, q = f.q, A = this.ankleH, bz = this.sole.bz; rot(v, 0, q, 0, 0, -A, bz); const bx = f.a[0] + v[0], by = f.a[1] + v[1], z = f.a[2] + v[2]; let lo = 0, hi = most, ax = 0, ay = 0, az = 0;
    for (let i = 0; i < 7; i++) { const m = i === 6 ? hi : (lo + hi) / 2; T[0] = q[0]; T[1] = q[1]; T[2] = q[2]; T[3] = q[3]; post(T, 0, m, 0, 0); rot(v, 0, T, 0, 0, -A, bz); ax = bx - v[0]; ay = by - v[1]; az = z - v[2]; dx = ax - hx; dy = ay - hy; dz = az - hz; if (dx * dx + dy * dy + dz * dz > L2) lo = m; else hi = m; }
    f.a[0] = ax; f.a[1] = ay; f.a[2] = az; q[0] = T[0]; q[1] = T[1]; q[2] = T[2]; q[3] = T[3]; f.pit += hi; f.extra = hi;
  }
  /** knees go past each other, never through each other: where a slighter man's legs came together, both knees turn outwards about the line from hip to ankle */
  _knees(o, F) {
    const P = this.P, v = this.v, G = 1.5 * Math.abs(this.off[HIP[0] * 3]), kl = KNEE[0] * 3, kr = KNEE[1] * 3; rot(v, 0, this.Q, 0, 1, 0, 0); const l = Math.hypot(v[0], v[2]); if (l < 0.3) return; const ux = v[0] / l, uz = v[2] / l;
    for (let i = 0; i < 3; i++) {
      const dx = P[kl] - P[kr], dy = P[kl + 1] - P[kr + 1], dz = P[kl + 2] - P[kr + 2], a = dx * ux + dz * uz, x = G - a; if (x <= 0) return; const e = (x < 0.3 * G ? x * x / (0.6 * G) : x - 0.15 * G) * ss(0, 0.6, 1 - (dx * dx + dy * dy + dz * dz - a * a) / (2 * G * G)); if (e < 0.02) return;
      for (let s = 0; s < 2; s++) {
        const h = HIP[s] * 3, k = KNEE[s] * 3, j = ANK[s] * 3, f = F[s]; let nx = P[j] - P[h], ny = P[j + 1] - P[h + 1], nz = P[j + 2] - P[h + 2]; const d = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= d; ny *= d; nz *= d; const bx = P[k] - P[h], by = P[k + 1] - P[h + 1], bz = P[k + 2] - P[h + 2], t = bx * nx + by * ny + bz * nz, c = ux * nx + uz * nz, m = SGN[s] * 0.5 * e / Math.max(0.35, 1 - c * c);
        f.k[0] = bx - nx * t + (ux - nx * c) * m; f.k[1] = by - ny * t - ny * c * m; f.k[2] = bz - nz * t + (uz - nz * c) * m; this._leg(o, s, f);
      }
    }
  }
  _leg(o, s, f) {
    const v = this.v, P = this.P, Q = this.Q, H = HIP[s], K = KNEE[s], A = ANK[s], a = this.thigh, b = this.shin, off = this.off; rot(v, 0, Q, 0, off[H * 3], off[H * 3 + 1], off[H * 3 + 2]); const hx = P[0] + v[0], hy = P[1] + v[1], hz = P[2] + v[2];
    let x = f.a[0] - hx, y = f.a[1] - hy, z = f.a[2] - hz; const d0 = Math.sqrt(x * x + y * y + z * z) || 1e-6, d = clamp(soft(d0, a + b, 0.008), 0.33 * (a + b), a + b); x /= d0; y /= d0; z /= d0;
    let px = f.k[0], py = f.k[1], pz = f.k[2], e = px * x + py * y + pz * z; px -= x * e; py -= y * e; pz -= z * e; let l = Math.sqrt(px * px + py * py + pz * pz); if (l < 1e-4) { px = -x * z; py = -y * z; pz = 1 - z * z; l = Math.sqrt(px * px + py * py + pz * pz) || 1; } px /= l; py /= l; pz /= l;
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = x * ca + px * sa, uy = y * ca + py * sa, uz = z * ca + pz * sa, bx = px * ca - x * sa, by = py * ca - y * sa, bz = pz * ca - z * sa;      // (u: down the thigh, b: the way the knee faces, square to it)
    qaxes(Q, H * 4, -ux, -uy, -uz, bx, by, bz); qimul(o.q, H * 4, Q, 0, Q, H * 4); const fx = x * d - ux * a, fy = y * d - uy * a, fz = z * d - uz * a, phi = Math.acos(clamp((fx * ux + fy * uy + fz * uz) / b, -1, 1)), k = K * 4; o.q[k] = Math.sin(phi / 2); o.q[k + 1] = 0; o.q[k + 2] = 0; o.q[k + 3] = Math.cos(phi / 2);
    qmul(Q, k, Q, H * 4, o.q, k); qimul(o.q, A * 4, Q, k, f.q, 0); Q[A * 4] = f.q[0]; Q[A * 4 + 1] = f.q[1]; Q[A * 4 + 2] = f.q[2]; Q[A * 4 + 3] = f.q[3];
    P[H * 3] = hx; P[H * 3 + 1] = hy; P[H * 3 + 2] = hz; P[K * 3] = hx + ux * a; P[K * 3 + 1] = hy + uy * a; P[K * 3 + 2] = hz + uz * a; P[A * 3] = hx + x * d; P[A * 3 + 1] = hy + y * d; P[A * 3 + 2] = hz + z * d;
  }

  // -------------------------------------------------------------------------------------------------------------- breath, small unrest, leaning, flinching
  _life(o, dt) {
    const q = o.q, B = this.breath, big = this.big, L = this.life; B.ph += dt * B.rate; const u = B.ph - Math.floor(B.ph), b = (u < 0.4 ? smooth(u / 0.4) : 1 - smooth((u - 0.4) / 0.6)) * B.depth;      // (in: quicker, out: longer)
    pre(q, CHEST * 4, -0.02 * b, 0, 0); pre(q, SPINE * 4, 0.006 * b, 0, 0); pre(q, NECK * 4, 0.012 * b, 0, 0); pre(q, CLAV[0] * 4, 0, 0, 0.03 * b); pre(q, CLAV[1] * 4, 0, 0, -0.03 * b);
    this.nT += dt; const t = this.nT;
    if (L > 0) {
      const a = 0.013 * L; pre(q, SPINE * 4, noise(t * 0.33) * a, noise(t * 0.27 + 40) * a * 1.3, noise(t * 0.3 + 80) * a); pre(q, HEAD * 4, noise(t * 0.55 + 120) * a * 1.5, noise(t * 0.45 + 160) * a * 2, noise(t * 0.4 + 200) * a * 1.3);
      for (let s = 0; s < 2; s++) { pre(q, SH[s] * 4, noise(t * 0.4 + 240 + s * 40) * a * 1.4, 0, noise(t * 0.35 + 320 + s * 40) * a); post(q, HAND[s] * 4, noise(t * 0.7 + 400 + s * 40) * a * 2, 0, 0); }
      const h = this.base; if (h.wait > 0) { const w = Math.min(1, h.wait * 5) * 0.013, T = this.time * 9; for (let s = 0; s < 2; s++) pre(q, SH[s] * 4, noise(T + s * 30) * w, 0, noise(T + 60 + s * 30) * w); pre(q, CHEST * 4, noise(T * 0.8 + 100) * w, 0, 0); }      // (at the top of a blow he waits, trembling)
    }
    // he looks where he is going to turn, and leans into getting away and out of stopping
    const S = this.leadS, ld = follow(S, 0, this.lead, 0.09, dt), ac = follow(S, 2, this.acc, 0.08, dt); if (Math.abs(ld) > 1e-4) { pre(q, SPINE * 4, 0, ld * 0.14, 0); pre(q, CHEST * 4, 0, ld * 0.16, -ld * 0.03); pre(q, NECK * 4, 0, ld * 0.2, 0); pre(q, HEAD * 4, 0, ld * 0.28, -ld * 0.05); }
    if (Math.abs(ac) > 1e-4) { o.p[2] += ac * 3.2 * big; pre(q, 0, ac * 0.55, 0, 0); pre(q, SPINE * 4, ac * 0.3, 0, 0); pre(q, HEAD * 4, -ac * 0.5, 0, 0); }
    // weight from side to side, and leaning (the hips go, the trunk stays over the feet)
    let lx = this.leanT[0], lz = this.leanT[1]; if (this.swayK) { lx += noise(t * 0.21 + 500) * 0.55 * this.swayK; lz += noise(t * 0.17 + 600) * 0.25 * this.swayK; } const X = follow(this.leanS, 0, lx, 0.16, dt), Z = follow(this.leanS, 2, lz, 0.16, dt);
    if (Math.abs(X) + Math.abs(Z) > 1e-4) { o.p[0] += X * 1.5 * big; o.p[2] += Z * 1.3 * big; o.p[1] -= (X * X + Z * Z) * 0.18 * big; pre(q, 0, Z * 0.1, 0, -X * 0.07); pre(q, SPINE * 4, Z * 0.1, 0, X * 0.03); pre(q, CHEST * 4, Z * 0.09, 0, -X * 0.06); pre(q, HEAD * 4, -Z * 0.12, 0, X * 0.1); }
    for (let i = 0; i < 2; i++) {      // a flinch: up in a twentieth of a second, down in half a second; the arms a little later than the trunk
      const f = this.fl[i]; if (!f[0]) continue; f[0] += dt; const T = f[0]; if (T > 1.8) { f[0] = 0; continue; } const a = f[1] * (T < 0.07 ? smooth(T / 0.07) : Math.exp(-(T - 0.07) / 0.24)), x = f[2], z = f[3], r = f[4], late = f[1] * (T < 0.12 ? smooth(T / 0.12) : Math.exp(-(T - 0.12) / 0.34));
      o.p[0] += x * 0.55 * a * big; o.p[2] += z * 0.75 * a * big; o.p[1] -= 0.45 * late * big; pre(q, 0, z * 0.05 * a, 0, -x * 0.05 * a); pre(q, SPINE * 4, z * 0.16 * a + 0.05 * a, r * 0.2 * a, -x * 0.12 * a); pre(q, CHEST * 4, z * 0.1 * a + 0.1 * a, r * 0.24 * a, -x * 0.1 * a); pre(q, NECK * 4, 0.16 * a, 0, 0); pre(q, HEAD * 4, -0.12 * a, -r * 0.3 * a, r * 0.12 * a);
      for (let s = 0; s < 2; s++) { const g = SGN[s], k = 1 + r * g * 0.6; pre(q, CLAV[s] * 4, 0, 0, g * 0.3 * a); pre(q, SH[s] * 4, -0.42 * late * k, 0, g * 0.2 * late); post(q, EL[s] * 4, -0.62 * late * k, 0, 0); }
    }
  }

  // -------------------------------------------------------------------------------------------------------------- eyes, then head, then body
  _gaze(o, dt) {
    const g = this.gaze, S = g.s, v = this.v, P = this.P, Q = this.Q, b = this.blow, own = g.want <= 0 && b !== null && b.look && b.target !== null && !b.track.done; if (g.want > 0) g.now = g.at; else if (own) g.now = b.target; const want = own ? 0.85 : g.want, rate = want > g.w ? 7 : 3.5; g.w += clamp(want - g.w, -dt * rate, dt * rate); this._fk(o, 0, 5);
    let ey = 0, ep = 0;
    if (g.w > 1e-3 && g.now) {
      // where the point is, seen from the eyes, in the frame of the chest; and where the face points by itself
      rot(v, 0, Q, HEAD * 4, 0, 1.9 * this.big, 0.8 * this.big); const c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = (g.now.x - this.x) / this.s, wz = (g.now.z - this.z) / this.s, dx = wx * c - wz * s - P[12] - v[0], dy = (g.now.y - this.y) / this.s - P[13] - v[1], dz = wx * s + wz * c - P[14] - v[2]; irot(v, 3, Q, CHEST * 4, dx, dy, dz);
      rot(v, 6, Q, HEAD * 4, 0, 0, 1); irot(v, 9, Q, CHEST * 4, v[6], v[7], v[8]); const L = Math.hypot(v[3], v[4], v[5]) || 1; let ty = Math.atan2(v[3], v[5]); const tp = -Math.asin(clamp(v[4] / L, -1, 1)), by = Math.atan2(v[9], v[11]), bp = -Math.asin(clamp(v[10], -1, 1));
      if (Math.abs(ty) > 2.6) ty = Math.sign(g.last || ty) * Math.min(2.6, Math.abs(ty));      // (right behind him: he does not flip from one shoulder to the other)
      let dY = clamp(ty, -2.2, 2.2) - by, dP = clamp(tp, -0.95, 0.95) - bp; if (Math.abs(dY - g.last) + Math.abs(dP - g.lastP) > 0.42 && dt > 0 && this.time - g.tb > 0.5) { g.blink = 1; g.tb = this.time; } g.last += (dY - g.last) * clamp(dt * 9); g.lastP += (dP - g.lastP) * clamp(dt * 9);
      dY *= g.w; dP *= g.w; const far = ss(0.35, 1.1, Math.abs(dY)) * g.body;
      // the head goes most of the way, the neck and the chest help when it is far; each a little later than the one before
      const hy = clamp(dY * (0.84 - 0.3 * far), -1.25, 1.25), cy = clamp(dY * 0.42 * far, -0.5, 0.5), hp = clamp(dP * 0.8, -0.65, 0.75), cp = clamp(dP - hp, -0.2, 0.35) * 0.6 * g.body; follow(S, 0, hy, 0.075, dt); follow(S, 2, hp, 0.08, dt); follow(S, 4, cy, 0.16, dt); follow(S, 6, cp, 0.18, dt); ey = dY - S[0] - S[4]; ep = dP - S[2] - S[6];
    } else { follow(S, 0, 0, 0.12, dt); follow(S, 2, 0, 0.12, dt); follow(S, 4, 0, 0.18, dt); follow(S, 6, 0, 0.18, dt); }
    if (Math.abs(S[4]) + Math.abs(S[6]) > 1e-4) { pre(o.q, SPINE * 4, S[6] * 0.4, S[4] * 0.4, 0); pre(o.q, CHEST * 4, S[6] * 0.6, S[4] * 0.6, 0); }
    if (Math.abs(S[0]) + Math.abs(S[2]) > 1e-4) { pre(o.q, NECK * 4, S[2] * 0.4, S[0] * 0.42, 0); pre(o.q, HEAD * 4, S[2] * 0.6, S[0] * 0.58, -S[0] * 0.08); }
    g.ex = clamp(ey, -0.55, 0.55) * g.w; g.ey = clamp(-ep, -0.42, 0.42) * g.w;
  }

  // -------------------------------------------------------------------------------------------------------------- the blow finds its place
  /** the striking point leaves the recorded path gradually and is at the target exactly at the mark; hips, knees and back bring the shoulder there, the arm does the rest */
  _blowBody(o) {
    const b = this.blow; this.strike = 0; if (!b) return; const k = b.track; if (k !== this.base) { this.blow = null; return; } if (b.throw || !b.target || b.head) return;
    const t = k.t, tm = b.tm, S = Math.max(0.16, (tm - b.top) * 0.95), w = (t <= tm ? smoother((t - tm + S) / S) : 1 - smoother((t - tm - 0.06) / 0.34)) * b.reach; if (w <= 0) return; const v = this.v, P = this.P, Q = this.Q, big = this.big, D = this.wp, N = this.rA, e = b.e;
    if (!b.set) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = (b.target.x - this.x) / this.s, wz = (b.target.z - this.z) / this.s; e[0] = wx * c - wz * s - b.C[0]; e[1] = (b.target.y - this.y) / this.s - b.C[1]; e[2] = wx * s + wz * c - b.C[2]; const l = Math.hypot(e[0], e[1], e[2]), m = 10 * big; if (l > m) { e[0] *= m / l; e[1] *= m / l; e[2] *= m / l; } if (k.met) b.set = true; }
    this._sample(k, t, this.tB); this._tip(b, this.tB, D); D[0] += e[0]; D[1] += e[1]; D[2] += e[2]; const D2 = this.wp2, q2 = this.sq2, h2 = HAND[1 - b.side]; if (b.both) { D2[0] = P[h2 * 3] + e[0]; D2[1] = P[h2 * 3 + 1] + e[1]; D2[2] = P[h2 * 3 + 2] + e[2]; }
    if (b.foot) { const f = this.feet[b.side]; this.kick[0] = D[0]; this.kick[1] = D[1]; this.kick[2] = D[2]; this.kickS = b.side; this.kickW = w; this.kickT = b.tip; o.p[0] += clamp(e[0] * 0.3 * w, -1.1 * big, 1.1 * big); o.p[2] += clamp(e[2] * 0.4 * w, -1.4 * big, 1.6 * big); f.up = 9; return; }
    this._tip(b, o, N); let mx = (D[0] - N[0]) * w, my = (D[1] - N[1]) * w, mz = (D[2] - N[2]) * w; const H = HAND[b.side] * 4, q = this.sq, T = b.tip || this.palm; q[0] = Q[H]; q[1] = Q[H + 1]; q[2] = Q[H + 2]; q[3] = Q[H + 3]; rot(v, 0, q, 0, T[0], T[1], T[2]);
    if (b.dip !== null) { const h = Math.hypot(v[0], v[2]) || 1e-6, a = (b.dip - Math.atan2(-v[1], h)) * w / 2, s = Math.sin(a) / h, q4 = this.aq; q4[0] = v[2] * s; q4[1] = 0; q4[2] = -v[0] * s; q4[3] = Math.cos(a); for (let c = 0; c < 4; c++) q4[4 + c] = q[c]; qmul(q, 0, q4, 0, q4, 4); rot(v, 0, q, 0, T[0], T[1], T[2]); }
    D[0] = N[0] + mx - v[0]; D[1] = N[1] + my - v[1]; D[2] = N[2] + mz - v[2];
    if (b.both) { for (let c = 0; c < 3; c++) D2[c] = P[h2 * 3 + c] + (D2[c] - P[h2 * 3 + c]) * w; for (let c = 0; c < 4; c++) q2[c] = Q[h2 * 4 + c]; }      // (the other hand goes along)
    // hips and knees first, then the bend of the back; the head stays on the target
    const lev = 6.5 * big, B = o.q, low = Math.min(o.p[1], this.off[1] * 0.4); o.p[0] += clamp(mx * 0.28, -1.2 * big, 1.2 * big); o.p[1] = Math.max(low, o.p[1] + clamp(my * 0.4, -3.2 * big, 0.5 * big)); o.p[2] += clamp(mz * 0.32, -1.2 * big, 1.6 * big); this._bend(B, clamp((-my * 0.42 + mz * 0.2) / lev, -0.4, 0.55), clamp(-mx * 0.3 / lev, -0.3, 0.3));
    const L = (this.upper + this.fore) * 0.955, i = SH[b.side] * 3;
    for (let n = 0; n < 6; n++) { this._fk(o, 0, 13); mx = D[0] - P[i]; my = D[1] - P[i + 1]; mz = D[2] - P[i + 2]; const l = Math.hypot(mx, my, mz), ov = l - L; if (ov <= 0) break; mx /= l; my /= l; mz /= l; o.p[0] += mx * ov * 0.5; o.p[1] = Math.max(low, o.p[1] + my * ov * 0.55); o.p[2] += mz * ov * 0.5; this._bend(B, clamp((mz * 0.5 - my * 0.4) * ov / lev, -0.2, 0.3), clamp(-mx * 0.45 * ov / lev, -0.15, 0.15)); }
    this.strike = w; this.strikeS = b.side;
  }
  _bend(q, x, z) { pre(q, SPINE * 4, x * 0.5, 0, z * 0.5); pre(q, CHEST * 4, x * 0.5, 0, z * 0.5); pre(q, HEAD * 4, -x * 0.55, 0, -z * 0.4); }

  // -------------------------------------------------------------------------------------------------------------- arms
  _arms(o, dt) {
    const P = this.P, Q = this.Q, v = this.v, W = this.W, E = this.E, T = this.tool, q4 = this.aq, X = this.tipT, S4 = this.want; let dirty = 0, exact = 0;
    for (let s = 0; s < 2; s++) for (let c = 0; c < 3; c++) { W[s * 3 + c] = P[HAND[s] * 3 + c]; E[s * 3 + c] = P[EL[s] * 3 + c]; }
    if (this.lift > 0.02) for (let s = 0; s < 2; s++) { const y = W[s * 3 + 1] - this.lift, k = 1 - smooth((y / this.big - 1.6) / 2.4); if (k > 0) W[s * 3 + 1] -= Math.min(this.lift, Math.max(0, W[s * 3 + 1] - 0.55 * this.big)) * k; }
    if (this.odd) this._touch(o, W); for (let s = 0; s < 2; s++) { this._keepOut(W, s * 3, 0.62 * this.armR); this._keepOut(E, s * 3, 0.55 * this.armR); }
    if (this.strike > 0) { const s = this.strikeS, h = HAND[s] * 4; for (let c = 0; c < 3; c++) W[s * 3 + c] = this.wp[c]; for (let c = 0; c < 4; c++) Q[h + c] = this.sq[c]; dirty |= 1 << s; exact |= 1 << s; if (this.blow.both) { const o2 = 1 - s, h2 = HAND[o2] * 4; for (let c = 0; c < 3; c++) W[o2 * 3 + c] = this.wp2[c]; for (let c = 0; c < 4; c++) Q[h2 + c] = this.sq2[c]; dirty |= 1 << o2; } }
    for (let s = 0; s < 2; s++) {
      const g = this.goal[s], h = HAND[s] * 4; g.w += clamp(g.want - g.w, -g.rate * dt * 0.8, g.rate * dt);
      if (g.w > 0 && g.at) {
        const w = smooth(g.w), c = Math.cos(this.yaw), d = Math.sin(this.yaw), wx = (g.at.x - this.x) / this.s, wz = (g.at.z - this.z) / this.s; let x = wx * c - wz * d, y = (g.at.y - this.y) / this.s, z = wx * d + wz * c; if (g.q) { q4[0] = 0; q4[1] = Math.sin(-this.yaw / 2); q4[2] = 0; q4[3] = Math.cos(-this.yaw / 2); v[12] = g.q.x; v[13] = g.q.y; v[14] = g.q.z; v[15] = g.q.w; qmul(q4, 4, q4, 0, v, 12); qto(Q, h, q4, 4, w); }
        if (!g.wrist) { rot(v, 0, Q, h, this.palm[0], this.palm[1], this.palm[2]); x -= v[0]; y -= v[1]; z -= v[2]; } W[s * 3] += (x - W[s * 3]) * w; W[s * 3 + 1] += (y - W[s * 3 + 1]) * w; W[s * 3 + 2] += (z - W[s * 3 + 2]) * w; if (g.out) E[s * 3] += SGN[s] * g.out * w; if (g.pole) for (let c = 0; c < 3; c++) E[s * 3 + c] += g.pole[c] * w; if (g.elbow) for (let c = 0; c < 3; c++) E[s * 3 + c] += (P[SH[s] * 3 + c] + g.elbow[c] - E[s * 3 + c]) * w; dirty |= 1 << s; if (!g.wrist) exact |= 1 << s;
      }
      if (this.level[s] > 0) { this._level(s, this.level[s]); dirty |= 1 << s; }
    }
    if (this.carry && this.carry.w !== 0) dirty |= 1 << this._carry(this.carry);
    const main = T && T.m === 0 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? main : 1 - main; if (i === 1 && T && T.w > 0) { const m = HAND[T.m], w = smooth(T.w); if (T.q) { v[12] = T.q.x; v[13] = T.q.y; v[14] = T.q.z; v[15] = T.q.w; qmul(q4, 0, Q, m * 4, v, 12); qto(Q, HAND[s] * 4, q4, 0, w); } rot(v, 0, Q, m * 4, T.at[0], T.at[1], T.at[2]); rot(v, 3, Q, HAND[s] * 4, this.palm[0], this.palm[1], this.palm[2]); for (let c = 0; c < 3; c++) W[s * 3 + c] += (P[m * 3 + c] + v[c] - v[3 + c] - W[s * 3 + c]) * w; dirty |= 1 << s; exact |= 1 << s; }
      const a = HAND[s] * 3, h = HAND[s] * 4, e = EL[s] * 3, j = s * 3; if (!(dirty & (1 << s)) && Math.abs(W[j] - P[a]) + Math.abs(W[j + 1] - P[a + 1]) + Math.abs(W[j + 2] - P[a + 2]) + 0.5 * (Math.abs(E[j] - P[e]) + Math.abs(E[j + 1] - P[e + 1]) + Math.abs(E[j + 2] - P[e + 2])) <= 1e-4) continue;
      if (!(exact & (1 << s))) { this._arm(o, s, W, j, E, j); continue; }
      // a point of the hand (the palm, the tip of the tool) has to be somewhere: a wrist cannot always turn as it is asked to, then the arm makes up for it
      const U = this.strike > 0 && s === this.strikeS ? this.blow.tip || this.palm : this.palm; for (let c = 0; c < 4; c++) S4[c] = Q[h + c]; rot(v, 0, Q, h, U[0], U[1], U[2]); for (let c = 0; c < 3; c++) X[c] = W[j + c] + v[c]; this._arm(o, s, W, j, E, j);
      for (let n = 0; n < 4; n++) { rot(v, 0, Q, h, U[0], U[1], U[2]); let d = 0; for (let c = 0; c < 3; c++) { const r = X[c] - P[a + c] - v[c]; W[j + c] += r; d += Math.abs(r); } if (d < 0.02) break; for (let c = 0; c < 4; c++) Q[h + c] = S4[c]; this._arm(o, s, W, j, E, j); }
    }
    if (T) { T.w += clamp(T.want - T.w, -T.rate * dt, T.rate * dt); if (T.want === 0 && T.w <= 0) this.tool = null; }
  }
  /** hands that touch each other or the head on the recorded body touch on this one too, however wide its shoulders are */
  _touch(o, W) {
    const F = this.fit[this.kind], C = F.c, k = F.k, q = o.q, v = this.v, A = this.ca, B = this.cq; B[8] = B[9] = B[10] = 0; B[11] = 1; A[6] = A[7] = A[8] = 0;
    for (let b = 3; b < 13; b++) { const p = PARENT[b], i = b * 3, j = p * 3; rot(A, i, B, p * 4, C[i] * k, C[i + 1] * k, C[i + 2] * k); A[i] += A[j]; A[i + 1] += A[j + 1]; A[i + 2] += A[j + 2]; qmul(B, b * 4, B, p * 4, q, b * 4); }
    const L = HAND[0] * 3, R = HAND[1] * 3, hh = Math.hypot(A[L] - A[R], A[L + 1] - A[R + 1], A[L + 2] - A[R + 2]) / this.big; rot(v, 0, B, HEAD * 4, 0, 1.9 * this.big, 0.2 * this.big); const hx = A[12] + v[0], hy = A[13] + v[1], hz = A[14] + v[2];
    for (let s = 0; s < 2; s++) { const i = HAND[s] * 3, hd = Math.hypot(A[i] - hx, A[i + 1] - hy, A[i + 2] - hz) / this.big, w = Math.max(1 - ss(1.4, 5, hh), 1 - ss(3, 5.5, hd)); if (w <= 0.001) continue; rot(v, 0, this.Q, CHEST * 4, A[i], A[i + 1], A[i + 2]); for (let c = 0; c < 3; c++) W[s * 3 + c] += (this.P[CHEST * 3 + c] + v[c] - W[s * 3 + c]) * w; }
  }
  /** a point (wrist, elbow) of radius r is kept out of the trunk */
  _keepOut(X, i, r) {
    const R = this.rings, n = R.length, P = this.P, Q = this.Q, v = this.v; let bx = 0, by = 0, bz = 0, ax = 0, ay = 0, az = 0, t = 0, k = 0;
    for (k = 0; k < n - 1; k++) { const a = R[k], b = R[k + 1]; rot(v, 0, Q, a[0] * 4, 0, a[1], 0); ax = P[a[0] * 3] + v[0]; ay = P[a[0] * 3 + 1] + v[1]; az = P[a[0] * 3 + 2] + v[2]; rot(v, 0, Q, b[0] * 4, 0, b[1], 0); bx = P[b[0] * 3] + v[0] - ax; by = P[b[0] * 3 + 1] + v[1] - ay; bz = P[b[0] * 3 + 2] + v[2] - az; t = ((X[i] - ax) * bx + (X[i + 1] - ay) * by + (X[i + 2] - az) * bz) / (bx * bx + by * by + bz * bz); if (t < 1) break; } if (k > n - 2) k = n - 2;
    const al = Math.hypot(bx, by, bz), over = t < 0 ? -t * al : t > 1 ? (t - 1) * al : 0, fade = t < 0 ? 1 - ss(0.35, 0.6, over / this.thigh) : t > 1 ? 1 - ss(0.04, 0.3, over / this.thigh) : 1; if (fade <= 0) return; const u = clamp(t), a = R[k], b = R[k + 1], q = (u < 0.5 ? a : b)[0] * 4, cx = ax + bx * t, cy = ay + by * t, cz = az + bz * t;
    irot(v, 0, Q, q, X[i] - cx, X[i + 1] - cy, X[i + 2] - cz); const w = lerp(a[2], b[2], u) + r, d = (v[2] > 0 ? lerp(a[3], b[3], u) : lerp(a[4], b[4], u)) + r, rho = Math.hypot(v[0] / w, v[2] / d), r0 = 1.16; if (rho >= r0 || rho < 1e-3) return; const g = lerp(1, (1 + (r0 - 1) * Math.exp((rho - r0) / (r0 - 1))) / rho, fade); rot(v, 3, Q, q, v[0] * g, v[1], v[2] * g); X[i] = cx + v[3]; X[i + 1] = cy + v[4]; X[i + 2] = cz + v[5];
  }
  /** turns a hand so that its palm looks exactly up (or down) */
  _level(s, w) { const Q = this.Q, h = HAND[s] * 4, v = this.v; rot(v, 0, Q, h, 0, 0, 1); const up = v[1] >= 0 ? 1 : -1, x = -v[2] * up, z = v[0] * up, l = Math.hypot(x, z), a = Math.atan2(l, Math.abs(v[1])) * w; if (l > 1e-5) pre(Q, h, x / l * a, 0, z / l * a); }
  /** two-bone arm: wrist to X, elbow near E, the hand keeps the turn it has in Q */
  _arm(o, s, X, i, E, j) {
    const P = this.P, Q = this.Q, v = this.v, S = SH[s], L = EL[s], H = HAND[s], a = this.upper, b = this.fore, sx = P[S * 3], sy = P[S * 3 + 1], sz = P[S * 3 + 2]; let x = X[i] - sx, y = X[i + 1] - sy, z = X[i + 2] - sz; const d0 = Math.hypot(x, y, z) || 1e-6, d = clamp(soft(d0, a + b, 0.03), Math.abs(a - b) + 0.09 * a, a + b); x /= d0; y /= d0; z /= d0;
    let px = E[j] - sx, py = E[j + 1] - sy, pz = E[j + 2] - sz, e = px * x + py * y + pz * z; px -= x * e; py -= y * e; pz -= z * e; const l = Math.hypot(px, py, pz), w = ss(0.025 * a, 0.17 * a, l); rot(v, 0, Q, S * 4, 0, 0, -1); e = v[0] * x + v[1] * y + v[2] * z; const qx = v[0] - x * e, qy = v[1] - y * e, qz = v[2] - z * e, lq = (1.0001 - w) / (Math.hypot(qx, qy, qz) || 1), li = l > 1e-6 ? w / l : 0; px = px * li + qx * lq; py = py * li + qy * lq; pz = pz * li + qz * lq; const lp = Math.hypot(px, py, pz) || 1; px /= lp; py /= lp; pz /= lp;
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = x * ca + px * sa, uy = y * ca + py * sa, uz = z * ca + pz * sa, bx = x * sa - px * ca, by = y * sa - py * ca, bz = z * sa - pz * ca;      // (u: down the upper arm, b: the way the elbow folds)
    qaxes(Q, S * 4, -ux, -uy, -uz, bx, by, bz); qimul(o.q, S * 4, Q, CLAV[s] * 4, Q, S * 4); const fx = x * d - ux * a, fy = y * d - uy * a, fz = z * d - uz * a, phi = Math.acos(clamp((fx * ux + fy * uy + fz * uz) / b, -1, 1));
    P[L * 3] = sx + ux * a; P[L * 3 + 1] = sy + uy * a; P[L * 3 + 2] = sz + uz * a; P[H * 3] = sx + x * d; P[H * 3 + 1] = sy + y * d; P[H * 3 + 2] = sz + z * d;
    // the hand's turn: 62% of the twist in the forearm, the bend in the wrist, all of it inside what a wrist can do
    const T = this.fq; T[0] = -Math.sin(phi / 2); T[1] = 0; T[2] = 0; T[3] = Math.cos(phi / 2); qmul(T, 4, Q, S * 4, T, 0); qimul(T, 8, T, 4, Q, H * 4); const mid = -SGN[s] * 1.35; let tw = 2 * Math.atan2(T[9], T[11]); while (tw < mid - Math.PI) tw += TAU; while (tw > mid + Math.PI) tw -= TAU; const tl = clamp(tw, mid - 1.75, mid + 1.75), t1 = tl * 0.62;
    T[12] = 0; T[13] = Math.sin(-tw / 2); T[14] = 0; T[15] = Math.cos(-tw / 2); qmul(T, 0, T, 8, T, 12); if (T[3] < 0) { T[0] = -T[0]; T[1] = -T[1]; T[2] = -T[2]; T[3] = -T[3]; } const sn = Math.hypot(T[0], T[1], T[2]), fa = sn < 1e-8 ? 2 : 2 * Math.atan2(sn, T[3]) / sn, wx = soften(T[0] * fa, -1.15, 1.25, 0.25), wz = soften(T[2] * fa, -0.6, 0.6, 0.25);
    const q = o.q, el = L * 4, ha = H * 4; q[el] = -Math.sin(phi / 2); q[el + 1] = 0; q[el + 2] = 0; q[el + 3] = Math.cos(phi / 2); post(q, el, 0, t1, 0); q[ha] = 0; q[ha + 1] = 0; q[ha + 2] = 0; q[ha + 3] = 1; post(q, ha, 0, -t1, 0); post(q, ha, wx, 0, wz); post(q, ha, 0, tl, 0); qmul(Q, el, Q, S * 4, q, el); qmul(Q, ha, Q, el, q, ha);
  }

  // -------------------------------------------------------------------------------------------------------------- onto the bones
  _write(o, dt) {
    const h = this.h, q = o.q, B = this.bones; this._faceIn(dt); h.apply(dt); let w = 1;
    if (this.takeBy < 0) { this.taken = Math.max(0, this.taken + this.takeBy * dt); w = smooth(this.taken); if (this.taken <= 0) { this.own = false; this.free = true; this.placed = false; this.takeBy = 0; this.base = null; this.blow = this.way = this.turn = null; this.over.length = 0; return; } } else this.taken = 1;
    const hp = B[0].position; if (w >= 1) hp.set(o.p[0], o.p[1], o.p[2]); else hp.set(lerp(hp.x, o.p[0], w), lerp(hp.y, o.p[1], w), lerp(hp.z, o.p[2], w));
    for (let b = 0; b < NB; b++) { const k = b * 4, r = B[b].quaternion; if (w >= 1) r.set(q[k], q[k + 1], q[k + 2], q[k + 3]); else { const s = r.x * q[k] + r.y * q[k + 1] + r.z * q[k + 2] + r.w * q[k + 3] < 0 ? -w : w, u = 1 - w; r.set(r.x * u + q[k] * s, r.y * u + q[k + 1] * s, r.z * u + q[k + 2] * s, r.w * u + q[k + 3] * s).normalize(); } }
    this._halves(); for (let s = 0; s < 2; s++) if (this.toe[s]) { const f = this.feet[s]; this.toe[s].rotation.x = -clamp(f.pit, 0, 0.9) * (f.mode === SWING ? 0.35 : 1); } this._cloth(o, dt); this._fingers(dt);
  }
  /** (people whose forearm has twist bones: the elbow only bends, all the turning is the hand's, and those bones share it out along the forearm) */
  _twist() { for (let s = 0; s < 2; s++) { const e = this.bones[EL[s]].quaternion, h = this.bones[HAND[s]].quaternion, l = Math.hypot(e.y, e.w); if (l < 1e-6) continue; const y = e.y / l, w = e.w / l, x = e.x, z = e.z, ey = e.y, ew = e.w, hx = h.x, hy = h.y, hz = h.z, hw = h.w; e.set(x * w + z * y, ey * w - ew * y, z * w - x * y, ew * w + ey * y); h.set(w * hx + y * hz, w * hy + y * hw, w * hz - y * hx, w * hw - y * hy); } }
  _halves() { if (this.fore2) this._twist(); const H = this.half, B = this.bones; for (let s = 0; s < 2; s++) { half(H.sh[s], B[SH[s]]); half(H.el[s], B[EL[s]]); half(H.hip[s], B[HIP[s]]); half(H.knee[s], B[KNEE[s]]); } }
  /** apron, belly, hair go on moving when the body stops */
  _cloth(o, dt) {
    const B = this.h.B, v = this.v, q = o.q, A = this.apron, V = this.lastV; if (this.cut) V[2] = 0; for (let s = 0; s < 2; s++) { rot(v, 0, q, HIP[s] * 4, 0, -1, 0); const p = Math.atan2(v[2], -v[1]), ap = s ? B.apronR : B.apronL; if (ap) ap.rotation.x = -clamp(spring(A, s * 2, Math.max(0, p) * 0.62 + Math.min(0, p) * 0.12, 60, 7, dt), -0.3, 1.5); }
    if (dt > 0) { const vy = (o.p[1] - V[0]) / dt, acc = clamp((vy - V[1]) / dt, -600, 600); V[0] = o.p[1]; if (V[2] === 1) { V[1] = vy; this.belly[1] -= acc * dt * 0.05; } else V[1] = 0; } if (B.belly) { spring(this.belly, 0, 0, 90, 6.5, dt); const r = B.belly.userData.restPos; if (r) B.belly.position.set(r.x, r.y + clamp(this.belly[0], -0.45, 0.45) * this.big, r.z); }
    if (this.hairB && dt > 0) { rot(v, 0, this.Q, HEAD * 4, 0, 0, 1); const y = Math.atan2(v[0], v[2]), p = Math.asin(clamp(v[1], -1, 1)), k = this.hair, vy = V[2] === 1 ? wrapA(y - V[3]) / dt : 0, vp = V[2] === 1 ? (p - V[4]) / dt : 0; V[3] = y; V[4] = p; spring(k, 0, clamp(-vy * 0.05, -0.5, 0.5), 110, 8, dt); spring(k, 2, clamp(vp * 0.05, -0.4, 0.4), 110, 8, dt); this.hairB.rotation.set(k[2], k[0], 0); } if (dt > 0) V[2] = 1;
  }
  /** fingers follow what was asked for, a held thing, or the clip's hand shapes */
  _fingers(dt) {
    const F = this.fingers; if (!F) return; const held = this.h.gripHold, r = 1 - Math.exp(-dt * 16);
    for (let s = 0; s < 2; s++) {
      const S = SIDES[s], now = this.gripNow[s], own = this.hands[S]; let a = 0; if (own) a = SHAPE[own] ?? 0; else if (held && held[s ? 'gripR' : 'gripL']) a = SHAPE.grip; else { const l = this._gripLayer(s) || this.base, g = l.clip.grip, K = g ? g[l.mirror ? SIDES[1 - s] : S] : null; if (K) { let i = 0; while (i < K.length - 1 && l.t >= K[i + 1][0]) i++; a = SHAPE[K[i][1]] ?? 0; } }
      const T = SH_A[a]; let d = 0; for (let c = 0; c < 8; c++) { const e = T[c] - now[c]; now[c] += e * r; d = Math.max(d, Math.abs(e)); } if (d < 2e-3) now.set(T);
      // an idle hand is never quite still: a slow stir runs through its fingers
      if (this.h.now < 2 && T[0] < 0.6) { const t = this.h.t * 0.6 + this.h.seed * 7 + s * 3; STIR.set(now); const n = noise1(t), m = noise1(t + 40); STIR[0] += 0.07 * n; STIR[1] += 0.09 * n; STIR[4] += 0.08 * m; STIR[5] += 0.06 * m; STIR[6] += 0.08 * m; curl(F[s], STIR); } else curl(F[s], now);
    }
  }
  _gripLayer(s) { for (let i = this.over.length - 1; i >= 0; i--) { const l = this.over[i]; if (l.w > 0.4 && l.mask[HAND[s]] > 0.5 && l.clip.grip) return l; } return null; }
  /** the face: what the clip says (mouth, brow, eyes wide), over it what the game says (mover.face), blinks and small darts of the eyes */
  _faceIn(dt) {
    const h = this.h, p = h.pose, g = this.gaze; if (!this.faceRig || !p) return; const N = this.faceNow, F = this.face; let c = this.base, m = 0, b = 0, e = 1; for (let i = 0; i < this.over.length; i++) { const l = this.over[i]; if (l.clip.face && l.w > 0.4) c = l; } const K = c.clip.face; if (K) { m = keyed(K.mouth, c.t, 0); b = keyed(K.brow, c.t, 0); e = keyed(K.eye, c.t, 1); }
    for (let i = 0; i < 2; i++) { const f = this.fl[i]; if (f[0]) { const a = f[1] * Math.exp(-f[0] / 0.7); e = Math.max(e, 1 + 0.55 * a); m = Math.max(m, 0.4 * a); b = Math.min(b, -0.6 * a); } }
    if (F.mouth !== null) m = F.mouth; if (F.brow !== null) b = F.brow; if (F.eye !== null) e = F.eye; const r = 1 - Math.exp(-dt * 26); N[0] += (m - N[0]) * r; N[1] += (b - N[1]) * r; N[2] += (e - N[2]) * r; p.mouth = N[0]; p.brow = N[1]; p.eye = N[2];
    p.lookX = g.ex / 0.6; p.lookY = g.ey / 0.5; this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.4 + this.rand() * 4.2; g.blink = N[2] > 1.25 ? 0 : 1; } if (g.blink > 0 && h.blink !== undefined) { h.blink = Math.max(h.blink, 1); g.blink = 0; } if (h.blinkT !== undefined) h.blinkT = 1e6;
    this.dartT -= dt; if (this.dartT < 0) { this.dartT = 0.35 + this.rand() * 1.3; if (h.dartTo) h.dartTo.set((this.rand() - 0.5) * 0.13, (this.rand() - 0.5) * 0.08); } if (h.dartT !== undefined) h.dartT = 1e6;
  }
}

function half(b, j) { if (b) { const r = b.userData.rest; if (r) b.quaternion.copy(r).slerp(j.quaternion, 0.5); } }
/** a value between keys [[t, v], ...] */
function keyed(K, t, or) { if (!K || !K.length) return or; let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; if (!b || t <= a[0]) return a[1]; return a[1] + (b[1] - a[1]) * smooth((t - a[0]) / (b[0] - a[0])); }
/** left becomes right, in place */
const PAIR = [0, 1, 2, 3, 4, 9, 10, 11, 12, 5, 6, 7, 8, 16, 17, 18, 13, 14, 15];
function flip(o) { const q = o.q; o.p[0] = -o.p[0]; o.root[0] = -o.root[0]; o.root[2] = -o.root[2]; for (let b = 0; b < NB; b++) { const k = PAIR[b]; if (k < b) continue; const i = b * 4, j = k * 4; if (i === j) { q[i + 1] = -q[i + 1]; q[i + 2] = -q[i + 2]; continue; } const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; q[i] = q[j]; q[i + 1] = -q[j + 1]; q[i + 2] = -q[j + 2]; q[i + 3] = q[j + 3]; q[j] = x; q[j + 1] = -y; q[j + 2] = -z; q[j + 3] = w; } }

/** points to walk through, the corners rounded; at(s, out) writes x, z and keeps the direction in dx, dz */
function smoothPath(x, z, points, round) {
  const p = [[x, z], ...points.map((q) => (Array.isArray(q) ? q : [q.x, q.z]))], r = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(round, l0 * 0.45, l1 * 0.45); if (d < 0.05) { r.push(b); continue; } const s = [b[0] + (a[0] - b[0]) * d / l0, b[1] + (a[1] - b[1]) * d / l0], e = [b[0] + (c[0] - b[0]) * d / l1, b[1] + (c[1] - b[1]) * d / l1]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; r.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } } if (p.length > 1) r.push(p[p.length - 1]);
  const L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); let k = 0;
  const o = { len: L[L.length - 1], dx: 0, dz: 1, at(s, out) { while (k > 0 && s < L[k]) k--; while (k < L.length - 2 && s > L[k + 1]) k++; const a = r[k], b = r[k + 1] || a, d = (L[k + 1] ?? L[k]) - L[k], t = d > 1e-6 ? clamp((s - L[k]) / d) : 0; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; if (d > 1e-6) { o.dx = (b[0] - a[0]) / d; o.dz = (b[1] - a[1]) / d; } } }; return o;
}
export { qmul, qimul, rot, irot, pre, post, qto };
