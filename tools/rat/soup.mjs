// The bag all of TOPO's facets are thrown into, and the way it is written into a pack (the format of src/engine/models.js).
// A facet is a flat polygon with ONE painted colour per corner; polygons share no corners with each other, so every plane keeps its own paint.
import zlib from 'node:zlib';
import { earcut3, norm3, cross3 } from './planes.mjs';

/** the same polygon cut into rounder triangles (edges turned until no angle opposite an edge is too wide): a plane bends when he moves, and long splinters would show */
function plump(T, P) {
  const cosAt = (a, b, c) => { const u = [0, 1, 2].map((k) => P[b][k] - P[a][k]), v = [0, 1, 2].map((k) => P[c][k] - P[a][k]); return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1); }, nrm = (a, b, c) => cross3([0, 1, 2].map((k) => P[b][k] - P[a][k]), [0, 1, 2].map((k) => P[c][k] - P[a][k])), dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  for (let pass = 0, again = true; again && pass < 20; pass++) { again = false;
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) for (let k = 0; k < 3; k++) {
      const a = T[i][k], b = T[i][(k + 1) % 3], c = T[i][(k + 2) % 3], m = T[j].indexOf(b); if (m < 0 || T[j][(m + 1) % 3] !== a) continue; const d = T[j][(m + 2) % 3];
      if (Math.acos(Math.max(-1, Math.min(1, cosAt(c, a, b)))) + Math.acos(Math.max(-1, Math.min(1, cosAt(d, a, b)))) <= Math.PI + 1e-4) continue;
      const n0 = nrm(a, b, c), n1 = nrm(c, a, d), n2 = nrm(d, b, c); if (dot(n0, n1) <= 1e-12 || dot(n0, n2) <= 1e-12) continue; T[i] = [c, a, d]; T[j] = [d, b, c]; again = true; break; } }
  return T;
}
/** a corner: { p: [x, y, z], n: smooth normal or null, c: [r, g, b] sRGB 0..1, w: [[bone, weight], ...], ao, thin, rough, skin, fur, clean: how little of flour and sauce sticks to it (1: nothing; kept in the pack's `metal`) } */
export class Soup {
  constructor(rig) { this.rig = rig; this.v = []; this.tri = []; this.count = {}; this.part = '?'; this._m = new Map(); }
  /** everything added from here on is counted under this name */
  name(p) { this.part = p; return this; }
  /** polygon from corners (counter-clockwise seen from outside). tone 0..1: the brush-stroke byte */
  poly(cs, { tone = 0.5, n = null, flip = false } = {}) {
    if (flip) cs = cs.slice().reverse();
    if (cs.length < 3) return;
    let nn = n; if (!nn) { let x = 0, y = 0, z = 0; for (let i = 0; i < cs.length; i++) { const a = cs[i].p, b = cs[(i + 1) % cs.length].p; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } nn = norm3([x, y, z]); }
    const base = this.v.length, t = Math.max(0, Math.min(255, Math.round(tone * 255)));
    for (const c of cs) this.v.push({ part: this.part, ao: 1, thin: 0, rough: 0.85, skin: 0, fur: 0, clean: 0, ...c, n: c.n || nn, tone: t });
    const T = cs.length === 3 ? [[0, 1, 2]] : plump(earcut3(cs.map((c) => c.p), nn), cs.map((c) => c.p));
    for (const q of T) this.tri.push(base + q[0], base + q[1], base + q[2]);
    this.count[this.part] = (this.count[this.part] || 0) + T.length;
  }
  get tris() { return this.tri.length / 3; }
  /** drop triangles without area, share identical corners */
  tidy() {
    const T = [], V = this.v; let bad = 0;
    for (let i = 0; i < this.tri.length; i += 3) { const a = V[this.tri[i]].p, b = V[this.tri[i + 1]].p, c = V[this.tri[i + 2]].p, x = cross3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); if (Math.hypot(...x) < 2e-8) { bad++; continue; } T.push(this.tri[i], this.tri[i + 1], this.tri[i + 2]); }
    this.tri = T; return bad;
  }
}

/** is every closed piece the right way out? Pieces are found by their shared points; a piece with a negative volume is inside out. -> [[part, triangles, volume]] */
export function insideOut(S) {
  const id = new Map(), up = [], find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, key = (p) => p.map((x) => Math.round(x * 5e3)).join();
  const vid = S.v.map((v) => { const k = key(v.p); let i = id.get(k); if (i === undefined) { i = id.size; id.set(k, i); up.push(i); } return i; }); for (let i = 0; i < S.tri.length; i += 3) { const a = find(vid[S.tri[i]]); up[find(vid[S.tri[i + 1]])] = a; up[find(vid[S.tri[i + 2]])] = find(a); }
  const G = new Map(); for (let i = 0; i < S.tri.length; i += 3) { const g = find(vid[S.tri[i]]); let l = G.get(g); if (!l) G.set(g, l = []); l.push(i); }
  const bad = []; for (const l of G.values()) { const c = [0, 0, 0]; for (const i of l) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) c[a] += S.v[S.tri[i + k]].p[a] / (l.length * 3); let vol = 0; for (const i of l) { const [a, b, d] = [0, 1, 2].map((k) => S.v[S.tri[i + k]].p.map((x, q) => x - c[q])), x = cross3(b, d); vol += (a[0] * x[0] + a[1] * x[1] + a[2] * x[2]) / 6; } if (vol < -1e-9) bad.push([S.v[S.tri[l[0]]].part, l.length, vol]); }
  return bad;
}

/** corners { bone: weight } or [[index, weight]] -> four strongest, normalised */
export function weights(rig, w) {
  const l = (Array.isArray(w) ? w.slice() : Object.entries(w).map(([n, x]) => [rig.index(n), x])).filter((q) => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
  let s = 0; for (const q of l) s += q[1]; return l.map((q) => [q[0], q[1] / s]);
}

/** Soup -> the arrays of one model. Colours go into a palette of at most 255 entries (rounded just as much as needed) */
export function packSoup(S, extra = null) {
  S.tidy();
  const nv = S.v.length, ni = S.tri.length, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const v of S.v) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], v.p[c]); mx[c] = Math.max(mx[c], v.p[c]); }
  let pal, ids, step = 0.012;
  for (;; step *= 1.15) {
    pal = new Map(); ids = new Int32Array(nv);
    const q = (x, s) => Math.round(x / s) * s;
    for (let i = 0; i < nv; i++) { const v = S.v[i], c = v.c.map((x) => Math.max(0, Math.min(1, q(x, step)))), key = c.map((x) => x.toFixed(3)).join() + '|' + q(v.rough, 0.1).toFixed(1) + '|' + q(v.skin, 0.25) + '|' + q(v.fur, 0.25) + '|' + v.clean; let e = pal.get(key); if (!e) { e = { i: pal.size, c, rough: q(v.rough, 0.1), skin: q(v.skin, 0.25), fur: q(v.fur, 0.25), clean: v.clean }; pal.set(key, e); } ids[i] = e.i; }
    if (pal.size <= 250) break;
  }
  const mats = [...pal.values()].map((e) => ({ name: 'c' + e.i, color: e.c.map((x) => +x.toFixed(3)), rough: +e.rough.toFixed(1), skin: e.skin, fur: e.fur, ...(e.clean ? { metal: e.clean } : null) }));
  const pos = new Uint16Array(nv * 3), nor = new Int8Array(nv * 3), mat = new Uint8Array(nv * 4), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4), sk = S.v.some((v) => v.st) ? 0.3 : 0, st = new Int8Array(nv * 8);          // (st: how far a corner moves when he sits up, stand.mjs, 0.3 = the most; then how its normal changes, 2 = the most)
  for (let i = 0; i < nv; i++) {
    const v = S.v[i], l = Math.hypot(v.n[0], v.n[1], v.n[2]) || 1;
    for (let c = 0; c < 3; c++) { pos[i * 3 + c] = Math.round(65535 * (v.p[c] - mn[c]) / (mx[c] - mn[c] || 1)); nor[i * 3 + c] = Math.max(-127, Math.min(127, Math.round(127 * v.n[c] / l))); }
    mat[i * 4] = ids[i]; mat[i * 4 + 1] = ids[i]; mat[i * 4 + 3] = v.tone; if (v.st && sk) for (let c = 0; c < 3; c++) { st[i * 8 + c] = Math.round(127 * Math.max(-1, Math.min(1, v.st[c] / sk))); st[i * 8 + 4 + c] = v.sn ? Math.round(63.5 * Math.max(-2, Math.min(2, v.sn[c]))) : 0; }
    let acc = 0; const w = weights(S.rig, v.w); for (let t = 0; t < 4; t++) { const e = w[t]; si[i * 4 + t] = e ? e[0] : 0; const q = t === 0 ? 0 : e ? Math.round(255 * e[1]) : 0; sw[i * 4 + t] = q; acc += q; } sw[i * 4] = 255 - acc;
    misc[i * 4] = Math.round(255 * (0.75 + 0.25 * Math.max(0, Math.min(1, v.ao))));          // (the light of the place does the shading: never darker than 0.75)
    misc[i * 4 + 1] = Math.round(255 * Math.max(0, Math.min(1, v.thin))); misc[i * 4 + 2] = Math.round(255 * v.fur);
  }
  return { nv, ni, bmin: mn, bmax: mx, wide: nv > 65535, flow: false, mats, bones: S.rig.export(), extra, ...(sk ? { stand: sk } : null), buffers: [pos, nor, mat, si, sw, misc, nv > 65535 ? new Uint32Array(S.tri) : new Uint16Array(S.tri), ...(sk ? [st] : [])], step };
}

/** { name: packed } -> the bytes of a .pack file */
export function writePack(models) {
  const out = {}, blobs = []; let offset = 0;
  for (const [name, p] of Object.entries(models)) {
    const off = [];
    for (const b of p.buffers) { const u8 = Buffer.from(b.buffer, b.byteOffset, b.byteLength), pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); offset += pad; } off.push(offset); blobs.push(u8); offset += u8.length; }
    out[name] = { nv: p.nv, ni: p.ni, bmin: p.bmin, bmax: p.bmax, wide: p.wide, flow: false, off, mats: p.mats, bones: p.bones, extra: p.extra, ...(p.stand ? { stand: p.stand } : null) };
  }
  const json = Buffer.from(JSON.stringify({ models: out })), head = Buffer.alloc(4); head.writeUInt32LE(json.length, 0);
  const raw = Buffer.concat([head, json, Buffer.alloc((4 - ((4 + json.length) % 4)) % 4), ...blobs]);
  return { raw: raw.length, gz: zlib.gzipSync(raw, { level: 9 }) };
}
