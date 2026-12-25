// node tools/motion/pack.mjs [--out=public/motion.pack] [--only=name,name] : builds every clip of the library and writes the pack.
// Built clips are kept in the work folder and only rebuilt when their recipe (or the tools) changed.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'fflate';
import { fileURLToPath } from 'node:url';
import { WORK } from './config.mjs';
import { NB, BONES } from './rig.mjs';
import { qmul, qconj, qrot } from './mathq.mjs';
import { REF } from '../../src/world/motionlib.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), flag = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const UP = 256, UQ = BONES.map((b) => (b === 'hips' ? 8192 : /^(sh|hip|spine|chest)/.test(b) ? 4096 : 3072));

function channel(v) {      // one row of whole numbers -> bytes: constant, first or second differences, whichever is smallest
  const n = v.length, first = [v[0] & 255, (v[0] >> 8) & 255]; if (v[0] < -32768 || v[0] > 32767) throw new Error('out of range ' + v[0]); if (v.every((x) => x === v[0])) return [0, ...first];
  const code = (k) => { const out = [k, ...first]; let d = 0; for (let i = 1; i < n; i++) { const e = v[i] - v[i - 1], r = k === 1 ? e : e - d; d = e; const z = r >= 0 ? r * 2 : -r * 2 - 1; if (z < 255) out.push(z); else out.push(255, z & 255, (z >> 8) & 255, (z >> 16) & 255); } return out; };
  const a = code(1), b = code(2), cost = (o) => { let s = 0; for (let i = 3; i < o.length; i++) s += Math.log2(1 + o[i]); return s + o.length; }; return cost(a) <= cost(b) ? a : b;
}
/** when this foot carries him and the other one is just passing it (a walk is begun there) */
function passing(M, s) { let best = 1e9, at = 0; for (let f = 0; f < M.n - 1; f++) { if (M.on[s][f] < 0.5 || M.on[1 - s][f] > 0.5) continue; const a = M.getFp(f, s), b = M.getFp(f, 1 - s), d = Math.abs(a[2] - b[2]); if (d < best) { best = d; at = f; } } return +(at / M.fps).toFixed(3); }
/** a finished Motion -> { m (manifest entry), bytes } at the clip's own frame rate, with the main mark exactly on a frame */
export function encode(M, def) {
  const fps = def.fps || 30, dur = M.dur, loop = !!M.meta.loop, n = Math.max(2, Math.round(dur * fps) + 1), rate = (n - 1) / dur, bytes = [], tmp = M.clone(), S = tmp, out = [];
  // sampling: evenly; the main mark (contact, release) is pulled onto the nearest frame
  const key = def.key || ['hit', 'release', 'peak'].find((k) => M.marks[k] !== undefined), tk = key && !loop ? M.marks[key] : null; let map = (i) => i / (n - 1) * dur;
  if (tk) { const ik = Math.round(tk * rate); if (ik > 0 && ik < n - 1) map = (i) => (i <= ik ? (i / ik) * tk : tk + ((i - ik) / (n - 1 - ik)) * (dur - tk)); }
  const at = Array.from({ length: n }, (_, i) => map(i)), W = new M.constructor(n, M.rig, fps); at.forEach((t, i) => S.sampleTo(t * M.fps, W, i));
  const put = (f) => { const v = []; for (let i = 0; i < n; i++) v.push(Math.round(f(i))); bytes.push(...channel(v)); };
  for (let c = 0; c < 3; c++) put((i) => W.p[i * 3 + c] * UP);
  let moves = false; if (!M.meta.travel) for (let i = 0; i < n * 3; i++) if (Math.abs(W.root[i]) > 0.02) { moves = true; break; }
  if (moves) for (let c = 0; c < 3; c++) put((i) => W.root[i * 3 + c] * (c < 2 ? UP : 4096));
  for (let b = 0; b < NB; b++) { const T = []; for (let i = 0; i < n; i++) { let q = W.getQ(i, b); if (REF[b]) q = qmul(qconj(REF[b]), q); if (q[3] < 0) q = q.map((x) => -x); T.push(q); } for (let c = 0; c < 3; c++) put((i) => T[i][c] * UQ[b]); }
  const on = [0, 1].map((s) => { const r = []; let a = -1; const N = M.n; for (let f = 0; f <= N; f++) { const v = f < N && M.on[s][f] > 0.5; if (v && a < 0) a = f; if (!v && a >= 0) { if (f - a > 2) r.push(+(a / M.fps).toFixed(3), +((f - 1) / M.fps).toFixed(3)); a = -1; } } return r; }); void out;
  const m = { n, fps: +rate.toFixed(4), ...(loop ? { loop: 1 } : {}), ...(M.meta.travel ? { v: +M.meta.travel.toFixed(3) } : {}), ...(moves ? { moves: 1 } : {}), ...(M.rig.name !== 'adult' ? { rig: M.rig.name } : {}), up: UP, uq: UQ, on };
  if (Object.keys(M.marks).length) m.marks = Object.fromEntries(Object.entries(M.marks).map(([k, t]) => [k, +(tk && k === key ? Math.round(tk * rate) / rate : t).toFixed(3)]));
  if (M.meta.travel && loop) m.mid = [0, 1].map((s) => passing(M, s));
  { // how far from where he began the blow lands (somebody who has the choice takes the clip that reaches as far as the target is)
    const k = ['hit', 'grab'].find((x) => M.marks[x] !== undefined); if (k) { const f = M.frame(M.marks[k]), X = M.fk(f), h = String(def.hands || M.meta.hands || 'R'), of = (b, p) => { const v = qrot(X.Q[b], p); return [X.P[b][0] + v[0], X.P[b][2] + v[2]]; };
      const p = h === 'head' ? of(4, [0, 2.35, 2.35]) : h.startsWith('foot') ? ((i) => { const a = M.getFp(f, i), v = qrot(M.getFq(f, i), [0, -0.3, 2.4]); return [a[0] + v[0], a[2] + v[2]]; })(h.endsWith('L') ? 0 : 1) : h === 'both' ? [0, 1].map((c) => (of(8, [0, -1.5, 0.3])[c] + of(12, [0, -1.5, 0.3])[c]) / 2) : of(h.endsWith('L') ? 8 : 12, [0, -1.5, 0.3]), a = M.root[f * 3 + 2], c = Math.cos(a), s = Math.sin(a); m.at = +Math.hypot(M.root[f * 3] + p[0] * c + p[1] * s, M.root[f * 3 + 1] - p[0] * s + p[1] * c).toFixed(1); } }
  for (const k of ['aka', 'tags', 'desc', 'grip', 'face', 'seat', 'tip', 'hands', 'dir', 'then', 'hold', 'high', 'low', 'top', 'prop', 'propL', 'stick', 'info']) { const v = def[k] ?? M.meta[k]; if (v !== undefined) m[k] = v; }
  return { m, bytes: Uint8Array.from(bytes) };
}
export async function buildAll({ only = null, log = console.log } = {}) {
  const { CLIPS, buildClip } = await import('./clips/index.mjs'), dir = path.join(WORK, 'built'); fs.mkdirSync(dir, { recursive: true });
  const text = (f) => fs.readFileSync(f, 'utf8'), tools = crypto.createHash('sha1').update(['mathq', 'bvh', 'rig', 'motion', 'retarget', 'ik', 'feet', 'edit', 'bake', 'pack'].map((f) => text(path.join(HERE, f + '.mjs'))).join('') + text(path.join(HERE, 'neutral.json')) + text(path.join(HERE, 'clips/kit.mjs'))).digest('hex'), files = {}, all = {}; let built = 0; const t0 = Date.now();
  for (const c of CLIPS) {
    const fh = (files[c.file] ??= crypto.createHash('sha1').update(tools + text(path.join(HERE, 'clips', c.file))).digest('hex')), key = crypto.createHash('sha1').update(tools + (c.recipe || '') + JSON.stringify({ ...c, build: undefined })).digest('hex').slice(0, 16), f = path.join(dir, `${c.name}.${c.local ? fh.slice(0, 16) : key}.json`);
    if (fs.existsSync(f)) { const j = JSON.parse(text(f)); all[c.name] = { m: j.m, bytes: Uint8Array.from(Buffer.from(j.b, 'base64')) }; continue; }
    if (only && !only.includes(c.name)) { const old = fs.readdirSync(dir).filter((x) => x.startsWith(c.name + '.')).pop(); if (old) { const j = JSON.parse(text(path.join(dir, old))); all[c.name] = { m: j.m, bytes: Uint8Array.from(Buffer.from(j.b, 'base64')) }; } continue; }
    const M = buildClip(c.name), e = encode(M, c); built++; for (const x of fs.readdirSync(dir)) if (x.startsWith(c.name + '.')) fs.rmSync(path.join(dir, x)); fs.writeFileSync(f, JSON.stringify({ m: e.m, b: Buffer.from(e.bytes).toString('base64') })); all[c.name] = e;
    log(`  ${c.name.padEnd(20)} ${M.dur.toFixed(2)}s ${e.bytes.length} bytes  ${M.meta.src || ''} ${M.meta.seam !== undefined ? 'seam ' + M.meta.seam : ''} ${M.meta.drop ? 'drop ' + M.meta.drop : ''} ${M.meta.calmed ? 'arms calmed from ' + M.meta.calmed + ' deg/s' : ''} ${M.meta.short > 0.15 ? 'SHORT ' + M.meta.short : ''} ${(M.meta.warn || []).join('; ')}`);
  }
  return { all, built, ms: Date.now() - t0 };
}
export function write(all, file) {
  let o = 0; const clips = {}, parts = []; for (const [k, { m, bytes }] of Object.entries(all)) { clips[k] = { ...m, o }; parts.push(bytes); o += bytes.length; }
  const j = new TextEncoder().encode(JSON.stringify({ clips })), b = new Uint8Array(4 + j.length + o); new DataView(b.buffer).setUint32(0, j.length, true); b.set(j, 4); let p = 4 + j.length; for (const x of parts) { b.set(x, p); p += x.length; }
  const z = gzipSync(b, { level: 9, mtime: 0 }); fs.writeFileSync(file, z); return { raw: b.length, size: z.length, json: j.length };
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const out = flag('out', path.join(HERE, '../../public/motion.pack')), only = flag('only', '') ? flag('only', '').split(',') : null, { all, built, ms } = await buildAll({ only }), r = write(all, out), sec = Object.values(all).reduce((a, x) => a + (x.m.n - 1) / x.m.fps, 0);
  console.log(`${Object.keys(all).length} clips (${built} built in ${(ms / 1000).toFixed(1)}s), ${sec.toFixed(0)} s of motion, ${(r.size / 1024).toFixed(0)} KB (${(r.raw / 1024).toFixed(0)} KB open, manifest ${(r.json / 1024).toFixed(0)} KB) -> ${out}`);
}
