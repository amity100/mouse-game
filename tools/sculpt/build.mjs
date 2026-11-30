// Build the model pack:  node tools/sculpt/build.mjs [name ...]
// Sculpts every character, meshes it at one or two levels of detail, and writes public/models.pack (gzip).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { meshSculpt, packMesh } from './mesher.mjs';
import { decimate } from './decimate.mjs';
import { sculptMouse, finishMouse } from './models/mouse.mjs';
import { sculptCheese } from './models/cheese.mjs';
import { sculptHand, sculptBody, bodyCloth, sculptHead, finishHead, finishBody, finishHand, BODY_TYPES, FACES } from './models/human.mjs';

// THE LOOK: "painterly faceted". Every sculpt is reduced to a few hundred / thousand flat facets (tools/sculpt/decimate.mjs).
// `--smooth` on the command line builds the old dense, smooth meshes instead.
const SMOOTH = process.argv.includes('--smooth');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const want = (n) => !only.length || only.some((o) => n.startsWith(o));
const out = {}, blobs = []; let offset = 0, triIn = 0, triOut = 0;
/** importance from the bones a vertex hangs on: table = [[regexp, factor], ...] (first match wins), def = everything else */
function byBone(S, mesh, table, def = 1, extra = null) {
  const f = S.rig.bones.map((b) => { for (const [re, k] of table) if (re.test(b.name)) return k; return def; });
  return (x, y, z, v) => { let s = 0; for (let t = 0; t < 4; t++) s += (mesh.skinW[v * 4 + t] / 255) * f[mesh.skinI[v * 4 + t]]; return extra ? extra(x, y, z, s, v) : s; };
}
function add(name, S, opts, finish, facet) {
  if (!want(name)) return;
  const t0 = Date.now();
  let mesh = meshSculpt(S, opts);
  finish?.(mesh, S);
  if (facet && !SMOOTH) { const f = typeof facet === 'function' ? facet(mesh, S) : facet; triIn += mesh.index.length / 3; mesh = decimate(mesh, S, f); triOut += mesh.facets; }
  const p = packMesh(mesh);
  const offs = [];
  for (const b of p.buffers) { const u8 = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); offset += pad; } offs.push(offset); blobs.push(u8); offset += u8.length; }
  out[name] = { nv: p.nv, ni: p.ni, bmin: p.bmin, bmax: p.bmax, wide: p.wide, flow: p.flow, off: offs, mats: S.mats, bones: S.rig.export(), extra: S.extra || null };
  console.log(`${name.padEnd(16)} ${String(p.nv).padStart(6)} verts ${String(p.ni / 3).padStart(6)} tris  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

// a ready-made mesh (cloth sheets), packed the same way as a sculpted one
function addMesh(name, mesh, S, facet) {
  if (!want(name) || !mesh) return;
  if (facet && !SMOOTH) { triIn += mesh.index.length / 3; mesh = decimate(mesh, S, facet); triOut += mesh.facets; }
  const p = packMesh(mesh), offs = [];
  for (const b of p.buffers) { const u8 = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - (offset % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); offset += pad; } offs.push(offset); blobs.push(u8); offset += u8.length; }
  out[name] = { nv: p.nv, ni: p.ni, bmin: p.bmin, bmax: p.bmax, wide: p.wide, flow: p.flow, off: offs, mats: S.mats, bones: S.rig.export(), extra: null };
  console.log(`${name.padEnd(16)} ${String(p.nv).padStart(6)} verts ${String(p.ni / 3).padStart(6)} tris`);
}
// ---- how many facets, and where they must be small (the factor is "how many times finer than the trunk")
const MOUSE_IMP = [[/^(lid|brow)/, 2.6], [/^(head|jaw)/, 1.6], [/^ear/, 1.25], [/^(hand|grip)/, 2.5], [/^(ankle|toe)/, 2.3], [/^scarf/, 1.5], [/^(el|knee)/, 1.3]];
const mouseFacets = (target) => (mesh, S) => ({ target, importance: byBone(S, mesh, MOUSE_IMP), borderW: 30, even: 1.5e-3, shape: 2 });
// a head: the face is where the character is; the hat and the back of the skull can be a few big planes
const headFacets = (target) => (mesh, S) => ({ target, borderW: 60, importance: byBone(S, mesh, [[/^(lid|brow)/, 2.8], [/^jaw/, 2.0]], 1, (x, y, z, s) => {
  const k = 1 / 0.66; x *= k; y *= k; z *= k;            // (finishHead has already brought the head down to size: back to sculpting units)
  const face = Math.max(0, Math.min(1, (z - 0.2) / 1.2)) * Math.max(0, Math.min(1, (4.5 - y) / 0.6)) * Math.max(0, Math.min(1, (y + 0.6) / 0.8));
  return Math.max(s * face * 0.8, 0.8 + 0.75 * face);
}) });
const bodyFacets = (target) => (mesh, S) => ({ target, borderW: 50, importance: byBone(S, mesh, [[/^(el|hand)/, 1.35], [/^ankle/, 1.3], [/^(neck|clav)/, 1.2]]) });
{ const S = sculptMouse(); add('mouse', S, { cell: 0.0165, aoStep: 0.03, thick: 0.09 }, finishMouse, mouseFacets(1700)); add('mouse.lo', sculptMouse(), SMOOTH ? { cell: 0.03, aoStep: 0.035, thick: 0.09 } : { cell: 0.0165, aoStep: 0.03, thick: 0.09 }, finishMouse, mouseFacets(620)); }       // (the light model is the same sculpt with fewer facets: thin things - ears, scarf - survive)

add('cheese', sculptCheese(), { cell: 0.02, aoStep: 0.03, thick: 0.2 }, null, { target: 260, borderW: 30 });
add('cheese.lo', sculptCheese(), { cell: 0.062, aoStep: 0.05, thick: 0.2 }, null, { target: 120, borderW: 30 });
add('hand', sculptHand(), { cell: 0.095, aoStep: 0.2, thick: 0.7 }, finishHand(), { target: 340, borderW: 30 });
for (const [name, T] of Object.entries(BODY_TYPES)) {
  const S = sculptBody(T);
  add('body.' + name, S, { cell: 0.22, aoStep: 0.4, thick: 1.5 }, finishBody(), bodyFacets(1700)); add('body.' + name + '.lo', sculptBody(T), { cell: 0.5, aoStep: 0.5, thick: 1.5 }, finishBody(), bodyFacets(600));
  addMesh('body.' + name + '.cloth', bodyCloth(T, S), S, { target: 300, borderW: 25, even: 2e-3 });
}
for (const [name, F] of Object.entries(FACES)) { add('head.' + name, sculptHead(F), { cell: 0.125, aoStep: 0.18, thick: 0.6, smoothW: 4, relax: 4 }, finishHead(F), headFacets(1150)); add('head.' + name + '.lo', sculptHead(F), { cell: 0.26, aoStep: 0.22, thick: 0.6, smoothW: 2 }, finishHead(F), headFacets(460)); }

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
console.log(`models.pack: ${(raw.length / 1e6).toFixed(2)} MB raw -> ${(gz.length / 1e6).toFixed(2)} MB` + (triIn ? `   facets: ${triIn} -> ${triOut} triangles` : ''));
