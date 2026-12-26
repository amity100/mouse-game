// Movement made by hand, the way an animator does it: poses and breakdowns on separate tracks (hips, back, face, hands, legs), each with its own timing, and then what
// hangs loosely on the body (a heavy head, forearms, hands) follows on springs instead of on keys. For people nobody has recorded: a baby.
//   keyed('baby', seconds, {
//     hips:   [[t, x, y, z], ...]              the hips bone                      pelvis: [[t, pitch, yaw, roll], ...]   its turn, degrees (pitch + = forward)
//     back:   [[t, pitch, yaw, roll], ...]     the bend from pelvis to chest (or chest: its turn, like the pelvis)      face:   [[t, pitch, yaw, tilt], ...]   where the face looks (in the person's frame)
//     handL / handR: [[t, x, y, z], ...]       the palm                            turnL / turnR: [[t, inn, tip, roll], ...]  fingers turned in, fingers up, thumb up (0 = palm down)
//     elbL / elbR:   [[t, out, up, back], ...] where the elbow points              footL / footR: [[t, x, y, z, pitch, yaw], ...]  the ankle; pitch: heel up; yaw: outwards
//     poleL / poleR: [[t, x, y, z], ...]       where the knee points
//   }, { loop, fours: true (on all fours: pelvis and chest roll about the way they point), loose: { head: [hertz, damping], hands: [hertz, damping] } })
// Every track may be a function of the second instead of keys. Keys ease in and out; a key with a 'hit' as its last value is arrived at with full speed (a slap, a plump).
import { Motion, FPS, monotone } from './motion.mjs';
import { RIGS } from './rig.mjs';
import { handQ, armTo } from './edit.mjs';
import { fixSigns } from './retarget.mjs';
import { add, sub, mul, clamp, qmul, qconj, qrot, qslerp, qlog, qexp, qx, qy, qz, qfromEuler, norm, smooth } from './mathq.mjs';

const RAD = Math.PI / 180;
/** keys -> function of the second. A row ending in 'hit' keeps its speed until it arrives, and starts gently from there. loop: seconds after which it repeats */
export function track(keys, loop = 0) {
  if (typeof keys === 'function') return keys; let K = keys.map((r) => { const h = r[r.length - 1] === 'hit'; return { t: r[0], v: h ? r.slice(1, -1) : r.slice(1), h }; }).sort((a, b) => a.t - b.t);
  if (loop) { const s = K.filter((k) => k.t < loop - 1e-6); K = [-2, -1, 0, 1, 2].flatMap((i) => s.map((k) => ({ ...k, t: k.t + i * loop }))); }
  if (K.length === 1) return () => K[0].v; const n = K.length, w = K[0].v.length, T = K.map((k) => k.t), M = [];
  for (let c = 0; c < w; c++) { const y = K.map((k) => k.v[c]), d = []; for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (T[i + 1] - T[i])); M.push(K.map((k, i) => { const a = d[i - 1], b = d[i]; if (k.h) return { in: (a ?? 0) * 1.7, out: 0 }; const m = a === undefined || b === undefined || a * b <= 0 ? 0 : (2 * a * b) / (a + b); return { in: m, out: m }; })); }
  return (t) => {
    if (t <= T[0]) return K[0].v.slice(); if (t >= T[n - 1]) return K[n - 1].v.slice(); let i = 0, hi = n - 1; while (hi - i > 1) { const m = (i + hi) >> 1; if (T[m] <= t) i = m; else hi = m; }
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u; return K[i].v.map((y0, c) => (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * M[c][i].out + (-2 * u3 + 3 * u2) * K[i + 1].v[c] + (u3 - u2) * h * M[c][i + 1].in);
  };
}
/** a row of numbers per frame followed by a weight on a spring (f: hertz, z: damping, 1 = no overshoot); loops are run in first */
export function follow(rows, f, z, loop = false) {
  const n = rows.length, w = rows[0].length, W = 2 * Math.PI * f, h = 1 / FPS / 4, x = rows[0].slice(), v = new Array(w).fill(0), out = rows.map((r) => r.slice()), D = n - 1;
  for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < (loop ? D : n); i++) { if (pass) out[i] = x.slice(); const a = rows[i], b = rows[loop ? (i + 1) % D : Math.min(n - 1, i + 1)]; for (let k = 0; k < 4; k++) for (let c = 0; c < w; c++) { const g = a[c] + (b[c] - a[c]) * (k / 4); v[c] += (W * W * (g - x[c]) - 2 * z * W * v[c]) * h; x[c] += v[c] * h; } }
  if (loop) out[D] = out[0].slice(); return out;
}
/** the same for turns */
export function followQ(Q, f, z, loop = false) {
  const n = Q.length, W = 2 * Math.PI * f, h = 1 / FPS / 4, D = n - 1, out = Q.slice(); let q = Q[0], v = [0, 0, 0];
  for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < (loop ? D : n); i++) { if (pass) out[i] = q; const a = Q[i], b = Q[loop ? (i + 1) % D : Math.min(n - 1, i + 1)]; for (let k = 0; k < 4; k++) { const g = qslerp(a, b, k / 4), e = qlog(qmul(g, qconj(q))); v = v.map((x, c) => x + (W * W * e[c] - 2 * z * W * x) * h); q = qmul(qexp(mul(v, h)), q); } }
  if (loop) out[D] = out[0]; return out;
}
/** [pitch, yaw, roll] of a trunk that lies along the floor: rolling is about the way it points */
export const flat = (r) => qmul(qmul(qy((r[1] || 0) * RAD), qz((r[2] || 0) * RAD)), qx((r[0] || 0) * RAD));
export const euler = (r) => qfromEuler((r[0] || 0) * RAD, (r[1] || 0) * RAD, (r[2] || 0) * RAD);
/** a hand's turn from [inn, tip, roll] degrees (see above) */
export function handTurn(s, r) { const g = s ? -1 : 1, a = r[0] * RAD, b = r[1] * RAD, c = r[2] * RAD, f = [-g * Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], down = Math.abs(f[1]) > 0.98 ? [0, 0, Math.sign(f[1])] : [0, -1, 0], d = norm(sub(down, mul(f, down[0] * f[0] + down[1] * f[1] + down[2] * f[2]))), side = norm([f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]]), inw = side[0] * -g > 0 || Math.abs(side[0]) < 1e-6 ? side : mul(side, -1); return handQ(f, add(mul(d, Math.cos(c)), mul(inw, Math.sin(c)))); }

export function keyed(rigName, dur, K, o = {}) {
  const rig = RIGS[rigName], n = Math.round(dur * FPS) + 1, m = new Motion(n, rigName), L = o.loop ? dur : 0, T = {}, get = (k, d) => (T[k] ??= track(K[k] ?? d, L)), D = n - 1, at = (f) => (L && f === D ? 0 : f / FPS), all = (k, d) => { const g = get(k, d); return Array.from({ length: n }, (_, f) => g(at(f))); };
  const hips = all('hips', [[0, 0, rig.off[0][1], 0]]), pel = all('pelvis', [[0, 0, 0, 0]]), back = all('back', [[0, 0, 0, 0]]), chest = K.chest ? all('chest') : null, tq = o.fours ? flat : euler, F = all('face', [[0, 0, 0, 0]]).map(euler), LS = o.loose || {}, face = LS.head ? followQ(F, LS.head[0], LS.head[1], !!L) : F, split = o.split ?? 0.45;
  for (let f = 0; f < n; f++) {
    m.setP(f, hips[f]); const h = tq(pel[f]); m.setQ(f, 'hips', h);
    if (chest) { const r = qmul(qconj(h), tq(chest[f])), a = qslerp([0, 0, 0, 1], r, split); m.setQ(f, 'spine', a); m.setQ(f, 'chest', qmul(qconj(a), r)); } else { const b = back[f]; m.setQ(f, 'spine', euler(b.map((x) => x * split))); m.setQ(f, 'chest', euler(b.map((x) => x * (1 - split)))); }
    const C = m.fk(f).Q[2], r = qmul(qconj(C), face[f]), nk = qslerp([0, 0, 0, 1], r, o.neck ?? 0.42); m.setQ(f, 'neck', nk); m.setQ(f, 'head', qmul(qconj(nk), r));
  }
  for (let s = 0; s < 2; s++) {
    const S = s ? 'R' : 'L', g = s ? -1 : 1, P0 = K['hand' + S]; let P = P0 ? all('hand' + S) : null, U = P ? all('turn' + S, [[0, 0, 0, 0]]).map((r) => handTurn(s, r)) : null; const E = all('elb' + S, [[0, 0.6, -0.6, 0.4]]);
    if (P && LS.hands) { const free = K['free' + S] ? all('free' + S) : null, a = follow(P, LS.hands[0], LS.hands[1], !!L), b = followQ(U, LS.hands[0] * 0.8, LS.hands[1] * 0.75, !!L); P = P.map((p, f) => { const k = free ? clamp(free[f][0]) : 1; return p.map((x, c) => x + (a[f][c] - x) * k); }); U = U.map((q, f) => qslerp(q, b[f], free ? clamp(free[f][0]) : 1)); }
    // the elbow goes over to where it is meant to point no faster than an arm can turn, and where the arm itself points that way it stays as it is
    const b = s ? 10 : 6, len = -rig.off[b + 1][1] - rig.off[b + 2][1]; let e = null;
    for (let i = L && P ? -D : 0; i < n; i++) {
      const f = i < 0 ? i + D : i;
      if (P) {
        const X = m.fk(f), A = X.P[b], w = within(A, sub(P[f], qrot(U[f], rig.palm)), len), d = norm(sub(w, A)), h = norm([g * E[f][0], E[f][1] || 0, -(E[f][2] || 0)]), k = h[0] * d[0] + h[1] * d[1] + h[2] * d[2], to = sub(h, mul(d, k)), r = Math.hypot(...to);
        if (e) { e = sub(e, mul(d, e[0] * d[0] + e[1] * d[1] + e[2] * d[2])); e = norm(add(mul(norm(e), Math.exp(-30 * r * r / FPS)), mul(to, (1 - Math.exp(-30 * r * r / FPS)) / Math.max(r, 1e-3)))); } else e = norm(to);
        if (i >= 0) { X.P[b + 1] = A; armTo(m, f, s, X, w, U[f], e, true); }
      }
      if (i < 0) continue;
      const a = get('foot' + S, [[0, g * rig.off[13][0], rig.ankle, 0, 0, 0]])(at(f)), k = get('pole' + S, [[0, g * 0.15, 0, 1]])(at(f)); m.setFp(f, s, a.slice(0, 3)); m.setFq(f, s, qmul(qy(g * (a[4] || 0) * RAD), qexp([(a[3] || 0) * RAD, 0, 0]))); m.setKn(f, s, norm(k));
    }
  }
  m.meta.src = 'by hand'; if (L) m.meta.loop = true; Object.assign(m.marks, o.marks || {}); fixSigns(m); return m;
}
/** a wrist never quite at the end of a straight arm (there an elbow does not know where to point) */
const within = (S, W, l) => { const d = sub(W, S), r = Math.hypot(...d), a = 0.93 * l, b = 0.985 * l; return r <= a ? W : add(S, mul(d, (a + (b - a) * (1 - Math.exp(-(r - a) / (b - a)))) / r)); };
/** a weight that goes on and off smoothly round [a, b] */
export const during = (a, b, on = 0.1, off = on) => (t) => smooth((t - a + on) / on) * (1 - smooth((t - b) / off));
