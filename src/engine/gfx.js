// Renderer + cinematic post pipeline:
//   scene (HDR, MSAA) -> bloom pyramid -> grade / filmic tone map / vignette / grain / iris -> screen
import * as THREE from 'three';
import { lut } from './grade.js';
import { flat, shades, unseen } from './flat.js';

/** how many pixels high the picture is that is drawn now (it follows the device's speed) */
export const PICTURE = { value: 1200 };

// With MSAA a pixel on an outline is shaded at its middle, which may lie outside the triangle: colour and light are then carried on far beyond its corners, and a facet seen
// edge-on flashes (dotted bright lines round sleeves and pots). 'centroid' keeps them inside. The same is written into every shader of the game's own that carries light or colour.
for (const k of ['color_pars_vertex', 'color_pars_fragment']) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(/varying (vec[34]) vColor/g, 'centroid varying $1 vColor');
// A flat facet's normal is measured in the picture (three's flatShading). On an outline the plane is seen edge-on and one of the four pixels measured can lie beyond its horizon: the
// normal then comes out pointing the other way, and the underside of a sleeve is lit like its top. The place inside the triangle ('centroid') tells which way it must face.
{ const C = THREE.ShaderChunk, D = '\n#ifdef FLAT_SHADED\n centroid varying vec3 vFacing;\n#endif\n';
  C.normal_pars_vertex += D; C.normal_pars_fragment += D; C.project_vertex += '\n#ifdef FLAT_SHADED\n vFacing = -mvPosition.xyz;\n#endif\n';
  C.normal_fragment_begin = C.normal_fragment_begin.replace('vec3 normal = normalize( cross( fdx, fdy ) );', 'vec3 normal = cross( fdx, fdy ); { float nl = length( normal ); normal = nl > 1e-20 ? normal / nl : normalize( vFacing ); if ( dot( normal, vFacing ) < 0.0 ) normal = -normal; }'); }

// THE AIR (art/targets p3, p4, p5): far things sink into a cool haze, and looking towards the light the haze itself glows. three's one fog colour, plus a warm part round one direction.
// The two arrays are shared by every material (three clones vectors, but hands arrays of floats on as they are): src/world/ambient.js sets them from the mood of the place.
export const HAZE = { dir: new Float32Array([0, 0, 1, 4]), col: new Float32Array([0, 0, 0, 0]) };
{ const C = THREE.ShaderChunk, sw = (k, a, b) => { if (!C[k].includes(a)) throw new Error('haze: ' + k); C[k] = C[k].replace(a, b); };
  sw('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogP;'); sw('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogP = mvPosition.xyz;');
  sw('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogP; uniform vec4 hazeDir, hazeCol;');
  sw('fog_fragment', 'fogColor, fogFactor );', 'fogColor + hazeCol.rgb * pow( max( dot( normalize( vFogP ), ( viewMatrix * vec4( hazeDir.xyz, 0.0 ) ).xyz ), 0.0 ), hazeDir.w ), fogFactor );');
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u?.fogColor) { u.hazeDir = { value: HAZE.dir }; u.hazeCol = { value: HAZE.col }; } }
  if (typeof window !== 'undefined') window.__HAZE = HAZE; }

const VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG_PREFILTER = /* glsl */`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel, uS, uPx; uniform float threshold; uniform float knee;
in vec2 vUv; out vec4 o;
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
void main(){
  vec2 hi = uS - uPx * 0.5;
  vec3 c = safe(texture(tSrc, min((vUv + texel * vec2(-1.0,-1.0)) * uS, hi)).rgb) + safe(texture(tSrc, min((vUv + texel * vec2(1.0,-1.0)) * uS, hi)).rgb)
         + safe(texture(tSrc, min((vUv + texel * vec2(-1.0, 1.0)) * uS, hi)).rgb) + safe(texture(tSrc, min((vUv + texel * vec2(1.0, 1.0)) * uS, hi)).rgb);
  c = min(c * 0.25, vec3(14.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float k = max(soft, br - threshold) / max(br, 1e-4);
  o = vec4(c * k, 1.0);
}`;

// RELIEF: how bright it is round about each place, as the eye sees it (0..1): a tiny picture, made in two steps. The last pass sets every thing off against it (light side lighter, shade side deeper),
// as the painted pictures do (art/targets: a quarter more contrast within a thing than a camera gives)
const EYE = 'float eye(vec3 c){ float l = dot(min(max(c, vec3(0.0)), vec3(48.0)), vec3(0.3, 0.55, 0.15)); return sqrt(l / (1.0 + l)); }';
const FRAG_ROUND = /* glsl */`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel, uS, uPx; uniform float exposure;
in vec2 vUv; out vec4 o;
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
${EYE}
void main(){
  vec2 hi = uS - uPx * 0.5; float a = 0.0;
  for (int i = 0; i < 16; i++) { vec2 k = (vec2(float(i & 3), float(i >> 2)) - 1.5) * 0.25; vec3 c = texture(tSrc, min((vUv + texel * k) * uS, hi)).rgb; a += okv(c) ? min(eye(c * exposure), 0.8) : 0.3; }
  o = vec4(vec3(a / 16.0), 1.0);
}`;
const FRAG_SOFT = /* glsl */`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel;
in vec2 vUv; out vec4 o;
void main(){
  float a = 0.0, w = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 k = vec2(float(x), float(y)) * 1.5; float q = exp(-dot(k, k) * 0.13); a += texture(tSrc, vUv + texel * k).r * q; w += q; }
  o = vec4(vec3(a / w), 1.0);
}`;

const FRAG_DOWN = /* glsl */`
precision highp float;
uniform sampler2D tSrc; uniform vec2 texel;
in vec2 vUv; out vec4 o;
void main(){
  vec3 c = texture(tSrc, vUv).rgb * 4.0;
  c += texture(tSrc, vUv + texel * vec2(-1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2( 1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb;
  c += texture(tSrc, vUv + texel * vec2( 1.0, 1.0)).rgb;
  o = vec4(c * 0.125, 1.0);
}`;

const FRAG_UP = /* glsl */`
precision highp float;
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 texel; uniform float spread;
in vec2 vUv; out vec4 o;
void main(){
  vec2 h = texel * spread;
  vec3 c = texture(tSrc, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture(tSrc, vUv + vec2(h.x * 2.0, 0.0)).rgb
         + texture(tSrc, vUv + vec2(0.0, -h.y * 2.0)).rgb + texture(tSrc, vUv + vec2(0.0, h.y * 2.0)).rgb;
  c += (texture(tSrc, vUv + vec2(-h.x, h.y)).rgb + texture(tSrc, vUv + vec2(h.x, h.y)).rgb
      + texture(tSrc, vUv + vec2(-h.x, -h.y)).rgb + texture(tSrc, vUv + vec2(h.x, -h.y)).rgb) * 2.0;
  o = vec4(c / 12.0 + texture(tAdd, vUv).rgb, 1.0);
}`;

const FRAG_FINAL = /* glsl */`
precision highp float;
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tDof; uniform float dof;
uniform vec2 res; uniform float time;
uniform float bloom, exposure, vig, grain, sat, contrast, ca, focus, flash, speed, veil;
uniform vec2 edge;   // a close shave: a quick light at the left / right edge of the frame
uniform float hueK; uniform vec3 shadowTint, highTint, flashColor, lift;
uniform highp sampler3D tLut; uniform float lutK, halo; uniform sampler2D tRound; uniform float relief;
${EYE}
uniform vec3 iris; // center.xy (uv), radius (in screen heights); radius > 2 = off
uniform vec2 uS, uPx; uniform float aa;      // uS: how much of tScene holds the picture (the resolution follows the device's speed); uPx: one pixel of it; aa: it is drawn smaller than the screen
in vec2 vUv; out vec4 o;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// (phones: tScene is the smoothed picture, its brightness squeezed the way the eye sees it: FRAG_SMOOTH)
uniform float enc; uniform ivec2 uN;
vec3 opn(vec3 p){ p *= p; return p / (exposure * max(1.0 - max(p.r, max(p.g, p.b)), 0.015)); }
vec3 raw(vec2 p){ return texture(tScene, clamp(p * uS, uPx * 0.5, uS - uPx * 0.5)).rgb; }
vec3 S(vec2 p){ vec3 c = raw(p); return enc > 0.5 ? opn(c) : c; }
// ENLARGED along its edges: what a phone draws smaller than its screen is given its crisp outlines back (after the EASU pass of AMD's FidelityFX Super Resolution 1, MIT licence, (c) 2021 Advanced Micro Devices, Inc.):
// the twelve points round this one tell which way an edge runs, and a long narrow kernel is laid along it
vec3 tx(ivec2 p){ return texelFetch(tScene, clamp(p, ivec2(0), uN - 1), 0).rgb; }
float lu(vec3 c){ return c.g + 0.5 * (c.r + c.b); }
void way(inout vec2 dir, inout float len, float w, float up, float le, float ce, float ri, float dn) {
  float x = ri - le, y = dn - up, mx = max(abs(ri - ce), abs(ce - le)), my = max(abs(dn - ce), abs(ce - up)); dir += vec2(x, y) * w;
  mx = mx > 1e-5 ? min(abs(x) / mx, 1.0) : 0.0; my = my > 1e-5 ? min(abs(y) / my, 1.0) : 0.0; len += (mx * mx + my * my) * w; }
void tap(inout vec3 sum, inout float all, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c) {
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len; float d = min(dot(v, v), clp), b = 0.4 * d - 1.0, a = lob * d - 1.0; b *= b; a *= a; b = 1.5625 * b - 0.5625; float w = b * a; sum += c * w; all += w; }
vec3 enlarge(vec2 uv) {
  vec2 q = uv * vec2(uN) - 0.5, i = floor(q), f = q - i; ivec2 p = ivec2(i);
  vec3 b = tx(p + ivec2(0, -1)), c = tx(p + ivec2(1, -1)), e = tx(p + ivec2(-1, 0)), m = tx(p), g = tx(p + ivec2(1, 0)), h = tx(p + ivec2(2, 0)), j = tx(p + ivec2(-1, 1)), k = tx(p + ivec2(0, 1)), l = tx(p + ivec2(1, 1)), n = tx(p + ivec2(2, 1)), r = tx(p + ivec2(0, 2)), s = tx(p + ivec2(1, 2));
  float B = lu(b), C = lu(c), E = lu(e), M = lu(m), G = lu(g), H = lu(h), J = lu(j), K = lu(k), L = lu(l), N = lu(n), R = lu(r), Q = lu(s); vec2 dir = vec2(0.0); float len = 0.0;
  way(dir, len, (1.0 - f.x) * (1.0 - f.y), B, E, M, G, K); way(dir, len, f.x * (1.0 - f.y), C, M, G, H, L); way(dir, len, (1.0 - f.x) * f.y, M, J, K, L, R); way(dir, len, f.x * f.y, G, K, L, N, Q);
  float dd = dot(dir, dir); dir = dd < 3e-5 ? vec2(1.0, 0.0) : dir * inversesqrt(dd); len *= 0.5; len *= len;
  float st = 1.0 / max(abs(dir.x), abs(dir.y)); vec2 l2 = vec2(1.0 + (st - 1.0) * len, 1.0 - 0.5 * len); float lob = 0.5 - 0.29 * len, clp = 1.0 / lob, all = 0.0; vec3 sum = vec3(0.0);
  tap(sum, all, vec2(0.0, -1.0) - f, dir, l2, lob, clp, b); tap(sum, all, vec2(1.0, -1.0) - f, dir, l2, lob, clp, c); tap(sum, all, vec2(-1.0, 0.0) - f, dir, l2, lob, clp, e); tap(sum, all, -f, dir, l2, lob, clp, m); tap(sum, all, vec2(1.0, 0.0) - f, dir, l2, lob, clp, g); tap(sum, all, vec2(2.0, 0.0) - f, dir, l2, lob, clp, h);
  tap(sum, all, vec2(-1.0, 1.0) - f, dir, l2, lob, clp, j); tap(sum, all, vec2(0.0, 1.0) - f, dir, l2, lob, clp, k); tap(sum, all, vec2(1.0, 1.0) - f, dir, l2, lob, clp, l); tap(sum, all, vec2(2.0, 1.0) - f, dir, l2, lob, clp, n); tap(sum, all, vec2(0.0, 2.0) - f, dir, l2, lob, clp, r); tap(sum, all, vec2(1.0, 2.0) - f, dir, l2, lob, clp, s);
  return min(max(max(m, g), max(k, l)), max(min(min(m, g), min(k, l)), sum / all));
}
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5;
  float asp = res.x / res.y;
  vec3 col = S(uv);
  if (ca > 0.0001) {
    vec2 k = d * dot(d, d) * ca;
    col = vec3(S(uv + k).r, col.g, S(uv - k).b);
  } else if (enc > 0.5 && aa > 0.5) col = opn(enlarge(uv));
  // SPEED: the edges of the frame smear away from the point he runs to, as they do in a real lens (never the middle, where he and the threats are)
  if (speed > 0.01) {
    vec2 fo = uv - vec2(0.5, 0.62); float k = speed * smoothstep(0.24, 0.66, length(fo * vec2(asp * 1.35, 1.0))) * 0.06;
    if (k > 0.002) { vec3 acc = vec3(0.0); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); for (int i = 0; i < 7; i++) acc += min(safe(S(uv - fo * k * (float(i) + j) / 7.0)), vec3(12.0)); col = acc / 7.0; }          // (no sharp copy in it: a bright thin line would show as a comb)
  }
  if (!okv(col)) {            // a broken pixel: take what its finite neighbours show instead
    vec2 t = 2.0 * uPx / uS; vec3 acc = vec3(0.0); float n = 0.0, k;
    vec3 a = S(uv + vec2(t.x, 0.0)); k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = S(uv - vec2(t.x, 0.0)); k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = S(uv + vec2(0.0, t.y)); k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = S(uv - vec2(0.0, t.y)); k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    col = n > 0.0 ? acc / n : vec3(0.0);
  }
  col = min(col, vec3(48.0));
  if (dof > 0.001) { vec4 b = texture(tDof, uv); col = mix(col, b.rgb, smoothstep(0.02, 0.55, b.a) * dof); }
  float hk = 0.0;
  { vec3 gl = texture(tBloom, uv).rgb * bloom; col = col / (1.0 + veil * max(gl.r - gl.b, 0.0) * vec3(1.0, 1.6, 6.0)) + gl;
    if (halo > 0.0) hk = halo * smoothstep(0.12, 0.6, dot(gl, vec3(0.2126, 0.7152, 0.0722)) / max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) * smoothstep(0.1, 0.4, (gl.r - gl.b) / max(gl.r, 1e-4)); }          // (a warm glow over the blue of the night: added alone it turns lavender; so it also takes the blue away. hk: ... and where a lamp's halo runs out into the sky the colour table gives its brightness only, not its hue: it would paint that grey violet, a ring round every bulb)
  col *= exposure;
  if (relief > 0.0) { float e = eye(col), t = clamp((e + 0.05) / (texture(tRound, uv).r + 0.05), 0.5, 1.7); col *= pow(t, relief * (1.0 - smoothstep(0.72, 0.9, e))); }
  vec2 vd = d * vec2(mix(1.0, asp, 0.5), 1.0);
  float r2 = dot(vd, vd);
  col *= mix(1.0, smoothstep(0.62, 0.05, r2), vig);
  col *= 1.0 - focus * smoothstep(0.02, 0.4, r2) * 0.55;   // slow-motion "tunnel"
  // the film curve. Taken colour by colour it bends every strong lamplight to lemon yellow (red runs into the ceiling first); taken on the brightest colour alone it keeps the hue: orange stays orange, copper copper.
  // Most of the second, a little of the first - and only what is really burning goes to white.
  { float mc = max(col.r, max(col.g, col.b)); vec3 hp = col / max(mc, 1e-4) * aces(vec3(mc)).x; hp = mix(hp, vec3(1.0, 0.96, 0.86), 0.8 * smoothstep(2.2, 11.0, mc)); col = mix(aces(col), hp, hueK); }
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, sat);
  // contrast on brightness only. Applied to each channel it pushes the weakest channel of every dark warm colour (skin in
  // shadow, wood, copper) below zero, and they all turn the same saturated red.
  float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // ...and with a toe, so deep shadow keeps its colour and detail instead of being cut to black
  float lc = mix(l2 * (0.62 * contrast - 0.03), (l2 - 0.5) * contrast + 0.5, smoothstep(0.05, 0.2, l2));
  col = mix(vec3(max(lc, 0.0)), col * (max(lc, 0.0) / max(l2, 1e-4)), 1.2);       // (the old per-channel contrast also deepened colour a little: keep a touch of that)
  col *= mix(shadowTint, highTint, smoothstep(0.0, 0.75, l));
  col += lift * (1.0 - smoothstep(0.0, 0.45, l));            // (new look) colour floated into the deepest shadows: they go teal / violet instead of black
  col = mix(col, flashColor, flash);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  if (lutK > 0.0) { vec3 gr = texture(tLut, (col * vec3(textureSize(tLut, 0) - 1) + 0.5) / vec3(textureSize(tLut, 0))).rgb; if (hk > 0.0) gr = mix(gr, col * dot(gr, vec3(0.3, 0.59, 0.11)) / max(dot(col, vec3(0.3, 0.59, 0.11)), 1e-3), hk); col = mix(col, gr, lutK); }          // the grade (src/engine/grade.js)
  col += (hash(uv * res + fract(time) * 91.7) - 0.5) * grain;
  if (iris.z < 2.0) {
    float r = length((uv - iris.xy) * vec2(asp, 1.0));
    col *= smoothstep(iris.z + 0.004, iris.z - 0.004, r);
  }
  o = vec4(col, 1.0);
}`;

const FRAG_DOF = /* glsl */`
precision highp float;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform vec2 texel, uS, uPx; uniform float near, far, focus, range, radius, farScale;
in vec2 vUv; out vec4 o;
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
float viewZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
vec2 at(vec2 p){ return clamp(p * uS, uPx * 0.5, uS - uPx * 0.5); }
float coc(vec2 uv){ float vz = viewZ(texture(tDepth, at(uv)).r); float d = vz - focus; return clamp((abs(d) - range * 0.18) / (d < 0.0 ? range * 0.7 : range * farScale), 0.0, 1.0); }
const vec2 TAPS[12] = vec2[12](vec2(0.0, 0.29), vec2(0.4, -0.2), vec2(-0.5, -0.1), vec2(0.15, 0.68), vec2(-0.62, 0.4), vec2(0.72, 0.22),
  vec2(-0.22, -0.74), vec2(0.5, -0.68), vec2(-0.9, -0.3), vec2(0.92, -0.25), vec2(-0.4, 0.9), vec2(0.35, 0.93));
void main(){
  float c0 = coc(vUv);
  vec3 acc = min(safe(texture(tScene, at(vUv)).rgb), vec3(mix(48.0, 4.0, smoothstep(0.0, 0.2, c0)))); float w = 1.0;
  for (int i = 0; i < 12; i++) {
    vec2 uv = vUv + TAPS[i] * texel * radius * c0;
    float ci = coc(uv), wi = smoothstep(0.0, 0.35, ci) + 0.05;       // sharp things do not smear into the blur
    acc += min(safe(texture(tScene, at(uv)).rgb), vec3(4.0)) * wi; w += wi;
  }
  o = vec4(acc / w, c0);
}`;

// SMOOTH OUTLINES without multisampling (phones: four samples of a deep-colour picture have to travel through the memory twice, every picture). Every pixel is judged as the eye will see it (a lamp must not
// win over the dark beam in front of it): where an edge runs through, it is followed to both its ends, and the pixel takes as much of its neighbour as the edge really covers (the way of FXAA 3.11).
const FRAG_SMOOTH = /* glsl */`
precision highp float; precision highp int;
uniform sampler2D tScene; uniform ivec2 uN; uniform float exposure; out vec4 o;
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 T(ivec2 p){ vec3 c = texelFetch(tScene, clamp(p, ivec2(0), uN - 1), 0).rgb; if (!okv(c)) return vec3(0.0); c = min(max(c, vec3(0.0)), vec3(48.0)) * exposure; return sqrt(c / (1.0 + max(c.r, max(c.g, c.b)))); }
float Y(vec3 c){ return dot(c, vec3(0.34, 0.54, 0.12)); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); vec3 cM = texelFetch(tScene, p, 0).rgb, cN = T(p + ivec2(0, 1)), cS = T(p + ivec2(0, -1)), cW = T(p + ivec2(-1, 0)), cE = T(p + ivec2(1, 0));
  if (!okv(cM)) cM = 0.25 * (cN + cS + cW + cE); else cM = T(p);          // (a broken pixel takes what stands round it)
  float M = Y(cM), N = Y(cN), S = Y(cS), W = Y(cW), E = Y(cE), hi = max(M, max(max(N, S), max(W, E))), lo = min(M, min(min(N, S), min(W, E))), ra = hi - lo; vec3 c = cM;
  if (ra > max(0.022, hi * 0.075)) {
    float NW = Y(T(p + ivec2(-1, 1))), NE = Y(T(p + ivec2(1, 1))), SW = Y(T(p + ivec2(-1, -1))), SE = Y(T(p + ivec2(1, -1)));
    bool flatE = 2.0 * abs(N + S - 2.0 * M) + abs(NE + SE - 2.0 * E) + abs(NW + SW - 2.0 * W) >= 2.0 * abs(W + E - 2.0 * M) + abs(NE + NW - 2.0 * N) + abs(SE + SW - 2.0 * S);          // the edge lies rather than stands
    float a = flatE ? S : W, b = flatE ? N : E; bool neg = abs(a - M) >= abs(b - M); ivec2 nr = flatE ? ivec2(0, neg ? -1 : 1) : ivec2(neg ? -1 : 1, 0), al = flatE ? ivec2(1, 0) : ivec2(0, 1);
    float mid = 0.5 * ((neg ? a : b) + M), gr = 0.25 * max(abs(a - M), abs(b - M)), d1 = 0.0, d2 = 0.0, e1 = 0.0, e2 = 0.0; bool q1 = false, q2 = false;
    for (int i = 1; i <= 12; i++) { int k = i < 8 ? i : i * 2 - 7;
      if (!q1) { e1 = 0.5 * (Y(T(p - al * k)) + Y(T(p - al * k + nr))) - mid; q1 = abs(e1) >= gr; d1 = float(k); }
      if (!q2) { e2 = 0.5 * (Y(T(p + al * k)) + Y(T(p + al * k + nr))) - mid; q2 = abs(e2) >= gr; d2 = float(k); }
      if (q1 && q2) break; }
    bool first = d1 < d2; float of = ((first ? e1 : e2) < 0.0) != (M - mid < 0.0) ? 0.5 - min(d1, d2) / (d1 + d2) : 0.0;
    float sb = clamp(abs((2.0 * (N + S + W + E) + NW + NE + SW + SE) / 12.0 - M) / ra, 0.0, 1.0); sb = sb * sb * (3.0 - 2.0 * sb); of = max(of, sb * sb * 0.7);          // (a dot or a hair, narrower than a pixel)
    c = mix(cM, flatE ? (neg ? cS : cN) : (neg ? cW : cE), of);
  }
  o = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0, 1.0);          // (a grain finer than eight bits: no bands in the dark)
}`;

const FRAG_COPY = /* glsl */`
precision highp float;
uniform sampler2D tSrc; in vec2 vUv; out vec4 o;
void main(){ o = texture(tSrc, vUv); }`;

function pass(frag, uniforms) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}

const EVERY = THREE.Object3D.prototype.updateMatrixWorld;
/** Where everything is, once a picture and only for what can be seen. (three does it before every pass, and for the hidden people of all the other scenes too: thirty skeletons, twice.)
 *  Whoever has a way of his own (people: their small bones follow the big ones) is asked with `shown`. */
export function place(o, own = true) {
  if (!o.visible || unseen(o)) return; if (own && o.updateMatrixWorld !== EVERY) { o.updateMatrixWorld(true, true); return; }
  if (o.matrixAutoUpdate) o.updateMatrix(); if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); } o.matrixWorldNeedsUpdate = false;
  const c = o.children; for (let i = 0; i < c.length; i++) place(c[i]);
}

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: false, alpha: false, depth: true, stencil: false,
      powerPreference: 'high-performance', preserveDrawingBuffer: false,
    });
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap; shades(r);
    r.info.autoReset = false; if (!/[?&](debug|shot)/.test(location.search)) r.debug.checkShaderErrors = false;      // (asking for a shader's messages makes the page wait for it)
    this.floatOK = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    this.maxSamples = r.capabilities.maxSamples || 0;

    // fullscreen triangle
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.tri = new THREE.Mesh(g, null); this.tri.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.tri);
    this.fsCam = new THREE.Camera();

    const uS = this.uS = { value: new THREE.Vector2(1, 1) }, uPx = this.uPx = { value: new THREE.Vector2(1, 1) };
    this.mPre = pass(FRAG_PREFILTER, { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, uS, uPx, threshold: { value: 1.0 }, knee: { value: 0.6 } });
    this.mDown = pass(FRAG_DOWN, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mUp = pass(FRAG_UP, { tSrc: { value: null }, tAdd: { value: null }, texel: { value: new THREE.Vector2() }, spread: { value: 1.0 } });
    this.mRound = pass(FRAG_ROUND, { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, uS, uPx, exposure: { value: 1 } }); this.mSoft = pass(FRAG_SOFT, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mCopy = pass(FRAG_COPY, { tSrc: { value: null } });
    this.mDof = pass(FRAG_DOF, { tScene: { value: null }, tDepth: { value: null }, uS, uPx, texel: { value: new THREE.Vector2() }, near: { value: 0.4 }, far: { value: 420 }, focus: { value: 8 }, range: { value: 10 }, radius: { value: 7 }, farScale: { value: 1 } });
    const uN = this.uN = { value: new THREE.Vector2(1, 1) }; this.mSmooth = pass(FRAG_SMOOTH, { tScene: { value: null }, uN, exposure: { value: 1 } });
    this.mFinal = pass(FRAG_FINAL, {
      tScene: { value: null }, tBloom: { value: null }, tDof: { value: null }, dof: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
      bloom: { value: 0.6 }, veil: { value: 0 }, exposure: { value: 1.0 }, vig: { value: 0.5 }, grain: { value: 0.03 },
      sat: { value: 1.08 }, contrast: { value: 1.06 }, ca: { value: 0 }, focus: { value: 0 }, flash: { value: 0 }, speed: { value: 0 }, edge: { value: new THREE.Vector2() },
      hueK: { value: 0.5 }, shadowTint: { value: new THREE.Color(0.96, 1.0, 1.06) }, highTint: { value: new THREE.Color(1.04, 1.0, 0.95) },
      flashColor: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0, 0, 0) },
      iris: { value: new THREE.Vector3(0.5, 0.5, 9) }, uS, uPx, uN, aa: { value: 0 }, enc: { value: 0 }, tLut: { value: lut('golden') }, lutK: { value: 1 }, halo: { value: 0 }, tRound: { value: null }, relief: { value: 0 },
    });
    // the "look" the game animates every frame
    this.look = { bloom: 0.4, relief: 0.6, exposure: 0.94, vig: 0.62, grain: 0.028, sat: 1.12, contrast: 1.11, ca: 0.0, focus: 0.0, flash: 0.0, threshold: 1.25, dof: 0, dofFocus: 8, dofRange: 10 };
    this.iris = { x: 0.5, y: 0.5, r: 9 };

    this.levels = 4;
    this.rtScene = null; this.rtDown = []; this.rtUp = [];
    this.cfg = { samples: 4, bloom: true, aa: false, soft: 0, small: false };      // aa: smooth the outlines in a pass of their own; small: four bytes to the pixel instead of eight; soft: the soft passes (bloom, focus) are at most this many pixels wide (0: half the picture)
    this.w = 0; this.h = 0; this.k = 1; this.rw = 0; this.rh = 0; this.time = 0;
    this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.blank.needsUpdate = true;
  }

  configure(o) {
    const c = this.cfg; let changed = false; for (const k of ['samples', 'bloom', 'aa', 'soft', 'small']) if (o[k] !== undefined) { const v = k === 'samples' ? Math.min(o[k], this.maxSamples) : o[k]; if (v !== c[k]) { c[k] = v; changed = true; } }
    if (changed && this.w) this._alloc();
  }

  /** w, h: the biggest picture this device draws, in pixels (the canvas has that size too) */
  setSize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this._alloc(); this.mirror?.setSize(w, h); this.scale(this.k);
  }
  /** how much of it is really drawn (0..1 of its width and height): only the corner of the same picture that is used changes, nothing is made anew, so this may change at any moment */
  scale(k) {
    this.k = Math.min(1, Math.max(0.2, k)); if (!this.rtScene) return; const rw = this.rw = Math.max(2, Math.round(this.w * this.k)), rh = this.rh = Math.max(2, Math.round(this.h * this.k));
    this.rtScene.viewport.set(0, 0, rw, rh); this.uS.value.set(rw / this.w, rh / this.h); this.uPx.value.set(1 / this.w, 1 / this.h); this.uN.value.set(rw, rh); PICTURE.value = rh; this.rtSmooth?.viewport.set(0, 0, rw, rh); this.mirror?.view(rw, rh);
  }

  _alloc() {
    const { w, h } = this;
    const type = this.floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const small = this.cfg.small && this.floatOK && this.renderer.extensions.has('EXT_color_buffer_float');      // (phones: deep colour in four bytes instead of eight)
    const mk = (ww, hh, samples, depth, slim = false) => {
      const rt = new THREE.WebGLRenderTarget(Math.max(2, ww), Math.max(2, hh), {
        type: slim && small ? THREE.UnsignedInt101111Type : type, format: slim && small ? THREE.RGBFormat : THREE.RGBAFormat, depthBuffer: depth, stencilBuffer: false, samples,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
      });
      rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
      return rt;
    };
    this.rtScene?.dispose(); this.rtDown.forEach((r) => r.dispose()); this.rtUp.forEach((r) => r.dispose());
    this.rtScene = mk(w, h, this.cfg.samples, true, true); this.rtSmooth?.dispose(); this.rtSmooth = null;
    if (this.cfg.aa) { this.rtSmooth = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); this.rtSmooth.texture.colorSpace = THREE.LinearSRGBColorSpace; }
    this.rtScene.depthTexture?.dispose();
    this.rtScene.depthTexture = new THREE.DepthTexture(w, h); this.rtScene.depthTexture.type = THREE.UnsignedIntType;
    const f = this.cfg.soft ? Math.min(0.5, this.cfg.soft / w) : 0.5, sw = Math.round(w * f), sh = Math.round(h * f);
    this.rtDof?.dispose(); this.rtDof = mk(sw, sh, 0, false);
    this.rtRound?.forEach((t) => t.dispose()); this.rtRound = [0, 1].map(() => { const n = Math.min(w, h) / 48; return new THREE.WebGLRenderTarget(Math.round(w / n), Math.round(h / n), { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); });
    this.rtDown = []; this.rtUp = [];
    if (this.cfg.bloom) {
      let ww = sw * 2, hh = sh * 2;
      for (let i = 0; i < this.levels; i++) {
        ww = Math.max(2, ww >> 1); hh = Math.max(2, hh >> 1);
        this.rtDown.push(mk(ww, hh, 0, false, true));
        if (i < this.levels - 1) this.rtUp.push(mk(ww, hh, 0, false, true));
      }
    }
    this.scale(this.k);
  }

  /** Some phones cannot render to a multisampled HDR target. Render one frame, look at a pixel, and step down if it is black. */
  selfTest(scene, camera) {
    const gl = this.renderer.getContext(), px = new Uint8Array(4);
    const probe = () => {
      this.render(scene, camera, 0);
      let sum = 0;
      for (const [u, v] of [[0.5, 0.3], [0.3, 0.2], [0.7, 0.45], [0.5, 0.6]]) { gl.readPixels((this.w * u) | 0, (this.h * v) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); sum += px[0] + px[1] + px[2]; }
      return sum;
    };
    if (probe() > 60) return 'ok';
    if (this.cfg.small) { this.cfg.small = false; this._alloc(); if (probe() > 60) return 'no-small'; }
    this.cfg.samples = 0; this.cfg.aa = true; this._alloc(); if (probe() > 60) return 'no-msaa';
    this.floatOK = false; this._alloc(); if (probe() > 60) return 'ldr';
    return 'failed';
  }

  /** the shaders of the picture's finish, handed to the chip's translator (App.shaders) */
  compile() {
    const all = new THREE.Scene(), last = new THREE.Scene(), one = (m) => { const o = new THREE.Mesh(this.tri.geometry, m); o.frustumCulled = false; return o; };
    for (const m of [this.mPre, this.mDown, this.mUp, this.mCopy, this.mDof, this.mSmooth, this.mRound, this.mSoft]) all.add(one(m)); last.add(one(this.mFinal));
    this.renderer.setRenderTarget(this.rtDof); this.renderer.compile(all, this.fsCam); this.renderer.setRenderTarget(null); this.renderer.compile(last, this.fsCam);
  }

  _draw(mat, target) {
    this.tri.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  render(scene, camera, dt = 0) {
    const r = this.renderer;
    this.time += dt;
    r.info.reset(); const auto = scene.matrixWorldAutoUpdate, mirror = () => { this.mirror?.render(scene, camera); }, main = () => { r.setRenderTarget(this.rtScene); r.render(scene, camera); };          // (the floors' mirror: src/look/floor.js)
    if (auto) { if (camera.parent === null) camera.updateMatrixWorld(); place(scene); scene.matrixWorldAutoUpdate = false;      // (the lens where it is NOW: who is in the picture is asked before three gets to it - at a cut the last picture's lens would answer)
      flat(r, scene, camera, mirror, main); scene.matrixWorldAutoUpdate = true; } else { mirror(); main(); }
    this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };

    let bloomTex = this.blank;
    if (this.cfg.bloom && this.rtDown.length) {
      const L = this.look, D = this.rtDown, U = this.rtUp;
      this.mPre.uniforms.tSrc.value = this.rtScene.texture;
      this.mPre.uniforms.texel.value.set(0.5 / D[0].width, 0.5 / D[0].height);
      this.mPre.uniforms.threshold.value = L.threshold;
      this._draw(this.mPre, D[0]);
      for (let i = 1; i < D.length; i++) {
        this.mDown.uniforms.tSrc.value = D[i - 1].texture;
        this.mDown.uniforms.texel.value.set(1 / D[i - 1].width, 1 / D[i - 1].height);
        this._draw(this.mDown, D[i]);
      }
      let src = D[D.length - 1];
      for (let i = D.length - 2; i >= 0; i--) {
        this.mUp.uniforms.tSrc.value = src.texture;
        this.mUp.uniforms.tAdd.value = D[i].texture;
        this.mUp.uniforms.texel.value.set(1 / src.width, 1 / src.height);
        this._draw(this.mUp, U[i]);
        src = U[i];
      }
      bloomTex = src.texture;
    }
    const u = this.mFinal.uniforms, L = this.look;
    u.relief.value = L.relief ?? 0; if (u.relief.value > 0) { const [a, b] = this.rtRound, q = this.mRound.uniforms, m = this.mSoft.uniforms; q.tSrc.value = this.rtScene.texture; q.exposure.value = L.exposure; q.texel.value.set(1 / a.width, 1 / a.height); this._draw(this.mRound, a);
      m.tSrc.value = a.texture; m.texel.value.set(1 / a.width, 1 / a.height); this._draw(this.mSoft, b); u.tRound.value = b.texture; } else u.tRound.value = this.blank;
    // depth of field (cinematic shots only)
    if (L.dof > 0.01 && this.rtScene.depthTexture) {
      const d = this.mDof.uniforms;
      d.tScene.value = this.rtScene.texture; d.tDepth.value = this.rtScene.depthTexture; d.texel.value.set(1 / this.rtDof.width, 1 / this.rtDof.height);
      d.near.value = camera.near; d.far.value = camera.far; d.focus.value = L.dofFocus; d.range.value = L.dofRange; d.farScale.value = L.dofFar ?? 1; d.radius.value = Math.max(3, this.rtDof.height / 130);
      this._draw(this.mDof, this.rtDof);
      u.tDof.value = this.rtDof.texture; u.dof.value = Math.min(1, L.dof);
    } else { u.tDof.value = this.blank; u.dof.value = 0; }
    u.tScene.value = this.rtScene.texture; u.tBloom.value = bloomTex; u.enc.value = 0;
    if (this.rtSmooth) { const q = this.mSmooth.uniforms; q.tScene.value = this.rtScene.texture; q.exposure.value = L.exposure; this._draw(this.mSmooth, this.rtSmooth); u.tScene.value = this.rtSmooth.texture; u.enc.value = 1; }
    u.res.value.set(this.w, this.h); u.time.value = this.time; u.aa.value = this.k < 0.99 ? 1 : 0;
    u.bloom.value = this.cfg.bloom ? L.bloom : 0; u.veil.value = L.veil ?? 0; u.exposure.value = L.exposure; u.vig.value = L.vig; u.grain.value = L.grain;
    u.sat.value = L.sat * (L.satK ?? 1); u.contrast.value = L.contrast; u.ca.value = L.ca; u.focus.value = L.focus; u.flash.value = L.flash; u.speed.value = L.speed ?? 0; u.edge.value.set(L.edgeL ?? 0, L.edgeR ?? 0);
    // optional grade knobs of the new look (absent = the game's own grade, untouched): look.shadowTint / highTint / lift = [r, g, b], look.dofFar = how much slower the background blurs than the foreground
    u.hueK.value = L.hueK ?? 0.5; if (L.shadowTint) u.shadowTint.value.fromArray(L.shadowTint); if (L.highTint) u.highTint.value.fromArray(L.highTint); if (L.lift) u.lift.value.fromArray(L.lift);
    u.lutK.value = L.lutK ?? 1; u.halo.value = L.halo ?? 0; if (L.lut) u.tLut.value = lut(L.lut);
    u.iris.value.set(this.iris.x, this.iris.y, this.iris.r);
    this._draw(this.mFinal, null);
  }
}
