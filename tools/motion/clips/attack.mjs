// Blows at the rat, throws, falls. Every recipe marks when it hits (hit) or lets go (release) and the top of the wind-up (hold).
import { book, retarget, best, amp, ampHips, turn, when, mark } from './kit.mjs';
const clip = book('attack.mjs');
clip('smash_a', { tags: ['smash', 'attack', 'two-hands'], root: 'path', desc: 'both hands high over the head, down to the floor' }, () => { const m = retarget('79_01', { from: 1.7, to: 3.8 }); return mark(m, { hold: when(m, 0.3, 1.0, (X) => X.P[12][1] + X.P[8][1]), hit: when(m, 1.0, 1.4, (X) => -X.P[12][1] - X.P[8][1]) }); });
clip('sweep_a', { tags: ['sweep', 'attack', 'two-hands', 'low'], root: 'path', desc: 'a long low swing across the floor, round behind him and through' }, () => {
  const m = retarget('64_01', { from: 1.2, to: 4.2 }), low = (X) => -X.P[12][1] - X.P[8][1]; return mark(m, { hold: when(m, 0.3, 1.2, (X) => X.P[12][1] + X.P[8][1]), hit: when(m, 1.2, 1.9, low) });
});
clip('throw_a', { tags: ['throw', 'attack', 'overarm'], root: 'path', desc: 'winds up and throws overarm, stepping into it' }, () => {
  const m = retarget('124_01', { from: 2.2, to: 4.6 }), v = (X, f, m) => { const A = m.fk(Math.max(0, f - 1)), B = m.fk(Math.min(m.n - 1, f + 1)); return Math.hypot(...B.P[12].map((x, i) => x - A.P[12][i])); }; return mark(m, { release: when(m, 0.9, 1.6, v), hold: when(m, 0.3, 1.2, (X) => -X.P[12][2] + X.P[0][2]) });
});
