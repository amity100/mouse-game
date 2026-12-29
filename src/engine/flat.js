// ONE WALK A PICTURE. three.js goes through the whole tree of things for every pass - the floor's mirror, the shadows, the picture - and one person is a hundred bones: a thousand steps, three times
// over. Here the tree is walked once, what can be drawn is written down, and the passes get those lists. On the way a pass is spared what nobody would find in it:
//   the mirror    what neither stands near the floor nor is large (only the lowest few units ever show in the tiles; lamps, flames and the room itself have lists of their own and always stay)
//   the shadows   what has hung still above everybody's heads for a while (its shade lies on the wall behind it), and people who stand outside the square the shadow light looks at
// Everything is put back as it was when the picture is done: nobody else has to know.
import * as THREE from 'three';
import { FLOOR } from '../look/floor.js';

/** the number of the picture that is being drawn; 0: none */
export const PIC = { n: 0 }; let pics = 0;
/** a skeleton is worked out and sent once a picture, however many passes it is drawn in (three.js: once for every pass) */
export function once(sk) { const up = sk.update; let pic = 0; sk.update = function () { if (PIC.n && pic === PIC.n) return; pic = PIC.n; up.call(this); }; return sk; }

/** IN THE SHADOWS A COARSER MODEL DOES: a person or the rat throws the shade of its next level of detail. three.js asks a thing for its shape by name in every pass; while the shadows are
 *  drawn (`SHADE.on`) such a mesh answers with the other one (`cheap()`: the mesh whose shape it borrows, or null; both hang on the same skeleton) */
export const SHADE = { on: false, own: typeof location !== 'undefined' && /[?&]ownshade/.test(location.search) };
export function shadeOf(mesh, cheap) { let g = mesh.geometry; Object.defineProperty(mesh, 'geometry', { configurable: true, enumerable: true, get() { if (SHADE.on && !SHADE.own) { const c = cheap(); if (c) return c; } return g; }, set(v) { g = v; } }); return mesh; }
export function shades(renderer) { const S = renderer.shadowMap, draw = S.render; S.render = function (...a) { SHADE.on = true; try { draw.apply(this, a); } finally { SHADE.on = false; } }; }
// Most points of a body hang on one bone or two: the bones that have no say in a point are not looked up (four reads from the table of bones each).
THREE.ShaderChunk.skinbase_vertex = /* glsl */`
#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x ), boneMatY = mat4( 0.0 ), boneMatZ = mat4( 0.0 ), boneMatW = mat4( 0.0 );
	if ( skinWeight.y > 0.0 ) boneMatY = getBoneMatrix( skinIndex.y );
	if ( skinWeight.z > 0.0 ) boneMatZ = getBoneMatrix( skinIndex.z );
	if ( skinWeight.w > 0.0 ) boneMatW = getBoneMatrix( skinIndex.w );
#endif
`;

const VIEW = [], MIRROR = [], KIDS = [], DARK = [], NONE = [], MIR = 1 << 3 /* MIRROR_LAYER, floor.js */, NOOP = () => {};
/** how high above the mirroring floor (units) a loose thing's foot may be to show in it; how small (its size by its distance); from what height on a thing at rest throws no shadow; how far away people show in the mirror */
export const SPARE = { on: true, edge: true, low: 8, small: 0.03, high: 14.5, folk: 90, rest: 12 };
if (typeof window !== 'undefined') { window.__SPARE = SPARE; window.__SHADE = SHADE; }
let ex = 0, ey = 0, ez = 0, light = null, half = 0; const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Vector3(), B = new Float64Array(3) /* its foot's height, its distance squared, its size squared */;

/** the edges of the picture: left, right, bottom, top, and the lens itself (planes, inwards) */
const EDGE = new Float64Array(20), SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]], _P = new THREE.Matrix4();
/** where a loose thing is: its foot, its distance from the lens, its size */
function measure(o) {
  const g = o.geometry, e = o.matrixWorld.elements; if (!g.boundingBox) { if (!g.attributes.position?.array) return false; g.computeBoundingBox(); }
  const b = g.boundingBox, x = (b.min.x + b.max.x) / 2, y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2, hx = b.max.x - x, hy = b.max.y - y, hz = b.max.z - z;
  const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14], s = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], dx = wx - ex, dy = wy - ey, dz = wz - ez;
  B[0] = wy - Math.abs(e[1]) * hx - Math.abs(e[5]) * hy - Math.abs(e[9]) * hz; B[1] = dx * dx + dy * dy + dz * dz; B[2] = (hx * hx + hy * hy + hz * hz) * s; return true;
}
/** outside the square of the shadow light? (a person's root: the middle is thirteen units up) */
function outside(o) { if (!light) return false; const e = o.matrixWorld.elements, x = e[12] - C.x, y = e[13] + 13 - C.y, z = e[14] - C.z, far = half + 17; return Math.abs(x * X.x + y * X.y + z * X.z) > far || Math.abs(x * Y.x + y * Y.y + z * Y.z) > far; }
function square(l) {
  light = l; const p = l.matrixWorld.elements, t = l.target.matrixWorld.elements; Z.set(p[12] - t[12], p[13] - t[13], p[14] - t[14]).normalize(); X.set(Z.z, 0, -Z.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); C.set(t[12], t[13], t[14]); half = l.shadow.camera.right;
}
function walk(o) {
  if (!o.visible) return; const c = o.children, n = c.length;
  if (o.isMesh || o.isPoints || o.isSprite || o.isLine) {
    const m = o.layers.mask; let see = (m & 1) > 0, mir = (m & MIR) > 0, dark = false;
    if (o.isInstancedMesh) { if (o.count === 0) see = mir = false; else if (o.userData.dry) mir = false; }
    else if (SPARE.on && (see || mir)) {
      if (o.isSkinnedMesh) { if (o.userData.level !== undefined) { const e = o.matrixWorld.elements, h = o.userData.body; if (h && SPARE.edge) { if (h.asked !== PIC.n) { h.asked = PIC.n; h.away = h.outside(EDGE); h.gone = h.outside(EDGE, FLOOR.planeY); } if (h.gone) mir = false; } else if (h) h.away = false; if (mir && (e[12] - ex) ** 2 + (e[14] - ez) ** 2 > SPARE.folk ** 2) mir = false; if (see && o.castShadow && outside(o)) dark = true; if (see && h?.away && (dark || !o.castShadow)) see = false; } }
      else if (o.userData.loose === undefined) o.userData.loose = o.isMesh && !o.userData.set && !o.userData.floor && !o.userData.mirrorOnly && !o.material.transparent && !o.material.isShaderMaterial && o.frustumCulled;
      if (o.userData.loose && measure(o)) {
        if (mir && (o.userData.dry || B[0] > FLOOR.planeY + SPARE.low || B[2] < SPARE.small * SPARE.small * B[1])) mir = false;
        if (see && o.castShadow) { const e = o.matrixWorld.elements, k = e[12] + e[13] * 3 + e[14] * 7 + e[0] * 11 + e[5] * 13 + e[6] * 17; if (Math.abs(k - (o.userData.was ?? 1e9)) > 1e-4) { o.userData.was = k; o.userData.rest = 0; } else if (++o.userData.rest > SPARE.rest && B[0] > FLOOR.planeY + SPARE.high) dark = true; }
      }
    }
    if (see) VIEW.push(o); if (mir) MIRROR.push(o); if (dark) DARK.push(o); if (n && (see || mir)) KIDS.push(o, c);
  } else if (o.isLight) { if (o.layers.mask & 1) VIEW.push(o); if (o.layers.mask & MIR) MIRROR.push(o); if (o.castShadow && o.isDirectionalLight && light !== o) square(o); if (n) KIDS.push(o, c); }
  for (let i = 0; i < n; i++) walk(c[i]);
}

/** draws a picture: `mirror()` and `main()` do the two passes, each finds the scene holding only what it is to draw. (All places have been worked out before: gfx.js, place) */
export function flat(renderer, scene, camera, mirror, main) {
  const e = camera.matrixWorld.elements, kids = scene.children, hook = scene.onBeforeRender; ex = e[12]; ey = e[13]; ez = e[14]; if (light) square(light);
  _P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); { const m = _P.elements; for (let k = 0; k < 5; k++) { const r = SIDES[k], s = r[1], a = m[3] + s * m[r[0]], b = m[7] + s * m[r[0] + 4], c = m[11] + s * m[r[0] + 8], d = m[15] + s * m[r[0] + 12], l = 1 / Math.hypot(a, b, c); EDGE[k * 4] = a * l; EDGE[k * 4 + 1] = b * l; EDGE[k * 4 + 2] = c * l; EDGE[k * 4 + 3] = d * l; } }
  PIC.n = ++pics; VIEW.length = MIRROR.length = KIDS.length = DARK.length = 0;
  try {
    hook.call(scene, renderer, scene, camera, null); scene.onBeforeRender = NOOP;          // (people pick their models for this lens: src/world/human.js)
    for (let i = 0; i < kids.length; i++) walk(kids[i]);
    for (let i = 0; i < KIDS.length; i += 2) KIDS[i].children = NONE; for (let i = 0; i < DARK.length; i++) DARK[i].castShadow = false;
    scene.children = MIRROR; mirror(); scene.children = VIEW; main();
  } finally { scene.children = kids; scene.onBeforeRender = hook; for (let i = 0; i < KIDS.length; i += 2) KIDS[i].children = KIDS[i + 1]; for (let i = 0; i < DARK.length; i++) DARK[i].castShadow = true; PIC.n = 0; }
}
