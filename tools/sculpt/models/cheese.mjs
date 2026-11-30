// The prize: a wedge of aged parmesan, cut from the wheel with two slanted knife strokes - straw-coloured, crumbly and
// crystalline where it was broken, with the hard dark rind left on its broad end.
import { Rig, Sculpt, fbm3 } from '../sdf.mjs';
export const CHEESE_MATS = [
  { name: 'paste', color: [0.99, 0.84, 0.3], rough: 0.5, fur: 0, skin: 0.35 },
  { name: 'hole', color: [0.78, 0.5, 0.1], rough: 0.6, fur: 0, skin: 0.3 },
  { name: 'rind', color: [0.8, 0.56, 0.16], rough: 0.55, fur: 0, skin: 0 },
];
export function sculptCheese() {
  const S = new Sculpt(new Rig([{ name: 'root', pos: [0, 0, 0] }]), CHEESE_MATS);
  S.with({ bone: 'root', mat: 'paste', k: 0.012, grp: 'paste' });
  S.box(0.34, 0.15, 0.4, 0.03, { at: [0, 0.15, 0] });
  // rind on the broad back face and a strip of it along the top
  S.box(0.36, 0.162, 0.03, 0.02, { at: [0, 0.15, -0.385], mat: 'rind', k: 0.01, kc: 0.006 });
  // two slanted cuts make the wedge (tip towards +z)
  for (const s of [1, -1]) S.box(0.4, 0.4, 0.7, 0.01, { at: [s * 0.52, 0.15, 0.12], rot: [0, s * -0.4, 0], k: 0.012, recolor: false }).cut();
  // holes: round, open and clearly darker inside - what says "cheese" at a glance, even at the size of a fingernail on a phone
  const pits = [[0.1, 0.3, -0.12, 0.07], [-0.13, 0.3, -0.24, 0.055], [-0.03, 0.3, 0.12, 0.05], [0.24, 0.17, -0.2, 0.065], [0.13, 0.12, 0.12, 0.05], [-0.25, 0.13, -0.16, 0.07], [-0.12, 0.2, 0.14, 0.045], [0.07, 0.0, 0.1, 0.055], [-0.1, 0.0, -0.2, 0.06], [0.12, 0.15, -0.4, 0.05], [-0.16, 0.2, -0.4, 0.04]];
  for (const [x, y, z, r] of pits) S.sphere(r, { at: [x, y, z], mat: 'hole', k: 0.014, kc: 0.022 }).cut();
  S.detail('paste', (x, y, z) => fbm3(x * 9, y * 9, z * 9, 3) * 0.01 + fbm3(x * 30, y * 30, z * 30, 2) * 0.004, 0.05);
  return S.finish();
}
