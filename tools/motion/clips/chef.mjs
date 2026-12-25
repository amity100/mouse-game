// The chef after the rat: anger, running, throwing himself at the floor, climbing.
import { book, retarget, best, cycle, amp, ampHips, turn, shift, shiftFoot, layer, join, face, carry, hand, palmOf, plant, mark, when, scaleTurn, curve, mq, FPS } from './kit.mjs';
const clip = book('chef.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qfromEuler, qconj, qrot, qyaw, qy } = mq, RAD = Math.PI / 180;
clip('run_a', { tags: ['run', 'gait'], desc: 'runs, big arms' }, () => cycle(retarget('35_20', { run: true }), { strides: 1, foot: 1 }));
clip('sprint', { tags: ['run', 'fast'], desc: 'sprints flat out' }, () => cycle(retarget('104_37', { run: true }), { strides: 1, foot: 1 }));

// ------------------------------------------------------------------------------------------------ after something on the floor
/** a run bent double: the legs of a jog, the trunk thrown forward, the arms reach for the floor in turns with what is left of their swing */
const low = (m, { pitch = [16, 20, 16], look = -34, down = 2.2, reach = -62, swing = 0.5, elbow = 0.4 } = {}) => {
  shift(m, [[0, [0, -down, -0.9]]]); amp(m, ['shL', 'shR'], swing, 3); scaleTurn(m, ['elL', 'elR'], elbow); turn(m, 'hips', [[0, [pitch[0], 0, 0]]]); turn(m, 'spine', [[0, [pitch[1], 0, 0]]]); turn(m, 'chest', [[0, [pitch[2], 0, 0]]]); turn(m, 'neck', [[0, [look * 0.4, 0, 0]]]); turn(m, 'head', [[0, [look * 0.6, 0, 0]]]);
  turn(m, 'shL', [[0, [reach, 0, 4]]]); turn(m, 'shR', [[0, [reach, 0, -4]]]); return ampHips(m, [1.3, 1.25, 1], 0.6);
};
clip('chase_low', { local: true, tags: ['run', 'chase_low'], desc: 'runs bent double after something on the floor, both arms reaching down in front of him', grip: { L: [[0, 'claw']], R: [[0, 'claw']] } }, () => low(cycle(retarget('02_03', { run: true }), { strides: 1, foot: 1 })));
// ------------------------------------------------------------------------------------------------ up again
clip('get_up_belly', { tags: ['get_up', 'up'], root: 'path', rootOpt: { turn: 0.4 }, low: true, desc: 'from his belly: pushes himself up, a knee under him, a hand on the floor, stands' }, () => {
  const m = retarget('140_01', { from: 1.35, to: 4.75 }); return mark(m.warp([[0, 0], [0.75, 0.38], [1.7, 0.95], [2.6, 1.5], [3.4, 2.15]]), { up: 1.95 });
});
clip('get_up_back', { tags: ['get_up', 'up'], root: 'path', rootOpt: { turn: 0.4 }, low: true, desc: 'from his back: sits up with a swing, over a hand and a knee, stands' }, () => {
  const m = retarget('140_08', { from: 0.95, to: 5.6 }); return mark(m.warp([[0, 0], [0.95, 0.55], [1.6, 0.85], [2.75, 1.3], [3.9, 2.0], [4.65, 2.6]]), { up: 2.35 });
});
clip('get_up_seat', { tags: ['get_up', 'up'], root: 'path', rootOpt: { turn: 0.4 }, low: true, desc: 'from sitting on the floor: rolls over a hand and a knee and gets to his feet' }, () => {
  const m = retarget('140_08', { from: 2.25, to: 5.6 }); return mark(m.warp([[0, 0], [1.4, 0.6], [2.6, 1.35], [3.35, 1.95]]), { up: 1.7 });
});
clip('jog_a', { tags: ['run', 'gait'], desc: 'jogs' }, () => cycle(retarget('02_03', { run: true }), { strides: 1, foot: 1 }));
clip('jog_b', { tags: ['run', 'gait', 'heavy'], desc: 'a heavy, slow run' }, () => cycle(retarget('111_23', { run: true }), { strides: 1, foot: 0 }));
clip('jog_c', { tags: ['run', 'gait'], desc: 'trots' }, () => cycle(retarget('111_24', { run: true }), { strides: 1, foot: 1 }));
clip('dive', { local: true, tags: ['dive', 'grab', 'attack', 'two-hands'], root: 'path', rootOpt: { turn: 0.4 }, low: true, then: 'get_up_belly', desc: 'throws himself full length at the floor, both hands out, and lies there on his belly', grip: { L: [[0, 'claw'], [0.92, 'fist'], [1.5, 'relax']], R: [[0, 'claw'], [0.92, 'fist'], [1.5, 'relax']] } }, () => {
  // three strides bent low (127_24), the flight in the pose of a man lying on his face, the landing of 90_16: the belly hits, the legs fly up and drop
  const run = face(retarget('127_24', { from: 0, to: 0.62, run: true, feet: { L: [[0, 0.12]], R: [[0.36, 0.48]] } })), none = { L: [], R: [] }, air = retarget('90_16', { from: 4.6, to: 5.1, feet: none }), hit = retarget('90_16', { from: 3.7, to: 5.3, feet: none }), T0 = 0.47, T1 = 0.9;
  const m = join(join(run, air, T0, 0.24, { hips: true }), hit, T1, 0.12, { hips: true }), f0 = m.frame(T0), p0 = m.getP(f0), v0 = mul(sub(m.getP(f0 + 1), m.getP(f0 - 3)), FPS / 4), fl = T1 - T0, y1 = 3.2, vy = (y1 - p0[1] + 70 * fl * fl) / fl;
  carry(m, (t, p) => { if (t <= T0) return null; const u = Math.min(t, T1) - T0, s = Math.max(0, t - T1), z = p0[2] + 31 * u + 31 * 0.13 * (1 - Math.exp(-s / 0.13)), y = t < T1 ? p0[1] + vy * u - 70 * u * u : p[1]; return [p0[0], y, z]; });
  void v0;
  // the arms: thrown forward as he leaves the floor, stretched out in front of him all the way, flat on the floor when he comes down
  for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t, X, f) => { const H = X.P[0], C = X.P[2], u = ss(T0 - 0.1, T0 + 0.22, t), reach = lerp(14.4, 16.8, ss(T0, T1 - 0.05, t)) - 2.2 * ss(T1 + 0.05, T1 + 0.4, t) - 3.4 * ss(T1 + 0.6, T1 + 1.5, t), y = Math.max(0.34, lerp(C[1] - 3.2, H[1] - 5 * ss(T0 + 0.05, T1 - 0.02, t), u)); return { p: [H[0] + g * (lerp(3.2, 1.6, u) + 1.7 * ss(T1 + 0.6, T1 + 1.5, t)), y, H[2] + reach], q: qmul(qfromEuler(lerp(-0.9, -1.5, ss(T1 - 0.2, T1, t)), 0, 0), qfromEuler(0, Math.PI - g * 0.2, 0)), out: [g * 1.2, 1, 0] }; }, [[T0 - 0.12, 0], [T0 + 0.12, 1]]); }
  turn(m, 'head', [[0, [0, 0, 0]], [T0, [-10, 0, 0]], [T1 - 0.1, [-22, 0, 0]], [T1 + 0.05, [8, 0, 0]], [T1 + 0.3, [0, 0, 0]]]);
  return mark(m, { leave: T0, grab: T1 - 0.02, land: T1 + 0.04 });
});
