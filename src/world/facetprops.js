// The facet kit of the prop shop: low-count primitives (the segment counts are chosen so that the facets SHOW), hand-made
// polygons, and the FACET MATERIAL FOR THINGS THAT MOVE.
//
// The set (src/look) paints its lamps into the vertices once; a thrown ladle cannot do that. So dynamic props are lit by the
// real scene lights, and get the painterly response of the approved sample on top:
//   * flat facets, each with its own tone: both baked into the geometry by Builder.fadd (engine/pbr.js) - nothing swims;
//   * the lit side warm, the shadow side falling towards blue-violet (never grey), a soft warm rim against the key light
//     (the same per-mood dials as the faceted characters: FACET_LOOK.warm / .violet, and their key light CHAR.keyDirV / keyCol);
//   * copper and steel stay real metals: they mirror the environment map; their facets differ in brightness and in the tilt of
//     their normal, not in hue;
//   * FACET_DYN.pop / .sat / .lift: a threat is a notch brighter and more saturated than the set and never sinks into black.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FacetBuilder, SHADE } from '../engine/pbr.js';
import { CHAR, FACET_LOOK } from '../engine/charmat.js';

export const TAU = Math.PI * 2;
export const rnd = (seed) => { const s = Math.sin(seed * 91.17 + 13.7) * 43758.5453; return s - Math.floor(s); };

/** the knobs of the dynamic facet material (uniforms: change .value at any time) */
export const FACET_DYN = {
  pop: { value: 1.1 },            // albedo gain: props sit a notch above the set
  sat: { value: 1.14 },           // saturation of the painted colour
  lift: { value: 0.045 },         // a floor of self-colour in the deepest shadow (non-metals)
  rim: { value: 0.85 },           // strength of the warm rim
  metalRim: { value: 1.4 },       // ... and of the same rim on copper / steel (it goes into the highlight, in the metal's own colour)
};

/** vertex-coloured PBR + per-vertex roughness / metalness / glow (aPbr), flat normals and facet tones from the geometry, painterly light */
export function makeFacetDyn(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opts });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uEnvDiffuse: SHADE.envDiffuse, uKeyDirV: CHAR.keyDirV, uKeyCol: CHAR.keyCol, uViolet: FACET_LOOK.violet, uWarm: FACET_LOOK.warm,
      uFPop: FACET_DYN.pop, uFSat: FACET_DYN.sat, uFLift: FACET_DYN.lift, uFRim: FACET_DYN.rim, uFMRim: FACET_DYN.metalRim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr; varying vec3 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uEnvDiffuse; uniform vec3 uKeyDirV; uniform vec3 uKeyCol; uniform float uViolet; uniform float uWarm; uniform float uFPop; uniform float uFSat; uniform float uFLift; uniform float uFRim; uniform float uFMRim; varying vec3 vPbr;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = max(mix(vec3(l), diffuseColor.rgb, uFSat), 0.0) * uFPop; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= uEnvDiffuse;\n#endif')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ float ndl = dot(normal, uKeyDirV), nm = 1.0 - metalnessFactor; vec3 vd = normalize(vViewPosition), alb = diffuseColor.rgb;
  float ndv = clamp(dot(normal, vd), 0.0, 1.0), lit = smoothstep(-0.25, 0.55, ndl), sh = (1.0 - lit) * uViolet;
  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 1.0, 0.84), uWarm);                               // the lit side: warm
  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.86, 0.84, 1.08), sh);                             // the shadow side: blue-violet, never grey
  reflectedLight.indirectDiffuse += alb * nm * (vec3(0.055, 0.05, 0.11) * sh * (0.35 + 0.65 * length(uKeyCol)) + vec3(1.0, 0.92, 0.86) * uFLift);
  float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl);                                             // a soft warm rim
  vec3 rc = (alb * 0.75 + 0.05) * uKeyCol * rim;
  reflectedLight.directDiffuse += rc * nm * uFRim; reflectedLight.directSpecular += rc * metalnessFactor * uFMRim;
}`);
  };
  m.customProgramCacheKey = () => 'facetdyn' + m.side;
  return m;
}
export const VFACET = makeFacetDyn();
export const VFACET_DS = makeFacetDyn({ side: THREE.DoubleSide });

/** a stand-alone faceted mesh: fn(builder) */
export function fmesh(fn, { shadow = true, material = VFACET } = {}) {
  const b = new FacetBuilder(); fn(b); const m = b.mesh(material); m.castShadow = shadow; m.receiveShadow = true; return m;
}
/** triangles of a built mesh / group (debug) */
export function triCount(o) { let n = 0; o.traverse((c) => { if (c.isMesh && c.geometry) n += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3 * (c.isInstancedMesh ? 1 : 1); }); return Math.round(n); }

const _v = new THREE.Vector3();
/** PRECISION of every prop built from F (thrown items, vegetables, pots, bottles...): radial segments are multiplied by
 *  DETAIL.seg and icospheres get DETAIL.sub more subdivisions - the same flat facets, just more of them, so a tomato is a
 *  round faceted fruit and a pot a many-sided copper drum rather than a crude prism. (1 / 0 = the old counts.) */
export const DETAIL = { seg: 1.75, sub: 1, maxSub: 3 };
const SG = (n) => Math.max(n, Math.round(n * DETAIL.seg)), SB = (d) => Math.min(DETAIL.maxSub, d + DETAIL.sub);
/** low-count primitives (not cached: fadd copies what it needs) */
export const F = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  /** a board: a box whose top is a little narrower / skewed, so no edge is dead straight. taper 0..1 per axis */
  tbox: (w, h, d, tx = 0.06, tz = tx, skew = 0) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * (1 - tx) + skew); p.setZ(i, p.getZ(i) * (1 - tz)); } return g; },
  cbox: (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.45, h * 0.45, d * 0.45)),      // chamfered edges (108 triangles: hero pieces only)
  cyl: (rt, rb, h, seg = 7, open = false) => new THREE.CylinderGeometry(rt, rb, h, SG(seg), 1, open),
  cone: (r, h, seg = 6) => new THREE.ConeGeometry(r, h, SG(seg)),
  /** profile [[radius, y]...] walked from the bottom of the axis round the OUTSIDE to the top */
  lathe: (pts, seg = 8, phi0 = 0, phi = TAU) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), SG(seg), phi0, phi),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, SB(d)),
  torus: (R, r, rs = 4, ts = 8, arc = TAU) => new THREE.TorusGeometry(R, r, SG(rs), SG(ts), arc),
  /** an icosphere pushed about by fn(v): lobes, dimples, lumps */
  lump: (r, d, fn) => { const g = new THREE.IcosahedronGeometry(r, SB(d)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); fn(_v); p.setXYZ(i, _v.x, _v.y, _v.z); } return g; },
  /** a lumpy stone / sack / loaf: an icosphere with a few soft bumps */
  rock: (r, d = 1, seed = 1, amt = 0.12) => F.lump(r, d, (v) => { const k = 1 + amt * (Math.sin(v.x * 3.1 / r + seed) * Math.sin(v.y * 2.7 / r + seed * 1.7) + Math.sin(v.z * 3.7 / r + seed * 2.3) * 0.7); v.multiplyScalar(k); }),
  /** raw triangles from points [[x,y,z], ...] (3 per triangle) */
  tris: (pts) => { const g = new THREE.BufferGeometry(), a = new Float32Array(pts.length * 3); pts.forEach((p, i) => a.set(p, i * 3)); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; },
};

/** a flat polygon (fan) from local points. o as in fadd, plus out: [x,y,z] the centre of the solid it belongs to (the face looks away from it), or up: true */
export function poly(b, pts, o = {}) {
  const a = pts[0], q = pts[1], c = pts[2], f = o.out || (o.up ? [a[0], -1e4, a[2]] : null);
  if (f) {
    const nx = (q[1] - a[1]) * (c[2] - a[2]) - (q[2] - a[2]) * (c[1] - a[1]), ny = (q[2] - a[2]) * (c[0] - a[0]) - (q[0] - a[0]) * (c[2] - a[2]), nz = (q[0] - a[0]) * (c[1] - a[1]) - (q[1] - a[1]) * (c[0] - a[0]);
    if (nx * (a[0] - f[0]) + ny * (a[1] - f[1]) + nz * (a[2] - f[2]) < 0) pts = [...pts].reverse();
  }
  const t = []; for (let i = 1; i < pts.length - 1; i++) t.push(pts[0], pts[i], pts[i + 1]);
  return b.fadd(F.tris(t), { mono: true, split: 0.05, ...o });
}
/** a small darker polygon lying on the quad A B C D at (u, v): the holes of a cheese, the holes of a colander */
export function hole(b, A, B, C, D, u, v, rad, cen, o = {}) {
  const P0 = A.map((a, i) => a + (B[i] - a) * u + (D[i] - a) * v + (A[i] - B[i] + C[i] - D[i]) * u * v), eu = B.map((q, i) => q - A[i]), ev = D.map((q, i) => q - A[i]), lu = Math.hypot(...eu) || 1, lv = Math.hypot(...ev) || 1, pts = [];
  const n = [eu[1] * ev[2] - eu[2] * ev[1], eu[2] * ev[0] - eu[0] * ev[2], eu[0] * ev[1] - eu[1] * ev[0]], ln = Math.hypot(...n) || 1, sg = (n[0] * (P0[0] - cen[0]) + n[1] * (P0[1] - cen[1]) + n[2] * (P0[2] - cen[2])) > 0 ? 1 : -1, N = o.sides ?? 5;
  for (let i = 0; i < N; i++) { const a = i / N * TAU + u * 9; pts.push(P0.map((q, k) => q + eu[k] / lu * Math.cos(a) * rad + ev[k] / lv * Math.sin(a) * rad * 0.85 + n[k] / ln * sg * (o.lift ?? 0.012))); }
  return poly(b, pts, { color: 0xcf9c40, rough: 0.8, tone: 0.12, out: cen, split: 0.1, ...o });
}
export { FacetBuilder };
