// PREVIEW ONLY: the new dining hall (src/look/dining2.js) on its own, with the rat on his provisional route. Normal play never loads
// this (app.js imports it only when the URL has ?dining=...). Use with &nogame=1: the game is not built; the kitchen is hidden.
//   ?dining=ref    the owner's reference angle (anchors.hero): low by the barrel, the window side on the left, looking down the hall
//   ?dining=run    the run's play lens (story.js CAM through director.rig, at rest) with the rat at route distance &s=
//   ?dining=fly    a low chase at the rat's own height at &s=
//   ?dining=top    from above, the ceiling cut away (layout check: route, lanes, tables' reach)
//   &gold={json}  override GOLD's dials (look-dev);  &cam=x,y,z,tx,ty,tz,fovH   any camera;  &t= seconds of life before the picture;  &q= quality tier;  &nopeople=1;  (ref) &yaw= &fov= &pitch= &rat=x,z,heading &wx= &ph=
// window.__dining: { set, mouse, path, place(s), step(dt), view(preset, s), render(dt), check() } for tools/diningvid.cjs; window.__info for tools/shot.cjs
import * as THREE from 'three';
import { buildDiningSet, GOLD } from './dining2.js';
import { Mouse } from '../world/mouse.js';
import { Path } from '../game/path.js';
import { updateCharUniforms } from '../engine/charmat.js';

const CAM = { dist: 18.75, height: 14.06, ahead: 26, lookY: 1.62, fovH: 35, vmax: 80 };        // story.js CAM (the run's lens)
const SP = 17;                                                                                // the run's speed (units / s)

export async function diningPreview(app) {
  const P = app.params, scene = app.scene, t0 = performance.now();
  const boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  for (const o of scene.children) if (!o.isLight && o !== app.particles?.mesh) o.visible = false;      // the kitchen and everything of the game: off
  const game = { app, scene, people: [] };
  if (P.get('gold')) Object.assign(GOLD, JSON.parse(P.get('gold')));                   // look-dev: &gold={"wet":2,...} overrides the hall's mood dials before the build
  const set = buildDiningSet(game, { diners: !P.has('nopeople') });
  const buildMs = Math.round(performance.now() - t0);
  set.enter();
  const A = set.anchors, path = new Path(A.route.map((p) => ({ ...p })));
  const mouse = new Mouse(app.models, { tier: app.quality.tier }); mouse.addTo(scene); mouse.setDetail(true); mouse.setState('run', 0.001);
  const cam = app.camera, f = {}, look = new THREE.Vector3(), Z0 = A.hall.z0 + 1.2;
  let s = +(P.get('s') ?? 6), preset = P.get('dining') || 'ref', time = 0, running = !P.has('shot');

  const place = (sv) => {
    s = Math.max(0, Math.min(path.length - 0.01, sv)); path.at(s, f);
    mouse.root.position.set(f.x, 0, f.z); mouse.root.rotation.y = f.heading;
    app.focus.set(f.x, 0, f.z);
    return f;
  };
  /** the chase lenses ride behind him; in the first steps out of the hole the wall is right behind: the lens stays in the room (it rises a little instead) */
  const chase = (back, up, ahead, lookY, fovH, vmax) => {
    const sx = Math.sin(f.heading), cx = Math.cos(f.heading);
    let px = f.x - sx * back, pz = f.z - cx * back, py = up;
    if (pz < Z0) { const k = (Z0 - pz) / Math.max(1e-3, cx); px += sx * k; pz = Z0; py = up + Math.min(4, (Z0 - (f.z - cx * back)) * 0.25); }
    cam.position.set(px, py, pz); look.set(f.x + sx * ahead, lookY, f.z + cx * ahead); app.setFov(fovH, vmax);
  };
  const view = (name = preset, sv = s) => {
    preset = name; place(sv); cam.up.set(0, 1, 0); cam.far = 420;
    const c = P.get('cam');
    if (c && name !== 'ref') { const v = c.split(',').map(Number); cam.position.set(v[0], v[1], v[2]); look.set(v[3], v[4], v[5]); app.setFov(v[6] || 50, 100); }
    else if (name === 'ref') {
      const H = { ...A.hero }, yaw = +(P.get('yaw') ?? 0), pitch = +(P.get('pitch') ?? 0);
      if (c) { const v = c.split(',').map(Number); H.cam = v.slice(0, 3); H.look = v.slice(3, 6); H.fovH = v[6] || H.fovH; }
      if (P.get('rat')) { const v = P.get('rat').split(',').map(Number); H.rat = { x: v[0], z: v[1], heading: v[2] ?? H.rat.heading }; }
      if (P.get('wx')) H.waiter = { ...H.waiter, x: +P.get('wx') };
      cam.position.fromArray(H.cam); const d = new THREE.Vector3().fromArray(H.look).sub(cam.position);
      d.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); d.y += pitch * d.length();
      look.copy(cam.position).add(d); app.setFov(+(P.get('fov') || H.fovH), 100);
      mouse.root.position.set(H.rat.x, 0, H.rat.z); mouse.root.rotation.y = H.rat.heading; app.focus.set(H.rat.x, 0, H.rat.z + 8);
      if (H.waiter) set.people?.holdWaiter({ ...H.waiter, ph: +(P.get('ph') ?? 2.2) });
    } else if (name === 'run') {          // director.rig at rest (no lag): 15 behind, 9 up, aiming 26 ahead at y 2
      chase(CAM.dist * 0.8, CAM.height * 0.64, CAM.ahead, CAM.lookY + 0.38, CAM.fovH, CAM.vmax);
    } else if (name === 'fly') {          // a low chase at the rat's height
      chase(8, 3.4, 40, 7, +(P.get('fov') || 58), 96);
    } else if (name === 'top') {
      cam.position.set(20, 360, 425); look.set(20, 0, 425); cam.up.set(1, 0, 0); cam.far = 1000; app.setFov(+(P.get('fov') || 42), 90);
    }
    cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  if (preset === 'top') {               // cut the ceiling and the glows away; draw the route, its clear lane, the tables' reach and the walk lanes
    app.gfx.renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 40)];
    set.root.getObjectByName('d2sky').visible = false;
    for (const o of set.root.children) if (o.material?.isShaderMaterial && o.material.blending === THREE.AdditiveBlending) o.visible = false;
    const g = new THREE.Group(), line = (pts, col, y = 39) => { const b = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, y, p.z))); g.add(new THREE.Line(b, new THREE.LineBasicMaterial({ color: col, depthTest: false }))); };
    const rp = []; for (let q = 0; q <= path.length; q += 2) { path.at(q, f); rp.push({ x: f.x, z: f.z }); } line(rp, 0x00ff66);
    for (const sd of [-1, 1]) { const e = []; for (let q = 0; q <= path.length; q += 2) { path.at(q, f); e.push({ x: f.x + f.rx * 3 * sd, z: f.z + f.rz * 3 * sd }); } line(e, 0x00aa44); }
    for (const t of A.tables) { const c = []; for (let i = 0; i <= 32; i++) c.push({ x: t.x + Math.sin(i / 32 * 6.283) * (t.r + 6.4), z: t.z + Math.cos(i / 32 * 6.283) * (t.r + 6.4) }); line(c, 0xff3333); }
    for (const [k, l] of Object.entries(A.lanes.waiters)) if (l) line(l, k === 'aisle' ? 0x3399ff : 0x66ccff, 39.5);
    for (const l of Object.values(A.lanes.guests)) line(l, 0xffcc33, 39.5);
    g.renderOrder = 99; scene.add(g);
  }
  const step = (dt) => {
    time += dt;
    if (running && preset !== 'ref' && preset !== 'top') place(s + SP * dt >= path.length ? 0 : s + SP * dt);
    mouse.update(dt, { runRate: 20, u: 0.5 });
    set.update(dt, cam);
    app.ambient.update(dt, cam.position);
    if (preset === 'top') scene.fog.density = 0;
    app.particles.update(dt);
    app.lights.update(app.focus, dt);
  };
  const render = (dt = 1 / 60) => {
    if (preset !== 'ref' && preset !== 'top') view(preset, s);
    cam.updateMatrixWorld();
    updateCharUniforms(cam, app.lights.dir, app.lights.key.color, app.lights.key.intensity * 0.45, app.gfx.time);
    app.gfx.render(scene, cam, dt);
  };
  /** the route's lanes (+-3), the rat's own size, and the run's lens must clear every table, chair, pier, prop and wall (the tools print it) */
  const check = () => {
    const bad = [], q = {};
    for (let d = 0; d < path.length - 2; d += 1) {
      path.at(d, q);
      if (d >= 2.5) for (const l of d >= A.lanesFrom ? [-3, 0, 3] : [0]) { const x = q.x + q.rx * l, z = q.z + q.rz * l; if (!A.clear(x, z, 1.3)) bad.push(`route s=${d} lane ${l}`); }      // (the first steps are in the hole itself)
      const D = CAM.dist * 0.8, cx = q.x - Math.sin(q.heading) * D, cz = q.z - Math.cos(q.heading) * D;
      if (cz > Z0 + 0.8 && !A.clear(cx, cz, 0.8)) bad.push(`run lens s=${d}`);                                // (behind that the lens is held in the room: chase())
    }
    for (const [k, l] of Object.entries({ ...A.lanes.waiters, ...A.lanes.guests })) {
      if (!l) { bad.push(`lane ${k}: no way found`); continue; }
      let nb = 0, first = null; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)); for (let j = 0; j <= n; j++) { const x = a.x + (b.x - a.x) * j / n, z = a.z + (b.z - a.z) * j / n; if (!A.clear(x, z, 2.2)) { nb++; first ??= `${x.toFixed(0)},${z.toFixed(0)}`; } } }
      if (nb) bad.push(`lane ${k}: ${nb} blocked points, first at ${first}`);
    }
    return [...new Set(bad)].slice(0, 40);
  };
  view(preset, s);
  // a few seconds of life before the picture (flames, people, dust, the shadow frustum)
  const warm = +(P.get('t') ?? 1.5);
  for (let i = 0, n = Math.round(warm * 30); i < n; i++) step(1 / 30);
  window.__dining = { set, mouse, path, place, step, view, render, check, get s() { return s; }, set running(v) { running = v; } };
  window.__app = app;
  render(); render();
  const info = () => ({ ...app.gfx.stats, tier: app.quality.tier, preset, s: +s.toFixed(1), buildMs, setTris: set.stats, people: set.people?.stats, routeLen: +path.length.toFixed(1), clear: check() });
  window.__info = info();
  window.__anchors = JSON.parse(JSON.stringify({ ...A, clear: undefined }));
  window.__ready = true;
  if (!P.has('shot')) {
    let last = performance.now();
    const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); render(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
