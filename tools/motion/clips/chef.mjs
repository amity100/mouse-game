// The chef after the rat: anger, running, climbing.
import { book, retarget, best, cycle, amp, ampHips, turn } from './kit.mjs';
const clip = book('chef.mjs');
clip('run_a', { tags: ['run', 'gait'], desc: 'runs, big arms' }, () => cycle(retarget('35_20', { run: true }), { strides: 1, foot: 1 }));
clip('sprint', { tags: ['run', 'fast'], desc: 'sprints flat out' }, () => cycle(retarget('104_37', { run: true }), { strides: 1, foot: 1 }));
