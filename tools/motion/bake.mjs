// The last step of a clip: takes the person's own path (root) out, solves the legs, and hands over plain local turns for all 19 bones.
import { NB, BI, fk } from './rig.mjs';
import { solveLeg, softReach } from './ik.mjs';
import { gauss, fixSigns } from './retarget.mjs';
import { FPS, Motion } from './motion.mjs';
import { lockFeet } from './feet.mjs';
import { add, sub, len, clamp, qmul, qconj, qrot, qx, qy, qyaw, lerp, angleDiff, smoother, ss } from './mathq.mjs';

/** Re-expresses the motion in the frame of a moving root: root = [[x, z, yaw] per frame] */
export function takeRoot(m, root) {
  for (let f = 0; f < m.n; f++) {
    const [x, z, y] = root[f], Y = qconj(qy(y)), rel = (v) => qrot(Y, [v[0] - x, v[1], v[2] - z]);
    m.setP(f, rel(m.getP(f))); m.setQ(f, 0, qmul(Y, m.getQ(f, 0)));
    for (let s = 0; s < 2; s++) { m.setFp(f, s, rel(m.getFp(f, s))); m.setFq(f, s, qmul(Y, m.getFq(f, s))); m.setKn(f, s, qrot(Y, m.getKn(f, s))); }
    m.root.set([x, z, y], f * 3);
  }
  return m;
}
const unwrap = (a) => { for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + angleDiff(a[i - 1], a[i]); return a; };
/** heading of the whole person: pelvis and chest together (a pelvis alone swings with every step) */
export function headings(m) { const r = []; for (let f = 0; f < m.n; f++) { const { Q } = m.fk(f), a = qyaw(Q[0]), b = qyaw(Q[2]); r.push(a + angleDiff(a, b) * 0.4); } return unwrap(r); }

/** puts the start of the motion at the origin, facing +Z (turned by o.yaw degrees more). o.heading: which way he faces now, for somebody bent so low that it cannot be measured */
export function toOrigin(m, o = {}) {
  const f0 = o.at !== undefined ? m.frame(o.at) : 0, h = o.heading !== undefined ? new Array(m.n).fill(o.heading * Math.PI / 180) : headings(m), n = Math.min(m.n, f0 + Math.max(1, Math.round((o.avg ?? 0.1) * FPS))); let x = 0, z = 0, y = 0;
  for (let f = f0; f < n; f++) { const p = m.getP(f); x += p[0]; z += p[2]; y += h[f]; } x /= n - f0; z /= n - f0; y /= n - f0;
  const a = -y + (o.yaw || 0) * Math.PI / 180, r = qrot(qy(a), [x, 0, z]); return m.place(-r[0], -r[2], a);
}
/**
 * mode 'still'  the root does not move                                   'travel' a steady walk along +Z: straight line, constant speed
 *      'path'   follows the hips (smoothed over o.smooth seconds)       'keys'   o.keys [[t, x, z, yawDegrees], ...]
 */
export function rootTrack(m, mode, o = {}) {
  const n = m.n, r = [];
  if (mode === 'travel') { const v = m.meta.travel; for (let f = 0; f < n; f++) r.push([0, v * f / FPS, 0]); }
  else if (mode === 'path') {
    const h = gauss(headings(m), (o.turn ?? 0.22) * FPS), X = [], Z = []; for (let f = 0; f < n; f++) { const p = m.getP(f); X.push(p[0]); Z.push(p[2]); } const sx = gauss(X, (o.smooth ?? 0.18) * FPS), sz = gauss(Z, (o.smooth ?? 0.18) * FPS);
    for (let f = 0; f < n; f++) r.push([sx[f], sz[f], o.turning === false ? 0 : h[f]]);
    // starts exactly at the origin (what the caller sees as "here"), the small difference runs out in the first third
    const d = r[0].slice(); for (let f = 0; f < n; f++) { const w = 1 - smoother(f / Math.max(1, n * 0.33)); r[f][0] -= d[0] * w; r[f][1] -= d[1] * w; r[f][2] -= d[2] * w; }
    // home: and ends there too, facing the same way (one of a chain of takes that are played round one place)
    if (o.home) { const e = r[n - 1].slice(); e[2] = angleDiff(0, e[2]); for (let f = 0; f < n; f++) { const w = smoother((f - n * 0.6) / (n * 0.4)); r[f][0] -= e[0] * w; r[f][1] -= e[1] * w; r[f][2] -= e[2] * w; } }
  } else if (mode === 'keys') { const K = o.keys; for (let f = 0; f < n; f++) { const t = f / FPS; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1] || a, u = b === a ? 0 : smoother((t - a[0]) / (b[0] - a[0])); r.push([lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u) * Math.PI / 180]); } }
  else for (let f = 0; f < n; f++) r.push([0, 0, 0]);
  return r;
}

/**
 * The feet of a finished clip once more, in the world its root moves through: every edit, blend and seam behind it. A loop is laid out three times
 * in a row, so a foot that stands across the seam stands still there too.
 */
export function replant(m, o = {}) {
  const loop = !!m.meta.loop, D = m.n - 1, n = loop ? 3 * D + 1 : m.n, W = new Motion(n, m.rig, m.fps), A = m.getRoot(0), B = m.getRoot(D), L = [B[0] - A[0], B[1] - A[1]];
  const at = (f) => { if (!loop) return [f, m.getRoot(f)]; const k = Math.min(2, Math.floor(f / D)), i = f - k * D, r = m.getRoot(i); return [i, [r[0] + L[0] * (k - 1), r[1] + L[1] * (k - 1), r[2]]]; };
  for (let f = 0; f < n; f++) { const [i, [x, z, y]] = at(f), Y = qy(y); for (let s = 0; s < 2; s++) { const p = qrot(Y, m.getFp(i, s)); W.setFp(f, s, [p[0] + x, p[1], p[2] + z]); W.setFq(f, s, qmul(Y, m.getFq(i, s))); W.on[s][f] = m.on[s][i] > 0.5 ? 1 : 0; } }
  lockFeet(W, { drag: false, ...o }); const f0 = loop ? D : 0;
  for (let i = 0; i <= D; i++) { const [x, z, y] = m.getRoot(i), Y = qconj(qy(y)); for (let s = 0; s < 2; s++) { const p = W.getFp(f0 + i, s); m.setFp(i, s, qrot(Y, [p[0] - x, p[1], p[2] - z])); m.setFq(i, s, qmul(Y, W.getFq(f0 + i, s))); m.on[s][i] = W.on[s][f0 + i]; } }
  if (W.meta.warn) m.meta.warn = [...new Set([...(m.meta.warn || []), ...W.meta.warn.map((x) => 'seam: ' + x)])]; return m;
}

/** a body on the floor lies on it: as thick as it is (the hips are lifted, hands that lean on the floor stay where they are) */
export function groundBody(m, o = {}) {
  const rig = m.rig, n = m.n, up = new Float64Array(n), keep = o.keep; let any = false;
  for (let f = 0; f < n; f++) {
    const { P, Q } = m.fk(f); let d = 0; for (const [b, y, w, fr, bk] of rig.body) { const i = BI[b], c = add(P[i], qrot(Q[i], [0, y, 0])), g = qrot(qconj(Q[i]), [0, -1, 0]); d = Math.max(d, Math.hypot(w * 0.92 * g[0], (g[2] > 0 ? fr : bk) * 0.92 * g[2]) - c[1]); }
    const h = add(P[4], qrot(Q[4], rig.head.c)); d = Math.max(d, rig.head.r * 0.9 - h[1]); up[f] = Math.max(0, d); if (d > 0.02) any = true;
  }
  if (!any) return m; const g = gauss(up, 0.05 * FPS), W = []; if (keep) for (let f = 0; f < n; f++) { const X = m.fk(f); W.push([0, 1].map((s) => [X.P[s ? 12 : 8], X.Q[s ? 12 : 8]])); }
  for (let f = 0; f < n; f++) { m.p[f * 3 + 1] += Math.max(g[f], up[f] * 0.8); if (keep) for (let s = 0; s < 2; s++) { const [w, q] = W[f][s], k = 1 - ss(2, 4.5, w[1]); if (k > 0) { const X = m.fk(f), p = X.P[s ? 12 : 8]; keep(m, f, s, X, [p[0] + (w[0] - p[0]) * k, p[1] + (w[1] - p[1]) * k, p[2] + (w[2] - p[2]) * k], q); } } }
  m.meta.lying = +Math.max(...g).toFixed(1); return m;
}

/** who lies or kneels has his knees on the floor, not in it: a foot that is free gives way (further from the hip, then up), smoothly over time */
function kneesUp(m, hipAt, y = 1.02) {
  const rig = m.rig, n = m.n, L = (rig.thigh + rig.shin) * 0.995; y *= rig.big ?? 1;
  for (let s = 0; s < 2; s++) {
    const D = [new Float64Array(n), new Float64Array(n), new Float64Array(n)]; let any = false;
    for (let f = 0; f < n; f++) {
      const h = hipAt(f, s), H = m.getQ(f, 0), a0 = m.getFp(f, s); let a = a0, i = 0; if (m.on[s][f] > 0.5) continue;
      for (; i < 24; i++) { const x = solveLeg(rig, h, H, a, m.getKn(f, s), m.getFq(f, s)); if (x.k[1] >= y) break; const v = [a[0] - h[0], 0, a[2] - h[2]], l = Math.hypot(v[0], v[2]) || 1; a = len(sub(a, h)) < L ? [a[0] + v[0] / l * 0.12, a[1] + 0.04, a[2] + v[2] / l * 0.12] : [a[0], a[1] + 0.14, a[2]]; }
      if (i) { any = true; for (let c = 0; c < 3; c++) D[c][f] = a[c] - a0[c]; }
    }
    if (!any) continue; const g = D.map((d) => gauss(d, 0.04 * FPS)); for (let f = 0; f < n; f++) { const a = m.getFp(f, s), k = 1 - m.on[s][f]; m.setFp(f, s, [a[0] + g[0][f] * k, a[1] + g[1][f] * k, a[2] + g[2][f] * k]); }
  }
}

/**
 * Legs. A standing foot that is out of reach: first its heel comes up (over the ball of the foot, as when anybody pushes off), and only what is still
 * missing lets the hips down. (98.8 % of a leg's length sounds straight but is a knee bent by 18 degrees: people who are let down that far creep.)
 */
export function bakeLegs(m, o = {}) {
  const rig = m.rig, n = m.n, L = (rig.thigh + rig.shin) * (o.reach ?? 0.9965), drop = new Float64Array(n), R = Math.round(0.08 * FPS), loop = !!m.meta.loop, D = n - 1, wrap = (j) => (loop ? ((j % D) + D) % D : clamp(j, 0, n - 1));
  const calm = (a, sig) => { const wide = a.map((_, f) => { let v = 0; for (let j = f - R; j <= f + R; j++) v = Math.max(v, a[wrap(j)]); return v; }), r = new Float64Array(n), G = Math.ceil(sig * 3); for (let f = 0; f < n; f++) { let s = 0, w = 0; for (let j = -G; j <= G; j++) { const e = Math.exp(-0.5 * (j / sig) ** 2); s += wide[wrap(f + j)] * e; w += e; } r[f] = s / w; } return r; };
  const hipAt = (f, s) => add(m.getP(f), qrot(m.getQ(f, 0), rig.off[s ? 16 : 13]));
  if (o.heel !== false) for (let s = 0; s < 2; s++) {
    const up = new Float64Array(n), raise = (f, d) => { const q = m.getFq(f, s), y = 2 * Math.atan2(q[1], q[3]), E = qmul(qmul(qy(y), qx(d)), qconj(qy(y))), b = add(m.getFp(f, s), qrot(q, rig.sole.ball)); return [add(b, qrot(E, sub(m.getFp(f, s), b))), qmul(E, q)]; };
    for (let f = 0; f < n; f++) { if (m.on[s][f] < 0.5) continue; const h = hipAt(f, s); if (len(sub(m.getFp(f, s), h)) <= L || Math.asin(clamp(-qrot(m.getFq(f, s), [0, 0, 1])[1], -1, 1)) < -0.05) continue; let d = 0; while (d < 0.75 && len(sub(raise(f, d)[0], h)) > L) d += 0.02; up[f] = d; }
    const g = calm(up, 0.045 * FPS); for (let f = 0; f < n; f++) { if (g[f] < 1e-3) continue; const k = m.on[s][f] > 0.5 ? 1 : 0.999, [p, q] = raise(f, g[f] * k); m.setFp(f, s, p); m.setFq(f, s, q); }
  }
  for (let f = 0; f < n; f++) for (let s = 0; s < 2; s++) { const w = m.on[s][f]; if (w < 0.3) continue; const h = hipAt(f, s), a = m.getFp(f, s), dh = Math.hypot(a[0] - h[0], a[2] - h[2]), dy = h[1] - a[1]; if (dy < 0) continue; const max = dh < L ? Math.sqrt(L * L - dh * dh) : 0; drop[f] = Math.max(drop[f], Math.min(3, (dy - max)) * ss(0.3, 0.8, w)); }
  const g = calm(drop, 0.05 * FPS); let worst = 0, short = 0; for (let f = 0; f < n; f++) { m.p[f * 3 + 1] -= Math.max(0, g[f]); worst = Math.max(worst, g[f]); } m.meta.drop = +worst.toFixed(2);
  if (o.low) kneesUp(m, hipAt);
  for (let f = 0; f < n; f++) { const H = m.getQ(f, 0); for (let s = 0; s < 2; s++) { const x = solveLeg(rig, hipAt(f, s), H, m.getFp(f, s), m.getKn(f, s), m.getFq(f, s)), S = s ? 'R' : 'L'; m.setQ(f, 'hip' + S, x.hip); m.setQ(f, 'knee' + S, x.knee); m.setQ(f, 'ankle' + S, x.ankle); if (m.on[s][f] > 0.5) short = Math.max(short, x.short); } }
  m.meta.short = +short.toFixed(2); fixSigns(m); return m;
}
