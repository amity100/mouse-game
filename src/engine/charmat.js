// The material used by every sculpted character: PBR with painted vertex colours, plus
//  * baked ambient occlusion (creases, eye sockets, between fingers)
//  * light bleeding through thin skin (ears, fingers) and a soft red-tinted shadow edge on skin
//  * fine procedural surface grain (cloth weave / pores) so close-ups do not look like plastic
//  * optional shell fur: the mesh is drawn several times, pushed out along its normals, with strands cut out
import * as THREE from 'three';
import { SHADE } from './pbr.js';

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
  const m = o.physical ? new THREE.MeshPhysicalMaterial({ ...base, sheen: o.sheen ?? 0, sheenRoughness: o.sheenRoughness ?? 0.5, sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff), clearcoat: o.clearcoat ?? 0, clearcoatRoughness: 0.15 }) : new THREE.MeshStandardMaterial(base);
  const fur = o.fur || null, person = !!o.person;
  if (fur && fur.shell > 0) m.alphaToCoverage = true;       // strands are cut out with coverage, so they stay soft-edged
  const uni = { uDetail: { value: o.detail ?? 0 }, uDetailScale: { value: o.detailScale ?? 30 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) } };
  if (fur) Object.assign(uni, { uShell: { value: fur.shell }, uFurLen: { value: fur.len }, uFurDensity: { value: fur.density }, uComb: fur.comb, uLean: { value: fur.lean ?? 1.0 } });
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uEnvDiffuse: SHADE.envDiffuse, uKeyDirV: CHAR.keyDirV, uKeyCol: CHAR.keyCol, uDither: CHAR.dither });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
${fur ? 'attribute vec3 aFlow; uniform float uShell; uniform float uFurLen; uniform vec3 uComb; uniform float uLean; varying vec3 vFlow; varying vec3 vFurT;' : ''}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vMisc = aMisc; vRest = position;')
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
uniform float uEnvDiffuse; uniform vec3 uKeyDirV; uniform vec3 uKeyCol; uniform float uDetail; uniform float uDetailScale; uniform vec3 uTint; uniform float uDither;
varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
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
}`}`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= uEnvDiffuse;\n#endif')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ float cao = vMisc.x;
  ${fur ? 'cao = mix(cao, 1.0, 0.45 * furMask);' : ''}
  reflectedLight.indirectDiffuse *= cao; reflectedLight.indirectSpecular *= cao * cao; reflectedLight.directDiffuse *= mix(1.0, cao, 0.55); reflectedLight.directSpecular *= mix(1.0, cao, 0.7);
  float skin = vMisc.w, ndl = dot(normal, uKeyDirV);
  // light coming through thin flesh from behind
  float back = clamp(-ndl * 0.6 + 0.4, 0.0, 1.0) * vMisc.y * skin;
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.34, 0.22) * uKeyCol * back * 0.24;
  // soft, warm terminator
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0) - clamp(ndl, 0.0, 1.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.9, 0.22, 0.12) * uKeyCol * wrap * skin * 0.16;
  ${fur ? '' : `
  { vec3 vdn = normalize(vViewPosition); float ndv = clamp(dot(normal, vdn), 0.0, 1.0);
    // skin: blood shows where the light falls off - a narrow red band along the terminator - and the fine down on it
    // catches the light at the silhouette (what keeps a face from looking like vinyl)
    float term = smoothstep(-0.5, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.5, ndl));
    reflectedLight.directDiffuse += diffuseColor.rgb * ${person ? 'vec3(1.0, 0.42, 0.3) * 0.03' : 'vec3(1.0, 0.3, 0.18) * 0.045'} * uKeyCol * term * skin * mix(1.0, cao, 0.6);
    // (the broad wrap above is too red for people - it turned tanned, shadowed skin crimson: take most of it back, less saturated)
    ${person ? `reflectedLight.directDiffuse += diffuseColor.rgb * (vec3(0.78, 0.52, 0.42) * 0.07 - vec3(0.9, 0.22, 0.12) * 0.16 * 0.88) * uKeyCol * wrap * skin;
    // the same for the light through thin flesh: on a person it is a faint warm glow in an ear, not red paint on every finger
    reflectedLight.directDiffuse += diffuseColor.rgb * (vec3(0.9, 0.5, 0.38) * 0.07 - vec3(1.0, 0.34, 0.22) * 0.24 * 0.75) * uKeyCol * back;` : 'reflectedLight.directDiffuse += diffuseColor.rgb * (vec3(0.8, 0.44, 0.32) * 0.07 - vec3(0.9, 0.22, 0.12) * 0.16 * 0.7) * uKeyCol * wrap * skin;'}
    float fz = pow(1.0 - ndv, 3.5);
    reflectedLight.directDiffuse += (diffuseColor.rgb * 0.6 + 0.12) * uKeyCol * fz * skin * 0.06 * clamp(ndl * 0.6 + 0.4, 0.0, 1.0) * cao;
    reflectedLight.directSpecular *= mix(1.0, ${person ? '0.6' : '0.8'}, skin);          // (a person's skin: a broad soft sheen, never a hard wet highlight)
    // cloth: the loose fibres standing off the weave scatter light at grazing angles - a soft sheen, never a hard highlight
    float clothK = (1.0 - skin) * (1.0 - step(0.5, vMisc.z)) * smoothstep(0.5, 0.75, roughnessFactor);
    reflectedLight.directDiffuse += diffuseColor.rgb * uKeyCol * pow(1.0 - ndv, 3.0) * clothK * 0.085 * clamp(ndl * 0.5 + 0.5, 0.0, 1.0) * cao;
    reflectedLight.directSpecular *= 1.0 - 0.5 * clothK;
  }`}
  ${fur ? `
  { // hair shines in a band across the strands, not in a dot (Kajiya-Kay), and catches light along its fuzzy outline
    vec3 vd = normalize(vViewPosition), hv = normalize(uKeyDirV + vd), tn = normalize(vFurT);
    float th = dot(tn, hv), band = pow(sqrt(max(0.0, 1.0 - th * th)), 90.0);
    float lit = clamp(ndl * 0.7 + 0.45, 0.0, 1.0);
    reflectedLight.directSpecular += (diffuseColor.rgb * 0.6 + 0.12) * uKeyCol * band * lit * cao * (0.25 + 0.75 * furTip) * 0.55 * furMask;
    float rim = pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 2.6);
    reflectedLight.directDiffuse += diffuseColor.rgb * (uKeyCol * 0.83 + vec3(0.23,0.38,0.64)) * rim * furTip * 0.58;
  }` : ''}
}`);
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
  vary: { value: 0.09 },           // how much the tone of a facet may differ from its neighbour
  soft: { value: 0.14 },           // how much of the smooth normal is mixed into the flat one
  violet: { value: 1.0 },          // strength of the blue-violet shadow side
  warm: { value: 1.0 },            // warmth of the lit side
  rim: { value: 0.55 },
};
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
/** o: { person, tint, side, vary (multiplies the global tone variation), gloss (0..1: how much highlight survives) } */
export function makeFacetMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, flatShading: true, side: o.side ?? THREE.FrontSide });
  const uni = { uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uVaryK: { value: o.vary ?? 1 }, uGloss: { value: o.gloss ?? 0.5 }, uMoon: { value: 0 } };
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uEnvDiffuse: SHADE.envDiffuse, uKeyDirV: CHAR.keyDirV, uKeyCol: CHAR.keyCol, uVary: FACET_LOOK.vary, uSoft: FACET_LOOK.soft, uViolet: FACET_LOOK.violet, uWarm: FACET_LOOK.warm, uRim: FACET_LOOK.rim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr; attribute vec4 aMisc; attribute float aFacet; varying vec3 vPbr; varying vec4 vMisc; varying float vFacet; varying vec3 vSmoothN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vMisc = aMisc; vFacet = aFacet;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvSmoothN = transformedNormal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uEnvDiffuse; uniform vec3 uKeyDirV; uniform vec3 uKeyCol; uniform vec3 uTint; uniform float uVary; uniform float uVaryK; uniform float uSoft; uniform float uViolet; uniform float uWarm; uniform float uRim; uniform float uGloss; uniform float uMoon;
varying vec3 vPbr; varying vec4 vMisc; varying float vFacet; varying vec3 vSmoothN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= uTint;
{ // one brush stroke per facet: a little lighter or darker, a little warmer or cooler than the next
  float a = vFacet - 0.5, b = fract(vFacet * 7.31 + 0.17) - 0.5, v = uVary * uVaryK;
  diffuseColor.rgb *= (1.0 + 2.0 * v * a) * vec3(1.0 + 0.9 * v * b, 1.0, 1.0 - 1.3 * v * b);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * vPbr.x, 0.3, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sn = normalize(vSmoothN); if (dot(sn, normal) < 0.0) sn = -sn; normal = normalize(mix(normal, sn, uSoft)); }`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= uEnvDiffuse;\n#endif')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ float cao = vMisc.x, skin = vMisc.w, ndl = dot(normal, uKeyDirV);
  vec3 vd = normalize(vViewPosition); float ndv = clamp(dot(normal, vd), 0.0, 1.0);
  float lit = smoothstep(-0.25, 0.55, ndl);
  vec3 alb = diffuseColor.rgb;
  // creases: deeper and cooler, never greyer
  vec3 aoT = mix(vec3(0.34, 0.3, 0.5), vec3(1.0), cao);
  reflectedLight.indirectDiffuse *= aoT; reflectedLight.directDiffuse *= mix(vec3(1.0), aoT, 0.6);
  reflectedLight.indirectSpecular *= cao * cao * uGloss; reflectedLight.directSpecular *= cao * uGloss * mix(1.0, 0.45, skin);
  // the lit side: warm and saturated
  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.1, 1.0, 0.84), uWarm);
  // the shadow side falls towards blue-violet
  float sh = (1.0 - lit) * uViolet;
  reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.86, 0.84, 1.08), sh);
  reflectedLight.indirectDiffuse += alb * vec3(0.055, 0.05, 0.11) * sh * aoT * (0.35 + 0.65 * length(uKeyCol));
  // light through thin flesh: an ear held against the light glows
  float back = clamp(-ndl * 0.6 + 0.5, 0.0, 1.0) * vMisc.y * skin;
  reflectedLight.directDiffuse += alb * vec3(1.0, 0.4, 0.24) * uKeyCol * back * 0.55;
  // faceted hair of the version-2 heads (fur 0.8, tools/sculpt/models/human.mjs): near-black hair would swallow its
  // planes, so the facets that face the key catch a warm brown light and a broad sheen - the locks of a moustache read
  float hairV2 = smoothstep(0.6, 0.72, vMisc.z) * (1.0 - smoothstep(0.88, 0.95, vMisc.z));
  if (hairV2 > 0.0) {
    float hl = clamp(ndl, 0.0, 1.0);
    reflectedLight.directDiffuse += (alb * 2.2 + vec3(0.016, 0.01, 0.006)) * uKeyCol * hl * hairV2;
    reflectedLight.directSpecular += vec3(0.05, 0.035, 0.024) * uKeyCol * pow(max(dot(normal, normalize(uKeyDirV + vd)), 0.0), 6.0) * hairV2 * cao;
    reflectedLight.indirectDiffuse += vec3(0.006, 0.005, 0.009) * hairV2;
  }
  // a soft warm rim
  float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl);
  reflectedLight.directDiffuse += (alb * 0.75 + 0.05) * uKeyCol * rim * uRim * cao;
  // Cool bounce on the unlit, grazing facets. Keep the face and apron whites intact.
  float edge = (1.0-ndv)*(1.0-ndv) * (1.0-smoothstep(-0.52,0.18,ndl));
  float dark = 1.0-smoothstep(0.12,0.53,dot(alb,vec3(0.21,0.72,0.07)));
  reflectedLight.indirectDiffuse += vec3(0.06,0.095,0.165) * edge * dark * cao * uRim;
  // Moonlight picks out the upper planes of the mouse. Warm bounce
  // from the windows keeps the ears legible against red roof tiles.
  if (uMoon > .001) {
    float up = smoothstep(-.45,.92,dot(normal,vec3(-.43,.78,.45)));
    float outline = pow(1.0 - ndv,2.3);
    vec3 sky = vec3(.15,.21,.34) * (up + 1.1*outline);
    vec3 bounce = vec3(.34,.19,.10) * (.18 + .8*skin);
    reflectedLight.indirectDiffuse += uMoon * (sky+bounce) * (.18+sqrt(max(alb,vec3(0.0)))) * aoT;
  }
}`);
  };
  m.customProgramCacheKey = () => 'facet1' + (o.side || 0);
  return m;
}
