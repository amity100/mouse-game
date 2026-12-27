// HIS SURFACE: flat facets of paint, lit by the light of the place (src/engine/lightfield.js), plus what makes him alive in it:
//   * thin things let light through: the light that falls on the far side of an ear comes out pink-orange on ours; a tuft of fur or the scarf
//     glows in its own colour. (Asked of the probes: what does a surface facing the OTHER way receive?)
//   * a warm rim on the side of the light, strongest on fur
//   * his own white balance: the kitchen's lamps are as orange as a candle (red to blue 4 : 1); a slate coat would turn brown in them. As on a film set the
//     hero keeps his colour: the shade side falls to a cool slate, only the lit side takes the colour of the lamp (uKeep: how much of it, in shade / in light)
//   * in close-up every plane shows the strokes of the brush, along the way the coat lies (they fade out with the distance, before they could flicker)
//   * he can get wet (darker, glossy), splashed with sauce, and floured: matt white, first in patches on back, head and ears, then all of him (facet by facet)
// Attributes from the pack: aPbr.x roughness, aPbr.y how little of flour and sauce sticks to it (the inside of the mouth: 1), aMisc = openness, thinness, fur, skin; aFacet = the stroke's own tone.
import * as THREE from 'three';
import { probeLit } from '../../engine/lightfield.js';
import { FACET_LOOK } from '../../engine/charmat.js';

/** the dials that body, scarf and ghost of one rat share */
export function ratUniforms() {
  return { uTint: { value: new THREE.Color(0xffffff) }, uPop: { value: 1.12 }, uRimK: { value: 1.25 }, uWetK: { value: 0 }, uMess: { value: new THREE.Vector4(0.62, 0.07, 0.03, 0) }, uFlour: { value: new THREE.Vector4(0.44, 0.39, 0.35, 0) }, uGlow: { value: 1 }, uKeep: { value: new THREE.Vector2(0.3, 0.72) }, uShade: { value: new THREE.Color(0.95, 0.97, 1.12) } };
}
export function makeRatMaterial(uni, { side = THREE.FrontSide, gloss = 0.4, cloth = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true, side });
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uVary: FACET_LOOK.vary, uSoft: FACET_LOOK.soft, uWarm: FACET_LOOK.warm, uRim: FACET_LOOK.rim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; attribute float aFacet; centroid varying vec3 vPbr; centroid varying vec4 vMisc; centroid varying vec3 vSmoothN; varying vec4 vRest; uniform vec4 uMess; uniform vec4 uFlour;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ ${cloth ? 'float n = (aFacet - 0.5) * 4.4, up = 0.45;' : 'vec3 q = position; float n = sin(q.x * 23.0 + 1.3) * sin(q.y * 19.0 + q.z * 7.0) + sin(q.z * 17.0 - q.x * 11.0 + 2.1) * 0.8 + (aFacet - 0.5) * 1.7, up = normal.y;'}          // (cloth: its points move, so the pattern hangs on its facets)
  vPbr = vec3(aPbr.x, uMess.w > 0.001 ? smoothstep(1.9 - uMess.w * 2.9, 2.1 - uMess.w * 2.9, n) * (1.0 - aPbr.y) : 0.0, aFacet); vMisc = aMisc;
  // (it falls from above: what faces up is white first; the floor side last)
  vRest.xyz = position; vRest.w = uFlour.w > 0.001 ? smoothstep(-0.16, 0.16, uFlour.w * 2.5 - 1.25 + up * 0.62 + n * 0.17 - (1.0 - aMisc.x) * 0.4) * min(1.0, uFlour.w * 5.0) * (1.0 - clamp(aPbr.y * (0.6 + 0.8 * aFacet) * mix(1.0, 0.8, uFlour.w), 0.0, 1.0)) : 0.0; }`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvSmoothN = transformedNormal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uTint; uniform float uVary; uniform float uSoft; uniform float uWarm; uniform float uRim; uniform float uRimK; uniform float uPop; uniform float uWetK; uniform vec4 uMess; uniform float uGlow; uniform vec2 uKeep; uniform vec3 uShade;
centroid varying vec3 vPbr; centroid varying vec4 vMisc; centroid varying vec3 vSmoothN; varying vec4 vRest; uniform vec4 uFlour; float vFlour;
float ratHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ratNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ratHash(i), ratHash(i + vec2(1.0, 0.0)), f.x), mix(ratHash(i + vec2(0.0, 1.0)), ratHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `${cloth ? '' : `
// (fur is an edge: a tuft shows where the coat turns away from the eye - over the outline, against the light. One that points at the lens would be a scratch on a clean plane)
if (vMisc.z > 0.88) { float fc = abs(dot(normalize(vSmoothN), normalize(vViewPosition))); if (fc > 0.44 + 0.2 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; }`}
#include <color_fragment>
 vFlour = vRest.w;
{ float a = vPbr.z - 0.5, b = fract(vPbr.z * 7.31 + 0.17) - 0.5, v = uVary;          // one brush stroke per facet
  float hs = 0.0; ${cloth ? '' : `{ vec3 rn = normalize(cross(dFdx(vRest.xyz), dFdy(vRest.xyz)) + 1e-12), fd = vec3(vRest.x * 0.5, -0.5 - 0.5 * a, -1.0), rt = fd - rn * dot(fd, rn); rt /= max(length(rt), 1e-4); vec2 su = vec2(dot(vRest.xyz, cross(rn, rt)) * 120.0, dot(vRest.xyz, rt) * 11.0 + vPbr.z * 19.0);
    float near = (1.0 - smoothstep(0.3, 0.85, length(vec2(dFdx(su.x), dFdy(su.x))))) * smoothstep(0.2, 0.45, vMisc.z) * (1.0 - 0.5 * smoothstep(0.8, 0.95, vMisc.z));          // (along the coat; only where a stroke is wider than a pixel)
    if (near > 0.01) { su.x += 1.4 * ratNoise(su.yy * 0.9); hs = (0.62 * ratNoise(su) + 0.38 * ratNoise(su * vec2(2.3, 1.6) + 7.0) - 0.5) * near; } }`}
  diffuseColor.rgb *= uTint * (1.0 + 2.0 * v * a) * vec3(1.0 + 0.9 * v * b, 1.0, 1.0 - 1.3 * v * b);
  diffuseColor.rgb *= 1.0 + 0.55 * hs;
  diffuseColor.rgb = mix(diffuseColor.rgb, uMess.rgb * (0.8 + 0.5 * vPbr.z), vPbr.y * 0.92); vFlour = clamp(vFlour + hs * 1.6 * vFlour * (1.0 - vFlour) * 2.0 - 0.35 * max(0.0, -hs) * vFlour, 0.0, 1.0);          // (flour lies on the hairs, not between them)
  diffuseColor.rgb = mix(diffuseColor.rgb, uFlour.rgb * (0.86 + 0.2 * vPbr.z + 0.12 * hs), vFlour * 0.93);
  diffuseColor.rgb *= 1.0 - uWetK * (0.2 + 0.28 * smoothstep(0.1, 0.4, vMisc.z)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(mix(mix(vPbr.x, 0.34, uWetK * 0.85), 0.3, vPbr.y), 1.0, vFlour), 0.25, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sn = normalize(vSmoothN + 1e-5); float fur = smoothstep(0.8, 0.95, vMisc.z); if (dot(sn, normal) < 0.0 && fur < 0.5) sn = -sn; normal = normalize(mix(normal, sn, max(max(uSoft, 0.34), fur * 0.86))); }          // (a blade of fur is lit like the coat it grows from: only its edge shows)`);
    probeLit(sh, { ao: 'vMisc.x', belly: '0.7', gloss: `${gloss.toFixed(2)} * mix(1.0, 0.5, vMisc.w) * (1.0 + 1.6 * uWetK + vPbr.y) * (1.0 - 0.9 * vFlour)`,
      paint: '{ float le = dot(E, vec3(0.3, 0.59, 0.11)); E = le * mix(uShade, E / max(le, 1e-4), mix(uKeep.x, uKeep.y, lit)); E *= 1.0 + vFlour * (1.0 - lit) * 0.2; E *= uPop * mix(vec3(1.0), vec3(1.07, 1.0, 0.9), lit * uWarm); }',
      after: `{ float skin = vMisc.w, thin = vMisc.y * (1.0 - vPbr.y) * (1.0 - 0.8 * vFlour), hair = smoothstep(0.8, 0.95, vMisc.z);
  // light through thin things: what the far side receives comes out here
  if (thin > 0.01) {
    vec3 Eb = lfE(-wn) + keyC * clamp(-ndl, 0.0, 1.0) * 0.45; Eb = mix(Eb, vec3(dot(Eb, vec3(0.3, 0.59, 0.11))) * vec3(1.06, 0.98, 0.94), 0.45); float want = smoothstep(0.0, 1.0, dot(Eb, vec3(0.3, 0.59, 0.11)) / max(dot(E, vec3(0.3, 0.59, 0.11)), 1e-4) * 0.6);
    vec3 thr = mix(alb * vec3(1.0, 0.94, 0.82) * mix(0.7, 1.0, hair), vec3(1.0, 0.31, 0.2) * (0.35 + 0.65 * alb), skin);
    reflectedLight.directDiffuse += thr * Eb * thin * mix(0.5, 1.0, want) * mix(0.4, 0.95, skin) * uGlow; }
  // flour is dust: it takes light at the edges, like velvet
  reflectedLight.directDiffuse += alb * E * vFlour * pow(1.0 - ndv, 2.0) * 0.35;
  // a warm rim on the side of the light; fur takes more of it than skin
  float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl); reflectedLight.directDiffuse += (alb * 0.75 + 0.05) * keyC * rim * uRim * uRimK * ao * 0.7 * (0.35 + 0.65 * sh) * mix(1.0, 1.2, hair);
}` });
  };
  m.customProgramCacheKey = () => 'rat5' + side + gloss + cloth;
  return m;
}
