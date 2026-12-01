// The people who get in the rat's way BEFORE anybody knows he is there, and the threats their work makes.
// Rule of this act: nothing moves by itself. Each threat is a person doing his job: a cook steps back from the stove with a
// heavy pot, a waiter pushes a loaded trolley down the aisle, a porter leaves a crate overhanging the table edge.
// Every performance is a function of tti = seconds until the moment of danger (the hazard's sHit), so it plays the same at
// any frame-rate, in slow motion and after a rewind.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, noise1, TAU } from '../engine/util.js';
import { Hazard } from './hazards.js';
import { CartHazard, FallHazard } from './hazards2.js';
const { C } = PR;

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _f = {};
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const bump = (u, a, b, e = 0.15) => smooth((u - a) / e) * (1 - smooth((u - b) / e));

// ------------------------------------------------------------------------------------------------ the heel
// A cook at the stove lifts a big stock-pot off the hob and steps BACK with it into the aisle without looking:
// the heel of his shoe comes down across two lanes. Cause: the cook, in frame from the start, hoisting the pot (~2 s before).
// Object: the shoe, lifted and swinging back over the aisle (~1.2 s). Spot: the shoe's shadow gathering on the tiles.
// Way out: the third lane (and he looks down only once it is too late).
export class StoveCook {
  constructor(game, kind) {
    this.game = game; const h = this.h = game.cast[kind](); game.scene.add(h.root);
    this.pot = mesh((b) => PR.pot(b, 0, 0, 0, { r: 2.3, h: 3.0, color: C.copper, seg: 9, lid: true }));
    this.potG = h.hold(-1, this.pot, [0, -2.6, 2.4], [0, 0, 0]); this.pot.visible = true;
    this.t = Math.random() * 9; this.face = Math.PI; this.spot = new THREE.Vector3(); this.off = new THREE.Vector3(); this.side = -1;
  }
  /** stand him so that his right heel lands on `spot` (world); face = the way he faces while working */
  place(spot, face) {
    const h = this.h, r = h.root; this.face = face; this.spot.copy(spot);
    r.position.set(0, 0, 0); r.rotation.set(0, face, 0); this.pose(0); h.apply(); r.updateMatrixWorld(true);
    const a = h.j.legs[1].ankle; a.updateWorldMatrix(true, false); _v.setFromMatrixPosition(a.matrixWorld);
    this.off.set(_v.x, 0, _v.z);
    r.position.set(spot.x - this.off.x, 0, spot.z - this.off.z); this.baseZ = r.position.z;
  }
  /** tti: seconds until the heel lands (large = far before, negative = after) */
  pose(tti, t = this.t) {
    const p = this.h.pose; HP.stand(p, t);
    // at work: the free hand stirs, the other rests on the pot handle on the hob
    const work = smooth((tti - 1.9) / 0.4), lift = 1 - work;
    p.aRp = lerp(0.95, 1.15, lift) + 0.08 * Math.sin(t * 5) * work; p.aRe = lerp(1.0, 1.25, lift); p.aRa = 0.18;
    p.aLp = lerp(0.6 + 0.14 * Math.sin(t * 5), 1.05, lift); p.aLe = lerp(0.9, 1.2, lift); p.aLa = lerp(0.3, 0.12, lift); p.bend = 0.22;
    // the hoist: knees give, back straightens, the pot comes up off the hob (1.9 -> 1.3)
    const hoist = bump(tti, 1.25, 2.0, 0.3);
    p.lLk += 0.35 * hoist; p.lRk += 0.35 * hoist; p.y -= 0.9 * hoist; p.bend += 0.2 * hoist; p.lean -= 0.06 * lift;
    // the step back (1.25 -> 0): the right foot leaves the floor, swings back over the aisle, the HEEL comes down
    const u = clamp(1 - tti / 1.25), back = ease.inOutQuad(u), up = Math.sin(Math.PI * clamp(u * 1.1)) * (tti > 0 ? 1 : 0);
    const held = tti <= 0 ? 1 - smooth((-tti - 1.3) / 0.7) : back;      // he stays on it a while, then steps back in to the stove
    p.lRp = -0.62 * held; p.lRk = 0.12 + 1.25 * up + 0.1 * held; p.lRa = -0.25 * up - 0.12 * held * (tti > 0 ? 1 : 0); p.lLk += 0.22 * held; p.lean += 0.14 * held; p.y -= 0.7 * held;
    p.tilt += 0.05 * held; p.twist -= 0.1 * held;
    // and only then looks down: too late, eyes wide, the pot held up out of the way
    const look = smooth((-tti - 0.15) / 0.35) * (1 - smooth((-tti - 1.6) / 0.5));
    p.headP += 0.75 * look; p.bend += 0.18 * look; p.headY += 0.35 * look * this.side; p.eye = lerp(p.eye, 1.4, look); p.brow = -0.6 * look; p.mouth = 0.5 * look;
    p.aRp += 0.35 * look; p.aLp += 0.35 * look;
    return p;
  }
  update(dt, tti) {
    this.t += dt; const h = this.h;
    const near = Math.hypot(h.root.position.x - this.game.mouse.root.position.x, h.root.position.z - this.game.mouse.root.position.z) < 120;
    h.root.visible = near; if (!near) return;
    this.pose(tti ?? 9); h.apply(dt);
  }
}

export class HeelHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'heel', kind: 'lane', aim: 'fixed', lanes: [-1, 0], tele: 1.05, zone: [0.95, 0.95], fail: 'flat', marker: false, slowScale: 0.4, lead: 70, linger: 40, ...o });
    this.cook = o.cook;
  }
  anim(tti, dt, game, clip) {
    // the shoe's shadow: wide and faint while the foot is up, gathering into a hard dark sole as it comes down
    if (tti < 1.25 && tti > -0.25) {
      const k = clamp(1 - tti / 1.25), f = clip.path.at(this.sHit, _f), sp = this.cook.spot;
      game.markers.show(sp.x, f.y, sp.z, k, 3.4, 2.1, -f.heading, k, 0.5);
    }
    if (!this.landed && tti <= 0) { this.landed = true; const sp = this.cook.spot; game.fx.dust(sp.x, 0, sp.z, 6, 3.5, 0.7); game.director.shake(0.18); game.audio?.sfx('stomp'); game.nearMiss?.(sp.x, sp.z, 0.6); }
    if (tti > 0) this.landed = false;
  }
}

// ------------------------------------------------------------------------------------------------ the trolley
// A waiter pushing a loaded service trolley down the aisle at a walk, both hands on the bar, looking where HE is going
// (over the top of it), not down. Its line is his: it hugs one side of the aisle and a wheel runs down the middle lane.
// Cause: the waiter and the trolley in frame from the start (he sets off ~2.6 s before). Object: the trolley rolling at him.
// Path: its line along the tiles. Way out: the lane on the open side (under the trolley there are the waiter's feet).
export class PushedCart extends CartHazard {
  constructor(game, o) {
    super(game, { variant: 'A', aim: 'fixed', vCart: 6.5, tele: 1.05, slowScale: 0.4, lead: 110, linger: 60, marker: false, ...o });
    this.go = o.go ?? 2.7;             // tti at which he sets off
    const h = this.w = game.cast.waiterA(); game.scene.add(h.root); h.root.visible = false;
    this.walkPh = 0; this.sideK = 1; this.lastD = 0; this.said = false;
    this.bar = [new THREE.Vector3(), new THREE.Vector3()]; this.pole = new THREE.Vector3();
  }
  roll(rng) { this.sideK = rng.sign(); this.lanes = [0, this.sideK]; this.rolled = true; }
  reset(s, game) { super.reset(s, game); this.lanes = [0, this.sideK]; this.locked = true; }
  pickLanes() { return [0, this.sideK]; }
  onShow() { this.g.visible = true; this.w.root.visible = true; }
  onHide() { this.g.visible = false; this.w.root.visible = false; }
  onReset() { super.onReset(); this.w.root.visible = false; this.said = false; }
  /** distance he has pushed it, tti seconds before the pass */
  dist(tti) { const u = Math.max(0, this.go - tti), r = 0.45; return this.vCart * (u - r + r * Math.exp(-u / r)); }
  anim(tti, dt, game, clip) {
    const U = this.g.userData, path = clip.path, d0 = this.dist(0);
    const sC = this.sHit + d0 - this.dist(tti);
    // his line: out a little wider at first, in to the middle lane as he squeezes past the cook's back; once past, he pulls over
    const half = U.half, after = smooth((-tti - 0.04) / 0.4);
    const center = this.sideK * (half + 1.4 * smooth((tti - 1.0) / 1.2) + 8.5 * after) + 0.25 * noise1(tti * 0.7 + 3);
    const f = path.at(Math.max(0, sC), _f), moving = tti < this.go;
    const rat = moving ? 1 : 0;
    this.g.position.set(f.x + f.rx * center, f.y + Math.abs(noise1(tti * 21)) * 0.06 * rat, f.z + f.rz * center);
    this.g.rotation.set(0, f.heading + this.sideK * 0.12 * after, noise1(tti * 13 + 3) * 0.015 * rat);
    for (const w of U.wheels) w.m.rotation.x = (sC * 1.0) / w.r;
    // the waiter: behind the push bar (the trailing end), walking it
    const h = this.w, r = h.root, p = h.pose, yaw = this.g.rotation.y, sx = Math.sin(yaw), cz = Math.cos(yaw);
    r.position.set(this.g.position.x + sx * 8.6, 0, this.g.position.z + cz * 8.6); r.rotation.y = yaw + Math.PI;
    const dd = this.dist(tti); const v = dt > 1e-5 ? Math.abs(dd - this.lastD) / dt : 0; this.lastD = dd;
    this.walkPh += Math.abs(dd - (this.prevD ?? dd)) * TAU / 26; this.prevD = dd;
    HP.stand(p, tti); const amt = clamp(v / this.vCart);
    if (amt > 0.02) HP.walk(p, this.walkPh, 0.85 * amt, 0);
    p.bend += 0.28 + 0.12 * smooth((this.go - tti) / 0.4) * (1 - smooth((this.go - tti - 0.5) / 0.4)); p.lean += 0.12 * amt;      // leans into it to get it rolling
    p.headP -= 0.2; p.headY = 0.25 * Math.sin(tti * 0.9); p.gripL = p.gripR = 1;
    h.apply(dt);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.bar[i].set(this.g.position.x + sx * 5.95 - cz * s * 2.1, 14.4, this.g.position.z + cz * 5.95 + sx * s * 2.1); }
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.pole.set(r.position.x - cz * s * 8, 10, r.position.z + sx * s * 8); h.reach(s, this.bar[i], this.pole); }
    if (!this.said && tti < this.go && tti > this.go - 0.4 && game.state === 'play') {
      this.said = true; const hp = h.headPos(_v); game.say(game.rng() < 0.5 ? 'PERMESSO!' : 'ATTENZIONE!', hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.7, kind: 'shout', lead: true }); game.audio?.voice('waiter', 'PERMESSO');
    }
    if (tti > this.go + 0.5) this.said = false;
    if (moving && tti < 1.2 && tti > -0.8 && Math.random() < 0.25) game.fx.dust(this.g.position.x, f.y, this.g.position.z, 1, 1.5, 0.5);
  }
  onImpact(game) { game.audio?.sfx('cartPass'); game.nearMiss?.(this.g.position.x, this.g.position.z, 0.45); }
}

// ------------------------------------------------------------------------------------------------ the crate on the edge
// A cook on the FAR side of the prep table clears space on his board: he shoves a crate of pasta across the table top, hard.
// It slides all the way to the near edge, hangs there, rocks ... and goes over into the aisle.
// Cause: the cook and the crate, across the table, in frame for seconds. Object: the crate sliding (~2.5 s before), teetering
// (1.2 s), falling (0.7 s). Spot: its shadow on the tiles. Way out: the lane it does not cover.
export class Porter {
  constructor(game, kind, haz) {
    this.game = game; const h = this.h = game.cast[kind](); game.scene.add(h.root); this.haz = haz; this.t = Math.random() * 5;
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.pole = new THREE.Vector3();
  }
  /** stand him across the table from the aisle, behind where the crate starts (haz.start) */
  place(start) { this.from = start.clone(); this.h.root.position.set(start.x - 1.2, 0, L.A.z0 - 2.6); this.h.root.rotation.set(0, 0, 0); }
  update(dt, tti) {
    this.t += dt; const h = this.h, p = h.pose, r = h.root, t = this.t;
    if (!this.from) { r.visible = false; return; }
    const near = Math.hypot(r.position.x - this.game.mouse.root.position.x, r.position.z - this.game.mouse.root.position.z) < 130;
    r.visible = near; if (!near) return;
    tti = tti ?? 9;
    const S0 = this.haz.slide0;
    HP.stand(p, t);
    const hands = 1 - smooth((S0 - 0.05 - tti) / 0.25);         // hands on the crate until he has shoved it
    const shove = smooth((S0 + 0.35 - tti) / 0.3) * (1 - smooth((S0 - 0.3 - tti) / 0.4));      // the shove: weight forward, arms out
    const away = smooth((S0 - 0.4 - tti) / 0.5) * (1 - smooth((0.35 - tti) / 0.3));      // back to his chopping board
    const back = smooth((0.4 - tti) / 0.3);                     // ... the crash: he looks over, hands to his head
    p.headY = -0.5 * away + 0.2 * back; p.twist = -0.25 * away; p.headP += 0.3 * away;
    p.bend = 0.3 * hands + 0.25 * shove + 0.15; p.lean = 0.08 * hands + 0.22 * shove; p.lRp = -0.3 * shove; p.lLp = 0.15 * shove; p.lRk = 0.2 * shove;
    p.aLp = lerp(0.3, 1.1, hands) + 0.4 * shove; p.aRp = lerp(0.25, 1.1, hands) + 0.4 * shove; p.aLe = lerp(0.5, 0.5, hands) - 0.35 * shove; p.aRe = lerp(0.45, 0.5, hands) - 0.35 * shove;
    if (away > 0.3 && back < 0.5) { p.aRp = lerp(p.aRp, 0.9 + 0.15 * Math.sin(t * 14), away); p.aRe = lerp(p.aRe, 1.3, away); p.aLp = lerp(p.aLp, 0.7, away); p.aLe = lerp(p.aLe, 1.2, away); }      // chopping again
    if (back > 0) { p.aLp = lerp(p.aLp, 2.6, back); p.aRp = lerp(p.aRp, 2.7, back); p.aLe = lerp(p.aLe, 2.1, back); p.aRe = lerp(p.aRe, 2.0, back); p.aLa = 0.5 * back; p.aRa = 0.5 * back; p.headP += 0.4 * back; p.mouth = 0.9 * back; p.eye = 1.4; p.brow = -0.6 * back; p.y += 0.5 * back * Math.abs(Math.sin(t * 9)); }
    h.apply(dt);
    if (hands > 0.02) {
      // both hands on the back corners of the crate, following it as it goes
      const c = this.haz.mesh.position;
      this.a.set(c.x + 2.0, c.y + 1.2, c.z - 2.4); this.b.set(c.x - 2.0, c.y + 1.2, c.z - 2.4);
      const k = hands; this.a.lerp(_v.set(r.position.x + 3, 12, r.position.z + 3), 1 - k); this.b.lerp(_w.set(r.position.x - 3, 12, r.position.z + 3), 1 - k);
      h.reach(1, this.a, this.pole.set(r.position.x + 9, 8, r.position.z - 2)); h.reach(-1, this.b, this.pole.set(r.position.x - 9, 8, r.position.z - 2));
    } else { h.ikOff(1); h.ikOff(-1); }
  }
}
/** the crate: sits on the far edge of the table, is shoved across it, hangs over the near edge, falls (FallHazard does the last two) */
export class ShovedCrate extends FallHazard {
  constructor(game, o) {
    super(game, { item: 'crate', aim: 'fixed', fallT: 0.7, teeter: 1.15, tele: 1.05, slowScale: 0.4, edgeY: 13.0, ...o });
    this.lead = 130; this.start = new THREE.Vector3(); this.slide0 = this.fallT + this.teeter + 0.62;
  }
  place(clip) { super.place(clip); this.start.set(this.from.x, this.from.y, L.A.z0 + 2.7); }
  anim(tti, dt, game, clip) {
    if (!this.placed) return;
    const T0 = this.fallT + this.teeter;
    if (tti > T0) {
      const u = ease.outCubic(clamp((this.slide0 - tti) / (this.slide0 - T0))), m = this.mesh;
      m.position.set(this.from.x + Math.sin(u * 3) * 0.3, this.from.y + 1.6, lerp(this.start.z, this.from.z, u)); m.rotation.set(0, this.heading + 0.25 * u, 0);
      if (u > 0.02 && u < 0.97 && Math.random() < 0.35) game.fx.dust(m.position.x, this.from.y, m.position.z - 2, 1, 1.2, 0.4);
      return;
    }
    super.anim(tti, dt, game, clip);
  }
  onImpact(game) {
    // (the crash without the big flour cloud of the counter version: it must not hide the rat from the lens)
    const t = this.to; this.mesh.visible = false; this.rest.visible = true; this.rest.position.set(t.x, t.y, t.z); this.rest.rotation.y = this.heading + 0.5;
    game.fx.flour(t.x, 0.4, t.z, 4, 1.3); game.fx.chunks(t.x, 0.6, t.z, 10, [0.85, 0.7, 0.35], 6, 0.3);      // (small: the dust must not drift into the lens) game.fx.ring(t.x, 0, t.z, 5, [1, 1, 0.95], 0.6);
    game.director.shake(0.45); game.audio?.sfx('crash'); game.nearMiss?.(t.x, t.z, 0.9);
  }
}
