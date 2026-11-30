// NINO - the hero. A grown rat, drawn the way an animation studio would build him: pear-shaped body on bent haunches,
// a long wedge of a head with a real muzzle and jaw, hooded eyes with sculpted lids, thin cupped ears, proper hands and
// long feet. Every big form is a "loft" (a centre line with anatomical cross-sections), not a pile of balls.
// Sculpted in a relaxed standing pose; the game poses the skeleton.
import { Rig, Sculpt, fbm3 } from '../sdf.mjs';
import { smoothField } from '../mesher.mjs';

export const MOUSE_MATS = [
  { name: 'fur', color: [0.56, 0.53, 0.55], rough: 0.85, fur: 1, skin: 0 },
  { name: 'belly', color: [0.9, 0.86, 0.79], rough: 0.85, fur: 1, skin: 0, soft: true },
  { name: 'skin', color: [0.9, 0.66, 0.63], rough: 0.48, fur: 0, skin: 1, soft: true },
  { name: 'earIn', color: [0.93, 0.64, 0.62], rough: 0.5, fur: 0, skin: 1, soft: true },
  { name: 'nose', color: [0.8, 0.48, 0.5], rough: 0.24, fur: 0, skin: 0.6 },
  { name: 'mouth', color: [0.3, 0.07, 0.09], rough: 0.5, fur: 0, skin: 0.3 },
  { name: 'tongue', color: [0.86, 0.42, 0.45], rough: 0.35, fur: 0, skin: 0.6 },
  { name: 'scarf', color: [0.78, 0.12, 0.1], rough: 0.7, fur: 0, skin: 0 },
  { name: 'lid', color: [0.34, 0.28, 0.29], rough: 0.6, fur: 0, skin: 0.4 },
];

// ---- proportions (1 unit = 7 cm in the game world)
export const HS = 1.16;                   // the head is sculpted in its own units and scaled up: a big head reads on a phone
const EYE = { x: 0.097, y: 0.168, z: 0.1, r: 0.07, yaw: 0.4, pitch: -0.08, roll: 0.1 };
const ARM = { up: 0.21, fore: 0.2 }, LEG = { thigh: 0.23, shin: 0.25, foot: 0.165 };
const JAW_OPEN = 0;                       // the mouth is sculpted shut: head and jaw are ONE skin, parted only by the slit between the lips
const HINGE = [0, 0.03, -0.02], jl = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];     // head coordinates -> the jaw bone's own
const DN = { side: [-1, 0, 0] };          // for lofts that run down a limb or forwards: makes "f" the front / top
const h3 = (x, y, z) => [x * HS, y * HS, z * HS];

export function mouseRig() {
  const b = [
    { name: 'hips', pos: [0, 0.45, -0.03] },
    { name: 'spine', parent: 'hips', pos: [0, 0.11, 0.012] },
    { name: 'chest', parent: 'spine', pos: [0, 0.17, 0.03] },
    { name: 'neck', parent: 'chest', pos: [0, 0.18, 0.045] },
    { name: 'head', parent: 'neck', pos: [0, 0.095, 0.03] },
    { name: 'jaw', parent: 'head', pos: h3(...HINGE), rot: [JAW_OPEN, 0, 0] },
    { name: 'tail', parent: 'hips', pos: [0, -0.075, -0.155], rot: [1.2, 0, 0] },
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'ear' + S, parent: 'head', pos: h3(s * 0.142, 0.205, -0.1), rot: [-0.42, s * 0.62, s * -0.7] });
    b.push({ name: 'brow' + S, parent: 'head', pos: h3(s * 0.088, 0.238, 0.118) });
    b.push({ name: 'lidU' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, -s * EYE.roll] });
    b.push({ name: 'lidD' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, -s * EYE.roll * 0.5] });
    // arms: "H" bones are helpers that turn half as far as the joint, so shoulders and elbows keep their volume
    b.push({ name: 'shH' + S, parent: 'chest', pos: [s * 0.128, 0.1, 0.015], rot: [-0.25, 0, s * 0.42] });
    b.push({ name: 'sh' + S, parent: 'chest', pos: [s * 0.128, 0.1, 0.015], rot: [-0.25, 0, s * 0.42] });
    b.push({ name: 'elH' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-0.7, 0, 0] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-0.7, 0, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -ARM.fore, 0], rot: [-0.15, 0, 0] });
    b.push({ name: 'grip' + S, parent: 'hand' + S, pos: [0, -0.09, 0.007], rot: [-0.3, 0, 0] });
    // legs
    b.push({ name: 'hipH' + S, parent: 'hips', pos: [s * 0.112, -0.03, 0], rot: [-0.75, s * 0.16, s * 0.1] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 0.112, -0.03, 0], rot: [-0.75, s * 0.16, s * 0.1] });
    b.push({ name: 'kneeH' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.35, 0, 0] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.35, 0, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -LEG.shin, 0], rot: [-0.6, 0, 0] });
    b.push({ name: 'toe' + S, parent: 'ankle' + S, pos: [0, -0.04, LEG.foot] });
    b.push({ name: 'scarf' + S, parent: 'chest', pos: [s * 0.045, 0.2, -0.13] });
    b.push({ name: 'scarf' + S + '1', parent: 'scarf' + S, pos: [0, -0.01, -0.13] });
  }
  return new Rig(b);
}

export function sculptMouse() {
  const rig = mouseRig(), S = new Sculpt(rig, MOUSE_MATS);

  // ------------------------------------------------------------------ ears first (their hollow must not bite into the skull)
  for (const [n, s] of [['earL', 1], ['earR', -1]]) {
    S.with({ grp: 'ear', bone: n, mat: 'fur', k: 0.03, gs: HS });
    S.cone([0, -0.035, 0.005], [0, 0.05, 0.0], 0.05, 0.056, { kw: 0.08 });                   // the stalk
    S.ellipsoid(0.132, 0.162, 0.03, { at: [0, 0.165, 0.0], k: 0.035 });                      // the dish
    S.ellipsoid(0.108, 0.137, 0.04, { at: [0, 0.172, 0.044], k: 0.018, mat: 'earIn', kc: 0.012 }).cut();
    if (s < 0) S.sphere(0.028, { at: [-0.108, 0.262, 0.0], k: 0.012, recolor: false }).cut();   // an old nick: he has lived a little
  }

  // ------------------------------------------------------------------ head
  S.with({ grp: 'head', bone: 'head', mat: 'fur', k: 0.05, gs: HS });
  // skull -> muzzle: one continuous wedge (f = up, b = down)
  S.loft([
    { at: [0, 0.122, -0.185], w: 0.15, f: 0.132, b: 0.128 },
    { at: [0, 0.13, -0.09], w: 0.19, f: 0.16, b: 0.155 },
    { at: [0, 0.118, 0.05], w: 0.188, f: 0.152, b: 0.15, nb: 2.3 },
    { at: [0, 0.094, 0.17], w: 0.134, f: 0.096, b: 0.107, nb: 2.6 },
    { at: [0, 0.08, 0.29], w: 0.097, f: 0.07, b: 0.072, nb: 2.6 },
    { at: [0, 0.076, 0.385], w: 0.066, f: 0.052, b: 0.052 },
  ], { ...DN, cap0: 0.1, cap1: 0.034 });
  // lower jaw: the underside of the same head. It is sculpted shut and melts into the skull all the way round, so the
  // cheeks and throat are one continuous skin; only the slit between the lips (cut below) separates them.
  S.with({ bone: 'jaw', mat: 'fur', k: 0.032, kw: 0.035 });
  S.loft([
    { at: jl(0, -0.036, 0.03), w: 0.11, f: 0.04, b: 0.05 },
    { at: jl(0, -0.03, 0.17), w: 0.082, f: 0.035, b: 0.042 },
    { at: jl(0, -0.012, 0.285), w: 0.052, f: 0.03, b: 0.032 },
  ], { ...DN, cap0: 0.05, cap1: 0.026 });
  S.with({ bone: 'head', mat: 'fur', k: 0.05 });
  for (const s of [1, -1]) {
    S.ellipsoid(0.054, 0.04, 0.072, { at: [s * 0.052, 0.044, 0.305], k: 0.03 });              // whisker pads = the upper lips
    S.ellipsoid(0.075, 0.074, 0.1, { at: [s * 0.125, 0.06, 0.06], k: 0.06 });                 // cheeks
    // brow ridge (its own bone: this is what frowns)
    S.ellipsoid(0.06, 0.023, 0.046, { bone: s > 0 ? 'browL' : 'browR', at: [s * 0.012, 0.006, 0.0], rot: [0.3, s * 0.4, s * 0.02], k: 0.045, kw: 0.05 });
  }
  S.cone([0, 0.262, 0.03], [0, 0.275, -0.1], 0.05, 0.04, { k: 0.06 });                        // the crest between the ears
  // the mouth: a thin slit from the corner of the mouth to the chin, opening into a dark hollow with the tongue in it
  S.with({ bone: 'head', mat: 'mouth' });
  S.ellipsoid(0.1, 0.0125, 0.12, { at: [0, -0.002, 0.25], rot: [-0.17, 0, 0], k: 0.006, kc: 0.008 }).cut();
  S.ellipsoid(0.044, 0.03, 0.1, { at: [0, -0.006, 0.2], rot: [-0.12, 0, 0], k: 0.01, kc: 0.008 }).cut();
  S.with({ bone: 'jaw', mat: 'tongue' }).ellipsoid(0.027, 0.011, 0.068, { at: jl(0, -0.026, 0.2), rot: [-0.12, 0, 0], k: 0.008, kc: 0.007 });
  // eyes: socket, then real lids - wedges of a sphere around the eyeball, each on a bone that turns about the eye's centre
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.with({ bone: 'head' }).sphere(EYE.r + 0.004, { at: [s * EYE.x, EYE.y, EYE.z], k: 0.012, mat: 'lid', kc: 0.012 }).cut();
    S.lid(EYE.r + 0.011, 0.2, true, { bone: 'lidU' + L, mat: 'lid', k: 0.014, kc: 0.01, kw: 0.045 });
    S.lid(EYE.r + 0.009, 0.52, false, { bone: 'lidD' + L, mat: 'lid', k: 0.012, kc: 0.01, kw: 0.03 });
  }
  // nose leather, nostrils, the groove that splits the upper lip
  S.with({ bone: 'head', mat: 'nose', k: 0.012, kc: 0.007 });
  S.ellipsoid(0.034, 0.027, 0.03, { at: [0, 0.086, 0.414] });
  for (const s of [1, -1]) S.ellipsoid(0.0085, 0.0052, 0.012, { at: [s * 0.0255, 0.08, 0.428], rot: [0, s * 0.8, s * 0.7], k: 0.006, mat: 'mouth', kc: 0.004 }).cut();
  S.cone([0, 0.064, 0.44], [0, 0.018, 0.4], 0.007, 0.0065, { k: 0.009, recolor: false }).cut();

  // ------------------------------------------------------------------ body: pelvis -> belly -> ribs -> neck
  S.with({ grp: 'body', bone: 'hips', mat: 'fur', k: 0.06, gs: 1 });
  S.loft([
    { in: 'hips', at: [0, -0.15, -0.02], w: 0.12, f: 0.12, b: 0.13 },
    { in: 'hips', at: [0, -0.03, 0.0], w: 0.2, f: 0.18, b: 0.195 },
    { in: 'spine', at: [0, 0.03, 0.01], w: 0.208, f: 0.205, b: 0.18 },
    { in: 'chest', at: [0, 0.0, 0.005], w: 0.185, f: 0.175, b: 0.16 },
    { in: 'chest', at: [0, 0.11, 0.0], w: 0.162, f: 0.142, b: 0.146 },
    { in: 'neck', at: [0, 0.02, 0.0], w: 0.145, f: 0.128, b: 0.136 },
    { in: 'head', at: [0, 0.02, -0.01], w: 0.135, f: 0.125, b: 0.12 },
  ], { cap0: 0.08, cap1: 0.04 });
  // root of the tail: a mound of fur. The long tail itself is a live rope added by the game; it starts inside this, so there is no joint to see.
  S.with({ bone: 'tail', mat: 'fur', k: 0.06 });
  S.ellipsoid(0.072, 0.085, 0.072, { at: [0, 0.01, 0], weights: { hips: 0.7, tail: 0.3 } });

  // ------------------------------------------------------------------ limbs
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const b = (n) => n + L;
    // arm: slender, a little fuller below the elbow
    S.with({ grp: 'limb', mat: 'fur', k: 0.045, bone: b('sh') });
    S.loft([
      { in: b('sh'), at: [0, 0.035, 0], w: 0.062, f: 0.064, wt: { chest: 0.55, [b('shH')]: 0.45 } },
      { in: b('sh'), at: [0, -0.05, 0], w: 0.059, f: 0.06, wt: b('shH') },
      { in: b('sh'), at: [0, -0.14, 0], w: 0.049, f: 0.05, wt: b('sh') },
      { in: b('el'), at: [0, 0.0, -0.004], w: 0.043, f: 0.042, wt: b('elH') },
      { in: b('el'), at: [0, -0.08, 0.0], w: 0.043, f: 0.044, wt: b('el') },
      { in: b('el'), at: [0, -0.185, 0], w: 0.03, f: 0.028, wt: b('el') },
    ], { ...DN, cap0: 0.04, cap1: 0.02 });
    // hand: palm, four fingers (two joints each, curling with the "grip" bone), thumb nub
    S.with({ bone: b('hand'), mat: 'skin', k: 0.018, kc: 0.035 });
    S.ellipsoid(0.043, 0.055, 0.025, { at: [0, -0.048, 0.004] });
    S.ellipsoid(0.024, 0.03, 0.014, { at: [s * -0.016, -0.036, 0.024], k: 0.014 });             // heel pad
    const fingers = [[-0.037, 0.074, 0.015], [-0.0125, 0.089, 0.0158], [0.0125, 0.085, 0.0156], [0.037, 0.067, 0.0144]];
    for (const [fx, len, r] of fingers) {
      const x = fx * s * -1;
      S.loft([
        { in: b('hand'), at: [x, -0.078, 0.004], w: r * 1.12, f: r * 1.05, wt: b('hand') },
        { in: b('grip'), at: [x * 1.12, -0.002 - len * 0.3, 0.0], w: r, f: r, wt: b('grip') },
        { in: b('grip'), at: [x * 1.2, -len * 0.72, 0.007], w: r * 0.93, f: r * 0.9, wt: b('grip') },
        { in: b('grip'), at: [x * 1.24, -len, 0.019], w: r * 0.74, f: r * 0.7, wt: b('grip') },
      ], { ...DN, k: 0.01, cap0: 0.012, cap1: 0.011 });
    }
    S.cone([s * -0.04, -0.036, 0.014], [s * -0.067, -0.08, 0.036], 0.017, 0.013, { bone: b('hand'), k: 0.014 });
    // leg: big haunch, bent knee, lean shin
    S.with({ grp: 'limb', mat: 'fur', k: 0.06, bone: b('hip') });
    S.loft([
      { in: b('hip'), at: [0, 0.05, -0.01], w: 0.098, f: 0.108, b: 0.11, wt: { hips: 0.55, [b('hipH')]: 0.45 } },
      { in: b('hip'), at: [0, -0.06, 0.0], w: 0.096, f: 0.102, b: 0.108, wt: b('hipH') },
      { in: b('hip'), at: [0, -0.16, 0.0], w: 0.074, f: 0.072, b: 0.084, wt: b('hip') },
      { in: b('knee'), at: [0, 0.0, 0.006], w: 0.056, f: 0.058, b: 0.054, wt: b('kneeH') },
      { in: b('knee'), at: [0, -0.1, 0.0], w: 0.047, f: 0.043, b: 0.058, wt: b('knee') },
      { in: b('knee'), at: [0, -0.2, 0.0], w: 0.032, f: 0.031, b: 0.035, wt: b('knee') },
      { in: b('ankle'), at: [0, 0.0, -0.004], w: 0.031, f: 0.031, b: 0.031, wt: b('ankle') },
    ], { ...DN, cap0: 0.06, cap1: 0.02 });
    // foot: long and bare, heel to ball (f = up), then four toes on their own bone
    S.with({ bone: b('ankle'), mat: 'skin', k: 0.02, kc: 0.035 });
    S.loft([
      { in: b('ankle'), at: [0, -0.022, -0.04], w: 0.03, f: 0.03, b: 0.026 },
      { in: b('ankle'), at: [0, -0.03, 0.04], w: 0.036, f: 0.03, b: 0.024 },
      { in: b('ankle'), at: [0, -0.042, 0.12], w: 0.042, f: 0.022, b: 0.02 },
      { in: b('toe'), at: [0, -0.004, 0.005], w: 0.048, f: 0.019, b: 0.018, wt: b('toe') },
    ], { ...DN, cap0: 0.025, cap1: 0.012 });
    for (const [tx, len] of [[-0.036, 0.085], [-0.012, 0.105], [0.012, 0.1], [0.036, 0.078]]) {
      const x = tx * s * -1;
      S.loft([
        { in: b('toe'), at: [x, -0.004, 0.0], w: 0.0145, f: 0.0145 },
        { in: b('toe'), at: [x * 1.25, -0.006, len * 0.55], w: 0.0135, f: 0.013 },
        { in: b('toe'), at: [x * 1.4, -0.012, len], w: 0.0105, f: 0.01 },
      ], { ...DN, bone: b('toe'), k: 0.009, cap0: 0.008, cap1: 0.009 });
    }
  }

  // ------------------------------------------------------------------ neckerchief: a rolled band with a point on the chest, knotted at the back, two tails
  S.with({ grp: 'scarf', bone: 'chest', mat: 'scarf', k: 0.016, kc: 0.006, gs: 1 });
  S.torus(0.14, 0.036, { at: [0, 0.2, 0.03], rot: [0.3, 0, 0], weights: { chest: 0.6, neck: 0.4 } });
  S.loft([{ at: [0, 0.2, -0.128], w: 0.115, f: 0.014 }, { at: [0, 0.13, -0.155], w: 0.075, f: 0.013 }, { at: [0, 0.055, -0.168], w: 0.018, f: 0.011 }], { ...DN, k: 0.012, cap0: 0.01, cap1: 0.012 });   // the point of the cloth between his shoulders
  S.ellipsoid(0.042, 0.036, 0.036, { at: [0, 0.238, -0.118] });
  for (const L of ['L', 'R']) {
    S.loft([
      { in: 'scarf' + L, at: [0, 0.0, 0.01], w: 0.03, f: 0.013, wt: { chest: 0.5, ['scarf' + L]: 0.5 } },
      { in: 'scarf' + L, at: [0, -0.005, -0.07], w: 0.042, f: 0.011, wt: 'scarf' + L },
      { in: 'scarf' + L + '1', at: [0, 0.0, -0.03], w: 0.046, f: 0.01, wt: 'scarf' + L + '1' },
      { in: 'scarf' + L + '1', at: [0, 0.0, -0.13], w: 0.028, f: 0.009, wt: 'scarf' + L + '1' },
    ], { side: [1, 0, 0], k: 0.012, cap0: 0.01, cap1: 0.012 });
  }
  S.detail('scarf', (x, y, z) => fbm3(x * 28, y * 34, z * 28, 2) * 0.004, 0.02);

  S.finish();
  S.extra = {
    HS,
    eyes: [1, -1].map((s) => ({ pos: h3(s * EYE.x, EYE.y, EYE.z), r: EYE.r * HS, rot: [EYE.pitch, s * EYE.yaw, 0], s })),
    whiskers: [1, -1].map((s) => ({ pos: h3(s * 0.086, 0.045, 0.31), s })),
    brows: [1, -1].map((s) => ({ pos: h3(s * 0.1, 0.268, 0.13), s })),
    teeth: { upper: h3(0, 0.02, 0.345), lower: h3(...jl(0, -0.004, 0.296)) },
    tail: { bone: 'tail', pos: [0, -0.02, 0], r: 0.05 },
  };
  return S;
}

/** per-vertex touch-ups once the mesh exists: the pale underside, fur length by region and the direction the coat lies */
export function finishMouse(mesh, S) {
  const M = S.matIndex, P = mesh.position, N = mesh.normal, nv = mesh.nv, rig = S.rig, nb = rig.bones.length;
  const Wp = (n) => { const m = rig.world(n); return [m[3], m[7], m[11]]; };
  const head = Wp('head'), nose = [head[0], head[1] + 0.07 * HS, head[2] + 0.42 * HS];
  // which part of the body is each vertex on?  (from its strongest bones)
  const REGION = {}; rig.bones.forEach((b, i) => {
    const n = b.name; REGION[i] = /^(head|jaw|brow|lid)/.test(n) ? 'head' : /^ear/.test(n) ? 'ear' : /^(sh|el)/.test(n) ? 'arm' : /^(hand|grip)/.test(n) ? 'hand'
      : /^(hip[LR]|hipH|knee)/.test(n) ? 'leg' : /^(ankle|toe)/.test(n) ? 'foot' : /^tail/.test(n) ? 'tail' : /^scarf/.test(n) ? 'scarf' : 'body';
  });
  const axis = {}; for (const b of rig.bones) { const m = b.world; axis[b.index] = [-m[1], -m[5], -m[9]]; }    // "down the bone"
  const len = new Float32Array(nv), flow = new Float32Array(nv * 3), under = new Float32Array(nv);
  const clamp = (v) => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2];
    const reg = { head: 0, ear: 0, arm: 0, hand: 0, leg: 0, foot: 0, tail: 0, scarf: 0, body: 0 }; let ax = 0, ay = 0, az = 0;
    for (let t = 0; t < 4; t++) { const w = mesh.skinW[v * 4 + t] / 255, bi = mesh.skinI[v * 4 + t]; reg[REGION[bi]] += w; const a = axis[bi]; ax += a[0] * w; ay += a[1] * w; az += a[2] * w; }
    // ---- how long is the coat here
    const hz = (z - head[2]) / HS, hy = (y - head[1]) / HS;
    const headLen = 0.5 - 0.36 * ss(0.12, 0.36, hz) + 0.3 * ss(0.02, -0.1, hy) * ss(0.2, 0.0, hz) + 0.35 * ss(0.2, 0.27, hy) * ss(0.1, -0.05, hz);   // short on the muzzle, a ruff at the cheeks, a tuft on top
    const bodyLen = 1.0 - 0.25 * ss(0.3, 0.9, nz);
    let l = reg.head * headLen + reg.body * bodyLen + reg.ear * 0.055 + reg.arm * 0.5 + reg.leg * 0.62 + reg.tail * 0.4 + reg.hand * 0.0 + reg.foot * 0.0;
    len[v] = l;
    // ---- which way it lies: away from the nose on the head, down the body and down each limb
    let fx = 0, fy = -1, fz = -0.22;
    const hw = reg.head + reg.ear * 0.5;
    if (hw > 0) { const dx = x - nose[0], dy = y - nose[1], dz = z - nose[2], dl = Math.hypot(dx, dy, dz) || 1; fx = fx * (1 - hw) + (dx / dl) * hw; fy = fy * (1 - hw) + (dy / dl + 0.15) * hw; fz = fz * (1 - hw) + (dz / dl) * hw; }
    const lw = reg.arm + reg.leg + reg.tail + reg.ear * 0.5;
    if (lw > 0) { const k = Math.min(1, lw); fx = fx * (1 - k) + ax * k; fy = fy * (1 - k) + ay * k; fz = fz * (1 - k) + az * k; if (reg.ear > 0.3) { fx = -ax; fy = -ay; fz = -az; } }
    flow[v * 3] = fx; flow[v * 3 + 1] = fy; flow[v * 3 + 2] = fz;
    // ---- the pale underside: throat, chest, belly, inside of the limbs, under the muzzle
    let t = clamp((nz * 0.85 - ny * 0.5 + 0.12) / 0.55) * (1 - reg.head) + reg.head * clamp((-ny * 0.9 + 0.1 - Math.max(0, hy - 0.02) * 6) / 0.5);
    t *= 1 - reg.ear - reg.scarf; t = Math.max(t, reg.arm * clamp((-ny + 0.2) * 0.8) * 0.6);
    under[v] = clamp(t);
  }
  const lenS = smoothField(mesh, len, 1, 3), underS = smoothField(mesh, under, 1, 3), flowS = smoothField(mesh, flow, 3, 5);
  mesh.flow = new Int8Array(nv * 3);
  for (let v = 0; v < nv; v++) {
    const m0 = mesh.mat[v * 4], m1 = mesh.mat[v * 4 + 1], bl = mesh.mat[v * 4 + 2] / 255;
    const isFur = (m) => m === M.fur || m === M.belly;
    const furAmt = (isFur(m0) ? 1 - bl : 0) + (isFur(m1) ? bl : 0);
    if (m0 === M.fur && (m1 === M.fur || bl < 0.02 || m1 === M.belly)) { const t = underS[v]; mesh.mat[v * 4 + 1] = M.belly; mesh.mat[v * 4 + 2] = Math.round(t * t * (3 - 2 * t) * 255); }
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
