// CAST18 - THE DINING ROOM'S ACTING (new file; nothing here changes the game's own pose code in human.js)
// Two controllers the scene builder drives, one per person, each with its own seed so that no two people - and no two calls -
// move alike:
//   BabyActor(h, { seed })   the baby girl on all fours: crawl, lurch, reach-and-slap, sit back and giggle, pause and look
//   DinerActor(h, { seed })  a grown-up: sitting (eat / drink / talk / laugh), pushing the chair back and standing, startled,
//                            shouting and pointing, stomping at a spot on the floor, running in panic, walking with a tray,
//                            backing into a table
// Both own the whole frame of their person: call actor.update(dt, ...) once per frame INSTEAD of h.apply(dt). Hands, knees and
// feet that are down are locked to the floor where they came down (two-bone IK after the pose is applied) - nothing skates.
// Everything is in world units (1 = 7 cm) and world space; the person's root (h.root) is on the floor under the hips.
//
// =============================================== API AT A GLANCE (for the scene builder) ===============================================
// Units: world units (1 = 7 cm), world space, y up, the floor at y = 0. Yaw: radians about y, 0 = facing +z, + = turning to his left (+x).
// Times in seconds. A `seed` (any integer) fixes a person's habits and every random choice he makes: same seed + same calls = same motion;
// give every person another seed and no two move alike. Events are read from actor.events AFTER update(): an array rebuilt each frame of
// { type: string, pos?: THREE.Vector3 (world; a copy, yours to keep) } - an event is there in the frame it happens, e.g. the grab that
// LANDS is { type: 'slap', pos } in the frame the hand hits the floor.
//
// const cast = makeCast(models)                       // src/world/cast.js: cast.baby(), .lady(), .nonna(), .gent(), .elder(), .waiterR(), .waiterS(), .waiterT()
//
// ---- BabyActor ------------------------------------------------------------------------------------------------------------------
// new BabyActor(h: Human, { seed = 1, mode = 'chase', speed = 9 })      h = cast.baby(); add h.root to the scene yourself
//   .place(x, z, yaw = 0) -> this                     put her down on all fours at world (x, z) (no crawl in between)
//   .update(dt, target: Vector3 | null) -> this       ONCE PER FRAME, instead of h.apply(dt). target = what she is after (the rat's world
//                                                     position; y is used for where she looks). null = keeps the last one.
//   .mode   'chase' (crawls after target and acts by herself) | 'crawl' (only crawls after it; you call the actions) | 'idle' (stays, watches)
//   .speed  units / s she crawls at: 4 slow, 8 eager, 12 fast, 16 frantic (she eases in and out of it; stops ~2.6 units short of target)
//   actions - each RETURNS ITS LENGTH in seconds and queues behind the one that is on (at most 2 wait; more are dropped, returning the length anyway):
//     .grab(both = false, hand = 0) -> s              reach and slap at target. hand: +1 her left, -1 her right, 0 = the nearer. The hand follows
//                                                     the target until 0.16 s in, comes down at 0.26 s ('slap' event, pos = where it hit: on the
//                                                     target if within .reachOf(), else as far towards it as her arm goes), is held, and lets go.
//     .lurch() -> 0.55                                a sudden scramble forward (about +1.7 x speed for half a second), event 'effort'
//     .plop(len = 0.7) -> len + 0.75                  her arms give way: flat on her tummy ('plop' event at 0.2 s, pos), lies len s, pushes up ('effort')
//     .giggle(len = 1.8) -> len + 0.9                 sits back on her heels, hands up, laughing: events 'giggle' (0.3 s) then 'ha' per peal
//     .look(len = 1.2) -> len + 0.5                   stops, one hand in the air, head on one side: event 'coo' (0.25 s)
//   .reachOf() -> units                               how far ahead of her root (h.root.position) a slap can land (about 5.2)
//   .busy : boolean                                   an action is on or queued          .act : the action on now ({ type, t, len }) or null
//   .events: 'hand' | 'knee' (one put down: pos - for pats on the floor), 'slap' (pos), 'plop' (pos), 'effort', 'giggle', 'ha', 'coo'
//   Her hands and knees are locked to the floor where they come down; she turns by crawling round, never on the spot.
//
// ---- DinerActor (diners and waiters) --------------------------------------------------------------------------------------------
// new DinerActor(h: Human, { seed = 1, seatY = 6.4, tableY = 10.9, tableZ = 3.4, hand = (by seed) -1 right | +1 left, habit = (by seed)
//                            'eat' | 'talk' | 'drink' | 'listen', tray = null })
//                            seatY = height of the chair's seat, tableY = of the table top, tableZ = how far ahead of the seat its near edge is
//   .sitAt(x, z, yaw = 0) -> this                     seated on a chair at world (x, z) facing yaw (the table ahead of him); .seated = true
//   .standAt(x, z, yaw = 0) -> this                   on his feet there
//   .update(dt, ctx = {}) -> this                     ONCE PER FRAME, instead of h.apply(dt).
//                                                     ctx.look: Vector3 | null - what the eyes and head go to (a companion's head: h.headPos(v))
//                                                     ctx.target: Vector3 | null - the rat / the spot on the floor that startle, shout and stomp are about
//   seated:   .activity = 'auto' (his own mix) | 'eat' | 'drink' | 'talk' | 'laugh' | 'listen'
//             .standUp() -> s (about 1.2 .. 1.7)      shoves the chair back with his legs and gets up; ends standing, mode 'idle'. 0 if not seated / busy
//             .scoot(d = -2.2) -> 0.95                hitches the chair d units back (d < 0) or in (d > 0) in two hops ('chair' event per scrape)
//   either:   .startle() -> s (1.5 seated, 1.1 standing)   a start ('gasp'), eyes to ctx.target; seated: the feet snatched up off the floor
//   standing: .mode = 'idle' | 'shout' | 'stomp' | 'panic' | 'tray' | 'walk'
//                'shout'  points at ctx.target, the other hand to his head, backs off in small steps ('shout' events: one per cry)
//                'stomp'  closes to a stride from ctx.target by himself and stamps on it, again and again ('stomp' event when the foot hits,
//                         pos = where: up to about 0.9 units off the target as it was when the leg went up - a near miss by design)
//                'panic'  arms up, looking back - for running away         'tray'  carries .tray (your Object3D, kept level on his palm)
//             .goTo(x, z, speed = 12) -> this         he walks / runs there himself (.dest is null again when he has arrived);
//                                                     or move h.root.position yourself each frame: the legs follow the ground covered
//             .face = 'travel' | 'target' | yaw (number) | null (you turn h.root.rotation.y yourself)
//             .bump(yaw = behind him) -> 1.5          staggers backwards along yaw into the table behind him: 'bump' event when his back meets
//                                                     it; then .shove rises 0..1 (how hard he pushes it over) along .shoveDir (world yaw)
//   .chair = { x, z, yaw }                            where his chair is NOW: copy it to the chair's mesh every frame
//   .busy : boolean                                   a one-off (standUp, scoot, startle, bump) is still on        .seated : boolean
//   .events: 'chair' (scrape), 'foot' (a step lands: pos), 'stomp' (pos), 'shout', 'gasp', 'laugh', 'sip', 'bump' (pos = his root)
//   A foot that is down stays on its spot until the walk lifts it or the body leaves it behind (then it steps).
// =======================================================================================================================================
import * as THREE from 'three';
import { HP, HQ, hPose, hMix, hCopy, H_KEYS } from './human.js';
import { clamp, lerp, smooth, noise1, mulberry32, TAU } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI, XA = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
const _p = V(), _d = V(), _pl = V(), _u = V(), _n = V(), _x = V(), _y = V(), _z = V(), _t = V(), _t2 = V(), _t3 = V(), _t4 = V();
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const frac = (x) => x - Math.floor(x);
const ease = (t) => smooth(clamp(t));
/** 0 -> 1 -> 0 over [0, 1] */
const hump = (t) => Math.sin(PI * clamp(t));
/** a value along keys [[x, v], ...] (x rising), eased between them, held beyond the ends */
const kf = (x, K) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], u * u * (3 - 2 * u)); } return K[K.length - 1][1]; };

// ------------------------------------------------------------------------------------------------ IK (world space, after apply())
const wpos = (o, out) => { o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); };
/** give a bone a world orientation */
function setWorldQuat(bone, qw, w = 1) {
  bone.parent.getWorldQuaternion(_pq).invert().multiply(qw);
  if (w >= 1) bone.quaternion.copy(_pq); else bone.quaternion.slerp(_pq, w);
}
const half = (hb, joint) => { if (hb) hb.quaternion.copy(hb.userData.rest).slerp(joint.quaternion, 0.5); };
/**
 * Two bones (j1 -> j2 -> end, lengths A and B in world units) put so that the end is at T (world); the middle joint goes towards
 * `pole` (a world DIRECTION). arm: an elbow (the forearm folds forward of the upper arm) rather than a knee. w: 0..1 over what the pose gave.
 */
function limbIK(j1, j2, A, B, T, pole, arm, w = 1) {
  if (w <= 0.001) return;
  wpos(j1, _p); _d.copy(T).sub(_p);
  let len = _d.length(); if (len < 1e-4) { _d.set(0, -1, 0); len = 1; }
  _d.multiplyScalar(1 / len); len = clamp(len, Math.abs(A - B) + 0.02 * A, (A + B) * 0.998);
  _pl.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_pl.lengthSq() < 1e-6) _pl.set(0, 0, 1).addScaledVector(_d, -_d.z); _pl.normalize();
  const ang = Math.acos(clamp((A * A + len * len - B * B) / (2 * A * len), -1, 1));
  _u.copy(_d).multiplyScalar(Math.cos(ang)).addScaledVector(_pl, Math.sin(ang));
  _n.crossVectors(_d, _pl).normalize();
  _y.copy(_u).negate(); _x.copy(_n); if (!arm) _x.negate(); _z.crossVectors(_x, _y);
  _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  const k = PI - Math.acos(clamp((A * A + B * B - len * len) / (2 * A * B), -1, 1));
  setWorldQuat(j1, _q, w);
  _q2.setFromAxisAngle(XA, arm ? -k : k); if (w >= 1) j2.quaternion.copy(_q2); else j2.quaternion.slerp(_q2, w);
}
/** an arm: the WRIST at T (world); pole: where the elbow points (world direction). */
function armIK(h, side, T, pole, w = 1) {
  const i = side > 0 ? 0 : 1, a = h.j.arms[i], s = h.opt.scale, S = i ? 'R' : 'L';
  limbIK(a.sh, a.el, h.UP * s, h.FORE * s, T, pole, true, w); half(h.B['shH' + S], a.sh); half(h.B['elH' + S], a.el);
}
/** the hand's own orientation: fingers along `fingers`, the palm facing `palm` (world directions) */
function handAim(h, side, fingers, palm, w = 1) {
  const a = h.j.arms[side > 0 ? 0 : 1];
  _y.copy(fingers).normalize().negate(); _z.copy(palm).addScaledVector(_y, -palm.dot(_y)).normalize(); _x.crossVectors(_y, _z);
  setWorldQuat(a.hand, _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)), w);
}
const handRest = (h, side) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.hand.quaternion.copy(a.hand.userData.easy || a.hand.userData.rest); };      // (easy: as an idle hand hangs, the palm to the thigh)
/** a leg: the ANKLE at T (world), the knee towards `pole`; then the foot: flat (or toe-down by `toe` radians), pointing along yaw */
function legIK(h, side, T, pole, yaw, toe = 0, w = 1) {
  const i = side > 0 ? 0 : 1, l = h.j.legs[i], s = h.opt.scale, S = i ? 'R' : 'L', L = h._leg || (h._leg = [Math.abs(h.B.kneeL.position.y), Math.abs(h.B.ankleL.position.y)]);
  limbIK(l.hip, l.knee, L[0] * s, L[1] * s, T, pole, false, w); half(h.B['hipH' + S], l.hip); half(h.B['kneeH' + S], l.knee);
  if (yaw !== null && yaw !== undefined) setWorldQuat(l.ankle, _q.setFromEuler(_e.set(toe, yaw, 0, 'YXZ')), w);
}
/** the head: turned to a world orientation (yaw about the world's up, pitch + = down, roll), whatever the trunk under it does */
function headAim(h, yaw, pitch, roll = 0, w = 1) { setWorldQuat(h.B.head, _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), w); }

// ================================================================================================ THE BABY
// She crawls like a one-year-old who is good at it: diagonal pairs (a hand and the opposite knee together), the hips swinging
// from side to side over the knee that carries her, the back bending sideways with every step, the head held up and steady
// on a short neck, looking at what she wants. Every hand and knee is put down on a spot of the floor and stays there until
// it is lifted. The cycle is advanced by the ground she covers, so any speed (and any turn) keeps its hands and knees planted.
//
//   const baby = new BabyActor(cast.baby(), { seed });         // add baby.h.root to the scene yourself
//   baby.place(x, z, yaw);
//   every frame: baby.update(dt, ratWorldPos);                 // -> baby.events: [{ type, pos? }] of this frame, for sound
//   baby.mode = 'chase' | 'crawl' | 'idle'
//       'chase'  she does it all herself: crawls after the target, lurches, slaps at it when it is in reach (one hand, sometimes
//                both), stops to look, sits back and giggles after a miss
//       'crawl'  only crawls after the target (the scene calls the actions)        'idle'  stays where she is, looking at it
//   baby.speed = 9                                              // how fast she crawls, units / s (about 4 slow ... 16 frantic)
//   actions (each returns its length in seconds; they queue behind the one that is on):
//       baby.grab(both = false, hand = 0)   reach and slap a hand down on the target (hand: +1 left, -1 right, 0 = the nearer)
//       baby.lurch()                        a sudden short scramble forward
//       baby.giggle(len = 1.8)              sits back on her heels, hands up, laughing
//       baby.look(len = 1.2)                stops, one hand left in the air, the head on one side
//       baby.plop(len = 0.7)                her arms give way: flat on her tummy with a little bounce, lies there len seconds, pushes up again
//   events: 'hand' / 'knee' (a hand or knee put down: pos), 'slap' (the grabbing hand hits the floor: pos), 'giggle', 'ha'
//           (each peal of the laugh), 'coo' (the curious look), 'effort' (the lurch; pushing up after a plop), 'plop' (her tummy hits the floor: pos)
//   baby.reachOf()  how far in front of her root a slap can land (world units) ; baby.busy  an action is on
export const POUNCE_T = 0.44;
/** the pounce's clap (v43): how long the hands take to come together after they are out over the line, how wide apart they are
 *  then (either side of her middle), and how high over the floor they close (his head running: 1.12; flat on his belly: 0.76) */
export const CLAP_T = 0.16, CLAP_W = 2.9, CLAP_Y = 1.3;
export class BabyActor {
  constructor(h, o = {}) {
    this.h = h; const R = this.rng = mulberry32((o.seed ?? 1) * 7919 + 13), s = this.s = h.opt.scale;
    this.mode = o.mode || 'chase'; this.speed = o.speed ?? 9; this.events = []; this.t = R() * 50; this.busy = false;
    this.thigh = Math.abs(h.B.kneeL.position.y) * s; this.kneeY = 0.6 * s; this.wristY = 0.36 * s; this.arm = (h.UP + h.FORE) * s;
    // her own way of doing it (drawn once per actor) ...
    this.lead = R() < 0.5 ? 0 : 0.5;                 // which hand starts
    this.wob = R.range(0.8, 1.25);                   // how much she wiggles
    this.strideK = R.range(0.9, 1.12);               // long steps or quick ones
    this.tiltHabit = R.range(-0.12, 0.12);           // the side her head likes
    this.kLag = R.range(0.03, 0.09);                 // the knee comes a little after its hand
    this.ph = 0; this.v = 0; this.vTarget = 0; this.yawV = 0; this.boost = 0; this.act = null; this.queue = []; this.cool = R.range(1, 2.5); this.missed = 0;
    this.vMax = 1e9;                                 // the fastest she ever goes, lurches and all
    this.shy = null;                                 // the one she runs after (his place, read live): her hands come down beside him, never on him
    this.hipZ = 0; this.hipY = null; this.hipYv = 0; this.eyeOn = V(0, 1, 6); this.headQ = null; this.face = { mouth: 0.1, eye: 1.1, brow: -0.2 };
    // hands and knees: off = when in the cycle it is in the air; home = where it wants to be (root space, units of her scale)
    const mk = (kind, side, off, home) => ({ kind, side, off, home, lock: V(), from: V(), cur: V(), to: V(), up: false, u: 1, lift: 0, jx: 0, jz: 0, w: 1 });
    this.limbs = [mk('hand', 1, 0, [1.1, 0, 3.55]), mk('knee', -1, this.kLag, [-0.85, 0, -0.1]), mk('hand', -1, 0.5, [-1.1, 0, 3.55]), mk('knee', 1, 0.5 + this.kLag, [0.85, 0, -0.1])];
    for (const l of this.limbs) l.off = frac(l.off + this.lead);
    this.place(h.root.position.x, h.root.position.z, h.root.rotation.y);
  }
  /** put her down somewhere (no crawl in between) */
  place(x, z, yaw = 0) {
    const r = this.h.root; r.position.set(x, 0, z); r.rotation.y = yaw; this.hipY = null; this.hipZ = 0;
    for (const l of this.limbs) { this._home(l, l.lock); l.cur.copy(l.lock); l.up = false; l.u = 1; l.lift = 0; }
    return this;
  }
  reachOf() { return (3.15 + 2.5) * this.s; }
  _ev(type, pos) { this.events.push(pos ? { type, pos: pos.clone() } : { type }); }
  _home(l, out, lead = 0, jx = 0, jz = 0) {
    const r = this.h.root, s = this.s, c = Math.cos(r.rotation.y), sn = Math.sin(r.rotation.y), x = (l.home[0] + jx) * s, z = (l.home[2] + jz) * s + lead;
    return out.set(r.position.x + x * c + z * sn, l.kind === 'hand' ? 0 : this.kneeY, r.position.z - x * sn + z * c);
  }
  /** a hand that would come down on the one she is after goes to its own side of him - or, where her arm does not reach so far, short of him */
  _aside(l, out) {
    const q = this.shy, r = this.h.root, s = this.s, c = Math.cos(r.rotation.y), sn = Math.sin(r.rotation.y), dx = q.x - r.position.x, dz = q.z - r.position.z, rx = dx * c - dz * sn, rz = dx * sn + dz * c;
    if (rz < 0.3 * s || rz > 7.4 * s) return;
    const px = out.x - r.position.x, pz = out.z - r.position.z, hx = px * c - pz * sn, room = 1.65 * s, beside = l.side * rx + room, x = l.side * hx;
    if (x >= beside || x <= beside - 2 * room) return;
    const d = l.side * (beside <= 2.85 * s ? beside : beside - 2 * room) - hx; out.x += d * c; out.z -= d * sn;
  }
  _queue(a) { if (this.queue.length < 2) this.queue.push(a); return a.len; }
  grab(both = false, hand = 0) { return this._queue({ type: 'grab', both, hand, len: both ? 1.0 : 0.85, t: 0 }); }
  lurch() { return this._queue({ type: 'lurch', len: 0.55, t: 0 }); }
  giggle(len = 1.8) { return this._queue({ type: 'giggle', len: len + 0.9, hold: len, t: 0 }); }
  look(len = 1.2) { return this._queue({ type: 'look', len: len + 0.5, hold: len, t: 0 }); }
  plop(len = 0.7) { return this._queue({ type: 'plop', len: len + 0.75, hold: len + 0.2, t: 0 }); }
  /** THE POUNCE: up on her knees, both arms flung up and wide ... and she throws herself flat on her tummy, the arms slapped down
   *  on the floor as wide as they go - right across the way. line: the point on the floor her chest is to land on (she slides
   *  the last of the way there on her tummy); lie: how long she lies there. The arms are down POUNCE_T seconds after it starts. */
  pounce(line = null, lie = 1.0, rat = null, v = 0, pre = 0) { return this._queue({ type: 'pounce', pre, len: pre + POUNCE_T + lie + 0.6, hold: pre + POUNCE_T + lie, t: 0, line: line ? line.clone() : null, rat, v }); }

  update(dt, target = null) {
    dt = Math.min(dt, 0.05); this.events.length = 0; this.t += dt;
    const h = this.h, r = h.root, s = this.s, R = this.rng, t = this.t, p = h.pose;
    if (target) this.eyeOn.copy(target);
    const tg = this.eyeOn, yaw0 = r.rotation.y;
    let dx = tg.x - r.position.x, dz = tg.z - r.position.z; const dist = Math.hypot(dx, dz), want = Math.atan2(dx, dz), off = wrap(want - yaw0);
    const fwdD = dist * Math.cos(off);                  // how far ahead of her the thing is
    // ---- what she is doing
    if (!this.act && this.queue.length) { this.act = this.queue.shift(); this.act.t = 0; this._begin(this.act, off); }
    if (!this.act && this.mode === 'chase') {
      this.cool -= dt;
      const inReach = fwdD > 2.2 * s && fwdD < this.reachOf() && Math.abs(off) < 0.5;
      if (inReach && this.cool < 0.6) { this.grab(R() < 0.3, 0); this.cool = R.range(0.5, 1.1); }
      else if (this.cool < 0) {
        const far = dist > this.reachOf() * 1.6, q = R();
        if (this.missed >= 2 && q < 0.9) { this.giggle(R.range(1.3, 2.1)); this.missed = 0; }
        else if (far && q < 0.45) this.lurch();
        else if (far && q < 0.6) { this.lurch(); this.plop(R.range(0.4, 0.9)); }          // too fast for her own arms: down on her tummy, and up again
        else if (q < 0.8) this.look(R.range(0.7, 1.4));
        this.cool = R.range(1.6, 3.4);
      }
    }
    const a = this.act; let moving = this.mode !== 'idle', spd = this.speed * (1 + 0.14 * noise1(t * 0.9 + 3)), turnK = 1;
    let hipZ = 0, lean = 1.42, bend = -0.15, headDown = 0, sit = 0, grabW = [0, 0], lookTilt = 0, plopK = 0, mouth = 0.26 + 0.14 * noise1(t * 0.7), eye = 1.32, brow = -0.12, freeHand = null;
    if (a) {
      a.t += dt; const u = a.t / a.len;
      if (a.type === 'grab') {
        // back a little as the hand comes up ... the whole of her thrown forward after it ... down on it, and held there
        moving = false; const tu = a.t, wind = ease(tu / 0.16), go = ease((tu - 0.16) / 0.11), rec = ease((tu - (a.len - 0.3)) / 0.3);
        // (she throws herself only as far as the thing is away: what lies right under her chin she takes with her arm alone, her head stays up over it)
        const g0 = a.hands[0]; if (g0.spot && tu < 0.18) a.far = clamp(((g0.spot.x - r.position.x) * Math.sin(yaw0) + (g0.spot.z - r.position.z) * Math.cos(yaw0) - 3.4 * s) / (2.6 * s), 0.12, 1);
        const thr = go * (a.far ?? 1);
        hipZ = (-0.35 * wind + 1.5 * thr) * (1 - rec) * s; lean += (-0.1 * wind + 0.28 * thr) * (1 - rec); bend += 0.2 * thr * (1 - rec);
        mouth = lerp(mouth, 0.75, wind * (1 - rec)); eye = lerp(eye, 1.45, wind * (1 - rec)); brow = -0.6;
        for (const g of a.hands) {
          const tt = tu - g.delay, l = g.limb;
          if (tt <= 0) continue;
          const up = ease(tt / 0.16), dn = ease((tt - 0.16) / 0.1);
          if (!g.set) { g.set = true; g.from = l.cur.clone(); l.up = false; l.u = 1; }
          if (dn < 1) {
            // (the target is followed until the hand starts down: she aims where it is, and slaps where it was)
            if (tt < 0.16) this._slapSpot(g, tg);
            _t.copy(g.from).lerp(g.spot, 0.25 * up + 0.75 * dn); _t.y = (2.3 * up * (1 - dn) + 0.05) * s + g.spot.y * dn; l.cur.copy(_t); l.lift = 1 - dn; l.lock.copy(g.spot);
            g.open = 1;
          } else if (!g.hit) { g.hit = true; l.cur.copy(g.spot); l.lock.copy(g.spot); l.lift = 0; this._ev('slap', g.spot); this.missed++; }
          g.grip = g.hit ? ease((tt - 0.26) / 0.12) * 0.7 : 0;
        }
      } else if (a.type === 'lurch') {
        this.boost = 1.7 * hump(u) ; lean += 0.16 * hump(u); mouth = lerp(mouth, 0.6, hump(u)); eye = 1.4; if (!a.said) { a.said = true; this._ev('effort'); }
      } else if (a.type === 'giggle') {
        // back onto her heels, the hands coming up off the floor, and the laugh; then forward onto her hands again
        moving = false; const inn = ease(a.t / 0.5), out = ease((a.t - a.hold - 0.45) / 0.45); sit = inn * (1 - out);
        if (!a.said && a.t > 0.3) { a.said = true; this._ev('giggle'); }
        const hh = Math.sin((a.t - 0.4) * a.rate * TAU), peal = a.t > 0.45 && a.t < a.hold + 0.5 ? Math.max(0, hh) : 0; if (peal > 0.6 && !a.pk) { a.pk = true; this._ev('ha'); } else if (peal < 0.2) a.pk = false;
        a.peal = peal; mouth = lerp(mouth, 0.55 + 0.4 * peal, sit); eye = lerp(eye, 0.62 - 0.2 * peal, sit); brow = lerp(brow, -0.7, sit);
      } else if (a.type === 'plop') {
        // her arms give way: the chest drops to the floor (the elbows fold out, the hands stay where they are), a little bounce,
        // a moment lying there with her head up, and she pushes herself up again
        moving = false; const dn = clamp(a.t / 0.2), fall = dn * dn, upk = ease((a.t - a.hold) / 0.5), bounce = a.t > 0.2 ? 0.16 * Math.exp(-(a.t - 0.2) * 9) * Math.cos((a.t - 0.2) * 26) : 0;
        const k = fall * (1 - upk) - bounce * (1 - upk); plopK = k; lean += 0.36 * k; bend -= 0.22 * k; hipZ = 0.9 * k * s; headDown = -0.1 * k;
        mouth = lerp(mouth, a.t < 0.5 ? 0.8 : 0.3, fall * (1 - upk)); eye = lerp(eye, a.t < 0.6 ? 1.5 : 1.2, fall * (1 - upk)); brow = lerp(brow, -0.9, fall * (1 - upk));
        if (!a.said && a.t >= 0.2) { a.said = true; this._ev('plop', _t.set(r.position.x + Math.sin(yaw0) * 2.4 * s, 0, r.position.z + Math.cos(yaw0) * 2.4 * s)); }
        if (!a.said2 && a.t >= a.hold) { a.said2 = true; this._ev('effort'); }
      } else if (a.type === 'pounce') {
        // (v43, the owner: he gets under it) up and back, the arms high and wide - everyone sees it coming - and thrown forward on
        // her tummy just short of him, both arms flung out ahead at the height of his head ... and the hands come together on him:
        // a CLAP. Flat on his belly he is under it, it closes over his back; running tall it closes on him; jumping, he jumps into it.
        // (v77: `pre` - a lunge before it: she comes on after him with both arms stretched out AHEAD of her, high, over him - seen coming
        //  over his head, clear air under her hands - for `pre` seconds; then down as before)
        const PRE = a.pre || 0, T = a.t - PRE, pk = PRE > 0 ? ease(a.t / 0.2) : 0;
        if (T >= 0) moving = false;      // (through the lunge she is still coming on after him, on her knees: the crawl carries her)
        const R1 = POUNCE_T - 0.15, rear = PRE > 0 ? ease(a.t / 0.2) : ease(a.t / (R1 - 0.04)), fall = clamp((T - R1) / 0.15), f2 = fall * fall, upk = ease((a.t - a.hold) / 0.5), bounce = T > POUNCE_T ? 0.14 * Math.exp(-(T - POUNCE_T) * 9) * Math.cos((T - POUNCE_T) * 26) : 0;
        const clapK = ease((T - POUNCE_T) / CLAP_T), k = (f2 - bounce) * (1 - upk), up = rear * (1 - f2);
        plopK = k; lean += (pk > 0 ? 0.12 : -0.36) * up + 0.36 * k; bend += -0.06 * up - 0.22 * k; hipZ = (-0.5 * up + 1.5 * k) * s;      // (she is under a table: up on her hands' height, no higher)
        mouth = lerp(mouth, T < POUNCE_T + 0.4 ? 0.9 : 0.4, Math.max(up, k)); eye = lerp(eye, 1.5, Math.max(up, k)); brow = lerp(brow, -0.9, Math.max(up, k));
        const fx0 = Math.sin(yaw0), fz0 = Math.cos(yaw0), cx0 = Math.cos(yaw0);
        // (the dive: her chest comes down a little short of the line, and she slides on a bit on her tummy as the hands close)
        // (where he will be as her hands come down: he runs on at v)
                if (a.d === undefined && T >= 0) { a.lineF = a.rat ? (a.rat.x - r.position.x) * fx0 + (a.rat.z - r.position.z) * fz0 + a.v * Math.max(0, POUNCE_T - T) : a.line ? (a.line.x - r.position.x) * fx0 + (a.line.z - r.position.z) * fz0 : 4.3 * s + 1.6; a.d = clamp(a.lineF - 4.3 * s - 1.4, 0, 5 * s); a.done = 0; }
        if (a.d !== undefined) { const e = a.d * f2 + 1.2 * clapK; r.position.x += fx0 * (e - a.done); r.position.z += fz0 * (e - a.done); a.done = e; }
        // where the hands close: on him - over his shoulders, wherever he is across the way (as far as her arms go) - till they meet
        if (a.c === undefined || clapK < 1) {
          a.c = a.rat ? clamp((a.rat.x - r.position.x) * cx0 - (a.rat.z - r.position.z) * fx0, -1.6, 1.6) : 0;
          a.fw = a.rat ? (a.rat.x - r.position.x) * fx0 + (a.rat.z - r.position.z) * fz0 + 0.5 + (a.done || 0) : a.lineF;      // (from where she started: she slides on under it)
        }
        const lineRel = a.fw - (a.done || 0);
        this.clapK = upk < 0.3 ? clapK : 0;
        for (const l of this.limbs) {
          if (l.kind === 'knee') { if (fall > 0 && upk <= 0) { this._home(l, l.lock); l.cur.copy(l.lock); l.up = false; } continue; }
          if (!l.pf) l.pf = V(); if (a.t <= dt * 1.5) l.pf.copy(l.cur);
          const sd = l.side, along = lerp(lerp(1.6 * s, Math.max(1.6 * s, lineRel), pk), lineRel, f2), wide = lerp(sd * lerp(2.3, 1.0, pk) * s, sd * CLAP_W, f2), lat = lerp(wide, a.c + sd * 0.2, clapK);
          const hy = lerp(lerp(3.1, 3.5, pk) * s, CLAP_Y, f2) - 0.07 * Math.sin(PI * clapK);
          _t.set(r.position.x + fx0 * along + cx0 * lat, hy, r.position.z + fz0 * along - fx0 * lat);
          // (no further than her arm goes from her shoulder: what she can reach is what she claps)
          const arm = this.h.j.arms[sd > 0 ? 0 : 1]; if (arm && (fall > 0 || pk > 0)) { arm.sh.updateWorldMatrix(true, false); _t2.setFromMatrixPosition(arm.sh.matrixWorld); const dd = _t.distanceTo(_t2), mx = this.arm * 0.97; if (dd > mx) _t.sub(_t2).multiplyScalar(mx / dd).add(_t2); }
          l.cur.lerpVectors(l.pf, _t, rear); l.lock.copy(l.cur); l.up = false; l.u = 1; l.lift = clamp(up * 1.2);
          if (upk > 0) { this._home(l, _t2); l.cur.lerp(_t2, upk); l.lock.copy(l.cur); l.cur.y += 0.9 * s * Math.sin(PI * upk); }
        }
        if (clapK >= 1 && !a.clapped) { a.clapped = true; const [h1, h2] = this.limbs.filter((q) => q.kind === 'hand'); this._ev('clap', _t.copy(h1.cur).add(h2.cur).multiplyScalar(0.5)); }
        this.down = fall >= 0.8 && upk < 0.3 ? 1 : 0;
        if (!a.said && a.t > 0.05) { a.said = true; this._ev('effort'); }
        if (!a.said1 && fall >= 1) { a.said1 = true; this._ev('plop', _t.set(r.position.x + fx0 * 2.4 * s, 0, r.position.z + fz0 * 2.4 * s)); }
        if (!a.said2 && a.t >= a.hold) { a.said2 = true; this._ev('effort'); }
      } else if (a.type === 'look') {
        moving = false; const k = ease(a.t / 0.3) * (1 - ease((a.t - a.hold - 0.2) / 0.3)); lookTilt = a.tilt * k; freeHand = { limb: a.limb, k };
        mouth = lerp(mouth, 0.34, k); eye = lerp(eye, 1.4, k); brow = lerp(brow, -0.8, k); headDown = -0.08 * k;
        if (!a.said && a.t > 0.25) { a.said = true; this._ev('coo'); }
      }
      if (a.t >= a.len) { this.act = null; this.boost = 0; this.down = 0; this.clapK = 0; }
    }
    this.busy = !!this.act || this.queue.length > 0;
    // ---- over the floor: she turns towards it as she goes (a baby does not turn on the spot: she crawls round)
    const near = this.mode === 'chase' || this.mode === 'crawl' ? smooth((fwdD - 2.6 * s) / (2.5 * s)) : 0;
    this.vTarget = Math.min(this.vMax, moving ? spd * Math.max(near, Math.abs(off) > 0.6 ? 0.45 : 0) + spd * this.boost : spd * this.boost);
    this.v += (this.vTarget - this.v) * (1 - Math.exp(-(this.vTarget > this.v ? 7 : 11) * dt));
    const turn = clamp(off * 3.2, -2.4, 2.4) * clamp(this.v / 3, 0, 1) * (moving || this.boost > 0 ? 1 : 0);
    this.yawV += (turn - this.yawV) * (1 - Math.exp(-8 * dt)); r.rotation.y += this.yawV * dt;
    const yaw = r.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), step = this.v * dt;
    r.position.x += fx * step; r.position.z += fz * step;
    // ---- the cycle: by the ground covered (a limb caught in the air when she stops still comes down)
    const stride = (2.3 + 0.17 * this.v / s) * this.strideK * s, swing = 0.4;      // (a faster crawl is longer reaches as much as quicker ones: at 12 units / s about 2.7 cycles a second)
    let adv = step / stride; const hanging = this.limbs.some((l) => l.up) && !a;
    if (hanging && this.v < 1.5) adv = Math.max(adv, dt * 2.2);
    const lunge = !!(a && a.type === 'pounce' && a.pre && a.t < a.pre);
    if (sit > 0 || (a && (a.type === 'grab' || a.type === 'plop' || (a.type === 'pounce' && !lunge)))) adv = 0;
    this.ph += adv;
    const lead = stride * (1 - swing) * 0.5 * clamp(this.v / 2.5, 0, 1);
    for (const l of this.limbs) {
      if (a && a.type === 'grab' && a.hands.some((g) => g.limb === l && g.set)) continue;        // (the grabbing hand is the action's)
      if (a && a.type === 'pounce' && !(lunge && l.kind === 'knee')) continue;
      const u = frac(this.ph - l.off);
      if (!l.up && u < swing && adv > 0) { l.up = true; l.from.copy(l.cur); l.jx = R.range(-0.14, 0.14) * this.wob; l.jz = R.range(-0.12, 0.12); }
      if (l.up) {
        const e = clamp(u / swing); this._home(l, l.to, lead, l.jx, l.jz); if (this.shy && l.kind === 'hand') this._aside(l, l.to);
        if (u >= swing || e >= 1) { l.up = false; l.lock.copy(l.to); l.cur.copy(l.to); l.lift = 0; this._ev(l.kind, l.lock); }
        else { const ee = e * e * (3 - 2 * e); l.cur.lerpVectors(l.from, l.to, ee); l.lift = Math.sin(PI * e); l.cur.y += (l.kind === 'hand' ? 0.75 : 0.22) * s * l.lift; }
      } else { l.cur.copy(l.lock); l.lift = 0;
        // (left too far behind - she was moved, or turned hard: it is picked up and put down under her)
        if (!a && Math.hypot(l.cur.x - this._home(l, _t).x, l.cur.z - _t.z) > 3.4 * s) { l.up = true; l.from.copy(l.cur); l.off = frac(this.ph - 0.001); } }
    }
    // ---- the body over them
    const ph = this.ph * TAU, w = this.wob * clamp(this.v / 4, 0.25, 1), sw = Math.sin(ph + this.lead * TAU + 1.2), cw = Math.cos(ph + this.lead * TAU + 1.2);
    HP.stand(p, 0, 0); for (const k of ['turn', 'tilt', 'twist', 'side', 'headP', 'headY', 'headR', 'lookX', 'lookY']) p[k] = 0;
    this.hipZ += (hipZ - this.hipZ) * (1 - Math.exp(-22 * dt));
    const sitZ = -1.78 * s * sit;
    p.lean = lerp(lean + 0.03 * Math.sin(2 * ph) * w, 0.2, sit); p.bend = lerp(bend + 0.05 * Math.sin(2 * ph + 1) * w, 0.22, sit);
    p.side = 0.2 * sw * w * (1 - sit); p.turn = 0.13 * sw * w * (1 - sit); p.twist = -0.2 * sw * w * (1 - sit); p.tilt = 0.07 * cw * w * (1 - sit);
    const hb = h.B.hips; hb.position.x = (0.16 * cw * w * (1 - sit)); hb.position.z = (this.hipZ + sitZ) / s;
    // (the hips ride at the height the thighs give them over the knees that are down)
    p.y = 0; hb.position.y = h.HIP; hb.rotation.set(p.lean, p.turn, p.tilt, 'YXZ'); r.updateWorldMatrix(true, false); hb.updateWorldMatrix(false, false);
    let need = 0, wsum = 0;
    for (const l of this.limbs) if (l.kind === 'knee') {
      const hj = h.j.legs[l.side > 0 ? 0 : 1].hip; _t.copy(l.hp0 || hj.position).applyMatrix4(hb.matrixWorld);
      const d = Math.min(Math.hypot(_t.x - l.cur.x, _t.z - l.cur.z), this.thigh * 0.97), wgt = 1 - 0.85 * l.lift;
      need += (l.cur.y + Math.sqrt(this.thigh * this.thigh - d * d) - _t.y) * wgt; wsum += wgt;
    }
    need = need / wsum + h.HIP * s;            // the hips bone's height
    if (this.hipY === null) this.hipY = need;
    this.hipYv += ((need - this.hipY) * 260 - this.hipYv * 26) * dt; this.hipY += this.hipYv * dt;
    p.y = this.hipY / s - h.HIP;
    // arms (when they are her own: sitting back, clapping)
    const cl = a && a.type === 'giggle' ? a : null, pe = cl ? cl.peal || 0 : 0, fl = cl ? Math.sin(t * 9.5 + 1) : 0;
    p.aLp = 0.55 + 0.35 * pe + 0.2 * fl; p.aRp = 0.5 + 0.4 * pe - 0.18 * fl; p.aLe = 1.75 - 0.35 * pe + 0.2 * fl; p.aRe = 1.8 - 0.4 * pe - 0.2 * fl; p.aLa = 0.3 + 0.3 * Math.abs(fl); p.aRa = 0.32 + 0.3 * Math.abs(fl); p.aLt = 0.35; p.aRt = -0.35;
    p.gripL = 0.25; p.gripR = 0.25;
    if (a && a.type === 'grab') for (const g of a.hands) p[g.limb.side > 0 ? 'gripL' : 'gripR'] = g.open ? g.grip || 0 : 0.25;
    if (sit > 0) p.y += 0.08 * pe * sit;
    // face
    const F = this.face, fk = 1 - Math.exp(-14 * dt); F.mouth += (mouth - F.mouth) * fk; F.eye += (eye - F.eye) * fk; F.brow += (brow - F.brow) * fk;
    p.mouth = F.mouth; p.eye = F.eye; p.brow = F.brow;
    p.headP = lerp(-0.9, 0, sit);                      // (the neck's share; the head itself is aimed below)
    h.apply(dt);
    // ---- legs: the thigh from the hip to its knee on the floor, the shin lying back along the floor, the foot trailing
    r.updateWorldMatrix(true, false);
    _t3.set(Math.cos(yaw), 0, -Math.sin(yaw));          // her right-hand side... (x axis of the root)
    for (const l of this.limbs) if (l.kind === 'knee') {
      const lg = h.j.legs[l.side > 0 ? 0 : 1], S = l.side > 0 ? 'L' : 'R';
      if (!l.hp0) l.hp0 = lg.hip.position.clone(); lg.hip.position.copy(l.hp0);
      wpos(lg.hip, _p); _y.copy(_p).sub(l.cur); const dk = _y.length(); _y.normalize();
      // (the two knees share one pelvis, so a thigh is rarely exactly its own length from its knee: the hip socket gives the difference, inside the skirt, and the knee stays put on the floor)
      _p.addScaledVector(_y, -clamp(dk - this.thigh, -0.3 * this.thigh, 0.3 * this.thigh)); lg.hip.position.copy(lg.hip.parent.worldToLocal(_t.copy(_p)));
      _x.copy(_t3).addScaledVector(_y, -_t3.dot(_y)).normalize(); _z.crossVectors(_x, _y);
      setWorldQuat(lg.hip, _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z))); half(h.B['hipH' + S], lg.hip);
      _t.set(-fx, -0.05 - 0.3 * l.lift, -fz).normalize();                                          // where the shin points: back along the floor
      const k = Math.atan2(-_t.dot(_z), -_t.dot(_y)); lg.knee.rotation.set(clamp(k, 0.2, 2.75), 0, 0); half(h.B['kneeH' + S], lg.knee);
      lg.ankle.rotation.set(1.15 - 0.3 * l.lift, 0, 0);
    }
    // ---- arms: the wrist over where the palm is on the floor, the elbow back and out a little, the palm flat (fingers forward, a little out)
    for (const l of this.limbs) if (l.kind === 'hand') {
      const sd = l.side, i = sd > 0 ? 0 : 1; let wIK = 1 - sit, up = l.lift;
      let tx = l.cur.x, ty = l.cur.y, tz = l.cur.z;
      if (freeHand && freeHand.limb === l) { ty += 1.15 * s * freeHand.k; tx += fx * 0.5 * s * freeHand.k; tz += fz * 0.5 * s * freeHand.k; up = Math.max(up, freeHand.k); }
      // (sitting back: the hands leave the floor - the arm goes from its place on the floor to her own waving)
      if (wIK > 0.001) {
        const out = 0.42 + 0.25 * up; _t2.set(fx * Math.cos(sd * out) + fz * Math.sin(sd * out), 0, fz * Math.cos(sd * out) - fx * Math.sin(sd * out));       // the fingers' way
        _t.set(tx - _t2.x * 0.3 * s, ty + this.wristY + 0.25 * s * up, tz - _t2.z * 0.3 * s);
        wpos(h.j.arms[i].sh, _p); const low = clamp((2.6 - _p.y / s) / 1.2);                      // (down on her chest the elbows stand up and out, as in a push-up: never under the floor)
        _t4.set(-fx * (1 - 0.6 * low) + _t3.x * sd * -(0.55 + 1.6 * plopK + 0.5 * low), 0.25 + 1.3 * low, -fz * (1 - 0.6 * low) + _t3.z * sd * -(0.55 + 1.6 * plopK + 0.5 * low));     // (her left is -x of _t3... see below)
        armIK(h, sd, _t, _t4, wIK);
        _t4.set(0, -1, 0).addScaledVector(_t2, -0.5 * up).normalize(); _t2.y = -0.55 * up; handAim(h, sd, _t2, _t4, wIK);
      } else handRest(h, sd);
    }
    // ---- the head: up on its neck, on the thing she is after (never jerked about by the body under it)
    wpos(h.B.head, _p); _d.copy(tg).sub(_p); const hd = Math.hypot(_d.x, _d.z) + 0.01;
    // (a thing right under her chin - or behind it, when she has thrown herself past it - has no direction to speak of: the head stops turning after it and just looks down, or it would swing wildly from side to side)
    let hy = clamp(wrap(Math.atan2(_d.x, _d.z) - yaw), -0.95, 0.95) * smooth(clamp((_d.x * fx + _d.z * fz - 0.3 * s) / (2.0 * s))), hp = clamp(Math.atan2(-(_d.y + 0.3 * s), hd), -0.5, 0.75) * 0.8 + 0.05 + headDown;
    hp = lerp(hp, -0.28 - 0.12 * pe, sit); hy *= 1 - 0.5 * sit;
    const nz = this.wob, roll = this.tiltHabit + lookTilt + 0.07 * nz * noise1(t * 0.8 + 9) + 0.05 * sw * w * (1 - sit) + 0.1 * (cl ? Math.sin(t * 6.3) * sit : 0);
    hy += 0.1 * nz * noise1(t * 0.55 + 4) + 0.04 * cw * w; hp += 0.05 * nz * noise1(t * 0.7 + 17) + 0.035 * Math.sin(2 * ph + 0.6) * w * (1 - sit);
    _q2.setFromEuler(_e.set(hp, yaw + hy, roll, 'YXZ'));
    if (!this.headQ) this.headQ = _q2.clone(); else this.headQ.slerp(_q2, 1 - Math.exp(-13 * dt));
    setWorldQuat(h.B.head, this.headQ);
    p.lookX = 0; p.lookY = 0.1;
    return this;
  }
  /** where a slap at the target comes down: at it if it is in reach, else as far towards it as the arm goes */
  _slapSpot(g, tg) {
    const r = this.h.root, s = this.s, yaw = r.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), l = g.limb;
    // the shoulder's place on the floor once she has thrown herself forward
    const sx = r.position.x + fx * 4.3 * s + fz * l.side * 1.0 * s, sz = r.position.z + fz * 4.3 * s - fx * l.side * 1.0 * s;
    let dx = tg.x - sx + g.ox, dz = tg.z - sz + g.oz; const d = Math.hypot(dx, dz) || 1, m = Math.min(d, 2.4 * s);
    (g.spot || (g.spot = V())).set(sx + dx / d * m, 0, sz + dz / d * m);
  }
  _begin(a, off) {
    const R = this.rng, s = this.s, hands = this.limbs.filter((l) => l.kind === 'hand');
    if (a.type === 'grab') {
      // the nearer hand (or the one asked for); with both, the second a moment after the first and beside it
      const first = a.hand ? a.hand : Math.abs(off) > 0.08 ? (off > 0 ? 1 : -1) : R() < 0.5 ? 1 : -1, L = (sd) => hands.find((l) => l.side === sd);
      a.hands = [{ limb: L(first), delay: 0, ox: 0, oz: 0 }];
      if (a.both) a.hands.push({ limb: L(-first), delay: R.range(0.05, 0.11), ox: R.range(-0.4, 0.4) * s, oz: R.range(-0.4, 0.4) * s });
    } else if (a.type === 'giggle') a.rate = R.range(3.2, 4.4);
    else if (a.type === 'look') { a.tilt = (R() < 0.5 ? -1 : 1) * R.range(0.22, 0.36); a.limb = hands[R() < 0.5 ? 0 : 1]; }
  }
}

// ================================================================================================ THE GROWN-UPS
// One controller for a diner or a waiter, sitting or on his feet.
//
//   const a = new DinerActor(cast.lady(), { seed, seatY: 6.4, tableY: 10.9, tableZ: 3.4 });   // add a.h.root to the scene yourself
//   a.sitAt(x, z, yaw);                 // on a chair there, facing yaw (the table in front); or a.standAt(x, z, yaw)
//   every frame: a.update(dt, ctx)      // ctx = { look: Vector3 (who / what the eyes go to), target: Vector3 (the rat, a spot on the floor) }
//   afterwards:  a.chair = { x, z, yaw }  where his chair is (copy it to the chair's mesh: it is shoved back when he stands, hops when he scoots)
//                a.events  = [{ type, pos? }]: 'chair' (scrape), 'foot' (a step lands), 'stomp' (the stamping foot hits: pos), 'shout',
//                            'gasp', 'laugh', 'sip', 'bump' (his back meets the table)
//                a.shove   = 0..1 how hard he is pushing the table behind him over (after a.bump()), a.shoveDir = world yaw of the push
//                a.busy    a one-off action (stand up, scoot, startle, bump) is still on
//
//   SITTING     a.activity = 'auto' | 'eat' | 'drink' | 'talk' | 'laugh' | 'listen'   ('auto': his own mix, by his habits)
//               a.standUp()             pushes the chair back with his legs and gets up (-> seconds; he ends on his feet, 'idle')
//               a.scoot(d = -2.2)       hitches the chair back (d < 0) or in, in two hops - the chair's legs scrape the floor
//               a.startle()             (seated or standing) a start, the eyes down at ctx.target; seated: the feet snatched up
//   ON HIS FEET a.mode = 'idle' | 'shout' | 'stomp' | 'panic' | 'tray' | 'walk'
//                 'shout'  the alarm: pointing at ctx.target, the other hand at his head, backing off in little steps
//                 'stomp'  stamping at ctx.target: he gets within a stride of it by himself, and stamps ON it (misses by a little)
//                 'panic'  for running away: arms up, looking back    'tray': carrying a.tray (an Object3D kept level on his palm)
//               He walks or runs by the ground you move him over: move a.h.root.position yourself each frame, or give him
//               a.goTo(x, z, speed) and he goes there himself; a.face = 'travel' | 'target' | a yaw | null (you turn him yourself)
//               a.bump(yaw)             staggers backwards along yaw into the table behind him (a.shove then rises: tip the table)
// Feet: seated they are put down on the floor and stay; standing, a foot that is down is locked to its spot until the walk lifts it
// or the body gets too far from it (then it steps). Nothing slides.
export class DinerActor {
  constructor(h, o = {}) {
    this.h = h; const R = this.rng = mulberry32((o.seed ?? 1) * 104729 + 7), s = this.s = h.opt.scale; this.seed = (o.seed ?? 1) * 1.37;
    this.seatY = o.seatY ?? 6.4; this.tableY = o.tableY ?? 10.9; this.tableZ = (o.tableZ ?? 3.4); this.events = []; this.t = R() * 40;
    this.thigh = Math.abs(h.B.kneeL.position.y) * s; this.shin = Math.abs(h.B.ankleL.position.y) * s; this.ank = (h.HIP + h.B.hipL.position.y) * s - this.thigh - this.shin;
    this.hand = o.hand ?? (R() < 0.85 ? -1 : 1);         // the hand he eats and points with (-1: the right)
    this.habit = o.habit || R.pick(['eat', 'eat', 'talk', 'talk', 'drink', 'listen']);
    this.calm = R.range(0.75, 1.3); this.tempo = R.range(0.85, 1.2);
    this.seated = false; this.mode = 'idle'; this.activity = 'auto'; this.face = null; this.dest = null; this.tray = o.tray || null; this.busy = false; this.shove = 0; this.shoveDir = 0;
    this.chair = { x: 0, z: 0, yaw: 0 }; this.chairBack = 0; this.chairSkew = 0;
    this.act = null; this.cur = null; this.next = 0; this.one = null;
    this.ph = 0; this.v = 0; this.prev = V(); this.had = false; this.hipOff = V(); this.hipOffT = V();
    this.feet = [0, 1].map((i) => ({ on: false, p: V(), yaw: 0, c: V(), from: V(), u: 1, step: false, side: i ? -1 : 1, sit: V() }));
    this.arm = [0, 1].map(() => ({ w: 0, wT: 0, p: V(), pT: V(), pole: V(), aim: null, aimW: 0 }));
    this.snap = hPose(); this.fade = 1; this.fadeLen = 0.3; this.lookP = V(); this.lookK = 0; this.pv = { mode: 'idle', seated: false };
    this.stomp = { t: 0, len: 0, leg: -1, spot: V(), from: V(), hit: false, wait: R.range(0.2, 0.5) }; this.talkT = 0; this.syl = 0;
    this.tq = new THREE.Quaternion(); this.tp = V(); this.tv = V();
  }
  _ev(type, pos) { this.events.push(pos ? { type, pos: pos.clone() } : { type }); }
  _n(k, f = 1) { return noise1(this.t * f + this.seed * 7.3 + k * 13.1); }
  _blend(len = 0.3) { hCopy(this.snap, this.h.pose); this.fade = 0; this.fadeLen = len; }
  /** root space (x = his left, z = ahead; in units of the world) -> world */
  _w(x, y, z, out) { const r = this.h.root, c = Math.cos(r.rotation.y), sn = Math.sin(r.rotation.y); return out.set(r.position.x + x * c + z * sn, y, r.position.z - x * sn + z * c); }
  sitAt(x, z, yaw = 0) {
    const r = this.h.root; r.position.set(x, 0, z); r.rotation.y = yaw; this.seated = true; this.chairBack = 0; this.chairSkew = 0; this.had = false; this.hipOff.set(0, 0, 0); this.hipOffT.set(0, 0, 0); this.one = null;
    const R = this.rng, s = this.s; this.sx = [R.range(1.5, 2.3), R.range(1.5, 2.3)]; this.sz = [R.range(3.6, 5.6), R.range(3.6, 5.6)];
    for (const f of this.feet) { this._w(f.side * this.sx[f.side > 0 ? 0 : 1] * s, this.ank, this.sz[f.side > 0 ? 0 : 1] * s, f.sit); f.c.copy(f.sit); f.p.copy(f.sit); f.on = true; f.yaw = yaw + f.side * R.range(0.05, 0.3); }
    this.cur = null; this.next = 0; return this;
  }
  standAt(x, z, yaw = 0) { const r = this.h.root; r.position.set(x, 0, z); r.rotation.y = yaw; this.seated = false; this.had = false; this.hipOff.set(0, 0, 0); this.hipOffT.set(0, 0, 0); for (const f of this.feet) f.on = false; this.one = null; return this; }
  goTo(x, z, speed = 12) { this.dest = { x, z, speed }; return this; }
  /** o (the scene's own numbers, all optional): len (seconds), back (how far his legs shove the chair), skew */
  standUp(o = {}) { if (!this.seated || this.one) return 0; this._blend(0.2); this.one = { type: 'standUp', t: 0, len: o.len ?? 1.45 / this.tempo, back: o.back ?? this.rng.range(2.6, 3.8) * this.s, skew: o.skew ?? this.rng.range(-0.22, 0.22), tuck: [false, false] }; return this.one.len; }
  /** still sitting, he pushes himself and his chair back from the table with his hands on its edge (d: how far; then: { ...standUp's } gets up straight after) */
  pushBack(d = 3, len = 0.5, then = null) {
    if (!this.seated || this.one) return 0; this._blend(0.12); const r = this.h.root, s = this.s;
    this.one = { type: 'pushBack', t: 0, len, d, then, from: r.position.clone(), hands: [1, -1].map((sd) => this._w(sd * 2.5 * s, this.tableY + 0.7 * s, (this.tableZ + 1.2) * s, V())), f0: this.feet.map((f) => f.sit.clone()), scr: false };
    return len;
  }
  scoot(d = -2.2) { if (!this.seated || this.one) return 0; this._blend(0.15); this.one = { type: 'scoot', t: 0, len: 0.95, d: d * this.s, from: this.h.root.position.clone(), hops: 0 }; return this.one.len; }
  startle() { this._blend(0.08); this.one = { type: 'startle', t: 0, len: this.seated ? 1.5 : 1.1, style: this.rng.int(0, 2), amp: this.rng.range(0.8, 1.2), s: this.rng() < 0.5 ? -1 : 1, said: false }; return this.one.len; }
  bump(yaw = null) { if (this.seated) return 0; this._blend(0.12); const r = this.h.root; this.one = { type: 'bump', t: 0, len: 1.5, yaw: yaw ?? r.rotation.y + PI, from: r.position.clone(), d: this.rng.range(3.2, 4.4) * this.s, hit: false, k: this.rng.range(0.8, 1.2) }; this.shoveDir = this.one.yaw; return this.one.len; }

  update(dt, ctx = {}) {
    dt = Math.min(dt, 0.05); this.events.length = 0; this.t += dt;
    const h = this.h, r = h.root, s = this.s, p = h.pose, t = this.t, R = this.rng, o = this.one;
    // (the eyes' point GLIDES to a new one: the scene may switch ctx.look from one face to another in a frame - the head must not)
    { const lk = ctx.look || (ctx.target && !this.seated ? ctx.target : null); if (lk) { if (this.lookK > 0) this.lookP.lerp(lk, 1 - Math.exp(-(this.lookRate || (this.lookRate = R.range(5, 8))) * dt)); else this.lookP.copy(lk); this.lookK = 1; } }
    const tg = ctx.target || this.lookP;
    if (this.pv.mode !== this.mode || this.pv.seated !== this.seated) { if (this.fade >= 1) this._blend(0.3); this.pv.mode = this.mode; this.pv.seated = this.seated; }
    this.arm[0].wT = this.arm[1].wT = 0; this.arm[0].aim = this.arm[1].aim = null; this.hipOffT.set(0, 0, 0); let lookAmt = 0.6, footLock = true, liftFeet = 0, stompLeg = 0;
    if (o) o.t += dt;
    // ================================================================= SITTING
    if (this.seated) {
      this._sit(dt, ctx); lookAmt = this.cur && (this.cur.type === 'eat' || this.cur.type === 'drink') ? 0.25 : 0.55;
      if (o && o.type === 'startle') {
        const k = ease(o.t / 0.1) * (1 - ease((o.t - o.len + 0.5) / 0.5)), j = Math.exp(-o.t * 7);
        HQ.startle(p, k, j, o.s, o.style === 1 ? 1 : 0, o.amp); p.y += 0.35 * j; p.lean -= 0.1 * k; p.mouth = lerp(p.mouth, 0.5, k); liftFeet = k; lookAmt = lerp(lookAmt, 0.9, k);
        this.arm[0].wT *= 1 - k; this.arm[1].wT *= 1 - k; if (ctx.target) { if (this.lookK > 0) this.lookP.lerp(ctx.target, 1 - Math.exp(-22 * dt)); else this.lookP.copy(ctx.target); this.lookK = 1; }
        if (!o.said) { o.said = true; this._ev('gasp'); }
      } else if (o && o.type === 'scoot') {
        // hands down on the seat, a little lift, and the chair hitched along in two hops
        const u = o.t / o.len, hop = (a) => ease((u - a) / 0.22), prog = 0.5 * hop(0.12) + 0.5 * hop(0.52), up = hump((u - 0.12) / 0.3) + hump((u - 0.52) / 0.3), k = ease(u / 0.12) * (1 - ease((u - 0.85) / 0.15));
        const yw = r.rotation.y; r.position.set(o.from.x + Math.sin(yw) * o.d * prog, 0, o.from.z + Math.cos(yw) * o.d * prog); p.y += 0.3 * up; p.lean += 0.12 * k; p.bend += 0.1 * k;
        for (const sd of [1, -1]) { const A = this.arm[sd > 0 ? 0 : 1]; A.wT = k; this._w(sd * 3.3 * s, this.seatY + 0.8, 0.6 * s, A.pT); this._w(sd * 3, 0, -4, A.pole).sub(r.position); }
        const hp = Math.floor(prog * 2 + 0.01); if (hp > o.hops) { o.hops = hp; this._ev('chair'); }
        for (const f of this.feet) { this._w(f.side * this.sx[f.side > 0 ? 0 : 1] * s, this.ank + 0.5 * s * up, this.sz[f.side > 0 ? 0 : 1] * s - (o.d < 0 ? 1 : -1) * 0.8 * s * up, f.sit); }
      } else if (o && o.type === 'pushBack') {
        // the palms on the table's edge, the arms straighten: he and his chair slide back together (the feet follow a little, the soles on the floor)
        const u = clamp(o.t / o.len), e = u * u * (3 - 2 * u), yw = r.rotation.y, k = ease(u / 0.2), back = o.d * e;
        r.position.set(o.from.x - Math.sin(yw) * back, 0, o.from.z - Math.cos(yw) * back);
        p.lean -= 0.07 * hump(u) ; p.bend += 0.08 * k; p.headP += 0.12 * k; lookAmt = 0.2;
        for (const sd of [1, -1]) { const A = this.arm[sd > 0 ? 0 : 1]; A.wT = 1; A.pT.copy(o.hands[sd > 0 ? 0 : 1]); A.rate = 30; this._w(sd * 3, -6, -1.5, A.pole).sub(r.position); }
        this.feet.forEach((f, i) => { f.sit.copy(o.f0[i]); f.sit.x -= Math.sin(yw) * back * 0.6; f.sit.z -= Math.cos(yw) * back * 0.6; });
        if (!o.scr && u > 0.08) { o.scr = true; this._ev('chair'); }
      } else if (o && o.type === 'standUp') this._standUp(o, dt);
    } else {
      // ================================================================= ON HIS FEET
      // ---- where he is going
      if (o && o.type === 'bump') {
        const u = clamp(o.t / 0.5), e = 1 - (1 - u) * (1 - u), back = o.d * e - 1.1 * s * ease((o.t - 0.75) / 0.6);
        r.position.set(o.from.x + Math.sin(o.yaw) * back, 0, o.from.z + Math.cos(o.yaw) * back);
        if (!o.hit && u >= 1) { o.hit = true; this._ev('bump', r.position); }
        this.shove = o.hit ? Math.exp(-(o.t - 0.5) * 2.2) * ease((o.t - 0.5) / 0.08) * o.k : 0;
      } else if (this.mode === 'stomp' && tg) {
        // (he keeps a stride from it, and comes after it when it gets away)
        const dx = tg.x - r.position.x, dz = tg.z - r.position.z, d = Math.hypot(dx, dz), want = 3.4 * s, st = this.stomp;
        if (d > want + 1.6 * s && st.t <= 0) this.dest = { x: tg.x - dx / d * want, z: tg.z - dz / d * want, speed: 9 * s * this.tempo }; else if (d < want + 0.4 * s || st.t > 0) this.dest = null;
      }
      if (this.dest) {
        const dx = this.dest.x - r.position.x, dz = this.dest.z - r.position.z, d = Math.hypot(dx, dz), step = Math.min(d, this.dest.speed * dt * smooth(Math.min(1, d / (2 * s)) * 0.8 + 0.2));
        if (d < 0.05) this.dest = null; else { r.position.x += dx / d * step; r.position.z += dz / d * step; }
      }
      const dx = this.had ? r.position.x - this.prev.x : 0, dz = this.had ? r.position.z - this.prev.z : 0, d = Math.hypot(dx, dz), v = d / dt;
      this.v += (v - this.v) * (1 - Math.exp(-10 * dt)); this.prev.copy(r.position); this.had = true;
      const run = smooth((this.v / s - 18) / 8), go = smooth((this.v / s - 1.2) / 3.5), bk = dx * Math.sin(r.rotation.y) + dz * Math.cos(r.rotation.y) < 0 ? -1 : 1;
      // ---- which way he faces
      let fy = null; const face = o && o.type === 'bump' ? null : this.mode === 'stomp' || this.mode === 'shout' ? 'target' : this.face;
      if (face === 'travel') { if (d > 1e-3 && go > 0.2) fy = Math.atan2(dx, dz); } else if (face === 'target') { if (tg) fy = Math.atan2(tg.x - r.position.x, tg.z - r.position.z); } else if (typeof face === 'number') fy = face;
      if (fy !== null) { const dy = wrap(fy - r.rotation.y) * (1 - Math.exp(-7 * dt)), m = 6 * dt; r.rotation.y += clamp(dy, -m, m); }
      // ---- the legs' cycle, by the ground covered
      HP.stand(p, t * this.calm + this.seed, 1); p.headY += 0.05 * this._n(1, 0.4); p.side += 0.02 * this._n(2, 0.3); p.aLe += 0.08 * this._n(3, 0.5); p.aRe += 0.08 * this._n(4, 0.45);
      if (go > 0.01) {
        const w = this._tmp || (this._tmp = hPose()); hCopy(w, p);
        if (run > 0.5) { this.ph += d * TAU / (30 * s); HP.run(w, this.ph, 0.45 + 0.55 * clamp(this.v / (45 * s))); w.y -= 0.35 * run; footLock = false; }
        else { this.ph += bk * d * TAU / (17 * s); HP.walk(w, this.ph, 0.5 + 0.5 * clamp(this.v / (16 * s)), bk > 0 ? 1 : 0.3); }
        hMix(p, p, w, go);
      }
      this.go = go; this.run = run;
      // ---- what he is doing over them
      if (this.mode === 'shout') this._shout(dt, tg, go);
      else if (this.mode === 'stomp') stompLeg = this._stomp(dt, tg, go);
      else if (this.mode === 'panic') this._panic(dt, go, run);
      else if (this.mode === 'tray') this._tray(dt, go);
      if (o && o.type === 'startle') {
        const k = ease(o.t / 0.09) * (1 - ease((o.t - o.len + 0.45) / 0.45)), j = Math.exp(-o.t * 7);
        HQ.startle(p, k, j, o.s, o.style, o.amp); HQ.freeze(p, 0.6 * k, j); lookAmt = lerp(lookAmt, 1, k); if (!o.said) { o.said = true; this._ev('gasp'); }
        this.hipOffT.z = -0.9 * s * k;
      } else if (o && o.type === 'bump') {
        // arms thrown out for balance going back; the jolt when the table stops him; a half turn of the head to see what he has done
        const u = clamp(o.t / 0.5), hit = o.hit ? Math.exp(-(o.t - 0.5) * 3.5) : 0, fl = (1 - ease((o.t - 0.9) / 0.5));
        p.lean -= 0.14 * u * fl + 0.1 * hit; p.bend -= 0.12 * hit - 0.05 * u; p.y -= 0.5 * hit;
        p.aLp = lerp(p.aLp, 0.75 + 0.45 * this._n(5, 2.2), fl); p.aLa = lerp(p.aLa, 0.6 + 0.2 * this._n(6, 2.6), fl); p.aLe = lerp(p.aLe, 1.05 + 0.3 * this._n(9, 2.0), fl); p.aRp = lerp(p.aRp, 0.85 - 0.45 * this._n(7, 2.4), fl); p.aRa = lerp(p.aRa, 0.55 - 0.2 * this._n(8, 2.1), fl); p.aRe = lerp(p.aRe, 1.15, fl);
        p.gripL = p.gripR = 0.05; p.eye = lerp(p.eye, 1.6, fl); p.brow = lerp(p.brow, -0.8, fl); p.mouth = lerp(p.mouth, 0.65, fl); p.headY += 0.7 * ease((o.t - 0.6) / 0.3) * (1 - ease((o.t - 1.2) / 0.3)); lookAmt *= 1 - fl * 0.7;
      }
    }
    if (o && o.t >= o.len) {
      if (o.type === 'standUp') this._stoodUp(o);
      this.one = null; this.shove = 0;
      if (o.type === 'pushBack') { this.tableZ += Math.min(o.d, 2.2 * s) / s; if (o.then) this.standUp(o.then); else this._blend(0.3); } else this._blend(0.3);
    }
    this.busy = !!this.one;
    // ---- the eyes and the head go to what he looks at (a diner eating looks at his plate)
    if (this.lookK > 0 && lookAmt > 0) this._lookAt(this.lookP, lookAmt);
    // ---- from one thing into the next
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / this.fadeLen); hMix(p, this.snap, p, ease(this.fade)); }
    // ---- the hips' own shift (rising from the chair, a recoil), eased
    this.hipOff.lerp(this.hipOffT, 1 - Math.exp(-9 * dt)); const hb = h.B.hips; hb.position.x = this.hipOff.x / s; hb.position.z = this.hipOff.z / s;
    h.apply(dt);
    r.updateWorldMatrix(true, false);
    // ---- feet
    if (this.seated) {
      for (const f of this.feet) { f.c.lerp(f.sit, 1 - Math.exp(-14 * dt)); _t.copy(f.c); _t.y += 2.2 * s * liftFeet * (0.7 + 0.3 * f.side * (o ? o.s || 1 : 1)); legIK(h, f.side, _t, this._w(f.side * 0.25, 0.1, 1, _t2).sub(r.position).setY(0.15), f.yaw, 0.35 * liftFeet); }
    } else if (footLock) this._feet(dt, stompLeg);
    else this._floor();
    // ---- arms that have a place to be
    for (let i = 0; i < 2; i++) {
      const A = this.arm[i], sd = i ? -1 : 1; A.w += (A.wT - A.w) * (1 - Math.exp(-(A.wT > A.w ? 12 : 8) * dt));
      if (A.wT > 0) { if (A.w < 0.02) A.p.copy(A.pT); else A.p.lerp(A.pT, 1 - Math.exp(-(A.rate || 16) * dt)); }
      if (A.w > 0.005) { armIK(h, sd, A.p, A.pole, A.w); if (A.aim) { A.aimW += (1 - A.aimW) * (1 - Math.exp(-10 * dt)); handAim(h, sd, A.aim[0], A.aim[1], A.w * A.aimW); } else { A.aimW = 0; } }
      if (!A.aim && A.w <= 0.005) handRest(h, sd);
    }
    // ---- the tray rides level on his palm (with a little give)
    if (this.tray && this.mode === 'tray') this._trayRide(dt);
    // ---- his chair
    const cy = this.chairYaw ?? r.rotation.y, cb = this.chairBack; this.chair.x = (this.chairAt ? this.chairAt.x : r.position.x) - Math.sin(cy) * (cb + 0.3 * s); this.chair.z = (this.chairAt ? this.chairAt.z : r.position.z) - Math.cos(cy) * (cb + 0.3 * s); this.chair.yaw = cy + this.chairSkew;
    return this;
  }
  _lookAt(target, k) {
    const h = this.h, r = h.root, p = h.pose, dx = target.x - r.position.x, dz = target.z - r.position.z, yaw = r.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const fwd = dx * fx + dz * fz, side = dx * fz - dz * fx, dist = Math.hypot(fwd, side) + 0.01, ang = clamp(Math.atan2(side, Math.max(0.5, fwd)), -1.2, 1.2) * k;
    const eyeY = (h.HIP + p.y + 12) * this.s, down = clamp(Math.atan2(eyeY - target.y, dist), -0.3, 1.2) * k;
    p.headY += ang * 0.6; p.twist += ang * 0.3; p.headP += down * 0.6; p.bend += down * 0.2; p.lookY -= down * 0.3; p.lookX += ang * 0.3;
  }
  /** standing: a foot that is down stays where it came down, until the pose lifts it or the body leaves it behind */
  _feet(dt, skip = 0) {
    const h = this.h, r = h.root, s = this.s, fy = this.ank, yaw = r.rotation.y; let stepping = this.feet.some((f) => f.step);
    for (const f of this.feet) {
      if (f.side === skip) { f.on = false; f.step = false; continue; }
      const l = h.j.legs[f.side > 0 ? 0 : 1]; wpos(l.ankle, _t3); const fk = _t3;
      this._w(f.side * 0.2, 0.12, 1, _t2).sub(r.position).setY(0.12);                 // the knee's way
      if (f.step) {      // a step to under him: up, over, down
        f.u = Math.min(1, f.u + dt / 0.2); const e = ease(f.u); _t.lerpVectors(f.from, fk, e); _t.y = fy + 1.5 * s * Math.sin(PI * f.u);
        f.c.copy(_t); legIK(h, f.side, _t, _t2, lerp(f.yaw, yaw + f.side * 0.14, e), 0.25 * Math.sin(PI * f.u));
        if (f.u >= 1) { f.step = false; f.on = true; f.p.copy(fk).setY(fy); f.yaw = yaw + f.side * 0.14; this._ev('foot', f.p); }
        continue;
      }
      const up = fk.y - fy;
      if (up > (f.on ? 0.7 : 0.35) * s) { f.on = false; f.c.copy(fk); continue; }      // the pose has it in the air
      if (!f.on) { f.on = true; f.p.copy(fk).setY(fy); f.yaw = yaw + f.side * 0.14; if ((this.go || 0) > 0.3) this._ev('foot', f.p); }
      const far = Math.hypot(fk.x - f.p.x, fk.z - f.p.z), lim = (1.5 + 0.1 * this.v / s) * s;
      if (far > lim && (!stepping || far > lim * 1.7) && (this.go || 0) < 0.5) { f.step = true; f.u = 0; f.from.copy(f.p); stepping = true; f.on = false; continue; }
      _t.copy(f.p); f.c.copy(_t); legIK(h, f.side, _t, _t2, f.yaw, 0);
    }
  }
  /** running: no foot through the floor */
  _floor() {
    const h = this.h, r = h.root;
    for (const f of this.feet) { f.on = false; const l = h.j.legs[f.side > 0 ? 0 : 1]; wpos(l.ankle, _t3); if (_t3.y < this.ank) { _t3.y = this.ank; legIK(h, f.side, _t3, this._w(0, 0.1, 1, _t2).sub(r.position).setY(0.1), null); } }
  }

  // ----------------------------------------------------------------------------------------------- the table
  _sit(dt, ctx) {
    const h = this.h, p = h.pose, s = this.s, t = this.t, R = this.rng, sd = this.hand, E = sd > 0 ? 'aL' : 'aR', O = sd > 0 ? 'aR' : 'aL';
    const tt = t * this.calm + this.seed * 3;
    HP.stand(p, tt, 0); for (const k of ['turn', 'tilt', 'twist', 'side', 'headY', 'headR']) p[k] = 0;
    p.y = (this.seatY + 2.0) / s - h.HIP; p.lean = -0.03 + 0.02 * this._n(1, 0.25); p.bend = 0.13 + 0.03 * Math.sin(tt * 0.7) + 0.03 * this._n(2, 0.3); p.twist = 0.06 * this._n(3, 0.22); p.side = 0.03 * this._n(4, 0.18);
    p.lLp = 1.47; p.lRp = 1.47; p.lLk = 1.5; p.lRk = 1.5; p.lLs = 0.1; p.lRs = 0.1;      // (the feet are put down by IK)
    p.aLp = 0.6; p.aRp = 0.6; p.aLe = 1.2; p.aRe = 1.2; p.aLa = 0.15; p.aRa = 0.15; p.gripL = 0.3; p.gripR = 0.3;
    p.headP = 0.06 + 0.04 * this._n(5, 0.5); p.headY = 0.12 * this._n(6, 0.33); p.headR = 0.05 * this._n(7, 0.4); p.mouth = 0.03; p.brow = -0.1 + 0.15 * this._n(8, 0.3);
    // both wrists have a place on the table's edge unless they are busy
    const tz = this.tableZ * s, ty = this.tableY, rest = (side, out) => this._w(side * (2.3 + 0.3 * this._n(9 + side, 0.15)) * s, ty + 0.75 * s, tz + (1.5 + 0.4 * this._n(11 + side, 0.12)) * s, out);
    for (const side of [1, -1]) { const A = this.arm[side > 0 ? 0 : 1]; A.wT = 1; rest(side, A.pT); this._w(side * 3, -6, -1.5, A.pole).sub(h.root.position); A.rate = 10; A.aim = [this._w(-side * 0.45, 0, 1, _t).sub(h.root.position).setY(-0.12).clone(), _t2.set(0, -1, 0).clone()]; }
    // ---- what he is doing now
    if (this.one && this.one.type === 'standUp') return;
    if (!this.cur || (this.activity !== 'auto' && this.cur.type !== this.activity && this.cur.t > this.cur.min)) this.cur = null;
    if (!this.cur || this.cur.t >= this.cur.len) {
      let type = this.activity; if (type === 'auto') { const q = R(); type = q < 0.45 ? this.habit : q < 0.6 ? 'eat' : q < 0.72 ? 'drink' : q < 0.87 ? 'talk' : q < 0.93 ? 'laugh' : 'listen'; if (this.cur && this.cur.type === 'laugh' && type === 'laugh') type = 'listen'; }
      const len = { eat: R.range(2.6, 4.2), drink: R.range(2.6, 3.6), talk: R.range(2.2, 5), laugh: R.range(1.5, 2.6), listen: R.range(1.5, 3.5) }[type] / this.tempo;
      this.cur = { type, t: 0, len, min: 0.4, a: R(), b: R(), c: R(), said: false, both: R() < 0.3 };
    }
    const c = this.cur; c.t += dt; const u = c.t / c.len, A = this.arm[sd > 0 ? 0 : 1], B = this.arm[sd > 0 ? 1 : 0];
    h.B.head.updateWorldMatrix(true, false); const mouth = _t4.set(0, 0.55, 1.5).applyMatrix4(h.B.head.matrixWorld);
    const fwd = this._w(0, 0, 1, _t3).sub(h.root.position), inw = this._w(-sd, 0, 0, _t2).sub(h.root.position);
    if (c.type === 'eat') {
      // to the plate ... a moment loading the fork ... up to the mouth (the head comes to meet it) ... down, and chewing
      const T = c.t * this.tempo, k1 = ease(T / 0.4), up = ease((T - 0.85) / 0.45), dn = ease((T - 1.65) / 0.5), at = up * (1 - dn);
      this._w(sd * (0.7 + 0.5 * (c.a - 0.5)) * s, ty + 1.3 * s + 0.25 * s * Math.sin(T * 9) * k1 * (1 - up), tz + (3.0 + 0.6 * (c.b - 0.5)) * s, A.pT);
      A.pT.lerp(_t.copy(mouth).addScaledVector(inw, -1.1 * s).addScaledVector(fwd, 1.5 * s).setY(mouth.y - 1.0 * s), at); A.rate = 14;
      A.aim = [_t.copy(inw).addScaledVector(fwd, 0.5 - 1.0 * at).setY(-0.3 + 0.75 * at).clone(), _t.copy(fwd).multiplyScalar(-at).setY(-1 + 0.8 * at).addScaledVector(inw, 0.3).clone()];
      if (dn > 0) { rest(sd, _t); A.pT.lerp(_t, dn * 0.6); }
      p.headP += 0.22 * k1 * (1 - up) + 0.1 * at; p.bend += 0.05 * k1 + 0.07 * at; p[sd > 0 ? 'gripL' : 'gripR'] = 0.8;
      p.mouth = 0.5 * hump((T - 1.0) / 0.5) + (dn > 0.3 ? 0.07 + 0.07 * Math.sin(T * 9.5 + c.a * 6) : 0);
      if (dn > 0.3) p.headR += 0.03 * Math.sin(T * 4.7);
    } else if (c.type === 'drink') {
      const T = c.t * this.tempo, k1 = ease(T / 0.4), up = ease((T - 0.45) / 0.55), dn = ease((T - 1.9) / 0.55), at = up * (1 - dn), tip = ease((T - 0.95) / 0.3) * (1 - ease((T - 1.75) / 0.25));
      this._w(sd * 2.9 * s, ty + 2.3 * s, tz + 2.6 * s, A.pT); A.pT.lerp(_t.copy(mouth).addScaledVector(inw, -1.3 * s).addScaledVector(fwd, 1.3 * s).setY(mouth.y - 0.9 * s + 0.4 * s * tip), at); A.rate = 12;
      A.aim = [_t.copy(inw).addScaledVector(fwd, -0.2).setY(0.25 + 0.5 * tip).clone(), _t.copy(fwd).negate().addScaledVector(inw, 0.3).setY(0.6 * tip).clone()];
      p.headP -= 0.3 * tip; p[sd > 0 ? 'gripL' : 'gripR'] = 0.75; p.mouth = 0.18 * at; p.eye = lerp(1, 0.75, tip);
      if (!c.said && tip > 0.5) { c.said = true; this._ev('sip'); }
    } else if (c.type === 'talk') {
      // the hand off the table, turning and chopping with the words; the head nods at who he is talking to
      this.talkT += dt * (5.5 + 2 * this._n(20, 0.7)); const sy = Math.max(0, Math.sin(this.talkT * 2.2)) * (0.5 + 0.5 * Math.max(0, this._n(21, 1.3) + 0.4)), k = ease(c.t / 0.4) * (1 - ease((c.t - c.len + 0.5) / 0.5));
      const beat = Math.max(0, Math.sin(c.t * (4.4 + c.a) + c.b * 6)) ** 2;
      this._w(sd * (2.4 + 1.3 * this._n(22, 0.8)) * s, ty + (3.2 + 1.3 * this._n(23, 0.9) - 0.9 * beat) * s, tz + (1.2 + 1.2 * this._n(24, 0.6)) * s, _t); rest(sd, A.pT); A.pT.lerp(_t, k); A.rate = 11;
      A.aim = [_t.copy(fwd).addScaledVector(inw, 0.5).setY(0.35 + 0.3 * this._n(25, 0.9)).clone(), _t.set(0, 1, 0).addScaledVector(inw, 0.6 + 0.5 * this._n(26, 0.7)).addScaledVector(fwd, -0.2).clone()];
      if (c.both) { this._w(-sd * (2.6 + 0.8 * this._n(27, 0.7)) * s, ty + (2.6 + 0.8 * this._n(28, 0.8) - 0.6 * beat) * s, tz + 1.4 * s, _t); rest(-sd, B.pT); B.pT.lerp(_t, k); B.rate = 9; }
      p.mouth = 0.08 + 0.55 * sy * k; p.headP += -0.04 + 0.1 * beat * k; p.headR += 0.06 * this._n(29, 1.1); p.brow = -0.3 * beat; p.bend += 0.04 * k; p.lean += 0.05 * k; p[sd > 0 ? 'gripL' : 'gripR'] = 0.15;
    } else if (c.type === 'laugh') {
      const k = ease(c.t / 0.25) * (1 - ease((c.t - c.len + 0.6) / 0.6)), sh = Math.sin(c.t * TAU * (4.6 + c.a)) * k;
      p.lean -= 0.1 * k; p.bend -= 0.05 * k - 0.035 * sh; p.y += 0.1 * sh; p.headP -= 0.26 * k - 0.05 * sh; p.headR += 0.1 * (c.b - 0.5) * k; p.mouth = lerp(p.mouth, 0.7 + 0.15 * sh, k); p.eye = lerp(1, 0.5, k); p.brow = lerp(p.brow, -0.6, k);
      if (c.both) { _t.copy(mouth).addScaledVector(fwd, -0.6 * s).setY(mouth.y - 3.2 * s); B.pT.lerp(_t, k); }           // a hand to the chest
      else { rest(sd, _t); A.pT.copy(_t); A.pT.y += 1.6 * s * Math.abs(Math.sin(c.t * 5.2)) * k; }                       // a hand patting the table
      if (!c.said && c.t > 0.15) { c.said = true; this._ev('laugh'); }
    } else {      // listening: a nod now and then, a tilt of the head
      p.headP += 0.07 * Math.max(0, Math.sin(c.t * 5.2)) * (this._n(30, 0.5) > 0.1 ? 1 : 0); p.headR += 0.08 * this._n(31, 0.35); p.brow = -0.2 + 0.2 * this._n(32, 0.4);
    }
  }
  /** up from the chair: the feet drawn back under him, hands on the table's edge, the weight forward over the feet - and as he
   *  comes up the backs of his knees shove the chair away behind him */
  _standUp(o, dt) {
    const h = this.h, p = h.pose, s = this.s, r = h.root, u = o.t / o.len, R = this.rng;
    const lean = hump(clamp((u - 0.05) / 0.75)), rise = ease((u - 0.32) / 0.5), fwdK = ease((u - 0.1) / 0.5), fin = ease((u - 0.72) / 0.28);
    const stand = this._tmp2 || (this._tmp2 = hPose()); HP.stand(stand, this.t, 1);
    const ySit = p.y; hMix(p, p, stand, rise);
    p.y = lerp(ySit, 0, rise) - 0.5 * hump(rise) ; p.lean += 0.42 * lean; p.bend += 0.2 * lean; p.headP -= 0.3 * lean;
    this.hipOffT.z = 2.0 * s * fwdK; this.hipOff.z = this.hipOffT.z;
    // the feet: drawn back under the chair's front edge one after the other, before the weight comes onto them
    for (const f of this.feet) { const i = f.side > 0 ? 0 : 1, at = 0.03 + 0.1 * i; if (!o.tuck[i] && u > at) { o.tuck[i] = true; this._w(f.side * (1.7 + 0.2 * i) * s, this.ank, (2.0 + 0.5 * i) * s, f.sit); this._ev('foot', f.sit); } }
    // the hands press on the table's edge while the weight is forward
    const pk = ease(u / 0.15) * (1 - ease((u - 0.6) / 0.25));
    for (const sd of [1, -1]) { const A = this.arm[sd > 0 ? 0 : 1]; A.wT = pk; this._w(sd * 2.7 * s, this.tableY + 0.6 * s, (this.tableZ + 0.9) * s, A.pT); A.rate = 14; }
    // the chair goes back as the knees straighten
    const push = ease((u - 0.3) / 0.35); if (!this.chairAt) { this.chairAt = r.position.clone(); this.chairYaw = r.rotation.y; }
    if (!o.scr && push > 0.05) { o.scr = true; this._ev('chair'); }
    this.chairBack = o.back * (push + 0.06 * Math.sin(push * PI) ); this.chairSkew = o.skew * push;
    p.mouth = lerp(p.mouth, 0.2, lean); p.brow = lerp(p.brow, -0.3, lean);
  }
  _stoodUp(o) {
    // (he is on his feet now, the root moved to under him: the feet stay exactly where they are)
    const h = this.h, r = h.root, yaw = r.rotation.y, z = this.hipOff.z; r.position.x += Math.sin(yaw) * z; r.position.z += Math.cos(yaw) * z; this.hipOff.set(0, 0, 0); this.hipOffT.set(0, 0, 0);
    this.seated = false; this.had = false; this.pv.seated = false;
    for (const f of this.feet) { f.on = true; f.p.copy(f.c).setY(this.ank); f.step = false; }
  }

  // ----------------------------------------------------------------------------------------------- the alarm
  _shout(dt, tg, go) {
    const h = this.h, p = h.pose, s = this.s, t = this.t, sd = this.hand, r = h.root, A = this.arm[sd > 0 ? 0 : 1], O = sd > 0 ? 'aR' : 'aL';
    // the words: bursts of syllables with a breath between them
    this.talkT += dt; const burst = smooth(Math.sin(this.talkT * (1.25 * this.tempo) + this.seed) * 2 + 0.9), sy = 0.5 + 0.5 * Math.sin(this.talkT * 15 + 2 * this._n(40, 1.5));
    if (burst > 0.5 && !this.syl) { this.syl = 1; this._ev('shout'); } else if (burst < 0.2) this.syl = 0;
    p.mouth = lerp(0.2, 0.55 + 0.5 * sy, burst); p.eye = 1.5; p.brow = -0.85; p.headP -= 0.06 * burst; p.headR += 0.05 * Math.sin(t * 13) * burst;
    // away from it: the weight back, the body turned a little off it, bobbing with the words
    p.lean -= 0.1 + 0.03 * sy * burst; p.bend += 0.06; p.y -= 0.35 + 0.12 * burst * sy; p.lLk += 0.22; p.lRk += 0.2; p.twist += sd * 0.16;
    // the arm: thrown out at it, jabbing with every word
    if (tg) {
      const sh = wpos(h.j.arms[sd > 0 ? 0 : 1].sh, _t3), jab = 0.5 + 0.5 * Math.sin(this.talkT * 7.5), L = (h.UP + h.FORE) * s * (0.86 + 0.1 * jab * burst);
      _t.copy(tg).sub(sh); _t.y += 1.0 * s + 0.8 * s * this._n(41, 1.1); _t.normalize(); A.pT.copy(sh).addScaledVector(_t, L); A.wT = 1; A.rate = 18; this._w(sd * 3, -4, -2, A.pole).sub(r.position);
      A.aim = [_t.clone(), _t2.set(0, -1, 0).clone()]; p[sd > 0 ? 'gripL' : 'gripR'] = 0.1;
    }
    // the other hand: to the side of his head / his mouth / clutching his chest - his own way
    const wy = Math.floor(this.seed * 3.7) % 3;
    if (wy === 0) { p[O + 'p'] = 1.9; p[O + 'e'] = 2.2; p[O + 'a'] = 0.5; p[O + 't'] = 0.3; }
    else if (wy === 1) { p[O + 'p'] = 1.25 + 0.1 * sy; p[O + 'e'] = 2.1; p[O + 'a'] = 0.15; p[O + 't'] = 0.5; }
    else { p[O + 'p'] = 0.55; p[O + 'e'] = 1.9 + 0.1 * sy; p[O + 'a'] = 0.25; p[O + 't'] = 0.45; }
    p[sd > 0 ? 'gripR' : 'gripL'] = 0.15;
  }
  /** stamping at a spot on the floor. Returns the side of the leg that is the stamp's (its foot is not the floor's just now) */
  _stomp(dt, tg, go) {
    const h = this.h, p = h.pose, s = this.s, r = h.root, R = this.rng, st = this.stomp;
    p.brow = 0.7; p.eye = 1.35; p.mouth = Math.max(p.mouth, 0.3 + 0.15 * this._n(50, 2)); p.bend += 0.12; p.y -= 0.3; p.lLk += 0.18; p.lRk += 0.18;
    p.aLp = 0.5 + 0.2 * this._n(51, 1.3); p.aLe = 1.2; p.aLa = 0.55; p.aRp = 0.45 - 0.2 * this._n(52, 1.2); p.aRe = 1.25; p.aRa = 0.6; p.gripL = p.gripR = 0.5;
    if (!tg) return 0;
    if (st.t <= 0) {
      st.wait -= dt; const d = Math.hypot(tg.x - r.position.x, tg.z - r.position.z);
      if (st.wait > 0 || go > 0.3 || d > 5.6 * s) return 0;
      // which foot: the one on its side of him; where: at it - but he is quick rather than exact
      const yaw = r.rotation.y, side = (tg.x - r.position.x) * Math.cos(yaw) - (tg.z - r.position.z) * Math.sin(yaw);
      st.leg = Math.abs(side) > 0.6 * s ? (side > 0 ? 1 : -1) : -st.leg; st.t = 1e-4; st.len = R.range(0.62, 0.85) / this.tempo; st.hit = false; st.miss = [R.range(-0.9, 0.9) * s, R.range(-0.9, 0.9) * s];
      const f = this.feet[st.leg > 0 ? 0 : 1]; st.from.copy(f.c).setY(this.ank); st.high = R.range(4.2, 5.6) * s;
    }
    st.t += dt; const u = st.t / st.len, up = ease(u / 0.42), dn = ease((u - 0.46) / 0.1), rec = ease((u - 0.72) / 0.28), k = up * (1 - rec), f = this.feet[st.leg > 0 ? 0 : 1];
    if (dn < 0.05) { // (aimed until the foot starts down)
      const hp = wpos(h.j.legs[st.leg > 0 ? 0 : 1].hip, _t3); _t.set(tg.x + st.miss[0] - hp.x, 0, tg.z + st.miss[1] - hp.z); const d = _t.length(), m = Math.min(d, 4.6 * s); st.spot.set(hp.x + _t.x / (d || 1) * m, this.ank, hp.z + _t.z / (d || 1) * m);
    }
    // the knee comes up high over it (the foot back under the knee), then the heel is driven down on the spot
    _t.copy(st.from).lerp(st.spot, 0.55 * up + 0.45 * dn); _t.y = this.ank + st.high * up * (1 - dn);
    if (rec > 0) { this._w(st.leg * 1.9 * s, this.ank, 0.6 * s, _t2); _t.lerp(_t2, rec); _t.y = this.ank + 1.2 * s * Math.sin(PI * rec); }
    f.c.copy(_t); if (!st.hit && dn >= 1) { st.hit = true; this._ev('stomp', st.spot); }
    this._stompT = _t.clone(); this._stompToe = 0.5 * up * (1 - dn) - 0.2 * dn * (1 - rec);
    // the body: the weight over the standing leg, its knee giving; the trunk over the knee as it comes up, thrown down with the stamp
    const hit = st.hit ? Math.exp(-(u - 0.56) * 9) : 0;
    this.hipOffT.x = -st.leg * 1.0 * s * k * Math.cos(0) ; p.tilt += -st.leg * 0.07 * k; p.side += st.leg * 0.08 * k; p.y += 0.25 * up * (1 - dn) - 0.7 * hit; p.bend += 0.1 * k + 0.22 * hit; p.lean += 0.05 * dn * (1 - rec);
    const S = st.leg > 0 ? 'lR' : 'lL'; p[S + 'k'] += 0.25 * k + 0.3 * hit;
    const a = st.leg > 0 ? 'aL' : 'aR', b = st.leg > 0 ? 'aR' : 'aL'; p[a + 'a'] += 0.4 * k; p[a + 'p'] += -0.3 * up * (1 - dn) + 0.5 * hit; p[b + 'a'] += 0.3 * k; p[b + 'p'] += 0.45 * up * (1 - dn); p[a + 'e'] += 0.3 * hit;
    p.mouth = Math.max(p.mouth, 0.7 * hit + 0.3 * k); p.headP += 0.1 * k;
    if (u >= 1) { st.t = 0; st.wait = R.range(0.08, 0.5) / this.tempo; f.on = true; f.p.copy(f.c).setY(this.ank); f.step = false; f.yaw = r.rotation.y + f.side * 0.14; this._stompT = null; return 0; }
    return st.leg;
  }
  _panic(dt, go, run) {
    const p = this.h.pose, t = this.t, k = Math.max(go, 0.4), wy = Math.floor(this.seed * 5.3) % 3;
    p.eye = 1.6; p.brow = -0.9; p.mouth = 0.55 + 0.3 * Math.max(0, Math.sin(t * 6 + this.seed));
    if (wy === 0) {      // both hands up by the head, shaking
      p.aLp = lerp(p.aLp, 2.3 + 0.15 * Math.sin(t * 13), k); p.aRp = lerp(p.aRp, 2.2 + 0.15 * Math.sin(t * 12 + 1), k); p.aLe = lerp(p.aLe, 1.3, k); p.aRe = lerp(p.aRe, 1.4, k); p.aLa = lerp(p.aLa, 0.7, k); p.aRa = lerp(p.aRa, 0.65, k); p.gripL = p.gripR = 0;
    } else if (wy === 1) {      // one hand up, the other pumping
      p.aLp = lerp(p.aLp, 2.0 + 0.2 * Math.sin(t * 11), k); p.aLe = lerp(p.aLe, 1.1, k); p.aLa = lerp(p.aLa, 0.8, k); p.gripL = 0;
    } else { p.aLa += 0.25 * k; p.aRa += 0.25 * k; p.gripL = p.gripR = 0.1; }      // (the run's own arms, flung wider)
    // looking back over a shoulder now and then
    const lb = smooth(this._n(60, 0.45) * 2 - 0.3); p.headY += 0.9 * lb * (this.seed % 2 > 1 ? 1 : -1); p.twist += 0.15 * lb; p.lean += 0.05 * run;
  }
  _tray(dt, go) {
    const h = this.h, p = h.pose, s = this.s, sd = -this.hand, A = this.arm[sd > 0 ? 0 : 1], r = h.root, O = sd > 0 ? 'aR' : 'aL';
    // the tray on the flat of the hand at the shoulder, the elbow under it; the body upright under it - the walk's roll is in the hips
    const bob = 0.12 * s * Math.sin(2 * this.ph + 0.5) * go;
    this._w(sd * (3.6 + 0.2 * this._n(70, 0.4)) * s, (19.4 + 0.3 * this._n(71, 0.5)) * s + p.y * s * 0.6 + bob, (2.2 + 0.3 * this._n(72, 0.3)) * s, A.pT); A.wT = 1; A.rate = 20; this._w(sd * 2, -6, 1.5, A.pole).sub(r.position);
    const fwd = this._w(0, 0, 1, _t3).sub(r.position), out = this._w(sd, 0, 0, _t2).sub(r.position);
    A.aim = [_t.copy(fwd).multiplyScalar(-0.75).addScaledVector(out, 0.5).setY(0.12).clone(), UP.clone()]; p[sd > 0 ? 'gripL' : 'gripR'] = 0.05;
    p.twist *= 0.4; p.tilt *= 0.6; p.bend -= 0.03; p.headP -= 0.03;
    // the free arm: behind his back, or swinging - his own way
    if (Math.floor(this.seed * 2.9) % 2 === 0) { p[O + 'p'] = -0.45; p[O + 'e'] = 1.45; p[O + 'a'] = 0.1; p[O + 't'] = sd * 0.9; p[sd > 0 ? 'gripR' : 'gripL'] = 0.6; }
    p.headY += 0.25 * this._n(73, 0.35); p.mouth = 0.04; p.brow = -0.1;
  }
  _trayRide(dt) {
    const h = this.h, sd = -this.hand, a = h.j.arms[sd > 0 ? 0 : 1], T = this.tray, s = this.s;
    a.hand.updateWorldMatrix(true, false); _t.set(0, -1.6, 0.55).applyMatrix4(a.hand.matrixWorld); _t.y += 0.12 * s;
    if (!this.trayOn) { this.trayOn = true; this.tp.copy(_t); this.tv.set(0, 0, 0); }
    // (the tray lags the hand a touch and tips into the way it is pulled)
    _t2.copy(_t).sub(this.tp); this.tv.addScaledVector(_t2, 300 * dt).multiplyScalar(Math.exp(-22 * dt)); this.tp.addScaledVector(this.tv, dt);
    T.position.copy(this.tp); _e.set(clamp(-_t2.z * 0.5, -0.12, 0.12), h.root.rotation.y, clamp(_t2.x * 0.5, -0.12, 0.12), 'YXZ'); T.quaternion.setFromEuler(_e);
  }
}
// (the stamping leg is the action's own: its ankle goes where the stamp has it)
const _feet0 = DinerActor.prototype._feet;
DinerActor.prototype._feet = function (dt, skip) {
  _feet0.call(this, dt, skip);
  if (skip && this._stompT) { const h = this.h, r = h.root; legIK(h, skip, this._stompT, this._w(skip * 0.3, 0.1, 1, _t2).sub(r.position).setY(0.1), r.rotation.y + skip * 0.1, this._stompToe || 0); }
};
export { armIK, handAim, headAim };
