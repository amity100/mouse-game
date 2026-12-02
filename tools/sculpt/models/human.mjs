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
  // (storybook chef: a barrel chest on a big belly, shoulders like a wardrobe, forearms like hams; crimson apron tied with a bow in front)
  chef: { belly: 1.95, girth: 1.34, chest: 1.38, shoulder: 4.75, arm: 1.7, leg: 1.24, apron: 'waist', scarf: false, flap: true, sleeves: 'rolled', tieBow: true },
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
  S.loft([{ ...keys[1], at: [0, -0.9, 0.05], w: keys[1].w + 0.2, f: keys[1].f + 0.2, b: keys[1].b + 0.2 }, ...trunkKeys(T, T.tieBow ? 0.26 : 0.16).slice(2)], { cap0: 0.0, cap1: 0.7 });       // (the storybook chef's jacket stands further off: big facets must never let the trousers show through on the belly)
  if (sag > 0.15) S.ellipsoid(2.6 * T.girth, 2.2, 1.6 + 1.6 * sag, { bone: 'spine', at: [0, 0.2, 1.4 + 0.9 * sag], k: 0.6, weights: { spine: 0.45, belly: 0.55 } });     // the paunch itself, on its own bone
  // shoulders: the mass that carries the arms (on the collar bones)
  for (const s of [1, -1]) S.ellipsoid(1.22 * A, 0.82, 1.25 * A, { bone: 'chest', at: [s * (T.shoulder - 0.62), 2.5, -0.05], k: 1.0, weights: { [s > 0 ? 'clavL' : 'clavR']: 0.7, chest: 0.3 } });
  S.with({ mat: 'jacket', bone: 'chest' });
  if (T.vest) S.ellipsoid(0.8, 1.5, 0.4, { at: [0, 2.6, 2.08 * C], k: 0.2, kc: 0.12 });           // white shirt in the V of the waistcoat
  // stand collar, open at the throat
  S.loft([{ in: 'neck', at: [0, -0.7, 0], w: 1.78, f: 1.66, b: 1.72, wt: { chest: 0.75, neck: 0.25 } }, { in: 'neck', at: [0, 0.35, 0.03], w: 1.62, f: 1.52, b: 1.58, wt: { chest: 0.6, neck: 0.4 } }], { shell: 0.36, arc: [Math.PI, 2.78], cap0: 0, cap1: 0, k: 0.12, edge: 0.16 });      // (stands clear of the neck: the two never touch)
  if (T.scarf) {     // the chef's neckerchief: a rolled band and a knot with two ends
    S.with({ mat: 'trim', k: 0.14, kc: 0.05 });
    S.torus(1.72, 0.4, { at: [0, 3.36, 0.15], rot: [0.2, 0, 0] });
    S.ellipsoid(0.55, 0.46, 0.42, { at: [0, 2.95, 1.82] });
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
      { in: b('sh'), at: [0, -0.4, 0], w: 1.2 * A, f: 1.28 * A, wt: { [b('clav')]: 0.45, [b('shH')]: 0.55 } },
      { in: b('sh'), at: [0, -1.1, 0], w: 1.28 * A, f: 1.34 * A, wt: b('shH') },
      { in: b('sh'), at: [0, -2.5, 0.05], w: 1.27 * A, f: 1.3 * A, wt: b('sh') },
      { in: b('sh'), at: [0, -4.1, 0.0], w: 1.14 * A, f: 1.16 * A, wt: { [b('sh')]: 0.5, [b('elH')]: 0.5 } },
    ];
    if (long) {
      S.loft([...sleeve, { in: b('el'), at: [0, -0.5, 0], w: 1.08 * A, f: 1.1 * A, wt: b('elH') }, { in: b('el'), at: [0, -2.3, 0.05], w: 1.0 * A, f: 0.98 * A, wt: b('el') }, { in: b('el'), at: [0, -4.15, 0], w: 0.84, f: 0.8, wt: b('el') }], { ...DN, cap0: 0.4, cap1: 0 });
      S.loft([{ in: b('el'), at: [0, -3.75, 0], w: 0.9, f: 0.86 }, { in: b('el'), at: [0, -4.3, 0], w: 0.9, f: 0.86 }], { ...DN, bone: b('el'), k: 0.08, cap0: 0.1, cap1: 0.1 });          // cuff
      S.with({ bone: b('el'), mat: 'skin', k: 0.12, kc: 0.05 }).loft([{ at: [0, -3.6, 0], w: 0.66, f: 0.56 }, { at: [0, -4.6, 0], w: 0.68, f: 0.54 }], { ...DN, cap0: 0.2, cap1: 0.3 });
    } else {
      S.loft([...sleeve, { in: b('el'), at: [0, -0.35, 0], w: 1.14 * A, f: 1.16 * A, wt: b('elH') }, { in: b('el'), at: [0, -1.0, 0], w: 1.12 * A, f: 1.12 * A, wt: b('el') }], { ...DN, cap0: 0.4, cap1: 0 });
      S.loft([{ in: b('el'), at: [0, -0.42, 0], w: 1.25 * A, f: 1.26 * A }, { in: b('el'), at: [0, -0.85, 0], w: 1.27 * A, f: 1.27 * A }, { in: b('el'), at: [0, -1.3, 0.02], w: 1.22 * A, f: 1.2 * A }], { ...DN, bone: b('el'), k: 0.05, cap0: 0.0, cap1: 0.0, edge: 0.1 });                                                                // the rolled cuff
      S.with({ bone: b('el'), mat: 'skin', k: 0.2, kc: 0.06 });
      const big = Math.max(0, A - 1.2);          // (a storybook forearm: it swells below the elbow and ends in a thick wrist)
      S.loft([{ at: [0, -0.3, 0], w: 0.98 * A, f: 0.98 * A, wt: b('elH') }, { at: [0, -1.6, 0.06], w: (1.0 + 0.3 * big) * A, f: (0.96 + 0.3 * big) * A }, { at: [0, -3.2, 0.03], w: (0.8 + 0.4 * big) * A, f: (0.72 + 0.4 * big) * A }, { at: [0, -4.5, 0], w: 0.68 + 1.0 * big, f: 0.54 + 0.8 * big }], { ...DN, cap0: 0.3, cap1: 0.3 });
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
  const fold = (x, y, z) => noise3(x * 0.35, y * 1.9 + noise3(x, y * 0.5, z) * 0.8, z * 0.35) * 0.1;
  S.detail('leg', (x, y, z) => fold(x, y, z) * (Math.exp(-((y - 6.6) ** 2) / 3) + Math.exp(-((y - 1.6) ** 2) / 1.2) * 1.4), 0.4);
  const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  S.detail('arm', (x, y, z) => {
    const u = (Math.abs(x) - T.shoulder) * 0.68 - (y - 20.1) * 0.73;                 // how far down the arm (bind pose)
    const el = Math.exp(-((u - 4.3) ** 2) / 1.6), pit = Math.exp(-((u - 0.9) ** 2) / 1.2);      // the sleeve bunches inside the elbow and under the arm
    return fold(x * 1.5, y * 1.2, z * 1.5) * 0.1 + Math.sin(u * 5.2 + noise3(x * 0.6, y * 0.6, z * 0.6) * 2.2) * (0.13 * el + 0.08 * pit);
  }, 0.3);
  S.detail('trunk', (x, y, z) => {
    const ax = Math.abs(x), waist = Math.exp(-((y - 13.4) ** 2) / 2.2);
    let d = fbm3(x * 0.5, y * 0.9, z * 0.5, 2) * 0.05;
    d += Math.sin(y * 3.4 + noise3(x * 0.35, y * 0.3, z * 0.35) * 3) * 0.13 * waist * (0.4 + 0.6 * Math.min(1, ax / 2.5));      // the jacket creases where the body bends
    d += Math.sin((y + ax * 0.9) * 2.6 + noise3(x * 0.4, y * 0.4, z) * 2) * 0.11 * Math.exp(-((ax - 2.9) ** 2) / 1.5) * Math.exp(-((y - 17.6) ** 2) / 3);   // drag lines from the armpits
    if (T.flap && z > 0.5 && y > 13.3 && y < 20.2) d -= 0.1 * sst(-2.3, -1.95, x) * sst(3.1, 2.75, x) * sst(13.3, 13.7, y);   // the double-breasted front panel lies on top
    return d;
  }, 0.3);
  S.finish(); S.extra = { buttons: [] };
  if (T.tieBow) {       // the apron's tie, knotted in a big bow on the front of the belly: a knot, two loops, two ends hanging
    const yb = 13.95, zb = S.surfaceZ(0, yb, 1, 10) + 0.62, w = { spine: 0.45, belly: 0.55 };
    S.with({ grp: 'bow', bone: null, mat: 'apron', k: 0.1, kc: 0.05 });
    S.ellipsoid(0.5, 0.46, 0.42, { at: [0, yb, zb], weights: w });
    for (const s of [1, -1]) {
      S.ellipsoid(1.3, 0.72, 0.36, { at: [s * 1.5, yb + 0.3, zb - 0.3], rot: [0, s * -0.3, s * 0.36], weights: w });
      S.loft([{ at: [s * 0.25, yb - 0.2, zb - 0.05], w: 0.36, f: 0.24 }, { at: [s * 0.85, yb - 1.6, zb - 0.1], w: 0.55, f: 0.2 }, { at: [s * 1.15, yb - 3.3, zb - 0.6], w: 0.66, f: 0.18 }], { ...DN, k: 0.08, cap0: 0.1, cap1: 0.12, weights: w });
    }
  }
  // double-breasted front: two rows of buttons, placed exactly on the cloth
  if (T.flap) for (const y of T.tieBow ? [15.8, 17.2, 18.6] : [14.4, 15.8, 17.2, 18.6]) for (const x of [-0.8, 2.0]) { const z = S.surfaceZ(x, y, 1, 8); S.extra.buttons.push([x, y, z, y > 16.4 ? 'chest' : 'spine']); }
  return S.finish();
}
/** a cloth sheet like sheetMesh(), but its width can change along its length: o.arcAt(u) -> [centre angle, half angle] */
function shapedSheet(S, shape, o) {
  const K = shape.L.K, g0 = o.from ?? 0, g1 = o.to ?? K - 1, nu = o.nu ?? 24, nt = o.nt ?? 28, nb = S.rig.bones.length;
  const nv = (nu + 1) * (nt + 1), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), W = new Float32Array(nv * nb), at = (i, j) => i * (nt + 1) + j;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) {
    const u = i / nu, v = (j / nt) * 2 - 1, g = g0 + (g1 - g0) * u, [ac, ah] = o.arcAt(u), th = ac + ah * v, k = at(i, j), gr = typeof o.grow === 'function' ? o.grow(u, v) : (o.grow ?? 0);
    const p = S.loftPoint(shape, g, th, gr);
    let sum = 0; S._pw(shape, (b, w) => { W[k * nb + b] = w; sum += w; });
    for (let b = 0; b < nb; b++) W[k * nb + b] /= sum || 1;
    const ex = o.extraWeights?.(u, v);
    if (ex) { let es = 0; for (const w of Object.values(ex)) es += w; for (let b = 0; b < nb; b++) W[k * nb + b] *= 1 - es; for (const [name, w] of Object.entries(ex)) W[k * nb + S.rig.index(name)] += w; }
    if (o.fold) { const q = S.loftPoint(shape, g, th, gr + 1), f = o.fold(u, v, p); p[0] += (q[0] - p[0]) * f; p[1] += (q[1] - p[1]) * f; p[2] += (q[2] - p[2]) * f; }
    if (o.drop) p[1] -= o.drop(u, v);
    P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2];
  }
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) {
    const a = at(Math.max(0, i - 1), j), b = at(Math.min(nu, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nt, j + 1)), k = at(i, j);
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[c * 3], vy = P[d * 3 + 1] - P[c * 3 + 1], vz = P[d * 3 + 2] - P[c * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l;
  }
  { const i = nu >> 1, j = nt >> 1, k = at(i, j), [ac, ah] = o.arcAt(0.5), p = [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], q = S.loftPoint(shape, (g0 + g1) / 2, ac, 3);
    if ((q[0] - p[0]) * N[k * 3] + (q[1] - p[1]) * N[k * 3 + 1] + (q[2] - p[2]) * N[k * 3 + 2] < 0) for (let n = 0; n < N.length; n++) N[n] = -N[n]; }
  const index = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); index.push(a, b, c, a, c, d); }
  { const a = index[0], b = index[1], c = index[2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2] < 0) for (let t = 0; t < index.length; t += 3) { const q = index[t + 1]; index[t + 1] = index[t + 2]; index[t + 2] = q; } }
  const mat = new Uint8Array(nv * 4), skinI = new Uint8Array(nv * 4), skinW = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4);
  for (let k = 0; k < nv; k++) {
    const i = Math.floor(k / (nt + 1)), j = k % (nt + 1), u = i / nu, v = (j / nt) * 2 - 1, m = S.matIndex[typeof o.mat === 'function' ? o.mat(u, v) : o.mat];
    mat[k * 4] = m; mat[k * 4 + 1] = m;
    const top = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let b = 0; b < nb; b++) { const w = W[k * nb + b]; if (w <= top[3][1]) continue; top[3] = [b, w]; top.sort((p, q) => q[1] - p[1]); }
    const sum = top[0][1] + top[1][1] + top[2][1] + top[3][1] || 1; let acc = 0;
    for (let t = 0; t < 4; t++) { skinI[k * 4 + t] = top[t][0]; const q = t < 3 ? Math.round(255 * top[t][1] / sum) : 255 - acc; skinW[k * 4 + t] = Math.max(0, q); acc += t < 3 ? q : 0; }
    misc[k * 4] = Math.round(255 * Math.max(0, Math.min(1, o.ao ? o.ao(u, v) : 0.92)));
  }
  return { position: P, normal: N, index, mat, skinI, skinW, misc, nv };
}
/** the apron is real cloth: thin sheets hanging on the body, each half of the skirt following its leg. A bib apron is cut
 *  like one (narrow at the chest, straps over the shoulders); every apron has its tie round the waist and a towel tucked in. */
export function bodyCloth(T, S) {
  if (!T.apron) return null;
  const long = T.apron === 'long', bibbed = T.apron === 'bib', sag = Math.max(0, T.belly - 1), keys = trunkKeys(T, 0.34);
  const hang = (y, w, f) => ({ in: 'hips', at: [0, y, 0.1 + 0.3 * sag], w, f, b: 2.6, wt: 'hips' });
  const front = keys[2].f, wide = keys[2].w;
  const skirt = [keys[3], keys[2], hang(-0.6, wide + 0.05, front + 0.05 - 0.2 * sag), hang(-3.2, wide * 0.99, front - 0.5 * sag + 0.08), hang(long ? -9.0 : -5.6, wide * 0.97, front - 0.75 * sag + 0.14)];
  const list = [], sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lower = S.loftShape(skirt, { ...DN });
  const TOP = 0.55, span = long ? 1.95 : 1.7;                 // where the waist is, along the skirt's keys
  const swing = (u, v) => { const k = Math.max(0, (u - 0.32) / 0.68) ** 1.2 * 0.85; const m = Math.max(-1, Math.min(1, v * 3)); return { apronR: k * (0.5 + 0.5 * m), apronL: k * (0.5 - 0.5 * m) }; };      // (v > 0 is his right side)
  // gathered at the tie, the cloth falls in a few long folds that deepen towards the hem, and the hem itself is never straight
  const folds = (u, v) => 0.1 + Math.max(0, u - 0.12) * (0.34 * (0.5 + 0.5 * Math.sin(v * 8.3 + 0.6)) ** 1.5 + 0.12 * (0.5 + 0.5 * Math.sin(v * 19 + 2 + u * 2))) + 0.04 * (1 + Math.sin(u * 9 + v * 4)) * (1 - u) + 0.04 * Math.exp(-u * 14) * (1 + Math.sin(v * 31));
  list.push(shapedSheet(S, lower, { arcAt: () => [0, span], from: TOP, nu: 26, nt: 34, mat: 'apron', fold: folds, extraWeights: swing, ao: (u, v) => 0.74 + 0.2 * u + 0.06 * Math.sin(v * 8.3 + 0.6) * u, drop: (u, v) => 0.14 * u * Math.sin(v * 5 + 1) * Math.sin(v * 5 + 1) }));
  // the tie: a band right round the waist over the apron's top edge, knotted at the front with two ends hanging
  list.push(shapedSheet(S, lower, { arcAt: () => [0, Math.PI], from: TOP - 0.06, to: TOP + 0.26, nu: 3, nt: 44, grow: 0.07, mat: 'apron', fold: (u, v) => 0.1 + 0.03 * Math.sin(v * 40), ao: (u) => 0.62 + 0.1 * u }));
  // the towel: tucked under the tie at his right hip, hanging in soft folds (white with two woven stripes near the end)
  list.push(shapedSheet(S, lower, { arcAt: (u) => [-0.78 - 0.02 * u, 0.2 + 0.03 * Math.sin(u * 3.1)], from: TOP - 0.12, to: TOP + (long ? 1.25 : 1.2), nu: 12, nt: 10, grow: (u) => 0.16 + 0.1 * Math.sin(Math.min(1, u * 4) * 1.57), mat: (u, v) => ((u > 0.68 && u < 0.74) || (u > 0.8 && u < 0.86) ? 'trim' : 'jacket'), fold: (u, v) => 0.12 + 0.16 * Math.sin(v * 4.2 + 0.5) * Math.sin(v * 4.2 + 0.5) * (0.4 + 0.6 * u) + 0.05 * Math.sin(u * 8 + v * 3), extraWeights: (u) => ({ apronR: 0.6 * Math.max(0, u - 0.25) }), ao: (u, v) => 0.8 + 0.14 * u, drop: (u, v) => 0.12 * v * u }));
  if (bibbed) {
    // the bib: narrow across the chest, widening to the waist, with two straps running up over the shoulders to the neck
    const bib = S.loftShape([keys[6], keys[5], keys[4], keys[3], keys[2]], { ...DN });
    const half = (u) => 0.4 + 0.1 * u + 0.72 * sm(0.55, 1.0, u) * sm(0.55, 1.0, u);
    list.push(shapedSheet(S, bib, { arcAt: (u) => [0, half(u)], from: 1.12, to: 3.74, nu: 16, nt: 16, grow: 0.03, mat: 'apron', fold: (u, v) => 0.07 + 0.035 * Math.sin(v * 5 + u * 5) + 0.03 * Math.sin(u * 11) * u, ao: (u) => 0.9 - 0.12 * u }));
    for (const s of [1, -1]) list.push(shapedSheet(S, bib, { arcAt: (u) => [s * (0.3 + 0.36 * (1 - u) * (1 - u)), 0.05], from: 0.12, to: 1.16, nu: 8, nt: 2, grow: 0.05, mat: 'apron', fold: () => 0.09, ao: () => 0.8 }));
  }
  return joinMeshes(list);
}
/** bodies: light only shines through thin flesh (ears, the wings of a nose) - a forearm is not thin, whatever the bake says */
export function finishBody() {
  return (mesh) => {
    const nv = mesh.nv, ao = new Float32Array(nv); for (let v = 0; v < nv; v++) { ao[v] = mesh.misc[v * 4]; mesh.misc[v * 4 + 1] = 0; }
    const sm = smoothField(mesh, ao, 1, 3); for (let v = 0; v < nv; v++) mesh.misc[v * 4] = Math.round(255 * (0.3 + 0.7 * Math.min(1, (0.4 * ao[v] + 0.6 * sm[v]) / 255)));
  };
}
export function finishHand() { return (mesh) => { for (let v = 0; v < mesh.nv; v++) mesh.misc[v * 4 + 1] = Math.round(mesh.misc[v * 4 + 1] * 0.3); }; }

// ------------------------------------------------------------------------------------------------ HEAD
// Layout follows the classic rules: eyes about half way up the head and one eye-width apart, the bottom of the nose half way
// from the eyes to the chin, the mouth a third of the way from nose to chin, the ears between brow and nose - then each
// face is pushed away from that average (big nose, heavy jaw, ...) to make a character.
export const HEAD_MATS = [
  { name: 'skin', color: [0.93, 0.74, 0.62], rough: 0.66, skin: 1 },
  { name: 'lip', color: [0.78, 0.45, 0.42], rough: 0.48, skin: 1, soft: true },
  { name: 'socket', color: [0.7, 0.5, 0.42], rough: 0.66, skin: 1, soft: true },
  { name: 'hair', color: [0.16, 0.1, 0.07], rough: 0.45, skin: 0, fur: 1 },
  { name: 'mouth', color: [0.22, 0.05, 0.06], rough: 0.5, skin: 0.3 },
  { name: 'tooth', color: [0.97, 0.95, 0.88], rough: 0.2, skin: 0 },
  { name: 'tongue', color: [0.82, 0.38, 0.4], rough: 0.4, skin: 0.6 },
  { name: 'hat', color: [0.97, 0.96, 0.93], rough: 0.85, skin: 0 },
  { name: 'stubble', color: [0.7, 0.58, 0.5], rough: 0.72, skin: 1, soft: true },
  { name: 'blush', color: [0.9, 0.6, 0.52], rough: 0.62, skin: 1, soft: true },
  { name: 'lash', color: [0.2, 0.13, 0.11], rough: 0.5, skin: 0.5 },
  { name: 'pale', color: [0.97, 0.8, 0.69], rough: 0.6, skin: 1, soft: true },
];
// version 2 heads mark their hair with fur 0.8 (instead of 1): the facet shader lets those planes catch the light (src/engine/charmat.js)
export const HEAD_MATS_V2 = [...HEAD_MATS.map((m) => (m.name === 'hair' ? { ...m, fur: 0.8 } : m.name === 'tongue' ? { ...m, color: [0.62, 0.2, 0.22] } : m.name === 'mouth' ? { ...m, color: [0.1, 0.025, 0.03] } : m)),      // (and a darker mouth: a shout is a dark hole with teeth in it)
  { name: 'nose', color: [0.94, 0.69, 0.6], rough: 0.6, skin: 1, soft: true },            // a drinker's nose: ruddier than the cheeks
  { name: 'eyewhite', color: [0.93, 0.91, 0.87], rough: 0.35, skin: 0 }];
export const FACES = {
  // (storybook chef: a broad angry face - heavy brow with thick black eyebrows, a big nose, a huge handlebar moustache, sideburns, a tall toque)
  chef: { w: 1.18, jaw: 1.5, chin: 1.36, cheek: 1.2, nose: 1.65, brow: 1.5, ridge: 1.25, browHair: 1, fold: 1.0, jowl: 1.2, ear: 1.05, hair: 'side', curls: true, sideburns: false, mustache: 'handlebar', mustacheBig: true, hat: 'toque', tall: 1.5,
    v2: true, eye: { x: 0.98, y: 2.82, z: 1.72, r: 0.8, yaw: 0.12, iris: 0.52, poke: 0.06, lidU: 0.16, lidD: 0.6 }, hinge: [0, 1.15, -0.15], browBone: [1.0, 3.55, 2.3], mouthW: 1.55, hatY: 0.5 },
  // a young line cook (v2): open and round-eyed - a snub nose, big ears, brows raised, a tall cap on short brown hair
  cookA: { w: 1, jowl: 0, hair: 'crop', mustache: null, hat: 'cap', cap: { h: 1.5, flare: 1.1, low: 4.35 }, v2: true, browHair: 1, frown: false, mouth: 'shut', noseMat: 'blush', facets: [2100, 900], hinge: [0, 1.15, -0.15], lipFull: 1.0, muzzle: -0.12, soft: 0.3,
    eye: { x: 1.16, y: 2.8, z: 1.72, r: 0.72, yaw: 0.12, iris: 0.58, poke: 0.06, lidU: 0.16, lidD: 0.5 }, browBone: [1.0, 3.8, 2.2], mouthW: 1.4,
    warp: faceWarp({ wx: [[0.3, 0.92], [1.3, 0.98], [2.5, 1.0], [3.5, 0.97], [4.6, 0.96]], chin: 0.95, chinZ: -0.04 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [0.8, 1, 0.42] }, bulb: { at: [0, 2.0, 2.3], s: [0.9, 0.86, 0.62], d: [0, 0.16, 0] }, wing: { at: [0, 1.8, 2.3], s: [0.86, 0.85, 0.7], d: [0, 0.12, 0] },
      chin: { at: [0, 0, 2], s: [0.8, 0.9, 0.9] }, ear: { at: [2.5, 2.6, 0], s: [1.12, 1.0, 1], d: [0.06, 0, 0] }, lip: { d: [0, 0, -0.22] }, muzzle: { at: [0, 1.5, 2.0], s: [0.86, 1, 0.8], d: [0, 0, -0.08] }, brow: { at: [0, 3.5, 2.0], s: [1, 0.9, 0.88] },
      hat: { at: [0, 4.2, -0.3], s: [1.06, 1, 1.06] }, hair: { at: [0, 3, -0.3], s: [0.98, 1, 0.98] } },
    browBlocks: [[[0.5, 3.74, 2.72], [0.48, 4.0, 2.64], [1.4, 3.9, 2.74], [1.4, 4.2, 2.62], [0.6, 3.86, 2.4], [1.4, 4.0, 2.36]],
      [[1.3, 3.9, 2.74], [1.3, 4.2, 2.62], [2.05, 3.8, 2.2], [2.42, 3.6, 1.7], [2.05, 4.06, 2.06], [1.35, 4.0, 2.36], [2.05, 3.82, 1.75]]] },
  // the stout cook who quarrels with the chef (v2): a round soft face - full cheeks, heavy jowls and a double chin under a small
  // mouth, a short potato nose, round wide-set eyes under thin brows arched high, the bandana pushed back off a broad forehead
  cookB: { w: 1, jowl: 2.0, dchin: true, hair: 'crop', mustache: null, hat: 'bandana', stubble: true, v2: true, browHair: 1, frown: false, mouth: 'shut', lipFull: 1.1, muzzle: -0.12, noseMat: 'blush', facets: [2100, 900], band: { front: 4.4, back: 3.5 }, soft: 0.3, bag: false,
    eye: { x: 1.36, y: 2.86, z: 1.8, r: 0.54, yaw: 0.14, iris: 0.6, poke: 0.06, lidU: 0.2, lidD: 0.5 }, hinge: [0, 1.15, -0.15], browBone: [1.1, 3.75, 2.3], mouthW: 1.2,
    warp: faceWarp({ wx: [[0.3, 1.22], [1.3, 1.26], [2.5, 1.18], [3.5, 1.05], [4.6, 0.98]], chin: 0.9, chinZ: -0.06 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [1.0, 1, 0.42] }, bulb: { at: [0, 2.0, 2.3], s: [1.45, 1.25, 0.86], d: [0, 0.14, 0] }, wing: { at: [0, 1.8, 2.3], s: [1.05, 0.95, 0.84], d: [0, 0.14, 0] },
      cheek: { at: [1.5, 2.2, 1.4], s: [1.12, 1.45, 1.32] }, jowl: { at: [2, 0.7, 1.3], s: [1.12, 1.6, 1.3], d: [0, -0.1, 0] }, chin: { at: [0, 0, 2], s: [0.8, 0.8, 0.9] }, ear: { at: [2.5, 2.6, 0], s: [0.8, 0.86, 1] }, dchin: { at: [0, 0, 1.5], s: [1.1, 1.1, 1.1] },
      lip: { at: [0, 0.87, 2.2], s: [0.86, 1, 1], d: [0, 0, -0.1] }, muzzle: { at: [0, 1.5, 2.0], s: [0.9, 1, 0.9] }, brow: { at: [0, 3.5, 2.0], s: [1, 1, 0.94] },
      hat: { at: [0, 4.2, -0.3], s: [1.07, 1.03, 1.07] }, hair: { at: [0, 3, -0.3], s: [0.98, 1, 0.98] } },
    browBlocks: [[[0.55, 3.6, 2.88], [0.5, 4.0, 2.76], [1.35, 3.95, 2.88], [1.35, 4.36, 2.7], [0.6, 3.8, 2.4], [1.35, 4.1, 2.3]],
      [[1.25, 3.95, 2.88], [1.25, 4.36, 2.7], [2.15, 3.85, 2.2], [2.5, 3.6, 1.7], [2.15, 4.2, 2.04], [1.3, 4.1, 2.3], [2.15, 3.9, 1.6]]] },
  // the other young cook (v2): lanky - a long narrow face and a long jaw, a long pointed nose, small sleepy eyes set close under
  // flat brows, a low skull cap with a fringe out from under it
  cookC: { w: 1, jowl: 0, browDark: 0.5, hair: 'fringe', mustache: null, hat: 'cap', cap: { h: 0.55, flare: 1.03, low: 4.5 }, v2: true, browHair: 1, frown: false, mouth: 'shut', noseMat: 'blush', facets: [2100, 900], hinge: [0, 1.15, -0.15], lipFull: 0.8, muzzle: -0.1,
    eye: { x: 0.98, y: 2.88, z: 1.78, r: 0.58, yaw: 0.1, iris: 0.58, poke: 0.06, lidU: 0.36, lidD: 0.55 }, browBone: [1.0, 3.6, 2.3], mouthW: 1.2,
    warp: faceWarp({ wx: [[0.3, 0.8], [1.3, 0.84], [2.5, 0.88], [3.5, 0.9], [4.6, 0.92]], chin: 1.2, chinZ: 0, top: 1.04 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [0.75, 1, 0.8] }, bulb: { at: [0, 2.0, 2.3], s: [0.7, 0.8, 0.84], d: [0, -0.06, 0] }, wing: { at: [0, 1.8, 2.3], s: [0.72, 0.85, 0.8] },
      chin: { at: [0, 0, 2], s: [0.8, 1, 0.95] }, ear: { at: [2.5, 2.6, 0], s: [0.8, 0.9, 1] }, lip: { at: [0, 0.87, 2.2], s: [0.84, 1, 1], d: [0, 0, -0.22] }, muzzle: { at: [0, 1.5, 2.0], s: [0.86, 1, 0.8], d: [0, 0, -0.06] }, cheek: { at: [0, 2, 1.4], s: [1, 1, 0.9] },
      hat: { at: [0, 4.2, -0.3], s: [1.06, 1, 1.06] }, hair: { at: [0, 3, -0.3], s: [0.98, 1, 0.98] } },
    browBlocks: [[[0.3, 3.36, 2.86], [0.28, 3.56, 2.8], [1.3, 3.4, 2.9], [1.3, 3.62, 2.8], [0.4, 3.44, 2.4], [1.3, 3.5, 2.36]],
      [[1.2, 3.4, 2.9], [1.2, 3.62, 2.8], [2.1, 3.4, 2.16], [2.44, 3.36, 1.7], [2.1, 3.62, 2.06], [1.3, 3.5, 2.36], [2.1, 3.46, 1.7]]] },
  // the head waiter (v2): fastidious - a narrow face with a pointed chin, a long thin straight nose, heavy lids, brows arched high, a
  // pencil moustache and black hair slicked back
  waiter: { w: 1, jowl: 0, hair: 'slick', mustache: 'pencil', hat: null, v2: true, browHair: 1, frown: false, mouth: 'shut', noseMat: 'blush', facets: [2100, 900], hinge: [0, 1.15, -0.15], lipFull: 0.7, muzzle: -0.1,
    stache: [[0.07, 1.36, 2.36, 0.1, 0.1], [0.55, 1.3, 2.32, 0.11, 0.1], [1.05, 1.16, 2.12, 0.08, 0.09]], stacheTip: [1.36, 1.06, 1.96],
    eye: { x: 1.06, y: 2.84, z: 1.76, r: 0.62, yaw: 0.12, iris: 0.56, poke: 0.06, lidU: 0.44, lidD: 0.55 }, browBone: [1.0, 3.8, 2.2], mouthW: 1.3,
    warp: faceWarp({ wx: [[0.3, 0.84], [1.3, 0.88], [2.5, 0.93], [3.5, 0.94], [4.6, 0.95]], chin: 1.08, chinZ: 0.04 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [0.7, 1, 0.72] }, bulb: { at: [0, 2.0, 2.3], s: [0.72, 0.8, 0.74] }, wing: { at: [0, 1.8, 2.3], s: [0.74, 0.85, 0.78] },
      chin: { at: [0, 0, 2], s: [0.66, 1, 1] }, ear: { at: [2.5, 2.6, 0], s: [0.84, 0.88, 1] }, lip: { at: [0, 0.87, 2.2], s: [0.9, 1, 1], d: [0, 0, -0.22] }, muzzle: { at: [0, 1.5, 2.0], s: [0.86, 1, 0.8], d: [0, 0, -0.06] }, brow: { at: [0, 3.5, 2.0], s: [1, 0.95, 0.92] } },
    browBlocks: [[[0.45, 3.66, 2.76], [0.42, 3.86, 2.7], [1.35, 3.96, 2.78], [1.35, 4.22, 2.66], [0.55, 3.76, 2.4], [1.35, 4.06, 2.36]],
      [[1.25, 3.96, 2.78], [1.25, 4.22, 2.66], [2.05, 3.9, 2.2], [2.44, 3.66, 1.7], [2.05, 4.12, 2.06], [1.3, 4.06, 2.36], [2.05, 3.9, 1.75]]] },
  // the big kitchen hand (v2): a brute - a long heavy unshaven jaw, a flat boxer's nose, small deep-set eyes under one low
  // black bar of eyebrow, thick ears, a bandana pulled down to the brow
  handA: { w: 1, jowl: 0.8, hair: 'none', mustache: null, hat: 'bandana', stubble: true, v2: true, browHair: 1, frown: false, mouth: 'shut', lipFull: 0.6, muzzle: -0.1, noseMat: 'blush', facets: [2100, 900],
    eye: { x: 1.02, y: 2.86, z: 1.8, r: 0.62, yaw: 0.12, iris: 0.56, poke: 0.06, lidU: 0.34, lidD: 0.55 }, hinge: [0, 1.15, -0.15], browBone: [1.0, 3.45, 2.3], mouthW: 1.5,
    warp: faceWarp({ wx: [[0.3, 1.04], [1.3, 1.02], [2.5, 0.95], [3.5, 0.93], [4.6, 0.92]], chin: 1.1, chinZ: 0 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [1.25, 1, 0.56] }, bulb: { at: [0, 2.0, 2.3], s: [1.3, 0.84, 0.7] }, wing: { at: [0, 1.8, 2.3], s: [1.22, 0.9, 0.8] }, cheek: { at: [0, 2, 1.4], s: [1, 1, 0.92] }, ear: { at: [2.5, 2.6, 0], s: [0.8, 0.84, 1], d: [-0.12, 0, 0] },
      lip: { d: [0, 0, -0.2] }, muzzle: { at: [0, 1.5, 2.0], s: [0.92, 1, 0.8], d: [0, 0, -0.06] }, chin: { d: [0, 0, -0.12] } },
    browBlocks: [[[0.12, 2.98, 3.0], [0.1, 3.5, 2.9], [1.3, 3.08, 3.04], [1.3, 3.62, 2.84], [0.3, 3.2, 2.4], [0.3, 3.5, 2.4], [1.3, 3.3, 2.3], [1.3, 3.6, 2.2]],
      [[1.2, 3.08, 3.04], [1.2, 3.62, 2.84], [2.3, 3.22, 2.02], [2.56, 3.5, 1.56], [2.2, 3.7, 1.9], [1.2, 3.3, 2.3], [1.2, 3.6, 2.2], [2.2, 3.5, 1.3]]] },
  // the bearded cook in the flat cap (v2): lean and long - a hooked nose, narrow eyes under bushy brows, a thick chevron moustache
  // over the lip and a short full beard
  handB: { w: 1, jowl: 0, hair: 'crop', mustache: 'chevron', beard: true, hat: 'cap', cap: { h: 0.8, flare: 1.16, low: 4.3, lean: 0.5 }, v2: true, browHair: 1, frown: false, mouth: 'shut', noseMat: 'blush', facets: [2100, 900], hinge: [0, 1.15, -0.15], lipFull: 0.7, muzzle: -0.1,
    stache: [[0.0, 1.52, 2.4, 0.25, 0.26], [0.6, 1.44, 2.36, 0.27, 0.26], [1.15, 1.24, 2.14, 0.2, 0.22]], stacheTip: [1.42, 1.04, 2.0],      // (it stops above the lip line, and the beard starts below the lower lip: hair that touches across the mouth is meshed into spikes)
    eye: { x: 1.06, y: 2.86, z: 1.78, r: 0.6, yaw: 0.12, iris: 0.56, poke: 0.06, lidU: 0.3, lidD: 0.55 }, browBone: [1.0, 3.5, 2.3], mouthW: 1.5,
    warp: faceWarp({ wx: [[0.3, 0.9], [1.3, 0.92], [2.5, 0.94], [3.5, 0.95], [4.6, 0.95]], chin: 1.12, chinZ: 0.04 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [0.9, 1, 0.84] }, bulb: { at: [0, 2.0, 2.3], s: [0.86, 0.95, 0.8], d: [0, -0.12, 0] }, wing: { at: [0, 1.8, 2.3], s: [0.9, 0.9, 0.8] },
      ear: { at: [2.5, 2.6, 0], s: [0.9, 0.95, 1] }, lip: { d: [0, 0, -0.2] }, muzzle: { at: [0, 1.5, 2.0], s: [0.9, 1, 0.8], d: [0, 0, -0.06] }, cheek: { at: [0, 2, 1.4], s: [1, 1, 0.9] },
      hat: { at: [0, 4.2, -0.3], s: [1.06, 1, 1.06] }, hair: { at: [0, 3, -0.3], s: [0.98, 1, 0.98] } },
    browBlocks: [[[0.26, 3.06, 2.98], [0.2, 3.5, 2.9], [1.3, 3.3, 3.0], [1.3, 3.8, 2.8], [0.3, 3.2, 2.4], [0.3, 3.5, 2.4], [1.3, 3.4, 2.3], [1.3, 3.7, 2.2]],
      [[1.2, 3.3, 3.0], [1.2, 3.8, 2.8], [2.2, 3.5, 2.0], [2.6, 3.86, 1.56], [2.0, 3.98, 2.1], [1.2, 3.4, 2.3], [1.2, 3.7, 2.2], [2.2, 3.6, 1.3]]] },
  // a woman cook: a finer jaw and brow, fuller lips, her hair tied back in a bun under the cap
  cookD: { w: 1, jowl: 0, hair: 'bun', mustache: null, hat: 'headscarf', woman: true, v2: true, browHair: 1, frown: false, mouth: 'shut', lipFull: 1.15, muzzle: -0.14, noseMat: 'blush', facets: [2100, 900], band: { front: 4.5, back: 3.9 }, soft: 0.35,
    eye: { x: 1.12, y: 2.8, z: 1.74, r: 0.6, yaw: 0.12, iris: 0.66, poke: 0.05, lidU: 0.38, lidD: 0.62 }, hinge: [0, 1.15, -0.15], browBone: [1.0, 3.8, 2.2], mouthW: 1.3,
    warp: faceWarp({ wx: [[0.3, 0.9], [1.3, 0.96], [2.5, 0.98], [3.5, 0.94], [4.6, 0.93]], chin: 0.95, chinZ: -0.06 }),
    parts: { bridge: { at: [0, 2.7, 2.3], s: [0.66, 1, 0.42] }, bulb: { at: [0, 2.0, 2.3], s: [0.7, 0.76, 0.56], d: [0, 0.12, 0] }, wing: { at: [0, 1.8, 2.3], s: [0.72, 0.8, 0.66], d: [0, 0.1, 0] },
      chin: { at: [0, 0, 2], s: [0.6, 0.9, 0.9] }, jowl: { at: [2, 0.5, 1.3], s: [1, 1.1, 0.95] }, cheek: { at: [1.5, 2.2, 1.4], s: [1.0, 1.25, 1.1] }, ear: { at: [2.5, 2.6, 0], s: [0.7, 0.72, 1], d: [-0.1, 0, 0] }, glabella: { at: [0, 3.4, 2.0], s: [0.9, 1, 0.9] },
      lip: { d: [0, 0, -0.28] }, muzzle: { at: [0, 1.5, 2.0], s: [0.8, 1, 0.8], d: [0, 0, -0.1] }, brow: { at: [0, 3.5, 2.0], s: [1, 0.9, 0.85] },
      hat: { at: [0, 4.2, -0.3], s: [1.08, 1.04, 1.08] }, hair: { at: [0, 3, -0.3], s: [0.97, 1, 0.97] } },
    browBlocks: [[[0.52, 3.68, 2.74], [0.5, 3.95, 2.66], [1.4, 3.78, 2.76], [1.4, 4.08, 2.64], [0.65, 3.82, 2.4], [1.4, 3.92, 2.36]],
      [[1.3, 3.78, 2.76], [1.3, 4.08, 2.64], [2.0, 3.7, 2.2], [2.4, 3.52, 1.7], [2.0, 3.96, 2.06], [1.35, 3.92, 2.36], [2.0, 3.76, 1.75]]] },
};
export const HEAD_SCALE = 0.66;
export const EYE = { x: 0.92, y: 2.74, z: 1.92, r: 0.43 };       // x is multiplied by the face's width
const HINGE = [0, 0.75, 0.45], JAW_OPEN = 0;        // the mouth is sculpted shut (the lips are parted by a thin slit), so closing it never makes them collide
const jl = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];        // head coordinates -> the jaw bone's own (mouth shut)
export function headRig(W = 1, F = {}) {
  const E = F.eye || EYE, HG = F.hinge || HINGE, BR = F.browBone || [1.0, 3.42, 2.2];
  const b = [
    { name: 'neck', pos: [0, -1.55, -0.2] },                                // the body's neck bone: the two meshes share it, so the neck twists smoothly
    { name: 'head', parent: 'neck', pos: [0, 1.55, 0.2] },
    { name: 'jaw', parent: 'head', pos: HG, rot: [JAW_OPEN, 0, 0] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'brow' + S, parent: 'head', pos: [s * BR[0], BR[1], BR[2]] });
    b.push({ name: 'lidU' + S, parent: 'head', pos: [s * E.x * W, E.y, E.z], rot: [0, s * (E.yaw ?? 0.1), 0] });
    b.push({ name: 'lidD' + S, parent: 'head', pos: [s * E.x * W, E.y, E.z], rot: [0, s * (E.yaw ?? 0.1), 0] });
  }
  return new Rig(b);
}
export function sculptHead(F) {
  const S = new Sculpt(headRig(F.w, F), F.v2 ? HEAD_MATS_V2 : HEAD_MATS), W = F.w, n = F.nose, J = F.jaw, C = F.chin, fat = F.jowl || 0, fem = F.woman ? 1 : 0;
  if (F.hat === 'bandana' && !F.v2) bandana(S, W);
  if (F.hat === 'headscarf' && !F.v2) bandana(S, W, 'side');
  if (F.v2) faceV2(S, F); else {
  // ---- the whole head is ONE form from chin to crown, described by its outline from the front (w) and from the side
  // (f, b). Which bone moves each part is written on the cross-sections: everything below the lip line follows the jaw.
  // Nothing is stuck on to it for cheeks, cheekbones or chin: those are all in the outline, so the face has no lumps.
  S.with({ grp: 'face', bone: 'head', mat: 'skin', k: 0.4, kc: 0.1 });
  const JW2 = 0.5 + 0.5 * J;
  // (the centre line is kept almost straight: a line that leans makes the cross-sections fan out and crease the face)
  S.loft([
    { at: [0, -0.56, 0.3], w: (1.0 + 0.1 * fat) * J, f: 1.78 + 0.1 * C, b: 0.75, n: 2.3, wt: 'jaw' },                         // under the chin
    { at: [0, -0.12, 0.27], w: (1.46 + 0.1 * fat) * J, f: 2.06 + 0.1 * C, b: 1.0, n: 2.5, wt: 'jaw' },              // the chin itself
    { at: [0, 0.45, 0.25], w: (1.86 + 0.06 * fat) * J * (1 - 0.06 * fem), f: 2.0 + 0.03 * C, b: 1.3, n: 2.6, wt: 'jaw' },               // the dip under the lower lip; the jaw line
    { at: [0, 0.98, 0.23], w: 1.98 * JW2 * W, f: 2.13, b: 1.55, n: 2.45, wt: 'jaw' },                                  // lower lip
    { at: [0, 1.22, 0.22], w: 2.04 * JW2 * W, f: 2.18, b: 1.75, n: 2.35, wt: 'head' },                                  // upper lip
    { at: [0, 1.75, 0.2], w: 2.13 * W * (0.6 + 0.4 * J), f: 2.2, b: 2.15, n: 2.25, wt: 'head' },                     // under the nose: the cheeks
    { at: [0, 2.3, 0.15], w: 2.3 * W, f: 2.18, b: 2.5, n: 2.2, wt: 'head' },                                          // cheekbones
    { at: [0, 2.85, 0.09], w: 2.35 * W, f: 2.2, b: 2.66, n: 2.2, wt: 'head' },                                        // eyes, temples
    { at: [0, 3.5, 0.02], w: 2.33 * W, f: 2.26 - 0.05 * fem, b: 2.72, n: 2.15, wt: 'head' },                          // brow
    { at: [0, 4.2, -0.06], w: 2.2 * W, f: 2.12, b: 2.62, wt: 'head' },                                                // forehead
    { at: [0, 4.92, -0.14], w: 1.7 * W, f: 1.66, b: 2.1, wt: 'head' },
    { at: [0, 5.34, -0.2], w: 0.95, f: 0.95, b: 1.25, wt: 'head' },
  ], { cap0: 0.34, cap1: 0.36, kw: 0.5 });
  // neck: shared with the body's neck bone at the bottom (its base is not scaled with the head, see finishHead)
  S.loft([
    { in: 'neck', at: [0, -0.7, 0], w: 1.06 + 0.1 * fat - 0.08 * fem, f: 1.02 + 0.1 * fat - 0.06 * fem, b: 1.08 - 0.06 * fem, wt: 'neck' },
    { in: 'neck', at: [0, 0.8, 0.05], w: 1.26 + 0.2 * fat - 0.12 * fem, f: 1.2 + 0.2 * fat - 0.08 * fem, b: 1.4 - 0.1 * fem, wt: { neck: 0.55, head: 0.45 } },
    { in: 'head', at: [0, 0.5, -0.35], w: 1.28 + 0.16 * fat - 0.12 * fem, f: 1.1, b: 1.5 - 0.1 * fem, wt: 'head' },
  ], { cap0: 0.3, cap1: 0.5, k: 0.6 });
  if (fat) S.ellipsoid(1.3 * W, 0.5, 0.95, { bone: 'jaw', at: jl(0, -0.72, 0.75), k: 0.8, kw: 0.4, weights: { jaw: 0.55, neck: 0.45 } });   // the soft fold under a heavy chin
  for (const s of [1, -1]) {
    // ear: a cupped shell with a rim and a lobe, lying close to the head
    const E = F.ear * 0.84;
    S.ellipsoid(0.3, 0.8 * E, 0.5 * E, { at: [s * 2.32 * W, 2.42, -0.12], rot: [0.12, s * -0.28, s * -0.08], k: 0.22, mat: 'blush', kc: 0.3 });
    S.ellipsoid(0.17, 0.48 * E, 0.28 * E, { at: [s * 2.6 * W, 2.5, 0.0], rot: [0.12, s * -0.38, 0], k: 0.1, mat: 'socket', kc: 0.08 }).cut();
    S.sphere(0.17 * E, { at: [s * 2.4 * W, 2.24, 0.26], k: 0.12 });
    S.arc(0.56 * E, 0.075, 2.0, { at: [s * (2.55 * W + 0.03), 2.38, -0.2], rot: [0, s * (Math.PI / 2 - 0.38), 0], k: 0.09, mat: 'blush', kc: 0.1 });     // helix: the rolled rim
  }
  // ---- lips and mouth: the lips barely stand off the face; a thin slit between them opens into a hollow with teeth and a tongue
  const JW = Math.min(1, J), lipF = 1 + 0.25 * fem;
  S.with({ bone: 'jaw', k: 0.2, mat: 'skin', kw: 0.4 });
  S.loft([{ at: jl(-0.64 * JW, 0.99, 2.07), w: 0.06, f: 0.06 }, { at: jl(-0.36 * JW, 0.9, 2.16), w: 0.14 * lipF, f: 0.15 }, { at: jl(0, 0.88, 2.22), w: 0.17 * lipF, f: 0.17 }, { at: jl(0.36 * JW, 0.9, 2.16), w: 0.14 * lipF, f: 0.15 }, { at: jl(0.64 * JW, 0.99, 2.07), w: 0.06, f: 0.06 }], { side: [0, 1, 0], mat: 'lip', k: 0.22, kc: 0.16, cap0: 0.06, cap1: 0.06 });   // lower lip: full in the middle, thin at the corners
  S.with({ bone: 'head', k: 0.18, kw: 0.3 });
  S.loft([{ at: [-0.68 * JW, 1.15, 2.17], w: 0.05, f: 0.06 }, { at: [-0.4 * JW, 1.245, 2.29], w: 0.1 * lipF, f: 0.12 }, { at: [-0.14, 1.3, 2.37], w: 0.125 * lipF, f: 0.14 }, { at: [0, 1.27, 2.39], w: 0.11 * lipF, f: 0.15 }, { at: [0.14, 1.3, 2.37], w: 0.125 * lipF, f: 0.14 }, { at: [0.4 * JW, 1.245, 2.29], w: 0.1 * lipF, f: 0.12 }, { at: [0.68 * JW, 1.15, 2.17], w: 0.05, f: 0.06 }], { side: [0, 1, 0], mat: 'lip', kc: 0.16, cap0: 0.06, cap1: 0.06 });
  S.ellipsoid(0.7 * JW, 0.062, 0.9, { at: [0, 1.085, 2.05], mat: 'mouth', k: 0.05, kc: 0.05, recolor: false }).cut();   // the line between the lips (the lips keep their own colour inside it: a soft shadow, not a black gash)
  S.ellipsoid(0.7 * JW, 0.36, 0.6, { at: [0, 1.06, 1.3], mat: 'mouth', k: 0.06, kc: 0.05 }).cut();                      // the hollow of the mouth (well behind the skin of the chin)
  S.arc(0.66 * JW, 0.15, 0.95, { at: [0, 1.4, 1.16], rot: [Math.PI / 2, 0, 0], mat: 'tooth', k: 0.03, kc: 0.02 });       // (both rows sit clear of the lip line: they only show when the mouth opens)
  S.arc(0.6 * JW, 0.12, 0.9, { bone: 'jaw', at: jl(0, 0.78, 1.16), rot: [Math.PI / 2, 0, 0], mat: 'tooth', k: 0.03, kc: 0.02 });
  S.ellipsoid(0.46 * JW, 0.12, 0.52, { bone: 'jaw', at: jl(0, 0.8, 1.22), mat: 'tongue', k: 0.05, kc: 0.05 });
  // ---- nose: a straight bridge that grows out of the brow, a modest tip, soft wings
  S.with({ bone: 'head', mat: 'skin', k: 0.3 });
  const NZ = 2.2;
  S.chain([[0, 3.25, NZ - 0.14, 0.26], [0, 2.75, NZ + 0.12 + 0.05 * n, 0.21], [0, 2.3, NZ + 0.36 + 0.12 * n, 0.22 * n]], { k: 0.34 });        // root, bony bridge, cartilage
  S.ellipsoid(0.29 * n, 0.28 * n, 0.32 * n, { at: [0, 2.04, NZ + 0.46 + 0.15 * n], mat: 'blush', kc: 0.5, k: 0.28 });        // the tip
  S.ellipsoid(0.12 * n, 0.1 * n, 0.2 * n, { at: [0, 1.82, NZ + 0.38 + 0.08 * n], k: 0.14 });                              // columella
  S.cone([0, 1.72, 2.4], [0, 1.44, 2.42], 0.05, 0.08, { k: 0.12, recolor: false }).cut();                               // philtrum
  for (const s of [1, -1]) {
    S.ellipsoid(0.16 * n, 0.18 * n, 0.28 * n, { at: [s * 0.29 * n, 1.93, NZ + 0.24 + 0.06 * n], k: 0.26, mat: 'blush', kc: 0.3 });   // wing of the nostril
    S.ellipsoid(0.07 * n, 0.05 * n, 0.12 * n, { at: [s * 0.15 * n, 1.77, NZ + 0.38 + 0.1 * n], rot: [0, 0, s * 0.35], mat: 'socket', k: 0.09, kc: 0.08 }).cut();
  }
  // ---- brows: a low bony ridge on its own bone so it can frown. The hair is painted on afterwards (finishHead) and
  // grown as strands by the shells - no sausages.
  for (const [bn, s] of [['browL', 1], ['browR', -1]]) {
    S.with({ bone: bn, mat: 'skin', k: 0.34, kw: 0.7 });
    const rr = F.ridge || 1;
    S.cone([s * -0.66, -0.17, -0.17 + 0.12 * (rr - 1)], [s * 0.72 * W, -0.22, -0.77 + 0.1 * (rr - 1)], (0.3 - 0.06 * fem) * rr, (0.28 - 0.06 * fem) * rr);      // (follows the curve of the skull, standing a finger's width proud of it)
    // sculpted eyebrows (the faceted look cannot paint them): thick and black, heaviest over the nose, with an angry kink
    if (F.browHair) { const q = F.browHair, lift = (1 - q) * 0.1; S.chain([[s * -0.74, -0.06 + lift * 2, 0.2, 0.2 * q], [s * -0.2, 0.2 * q + lift, 0.14, 0.26 * q], [s * 0.42, 0.22 * q + lift, -0.2, 0.2 * q], [s * 0.95 * W, -0.05, -0.72, 0.09 * q]], { mat: 'hair', k: 0.05, kc: 0.04 }); }
  }
  // ---- eyes: socket, then real lids - wedges of a sphere around the eyeball on bones that turn about its centre
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const ex = s * EYE.x * W, R = EYE.r;
    S.with({ bone: 'head' }).sphere(R + 0.03, { at: [ex, EYE.y, EYE.z], mat: 'socket', k: 0.08, kc: 0.16 }).cut();
    S.lid(R + 0.07, 0.24, true, { bone: 'lidU' + L, mat: 'skin', k: 0.09, kc: 0.1, kw: 0.3 });
    S.lid(R + 0.055, 0.5, false, { bone: 'lidD' + L, mat: 'skin', k: 0.08, kc: 0.1, kw: 0.2 });
  }
  }

  // ---- hair
  S.with({ grp: 'hair', bone: 'head', mat: 'hair', k: 0.2, kc: 0.08 });
  if (F.hair === 'side' && F.v2) {
    // version 2: black hair in chiselled blocks - a cap over the back of the skull, a sideburn in front of each ear, a fringe
    // with a peak under the hat band, and stiff curls standing out behind the ears
    const mir = (pts, s) => pts.map(([x, y, z]) => [s * x, y, z]); S.with({ k: 0.04, kc: 0.04 });
    const back = (y, k, dz = 0) => [[2.62 * k, y, -0.1], [-2.62 * k, y, -0.1], [2.78 * k, y, -0.9], [-2.78 * k, y, -0.9], [1.85 * k, y, -2.7 * k + dz], [-1.85 * k, y, -2.7 * k + dz], [0, y, -3.12 * k + dz], [1.5, y, 0], [-1.5, y, 0]];
    S.hull([...back(4.9, 0.97), ...back(3.0, 1.05)]); S.hull([...back(3.0, 1.05), ...back(1.5, 0.9, 0.2)], { k: 0.1 });
    for (const s of [1, -1]) {
      S.hull(mir([[2.46, 4.75, 1.42], [2.8, 4.75, 0.1], [2.92, 3.1, 0.36], [2.76, 3.3, 1.42], [2.84, 1.85, 0.62], [2.72, 2.2, 1.16], [2.1, 4.7, 0.5], [2.2, 2.4, 0.4]], s));        // sideburn
      S.hull(mir([[0, 4.12, 2.46], [0.85, 4.46, 2.36], [0, 4.9, 2.34], [0.85, 4.9, 2.28], [0, 4.5, 1.8], [0.8, 4.6, 1.8]], s));                                           // the peak of the fringe
      S.hull(mir([[0.8, 4.46, 2.38], [0.8, 4.9, 2.3], [1.62, 4.3, 2.14], [1.62, 4.9, 2.04], [2.5, 4.42, 1.2], [2.5, 4.9, 1.15], [0.8, 4.7, 1.8], [2.2, 4.7, 0.6]], s));       // ... and its sides, down to the temples
      const tuft = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map((v) => v / l), u0 = Math.abs(t[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]; let u = [t[1] * u0[2] - t[2] * u0[1], t[2] * u0[0] - t[0] * u0[2], t[0] * u0[1] - t[1] * u0[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
        S.with({ k: 0.16 }); const pts = [b]; for (let i = 0; i < 3; i++) { const c = Math.cos(i * 2.094 + a[1]), sn = Math.sin(i * 2.094 + a[1]); pts.push([a[0] + (u[0] * c + w[0] * sn) * r, a[1] + (u[1] * c + w[1] * sn) * r, a[2] + (u[2] * c + w[2] * sn) * r]); } S.hull(mir(pts, s)); };
      for (const [a, b, r] of F.tufts || [[[2.4, 4.2, -0.9], [3.9, 4.75, -1.1], 0.6], [[2.5, 3.2, -1.3], [4.1, 3.3, -1.7], 0.7], [[2.3, 2.2, -1.5], [3.8, 1.75, -1.9], 0.7], [[1.6, 1.6, -1.9], [2.5, 0.75, -2.9], 0.65]]) tuft(a, b, r);
    }
    S.with({ k: 0.2, kc: 0.08 });
  }
  else if (F.hair === 'side') S.ellipsoid(2.46 * W, 1.62, 2.6, { at: [0, 2.6, -0.62] });
  if (F.curls && !F.v2) for (const s of [1, -1]) { S.sphere(0.62, { at: [s * 2.25 * W, 1.75, -1.0], k: 0.12 }); S.sphere(0.56, { at: [s * 1.7 * W, 1.25, -2.0], k: 0.12 }); S.sphere(0.5, { at: [s * 0.6, 1.1, -2.6], k: 0.12 }); }      // black curls spilling out under the hat
  if (F.sideburns) for (const s of [1, -1]) S.loft([{ at: [s * 2.34 * W, 3.5, 0.3], w: 0.3, f: 0.16 }, { at: [s * 2.36 * W, 2.7, 0.42], w: 0.26, f: 0.15 }, { at: [s * 2.3 * W, 2.05, 0.5], w: 0.2, f: 0.13 }], { side: [0, 0, 1], k: 0.08, cap0: 0.1, cap1: 0.15 });       // a narrow strip right in front of the ear
  else if ((F.hair === 'bun' || F.hair === 'crop' || F.hair === 'fringe' || F.hair === 'slick') && F.v2) {
    // version 2: dark hair parted in the middle and drawn back under the scarf - two planes across the forehead, a lock in
    // front of each ear, the back of the head below the cloth, and a faceted bun
    const TP = faceXform(F), HH = (pts, o) => S.hull(TP ? pts.map((p) => TP(p, 'hair')) : pts, o), mir = (pts, s) => pts.map(([x, y, z]) => [s * x, y, z]); S.with({ k: 0.04, kc: 0.04 });
    const back = (y, k, dz = 0) => [[2.62 * k, y, -0.1], [-2.62 * k, y, -0.1], [2.78 * k, y, -0.9], [-2.78 * k, y, -0.9], [1.85 * k, y, -2.7 * k + dz], [-1.85 * k, y, -2.7 * k + dz], [0, y, -3.12 * k + dz], [1.5, y, 0], [-1.5, y, 0]];
    // (crop: a man's short hair showing below his bandana - the back of the head and a short sideburn)
    if (F.hair === 'slick') {       // no hat: hair combed straight back off the forehead in a few hard planes, a quiff standing over the brow, short at the sides
      const ring = (y, xz) => { const out = []; for (const [x, z, dy = 0] of xz) { out.push([x, y + dy, z]); if (x > 0) out.push([-x, y + dy, z]); } return out; };
      const a = ring(4.5, [[0, 2.34], [1.5, 2.12, -0.1], [2.5, 0.95, -0.6], [2.7, -0.65, -1.0], [1.8, -2.56, -1.3], [0, -3.02, -1.4]]), b = ring(5.1, [[0, 2.2], [1.5, 1.9], [2.44, 0.7], [2.5, -0.7], [1.66, -2.44], [0, -2.9]]), c = ring(5.84, [[0, 1.5], [1.4, 1.05], [1.92, -0.3], [1.4, -1.8], [0, -2.24]]);
      HH([...a, ...b]); HH([...b, ...c]); HH([...c, [0, 6.14, 0.3], [0.7, 6.1, -0.4], [-0.7, 6.1, -0.4], [0, 6.04, -1.2]]);
      HH([[0, 4.42, 2.5], [1.3, 4.36, 2.3], [-1.3, 4.36, 2.3], [0.2, 5.5, 2.5], [1.4, 5.3, 2.0], [-1.2, 5.3, 2.1], [0.1, 6.2, 1.0], [1.3, 5.9, 0.6], [-1.2, 5.9, 0.7], [0, 5.0, 1.2]]);
      HH([...back(3.3, 1.02), ...back(2.2, 0.94, 0.15)], { k: 0.1 }); for (const s of [1, -1]) HH(mir([[2.46, 4.2, 1.3], [2.74, 4.2, 0.2], [2.8, 3.1, 0.4], [2.62, 3.0, 1.0], [2.2, 3.9, 0.5], [2.3, 3.2, 0.5]], s));
    } else
    if (F.hair === 'crop' || F.hair === 'fringe') { HH([...back(4.0, 0.99), ...back(2.9, 1.02)]); HH([...back(2.9, 1.02), ...back(2.1, 0.94, 0.15)], { k: 0.1 }); for (const s of [1, -1]) HH(mir([[2.5, 4.0, 1.3], [2.78, 4.0, 0.2], [2.84, 2.9, 0.4], [2.66, 2.8, 1.0], [2.2, 3.6, 0.5], [2.3, 3.0, 0.5]], s));
      if (F.hair === 'fringe') for (const s of [1, -1]) HH(mir([[0, 3.96, 2.44], [0, 4.5, 2.36], [1.5, 3.86, 2.26], [1.5, 4.5, 2.1], [2.5, 3.9, 1.1], [2.54, 4.4, 0.95], [0.8, 4.3, 1.8], [2.2, 4.2, 0.6]], s)); }       // (and a fringe out from under the cap)
    else {
    HH([...back(4.0, 0.99), ...back(2.7, 1.03)]); HH([...back(2.7, 1.03), ...back(1.6, 0.9, 0.2)], { k: 0.1 });
    for (const s of [1, -1]) {
      HH(mir([[0, 4.14, 2.42], [0, 4.6, 2.34], [1.5, 4.0, 2.24], [1.5, 4.6, 2.08], [2.52, 3.6, 1.1], [2.56, 4.5, 0.95], [0.8, 4.3, 1.8], [2.2, 4.2, 0.6]], s));
      HH(mir([[2.5, 3.7, 1.2], [2.78, 3.7, 0.2], [2.84, 2.5, 0.4], [2.66, 2.4, 1.08], [2.72, 1.8, 0.7], [2.2, 3.5, 0.5], [2.3, 2.4, 0.5]], s));
    }
    { const c = F.bun || [0, 3.0, -3.55, 1.05], g = 1.618, pts = []; for (const [a, b] of [[1, g], [-1, g], [1, -g], [-1, -g]]) pts.push([0, a, b], [a, b, 0], [b, 0, a]);
      HH(pts.map(([x, y, z]) => [c[0] + x * c[3] / 1.902, c[1] + y * c[3] / 1.902, c[2] + z * c[3] * 0.9 / 1.902])); }
    }
    S.with({ k: 0.2, kc: 0.08 });
  } else if (F.hair === 'bun') {
    S.ellipsoid(2.5 * W, 2.1, 2.62, { at: [0, 2.75, -0.5] });            // drawn back over the ears...
    S.ellipsoid(1.25, 1.2, 1.15, { at: [0, 3.6, -3.2], k: 0.3 });        // ...into a big round bun at the back of her head
    for (const s of [1, -1]) S.ellipsoid(0.5, 1.3, 1.15, { at: [s * 2.14 * W, 3.05, 0.5], rot: [0.25, 0, 0], k: 0.15 });       // dark hair framing her face below the scarf
    S.ellipsoid(1.9 * W, 0.42, 0.55, { at: [0, 4.02, 1.72], rot: [-0.3, 0, 0], k: 0.15 });                                    // ... and across the top of her forehead
  } else if (F.hair === 'slick') {
    S.ellipsoid(2.44 * W, 2.32, 2.6, { at: [0, 3.74, -0.62] });        // (the hairline sits above the brow ridge)
    S.ellipsoid(1.5, 0.5, 0.95, { at: [0.3, 4.95, 1.0], rot: [0.3, 0, 0.1], k: 0.4 });           // the quiff
  }
  // a moustache lies flat on the lip: a low relief, the strands come from the shells
  if (F.beard && !F.v2) {      // a short full beard: chin, jaw line and up to the sideburns (it rides on the jaw)
    S.with({ bone: 'jaw', k: 0.14 });
    S.ellipsoid(1.3 * J, 0.82, 0.75, { at: jl(0, -0.05, 1.7) });
    for (const s of [1, -1]) { S.ellipsoid(0.5, 0.95, 1.0, { at: jl(s * 1.5 * J, 0.45, 1.05), rot: [0.3, 0, s * -0.25] }); S.ellipsoid(0.34, 0.8, 0.6, { at: jl(s * 2.0 * J * W, 1.55, 0.55), weights: { head: 1 } }); }
    S.with({ bone: 'head', k: 0.2 });
  }
  if (F.v2) { /* (the v2 face sculpts its own moustache) */ } else if (F.mustache === 'handlebar' && F.mustacheBig) {
    // a great black handlebar: it hides the whole upper lip, sweeps out past the cheeks and curls up at the ends
    for (const s of [1, -1]) S.chain([[s * 0.14, 1.7, 2.5, 0.3], [s * 0.8, 1.56, 2.46, 0.36], [s * 1.55, 1.34, 2.2, 0.33], [s * 2.15, 1.4, 1.86, 0.22], [s * 2.5, 1.78, 1.66, 0.11]], { k: 0.08 });
  } else if (F.mustache === 'handlebar') {
    for (const s of [1, -1]) S.chain([[s * 0.1, 1.58, 2.38, 0.19], [s * 0.7, 1.48, 2.3, 0.2], [s * 1.3, 1.4, 2.08, 0.16], [s * 1.72, 1.56, 1.86, 0.1], [s * 1.9, 1.82, 1.74, 0.05]], { k: 0.08 });
  } else if (F.mustache === 'chevron') {
    for (const s of [1, -1]) S.chain([[s * 0.1, 1.58, 2.38, 0.18], [s * 0.62, 1.44, 2.28, 0.17], [s * 1.06, 1.24, 2.06, 0.1]], { k: 0.08 });
  } else if (F.mustache === 'pencil') {
    for (const s of [1, -1]) S.chain([[s * 0.12, 1.56, 2.38, 0.115], [s * 0.6, 1.48, 2.3, 0.11], [s * 1.0, 1.42, 2.12, 0.06]], { k: 0.06 });
  }
  if (!F.v2) S.detail('hair', (x, y, z) => Math.sin(Math.atan2(z + 0.3, x) * 26 + y * 1.5 + noise3(x, y, z) * 2) * 0.03 * Math.min(1, Math.max(0, 1.6 - z) + (y > 4 ? 1 : 0)), 0.2);

  // ---- hats
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.3, kc: 0.06 });
  if (F.hat === 'toque') {
    const HY = F.hatY || 0;                  // (version 2 wears it higher: a forehead and a fringe show under the band)
    S.cyl(0.95, 2.5 * W, 0.3, { at: [0, 4.98 + HY, -0.28] });
    S.ellipsoid(2.95 * W, 2.2 * F.tall, 2.95, { at: [0, 5.7 + HY + 1.9 * F.tall, -0.28], k: 0.3 });
    if (F.tall > 1.4) { S.cyl(1.6 * F.tall, 2.55 * W, 0.4, { at: [0, 6.2 + HY + 0.9 * F.tall, -0.28], k: 0.5 }); S.ellipsoid(3.1 * W, 1.25, 3.1, { at: [0, 6.6 + HY + 2.6 * F.tall, -0.34], rot: [0.06, 0, 0.05], k: 0.5 }); }     // a tall straight column with a puffed crown
    S.detail('hat', (x, y, z) => (y > 5.6 + HY ? Math.cos(Math.atan2(z, x) * 9) * 0.15 * Math.min(1, (y - 5.6 - HY) / 1.5) : 0), 0.4);
  } else if (F.hat === 'cap' && !F.v2) {
    S.cyl(0.8, 2.5 * W, 0.32, { at: [0, 4.82, -0.28] });
    S.ellipsoid(2.46 * W, 0.75, 2.5, { at: [0, 5.48, -0.28], k: 0.3 });
  }
  if (F.v2 && (F.hat === 'bandana' || F.hat === 'headscarf')) bandanaV2(S, F);
  if (F.v2 && F.hat === 'cap') capV2(S, F);
  S.finish();
  { const E = F.eye || EYE;
    // (version 2: the white of the eye is sculpted; the game's glossy eye is a small ball set forward in it, so that only its iris shows)
    const ri = E.iris ? E.r * E.iris : E.r * (E.ball ?? 1), d = E.iris ? E.r - ri + (E.poke ?? 0.05) : 0;
    S.extra = { mouth: !!F.v2, eyes: [1, -1].map((s) => { const yaw = s * (E.yaw ?? 0.1); return { pos: [s * E.x * W + Math.sin(yaw) * d, E.y, E.z + Math.cos(yaw) * d], r: ri, rot: [0, yaw, 0], s }; }) }; }
  return S;
}
// ------------------------------------------------------------------------------------------------ FACE, version 2
// The storybook face is built for FACETS: every big form a sculptor would block in is its own volume with a fairly tight
// blend, so the flat polygons find real edges to sit on (brow ridge over deep sockets, cheekbone planes, a bulbous nose
// with a bridge, a tip and two wings, nostrils cut from below, jowls and a strong chin, a volumetric moustache of locks,
// eyebrows of locks). The mouth hangs open a crack at rest on a jaw hinged near the ear, so a shout really opens it.
// F.eye / F.hinge / F.browBone move the rig; everything here is in the large sculpting units (finishHead shrinks it).
function faceV2(S, F) {
  const W = F.w, fat = F.jowl || 0, E = F.eye, BB = F.browBone, fem = F.woman ? 1 : 0;
  // ---- helpers: a chiselled block from points; the same block on both sides; a band between two outlines of the skull
  // (the chef is the master sculpt: every number below is his. Another face changes it through F.parts - a scale / shift of
  // one named part about a pivot - and F.warp, the proportions of the whole head; with neither, nothing is touched.)
  const TP = faceXform(F), wp = TP ? (pts) => pts.map((p) => TP(p, part)) : (pts) => pts, A = TP ? (p) => TP(p, part) : (p) => p;
  const Z = (v, i) => { const q = F.parts && F.parts[part]; return q && q.s ? v * q.s[i] : v; };
  let part = 'skull';
  const H = (pts, o) => S.hull(wp(pts), o);
  const mir = (pts, s) => pts.map(([x, y, z]) => [s * x, y, z]);
  const sym = (pts, o) => { for (const s of [1, -1]) H(mir(pts, s), typeof o === 'function' ? o(s) : o); };
  const ring = (y, xz) => { const out = []; for (const [x, z, dy = 0] of xz) { out.push([x, y + dy, z]); if (x > 0) out.push([-x, y + dy, z]); } return out; };
  S.with({ grp: 'face', bone: 'head', mat: 'skin', k: 0.05, kc: 0.05, kw: 0.5 });
  // ---- the skull, cut like a block of wood: seven outlines from under the chin to the crown, a flat-sided band between
  // each pair. Every band is a plane a painter would name: forehead, temple, cheek, the side of the jaw, the chin.
  const R = [
    ring(-0.45, [[0, 2.12], [1.2, 1.96], [1.75, 1.15], [1.25, 0.1], [0, -0.3]]),                                  // under the chin
    ring(0.3, [[0, 2.28], [1.35, 2.14], [2.3, 1.4], [2.6, 0.15], [1.4, -0.9], [0, -1.2]]),                      // the jaw line: wide and square
    ring(1.3, [[0, 2.22], [1.2, 2.1], [2.2, 1.5], [2.6, 0.45], [2.45, -0.5], [1.5, -1.8], [0, -2.1]]),          // mouth
    ring(2.5, [[0, 2.12], [1.25, 2.18], [2.2, 1.62], [2.66, 0.6], [2.62, -0.6], [1.7, -2.3], [0, -2.7]]),         // cheekbones
    ring(3.5, [[0, 2.34], [1.5, 2.14], [2.5, 0.95], [2.6, -0.6], [1.7, -2.45], [0, -2.9]]),                       // brow
    ring(4.55, [[0, 2.2], [1.45, 1.95], [2.36, 0.75], [2.46, -0.7], [1.6, -2.4], [0, -2.85]]),                    // top of the forehead
    ring(5.7, [[0, 1.3], [1.3, 0.9], [1.8, -0.3], [1.3, -1.7], [0, -2.1]]),                                       // crown (under the hat)
  ];
  for (let i = 0; i < R.length - 1; i++) H([...R[i], ...R[i + 1]]);
  // neck (exactly as version 1: the body's collar is built round it)
  S.loft([
    { in: 'neck', at: [0, -0.7, 0], w: 1.06 + 0.1 * fat - 0.08 * fem, f: 1.02 + 0.1 * fat - 0.06 * fem, b: 1.08 - 0.06 * fem, wt: 'neck' },
    { in: 'neck', at: [0, 0.8, 0.05], w: 1.26 + 0.2 * fat - 0.14 * fem, f: 1.2 + 0.2 * fat - 0.1 * fem, b: 1.4 - 0.1 * fem, wt: { neck: 0.55, head: 0.45 } },
    { in: 'head', at: [0, 0.5, -0.35], w: 1.28 + 0.16 * fat - 0.14 * fem, f: 1.1, b: 1.5 - 0.1 * fem, wt: 'head' },
  ], { cap0: 0.3, cap1: 0.5, k: 0.5 });
  if (F.dchin) { part = 'dchin'; H([[1.7, 0.2, 1.7], [-1.7, 0.2, 1.7], [2.0, -0.35, 0.9], [-2.0, -0.35, 0.9], [0, -0.2, 2.2], [0, -0.85, 1.8], [1.2, -0.9, 0.9], [-1.2, -0.9, 0.9], [1.0, 0.1, 0.5], [-1.0, 0.1, 0.5]]); part = 'skull'; }      // a double chin: the soft fold from jowl to jowl
  // ---- big forms on top of it
  part = 'chin';
  H([[0.9, 0.4, 2.44], [-0.9, 0.4, 2.44], [1.1, 0.02, 2.66], [-1.1, 0.02, 2.66], [0.95, -0.38, 2.5], [-0.95, -0.38, 2.5], [0.7, -0.52, 1.5], [-0.7, -0.52, 1.5], [1.15, 0.3, 1.6], [-1.15, 0.3, 1.6]]);      // the chin: a square block
  part = 'jowl';
  sym([[1.5, 1.0, 2.06], [2.44, 1.0, 1.34], [2.68, 0.55, 0.75], [2.4, 0.12, 1.34], [1.62, 0.1, 2.04], [2.16, 0.55, 1.82], [1.6, 0.5, 0.7]], F.soft ? { k: F.soft } : undefined);                 // jowl
  part = 'cheek';
  sym([[0.72, 2.42, 2.36], [2.2, 2.62, 1.72], [1.52, 2.14, 2.42], [2.38, 1.7, 1.5], [1.3, 1.42, 2.3], [0.76, 1.72, 2.46], [1.3, 2.0, 1.4]], F.soft ? { k: F.soft } : undefined);                  // cheek (F.soft: a rounder blend - a full, smooth cheek instead of a carved one): a ridge under the eye, a point on the cheekbone, planes falling away from it
  // ---- eye sockets: a deep recess with flat walls under the brow
  part = 'eye';
  sym([[0.4, 3.3, 2.9], [0.42, 2.42, 2.9], [1.12, 2.26, 2.9], [1.92, 2.46, 2.6], [2.02, 3.2, 2.6], [1.1, 3.4, 2.9], [0.62, 3.1, 1.86], [0.64, 2.6, 1.86], [1.12, 2.5, 1.86], [1.7, 2.62, 1.8], [1.74, 3.05, 1.8]], { mat: 'socket', k: 0.04, kc: 0.2 });
  for (const p of S.prims.slice(-2)) p.op = 1;
  // ---- ears: big, standing off the head; a flat shell with the bowl cut out of its front
  part = 'ear';
  for (const s of [1, -1]) {
    H(mir([[2.5, 3.36, 0.5], [3.4, 3.66, -0.2], [3.72, 2.9, -0.4], [3.4, 1.98, -0.24], [2.62, 1.6, 0.36], [2.5, 3.2, -0.7], [2.5, 1.9, -0.6], [3.3, 2.8, -0.75]], s), { mat: 'blush', kc: 0.12 });
    S.ellipsoid(Z(0.2, 0), Z(0.58, 1), Z(0.4, 2), { at: A([s * 3.12, 2.74, 0.08]), rot: [0.1, s * -0.75, s * -0.12], k: 0.05, mat: 'socket', kc: 0.06 }).cut();
  }
  // ---- mouth: the lips are parted a crack at rest and the top teeth show; behind them a dark mouth, two rows of teeth and
  // a tongue. The jaw is hinged near the ear, so a shout drops the lower lip, the lower teeth and (half way) the tongue.
  part = 'lip';
  if (F.mouth === 'shut') {
    // a shut mouth (everyone but the chef, whose moustache hides his upper lip): a full lower lip on the jaw, an upper lip with a
    // dip in the middle and the block of the muzzle above it on the head, and only a dark line between them at the lip line (y 0.92)
    const L = F.lipFull ?? 1, mz = F.muzzle ?? 0;
    H([[0.62, 0.81, 2.56], [-0.62, 0.81, 2.56], [1.2, 0.83, 2.14], [-1.2, 0.83, 2.14], [0.7, 0.54 - 0.1 * L, 2.56 + 0.06 * L], [-0.7, 0.54 - 0.1 * L, 2.56 + 0.06 * L], [1.16, 0.56, 2.14], [-1.16, 0.56, 2.14], [0.9, 0.81, 2.3], [-0.9, 0.81, 2.3], [0.6, 0.4, 2.1], [-0.6, 0.4, 2.1]], { mat: 'lip', kc: 0.1 });      // lower lip
    S.with({ grp: 'lipU' });
    H([[0, 0.95, 2.58], [0.66, 0.94, 2.52], [-0.66, 0.94, 2.52], [1.24, 0.94, 2.14], [-1.24, 0.94, 2.14], [0, 1.22 + 0.08 * L, 2.62], [0.36, 1.3 + 0.1 * L, 2.6], [-0.36, 1.3 + 0.1 * L, 2.6], [1.12, 1.16, 2.16], [-1.12, 1.16, 2.16], [0.6, 1.1, 2.1], [-0.6, 1.1, 2.1]], { mat: 'lip', kc: 0.1 });      // upper lip: its lower edge level, so a shout bares an even row of teeth
    part = 'muzzle';
    H([[0.4, 1.3, 2.56 + mz], [-0.4, 1.3, 2.56 + mz], [1.3, 1.12, 2.16], [-1.3, 1.12, 2.16], [0.34, 1.86, 2.6 + mz], [-0.34, 1.86, 2.6 + mz], [1.42, 1.9, 2.2], [-1.42, 1.9, 2.2], [0.8, 1.4, 1.9], [-0.8, 1.4, 1.9], [0.8, 1.8, 1.9], [-0.8, 1.8, 1.9]], { mat: 'skin' });      // the muzzle: two planes falling away from the philtrum
    S.with({ grp: 'face' }); part = 'lip';
    S.box(Z(1.14, 0), 0.065, 0.8, 0.02, { at: A([0, 0.875, 2.3]), mat: 'mouth', k: 0.02, kc: 0.03 }).cut();                // the line between the lips (y 0.81 .. 0.94)
  } else {
  H([[0.7, 0.64, 2.54], [-0.7, 0.64, 2.54], [1.26, 0.78, 2.12], [-1.26, 0.78, 2.12], [0.74, 0.32, 2.52], [-0.74, 0.32, 2.52], [1.22, 0.46, 2.14], [-1.22, 0.46, 2.14], [1.0, 0.64, 2.26], [-1.0, 0.64, 2.26], [0.6, 0.35, 2.1], [-0.6, 0.35, 2.1]], { mat: 'lip', kc: 0.1 });      // lower lip
  S.box(1.26, 0.38, 0.8, 0.03, { at: [0, 1.02, 2.3], mat: 'mouth', k: 0.03, kc: 0.04 }).cut();                           // the parted lips: he grits his teeth
  }
  part = 'mouth';
  S.ellipsoid(Z(1.24, 0), 0.62, 0.85, { at: [0, 1.0, 1.3], mat: 'mouth', k: 0.05, kc: 0.05 }).cut();                           // the hollow of the mouth
  S.with({ grp: 'teethU', mat: 'tooth', k: 0.02, kc: 0.02 });
  { const row = (y0, y1, zf, w, th) => { const a = [[0, zf], [w * 0.42, zf - 0.02], [w * 0.8, zf - 0.15], [w, zf - 0.36]];       // a row of teeth: flat pieces round the arch
    H([[-a[1][0], y0, a[1][1]], [a[1][0], y0, a[1][1]], [-a[1][0], y1, a[1][1]], [a[1][0], y1, a[1][1]], [-a[1][0], y0, a[1][1] - th], [a[1][0], y0, a[1][1] - th], [-a[1][0], y1, a[1][1] - th], [a[1][0], y1, a[1][1] - th]]);
    for (const s of [1, -1]) for (let i = 1; i < 3; i++) H(mir([[a[i][0], y0, a[i][1]], [a[i][0], y1, a[i][1]], [a[i + 1][0], y0, a[i + 1][1]], [a[i + 1][0], y1, a[i + 1][1]], [a[i][0] - 0.02, y0, a[i][1] - th], [a[i][0] - 0.02, y1, a[i][1] - th], [a[i + 1][0] - th, y0, a[i + 1][1] - 0.04], [a[i + 1][0] - th, y1, a[i + 1][1] - 0.04]], s)); };
    const lw = F.parts && F.parts.lip && F.parts.lip.s ? F.parts.lip.s[0] : 1;      // (a small mouth has a small arch of teeth)
    // (a shut mouth: one straight bar of top teeth, hidden by the pressed lips and bared evenly by a shout. It stands in the middle of
    // the hollow, a quarter of a unit clear of the front wall and the floor - where the mesher ties teeth to the jaw they tear into fangs)
    if (F.mouth === 'shut') { const tw = 0.5 * lw, tb = tw - 0.18; H([[tw, 0.78, 1.75], [-tw, 0.78, 1.75], [tw, 1.42, 1.75], [-tw, 1.42, 1.75], [tb, 0.78, 1.55], [-tb, 0.78, 1.55], [tb, 1.42, 1.55], [-tb, 1.42, 1.55]]); } else      // (it ends well inside the corners of the mouth, its ends turned away from the lens)       // (hidden by the pressed lips, a shout bares an even row. Set back: a cell clear of the lower lip, or the mesher ties them to it and they tear into fangs)
    row(1.0, 1.52, 2.18, 1.14, 0.2);
    S.with({ grp: 'teethL' });
    if (F.mouth !== 'shut')       // (no bottom row on a shut mouth: it would sit in the floor of the mouth)
    row(0.38, 0.84, 2.14, 1.06, 0.2);
  }
  S.with({ grp: 'face', mat: 'skin', k: 0.05, kc: 0.05 });
  H([[0.55, 0.78, 1.66], [-0.55, 0.78, 1.66], [0.34, 0.98, 1.4], [-0.34, 0.98, 1.4], [0.6, 0.78, 0.9], [-0.6, 0.78, 0.9], [0.45, 0.4, 1.66], [-0.45, 0.4, 1.66], [0.45, 0.4, 0.9], [-0.45, 0.4, 0.9]], { mat: 'tongue', k: 0.03, kc: 0.03 });
  // ---- nose: a wedge of a bridge with a flat top and two side planes, a big bulb cut in facets, two wings, nostrils from below
  part = 'bridge';
  H([[0.24, 3.24, 2.66], [-0.24, 3.24, 2.66], [0.4, 2.5, 3.56], [-0.4, 2.5, 3.56], [0.6, 3.2, 2.15], [-0.6, 3.2, 2.15], [0.95, 2.3, 2.3], [-0.95, 2.3, 2.3], [0, 3.2, 1.9], [0, 2.2, 1.9]], { kc: 0.12 });
  S.with({ mat: F.noseMat || 'nose', kc: 0.06 }); part = 'bulb';
  H([[0, 1.98, 4.2], [0.46, 2.56, 3.62], [-0.46, 2.56, 3.62], [0.8, 2.06, 3.56], [-0.8, 2.06, 3.56], [0.42, 1.5, 3.9], [-0.42, 1.5, 3.9], [0.44, 1.4, 3.05], [-0.44, 1.4, 3.05], [0.55, 2.1, 2.5], [-0.55, 2.1, 2.5]]);      // the bulb
  part = 'wing';
  sym([[0.62, 2.26, 3.1], [1.2, 2.02, 2.82], [1.18, 1.56, 2.84], [0.62, 1.42, 3.08], [0.66, 2.34, 2.3], [1.2, 1.9, 2.25], [0.6, 1.42, 2.3]]);                                                                 // wings
  part = 'bulb';
  for (const s of [1, -1]) S.ellipsoid(Z(0.19, 0), Z(0.12, 1), Z(0.24, 2), { at: A([s * 0.52, 1.4, 3.12]), rot: [0.3, 0, s * 0.3], mat: 'mouth', k: 0.03, kc: 0.03 }).cut();                                                    // nostrils
  S.with({ mat: 'skin', kc: 0.05 });
  // ---- brow: the block between the brows, then on each brow bone a heavy ridge that overhangs the eye
  part = 'glabella';
  H([[0.34, 3.08, 2.64], [-0.34, 3.08, 2.64], [0.4, 3.66, 2.52], [-0.4, 3.66, 2.52], [0.3, 3.0, 2.0], [-0.3, 3.0, 2.0], [0.3, 3.7, 2.0], [-0.3, 3.7, 2.0]]);
  if (F.frown !== false)
  sym([[0.07, 3.2, 2.74], [0.3, 3.24, 2.66], [0.1, 3.98, 2.62], [0.34, 3.92, 2.5], [0.2, 3.6, 2.2]]);                    // two frown lines
  for (const [bn, s] of [['browL', 1], ['browR', -1]]) {
    const loc = (pts) => wp(pts).map(([x, y, z]) => [s * (x - BB[0]), y - BB[1], z - BB[2]]);        // head coordinates -> the brow bone's own
    const HL = (pts, o) => S.hull(loc(pts), o); part = 'brow';
    S.with({ bone: bn, mat: 'skin', k: 0.04, kc: 0.04, kw: 0.6 });
    HL([[0.22, 3.06, 2.72], [0.22, 3.6, 2.62], [1.2, 3.2, 2.74], [1.2, 3.78, 2.5], [2.36, 3.4, 1.56], [2.3, 3.9, 1.4], [0.22, 3.2, 2.0], [0.22, 3.7, 2.0], [2.2, 3.4, 0.9], [2.2, 3.84, 0.9]]);
    // eyebrows: two thick black blocks - the inner one low and heavy against the nose, the outer one a wedge rising to a point
    if (F.browBlocks) { S.with({ mat: 'hair', k: 0.03, kc: 0.03 }); part = 'browHair'; for (const b of F.browBlocks) HL(b); }      // (another face: its own eyebrows, block by block)
    else if (F.browHair) {
      S.with({ mat: 'hair', k: 0.03, kc: 0.03 });
      HL([[0.22, 2.9, 3.06], [0.12, 3.66, 2.94], [1.26, 3.2, 3.08], [1.2, 4.1, 2.8], [0.3, 3.2, 2.4], [0.3, 3.62, 2.4], [1.25, 3.4, 2.3], [1.25, 3.9, 2.2]]);
      HL([[1.14, 3.18, 3.08], [1.1, 4.1, 2.8], [2.2, 3.6, 1.98], [2.7, 4.2, 1.5], [1.9, 4.32, 2.16], [1.2, 3.4, 2.3], [1.2, 3.9, 2.2], [2.2, 3.8, 1.2]]);
    }
  }
  // ---- eyes: a big white eyeball SCULPTED into the head (flat facets, so the whites read from across the kitchen); the
  // game only adds the small dark iris with its highlight. Thick lids on bones that turn about the eyeball's centre.
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const ex = s * E.x * W, Re = E.r;
    S.with({ bone: 'head' }).sphere(Re, { at: [ex, E.y, E.z], mat: 'eyewhite', k: 0.02, kc: 0.02 }); part = 'eye';
    if (F.bag !== false)
    H(mir([[0.5, 2.52, 2.3], [1.75, 2.6, 2.1], [1.15, 2.38, 2.48], [0.6, 2.2, 2.3], [1.7, 2.3, 2.1], [1.1, 2.3, 1.8]], s), { mat: 'skin', k: 0.04 });          // the bag under the eye
    const lk = TP ? Re / 0.8 * (E.lidT ?? 1) : 1;
    S.lid(Re + 0.16 * lk, E.lidU ?? 0.3, true, { bone: 'lidU' + L, mat: F.lidMat || 'skin', k: 0.04, kc: 0.03, kw: 0.25 });
    S.lid(Re + 0.12 * lk, E.lidD ?? 0.5, false, { bone: 'lidD' + L, mat: 'skin', k: 0.04, kc: 0.03, kw: 0.2 });
  }
  // ---- the handlebar moustache: the biggest dark shape of the face. A thick faceted horn each side, out of the middle
  // under the nose, over the corners of the mouth, past the cheeks and curling up to a point.
  S.with({ grp: 'stache', bone: 'head', mat: 'hair', k: 0.03, kc: 0.03 }); part = 'stache';
  if (F.mustache) { const C = F.stache || [[0.0, 1.64, 2.74, 0.28, 0.52], [0.62, 1.78, 2.7, 0.46, 0.62], [1.4, 1.52, 2.46, 0.6, 0.64], [2.2, 1.1, 2.1, 0.54, 0.54], [2.98, 0.9, 1.72, 0.4, 0.42], [3.6, 1.2, 1.5, 0.26, 0.28], [3.86, 1.84, 1.42, 0.14, 0.16]], tip = F.stacheTip || [3.6, 2.44, 1.4];
    const sec = []; let o = [0, 0, 1];
    for (let i = 0; i < C.length; i++) {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], c = C[i]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const tl = Math.hypot(...t); t = t.map((v) => v / tl);
      const ol = Math.hypot(t[2], t[0]); if (ol > 0.35) o = [-t[2] / ol, 0, t[0] / ol];
      const u = [o[1] * t[2] - o[2] * t[1], o[2] * t[0] - o[0] * t[2], o[0] * t[1] - o[1] * t[0]], h = c[3], d = c[4];
      const P = (ku, ko) => [c[0] + u[0] * h * ku + o[0] * d * ko, c[1] + u[1] * h * ku + o[1] * d * ko, c[2] + u[2] * h * ku + o[2] * d * ko];
      sec.push([P(1, 0.3), P(0.15, 1), P(-1, 0.45), P(0.7, -0.9), P(-0.8, -0.9)]);
    }
    for (const s of [1, -1]) { for (let i = 0; i < sec.length - 1; i++) H(mir([...sec[i], ...sec[i + 1]], s)); H(mir([...sec[sec.length - 1], tip], s)); }
  }
  // ---- a short full beard, in blocks: the chin, then along the jaw each side and up in front of the ear. It hangs on the head
  // bone here; finishHead lets it follow the jaw like the skin under it.
  if (F.beard) {
    S.with({ grp: 'beard', bone: 'head', mat: 'hair', k: 0.03, kc: 0.03 }); part = 'beard';
    H([[1.0, 0.16, 2.6], [-1.0, 0.16, 2.6], [1.25, -0.05, 2.78], [-1.25, -0.05, 2.78], [1.05, -0.62, 2.62], [-1.05, -0.62, 2.62], [0.8, -0.78, 1.5], [-0.8, -0.78, 1.5], [1.3, 0.1, 1.6], [-1.3, 0.1, 1.6], [0, -0.8, 2.7], [0, 0.14, 2.7]]);
    sym([[1.25, 0.2, 2.4], [1.7, 0.5, 2.1], [2.54, 1.1, 1.38], [2.8, 0.6, 0.7], [2.52, -0.02, 1.38], [1.68, -0.12, 2.12], [2.26, 0.5, 1.92], [1.6, 0.4, 0.8], [1.1, -0.1, 2.4]]);
    sym([[2.62, 1.1, 1.2], [2.82, 1.0, 0.45], [2.8, 2.7, 0.5], [2.62, 2.7, 1.1], [2.3, 1.6, 0.6], [2.3, 2.4, 0.7]]);
  }
  S.with({ grp: 'face', mat: 'skin' });
}
/** version 2 cap, cut in planes: a band round the head and a crown over it. F.cap = { h: the height of the crown, flare: how far it
 *  spreads over the band (a tall pleated cook's cap, a low skull cap, a wide flat one), low: where the band sits on the forehead } */
function capV2(S, F) {
  const TP = faceXform(F), H = (pts, o) => S.hull(TP ? pts.map((p) => TP(p, 'hat')) : pts, o), C = F.cap || {}, h = C.h ?? 1.0, fl = C.flare ?? 1.08, low = C.low ?? 4.3;
  const ring = (y, k, dz = 0) => { const out = []; for (const [x, z] of [[0, 2.46], [1.58, 2.22], [2.6, 0.95], [2.74, -0.68], [1.82, -2.58], [0, -3.04]]) { out.push([x * k, y, (z + 0.3) * k - 0.3 + dz]); if (x > 0) out.push([-x * k, y, (z + 0.3) * k - 0.3 + dz]); } return out; };
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.04, kc: 0.04 });
  H([...ring(low, 1.0), ...ring(low + 0.75, 0.99)]);                                               // the band
  H([...ring(low + 0.75, fl), ...ring(low + 0.75 + h * 0.6, fl * 1.02), ...ring(low + 0.75 + h, fl * 0.8, C.lean ?? 0)]);      // the crown
  H([...ring(low + 0.75 + h, fl * 0.8, C.lean ?? 0), [0, low + 0.95 + h, -0.3 + (C.lean ?? 0)]]);
}
/** how another face departs from the master sculpt: (point, part name) -> point, or null when the face is the master itself.
 *  F.parts[name] = { at: pivot, s: [sx, sy, sz], d: [dx, dy, dz], raw: true (skip the warp) };  F.warp = (x, y, z) -> [x, y, z].
 *  Both work on |x|, so the two halves of the face stay mirror images. The eyes follow F.eye (the rig) by themselves. */
function faceXform(F) {
  if (!F.parts && !F.warp) return null;
  const E = F.eye, CE = [0.98 * 1.18, 2.82, 1.72], ek = E.r / 0.8;
  const parts = { eye: { at: CE, s: [ek, ek, ek], d: [E.x * F.w - CE[0], E.y - CE[1], E.z - CE[2]], raw: true }, ...(F.parts || {}) };
  return (p, part) => {
    let sg = p[0] < 0 ? -1 : 1, x = Math.abs(p[0]), y = p[1], z = p[2]; const q = parts[part];
    if (q) { const a = q.at || [0, 0, 0], s = q.s || [1, 1, 1], d = q.d || [0, 0, 0]; x = Math.max(0, a[0] + (x - a[0]) * s[0] + (p[0] === 0 ? 0 : d[0])); y = a[1] + (y - a[1]) * s[1] + d[1]; z = a[2] + (z - a[2]) * s[2] + d[2]; }
    if (F.warp && !(q && q.raw)) [x, y, z] = F.warp(x, y, z);
    return [sg * x, y, z];
  };
}
/** the proportions of a head as a warp of the master sculpt. The lip line (y 0.87 on a shut mouth) and the hinge stay where the rig has them.
 *  wx: [[y, k], ...] the width at that height; chin: the length of the jaw below the lips; chinZ: how far the chin juts;
 *  top: the height of the skull above the brow; back: the depth of the back of the skull; flat: the depth of the face */
function faceWarp({ wx = [[0, 1]], chin = 1, chinZ = 0, top = 1, back = 1, flat = 1, lip = 0.87 } = {}) {
  const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return (x, y, z) => {
    let k = wx[0][1]; for (let i = 0; i < wx.length - 1; i++) if (y >= wx[i][0]) k = wx[i][1] + (wx[i + 1][1] - wx[i][1]) * Math.max(0, Math.min(1, (y - wx[i][0]) / (wx[i + 1][0] - wx[i][0])));
    if (y >= wx[wx.length - 1][0]) k = wx[wx.length - 1][1];
    const low = 1 - ss(0.2, lip, y);
    return [x * k, y < lip ? lip + (y - lip) * chin : y > 3.9 ? 3.9 + (y - 3.9) * top : y, (z < 0 ? z * back : z * flat) + chinZ * low * ss(0.8, 1.8, z)];
  };
}
/** version 2 head cloth, cut in planes like the face: a bandana pulled low over the brow and knotted at the back of the head
 *  (or, a woman's headscarf, over one ear), sitting just proud of the skull's own outlines */
function bandanaV2(S, F) {
  const TP = faceXform(F), wp = TP ? (pts) => pts.map((p) => TP(p, 'hat')) : (pts) => pts, H = (pts, o) => S.hull(wp(pts), o);
  const ring = (y, xz) => { const out = []; for (const [x, z, dy = 0] of xz) { out.push([x, y + dy, z]); if (x > 0) out.push([-x, y + dy, z]); } return out; };
  const B = F.band || {}, lowF = B.front ?? 4.02, lowB = B.back ?? 3.25;
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.04, kc: 0.04 });
  const dyb = lowB - lowF;
  const a = ring(lowF, [[0, 2.46], [1.58, 2.24, 0.02], [2.6, 0.98, dyb * 0.3], [2.76, -0.65, dyb * 0.6], [1.84, -2.6, dyb * 0.9], [0, -3.06, dyb]]);
  const b = ring(4.8, [[0, 2.34], [1.52, 2.08], [2.5, 0.82], [2.6, -0.7], [1.72, -2.54], [0, -3.0]]);
  const c = ring(5.74, [[0, 1.56], [1.46, 1.1], [1.98, -0.3], [1.46, -1.84], [0, -2.3]]);
  H([...a, ...b]); H([...b, ...c]); H([...c, [0, 6.12, 0.4], [0.75, 6.1, -0.4], [-0.75, 6.1, -0.4], [0, 6.06, -1.2]]);
  // the rolled edge across the forehead: a thicker band, a step of shadow over the brow
  H([[0, lowF - 0.06, 2.62], [1.64, lowF - 0.04, 2.38], [-1.64, lowF - 0.04, 2.38], [2.72, lowF + dyb * 0.3 - 0.04, 1.0], [-2.72, lowF + dyb * 0.3 - 0.04, 1.0], [0, lowF + 0.44, 2.54], [1.58, lowF + 0.44, 2.3], [-1.58, lowF + 0.44, 2.3], [2.64, lowF + dyb * 0.3 + 0.44, 0.96], [-2.64, lowF + dyb * 0.3 + 0.44, 0.96], [1.5, lowF + 0.2, 1.5], [-1.5, lowF + 0.2, 1.5]]);
  if (F.hat === 'headscarf') {       // knotted over one ear, the two ends standing out like a bow
    H([[-2.5, 4.3, -0.4], [-3.2, 4.2, -0.7], [-3.1, 3.6, -0.6], [-2.5, 3.6, -1.3], [-3.0, 4.0, -1.4], [-2.4, 4.2, -1.2]]);
    H([[-2.9, 4.1, -0.8], [-2.9, 3.8, -1.2], [-3.1, 3.9, -0.7], [-4.3, 5.0, -1.3], [-4.0, 5.1, -1.9], [-4.5, 4.5, -1.7]]);
    H([[-2.9, 3.9, -0.8], [-2.8, 3.7, -1.3], [-3.1, 3.7, -0.8], [-4.2, 2.9, -1.4], [-3.8, 2.7, -2.0], [-4.3, 3.3, -1.9]]);
  } else {                            // the knot at the back, and its two tails
    const ky = lowB + 0.25;
    H([[0.5, ky + 0.42, -2.9], [-0.5, ky + 0.42, -2.9], [0.55, ky - 0.4, -2.9], [-0.55, ky - 0.4, -2.9], [0.4, ky + 0.3, -3.62], [-0.4, ky + 0.3, -3.62], [0.4, ky - 0.3, -3.66], [-0.4, ky - 0.3, -3.66]]);
    H([[0.1, ky + 0.1, -3.2], [0.5, ky - 0.2, -3.2], [0.2, ky - 0.2, -3.6], [1.0, ky - 1.5, -3.5], [1.6, ky - 1.3, -3.7], [1.2, ky - 1.6, -4.1]]);
    H([[-0.1, ky + 0.1, -3.2], [-0.5, ky - 0.2, -3.2], [-0.2, ky - 0.2, -3.6], [-0.6, ky - 1.7, -3.6], [-1.3, ky - 1.6, -3.5], [-0.9, ky - 1.9, -4.0]]);
  }
}
function bandana(S, W, knot = 'back') {
  S.with({ grp: 'hat', bone: 'head', mat: 'hat', k: 0.22, kc: 0.06 });
  S.ellipsoid(2.5 * W, 2.3, 2.72, { at: [0, 3.5, -0.1] });
  S.box(4, 2.3, 4, 0.2, { at: [0, 1.68, 0.4], recolor: false, k: 0.15 }).cut();              // lifted clear of the face
  S.ellipsoid(2.46 * W, 0.4, 2.62, { at: [0, 4.2, -0.04], k: 0.12 });                         // rolled edge
  if (knot === 'side') {       // a woman's headscarf: knotted over one ear, the two ends standing out like a bow
    S.sphere(0.5, { at: [-2.45 * W, 3.95, -0.9], k: 0.2 });
    S.cone([-2.45 * W, 3.95, -0.9], [-3.3 * W, 4.7, -1.5], 0.36, 0.14, { k: 0.12 }); S.cone([-2.45 * W, 3.95, -0.9], [-3.2 * W, 3.1, -1.7], 0.34, 0.12, { k: 0.12 });
  } else {
  S.sphere(0.55, { at: [0, 3.0, -2.75], k: 0.2 });
  S.cone([0, 3.0, -2.75], [0.9, 1.9, -3.3], 0.4, 0.14, { k: 0.12 }); S.cone([0, 3.0, -2.75], [-0.7, 1.7, -3.2], 0.36, 0.12, { k: 0.12 });
  }
  S.detail('hat', (x, y, z) => noise3(x * 0.9, y * 2.2, z * 0.9) * 0.06, 0.3);
}
/** painted after meshing: colour zones of real skin (ruddy nose, cheeks and ears, a paler forehead, the blue of a shaved jaw,
 *  blotchy all over) and the lie of the hair for the strand shells */
export function finishHead(F) {
  return (mesh, S) => {
    const M = S.matIndex, P = mesh.position, N = mesh.normal, nv = mesh.nv;
    const cl = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    mesh.flow = new Int8Array(nv * 3);
    const browT = new Float32Array(nv);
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
      // ---- skin zones (only where the sculpt has not already blended two materials): never one flat colour - warmer
      // cheeks, nose and ears, cooler and greyer round the eyes and along a shaved jaw, a paler forehead. All of it subtle.
      const ax = Math.abs(x);
      if (m0 === M.skin && !F.v2) {
        const fade = m1 === M.skin || bl < 3 ? 1 : cl(1 - bl / 70);
        if (fade > 0) {
          const blot = fbm3(x * 1.3 + 3, y * 1.3, z * 1.3, 2), fine = noise3(x * 6, y * 6, z * 6);
          const front = ss(-0.6, 0.9, z);
          const beard = F.woman ? 0 : cl((1.75 - y) / 0.7) * ss(0.2, 1.3, z) * ss(-1.0, -0.3, y);
          const shadow = beard * (F.stubble ? 0.44 : 0.13) * (0.85 + 0.15 * fine);
          const ruddy = (0.3 * ss(2.7, 1.9, y) * ss(1.1, 1.7, y) * ss(2.1, 1.3, ax) * ss(0.5, 1.1, ax) * front + 0.2 * ss(2.0, 2.4, ax) * ss(1.4, 2.2, y) * ss(3.4, 2.8, y)) * (0.85 + 0.3 * blot) + 0.08 * ss(0.1, 0.5, blot) * front;
          const pale = (0.34 * ss(3.5, 4.3, y) * front + 0.14 * ss(0.9, 0.2, ax) * ss(2.3, 3.0, y) * front) * (0.9 - 0.3 * blot);
          const under = 0.34 * ss(0.75, 0.25, Math.hypot((ax - (F.eye || EYE).x * F.w) * 0.8, (y - ((F.eye || EYE).y - 0.12)) * 1.25)) * ss(1.2, 1.8, z);
          let best = M.blush, t = ruddy;
          if (shadow > t) { best = M.stubble; t = shadow; }
          if (pale > t) { best = M.pale; t = pale; }
          if (under > t) { best = M.socket; t = under; }
          t = cl(t) * fade * 235;
          if (t > 8 && (m1 === M.skin || t > bl)) { mesh.mat[v * 4 + 1] = best; mesh.mat[v * 4 + 2] = Math.round(t); }
        }
      }
    // ---- eyebrows: painted hair on the brow ridge, thick at the nose, tapering outwards (relaxed over the surface below)
      if (!F.browHair && z > 1.3 && y > 2.9 && y < 3.9 && (m0 === M.skin || m0 === M.pale || m0 === M.socket || m0 === M.blush)) {
        const u = (ax - 0.26) / (1.52 * F.w), yb = 3.3 + 0.2 * u - 0.27 * ss(0.5, 1, u) * u, h = F.brow * (0.19 - 0.09 * cl(u));
        browT[v] = (1 - ss(h * 0.2, h * 1.5, Math.abs(y - yb))) * ss(0, 0.12, u) * ss(1.04, 0.84, u);
      }
    }
    { const sm = smoothField(mesh, browT, 1, 2);
      for (let v = 0; v < nv; v++) { const tb = Math.min(1, sm[v] * 1.25); if (tb > 0.03 && mesh.mat[v * 4] !== M.hair && mesh.mat[v * 4] !== M.hat && P[v * 3 + 2] > 1.3) { mesh.mat[v * 4 + 1] = M.hair; mesh.mat[v * 4 + 2] = Math.round(tb * 0.9 * 255); } } }
    // ---- under the jaw the surface turns sharply into shadow, and per-vertex normals make that edge a row of teeth: relax
    // the normals there (the silhouette is untouched)
    { const sm = smoothField(mesh, N, 3, 12, (v) => ss(0.5, 1.0, P[v * 3 + 1]) * (P[v * 3 + 2] > 1.2 ? 1 : 0.0) + (P[v * 3 + 1] > 1.0 && P[v * 3 + 2] <= 1.2 ? ss(1.0, 1.6, P[v * 3 + 1]) : 0));
      for (let v = 0; v < nv; v++) { const l = Math.hypot(sm[v * 3], sm[v * 3 + 1], sm[v * 3 + 2]) || 1; N[v * 3] = sm[v * 3] / l; N[v * 3 + 1] = sm[v * 3 + 1] / l; N[v * 3 + 2] = sm[v * 3 + 2] / l; } }
    // ---- the baked occlusion is sampled per vertex: across a sharp crease (chin, jowl, lids) that makes saw teeth. Soften it.
    { const ao = new Float32Array(nv); for (let v = 0; v < nv; v++) ao[v] = mesh.misc[v * 4]; const sm = smoothField(mesh, ao, 1, 7); for (let v = 0; v < nv; v++) { const a = (0.15 * ao[v] + 0.85 * sm[v]) / 255; mesh.misc[v * 4] = Math.round(255 * (0.36 + 0.64 * Math.min(1, a))); } }
    // ---- light only bleeds through genuinely thin flesh (ears, the wings of the nose): the baked thickness is noisy elsewhere
    { const th = new Float32Array(nv); for (let v = 0; v < nv; v++) th[v] = mesh.misc[v * 4 + 1]; const sm = smoothField(mesh, th, 1, 4);
      for (let v = 0; v < nv; v++) { const ax = Math.abs(P[v * 3]) / F.w, y = P[v * 3 + 1], z = P[v * 3 + 2]; const keep = Math.max(ss(2.15, 2.4, ax), ss(2.45, 2.8, z) * ss(2.5, 2.1, y) * ss(1.55, 1.8, y)); mesh.misc[v * 4 + 1] = Math.round(Math.min(255, sm[v] * (0.12 + 0.88 * keep)) * (F.v2 ? 0.45 : 1)); } }
    // ---- version 2: a clean split between what the head carries and what the jaw carries. Everything below the line of
    // the parted lips (running on from the corners of the mouth back to the hinge) opens with the jaw, everything above it -
    // the moustache too, however low it hangs - stays: sharp at the lips, soft over the cheeks, nothing behind the hinge.
    // ---- version 2 stubble: whole facets of the shaved jaw and the upper lip are tinted
    // towards the blue-grey stubble material: a shape with edges, like every other colour on these faces
    if (F.v2 && F.stubble) for (let v = 0; v < nv; v++) {
      if (mesh.mat[v * 4] !== M.skin) continue;
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], ax = Math.abs(x), n = 0.12 * noise3(x * 1.7, y * 1.7, z * 1.7);
      const jawl = 1.8 - 0.85 * ss(1.0, 1.8, ax) + 0.45 * ss(1.1, 0.3, z);          // the upper lip in front; beyond the corners of the mouth only the jaw, a little higher towards the ear
      const t = ss(jawl + 0.12, jawl - 0.12, y + n) * ss(-0.2, 0.3, z + n) * ss(-1.2, -0.5, y);
      if (t > 0.5) { mesh.mat[v * 4 + 1] = M.stubble; mesh.mat[v * 4 + 2] = 125; }      // (half way to the stubble colour: a shadow on the skin, not a beard - on any wearer's skin)
    }
    // ---- F.browDark: the eyebrows (and the edge of a fringe) a shade darker than the hair, whatever its colour - fair brows vanish at phone size
    if (F.v2 && F.browDark) for (let v = 0; v < nv; v++) if (mesh.mat[v * 4] === M.hair && P[v * 3 + 2] > 1.2 && P[v * 3 + 1] > 2.9 && P[v * 3 + 1] < 4.7) mesh.misc[v * 4] = Math.round(mesh.misc[v * 4] * F.browDark);
    if (F.v2) {
      const hi = S.rig.index('head'), ji = S.rig.index('jaw'), HG = F.hinge, MY = F.mouth === 'shut' ? 0.87 : 0.92, w = new Float32Array(S.rig.bones.length), stache = S.prims.filter((p) => p.grp === S.groups.stache && p.op === 0), beard = F.beard ? S.prims.filter((p) => p.grp === S.groups.beard) : [], teethU = S.prims.filter((p) => p.grp === S.groups.teethU), teethL = S.prims.filter((p) => p.grp === S.groups.teethL);
      for (let v = 0; v < nv; v++) {
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], ax = Math.abs(x);
        if (y > 2.4) continue;
        w.fill(0); for (let t = 0; t < 4; t++) w[mesh.skinI[v * 4 + t]] += mesh.skinW[v * 4 + t] / 255;
        const hj = w[hi] + w[ji]; if (hj < 1e-3) continue;
        // (inside the mouth's width the line is the parting of the lips; beyond its corners it runs down and out towards the
        // angle of the jaw - the marionette line - so the cheeks under a drooping moustache barely move)
        const mw = 0.75 * (F.mouthW || 1), line = ax < mw ? MY + 0.01 : MY + 0.01 - (ax - mw) * (F.beard ? 0.12 : 0.72),      // (under a beard the whole lower face goes with the jaw, or the beard would tear along that line)
          soft = Math.max(0.04 + 0.28 * ss(mw - 0.05, mw + 0.75, ax), z < 1.9 && ax < mw + 0.2 ? 0.24 : 0);     // (inside the mouth the walls stretch softly)
        let fj = 1 - ss(line - soft, line + soft, y);
        fj *= ss(HG[2] - 0.4, HG[2] + 0.7, z);                              // behind the hinge: the head (and the neck below it)
        let inBeard = false; if (beard.length) { let db = 1e9, ds = 1e9; for (const p of beard) db = Math.min(db, S._prim(p, x, y, z)); for (const p of stache) ds = Math.min(ds, S._prim(p, x, y, z)); inBeard = db < ds && db < 0.4; }      // (a beard rides the jaw like the skin under it)
        if (mesh.mat[v * 4 + 1] === M.hair && !inBeard) fj *= 1 - mesh.mat[v * 4 + 2] / 255;
        if (fj > 0 && stache.length && ax > mw * 0.8 && z > 1.0) {        // skin tucked under the moustache beyond the corners stays put (no dark crease torn open)
          let d = 1e9; for (const p of stache) d = Math.min(d, S._prim(p, x, y, z));
          fj *= 1 - (1 - ss(0.06, 0.5, d)) * ss(mw * 0.8, mw * 1.1, ax);
        }
        if (mesh.mat[v * 4] === M.hair && !inBeard) fj = 0;
        if (mesh.mat[v * 4] === M.tongue) fj = 0.55;
        if (mesh.mat[v * 4] === M.tooth) { let du = 1e9, dl = 1e9; for (const p of teethU) du = Math.min(du, S._prim(p, x, y, z)); for (const p of teethL) dl = Math.min(dl, S._prim(p, x, y, z)); fj = dl < du ? 1 : 0; }          // two rows: the top one hangs from the head
        w[hi] = hj * (1 - fj); w[ji] = hj * fj;
        const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = top.reduce((a, b) => a + w[b], 0) || 1; let acc = 0;
        for (let t = 0; t < 4; t++) { mesh.skinI[v * 4 + t] = top[t]; const q = t < 3 ? Math.round(255 * w[top[t]] / sum) : 255 - acc; mesh.skinW[v * 4 + t] = Math.max(0, q); acc += t < 3 ? q : 0; }
      }
    }
    // ---- grown-up proportions: the head is sculpted large (room for detail) and brought down to size here, everything
    // above the collar shrinking towards the top of the neck, so the base of the neck still meets the body exactly.
    const k = HEAD_SCALE;
    for (let v = 0; v < nv; v++) { const sc = 1 + (k - 1) * ss(-2.3, -0.9, P[v * 3 + 1]); P[v * 3] *= sc; P[v * 3 + 1] *= sc; P[v * 3 + 2] *= sc; }
    for (const b of S.rig.bones) if (b.parent === 'head') b.pos = b.pos.map((c) => c * k);
    if (S.extra && S.extra.eyes) for (const e of S.extra.eyes) { e.pos = e.pos.map((c) => c * k); e.r *= k; }
  };
}
