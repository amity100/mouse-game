// "Painterly faceted" geometry: a triangle-soup builder. Every triangle is its own flat facet (no shared normals), gets a
// slightly different tone, and every vertex carries a painted colour, roughness / metalness / glow and a BAKED LIGHT colour
// (dozens of lamps and fires cost nothing at run time: they are painted into the vertices once, per mood).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { xform } from '../engine/pbr.js';
import { LF, LIGHT, enc, GLSL_DEC, GLSL_CURVE, GLSL_FRAG_PARS, probeLit, noSceneLights } from '../engine/lightfield.js';
import { Rows } from '../engine/util.js';
import { bound } from './sight.js';
import { KIND, kindOf, edgeFlags, geoKey, altitudes, Lay, uv16, paintInto, paintGlass } from '../engine/paint.js';

const _c = new THREE.Color(), _c2 = new THREE.Color(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _al = [0, 0, 0], _lay = new Lay(), _uvs = [];
const matOf = (b, o, c, r, m, e) => { const k = o.mat ?? b.mat; return k !== undefined ? (typeof k === 'string' ? KIND[k] : k) : kindOf(c, r, m, e); };
export const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function rng(seed = 1) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// low-count primitives: the segment counts are chosen so that the facets show
export const GEO = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cbox: (w, h, d, r = 0.3) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.45, h * 0.45, d * 0.45)),      // chamfered edges
  cyl: (rt, rb, h, seg = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open),
  cone: (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg),
  lathe: (pts, seg = 8) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg),             // profile [[radius, y]...] bottom to top = faces outwards
  ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
  torus: (R, r, rs = 5, ts = 10, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
};

// (the old wet floor's list of lamps: the floors are src/look/floor.js now; the sets still fill it, the dust and the glows read it)
export const WET = { n: 24, pos: { value: [] }, col: { value: [] }, gain: { value: 1 }, amb: { value: 1 } };
for (let i = 0; i < WET.n; i++) { WET.pos.value.push(new THREE.Vector4(0, -999, 0, 1)); WET.col.value.push(new THREE.Vector3()); }
export const SET = { key: { value: 1 } };
export function setWetLights() {}

/** the material of everything built with FB. The colour, roughness, metal and glow are painted per vertex (aCol, aMg); the light is either the
 *  light of its place, computed offline and kept per vertex (aLit: rgb + how much of it comes from ONE side, which a moving shadow can take away),
 *  or - lit: 'probe', for the pieces of a set that move - read from the probes of the room, like the people. */
export function makeFacetMaterial(opts = {}) {
  const probe = opts.lit === 'probe'; opts = { ...opts }; delete opts.wet; delete opts.lit;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...opts }), tex = !!opts.map;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LF);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 aCol; attribute vec4 aMg; centroid varying vec4 vCol; centroid varying vec2 vMg;${probe ? '' : ` attribute vec4 aLit; centroid varying vec4 vLit; uniform vec3 uSetGain; ${GLSL_DEC} ${GLSL_CURVE}`}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCol = vec4(aCol.rgb * aCol.rgb, aCol.a); vMg = vec2(aMg.x, aMg.y * aMg.y * 16.0);${probe ? '' : ' vLit = vec4(lfCurve(lfDec(aLit.rgb) * uSetGain), aLit.a);'}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\ncentroid varying vec4 vCol; centroid varying vec2 vMg;${probe ? '' : ' centroid varying vec4 vLit;'}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = paintColour(diffuseColor.rgb * vCol.rgb);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = paintRough(clamp(vCol.a, 0.06, 1.0));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 nGeo = normal; normal = paintNormal(normal);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMg.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vMg.y;');
    paintInto(sh); if (probe) return probeLit(sh, { kind: 'vSf.x', white: '(abs(vSf.x - 9.0) < 0.5 ? 0.0 : 1.0)', paint: 'E = lfLinen(E, alb, vSf.x); ' + paintGlass('vMg.y') });
    sh.fragmentShader = noSceneLights(sh.fragmentShader).replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${GLSL_FRAG_PARS}`)
      .replace('#include <aomap_fragment>', `{
  vec3 vd = normalize(vViewPosition), alb = diffuseColor.rgb; float ndv = clamp(dot(normal, vd), 0.0, 1.0), me = metalnessFactor;
  float shd = lfShadow(); vec3 keyV = normalize((viewMatrix * vec4(uKeyW, 0.0)).xyz), upV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, dN = normal - nGeo;
  vec3 E = vLit.rgb * (1.0 - uShK * vLit.a * (1.0 - shd)); E *= 1.0 + clamp(dot(dN, keyV) * (0.55 + 0.9 * vLit.a) + dot(dN, upV) * 0.3, -0.6, 1.0); { float lm = dot(E, vec3(0.3, 0.59, 0.11)); E *= mix(vec3(0.84, 0.86, 1.32), vec3(1.0), smoothstep(0.02, 0.3, lm)); }
  { float fk = abs(vSf.x - 9.0) < 0.5 ? 0.9 : 0.26, fs = smoothstep(0.06, 0.82, clamp(dot(nGeo, vd), 0.0, 1.0)); E *= mix(vec3(1.0), mix(vec3(0.54, 0.50, 0.66), vec3(1.20, 1.13, 1.02), fs), fk); } E = lfLinen(E, alb, vSf.x); E += uAmb + lfFlare(-vViewPosition, normal);
  { float wg = smoothstep(0.34, 0.66, dot(alb, vec3(0.3, 0.59, 0.11))) * step(abs(vSf.x - 13.0), 0.5), ye = dot(E, vec3(0.3, 0.59, 0.11)); if (ye > 0.42) E *= mix(1.0, (0.42 + 0.32 * (1.0 - exp(-(ye - 0.42) / 0.32))) / ye, wg); }          // (white china under a lamp is peach, never burnt out)
  { float tg = step(abs(vSf.x - 4.0), 0.5) * smoothstep(1.12, 1.5, alb.g / max(alb.r, 1e-3)), te = dot(E, vec3(0.3, 0.59, 0.11)); if (te > uTeal.x) E *= mix(vec3(1.0), (uTeal.x + uTeal.y * (1.0 - exp(-(te - uTeal.x) / uTeal.y))) / te * mix(vec3(1.0), vec3(1.0 + uTeal.z, 1.0 - 0.18 * uTeal.z, 1.0), smoothstep(uTeal.x, uTeal.x * 3.0, te)), tg); }          // (green paint under a lamp turns warm and stays paint: it never glows like a sign)
  if (abs(vSf.x - 13.0) < 0.5 && vMg.y > 0.002) { vec3 sp; vec3 gls = glassLook(nGeo, ndv, alb, dot(E, vec3(0.3, 0.59, 0.11)) * 1.2, sp); reflectedLight.indirectDiffuse += gls; reflectedLight.indirectSpecular += sp; alb = vec3(0.0); roughnessFactor = min(roughnessFactor, 0.09); }          // (glass)
  // (where little light comes, it is cool) the relief: what turns towards the light takes more of it
  float stl = lfIsSteel(alb, me, vSf.x); reflectedLight.indirectDiffuse += alb * (1.0 - me) * (1.0 - stl) * lfOchre(alb, E);
  if (abs(vSf.x - 9.0) < 0.5) reflectedLight.indirectDiffuse += uSetDark.rgb * smoothstep(1.8, 3.0, alb.r / max(alb.g, 1e-4)) * (1.0 - smoothstep(0.08, 0.2, dot(alb, vec3(0.3, 0.59, 0.11)))) * exp(-dot(alb * E, vec3(0.3, 0.59, 0.11)) * uSetDark.w);
  // reflections: the room in copper, glass and glaze, as bright as the light of the place allows
  vec3 F0 = mix(vec3(0.04), alb, me), F = F0 + (max(vec3(1.0 - roughnessFactor), F0) - F0) * pow(1.0 - ndv, 5.0), env = vec3(0.0);
  #if defined( USE_ENVMAP )
    env = getIBLRadiance(vd, normal, roughnessFactor);
  #endif
  float lE = dot(E, vec3(0.3, 0.59, 0.11)); if (me > 0.02) { vec3 rw = (vec4(reflect(-vd, normal), 0.0) * viewMatrix).xyz; env = mix(mix(env, lfRoom(rw, roughnessFactor), me * 0.85) + lfSilver(rw, alb, me) * 0.6, lfSteel(rw) * uSteel.x, stl); }
  reflectedLight.indirectSpecular += lfCap(lfCopper(env * F * mix(clamp(max(lE, me * 0.3) * uSpecK, 0.03, 1.6), uSteel.y + uSteel.z * min(lE, 1.2), stl) + alb * me * E * mix(0.35, uSteel.w, stl), alb, me), me);
  { vec3 h = normalize(keyV + vd); float a2 = max(roughnessFactor * roughnessFactor, 0.03); a2 *= a2; float nh = clamp(dot(normal, h), 0.0, 1.0), dd = nh * nh * (a2 - 1.0) + 1.0; reflectedLight.indirectSpecular += vLit.rgb * F * min(a2 / (dd * dd), 12.0) * 0.16 * vLit.a * shd * clamp(dot(normal, keyV) * 3.0, 0.0, 1.0); }          // the glint of the strongest light
}`);
  };
  m.customProgramCacheKey = () => 'facetL2' + (tex ? 't' : '') + (probe ? 'p' : 'b') + m.side;
  return m;
}

/** THE OVEN (tools/light): the lamps, fires and windows as REAL light sources, collected while a set is built; the light itself is computed offline and comes back
 *  as docs/light/<place>.bin (src/engine/lightfield.js).
 *  a light: { set, k: 'lamp' | 'lantern' | 'fire' | 'candle' | ..., p: [x, y, z], i: strength (1 = a usual one of its kind), r: size, d: direction + cone (a spot) } */
export const OVEN = { raw: typeof window !== 'undefined' && /[?&]oven=/.test(window.location.search), lights: [], meshes: [], portals: [], bakes: { kitchen: ['kitchen', 'corridor', 'storeroom'], dining: ['dining'], alley: ['alley'] } };
if (OVEN.raw) { window.__oven = OVEN; window.__three = THREE; }
const PLACE = {}; for (const [k, l] of Object.entries(OVEN.bakes)) for (const q of l) PLACE[q] = k;
export const oven = (set, k, p, i = 1, o = {}) => { OVEN.lights.push({ set, k, p, i, ...o }); };
/** a window: the box between two corner points (what comes in through it is the oven's business) */
export const ovenWin = (set, k, a, b) => { OVEN.portals.push({ set, k, lo: a.map((v, i) => Math.min(v, b[i])), hi: a.map((v, i) => Math.max(v, b[i])) }); };

/** do the triangle at offset a of P and the one after it share an edge? */
function touch(P, a) { let k = 0; for (let i = 0; i < 9; i += 3) for (let j = 9; j < 18; j += 3) if (Math.abs(P[a + i] - P[a + j]) + Math.abs(P[a + i + 1] - P[a + j + 1]) + Math.abs(P[a + i + 2] - P[a + j + 2]) < 0.02) { k++; break; } return k >= 2; }
/** THE PAINTER'S LIGHT: every facet against the mean light of its neighbourhood (cells of 7 units, melted into one another): what is brighter gets brighter and warmer,
 *  what is darker darker and bluer - folds, stones and boards stand out as if each had been painted. The bytes are logarithms (18 = twice the light), so this is a plain stretch */
const RELIEF = { k: 0.55, max: 15, cell: 7 }; { const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('relief'); if (q !== null && q !== false && q !== undefined) RELIEF.k = +q; }
function relief(P, L, n) {
  const K = RELIEF.k, S = RELIEF.cell, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; if (!(K > 0) || !n) return;
  for (let i = 0; i < n * 3; i += 3) for (let c = 0; c < 3; c++) { const v = P[i + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
  const nx = Math.ceil((hi[0] - lo[0]) / S) + 2, ny = Math.ceil((hi[1] - lo[1]) / S) + 2, nz = Math.ceil((hi[2] - lo[2]) / S) + 2; if (nx * ny * nz > 4e6) return;
  // (G: for every point of the grid the mean light round it, and 1 where there is any)
  const N = nx * ny * nz, G = new Float32Array(N * 2), dy = nx * 2, dz = nx * ny * 2, k0 = 1 / S, lx = lo[0], ly = lo[1], lz = lo[2];
  for (let i = 0; i < n; i += 3) {      // (each triangle counts by its area: a hundred tiny ones are not the room)
    const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, ar = Math.min(12, Math.sqrt(cx * cx + cy * cy + cz * cz)) + 0.02;
    for (let k = i; k < i + 3; k++) {
      const o = k * 4, l = L[o] * 0.3 + L[o + 1] * 0.59 + L[o + 2] * 0.11, x = (P[k * 3] - lx) * k0, y = (P[k * 3 + 1] - ly) * k0, z = (P[k * 3 + 2] - lz) * k0, X = x | 0, Y = y | 0, Z = z | 0, u = x - X, v = y - Y, t = z - Z, q = X * 2 + Y * dy + Z * dz;
      const w0 = (1 - v) * (1 - t) * ar, w1 = v * (1 - t) * ar, w2 = (1 - v) * t * ar, w3 = v * t * ar; let w = w0 * (1 - u); G[q] += l * w; G[q + 1] += w; w = w0 * u; G[q + 2] += l * w; G[q + 3] += w;
      let p = q + dy; w = w1 * (1 - u); G[p] += l * w; G[p + 1] += w; w = w1 * u; G[p + 2] += l * w; G[p + 3] += w; p = q + dz; w = w2 * (1 - u); G[p] += l * w; G[p + 1] += w; w = w2 * u; G[p + 2] += l * w; G[p + 3] += w; p += dy; w = w3 * (1 - u); G[p] += l * w; G[p + 1] += w; w = w3 * u; G[p + 2] += l * w; G[p + 3] += w;
    }
  }
  for (let c = 0; c < N * 2; c += 2) if (G[c + 1] > 0) { G[c] /= G[c + 1]; G[c + 1] = 1; }
  const max = RELIEF.max, mu = max * 0.8;
  for (let i = 0; i < n; i++) {
    const x = (P[i * 3] - lx) * k0, y = (P[i * 3 + 1] - ly) * k0, z = (P[i * 3 + 2] - lz) * k0, X = x | 0, Y = y | 0, Z = z | 0, u = x - X, v = y - Y, t = z - Z, q = X * 2 + Y * dy + Z * dz, p = q + dy, r = q + dz, f = r + dy, u1 = 1 - u, v1 = 1 - v, t1 = 1 - t;
    const m = ((G[q] * u1 + G[q + 2] * u) * v1 + (G[p] * u1 + G[p + 2] * u) * v) * t1 + ((G[r] * u1 + G[r + 2] * u) * v1 + (G[f] * u1 + G[f + 2] * u) * v) * t, s = ((G[q + 1] * u1 + G[q + 3] * u) * v1 + (G[p + 1] * u1 + G[p + 3] * u) * v) * t1 + ((G[r + 1] * u1 + G[r + 3] * u) * v1 + (G[f + 1] * u1 + G[f + 3] * u) * v) * t; if (s < 1e-4) continue;
    const o = i * 4, e = Math.max(-max, Math.min(mu, (L[o] * 0.3 + L[o + 1] * 0.59 + L[o + 2] * 0.11 - m / s) * K)), a = L[o] + e * 1.08, b = L[o + 1] + e, c = L[o + 2] + e * 0.72; L[o] = a < 0 ? 0 : a > 255 ? 255 : a; L[o + 1] = b < 0 ? 0 : b > 255 ? 255 : b; L[o + 2] = c < 0 ? 0 : c > 255 ? 255 : c;
  }
}

export class FB {
  constructor(seed = 1, useUv = false) { this.useUv = useUv; this.pos = new Rows(Float64Array); this.col = new Rows(Float32Array); this.pbr = new Rows(Float32Array); this.uv = new Rows(Float32Array, 8); this.tu = new Rows(Int16Array); this.sf = new Rows(Uint8Array); this.stack = [new THREE.Matrix4()]; this.seed = seed; this.tris = 0; this.jit = 0; this.jitK = 1; this.face = null; this.dent = 0.24; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(pos, rot, scale) { this.stack.push(this.top.clone().multiply(xform(pos, rot, scale))); return this; }
  pop() { this.stack.pop(); return this; }

  /**
   * Add a three.js geometry. o: { pos, rot, scale, c (colour), c2 (colour at the top: vertical gradient), r (roughness), m (metal), e (glow),
   *   jit (random vertex offset, world units; shared corners move together), tone (per-facet tone variation), hue (how much of it is a warm / cool shift, default 1), pair (false: every triangle its own tone) }
   */
  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position.array, n = (a.length / 9) | 0;
    _m.copy(this.top); if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale));
    const flip = _m.determinant() < 0, jit = (o.jit ?? this.jit) * this.jitK, tone = o.tone ?? 0.1, pair = o.pair !== false;
    let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < a.length; i += 3) { if (a[i] < y0) y0 = a[i]; if (a[i] > y1) y1 = a[i]; }
    _c.set(o.c ?? 0xffffff); const grad = o.c2 !== undefined; if (grad) _c2.set(o.c2);
    const r = o.r ?? 0.8, m = o.m ?? 0, e = o.e ?? 0, sd = this.seed + this.tris * 0.0131;
    const kind = matOf(this, o, o.c ?? 0xffffff, r, m, e), M = _m.elements, fl = o.edge === 0 ? null : edgeFlags(a, n, geoKey(geo)), U = g.attributes.uv?.array, lay = _lay.start(geo, kind, Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10]), sd * 7.31 + this.tris * 0.37, o);
    for (let t = 0; t < n; t++) {
      const k = 1 + tone * (hash((pair ? t >> 1 : t) + 0.5, sd) * 2 - 1), w = tone * 0.6 * (o.hue ?? 1) * (hash(t * 1.7 + 0.3, sd + 3.1) * 2 - 1);      // hue: 0 = the facets differ in value only (metal)
      for (let v = 0; v < 3; v++) {
        const s = (t * 3 + (flip ? 2 - v : v)) * 3, ty = (a[s + 1] - y0) / (y1 - y0 || 1);
        _v.set(a[s], a[s + 1], a[s + 2]).applyMatrix4(_m);
        if (jit) {
          const qx = Math.round(_v.x * 16), qy = Math.round(_v.y * 16), qz = Math.round(_v.z * 16);
          _v.x += (hash(qx, qy, qz) - 0.5) * 2 * jit; _v.y += (hash(qy, qz, qx + 7) - 0.5) * 2 * jit; _v.z += (hash(qz, qx, qy + 13) - 0.5) * 2 * jit;
        }
        this.pos.push3(_v.x, _v.y, _v.z); _w[v].copy(_v);
        let cr = _c.r, cg = _c.g, cb = _c.b; if (grad) { cr += (_c2.r - cr) * ty; cg += (_c2.g - cg) * ty; cb += (_c2.b - cb) * ty; }
        this.col.push3(cr * k * (1 + w), cg * k, cb * k * (1 - w)); this.pbr.push3(r, m, e); if (this.useUv) this.uv.push2(0, 0);
      }
      altitudes(_w[0], _w[1], _w[2], _al); const q = t * 9, uv = lay.tri(a, q, q + 3, q + 6, U, t * 6, t * 6 + 2, t * 6 + 4); let f = fl ? fl[t] : 0; if (flip) f = ((f & 3) << 4) | (f & 12) | (f >> 4);
      for (let v = 0; v < 3; v++) { const s = flip ? 2 - v : v; this.tu.push2(uv16(uv[s * 2]), uv16(uv[s * 2 + 1])); this.sf.push4(kind, _al[v], f, 0); }
    }
    this.tris += n; if (g !== geo) g.dispose(); geo.dispose();
    return this;
  }
  /** this builder's triangles dealt out to several, by where they lie along an axis (0 x, 2 z): the camera then leaves out what is behind it */
  split(axis, cuts) {
    const out = [...cuts, 0].map(() => { const f = new FB(this.seed, this.useUv); f.dent = this.dent; return f; }), n = this.tris, to = new Uint16Array(n), P = this.pos.a, L = [['pos', 9], ['col', 9], ['pbr', 9], ['tu', 6], ['sf', 12], ...(this.useUv ? [['uv', 6]] : [])];
    for (let t = 0; t < n; t++) { const o = t * 9 + axis, c = (P[o] + P[o + 3] + P[o + 6]) / 3; let i = 0; while (i < cuts.length && !(c < cuts[i])) i++; to[t] = i; out[i].tris++; }
    for (const [k, w] of L) { const S = this[k].a, D = out.map((f) => { f[k].more(f.tris * w); return f[k].a; }), at = new Uint32Array(out.length); for (let t = 0; t < n; t++) { const i = to[t], d = D[i]; let q = at[i]; at[i] = q + w; for (let j = t * w, e = j + w; j < e; j++) d[q++] = S[j]; } }
    return out;
  }
  /** a hand-made polygon (fan) from local-space points [[x,y,z]...]. o as in add(), plus face: [x,y,z] a world point the front must look at, uv: [[u,v]...], cs: a THREE.Color per corner instead of c */
  poly(pts, o = {}) {
    const W = pts.map((p) => { _v.set(p[0], p[1], p[2]).applyMatrix4(this.top); return [_v.x, _v.y, _v.z]; });
    if (W.length === 4) {   // a dented quad has only one diagonal that does not fold it over (the folded half would look away: a black hole in the wall)
      const n = (a, b, c) => [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], p = n(W[0], W[1], W[2]), q = n(W[0], W[2], W[3]);
      if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] < -0.7 * Math.hypot(...p) * Math.hypot(...q)) { const t = (A) => [...A.slice(1), A[0]]; W.push(W.shift()); o = { ...o, ...(o.uv && { uv: t(o.uv) }), ...(o.cs && { cs: t(o.cs) }), ...(o.edges && { edges: t(o.edges) }), ...(o.puv && { puv: [...o.puv.slice(2), o.puv[0], o.puv[1]] }) }; }
    }
    let f = o.face || this.face;
    if (o.out) {            // a face of a closed solid: look away from its centre (o.out, local space)
      _v.set(o.out[0], o.out[1], o.out[2]).applyMatrix4(this.top); let cx = 0, cy = 0, cz = 0; for (const p of W) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= W.length; cy /= W.length; cz /= W.length;
      f = [cx + (cx - _v.x) * 1e3, cy + (cy - _v.y) * 1e3, cz + (cz - _v.z) * 1e3];
    }
    if (f) {
      const a = W[0], b = W[1], c = W[2];
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (nx * (f[0] - a[0]) + ny * (f[1] - a[1]) + nz * (f[2] - a[2]) < 0) { W.reverse(); if (o.uv) o.uv = [...o.uv].reverse(); if (o.cs) o = { ...o, cs: [...o.cs].reverse() }; if (o.edges) { const E = o.edges, n = E.length; o = { ...o, edges: E.map((_, k) => (k === n - 1 ? E[n - 1] : E[n - 2 - k])) }; } }
    }
    if (o.c && o.c.isColor) _c.copy(o.c); else _c.set(o.c ?? 0xffffff);
    const r = o.r ?? 0.8, m = o.m ?? 0, e = o.e ?? 0, tone = o.tone ?? 0.1, sd = this.seed + this.tris * 0.0131;
    const k = 1 + tone * (hash(0.5, sd) * 2 - 1), w = tone * 0.6 * (hash(1.3, sd + 3.1) * 2 - 1), nW = W.length, kind = matOf(this, o, o.c ?? 0xffffff, r, m, e), pu = o.puv || _lay.poly(W, kind, o, sd * 5.17 + this.tris * 0.73, _uvs), rim = o.edge ?? (kind === KIND.plaster ? 0 : 2);
    for (let i = 1; i < nW - 1; i++) {
      _w[0].set(W[0][0], W[0][1], W[0][2]); _w[1].set(W[i][0], W[i][1], W[i][2]); _w[2].set(W[i + 1][0], W[i + 1][1], W[i + 1][2]); altitudes(_w[0], _w[1], _w[2], _al); const Ed = o.edges, f = Ed ? Ed[i] | (i === nW - 2 ? Ed[nW - 1] << 2 : 0) | (i === 1 ? Ed[0] << 4 : 0) : rim | (i === nW - 2 ? rim << 2 : 0) | (i === 1 ? rim << 4 : 0); let q = 0;
      for (const j of [0, i, i + 1]) { this.tu.push2(uv16(pu[j * 2]), uv16(pu[j * 2 + 1])); this.sf.push4(kind, _al[q++], f, 0); }
      const k2 = k * (1 + (o.split ?? 0.035) * (i % 2 ? 1 : -1));                // the two halves of a quad differ a touch: the triangulation shows, as in a paper model
      for (const j of [0, i, i + 1]) { const q = o.cs ? o.cs[j] : _c; this.pos.push3(W[j][0], W[j][1], W[j][2]); this.col.push3(q.r * k2 * (1 + w), q.g * k2, q.b * k2 * (1 - w)); this.pbr.push3(r, m, e); if (this.useUv) { if (o.uv) this.uv.push2(o.uv[j][0], o.uv[j][1]); else this.uv.push2(0, 0); } }
      this.tris++;
    }
    return this;
  }
  quad(a, b, c, d, o) { return this.poly([a, b, c, d], o); }
  /** a wooden top of boards along x: rows of long boards, each a run of facets with one grain, cut in a few places. o: { pal, rows, rd, r, th, seg, cuts (boards per row), lip: which rims are seen [z0, z1, x0, x1] } */
  boards(x0, x1, z0, z1, top, o) {
    const { pal, rows, rd, th = 1.2, seg = 4.4, cuts = 3, lip = [1, 1, 1, 1] } = o, d = (z1 - z0) / rows, sv = this.face; this.face = null;
    for (let j = 0; j < rows; j++) {
      const za = z0 + d * j + 0.035, zb = z0 + d * (j + 1) - 0.035, at = [x0]; for (let c = 1; c < cuts; c++) at.push(x0 + (x1 - x0) * (c + (rd() - 0.5) * 0.7) / cuts); at.push(x1);
      for (let c = 0; c < cuts; c++) {
        const a = at[c] + (c ? 0.04 : 0), b = at[c + 1] - (c < cuts - 1 ? 0.04 : 0), n = Math.max(1, Math.round((b - a) / seg)), col = new THREE.Color(pal[(rd() * pal.length) | 0]).multiplyScalar(0.86 + 0.3 * rd()), y = top - rd() * 0.05, p = { c: col, r: o.r ?? 0.42, tone: 0.07, mat: 'wood', split: 0.02 };
        for (let i = 0; i < n; i++) {
          const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, S = i === 0 ? 2 : 0, E = i === n - 1 ? 2 : 0;
          this.poly([[u, y, za], [u, y, zb], [v, y, zb], [v, y, za]], { ...p, edges: [S, 2, E, 2], face: [u, y + 1e4, za] });
          if (lip[0] && j === 0) this.poly([[u, y, za], [v, y, za], [v, y - th, za], [u, y - th, za]], { ...p, edges: [2, E, 2, S], face: [u, y, za - 1e4] });
          if (lip[1] && j === rows - 1) this.poly([[u, y, zb], [v, y, zb], [v, y - th, zb], [u, y - th, zb]], { ...p, edges: [2, E, 2, S], face: [u, y, zb + 1e4] });
        }
        if (lip[2] && c === 0) this.poly([[a, y, za], [a, y, zb], [a, y - th, zb], [a, y - th, za]], { ...p, face: [a - 1e4, y, za] }); if (lip[3] && c === cuts - 1) this.poly([[b, y, za], [b, y, zb], [b, y - th, zb], [b, y - th, za]], { ...p, face: [b + 1e4, y, za] });
      }
    }
    this.poly([[x0, top - 0.3, z0], [x0, top - 0.3, z1], [x1, top - 0.3, z1], [x1, top - 0.3, z0]], { c: 0x1c0f0a, r: 0.9, tone: 0, edge: 0, mat: 'wood', face: [x0, top + 1e4, z0] }); this.poly([[x0, top - th, z0], [x0, top - th, z1], [x1, top - th, z1], [x1, top - th, z0]], { c: 0x2a1812, r: 0.9, tone: 0, edge: 0, mat: 'wood', face: [x0, top - 1e4, z0] });
    this.face = sv; return this;
  }
  tri(a, b, c, o) { return this.poly([a, b, c], o); }

  /** the finished geometry. key 'set:name': its light is looked up in the place's file; without one (a new piece, not baked yet) shade(P, N, C, B, R, i)
   *  is called for every vertex (i = offset of its x): it may repaint the colour C and writes the light B. Compact: 28 bytes a vertex. */
  build(shade, key = null) {
    const n = this.pos.length / 3, P = new Float32Array(this.pos.all()), C = this.col.all(), R = this.pbr.all(), Sf = this.sf.a, N = new Int8Array(n * 4), Nf = shade || OVEN.raw ? new Float32Array(n * 3) : null; let jt = 0, px = 0, py = 0, pz = 0;
    for (let i = 0, q = 0; i < P.length; i += 9, q += 12) {
      const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * px + ny * py + nz * pz < 0.9996) jt = i / 9; px = nx; py = ny; pz = nz;          // (the two halves of a flat panel are one facet)
      if (R[i + 1] > 0.5) {                       // metal: tilt the SHADING normal of every facet a little (hammered copper: each facet mirrors another piece of the room)
        const f = jt + this.seed * 91.3, d = this.dent; nx += (hash(f, 1.7) - 0.5) * 2 * d; ny += (hash(f, 5.3) - 0.5) * 2 * d; nz += (hash(f, 9.1) - 0.5) * 2 * d;
        const l2 = Math.hypot(nx, ny, nz) || 1; nx /= l2; ny /= l2; nz /= l2;
      }
      for (let k = 0; k < 12; k += 4) { N[q + k] = Math.round(nx * 127); N[q + k + 1] = Math.round(ny * 127); N[q + k + 2] = Math.round(nz * 127); }
      if (Nf) for (let k = 0; k < 9; k += 3) { Nf[i + k] = nx; Nf[i + k + 1] = ny; Nf[i + k + 2] = nz; }
    }
    const g = new THREE.BufferGeometry(), set = key ? key.split(':')[0] : '', bk = key ? LIGHT.places[PLACE[set]]?.meshes[key] : null, L = new Uint8Array(n * 4);
    if (OVEN.raw) { g.userData.raw = new Float32Array(C); g.userData.pbr = new Float32Array(R); }
    if (bk && bk.n === n) {
      const d = bk.data;
      if (bk.tri) {      // one light per triangle. The two halves of a flat board share theirs: a cupboard door may not be cut in two by its diagonal
        for (let t = 0; t < n / 3; t++) {
          const a = t * 12, two = t + 1 < n / 3 && Math.abs(N[a] - N[a + 12]) + Math.abs(N[a + 1] - N[a + 13]) + Math.abs(N[a + 2] - N[a + 14]) < 8 && touch(P, t * 9), m = t * 4;
          for (let c = 0; c < 4; c++) { const v = two ? (d[m + c] + d[m + 4 + c]) >> 1 : d[m + c]; for (let k = 0; k < (two ? 24 : 12); k += 4) L[a + k + c] = v; }
          if (two) t++;
        }
      } else L.set(d);
    }
    else {
      if (key && !OVEN.raw && LIGHT.places[PLACE[set]]) console.warn('no baked light for ' + key + ' (' + n + ' / ' + bk?.n + ')');
      if (shade) { const Cf = new Float32Array(C), Rf = new Float32Array(R), B = new Float32Array(n * 3); for (let i = 0; i < P.length; i += 3) shade(P, Nf, Cf, B, Rf, i); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { C[i * 3 + c] = Cf[i * 3 + c]; L[i * 4 + c] = enc(B[i * 3 + c] + 0.1); } L[i * 4 + 3] = 128; } }
      else L.fill(150);
    }
    // the narrow slanting rims of the stones run down into the joint, where no light was found: they may not fall off into black (a joint is a soft line, a shade darker than the stone)
    if (bk && bk.n === n) for (let i = 0; i < n; i += 3) {
      if (Sf[i * 4] !== 1) continue; const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], w2 = (P[a + 6] - P[a + 3]) ** 2 + (P[a + 7] - P[a + 4]) ** 2 + (P[a + 8] - P[a + 5]) ** 2;
      const A2 = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), e = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, w2)); if (A2 / (e || 1) > 0.62) continue;
      for (let c = 0; c < 3; c++) { const o = i * 4 + c, m = Math.max(L[o], L[o + 4], L[o + 8]) - 21; for (let k = 0; k < 12; k += 4) if (L[o + k] < m) L[o + k] = m; }
    }
    if (bk && bk.n === n) relief(P, L, n);
    const Cb = new Uint8Array(n * 4), Mg = new Uint8Array(n * 4), b8 = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
    for (let i = 0; i < n; i++) { const a = i * 3, o = i * 4; Cb[o] = b8(Math.sqrt(C[a])); Cb[o + 1] = b8(Math.sqrt(C[a + 1])); Cb[o + 2] = b8(Math.sqrt(C[a + 2])); Cb[o + 3] = b8(R[a]); Mg[o] = b8(R[a + 1]); Mg[o + 1] = b8(Math.sqrt(R[a + 2] / 16)); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(Cb, 4, true)); g.setAttribute('aMg', new THREE.BufferAttribute(Mg, 4, true)); g.setAttribute('aLit', new THREE.BufferAttribute(L, 4, true));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.tu.a.slice(0, n * 2), 2, true)); g.setAttribute('aSf', new THREE.BufferAttribute(Sf.slice(0, n * 4), 4, true));
    if (this.uv.length) g.setAttribute('uv', new THREE.BufferAttribute(this.uv.a.slice(0, n * 2), 2));
    bound(g);
    for (const l of [this.pos, this.col, this.pbr, this.uv, this.tu, this.sf]) l.free(); this.pos = this.col = this.pbr = this.uv = this.tu = this.sf = null;
    return g;
  }
  /** o.set: which place it belongs to (its light is baked under 'set:name'); o.kind: 'leaf' lets some light through */
  mesh(material, shade, { cast = false, receive = true, name, set, kind } = {}) {
    const m = new THREE.Mesh(this.build(shade, set ? set + ':' + name : null), material); m.castShadow = cast; m.receiveShadow = receive; if (name) m.name = name; if (set) m.userData.set = set;
    if (OVEN.raw && set) OVEN.meshes.push({ mesh: m, set, kind });
    return m;
  }
}
