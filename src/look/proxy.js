// What a finished mesh of a set costs, brought down without anybody seeing it:
//   chunks()  the mesh in pieces that are culled one by one (all pieces draw from the same buffers: the triangles are only put in order)
//   only()    (sight.js) without the triangles no lens ever sees
//   lumps()   the same surfaces in big lumps, for the floors' mirror alone: that picture is a third as high as the screen and drawn out into streaks, nobody can count its facets
import * as THREE from 'three';
import { MIRROR_LAYER } from './floor.js';
import { eyes, only, words, bound, ZONES } from './sight.js';

/** bounding box and sphere of the triangles a..b (first and last + 1) */
function bounds(g, a, b) {
  const P = g.attributes.position.array, lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); for (let i = a * 9; i < b * 9; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < lo.x) lo.x = x; if (x > hi.x) hi.x = x; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (z < lo.z) lo.z = z; if (z > hi.z) hi.z = z; }
  g.boundingBox = new THREE.Box3(lo, hi); const c = lo.clone().add(hi).multiplyScalar(0.5); let r = 0; for (let i = a * 9; i < b * 9; i += 3) r = Math.max(r, (P[i] - c.x) ** 2 + (P[i + 1] - c.y) ** 2 + (P[i + 2] - c.z) ** 2); g.boundingSphere = new THREE.Sphere(c, Math.sqrt(r) + 0.5);
}

/** the meshes that have such lists (engine/warm.js sends them to the graphics chip while the loading bar is there) */
export const PARTED = [];

/** cut the mesh into pieces along x, y and z (cuts: { x: [..], y: [..], z: [..], seg: at which triangles a new piece begins }), each with its own bounds; eye: which triangles stay at all (sight.js). The mesh stays what it was - its place, name, visibility - and draws nothing itself: the pieces are its children */
export function chunks(mesh, cuts, eye = null, parts = null) {
  const g = mesh.geometry, P = g.attributes.position.array, n = P.length / 9, X = cuts.x || [], Y = cuts.y || [], Z = cuts.z || [], G = cuts.seg || [], at = (L, v) => { let i = 0; while (i < L.length && v >= L[i]) i++; return i; };
  const KB = (X.length + 1) * (Y.length + 1) * (Z.length + 1), K = KB * (G.length + 1), id = new Uint16Array(n), cnt = new Uint32Array(K + 1); let m = 0;
  for (let t = 0, o = 0; t < n; t++, o += 9) { if (eye && !(eye[t >> 3] >> (t & 7) & 1)) { id[t] = 65535; continue; } const c = at(X, (P[o] + P[o + 3] + P[o + 6]) / 3) + (X.length + 1) * (at(Y, (P[o + 1] + P[o + 4] + P[o + 7]) / 3) + (Y.length + 1) * at(Z, (P[o + 2] + P[o + 5] + P[o + 8]) / 3)) + KB * at(G, t); id[t] = c; cnt[c + 1]++; m++; }
  for (let c = 0; c < K; c++) cnt[c + 1] += cnt[c]; const pos = cnt.slice(), to = new Uint32Array(n); for (let t = 0; t < n; t++) to[t] = id[t] === 65535 ? 0xffffffff : pos[id[t]]++;
  for (const a of Object.values(g.attributes)) {
    const S = a.array, D = new S.constructor(m * a.itemSize * 3), [s, d] = words(S, D), w = s.length / n;
    if (w === 3) for (let t = 0, i = 0; t < n; t++, i += 3) { const q = to[t]; if (q === 0xffffffff) continue; const o = q * 3; d[o] = s[i]; d[o + 1] = s[i + 1]; d[o + 2] = s[i + 2]; }
    else for (let t = 0; t < n; t++) { if (to[t] === 0xffffffff) continue; const i = t * w, o = to[t] * w; for (let k = 0; k < w; k++) d[o + k] = s[i + k]; }
    a.array = D; a.count = m * 3;
  }
  // every part of the game has its own list of these triangles, piece by piece in the same order: { ix: the list (null: all of them), at: where each piece begins, n: how long it is }
  const own = parts && ZONES.map((_, z) => {
    const b = parts[z]; if (b === undefined) return { none: true }; if (b === -1) return null; const k = new Uint32Array(K + 1); for (let t = 0; t < n; t++) if (id[t] !== 65535 && b[t >> 3] >> (t & 7) & 1) k[id[t] + 1]++;
    for (let c = 0; c < K; c++) k[c + 1] += k[c]; const D = new Uint32Array(k[K] * 3), p = k.slice(); for (let t = 0; t < n; t++) { if (to[t] === 0xffffffff || !(b[t >> 3] >> (t & 7) & 1)) continue; const o = p[id[t]]++ * 3, v = to[t] * 3; D[o] = v; D[o + 1] = v + 1; D[o + 2] = v + 2; }
    return { ix: new THREE.BufferAttribute(D, 1), at: [], n: [], k };
  });
  const out = [];
  for (let c = 0; c < K; c++) {
    if (cnt[c + 1] === cnt[c]) continue; const q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a); q.setDrawRange(cnt[c] * 3, (cnt[c + 1] - cnt[c]) * 3); bounds(q, cnt[c], cnt[c + 1]);
    const m = new THREE.Mesh(q, mesh.material); m.name = mesh.name + '.' + out.length; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; m.layers.mask = mesh.layers.mask; m.userData.set = mesh.userData.set; mesh.add(m); out.push(m); if (own) for (const w of own) if (w?.ix) { w.at.push(w.k[c] * 3); w.n.push((w.k[c + 1] - w.k[c]) * 3); }
  }
  if (own) { mesh.userData.parts = own; PARTED.push(mesh); }
  mesh.layers.disableAll(); mesh.castShadow = false; mesh.userData.chunks = out; return out;
}

/** what the mirror sees of a mesh: its corners drawn together on a grid of `cell` units, whatever falls flat left out */
export function lumps(mesh, cell = 2) {
  const eye = eyes(mesh, 'mirror'), g = mesh.geometry, P = g.attributes.position.array, n = P.length / 3, on = (i) => !eye || eye[i / 3 >> 3] >> (i / 3 & 7) & 1, k = 1 / cell; let lo;
  if (eye) { lo = { x: 1e9, y: 1e9, z: 1e9 }; for (let i = 0; i < n; i += 3) if (on(i)) for (let o = i * 3, e = o + 9; o < e; o += 3) { if (P[o] < lo.x) lo.x = P[o]; if (P[o + 1] < lo.y) lo.y = P[o + 1]; if (P[o + 2] < lo.z) lo.z = P[o + 2]; } } else { if (!g.boundingBox) bound(g); lo = g.boundingBox.min; }
  let cap = 1 << 12; while (cap < n * 1.4) cap <<= 1; const key = new Int32Array(cap).fill(-1), slot = new Int32Array(cap), id = new Int32Array(n), S = []; let m = 0;
  for (let i = 0, o = 0; i < n; i++, o += 3) {
    if (i % 3 === 0 && !on(i)) { i += 2; o += 6; continue; }
    const q = Math.floor((P[o] - lo.x) * k + 0.37) | (Math.floor((P[o + 1] - lo.y) * k + 0.37) << 10) | (Math.floor((P[o + 2] - lo.z) * k + 0.37) << 20); let h = (Math.imul(q, 0x9e3779b1) >>> 0) & (cap - 1);
    while (key[h] !== -1 && key[h] !== q) h = (h + 1) & (cap - 1); if (key[h] === -1) { key[h] = q; slot[h] = m; S.push(0, 0, 0, 0); m++; }
    const c = id[i] = slot[h], s = c * 4; S[s] += P[o]; S[s + 1] += P[o + 1]; S[s + 2] += P[o + 2]; S[s + 3]++;
  }
  const seen = new Set(), keep = [];
  for (let i = 0; i < n; i += 3) {
    if (!on(i)) continue; let a = id[i], b = id[i + 1], c = id[i + 2]; if (a === b || b === c || a === c) continue; while (a > b || a > c) { const t = a; a = b; b = c; c = t; }      // (turned, not mirrored: the two faces of a thin thing both stay)
    const q = (a * 262144 + b) * 262144 + c; if (seen.has(q)) continue; seen.add(q); keep.push(i);
  }
  const out = new THREE.BufferGeometry();
  for (const [nm, a] of Object.entries(g.attributes)) { const S = a.array, D = new S.constructor(keep.length * 3 * a.itemSize), [s, d] = words(S, D), w = s.length / n; for (let t = 0, o = 0; t < keep.length; t++) for (let v = keep[t] * w, e = v + 3 * w; v < e; v++) d[o++] = s[v]; out.setAttribute(nm, new THREE.BufferAttribute(D, a.itemSize, a.normalized)); }
  const D = out.attributes.position.array; for (let t = 0, o = 0; t < keep.length; t++) for (let v = 0; v < 3; v++, o += 3) { const s = id[keep[t] + v] * 4; D[o] = S[s] / S[s + 3]; D[o + 1] = S[s + 1] / S[s + 3]; D[o + 2] = S[s + 2] / S[s + 3]; }
  bound(out); const r = new THREE.Mesh(out, mesh.material); r.name = mesh.name + '~'; r.layers.set(MIRROR_LAYER); r.userData.set = mesh.userData.set; r.receiveShadow = mesh.receiveShadow; return r;
}

/** all of it: the mesh without what is never seen, in pieces, and in the mirror only its lumps (cell 0: not at all) */
export function thrifty(mesh, { cuts = null, cell = 2 } = {}) {
  const l = cell ? lumps(mesh, cell) : null, eye = eyes(mesh, 'view'), g = mesh.geometry; mesh.layers.disable(MIRROR_LAYER); if (eye && !cuts && !mesh.castShadow) cuts = {};
  if (eye && !cuts) only(g, eye); if (cuts) chunks(mesh, cuts, eye, eye && eyes(mesh, 'z')); if (eye) bound(g);
  if (l) mesh.add(l); return mesh;
}

/** several meshes of one material made one, each still a piece of its own (chunks): on a phone a call costs more than what is in it. Everything thrifty() does is done to them on the way */
export function fuse(list, { name, cell = 2 } = {}) {
  const join = (L, nm) => {
    const g = new THREE.BufferGeometry(), seg = [], a0 = L[0].geometry.attributes; let n = 0; for (const m of L) { if (n) seg.push(n); n += m.geometry.attributes.position.count / 3; }
    for (const k in a0) { const S = a0[k], D = new S.array.constructor(n * 3 * S.itemSize); let o = 0; for (const m of L) { const A = m.geometry.attributes[k].array; D.set(A, o); o += A.length; } g.setAttribute(k, new S.constructor(D, S.itemSize, S.normalized)); }
    const q = new THREE.Mesh(g, L[0].material); q.name = nm; q.receiveShadow = L[0].receiveShadow; q.castShadow = L[0].castShadow; q.renderOrder = L[0].renderOrder; q.layers.mask = L[0].layers.mask; q.userData.set = L[0].userData.set; return [q, seg, n];
  };
  const low = list.map((m) => lumps(m, cell)).filter((m) => m.geometry.attributes.position.count), E = list.map((m) => eyes(m, 'view')), F = list.map((m) => eyes(m, 'z')), N = list.map((m) => m.geometry.attributes.position.count / 3), known = E.every((e) => e), total = N.reduce((a, b) => a + b, 0);
  const bits = (of) => { const B = new Uint8Array((total + 7) >> 3); let o = 0; list.forEach((_, i) => { const b = of(i); if (b) for (let t = 0; t < N[i]; t++) if (b[t >> 3] >> (t & 7) & 1) { const q = o + t; B[q >> 3] |= 1 << (q & 7); } o += N[i]; }); return B; };
  const parts = known && {}; if (known) ZONES.forEach((_, z) => { const f = F.map((q) => q[z]); if (f.every((b) => b === undefined)) return; parts[z] = f.every((b) => b === -1) ? -1 : bits((i) => (f[i] === -1 ? E[i] : f[i])); });
  const [mesh, seg] = join(list, name); mesh.layers.disable(MIRROR_LAYER); chunks(mesh, { seg }, known ? bits((i) => E[i]) : null, parts || null); bound(mesh.geometry);
  if (low.length) { const [l, s] = join(low, name + '~'); chunks(l, { seg: s }); bound(l.geometry); mesh.add(l); mesh.userData.low = l; } return mesh;
}
