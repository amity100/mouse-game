// The bakehouse sits behind the range. Both arches are open on both sides
// and all of the furniture stays in place through the bowl shot and retries.
import { Color } from 'three';
import { GEO, rng } from './facet.js';
import { arch, blocks, tiles, pan, basilPot, bottle, IRON, COPPER, STONE, BRICK, WOOD, WOOD_D, WOOD_L, TEAL_D } from './room.js';
import { L } from '../world/layout.js';

export function addBakehouse(set) {
  const { sh, fl, sm, big, fo, bake, fires, rays, fx, wet, wall, not, north, serviceDoors,
    lampAt, lanternAt, pot, dress, stack, basket, crate, barrel, sack } = set;
  const { x0, x1, z0, aisle, ceiling } = L.bakery, z1 = L.room.z0;
  const rd = rng(456), half = Math.PI / 2, wallFace = sh.face;
  const copper = { ...COPPER, c: 0xcd904c, r: 0.36 };
  function board(b, x, y, z, w, h, d, c = WOOD, ry = 0) {
    b.add(GEO.box(w, h, d), { pos: [x, y, z], rot: [0, ry, 0], c, r: 0.77, tone: 0.15 });
  }
  function pool(p, hex, k, rad) { bake.push({ p, c: new Color(hex).toArray(), k, rad }); }
  const back = (u, v, d) => [u, v, z0 + d], left = (u, v, d) => [x0 + d, v, u];
  const front = (u, v, d) => [u, v, z1 - 1.4 - d], right = (u, v, d) => [x1 - d, v, u];
  const windows = [-79, -23, 22, 68].map(uc => ({ uc, hw: 7.7, vA: 27, sill: 14 }));
  for (const door of serviceDoors) {
    arch(sh, north, door, { ring: 2.25, depth: 1.4, proud: 0.4, pal: STONE, n: 11, seed: 84 });
  }
  sh.face = [0, 15, aisle];
  wall(sh, front, x0, x1, not(serviceDoors), 312, ceiling, 2.2);
  wall(sh, back, x0, x1, not(windows), 314, ceiling, 2.5);
  wall(sh, left, z0, z1, null, 316, ceiling);
  wall(sh, right, z0, z1, null, 318, ceiling);
  tiles(fl, x0, x1, z0, z1, 0, 5.5, rd, new Color(0xf3e3d2), () => true, null, {
    pal: [0x865140, 0x9f6250, 0x965841, 0x8d5340, 0x7d5243], vary: 0.13,
  });
  // Fired tile jambs, worn brass thresholds and two pairs of green
  // swing doors folded against the inside walls, with round lights.
  for (const [i, door] of serviceDoors.entries()) {
    const x = door.uc, z = z1 - 0.65;
    arch(sh, front, door, { ring: 2.6, depth: 1.4, proud: 0.6, pal: BRICK, seed: 67 + i });
    board(big, x, 0.035, z, 15.8, 0.1, 2.4, 0x9f7755);
    for (const side of [-1, 1]) {
      const dx = x + side * (door.hw - 0.45);
      big.push([dx, 0, z - 1.2], [0, -side * 0.14, 0]);
      board(big, 0, 10.9, -3.9, 0.68, 21.3, 7.75, TEAL_D);
      for (const dz of [-0.35, -7.5]) board(big, 0, 10.9, dz, 0.9, 21.3, 0.65, 0x214e4c);
      for (const y of [1, 9.5, 21.1]) board(big, 0, y, -3.9, 0.8, 0.6, 7.5, 0x214e4c);
      big.add(GEO.box(0.78, 3.6, 6.4), { pos: [0, 2.35, -3.9], ...copper });
      for (const [r, depth] of [[2.5, 0.9], [2.08, 1]]) big.add(GEO.cyl(r, r, depth, 14),
        { pos: [0, 15.8, -3.9], rot: [0, 0, half], ...(depth < 1 ? copper : { c: 0x263843, r: 0.16, m: 0.7 }) });
      big.pop();
      lanternAt(sm, x + side * 9.9, 17, z1 - 2.3, 0, -1, 0.86);
    }
    pool([x, 9, z - 3], 0xffb968, 1.4, 10);
  }
  // The arched windows face the courtyard.
  for (const w of windows) {
    const x = w.uc;
    arch(sh, back, w, { ring: 2.4, depth: 1.4, proud: 0.8, pal: BRICK, seed: 121 });
    sh.quad(back(x - 9, 13, -2), back(x + 9, 13, -2), back(x + 9, 36, -2), back(x - 9, 36, -2),
      { c: 0xffdaa1, e: 2.6, tone: 0.13 });
    for (let j = -2; j <= 2; j++) board(sm, x + j * 2.9, 24, z0 - 0.6, 0.27, 21.8, 0.4, 0x3f2c24);
    for (const y of [18.5, 23, 27, 31.5]) board(sm, x, y, z0 - 0.45, 16, 0.32, 0.4, 0x42291d);
    board(big, x, 13.6, z0 + 0.6, 18.8, 0.88, 3.8, 0xb19c7c);
    pool([x, 17, z0 + 5], 0xffd99b, 1.15, 17);
    rays.glow([x, 21, z0 + 0.3], 22, [1, 0.65, 0.35], 0.18);
    basilPot(sm, fo, x + 5.1, 14.1, z0 + 1.4, 0.7, rd);
  }
  board(big, -4.5, ceiling + 0.7, -105.5, x1 - x0, 1.4, z1 - z0, 0x704737);
  for (let x = -94; x < x1; x += 18) board(big, x, ceiling - 1.4, -105.5, 1.7, 2.8, z1 - z0, WOOD_D);
  for (const x of [-77, -41, -5, 31, 67]) lampAt(sm, x, 23.8, aisle + 1.5, ceiling, { k: 0.86 });

  // Each loaf is a scored oval on a tray. Keep the seams irregular.
  function bread(x, y, z, angle, size) {
    sm.push([x, y, z], [0, angle, 0], size);
    sm.add(GEO.ico(1, 1), { pos: [0, 0.51, 0], scale: [1.97, 0.79, 0.92], c: 0x9c4212, c2: 0xf8b74a, tone: 0.16 });
    for (let j = -1; j <= 1; j++) sm.add(GEO.ico(1, 0), { pos: [j * 0.82, 1.27 - Math.abs(j) * 0.1, 0],
      scale: [0.135, 0.079, 0.62], rot: [0, -0.48, 0], c: 0xffdb8f });
    sm.pop();
  }
  // Bread carts tucked along the ends of the work room.
  function rack(x, z, yaw) {
    big.push([x, 0, z], [0, yaw, 0]); sm.push([x, 0, z], [0, yaw, 0]);
    for (const a of [-5.3, 5.3]) for (const b of [-2.3, 2.3]) {
      board(big, a, 10.6, b, 0.45, 19.1, 0.45, WOOD_D);
      big.add(GEO.cyl(0.84, 0.84, 0.66, 9), { pos: [a, 0.85, b], rot: [0, 0, half], ...IRON });
    }
    for (let j = 0; j < 6; j++) {
      const y = 2.1 + j * 3.33;
      board(big, 0, y, 0, 11, 0.32, 5.2, WOOD_L);
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        if (rd() > 0.22) bread(u * 2.66, y + 0.24, v * 1.19, rd() * 0.22 - 0.11, 0.95);
      }
    }
    big.pop(); sm.pop();
  }
  rack(-78, z0 + 4, 0.03);
  rack(-94, -95, 1.3);
  rack(51, -93, -0.09);
  rack(83.5, -93, -1.44);
  barrel(big, -94, 0, -108, 0.84);
  barrel(big, -96, 0, -118, 0.76);
  crate(big, -64, 0, -91, 6, 3.1, 5, 0.27);
  basket(sm, -64, 3.22, -91, 0.87, 0xb92118, 0xef7338);
  sack(sm, -58, 0, -90, 1.13, 0.21);
  // The oven door in the chase is hinged to this range, flush with its front.
  const face = aisle - L.bakery.rangeOffset;
  for (let i = 0; i < 9; i++) {
    const x = -52 + 13 * i;
    board(big, x, 6.32, face - 7.1, 12.95, 12.64, 14.2, i === 1 ? 0x502725 : 0x28575a);
    board(big, x, 12.7, face - 6.85, 13, 0.78, 14.3, 0xa38268);
    if (i !== 1) {
      for (const u of [-3.1, 3.1]) {
        board(big, x + u, 6.6, face + 0.14, 5.92, 10.8, 0.26, i % 2 ? 0x43685e : 0x346068);
        sm.add(GEO.box(2.4, 0.27, 0.4), { pos: [x + u, 9.5, face + 0.35], ...copper });
      }
    }
    if (i === 2 || i === 5) dress(sm, [x - 5, face - 4], [x + 5, face - 4], 13.15, 2.7);
    else if (i !== 3 && i !== 6) {
      for (let j = 0; j < 3; j++) bread(x + 2.5 * j - 3.2, 13.12, face - 2.8, 1.26 + rd() * 0.3, 0.98);
    }
  }
  for (const x of [L.bakery.sauceX, L.bakery.fryX]) {
    pot(sm, x, 13.15, face - 2.7, 2.6, 3.24);
    fx.steam.push({ x, y: 16.5, z: face - 2.7, rate: 3, size: 2.45 });
  }
  // A flour-dusted kneading bench opposite the ovens, with a shelf for mixing bowls.
  for (let i = 0; i < 5; i++) {
    const x = -46 + i * 20, z = aisle + 15.8;
    board(big, x, 12.5, z, 20, 1.1, 10.6, WOOD_L);
    board(big, x, 2.2, z, 19.6, 0.65, 9.2, WOOD);
    for (const u of [-9.3, 9.3]) for (const v of [-4.3, 4.3]) board(big, x + u, 6, z + v, 1.08, 12, 1.08, WOOD_D);
    stack(sm, x - 4.1, 2.55, z - 2.2, 4, 1.85);
    pot(sm, x + 2.5, 2.55, z - 1.6, 2.4, 2.7);
    if (i % 2) basket(sm, x, 13.1, z - 2.1, 1.1);
    else for (let j = 0; j < 3; j++) bread(x + 2 * j, 13.1, z - 2.66, 1.5, 1.25);
    bottle(sm, x - 6.2, 13.1, z, 0x545128, 0.85);
    sm.add(GEO.cyl(0.11, 0.11, 18, 6), { pos: [x, 27, z - 1], rot: [0, 0, half], ...copper });
    for (let j = -1; j <= 1; j++) pan(sm, x + 5.4 * j, 27, z - 1, 1.45 + rd() * 0.4, rd() * 0.5, 1.6 + rd());
  }

  // Brick hearth at the far end. The opening looks right down the work aisle.
  const ovenX = x1 - 7, oven = { uc: aisle, sill: 8.2, hw: 6.7, vA: 14.1 };
  const ovenMap = (u, v, d) => [ovenX - d, v, u];
  const keep = not([oven]);
  blocks(sh, ovenMap, aisle - 13, aisle + 13, 0, 30, { keep: keep(1.35), rowH: 2.2, minW: 3.3, maxW: 6, pal: BRICK, relief: 0.45, seed: 521 });
  arch(sh, ovenMap, oven, { ring: 2.45, depth: 4.7, proud: 0.57, pal: STONE, n: 11, seed: 69 });
  board(big, ovenX + 2.7, 15, aisle, 5, 30, 26, 0x4e251b);
  board(big, ovenX + 3, 34.5, aisle, 5.6, 9, 22, 0x9a6047);
  board(big, ovenX - 0.5, 7.65, aisle, 4.2, 0.95, 18, 0xb6946c);
  big.add(GEO.box(0.2, 9.6, 12), { pos: [ovenX + 0.05, 13, aisle], c: 0xb33817, e: 1.2 });
  for (let i = 0; i < 9; i++) fires.push({ x: ovenX - 0.45, y: 8.32, z: aisle - 4.8 + i * 1.2, s: 1.6 + rd() * 1.35, h: 2.1 });
  rays.glow([ovenX - 1, 12, aisle], 24, [1, 0.24, 0.025], 0.24);
  pool([ovenX - 4, 11, aisle], 0xff7c2a, 2.3, 12);
  pool([-41.5, 5, face + 1], 0xff932a, 1.85, 7);
  fx.practicals.push({ x: ovenX - 6, y: 12, z: aisle, color: 0xff8b35, intensity: 520, flicker: 0.21, keep: true });
  wet.push({ p: [ovenX - 1, 12, aisle], r: 4.2, c: [3.2, 0.61, 0.15] });
  sh.face = wallFace;
}
