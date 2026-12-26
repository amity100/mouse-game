// ACT III, THE STOREROOM. Two men, one burnt pan, and a rat who only wants to get past them.
//
// THE SHOT LIST (seconds from the start of `escape`; the finger's part in brackets)
//   escape     0.0  the dark back corridor, the lens behind him; far away a lit doorway, two giants in it, shouting. The kitchen is dead behind him.
//              0.9  the bearded one kicks the burnt pot out of the door in his rage. ONE KICK, THREE THREATS, met in the opposite order:
//                   the pot strikes the door's bar (which falls across the sill), flies up against the wall, where the big lantern is hooked up out of
//                   the way (it comes loose and swings right across the corridor, its light with it), falls and comes bounding down the middle at him.
//              3.4  the pot (step aside)      4.2  the lantern (flat, under it)      5.6  the bar on the sill (over it: a leap out of the dark into the light)
//   storeroom  5.9  he sees them. Left, and under the long bench. No music. The lens right down with him: planks overhead, straw, a cork - and out there on the lit
//                   floor four boots and all the shouting. He hardly dares to put his feet down.
//              7.4  the garlic hangs down to the floor (flat, under it)      8.6  a mousetrap, set (round it). It goes off behind him anyway: his tail.
//                   What the trap throws over is a jar, and the jar rolls after him.
//   face       9.9  a heel as big as a house comes down in front of his nose. He stands. The jar rolls past him, out into the light: clink, against the heel.
//                   The shouting stops in the middle of a word. Nobody breathes. Then the man bends down, and between his own boots there is his face, upside down,
//                   bigger than the picture. "...TOPO." - and they all three scream.
//   panic     14.2  round the two of them, the lens low and outside, the giants always in the middle of it, always in each other's way:
//                   the burnt pan from above (step aside)      the rolling pin low over the floor (over it) - into the other one's shin
//                   the pin from above (step aside)            and both of them dive for the same spot (get out of it)
//   bonk      20.2  from the floor: two foreheads. The pin whirls away out of his hand - into the leg of the trestle that carries the great Parmesan.
//   domino    21.6  from the front: he runs for his life, behind him the wheel comes down and strikes the first shelf, and that the next, and that the next.
//                   a keg that overtakes him (step aside), past the lens and through the boards of the end wall: gold light on his face
//                   a salame that rolls across the whole way (over it)      a plank that falls across it (flat, under it) - the wheel goes through it like nothing
//   gap       26.2  through the old wall: the lens goes first, he shoots out after it - and the wheel jams in the hole behind him like a cork. Somewhere
//                   behind a ton of cheese somebody shouts, very small, "TOPO!!!"
//
// Places (x east, z south): src/look/storeroom.js ST. The things that move: src/film/storeprops.js.
import * as THREE from 'three';
import { RunClip, CineClip } from '../game/game.js';
import { Path } from '../game/path.js';
import * as PR from '../world/props.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import { Toppling, KINDS } from '../game/debris.js';
import { V, TAU, H2, GRAV, mesh, propMesh, win, Solid, Falling, Blow } from './stage.js';
import * as FP from './props.js';
import * as SP3 from './storeprops.js';
import { buildStoreroomSet, ST } from '../look/storeroom.js';
import { Actor, HOLD, discBody, barBody, legsBody, handsBody } from './actor.js';
import { clamp, lerp, smooth, damp, ease } from '../engine/util.js';

const _f = {}, _g = {}, _v = V(), _w = V(), _u = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), _e = new THREE.Euler();
const D2R = Math.PI / 180;

/** a thing that is struck from place to place: K = [{ t, p: [x, y, z] }], a throw between each two of them; past the last it goes on along the floor, slower and slower */
export const flight = (K, slow = 1.2) => (t, out = V()) => {
  const n = K.length; if (t <= K[0].t) return out.set(...K[0].p);
  if (t >= K[n - 1].t) { const a = K[n - 2], b = K[n - 1], T = b.t - a.t, u = (1 - Math.exp(-slow * (t - b.t))) / slow; return out.set(b.p[0] + (b.p[0] - a.p[0]) / T * u, b.p[1], b.p[2] + (b.p[2] - a.p[2]) / T * u); }
  let i = 1; while (t > K[i].t) i++; const a = K[i - 1], b = K[i], T = b.t - a.t, u = t - a.t, k = u / T; return out.set(lerp(a.p[0], b.p[0], k), a.p[1] + ((b.p[1] - a.p[1]) / T + 0.5 * GRAV * T) * u - 0.5 * GRAV * u * u, lerp(a.p[2], b.p[2], k));
};
/** numbers along the way: [{ s, ... }] */
const keyed = (K, s, o) => { let i = 0; while (i < K.length - 2 && s > K[i + 1].s) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = b.s > a.s ? smooth((s - a.s) / (b.s - a.s)) : 1; for (const n in a) o[n] = lerp(a[n], b[n] ?? a[n], u); return o; };
const inst = (fn, n) => { const b = new FacetBuilder(); fn(b); const im = new THREE.InstancedMesh(b.build(), VFACET, n); im.castShadow = im.receiveShadow = true; im.layers.enable(3); im.frustumCulled = false; return im; };

/** after his own movement: his face turned to a point, the crown of his head towards `up` - however he hangs there. w: how much of it */
const faceTo = (h, at, up, w) => {
  if (w < 0.01) return; const B = h.B;
  for (const [bone, k] of [[B.neck, 0.45], [B.head, 1]]) {
    B.head.updateWorldMatrix(true, false); B.head.matrixWorld.decompose(_u, _q, _s); const z = _v.copy(at).sub(_u).normalize(), x = _w.crossVectors(up, z).normalize(), y = _s.crossVectors(z, x); _m.makeBasis(x, y, z); _q2.setFromRotationMatrix(_m).multiply(_q.invert());
    _q.identity().slerp(_q2, w * k); bone.getWorldQuaternion(_q2).premultiply(_q); bone.parent.getWorldQuaternion(_q).invert(); bone.quaternion.copy(_q.multiply(_q2));
  }
};

export function buildStoreroomFilm(game, X) {
  const { SP, CAM } = X, mouse = game.mouse, dir = game.director, scene = game.scene, pl = game.player, D = game.debris, fx = game.fx, au = () => game.audio, rat = mouse.root.position;
  const hazards = [], groups = [], show = (o, v) => { if (o.visible !== v) o.visible = v; }, add = (o, vis = false) => { scene.add(o); o.visible = vis; groups.push(o); return o; }, buzz = (n) => navigator.vibrate?.(n);
  D.warm(['onion', 'stave', 'hoop', 'plank', 'beam', 'brick', 'chip', 'shard', 'crumb', 'jar', 'bottle', 'cheese', 'can', 'pot', 'potS', 'sack', 'crate', 'box', 'salame', 'loaf']);

  // ================================================================== the set, and what of the house is to be seen when
  const SET = buildStoreroomSet(); scene.add(SET.root); SET.root.visible = false;
  for (const p of SET.practicals) game.app.lights?.practicals.push({ ...p, color: new THREE.Color(p.color), base: p.intensity, seed: Math.random() * 100, next: 99 });
  game.app.kitchen?.fx?.wet?.push(...SET.wet);
  const K = game.app.kitchen?.root, named = (n) => K?.getObjectByName(n);
  const kitchenOnly = K ? [named('shell'), named('big'), named('small'), named('foliage'), named('cloth'), ...K.children.filter((o) => !o.name && o !== game.app.kitchen.fx?.rays?.mesh)].filter(Boolean) : [], corridorOnly = [named('corridor'), named('corridorBig')].filter(Boolean);
  const setVis = (z) => { const inK = z < 24.5, inS = z > 150; for (const o of kitchenOnly) show(o, inK); for (const o of corridorOnly) show(o, !inS); show(SET.root, true); show(SET.walls, !inK); };
  const restoreVis = () => { for (const o of kitchenOnly) o.visible = true; for (const o of corridorOnly) o.visible = true; };

  // ================================================================== the two men
  const cast = game.cast, A = new Actor(game, cast.handA(), { voice: 'handA', seed: 34, power: 1.2 }), B = new Actor(game, cast.handB(), { voice: 'handB', seed: 21, power: 1.15 }), men = [A, B];
  const AX = 72.6, BX = 57.6, MZ = 184;      // (where they quarrel: he has his back to the bench)
  const PIN = { len: 8.6, m: mesh((b) => SP3.mattarello(b)) }, PAN = { r: 2.0, m: mesh((b) => SP3.burntPan(b)) }, PINH = { pos: [0.75, -1.6, 0.5], rot: [0, Math.PI, 0] };
  const armed = () => { A.hold('R', PIN.m, PINH); B.hold('R', PAN.m, HOLD.pan(PAN.r + 2.1)); };
  PIN.tool = { tip: () => A.tip('R', [PIN.len - 1.4, 0, 0]), body: barBody(PIN.m, [2.2, 0, 0], [PIN.len - 0.3, 0, 0], 0.5) }; PAN.tool = { tip: () => B.tip('R', [0, -0.3, 0]), body: discBody(PAN.m, PAN.r) };
  const quarrel = (at = 0) => { A.enter(AX, MZ, -H2, 'argue_a1', { at }); B.enter(BX, MZ, H2, 'argue_b1', { at }); armed(); };
  const slam = (g, x, z, k = 1, wood = true) => { au()?.sfx(wood ? 'thunk' : 'pan', 1.2 * k); if (!wood) au()?.sfx('clang', k); au()?.sfx('thud', 1.1 * k); dir.impact(0.65 * k, 0, 0.5 * k); g.stop(0.04); buzz(35); fx.dust(x, 0, z, 16, 10, 0.9); fx.sparks(x, 0.4, z, wood ? 5 : 16); D.blast(x, 0, z, 13, 20 * k); };

  // ================================================================== the lens of the runs in here: in the way's own frame. back / side (+ his right) / up; aimed ahead / across / aim. Its heading is calmer than his
  const LN = { h: 0, x: 0, y: 0, k: {}, on: false };
  const shot = (K) => function (g, dt) {
    const c = this, f = c.frame, k = keyed(K, c.s, LN.k); c.lensFn?.(g, k, dt);
    if (dt <= 0 || !LN.on) { LN.h = f.heading; LN.x = pl.x; LN.y = pl.y; LN.on = true; } else { LN.h += Math.atan2(Math.sin(f.heading - LN.h), Math.cos(f.heading - LN.h)) * (1 - Math.exp(-(k.turn ?? 5.5) * dt)); LN.x = damp(LN.x, pl.x, 9, dt); LN.y = damp(LN.y, pl.y, 7, dt); }
    const sn = Math.sin(LN.h), cs = Math.cos(LN.h), bx = f.x + f.rx * LN.x * k.follow, bz = f.z + f.rz * LN.x * k.follow, by = f.y + LN.y * (k.fy ?? 0.3);
    let x = bx - sn * k.back - cs * k.side, z = bz - cs * k.back + sn * k.side; if (k.x0 !== undefined) x = clamp(x, k.x0, k.x1);
    dir.free(x, by + k.up, z, bx + sn * k.ahead - cs * k.across, by + k.aim, bz + cs * k.ahead + sn * k.across, k.fov, (k.roll || 0) - clamp(pl.vx * 0.003, -0.05, 0.05), 105);
  };
  /** a run with such a lens: it is there from the very first picture on (a retry's too) */
  const run = (o, keys) => { const c = new RunClip(game, o), sh = shot(keys), up = o.onUpdate; c.shot = sh; c.onUpdate = (g, c, dt) => { up?.(g, c, dt); c.shot(g, dt); }; c.enter = function (s, p) { RunClip.prototype.enter.call(this, s, p); LN.on = false; this.shot(g_(), 0); }; return c; }, g_ = () => game;
  const NEXT = {};      // what each clip needs to begin with (the men in their places ...), whether one comes from the clip before or from a retry
  const once = (E, k, on) => { if (on && !E[k]) { E[k] = true; return true; } return false; };

  // ================================================================== I. THE CORRIDOR
  // One way for the first two clips: down the middle, over the sill, left, and down under the bench
  const PC = new Path([{ x: 62, z: 24 }, { x: 62, z: 141, r: 12 }, { x: 82.5, z: 153, r: 12 }, { x: 82.5, z: 214 }]); PC.lw = 2.6;
  const S = (z) => { if (z < 134) return z - 24; for (let s = 105; s < PC.length; s += 0.1) if (PC.at(s, _g).z >= z) return s; return PC.length; };
  const ESC = { s0: S(40), s1: S(138.5) }, HID = { s1: S(182.6) };
  // --- the pot: what is left of the sauce
  const POT = { s: S(97), K: 2.5 }, POT_K = [{ t: 0, p: [70.4, 1.5, 176.6] }, { t: 0.62, p: [66.4, 2.6, 136.6] }, { t: 1.15, p: [72.6, 11.4, 112] }, { t: 1.72, p: [66.8, 1.7, 106] }, { t: 2.1, p: [64.2, 1.6, 101.2] }, { t: 2.36, p: [62.7, 1.6, 98.3] }, { t: 2.5, p: [62.1, 1.6, 97] }], potFly = flight(POT_K, 0.6), potP = V();
  const solid = (path, o) => { const h = new Solid(game, path, o); hazards.push(h); return h; };
  const potM = mesh((b) => { PR.pot(b, 0, -1.3, 0, { r: 1.7, h: 2.6, color: 0x3c3438, metal: 0.8, rough: 0.5, inside: 0x140a08, seg: 11 }); for (let i = 0; i < 6; i++) b.add(new THREE.IcosahedronGeometry(0.5, 0), { pos: [Math.sin(i * 1.05) * 1.66, 0.9 - 0.3 * (i % 3), Math.cos(i * 1.05) * 1.66], scale: [0.9, 1.5 + 0.4 * (i % 2), 0.9], color: 0x5a1a0e, rough: 0.55, tone: 0.3 }); }), potG = new THREE.Group(); potG.add(potM);
  const pot = solid(PC, { s: POT.s, id: 'pot', still: false, mesh: potG, how: 'spin', lead: 200, linger: 60, boxes: (tti) => { potFly(POT.K - tti, potP); const x = potP.x - 62, z = potP.z - 97; return tti > 1.1 ? [] : [{ x0: x - 1.5, x1: x + 1.5, y0: potP.y - 1.6, y1: potP.y + 1.4, z0: z - 1.4, z1: z + 1.4 }]; }, lanes: [0], kind: 'lane',
    move(tti, root, dt, g) {
      const t = POT.K - tti, E = this.E ||= {}; potFly(t, potP); potG.position.set(potP.x - 62, potP.y, potP.z - 97); const lay = smooth((t - 1.2) / 0.5); potM.rotation.set(0, 0, H2 * lay); potG.rotation.set(t > 0 ? -9 * t + 2.4 * smooth(t / 3) : 0, 0, t > 0 ? 0.7 * Math.sin(t * 7) * (1 - lay) : 0);
      if (dt > 0) { for (const [i, k] of [[1, 1.1], [2, 1.2], [3, 0.9], [4, 0.6], [5, 0.4]]) if (once(E, i, t >= POT_K[i].t)) { const q = POT_K[i].p; au()?.sfx(i === 2 ? 'clang' : 'pot', k); fx.sparks(q[0], q[1], q[2], i < 3 ? 14 : 5); if (i > 2) { fx.dust(q[0], 0, q[2], 5, 4); if (i === 3) dir.impact(0.18, 0, 0.1); } if (i === 1) barS.go = true; if (i === 2) { lamp.go = true; dir.impact(0.2, 1, 0); } } }
    }, restore() { this.E = {}; } });
  // --- the lantern, hooked up to the wall out of the way - till now: right across the corridor, at his height, and all the light in here with it
  const LAN = { x: 62, y: 36, z: 112, L: 30.9, a0: 0.372, w: 2.1, t0: 2.23 }, lanG = new THREE.Group(), lanA = new THREE.Group();
  { const ch = mesh((b) => FP.chain(b, LAN.L, 0)), fr = mesh((b) => SP3.lantern(b)), gl = mesh((b) => SP3.lantern(b, 'glass'), false); fr.position.y = gl.position.y = -LAN.L; lanA.add(ch, fr, gl); lanG.add(lanA); lanA.position.y = LAN.y; }
  const lanAt = (tti) => { const u = LAN.t0 - tti; return u <= 0 ? LAN.a0 : LAN.a0 * Math.cos(LAN.w * u) * Math.exp(-0.05 * u); };
  const lamp = solid(PC, { s: S(LAN.z), id: 'lantern', still: false, mesh: lanG, how: 'bonk', lead: 200, linger: 60, kind: 'high', lanes: [-1, 0, 1], boxes: (tti) => { const a = lanAt(tti), x = Math.sin(a) * (LAN.L + 2.4), y = LAN.y - Math.cos(a) * (LAN.L + 4.1); return [{ x0: x - 1.3, x1: x + 1.3, y0: y, y1: y + 4.4, z0: -1.2, z1: 1.2 }]; },
    move(tti, root, dt) {
      const a = lamp.go || tti < LAN.t0 - 0.4 ? lanAt(tti) : LAN.a0; lanA.rotation.set(0.05 * Math.sin(tti * 5), 0, a);
      const x = LAN.x + Math.sin(a) * (LAN.L + 2.4), y = LAN.y - Math.cos(a) * (LAN.L + 2.4); if (dt > 0 && tti > -2.4) game.app.lights?.flare?.(x, y, LAN.z, 0xffa552, 3.4, dt / 0.12, 27);
      if (tti < 0.2 && tti > -0.4 && once(this.E ||= {}, 'w', true)) au()?.sfx('whoosh', 1);
    }, restore() { this.E = {}; this.go = false; } });
  // --- the door's bar: it stood against the jamb. A basket of onions stood there too
  const BAR = { z: 134.4, x: 70.4, len: 17.4 }, barM = mesh((b) => { b.add(new THREE.BoxGeometry(1.15, BAR.len, 1.15), { pos: [0, BAR.len / 2, 0], color: 0x6a4a30, color2: 0x9a744a, rough: 0.85, tone: 0.2, jit: 0.05 }); for (const y of [1.2, BAR.len - 1.2]) b.add(new THREE.BoxGeometry(1.3, 0.5, 1.3), { pos: [0, y, 0], color: 0x2a282e, metal: 0.65, rough: 0.5, tone: 0.2 }); });
  const barF = new Toppling({ len: BAR.len, max: H2 - 0.03, start: 0.1, e: 0.2 }), barA = (t) => (t > 0 ? barF.angle(t) : 0.1);
  const barS = solid(PC, { s: S(BAR.z), id: 'doorbar', still: false, mesh: barM, how: 'trip', lead: 200, linger: 40, boxes: () => (barA(barS.t ?? 9) > 1.2 ? [{ x0: BAR.x - 62 - BAR.len, x1: BAR.x - 62 + 0.6, y0: 0, y1: 1.2, z0: -0.6, z1: 0.6 }] : []), kind: 'low', lanes: [-1, 0, 1],
    move(tti, root, dt, g) {
      if (this.go) this.t = (this.t || 0) + dt; else this.t = tti < 3.3 ? 9 : 0; const a = barA(this.t); barM.position.set(BAR.x - 62, 0, 0); barM.rotation.set(0, 0, Math.max(0.1, a));
      if (this.go && dt > 0 && once(this.E ||= {}, 'land', a > 1.45)) { au()?.sfx('thunk', 1.2); au()?.sfx('thud', 0.8); fx.dust(56, 0, BAR.z, 10, 7, 0.8); for (let i = 0; i < 7; i++) D.spawn('onion', V(54.5 + 2.4 * D.rnd(), 1.2 + D.rnd(), BAR.z - 1 + 2 * D.rnd()), V(4 + 12 * D.rnd(), 14 + 12 * D.rnd(), -7 + 9 * D.rnd()), V(D.rnd() * 9, 0, D.rnd() * 9)); }
    }, restore() { this.E = {}; this.go = false; this.t = undefined; } });
  // --- the garlic, hung up under the bench where it is cool: down to the floor, nearly
  const GAR = { s: S(163.4), y: 7.4, list: [] }, garG = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = mesh((b) => SP3.plait(b, 6.1 + 0.25 * Math.sin(i * 2.3), i)); m.position.set(-4.4 + i * 1.72, GAR.y, 0.4 * Math.sin(i * 1.9)); garG.add(m); GAR.list.push(m); }
  const garlic = solid(PC, { s: GAR.s, id: 'garlic', still: true, mesh: garG, how: 'bonk', boxes: [{ x0: -4.9, x1: 4.9, y0: 0.82, y1: 7.4, z0: -0.7, z1: 0.9 }], kind: 'high', lanes: [-1, 0, 1], move(tti) { const k = tti < 0 ? Math.exp(tti * 1.3) : 0, t = -tti; GAR.list.forEach((m, i) => { const d = Math.exp(-0.5 * Math.abs(m.position.x + (garlic.px || 0))); m.rotation.set(0.5 * k * d * Math.sin(t * 8 + 0.4) + 0.02 * Math.sin(t * 2 + i), 0, 0.14 * k * d * Math.sin(t * 6 + i)); }); if (tti > 0) this.px = pl.x; } });
  // --- the trap. It is set for somebody like him
  const TRP = { s: S(172.6), jar: V(84.4, 0.95, 175.4) }, trapG = new THREE.Group(), trapB = mesh((b) => SP3.trap(b)), trapA = mesh((b) => SP3.trap(b, 'bar')), trapC = new THREE.Group(); trapC.add(trapB, trapA); trapA.position.y = 0.46; trapG.add(trapC);
  const trap = solid(PC, { s: TRP.s, id: 'trap', still: true, mesh: trapG, how: 'trip', boxes: [{ x0: -1.45, x1: 1.45, y0: 0, y1: 1.5, z0: -2.5, z1: 2.4 }], lanes: [0], kind: 'lane',
    move(tti, root, dt, g) {
      if (tti < -0.14 && !this.t && dt > 0) { this.t = 1e-4; au()?.sfx('clang', 0.9); au()?.sfx('chop', 1.4); g.stop(0.03); dir.impact(0.4, 1, 0.2); buzz(25); fx.sparks(root.position.x, 0.8, root.position.z, 8); mouse.flinch?.(1); JAR.t = Math.max(JAR.t, 0); }
      const t = this.t ? (this.t += dt) : 0, a = t ? Math.min(Math.PI, 40 * t * t * 30) : 0; trapA.rotation.x = a > 3.1 ? Math.PI : a; const T = 0.36, u = Math.min(t, T); trapC.position.y = t < T ? 7 * u * (T - u) * 4 : 0; trapC.rotation.set(t < T ? -1.6 * Math.sin(u / T * Math.PI) : 0, t ? 0.9 * smooth(t / T) : 0, 0);
    }, restore() { this.t = 0; } });
  // --- the jar it throws over: past him, out into the light, to the heel
  const JAR = { t: -1, m: mesh((b) => { b.push([0, 0, 0], [0, 0, H2]); PR.jar(b, 0, -1.2, 0, { r: 0.92, h: 2.4 }); b.pop(); }), T: 1.95, heel: V(77.2, 0.95, 184.3), from: TRP.jar, p: V() }; add(JAR.m);
  const jarMove = (dt) => { if (JAR.t >= 0) JAR.t += dt; const u = clamp(JAR.t / JAR.T), e = 1 - (1 - u) ** 1.7, a = JAR.from, b = JAR.heel, bow = Math.sin(Math.PI * e) * 1.2, back = JAR.t > JAR.T ? 0.5 * Math.exp(-3 * (JAR.t - JAR.T)) * Math.sin((JAR.t - JAR.T) * 9) : 0; JAR.p.set(lerp(a.x, b.x, e) + bow + back, 0.95, lerp(a.z, b.z, e) + bow * 0.3); JAR.m.position.copy(JAR.p); JAR.m.rotation.set(e * 11 + back * 1.1, -0.62 + 0.25 * e, 0, 'YXZ'); };

  // --- the row, as one hears it from out there: whose turn it is is up to the lungs
  const ROW = [[0.1, A, 'MA COSA HAI FATTO?!'], [1.0, A, 'È TUTTO BRUCIATO!'], [2.3, B, 'NON È COLPA MIA!'], [3.7, A, 'SEI UN DISASTRO!'], [4.9, B, 'E TU ALLORA?!'], [6.4, A, 'TI HO DETTO MILLE VOLTE!'], [7.7, B, "MA CHE C'ENTRO IO?!"], [8.7, A, 'GUARDAMI QUANDO TI PARLO!'], [9.8, B, 'MA IO...']];
  const CS = { t: 0, E: {} };
  const row = (t, bubbles) => { for (const [a, who, l] of ROW) if (t >= a && t < a + 0.5 && once(CS.E, l, true)) { who.say(l, { key: 'row' + a, quiet: !bubbles, life: 1.1, size: 0.72 }); who.h.feel?.('anger', 1, 0.15); } };
  NEXT.escape = (s) => { CS.t = (s - ESC.s0) / SP; CS.E = {}; quarrel(0.4); JAR.t = -1; };
  const escCast = (c, dt) => {
    const t = CS.t = CS.t + dt, tti = (POT.s - c.s) / SP; row(t, false);
    if (c === esc) {
      if (tti < POT.K + 0.55 && tti > 0.5 && once(CS.E, 'kick', true)) { A.m.turnTo(Math.PI, { speed: 7 }); CS.b = A.m.hit('kick_low', { target: V(70.4, 1.3, 176.6), time: Math.max(0.12, tti - POT.K), step: 8, onHit: () => { au()?.sfx('pot', 1.3); fx.sparks(70.4, 1.2, 176.6, 10); } }); }
      if (CS.b && !CS.b.hit) CS.b.time = Math.max(0.001, tti - POT.K);
      if (tti < POT.K - 0.9 && once(CS.E, 'back', true)) { CS.b = null; A.m.walkTo(AX, MZ, { face: -H2, time: 1.2, onDone: () => { if (c === game.clip || hid === game.clip) A.play('argue_a1', { at: 2.5, fade: 0.4 }); } }); }
    }
  };
  const BACK = { back: 10.2, side: 0, up: 5.4, ahead: 12.5, across: 0, aim: 4.3, fov: 46, follow: 0.62, turn: 5 };
  const esc = run({
    name: 'escape', path: PC, speed: SP, s0: ESC.s0, s1: ESC.s1,
    onEnter(g, c) { g.quiet = true; NEXT.escape(c.s); dir.headingInit = false; mouse.root.visible = true; mouse.cheeseVisible = true; pl.soft = 1; au()?.scene('chase2'); },
    onUpdate() { mouse.fear = 0.35; },
  }, [{ s: ESC.s0, ...BACK, back: 8.6, up: 3.4, aim: 6.2, fov: 40, ahead: 20 }, { s: S(68), ...BACK, fov: 42, ahead: 16 }, { s: S(108), ...BACK }, { s: S(126), ...BACK, up: 4.2, aim: 5 }, { s: ESC.s1, ...BACK, up: 4.4, back: 9.4, aim: 6.4, across: 1.5, fov: 52 }]);
  esc.hazards.push(pot, lamp, barS);

  // ================================================================== II. UNDER THE BENCH
  const UND = { back: 7.4, side: -2.0, up: 1.95, ahead: 9, across: 3.2, aim: 2.7, fov: 56, follow: 0.35, turn: 4, fy: 0.15 };
  const hid = run({
    name: 'storeroom', path: PC, speed: SP, s0: ESC.s1, s1: HID.s1, pace: (s) => lerp(1, 0.54, smooth((s - S(141)) / 13)) * lerp(1, 0.8, smooth((s - S(174)) / 7)),
    onEnter(g, c) { g.quiet = true; if (!A.on || !B.on) quarrel(1); CS.t = 6; CS.E = {}; CS.b = null; if (c.s < TRP.s) JAR.t = -1; dir.headingInit = false; mouse.root.visible = true; au()?.music(false, 0.7); },
    onUpdate(g, c, dt) { mouse.fear = 0.75; mouse.lookBack = 0; if (c.s > S(150)) mouse.lookAt?.(_eye.set(75, 5, 184)); if (c.s > S(178.6) && once(CS.E, 'heel', true)) { A.m.shove(null, 15); } },
    leave() { mouse.fear = 0; mouse.lookAt?.(null); },
  }, [{ s: ESC.s1, ...BACK, up: 4.4, back: 9.4, aim: 6.4, across: 1.5, fov: 52, turn: 2.2 }, { s: S(149), ...UND, back: 8.6, side: 0.5, up: 2.8, across: 5, aim: 4.4, turn: 2.6 }, { s: S(157), ...UND }, { s: S(171), ...UND, across: 3.8 }, { s: HID.s1, ...UND, back: 7, side: -2.4, across: 4.6, aim: 2.9, fov: 58 }]), _eye = V();
  hid.hazards.push(garlic, trap);

  // ================================================================== III. THE FACE
  const FC = { dur: 4.5, E: {}, x: 82.5, z: 182.6, down: 1.35, close: 2.42, him: 3.02, yell: 3.72, up: 0, at: V(), DOWN: V(0, -1, 0) };
  const face = new CineClip(game, {
    name: 'face', dur: FC.dur, bars: false, skippable: true, dof: 0.35,
    onEnter(g) {
      FC.E = {}; FC.up = 0; g.quiet = true; pl.reset(0); mouse.override = null; dir.held(0.5); dir.blend(0.5); if (!A.on || !B.on) quarrel(1); if (JAR.t < 0) JAR.t = 1.0; mouse.root.visible = true;
      A.enter(A.pos.x > 70 ? A.pos.x : AX, MZ, -H2, A.m.base?.name || 'argue_a1', { at: A.m.base?.t ?? 3 }); armed();
    },
    onUpdate(g, c, t, dt) {
      const E = FC.E, r = mouse.root; g.groundY = 0;
      if (once(E, 'heel', t > 0.02)) { au()?.sfx('stomp', 1.3); au()?.sfx('thud', 1); dir.impact(0.5, 1, 0.4); fx.dust(78, 0, MZ + 0.5, 12, 6, 0.8); buzz(30); }
      if (once(E, 'clink', JAR.t > JAR.T)) { au()?.sfx('glass', 0.8); fx.sparks(JAR.heel.x, 0.9, JAR.heel.z, 4); for (const m of men) { m.h.feel?.('surprise', 0.8, 0.05); m.play('idle_a', { fade: 0.35 }); } au()?.scene('silence'); FC.t0 = t; }
      // he stands, one paw up, and does not breathe
      r.position.set(FC.x, 0, FC.z); const turn = smooth((t - 0.95) / 0.4); r.rotation.set(0, lerp(0, -1.25, turn), 0); mouse.setState('freeze', 0.12); const big = smooth((t - 2.5) / 0.2), aw = smooth((t - FC.yell) / 0.06); mouse.override = (p) => { p.eye = lerp(1.15, 1.6, big); p.brow = -0.8; p.mouth = aw; };
      // --- his boots shift; he bends down to see what that was
      if (once(E, 'peer', t > FC.down - 0.2)) A.play('peer_down', { marker: 'low', by: FC.close - FC.down + 0.2, fade: 0.3 }); if (once(E, 'b', t > 1.15)) { B.look(V(77, 1, 184)); B.m.lean?.(0, 0.3); }
      FC.up = smooth((t - 1.75) / 0.5); FC.at.set(FC.x - 0.3, 1.6, FC.z); A.h.feel?.(aw ? 'scream' : t > FC.him + 0.25 ? 'surprise' : 'curious', aw ? 1 : 0.9, 0.07);
      if (once(E, 'topo', t > FC.him + 0.2)) A.say('...TOPO.', { key: 'fc', power: 0.5, at: [0.5, 0.8], life: 0.8, size: 0.7 });
      if (once(E, 'yell', t > FC.yell)) { A.say('TOPO!!!', { key: 'fc2', power: 2, at: [0.5, 0.13] }); au()?.sfx('squeak', 1.3); au()?.sfx('sting', 0.8); dir.impact(0.6, 1, 0.2); buzz(60); B.play('startle_back_b', { fade: 0.08 }); B.say('AAAH!', { key: 'fc3', quiet: true }); }
      // --- the pictures: beside him under the bench; his face; what he sees; all of them
      if (t < FC.down) { const u = smooth(t / FC.down); dir.free(lerp(85.6, 85.9, u), 1.9, lerp(175.6, 177.2, u), 77.6, lerp(2.6, 3.0, u), 185.2, lerp(56, 52, u), 0.02, 100); g.focusAt(FC.x, 1.2, FC.z); }
      else if (t < FC.close) { if (once(E, 'c1', true)) dir.cut(); const u = (t - FC.down) / (FC.close - FC.down); dir.free(86.6 - 0.8 * u, 2.0, 181.2 + 0.3 * u, 74, 3.4, 184.2, 50, -0.02, 100); g.focusAt(74, 3, 184); }
      else if (t < FC.him) { if (once(E, 'c2', true)) dir.cut(); const u = (t - FC.close) / (FC.him - FC.close); dir.free(FC.x - 4.6 + 0.4 * u, 1.5, FC.z + 0.7, FC.x + 0.3, 1.35, FC.z, 42 - 4 * u, 0.03, 90); g.focusAt(FC.x, 1.3, FC.z); }
      else { if (once(E, 'c3', true)) dir.cut(); const h = A.m.headPos(_v), u = (t - FC.him) / (FC.dur - FC.him); dir.free(h.x + 6.2 - 0.7 * u, 2.3, h.z + 0.4, h.x, h.y + 0.3, h.z, 46, 0.03 * Math.sin(t * 2), 95); g.focusAt(h.x + 1, h.y, h.z); }
    },
    onExit() { mouse.override = null; },
  });

  // ================================================================== IV. ROUND AND ROUND
  // From under the bench round the two of them - and in the end right between them
  const PP = new Path([{ x: 82.5, z: 179.6 }, { x: 82.5, z: 198, r: 11 }, { x: 44.5, z: 198, r: 12 }, { x: 44.5, z: 168.5, r: 10 }, { x: 64.8, z: 168.5, r: 10 }, { x: 64.8, z: 220 }]);
  const nearS = (x, z, from = 0) => { let b = from, bd = 1e9; for (let s = from; s < PP.length; s += 0.2) { const p = PP.at(s, _g), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = s; } } return b; };
  const PN = { s0: 3, p1: nearS(63.5, 198), p2: nearS(44.5, 184), p3: nearS(56.5, 168.5), p4: nearS(64.8, 184, 60), E: {} };
  const blowA = (o) => { const h = A.blow(PP, { tool: PIN.tool, step: 16, y: 0.4, from: 0.1, until: 0.32, lead: 40, linger: 30, ...o }); hazards.push(h); return h; }, blowB = (o) => { const h = B.blow(PP, { tool: PAN.tool, step: 16, y: 0.3, from: 0.1, until: 0.34, lead: 40, linger: 30, ...o }); hazards.push(h); return h; };
  const p1 = blowB({ s: PN.p1, id: 'pan1', aim: 'player', clip: 'smash_b', time: 1.0, onWind: () => B.say('ECCOLO!', { key: 'p1' }), onHit(g, c, h) { slam(g, h.T.x, h.T.z, 1, false); } });
  const p2 = blowA({ s: PN.p2, id: 'pin2', kind: 'low', lanes: [-1, 0, 1], how: 'trip', clip: 'pin_low', time: 1.0, y: 1.0, from: 0.14, until: 0.16, onWind: () => A.say('ACCHIAPPALO!', { key: 'p2' }), onHit(g) { au()?.sfx('whoosh', 1.3); dir.impact(0.25, 1, 0); PN.shin = 0.16; } });
  const p3 = blowA({ s: PN.p3, id: 'pin3', aim: 'player', clip: 'smash_a', time: 1.05, onWind: () => A.say('PRENDI QUESTO!', { key: 'p3' }), onHit(g, c, h) { slam(g, h.T.x, h.T.z, 1.15); } });
  const BP = { b: null }, p4 = blowA({ s: PN.p4, id: 'bump', aim: 'player', clip: 'bump_a', time: 0.85, tool: undefined, body: handsBody(A, 1.1), from: 0.06, until: 0.3, y: 1, onWind(g, c, h) { BP.T = h.T; B.look(null); BP.b = B.m.hit('bump_b', { target: h.T, time: 0.85, step: 16, fade: 0.25 }); }, during(tti) { if (BP.b && !BP.b.hit) BP.b.time = Math.max(0.001, tti); }, restore() { BP.b = null; } });
  NEXT.panic = (s) => {
    PN.E = {}; PN.shin = -1; const past = (h) => s > h.sHit - SP * 0.9; CS.b = null;
    if (past(p2)) { A.enter(55.5, 178.5, Math.PI, 'idle_hips'); B.enter(62, 189, -H2, 'idle_a'); } else if (past(p1)) { A.enter(57.5, 181, -H2, 'idle_hips'); B.enter(60, 189.4, -0.9, 'idle_a'); } else { A.enter(71.2, MZ, -H2, 'peer_down', { at: 1.35 }); B.enter(57, MZ, H2, 'startle_back_b', { at: 0.32 }); }
    armed(); for (const m of men) { m.h.feel?.('rage', 1, 0.01); m.look(rat); }
  };
  const panicCast = (c, dt) => {
    const s = c.s, E = PN.E, tt = (h) => (h.sHit - s) / SP; for (const m of men) { m.look(rat); }
    // the bearded one is up, and after him: into the middle, where the pin reaches all of it
    if (!p2.b && tt(p2) > 1.05 && tt(p2) < 2.75 && once(E, 'a1', true)) A.m.walkTo(57.2, 181.4, { style: 'jog_a', speed: 15, face: -H2, stop: true });
    if (PN.shin > 0) { PN.shin -= dt; if (PN.shin <= 0) { B.play('startle_back_c', { fade: 0.1 }); B.say('AHIA!', { key: 'shin' }); B.h.feel?.('scream', 1, 0.05); au()?.sfx('thunk', 1.1); fx.stars(B.pos.x, 4, B.pos.z, 6); } }
    if (!p4.b && tt(p4) < 2.5 && tt(p4) > 0.9 && once(E, 'b2', true)) B.m.walkTo(72.4, 190.6, { style: 'jog_a', speed: 14, face: -2.4 });
    if (tt(p1) < 0.9) for (const m of men) m.h.feel?.('rage', 1, 0.2);
  };
  const ORB = { back: 8.6, side: -5.2, up: 3.3, ahead: 6.5, across: 7.5, aim: 6.2, fov: 54, follow: 0.6, turn: 4.2 };
  const panic = run({
    name: 'panic', path: PP, speed: SP, s0: PN.s0, s1: PN.p4 + 2.2,
    onEnter(g, c) { g.quiet = true; NEXT.panic(c.s); dir.headingInit = false; mouse.root.visible = true; mouse.override = null; pl.soft = 1; au()?.scene('chase2'); au()?.music(true, 0.2); g.focusSet = false; },
    onUpdate(g, c, dt) { mouse.fear = 1; panicCast(c, dt); },
    leave() { mouse.fear = 0.6; },
  }, [{ s: 0, ...ORB, back: 6.8, side: -2.2, up: 2.3, across: 5, aim: 4.4 }, { s: 15, ...ORB, back: 8, side: -3.4, up: 2.7 }, { s: 30, ...ORB }, { s: PN.p2, ...ORB, aim: 5.4, up: 3 }, { s: PN.p3 - 6, ...ORB, aim: 6 }, { s: PN.p3 + 9, ...ORB, side: -4, across: 5 }, { s: PN.p4 - 8, ...ORB, side: -1.5, across: 0.5, ahead: 11, aim: 4.6, up: 3.6, back: 9.4 }, { s: PN.p4 + 4, ...ORB, side: -1, across: 0, ahead: 11, aim: 4.4, up: 3.2, back: 9.4 }]);
  panic.hazards.push(p1, p2, p3, p4);

  // ================================================================== V. TWO FOREHEADS
  const WH = { R: SP3.WHEEL.R, T: SP3.WHEEL.T, m: mesh((b) => SP3.parmesan(b)), G: new THREE.Group(), z: 0, y: 0, x: 0, roll: 0, on: false }; WH.G.add(WH.m); add(WH.G);
  const GN = SP3.GANTRY, gan = new THREE.Group(), ganM = mesh((b) => SP3.gantry(b)), ganL = mesh((b) => SP3.gantry(b, 'leg')), ganT = new THREE.Group(), ganTm = mesh((b) => SP3.gantryTop(b)), ganW = mesh((b) => SP3.wedge(b)); ganTm.position.z = GN.hz; ganT.add(ganTm); ganT.position.set(0, GN.y, -GN.hz); ganW.position.set(0, 0, GN.hz + 2.1); ganT.add(ganW); ganW.rotation.y = Math.PI; gan.add(ganM, ganL, ganT); gan.position.set(ST.aisle.x, 0, ST.mouth); add(gan);
  const wheelHome = () => { WH.x = ST.aisle.x; WH.z = ST.mouth; WH.y = GN.y + WH.R; WH.roll = 0; WH.on = false; WH.G.position.set(WH.x, WH.y, WH.z); WH.G.rotation.set(0, 0, 0); ganT.rotation.set(0, 0, 0); ganL.visible = true; ganW.visible = true; };
  const pinM = mesh((b) => SP3.mattarello(b)), pinG = new THREE.Group(); pinM.position.x = -PIN.len / 2; pinG.add(pinM); add(pinG);
  const BK = { dur: 1.55, hit: 0.1, fly: 0.34, crack: 0.98, E: {}, T: V(), path: null };
  const bonk = new CineClip(game, {
    name: 'bonk', dur: BK.dur, bars: false, skippable: true, dof: 0.2,
    onEnter(g, c) {
      BK.E = {}; g.quiet = true; mouse.override = null; dir.held(0.8); BK.T.copy(BP.T || V(64.8, 1, 184)); wheelHome(); const T = BK.T;
      if (!BP.b) { A.enter(T.x - 6.7, T.z - 6.7, Math.PI / 4, 'idle_a'); B.enter(T.x + 6.7, T.z + 6.7, -Math.PI * 0.75, 'idle_a'); armed(); }
      BK.a = A.m.hit('bump_a', { target: T, time: BK.hit, step: 16, fade: 0.12 }); BK.b = B.m.hit('bump_b', { target: T, time: BK.hit, step: 16, fade: 0.12 });
      BK.path = flight([{ t: 0, p: [T.x - 3, 5, T.z] }, { t: BK.crack - BK.fly, p: [ST.aisle.x + GN.hx + 0.3, 6.4, ST.mouth + GN.hz - 0.3] }, { t: 1.4, p: [60, 0.6, 201] }], 2); BK.r0 = rat.clone();
    },
    onUpdate(g, c, t, dt) {
      const E = BK.E, T = BK.T, r = mouse.root; g.groundY = 0; for (const b of [BK.a, BK.b]) if (b && !b.hit) b.time = Math.max(0.001, BK.hit - t);
      if (once(E, 'bonk', t > BK.hit)) { au()?.sfx('thunk', 1.5); au()?.sfx('hit', 1.2); au()?.sfx('gong', 0.6); g.stop(0.09); dir.impact(0.9, 1, 0.4); buzz(70); fx.stars(T.x, 6, T.z, 16); for (const m of men) { m.look(null); m.h.feel?.('surprise', 1, 0.02); } A.say('UFF!', { key: 'bk', quiet: true }); }
      if (once(E, 'daze', t > BK.hit + 0.12)) for (const m of men) m.h.feel?.('sad', 1, 0.2);
      r.position.set(lerp(T.x, 61.5, clamp(t / 1.2)), 0, BK.r0.z + 15 * t); r.rotation.set(0, -0.2, 0); mouse.setState('run', 0.1); g.mparams.runRate = 9;
      if (once(E, 'fly', t > BK.fly)) { A.empty('R'); pinG.visible = true; au()?.sfx('whoosh', 1.2); }
      if (pinG.visible) { const u = t - BK.fly; BK.path(u, pinG.position); pinG.rotation.set(0.3, u * 9, u * 17); }
      if (once(E, 'crack', t > BK.crack)) { ganL.visible = false; au()?.sfx('chop', 1.5); au()?.sfx('crash', 0.9); au()?.sfx('cratecreak', 1); dir.impact(0.5, -1, 0.2); g.stop(0.04); const x = ST.aisle.x + GN.hx, z = ST.mouth + GN.hz; fx.dust(x, 5, z, 10, 7); for (let i = 0; i < 7; i++) D.spawn('chip', V(x, 5 + D.rnd() * 2, z), V(-8 + 16 * D.rnd(), 8 + 10 * D.rnd(), 6 * D.rnd()), V(9, 5, 7)); D.spawn('beam', V(x + 0.6, 8, z + 0.5), V(5, 2, 8), V(2, 1, 4), { q: _q.setFromEuler(_e.set(0, 0, H2)) }); }
      ganT.rotation.x = 0.09 * smooth((t - BK.crack) / 0.5) + 0.02 * Math.sin((t - BK.crack) * 30) * win(t, BK.crack, BK.crack + 0.4, 0.02, 0.3); ganT.rotation.z = -0.05 * smooth((t - BK.crack) / 0.5); WH.G.position.set(WH.x, WH.y - 0.2 * smooth((t - BK.crack) / 0.5), WH.z + 0.5 * smooth((t - BK.crack) / 0.5) ** 2);
      if (t < BK.crack - 0.2) { dir.free(T.x + 5.6 - 1.2 * t, 1.1, T.z - 5.8 + 0.8 * t, T.x - 0.2, 5.6 + 0.6 * t, T.z, 58, 0.06, 105); g.focusAt(T.x, 5, T.z); } else { if (once(E, 'c1', true)) dir.cut(); const u = t - BK.crack + 0.2; dir.free(62.4 - u, 2.2, 218 - 2 * u, 50.5, 13.4 + u, 206, 52, -0.04, 105); g.focusAt(52, 10, 207); }
    },
  });

  // ================================================================== VI. DOMINO
  const RW = { list: [], fr: null, ld: [] };
  {
    const n = ST.rows.length * ST.cols.length, loose = (i) => i.x > 2.2; RW.fr = add(inst((b) => SP3.shelfFrame(b), n)); for (const k of [0, 1]) RW.ld.push([add(inst((b) => SP3.loadOf(b, k, loose), n / 2)), add(inst((b) => SP3.loadOf(b, k, (i) => !loose(i)), n / 2))]);
    const idx = [0, 0]; ST.rows.forEach((z, r) => ST.cols.forEach((x, c) => { const k = (r + c) % 2; RW.list.push({ i: RW.list.length, r, c, x, z, k, j: idx[k]++, ry: c === 0 ? 0 : Math.PI, a: 0, t: -1, off: false, fin: [64, 58, 52, 46, 38, 20][r] * D2R, items: SP3.LOADS[k].filter(loose) }); }));
  }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), T1 = 0.62, TOUCH = Math.asin((12 - ST.shelf.d) / ST.shelf.h);
  const lean = (t, fin) => { if (t <= 0) return 0; const a1 = Math.min(TOUCH, fin); if (t < T1) return a1 * (t / T1) ** 1.8; const u = t - T1, T2 = 0.62, w = a1 * 1.8 / T1; if (u < T2) { const k = u / T2, h = k * k * (3 - 2 * k); return a1 + w * u * (1 - k) ** 2 + (fin - a1) * (0.45 * k * k * k + 0.55 * h); } const v = u - T2; return fin - 0.07 * Math.exp(-7 * v) * Math.abs(Math.sin(v * 13)); };
  const shelfM = (q, a, out) => { const d = ST.shelf.d / 2; out.makeTranslation(q.x, 0, q.z + d); _m.makeRotationX(a); out.multiply(_m); _m.makeTranslation(0, 0, -d); out.multiply(_m); _m.makeRotationY(q.ry); return out.multiply(_m); }, _sm = new THREE.Matrix4();
  const setShelf = (q) => { shelfM(q, q.a, _sm); RW.fr.setMatrixAt(q.i, _sm); const [l, r] = RW.ld[q.k]; l.setMatrixAt(q.j, q.off ? ZERO : _sm); r.setMatrixAt(q.j, _sm); RW.fr.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = r.instanceMatrix.needsUpdate = true; };
  const spill = (q, w) => { q.off = true; shelfM(q, q.a, _sm); for (const i of q.items) { _v.set(i.x, i.y, i.z).applyMatrix4(_sm); const d = _v.y, sx = q.c === 0 ? 1 : -1; _q.setFromEuler(_e.set(0, i.ry + q.ry, 0)); D.spawn(i.k, _v.clone(), V(sx * (3 + 8 * D.rnd()), 2 + 5 * D.rnd(), w * d * 0.9 + 4 * D.rnd()), V((D.rnd() - 0.5) * 9, (D.rnd() - 0.5) * 6, (D.rnd() - 0.5) * 9), { q: _q.clone(), scale: i.s }); } };
  const rowsHome = () => { for (const q of RW.list) { q.a = 0; q.t = -1; q.off = false; setShelf(q); } }; rowsHome();
  const DM = { s0: 0, E: {}, tk: [] }, PD = new Path([{ x: ST.aisle.x, z: 190 }, { x: ST.aisle.x, z: 300 }]), Z = (z) => z - 190; DM.s0 = Z(208.5);
  ST.rows.forEach((z, r) => { DM.tk.push(Z(219.6) + r * T1 * SP * 1.0); });      // (where he is when each of them begins to go)
  const startRow = (r) => { for (const q of RW.list) if (q.r === r && q.t < 0) { q.t = 0; } au()?.sfx(r % 2 ? 'crash' : 'clatter', 1.1); if (r) { au()?.sfx('glass', 0.7); dir.impact(0.25, r % 2 ? 1 : -1, 0.12); } };
  const rowsMove = (dt) => { for (const q of RW.list) { if (q.t < 0) continue; const was = q.a; if (q.t > 2.2 && q.off) continue; q.t += dt; q.a = lean(q.t, q.fin); if (!q.off && q.c < 2 && q.a > 13 * D2R && dt > 0) spill(q, (q.a - was) / dt); setShelf(q); if (dt > 0 && q.c === 0 && !q.boom && q.t > T1 + 0.6) { q.boom = true; au()?.sfx('thud', 1); fx.dust(q.x + 4, 0, q.z + 9, 14, 11, 0.9); fx.dust(ST.cols[1] - 4, 0, q.z + 9, 14, 11, 0.9); } } };
  // --- the wheel: off the trestle, down, and after him
  const WG = [{ s: Z(222), gap: 15 }, { s: Z(236), gap: 15.5 }, { s: Z(262), gap: 12.4 }, { s: Z(284), gap: 10.6 }], _wg = {};
  const wheelMove = (g, s, dt) => {
    const t = (s - DM.s0) / SP, off = 0.24, fall = 0.52; let z, y = WH.R;
    if (t < off) { const u = t / off; z = ST.mouth + 0.5 + 3.4 * u * u; y = GN.y + WH.R - 0.2 - 0.5 * u; } else if (t < off + fall) { const u = t - off; z = ST.mouth + 3.9 + 14 * u; y = Math.max(WH.R, GN.y + WH.R - 0.7 - 0.5 * GRAV * u * u); } else { z = s + 190 - keyed(WG, s, _wg).gap; const v = t - off - fall; y = WH.R + (v < 0.3 ? 0.5 * GRAV * v * (0.3 - v) * 0.6 : 0); }
    const pz = WH.z; WH.z = Math.max(pz, z); if (t > off + fall && dt > 0) WH.z = damp(pz, WH.z, 14, dt); WH.y = y; WH.roll += (WH.z - pz) / WH.R; WH.x = ST.aisle.x + 0.7 * Math.sin(t * 3.1) * smooth((t - 0.8) / 0.6); WH.G.position.set(WH.x, WH.y, WH.z); WH.G.rotation.set(WH.roll, 0.07 * Math.sin(t * 3.1 + 1), 0.05 * Math.sin(t * 4.2), 'YXZ'); ganT.rotation.x = 0.09 + 1.1 * smooth((t - 0.08) / 0.4) - 0.7 * smooth((t - 0.55) / 0.5); ganW.visible = t < 0.1;
    if (dt > 0 && once(DM.E, 'boom', t > off + fall)) { au()?.sfx('thud', 1.6); au()?.sfx('tableCrash', 1.2); dir.impact(1, 1, 0.9); g.stop(0.05); buzz(80); fx.dust(WH.x, 0, WH.z, 26, 15, 1); D.blast(WH.x, 0, WH.z, 18, 24); }
    if (dt > 0 && t > off + fall) { this_.wd = (this_.wd || 0) - dt; if (this_.wd <= 0) { this_.wd = 0.05; fx.dust(WH.x + (g.rng() - 0.5) * 7, 0, WH.z - 2, 2, 5, 0.6); } if (g.rng() < dt * 3) dir.shake(0.12); }
  }, this_ = {};
  // --- what overtakes him: the keg
  const vk = 33, KEG = { m: mesh((b) => SP3.keg(b)), G: new THREE.Group() }; KEG.G.add(KEG.m);
  const keg = solid(PD, { s: Z(238), id: 'keg', still: false, mesh: KEG.G, how: 'flat', lead: 60, linger: 60, noTrail: true, boxes: (tti) => (tti < -0.35 || tti > 1.3 ? [] : [{ x0: -2.3, x1: 2.3, y0: 0, y1: 4.4, z0: -vk * tti - 2.1, z1: -vk * tti + 2.1 }]), lanes: [0], kind: 'lane',
    move(tti, root, dt, g) {
      if (tti > 0.95) { const want = pl.lane * 3, l = tti > 1.5 ? 0.5 : damp(this.lat, want, 10, dt); this.lat = l; this.lanes = [clamp(Math.round(want / 3), -1, 1)]; this.place(); } else if (!this.set) { this.set = true; this.lat = this.lanes[0] * 3; this.place(); }
      const T = 1.5, t = T - tti, z = -vk * Math.min(tti, T), y = 2.3 + (t < 0 ? 0 : Math.abs(Math.sin(t * 6.5)) * 2.2 * Math.exp(-1.7 * t)); show(KEG.G, t > 0 && tti > -1.35); KEG.G.position.set(0, y, z); KEG.G.rotation.set(z / 2.3, 0.1 * Math.sin(t * 5), 0, 'YXZ');
      if (dt > 0 && once(this.E ||= {}, 'go', t > 0)) { au()?.sfx('thud', 1); } if (dt > 0 && t > 0 && tti > -0.3) { this.d = (this.d || 0) - dt; if (this.d <= 0) { this.d = 0.07; fx.dust(root.position.x, 0, root.position.z + z, 2, 3); } }
      if (dt > 0 && once(this.E, 'break', tti < -1.3)) breach(g);
    }, restore() { this.E = {}; this.set = false; this.lat = 0; this.lanes = [0]; } });
  // --- the salame: it has come off its hook, and it is as long as the way is wide
  const vs = 36, SAL = { m: mesh((b) => SP3.salame(b)), G: new THREE.Group() }; SAL.G.add(SAL.m);
  const sal = solid(PD, { s: Z(253.5), id: 'salame', still: false, mesh: SAL.G, how: 'trip', lead: 60, linger: 60, boxes: (tti) => (tti < -0.3 || tti > 1.0 ? [] : [{ x0: -5.4, x1: 5.4, y0: 0, y1: 2.0, z0: -vs * tti - 0.8, z1: -vs * tti + 0.8 }]), kind: 'low', lanes: [-1, 0, 1],
    move(tti, root, dt) { const T = 1.1, t = T - tti, z = -vs * Math.min(tti, T), y = 1.05 + (t < 0 ? 0 : 6 * Math.max(0, 1 - t / 0.34) ** 1.5); show(SAL.G, t > 0); SAL.G.position.set(0, y, z); SAL.G.rotation.set(z / 1.05, 0.03 * Math.sin(t * 6), 0.05 * Math.sin(t * 9) * Math.exp(-3 * Math.max(0, t)), 'YXZ'); if (dt > 0 && once(this.E ||= {}, 'land', t > 0.34)) { au()?.sfx('thud', 1.1); fx.dust(root.position.x, 0, root.position.z + z, 8, 7); } }, restore() { this.E = {}; } });
  // --- and the plank from the top of the shelves: its far end comes down on the other side, and there it lies, a hand above the floor. For a moment
  const PLK = { z: 270, len: 15.5, y0: 24, y: 1.5 }, plkG = new THREE.Group(), plkM = mesh((b) => { b.add(new THREE.BoxGeometry(PLK.len, 0.7, 2.6), { pos: [PLK.len / 2, 0, 0], color: 0xa87a4a, color2: 0xc89a62, rough: 0.85, tone: 0.2, jit: 0.05 }); for (const x of [1, PLK.len - 1]) b.add(new THREE.BoxGeometry(0.5, 0.8, 2.7), { pos: [x, 0, 0], color: 0x2a282e, metal: 0.65, rough: 0.5 }); }); plkG.add(plkM);
  const plkAt = (tti) => { const t = 0.95 - tti; return t < 0 ? -1 : t; };
  const plk = solid(PD, { s: Z(PLK.z), id: 'plank', still: false, mesh: plkG, how: 'bonk', lead: 60, linger: 14, kind: 'high', lanes: [-1, 0, 1], boxes: (tti) => (tti > 0.5 ? [] : [{ x0: -7, x1: 7, y0: PLK.y - 0.36, y1: PLK.y + 0.5, z0: -1.3, z1: 1.3 }]),
    move(tti, root, dt, g) {
      const t = plkAt(tti), T = 0.46, k = clamp(t / T), fall = k * k; show(plkG, t >= 0 && !this.E?.gone); const a = lerp(1.15, 0.02, fall), yL = lerp(9, PLK.y + 0.2, fall); plkG.position.set(-7.7, yL, 0); plkG.rotation.set(0, 0, a + (t > T ? 0.05 * Math.exp(-9 * (t - T)) * Math.sin((t - T) * 40) : 0));
      if (dt > 0 && once(this.E ||= {}, 'land', t > T)) { au()?.sfx('thunk', 1.4); au()?.sfx('crash', 0.7); dir.impact(0.35, -1, 0.2); fx.dust(ST.aisle.x + 7, 1, PLK.z, 8, 6); fx.dust(ST.aisle.x - 7, 1, PLK.z, 8, 6); }
      if (dt > 0 && !this.E.gone && WH.on && WH.z + WH.R > PLK.z + 1) { this.E.gone = true; au()?.sfx('crash', 1.3); au()?.sfx('chop', 1.2); dir.impact(0.5, 1, 0.2); for (let i = 0; i < 9; i++) D.spawn(i % 3 ? 'stave' : 'chip', V(ST.aisle.x - 6 + i * 1.5, 2 + D.rnd() * 3, PLK.z + 1), V(-10 + 20 * D.rnd(), 10 + 16 * D.rnd(), 16 + 14 * D.rnd()), V(9 * D.rnd(), 9 * D.rnd(), 9 * D.rnd())); }
    }, restore() { this.E = {}; } });
  // --- the boards over the old arch. The keg goes through them, and behind them there is light
  const BR = { top: add(mesh((b) => SP3.boards(b, 'top'))), low: add(mesh((b) => SP3.boards(b, 'low'))), rest: add(mesh((b) => SP3.boards(b, 'rest'))), open: false, k: 0 }; for (const o of [BR.top, BR.low, BR.rest]) o.position.set(ST.gap.x, 0, ST.z1);
  const boardsHome = (open = false) => { BR.open = open; BR.k = open ? 1 : 0; BR.low.visible = !open && BR.top.visible; BR.rest.visible = open && BR.top.visible; SET.draught.mat.uniforms.gain.value = open ? 1 : 0; };
  const breach = (g) => { if (BR.open) return; BR.open = true; BR.low.visible = false; BR.rest.visible = true; au()?.sfx('crash', 1.4); au()?.sfx('chop', 1); dir.impact(0.45, 1, 0.2); for (let i = 0; i < 9; i++) D.spawn(i % 4 === 3 ? 'plank' : 'stave', V(ST.gap.x - 4 + i, 1 + (i % 3) * 1.8, 284.6), V(-9 + 18 * D.rnd(), 6 + 10 * D.rnd(), -4 - 14 * D.rnd()), V(8 * D.rnd(), 8 * D.rnd(), 8 * D.rnd())); };
  const gold = (dt) => { if (!BR.open) return; BR.k = Math.min(1, BR.k + dt * 3); SET.draught.mat.uniforms.gain.value = BR.k; if (dt > 0 && game.clip === dom) game.app.lights?.flare?.(ST.gap.x, 3.4, Math.min(284, rat.z + 9), 0xffb050, 2.6 * BR.k, dt / 0.12, 22); };
  NEXT.domino = (s) => {
    DM.E = {}; wheelHome(); WH.on = true; ganL.visible = false; ganT.rotation.x = 0.09; const t = (s - DM.s0) / SP; for (const q of RW.list) { q.a = 0; q.off = false; q.boom = false; q.t = -1; const u = (s - DM.tk[q.r]) / SP; if (u > 0) { q.t = u; q.a = lean(u, q.fin); q.off = q.c < 2 && q.a > 13 * D2R; } setShelf(q); }
    if (t > 0.7) { DM.E.boom = true; WH.z = s + 190 - keyed(WG, s, _wg).gap; WH.y = WH.R; ganW.visible = false; } boardsHome(s > keg.sHit + 1.35 * SP); DM.r = DM.tk.filter((k) => s > k).length; pinG.visible = false;
    if (t < 0.8) { A.enter(60.5, 180, 0.6, 'bump_a', { at: 1.2 }); B.enter(70, 188.5, -2.2, 'sit_dazed'); armed(); A.empty('R'); for (const m of men) m.h.feel?.('sad', 1, 0.01); }
  };
  const FR = { back: -10.4, side: 0, up: 3.5, ahead: -9, across: 0, aim: 6.2, fov: 52, follow: 0.5, turn: 6, fy: 0.25 };
  const dom = run({
    name: 'domino', path: PD, speed: SP, s0: DM.s0, s1: Z(279.5), pace: (s) => lerp(0.86, 1, smooth((s - DM.s0) / 14)),
    onEnter(g, c) { g.quiet = true; NEXT.domino(c.s); dir.headingInit = false; mouse.root.visible = true; mouse.override = null; au()?.music(true, 0.2); g.focusSet = false; },
    onUpdate(g, c, dt) {
      mouse.fear = 1; mouse.lookBack = win(c.s, Z(221), Z(230), 3, 3) + win(c.s, Z(243), Z(249), 3, 3); while (DM.r < DM.tk.length && c.s >= DM.tk[DM.r]) startRow(DM.r++);
      wheelMove(g, c.s, dt);
    },
    leave() { mouse.lookBack = 0; },
  }, [{ s: DM.s0, ...FR, back: -11.5, up: 4.4, aim: 9.5, fov: 56 }, { s: Z(224), ...FR, up: 3.8, aim: 7.4 }, { s: Z(238), ...FR }, { s: Z(258), ...FR, up: 3.2, aim: 5.8 }, { s: Z(266), ...FR, up: 2.3, aim: 4.6, back: -10.6, follow: 0.4 }, { s: Z(274), ...FR, up: 1.9, aim: 4.2, back: -12.5, follow: 0.2 }, { s: Z(280), ...FR, up: 1.8, aim: 3.8, back: -13.5, follow: 0 }]);
  dom.hazards.push(keg, sal, plk);

  // ================================================================== VII. THE CORK
  const GP = { dur: 2.5, in: 0.5, slam: 0.62, E: {} }, corkM = mesh((b) => { b.add(new THREE.SphereGeometry(1, 11, 7), { scale: [2.55, 1.85, 1.9], color: 0xd59a34, color2: 0xe2ad48, rough: 0.5, tone: 0.16, jit: 0.04 }); for (let i = 0; i < 16; i++) { const x = ((i * 7) % 9 - 4) * 0.48, y = ((i * 5) % 7 - 3) * 0.42, z = Math.sqrt(Math.max(0.05, 1 - (x / 2.55) ** 2 - (y / 1.85) ** 2)) * 1.9; b.add(new THREE.BoxGeometry(0.2, 0.2, 0.1), { pos: [x, y, z], color: 0x7a4a18, rough: 0.8, tone: 0.2 }); } }), cork = add(new THREE.Group()); cork.add(corkM);
  const gap = new CineClip(game, {
    name: 'gap', dur: GP.dur, bars: false, skippable: true, dof: 0.2,
    onEnter(g) { GP.E = {}; g.quiet = true; pl.reset(0); mouse.override = null; dir.held(0.7); this.p0 = rat.clone(); if (this.p0.z < 270) this.p0.set(ST.gap.x, 0, 279.5); this.w0 = WH.on ? WH.z : 268; if (!WH.on) { wheelHome(); WH.on = true; WH.y = WH.R; WH.z = 268; } boardsHome(true); A.leave(); B.leave(); mouse.fear = 1; cork.visible = false; },
    onUpdate(g, c, t, dt) {
      const E = GP.E, r = mouse.root, x = lerp(this.p0.x, ST.gap.x, smooth(t / 0.35)), zEnd = 299.5; g.groundY = 0;
      // he goes in like a shot, comes out on the other side, brakes, and cannot believe it
      const zr = t < GP.in ? this.p0.z + 21 * t : lerp(this.p0.z + 21 * GP.in, zEnd, ease.outCubic(clamp((t - GP.in) / 0.75))); r.position.set(x, 0, zr); const about = smooth((t - 1.15) / 0.3); r.rotation.set(0, Math.PI * about, 0); mouse.setState(t < 1.0 ? 'run' : 'freeze', 0.12); g.mparams.runRate = 9; mouse.override = t > 1 ? (p) => { p.eye = 1.5; p.brow = -0.7; p.mouth = 0.4 * win(t, 1, 1.8, 0.1, 0.4); } : null;
      // the wheel
      const zw = ST.z1 + 1.2 - WH.R * 0.93, u = clamp(t / GP.slam), pz = WH.z; WH.z = t < GP.slam ? lerp(this.w0, zw, u) : zw - 0.5 * Math.exp(-9 * (t - GP.slam)) * Math.abs(Math.sin((t - GP.slam) * 16)); WH.roll += (WH.z - pz) / WH.R; WH.x = lerp(WH.x, ST.gap.x, smooth(u)); WH.G.position.set(WH.x, WH.R, WH.z); WH.G.rotation.set(WH.roll, 0, 0);
      if (once(E, 'slam', t > GP.slam)) { au()?.sfx('thud', 1.8); au()?.sfx('tableCrash', 1.1); dir.impact(1, 1, 0.8); g.stop(0.08); buzz(90); cork.visible = true; au()?.sfx('cork', 1.4); fx.dust(ST.gap.x, 1.2, 291, 20, 12, 0.9); for (let i = 0; i < 16; i++) D.spawn('crumb', V(ST.gap.x - 2 + 4 * D.rnd(), 0.6 + 2.4 * D.rnd(), 291.2), V(-9 + 18 * D.rnd(), 5 + 12 * D.rnd(), 10 + 16 * D.rnd()), V(9, 9, 9)); au()?.music(false, 0.6); }
      if (cork.visible) { const q = t - GP.slam, k = 1 - Math.exp(-16 * q) * Math.cos(q * 26); cork.position.set(ST.gap.x, 1.72, 288.6 + 1.5 * k); cork.scale.setScalar(lerp(0.9, 1, clamp(k))); SET.draught.mat.uniforms.gain.value = 0; }
      if (once(E, 'far', t > 1.55)) A.said && au()?.voice('handA', 'TOPO!!!', 0.22, V(ST.gap.x, 4, 262));
      // the lens: through the hole in front of him, and there it stays
      const lz = Math.min(303.5, lerp(this.p0.z + 13.2, 303.5, ease.outCubic(clamp(t / 0.85)))); dir.free(ST.gap.x + 1.8 * smooth((t - 0.4) / 0.8), lerp(1.8, 2.3, smooth(t / 0.8)), lz, ST.gap.x - 0.6 * smooth((t - 0.4) / 0.8), lerp(3.6, 2.5, smooth(t / 0.7)), lz - 12, lerp(52, 47, smooth(t / 1)), 0.03, 100); g.focusAt(ST.gap.x, 1.6, t < 1 ? zr : 296);
    },
    onExit(g) { mouse.override = null; mouse.fear = 0; r180 = mouse.root.rotation.y; },
  }); let r180 = 0;

  // ================================================================== the act
  const clips = [esc, hid, face, panic, bonk, dom, gap], front = new Set([esc, hid]), back = new Set([panic, bonk, dom, gap]), seen = new Set(X.seen || []); let on = false;
  const stage = (c) => {      // what is there when: nothing pops in the picture
    const i = clips.indexOf(c), late = i >= 1, far = i >= 0; for (const o of [RW.fr, ...RW.ld.flat(), gan]) show(o, late); show(WH.G, late); show(BR.top, late); show(BR.low, late && !BR.open); show(BR.rest, late && BR.open); show(JAR.m, i >= 0 && i < 4); SET.draught.mesh.visible = i >= 5; if (i !== 4) pinG.visible = false; if (i !== 6) cork.visible = false; return far;
  };
  const film = {
    clips, hazards, actors: { A, B }, esc, hid, face, panic, bonk, dom, gap, ST, CS, FC, PN, DM, WH, RW, owns: (c) => clips.includes(c),
    update(g, dt) {
      const c = g.clip, mine = clips.includes(c), look = seen.has(c);
      if (!mine && !look) { if (on) { on = false; for (const m of men) m.leave(); SET.root.visible = false; for (const o of groups) if (c?.name !== 'emerge' || (o !== WH.G && o !== cork)) o.visible = false; SET.draught.mesh.visible = false; restoreVis(); } return; }
      if (!on) { on = true; if (!A.on) quarrel(0.4); }
      setVis(g.app.camera.position.z); if (look) { for (const m of men) m.update(dt); return; }
      stage(c); if (front.has(c)) escCast(c, dt); jarMove(c === hid || c === face ? dt : 0); if (c === dom || c === gap) rowsMove(dt); gold(dt);
      for (const m of men) m.update(dt); if (c === face) faceTo(A.h, FC.at, FC.DOWN, FC.up);
    },
    reset() { for (const m of men) m.leave(); for (const h of hazards) h.reset(-999, game); CS.t = 0; CS.E = {}; CS.b = null; JAR.t = -1; BP.b = null; BP.T = null; BK.E = {}; FC.E = {}; GP.E = {}; DM.E = {}; DM.r = 0; wheelHome(); rowsHome(); boardsHome(); for (const o of groups) o.visible = false; mouse.fear = 0; on = false; SET.root.visible = false; restoreVis(); },
    reroll() {},
  };
  film.reset(); (game.film ||= {}).storeroom = film; return film;
}
