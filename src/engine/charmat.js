// The material used by every sculpted character: PBR with painted vertex colours, plus
//  * baked ambient occlusion (creases, eye sockets, between fingers)
//  * light bleeding through thin skin (ears, fingers) and a soft red-tinted shadow edge on skin
//  * fine procedural surface grain (cloth weave / pores) so close-ups do not look like plastic
//  * optional shell fur: the mesh is drawn several times, pushed out along its normals, with strands cut out
import * as THREE from 'three';
import { probeLit } from './lightfield.js';
import { PAINT, PAINT_FRAG_REST, PAINT_REST } from './paint.js';

export const CHAR = {
  keyDirV: { value: new THREE.Vector3(0, 1, 0) },     // key light direction in view space
  keyCol: { value: new THREE.Color(1, 0.86, 0.68) },
  time: { value: 0 },
  dither: { value: 0.07 },          // breaks up the few coverage levels of the anti-aliasing; raised to 1 when there is no MSAA
};
const _v = new THREE.Vector3();
export function updateCharUniforms(camera, lightDirWorld, lightColor, intensity, time) {
  _v.copy(lightDirWorld).transformDirection(camera.matrixWorldInverse);
  CHAR.keyDirV.value.copy(_v); CHAR.keyCol.value.copy(lightColor).multiplyScalar(intensity); CHAR.time.value = time;
}

/**
 * o: { person (true for people: their skin is shaded less red and less glossy than the rat's bare tail and paws), physical, sheen, sheenColor, fur: { shell (0..1), len, density, lean, comb (uniform {value: Vector3}) }, detail (strength), detailScale, side }
 */
export function makeCharMaterial(o = {}) {
  if (o.facet) return makeFacetMaterial(o);
  const base = { vertexColors: true, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide };
  const m = new THREE.MeshStandardMaterial(base);
  const fur = o.fur || null, person = !!o.person;
  if (fur && fur.shell > 0) m.alphaToCoverage = true;       // strands are cut out with coverage, so they stay soft-edged
  const uni = { uDetail: { value: o.detail ?? 0 }, uDetailScale: { value: o.detailScale ?? 30 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) } };
  if (fur) Object.assign(uni, { uShell: { value: fur.shell }, uFurLen: { value: fur.len }, uFurDensity: { value: fur.density }, uComb: fur.comb, uLean: { value: fur.lean ?? 1.0 } });
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uDither: CHAR.dither });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; centroid varying vec3 vPbr; centroid varying vec4 vMisc; varying vec3 vRest;
${fur ? 'attribute vec3 aFlow; uniform float uShell; uniform float uFurLen; uniform vec3 uComb; uniform float uLean; varying vec3 vFlow; varying vec3 vFurT;' : ''}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr.xyz; vMisc = aMisc; vRest = position;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
${fur ? `{ // shells: push the surface out along the hair - which leans the way the coat lies, a little more towards the tip
  vec3 fl = aFlow;
  #ifdef USE_SKINNING
  fl = (skinMatrix * vec4(fl, 0.0)).xyz;
  #endif
  vec3 nrm = normalize(objectNormal);
  float furH = uShell * uFurLen * aMisc.z;
  vec3 dir = normalize(nrm + fl * (uLean * (0.4 + 0.8 * uShell)) + uComb * uShell);
  transformed += dir * furH;
  vFlow = aFlow; vFurT = normalize(normalMatrix * normalize(nrm + fl * uLean * 1.6));
}` : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uDetail; uniform float uDetailScale; uniform vec3 uTint; uniform float uDither;
centroid varying vec3 vPbr; centroid varying vec4 vMisc; varying vec3 vRest;
${fur ? 'uniform float uShell; uniform float uFurDensity; varying vec3 vFlow; varying vec3 vFurT;' : ''}
float chHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float chNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(chHash(i), chHash(i + vec3(1,0,0)), f.x), mix(chHash(i + vec3(0,1,0)), chHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(chHash(i + vec3(0,0,1)), chHash(i + vec3(1,0,1)), f.x), mix(chHash(i + vec3(0,1,1)), chHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= uTint;
${fur ? `
float furMask = step(0.004, vMisc.z), furTip = 0.0;
{ // the coat: a field of soft blobs laid over the rest pose, stretched along the lie of the hair. Each shell keeps only
  // the blobs that are still "tall enough" there, so the islands shrink into tapering strands as the shells rise.
  vec3 q = vRest * uFurDensity, fl = vFlow / max(length(vFlow), 1e-4);
  q -= fl * dot(q, fl) * 0.62;
  float strand = chNoise(q) * 0.75 + chNoise(q * 2.3 + 11.0) * 0.25;
  float clump = chNoise(vRest * uFurDensity * 0.14 + 5.0);                       // tufts: neighbouring hairs share a length
  float h = uShell / (0.6 + 0.4 * clump);
  float th = mix(0.3, 0.8, h);
  float w = fwidth(strand) * 0.9 + 0.015;
  float a = smoothstep(th - w, th + w, strand);
  // far away the strands are smaller than a pixel: melt into even coverage instead of sparkling
  float avg = 1.0 - smoothstep(0.24, 0.76, th), px = length(fwidth(q));
  a = mix(a, avg * (1.0 - smoothstep(0.95, 1.05, h)), smoothstep(0.45, 1.3, px));
  a += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * uDither;
  if (uShell > 0.0) { if (furMask < 0.5 || a < 0.06) discard; diffuseColor.a = a; }
  // dark at the roots (hairs shade each other), pale dusty tips, every tuft a slightly different tone
  float tone = mix(0.5, 1.12, pow(uShell, 0.65)) * (0.86 + 0.28 * clump);
  diffuseColor.rgb *= mix(1.0, tone, furMask);
  furTip = uShell * furMask;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.12 + 0.035, smoothstep(0.55, 1.0, uShell) * furMask);
}` : `
{ // living skin is never one flat colour: blotches of redder and paler flesh, finer mottling on top (rest-pose space, so it sticks)
  float sk = vMisc.w;
  if (sk > 0.01) {
    float bl = chNoise(vRest * 1.25 + 3.0) * 0.6 + chNoise(vRest * 3.7 + 9.0) * 0.4 - 0.5;
    float mot = chNoise(vRest * 17.0) - 0.5;
    diffuseColor.rgb *= 1.0 + sk * ${person ? '(bl * vec3(0.08, -0.02, -0.05) + mot * vec3(0.04, 0.01, -0.01))' : '(bl * vec3(0.12, -0.06, -0.09) + mot * vec3(0.05, 0.0, -0.02))'};
  }
}`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor *= vPbr.x;
${fur ? '' : 'roughnessFactor = clamp(roughnessFactor * mix(1.0, 0.78 + 0.44 * chNoise(vRest * 6.0 + 2.0), vMisc.w), 0.05, 1.0);       // patches of oil and of dry skin'}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${fur ? '' : `
{ // fine grain, derived from the rest pose so it sticks to the skin as it moves: weave on cloth, pores on skin
  if (uDetail > 0.0) {
    vec3 dp = vRest * uDetailScale;
    float weave = sin(dp.x + dp.y) * sin(dp.y - dp.x + dp.z);
    float pores = chNoise(dp * 0.9) + 0.5 * chNoise(dp * 2.1) - 0.75;
    float strands = chNoise(vec3(dp.x * 1.6, dp.y * 0.12, dp.z * 1.6)) * 2.2 - 1.1;
    float hgt = mix(mix(weave, strands, step(0.5, vMisc.z)), pores * 1.4, vMisc.w);
    vec3 dpdx = dFdx(vViewPosition), dpdy = dFdy(vViewPosition);
    float dhx = dFdx(hgt), dhy = dFdy(hgt);
    vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1);
    float fade = 1.0 - smoothstep(0.35, 1.1, length(fwidth(dp)));       // melts away at a distance instead of shimmering
    vec3 sg = sign(det) * (dhx * r1 + dhy * r2) / max(abs(det), 1e-7);
    normal = normalize(normal - sg * (uDetail * fade / uDetailScale));
  }
}`}`);
    probeLit(sh, { ao: 'vMisc.x', gloss: 'mix(1.0, 0.6, vMisc.w)', after: `{ // light coming through thin flesh from behind; a soft rim (fur: along its fuzzy outline)
    float back = clamp(-ndl * 0.6 + 0.4, 0.0, 1.0) * vMisc.y * vMisc.w; reflectedLight.directDiffuse += alb * vec3(1.0, 0.4, 0.26) * keyC * back * 0.3;
    float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl) * edge; reflectedLight.directDiffuse += (alb * 0.75 + 0.04) * keyC * rim * ao * ${fur ? '0.6 * (0.3 + furTip)' : '0.3'}; }` });
  };
  m.customProgramCacheKey = () => (fur ? 'char2' : person ? 'char3P' : 'char3') + (o.physical ? 'p' : 's') + (fur ? (fur.shell > 0 ? 'F' : 'f') : '') + (o.side || 0);
  return m;
}

// ================================================================================================ PAINTERLY FACETS
// The storybook look: every character is a few hundred flat polygons, and each polygon is painted like a brush stroke.
//  * flat facets: the normal comes from screen-space derivatives (three's flatShading), with a touch of the sculpt's
//    smooth normal mixed back in so that a big plane still carries a faint gradient;
//  * every facet has its own tone: a random byte baked per facet at build time (attribute aFacet) shifts value and hue
//    by a few percent. It is geometry data, so it never swims when the character moves;
//  * painterly light: the lit side is warmed and saturated, the shadow side falls towards blue-violet (never grey),
//    creases go deep and cool, thin flesh (ears) glows when lit from behind, and a soft warm rim lifts the silhouette.
export const FACET_LOOK = {
  /** from where the light on a person is held back, and how much more there can be */
  top: { value: new THREE.Vector2(0.8, 0.6) },
  vary: { value: 0.09 },           // how much the tone of a facet may differ from its neighbour
  soft: { value: 0.14 },           // how much of the smooth normal is mixed into the flat one
  violet: { value: 1.0 },          // strength of the blue-violet shadow side
  warm: { value: 1.0 },            // warmth of the lit side
  rim: { value: 0.55 },
};
if (typeof window !== 'undefined') window.__FACET = FACET_LOOK;          // (for trials: tools/lab)
/** true when a model from the pack was built as facets (three vertices per triangle, nothing shared) */
export function isFaceted(model) { return model.index.count === model.nv; }
/** gives a geometry the per-facet tone attribute. With `model`: the byte baked by tools/sculpt/decimate.mjs; otherwise one random tone per triangle (geometry must be un-indexed) */
export function facetAttr(g, model = null, seed = 7) {
  const n = g.attributes.position.count, a = new Uint8Array(n);
  if (model && model.matIds && model.nv === n) for (let v = 0; v < n; v++) a[v] = model.matIds[v * 4 + 3];
  else { let s = seed * 9301 + 49297; for (let v = 0; v < n; v += 3) { s = (s * 1664525 + 1013904223) >>> 0; const t = s >>> 24; a[v] = t; if (v + 1 < n) a[v + 1] = t; if (v + 2 < n) a[v + 2] = t; } }
  g.setAttribute('aFacet', new THREE.BufferAttribute(a, 1, true));
  return g;
}
/**
 * An apron or a skirt lies ON the legs: no knee ever comes through it, whatever he does. Every point of such cloth (aPbr.w > 0: src/engine/people.js) that a thigh or a shin has passed moves out,
 * away from the middle of the body, until it is in front of the leg again; beside the leg it slopes back to where it hung. The joints and how thick the legs are come at the end of the bones' texture (src/world/human.js).
 */
const OVER_LEGS = `#ifdef USE_SKINNING
vec4 legAt(int i) { int n = textureSize(boneTexture, 0).x, j = n * n - 8 + i; vec4 q = texelFetch(boneTexture, ivec2(j % n, j / n), 0); return vec4((bindMatrixInverse * vec4(q.xyz, 1.0)).xyz, q.w); }
float legR(vec4 r, float u) { float k = clamp(u, 0.0, 1.0) * 3.0; return k < 1.0 ? mix(r.x, r.y, k) : k < 2.0 ? mix(r.y, r.z, k - 1.0) : mix(r.z, r.w, k - 2.0); }
// how far p has to go along n to be in front of both thighs (or both shins) and of what a cloth stretched from the one to the other would cover
float legsOut(vec3 p, vec3 n, vec3 aL, vec3 bL, vec3 aR, vec3 bR, vec4 r, float gap, float side) {
  vec3 eL = bL - aL, eR = bR - aR; float qL = 1.0 / dot(eL, eL), qR = 1.0 / dot(eR, eR), t = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 q = p + n * t; float uL = clamp(dot(q - aL, eL) * qL, 0.0, 1.0), uR = clamp(dot(q - aR, eR) * qR, 0.0, 1.0); vec3 cL = aL + eL * uL, dL = p - cL, dR = p - aR - eR * uR; float RL = legR(r, uL) + gap, RR = legR(r, uR) + gap, o = 0.0;
    float bl = dot(dL, n), hl = sqrt(max(dot(dL, dL) - bl * bl, 0.0)), br = dot(dR, n), hr = sqrt(max(dot(dR, dR) - br * br, 0.0));          // (h: how far from the middle of the leg it passes)
    if (hl < RL + side) o = max(o, (sqrt(max(RL * RL - hl * hl, 0.0)) - bl) * (1.0 - smoothstep(RL, RL + side, hl)));
    if (hr < RR + side) o = max(o, (sqrt(max(RR * RR - hr * hr, 0.0)) - br) * (1.0 - smoothstep(RR, RR + side, hr)));
    vec3 ab = dL - dR; float L2 = dot(ab, ab) + 1e-4; vec3 dp = dL - ab * (dot(dL, ab) / L2), np = n - ab * (dot(n, ab) / L2); float A = dot(np, np);
    if (A > 0.05) { float B = dot(dp, np), h2 = max(dot(dp, dp) - B * B / A, 0.0), k = 0.5, x = 0.0; for (int j = 0; j < 2; j++) { float R = mix(RL, RR, k); x = (sqrt(max(R * R - h2, 0.0) * A) - B) / A; k = clamp(dot(dL + n * x, ab) / L2, 0.0, 1.0); if (j == 1) { float w = dot(dL + n * x, ab) / L2, R1 = mix(RL, RR, k), h = sqrt(h2); if (w > 0.0 && w < 1.0) o = max(o, x * (1.0 - smoothstep(R1, R1 + side, h))); } } }
    t = o;
  }
  return min(t, 6.0);
}
vec3 overLegs(vec3 p, vec3 n, float k, float front) {
  vec4 hl = legAt(0), kl = legAt(1), al = legAt(2), hr = legAt(3), kr = legAt(4), ar = legAt(5), e = legAt(6); float gap = k * mix(0.12, 0.5, front);          // (at his sides it lies close)
  return p + n * max(legsOut(p, n, hl.xyz, kl.xyz, hr.xyz, kr.xyz, vec4(hl.w, kl.w, al.w, hr.w), gap, 1.5), legsOut(p, n, kl.xyz, al.xyz, kr.xyz, ar.xyz, vec4(hr.w, kr.w, ar.w, e.w), gap, 2.2)) * min(1.0, k * 4.0);
}
#endif`;
/** o: { person, tint, side, vary (multiplies the global tone variation), gloss (0..1: how much highlight survives), pop (light gain: 1; the hero a little more), rim (gain of the rim light), bounce (gain of the floor's light on skin) } */
export function makeFacetMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, flatShading: true, side: o.side ?? THREE.FrontSide });
  const uni = { uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uVaryK: { value: o.vary ?? 1 }, uGloss: { value: o.gloss ?? 0.5 }, uPop: { value: o.pop ?? 1 }, uRimK: { value: o.rim ?? 1 }, uBncK: { value: o.bounce ?? 1 }, uStar: { value: o.star ?? 0 }, uTop: FACET_LOOK.top };
  m.userData.uniforms = uni; const P = !!o.person;
  m.onBeforeCompile = (sh) => {
    if (P) { Object.assign(sh.uniforms, PAINT); }
    Object.assign(sh.uniforms, uni, { uVary: FACET_LOOK.vary, uSoft: FACET_LOOK.soft, uWarm: FACET_LOOK.warm, uRim: FACET_LOOK.rim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute ' + (P ? 'vec4' : 'vec3') + ' aPbr; attribute vec4 aMisc; attribute float aFacet; centroid varying vec3 vPbr; centroid varying vec4 vMisc; varying float vFacet; centroid varying vec3 vSmoothN;' + (P ? ' varying vec3 vRest; flat varying float vKind;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr.xyz; vMisc = aMisc; vFacet = aFacet;' + (P ? ' vRest = position; vKind = aMisc.y * 255.0; vMisc.y = 0.0;' : ''))
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvSmoothN = transformedNormal;')
    if (P && !o.crowd) sh.vertexShader = sh.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + OVER_LEGS)
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\nif (aPbr.w > 0.002) transformed = overLegs(transformed, normalize((skinMatrix * vec4(position.x, 0.0, position.z + 0.1, 0.0)).xyz), aPbr.w, smoothstep(0.05, 0.75, position.z / length(position.xz + vec2(0.0, 0.01))));\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uTint; uniform float uVary; uniform float uVaryK; uniform float uSoft; uniform float uWarm; uniform float uRim; uniform float uRimK; uniform float uGloss; uniform float uPop; uniform float uBncK; uniform float uStar; uniform vec2 uTop;
centroid varying vec3 vPbr; centroid varying vec4 vMisc; varying float vFacet; centroid varying vec3 vSmoothN;${P ? `
#define LIMB ${o.crowd ? '0.0' : '(vMisc.w * smoothstep(3.6, 4.6, abs(vRest.x)))'}          // (1 on the skin of hands and forearms, by where they lie in the resting pose)
#define LEATHER ((1.0 - step(0.5, vKind)) * (1.0 - vMisc.w) * step(vMisc.z, 0.5) * (1.0 - smoothstep(0.1, 0.3, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))))          // (dark polished shoes: art/targets/p1 - nearly black, every plane mirrors one thing)
#define DARKHAIR(c) (step(0.5, vMisc.z) * (1.0 - vMisc.w) * (1.0 - smoothstep(uHairD.z, uHairD.w, dot(c, vec3(0.3, 0.59, 0.11)))))          // (black hair stays black under a lamp: only a few strands of it shine - art/targets/p3)
#define CLOSE (1.0 - smoothstep(uClose.x, uClose.y, length(vViewPosition)))          // (1 beside the lens: there a sleeve is broad soft planes, not crumpled paper; far away the planes must stand out)
#define LINEN ((1.0 - vMisc.w) * step(vMisc.z, 0.5) * smoothstep(0.3, 0.6, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))))          // (white cloth: broad soft planes, or a sleeve is crumpled paper)` : ''}`)
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + (P ? '\n' + PAINT_FRAG_REST : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= uTint;
{ // one brush stroke per facet: a little lighter or darker, a little warmer or cooler than the next
  float a = vFacet - 0.5, b = fract(vFacet * 7.31 + 0.17) - 0.5, v = uVary * uVaryK;
  diffuseColor.rgb *= (1.0 + 2.0 * v * a) * vec3(1.0 + 0.9 * v * b, 1.0, 1.0 - 1.3 * v * b);
}${P ? '\n' + PAINT_REST + `
if (vMisc.z > 0.5) vPuv *= vec2(5.0, 0.7);          // (hair: the strokes run down the strand)
{ vec3 before = diffuseColor.rgb; diffuseColor.rgb = paintColour(diffuseColor.rgb); diffuseColor.rgb = mix(before, diffuseColor.rgb, vMisc.w > 0.5 ? 0.35 : vMisc.z > 0.5 ? 1.35 : 1.0); }
{ vec3 d = diffuseColor.rgb; float lea = LEATHER, red = smoothstep(0.45, 0.75, 1.0 - min(d.r, min(d.g, d.b)) / max(max(d.r, max(d.g, d.b)), 1e-4)); diffuseColor.rgb = d * mix(1.0, mix(uLea.x, 1.0, red), lea) + (1.0 - lea) * uDarkC.rgb * (1.0 - smoothstep(0.0, uDarkC.w, dot(d, vec3(0.3, 0.59, 0.11)))) * (1.0 - 0.85 * smoothstep(0.55, 0.8, 1.0 - min(d.r, min(d.g, d.b)) / max(max(d.r, max(d.g, d.b)), 1e-4))) * (vMisc.z > 0.5 ? uHairD.x : 1.0) * (1.0 - vMisc.w) * mix(1.0, 0.3, smoothstep(uDarkL.x, uDarkL.y, dot(vL0 + uFlC * 0.5 / (1.0 + dot(uFlP.xyz + vViewPosition, uFlP.xyz + vViewPosition) * uFlP.w), vec3(0.3, 0.59, 0.11)))); }          // (black cloth is never black: worn, it takes the light - a man's leg beside the lens is a leg, not a hole)
{ float w = vMisc.w; vec3 d = diffuseColor.rgb; diffuseColor.rgb = mix(d, d * uSkinC.rgb * mix(1.0, min(1.0, 0.38 / max(dot(d, vec3(0.3, 0.59, 0.11)), 1e-3)), 0.8), uSkinC.w * w); }          // (painted skin: peach and orange, never chalk)` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * vPbr.x, 0.3, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sn = normalize(vSmoothN); if (dot(sn, normal) < 0.0) sn = -sn; normal = normalize(mix(normal, sn, ${P ? 'vMisc.w > 0.5 ? mix(uFilm.w, mix(uLimb.x, uClose.w, CLOSE), LIMB) : mix(mix(uCloth.x, uClose.z, CLOSE), uLin.x, LINEN)' : 'uSoft'})); }${P ? ` if (vMisc.w < 0.5) normal = paintNormal(normal);
lfFront = gl_FrontFacing ? 1.0 : 0.0; if (lfFront < 0.5) normal = -normal;          // (along an outline the far side wins a few samples: lit as an inside - it faces up, to the lamp - it drew dotted white lines round every sleeve. So the inside of cloth takes the light of its outside)` : ''}`);
    probeLit(sh, { ao: 'vMisc.x', gloss: 'uGloss * mix(1.0, 0.45, vMisc.w)', gain: P ? '1.0' : '0.0', star: P && !o.crowd ? '(uStar * mix(0.5, 1.0, max(vMisc.w, LINEN)))' : !P && o.star ? 'uStar' : '', card: P ? 'uStar * vMisc.w' : 'uStar',          // (his white coat and his face take it; the crimson apron stays deep)
      front: P ? 'uPale.w * vMisc.w' : '',
      fill: P ? 'mix(1.0, mix(2.2, uLimb.z, LIMB), vMisc.w)' : 'mix(1.0, 2.2, vMisc.w)',          // (an eye light: a face is never lost in the dark under a lamp)
      // skin: the red floor throws warm light up under chins and noses (uBounce); the lamps' orange would turn every face into a pumpkin - what falls on skin is pulled part of the way to its own brightness; then the lit side: warm and saturated
      paint: (P ? 'float lea = LEATHER * (1.0 - me); E *= mix(1.0, uLea.y, lea); { float dc = (1.0 - vMisc.w) * step(vMisc.z, 0.5) * (1.0 - smoothstep(0.08, 0.24, dot(alb, vec3(0.3, 0.59, 0.11)))); E *= mix(vec3(1.0), uClothW, dc * (1.0 - lit)); } { float gh = step(0.5, vMisc.z) * (1.0 - vMisc.w) * smoothstep(0.1, 0.3, dot(alb, vec3(0.3, 0.59, 0.11))) * uGreyH; E = mix(E, vec3(dot(E, vec3(0.3, 0.59, 0.11))) * vec3(1.16, 1.0, 0.86), gh); E = mix(E, vec3(dot(E, vec3(0.3, 0.59, 0.11))) * uHairC.rgb, uHairC.w * step(0.5, vMisc.z) * (1.0 - vMisc.w) * (1.0 - gh)); } { float yh = dot(E, vec3(0.3, 0.59, 0.11)); E *= mix(vec3(1.0), uHairD.y * (1.0 - exp(-yh / uHairD.y)) / max(yh, 1e-4) * vec3(1.16, 0.84, 0.72), DARKHAIR(alb)); } { float ln = LINEN * (1.0 - me) * uLinP.w, yl = dot(E, vec3(0.3, 0.59, 0.11)); yl = yl > 0.5 ? 0.5 + 0.34 * (1.0 - exp(-(yl - 0.5) / 0.34)) : yl; E = mix(E, pow(max(yl, 1e-4), 0.92) * uLinP.rgb * mix(vec3(0.94, 0.96, 1.22), mix(vec3(1.0), vec3(1.1, 1.22, 1.12), smoothstep(0.45, 1.1, yl)), smoothstep(0.03, 0.3, yl)), ln); E = mix(E, vec3(dot(E, vec3(0.3, 0.59, 0.11))) * uCloP.rgb, uCloP.w * (1.0 - vMisc.w) * step(vMisc.z, 0.5) * (1.0 - LINEN) * (1.0 - me)); } ' : '') + 'E += vL0 * vec3(1.18, 0.74, 0.54) * uBounce * uBncK * vMisc.w * (1.0 - smoothstep(-0.65, 0.35, wn.y)) * mix(0.55, 1.0, ao); { float yy = dot(E, vec3(0.3, 0.59, 0.11)); E = mix(E, vec3(yy) * vec3(1.13, 0.96, 0.92), 0.74 * vMisc.w); E *= mix(mix(vec3(0.90, 0.93, 1.16), vec3(1.20, 0.86, 0.84), vMisc.w), vec3(1.0), lit); } E *= uPop * mix(vec3(1.0), vec3(1.07, 1.0, 0.9), lit * uWarm);' + (P ? ' { float cr = smoothstep(0.6, 0.85, 1.0 - max(alb.g, alb.b) / max(alb.r, 1e-4)) * (1.0 - vMisc.w) * step(vMisc.z, 0.5) * (1.0 - lea) * (1.0 - me); E *= mix(vec3(1.0), uCrimT * uCrim.x * exp2(uCrim.y * (vFacet - 0.5)) * pow(clamp(dot(E, vec3(0.3, 0.59, 0.11)) / uCrim.w, 0.04, 4.0), uCrim.z), cr); } E *= pow(max(L0 / uAdapt.x, 1.0), -uAdapt.y); { float ys = dot(E, vec3(0.3, 0.59, 0.11)), sft = smoothstep(1.05, 1.2, uBncK); E *= mix(1.0, clamp(pow(max(ys, 1e-3) / 0.62, uAdapt.w * (1.0 - 0.72 * sft)), 0.4, 1.4) * exp2(uAdapt.z * (1.0 - 0.7 * sft) * (vFacet - 0.5) * (1.0 - LIMB)), vMisc.w); } E *= mix(exp2(uCloth.y * (1.0 - 0.55 * CLOSE) * (1.0 - uLin.y * LINEN) * (vFacet - 0.5)) * (1.0 - uCloth.z * smoothstep(0.1, -0.7, wn.y)), 1.0, vMisc.w) * mix(1.0, exp2(uLimb.y * (1.0 - 0.3 * CLOSE) * (vFacet - 0.5)) * (1.0 - uLimbU * smoothstep(0.35, -0.7, wn.y)) * (1.0 + 0.4 * smoothstep(0.1, 0.9, wn.y)), LIMB); E *= mix(1.0, pow(clamp(dot(E, vec3(0.3, 0.59, 0.11)) / uLimbF.x, 0.02, 1.0), -uLimbF.y), LIMB); { float ys = dot(E, vec3(0.3, 0.59, 0.11)); E *= mix(vec3(1.0), mix(mix(mix(uDeep.rgb, uLimbD.rgb, LIMB), vec3(1.0, 0.92, 0.88), 0.6 * smoothstep(1.05, 1.2, uBncK)), mix(uPale.rgb, uLimbL, LIMB), smoothstep(0.3, 0.95, ys)) * 0.88, vMisc.w); E += vec3(1.0, 0.24, 0.1) * uLimbD.w * (0.25 + L0) * (1.0 - smoothstep(0.0, 0.7, ys)) * LIMB; }' : '') + (o.person ? ' { float ye = dot(E, vec3(0.3, 0.59, 0.11)), wh = smoothstep(0.34, 0.66, dot(alb, vec3(0.3, 0.59, 0.11))) * (1.0 - vMisc.w), t0 = mix(uTop.x * mix(1.0, uBurn.x, wh), uDeep.w, vMisc.w), t1 = mix(uTop.y * mix(1.0, uBurn.y, wh), uDeep.w * 0.8, vMisc.w)' + (P ? ' * mix(1.0, 0.8, LIMB)' : '') + '; if (ye > t0) E *= (t0 + t1 * (1.0 - exp(-(ye - t0) / t1))) / ye; E *= mix(vec3(1.0), mix(vec3(0.60, 0.56, 0.72), vec3(1.16, 1.06, 0.92), form), wh * uBurn.w);' + (P ? ' E *= mix(vec3(1.0), mix(uLimbP.rgb, uLimbQ.rgb, form) * exp2(uLimbQ.w * (vFacet - 0.5)), LIMB * uLimbP.w);' : '') + ' }' : ''),          // (nobody burns out under a lamp: painted, never white)
      after: `{ float skin = vMisc.w;
  ${P ? `if (lea > 0.01) { // leather: a dark mirror. A plane that looks at the lamps is orange, one that looks at a window violet, the rest nearly black
    vec3 rw = (vec4(reflect(-vd, normal), 0.0) * viewMatrix).xyz, mr = lfRoom(rw, 0.34) * vec3(1.3, 0.8, 0.8); mr *= 0.25 + 1.5 * dot(mr, vec3(0.3, 0.59, 0.11)); mr = mr / (1.0 + dot(mr, vec3(0.3, 0.59, 0.11)) * 0.45); reflectedLight.indirectSpecular += mr * (uLea.z + uLea.w * pow(1.0 - ndv, 4.0) * edge) * clamp(0.35 + 0.8 * L0, 0.0, 1.3) * ao * lea; }
  if (skin < 0.5 && me < 0.5 && vMisc.z < 0.5 && lea < 0.5) { // no cloth goes black or navy in the shade: it keeps a deep, warm rest of its own colour (art/targets/p1, p2: wine, plum, dark brown)
    vec3 own = alb / max(max(alb.r, alb.g), max(alb.b, 1e-4)); float os = smoothstep(0.2, 0.6, 1.0 - min(own.r, min(own.g, own.b))); reflectedLight.indirectDiffuse += mix(vec3(0.34, 0.09, 0.09), own, os) * uClothD.rgb * exp(-dot(alb * E, vec3(0.3, 0.59, 0.11)) * uClothD.w); }
  if (skin > 0.5) { // nor does a face or a hand go flat brown in it: the shade side of skin glows deep orange-red, and the planes still show (art/targets/p2, p3, p5)
    vec3 own = alb / max(alb.r, 1e-4); reflectedLight.indirectDiffuse += uSkinD.rgb * mix(vec3(1.0), own / vec3(1.0, 0.55, 0.4), 0.5) * mix(0.45, 1.2, ndv) * mix(0.8, 1.2, vFacet) * mix(0.55, 1.0, ao) * smoothstep(0.0, 0.3, alb.r) * exp(-dot(alb * E, vec3(0.3, 0.59, 0.11)) * uSkinD.w) * skin; }` : ''}
  // light through thin flesh: an ear held against the light glows
  float back = clamp(-ndl * 0.6 + 0.5, 0.0, 1.0) * vMisc.y * skin; reflectedLight.directDiffuse += alb * vec3(1.0, 0.4, 0.24) * keyC * back * 0.42;
  // faceted hair of the version-2 heads (fur 0.8): near-black hair would swallow its planes, so the facets that face the light catch a warm brown light and a broad sheen
  float hairV2 = smoothstep(0.6, 0.72, vMisc.z) * (1.0 - smoothstep(0.88, 0.95, vMisc.z));
  if (hairV2 > 0.0) { float gy = smoothstep(0.1, 0.3, dot(alb, vec3(0.3, 0.59, 0.11))) * uGreyH; vec3 hk = mix(${P ? 'mix(keyC, vec3(dot(keyC, vec3(0.3, 0.59, 0.11))) * uHairC.rgb, uHairC.w)' : 'keyC'}, vec3(dot(keyC, vec3(0.3, 0.59, 0.11))) * vec3(1.16, 1.0, 0.86), gy) * (1.0 - 0.7 * gy);${P ? ' hk *= mix(1.0, 1.0 / (1.0 + dot(hk, vec3(0.3, 0.59, 0.11)) * 0.55), DARKHAIR(alb));' : ''}          // (silver hair needs no help to be seen, and takes no blue from the moon)
    reflectedLight.directDiffuse += (alb * 2.0 + vec3(0.016, 0.01, 0.006)) * hk * clamp(ndl, 0.0, 1.0) * hairV2 * 0.45 * sh;
    reflectedLight.directSpecular += vec3(0.05, 0.035, 0.024) * hk * pow(max(dot(wn, normalize(keyD + wv)), 0.0), 6.0) * hairV2 * ao * 0.45 * sh; reflectedLight.indirectDiffuse += ${P ? 'mix(vec3(0.006, 0.005, 0.009), vec3(0.0065, 0.0025, 0.003), DARKHAIR(alb))' : 'vec3(0.006, 0.005, 0.009)'} * hairV2;
  }
  ${P ? `{ // where the lamps strike it full on, skin is pale and a little moist: a crisp peach light on knuckles, nose, brow and forearm (art/targets/p3, p5)
    vec3 hn = normalize(mix(wn, (vec4(normalize(vSmoothN), 0.0) * viewMatrix).xyz, 0.9 * LIMB));      // (on a hand it lies softly over the round of it, never as one bright pane)
    float g = smoothstep(mix(uSkinH.x, 0.72, LIMB), mix(uSkinH.y, 0.99, LIMB), dot(hn, normalize(uFilmK * 1.4 + wv))) * smoothstep(0.15, 0.55, dot(hn, uFilmK));
    reflectedLight.directDiffuse += vec3(1.0, 0.76, 0.6) * min(dot(E, vec3(0.3, 0.59, 0.11)), uBurn.z) * g * mix(uSkinH.z, uLimb.w, LIMB) * skin * ao * mix(uSkinH.w, 1.0, sh);
  }` : ''}
  // a soft warm rim on the side of the light: it lifts him off the room
  float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl) * edge; reflectedLight.directDiffuse += (alb * 0.75 + 0.05) * keyC * rim * uRim * uRimK * ao * 0.7 * (0.35 + 0.65 * sh);
}` });
  };
  m.customProgramCacheKey = () => 'facet27' + (o.side || 0) + (P ? 'p' : o.star ? 's' : '') + (o.crowd ? 'c' : '');
  return m;
}
