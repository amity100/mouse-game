import fs from 'node:fs'; import zlib from 'node:zlib';
let b = fs.readFileSync('/home/user/mouse-game/public/kit.pack'); if (b[0] === 0x1f) b = zlib.gunzipSync(b); const n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)); console.log(Object.keys(j).slice(0, 5), JSON.stringify(Object.values(j)[0]).slice(0, 300));
const M = j.kit; for (const [k, m] of Object.entries(M)) if (m && typeof m === 'object') process.stdout.write(k + ':' + m.parts.reduce((s, p) => s + p[0], 0) + (m.lo ? '[' + m.hi.map((h, i) => (h - m.lo[i]).toFixed(1)).join('x') + ']' : '') + '  '); console.log();
