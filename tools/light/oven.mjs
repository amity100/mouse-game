// oven.mjs <dump dir> <place> <baker> <out.bin> [draft|mid|final] [threads]
// Takes what dump.cjs wrote for a place, sets up its lamps, windows and sun (places.mjs), runs the baker (bake.cpp) and packs the result into the one small
// file the game loads (src/engine/lightfield.js loadLight): light per vertex (per triangle for the small dressing), the floors' light maps, the probes.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { spawnSync } from 'node:child_process';
import { PLACES } from './places.mjs';
const [dumpDir, place, baker, outFile, q = 'mid', thr = '4'] = process.argv.slice(2), dir = path.resolve(dumpDir, place) + '/', PL = PLACES[place];
const Q = { draft: [2, 24, 48, 3, 0.4], mid: [3, 48, 128, 6, 0.7], final: [4, 96, 320, 12, 1] }[q];
const f32 = (f) => { const b = fs.readFileSync(dir + f); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); }, u32 = (f) => { const b = fs.readFileSync(dir + f); return new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
const P = f32('tri.pos'), FL = u32('tri.fl'), meshes = JSON.parse(fs.readFileSync(dir + 'meshes.json')), { lights, portals } = JSON.parse(fs.readFileSync(dir + 'lights.json'));

// ---------------------------------------------------------------- who receives light: every corner of the big things, every facet of the small ones
const pts = [], alt = [], list = [];          // (alt: three other places on the same facet, for a point that lies hidden under something: a hoop round a barrel)
const triN = (t) => { const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2]; const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
for (const m of meshes) {
  if (m.kind === 'floor') continue; const tri = PL.perTri.test(m.name), t0 = m.at / 3, nt = m.n / 3, rec = { key: m.set + ':' + m.name, n: m.n, t0, tri, idx: new Uint32Array(tri ? nt : m.n) };
  const seen = new Map();
  for (let t = 0; t < nt; t++) {
    const T = t0 + t, n = triN(T), two = (FL[T] & 2) ? 2 : 1, o = T * 9, c = [(P[o] + P[o + 3] + P[o + 6]) / 3, (P[o + 1] + P[o + 4] + P[o + 7]) / 3, (P[o + 2] + P[o + 5] + P[o + 8]) / 3];
    const mixTo = (k, w) => [0, 1, 2].map((q) => c[q] + (P[o + k * 3 + q] - c[q]) * w), f8 = FL[T] & 8 ? 0.6 : 0, offN = (q) => [q[0] + n[0] * f8, q[1] + n[1] * f8, q[2] + n[2] * f8];
    const up = (q, h) => q.map((v, i) => v + n[i] * (f8 + h));      // (over it: the corner of a plaster facet that dips under a stone takes the light of the place)
    if (tri) { rec.idx[t] = pts.length / 6; pts.push(...c, n[0] * two, n[1] * two, n[2] * two); for (let k = 0; k < 3; k++) alt.push(...mixTo(k, 0.55)); continue; }
    for (let k = 0; k < 3; k++) {
      const x = P[o + k * 3], y = P[o + k * 3 + 1], z = P[o + k * 3 + 2], id = Math.round(x * 20) + ',' + Math.round(y * 20) + ',' + Math.round(z * 20) + ',' + Math.round(n[0] * 6) + ',' + Math.round(n[1] * 6) + ',' + Math.round(n[2] * 6);
      let i = seen.get(id);
      if (i === undefined) { i = pts.length / 6; seen.set(id, i); const d = Math.hypot(c[0] - x, c[1] - y, c[2] - z) || 1, s = Math.min(0.35, d * 0.12) / d, f = FL[T] & 8 ? 0.6 : 0; pts.push(x + (c[0] - x) * s + n[0] * f, y + (c[1] - y) * s + n[1] * f, z + (c[2] - z) * s + n[2] * f, n[0] * two, n[1] * two, n[2] * two); alt.push(...offN(mixTo(k, 0.5)), ...up(mixTo(k, 0.8), 0.35), ...up(mixTo(k, 0.8), 0.7)); }          // (a little towards the middle: a corner that touches the next wall is not black)
      rec.idx[t * 3 + k] = i;
    }
  }
  list.push(rec);
}
fs.writeFileSync(dir + 'pts', new Float32Array(pts)); fs.writeFileSync(dir + 'alt', new Float32Array(alt));

// ---------------------------------------------------------------- the scene file
const v = (a) => a.map((x) => (+x).toFixed(5)).join(' '), L = [], G = PL.grid, k = Q[4];
const gn = [0, 1, 2].map((a) => Math.max(2, Math.round((G.hi[a] - G.lo[a]) / G.cell[a]) + 1));
L.push(`dir ${dir}`, `out ${dir}`, `threads ${thr}`, `quality ${Q.slice(0, 4).join(' ')}`, `keymode ${PL.key ?? 2} 1`, `void ${v(PL.void || [0, 0, 0])}`, `leaf ${PL.leaf ?? 0.35}`, `fill ${v(PL.fill || [0, 0, 0, 0])}`, `bounce ${PL.bounce ?? 1}`, `emi ${PL.emi ?? 1}`);
if (PL.sun) L.push(`sun ${v(PL.sun.d)} ${v(PL.sun.c)} ${PL.sun.a ?? 0.03}`, `sunportal ${PL.sun.portal ?? 1}`);
for (const l of lights) { const K = PL.lamps[l.k] || PL.lamps[l.set + '.' + l.k]; if (!K) { console.log('? lamp ' + l.k); continue; } const X = PL.lamps[l.set + '.' + l.k] || K, s = X.i * (l.i ?? 1); if (s <= 0) continue; const d = l.d || [0, -1, 0, X.cone ?? -2], c = (l.c || X.c).map((c) => c * s); L.push(`light ${v(l.p)} ${v(c)} ${l.r ?? 1} ${v(d.slice(0, 3))} ${d[3] ?? X.cone ?? -2} 1`); }
for (const p of portals) { const K = PL.windows[p.k]; if (!K) { console.log('? window ' + p.k); continue; } L.push(`portal ${v(p.lo)} ${v(p.hi)} ${v(K[0])} ${v(K[1])}`); }
const maps = (PL.maps || []).map((m) => ({ ...m, w: Math.round(m.w * k), h: Math.round(m.h * k) })); for (const m of maps) L.push(`map ${m.x0} ${m.z0} ${m.x1} ${m.z1} ${m.y ?? 0} ${m.w} ${m.h}`);
L.push(`grid ${v(G.lo)} ${v(G.hi)} ${gn.join(' ')}`); fs.writeFileSync(dir + 'scene.txt', L.join('\n') + '\n');
console.log(`${place}: ${FL.length} triangles, ${pts.length / 6} receivers, ${lights.length} lamps, probes ${gn.join('x')}, maps ${maps.map((m) => m.w + 'x' + m.h).join(' ')}`);
if (!process.env.PACK_ONLY && spawnSync(baker, [dir + 'scene.txt'], { stdio: 'inherit' }).status !== 0) process.exit(1);          // (PACK_ONLY=1: the light is there already, only pack it again)

// ---------------------------------------------------------------- pack: light as its logarithm (14 stops), hot spots rolled off, stored as differences
const STOPS = 14, LO = -8, lg = (x) => Math.max(0, Math.min(255, Math.round((Math.log2(Math.max(1e-6, x)) - LO) / STOPS * 255))), knee = PL.knee ?? 2.4, soft = (x) => (x < knee ? x : knee + knee * Math.log(1 + (x - knee) / knee)), PI = Math.PI, gain = PL.gain ?? 1;
const conv = (r, g, b) => { const m = Math.max(r, g, b, 1e-6) / PI * gain, s = soft(m) / m; return [r / PI * gain * s, g / PI * gain * s, b / PI * gain * s]; };
const chunks = []; let off = 0; const put = (b) => { chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); const o = off; off += b.byteLength; return o; };
const code = (bytes, n, row = 0) => {          // bytes: n x (r, g, b, key) -> planes g, r - g, b - g, key; each value minus the guess from its neighbours
  const out = new Uint8Array(n * 4), pl = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
  for (let i = 0; i < n; i++) { const g = bytes[i * 4 + 1]; pl[0][i] = g; pl[1][i] = bytes[i * 4] - g; pl[2][i] = bytes[i * 4 + 2] - g; pl[3][i] = bytes[i * 4 + 3]; }
  for (let c = 0; c < 4; c++) { const d = pl[c]; for (let i = 0; i < n; i++) { let p; if (row) { const a = i % row ? d[i - 1] : 0, b = i >= row ? d[i - row] : 0; p = i % row ? (i >= row ? (a + b) >> 1 : a) : b; } else p = i ? d[i - 1] : 0; out[c * n + i] = d[i] - p; } }
  return out;
};
const meta = { name: place, meshes: {}, maps: [], probe: null }, V = f32('vtx.f32');
// one corner of a big wall that alone catches a lamp through a gap would show as a bright diamond: a corner much lighter than all but one of its neighbours is calmed down to them
{ let calmed = 0; const lum = (i) => V[i * 4] * 0.3 + V[i * 4 + 1] * 0.59 + V[i * 4 + 2] * 0.11;
  for (const m of list) {
    if (m.tri) continue; const at = m.t0, nb = new Map(), join = (a, b) => { if (a === b) return; let s = nb.get(a); if (!s) nb.set(a, s = new Set()); s.add(b); }, same = new Map();
    for (let t = 0; t < m.n / 3; t++) { if (FL[at + t] & 1) continue; const q = [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]]; for (let k = 0; k < 3; k++) { join(q[k], q[(k + 1) % 3]); join(q[k], q[(k + 2) % 3]); const o = (at + t) * 9 + k * 3, id = Math.round(P[o] * 20) + ',' + Math.round(P[o + 1] * 20) + ',' + Math.round(P[o + 2] * 20); let s = same.get(id); if (!s) same.set(id, s = new Set()); s.add(q[k]); } }
    for (const s of same.values()) if (s.size > 1 && s.size < 12) for (const a of s) for (const b of s) join(a, b);
    const fix = []; for (const [i, s] of nb) { if (s.size < 3) continue; const y = lum(i); if (y < 0.06) continue; const ys = [...s].map(lum).sort((a, b) => b - a), top = (ys[1] + ys[Math.min(2, ys.length - 1)]) / 2; if (y > top * 2.1 + 0.05) fix.push([i, (top * 1.5 + 0.05) / y]); }
    for (const [i, k] of fix) for (let c = 0; c < 3; c++) V[i * 4 + c] *= k; calmed += fix.length;
  }
  // ... and far from every lamp a wall is evenly lit: what only a few corners get through a gap between two houses is spread away, too (its cells are 5 - 10 units wide: such a corner is a whole orange diamond)
  const CELL = 12, R2 = 13 * 13; let spread = 0;
  for (const m of list) {
    if (m.tri) continue; const ids = [...new Set(m.idx)], H = new Map(), key = (x, y, z) => Math.floor(x / CELL) * 73856093 ^ Math.floor(y / CELL) * 19349663 ^ Math.floor(z / CELL) * 83492791;
    for (const i of ids) { const k = key(pts[i * 6], pts[i * 6 + 1], pts[i * 6 + 2]); let h = H.get(k); if (!h) H.set(k, h = []); h.push(i); }
    const fix = []; for (const i of ids) {
      const y = lum(i); if (y < 0.1) continue; const x0 = pts[i * 6], y0 = pts[i * 6 + 1], z0 = pts[i * 6 + 2]; let near = 1e9; for (const l of lights) { const d = (l.p[0] - x0) ** 2 + (l.p[1] - y0) ** 2 + (l.p[2] - z0) ** 2; if (d < near) near = d; } const far = Math.min(1, Math.max(0, (Math.sqrt(near) - 13) / 9)); if (far <= 0) continue;
      const ys = [], nx = pts[i * 6 + 3], ny = pts[i * 6 + 4], nz = pts[i * 6 + 5], nl = nx * nx + ny * ny + nz * nz; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of H.get(key(x0 + a * CELL, y0 + b * CELL, z0 + c * CELL)) || []) { const d = (pts[j * 6] - x0) ** 2 + (pts[j * 6 + 1] - y0) ** 2 + (pts[j * 6 + 2] - z0) ** 2; if (d < 0.6 || d > R2) continue; const mx = pts[j * 6 + 3], my = pts[j * 6 + 4], mz = pts[j * 6 + 5]; if (nx * mx + ny * my + nz * mz < 0.86 * Math.sqrt(nl * (mx * mx + my * my + mz * mz))) continue; const yj = lum(j); if (yj > 0.012) ys.push(yj); }          // (not the stones that lie hidden under the plaster: they are black, and made black patches of it)
      if (ys.length < 6) continue; ys.sort((a, b) => a - b); const md = ys[ys.length >> 1], top = md * 1.45 + 0.04; if (y > top) fix.push([i, 1 + (top / y - 1) * far]);
    }
    for (const [i, k] of fix) for (let c = 0; c < 3; c++) V[i * 4 + c] *= k; spread += fix.length;
  }
  console.log('calmed ' + calmed + ' corners, spread ' + spread); }
let hist = [];
for (const m of list) {
  const n = m.idx.length, b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const o = m.idx[i] * 4, c = conv(V[o], V[o + 1], V[o + 2]); b[i * 4] = lg(c[0]); b[i * 4 + 1] = lg(c[1]); b[i * 4 + 2] = lg(c[2]); b[i * 4 + 3] = Math.round(Math.min(1, V[o + 3]) * 31) * 8; if (!(i % 97)) hist.push(c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11); }
  meta.meshes[m.key] = { n: m.n, tri: m.tri ? 1 : 0, count: n, off: put(code(b, n)) };
}
hist.sort((a, b) => a - b); console.log('light on the set: ' + [0.05, 0.25, 0.5, 0.75, 0.95, 0.995].map((p) => p * 100 + '%: ' + hist[(hist.length * p) | 0].toFixed(3)).join('  '));
maps.forEach((m, i) => {
  const M = f32(`map${i}.f32`), n = m.w * m.h, b = new Uint8Array(n * 4), hh = []; for (let j = 0; j < n; j++) { const c = conv(M[j * 4], M[j * 4 + 1], M[j * 4 + 2]); b[j * 4] = lg(c[0]); b[j * 4 + 1] = lg(c[1]); b[j * 4 + 2] = lg(c[2]); b[j * 4 + 3] = Math.round(Math.min(1, M[j * 4 + 3]) * 31) * 8; const y = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; if (y > 0.004) hh.push(y); }
  hh.sort((a, b) => a - b); console.log(`floor ${i}: ` + [0.05, 0.25, 0.5, 0.75, 0.95, 0.995].map((p) => p * 100 + '%: ' + hh[(hh.length * p) | 0].toFixed(3)).join('  '));
  if (process.env.OVEN_PNG) { const h = Buffer.alloc(n * 3); for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) h[j * 3 + c] = 255 * Math.min(1, Math.max(0, (1 - Math.exp(-1.6 * M[j * 4 + c] / PI * gain))) ** (1 / 2.2)); fs.writeFileSync(dir + `map${i}.ppm`, Buffer.concat([Buffer.from(`P6 ${m.w} ${m.h} 255\n`), h])); }
  meta.maps.push({ x0: m.x0, z0: m.z0, x1: m.x1, z1: m.z1, w: m.w, h: m.h, off: put(code(b, n, m.w)) });
});
{ // probes: those inside walls and furniture take their neighbours' light; then ratio form (how strongly the light leans to one side, per colour)
  const R = f32('probe.f32'), n = gn[0] * gn[1] * gn[2], ok = new Uint8Array(n), S = new Float32Array(n * 12); let bad = 0;
  for (let i = 0; i < n; i++) { ok[i] = R[i * 14 + 13] < 0.22 ? 1 : 0; if (!ok[i]) bad++; for (let c = 0; c < 12; c++) S[i * 12 + c] = R[i * 14 + c]; }
  for (let it = 0; it < 40; it++) { const ch = []; for (let i = 0; i < n; i++) { if (ok[i]) continue; const x = i % gn[0], y = ((i / gn[0]) | 0) % gn[1], z = (i / (gn[0] * gn[1])) | 0; let w = 0; const s = new Float32Array(12); for (const [dx, dy, dz, k2] of [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 0, 0.6], [0, -1, 0, 0.6], [0, 0, 1, 1], [0, 0, -1, 1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= gn[0] || Y >= gn[1] || Z >= gn[2]) continue; const j = X + gn[0] * (Y + gn[1] * Z); if (ok[j] !== 1) continue; w += k2; for (let c = 0; c < 12; c++) s[c] += S[j * 12 + c] * k2; } if (w) ch.push([i, s.map((q) => q / w)]); } if (!ch.length) break; for (const [i, s] of ch) { ok[i] = 1; S.set(s, i * 12); } }
  const A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), C = new Uint8Array(n * 4), s8 = (q) => Math.max(0, Math.min(255, Math.round((q * 0.5 + 0.5) * 255)));
  for (let i = 0; i < n; i++) {
    const o = i * 12, l0 = [0, 1, 2].map((c) => Math.max(1e-5, S[o + c] * 0.282095)), rat = [0, 1, 2].map((c) => { const r = [3, 1, 2].map((q) => S[o + q * 3 + c] * 0.488603 / (3 * l0[c]) * 1.0); const l = Math.hypot(...r); return l > 0.96 ? r.map((q) => q * 0.96 / l) : r; });          // (x, y, z)
    const y = l0.map((q) => q * gain), m = Math.max(...y), s = soft(m) / m; for (let c = 0; c < 3; c++) A[i * 4 + c] = lg(y[c] * s);
    A[i * 4 + 3] = s8(rat[0][0]); B[i * 4] = s8(rat[0][1]); B[i * 4 + 1] = s8(rat[0][2]); B[i * 4 + 2] = s8(rat[1][0]); B[i * 4 + 3] = s8(rat[1][1]); C[i * 4] = s8(rat[1][2]); C[i * 4 + 1] = s8(rat[2][0]); C[i * 4 + 2] = s8(rat[2][1]); C[i * 4 + 3] = s8(rat[2][2]);
  }
  const o = put(code(A, n)); put(code(B, n)); put(code(C, n)); meta.probe = { lo: G.lo, hi: G.hi, n: gn, off: o }; console.log(`probes: ${n}, ${bad} inside things`);
}
const js = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); const raw = Buffer.concat([len, js, ...chunks]), gz = zlib.gzipSync(raw, { level: 9 });
fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, gz); console.log(`${outFile}: ${(raw.length / 1024) | 0} KB -> ${(gz.length / 1024) | 0} KB`);
