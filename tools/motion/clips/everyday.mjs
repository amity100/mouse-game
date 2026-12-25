// Standing, walking, sitting, eating, talking: what people do before they see the rat.
import { book, retarget, best, cycle, amp, ampHips, turn, scaleTurn } from './kit.mjs';
const clip = book('everyday.mjs');

// ---------------------------------------------------------------------------------------------------------------- standing
clip('idle_a', { tags: ['idle', 'stand'], desc: 'a man waits: weight from leg to leg, a look round, a glance at his watch' }, () => {
  const m = retarget('40_11', { from: 0, to: 16 }); return best(m, { from: 0, to: 15, min: 8, max: 12 });
});
clip('idle_hips', { tags: ['idle', 'stand', 'bossy'], desc: 'hands on his hips, looks left and right, shifts his weight' }, () => {
  const m = retarget('40_11', { from: 16, to: 32 }); return best(m, { from: 0.8, to: 10.6, min: 6, max: 10 });
});
clip('idle_lady', { tags: ['idle', 'stand', 'lady'], desc: 'a lady stands with her hands at her waist, graceful, a small gesture' }, () => {
  const m = retarget('137_23', { from: 21, to: 38 }); return best(m, { from: 0, to: 16, min: 7, max: 12 });
});

// ---------------------------------------------------------------------------------------------------------------- walking
clip('walk_a', { tags: ['walk', 'gait'], desc: 'plain, relaxed walk' }, () => {
  const m = cycle(retarget('104_02', { from: 0.3, to: 5.2 }), { strides: 2 }); return ampHips(m, [1.25, 1.2, 1], 0.6);
});
clip('walk_elegant', { tags: ['walk', 'gait', 'elegant', 'waiter'], desc: 'a proud, upright walk, chin up, arms carried high' }, () => {
  const m = cycle(retarget('142_10', { from: 3, to: 9.5, cal: { head: -9, neck: -4 } }), { strides: 2 }); return ampHips(m, [1.2, 1.15, 1], 0.6);
});
clip('walk_hurry', { tags: ['walk', 'gait', 'fast', 'stern'], desc: 'a hard, hurried walk, leaning in' }, () => cycle(retarget('104_28', { from: 0.5, to: 3.9 }), { strides: 1 }));
clip('walk_old', { tags: ['walk', 'old'], desc: 'an old man, bent, short careful steps' }, () => cycle(retarget('142_07', { from: 4, to: 16 }), { strides: 2 }));

// ---------------------------------------------------------------------------------------------------------------- sitting
clip('sit_down', { tags: ['sit'], root: 'path', desc: 'bends, reaches back, sits down on a chair behind him' }, () => retarget('143_18', { from: 0.5, to: 1.95 }));
clip('stand_up', { tags: ['sit', 'up'], root: 'path', desc: 'leans forward and gets up from a chair' }, () => retarget('143_18', { from: 2.15, to: 3.25 }));
clip('eat_a', { tags: ['seated', 'eat'], desc: 'eats with one hand, chews, looks up' }, () => best(retarget('80_24', { from: 1.5, to: 17 }), { from: 0, to: 14, min: 6, max: 12 }));
clip('laugh_a', { tags: ['laugh', 'stand'], desc: 'laughs with the whole body: back, then doubled over' }, () => best(retarget('13_14', { from: 1, to: 14 }), { from: 0, to: 12, min: 5, max: 10 }));
