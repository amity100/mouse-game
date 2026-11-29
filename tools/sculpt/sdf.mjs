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
const T = { sphere: 0, ellipsoid: 1, cone: 2, box: 3, torus: 4, arc: 5, cyl: 6 };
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
  /** carve: the last added primitive becomes a subtraction */
  cut() { this.prims[this.prims.length - 1].op = 1; return this; }
  /** a chain of round cones through points [[x,y,z,r], ...] */
  chain(pts, o) { for (let i = 0; i < pts.length - 1; i++) this.cone(pts[i], pts[i + 1], pts[i][3], pts[i + 1][3], o); return this; }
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

  _prim(p, x, y, z) {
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
        if (first) { first = false; d = di; wm[p.mat] = 1; for (const [b, w] of p.weights) wb[b] = w; continue; }
        const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.k));
        const hc = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.kc)), hw = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - di) / p.kw));
        if (hc > 0) { for (let m = 0; m < wm.length; m++) wm[m] *= 1 - hc; wm[p.mat] += hc; }
        if (hw > 0) { for (let b = 0; b < wb.length; b++) wb[b] *= 1 - hw; for (const [b, w] of p.weights) wb[b] += hw * w; }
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
