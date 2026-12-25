// Fright: first the body, then the head. Everybody jumps differently.
import { book, retarget, best, amp, ampHips, turn, sink, drift, face, plant, shift, shiftFoot, mark, when, layer, join } from './kit.mjs';
const clip = book('fright.mjs');
const wide = { mouth: [[0, 0.1], [0.12, 0.85], [0.5, 0.6], [1.1, 0.35]], brow: [[0, -0.2], [0.1, -1], [1.2, -0.7]], eye: [[0, 1], [0.08, 1.6], [1.3, 1.4]] }, open = { L: [[0, 'open'], [0.9, 'claw']], R: [[0, 'open'], [1.0, 'claw']] };

clip('startle_a', { tags: ['startle'], root: 'path', desc: 'jumps out of his skin, knees up, arms flung up, ends crouched on guard', face: wide, grip: open }, () => retarget('120_15', { from: 3.2, to: 5.6 }));
clip('startle_back_a', { tags: ['startle_back', 'startle', 'jump'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'jumps a stride backwards off both feet, arms up in front of him, lands deep and stays on his guard', face: wide, grip: open }, () => {
  // (recorded off a ledge three units high: the drop is taken out while he flies; the long wind-up of somebody who means to jump is cut to a flinch)
  const m = face(sink(retarget('81_13', { from: 0.62, to: 2.06, feet: { L: [[0, 0.3], [0.75, 1.36]], R: [[0, 0.3], [0.75, 1.44]] } }), [[0.33, 3.3], [0.74, 0]])), g = m.warp([[0, 0], [0.3, 0.17], [0.75, 0.6], [1.0, 0.86], [1.44, 1.42]]);
  turn(g, 'spine', [[0, [4, 0, 0]], [0.16, [-6, 0, 0]], [0.4, [-10, 0, 0]], [0.62, [2, 0, 0]], [1.0, [-4, 0, 0]]]); turn(g, 'head', [[0, [0, 0, 0]], [0.12, [-14, 0, 0]], [0.4, [10, 0, 0]], [1.0, [6, 0, 0]]]);
  return mark(g, { peak: 0.38, land: 0.6 });
});
clip('startle_back_b', { tags: ['startle_back', 'startle', 'jump'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'both arms fly up over his head, a high hop back, sits deep into the landing', face: wide, grip: open }, () => {
  const m = face(sink(retarget('81_12', { from: 0.84, to: 2.3, feet: { L: [[0, 0.28], [0.84, 1.24]], R: [[0, 0.28], [0.84, 1.46]] } }), [[0.31, 3.3], [0.84, 0]])), g = m.warp([[0, 0], [0.28, 0.16], [0.84, 0.62], [1.46, 1.36]]);
  turn(g, 'head', [[0, [0, 0, 0]], [0.14, [-12, 0, 0]], [0.45, [8, 0, 0]], [1.2, [4, 0, 0]]]);
  return mark(g, { peak: 0.4, land: 0.62 });
});
clip('startle_back_c', { tags: ['startle_back', 'startle', 'stagger'], root: 'path', rootOpt: { turn: 0.4 }, desc: 'three hasty steps backwards, arms spread low, eyes on the floor in front of him', face: wide, grip: open }, () => {
  const m = face(retarget('76_11', { from: 0.36, to: 2.42 })), g = m.speed(1.55); return mark(g, { peak: 0.34, land: 1.1 });
});
