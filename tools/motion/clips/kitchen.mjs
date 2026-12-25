// The people of the kitchen at work. Everybody who works at a counter has its top at y 13 (field `top`): the runtime lifts or lowers the hands for another one.
import { book, retarget, best, cycle, amp, ampHips, turn, shift, shiftFoot, layer, join, face, carry, hand, palmOf, pole, fist, plant, mark, when, scaleTurn, loop, curve, mq, FPS } from './kit.mjs';
const clip = book('kitchen.mjs'), { lerp, ss, clamp, add, sub, mul, qmul, qfromEuler } = mq, RAD = Math.PI / 180;
const both = (g) => ({ L: [[0, g]], R: [[0, g]] });
/** a hand's turn in the world: palm up / palm down, fingers forward and `inn` degrees inward; tip: the fingers' slope */
const palmUp = (s, inn = 0, tip = 0) => qmul(qfromEuler(0, (s ? 1 : -1) * inn * RAD, 0), qfromEuler(-(90 + tip) * RAD, 0, 0)), palmDown = (s, inn = 0, tip = 0) => qmul(palmUp(s, inn, tip), qfromEuler(0, Math.PI, 0));

// ---------------------------------------------------------------------------------------------------------------- at the counter
clip('chop_a', { tags: ['chop', 'work', 'stand'], top: 13, hands: 'R', grip: { L: [[0, 'claw']], R: [[0, 'grip']] }, desc: 'chops with a quick wrist, the other hand holds the thing and creeps back before the knife' }, () => {
  const m = face(retarget('80_02', { from: 1.25, to: 5.0 })); for (const s of [0, 1]) hand(m, s, (t, X) => ({ p: add(palmOf(m, X, s), [0, s ? -0.75 : -1.6, s ? 0.2 : 0.4]) })); turn(m, 'spine', [[0, [5, 0, 0]]]); turn(m, 'head', [[0, [6, 0, 0]]]); return best(m, { from: 0, to: 3.1, min: 2, max: 3.1, blend: 0.5 });
});
clip('chop_b', { tags: ['chop', 'work', 'stand'], top: 13, hands: 'R', grip: { L: [[0, 'claw']], R: [[0, 'grip']] }, desc: 'cuts with long strokes, pushing the knife away and drawing it back' }, () => {
  const m = face(retarget('79_10', { from: 1.05, to: 5.3 })); amp(m, ['spine', 'chest'], 1.5, 0.6); turn(m, 'spine', [[0, [4, 0, 0]]]); return best(m, { from: 0, to: 3.6, min: 2, max: 3.6, blend: 0.5 });
});
clip('stir_a', { tags: ['stir', 'work', 'stand'], top: 13, hands: 'R', grip: both('grip'), desc: 'stirs in a big pot, one hand on its handle' }, () => { const m = face(retarget('80_16', { from: 1.6, to: 9.6 })); amp(m, ['spine', 'chest'], 1.4, 0.8); return best(m, { from: 0, to: 7.4, min: 4, max: 7.4 }); });
clip('stir_b', { tags: ['stir', 'work', 'stand'], top: 13, hands: 'R', grip: both('grip'), desc: 'beats something in a bowl held in the other arm' }, () => { const m = face(retarget('79_13', { from: 0.55, to: 4.9 })); return best(m, { from: 0, to: 3.7, min: 2, max: 3.7, blend: 0.5 }); });
clip('knead_a', { tags: ['knead', 'work', 'stand', 'two-hands'], top: 13, grip: both('relax'), desc: 'works the dough: pushes it away, folds it back, turns it' }, () => { const m = face(retarget('80_17', { from: 1.6, to: 10.9 })); for (const s of [0, 1]) hand(m, s, (t, X) => { const p = palmOf(m, X, s); return { p: [p[0], 13.7 + (p[1] - 14.7) * 0.75, p[2]] }; }); turn(m, 'hips', [[0, [5, 0, 0]]]); turn(m, 'spine', [[0, [5, 0, 0]]]); return best(m, { from: 0, to: 8.6, min: 4, max: 8.6 }); });
clip('knead_b', { tags: ['knead', 'work', 'stand', 'two-hands'], top: 13, grip: both('relax'), desc: 'leans into the dough with his whole weight, again and again' }, () => { const m = face(retarget('79_14', { from: 0.3, to: 5.0 })); amp(m, ['hips', 'spine', 'chest'], 1.35, 0.7); return best(m, { from: 0, to: 4.1, min: 1.8, max: 4.1, blend: 0.5 }); });
