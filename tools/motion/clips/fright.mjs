// Fright: first the body, then the head.
import { book, retarget, best, amp, ampHips, turn } from './kit.mjs';
const clip = book('fright.mjs');
clip('startle_a', { tags: ['startle'], root: 'path', desc: 'jumps out of his skin, knees up, arms flung up, ends crouched on guard' }, () => retarget('120_15', { from: 3.2, to: 5.6 }));
