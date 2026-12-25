// PREVIEW ONLY: a small scene for everything he can do, for the viewer (viewer.js) and the film tool (tools/rat/film.cjs).
//   { len: seconds, cues: [{ t, s: state, d: blend, o: options, speed, ramp, dart, jump, slide, ...inputs }], props(P): what stands about, ground(z, x): height of the floor there, run(m, S, dt, R): anything else }
// World units; he is 2.64 "big" and runs at 17 a second, as in the game.
import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../../engine/util.js';

/** plain boxes and tubes to stand on, shaded by the side they show */
export class Props {
  constructor(scene) { this.g = new THREE.Group(); this.g.name = 'props'; scene.add(this.g); this.mat = new THREE.MeshBasicMaterial({ vertexColors: true }); }
  clear() { for (const m of [...this.g.children]) { m.geometry.dispose(); this.g.remove(m); } }
  add(geo, color) { const g = geo.toNonIndexed(); g.computeVertexNormals(); const n = g.attributes.normal, c = new THREE.Color(color), a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const k = 0.5 + 0.42 * n.getY(i) - 0.13 * n.getZ(i) + 0.09 * n.getX(i); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(g, this.mat); this.g.add(m); return m; }
  box(x0, x1, y0, y1, z0, z1, color = 0x8a5a38) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(g, color); }
  tube(a, b, r, color = 0x9a6a44, n = 10) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return this.add(g, color); }
  /** the silver tray of the ride: 2.45 across the middle, its floor at 0.2 (he stands at 0.3), its rim at 0.5 */
  tray(r = 2.45, color = 0xb8bcc4) { const f = new THREE.CylinderGeometry(r * 0.93, r * 0.86, 0.12, 14); f.translate(0, 0.14, 0); const m = this.add(f, color), w = new THREE.LatheGeometry([[0.9, 0.16], [0.97, 0.42], [1.02, 0.5], [1.02, 0.4], [0.95, 0.26], [0.88, 0.06]].map(([x, y]) => new THREE.Vector2(x * r, y)), 14), q = this.add(w, color); m.add(q); return m; }
}

const RUN = 17, still = (s, len, o, more) => ({ len, cues: [{ t: 0, s, speed: 0, o, ...more }] });
/** the hand that holds him: goes up, then from side to side */
const hand = (m, S, dt, R) => { const t = S.t, k = smooth(t / 0.3); R.position.y = 1.2 + 4.6 * k + 0.25 * Math.sin(t * 3); R.position.x = S.x0 + 1.5 * Math.sin(Math.max(0, t - 0.5) * 2.4) * smooth((t - 0.5) / 0.3); };

/** the sled of src/film/kitchen.js: how the tray and he are moved there, and what the game tells him */
function sled({ carve = 0, hop = null, duck = null, turn = null }) {
  return (m, S, dt, R) => {
    const t = S.t, F = S.sf || (S.sf = {}), damp = (a, b, r) => a + (b - a) * (1 - Math.exp(-r * dt)); if (t <= dt * 1.5) { F.roll = F.tilt = F.slew = F.duck = 0; F.yaw = 0; } m.surf = m.surf || { lean: 0, air: 0, vy: 0, duck: 0, speed: 1, fear: 0.4 };
    const vx = carve ? 13 * Math.sin(t * 3.6) * smooth(t / 0.25) : 0, u = hop ? (t - hop[0]) / hop[1] : -1, air = u > 0 && u < 1, vy = air ? 1 - 2 * u : 0, y = air ? 4 * hop[2] * u * (1 - u) : 0, h = S.at[3] || 0; R.position.x -= Math.cos(h) * vx * dt; R.position.z += Math.sin(h) * vx * dt;
    F.roll = damp(F.roll, clamp(vx / 13, -1, 1), 14); F.tilt = damp(F.tilt, air ? clamp(vy, -0.7, 1) * 0.42 : 0, air ? 16 : 9); F.slew = damp(F.slew, -F.roll * 0.5, 9); F.duck = damp(F.duck, duck && t > duck[0] && t < duck[1] ? 1 : 0, 16); F.yaw += (0.9 + vx * 0.16) * dt; const him = turn ? Math.PI * smooth((t - turn[0]) / (turn[1] - turn[0])) : 0;
    S.y = y + 0.3; R.position.y = S.y; m.groundY = S.y; R.rotation.set(-F.tilt * 0.8, h + F.slew + him, -F.roll * 0.3, 'YXZ'); const q = m.surf; q.lean = F.roll; q.air = air ? 1 : 0; q.vy = vy; q.duck = F.duck; q.fear = turn && him > 0.3 ? 1 : 0.4;
    if (S.tray) { S.tray.position.set(R.position.x - S.x0, y + (air ? 0.05 : 0), R.position.z - S.z0); S.tray.rotation.set(-F.tilt, 0, -F.roll * 0.13, 'YXZ'); }
  };
}

export const SCENES = {
  // ------------------------------------------------------------------------------------------------ on the floor
  idle: { len: 6, cues: [{ t: 0, s: 'idle', speed: 0 }] },
  creep: { len: 3, cues: [{ t: 0, s: 'run', speed: 1.8 }] }, trot: { len: 2, cues: [{ t: 0, s: 'run', speed: 5 }] }, run: { len: 1.6, cues: [{ t: 0, s: 'run', speed: RUN }] },
  panic: { len: 3, cues: [{ t: 0, s: 'run', speed: 24, fear: 1 }] },
  speeds: { len: 8, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.7, s: 'run', speed: 1.5, ramp: 0.2 }, { t: 2.4, speed: 5, ramp: 0.4 }, { t: 3.8, speed: RUN, ramp: 0.4 }, { t: 5.6, speed: 24, ramp: 0.4 }, { t: 7, s: 'run', speed: 0, ramp: 0.35 }] },
  start: { len: 1.4, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.4, s: 'run', d: 0.06, speed: RUN, ramp: 0.12 }] },
  stop: { len: 1.8, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'stop', d: 0.06, speed: 0, ramp: 0.5 }] },
  brake: { len: 1.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.3, speed: 0, ramp: 0.3 }] },
  turn: { len: 2.4, fixed: true, cues: [{ t: 0, s: 'run', speed: 0 }, { t: 0.3, turn: 3.6 }, { t: 1.2, turn: 0 }, { t: 1.4, turn: -5 }, { t: 2.0, turn: 0 }] },
  dart: { len: 2.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.5, dart: 3 }, { t: 1.0, dart: -3 }, { t: 1.5, dart: -3 }, { t: 1.95, dart: 6 }] },
  wetdart: { len: 1.4, cues: [{ t: 0, s: 'run', speed: RUN, wet: 1 }, { t: 0.3, dart: 3 }, { t: 0.8, dart: -3 }] },
  weave: { len: 3, cues: [{ t: 0, s: 'run', speed: RUN }], run(m, S, dt, R) { S.in.steerV = 9 * Math.cos(S.t * 4.2); R.position.x += S.in.steerV * dt; } },
  look: { len: 2.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.6, back: 1 }, { t: 1.3, back: 0 }, { t: 1.6, back: -1 }, { t: 2.1, back: 0 }] },
  drift: { len: 1.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'drift', d: 0.06, o: { side: 1 }, speed: 12, ramp: 0.5 }, { t: 0.85, s: 'run', d: 0.08, speed: RUN, ramp: 0.2 }] },
  // ------------------------------------------------------------------------------------------------ in the air
  jump: { len: 1.3, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'air', d: 0.06, jump: { T: 0.6, H: 3 } }, { t: 0.85, s: 'run', d: 0.07, land: 1 }] },
  longjump: { len: 1.7, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'air', d: 0.06, jump: { T: 0.95, H: 4.6 } }, { t: 1.2, s: 'run', d: 0.07, land: 1 }] },
  jumpdart: { len: 1.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'air', d: 0.06, jump: { T: 0.75, H: 3.8 } }, { t: 0.45, dart: 3 }, { t: 1.0, s: 'run', d: 0.07, land: 1 }] },
  jumpslide: { len: 1.7, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'air', d: 0.06, jump: { T: 0.5, H: 2.4 } }, { t: 0.75, s: 'slide', d: 0.05, slide: 0.4, land: 0.5 }, { t: 1.4, s: 'run', d: 0.09 }] },
  hero: still('hero', 2, undefined, { y: 4, speed: RUN }),
  // ------------------------------------------------------------------------------------------------ low, up, through, along
  slide: { len: 1.6, props: (P) => { for (const x of [-4, 4]) P.box(x - 0.3, x + 0.3, 0, 1.6, 9, 9.5, 0x6b4a30); P.box(-4.4, 4.4, 1.25, 1.6, 8.6, 11.6, 0x8a5a38); }, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'slide', d: 0.05, slide: 0.4 }, { t: 0.95, s: 'run', d: 0.09 }] },
  slidedart: { len: 1.6, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'slide', d: 0.05, slide: 0.7 }, { t: 0.5, dart: 3 }, { t: 0.8, dart: -3 }, { t: 1.3, s: 'run', d: 0.09 }] },
  slidejump: { len: 1.5, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.2, s: 'slide', d: 0.05, slide: 0.6 }, { t: 0.55, s: 'air', d: 0.06, jump: { T: 0.6, H: 3 } }, { t: 1.15, s: 'run', d: 0.07, land: 1 }] },
  mantle: { len: 1.6, props: (P) => P.box(-3, 3, 0, 1.8, 6.35, 16, 0x9a6a40), ground: (z) => (z > 6.2 && z < 16 ? 1.8 : 0), cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.3, s: 'mantle', d: 0.05, o: { T: 0.27, h: 1.8 }, up: { T: 0.25, y: 1.8 }, speed: 7 }, { t: 0.57, s: 'run', d: 0.07, speed: RUN, ramp: 0.1 }, { t: 1.0, s: 'air', d: 0.07, jump: { T: 0.42, H: 0.9, to: 0 } }, { t: 1.42, s: 'run', d: 0.07, land: 0.7 }] },
  scramble: { len: 1.8, props: (P) => P.box(-3, 3, 0, 2.3, 5.7, 16, 0x9a6a40), ground: (z) => (z > 5.6 ? 2.3 : 0), cues: [{ t: 0, s: 'run', speed: 12 }, { t: 0.35, s: 'scramble', d: 0.05, o: { T: 0.8, h: 2.3 }, up: { T: 0.8, y: 2.3, slow: true }, speed: 1.4 }, { t: 1.15, s: 'run', d: 0.09, speed: 12, ramp: 0.2 }] },
  squeeze: { len: 1.5, props: (P) => { P.box(-4, -0.72, 0, 3, 4, 9, 0x7a5236); P.box(0.72, 4, 0, 3, 4, 9, 0x7a5236); }, cues: [{ t: 0, s: 'run', speed: 12 }, { t: 0.2, s: 'squeeze', d: 0.08, speed: 7, ramp: 0.1 }, { t: 1.0, s: 'run', d: 0.09, speed: 14, ramp: 0.1 }] },
  wall: { len: 1.4, fixed: true, props: (P) => P.box(2.2, 2.6, 0, 7, 3, 16, 0x7a5a48), cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.25, s: 'wall', d: 0.07, o: { side: 1 } }, { t: 0.75, s: 'air', d: 0.06, o: { }, jump: { T: 0.42, H: 1.0, to: 0 } }, { t: 1.17, s: 'run', d: 0.07, land: 0.8 }], run(m, S, dt, R) { const t = S.t; if (t > 0.13 && t < 0.25) { const k = smooth((t - 0.13) / 0.12); R.position.x = S.x0 + 2.15 * k; R.position.y = 1.7 * k; S.y = R.position.y; } else if (t >= 0.25 && t < 0.75) { R.position.x = S.x0 + 2.2; S.y = 1.7 + 0.6 * Math.sin(Math.PI * (t - 0.25) / 0.5); R.position.y = S.y; m.groundY = -1e9; } else if (t >= 0.75) { m.groundY = 0; R.position.x = S.x0 + 2.2 * (1 - smooth((t - 0.75) / 0.42)); } } },
  surf: { way: true, len: 3.2, props: (P, S) => { S.tray = P.tray(); }, ground: () => 0.3, cues: [{ t: 0, s: 'surf', speed: 25 }], run: sled({ carve: 1 }) },
  surfhop: { way: true, len: 1.4, props: (P, S) => { S.tray = P.tray(); }, ground: () => 0.3, cues: [{ t: 0, s: 'surf', speed: 25 }, { t: 0.95, land: 1 }], run: sled({ hop: [0.3, 0.65, 3] }), followY: 0.6 },
  surfduck: { way: true, len: 1.6, props: (P, S) => { S.tray = P.tray(); P.box(-5, 5, 1.25, 1.9, 9, 14, 0x8a5a38); }, ground: () => 0.3, cues: [{ t: 0, s: 'surf', speed: 25 }], run: sled({ duck: [0.15, 0.95] }) },
  surfend: { way: true, len: 1.2, props: (P, S) => { S.tray = P.tray(); }, ground: () => 0.3, fixed: true, cues: [{ t: 0, s: 'surf', speed: 25 }], run: sled({ turn: [0.15, 0.67] }) },
  // ------------------------------------------------------------------------------------------------ hit
  roll: { len: 1.3, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.2, s: 'roll', d: 0.05, o: { T: 0.5, side: 1 }, speed: 12 }, { t: 0.72, s: 'run', d: 0.08, speed: RUN, ramp: 0.2 }] },
  tumble: { len: 1.2, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.2, s: 'tumble', d: 0.05, o: { spin: -1.6 }, speed: 9, jump: { T: 0.6, H: 2.0 } }, { t: 0.8, s: 'flat', d: 0.04, o: { T: 0.2 }, speed: 0 }] },
  thrown: { len: 1.5, cues: [{ t: 0, s: 'thrown', speed: 14, jump: { T: 1.4, H: 5 } }] },
  flat: { len: 1.5, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.2, s: 'flat', d: 0.02, o: { T: 0.35 }, speed: 0 }] },
  dazed: still('dazed', 3),
  caughttail: { len: 3, fixed: true, tail: true, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.02, s: 'caught', d: 0.1, o: { by: 'tail' } }], run(m, S, dt, R) { hand(m, S, dt, R); S.y = R.position.y; H[0] = R.position.x; H[1] = R.position.y; H[2] = R.position.z; m.tailHeld = H; m.tailHi = 10; m.groundY = 0; } },
  caughtscarf: { len: 3, fixed: true, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.02, s: 'caught', d: 0.1, o: { by: 'scarf' } }], run(m, S, dt, R) { hand(m, S, dt, R); S.y = R.position.y; H[0] = R.position.x; H[1] = R.position.y; H[2] = R.position.z; m.scarfHeld = H; m.groundY = 0; } },
  splash: { len: 2.6, cues: [{ t: 0, s: 'thrown', speed: 9, jump: { T: 0.35, H: 1.5 } }, { t: 0.35, s: 'splash', d: 0.03, speed: 0, land: 1 }, { t: 1.55, s: 'shake', d: 0.1 }] },
  shake: { len: 1.6, cues: [{ t: 0, s: 'idle', speed: 0, do: (m) => { m.wet = 1; m.mess = 0.6; } }, { t: 0.2, s: 'shake', d: 0.08 }] },
  flinch: { len: 1.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.3, flinch: 1 }, { t: 0.9, flinch: -1 }] },
  // ------------------------------------------------------------------------------------------------ acting
  find: { len: 4.4, props: (P, S) => { const w = P.box(-0.3, 0.3, 0, 0.5, 2.1, 2.9, 0xf0b840); S.wedge = w; }, cues: [{ t: 0, s: 'find', d: 0.1, speed: 0, o: { take: true } }], run(m, S) { if (S.wedge) S.wedge.visible = S.t < 2.62; } },
  sniff: still('sniff', 3), reach: { len: 1.6, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.2, s: 'reach', d: 0.15 }], run(m, S) { S.in.k = clamp((S.t - 0.2) / 1.0); } }, grab: { len: 1.4, cheese: true, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.2, s: 'grab', d: 0.1 }] },
  freeze: { len: 1.6, cheese: true, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.3, s: 'freeze', d: 0.05 }] },
  gulp: still('gulp', 3.4), listen: still('listen', 4), taunt: still('taunt', 2), wiggle: still('wiggle', 1.4), pant: still('pant', 4), cower: still('cower', 2),
  victory: still('victory', 3), dance: still('dance', 3), crouch: still('crouch', 1.4), groom: still('groom', 4),
  carry: { len: 1.4, cheese: true, cues: [{ t: 0, s: 'carry', speed: 12 }] },
  climb: { len: 2.4, fixed: true, props: (P) => P.tube([0, 0, 0.27], [0, 30, 0.27], 0.26, 0xa8683c), cues: [{ t: 0, s: 'climb', speed: 0, y: 1.6 }], run(m, S, dt, R) { const v = S.t < 1.5 ? 6 : S.t < 2 ? 0 : -4; S.y += v * dt; R.position.y = S.y; m.groundY = 0; }, followY: 1 },
  hang: { len: 3, fixed: true, props: (P) => P.box(-4, 4, 4.4, 5, 0.12, 5, 0x9a6a40), cues: [{ t: 0, s: 'hang', speed: 0, y: 5 }], run(m) { m.groundY = 0; }, followY: 0.6 },
  rope: { len: 4, props: (P, S) => P.tube([0, 2.92, -30], [0, 2.92, 60], 0.085, 0xb89a70, 6), ground: () => 0, cues: [{ t: 0, s: 'rope', speed: 3, y: 3 }], followY: 1 },
  peek: { len: 1.9, fixed: true, props: (P) => P.box(-4, 4, 0, 1.7, 0.78, 2, 0x9a6a40), cues: [{ t: 0, s: 'peek', speed: 0, o: { h: 1.7, T: 1.6 } }] },
  // ------------------------------------------------------------------------------------------------ looks and faces
  flour: { len: 2, cues: [{ t: 0, s: 'run', speed: RUN }], run(m, S) { m.flour = clamp(S.t / 1.8); } },
  wet: { len: 1, cues: [{ t: 0, s: 'idle', speed: 0, do: (m) => { m.wet = 1; } }] },
};
for (const f of ['calm', 'brave', 'scared', 'awe', 'cheeky', 'strain', 'relief', 'ouch']) SCENES['face-' + f] = { len: 1, cues: [{ t: 0, s: 'rest', speed: 0, face: f }] };
const H = [0, 0, 0];

/** plays a scene on a rat: moves his root as the game would, gives him his cues and inputs. (The viewer draws it, tools/rat/check.mjs measures it) */
export class Play {
  /** at: [x, y, z, heading]; override: a function for mouse.override; cheese: he has the wedge in every scene; looks: { flour, wet, mess } all the time */
  constructor(m, { at = [0, 0, 0, 0], props = null, override = null, cheese = false, looks = null } = {}) { this.m = m; this.looks = looks; this.at = at; this.props = props; this.ov = override; this.cheese = cheese; this.name = ''; this.scene = null; this.in = {}; this.x0 = this.z0 = 0; this.y = 0; }
  reset(name) {
    const m = this.m, R = m.root, at = this.at, S = this; S.name = name; S.scene = SCENES[name] || { len: 3, cues: [{ t: 0, s: name, speed: 0 }] }; S.t = 0; S.i = 0; S.speed = 0; S.from = 0; S.to = 0; S.ramp = 0; S.rt = 0; S.steer = 0; S.dart = S.air = S.rise = S.sl = S.wedge = S.tray = null; S.y = 0; S.in = {};
    R.position.set(at[0], at[1], at[2]); R.rotation.set(0, at[3] || 0, 0); m.lookBack = 0; m.lookAt(null); m.face(null); m.faceK = 0; m.override = this.ov; m.wet = m.mess = m.flour = 0; m.tailHeld = m.scarfHeld = null; m.tailHi = 0; m.cheeseVisible = this.cheese || !!S.scene.cheese; m.groundY = at[1]; m.renew();
    const c = S.scene.cues[0]; S.x0 = at[0]; S.z0 = at[2]; m.setState('idle', 0.001); this.cue(c, true); m.resetTail(); for (let i = 0; i < (S.scene.warm ?? 30); i++) this.tick(1 / 60, true); S.t = 0; m.stateTime = m.prevTime = 0; S.z0 = R.position.z; if (this.props) { this.props.clear(); this.props.g.position.set(at[0], at[1], S.z0); S.scene.props?.(this.props, S); }
  }
  cue(c, now) {
    const m = this.m, S = this, R = m.root;
    if (c.speed !== undefined) { S.to = c.speed; S.ramp = now ? 0 : c.ramp ?? 0; S.from = S.speed; S.rt = 0; if (!S.ramp) S.speed = S.to; }
    if (c.dart) S.dart = { t: 0, T: Math.abs(c.dart) > 4 ? 0.2 : 0.15, d: c.dart }; if (c.jump) S.air = { t: 0, T: c.jump.T ?? 0.6, H: c.jump.H ?? 3, y0: S.y, y1: c.jump.to ?? S.y }; if (c.up) S.rise = { t: 0, T: c.up.T, y0: S.y, y1: c.up.y, slow: c.up.slow }; if (c.slide !== undefined) S.sl = { t: 0, hold: c.slide };
    if (c.back !== undefined) m.lookBack = c.back; if (c.face !== undefined) m.face(c.face); if (c.look !== undefined) { if (c.look) m.lookAt(R.position.x + c.look[0], c.look[1], R.position.z + c.look[2]); else m.lookAt(null); }
    if (c.land !== undefined) m.land(c.land); if (c.flinch) m.flinch(1, c.flinch); if (c.y !== undefined) S.y = c.y; if (c.cheese !== undefined) m.cheeseVisible = c.cheese; if (c.do) c.do(m, S);
    for (const k of INPUTS) if (c[k] !== undefined) S.in[k] = c[k]; if (c.s) m.setState(c.s, now ? 0.001 : c.d ?? 0.08, c.o || (c.again ? { again: true } : undefined));
  }
  tick(dt, warm = false) {
    const S = this, m = S.m, R = m.root, at = S.at, Q = S.scene.cues; S.t += dt; if (!warm) while (S.i + 1 < Q.length && Q[S.i + 1].t <= S.t) S.cue(Q[++S.i]);
    if (S.ramp) { S.rt += dt; const k = clamp(S.rt / S.ramp); S.speed = lerp(S.from, S.to, k); if (k >= 1) S.ramp = 0; } S.steer = 0; const r = S.scene.way ? at[3] || 0 : R.rotation.y;          // (way: which way he goes has nothing to do with where he looks)
    if (S.dart) { const D = S.dart, e = (q) => 1 - (1 - q) ** 2.2, a = e(clamp(D.t / D.T)); D.t += dt; const b = e(clamp(D.t / D.T)); S.steer = -D.d * (b - a) / dt; if (D.t >= D.T) S.dart = null; }
    const I = S.in; I.speed = S.speed; I.steerV = S.steer; if (S.air) { const A = S.air; A.t += dt; const u = clamp(A.t / A.T); S.y = lerp(A.y0, A.y1, u) + 4 * A.H * u * (1 - u); I.u = I.airU = u; I.vy = 1 - 2 * u; if (u >= 1) { S.air = null; S.y = A.y1; } }
    if (S.rise) { const A = S.rise; A.t += dt; const u = clamp(A.t / A.T); S.y = lerp(A.y0, A.y1, A.slow ? smooth((u - 0.5) / 0.5) : smooth(u)); if (u >= 1) S.rise = null; }
    if (S.sl) { const A = S.sl; A.t += dt; I.u = I.airU = A.t < 0.16 ? A.t / 0.16 * 0.55 : A.t < 0.16 + A.hold ? 0.55 : Math.min(1, 0.55 + (A.t - 0.16 - A.hold) / 0.14 * 0.45); if (I.u >= 1 && m.state !== 'slide') S.sl = null; }
    R.position.x += (Math.sin(r) * S.speed + Math.cos(r) * S.steer) * dt; R.position.z += (Math.cos(r) * S.speed - Math.sin(r) * S.steer) * dt; R.position.y = at[1] + S.y; if (I.turn) R.rotation.y += I.turn * dt; m.groundY = at[1] + (S.scene.ground?.(R.position.z - S.z0, R.position.x - S.x0) ?? 0); if (!warm) S.scene.run?.(m, S, dt, R); if (S.looks) Object.assign(m, S.looks); m.update(dt, I);
  }
}
const INPUTS = ['fear', 'wet', 'turn', 'slopePitch', 'airU', 'vy', 'u', 'duck', 'bank'];
void TAU;
