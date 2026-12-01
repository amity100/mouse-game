// Procedural sculpting: characters are modelled as signed-distance fields - soft primitives that melt into each other
// like clay - and then turned into ordinary triangle meshes with skin weights (see mesher.mjs).
// This runs at build time (Node); the game only ever downloads the finished meshes.

// ---------------------------------------------------------------- small affine math (3x4, row-major)
export const mIdent = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export function mMul(a, b) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    const a0 = a[r * 4], a1 = a[r * 4 + 1], a2 = a[r * 4 + 2], a3 = a[r * 4 + 3];
    o[r * 4] = a0 * b[0] + a1 * b[4] + a2 * b[8];
    o[r * 4 + 1] = a0 * b[1] + a1 * b[5] + a2 * b[9];
    o[r * 4 + 2] = a0 * b[2] + a1 * b[6] + a2 * b[10];
    o[r * 4 + 3] = a0 * b[3] + a1 * b[7] + a2 * b[11] + a3;
  }
  return o;
}
// translation * rotation(Euler XYZ, same convention as three.js default) * uniform scale
export function mTRS(pos = [0, 0, 0], rot = [0, 0, 0], s = 1) {
  const cx = Math.cos(rot[0]), sx = Math.sin(rot[0]), cy = Math.cos(rot[1]), sy = Math.sin(rot[1]), cz = Math.cos(rot[2]), sz = Math.sin(rot[2]);
  // R = Rx * Ry * Rz
  const r = [cy * cz, -cy * sz, sy, cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy, sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy];
  return [r[0] * s, r[1] * s, r[2] * s, pos[0], r[3] * s, r[4] * s, r[5] * s, pos[1], r[6] * s, r[7] * s, r[8] * s, pos[2]];
}
export function mInv(m) {       // rotation * uniform scale + translation
  const s2 = m[0] * m[0] + m[4] * m[4] + m[8] * m[8], k = 1 / s2;
  const o = [m[0] * k, m[4] * k, m[8] * k, 0, m[1] * k, m[5] * k, m[9] * k, 0, m[2] * k, m[6] * k, m[10] * k, 0];
  o[3] = -(o[0] * m[3] + o[1] * m[7] + o[2] * m[11]); o[7] = -(o[4] * m[3] + o[5] * m[7] + o[6] * m[11]); o[11] = -(o[8] * m[3] + o[9] * m[7] + o[10] * m[11]);
  return o;
}
export const mPoint = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
export const mScale = (m) => Math.sqrt(m[0] * m[0] + m[4] * m[4] + m[8] * m[8]);

// ---------------------------------------------------------------- skeleton (rest pose)
export class Rig {
  constructor(bones) {
    this.bones = bones.map((b, i) => ({ name: b.name, parent: b.parent ?? null, pos: b.pos || [0, 0, 0], rot: b.rot || [0, 0, 0], index: i }));
    this.byName = Object.fromEntries(this.bones.map((b) => [b.name, b]));
    for (const b of this.bones) {
      const local = mTRS(b.pos, b.rot, 1);
      b.world = b.parent ? mMul(this.byName[b.parent].world, local) : local;
    }
  }
  index(name) { const b = this.byName[name]; if (!b) throw new Error('no bone ' + name); return b.index; }
  world(name) { return this.byName[name].world; }
  export() { return this.bones.map((b) => ({ name: b.name, parent: b.parent, pos: b.pos, rot: b.rot })); }
}

// ---------------------------------------------------------------- noise
const fract = (x) => x - Math.floor(x);
const h3 = (x, y, z) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}
export const fbm3 = (x, y, z, oct = 3) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };

// ---------------------------------------------------------------- the sculpt
const T = { sphere: 0, ellipsoid: 1, cone: 2, box: 3, torus: 4, arc: 5, cyl: 6, loft: 7, lid: 8, hull: 9 };

// slopes for a monotone cubic through values v at knots t (no overshoot: a radius never dips below its keys)
function monoSlopes(v, t) {
  const n = v.length, m = new Array(n).fill(0); if (n < 2) return m;
  const d = []; for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] * h1 + d[i] * h0) / (h0 + h1); }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
    if (q > 9) { const k = 3 / Math.sqrt(q); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return m;
}
const herm = (p0, p1, m0, m1, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/** grow / shrink the cross-sections of loft keys (for clothes that sit a little off the body) */
export const grow = (keys, d, more = {}) => keys.map((k) => ({ ...k, w: k.w + d, f: k.f + d, b: (k.b ?? k.f) + d, ...more }));
export class Sculpt {
  /** mats: [{name, color:[r,g,b] (sRGB 0..1), rough, metal, fur (0..1), skin (0..1)}] */
  constructor(rig, mats) {
    this.rig = rig; this.mats = mats; this.matIndex = Object.fromEntries(mats.map((m, i) => [m.name, i]));
    this.prims = []; this.details = []; this.groups = { _: 0 }; this.nGroups = 1;
    this.ctx = { bone: rig.bones[0].name, mat: mats[0].name, k: 0.05, grp: '_' };
  }
  /** set defaults for the prims that follow */
  with(o) { Object.assign(this.ctx, o); if (o.grp && !(o.grp in this.groups)) this.groups[o.grp] = this.nGroups++; return this; }
  _add(type, P, o = {}, op = 0) {
    const c = { ...this.ctx, ...o };
    if (!(c.grp in this.groups)) this.groups[c.grp] = this.nGroups++;
    const world = c.bone === null ? mIdent() : this.rig.world(c.bone);
    const gs = c.gs || 1, at = c.at || [0, 0, 0];
    const M = mMul(world, mTRS([at[0] * gs, at[1] * gs, at[2] * gs], c.rot || [0, 0, 0], (c.s || 1) * gs));
    const s = mScale(M);
    // bounding sphere in local units
    let bc = [0, 0, 0], br = 0;
    if (type === T.sphere) br = P[0];
    else if (type === T.ellipsoid) br = Math.max(P[0], P[1], P[2]);
    else if (type === T.cone) { bc = [(P[0] + P[3]) / 2, (P[1] + P[4]) / 2, (P[2] + P[5]) / 2]; br = Math.hypot(P[3] - P[0], P[4] - P[1], P[5] - P[2]) / 2 + Math.max(P[6], P[7]); }
    else if (type === T.box) br = Math.hypot(P[0], P[1], P[2]);
    else if (type === T.torus || type === T.arc) br = P[0] + P[1];
    else if (type === T.cyl) br = Math.hypot(P[0], P[1]);
    else if (type === T.lid) br = P[0];
    else if (type === T.hull) { bc = o.bc; br = o.br; }
    const wc = mPoint(M, bc);
    const weights = c.weights ? Object.entries(c.weights).map(([n, w]) => [this.rig.index(n), w]) : (c.bone === null ? [[0, 1]] : [[this.rig.index(c.bone), 1]]);
    this.prims.push({
      type, P, inv: mInv(M), s, op, k: c.k * gs, kc: (c.kc ?? Math.max(c.k * 0.6, 1e-4)) * gs, kw: (c.kw ?? c.k * 2.2) * gs,
      mat: this.matIndex[c.mat], weights, grp: this.groups[c.grp], bx: wc[0], by: wc[1], bz: wc[2], br: br * s, recolor: c.recolor !== false,
    });
    if (this.matIndex[c.mat] === undefined) throw new Error('no material ' + c.mat);
    return this;
  }
  sphere(r, o) { return this._add(T.sphere, [r], o); }
  ellipsoid(rx, ry, rz, o) { return this._add(T.ellipsoid, [rx, ry, rz], o); }
  /** round cone / capsule from a to b with radii r1, r2 */
  cone(a, b, r1, r2, o) { return this._add(T.cone, [a[0], a[1], a[2], b[0], b[1], b[2], r1, r2 ?? r1], o); }
  box(hx, hy, hz, r, o) { return this._add(T.box, [hx, hy, hz, r], o); }
  /** ring lying in the local XZ plane */
  torus(R, r, o) { return this._add(T.torus, [R, r], o); }
  /** part of a ring in the local XY plane, symmetric about +Y, half-angle `ang` */
  arc(R, r, ang, o) { return this._add(T.arc, [R, r, Math.sin(ang), Math.cos(ang)], o); }
  cyl(h, r, round, o) { return this._add(T.cyl, [h, r, round], o); }
  /**
   * HULL: the convex solid spanned by a handful of points - a chiselled block with flat sides and hard edges, which is what
   * the facet look wants (the decimator finds the planes and keeps the edges). o.round rounds every edge by that radius.
   */
  hull(pts, o = {}) {
    const n = pts.length, planes = [], eps = 1e-5;
    let cx = 0, cy = 0, cz = 0; for (const q of pts) { cx += q[0] / n; cy += q[1] / n; cz += q[2] / n; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      const a = pts[i], b = pts[j], c = pts[k];
      let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; nx /= l; ny /= l; nz /= l;
      let d = nx * a[0] + ny * a[1] + nz * a[2], pos = 0, neg = 0;
      for (const q of pts) { const s = nx * q[0] + ny * q[1] + nz * q[2] - d; if (s > eps) pos++; else if (s < -eps) neg++; }
      if (pos && neg) continue;
      if (pos) { nx = -nx; ny = -ny; nz = -nz; d = -d; }
      let dup = false; for (let q = 0; q < planes.length; q += 4) if (planes[q] * nx + planes[q + 1] * ny + planes[q + 2] * nz > 0.99999 && Math.abs(planes[q + 3] - d) < 1e-4) { dup = true; break; }
      if (!dup) planes.push(nx, ny, nz, d);
    }
    if (planes.length < 16) throw new Error('hull: flat or degenerate (' + JSON.stringify(pts) + ')');
    let br = 0; for (const q of pts) br = Math.max(br, Math.hypot(q[0] - cx, q[1] - cy, q[2] - cz));
    const r = o.round || 0; if (r) for (let q = 3; q < planes.length; q += 4) planes[q] -= r;
    return this._add(T.hull, [r, ...planes], { ...o, bc: [cx, cy, cz], br });
  }
  /** carve: the last added primitive becomes a subtraction */
  cut() { this.prims[this.prims.length - 1].op = 1; return this; }
  /** a chain of round cones through points [[x,y,z,r], ...] */
  chain(pts, o) { for (let i = 0; i < pts.length - 1; i++) this.cone(pts[i], pts[i + 1], pts[i][3], pts[i + 1][3], o); return this; }
  /**
   * LOFT: a limb / torso / snout described the way a sculptor blocks it in - a centre line with a cross-section at every key.
   *   keys: [{ at:[x,y,z], in: bone (frame of `at`, default = current bone), wt: bone | {bone: weight} (skin weights at this key),
   *            w (half width, along `side`), f (depth towards "front"), b (depth towards "back", default f),
   *            n (2 = ellipse, >2 = boxier), nb (the same for the back half, default n) }]
   *   o.side : the direction of the half width in the current bone's frame (default +x); front = side x axis-direction
   *   o.cap0 / o.cap1 : length of the rounded end (0 = cut flat; default = a soft dome)
   *   o.shell : keep only a skin of this thickness (cloth);  o.arc : [centre angle, half angle] keep only that part of the ring (aprons, collars)
   */
  loft(keys, o = {}) {
    const c = { ...this.ctx, ...o }, gs = c.gs || 1, rig = this.rig, nb = rig.bones.length, K = keys.length;
    const frame = (bone) => (bone === null ? mIdent() : rig.world(bone));
    const P = keys.map((k) => { const a = k.at; return mPoint(frame(k.in ?? c.bone), [a[0] * gs, a[1] * gs, a[2] * gs]); });
    const knots = [0]; for (let i = 1; i < K; i++) knots.push(knots[i - 1] + Math.max(1e-6, Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])));
    // centre line: cubic Hermite with Catmull-Rom tangents (per unit of chord length)
    const tan = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(K - 1, i + 1)], h = knots[Math.min(K - 1, i + 1)] - knots[Math.max(0, i - 1)]; return [(b[0] - a[0]) / h, (b[1] - a[1]) / h, (b[2] - a[2]) / h]; });
    const val = (name, def) => keys.map((k) => (k[name] ?? def(k)) * (name === 'n' ? 1 : gs));
    const w = val('w', () => 0.1), f = val('f', (k) => k.w), b = val('b', (k) => k.f ?? k.w), n = val('n', () => 2), n2 = keys.map((k) => k.nb ?? k.n ?? 2);
    const sec = { w, f, b, n, n2, mw: monoSlopes(w, knots), mf: monoSlopes(f, knots), mb: monoSlopes(b, knots), mn: monoSlopes(n, knots), mn2: monoSlopes(n2, knots) };
    // skin weights per key
    const wk = keys.map((k) => {
      const a = new Float32Array(nb), spec = k.wt ?? (k.in !== undefined ? k.in : (c.weights || c.bone));
      if (spec === null) a[0] = 1; else if (typeof spec === 'string') a[rig.index(spec)] = 1; else { let sum = 0; for (const v of Object.values(spec)) sum += v; for (const [name, v] of Object.entries(spec)) a[rig.index(name)] = v / sum; }
      return a;
    });
    const used = []; for (let i = 0; i < nb; i++) if (wk.some((a) => a[i] > 0)) used.push(i);
    // side reference (world)
    const R = frame(c.bone), sd = c.side || [1, 0, 0], side = [R[0] * sd[0] + R[1] * sd[1] + R[2] * sd[2], R[4] * sd[0] + R[5] * sd[1] + R[6] * sd[2], R[8] * sd[0] + R[9] * sd[1] + R[10] * sd[2]];
    const sl = Math.hypot(side[0], side[1], side[2]); side[0] /= sl; side[1] /= sl; side[2] /= sl;
    // polyline for the first guess of "nearest point on the centre line"
    const M = c.sub || 8, Q = [], U = [];
    for (let i = 0; i < K - 1; i++) for (let m = 0; m < M; m++) { const t = m / M; Q.push(this._lc(P, tan, knots, i, t)); U.push(i + t); }
    Q.push(P[K - 1]); U.push(K - 1);
    let mxr = 0; for (let i = 0; i < K; i++) mxr = Math.max(mxr, w[i], f[i], b[i]);
    const cap0 = (c.cap0 ?? Math.min(w[0], f[0], b[0]) * 0.9 / gs) * gs, cap1 = (c.cap1 ?? Math.min(w[K - 1], f[K - 1], b[K - 1]) * 0.9 / gs) * gs;
    const bc = [0, 0, 0]; for (const q of Q) { bc[0] += q[0] / Q.length; bc[1] += q[1] / Q.length; bc[2] += q[2] / Q.length; }
    let br = 0; for (const q of Q) br = Math.max(br, Math.hypot(q[0] - bc[0], q[1] - bc[1], q[2] - bc[2]));
    br += mxr * 1.15 + Math.max(cap0, cap1);
    if (!(c.grp in this.groups)) this.groups[c.grp] = this.nGroups++;
    if (this.matIndex[c.mat] === undefined) throw new Error('no material ' + c.mat);
    this.prims.push({
      type: T.loft, op: 0, s: 1, k: c.k * gs, kc: (c.kc ?? Math.max(c.k * 0.6, 1e-4)) * gs, kw: (c.kw ?? c.k * 2.2) * gs,
      mat: this.matIndex[c.mat], weights: null, wk, used, grp: this.groups[c.grp], bx: bc[0], by: bc[1], bz: bc[2], br, recolor: c.recolor !== false,
      L: { K, P, tan, knots, sec, side, Q: Q.flat(), U, cap0, cap1, shell: (c.shell || 0) * gs, arc: c.arc || null, edge: (c.edge ?? (c.shell ? c.shell * 0.5 : 0.07 * mxr / gs)) * gs },
    });
    return this;
  }
  /**
   * A point on a loft's surface: g = position along the keys (0 .. K-1), th = angle around the centre line (0 = front,
   * towards +side). grow pushes it outwards. Returns [x, y, z] and fills this._g so that _pw() gives the weights there.
   */
  loftPoint(prim, g, th, growBy = 0) {
    const L = prim.L, K = L.K, kn = L.knots, P = L.P, TN = L.tan, i = Math.min(K - 2, Math.floor(g)), t = g - i, h = kn[i + 1] - kn[i], t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2, d00 = 6 * t2 - 6 * t, d10 = 3 * t2 - 4 * t + 1, d01 = -d00, d11 = 3 * t2 - 2 * t;
    const c = [0, 0, 0], tg = [0, 0, 0];
    for (let a = 0; a < 3; a++) { c[a] = h00 * P[i][a] + h10 * h * TN[i][a] + h01 * P[i + 1][a] + h11 * h * TN[i + 1][a]; tg[a] = d00 * P[i][a] + d10 * h * TN[i][a] + d01 * P[i + 1][a] + d11 * h * TN[i + 1][a]; }
    const tl = Math.hypot(tg[0], tg[1], tg[2]) || 1; tg[0] /= tl; tg[1] /= tl; tg[2] /= tl;
    const S0 = L.side, sdt = S0[0] * tg[0] + S0[1] * tg[1] + S0[2] * tg[2]; let sx = S0[0] - tg[0] * sdt, sy = S0[1] - tg[1] * sdt, sz = S0[2] - tg[2] * sdt; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const fx = sy * tg[2] - sz * tg[1], fy = sz * tg[0] - sx * tg[2], fz = sx * tg[1] - sy * tg[0];
    const sc = L.sec, sn = Math.sin(th), cs = Math.cos(th);
    const w = herm(sc.w[i], sc.w[i + 1], sc.mw[i] * h, sc.mw[i + 1] * h, t), dz = cs >= 0 ? herm(sc.f[i], sc.f[i + 1], sc.mf[i] * h, sc.mf[i + 1] * h, t) : herm(sc.b[i], sc.b[i + 1], sc.mb[i] * h, sc.mb[i + 1] * h, t);
    const nn = cs >= 0 ? sc.n : sc.n2, mm = cs >= 0 ? sc.mn : sc.mn2, n = herm(nn[i], nn[i + 1], mm[i] * h, mm[i + 1] * h, t);
    const r = 1 / ((Math.abs(sn) / w) ** n + (Math.abs(cs) / dz) ** n) ** (1 / n) + growBy, lx = r * sn, lz = r * cs;
    this._g = g;
    return [c[0] + sx * lx + fx * lz, c[1] + sy * lx + fy * lz, c[2] + sz * lx + fz * lz];
  }
  /** build a loft's data without adding it to the sculpt (for cloth sheets that follow the same shape) */
  loftShape(keys, o = {}) { const n = this.prims.length; this.loft(keys, o); return this.prims.splice(n, 1)[0]; }
  _lc(P, tan, knots, i, t) { const h = knots[i + 1] - knots[i]; return [0, 1, 2].map((a) => herm(P[i][a], P[i + 1][a], tan[i][a] * h, tan[i + 1][a] * h, t)); }
  /**
   * EYELID: a solid wedge of a sphere around the eye centre (local +z = where the eye looks). It hides the eyeball above
   * (upper) or below (lower) a plane through the centre, tilted `ang` radians away from straight ahead. Put it on its own
   * bone at the eye centre and the lid blinks by rotating about x.
   */
  lid(R, ang, upper = true, o = {}) { return this._add(T.lid, [R, upper ? Math.cos(ang) : -Math.cos(ang), -Math.sin(ang), o.round ?? R * 0.08, o.front ?? -R * 0.35], o); }
  /** surface detail on one group: fn(x,y,z) -> offset (added to the distance where that group is the outer surface) */
  detail(grp, fn, reach = 0.05) { this.details.push({ g: this.groups[grp], fn, reach }); return this; }

  finish() {
    // bounding box of everything that adds material
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of this.prims) if (p.op === 0) { mn = [Math.min(mn[0], p.bx - p.br), Math.min(mn[1], p.by - p.br), Math.min(mn[2], p.bz - p.br)]; mx = [Math.max(mx[0], p.bx + p.br), Math.max(mx[1], p.by + p.br), Math.max(mx[2], p.bz + p.br)]; }
    this.bmin = mn; this.bmax = mx;
    this.gd = new Float32Array(this.nGroups);
    this.wMat = new Float32Array(this.mats.length); this.wBone = new Float32Array(this.rig.bones.length);
    return this;
  }

  _loft(p, x, y, z) {
    const L = p.L, Q = L.Q, U = L.U, K = L.K, nq = U.length;
    // nearest point on the polyline
    let best = 1e18, g = 0;
    for (let j = 0, o = 0; j < nq - 1; j++, o += 3) {
      const ax = Q[o], ay = Q[o + 1], az = Q[o + 2], bx = Q[o + 3] - ax, by = Q[o + 4] - ay, bz = Q[o + 5] - az;
      const px = x - ax, py = y - ay, pz = z - az; let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < best) { best = d2; g = U[j] + t * (U[j + 1] - U[j]); }
    }
    // refine on the true curve (Newton), so the surface has no faint rings where the polyline bends
    const P = L.P, TN = L.tan, kn = L.knots; let cx = 0, cy = 0, cz = 0, tx = 0, ty = 0, tz = 0;
    for (let it = 0; it < 3; it++) {
      const i = Math.min(K - 2, Math.floor(g)), t = g - i, h = kn[i + 1] - kn[i], t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      const d00 = 6 * t2 - 6 * t, d10 = 3 * t2 - 4 * t + 1, d01 = -d00, d11 = 3 * t2 - 2 * t;
      const e00 = 12 * t - 6, e10 = 6 * t - 4, e01 = -e00, e11 = 6 * t - 2;
      const p0 = P[i], p1 = P[i + 1], m0 = TN[i], m1 = TN[i + 1];
      cx = h00 * p0[0] + h10 * h * m0[0] + h01 * p1[0] + h11 * h * m1[0]; cy = h00 * p0[1] + h10 * h * m0[1] + h01 * p1[1] + h11 * h * m1[1]; cz = h00 * p0[2] + h10 * h * m0[2] + h01 * p1[2] + h11 * h * m1[2];
      tx = d00 * p0[0] + d10 * h * m0[0] + d01 * p1[0] + d11 * h * m1[0]; ty = d00 * p0[1] + d10 * h * m0[1] + d01 * p1[1] + d11 * h * m1[1]; tz = d00 * p0[2] + d10 * h * m0[2] + d01 * p1[2] + d11 * h * m1[2];
      if (it === 2) break;
      const ex = e00 * p0[0] + e10 * h * m0[0] + e01 * p1[0] + e11 * h * m1[0], ey = e00 * p0[1] + e10 * h * m0[1] + e01 * p1[1] + e11 * h * m1[1], ez = e00 * p0[2] + e10 * h * m0[2] + e01 * p1[2] + e11 * h * m1[2];
      const rx = cx - x, ry = cy - y, rz = cz - z, fn = rx * tx + ry * ty + rz * tz, df = tx * tx + ty * ty + tz * tz + rx * ex + ry * ey + rz * ez;
      if (df > 1e-9) { let step = fn / df; step = step > 0.5 ? 0.5 : step < -0.5 ? -0.5 : step; g -= step; }
      g = g < 0 ? 0 : g > K - 1 ? K - 1 : g;
    }
    this._g = g;
    const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    // frame: side, front
    const S0 = L.side, sdt = S0[0] * tx + S0[1] * ty + S0[2] * tz; let sx = S0[0] - tx * sdt, sy = S0[1] - ty * sdt, sz = S0[2] - tz * sdt; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const fx = sy * tz - sz * ty, fy = sz * tx - sx * tz, fz = sx * ty - sy * tx;
    const vx = x - cx, vy = y - cy, vz = z - cz, lx = vx * sx + vy * sy + vz * sz, lz = vx * fx + vy * fy + vz * fz, la = vx * tx + vy * ty + vz * tz;
    // cross-section here
    const i = Math.min(K - 2, Math.floor(g)), t = g - i, h = kn[i + 1] - kn[i], sc = L.sec;
    const w = herm(sc.w[i], sc.w[i + 1], sc.mw[i] * h, sc.mw[i + 1] * h, t), dz = lz >= 0 ? herm(sc.f[i], sc.f[i + 1], sc.mf[i] * h, sc.mf[i + 1] * h, t) : herm(sc.b[i], sc.b[i + 1], sc.mb[i] * h, sc.mb[i + 1] * h, t);
    const nn = lz >= 0 ? sc.n : sc.n2, mm = lz >= 0 ? sc.mn : sc.mn2;          // the front and back halves may differ (round skull, flat lip line)
    const n = nn[i] === 2 && nn[i + 1] === 2 ? 2 : herm(nn[i], nn[i + 1], mm[i] * h, mm[i + 1] * h, t);
    const ax = Math.abs(lx) / w, az = Math.abs(lz) / dz;
    let hxy, G;
    if (n === 2) { hxy = Math.sqrt(ax * ax + az * az); G = hxy < 1e-6 ? 0 : Math.sqrt((ax / w) ** 2 + (az / dz) ** 2) / hxy; }
    else { const gg = ax ** n + az ** n; hxy = gg ** (1 / n); G = hxy < 1e-6 ? 0 : hxy ** (1 - n) * Math.sqrt((ax ** (n - 1) / w) ** 2 + (az ** (n - 1) / dz) ** 2); }
    let d;
    const over = g <= 0 ? -la : g >= K - 1 ? la : 0, cap = g <= 0 ? L.cap0 : L.cap1;
    if (over > 0 && cap > 1e-6) {
      const e = over / cap, h3 = Math.sqrt(hxy * hxy + e * e), g3 = Math.sqrt(hxy * hxy * G * G + (e / cap) ** 2) / (h3 || 1);
      d = g3 < 1e-9 ? over - cap : (h3 - 1) / g3;
    } else {
      d = G === 0 ? -Math.min(w, dz) : (hxy - 1) / G;
    }
    if (L.shell) d = Math.abs(d + L.shell * 0.5) - L.shell * 0.5;
    // ends that are cut flat (hems, cuffs, collars) get a slightly rounded rim instead of a knife edge
    if (L.cap0 <= 1e-6 || L.cap1 <= 1e-6) {
      const sAx = kn[i] + t * h; let ad = -1e9;
      if (L.cap0 <= 1e-6) ad = Math.max(ad, g <= 0 ? -la : kn[0] - sAx);
      if (L.cap1 <= 1e-6) ad = Math.max(ad, g >= K - 1 ? la : sAx - kn[K - 1]);
      if (ad > -1e8) d = smax(d, ad, L.edge || 1e-4);
    }
    if (L.shell) {
      if (L.arc) { let a = Math.atan2(lx, lz) - L.arc[0]; a = Math.abs(a - Math.round(a / 6.283185307) * 6.283185307); d = smax(d, (a - L.arc[1]) * Math.hypot(lx, lz), L.edge || 1e-4); }
    }
    return d;
  }
  /** skin weights of a primitive at the point last evaluated: calls fn(bone, weight) */
  _pw(p, fn) {
    if (p.type !== T.loft) { for (const [b, w] of p.weights) fn(b, w); return; }
    const g = this._g, K = p.L.K, i = Math.min(K - 2, Math.floor(g)); let t = g - i; t = t * t * (3 - 2 * t);
    const a = p.wk[i], b = p.wk[i + 1];
    for (const bi of p.used) { const w = a[bi] * (1 - t) + b[bi] * t; if (w > 0) fn(bi, w); }
  }

  _prim(p, x, y, z) {
    if (p.type === 7) return this._loft(p, x, y, z);
    const m = p.inv, lx = m[0] * x + m[1] * y + m[2] * z + m[3], ly = m[4] * x + m[5] * y + m[6] * z + m[7], lz = m[8] * x + m[9] * y + m[10] * z + m[11], P = p.P;
    let d;
    switch (p.type) {
      case 0: d = Math.sqrt(lx * lx + ly * ly + lz * lz) - P[0]; break;
      case 1: {
        const ax = lx / P[0], ay = ly / P[1], az = lz / P[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az);
        const bx = ax / P[0], by = ay / P[1], bz = az / P[2], k1 = Math.sqrt(bx * bx + by * by + bz * bz);
        d = k1 < 1e-9 ? -Math.min(P[0], P[1], P[2]) : k0 * (k0 - 1) / k1; break;
      }
      case 2: {
        const bax = P[3] - P[0], bay = P[4] - P[1], baz = P[5] - P[2], l2 = bax * bax + bay * bay + baz * baz, r1 = P[6], r2 = P[7];
        const pax = lx - P[0], pay = ly - P[1], paz = lz - P[2];
        if (l2 < 1e-12) { d = Math.sqrt(pax * pax + pay * pay + paz * paz) - Math.max(r1, r2); break; }
        const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
        const qx = pax * l2 - bax * yy, qy = pay * l2 - bay * yy, qz = paz * l2 - baz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
        const kk = Math.sign(rr) * rr * rr * x2;
        if (Math.sign(zz) * a2 * z2 > kk) d = Math.sqrt(x2 + z2) * il2 - r2;
        else if (Math.sign(yy) * a2 * y2 < kk) d = Math.sqrt(x2 + y2) * il2 - r1;
        else d = (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
        break;
      }
      case 3: {
        const r = P[3], qx = Math.abs(lx) - P[0] + r, qy = Math.abs(ly) - P[1] + r, qz = Math.abs(lz) - P[2] + r;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
        d = Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r; break;
      }
      case 4: { const q = Math.sqrt(lx * lx + lz * lz) - P[0]; d = Math.sqrt(q * q + ly * ly) - P[1]; break; }
      case 5: {
        const ax = Math.abs(lx), k = P[3] * ax > P[2] * ly ? ax * P[2] + ly * P[3] : Math.sqrt(ax * ax + ly * ly);
        d = Math.sqrt(Math.max(0, ax * ax + ly * ly + lz * lz + P[0] * P[0] - 2 * P[0] * k)) - P[1]; break;
      }
      case 9: {
        const r = P[0], n = P.length; d = -1e9;
        if (r > 0) { let ox = 0; for (let q = 1; q < n; q += 4) { const e = P[q] * lx + P[q + 1] * ly + P[q + 2] * lz - P[q + 3]; if (e > d) d = e; if (e > 0) ox += e * e; } d = (d > 0 ? Math.sqrt(ox) : d) - r; }
        else for (let q = 1; q < n; q += 4) { const e = P[q] * lx + P[q + 1] * ly + P[q + 2] * lz - P[q + 3]; if (e > d) d = e; }
        break;
      }
      case 8: {
        const r = Math.sqrt(lx * lx + ly * ly + lz * lz);
        d = smax(smax(r - P[0], -(ly * P[1] + lz * P[2]), P[3]), P[4] - lz, P[3]); break;
      }
      default: {
        const rd = P[2], dx = Math.sqrt(lx * lx + lz * lz) - P[1] + rd, dy = Math.abs(ly) - P[0] + rd;
        d = Math.min(Math.max(dx, dy), 0) + Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) - rd;
      }
    }
    return d * p.s;
  }

  /** where a ray along +z at (x, y) leaves the solid: used to place things exactly on the surface */
  surfaceZ(x, y, z0, z1) {
    if (!this.gd) this.finish();
    let a = z0, b = z1; for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (this.dist(x, y, m) < 0) a = m; else b = m; }
    return (a + b) / 2;
  }

  /** signed distance (negative inside) */
  dist(x, y, z) {
    const prims = this.prims, gd = this.gd, nd = this.details.length;
    let d = 1e9;
    if (nd) gd.fill(1e9);
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i];
      const dx = x - p.bx, dy = y - p.by, dz = z - p.bz, lb = Math.sqrt(dx * dx + dy * dy + dz * dz) - p.br;
      if (p.op === 0) {
        if (lb > d + p.k && !nd) continue;
        if (lb > d + p.k + 0.5 * p.br && nd) continue;
        const di = this._prim(p, x, y, z);
        if (nd && di < gd[p.grp]) gd[p.grp] = di;
        const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.k));
        d = d + (di - d) * h - p.k * h * (1 - h);
      } else {
        if (lb > -d + p.k) continue;
        const di = this._prim(p, x, y, z);
        const h = Math.max(0, Math.min(1, 0.5 - 0.5 * (d + di) / p.k));
        d = d + (-di - d) * h + p.k * h * (1 - h);
      }
    }
    for (let i = 0; i < nd; i++) { const dt = this.details[i], w = 1 - Math.min(1, Math.max(0, (gd[dt.g] - d) / dt.reach)); if (w > 0 && Math.abs(d) < dt.reach * 4) d += dt.fn(x, y, z) * w; }
    return d;
  }

  /** material + bone weights at a point (fills this.wMat / this.wBone) */
  attrs(x, y, z) {
    const prims = this.prims, wm = this.wMat, wb = this.wBone;
    wm.fill(0); wb.fill(0);
    let d = 1e9, first = true;
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i];
      const dx = x - p.bx, dy = y - p.by, dz = z - p.bz, lb = Math.sqrt(dx * dx + dy * dy + dz * dz) - p.br;
      if (p.op === 0) {
        if (lb > d + Math.max(p.k, p.kw, p.kc) && !first) continue;
        const di = this._prim(p, x, y, z);
        if (first) { first = false; d = di; wm[p.mat] = 1; this._pw(p, (b, w) => { wb[b] = w; }); continue; }
        const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.k));
        const hc = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.kc)), hw = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.kw));
        if (hc > 0) { for (let m = 0; m < wm.length; m++) wm[m] *= 1 - hc; wm[p.mat] += hc; }
        if (hw > 0) { for (let b = 0; b < wb.length; b++) wb[b] *= 1 - hw; this._pw(p, (b, w) => { wb[b] += hw * w; }); }
        d = d + (di - d) * h - p.k * h * (1 - h);
      } else {
        if (lb > -d + Math.max(p.k, p.kc)) continue;
        const di = this._prim(p, x, y, z);
        const h = Math.max(0, Math.min(1, 0.5 - 0.5 * (d + di) / p.k));
        if (p.recolor) { const hc = Math.max(0, Math.min(1, 0.5 - 0.5 * (d + di) / p.kc)); if (hc > 0) { for (let m = 0; m < wm.length; m++) wm[m] *= 1 - hc; wm[p.mat] += hc; } }
        d = d + (-di - d) * h + p.k * h * (1 - h);
      }
    }
  }
}
