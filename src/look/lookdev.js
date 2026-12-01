// LOOK-DEV for the new art direction ("painterly faceted, cozy fantasy lighting"):   ?look=night   |   ?look=golden
//   &cam=0 hero frame (the composition of that mood's reference picture: rat's-eye height on the dais, 64 deg lens)  1 low wide shot across the room
//        2 from the stove towards the window  3 chase camera behind the rat at floor level (made for portrait, 412x915)
//   &shot=1 renders one settled frame for tools/shot.cjs; without it the scene runs live with a slow camera drift.
// The game itself is not started in this mode. Everything here is new; nothing of the old kitchen is used.
import * as THREE from 'three';
import { SHADE } from '../engine/pbr.js';
import { Particles, P } from '../engine/particles.js';
import { updateCharUniforms, FACET_LOOK } from '../engine/charmat.js';
import { Mouse } from '../world/mouse.js';
import { makeCast } from '../world/cast.js';
import { HP } from '../world/human.js';
import { FB, GEO, rng, makeFacetMaterial, setWetLights, WET } from './facet.js';
import { buildRoom, R, HERO, WIN, NICHE, OVEN, CAULDRON, STOVE, ISLAND, LAMPS, SCONCES } from './room.js';
import { Rays, Flames, Blobs, backdrop } from './fx.js';

const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/** every knob of a mood in one place */
function makeMood(name) {
  const N = name !== 'golden', warm = lin(N ? 0xffb060 : 0xffbe78), fire = lin(0xff9a4e), bake = [];
  LAMPS.forEach((l, i) => bake.push({ p: [l[0], l[1] - 1, l[2]], c: warm, k: (N ? 0.8 : 0.4) * (i < 4 ? 1 : 0.8), rad: 11 }));
  bake.push({ p: [OVEN.x, 17, OVEN.z - 5], c: fire, k: N ? 2.4 : 1.8, rad: 6.5 }, { p: [OVEN.x, 16, OVEN.z + 8], c: fire, k: N ? 0.9 : 0.5, rad: 15 });
  bake.push({ p: [CAULDRON.x, 1.0, CAULDRON.z], c: fire, k: N ? 2.4 : 0.9, rad: 8 });
  bake.push({ p: [STOVE.pan[0], STOVE.pan[1] + 2.5, STOVE.pan[2]], c: fire, k: N ? 1.0 : 1.3, rad: 8 });
  bake.push({ p: [WIN.uc + 3, 40, WIN.z + 6], c: N ? lin(0x3f62ff) : lin(0xffc488), k: N ? 1.7 : 1.2, rad: 24 });
  bake.push({ p: [-7.2, 4.5, 14.2], c: lin(0xffa858), k: N ? 2.2 : 0.3, rad: 7 });                                    // the fire's pool on the dais round the rat
  bake.push({ p: [CAULDRON.x + 5.5, 2.0, CAULDRON.z + 8], c: fire, k: N ? 2.6 : 0.9, rad: 7 });
  bake.push({ p: [CAULDRON.x + 13, 13, CAULDRON.z + 12], c: warm, k: N ? 0.6 : 1.6, rad: 13 });                // the lamps' sheen on the cauldron's camera side                 // the embers on the side of the cauldron that faces the hero camera
  bake.push({ p: [0, 26, -14], c: warm, k: N ? 0.4 : 0.62, rad: 55 }, { p: [0, 24, 34], c: warm, k: N ? 0.16 : 0.2, rad: 50 });         // the lamps' glow on the far walls
  for (const l of SCONCES) bake.push({ p: [l[0] + l[3] * 2.2, l[1] - 0.5, l[2] + l[4] * 2.2], c: warm, k: N ? 1.5 : 0.8, rad: 9 });               // lantern pools on the masonry
  bake.push({ p: [(STOVE.x0 + STOVE.x1) / 2, 4.5, STOVE.z1 + 3.5], c: fire, k: N ? 1.9 : 1.0, rad: 7.5 });                  // the stove's firebox door glows onto the floor in front of it
  bake.push({ p: [NICHE.uc, 33, R.z0 - 1], c: warm, k: N ? 1.3 : 0.7, rad: 8 });                             // the jar niche glows from inside
  bake.amb = N ? [0.016, 0.024, 0.075] : [0.095, 0.07, 0.078];
  if (!N) bake.push({ p: [-10, 3, -8], c: lin(0xffa860), k: 0.4, rad: 24 });                         // bounce of the sun patch on the floor
  const fill = [-1, 15, 27];                                             // a soft warm fill on the rat and the still life (stands for the lamp above the camera)
  return N ? {
    night: true, name: 'night', bake, bg: 0x04061a, fog: [0x1a2262, 0.0062], hemi: [0x2c3c98, 0x150e32, 0.75], envDiffuse: 0.25, envK: 1.0,
    keyDir: [-0.8, 0.42, -0.42], keyCol: 0x8098ff, keyK: 0.55, wet: 2.4, floorTint: [0.42, 0.5, 0.62], planks: [1, 1, 1], floorEnv: 0.6, floorAmb: 0.5, dent: 0.2,             // the moon through the window
    points: [[[LAMPS[0][0], LAMPS[0][1] - 6, LAMPS[0][2]], 0xffb060, 150, 0], [[-10.0, 5.4, 18.0], 0xffc088, 260, 0.15], [[-7, 7, 0], 0xff9648, 500, 0.2], [[-2.5, 6.5, 21], 0xffc890, 60, 0]],
    rayCol: lin(0x5578ff), rayK: 0.2, lampRay: 0.2, flowerGlow: 0.6, leafGlow: 0.09, skyGain: 2.3, steam: 20, copperLamps: false,
    grade: { exposure: 1.0, bloom: 0.3, threshold: 1.7, vig: 0.85, sat: 1.22, contrast: 1.12, grain: 0.02, shadowTint: [0.8, 0.9, 1.3], highTint: [1.1, 1.0, 0.84], lift: [0.01, 0.006, 0.04] },
  } : {
    night: false, name: 'golden', bake, bg: 0x2a1a22, fog: [0xa06a52, 0.0054], hemi: [0x9aa6ba, 0x5e4444, 1.2], envDiffuse: 0.4, envK: 1.1,
    keyDir: [-0.8, 0.42, -0.42], keyCol: 0xffc888, keyK: 4.4, wet: 1.35, floorTint: [0.56, 0.38, 0.36], floorEnv: 0.7, dent: 0.1,                     // low sun through the window
    points: [[[LAMPS[0][0], LAMPS[0][1] - 6, LAMPS[0][2]], 0xffc080, 190, 0], [[STOVE.pan[0] - 1.5, STOVE.pan[1] + 4, STOVE.pan[2] - 0.5], 0xff8c3a, 800, 0.3], [[-10.0, 5.4, 18.0], 0xffb878, 240, 0], [[-2.5, 6.5, 21], 0xffd9b0, 80, 0]],
    rayCol: lin(0xffc880), rayK: 1.0, lampRay: 0.45, flowerGlow: 0.2, leafGlow: 0.16, skyGain: 0.8, steam: 5, copperLamps: true,
    grade: { exposure: 1.2, bloom: 0.3, threshold: 1.8, vig: 0.72, sat: 1.17, contrast: 1.1, grain: 0.02, shadowTint: [0.84, 0.95, 1.2], highTint: [1.1, 1.0, 0.85], lift: [0.018, 0.006, 0.032] },
  };
}

export class LookDev {
  constructor(app) {
    this.app = app; const Pq = app.params, M = this.M = makeMood(Pq.get('look')), scene = app.scene, gfx = app.gfx;
    this.time = 0; this.rd = rng(77); this.acc = 0; this.accDust = 0;
    scene.background = new THREE.Color(M.bg); scene.fog = new THREE.FogExp2(M.fog[0], M.fog[1]);
    SHADE.envDiffuse.value = M.envDiffuse;
    const cam = app.camera = this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.3, 500);

    // ---- the set
    this.room = buildRoom(M); scene.add(this.room.root, backdrop(M, WIN));

    // ---- real lights: the key (sun / moon through the window, the only shadow) + 4 warm practicals. Everything else is baked or a glow card.
    scene.add(new THREE.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2]));
    const key = this.key = new THREE.DirectionalLight(M.keyCol, M.keyK); this.keyDir = V(M.keyDir).normalize();
    key.castShadow = true; key.shadow.mapSize.set(app.quality.shadowSize, app.quality.shadowSize);
    const sc = key.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 300; sc.updateProjectionMatrix();
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.25; key.shadow.radius = 3;
    key.target.position.set(-14, 8, -22); key.position.copy(key.target.position).addScaledVector(this.keyDir, 150); scene.add(key, key.target);
    this.points = M.points.map(([p, c, k, fl]) => { const l = new THREE.PointLight(c, k, 110, 2); l.position.set(p[0], p[1], p[2]); l.userData = { k, fl, seed: p[0] * 3.1 }; scene.add(l); return l; });

    // ---- atmosphere: rays, halos, flames, contact shadows
    const rays = this.rays = new Rays(96), L = [-M.keyDir[0], -M.keyDir[1], -M.keyDir[2]], ln = Math.hypot(...L), rd = this.rd;
    if (!M.night) for (let i = 0; i < 4; i++) {                                               // by day: four distinct beams, one per window bay, with dark air between them
      const u = (i + 0.5) / 4 * 2 - 1, len = 78 + i * 6;
      rays.ray([WIN.uc + u * WIN.hw * 0.8, WIN.sill + 13 + (1 - Math.abs(u)) * 14, WIN.z - 1], L.map((c, k) => (c / ln + (k === 1 ? (1.5 - i) * 0.07 : k === 0 ? (i - 1.5) * 0.03 : 0)) * len), 2.6, 7.5 + i, M.rayCol, M.rayK * (1.5 - 0.15 * i), true);      // (they fan out a little)
    }
    else for (let i = 0; i < 9; i++) {                                                      // by night: soft moon shafts through the window panes
      const u = (i % 3 + 0.5 + (rd() - 0.5) * 0.5) / 3 * 2 - 1, v = Math.floor(i / 3) / 2.6 + rd() * 0.2, len = 60 + rd() * 30;
      rays.ray([WIN.uc + u * WIN.hw * 0.85, WIN.sill + 5 + v * (WIN.vA + WIN.hw * 0.55 - WIN.sill - 5), WIN.z - 1], L.map((c, k) => (c / ln + (k === 1 ? (rd() - 0.5) * 0.12 : 0)) * len), 1.6 + rd() * 2, 5 + rd() * 4.5, M.rayCol, M.rayK * (0.6 + 0.9 * rd()), true);
    }
    const wc = lin(0xffa24a);
    LAMPS.forEach((l, i) => {
      const fy = l[2] > R.daisZ ? R.daisH : 0;
      rays.ray([l[0], l[1] - 0.6, l[2]], [0, -(l[1] - fy) * 0.97, 0], i === 0 ? 5 : 5.5, i === 0 ? 17 : 20, wc, M.lampRay * (i === 0 ? 2.4 : 1));
      rays.glow([l[0], l[1] - 0.2, l[2]], 5, wc, 0.12);
    });
    for (const l of SCONCES) rays.glow([l[0] + l[3] * 1.6, l[1], l[2] + l[4] * 1.6], 7, wc, 0.14);
    rays.glow([(STOVE.x0 + STOVE.x1) / 2, 5.2, STOVE.z1 + 1], 15, lin(0xff6a20), M.night ? 0.2 : 0.1);
    rays.glow([OVEN.x, 19, OVEN.z + 1], 26, lin(0xff6a20), 0.16); rays.glow([CAULDRON.x + 3, 2, CAULDRON.z + 5], 22, lin(0xff5a18), M.night ? 0.2 : 0.06);
    rays.glow([STOVE.pan[0], STOVE.pan[1] + 2, STOVE.pan[2]], 14, lin(0xff7a28), M.night ? 0.2 : 0.25);
    scene.add(rays.mesh);
    // what the wet floor mirrors: bulbs, fires and the window (see facet.js)
    const wl = LAMPS.map((l) => ({ p: l, r: 1.5, c: lin(0xffa040, 2.6) }));
    wl.push({ p: [OVEN.x, 18, OVEN.z - 3], r: 4.5, c: lin(0xff6218, 4) }, { p: [CAULDRON.x + 2, 1.5, CAULDRON.z + 5], r: 3, c: lin(0xff5a18, M.night ? 4 : 1.5) }, { p: [STOVE.pan[0], STOVE.pan[1] + 2, STOVE.pan[2]], r: 2, c: lin(0xff7a28, M.night ? 3.5 : 5) });
    wl.push({ p: [(STOVE.x0 + STOVE.x1) / 2, 5.2, STOVE.z1 + 0.6], r: 2.6, c: lin(0xff6a20, 3) });
    for (const [dx, y] of [[-5, 30], [5, 30], [0, 44], [5, 52]]) wl.push({ p: [WIN.uc + dx, y, WIN.z - 3], r: 6.5, c: M.night ? lin(0x4a70ff, 0.5) : lin(0xffc890, 2.2) });
    setWetLights(wl); WET.gain.value = M.wet ?? 1; WET.amb.value = M.floorAmb ?? 1;
    const fl = [];
    for (let i = 0; i < 7; i++) fl.push({ x: OVEN.x - 3.6 + i * 1.2, y: OVEN.base + 0.4, z: OVEN.z - 5 + (i % 3) * 0.8, s: 2.0 + (i % 3) * 0.8, h: 1.7 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; fl.push({ x: CAULDRON.x + Math.cos(a) * 5.9 * CAULDRON.k, y: 0.7, z: CAULDRON.z + Math.sin(a) * 5.9 * CAULDRON.k, s: M.night ? 1.7 : 0.9, h: 1.5 }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; fl.push({ x: STOVE.pan[0] + Math.cos(a) * 1.3, y: STOVE.pan[1] + 0.3, z: STOVE.pan[2] + Math.sin(a) * 1.3, s: M.night ? 1.4 : 1.8, h: M.night ? 1.8 : 2.2 }); }
    this.flames = new Flames(fl); scene.add(this.flames.mesh);

    // ---- particles (the game's own system): steam, smoke, dust motes in the light
    this.ps = app.particles = new Particles(700); this.ps.scale = app.quality.particleScale; scene.add(this.ps.mesh);

    // ---- reflections: the room itself, captured once, is what the copper and the wet tiles mirror
    this.tick(0);
    const pm = new THREE.PMREMGenerator(gfx.renderer); rays.mesh.visible = false;
    scene.environment = pm.fromScene(scene, 0.015, 0.5, 600, { position: new THREE.Vector3(-4, 13, -6), size: 256 }).texture; scene.environmentIntensity = M.envK;
    pm.dispose(); rays.mesh.visible = true;
    const fm = this.room.root.getObjectByName('floor').material; fm.envMap = scene.environment; fm.envMapIntensity = M.floorEnv;      // the wet floor mirrors the room less than the copper does: its light pools carry it

    // the characters' own rim / wrap light: the sun by day, the glow of the cauldron fire at night
    this.charDir = M.night ? new THREE.Vector3(-0.72, 0.35, -0.6).normalize() : this.keyDir; this.charCol = M.night ? new THREE.Color(0xff9a50) : this.key.color; this.charK = M.night ? 1.8 : this.key.intensity * 0.45;
    // the painterly facet dials of the characters, per mood (the defaults were tuned in a grey studio)
    FACET_LOOK.vary.value = 0.12; FACET_LOOK.warm.value = 1.25; FACET_LOOK.violet.value = M.night ? 1.15 : 0.6; FACET_LOOK.rim.value = 0.7;
    this.placeCast();
    Object.assign(gfx.look, M.grade);
    this.setCam(+(Pq.get('cam') || 0));
  }

  // =====================================================================================================================
  // STAND-IN CHARACTERS. The current rat / chef / cooks, posed like the reference pictures. At merge time: replace the three
  // constructors below with the new faceted characters; positions, headings and hand targets can stay.
  // =====================================================================================================================
  placeCast() {
    const { app, M } = this, scene = app.scene, N = M.night, cast = makeCast(app.models), y0 = R.daisH;
    const blobs = [];
    // --- the rat, on the dais in front of the camera
    const m = this.mouse = new Mouse(app.models, { tier: app.quality.tier }); m.addTo(scene); m.setDetail(true); m.cheeseVisible = false;
    const rp = N ? [HERO.x - 1.25, y0, HERO.z - 3.3] : [HERO.x - 1.5, y0, HERO.z - 3.7], hd = N ? 1.88 : 2.55;
    m.root.position.set(rp[0], rp[1], rp[2]); m.root.rotation.y = hd; m.setState('idle', 0.001);
    // both references: on his haunches / all fours, chest up, a forepaw lifted, the head raised towards the chef
    const base = (t) => { t.sway = 0; t.twist = 0; t.roll = 0; t.squash = 1; t.ika = 1; t.pLx = 0; t.pRx = 0; t.pLp = 0; t.pRp = 0; t.headR = 0; t.earS = 0; t.tailW = 0; };
    this.ratPose = N
      ? (t) => { base(t); t.hipY = 0.385; t.hipZ = 0.05; t.pelvis = -0.9; t.lean = 0.36; t.twist = -0.12; t.headP = 0.22; t.headY = -0.3; t.headR = -0.08; t.ika = 0.25; t.aLp = 0.35; t.aLe = 0.9; t.aRp = 0.75; t.aRe = 1.6; t.pRy = 0.16; t.pRz = 0.06; t.pRp = 0.4; t.pLy = 0.02; t.pLz = 0.1; t.lookX = -0.3; t.lookY = 0.3; t.eye = 1.35; t.brow = -0.4; t.earB = -0.22; t.mouth = 0.15; t.tailUp = 1.2; }
      : (t) => { base(t); t.hipY = 0.4; t.hipZ = 0.04; t.pelvis = -0.75; t.lean = 0.3; t.headP = 0.05; t.headY = -0.5; t.headR = -0.1; t.twist = -0.15; t.ika = 0.3; t.aLp = 0.4; t.aLe = 1.0; t.aRp = 0.6; t.aRe = 1.3; t.pRy = 0.1; t.pRz = 0.05; t.pRp = 0.3; t.pLy = 0.02; t.pLz = 0.1; t.lookY = 0.45; t.lookX = -0.2; t.eye = 1.25; t.earB = -0.12; t.tailUp = 0.55; };
    if (!N && m.facetMat) m.facetMat.userData.uniforms.uTint.value.setRGB(0.88, 0.8, 0.74);          // by day his coat is a warm mid-grey, not lilac
    m.tail.material.userData.uniforms?.uTint.value.setRGB(2.3, 1.6, 1.6);                                 // the thin tail has to read against the floor: a clearer, lighter pink
    m.override = this.ratPose;
    for (let i = 0; i < 50; i++) m.update(1 / 60, { runRate: 0 });
    this.ratPos = V(rp); this.ratFwd = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
    blobs.push({ x: rp[0], y: y0, z: rp[2], rx: 1.5, rz: 1.5, k: 0.8 });

    // --- the chef
    const chef = this.chef = cast.chef(); scene.add(chef.root); HP.stand(chef.pose, 0);
    if (N) {            // lunging at the rat: one hand reaching, the frying pan raised
      chef.root.position.set(13, 0, -9); chef.root.rotation.y = -0.73;
      Object.assign(chef.pose, { y: -9, lean: 0.72, bend: 0.35, twist: 0, lLp: 1.45, lLk: 1.5, lRp: -0.5, lRk: 1.5, headP: -1.05, headY: 0.25, headR: 0.08, lookY: -0.25, lookX: 0, gripL: 1 });
      HP.shout(chef.pose, 0.3, 1); Object.assign(chef.pose, { mouth: 1.3, brow: 1, eye: 1.25 }); chef.apply(0.016);
      chef.root.updateMatrixWorld(true);
      chef.reach(-1, new THREE.Vector3(-2.6, 4.6, 9.5), new THREE.Vector3(-8, 0, -4)); chef.reach(1, new THREE.Vector3(15, 13, -1), new THREE.Vector3(28, 4, -14));
      { // bared teeth: a pale row under the moustache with the dark of the mouth behind it (the sculpted head has no mouth interior). Placed from the eyes, so it follows the head sculpt.
        const ey = chef.B.head.children.filter((c) => c.isMesh);
        if (ey.length >= 2 && !app.models.get('head.chef').meta.extra?.mouth) {          // (a version-2 head sculpts its own open mouth)
          const ec = ey[0].position.clone().add(ey[1].position).multiplyScalar(0.5), ed = ey[0].position.distanceTo(ey[1].position), tb = new FB(21);
          tb.add(GEO.box(ed * 1.0, ed * 0.5, ed * 0.1), { pos: [0, -0.3 * ed, -0.08 * ed], c: 0x2a070c, tone: 0 });
          for (let i = 0; i < 5; i++) tb.add(GEO.box(ed * 0.16, ed * 0.24, ed * 0.08), { pos: [(i - 2) * ed * 0.175, -0.12 * ed, 0], c: 0xf6eeda, e: 0.25, tone: 0.1 });
          const teeth = tb.mesh(makeFacetMaterial(), (P, Nn, C, B, Rg, i) => { B[i] = 0.5; B[i + 1] = 0.4; B[i + 2] = 0.34; }, { cast: false });
          teeth.position.set(ec.x, ec.y - ed * 1.08, ec.z + ed * 0.4); chef.B.head.add(teeth);
        }
      }
      chef.j.arms[1].hand.rotation.set(1.2, 0, 0);                              // the wrist bent back: the open palm and the spread fingers face the lens
      // the frying pan in the raised fist: placed in the world at the hand (independent of the stand-in's hand bone frame, so it survives the character swap)
      chef.root.updateMatrixWorld(true); const pan = this.pan = this.fryingPan(), hp = chef.j.arms[0].hand.getWorldPosition(new THREE.Vector3());
      const yA = new THREE.Vector3(-0.38, 0.88, 0.28).normalize(), zA = new THREE.Vector3(-0.25, -0.5, 0.83), xA = new THREE.Vector3().crossVectors(yA, zA).normalize(); zA.crossVectors(xA, yA);
      pan.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA)); pan.scale.setScalar(0.6); pan.position.copy(hp).addScaledVector(yA, -0.7); scene.add(pan);
    } else {            // at the stove, in profile, one hand on the flaming pan
      chef.root.position.set(14.5, 0, -13); chef.root.rotation.y = 0.62;
      Object.assign(chef.pose, { lean: 0.1, bend: 0.14, headP: 0.14, headY: -0.4, brow: 0.6, gripR: 1 }); chef.apply(0.016); chef.root.updateMatrixWorld(true);
      chef.reach(-1, new THREE.Vector3(STOVE.pan[0] - 7.2, STOVE.pan[1] + 1.6, STOVE.pan[2] + 0.9), new THREE.Vector3(8, 6, 6)); chef.reach(1, new THREE.Vector3(19.5, 14.5, -14.5), new THREE.Vector3(8, 10, -24));
    }
    blobs.push({ x: chef.root.position.x, y: 0, z: chef.root.position.z, rx: 8, rz: 7, k: 0.75 });
    // the chase camera (cam 3) looks past the rat at his pursuer
    chef.root.updateMatrixWorld(true); const ch = chef.headPos(); this.chaseDir = new THREE.Vector3(ch.x - rp[0], 0, ch.z - rp[2]).normalize();

    // --- two cooks at work
    const put = (h, x, z, ry, pose, handL, handR) => {
      scene.add(h.root); h.root.position.set(x, 0, z); h.root.rotation.y = ry; HP.stand(h.pose, 1); Object.assign(h.pose, pose); h.apply(0.016); h.root.updateMatrixWorld(true);
      if (handL) h.reach(1, V(handL)); if (handR) h.reach(-1, V(handR));
      blobs.push({ x, y: 0, z, rx: 6, rz: 6, k: 0.7 }); return h;
    };
    const top = ISLAND.h + 0.9;
    if (N) {
      this.cookA = put(cast.cookD(), -26, -25.5, 1.5, { lean: 0.16, bend: 0.2, headP: 0.35 }, [-18, top, -27.5], [-17.5, top, -24]);            // the woman chopping at the end of the island
      this.cookB = put(cast.cookB(), -5, -36.5, 0, { lean: 0.1, bend: 0.15, headP: 0.3 }, [-2.5, top, -29.5], [-7.5, top, -29.5]);
    } else {
      this.cookA = put(cast.cookD(), -26, -25.5, 1.3, { lean: 0.14, bend: 0.2, headP: 0.4, headY: 0.1 }, [-18, top, -27.5], [-17.5, top, -24]);       // chopping at the prep table
      this.cookB = put(cast.cookE(), -8, -36.5, 0.3, { lean: 0.06, bend: 0.12, headP: 0.3, headY: 0.2 }, [-5.5, top, -29.8], [-10.5, top, -29.8]);
    }
    // contact shadows under the still life and the big furniture feet
    for (const [dx, dz, r] of [[-6.1, -3.9, N ? 1.6 : 0], [7.3, -4.3, 1.6], [8.9, -6.0, 1.1], [4.7, -6.3, 2.6], [5.7, -4.5, 1.1]]) blobs.push({ x: HERO.x + dx * HERO.s, y: y0, z: HERO.z - 1.3 + dz * HERO.s, rx: r * HERO.s, rz: r * HERO.s, k: 0.75 });
    this.blobs = new Blobs(blobs); scene.add(this.blobs.mesh);
  }
  /** a dark iron frying pan: grip at the origin, handle along +y, the inside of the pan faces +z */
  fryingPan() {
    const b = new FB(9); b.dent = 0.3;
    b.add(GEO.lathe([[0, 0], [2.9, 0], [3.6, 1.1]], 10), { pos: [0, 8.6, -0.5], rot: [Math.PI / 2, 0, 0], c: 0x18161e, m: 0.9, r: 0.4, tone: 0.3, pair: false, jit: 0.06 });
    b.add(GEO.lathe([[3.5, 1.1], [2.8, 0.14], [0, 0.14]], 10), { pos: [0, 8.6, -0.5], rot: [Math.PI / 2, 0, 0], c: 0x767280, m: 0.9, r: 0.32, tone: 0.3, pair: false });
    b.add(GEO.torus(3.55, 0.14, 4, 10), { pos: [0, 8.6, 0.6], c: 0xd8a888, m: 1, r: 0.25, tone: 0.4, pair: false, e: 0.3 });
    b.add(GEO.cbox(0.8, 6.4, 0.6, 0.18), { pos: [0, 2.4, 0], c: 0x141218, m: 0.5, r: 0.5, tone: 0.2 });
    return b.mesh(makeFacetMaterial(), (P, N, C, B, Rg, i) => { const a = Math.atan2(P[i + 1] - 8.6, P[i]), hl = N[i + 2] > 0.3 ? 2.6 * Math.pow(Math.max(0, Math.cos(a - 2.2)), 10) + 0.8 * Math.pow(Math.max(0, Math.cos(a + 0.6)), 6) : 0, k = 0.35 + 0.5 * Math.max(0, -N[i] * 0.6 + N[i + 2] * 0.6) + hl; B[i] = k; B[i + 1] = k * 0.66; B[i + 2] = k * 0.52; });      // lit warm from the lamps below-left
  }

  // ------------------------------------------------------------------ cameras
  setCam(i) {
    const N = this.M.night, cy = R.daisH + 1.6, a = this.app.camera.aspect || 1.77, rp = this.ratPos, f = this.chaseDir;
    const C = [
      N ? { p: [HERO.x, cy, HERO.z + 1.0], t: [HERO.x + 3.6, cy + 4.6, HERO.z - 50], fov: 64, dof: [0.75, 4.6, 4.2, 500] }
        : { p: [HERO.x - 0.4, R.daisH + 0.85, HERO.z + 1.0], t: [HERO.x + 7.0, R.daisH + 0.85 + 14.5, HERO.z - 50], fov: 64, dof: [0.75, 4.6, 4.2, 500] },
      { p: [33, 8.5, 40], t: [-18, 15, -44], fov: 58, dof: [0.5, 70, 60, 3] },
      { p: [36, 11, 3], t: [-40, 19, -46], fov: 56, dof: [0.5, 60, 50, 3] },
      { p: [rp.x - f.x * 4.0 - f.z * 0.5, rp.y + 2.5, rp.z - f.z * 4.0 + f.x * 0.5], t: [rp.x + f.x * 14, rp.y + 6.0, rp.z + f.z * 14], fov: 50, dof: [0.7, 4.4, 4, 40] },
    ][i] || null;
    if (!C) return this.setCam(0);
    this.cam = C; this.camIndex = i; const cam = this.app.camera;
    cam.fov = a >= 1 ? C.fov : Math.min(84, C.fov * 1.42); cam.position.set(C.p[0], C.p[1], C.p[2]); cam.lookAt(C.t[0], C.t[1], C.t[2]); cam.updateProjectionMatrix();
    Object.assign(this.app.gfx.look, { dof: C.dof[0], dofFocus: C.dof[1], dofRange: C.dof[2], dofFar: C.dof[3] });
  }

  onResize() { if (this.cam) this.setCam(this.camIndex); }

  /** advance the atmosphere (also used to pre-roll the steam before a screenshot) */
  tick(dt) {
    const { M, ps, rd } = this; this.time += dt;
    this.rays.mat.uniforms.time.value = this.time; this.flames.mat.uniforms.time.value = this.time;
    for (const l of this.points) { const u = l.userData; l.intensity = u.k * (1 + u.fl * (Math.sin(this.time * 13 + u.seed) * 0.5 + Math.sin(this.time * 23.7 + u.seed * 2) * 0.3)); }
    // steam off the cauldron: lit orange by the embers low down, turning blue-violet as it rises into the dark
    this.acc += dt * M.steam;
    while (this.acc > 1) {
      this.acc--; const a = rd() * 6.283, r = rd() * 5.8 * CAULDRON.k, k = M.night ? 1 : 0.8;
      ps.emit({ x: CAULDRON.x + Math.cos(a) * r, y: CAULDRON.rim + rd() * 3, z: CAULDRON.z + Math.sin(a) * r, vx: -0.9 + (rd() - 0.5) * 1.2, vy: 1.6 + rd() * 1.6, vz: (rd() - 0.5) * 1.2, life: 5 + rd() * 5, size: [2.2, 7 + rd() * 6], spin: (rd() - 0.5) * 0.6,
        color: M.night ? [1.7, 1.35, 1.1] : [0.8, 0.64, 0.53], color2: M.night ? [0.85, 0.9, 1.35] : [0.8, 0.62, 0.5], alpha: M.night ? 0.5 : 0.15, add: 0.16, tex: rd() < 0.78 ? P.SMOKE : P.PUFF, drag: 0.12, fadeIn: 0.2 });
      if (rd() < 0.35) ps.emit({ x: STOVE.pan[0] + (rd() - 0.5) * 3, y: STOVE.pan[1] + 2, z: STOVE.pan[2] + (rd() - 0.5) * 3, vx: 0.4, vy: 3 + rd() * 2, vz: -0.3, life: 4 + rd() * 3, size: [3, 12], spin: (rd() - 0.5) * 0.5,
        color: [1.3, 0.7, 0.4], color2: [0.6, 0.45, 0.5], alpha: M.night ? 0.08 : 0.2, add: 0.5, tex: P.SMOKE, drag: 0.15, fadeIn: 0.2 });
      if (rd() < 0.3) ps.emit({ x: OVEN.x + (rd() - 0.5) * 8, y: OVEN.vA + OVEN.hw - 1, z: OVEN.z + 1, vx: 0, vy: 2.5 + rd(), vz: 0.8, life: 4 + rd() * 2, size: [3, 11], color: [1.2, 0.55, 0.25], color2: [0.35, 0.3, 0.45], alpha: 0.12, add: 0.5, tex: P.SMOKE, drag: 0.2, fadeIn: 0.25 });
    }
    // dust motes: tiny additive specks drifting in the window shafts and under the lamps
    this.accDust += dt * 16;
    while (this.accDust > 1) {
      this.accDust--; let x, y, z;
      if (rd() < 0.55) { const t = rd() * 60, kd = M.keyDir, n = Math.hypot(kd[0], kd[1], kd[2]); x = WIN.uc + (rd() - 0.5) * 20 - kd[0] / n * t; y = WIN.sill + 4 + rd() * 30 - kd[1] / n * t; z = WIN.z - kd[2] / n * t; }
      else { const l = LAMPS[(rd() * 4) | 0], h = rd(); x = l[0] + (rd() - 0.5) * (4 + h * 14); y = l[1] - 1 - h * (l[1] - 2); z = l[2] + (rd() - 0.5) * (4 + h * 14); }
      if (y < 0.5) continue;
      const c = M.night && rd() < 0.5 ? [1.2, 1.6, 3.2] : [3.4, 2.2, 1.0];
      ps.emit({ x, y, z, vx: (rd() - 0.5) * 0.5, vy: (rd() - 0.3) * 0.4, vz: (rd() - 0.5) * 0.5, life: 6 + rd() * 6, size: [0.1 + rd() * 0.22, 0.1], color: c, alpha: 0.5 + rd() * 0.5, add: 1, tex: P.PUFF, fadeIn: 0.3 });
    }
    ps.update(dt);
  }

  frame(dt) {
    const app = this.app, cam = app.camera, C = this.cam;
    this.tick(dt);
    this.mouse.update(dt, { runRate: 0 });
    if (!app.params.has('shot')) {             // a slow, breathing drift so the parallax and the reflections can be judged on a phone
      const t = this.time; cam.position.set(C.p[0] + Math.sin(t * 0.21) * 1.6, C.p[1] + Math.sin(t * 0.17) * 0.22 + 0.15, C.p[2] + Math.cos(t * 0.13) * 1.0); cam.lookAt(C.t[0], C.t[1], C.t[2]);
    }
    cam.updateMatrixWorld();
    updateCharUniforms(cam, this.charDir, this.charCol, this.charK, this.time);
    app.gfx.render(app.scene, cam, dt);
  }

  start() {
    const app = this.app, Pq = app.params;
    document.getElementById('boot').style.display = 'none';
    if (Pq.has('shot')) {
      for (let i = 0; i < 240; i++) this.tick(1 / 30);
      this.frame(1 / 60); this.frame(1 / 60);
      window.__info = { ...app.gfx.stats, look: this.M.name, built: this.room.stats }; window.__ready = true; return;
    }
    let last = performance.now(), n = +(Pq.get('cam') || 0);
    window.addEventListener('pointerdown', () => { n = (n + 1) % 4; this.setCam(n); });          // tap: next camera
    const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; app.quality.tick(dt); this.frame(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
