// TOPO! - THE HALL'S PEOPLE ON THEIR FEET (v18). Seated, a guest is acts18's DinerActor: his table, his chair and the moment it moves are
// the scene's, and stay what they were. From the moment he gets up a RECORDED body (world/motion.js) has him: he rises, jumps, takes his
// head in his hands, shouts with his arms, throws with his whole weight. What he does is a PART - beats on the scene's own clock - so a
// rewind finds him in the middle of it and not at its beginning.
//   GuestActor   the person (DinerActor's own interface: sitAt, standAt, standUp, startle, update, events, chair ...)
//   uproar(K)    who does what in the uproar, second by second
import * as THREE from 'three';
import { DinerActor } from '../world/acts18.js';
import { Mover } from '../world/motion.js';
import { clamp, smooth } from '../engine/util.js';

const PI = Math.PI, TAU = PI * 2, START = -Infinity, wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const _p = new THREE.Vector3(), _k = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), _up = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI / 2);
/** where a thing lies in a hand (the hand's own frame): a dish on the palm and the roots of the fingers, a bar through the fist */
const DISH = new THREE.Vector3(0, -1.75, 0.72), FIST = new THREE.Vector3(0, -1.46, 0.675);
/** a stack held up before the chest on one hand (see CARRY in motion.js) */
const STACK = [0.9, -2.9, 3.9, 1.7, -4.5, -0.5, -0.15];
/** a value along keys [[at, value], ...], eased from one to the next */
const along = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
/** the seat of the recorded chair, and until when he is on it */
const SEAT = { y: 6.82, w: [[0.6, 1], [1.05, 0]] };

/** the bones as the old poses expect them: a recording also moves the collar bones and what the hands were told, the old poses never touch those */
const bare = (h) => {
  const B = h.B; if (!h._bare) h._bare = ['clavL', 'clavR'].filter((n) => B[n]).map((n) => [B[n], B[n].quaternion.clone()]);
  for (const [b, q] of h._bare) b.quaternion.copy(q); if (h.moods) h.moods.length = 0; h.talk = 0; h.root.rotation.x = h.root.rotation.z = 0; h.root.position.y = 0; B.hips.position.x = B.hips.position.z = 0;
};

export class GuestActor extends DinerActor {
  constructor(h, o = {}) {
    super(h, o); this.lib = o.lib; this.rest = o.rest || 'idle_a'; this.mv = null; this.up = null; this.part = null; this.beat = 0; this.T = -1e9; this.throwing = null; this.faces = null; this.gaze = 1; this.d = 0; this.then = null; this.since = 0; this.load = null; this.swing = null; bare(h);
  }
  get body() { return this.mv || (this.mv = new Mover(this.h, this.lib, { seed: 1 + (Math.round(Math.abs(this.seed) * 73) % 991), rest: this.rest })); }
  standAt(x, z, yaw = 0) { super.standAt(x, z, yaw); const m = this.body; m.place(x, z, yaw, 0); m.play(this.rest, { fade: 0 }); m.update(0); return this; }

  /** gets up from his chair (len: seconds; back, skew: how his legs shove the chair - the scene's numbers, and the scene's clock) */
  standUp(o = {}) {
    if (!this.seated || this.up) return 0; const s = this.s, r = this.h.root, len = o.len ?? 0.95; this.one = null;      // (a start in his seat does not hold him down in it)
    if (!this.chairAt) { this.chairAt = r.position.clone(); this.chairYaw = r.rotation.y; } this.up = { t: 0, len, back: o.back ?? this.rng.range(2.6, 3.8) * s, skew: o.skew ?? this.rng.range(-0.22, 0.22), scr: false };
    const m = this.body, c = this.lib.get('stand_up'); c.m.seat ||= SEAT; m.sitOn(this.seatY); m.play('stand_up', { at: 0.42, speed: clamp(0.92 / len, 0.9, 1.9), fade: 0.26, travel: o.travel ?? 0.28 }); return len;
  }
  startle() { if (this.seated) return super.startle(); this.does('startle_back_c', 0, { travel: 0.25, fade: 0.1, mood: 'surprise' }); return 1; }

  // ---------------------------------------------------------------------------------------------------------------- what he can be told to do
  /** a recorded movement, from a second of it on. o: mood, fade, speed, mirror, travel (how much of the way it went he goes), then */
  does(name, at = 0, o = {}) { if (o.mood !== undefined) this.feels(o.mood); this.body.play(name, { at, fade: o.fade ?? 0.3, speed: o.speed, mirror: o.mirror, travel: o.travel, then: o.then, hold: o.hold }); return this; }
  feels(mood, time = 0.14) { this.h.feel(mood, 1, time); return this; }
  goes(x, z, o = {}) { this.body.walkTo(x, z, o); return this; }
  /** the whole body winds up and lets go at second T of the scene's clock, towards a point */
  throws(name, T, target, o = {}) { this.feels(o.mood || { rage: 0.9 }, 0.12); if (this.load) this.load.want = 0; this.throwing = { T, b: this.body.hit(name, { time: Math.max(0.05, T - this.T), target, side: 'R', travel: o.travel ?? 0.32, fade: 0.26, step: 0, low: 1.5 }) }; return this; }
  /** he has a stack of something up on his right hand until he throws it */
  holds(shape = 'tray', at = STACK) { const m = this.body; m.shape('R', shape); if (at) { this.load = { side: 'R', kind: 'tray', at, w: 1, want: 1 }; m.carry = this.load; } return this; }
  /** empty hands again */
  empty() { const m = this.body; m.shape('R', null); m.carry = null; this.load = null; return this; }
  /** a recorded blow whose mark falls exactly at second T of the scene's clock (what he swings is the scene's: see mops) */
  swings(name, T, o = {}) { if (o.mood) this.feels(o.mood, 0.12); this.swing = { T, t: this.body.play(name, { by: Math.max(0.05, T - this.T), marker: 'hit', travel: o.travel ?? 0.1, fade: o.fade ?? 0.28, then: o.then }) }; return this; }
  /** both fists round a long shaft: `top` is where the upper one has it, `d` its direction (up), `gap` how far down the lower one is */
  grips(top, d, gap) {
    const m = this.body, H = this._gr || (this._gr = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))), hs = this.h.B.handR.scale.x;
    for (let i = 0; i < 2; i++) {      // (the thumb towards the shaft's end, the forearm square to it)
      const G = H[i], g = i ? -1 : 1; G.p.copy(top).addScaledVector(d, i ? -gap : 0.3); this.h.B[i ? 'shR' : 'shL'].getWorldPosition(_y).sub(G.p); _y.y -= 1.5; _y.addScaledVector(d, -_y.dot(d)).normalize(); _x.copy(d).multiplyScalar(g); _z.crossVectors(_x, _y); G.q.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z));
      G.p.sub(_k.set(0, 0.14, 0.255).multiplyScalar(hs).applyQuaternion(G.q)); m.handTo(i ? 'R' : 'L', G.p, { q: G.q, rate: 30, out: 1.1 });
    }
    return this;
  }
  /**
   * The mop, standing beside the way: its head goes where the scene wants it, the shaft from there to his hands before his chest. tm: the
   * swing's own clock, seconds before the head crosses the middle lane (1.25: at rest by his feet - 0: down across the way, and held).
   * C: the middle lane's point there; across, way: the unit vectors across and along the way; mop: origin at its head, +y its shaft (len)
   */
  mops(tm, C, across, way, mop, len, out) {
    const s = this.s, c = this.h.B.chest; out.copy(C).addScaledVector(across, along(tm, [[-0.16, 5.6], [0.16, -5.6], [0.45, -9.5], [0.8, -11.5], [1.25, -4.4]])).addScaledVector(way, along(tm, [[-0.16, 0.7], [0.16, -0.7], [0.45, -2.2], [0.8, -3.4], [1.25, -1]])); out.y = along(tm, [[-0.2, 0.6], [0.16, 0.6], [0.45, 9], [0.8, 15.5], [1.25, 0.7]]);
    c.updateWorldMatrix(true, false); _t.set(0, -3.9 * s, 3.1 * s).applyMatrix4(c.matrixWorld); _d.copy(_t).sub(out); const l = _d.length() || 1; _d.multiplyScalar(1 / l); _t.copy(out).addScaledVector(_d, clamp(l, 9.5, len - 1.6));
    mop.position.copy(out); mop.quaternion.setFromUnitVectors(UP, _d); mop.rotateY(Math.atan2(way.x, way.z)); this.grips(_t, _d, 4.2 * s); return out;
  }
  /** where a thing in his hand is and how it lies: 'dish' (its up along the palm's), 'bar' (its length through the fist) */
  carries(pos, quat, kind = 'dish', side = 'R') {
    const b = this.h.B['hand' + side]; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(_p, quat, _k); pos.copy(kind === 'bar' ? FIST : DISH).applyMatrix4(b.matrixWorld); if (kind !== 'bar') quat.multiply(_up); return pos;
  }

  // ---------------------------------------------------------------------------------------------------------------- his part
  /** his part: [[second, (him) => ...], ...] on the scene's clock (START: how he is before anything happens) */
  learn(part) { this.part = part; this.beat = 0; while (part.length > this.beat && part[this.beat][0] === START) part[this.beat++][1](this); return this; }
  /** the scene's clock. Far past his next beat (a rewind has put him back to where he began): he is taken through his part up to now */
  clock(T, dt, ctx) {
    const P = this.part; if (P && this.beat < P.length) { let t = P[this.beat][0]; if (T - t > 0.3) for (; t < T - 0.1; t += 0.1) { this._cue(t); this.update(0.1, ctx); } }
    this._cue(T); return this.update(dt, ctx);
  }
  _cue(T) {
    this.T = T; const P = this.part; if (P) while (this.beat < P.length && P[this.beat][0] <= T) P[this.beat++][1](this);
    const F = this.throwing; if (F) { if (F.b.hit || this.body.blow !== F.b) this.throwing = null; else F.b.time = Math.max(0, F.T - T); }
    const W = this.swing; if (W) { if (W.t.met || this.body.base !== W.t) this.swing = null; else W.t.by = Math.max(0, W.T - T); }
  }

  update(dt, ctx = {}) {
    if (this.seated && !this.up) { super.update(dt, ctx); return this; }
    dt = Math.min(dt, 0.1); this.events.length = 0; this.t += dt; const m = this.body, r = this.h.root, s = this.s, U = this.up, look = ctx.look || ctx.target || null;
    if (U) {      // (the chair goes back as his knees straighten: the same clock as ever)
      U.t += dt; const u = U.t / U.len, push = smooth((u - 0.3) / 0.35); if (!U.scr && push > 0.05) { U.scr = true; this._ev('chair'); }
      this.chairBack = U.back * (push + 0.06 * Math.sin(push * PI)); this.chairSkew = U.skew * push; if (u >= 1) { this.up = null; this.seated = false; this.pv.seated = false; m.sitOn(null); this.since = 0; }
    } else if (this.then && this.then.length) { this.since += dt; while (this.then.length && this.then[0][0] <= this.since) this.then.shift()[1](this); }
    if (this.load) { const L = this.load; L.w = clamp(L.w + clamp(L.want - L.w, -dt / 0.24, dt / 0.3)); }
    m.lookAt(look, this.gaze, { body: 0.5 });
    // (he keeps his front to it: when it has run far enough round him he turns after it, with steps)
    if (this.faces === 'rat' && look && !U && !m.turn && !m.way && !m.blow) { const to = Math.atan2(look.x - r.position.x, look.z - r.position.z); if (Math.abs(wrap(to - m.yaw)) > 0.65) m.turnTo(to, { speed: 4.4 }); }
    m.distance(this.d); m.update(dt);
    if (this.chairAt) { const cy = this.chairYaw, cb = this.chairBack + 0.3 * s; this.chair.x = this.chairAt.x - Math.sin(cy) * cb; this.chair.z = this.chairAt.z - Math.cos(cy) * cb; this.chair.yaw = cy + this.chairSkew; }
    this.busy = !!this.up; return this;
  }
}

const FRIGHT = { fear: 0.7, talk: 1 }, CRY = { scream: 0.95 }, ANGRY = { rage: 0.5, talk: 1 }, OH = { surprise: 1 };

/** what the two men by the aisle do once they are up and see what runs past their shoes: [seconds after they stand, ...] */
export const ROSE = {
  push1: () => [[0, (a) => { a.faces = 'rat'; }], [0.02, (a) => a.does('argue_b2', 0.45, { mood: OH, fade: 0.26 })], [0.9, (a) => a.feels(ANGRY)]],
  push2: () => [[0, (a) => { a.faces = 'rat'; }], [0.02, (a) => a.does('argue_a1', 9.35, { mood: OH, fade: 0.26 })], [0.7, (a) => a.feels(FRIGHT)]],
};

/**
 * The uproar, second by second: 0 = the rat is out from under the long table (dining.js: S_T1), then as he runs. Everybody does what a
 * person does: starts, jumps back, takes their head in their hands - and only then shouts, grabs what is at hand and throws it.
 * K: first ('mother' | 'father': who sees it first), LT (the long table), out (x, z: where she runs), rel ({ stC, stB, stA }: when each lets go, mop: when it is down),
 *    at ({ stC, stB, stA }: Vector3, where it is to go)
 */
export function uproar(K) {
  const E = 1 / 9.2, up = (w) => (K.first === w ? -8 : -3) * E, seen = (w) => (K.first === w ? [[-14 * E, (a) => a.startle()]] : []), L = K.LT, R = K.rel, P = {
    // her baby is down there with it
    mother: [...seen('mother'), [up('mother'), (a) => a.standUp({ len: 0.85 })], [up('mother') + 0.72, (a) => a.does('argue_b1', 0.5, { mood: CRY })], [up('mother') + 1.6, (a) => a.feels(FRIGHT)], [1.86, (a) => a.goes(L.x + 4, L.z1 + 9, { speed: 14, then: 'peer_down' })]],
    father: [...seen('father'), [up('father'), (a) => a.standUp({ len: 0.9 })], [up('father') + 0.78, (a) => a.does('argue_a1', 1.0, { mood: ANGRY })]],
    // the two at the table's end, in the panic shot: she sees it first
    pan2: [[-0.66, (a) => a.does('startle_back_b', 0.04, { travel: 0.22, fade: 0.1, mood: OH })], [0.02, (a) => a.does('argue_b1', 0.6, { mood: CRY, fade: 0.26 })]],
    pan1: [[0.14, (a) => a.does('startle_back_a', 0.04, { travel: 0.3, fade: 0.1, mood: 'scream' })], [0.78, (a) => a.does('argue_a1', 1.05, { mood: ANGRY })]],
    // she leaps up from her table and takes it with her; he cannot believe it
    sit1: [[0.936, (a) => a.standUp({ len: 0.5, travel: 0.4 })], [1.36, (a) => a.does('argue_b1', 11.85, { mood: CRY, fade: 0.24 })], [2.1, (a) => a.does('argue_b1', 0.55, { mood: FRIGHT })]],
    sit2: [[1.09, (a) => a.startle()], [1.54, (a) => a.standUp({ len: 0.8 })], [2.22, (a) => a.does('argue_a1', 1.0, { mood: ANGRY })]],
    // the three who throw: a start - a shout - the whole body into it - and back from it as it comes past their own feet
    stC: [[START, (a) => a.holds()], [0.18, (a) => a.does('argue_b2', 0.4, { mood: OH })], [0.95, (a) => a.feels(ANGRY)], [R.stC - 1.42, (a) => a.throws('throw_a', R.stC, K.at.stC)], [R.stC + 0.04, (a) => a.empty()], [R.stC + 0.72, (a) => a.does('argue_a2', 9.1, { mood: ANGRY })], [4.05, (a) => a.does('startle_back_b', 0.05, { travel: 0.45, fade: 0.1, mood: OH })], [4.72, (a) => a.does('argue_a1', 1.1, { mood: FRIGHT })]],
    stB: [[START, (a) => a.holds()], [0.4, (a) => a.does('startle_a', 0.04, { travel: 0.2, fade: 0.12, mood: OH })], [0.95, (a) => a.does('argue_a1', 9.2, { mood: ANGRY })], [R.stB - 1.3, (a) => a.throws('throw_b', R.stB, K.at.stB)], [R.stB + 0.04, (a) => a.empty()], [R.stB + 0.7, (a) => a.does('argue_b2', 2.5, { mood: ANGRY })], [5.2, (a) => a.does('startle_back_a', 0.05, { travel: 0.5, fade: 0.1, mood: OH })], [5.86, (a) => a.does('argue_a1', 1.1, { mood: FRIGHT })]],
    stA: [[START, (a) => a.holds('grip', null)], [0.6, (a) => a.does('argue_b2', 2.5, { mood: OH })], [1.6, (a) => a.feels(ANGRY)], [2.4, (a) => a.does('argue_a1', 9.2)], [R.stA - 1.36, (a) => a.throws('throw_under', R.stA, K.at.stA)], [R.stA + 0.04, (a) => a.empty()], [R.stA + 0.75, (a) => a.does('argue_a2', 7.1, { mood: ANGRY })], [6.45, (a) => a.does('startle_back_b', 0.05, { travel: 0.45, fade: 0.1, mood: OH })], [7.1, (a) => a.does('argue_a1', 1.1, { mood: FRIGHT })]],
    // the waiter by the door, mopping up what was spilt there: the mop itself is the scene's (its clock: 1.05 s before the rat is there it is down)
    wDrop: [[START, (a) => { const m = a.body; m.shape('L', 'grip'); m.shape('R', 'grip'); }], [R.mop - 2.35, (a) => a.does('startle_a', 0.05, { travel: 0.05, fade: 0.14, mood: OH })], [R.mop - 1.7, (a) => a.does('idle_hips', 1, { mood: { rage: 0.8 } })], [R.mop - 0.98, (a) => a.swings('sweep_a', R.mop, { mood: { rage: 0.7, talk: 1 } })], [R.mop + 0.03, (a) => a.does('smash_a', 1.27, { fade: 0.22, mood: { rage: 0.9 } })], [R.mop + 1.5, (a) => a.does('argue_a1', 1.1, { mood: ANGRY })]],
    // she does not stay to see it
    runL: [[0.93, (a) => a.does('startle_a', 0.05, { travel: 0.25, fade: 0.12, mood: CRY })], [1.42, (a) => { a.gaze = 0.4; a.goes(K.out.x, K.out.z, { style: 'jog_a', speed: 19, then: 'argue_b1' }); }]],
  };
  return P;
}
