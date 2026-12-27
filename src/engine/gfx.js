// Renderer + cinematic post pipeline:
//   scene (HDR, MSAA) -> bloom pyramid -> grade / filmic tone map / vignette / grain / iris -> screen
import * as THREE from 'three';
import { lut } from './grade.js';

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
uniform sampler2D tSrc; uniform vec2 texel; uniform float threshold; uniform float knee;
in vec2 vUv; out vec4 o;
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
void main(){
  vec3 c = safe(texture(tSrc, vUv + texel * vec2(-1.0,-1.0)).rgb) + safe(texture(tSrc, vUv + texel * vec2(1.0,-1.0)).rgb)
         + safe(texture(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb) + safe(texture(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb);
  c = min(c * 0.25, vec3(14.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float k = max(soft, br - threshold) / max(br, 1e-4);
  o = vec4(c * k, 1.0);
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
uniform float bloom, exposure, vig, grain, sat, contrast, ca, focus, flash, speed;
uniform vec2 edge;   // a close shave: a quick light at the left / right edge of the frame
uniform float hueK; uniform vec3 shadowTint, highTint, flashColor, lift;
uniform highp sampler3D tLut; uniform float lutK;
uniform vec3 iris; // center.xy (uv), radius (in screen heights); radius > 2 = off
in vec2 vUv; out vec4 o;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5;
  float asp = res.x / res.y;
  vec3 col;
  if (ca > 0.0001) {
    vec2 k = d * dot(d, d) * ca;
    col = vec3(texture(tScene, uv + k).r, texture(tScene, uv).g, texture(tScene, uv - k).b);
  } else col = texture(tScene, uv).rgb;
  // SPEED: the edges of the frame smear away from the point he runs to, as they do in a real lens (never the middle, where he and the threats are)
  if (speed > 0.01) {
    vec2 fo = uv - vec2(0.5, 0.62); float k = speed * smoothstep(0.24, 0.66, length(fo * vec2(asp * 1.35, 1.0))) * 0.06;
    if (k > 0.002) { vec3 acc = vec3(0.0); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); for (int i = 0; i < 7; i++) acc += min(safe(texture(tScene, uv - fo * k * (float(i) + j) / 7.0).rgb), vec3(12.0)); col = acc / 7.0; }          // (no sharp copy in it: a bright thin line would show as a comb)
  }
  if (!okv(col)) {            // a broken pixel: take what its finite neighbours show instead
    vec2 t = 2.0 / res; vec3 acc = vec3(0.0); float n = 0.0, k;
    vec3 a = texture(tScene, uv + vec2(t.x, 0.0)).rgb; k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = texture(tScene, uv - vec2(t.x, 0.0)).rgb; k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = texture(tScene, uv + vec2(0.0, t.y)).rgb; k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    a = texture(tScene, uv - vec2(0.0, t.y)).rgb; k = okv(a) ? 1.0 : 0.0; acc += safe(a) * k; n += k;
    col = n > 0.0 ? acc / n : vec3(0.0);
  }
  col = min(col, vec3(48.0));
  if (dof > 0.001) { vec4 b = texture(tDof, uv); col = mix(col, b.rgb, smoothstep(0.02, 0.55, b.a) * dof); }
  col += texture(tBloom, uv).rgb * bloom;
  col *= exposure;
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
  if (lutK > 0.0) col = mix(col, texture(tLut, (col * vec3(textureSize(tLut, 0) - 1) + 0.5) / vec3(textureSize(tLut, 0))).rgb, lutK);          // the grade (src/engine/grade.js)
  col += (hash(uv * res + fract(time) * 91.7) - 0.5) * grain;
  if (iris.z < 2.0) {
    float r = length((uv - iris.xy) * vec2(asp, 1.0));
    col *= smoothstep(iris.z + 0.004, iris.z - 0.004, r);
  }
  o = vec4(col, 1.0);
}`;

const FRAG_DOF = /* glsl */`
precision highp float;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform vec2 texel; uniform float near, far, focus, range, radius, farScale;
in vec2 vUv; out vec4 o;
// a broken pixel (Inf / NaN from a shader on some phone GPUs) must never reach the bloom or the tone curve: there it became a
// white halo round a black core ("white lines" along the crumb trail on a phone). Finite values pass untouched.
bool okv(vec3 c){ return all(lessThan(abs(c), vec3(1.0e3))); }
vec3 safe(vec3 c){ return mix(vec3(0.0), c, lessThan(abs(c), vec3(1.0e3))); }
float viewZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
float coc(vec2 uv){ float vz = viewZ(texture(tDepth, uv).r); float d = vz - focus; return clamp((abs(d) - range * 0.18) / (d < 0.0 ? range * 0.7 : range * farScale), 0.0, 1.0); }
const vec2 TAPS[12] = vec2[12](vec2(0.0, 0.29), vec2(0.4, -0.2), vec2(-0.5, -0.1), vec2(0.15, 0.68), vec2(-0.62, 0.4), vec2(0.72, 0.22),
  vec2(-0.22, -0.74), vec2(0.5, -0.68), vec2(-0.9, -0.3), vec2(0.92, -0.25), vec2(-0.4, 0.9), vec2(0.35, 0.93));
void main(){
  float c0 = coc(vUv);
  vec3 acc = min(safe(texture(tScene, vUv).rgb), vec3(mix(48.0, 4.0, smoothstep(0.0, 0.2, c0)))); float w = 1.0;
  for (int i = 0; i < 12; i++) {
    vec2 uv = vUv + TAPS[i] * texel * radius * c0;
    float ci = coc(uv), wi = smoothstep(0.0, 0.35, ci) + 0.05;       // sharp things do not smear into the blur
    acc += min(safe(texture(tScene, uv).rgb), vec3(4.0)) * wi; w += wi;
  }
  o = vec4(acc / w, c0);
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
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    this.floatOK = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    this.maxSamples = r.capabilities.maxSamples || 0;

    // fullscreen triangle
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.tri = new THREE.Mesh(g, null); this.tri.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.tri);
    this.fsCam = new THREE.Camera();

    this.mPre = pass(FRAG_PREFILTER, { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, threshold: { value: 1.0 }, knee: { value: 0.6 } });
    this.mDown = pass(FRAG_DOWN, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mUp = pass(FRAG_UP, { tSrc: { value: null }, tAdd: { value: null }, texel: { value: new THREE.Vector2() }, spread: { value: 1.0 } });
    this.mCopy = pass(FRAG_COPY, { tSrc: { value: null } });
    this.mDof = pass(FRAG_DOF, { tScene: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2() }, near: { value: 0.4 }, far: { value: 420 }, focus: { value: 8 }, range: { value: 10 }, radius: { value: 7 }, farScale: { value: 1 } });
    this.mFinal = pass(FRAG_FINAL, {
      tScene: { value: null }, tBloom: { value: null }, tDof: { value: null }, dof: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
      bloom: { value: 0.6 }, exposure: { value: 1.0 }, vig: { value: 0.5 }, grain: { value: 0.03 },
      sat: { value: 1.08 }, contrast: { value: 1.06 }, ca: { value: 0 }, focus: { value: 0 }, flash: { value: 0 }, speed: { value: 0 }, edge: { value: new THREE.Vector2() },
      hueK: { value: 0.5 }, shadowTint: { value: new THREE.Color(0.96, 1.0, 1.06) }, highTint: { value: new THREE.Color(1.04, 1.0, 0.95) },
      flashColor: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0, 0, 0) },
      iris: { value: new THREE.Vector3(0.5, 0.5, 9) }, tLut: { value: lut('golden') }, lutK: { value: 1 },
    });
    // the "look" the game animates every frame
    this.look = { bloom: 0.4, exposure: 0.94, vig: 0.62, grain: 0.028, sat: 1.12, contrast: 1.11, ca: 0.0, focus: 0.0, flash: 0.0, threshold: 1.25, dof: 0, dofFocus: 8, dofRange: 10 };
    this.iris = { x: 0.5, y: 0.5, r: 9 };

    this.levels = 4;
    this.rtScene = null; this.rtDown = []; this.rtUp = [];
    this.cfg = { samples: 4, bloom: true, shadow: 2048 };
    this.w = 0; this.h = 0; this.time = 0;
    this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.blank.needsUpdate = true;
  }

  configure({ samples, bloom }) {
    const s = Math.min(samples ?? this.cfg.samples, this.maxSamples);
    const changed = s !== this.cfg.samples || (bloom ?? this.cfg.bloom) !== this.cfg.bloom;
    this.cfg.samples = s; if (bloom !== undefined) this.cfg.bloom = bloom;
    if (changed && this.w) this._alloc();
  }

  // w,h are real pixel sizes of the internal render
  setSize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this._alloc(); this.mirror?.setSize(w, h);
  }

  _alloc() {
    const { w, h } = this;
    const type = this.floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const mk = (ww, hh, samples, depth) => {
      const rt = new THREE.WebGLRenderTarget(Math.max(2, ww), Math.max(2, hh), {
        type, format: THREE.RGBAFormat, depthBuffer: depth, stencilBuffer: false, samples,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false,
      });
      rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
      return rt;
    };
    this.rtScene?.dispose(); this.rtDown.forEach((r) => r.dispose()); this.rtUp.forEach((r) => r.dispose());
    this.rtScene = mk(w, h, this.cfg.samples, true);
    this.rtScene.depthTexture?.dispose();
    this.rtScene.depthTexture = new THREE.DepthTexture(w, h); this.rtScene.depthTexture.type = THREE.UnsignedIntType;
    this.rtDof?.dispose(); this.rtDof = mk(w >> 1, h >> 1, 0, false);
    this.rtDown = []; this.rtUp = [];
    if (this.cfg.bloom) {
      let ww = w, hh = h;
      for (let i = 0; i < this.levels; i++) {
        ww = Math.max(2, ww >> 1); hh = Math.max(2, hh >> 1);
        this.rtDown.push(mk(ww, hh, 0, false));
        if (i < this.levels - 1) this.rtUp.push(mk(ww, hh, 0, false));
      }
    }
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
    this.cfg.samples = 0; this._alloc(); if (probe() > 60) return 'no-msaa';
    this.floatOK = false; this._alloc(); if (probe() > 60) return 'ldr';
    return 'failed';
  }

  _draw(mat, target) {
    this.tri.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  render(scene, camera, dt = 0) {
    const r = this.renderer;
    this.time += dt;
    r.info.reset();
    this.mirror?.render(scene, camera);          // (the floors' mirror: src/look/floor.js)
    r.setRenderTarget(this.rtScene);
    r.render(scene, camera);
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
    // depth of field (cinematic shots only)
    if (L.dof > 0.01 && this.rtScene.depthTexture) {
      const d = this.mDof.uniforms;
      d.tScene.value = this.rtScene.texture; d.tDepth.value = this.rtScene.depthTexture; d.texel.value.set(1 / this.rtDof.width, 1 / this.rtDof.height);
      d.near.value = camera.near; d.far.value = camera.far; d.focus.value = L.dofFocus; d.range.value = L.dofRange; d.farScale.value = L.dofFar ?? 1; d.radius.value = Math.max(3, this.h / 260);
      this._draw(this.mDof, this.rtDof);
      u.tDof.value = this.rtDof.texture; u.dof.value = Math.min(1, L.dof);
    } else { u.tDof.value = this.blank; u.dof.value = 0; }
    u.tScene.value = this.rtScene.texture; u.tBloom.value = bloomTex;
    u.res.value.set(this.w, this.h); u.time.value = this.time;
    u.bloom.value = this.cfg.bloom ? L.bloom : 0; u.exposure.value = L.exposure; u.vig.value = L.vig; u.grain.value = L.grain;
    u.sat.value = L.sat * (L.satK ?? 1); u.contrast.value = L.contrast; u.ca.value = L.ca; u.focus.value = L.focus; u.flash.value = L.flash; u.speed.value = L.speed ?? 0; u.edge.value.set(L.edgeL ?? 0, L.edgeR ?? 0);
    // optional grade knobs of the new look (absent = the game's own grade, untouched): look.shadowTint / highTint / lift = [r, g, b], look.dofFar = how much slower the background blurs than the foreground
    u.hueK.value = L.hueK ?? 0.5; if (L.shadowTint) u.shadowTint.value.fromArray(L.shadowTint); if (L.highTint) u.highTint.value.fromArray(L.highTint); if (L.lift) u.lift.value.fromArray(L.lift);
    u.lutK.value = L.lutK ?? 1; if (L.lut) u.tLut.value = lut(L.lut);
    u.iris.value.set(this.iris.x, this.iris.y, this.iris.r);
    this._draw(this.mFinal, null);
  }
}
