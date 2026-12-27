// WHAT NO LENS EVER SEES IS NOT DRAWN: the backs of the cupboards, the far side of every pot on its shelf, the inside of the walls. Which triangles those are was found out by looking: the whole
// run was played many times, in every shape of screen and with every silly way to run, and each time it was noted which triangle was behind which pixel (tools/light/sight.cjs, sightpack.mjs).
// One bit a triangle for the picture and one for the floor's mirror. A mesh that has changed since is left whole (?see=all: everything is).
import { gunzipSync } from 'fflate';

export const SIGHT = { all: typeof location !== 'undefined' && /[?&](see=all|oven=)/.test(location.search), meshes: null };

export async function loadSight(url) {
  if (SIGHT.all) return; const res = await fetch(url); if (!res.ok) throw new Error('no sight ' + url); let b;
  if (url.split('?')[0].endsWith('.txt')) { const t = atob((await res.text()).trim()); b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); } else b = new Uint8Array(await res.arrayBuffer());
  if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); const jl = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jl))); for (const m of Object.values(M)) { m.view = b.subarray(4 + jl + m.v, 4 + jl + m.v + (m.n + 7 >> 3)); m.mirror = b.subarray(4 + jl + m.m, 4 + jl + m.m + (m.n + 7 >> 3)); } SIGHT.meshes = M;
}

/** which ('view' | 'mirror') triangles of this mesh are ever seen: one bit each; null: nothing is known, keep them all */
export function eyes(mesh, which) {
  const m = SIGHT.meshes?.[mesh.userData.set + ':' + mesh.name]; if (!m) return null; const P = mesh.geometry.attributes.position, A = P.array, n = P.count / 3; if (n !== m.n) { console.warn('sight: ' + mesh.name + ' has changed (' + n + ' / ' + m.n + ')'); return null; }
  let x = 0, y = 0, z = 0; for (let i = 0; i < A.length; i += 9) { x += A[i]; y += A[i + 1]; z += A[i + 2]; } if (Math.abs(x / n - m.c[0]) + Math.abs(y / n - m.c[1]) + Math.abs(z / n - m.c[2]) > 0.02) { console.warn('sight: ' + mesh.name + ' has moved'); return null; }
  return m[which];
}

/** a geometry's arrays with only those triangles left (into: another geometry, or the same) */
export function only(g, bits, into = g) {
  const n = g.attributes.position.count / 3; let k = 0; for (let t = 0; t < n; t++) if (bits[t >> 3] >> (t & 7) & 1) k++;
  for (const [nm, a] of Object.entries(g.attributes)) { const w = a.itemSize * 3, s = a.array, d = new s.constructor(k * w); for (let t = 0, o = 0; t < n; t++) if (bits[t >> 3] >> (t & 7) & 1) for (let i = t * w, e = i + w; i < e; i++) d[o++] = s[i]; if (into === g) { a.array = d; a.count = k * 3; } else into.setAttribute(nm, new a.constructor(d, a.itemSize, a.normalized)); }
  return into;
}
