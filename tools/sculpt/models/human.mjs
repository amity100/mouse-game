// The people of the restaurant. Three kinds of sculpt that snap together on one skeleton:
//   head  (one per character: its own face, hair, hat)       - bones: head, jaw, browL, browR
//   body  (a few builds: chef, slim cook, stout cook, waiter) - the full body skeleton
//   hand  (one left hand, mirrored for the right)             - bones: hand, fingers, thumb
// Units: 1 = 7 cm; a person stands about 27 tall.
import { Rig, Sculpt, fbm3, noise3 } from '../sdf.mjs';

// ------------------------------------------------------------------------------------------------ HAND
export const HAND_MATS = [{ name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.55, skin: 1 }];
export function handRig() {
  return new Rig([{ name: 'hand', pos: [0, 0, 0] }, { name: 'fingers', parent: 'hand', pos: [0, -2.25, 0.05] }, { name: 'thumb', parent: 'hand', pos: [-0.85, -0.75, 0.3] }]);
}
export function sculptHand() {
  const S = new Sculpt(handRig(), HAND_MATS);
  S.with({ bone: 'hand', mat: 'skin', k: 0.22 });
  S.cone([0, 0.5, 0], [0, -0.55, 0], 0.78, 0.86);                           // wrist
  S.box(1.08, 1.08, 0.5, 0.42, { at: [0, -1.35, 0.02] });                   // palm
  S.ellipsoid(0.55, 0.75, 0.42, { at: [-0.62, -1.15, 0.38], k: 0.18 });     // heel of the thumb
  S.ellipsoid(0.5, 0.6, 0.3, { at: [0.55, -1.3, 0.32], k: 0.18 });
  const F = [[-0.84, 2.0, 0.265], [-0.28, 2.25, 0.28], [0.28, 2.12, 0.27], [0.83, 1.72, 0.235]];
  for (const [x, len, r] of F) {
    S.sphere(r * 1.15, { bone: 'hand', at: [x, -2.3, -0.16], k: 0.12 });      // knuckle
    S.with({ bone: 'fingers', k: 0.045, kw: 0.3 });
    const a = [x, 0.0, 0.03], b = [x * 1.1, -len * 0.42, 0.24], c = [x * 1.17, -len * 0.74, 0.7], d = [x * 1.2, -len * 0.93, 1.22];
    S.cone(a, b, r, r * 0.93, { k: 0.1 }); S.cone(b, c, r * 0.93, r * 0.85); S.cone(c, d, r * 0.85, r * 0.74);
    S.with({ bone: 'hand', k: 0.22 });
  }
  S.with({ bone: 'thumb', k: 0.12, kw: 0.35 });
  S.cone([0, 0, 0], [-0.75, -0.8, 0.5], 0.42, 0.36); S.cone([-0.75, -0.8, 0.5], [-0.95, -1.5, 0.95], 0.36, 0.3, { k: 0.06 });
  return S.finish();
}

// ------------------------------------------------------------------------------------------------ BODY
export const BODY_MATS = [
  { name: 'jacket', color: [0.95, 0.94, 0.9], rough: 0.78, skin: 0 },
  { name: 'trousers', color: [0.2, 0.21, 0.25], rough: 0.8, skin: 0 },
  { name: 'apron', color: [0.94, 0.92, 0.87], rough: 0.82, skin: 0 },
  { name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.55, skin: 1 },
  { name: 'shoe', color: [0.07, 0.07, 0.08], rough: 0.3, skin: 0 },
  { name: 'sole', color: [0.03, 0.03, 0.03], rough: 0.7, skin: 0 },
  { name: 'trim', color: [0.78, 0.13, 0.11], rough: 0.65, skin: 0 },
];
export const BODY_TYPES = {
  chef: { belly: 1.5, chest: 1.12, shoulder: 3.75, arm: 1.12, leg: 1.12, apron: 'waist', scarf: true, flap: true, sleeves: 'rolled' },
  cookSlim: { belly: 1.0, chest: 1.0, shoulder: 3.4, arm: 0.95, leg: 0.95, apron: 'bib', scarf: false, flap: true, sleeves: 'rolled' },
  cookStout: { belly: 1.3, chest: 1.08, shoulder: 3.6, arm: 1.08, leg: 1.08, apron: 'bib', scarf: false, flap: false, sleeves: 'rolled' },
  waiter: { belly: 1.05, chest: 1.0, shoulder: 3.4, arm: 0.95, leg: 0.95, apron: 'long', scarf: false, flap: false, sleeves: 'long', bow: true, vest: true },
};
export const BODY = { hip: 11.8, spine: 1.5, chest: 3.7, neck: 3.95, upper: 4.8, fore: 4.5, thigh: 5.4, shin: 5.2 };
export function bodyRig(T) {
  const b = [
    { name: 'hips', pos: [0, BODY.hip, 0] }, { name: 'spine', parent: 'hips', pos: [0, BODY.spine, 0] }, { name: 'chest', parent: 'spine', pos: [0, BODY.chest, 0] },
    { name: 'neck', parent: 'chest', pos: [0, BODY.neck, 0.2] }, { name: 'head', parent: 'neck', pos: [0, 1.55, 0.2] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'sh' + S, parent: 'chest', pos: [s * T.shoulder, 3.1, 0], rot: [0, 0, s * 0.75] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -BODY.upper, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -BODY.fore, 0] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 1.75, -0.5, 0] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -BODY.thigh, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -BODY.shin, 0] });
  }
  return new Rig(b);
}
export function sculptBody(T) {
  const S = new Sculpt(bodyRig(T), BODY_MATS), B = T.belly, C = T.chest, bz = (B - 1) * 1.5;
  // ---- apron first: a half-shell hugging the front of the hips, trimmed flat by two knife cuts
  if (T.apron) {
    const long = T.apron === 'long', bottom = long ? -9.2 : -4.9, half = 3.0 * (0.8 + 0.2 * B);
    S.with({ grp: 'apron', bone: 'hips', mat: 'apron', k: 0.2, kc: 0.22, weights: { hips: 0.7, hipL: 0.15, hipR: 0.15 } });
    S.ellipsoid(3.7 * (0.75 + 0.25 * B), 9.5, 3.25 * (0.8 + 0.2 * B), { at: [0, -2.0, 0.25] });
    S.box(8, 12, 4, 0.2, { at: [0, -3, -4.2 + (long ? -0.6 : 0)], recolor: false }).cut();
    S.box(8, 5, 8, 0.2, { at: [0, bottom - 5, 0], recolor: false }).cut();
    S.box(8, 4, 8, 0.2, { at: [0, 5.3, 0], recolor: false }).cut();
    if (!long) for (const s of [1, -1]) S.box(4, 12, 8, 0.3, { at: [s * (half + 4), -3, 0], recolor: false }).cut();
    S.with({ weights: null });
  }
  // ---- trunk
  S.with({ grp: 'trunk', bone: 'hips', mat: 'trousers', k: 0.55, weights: null });
  S.ellipsoid(3.25 * (0.85 + 0.15 * B), 2.4, 2.7 * (0.85 + 0.15 * B), { at: [0, 0.1, 0] });
  S.ellipsoid(2.9, 2.0, 1.7, { at: [0, -0.5, -1.25] });
  const coat = T.vest ? 'trim' : 'jacket';
  S.with({ bone: 'spine', mat: coat });
  S.ellipsoid(3.3 * B, 3.1, 2.85 * B, { at: [0, 1.25, 0.3 + bz], kc: 0.22 });
  S.ellipsoid(3.2 * (0.8 + 0.2 * B), 2.7, 2.35, { at: [0, 1.0, -0.55] });
  S.with({ bone: 'chest' });
  S.ellipsoid(3.55 * C, 3.35, 2.6 * C, { at: [0, 1.3, 0.1] });
  S.cone([-T.shoulder + 0.5, 3.0, 0], [T.shoulder - 0.5, 3.0, 0], 1.55 * C, 1.55 * C);
  S.ellipsoid(2.7 * C, 1.7, 1.3, { at: [0, 1.9, 1.55], k: 0.5 });
  S.with({ mat: 'jacket' });
  // stand collar, open at the throat
  S.torus(1.52, 0.42, { at: [0, 3.95, 0.12], rot: [0.14, 0, 0], k: 0.14 });
  S.box(0.34, 0.6, 0.6, 0.1, { at: [0, 4.15, 1.6], recolor: false, k: 0.1 }).cut();
  if (T.vest) {   // white shirt showing in the V of the waistcoat
    S.ellipsoid(1.3, 1.9, 0.6, { at: [0, 2.5, 2.3 * C], k: 0.3, kc: 0.3 });
  }
  if (T.scarf) {
    S.with({ mat: 'trim', k: 0.16, kc: 0.05 });
    S.torus(1.6, 0.52, { at: [0, 3.55, 0.2], rot: [0.2, 0, 0] });
    S.sphere(0.6, { at: [0, 3.0, 1.85] });
    S.cone([0, 2.9, 1.9], [0.35, 1.6, 2.35 * C], 0.5, 0.16); S.cone([0, 2.9, 1.9], [-0.5, 1.9, 2.3 * C], 0.42, 0.14);
    S.with({ mat: 'jacket' });
  }
  if (T.bow) { S.with({ mat: 'trim', k: 0.1, kc: 0.12 }); S.sphere(0.4, { at: [0, 3.35, 2.15] }); for (const s of [1, -1]) S.cone([s * 0.2, 3.35, 2.15], [s * 1.3, 3.35, 2.0], 0.3, 0.64); S.with({ mat: 'jacket' }); }
  if (T.apron === 'bib') {
    S.with({ mat: 'apron', k: 0.16, kc: 0.22 });
    S.ellipsoid(2.5 * C, 2.9, 1.0, { at: [0, 0.5, 2.0 * C], k: 0.3 });
    S.ellipsoid(2.75 * B, 2.4, 1.0, { bone: 'spine', at: [0, 1.6, 2.2 * B + bz], k: 0.3 });
    S.with({ mat: 'jacket' });
  }
  if (T.apron) S.with({ mat: 'apron', k: 0.3, kc: 0.2 }).torus(1, 0.07, { bone: 'spine', at: [0, 0.2, 0.15 + bz * 0.6], s: 3.25 * (0.72 + 0.28 * B) }).with({ mat: 'jacket' });
  S.with({ bone: 'neck', mat: 'skin', k: 0.3, kc: 0.08 }).cone([0, -0.9, 0], [0, 1.9, 0.15], 1.36, 1.24);

  // ---- arms and legs
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const long = T.sleeves === 'long';
    S.with({ grp: 'arm', bone: 'sh' + L, mat: 'jacket', k: 0.5 });
    S.sphere(1.5 * T.arm, { at: [0, -0.15, 0] });
    S.cone([0, 0, 0], [0, -BODY.upper, 0], 1.3 * T.arm, 1.08 * T.arm);
    S.with({ bone: 'el' + L, k: 0.3 });
    if (!long) S.torus(1.08 * T.arm, 0.36, { at: [0, -0.6, 0], k: 0.14 });
    S.with({ mat: long ? 'jacket' : 'skin', kc: 0.08 });
    S.cone([0, 0, 0], [0, -BODY.fore, 0], 1.0 * T.arm, 0.76 * (long ? T.arm * 1.08 : 1));
    if (long) S.with({ mat: 'jacket' }).torus(0.86, 0.26, { at: [0, -BODY.fore + 0.5, 0], k: 0.1 });
    S.with({ grp: 'leg', bone: 'hip' + L, mat: 'trousers', k: 0.5, kc: 0.1 });
    S.cone([0, 0.4, 0], [0, -BODY.thigh, 0], 1.78 * T.leg, 1.3 * T.leg);
    S.with({ bone: 'knee' + L, k: 0.35 });
    S.cone([0, 0, 0], [0, -BODY.shin + 0.5, 0], 1.3 * T.leg, 1.05 * T.leg);
    S.torus(1.04 * T.leg, 0.27, { at: [0, -BODY.shin + 0.75, 0], k: 0.12 });
    S.with({ bone: 'ankle' + L, mat: 'shoe', k: 0.25, kc: 0.06 });
    S.ellipsoid(1.12, 0.86, 1.95, { at: [0, -0.22, 1.1] });
    S.ellipsoid(1.02, 0.82, 1.2, { at: [0, -0.18, -0.55] });
    S.box(1.08, 0.24, 2.7, 0.2, { at: [0, -0.52, 0.5], mat: 'sole', k: 0.08, kc: 0.04 });
  }
  // cloth folds where the fabric bunches: elbows, knees, ankles
  const rig = S.rig, fold = (x, y, z) => noise3(x * 0.35, y * 1.9 + noise3(x, y * 0.5, z) * 0.8, z * 0.35) * 0.09;
  S.detail('leg', (x, y, z) => fold(x, y, z) * (Math.exp(-((y - 6.6) ** 2) / 3) + Math.exp(-((y - 1.6) ** 2) / 1.2) * 1.4), 0.4);
  S.detail('arm', (x, y, z) => fold(x * 1.5, y * 1.2, z * 1.5) * 0.6, 0.3);
  S.detail('trunk', (x, y, z) => fbm3(x * 0.5, y * 0.9, z * 0.5, 2) * 0.05, 0.3);
  // the overlapping front of the jacket: a seam pressed into the cloth, and where the buttons go
  S.finish(); S.extra = { buttons: [] };
  if (T.flap) {
    for (const y of [14.6, 16.0, 17.4, 18.8]) for (const x of [-0.75, 2.1]) { const z = S.surfaceZ(x, y, 1, 6); S.extra.buttons.push([x, y, z, y > 16.5 ? 'chest' : 'spine']); }
  }
  if (T.apron) S.detail('apron', (x, y, z) => Math.sin(x * 2.6 + noise3(x, y * 0.3, z) * 1.5) * 0.045 * Math.max(0, Math.min(1, (10 - y) / 4)), 0.3);
  return S.finish();
}

// ------------------------------------------------------------------------------------------------ HEAD
export const HEAD_MATS = [
  { name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.55, skin: 1 },
  { name: 'lip', color: [0.78, 0.45, 0.42], rough: 0.4, skin: 1 },
  { name: 'socket', color: [0.7, 0.5, 0.42], rough: 0.6, skin: 1 },
  { name: 'hair', color: [0.16, 0.1, 0.07], rough: 0.45, skin: 0, fur: 1 },
  { name: 'mouth', color: [0.22, 0.05, 0.06], rough: 0.5, skin: 0.3 },
  { name: 'tooth', color: [0.97, 0.95, 0.88], rough: 0.2, skin: 0 },
  { name: 'tongue', color: [0.82, 0.38, 0.4], rough: 0.4, skin: 0.6 },
  { name: 'hat', color: [0.97, 0.96, 0.93], rough: 0.85, skin: 0 },
  { name: 'stubble', color: [0.7, 0.58, 0.5], rough: 0.65, skin: 1 },
  { name: 'blush', color: [0.9, 0.6, 0.52], rough: 0.5, skin: 1 },
];
export const FACES = {
  chef: { w: 1.08, jaw: 1.18, chin: 1.25, cheek: 1.3, nose: 1.4, brow: 1.5, fold: 1.3, jowl: 1.3, ear: 1.1, hair: 'side', mustache: 'handlebar', hat: 'toque', tall: 1.3 },
  cookA: { w: 0.98, jaw: 0.95, chin: 0.95, cheek: 0.9, nose: 0.95, brow: 0.9, fold: 0.5, jowl: 0, ear: 1.0, hair: 'side', mustache: null, hat: 'cap' },
  cookB: { w: 1.06, jaw: 1.15, chin: 1.05, cheek: 1.2, nose: 1.15, brow: 1.2, fold: 0.9, jowl: 0.8, ear: 1.05, hair: 'none', mustache: null, hat: 'bandana', stubble: true },
  cookC: { w: 0.94, jaw: 0.88, chin: 0.85, cheek: 0.95, nose: 0.85, brow: 0.75, fold: 0.3, jowl: 0, ear: 0.95, hair: 'side', mustache: null, hat: 'cap' },
  waiter: { w: 0.96, jaw: 0.92, chin: 1.1, cheek: 0.85, nose: 1.1, brow: 1.0, fold: 0.8, jowl: 0, ear: 1.0, hair: 'slick', mustache: 'pencil', hat: null },
  handA: { w: 1.12, jaw: 1.25, chin: 1.15, cheek: 1.15, nose: 1.3, brow: 1.4, fold: 1.1, jowl: 1.0, ear: 1.15, hair: 'none', mustache: null, hat: 'bandana', stubble: true },
  handB: { w: 0.92, jaw: 0.86, chin: 1.0, cheek: 0.8, nose: 1.05, brow: 1.0, fold: 0.7, jowl: 0, ear: 1.1, hair: 'side', mustache: 'chevron', hat: 'cap' },
};
export function headRig() {
  return new Rig([{ name: 'head', pos: [0, 0, 0] }, { name: 'jaw', parent: 'head', pos: [0, 0.75, 0.45] }, { name: 'browL', parent: 'head', pos: [1.0, 3.42, 2.2] }, { name: 'browR', parent: 'head', pos: [-1.0, 3.42, 2.2] }]);
}
export function sculptHead(F) {
  const S = new Sculpt(headRig(), HEAD_MATS), W = F.w, n = F.nose;
  if (F.hat === 'bandana') bandana(S, W);
  S.with({ grp: 'face', bone: 'head', mat: 'skin', k: 0.45, kc: 0.1 });
  S.ellipsoid(2.45 * W, 2.6, 2.6, { at: [0, 2.7, 0.15] });                          // cranium
  S.ellipsoid(2.2 * W * F.jaw, 1.9, 2.0, { at: [0, 1.45, 0.72] });                  // the mask of the face
  S.cone([0, 1.0, 0], [0, -1.0, -0.1], 1.3, 1.2);                                    // top of the neck
  for (const s of [1, -1]) {
    S.ellipsoid(1.05 * F.cheek, 0.95, 0.95, { at: [s * 1.38 * W, 1.45, 1.72], k: 0.4, mat: 'blush', kc: 0.5 });
    // ear with a hollow
    S.ellipsoid(0.4, 0.82 * F.ear, 0.56 * F.ear, { at: [s * 2.46 * W, 2.45, 0.02], rot: [0, s * -0.35, 0], k: 0.16, mat: 'blush', kc: 0.25 });
    S.ellipsoid(0.22, 0.5 * F.ear, 0.34 * F.ear, { at: [s * 2.74 * W, 2.47, 0.14], k: 0.08, mat: 'socket', kc: 0.06 }).cut();
  }
  // lower jaw: chin, lip (rest pose = lips a little parted)
  S.with({ bone: 'jaw', k: 0.4, mat: 'skin', kw: 0.8 });
  S.ellipsoid(1.5 * F.jaw * W, 0.95, 1.42 * F.chin, { at: [0, -0.55, 1.15] });
  if (F.jowl) S.ellipsoid(1.95 * W, 0.95 * F.jowl, 1.7, { at: [0, -1.0, 0.55], k: 0.5 });
  S.cone([-0.7, 0.06, 2.3], [0.7, 0.06, 2.3], 0.3, 0.3, { mat: 'lip', k: 0.14, kc: 0.1 });
  // upper lip
  S.with({ bone: 'head', k: 0.18 });
  S.cone([-0.78, 1.3, 2.74], [0.78, 1.3, 2.74], 0.3, 0.3, { mat: 'lip', kc: 0.1 });
  S.ellipsoid(1.1, 0.16, 1.0, { at: [0, 1.03, 2.5], mat: 'mouth', k: 0.07, kc: 0.05 }).cut();
  S.box(0.74, 0.18, 0.16, 0.07, { at: [0, 1.22, 2.6], mat: 'tooth', k: 0.03, kc: 0.02 });
  S.box(0.66, 0.15, 0.15, 0.06, { bone: 'jaw', at: [0, 0.1, 2.1], mat: 'tooth', k: 0.03, kc: 0.02 });
  S.ellipsoid(0.62, 0.2, 0.8, { bone: 'jaw', at: [0, -0.02, 1.25], mat: 'tongue', k: 0.06, kc: 0.05 });
  // nose
  S.with({ bone: 'head', mat: 'skin', k: 0.22 });
  S.cone([0, 3.05, 2.45], [0, 2.2, 3.05 + 0.2 * n], 0.38, 0.5 * n);
  S.sphere(0.68 * n, { at: [0, 2.02, 3.12 + 0.25 * n], mat: 'blush', kc: 0.5 });
  for (const s of [1, -1]) {
    S.sphere(0.43 * n, { at: [s * 0.52 * n, 1.88, 2.9 + 0.1 * n], k: 0.16 });
    S.sphere(0.17 * n, { at: [s * 0.3 * n, 1.66, 3.02 + 0.2 * n], mat: 'mouth', k: 0.07, kc: 0.05 }).cut();
    if (F.fold) S.cone([s * 0.72 * n, 1.95, 2.82], [s * 1.28, 1.02, 2.3], 0.085 * F.fold, 0.06 * F.fold, { k: 0.14, recolor: false }).cut();   // the line from nose to mouth
  }
  // brows: bony ridge + hair, each on its own bone so they can frown
  for (const [bn, s] of [['browL', 1], ['browR', -1]]) {
    S.with({ bone: bn, mat: 'skin', k: 0.3, kw: 0.7 });
    S.cone([s * -0.75, -0.12, -0.05], [s * 0.6, -0.14, -0.1], 0.44, 0.38);
    S.with({ mat: 'hair', k: 0.08, kc: 0.05 });
    S.cone([s * -0.72, 0.1, 0.34], [s * 0.0, 0.2, 0.36], 0.2 * F.brow, 0.19 * F.brow); S.cone([s * 0.0, 0.2, 0.36], [s * 0.72, 0.02, 0.08], 0.19 * F.brow, 0.1 * F.brow);
  }
  // eye sockets (the eyeballs and lids are added by the game)
  S.with({ bone: 'head' });
  for (const s of [1, -1]) S.sphere(0.6, { at: [s * 1.0, 2.84, 2.36], mat: 'socket', k: 0.14, kc: 0.2 }).cut();

  // ---- hair
  S.with({ grp: 'hair', bone: 'head', mat: 'hair', k: 0.2, kc: 0.08 });
  if (F.hair === 'side') { S.ellipsoid(2.6 * W, 1.75, 2.6, { at: [0, 2.3, -0.55] }); for (const s of [1, -1]) S.ellipsoid(0.5, 0.95, 0.75, { at: [s * 2.3 * W, 2.55, 0.85], k: 0.15 }); }
  else if (F.hair === 'slick') {
    S.ellipsoid(2.56 * W, 2.45, 2.66, { at: [0, 3.05, -0.25] });
    S.ellipsoid(1.6, 0.6, 1.0, { at: [0.3, 4.95, 1.2], rot: [0.3, 0, 0.1], k: 0.3 });           // the quiff
    for (const s of [1, -1]) S.ellipsoid(0.42, 0.85, 0.6, { at: [s * 2.36 * W, 2.3, 0.95], k: 0.14 });
  }
  if (F.mustache === 'handlebar') {
    for (const s of [1, -1]) S.chain([[s * 0.15, 1.62, 3.02, 0.44], [s * 0.95, 1.46, 2.9, 0.42], [s * 1.75, 1.5, 2.55, 0.33], [s * 2.3, 1.9, 2.3, 0.23], [s * 2.5, 2.4, 2.2, 0.15]], { k: 0.1 });
  } else if (F.mustache === 'chevron') {
    for (const s of [1, -1]) S.chain([[s * 0.1, 1.64, 3.0, 0.42], [s * 0.75, 1.42, 2.82, 0.36], [s * 1.3, 1.16, 2.5, 0.24]], { k: 0.1 });
  } else if (F.mustache === 'pencil') {
    for (const s of [1, -1]) S.chain([[s * 0.12, 1.62, 2.98, 0.2], [s * 0.7, 1.52, 2.86, 0.18], [s * 1.2, 1.5, 2.6, 0.1]], { k: 0.06 });
  }
  S.detail('hair', (x, y, z) => Math.sin(Math.atan2(z + 0.3, x) * 26 + y * 1.5 + noise3(x, y, z) * 2) * 0.035, 0.2);

  // ---- hats
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.22, kc: 0.06 });
  if (F.hat === 'toque') {
    S.cyl(1.0, 2.52 * W, 0.25, { at: [0, 4.75, 0.05] });
    S.ellipsoid(3.1 * W, 2.3 * F.tall, 3.1, { at: [0, 5.5 + 2.0 * F.tall, 0.05], k: 0.3 });
    S.detail('hat', (x, y, z) => (y > 5.4 ? Math.cos(Math.atan2(z, x) * 16) * 0.09 * Math.min(1, (y - 5.4) / 1.5) : 0), 0.4);
  } else if (F.hat === 'cap') {
    S.cyl(0.85, 2.54 * W, 0.3, { at: [0, 4.6, 0.05] });
    S.ellipsoid(2.52 * W, 0.75, 2.52, { at: [0, 5.3, 0.05], k: 0.3 });
  }
  return S.finish();
}
function bandana(S, W) {
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.22, kc: 0.06 });
  S.ellipsoid(2.58 * W, 2.3, 2.74, { at: [0, 3.5, -0.08] });
  S.box(4, 2.3, 4, 0.2, { at: [0, 1.0, 0.4], recolor: false, k: 0.15 }).cut();              // lifted clear of the face
  S.ellipsoid(2.52 * W, 0.5, 2.64, { at: [0, 3.5, 0.05], k: 0.12 });                         // rolled edge
  S.sphere(0.55, { at: [0, 3.0, -2.75], k: 0.2 });
  S.cone([0, 3.0, -2.75], [0.9, 1.9, -3.3], 0.4, 0.14, { k: 0.12 }); S.cone([0, 3.0, -2.75], [-0.7, 1.7, -3.2], 0.36, 0.12, { k: 0.12 });
  S.detail('hat', (x, y, z) => noise3(x * 0.9, y * 2.2, z * 0.9) * 0.06, 0.3);
}
/** five o'clock shadow, painted on after meshing */
export function finishHead(F) {
  return (mesh, S) => {
    if (!F.stubble) return;
    const M = S.matIndex, P = mesh.position;
    for (let v = 0; v < mesh.nv; v++) {
      if (mesh.mat[v * 4] !== M.skin && mesh.mat[v * 4] !== M.blush) continue;
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      let t = Math.max(0, Math.min(1, (1.75 - y) / 0.7)) * Math.max(0, Math.min(1, (z + 0.4) / 1.2)) * (0.7 + 0.3 * noise3(x * 6, y * 6, z * 6));
      if (y > 0.75 && y < 1.5 && Math.abs(x) < 1.0 && z > 2.2) t *= 0.5;
      if (t > 0.03) { mesh.mat[v * 4 + 1] = M.stubble; mesh.mat[v * 4 + 2] = Math.round(Math.min(1, t) * 235); }
    }
  };
}
