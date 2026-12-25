// PREVIEW ONLY: the clip library on the real people (src/world/motion.js). Normal play never loads this (app.js imports it only for ?motion=...).
//   ?motion=<clip>|<clip,clip,...>|all|<tag>&nogame=1     &body=chef,cookA,...  who (one after the other, or side by side with &side=1)
//   &bare=1  a plain floor with a grid (one square = 5 units = 35 cm) instead of the kitchen: sliding feet show at once
//   &yaw= &dist= &pitch= &fov=  the camera;  &speed=  slower or faster;  &mirror=1;  &seed=;  &at=x,z  where on the kitchen floor
//   tap / space: the next clip.   window.__motion drives it from tools/motion/film.cjs
import * as THREE from 'three';
import { MotionLibrary, Mover, MASKS } from './motion.js';
import { makeCast } from './cast.js';
import { updateCharUniforms } from '../engine/charmat.js';
import { LF, LIGHT, enc } from '../engine/lightfield.js';

export async function motionPreview(app) {
  const P = app.params, scene = app.scene, boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  const lib = await MotionLibrary.load(new URL('motion.pack', document.baseURI).href), cast = makeCast(app.models), [X0, Z0] = (P.get('at') || '-30,-25').split(',').map(Number), bare = P.has('bare');
  if (bare) {
    app.kitchen.root.visible = false; scene.fog = null; for (const o of scene.children) if (o.isInstancedMesh) o.visible = false; scene.background = new THREE.Color(0x4a4d52); Object.assign(app.gfx.look, { dof: 0, grain: 0, vignette: 0, bloom: 0 });
    // the same soft light everywhere: here the movement is judged, not the picture
    const even = (a) => { const t = new THREE.Data3DTexture(new Uint8Array(a), 1, 1, 1); t.needsUpdate = true; return t; }, g0 = enc(0.62); LIGHT.now = null; LF.uLfA.value = even([g0, g0, g0, 158]); LF.uLfB.value = even([168, 150, 158, 168]); LF.uLfC.value = even([150, 158, 168, 150]); LF.uLfLo.value.set(0, 0, 0); LF.uLfInv.value.set(1, 1, 1); LF.uLfN.value.set(1, 1, 1);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#817e78'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = '#5d5a55'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; const f = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); f.rotation.x = -Math.PI / 2; f.position.set(X0, 0, Z0); f.receiveShadow = true; scene.add(f);
  }
  const label = document.createElement('div'); label.style.cssText = 'position:fixed;left:12px;top:10px;font:600 14px sans-serif;color:#fff;text-shadow:0 1px 3px #000;white-space:pre;pointer-events:none;z-index:50'; document.body.appendChild(label);
  const spare = {}, M = {
    lib, app, THREE, Mover, MASKS, X0, Z0, people: [], props: [], cam: { yaw: +(P.get('yaw') ?? 35), pitch: +(P.get('pitch') ?? 8), dist: +(P.get('dist') ?? 62), fov: +(P.get('fov') ?? 32), y: 11, x: null, z: null }, time: 0, label,
    /** a person at (x, z) of the stage, heading in degrees. Returns the Mover (its .h is the Human) */
    spawn(body = 'cookA', x = 0, z = 0, deg = 0, o = {}) { const h = (spare[body] ??= []).pop() || cast[body](); scene.add(h.root); h.root.visible = true; if (h.setLod) h.setLod(false); if (h.setShadows) h.setShadows(true); const m = new Mover(h, lib, { seed: M.people.length + 1, ...o }); m.body = body; m.place(X0 + x, Z0 + z, deg * Math.PI / 180, 0); M.people.push(m); return m; },
    clear() { for (const m of M.people) { scene.remove(m.h.root); if (!m.h.gripHold) (spare[m.body] ??= []).push(m.h); } for (const p of M.props) scene.remove(p); M.people = []; M.props = []; M.time = 0; },
    at: (x, y, z) => new THREE.Vector3(X0 + x, y, Z0 + z),
    /** a stand-in for a thing: ball, box, stick ([w, h, d] or radius), colour */
    prop(size, color = 0xd04030, x = 0, y = 0, z = 0) { const g = Array.isArray(size) ? new THREE.BoxGeometry(...size) : new THREE.SphereGeometry(size, 14, 10), p = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.7 })); p.position.copy(M.at(x, y, z)); p.castShadow = true; scene.add(p); M.props.push(p); return p; },
    step(dt) { M.time += dt; for (const m of M.people) m.update(dt); if (!bare) app.ambient.update(dt, app.camera.position); app.particles.update(dt); },
    look(o) { Object.assign(M.cam, o); },
    render(dt = 1 / 60) {
      const c = M.cam, cam = app.camera, a = c.yaw * Math.PI / 180, p = c.pitch * Math.PI / 180, m = c.on || M.people[0]; let x = c.x, z = c.z; if (x === null || x === undefined) { x = 0; z = 0; if (m) { x = m.h.root.position.x - X0; z = m.h.root.position.z - Z0; } }
      const t = new THREE.Vector3(X0 + x, c.y, Z0 + z); cam.position.set(t.x + Math.sin(a) * Math.cos(p) * c.dist, t.y + Math.sin(p) * c.dist, t.z + Math.cos(a) * Math.cos(p) * c.dist); cam.lookAt(t); if (cam.fov !== c.fov) cam.fov = c.fov; cam.far = 500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      app.focus.set(t.x, 0, t.z); app.lights.update(app.focus, dt, cam); updateCharUniforms(cam, app.lights.dir, app.lights.key.color, 0.6, app.gfx.time); app.gfx.render(scene, cam, dt);
    },
  };
  window.__app = app; window.__motion = M;

  // ---- on its own: one clip after the other
  const q = P.get('motion') || 'all', want = q === 'all' ? lib.names() : lib.names(q).length ? lib.names(q) : q.split(',').filter((n) => lib.has(n)), bodies = (P.get('body') || 'cookA').split(',').filter((b) => cast[b]); let i = 0, left = 0;
  const show = (k) => {
    M.clear(); i = (k + want.length) % want.length; const clip = lib.get(want[i]), who = P.has('side') ? bodies : [bodies[i % bodies.length]]; if (clip.rig === 'baby' && !P.has('body')) who.fill('baby');
    who.forEach((b, j) => { const m = M.spawn(b, (j - (who.length - 1) / 2) * 16, 0, 0, { seed: j + +(P.get('seed') ?? 1) }); m.play(want[i], { fade: 0, mirror: P.has('mirror'), speed: +(P.get('speed') ?? 1), at: clip.loop && j ? (j * 0.37 * clip.dur) % clip.dur : 0 }); });
    left = Math.max(clip.loop ? 6 : 0, clip.dur * (clip.loop ? 2 : 1) + 1.2); label.textContent = `${want[i]}   ${clip.dur.toFixed(2)} s${clip.loop ? '  loop' : ''}${clip.speed ? '  ' + clip.speed.toFixed(1) + ' units/s' : ''}   ${Object.entries(clip.marks).map(([n, t]) => n + ' ' + t.toFixed(2)).join('  ')}\n${clip.desc}`;
  };
  if (want.length) show(0); M.show = show; M.render(); M.render(); window.__info = { clips: lib.names().length }; window.__ready = true; if (P.has('shot')) return;
  const next = () => show(i + 1); addEventListener('pointerdown', next); addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowRight') next(); if (e.code === 'ArrowLeft') show(i - 1); });
  let last = performance.now(); const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; M.step(dt); M.render(dt); left -= dt; if (left < 0 && want.length > 1) next(); else if (left < 0) show(i); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
