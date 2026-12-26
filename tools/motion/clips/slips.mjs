// Kicks, wet floors, and what comes of them.
import { book, retarget, face, straight, sink, free, shift, shiftFoot, turn, turnFoot, knees, pitchTo, footTo, palmTo, palmOf, hand, handQ, carry, join, layer, plant, mark, curve, amp, drift, mq, FPS } from './kit.mjs';
import { LIST } from './kit.mjs';
const clip = book('slips.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qrot, qslerp, norm, cross, dot, mad } = mq;
const straightOn = (m) => straight(m, { hips: 0.3, chest: 0.4, head: 0.6 });
/** a finished recipe of another chapter, before the finishing */
const recipe = (name) => LIST.find((c) => c.name === name).build();
const panic = { mouth: [[0, 0.1], [0.12, 0.85], [0.6, 0.5], [0.95, 0.9], [1.3, 1.1], [2, 0.5]], brow: [[0, -0.2], [0.1, -1], [2, -0.7]], eye: [[0, 1], [0.08, 1.6], [0.8, 1.3], [1.15, 1.7], [2, 1.4]] };
const hands = { L: [[0, 'open'], [0.7, 'claw'], [1.1, 'open']], R: [[0, 'open'], [0.75, 'claw'], [1.1, 'open']] };

/**
 * Hops a good step back (81_13), and out of the landing springs forward again onto his left foot and kicks with the right one, low, at something small (74_06, whose run-up of
 * thirteen units is cut to twelve). T: the toes meet it, about seven units before the place where he stood.
 */
const T = 1.1;
const kick = () => {
  const a = recipe('startle_back_a'), b = face(retarget('74_06', { from: 1.0, to: 2.3 })).warp([[0, 0], [0.26, 0.24], [0.385, 0.4], [0.5, 0.52], [0.9, 1.0], [1.3, 1.4]]), short = curve([[0.1, 0], [0.36, -0.9]]);
  for (let f = 0; f < b.n; f++) { const d = short(f / FPS), p = b.getP(f); b.setP(f, [p[0], p[1], p[2] + d]); const L = b.getFp(f, 0), R = b.getFp(f, 1), late = curve([[0.22, 0], [0.42, -0.9]])(f / FPS); b.setFp(f, 0, [L[0], L[1], L[2] + d]); b.setFp(f, 1, [R[0], R[1], R[2] + late]); }
  const m = join(a, b, 0.66, 0.2, { foot: 1 }), z = m.getFp(m.frame(T), 0)[2]; shift(m, [[0.9, [0, 0, 0]], [T - 0.02, [0.1, -0.75, 0]], [T + 0.05, [0.1, -0.6, 0]], [T + 0.25, [0, 0, 0]]]);
  // the toes skim the floor on their way through and meet it with the leg nearly straight
  footTo(m, 1, [[T - 0.1, -3.0, 4.4, z - 6.4, 78, 4], [T - 0.055, -2.1, 1.9, z - 3.4, 40, 4], [T - 0.025, -1.4, 1.3, z + 0.2, 14, 4], [T, -0.7, 1.15, z + 3.8, 2, 4], [T + 0.03, -0.2, 2.3, z + 6.8, -12, 4], [T + 0.09, 0.3, 6.4, z + 8.8, -48, 4]], [[T - 0.1, 0], [T - 0.05, 1], [T + 0.035, 1], [T + 0.1, 0]]);
  return plant(m, { L: [[0, 0.1], [0.6, 0.72], [1.03, 3]], R: [[0, 0.1], [0.6, 0.84], [T + 0.46, 3]] });
};
clip('kick_low', { local: true, tags: ['kick', 'attack', 'low', 'startle_back'], hands: 'footR', root: 'path', rootOpt: { turning: false }, heading: 0, face: panic, grip: hands, desc: 'hops back in fright, then kicks at something small on the floor in front of him, the toes a hand over it', src: ['81_13', '74_06'] }, () => mark(kick(), { hit: T }));
clip('kick_slip', { local: true, tags: ['kick', 'attack', 'low', 'fall', 'fall_sit'], hands: 'footR', root: 'path', rootOpt: { turning: false }, heading: 0, low: true, hold: 1, face: panic, grip: { L: [[0, 'open'], [0.7, 'claw'], [1.1, 'open'], [1.6, 'flat']], R: [[0, 'open'], [0.75, 'claw'], [1.1, 'open'], [1.6, 'flat']] }, desc: 'the same kick, but the standing foot shoots away on the wet floor: for a moment he lies in the air, then he sits, legs up, hands behind him', src: ['81_13', '74_06'] }, () => {
  const m0 = kick(), L = T + 0.47, r = recipe('recoil_sit').cut(0.47, 1.9), m = join(m0, r, L - 0.06, 0.1, { align: false }).clone(), F = m0.frame(T), h = m0.getP(F), fl = m0.getFp(F, 0), z = fl[2], end = [h[0] - 0.2, 2.35, h[2] + 2.4];
  const g = r.frame(0.06), rp = r.getP(g), d = [end[0] - rp[0], end[2] - rp[2]], X0 = r.fk(0), rel = [0, 1].map((s) => sub(palmOf(r, X0, s), r.getP(0))), foot = (s, t) => { const p = r.getFp(r.frame(t), s); return [p[0] + d[0], p[1], p[2] + d[1]]; };
  const k = m0.clone(), A = (o) => T + o, way = curve([[A(0), [h[1], h[2]]], [A(0.05), [h[1] + 0.25, h[2] + 0.35]], [A(0.1), [h[1] + 0.35, h[2] + 0.75]], [A(0.18), [h[1] - 0.15, h[2] + 1.3]], [A(0.26), [h[1] - 1.6, h[2] + 1.75]], [A(0.34), [h[1] - 4.0, h[2] + 2.05]], [A(0.41), [4.9, h[2] + 2.3]], [L, [2.35, h[2] + 2.4]], [L + 0.1, [2.35, h[2] + 2.4]]]);
  void m; carry(k, (t, p) => { if (t <= T) return null; const [y, zz] = way(t); return [lerp(p[0], end[0], ss(T, L, t)), y, zz]; }, 0);
  pitchTo(k, { hips: [[A(0), -8], [A(0.06), -14], [A(0.13), -28], [A(0.22), -44], [A(0.32), -46], [L, -44]], spine: [[A(0), 4], [A(0.07), -4], [A(0.16), -26], [A(0.26), -36], [L, -26]], chest: [[A(0), 12], [A(0.05), 8], [A(0.15), -22], [A(0.26), -40], [A(0.36), -34], [L, -26]], neck: [[A(0), 14], [A(0.08), 8], [A(0.18), -14], [A(0.3), -22], [L, -14]], head: [[A(0), 26], [A(0.07), 18], [A(0.17), -14], [A(0.27), -20], [A(0.38), -4], [L, 4]] }, [[T, 0], [T + 0.05, 1]], [[T, 0], [T + 0.1, 0.7]]);
  footTo(k, 0, [[A(0), ...fl, 0, 6], [A(0.025), fl[0], 0.72, z + 0.3, -2, 6], [A(0.07), fl[0], 0.78, z + 2.4, -6, 8], [A(0.12), fl[0] + 0.3, 1.0, z + 5.2, -14, 8], [A(0.18), fl[0] + 0.8, 2.3, z + 7.6, -30, 10], [A(0.27), fl[0] + 1.6, 4.9, z + 8.8, -46, 12], [A(0.37), fl[0] + 2.4, 6.4, z + 8.7, -56, 14], [L, ...foot(0, 0.06), -58, 16]], [[T, 0], [T + 0.02, 1]]);
  const R0 = k.getFp(k.frame(A(0.07)), 1); footTo(k, 1, [[A(0.07), ...R0, -40, 4], [A(0.14), R0[0] - 0.4, 8.7, z + 9.4, -62, 6], [A(0.23), R0[0] - 1.4, 10.6, z + 9.4, -78, 10], [A(0.33), R0[0] - 2.6, 9.9, z + 9.0, -76, 14], [L, ...foot(1, 0.06), -64, 20]], [[A(0.06), 0], [A(0.13), 1]]);
  for (const s of [0, 1]) { const q = s ? -1 : 1, e = rel[s], w = s ? 0.02 : 0; palmTo(k, s, [[A(0.0), q * 5, 0.5, s ? -3 : 3.2], [A(0.08 + w), q * 5.6, 6.0, s ? 2.4 : 5.0], [A(0.17 + w), q * 6.4, 11.2, 4.6], [A(0.26 + w), q * 8.0, 11.0, 0.4], [A(0.34 + w), q * 8.6, 7.4, -3.6], [L - 0.06, ...e], [L + 0.2, ...e]], { from: 'hips', w: [[T, 0], [T + 0.09, 1]], q: (t) => qslerp(handQ([q * 0.35, 0.9, 0.3], [0, -0.3, 1]), handQ([q * 0.75, -0.05, -0.65], [0, -1, 0]), ss(A(0.24), L - 0.04, t)), out: (t) => [q * 1.5, 0.2 - 0.4 * ss(0.3, 0.5, t - T), -1.0 * ss(0.2, 0.45, t - T)] }); }
  r.place(d[0], d[1], 0); const o = join(k, r, L - 0.06, 0.09, { align: false }); plant(o, { L: [[0, 0.1], [0.6, 0.72], [1.03, T + 0.02], [L + 0.53, 9]], R: [[0, 0.1], [0.6, 0.84]] }); o.marks = {}; return mark(o, { hit: T, slip: T + 0.03, land: L });
});

// ---------------------------------------------------------------------------------------------------------------- arms like a windmill
/**
 * Both arms go round, stretched, against the fall: at(t) = how many turns the right / left one has made (0 forward, 1/4 down, 1/2 behind, 3/4 up). A shoulder does not let the arm go straight
 * up behind: there it comes round at the side. The hands lag behind the wrists; the chest is pulled along.
 */
export function windmill(m, right, left, w) {
  const go = [curve(left), curve(right)], g = curve(w), len = (m.rig.upper + m.rig.fore - m.rig.palm[1]) * 0.96, off = (u) => { const a = -u * 2 * Math.PI, back = Math.max(0, -Math.cos(a)), up = Math.max(0, Math.sin(a)), x = 1.2 + 5.6 * back ** 0.8 + 1.0 * up; const r = Math.sqrt(Math.max(1, len * len - x * x)); return [x, r * Math.sin(a), r * Math.cos(a)]; };
  turn(m, 'chest', Array.from({ length: Math.ceil(m.dur * 30) + 1 }, (_, i) => { const t = i / 30, R = off(go[1](t - 0.03)), L = off(go[0](t - 0.03)), k = g(t); return [t, [(-(R[1] + L[1]) * 0.7) * k, (R[2] - L[2]) * 1.5 * k, (R[1] - L[1]) * 1.1 * k]]; }));
  for (const s of [0, 1]) { const sg = s ? -1 : 1; hand(m, s, (t, X) => { const o = off(go[s](t)), d = norm([sg * o[0], o[1], o[2]]), b = off(go[s](t - 0.035)), v = norm(sub([sg * b[0], b[1], b[2]], mul(d, dot([sg * b[0], b[1], b[2]], d)))); return { p: add(X.P[s ? 10 : 6], [sg * o[0], o[1], o[2]]), q: handQ(norm(add(d, mul(v, 0.45))), mul(v, -1)), out: [sg * 0.8, 0, -0.5] }; }, w); }
  return m;
}
clip('windmill', { local: true, tags: ['slip', 'windmill', 'balance'], root: 'path', rootOpt: { turning: false }, heading: 0, feet: false, then: 'dive@0.32', face: { mouth: [[0, 0.3], [0.15, 1.1], [0.7, 0.8], [0.95, 1.2]], brow: [[0, 0], [0.12, -1]], eye: [[0, 1.2], [0.12, 1.7]] }, grip: { L: [[0, 'open']], R: [[0, 'open']] }, desc: 'runs onto the wet floor: his feet shoot ahead, he leans back, patters and rows with both arms, comes up over them - and loses it forwards (goes on as dive from its second 0.32)', src: ['127_05'] }, () => {
  const m = straightOn(face(retarget('127_05', { from: 0.3, to: 1.4 }), { avg: 0.1 })), z0 = m.getP(0)[2], Z = curve([[0, z0], [0.12, z0 + 5.2], [0.3, z0 + 12.0], [0.5, z0 + 18.8], [0.7, z0 + 25.0], [0.9, z0 + 31], [1.1, z0 + 37]]);
  // back over his heels, up and too far forwards, back again, and then all the way over
  pitchTo(m, { hips: [[0.04, -10], [0.18, -20], [0.29, -27], [0.4, -16], [0.52, 6], [0.62, -10], [0.72, -16], [0.84, 4], [1.0, 26]], spine: [[0.04, 8], [0.18, -10], [0.3, -26], [0.42, -8], [0.54, 24], [0.64, 6], [0.74, -4], [0.86, 26], [1.0, 60]], chest: [[0.04, 6], [0.18, -8], [0.31, -30], [0.44, -6], [0.56, 32], [0.66, 14], [0.76, 0], [0.88, 30], [1.0, 58]], neck: [[0.04, 8], [0.18, 14], [0.31, 2], [0.44, 12], [0.56, 34], [0.68, 26], [0.78, 14], [1.0, 40]], head: [[0.04, 4], [0.18, 24], [0.31, 16], [0.44, 14], [0.56, 24], [0.68, 34], [0.78, 24], [1.0, 24]] }, [[0.02, 0], [0.14, 1]], 0.35);
  const hy = curve([[0, m.getP(0)[1] + 0.8], [0.1, 10.9], [0.2, 9.9], [0.3, 9.1], [0.4, 9.7], [0.52, 10.7], [0.63, 10.0], [0.73, 9.6], [0.86, 10.3], [1.1, 10]]); carry(m, (t, p) => [p[0], hy(t), Z(t)], 1); free(m, 0, m.dur);
  const go = (s, K) => footTo(m, s, K.map(([t, z, y, a]) => [t, s ? -1.9 : 1.9, y, Z(t) + z, a, 10]), [[0.02, 0], [0.12, 1]]);
  go(0, [[0, 0, 1.3, 0], [0.08, 0.4, 2.0, 10], [0.15, 3.2, 1.0, -8], [0.22, 6.2, 0.9, -20], [0.3, 7.4, 1.5, -30], [0.36, 5.4, 2.9, -18], [0.42, 1.8, 2.2, 0], [0.47, 0.2, 0.8, 0], [0.55, -3.4, 0.9, 20], [0.61, -3.0, 2.4, 44], [0.67, 0.8, 1.9, 6], [0.72, 3.6, 0.9, -12], [0.8, 4.6, 0.9, -14], [0.9, 1.6, 0.8, 0], [1.1, -4, 1.1, 24]]);
  go(1, [[0, 0.5, 2.9, 0], [0.07, 3.6, 1.2, -10], [0.15, 6.4, 0.9, -20], [0.21, 7.6, 1.6, -30], [0.27, 5.6, 3.4, -10], [0.33, 3.8, 2.6, 0], [0.38, 3.6, 0.9, -6], [0.46, 1.0, 0.8, 0], [0.52, -1.6, 1.0, 16], [0.57, -0.6, 2.4, 20], [0.63, 3.4, 1.4, -10], [0.7, 6.4, 0.9, -20], [0.76, 6.2, 1.8, -20], [0.84, 1.6, 2.6, 10], [0.94, -4.4, 2.4, 40], [1.1, -4, 2, 40]]);
  const d = recipe('dive').cut(0.1, 0.32), o = join(m, d, 0.9, 0.2, { hips: true }); free(o, 0, o.dur); o.marks = {};
  windmill(o, [[0, 0.6], [0.1, 0.68], [0.3, 1.2], [0.6, 2.0], [0.86, 2.66], [o.dur, 3.05]], [[0, 0.1], [0.1, 0.2], [0.28, 0.72], [0.55, 1.4], [0.82, 2.06], [o.dur, 2.36]], [[0.02, 0], [0.14, 1], [0.94, 1], [o.dur, 0]]);
  return mark(o, { slip: 0.12, over: 0.86 });
});
