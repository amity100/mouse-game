// sightmerge.mjs <old sight.bin> <new sight.bin> <out.bin> <place,...>: the old file with the meshes of these places (kitchen | corridor | storeroom | dining | alley, as in 'place:mesh') taken from the new one.
// So a change in one place needs only the part of the game that plays there to be recorded again (sights.sh <query>), not the whole game nine times.
import fs from 'node:fs'; import zlib from 'node:zlib';
const [a, b, out, places] = process.argv.slice(2), P = new Set(places.split(','));
const read = (f) => { const z = zlib.gunzipSync(fs.readFileSync(f)), n = z.readUInt32LE(0); return { head: JSON.parse(z.subarray(4, 4 + n)), bits: z.subarray(4 + n) }; };
const A = read(a), B = read(b), keys = new Set([...Object.keys(A.head), ...Object.keys(B.head)]), head = {}, bits = []; let off = 0, took = 0;
for (const k of keys) {
  const mine = P.has(k.split(':')[0]), S = mine ? B : A, m = S.head[k]; if (!m) { if (mine) console.log('gone: ' + k); else console.log('! only in the new file: ' + k); continue; }
  const L = (m.n + 7) >> 3, put = (o) => { bits.push(S.bits.subarray(o, o + L)); const at = off; off += L; return at; }; head[k] = { ...m, v: put(m.v), m: put(m.m) }; if (mine) took++;
}
const j = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32LE(j.length); fs.writeFileSync(out, zlib.gzipSync(Buffer.concat([l, j, ...bits]), { level: 9 })); console.log(Object.keys(head).length + ' meshes, ' + took + ' of them new');
