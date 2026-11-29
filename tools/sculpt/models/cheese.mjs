// The prize: a wedge of holey cheese, cut from a block with two slanted knife strokes and scooped with a melon-baller.
import { Rig, Sculpt } from '../sdf.mjs';
export const CHEESE_MATS = [
  { name: 'paste', color: [0.98, 0.78, 0.2], rough: 0.42, fur: 0, skin: 0.5 },
  { name: 'hole', color: [0.86, 0.6, 0.1], rough: 0.5, fur: 0, skin: 0.5 },
  { name: 'rind', color: [0.82, 0.5, 0.1], rough: 0.6, fur: 0, skin: 0 },
];
export function sculptCheese() {
  const S = new Sculpt(new Rig([{ name: 'root', pos: [0, 0, 0] }]), CHEESE_MATS);
  S.with({ bone: 'root', mat: 'paste', k: 0.012 });
  S.box(0.34, 0.2, 0.4, 0.035, { at: [0, 0.2, 0] });
  // rind on the broad back face
  S.box(0.36, 0.215, 0.03, 0.02, { at: [0, 0.2, -0.385], mat: 'rind', k: 0.01, kc: 0.006 });
  // two slanted cuts make the wedge (tip towards +z)
  for (const s of [1, -1]) S.box(0.4, 0.4, 0.7, 0.01, { at: [s * 0.52, 0.2, 0.12], rot: [0, s * -0.4, 0], k: 0.012, recolor: false }).cut();
  const holes = [[0.1, 0.33, -0.1, 0.075], [-0.12, 0.4, -0.22, 0.06], [-0.02, 0.4, 0.12, 0.05], [0.19, 0.2, -0.2, 0.065], [-0.2, 0.18, -0.12, 0.07], [0.06, 0.12, 0.16, 0.05], [-0.09, 0.27, 0.06, 0.045], [0.13, 0.4, -0.28, 0.045], [0.0, 0.05, -0.2, 0.06], [-0.05, 0.22, -0.4, 0.07], [0.15, 0.3, -0.4, 0.05]];
  for (const [x, y, z, r] of holes) S.sphere(r, { at: [x, y, z], mat: 'hole', k: 0.012, kc: 0.012 }).cut();
  return S.finish();
}
