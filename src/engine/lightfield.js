// THE LIGHT OF A PLACE. The light of every set is computed once, offline (tools/light: real lamps, windows, fires, and what the walls throw back),
// and comes with the game as a small file per place. Here it is unpacked and handed out:
//   * the set itself: light per vertex (src/look/facet.js) and a light map for its floor (src/look/floor.js)
//   * whoever moves in it: a grid of probes - "light from every side" at a few thousand points of the room, read by the shaders of people, the rat
//     and every prop (LF below). He runs under a lamp and it slides over his back; he runs into the dark and he is dark.
//   * the shadow: one real shadow light, only for what moves. It comes from where the light at his place comes from (LightRig, src/world/lighting.js),
//     so the shadows swing round as he passes under the lamps.
import * as THREE from 'three';
import { gunzipSync } from 'fflate';

// light is stored as its logarithm, 8 bits: 14 stops from 2^-8 to 2^6
export const LOG = { stops: 14, lo: -8 };
export const enc = (v) => Math.max(0, Math.min(255, Math.round((Math.log2(Math.max(1e-6, v)) - LOG.lo) / LOG.stops * 255)));
export const dec = (b) => 2 ** (b / 255 * LOG.stops + LOG.lo);
export const GLSL_CURVE = /* glsl */`uniform vec4 uSetCurve; vec3 lfCurve(vec3 E) { if (uSetCurve.y < 1.001) return E * uSetCurve.w; float l = max(dot(E, vec3(0.3, 0.59, 0.11)), 1e-4), q = l / uSetCurve.x; float k = clamp(pow(q, uSetCurve.y - 1.0), 0.3, 1.9) * uSetCurve.w, n = l * k, d = n - 0.62; if (d > 0.0) k *= (0.62 + d / (1.0 + d / 0.62)) / n; return E * mix(vec3(1.0), vec3(0.62, 0.82, 1.7), uSetCurve.z * (1.0 - smoothstep(0.12, 1.1, q))) * k; }`;
export const GLSL_DEC = /* glsl */`vec3 lfDec(vec3 v){ return exp2(v * ${LOG.stops}.0 - ${-LOG.lo}.0); }`;

const tex3 = (d, x, y, z) => { const t = new THREE.Data3DTexture(d, x, y, z); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const g0 = enc(0.35), blankA = () => tex3(new Uint8Array([g0, g0, g0, 128]), 1, 1, 1), blankB = () => tex3(new Uint8Array([176, 128, 128, 176]), 1, 1, 1), blankC = () => tex3(new Uint8Array([128, 128, 176, 128]), 1, 1, 1);

/** the uniforms every lit material shares */
export const LF = {
  uPass: { value: 0 },                                 // 1 while the floor's mirror is drawn: a small, blurred picture - its surfaces take the short way (no painted detail, no reflections)
  uLfA: { value: blankA() }, uLfB: { value: blankB() }, uLfC: { value: blankC() }, uLfLo: { value: new THREE.Vector3() }, uLfInv: { value: new THREE.Vector3(1, 1, 1) }, uLfN: { value: new THREE.Vector3(1, 1, 1) },
  uLfGain: { value: 1 },                               // gain of the probes (the people against the room)
  uLfLift: { value: 0.1 },                             // the actors' light: in the darkest corner whoever stands there still gets this much (of the corner's own colour) - a film lights its people
  uSetCurve: { value: new THREE.Vector4(0.4, 1, 0, 1) },          // the set's light bent round a middle value: [middle, how steep (1: as baked), how blue its darks go, gain]: pools of lamplight in a blue night
  uSetGain: { value: new THREE.Vector3(1, 1, 1) },     // gain of the set (a lamp that goes out, a door that opens on the night)
  uAmb: { value: new THREE.Vector3(0.016, 0.014, 0.034) },      // a floor of cool light: nothing in the picture is ever pure black
  uShK: { value: 0.75 },                               // how much of the light a moving shadow takes away
  uFlP: { value: new THREE.Vector4(0, -999, 0, 1) }, uFlC: { value: new THREE.Vector3() },      // one light that moves (a flare-up, a lamp that swings): view space, w = 1 / r^2; colour
  uCop: { value: new THREE.Vector4(0.85, 2.0, 0.5, 0.6) },      // beaten copper: the light at which its contrast turns, the contrast, how far its lights turn to peach, from where on
  uCap: { value: new THREE.Vector2(0.6, 0.65) },               // the lights in polished metal bend over from here on, and climb at most this much further: peach and gold, never a white blot
  uSpecK: { value: 1.4 },                              // reflections follow the light of the place: spec = env * clamp(light * uSpecK)
  uKeyW: { value: new THREE.Vector3(-0.4, 0.8, 0.3) },  // where the light at the rat's place comes from (world; LightRig)
  uPunch: { value: 1.55 },                             // how much harder than measured the light on people and things leans to its side: relief
  uHero: { value: new THREE.Vector4(1.1, 0.72, 0.45, 0.2) }, uHeroK: { value: new THREE.Vector3(0, 1, 0) },
  uCard: { value: new THREE.Vector4(1.5, 0.72, 0.42, -0.1) }, uCardF: { value: new THREE.Vector2(0.3, 1.0) }, uCardK: { value: new THREE.Vector3(0, -1, 0) },          // ... and the white card below the lens that throws some of it back up: a face bent over a table under a hat is never a black mask
           // the star's own lamp (colour x strength against the light around him, how far it wraps round him): beside the lens, on the side of the film's key - whoever the picture is about stands in the light (art/targets/p3, p5)
  uFill: { value: 0.16 },                              // a breath of light from the lens (a film always lights its faces)
  uDarkL: { value: new THREE.Vector2(0.18, 0.62) },          // (black cloth: lifted where little light falls, let be where there is plenty)
  uFloorC: { value: new THREE.Vector4(1.25, 0.34, 0.2, 9) }, uFloorY: { value: 0 },          // what a red, polished floor throws back on legs, skirts and bellies (its colour, how high it reaches) and how high that floor lies
  uBounce: { value: 0.5 },                             // the red floor's light on skin that looks down: under a chin, a nose, a brow (never a black mouth)
  uLinen: { value: new THREE.Vector4(1.12, 0.63, 0.66, 0.78) },       // white cloth of the set: the hue and strength its light is pulled to, and how far light and dark lie apart (the exponent)
  uSteel: { value: new THREE.Vector4(1.0, 0.45, 0.6, 0.0) },       // silver and steel: strength of the mirrored room, what is left of it in the dark, how much the place's light adds, how much it is lit like paint
  uWhiteK: { value: new THREE.Vector4(0.3, 0.42, 1, 0.38) },       // loose white things: light above x is bent over, up to x + y at the most; how much of the painted shades; how much light stays on the side away from the lamp
  uKnee: { value: new THREE.Vector2(1.0, 0.7) },       // light above the first number is bent over: whoever crosses a sunbeam is bright, not a white hole
  uViol: { value: 1 },                                 // how far the side away from the light goes towards blue-violet
  // THE FILM'S OWN LAMPS on whoever moves (LightRig sets them against the lens, on the side the real light comes from): a key from high on one side, a rim from behind on the other
  uFilmK: { value: new THREE.Vector3(-0.6, 0.6, 0.5) }, uFilmR: { value: new THREE.Vector3(0.75, 0.4, -0.5) },
  uFilm: { value: new THREE.Vector4(0.9, 1.5, 0.6, 0.8) },         // [how much the key shapes them, gain of the rim, light on people altogether, how smooth skin is]
  uFilmC: { value: new THREE.Vector3(1.0, 0.5, 0.2) },              // the rim's colour
  uSkinC: { value: new THREE.Vector4(1.0, 1.0, 0.82, 0.8) },      // painted skin: what its colour is multiplied by, and how far
  uSkinD: { value: new THREE.Vector4(0.068, 0.015, 0.006, 18) },      // (people: what is left of skin in the deepest shade - orange-red, never flat brown; w: how soon the light takes over)
  uClothD: { value: new THREE.Vector4(0.026, 0.017, 0.018, 45) }, uGreyH: { value: 0.85 }, uClothW: { value: new THREE.Vector3(1.2, 0.87, 0.62) },      // (people: the deepest shade of their clothes; grey and white hair is silver in warm light, never lavender)
  uTeal: { value: new THREE.Vector3(0.34, 0.2, 0.22) },      // (green paint on the furniture: light above x is bent over, up to x + y at the most, and turns warm by z)
  uSetDark: { value: new THREE.Vector4(0.024, 0.0015, 0.003, 40) },      // (the crimson cloth's darkest planes: deep wine, never a navy hole in it)
  uDarkC: { value: new THREE.Vector4(0.115, 0.058, 0.062, 0.17) }, uWhite: { value: 0.2 }, uSkinH: { value: new THREE.Vector4(0.9, 0.992, 0.36, 0.2) },      // ...and the pale light where the lamps strike it full on: from, to (cosines), how much, how much of it in the shade of the one shadow
  uCloth: { value: new THREE.Vector3(0.8, 0.42, 0.3) },      // cloth on people: how far a facet leans towards the smooth form (< 0: away from it, each fold stands out more), how much lighter or darker one facet is than the next, how much darker it is where it turns down
  uLea: { value: new THREE.Vector4(0.4, 0.5, 0.06, 0.2) },          // people's leather: [colour, how much soft light it takes, how much it mirrors looked at straight, and at a slant]
  uHairD: { value: new THREE.Vector4(0.10, 0.85, 0.035, 0.09) },      // black hair: how much of the worn-cloth grey it takes, how bright the light on it may get, and what counts as black
  uHairC: { value: new THREE.Vector4(1.36, 0.80, 0.60, 0.8) },      // hair that is not grey: the light on it is drawn towards this hue - chestnut and copper under a lamp, never mustard (art/targets/p1, p2)
  uCloP: { value: new THREE.Vector4(1.3, 0.86, 0.77, 0.4) },          // coloured cloth on people: its light is pulled part of the way (w) to this hue, so that crimson stays crimson under an orange lamp
  uLinP: { value: new THREE.Vector4(1.14, 0.72, 0.62, 0.85) },          // ... and the hue its light is pulled to (w: how far): peach and cream under the lamps, never mustard
  uLin: { value: new THREE.Vector2(0.8, 0.6) },          // white cloth on people: how far its planes lean to the smooth form; how much less each differs from the next
  uClose: { value: new THREE.Vector4(9, 42, 0.88, 0.84) },      // beside the lens (nearer than x; beyond y no more) the planes of cloth (z) and of hands (w) lean towards the smooth form instead
  uBurn: { value: new THREE.Vector4(0.5, 0.5, 0.26, 0.4) },      // right under a lamp nothing burns out: how soon the light on a white shirt bends over (x), how far it still climbs (y); the most that a glint on skin takes from it (z); how far its lit and its shaded planes lie apart (w)
  uCrim: { value: new THREE.Vector4(1, 0, 0, 1) }, uCrimT: { value: new THREE.Vector3(1, 1, 1) },      // the crimson cloth (his apron): x: how much of the light it takes (where the light of the place is strong it would stand at the top of the curve, every plane the same red); y: how much more one plane differs from the next; z, w: how much steeper the light falls off on it, round which strength; T: what colour the light has on it
  uAdapt: { value: new THREE.Vector4(0.45, 0.6, 0.6, 1.1) },      // a film exposes for its faces: where the light of the place is stronger than x, people take that much less of it (the exponent y), so a lit cheek and a shaded one stay far apart; z: how much one plane of a face differs from the next; w: how steep the light on skin is
  uPale: { value: new THREE.Vector4(1.1, 1.4, 1.5, 0.6) }, uDeep: { value: new THREE.Vector4(1.08, 0.75, 0.68, 0.37) },      // skin is not one colour: pale peach where the light strikes it, deep red-brown in its shade (what the light is multiplied by); w: how far the key on faces comes round towards the lens; and w of the second: where the light on skin begins to bend over - never chalk
  uLimb: { value: new THREE.Vector4(0.72, 0.16, 0.4, 0.5) },      // hands and forearms (not faces): soft skin with a few planes in it - [how far a facet gives way to the smooth form, how much one differs from the next, the light from the lens, the peach light on what faces the lamp]
  uLimbD: { value: new THREE.Vector4(1.22, 0.62, 0.48, 0.1) }, uLimbU: { value: 0.4 }, uLimbF: { value: new THREE.Vector2(0.7, 0) },          // (uLimbF: a hand that hangs in the shade is lifted towards this brightness, so much: in the hall it would look like a red glove)
  uLimbP: { value: new THREE.Vector4(0.58, 0.47, 0.44, 1) }, uLimbQ: { value: new THREE.Vector4(1.04, 1.28, 1.55, 0.14) },          // ... and right under a lamp they keep their planes: the side away from the key deep and red, the side towards it peach (w: how much of this; how much one plane differs from the next)
  uLimbL: { value: new THREE.Vector3(0.98, 0.9, 0.82) },      // hands in the shade are orange-red, never brown (p3, p5): [the tint of their dark side, the blood that glows in it], how much darker they are from below
  uFilmS: { value: new THREE.Vector4(-0.55, 0.8, 0.34, 1.5) }, uFilmP: { value: new THREE.Vector4(-0.25, 0.8, 0.26, 3.4) },      // how the key falls on things (S) and on people (P): [from, to (cosines), light left on the far side, light on the near side]
};
{ const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('knee'); if (q) LF.uKnee.value.fromArray(q.split(',').map(Number)); }      // (?knee=1.7,1.5)
{ const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lf'); if (q) { const v = q.split(',').map(Number); ['uLfGain', 'uFill', 'uPunch', 'uViol', 'uLfLift'].forEach((k, i) => { if (v[i] >= 0) LF[k].value = v[i]; }); } }      // (?lf=gain,fill,punch,violet: to try things)
if (typeof window !== 'undefined') window.__LF = LF;          // (for trials: tools/lab)
export const GLSL_VERT_PARS = /* glsl */`
uniform highp sampler3D uLfA; uniform highp sampler3D uLfB; uniform highp sampler3D uLfC; uniform vec3 uLfLo; uniform vec3 uLfInv; uniform vec3 uLfN; uniform float uLfGain; uniform float uLfLift;
centroid varying vec3 vL0; centroid varying vec3 vLR; centroid varying vec3 vLG; centroid varying vec3 vLB; varying float vLh; uniform float uFloorY;
${GLSL_DEC}
void lfSample(vec3 wp) { vLh = wp.y - uFloorY;
  vec3 q = (clamp((wp - uLfLo) * uLfInv, 0.0, 1.0) * (uLfN - 1.0) + 0.5) / uLfN;
  vec4 a = texture(uLfA, q), b = texture(uLfB, q), c = texture(uLfC, q);
  vL0 = lfDec(a.rgb) * uLfGain; float l0 = max(dot(vL0, vec3(0.3, 0.59, 0.11)), 1e-3); vL0 *= 1.0 + uLfLift * exp(-l0 / max(uLfLift, 1e-4)) / l0; vLR = vec3(a.a, b.r, b.g) * 2.0 - 1.0; vLG = vec3(b.b, b.a, c.r) * 2.0 - 1.0; vLB = c.gba * 2.0 - 1.0;
}`;
/** put this after #include <project_vertex> */
export const GLSL_VERT_SAMPLE = `
{ vec4 lwp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  lwp = instanceMatrix * lwp;
  #endif
  lfSample((modelMatrix * lwp).xyz); }`;
export const GLSL_FRAG_PARS = /* glsl */`
uniform vec4 uSetDark; uniform vec3 uTeal;
/** a white tablecloth under orange lamps is salmon and rose, never yellow (art/targets/p1, p2): the light on it is pulled to that hue, and it stays darker than the lamps' own white. kind 9 = cloth */
uniform vec4 uLinen;
vec3 lfLinen(vec3 E, vec3 alb, float kind) { float w = (1.0 - step(0.5, abs(kind - 9.0))) * smoothstep(0.24, 0.4, alb.g / max(alb.r, 1e-3)) * smoothstep(0.02, 0.07, dot(alb, vec3(0.3, 0.59, 0.11))) * 0.95, ye = dot(E, vec3(0.3, 0.59, 0.11)); ye = ye > 0.5 ? 0.5 + 0.32 * (1.0 - exp(-(ye - 0.5) / 0.32)) : ye; return mix(E, pow(max(ye, 1e-4), uLinen.w) * uLinen.rgb * mix(vec3(1.0), vec3(1.15, 1.32, 1.12), smoothstep(0.45, 1.3, ye)), w); }
vec3 lfOchre(vec3 alb, vec3 E) { float r = max(alb.r, 1e-3), y = clamp((min(alb.r, alb.g) - alb.b) / r, 0.0, 1.0) * smoothstep(0.42, 0.66, alb.g / r) * (1.0 - smoothstep(1.02, 1.2, alb.g / r)), cool = clamp(E.b / max(E.r, 1e-4) - 0.5, 0.0, 1.0); return E * vec3(1.0 + 0.12 * y * cool, 1.0 - 0.42 * y * cool, 1.0); }      // yellow in a cool shade goes to ochre, never to olive (lemons, cheese, straw)
uniform vec4 uFloorC; uniform vec3 uAmb; uniform vec2 uKnee; uniform float uShK; uniform vec4 uFlP; uniform vec3 uFlC; uniform vec4 uCop; uniform vec4 uSteel; uniform float uSpecK; uniform vec2 uCap; uniform vec3 uKeyW;
vec3 lfKnee(vec3 e) { float l = max(max(e.r, e.g), max(e.b, 1e-4)), d = l - uKnee.x; return d > 0.0 ? e * ((uKnee.x + d / (1.0 + d / uKnee.y)) / l) : e; }
float lfShadow() {
  #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 )
    DirectionalLightShadow ds = directionalLightShadows[ 0 ];
    return receiveShadow ? getShadow( directionalShadowMap[ 0 ], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
  #else
    return 1.0;
  #endif
}
/** the room as polished metal sees it: a dark room, one side of it glowing with lamplight, a cool window on another, the red floor below - and the lamps themselves as tall crisp streaks (r: world space, ro: roughness) */
vec3 lfRoom(vec3 r, float ro) {
  float h = r.y, az = atan(r.z, r.x), s = clamp(1.0 / (ro * ro + 0.01), 4.0, 34.0), w = 0.12 + ro * 0.35;
  vec3 c = mix(uFloorC.rgb * (0.26 + 0.22 * smoothstep(0.2, 0.9, 0.5 + 0.5 * cos(az * 5.0 + h * 9.0))), vec3(0.24, 0.12, 0.09), smoothstep(-0.7, 0.05, h)); c = mix(c, vec3(0.07, 0.045, 0.06), smoothstep(0.12, 0.7, h));
  float a1 = 0.5 + 0.5 * cos(az - 0.55), a2 = 0.5 + 0.5 * cos(az * 2.0 - 4.3), band = exp(-(h - 0.05) * (h - 0.05) * 3.2);
  c += vec3(1.25, 0.66, 0.36) * a1 * a1 * a1 * band + vec3(0.62, 0.62, 0.92) * pow(a2, 9.0) * exp(-(h - 0.18) * (h - 0.18) * 5.0);
  float g = pow(0.5 + 0.5 * cos(az * 3.0 + 1.3), s) * exp(-pow((h - 0.2) / (w + 0.22), 2.0)) + 0.7 * pow(0.5 + 0.5 * cos(az * 2.0 - 0.9), s) * exp(-pow((h - 0.62) / w, 2.0));
  return c + vec3(3.6, 2.7, 1.8) * g; }
/** old silver held up under the lamps, seen from the floor (p1): what looks up at the ceiling catches the chandeliers in broad pale planes beside dark ones; copper keeps its own deep fire */
vec3 lfSilver(vec3 r, vec3 alb, float me) { float hi = max(alb.r, max(alb.g, alb.b)), w = me * smoothstep(0.05, 0.16, hi) * (1.0 - smoothstep(0.3, 0.6, 1.0 - min(alb.r, min(alb.g, alb.b)) / max(hi, 1e-3))) * smoothstep(-0.15, 0.5, r.y), az = atan(r.z, r.x); return w * (1.0 + 1.2 * (1.0 - smoothstep(0.1, 0.5, hi))) * mix(vec3(0.17, 0.10, 0.11), mix(vec3(0.82, 0.52, 0.36), vec3(0.52, 0.47, 0.60), 0.5 + 0.5 * cos(az + 2.2)), smoothstep(-0.25, 0.75, cos(az * 2.0 + 0.6) + 0.35 * cos(r.y * 7.0))); }
/** polished steel and silver as they are painted in art/targets/p1 (the waiter's cloche): every plane mirrors ONE thing of the room - the red floor, dark wood, the wall in the lamps' light, the blue window, a lamp */
vec3 lfSteel(vec3 r) {
  float az = atan(r.z, r.x), h = r.y, a = cos(az * 2.0 + 0.9) * 0.6 + cos(az * 3.0 - 1.7) * 0.5;
  vec3 wall = mix(vec3(0.085, 0.034, 0.038), vec3(0.34, 0.27, 0.40), smoothstep(-0.2, 0.6, a)); wall = mix(wall, vec3(0.95, 0.44, 0.20), 0.85 * smoothstep(0.45, 0.95, cos(az - 0.5)));
  vec3 flo = mix(vec3(0.20, 0.045, 0.03), vec3(0.62, 0.20, 0.09), smoothstep(-0.2, 0.9, cos(az * 3.0 + h * 5.0)));
  vec3 cei = mix(vec3(0.052, 0.027, 0.036), vec3(0.42, 0.38, 0.56), smoothstep(0.05, 0.95, cos(az * 3.0 - 2.2 + h * 4.0)) * (1.0 - 0.5 * smoothstep(0.85, 1.0, h)));
  vec3 c = mix(flo, wall, smoothstep(-0.24, 0.02, h)); c = mix(c, cei, smoothstep(0.2, 0.46, h));
  return c + vec3(2.6, 1.9, 1.15) * (pow(max(dot(r, vec3(-0.50, 0.62, 0.604)), 0.0), 60.0) + 0.7 * pow(max(dot(r, vec3(0.62, 0.70, -0.354)), 0.0), 90.0) + 0.8 * pow(max(dot(r, vec3(0.80, 0.30, 0.52)), 0.0), 120.0)); }
/** how far a metal is silver or steel (1), not copper, brass or gilt (0), and not black iron (kind 6) */
float lfIsSteel(vec3 alb, float me, float kind) { float hi = max(alb.r, max(alb.g, alb.b)), lo = min(alb.r, min(alb.g, alb.b)); return smoothstep(0.45, 0.75, me) * smoothstep(0.58, 0.74, lo / max(hi, 1e-3)) * smoothstep(0.07, 0.16, hi) * step(0.5, abs(kind - 6.0)); }
/** the lights of polished metal, held below white */
vec3 lfCap(vec3 c, float me) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return l > uCap.x ? c * mix(1.0, (uCap.x + uCap.y * (1.0 - exp(-(l - uCap.x) / uCap.y))) / l, me) : c; }
/** copper as it is painted in the five pictures: planes of deep red-brown beside planes of fire, and what mirrors a lamp turns to peach (c: what the metal sends back) */
vec3 lfCopper(vec3 c, vec3 alb, float me) {
  float g = alb.g / max(alb.r, 1e-3), w = smoothstep(0.4, 0.8, me) * smoothstep(0.06, 0.14, alb.r) * (1.0 - smoothstep(0.46, 0.6, g)) * (1.0 - smoothstep(0.3, 0.45, alb.b / max(alb.r, 1e-3))); if (w < 0.01) return c;
  float l = dot(c, vec3(0.45, 0.45, 0.1)) + 1e-4, k = clamp(pow(l / uCop.x, uCop.y - 1.0), 0.3, 2.2), n = l * k; vec3 d = c * k;
  d = mix(d, n * vec3(1.5, 0.80, 0.34), uCop.z * smoothstep(uCop.w * 0.5, uCop.w * 2.0, n)); return mix(c, d, w); }
vec3 lfFlare(vec3 p, vec3 n) { vec3 d = uFlP.xyz - p; float r2 = dot(d, d); return uFlC * max(0.0, dot(n, d) / sqrt(r2 + 1e-4) * 0.8 + 0.2) / (1.0 + r2 * uFlP.w); }`;
/** the probes, seen by a normal (world space): what a white surface turned that way sends back. keyD / keyC: where most of the light comes from, and what it brings to a surface that faces it */
export const GLSL_PROBE = /* glsl */`
centroid varying vec3 vL0; centroid varying vec3 vLR; centroid varying vec3 vLG; centroid varying vec3 vLB; uniform float uPunch; uniform float uFill; uniform float uViol; uniform float uBounce; uniform vec4 uHero; uniform vec3 uHeroK; uniform vec4 uCard; uniform vec2 uCardF; uniform vec3 uCardK; uniform vec3 uFilmK; uniform vec3 uFilmR; uniform vec4 uLea; uniform vec4 uFilm; uniform vec3 uFilmC; uniform vec4 uFilmS; uniform vec4 uFilmP; uniform vec4 uClothD; uniform vec4 uSkinD; uniform vec2 uLin; uniform vec4 uLinP; uniform vec4 uCloP; uniform vec4 uHairC; uniform vec4 uHairD; uniform float uGreyH; uniform vec3 uClothW; uniform vec4 uSkinC; uniform vec4 uSkinH; uniform vec4 uCrim; uniform vec3 uCrimT; uniform vec4 uDarkC; uniform vec4 uBurn; uniform vec3 uCloth; uniform vec4 uWhiteK; uniform vec4 uClose; uniform vec4 uLimb; uniform vec4 uLimbD; uniform float uLimbU; uniform vec2 uLimbF; uniform vec4 uLimbP; uniform vec4 uLimbQ; uniform vec3 uLimbL; uniform vec4 uAdapt; uniform vec4 uPale; uniform vec4 uDeep; uniform vec2 uDarkL; uniform float uWhite; varying float vLh;
float lfFront = 1.0;          // (0: one looks at the inside of a surface)
float lfCh(float l0, vec3 r, vec3 n) { float l = clamp(length(r), 1e-4, 1.0), k = min(l * uPunch, 0.95), q = 0.5 + 0.5 * dot(r, n) / l, p = 1.0 + 2.0 * k, a = (1.0 - k) / (1.0 + k); return l0 * (a + (1.0 - a) * (p + 1.0) * pow(clamp(q, 0.0, 1.0), p)); }
vec3 lfE(vec3 n) { return vec3(lfCh(vL0.r, vLR, n), lfCh(vL0.g, vLG, n), lfCh(vL0.b, vLB, n)); }
void lfKey(out vec3 keyD, out vec3 keyC) { vec3 w = vL0 * vec3(0.3, 0.59, 0.11), rl = (vLR * w.r + vLG * w.g + vLB * w.b) / max(w.r + w.g + w.b, 1e-5); float k = min(length(rl), 1.0); keyD = rl / max(k, 1e-4); keyC = vL0 * 4.0 * k; }`;
const LIGHTS = ['lights_physical_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end'];
/** takes three's own lights out of a standard material's shader */
export const noSceneLights = (f) => LIGHTS.reduce((q, k) => q.replace('#include <' + k + '>', ''), f)
  .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb = max(mix(vec3(0.0), gl_FragColor.rgb, lessThan(abs(gl_FragColor.rgb), vec3(200.0))), vec3(0.0));');      // (a sample at the edge of a triangle can come out broken: one such in a soft-focus shot is a white blot)
/** Lights a standard material (not a clear-coated one) with the probes of the place, the one moving shadow and the reflections of the room.
 *  o.ao: GLSL float, how open the place on the surface is; o.paint: GLSL run with E (light arriving), alb, wn (world normal), wv (to the eye), ndv, sh (shadow), keyD, keyC, L0 before it is used;
 *  o.film: GLSL float, how much of the film's own lamps (0..1); o.gain: 1 for people: they get the gain of uFilm.z
 *  o.belly: GLSL float: a low animal takes the floor's light on its belly only, this much of it
 *  o.after: GLSL run at the end (adds to reflectedLight); o.gloss: GLSL float, how much of the reflections stays; o.fill: GLSL float */
export function probeLit(sh, o = {}) {
  // the floor's own light from below (p1: the waiter's trousers are red-brown to the knee)
  const floor = `E += (0.35 + L0) * (0.5 + 0.85 * form) * uFloorC.rgb * exp(-max(vLh, 0.0) / uFloorC.w) * (1.0 - smoothstep(-0.9, ${o.belly ? '0.1' : '0.85'}, wn.y)) * (1.0 - me)${o.belly ? ' * ' + o.belly : ''};`;
  Object.assign(sh.uniforms, LF);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_VERT_PARS).replace('#include <project_vertex>', '#include <project_vertex>' + GLSL_VERT_SAMPLE);
  sh.fragmentShader = noSceneLights(sh.fragmentShader).replace('#include <common>', '#include <common>\n' + GLSL_PROBE).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + GLSL_FRAG_PARS)
    .replace('#include <aomap_fragment>', `{
  vec3 vd = normalize(vViewPosition), alb = diffuseColor.rgb; float ndv = clamp(dot(normal, vd), 0.0, 1.0), me = metalnessFactor, ao = ${o.ao || '1.0'}, sh = lfShadow();
  vec3 wn = (vec4(normal, 0.0) * viewMatrix).xyz, wv = (vec4(vd, 0.0) * viewMatrix).xyz, keyD, keyC; lfKey(keyD, keyC);
  float L0 = dot(vL0, vec3(0.3, 0.59, 0.11)), ndl = dot(wn, keyD);
  float edge = smoothstep(0.03, 0.24, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), vd))) * lfFront;          // (0 on a facet seen edge-on: a sliver no wider than a pixel - lit by the rim lamp it would draw dotted white lines along every outline)
  vec3 E = lfE(wn); E *= 1.0 - uShK * clamp(ndl * 1.4 + 0.2, 0.0, 1.0) * (1.0 - sh);
  vec4 fs = ${o.gain ? 'uFilmP' : 'uFilmS'}; float form = smoothstep(fs.x, fs.y, dot(wn, ${o.front ? `normalize(uFilmK + wv * (${o.front}))` : 'uFilmK'})); E *= mix(1.0, uFilm.z, ${o.gain || '0.0'}) * mix(1.0, mix(fs.z, fs.w, form) * (1.0 - 0.25 * (1.0 - sh) * form), uFilm.x * (${o.film || '1.0'}));
  float lit = smoothstep(0.25, 1.5, dot(E, vec3(0.3, 0.59, 0.11)) / max(L0, 1e-4));
  E *= mix(mix(vec3(1.0), vec3(0.84, 0.88, 1.22), uViol), vec3(1.0), lit);                        // away from the light the colour falls towards blue-violet, never grey
  E += vL0 * uFill * (${o.fill || '1.0'}) * ndv * ndv + uAmb + lfFlare(-vViewPosition, normal);
  ${o.star ? `E += (vL0 + 0.03) * uHero.rgb * ${o.star} * smoothstep(uHero.w, 0.95, dot(wn, uHeroK)); { float crd = ${o.card || o.star} * smoothstep(uCard.w, 0.95, dot(wn, uCardK)); E += (vL0 + 0.03) * uCard.rgb * crd * (1.0 - smoothstep(uCardF.x, uCardF.y, dot(E, vec3(0.3, 0.59, 0.11)) / (L0 + 0.03))); }` : ''}
  ${o.belly ? '' : floor}
  E = lfKnee(E) * mix(vec3(0.42, 0.38, 0.52), vec3(1.0), ao); keyC = lfKnee(keyC * 0.4) * 2.5;
  ${o.white ? `{ // white china is light in any shade: one sees it coming; and never burnt out: cream and sugar are painted in peach and lavender, only their lit edge is white (art/targets/p4: the chef's coat)
    float wht = ${o.white} * smoothstep(0.36, 0.72, dot(alb, vec3(0.3, 0.59, 0.11))) * (1.0 - me); E += vec3(1.0, 0.93, 0.9) * uWhite * wht; float ye = dot(E, vec3(0.3, 0.59, 0.11));
    if (ye > uWhiteK.x) E *= mix(1.0, (uWhiteK.x + uWhiteK.y * (1.0 - exp(-(ye - uWhiteK.x) / uWhiteK.y))) / ye, wht); float wf = smoothstep(-0.25, 0.9, dot(wn, uFilmK)); E *= mix(vec3(1.0), mix(vec3(0.86, 0.78, 1.12) * uWhiteK.w, vec3(1.12, 1.03, 0.90), wf), wht * uWhiteK.z); }` : ''}
  ${o.paint || ''}
  ${o.belly ? floor : ''}
  float stl = lfIsSteel(alb, me, ${o.kind || '0.0'}); reflectedLight.indirectDiffuse += alb * (1.0 - me) * (1.0 - stl) * lfOchre(alb, E);
  vec3 F0 = mix(vec3(0.04), alb, me), F = F0 + (max(vec3(1.0 - roughnessFactor), F0) - F0) * pow(1.0 - ndv, 5.0) * edge, env = vec3(0.0); float lE = dot(E, vec3(0.3, 0.59, 0.11));
  #if defined( USE_ENVMAP )
    env = getIBLRadiance(vd, normal, roughnessFactor);
  #endif
  if (me > 0.02) { vec3 rw = (vec4(reflect(-vd, normal), 0.0) * viewMatrix).xyz; env = mix(mix(env, lfRoom(rw, roughnessFactor), me * 0.85) + lfSilver(rw, alb, me), lfSteel(rw) * uSteel.x, stl); }
  float gl = ${o.gloss || '1.0'}, skS = uSteel.y + uSteel.z * min(lE, 1.2);
  { vec3 h = normalize(keyD + wv); float a2 = max(roughnessFactor * roughnessFactor, 0.02); a2 *= a2; float nh = clamp(dot(wn, h), 0.0, 1.0), dd = nh * nh * (a2 - 1.0) + 1.0; env += keyC * min(a2 / (dd * dd), 14.0) * 0.18 * clamp(ndl * 3.0, 0.0, 1.0) * sh * (1.0 - 0.75 * stl) / mix(clamp(lE * uSpecK, 0.03, 1.6), skS, stl); }          // the glint of the strongest light itself
  reflectedLight.indirectSpecular += lfCap(lfCopper(env * F * gl * ao * mix(clamp(max(lE, me * 0.42) * uSpecK, 0.03, 1.6), skS, stl) + alb * me * E * mix(0.35, uSteel.w, stl), alb, me), me);          // (polished metal mirrors the whole room: it never goes black because the air round it is dark)
  { float fr = smoothstep(0.42, 0.95, 1.0 - ndv) * smoothstep(0.05, 0.75, dot(wn, uFilmR)) * edge; reflectedLight.directDiffuse += (alb * 0.8 + 0.035) * uFilmC * fr * uFilm.y * (0.5 + 1.6 * min(L0, 1.0)) * mix(0.35, 1.0, ao) * (1.0 - 0.8 * stl) * (1.0 - 0.55 * me) * (${o.film || '1.0'}) * (${o.rim || '1.0'}); }
  ${o.after || ''}
}`);
}

// ================================================================================================ the files
/** all baked light, by place: { meshes: { 'set:name': {n, tri, data} }, maps: [...], probe } */
export const LIGHT = { places: {}, now: null };

/** one place's file (tools/light/pack.mjs): gzip( u32 length, json, bytes ) */
export async function loadLight(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('no light ' + url);
  let bytes; if (url.split('?')[0].endsWith('.txt')) { const t = atob((await res.text()).trim()); bytes = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) bytes[i] = t.charCodeAt(i); } else bytes = new Uint8Array(await res.arrayBuffer());      // (.txt: base64, for a host that only serves text)
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);
  const jl = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + jl))), base = 4 + jl;
  /** 4 planes (g, r - g, b - g, key), each stored as differences */
  const planes = (off, n, row = 0) => {
    const out = new Uint8Array(n * 4), src = bytes.subarray(base + off, base + off + n * 4), pl = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
    for (let c = 0; c < 4; c++) { const s = c * n, d = pl[c]; if (row) for (let i = 0; i < n; i++) { const a = i % row ? d[i - 1] : 0, b = i >= row ? d[i - row] : 0; d[i] = src[s + i] + (i % row ? (i >= row ? (a + b) >> 1 : a) : b); } else { let p = 0; for (let i = 0; i < n; i++) d[i] = p = (src[s + i] + p) & 255; } }
    for (let i = 0; i < n; i++) { const g = pl[0][i]; out[i * 4 + 1] = g; out[i * 4] = pl[1][i] + g; out[i * 4 + 2] = pl[2][i] + g; out[i * 4 + 3] = pl[3][i]; }
    return out;
  };
  const pl = { name: meta.name, meshes: {}, maps: [], probe: null };
  for (const [k, m] of Object.entries(meta.meshes)) pl.meshes[k] = { n: m.n, tri: m.tri, get data() { return planes(m.off, m.count); } };
  for (const m of meta.maps) { const t = new THREE.DataTexture(planes(m.off, m.w * m.h, m.w), m.w, m.h, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; pl.maps.push({ ...m, tex: t }); }
  if (meta.probe) { const p = meta.probe, n = p.n[0] * p.n[1] * p.n[2], A = planes(p.off, n), B = planes(p.off + n * 4, n), C = planes(p.off + n * 8, n); pl.probe = { lo: p.lo, hi: p.hi, n: p.n, A, B, C, tex: [A, B, C].map((d) => tex3(d, ...p.n)) }; }
  LIGHT.places[meta.name] = pl; return pl;
}
/** light everything that moves with this place's probes */
const ACTORS = { kitchen: [0.24, 0.16], dining: [0.28, 0.2], alley: [0.2, 0.2] };      // (how much light the people get in the dark, and from the lens)
/** how skin and linen take the light, place by place: by the hall's hundred candles a face is salmon and orange, never cream, a tablecloth old rose, and every coat has its one bright edge (art/targets/p1, p2) */
export const PEOPLE_AT = {
  any: { uHero: [1.1, 0.72, 0.45, 0.2], uLinP: [1.42, 0.61, 0.34, 0.97], uPale: [1.1, 1.4, 1.5, 0.6], uSkinC: [1.0, 1.0, 0.82, 0.8], uSkinH: [0.9, 0.992, 0.36, 0.2], uCrim: [1, 0, 0, 1], uCrimT: [1, 1, 1], uDeep: [1.08, 0.75, 0.68, 0.37], uAdapt: [0.45, 0.6, 0.6, 1.1], uLinen: [1.12, 0.63, 0.66, 0.78], uFilm: [0.9, 1.5, 0.6, 0.8], uLimbF: [0.7, 0], uLimbD: [1.22, 0.62, 0.48, 0.1], uLimbP: [0.58, 0.47, 0.44, 1] },
  dining: { uHero: [1.1, 0.72, 0.45, 0.2], uLinP: [1.14, 0.72, 0.62, 0.85], uPale: [0.98, 0.90, 0.86, 0.6], uSkinC: [0.86, 0.76, 0.66, 0.85], uSkinH: [0.9, 0.992, 0.2, 0.2], uCrim: [1, 0, 0, 1], uCrimT: [1, 1, 1], uDeep: [1.0, 0.74, 0.68, 0.37], uAdapt: [0.38, 0.75, 0.75, 1.3], uLinen: [1.10, 0.57, 0.53, 0.92], uFilm: [1.6, 2.8, 0.6, 0.8], uLimbF: [0.9, 0.58], uLimbD: [1.02, 0.8, 0.8, 0.02], uLimbP: [0.7, 0.62, 0.6, 0.6] },
  now: null,
};
PEOPLE_AT.alley = { ...PEOPLE_AT.any, uCrim: [0.46, 0.7, 0.3, 1.4], uCrimT: [1, 1.8, 0.72], uHero: [0.95, 0.68, 0.48, 0.05], uLinP: [1.14, 0.72, 0.62, 0.85] };          // (by night his lamp is half as strong)
export function useProbes(name) {
  if (ACTORS[name] && !(typeof location !== 'undefined' && location.search.includes('lf='))) { LF.uLfLift.value = ACTORS[name][0]; LF.uFill.value = ACTORS[name][1]; }
  if (name === 'alley') LF.uBurn.value.set(0.08, 0.2, 0.22, 0.9); else LF.uBurn.value.set(0.5, 0.5, 0.26, name === 'kitchen' ? 0.75 : 0.4);          // (a white shirt under the moon is lavender: art/targets/p3)
  { const o = PEOPLE_AT[name] || PEOPLE_AT.any; if (o !== PEOPLE_AT.now) { PEOPLE_AT.now = o; for (const k in o) LF[k].value.set(...o[k]); } }
  const p = LIGHT.places[name]?.probe; if (LIGHT.now === name || !p) return !!p; LIGHT.now = name;
  LF.uLfA.value = p.tex[0]; LF.uLfB.value = p.tex[1]; LF.uLfC.value = p.tex[2]; LF.uLfLo.value.fromArray(p.lo); LF.uLfInv.value.set(1 / (p.hi[0] - p.lo[0]), 1 / (p.hi[1] - p.lo[1]), 1 / (p.hi[2] - p.lo[2])); LF.uLfN.value.fromArray(p.n);
  return true;
}
const _s = new Float32Array(12);
/** the same reading on the CPU: out = { l: [r,g,b] average light, d: [x,y,z] where most of it comes from, k: how much of it comes from there (0..1) } */
export function probeAt(x, y, z, out) {
  const p = LIGHT.places[LIGHT.now]?.probe; if (!p) { out.l[0] = out.l[1] = out.l[2] = 0.35; out.d[0] = -0.4; out.d[1] = 0.85; out.d[2] = 0.3; out.k = 0.5; return out; }
  const N = p.n, f = (v, a) => Math.min(N[a] - 1.001, Math.max(0, (v - p.lo[a]) / (p.hi[a] - p.lo[a]) * (N[a] - 1))), fx = f(x, 0), fy = f(y, 1), fz = f(z, 2), ix = fx | 0, iy = fy | 0, iz = fz | 0, tx = fx - ix, ty = fy - iy, tz = fz - iz;
  _s.fill(0);
  for (let c = 0; c < 8; c++) {
    const a = c & 1, b = (c >> 1) & 1, d = c >> 2, w = (a ? tx : 1 - tx) * (b ? ty : 1 - ty) * (d ? tz : 1 - tz); if (w <= 0) continue;
    const i = (Math.min(N[0] - 1, ix + a) + N[0] * (Math.min(N[1] - 1, iy + b) + N[1] * Math.min(N[2] - 1, iz + d))) * 4;
    for (let q = 0; q < 4; q++) { _s[q] += p.A[i + q] * w; _s[4 + q] += p.B[i + q] * w; _s[8 + q] += p.C[i + q] * w; }
  }
  const l = out.l; for (let q = 0; q < 3; q++) l[q] = dec(_s[q]);
  const wr = l[0] * 0.3, wg = l[1] * 0.59, wb = l[2] * 0.11, W = wr + wg + wb || 1, s = (q) => _s[q] / 127.5 - 1, D = out.d;
  D[0] = (s(3) * wr + s(6) * wg + s(9) * wb) / W; D[1] = (s(4) * wr + s(7) * wg + s(10) * wb) / W; D[2] = (s(5) * wr + s(8) * wg + s(11) * wb) / W;
  const k = Math.hypot(D[0], D[1], D[2]) || 1e-4; D[0] /= k; D[1] /= k; D[2] /= k; out.k = Math.min(1, k); return out;
}
