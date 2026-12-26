// The animator's table: what is done to a recording to make it a performance. All functions change the Motion they are given and return it
// (loop and cycle return a new one). Times are seconds of the motion, angles degrees, lengths units (7 cm).
import { Motion, FPS, curve } from './motion.mjs';
import { BI, NB, UPPER, ARMS, ARM_L, ARM_R, fk, PARENT } from './rig.mjs';
import { solveArm, solveLeg, clavOf, pushOut, flatHand } from './ik.mjs';
import { gauss, fixSigns } from './retarget.mjs';
import { intervals } from './feet.mjs';
import { headings, rootTrack, takeRoot, toOrigin } from './bake.mjs';
import { add, sub, mul, mad, dot, cross, len, dist, norm, lerp, vlerp, clamp, ss, smoother, smooth, qmul, qconj, qrot, qslerp, qlog, qexp, qy, qyaw, qfromEuler, qangle, qnorm, qbasis, angleDiff } from './mathq.mjs';

const RAD = Math.PI / 180, val = (g, t) => (typeof g === 'function' ? g(t) : Array.isArray(g) ? curve(g)(t) : g), fn = (g) => (typeof g === 'function' ? g : Array.isArray(g) ? curve(g) : () => g);
const smoothQ = (m, b, sig) => { const n = m.n, R = Math.ceil(sig * 2.5), out = []; for (let f = 0; f < n; f++) { const s = [0, 0, 0, 0], q0 = m.getQ(f, b); for (let j = Math.max(0, f - R); j <= Math.min(n - 1, f + R); j++) { const q = m.getQ(j, b), w = Math.exp(-0.5 * ((j - f) / sig) ** 2) * (q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3] < 0 ? -1 : 1); for (let c = 0; c < 4; c++) s[c] += q[c] * w; } out.push(qnorm(s)); } return out; };

/** makes a movement bigger (gain > 1) or smaller around its own slow middle. gain: a number or keys [[t, gain], ...]; slow: seconds of that middle */
export function amp(m, bones, gain, slow = 0.5) {
  const g = fn(gain); for (const b of [].concat(bones)) { const base = smoothQ(m, b, slow * FPS); for (let f = 0; f < m.n; f++) { const k = g(f / FPS); if (Math.abs(k - 1) < 1e-3) continue; const d = qlog(qmul(qconj(base[f]), m.getQ(f, b))); m.setQ(f, b, qmul(base[f], qexp(mul(d, k)))); } } return m;
}
/** the same for the way the hips travel: gain [side, up, along] */
export function ampHips(m, gain, slow = 0.5) { for (let c = 0; c < 3; c++) { const a = new Float64Array(m.n); for (let f = 0; f < m.n; f++) a[f] = m.p[f * 3 + c]; const b = gauss(a, slow * FPS), g = fn(gain[c]); for (let f = 0; f < m.n; f++) m.p[f * 3 + c] = b[f] + (a[f] - b[f]) * g(f / FPS); } return m; }
/** extra turn of a bone, keys [[t, [pitch, yaw, roll]], ...] in degrees, in the frame of the bone before it (hips: in the person's own frame) */
export function turn(m, bone, keys) { const c = curve(keys.map(([t, v]) => [t, v])); for (let f = 0; f < m.n; f++) { const e = c(f / FPS), q = m.getQ(f, bone), E = qfromEuler(e[0] * RAD, e[1] * RAD, e[2] * RAD); if (bone === 'hips') { const Y = qy(qyaw(q)); m.setQ(f, bone, qmul(qmul(qmul(Y, E), qconj(Y)), q)); } else m.setQ(f, bone, qmul(E, q)); } return m; }
/**
 * The trunk's line by hand: how far each bone leans forward in the world (degrees from upright, in the plane he faces), keys { hips: [[t, deg], ...], spine, chest, neck, head }.
 * The sideways bend and turn stay as recorded (flat: how much of them is taken out, number or keys); w: weight (number or keys).
 */
export function pitchTo(m, K, w = 1, flat = 0) {
  const g = fn(w), fl = fn(flat), list = ['hips', 'spine', 'chest', 'neck', 'head'].filter((b) => K[b]).map((b) => [b, BI[b], curve(K[b])]);
  for (let f = 0; f < m.n; f++) { const t = f / FPS, k = g(t); if (k < 1e-4) continue; for (const [b, i, c] of list) { const X = m.fk(f), y = qy(qyaw(X.Q[0])), u = qrot(qconj(y), qrot(X.Q[i], [0, 1, 0])), a = Math.atan2(u[2], u[1]), d = angleDiff(a, c(t) * RAD) * k, R = qmul(qmul(y, qexp([d, 0, 0])), qconj(y)), q = qslerp(qmul(R, X.Q[i]), qmul(y, qexp([c(t) * RAD, 0, 0])), k * fl(t)); m.setQ(f, b, i === 0 ? q : qmul(qconj(X.Q[PARENT[i]]), q)); } }
  return m;
}
/** somebody who looks about while his work stays in front of him: hips, chest and head keep only so much of their turn to the side (1 = all of it, 0 = none), about +Z or about `yaw` (degrees) */
export function straight(m, { hips = 0.2, chest = 0.3, head = 0.6, yaw = 0 } = {}) {
  const y0 = yaw * RAD, un = (a) => { for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + angleDiff(a[i - 1], a[i]); return a; }, Y = [0, 2, 4].map(() => []);
  for (let f = 0; f < m.n; f++) { const X = m.fk(f); [0, 2, 4].forEach((b, i) => Y[i].push(angleDiff(y0, qyaw(X.Q[b])))); } Y.forEach(un); const keep = [hips, chest, head];
  for (let f = 0; f < m.n; f++) [0, 2, 4].forEach((b, i) => { const X = m.fk(f), now = angleDiff(y0, qyaw(X.Q[b])), want = Y[i][f] * keep[i], q = qmul(qy(angleDiff(now, want)), X.Q[b]); m.setQ(f, b, b === 0 ? q : qmul(qconj(X.Q[PARENT[b]]), q)); }); return m;
}
/** a hand's turn in the world from where its fingers point and where its palm looks */
export function handQ(fingers, palm) { const Y = norm(mul(fingers, -1)), Z = norm(mad(palm, Y, -dot(palm, Y))); return qbasis(cross(Y, Z), Y, Z); }
/** extra shift of the hips, keys [[t, [side, up, along]], ...] */
export function shift(m, keys) { const c = curve(keys); for (let f = 0; f < m.n; f++) { const e = c(f / FPS); for (let k = 0; k < 3; k++) m.p[f * 3 + k] += e[k]; } return m; }
/** extra shift of a foot (side 0 left, 1 right), keys as above; only sensible while it is in the air, or for the whole clip */
export function shiftFoot(m, side, keys) { const c = curve(keys); for (let f = 0; f < m.n; f++) { const e = c(f / FPS), p = m.getFp(f, side); m.setFp(f, side, add(p, e)); } return m; }
/** a foot turned out (degrees, both sides: + = outwards), keys [[t, deg], ...]; only while it is in the air, or for the whole clip */
export function turnFoot(m, side, keys) { const c = curve(keys), sg = side ? -1 : 1; for (let f = 0; f < m.n; f++) { const a = c(f / FPS); if (a) m.setFq(f, side, qmul(qy(sg * a * RAD), m.getFq(f, side))); } return m; }
/** a foot put flat on the floor (somebody who was recorded standing on his heel): w = weight, number or keys */
export function flatFoot(m, side, w = 1) { const g = fn(w); for (let f = 0; f < m.n; f++) { const k = g(f / FPS); if (k <= 0) continue; const q = m.getFq(f, side), Y = qy(2 * Math.atan2(q[1], q[3])), p = m.getFp(f, side); m.setFq(f, side, qmul(Y, qexp(mul(qlog(qmul(qconj(Y), q)), 1 - k)))); m.setFp(f, side, [p[0], lerp(p[1], Math.min(p[1], m.rig.ankle), k), p[2]]); } return m; }
/** where a knee points, turned out by keys [[t, deg], ...] (both sides: + = outwards) */
export function knees(m, keys, sides = [0, 1]) { const c = curve(keys); for (const s of sides) for (let f = 0; f < m.n; f++) { const a = c(f / FPS); if (a) m.setKn(f, s, qrot(qy((s ? -1 : 1) * a * RAD), m.getKn(f, s))); } return m; }
/** the way of a foot by hand: keys [[t, x, y, z, pitch, yaw], ...] (the ankle; pitch: heel up +, toes up -; yaw: outwards +), w: weight (number or keys) */
export function footTo(m, side, keys, w = 1) {
  const c = curve(keys.map(([t, ...v]) => [t, [v[0], v[1], v[2], v[3] || 0, v[4] || 0]])), g = fn(w), sg = side ? -1 : 1;
  for (let f = 0; f < m.n; f++) { const t = f / FPS, k = g(t); if (k < 1e-4) continue; const v = c(t); m.setFp(f, side, vlerp(m.getFp(f, side), [v[0], v[1], v[2]], k)); m.setFq(f, side, qslerp(m.getFq(f, side), qmul(qy(sg * v[4] * RAD), qexp([v[3] * RAD, 0, 0])), k)); } return m;
}
/** the way of a palm by hand: keys [[t, x, y, z], ...], q: its turn in the world or a function of t, out: where the elbow is pushed (or a function of t), w: weight. from: the bone the places are measured from (its place only), else the world */
export function palmTo(m, side, keys, { q = null, out = null, w = 1, from = null } = {}) { const c = curve(keys.map(([t, ...v]) => [t, v])), i = from ? BI[from] : -1; return hand(m, side, (t, X) => { const p = c(t); return { p: i < 0 ? p : add(X.P[i], p), q: typeof q === 'function' ? q(t, X) : q, out: typeof out === 'function' ? out(t, X) : out }; }, w); }
/** a motion that begins with the pose of m at second t and goes on for `dur` seconds without moving: a base for keyed work */
export function frozen(m, t, dur) { const n = Math.round(dur * FPS) + 1, r = new Motion(n, m.rig, m.fps), f0 = m.frame(t); for (let f = 0; f < n; f++) m.copyTo(f0, r, f); r.meta = structuredClone(m.meta); return r; }
/** where the knee is in frame f (the legs are solved for it as they will be at the end) */
export function kneeAt(m, f, s) { return solveLeg(m.rig, add(m.getP(f), qrot(m.getQ(f, 0), m.rig.off[s ? 16 : 13])), m.getQ(f, 0), m.getFp(f, s), m.getKn(f, s), m.getFq(f, s)).k; }
/** holds the pose m has at second t for as long as `src` runs, alive: what src does around its own mean is laid over it (gain; legs: how much of the way of the hips). A looped src gives a loop. */
export function living(m, t, src, { gain = 1, hips = 1, bones = null } = {}) {
  const f0 = m.frame(t), r = new Motion(src.n, m.rig, m.fps), mean = [0, 0, 0]; for (let f = 0; f < src.n; f++) for (let c = 0; c < 3; c++) mean[c] += src.p[f * 3 + c] / src.n; const g = fn(gain);
  const M = []; for (let b = 0; b < NB; b++) { const q0 = src.getQ(0, b), a = [0, 0, 0]; for (let f = 0; f < src.n; f++) { const v = qlog(qmul(qconj(q0), src.getQ(f, b))); for (let c = 0; c < 3; c++) a[c] += v[c] / src.n; } M.push(qmul(q0, qexp(a))); }
  for (let f = 0; f < r.n; f++) { const k = g(f / FPS); m.copyTo(f0, r, f); r.setP(f, add(m.getP(f0), mul(sub(src.getP(f), mean), k * hips))); for (let b = 0; b < 13; b++) if (!bones || bones.includes(b)) r.setQ(f, b, qmul(m.getQ(f0, b), qexp(mul(qlog(qmul(qconj(M[b]), src.getQ(f, b))), k)))); r.on[0][f] = m.on[0][f0]; r.on[1][f] = m.on[1][f0]; }
  r.marks = {}; r.meta = { ...structuredClone(m.meta), loop: !!src.meta.loop, src: `${m.meta.src} held (${src.meta.src})` }; fixSigns(r); return r;
}
/** everything (hips and feet) let down by keys [[t, units], ...]: a jump off a ledge becomes a jump from the floor (the hips follow a little rounder than the feet) */
export function sink(m, keys, round = 0.035) { const c = curve(keys), a = new Float64Array(m.n); for (let f = 0; f < m.n; f++) a[f] = c(f / FPS); const g = gauss(a, round * FPS); for (let f = 0; f < m.n; f++) { m.p[f * 3 + 1] -= g[f]; m.fp[f * 6 + 1] -= a[f]; m.fp[f * 6 + 4] -= a[f]; } return m; }
/** goes further (or less far) while he is in the air, from second a to b: hips and feet by (x, z) more, evenly, as nobody can change his speed up there */
export function drift(m, a, b, x, z, y = 0) { for (let f = 0; f < m.n; f++) { const u = clamp((f / FPS - a) / (b - a)), h = 4 * u * (1 - u) * y; m.p[f * 3] += x * u; m.p[f * 3 + 1] += h; m.p[f * 3 + 2] += z * u; for (let s = 0; s < 2; s++) { m.fp[f * 6 + s * 3] += x * u; m.fp[f * 6 + s * 3 + 1] += h; m.fp[f * 6 + s * 3 + 2] += z * u; } } return m; }
/** the way of the hips by hand: to(t, p) -> their place (null: as it is). The feet go along (`feet`: 0..1 or keys, how much) */
export function carry(m, to, feet = 1) { const g = fn(feet); for (let f = 0; f < m.n; f++) { const p = m.getP(f), q = to(f / FPS, p, f); if (!q) continue; m.setP(f, q); const k = g(f / FPS), d = mul(sub(q, p), k); for (let s = 0; s < 2; s++) m.setFp(f, s, add(m.getFp(f, s), d)); } return m; }
/** the person as he is at the start of the clip, facing +Z at the origin, before anything is edited (so x is his side, z his front in all edits that follow) */
export function face(m, o) { return toOrigin(m, o); }
/** when each foot stands, given by hand: { L: [[a, b], ...], R: ... } seconds */
export function plant(m, feet) { ['L', 'R'].forEach((S, s) => { if (!feet[S]) return; m.on[s].fill(0); for (const [x, y] of feet[S]) for (let f = Math.max(0, Math.round(x * FPS)); f <= Math.min(m.n - 1, Math.round(y * FPS)); f++) m.on[s][f] = 1; }); return m; }
/** both feet (or one) are off the floor from second a to b */
export function free(m, a, b, sides = [0, 1]) { for (const s of sides) for (let f = m.frame(a); f <= m.frame(b); f++) m.on[s][f] = 0; return m; }
/** scales the turn of bones towards nothing (0) or beyond (> 1), about their own mean or about `about` */
export function scaleTurn(m, bones, k) { const g = fn(k); for (const b of [].concat(bones)) for (let f = 0; f < m.n; f++) m.setQ(f, b, qexp(mul(qlog(m.getQ(f, b)), g(f / FPS)))); return m; }

/** b's bones over a, weight w (number or keys on a's clock). at: where b starts on a's clock. world: keep the chest's turn in the world (arms and head as b held them) */
export function layer(a, b, bones, w = 1, { at = 0, world = false } = {}) {
  const g = fn(w), tmp = new Motion(1, a.rig, a.fps); const list = [].concat(bones);
  for (let f = 0; f < a.n; f++) {
    const k = g(f / FPS); if (k < 1e-4) continue; b.sampleTo((f / FPS - at) * FPS, tmp, 0);
    if (world && list.includes('chest')) {
      const A = a.fk(f), B = tmp.fk(0), wantC = B.Q[2], wantS = B.Q[1], sp = qmul(qconj(A.Q[0]), wantS), ch = qmul(qconj(wantS), wantC);
      a.setQ(f, 'spine', qslerp(a.getQ(f, 'spine'), sp, k)); const S2 = qmul(A.Q[0], a.getQ(f, 'spine')); a.setQ(f, 'chest', qslerp(a.getQ(f, 'chest'), qmul(qconj(S2), wantC), k)); void ch;
      for (const n of list) if (n !== 'chest' && n !== 'spine') a.setQ(f, n, qslerp(a.getQ(f, n), tmp.getQ(0, n), k));
    } else for (const n of list) a.setQ(f, n, qslerp(a.getQ(f, n), tmp.getQ(0, n), k));
  }
  return a;
}
/** one motion into the next: b starts at second `at` of a's clock and takes over during `fade` seconds. Feet: b's, moved so that the foot `foot` (0 / 1 / null = both) stays where a had it */
export function join(a, b, at, fade = 0.3, o = {}) {
  const fa = Math.round(at * FPS), n = fa + b.n, m = new Motion(n, a.rig, a.fps), pa = [a.getFp(Math.min(fa, a.n - 1), 0), a.getFp(Math.min(fa, a.n - 1), 1)], b2 = b.clone();
  if (o.align !== false) {      // put b's start onto a's body: heading of the hips, then the standing feet (or the hips)
    const F = Math.min(fa, a.n - 1), ya = headings(a)[F], yb = headings(b)[0]; b2.place(0, 0, ya - yb); const q = o.foot === 0 || o.foot === 1 ? [o.foot] : o.hips ? [] : [0, 1]; let d = [0, 0, 0];
    if (q.length) { for (const s of q) d = add(d, mul(sub(pa[s], b2.getFp(0, s)), 1 / q.length)); } else d = sub(a.getP(F), b2.getP(0)); b2.place(d[0], d[2], 0);
  }
  const ta = new Motion(1, a.rig, a.fps), tb = new Motion(1, a.rig, a.fps);
  for (let f = 0; f < n; f++) {
    if (f < fa) { a.copyTo(Math.min(f, a.n - 1), m, f); continue; } const w = smoother((f - fa) / Math.max(1, fade * FPS)); b2.copyTo(f - fa, m, f); if (w >= 1) continue;
    a.sampleTo(Math.min(f, a.n - 1), ta, 0); void tb; mixInto(m, f, ta, 0, 1 - w);
  }
  m.marks = { ...a.marks, ...Object.fromEntries(Object.entries(b.marks).map(([k, t]) => [k, t + at])) }; m.meta = { ...a.meta, ...b.meta, src: `${a.meta.src} > ${b.meta.src}` }; fixSigns(m); return m;
}
/** frame g of m moves towards frame f of o by w */
function mixInto(m, g, o, f, w) {
  m.setP(g, vlerp(m.getP(g), o.getP(f), w)); for (let b = 0; b < NB; b++) m.setQ(g, b, qslerp(m.getQ(g, b), o.getQ(f, b), w));
  for (let s = 0; s < 2; s++) { m.setFp(g, s, vlerp(m.getFp(g, s), o.getFp(f, s), w)); m.setFq(g, s, qslerp(m.getFq(g, s), o.getFq(f, s), w)); m.setKn(g, s, norm(vlerp(m.getKn(g, s), o.getKn(f, s), w))); if (w > 0.5) m.on[s][g] = o.on[s][f]; }
}

// ---------------------------------------------------------------------------------------------------------------------------- loops
/** how unlike two poses are (hips-relative joint places, plus the feet) */
export function unlike(A, B) { let d = 0; for (const b of [2, 4, 7, 8, 11, 12]) d += dist(sub(A.P[b], A.P[0]), sub(B.P[b], B.P[0])) * (b === 8 || b === 12 ? 1.4 : 1); return d + Math.abs(A.P[0][1] - B.P[0][1]) * 2; }
/** finds the two moments where a loop shows least: [t0, t1] with t0 >= from, t1 <= to, min <= t1 - t0 <= max */
export function findLoop(m, { from = 0, to = m.dur, min = 2, max = 60, step = 0.05, blend = 0.6, stand = true } = {}) {
  // (a foot that stands on one side of the seam and steps on the other would be dragged through the blend: both feet should stand all through it)
  const loose = new Float64Array(m.n), Wb = Math.round(blend * m.fps); if (stand) { const bad = new Float64Array(m.n + 1); for (let f = 0; f < m.n; f++) bad[f + 1] = bad[f] + (m.on[0][f] > 0.5 ? 0 : 1) + (m.on[1][f] > 0.5 ? 0 : 1); for (let f = 0; f < m.n; f++) loose[f] = (bad[Math.min(m.n, f + Wb + 1)] - bad[f]) / (Wb + 1); }
  const S = []; for (let t = from; t <= to + 1e-6; t += step) { const f = m.frame(t), g = Math.min(m.n - 1, f + 4), a = m.fk(f), v = m.fk(g); S.push({ t, a, v, fp: [m.getFp(f, 0), m.getFp(f, 1)] }); }
  let best = [1e9, from, to]; const loc = (x) => { const H = qconj(qy(qyaw(x.a.Q[0]))); return (P) => P.map((p) => qrot(H, sub(p, [x.a.P[0][0], 0, x.a.P[0][2]]))); };
  const L = S.map((x) => { const g = loc(x); return { P: g(x.a.P), V: g(x.v.P), F: g(x.fp), y: qyaw(x.a.Q[0]) }; });
  for (let i = 0; i < S.length; i++) for (let j = i + Math.ceil(min / step); j < S.length && S[j].t - S[i].t <= max; j++) {
    const A = L[i], B = L[j]; let d = unlike({ P: A.P }, { P: B.P }) + 1.5 * unlike({ P: A.V.map((p, k) => add(A.P[0], mul(sub(p, A.P[k]), 4))) }, { P: B.V.map((p, k) => add(B.P[0], mul(sub(p, B.P[k]), 4))) }) + 2.5 * (dist(A.F[0], B.F[0]) + dist(A.F[1], B.F[1])) + dist(S[i].a.P[0], S[j].a.P[0]) * 0.5 + Math.abs(angleDiff(A.y, B.y)) * 6 + 30 * (loose[m.frame(S[i].t)] + loose[m.frame(S[j].t)]);
    if (S[j].t + blend > m.dur) d += 20;
    if (d < best[0]) best = [d, S[i].t, S[j].t];
  }
  return { t0: best[1], t1: best[2], d: best[0] };
}
/** an endless loop on the spot from [t0, t1]; needs `blend` seconds of recording after t1. Whoever wandered off meanwhile is brought back
 *  while he steps anyway: a standing foot is never dragged, a standing body never pushed over its feet. */
export function loop(m, t0, t1, blend = 0.5) {
  const f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS), D = f1 - f0, W = Math.min(Math.round(blend * FPS), m.n - 1 - f1, D - 1), r = new Motion(D + 1, m.rig, m.fps), src = m.clone();
  const y0 = headings(m), dy = y0[f1] - y0[f0], p0 = m.getP(f0), p1 = m.getP(f1);
  // how much of the way back is done by frame f: grows while a foot is in the air
  const act = new Float64Array(m.n), step = gauss(m.on[0].map((v, f) => (v < 0.5 ? 1 : 0) + (m.on[1][f] < 0.5 ? 1 : 0)), 0.12 * FPS); let sum = 0; for (let f = f0 + 1; f <= f1; f++) { sum += step[f] > 0.05 ? step[f] : 0; act[f] = sum; }
  const lazy = sum < 6, w = (f) => (f <= f0 ? 0 : f >= f1 ? 1 : lazy ? smoother((f - f0) / D) : act[f] / sum);
  const T = (k, x) => { const v = qrot(qy(-dy * k), sub(x, [p1[0], 0, p1[2]])); return [v[0] + p1[0] + (p0[0] - p1[0]) * k, x[1], v[2] + p1[2] + (p0[2] - p1[2]) * k]; };
  for (let f = f0; f < src.n; f++) { const k = w(f); src.setP(f, T(k, m.getP(f))); src.setQ(f, 0, qmul(qy(-dy * k), m.getQ(f, 0))); for (let s = 0; s < 2; s++) src.setKn(f, s, qrot(qy(-dy * k), m.getKn(f, s))); }
  for (let s = 0; s < 2; s++) {
    const iv = intervals(m.on[s]).filter(([a, b]) => b >= f0), K = new Float64Array(src.n), same = iv.find(([a, b]) => a <= f0 && b >= f1);
    if (same) { for (let f = f0; f < src.n; f++) K[f] = w(f); } else {
      const seg = iv.map(([a, b]) => ({ a, b, k: a <= f0 ? 0 : b >= f1 ? 1 : w((a + b) >> 1) })); for (const g of seg) if (g.a > f1) g.k = 1;
      for (let f = f0; f < src.n; f++) { const g = seg.find((x) => f >= x.a && f <= x.b); if (g) { K[f] = g.k; continue; } const pr = seg.filter((x) => x.b < f).pop(), nx = seg.find((x) => x.a > f), ka = pr ? pr.k : 0, kb = nx ? nx.k : 1, a = pr ? pr.b : f0, b = nx ? nx.a : f1; K[f] = lerp(ka, kb, smoother((f - a) / Math.max(1, b - a))); }
    }
    for (let f = f0; f < src.n; f++) { src.setFp(f, s, T(K[f], m.getFp(f, s))); src.setFq(f, s, qmul(qy(-dy * K[f]), m.getFq(f, s))); }
    // the little that is left between the footprints at both ends of the loop (the hips are matched, the feet only nearly): during the last step before the seam
    const e = sub(src.getFp(f1, s), src.getFp(f0, s)), last = iv.find(([a, b]) => a <= f1 && b >= f1), a1 = same ? f1 : last ? last[0] : f1, prev = iv.filter(([, b]) => b < a1).pop(), a0 = same ? f0 : Math.max(f0, prev ? prev[1] : a1 - 20), ey = angleDiff(qyaw(src.getFq(f0, s)), qyaw(src.getFq(f1, s)));
    for (let f = f0; f < src.n; f++) { const u = f <= a0 ? 0 : f >= a1 ? 1 : smoother((f - a0) / Math.max(1, a1 - a0)), p = src.getFp(f, s); src.setFp(f, s, [p[0] - e[0] * u, p[1], p[2] - e[2] * u]); src.setFq(f, s, qmul(qy(-ey * u), src.getFq(f, s))); }
  }
  for (let i = 0; i <= D; i++) { src.copyTo(f0 + i, r, i); if (i < W) mixInto(r, i, src, f1 + i, 1 - smoother(i / W)); }
  r.copyTo(0, r, D);
  r.marks = Object.fromEntries(Object.entries(m.marks).filter(([, t]) => t >= t0 && t < t1).map(([k, t]) => [k, t - t0])); r.meta = { ...structuredClone(m.meta), loop: true, seam: +unlike(src.fk(f0), src.fk(f1)).toFixed(2), wander: +len(sub(p1, p0)).toFixed(1) }; fixSigns(r); return r;
}
/**
 * Two people recorded together who walk round each other: their common way and the turning of the line between them are taken out, so that they quarrel on the spot, A at the origin and B on
 * +Z before him. (What remains is how near they come to each other; the feet are planted anew when the clips are finished.) Gives back [A, B], both in A's world.
 */
export function pairUp(A, B, { sig = 0.45, keep = 0, near = 0 } = {}) {
  const n = Math.min(A.n, B.n), a = new Float64Array(n), x = new Float64Array(n), z = new Float64Array(n); let last = 0;
  for (let f = 0; f < n; f++) { const p = A.getP(f), q = B.getP(f), y = Math.atan2(q[0] - p[0], q[2] - p[2]); a[f] = last = f ? last + angleDiff(last, y) : y; x[f] = (p[0] + q[0]) / 2; z[f] = (p[2] + q[2]) / 2; }
  const ga = gauss(a, sig * FPS), gx = gauss(x, sig * FPS), gz = gauss(z, sig * FPS), p0 = A.getP(0), q0 = B.getP(0), d0 = Math.hypot(q0[0] - p0[0], q0[2] - p0[2]);
  // near: they never come closer than this (hips to hips; two stout men need more room than the two who were recorded)
  const push = new Float64Array(n); if (near) { for (let f = 0; f < n; f++) { const p = A.getP(f), q = B.getP(f), d = Math.hypot(q[0] - p[0], q[2] - p[2]), u = near + 2 - d; push[f] = u <= 0 ? 0 : u < 4 ? u * u / 8 : u - 2; } push.set(gauss(push, 0.12 * FPS)); }
  return [A, B].map((m, i) => { const r = m.cut(0, (n - 1) / FPS); for (let f = 0; f < n; f++) { const th = -(ga[f] - keep * (ga[f] - ga[0])), Y = qy(th), k = (v) => { const u = qrot(Y, [v[0] - gx[f], v[1], v[2] - gz[f]]); return [u[0], u[1], u[2] + d0 / 2 + (i ? 0.5 : -0.5) * push[f]]; }; r.setP(f, k(m.getP(f))); r.setQ(f, 0, qmul(Y, m.getQ(f, 0))); for (let s = 0; s < 2; s++) { r.setFp(f, s, k(m.getFp(f, s))); r.setFq(f, s, qmul(Y, m.getFq(f, s))); r.setKn(f, s, qrot(Y, m.getKn(f, s))); } } return r; });
}
/** the two moments between which both of them can be looped at once */
export function pairLoop(A, B, { from = 0, to = A.dur, min = 5, max = 9, blend = 0.5, step = 0.1 } = {}) {
  const S = []; for (let t = from; t <= to - blend; t += step) S.push({ t, X: [A, B].map((m) => { const f = m.frame(t), X = m.fk(f); return { P: X.P.map((p) => p.slice()), F: [m.getFp(f, 0), m.getFp(f, 1)], y: qyaw(X.Q[2]), on: m.on[0][f] + m.on[1][f] }; }) }); let best = [1e9, 0, 0];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const d = S[j].t - S[i].t; if (d < min || d > max) continue; let c = 0; for (let k = 0; k < 2; k++) { const a = S[i].X[k], b = S[j].X[k]; c += unlike(a, b) + dist(a.P[0], b.P[0]) * 1.5 + (dist(a.F[0], b.F[0]) + dist(a.F[1], b.F[1])) * 0.7 + Math.abs(angleDiff(a.y, b.y)) * 6 + (4 - a.on - b.on) * 1.5; } if (c < best[0]) best = [c, S[i].t, S[j].t]; }
  return { t0: best[1], t1: best[2], d: best[0] };
}
/** steps of walking or running into an endless cycle that travels straight along +Z. foot: the one that carries at the seam; steps: how many of its steps to keep (1 = one stride) */
export function cycle(m, o = {}) {
  const s = o.foot ?? 0, iv = intervals(m.on[s]).filter(([a, b]) => b - a > 3), N = o.strides ?? 2, W = o.blend ?? 0.2; let best = null;
  // the seam: two moments in the middle of the same foot's stance (the other one is in the air), N strides apart, where the body is most alike
  const mids = iv.map(([a, b]) => { const r = [], x0 = a + (b - a) * 0.22, x1 = a + (b - a) * 0.78, st = Math.max(1, Math.round((x1 - x0) / 8)); for (let f = Math.ceil(x0); f <= x1; f += st) r.push(f); return r; });
  const cache = new Map(), look = (f) => { let x = cache.get(f); if (!x) { const g = Math.min(m.n - 1, f + 3), A = m.fk(f), B = m.fk(g), v = (X, P0) => X.P.map((p) => sub(p, P0)); cache.set(f, (x = { P: v(A, A.P[0]), V: v(B, A.P[0]), y: A.P[0][1], h: qyaw(A.Q[0]), F: sub(m.getFp(f, 1 - s), A.P[0]), S: sub(m.getFp(f, s), A.P[0]) })); } return x; };
  for (let i = 0; i + N < iv.length; i++) for (const a of mids[i]) for (const b of mids[i + N]) {
    if (b + W * FPS > m.n - 1) continue; if (o.from !== undefined && a / FPS < o.from) continue; if (o.to !== undefined && b / FPS > o.to) continue;
    const A = look(a), B = look(b), dd = sub(m.getFp(b, s), m.getFp(a, s)); let d = Math.abs(A.y - B.y) * 2 + Math.abs(angleDiff(A.h, B.h)) * 8 + dist(A.F, B.F) * 1.2 + dist(A.S, B.S) * 1.5;
    for (const k of [2, 4, 7, 8, 11, 12]) d += dist(A.P[k], B.P[k]) + dist(A.V[k], B.V[k]); void dd;
    if (!best || d < best.d) best = { d, a, b };
  }
  if (!best) throw new Error('cycle: no ' + N + ' strides found in ' + (m.meta.src || ''));
  const { a, b } = best, dd = sub(m.getFp(b, s), m.getFp(a, s)), yaw = Math.atan2(dd[0], dd[2]), src = m.clone(); src.place(0, 0, -yaw);
  const D = b - a, L = Math.hypot(dd[0], dd[2]), v = L / (D / FPS), W2 = Math.round(W * FPS), base = src.getFp(a, s), r = new Motion(D + 1, m.rig, m.fps);
  // the hips' path across the way: its slow drift is taken out, the sway stays
  let cx = 0; for (let f = a; f < b; f++) cx += src.getP(f)[0]; cx /= D; let cz = 0; for (let f = a; f < b; f++) cz += src.getP(f)[2] - v * (f - a) / FPS; cz /= D; void base;
  const root = []; for (let f = 0; f < src.n; f++) root.push([cx, cz + v * (f - a) / FPS, 0]); takeRoot(src, root);
  const other = 1 - s, e = sub(src.getFp(b, other), src.getFp(a, other)); void e;
  for (let i = 0; i <= D; i++) { src.copyTo(a + i, r, i); if (i < W2) mixInto(r, i, src, b + i, 1 - smoother(i / W2)); }
  r.copyTo(0, r, D); for (let f = 0; f <= D; f++) r.root.set([0, v * f / FPS, 0], f * 3);
  r.meta = { ...structuredClone(m.meta), loop: true, travel: v, seam: +best.d.toFixed(2), rooted: true }; r.marks = {}; fixSigns(r); return r;
}

// ---------------------------------------------------------------------------------------------------------------------------- hands
/** where the palm is, world */
export const palmOf = (m, X, s) => add(X.P[s ? 12 : 8], qrot(X.Q[s ? 12 : 8], m.rig.palm));
/**
 * Brings a hand somewhere: to(t, X, f) -> { p: the palm's place in the world, q?: the hand's turn in the world, out?: which way the elbow goes }, w: weight (number or keys).
 * The rest of the arm follows; X = the bones as they are { P, Q }.
 */
export function hand(m, side, to, w = 1) {
  const g = fn(w), L = side ? 'R' : 'L', sg = side ? -1 : 1, iS = side ? 10 : 6, rig = m.rig, k = rig.palm;
  for (let f = 0; f < m.n; f++) {
    const wt = g(f / FPS); if (wt < 1e-3) continue; const X = m.fk(f), T = to(f / FPS, X, f); if (!T) continue; const q0 = X.Q[side ? 12 : 8], q = T.q ? qslerp(q0, T.q, wt) : q0, p0 = X.P[side ? 12 : 8], pt = sub(T.p, qrot(q, k)), W = vlerp(p0, pt, wt);
    armTo(m, f, side, X, W, q, T.out ? mul(T.out, wt) : null);
  }
  return m;
}
/** re-solves an arm in frame f for a wrist place and a hand turn; push: moves the elbow that way */
export function armTo(m, f, side, X, W, q, push = null, way = false) {
  const L = side ? 'R' : 'L', sg = side ? -1 : 1, iS = side ? 10 : 6, rig = m.rig, C = X.Q[2], Cp = X.P[2]; let E = X.P[iS + 1]; if (push) E = add(E, push);
  const zr = qrot(X.Q[iS], [0, 0, 1]); let sh = X.P[iS], CQ = X.Q[iS - 1], r;
  for (let it = 0; it < 2; it++) { r = solveArm(rig, sh, CQ, W, E, zr, q, sg); const u = norm(sub(r.e, sh)), cl = clavOf(qrot(qconj(C), u), sg, m.meta.shrug ?? 1); CQ = qmul(C, cl); sh = add(add(Cp, qrot(C, rig.off[side ? 9 : 5])), qrot(CQ, rig.off[side ? 10 : 6])); E = way ? add(sh, push) : r.e; if (it) { m.setQ(f, 'clav' + L, cl); r = solveArm(rig, sh, CQ, W, E, zr, q, sg); } }
  m.setQ(f, 'sh' + L, r.sh); m.setQ(f, 'el' + L, r.el); m.setQ(f, 'hand' + L, r.hand);
}
/** after all edits: hands near the floor lie on it, not in it (where the wrist cannot bend that far back he leans on his fingers) */
export function handsDown(m) {
  const k = m.rig.big ?? 1; for (let f = 0; f < m.n; f++) for (let s = 0; s < 2; s++) {
    const b = s ? 12 : 8; let X = m.fk(f), W = X.P[b], up = 0; if (W[1] > 3.2 * k) continue; const q0 = X.Q[b];
    for (let i = 0; i < 4; i++) { const w = [W[0], Math.max(W[1], 0.6 * k) + up, W[2]], q = flatHand(w, q0, 2.5 * k, 0.3 * k); if (i || q !== q0 || w[1] !== W[1]) { armTo(m, f, s, X, w, q); X = m.fk(f); } const tip = add(X.P[b], qrot(X.Q[b], [0, -2.5 * k, 0]))[1]; if (tip > 0.1 * k) break; up += 0.2 * k - tip; }
  }
  return m;
}
/** the turn of a hand that grips a stick: `tool` where the stick points on the thumb's side, `fingers` where the knuckles point (both roughly; world directions) */
export function fist(side, tool, fingers) { const T = norm(tool), F = norm(mad(fingers, T, -dot(fingers, T))), X = side ? mul(T, -1) : T, Y = mul(F, -1); return qbasis(X, Y, cross(X, Y)); }
/**
 * Both hands on one stick. up: the side that holds it further up; gap: how far apart the palms are; len: from the upper hand to the end of the stick - then that end is
 * let down to the floor (the way it points over the floor stays as recorded); lift: the upper hand higher. Both fists turn so that the stick runs through them, the lower one with its thumb up the stick.
 */
export function pole(m, { up = 0, gap = 8, len: reach = 0, lift = 0, w = 1 } = {}) {
  const lo = 1 - up, n = m.n, D = [0, 1, 2].map(() => new Float64Array(n)), U = [], B = [], sgn = [];
  for (let f = 0; f < n; f++) { const X = m.fk(f), u = add(palmOf(m, X, up), [0, lift, 0]), b = palmOf(m, X, lo); let d = norm(sub(u, b)); if (reach) { const h = Math.hypot(d[0], d[2]) || 1, s = clamp((u[1] - 0.3) / reach, 0.15, 0.97), c = Math.sqrt(1 - s * s); d = [d[0] / h * c, s, d[2] / h * c]; } for (let k = 0; k < 3; k++) D[k][f] = d[k]; U.push(u); B.push(b); sgn.push(dot(qrot(X.Q[up ? 12 : 8], [up ? -1 : 1, 0, 0]), d)); }
  const g = D.map((x) => gauss(x, 0.05 * m.fps)), sg = sgn.reduce((a, x) => a + x, 0) < 0 ? -1 : 1, dir = (f) => norm([g[0][f], g[1][f], g[2][f]]), fore = (X, s) => norm(sub(X.P[s ? 12 : 8], X.P[s ? 11 : 7]));
  for (let i = 0; i < 2; i++) { hand(m, up, (t, X, f) => ({ p: reach ? U[f] : add(B[f], mul(dir(f), gap)), q: fist(up, mul(dir(f), sg), fore(X, up)) }), w); hand(m, lo, (t, X, f) => ({ p: reach ? sub(U[f], mul(dir(f), gap)) : B[f], q: fist(lo, dir(f), fore(X, lo)) }), w); }
  m.meta.stick = [lo ? 'R' : 'L', gap, reach || 17]; return m;
}
/** wrist and forearm turned by hand: keys [[t, [bend, twist, side]], ...] degrees added to the hand (bend > 0: towards the palm... the fingers come up in front) */
export function turnHand(m, side, keys, mode = 'add') { const c = curve(keys), b = side ? 'handR' : 'handL', sg = side ? -1 : 1; for (let f = 0; f < m.n; f++) { const e = c(f / FPS), q = m.getQ(f, b), E = qmul(qmul(qy(sg * e[1] * RAD), qexp([-e[0] * RAD, 0, 0])), qexp([0, 0, sg * e[2] * RAD])); m.setQ(f, b, mode === 'set' ? E : qmul(q, E)); } return m; }

/** no arm bone turns faster than a real one can (degrees a second): where a led hand is taken over or let go, or a forearm turns the long way round, the turn is spread over more frames */
export function calm(m, limit = 3000, bones = ARMS) {
  const n = m.n, loop = !!m.meta.loop, D = n - 1, wrap = (f) => (loop ? ((f % D) + D) % D : clamp(f, 0, n - 1)), lim = limit * RAD / FPS; let worst = 0;
  for (let it = 0; it < 10; it++) {
    const bad = new Float64Array(n); let any = false;
    for (const b of bones) for (let f = 0; f < D; f++) { const a = qangle(m.getQ(f, b), m.getQ(f + 1, b)); if (it === 0) worst = Math.max(worst, a); if (a > lim) { any = true; for (let j = -5; j <= 6; j++) { const i = wrap(f + j); bad[i] = Math.max(bad[i], 1 - Math.abs(j - 0.5) / 6.5); } } }
    if (!any) break; m.meta.calmed = Math.round(worst / RAD * FPS);
    for (const b of bones) { const q = []; for (let f = 0; f < n; f++) q.push(m.getQ(f, b)); for (let f = 0; f < n; f++) { const w = ss(0, 0.6, bad[f]); if (w <= 0) continue; const s = [0, 0, 0, 0], q0 = q[f]; for (let j = -3; j <= 3; j++) { const p = q[wrap(f + j)], k = Math.exp(-0.5 * (j / 1.6) ** 2) * (p[0] * q0[0] + p[1] * q0[1] + p[2] * q0[2] + p[3] * q0[3] < 0 ? -1 : 1); for (let c = 0; c < 4; c++) s[c] += p[c] * k; } m.setQ(f, b, qslerp(q0, qnorm(s), w)); } if (loop) m.setQ(D, b, m.getQ(0, b)); }
  }
  return m;
}

/** marks */
/**
 * A blow that lands. Recorded people slow down before they touch what is not there: from its greatest speed on, the striking point (of: 'R' | 'L' | 'palms' | 'head') now keeps
 * at least `keep` of that speed until second T, and the time saved is spent at second `at` (the top of the wind-up). Returns a new motion; T stays where it is.
 */
export function snap(m, T, { of = 'R', back = 0.3, keep = 0.9, at = T - back } = {}) {
  const h = 1 / 240, N = Math.round(back / h), one = new Motion(1, m.rig, m.fps), t0 = T - N * h, P = [], where = { R: (X) => palmOf(m, X, 1), L: (X) => palmOf(m, X, 0), palms: (X) => mul(add(palmOf(m, X, 0), palmOf(m, X, 1)), 0.5), head: (X) => add(X.P[4], qrot(X.Q[4], [0, m.rig.head.c[1] ?? 2.35, 0])) }[of];
  for (let i = 0; i <= N; i++) { m.sampleTo((t0 + i * h) * FPS, one, 0); P.push(where(one.fk(0))); } const v = P.map((p, i) => (i ? dist(p, P[i - 1]) / h : 0)); v[0] = v[1]; const top = Math.max(...v), i0 = v.lastIndexOf(top), nt = []; nt[N] = T;
  for (let i = N; i > i0; i--) nt[i - 1] = nt[i] - h * clamp(v[i] / (keep * top), 0.02, 1); const saved = nt[i0] - (t0 + i0 * h);
  const map = (u) => { if (u >= T) return u; if (u >= nt[i0]) { let i = i0; while (i < N - 1 && nt[i + 1] < u) i++; return t0 + h * (i + clamp((u - nt[i]) / (nt[i + 1] - nt[i]))); } return u >= at + saved ? u - saved : (u * at) / (at + saved); };
  const r = m.retime(m.dur, map); r.meta.snap = [Math.round(top), +saved.toFixed(3)]; return r;
}
/** what strikes the floor jumps back off it a little, twice */
export function bounce(m, T, high = 0.8, sides = [0, 1]) { const c = curve([[T, 0], [T + 0.05, high], [T + 0.13, high * 0.1], [T + 0.19, high * 0.32], [T + 0.28, 0]]); for (const s of sides) hand(m, s, (t, X) => (t <= T || t >= T + 0.28 ? null : { p: add(palmOf(m, X, s), [0, c(t), 0]) })); return m; }
export function mark(m, o) { Object.assign(m.marks, o); return m; }
/** the moment (seconds) where a measure is greatest between a and b; measure(X, f, m) */
export function when(m, a, b, measure) { let best = -1e9, t = a; for (let f = m.frame(a); f <= m.frame(b); f++) { const v = measure(m.fk(f), f, m); if (v > best) { best = v; t = f / FPS; } } return t; }
export { rootTrack, takeRoot };
