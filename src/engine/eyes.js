// Eyes. The eyeball is a plain sphere that never turns: the iris and pupil are painted by the shader wherever the
// character is looking. That keeps everything else fixed to the socket - the shadow under the upper lid, the pink
// corners, the wet highlight that makes a character look alive in every shot.
import * as THREE from 'three';
import { probeLit } from './lightfield.js';

let GEO = null;
export function eyeGeometry() { if (!GEO) GEO = new THREE.SphereGeometry(1, 32, 22); return GEO; }

/**
 * o: { iris (colour), iris2 (colour near the pupil), irisR (angular radius of the iris, radians), pupil (0..1 of the iris),
 *      sclera (colour), veins (0..1), balance (0..1: how far the white stays white in coloured light), catchSize (1 = a small window; 3 = a big storybook catch-light), catchGain }
 * returns a material with .userData.look (Vector3, unit, in the eyeball's own space) and .userData.lid (Vector3: normal of
 * the upper lid's edge plane) to be updated every frame. pair: for the two eyes of a person in one mesh (eyePair): .userData.looks / .lids, see aimEyes().
 */
export function makeEyeMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0, envMapIntensity: o.env ?? 1.25 });       // (storybook eyes: env about 0.3, so the painted catch-light reads instead of a mirror of the room)
  const look = new THREE.Vector3(0, 0, 1), lid = new THREE.Vector3(0, 0.9, -0.44), c = (v, d) => new THREE.Color(v ?? d);
  const uni = {
    uLook: { value: look }, uLid: { value: lid }, uIrisR: { value: o.irisR ?? 0.62 }, uPupil: { value: o.pupil ?? 0.4 },
    uCatch: { value: new THREE.Vector2(Math.cos(0.085 * (o.catchSize ?? 1)), 5 * (o.catchGain ?? 1)) },     // the catch-light: (how wide: a cosine, brightness)
    uIris: { value: c(o.iris, 0x6b4a1e) }, uIris2: { value: c(o.iris2 ?? o.iris, 0x9a6a22) }, uSclera: { value: c(o.sclera, 0xf1ece4) }, uVeins: { value: o.veins ?? 0.5 }, uBal: { value: o.balance ?? 0 },
  };
  m.userData.look = look; m.userData.lid = lid; m.userData.uniforms = uni;
  if (o.pair) { uni.uLooks = { value: [look, look.clone()] }; uni.uLids = { value: [lid, lid.clone()] }; m.userData.looks = uni.uLooks.value; m.userData.lids = uni.uLids.value; delete uni.uLook; delete uni.uLid; }
  m.onBeforeCompile = (sh) => {
    probeLit(sh, { film: '0.3', gloss: '0.7', fill: '1.6', paint: 'E = mix(E, vec3(1.0, 0.98, 1.0) * dot(E, vec3(0.3, 0.59, 0.11)), uBal); E += vec3(0.05);' });
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeN = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vEyeN; uniform vec2 uCatch; uniform vec3 uLook; uniform vec3 uLid; uniform float uIrisR; uniform float uPupil; uniform vec3 uIris; uniform vec3 uIris2; uniform vec3 uSclera; uniform float uVeins; uniform float uBal;
float eyHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float eyNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eyHash(i), eyHash(i + vec2(1,0)), f.x), mix(eyHash(i + vec2(0,1)), eyHash(i + vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float eyeGloss = 0.0;
{
  vec3 n = normalize(vEyeN);
  float ang = acos(clamp(dot(n, uLook), -1.0, 1.0)), t = ang / uIrisR, aa = fwidth(t) * 1.5 + 0.004;
  vec3 bx = normalize(cross(vec3(0.0, 1.0, 0.0), uLook)), by = cross(uLook, bx);
  float a = atan(dot(n, by), dot(n, bx));
  // white of the eye: warmer and veined towards the corners
  float edge = smoothstep(0.75, 1.55, acos(clamp(n.z, -1.0, 1.0)));
  float vein = smoothstep(0.62, 0.9, eyNoise(vec2(a * 5.0 + eyNoise(vec2(ang * 9.0, a * 3.0)) * 2.0, ang * 2.5))) * edge * uVeins;
  vec3 col = mix(uSclera, uSclera * vec3(1.0, 0.8, 0.76), edge * 0.6 + vein * 0.5);
  // iris: fibres running out from the pupil, a paler ring around it, a dark rim
  float fib = eyNoise(vec2(a * 9.0, t * 2.2)) * 0.6 + eyNoise(vec2(a * 23.0, t * 5.0)) * 0.4;
  vec3 ir = mix(uIris2, uIris, smoothstep(uPupil, 0.95, t)) * (0.62 + 0.75 * fib);
  ir = mix(ir, uIris2 * 1.25, (1.0 - smoothstep(0.0, 0.16, abs(t - uPupil - 0.1))) * 0.35);
  ir *= 1.0 - 0.86 * smoothstep(0.66, 1.0, t);                       // limbal ring: the dark, soft-edged rim of the iris
  // light pooling on the side of the iris away from the key light (what a real cornea does)
  ir *= 0.8 + 0.55 * smoothstep(-0.6, 0.9, -sin(a) * 0.8 + cos(a) * 0.3);
  col = mix(ir, col * (1.0 - 0.22 * (1.0 - smoothstep(1.0, 1.22, t))), smoothstep(1.0 - aa - 0.03, 1.0 + aa + 0.03, t));       // (the rim bleeds a little into the white)
  col = mix(vec3(0.012, 0.008, 0.006), col, smoothstep(uPupil - aa, uPupil + aa, t));
  // the lid's shadow
  float s = dot(n, uLid);
  col *= 1.0 - 0.7 * smoothstep(-0.5, 0.02, s);                       // lid and lashes shade the top of the eye
  col = mix(col, col * vec3(1.0, 0.72, 0.68), 0.5 * smoothstep(-0.25, -0.62, n.y) * (1.0 - smoothstep(0.8, 1.0, t) * 0.0));     // pink wet rim along the lower lid
  col *= 1.0 - 0.3 * smoothstep(0.55, 1.25, acos(clamp(n.z, -1.0, 1.0)));
  diffuseColor.rgb = col;
  eyeGloss = 1.0 - smoothstep(0.95, 1.25, t);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.3, 0.1, eyeGloss);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ // the catch-light: a small bright window reflected high on the eye, wherever the camera is
  vec3 vn = normalize(vNormal), vd = normalize(vViewPosition), rf = reflect(-vd, vn);
  float cd = dot(rf, normalize(vec3(-0.42, 0.52, 0.74))), c1 = smoothstep(uCatch.x - 0.012, uCatch.x + 0.006, cd), c2 = pow(max(dot(rf, normalize(vec3(0.35, -0.2, 0.9))), 0.0), 260.0);
  float open = 1.0 - smoothstep(-0.25, 0.0, dot(normalize(vEyeN), uLid));
  totalEmissiveRadiance += (vec3(1.0, 0.97, 0.9) * min(c1 * uCatch.y, 8.0) + vec3(0.8, 0.9, 1.0) * c2 * 0.35) * open;
}`);
    if (o.pair) {
      sh.vertexShader = sh.vertexShader.replace('varying vec3 vEyeN;', 'varying vec3 vEyeN; attribute vec4 aEye; varying float vSide;').replace('vEyeN = position;', 'vEyeN = aEye.xyz; vSide = aEye.w;');
      sh.fragmentShader = sh.fragmentShader.replace('uniform vec3 uLook; uniform vec3 uLid;', 'varying float vSide; uniform vec3 uLooks[2]; uniform vec3 uLids[2];\n#define uLook mix(uLooks[0], uLooks[1], step(0.5, vSide))\n#define uLid mix(uLids[0], uLids[1], step(0.5, vSide))\n');
    }
  };
  m.customProgramCacheKey = () => (o.pair ? 'eyes2' : 'eye');
  return m;
}

const _e = new THREE.Euler(), _v = new THREE.Vector3();
/** point an eye: yaw / pitch in radians in the eyeball's own space; lidAngle = where the upper lid's edge sits (radians above straight ahead) */
export function aimEye(mat, yaw, pitch, lidAngle) {
  const cp = Math.cos(pitch);
  mat.userData.look.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
  mat.userData.lid.set(0, Math.cos(lidAngle), -Math.sin(lidAngle));
}

/** the two eyes of a person as one mesh in the head's space: caps that face forward. eyes: [{ pos, r, yaw }] (left, right) */
export function eyePair(eyes, seg = 18, rings = 6) {
  const P = [], N = [], E = [], I = []; const n = new THREE.Vector3(), q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  eyes.forEach((e, k) => {
    const b = P.length / 3; for (let i = 0; i <= rings; i++) { const th = 1.7 * (i / rings) ** 0.85; for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; n.set(Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)); E.push(n.x, n.y, n.z, k); q.copy(n).applyAxisAngle(up, e.yaw || 0); N.push(q.x, q.y, q.z); P.push(e.pos[0] + q.x * e.r, e.pos[1] + q.y * e.r, e.pos[2] + q.z * e.r); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = b + i * (seg + 1) + j, c = a + seg + 1; if (i) I.push(a, c, a + 1); I.push(c, c + 1, a + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aEye', new THREE.Float32BufferAttribute(E, 4)); g.setIndex(I); return g;
}
/** aimEye() for one eye (0 left, 1 right) of a pair */
export function aimEyes(mat, i, yaw, pitch, lidAngle) { const cp = Math.cos(pitch); mat.userData.looks[i].set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp); mat.userData.lids[i].set(0, Math.cos(lidAngle), -Math.sin(lidAngle)); }
