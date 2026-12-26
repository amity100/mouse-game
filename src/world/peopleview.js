// VIEWER ONLY: the people on their own, in the light of the real rooms. Normal play never loads this (app.js imports it for ?people=...). With &nogame=1.
//   a cell may also have act: 'crawl' | 'grab' | 'giggle' | 'look' | 'plop' | 'pounce' (the baby's own actor, t seconds into it, with an eye on target [x, y, z] beside her)
//   ?people=chef|all|chef,rosa,...   &expr=calm|laugh|...   &pose=stand|sit|reach|squat|...   &light=kitchen|lamp|store|range|hall|alley|day
//   &cam=yaw,pitch,distance,height (degrees, units)   &fov=   &lod=hi|mid|lo   &turn= (slow turntable, degrees a second)   &t= seconds of life first
// window.sheet(spec) -> a contact sheet as a data url: { w, h, cols, cells: [{ who, pose, expr, light, spot, yaw, pitch, dist, at, eyeY, fov, lod, label, bone (at is counted from it) }] } (tools/people/sheet.cjs)
import * as THREE from 'three';
import { makeCast, EVERYBODY } from './cast.js';
import { HP, HQ, hPose, LENS } from './human.js';
import { useProbes, LF } from '../engine/lightfield.js';
import { FACET_LOOK, updateCharUniforms } from '../engine/charmat.js';

const SPOTS = { kitchen: ['kitchen', -75, -10], lamp: ['kitchen', 20, 40], store: ['kitchen', 62, 200], range: ['kitchen', 10, -62], window: ['kitchen', -90, -20], hall: ['dining', -6, 420], aisle: ['dining', 16, 380], alley: ['alley', 1430, 40], day: ['kitchen', 0, 0] };
/** poses for looking at the bodies: the 33 numbers, hands beyond them, a fall */
export const POSES = {
  rest: () => hPose(),
  stand: (p, h, t) => { HP.stand(p, t); p.gripL = 0.25; p.gripR = 0.3; },
  carry: (p) => { HP.stand(p, 0); Object.assign(p, { aLp: 1.0, aLe: 1.5, aLa: 0.35, aRp: 0.35, aRe: 0.7, aRa: 0.35, gripL: 0.05, gripR: 0.3 }); },
  sit: (p) => { HP.stand(p, 0, 0); Object.assign(p, { y: -5.6, lLp: 1.47, lRp: 1.47, lLk: 1.5, lRk: 1.58, lLs: 0.1, lRs: 0.14, lLa: 0.03, lRa: 0.1, aLp: 0.72, aLe: 1.28, aLa: 0.12, aRp: 0.8, aRe: 1.4, aRa: 0.14, gripL: 0.3, gripR: 0.4, bend: 0.14, tilt: 0 }); },
  up: (p) => { Object.assign(p, { aLp: 2.7, aRp: 2.6, aLe: 0.5, aRe: 0.7, aLa: 0.25, aRa: 0.3, gripL: 0.05, gripR: 0.05, bend: -0.08, headP: -0.2 }); },
  reach: (p) => { Object.assign(p, { lean: 0.35, bend: 0.5, aLp: 1.75, aLe: 0.25, aLa: 0.2, aRp: -0.5, aRe: 0.9, aRa: 0.5, lLp: 0.75, lLk: 0.7, lRp: -0.35, lRk: 0.35, lRa: 0.5, headP: -0.4, gripL: 0, gripR: 0.8, y: -0.9 }); },
  lunge: (p) => { Object.assign(p, { y: -2.9, lean: 0.25, lLp: 1.25, lLk: 1.35, lLa: 0.1, lRp: -0.7, lRk: 0.45, lRa: 0.9, aLp: 1.5, aLe: 0.3, aRp: 2.2, aRe: 1.1, aRa: 0.5, gripR: 1, headP: -0.25 }); },
  squat: (p) => { HP.stand(p, 0, 0); Object.assign(p, { y: -6.4, lean: 0.35, bend: 0.25, headP: -0.45, lLp: 2.0, lLk: 2.35, lLs: 0.35, lLa: 0.45, lRp: 1.85, lRk: 2.3, lRs: 0.35, lRa: 0.5, aLp: 1.0, aLe: 0.5, aRp: 0.9, aRe: 0.6 }); },
  run: (p) => { HP.run(p, 1.1, 1); p.lean += 0.3; p.bend += 0.25; p.headP -= 0.5; },
  dive: (p) => { Object.assign(p, { bend: -0.25, headP: -0.95, aLp: 2.85, aLe: 0.2, aLa: 0.25, aRp: 2.5, aRe: 0.7, aRa: 0.5, lLp: -0.1, lLk: 0.15, lRp: 0.25, lRk: 0.6, lRs: 0.35, lLa: -0.9, lRa: -0.8, gripL: 0, gripR: 0.2 }); },
  stride: (p) => { HP.stand(p, 0, 0); Object.assign(p, { y: -0.75, lean: 0.03, lLp: 0.62, lLk: 0.14, lLa: -0.1, lRp: -0.42, lRk: 0.72, lRa: 0.42, lLs: 0.04, lRs: 0.04, aLp: 0.95, aLe: 1.45, aLa: 0.35, aRp: -0.35, aRe: 0.35, aRa: 0.14, gripL: 0.05, gripR: 0.35 }); },
  alarm0: (p, h, t) => { HP.stand(p, t); HQ.alarmed(p, 1, t, 0, 0, h.hand); },
  alarm1: (p, h, t) => { HP.stand(p, t); HQ.alarmed(p, 1, t, 1, 0, h.hand); },
  alarm2: (p, h, t) => { HP.stand(p, t); HQ.alarmed(p, 1, t, 2, 0, h.hand); },
  alarmed: (p, h, t) => { HP.stand(p, t); HQ.alarmed(p, 1, t, 0, -1, h.hand); },      // (with something on his right hand)
  point: (p) => { HP.stand(p, 0); Object.assign(p, { aRp: 1.35, aRe: 0.15, aRa: 0.1, gripR: 1 }); },
  fist: (p) => { HP.stand(p, 0); Object.assign(p, { aRp: 1.1, aRe: 1.7, aRa: 0.4, gripR: 1, gripL: 1 }); },
};
const HANDS = { point: [null, { index: 0, thumb: 0.7, turn: 1.4 }], reach: [{ spread: 1, turn: 2.6 }, null], up: [{ spread: 0.8 }, { spread: 0.8 }], dive: [{ spread: 1, turn: 2.8 }, { spread: 1, turn: 2.8 }] };
export function setPose(h, name, t = 0) {
  for (let i = 0; i < 2; i++) Object.assign(h.hand[i], { grip: null, index: null, thumb: null, spread: 0, turn: null, wrist: 0, k: 1 });
  const p = Object.assign(h.pose, hPose()); (POSES[name] || POSES.stand)(p, h, t); h.root.rotation.x = name === 'dive' ? Math.PI / 2 : 0; h.root.position.y = name === 'dive' ? 3.4 : 0;
  for (let i = 0; i < 2; i++) Object.assign(h.hand[i], HANDS[name]?.[i] || {});
}

export async function peopleView(app) {
  const P = app.params, scene = app.scene, boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  for (const o of scene.children) if (!o.isLight && o !== app.particles?.mesh) o.visible = false;
  const cast = makeCast(app.models), all = {}, get = (n) => { const h = all[n] || (all[n] = cast[n]()); if (!h.root.parent) scene.add(h.root); return h; }, cam = app.camera, look0 = { ...app.gfx.look }, env0 = scene.environmentIntensity, fog = scene.fog, keep = [LF.uLfA.value, LF.uLfB.value, LF.uLfC.value, LF.uLfN.value.clone(), LF.uLfInv.value.clone()];
  const floor = new THREE.Mesh(new THREE.CircleGeometry(300, 40), new THREE.MeshStandardMaterial({ color: 0x3a3032, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.y = -0.02; scene.add(floor); scene.fog = null; app.studio = true;
  const E8 = (v) => Math.round((Math.log2(v) + 8) / 14 * 255), D8 = (v) => Math.round((v * 0.5 + 0.5) * 255), t3 = (d) => { const t = new THREE.Data3DTexture(new Uint8Array(d), 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const L = [-0.33, 0.4, 0.36], DAY = [t3([E8(0.62), E8(0.62), E8(0.64), D8(L[0])]), t3([D8(L[1]), D8(L[2]), D8(L[0]), D8(L[1])]), t3([D8(L[2]), D8(L[0]), D8(L[1]), D8(L[2])])];      // one soft light from the upper left: for judging form
  let spot = [0, 0];
  const light = (name) => {
    const s = SPOTS[name] || SPOTS.kitchen; spot = [s[1], s[2]];
    if (name === 'day') { [LF.uLfA.value, LF.uLfB.value, LF.uLfC.value] = DAY; LF.uLfN.value.set(1, 1, 1); LF.uLfInv.value.set(1, 1, 1); Object.assign(app.gfx.look, { exposure: 0.78, bloom: 0.1, threshold: 2.5, vig: 0.1, sat: 1.05, contrast: 1.03, grain: 0, shadowTint: [1, 1, 1], highTint: [1, 1, 1], lift: [0, 0, 0] }); scene.environmentIntensity = 0.4; scene.background = new THREE.Color(0x8a8580); floor.material.color.set(0x8a8580); }
    else { [LF.uLfA.value, LF.uLfB.value, LF.uLfC.value] = keep; LF.uLfN.value.copy(keep[3]); LF.uLfInv.value.copy(keep[4]); useProbes(s[0]); Object.assign(app.gfx.look, look0); scene.environmentIntensity = env0; scene.background = new THREE.Color(0x3a2a35); floor.material.color.set(0x3a3032); }
    floor.position.set(spot[0], -0.02, spot[1]); return name === 'day';
  };
  const place = (h, x, z, c) => { h.root.position.x = x; h.root.position.z = z; h.root.rotation.y = (c.turn || 0) * Math.PI / 180; setPose(h, c.pose || 'stand', c.t || 0); if (c.set) Object.assign(h.pose, c.set); if (c.hands) c.hands.forEach((o, i) => o && Object.assign(h.hand[i], o)); h.feel(c.expr || 'calm', 1, 0); h.face = c.face || {}; h.blinkT = 1e9; h.blink = 0; h.dartTo.set(0, 0); h.dart.set(0, 0); h.dartT = 1e9; for (let i = 0; i < 40; i++) h.apply(0.03); h.setLod(c.lod || 'hi'); h.root.visible = true; };
  let Baby = null;
  const act = (h, x, z, c) => {      // the baby moves by herself (acts18.js): t seconds of it
    h.root.position.set(x, 0, z); h.root.rotation.y = (c.turn || 0) * Math.PI / 180; const b = new Baby(h, { seed: c.seed || 2, mode: c.act === 'crawl' ? 'crawl' : 'idle', speed: c.speed || 8 }), g = c.target || [0, 1, 9], tg = new THREE.Vector3(x + g[0], g[1], z + g[2]), n = Math.round((c.t ?? 1) * 60); h.feel(c.expr || 'calm', 1, 0); h.face = c.face || {}; h.blinkT = 1e9; for (let i = 0; i < 30; i++) b.update(1 / 60, tg); if (b[c.act]) b[c.act](); for (let i = 0; i < n; i++) b.update(1 / 60, tg); h.setLod(c.lod || 'hi'); h.root.visible = true;
  };
  const aim = (c, x, z) => {
    const at = new THREE.Vector3(...(c.at || [0, 13, 0])); if (c.bone) { const h = get(c.who.split(',')[0]); h.root.updateMatrixWorld(true); at.add(new THREE.Vector3().setFromMatrixPosition(h.B[c.bone].matrixWorld)); } else at.add(new THREE.Vector3(x, 0, z)); const yaw = (c.yaw || 0) * Math.PI / 180, pi = (c.pitch || 0) * Math.PI / 180, d = c.dist || 60;
    cam.fov = c.fov || 24; cam.position.set(at.x + Math.sin(yaw) * Math.cos(pi) * d, at.y + Math.sin(pi) * d, at.z + Math.cos(yaw) * Math.cos(pi) * d); if (c.eyeY !== undefined) cam.position.y = c.eyeY; cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); app.focus.set(x, 8, z);
  };
  const shoot = (day) => { const R = app.lights; R.lastF?.set(1e9, 0, 0); R.update(app.focus, 0.016, day ? null : cam); if (day) { R.dir?.set(-0.6, 0.6, 0.55).normalize(); R.key.position.copy(app.focus).addScaledVector(R.dir, 120); R.key.target.position.copy(app.focus); R.key.target.updateMatrixWorld(); LF.uKeyW.value.copy(R.dir); } updateCharUniforms(cam, R.dir, R.key.color, 0.6, 0); app.gfx.render(scene, cam, 0); };
  window.sheet = async (spec) => {
    const w = spec.w || 360, hh = spec.h || 480, cols = spec.cols || spec.cells.length, rows = Math.ceil(spec.cells.length / cols), out = document.createElement('canvas'); out.width = cols * w; out.height = rows * hh; const cx = out.getContext('2d'); app.gfx.setSize(w, hh); app.sheet = true; let i = 0; const tri = {}; if (!Baby && spec.cells.some((q) => q.act)) Baby = (await import('./acts18.js')).BabyActor;
    for (const c0 of spec.cells) {
      const c = { ...spec.all, ...c0 }; for (const n in all) all[n].root.visible = false; const day = light(c.light || 'day'); if (c.spot) { spot = c.spot; floor.position.set(spot[0], -0.02, spot[1]); } const list = c.who.split(','); list.forEach((n, k) => (c.act ? act : place)(get(n), spot[0] + (k - (list.length - 1) / 2) * (c.gap || 9), spot[1] + (c.row ? (k % 2) * -c.row : 0), c)); cam.aspect = w / hh; aim(c, spot[0], spot[1]); LENS.any = false; shoot(day); shoot(day);
      const h0 = get(list[0]), lv = h0.levels[{ hi: 0, mid: 1, lo: 2 }[c.lod || 'hi']]; tri[list[0] + ' ' + (c.lod || 'hi')] = lv.mesh.geometry.attributes.position.count / 3; cx.drawImage(app.canvas, (i % cols) * w, Math.floor(i / cols) * hh); if (c.label) { cx.fillStyle = '#fff'; cx.font = '13px sans-serif'; cx.fillText(c.label, (i % cols) * w + 7, Math.floor(i / cols) * hh + 17); } i++;
    }
    window.__tris = tri; return out.toDataURL('image/png');
  };
  // ---- the page itself
  const names = P.get('people') === 'all' || !P.get('people') ? EVERYBODY : P.get('people').split(','), c = { pose: P.get('pose') || 'stand', expr: P.get('expr') || 'calm', lod: P.get('lod') || undefined }, day = light(P.get('light') || 'kitchen'), n = names.length, cl = Math.min(n, 8);
  names.forEach((nm, i) => { const h = get(nm); place(h, spot[0] + ((i % cl) - (cl - 1) / 2) * 9.5, spot[1] - Math.floor(i / cl) * 11, c); if (!c.lod) h.setLod(false), (h.force = null); h.blinkT = i * 0.3; h.dartT = 0; });
  const v = (P.get('cam') || (n > 1 ? '12,8,95,11' : '20,3,58,12.5')).split(',').map(Number); let t = +(P.get('t') || 0), yaw = v[0]; const spin = +(P.get('turn') || 0);
  app.resize(); const step = (dt) => { t += dt; yaw += spin * dt; for (const nm of names) { const h = all[nm]; if (c.pose === 'stand') { HP.stand(h.pose, t + h.seed); h.pose.gripL = 0.25; h.pose.gripR = 0.3; } h.apply(dt); } aim({ at: [0, v[3] ?? 12.5, 0], yaw, pitch: v[1], dist: v[2], fov: +(P.get('fov') || 24) }, spot[0], spot[1]); };
  window.__info = { people: names, lens: LENS, facet: FACET_LOOK.vary.value }; step(0.016); shoot(day); window.__ready = true;
  if (!P.has('shot')) { let last = performance.now(); const loop = (now) => { if (!app.sheet) { step(Math.min(0.05, (now - last) / 1000)); shoot(day); } last = now; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
