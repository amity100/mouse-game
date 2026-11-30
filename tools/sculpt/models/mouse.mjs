// NINO - the hero, in the STORYBOOK look: a big head on a compact body, very large round ears, large dark eyes, a short
// pointed snout with a pink nose, chunky haunches, a red neckerchief knotted at the back of his neck, a few tufts.
// (He was first sculpted as a real brown rat on all fours: a long low body with an arched back and heavy haunches, short forelegs,
// a small narrow head with a pointed muzzle, bead eyes on the sides of the skull, round thin ears, long bare hind feet.
// Every big form is a "loft" (a centre line with anatomical cross-sections), not a pile of balls.
// Sculpted standing on all fours; the game poses the skeleton.)
import { Rig, Sculpt, fbm3 } from '../sdf.mjs';
import { smoothField } from '../mesher.mjs';

export const MOUSE_MATS = [
  { name: 'fur', color: [0.5, 0.5, 0.54], rough: 0.8, fur: 1, skin: 0 },            // a mid grey coat
  { name: 'belly', color: [0.84, 0.83, 0.85], rough: 0.85, fur: 1, skin: 0, soft: true },
  { name: 'skin', color: [0.95, 0.66, 0.64], rough: 0.6, fur: 0, skin: 0.55, soft: true },
  { name: 'earIn', color: [0.96, 0.63, 0.63], rough: 0.6, fur: 0, skin: 0.9, soft: true },
  { name: 'nose', color: [0.93, 0.5, 0.52], rough: 0.4, fur: 0, skin: 0.6 },
  { name: 'mouth', color: [0.3, 0.07, 0.09], rough: 0.5, fur: 0, skin: 0.3 },
  { name: 'tongue', color: [0.86, 0.42, 0.45], rough: 0.35, fur: 0, skin: 0.6 },
  { name: 'scarf', color: [0.82, 0.07, 0.08], rough: 0.75, fur: 0, skin: 0 },        // the red neckerchief
  { name: 'lid', color: [0.2, 0.19, 0.23], rough: 0.6, fur: 0, skin: 0.4 },
  { name: 'ear', color: [0.86, 0.58, 0.58], rough: 0.6, fur: 0, skin: 0.9, soft: true },
  { name: 'back', color: [0.33, 0.33, 0.38], rough: 0.8, fur: 1, skin: 0 },        // the darker saddle along the spine and the crown
];

// ---- proportions (1 unit = 7 cm in the game world). He is sculpted standing on all fours: nose towards +z, floor at y = 0.
export const HS = 1.16;                   // the head is sculpted in its own units: a storybook head, big against the body
const SN = 0.74, sz = (z) => (z <= 0.13 ? z : 0.13 + (z - 0.13) * SN);       // ... with a short snout: everything in front of the eyes is pulled in
const EYE = { x: 0.09, y: 0.068, z: 0.176, r: 0.042, yaw: 0.9, pitch: -0.1, roll: 0.0 };
const ARM = { up: 0.16, fore: 0.15 }, LEG = { thigh: 0.24, shin: 0.27, foot: 0.155 };
const JAW_OPEN = 0;                       // the mouth is sculpted shut: head and jaw are ONE skin, parted only by the slit between the lips
const HINGE = [0, -0.03, 0.05], jl = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];     // head coordinates -> the jaw bone's own
const DN = { side: [-1, 0, 0] };          // for lofts that run down a limb or forwards: makes "f" the front / top
const h3 = (x, y, z) => [x * HS, y * HS, z * HS];

export function mouseRig() {
  const b = [
    { name: 'hips', pos: [0, 0.4, -0.36] },
    { name: 'spine', parent: 'hips', pos: [0, 0.065, 0.23] },
    { name: 'chest', parent: 'spine', pos: [0, -0.03, 0.24] },
    { name: 'neck', parent: 'chest', pos: [0, 0.01, 0.18] },
    { name: 'head', parent: 'neck', pos: [0, 0.03, 0.11] },
    { name: 'jaw', parent: 'head', pos: h3(...HINGE), rot: [JAW_OPEN, 0, 0] },
    { name: 'tail', parent: 'hips', pos: [0, -0.03, -0.25], rot: [1.42, 0, 0] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'ear' + S, parent: 'head', pos: h3(s * 0.104, 0.112, -0.005), rot: [-0.3, s * 0.62, s * -0.5] });
    b.push({ name: 'brow' + S, parent: 'head', pos: h3(s * 0.07, 0.12, sz(0.2)) });
    b.push({ name: 'lidU' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, -s * EYE.roll] });
    b.push({ name: 'lidD' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, -s * EYE.roll * 0.5] });
    // forelegs: "H" bones are helpers that turn half as far as the joint, so shoulders and elbows keep their volume.
    // upper arm slopes BACK to the elbow, the forearm comes forward to the wrist; the paw bone lies flat (fingers = its +z)
    b.push({ name: 'shH' + S, parent: 'chest', pos: [s * 0.1, -0.13, 0.12], rot: [0.6, 0, s * 0.1] });
    b.push({ name: 'sh' + S, parent: 'chest', pos: [s * 0.1, -0.13, 0.12], rot: [0.6, 0, s * 0.1] });
    b.push({ name: 'elH' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-0.95, 0, 0] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-0.95, 0, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -ARM.fore, 0], rot: [0.35, 0, s * -0.1] });
    b.push({ name: 'grip' + S, parent: 'hand' + S, pos: [0, -0.012, 0.05] });
    // hind legs: thigh forward to the knee, shin back down to the hock, long foot flat on the floor
    b.push({ name: 'hipH' + S, parent: 'hips', pos: [s * 0.13, -0.045, 0.03], rot: [-1.0, s * 0.16, s * 0.1] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 0.13, -0.045, 0.03], rot: [-1.0, s * 0.16, s * 0.1] });
    b.push({ name: 'kneeH' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.9, 0, 0] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.9, 0, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -LEG.shin, 0], rot: [-0.9, s * -0.16, 0] });
    b.push({ name: 'toe' + S, parent: 'ankle' + S, pos: [0, -0.04, LEG.foot] });
    b.push({ name: 'scarf' + S, parent: 'chest', pos: [s * 0.03, 0.165, 0.14] });        // the two tails of the neckerchief, from the knot
    b.push({ name: 'scarf' + S + '1', parent: 'scarf' + S, pos: [s * 0.06, 0.035, -0.085] });
  }
  return new Rig(b);
}

export function sculptMouse() {
  const rig = mouseRig(), S = new Sculpt(rig, MOUSE_MATS);

  // ------------------------------------------------------------------ ears first (their hollow must not bite into the skull)
  for (const [n, s] of [['earL', 1], ['earR', -1]]) {
    S.with({ grp: 'ear', bone: n, mat: 'ear', k: 0.03, gs: HS });
    S.cone([0, -0.03, 0.0], [0, 0.035, 0.0], 0.045, 0.055, { kw: 0.08, mat: 'fur' });        // the stalk
    S.ellipsoid(0.146, 0.153, 0.034, { at: [0, 0.155, 0.0], k: 0.03 });                      // the dish: very large, round, thin, bare
    S.ellipsoid(0.122, 0.129, 0.036, { at: [0, 0.162, 0.055], k: 0.014, mat: 'earIn', kc: 0.012 }).cut();
  }

  // ------------------------------------------------------------------ head: origin = where the skull meets the neck, nose towards +z
  S.with({ grp: 'head', bone: 'head', mat: 'fur', k: 0.04, gs: HS });
  // skull -> muzzle: one long narrow wedge (f = up, b = down)
  S.loft([
    { at: [0, 0.034, -0.085], w: 0.106, f: 0.104, b: 0.094 },
    { at: [0, 0.042, 0.02], w: 0.143, f: 0.132, b: 0.116 },
    { at: [0, 0.03, 0.13], w: 0.13, f: 0.114, b: 0.11, nb: 2.2 },
    { at: [0, 0.006, sz(0.25)], w: 0.09, f: 0.078, b: 0.084, nb: 2.3 },
    { at: [0, -0.014, sz(0.36)], w: 0.06, f: 0.052, b: 0.06 },
    { at: [0, -0.026, sz(0.44)], w: 0.042, f: 0.04, b: 0.042 },
    { at: [0, -0.03, sz(0.475)], w: 0.031, f: 0.03, b: 0.03 },
  ], { ...DN, cap0: 0.07, cap1: 0.022 });
  // lower jaw: short and tucked under, melted into the skull all the way round; only the slit between the lips parts them
  S.with({ bone: 'jaw', mat: 'fur', k: 0.03, kw: 0.035 });
  S.loft([
    { at: jl(0, -0.085, 0.08), w: 0.09, f: 0.034, b: 0.04 },
    { at: jl(0, -0.086, sz(0.22)), w: 0.064, f: 0.03, b: 0.036 },
    { at: jl(0, -0.076, sz(0.345)), w: 0.036, f: 0.024, b: 0.027 },
  ], { ...DN, cap0: 0.04, cap1: 0.022 });
  S.with({ bone: 'head', mat: 'fur', k: 0.04 });
  for (const s of [1, -1]) {
    S.ellipsoid(0.039, 0.036, 0.052, { at: [s * 0.034, -0.04, sz(0.392)], k: 0.026 });          // whisker pads
    S.ellipsoid(0.056, 0.06, 0.078, { at: [s * 0.09, -0.024, 0.1], k: 0.05 });                  // full cheeks
    // tufts: a couple of spikes of fur breaking the outline of each cheek
    S.cone([s * 0.105, -0.03, 0.06], [s * 0.185, -0.05, -0.03], 0.046, 0.01, { k: 0.03 });
    S.cone([s * 0.095, -0.075, 0.05], [s * 0.15, -0.125, -0.02], 0.04, 0.01, { k: 0.03 });
    S.ellipsoid(0.034, 0.014, 0.036, { bone: s > 0 ? 'browL' : 'browR', at: [s * 0.004, -0.004, 0.0], rot: [0.25, s * 0.9, 0], k: 0.035, kw: 0.04 });     // the bony rim over the eye
  }
  // the mouth: a thin slit under the snout, opening into a dark hollow with the tongue in it
  S.with({ bone: 'head', mat: 'mouth' });
  S.ellipsoid(0.047, 0.0105, 0.078, { at: [0, -0.07, sz(0.33)], rot: [0.06, 0, 0], k: 0.006, kc: 0.008 }).cut();
  S.ellipsoid(0.026, 0.02, 0.055, { at: [0, -0.068, sz(0.27)], rot: [0.05, 0, 0], k: 0.01, kc: 0.008 }).cut();
  S.with({ bone: 'jaw', mat: 'tongue' }).ellipsoid(0.018, 0.009, 0.04, { at: jl(0, -0.08, sz(0.27)), k: 0.008, kc: 0.007 });
  // eyes: small dark beads set on the sides of the head; a shallow socket and thin dark lids on bones that turn about the eye
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.with({ bone: 'head' }).sphere(EYE.r + 0.003, { at: [s * EYE.x, EYE.y, EYE.z], k: 0.01, mat: 'lid', kc: 0.012 }).cut();
    S.lid(EYE.r + 0.008, 0.55, true, { bone: 'lidU' + L, mat: 'lid', k: 0.012, kc: 0.01, kw: 0.03 });
    S.lid(EYE.r + 0.0065, 0.7, false, { bone: 'lidD' + L, mat: 'lid', k: 0.012, kc: 0.01, kw: 0.03 });
  }
  // nose leather, nostrils, the groove that splits the upper lip
  S.with({ bone: 'head', mat: 'nose', k: 0.01, kc: 0.007 });
  S.ellipsoid(0.029, 0.025, 0.025, { at: [0, -0.02, sz(0.49)] });                              // a big pink button of a nose
  for (const s of [1, -1]) S.ellipsoid(0.0075, 0.005, 0.01, { at: [s * 0.019, -0.026, sz(0.503) + 0.005], rot: [0, s * 0.8, s * 0.7], k: 0.005, mat: 'mouth', kc: 0.004 }).cut();
  S.cone([0, -0.047, sz(0.5)], [0, -0.075, sz(0.455)], 0.006, 0.0055, { k: 0.008, recolor: false }).cut();

  // ------------------------------------------------------------------ body: rump -> heavy haunches -> arched back -> shoulders -> neck (f = back, b = belly)
  S.with({ grp: 'body', bone: 'hips', mat: 'fur', k: 0.06, gs: 1 });
  S.loft([
    { in: 'hips', at: [0, -0.04, -0.285], w: 0.058, f: 0.058, b: 0.055, wt: 'hips' },
    { in: 'hips', at: [0, -0.05, -0.2], w: 0.145, f: 0.155, b: 0.13, wt: 'hips' },
    { in: 'hips', at: [0, -0.03, -0.06], w: 0.228, f: 0.24, b: 0.205, wt: 'hips' },
    { in: 'spine', at: [0, -0.07, -0.08], w: 0.248, f: 0.25, b: 0.22, wt: { hips: 0.5, spine: 0.5 } },
    { in: 'spine', at: [0, -0.075, 0.12], w: 0.228, f: 0.232, b: 0.21, wt: 'spine' },
    { in: 'chest', at: [0, -0.05, 0.03], w: 0.198, f: 0.195, b: 0.19, wt: 'chest' },
    { in: 'chest', at: [0, -0.04, 0.16], w: 0.162, f: 0.158, b: 0.165, wt: { chest: 0.7, neck: 0.3 } },
    { in: 'neck', at: [0, -0.01, 0.07], w: 0.13, f: 0.124, b: 0.13, wt: 'neck' },
    { in: 'head', at: [0, 0.012 * HS, 0.03 * HS], w: 0.118, f: 0.11, b: 0.106, wt: 'head' },
  ], { ...DN, cap0: 0.04, cap1: 0.04 });
  // tufts along the back: a few spikes of fur breaking the silhouette (the faceted look's "fur")
  S.with({ k: 0.035 });
  S.cone([0.0, 0.15, -0.02], [0.0, 0.25, -0.15], 0.06, 0.012, { bone: 'hips' });
  S.cone([0.04, 0.05, -0.16], [0.06, 0.13, -0.29], 0.055, 0.012, { bone: 'hips' });
  S.cone([-0.05, 0.04, -0.17], [-0.085, 0.1, -0.28], 0.05, 0.012, { bone: 'hips' });
  S.cone([0.02, 0.13, 0.08], [0.03, 0.235, -0.04], 0.058, 0.012, { bone: 'spine' });
  S.cone([-0.03, 0.1, 0.05], [-0.045, 0.2, -0.06], 0.055, 0.012, { bone: 'chest' });
  S.with({ k: 0.06 });
  // ---- the red neckerchief: a rolled band round the neck, its point on the chest, knotted at the back with two tails
  S.with({ grp: 'scarf', bone: 'neck', mat: 'scarf', k: 0.014, kc: 0.008 });
  S.torus(0.128, 0.05, { at: [0, -0.012, 0.005], rot: [1.25, 0, 0], weights: { neck: 0.55, chest: 0.45 } });
  S.torus(0.118, 0.042, { at: [0, -0.008, 0.06], rot: [1.3, 0, 0], weights: { neck: 0.7, head: 0.3 } });
  S.ellipsoid(0.085, 0.085, 0.05, { at: [0, -0.165, 0.035], rot: [0.5, 0, 0], weights: { neck: 0.4, chest: 0.6 } });
  S.ellipsoid(0.044, 0.038, 0.046, { at: [0, 0.158, -0.035], weights: { neck: 0.5, chest: 0.5 } });          // the knot
  for (const s of [1, -1]) S.ellipsoid(0.05, 0.03, 0.034, { at: [s * 0.062, 0.168, -0.03], rot: [0, 0, s * 0.5], weights: { neck: 0.5, chest: 0.5 } });     // ... and the two loops of the bow
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.loft([
      { in: 'scarf' + L, at: [-s * 0.012, -0.012, 0.012], w: 0.022, f: 0.02, wt: { chest: 0.5, neck: 0.5 } },
      { in: 'scarf' + L, at: [s * 0.018, 0.02, -0.04], w: 0.05, f: 0.019, wt: 'scarf' + L },
      { in: 'scarf' + L + '1', at: [0, 0, 0], w: 0.062, f: 0.018, wt: { ['scarf' + L]: 0.4, ['scarf' + L + '1']: 0.6 } },
      { in: 'scarf' + L + '1', at: [s * 0.04, 0.03, -0.09], w: 0.04, f: 0.017, wt: 'scarf' + L + '1' },
    ], { side: [1, 0.25 * s, 0], bone: 'scarf' + L, k: 0.012, cap0: 0.01, cap1: 0.03 });
  }
  S.with({ grp: 'body', mat: 'fur', k: 0.06 });
  // root of the tail: thick and furred where it leaves the rump. The long tail itself is a live rope added by the game; it starts inside this.
  S.with({ bone: 'tail', mat: 'fur', k: 0.1 });
  S.cone([0, 0.08, 0.01], [0, -0.075, 0], 0.052, 0.044, { weights: { hips: 0.7, tail: 0.3 } });

  // ------------------------------------------------------------------ limbs
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const b = (n) => n + L;
    // foreleg: short; the shoulder is buried in the chest, only the elbow down shows
    S.with({ grp: 'limb', mat: 'fur', k: 0.045, bone: b('sh') });
    S.loft([
      { in: b('sh'), at: [0, 0.05, 0], w: 0.072, f: 0.082, wt: { chest: 0.6, [b('shH')]: 0.4 } },
      { in: b('sh'), at: [0, -0.05, 0], w: 0.068, f: 0.076, wt: b('shH') },
      { in: b('sh'), at: [0, -0.125, 0], w: 0.056, f: 0.06, wt: b('sh') },
      { in: b('el'), at: [0, 0.0, 0.0], w: 0.049, f: 0.052, wt: b('elH') },
      { in: b('el'), at: [0, -0.07, 0.0], w: 0.042, f: 0.044, wt: b('el') },
      { in: b('el'), at: [0, -0.14, 0], w: 0.032, f: 0.032, wt: b('el') },
    ], { ...DN, cap0: 0.04, cap1: 0.02 });
    // paw: bare pink palm flat on the floor, four fingers that curl with the "grip" bone
    S.with({ bone: b('hand'), mat: 'skin', k: 0.016, kc: 0.03 });
    S.ellipsoid(0.031, 0.0155, 0.038, { at: [0, -0.01, 0.022] });
    for (const [fx, len] of [[-0.03, 0.05], [-0.01, 0.064], [0.01, 0.062], [0.03, 0.048]]) {
      const x = fx * s * -1;
      S.loft([
        { in: b('hand'), at: [x, -0.012, 0.04], w: 0.012, f: 0.012, wt: b('hand') },
        { in: b('grip'), at: [x * 1.25, 0.0, len * 0.5], w: 0.0118, f: 0.0115, wt: b('grip') },
        { in: b('grip'), at: [x * 1.5, -0.003, len], w: 0.0105, f: 0.01, wt: b('grip') },
      ], { ...DN, k: 0.009, cap0: 0.008, cap1: 0.01 });
    }
    // hind leg: the thigh is a slab of muscle against the flank, a lean shin, a long bare foot
    S.with({ grp: 'limb', mat: 'fur', k: 0.06, bone: b('hip') });
    S.loft([
      { in: b('hip'), at: [s * 0.024, 0.07, -0.01], w: 0.112, f: 0.134, b: 0.145, wt: { hips: 0.6, [b('hipH')]: 0.4 } },
      { in: b('hip'), at: [s * 0.034, -0.05, 0.0], w: 0.112, f: 0.13, b: 0.142, wt: b('hipH') },
      { in: b('hip'), at: [s * 0.018, -0.165, 0.0], w: 0.084, f: 0.092, b: 0.102, wt: b('hip') },
      { in: b('knee'), at: [0, 0.0, 0.005], w: 0.066, f: 0.07, b: 0.068, wt: b('kneeH') },
      { in: b('knee'), at: [0, -0.1, 0.0], w: 0.052, f: 0.05, b: 0.06, wt: b('knee') },
      { in: b('knee'), at: [0, -0.21, 0.0], w: 0.037, f: 0.035, b: 0.039, wt: b('knee') },
      { in: b('ankle'), at: [0, 0.0, -0.004], w: 0.032, f: 0.031, b: 0.033, wt: b('ankle') },
    ], { ...DN, cap0: 0.06, cap1: 0.02 });
    // foot: long and bare, heel to ball (f = up), then toes on their own bone
    S.with({ bone: b('ankle'), mat: 'skin', k: 0.02, kc: 0.035 });
    S.loft([
      { in: b('ankle'), at: [0, -0.016, -0.035], w: 0.026, f: 0.027, b: 0.024 },
      { in: b('ankle'), at: [0, -0.024, 0.04], w: 0.03, f: 0.026, b: 0.02 },
      { in: b('ankle'), at: [0, -0.034, 0.1], w: 0.036, f: 0.021, b: 0.018 },
      { in: b('toe'), at: [0, 0.0, 0.005], w: 0.042, f: 0.018, b: 0.017, wt: b('toe') },
    ], { ...DN, cap0: 0.022, cap1: 0.012 });
    for (const [tx, len] of [[-0.033, 0.058], [-0.011, 0.078], [0.011, 0.076], [0.033, 0.054]]) {
      const x = tx * s * -1;
      S.loft([
        { in: b('toe'), at: [x, 0.0, 0.0], w: 0.013, f: 0.013 },
        { in: b('toe'), at: [x * 1.3, -0.002, len * 0.55], w: 0.0125, f: 0.012 },
        { in: b('toe'), at: [x * 1.5, -0.006, len], w: 0.0105, f: 0.01 },
      ], { ...DN, bone: b('toe'), k: 0.009, cap0: 0.008, cap1: 0.009 });
    }
  }

  S.finish();
  S.extra = {
    HS, quad: 1,
    eyes: [1, -1].map((s) => ({ pos: h3(s * EYE.x, EYE.y, EYE.z), r: EYE.r * HS, rot: [EYE.pitch, s * EYE.yaw, 0], s })),
    whiskers: [1, -1].map((s) => ({ pos: h3(s * 0.058, -0.04, sz(0.4)), s })),
    brows: [1, -1].map((s) => ({ pos: h3(s * 0.075, 0.125, sz(0.2)), s })),
    teeth: { upper: h3(0, -0.078, sz(0.418)), lower: h3(...jl(0, -0.064, sz(0.36))) },
    mouth: h3(0, -0.07, sz(0.4)),                            // where the jaws grip what he carries (head space)
    mouth0: [0, -0.056, 0.32],                               // ... and where that was when the carrying poses were written
    look: 'storybook',
    tail: { bone: 'tail', pos: [0, -0.02, 0], r: 0.044 },
  };
  return S;
}

/** per-vertex touch-ups once the mesh exists: the pale underside, fur length by region and the direction the coat lies */
export function finishMouse(mesh, S) {
  const M = S.matIndex, P = mesh.position, N = mesh.normal, nv = mesh.nv, rig = S.rig, nb = rig.bones.length;
  const Wp = (n) => { const m = rig.world(n); return [m[3], m[7], m[11]]; };
  const head = Wp('head'), nose = [head[0], head[1] - 0.03 * HS, head[2] + 0.5 * HS];
  // which part of the body is each vertex on?  (from its strongest bones)
  const REGION = {}; rig.bones.forEach((b, i) => {
    const n = b.name; REGION[i] = /^(head|jaw|brow|lid)/.test(n) ? 'head' : /^ear/.test(n) ? 'ear' : /^(sh|el)/.test(n) ? 'arm' : /^(hand|grip)/.test(n) ? 'hand'
      : /^(hip[LR]|hipH|knee)/.test(n) ? 'leg' : /^(ankle|toe)/.test(n) ? 'foot' : /^tail/.test(n) ? 'tail' : /^scarf/.test(n) ? 'scarf' : 'body';
  });
  const axis = {}; for (const b of rig.bones) { const m = b.world; axis[b.index] = [-m[1], -m[5], -m[9]]; }    // "down the bone"
  const len = new Float32Array(nv), flow = new Float32Array(nv * 3), under = new Float32Array(nv), saddle = new Float32Array(nv);
  const clamp = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2];
    const reg = { head: 0, ear: 0, arm: 0, hand: 0, leg: 0, foot: 0, tail: 0, scarf: 0, body: 0 }; let ax = 0, ay = 0, az = 0;
    for (let t = 0; t < 4; t++) { const w = mesh.skinW[v * 4 + t] / 255, bi = mesh.skinI[v * 4 + t]; reg[REGION[bi]] += w; const a = axis[bi]; ax += a[0] * w; ay += a[1] * w; az += a[2] * w; }
    // ---- how long is the coat here
    const hz = (z - head[2]) / HS, hy = (y - head[1]) / HS;
    const headLen = 0.52 - 0.4 * ss(0.14, 0.4, hz) + 0.12 * ss(0.0, -0.08, hy) * ss(0.2, 0.0, hz);   // very short on the muzzle, fuller at the cheeks
    const bodyLen = 1.0 - 0.3 * ss(0.2, 0.9, -ny) - 0.25 * ss(0.38, 0.14, y);                        // sleeker under the belly and low on the flanks
    let l = reg.head * headLen + reg.body * bodyLen + reg.ear * 0.0 + reg.arm * (0.34 + 0.4 * ss(0.1, 0.26, y)) + reg.leg * (0.38 + 0.5 * ss(0.08, 0.26, y)) + reg.tail * 0.5 + reg.hand * 0.0 + reg.foot * 0.0;
    len[v] = l;
    // ---- which way it lies: away from the nose on the head, down the body and down each limb
    let fx = 0, fy = -0.3 - 0.5 * Math.abs(nx), fz = -1;                 // nose to tail, sweeping down over the flanks
    const hw = reg.head + reg.ear * 0.5;
    if (hw > 0) { const dx = x - nose[0], dy = y - nose[1], dz = z - nose[2], dl = Math.hypot(dx, dy, dz) || 1; fx = fx * (1 - hw) + (dx / dl) * hw; fy = fy * (1 - hw) + (dy / dl) * hw; fz = fz * (1 - hw) + (dz / dl) * hw; }
    const lw = reg.arm + reg.leg + reg.tail + reg.ear * 0.5;
    if (lw > 0) { const k = Math.min(1, lw); fx = fx * (1 - k) + ax * k; fy = fy * (1 - k) + ay * k; fz = fz * (1 - k) + az * k; if (reg.ear > 0.3) { fx = -ax; fy = -ay; fz = -az; } }
    flow[v * 3] = fx; flow[v * 3 + 1] = fy; flow[v * 3 + 2] = fz;
    // ---- the pale underside: throat, chest, belly, inside of the limbs, under the muzzle
    // (the legs are furred like the flanks down to the wrist and the hock: only their inner faces and a short sock go pale)
    const limb = clamp(reg.arm + reg.leg + reg.hand + reg.foot), inner = clamp(-nx * Math.sign(x || 1));
    let t = clamp((-ny * 0.9 + 0.12 + (0.25 - y) * 1.6 * (1 - limb)) / 0.6) * (1 - reg.head) * (1 - 0.6 * limb) + reg.head * clamp((-ny * 0.9 + 0.05 - Math.max(0, hy + 0.05) * 6) / 0.5);
    t = Math.max(t, reg.head * ss(0.2, 0.31, hz) * 0.75);                              // the muzzle is pale all round
    t *= 1 - reg.ear - reg.scarf; t = Math.max(t, limb * Math.max(ss(0.13, 0.04, y) * 0.5, inner * 0.3));
    under[v] = clamp(t);
    // ---- the agouti saddle: darkest along the spine and over the crown, fading down the flanks
    saddle[v] = clamp((reg.body + reg.head * ss(0.3, 0.12, hz) + reg.leg * 0.5) * ss(0.05, 0.9, ny) * (1 - reg.ear) * (1 - reg.tail) * ss(-0.6, -0.42, z));
  }
  const lenS = smoothField(mesh, len, 1, 3), underS = smoothField(mesh, under, 1, 3), flowS = smoothField(mesh, flow, 3, 5), saddleS = smoothField(mesh, saddle, 1, 9);
  mesh.flow = new Int8Array(nv * 3);
  for (let v = 0; v < nv; v++) {
    const m0 = mesh.mat[v * 4], m1 = mesh.mat[v * 4 + 1], bl = mesh.mat[v * 4 + 2] / 255;
    const isFur = (m) => m === M.fur || m === M.belly || m === M.back;
    const furAmt = (isFur(m0) ? 1 - bl : 0) + (isFur(m1) ? bl : 0);
    if (m0 === M.fur && (m1 === M.fur || bl < 0.02 || m1 === M.belly)) {
      const t = underS[v], d = saddleS[v] * 0.75;
      if (d > t) { mesh.mat[v * 4 + 1] = M.back; mesh.mat[v * 4 + 2] = Math.round(d * 255); }
      else { mesh.mat[v * 4 + 1] = M.belly; mesh.mat[v * 4 + 2] = Math.round(t * t * (3 - 2 * t) * 255); }
    }
    mesh.misc[v * 4 + 2] = Math.round(255 * clamp(furAmt * lenS[v]));
    // flow: lie in the surface
    let fx = flowS[v * 3], fy = flowS[v * 3 + 1], fz = flowS[v * 3 + 2]; const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], d = fx * nx + fy * ny + fz * nz;
    fx -= nx * d; fy -= ny * d; fz -= nz * d; const fl = Math.hypot(fx, fy, fz) || 1;
    mesh.flow[v * 3] = Math.round(127 * fx / fl); mesh.flow[v * 3 + 1] = Math.round(127 * fy / fl); mesh.flow[v * 3 + 2] = Math.round(127 * fz / fl);
  }
  // fur thins out towards bare skin instead of stopping like a carpet edge
  const fa = new Float32Array(nv); for (let v = 0; v < nv; v++) fa[v] = mesh.misc[v * 4 + 2] / 255;
  const fs = smoothField(mesh, fa, 1, 2);
  for (let v = 0; v < nv; v++) mesh.misc[v * 4 + 2] = Math.round(255 * Math.min(fa[v], fs[v] * 1.15));
}
