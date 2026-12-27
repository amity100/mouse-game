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
import { PICTURE } from '../../engine/gfx.js';

/** how he is painted (art/targets/p1, p2: a dark coat of warm brown-grey planes, lavender where they look up at the sky, a crisp line of gold round all of him) */
export const RAT = {
  uCoat: { value: new THREE.Vector4(1.1, 1.7, 0.62, -0.08) },       // the coat: [how much one plane differs from the next, contrast of its light, the light at which that turns, how far a plane leans towards the smooth form]
  uCoatS: { value: new THREE.Color(1.5, 0.74, 0.78) }, uCoatT: { value: new THREE.Color(1.02, 0.79, 1.2) }, uCoatL: { value: new THREE.Vector4(1.08, 0.82, 1.04, 0.78) },      // the colour of its shade, of the planes that look up, and of the ones in the light (how far the lamp's own colour is taken back)
  uGold: { value: new THREE.Vector4(1.0, 0.56, 0.24, 3.4) },       // the line of light round him: colour, strength
  uHair: { value: new THREE.Vector4(0.16, 0.22, 1.05, 0.6) },        // his tufts: how pale their tips burn against the light, whatever colour the coat has; how far from the outline they still show; the gold's strength on them; how far down from the tip it reaches
  uCoatK: { value: new THREE.Vector4(0.52, 0.15, 0.052, 0.045) },   // how light the whole coat is; and a breath of warm light where none falls: his darks are red-brown, never navy
  uEdge: { value: new THREE.Vector3(0.84, 0.98, 0.6) },            // the bright line along his outline: where it begins and is full (0 = a plane that looks at us, 1 = one we see from the side); how much of the lamps' own rim his coat takes
  uFur: { value: new THREE.Vector3(1.6, 0.55, 0.8) },              // where he is soft fur (breast, belly, throat, cheeks, arms): how much stronger the hairs are painted, how dark the flecks on neck and shoulder, how far the planes melt into the smooth form
  uCoatM: { value: new THREE.Vector4(0.28, 0.2, 0.56, 0.2) },       // however strong the lamp, he stays a dark rat: light above x is bent over, up to x + y at the most; and on what is pale in him (belly, muzzle: a colour lighter than w) only z of it
  uCloak: { value: new THREE.Vector4(0.25, 1.05, 1.45, 0.07) },     // the scarf: a deeper crimson than its paint; how much light comes through it
  uLock: { value: new THREE.Vector4(95, 17, 0.45, 0) },      // (the soft fur's locks: how many across, how many along, how strong)
  uWhisk: { value: new THREE.Vector2(0.52, 0) },          // (his whiskers: at least this many pixels from the middle to the edge)
  uStandK: { value: 1 },          // (1: sitting up he has his sitting shape; 0: the plain bones)
  uSkinR: { value: new THREE.Vector4(0.62, 1.7, 1.2, 0.95) },      // tail, feet, ears: [gain, contrast of the light, how much one plane differs from the next, how far the lamp's orange is taken back]
};
if (typeof window !== 'undefined') window.__RAT = RAT;          // (for trials: tools/lab)
/** the dials that body, scarf and ghost of one rat share */
export function ratUniforms() {
  return { uStand: { value: 0 }, uTint: { value: new THREE.Color(0xffffff) }, uPop: { value: 1.12 }, uRimK: { value: 1.25 }, uWetK: { value: 0 }, uMess: { value: new THREE.Vector4(0.62, 0.07, 0.03, 0) }, uFlour: { value: new THREE.Vector4(0.44, 0.39, 0.35, 0) }, uGlow: { value: 1 }, uKeep: { value: new THREE.Vector2(0.3, 0.72) }, uShade: { value: new THREE.Color(0.95, 0.97, 1.12) }, ...RAT };
}
/** a plain material (his shadow, his ghost) that knows his sitting shape too */
export function sits(m, uni) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uStand = uni.uStand; sh.uniforms.uStandK = RAT.uStandK; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aStand; uniform float uStand; uniform float uStandK;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += aStand * (0.3 * uStand * uStandK);'); };
  m.customProgramCacheKey = () => 'ratsits' + m.type; return m;
}
export function makeRatMaterial(uni, { side = THREE.FrontSide, gloss = 0.4, cloth = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: !cloth, side });
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uTall: PICTURE, uVary: FACET_LOOK.vary, uSoft: FACET_LOOK.soft, uWarm: FACET_LOOK.warm, uRim: FACET_LOOK.rim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; attribute float aFacet; centroid varying vec3 vPbr; centroid varying vec4 vMisc; centroid varying vec3 vSmoothN; varying vec4 vRest;${cloth ? '' : ' varying vec2 vSu; attribute vec3 aStand; attribute vec3 aStandN; uniform float uStand; uniform float uStandK; uniform float uTall; uniform vec2 uWhisk;'} uniform vec4 uMess; uniform vec4 uFlour;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${cloth ? '' : '\n  objectNormal = normalize(objectNormal + aStandN * (2.0 * uStand * uStandK) + 1e-5);'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${cloth ? '' : '  transformed += aStand * (0.3 * uStand * uStandK);          // sitting up he is a pear between two haunches (tools/rat/stand.mjs)\n  if (aMisc.z > 0.99 && aMisc.y > 0.99) { float px = -2.0 * (modelViewMatrix * vec4(position, 1.0)).z / (projectionMatrix[1][1] * uTall * length(modelViewMatrix[0].xyz)); transformed += normal * max(0.0, px * uWhisk.x - 0.0015); }          // (a whisker is never drawn thinner than the picture can show: no dotted lines)\n'}{ ${cloth ? 'float n = (aFacet - 0.5) * 4.4, up = 0.45;' : 'vec3 q = position; float n = sin(q.x * 23.0 + 1.3) * sin(q.y * 19.0 + q.z * 7.0) + sin(q.z * 17.0 - q.x * 11.0 + 2.1) * 0.8 + (aFacet - 0.5) * 1.7, up = normal.y;'}          // (cloth: its points move, so the pattern hangs on its facets)
  vPbr = vec3(aPbr.x, uMess.w > 0.001 ? smoothstep(1.9 - uMess.w * 2.9, 2.1 - uMess.w * 2.9, n) * (1.0 - aPbr.y) : 0.0, aFacet); vMisc = aMisc;
  // (it falls from above: what faces up is white first; the floor side last)
  vRest.xyz = position;${cloth ? '' : `          // which way the coat lies, as two lengths: across the hairs and along them. Round the trunk and back to the tail; round the arm and down it (part 1); round the head and back from the nose (part 2)
  { float part = aMisc.z < 0.82 ? floor(aMisc.y * 255.0 + 0.5) : 0.0; vec3 w = position;
    if (part > 0.5 && part < 1.5) vSu = vec2(abs(atan(abs(w.x) - 0.125, w.z - 0.17)) * 0.055, -w.y);
    else if (part > 1.5 && part < 2.5) { w -= vec3(0.0, 0.5, 0.42); vSu = vec2(abs(atan(w.x, w.y)) * 0.13, -w.z - 0.3 * w.y); }
    else { float g = abs(atan(w.x, w.y - 0.42)); vSu = vec2(g * 0.26 + 0.32 * w.z * sin(g), -w.z); } }`}
  vRest.w = uFlour.w > 0.001 ? smoothstep(-0.16, 0.16, uFlour.w * 2.5 - 1.25 + up * 0.62 + n * 0.17 - (1.0 - aMisc.x) * 0.4) * min(1.0, uFlour.w * 5.0) * (1.0 - clamp(aPbr.y * (0.6 + 0.8 * aFacet) * mix(1.0, 0.8, uFlour.w), 0.0, 1.0)) : 0.0; }`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvSmoothN = transformedNormal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uTint; uniform float uVary; uniform float uSoft; uniform float uWarm; uniform float uRim; uniform float uRimK; uniform float uPop; uniform float uWetK; uniform vec4 uMess; uniform float uGlow; uniform vec2 uKeep; uniform vec3 uShade; uniform vec4 uCoat; uniform vec3 uCoatS; uniform vec3 uCoatT; uniform vec4 uCoatL; uniform vec4 uCoatK; uniform vec4 uCoatM; uniform vec3 uFur; uniform vec3 uEdge; uniform vec4 uGold; uniform vec4 uHair; uniform vec4 uCloak; uniform vec4 uSkinR; uniform vec4 uLock;
centroid varying vec3 vPbr; centroid varying vec4 vMisc; centroid varying vec3 vSmoothN; varying vec4 vRest;${cloth ? '' : ' varying vec2 vSu;'} uniform vec4 uFlour; float vFlour;
float ratHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ratNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ratHash(i), ratHash(i + vec2(1.0, 0.0)), f.x), mix(ratHash(i + vec2(0.0, 1.0)), ratHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// short soft fur seen from near: little pointed locks lying over one another like tiles, each lighter towards its tip (p.x across the hairs, p.y along them; one lock = 1 x 1)
float ratLock(vec2 p) { float c = floor(p.x), y = p.y + ratHash(vec2(c, 5.3)), r = floor(y), f = y - r, h = ratHash(vec2(c + 0.5, r)), d = abs(p.x - c - 0.5) * 2.0, w = 1.0 - 0.9 * f * f; return mix(-0.3, (f - 0.45) * 0.8 + (h - 0.5) * 0.55, 1.0 - smoothstep(w - 0.4, w + 0.02, d)); }`)
      .replace('#include <color_fragment>', `${cloth ? '' : `
// (fur is an edge: a tuft shows where the coat turns away from the eye - over the outline, against the light. One that points at the lens would be a scratch on a clean plane)
if (vMisc.z > 0.88 && vMisc.y < 0.985) { float fc = abs(dot(normalize(vSmoothN), normalize(vViewPosition))); if (fc > uHair.y) discard; }`}
#include <color_fragment>
 vFlour = vRest.w;
{ float a = vPbr.z - 0.5, b = fract(vPbr.z * 7.31 + 0.17) - 0.5, v = uVary;          // one brush stroke per facet
  float hs = 0.0, fz = ${cloth ? '0.0' : 'clamp((vMisc.z - 0.46) * 3.125, 0.0, 1.0) * (1.0 - step(0.8, vMisc.z)) * (1.0 - vMisc.w)'};          // (fz: soft fur, not planes)
  ${cloth ? '' : `{ vec2 su = vec2(vSu.x * 120.0, vSu.y * 11.0 + vPbr.z * 19.0 * (1.0 - smoothstep(0.1, 0.6, fz)));
    float px = length(vec2(dFdx(su.x), dFdy(su.x))), near = (1.0 - smoothstep(0.3, 0.85, px)) * smoothstep(0.2, 0.45, vMisc.z) * (1.0 - 0.5 * smoothstep(0.8, 0.95, vMisc.z));          // (along the coat; only where a stroke is wider than a pixel)
    if (near > 0.01) { su.x += mix(1.4 * ratNoise(su.yy * 0.9), 0.9 * ratNoise(su.yy * 0.35), fz); hs = 0.62 * ratNoise(su) + 0.38 * ratNoise(su * vec2(2.3, 1.6) + 7.0) - 0.5; if (fz > 0.05 && px < 0.42) { vec2 lp = vec2(vSu.x * uLock.x + 3.0 * ratNoise(vSu * vec2(13.0, 8.0)), vSu.y * uLock.y + 0.7 * ratNoise(vSu * vec2(9.0, 5.0) + 4.0)); hs = mix(hs, uLock.z * (max(ratLock(lp), ratLock(lp * vec2(0.83, 0.91) + vec2(11.3, 0.47)) - 0.1) + 0.6 * (ratNoise(vSu * vec2(16.0, 7.0) + 9.0) - 0.5)), fz * (1.0 - smoothstep(0.26, 0.42, px))); } hs *= near * (1.0 + uFur.x * fz);          // (as near as in the opening one sees single hairs)
      // (dark flecks where the coat parts, on neck and shoulder)
      float fk = smoothstep(0.64, 0.72, ratNoise(su * vec2(0.17, 0.42) + 31.0)) * smoothstep(-0.12, 0.02, vRest.z) * (1.0 - smoothstep(0.34, 0.46, vRest.z)) * smoothstep(0.32, 0.42, vRest.y); diffuseColor.rgb *= 1.0 - uFur.y * fk * near; } }`}
  diffuseColor.rgb *= uTint * (1.0 + 2.0 * v * a) * vec3(1.0 + 0.9 * v * b, 1.0, 1.0 - 1.3 * v * b);
  diffuseColor.rgb *= 1.0 + 0.55 * hs;${cloth ? ' diffuseColor.rgb *= uCloak.rgb;' : ''}
  diffuseColor.rgb = mix(diffuseColor.rgb, uMess.rgb * (0.8 + 0.5 * vPbr.z), vPbr.y * 0.92); vFlour = clamp(vFlour + hs * 1.6 * vFlour * (1.0 - vFlour) * 2.0 - 0.35 * max(0.0, -hs) * vFlour, 0.0, 1.0);          // (flour lies on the hairs, not between them)
  diffuseColor.rgb = mix(diffuseColor.rgb, uFlour.rgb * ${cloth ? 'vec3(1.0, 0.44, 0.52) * ' : ''}(0.86 + 0.2 * vPbr.z + 0.12 * hs), vFlour * ${cloth ? '0.42' : '0.93'});          // (on the scarf only dusted: it stays a scarf)
  diffuseColor.rgb *= 1.0 - uWetK * (0.2 + 0.28 * smoothstep(0.1, 0.4, vMisc.z)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(mix(mix(vPbr.x, 0.34, uWetK * 0.85), 0.3, vPbr.y), 1.0, vFlour), 0.25, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${cloth ? '' : `{ vec3 sn = normalize(vSmoothN + 1e-5); float fur = smoothstep(0.8, 0.95, vMisc.z); if (dot(sn, normal) < 0.0 && fur < 0.5) sn = -sn; normal = normalize(mix(normal, sn, max(mix(mix(uCoat.w, uFur.z, clamp((vMisc.z - 0.46) * 3.125, 0.0, 1.0)), 0.34, vMisc.w), fur * 0.86))); }          // (a blade of fur is lit like the coat it grows from: only its edge shows)`}`);
    probeLit(sh, { ao: 'vMisc.x', belly: '(0.7 - 0.4 * vMisc.w)', rim: 'mix(1.0, 0.2 + 0.8 * smoothstep(0.1, 0.8, wn.y), vMisc.w)', gloss: `${gloss.toFixed(2)} * mix(1.0, 0.5, vMisc.w) * (1.0 + 1.6 * uWetK + vPbr.y) * (1.0 - 0.9 * vFlour)`,
      paint: `{ float le = max(dot(E, vec3(0.3, 0.59, 0.11)), 1e-4);
  ${cloth ? 'float lc = le * clamp(pow(le / 0.6, 0.45), 0.5, 1.2); lc = lc > 0.5 ? 0.5 + 0.3 * (1.0 - exp(-(lc - 0.5) / 0.3)) : lc; E = lc * mix(uShade, mix(E / le, vec3(1.02, 0.86, 1.06), 0.6), mix(uKeep.x, uKeep.y, lit)) * exp2(1.5 * (vPbr.z - 0.5));' : `
  float dry = (1.0 - vPbr.y) * (1.0 - vFlour), skn = vMisc.w, up = smoothstep(0.15, 0.95, wn.y), q = le / uCoat.z, pl = smoothstep(uCoatM.w, uCoatM.w + 0.3, dot(alb, vec3(0.3, 0.59, 0.11)));
  // the coat: planes of very different light side by side; its shade a warm brown, lavender where a plane looks up, and never olive under a yellow lamp
  vec3 hue = mix(mix(mix(uCoatS, vec3(1.16, 0.88, 0.88), 0.75 * pl), uCoatT, up), mix(E / le, uCoatL.rgb, uCoatL.w), mix(uKeep.x, 1.0, lit)); float lc = le * clamp(pow(q, uCoat.y - 1.0), 0.55, 1.5) * exp2(uCoat.x * (vPbr.z - 0.5));
  { float cm = mix(1.0, uCoatM.z, pl), c0 = uCoatM.x * cm, c1 = uCoatM.y * cm; lc = lc > c0 ? c0 + c1 * (1.0 - exp(-(lc - c0) / c1)) : lc; }
  // bare skin: pink, not pumpkin; dark plum on the side away from the lamps
  vec3 hs2 = mix(vec3(1.05, 0.72, 0.98), mix(E / le, vec3(1.06, 0.88, 0.96), uSkinR.w), smoothstep(0.1, 0.8, lit)); float ls = le * uSkinR.x * clamp(pow(q, uSkinR.y - 1.0), 0.5, 1.35) * exp2(uSkinR.z * (vPbr.z - 0.5));
  vec3 E0 = le * mix(uShade, E / le, mix(uKeep.x, uKeep.y, lit)); E = mix(E0, mix(lc * hue * uCoatK.x + uCoatK.yzw, ls * hs2, skn), dry);`}
  E *= 1.0 + vFlour * (1.0 - lit) * 0.2; E *= uPop * mix(vec3(1.0), vec3(1.07, 1.0, 0.9), lit * uWarm); }`,
      after: `{ float skin = vMisc.w, thin = vMisc.y * (1.0 - vPbr.y) * (1.0 - 0.8 * vFlour), hair = smoothstep(0.8, 0.95, vMisc.z), tipk = hair * ${cloth ? '1.0' : 'smoothstep(0.0, uHair.w, vMisc.y) * uHair.z * (0.12 + 1.5 * vPbr.z * vPbr.z)'};          // (no two hairs burn alike: an even border would be a zip)
  // light through thin things: what the far side receives comes out here
  if (thin > 0.01) {
    vec3 Eb = lfE(-wn) + keyC * clamp(-ndl, 0.0, 1.0) * 0.45; Eb = mix(Eb, vec3(dot(Eb, vec3(0.3, 0.59, 0.11))) * vec3(1.06, 0.98, 0.94), 0.45); float want = smoothstep(0.0, 1.0, dot(Eb, vec3(0.3, 0.59, 0.11)) / max(dot(E, vec3(0.3, 0.59, 0.11)), 1e-4) * 0.6);
    vec3 thr = mix(alb * ${cloth ? 'vec3(1.0, 0.6, 0.7)' : 'vec3(1.0, 0.94, 0.82)'} * mix(0.7, 1.0, hair), vec3(1.0, 0.31, 0.2) * (0.35 + 0.65 * alb), skin);
    reflectedLight.directDiffuse += thr * Eb * thin * mix(0.5, 1.0, want) * mix(0.4, 0.95, skin) * uGlow${cloth ? ' * uCloak.w' : ''}; }
  // flour is dust: it takes light at the edges, like velvet
  reflectedLight.directDiffuse += alb * E * vFlour * pow(1.0 - ndv, 2.0) * 0.35;
  // a warm rim on the side of the light; fur takes more of it than skin
  float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.6, 0.35, ndl) * ${cloth ? '1.0' : 'mix(uEdge.z, 1.0, max(hair, skin))'}; reflectedLight.directDiffuse += (alb * 0.75 + ${cloth ? '0.008' : '0.05'}) * keyC * rim * uRim * uRimK * ao * 0.7 * (0.35 + 0.65 * sh) * mix(1.0, 1.2, hair);
  // the line of gold round him, from the lamps he runs towards: narrow and crisp on the planes that turn away, all of a tuft that stands out over the edge
  // (on soft fur, which has no planes to break it, a hair's breadth: else it is a hem)
  { float nds = max(abs(dot(normalize(vSmoothN + 1e-5), vd)), (ndv - 0.1) * (1.0 - hair)), fw = ${cloth ? '0.0' : 'clamp((vMisc.z - 0.46) * 3.125, 0.0, 1.0) * (1.0 - hair) * (1.0 - skin)'}, gl0 = smoothstep(mix(uEdge.x, 0.86, fw), mix(uEdge.y, 1.0, fw), 1.0 - nds) * (1.0 - step(0.43, vMisc.z) * step(vMisc.z, 0.45)) * smoothstep(-0.5, 0.4, wn.y + 0.35 * dot(wn, uFilmR)), g = max(gl0, tipk * 0.6) * uGold.w * (0.25 + 1.2 * min(L0, 1.0)) * mix(0.4, 1.0, ao) * (1.0 - 0.7 * vFlour) * ${cloth ? '0.4' : 'mix(1.0, 0.25 + 0.75 * smoothstep(0.1, 0.8, wn.y), skin)'}; reflectedLight.directDiffuse += ${cloth ? '(alb * 0.75 + 0.008)' : 'mix(alb * 0.75 + 0.05, vec3(uHair.x), min(tipk, 1.0))'} * uGold.rgb * g; }
}` });
  };
  m.customProgramCacheKey = () => 'rat23' + side + gloss + cloth;
  return m;
}
