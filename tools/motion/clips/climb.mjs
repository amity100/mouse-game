// Up a wall after a rat. The cook on the house (src/film/climber.js) has his hands and boots on real holds; these are the bodies between them: how a man hangs, pulls his knees up, holds
// himself up on a rail, and lands. In every clip the place of the hands is fixed: (0, HANG, 0) over the clip's origin when he hangs, so the body swings under them and not they over it.
import { book, retarget, toOrigin, palmOf, carry, loop, frozen, straight, mq } from './kit.mjs';
const clip = book('climb.mjs'), { add, sub, mul } = mq;
export const HANG = 30.5;      // (alley.js HC: from his root up to the thing he hangs from)

/** the middle of his palms is put to (0, y, 0) in every frame (y: a number or a function of the second), and stays there */
function byHands(m, y = HANG) { const h = typeof y === 'function' ? y : () => y; carry(m, (t, p, f) => { const X = m.fk(f), c = mul(add(palmOf(m, X, 0), palmOf(m, X, 1)), 0.5); return add(sub(p, c), [0, h(t), 0]); }); m.meta.rooted = true; return m; }
const from = (id, a, b, yaw = 0) => { const m = retarget(id, { from: a, to: b }); toOrigin(m, { avg: m.dur, yaw }); return m; };

// hanging by both hands at arm's length, the legs swinging right through under him
clip('hang_a', { tags: ['climb', 'hang'], desc: 'hangs by both hands, legs swinging forward and back', feet: false, grip: { L: [[0, 'fist']], R: [[0, 'fist']] }, src: ['01_14'], face: { mouth: [[0, 0.5]], brow: [[0, 1]] } }, () => byHands(loop(from('01_14', 5.4, 7.85), 0, 1.95, 0.4)));
// ... and hanging still: the long weight of him, a leg stirring now and then
clip('hang_b', { tags: ['climb', 'hang'], desc: 'hangs quietly by both hands', feet: false, grip: { L: [[0, 'fist']], R: [[0, 'fist']] }, src: ['01_12'], face: { mouth: [[0, 0.4]], brow: [[0, 1]] } }, () => byHands(loop(from('01_12', 23.0, 24.6), 0, 1.15, 0.4)));
// his knees pulled up high while he hangs: over the rail with them
clip('tuck_a', { tags: ['climb'], desc: 'hanging, he pulls both knees up to his chest', feet: false, grip: { L: [[0, 'fist']], R: [[0, 'fist']] }, src: ['01_14'], marks: { up: 0.62 }, face: { mouth: [[0, 0.6]], brow: [[0, 1]] } }, () => byHands(from('01_14', 12.2, 13.1)));

/** the way of his hips taken out (their height too): the caller says where he is */
function byHips(m, y = 11.6) { let a = [0, 0, 0]; for (let f = 0; f < m.n; f++) a = add(a, mul(m.getP(f), 1 / m.n)); carry(m, (t, p) => [p[0] - a[0], y + p[1] - a[1], p[2] - a[2]]); m.meta.rooted = true; return m; }
// on straight arms over a rail, the legs hanging and swinging behind it
clip('rail_a', { tags: ['climb'], desc: 'holds himself up on a rail with straight arms', feet: false, grip: { L: [[0, 'fist']], R: [[0, 'fist']] }, src: ['01_09'], face: { mouth: [[0, 0.6]], brow: [[0, 1]] } }, () => byHips(from('01_09', 26.0, 28.6)));
// on a pipe, all four on it: how a climber's trunk leans in to the wall and hollows under his arms (what his steps do to it is added as he climbs)
clip('climb_a', { tags: ['climb'], desc: 'the trunk of a man on a ladder', feet: false, grip: { L: [[0, 'fist']], R: [[0, 'fist']] }, src: ['14_35'], face: { mouth: [[0, 0.5]], brow: [[0, 1]] } }, () => {
  const m = from('14_35', 1.6, 5.6), still = straight(m, { hips: 0, chest: 0, head: 0 }); let best = [1e9, 0]; for (let f = 20; f < still.n - 20; f++) { const X = still.fk(f), r = Math.abs(mq.qrot(X.Q[0], [1, 0, 0])[1]) + Math.abs(mq.qrot(X.Q[2], [1, 0, 0])[1]); if (r < best[0]) best = [r, f]; }
  return byHips(frozen(still, best[1] / 60, 0.5));
});
