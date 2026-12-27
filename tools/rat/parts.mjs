// The parts of TOPO that are built by hand, polygon by polygon: ears, hands, feet, tail, scarf and knot, whiskers, lids, teeth, tongue.
// All of them are written into a Soup in rest-pose world units. `P` is the paint box (paint.mjs).
import { mPoint } from '../sculpt/sdf.mjs';
import { norm3, cross3, dot3 } from './planes.mjs';
import { HS, EAR, EYE, TAIL, PAD, jl } from './rig.mjs';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const rng = (seed) => { let r = seed >>> 0; const f = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = r ^ (r >>> 12); t = Math.imul(t, 0x297a2d39) >>> 0; return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); return f; };
const mixW = (a, b, t) => { const o = {}; for (const [k, v] of Object.entries(a)) o[k] = (o[k] || 0) + v * (1 - t); for (const [k, v] of Object.entries(b)) o[k] = (o[k] || 0) + v * t; return o; };

/** a row of rings (each a list of corners, same number) joined into a tube; caps: close the first / last ring */
export function tube(S, rings, { cap0 = false, cap1 = false, tone = () => 0.5, split = true, paint = null } = {}) {
  const n = rings[0].length;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k]; let q = [a, d, c, b]; if (paint) q = q.map((v) => paint(v, i, k));
    quad(S, q, tone(i, k), split);
  }
  if (cap0) S.poly((paint ? rings[0].map((v, k) => paint(v, 0, k)) : rings[0]).slice(), { tone: tone(0, 0) });
  if (cap1) S.poly((paint ? rings[rings.length - 1].map((v, k) => paint(v, rings.length - 1, k)) : rings[rings.length - 1]).slice().reverse(), { tone: tone(rings.length - 1, 0) });
}
/** four corners: one plane if they are flat enough, otherwise two triangles along the shorter diagonal */
export function quad(S, q, tone = 0.5) {
  const same = (a, b) => len(sub(a.p, b.p)) < 1e-6; q = q.filter((v, i) => !same(v, q[(i + 1) % q.length])); if (q.length < 3) return;
  if (q.length === 3) { S.poly(q, { tone }); return; }
  const d1 = len(sub(q[0].p, q[2].p)), d2 = len(sub(q[1].p, q[3].p));
  if (d1 <= d2) { S.poly([q[0], q[1], q[2]], { tone }); S.poly([q[0], q[2], q[3]], { tone }); } else { S.poly([q[0], q[1], q[3]], { tone }); S.poly([q[1], q[2], q[3]], { tone }); }
}

// ------------------------------------------------------------------------------------------------ EARS
/**
 * a thin shell, a dish with a rolled front edge and a funnel at its root. Ear bone's own frame: grows along +y, the dish looks to +z,
 * +x is outwards (left ear). Lit from behind the whole thing glows, so both skins are "thin".
 */
export const EARS = { h: 0.33, w: 0.155, depth: 0.054, thick: 0.007 };
export function ears(S, P, { n = 16, m = 8, veins = true } = {}) {
  const { h, w, depth, thick } = EARS;
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const M = S.rig.world('ear' + L), R = rng(L === 'L' ? 11 : 23);
    // outline: angle 0 = top, positive = outer edge. A round leaf, narrow at the root
    const out = (a) => { const c = Math.cos(a), q = Math.sin(a), below = cl(-c), wx = w * (1 - 0.2 * below * below) * (q > 0 ? 1.02 : 0.95); return [q * wx, h * 0.53 + c * h * 0.47]; };
    const dish = (x, y, r) => { const yy = (y - h * 0.5) / (h * 0.5); let z = -depth * (1 - r * r) * (0.75 + 0.25 * (1 - yy * yy)); z += 0.03 * cl(-x / w) ** 2 * (1 - 0.4 * cl(yy)) + 0.012 * cl(x / w) ** 2; return z - 0.03 * cl(yy) * cl(yy); };       // the inner edge rolls forward, the top leans back
    const wt = (y) => { const t = ss(0.09, 0.2, y); return { ['ear' + L]: 1 - t, ['earT' + L]: t }; };
    const hub = [-0.012, h * 0.17], at = (a, r, off = 0) => { const o = out(a), x = lerp(hub[0], o[0], r), y = lerp(hub[1], o[1], r); return { x, y, z: dish(x, y, r) - (1 - cl(r / 0.5)) * 0.03 + off, r, a }; };
    const cor = (q, side) => { const k = P.ear(q.r, q.a, q.y / h, side); return { p: mPoint(M, [s * q.x, q.y, q.z]), w: wt(q.y), ...k }; };
    // rings: rim (n), middle (m), funnel (m), hub
    const jig = Array.from({ length: m }, () => [R.r(-0.09, 0.09), R.r(-0.04, 0.05)]), rim = [], rimB = [], band = [], midF = [], midB = [], fun = [], funB = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU - Math.PI + TAU / n / 2; rim.push(at(a, 1)); rimB.push(at(a, 1, -thick)); band.push(at(a, 0.9, 0.0)); }
    for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m) * TAU - Math.PI + jig[i][0]; midF.push(at(a, 0.6 + jig[i][1])); midB.push(at(a, 0.62 + jig[(i + 3) % m][1], -thick * 1.4)); fun.push(at(a, 0.26)); funB.push(at(a, 0.24, -thick * 1.5)); }
    const face = (qs, side, tone) => { const c = qs.map((q) => cor(q, side)); S.poly((s > 0) === (side === 'in') ? c : c.reverse(), { tone }); };
    const ring = (A, B, side) => {         // join two rings of different length: walk round by angle
      const nA = A.length, nB = B.length; let i = 0, j = 0, st = 0; { let d = 9; for (let k = 0; k < nB; k++) { const e = Math.abs(((B[k].a - A[0].a + Math.PI * 3) % TAU) - Math.PI); if (e < d) { d = e; st = k; } } }
      while (i < nA || j < nB) { const a0 = A[i % nA], b0 = B[(st + j) % nB], ti = (i + 1) / nA, tj = (j + 0.5 + 0.5 * (nB / nA < 1 ? 1 : 0)) / nB; if (j >= nB || (i < nA && ti <= tj)) { face([a0, b0, A[(i + 1) % nA]], side, R()); i++; } else { face([a0, b0, B[(st + j + 1) % nB]], side, R()); j++; } }
    };
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; face([rim[i], band[i], band[k], rim[k]], 'in', 0.7); face([rim[i], rim[k], rimB[k], rimB[i]], 'in', 0.8); }
    ring(band, midF, 'in'); ring(midF, fun, 'in'); for (let i = 0; i < m; i++) face([fun[i], { ...at(0, 0), z: at(0, 0).z - 0.012 }, fun[(i + 1) % m]], 'in', R());
    // the back: from the rim down to a stalk that goes into the head
    ring(rimB, midB, 'out'); ring(midB, funB, 'out');
    const st = funB.map((q) => ({ ...q, y: q.y * 0.35 - 0.035, z: q.z * 0.5 - 0.012, x: q.x * 0.8 })); for (let i = 0; i < m; i++) { const k = (i + 1) % m; face([funB[i], st[i], st[k], funB[k]], 'out', R()); }
    // veins: thin darker branches lying just behind and before the skin
    if (veins) for (const [a0, a1, r1, bw] of [[-0.6, -0.42, 0.8, 0.0036], [-0.05, 0.05, 0.86, 0.004], [0.55, 0.45, 0.78, 0.0036], [1.2, 1.0, 0.7, 0.0034]]) for (const side of ['in', 'out']) {
      const pt = (t, off) => { const a = lerp(a0, a1, t) + 0.12 * Math.sin(t * 5 + a0 * 3), r = lerp(0.3, r1, t), q = at(a, r, side === 'in' ? 0.004 : -thick * 1.5 - 0.004); q.x += off * Math.cos(a); q.y -= off * Math.sin(a); q.vein = 1; return q; };
      const A = [pt(0, -bw), pt(0, bw)], B = [pt(0.5, -bw * 0.6), pt(0.5, bw * 0.6)], C = pt(1, 0), f2 = (qs) => { const c = qs.map((q) => ({ ...cor(q, side), ...P.vein(side) })); S.poly((s > 0) === (side === 'in') ? c : c.reverse(), { tone: 0.4 }); };
      f2([A[1], A[0], B[0], B[1]].reverse()); f2([B[1], B[0], C].reverse());
    }
  }
}

// ------------------------------------------------------------------------------------------------ HANDS AND FEET
/** one finger / toe: rings of four (flat top), a knuckle, a round pad at the end. local frame of `bone`: x across, y up, z along */
function digit(S, P, M, s, { x, y = 0, z = 0, a, len: L, w, h, sides = 4, segs = null, wt, curl = 0, claw = 0 }) {
  const dir = [Math.sin(a), 0, Math.cos(a)], sd = [Math.cos(a), 0, -Math.sin(a)], rows = segs || [[-0.06, 1, 1, 0], [0.4, 0.92, 1.12, 0.003], [0.72, 1.12, 1.0, 0.0], [1.0, 0.78, 0.62, -0.2]];
  const ring = (t, kw, kh, dy) => { const c = [x + dir[0] * L * t, y + dy * h - curl * t * t * L, z + dir[2] * L * t], ww = w * kw, hh = h * kh, q = sides === 4 ? [[-0.72, 1], [0.72, 1], [1, -0.55], [-1, -0.55]] : [[0, 1], [1, -0.55], [-1, -0.55]]; return q.map(([u, v]) => ({ l: [c[0] + sd[0] * u * ww, c[1] + v * hh, c[2] + sd[2] * u * ww], t, v })); };
  const R = rows.map((r) => ring(...r)), cor = (q) => ({ p: mPoint(M, [s * q.l[0], q.l[1], q.l[2]]), w: wt(q.t), ...P.skin(q.v > 0 ? 'top' : 'low', cl(q.t)) });
  const rings = R.map((r) => r.map(cor)); if (s < 0) for (const r of rings) r.reverse();
  tube(S, rings, { cap1: true, tone: (i, k) => 0.35 + 0.3 * ((i * 3 + k * 5) % 4) / 3 });
  void claw;
}
/** hand from the middle of the forearm; foot from above the hock */
export function hands(S, P, { sides = 4, lo = false } = {}) {
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const E = S.rig.world('el' + L), H = S.rig.world('hand' + L), wr = 'hand' + L, el = 'el' + L, gr = 'grip' + L, gt = 'gripT' + L, sk = (l, kind, t, w) => ({ w, ...P.skin(kind, t), l });
    const ring = (M, y, z, rx, rz, w, kind, t, n = 5) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + 0.3, q = [Math.sin(a) * rx, y, z + Math.cos(a) * rz]; return { p: mPoint(M, [s * q[0], q[1], q[2]]), w, ...P.skin(Math.cos(a) > -0.2 ? kind : 'low', t) }; });
    const arm = [ring(E, -0.066, 0, 0.026, 0.025, { [el]: 1 }, 'arm', -0.4), ring(E, -0.112, 0, 0.0215, 0.0205, { [el]: 1 }, 'arm', 0), ring(E, -0.15, 0.001, 0.0235, 0.0185, { [el]: 0.5, [wr]: 0.5 }, 'top', 0.2)];
    tube(S, s > 0 ? arm : arm.map((r) => r.slice().reverse()), { tone: (i, k) => 0.3 + 0.13 * ((k * 2 + i) % 4) });
    // palm: a wedge from the wrist to the knuckles
    const m = (l, kind, t = 0.3, w = { [wr]: 1 }) => ({ p: mPoint(H, [s * l[0], l[1], l[2]]), ...P.skin(kind, t), w });
    const kn = { [wr]: 0.55, [gr]: 0.45 }, T = [m([-0.0215, 0.007, -0.014], 'top'), m([0.0215, 0.007, -0.014], 'top'), m([0.036, 0.0005, 0.044], 'top', 0.4, kn), m([0.0, 0.0085, 0.05], 'top', 0.4, kn), m([-0.035, 0.0005, 0.044], 'top', 0.4, kn)], B = [m([-0.019, -0.0165, -0.018], 'low'), m([0.019, -0.0165, -0.018], 'low'), m([0.034, -0.0165, 0.044], 'low', 0.4, kn), m([-0.033, -0.0165, 0.044], 'low', 0.4, kn)], f = (q, tone) => S.poly(s > 0 ? q : q.slice().reverse(), { tone });
    f([T[1], T[0], T[3]], 0.62); f([T[0], T[4], T[3]], 0.45); f([T[2], T[1], T[3]], 0.5); f([T[1], T[2], B[2], B[1]], 0.35); f([T[4], T[0], B[0], B[3]], 0.35); f([B[0], B[1], B[2], B[3]], 0.4); f([T[2], T[3], T[4], B[3], B[2]], 0.5); f([T[0], T[1], B[1], B[0]], 0.4);
    const wt = (t) => (t < 0.35 ? { [wr]: 0.35, [gr]: 0.65 } : t < 0.6 ? { [gr]: 0.6, [gt]: 0.4 } : { [gt]: 1 });
    for (const [x, l, a, w] of [[-0.0285, 0.06, -0.34, 0.0098], [-0.0105, 0.079, -0.1, 0.0102], [0.0105, 0.077, 0.13, 0.0102], [0.029, 0.057, 0.4, 0.0096]]) digit(S, P, H, s, { x, y: -0.0045, z: 0.04, a, len: l, w, h: 0.0092, sides, wt, curl: 0.05, segs: lo ? [[-0.06, 1, 1, 0], [0.6, 1.05, 1.1, 0], [1.0, 0.75, 0.6, -0.2]] : null });
    digit(S, P, H, s, { x: -0.021, y: -0.0055, z: 0.006, a: -0.9, len: 0.036, w: 0.0086, h: 0.0082, sides, wt: () => ({ [wr]: 1 }), segs: [[-0.1, 1.1, 1, 0], [0.6, 1.05, 1.0, 0], [1.0, 0.7, 0.55, -0.2]] });
  }
}
export function feet(S, P, { sides = 4, lo = false } = {}) {
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const K = S.rig.world('knee' + L), A = S.rig.world('ankle' + L), O = S.rig.world('toe' + L), kn = 'knee' + L, an = 'ankle' + L, to = 'toe' + L;
    const c = (M, l, kind, t, w) => ({ p: mPoint(M, [s * l[0], l[1], l[2]]), ...P.skin(kind, t), w }), f = (q, tone) => S.poly(s > 0 ? q : q.slice().reverse(), { tone });
    // hock: four-sided, with a sharp heel cord at the back
    const R0 = [c(K, [0.027, -0.196, 0.028], 'arm', -0.4, { [kn]: 1 }), c(K, [0.031, -0.196, -0.012], 'arm', -0.4, { [kn]: 1 }), c(K, [0, -0.196, -0.038], 'low', -0.4, { [kn]: 1 }), c(K, [-0.031, -0.196, -0.012], 'arm', -0.4, { [kn]: 1 }), c(K, [-0.027, -0.196, 0.028], 'arm', -0.4, { [kn]: 1 })];
    const w1 = { [kn]: 0.4, [an]: 0.6 }, R1 = [c(A, [0.0275, 0.02, 0.022], 'top', 0, w1), c(A, [0.031, 0.006, -0.016], 'arm', 0, w1), c(A, [0, 0.0, -0.046], 'low', 0, w1), c(A, [-0.031, 0.006, -0.016], 'arm', 0, w1), c(A, [-0.0275, 0.02, 0.022], 'top', 0, w1)];
    for (let k = 0; k < 5; k++) { const k2 = (k + 1) % 5; quad(S, s > 0 ? [R0[k], R0[k2], R1[k2], R1[k]].reverse() : [R0[k], R0[k2], R1[k2], R1[k]], 0.35 + 0.1 * (k % 4)); }
    // heel and sole: a wedge
    const w = { [an]: 1 }, wb = { [an]: 0.45, [to]: 0.55 };
    const HB = [c(A, [0.021, -0.043, -0.046], 'low', 0.1, w), c(A, [-0.021, -0.043, -0.046], 'low', 0.1, w)], IN = [c(A, [0.031, -0.016, 0.07], 'top', 0.3, w), c(A, [0, -0.004, 0.075], 'top', 0.3, w), c(A, [-0.031, -0.016, 0.07], 'top', 0.3, w)], SO = [c(A, [0.034, -0.049, 0.06], 'low', 0.3, w), c(A, [-0.034, -0.049, 0.06], 'low', 0.3, w)];
    const FT = [c(O, [0.047, 0.004, -0.014], 'top', 0.5, wb), c(O, [0.02, 0.0125, -0.012], 'top', 0.5, wb), c(O, [-0.02, 0.0125, -0.012], 'top', 0.5, wb), c(O, [-0.047, 0.004, -0.014], 'top', 0.5, wb)], FB = [c(O, [0.046, -0.0125, -0.014], 'low', 0.5, wb), c(O, [-0.046, -0.0125, -0.014], 'low', 0.5, wb)];
    f([R1[1], R1[2], HB[0]].reverse(), 0.45); f([R1[2], R1[3], HB[1]].reverse(), 0.4); f([R1[2], HB[1], HB[0]], 0.3);
    f([R1[0], R1[1], HB[0], SO[0], IN[0]].reverse(), 0.55); f([R1[3], R1[4], IN[2], SO[1], HB[1]].reverse(), 0.5);
    f([R1[4], R1[0], IN[0], IN[1], IN[2]].reverse(), 0.7);
    quad(S, s > 0 ? [IN[0], FT[0], FT[1], IN[1]].reverse() : [IN[0], FT[0], FT[1], IN[1]], 0.6); f([IN[1], FT[1], FT[2]].reverse(), 0.72); quad(S, s > 0 ? [IN[1], FT[2], FT[3], IN[2]].reverse() : [IN[1], FT[2], FT[3], IN[2]], 0.52);
    quad(S, s > 0 ? [IN[0], SO[0], FB[0], FT[0]] .reverse(): [IN[0], SO[0], FB[0], FT[0]], 0.4); quad(S, s > 0 ? [IN[2], FT[3], FB[1], SO[1]].reverse() : [IN[2], FT[3], FB[1], SO[1]], 0.4);
    f([HB[0], HB[1], SO[1], SO[0]].reverse(), 0.4); quad(S, s > 0 ? [SO[0], SO[1], FB[1], FB[0]].reverse() : [SO[0], SO[1], FB[1], FB[0]], 0.4); f([FT[0], FB[0], FB[1], FT[3], FT[2], FT[1]].reverse(), 0.4);
    for (const [x, l, a, wd] of [[-0.04, 0.054, -0.44, 0.0112], [-0.021, 0.083, -0.14, 0.0118], [0.0, 0.091, 0.01, 0.012], [0.021, 0.084, 0.16, 0.0118], [0.04, 0.056, 0.48, 0.0112]]) digit(S, P, O, s, { x, y: -0.002, z: -0.016, a, len: l, w: wd, h: 0.0104, sides, wt: () => ({ [to]: 1 }), curl: 0.03, segs: lo ? [[-0.06, 1, 1, 0], [0.6, 1.05, 1.1, 0], [1.0, 0.75, 0.6, -0.2]] : null });
  }
}

// ------------------------------------------------------------------------------------------------ TAIL
/** a ringed rope: every ring is a little cone that ends in a soft lip over the next one, each in its own pink, turned a little against the last */
export function tail(S, P, { sides = 6, rings = 15 } = {}) {
  const R = rng(5), M = S.rig.world('tail0'), L = TAIL.len, rad = (t) => lerp(TAIL.r0, TAIL.r1, 1 - (1 - t) ** 1.16);
  const at = (t) => { if (t < 0.004) return { hips: 1 }; const g = cl(t) * TAIL.n, i = Math.min(TAIL.n - 1, Math.floor(g)), f = g - i; return f < 0.5 && i > 0 ? { ['tail' + i]: 0.5 + f, ['tail' + (i - 1)]: 0.5 - f } : i < TAIL.n - 1 && f >= 0.5 ? { ['tail' + i]: 1.5 - f, ['tail' + (i + 1)]: f - 0.5 } : { ['tail' + i]: 1 }; };          // (what is under the coat goes with the hips)
  const rows = [[-0.045, 0.9, 0, 0], [0.02, 0.98, 0, 0]]; for (let i = 1; i <= rings; i++) { const u = lerp(0.02, 1, (i / rings) ** 0.94); rows.push([u - 0.012, 1.022, 1, i]); if (i < rings) rows.push([u, 0.984, 0, i]); }          // (a shallow step: steeper ones turned black in the raking light of the hall, like cracks)
  const ring = ([u, k], i) => { const r = rad(cl(u)) * k, tw = (i >> 1) * 0.05 + (i & 1 ? 0 : R.r(-0.05, 0.05)); return Array.from({ length: sides }, (_, j) => { const a = (j / sides) * TAU + tw + Math.PI / sides, x = Math.sin(a) * r, y = Math.cos(a) * r * 0.94; const p = mPoint(M, [x, y, -u * L]); return { p, n: norm3(sub(mPoint(M, [x * 2, y * 2, -u * L]), p)), w: at(u), u, up: Math.cos(a) }; }); };
  const RR = rows.map(ring);
  for (let i = 0; i + 1 < RR.length; i++) { const lip = rows[i][2] === 1, tn = R(), lk = R(); for (let k = 0; k < sides; k++) { const q = [RR[i][k], RR[i][(k + 1) % sides], RR[i + 1][(k + 1) % sides], RR[i + 1][k]].map((c, j) => ({ ...c, ...P.tail(c.u, c.up, lip ? 0.55 : j > 1 ? 0.3 : 0, lk) })); quad(S, q, cl(tn * 0.6 + 0.4 * R())); } }
  const tip = { p: mPoint(M, [0, 0, -L * 1.015]), w: at(1) }, last = RR[RR.length - 1]; for (let k = 0; k < sides; k++) S.poly([last[k], last[(k + 1) % sides], tip].map((c) => ({ ...c, ...P.tail(1, 0.5, 0, 0.5) })), { tone: 0.5 });
}

// ------------------------------------------------------------------------------------------------ SCARF (the part that never flies: band and knot)
/**
 * The band lies in a slanted ring: from the nape (high, behind) down to the breast (low, in front). `solid(x, y, z)` = signed distance
 * of his body, so that the cloth lies on it. Three pleats wander diagonally round it.
 */
export const BAND = { nape: 0.098, throat: 0.375, y: 0.405, rise: 0.26, half: 0.07 };
export function band(S, P, solid, { n = 18, pleats = 4 } = {}) {
  const R = rng(31), q0 = Math.hypot(1, BAND.rise), ax = [0, BAND.rise / q0, 1 / q0], up = [0, 1 / q0, -BAND.rise / q0];          // ax: along his neck; the threads run round it, the band slants from the nape down to the breast
  const wt = (p, u) => { const nk = cl(0.1 + 0.42 * ss(0.3, -1, u)); return { chest: 1 - nk, neck: nk }; };
  const reach = (o, d) => { let a = 0.02, b = 0.4; for (let r = 0.02; r < 0.4; r += 0.012) if (solid(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r) > 0) { b = r; a = r - 0.012; break; } for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (solid(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0) a = m; else b = m; } return (a + b) / 2; };
  const rows = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, d = [Math.sin(a), up[1] * Math.cos(a), up[2] * Math.cos(a)], u = Math.cos(a), hw = BAND.half * (1 + 0.5 * ss(0.2, -1, u) - 0.2 * ss(0.75, 1, u)), row = [], z0 = lerp(BAND.throat, BAND.nape, 0.5 + 0.5 * u), C = [0, BAND.y + BAND.rise * z0, z0];
    for (let j = 0; j <= pleats; j++) {
      const v = j / pleats, e = lerp(-hw, hw, v) + (j && j < pleats ? 0.35 * hw / pleats * Math.sin(a * 1 + j * 2.1) * 2 : 0), o = add(C, ax, e), r = reach(o, d);
      const lift = j === 0 || j === pleats ? 0.004 : (pleats > 4 ? [0.03, 0.012, 0.037, 0.013, 0.031] : [0.019, 0.03, 0.021])[j - 1] * (1 + 0.3 * Math.sin(a * 2 + j * 1.9)) + 0.004;          // (folds: a ridge, a valley, a ridge)
      const p = add(o, d, r + lift); row.push({ p, w: wt(p, u), a, v, j, d, lift });
    }
    rows.push(row);
  }
  for (let i = 0; i < n; i++) { const A = rows[i], B = rows[(i + 1) % n]; for (let j = 0; j < pleats; j++) { const q = [A[j], A[j + 1], B[j + 1], B[j]].map((c) => ({ ...c, ...P.scarf(c.v, c.lift, j) })); quad(S, q, R()); }
    // turned-in edges, so that the cloth has a thickness
    for (const [j, dir] of [[0, -1], [pleats, 1]]) { const a2 = A[j], b2 = B[j], ia = { ...a2, p: add(add(a2.p, a2.d, -0.03), ax, -dir * 0.012) }, ib = { ...b2, p: add(add(b2.p, b2.d, -0.03), ax, -dir * 0.012) }; const q = (dir < 0 ? [a2, b2, ib, ia] : [a2, ia, ib, b2]).map((c) => ({ ...c, ...P.scarf(0, 0, 9) })); S.poly(q, { tone: 0.3 }); } }
  void dot3; void mix3;
  return rows;
}

// ------------------------------------------------------------------------------------------------ FACE: lids, whiskers, teeth, tongue
/**
 * a lid: a shell over the eyeball that runs from corner to corner (the corners lie on the bone's x axis, so turning the bone about x opens
 * and shuts it like a real one). `edge`: the angle of its rim above / below straight ahead when the bone is at rest = wide open
 */
export const LID = { up: 0.92, down: 0.74 };
export function lids(S, P, { seg = 8 } = {}) {
  const r = EYE.r * HS;
  for (const L of ['L', 'R']) for (const [b, up] of [['lidU', 1], ['lidD', -1]]) {
    const M = S.rig.world(b + L), e0 = up > 0 ? LID.up : LID.down, rows = [];
    for (const [e, k] of [[e0, 1.012], [e0 + 0.075, 1.075], [e0 + 0.5, 1.09], [e0 + 1.15, 1.06]]) { const row = []; for (let i = 0; i <= seg; i++) { const f = lerp(-1.5, 1.5, i / seg), c = Math.cos(f); row.push({ p: mPoint(M, [Math.sin(f) * r * k, up * Math.sin(e) * c * r * k, Math.cos(e) * c * r * k]), w: { [b + L]: 1 } }); } rows.push(row); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < seg; i++) { const q = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]].map((c) => ({ ...c, ...P.lid(up, j) })); quad(S, up > 0 ? q : q.reverse(), 0.5 + 0.2 * ((i * 7 + j * 3) % 3 - 1)); }
  }
}
/** a hair: three-sided, tapering, bent. pts: list of points, r0: radius at the root */
export function hair(S, pts, r0, paint, w) {          // (it does not end in a point but in a last thin ring: the picture draws no whisker thinner than a pixel, src/world/rat/skin.js)
  const n = pts.length, rings = []; for (let i = 0; i < n; i++) { const d = norm3(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), a = norm3(cross3(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross3(d, a), r = r0 * (1 - i / (n - 1)) ** 0.7 + 0.0004; rings.push([0, 1, 2].map((k) => { const t = (k / 3) * TAU, q = add(add([0, 0, 0], a, Math.cos(t)), b, Math.sin(t)); return { p: add(pts[i], q, r), n: q, w, ...paint(i / (n - 1)) }; })); }
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 3; k++) quad(S, [rings[i][k], rings[i][(k + 1) % 3], rings[i + 1][(k + 1) % 3], rings[i + 1][k]], 0.5);
}
export function whiskers(S, P, { n = 7, segs = 3 } = {}) {
  const H = S.rig.world('head');
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const R = rng(L === 'L' ? 3 : 4);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), el = lerp(0.72, -0.62, t) + R.r(-0.05, 0.05), az = lerp(0.62, 1.34, ((i * 5) % n) / (n - 1)) + R.r(-0.05, 0.05), l = lerp(0.34, 0.56, Math.sin(t * Math.PI * 0.9 + 0.25)) * R.r(0.9, 1.08);          // (a fan before and beside his nose, art/targets/p3, p4)
      const o = [s * (PAD[0] + 0.034), PAD[1] + lerp(0.022, -0.02, t), PAD[2] + lerp(0.012, -0.01, (i % 3) / 2)], d = [Math.sin(az) * Math.cos(el) * s, Math.sin(el), Math.cos(az) * Math.cos(el)], pts = [];
      for (let k = 0; k <= segs; k++) { const u = k / segs, q = add(o, d, u * l / HS); q[0] += s * u * u * 0.03; q[1] += (0.05 * u - 0.12 * u * u) * l / 0.45; q[2] -= u * u * 0.05; pts.push(mPoint(H, [q[0] * HS, q[1] * HS, q[2] * HS])); }
      hair(S, pts, 0.0021, P.whisker, { ['whisk' + L]: 1 });
    }
    for (const [x, z, a] of [[0.07, 0.115, 0.15], [0.085, 0.09, 0.45]]) { const o = [s * x, 0.136, z], pts = [0, 0.3, 0.65, 1].map((u) => mPoint(H, [(o[0] + s * a * u * 0.1) * HS, (o[1] + u * 0.1 - u * u * 0.015) * HS, (o[2] - 0.02 * u - u * u * 0.055) * HS])); hair(S, pts, 0.0022, P.whisker, { ['brow' + L]: 1 }); }
  }
}
/** a little block with a taper: teeth */
function block(S, M, c, hw, y0, y1, z0, z1, taper, paint, w) {
  const q = (x, y, z) => ({ p: mPoint(M, [x, y, z]), w, ...paint }), k = taper, A = [q(c - hw, y0, z0), q(c + hw, y0, z0), q(c + hw, y0, z1), q(c - hw, y0, z1)], B = [q(c - hw * k, y1, z0), q(c + hw * k, y1, z0), q(c + hw * k, y1, z1), q(c - hw * k, y1, z1)], up = y1 > y0;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = [A[i], A[j], B[j], B[i]]; S.poly(up ? f.slice().reverse() : f, { tone: 0.5 }); } S.poly(up ? B.slice().reverse() : B, { tone: 0.5 });
}
export function mouth(S, P, skin = null) {
  const H = S.rig.world('head'), J = S.rig.world('jaw'), sc = (v) => v * HS;
  // the bag of the mouth: dark skin from the roof's edge round the throat to the rim of the jaw (one never looks through him), and at its corners the skin of the cheek, which stretches when it opens
  const hp = (x, y, z, jaw, o) => ({ p: mPoint(H, [sc(x), sc(y), sc(z)]), w: { head: 1 - jaw, jaw }, ...o }), bag = (path, y0, y1, o, flip) => { for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], end = (q) => q[2] === 0, T = (q) => (end(q) ? hp(q[0], (y0 + y1) / 2, q[1], 0.5, o) : hp(q[0], y0, q[1], 0, o)), B = (q) => (end(q) ? hp(q[0], (y0 + y1) / 2, q[1], 0.5, o) : hp(q[0], y1, q[1], 1, o)), q = [T(a), T(b), B(b), B(a)]; quad(S, flip ? q.reverse() : q, 0.4 + 0.1 * (i % 3)); } };
  bag([[0.05, 0.168, 0], [0.056, 0.135], [0.05, 0.1], [0, 0.082], [-0.05, 0.1], [-0.056, 0.135], [-0.05, 0.168, 0]], -0.0635, -0.0715, P.gum);
  for (const s of [1, -1]) { const top = [[0.0395, 0.203], [0.056, 0.15], [0.068, 0.115], [0.08, 0.07]], low = [[0.0345, 0.203], [0.053, 0.15], [0.067, 0.11], [0.079, 0.05]], T = (i) => hp(s * top[i][0], -0.066, top[i][1], 0, P.lip), B = (i) => hp(s * low[i][0], -0.08, low[i][1], 1, P.lip), C = hp(s * 0.052, -0.073, 0.143, 0.5, P.lip), out = (q, t) => quad(S, s > 0 ? q.reverse() : q, t); out([T(0), T(1), C], 0.6); out([C, B(1), B(0)], 0.3); out([T(1), T(2), C], 0.5); out([C, T(2), B(2)], 0.42); out([C, B(2), B(1)], 0.35); out([T(2), T(3), B(3), B(2)], 0.5); }
  // the nostrils: two small dark commas on the leather. skin(x, y, z): how far a point is outside of the clay (world)
  if (skin) for (const s of [1, -1]) { const q = [[0.0205, 0.0035, 0.341], [0.0275, 0.0005, 0.331], [0.0285, -0.0055, 0.322], [0.0225, -0.006, 0.333], [0.0185, -0.0015, 0.341]].map(([x, y, z]) => { const n = norm3([s * 0.75, -0.15, 0.6]), p = mPoint(H, [sc(s * x), sc(y), sc(z)]); for (let i = 0; i < 12; i++) { const d = skin(...p) - 0.0022; p[0] -= n[0] * d; p[1] -= n[1] * d; p[2] -= n[2] * d; } return { p, w: { nose: 1 }, ...P.gum }; }); S.poly(s > 0 ? q : q.reverse(), { tone: 0.5 }); }
  for (const s of [1, -1]) {
    block(S, H, sc(s * 0.0088), sc(0.0078), sc(-0.063), sc(-0.081), sc(0.276), sc(0.287), 0.88, P.tooth, { head: 1 });
    const b = jl(0, -0.076, 0.226), t = jl(0, -0.06, 0.236); block(S, J, sc(s * 0.0072), sc(0.0064), sc(b[1]), sc(t[1]), sc(b[2]), sc(b[2] + 0.009), 0.86, P.tooth, { jaw: 1 });
  }
  // the tongue: a flat leaf with a groove
  const T = (x, y, z, w) => { const l = jl(x, y, z); return { p: mPoint(J, [sc(l[0]), sc(l[1]), sc(l[2])]), w, ...P.tongue(x) }; }, w0 = { jaw: 0.8, tongue: 0.2 }, w1 = { tongue: 1 };
  const rows = [[0.11, 0.018, w0], [0.155, 0.023, { jaw: 0.3, tongue: 0.7 }], [0.192, 0.02, w1], [0.215, 0.013, w1]].map(([z, w, wt]) => [T(-w, -0.0655, z, wt), T(0, -0.063, z, wt), T(w, -0.0655, z, wt)]);
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 2; k++) quad(S, [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]], 0.5);
  const tip = T(0, -0.0665, 0.224, w1), l = rows[rows.length - 1]; S.poly([l[0], tip, l[1]], { tone: 0.5 }); S.poly([l[1], tip, l[2]], { tone: 0.5 });
  const un = rows.map((r) => [{ ...r[0], p: add(r[0].p, [0, -0.008, 0]) }, { ...r[2], p: add(r[2].p, [0, -0.008, 0]) }]); for (let i = 0; i + 1 < un.length; i++) { quad(S, [un[i][0], un[i][1], un[i + 1][1], un[i + 1][0]], 0.4); }
}
