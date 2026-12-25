// Two men after the same rat: they grab at the floor, bump their heads, and strike low from the side with a rolling pin.
import { book, retarget, best, amp, ampHips, turn, turnFoot, flatFoot, snap, bounce, knees, shift, shiftFoot, hand, palmTo, palmOf, footTo, frozen, living, free, pitchTo, scaleTurn, straight, handQ, fist, carry, face, plant, join, layer, mark, when, curve, series, keysOf, mq, FPS } from './kit.mjs';
import { UPPER, ARMS } from '../rig.mjs';
const clip = book('scuffle.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qconj, qrot, qfromEuler, qslerp } = mq, RAD = Math.PI / 180;
const eager = { mouth: [[0, 0.2], [0.3, 0.7], [1, 0.4]], brow: [[0, 0.7], [1.2, 0.4]], eye: [[0, 1.3], [1.2, 1.2]] };

// ---------------------------------------------------------------------------------------------------------------- got you!
/** both hands on the floor at a spot: they come down on it from above and close on each other */
const snatch = (m, at, T, { from = 0.2, off = 0.4, high = 11, wide = 4 } = {}) => {
  for (const s of [0, 1]) { const g = s ? -1 : 1, d = s ? 0.02 : 0; hand(m, s, (t) => { const u = ss(T - from, T + d, t), c = ss(T, T + 0.09, t); return { p: [at[0] + g * lerp(lerp(wide, 2.3, u), 1.15, c), lerp(high, 0.75, u * u), at[1] - lerp(4.4, 0, Math.sqrt(u))], q: qslerp(handQ([g * 0.25, 0.25, 0.95], [-g * 0.3, -1, 0.2]), handQ([-g * 0.35, -0.62, 0.7], [-g * 0.75, -0.6, -0.25]), u), out: [g * 1.4, 0.7, -0.5] }; }, [[T - from - 0.16, 0], [T - from + 0.02, 1], [T + off, 1], [T + off + 0.4, 0]]); }
  return m;
};
const grip = (T) => ({ L: [[0, 'open'], [T - 0.1, 'claw'], [T + 0.05, 'cup'], [T + 0.9, 'open']], R: [[0, 'open'], [T - 0.1, 'claw'], [T + 0.06, 'cup'], [T + 0.8, 'relax']] });
clip('grab_floor_a', { local: true, tags: ['grab', 'grab_floor', 'attack', 'two-hands', 'low'], hands: 'both', root: 'path', rootOpt: { turning: false }, face: eager, grip: grip(0.56), low: true, desc: 'a stride forward, down he goes and claps both hands on the floor over it; looks at what he has got: nothing; comes up', src: ['143_13'] }, () => {
  const m = face(retarget('143_13', { from: 0.575, to: 1.6 })).warp([[0, 0], [0.42, 0.27], [0.95, 0.54], [1.25, 0.92], [1.75, 1.42], [2.05, 1.8]]), T = 0.56, X = m.fk(m.frame(T)), G = [X.P[0][0], X.P[0][2] + 10];
  shift(m, [[0, [0, 0, 0]], [0.2, [0, -0.5, 0]], [T, [0, -0.9, -0.6]], [0.9, [0, -0.4, -0.3]], [1.5, [0, 0, 0]]]); turn(m, 'head', [[0, [8, 0, 0]], [T, [-8, 0, 0]], [T + 0.16, [14, 0, 0]], [T + 0.45, [22, 0, 0]], [T + 0.62, [-14, 18, 0]], [1.4, [-4, 8, 0]], [1.8, [0, 0, 0]]]); return mark(snatch(m, G, T), { grab: T });
});
clip('grab_floor_b', { local: true, tags: ['grab', 'grab_floor', 'attack', 'two-hands', 'low'], hands: 'both', root: 'path', rootOpt: { turning: false }, face: eager, grip: grip(0.4), low: true, desc: 'drops on the spot, knees wide, both hands on the floor before his feet, stays down and peeps between his fingers', src: ['26_09'] }, () => {
  const m = face(retarget('26_09', { from: 0.5, to: 3.5, feet: both(3) })).warp([[0, 0], [0.55, 0.22], [1.0, 0.4], [1.55, 0.78], [2.3, 1.3], [3.0, 1.9]]), T = 0.4; knees(m, [[0, 0], [T, 34], [1.0, 34], [1.7, 0]]); for (const s of [0, 1]) turnFoot(m, s, [[0, 14]]); shiftFoot(m, 0, [[0, [0.9, 0, 0]]]); shiftFoot(m, 1, [[0, [-0.9, 0, 0]]]);
  shift(m, [[0, [0, 0, 0]], [0.12, [0, 0.35, 0.3]], [T, [0, -1.0, -0.4]], [0.9, [0, -0.6, -0.3]], [1.5, [0, 0, 0]]]); turn(m, 'spine', [[0, [0, 0, 0]], [0.12, [-8, 0, 0]], [T, [14, 0, 0]], [1.0, [12, 0, 0]], [1.6, [0, 0, 0]]]); turn(m, 'head', [[0, [6, 0, 0]], [T, [-14, 0, 0]], [T + 0.2, [10, 0, 0]], [T + 0.5, [18, 6, 8]], [T + 0.7, [-16, -14, 0]], [1.5, [-4, -4, 0]], [1.9, [0, 0, 0]]]);
  const X = m.fk(m.frame(T)); return mark(snatch(m, [X.P[0][0], X.P[0][2] + 8.6], T, { high: 13, wide: 5 }), { grab: T });
});
function both(d) { return { L: [[0, d]], R: [[0, d]] }; }

// ---------------------------------------------------------------------------------------------------------------- two heads
const HIT = 0.44, SPOT = 9.5;
/** drops his hips back and shoots forward, both hands at the floor SPOT units before him; at HIT the top of his forehead is exactly over it */
const pounce = (end, o = {}) => {
  const m = face(retarget('77_08', { from: 0.72, to: 1.95, feet: both(1.3) })).warp([[0, 0], [0.24, 0.12], [0.8, HIT * 0.82], [1.1, HIT + 0.02], [1.23, end]]); scaleTurn(m, ['clavL', 'clavR'], 0.6); flatFoot(m, 0);
  shiftFoot(m, 0, [[0, [0.4, 0, o.lead ?? 0.9]]]); shiftFoot(m, 1, [[0, [-0.8, 0, -(o.lead ?? 0.9) * 0.6]]]); for (const s of [0, 1]) turnFoot(m, s, [[0, 12]]); knees(m, [[0, 6], [HIT, 26]]);
  const h = m.getP(0), P = curve([[0, [h[1] - 0.75, h[2]]], [0.1, [h[1] - 0.55, h[2] - 0.2]], [0.26, [h[1] - 1.6, h[2] - 2.2]], [HIT, [7.7, -3.4]], [end, [7.4, -3.6]]]); carry(m, (t, p) => { const [y, z] = P(t); return [lerp(p[0], 0, ss(0.1, HIT, t)), y, z]; }, 0);
  pitchTo(m, { hips: [[0, 0], [0.12, -4], [0.28, 20], [HIT, 34]], spine: [[0, 5], [0.12, -4], [0.28, 44], [HIT, 66]], chest: [[0, 5], [0.12, -8], [0.28, 50], [HIT, 72]], neck: [[0, 20], [0.12, 10], [0.28, 50], [HIT, 62]], head: [[0, 24], [0.12, 20], [0.28, 46], [HIT, 56]] }, [[0, 0], [0.12, 1]], [[0, 0], [0.3, 0.9]]);
  const X = m.fk(m.frame(HIT)), top = add(X.P[4], add(qrot(X.Q[4], [0, 2.35, 0]), [0, 0, 2.35])), dz = SPOT - top[2]; carry(m, (t, p) => [p[0], p[1], p[2] + dz * ss(0.1, HIT, t)], 0); return snap(m, HIT, { of: 'head', keep: 0.8, at: 0.1 });
};
/** both palms on the forehead */
const ouch = (m, w, sides = [0, 1]) => { for (const s of sides) { const g = s ? -1 : 1; hand(m, s, (t, X) => { const H = X.Q[4]; return { p: add(X.P[4], qrot(H, [g * 1.25, 3.5, 2.55])), q: qmul(H, handQ([-g * 0.5, 0.82, -0.2], [-g * 0.2, -0.12, -1])), out: qrot(H, [g * 1.3, -1, 0.4]) }; }, w); } return m; };
const reach = (m, w) => { for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t) => { const u = ss(0.12, HIT, t); return { p: [g * lerp(5.4, 1.7, u), lerp(13.5, 0.9, u * u), lerp(3.4, SPOT - 0.4, Math.sqrt(u))], q: qslerp(handQ([g * 0.3, 0.3, 0.9], [-g * 0.2, -1, 0.2]), handQ([-g * 0.3, -0.62, 0.7], [-g * 0.6, -0.75, -0.1]), u), out: [g * 1.5, 0.8, -0.5] }; }, w); } return m; };
const bang = { mouth: [[0, 0.3], [0.4, 0.5], [0.46, 1.1], [1.1, 0.5], [2.4, 0.25]], brow: [[0, 0.6], [0.42, 0.5], [0.5, -0.8], [2.6, -0.3]], eye: [[0, 1.3], [0.42, 1.2], [0.47, 0], [1.3, 0.1], [1.9, 0.8], [2.8, 0.9]] };
clip('bump_a', { local: true, tags: ['bump', 'bump_heads', 'stagger'], hands: 'head', root: 'path', rootOpt: { turning: false }, heading: 0, face: bang, grip: { L: [[0, 'open'], [0.5, 'claw'], [0.8, 'flat']], R: [[0, 'open'], [0.5, 'claw'], [0.75, 'flat']] }, desc: 'dives for the spot with both hands and runs his forehead into the other one\'s; staggers back, both hands on his head, stands there bent and dazed', src: ['77_08', '76_01'] }, () => {
  const a = pounce(0.7), b = face(retarget('76_01', { from: 0.42, to: 3.4 })).warp([[0, 0], [1.28, 0.88], [2.98, 2.5]]), T = HIT, m = join(reach(a, [[0.05, 0], [0.16, 1], [T, 1], [T + 0.14, 0]]), b, T + 0.04, 0.24, { foot: 0 }), e = m.dur, up = (t, k) => t * (1 - ss(e - 0.9, e, k)); void up;
  const B = (bone, k) => turn(m, bone, k.map(([t, x, y = 0, z = 0]) => [t, [x, y, z]])); shift(m, [[T, [0, 0, 0]], [T + 0.3, [0, -0.5, 0]], [1.1, [0, -1.5, -0.6]], [2.2, [0, -1.3, -0.8]], [e, [0, 0, 0]]]);
  B('hips', [[T, 0], [T + 0.1, -8], [T + 0.35, 3], [1.1, 10], [2.2, 9, 0, -3], [e, 0]]); B('spine', [[T, 0], [T + 0.1, -16], [T + 0.4, 6], [1.1, 16], [1.6, 13, 0, 5], [2.2, 14, 0, -4], [e, 2]]); B('chest', [[T, 0], [T + 0.12, -14], [T + 0.42, 6], [1.1, 14], [1.6, 11, 0, 4], [2.2, 12, 0, -4], [e, 0]]);
  B('neck', [[T, 0], [T + 0.05, -24], [T + 0.14, -20], [T + 0.34, 8], [1.1, 10], [2.2, 8], [e, 0]]); B('head', [[T, 0], [T + 0.04, -30, 0, 6], [T + 0.13, -26, 0, 8], [T + 0.34, 18, 0, -4], [1.1, 22, 6, 6], [1.55, 14, -10, -8], [2.0, 20, 8, 7], [2.4, 6, 0, 0], [e, 0]]);
  return mark(ouch(m, [[T + 0.1, 0], [T + 0.34, 1], [e - 0.7, 1], [e - 0.1, 0]]), { hit: T });
});
/** sits on the floor where he fell, knees up, holding his head */
const seatFall = () => {
  const a = reach(pounce(0.6), [[0.05, 0], [0.16, 1], [1, 1]]), f = frozen(a, HIT, 2.2 - HIT), m = join(a, f, HIT, 0, { align: false }), T = HIT, h = m.getP(m.frame(T)), F = [m.getFp(m.frame(T), 0), m.getFp(m.frame(T), 1)], L = T + 0.33;
  const P = curve([[T, [h[1], h[2]]], [T + 0.09, [h[1] - 0.3, h[2] - 1.0]], [T + 0.21, [5.2, h[2] - 3.9]], [L, [2.3, h[2] - 5.4]], [L + 0.09, [2.85, h[2] - 5.9]], [L + 0.2, [2.25, h[2] - 6.1]], [2.2, [2.2, h[2] - 6.1]]]), z = h[2] - 6.1; carry(m, (t, p) => { if (t <= T) return null; const [y, zz] = P(t); return [p[0], y, zz]; }, 0);
  pitchTo(m, { hips: [[T, 34], [T + 0.12, 16], [L, -30], [L + 0.18, -44], [1.35, -26], [2.2, -20]], spine: [[T, 66], [T + 0.12, 18], [L, -10], [L + 0.18, -22], [1.35, -2], [2.2, 4]], chest: [[T, 72], [T + 0.1, 12], [L, 0], [L + 0.2, -12], [1.35, 12], [2.2, 18]], neck: [[T, 62], [T + 0.06, -14], [T + 0.16, -22], [L + 0.05, 8], [1.35, 28], [2.2, 32]], head: [[T, 56], [T + 0.05, -30], [T + 0.15, -38], [L + 0.05, 12], [1.35, 40], [2.2, 38]] }, [[T, 0], [T + 0.02, 1]], 0.8);
  turn(m, 'head', [[T, [0, 0, 0]], [T + 0.06, [0, 0, 8]], [L, [0, 0, -6]], [1.3, [0, 8, 8]], [1.8, [0, -8, -9]], [2.2, [0, 4, 4]]]);
  footTo(m, 0, [[T, ...F[0], 0, 12], [T + 0.13, F[0][0], 0.9, F[0][2], -4, 12], [T + 0.24, 4.2, 2.4, F[0][2] + 1.2, -30, 14], [L + 0.02, 4.4, 6.2, z + 8.4, -56, 16], [L + 0.13, 4.5, 6.4, z + 8.6, -58, 16], [L + 0.32, 4.1, 1.5, z + 8.2, -26, 14], [L + 0.38, 4.1, 0.72, z + 8.1, 0, 14], [2.2, 4.1, 0.7, z + 8.1, 0, 14]], [[T, 0], [T + 0.02, 1]]);
  footTo(m, 1, [[T, ...F[1], 0, 12], [T + 0.1, F[1][0], 0.9, F[1][2], -4, 12], [T + 0.22, -4.0, 2.9, F[1][2] + 1.6, -34, 16], [L, -4.3, 5.6, z + 8.9, -52, 20], [L + 0.12, -4.4, 5.4, z + 9.2, -54, 22], [L + 0.28, -4.2, 1.6, z + 9.4, -50, 24], [L + 0.36, -4.1, 1.25, z + 9.5, -56, 26], [2.2, -4.1, 1.25, z + 9.5, -55, 26]], [[T, 0], [T + 0.02, 1]]);
  plant(m, { L: [[0, T + 0.1], [L + 0.4, 2.2]], R: [[0, T + 0.07]] }); knees(m, [[T, 0], [L, -16], [1.2, -8]]); return ouch(m, [[T + 0.08, 0], [T + 0.28, 1]]);
};
const dazed = { mouth: [[0, 0.3]], brow: [[0, -0.6]], eye: [[0, 0.35], [2.4, 0.7], [4, 0.4]] };
clip('bump_b', { local: true, tags: ['bump', 'bump_heads', 'fall', 'fall_sit'], hands: 'head', root: 'path', rootOpt: { turning: false }, heading: 0, low: true, then: 'sit_dazed', face: bang, grip: { L: [[0, 'open'], [0.5, 'claw'], [0.8, 'flat']], R: [[0, 'open'], [0.5, 'claw'], [0.75, 'flat']] }, desc: 'the same dive; the bump throws him back onto his seat, his feet fly up, he sits there holding his head', src: ['77_08'] }, () => mark(seatFall(), { hit: HIT, land: HIT + 0.33 }));
clip('sit_dazed', { local: true, tags: ['fall_sit', 'dazed', 'hold'], heading: 0, low: true, face: dazed, grip: { L: [[0, 'flat']], R: [[0, 'flat']] }, desc: 'sits on the floor, both hands on his forehead, sways', src: ['77_08', '137_41'] }, () => {
  const w = best(straight(face(retarget('137_41', { from: 0, to: 9.4 }), { avg: 9 })), { from: 0.3, to: 8.6, min: 4.5, max: 7 }), m = living(seatFall(), 2.1, w, { gain: 1.6, hips: 0.35 }), D = m.dur, k = (a) => keysOf(D, (t) => { const u = t / D * 2 * Math.PI, v = Math.sin(u) + 0.35 * Math.sin(2 * u + 1); return [a[0] * v, a[1] * v, a[2] * v]; }, 0.1); turn(m, 'spine', k([2, 0, 3])); turn(m, 'head', k([3, 5, 5])); return ouch(m, 1);
});

// ---------------------------------------------------------------------------------------------------------------- the rolling pin
const rage = { mouth: [[0, 0.3], [0.4, 0.7], [0.6, 1.1], [1.3, 0.5]], brow: [[0, 0.9]], eye: [[0, 1.2], [0.5, 1.4], [1.4, 1.15]] };
clip('pin_low', { local: true, tags: ['sweep', 'attack', 'one-hand', 'low', 'pin'], root: 'path', rootOpt: { turning: false }, desc: 'draws the pin back behind his right hip, drops deep into his knees and strikes low from the side, right to left, a hand over the floor; the swing carries him round', hands: 'R', prop: 'pan', face: rage, grip: { L: [[0, 'open']], R: [[0, 'grip']] }, src: ['64_05'] }, () => {
  // (64_05 is a golf swing: the hips lead, the shoulders follow, the hand comes last; ours is done with one hand and far lower)
  const m = face(retarget('64_05', { from: 0.55, to: 2.5 }), { avg: 0.3 }).warp([[0, 0], [0.5, 0.24], [0.98, 0.5], [1.12, 0.56], [1.48, 0.78], [1.68, 0.96], [1.95, 1.46]]), hold = 0.54, hit = 0.78, e = m.dur;
  shift(m, [[0, [0, -0.3, 0]], [0.24, [-0.4, -1.6, -0.6]], [hold, [-0.8, -3.6, -1.6]], [hit, [0, -5.0, -2.2]], [hit + 0.14, [0.9, -4.0, -1.6]], [hit + 0.42, [0.4, -1.4, -0.5]], [e, [0, 0, 0]]]); knees(m, [[0, 0], [hold, 14], [hit, 18], [e, 0]]);
  const B = (bone, k) => turn(m, bone, k.map(([t, x, y = 0, z = 0]) => [t, [x, y, z]])); B('hips', [[0, 0], [hold, 20], [hit, 26], [hit + 0.16, 22], [hit + 0.45, 8], [e, 0]]); B('spine', [[0, 0], [hold, 8, -6], [hit, 14, 4], [hit + 0.16, 16, 8], [hit + 0.45, 8], [e, 0]]); B('chest', [[0, 0], [hold, 6, -8], [hit, 14, 4], [hit + 0.16, 14, 8], [hit + 0.45, 6], [e, 0]]); B('head', [[0, 0], [hold, -20, 10], [hit, -34, 0], [hit + 0.2, -24, -14], [hit + 0.5, -8, -6], [e, 0]]);
  // the pin: a hand's breadth over the floor from far out on the right, round in front of him, up over his left knee
  const arc = curve([[0.2, [-7.4, 8.2, 2.0]], [0.4, [-9.6, 7.4, -2.4]], [hold, [-9.6, 5.8, -2.2]], [0.66, [-8.8, 3.2, 3.4]], [hit, [-0.6, 2.0, 9.0]], [hit + 0.07, [5.4, 2.7, 8.0]], [hit + 0.17, [8.8, 6.6, 3.6]], [hit + 0.32, [7.6, 11.4, 1.8]], [hit + 0.48, [2.4, 10.6, 5.4]], [e, [-4.6, 9.4, 3.0]]]), way = curve([[0.2, [-0.6, 0.2, 0.8]], [0.4, [-0.8, 0.45, -0.4]], [hold, [-0.75, 0.35, -0.55]], [0.66, [-0.92, 0, 0.35]], [hit, [-0.1, -0.05, 1]], [hit + 0.07, [0.62, 0, 0.78]], [hit + 0.17, [0.95, 0.25, 0.1]], [hit + 0.32, [0.75, 0.6, -0.1]], [hit + 0.48, [0.3, 0.5, 0.8]], [e, [-0.1, 0.1, 1]]]);
  hand(m, 1, (t) => ({ p: arc(t), q: fist(1, way(t), [arc(t)[0] * 0.05, -1, 0.3]), out: [-1, lerp(0.8, -0.6, ss(hit + 0.2, hit + 0.45, t)), -0.4] }), [[0.08, 0], [0.3, 1]]);
  const bal = curve([[0.1, [3.6, 9.4, 4.4]], [hold, [0.5, 8.6, 6.4]], [0.66, [5.4, 8.4, 4.4]], [hit, [9.0, 9.6, 0.4]], [hit + 0.16, [9.4, 11.6, -4.2]], [hit + 0.45, [8.2, 10.6, -1.5]], [e, [5, 9.2, 1.6]]]); hand(m, 0, (t, X) => ({ p: bal(t), q: handQ([0.7, -0.35, 0.5], [0.1, -1, 0.1]), out: [1, 0.2, -0.6] }), [[0.05, 0], [0.26, 1]]);
  turn(m, 'handL', [[0, [0, 0, 0]]]); return mark(m, { hold, hit });
});
