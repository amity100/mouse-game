// From a recorded actor to our people. The trunk takes the actor's turns (measured against how THIS actor stands when relaxed), the
// arms follow the recorded directions, the feet the recorded footsteps; hands that touch something on the actor (the other hand, the
// face, a hip, a thigh) touch the same thing on our bodies, although those are built quite differently.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Take } from './bvh.mjs';
import { fileOf } from './fetch.mjs';
import { Motion, FPS } from './motion.mjs';
import { RIGS, LEG, fk, BI } from './rig.mjs';
import { solveArm, pushOut, clavOf, flatHand } from './ik.mjs';
import { lockFeet, contacts } from './feet.mjs';
import { add, sub, mul, mad, dot, cross, len, norm, dist, clamp, lerp, ss, vlerp, qmul, qconj, qrot, qnorm, qy, qz, qyaw, qeuler, qfromEuler, qbasis, qdot, qslerp, qlog } from './mathq.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let NEUTRAL = {}; try { NEUTRAL = JSON.parse(fs.readFileSync(path.join(HERE, 'neutral.json'), 'utf8')); } catch { /* first run of calib.mjs */ }
const RAD = Math.PI / 180;

/** some sessions were recorded at 60 frames a second but are labelled 120 (their jumps fall with 4 g): how fast they must be played */
export const RATE = { 75: 0.5, 141: 0.5, 143: 0.5 };

const cache = new Map();
export function openTake(id) {
  if (cache.has(id)) return cache.get(id);
  const t = new Take(fileOf(id), id); t.subject = id.split('_')[0]; t.dtTrue = t.dt / (RATE[+t.subject] || 1); cache.set(id, t); if (cache.size > 12) cache.delete(cache.keys().next().value); return t;
}

const JP = ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'Spine1'];
const JQ = ['Hips', 'Spine', 'Spine1', 'Neck1', 'Head', 'LeftUpLeg', 'RightUpLeg', 'LeftFoot', 'RightFoot', 'LeftArm', 'RightArm', 'LeftFingerBase', 'RightFingerBase'];

/** Reads frames i0..i1 of a take and smooths them: strongly where the joint is slow (marker noise shows there), hardly at all where it is
 *  fast (a blow must keep its snap). Returns tracks sampled at FPS. */
function tracks(take, i0, i1, o) {
  const dt = take.dtTrue, n = i1 - i0 + 1, P = {}, Q = {};
  for (const j of JP) P[j] = new Float64Array(n * 3); for (const j of JQ) Q[j] = new Float64Array(n * 4);
  const inv = Object.fromEntries(JQ.map((j) => [j, qconj(take.q(take.rest, j))]));
  for (let i = 0; i < n; i++) {
    const w = take.world(clamp(i0 + i, 0, take.n - 1));
    for (const j of JP) P[j].set(take.p(w, j), i * 3);
    for (const j of JQ) { const q = qmul(take.q(w, j), inv[j]); if (i) { const p = Q[j].subarray(i * 4 - 4, i * 4); if (qdot(q, p) < 0) { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; q[3] = -q[3]; } } Q[j].set(q, i * 4); }
  }
  // single-frame marker jumps: a frame that lies far off the line between its neighbours is replaced
  for (const [set, w, lim] of [[P, 3, 0.55], [Q, 4, 0.09]]) for (const a of Object.values(set)) for (let i = 2; i < n - 2; i++) { let d = 0, e = 0; for (let c = 0; c < w; c++) { const m = (a[(i - 1) * w + c] + a[(i + 1) * w + c]) / 2; d += (a[i * w + c] - m) ** 2; e += (a[(i + 1) * w + c] - a[(i - 1) * w + c]) ** 2; } if (d > lim * lim && d > e) for (let c = 0; c < w; c++) a[i * w + c] = (a[(i - 1) * w + c] + a[(i + 1) * w + c]) / 2; }
  const m = Math.round((n - 1) * dt * FPS) + 1, out = { n: m, P: {}, Q: {}, V: {} }, soft = o.soft ?? 1;
  const run = (a, w, slow, fast, v0, v1, isQ) => {
    // speed (per second), itself smoothed over 50 ms
    const v = new Float64Array(n), g = Math.max(1, Math.round(0.012 / dt)); for (let i = 0; i < n; i++) { const p = Math.max(0, i - g), q = Math.min(n - 1, i + g); let d = 0; for (let c = 0; c < w; c++) d += (a[q * w + c] - a[p * w + c]) ** 2; v[i] = Math.sqrt(d) * (isQ ? 2 : 1) / ((q - p) * dt); }
    const vs = new Float64Array(n), k = Math.max(1, Math.round(0.05 / dt)); for (let i = 0; i < n; i++) { let s = 0, ww = 0; for (let j = Math.max(0, i - 2 * k); j <= Math.min(n - 1, i + 2 * k); j++) { const x = Math.exp(-0.5 * ((j - i) / k) ** 2); s += v[j] * x; ww += x; } vs[i] = s / ww; }
    const r = new Float64Array(m * w), sp = new Float64Array(m);
    for (let f = 0; f < m; f++) {
      const x = clamp(f / FPS / dt, 0, n - 1), i = Math.min(n - 1, Math.round(x)); sp[f] = vs[i];
      const sig = lerp(slow, fast, ss(v0, v1, vs[i])) * soft / dt, R = Math.ceil(sig * 3); let W = 0; const s = new Float64Array(w);
      for (let j = Math.max(0, Math.floor(x) - R); j <= Math.min(n - 1, Math.floor(x) + R + 1); j++) { const e = Math.exp(-0.5 * ((j - x) / sig) ** 2); W += e; for (let c = 0; c < w; c++) s[c] += a[j * w + c] * e; }
      if (isQ) { const l = Math.hypot(s[0], s[1], s[2], s[3]); for (let c = 0; c < 4; c++) r[f * 4 + c] = s[c] / l; } else for (let c = 0; c < w; c++) r[f * w + c] = s[c] / W;
    }
    return [r, sp];
  };
  for (const j of JP) [out.P[j], out.V[j]] = run(P[j], 3, 0.045, 0.012, 5, 40, false);
  for (const j of JQ) [out.Q[j]] = run(Q[j], 4, 0.05, 0.013, 0.5, 5, true);
  return out;
}
const v3 = (a, f) => [a[f * 3], a[f * 3 + 1], a[f * 3 + 2]], q4 = (a, f) => [a[f * 4], a[f * 4 + 1], a[f * 4 + 2], a[f * 4 + 3]];
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

/**
 * retarget('18_10', { from, to, ... }) -> Motion in the world, feet standing still while they stand.
 *   from, to   seconds as tools/motion/browse.mjs shows them      soft    more (>1) or less (<1) smoothing
 *   stance     how much wider each foot stands than recorded      feet    { L: [[a, b], ...], R: ... } contacts given by hand (seconds of the result)
 *   floor      false: stairs, ladders (no floor: feet are not locked)      cal   { hips, spine, chest, neck, head } degrees of extra posture correction
 */
const whole = {};
export function retarget(id, o = {}) {
  const take = openTake(id), rig = RIGS.adult, i0 = Math.round((o.from ?? 0) / take.dt), i1 = Math.min(take.n - 1, Math.round((o.to ?? take.dur) / take.dt));
  const T = tracks(take, i0, i1, o), n = T.n, m = new Motion(n, rig);
  const r = take.rest, srcLeg = len(sub(take.p(r, 'LeftLeg'), take.p(r, 'LeftUpLeg'))) + len(sub(take.p(r, 'LeftFoot'), take.p(r, 'LeftLeg'))), k = LEG(rig) / srcLeg; m.meta.k = k;
  const N = { ...(NEUTRAL[+take.subject] || {}) }, cal = o.cal || {}, cq = Object.fromEntries(['hips', 'spine', 'chest', 'neck', 'head'].map((b) => [b, qconj(qfromEuler(((N[b] || 0) + (cal[b] || 0)) * RAD, 0, b === 'hips' ? (N.roll || 0) * RAD : 0))]));
  const P = (j, f) => mul(v3(T.P[j], f), k), Q = (j, f) => q4(T.Q[j], f);

  // ---- the feet: how high the ankle is and how the foot is turned when it stands flat
  // (contacts given by hand: a short, wild cut, where a foot may never stand flat; then it is measured over the whole recording)
  const U = o.feet ? (whole[id] ??= tracks(take, 0, take.n - 1, {})) : T, un = U.n;
  const foot = ['Left', 'Right'].map((S, s) => {
    const A = [], pit = [], rol = [], ay = [], ty = []; const v = U.V[S + 'Foot'], vt = U.V[S + 'ToeBase'];
    for (let f = 0; f < un; f++) A.push([v3(U.P[S + 'Foot'], f)[1], f]);
    const low = A.slice().sort((a, b) => a[0] - b[0])[Math.floor(un * 0.03)][0];
    for (let f = 0; f < un; f++) if (v[f] < 6 && vt[f] < 6 && A[f][0] < low + 1.0) { const q = q4(U.Q[S + 'Foot'], f), e = qeuler(qmul(qconj(qy(qyaw(q))), q)); pit.push(e[0]); rol.push(e[2]); ay.push(A[f][0]); ty.push(v3(U.P[S + 'ToeBase'], f)[1]); }
    const enough = ay.length > 12, F = N.foot ? N.foot[s] : null;
    // (the flattest frames: heel and toe both down. The median of all still frames would be fooled by someone standing on his toes)
    return { S, n: qconj(qfromEuler(enough ? med(pit) : F ? F[0] * RAD : 0, 0, enough ? med(rol) : F ? F[1] * RAD : 0)), a0: (o.ankle0 ?? (enough ? med(ay) : F ? F[2] : 1.4)) * k, t0: (enough ? med(ty) : F ? F[3] : 0.8) * k, enough };
  });
  const y0 = (foot[0].a0 + foot[1].a0) / 2 - rig.ankle;
  m.meta.foot = foot.map((x) => +x.a0.toFixed(2));

  const st = o.stance ?? 0.4; let yawP = 0;
  for (let f = 0; f < n; f++) {
    // trunk
    const H = qmul(Q('Hips', f), cq.hips), Sp = qmul(Q('Spine', f), cq.spine), Ch = qmul(Q('Spine1', f), cq.chest), Ne = qmul(Q('Neck1', f), cq.neck), He = qmul(Q('Head', f), cq.head);
    m.setQ(f, 'hips', H); m.setQ(f, 'spine', qmul(qconj(H), Sp)); m.setQ(f, 'chest', qmul(qconj(Sp), Ch)); m.setQ(f, 'neck', qmul(qconj(Ch), Ne)); m.setQ(f, 'head', qmul(qconj(Ne), He));
    const hc = mul(add(P('LeftUpLeg', f), P('RightUpLeg', f)), 0.5); hc[1] -= y0; m.setP(f, add(hc, qrot(H, [0, 0.5, 0])));
    let yaw = qyaw(H); if (f) { while (yaw - yawP > Math.PI) yaw -= 2 * Math.PI; while (yaw - yawP < -Math.PI) yaw += 2 * Math.PI; } yawP = yaw; m.root[f * 3 + 2] = yaw;
  }
  // legs: the ankles as recorded (a little wider apart: our thighs are thicker), sideways by the smoothed heading
  const yawS = gauss(m.root.filter((_, i) => i % 3 === 2), 0.35 * FPS);
  for (let f = 0; f < n; f++) for (let s = 0; s < 2; s++) {
    const F = foot[s], sg = s ? -1 : 1, a = P(F.S + 'Foot', f); a[1] += rig.ankle - F.a0; const side = [Math.cos(yawS[f]) * sg * st, 0, -Math.sin(yawS[f]) * sg * st];
    m.setFp(f, s, add(a, side)); m.setFq(f, s, qmul(Q(F.S + 'Foot', f), F.n));
    const h = P(F.S + 'UpLeg', f), kn = P(F.S + 'Leg', f), an = P(F.S + 'Foot', f), ax = norm(sub(an, h)), off = mad(sub(kn, h), ax, -dot(sub(kn, h), ax)), z = qrot(Q(F.S + 'UpLeg', f), [0, 0, 1]), zz = mad(z, ax, -dot(z, ax));
    const w = ss(0.1, 0.6, dot(off, norm(zz))); m.setKn(f, s, norm(add(mul(norm(off), w), mul(norm(zz), 1.001 - w))));      // (a knee read as bent the wrong way is a straight knee: it points where the thigh faces)
  }
  if (o.floor !== false) {
    const c = o.feet ? given(o.feet, n) : contacts(m, T, foot, k, o); m.on = c; m.meta.contactsBy = o.feet ? 'hand' : 'data';
    if (o.lock !== false) lockFeet(m, o);
    if (o.extend !== false) extend(m, T, o.knee ?? N.knee ?? [14, 14]);
  } else if (o.feet) m.on = given(o.feet, n);

  // ---- arms
  const src = {}; // what the actor's hands are near, in his own body, scaled
  for (let f = 0; f < n; f++) {
    const { P: W, Q: R } = fk(rig, m.getP(f), (b) => m.getQ(f, b), [], [], 0, 5), C = R[2], Cp = W[2], arm = [];
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, S = s ? 'Right' : 'Left', sh = P(S + 'Arm', f), el = P(S + 'ForeArm', f), wr = P(S + 'Hand', f), u = norm(sub(el, sh)), fo = norm(sub(wr, el));
      const cl = clavOf(qrot(qconj(C), u), sg, o.shrug ?? 1), CQ = qmul(C, cl), shP = add(add(Cp, qrot(C, rig.off[s ? 9 : 5])), qrot(CQ, rig.off[s ? 10 : 6]));
      const E = mad(shP, u, rig.upper), Wr = mad(E, fo, rig.fore), zr = qrot(Q(S + 'Arm', f), [0, 0, 1]);      // (zr: which way the recorded elbow folds)
      const hq = qmul(Q(S + 'FingerBase', f), s ? HAND_R : HAND_L);
      arm.push({ s, sg, cl, CQ, shP, E, W: Wr, W0: Wr, zr, hq, srcW: wr, srcE: el, srcPalm: add(wr, qrot(hq, [0, -1.2, 0.25])), H: hq });
    }
    // what each hand is close to on the actor
    const hd = add(P('Head', f), qrot(Q('Head', f), [0, 1.0, 0.25])), HC = add(W[4], qrot(R[4], rig.head.c)), touch = o.touch ?? 1;
    const palm = (a) => add(a.W, qrot(a.H, [0, -1.2, 0.25]));
    for (let it = 0; it < 2; it++) for (const a of arm) {
      const b = arm[1 - a.s], p = palm(a), ps = a.srcPalm; let S = 0, D = [0, 0, 0]; const pull = (tg, w) => { w *= touch; if (w < 0.004) return; S += w; D = mad(D, sub(tg, p), w); };
      const near = (d, r0, wd) => Math.exp(-((Math.max(0, d - r0) / wd) ** 2));
      { const v = sub(ps, b.srcPalm), d = len(v); pull(vlerp(p, add(palm(b), v), 0.5 + 0.5 * it), near(d, 0.8, 1.5)); }                       // the other hand
      { const v = sub(ps, b.srcE), d = len(v); pull(add(b.E, mul(norm(v), d + 0.35)), near(d, 0.8, 1.1) * 0.8); }                            // the other elbow (folded arms)
      { const v = sub(ps, hd), d = len(v); pull(add(HC, mul(norm(v), d + (rig.head.r - 1.25))), near(d, 1.7, 1.3)); }                      // the face
      if (o.floor !== false) { const h = ps[1] - y0; pull([ps[0], Math.max(0.42, h), ps[2]], near(h, 0.7, 0.9)); }                          // the floor
      for (let l = 0; l < 2; l++) {                                                                                                         // a thigh
        const LS = l ? 'Right' : 'Left', h = P(LS + 'UpLeg', f), kn = P(LS + 'Leg', f), ax = sub(kn, h), t = clamp(dot(sub(ps, h), ax) / dot(ax, ax), 0.25, 1), c = mad(h, ax, t), v = sub(ps, c), d = len(v);
        const oh = add(m.getP(f), qrot(R[0], rig.off[l ? 16 : 13])), ok = kneeOf(rig, oh, m.getFp(f, l), m.getKn(f, l)), oc = vlerp(oh, ok, t); pull(add(oc, mul(norm(v), d + (rig.thighR - 0.9))), near(d, 1.2, 0.8));
      }
      if (S > 0) a.W = add(a.W, mul(D, 1 / Math.max(1, S)));
      a.W = pushOut(rig, W, R, a.W, rig.foreR * 0.9); a.E = pushOut(rig, W, R, a.E, rig.armR * 0.75);
    }
    for (const a of arm) {
      if (o.floor !== false && a.W[1] < 3.2) { a.W[1] = Math.max(a.W[1], 0.6); a.hq = flatHand(a.W, a.hq); }
      const x = solveArm(rig, a.shP, a.CQ, a.W, a.E, a.zr, a.hq, a.sg), L = a.s ? 'R' : 'L';
      m.setQ(f, 'clav' + L, a.cl); m.setQ(f, 'sh' + L, x.sh); m.setQ(f, 'el' + L, x.el); m.setQ(f, 'hand' + L, x.hand);
    }
  }
  fixSigns(m);
  for (let f = 0; f < n; f++) { m.root[f * 3 + 2] = 0; }
  m.meta.src = `${id}:${(o.from ?? 0)}-${(o.to ?? take.dur).toFixed(1)}`;
  return m;
}
/** The hips ride as high as the leg that carries them is stretched on the actor: a knee that was straight is straight. (The height itself can only be nearly
 *  right on another body, and a twentieth of a unit already bends a straight knee by ten degrees.) bias: how bent each knee reads on this actor when it is not */
function extend(m, T, bias) {
  const n = m.n, A = m.rig.thigh, B = m.rig.shin, d = new Float64Array(n), w = new Float64Array(n);
  for (let s = 0; s < 2; s++) {
    const S = s ? 'Right' : 'Left';
    for (let f = 0; f < n; f++) {
      if (m.on[s][f] < 0.5) continue; const H = v3(T.P[S + 'UpLeg'], f), K = v3(T.P[S + 'Leg'], f), F = v3(T.P[S + 'Foot'], f), read = Math.acos(clamp(dot(norm(sub(K, H)), norm(sub(F, K))), -1, 1)) / RAD, phi = Math.max(4, read - bias[s] * (1 - ss(45, 110, read))) * RAD;
      const h = add(m.getP(f), qrot(m.getQ(f, 0), m.rig.off[s ? 16 : 13])), a = m.getFp(f, s), dh = Math.hypot(a[0] - h[0], a[2] - h[2]), D = Math.min(Math.sqrt(A * A + B * B + 2 * A * B * Math.cos(phi)), 0.9965 * (A + B)); if (dh >= D || h[1] < a[1]) continue;
      const g = (1 - ss(55, 85, read)) / (0.6 + dh); d[f] += clamp(Math.sqrt(D * D - dh * dh) - (h[1] - a[1]), 0, 0.8) * g; w[f] += g;      // (only up: a leg that is too short lifts its heel instead, see bakeLegs)
    }
  }
  // (in the air, and where he crouches, it runs from one hold to the next)
  let last = -1; for (let f = 0; f < n; f++) if (w[f] > 1e-3) { d[f] /= w[f]; const c = clamp(w[f] * 2); d[f] *= c; if (last >= 0 && f - last > 1) for (let j = last + 1; j < f; j++) d[j] = lerp(d[last], d[f], (j - last) / (f - last)); if (last < 0) d.fill(d[f], 0, f); last = f; } if (last >= 0) d.fill(d[last], last + 1); else return;
  const g = gauss(d, 0.055 * FPS); for (let f = 0; f < n; f++) m.p[f * 3 + 1] += g[f]; m.meta.extend = [+Math.min(...g).toFixed(2), +Math.max(...g).toFixed(2)];
}
/** our hand hangs with the fingers down and the palm forward; in the T-pose the palm looks down and the thumb forward */
const HAND_L = qbasis([0, 0, 1], [-1, 0, 0], [0, -1, 0]), HAND_R = qbasis([0, 0, -1], [1, 0, 0], [0, -1, 0]);

export function kneeOf(rig, h, a, dir) {
  const v = sub(a, h), d = clamp(len(v), 0.5, rig.thigh + rig.shin - 0.01), ax = norm(v), c = clamp((rig.thigh ** 2 + d * d - rig.shin ** 2) / (2 * rig.thigh * d), -1, 1), z = norm(mad(dir, ax, -dot(dir, ax)));
  return add(h, add(mul(ax, rig.thigh * c), mul(z, rig.thigh * Math.sqrt(1 - c * c))));
}
function given(feet, n) { return ['L', 'R'].map((S) => { const a = new Float64Array(n); for (const [x, y] of feet[S] || []) for (let f = Math.max(0, Math.round(x * FPS)); f <= Math.min(n - 1, Math.round(y * FPS)); f++) a[f] = 1; return a; }); }
export function gauss(a, sig) {
  const n = a.length, r = new Float64Array(n), R = Math.ceil(sig * 3);
  // (ends are mirrored through the end point, so a trend runs on instead of flattening)
  const at = (i) => (i < 0 ? 2 * a[0] - a[Math.min(n - 1, -i)] : i >= n ? 2 * a[n - 1] - a[Math.max(0, 2 * n - 2 - i)] : a[i]);
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -R; j <= R; j++) { const e = Math.exp(-0.5 * (j / sig) ** 2); s += at(i + j) * e; w += e; } r[i] = s / w; }
  return r;
}
/** neighbouring frames on the same side of the quaternion sphere */
export function fixSigns(m) {
  const fix = (a, stride, o) => { for (let f = 1; f < m.n; f++) { const i = f * stride + o, p = i - stride; if (a[i] * a[p] + a[i + 1] * a[p + 1] + a[i + 2] * a[p + 2] + a[i + 3] * a[p + 3] < 0) { a[i] = -a[i]; a[i + 1] = -a[i + 1]; a[i + 2] = -a[i + 2]; a[i + 3] = -a[i + 3]; } } };
  const S = m.q.length / m.n; for (let b = 0; b < S / 4; b++) fix(m.q, S, b * 4); fix(m.fq, 8, 0); fix(m.fq, 8, 4);
}
