// The quarrel. The two of 18_10/19_10 were recorded together, facing each other: A and B fit when they are started together, face to face, about 16 units apart.
import { book, retarget, best, amp, ampHips, turn } from './kit.mjs';
const clip = book('quarrel.mjs');
clip('argue_a1', { tags: ['argue', 'stand'], root: 'path', desc: 'A of the first quarrel: opens his arms (what do you want?), throws them up, steps in' }, () => amp(retarget('18_10', { from: 0, to: 7.5 }), ['spine', 'chest'], 1.2));
clip('argue_b1', { tags: ['argue', 'stand'], root: 'path', desc: 'B of the first quarrel' }, () => amp(retarget('19_10', { from: 0, to: 7.5 }), ['spine', 'chest'], 1.2));
