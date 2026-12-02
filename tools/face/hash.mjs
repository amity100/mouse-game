// node hash.mjs <pack> [prefix] : sha1 of each model's meta+buffers
import fs from 'node:fs'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
const old = zlib.gunzipSync(fs.readFileSync(process.argv[2])), jl = old.readUInt32LE(0), meta = JSON.parse(old.subarray(4, 4 + jl).toString()), base = 4 + jl + ((4 - ((4 + jl) % 4)) % 4);
for (const [name, m] of Object.entries(meta.models)) { if (process.argv[3] && !name.startsWith(process.argv[3])) continue;
  const sizes = [m.nv * 6, m.nv * 3, m.nv * 4, m.nv * 4, m.nv * 4, m.nv * 4, m.ni * (m.wide ? 4 : 2)]; if (m.flow) sizes.push(m.nv * 3);
  const h = crypto.createHash('sha1'); h.update(JSON.stringify({ ...m, off: 0 })); m.off.forEach((o, i) => h.update(old.subarray(base + o, base + o + sizes[i])));
  console.log(name.padEnd(22), String(m.nv).padStart(6), String(m.ni / 3).padStart(6), h.digest('hex').slice(0, 12)); }
