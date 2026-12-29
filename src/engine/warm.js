// WARM: everything the run will show, drawn once while the loading bar is still there. A shader is translated and a model or a picture sent to the graphics chip the first time it is
// drawn - in the middle of the run that is a stop of half a second, just when a new room opens. Here all of it is drawn into a corner of a few pixels, a little at a time.
import * as THREE from 'three';
import { LIGHT } from './lightfield.js';
import { lut } from './grade.js';
import { measure } from '../world/motion.js';
import { PARTED } from '../look/proxy.js';

const nextFrame = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => r())));
const parts = (g) => (g?.attributes ? [...Object.values(g.attributes), ...(g.index ? [g.index] : [])].map((a) => (a.isInterleavedBufferAttribute ? a.data : a)) : []);
/** whoever changes his own points while the game runs (people's faces, the rat's scarf, the crowd, a cable that is whipped) keeps them; userData.keep says so of anything else */
const alive = (o) => { if (o.isSkinnedMesh || o.isInstancedMesh || o.isPoints) return true; for (let q = o; q; q = q.parent) if (q.userData.keep || q.name === 'mouse') return true; return false; };

/** progress(0..1); people: everybody there is */
export async function warm({ gfx, scene, camera, people = [], fine = true, free = true, grades = [] }, progress = () => {}) {
  const r = gfx.renderer, t0 = performance.now(), T = {}, folk = people.filter((h) => h.root.parent), seated = new Set(); for (const h of people) if (!h.root.parent) for (const L of h.levels) for (const a of parts(L.mesh.geometry)) seated.add(a);      // (seated: the guests at the far tables are written into one model while the game runs, from these)
  const lap = (k, t) => { T[k] = Math.round((T[k] || 0) + performance.now() - t); };
  // --- the people's models (built from their parts when first wanted) and how thick they are
  { let t = performance.now(), s = t; for (const h of folk) { h.prepare(fine); measure(h); if (performance.now() - s > 24) { progress(0.25 * folk.indexOf(h) / folk.length); await nextFrame(); s = performance.now(); } } lap('people', t); }
  // --- pictures no material holds yet: the grades and the light of the other places
  { const t = performance.now(); for (const g of grades) r.initTexture(lut(g)); for (const p of Object.values(LIGHT.places)) { for (const x of p.probe?.tex || []) r.initTexture(x); for (const m of p.maps) r.initTexture(m.tex); } lap('pictures', t); }
  // --- every part of the game's own list of a set's triangles (proxy.js): a stand-in for each, only for now
  const lists = new THREE.Group(); for (const o of PARTED) { const a = [...o.userData.parts.filter((w) => w?.ix)], c = o.userData.chunks[0]; for (const w of a) { const g = new THREE.BufferGeometry(); for (const k in c.geometry.attributes) g.setAttribute(k, c.geometry.attributes[k]); g.setIndex(w.ix); g.setDrawRange(0, 3); g.boundingSphere = c.geometry.boundingSphere; g.boundingBox = c.geometry.boundingBox; const m = new THREE.Mesh(g, c.material); m.receiveShadow = c.receiveShadow; m.userData.set = c.userData.set; lists.add(m); } } scene.add(lists);
  // --- everything there is, seen or not
  const all = [], drawn = []; scene.traverse((o) => { all.push([o, o.visible]); if (o.isMesh || o.isPoints || o.isLine || o.isSprite) drawn.push([o, o.layers.mask, o.frustumCulled]); });
  const auto = scene.matrixWorldAutoUpdate, before = scene.onBeforeRender, vp = gfx.rtScene.viewport.clone(), mask = camera.layers.mask; let lots = 0; scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; scene.onBeforeRender = () => {}; camera.updateMatrixWorld(); camera.layers.enable(0);
  for (const [o] of all) o.visible = true; for (const [o] of drawn) { o.layers.mask = 0; o.frustumCulled = false; }
  gfx.rtScene.viewport.set(0, 0, 8, 8);
  const on = (d, k) => { d[0].layers.mask = k ? d[1] | 1 : 0; };
  const finish = () => { for (const [o, v] of all) o.visible = v; for (const [o, m, f] of drawn) { o.layers.mask = m; o.frustumCulled = f; } camera.layers.mask = mask; scene.matrixWorldAutoUpdate = auto; scene.onBeforeRender = before; gfx.rtScene.viewport.copy(vp); r.setRenderTarget(null); };
  try {
    // first the shaders: one thing for every kind of surface, translated side by side where the device can
    { const t = performance.now(), seen = new Set(), first = []; for (const d of drawn) { const o = d[0], M = Array.isArray(o.material) ? o.material : [o.material], k = M.map((m) => m?.uuid).join() + '|' + (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.instanceColor ? 8 : 0) + Object.keys(o.geometry?.attributes || {}).join(); if (!seen.has(k)) { seen.add(k); first.push(d); } }
      for (const d of first) on(d, true); r.setRenderTarget(gfx.rtScene); let ready = false; r.compileAsync(scene, camera).then(() => { ready = true; }, () => { ready = true; }); for (let i = 0; i < 600 && !ready && performance.now() - t < 12000; i++) { progress(0.25 + 0.3 * Math.min(1, (performance.now() - t) / 4000)); await nextFrame(); } for (const d of first) on(d, false); lap('shaders', t); }
    // then every one of them, some megabytes at a time: into the picture, the lamp's shadow and the mirror
    // (and once a model that never changes is in the graphics memory, our own copy of it goes: a phone has better uses for 200 MB)
    const t = performance.now(), done = new Set(), live = new Set(); let i = 0, total = 0, sent = 0, freed = 0; const weigh = (g) => { let b = 0; for (const a of parts(g)) if (!done.has(a)) { done.add(a); b += a.array?.byteLength || 0; } return b; };
    for (const [o] of drawn) { total += weigh(o.geometry); if (alive(o)) for (const a of parts(o.geometry)) live.add(a); }
    for (const [o] of drawn) { const g = o.geometry; if (!free || !g || alive(o)) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); }
    const mine = [...done]; done.clear();
    while (i < drawn.length) {
      let b = 0, n = 0; const lot = []; while (i < drawn.length && n < 90 && b < 5e6) { const d = drawn[i++], o = d[0]; if (!o.geometry || (o.isInstancedMesh && !o.count)) continue; b += weigh(o.geometry); lot.push(d); n++; }
      lots++; for (const d of lot) on(d, true); r.shadowMap.needsUpdate = true; if (gfx.mirror) gfx.mirror.render(scene, camera); r.setRenderTarget(gfx.rtScene); r.render(scene, camera); for (const d of lot) on(d, false);
      sent += b; progress(0.55 + 0.45 * sent / (total || 1)); await nextFrame();
    }
    if (free) for (const h of folk) h.lighten(seated);
    if (free) for (const a of mine) if (!live.has(a) && a.array && (a.usage ?? THREE.StaticDrawUsage) === THREE.StaticDrawUsage) { freed += a.array.byteLength; a.array = null; }
    lap('drawn', t); T.MB = Math.round(total / 1e6); T.freed = Math.round(freed / 1e6); T.things = drawn.length; T.lots = lots;
  } finally { finish(); scene.remove(lists); }      // (the stand-ins are not disposed of: that would take the lists they share with them)
  { const gl = r.getContext(), px = new Uint8Array(4); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }      // (wait until the chip has really taken it all in)
  T.all = Math.round(performance.now() - t0); return T;
}
