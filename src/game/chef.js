// THE CHEF'S PANIC (the owner, twice: "he must behave like a real person ... and REALLY throw what he throws", then "he still
// makes illogical movements: he takes his hands backwards, twists his body and bends it"). So on the table he is a big man
// frightened of a rat, and he moves like one: a flinch back with his hands snatched up in front of his chest, a scream, then
// backing off along the table, hands up between him and the thing, a glance back now and then at where he is going. What
// threatens the rat are the things he does in that state, at irregular moments:
//   'fright'  he flings what he was stirring with at it (a short, jerky throw from where his hand already is)
//   'grab'    he snatches the nearest thing off the table's edge and throws that
//   'bump'    he shoves a salami / rolling pin off the table's edge at it: it skids out across the runway (jump)
//   'crash'   backing up he runs into a cook carrying a pot: the lid flies off onto the table
// ... and at the end of the table, nowhere left to go, he swats down at it - on the rim of the bowl (chaos.js: the fling).
// HOW A FRIGHTENED MAN THROWS (not a pitcher): the hand comes up to his shoulder - in front of it, the elbow down and out -
// and the forearm snaps forward along the line the thing will fly: a quarter of a second, the shoulders turning a little, the
// weight going onto the front foot, the hand following through forward and down. Never a wind-up behind the head or the back,
// never a wrung or folded trunk (the body: human.js HP.guard / flinch / reachDown / fling).
// REAL THROWS: every thing is its own prop lying in the world (never a mesh switched on in his fist). His hand goes to it
// (two-bone IK), closes on it, carries it (the prop copies the hand's transform), and at the release frame the prop is handed
// to its hazard (Toss), which flies it on a true parabola from exactly where the hand let go - and the hand is passing there
// at that instant with exactly the velocity the thing leaves with (over the ground: his own backing-off is taken out of the
// swing), then carries on. Everything is a function of where the rat is (tau = seconds since he landed on the table; tti =
// seconds until he reaches a thing's mark) and of a script rolled once per run (game.rng): rewinds and check-points agree.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, noise1, TAU } from '../engine/util.js';
import { ThrowHazard, THROWN, TS, Smash, aheadOf } from './hazards.js';
import { lookAt } from './actors.js';
import { speak } from './storypart2.js';
const { C } = PR;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _c = V(), _d = V(), _dh = V(), _sh = V(), _free = V(), _to = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _f = {};
const _R = V(), _C = V(), _Vl = V(), _Vr = V(), _Vu = V(), _F = V(), _Fw = V(), _Lb = V(), _H = V(), _sp = {};
const UP = V(0, 1, 0);
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const sp = (x, k) => (x / k > 30 ? x : k * Math.log(1 + Math.exp(x / k)));      // a soft max(0, x)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };

// (round 1 of the owner's new direction: the cause 1.4 s ahead, not 1.0 - from an EARLIER RELEASE, never a slower thing. Every
// throw happens 0.4 s sooner in the rat's run; the thing flies exactly as fast and as long as before (FLIGHT), so it comes down
// 0.7 s before he gets there and lies, spins, rocks or rolls in his lane while he sees it and steps round it.)
export const REL = 1.0;                 // a thing leaves the hand (or the table's edge) this long before the rat reaches its mark (round 3, the owner: people at natural speed - back from round 1's early release of 1.4)
export const FLIGHT = 0.7;              // ... and is in the air this long (as before): it comes down REL - FLIGHT ahead of him
// THE THROW, in tti (seconds before the rat reaches the mark): reach for it, the fingers close, lift it to the shoulder, the
// cock (in front of the shoulder), the fling (from rest to the thing's own speed), the release (REL), the follow-through, back
// to the guard. A hand that already holds the thing starts from the guard at T_FCOCK. (The fling itself: T_COCK - REL.)
// (each moment as long as before, all of it 0.4 s sooner: the man moves at the same speed)
export const T_REACH = 1.8, T_GRIP = 1.5, T_LIFT = 1.45, T_COCK = 1.22, T_FCOCK = 1.36, T_FOLLOW = 0.8, T_BACK = 0.5;      // (round 3: the pre-round-1 values)
// how each thing sits in a hand (hand space: palm +z, fingers -y), and how it lies on the table
const GRIP = { pan: [0, 0, -1.3], lid: [1.2, 0, 0], colander: [1.2, 0, 0] }, GRIPQ = {};
// THE FIST GRIP (a thing with a handle or a neck: the chef's ladle, his pepper mill): the handle lies ACROSS the palm, the fingers
// closed round it, the thing's own length (its +y) out past the thumb - held like a hammer, the wrist straight. at: how far up the
// thing (its own units) the fist is; tilt: how far its length leans from the knuckles' line towards the fingertips (a real grip is a
// little diagonal across the palm); seat: the middle of the handle in the curl of the fingers (hand space, before the hand's scale)
const FIST = { ladle: { at: 3.25, tilt: 0.3, seat: [0, -1.5, 0.62] }, mill: { at: 1.25, tilt: 0.22, seat: [0, -1.45, 0.95] } }, FISTQ = {};
const fistQ = (item, side) => FISTQ[item + side] || (FISTQ[item + side] = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * (Math.PI / 2 - FIST[item].tilt))));
const REST_Y = { tin: 1.05, mill: 0, colander: 0.05, salami: 0.5, pin: 0.5, lid: 0.12, ladle: 0, tomato: 0.95, onion: 0.9, spoon: 0.1 };
const KINDS = { fright: ['ladle', 'mill'], grab: ['tin', 'colander', 'mill'], bump: ['salami', 'pin'], crash: ['lid'], throw: ['tomato', 'onion'], smash: ['pin'] };
const CHEF_KINDS = ['grab', 'bump', 'crash'];      // (the chef's own accidents; 'throw' and 'smash' are the cooks')
export const gripQ = (item) => GRIPQ[item] || (GRIPQ[item] = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(GRIP[item] || [0, 0, 0]))));
export const restY = (item) => (REST_Y[item] ?? 0) * TS.k;

/** the chef's right arm just after it came down on the bowl's rim (chaos.js takes him over mid-swat and starts from this) */
export function swatPose(p, k) {
  if (k <= 0) return p;
  p.aRp = lerp(p.aRp, 0.8, k); p.aRe = lerp(p.aRe, 0.35, k); p.aRa = lerp(p.aRa, 0.2, k); p.aRt = lerp(p.aRt, 0.15, k);
  p.lean += 0.1 * k; p.bend += 0.12 * k; p.y -= 0.5 * k; p.lLp += 0.15 * k; p.lLk += 0.2 * k; p.brow = lerp(p.brow, 0.5, k); p.mouth = Math.max(p.mouth, 0.9 * k);
  return p;
}

/**
 * A line over somebody's head whose bubble stays inside the frame (a bubble is centred on its anchor: by the frame's edge it
 * would be cut in half). Same rules as game.say for a lead line; the same voice call as storypart2's speak.
 */
export function shout(g, hm, role, text, size = 0.75, dy = 3.5) {      // (dy: where over him it hangs - lower when something is going up over his head)
  const hp = hm.headPos(_a), s = g.screen(hp.x, hp.y + dy, hp.z, _sp);
  if (g.quiet) { if (s.off) return null; g.ui.clearBubbles(); }
  const W = (typeof innerWidth === 'number' && innerWidth) || 412, half = ((text.length * 19 + 64) * size) / 2 / W + 0.03;
  const b = g.ui.bubble(text, clamp(s.x, Math.min(0.5, half), Math.max(0.5, 1 - half)), s.y, { life: 1.0, size, kind: 'shout' });
  g.audio?.voice(role, text); return b;
}

/**
 * THE THROWING ARM, for anybody (IK; call after apply). S: { side (+1 left / -1 right), hz (a Toss), rest (where the thing lies,
 * for a grab) }; grab: false = the thing is already in the hand. Returns true while the thing is in the hand.
 * The swing is made relative to the shoulder's own motion, so the thing leaves with the hand's real velocity over the ground.
 */
export function throwArm(game, clip, S, hm, tti, grab, dbg = false, dt = 1 / 60) {
  const side = S.side, hz = S.hz, t0 = grab ? T_REACH : T_FCOCK;
  if (tti > t0 || tti < T_BACK) { S.prevH = S.shPrev = null; return !hz.locked && !grab && tti > REL; }
  hm.handPos(side, _free); armFrame(hm, side);
  // the shoulder's own velocity over the ground (he steps, turns into the throw): the swing is made relative to it
  if (!S.shV) S.shV = V(); if (S.shPrev && dt > 1e-4) S.shV.lerp(_b.copy(_sh).sub(S.shPrev).divideScalar(dt), 0.6); else S.shV.set(0, 0, 0);
  S.shPrev = (S.shPrev || V()).copy(_sh);
  const A = armLen(hm);
  // where the hand lets go: in front of the shoulder towards where the thing will come down, at about his chin; and the
  // velocity the thing leaves with from there (before it goes: aimed at the lane the rat is in now; after: its real flight)
  if (hz.locked) launch(hz, hz.from, null, _to, _Vl); else { _ln[0] = game.player.lane; hz.aimAt(clip, _ln, _sh, _to); }
  _dh.set(_to.x - _sh.x, 0, _to.z - _sh.z).normalize();
  _R.copy(_sh).addScaledVector(_Lb, 0.08 * A).addScaledVector(_dh, 0.5 * A); _R.y += 0.14 * A;      // (more than half an arm out: with a hand any nearer the shoulder the elbow has to go back)
  if (!hz.locked) launch(hz, _R, _ln, _to, _Vl, clip);
  _Vr.copy(_Vl).sub(S.shV);                                                     // (relative to his shoulder)
  // (the cock is set back along the thing's own line: by the release he has planted, whatever he is doing now)
  const Tfl = T_COCK - REL, Tft = REL - T_FOLLOW, L0 = Math.min(_Vl.length() * Tfl * 0.5, 0.32 * A);
  _Vu.copy(_Vl).normalize(); _C.copy(_R).addScaledVector(_Vu, -L0);
  const fw = (_C.x - _sh.x) * _Fw.x + (_C.z - _sh.z) * _Fw.z; if (fw < 0.18 * A) _C.addScaledVector(_Fw, 0.18 * A - fw);      // (the cock never goes behind the shoulder)
  { _b.copy(_C).sub(_sh); const dC = _b.length(); if (dC < 0.55 * A) _C.copy(_sh).addScaledVector(_b, 0.55 * A / Math.max(dC, 1e-3)); }      // (... nor so near it that the elbow must)
  // the follow-through: on along the line the thing left on, then forward, down and a little across the body
  _F.copy(_R).addScaledVector(_Vu, 2.2).addScaledVector(_dh.set(_Vu.x, 0, _Vu.z).normalize(), 1.8).addScaledVector(_Lb, -1.0); _F.y -= 2.6;      // (on along the line it left on, then forward and down)
  let held = tti > REL;
  if (grab && tti > T_GRIP) { const k = ease.inOutCubic((T_REACH - tti) / (T_REACH - T_GRIP)); _a.lerpVectors(_free, S.rest, k); _a.y += 2.0 * Math.sin(Math.PI * k) + 0.9 * k; held = false; }      // forward and down onto it
  else if (grab && tti > T_LIFT) { _a.copy(S.rest); _a.y += 0.9; }                                                                                                           // the fingers close
  else if (tti > T_COCK) {                                                                                                                                                       // up to the shoulder, in front of it
    const k = grab ? ease.inOutCubic((T_LIFT - tti) / (T_LIFT - T_COCK)) : smooth((T_FCOCK - tti) / (T_FCOCK - T_COCK));
    if (grab) { _b.copy(S.rest); _b.y += 0.9; } else _b.copy(_free);
    _a.lerpVectors(_b, _C, k); _a.y += (grab ? 1.0 : 0.3) * Math.sin(Math.PI * k);
  } else if (tti > REL) {                                                                                                                                                        // THE FLING
    const u = (T_COCK - tti) / Tfl, h01 = u * u * (3 - 2 * u), h11 = u * u * (u - 1);
    _a.copy(_C).lerp(_R, h01).addScaledVector(_Vr, Tfl * h11);
  } else if (tti > T_FOLLOW) {                                                                                                                                                   // on through, slowing
    const u = (REL - tti) / Tft, h01 = u * u * (3 - 2 * u), h10 = u * (1 - u) * (1 - u);
    _a.copy(_R).lerp(_F, h01).addScaledVector(_Vr, Tft * h10);
  } else _a.lerpVectors(_F, _free, smooth((T_FOLLOW - tti) / (T_FOLLOW - T_BACK)));                                                                                            // back to the guard
  _c.copy(_sh).addScaledVector(_Lb, 5).addScaledVector(_Fw, 5.5); _c.y -= 2;      // the elbow: forward, out and a little down (never back)
  hm.reach(side, _a, _c);
  if (dbg) {
    // the release check: the hand's velocity at the release frame against the thing's, and how far the thing jumps from the palm
    hm.handPos(side, _H);
    // (a central difference across the release frame: the hand's velocity as the thing leaves it)
    if (hz.locked && S.prevH && S.relLogged === 1) { S.relLogged = 2; const hv = _b.copy(_H).sub(S.relPrev).divideScalar(Math.max(2 * dt, 1e-4)); console.log(`P REL ${hz.item} angle=${(hv.angleTo(_Vl) * 57.3).toFixed(1)}deg hand=${hv.length().toFixed(1)} thing=${_Vl.length().toFixed(1)} jump=${hz.from.distanceTo(S.relPrev2).toFixed(2)}`); }
    if (hz.locked && S.prevH && !S.relLogged) { S.relLogged = 1; S.relPrev = (S.relPrev || V()).copy(S.prevH); S.relPrev2 = (S.relPrev2 || V()).copy(S.prevH); }
    if (!hz.locked) S.relLogged = 0;
    S.prevH = (S.prevH || V()).copy(_H);
  }
  return held && !hz.locked;
}
const _ln = [0];
/** his forward, and "out" on the arm's side (horizontal), and the shoulder (_sh) */
function armFrame(hm, side) {
  const a = hm.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); _sh.setFromMatrixPosition(a.sh.matrixWorld);
  const ry = hm.root.rotation.y; _Fw.set(Math.sin(ry), 0, Math.cos(ry)); _Lb.set(_Fw.z, 0, -_Fw.x).multiplyScalar(side);
}
const armLen = (hm) => (hm.UP + hm.FORE + 1.6 * (hm.opt.handScale || 1)) * hm.opt.scale;
/** the flight of a Toss from a release point: where it comes down (out) and the velocity it leaves with (vel) */
function launch(hz, from, lanes, out, vel, clip) {
  const Tf = hz.rel - hz.land, I = hz.def, ah = aheadOf(I, hz.land);
  if (hz.locked) out.set(hz.to.x + hz.fw.x * ah, hz.to.y + I.r * TS.k, hz.to.z + hz.fw.z * ah);
  else hz.aimAt(clip, lanes, from, out);
  return vel.set((out.x - from.x) / Tf, (out.y - from.y) / Tf + 4 * hz.arc / Tf, (out.z - from.z) / Tf);
}
/** the prop of a thrown thing in a hand: it copies the hand's transform (so it is carried, and leaves from exactly there) */
export function carry(m, hm, side, item) {
  const a = hm.j.arms[side > 0 ? 0 : 1], hs = hm.opt.handScale || 1; a.hand.updateWorldMatrix(true, false);
  const F = FIST[item];
  if (F) {      // (in the fist: the handle through the curl of the fingers, the thing placed from the fist)
    m.position.set(F.seat[0], F.seat[1], F.seat[2]).applyMatrix4(a.hand.matrixWorld); a.hand.getWorldQuaternion(m.quaternion); m.quaternion.multiply(fistQ(item, side));
    m.position.addScaledVector(_gy.set(0, 1, 0).applyQuaternion(m.quaternion), -F.at * m.scale.y); return;
  }
  m.position.set(0, -1.6 + 0.1 / hs, 0.5 + 0.05 / hs).applyMatrix4(a.hand.matrixWorld); a.hand.getWorldQuaternion(m.quaternion); m.quaternion.multiply(gripQ(item));
}
const _gy = new THREE.Vector3();
/** a throw's body (before apply): bending to the thing, the cock, the fling and its follow-through. s = +1 for the right arm */
export function throwBody(p, tti, grab, s) {
  const rk = grab ? bump(tti, T_GRIP - 0.08, T_REACH, 0.12, 0.14) : 0;
  const ck = bump(tti, T_COCK - 0.05, grab ? T_LIFT : T_FCOCK, 0.08, 0.1);
  const go = bump(tti, T_FOLLOW - 0.12, T_COCK - 0.02, 0.12, 0.07);
  HP.reachDown(p, rk, s); HP.fling(p, ck, go, s);
  return Math.max(rk, ck, go);
}

// ------------------------------------------------------------------------------------------------ a thing really thrown
// Until it is let go the prop is the performance's (lying on the table, or in a hand); from the release frame it is a
// ThrowHazard that flies from exactly where it was: 'lob' = a parabola (apex `arc` above the chord: he throws too high),
// tumbling; 'skid' = shoved along the table top, spinning to rest across the lanes.
export class Toss extends ThrowHazard {
  constructor(game, o) { super(game, { lockAt: REL, lowTele: REL, land: REL - FLIGHT, slowScale: 0.6, markerSize: [3.4, 4.6], lead: 90, ...o }); this.mode = 'lob'; this.arc = 6; this.rest = V(); this.spin = 1; }
  /** where it will come down if it were let go for these lanes (out), and the launch direction from `from` (dir, unit) */
  aimAt(clip, lanes, from, out, dir) {
    const f = clip.path.at(this.sHit, _f), n = lanes.length || 1; let lat = 0; for (const l of lanes) lat += l; lat = lat / n * L.lane; if (n === 2) lat += Math.sign(lat) * 0.3;
    const ah = aheadOf(this.def, this.land), Tf = this.rel - this.land;
    out.set(f.x + f.rx * lat + f.fx * ah, f.y + this.def.r * TS.k, f.z + f.rz * lat + f.fz * ah);
    if (dir) dir.set((out.x - from.x) / Tf, (out.y - from.y) / Tf + 4 * this.arc / Tf, (out.z - from.z) / Tf).normalize();
    return out;
  }
  onLock(game, clip) {
    const f = clip.path.at(this.sHit, _f), n = this.lanes.length; let lat = 0; for (const l of this.lanes) lat += l; lat = lat / n * L.lane; if (n === 2) lat += Math.sign(lat) * 0.3;
    this.to.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); this.fw.set(f.fx, 0, f.fz); this.yaw = f.heading;
    this.from.copy(this.source()); this.side.copy(this.to).sub(this.from); this.along = this.side.x * f.fx + this.side.z * f.fz; this.side.addScaledVector(this.fw, -this.along).setY(0);
    this.mesh.visible = true; this.landed = false; this.q0 = this.mesh.rotation.y;
    if (this.mode === 'skid') { game.audio?.sfx('clatter'); game.audio?.sfx('thud', 0.7); game.director.shake(0.14); } else { game.audio?.sfx(this.mode === 'pop' ? 'pot' : 'throw'); game.audio?.sfx('whoosh'); }
  }
  /** in the air (or sliding): tti from REL down to LAND */
  fly(tti, m) {
    const I = this.def, Tf = this.rel - this.land, u = clamp((this.rel - tti) / Tf), ah = aheadOf(I, this.land), to = this.to, fw = this.fw, fr = this.from;
    const lx = to.x + fw.x * ah, lz = to.z + fw.z * ah, ly = to.y + I.r * TS.k;
    if (this.mode === 'skid') {
      // shoved: it shoots out from under his hand, slows, and spins round to lie across the runway
      const e = ease.outCubic(u), hop = Math.sin(Math.PI * clamp(u / 0.35));
      m.position.set(lerp(fr.x, lx, e), lerp(fr.y, ly, e) + 0.9 * hop, lerp(fr.z, lz, e));
      m.rotation.set(0.25 * hop, this.yaw - (1 - e) * (Math.PI / 2 + TAU), 0);
      return;
    }
    // thrown: constant drift, a true parabola, end over end - squared up as it comes down
    m.position.set(lerp(fr.x, lx, u), lerp(fr.y, ly, u) + 4 * this.arc * u * (1 - u), lerp(fr.z, lz, u));
    const k = 1 - u; m.rotation.set(I.act === 'coin' ? 0.4 * u + 2.2 * k : 0.6 * Math.sin(u * 7) * k, this.yaw + k * (I.act === 'coin' ? 14 : 3.1) * this.spin, k * TAU * Math.max(1, I.tumble) * 1.25 * this.spin);
  }
}


// ------------------------------------------------------------------------------------------------ the panic
export function buildPanic(game, X) {
  const { chef, PT, SP, T, X_LAND, X_SHOCK, XC, ZC, POT, END_T, crowd, quietCrowd, bowl } = X;
  const h = chef.h, mouse = game.mouse, dir = game.director, scene = game.scene;
  // (THE GRIP: what he holds is held by his HANDS - the light meshes have none, and with them the thing hung at the end of a bare
  // forearm as the rat came up onto the table. While the lens is anywhere near his table he keeps his full meshes.)
  { const lod = h.setLod.bind(h), cp = game.app.camera.position; h.setLod = (lo) => lod(lo && Math.hypot(h.root.position.x - cp.x, h.root.position.z - cp.z) > 95 * (game.lodDist || 44) / 44); }      // (with the quality tier, as the cast's own cut-off: 95 / 73 / 52)
  const TAU0 = (X_SHOCK - X_LAND) / SP, xOf = (s) => X_SHOCK + s;      // (tau at the table clip's start)
  const U_END = TAU0 + END_T / SP;                                    // (tau as the rat reaches the bowl)
  const XSTOP = 50, EDGE = L.A.z1;
  for (const k in THROWN) gripQ(k);

  // ---- the script of this run (rolled in reroll): which accidents, with what, his stumbles, his noise
  const RUN = { seed: 3.1, trips: [], hunt: 'MALEDETTO!', scream: 'TOPO!!!', oops: 'OPS!', pick: '', crash: false };
  // (round 1: TWO things on the table, not three - the moves 1.5-1.8 s apart, not ~1.1. The first is let go as he screams, as
  // before - its mark 0.4 s further on, for the earlier release; the second is the chef's own panic or a cook's, in turn)
  const SBASE = [19, 53], GAP = 1.5 * SP, GAPV = 0.3 * SP;      // (round 3: the first mark back 0.4 s with the release, so it still leaves his hand as he screams)
  const SL = SBASE.map((s, i) => ({ i, kind: i === 0 ? 'fright' : i === 1 ? 'grab' : 'bump', side: -1, tti: 99, rest: V(), restYaw: 0, held: false, hz: null }));
  for (const S of SL) { S.hz = new Toss(game, { sHit: SBASE[S.i], items: ['ladle'], source: () => S.hz.mesh.position }); S.hz.slot = S; }
  const hazards = SL.map((S) => S.hz);      // (+ the cook's Smash: below)

  // ---- where he is: a man's length and more ahead of the rat (beside the lens' line: any nearer and he is out of the
  // picture), backing off along the table; he hitches where he grabs or shoves, and the end of the table stops him
  // (a whole figure ahead of the lens' line: ~22 ahead of the rat he and his face are well inside the portrait frame)
  const gap0 = (xr) => 24 - 4.5 * smooth(xr / 40);
  // trips: {x, a} = a hitch (he loses a step there); {x0, x1, a, R} = a PLANT: to throw he stops (nearly) between x0 and x1
  // - the gap shrinks as fast as the rat comes on - then he scrambles back over the next R
  const gap = (xr) => {
    let g = gap0(xr);
    for (const tr of RUN.trips) g -= tr.x1 !== undefined ? tr.a * (sp(xr - tr.x0, 0.8) - sp(xr - tr.x1, 0.8)) / (tr.x1 - tr.x0) * (1 - smooth((xr - tr.x1) / tr.R)) : tr.a * bump(xr, tr.x - 7, tr.x + 2, 6, 7);
    return g;
  };
  const clampX = (free) => XSTOP - sp(XSTOP - (XC + sp(free - XC, 3)), 2.2);
  const chefX = (xr) => clampX(xr + gap(xr)), envX = (xr) => clampX(xr + gap0(xr));
  const lean = V(XC, 0, ZC);                 // where the lens leans to (the smooth envelope, not his stumbles: the lanes must not shake)

  // ---- the cook he backs into (only in the runs whose script has a 'crash'): coming up the aisle with a pot in his arms,
  // eyes on the pot. The chef's back takes him full on: he sits down hard, hugging the pot - and its lid is off and away.
  const ck = game.cast.cookB(); scene.add(ck.root); ck.root.visible = false;
  const potM = mesh((b) => PR.pot(b, 0, 0, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9, inside: 0x9c2a14 })); ck.hold(-1, potM, [0, -2.4, 2.2], [0, 0, 0]);
  const CK = { said: false, cx: 0 };
  const cookAct = (S, g, dt, t, u) => {
    const p = ck.pose, r = ck.root, tti = S.tti, hz = S.hz;
    const hit = clamp((REL + 0.04 - tti) / 0.4), e = ease.outCubic(hit), walk = Math.max(0, tti - REL - 0.04), x = CK.cx + 5.5 * Math.min(walk, 4) + 2.6 * e, sag = smooth((hit - 0.5) / 0.5);
    r.position.set(x, 0, EDGE + 3.0 + 0.3 * e); r.visible = u > 0.5 && mouse.root.position.x < x - 4;      // (gone as the rat comes abreast: nobody, and no pot, swells at the side of the lens)
    HP.stand(p, t); if (walk > 0) HP.walk(p, x * TAU / 9, 0.85 * clamp(walk * 5), 0);
    p.aRp = 1.05; p.aRe = 1.25; p.aRa = 0.15; p.aLp = 1.0; p.aLe = 1.3; p.aLa = 0.15; p.headP += 0.32; p.lookY = -0.4; p.gripL = p.gripR = 1;      // arms round the pot, eyes on it
    const see = bump(tti, REL - 0.05, REL + 0.4, 0.08, 0.16);                    // he looks up: too late
    if (see > 0.01) { p.headP -= 0.5 * see; p.lookY = 0.2; p.eye = lerp(p.eye, 1.65, see); p.brow = -0.8 * see; p.mouth = 0.9 * see; p.lean -= 0.12 * see; }
    if (hit > 0) {
      // knocked back against the table's edge, hugging his pot (its lid is off and away); a foot comes off the floor; then he hangs there, staring after the rat
      p.bend += 0.22 * e - 0.08 * sag; p.lean -= 0.1 * e; p.y -= 1.1 * e; p.aRp = lerp(p.aRp, 1.0, e); p.aLp = lerp(p.aLp, 1.05, e); p.aRe = lerp(p.aRe, 1.35, e); p.aLe = lerp(p.aLe, 1.4, e);      // (the pot comes down on the table's edge, no further: the runway stays clear)
      p.lRp += 0.45 * Math.sin(Math.PI * hit); p.lRk += 0.7 * Math.sin(Math.PI * hit); p.lLk += 0.25 * e; p.headP -= 0.35 * e; p.eye = 1.7; p.brow = -0.9; p.mouth = 1.1 - 0.5 * sag; lookAt(ck, mouse.root.position, 0.7 * sag);
    }
    ck.apply(dt);
    if (!hz.locked) { potM.updateWorldMatrix(true, false); _a.setFromMatrixPosition(potM.matrixWorld); hz.mesh.visible = r.visible; hz.mesh.position.set(_a.x, _a.y + 2.8, _a.z); hz.mesh.rotation.set(0, 0, 0); }
    if (g.state === 'play' && !CK.said && tti < REL + 0.02 && tti > REL - 0.3) { CK.said = true; speak(g, ck, 'cook', RUN.oops, 0.75); g.audio?.sfx('thud'); g.audio?.sfx('plates', 0.6); dir.shake(0.2); g.fx.stars(r.position.x, 20, r.position.z, 5); }
    if (tti > REL + 0.4) CK.said = false;
  };

  // ---- THE COOKS ACROSS THE TABLE (the owner: "the other cooks should also panic and try to finish off the rat"). On the
  // north side, where the brigade works, one cook takes a slot in the panic each run: either she flings what is in her hand
  // (a tomato, an onion: the same short frightened throw as the chef's, the same real release) or he - he was holding his
  // rolling pin - brings it up over his head and down on the rat's lane (Smash: the pin goes up a second before it lands,
  // the shadow shows where, it covers exactly the lanes it lies across and never all three). Each is in the picture for the
  // cause: he stands a little ahead of where it comes down, and the lens leans to him for his beat (cookLean).
  const NZ = L.A.z0 - 4.0;                                                     // (where the brigade stands on that side)
  const cT = game.cast.cookD(); scene.add(cT.root); cT.root.visible = false;    // the woman cook with the tomatoes
  const cS = game.cast.handA(); scene.add(cS.root); cS.root.visible = false;    // the big kitchen hand with the rolling pin
  cT.tag = 'thrower'; cS.tag = 'smasher';      // (for the witness tools)
  const pinM = mesh((b) => PR.rollingPin(b, { len: 3.0, r: 0.5 })); pinM.scale.setScalar(TS.k); pinM.visible = false; scene.add(pinM);
  const PIN_GRIP = 2.08 * TS.k, PIN_END = 4.74 * TS.k, PIN_HIT = 6.6;      // (held by one handle: from the fist to the barrel's middle / to its far end / to where it strikes: near the tip, so it reaches no further than the lane it is brought down on)
  const SM = new Smash(game, { sHit: 40, lockAt: REL, tele: REL, reach: [-1, 0], covers: (l) => (l === 0 ? [0, -1] : [l]) }); SM.off = true;      // (the lane set as the pin goes up: 1.4 s ahead)      // (lane 0: the pin lies across it and the near lane; the far lane is always free)
  const CO = { tx: 0, sx: 0, tSaid: false, sSaid: 0, ph: 0 };
  const _U = V(), _Hh = V(), _pd = V(), _tg = V(), _X1 = V(1, 0, 0);
  const lensHide = (hm, tti) => {      // (once his beat is over, a cook the lens is coming up to would be a giant cut by the frame's edge: gone)
    const cp = game.app.camera.position, r = hm.root.position; if (!hm.root.visible) return;
    game.app.camera.getWorldDirection(_d); _d.y = 0; _d.normalize(); const al = (r.x - cp.x) * _d.x + (r.z - cp.z) * _d.z;
    if (al < (tti < -0.2 ? 20 : 11)) hm.root.visible = false;
  };
  /** she: at the table's edge with a tomato in her hand ... sees it coming, flinches - and throws */
  const throwerAct = (S, g, dt, t, u) => {
    const p = cT.pose, r = cT.root, tti = S.tti, hz = S.hz, mp = mouse.root.position;
    r.visible = u > 0.3 && tti > -0.9; if (!r.visible) { if (!hz.locked) hz.mesh.visible = false; return; }
    r.position.set(CO.tx, 0, NZ); const f = PT.at(hz.sHit, _f);
    const yaw = Math.atan2(mp.x - CO.tx, mp.z - NZ); let dy = wrap(yaw - r.rotation.y); r.rotation.set(0, r.rotation.y + dy * (1 - Math.exp(-8 * dt)), 0);
    HP.stand(p, t + 3.1);
    const see = smooth((REL + 1.0 - tti) / 0.12), jolt = see * Math.exp(-Math.max(0, REL + 1.0 - tti) * 6), after = smooth((T_BACK + 0.1 - tti) / 0.3);
    // at work: sorting tomatoes at the edge, the one in her left hand at her waist (the hand on the runway's side), the right at the table
    p.bend += 0.12 * (1 - see); p.headP += 0.3 * (1 - see); p.lookY = -0.3 * (1 - see); p.aLp = 0.55; p.aLe = 1.1; p.aLa = 0.12; p.aRp = 0.7; p.aRe = 0.6; p.aRa = 0.1; p.gripL = 1;
    if (see > 0) { lookAt(cT, mp, 0.9 * see); HP.flinch(cT.pose, t, see * (1 - after) * 0.7, jolt, 2.7); p.mouth = Math.max(p.mouth, 0.7 * see); }
    if (tti < T_FCOCK + 0.15 && tti > T_BACK - 0.15) throwBody(p, tti, false, -1);
    if (after > 0) HP.guard(p, t, after, 4.4, 0.7);
    p.gripL = tti > REL ? 1 : p.gripL;
    cT.ikOff(1); cT.ikOff(-1); cT.apply(dt);
    const held = throwArm(game, CLIP, S, cT, tti, false, DBG, dt);
    if (!hz.locked && !hz.off) { hz.mesh.visible = true; if (held) carry(hz.mesh, cT, S.side, hz.item); else hz.mesh.visible = false; }
    if (g.state === 'play' && !CO.tSaid && tti < REL - 0.15 && tti > REL - 0.5) { CO.tSaid = true; shout(g, cT, 'woman', RUN.cookLine, 0.75); }      // (once it has left her hand: a bubble over her while she throws would hide the throw)
    if (tti > REL + 0.2) CO.tSaid = false;      // (a rewind to before it: she says it again)
    lensHide(cT, tti);
  };
  /** he: his rolling pin on his shoulder ... sees it, raises the pin over his head and brings it down on the rat's lane */
  const smasherAct = (S, g, dt, t, u) => {
    const p = cS.pose, r = cS.root, tti = S.tti, mp = mouse.root.position;
    r.visible = u > 0.3 && tti > -0.9; pinM.visible = r.visible; if (!r.visible) return;
    r.position.set(CO.sx, 0, NZ);
    // where the pin comes down: on the lane the rat is in (before it is set), then where it was set
    if (SM.locked) _tg.copy(SM.target); else { const f = PT.at(SM.sHit, _f), l = SM.pickLanes(game.player.lane)[0] * L.lane; _tg.set(f.x + f.rx * l, f.y, f.z + f.rz * l); }
    _tg.y = T + 0.5 * TS.k;
    const see = smooth((REL + 1.0 - tti) / 0.15), up = smooth((REL + 0.22 - tti) / 0.26), down = ease.inQuad(clamp((0.22 - tti) / 0.22)), lift = smooth((-0.32 - tti) / 0.45);      // (the pin up over his head 1.4 s ahead and held there, following the rat; the blow itself as quick as ever)
    const yaw = Math.atan2(lerp(mp.x, _tg.x, up) - CO.sx, lerp(mp.z, _tg.z, up) - NZ); let dy = wrap(yaw - r.rotation.y); r.rotation.set(0, r.rotation.y + dy * (1 - Math.exp(-8 * dt)), 0);
    HP.stand(p, t + 1.3);
    p.headY += 0.25 * Math.sin(t * 0.7) * (1 - see); p.aRp = 0.35; p.aRe = 0.5; p.aRa = 0.15;
    if (see > 0) { lookAt(cS, mp, 0.9 * see * (1 - 0.5 * down)); p.brow = lerp(p.brow, 0.9, see); p.eye = lerp(p.eye, 1.4, see); p.mouth = Math.max(p.mouth, 0.4 * see); }
    HP.smash(p, up * (1 - down), down * (1 - lift), -1);
    p.aRp = lerp(p.aRp, 0.75, up); p.aRe = lerp(p.aRe, 0.7, up); p.aRa = lerp(p.aRa, 0.55, up);      // (the free hand out in front, for balance)
    p.gripL = 1;
    cS.ikOff(1); cS.ikOff(-1); cS.apply(dt);
    // the arm and the pin, in the plane through his shoulder and where it comes down (U up, H towards it)
    armFrame(cS, 1); const A = armLen(cS);      // (the pin in his left hand: the one on the runway's side, inside the frame)
    _U.set(0, 1, 0); _Hh.set(_tg.x - _sh.x, 0, _tg.z - _sh.z); const hDist = _Hh.length(); _Hh.divideScalar(hDist || 1);
    const at = (phi, rr, out) => out.copy(_sh).addScaledVector(_U, Math.cos(phi) * rr).addScaledVector(_Hh, Math.sin(phi) * rr);
    // rest: the hand at his chest, the pin up over his shoulder; raised: the hand over his head, the pin tipped back a little;
    // the blow: the strike point on the lane (the pin a little below the level), the hand where that puts it
    const psiHit = 1.75, hx = hDist - PIN_HIT * Math.sin(psiHit), hy = (_tg.y - _sh.y) - PIN_HIT * Math.cos(psiHit);
    const phiHit = Math.atan2(hx, hy), rrHit = Math.min(Math.hypot(hx, hy), 0.97 * A);
    const pump = up * (1 - down) * Math.sin(t * 8.5);      // (held up there, it twitches as he follows the rat with it)
    let phi = lerp(2.3, -0.12, up) + 0.07 * pump, rr = lerp(0.5 * A, 0.82 * A, up), psi = lerp(-0.35, -0.55, up) + 0.12 * pump;
    if (down > 0) { phi = lerp(phi, phiHit, down); rr = lerp(rr, rrHit, down); psi = lerp(psi, psiHit, down); }
    if (lift > 0) { phi = lerp(phi, 0.9, lift); rr = lerp(rr, 0.6 * A, lift); psi = lerp(psi, -0.2, lift); }
    at(phi, rr, _a); if (up < 0.01) { _a.addScaledVector(_Fw, 0.3 * A); _a.y -= 0.1 * A; }
    _c.copy(_sh).addScaledVector(_Lb, 6).addScaledVector(_Hh, 3); _c.y -= 2;
    cS.reach(1, _a, _c);
    // the pin: from the fist, along psi
    cS.handPos(1, _H); _pd.copy(_U).multiplyScalar(Math.cos(psi)).addScaledVector(_Hh, Math.sin(psi)).normalize();
    pinM.position.copy(_H).addScaledVector(_pd, PIN_GRIP); pinM.quaternion.setFromUnitVectors(_X1, _pd);
    if (DBG && tti <= 0 && !CO.pinLogged) { CO.pinLogged = true; const f = PT.at(SM.sHit, _f), lat = (q) => (q.x - f.x) * f.rx + (q.z - f.z) * f.rz; _b.copy(_H).addScaledVector(_pd, PIN_END); console.log(`P PIN lanes=${SM.lanes} target=${(lat(_tg) / L.lane).toFixed(2)} fist=${(lat(_H) / L.lane).toFixed(2)} tip=${(lat(_b) / L.lane).toFixed(2)} tipY=${(_b.y - T).toFixed(2)} (lanes, in lane widths)`); }
    if (tti > 0.5) CO.pinLogged = false;
    if (g.state === 'play') {
      if (CO.sSaid === 0 && tti < REL + 0.12 && tti > REL - 0.2) { CO.sSaid = 1; shout(g, cS, 'handA', RUN.cookLine, 0.85, -8); }      // (as the pin goes up - the bubble at his chest, so it never hides the pin over his head)
      if (tti > REL + 0.4) CO.sSaid = 0;      // (a rewind to before it: he says it again)
    }
    lensHide(cS, tti); pinM.visible = cS.root.visible;
  };
  /** how much the lens should lean to a cook (0..1): in place before his cause (the pin going up, the throw) and back on the
   *  chef before the chef's own next cause - which comes ~1.1 s later; what the cook let fly lands beside the rat, in frame anyway */
  const cookLean = (s) => { let w = 0; for (const S of SL) if (S.kind === 'throw' || S.kind === 'smash') { const tti = (S.hz.sHit - s) / SP; w = Math.max(w, smooth((REL + 0.7 - tti) / 0.3) * (1 - smooth((0.1 - tti) / 0.4))); } return w; };      // (held until it comes down: his is the last thing on the table, the chef's next is the bowl)

  // ---- per frame
  const CS = { ph: 0, x: XC, z: ZC, said: 0, dt: 1 / 60 }, DBG = !!game.app.params?.has('chefdbg');
  const LEGK = ['lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa'], _pr = {}; HP.stand(_pr, 0);
  const n1 = (t, k) => noise1(t + RUN.seed * (k + 1) * 7.3);
  const CLIP = { path: PT };
  /** the shove: down beside the thing at the table's edge, onto its near side, and through it - it skids off across the runway */
  const shoveArm = (S, tti) => {
    const k = bump(tti, REL - 0.42, REL + 0.42, 0.12, 0.22);
    if (k <= 0.01) return;
    h.handPos(S.side, _free); armFrame(h, S.side);
    const push = ease.outCubic(clamp((REL + 0.03 - tti) / 0.13)), over = 1 - smooth((REL + 0.32 - tti) / 0.24);
    _a.set(S.rest.x - 0.4, T + 1.1 + 2.6 * over, S.rest.z + 1.8 - 3.4 * push); _a.lerp(_free, 1 - k);
    _c.copy(_sh).addScaledVector(_Lb, 6).addScaledVector(_Fw, 3.5);      // (the elbow out to the side and forward, as you lean on a hand)
    h.reach(S.side, _a, _c);
  };
  /** the end of the table: the right hand goes up in front of him (the cause) and comes down flat on the bowl's near rim */
  const swatArm = (u) => {
    const w = bump(u, U_END - 0.38, U_END + 0.16, 0.08, 0.06); if (w <= 0.001 || !bowl) return;
    h.handPos(-1, _free); armFrame(h, -1);
    const c = bowl.position; _dh.set(h.root.position.x - c.x, 0, h.root.position.z - c.z).normalize();
    _b.set(c.x + _dh.x * 3.0, T + 2.9, c.z + _dh.z * 3.0);                    // the near rim
    _d.copy(_b).addScaledVector(_dh, 2.4); _d.y += 6.4;                       // over it, in front of him, at his chin
    const up = smooth((u - (U_END - 0.38)) / 0.26), dn = ease.inQuad(clamp((u - (U_END - 0.06)) / 0.12)), out = smooth((u - (U_END + 0.1)) / 0.06);
    _a.lerpVectors(_free, _d, up).lerp(_b, dn).lerp(_free, out);
    _c.copy(_sh).addScaledVector(_Lb, 5).addScaledVector(_Fw, 2); _c.y -= 3.5;
    h.reach(-1, _a, _c);
  };

  /** every frame while the rat is on the way / on the table. t: the film's clock, u: seconds since he landed (tau), xr: the rat's x */
  const perform = (g, dt, t, u, xr) => {
    const p = h.pose, r = h.root, mp = mouse.root.position, s = xr - X_SHOCK;
    chef.mode = 'cine'; chef.script = null; if (chef.holding) chef.show(null); if (h.gripHold) h.gripHold.gripL = h.gripHold.gripR = 0;
    for (const S of SL) S.tti = (S.hz.sHit - s) / SP;
    HP.stand(p, t);
    let x = XC, z = ZC, yawWant = Math.PI, stir = 1; const S0 = SL[0];
    // at work: stirring the pot with his right hand (what is in it will be the first thing to fly), the left calling the order
    const bark = smooth(Math.sin(t * 0.8) * 3 - 1.5);
    p.bend = 0.16; p.headP += 0.22; p.lookY = -0.3; p.aLp = 0.35 + 0.75 * bark + 0.15 * Math.sin(t * 11) * bark; p.aLe = 0.6 + 0.6 * bark; p.aLa = 0.25; HP.shout(p, t, 0.7 * bark);
    p.gripR = 1; p.gripL = 0.25;
    const slap = ease.inQuad(clamp((u - (U_END - 0.06)) / 0.12)), raise = smooth((u - (U_END - 0.38)) / 0.26);
    if (u > -0.2) {
      const glance = bump(u, 0.02, 0.26, 0.06, 0.08), snap = smooth((u - 0.42) / 0.07), scream = bump(u, 0.6, 1.0, 0.05, 0.2), panic = smooth((u - 0.78) / 0.3);
      if (glance > 0.01) { lookAt(h, mp, 0.8 * glance); p.headP -= 0.2 * glance; }
      if (snap > 0) {
        // THE DOUBLE-TAKE: a flinch - the head jerks back, up off his heels, eyes like plates, both hands snatched up in
        // front of his chest (the ladle in the right)
        stir = 1 - snap; lookAt(h, mp, snap); const jolt = Math.exp(-Math.max(0, u - 0.42) * 7) * snap;
        p.bend = lerp(p.bend, 0.04, snap); HP.flinch(p, u, snap * (1 - panic), jolt, RUN.seed);
      }
      if (scream > 0.01) {
        // the scream: the chin out, the hands shaking up at his face
        p.mouth = lerp(p.mouth, 1.25, scream); p.headP -= 0.12 * scream; p.headR += 0.07 * Math.sin(t * 30) * scream; p.eye = lerp(p.eye, 1.75, scream);
        p.aRe += 0.12 * Math.sin(t * 26) * scream; p.aLe += 0.12 * Math.sin(t * 23 + 1) * scream; p.aLp += 0.12 * scream; p.aRp += 0.08 * scream;
      }
      if (panic > 0) {
        // PANIC. Where: backing off along the table ahead of the rat, two steps out into the aisle after the fright; a grab
        // or a shove brings him back against the table's edge
        x = chefX(xr); lean.set(envX(xr), 0, ZC + 0.8);
        let zo = 0.8 * panic + 2.2 * smooth((u - 0.86) / 0.4) * (1 - smooth((u - 1.6) / 0.9)) + 0.9 * n1(u * 0.55, 1) * smooth((u - 1.6) / 0.5);
        for (const S of SL) if (S.kind === 'grab') zo -= 2.3 * bump(S.tti, T_GRIP - 0.25, T_REACH + 0.1, 0.2, 0.25) * (zo > 0 ? 1 : 0.5); else if (S.kind === 'bump') zo -= 3.2 * bump(S.tti, REL - 0.25, REL + 0.25, 0.2, 0.16); else if (S.kind === 'crash') zo += 1.6 * bump(S.tti, REL + 0.12, REL + 1.0, 0.3, 0.14) - 1.2 * bump(S.tti, REL - 0.14, REL + 0.08, 0.1, 0.1) + 2.6 * bump(S.tti, REL - 1.0, REL - 0.14, 0.16, 0.35);      // (out round the cook's pot ... into him ... and off him on the aisle side, never through him)
        const endK = smooth((u - U_END + 0.5) / 0.4); zo = lerp(zo, 0.8, endK);      // (the end of the table: where the bowl is waiting)
        zo = -1.0 + sp(zo + 1.0, 0.3); z = ZC + zo;      // (his belly stops at the table's edge)
        yawWant = Math.atan2(mp.x - x, mp.z - z) + 0.15 * n1(u * 0.8, 2) * (1 - endK);
        // ... and to throw he turns to face what he throws at, about halfway (it lies off to his side: he backs off beside it)
        let sq = 0;
        for (const S of SL) if (S.kind === 'grab' || S.kind === 'fright') {
          const w = 0.5 * bump(S.tti, T_FOLLOW - 0.1, S.kind === 'grab' ? T_LIFT : T_FCOCK + 0.06, 0.16, 0.14); sq = Math.max(sq, 2 * w);
          if (w > 0.005) { const f = PT.at(S.hz.sHit, _f), lat = (S.hz.locked ? S.hz.lanes[0] : game.player.lane) * L.lane; yawWant += wrap(Math.atan2(f.x + f.rx * lat - x, f.z + f.rz * lat - z) - yawWant) * w; }
        }
        // legs: stepping backwards (a walk played backwards) over the ground he really covers
        const dx = x - CS.x, dz = z - CS.z, dd = Math.hypot(dx, dz); CS.ph -= dd * TAU / 12.5;      // (short quick steps: one stride ~ 40 cm)
        const run = dt > 1e-5 ? clamp(dd / dt / 15) : 0;
        HP.walk(_pr, CS.ph, 0.72 * run, 0); const lk = panic * clamp(run * 3); for (const k of LEGK) p[k] = lerp(p[k], _pr[k], lk);
        p.y += (_pr.y + 0.1) * lk; p.lLs += 0.06 * panic; p.lRs += 0.06 * panic;
        // ... and where he cannot get away (the end of the table): his weight shifting from foot to foot, a heel coming up
        const still = panic * (1 - clamp(run * 3)), wp = Math.sin(u * 5.3 + 2 * n1(u * 0.7, 13));
        p.lLk += 0.16 * still * Math.max(0, wp); p.lRk += 0.16 * still * Math.max(0, -wp); p.lLa += 0.1 * still * Math.max(0, wp); p.tilt += 0.03 * wp * still;
        // the trunk: upright and drawn back from the thing - never wrung, never folded
        const sway = n1(u * 1.1, 3), sway2 = n1(u * 1.7, 4);
        p.lean -= 0.06 * panic; p.bend += 0.03 * sway2 * panic; p.tilt += 0.03 * sway * panic; p.side += 0.03 * sway2 * panic; p.twist += 0.05 * sway * panic; p.headP -= 0.08 * panic;
        // the hands: up between him and it, higher as it comes closer (HP.guard: in front of the chest, never still)
        const near = clamp(1 - (x - xr - 8) / 10);
        HP.guard(p, u, panic, RUN.seed, clamp(0.15 + 0.4 * near + 0.15 * n1(u * 0.7, 6)));
        // the head: on the rat - and a quick glance over his shoulder at where he is backing to (the head turns, not the trunk)
        const back = smooth((n1(u * 0.9, 9) - 0.3) / 0.2) * panic * (1 - endK);
        lookAt(h, mp, 0.85 * panic * (1 - 0.7 * back) * (1 - 0.65 * sq));      // (as he throws, his eyes are on where it goes, not wrung round to the rat) p.headY += 0.85 * back * Math.sign(n1(u * 0.2, 10) + 0.3); p.lookX = 0.5 * n1(u * 2.2, 11);
        p.mouth = Math.max(p.mouth, 0.45 + 0.4 * Math.abs(n1(u * 5, 12))); p.eye = 1.6; p.brow = -0.8 + 0.2 * n1(u * 2.3, 7); p.headR += 0.05 * n1(u * 3.7, 8);
        for (const S of SL) {
          if (S.kind === 'grab' || S.kind === 'fright') { if (S.tti < (S.kind === 'grab' ? T_REACH : T_FCOCK) + 0.15 && S.tti > T_BACK - 0.15) throwBody(p, S.tti, S.kind === 'grab', -S.side); }
          else if (S.kind === 'crash') {
            // his back meets the cook: pitched forward off him, both hands out in front for balance - and a look over his shoulder at what he hit
            const k = bump(S.tti, REL - 0.4, REL + 0.04, 0.05, 0.25), ov = bump(S.tti, REL - 0.6, REL - 0.1, 0.1, 0.2);
            p.lean += 0.2 * k; p.bend += 0.1 * k; p.y -= 0.6 * k; p.lLp += 0.25 * k; p.lLk += 0.3 * k;
            p.aLp = lerp(p.aLp, 1.3, k); p.aRp = lerp(p.aRp, 1.35, k); p.aLe = lerp(p.aLe, 0.55, k); p.aRe = lerp(p.aRe, 0.5, k); p.aLa = lerp(p.aLa, 0.45, k); p.aRa = lerp(p.aRa, 0.45, k);
            p.headY += 1.0 * ov; p.twist += 0.12 * ov; p.mouth = Math.max(p.mouth, ov); p.eye = lerp(p.eye, 1.8, ov);
          } else if (S.kind === 'bump') {
            // the shove: a step in to the table's edge and his right hand shoves the thing off it at the rat, the left still up
            const k = bump(S.tti, REL - 0.3, REL + 0.36, 0.12, 0.2);
            p.lean += 0.12 * k; p.bend += 0.14 * k; p.y -= 0.7 * k; p.lLp += 0.22 * k; p.lLk += 0.3 * k; p.lRk += 0.2 * k; p.twist += 0.06 * k; p.headP += 0.08 * k;
            p.eye = lerp(p.eye, 1.7, k); p.mouth = Math.max(p.mouth, 0.9 * k); p.brow = lerp(p.brow, 0.3, k);
          }
        }
        // the end: the right hand goes up in front of him ... and comes down on the bowl's rim (the arm itself: swatArm)
        if (raise > 0) { p.lean -= 0.04 * raise * (1 - slap); p.brow = lerp(p.brow, 0.4, raise); p.mouth = Math.max(p.mouth, 0.8 * raise); swatPose(p, slap); }
      }
    }
    // the fingers: shut on what he holds, splayed otherwise
    if (!S0.hz.locked && S0.tti > REL) p.gripR = 1;
    for (const S of SL) if (S.kind === 'grab') { const gk = smooth((T_GRIP + 0.1 - S.tti) / 0.1) * (1 - smooth((REL + 0.02 - S.tti) / 0.05)); if (gk > 0.01) p[S.side > 0 ? 'gripL' : 'gripR'] = Math.max(p[S.side > 0 ? 'gripL' : 'gripR'], gk); }
    // turn (quick, panicky) and place
    let dy = yawWant - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.set(0, r.rotation.y + dy * (1 - Math.exp(-12 * dt)), 0);
    CS.x = x; CS.z = z; CS.dt = dt; r.position.set(x, 0, z);
    h.ikOff(1); h.ikOff(-1); h.apply(dt);
    // ---- hands and things (IK, after the pose)
    for (const S of SL) {
      const hz = S.hz, m = hz.mesh; let held = false;
      if (S.kind === 'fright') {
        if (stir > 0.02 && x === XC) {
          // stirring (and, as the fright takes him, the hand coming up off the pot into the guard)
          const a = t * 4.2; _b.set(POT.x + Math.cos(a) * 1.0 + 0.2, T + 4.2 + 0.3 * Math.sin(a * 2), POT.z + Math.sin(a) * 0.8 + 0.8);
          if (stir < 1) { h.handPos(-1, _free); _b.lerp(_free, 1 - stir); }
          h.reach(-1, _b, _c.set(XC + 8, 11, ZC - 1)); held = true;
        } else held = throwArm(game, CLIP, S, h, S.tti, false, DBG, dt);
      } else if (S.kind === 'grab') { held = throwArm(game, CLIP, S, h, S.tti, true, DBG, dt); if (DBG && S.ptti > T_GRIP && S.tti <= T_GRIP) console.log('P GRIP gap ' + h.handPos(S.side, _b).distanceTo(S.rest).toFixed(2) + ' item ' + hz.item); S.ptti = S.tti; }
      else if (S.kind === 'bump') shoveArm(S, S.tti);
      if (S.kind === 'crash') { cookAct(S, g, dt, t, u); continue; }
      if (S.kind === 'throw') { throwerAct(S, g, dt, t, u); continue; }
      if (S.kind === 'smash') { smasherAct(S, g, dt, t, u); continue; }
      if (hz.locked || hz.off) continue;
      // not let go yet: it lies where it lay, or it is in the hand
      m.visible = true;
      if (held) {
        carry(m, h, S.side, hz.item);
        // the fingers close on it where it lies: it comes up off the table INTO the palm over the first frames of the lift (no jump)
        if (S.kind === 'grab' && S.tti > T_LIFT - 0.1) { const k = 1 - smooth((T_LIFT - S.tti) / 0.1); m.position.lerp(S.rest, k); m.quaternion.slerp(_q.setFromEuler(_e.set(0, S.restYaw, 0)), k); }
      } else { m.position.copy(S.rest); m.rotation.set(0, S.restYaw, 0); }
    }
    if (u > U_END - 0.42) swatArm(u);
    if (!RUN.crash) ck.root.visible = false;
    if (!SL.some((S) => S.kind === 'throw')) cT.root.visible = false;
    if (!SL.some((S) => S.kind === 'smash')) { cS.root.visible = false; pinM.visible = false; }
    h.handPos(1, chef.hand);
    if (g.state === 'play') {
      if (CS.said === 0 && u > 0.42 && u < 0.6) { CS.said = 1; shout(g, h, 'chef', 'EH?!', 0.75); }
      if (CS.said <= 1 && u > 0.6 && u < 1.0) { CS.said = 2; g.ui.clearBubbles(); shout(g, h, 'chef', RUN.scream, 1.0); g.audio?.sfx('sting'); dir.impact(0.25, 1, 0.1); quietCrowd(false); for (const w of crowd.workers) { w.said = true; w.seenAt = w.t; w.yell = 0.5; } }
      if (CS.said === 2 && u > 0.86 && u < 1.1) { CS.said = 3; g.audio?.sfx('stomp', 0.8); }
      const SC = SL.find((S) => S.i > 0 && CHEF_KINDS.includes(S.kind)) || SL[SL.length - 1], uh = TAU0 + (SC.hz.sHit - 4) / SP; if (CS.said === 3 && u > uh && u < uh + 0.3) { CS.said = 4; shout(g, h, 'chef', RUN.hunt, 0.9); }
      if (CS.said === 4 && u > U_END - 0.36 && u < U_END) { CS.said = 5; shout(g, h, 'chef', 'PRESO!', 0.9); }
    }
    if (u < 0) CS.said = 0;
    { const SC = SL.find((S) => S.i > 0 && CHEF_KINDS.includes(S.kind)) || SL[SL.length - 1], uh = TAU0 + (SC.hz.sHit - 4) / SP; if (u < uh - 0.05 && CS.said > 3) CS.said = 3; if (u < U_END - 0.4 && CS.said > 4) CS.said = 4; }      // (a rewind into the table: the later lines come again)
  };

  /** where the things lie at the start of a run (from the script): at the table's edge, where his hand will be passing */
  const place = () => {
    RUN.trips.length = 0;
    for (const S of SL) {
      const xc = xOf(S.hz.sHit - (S.kind === 'grab' ? T_GRIP : REL) * SP); if (S.kind === 'grab') RUN.trips.push({ x: xc, a: 2.2 }); else if (S.kind === 'bump') RUN.trips.push({ x: xc, a: 3.4 }); else if (S.kind === 'crash') RUN.trips.push({ x: xc + 3, a: 3.2 });
      if (S.kind === 'grab' || S.kind === 'fright') { const x0 = xOf(S.hz.sHit - (T_COCK + 0.1) * SP), x1 = xOf(S.hz.sHit - (T_FOLLOW + 0.02) * SP); RUN.trips.push({ x0, x1, a: 0.75 * (x1 - x0), R: 28 }); }      // (he plants to throw)
    }
    for (const tr of RUN.extra || []) RUN.trips.push(tr);
    for (const S of SL) {
      const hz = S.hz, ry = restY(hz.item);
      if (S.kind === 'grab') { const xc = chefX(xOf(hz.sHit - T_GRIP * SP)); S.rest.set(xc - 2.6, T + ry, EDGE - 1.5); S.restYaw = 0.4; }
      else if (S.kind === 'bump') { const xc = chefX(xOf(hz.sHit - REL * SP)); S.rest.set(xc - 2.2, T + ry, EDGE - 1.9); S.restYaw = 0; }
      else if (S.kind === 'crash') { CK.cx = chefX(xOf(hz.sHit - REL * SP)) + 4.4; S.rest.set(CK.cx, 20, ZC); }
      else if (S.kind === 'throw') CO.tx = xOf(hz.sHit) + 9;      // (she throws back up the table at it: in the picture as she does)
      else if (S.kind === 'smash') { CO.sx = xOf(hz.sHit) + 7.5; SM.sHit = hz.sHit; }      // (he brings it down a little behind him, at a slant)
      else S.rest.set(POT.x, T + 3, POT.z);
    }
  };
  const reroll = (g, dr) => {
    const rng = g.rng, used = new Set(), low = (v, n) => Math.floor(v * 4096) % n;      // (the low bits: neighbouring seeds' first draws run close together)
    // which accidents follow the first fright, and with what (never the same thing twice)
    // after the fright: a cook across the table, then one more thing of his own (the cook always in the middle slot: further
    // down the table the pastry cook works where he would stand - and, from the lens, right in front of anybody beyond her)
    // (round 1: two things, so the second is one of them in turn: a cook's, or the chef's own)
    SL[0].kind = 'fright'; SL[1].kind = ['smash', 'throw', 'grab', 'bump', 'crash'][low(dr[0], 5)];
    SL.forEach((S, i) => {
      const opts = KINDS[S.kind].filter((n) => !used.has(n)), n = opts[low(dr[i * 2] * 7.13 % 1, opts.length)] ?? opts[0]; if (S.kind !== 'smash') used.add(n);
      const cook = S.kind === 'throw' || S.kind === 'smash';      // (a cook's beat comes as early as it may: further down the table she would stand beyond the pastry station - hidden for these runs, story.js - and out of the picture)
      const hz = S.hz; hz.setItem(n); const q = (dr[i * 2 + 1] + 1.2) / 2.4; hz.sHit = i ? SL[i - 1].hz.sHit + GAP + GAPV * q * (cook ? 0.25 : 1) : SBASE[0] - 1 + 2 * q;      // (never clockwork - 1.5 to 1.8 s apart - and the next thing only starts once he is past the last: one decision at a time)
      hz.failCount = 0; hz.off = S.kind === 'smash'; if (hz.off) hz.mesh.visible = false;      // (a smash is the cook's pin, not a thrown thing)
      // (a frightened man's throw: an overhand fling, released a little upwards - not a lob into the rafters)
      hz.mode = S.kind === 'bump' ? 'skid' : S.kind === 'crash' ? 'pop' : 'lob'; hz.arc = S.kind === 'fright' || S.kind === 'throw' ? 5 : S.kind === 'grab' ? 4.6 : S.kind === 'crash' ? 8 : 0; hz.spin = low(dr[i * 2] * 3.7 % 1, 2) ? 1 : -1;
      S.side = S.kind === 'throw' ? 1 : -1;      // (the chef throws with his right, the hand on the runway's side; the cook across the table with her left)
      hz.cause = S.kind === 'grab' ? T_REACH : S.kind === 'bump' ? REL + 0.42 : S.kind === 'crash' ? REL + 0.45 : T_FCOCK;      // (for the tools: from this tti on his doing it is in the picture - the reach, the hand coming up, the shove, the cook walking into him)
    });
    const sm = SL.find((S) => S.kind === 'smash'); SM.off = !sm; if (sm) SM.sHit = sm.hz.sHit; SM.failCount = 0; SM.cause = REL + 0.22;      // (the pin starts up over his head)
    RUN.cookLine = sm ? ['PRENDILO!!!', 'PRENDI QUESTO!', 'ACCHIAPPALO!'][low(Math.abs(dr[5]) * 5.3 % 1, 3)] : ['AAAH! UN TOPO!', 'CHE SCHIFO!', 'PRENDETELO!'][low(Math.abs(dr[5]) * 5.3 % 1, 3)];      // (from the same dice: the traffic's draws do not move)
    RUN.crash = SL.some((S) => S.kind === 'crash'); RUN.oops = rng.pick(['OPS!', 'NO NO NO NO!', 'MAMMA MIA!', 'AIUTO!']);
    RUN.seed = rng() * 50; RUN.hunt = rng.pick(['MALEDETTO!', 'LADRO!', 'IL MIO FORMAGGIO!']);      // (he has seen what is in its teeth: the fright turns)
    RUN.extra = [{ x: xOf(rng.range(24, 30)), a: rng.range(0, 2.4) }, { x: xOf(rng.range(42, 48)), a: rng.range(0, 2.4) }];      // (a trip or two of his own, between the accidents)
    RUN.pick = `chef=${SL.map((S) => S.kind + ':' + (S.kind === 'smash' ? 'pin' : S.hz.item)).join(',')}`;
  };
  const reset = () => { CK.said = false; ck.root.visible = false; CO.tSaid = false; CO.sSaid = 0; cT.root.visible = cS.root.visible = pinM.visible = false; for (const hm of [cT, cS]) { hm.ikOff(1); hm.ikOff(-1); } CS.said = 0; CS.x = XC; CS.z = ZC; CS.ph = 0; h.ikOff(1); h.ikOff(-1); for (const S of SL) S.prevH = null; };
  SL[0].hz.setItem('ladle'); SL[1].hz.setItem('salami'); SL[1].hz.mode = 'skid'; SL[1].kind = 'bump'; place();      // (the table as it lies before the first roll: the title shot)
  hazards.push(SM);
  return { hazards, perform, place, reroll, reset, chefX, envX, lean, RUN, SL, U_END, cookLean, cooks: [cT, cS], aisle: () => CS.z - (ZC + 0.8), cookInRun: () => SL.some((S) => S.kind === 'throw' || S.kind === 'smash') };      // (aisle: how far he is out from the table's edge)
}
