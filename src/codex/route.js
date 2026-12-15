import { Path } from '../game/path.js';
import { smooth, clamp, lerp } from '../engine/util.js';

// The line of travel weaves between existing work stations. Offsets are continuous, in kitchen units.
export const road = new Path(
  [
    [-98, -59],
    [-85, -58, 8],
    [-74, -57, 7],
    [-69, -42, 7],
    [-50, -43, 7],
    [-28, -41, 9],
    [-8, -42.5, 10],
    [15, -43, 12],
    [31, -41, 9],
    [47, -42.5, 8],
    [59, -39, 7],
    [59, -25, 9],
    [39, -24, 10],
    [8, -26, 10],
    [-14, -24, 7],
    [-49, -25, 12],
    [-70, -26, 13],
    [-72, 6, 13],
    [-41, 5, 13],
    [-26, 6, 9],
    [2, 4, 11],
    [26, 6, 11],
    [62, 5, 15],
    [62, 42],
  ].map(([x, z, r]) => ({ x, z, r })),
);
const at = (x, z) => road.nearest(x, z);
export const S = {
  lemon: at(-78, -57),
  crate: at(-66, -42),
  table: at(-52, -43),
  dough: at(-31, -41),
  bite: at(-9, -42.5),
  spill: at(11, -43),
  plates: at(34, -41),
  edge: at(56, -40),
  land: at(55, -26),
  lid: at(31, -25),
  cart: at(-4, -25),
  trap: at(-55, -25),
  turn: at(-69, -22),
  sack: at(-72, -9),
  waiter: at(-31, 6),
  pot: at(11, 5),
  doors: at(62, 22),
  end: road.length,
};
export const between = (s, a, b) => smooth((s - a) / (b - a));
export const pulse = (s, a, b, c, d) => between(s, a, b) * (1 - between(s, c, d));
// Hard surfaces, with separate arcs for the three bounds up the delivery.
export const hops = [
  [S.crate - 5, S.crate + 1.5, 0, 4, 2.3],
  [S.crate + 3, S.crate + 9, 4, 8.2, 1.85],
  [S.crate + 10, S.table + 1.8, 8.2, 13, 2.1],
  [S.edge, S.land, 13, 0, 6.8],
];
export function elevation(s) {
  let y = 0;
  for (const [a, b, lo, hi, h] of hops) {
    if (s < a) break;
    if (s < b) {
      const u = clamp((s - a) / (b - a));
      return {
        y: lerp(lo, hi, u) + 4 * h * u * (1 - u),
        air: true,
        u,
        vy: clamp((hi - lo) / (4 * h) + 1 - 2 * u, -1, 1),
      };
    }
    y = hi;
  }
  return { y, air: false };
}
export const point = (s, x = 0) => {
  const f = road.at(s);
  // Launch across the edge in one ballistic arc. Turn the body for landing.
  if (s > S.edge && s < S.land) {
    const u = (s - S.edge) / (S.land - S.edge),
      a = road.at(S.edge),
      b = road.at(S.land);
    f.x = lerp(a.x, b.x, u);
    f.z = lerp(a.z, b.z, u);
    f.heading = a.heading * (1 - smooth(u / 0.28)) + b.heading * smooth((u - 0.67) / 0.33);
    f.fx = Math.sin(f.heading);
    f.fz = Math.cos(f.heading);
    f.rx = -f.fz;
    f.rz = f.fx;
  }
  f.x += f.rx * x;
  f.z += f.rz * x;
  return { ...f, ...elevation(s) };
};
// Responses are relative to the mouse. A loose object can be cleared or bypassed.
export const incidents = [
  ['lemon', 'up', 'left'],
  ['crate', 'up'],
  ['dough', 'right', 'up'],
  ['spill', 'up', 'left'],
  ['plates', 'left', 'up'],
  ['lid', 'right', 'up'],
  ['cart', 'down'],
  ['trap', 'right', 'up'],
  ['sack', 'up', 'right'],
  ['waiter', 'left', 'up'],
  ['pot', 'up', 'right'],
  ['doors', 'down'],
].map(([key, dir, alternative]) => ({ key, dir, alternative, s: S[key] - (key === 'crate' ? 5.15 : 0) }));
export const checkpoints = [0, S.table + 2, S.bite + 2, S.land + 1, S.cart + 10, S.sack + 9, S.waiter + 9, S.pot + 8];
