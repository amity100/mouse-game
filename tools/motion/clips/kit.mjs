// What every clip recipe uses: the tools, a register, and the finishing that all clips get.
import { retarget, gauss } from '../retarget.mjs';
import { toOrigin, rootTrack, takeRoot, bakeLegs, replant, headings } from '../bake.mjs';
import { Motion, FPS, curve, monotone } from '../motion.mjs';
import * as edit from '../edit.mjs';
import * as mq from '../mathq.mjs';
export { retarget, gauss, toOrigin, rootTrack, takeRoot, bakeLegs, headings, Motion, FPS, curve, monotone };
export * from '../edit.mjs';
export { mq };

export const LIST = [];
/** a chapter of the library: const clip = book('everyday.mjs'); clip(name, { tags, desc, src, ... }, () => Motion) */
export const book = (file) => (name, def, build) => { if (LIST.some((c) => c.name === name)) throw new Error('two clips named ' + name); LIST.push({ name, file, ...def, recipe: build.toString(), build }); };

/** the best loop between two seconds of a recording */
export function best(m, o) { const l = edit.findLoop(m, { blend: 0.6, ...o }); const r = edit.loop(m, l.t0, l.t1, o.blend ?? 0.6); r.meta.loopAt = [+l.t0.toFixed(2), +l.t1.toFixed(2)]; return r; }

/** def.root: 'still' (stays where it is) | 'path' (the hips' own way through the world) | { keys: [[t, x, z, yaw], ...] } */
export function finish(m, def) {
  if (!m.meta.rooted) {
    const loop = !!m.meta.loop; toOrigin(m, { avg: loop ? m.dur : def.avg ?? 0.1, yaw: def.yaw || 0 }); const r = def.root || 'still';
    takeRoot(m, typeof r === 'object' ? rootTrack(m, 'keys', r) : rootTrack(m, r, def.rootOpt || {}));
  }
  if (def.feet !== false) replant(m, def.feet || {}); bakeLegs(m, def.legs || {}); if (def.marks) Object.assign(m.marks, def.marks); return m;
}
