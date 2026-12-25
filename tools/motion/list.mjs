// list.mjs [motion.pack] : every movement there is: seconds, marks, tags, speed over the ground, what it runs on into
import fs from 'node:fs'; import { gunzipSync } from 'node:zlib';
let b = fs.readFileSync(process.argv[2] || 'public/motion.pack'); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b);
const J = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString());
for (const [k, m] of Object.entries(J.clips)) { const { marks, tags, aka, loop, next, speed, at } = m, T = m.T ?? m.dur ?? m.len ?? (m.n && m.fps ? m.n / m.fps : ''); console.log(k.padEnd(16), typeof T === 'number' ? T.toFixed(2) + ' s' : '', loop ? 'loop' : '', speed ? speed + ' u/s' : '', at !== undefined ? 'reaches ' + at : '', next ? '-> ' + next : '', JSON.stringify(marks || {}).replace(/"/g, ''), (tags || []).join(' '), aka ? 'also: ' + aka.join(' ') : ''); }
