// THE KIT: the things of the restaurant, modelled in Blender (tools/kit) and painted corner by corner: public/kit.pack.
// Both builders can put them down:  b.put('pot', { pos, rot, scale, ... })  - FB (the sets: baked light) and Builder (loose things, lit by the probes).
//   c: colour of the part that may have any (the glaze of a jar);  tint: a colour over everything;  metal: another metal instead of copper (0xa9a9b4);  k: brighter / darker;  e: gain of the glow;  leaves: another
//   FB for the leaves and flowers (its material must show both sides)
import * as THREE from 'three';
import { gunzipSync } from 'fflate';
import { FB } from './facet.js';
import { Builder, xform } from '../engine/pbr.js';
import { KIND, edgeFlags, altitudes } from '../engine/paint.js';

export const KIT = new Map();
export async function loadKit(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('could not load ' + url); let bytes;
  if (url.split('?')[0].endsWith('.txt')) { const bin = atob((await res.text()).trim()); bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); } else bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);
  if (bytes.byteOffset & 3) bytes = bytes.slice();
  const jl = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + jl))).kit; let o = 4 + jl;
  for (const [name, m] of Object.entries(meta)) {
    const parts = []; let tris = 0;
    for (const [n, kind, r, me, e, tag, two] of m.parts) {
      const q = new Int16Array(bytes.buffer, bytes.byteOffset + o, n * 9), pos = new Float32Array(n * 9), k = m.ext / 32767; for (let i = 0; i < n * 9; i++) pos[i] = q[i] * k; o += n * 18;
      const uv = new Int16Array(bytes.buffer.slice(bytes.byteOffset + o, bytes.byteOffset + o + n * 12)); o += n * 12;
      const col = new Float32Array(n * 9); for (let i = 0; i < n * 9; i++) { const v = bytes[o + i] / 255; col[i] = v * v * 2; } o += n * 9; o += (4 - (n * 39) % 4) % 4;
      parts.push({ n, kind, r, m: me, e, tag, two: !!two, pos, uv, col, fl: null, nor: tag === 'smooth' ? rounded(pos, n) : tag === 'soft' ? rounded(pos, n, 0.86) : null }); tris += n;
    }
    KIT.set(name, { name, parts, tris, lo: m.lo, hi: m.hi });
  }
  return KIT;
}

/** the normals of a smooth piece (bubbles): every corner looks the way its neighbours do on the average (mix: ... only so far: whipped cream still shows its facets, softly) */
function rounded(P, n, mix = 1) {
  const at = new Map(), out = new Float32Array(n * 9), key = (i) => Math.round(P[i] * 500) + ',' + Math.round(P[i + 1] * 500) + ',' + Math.round(P[i + 2] * 500);
  for (let t = 0; t < n; t++) { const a = t * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let v = 0; v < 3; v++) { const k = key(a + v * 3), s = at.get(k); if (s) { s[0] += x; s[1] += y; s[2] += z; } else at.set(k, [x, y, z]); } }
  for (let i = 0; i < n * 3; i++) { const s = at.get(key(i * 3)), l = Math.hypot(...s) || 1; out[i * 3] = s[0] / l; out[i * 3 + 1] = s[1] / l; out[i * 3 + 2] = s[2] / l; }
  if (mix < 1) for (let t = 0; t < n; t++) { const a = t * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...f) || 1; for (let v = 0; v < 9; v += 3) { let q = 0; for (let c = 0; c < 3; c++) { out[a + v + c] = out[a + v + c] * mix + (f[c] / l) * (1 - mix); q += out[a + v + c] ** 2; } q = Math.sqrt(q) || 1; for (let c = 0; c < 3; c++) out[a + v + c] /= q; } }
  return out;
}
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _w = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _al = [0, 0, 0], _n = new THREE.Vector3(), hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** goes through the triangles of a thing: fn(part, w (3 world corners), offset of its first corner, the order of the corners, flags) */
function walk(K, top, o, fn) {
  _m.copy(top); if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale)); const M = _m.elements, flip = _m.determinant() < 0;
  for (const p of K.parts) {
    if (o.only && !o.only(p)) continue; const P = p.pos, F = p.fl || (p.fl = edgeFlags(P, p.n, null, p.two ? 0 : 2));
    for (let t = 0; t < p.n; t++) {
      for (let v = 0; v < 3; v++) { const s = (t * 3 + (flip ? 2 - v : v)) * 3, x = P[s], y = P[s + 1], z = P[s + 2]; _w[v].set(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); }
      let f = F[t]; if (flip) f = ((f & 3) << 4) | (f & 12) | (f >> 4); fn(p, t, flip, f);
    }
  }
}
/** the colour gains of one placed thing: per part [r, g, b] or null */
function dye(p, o, seed) {
  const k = (o.k ?? 1) * (1 + (hs(seed, 2.7) - 0.5) * (o.vary ?? 0.14)); let r = k, g = k, b = k;
  if (p.tag === 'body' && o.c !== undefined) { _c.set(o.c); r *= _c.r; g *= _c.g; b *= _c.b; }
  if (o.tint !== undefined) { _c.set(o.tint); r *= _c.r; g *= _c.g; b *= _c.b; }
  if (o.metal !== undefined && p.m > 0.5 && p.kind === KIND.copper) { _c.set(o.metal); return [k * _c.r * 3.1, k * _c.g * 3.1, k * _c.b * 3.1, 1]; }          // (its light and dark stays, the hue is the other metal's)
  return [r, g, b, 0];
}
let SEED = 0.5;
// where a thing stands on the floor there is a soft dark under it (fx.js: Blobs). A set's builder that wants them has  ground = { ys: [heights of its floors], list: [] }
const NONE = new Set(['mop', 'mopstick', 'broom', 'vine', 'ivy', 'leaf', 'crumbs', 'sprig', 'bougain', 'bougainS', 'bougaintop', 'slice', 'banner']);
function touches(K, G) {
  if (NONE.has(K.name)) return; const M = _m.elements, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < 8; i++) { const x = i & 1 ? K.hi[0] : K.lo[0], y = i & 2 ? K.hi[1] : K.lo[1], z = i & 4 ? K.hi[2] : K.lo[2]; for (let r = 0; r < 3; r++) { const v = M[r] * x + M[r + 4] * y + M[r + 8] * z + M[r + 12]; if (v < a[r]) a[r] = v; if (v > b[r]) b[r] = v; } }
  const y = G.ys.find((q) => Math.abs(a[1] - q) < 0.16), rx = (b[0] - a[0]) / 2, rz = (b[2] - a[2]) / 2; if (y === undefined || b[1] - a[1] < 0.35 || Math.min(rx, rz) < 0.3) return;
  G.list.push({ x: (a[0] + b[0]) / 2, y: y - 0.085, z: (a[2] + b[2]) / 2, rx: rx * 1.32 + 0.2, rz: rz * 1.32 + 0.2, k: rx > 2.4 ? 1.7 : 2.3 });
}
/** the altitudes of a part's triangles as bytes that are not rounded yet: a thing that is placed larger or smaller only adds to them (paint.js altByte: they are logarithms) */
function alts(P, n) {
  const H = new Float32Array(n * 3), K = 255 / 14;
  for (let t = 0, a = 0, q = 0; t < n; t++, a += 9, q += 3) {
    const ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], wx = vx - ux, wy = vy - uy, wz = vz - uz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, S = Math.sqrt(x * x + y * y + z * z);
    H[q] = (Math.log2(S / (Math.sqrt(wx * wx + wy * wy + wz * wz) || 1) || 1e-9) + 6) * K; H[q + 1] = (Math.log2(S / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1) || 1e-9) + 6) * K; H[q + 2] = (Math.log2(S / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1) || 1e-9) + 6) * K;
  }
  return H;
}
// (nearly everything in the places comes through here, some hundred thousand triangles: written out by hand for speed)
FB.prototype.put = function (name, o = {}) {
  const K = KIT.get(name); if (!K) { console.warn('kit: no ' + name); return this; }
  if (window.__put) { const q = window.__put[name] || (window.__put[name] = [0, 0]); q[0]++; q[1] += K.tris; }
  const seed = o.seed ?? (o.pos ? o.pos[0] * 0.71 + o.pos[1] * 1.37 + o.pos[2] * 0.93 : SEED++), du = Math.round(hs(seed, 1.3) * 2047), dv = Math.round(hs(seed, 7.7) * 2047), glow = o.e ?? 1;
  _m.copy(this.top); if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale)); const flip = _m.determinant() < 0, [a0, a1, a2, , b0, b1, b2, , c0, c1, c2, , d0, d1, d2] = _m.elements;
  // (is it only turned and enlarged? then its triangles keep their shape)
  const la = Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2), lb = Math.sqrt(b0 * b0 + b1 * b1 + b2 * b2), lc = Math.sqrt(c0 * c0 + c1 * c1 + c2 * c2), e = la * 1e-5, even = Math.abs(la - lb) < e && Math.abs(la - lc) < e && Math.abs(a0 * b0 + a1 * b1 + a2 * b2) < e * la && Math.abs(a0 * c0 + a1 * c1 + a2 * c2) < e * la && Math.abs(b0 * c0 + b1 * c1 + b2 * c2) < e * la, up = Math.log2(la || 1e-9) * 255 / 14;
  for (const p of K.parts) {
    if (o.only && !o.only(p)) continue; const n = p.n, P = p.pos, F = p.fl || (p.fl = edgeFlags(P, n, null, p.two ? 0 : 2)), H = even ? p.alt || (p.alt = alts(P, n)) : null, D = dye(p, o, seed), [kr, kg, kb, grey] = D, T = p.two && o.leaves ? o.leaves : this, leaf = p.kind === KIND.leaf, Du = leaf ? 0 : du, Dv = leaf ? 0 : dv, C = p.col, U = p.uv, kind = p.kind, pr = p.r, pm = p.m, pe = p.e * glow;
    let ip = T.pos.more(n * 9), it = T.tu.more(n * 6), is = T.sf.more(n * 12); const ic = T.col.more(n * 9), ib = T.pbr.more(n * 9), pos = T.pos.a, col = T.col.a, pbr = T.pbr.a, tu = T.tu.a, sf = T.sf.a; if (T.useUv) { const i = T.uv.more(n * 6); T.uv.a.fill(0, i, i + n * 6); }
    for (let t = 0, w = 0; t < n; t++) {
      const at = ip;
      for (let v = 0; v < 3; v++, w += 3) {
        const i = t * 3 + (flip ? 2 - v : v), q = i * 3, x = P[q], y = P[q + 1], z = P[q + 2]; pos[ip++] = a0 * x + b0 * y + c0 * z + d0; pos[ip++] = a1 * x + b1 * y + c1 * z + d1; pos[ip++] = a2 * x + b2 * y + c2 * z + d2;
        let r = C[q], g = C[q + 1], b = C[q + 2]; if (grey) r = g = b = r * 0.3 + g * 0.59 + b * 0.11; col[ic + w] = r * kr; col[ic + w + 1] = g * kg; col[ic + w + 2] = b * kb; pbr[ib + w] = pr; pbr[ib + w + 1] = pm; pbr[ib + w + 2] = pe; tu[it++] = U[i * 2] + Du; tu[it++] = U[i * 2 + 1] + Dv;
      }
      let f = F[t]; if (flip) f = ((f & 3) << 4) | (f & 12) | (f >> 4);
      if (H) { const h = t * 3; for (let v = 0; v < 3; v++) { const s = Math.round(H[h + (flip ? 2 - v : v)] + up); _al[v] = s < 0 ? 0 : s > 255 ? 255 : s; } }
      else { _w[0].set(pos[at], pos[at + 1], pos[at + 2]); _w[1].set(pos[at + 3], pos[at + 4], pos[at + 5]); _w[2].set(pos[at + 6], pos[at + 7], pos[at + 8]); altitudes(_w[0], _w[1], _w[2], _al); }
      for (let v = 0; v < 3; v++) { sf[is++] = kind; sf[is++] = _al[v]; sf[is++] = f; sf[is++] = 0; }
    }
    T.tris += n;
  }
  if (this.ground) touches(K, this.ground);
  return this;
};
Builder.prototype.put = function (name, o = {}) {
  const K = KIT.get(name); if (!K) { console.warn('kit: no ' + name); return this; }
  const seed = o.seed ?? SEED++, pos = [], nor = [], col = [], pbr = [], tu = [], sf = [], du = Math.round(hs(seed, 1.3) * 2047), dv = Math.round(hs(seed, 7.7) * 2047); let last = null, D = null, jt = 0, px = 0, py = 0, pz = 0;
  walk(K, this.top, o, (p, t, flip, f) => {
    if (p !== last) { last = p; D = dye(p, o, seed); }
    const [A, B, C] = _w; let nx = (B.y - A.y) * (C.z - A.z) - (B.z - A.z) * (C.y - A.y), ny = (B.z - A.z) * (C.x - A.x) - (B.x - A.x) * (C.z - A.z), nz = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    if (nx * px + ny * py + nz * pz < 0.9996) jt = t; px = nx; py = ny; pz = nz;          // (the two halves of a flat panel mirror the same thing)
    if (p.m > 0.5) { const d = 0.05; nx += (hs(jt, seed + 1.7) - 0.5) * 2 * d; ny += (hs(jt, seed + 5.3) - 0.5) * 2 * d; nz += (hs(jt, seed + 9.1) - 0.5) * 2 * d; const q = Math.hypot(nx, ny, nz); nx /= q; ny /= q; nz /= q; }
    altitudes(A, B, C, _al); const leaf = p.kind === KIND.leaf;
    for (let side = 0; side < (p.two ? 2 : 1); side++) for (let q = 0; q < 3; q++) {
      const v = side ? 2 - q : q, i = t * 3 + (flip ? 2 - v : v), w = _w[v], a = i * 3, s = side ? -1 : 1; pos.push(w.x, w.y, w.z); if (p.nor) { _n.set(p.nor[a], p.nor[a + 1], p.nor[a + 2]).transformDirection(_m); nor.push(_n.x, _n.y, _n.z); } else nor.push(nx * s, ny * s, nz * s); let r = p.col[a], g = p.col[a + 1], b = p.col[a + 2]; if (D[3]) r = g = b = r * 0.3 + g * 0.59 + b * 0.11;
      col.push(r * D[0], g * D[1], b * D[2]); pbr.push(p.r, p.m, p.e * (o.e ?? 1)); tu.push(p.uv[i * 2] + (leaf ? 0 : du), p.uv[i * 2 + 1] + (leaf ? 0 : dv)); sf.push(p.kind, _al[v], side ? ((f & 3) << 4) | (f & 12) | (f >> 4) : f, 0);
    }
  });
  const g = new THREE.BufferGeometry(), n = pos.length / 3, idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('aPbr', new THREE.BufferAttribute(new Float32Array(pbr), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('aUv', new THREE.BufferAttribute(new Int16Array(tu), 2, true)); g.setAttribute('aSf', new THREE.BufferAttribute(new Uint8Array(sf), 4, true)); if (n) this.geos.push(g); return this;
};

/** VIEWER (?kit=all | names &nogame=1 &yaw= &pitch= &cols= &pad= &light=kitchen|lamp|day): the things of the kit in rows, in the light of the real kitchen */
export async function kitView(app) {
  const { makeFacetMaterial } = await import('./facet.js'), { useProbes } = await import('../engine/lightfield.js'), { FacetBuilder, VFACET } = await import('../world/facetprops.js'), { updateCharUniforms } = await import('../engine/charmat.js'), dyn = app.params.has('dyn'), P = app.params, scene = app.scene, boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  for (const o of scene.children) if (!o.isLight) o.visible = false; scene.fog = null; scene.background = new THREE.Color(0x3a2a35); app.studio = true; app.gfx.look.dof = 0;
  const names = P.get('kit') === 'all' ? [...KIT.keys()] : P.get('kit').split(','), cols = +(P.get('cols') || Math.ceil(Math.sqrt(names.length * 1.6))), pad = +(P.get('pad') || 1.2), S = { kitchen: [-75, -10], lamp: [20, 40], range: [10, -58], day: [-90, 8] }[P.get('light') || 'kitchen'] || [-75, -10];
  const g = new THREE.Group(); let z = 0, w = 0; const mat = makeFacetMaterial({ lit: 'probe', side: THREE.DoubleSide }), rows = [];
  for (let r = 0; r * cols < names.length; r++) {
    let x = 0, dep = 0; const row = names.slice(r * cols, r * cols + cols), list = []; for (const n of row) { const K = KIT.get(n), wd = K.hi[0] - K.lo[0]; list.push([n, x - K.lo[0], K]); x += wd + pad; dep = Math.max(dep, K.hi[1] - K.lo[1]); } w = Math.max(w, x); rows.push([list, x, z]); z -= dep + pad;
  }
  // the things stand on a wall of shelves, one row over the other, so that every one is seen from the front
  for (const [list, x, y] of rows) for (const [n, px, K] of list) { const b = dyn ? new FacetBuilder() : new FB(3); b.put(n, { pos: [px - x / 2, y - (rows[0][2] + K.hi[1]) + K.hi[1] - K.lo[1] - (K.hi[1] - K.lo[1]), 0], c: [0x5f7f4a, 0xb8762a, 0xd8c8a8, 0xb5653a][KIT.size % 4] }); g.add(dyn ? b.mesh(VFACET) : b.mesh(mat, null, { cast: false })); }
  g.position.set(S[0], 60, S[1]); scene.add(g); useProbes('kitchen'); const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), cam = app.camera, yaw = +(P.get('yaw') || 20) * Math.PI / 180, pit = +(P.get('pitch') || 14) * Math.PI / 180;
  g.position.y -= c.y - 14; c.y = 14; cam.fov = 24; const d = Math.max(s.y / 2, s.x / 2 / cam.aspect) / Math.tan(cam.fov * Math.PI / 360) * 1.06 + s.z / 2; cam.position.set(c.x + Math.sin(yaw) * Math.cos(pit) * d, c.y + Math.sin(pit) * d, c.z + Math.cos(yaw) * Math.cos(pit) * d); cam.lookAt(c); cam.near = 0.5; cam.far = 900; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); app.focus.copy(c);
  const draw = () => { app.lights.lastF?.set(1e9, 0, 0); app.lights.update(app.focus, 0.016, cam); updateCharUniforms(cam, app.lights.dir, app.lights.key.color, 0.6, 0); app.gfx.render(scene, cam, 0); }; draw(); draw(); draw(); window.__ready = true; addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); draw(); draw(); });
  window.__kit = Object.fromEntries([...KIT].map(([n, k]) => [n, k.tris]));
}
