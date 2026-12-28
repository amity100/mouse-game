// THE PANIC ROUND THE LONG TABLE: its rules (the people who act it: film/tablemen.js). What threatens the rat are the things a frightened man does, at irregular moments:
//   'fright'  the chef flings what he was stirring with at it
//   'grab'    he snatches the nearest thing off the table's edge and throws that
//   'bump'    he shoves a salami / rolling pin off the table's edge at it: it skids out across the runway (jump)
//   'crash'   backing up he runs into a cook carrying a pot: the lid flies off onto the table
//   'throw'   the woman across the table throws a tomato, an onion      'smash'   the kitchen hand brings his rolling pin down on its lane
// ... and at the end of the table, nowhere left to go, the chef brings both hands down at it - on the rim of the bowl (chaos.js: the fling).
// REAL THROWS: every thing is its own prop lying in the world (never a mesh switched on in a fist). A hand goes to it, closes on it, carries it (the prop copies the hand's transform), and at the
// release frame the prop is handed to its hazard (Toss), which flies it on a true parabola from exactly where the hand let go - and the hand is passing there at that instant with the velocity the
// thing leaves with. Everything is a function of where the rat is (tau = seconds since he landed on the table; tti = seconds until he reaches a thing's mark) and of a script rolled once per run
// (game.rng): rewinds and check-points agree.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU } from '../engine/util.js';
import { ThrowHazard, THROWN, TS, Smash, aheadOf } from './hazards.js';
import { buildTableMen } from '../film/tablemen.js';
import { speak } from './storypart2.js';
const { C } = PR;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _d = V(), _f = {}, _sp = {};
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

/** the flight of a Toss from a release point: where it comes down (out) and the velocity it leaves with (vel) */
export function launch(hz, from, lanes, out, vel, clip) {
  const Tf = hz.rel - hz.land, I = hz.def, ah = aheadOf(I, hz.land);
  if (hz.locked) out.set(hz.to.x + hz.fw.x * ah, hz.to.y + I.r * TS.k, hz.to.z + hz.fw.z * ah);
  else hz.aimAt(clip, lanes, from, out);
  return vel.set((out.x - from.x) / Tf, (out.y - from.y) / Tf + 4 * hz.arc / Tf, (out.z - from.z) / Tf);
}
/** the prop of a thrown thing in a hand: it copies the hand's transform (so it is carried, and leaves from exactly there) */
export function carry(m, hm, side, item, down = 0, at) {
  const a = hm.j.arms[side > 0 ? 0 : 1], hs = hm.opt.handScale || 1; a.hand.updateWorldMatrix(true, false);
  const F = FIST[item];
  if (F) {      // (in the fist: the handle through the curl of the fingers, the thing placed from the fist)
    m.position.set(F.seat[0], F.seat[1], F.seat[2]).applyMatrix4(a.hand.matrixWorld); a.hand.getWorldQuaternion(m.quaternion); m.quaternion.multiply(fistQ(item, side)); if (down) m.quaternion.multiply(_dq.setFromAxisAngle(_gz, -side * down * (Math.PI - 2 * F.tilt)));      // (down 1: it hangs out of the fist on the little finger's side, as one stirs)
    m.position.addScaledVector(_gy.set(0, 1, 0).applyQuaternion(m.quaternion), -(at ?? F.at) * m.scale.y); return;
  }
  m.position.set(0, -1.6 + 0.1 / hs, 0.5 + 0.05 / hs).applyMatrix4(a.hand.matrixWorld); a.hand.getWorldQuaternion(m.quaternion); m.quaternion.multiply(gripQ(item));
}
const _gy = new THREE.Vector3(), _gz = new THREE.Vector3(0, 0, 1), _dq = new THREE.Quaternion();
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
  // trips: {x, a} = a hitch (he loses a step there: where he reaches for something, or runs into somebody)
  const gap = (xr) => {
    let g = gap0(xr);
    for (const tr of RUN.trips) g -= tr.a * bump(xr, tr.x - 7, tr.x + 2, 6, 7);
    return g;
  };
  const clampX = (free) => XSTOP - sp(XSTOP - (XC + sp(free - XC, 3)), 2.2);
  const chefX = (xr) => clampX(xr + gap(xr)), envX = (xr) => clampX(xr + gap0(xr));
  const lean = V(XC, 0, ZC);                 // where the lens leans to (the smooth envelope, not his stumbles: the lanes must not shake)

  // ---- the cook he backs into (only in the runs whose script has a 'crash'): coming up the aisle with a pot in his arms, eyes on the pot. The chef's back takes him full on - and the pot's lid is off and away
  const ck = game.cast.cookB(); scene.add(ck.root); ck.root.visible = false;
  const potM = mesh((b) => PR.pot(b, 0, 0, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9, inside: 0x9c2a14 })); scene.add(potM); potM.visible = false;
  const CK = { said: false, cx: 0 };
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
  const SM = new Smash(game, { sHit: 40, lockAt: REL, tele: REL, reach: [-1, 0], covers: (l) => (l === 0 ? [0, -1] : [l]) }); SM.off = true;      // (the lane set as the pin goes up: 1.4 s ahead)      // (lane 0: the pin lies across it and the near lane; the far lane is always free)
  const CO = { tx: 0, sx: 0, tSaid: false, sSaid: 0 };
  const lensHide = (hm, tti) => {      // (once his beat is over, a cook the lens is coming up to would be a giant cut by the frame's edge: gone)
    const cp = game.app.camera.position, r = hm.root.position; if (!hm.root.visible) return;
    game.app.camera.getWorldDirection(_d); _d.y = 0; _d.normalize(); const al = (r.x - cp.x) * _d.x + (r.z - cp.z) * _d.z;
    if (al < 3 || (al < (tti < -0.2 ? 20 : 11) && !X.inView(game, r.x, r.z, 9))) hm.root.visible = false;      // (never in front of us: only once he has left the picture)
  };
  /** how much the lens should lean to a cook (0..1): in place before his cause (the pin going up, the throw) and back on the
   *  chef before the chef's own next cause - which comes ~1.1 s later; what the cook let fly lands beside the rat, in frame anyway */
  const cookLean = (s) => { let w = 0; for (const S of SL) if (S.kind === 'throw' || S.kind === 'smash') { const tti = (S.hz.sHit - s) / SP; w = Math.max(w, smooth((REL + 0.7 - tti) / 0.3) * (1 - smooth((0.1 - tti) / 0.4))); } return w; };      // (held until it comes down: his is the last thing on the table, the chef's next is the bowl)

  // ---- per frame: the people themselves are film/tablemen.js
  const CS = { said: 0 };
  const TM = buildTableMen(game, { chef, SP, T, TAU0, XC, ZC, POT, EDGE, NZ, U_END, X_LAND, SL, SM, RUN, CK, CO, PT, bowl, ck, cT, cS, potM, pinM, chefX, launch, carry, FIST, TIME: { REL, T_REACH, T_GRIP, T_LIFT, T_COCK, T_FCOCK, T_FOLLOW, T_BACK } });

  /** every frame while the rat is on the way / on the table. t: the film's clock, u: seconds since he landed (tau), xr: the rat's x */
  const perform = (g, dt, t, u, xr) => {
    const s = xr - X_SHOCK, work = u < -0.25, S2 = SL[1], tti = S2.tti = (S2.hz.sHit - s) / SP; SL[0].tti = (SL[0].hz.sHit - s) / SP;
    chef.mode = 'cine'; chef.script = null; if (chef.holding) chef.show(null); if (h.gripHold) h.gripHold.gripL = h.gripHold.gripR = 0;
    if (!work) lean.set(envX(xr), 0, ZC + 0.8);
    TM.chef(g, dt, t, u); TM.others(S2, dt, u, work); if (!work) { lensHide(cT, tti); lensHide(cS, tti); }
    if (S2.kind !== 'crash') ck.root.visible = potM.visible = false; if (S2.kind !== 'throw') cT.root.visible = false; if (S2.kind !== 'smash') cS.root.visible = false; pinM.visible = cS.root.visible;
    h.handPos(1, chef.hand);
    if (S2.kind === 'crash') {
      if (g.state === 'play' && !CK.said && tti < REL + 0.02 && tti > REL - 0.3) { CK.said = true; const r = ck.root; speak(g, ck, 'cook', RUN.oops, 0.75); g.audio?.sfx('thud'); g.audio?.sfx('plates', 0.6); dir.shake(0.2); g.fx.stars(r.position.x, 20, r.position.z, 5); } if (tti > REL + 0.4) CK.said = false;
    } else if (S2.kind === 'throw') {      // (once it has left her hand: a bubble over her while she throws would hide the throw)
      if (g.state === 'play' && !CO.tSaid && tti < REL - 0.15 && tti > REL - 0.5) { CO.tSaid = true; shout(g, cT, 'woman', RUN.cookLine, 0.75); } if (tti > REL + 0.2) CO.tSaid = false;      // (a rewind to before it: she says it again)
    } else if (S2.kind === 'smash') {      // (as the pin goes up - the bubble at his chest, so it never hides the pin over his head)
      if (g.state === 'play' && CO.sSaid === 0 && tti < REL + 0.12 && tti > REL - 0.2) { CO.sSaid = 1; shout(g, cS, 'handA', RUN.cookLine, 0.85, -8); } if (tti > REL + 0.4) CO.sSaid = 0;
    }
    if (g.state === 'play') {
      if (CS.said === 0 && u > 0.42 && u < 0.6) { CS.said = 1; shout(g, h, 'chef', 'EH?!', 0.75); }
      if (CS.said <= 1 && u > 0.6 && u < 1.0) { CS.said = 2; g.ui.clearBubbles(); shout(g, h, 'chef', RUN.scream, 1.0); g.audio?.sfx('sting'); dir.impact(0.25, 1, 0.1); quietCrowd(false); crowd.scream(); }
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
      const xc = xOf(S.hz.sHit - (S.kind === 'grab' ? T_GRIP : REL) * SP); if (S.kind === 'grab') RUN.trips.push({ x: xc, a: 1.2 }); else if (S.kind === 'bump') RUN.trips.push({ x: xc, a: 2.4 }); else if (S.kind === 'crash') RUN.trips.push({ x: xc + 3, a: 3.2 });
    }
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
  const reset = () => { CK.said = false; ck.root.visible = false; CO.tSaid = false; CO.sSaid = 0; cT.root.visible = cS.root.visible = pinM.visible = false; potM.visible = false; CS.said = 0; TM.reset(); };
  SL[0].hz.setItem('ladle'); SL[1].hz.setItem('salami'); SL[1].hz.mode = 'skid'; SL[1].kind = 'bump'; place();      // (the table as it lies before the first roll: the title shot)
  hazards.push(SM);
  return { hazards, perform, place, reroll, reset, chefX, envX, lean, RUN, SL, U_END, cookLean, cooks: [cT, cS], aisle: TM.aisle, cookInRun: () => SL.some((S) => S.kind === 'throw' || S.kind === 'smash') };      // (aisle: how far he is out from the table's edge)
}
