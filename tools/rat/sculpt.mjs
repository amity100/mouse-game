// TOPO's big forms, as clay (signed distance fields, tools/sculpt/sdf.mjs): trunk with thighs and sleeves, skull with neck, jaw, hand, foot.
// Each is meshed fine and then CHISELLED into planes (planes.mjs). What must be crisp or thin - ears, scarf, tail, whiskers, tufts - is
// built directly (parts.mjs, fur.mjs). Standing on all fours, nose to +z, floor y = 0. "f" of a loft = up / front, "b" = down / back.
//
// The SHAPE is blocked in with slabs (hulls) so that the chisel finds big, meant planes: the dark diamond on the haunch, the roof of the
// back, the shoulder blade, the bevel of the cheekbone. The WEIGHTS (which bone moves what) come from a second, simpler sculpt, the cage.
import { Sculpt } from '../sculpt/sdf.mjs';
import { ratRig, HS, EYE, HINGE, PAD, NOSE, jl } from './rig.mjs';

export const CLAY = [{ name: 'fur' }, { name: 'nose' }, { name: 'mouth' }, { name: 'skin' }, { name: 'socket' }, { name: 'pad' }].map((m) => ({ color: [1, 1, 1], ...m }));
const DN = { side: [-1, 0, 0] };
/** a row of cross-sections along z in world units: [z, top, bottom, half width, n (top: under 2 = a roof), nb] */
const barrel = (S, rows, o) => S.loft(rows.map(([z, top, bot, w, n = 2, nb = 2]) => { const c = bot + (top - bot) * 0.46; return { in: null, at: [0, c, z], w, f: top - c, b: c - bot, n, nb }; }), { ...DN, bone: null, ...o });

/** trunk, thighs and shins to the hock, upper arms to the middle of the forearm */
export function clayBody() {
  const S = new Sculpt(ratRig(), CLAY);
  S.with({ grp: 'body', bone: null, mat: 'fur', k: 0.05 });
  // the trunk: a round rump, a flat-topped back, a waist, a smaller chest. Narrower than the thighs: seen from behind and above there are
  // two haunches with the ridge of the back between them, then the waist, then the shoulders
  S.ellipsoid(0.205, 0.285, 0.225, { at: [0, 0.4, -0.4] });
  barrel(S, [
    [-0.42, 0.682, 0.112, 0.2, 2.1, 2.0],
    [-0.34, 0.708, 0.096, 0.21, 2.1, 1.9],
    [-0.21, 0.71, 0.086, 0.2, 2.15, 1.8],
    [-0.08, 0.694, 0.094, 0.18, 2.2, 1.8],
    [0.05, 0.676, 0.124, 0.168, 2.2, 1.9],
    [0.16, 0.66, 0.165, 0.16, 2.1, 2.0],
    [0.26, 0.662, 0.225, 0.142, 2, 2],
    [0.34, 0.68, 0.3, 0.12, 2, 2],
  ], { cap0: 0.1, cap1: 0.03, k: 0.07 });
  // the coat runs out a little onto the root of the tail
  S.cone([0, 0.408, -0.5], [0, 0.39, -0.66], 0.128, 0.084, { k: 0.05 });
  // the breast between the arms
  S.ellipsoid(0.095, 0.125, 0.08, { at: [0, 0.315, 0.285], k: 0.06 });
  for (const s of [1, -1]) {
    const m = (pts) => pts.map(([x, y, z]) => [s * x, y, z]);
    // ---- the haunch: cut out of the egg like a big stone. Its outer face is the dark diamond of the paintings; its front edge
    // stands proud of the flank and runs from the small of the back down to the knee
    S.hull(m([[0.272, 0.46, -0.33], [0.298, 0.32, -0.18], [0.278, 0.15, -0.25], [0.292, 0.3, -0.43],          // the diamond
      [0.196, 0.592, -0.32], [0.2, 0.52, -0.15], [0.238, 0.39, -0.06], [0.236, 0.25, -0.025], [0.205, 0.135, -0.07], [0.205, 0.08, -0.2], [0.205, 0.078, -0.38], [0.215, 0.17, -0.535], [0.222, 0.36, -0.575], [0.196, 0.515, -0.5],
      [0.07, 0.5, -0.33], [0.1, 0.3, -0.06], [0.08, 0.12, -0.25], [0.09, 0.3, -0.52]]), { round: 0.014, k: 0.034 });
    // the hollow of the flank in front of it
    S.ellipsoid(0.052, 0.21, 0.05, { at: [s * 0.243, 0.36, 0.018], rot: [0.16, 0, s * 0.12], k: 0.035 }).cut();
    // the hollow under the hip, between thigh and tail
    S.ellipsoid(0.034, 0.17, 0.055, { at: [s * 0.125, 0.27, -0.665], rot: [-0.25, s * 0.7, 0], k: 0.04 }).cut();
    // the crease between thigh and belly: upright, one sees a round belly between two thighs
    S.ellipsoid(0.026, 0.05, 0.21, { at: [s * 0.142, 0.07, -0.17], rot: [0, s * 0.16, 0], k: 0.03 }).cut();
    // ---- shin, to just above the hock
    S.with({ bone: 'knee' + (s > 0 ? 'L' : 'R') });
    S.loft([{ at: [0, -0.03, 0.01], w: 0.07, f: 0.075, b: 0.09 }, { at: [0, -0.12, 0.004], w: 0.055, f: 0.052, b: 0.072 }, { at: [0, -0.19, 0.004], w: 0.042, f: 0.039, b: 0.05 }, { at: [0, -0.232, 0.006], w: 0.034, f: 0.032, b: 0.037 }], { ...DN, k: 0.035, cap0: 0.04, cap1: 0.012 });
    S.with({ bone: null });
    // ---- the shoulder blade: a flat kite on the ribs, its upper corner standing up at the withers
    S.hull(m([[0.035, 0.676, 0.03], [0.045, 0.668, 0.15], [0.14, 0.6, -0.005], [0.178, 0.47, -0.01], [0.192, 0.42, 0.1], [0.174, 0.47, 0.2], [0.115, 0.6, 0.2], [0.02, 0.5, 0.1]]), { round: 0.012, k: 0.028 });
  }
  return S.finish();
}
/**
 * the left arm: the point of the shoulder and the sleeve of fur down to the middle of the forearm. A piece of its own, its round top deep inside the chest:
 * glued to the trunk, the flank would open like a bat's wing as soon as he lifts his paws
 */
export function clayArm() {
  const S = new Sculpt(ratRig(), CLAY), s = 1, m = (pts) => pts; S.with({ grp: 'body', bone: null, mat: 'fur', k: 0.05 });
  // ---- the point of the shoulder and the sleeve of fur down to the middle of the forearm
  S.hull(m([[0.186, 0.44, 0.12], [0.172, 0.42, 0.28], [0.206, 0.33, 0.2], [0.186, 0.23, 0.1], [0.166, 0.24, 0.25], [0.15, 0.35, 0.33], [0.17, 0.33, 0.07], [0.06, 0.38, 0.2], [0.07, 0.25, 0.17]]), { round: 0.012, k: 0.032 });
  S.with({ bone: 'el' + (s > 0 ? 'L' : 'R') });
  S.loft([{ at: [0, 0.075, -0.025], w: 0.06, f: 0.07, b: 0.075 }, { at: [0, 0.0, -0.016], w: 0.056, f: 0.054, b: 0.064 }, { at: [0, -0.05, -0.002], w: 0.047, f: 0.046, b: 0.05 }, { at: [0, -0.095, 0.0], w: 0.036, f: 0.036, b: 0.038 }], { ...DN, k: 0.03, cap0: 0.04, cap1: 0.012 });
  S.with({ bone: null });
  return S.finish();
}
/** which bone moves which part of the trunk */
export function cageBody() {
  const S = new Sculpt(ratRig(), CLAY);
  S.with({ grp: 'body', bone: 'hips', mat: 'fur', k: 0.05, kw: 0.11 });
  S.loft([
    { in: null, at: [0, 0.38, -0.62], w: 0.12, f: 0.2, wt: 'hips' }, { in: null, at: [0, 0.38, -0.4], w: 0.2, f: 0.3, wt: 'hips' },
    { in: null, at: [0, 0.4, -0.27], w: 0.2, f: 0.3, wt: { hips: 0.75, loin: 0.25 } }, { in: null, at: [0, 0.41, -0.15], w: 0.2, f: 0.3, wt: { loin: 0.75, spine: 0.25 } },
    { in: null, at: [0, 0.42, 0.0], w: 0.19, f: 0.28, wt: { spine: 0.75, chest: 0.25 } }, { in: null, at: [0, 0.42, 0.13], w: 0.17, f: 0.25, wt: 'chest' }, { in: null, at: [0, 0.44, 0.24], w: 0.15, f: 0.22, wt: { chest: 0.85, neck: 0.15 } }, { in: null, at: [0, 0.47, 0.34], w: 0.12, f: 0.18, wt: { chest: 0.4, neck: 0.6 } },
  ], { ...DN });
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const b = (n) => n + L;
    S.with({ k: 0.03, kw: 0.09 }).ellipsoid(0.045, 0.13, 0.1, { bone: null, at: [s * 0.13, 0.54, 0.1], rot: [0, 0, s * 0.35], weights: { [b('scap')]: 0.85, chest: 0.15 } });
    S.with({ k: 0.04, kw: 0.1 }).loft([
      { in: b('hip'), at: [s * 0.04, 0.14, -0.02], w: 0.07, f: 0.16, wt: { hips: 0.8, [b('hipH')]: 0.2 } }, { in: b('hip'), at: [s * 0.06, 0.03, -0.02], w: 0.09, f: 0.2, wt: { hips: 0.35, [b('hipH')]: 0.65 } },
      { in: b('hip'), at: [s * 0.06, -0.08, -0.01], w: 0.09, f: 0.18, wt: { [b('hipH')]: 0.45, [b('hip')]: 0.55 } }, { in: b('hip'), at: [s * 0.04, -0.18, 0], w: 0.08, f: 0.13, wt: { [b('hip')]: 0.85, [b('kneeH')]: 0.15 } },
      { in: b('hip'), at: [s * 0.02, -0.24, 0], w: 0.08, f: 0.1, wt: { [b('hip')]: 0.35, [b('kneeH')]: 0.65 } }, { in: b('knee'), at: [0, -0.1, 0], w: 0.06, f: 0.065, wt: b('knee') }, { in: b('knee'), at: [0, -0.24, 0], w: 0.036, f: 0.036, wt: b('knee') },
    ], { ...DN, bone: b('hip') });
  }
  return S.finish();
}

export function cageArm() {
  const S = new Sculpt(ratRig(), CLAY), s = 1, b = (n) => n + 'L'; S.with({ grp: 'body', bone: null, mat: 'fur' });
  S.with({ k: 0.03, kw: 0.075 }).loft([
    { in: b('sh'), at: [s * 0.03, 0.1, 0.0], w: 0.06, f: 0.09, wt: { [b('scap')]: 0.8, [b('shH')]: 0.2 } }, { in: b('sh'), at: [s * 0.02, 0.0, 0.0], w: 0.07, f: 0.09, wt: { [b('scap')]: 0.35, [b('shH')]: 0.65 } },
    { in: b('sh'), at: [0, -0.09, 0], w: 0.06, f: 0.07, wt: { [b('shH')]: 0.35, [b('sh')]: 0.65 } }, { in: b('el'), at: [0, 0.0, 0], w: 0.055, f: 0.06, wt: { [b('elH')]: 0.8, [b('sh')]: 0.2 } }, { in: b('el'), at: [0, -0.05, 0], w: 0.045, f: 0.045, wt: b('el') }, { in: b('el'), at: [0, -0.1, 0], w: 0.034, f: 0.034, wt: b('el') },
  ], { ...DN, bone: b('sh') });
  return S.finish();
}

/** skull, cheeks, muzzle, neck down to under the scarf (the jaw is a piece of its own). Symmetric; head units (HS) */
export function clayHead() {
  const S = new Sculpt(ratRig(), CLAY);
  S.with({ grp: 'head', bone: 'head', mat: 'fur', k: 0.03, gs: HS });
  // skull and muzzle: a box that turns into a wedge. Flat crown, a corner at the brow, a straight bridge down to the nose
  S.loft([
    { at: [0, 0.028, -0.105], w: 0.1, f: 0.085, b: 0.1, n: 2.2 },
    { at: [0, 0.036, -0.03], w: 0.137, f: 0.118, b: 0.128, n: 2.4 },
    { at: [0, 0.034, 0.05], w: 0.143, f: 0.124, b: 0.133, n: 2.5 },
    { at: [0, 0.024, 0.12], w: 0.119, f: 0.106, b: 0.126, n: 2.6 },
    { at: [0, 0.006, 0.182], w: 0.086, f: 0.082, b: 0.092, n: 2.6 },
    { at: [0, -0.003, 0.24], w: 0.06, f: 0.062, b: 0.064, n: 2.4 },
    { at: [0, -0.006, 0.286], w: 0.04, f: 0.04, b: 0.047, n: 2.1 },
  ], { ...DN, cap0: 0.045, cap1: 0.03 });
  for (const s of [1, -1]) {
    const m = (pts) => pts.map(([x, y, z]) => [s * x, y, z]);
    // cheekbone: a bevel running back from under the eye; the full cheek below it, hanging a little over the jaw
    S.hull(m([[0.08, 0.004, 0.19], [0.13, 0.008, 0.105], [0.151, 0.004, 0.02], [0.138, -0.055, 0.09], [0.134, -0.085, 0.015], [0.092, -0.056, 0.178], [0.08, -0.092, 0.186], [0.112, -0.114, 0.1], [0.108, -0.124, 0.05], [0.04, 0.0, 0.05], [0.03, -0.07, 0.08]]), { round: 0.01, k: 0.028 });          // (the cheek hides the jaw as far as the whisker pads: his mouth is small)
    // whisker pads: two big soft cushions hanging over the mouth
    S.ellipsoid(0.041, 0.039, 0.05, { at: [s * PAD[0], PAD[1], PAD[2]], rot: [0.12, s * 0.12, 0], mat: 'pad', k: 0.014, kc: 0.01 });
    // the brow: a hard little roof over the eye, from the bridge of the nose to the temple
    S.hull(m([[0.022, 0.122, 0.142], [0.05, 0.115, 0.168], [0.106, 0.113, 0.128], [0.133, 0.1, 0.068], [0.03, 0.158, 0.08], [0.09, 0.15, 0.052], [0.04, 0.05, 0.11]]), { round: 0.007, k: 0.02 });
  }
  // under the muzzle: flat (the mouth itself is cut into it further down)
  S.with({ mat: 'pad', k: 0.01, kc: 0.004 }).hull([[0.06, -0.0705, 0.4], [-0.06, -0.0705, 0.4], [0.075, -0.0705, 0.185], [-0.075, -0.0705, 0.185], [0.06, -0.13, 0.4], [-0.06, -0.13, 0.4], [0.075, -0.13, 0.13], [-0.075, -0.13, 0.13]], { round: 0.004 }).cut();
  // ---- eye sockets
  for (const s of [1, -1]) S.with({ k: 0.01, mat: 'socket', kc: 0.01 }).sphere(EYE.r + 0.006, { at: [s * EYE.x, EYE.y, EYE.z] }).cut();
  // ---- nose leather: a small blunt heart, nostrils, the groove down to the lip
  S.with({ bone: 'nose', mat: 'nose', k: 0.007, kc: 0.004 });
  { const N = (x, y, z) => [x, y, z + 0.03];
    S.hull([N(0.03, 0.014, -0.016), N(-0.03, 0.014, -0.016), N(0.022, 0.024, 0.0), N(-0.022, 0.024, 0.0), N(0.022, 0.0, 0.018), N(-0.022, 0.0, 0.018), N(0.007, -0.024, 0.01), N(-0.007, -0.024, 0.01), N(0.027, -0.008, -0.01), N(-0.027, -0.008, -0.01), N(0, -0.022, -0.012)], { round: 0.005 });
    for (const s of [1, -1]) S.ellipsoid(0.0065, 0.005, 0.009, { at: N(s * 0.023, -0.005, 0.009), rot: [0, s * 0.8, s * 0.6], k: 0.004, mat: 'mouth', kc: 0.003 }).cut(); }
  S.with({ bone: 'head', mat: 'pad' }).cone([0, -0.03, 0.334], [0, -0.086, 0.31], 0.004, 0.007, { k: 0.01, recolor: false }).cut();
  // ---- the neck: thick, runs down under the scarf
  S.with({ grp: 'neck', gs: 1, bone: 'neck', mat: 'fur', k: 0.05 });
  S.loft([
    { in: 'neck', at: [0, -0.01, -0.03], w: 0.132, f: 0.135, b: 0.155 }, { in: 'neck', at: [0, 0.014, 0.05], w: 0.126, f: 0.126, b: 0.142 },
    { in: 'head', at: [0, 0.01, 0.01], w: 0.126, f: 0.115, b: 0.126 }, { in: 'head', at: [0, 0.006, 0.07], w: 0.108, f: 0.09, b: 0.1 },
  ], { ...DN, cap0: 0.03, cap1: 0.05 });
  // ---- the mouth: a dark hollow, a little wider than the jaw that shuts it, as deep as the throat
  { const P = [[0.06, 0.1], [0.05, 0.165], [0.036, 0.21], [0.025, 0.25], [0.018, 0.27]], q = []; for (const [x, z] of P) for (const s of [1, -1]) q.push([s * x, -0.064, z], [s * x, -0.15, z]); S.with({ grp: 'head', bone: 'head', gs: HS, mat: 'mouth', k: 0.005, kc: 0.003 }).hull(q, { round: 0.003 }).cut(); }
  return S.finish();
}
export function cageHead() {
  const S = new Sculpt(ratRig(), CLAY);
  S.with({ grp: 'head', bone: 'head', mat: 'fur', k: 0.04, kw: 0.07, gs: HS });
  S.loft([{ at: [0, 0.03, -0.1], w: 0.1, f: 0.1 }, { at: [0, 0.036, 0.05], w: 0.14, f: 0.14 }, { at: [0, 0.0, 0.185], w: 0.088, f: 0.09 }, { at: [0, -0.004, 0.276], w: 0.046, f: 0.048, wt: { head: 0.9, nose: 0.1 } }, { at: [0, -0.004, 0.322], w: 0.03, f: 0.03, wt: { head: 0.35, nose: 0.65 } }], { ...DN });
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    S.with({ kw: 0.06 }).ellipsoid(0.05, 0.06, 0.08, { at: [s * 0.1, -0.05, 0.07], weights: { ['cheek' + L]: 0.8, head: 0.2 } });
    S.with({ kw: 0.03 }).ellipsoid(0.041, 0.042, 0.054, { at: [s * PAD[0], PAD[1], PAD[2]], weights: { ['pad' + L]: 0.85, head: 0.15 } });
    S.with({ kw: 0.03 }).ellipsoid(0.05, 0.018, 0.06, { at: [s * 0.075, 0.126, 0.115], rot: [0.3, s * 0.4, 0], weights: { ['brow' + L]: 0.85, head: 0.15 } });
  }
  S.with({ kw: 0.02 }).sphere(0.026, { at: [0, NOSE[1], NOSE[2]], weights: { nose: 1 } });
  S.with({ grp: 'neck', gs: 1, bone: 'neck', kw: 0.1 });
  S.loft([{ in: 'neck', at: [0, -0.01, -0.03], w: 0.128, f: 0.14, wt: { chest: 0.5, neck: 0.5 } }, { in: 'neck', at: [0, 0.014, 0.045], w: 0.122, f: 0.13, wt: { neck: 0.85, head: 0.15 } }, { in: 'head', at: [0, 0.01, 0.0], w: 0.12, f: 0.12, wt: { neck: 0.4, head: 0.6 } }], { ...DN });
  return S.finish();
}

/** the lower jaw: short, tucked under the pads; its upper side is the floor of the mouth */
export function clayJaw() {
  const S = new Sculpt(ratRig(), CLAY);
  S.with({ grp: 'jaw', bone: 'jaw', mat: 'fur', k: 0.02, gs: HS });
  S.loft([
    { at: jl(0, -0.096, 0.04), w: 0.078, f: 0.032, b: 0.036 }, { at: jl(0, -0.094, 0.11), w: 0.064, f: 0.028, b: 0.036, n: 2.4 }, { at: jl(0, -0.087, 0.165), w: 0.045, f: 0.022, b: 0.034, n: 2.6 },
    { at: jl(0, -0.08, 0.206), w: 0.031, f: 0.016, b: 0.027, n: 2.4 }, { at: jl(0, -0.076, 0.232), w: 0.021, f: 0.011, b: 0.016 },
  ], { ...DN, cap0: 0.03, cap1: 0.016 });
  S.with({ mat: 'mouth', k: 0.006, kc: 0.003 }).hull([[0.04, -0.069, 0.4], [-0.04, -0.069, 0.4], [0.1, -0.069, 0.06], [-0.1, -0.069, 0.06], [0.04, -0.02, 0.4], [-0.04, -0.02, 0.4], [0.1, -0.02, 0.06], [-0.1, -0.02, 0.06]].map((p) => jl(...p)), { round: 0.003 }).cut();
  return S.finish();
}
void HINGE;

/** the knot on his nape: a fat wrapped ball, a band thrown over it, two short ears of cloth where the ends come out */
export function clayKnot() {
  const S = new Sculpt(ratRig(), CLAY), Q = 1.3, H = (l) => l.map((p) => p.map((v) => v * Q));          // (Q: a real lump of cloth, folded over itself: one sees it from behind all the time)
  S.with({ grp: 'knot', bone: 'knot', mat: 'fur', k: 0.012 });
  S.ellipsoid(0.05 * Q, 0.04 * Q, 0.046 * Q, { at: [0, 0.012 * Q, 0] });
  for (const s of [1, -1]) {
    S.hull(H([[s * 0.02, 0.03, 0.02], [s * 0.075, 0.032, 0.012], [s * 0.088, 0.004, 0.02], [s * 0.03, -0.012, 0.02], [s * 0.02, 0.026, -0.022], [s * 0.072, 0.022, -0.024], [s * 0.08, -0.006, -0.02], [s * 0.03, -0.014, -0.022]]), { round: 0.006 });          // the band runs into it from both sides
    S.hull(H([[s * 0.008, 0.03, -0.02], [s * 0.05, 0.034, -0.03], [s * 0.012, 0.0, -0.02], [s * 0.052, -0.004, -0.03], [s * 0.02, 0.028, -0.075], [s * 0.06, 0.024, -0.078], [s * 0.022, 0.006, -0.075], [s * 0.058, 0.002, -0.078]]), { round: 0.005 });       // the ends leave it backwards
  }
  S.torus(0.036 * Q, 0.017 * Q, { at: [0, 0.012 * Q, 0], rot: [0, 0, Math.PI / 2 - 0.25], k: 0.006 });          // the loop over the ball
  S.cone(...H([[0.02, 0.062, 0.02], [0.02, 0.05, -0.05]]), 0.004, 0.004, { k: 0.01 }).cut();
  return S.finish();
}
