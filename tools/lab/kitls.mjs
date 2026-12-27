import fs from 'fs'; import zlib from 'zlib';
const rd = (f) => { let b = fs.readFileSync(f); if (b[0] === 0x1f) b = zlib.gunzipSync(b); const n = b.readUInt32LE(0); return JSON.parse(b.subarray(4, 4 + n).toString()).kit; };
const A = rd(process.argv[2]), B = rd(process.argv[3]), m = (j) => Object.fromEntries(Object.entries(j).map(([k, v]) => [k, v.parts.reduce((s, p) => s + p[0], 0) + ' ' + v.parts.map((p) => p[0]).join(',')]));
const a = m(A), b = m(B); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) console.log(k, a[k], '->', b[k]);
