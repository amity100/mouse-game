// Fright: first the body, then the head. Everybody jumps differently.
import { book, retarget, best, cycle, FPS, amp, ampHips, turn, turnFoot, flatFoot, knees, kneeAt, living, sink, drift, face, plant, shift, shiftFoot, hand, palmOf, carry, scaleTurn, straight, pitchTo, handQ, footTo, palmTo, frozen, free, mark, when, layer, join, curve, series, keysOf, mq } from './kit.mjs';
import { ARMS, UPPER } from '../rig.mjs';
const clip = book('fright.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qrot, qfromEuler, qslerp, norm, cross, dot, mad } = mq, RAD = Math.PI / 180;
const wide = { mouth: [[0, 0.1], [0.12, 0.85], [0.5, 0.6], [1.1, 0.35]], brow: [[0, -0.2], [0.1, -1], [1.2, -0.7]], eye: [[0, 1], [0.08, 1.6], [1.3, 1.4]] }, open = { L: [[0, 'open'], [0.9, 'claw']], R: [[0, 'open'], [1.0, 'claw']] };

clip('startle_a', { tags: ['startle'], root: 'path', desc: 'jumps out of his skin, knees up, arms flung up, ends crouched on guard', face: wide, grip: open }, () => retarget('120_15', { from: 3.2, to: 5.6 }));
clip('startle_back_a', { tags: ['startle_back', 'startle', 'jump'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'jumps a stride backwards off both feet, arms up in front of him, lands deep and stays on his guard', face: wide, grip: open }, () => {
  // (recorded off a ledge three units high: the drop is taken out while he flies; the long wind-up of somebody who means to jump is cut to a flinch)
  const m = face(sink(retarget('81_13', { from: 0.62, to: 2.06, feet: { L: [[0, 0.3], [0.75, 1.36]], R: [[0, 0.3], [0.75, 1.44]] } }), [[0.33, 3.3], [0.74, 0]])), g = m.warp([[0, 0], [0.3, 0.17], [0.75, 0.6], [1.0, 0.86], [1.44, 1.42]]);
  free(g, 0.11, 0.56); shift(g, [[0, [0, -1.1, -0.2]], [0.08, [0, -1.0, -0.2]], [0.2, [0, -0.35, 0]], [0.3, [0, 0, 0]]]);
  turn(g, 'spine', [[0, [4, 0, 0]], [0.16, [-6, 0, 0]], [0.4, [-10, 0, 0]], [0.62, [2, 0, 0]], [1.0, [-4, 0, 0]]]); turn(g, 'head', [[0, [0, 0, 0]], [0.12, [-14, 0, 0]], [0.4, [10, 0, 0]], [1.0, [6, 0, 0]]]);
  return mark(g, { peak: 0.38, land: 0.6 });
});
clip('startle_back_b', { tags: ['startle_back', 'startle', 'jump'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'both arms fly up over his head, a high hop back, sits deep into the landing', face: wide, grip: open }, () => {
  const m = face(sink(retarget('81_12', { from: 0.84, to: 2.3, feet: { L: [[0, 0.28], [0.84, 1.24]], R: [[0, 0.28], [0.84, 1.46]] } }), [[0.31, 3.3], [0.84, 0]])), g = m.warp([[0, 0], [0.28, 0.16], [0.84, 0.62], [1.46, 1.36]]);
  free(g, 0.1, 0.57); shift(g, [[0, [0, -1.3, -0.3]], [0.07, [0, -1.2, -0.3]], [0.2, [0, -0.5, 0]], [0.3, [0, 0, 0]]]);
  turn(g, 'head', [[0, [0, 0, 0]], [0.14, [-12, 0, 0]], [0.45, [8, 0, 0]], [1.2, [4, 0, 0]]]);
  return mark(g, { peak: 0.4, land: 0.62 });
});
clip('startle_back_c', { tags: ['startle_back', 'startle', 'stagger'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'three hasty steps backwards, arms spread low, eyes on the floor in front of him', face: wide, grip: open }, () => {
  const m = face(retarget('76_11', { from: 0.36, to: 2.42 })), g = m.speed(1.55); return mark(g, { peak: 0.34, land: 1.1 });
});

// ---------------------------------------------------------------------------------------------------------------- backing away
/** a loop of steps that goes BACKWARDS: cycle() lays its way along +z, so he faces -z in it: he is turned round, and the way with him (its speed is less than nothing) */
const backwards = (m) => { const v = m.meta.travel; m.place(0, 0, Math.PI); for (let f = 0; f < m.n; f++) m.root.set([0, -v * f / FPS, 0], f * 3); m.meta.travel = -v; return m; };
const dread = { mouth: [[0, 0.7]], brow: [[0, -0.9]], eye: [[0, 1.45]] };
clip('back_off', { local: true, tags: ['back_off', 'backwards'], desc: 'walks backwards, quickly, his eyes on what he backs away from; the arms a little out from his sides', face: dread, grip: { L: [[0, 'open']], R: [[0, 'open']] } }, () => backwards(cycle(retarget('141_31', { from: 0.2, to: 4 }), { strides: 1, foot: 1 })));

// ---------------------------------------------------------------------------------------------------------------- between his legs
/** a hop out of the walk, both feet land wide (22_16, a jumping jack), knees over the feet; there he stands bent and looks at what runs through between them; hops back together */
const hop = () => {
  const m = face(retarget('22_16', { from: 0.92, to: 2.2 })).warp([[0, 0], [0.53, 0.42], [0.6, 0.5], [0.64, 1.1], [0.68, 1.16], [1.1, 1.54], [1.17, 1.76]]);
  drift(m, 0.05, 0.42, 0, 2); drift(m, 1.16, 1.52, 1.9, 0.6); const out = [[0.1, 0], [0.42, 1], [1.16, 1], [1.46, 0]];
  shiftFoot(m, 0, out.map(([t, k]) => [t, [-1.35 * k, 0, 0.9 * k]])); shiftFoot(m, 1, out.map(([t, k]) => [t, [0.85 * k, 0, 1.5 * k]])); for (const s of [0, 1]) turnFoot(m, s, out.map(([t, k]) => [t, 26 * k])); return knees(m, out.map(([t, k]) => [t, 40 * k]));
};
const horror = { mouth: [[0, 0.15], [0.14, 0.9], [0.5, 1.15], [1.0, 1.0], [1.5, 0.4]], brow: [[0, -0.3], [0.1, -1], [1.7, -0.8]], eye: [[0, 1.1], [0.1, 1.65], [1.4, 1.5], [1.8, 1.25]] };
/** the wide stance itself: the pose of stride_over between the legs' landing and the hop back, kept alive by an uneasy man's weight shifts */
const astride = (m) => {
  shift(m, [[0.36, [0, 0, 0]], [0.52, [0, -1.0, -0.7]], [0.68, [0, -0.4, -1.2]], [0.84, [0, 0.25, -1.2]], [1.04, [0, -0.45, -1.3]], [1.17, [0, -0.7, -0.9]], [1.45, [0, 0, 0]]]);
  turn(m, 'hips', [[0.1, [0, 0, 0]], [0.36, [3, 0, 0]], [0.56, [24, 0, 0]], [0.7, [22, 0, 0]], [1.06, [24, 0, 0]], [1.4, [3, 0, 0]], [1.7, [0, 0, 0]]]); turn(m, 'spine', [[0.2, [0, 0, 0]], [0.44, [6, 0, 0]], [0.62, [21, 0, 0]], [1.1, [19, 0, 0]], [1.42, [3, 0, 0]]]); turn(m, 'chest', [[0.24, [0, 0, 0]], [0.48, [4, 0, 0]], [0.66, [17, 0, 0]], [1.12, [14, 0, 0]], [1.46, [2, 0, 0]]]);
  turn(m, 'neck', [[0, [8, 0, 0]], [0.3, [10, 0, 0]], [0.6, [18, 0, 0]], [0.95, [27, 0, 0]], [1.14, [22, 4, 0]], [1.45, [4, 14, 0]], [1.8, [4, 20, 0]]]); turn(m, 'head', [[0, [10, 0, 0]], [0.3, [12, 0, 0]], [0.58, [14, 0, 0]], [0.95, [34, 0, 0]], [1.14, [26, 6, 0]], [1.5, [8, 26, 0]], [1.8, [8, 34, 0]]]);
  for (const s of [0, 1]) { const g = s ? -1 : 1, up = curve(s ? [[0.4, 9], [0.62, 6.6], [0.86, 7.2], [1.1, 5.6]] : [[0.4, 8], [0.62, 5], [0.88, 6.2], [1.1, 5.4]]); hand(m, s, (t, X) => ({ p: add(X.P[0], [g * (s ? 9.2 : 9.6), up(t), s ? 4.4 : 5.4]), q: qmul(qfromEuler(0, g * 0.7, 0), qfromEuler(s ? -2.3 : -2.0, Math.PI, 0)), out: [0, -0.6, -1] }), [[0.38, 0], [0.62, 1], [1.12, 1], [1.5, 0]]); }
  return m;
};
clip('stride_over', { local: true, tags: ['startle', 'over', 'jump'], root: 'path', rootOpt: { turning: false }, face: horror, grip: { L: [[0, 'open']], R: [[0, 'open']] }, desc: 'hops, legs fly apart, stands astride bent forward and stares at what runs through between his feet, hops together again' }, () => mark(astride(hop()), { over: 0.74 }));
clip('astride', { local: true, tags: ['startle', 'over', 'hold'], face: { mouth: [[0, 1]], brow: [[0, -1]], eye: [[0, 1.6]] }, grip: { L: [[0, 'open']], R: [[0, 'open']] }, desc: 'stands astride, bent forward, and stares at the floor between his feet: a pose to be held, uneasy, his weight goes from leg to leg' }, () => {
  const wait = best(face(retarget('40_10', { from: 0, to: 9 }), { avg: 9 }), { from: 0.5, to: 8, min: 4, max: 6 }); return living(astride(hop()), 0.9, wait, { gain: 0.8, hips: 0.8 });
});

// ---------------------------------------------------------------------------------------------------------------- what is that? - and back onto his seat
/** both hands on his knees, elbows out, w: weight (keys) */
const onKnees = (m, w, up = 0.6) => { for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t, X, f) => { const k = kneeAt(m, f, s), hip = add(m.getP(f), qrot(m.getQ(f, 0), m.rig.off[s ? 16 : 13])), a = m.getFp(f, s), th = norm(sub(hip, k)), sh = norm(sub(a, k)), out = norm(mul(add(th, sh), -1)); return { p: add(add(k, mul(out, 1.5)), mul(th, up)), q: handQ(add([-g * 0.8, -0.25, 0.1], mul(sh, 0.45)), mul(out, -1)), out: [g * 3, 0.4, -0.4] }; }, w); } return m; };
/** a hand flat on the floor at (x, z), fingers forward and a little inward */
const onFloor = (m, s, x, z, w, inn = 18) => { const g = s ? -1 : 1; return hand(m, s, () => ({ p: [x, 0.36, z], q: handQ([-g * Math.sin(inn * RAD), 0, Math.cos(inn * RAD)], [0, -1, 0]), out: [g * 2.4, 0.6, -0.6] }), w); };
/** goes down with his whole trunk, hands on his knees, then on the floor, until his nose is a hand's breadth over it (77_08: the way his weight goes back and the knees give) */
const peer = () => {
  const m = face(retarget('77_08', { from: 0.72, to: 2.5, feet: { L: [[0, 1.78]], R: [[0, 1.78]] } })).warp([[0, 0], [0.24, 0.24], [0.8, 0.84], [1.1, 1.2], [1.78, 2.3]]); scaleTurn(m, ['clavL', 'clavR'], 0.6); flatFoot(m, 0);
  shiftFoot(m, 0, [[0, [0.3, 0, 0.8]]]); shiftFoot(m, 1, [[0, [-0.7, 0, -0.1]]]); turnFoot(m, 0, [[0, 8]]); turnFoot(m, 1, [[0, 14]]); knees(m, [[0, 8], [0.5, 18], [1.0, 34]]);
  carry(m, (t, p) => { const u = ss(0.3, 1.12, t); return [lerp(p[0], 0.1, u) - 0.5 * ss(1.2, 1.6, t) + 1.0 * ss(1.75, 2.15, t), lerp(p[1], 8.6 - 0.6 * ss(1.3, 1.7, t) + 0.25 * ss(1.8, 2.2, t), u), lerp(p[2], -4.4 + 0.6 * ss(1.3, 1.7, t), u)]; }, 0);
  const yaw0 = series(m, (X) => mq.qyaw(X.Q[0]) / RAD, 0.05); turn(m, 'hips', keysOf(m.dur, (t) => [0, -yaw0(t) * ss(0.4, 1, t) + 5 * ss(1.2, 1.6, t) - 8 * ss(1.75, 2.1, t), 0]));
  pitchTo(m, { hips: [[0, 0], [0.6, 30], [1.12, 78], [1.7, 82], [2.3, 81]], spine: [[0, 6], [0.6, 68], [1.12, 104], [1.7, 107], [2.3, 106]], chest: [[0, 6], [0.6, 76], [1.12, 122], [1.7, 126], [2.3, 125]], neck: [[0, 20], [0.6, 76], [1.12, 118], [1.6, 112], [2.3, 114]], head: [[0, 26], [0.3, 46], [0.7, 66], [1.12, 82], [1.6, 70], [2.3, 74]] }, [[0.12, 0], [0.7, 0.8], [1.1, 1]], [[0, 0], [1, 0.8]]);
  turn(m, 'head', [[0.7, [0, 0, 0]], [1.2, [0, 5, 10]], [1.55, [0, 5, 13]], [1.95, [0, -5, -9]], [2.3, [0, -5, -12]]]);
  onKnees(m, [[0.2, 0], [0.55, 1], [0.7, 1], [0.92, 0]]); onFloor(m, 0, 4.7, 5.6, [[0.74, 0], [1.04, 1]]); return onFloor(m, 1, -4.8, 6.3, [[0.68, 0], [0.98, 1]]);
};
clip('peer_down', { local: true, tags: ['look', 'peer', 'crouch'], heading: 0, hold: 1, low: true, face: { mouth: [[0, 0.05], [0.9, 0.15], [1.5, 0.35]], brow: [[0, 0.1], [0.5, 0.35], [1.4, -0.25], [2.2, 0.2]], eye: [[0, 1], [0.6, 0.75], [1.3, 1.25], [2.2, 1.1]] }, desc: 'bends right down, hands on his knees, until his face is just over the floor, tilts his head one way and the other; stays there' }, () => mark(peer(), { low: 1.15 }));
/** from there: he throws himself back - head first, then the whole back unrolls, the feet lose the floor, he lands on his seat, the legs fly up, the hands catch him behind */
clip('recoil_sit', { local: true, tags: ['startle', 'fall', 'fall_sit'], heading: 0, root: 'path', rootOpt: { turning: false }, low: true, hold: 1, face: { mouth: [[0, 0.3], [0.08, 1.0], [0.5, 1.2], [0.75, 0.6], [1.6, 0.45]], brow: [[0, 0], [0.08, -1], [1.7, -0.85]], eye: [[0, 1.1], [0.06, 1.7], [1.7, 1.5]] }, grip: { L: [[0, 'relax'], [0.12, 'open'], [0.6, 'flat']], R: [[0, 'relax'], [0.12, 'open'], [0.6, 'flat']] }, desc: 'from bending over it (peer_down): recoils, falls back onto his seat, legs in the air, catches himself on his hands and sits there staring' }, () => {
  const p = peer(), m = frozen(p, p.dur, 1.9), h0 = m.getP(0), F = [m.getFp(0, 0), m.getFp(0, 1)], H = [0, 1].map((s) => palmOf(m, m.fk(0), s)), L = 0.53;
  const path = curve([[0, [0, 0]], [0.07, [-0.12, 0.25]], [0.15, [0.12, -0.35]], [0.24, [0.3, -1.6]], [0.34, [-0.9, -3.1]], [0.44, [-3.2, -4.5]], [L, [-5.95, -5.6]], [0.62, [-5.35, -6.2]], [0.72, [-6.05, -6.5]], [0.95, [-6.1, -6.6]], [1.9, [-6.15, -6.6]]]);
  carry(m, (t) => { const [y, z] = path(t); return [h0[0], h0[1] + y, h0[2] + z]; }, 0);
  pitchTo(m, { hips: [[0, 81], [0.12, 80], [0.24, 52], [0.36, 8], [L, -44], [0.62, -78], [0.95, -66], [1.4, -62]], spine: [[0, 106], [0.1, 105], [0.24, 62], [0.36, 14], [L, -26], [0.64, -46], [0.95, -36], [1.4, -32]], chest: [[0, 125], [0.08, 124], [0.22, 66], [0.34, 10], [L, -26], [0.66, -46], [0.95, -34], [1.4, -28]], neck: [[0, 114], [0.06, 114], [0.2, 48], [0.32, -6], [L, -14], [0.66, -24], [0.95, -18], [1.4, -10]], head: [[0, 74], [0.05, 76], [0.17, 28], [0.3, -14], [0.44, -8], [L, 4], [0.62, 16], [0.8, 6], [1.0, 2], [1.4, 4]] }, 1, 0.9);
  turn(m, 'head', [[0, [0, 0, 0]], [0.2, [0, 6, 4]], [0.6, [0, -4, -5]], [1.2, [0, 3, 6]], [1.9, [0, 3, 6]]]);
  footTo(m, 0, [[0, ...F[0], 0, 8], [0.2, F[0][0], 0.9, F[0][2] + 0.1, 8, 8], [0.3, 4.0, 1.9, 0.5, -12, 10], [0.42, 4.4, 4.6, 0.9, -34, 12], [L, 4.8, 6.9, 0.3, -58, 16], [0.66, 5.2, 9.9, -2.4, -80, 20], [0.82, 5.0, 6.0, -1.5, -54, 18], [0.98, 4.5, 1.3, -1.6, -20, 14], [1.05, 4.5, 0.72, -1.7, 0, 14], [1.9, 4.5, 0.7, -1.7, 0, 14]]);
  footTo(m, 1, [[0, ...F[1], 0, 14], [0.17, F[1][0], 0.9, F[1][2] + 0.2, 10, 14], [0.27, -3.6, 2.3, 0.5, -14, 14], [0.4, -4.0, 5.4, 0.8, -40, 16], [L, -4.6, 7.6, 0.2, -64, 20], [0.64, -5.0, 9.3, -1.8, -78, 24], [0.8, -4.6, 4.8, 0.0, -52, 26], [0.92, -4.2, 1.4, 0.7, -52, 28], [1.0, -4.1, 1.25, 0.8, -58, 30], [1.9, -4.1, 1.25, 0.8, -56, 30]]);
  knees(m, [[0, 0], [0.4, -20], [0.7, -26], [1.1, -14]]); plant(m, { L: [[0, 0.18], [1.06, 1.9]], R: [[0, 0.15]] });
  for (const s of [0, 1]) { const g = s ? -1 : 1, d = s ? -0.03 : 0, B = [g * 5.3, 0.4, h0[2] - 6.4 - 7.2 + (s ? 0.8 : 0)]; palmTo(m, s, [[0, ...H[s]], [0.09, H[s][0], H[s][1] + 0.2, H[s][2]], [0.2 + d, g * 6.6, 7.6, 3.4], [0.31 + d, g * 7.6, 14.2, 0.6], [0.4 + d, g * 8.6, 12.6, -5.4], [0.48 + d, g * 7.6, 6.4, -11.2], [0.56 + d, B[0], 0.7, B[2] + 0.4], [0.62, ...B], [1.9, ...B]], { q: (t) => qslerp(handQ([-g * 0.3, -0.1, 0.95], [0, -1, 0]), qslerp(handQ([g * 0.35, 0.9, 0.2], [0, -0.2, 1]), handQ([g * 0.75, -0.05, -0.65], [0, -1, 0]), ss(0.34, 0.54, t)), ss(0.08, 0.3, t)), out: (t) => [g * 1.5, 0.2 - 0.5 * ss(0.3, 0.6, t), -1.2 * ss(0.2, 0.5, t)] }); }
  return mark(m, { land: L });
});

// ---------------------------------------------------------------------------------------------------------------- it rains pans
/** both forearms over the head, hands on top and behind it, elbows in front of the face; lift(t): how far the hands have come off it */
const roof = (m, w, lift = () => 0) => { for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t, X) => { const H = X.Q[4], u = lift(t); return { p: add(X.P[4], qrot(H, [g * (1.5 + 2.6 * u), (s ? 5.0 : 4.6) + 1.2 * u, (s ? -0.7 : 0.5) + 2.8 * u])), q: qmul(H, handQ([-g * (0.85 - 0.6 * u), 0.15 + 0.8 * u, -0.5 + 0.4 * u], [-g * 0.15, -1 + 0.6 * u, -0.1 - 0.9 * u])), out: qrot(H, [g * 0.9, -0.6, 2.2]) }; }, w); } return m; };
/** a man on his feet who ducks: k(t) 0 = upright .. 1 = deep in his knees, bent, head drawn in; jolt(t): a wince */
const duck = (m, k, jolt = () => 0) => {
  const d = m.dur, K = (f) => keysOf(d, f, 1 / 30); shift(m, K((t) => [0.3 * k(t), -4.7 * k(t) - 0.55 * jolt(t), -1.5 * k(t)])); knees(m, K((t) => 16 * k(t)));
  const P = (a, b, lag, j) => K((t) => lerp(a, b, k(t - lag)) + j * jolt(t - lag)); return pitchTo(m, { hips: P(0, 34, 0, 2), spine: P(4, 52, 0.02, 4), chest: P(4, 60, 0.03, 6), neck: P(12, 74, 0.02, 6), head: P(4, 84, 0, 8) }, K((t) => ss(0, 0.15, k(t + 0.03))));
};
const scared = { mouth: [[0, 0.1], [0.12, 0.8], [0.5, 0.45]], brow: [[0, -0.3], [0.1, -1]], eye: [[0, 1.2], [0.12, 0.25], [0.5, 0.3]] }, calmMan = (from, to) => straight(face(retarget('137_41', { from, to }), { avg: 9 }), { hips: 0.3, chest: 0.3, head: 0.4 }), roofGrip = { L: [[0, 'flat']], R: [[0, 'flat']] };
const winces = (T) => (t) => { let v = 0; for (const [a, h] of T) { const u = t - a; if (u > 0 && u < 0.5) v = Math.max(v, h * (u < 0.07 ? ss(0, 0.07, u) : 1 - ss(0.07, 0.5, u))); } return v; };
clip('cover_head', { local: true, tags: ['startle', 'cover', 'crouch'], then: 'cover_loop', face: scared, grip: roofGrip, desc: 'ducks and throws both arms over his head', src: ['137_41'] }, () => {
  const m = calmMan(0.4, 1.3), k = curve([[0, 0], [0.05, 0.03], [0.16, 0.42], [0.3, 0.98], [0.37, 1.07], [0.52, 0.97], [0.9, 1]]); duck(m, k); shiftFoot(m, 0, [[0, [0, 0, 0]], [0.12, [0.1, 0, 0.1]], [0.32, [0.9, 0, 0.7]], [0.9, [0.9, 0, 0.7]]]); shiftFoot(m, 1, [[0, [0, 0, 0]], [0.06, [0, 0, 0]], [0.24, [-0.7, 0, -1.1]], [0.9, [-0.7, 0, -1.1]]]); plant(m, { L: [[0, 0.1], [0.33, 0.9]], R: [[0, 0.05], [0.25, 0.9]] });
  roof(m, [[0, 0], [0.04, 0], [0.26, 1]], (t) => 1 - ss(0.12, 0.33, t)); return mark(m, { over: 0.33 });
});
clip('cover_loop', { local: true, tags: ['cover', 'crouch', 'hold'], face: { mouth: [[0, 0.35]], brow: [[0, -1]], eye: [[0, 0.3]] }, grip: roofGrip, desc: 'stays crouched, arms over his head, winces at every crash', src: ['137_41'] }, () => {
  const m = calmMan(0.6, 8.2); duck(m, () => 1, winces([[0.5, 0.8], [1.15, 1], [1.9, 0.5], [3.0, 1], [3.45, 0.7], [4.6, 0.9]])); shiftFoot(m, 0, [[0, [0.9, 0, 0.7]]]); shiftFoot(m, 1, [[0, [-0.7, 0, -1.1]]]); amp(m, ['hips', 'spine', 'chest'], 0.8, 2); roof(m, 1); return best(m, { from: 0, to: 6.8, min: 4.5, max: 6.4, blend: 0.5 });
});
clip('cover_out', { local: true, tags: ['cover', 'up'], face: { mouth: [[0, 0.35], [0.8, 0.2], [1.8, 0.1]], brow: [[0, -1], [1.8, -0.5]], eye: [[0, 0.3], [0.45, 1.5], [1.8, 1.2]] }, grip: { L: [[0, 'flat'], [0.7, 'open']], R: [[0, 'flat'], [0.9, 'open']] }, desc: 'is it over? lifts his head under his arms, looks up left and right, comes up slowly', src: ['137_41'] }, () => {
  const m = calmMan(0.6, 3.0), k = curve([[0, 1], [0.35, 0.9], [0.8, 0.8], [1.3, 0.5], [2.0, 0.06], [2.4, 0]]); duck(m, k); shiftFoot(m, 0, [[0, [0.9, 0, 0.7]]]); shiftFoot(m, 1, [[0, [-0.7, 0, -1.1]]]);
  turn(m, 'neck', [[0, [0, 0, 0]], [0.4, [-22, 0, 0]], [0.9, [-24, 14, 0]], [1.4, [-16, -14, 0]], [2.0, [-4, 0, 0]], [2.4, [0, 0, 0]]]); turn(m, 'head', [[0, [0, 0, 0]], [0.45, [-34, 6, 4]], [0.9, [-40, 26, 4]], [1.1, [-40, 24, 4]], [1.5, [-28, -26, -4]], [1.8, [-20, -26, -2]], [2.4, [0, 0, 0]]]);
  roof(m, [[0, 1], [0.7, 1], [1.8, 0]], (t) => ss(0.15, 1.1, t)); return m;
});
