// sightpack.mjs <dir of sight.cjs> <out.bin> [least pixels, 2] : adds up what all the runs saw, takes in every neighbour of what was seen (a triangle that shares an edge), and writes the file
// the game loads (src/look/sight.js): gzip( u32 length, json { 'set:name': { n, c: where its middle is, v, m: offsets, z: { part of the game: offset, -1: all of v } } }, one bit a triangle for the picture, one for the mirror, one for every part ).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const [dir, out, least = '2'] = process.argv.slice(2), rd = (f, T) => { const b = fs.readFileSync(path.join(dir, f)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const meshes = JSON.parse(fs.readFileSync(path.join(dir, 'meshes.json'))), G = rd('geo.f32', Float32Array), N = G.length / 9, V = new Uint32Array(N), M = new Uint32Array(N), runs = [];
const Q = {};      // (Q[zone]: what was seen in that part of the game alone)
for (const f of fs.readdirSync(dir)) { const w = f.endsWith('.view.u8') ? V : f.endsWith('.mirror.u8') ? M : null; if (!w) continue; const a = rd(f, Uint8Array); if (a.length !== N) { console.log('! ' + f + ' is of another build'); continue; } const [run, zone] = f.split('.'); if (!runs.includes(run)) runs.push(run); for (let i = 0; i < N; i++) w[i] += a[i]; if (w === V) { const q = Q[zone] ||= new Uint32Array(N); for (let i = 0; i < N; i++) q[i] += a[i]; } }
const ztot = {};
const head = {}, bits = []; let off = 0, tot = [0, 0, 0, 0, 0]; const put = (K, n) => { const b = new Uint8Array((n + 7) >> 3); for (let t = 0; t < n; t++) if (K[t]) b[t >> 3] |= 1 << (t & 7); bits.push(b); const o = off; off += b.length; return o; };
for (const m of meshes) {
  const P = G.subarray(m.at * 9, (m.at + m.n) * 9), n = m.n, E = new Map(), id = new Map(), vid = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const k = Math.round(P[i * 3] * 200) + ',' + Math.round(P[i * 3 + 1] * 200) + ',' + Math.round(P[i * 3 + 2] * 200); let v = id.get(k); if (v === undefined) id.set(k, v = id.size); vid[i] = v; }
  const S = id.size; for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const a = vid[t * 3 + e], b = vid[t * 3 + (e + 1) % 3]; if (a === b) continue; const k = Math.min(a, b) * S + Math.max(a, b); const l = E.get(k); if (l) l.push(t); else E.set(k, [t]); }
  const grow = (C, min) => { const K = new Uint8Array(n); for (let t = 0; t < n; t++) if (C[m.at + t] >= min) K[t] = 1; const R = K.slice(); for (const l of E.values()) if (l.length > 1 && l.some((t) => K[t])) for (const t of l) R[t] = 1; return [K, R]; };
  const [k1, v] = grow(V, +least), [, mi] = grow(M, +least); let x = 0, y = 0, z = 0; for (let i = 0; i < P.length; i += 9) { x += P[i]; y += P[i + 1]; z += P[i + 2]; }
  const s = (K) => K.reduce((a, b) => a + b, 0), a = [n, s(k1), s(v), s(mi)]; a.forEach((q, i) => { tot[i] += q; }); head[m.key] = { n, c: [x / n, y / n, z / n].map((q) => +q.toFixed(4)), v: put(v, n), m: put(mi, n), z: {} };
  // each part of the game: what was seen there and its neighbours. (Hardly less than all of it: the whole list serves; nothing at all: not drawn there)
  for (const [zn, C] of Object.entries(Q)) { const [, r] = grow(C, +least), k = r.reduce((a, b) => a + b, 0); if (!k) continue; (ztot[zn] ||= [0, 0])[0] += a[2]; ztot[zn][1] += k; head[m.key].z[zn] = k > a[2] * 0.93 ? -1 : put(r, n); }
  console.log(m.key.padEnd(28), String(n).padStart(7), 'seen', String(a[1]).padStart(7), 'kept', String(a[2]).padStart(7), (100 * a[2] / n).toFixed(0).padStart(3) + '%', 'mirror', String(a[3]).padStart(7), (100 * a[3] / n).toFixed(0).padStart(3) + '%');
}
const j = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32LE(j.length); const z = zlib.gzipSync(Buffer.concat([l, j, ...bits.map((b) => Buffer.from(b))]), { level: 9 }); fs.writeFileSync(out, z);
console.log('runs', runs.join(' ')); for (const [zn, t] of Object.entries(ztot)) console.log('part', zn, 'of the', t[0], 'kept in the places it shows', t[1], (100 * t[1] / t[0]).toFixed(0) + '%'); console.log('all', tot[0], 'seen', tot[1], 'kept', tot[2], (100 * tot[2] / tot[0]).toFixed(1) + '%', 'mirror', tot[3], (100 * tot[3] / tot[0]).toFixed(1) + '%', (z.length / 1024).toFixed(0) + ' KB');
