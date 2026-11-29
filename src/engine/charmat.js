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
};
const _v = new THREE.Vector3();
export function updateCharUniforms(camera, lightDirWorld, lightColor, intensity, time) {
  _v.copy(lightDirWorld).transformDirection(camera.matrixWorldInverse);
  CHAR.keyDirV.value.copy(_v); CHAR.keyCol.value.copy(lightColor).multiplyScalar(intensity); CHAR.time.value = time;
}

/**
 * o: { physical, sheen, sheenColor, fur: { shell (0..1), len, density, comb (uniform {value: Vector3}) }, detail (strength), detailScale, side }
 */
export function makeCharMaterial(o = {}) {
  const base = { vertexColors: true, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide };
  const m = o.physical ? new THREE.MeshPhysicalMaterial({ ...base, sheen: o.sheen ?? 0, sheenRoughness: o.sheenRoughness ?? 0.5, sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff), clearcoat: o.clearcoat ?? 0, clearcoatRoughness: 0.15 }) : new THREE.MeshStandardMaterial(base);
  const fur = o.fur || null;
  if (fur) { m.alphaTest = 0.5; m.alphaToCoverage = true; }
  const uni = { uDetail: { value: o.detail ?? 0 }, uDetailScale: { value: o.detailScale ?? 30 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) } };
  if (fur) Object.assign(uni, { uShell: { value: fur.shell }, uFurLen: { value: fur.len }, uFurDensity: { value: fur.density }, uComb: fur.comb });
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, { uEnvDiffuse: SHADE.envDiffuse, uKeyDirV: CHAR.keyDirV, uKeyCol: CHAR.keyCol });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aPbr; attribute vec4 aMisc; varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
${fur ? 'uniform float uShell; uniform float uFurLen; uniform vec3 uComb;' : ''}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vMisc = aMisc; vRest = position;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
${fur ? 'float furH = uShell * uFurLen * aMisc.z; transformed += normalize(objectNormal) * furH + uComb * (uShell * furH);' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uEnvDiffuse; uniform vec3 uKeyDirV; uniform vec3 uKeyCol; uniform float uDetail; uniform float uDetailScale; uniform vec3 uTint;
varying vec3 vPbr; varying vec4 vMisc; varying vec3 vRest;
${fur ? 'uniform float uShell; uniform float uFurDensity;' : ''}
float chHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float chNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(chHash(i), chHash(i + vec3(1,0,0)), f.x), mix(chHash(i + vec3(0,1,0)), chHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(chHash(i + vec3(0,0,1)), chHash(i + vec3(1,0,1)), f.x), mix(chHash(i + vec3(0,1,1)), chHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= uTint;
${fur ? `
{ // one hair per cell of a 3D grid laid over the rest pose; every shell cuts the same hairs a little higher up
  vec3 q = vRest * uFurDensity; vec3 c = floor(q); vec3 f = fract(q) - 0.5;
  float rnd = chHash(c), len = (0.45 + 0.55 * rnd) * step(0.004, vMisc.z);
  f.xy += (vec2(chHash(c + 3.1), chHash(c + 7.7)) - 0.5) * 0.5;
  float taper = 1.0 - uShell / max(len, 0.001);
  float a = uShell <= 0.0 ? 1.0 : smoothstep(0.0, 0.25, taper) * (1.0 - smoothstep(0.16, 0.3, dot(f, f) / max(0.25, taper + 0.2)));
  diffuseColor.a = a;
  diffuseColor.rgb *= mix(1.0, mix(0.68, 1.18, uShell) * (0.88 + 0.24 * rnd), step(0.004, vMisc.z));
}` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vPbr.x;')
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
  ${fur ? 'cao = mix(1.0, cao, 0.55);' : ''}
  reflectedLight.indirectDiffuse *= cao; reflectedLight.indirectSpecular *= cao * cao; reflectedLight.directDiffuse *= mix(1.0, cao, 0.55); reflectedLight.directSpecular *= mix(1.0, cao, 0.7);
  float skin = vMisc.w, ndl = dot(normal, uKeyDirV);
  // light coming through thin flesh from behind
  float back = clamp(-ndl * 0.6 + 0.4, 0.0, 1.0) * vMisc.y * skin;
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.3, 0.2) * uKeyCol * back * 0.5;
  // soft, warm terminator
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0) - clamp(ndl, 0.0, 1.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.9, 0.22, 0.12) * uKeyCol * wrap * skin * 0.16;
  ${fur ? 'float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5); reflectedLight.directDiffuse += diffuseColor.rgb * (uKeyCol + vec3(0.25, 0.4, 0.6)) * rim * uShell * 0.55;' : ''}
}`);
  };
  m.customProgramCacheKey = () => 'char' + (o.physical ? 'p' : 's') + (fur ? 'f' : '') + (o.side || 0);
  return m;
}
