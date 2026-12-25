// Looks at raw recordings: a contact sheet of poses, to choose what is worth using.
//   node tools/motion/browse.mjs out.jpg [--n=24] [--h=170] [--yaw=35] [--data=DIR] row ...
// row: 18_10  |  18_10:2.5-6  |  18_10+19_10:2.5-6 (two people of one session)  |  ...@yaw   (yaw: how far the person is turned from the camera)
import { Take } from './bvh.mjs';
import { fileOf } from './fetch.mjs';
import { drawSheets } from './sheet.mjs';
import { qyaw, qy, qmul, qrot, sub, add, mul } from './mathq.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const rest = args.filter((a) => !a.startsWith('--')), out = rest.shift(), N = +flag('n', 24), H = +flag('h', 170), YAW = +flag('yaw', 35), CW = +flag('cw', Math.round(H * 0.62));
const COL = [[0xcfc9bd, 0x4f9dff, 0xff9a3c], [0x9fb59f, 0x35c9b0, 0xe05a7a]];
const BONES = [['Hips', 'Spine1', 1.5, 0], ['Spine1', 'Neck1', 1.35, 0], ['Neck1', 'Head', 0.6, 0], ['LeftArm', 'RightArm', 0.7, 0], ['LeftUpLeg', 'RightUpLeg', 1.1, 0],
  ['LeftArm', 'LeftForeArm', 0.62, 1], ['LeftForeArm', 'LeftHand', 0.5, 1], ['LeftHand', 'LeftHandIndex1End', 0.42, 1], ['LeftUpLeg', 'LeftLeg', 0.95, 1], ['LeftLeg', 'LeftFoot', 0.7, 1], ['LeftFoot', 'LeftToeBaseEnd', 0.55, 1],
  ['RightArm', 'RightForeArm', 0.62, 2], ['RightForeArm', 'RightHand', 0.5, 2], ['RightHand', 'RightHandIndex1End', 0.42, 2], ['RightUpLeg', 'RightLeg', 0.95, 2], ['RightLeg', 'RightFoot', 0.7, 2], ['RightFoot', 'RightToeBaseEnd', 0.55, 2]];
const rows = [];
for (const spec of rest) {
  const [main, yw] = spec.split('@'), [ids, span] = main.split(':'), takes = ids.split('+').map((id) => new Take(fileOf(id), id)), T = takes[0];
  let [a, b] = span ? span.split('-').map(Number) : [0, T.dur]; b = Math.min(b, T.dur); const w0 = T.world(Math.round(a / T.dt)), turn = qy(-qyaw(T.d(w0, 'Hips')) + (yw !== undefined ? +yw : YAW) * Math.PI / 180), cells = [];
  for (let i = 0; i < N; i++) {
    const t = a + (b - a) * (N > 1 ? i / (N - 1) : 0), f = Math.min(T.n - 1, Math.round(t / T.dt)), ws = takes.map((k) => k.world(Math.min(k.n - 1, f))), c = [0, 0, 0], parts = [];
    takes.forEach((k, j) => { const h = k.p(ws[j], 'Hips'); c[0] += h[0] / takes.length; c[2] += h[2] / takes.length; });
    takes.forEach((k, j) => {
      const g = (n) => qrot(turn, sub(k.p(ws[j], n), c)), q = qmul(turn, k.d(ws[j], 'Head')), hd = add(g('Head'), qrot(q, [0, 1.1, 0])), pal = COL[j];
      for (const [x, y, r, col] of BONES) parts.push({ k: 'c', a: g(x), b: g(y), r, col: pal[col] });
      parts.push({ k: 'e', c: hd, r: [1.45, 1.75, 1.45], q, col: pal[0] }, { k: 'e', c: add(hd, mul(qrot(q, [0, 0, 1]), 1.5)), r: [0.5, 0.5, 0.5], col: 0xd04040 });
    });
    cells.push({ t, parts });
  }
  rows.push({ label: `${ids}  ${a.toFixed(1)}-${b.toFixed(1)}s (of ${T.dur.toFixed(1)}s)`, cells });
}
await drawSheets([{ out, rows, cw: CW, h: H }]);
