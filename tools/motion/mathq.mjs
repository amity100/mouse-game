// Small vector / quaternion toolbox for the motion tools (plain arrays; quaternions are [x, y, z, w]).
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ss = (a, b, x) => smooth((x - a) / (b - a));
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const angleDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export const Q0 = () => [0, 0, 0, 1];
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; };
export const qrot = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export const qax = (axis, a) => { const n = norm(axis), s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; };
export const qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qy = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
export const qdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const qslerp = (a, b, t) => {
  let d = qdot(a, b), s = 1; if (d < 0) { d = -d; s = -1; }
  if (d > 0.9995) return qnorm([a[0] + (b[0] * s - a[0]) * t, a[1] + (b[1] * s - a[1]) * t, a[2] + (b[2] * s - a[2]) * t, a[3] + (b[3] * s - a[3]) * t]);
  const th = Math.acos(d), k = Math.sin(th), u = Math.sin((1 - t) * th) / k, v = Math.sin(t * th) / k * s;
  return [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v];
};
/** the shortest turn that takes direction a to direction b */
export const qfromto = (a, b) => {
  a = norm(a); b = norm(b); const d = dot(a, b);
  if (d < -0.999999) { let ax = cross([1, 0, 0], a); if (len(ax) < 1e-4) ax = cross([0, 1, 0], a); return qax(ax, Math.PI); }
  const c = cross(a, b); return qnorm([c[0], c[1], c[2], 1 + d]);
};
/** rotation vector (axis * angle) and back */
export const qlog = (q) => { let [x, y, z, w] = q; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.hypot(x, y, z); if (s < 1e-9) return [2 * x, 2 * y, 2 * z]; const a = 2 * Math.atan2(s, w) / s; return [x * a, y * a, z * a]; };
export const qexp = (v) => { const a = len(v); if (a < 1e-9) return qnorm([v[0] / 2, v[1] / 2, v[2] / 2, 1]); const s = Math.sin(a / 2) / a; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; };
export const qangle = (a, b) => { const d = Math.min(1, Math.abs(qdot(a, b))); return 2 * Math.acos(d); };
/** from the three axes of a frame (columns) */
export const qbasis = (x, y, z) => {
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return qnorm([(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]); }
  if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; return qnorm([s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]); }
  if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; return qnorm([(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]); }
  const s = Math.sqrt(1 + m22 - m00 - m11) * 2; return qnorm([(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]);
};
/** heading of a rotation: the turn about Y that its +Z points at */
export const qyaw = (q) => { const f = qrot(q, [0, 0, 1]), u = qrot(q, [0, 1, 0]); return Math.abs(f[1]) < 0.9 ? Math.atan2(f[0], f[2]) : Math.atan2(-u[0] * Math.sign(f[1]), -u[2] * Math.sign(f[1])); };
/** splits q into swing * twist about a unit axis; returns the twist angle */
export const qtwist = (q, axis) => { const d = q[0] * axis[0] + q[1] * axis[1] + q[2] * axis[2]; let a = 2 * Math.atan2(d, q[3]); if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
/** YXZ Euler angles (yaw about Y, pitch about X, roll about Z): q = Ry * Rx * Rz */
export const qeuler = (q) => { const f = qrot(q, [0, 0, 1]), x = Math.asin(clamp(-f[1], -1, 1)), y = Math.atan2(f[0], f[2]); const r = qmul(qconj(qmul(qy(y), qx(x))), q); return [x, y, 2 * Math.atan2(r[2], r[3])]; };
export const qfromEuler = (x, y, z) => qmul(qmul(qy(y), qx(x)), qz(z));
