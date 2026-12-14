import { Path } from '../game/path.js';
import { clamp, smooth } from '../engine/util.js';

// Distances follow the centre line. The path actually crosses the open second bay of
// the pasta counter. Its height follows the board and the ballistic flight off the bowl.
export const road = new Path(
  [
    [-28, 5.5],
    [-94, 5.5, 16],
    [-94, -42.5, 15],
    [64, -42.5, 9],
    [64, -25, 9],
    [-23.5, -25, 8],
    [-23.5, 5.5, 8],
    [62, 5.5, 17],
    [62, 127],
  ].map(([x, z, r]) => ({ x, z, r })),
);
const at = (x, z) => road.nearest(x, z);
export const S = {
  broom: at(-62, 5.5),
  crates: at(-94, -18),
  board: at(-80, -42.5),
  table: at(-52, -42.5),
  wheels: at(-30, -42.5),
  chef: at(-9, -42.5),
  pin: at(13, -42.5),
  bowl: at(38, -42.5),
  landing: at(54, -25),
  cart: at(13, -25),
  opening: at(-23.5, -16),
  beam: at(-23.5, -10),
  out: at(-23.5, -3),
  flour: at(8, 5.5),
  bottles: at(34, 5.5),
  door: at(62, 24),
  oranges: at(62, 44),
  mill: at(62, 70),
  final: at(62, 99),
  end: road.length,
};
export const flight = (s) => clamp((s - S.bowl) / (S.landing - S.bowl));
road.yFn = (s) =>
  13 * clamp((s - S.board) / (S.table - S.board)) * (1 - flight(s)) + 4 * 9 * flight(s) * (1 - flight(s));
export const gates = [
  ['broom', 'up'],
  ['crates', 'right'],
  ['wheels', 'left'],
  ['pin', 'up'],
  ['cart', 'left'],
  ['beam', 'down'],
  ['flour', 'up'],
  ['bottles', 'right'],
  ['oranges', 'left'],
  ['mill', 'up'],
  ['final', 'down'],
].map(([key, dir]) => ({ key, dir, s: S[key], lane: dir === 'left' ? -1 : dir === 'right' ? 1 : 0 }));
export const checkpoints = [0, S.table - 10, S.landing, S.out + 2, S.door - 6, S.mill + 4];
export const point = (s, offset = 0) => {
  const f = road.at(s);
  const u = flight(s);
  if (u > 0 && u < 1) {
    // The rim throws him diagonally over the nearest lip. He pivots for the landing
    // without bending the trajectory of his centre of mass in midair.
    f.x = 38 + 16 * u;
    f.z = -42.5 + 17.5 * u;
    f.heading = Math.PI / 2 - 0.83 * smooth(u / 0.24) - 2.31 * smooth((u - 0.6) / 0.4);
    f.fz = Math.cos(f.heading);
    f.fx = Math.sin(f.heading);
    f.rx = -f.fz;
    f.rz = f.fx;
  }
  f.x += f.rx * offset;
  f.z += f.rz * offset;
  return f;
};
export function guide(s) {
  // A long bend of crumbs before a change of lane, then a release back to centre.
  let lane = 0,
    height = 0;
  for (const g of gates) {
    const d = s - g.s;
    if (g.lane) lane += g.lane * smooth((d + 20) / 12) * (1 - smooth((d - 4) / 12));
    if (g.dir === 'up' && Math.abs(d) < 6) height = 2.45 * (1 - (d * d) / 36);
  }
  return { lane, height };
}
