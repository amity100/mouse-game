// THE GRADE: the last step of the picture. A small cube of colours (33 x 33 x 33) that says what every colour of the finished frame becomes. It is computed here from a few
// numbers measured on the pictures that set the style (art/ref_*): how dark the darks are, how bright the lights, and which way each brightness leans -
// wine-red darks, terracotta middle tones, peach lights - while the greens and blues keep their own colour.
import * as THREE from 'three';

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** a smooth rising curve through points [[x, y]...] (monotone cubic) */
export function curve(pts) {
  const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => { if (x <= pts[0][0]) return pts[0][1] * (pts[0][0] > 0 ? x / pts[0][0] : 1); let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = Math.min(1, (x - pts[i][0]) / h), a = pts[i][1], b = pts[i + 1][1], t2 = t * t, t3 = t2 * t; return a * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + b * (-2 * t3 + 3 * t2) + h * m[i + 1] * (t3 - t2); };
}
/** p: { curve: [[in, out]...] (brightness, as seen), lean: [[brightness, r, g, b]...] (the colour a grey of that brightness leans to, 0..255), pull (0..1: how far), sat, cool (0..1: how much of the pull blues and greens feel) } */
export function makeLut(p, N = 33) {
  const f = curve(p.curve), L = p.lean.map(([l, r, g, b]) => { const y = lum(r, g, b) || 1; return [l, r / y, g / y, b / y]; }), D = new Uint8Array(N * N * N * 4), pull = p.pull ?? 0.4, sat = p.sat ?? 1, cool = p.cool ?? 0.35;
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
    D[o] = Math.round(clamp(R) * 255); D[o + 1] = Math.round(clamp(G) * 255); D[o + 2] = Math.round(clamp(B) * 255); D[o + 3] = 255;
  }
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** what the five pictures have in common (tools: scratch measurement of their brightness bands) */
export const LEAN = [[0.02, 28, 5, 6], [0.10, 62, 18, 21], [0.22, 100, 43, 42], [0.40, 163, 83, 68], [0.62, 222, 138, 99], [0.88, 244, 212, 168], [1, 255, 246, 232]];
export const LUTS = {
  golden: { curve: [[0, 0], [0.12, 0.06], [0.18, 0.125], [0.27, 0.262], [0.4, 0.44], [0.58, 0.655], [0.78, 0.86], [1, 1]], lean: LEAN, pull: 0.4, sat: 1.1, cool: 0.25, coolSat: 0.55 },
};
// the hall by candle light (measured on the two pictures of the hall): the reds are terracotta and wine, not crimson; the middle tones sit higher
LUTS.candle = { curve: [[0, 0], [0.09, 0.022], [0.135, 0.055], [0.178, 0.135], [0.225, 0.235], [0.33, 0.395], [0.53, 0.60], [0.74, 0.82], [1, 1]], lean: [[0.02, 29, 4, 6], [0.10, 63, 18, 24], [0.22, 103, 43, 48], [0.40, 166, 82, 77], [0.62, 225, 137, 100], [0.88, 248, 213, 157], [1, 255, 246, 232]], pull: 0.42, sat: 1.0, cool: 0.2, coolSat: 0.5, rust: 0.62 };
const made = {};
export const lut = (name) => made[name] || (made[name] = makeLut(LUTS[name] || LUTS.golden));
