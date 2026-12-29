// WHAT NO LENS EVER SEES IS NOT DRAWN: the backs of the cupboards, the far side of every pot on its shelf, the inside of the walls. Which triangles those are was found out by looking: the whole
// run was played many times, in every shape of screen and with every silly way to run, and each time it was noted which triangle was behind which pixel (tools/light/sight.cjs, sightpack.mjs).
// One bit a triangle for the picture and one for the floor's mirror. A mesh that has changed since is left whole (?see=all: everything is).
import { Box3, Sphere } from 'three';
import { fetchBytes } from '../engine/bytes.js';

/** THE PARTS OF THE GAME: each of the three places is seen in three stretches, and in each only what shows in that stretch is drawn */
export const ZONES = [['', 'opening', 'tutorial', 'kitchen', 'table', 'bowl'], ['sled', 'ghost', 'chase'], ['traffic', 'cake', 'escape', 'storeroom', 'gap'], ['emerge', 'feet'], ['chairs', 'baby'], ['uproar', 'out'], ['alley', 'climb'], ['climb2'], ['leap', 'cheer']];
const OF = {}; ZONES.forEach((l, i) => { for (const c of l) OF[c] = i; });
/** which of them a scene belongs to (-1: none of them, everything is drawn) */
export const zoneOf = (clip) => OF[clip || ''] ?? -1;
if (typeof window !== 'undefined') window.__zone = { n: ZONES.length, of: zoneOf };

export const SIGHT = { all: typeof location !== 'undefined' && /[?&](see=all|oven=)/.test(location.search), meshes: null };

export async function loadSight(url) {
  if (SIGHT.all) return; const b = await fetchBytes(url);
  const jl = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jl))); for (const m of Object.values(M)) { m.view = b.subarray(4 + jl + m.v, 4 + jl + m.v + (m.n + 7 >> 3)); m.mirror = b.subarray(4 + jl + m.m, 4 + jl + m.m + (m.n + 7 >> 3)); for (const k in m.z) if (m.z[k] >= 0) m.z[k] = b.subarray(4 + jl + m.z[k], 4 + jl + m.z[k] + (m.n + 7 >> 3)); } SIGHT.meshes = M;
}

/** which ('view' | 'mirror') triangles of this mesh are ever seen: one bit each; null: nothing is known, keep them all; 'z': { part of the game: bits | -1, all of 'view' } */
export function eyes(mesh, which) {
  const m = SIGHT.meshes?.[mesh.userData.set + ':' + mesh.name]; if (!m) return null; const P = mesh.geometry.attributes.position, A = P.array, n = P.count / 3; if (n !== m.n) { console.warn('sight: ' + mesh.name + ' has changed (' + n + ' / ' + m.n + ')'); return null; }
  let x = 0, y = 0, z = 0; for (let i = 0; i < A.length; i += 9) { x += A[i]; y += A[i + 1]; z += A[i + 2]; } if (Math.abs(x / n - m.c[0]) + Math.abs(y / n - m.c[1]) + Math.abs(z / n - m.c[2]) > 0.02) { console.warn('sight: ' + mesh.name + ' has moved'); return null; }
  return m[which];
}

/** the box and the ball round a geometry (what three.js computes, read straight from the list: these models are large) */
export function bound(g) {
  const P = g.attributes.position.array, n = g.attributes.position.count * 3, b = g.boundingBox || (g.boundingBox = new Box3()), s = g.boundingSphere || (g.boundingSphere = new Sphere()); b.makeEmpty(); if (!n) { s.makeEmpty(); return; }
  let ax = 1e9, ay = 1e9, az = 1e9, bx = -1e9, by = -1e9, bz = -1e9, m = 0; for (let i = 0; i < n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y; if (z < az) az = z; if (z > bz) bz = z; }
  b.min.set(ax, ay, az); b.max.set(bx, by, bz); const cx = (ax + bx) / 2, cy = (ay + by) / 2, cz = (az + bz) / 2; for (let i = 0; i < n; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz, d = x * x + y * y + z * z; if (d > m) m = d; } s.center.set(cx, cy, cz); s.radius = Math.sqrt(m);
}
/** two lists of the same kind, four bytes at a time where that is possible: a vertex's colour is then one number to copy, not four */
export const words = (s, d) => (s.byteLength % 4 || d.byteLength % 4 || s.byteOffset % 4 || d.byteOffset % 4 || (s.BYTES_PER_ELEMENT < 4 && (s.length * s.BYTES_PER_ELEMENT) % 12) ? [s, d] : [new Uint32Array(s.buffer, s.byteOffset, s.byteLength / 4), new Uint32Array(d.buffer, d.byteOffset, d.byteLength / 4)]);
/** a geometry's arrays with only those triangles left (into: another geometry, or the same) */
export function only(g, bits, into = g) {
  const n = g.attributes.position.count / 3; let k = 0; for (let t = 0; t < n; t++) if (bits[t >> 3] >> (t & 7) & 1) k++;
  for (const [nm, a] of Object.entries(g.attributes)) { const S = a.array, D = new S.constructor(k * a.itemSize * 3), [s, d] = words(S, D), w = s.length / n; for (let t = 0, o = 0; t < n; t++) if (bits[t >> 3] >> (t & 7) & 1) for (let i = t * w, e = i + w; i < e; i++) d[o++] = s[i]; if (into === g) { a.array = D; a.count = k * 3; } else into.setAttribute(nm, new a.constructor(D, a.itemSize, a.normalized)); }
  return into;
}
