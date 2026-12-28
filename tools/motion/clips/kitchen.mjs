// The people of the kitchen at work. Everybody who works at a counter has its top at y 13 (field `top`): the runtime lifts or lowers the hands for another one.
import { book, retarget, fist, best, cycle, amp, ampHips, turn, shift, shiftFoot, turnFoot, knees, layer, join, face, carry, hand, palmOf, pole, plant, mark, when, scaleTurn, straight, pitchTo, handQ, living, load, palmUp, palmDown, palmIn, series, keysOf, loop, curve, mq, FPS } from './kit.mjs';
import { UPPER, ARMS } from '../rig.mjs';
const clip = book('kitchen.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qrot, qfromEuler } = mq, RAD = Math.PI / 180;
const both = (g) => ({ L: [[0, g]], R: [[0, g]] });

// ---------------------------------------------------------------------------------------------------------------- at the counter
/** legs and hips of one long recording, the upper body from others, one after the other: parts [[start, motion], ...] */
const work = (base, parts, fade = 0.45) => { const m = face(base, { avg: 9 }); for (const [at, p] of parts) layer(m, face(p, { avg: 9 }), UPPER, at > 0 ? [[at, 0], [at + fade, 1]] : 1, { at, world: true }); return m; };
/** a calm man on his feet, for the legs of those whose hands are busy */
const calmLegs = (from, to) => straight(face(retarget('137_41', { from, to }), { avg: 9 }), { hips: 0.25, chest: 0.3, head: 0.5 });
const chopQuick = (o) => { const m = face(retarget('80_02', o)); for (const s of [0, 1]) hand(m, s, (t, X) => ({ p: add(palmOf(m, X, s), [0, s ? -0.75 : -1.6, s ? 0.2 : 0.4]) })); turn(m, 'spine', [[0, [5, 0, 0]]]); return turn(m, 'head', [[0, [6, 0, 0]]]); };
const chopLong = (o) => { const m = face(retarget('79_10', o)); amp(m, ['spine', 'chest'], 1.5, 0.6); return turn(m, 'spine', [[0, [4, 0, 0]]]); };
const knife = { local: true, tags: ['chop', 'work', 'stand'], top: 13, hands: 'R', prop: 'knife', grip: { L: [[0, 'claw']], R: [[0, 'grip']] } };
clip('chop_a', { ...knife, desc: 'chops with a quick wrist, then a few long strokes, the other hand holds the thing and creeps back before the knife', src: ['80_16', '80_02', '79_10'] }, () => best(work(retarget('80_16', { from: 0.4, to: 9.9 }), [[0, chopQuick({ from: 1.3, to: 5 })], [3.1, chopLong({ from: 1.1, to: 5.1 })], [6.5, chopQuick({ from: 1.3, to: 5 })]]), { from: 0, to: 8.6, min: 6.3, max: 8.6, blend: 0.5 }));
clip('chop_b', { ...knife, desc: 'cuts with long strokes, looks up at somebody and goes on quicker', src: ['137_41', '79_10', '80_02'] }, () => {
  const m = work(calmLegs(9, 18.5), [[0, chopLong({ from: 1.1, to: 5.1 })], [3.4, chopQuick({ from: 2, to: 5 })], [5.8, chopLong({ from: 1.1, to: 5.1 })]]);
  turn(m, 'neck', [[2.4, [0, 0, 0]], [2.75, [-10, 16, 0]], [3.7, [-10, 18, 0]], [4.05, [0, 0, 0]]]); turn(m, 'head', [[2.4, [0, 0, 0]], [2.7, [-14, 24, 2]], [3.7, [-12, 26, 2]], [4.1, [0, 0, 0]]]); return best(m, { from: 0, to: 8.6, min: 5.5, max: 8.4, blend: 0.5 });
});
clip('stir_a', { tags: ['stir', 'work', 'stand'], top: 13, hands: 'R', prop: 'spoon', grip: both('grip'), desc: 'stirs in a big pot, one hand on its handle' }, () => { const m = face(retarget('80_16', { from: 1.6, to: 9.6 })); amp(m, ['spine', 'chest'], 1.4, 0.8); return best(m, { from: 0, to: 7.4, min: 5, max: 7.4, blend: 0.6 }); });
clip('stir_b', { local: true, tags: ['stir', 'work', 'stand'], top: 13, hands: 'R', prop: 'spoon', grip: both('grip'), desc: 'beats something in a bowl held in the other arm', src: ['137_41', '79_13'] }, () => { const p = () => face(retarget('79_13', { from: 0.55, to: 4.8 })); return best(work(calmLegs(0, 9.4), [[0, p()], [3.6, p().speed(0.9)]]), { from: 0, to: 8, min: 5, max: 8, blend: 0.5 }); });
clip('knead_a', { tags: ['knead', 'work', 'stand', 'two-hands'], top: 13, grip: both('relax'), desc: 'works the dough: pushes it away, folds it back, turns it' }, () => { const m = face(retarget('80_17', { from: 1.6, to: 10.9 })); for (const s of [0, 1]) hand(m, s, (t, X) => { const p = palmOf(m, X, s); return { p: [p[0], Math.max(13.2, p[1] - 1.2), p[2]] }; }); return best(m, { from: 0, to: 8.7, min: 6, max: 8.7, blend: 0.5 }); });
clip('knead_b', { tags: ['knead', 'work', 'stand', 'two-hands'], top: 13, grip: both('relax'), desc: 'leans into the dough with his whole weight, again and again' }, () => { const m = face(retarget('79_14', { from: 0.3, to: 5.0 })); amp(m, ['hips', 'spine', 'chest'], 1.35, 0.7); return best(m, { from: 0, to: 4.2, min: 3, max: 4.2, blend: 0.45 }); });
clip('wipe_a', { local: true, tags: ['wipe', 'work', 'stand'], top: 13, hands: 'R', grip: { L: [[0, 'flat']], R: [[0, 'flat']] }, desc: 'wipes the counter with long strokes, away and back and across, leaning on the other hand', src: ['13_21', '137_41'] }, () => {
  // (13_21 cleans a window: up and down on the glass becomes away and back on the table)
  const src = face(retarget('13_21', { from: 2, to: 20 }), { avg: 18 }), X0 = series(src, (X) => palmOf(src, X, 1)[0], 0.03), Y0 = series(src, (X) => palmOf(src, X, 1)[1], 0.03), far = (t) => clamp((Y0(t) - 12) / 15), slow = series(src, (X) => clamp((palmOf(src, X, 1)[1] - 12) / 15), 0.22), side = series(src, (X) => clamp((palmOf(src, X, 1)[0] + 3.5) / 10, -1, 1), 0.22), d = src.dur, m = calmLegs(0, 18);
  turn(m, 'hips', keysOf(d, (t) => [7 + 9 * slow(t), 0, 0])); turn(m, 'spine', keysOf(d, (t) => [5 + 8 * slow(t), 7 * side(t), -4 * side(t)])); turn(m, 'chest', keysOf(d, (t) => [5 + 8 * slow(t), 9 * side(t), -4 * side(t)])); shift(m, keysOf(d, (t) => [0.5 * side(t), -0.25, -0.9 - 0.7 * slow(t)])); turn(m, 'head', keysOf(d, (t) => [6 - 8 * slow(t), 5 * side(t), 0]));
  hand(m, 1, (t) => ({ p: [clamp(X0(t) * 0.62 + 0.6, -8.5, 4.6), 13.35, lerp(5.2, 12, far(t))], q: palmDown(1, 18 + 22 * side(t), -6) })); hand(m, 0, (t) => ({ p: [4.3 + 0.35 * side(t), 13.35, 5.7 + 0.3 * slow(t)], q: palmDown(0, 24, -4), out: [0.2, -1.4, -0.8] })); return best(m, { from: 0, to: 17, min: 8, max: 14 });
});

// ---------------------------------------------------------------------------------------------------------------- the floor
/** both hands on a long stick whose end goes about on the floor: the way he works it (which way it points, how far out) is recorded; he stands straighter than the man who only had it in his mind */
const stick = (m, o) => { scaleTurn(m, ['spine', 'chest'], 0.72); turn(m, 'hips', [[0, [-5, 0, 0]]]); turn(m, 'neck', [[0, [4, 0, 0]]]); turn(m, 'head', [[0, [5, 0, 0]]]); return pole(m, o); };
clip('mop_a', { local: true, tags: ['mop', 'work', 'stand', 'two-hands'], prop: 'mop', grip: both('grip'), desc: 'mops the floor in front of him: long strokes from side to side, his weight goes with them' }, () => best(stick(face(retarget('14_13', { from: 15.6, to: 27 }), { avg: 9 }), { up: 0, gap: 6.4, len: 17, lift: 3.2 }), { from: 0, to: 10.8, min: 4, max: 9, blend: 0.6 }));

/** stirs a cauldron that stands before him with a paddle as long as an oar: the man who mops, upright, his fists on a pole whose end goes round in the pot (its middle 10.3 before him, what is in it 9.2 high) */
clip('stir_big', { local: true, tags: ['stir', 'work', 'stand', 'two-hands'], prop: 'mop', grip: both('grip'), src: ['14_13'], desc: 'stirs a cauldron with a long paddle held in both fists, his whole weight goes with it' }, () => {
  const m = face(retarget('14_13', { from: 15.6, to: 27 }), { avg: 9 }); scaleTurn(m, ['spine', 'chest'], 0.55); turn(m, 'hips', [[0, [-7, 0, 0]]]); turn(m, 'neck', [[0, [6, 0, 0]]]); turn(m, 'head', [[0, [2, 0, 0]]]);
  const X = series(m, (B) => palmOf(m, B, 1)[0], 0.12), Z = series(m, (B) => palmOf(m, B, 1)[2], 0.12), mean = (f) => { let a = 0; for (let t = 0; t < m.dur; t += 0.1) a += f(t) * 0.1; return a / m.dur; }, x0 = mean(X), z0 = mean(Z), px = series(m, (B) => B.P[0][0], 0.2), pz = series(m, (B) => B.P[0][2], 0.2);
  const end = (t) => [clamp((X(t) - x0) * 1.0, -4.2, 4.2), 7.6, 10.2 + clamp((Z(t) - z0) * 0.7, -2.6, 2.6)], top = (t) => { const e = end(t); return [px(t) * 0.8 + 0.9 + e[0] * 0.3, 17.5, pz(t) * 0.6 + 4.6 + (e[2] - 10.2) * 0.35]; };
  for (const s of [0, 1]) hand(m, s, (t, B) => { const e = end(t), u = top(t), d = mq.norm(sub(u, e)), p = s ? sub(u, mul(d, 6)) : u; return { p, q: fist(s, s ? d : mul(d, -1), mq.norm(sub(B.P[s ? 12 : 8], B.P[s ? 11 : 7]))) }; });
  m.meta.stick = ['R', 6, 13]; return best(m, { from: 0, to: 10.8, min: 4, max: 9, blend: 0.6 });
});

// ---------------------------------------------------------------------------------------------------------------- something heavy between two men
/** the stance: feet wide, knees soft, leaning back against the weight, forearms under it. slip(t) 0..1: how far it has gone down; jolt(t): the small shocks */
const heave = (m, slip = () => 0, jolt = () => 0) => {
  shiftFoot(m, 0, [[0, [0.7, 0, 0.5]]]); shiftFoot(m, 1, [[0, [-0.7, 0, -0.7]]]); const d = m.dur, H = (t) => lerp(10.4, 3.6, slip(t)) + jolt(t) * 0.8, k = (f) => keysOf(d, f, 0.05);
  shift(m, k((t) => { const s = slip(t); return [0, -0.95 - 4.3 * s + 0.55 * jolt(t), -0.9 - 2.6 * s]; })); turn(m, 'hips', k((t) => [-7 + 40 * slip(t) - 3 * jolt(t), 0, 0])); turn(m, 'spine', k((t) => [-4 + 16 * slip(t) - 3 * jolt(t - 0.04), 0, 0])); turn(m, 'chest', k((t) => [2 + 14 * slip(t) - 2 * jolt(t - 0.07), 0, 0])); turn(m, 'neck', k((t) => [2 - 14 * slip(t) - 4 * jolt(t - 0.1), 0, 0])); turn(m, 'head', k((t) => [6 - 16 * slip(t) - 5 * jolt(t - 0.13), 0, 0]));
  for (const s of [0, 1]) { const g = s ? -1 : 1; hand(m, s, (t, X) => ({ p: [X.P[0][0] * 0.4 + g * 3.3, H(t), 6.6 + 0.9 * slip(t)], q: palmUp(s, 14, lerp(-8, -42, slip(t))), out: [g * 0.9, -0.2, -0.6] })); } return m;
};
const bump = (t, a, up, down) => (t < a || t > a + up + down ? 0 : t < a + up ? ss(0, 1, (t - a) / up) : 1 - ss(0, 1, (t - a - up) / down));
clip('heave', { local: true, tags: ['heave', 'carry', 'stand', 'two-hands'], prop: 'load', grip: both('cup'), face: { mouth: [[0, 0.12], [1.7, 0.3], [2.6, 0.1]], brow: [[0, 0.5]], eye: [[0, 0.8]] }, desc: 'holds the end of something long and heavy on his forearms, leaning back, shifts his feet, hitches it up again', src: ['137_41'] }, () => {
  const m = straight(face(retarget('137_41', { from: 0, to: 9.4 }), { avg: 9 })), j = (t) => 0.9 * bump(t, 1.7, 0.16, 0.5) - 0.5 * bump(t, 1.45, 0.2, 0.12) + 0.7 * bump(t, 5.1, 0.15, 0.5) - 0.4 * bump(t, 4.8, 0.24, 0.12) - 0.25 * bump(t, 3.2, 0.9, 0.7); return best(ampHips(heave(m, () => 0, j), [1.6, 1, 1], 1.5), { from: 0.3, to: 8.6, min: 6, max: 8 });
});
clip('heave_slip', { local: true, tags: ['heave', 'slip', 'two-hands'], hold: 1, prop: 'load', grip: both('cup'), face: { mouth: [[0, 0.15], [0.18, 0.7], [0.5, 0.35], [0.8, 0.9], [2, 0.5]], brow: [[0, 0.4], [0.2, -0.9], [2, -0.7]], eye: [[0, 0.9], [0.2, 1.55], [2, 1.3]] }, desc: 'it slips: he catches it, it slips again, and down it goes; he ends deep in his knees with it just over the floor', src: ['137_41'] }, () => {
  const m = straight(face(retarget('137_41', { from: 0.3, to: 2.9 }), { avg: 2 })), sl = curve([[0, 0], [0.1, 0], [0.24, 0.2], [0.42, 0.17], [0.62, 0.2], [0.9, 0.55], [1.02, 0.56], [1.36, 1], [1.6, 0.97], [2, 1], [2.6, 1]]), j = (t) => -0.5 * bump(t, 0.12, 0.1, 0.25) + 0.5 * bump(t, 0.36, 0.14, 0.3) + 0.25 * bump(t, 1.42, 0.12, 0.4); return mark(heave(m, sl, j), { slip: 0.12, low: 1.36 });
});

// ---------------------------------------------------------------------------------------------------------------- arms full
/** both palms under a pile of plates, elbows at his sides, chin over the top; bob: how much the pile rocks */
const pile = (m, at = () => ({}), o = {}) => load(m, (t) => ({ x: 1.45, y: 12.7, z: 5, inn: 24, tip: 4, out: [0.5, -0.8, -0.9], ...at(t) }), o);
clip('walk_stack', { local: true, tags: ['walk_carry', 'carry', 'two-hands'], prop: 'plates', grip: both('flat'), desc: 'walks with a high pile of plates on both hands, leaning back a little, chin up to see over it', src: ['111_36'] }, () => {
  const m = straight(cycle(retarget('111_36'), { strides: 1, foot: 1 }), { hips: 0.8, chest: 0.6, head: 0.3 }); turn(m, 'spine', [[0, [-4, 0, 0]]]); turn(m, 'chest', [[0, [-4, 0, 0]]]); turn(m, 'neck', [[0, [2, 0, 0]]]); return pile(m, () => ({}), { lag: 0.04, sig: 0.1 });
});
clip('carry_pot', { local: true, tags: ['walk_carry', 'carry', 'heavy', 'two-hands'], prop: 'pot', grip: both('grip'), desc: 'carries a heavy pot by its two handles, short hard steps, leaning back', src: ['113_26'] }, () => {
  const m = straight(cycle(retarget('113_26'), { strides: 1, foot: 0 }), { hips: 0.9, chest: 0.7, head: 0.25 }); ampHips(m, [1.4, 1.2, 1], 0.6); turn(m, 'spine', [[0, [-6, 0, 0]]]); turn(m, 'chest', [[0, [-3, 0, 0]]]); turn(m, 'neck', [[0, [4, 0, 0]]]); return load(m, () => ({ x: 3.7, y: 11.6, z: 5.2, inn: 60, tip: -6, out: [1.2, -0.4, -1] }), { kind: palmIn, lag: 0.05, sig: 0.08 });
});
clip('stand_stack', { local: true, tags: ['carry', 'stand', 'two-hands'], prop: 'plates', grip: both('flat'), desc: 'stands with a high pile of plates on both hands, balances it, looks past it', src: ['137_41'] }, () => { const m = best(straight(face(retarget('137_41', { from: 9, to: 19 }), { avg: 9 }), { hips: 0.3, chest: 0.4, head: 0.8 }), { from: 0, to: 9, min: 5, max: 8 }); turn(m, 'spine', [[0, [-3, 0, 0]]]); return pile(m); });
clip('stop_short', { local: true, tags: ['stop', 'carry', 'startle', 'two-hands'], root: 'path', rootOpt: { turning: false }, prop: 'plates', then: 'stand_stack', grip: both('flat'), face: { mouth: [[0, 0.05], [0.3, 0.7], [1.2, 0.4]], brow: [[0, 0], [0.25, -1], [1.6, -0.7]], eye: [[0, 1], [0.25, 1.6], [1.6, 1.3]] }, desc: 'walking with the pile of plates he stops dead: goes up on his toes, the pile sways away from him, he pulls it back', src: ['16_33'] }, () => {
  const m = face(retarget('16_33', { from: 0.75, to: 3.1 }), { avg: 0.1 }).warp([[0, 0], [0.4, 0.31], [0.95, 0.72], [2.35, 1.9]]); for (const b of ['spine', 'chest']) scaleTurn(m, b, 0.8);
  // the body wants to go on: forward over the toes, up, and back
  shift(m, [[0.2, [0, 0, 0]], [0.5, [0, 0.1, 0.7]], [0.68, [0, 0.55, 1.5]], [0.86, [0, 0.5, 1.2]], [1.1, [0, -0.15, -0.5]], [1.4, [0, -0.1, 0.1]], [1.9, [0, 0, 0]]]); turn(m, 'hips', [[0.2, [0, 0, 0]], [0.5, [6, 0, 0]], [0.72, [11, 0, 0]], [1.05, [-3, 0, 0]], [1.4, [1, 0, 0]], [1.9, [0, 0, 0]]]);
  turn(m, 'spine', [[0.1, [-3, 0, 0]], [0.36, [-9, 0, 0]], [0.62, [5, 0, 0]], [0.8, [8, 0, 0]], [1.12, [-9, 0, 0]], [1.45, [-2, 0, 0]], [1.9, [-3, 0, 0]]]); turn(m, 'chest', [[0.1, [-3, 0, 0]], [0.42, [-7, 0, 0]], [0.68, [6, 0, 0]], [0.86, [7, 0, 0]], [1.18, [-7, 0, 0]], [1.5, [0, 0, 0]], [1.9, [-2, 0, 0]]]); turn(m, 'neck', [[0, [2, 0, 0]], [0.22, [-8, 0, 0]], [0.5, [14, 0, 0]], [1.2, [12, 0, 0]], [1.9, [4, 0, 0]]]); turn(m, 'head', [[0, [0, 0, 0]], [0.2, [-10, 0, 0]], [0.5, [20, 0, 0]], [1.2, [22, 8, 6]], [1.9, [8, 12, 6]]]);
  const y = curve([[0, 12.7], [0.35, 12.5], [0.6, 13.3], [0.8, 13.6], [1.05, 12.4], [1.35, 12.9], [1.9, 12.7]]), z = curve([[0, 5], [0.3, 4.7], [0.6, 6.2], [0.82, 6.6], [1.12, 4.3], [1.45, 5.3], [1.9, 5]]), tilt = curve([[0.4, 0], [0.75, 0.35], [1.1, -0.3], [1.45, 0.15], [1.8, 0]]);
  return mark(pile(m, (t) => ({ y: y(t), z: z(t), tilt: tilt(t) }), { lag: 0, sig: 0.05 }), { stop: 0.62 });
});
