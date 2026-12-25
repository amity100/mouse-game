// The quarrel. Two men recorded together, facing each other: argue_a1 and argue_b1 fit when they are started together, face to face, 14 to 16 units apart (so do a2 and b2, talk_a1 and talk_b1).
// In the recordings they walk round each other; here that is taken out (pairUp), every take ends where it began, and one goes on into the next without end.
import { book, retarget, best, amp, ampHips, turn, carry, pairUp, mark, mq, FPS } from './kit.mjs';
const clip = book('quarrel.mjs'), { smoother } = mq;
/** one of two (who: 0 / 1) from a recording of both; in the end each goes back to where he stood */
const oneOf = (a, b, from, to, who, o = {}) => {
  const m = pairUp(retarget(a, { from, to }), retarget(b, { from, to }), { near: 9.5, ...o })[who], p0 = m.getP(0), p1 = m.getP(m.n - 1), D = m.dur, dx = p0[0] - p1[0], dz = p0[2] - p1[2]; return carry(m, (t, p) => { const w = smoother((t - D * 0.55) / (D * 0.45)); return w > 0 ? [p[0] + dx * w, p[1], p[2] + dz * w] : null; });
};
const quarrel = (who, then) => ({ local: true, tags: ['argue', 'stand'], root: 'path', rootOpt: { home: true }, heading: who * 180, then });
const hot = (m) => ampHips(amp(m, ['spine', 'chest'], 1.25), [1.25, 1.15, 1.2]);
clip('argue_a1', { ...quarrel(0, 'argue_a2'), src: ['18_10', '19_10'], desc: 'A of the first quarrel: listens, is fed up, turns away with his arms up (mamma mia!), comes back, steps right up to him, points with both hands' }, () => hot(oneOf('18_10', '19_10', 0, 12.6, 0)));
clip('argue_b1', { ...quarrel(1, 'argue_b2'), src: ['18_10', '19_10'], desc: 'B of the first quarrel: what do you want of me? explains with both hands, throws them up, does not give way' }, () => hot(oneOf('18_10', '19_10', 0, 12.6, 1)));
clip('argue_a2', { ...quarrel(0, 'argue_a1'), src: ['18_11', '19_11'], desc: 'A of the second quarrel: takes it in, answers with both hands, reaches out at him, wipes it all away' }, () => hot(oneOf('18_11', '19_11', 0, 11.6, 0)));
clip('argue_b2', { ...quarrel(1, 'argue_b1'), src: ['18_11', '19_11'], desc: 'B of the second quarrel: goes at him with his hands, turns away, comes back and starts again' }, () => hot(oneOf('18_11', '19_11', 0, 11.6, 1)));
clip('talk_a1', { ...quarrel(1, 'talk_a1'), tags: ['talk', 'stand'], src: ['18_08', '19_08'], desc: 'explains something at length, both hands drawing it in the air (with talk_b1)' }, () => oneOf('18_08', '19_08', 0, 16, 1));
clip('talk_b1', { ...quarrel(0, 'talk_b1'), tags: ['listen', 'stand'], src: ['18_08', '19_08'], desc: 'listens, shifts his weight, nods, puts in a word with his hands (with talk_a1)' }, () => oneOf('18_08', '19_08', 0, 16, 0));
