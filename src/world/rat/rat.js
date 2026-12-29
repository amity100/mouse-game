// TOPO, the hero. One skinned mesh of flat painted planes (public/rat.pack, made by tools/rat), a skeleton of 75 bones, and nothing played back
// from files: every frame a STATE writes a pose (acts.js; running: gait.js), the change from the last state is carried over by its own momentum
// (never a pop, never a wait), feet and paws are placed by IK on the floor, and then everything that is not muscle follows by physics:
// ears, whiskers, cheeks (springs), the tail (tail.js) and the scarf (scarf.js).
//
//   const rat = new Mouse(models); rat.addTo(scene);
//   rat.setState('run');                           rat.setState('slide', 0.06, { side: 1 });
//   rat.update(dt, { speed: 17, steerV: 0 });      // world units per second; steerV: sideways, + = to HIS left
//   rat.lookAt(point); rat.face('scared'); rat.lookBack = 1; rat.land(1);
// Every state, every input: see STATES in acts.js and tools/rat/README.md
import * as THREE from 'three';
import { Spring, clamp, lerp, smooth, ss, noise1, mulberry32, TAU } from '../../engine/util.js';
import { makeFacetMaterial, facetAttr } from '../../engine/charmat.js';
import { makeEyeMaterial, aimEye } from '../../engine/eyes.js';
import { once, shadeOf } from '../../engine/flat.js';
import { MIRROR_LAYER } from '../../look/floor.js';
import { POSE_KEYS, makePose, copyPose, stand, BACK } from './pose.js';
import { FACE_KEYS, FACES, wear } from './face.js';
import { Gait } from './gait.js';
import { Tail } from './tail.js';
import { Scarf } from './scarf.js';
import { ratUniforms, makeRatMaterial, sits } from './skin.js';
import { STATES } from './states.js';

const NK = POSE_KEYS.length, CS = 0.27, max = Math.max;          // CS: the wedge he carries, against the sculpted cheese
const WRAP = ['rx', 'ry', 'rz', 'yaw', 'pitch', 'roll', 'headY'].map((k) => POSE_KEYS.indexOf(k));
const NONE = Object.freeze({}), MID = new THREE.Vector3(0, 0.36, -0.06);          // the middle of his body: he rolls about it
let EYE_GEO = null;
/** the front of an eyeball: all one ever sees of it */
function eyeCap() { if (!EYE_GEO) { EYE_GEO = new THREE.SphereGeometry(1, 16, 7, 0, TAU, 0, 1.72); EYE_GEO.rotateX(Math.PI / 2); } return EYE_GEO; }

export class Mouse {
  constructor(models, { tier = 'high', seed = 7 } = {}) {
    this.tier = tier; const root = this.root = new THREE.Group(); root.name = 'mouse'; this.size = 1.55; const pivot = this.pivot = new THREE.Group(); root.add(pivot);
    const N = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    // ---- skeleton and skin: two levels of detail on one skeleton. (Built at size 1, so that the rest pose is the pack's own)
    const hi = models.get('rat'), lo = models.get('rat.lo'), sk = hi.bones(), B = this.B = sk.byName, X = this.X = hi.meta.extra; pivot.add(sk.roots[0]); root.updateMatrixWorld(true); this.skeleton = once(new THREE.Skeleton(sk.list));
    const at = (b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
    this.HIP = B.hips.position.clone(); this.rest = {}; for (const n in B) this.rest[n] = { p: B[n].position.clone(), q: B[n].quaternion.clone() };
    this.leg = { a: B.kneeL.position.length(), b: B.ankleL.position.length(), foot: B.toeL.position.clone(), joint: B.hipL.position.clone(), home: at(B.toeL) }; this.arm = { a: B.elL.position.length(), b: B.handL.position.length(), grip: B.gripL.position.clone(), home: at(B.gripL) };
    this.sole(hi, sk.list);          // how high the balls of paw and foot are above their soles
    BACK.hip = this.HIP.y; { const v = BACK.v, a = B.loin.position, b = B.spine.position, c = B.chest.position, sh = at(B.shL), ch = at(B.chest); v[0] = a.y; v[1] = a.z; v[2] = b.y; v[3] = b.z; v[4] = c.y; v[5] = c.z; v[6] = sh.y - ch.y; v[7] = sh.z - ch.z; BACK.sh = sh.y; BACK.neck[0] = B.neck.position.y; BACK.neck[1] = B.neck.position.z; BACK.nz0 = ch.z + B.neck.position.z - this.HIP.z; }
    const uni = this.uni = ratUniforms(); this.facetMat = makeRatMaterial(uni);
    const shade = sits(new THREE.MeshDepthMaterial(), uni), skin = (model) => { const m = new THREE.SkinnedMesh(facetAttr(model.geometry(), model), this.facetMat); m.customDepthMaterial = shade; m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 8); m.castShadow = true; m.receiveShadow = true; pivot.add(m); return m; };
    this.lodHi = skin(hi); this.lodLo = skin(lo); this.lodHi.name = 'rat'; this.lodLo.name = 'rat.lo'; shadeOf(this.lodHi, () => this.lodLo.geometry);
    // the tail hangs from the root, not from the squashed and stretched body: its links are moved by the chain, in his size
    this.tailRoot = N(root); this.tailRoot.add(B.tail0); this.tb = []; for (let i = 0; i < X.tail.n; i++) this.tb.push(B['tail' + i]);
    this.chain = new Tail(X.tail.n, X.tail.len, X.tail.r0, X.tail.r1); this.scarf = new Scarf(makeRatMaterial(uni, { side: THREE.DoubleSide, cloth: true }), X.cloth);
    /** what hangs in the scene itself (world space): the scarf's ends. (`material` only for scenes written for the old tail) */
    this.tail = new THREE.Group(); this.tail.name = 'mouse.cloth'; this.tail.add(this.scarf.mesh); this.tail.material = { userData: { uniforms: { uTint: { value: new THREE.Color(1, 1, 1) } } } };
    this.setDetail(false);
    // ---- eyes
    this.eyes = []; for (const [L, s] of SIDES) { const mat = makeEyeMaterial({ iris: 0x22100a, iris2: 0x8a4a1c, irisR: 1.3, pupil: 0.62, sclera: 0xf4efe9, veins: 0, balance: 0.72, catchSize: 2.3, catchGain: 0.7, env: 0.3 }), e = new THREE.Mesh(eyeCap(), mat), q = this.rest['lidU' + L]; e.position.copy(q.p); e.quaternion.copy(q.q); e.scale.setScalar(X.eye.r); e.frustumCulled = false; e.userData.gaze = true; B.head.add(e); this.eyes.push({ mat, mesh: e, s, u: mat.userData.uniforms }); }
    // ---- the wedge of cheese: in his teeth, or (sitting up) between his paws
    this.cheese = N(B.head); const cm = models.get('cheese'), cg = cm.geometry(); cg.deleteAttribute('skinIndex'); cg.deleteAttribute('skinWeight'); facetAttr(cg, cm); const cheese = new THREE.Mesh(cg, makeFacetMaterial({ vary: 0.8, gloss: 0.4, star: 0.8 }));          // (his treasure has a card of light of its own: never a brown lump)
    cheese.scale.setScalar(CS); cheese.position.set(0, -0.15 * CS, 0); cheese.castShadow = true; this.cheese.add(cheese); this.cheeseVisible = true; this.mouthOff = new THREE.Vector3().fromArray(X.mouth);
    this.cheeseGeo = models.get('cheese.lo').geometry(); this.cheeseGeo.deleteAttribute('skinIndex'); this.cheeseGeo.deleteAttribute('skinWeight');
    root.scale.setScalar(this.size);

    // ---- what moves him
    this.gait = new Gait({ fore: [Math.abs(this.arm.home.x), this.arm.home.z], hind: [Math.abs(this.leg.home.x), this.leg.home.z] });
    this.pose = makePose(); this.target = makePose(); this.off = new Float64Array(NK); this.offV = new Float64Array(NK); this.last = new Float64Array(NK); this.pv = new Float64Array(NK); this.tl = new Float64Array(NK); this.hl = 0.05; this.zeta = 0.85; this.cutNow = false; this.corr = false;
    this.state = 'idle'; this.stateTime = 0; this.prevTime = 0; this.o = NONE; this.time = 0; this.rng = mulberry32(seed); this.seed = seed * 13.7;
    /** the inputs of this frame, in his own units (rat.js: read) */
    this.I = { v: 0, vx: 0, w: 0, dz: 0, dx: 0, da: 0, acc: 0, ax: 0, k: 1, fear: 0, wet: 0, u: 0, vy: 0, slope: 0, slip: 0, stretch: 0, reach: 1, hold: false, rate: 0, bank: 0, steerX: 0, vyw: 0, duck: 0, airY: 0 };
    this.M = new THREE.Vector3(); this.hd = 0; this.first = true; this.vs = 0; this.vxs = 0; this.vxs1 = 0; this.lbI = -1;
    const sp = (k, d) => new Spring(k, d, 0);
    this.sq = sp(300, 15); this.nod = sp(150, 12); this.dip = sp(260, 17); this.chSp = sp(190, 10); this.bank = sp(190, 17); this.yawB = sp(620, 34); this.yawH = sp(210, 15); this.lookP = sp(170, 21); this.lookYw = sp(170, 21); this.scrab = 0; this.dartT = 9; this.dartD = 0; this.brk = 0;
    this.earP = [sp(430, 16), sp(410, 15)]; this.earT = [sp(270, 11), sp(255, 11)]; this.earR = [sp(330, 15), sp(350, 15)]; this.whisk = sp(260, 10); this.jig = sp(420, 13); this.bel = sp(300, 13);
    this.blinkT = 1.3; this.blink = 0; this.dartEye = 0.8; this.ex = 0; this.ey = 0; this.ex1 = 0; this.ey1 = 0; this.pup = 0; this.breathe = 0; this.twitch = [2.1, 3.4]; this.tw = [0, 0];
    this.hv = new THREE.Vector3(); this.hp = new THREE.Vector3(); this.ha = new THREE.Vector3();
    this.override = null; this.lookBack = 0; this.fear = 0; this.lookK = 0; this.flinchK = 0; this.flinchDir = 0; this.squashExtra = 1; this.restPose = false; this.groundY = undefined; this.look = new THREE.Vector3(); this.lookW = 0; this.lookOn = 0; this.faceName = null; this.faceK = 0; this.faceTo = 0; this.faceHl = 0.05; this.wet = 0; this.tailHeld = null; this.tailHi = 0; this.scarfHeld = null; this.wind = new THREE.Vector3();
    /** how he looks: soaked, floured, splashed with sauce (0..1 each; colours: uni.uFlour, uni.uMess) */
    /** on the tray: { lean, air, vy, duck, speed, fear } (acts.js: surf), written by the game every frame */
    this.surf = null; this.sfL = this.sfD = this.sfA = 0; this.gust = 0; this.windS = new THREE.Vector3(); this.flour = 0; this.mess = 0; this.y0 = 0; this.fwd = 0; this.rise = 0; this.alt = 0; this.left = 9; this.vy1 = 0; this.a = 0; this.b = 0; this.spinT = 0; this.spin0 = 0; this.spinD = 0; this.swX = 0; this.swZ = 0; this.swVX = 0; this.swVZ = 0; this.mv = new THREE.Vector3(); this.lift = new THREE.Vector3();
    this.pins = new Float64Array(18); this.body = new Float64Array(20); this.back = new THREE.Vector3(); this.up = new THREE.Vector3(); this.side = new THREE.Vector3();
    this.tO = { x: 0, y: 0, z: 0, back: this.back, up: this.up, side: this.side, S: 1, ground: 0, up0: 0, curl: 0, swing: 0, whip: 0, phase: 0, wag: 0, stiff: 1, speed: 0, time: 0, held: null }; this.sO = { back: this.back, up: this.up, side: this.side, S: 1, ground: 0, body: this.body, speed: 0, time: 0, wind: this.windS, held: null };
    // ---- THE GHOST: where something stands between him and the lens he is drawn THROUGH it, pale - the player never loses him. Twins of body and scarf with
    // the depth test turned round, drawn after the set and before his own meshes (so NOT transparent: three.js would draw it after him, over himself; the custom blending is on all the same), a little towards the lens. Off (0) unless a scene asks for it.
    this._ghost = 0; this.ghosts = []; const gm = this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xc98a62, opacity: 0.6, transparent: false, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    gm.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying float vRim;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  #if defined( USE_SKINNING )\n  vRim = 1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz)));\n  #else\n  vRim = 0.55;\n  #endif\n  mvPosition.z += 0.8; gl_Position = projectionMatrix * mvPosition;');
      sh.fragmentShader = 'varying float vRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '  diffuseColor.a *= 0.05 + 0.95 * smoothstep(0.42, 1.0, vRim);          // (a warm outline, not a white cut-out)\n#include <opaque_fragment>');
    };
    sits(gm, uni); root.traverse((o) => { if (o.isMesh) o.renderOrder = Math.max(o.renderOrder, 2); }); this.scarf.mesh.renderOrder = 2;
    for (const o of [this.lodHi, this.lodLo]) { const t = new THREE.SkinnedMesh(o.geometry, gm); t.bind(this.skeleton, new THREE.Matrix4()); o.add(t); this.ghosts.push(t); } { const t = new THREE.Mesh(this.scarf.mesh.geometry, gm); this.scarf.mesh.add(t); this.ghosts.push(t); }
    for (const t of this.ghosts) { t.frustumCulled = false; t.renderOrder = 1; t.visible = false; if (t.parent === this.lodLo) t.layers = this.lodLo.layers; }      // (seen where its body is seen)
    STATES.idle(this.pose, this, 0, 0, NONE); for (let i = 0; i < NK; i++) this.last[i] = this.pose[POSE_KEYS[i]]; this.apply(0);
  }
  /** the lowest points of paw and foot, from the mesh itself */
  sole(model, list) {
    const ix = {}; list.forEach((b, i) => { ix[b.name] = i; }); const pos = model.position.array, si = model.skinIndex.array, low = (names) => { const s = new Set(names.map((n) => ix[n])); let y = 9; for (let v = 0; v < model.nv; v++) if (s.has(si[v * 4])) y = Math.min(y, pos[v * 3 + 1]); return y; };
    this.arm.y = this.arm.home.y - low(['gripL', 'gripTL']); this.leg.y = this.leg.home.y - low(['toeL']);
  }
  get ghost() { return this._ghost; }
  /** 0: he is hidden by whatever is in front of him, as things are; > 0: he shows through it, this strongly */
  set ghost(k) { if (k === this._ghost) return; this._ghost = k; for (const t of this.ghosts) t.visible = k > 0; this.ghostMat.opacity = 0.6 * k; }
  /** where he is in his stride, radians (0 = the leading forepaw strikes) */
  get phase() { return (this.gait.u + 0.4) % 1 * TAU; }
  set phase(a) { const u = a / TAU + 0.6; this.gait.u = u - Math.floor(u); }
  addTo(scene) { scene.add(this.root); scene.add(this.tail); }
  /** close-ups get the dense mesh. In the chase he has it too (3,000 triangles among 400,000, and his face is on screen for seconds), except on weak phones; small extras always get the light one */
  setDetail(hi) { hi = hi || (this.tier !== 'low' && this.root.scale.x > 1.3); if (hi === this.detail) return; this.detail = hi; this.lodHi.visible = hi; this.lodLo.visible = true; this.lodHi.layers.mask = 1; this.lodLo.layers.mask = hi ? 1 << MIRROR_LAYER : 1 | 1 << MIRROR_LAYER; }          // (in the floor's mirror: always the coarser one)
  /** as new: the same calls after this give the same film again, frame by frame */
  renew(seed) {
    if (seed !== undefined) this.seed = seed * 13.7; this.rng = mulberry32(Math.round(this.seed / 13.7)); this.time = 0; this.first = true; this.vs = this.vxs = this.vxs1 = 0; this.lbI = -1; this.lookK = this.flinchK = this.flinchDir = 0; this.lookW = this.lookOn = 0; this.scrab = this.brk = 0; this.dartT = 9; this.dartD = 0; this.blinkT = 1.3; this.blink = 0; this.dartEye = 0.8; this.ex = this.ey = this.ex1 = this.ey1 = this.pup = this.breathe = 0; this.twitch[0] = 2.1; this.twitch[1] = 3.4; this.tw[0] = this.tw[1] = 0; this.left = 9; this.vy1 = 0; this.off.fill(0); this.offV.fill(0); this.pv.fill(0); this.cutNow = this.corr = false;
    for (const s of [this.sq, this.nod, this.dip, this.chSp, this.bank, this.yawB, this.yawH, this.lookP, this.lookYw, this.whisk, this.jig, this.bel, ...this.earP, ...this.earT, ...this.earR]) s.snap(0); const I = this.I; for (const k in I) I[k] = 0; I.k = I.reach = 1; this.gait.renew(); this.state = 'idle'; this.stateTime = this.prevTime = 0; this.o = NONE; this.a = this.b = 0; this.sfL = this.sfD = this.sfA = 0; this.surf = null; this.settle(); this.resetTail();
  }
  /** at rest, at once: nothing of the old movement is left */
  settle() { STATES[this.state](this.target, this, this.stateTime, 0, this.o); copyPose(this.pose, this.target); for (let i = 0; i < NK; i++) { this.last[i] = this.tl[i] = this.pose[POSE_KEYS[i]]; this.off[i] = this.offV[i] = this.pv[i] = 0; } this.cutNow = this.corr = false; }
  resetTail() { this.first = true; this.chain.reset(); this.scarf.reset(); }

  /**
   * What he does from now on. dur: how long the old movement takes to run out (seconds; about 0.05-0.15), opts: what the state wants to know
   * (acts.js), { t: start this far into it, again: start over although he is in it already }
   */
  setState(name, dur = 0.11, opts = NONE) {
    if (name === this.state && !opts.again) { if (opts !== NONE) this.o = opts; return; }
    if (!STATES[name]) name = 'idle'; const old = this.state; this.state = name; this.o = opts; this.stateTime = opts.t || 0; this.prevTime = this.stateTime - 1e-6; this.y0 = this.M.y; this.fwd = 0; this.rise = 0; this.a = this.b = 0; this.spinT = 0; this.cut(Math.max(0.004, dur * 0.42)); STATES[name].enter?.(this, old, opts);
  }
  /** does he know this state? */
  has(name) { return !!STATES[name]; }
  /** start the next movement from where the body is now, with the speed it has. hl: half-life of what is left of the old one; zeta < 1: it swings past */
  cut(hl = 0.05, zeta = 0.85) { this.hl = hl; this.zeta = zeta; this.cutNow = true; }
  /** true in the one frame in which the state passes this moment */
  at(t) { return this.prevTime < t && this.stateTime >= t; }
  land(strength = 1) { this.sq.kick(-3.0 * strength); this.nod.kick(4.2 * strength); this.dip.kick(-1.5 * strength); this.chSp.kick(-0.9 * strength); this.jig.kick(-2 * strength); this.bel.kick(-1.6 * strength); for (let i = 0; i < 2; i++) this.earP[i].kick(-6 * strength); if (this.gait.v > 1.5) this.gait.at(0.6); if (strength > 0.8) this.blinkT = Math.min(this.blinkT, 0.04); }
  bump(strength = 1) { this.sq.kick(2.0 * strength); this.whisk.kick(8 * strength); this.jig.kick(3 * strength); }
  /** something just missed him. dir: -1 / +1 = which side it came from (he shies the other way) */
  flinch(strength = 1, dir = 0) { this.flinchK = Math.min(1.2, Math.max(this.flinchK, strength)); this.flinchDir = dir; this.sq.kick(-1.5 * strength); this.whisk.kick(6 * strength); this.nod.kick(2.2 * strength); this.blink = 0; }
  /** an expression on top of what the state wears (faces: face.js); null: off again */
  face(name, k = 1, hl = 0.05) { if (name) this.faceName = name; this.faceTo = name ? k : 0; this.faceHl = hl; }
  /** a point in the world he looks at (Vector3 or x, y, z); null: nothing special. k: how much of his head goes with it */
  lookAt(x, y, z, k = 1) { if (x === null || x === undefined) { this.lookOn = 0; return; } if (x.isVector3) { this.look.copy(x); this.lookOn = y ?? 1; } else { this.look.set(x, y, z); this.lookOn = k; } }

  // ================================================================================================ one frame
  update(dt, params = NONE) {
    this.time += dt; this.prevTime = this.stateTime; this.stateTime += dt; this.sense(dt, params);
    const t = this.target, I = this.I; this.gust = 0; STATES[this.state](t, this, this.stateTime, dt, this.o);
    if (this.override) { this.bake(t); this.override(t, dt, this.time); }
    this.layers(t, dt); this.inert(t, dt); void I; this.apply(dt);
  }
  /** what the game says, and what the root really did, in his own units */
  sense(dt, P) {
    const I = this.I, r = this.root, S = this.size = r.scale.x; r.updateWorldMatrix(true, false); const e = r.matrixWorld.elements, x = e[12], y = e[13], z = e[14], hd = Math.atan2(e[8], e[10]), M = this.M; let dx = 0, dz = 0, dy = 0, da = 0;
    if (!this.first) {
      dx = x - M.x; dy = y - M.y; dz = z - M.z; da = hd - this.hd; da -= Math.round(da / TAU) * TAU;
      if (dx * dx + dy * dy + dz * dz > (1.7 * S) ** 2 || Math.abs(da) > 1.2) { this.carry(M.x, M.y, M.z, this.hd, x, y, z, hd); dx = dy = dz = da = 0; this.hp.y = 1e9; }          // a cut: tail and scarf come along as they are
    } else this.hp.y = 1e9;
    this.first = false; M.set(x, y, z); this.hd = hd; const c = Math.cos(hd), s = Math.sin(hd), fz = (dx * s + dz * c) / S, fx = (dx * c - dz * s) / S, i = dt > 1e-6 ? 1 / dt : 0;
    let v = fz * i, vx = fx * i, w = da * i; I.dz = fz; I.dx = fx; I.da = da; I.vyw = dy * i / S; this.fwd += fz; this.rise = (y - this.y0) / S; this.alt = this.groundY !== undefined && this.groundY > -1e8 ? Math.max(0, (y - this.groundY) / S) : 0; this.mv.set(dx * i / S, dy * i / S, dz * i / S);
    if (P.speed !== undefined) { v = P.speed / S; I.dz = v * dt; if (P.steerV === undefined) vx = 0; } else if ((P.runRate || 0) > 8 && this.state === 'run' && v < P.runRate * 0.12) { v = P.runRate * 0.24; I.dz = v * dt; }          // (running on the spot)
    if (P.steerV !== undefined) { vx = P.steerV / S; I.dx = vx * dt; } if (P.turn !== undefined) w = P.turn;
    I.acc = lerp(I.acc, clamp((v - this.vs) * i, -60, 60), 1 - Math.exp(-22 * dt)); I.ax = clamp((vx - this.vxs) * i, -220, 220); this.vs = v; this.vxs = vx; I.v = v; I.vx = vx; I.w = w;
    I.k = P.intensity ?? 1; I.fear = P.fear ?? this.fear; I.wet = P.wet ?? 0; I.u = P.airU ?? P.u ?? 0; I.vy = P.vy ?? (P.airU !== undefined ? 1 - 2 * P.airU : 0); I.slope = P.slopePitch ?? 0; I.stretch = P.stretch ?? 0; I.reach = P.k ?? 1; I.bank = P.bank ?? 0; I.steerX = (P.steerX ?? 0) / S; I.rate = P.runRate || 0; I.duck = P.duck ?? 0; I.airY = (P.airY ?? 0) / S; if (P.groundY !== undefined) this.groundY = P.groundY;
    // how long he will still be in the air, going by how fast he loses height
    if (dt > 1e-5) { const r = (this.vy1 - I.vy) / dt; this.left = r > 0.4 ? (I.vy + 1) / r : 9; this.vy1 = I.vy; }
    this.uni.uWetK.value = this.wet; this.uni.uFlour.value.w = this.flour; this.uni.uMess.value.w = this.mess;
    if (P.look !== undefined) { if (P.look) this.lookAt(P.look); else this.lookOn = 0; }
    // a dart: from standing (sideways) to quick within a frame or two. Both hind feet push off, the nose goes first
    const q = Math.abs(vx), was = Math.abs(this.vxs1 || 0); if (q > 2 && (was < 1.1 || vx * this.vxs1 < 0)) { this.dartT = 0; this.dartD = Math.sign(vx); this.scrab = I.wet; if (v > 1.2 && this.state === 'run') this.push(); } this.vxs1 = lerp(this.vxs1 || 0, vx, 1 - Math.exp(-30 * dt)); this.dartT += dt; this.scrab = Math.max(0, this.scrab - dt * 4.2);
  }
  /** a hard dart: the stride is cut short, both hind feet strike on the far side and shove */
  push() { const g = this.gait, s = this.dartD; g.at(0.03); for (let i = 2; i < 4; i++) { const h = g.h(i); g.on[i] = 1; g.down[i] = 0; g.y[i] = 0; g.x[i] = h[0] - s * 0.07; g.z[i] = h[1] + 0.02; } for (let i = 0; i < 2; i++) if (g.on[i]) { g.on[i] = 0; g.lx[i] = g.x[i]; g.lz[i] = g.z[i]; g.l0[i] = 0.4; g.st[i] = g.p[i]; } this.dip.kick(-0.9); this.sq.kick(-1.1); this.cut(0.03, 0.8); }
  carry(x0, y0, z0, h0, x1, y1, z1, h1) { const a = h1 - h0, c = Math.cos(a), s = Math.sin(a); for (const A of [this.chain.x, this.scarf.x, this.scarf.pin]) for (let i = 0; i < A.length; i += 3) { const x = A[i] - x0, z = A[i + 2] - z0; A[i] = x1 + x * c + z * s; A[i + 1] += y1 - y0; A[i + 2] = z1 - x * s + z * c; } const T = this.chain, x = T.bx - x0, z = T.bz - z0; T.bx = x1 + x * c + z * s; T.by += y1 - y0; T.bz = z1 - x * s + z * c; for (const V of [this.chain.v, this.scarf.v]) for (let i = 0; i < V.length; i += 3) { const x2 = V[i], z2 = V[i + 2]; V[i] = x2 * c + z2 * s; V[i + 2] = -x2 * s + z2 * c; } }
  /** a pose with a steady head (hs = 1), rewritten so that the head is counted from the chest, as scenes that write poses themselves expect it */
  bake(p) { if (p.hs < 0.01) return; const k = p.hs; p.headP -= k * (p.pelvis + p.lean + p.lo + p.ch); p.headY -= k * (p.twist * 0.9); p.headR -= k * p.sway * 0.9; p.hs = 0; }

  /** what lies over every state: glances back, fright, flinching, the face a scene asks for */
  layers(t, dt) {
    const I = this.I, st = this.state, run = st === 'run' || st === 'air' || st === 'carry' || st === 'surf';
    let lb = this.lookBack; if (I.fear > 0.55 && run && !lb && !this.lookOn) { const c = this.time * 0.42 + this.seed, i = Math.floor(c), f = c - i; if (f < 0.2 && i !== this.lbI) lb = noise1(i * 7.3) > 0 ? 1 : -1; }          // (flat out, he cannot help looking back)
    this.lookK += (lb - this.lookK) * (1 - Math.exp(-(lb ? 14 : 9) * dt));
    if (Math.abs(this.lookK) > 0.003 && run) { const k = this.lookK, a = Math.abs(k); t.twist = t.twist * (1 - 0.5 * a) + k * 0.6; t.headY = lerp(t.headY, k * lerp(1.35, 1.95, t.hs), a); t.headP -= 0.06 * a; t.headR += k * 0.22; t.lookX += k * 0.8; t.lookY += 0.1 * a; t.eye += 0.25 * a; t.brow -= 0.4 * a; t.earB -= 0.2 * a; }
    if (I.fear > 0.01) { const f = I.fear; t.earB += 0.25 * f; t.eye = Math.max(t.eye, lerp(1, 1.38, f)); t.brow = lerp(t.brow, -0.75, f * 0.7); t.browA += 0.5 * f; t.pupil -= 0.4 * f; t.mouth = Math.max(t.mouth, 0.16 * f); t.pant = Math.max(t.pant, 0.8 * f); t.whis -= 0.3 * f; t.squint *= 1 - f; }
    if (this.flinchK > 0) { this.flinchK = Math.max(0, this.flinchK - dt * 2.6); const e = Math.min(1, this.flinchK) ** 2, d = this.flinchDir; t.earB += 0.55 * e; t.earS += 0.35 * e; t.eye += 0.4 * e; t.brow -= 0.6 * e; t.browA += 0.5 * e; t.squint *= 1 - e; t.sway -= d * 0.45 * e; t.headR -= d * 0.3 * e; t.rz += d * 0.16 * e; t.twist -= d * 0.2 * e; t.headP += 0.12 * e; t.hipY -= 0.04 * e; t.lookX += -d * 0.6 * e; t.squash *= 1 - 0.08 * e; t.tailUp += 0.5 * e; }
    this.faceK += (this.faceTo - this.faceK) * (1 - Math.exp(-0.7 * dt / this.faceHl)); if (this.faceK > 0.004 && this.faceName) wear(t, this.faceName, this.faceK);
    if (I.stretch && run) t.squash *= 1 - 0.0 * I.stretch;
  }
  /** the change from one movement to the next: the difference between where he was and where he should be dies away like a swing, starting with the speed he had */
  inert(t, dt) {
    const O = this.off, V = this.offV, L = this.last, PV = this.pv, T = this.tl, p = this.pose, K = POSE_KEYS;
    if (this.cutNow) { for (let i = 0; i < NK; i++) { O[i] = L[i] - t[K[i]]; V[i] = PV[i]; } for (let j = 0; j < WRAP.length; j++) { const i = WRAP[j]; O[i] -= Math.round(O[i] / TAU) * TAU; } this.cutNow = false; this.corr = true; }
    else if (this.corr && dt > 1e-6) { for (let i = 0; i < NK; i++) { const d = (t[K[i]] - T[i]) / dt; V[i] -= clamp(d, -40, 40); } this.corr = false; }
    if (dt > 0) {
      const z = this.zeta, w = 1.68 / this.hl, wd = w * Math.sqrt(Math.max(1e-4, 1 - z * z)), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), a = e * (c + z * w / wd * s), b = e * s / wd, g = -e * w * w / wd * s, h = e * (c - z * w / wd * s);
      for (let i = 0; i < NK; i++) { const o = O[i], v = V[i]; O[i] = a * o + b * v; V[i] = g * o + h * v; }
    }
    for (let i = 0; i < NK; i++) { const k = K[i], v = t[k] + O[i]; p[k] = v; if (dt > 1e-6) PV[i] = clamp((v - L[i]) / dt, -60, 60); L[i] = v; T[i] = t[k]; }
    for (let j = 0; j < WRAP.length; j++) { const i = WRAP[j]; if (Math.abs(PV[i]) >= 59) PV[i] = 0; }
  }

  // ================================================================================================ pose -> bones
  apply(dt) {
    const p = this.pose, B = this.B, I = this.I, S = this.size, R = this.rest;
    if (this.restPose) { for (const n in B) { B[n].position.copy(R[n].p); B[n].quaternion.copy(R[n].q); } B.tail0.position.add(this.HIP); this.pivot.position.set(0, 0, 0); this.pivot.rotation.set(0, 0, 0); this.pivot.scale.set(1, 1, 1); this.root.updateMatrixWorld(true); this.hang(dt); return; }
    // ---- steering: the nose goes first, the hind end drifts out and comes after, he leans into it - and against it when he stops
    const steer = STEER[this.state] ?? 0.35, go = clamp(I.v / 2.5), want = Math.atan2(I.vx, Math.max(Math.abs(I.v), 3.2)) * 0.62 * steer;
    this.yawB.target = want + clamp(I.w * 0.05, -0.35, 0.35) * go; this.yawB.step(dt); this.yawH.target = want; this.yawH.step(dt); this.bank.target = clamp(I.vx * 0.048 + I.ax * 0.0016 + I.w * I.v * 0.022 + I.bank, -0.55, 0.55) * steer; this.bank.step(dt); const scr = this.scrab * Math.sin(this.time * 38) * 0.12, drift = clamp((this.yawB.x - this.yawH.x) * 1.05, -0.6, 0.6) + scr, bank = this.bank.x;
    this.sq.step(dt); this.nod.step(dt); this.dip.step(dt); this.chSp.step(dt); this.jig.step(dt); this.bel.step(dt);
    this.uni.uStand.value = ss(0.4, 1.15, -p.pelvis);          // (how much he sits: his other shape, tools/rat/stand.mjs)
    const sqv = clamp(p.squash * (1 + this.sq.x) * this.squashExtra, 0.05, 1.8), inv = 1 / Math.sqrt(Math.max(0.2, sqv)); this.pivot.scale.set(inv, sqv, inv * p.long * (1 + I.stretch * R0(this.gait.u))); this.pivot.scale.x *= p.wide; this.pivot.rotation.set(p.pitch - I.slope, p.yaw, p.roll, 'YXZ');
    { const a = p.pitch - Math.round(p.pitch / TAU) * TAU, big = this.state === 'climb' || this.state === 'wall' ? 0 : ss(0.75, 1.7, Math.abs(a)); if (big > 0) { _w.copy(MID).multiply(this.pivot.scale); this.pivot.position.copy(_w).sub(_v.copy(_w).applyQuaternion(this.pivot.quaternion)).multiplyScalar(big); } else this.pivot.position.set(0, 0, 0); }
    // (lying flat, the ribs give, the skull does not: the head keeps more of its shape)
    { const k = ss(0.22, 0.36, sqv) * (1 - ss(0.62, 0.9, sqv)), c = this.pivot.scale; if (k > 0.001) B.head.scale.set(lerp(1, 0.98 / c.x, k), lerp(1, Math.max(sqv, 0.6) / c.y, k), lerp(1, 0.98 / c.z, k)); else B.head.scale.set(1, 1, 1); }
    // ---- the trunk
    const tw = p.twist + drift, sw = p.sway, dip = clamp(this.dip.x, -0.14, 0.08); _e.set(p.rx, p.ry + this.yawB.x - drift * 0.35, p.rz - bank, 'YXZ'); QS.setFromEuler(_e);
    _v.set(p.hipX, this.HIP.y * (p.hipY / 0.5) + dip * 0.6, this.HIP.z + p.hipZ).sub(MID).applyQuaternion(QS).add(MID); _v.y += p.up; PH.copy(_v); B.hips.position.copy(_v);
    q1.setFromEuler(_e.set(p.pelvis - dip * 0.35, tw * -0.35, sw * -0.3, 'YXZ')); QH.copy(QS).multiply(q1); B.hips.quaternion.copy(QH);
    PC.copy(PH).add(_v.copy(R.loin.p).applyQuaternion(QH)); q1.setFromEuler(_e.set(p.lean * 0.28 + p.lo, tw * 0.35, sw * 0.35, 'YXZ')); B.loin.quaternion.copy(q1); QC.copy(QH).multiply(q1);
    PC.add(_v.copy(R.spine.p).applyQuaternion(QC)); q1.setFromEuler(_e.set(p.lean * 0.36, tw * 0.45, sw * 0.45, 'YXZ')); B.spine.quaternion.copy(q1); QC.multiply(q1);
    PC.add(_v.copy(R.chest.p).applyQuaternion(QC)); q1.setFromEuler(_e.set(p.lean * 0.36 + p.ch, tw * 0.5, sw * 0.5, 'YXZ')); B.chest.quaternion.copy(q1); QC.multiply(q1);
    // ---- neck and head: steady over the working body; the eyes find a thing first, the head follows
    const nod = clamp(this.nod.x, -0.5, 0.5); PN.copy(PC).add(_v.copy(R.neck.p).setZ(R.neck.p.z + p.nz).applyQuaternion(QC)); B.neck.position.copy(R.neck.p); B.neck.position.z += p.nz;
    let hP = p.headP - 0.2 * max(0, p.mouth - 0.12), hY = p.headY, eyeX = p.lookX, eyeY = p.lookY; this.lookW += (this.lookOn - this.lookW) * (1 - Math.exp(-12 * dt)); const lw = clamp(this.lookW), hs = Math.max(p.hs, lw);
    if (lw > 0.01) { _m.copy(this.root.matrixWorld).multiply(_m2.compose(this.pivot.position, this.pivot.quaternion, this.pivot.scale)).invert(); _v.copy(this.look).applyMatrix4(_m).sub(PN); _v.y -= 0.06; const y = Math.atan2(_v.x, _v.z), q = -Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), y2 = clamp(y, -1.75, 1.75), q2 = clamp(q, -0.95, 0.75); this.lookYw.target = y2 * 0.86; this.lookP.target = q2 * 0.86; this.lookYw.step(dt); this.lookP.step(dt); hY = lerp(hY, this.lookYw.x, lw); hP = lerp(hP, this.lookP.x, lw); eyeX = lerp(eyeX, clamp((y - this.lookYw.x) * 1.7, -1.1, 1.1), lw); eyeY = lerp(eyeY, clamp((this.lookP.x - q) * 1.9, -1, 1), lw); }
    else { this.lookYw.snap(p.headY); this.lookP.snap(p.headP); }
    q1.setFromEuler(_e.set(hP * 0.45 + nod * 0.4, hY * 0.45, p.headR * 0.4, 'YXZ')); q2.setFromEuler(_e.set(hP * 0.55 + nod * 0.6, hY * 0.55, p.headR * 0.6, 'YXZ'));
    if (hs > 0.001) { const led = this.yawB.x * 0.35; QW.setFromEuler(_e.set(hP + nod, hY + led, p.headR - bank * 0.3, 'YXZ')); q3.copy(QC).invert().multiply(QW); q4.identity().slerp(q3, 0.48); q3.premultiply(q5.copy(q4).invert()); q1.slerp(q4, hs); q2.slerp(q3, hs); }
    if (p.nk) { q3.setFromAxisAngle(AX, -p.nk); q1.multiply(q3); q2.premultiply(q3.conjugate()); }
    B.neck.quaternion.copy(q1); B.head.quaternion.copy(q2); QN.copy(QC).multiply(q1); PD.copy(PN).add(_v.copy(R.head.p).applyQuaternion(QN)); QD.copy(QN).multiply(q2); this.lift.set(0, 0, 0); if (this.groundY !== undefined && this.groundY > -1e8) this.above(sqv);
    // ---- the wedge
    this.cheese.visible = this.cheeseVisible; const hold = this.cheeseVisible ? Math.max(p.hL, p.hR) : 0, cb = clamp(this.chSp.x, -0.03, 0.08) * (0.15 + 0.85 * hold), mk = 0.4 + 0.6 * p.bite; this.chSp.target = 0;
    this.cheese.position.set(p.chX + this.mouthOff.x, p.chY + cb + this.mouthOff.y * mk, p.chZ + this.mouthOff.z * mk); this.cheese.rotation.set(p.chRx + cb * 1.5, p.chRy, p.chRz, 'YXZ');
    for (let i = 0; i < 2; i++) { this.fore(i ? 'R' : 'L', i ? -1 : 1, p); this.hind(i ? 'R' : 'L', i ? -1 : 1, p); }
    this.follow(dt, p); this.features(dt, p, eyeX, eyeY, lw, hold);
    B.tail0.position.copy(TAILAT.fromArray(this.X.tail.root).applyQuaternion(QH).add(PH)).multiply(this.pivot.scale).applyQuaternion(this.pivot.quaternion).add(this.pivot.position);
    this.root.updateMatrixWorld(true); this.hang(dt); void S;
  }
  /** nothing of the trunk or the head goes through the floor: whatever the pose says, he lies ON it. (Balls along his back, flattened as he is) */
  above(sq) {
    const r = this.root.matrixWorld.elements, P = this.pivot, S = this.size, low = (at, q, x, y, z, rad) => { _w.set(x, y, z).applyQuaternion(q).add(at).multiply(P.scale).applyQuaternion(P.quaternion).add(P.position); return (r[1] * _w.x + r[5] * _w.y + r[9] * _w.z + r[13] - this.groundY) / S - rad * sq; };
    const y = Math.min(low(PH, QH, 0.1, -0.05, 0.03, 0.2), low(PH, QH, -0.1, -0.05, 0.03, 0.2), low(PC, QC, 0, -0.02, 0.0, 0.235), low(PD, QD, 0, 0.05, 0.02, 0.15), low(PD, QD, 0, 0.0, 0.2, 0.09)) - 0.012; if (y >= 0) return;
    _w.set(r[1], r[5], r[9]).multiplyScalar(-y / S); _w.applyQuaternion(_q.copy(P.quaternion).invert()).divide(P.scale); this.lift.copy(_w); PH.add(_w); PC.add(_w); PN.add(_w); PD.add(_w); this.B.hips.position.add(_w);
  }
  /** one foreleg: by its angles, by where the paw stands, or by where it holds the cheese. The shoulder blade slides with it */
  fore(L, s, p) {
    const B = this.B, R = this.rest, A = this.arm, l = s > 0, sh = B['sh' + L], el = B['el' + L], hand = B['hand' + L], grip = B['grip' + L], gt = B['gripT' + L], sc = B['scap' + L], g = l ? p.gripL : p.gripR, own = clamp(l ? p.mL : p.mR), hold = max(own, this.cheeseVisible ? (l ? p.hL : p.hR) : 0), k = clamp(p.ika) * (1 - hold);
    const px = l ? p.pLx : p.pRx, py = l ? p.pLy : p.pRy, pz = l ? p.pLz : p.pRz, pw = l ? p.pLw : p.pRw, pp = l ? p.pLp : p.pRp;
    _t.set(s * Math.abs(A.home.x) + px, A.y + py, A.home.z + pz); QF.setFromEuler(_e.set(pp, s * (0.1 + pw), 0, 'YXZ')); if (p.fs > 0.001) { q3.identity().slerp(QS, p.fs); _t.sub(MID).applyQuaternion(q3).add(MID); _t.y += p.up * p.fs; _t.addScaledVector(this.lift, p.fs); QF.premultiply(q3); }
    // the shoulder blade
    const rs = R['scap' + L].p, rj = R['sh' + L].p; _v.set(rs.x + rj.x, rs.y + rj.y, rs.z + rj.z).applyQuaternion(QC).add(PC); const dz = _t.z - _v.z, th = clamp(-(dz - 0.02) * 0.95, -0.42, 0.42) * k, load = k * clamp(1 - py / 0.03) * clamp(1 - Math.abs(dz) / 0.22);
    sc.quaternion.setFromEuler(_e.set(th, 0, 0)); sc.position.copy(rs); sc.position.y += 0.014 * load - 0.004; QA.copy(QC).multiply(sc.quaternion); _j.copy(rj).applyQuaternion(sc.quaternion).add(sc.position).applyQuaternion(QC).add(PC);
    q1.setFromEuler(_e.set(-(l ? p.aLp : p.aRp), l ? p.aLt : p.aRt, s * (l ? p.aLa : p.aRa), 'YZX')); let be = -(l ? p.aLe : p.aRe); q5.setFromEuler(_e.set(0.9 + (l ? p.wristL : p.wristR) * 0.6, s * -0.5 * hold, 0, 'XYZ')); let gx = 0.35 + g * 0.9, tx = 0.15 + g * 0.8;
    if (k > 0.001) {
      _w.copy(_t).sub(_v.copy(A.grip).applyQuaternion(QF)); const b = -limb(_j, _w, A.a, A.b, s * 0.4, 0.05, -1, true); q2.copy(QA).invert().multiply(QU); q1.slerp(q2, k); be = lerp(be, b, k);
      q3.copy(QU).multiply(q4.setFromAxisAngle(AX, b)).invert().multiply(QF); q5.slerp(q3, k); const on = clamp(1 - py / 0.045); gx = lerp(gx, pp > 0 ? -pp * 0.85 * on + 0.5 * pp * (1 - on) : 0, k); tx = lerp(tx, 0.4 * (1 - on), k);
    }
    if (hold > 0.001) {
      _w.set(l ? p.gLx : p.gRx, l ? p.gLy : p.gRy, l ? p.gLz : p.gRz); if (own < 0.5) { this.cheese.updateMatrix(); _w.applyMatrix4(this.cheese.matrix); } _w.applyQuaternion(QD).add(PD);
      const b = -limb(_j, _w, A.a, A.b, s * 0.62, -0.85, -0.3, true); q2.copy(QA).invert().multiply(QU); q1.slerp(q2, hold); be = lerp(be, b, hold);
    }
    sh.quaternion.copy(q1); el.quaternion.setFromAxisAngle(AX, be); hand.quaternion.copy(q5); grip.quaternion.setFromAxisAngle(AX, gx); gt.quaternion.setFromAxisAngle(AX, tx);
    B['shH' + L].quaternion.copy(R['shH' + L].q).slerp(sh.quaternion, 0.5); B['elH' + L].quaternion.copy(R['elH' + L].q).slerp(el.quaternion, 0.5);
  }
  hind(L, s, p) {
    const B = this.B, R = this.rest, G = this.leg, l = s > 0, hip = B['hip' + L], kn = B['knee' + L], an = B['ankle' + L], to = B['toe' + L], k = clamp(p.ik);
    q1.setFromEuler(_e.set(-(l ? p.lLp : p.lRp), s * 0.16, s * 0.1, 'XYZ')); let be = l ? p.lLk : p.lRk; q5.setFromEuler(_e.set(-(l ? p.lLa : p.lRa), 0, 0, 'XYZ')); let tx = 0;
    if (k > 0.001) {
      const fx = l ? p.fLx : p.fRx, fy = l ? p.fLy : p.fRy, fz = l ? p.fLz : p.fRz, fw = l ? p.fLw : p.fRw, fp = l ? p.fLp : p.fRp;
      _t.set(s * Math.abs(G.home.x) + fx, G.y + fy, G.home.z + fz); QF.setFromEuler(_e.set(fp, s * (0.08 + fw), 0, 'YXZ')); if (p.fs > 0.001) { q3.identity().slerp(QS, p.fs); _t.sub(MID).applyQuaternion(q3).add(MID); _t.y += p.up * p.fs; _t.addScaledVector(this.lift, p.fs); QF.premultiply(q3); }
      _j.copy(R['hip' + L].p).applyQuaternion(QH).add(PH); _w.copy(_t).sub(_v.copy(G.foot).applyQuaternion(QF));
      // the hock never climbs past the hip: the knee would flip over his back
      q3.copy(QH).invert(); _v.copy(_w).sub(_j).applyQuaternion(q3); if (_v.y > -0.05) { _v.y = -0.05; _w.copy(_v.applyQuaternion(QH)).add(_j); }
      _v.set(s * 0.28, 0.12, 1).applyQuaternion(QH); const b = limb(_j, _w, G.a, G.b, _v.x, _v.y, _v.z, false); q2.copy(q3).multiply(QU); q1.slerp(q2, k); be = lerp(be, b, k);
      q3.copy(QU).multiply(q4.setFromAxisAngle(AX, b)).invert().multiply(QF); q5.slerp(q3, k); const on = clamp(1 - fy / 0.05); tx = k * (fp > 0 ? -fp * 0.9 * on + 0.35 * Math.min(1.4, fp) * (1 - on) : -fp * 0.4);
    }
    hip.quaternion.copy(q1); kn.quaternion.setFromAxisAngle(AX, be); an.quaternion.copy(q5); to.quaternion.setFromAxisAngle(AX, tx);
    B['hipH' + L].quaternion.copy(R['hipH' + L].q).slerp(hip.quaternion, 0.5); B['kneeH' + L].quaternion.copy(R['kneeH' + L].q).slerp(kn.quaternion, 0.5);
  }
  /** what hangs on the head and trails: driven by how the head is really thrown about */
  follow(dt, p) {
    const I = this.I, B = this.B, R = this.rest; _v.copy(PD).multiply(this.pivot.scale).applyQuaternion(this.pivot.quaternion).add(this.pivot.position).applyMatrix4(this.root.matrixWorld);
    if (dt > 1e-5) {
      if (this.hp.y > 1e8) { this.hp.copy(_v); this.hv.set(0, 0, 0); this.ha.set(0, 0, 0); } const i = 1 / (dt * this.size); _t.copy(_v).sub(this.hp).multiplyScalar(i); _w.copy(_t).sub(this.hv).multiplyScalar(1 / dt); const l = _w.length(); if (l > 260) _w.multiplyScalar(260 / l); this.ha.lerp(_w, 1 - Math.exp(-45 * dt)); this.hv.copy(_t); this.hp.copy(_v);
    }
    // ... seen from the head itself
    q1.setFromRotationMatrix(_m.extractRotation(this.root.matrixWorld)).multiply(this.pivot.quaternion).multiply(QD).invert(); _t.copy(this.ha).applyQuaternion(q1); const sp = clamp(I.v / 7, 0, 1.3), wind = -0.05 * sp;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, L = i ? 'R' : 'L', P = this.earP[i], T = this.earT[i], Q = this.earR[i]; P.target = clamp(-_t.z * 0.0042 - _t.y * 0.0035 + wind, -0.8, 0.6); Q.target = clamp(-_t.x * 0.0045 * s - _t.y * 0.0018, -0.5, 0.5); P.step(dt); Q.step(dt); T.target = P.x * 1.2; T.step(dt);
      // now and then an ear twitches by itself
      this.twitch[i] -= dt; if (this.twitch[i] < 0) { this.twitch[i] = 1.2 + this.rng() * 4; this.tw[i] = 1; } this.tw[i] = Math.max(0, this.tw[i] - dt * 6); const tw = Math.sin(this.tw[i] * Math.PI * 2) * this.tw[i] * 0.35 * (1 - clamp(I.v / 3));
      const back = p.earB + (i ? p.earR : p.earL), sprd = p.earS;
      B['ear' + L].quaternion.copy(R['ear' + L].q).multiply(q2.setFromEuler(_e.set(clamp(-back * 0.95 + P.x + tw * 0.4, -1.5, 0.75), s * (p.earY + back * 0.28 + tw), s * (-sprd * 0.7 + Q.x - Math.max(0, back) * 0.18), 'YXZ'))); B['earT' + L].quaternion.setFromEuler(_e.set(clamp(-back * 0.2 + T.x * 0.9, -0.9, 0.6), 0, s * Q.x * 0.5, 'XYZ'));
    }
    this.whisk.target = clamp(-_t.y * 0.002, -0.3, 0.3); this.whisk.step(dt); this.jig.target = clamp(-_t.y * 0.002, -0.4, 0.4); const q = Math.sin(this.time * 34) * 0.05 * (0.25 + p.nose), j = clamp(this.jig.x, -0.6, 0.6);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, L = i ? 'R' : 'L'; B['whisk' + L].quaternion.setFromEuler(_e.set(this.whisk.x * 0.8 + q, s * (0.42 * clamp(sp) - p.whis * 0.4 + q), s * this.whisk.x * 0.3, 'YXZ')); const c = B['cheek' + L], r = R['cheek' + L].p; c.position.set(r.x + s * 0.02 * p.cheek + s * 0.006 * Math.max(0, p.smile), r.y + 0.016 * j + 0.012 * p.smile - 0.004 * sp, r.z - 0.006 * sp); c.scale.setScalar(1 + 0.16 * p.cheek); }
    // the breath: the belly goes in and out, the ribs a little
    this.breathe += dt * TAU * lerp(1.1, 4.6, clamp(p.pant)); this.bel.target = clamp(-I.acc * 0.0, -0.1, 0.1); const b = Math.sin(this.breathe) * (0.35 + 0.9 * p.pant) * p.breath; this.sag(-0.011 * b);
  }
  /** the soft underside: it hangs where the weight of the world pulls it. On all fours: down. Upright the breast lies in and the belly is a pear; on his back or head down it slides the other way. (KEEL: how far each part goes towards the back when he stands up) */
  sag(breath) {
    const B = this.B, R = this.rest; q1.setFromRotationMatrix(_m.extractRotation(this.root.matrixWorld)).multiply(this.pivot.quaternion); q2.copy(q1).multiply(QH).invert(); _v.set(0, -1, 0).applyQuaternion(q2); q2.copy(q1).multiply(QC).invert(); _w.set(0, -1, 0).applyQuaternion(q2); const j = clamp(this.bel.x, -0.4, 0.4);
    for (let i = 0; i < 4; i++) { const K = KEEL[i], b = B[K[0]], r = R[K[0]].p, f = i / 3, y = 1 + lerp(_v.y, _w.y, f), z = lerp(_v.z, _w.z, f), k = ss(0.1, 1.05, y) + 0.3 * ss(1.1, 2, y); b.position.set(r.x, r.y + K[1] * k + K[3] * max(0, z) * k + (breath + 0.05 * j) * K[4], r.z + (K[2] + 0.02 * z) * k); }
  }
  /** eyes, lids, brows, jaw, tongue, nose */
  features(dt, p, lookX, lookY, lw, hold) {
    const B = this.B, R = this.rest, HS = this.X.HS;
    // blink: shut fast, open slower; never in the middle of a startled stare. A quick turn of the head brings one on
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.3 + this.rng() * 3.4; this.blink = p.eye > 1.3 ? 0 : 1; if (this.rng() < 0.2) this.blinkT = 0.22; } if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 7.5); const b = this.blink, bk = b > 0.62 ? smooth((1 - b) / 0.38) : smooth(b / 0.62);
    // the eyes never sit perfectly still: small jumps to a new spot a few times a second
    this.dartEye -= dt; if (this.dartEye < 0) { this.dartEye = 0.25 + this.rng() * 1.2; this.ex1 = (this.rng() - 0.5) * 0.2; this.ey1 = (this.rng() - 0.5) * 0.12; } const je = 1 - Math.exp(-40 * dt); this.ex += (this.ex1 - this.ex) * je; this.ey += (this.ey1 - this.ey) * je; this.pup += (p.pupil - this.pup) * (1 - Math.exp(-14 * dt));
    const lx = lookX + this.ex, ly = lookY + this.ey, ang = Math.max(0, p.brow), sad = Math.max(0, -p.brow), LD = this.X.lid, yaw0 = this.X.eye.yaw;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, L = i ? 'R' : 'L', e = this.eyes[i], open = clamp(p.eye * (1 - bk) * (1 - clamp(i ? p.lidR : p.lidL)), 0, 1.6), pitch = ly * 0.45 + 0.03;
      // where the rims of the two lids are (radians above straight ahead). The upper one follows the gaze, as real lids do
      const up = (open < 1 ? lerp(-0.3, 0.68, open) : lerp(0.68, LD.up, (open - 1) / 0.5)) + pitch * 0.4 * clamp(open) - 0.2 * ang * clamp(open), dn = (open < 1 ? lerp(-0.3, -0.58, open) : lerp(-0.58, -LD.down, (open - 1) / 0.5)) + 0.3 * p.squint * clamp(open) + 0.12 * Math.max(0, p.smile) * clamp(open);
      B['lidU' + L].quaternion.copy(R['lidU' + L].q).multiply(q1.setFromEuler(_e.set(LD.up - Math.min(LD.up, up), 0, s * (0.24 * ang - 0.2 * sad), 'ZXY'))); B['lidD' + L].quaternion.copy(R['lidD' + L].q).multiply(q1.setFromEuler(_e.set(-(dn + LD.down), 0, s * -0.1 * p.smile, 'ZXY')));
      aimEye(e.mat, lerp(-s * yaw0 * 0.3 + lx * 0.42, clamp(lx * 0.55 - s * yaw0 * 0.7, -0.75, 0.75), lw), pitch, up); e.u.uPupil.value = clamp(0.62 + (this.pup > 0 ? 0.2 : 0.09) * this.pup, 0.3, 0.86);
      const br = B['brow' + L], rb = R['brow' + L].p; br.position.set(rb.x - s * 0.004 * ang, rb.y + 0.02 * p.browA + 0.006 * Math.max(0, open - 1) - 0.01 * ang + 0.004 * sad, rb.z + 0.004 * ang); br.quaternion.setFromEuler(_e.set(0.12 * ang, 0, s * (0.3 * ang - 0.32 * sad), 'XYZ'));
      const pd = B['pad' + L], rp = R['pad' + L].p, sn = Math.sin(this.time * 41 + i) * 0.0022 * p.nose; pd.position.set(rp.x + s * 0.006 * Math.max(0, p.smile), rp.y + (0.014 * p.pad + 0.008 * p.smile) * HS + sn, rp.z - 0.006 * p.pad);
    }
    const gape = this.cheeseVisible ? lerp(p.mouth, Math.min(p.mouth, 0.22), clamp(p.bite * (1 - hold))) : p.mouth;      // (jaws full of cheese do not gape)
    { const o = clamp(gape, 0, 1.3); B.jaw.position.copy(R.jaw.p); B.jaw.position.z += 0.022 * o; B.jaw.position.y -= 0.004 * o; }          // (it drops and slides forward a little)
    B.jaw.quaternion.setFromEuler(_e.set(gape * 0.52 + (this.cheeseVisible ? p.bite * (1 - hold) * 0.3 : 0) + 0.05 * p.pant * (1 + Math.sin(this.breathe)) * (this.cheeseVisible && p.bite > 0.5 ? 0 : 1), 0, 0, 'XYZ')); const nw = Math.sin(this.time * 36) * p.nose + 0.4 * Math.sin(this.time * 23) * p.nose; B.nose.position.set(R.nose.p.x, R.nose.p.y + 0.004 * nw + 0.004 * p.pad, R.nose.p.z); B.nose.quaternion.setFromEuler(_e.set(-0.12 * nw - 0.2 * p.pad, 0.1 * Math.sin(this.time * 17) * p.nose, 0, 'XYZ'));
    const tg = clamp(p.tongue, 0, 1.4); B.tongue.position.set(R.tongue.p.x, R.tongue.p.y + 0.012 * tg, R.tongue.p.z + 0.085 * tg); B.tongue.quaternion.setFromEuler(_e.set(0.35 * tg + 0.05 * Math.sin(this.breathe) * p.pant, 0, 0, 'XYZ'));
  }
  /** tail and scarf: they live in the world */
  hang(dt) {
    const B = this.B, p = this.pose, I = this.I, S = this.size, w = this.root.matrixWorld, G = this.groundY ?? -1e9, sp = Math.hypot(I.v, I.vx);
    QR.setFromRotationMatrix(_m.extractRotation(w)); q1.copy(QR).multiply(this.pivot.quaternion); if (p.rx || p.rz || p.ry) q1.multiply(q2.setFromEuler(_e.set(p.rx, p.ry, p.rz, 'YXZ'))); this.back.set(0, 0, -1).applyQuaternion(q1); this.up.set(0, 1, 0).applyQuaternion(q1); this.side.set(1, 0, 0).applyQuaternion(q1);
    const T = this.tO; _v.copy(B.tail0.position).applyMatrix4(w); T.x = _v.x; T.y = _v.y; T.z = _v.z; T.S = S; T.ground = G; T.up0 = p.tailUp + (this.restPose ? 0 : 0.16 * p.pelvis); T.curl = p.tailC; T.swing = p.tailS - clamp(I.vx * 0.05 + I.ax * 0.002 + I.w * 0.07, -0.9, 0.9); T.whip = p.tailW; T.phase = this.phase; T.wag = 0.05 + 0.1 * Math.abs(p.tailS); T.stiff = p.tailK * (this.restPose ? 9 : 1); T.speed = sp; T.time = this.time + this.seed; T.go = I.dz; T.held = this.tailHeld; T.hi = this.tailHi; this.chain.step(dt, T);
    // links -> bones, in the frame of the root; the rings do not wind up along the way
    const D = this.chain.d; q2.copy(QR).invert(); _x.set(1, 0, 0); q3.identity(); for (let i = 0; i < this.tb.length; i++) { const j = i * 3; _z.set(-D[j], -D[j + 1], -D[j + 2]).applyQuaternion(q2); _x.addScaledVector(_z, -_x.dot(_z)).normalize(); _y.crossVectors(_z, _x); QW.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); this.tb[i].quaternion.copy(q3.invert()).multiply(QW); q3.copy(QW); }
    // the scarf: where the knot lets go of it, and the back it lies on
    const K = B.knot.matrixWorld, P = this.pins, C = this.X.cloth.exit; for (let s = 0; s < 2; s++) for (let c = 0; c < 3; c++) { const o = (s * 3 + c) * 3; _v.set((s ? -1 : 1) * (C[0] + (s ? -1 : 1) * (c - 1) * C[3]), C[1], C[2]).applyMatrix4(K); P[o] = _v.x; P[o + 1] = _v.y; P[o + 2] = _v.z; }
    const Q = this.body, ball = (i, b, x, y, z, r) => { _v.set(x, y, z).applyMatrix4(b.matrixWorld); Q[i * 4] = _v.x; Q[i * 4 + 1] = _v.y; Q[i * 4 + 2] = _v.z; Q[i * 4 + 3] = r * S; }; ball(0, B.hips, 0, 0.02, -0.06, 0.305); ball(1, B.loin, 0, -0.03, 0.03, 0.29); ball(2, B.spine, 0, -0.03, 0.0, 0.265); ball(3, B.chest, 0, 0.025, 0.03, 0.225); ball(4, B.head, 0, 0.05, 0.0, 0.17);
    const O = this.sO; O.S = S; O.ground = G; O.speed = sp + 0.4 * Math.abs(I.vyw || 0); O.time = this.time + this.seed; O.held = this.scarfHeld; this.windS.copy(this.wind); this.windS.y += this.gust * S; this.scarf.step(dt, P, O); this.scarf.mesh.visible = this.root.visible;
  }
  /** a point of him in the world: 'head', 'nose', 'mouth', 'handL', 'tail' (its tip), ... or any bone */
  point(name, out = new THREE.Vector3()) { if (name === 'tail') { const X = this.chain.x, n = X.length; return out.set(X[n - 3], X[n - 2], X[n - 1]); } if (name === 'mouth') return this.cheese.getWorldPosition(out); return (this.B[name] || this.B.head).getWorldPosition(out); }
}

/** two bones from joint J to W: turns the upper one (QU, in the pivot's space) and returns the bend. pole: where the knee / the elbow points */
function limb(J, W, a, b, px, py, pz, back) {
  let dx = W.x - J.x, dy = W.y - J.y, dz = W.z - J.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5; dx /= d; dy /= d; dz /= d; d = clamp(d, Math.abs(a - b) + 0.012, (a + b) * 0.997);
  let k = px * dx + py * dy + pz * dz; px -= k * dx; py -= k * dy; pz -= k * dz; k = 1 / (Math.sqrt(px * px + py * py + pz * pz) || 1e-5); px *= k; py *= k; pz *= k;
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), m = back ? -1 : 1; _y.set(-(dx * ca + px * sa), -(dy * ca + py * sa), -(dz * ca + pz * sa)); _x.set((py * dz - pz * dy) * m, (pz * dx - px * dz) * m, (px * dy - py * dx) * m); _z.crossVectors(_x, _y); QU.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  return Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
}
const R0 = (u) => 0.5 + 0.5 * Math.cos(TAU * (u - 0.48));          // (longest in the long flight of each bound)
/** the soft underside, from the groin to the breast: bone, how far it lies in when he stands up, how far it slides, how much further when he hangs head down, its share of the breath */
const KEEL = [['keelC', 0.12, 0.0, 0.05, 0.4], ['keelB', 0.0, 0.0, 0.06, 0.9], ['belly', 0.1, 0.0, -0.02, 1], ['keelA', 0.15, 0.0, -0.06, 0.6]];
/** how much the common steering layer (nose first, hind end after, the lean) does in a state */
const STEER = { run: 1, air: 1, carry: 1, slide: 1, squeeze: 0.6, surf: 0.25, caught: 0, thrown: 0, hang: 0, climb: 0, roll: 0, tumble: 0, flat: 0 };
const SIDES = [['L', 1], ['R', -1]], AX = new THREE.Vector3(1, 0, 0);
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _v = V(), _t = V(), _w = V(), _j = V(), _x = V(), _y = V(), _z = V(), PH = V(), PC = V(), PN = V(), PD = V(), TAILAT = V(), QS = Q(), QH = Q(), QC = Q(), QN = Q(), QD = Q(), QA = Q(), QF = Q(), QU = Q(), QW = Q(), QR = Q(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), q5 = Q(), _q = Q(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
void ss; void FACE_KEYS; void FACES; void copyPose; void stand;
