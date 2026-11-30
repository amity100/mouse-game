// The people of the restaurant. Three kinds of sculpt that snap together on one skeleton:
//   head  (one per character: its own face, hair, hat)       - bones: head, jaw, browL, browR
//   body  (a few builds: chef, slim cook, stout cook, waiter) - the full body skeleton
//   hand  (one left hand, mirrored for the right)             - bones: hand, fingers, thumb
// Units: 1 = 7 cm; a person stands about 27 tall.
import { Rig, Sculpt, fbm3, noise3 } from '../sdf.mjs';
import { sheetMesh, joinMeshes } from '../sheet.mjs';
import { smoothField } from '../mesher.mjs';

// ------------------------------------------------------------------------------------------------ HAND
// Proportions from drawing practice: the palm is as long as the middle finger; index and ring are nearly equal; the little
// finger reaches the last joint of the ring finger; the thumb's tip reaches the middle of the index's first bone.
export const HAND_MATS = [{ name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.55, skin: 1 }, { name: 'nail', color: [0.96, 0.82, 0.76], rough: 0.3, skin: 0.6 }];
const DN = { side: [-1, 0, 0] };            // lofts that run down a limb: f = front (palm side for a hand)
export function handRig() {
  return new Rig([
    { name: 'hand', pos: [0, 0, 0] },
    { name: 'f1', parent: 'hand', pos: [0, -2.05, 0.02], rot: [-0.18, 0, 0] }, { name: 'f2', parent: 'f1', pos: [0, -0.82, 0], rot: [-0.25, 0, 0] },
    { name: 'thumb', parent: 'hand', pos: [-0.78, -0.6, 0.28], rot: [-0.3, 0, -0.55] }, { name: 'thumb2', parent: 'thumb', pos: [0, -0.95, 0], rot: [-0.25, 0, 0] },
  ]);
}
export function sculptHand() {
  const S = new Sculpt(handRig(), HAND_MATS);
  S.with({ bone: 'hand', mat: 'skin', k: 0.16 });
  // wrist -> palm: flat, wider at the knuckles (f = palm side)
  S.loft([
    { at: [0, 0.7, 0], w: 0.74, f: 0.56, b: 0.56 },
    { at: [0, -0.15, 0], w: 0.76, f: 0.5, b: 0.5, n: 2.3 },
    { at: [0, -0.9, 0.02], w: 0.98, f: 0.48, b: 0.4, n: 2.6 },
    { at: [0, -1.75, 0.02], w: 1.08, f: 0.4, b: 0.36, n: 2.8 },
    { at: [0, -2.1, 0.02], w: 1.0, f: 0.3, b: 0.3, n: 2.6 },
  ], { ...DN, cap0: 0.4, cap1: 0.14 });
  S.ellipsoid(0.46, 0.7, 0.32, { at: [-0.5, -0.95, 0.3], k: 0.2 });          // ball of the thumb
  S.ellipsoid(0.36, 0.62, 0.24, { at: [0.56, -1.2, 0.26], k: 0.2 });         // heel of the hand on the little-finger side
  // fingers: [x, length, radius]; two bones bend them (f1 at the knuckles, f2 at the middle joints)
  const F = [[-0.78, 1.72, 0.235], [-0.26, 1.9, 0.245], [0.27, 1.76, 0.232], [0.77, 1.36, 0.205]];
  for (const [x, len, r] of F) {
    const y0 = -2.05 + Math.abs(x) * -0.02 + (x > 0.6 ? 0.2 : x < -0.6 ? 0.06 : 0), m = len * 0.44;
    S.sphere(r * 1.12, { bone: 'hand', at: [x, y0 + 0.05, -0.1], k: 0.12 });                           // knuckle
    S.loft([
      { in: 'hand', at: [x, y0 + 0.1, 0.02], w: r * 1.06, f: r * 0.98, wt: 'hand' },
      { in: 'hand', at: [x * 1.04, y0 - m * 0.5, 0.02], w: r, f: r * 0.95, wt: 'f1' },
      { in: 'hand', at: [x * 1.08, y0 - m, 0.05], w: r * 1.0, f: r * 0.96, wt: { f1: 0.5, f2: 0.5 } },   // middle joint
      { in: 'hand', at: [x * 1.1, y0 - m - (len - m) * 0.5, 0.12], w: r * 0.9, f: r * 0.86, wt: 'f2' },
      { in: 'hand', at: [x * 1.11, y0 - len + r * 0.5, 0.22], w: r * 0.8, f: r * 0.72, wt: 'f2' },
    ], { ...DN, k: 0.06, cap0: 0.1, cap1: r * 0.75 });
    S.ellipsoid(r * 0.6, r * 0.8, r * 0.26, { bone: 'hand', at: [x * 1.11, y0 - len + r * 1.15, 0.2 - r * 0.6], mat: 'nail', k: 0.03, kc: 0.025, weights: { f2: 1 } });
  }
  // thumb: two bones
  S.loft([
    { in: 'hand', at: [-0.6, -0.5, 0.26], w: 0.36, f: 0.34, wt: 'hand' },
    { in: 'thumb', at: [0, -0.35, 0], w: 0.33, f: 0.31, wt: 'thumb' },
    { in: 'thumb', at: [0, -0.95, 0.0], w: 0.3, f: 0.29, wt: { thumb: 0.5, thumb2: 0.5 } },
    { in: 'thumb2', at: [0, -0.5, 0.02], w: 0.28, f: 0.26, wt: 'thumb2' },
    { in: 'thumb2', at: [0, -0.92, 0.06], w: 0.22, f: 0.19, wt: 'thumb2' },
  ], { ...DN, k: 0.1, cap0: 0.2, cap1: 0.2 });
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
// belly: how far the stomach comes forward; girth: overall width; chest, shoulder (half width), arm, leg: thickness
export const BODY_TYPES = {
  chef: { belly: 1.75, girth: 1.22, chest: 1.12, shoulder: 3.75, arm: 1.14, leg: 1.14, apron: 'waist', scarf: true, flap: true, sleeves: 'rolled' },
  cookSlim: { belly: 0.95, girth: 0.95, chest: 0.98, shoulder: 3.4, arm: 0.94, leg: 0.95, apron: 'bib', scarf: false, flap: true, sleeves: 'rolled' },
  cookStout: { belly: 1.3, girth: 1.12, chest: 1.08, shoulder: 3.6, arm: 1.08, leg: 1.08, apron: 'bib', scarf: false, flap: false, sleeves: 'rolled' },
  waiter: { belly: 1.0, girth: 0.97, chest: 1.0, shoulder: 3.4, arm: 0.94, leg: 0.95, apron: 'long', scarf: false, flap: false, sleeves: 'long', bow: true, vest: true },
};
export const BODY = { hip: 11.8, spine: 1.5, chest: 3.7, neck: 3.95, upper: 4.8, fore: 4.5, thigh: 5.4, shin: 5.2 };
export function bodyRig(T) {
  const b = [
    { name: 'hips', pos: [0, BODY.hip, 0] }, { name: 'spine', parent: 'hips', pos: [0, BODY.spine, 0] }, { name: 'chest', parent: 'spine', pos: [0, BODY.chest, 0] },
    { name: 'neck', parent: 'chest', pos: [0, BODY.neck, 0.2] }, { name: 'head', parent: 'neck', pos: [0, 1.55, 0.2] },
    { name: 'belly', parent: 'spine', pos: [0, 0.6, 2.0] },                               // wobbles on a spring
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    // collar bone: lifts the whole shoulder when the arm goes up. "H" bones turn half as far as their joint (volume keepers).
    b.push({ name: 'clav' + S, parent: 'chest', pos: [s * 1.0, 3.2, 0.1] });
    b.push({ name: 'shH' + S, parent: 'clav' + S, pos: [s * (T.shoulder - 1.0), -0.1, -0.1], rot: [0, 0, s * 0.75] });
    b.push({ name: 'sh' + S, parent: 'clav' + S, pos: [s * (T.shoulder - 1.0), -0.1, -0.1], rot: [0, 0, s * 0.75] });
    b.push({ name: 'elH' + S, parent: 'sh' + S, pos: [0, -BODY.upper, 0], rot: [-0.25, 0, 0] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -BODY.upper, 0], rot: [-0.25, 0, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -BODY.fore, 0] });
    b.push({ name: 'hipH' + S, parent: 'hips', pos: [s * 1.75, -0.5, 0] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 1.75, -0.5, 0] });
    b.push({ name: 'kneeH' + S, parent: 'hip' + S, pos: [0, -BODY.thigh, 0] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -BODY.thigh, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -BODY.shin, 0] });
    b.push({ name: 'apron' + S, parent: 'hips', pos: [s * 1.6, 0.6, 1.2] });           // each half of the apron swings with its leg
  }
  return new Rig(b);
}
// the trunk as a sculptor blocks it in: cross-sections from the seat up to the base of the neck (w = half width, f = front, b = back)
function trunkKeys(T, grow = 0) {
  const B = T.belly, G = T.girth, C = T.chest, sag = Math.max(0, B - 1);
  return [
    { in: 'hips', at: [0, -1.5, 0.0], w: 2.5 * G, f: 1.9 + 0.5 * sag, b: 2.2 },
    { in: 'hips', at: [0, -0.2, 0.05], w: 3.2 * G, f: 2.45 + 1.5 * sag, b: 2.8, wt: 'hips' },
    { in: 'spine', at: [0, 0.0, 0.1 + 0.25 * sag], w: 3.22 * G, f: 2.55 * B + 0.55 * sag, b: 2.6, wt: { spine: 0.6, hips: 0.4 } },      // the belly at its fullest
    { in: 'spine', at: [0, 1.9, 0.1 + 0.1 * sag], w: 3.05 * G, f: 2.5 * (0.45 + 0.55 * B), b: 2.4, wt: 'spine' },
    { in: 'chest', at: [0, 0.6, 0.05], w: 3.3 * C, f: 2.55 * C, b: 2.35, n: 2.2, wt: 'chest' },                                       // ribs
    { in: 'chest', at: [0, 2.2, 0.0], w: 3.45 * C, f: 2.3 * C, b: 2.3, n: 2.3, wt: 'chest' },                                         // across the chest
    { in: 'chest', at: [0, 3.35, 0.0], w: 2.75 * C, f: 1.75, b: 1.95, wt: 'chest' },                                                 // the slope up to the neck
    { in: 'neck', at: [0, 0.1, 0.0], w: 1.5, f: 1.35, b: 1.45, wt: 'neck' },
  ].map((k) => ({ ...k, w: k.w + grow, f: k.f + grow, b: k.b + grow }));
}
export function sculptBody(T) {
  const S = new Sculpt(bodyRig(T), BODY_MATS), B = T.belly, C = T.chest, A = T.arm, Lg = T.leg, sag = Math.max(0, B - 1);
  const coat = T.vest ? 'trim' : 'jacket';
  // ---- trunk: trousers below, the jacket over them with a real hem
  S.with({ grp: 'trunk', bone: 'hips', mat: 'trousers', k: 0.35, kc: 0.08 });
  const keys = trunkKeys(T);
  S.loft(keys.slice(0, 4), { cap0: 1.3, cap1: 0.5 });
  S.with({ mat: coat, k: 0.3 });
  S.loft([{ ...keys[1], at: [0, -0.9, 0.05], w: keys[1].w + 0.2, f: keys[1].f + 0.2, b: keys[1].b + 0.2 }, ...trunkKeys(T, 0.16).slice(2)], { cap0: 0.0, cap1: 0.7 });
  if (sag > 0.15) S.ellipsoid(2.6 * T.girth, 2.2, 1.6 + 1.6 * sag, { bone: 'spine', at: [0, 0.2, 1.4 + 0.9 * sag], k: 0.6, weights: { spine: 0.45, belly: 0.55 } });     // the paunch itself, on its own bone
  // shoulders: the mass that carries the arms (on the collar bones)
  for (const s of [1, -1]) S.ellipsoid(1.45 * A, 1.05, 1.4 * A, { bone: 'chest', at: [s * (T.shoulder - 0.5), 2.5, -0.05], k: 0.9, weights: { [s > 0 ? 'clavL' : 'clavR']: 0.7, chest: 0.3 } });
  S.with({ mat: 'jacket', bone: 'chest' });
  if (T.vest) S.ellipsoid(1.25, 2.0, 0.5, { at: [0, 2.3, 2.3 * C], k: 0.3, kc: 0.2 });           // white shirt in the V of the waistcoat
  // stand collar, open at the throat
  S.loft([{ in: 'neck', at: [0, -0.6, 0], w: 2.08, f: 1.95, b: 2.0, wt: { chest: 0.75, neck: 0.25 } }, { in: 'neck', at: [0, 0.45, 0.03], w: 2.02, f: 1.9, b: 1.95, wt: { chest: 0.6, neck: 0.4 } }], { shell: 0.5, arc: [Math.PI, 2.72], cap0: 0, cap1: 0, k: 0.12, edge: 0.2 });      // (stands clear of the neck: the two never touch)
  if (T.scarf) {     // the chef's neckerchief: a rolled band and a knot with two ends
    S.with({ mat: 'trim', k: 0.14, kc: 0.05 });
    S.torus(1.9, 0.5, { at: [0, 3.42, 0.2], rot: [0.2, 0, 0] });
    S.ellipsoid(0.62, 0.52, 0.5, { at: [0, 2.95, 1.9] });
    S.loft([{ at: [0, 2.9, 1.95], w: 0.42, f: 0.3 }, { at: [0.3, 2.1, 2.3 * C + 0.1], w: 0.55, f: 0.2 }, { at: [0.45, 1.3, 2.42 * C + 0.12], w: 0.3, f: 0.14 }], { ...DN, k: 0.1 });
    S.loft([{ at: [0, 2.9, 1.95], w: 0.4, f: 0.3 }, { at: [-0.45, 2.3, 2.3 * C + 0.08], w: 0.5, f: 0.2 }, { at: [-0.75, 1.65, 2.4 * C + 0.1], w: 0.28, f: 0.14 }], { ...DN, k: 0.1 });
    S.with({ mat: 'jacket' });
  }
  if (T.bow) { S.with({ mat: 'trim', k: 0.1, kc: 0.06 }); S.sphere(0.36, { at: [0, 3.35, 2.05] }); for (const s of [1, -1]) S.loft([{ at: [s * 0.2, 3.35, 2.05], w: 0.22, f: 0.26 }, { at: [s * 1.25, 3.35, 1.95], w: 0.3, f: 0.6 }], { side: [0, 0, 1], k: 0.08 }); S.with({ mat: 'jacket' }); }
  S.with({ bone: 'neck', mat: 'skin', k: 0.25, kc: 0.08 }).loft([{ at: [0, -0.9, 0], w: 1.2, f: 1.14, b: 1.16 }, { at: [0, -0.25, 0.02], w: 1.0, f: 0.95, b: 0.98 }], { cap0: 0.4, cap1: 0.3 });      // only the root of the neck, inside the collar: the neck itself belongs to the head sculpt

  // ---- arms and legs
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const b = (n) => n + L, long = T.sleeves === 'long';
    // sleeve: shoulder cap -> biceps -> elbow (rolled up there for cooks), then the forearm
    S.with({ grp: 'arm', bone: b('sh'), mat: 'jacket', k: 0.4, kc: 0.08 });
    const sleeve = [
      { in: b('sh'), at: [0, 0.15, 0], w: 1.3 * A, f: 1.4 * A, wt: { [b('clav')]: 0.55, [b('shH')]: 0.45 } },
      { in: b('sh'), at: [0, -0.7, 0], w: 1.4 * A, f: 1.45 * A, wt: b('shH') },
      { in: b('sh'), at: [0, -2.5, 0.05], w: 1.27 * A, f: 1.3 * A, wt: b('sh') },
      { in: b('sh'), at: [0, -4.1, 0.0], w: 1.14 * A, f: 1.16 * A, wt: { [b('sh')]: 0.5, [b('elH')]: 0.5 } },
    ];
    if (long) {
      S.loft([...sleeve, { in: b('el'), at: [0, -0.5, 0], w: 1.08 * A, f: 1.1 * A, wt: b('elH') }, { in: b('el'), at: [0, -2.3, 0.05], w: 1.0 * A, f: 0.98 * A, wt: b('el') }, { in: b('el'), at: [0, -4.15, 0], w: 0.84, f: 0.8, wt: b('el') }], { ...DN, cap0: 0.75, cap1: 0 });
      S.loft([{ in: b('el'), at: [0, -3.75, 0], w: 0.9, f: 0.86 }, { in: b('el'), at: [0, -4.3, 0], w: 0.9, f: 0.86 }], { ...DN, bone: b('el'), k: 0.08, cap0: 0.1, cap1: 0.1 });          // cuff
      S.with({ bone: b('el'), mat: 'skin', k: 0.12, kc: 0.05 }).loft([{ at: [0, -3.6, 0], w: 0.66, f: 0.56 }, { at: [0, -4.6, 0], w: 0.68, f: 0.54 }], { ...DN, cap0: 0.2, cap1: 0.3 });
    } else {
      S.loft([...sleeve, { in: b('el'), at: [0, -0.35, 0], w: 1.14 * A, f: 1.16 * A, wt: b('elH') }, { in: b('el'), at: [0, -1.0, 0], w: 1.12 * A, f: 1.12 * A, wt: b('el') }], { ...DN, cap0: 0.75, cap1: 0 });
      S.torus(1.1 * A, 0.34, { bone: b('el'), at: [0, -0.95, 0], k: 0.12 });                                                                // the rolled cuff
      S.with({ bone: b('el'), mat: 'skin', k: 0.2, kc: 0.06 });
      S.loft([{ at: [0, -0.3, 0], w: 0.98 * A, f: 0.98 * A, wt: b('elH') }, { at: [0, -1.6, 0.06], w: 1.0 * A, f: 0.96 * A }, { at: [0, -3.2, 0.03], w: 0.8 * A, f: 0.72 * A }, { at: [0, -4.5, 0], w: 0.68, f: 0.54 }], { ...DN, cap0: 0.3, cap1: 0.3 });
    }
    // trouser leg
    S.with({ grp: 'leg', bone: b('hip'), mat: 'trousers', k: 0.42, kc: 0.08 });
    S.loft([
      { in: b('hip'), at: [0, 1.0, 0], w: 1.72 * Lg, f: 1.75 * Lg, b: 1.9 * Lg, wt: { hips: 0.55, [b('hipH')]: 0.45 } },
      { in: b('hip'), at: [0, -1.2, 0], w: 1.7 * Lg, f: 1.66 * Lg, b: 1.8 * Lg, wt: b('hipH') },
      { in: b('hip'), at: [0, -3.5, 0.05], w: 1.45 * Lg, f: 1.45 * Lg, b: 1.5 * Lg, wt: b('hip') },
      { in: b('knee'), at: [0, 0.0, 0.12], w: 1.3 * Lg, f: 1.34 * Lg, b: 1.24 * Lg, wt: b('kneeH') },
      { in: b('knee'), at: [0, -2.3, -0.05], w: 1.2 * Lg, f: 1.1 * Lg, b: 1.3 * Lg, wt: b('knee') },
      { in: b('knee'), at: [0, -4.55, 0.0], w: 1.08 * Lg, f: 1.12 * Lg, b: 1.1 * Lg, wt: b('knee') },
    ], { ...DN, cap0: 1.0, cap1: 0 });
    // kitchen clog: heel -> toe (f = up), with a separate sole
    S.with({ bone: b('ankle'), mat: 'shoe', k: 0.2, kc: 0.05 });
    S.loft([
      { at: [0, 0.05, -1.05], w: 0.9, f: 0.85, b: 0.5 },
      { at: [0, 0.0, 0.2], w: 1.06, f: 0.95, b: 0.5, nb: 3 },
      { at: [0, -0.12, 1.7], w: 1.16, f: 0.72, b: 0.42, nb: 3 },
      { at: [0, -0.2, 2.65], w: 0.95, f: 0.5, b: 0.34, nb: 3 },
    ], { ...DN, cap0: 0.5, cap1: 0.55 });
    S.box(1.1, 0.2, 2.15, 0.16, { at: [0, -0.5, 0.75], mat: 'sole', k: 0.07, kc: 0.04 });
  }
  // cloth folds where the fabric bunches: elbows, knees, ankles
  const fold = (x, y, z) => noise3(x * 0.35, y * 1.9 + noise3(x, y * 0.5, z) * 0.8, z * 0.35) * 0.09;
  S.detail('leg', (x, y, z) => fold(x, y, z) * (Math.exp(-((y - 6.6) ** 2) / 3) + Math.exp(-((y - 1.6) ** 2) / 1.2) * 1.4), 0.4);
  const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  S.detail('arm', (x, y, z) => {
    const u = (Math.abs(x) - T.shoulder) * 0.68 - (y - 20.1) * 0.73;                 // how far down the arm (bind pose)
    const el = Math.exp(-((u - 4.3) ** 2) / 1.6), pit = Math.exp(-((u - 0.9) ** 2) / 1.2);      // the sleeve bunches inside the elbow and under the arm
    return fold(x * 1.5, y * 1.2, z * 1.5) * 0.5 + Math.sin(u * 5.2 + noise3(x * 0.6, y * 0.6, z * 0.6) * 2.2) * (0.095 * el + 0.06 * pit);
  }, 0.3);
  S.detail('trunk', (x, y, z) => {
    const ax = Math.abs(x), waist = Math.exp(-((y - 13.4) ** 2) / 2.2);
    let d = fbm3(x * 0.5, y * 0.9, z * 0.5, 2) * 0.05;
    d += Math.sin(y * 3.4 + noise3(x * 0.35, y * 0.3, z * 0.35) * 3) * 0.09 * waist * (0.4 + 0.6 * Math.min(1, ax / 2.5));      // the jacket creases where the body bends
    d += Math.sin((y + ax * 0.9) * 2.6 + noise3(x * 0.4, y * 0.4, z) * 2) * 0.07 * Math.exp(-((ax - 2.9) ** 2) / 1.5) * Math.exp(-((y - 17.6) ** 2) / 3);   // drag lines from the armpits
    if (T.flap && z > 0.5 && y > 13.3 && y < 20.2) d -= 0.1 * sst(-2.3, -1.95, x) * sst(3.1, 2.75, x) * sst(13.3, 13.7, y);   // the double-breasted front panel lies on top
    return d;
  }, 0.3);
  S.finish(); S.extra = { buttons: [] };
  // double-breasted front: two rows of buttons, placed exactly on the cloth
  if (T.flap) for (const y of [14.4, 15.8, 17.2, 18.6]) for (const x of [-0.8, 2.0]) { const z = S.surfaceZ(x, y, 1, 8); S.extra.buttons.push([x, y, z, y > 16.4 ? 'chest' : 'spine']); }
  return S.finish();
}
/** the apron is real cloth: a thin sheet hanging on the body, each half following its leg */
export function bodyCloth(T, S) {
  if (!T.apron) return null;
  const long = T.apron === 'long', sag = Math.max(0, T.belly - 1), keys = trunkKeys(T, 0.34), G = T.girth;
  const hang = (y, w, f) => ({ in: 'hips', at: [0, y, 0.1 + 0.3 * sag], w, f, b: 2.6, wt: 'hips' });
  const front = keys[2].f, wide = keys[2].w;
  const skirt = [keys[3], keys[2], hang(-0.6, wide + 0.05, front + 0.05 - 0.2 * sag), hang(-3.2, wide * 0.99, front - 0.5 * sag - 0.1), hang(long ? -9.0 : -5.6, wide * 0.97, front - 0.75 * sag - 0.25)];
  const list = [];
  const lower = S.loftShape(skirt, { ...DN });
  const swing = (u, v) => { const k = Math.max(0, (u - 0.32) / 0.68) ** 1.2 * 0.85; const m = Math.max(-1, Math.min(1, v * 3)); return { apronR: k * (0.5 + 0.5 * m), apronL: k * (0.5 - 0.5 * m) }; };      // (v > 0 is his right side)
  const folds = (u, v) => 0.05 + Math.max(0, u - 0.3) * (0.14 * Math.sin(v * 9.5 + 0.6) + 0.07 * Math.sin(v * 23 + 2)) + 0.03 * Math.sin(u * 7 + v * 3);
  list.push(sheetMesh(S, lower, { arc: [0, long ? 1.95 : 1.7], from: T.apron === 'bib' ? 0 : 0.55, nu: 30, nt: 34, mat: 'apron', fold: folds, extraWeights: swing, ao: (u) => 0.78 + 0.2 * u }));
  if (T.apron === 'bib') {
    const bib = S.loftShape([keys[5], keys[4], keys[3]], { ...DN });
    list.push(sheetMesh(S, bib, { arc: [0, 0.78], from: 0.25, nu: 12, nt: 14, mat: 'apron', fold: (u, v) => 0.05 + 0.02 * Math.sin(v * 6 + u * 4), ao: () => 0.92 }));
  }
  return joinMeshes(list);
}

// ------------------------------------------------------------------------------------------------ HEAD
// Layout follows the classic rules: eyes about half way up the head and one eye-width apart, the bottom of the nose half way
// from the eyes to the chin, the mouth a third of the way from nose to chin, the ears between brow and nose - then each
// face is pushed away from that average (big nose, heavy jaw, ...) to make a character.
export const HEAD_MATS = [
  { name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.55, skin: 1 },
  { name: 'lip', color: [0.78, 0.45, 0.42], rough: 0.4, skin: 1, soft: true },
  { name: 'socket', color: [0.7, 0.5, 0.42], rough: 0.6, skin: 1, soft: true },
  { name: 'hair', color: [0.16, 0.1, 0.07], rough: 0.45, skin: 0, fur: 1 },
  { name: 'mouth', color: [0.22, 0.05, 0.06], rough: 0.5, skin: 0.3 },
  { name: 'tooth', color: [0.97, 0.95, 0.88], rough: 0.2, skin: 0 },
  { name: 'tongue', color: [0.82, 0.38, 0.4], rough: 0.4, skin: 0.6 },
  { name: 'hat', color: [0.97, 0.96, 0.93], rough: 0.85, skin: 0 },
  { name: 'stubble', color: [0.7, 0.58, 0.5], rough: 0.65, skin: 1, soft: true },
  { name: 'blush', color: [0.9, 0.6, 0.52], rough: 0.5, skin: 1, soft: true },
  { name: 'lash', color: [0.2, 0.13, 0.11], rough: 0.5, skin: 0.5 },
  { name: 'pale', color: [0.97, 0.8, 0.69], rough: 0.5, skin: 1, soft: true },
];
export const FACES = {
  chef: { w: 1.08, jaw: 1.18, chin: 1.2, cheek: 1.3, nose: 1.3, brow: 1.35, fold: 1.3, jowl: 1.3, ear: 1.1, hair: 'side', mustache: 'handlebar', hat: 'toque', tall: 1.3 },
  cookA: { w: 0.98, jaw: 0.95, chin: 0.95, cheek: 0.9, nose: 0.95, brow: 0.9, fold: 0.5, jowl: 0, ear: 1.0, hair: 'side', mustache: null, hat: 'cap' },
  cookB: { w: 1.06, jaw: 1.15, chin: 1.05, cheek: 1.2, nose: 1.15, brow: 1.2, fold: 0.9, jowl: 0.8, ear: 1.05, hair: 'none', mustache: null, hat: 'bandana', stubble: true },
  cookC: { w: 0.94, jaw: 0.88, chin: 0.85, cheek: 0.95, nose: 0.85, brow: 0.75, fold: 0.3, jowl: 0, ear: 0.95, hair: 'side', mustache: null, hat: 'cap' },
  waiter: { w: 0.96, jaw: 0.92, chin: 1.1, cheek: 0.85, nose: 1.1, brow: 1.0, fold: 0.8, jowl: 0, ear: 1.0, hair: 'slick', mustache: 'pencil', hat: null },
  handA: { w: 1.12, jaw: 1.25, chin: 1.15, cheek: 1.1, nose: 1.2, brow: 1.3, fold: 1.1, jowl: 1.0, ear: 1.15, hair: 'none', mustache: null, hat: 'bandana', stubble: true },
  handB: { w: 0.92, jaw: 0.86, chin: 1.0, cheek: 0.8, nose: 1.05, brow: 1.0, fold: 0.7, jowl: 0, ear: 1.1, hair: 'side', mustache: 'chevron', hat: 'cap' },
};
export const HEAD_SCALE = 0.75;
export const EYE = { x: 1.02, y: 2.74, z: 1.97, r: 0.47 };       // x is multiplied by the face's width
const HINGE = [0, 0.75, 0.45], JAW_OPEN = 0;        // the mouth is sculpted shut (the lips are parted by a thin slit), so closing it never makes them collide
const jl = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];        // head coordinates -> the jaw bone's own (mouth shut)
export function headRig(W = 1) {
  const b = [
    { name: 'neck', pos: [0, -1.55, -0.2] },                                // the body's neck bone: the two meshes share it, so the neck twists smoothly
    { name: 'head', parent: 'neck', pos: [0, 1.55, 0.2] },
    { name: 'jaw', parent: 'head', pos: HINGE, rot: [JAW_OPEN, 0, 0] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'brow' + S, parent: 'head', pos: [s * 1.0, 3.42, 2.2] });
    b.push({ name: 'lidU' + S, parent: 'head', pos: [s * EYE.x * W, EYE.y, EYE.z], rot: [0, s * 0.1, 0] });
    b.push({ name: 'lidD' + S, parent: 'head', pos: [s * EYE.x * W, EYE.y, EYE.z], rot: [0, s * 0.1, 0] });
  }
  return new Rig(b);
}
export function sculptHead(F) {
  const S = new Sculpt(headRig(F.w), HEAD_MATS), W = F.w, n = F.nose, J = F.jaw, C = F.chin, fat = F.jowl || 0;
  if (F.hat === 'bandana') bandana(S, W);
  // ---- the whole head is ONE form from chin to crown, described by its outline from the front (w) and from the side
  // (f, b). Which bone moves each part is written on the cross-sections: everything below the lip line follows the jaw.
  S.with({ grp: 'face', bone: 'head', mat: 'skin', k: 0.4, kc: 0.1 });
  S.loft([
    { at: [0, -0.5, 0.5], w: (0.98 + 0.12 * fat) * J, f: 1.5 + 0.1 * C, b: 0.55, wt: 'jaw' },
    { at: [0, 0.25, 0.32], w: (1.48 + 0.1 * fat) * J, f: 1.96 + 0.06 * C, b: 0.9, n: 2.3, wt: 'jaw' },
    { at: [0, 0.96, 0.22], w: 1.62 * J, f: 2.1, b: 1.35, n: 2.35, wt: 'jaw' },
    { at: [0, 1.2, 0.19], w: 1.62 * J + 0.36 * (2.1 * W * (0.5 + 0.5 * J) - 1.62 * J), f: 2.24, b: 1.65, n: 2.3, wt: 'head' },
    { at: [0, 1.65, 0.15], w: 2.1 * W * (0.5 + 0.5 * J), f: 2.42, b: 2.1, n: 2.3, wt: 'head' },
    { at: [0, 2.75, 0.05], w: 2.4 * W, f: 2.4, b: 2.62, n: 2.2, wt: 'head' },
    { at: [0, 3.9, -0.05], w: 2.36 * W, f: 2.3, b: 2.66, wt: 'head' },
    { at: [0, 4.85, -0.15], w: 1.8 * W, f: 1.78, b: 2.15, wt: 'head' },
    { at: [0, 5.3, -0.2], w: 0.95, f: 0.95, b: 1.25, wt: 'head' },
  ], { cap0: 0.4, cap1: 0.36, kw: 0.5 });
  // neck: shared with the body's neck bone at the bottom
  S.loft([
    { in: 'neck', at: [0, -0.7, 0], w: 1.36 + 0.14 * fat, f: 1.3 + 0.14 * fat, b: 1.32, wt: 'neck' },
    { in: 'neck', at: [0, 0.8, 0.05], w: 1.3 + 0.16 * fat, f: 1.26 + 0.16 * fat, b: 1.3, wt: { neck: 0.55, head: 0.45 } },
    { in: 'head', at: [0, 0.5, -0.15], w: 1.34 + 0.14 * fat, f: 1.16, b: 1.55, wt: 'head' },
  ], { cap0: 0.3, cap1: 0.5, k: 0.5 });
  for (const s of [1, -1]) {
    S.ellipsoid(0.7 * F.cheek, 0.62, 0.62, { at: [s * 1.36 * W, 1.8, 1.6], k: 0.6, mat: 'blush', kc: 0.6 });      // cheeks, sitting under the cheekbones
    S.ellipsoid(0.62, 0.34, 0.6, { at: [s * 1.74 * W, 2.26, 1.3], rot: [0, s * 0.5, s * 0.25], k: 0.5, mat: 'skin', kc: 0.5 });      // the cheekbone (zygomatic arch)
    // ear: a cupped shell with a rim, a lobe and the little flap in front of the canal
    S.ellipsoid(0.38, 0.84 * F.ear, 0.56 * F.ear, { at: [s * 2.44 * W, 2.4, 0.0], rot: [0, s * -0.4, s * -0.1], k: 0.16, mat: 'blush', kc: 0.25 });
    S.ellipsoid(0.2, 0.5 * F.ear, 0.32 * F.ear, { at: [s * 2.72 * W, 2.46, 0.14], rot: [0, s * -0.4, 0], k: 0.08, mat: 'socket', kc: 0.06 }).cut();
    S.sphere(0.2 * F.ear, { at: [s * 2.5 * W, 2.2, 0.42], k: 0.1 });
    S.arc(0.6 * F.ear, 0.085, 2.05, { at: [s * (2.66 * W + 0.05), 2.34, -0.1], rot: [0, s * (Math.PI / 2 - 0.4), 0], k: 0.07, mat: 'blush', kc: 0.1 });     // helix: the rolled rim
    S.ellipsoid(0.09, 0.34 * F.ear, 0.1, { at: [s * (2.68 * W), 2.5, -0.12], rot: [0.5, s * -0.4, 0], k: 0.06, mat: 'blush', kc: 0.08 });               // antihelix
  }
  // ---- lower jaw (its own bone): jaw line, chin, lower lip
  const JW = Math.min(1, J);
  S.with({ bone: 'jaw', k: 0.45, mat: 'skin', kw: 0.4 });
  S.ellipsoid(0.72 * C, 0.5 * C, 0.42 * C, { at: jl(0, -0.4, 1.78 + 0.1 * C), k: 0.5 });                             // the chin
  if (fat) S.ellipsoid(1.45 * W, 0.55 * fat, 1.0, { at: jl(0, -0.92, 0.5), k: 0.6, weights: { jaw: 0.55, neck: 0.45 } });   // the soft fold under it
  S.loft([{ at: jl(-0.72 * JW, 0.98, 2.1), w: 0.07, f: 0.07 }, { at: jl(-0.38 * JW, 0.9, 2.28), w: 0.16, f: 0.18 }, { at: jl(0, 0.88, 2.34), w: 0.19, f: 0.21 }, { at: jl(0.38 * JW, 0.9, 2.28), w: 0.16, f: 0.18 }, { at: jl(0.72 * JW, 0.98, 2.1), w: 0.07, f: 0.07 }], { side: [0, 1, 0], mat: 'lip', k: 0.2, kc: 0.2, cap0: 0.06, cap1: 0.06 });   // lower lip: full in the middle, thin at the corners
  // ---- upper lip, then the mouth: a slit between the lips opening into a hollow with teeth and a tongue
  S.with({ bone: 'head', k: 0.16, kw: 0.3 });
  S.loft([{ at: [-0.76 * JW, 1.16, 2.18], w: 0.06, f: 0.06 }, { at: [-0.42 * JW, 1.265, 2.48], w: 0.12, f: 0.14 }, { at: [-0.15, 1.335, 2.62], w: 0.15, f: 0.18 }, { at: [0, 1.29, 2.65], w: 0.13, f: 0.19 }, { at: [0.15, 1.335, 2.62], w: 0.15, f: 0.18 }, { at: [0.42 * JW, 1.265, 2.48], w: 0.12, f: 0.14 }, { at: [0.76 * JW, 1.16, 2.18], w: 0.06, f: 0.06 }], { side: [0, 1, 0], mat: 'lip', kc: 0.18, cap0: 0.06, cap1: 0.06 });
  S.ellipsoid(0.8 * JW, 0.09, 1.0, { at: [0, 1.085, 2.25], mat: 'mouth', k: 0.05, kc: 0.05 }).cut();                   // the line between the lips
  S.ellipsoid(0.8 * JW, 0.46, 0.82, { at: [0, 1.06, 1.5], mat: 'mouth', k: 0.06, kc: 0.05 }).cut();                    // the hollow of the mouth
  S.arc(0.72 * JW, 0.16, 0.95, { at: [0, 1.345, 1.48], rot: [Math.PI / 2, 0, 0], mat: 'tooth', k: 0.03, kc: 0.02 });       // (both rows sit clear of the lip line: they only show when the mouth opens)
  S.arc(0.66 * JW, 0.13, 0.9, { bone: 'jaw', at: jl(0, 0.82, 1.48), rot: [Math.PI / 2, 0, 0], mat: 'tooth', k: 0.03, kc: 0.02 });
  S.ellipsoid(0.52 * JW, 0.13, 0.66, { bone: 'jaw', at: jl(0, 0.76, 1.42), mat: 'tongue', k: 0.05, kc: 0.05 });
  // ---- nose
  S.with({ bone: 'head', mat: 'skin', k: 0.22 });
  S.chain([[0, 3.2, 2.3, 0.27], [0, 2.72, 2.62 + 0.06 * n, 0.26], [0, 2.3, 2.86 + 0.16 * n, 0.3 * n]], { k: 0.3 });        // root, bony bridge, cartilage
  S.ellipsoid(0.44 * n, 0.38 * n, 0.44 * n, { at: [0, 2.02, 2.96 + 0.2 * n], mat: 'blush', kc: 0.5, k: 0.3 });                // the tip
  S.ellipsoid(0.16 * n, 0.12 * n, 0.2 * n, { at: [0, 1.76, 2.86 + 0.1 * n], k: 0.12 });                                      // columella
  S.cone([0, 1.74, 2.6], [0, 1.4, 2.6], 0.07, 0.1, { k: 0.14, recolor: false }).cut();                                      // philtrum
  for (const s of [1, -1]) {
    S.ellipsoid(0.25 * n, 0.23 * n, 0.34 * n, { at: [s * 0.42 * n, 1.9, 2.68 + 0.08 * n], k: 0.24, mat: 'blush', kc: 0.3 });   // wing of the nostril
    S.ellipsoid(0.14 * n, 0.09 * n, 0.19 * n, { at: [s * 0.25 * n, 1.7, 2.86 + 0.14 * n], rot: [0, 0, s * 0.35], mat: 'mouth', k: 0.06, kc: 0.05 }).cut();
    if (F.fold) S.cone([s * 0.74 * n, 1.95, 2.72], [s * 1.26, 1.0, 2.22], 0.04 * F.fold, 0.025 * F.fold, { k: 0.3, recolor: false }).cut();   // the line from nose to mouth
  }
  // ---- brows: bony ridge + hair, each on its own bone so they can frown
  for (const [bn, s] of [['browL', 1], ['browR', -1]]) {
    S.with({ bone: bn, mat: 'skin', k: 0.3, kw: 0.7 });
    S.cone([s * -0.78, -0.14, -0.12], [s * 0.66, -0.12, -0.16], 0.4, 0.38);
    S.with({ mat: 'hair', k: 0.08, kc: 0.05 });
    S.chain([[s * -0.78, 0.04, 0.22, 0.13 * F.brow], [s * -0.3, 0.17, 0.25, 0.145 * F.brow], [s * 0.2, 0.19, 0.2, 0.125 * F.brow], [s * 0.82, 0.02, -0.06, 0.07 * F.brow]]);
  }
  // ---- eyes: socket, then real lids - wedges of a sphere around the eyeball on bones that turn about its centre
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.with({ bone: 'head' }).sphere(EYE.r + 0.035, { at: [s * EYE.x * W, EYE.y, EYE.z], mat: 'socket', k: 0.1, kc: 0.2 }).cut();
    const ex = s * EYE.x * W, R = EYE.r;
    S.arc(R + 0.06, 0.075, 1.25, { bone: 'head', at: [ex, EYE.y + 0.02, EYE.z + 0.27], rot: [-0.2, s * 0.1, s * -0.12], mat: 'skin', k: 0.07, kc: 0.1 });        // the fold of skin over the upper lid (gives the crease)
    S.arc(R + 0.05, 0.05, 1.0, { bone: 'head', at: [ex, EYE.y - 0.02, EYE.z + 0.26], rot: [0.15, s * 0.1, Math.PI], mat: 'socket', k: 0.09, kc: 0.16 });         // the lower lid's bag
    S.sphere(0.075, { bone: 'head', at: [ex - s * (R * 0.9), EYE.y - 0.07, EYE.z + R * 0.5], mat: 'lip', k: 0.05, kc: 0.06 });                                  // tear duct
    S.lid(R + 0.075, 0.24, true, { bone: 'lidU' + L, mat: 'skin', k: 0.09, kc: 0.1, kw: 0.3 });
    S.lid(R + 0.06, 0.5, false, { bone: 'lidD' + L, mat: 'skin', k: 0.08, kc: 0.1, kw: 0.2 });
  }

  // ---- hair
  S.with({ grp: 'hair', bone: 'head', mat: 'hair', k: 0.2, kc: 0.08 });
  if (F.hair === 'side') S.ellipsoid(2.56 * W, 1.75, 2.62, { at: [0, 2.35, -0.55] });
  else if (F.hair === 'slick') {
    S.ellipsoid(2.64 * W, 2.62, 2.8, { at: [0, 3.3, -0.47] });        // (the hairline sits above the brow ridge)
    S.ellipsoid(1.6, 0.6, 1.0, { at: [0.3, 4.95, 1.1], rot: [0.3, 0, 0.1], k: 0.3 });           // the quiff
    for (const s of [1, -1]) S.ellipsoid(0.4, 0.85, 0.58, { at: [s * 2.32 * W, 2.3, 0.9], k: 0.14 });
  }
  if (F.mustache === 'handlebar') {
    for (const s of [1, -1]) S.chain([[s * 0.12, 1.6, 2.86, 0.32], [s * 0.9, 1.44, 2.78, 0.33], [s * 1.66, 1.48, 2.46, 0.26], [s * 2.2, 1.84, 2.22, 0.17], [s * 2.42, 2.3, 2.12, 0.1]], { k: 0.1 });
  } else if (F.mustache === 'chevron') {
    for (const s of [1, -1]) S.chain([[s * 0.1, 1.6, 2.84, 0.3], [s * 0.75, 1.42, 2.72, 0.28], [s * 1.28, 1.18, 2.42, 0.17]], { k: 0.1 });
  } else if (F.mustache === 'pencil') {
    for (const s of [1, -1]) S.chain([[s * 0.12, 1.58, 2.82, 0.16], [s * 0.7, 1.5, 2.72, 0.15], [s * 1.18, 1.46, 2.5, 0.09]], { k: 0.06 });
  }
  S.detail('hair', (x, y, z) => Math.sin(Math.atan2(z + 0.3, x) * 26 + y * 1.5 + noise3(x, y, z) * 2) * 0.035, 0.2);

  // ---- hats
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.3, kc: 0.06 });
  if (F.hat === 'toque') {
    S.cyl(0.95, 2.68 * W, 0.3, { at: [0, 4.98, -0.08] });
    S.ellipsoid(3.15 * W, 2.3 * F.tall, 3.15, { at: [0, 5.7 + 2.0 * F.tall, -0.08], k: 0.3 });
    S.detail('hat', (x, y, z) => (y > 5.6 ? Math.cos(Math.atan2(z, x) * 16) * 0.09 * Math.min(1, (y - 5.6) / 1.5) : 0), 0.4);
  } else if (F.hat === 'cap') {
    S.cyl(0.8, 2.68 * W, 0.32, { at: [0, 4.82, -0.08] });
    S.ellipsoid(2.64 * W, 0.75, 2.66, { at: [0, 5.48, -0.08], k: 0.3 });
  }
  S.finish();
  S.extra = { eyes: [1, -1].map((s) => ({ pos: [s * EYE.x * W, EYE.y, EYE.z], r: EYE.r, rot: [0, s * 0.1, 0], s })) };
  return S;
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
/** painted after meshing: colour zones of real skin (ruddy nose, cheeks and ears, a paler forehead, the blue of a shaved jaw,
 *  blotchy all over) and the lie of the hair for the strand shells */
export function finishHead(F) {
  return (mesh, S) => {
    const M = S.matIndex, P = mesh.position, N = mesh.normal, nv = mesh.nv;
    const cl = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    mesh.flow = new Int8Array(nv * 3);
    for (let v = 0; v < nv; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], m0 = mesh.mat[v * 4], m1 = mesh.mat[v * 4 + 1], bl = mesh.mat[v * 4 + 2];
      // ---- hair: brows sweep outwards, a moustache out and down, the scalp back from the forehead and down the sides
      let fx = 0, fy = -1, fz = -0.2;
      if (z > 1.7 && y > 2.9 && y < 4.3) { fx = Math.sign(x) * 1.0; fy = 0.28 - 0.5 * ss(0.9, 1.9, Math.abs(x)); fz = -0.1; }
      else if (z > 1.6 && y < 2.9) { fx = Math.sign(x) * (0.35 + 0.65 * ss(0.5, 1.6, Math.abs(x))); fy = -0.75 + 1.2 * ss(1.5, 2.4, Math.abs(x)); fz = -0.15; }
      else { fx = x * 0.1 + 0.25 * noise3(x * 0.8, y * 0.8, z * 0.8); fy = -0.75 + 0.5 * ss(3.6, 5, y); fz = -0.7 * ss(2.5, 5, y) - 0.25; }
      const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], d = fx * nx + fy * ny + fz * nz;
      fx -= nx * d; fy -= ny * d; fz -= nz * d; const fl = Math.hypot(fx, fy, fz) || 1;
      mesh.flow[v * 3] = Math.round(127 * fx / fl); mesh.flow[v * 3 + 1] = Math.round(127 * fy / fl); mesh.flow[v * 3 + 2] = Math.round(127 * fz / fl);
      // ---- skin zones (only where the sculpt has not already blended two materials)
      if (m0 !== M.skin) continue;
      const fade = m1 === M.skin || bl < 3 ? 1 : cl(1 - bl / 70); if (fade <= 0) continue;
      const ax = Math.abs(x), blot = fbm3(x * 1.7 + 3, y * 1.7, z * 1.7, 3), fine = noise3(x * 7, y * 7, z * 7);
      const front = ss(-0.6, 0.9, z);
      const beard = cl((1.72 - y) / 0.6) * ss(-0.5, 0.8, z) * (y > 0.8 && y < 1.5 && ax < 0.9 && z > 2.2 ? 0.75 : 1) * ss(-1.9, -0.7, y);
      const shadow = beard * (F.stubble ? 0.5 : 0.24) * (0.75 + 0.25 * fine);
      const ruddy = (0.34 * ss(2.9, 1.6, y) * ss(2.3, 0.8, ax) * front * ss(0.4, 1.4, y) + 0.3 * ss(2.0, 2.5, ax) * ss(1.2, 2.2, y) * ss(3.6, 2.8, y)) * (0.8 + 0.4 * blot) + 0.22 * ss(0.05, 0.5, blot) * front;
      const pale = (0.5 * ss(3.3, 4.2, y) * front + 0.25 * ss(1.0, 0.2, ax) * ss(2.2, 3.0, y) * front) * (0.9 - 0.4 * blot);
      const under = 0.3 * ss(0.8, 0.3, Math.hypot((ax - EYE.x * F.w) * 0.8, (y - (EYE.y - 0.5)) * 1.6));
      let best = M.blush, t = ruddy;
      if (shadow > t) { best = M.stubble; t = shadow; }
      if (pale > t) { best = M.pale; t = pale; }
      if (under > t) { best = M.socket; t = under; }
      t = cl(t) * fade * 235;
      if (t > 8 && (m1 === M.skin || t > bl)) { mesh.mat[v * 4 + 1] = best; mesh.mat[v * 4 + 2] = Math.round(t); }
    }
    // ---- the baked occlusion is sampled per vertex: across a sharp crease (chin, jowl, lids) that makes saw teeth. Soften it.
    { const ao = new Float32Array(nv); for (let v = 0; v < nv; v++) ao[v] = mesh.misc[v * 4]; const sm = smoothField(mesh, ao, 1, 3); for (let v = 0; v < nv; v++) mesh.misc[v * 4] = Math.round(Math.min(255, 0.25 * ao[v] + 0.75 * sm[v])); }
    // ---- light only bleeds through genuinely thin flesh (ears, the wings of the nose): the baked thickness is noisy elsewhere
    { const th = new Float32Array(nv); for (let v = 0; v < nv; v++) th[v] = mesh.misc[v * 4 + 1]; const sm = smoothField(mesh, th, 1, 4);
      for (let v = 0; v < nv; v++) { const ax = Math.abs(P[v * 3]) / F.w, y = P[v * 3 + 1], z = P[v * 3 + 2]; const keep = Math.max(ss(2.1, 2.4, ax), ss(2.55, 2.9, z) * ss(2.5, 2.1, y) * ss(1.45, 1.7, y)); mesh.misc[v * 4 + 1] = Math.round(Math.min(255, sm[v] * (0.12 + 0.88 * keep))); } }
    // ---- grown-up proportions: the head is sculpted large (room for detail) and brought down to size here, everything
    // above the collar shrinking towards the top of the neck, so the base of the neck still meets the body exactly.
    const k = HEAD_SCALE;
    for (let v = 0; v < nv; v++) { const sc = 1 + (k - 1) * ss(-2.3, -0.9, P[v * 3 + 1]); P[v * 3] *= sc; P[v * 3 + 1] *= sc; P[v * 3 + 2] *= sc; }
    for (const b of S.rig.bones) if (b.parent === 'head') b.pos = b.pos.map((c) => c * k);
    if (S.extra && S.extra.eyes) for (const e of S.extra.eyes) { e.pos = e.pos.map((c) => c * k); e.r *= k; }
  };
}
