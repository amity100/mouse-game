// Build the model pack:  node tools/sculpt/build.mjs [name ...]
// Sculpts every character, meshes it at one or two levels of detail, and writes public/models.pack (gzip).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { meshSculpt, packMesh } from './mesher.mjs';
import { sculptMouse, finishMouse } from './models/mouse.mjs';
import { sculptCheese } from './models/cheese.mjs';
import { sculptHand, sculptBody, bodyCloth, sculptHead, finishHead, finishBody, finishHand, BODY_TYPES, FACES } from './models/human.mjs';

const only = process.argv.slice(2);
const want = (n) => !only.length || only.some((o) => n.startsWith(o));
const out = {}, blobs = []; let offset = 0;
function add(name, S, opts, finish) {
  if (!want(name)) return;
  const t0 = Date.now();
  const mesh = meshSculpt(S, opts);
  finish?.(mesh, S);
  const p = packMesh(mesh);
  const offs = [];
  for (const b of p.buffers) { const u8 = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); offset += pad; } offs.push(offset); blobs.push(u8); offset += u8.length; }
  out[name] = { nv: p.nv, ni: p.ni, bmin: p.bmin, bmax: p.bmax, wide: p.wide, flow: p.flow, off: offs, mats: S.mats, bones: S.rig.export(), extra: S.extra || null };
  console.log(`${name.padEnd(16)} ${String(p.nv).padStart(6)} verts ${String(p.ni / 3).padStart(6)} tris  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

// a ready-made mesh (cloth sheets), packed the same way as a sculpted one
function addMesh(name, mesh, S) {
  if (!want(name) || !mesh) return;
  const p = packMesh(mesh), offs = [];
  for (const b of p.buffers) { const u8 = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); offset += pad; } offs.push(offset); blobs.push(u8); offset += u8.length; }
  out[name] = { nv: p.nv, ni: p.ni, bmin: p.bmin, bmax: p.bmax, wide: p.wide, flow: p.flow, off: offs, mats: S.mats, bones: S.rig.export(), extra: null };
  console.log(`${name.padEnd(16)} ${String(p.nv).padStart(6)} verts ${String(p.ni / 3).padStart(6)} tris`);
}
{ const S = sculptMouse(); add('mouse', S, { cell: 0.0165, aoStep: 0.03, thick: 0.09 }, finishMouse); add('mouse.lo', sculptMouse(), { cell: 0.03, aoStep: 0.035, thick: 0.09 }, finishMouse); }

add('cheese', sculptCheese(), { cell: 0.02, aoStep: 0.03, thick: 0.2 });
add('cheese.lo', sculptCheese(), { cell: 0.062, aoStep: 0.05, thick: 0.2 });
add('hand', sculptHand(), { cell: 0.095, aoStep: 0.2, thick: 0.7 }, finishHand());
for (const [name, T] of Object.entries(BODY_TYPES)) {
  const S = sculptBody(T);
  add('body.' + name, S, { cell: 0.22, aoStep: 0.4, thick: 1.5 }, finishBody()); add('body.' + name + '.lo', sculptBody(T), { cell: 0.5, aoStep: 0.5, thick: 1.5 }, finishBody());
  addMesh('body.' + name + '.cloth', bodyCloth(T, S), S);
}
for (const [name, F] of Object.entries(FACES)) { add('head.' + name, sculptHead(F), { cell: 0.125, aoStep: 0.18, thick: 0.6, smoothW: 4, relax: 4 }, finishHead(F)); add('head.' + name + '.lo', sculptHead(F), { cell: 0.26, aoStep: 0.22, thick: 0.6, smoothW: 2 }, finishHead(F)); }

// keep models that were not rebuilt this time
const file = 'public/models.pack';
if (only.length && fs.existsSync(file)) {
  const old = zlib.gunzipSync(fs.readFileSync(file)), jl = old.readUInt32LE(0), meta = JSON.parse(old.subarray(4, 4 + jl).toString()), base = 4 + jl + ((4 - ((4 + jl) % 4)) % 4);
  for (const [name, m] of Object.entries(meta.models)) {
    if (out[name]) continue;
    const sizes = [m.nv * 6, m.nv * 3, m.nv * 4, m.nv * 4, m.nv * 4, m.nv * 4, m.ni * (m.wide ? 4 : 2)], offs = []; if (m.flow) sizes.push(m.nv * 3);
    m.off.forEach((o, i) => { const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); offset += pad; } offs.push(offset); blobs.push(new Uint8Array(old.subarray(base + o, base + o + sizes[i]))); offset += sizes[i]; });
    out[name] = { ...m, off: offs };
  }
}
const json = Buffer.from(JSON.stringify({ models: out }));
const head = Buffer.alloc(4); head.writeUInt32LE(json.length, 0);
const pad = Buffer.alloc((4 - ((4 + json.length) % 4)) % 4);
const raw = Buffer.concat([head, json, pad, ...blobs.map((b) => Buffer.from(b.buffer, b.byteOffset, b.byteLength))]);
const gz = zlib.gzipSync(raw, { level: 9 });
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync(file, gz);
console.log(`models.pack: ${(raw.length / 1e6).toFixed(2)} MB raw -> ${(gz.length / 1e6).toFixed(2)} MB`);
