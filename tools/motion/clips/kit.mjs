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

// ---------------------------------------------------------------------------------------------------------------- hands that hold something
const RAD = Math.PI / 180;
/** a hand's turn, for somebody who faces +Z (yaw: who faces another way): palm up / palm down, fingers forward and `inn` degrees inward; tip: the fingers' slope upwards */
export const palmUp = (s, inn = 0, tip = 0, yaw = 0) => mq.qmul(mq.qfromEuler(0, (s ? 1 : -1) * inn * RAD + yaw, 0), mq.qfromEuler(-(90 + tip) * RAD, 0, 0));
export const palmDown = (s, inn = 0, tip = 0, yaw = 0) => mq.qmul(palmUp(s, inn, tip, yaw), mq.qfromEuler(0, Math.PI, 0));
/** palms facing each other (inwards), fingers forward, thumbs up */
export const palmIn = (s, inn = 0, tip = 0, yaw = 0) => mq.qmul(palmUp(s, inn, tip, yaw), mq.qfromEuler(0, (s ? 1 : -1) * Math.PI / 2, 0));
/** a measure of every frame as a smooth function of the second */
export const series = (m, fn, sig = 0.12) => { const a = new Float64Array(m.n); for (let f = 0; f < m.n; f++) a[f] = fn(m.fk(f), f); const g = m.meta.loop ? wrapGauss(a, sig * FPS) : gauss(a, sig * FPS); return (t) => { const x = mq.clamp(t * FPS, 0, m.n - 1), i = Math.min(m.n - 2, Math.floor(x)); return mq.lerp(g[i], g[i + 1], x - i); }; };
const wrapGauss = (a, sig) => { const D = a.length - 1, R = Math.ceil(sig * 3), r = new Float64Array(a.length); for (let f = 0; f <= D; f++) { let s = 0, w = 0; for (let j = -R; j <= R; j++) { const e = Math.exp(-0.5 * (j / Math.max(1e-6, sig)) ** 2); s += a[(((f + j) % D) + D) % D] * e; w += e; } r[f] = s / w; } return r; };
/** keys from a function, every `step` seconds */
export const keysOf = (dur, f, step = 0.1) => { const k = []; for (let t = 0; t <= dur + step; t += step) k.push([t, f(t)]); return k; };
/**
 * Both arms under a load in front of him. at(t) -> { x: half the distance of the palms, y: height over the floor (or up: over the hips), z: how far before the hips, inn, tip, mid } ; the load is heavy:
 * it follows the hips late and evenly (lag seconds), the elbows take the bumps.
 */
export function load(m, at, { w = 1, lag = 0.05, sig = 0.09, kind = palmUp } = {}) {
  const X = [0, 1, 2].map((c) => series(m, (_, f) => m.p[f * 3 + c], sig)), S = series(m, (F) => Math.sin(mq.qyaw(F.Q[0]) * 0.5 + mq.qyaw(F.Q[2]) * 0.5), 0.15), C = series(m, (F) => Math.cos(mq.qyaw(F.Q[0]) * 0.5 + mq.qyaw(F.Q[2]) * 0.5), 0.15), D = m.dur, tt = (t) => (m.meta.loop ? ((t % D) + D) % D : Math.max(0, t));
  for (const s of [0, 1]) edit.hand(m, s, (t) => {
    const g = s ? -1 : 1, o = at(t), u = tt(t - lag), yaw = Math.atan2(S(t), C(t)), cs = Math.cos(yaw), sn = Math.sin(yaw), lx = (o.mid || 0) + g * o.x, lz = o.z, ly = (o.y ?? X[1](u) + o.up) + (s ? 1 : -1) * (o.tilt || 0);
    return { p: [X[0](u) + lx * cs + lz * sn, ly, X[2](t) - lx * sn + lz * cs], q: kind(s, o.inn ?? 20, o.tip ?? 0, yaw), out: o.out ? [g * o.out[0], o.out[1], o.out[2]] : [g * 0.3, -1, -0.8] };
  }, w);
  return m;
}

/** def.root: 'still' (stays where it is) | 'path' (the hips' own way through the world) | { keys: [[t, x, z, yaw], ...] } */
export function finish(m, def) {
  if (def.prop) m.meta.prop = def.prop; if (def.propL) m.meta.propL = def.propL;
  if (!m.meta.rooted) {
    const loop = !!m.meta.loop; toOrigin(m, { avg: loop ? m.dur : def.avg ?? 0.1, yaw: def.yaw || 0, heading: def.heading }); const r = def.root || 'still';
    takeRoot(m, typeof r === 'object' ? rootTrack(m, 'keys', r) : rootTrack(m, r, def.rootOpt || {}));
  }
  if (def.calm !== false) edit.calm(m, def.calm);
  if (def.low) { groundBody(m, { keep: (m, f, s, X, W, q) => edit.armTo(m, f, s, X, W, q) }); edit.handsDown(m); }
  if (def.feet !== false) replant(m, def.feet || {}); bakeLegs(m, { low: def.low, ...(def.legs || {}) }); if (def.marks) Object.assign(m.marks, def.marks);
  if (m.marks.release !== undefined && def.dir === undefined) m.meta.dir = +throwDir(m, m.marks.release, def.hands || 'R').toFixed(3); return m;
}
/** which way (yaw in his own frame) the throwing hand travels when it lets go */
function throwDir(m, t, hands) {
  const w = (f) => { const X = m.fk(f), [x, z, y] = m.getRoot(f), c = Math.cos(y), s = Math.sin(y), L = edit.palmOf(m, X, 0), R = edit.palmOf(m, X, 1), p = hands === 'L' ? L : hands === 'both' ? L.map((v, i) => (v + R[i]) / 2) : R; return [x + p[0] * c + p[2] * s, z - p[0] * s + p[2] * c]; };
  const f = m.frame(t), a = w(Math.max(0, f - 3)), b = w(Math.min(m.n - 1, f + 3)); return mq.angleDiff(m.getRoot(f)[2], Math.atan2(b[0] - a[0], b[1] - a[1]));
}
