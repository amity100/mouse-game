// TOPO's colours. Every plane is one stroke of paint: a blue-slate back with lighter and darker planes, a dark diamond on the haunch,
// a pale edge along the thigh, cream underneath and on the breast, a white muzzle, pink skin. All values are sRGB.
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

export const C = {
  steel: [0.485, 0.482, 0.512], slate: [0.378, 0.372, 0.398], deep: [0.292, 0.283, 0.305], dark: [0.236, 0.226, 0.246], black: [0.085, 0.08, 0.105],
  ash: [0.462, 0.442, 0.446], dusk: [0.366, 0.342, 0.35], sand: [0.6, 0.53, 0.482], cream: [0.85, 0.775, 0.695], white: [0.97, 0.925, 0.86], tip: [0.93, 0.85, 0.74],
  skin: [0.98, 0.55, 0.47], skinLow: [0.8, 0.35, 0.325], skinRed: [0.94, 0.43, 0.38], tail: [0.96, 0.5, 0.455], tailLow: [0.72, 0.275, 0.29], tailBand: [1.0, 0.66, 0.585],
  earOut: [0.97, 0.55, 0.45], earIn: [1.0, 0.68, 0.53], earMid: [0.97, 0.53, 0.38], earDeep: [0.62, 0.16, 0.13], earRim: [1.0, 0.85, 0.72], vein: [0.86, 0.32, 0.275],
  scarf: [0.55, 0.014, 0.11], scarfLit: [0.78, 0.04, 0.12], scarfFold: [0.26, 0.005, 0.06], fly: [0.8, 0.045, 0.06], flyLit: [0.95, 0.125, 0.085], flyFold: [0.5, 0.016, 0.045], nose: [0.98, 0.47, 0.43], tongue: [0.93, 0.42, 0.42], tooth: [1.0, 0.96, 0.83], mouth: [0.32, 0.06, 0.09], lid: [0.3, 0.285, 0.32], lash: [0.06, 0.05, 0.07],
};
const spot = (p, c, r) => { const d = Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]); return ss(1.25, 0.6, d); };

/** how much a place is SOFT FUR (1) rather than broad planes (0): breast, belly, throat, the inside of the arms and the cheeks are fur, rump and back are planes (art/targets/p1, p2, p4) */
export const softBody = (p, n) => cl(Math.max(ss(0.1, -0.5, n[1]) * ss(-0.62, -0.4, p[2]), ss(0.0, 0.22, p[2]) * ss(0.66, 0.5, p[1]), 0.45 * ss(-0.12, 0.12, p[2])));
export const softHead = (h, n) => cl(0.42 + 0.58 * Math.max(ss(0.03, -0.04, h[1]), ss(0.0, -0.1, h[2]), 0.7 * ss(0.17, 0.22, h[2])) - 0.12 * ss(0.5, 0.9, n[1]));
/** fur is painted wet in wet: the luck of the single plane counts for little there */
export const calm = (r, k) => [r[0] + (0.5 - r[0]) * k, r[1] + (0.5 - r[1]) * k];
export const FURV = (k) => 0.46 + 0.32 * k;          // (into the `fur` of a corner; blades have 1)
/** the coat of the trunk. p: rest position, n: normal of the plane, r: [0..1, 0..1] the plane's own luck */
export function coat(p, n, r) {
  const x = Math.abs(p[0]), y = p[1], z = p[2], sx = p[0] < 0 ? -1 : 1, nx = n[0] * sx;
  // from the ridge down: steel, slate, deep
  let c = mix(C.slate, C.steel, ss(0.55, 0.92, n[1]) * ss(0.5, 0.66, y) * (0.15 + 0.85 * r[0])); c = mix(c, C.deep, ss(0.36, 0.14, y) * 0.75);
  // the front half is warmer and rougher than the rump
  c = mix(c, C.dusk, ss(-0.02, 0.12, z) * 0.62 * (1 - ss(0.75, 1, n[1]) * 0.5));
  // the planes under the hips are darker, the side of the back has one pale slab that runs down into the thigh
  c = mix(c, C.steel, 0.55 * spot([x, y, z], [0.2, 0.58, -0.42], [0.1, 0.12, 0.09]));
  // the dark diamond on the haunch
  c = mix(c, C.dark, 0.9 * spot([x, y, z], [0.285, 0.3, -0.3], [0.1, 0.17, 0.155]));
  // the edge of the thigh catches the light: sand, almost cream
  c = mix(c, C.sand, 0.5 * ss(-0.115, -0.045, z) * ss(0.05, 0.0, z) * ss(0.19, 0.23, x) * ss(0.46, 0.3, y));
  c = mix(c, C.ash, 0.7 * spot([x, y, z], [0.24, 0.13, -0.16], [0.09, 0.07, 0.16]));
  // shoulder blade and shoulder
  c = mix(c, C.ash, 0.55 * spot([x, y, z], [0.17, 0.55, 0.08], [0.08, 0.1, 0.1])); c = mix(c, C.deep, 0.6 * spot([x, y, z], [0.19, 0.4, 0.05], [0.06, 0.12, 0.05]));
  // sleeve: grey at the shoulder, sand at the elbow, cream at the cuff
  const sl = ss(0.05, 0.11, z) * ss(0.36, 0.2, y) * ss(0.07, 0.11, x); c = mix(c, C.ash, sl * 0.75); c = mix(c, C.sand, sl * ss(0.2, 0.11, y) * 0.8);
  // belly, breast and throat: cream, reaching up between the arms and in front of the thigh
  const under = Math.max(ss(-0.1, -0.62, n[1]) * ss(0.36, 0.2, y) * ss(-0.5, -0.4, z) * (1 - ss(0.125, 0.17, x) * ss(0.02, -0.05, z)), ss(0.24, 0.3, z) * ss(0.5, 0.42, y) * ss(0.16, 0.1, x), ss(0.27, 0.17, y) * ss(-0.06, 0.02, z) * ss(0.24, 0.2, x) * ss(0.16, 0.05, z)); c = mix(c, C.cream, cl(under));
  // the cleft under the tail and the inside of the legs
  c = mix(c, C.dark, 0.7 * Math.max(ss(-0.44, -0.53, z) * ss(0.2, 0.12, x), ss(-0.2, -0.4, z) * ss(0.115, 0.14, x) * ss(0.2, 0.16, x)) * ss(0.33, 0.22, y));
  return luck(c, r, 0.13, 0.5);
}
/** the coat of the head, in head units */
export function coatHead(h, n, r) {
  const x = Math.abs(h[0]), y = h[1], z = h[2], nx = Math.abs(n[0]);
  let c = mix(mix(C.ash, C.slate, 0.35), C.steel, 0.3 + 0.35 * ss(0.05, -0.08, z));
  c = mix(c, C.slate, ss(0.0, -0.1, z) * 0.75);
  c = mix(c, [0.53, 0.52, 0.545], ss(0.55, 0.9, n[1]) * ss(0.02, 0.1, z));                                   // the forehead
  c = mix(c, C.sand, ss(0.125, 0.22, z) * 0.9);                                                              // the bridge of the nose goes sandy
  c = mix(c, C.dusk, 0.85 * ss(0.075, 0.1, x) * ss(0.028, -0.005, y) * ss(-0.075, -0.03, y) * ss(0.19, 0.12, z));          // the shadow under the cheekbone, from the ear to below the eye
  c = mix(c, C.cream, ss(-0.035, -0.085, y) * ss(0.4, 0.05, n[1]));                                                 // jowls
  c = mix(c, C.ash, 0.7 * spot([x, y, z], [0.11, 0.012, 0.15], [0.035, 0.022, 0.05]));                          // a pale plane under the eye
  c = mix(c, C.white, ss(0.185, 0.25, z) * ss(0.006, -0.026, y));                                             // muzzle
  c = mix(c, C.white, 0.35 * spot([x, y, z], [0.06, 0.126, 0.12], [0.05, 0.02, 0.06]) * ss(0.2, 0.6, n[1]));
  void nx;
  return luck(c, r, 0.1, 0.35);
}
/** neck: dark and rough at the nape, cream at the throat */
export function coatNeck(p, n, r) { let c = mix(C.slate, C.deep, 0.5); c = mix(c, C.dusk, 0.4); c = mix(c, C.cream, ss(0.1, -0.55, n[1])); return luck(c, r, 0.14, 0.4); }
/** nobody mixes the same grey twice: value and warmth differ from stroke to stroke */
export function luck(c, r, v, h) { const k = 1 + v * (r[0] * 2 - 1), w = h * 0.1 * (r[1] * 2 - 1); return [cl(c[0] * k * (1 + w)), cl(c[1] * k), cl(c[2] * k * (1 - w))]; }

/** the paint box handed to parts.mjs */
export const BOX = {
  skin: (kind, t) => ({ c: kind === 'low' ? mix(C.skinLow, C.skinRed, 0.35 * cl(t)) : kind === 'arm' ? mix(C.skinRed, C.skin, 0.55 + 0.4 * t) : mix(C.skin, C.skinRed, 0.5 * ss(0.5, 1, t)), rough: 0.6, skin: 1, thin: kind === 'low' ? 0.2 : 0.3, ao: kind === 'low' ? 0.72 : 1 }),
  ear: (r, a, y, side) => {
    let c = side === 'in' ? mix(C.earMid, C.earIn, ss(0.3, 0.85, r)) : mix(C.earMid, C.earOut, ss(0.1, 0.7, r)); if (side === 'in') { c = mix(c, C.earDeep, ss(0.42, 0.12, r)); c = mix(c, C.skinRed, 0.55 * ss(-0.25, -0.9, Math.sin(a)) * ss(0.75, 0.2, y)); } else c = mix(c, C.dusk, 0.75 * ss(0.2, 0.02, y));
    if (r > 0.88) c = mix(c, C.earRim, r > 0.98 ? 1 : 0.35); return { c, rough: 0.7, skin: 1, thin: side === 'in' ? lerp(0.35, 1, ss(0.2, 0.5, r)) : lerp(0.3, 1, ss(0.08, 0.3, y)), ao: side === 'in' ? lerp(0.45, 1, ss(0.1, 0.6, r)) : lerp(0.6, 1, ss(0.02, 0.2, y)) };
  },
  vein: (side) => ({ c: side === 'in' ? C.vein : mix(C.vein, C.earOut, 0.25), rough: 0.7, skin: 1, thin: 0.55, ao: 1 }),
  tail: (u, up, band, lk = 0.5) => ({ c: mix(mix(mul(mix(mix(C.tail, C.skinRed, 0.5 * lk), C.tailLow, ss(0.35, -0.8, up) * 0.8), (0.93 + 0.12 * lk) * (1 - 0.3 * ss(0.3, 0.05, u))), C.tailBand, band * (0.35 + 0.65 * ss(-0.6, 0.4, up)) * ss(0.03, 0.12, u)), up > 0 ? [0.42, 0.2, 0.24] : [0.24, 0.09, 0.12], ss(0.4, 0.05, u) * 0.85), rough: 0.62, skin: ss(0, 0.05, u), thin: 0.3 * ss(0.05, 1, u), ao: (up < -0.3 ? 0.62 : 1) * (0.5 + 0.5 * ss(0.0, 0.14, u)) }),          // (it comes out of the coat: plum in the shade of the fur, pink further out)
  scarf: (v, lift, j) => ({ c: j === 9 ? C.scarfFold : mix(C.scarfFold, mix(C.scarf, C.scarfLit, ss(0.024, 0.044, lift)), ss(0.004, 0.026, lift)), rough: 0.8, skin: 0, thin: 0.3, ao: lerp(0.6, 1, ss(0, 0.025, lift)), clean: 0.55 }),
  lid: (up, j) => ({ c: j === 0 ? (up > 0 ? C.lash : [0.3, 0.2, 0.22]) : up > 0 ? mix(C.slate, C.dusk, 0.6) : mix(C.dusk, C.ash, 0.5), rough: 0.85, ao: j === 0 ? 0.7 : 1, clean: j === 0 ? 1 : 0 }),
  whisker: (t) => ({ c: mix(C.cream, C.white, t), rough: 0.6, skin: 0, thin: 1, fur: 1 }),
  gum: { c: C.mouth, rough: 0.5, ao: 0.5, clean: 1 }, lip: { c: mix(C.cream, C.sand, 0.5), rough: 0.88, fur: 0.5 },
  tooth: { c: C.tooth, rough: 0.35, ao: 0.95, clean: 1 }, tongue: () => ({ c: C.tongue, rough: 0.45, skin: 1, thin: 0.3, ao: 0.85, clean: 1 }),
};
