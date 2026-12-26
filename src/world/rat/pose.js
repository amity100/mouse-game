// TOPO's pose: about a hundred numbers that say everything about his body at one moment. Every frame a state (acts.js) or the gait
// (gait.js) writes a whole pose; rat.js turns it into bones. Angles are radians, lengths are HIS units (his size in the game multiplies them).
// His own space: +z = where the nose points, +x = his LEFT, floor y = 0.
import { clamp, lerp, smooth, ease, TAU } from '../../engine/util.js';

export const POSE_KEYS = [
  // ---- trunk
  'hipY', 'hipX', 'hipZ',                                   // the hips: height (0.5 = standing), shifted sideways / forward
  'pitch', 'roll', 'yaw', 'squash', 'long', 'wide',         // everything, feet included, turned about the floor under him; squash < 1: flat and wide; long: stretched along his length; wide < 1: thin (a gap)
  'rx', 'ry', 'rz', 'up',                                   // the body (not the planted feet) turned about its own middle, and lifted
  'pelvis', 'lean', 'lo', 'ch',                             // pitch of the pelvis (- = tucked under); the arch of the back (+ = a cat's back); extra bend at the loins / the chest
  'twist', 'sway',                                          // the back bent sideways (+ = head to his left); wrung along its length
  'headP', 'headY', 'headR', 'hs', 'nz', 'nk',              // the head: nose down +, to his left +, tilt. hs = 1: seen from the floor (steady, whatever the body does), 0: seen from the chest. nz: neck stretched out, nk: neck raised (the head stays level)
  // ---- forelegs: by angle (ika = 0) or by where the paw is (ika = 1: offsets from its place on the floor, ...p = wrist lifted, ...w = turned out)
  'aLp', 'aLa', 'aLe', 'aLt', 'aRp', 'aRa', 'aRe', 'aRt', 'gripL', 'gripR', 'ika', 'pLx', 'pLy', 'pLz', 'pLp', 'pLw', 'pRx', 'pRy', 'pRz', 'pRp', 'pRw',
  // ---- hind legs, the same way (ik)
  'lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa', 'ik', 'fLx', 'fLy', 'fLz', 'fLp', 'fLw', 'fRx', 'fRy', 'fRz', 'fRp', 'fRw',
  'fs',                                                     // 1: paws and feet are carried round with the body (rx, ry, rz) instead of standing on the floor
  // ---- face
  'earB', 'earS', 'earY', 'earL', 'earR',                   // ears: folded back, spread, turned (dish outwards +), and each one's own fold
  'eye', 'squint', 'lidL', 'lidR', 'pupil', 'lookX', 'lookY',          // eye: 1 = open, 1.5 = as wide as they go, 0 = shut; lid: one eye shut on purpose; lookX: to his left
  'brow', 'browA', 'mouth', 'smile', 'pad', 'cheek', 'tongue', 'nose', 'whis', 'bite',          // brow: + angry, - worried / astonished; browA: raised; pad: snarl; cheek: puffed; nose: twitching; whis: whiskers forward
  // ---- the wedge of cheese in the space of his head, and the paws on it (h = 1)
  'chRx', 'chRy', 'chRz', 'chX', 'chY', 'chZ', 'hL', 'hR', 'gLx', 'gLy', 'gLz', 'gRx', 'gRy', 'gRz', 'wristL', 'wristR', 'mL', 'mR',          // mL, mR = 1: the paw is on his own face, at gL / gR counted from the head's joint
  // ---- tail and breath
  'tailUp', 'tailW', 'tailC', 'tailS', 'tailK',             // tail: raised, whipping with the stride, curled, swung to his left, stiffness
  'breath', 'pant',                                         // how deep, how fast he breathes
];
const N = POSE_KEYS.length, K = POSE_KEYS;
const DEF = { squash: 1, long: 1, wide: 1, eye: 1, hipY: 0.5, ik: 1, ika: 1, breath: 1 };
export function makePose() { const p = {}; for (let i = 0; i < N; i++) p[K[i]] = DEF[K[i]] ?? 0; return p; }
export function copyPose(a, b) { for (let i = 0; i < N; i++) a[K[i]] = b[K[i]]; return a; }
export function mixPose(out, a, b, t) { for (let i = 0; i < N; i++) { const k = K[i]; out[k] = a[k] + (b[k] - a[k]) * t; } return out; }

// ------------------------------------------------------------------------------------------------ building blocks
/** all four on the floor, at ease: every pose starts from this (it resets everything) */
export function stand(p) {
  for (let i = 0; i < N; i++) p[K[i]] = 0;
  p.squash = 1; p.long = 1; p.wide = 1; p.eye = 1; p.hipY = 0.5; p.ik = 1; p.ika = 1; p.breath = 1; p.tailUp = 0.1; p.nk = 0.42; p.pupil = 0; p.tailK = 1; tuck(p, 0.3); return p;
}
/** forelegs folded up against the chest (what they do when they are not on the floor and hold nothing) */
export function tuck(p, k = 1) { p.aLp = 0.75 * k; p.aLa = 0.12; p.aLe = 1.75 * k; p.aLt = 0; p.aRp = 0.75 * k; p.aRa = 0.12; p.aRe = 1.75 * k; p.aRt = 0; }
/** both forepaws at once. x: outwards, y: up, z: forwards of their place on the floor; a: wrist lifted, w: turned out */
export function paws(p, x, y, z, a = 0, w = 0) { p.pLx = x; p.pRx = -x; p.pLy = p.pRy = y; p.pLz = p.pRz = z; p.pLp = p.pRp = a; p.pLw = p.pRw = w; }
/** both hind feet at once, the same way */
export function hinds(p, x, y, z, a = 0, w = 0) { p.fLx = x; p.fRx = -x; p.fLy = p.fRy = y; p.fLz = p.fRz = z; p.fLp = p.fRp = a; p.fLw = p.fRw = w; }
/** standing on his hind legs, forepaws free (k: 0..1). h: how tall (1 = legs straight; below 0.5 he SITS: down on his haunches, the round of his belly on the floor, the feet out in front of it) */
export function tall(p, k = 1, h = 0.8) {
  p.hipY = lerp(p.hipY, 0.42 + 0.22 * h, k); p.hipZ = lerp(p.hipZ, 0.1, k); p.pelvis = lerp(p.pelvis, -1.26, k); p.lean = lerp(p.lean, 0.16, k); p.ch = lerp(p.ch, 0.1, k); p.nk = lerp(p.nk, 0.1, k); p.ika *= 1 - smooth(k * 1.6); tuck(p, k); p.tailUp = lerp(p.tailUp, -0.02, k);
  const s = k * smooth((0.75 - h) / 0.3); if (s > 0) { p.hipY -= 0.2 * s; p.fLz += 0.14 * s; p.fRz += 0.14 * s; p.fLx += 0.08 * s; p.fRx -= 0.08 * s; }
}
/** the wedge gripped crosswise in his teeth: both ends stick out past his cheeks, so that the player behind him still sees the prize */
export function carry(p, bounce = 0) {
  p.chX = 0.008; p.chY = -0.086 + bounce * 0.003; p.chZ = 0.285; p.chRx = 0.1; p.chRy = 1.5; p.chRz = 0.03; p.bite = 1;
  p.hL = 0; p.hR = 0; p.gLx = 0; p.gLy = 0; p.gLz = 0; p.gRx = 0; p.gRy = 0; p.gRz = 0; p.wristL = 0; p.wristR = 0;
}
/** sitting up, the wedge held under his chin in both forepaws */
export function clutch(p, x = 0, y = -0.2, z = 0.27) {
  p.chX = x; p.chY = y; p.chZ = z; p.chRx = -0.75; p.chRy = 1.5; p.chRz = 0; p.bite = 0;
  p.hL = 1; p.hR = 1; p.gLx = 0; p.gLy = -0.035; p.gLz = 0.085; p.gRx = 0; p.gRy = -0.035; p.gRz = -0.1; p.wristL = 1; p.wristR = 1; p.gripL = 0.6; p.gripR = 0.6;
  tuck(p);
}
/** sitting up on his haunches (k: 0 = on all fours, 1 = bolt upright): hind feet stay where they are, forepaws leave the floor */
export function rear(p, k) {
  p.hipY = lerp(p.hipY, 0.335, k); p.hipZ = lerp(p.hipZ, 0.07, k); p.pelvis = lerp(p.pelvis, -1.12, k); p.lean = lerp(p.lean, 0.42, k);
  p.headP = p.headP + 0.78 * k * (1 - p.hs); p.ika = p.ika * (1 - smooth(k * 1.6)); tuck(p, k); p.tailUp = lerp(p.tailUp, 0, k);
}
/** flat on his belly, chin on the floor (k: 0..1): no higher than 0.24 of his size. Limbs: see acts.js. Writes the trunk, so call it after trunk() */
export function flatOut(p, k) {
  if (k <= 0) return p; const z = p.hipZ; copyTrunk(_f, p); trunk(p, -0.135, -0.125, 0.0, 0.03, 0.4); p.hipZ += z; for (const q of TRUNK) p[q] = _f[q] + (p[q] - _f[q]) * k;
  p.squash = lerp(p.squash, 0.4, k); p.wide = lerp(p.wide, 0.84, k); p.long = lerp(p.long, 0.8, k); p.nk = lerp(p.nk, -0.34, k); p.ch = lerp(p.ch, 0, k); p.headP = lerp(p.headP, -0.02, k); p.hs = lerp(p.hs, 1, k); return p;
}
const TRUNK = ['hipY', 'hipZ', 'pelvis', 'lean'], _f = {}, copyTrunk = (a, b) => { for (const q of TRUNK) a[q] = b[q]; };
/** a looping curve through evenly spaced values. u: 0..1 (any number) */
export function cyc(a, u) {
  const n = a.length; u = (u - Math.floor(u)) * n; const i = u | 0, f = u - i, p0 = a[(i + n - 1) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = a[(i + 2) % n];
  return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
}
/** a curve through timed keys [t0, v0, t1, v1, ...], eased from key to key */
export function track(a, t) {
  const n = a.length; if (t <= a[0]) return a[1]; if (t >= a[n - 2]) return a[n - 1];
  for (let i = 2; i < n; i += 2) if (t < a[i]) { const f = (t - a[i - 2]) / (a[i] - a[i - 2]); return a[i - 1] + (a[i + 1] - a[i - 1]) * f * f * (3 - 2 * f); }
  return a[n - 1];
}

// ------------------------------------------------------------------------------------------------ the back, seen from the side
export const BACK = { hip: 0.4, sh: 0.325, v: [0.07, 0.13, 0.02, 0.16, -0.035, 0.17, -0.13, 0.14], neck: [0.015, 0.18], nz0: 0.64 };          // (measured from the rig in rat.js)
export const SPLIT = [0.28, 0.36, 0.36];          // how the arch is shared between loins, back and chest
/**
 * Sets the trunk by what one sees: how high the hips are and how high the shoulders (offsets from standing), how much the back is
 * arched and how far the pelvis is tucked. zk: how much of the arch's shortening is taken by the hips (1: the head stays where it is).
 */
export function trunk(p, hip, sh, arch, tuckK = 0, zk = 0.75) {
  const V = BACK.v, a1 = tuckK, a2 = a1 + arch * SPLIT[0], a3 = a2 + arch * SPLIT[1], a4 = a3 + arch * SPLIT[2];
  const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2), c3 = Math.cos(a3), s3 = Math.sin(a3), c4 = Math.cos(a4), s4 = Math.sin(a4);
  const y3 = V[0] * c1 - V[1] * s1 + V[2] * c2 - V[3] * s2 + V[4] * c3 - V[5] * s3, z3 = V[0] * s1 + V[1] * c1 + V[2] * s2 + V[3] * c2 + V[4] * s3 + V[5] * c3;          // the chest's joint
  const wy = y3 + V[6] * c4 - V[7] * s4, wz = z3 + V[6] * s4 + V[7] * c4, D = Math.hypot(wy, wz), dy = BACK.sh + sh - BACK.hip - hip;
  const al = Math.atan2(wy, wz) - Math.asin(clamp(dy / D, -0.98, 0.98)), ny = y3 + BACK.neck[0] * c4 - BACK.neck[1] * s4, nz = z3 + BACK.neck[0] * s4 + BACK.neck[1] * c4;
  p.hipY = 0.5 * (1 + hip / BACK.hip); p.pelvis = al + tuckK; p.lean = arch; p.hipZ = zk * (BACK.nz0 - (ny * Math.sin(al) + nz * Math.cos(al)));
  return p;
}

// ------------------------------------------------------------------------------------------------ the old names (scenes that write a pose themselves start from these)
const _st = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
function stride(o, u, S, zF, zB, lift, toe, trail = 0) {
  u = ((u % 1) + 1) % 1;
  if (u < S) { const s = u / S; o[0] = lerp(zF, zB, s); o[1] = 0; o[2] = 0.12 * (1 - clamp(s * 4)) + toe * Math.pow(s, 2.2); return o; }
  const w = (u - S) / (1 - S);
  if (trail > 0) {
    const out = Math.sin(Math.PI * clamp(w / 0.52)), fwd = smooth(clamp((w - 0.3) / 0.7));
    o[0] = lerp(zB, zF, fwd) - trail * out; o[1] = lift * (0.8 * out + 0.5 * Math.sin(Math.PI * w)); o[2] = w < 0.22 ? lerp(toe, 2.6, smooth(w / 0.22)) : lerp(2.6, 0.12, smooth(clamp((w - 0.42) / 0.42))); return o;
  }
  o[0] = lerp(zB, zF, smooth(clamp((w - 0.1) / 0.9))) - (zF - zB) * 0.07 * Math.sin(Math.PI * clamp(w / 0.3)); o[1] = lift * Math.sin(Math.PI * Math.pow(w, 0.7)); o[2] = w < 0.22 ? lerp(toe, toe * 1.3, smooth(w / 0.22)) : lerp(toe * 1.3, 0.12, smooth(clamp((w - 0.22) / 0.5)));
  return o;
}
export const POSES = {
  run(p, ph, k = 1) {
    const u = ph / TAU, cs = (a) => Math.cos(TAU * (u - a)); stand(p);
    const FL = stride(_st[0], u, 0.27, 0.19, -0.2, 0.12, 0.85), FR = stride(_st[1], u - 0.1, 0.27, 0.19, -0.2, 0.12, 0.85), HL = stride(_st[2], u - 0.37, 0.27, 0.35, -0.3, 0.12, 1.2, 0.2), HR = stride(_st[3], u - 0.43, 0.27, 0.35, -0.3, 0.12, 1.2, 0.2);
    p.fLx = 0.03; p.fLz = HL[0] * k; p.fLy = HL[1]; p.fLp = HL[2]; p.fRx = -0.03; p.fRz = HR[0] * k; p.fRy = HR[1]; p.fRp = HR[2]; p.pLz = FL[0] * k + 0.03; p.pLy = FL[1]; p.pLp = FL[2]; p.pRz = FR[0] * k + 0.03; p.pRy = FR[1]; p.pRp = FR[2];
    p.lean = 0.2 + 0.36 * cs(0.38) * k; p.pelvis = -0.12 - 0.22 * cs(0.45) * k; p.hipY = 0.5 + 0.06 * cs(0.92) * k; p.hipZ = 0.02 * cs(0.7); p.squash = 1 + 0.02 * cs(0.75); p.sway = 0.06 * Math.sin(TAU * u) * k; p.twist = 0.05 * Math.sin(TAU * (u - 0.2)) * k;
    p.headP = -0.1 - (p.pelvis + p.lean) * 0.92; p.headR = -0.03 * Math.sin(TAU * u); carry(p, cs(0.5)); p.earB = 0.3 + 0.08 * cs(0.1); p.earS = 0.25; p.eye = 1.1; p.brow = -0.1; p.lookY = 0.05; p.tailUp = 0.3; p.tailW = 1;
  },
  air(p, u, vy) {
    const rise = clamp(vy), fall = clamp(-vy), apex = 1 - Math.abs(vy); stand(p);
    p.pitch = -0.34 * rise + 0.3 * fall; p.squash = 1 + 0.07 * rise - 0.02 * apex + 0.03 * fall; p.lean = -0.16 * rise - 0.1 * apex + 0.3 * fall; p.pelvis = 0.05 * rise - 0.2 * fall; p.hipY = 0.5 + 0.03 * apex; p.headP = 0.1 + 0.2 * rise - 0.12 * fall;
    p.pLz = 0.2 * rise + 0.2 * apex + 0.16 * fall; p.pLy = 0.2 * rise + 0.14 * apex + 0.02 * fall; p.pLp = 0.5 * rise + 0.3 * apex - 0.1 * fall; p.pRz = p.pLz - 0.05; p.pRy = p.pLy + 0.01; p.pRp = p.pLp;
    const g = smooth(clamp((-vy - 0.35) / 0.5)); p.fLz = lerp(-0.5 * rise - 0.46 * (1 - rise), 0.2, g); p.fLy = lerp(0.18 + 0.03 * apex, 0.09, g); p.fLp = lerp(2.4, 0.3, g); p.fRz = p.fLz + 0.05; p.fRy = p.fLy; p.fRp = p.fLp; p.fLx = 0.03; p.fRx = -0.03;
    carry(p, 0); p.earB = 0.5 + 0.5 * rise - 0.3 * fall; p.earS = 0.1 + 0.2 * fall; p.eye = 1.2; p.brow = -0.15; p.lookY = 0.1 - 0.4 * fall; p.tailUp = 0.25 + 0.5 * fall; p.tailW = 0.3;
  },
  slide(p, u) {
    const inn = ease.outCubic(clamp(u / 0.22)), out = smooth((u - 0.8) / 0.2), k = inn * (1 - out); stand(p);
    p.hipY = lerp(0.5, 0.33, k); p.hipZ = 0.04 * k; p.squash = 1 - 0.18 * k; p.lean = -0.06 * k; p.pelvis = 0.03 * k; p.headP = 0.02 * k; p.fLx = 0.1 * k; p.fRx = -0.1 * k; p.fLz = -0.36 * k; p.fRz = -0.32 * k; p.fLp = 2.6 * k; p.fRp = 2.6 * k; p.fLy = 0.05 * k; p.fRy = 0.05 * k;
    p.pLx = 0.07 * k; p.pRx = -0.07 * k; p.pLz = 0.14 * k; p.pRz = 0.1 * k; p.pLp = 0.1 * k; p.pRp = 0.1 * k; carry(p, 0); p.earB = lerp(0.5, 1.25, k); p.earS = 0.25 * k; p.eye = 0.95; p.brow = 0.3; p.lookY = 0.2 * k; p.squint = 0.35 * k; p.tailUp = 0.02;
  },
  idle(p, t) {
    const b = Math.sin(t * 2.6), sh = Math.sin(t * 0.7); stand(p);
    p.hipY = 0.5 + 0.004 * b; p.sway = 0.05 * sh; p.twist = 0.08 * sh; const sniff = smooth(Math.sin(t * 0.9 + 1) * 3 - 1.8), sit = smooth(Math.sin(t * 0.42 - 2.2) * 6 - 4.6);
    p.headP = 0.1 + 0.03 * Math.sin(t * 13) * sniff - 0.32 * sniff; p.headY = 0.4 * Math.sin(t * 0.8) * (1 - sniff); p.headR = 0.06 * Math.sin(t * 0.55); p.lean = 0.08 - 0.06 * sniff; p.pelvis = -0.03 - 0.04 * sniff; p.nose = sniff;
    carry(p, 0); p.earB = 0.02 + 0.04 * b - 0.12 * sniff; p.lookX = 0.3 * Math.sin(t * 0.8); p.tailUp = 0.06; if (sit > 0.001) rear(p, sit * 0.92);
  },
  freeze(p, t) { const sh = Math.sin(t * 55) * 0.008; stand(p); rear(p, 1); p.roll = sh; p.squash = 1.03; clutch(p); p.earB = -0.3; p.earS = 0.1; p.eye = 1.45; p.brow = -0.5; p.mouth = 0.25; p.lookY = 0.3; p.tailUp = 0; p.pupil = -0.5; p.breath = 0; },
  reach(p, t, k = 1) {
    stand(p); const q = Math.sin(t * 13) * 0.02; p.hipY = 0.5 - 0.05 * k; p.hipZ = 0.1 * k; p.pelvis = 0.06 * k; p.lean = -0.14 * k; p.headP = 0.12 + 0.14 * k + q; p.headY = 0.1 * Math.sin(t * 2.3) * (1 - k); p.pLz = 0.13 * k; p.pRz = 0.03 * k; p.fLz = -0.05 * k; p.fRz = 0.04 * k; p.fLp = 0.25 * k;
    carry(p, 0); p.eye = 1.15; p.brow = -0.2; p.mouth = 0.5 * smooth((k - 0.6) / 0.4); p.earB = -0.15; p.lookY = -0.1; p.tailUp = 0.16; p.nose = 1;
  },
  grab(p, t, k = 1) { const e = smooth(k); stand(p); rear(p, 0.82 * e); carry(p, 0); p.aLp = p.aRp = lerp(p.aLp, -0.2, e); p.aLe = p.aRe = lerp(p.aLe, 1.7, e); p.aLa = p.aRa = 0.05; p.wristL = p.wristR = 1.2 * e; p.headP -= 0.22 * e; p.headR = 0.05 * Math.sin(t * 9) * e; p.eye = 1.2; p.brow = -0.2; p.earB = -0.12; p.lookY = 0.1; p.tailUp = 0.12; },
  tumble(p, t) {
    stand(p); p.lean = 0.55; p.pelvis = -0.3; p.twist = 0.3 * Math.sin(t * 9); p.headP = 0.2 * Math.sin(t * 11); p.headY = 0.4 * Math.sin(t * 7); p.fs = 1;
    p.fLz = 0.2 + 0.16 * Math.sin(t * 14); p.fLy = 0.12; p.fLp = 0.8; p.fRz = 0.2 + 0.16 * Math.cos(t * 13); p.fRy = 0.12; p.fRp = 0.8; p.pLz = 0.1 * Math.sin(t * 15); p.pLy = 0.1; p.pLp = 0.6; p.pRz = 0.1 * Math.cos(t * 12); p.pRy = 0.1; p.pRp = 0.6;
    carry(p, 0); p.earB = 0.3 * Math.sin(t * 10); p.earS = 0.3; p.eye = 1.45; p.brow = -0.5; p.lookX = Math.sin(t * 9) * 0.5; p.lookY = Math.cos(t * 8) * 0.5; p.tailUp = 0.5; p.pupil = -0.5;          // (whatever happens, he does not let go of it)
  },
  dazed(p, t) {
    stand(p); p.hipY = 0.33; p.squash = 0.93; p.roll = 0.05 * Math.sin(t * 3); p.lean = -0.04; p.sway = 0.1 * Math.sin(t * 3); p.headP = 0.1; p.headY = 0.3 * Math.sin(t * 3); p.headR = 0.3 * Math.cos(t * 3);
    p.fLx = 0.1; p.fRx = -0.1; p.fLz = -0.36; p.fRz = -0.3; p.fLp = 2.6; p.fRp = 2.6; p.fLy = 0.05; p.fRy = 0.05; p.pLx = 0.08; p.pRx = -0.08; p.pLz = 0.12; p.pRz = 0.05;
    carry(p, 0); p.earB = 0.5; p.earS = 0.5; p.eye = 0.5; p.brow = -0.3; p.lookX = Math.sin(t * 6); p.lookY = Math.cos(t * 6); p.tailUp = 0;
  },
  hero(p) { POSES.air(p, 0.3, 0.75); p.pitch = -0.3; p.lean = -0.2; p.earB = 0.9; p.eye = 1.1; p.brow = 0.3; p.tailUp = 0.45; p.tailW = 0.6; },
};
