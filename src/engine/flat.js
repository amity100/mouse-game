// ONE WALK A PICTURE. three.js goes through the whole tree of things for every pass - the floor's mirror, the shadows, the picture - and one person is a hundred bones: a thousand steps, three times
// over. Here the tree is walked once, what can be drawn is written down, and the passes get those lists. On the way a pass is spared what nobody would find in it:
//   the mirror    what neither stands near the floor nor is large (only the lowest few units ever show in the tiles; lamps, flames and the room itself have lists of their own and always stay)
//   the shadows   what has hung still above everybody's heads for a while (its shade lies on the wall behind it), and people who stand outside the square the shadow light looks at
// Everything is put back as it was when the picture is done: nobody else has to know.
import * as THREE from 'three';
import { FLOOR } from '../look/floor.js';
import { L } from '../world/layout.js';
import { zoneOf } from '../look/sight.js';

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
export const SPARE = { on: true, edge: true, runs: true, parts: true, gate: true, gaze: true, blind: true, clip: '', low: 8, small: 0.03, high: 14.5, folk: 90, rest: 12 };
if (typeof window !== 'undefined') { window.__SPARE = SPARE; SPARE.view = VIEW; window.__SHADE = SHADE; }
let ex = 0, ey = 0, ez = 0, light = null, half = 0; const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Vector3(), B = new Float64Array(6) /* its foot's height, its distance squared, its size squared, its middle */;

/** the edges of the picture: left, right, bottom, top, and the lens itself (planes, inwards) */
const EDGE = new Float64Array(20), SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]], _P = new THREE.Matrix4();
/** THE DOORWAY: with the lens in the corridor all there is to see of the kitchen is what shows through the arch between them (layout.js). `on`: is it so in this picture; the planes go through the lens and the arch's edges */
const GATE = new Float64Array(16), D = { on: false, z: L.room.z1, x0: L.door.x0 - 0.8, x1: L.door.x1 + 0.8, y1: L.door.h + 1.5 };
const SIDE2 = GATE.subarray(0, 8);
function gate() {
  const d = ez - D.z; D.on = SPARE.gate && d > 1.5 && ez < L.corr.z1 + 6 && ex > L.corr.x0 - 1 && ex < L.corr.x1 + 1 && ey > 0 && ey < L.corr.h; if (!D.on) return;
  const put = (o, x, y, z) => { const l = 1 / Math.hypot(x, y, z); GATE[o] = x * l; GATE[o + 1] = y * l; GATE[o + 2] = z * l; GATE[o + 3] = -(x * ex + y * ey + z * ez) * l; };
  put(0, d, 0, D.x0 - ex); put(4, -d, 0, ex - D.x1); put(8, 0, d, -ey); put(12, 0, -d, ey - D.y1);
}
/** a ball in the kitchen that does not show through the arch (n: how many of its edges count; in the mirror only the sides do) */
const shut = (x, y, z, r, n = 16) => { if (!D.on || z + r > D.z - 0.5) return false; for (let k = 0; k < n; k += 4) if (GATE[k] * x + GATE[k + 1] * y + GATE[k + 2] * z + GATE[k + 3] < -r) return true; return false; };
/** eyes look away from the lens: the head is before them */
const away = (o) => { const e = o.matrixWorld.elements, x = ex - e[12], y = ey - e[13], z = ez - e[14]; return e[8] * x + e[9] * y + e[10] * z < -0.4 * Math.sqrt((e[8] * e[8] + e[9] * e[9] + e[10] * e[10]) * (x * x + y * y + z * z)); };
/** where a loose thing is: its foot, its distance from the lens, its size */
function measure(o) {
  const g = o.geometry, e = o.matrixWorld.elements; if (!g.boundingBox) { if (!g.attributes.position?.array) return false; g.computeBoundingBox(); }
  const b = g.boundingBox, x = (b.min.x + b.max.x) / 2, y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2, hx = b.max.x - x, hy = b.max.y - y, hz = b.max.z - z;
  const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14], s = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], dx = wx - ex, dy = wy - ey, dz = wz - ez;
  B[0] = wy - Math.abs(e[1]) * hx - Math.abs(e[5]) * hy - Math.abs(e[9]) * hz; B[1] = dx * dx + dy * dy + dz * dz; B[2] = (hx * hx + hy * hy + hz * hz) * s; B[3] = wx; B[4] = wy; B[5] = wz; return true;
}
/** ONE DRAW FOR NEIGHBOURS: the pieces of a set's mesh (src/look/proxy.js, chunks) lie one behind the other in the same buffers. Those the lens sees are drawn in runs - one call for all that follow each other,
 *  a small piece in between that is not seen drawn along - because on a phone every call costs our side of the picture more than some hundred triangles cost the chip */
const ALONG = 1500 * 3;
function runs(o, cs, into = VIEW, looks = seen) {
  // (each part of the game has its own, shorter list of a mesh's triangles: what no lens sees there is not in it - proxy.js, sight.js)
  const z = o.userData.parts && SPARE.parts ? zoneOf(SPARE.clip) : -1, own = z < 0 ? null : o.userData.parts[z]; if (own?.none) return;
  const R = o.userData.runs ||= new Map(), n = cs.length, at = (i) => (own ? own.at[i] : cs[i].geometry.drawRange.start), len = (i) => (own ? own.n[i] : cs[i].geometry.drawRange.count); let a = -1, b = -1;
  const out = () => {
    if (a < 0) return; const key = ((own ? z + 1 : 0) * 64 + a) * 64 + b; let m = R.get(key);
    if (!m) {
      if (a === b && !own) m = cs[a]; else {
        const f = cs[a].geometry, q = new THREE.BufferGeometry(); for (const k in f.attributes) q.setAttribute(k, f.attributes[k]); if (own) q.setIndex(own.ix); q.setDrawRange(at(a), at(b) + len(b) - at(a));
        q.boundingBox = new THREE.Box3(); for (let i = a; i <= b; i++) q.boundingBox.union(cs[i].geometry.boundingBox); q.boundingSphere = q.boundingBox.getBoundingSphere(new THREE.Sphere());
        m = new THREE.Mesh(q, cs[a].material); m.name = o.name + '.' + a + '-' + b; m.receiveShadow = cs[a].receiveShadow; m.renderOrder = cs[a].renderOrder; m.layers.mask = cs[a].layers.mask; m.userData.set = cs[a].userData.set; m.matrixWorld = cs[a].matrixWorld; m.frustumCulled = false;
      }
      R.set(key, m);
    }
    into.push(m); a = -1;
  };
  for (let i = 0; i < n; i++) {
    if (!len(i) || !looks(cs[i])) continue;
    if (a >= 0 && at(i) - at(b) - len(b) > ALONG) out();
    if (a < 0) a = i; b = i;
  }
  out();
}
const shown = (c) => c.visible;      // (the pieces of what stands in the mirror: whoever made them says which are there)
function seen(c) { if (!c.visible) return false; const q = c.geometry.boundingSphere, m = c.matrixWorld.elements, p = q.center, x = m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12], y = m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13], z = m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14]; for (let k = 0; k < 20; k += 4) if (EDGE[k] * x + EDGE[k + 1] * y + EDGE[k + 2] * z + EDGE[k + 3] < -q.radius) return false;
  if (D.on) { const b = c.geometry.boundingBox; if (b.max.z < D.z - 0.5) for (let k = 0; k < 16; k += 4) if (GATE[k] * (GATE[k] > 0 ? b.max.x : b.min.x) + GATE[k + 1] * (GATE[k + 1] > 0 ? b.max.y : b.min.y) + GATE[k + 2] * (GATE[k + 2] > 0 ? b.max.z : b.min.z) + GATE[k + 3] < 0) return false; }
  return true; }
/** outside the square of the shadow light? (a person's root: the middle is thirteen units up) */
function outside(o) { if (!light) return false; const e = o.matrixWorld.elements, x = e[12] - C.x, y = e[13] + 13 - C.y, z = e[14] - C.z, far = half + 17; return Math.abs(x * X.x + y * X.y + z * X.z) > far || Math.abs(x * Y.x + y * Y.y + z * Y.z) > far; }
/** ...and a thing (measured just now) of radius r */
const aside = (r) => { if (!light) return true; const x = B[3] - C.x, y = B[4] - C.y, z = B[5] - C.z, far = half + r; return Math.abs(x * X.x + y * X.y + z * X.z) > far || Math.abs(x * Y.x + y * Y.y + z * Y.z) > far; };
function square(l) {
  light = l; const p = l.matrixWorld.elements, t = l.target.matrixWorld.elements; Z.set(p[12] - t[12], p[13] - t[13], p[14] - t[14]).normalize(); X.set(Z.z, 0, -Z.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); C.set(t[12], t[13], t[14]); half = l.shadow.camera.right;
}
/** what a whole scene of the game can never see, on no screen (measured: tools/lab/w/waste.cjs): `blind(thing, 'cake ghost')` - it is neither placed nor drawn while one of those runs (SPARE.clip: which one it is, game.js) */
export const blind = (o, clips) => { if (o) o.userData.blind = clips.split(' '); return o; };
export const unseen = (o) => o.userData.blind !== undefined && SPARE.blind && o.userData.blind.includes(SPARE.clip);
function walk(o) {
  if (!o.visible || unseen(o)) return; const c = o.children, n = c.length;
  if (o.isMesh || o.isPoints || o.isSprite || o.isLine) {
    const m = o.layers.mask; let see = (m & 1) > 0, mir = (m & MIR) > 0, dark = false;
    if (o.isInstancedMesh) { if (o.count === 0) see = mir = false; else if (o.userData.dry) mir = false; }
    else if (SPARE.on && (see || mir)) {
      if (o.isSkinnedMesh) { if (o.userData.level !== undefined) { const e = o.matrixWorld.elements, h = o.userData.body; if (h && SPARE.edge) { if (h.asked !== PIC.n) { h.asked = PIC.n; h.away = h.outside(EDGE); h.gone = h.outside(EDGE, FLOOR.planeY); if (D.on && o.matrixWorld.elements[14] < D.z - 9) { if (!h.away) h.away = h.outside(GATE); if (!h.gone) h.gone = h.outside(SIDE2); } } if (h.gone) mir = false; } else if (h) h.away = false; if (mir && (e[12] - ex) ** 2 + (e[14] - ez) ** 2 > SPARE.folk ** 2) mir = false; if (see && o.castShadow && outside(o)) dark = true; if (see && h?.away && (dark || !o.castShadow)) see = false; } }
      else if (o.userData.loose === undefined) o.userData.loose = o.isMesh && !o.userData.set && !o.userData.floor && !o.userData.mirrorOnly && !o.material.transparent && !o.material.isShaderMaterial && o.frustumCulled;
      if (see && o.userData.gaze && SPARE.gaze && away(o)) see = false;
      if (see && !o.castShadow && o.userData.of && SPARE.edge) { const h = o.userData.of; if (h._pic !== PIC.n) { h._pic = PIC.n; const m = h.root.matrixWorld.elements; h._outPic = false; for (let k = 0; k < 20; k += 4) if (EDGE[k] * m[12] + EDGE[k + 1] * (m[13] + 2) + EDGE[k + 2] * m[14] + EDGE[k + 3] < -10) h._outPic = true; } if (h._outPic) see = false; }      // (one of the small friends on the roof, wholly outside the picture)
      if (o.userData.loose && measure(o)) {
        if (mir && (o.userData.dry || B[0] > FLOOR.planeY + SPARE.low || B[2] < SPARE.small * SPARE.small * B[1])) mir = false;
        if (see && o.castShadow) { const e = o.matrixWorld.elements, k = e[12] + e[13] * 3 + e[14] * 7 + e[0] * 11 + e[5] * 13 + e[6] * 17; if (Math.abs(k - (o.userData.was ?? 1e9)) > 1e-4) { o.userData.was = k; o.userData.rest = 0; } else if (++o.userData.rest > SPARE.rest && B[0] > FLOOR.planeY + SPARE.high) dark = true; }
        if (D.on) { const r = Math.sqrt(B[2]); if (mir && shut(B[3], B[4], B[5], r, 8)) mir = false; if (see && (dark || !o.castShadow || aside(r)) && shut(B[3], B[4], B[5], r)) see = false; }
      }
    }
    if (see) VIEW.push(o); if (mir) MIRROR.push(o); if (dark) DARK.push(o); if (n && (see || mir)) KIDS.push(o, c);
  } else if (o.isLight) { if (o.layers.mask & 1) VIEW.push(o); if (o.layers.mask & MIR) MIRROR.push(o); if (o.castShadow && o.isDirectionalLight && light !== o) square(o); if (n) KIDS.push(o, c); }
  const cs = SPARE.runs && o.userData.chunks; if (cs && !cs[0].castShadow && cs[0].layers.mask === 1) { runs(o, cs); for (let i = 0; i < n; i++) if (!cs.includes(c[i])) walk(c[i]); return; }
  if (cs && cs[0].layers.mask === MIR) { runs(o, cs, MIRROR, shown); return; }
  for (let i = 0; i < n; i++) walk(c[i]);
}

/** draws a picture: `mirror()` and `main()` do the two passes, each finds the scene holding only what it is to draw. (All places have been worked out before: gfx.js, place) */
export function flat(renderer, scene, camera, mirror, main) {
  const e = camera.matrixWorld.elements, kids = scene.children, hook = scene.onBeforeRender; ex = e[12]; ey = e[13]; ez = e[14]; if (light) square(light);
  _P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); { const m = _P.elements; for (let k = 0; k < 5; k++) { const r = SIDES[k], s = r[1], a = m[3] + s * m[r[0]], b = m[7] + s * m[r[0] + 4], c = m[11] + s * m[r[0] + 8], d = m[15] + s * m[r[0] + 12], l = 1 / Math.hypot(a, b, c); EDGE[k * 4] = a * l; EDGE[k * 4 + 1] = b * l; EDGE[k * 4 + 2] = c * l; EDGE[k * 4 + 3] = d * l; } }
  gate(); PIC.n = ++pics; VIEW.length = MIRROR.length = KIDS.length = DARK.length = 0;
  try {
    hook.call(scene, renderer, scene, camera, null); scene.onBeforeRender = NOOP;          // (people pick their models for this lens: src/world/human.js)
    for (let i = 0; i < kids.length; i++) walk(kids[i]);
    for (let i = 0; i < KIDS.length; i += 2) KIDS[i].children = NONE; for (let i = 0; i < DARK.length; i++) DARK[i].castShadow = false;
    scene.children = MIRROR; mirror(); scene.children = VIEW; main();
  } finally { scene.children = kids; scene.onBeforeRender = hook; for (let i = 0; i < KIDS.length; i += 2) KIDS[i].children = KIDS[i + 1]; for (let i = 0; i < DARK.length; i++) DARK[i].castShadow = true; PIC.n = 0; }
}
