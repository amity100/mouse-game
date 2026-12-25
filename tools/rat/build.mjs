// Builds TOPO:  node tools/rat/build.mjs [--out=public/rat.pack] [--draft=folder] [--fresh]
//   rat      the near model (about 7,000 triangles)      rat.lo   the far one (about 2,500)
// Clay (sculpt.mjs) -> planes (planes.mjs) + hand-built parts (parts.mjs) + tufts (fur.mjs), painted (paint.mjs), packed (soup.mjs).
// The slow step (meshing the clay, ~12 s) is cached in the system's temp folder under a hash of the sculpt.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ratRig, HS } from './rig.mjs';
import { clayBody, cageBody, clayHead, cageHead, clayJaw, clayKnot } from './sculpt.mjs';
import { meshSculpt, smoothField } from '../sculpt/mesher.mjs';
import { mPoint, mInv } from '../sculpt/sdf.mjs';
import { leftHalf } from './half.mjs';
import { chisel } from './planes.mjs';
import { Soup, packSoup, writePack, insideOut } from './soup.mjs';
import { ears, hands, feet, tail, band, lids, whiskers, mouth, rng } from './parts.mjs';
import { BOX, C, coat, coatHead, coatNeck, luck, mix } from './paint.mjs';
import { tufts } from './fur.mjs';
import { mirrorBone, EYE, TAIL } from './rig.mjs';
import { LID } from './parts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), arg = (n, d) => (process.argv.find((a) => a.startsWith('--' + n + '=')) || '').slice(n.length + 3) || d;
const t0 = Date.now(), lap = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s  ${s}`);
const hash = crypto.createHash('sha1'); for (const f of ['sculpt.mjs', 'rig.mjs', '../sculpt/sdf.mjs', '../sculpt/mesher.mjs']) hash.update(fs.readFileSync(path.join(here, f))); const key = hash.digest('hex').slice(0, 12);
const cacheDir = path.join(os.tmpdir(), 'topo-rat-cache'); fs.mkdirSync(cacheDir, { recursive: true });

/** the dense mesh of a clay, with the bone weights of its cage (W: per vertex, all bones) */
function clay(name, make, cage, cell, smooth = 5) {
  const file = path.join(cacheDir, `${name}-${key}-${cell}.json`);
  if (!process.argv.includes('--fresh') && fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file)); const F = (a) => Float32Array.from(a), U = (a) => Uint8Array.from(a); return { position: F(j.position), normal: F(j.normal), index: j.index, mat: U(j.mat), misc: U(j.misc), nv: j.nv, rep: Int32Array.from(j.rep), cell: j.cell, W: F(j.W), nb: j.nb }; }
  const S = make(), m = meshSculpt(S, { cell, aoStep: cell * 2, thick: cell * 6 }), G = (cage || make)(), nb = S.rig.bones.length; let W = new Float32Array(m.nv * nb);
  for (let v = 0; v < m.nv; v++) { G.attrs(m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]); let s = 0; for (let b = 0; b < nb; b++) s += G.wBone[b]; for (let b = 0; b < nb; b++) W[v * nb + b] = G.wBone[b] / (s || 1); }
  W = smoothField(m, W, nb, smooth);
  const o = { position: Array.from(m.position, (x) => +x.toFixed(6)), normal: Array.from(m.normal, (x) => +x.toFixed(4)), index: Array.from(m.index), mat: Array.from(m.mat), misc: Array.from(m.misc), nv: m.nv, rep: Array.from(m.rep), cell, W: Array.from(W, (x) => +x.toFixed(4)), nb };
  fs.writeFileSync(file, JSON.stringify(o)); lap(`${name}: ${m.index.length / 3} triangles of clay`);
  return { ...m, W, nb };
}
const wOf = (m, v) => { const o = []; for (let b = 0; b < m.nb; b++) { const w = m.W[v * m.nb + b]; if (w > 0.01) o.push([b, w]); } return o; };

const rig = ratRig(), iHead = mInv(rig.world('head')), toHead = (p) => mPoint(iHead, p).map((v) => v / HS);
const mirrorW = (w) => w.map(([b, x]) => [rig.index(mirrorBone(rig.bones[b].name)), x]);

const solids = {};
function model(name, o) {
  const S = new Soup(rig), R = rng(77), luck2 = () => [R(), R()];
  // ---------------------------------------------------------------- trunk
  const mb = clay('body', clayBody, cageBody, 0.0165), cb = chisel(mb, { planes: o.body, cls: (a, b, c, x) => (x >= 0 ? 1 : 0), compact: 0.03, minEdge: o.weld, move: 0.04, log: name + ' body', weight: (x, y, z) => (Math.abs(x) < 0.1 && y < 0.2 ? 0.6 : z > 0.05 ? 1.35 : z < -0.08 && y > 0.16 ? 0.62 : 0.9) });          // (big planes on rump and haunch, smaller ones towards the shoulders; none crosses the middle line: the spine is an edge)
  S.name('body');
  for (const p of cb.polys) { const r = luck2(), cc = coat(p.c, p.n, r); S.poly(p.loop.map((v) => { const q = cb.pos.get(v); return { p: q, n: [mb.normal[v * 3], mb.normal[v * 3 + 1], mb.normal[v * 3 + 2]], w: wOf(mb, v), c: mix(cc, coat(q, p.n, r), 0.3), ao: mb.misc[v * 4] / 255, rough: 0.9, fur: 0.5 }; }), { n: p.n, tone: R() }); }
  // ---------------------------------------------------------------- head (half, mirrored) and jaw
  for (const [part, make, cage, cell, K] of [['head', clayHead, cageHead, 0.0105, o.head], ['jaw', clayJaw, null, 0.0085, o.jaw]]) {
    const m = leftHalf(clay(part, make, cage, cell, 3)), cut = chisel(m, { planes: K, cls: (a) => m.mat[a * 4], compact: 0.05, minEdge: cell * (o.lo ? 3 : 1.6), move: cell * 2.4, sym: true, log: name + ' ' + part, weight: (x, y, z) => { const h = toHead([x, y, z]); return part === 'jaw' ? 1 : h[2] < -0.02 ? 0.75 : 1 + 0.5 * Math.max(0, Math.min(1, (h[2] - 0.05) / 0.1)) + (h[2] > 0.23 && h[1] < 0.0 ? 0.7 : 0); } }); S.name(part);
    for (const p of cut.polys) {
      const r = luck2(), h = toHead(p.c), kind = ['fur', 'nose', 'mouth', 'skin', 'socket', 'pad'][p.cls], tone = R(), neck = part === 'head' && h[2] < -0.02 && (h[1] < -0.02 || h[2] < -0.11); let n = p.n; if (Math.abs(n[0]) < 0.12 && p.loop.filter((v) => Math.abs(cut.pos.get(v)[0]) < 1e-5).length > 1) { const l = Math.hypot(n[1], n[2]); n = [0, n[1] / l, n[2] / l]; }
      const col = (q) => (kind === 'nose' ? luck(C.nose, r, 0.08, 0.2) : kind === 'mouth' ? C.mouth : kind === 'socket' ? mix(C.dusk, C.ash, 0.35) : kind === 'pad' ? luck(C.white, r, 0.05, 0.2) : part === 'jaw' ? luck(mix(C.cream, C.sand, 0.25), r, 0.08, 0.2) : neck ? coatNeck(q, p.n, r) : coatHead(toHead(q), p.n, r));
      const cs = p.loop.map((v) => { const q = cut.pos.get(v); return { p: q, n: [m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2]], w: wOf(m, v), c: mix(col(p.c), col(q), 0.25), ao: kind === 'mouth' ? 0.5 : m.misc[v * 4] / 255, rough: kind === 'nose' ? 0.4 : 0.88, skin: kind === 'nose' ? 1 : 0, thin: kind === 'nose' ? 0.5 : 0, fur: kind === 'nose' || kind === 'mouth' ? 0 : 0.5, clean: kind === 'mouth' ? 1 : 0 }; });
      S.poly(cs, { n: p.n, tone }); S.poly(cs.map((c) => ({ ...c, p: [-c.p[0], c.p[1], c.p[2]], n: [-c.n[0], c.n[1], c.n[2]], w: mirrorW(c.w) })).reverse(), { n: [-p.n[0], p.n[1], p.n[2]], tone });
    }
  }
  // ---------------------------------------------------------------- the rest
  if (!solids.b) { solids.b = clayBody(); solids.h = clayHead(); }
  const solid = (x, y, z) => Math.min(solids.b.dist(x, y, z), solids.h.dist(x, y, z));
  S.name('ears'); ears(S, BOX, o.ears);
  S.name('hands'); hands(S, BOX, o.digits); S.name('feet'); feet(S, BOX, o.digits);
  S.name('tail'); tail(S, BOX, o.tail);
  S.name('scarf'); const rows = band(S, BOX, solid, o.band);
  { const m = clay('knot', clayKnot, null, 0.0065, 2), cut = chisel(m, { planes: o.knot, compact: 0.05, minEdge: 0.011, move: 0.014, log: name + ' knot' }); S.name('knot'); for (const p of cut.polys) { const r = luck2(); S.poly(p.loop.map((v) => { const ao = m.misc[v * 4] / 255; return { p: cut.pos.get(v), n: [m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2]], w: [[rig.index('knot'), 1]], c: luck(mix(C.scarfFold, mix(C.scarf, C.scarfLit, 0.35), Math.max(0, Math.min(1, (ao - 0.35) / 0.5))), r, 0.1, 0.2), ao, rough: 0.8, thin: 0.2, clean: 0.55 }; }), { n: p.n, tone: R() }); } }
  S.name('lids'); lids(S, BOX, o.lids); S.name('mouth'); mouth(S, BOX, (x, y, z) => solids.h.dist(x, y, z)); if (o.whiskers) { S.name('whiskers'); whiskers(S, BOX, o.whiskers); }
  S.name('tufts'); tufts(S, { body: mb, head: clay('head', clayHead, cageHead, 0.0105, 3), wOf, toHead, solid, rows, lo: !!o.lo });
  { const b = {}; for (const [q, n] of insideOut(S)) { b[q] = b[q] || [0, 0]; b[q][0]++; b[q][1] += n; } for (const q in b) lap(`   INSIDE OUT? ${q}: ${b[q][0]} pieces, ${b[q][1]} triangles`); }
  S.tidy(); lap(`${name}: ${S.tris} triangles   ` + Object.entries(S.count).map(([k, v]) => k + ' ' + v).join(', '));
  return S;
}

const near = model('rat', { body: 196, head: 150, jaw: 22, knot: 26, weld: 0.03, ears: { n: 16, m: 8 }, digits: { sides: 4 }, tail: { sides: 6, rings: 14 }, band: { n: 18, pleats: 6 }, lids: { seg: 8 }, whiskers: { n: 7, segs: 5 } });
const far = arg('draft') && !process.argv.includes('--lo') ? null : model('rat.lo', { lo: true, body: 116, head: 48, jaw: 10, knot: 12, weld: 0.04, ears: { n: 10, m: 5, veins: false }, digits: { sides: 3, lo: true }, tail: { sides: 4, rings: 7 }, band: { n: 11, pleats: 2 }, lids: { seg: 4 }, whiskers: null });
export { near, far };
if (arg('draft')) { const { drafts } = await import('./drafts.mjs'); await drafts(near, far, arg('draft')); lap('drafts'); }
else {
  // what the game has to know besides the bones (src/world/rat/rat.js)
  const extra = { HS, tail: TAIL, eye: { r: EYE.r * HS, yaw: EYE.yaw }, lid: LID, mouth: [0, -0.002, 0.0], cloth: { red: C.scarf, lit: C.scarfLit, fold: C.scarfFold, exit: [0.036, 0.018, -0.072, 0.028] } };
  const packs = { rat: packSoup(near, extra), 'rat.lo': packSoup(far, extra) }, p = writePack(packs), out = arg('out', path.join(here, '../../public/rat.pack')); fs.writeFileSync(out, p.gz);
  lap(`${out}: ${(p.raw / 1e3).toFixed(0)} kB raw, ${(p.gz.length / 1e3).toFixed(0)} kB packed; near ${packs.rat.nv} corners, ${packs.rat.mats.length} paints; far ${packs['rat.lo'].nv} corners`);
}
