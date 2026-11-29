// NINO - the hero. A grown, lean, slightly scruffy rat: long tapering snout, cupped ears set back on the skull,
// clever little hands, strong haunches. Sculpted standing; the game poses the skeleton.
import { Rig, Sculpt, fbm3 } from '../sdf.mjs';

export const MOUSE_MATS = [
  { name: 'fur', color: [0.69, 0.65, 0.66], rough: 0.9, fur: 1, skin: 0 },
  { name: 'belly', color: [0.9, 0.85, 0.76], rough: 0.9, fur: 1, skin: 0 },
  { name: 'skin', color: [0.88, 0.66, 0.62], rough: 0.5, fur: 0, skin: 1 },
  { name: 'earIn', color: [0.93, 0.66, 0.63], rough: 0.5, fur: 0, skin: 1 },
  { name: 'nose', color: [0.78, 0.5, 0.5], rough: 0.22, fur: 0, skin: 0.6 },
  { name: 'mouth', color: [0.32, 0.08, 0.1], rough: 0.5, fur: 0, skin: 0.3 },
  { name: 'tongue', color: [0.86, 0.42, 0.45], rough: 0.35, fur: 0, skin: 0.6 },
  { name: 'tooth', color: [0.97, 0.94, 0.82], rough: 0.2, fur: 0, skin: 0 },
  { name: 'scarf', color: [0.78, 0.12, 0.1], rough: 0.7, fur: 0, skin: 0 },
  { name: 'lid', color: [0.3, 0.26, 0.28], rough: 0.7, fur: 0, skin: 0 },
];

const HS = 1.16;       // head scale
export function mouseRig() {
  const b = [
    { name: 'hips', pos: [0, 0.62, 0] },
    { name: 'spine', parent: 'hips', pos: [0, 0.13, 0] },
    { name: 'chest', parent: 'spine', pos: [0, 0.25, 0.02] },
    { name: 'neck', parent: 'chest', pos: [0, 0.25, 0.03] },
    { name: 'head', parent: 'neck', pos: [0, 0.09, 0.02] },
    { name: 'jaw', parent: 'head', pos: [0, 0.035 * HS, 0.1 * HS] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'ear' + S, parent: 'head', pos: [s * 0.15 * HS, 0.25 * HS, -0.06 * HS], rot: [-0.42, s * 0.4, s * -0.62] });
    b.push({ name: 'brow' + S, parent: 'head', pos: [s * 0.1 * HS, 0.225 * HS, 0.2 * HS] });
    b.push({ name: 'sh' + S, parent: 'chest', pos: [s * 0.185, 0.19, 0.03], rot: [0, 0, s * 0.6] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -0.25, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -0.24, 0] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 0.14, -0.03, 0], rot: [0, 0, s * 0.1] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -0.27, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -0.25, 0] });
    b.push({ name: 'scarf' + S, parent: 'chest', pos: [s * 0.055, 0.215, -0.15] });
    b.push({ name: 'scarf' + S + '1', parent: 'scarf' + S, pos: [0, 0, -0.16] });
  }
  return new Rig(b);
}

export function sculptMouse() {
  const rig = mouseRig(), S = new Sculpt(rig, MOUSE_MATS);
  // ---- trunk
  S.with({ grp: 'body', mat: 'fur', k: 0.07, bone: 'hips' });
  S.ellipsoid(0.225, 0.21, 0.225, { at: [0, 0.03, -0.02] });
  S.ellipsoid(0.185, 0.165, 0.16, { at: [0, -0.035, -0.09] });
  S.with({ bone: 'spine' }).ellipsoid(0.235, 0.215, 0.24, { at: [0, 0.1, 0.035] });
  S.with({ bone: 'chest' }).ellipsoid(0.205, 0.195, 0.19, { at: [0, 0.09, 0.02] });
  S.cone([-0.14, 0.185, 0.02], [0.14, 0.185, 0.02], 0.085, 0.085);
  S.ellipsoid(0.13, 0.11, 0.07, { at: [0, 0.1, 0.15], k: 0.05 });                    // chest fluff
  S.with({ bone: 'neck' }).cone([0, -0.05, 0], [0, 0.1, 0.02], 0.132, 0.122);
  // tail stub (the long tail itself is a live rope added by the game)
  S.with({ bone: 'hips', mat: 'fur' }).cone([0, -0.04, -0.19], [0, -0.03, -0.3], 0.075, 0.058, { k: 0.05 });

  // ---- head
  S.with({ grp: 'head', bone: 'head', mat: 'fur', k: 0.06, gs: HS });
  S.ellipsoid(0.2, 0.185, 0.22, { at: [0, 0.14, 0.03] });
  S.cone([0, 0.105, 0.17], [0, 0.068, 0.44], 0.122, 0.056);                            // the long snout
  S.cone([0, 0.175, 0.2], [0, 0.1, 0.44], 0.05, 0.034, { k: 0.05 });                   // bridge of the nose
  for (const s of [1, -1]) {
    S.ellipsoid(0.066, 0.054, 0.084, { at: [s * 0.062, 0.052, 0.375], k: 0.03 });       // whisker pads
    S.ellipsoid(0.084, 0.084, 0.1, { at: [s * 0.122, 0.078, 0.14], k: 0.05 });          // cheeks
    S.cone([s * 0.165, 0.06, 0.08], [s * 0.225, 0.035, -0.01], 0.055, 0.03, { k: 0.04 });   // cheek ruff
    S.ellipsoid(0.07, 0.036, 0.06, { bone: s > 0 ? 'browL' : 'browR', at: [0, -0.012, 0.015], k: 0.045, kw: 0.04 });
    S.sphere(0.07, { at: [s * 0.108, 0.158, 0.23], k: 0.022, mat: 'lid', kc: 0.012 }).cut();   // eye socket
  }
  // crown: a scruffy ridge of fur between the ears
  S.cone([0, 0.3, 0.06], [0, 0.29, -0.1], 0.055, 0.04, { k: 0.06 });
  // nose leather, nostrils, the split upper lip
  S.ellipsoid(0.043, 0.037, 0.04, { at: [0, 0.078, 0.484], mat: 'nose', k: 0.014, kc: 0.008 });
  for (const s of [1, -1]) S.sphere(0.016, { at: [s * 0.022, 0.066, 0.522], k: 0.008, mat: 'mouth', kc: 0.005 }).cut();
  // lower jaw (rest pose = mouth a little open, so the lips are really separate)
  S.with({ bone: 'jaw', mat: 'belly', k: 0.03, gs: HS });
  S.cone([0, -0.118, 0.03], [0, -0.093, 0.27], 0.066, 0.038, { kw: 0.05 });
  S.with({ bone: 'head', mat: 'mouth' }).ellipsoid(0.074, 0.021, 0.15, { at: [0, -0.014, 0.31], rot: [-0.1, 0, 0], k: 0.012, kc: 0.008 }).cut();
  S.with({ bone: 'jaw', mat: 'tongue' }).ellipsoid(0.032, 0.02, 0.075, { at: [0, -0.066, 0.165], k: 0.012, kc: 0.008 });
  // ears: thick cupped dishes, pink inside
  for (const [n, s] of [['earL', 1], ['earR', -1]]) {
    S.with({ grp: 'ear', bone: n, mat: 'fur', k: 0.035, gs: HS });
    S.cone([0, -0.02, 0], [0, 0.07, 0], 0.062, 0.07, { kw: 0.07 });
    S.ellipsoid(0.158, 0.2, 0.05, { at: [0, 0.19, 0.0], k: 0.03 });
    S.ellipsoid(0.124, 0.164, 0.048, { at: [0, 0.195, 0.056], k: 0.02, mat: 'earIn', kc: 0.014 }).cut();
  }

  // ---- arms
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.with({ grp: 'limb', mat: 'fur', k: 0.05, bone: 'sh' + L, gs: 1 }).cone([0, 0, 0], [0, -0.25, 0], 0.058, 0.045);
    S.with({ bone: 'el' + L, k: 0.035 }).cone([0, 0, 0], [0, -0.24, 0], 0.045, 0.031);
    S.with({ bone: 'hand' + L, mat: 'skin', k: 0.018, kc: 0.022 });
    S.ellipsoid(0.04, 0.05, 0.025, { at: [0, -0.045, 0.008] });
    for (const [x, len] of [[-0.036, 0.085], [-0.012, 0.1], [0.013, 0.095], [0.037, 0.08]]) {
      S.cone([x, -0.08, 0.01], [x * 1.4, -0.08 - len * 0.6, 0.028], 0.0175, 0.016, { k: 0.01 });
      S.cone([x * 1.4, -0.08 - len * 0.6, 0.028], [x * 1.55, -0.08 - len, 0.055], 0.016, 0.0145, { k: 0.008 });
    }
    S.cone([s * -0.036, -0.03, 0.014], [s * -0.07, -0.09, 0.04], 0.0175, 0.015, { k: 0.012 });
    // ---- legs
    S.with({ grp: 'limb', mat: 'fur', k: 0.06, bone: 'hip' + L });
    S.ellipsoid(0.128, 0.175, 0.165, { at: [0, -0.085, -0.005] });
    S.cone([0, -0.1, 0], [0, -0.27, 0.0], 0.092, 0.064);
    S.with({ bone: 'knee' + L, k: 0.04 }).cone([0, 0, 0], [0, -0.25, 0], 0.06, 0.036);
    S.with({ bone: 'ankle' + L, mat: 'skin', k: 0.02, kc: 0.025 });
    S.sphere(0.04, { at: [0, -0.012, -0.012] });
    S.cone([0, -0.028, 0], [0, -0.046, 0.26], 0.04, 0.036);
    for (const x of [-0.036, -0.012, 0.012, 0.036]) S.cone([x, -0.05, 0.26], [x * 1.35, -0.056, 0.36 - Math.abs(x) * 0.6], 0.0185, 0.016, { k: 0.01 });
  }

  // ---- neckerchief
  S.with({ grp: 'scarf', bone: 'chest', mat: 'scarf', k: 0.02, kc: 0.008, gs: 1 });
  S.torus(0.152, 0.048, { at: [0, 0.232, 0.018], rot: [0.22, 0, 0] });
  S.sphere(0.048, { at: [0, 0.19, 0.168] });
  S.cone([0, 0.17, 0.17], [0.02, 0.09, 0.19], 0.036, 0.012, { k: 0.015 });
  S.cone([0, 0.17, 0.17], [-0.035, 0.1, 0.185], 0.03, 0.01, { k: 0.015 });
  for (const L of ['L', 'R']) {
    S.with({ bone: 'scarf' + L, k: 0.015 }).ellipsoid(0.058, 0.02, 0.1, { at: [0, 0, -0.07], kw: 0.05 });
    S.with({ bone: 'scarf' + L + '1' }).ellipsoid(0.048, 0.018, 0.09, { at: [0, 0, -0.07], kw: 0.05 });
  }
  // a little unevenness so the coat does not look machined
  S.detail('body', (x, y, z) => fbm3(x * 9, y * 9, z * 9, 2) * 0.006, 0.03);
  S.detail('head', (x, y, z) => fbm3(x * 11 + 5, y * 11, z * 11, 2) * 0.003, 0.02);
  return S.finish();
}

/** per-vertex touch-ups once the mesh exists: counter-shading (pale underside) and fur length by region */
export function finishMouse(mesh, S) {
  const M = S.matIndex, P = mesh.position, N = mesh.normal, fur = M.fur, belly = M.belly;
  const furLen = new Uint8Array(mesh.nv);
  for (let v = 0; v < mesh.nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], ny = N[v * 3 + 1], nz = N[v * 3 + 2];
    const m0 = mesh.mat[v * 4], m1 = mesh.mat[v * 4 + 1], bl = mesh.mat[v * 4 + 2] / 255;
    const furAmt = (m0 === fur || m0 === belly ? 1 - bl : 0) + (m1 === fur || m1 === belly ? bl : 0);
    if (m0 === fur && (m1 === fur || bl < 0.02 || m1 === belly)) {
      // underside: throat, chest, belly, inside of the legs
      let t = Math.max(0, Math.min(1, (nz * 0.9 - ny * 0.35 + 0.05) / 0.5));
      t *= Math.max(0, Math.min(1, (1.44 - y) / 0.1));                  // nothing pale above the muzzle line
      if (y > 1.28) t *= Math.max(0, Math.min(1, (0.17 - Math.abs(x)) / 0.07));
      mesh.mat[v * 4 + 1] = belly; mesh.mat[v * 4 + 2] = Math.round(t * t * (3 - 2 * t) * 255);
    }
    // fur length: long on the trunk, short on face, ears and limbs
    let len = 1;
    if (y > 1.3) len = 0.6 - 0.42 * Math.max(0, Math.min(1, (z - 0.22) / 0.25));       // head, shorter towards the nose
    if (y > 1.66) len = 0.2;                                                           // ears
    if (y < 0.72 && z < -0.2) len = 0.35;                                              // root of the tail
    if (Math.abs(x) > 0.27 && y < 1.3) len = 0.5;                                      // arms
    if (y < 0.36) len = 0.45;                                                          // shins
    furLen[v] = Math.round(255 * furAmt * len);
    mesh.misc[v * 4 + 2] = furLen[v];
  }
}
