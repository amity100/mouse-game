// Looks at motion on our own skeleton (the wooden mannequin), without building the game:
//   node tools/motion/look.mjs out.jpg [--n=16] [--h=190] [--yaw=35] [--still=6] [--prop=pan] [--units=34: how much of the world fits the height] row ...      (still: the figure moves through its cell, seen from where he is after so many units)
// row: 18_10:2-6 (a recording, retargeted with the default settings)   |   =walk_a or =walk_a:0.4-1.2 (a clip of the library) or =argue_a1+argue_b1~15 (two of them, face to face, so far apart)   |   ...@yaw
import { retarget } from './retarget.mjs';
import { bakeLegs, toOrigin } from './bake.mjs';
import { figureOf, moveParts } from './figure.mjs';
import { drawSheets } from './sheet.mjs';
import { qy, qrot, add } from './mathq.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const rest = args.filter((a) => !a.startsWith('--')), out = rest.shift(), N = +flag('n', 16), H = +flag('h', 190), YAW = +flag('yaw', 35), STILL = flag('still', null), UNITS = +flag('units', 34), CW = +flag('cw', Math.round(H * 0.7));
const rows = [];
for (const spec of rest) {
  const [main, yw] = spec.split('@'), yaw = (yw !== undefined ? +yw : YAW) * Math.PI / 180; let ms, label;
  if (main.startsWith('=')) { const { buildClip } = await import('./clips/index.mjs'); const [nms, sp] = main.slice(1).split(':'), [nm, ot] = nms.split('+'), m = buildClip(nm); if (sp) { const [a, b] = sp.split('-').map(Number); m.span = [m.frame(a), m.frame(b)]; } ms = [m]; if (ot) { const [on, gap] = ot.split('~'), q = buildClip(on); for (let f = 0; f < q.n; f++) { const [x, z, y] = q.getRoot(f); q.root.set([-x, +(gap || 15) - z, y + Math.PI], f * 3); } ms.push(q); } label = `${main.slice(1)}  ${m.dur.toFixed(2)}s  ${m.meta.src || ''}  ${JSON.stringify(m.marks)}`; }
  else { const [ids, span] = main.split(':'), [a, b] = span ? span.split('-').map(Number) : []; ms = ids.split('+').map((id) => retarget(id, { from: a, to: b })); if (ms.length === 1) toOrigin(ms[0]); ms.forEach((m) => bakeLegs(m)); label = `${main} drop ${ms[0].meta.drop} short ${ms[0].meta.short} ${(ms[0].meta.warn || []).join('; ')}`; }
  if (flag('prop', null)) ms.forEach((m) => { m.meta.prop = flag('prop'); });
  const M = ms[0], cells = [], turn = qy(yaw);
  for (let i = 0; i < N; i++) {
    const [f0, f1] = M.span || [0, M.n - 1], f = Math.round(f0 + (f1 - f0) * (N > 1 ? i / (N - 1) : 0)), parts = [], c = [0, 0, 0], w = ms.map((m) => { const g = Math.min(m.n - 1, f), R = m.getRoot(g), p = add(qrot(qy(R[2]), m.getP(g)), [R[0], 0, R[1]]); c[0] += p[0] / ms.length; c[2] += p[2] / ms.length; return { g, R }; }); if (STILL !== null) { c[0] = 0; c[2] = +STILL; }
    ms.forEach((m, j) => { const { parts: q } = figureOf(m, w[j].g, { who: j }); moveParts(q, qy(w[j].R[2]), [0, 0, 0]); for (const p of q) for (const k of ['a', 'b', 'c']) if (p[k] && typeof p[k] !== 'number') p[k] = add(p[k], [w[j].R[0], 0, w[j].R[1]]); parts.push(...moveParts(q, turn, c)); });
    cells.push({ t: f / M.fps, parts });
  }
  rows.push({ label, cells });
}
await drawSheets([{ out, rows, cw: CW, h: H, units: UNITS, tilt: +flag('tilt', 0.16), base: +flag('base', 2.2) }]);
