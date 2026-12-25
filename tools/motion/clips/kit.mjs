// What every clip recipe uses: the tools, a register, and the finishing that all clips get.
import { retarget, gauss } from '../retarget.mjs';
import { toOrigin, rootTrack, takeRoot, bakeLegs, replant, headings, groundBody } from '../bake.mjs';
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
  if (def.low) { groundBody(m, { keep: (m, f, s, X, W, q) => edit.armTo(m, f, s, X, W, q) }); edit.handsDown(m); }
  if (def.feet !== false) replant(m, def.feet || {}); bakeLegs(m, { low: def.low, ...(def.legs || {}) }); if (def.marks) Object.assign(m.marks, def.marks);
  if (m.marks.release !== undefined && def.dir === undefined) m.meta.dir = +throwDir(m, m.marks.release, def.hands || 'R').toFixed(3); return m;
}
/** which way (yaw in his own frame) the throwing hand travels when it lets go */
function throwDir(m, t, hands) {
  const w = (f) => { const X = m.fk(f), [x, z, y] = m.getRoot(f), c = Math.cos(y), s = Math.sin(y), L = edit.palmOf(m, X, 0), R = edit.palmOf(m, X, 1), p = hands === 'L' ? L : hands === 'both' ? L.map((v, i) => (v + R[i]) / 2) : R; return [x + p[0] * c + p[2] * s, z - p[0] * s + p[2] * c]; };
  const f = m.frame(t), a = w(Math.max(0, f - 3)), b = w(Math.min(m.n - 1, f + 3)); return mq.angleDiff(m.getRoot(f)[2], Math.atan2(b[0] - a[0], b[1] - a[1]));
}
