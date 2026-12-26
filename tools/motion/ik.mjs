// Two-bone limbs, collar bones, and keeping arms out of the trunk (plain maths on arrays; the runtime has its own allocation-free copy).
import { BI } from './rig.mjs';
import { add, sub, mul, mad, dot, cross, len, norm, clamp, ss, lerp, vlerp, qmul, qconj, qrot, qx, qy, qz, qbasis, qtwist, qslerp, qlog, qexp, qfromto } from './mathq.mjs';

/** the collar bone lifts and swings with the arm (d: the upper arm's direction in the chest's frame) - as Human.finishArm does it */
export function clavOf(d, sg, k = 1) { const lift = clamp((d[1] + 0.35) / 1.35), fwd = clamp(d[2], -1, 1); return qmul(qy(sg * fwd * -0.28 * k), qz(sg * lift * 0.5 * k)); }

/** the last few percent of a limb's length come on softly: it never snaps straight */
export function softReach(d, L, zone = 0.05) { const m = L * 0.9988, d0 = L * (1 - zone); return d <= d0 ? d : m - (m - d0) * Math.exp(-(d - d0) / (m - d0)); }

/** arm to a wrist position. E: roughly where the elbow is; zr: the way the recorded elbow folds (for a straight arm); hq: the hand's turn in the world */
export function solveArm(rig, sh, CQ, W, E, zr, hq, sg) {
  const A = rig.upper, B = rig.fore, t = sub(W, sh), d0 = len(t), tn = norm(t), d = clamp(softReach(d0, A + B, 0.03), Math.abs(A - B) + 0.4, A + B);
  const po = mad(sub(E, sh), tn, -dot(sub(E, sh), tn)), l = len(po), pz = mad(mul(zr, -1), tn, dot(zr, tn)), w = ss(0.12, 0.8, l);
  const pole = norm(add(mul(norm(po), w), mul(norm(pz), 1.0001 - w)));
  const ca = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1), sa = Math.sqrt(1 - ca * ca), u = norm(add(mul(tn, ca), mul(pole, sa)));
  const e = mad(sh, u, A), f = norm(sub(mad(sh, tn, d), e)); let z = mad(f, u, -dot(f, u)); const lz = len(z), zb = mad(mul(pole, -1), u, dot(pole, u));
  z = norm(add(mul(norm(z), ss(0.03, 0.12, lz)), mul(norm(zb), 1.0001 - ss(0.03, 0.12, lz))));
  const Y = mul(u, -1), S = qbasis(cross(Y, z), Y, z), phi = Math.acos(clamp(dot(u, f), -1, 1)), F0 = qmul(S, qx(-phi));
  return { sh: qmul(qconj(CQ), S), ...forearm(F0, phi, hq, sg, 0.62, rig.ext), e, w: mad(sh, tn, d) };
}
/** shares the hand's turn between forearm (pronation) and wrist, inside what a wrist can do */
export function forearm(F0, phi, hq, sg, share = 0.62, ext = 1.25) {
  const rel = qmul(qconj(F0), hq), mid = -sg * 1.35; let tw = qtwist(rel, [0, 1, 0]); while (tw < mid - Math.PI) tw += 2 * Math.PI; while (tw > mid + Math.PI) tw -= 2 * Math.PI;
  const tl = clamp(tw, mid - 1.75, mid + 1.75);                                      // (-177 .. +23 degrees for a left arm)
  const sw = qlog(qmul(rel, qy(-tw)));                                               // the bend of the wrist, in the forearm's frame
  sw[0] = clampSoft(sw[0], -1.15, ext); sw[2] = clampSoft(sw[2], -0.6, 0.6); sw[1] = 0;
  const t1 = tl * share, H = qmul(qexp(sw), qy(tl));
  return { el: qmul(qx(-phi), qy(t1)), hand: qmul(qy(-t1), H) };
}
export const clampSoft = (x, a, b) => { const k = 0.25; if (x > b - k) return b - k * Math.exp(-(x - b + k) / k); if (x < a + k) return a + k * Math.exp((x - a - k) / k); return x; };

/** a hand that comes to the floor lies down on it: the fingers do not go into it, the wrist bends back. W: the wrist, q: the hand's turn in the world; returns the turn */
export function flatHand(W, q, len = 2.5, h = 0.3) {
  const d = qrot(q, [0, -1, 0]), lim = clamp((h - W[1]) / len, -1, 0.35); if (d[1] >= lim) return q; const z = qrot(q, [0, 0, -1]), up = ss(-0.6, -1, d[1]); let x = d[0] + z[0] * up, y = d[2] + z[2] * up; const l = Math.hypot(x, y) || 1, k = Math.sqrt(1 - lim * lim) / l;
  return qmul(qfromto(d, [x * k, lim, y * k]), q);
}

/** keep a point (a wrist, an elbow: radius r) out of the trunk. P, R: hips, spine, chest in the world. Soft: it starts to give way a little before it touches */
export function pushOut(rig, P, R, X, r, grow = 0) {
  const n = rig.body.length, C = rig.body.map(([b, y]) => add(P[BI[b]], qrot(R[BI[b]], [0, y, 0]))); let i = 0, t = 0;
  for (i = 0; i < n - 1; i++) { const ax = sub(C[i + 1], C[i]); t = dot(sub(X, C[i]), ax) / dot(ax, ax); if (t < 1) break; } if (i > n - 2) i = n - 2;
  const ax = sub(C[i + 1], C[i]), al = len(ax), over = t < 0 ? -t * al : t > 1 ? (t - 1) * al : 0, fade = t < 0 ? 1 - ss(0.35, 0.6, over / rig.thigh) : t > 1 ? 1 - ss(0.04, 0.3, over / rig.thigh) : 1;
  if (fade <= 0) return X;
  const u = clamp(t), a = rig.body[i], b = rig.body[i + 1], c = add(vlerp(C[i], C[i + 1], u), mul(norm(ax), t < 0 ? -over : t > 1 ? over : 0)), q = qslerp(R[BI[a[0]]], R[BI[b[0]]], u), v = qrot(qconj(q), sub(X, c));
  const w = lerp(a[2], b[2], u) + r + grow, dp = (v[2] > 0 ? lerp(a[3], b[3], u) : lerp(a[4], b[4], u)) + r + grow, rho = Math.hypot(v[0] / w, v[2] / dp), r0 = 1.2;
  if (rho >= r0 || rho < 1e-3) return X; const g = 1 + (r0 - 1) * Math.exp((rho - r0) / (r0 - 1)), s = lerp(1, g / rho, fade);
  return add(c, qrot(q, [v[0] * s, v[1], v[2] * s]));
}

/** leg: hip joint h, the hips' turn HQ, ankle a, knee direction dir, foot turn fq -> local turns. Knees only fold backwards. */
export function solveLeg(rig, h, HQ, a, dir, fq) {
  const A = rig.thigh, B = rig.shin, t = sub(a, h), d = clamp(softReach(len(t), A + B, 0.008), 0.35 * (A + B), A + B), tn = norm(t); let po = mad(dir, tn, -dot(dir, tn)); if (len(po) < 1e-4) po = [0, 0, 1]; po = norm(po);
  const ca = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1), u = norm(add(mul(tn, ca), mul(po, Math.sqrt(1 - ca * ca)))), k = mad(h, u, A), an = mad(h, tn, d), f = norm(sub(an, k));
  let z = mad(mul(f, -1), u, dot(f, u)); const lz = len(z), zb = mad(po, u, -dot(po, u)); z = norm(add(mul(norm(z), ss(0.03, 0.12, lz)), mul(norm(zb), 1.0001 - ss(0.03, 0.12, lz))));
  const Y = mul(u, -1), S = qbasis(cross(Y, z), Y, z), phi = Math.acos(clamp(dot(u, f), -1, 1)), K = qmul(S, qx(phi));
  return { hip: qmul(qconj(HQ), S), knee: qx(phi), ankle: qmul(qconj(K), fq), k, a: an, short: len(t) - d };
}
