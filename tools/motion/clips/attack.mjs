// Blows at the rat, throws, falls. Every recipe marks when it hits (hit) or lets go (release) and the top of the wind-up (hold).
import { book, retarget, best, frozen, amp, ampHips, turn, when, mark, snap, bounce, hand, palmOf, palmDown, fist, shift, shiftFoot, join, layer, face, carry, scaleTurn, curve, mq, FPS } from './kit.mjs';
const clip = book('attack.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qfromEuler } = mq, RAD = Math.PI / 180;
const speedOf = (b) => (X, f, m) => { const A = m.fk(Math.max(0, f - 1)), B = m.fk(Math.min(m.n - 1, f + 1)); return Math.hypot(...B.P[b].map((x, i) => x - A.P[b][i])); }, fast = speedOf(12);
const rage = { mouth: [[0, 0.3], [0.5, 0.7], [1.3, 1.1], [1.9, 0.5]], brow: [[0, 0.9], [2, 0.8]], eye: [[0, 1.2], [1.2, 1.35], [2, 1.15]] };

// ---------------------------------------------------------------------------------------------------------------- blows
clip('smash_a', { local: true, tags: ['smash', 'attack', 'two-hands'], root: 'path', desc: 'both hands high over the head, down to the floor', face: rage }, () => { const m = retarget('79_01', { from: 1.7, to: 3.8 }), hold = when(m, 0.3, 1.0, (X) => X.P[12][1] + X.P[8][1]), hit = when(m, 1.0, 1.4, (X) => -X.P[12][1] - X.P[8][1]); return bounce(snap(mark(m, { hold, hit }), hit, { of: 'palms', at: hold }), hit, 0.9); });
clip('smash_b', { local: true, tags: ['smash', 'attack', 'two-hands'], root: 'path', desc: 'heaves it up behind his head and slams it down, the whole back goes with it, deep into the knees', face: rage }, () => {
  // (80_71 chops wood on a block at hip height; ours hits the floor: hips, knees and back go down the rest of the way)
  const m = face(retarget('80_71', { from: 5.5, to: 6.62 })), up = when(m, 0.2, 0.62, (X) => X.P[12][1] + X.P[8][1]), hit = up + 0.27, g = m.warp([[0, 0], [up, up], [up + 0.07, up + 0.1], [up + 0.13, up + 0.18], [0.74, hit], [1.0, hit + 0.42], [1.12, hit + 0.62]]), e = hit + 0.12, end = g.dur;
  shift(g, [[0, [0, -0.6, 0]], [up - 0.05, [0, 0.35, 0.9]], [up + 0.05, [0, 0.3, 0.8]], [hit, [0, -4.4, -2.2]], [e, [0, -4.7, -2.3]], [e + 0.3, [0, -2.6, -1.2]], [end, [0, -0.2, 0]]]);
  turn(g, 'hips', [[0, [0, 0, 0]], [up, [-9, 0, 0]], [hit, [34, 0, 0]], [e, [36, 0, 0]], [e + 0.35, [16, 0, 0]], [end, [2, 0, 0]]]); turn(g, 'spine', [[0, [0, 0, 0]], [up, [-9, 0, 0]], [hit, [16, 0, 0]], [e + 0.3, [8, 0, 0]], [end, [0, 0, 0]]]); turn(g, 'chest', [[0, [0, 0, 0]], [up, [-8, 0, 0]], [hit, [14, 0, 0]], [e + 0.3, [6, 0, 0]], [end, [0, 0, 0]]]); turn(g, 'head', [[0, [0, 0, 0]], [up, [12, 0, 0]], [hit, [-30, 0, 0]], [e + 0.3, [-14, 0, 0]], [end, [0, 0, 0]]]);
  // the hands: from behind his head over the top and down, faster and faster until the floor stops them; the pan trails behind them and whips through at the end
  const T0 = up - 0.01, X0 = g.fk(g.frame(T0)), c0 = mul(add(palmOf(g, X0, 0), palmOf(g, X0, 1)), 0.5), S = (t) => clamp((t - T0) / (hit - T0)) ** 1.8, arc = curve([[0, c0], [0.3, [0, 25.6, 6]], [0.66, [0, 16.5, 11.6]], [1, [0.05, 2.5, 8.8]]]), way = curve([[0, 132], [0.35, 116], [0.72, 78], [1, -7]]);
  for (const s of [0, 1]) hand(g, s, (t) => { const u = S(t), p = arc(u), a = way(u) * RAD, tool = [0, Math.sin(a), Math.cos(a)], fingers = [0, -Math.cos(a), Math.sin(a)]; return { p: add(p, add([s ? -0.4 : 0.4, 0, 0], mul(tool, s ? 0.45 : -0.45))), q: fist(s, tool, fingers), out: [s ? -0.8 : 0.8, 0.6, 0] }; }, [[up - 0.1, 0], [up + 0.03, 1], [e, 1], [e + 0.3, 0]]);
  return bounce(mark(g, { hold: up, hit }), hit, 0.9);
});
clip('slam_a', { local: true, tags: ['slam', 'attack', 'two-hands'], root: 'still', hold: 1, desc: 'both hands up behind his head and down flat onto a counter in front of him (13 to 16 high); stays there, leaning on them', face: rage, grip: { L: [[0, 'open'], [0.7, 'flat']], R: [[0, 'open'], [0.7, 'flat']] } }, () => {
  // (80_71 once more: there the block he chops on is as high as our counters. What he strikes stops his hands, his weight comes after them. No axe here: the hands side by side, and nearer to him)
  const m = face(retarget('80_71', { from: 5.36, to: 6.62 })), up = when(m, 0.3, 0.85, (X) => X.P[12][1] + X.P[8][1]), hit = when(m, up, up + 0.32, (X, f) => -Math.abs((palmOf(m, X, 0)[1] + palmOf(m, X, 1)[1]) / 2 - 14.4)), near = [[up + 0.02, 1], [hit, 0.66]], k = curve(near);
  for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t, X) => { const p = palmOf(m, X, s), h = X.P[0], w = ss(0.1, 0.34, t); return { p: [lerp(p[0], h[0] + g * lerp(2.1, 2.6, ss(up, hit, t)), w), p[1], h[2] + (p[2] - h[2]) * k(t)], out: [g * 1.4 * w, 0, 0] }; }); hand(m, s, (t, X) => ({ p: palmOf(m, X, s), q: palmDown(s, 14, 8) }), [[up + 0.03, 0], [hit - 0.01, 1]]); }
  const a = snap(mark(m, { hold: up, hit }), hit, { of: 'palms', at: up }), r = join(a, frozen(a, hit, 0.8), hit, 0.04, { align: false }); shift(r, [[hit, [0, 0, 0]], [hit + 0.1, [0, -0.9, 0.3]], [hit + 0.4, [0, -0.5, 0.2]]]); turn(r, 'spine', [[hit, [0, 0, 0]], [hit + 0.09, [7, 0, 0]], [hit + 0.4, [3, 0, 0]]]); turn(r, 'head', [[0, [0, 0, 0]], [hit, [-6, 0, 0]], [hit + 0.1, [-16, 0, 0]], [hit + 0.5, [-10, 0, 0]]]);
  const P = [0, 1].map((s) => palmOf(r, r.fk(r.frame(hit)), s)); for (const s of [0, 1]) hand(r, s, () => ({ p: P[s], q: palmDown(s, 14, 8) }), [[hit - 0.01, 0], [hit + 0.02, 1]]); return bounce(mark(r, { hold: up, hit }), hit, 0.5);
});
clip('slam_b', { local: true, tags: ['slam', 'attack', 'two-hands'], root: 'still', hold: 1, desc: 'swings a rolling pin up over his brow in both fists, where it stands upright, and slams it flat onto the counter in front of him; stays there', hands: 'L', grip: { L: [[0, 'grip']], R: [[0, 'grip']] }, face: rage }, () => {
  // (the same woodcutter: his body, his timing. His hands go where a pin wants them: at the brow the pin stands up - a wrist does not let it stand on top of stretched arms -, at the end it lies flat, the fists on the table)
  const m = face(retarget('80_71', { from: 5.36, to: 6.62 })), up = when(m, 0.3, 0.85, (X) => X.P[12][1] + X.P[8][1]), hit = up + 0.12, GAP = 2.5;
  turn(m, 'spine', [[up, [0, 0, 0]], [hit, [15, 0, 0]], [m.dur, [13, 0, 0]]]); turn(m, 'chest', [[up, [0, 0, 0]], [hit, [11, 0, 0]], [m.dur, [9, 0, 0]]]); turn(m, 'head', [[up, [0, 0, 0]], [hit, [-20, 0, 0]], [m.dur, [-18, 0, 0]]]); shift(m, [[up, [0, 0, 0]], [hit, [0, -1.1, -0.9]], [m.dur, [0, -0.9, -0.8]]]);
  const P = curve([[0, [1.2, 14.6, 7.6]], [0.2, [2.2, 17.5, 8.6]], [0.36, [2.0, 23.4, 6.4]], [up - 0.12, [1.1, 26.5, 2.8]], [up, [0.9, 26.9, 2.2]], [up + 0.05, [0.9, 24.6, 7.4]], [hit, [0.9, 14.1, 7.6]], [m.dur, [0.9, 14.1, 7.6]]]);
  const A = curve([[0, 96], [0.2, 78], [0.36, 34], [up - 0.12, -10], [up, -16], [up + 0.05, 26], [hit, 91], [m.dur, 91]]);
  for (let i = 0; i < 2; i++) for (const s of [0, 1]) hand(m, s, (t) => { const a = A(t) * Math.PI / 180, T = [-0.05, Math.cos(a), Math.sin(a)], p = P(t); return { p: p.map((v, c) => v + (s ? GAP * T[c] : 0)), q: fist(s, T, [0, -T[2], T[1]]), out: [(s ? -1 : 1) * 1.2, 0.4, 0] }; }, [[0, 0.6], [0.2, 1]]);
  const r = join(m, frozen(m, hit, 0.7), hit, 0.06, { align: false }); return bounce(mark(r, { hold: up, hit }), hit, 0.35);
});
clip('sweep_a', { tags: ['sweep', 'attack', 'two-hands', 'low'], root: 'path', desc: 'a long low swing across the floor, round behind him and through', face: rage }, () => {
  const m = retarget('64_01', { from: 1.2, to: 4.2 }), low = (X) => -X.P[12][1] - X.P[8][1]; return mark(m, { hold: when(m, 0.3, 1.2, (X) => X.P[12][1] + X.P[8][1]), hit: when(m, 1.2, 1.9, low) });
});
clip('sweep_floor', { local: true, tags: ['sweep', 'attack', 'one-hand', 'low'], root: 'path', desc: 'bends deep, winds up round his left hip and sweeps the pan backhand across the floor, the other arm flies out', hands: 'R', face: rage }, () => {
  const m = face(retarget('79_92', { from: 0.92, to: 2.25 })), hold = 0.56, hit = 0.68, end = m.dur;
  shift(m, [[0, [0, 0, 0]], [0.4, [0.4, -2.6, -1]], [hold, [0.7, -4.2, -1.8]], [hit, [0, -4.6, -1.8]], [0.86, [-0.8, -3.4, -1.2]], [end, [0, 0, 0]]]);
  turn(m, 'hips', [[0, [0, 0, 0]], [hold, [22, 6, 0]], [hit, [26, 0, 0]], [0.86, [20, -6, 0]], [end, [0, 0, 0]]]); turn(m, 'spine', [[0, [0, 0, 0]], [hold, [8, 6, 0]], [hit, [12, 0, 0]], [0.86, [10, -8, 0]], [end, [0, 0, 0]]]); turn(m, 'chest', [[0, [0, 0, 0]], [hold, [6, 6, 0]], [hit, [12, 0, 0]], [0.9, [6, -8, 0]], [end, [0, 0, 0]]]); turn(m, 'head', [[0, [0, 0, 0]], [hold, [-22, -10, 0]], [hit, [-34, 0, 0]], [0.9, [-18, 10, 0]], [end, [0, 0, 0]]]);
  // the hand skims the floor in one long arc from outside his left foot to far out on the right
  const arc = curve([[0.42, [5.6, 5.6, 4.5]], [hold, [5.4, 3.0, 6.4]], [0.63, [3.5, 2.2, 8.6]], [hit, [0, 2.0, 9.6]], [0.73, [-4.5, 2.1, 8.9]], [0.8, [-8.6, 3.2, 5.6]], [0.9, [-10, 5.2, 2.0]]]), way = curve([[0.42, [0.75, 0.1, -0.6]], [hold, [1, 0, -0.1]], [0.63, [0.86, -0.02, 0.5]], [hit, [0.42, -0.04, 0.9]], [0.73, [-0.32, 0, 0.94]], [0.8, [-0.86, 0.06, 0.5]], [0.9, [-0.95, 0.3, 0.1]]]);
  hand(m, 1, (t) => ({ p: arc(t), q: fist(1, way(t), [arc(t)[0] * 0.05, -1, 0.35]), out: [-0.8, 1.2, 0] }), [[0.3, 0], [0.48, 1], [0.8, 1], [0.96, 0]]); return mark(m, { hold, hit });
});

// ---------------------------------------------------------------------------------------------------------------- throws
clip('throw_a', { aka: ['throw_over_a'], tags: ['throw', 'throw_over', 'attack', 'overarm'], root: 'path', desc: 'winds up and throws overarm, stepping into it', face: rage }, () => {
  const m = retarget('124_01', { from: 2.2, to: 4.6 }); return mark(m, { release: when(m, 0.9, 1.6, fast), hold: when(m, 0.3, 1.2, (X) => -X.P[12][2] + X.P[0][2]) });
});
clip('throw_b', { aka: ['throw_over_b'], tags: ['throw', 'throw_over', 'attack', 'overarm'], root: 'path', desc: 'kicks his leg up, a huge wind-up, throws with his whole weight and stumbles after it', face: rage }, () => {
  const m = retarget('124_02', { from: 2.1, to: 4.6 }); return mark(m, { release: when(m, 0.7, 1.6, fast), hold: when(m, 0.3, 1.15, (X) => -X.P[12][2] + X.P[0][2]) });
});
clip('throw_under', { tags: ['throw', 'attack', 'underarm'], root: 'path', desc: 'a full circle of the arm, a long lunge, lets go low in front of him', face: rage }, () => {
  const m = retarget('124_13', { from: 1.35, to: 3.5 }); return mark(m, { release: when(m, 0.6, 1.2, fast), hold: when(m, 0.3, 0.8, (X) => X.P[12][1]) });
});
clip('toss_under', { tags: ['throw', 'underarm'], root: 'path', desc: 'swings his arm back and tosses it underarm', hands: 'R' }, () => {
  const m = retarget('124_12', { from: 0.75, to: 2.3 }); return mark(m, { release: when(m, 0.4, 0.8, fast), hold: when(m, 0.1, 0.5, (X) => -X.P[12][2] + X.P[0][2]) });
});
