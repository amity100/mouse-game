// What a finished mesh of a set costs, brought down without anybody seeing it:
//   chunks()  the mesh in pieces that are culled one by one (all pieces draw from the same buffers: the triangles are only put in order)
//   only()    (sight.js) without the triangles no lens ever sees
//   lumps()   the same surfaces in big lumps, for the floors' mirror alone: that picture is a third as high as the screen and drawn out into streaks, nobody can count its facets
import * as THREE from 'three';
import { MIRROR_LAYER } from './floor.js';
import { eyes, only } from './sight.js';

/** bounding box and sphere of the triangles a..b (first and last + 1) */
function bounds(g, a, b) {
  const P = g.attributes.position.array, lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9); for (let i = a * 9; i < b * 9; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < lo.x) lo.x = x; if (x > hi.x) hi.x = x; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (z < lo.z) lo.z = z; if (z > hi.z) hi.z = z; }
  g.boundingBox = new THREE.Box3(lo, hi); const c = lo.clone().add(hi).multiplyScalar(0.5); let r = 0; for (let i = a * 9; i < b * 9; i += 3) r = Math.max(r, (P[i] - c.x) ** 2 + (P[i + 1] - c.y) ** 2 + (P[i + 2] - c.z) ** 2); g.boundingSphere = new THREE.Sphere(c, Math.sqrt(r) + 0.5);
}

/** cut the mesh into pieces along x, y and z (cuts: { x: [..], y: [..], z: [..] }), each with its own bounds. The mesh stays what it was - its place, name, visibility - and draws nothing itself: the pieces are its children */
export function chunks(mesh, cuts) {
  const g = mesh.geometry, P = g.attributes.position.array, n = P.length / 9, X = cuts.x || [], Y = cuts.y || [], Z = cuts.z || [], at = (L, v) => { let i = 0; while (i < L.length && v >= L[i]) i++; return i; };
  const K = (X.length + 1) * (Y.length + 1) * (Z.length + 1), id = new Uint16Array(n), cnt = new Uint32Array(K + 1);
  for (let t = 0, o = 0; t < n; t++, o += 9) { const c = at(X, (P[o] + P[o + 3] + P[o + 6]) / 3) + (X.length + 1) * (at(Y, (P[o + 1] + P[o + 4] + P[o + 7]) / 3) + (Y.length + 1) * at(Z, (P[o + 2] + P[o + 5] + P[o + 8]) / 3)); id[t] = c; cnt[c + 1]++; }
  for (let c = 0; c < K; c++) cnt[c + 1] += cnt[c]; const pos = cnt.slice(), to = new Uint32Array(n); for (let t = 0; t < n; t++) to[t] = pos[id[t]]++;
  for (const a of Object.values(g.attributes)) { const s = a.array, w = a.itemSize * 3, d = new s.constructor(s.length); for (let t = 0; t < n; t++) { const i = t * w, o = to[t] * w; for (let k = 0; k < w; k++) d[o + k] = s[i + k]; } a.array = d; }
  const out = [];
  for (let c = 0; c < K; c++) {
    if (cnt[c + 1] === cnt[c]) continue; const q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a); q.setDrawRange(cnt[c] * 3, (cnt[c + 1] - cnt[c]) * 3); bounds(q, cnt[c], cnt[c + 1]);
    const m = new THREE.Mesh(q, mesh.material); m.name = mesh.name + '.' + out.length; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; m.layers.mask = mesh.layers.mask; m.userData.set = mesh.userData.set; mesh.add(m); out.push(m);
  }
  mesh.layers.disableAll(); mesh.castShadow = false; mesh.userData.chunks = out; return out;
}

/** what the mirror sees of a mesh: its corners drawn together on a grid of `cell` units, whatever falls flat left out */
export function lumps(mesh, cell = 2) {
  const eye = eyes(mesh, 'mirror'), g = eye ? only(mesh.geometry, eye, new THREE.BufferGeometry()) : mesh.geometry, P = g.attributes.position.array, n = P.length / 3; if (!g.boundingBox) g.computeBoundingBox(); const lo = g.boundingBox.min, k = 1 / cell;
  let cap = 1 << 12; while (cap < n * 1.4) cap <<= 1; const key = new Int32Array(cap).fill(-1), slot = new Int32Array(cap), id = new Int32Array(n), S = []; let m = 0;
  for (let i = 0, o = 0; i < n; i++, o += 3) {
    const q = Math.floor((P[o] - lo.x) * k + 0.37) | (Math.floor((P[o + 1] - lo.y) * k + 0.37) << 10) | (Math.floor((P[o + 2] - lo.z) * k + 0.37) << 20); let h = (Math.imul(q, 0x9e3779b1) >>> 0) & (cap - 1);
    while (key[h] !== -1 && key[h] !== q) h = (h + 1) & (cap - 1); if (key[h] === -1) { key[h] = q; slot[h] = m; S.push(0, 0, 0, 0); m++; }
    const c = id[i] = slot[h], s = c * 4; S[s] += P[o]; S[s + 1] += P[o + 1]; S[s + 2] += P[o + 2]; S[s + 3]++;
  }
  const seen = new Set(), keep = [];
  for (let i = 0; i < n; i += 3) {
    let a = id[i], b = id[i + 1], c = id[i + 2]; if (a === b || b === c || a === c) continue; while (a > b || a > c) { const t = a; a = b; b = c; c = t; }      // (turned, not mirrored: the two faces of a thin thing both stay)
    const q = (a * 262144 + b) * 262144 + c; if (seen.has(q)) continue; seen.add(q); keep.push(i);
  }
  const out = new THREE.BufferGeometry();
  for (const [nm, a] of Object.entries(g.attributes)) { const w = a.itemSize, s = a.array, d = new s.constructor(keep.length * 3 * w); for (let t = 0, o = 0; t < keep.length; t++) for (let v = keep[t] * w, e = v + 3 * w; v < e; v++) d[o++] = s[v]; out.setAttribute(nm, new THREE.BufferAttribute(d, w, a.normalized)); }
  const D = out.attributes.position.array; for (let t = 0, o = 0; t < keep.length; t++) for (let v = 0; v < 3; v++, o += 3) { const s = id[keep[t] + v] * 4; D[o] = S[s] / S[s + 3]; D[o + 1] = S[s + 1] / S[s + 3]; D[o + 2] = S[s + 2] / S[s + 3]; }
  out.computeBoundingBox(); out.computeBoundingSphere(); const r = new THREE.Mesh(out, mesh.material); r.name = mesh.name + '~'; r.layers.set(MIRROR_LAYER); r.userData.set = mesh.userData.set; r.receiveShadow = mesh.receiveShadow; return r;
}

/** all of it: the mesh without what is never seen, in pieces, and in the mirror only its lumps (cell 0: not at all) */
export function thrifty(mesh, { cuts = null, cell = 2 } = {}) {
  const l = cell ? lumps(mesh, cell) : null, eye = eyes(mesh, 'view'), g = mesh.geometry; mesh.layers.disable(MIRROR_LAYER); if (eye) { only(g, eye); g.computeBoundingBox(); g.computeBoundingSphere(); }
  if (cuts) chunks(mesh, cuts); if (l) mesh.add(l); return mesh;
}
