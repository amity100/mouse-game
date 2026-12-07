// PREVIEW ONLY: the alley set (src/look/alley.js) on its own. app.js imports it only when the URL has ?alley=... (use with &nogame=1).
//   ?alley=ref    the owner's picture's angle: low by the trattoria's wall, down the alley to the scaffold and the arch, up to the moon
//   ?alley=door   the rant shot: in the alley, looking back at the back door
//   ?alley=roof   on the scaffold house's roof, looking over the gap to the rats' terrace and the hill
//   &cam=x,y,z,tx,ty,tz,fovH   any camera, in the SET's units (ALLEY.O is added);  &rat=x,z,heading;  &t= seconds of life first
// window.__alley: { set, render(dt), step(dt), view(name) } for the tools; window.__info for tools/shot.cjs
import * as THREE from 'three';
import { buildAlleySet, NIGHT } from './alley.js';
import { Mouse } from '../world/mouse.js';
import { updateCharUniforms } from '../engine/charmat.js';

const VIEWS = {
  ref: { cam: [-12, 10, -22], look: [8, 64, 150], fovH: 70, rat: [-4, 2, 3.0] },
  wide: { cam: [-14, 12, -40], look: [10, 56, 150], fovH: 84, rat: [-4, 2, 3.0] },
  door: { cam: [4, 9, 46], look: [34, 15, 8], fovH: 52, rat: [27, 12, -0.6] },
  roof: { cam: [46, 150, 168], look: [40, 140, 260], fovH: 56, rat: [46, 196, 0] },
  scaf: { cam: [-20, 24, 30], look: [24, 60, 120], fovH: 60, rat: [18, 90, 0] },
};

export async function alleyPreview(app) {
  const P = app.params, scene = app.scene, t0 = performance.now();
  const boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  for (const o of scene.children) if (!o.isLight && o !== app.particles?.mesh) o.visible = false;
  const game = { app, scene, people: [] };
  if (P.get('mood')) Object.assign(NIGHT, JSON.parse(P.get('mood')));
  const set = buildAlleySet(game);
  const buildMs = Math.round(performance.now() - t0);
  set.enter();
  const O = set.anchors.O, mouse = new Mouse(app.models, { tier: app.quality.tier }); mouse.addTo(scene); mouse.setDetail(true); mouse.setState('run', 0.001);
  const cam = app.camera, look = new THREE.Vector3();
  let preset = P.get('alley') || 'ref';
  const view = (name = preset) => {
    preset = name; const V = { ...(VIEWS[name] || VIEWS.ref) };
    const c = P.get('cam'); if (c) { const v = c.split(',').map(Number); V.cam = v.slice(0, 3); V.look = v.slice(3, 6); V.fovH = v[6] || V.fovH; }
    if (P.get('rat')) V.rat = P.get('rat').split(',').map(Number);
    cam.up.set(0, 1, 0); cam.position.set(V.cam[0] + O[0], V.cam[1] + O[1], V.cam[2] + O[2]); look.set(V.look[0] + O[0], V.look[1] + O[1], V.look[2] + O[2]);
    app.setFov(+(P.get('fov') || V.fovH), +(P.get('vmax') || 74)); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const ry = V.rat[1] > 150 ? 135 : V.rat[1] > 80 && name === 'scaf' ? 90 : 0;
    mouse.root.position.set(V.rat[0] + O[0], (V.rat.length > 3 ? V.rat[3] : ry) + O[1], V.rat[1] + O[2]); mouse.root.rotation.y = V.rat[2] ?? 0;
    app.focus.set(mouse.root.position.x, mouse.root.position.y, mouse.root.position.z);
  };
  const step = (dt) => { mouse.update(dt, { runRate: 4, u: 0.5 }); set.update(dt, cam); app.ambient.update(dt, cam.position); app.particles.update(dt); app.lights.update(app.focus, dt); };
  const render = (dt = 1 / 60) => { cam.updateMatrixWorld(); set.update(0, cam); updateCharUniforms(cam, app.lights.dir, app.lights.key.color, app.lights.key.intensity * 0.45, app.gfx.time); app.gfx.render(scene, cam, dt); };
  view(preset);
  const warm = +(P.get('t') ?? 1.5); for (let i = 0, n = Math.round(warm * 30); i < n; i++) step(1 / 30);
  window.__alley = { set, step, render, view, mouse };
  window.__app = app;
  render(); render();
  window.__info = { ...app.gfx.stats, tier: app.quality.tier, preset, buildMs, setTris: set.stats };
  window.__ready = true;
  if (!P.has('shot')) { let last = performance.now(); const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); render(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
