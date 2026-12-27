// THE GRADE: the last step of the picture. A small cube of colours (33 x 33 x 33) that says what every colour of the finished frame becomes. It is computed here from a few
// numbers measured on the pictures that set the style (art/ref_*): how dark the darks are, how bright the lights, and which way each brightness leans -
// wine-red darks, terracotta middle tones, peach lights - while the greens and blues keep their own colour.
import * as THREE from 'three';
import * as CUBES from './luts.js';

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** a smooth rising curve through points [[x, y]...] (monotone cubic) */
export function curve(pts) {
  const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => { if (x <= pts[0][0]) return pts[0][1] * (pts[0][0] > 0 ? x / pts[0][0] : 1); let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = Math.min(1, (x - pts[i][0]) / h), a = pts[i][1], b = pts[i + 1][1], t2 = t * t, t3 = t2 * t; return a * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + b * (-2 * t3 + 3 * t2) + h * m[i + 1] * (t3 - t2); };
}
/** p: { curve: [[in, out]...] (brightness, as seen), lean: [[brightness, r, g, b]...] (the colour a grey of that brightness leans to, 0..255), pull (0..1: how far), sat, cool (0..1: how much of the pull blues and greens feel) } */
export function makeLut(p, N = 33) {
  const f = curve(p.curve), F = (p.fin || []).map((q) => (q ? curve(q) : (x) => x)), L = p.lean.map(([l, r, g, b]) => { const y = lum(r, g, b) || 1; return [l, r / y, g / y, b / y]; }), D = new Uint8Array(N * N * N * 4), pull = p.pull ?? 0.4, sat = p.sat ?? 1, cool = p.cool ?? 0.35;
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    let r = i / (N - 1), g = j / (N - 1), b = k / (N - 1); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx > 0 ? (mx - mn) / mx : 0;
    // a green or a blue under warm lamps is nearly grey: give it its own colour back
    const cold = mx > 0 ? clamp((Math.max(b, g) - r) / mx * 5 + 0.22) : 0, green = cold * clamp((g - b) / (mx + 1e-4) * 6 + 0.9), S = (sat + (p.coolSat ?? 0.45) * green - (p.blueCalm ?? 0.18) * (cold - green)) * (1 - 0.3 * clamp((c - 0.74) / 0.26)), l0 = lum(r, g, b); r = l0 + (r - l0) * S; g = l0 + (g - l0) * S; b = l0 + (b - l0) * S;
    // yellow lamps: their light in the pictures is orange turning to peach, never lemon
    // (a thing that really is yellow - a lemon, a cheese, brass - is a stronger yellow than any lamplight: it keeps it)
    if (r > g && g > b) { const h = (g - b) / (r - b + 1e-5), own = clamp(((r - b) / (r + 1e-4) - 0.62) / 0.22) * clamp((h - 0.52) / 0.18), h2 = h - (p.peach ?? 0.12) * (1 - 0.8 * own) * clamp(h * 1.6) * (1 - clamp((h - 0.92) / 0.08) * 0.4), lift = (p.cream ?? 0.13) * (1 - own) * clamp((r - 0.35) / 0.5); b += (r - b) * lift; g = b + (r - b) * h2; }
    // crimson and pink under lamps: back to the red of clay and wine (blue no higher than a little over green)
    if (p.rust && r > g && b > g) { const lim = g + (r - g) * 0.1, k = p.rust * clamp((r - b) / (mx + 1e-4) * 2.2); if (b > lim) { const d = (b - lim) * k; b -= d; g += d * 0.22; } }
    // how bright it looks: a strong colour looks brighter than its grey
    const l = lum(r, g, b), m = l + (mx - l) * 0.5 * c, y = f(m), kk = m > 1e-4 ? y / m : 0; let R = r * kk, G = g * kk, B = b * kk; const Y = l * kk;
    // greys lean the way the pictures do; what has a colour of its own keeps it
    let q = 0; while (q < L.length - 2 && Y > L[q + 1][0]) q++; const t = clamp((Y - L[q][0]) / (L[q + 1][0] - L[q][0])), s = t * t * (3 - 2 * t), lr = L[q][1] + (L[q + 1][1] - L[q][1]) * s, lg = L[q][2] + (L[q + 1][2] - L[q][2]) * s, lb = L[q][3] + (L[q + 1][3] - L[q][3]) * s;
    const w = pull * (1 - (green + (cold - green) * clamp(c * 1.8)) * (1 - cool)) * (1 - 0.8 * clamp((c - 0.3) / 0.5)); R += (Y * lr - R) * w; G += (Y * lg - G) * w; B += (Y * lb - B) * w;
    const top = Math.max(R, G, B), y2 = lum(R, G, B); if (top > 1) { const u = Math.min(1, (top - 1) / (top - y2 + 1e-4)); R += (y2 - R) * u; G += (y2 - G) * u; B += (y2 - B) * u; }                                // too bright for the screen: towards white, not into a flat colour
    if (F.length) { R = F[0](clamp(R)); G = F[1](clamp(G)); B = F[2](clamp(B)); }
    D[o] = Math.round(clamp(R) * 255); D[o + 1] = Math.round(clamp(G) * 255); D[o + 2] = Math.round(clamp(B) * 255); D[o + 3] = 255;
  }
  return volume(D, N);
}
function volume(D, N) {
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** what the five pictures have in common (tools: scratch measurement of their brightness bands) */
export const LEAN = [[0.02, 28, 5, 6], [0.10, 62, 18, 21], [0.22, 100, 43, 42], [0.40, 163, 83, 68], [0.62, 222, 138, 99], [0.88, 244, 212, 168], [1, 255, 246, 232]];
export const LUTS = {
  golden: { curve: [[0, 0], [0.12, 0.06], [0.18, 0.125], [0.27, 0.262], [0.4, 0.44], [0.58, 0.655], [0.78, 0.86], [1, 1]], lean: LEAN, pull: 0.4, sat: 1.1, cool: 0.25, coolSat: 0.55 },
};
// the hall by candle light (measured on the two pictures of the hall): the reds are terracotta and wine, not crimson; the middle tones sit higher
LUTS.candle = { curve: [[0, 0], [0.09, 0.022], [0.135, 0.055], [0.178, 0.135], [0.225, 0.235], [0.33, 0.395], [0.53, 0.60], [0.74, 0.82], [1, 1]], lean: [[0.02, 29, 4, 6], [0.10, 63, 18, 24], [0.22, 103, 43, 48], [0.40, 166, 82, 77], [0.62, 225, 137, 100], [0.88, 248, 213, 157], [1, 255, 246, 232]], pull: 0.42, sat: 1.04, cool: 0.2, coolSat: 0.5, rust: 0.28 };
// the last step, colour by colour (measured: our frames against the pictures of the same place): the darks are deep and warm - no violet veil over them -
// while a real blue, a night window, a shadow in moonlight, keeps its place higher up
const DEEP_G = [[0, 0], [0.05, 0.01], [0.075, 0.05], [0.11, 0.1], [0.16, 0.166], [0.24, 0.262], [0.36, 0.38], [0.6, 0.6], [1, 1]], DEEP_B = [[0, 0], [0.08, 0.014], [0.11, 0.045], [0.15, 0.098], [0.185, 0.16], [0.23, 0.236], [0.34, 0.36], [0.6, 0.605], [1, 1]];
LUTS.candle.fin = [[[0, 0], [0.08, 0.085], [0.15, 0.178], [0.35, 0.36], [0.6, 0.6], [1, 1]], DEEP_G, DEEP_B];
LUTS.golden.fin = [[[0, 0], [0.1, 0.09], [0.21, 0.212], [0.34, 0.325], [0.53, 0.49], [0.7, 0.655], [0.85, 0.83], [1, 1]], [[0, 0], [0.06, 0.018], [0.09, 0.066], [0.13, 0.123], [0.2, 0.2], [1, 1]], [[0, 0], [0.1, 0.025], [0.13, 0.058], [0.15, 0.09], [0.175, 0.148], [0.21, 0.215], [0.3, 0.315], [1, 1]]];
// the alley at night: the same warm lamps, a cooler dark
LUTS.moon = { ...LUTS.candle, curve: [[0, 0], [0.09, 0.04], [0.135, 0.09], [0.178, 0.165], [0.225, 0.262], [0.33, 0.43], [0.53, 0.65], [0.74, 0.85], [1, 1]], pull: 0.34, cool: 0.12, coolSat: 0.6, blueCalm: 0, rust: 0.4,
  fin: [[[0, 0], [0.08, 0.08], [0.15, 0.17], [0.35, 0.37], [0.6, 0.62], [1, 1]], [[0, 0], [0.05, 0.02], [0.08, 0.062], [0.12, 0.118], [0.2, 0.215], [0.36, 0.38], [1, 1]], [[0, 0], [0.08, 0.035], [0.11, 0.07], [0.15, 0.125], [0.19, 0.185], [0.3, 0.32], [1, 1]]] };
/** a grade computed from the pictures themselves (tools/grade/match.py): 17 x 17 x 17 colours, three bytes each */
function cube(b64, pts, gry, blu, dep) {
  const s = atob(b64), n = s.length / 3, N = Math.round(Math.cbrt(n)), D = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) D[i * 4 + k] = s.charCodeAt(i * 3 + k); D[i * 4 + 3] = 255; }
  if (pts) {      // ... and its last touch: how deep the darks lie, how high the lamplight (measured on whole frames against the pictures). Half on the brightness, half colour by colour
    const f = curve(pts.map((p) => p.map((v) => v / 255))); for (let i = 0; i < n; i++) { const c = [0, 1, 2].map((k) => D[i * 4 + k] / 255), l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, q = l > 1e-3 ? f(l) / l : 0; for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.round(clamp((c[k] * q + f(c[k])) / 2) * 255); }
  }
  if (gry) {      // ... and what has hardly any colour of its own - linen in the shade, silver hair, iron, a grey coat - is painted in mauve and plum (art/targets/p1, p2: never a blue thing in the room but the night in its windows)
    const L = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, st = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
    for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
      const mx = Math.max(i, j, k), w = mx ? (1 - st(gry.from, gry.to, (mx - Math.min(i, j, k)) / mx)) * gry.k : 0; if (w <= 0) continue;
      const Y = L([D[o], D[o + 1], D[o + 2]]), li = L([i, j, k]), M = Y < 90 ? mix(gry.lo || [1.3, 0.86, 0.95], gry.mid, st(20, 90, Y)) : mix(gry.mid, gry.hi || [1.04, 0.99, 0.95], st(150, 235, Y)), c = [i, j, k].map((v, q) => (1 + gry.own * (v / li - 1)) * M[q]), lc = L(c);
      for (let q = 0; q < 3; q++) D[o + q] = Math.round(D[o + q] * (1 - w) + Math.min(255, Y * c[q] / lc) * w);
    }
  }
  if (blu) {      // ... and a real blue is the night: deep navy, violet where it grows light, never azure
    const P = blu.pal, st = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
    for (let o = 0; o < D.length; o += 4) {
      const R = D[o], G = D[o + 1], B = D[o + 2], w = B > 12 ? st(blu.from, blu.to, (B - R) / B) * st(-0.12, 0.12, (B - G) / B) * blu.k : 0; if (w <= 0) continue;
      const Y = (R * 0.3 + G * 0.59 + B * 0.11) * blu.dim; let q = 0; while (q < P.length - 2 && Y > P[q + 1][0]) q++; const t = clamp((Y - P[q][0]) / (P[q + 1][0] - P[q][0]));
      for (let k = 0; k < 3; k++) D[o + k] = Math.round(D[o + k] * (1 - w) + (P[q][k + 1] + (P[q + 1][k + 1] - P[q][k + 1]) * t) * w);
    }
  }
  if (dep) {      // ... and the depths: under the lamps the darkest corners are red-brown, burnt, never plum (art/targets/p4, p5: at every brightness below a third the blue is a third of the red). What is really green or blue stays so
    const st = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
    for (let o = 0; o < D.length; o += 4) {
      const R = D[o], G = D[o + 1], B = D[o + 2], Y = R * 0.3 + G * 0.59 + B * 0.11, mx = Math.max(R, G, B); if (mx < 2) continue;
      const w = (1 - st(dep.from, dep.to, Y)) * st(-0.35, 0.05, (R - B) / mx) * st(-0.2, 0.06, (R - G) / mx); if (w <= 0) continue;
      const c = [R, G, B].map((v, k) => v * (1 + (dep.mul[k] - 1) * w)), q = Y / (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11); for (let k = 0; k < 3; k++) D[o + k] = Math.min(255, Math.round(c[k] * q));
    }
  }
  return volume(D, N);
}
/** [as the cube gives it, as it is shown] (0..255) */
const TONE = {
  candle: [[0, 0], [30, 21], [44, 38], [67, 65], [96, 102], [127, 140], [149, 164], [201, 213], [255, 255]],
  golden: [[0, 0], [30, 20], [45, 37], [64, 59], [98, 97], [143, 146], [182, 187], [229, 232], [255, 255]],
  moon: [[0, 0], [30, 22], [45, 39], [67, 65], [96, 99], [127, 134], [160, 170], [210, 217], [255, 255]],
};
/** where greys go: up to which strength of colour (from .. to) a colour counts as a grey, how far it is pulled (k), towards what (mid), how much of its own colour it keeps */
const GREY = { candle: { from: 0.36, to: 0.7, k: 1, mid: [1.16, 0.9, 0.96], own: 0.6 }, golden: { from: 0.3, to: 0.62, k: 0.7, mid: [1.1, 0.94, 0.98], own: 0.8 },
  moon: { from: 0.34, to: 0.66, k: 0.85, lo: [1.3, 0.85, 1.08], mid: [1.02, 0.93, 1.28], hi: [1.03, 0.98, 1.08], own: 0.75 } };          // (moon: measured on the rat's coat, the steam and the chef's sleeve of p3: plum in the dark, lavender in the light)
/** what a strong blue becomes, by its brightness (measured on the night windows of p1 and p2) */
const NAVY = [[0, 0, 0, 6], [20, 22, 20, 54], [47, 39, 42, 98], [62, 53, 54, 132], [83, 62, 76, 170], [105, 104, 94, 178], [140, 158, 132, 208], [200, 214, 208, 242], [255, 255, 255, 255]];
const BLUE = { candle: { from: 0.34, to: 0.62, k: 1, dim: 0.6, pal: NAVY } };
/** the darks: below which brightness (from: wholly .. to: not at all), and what each colour is multiplied with there */
const DEPTH = { golden: { from: 22, to: 76, mul: [1.03, 1.0, 0.5] } };
const made = {};
/** the grade of that name: the one measured on the pictures, or else the one written down above */
export const lut = (name) => made[name] || (made[name] = CUBES[name] ? cube(CUBES[name], TONE[name], GREY[name], BLUE[name], DEPTH[name]) : makeLut(LUTS[name] || LUTS.golden));
if (typeof window !== 'undefined') window.__grade = { LUTS, made };          // (for trials: tools/lab)
