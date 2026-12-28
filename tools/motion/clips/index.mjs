// The library: every clip and its recipe. buildClip(name) makes one (a finished Motion); tools/motion/pack.mjs makes them all.
import { LIST, finish } from './kit.mjs';
import './everyday.mjs';
import './kitchen.mjs';
import './quarrel.mjs';
import './fright.mjs';
import './attack.mjs';
import './scuffle.mjs';
import './slips.mjs';
import './chef.mjs';
import './baby.mjs';
import './climb.mjs';
/** ids of the recordings a clip uses, read out of its recipe */
const sources = (c) => [...new Set([...(c.recipe.match(/'\d+_\d+'/g) || []), ...((c.src || []).map((s) => `'${s}'`))].map((s) => s.slice(1, -1)))];
export const CLIPS = LIST.map((c) => ({ ...c, sources: sources(c) }));
export function buildClip(name) { const c = CLIPS.find((x) => x.name === name); if (!c) throw new Error('no clip ' + name); const m = finish(c.build(), c); m.meta.name = name; return m; }
