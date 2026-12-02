// node merge.mjs out.pack base.pack a.pack:head.x[,head.y] ... : take the named models (and their .lo) from other packs
import fs from 'node:fs'; import zlib from 'node:zlib';
const rd = (f) => { const b = zlib.gunzipSync(fs.readFileSync(f)), jl = b.readUInt32LE(0), meta = JSON.parse(b.subarray(4, 4 + jl).toString()), base = 4 + jl + ((4 - ((4 + jl) % 4)) % 4); return { b, meta, base }; };
const [out, basef, ...rest] = process.argv.slice(2); const src = {}; const B = rd(basef); for (const n of Object.keys(B.meta.models)) src[n] = B;
for (const r of rest) { const [f, names] = r.split(':'); const P = rd(f); for (const n of names.split(',')) for (const k of [n, n + '.lo']) { if (!P.meta.models[k]) throw new Error('no ' + k); src[k] = P; } }
const models = {}, blobs = []; let offset = 0;
for (const [name, P] of Object.entries(src)) { const m = P.meta.models[name]; const sizes = [m.nv * 6, m.nv * 3, m.nv * 4, m.nv * 4, m.nv * 4, m.nv * 4, m.ni * (m.wide ? 4 : 2)]; if (m.flow) sizes.push(m.nv * 3); const offs = [];
  m.off.forEach((o, i) => { const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); offset += pad; } offs.push(offset); blobs.push(P.b.subarray(P.base + o, P.base + o + sizes[i])); offset += sizes[i]; }); models[name] = { ...m, off: offs }; }
const json = Buffer.from(JSON.stringify({ models })), head = Buffer.alloc(4); head.writeUInt32LE(json.length, 0);
const raw = Buffer.concat([head, json, Buffer.alloc((4 - ((4 + json.length) % 4)) % 4), ...blobs]); fs.writeFileSync(out, zlib.gzipSync(raw, { level: 9 })); console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
