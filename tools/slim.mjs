// slim.mjs <in.pack> <out.pack> <model> ... : keeps only the named models of a sculpt pack (src/engine/models.js reads it). What a phone never draws it should not download.
//   the sculpts of the old cast rest in art/sculpts.pack; the game only takes the cheese from them:  node tools/slim.mjs art/sculpts.pack public/models.pack cheese cheese.lo
import fs from 'node:fs'; import zlib from 'node:zlib';
const [, , IN, OUT, ...names] = process.argv; let b = fs.readFileSync(IN); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b);
const jl = b.readUInt32LE(0), meta = JSON.parse(b.subarray(4, 4 + jl).toString()), base = 4 + jl + ((4 - ((4 + jl) % 4)) % 4), parts = [], out = { ...meta, models: {} }; let at = 0;
for (const n of names) {
  const m = meta.models[n]; if (!m) throw new Error('no ' + n); const sizes = [m.nv * 6, m.nv * 3, m.nv * 4, m.nv * 4, m.nv * 4, m.nv * 4, m.ni * (m.wide ? 4 : 2), m.nv * 3], off = [];
  m.off.forEach((o, i) => { off.push(at); const c = b.subarray(base + o, base + o + sizes[i]); parts.push(c); at += c.length; const pad = (4 - at % 4) % 4; parts.push(Buffer.alloc(pad)); at += pad; });
  out.models[n] = { ...m, off };
}
const js = Buffer.from(JSON.stringify(out)), head = Buffer.alloc(4); head.writeUInt32LE(js.length, 0); const raw = Buffer.concat([head, js, Buffer.alloc((4 - ((4 + js.length) % 4)) % 4), ...parts]), gz = zlib.gzipSync(raw, { level: 9 });
fs.writeFileSync(OUT, gz); console.log(`${OUT}: ${names.length} models, ${raw.length} -> ${gz.length} bytes`);
