// Feet on the floor. Finds out when each foot stands, then makes it really stand: one place on the floor per step, the sole flat, rolling
// from the heel over the ball without sliding; in between, the correction runs smoothly from one footprint to the next.
import { clamp, lerp, smoother, ss, qmul, qconj, qrot, qy, qlog, qexp, angleDiff } from './mathq.mjs';
import { FPS } from './motion.mjs';

export function intervals(on) { const r = []; let a = -1; for (let i = 0; i <= on.length; i++) { const v = i < on.length && on[i] > 0.5; if (v && a < 0) a = i; if (!v && a >= 0) { r.push([a, i - 1]); a = -1; } } return r; }
function tidy(on, gap, short) {
  for (const [a, b] of intervals(on.map((v) => 1 - v))) if (a > 0 && b < on.length - 1 && b - a + 1 <= gap) on.fill(1, a, b + 1);
  for (const [a, b] of intervals(on)) if (a > 0 && b < on.length - 1 && b - a + 1 <= short) on.fill(0, a, b + 1);
  return on;
}
/** a foot stands while its heel or its toes are low AND slow */
export function contacts(m, T, foot, k, o = {}) {
  const n = m.n, V1 = o.vOn ?? (o.run ? 11 : 4), V2 = o.vOff ?? (o.run ? 19 : 6.5), H = o.hOff ?? (o.run ? 0.7 : 0.55);      // (running: a foot stands for a tenth of a second and is never quite still)
  return foot.map((F) => {
    const A = T.P[F.S + 'Foot'], B = T.P[F.S + 'ToeBase'], va = T.V[F.S + 'Foot'], vt = T.V[F.S + 'ToeBase'], on = new Float64Array(n); let h = false, t = false;
    for (let f = 0; f < n; f++) {
      const ha = A[f * 3 + 1] * k - F.a0, ht = B[f * 3 + 1] * k - F.t0, sa = va[f] * k, st = vt[f] * k;
      h = h ? ha < H && sa < V2 : ha < H * 0.6 && sa < V1; t = t ? ht < H && st < V2 : ht < H * 0.7 && st < V1; on[f] = h || t ? 1 : 0;
    }
    return tidy(on, Math.round(0.05 * FPS), Math.round(0.06 * FPS));
  });
}
const DEG = Math.PI / 180;
/** how far a foot is turned about the upright axis, whatever its pitch (on tiptoe the way its toes point no longer says it) */
const twistY = (q) => 2 * Math.atan2(q[1], q[3]);
export function lockFeet(m, o = {}) {
  const n = m.n, sole = m.rig.sole, warn = [];
  for (let s = 0; s < 2; s++) {
    const on = m.on[s], yaw = new Float64Array(n), pit = new Float64Array(n), rol = new Float64Array(n), src = [];
    for (let f = 0; f < n; f++) { const q = m.getFq(f, s), y = twistY(q), e = qlog(qmul(qconj(qy(y)), q)); yaw[f] = f ? yaw[f - 1] + angleDiff(yaw[f - 1], y) : y; pit[f] = e[0]; rol[f] = e[2]; src.push(m.getFp(f, s)); }
    // a foot that is dragged a little (low and slow all the time) does not stand: its shuffle is a small step of its own
    const pr = []; for (let f = 0; f < n; f++) { const heel = pit[f] < -3 * DEG, q = heel ? sole.heel : sole.ball, w = qrot(m.getFq(f, s), q), g = heel ? qrot(qy(yaw[f]), [sole.ball[0] - sole.heel[0], 0, sole.ball[2] - sole.heel[2]]) : [0, 0, 0]; pr.push([src[f][0] + w[0] + g[0], src[f][2] + w[2] + g[2]]); }
    const split = (a, b, deep) => {
      if (b - a < 10 || deep > 5) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let f = a; f <= b; f++) { x0 = Math.min(x0, pr[f][0]); x1 = Math.max(x1, pr[f][0]); z0 = Math.min(z0, pr[f][1]); z1 = Math.max(z1, pr[f][1]); } if (Math.hypot(x1 - x0, z1 - z0) < (o.drag ?? 0.8)) return;
      let best = 0, at = -1; for (let f = a + 4; f <= b - 4; f++) { const v = Math.hypot(pr[f + 4][0] - pr[f - 4][0], pr[f + 4][1] - pr[f - 4][1]); if (v > best) { best = v; at = f; } } if (at < 0) return;
      let i = at, j = at; const v = (f) => (f < a + 2 || f > b - 2 ? 0 : Math.hypot(pr[f + 2][0] - pr[f - 2][0], pr[f + 2][1] - pr[f - 2][1])), lim = Math.max(0.03, v(at) * 0.18); while (i > a + 3 && v(i) > lim) i--; while (j < b - 3 && v(j) > lim) j++; while (j - i < 9) { if (i > a + 3) i--; if (j < b - 3) j++; if (i <= a + 3 && j >= b - 3) break; }
      for (let f = i; f <= j; f++) on[f] = 0; split(a, i - 1, deep + 1); split(j + 1, b, deep + 1);
    };
    if (o.drag !== false) { for (const [a, b] of intervals(on)) split(a, b, 0); tidy(on, 1, Math.round(0.06 * FPS)); }
    const iv = intervals(on);
    // how much of a "standing" foot it is: 1 in contact, fading over 70 ms either side
    const cw = new Float64Array(n), R = Math.round(0.07 * FPS); for (const [a, b] of iv) for (let f = Math.max(0, a - R); f <= Math.min(n - 1, b + R); f++) cw[f] = Math.max(cw[f], f < a ? smoother(1 - (a - f) / R) : f > b ? smoother(1 - (f - b) / R) : 1);
    for (let f = 0; f < n; f++) { const p = Math.abs(pit[f]); pit[f] = lerp(pit[f], pit[f] * ss(4 * DEG, 14 * DEG, p), cw[f]); rol[f] *= 1 - 0.9 * cw[f]; }
    // while it stands flat it does not twist (unless it really pivots)
    for (const [a, b] of iv) { const flat = []; for (let f = a; f <= b; f++) if (Math.abs(pit[f]) < 2 * DEG) flat.push(yaw[f]); if (flat.length < 3) continue; const lo = Math.min(...flat), hi = Math.max(...flat), md = flat.slice().sort((x, y) => x - y)[flat.length >> 1]; if (hi - lo < 14 * DEG) for (let f = Math.max(0, a - R); f <= Math.min(n - 1, b + R); f++) yaw[f] = lerp(yaw[f], md, cw[f] * (1 - ss(6 * DEG, 25 * DEG, Math.abs(pit[f])))); }
    const out = src.map((p) => p.slice()), rot = [];
    for (let f = 0; f < n; f++) rot.push(qmul(qy(yaw[f]), qexp([pit[f], 0, rol[f]])));
    const low = (f) => { let y = 1e9; for (const p of [sole.heel, sole.ball]) y = Math.min(y, qrot(rot[f], p)[1]); return y; };
    for (const [a, b] of iv) {
      // the footprint: where the ball of the foot is while it carries (if it only ever touches with the heel: the heel)
      const X = [], Z = []; for (let f = a; f <= b; f++) { const heel = pit[f] < -3 * DEG, q = heel ? sole.heel : sole.ball, w = qrot(rot[f], q), g = heel ? qrot(qy(yaw[f]), [sole.ball[0] - sole.heel[0], 0, sole.ball[2] - sole.heel[2]]) : [0, 0, 0]; X.push(src[f][0] + w[0] + g[0]); Z.push(src[f][2] + w[2] + g[2]); }
      const mid = (v) => { const c = v.slice().sort((x, y) => x - y), i0 = Math.floor(c.length * 0.3), i1 = Math.max(i0 + 1, Math.ceil(c.length * 0.7)); let t = 0; for (let i = i0; i < i1; i++) t += c[i]; return t / (i1 - i0); };
      const bx = mid(X), bz = mid(Z), dr = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)); if (dr > 1.3) warn.push(`${s ? 'R' : 'L'} ${(a / FPS).toFixed(2)}-${(b / FPS).toFixed(2)} drifts ${dr.toFixed(1)}`);
      for (let f = a; f <= b; f++) {
        const p = pit[f] < 0 ? sole.heel : sole.ball, w = qrot(rot[f], p), g = pit[f] < 0 ? qrot(qy(yaw[f]), [sole.heel[0] - sole.ball[0], 0, sole.heel[2] - sole.ball[2]]) : [0, 0, 0];
        out[f] = [bx + g[0] - w[0], -low(f), bz + g[2] - w[2]];
      }
    }
    // between footprints
    const seg = []; if (!iv.length) seg.push([0, n - 1, null, null]); else { if (iv[0][0] > 0) seg.push([0, iv[0][0], null, iv[0][0]]); for (let i = 0; i < iv.length - 1; i++) seg.push([iv[i][1], iv[i + 1][0], iv[i][1], iv[i + 1][0]]); if (iv[iv.length - 1][1] < n - 1) seg.push([iv[iv.length - 1][1], n - 1, iv[iv.length - 1][1], null]); }
    const off = (f) => [out[f][0] - src[f][0], out[f][1] - src[f][1], out[f][2] - src[f][2]];
    const O = new Map(); for (const [, , a, b] of seg) { if (a !== null) O.set(a, off(a)); if (b !== null) O.set(b, off(b)); }
    for (const [a, b, ia, ib] of seg) for (let f = a; f <= b; f++) {
      if (f === ia || f === ib) continue; const d0 = ia !== null ? O.get(ia) : O.get(ib) || [0, 0, 0], d1 = ib !== null ? O.get(ib) : O.get(ia) || [0, 0, 0], u = smoother((f - a) / Math.max(1, b - a));
      for (let c = 0; c < 3; c++) out[f][c] = src[f][c] + lerp(d0[c], d1[c], u);
    }
    // on its way a foot clears the floor: the further it goes, the higher (a sole that skims along the floor reads as skating)
    if (o.floor !== false) for (const [a, b, ia, ib] of seg) {
      const A = out[a], B = out[b], way = ia !== null && ib !== null ? Math.hypot(B[0] - A[0], B[2] - A[2]) : 4, C = clamp(0.05 + 0.055 * way, 0.05, 0.42) * (m.rig.big ?? 1) * (o.clear ?? 1);
      for (let f = a; f <= b; f++) { if (f === ia || f === ib) continue; const x = (f - a) / Math.max(1, b - a), w = (ia !== null ? smoother(x / 0.24) : 1) * (ib !== null ? smoother((1 - x) / 0.2) : 1), fl = -low(f), g = out[f][1] - fl, c = C * w, k = 0.012 + 0.06 * w, x2 = (g - c) / k; out[f][1] = fl + c + (x2 > 30 ? g - c : k * Math.log1p(Math.exp(x2))); }
    }
    for (let f = 0; f < n; f++) { m.setFp(f, s, out[f]); m.setFq(f, s, rot[f]); }
  }
  if (warn.length) m.meta.warn = (m.meta.warn || []).concat(warn);
  return m;
}
