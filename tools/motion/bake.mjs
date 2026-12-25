// The last step of a clip: takes the person's own path (root) out, solves the legs, and hands over plain local turns for all 19 bones.
import { NB, BI, fk } from './rig.mjs';
import { solveLeg, softReach } from './ik.mjs';
import { gauss, fixSigns } from './retarget.mjs';
import { FPS } from './motion.mjs';
import { add, sub, len, qmul, qconj, qrot, qy, qyaw, lerp, angleDiff, smoother, ss } from './mathq.mjs';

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

/** puts the start of the motion at the origin, facing +Z (turned by o.yaw degrees more) */
export function toOrigin(m, o = {}) {
  const f0 = o.at !== undefined ? m.frame(o.at) : 0, h = headings(m), n = Math.min(m.n, f0 + Math.max(1, Math.round((o.avg ?? 0.1) * FPS))); let x = 0, z = 0, y = 0;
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
  } else if (mode === 'keys') { const K = o.keys; for (let f = 0; f < n; f++) { const t = f / FPS; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1] || a, u = b === a ? 0 : smoother((t - a[0]) / (b[0] - a[0])); r.push([lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u) * Math.PI / 180]); } }
  else for (let f = 0; f < n; f++) r.push([0, 0, 0]);
  return r;
}

/** legs, and the hips let down where a standing foot would be out of reach */
export function bakeLegs(m, o = {}) {
  const rig = m.rig, n = m.n, L = (rig.thigh + rig.shin) * (o.reach ?? 0.988), drop = new Float64Array(n);
  for (let f = 0; f < n; f++) { const H = m.getQ(f, 0), p = m.getP(f); for (let s = 0; s < 2; s++) { const w = m.on[s][f]; if (w < 0.3) continue; const h = add(p, qrot(H, rig.off[s ? 16 : 13])), a = m.getFp(f, s), dh = Math.hypot(a[0] - h[0], a[2] - h[2]), dy = h[1] - a[1]; if (dy < 0) continue; const max = dh < L ? Math.sqrt(L * L - dh * dh) : 0; drop[f] = Math.max(drop[f], Math.min(3, (dy - max)) * ss(0.3, 0.8, w)); } }
  const R = Math.round(0.08 * FPS), wide = drop.map((_, f) => { let v = 0; for (let j = Math.max(0, f - R); j <= Math.min(n - 1, f + R); j++) v = Math.max(v, drop[j]); return v; }), g = gauss(wide, 0.05 * FPS);
  let worst = 0; for (let f = 0; f < n; f++) { m.p[f * 3 + 1] -= Math.max(0, g[f]); worst = Math.max(worst, g[f]); } m.meta.drop = +worst.toFixed(2);
  let short = 0;
  for (let f = 0; f < n; f++) { const H = m.getQ(f, 0), p = m.getP(f); for (let s = 0; s < 2; s++) { const h = add(p, qrot(H, rig.off[s ? 16 : 13])), x = solveLeg(rig, h, H, m.getFp(f, s), m.getKn(f, s), m.getFq(f, s)), S = s ? 'R' : 'L'; m.setQ(f, 'hip' + S, x.hip); m.setQ(f, 'knee' + S, x.knee); m.setQ(f, 'ankle' + S, x.ankle); if (m.on[s][f] > 0.5) short = Math.max(short, x.short); } }
  m.meta.short = +short.toFixed(2); fixSigns(m); return m;
}
