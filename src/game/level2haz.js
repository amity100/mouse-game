// Dining-room dangers: a diner's stomping heel, a tray of plates, a toddler's grabbing hands.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { Hazard } from './hazards.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';
const _f = {};
const meshOf = (fn) => { const b = new Builder(); fn(b); const m = b.mesh(VPBR); m.castShadow = true; return m; };

/** a seated diner swings a foot out and plants it on the hero's lane. The owner's leg is posed by the script from lift / lat. */
export class StompHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'stomp', aim: 'player', lockAt: 1.0, tele: 0.95, zone: [0.8, 0.85], fail: 'flat', shadow: true, markerSize: [1.8, 2.9], lead: 36, linger: 34, side: -1, ...o });
    this.restLat = this.side * 5.3; this.hoverLat = this.side * 3.3; this.lift = 0; this.lat = this.restLat; this.latFrom = this.lat; this.tgt = this.lat;
  }
  onReset() { this.lift = 0; this.lat = this.restLat; this.latFrom = this.lat; this.tgt = this.hoverLat; }
  onLock(g) { this.latFrom = this.lat; this.tgt = this.lanes[0] * L.lane; }
  anim(tti) {
    if (tti > 0.15) {
      this.lift = smooth((1.75 - tti) / 0.5);
      this.lat = this.locked ? lerp(this.latFrom, this.tgt, ease.inOutCubic(clamp((this.lockAt - tti) / 0.5))) : lerp(this.restLat, this.hoverLat, smooth((1.75 - tti) / 0.6));
    } else if (tti > 0) { this.lift = 1 - ease.inCubic(1 - tti / 0.15); this.lat = this.tgt; }
    else if (tti > -0.7) { this.lift = 0; this.lat = this.tgt; }
    else { const u = clamp((-tti - 0.7) / 0.8); this.lift = Math.sin(u * Math.PI) * 0.5; this.lat = lerp(this.tgt, this.restLat, smooth(u)); }
  }
  onImpact(g, clip) {
    const f = clip.path.at(this.sHit, _f), x = f.x + f.rx * this.tgt, z = f.z + f.rz * this.tgt;
    g.fx.dust(x, 0, z, 7, 4); g.fx.ring(x, 0, z, 3.2); g.director.shake(0.32); g.audio?.sfx('stomp'); g.audio?.sfx('thud');
  }
}

/** a startled waiter loses a stack of plates: two lanes get smashed crockery */
export class PlateHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'plates', aim: 'player', lockAt: 1.0, tele: 0.92, zone: [0.8, 0.9], fail: 'bonk', shadow: true, markerSize: [2.0, 2.6], lead: 46, linger: 70, fallT: 0.6, ...o });
    this.parts = [0, 1].map((i) => {
      const m = meshOf((b) => PR.plateStack(b, 0, -0.6, 0, 4 + i, 1.6)); m.visible = false; game.scene.add(m);
      const rest = meshOf((b) => {
        for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.3 + (k % 5) * 0.55; b.add(G.cyl(0.9 - (k % 3) * 0.2, 0.9 - (k % 3) * 0.2, 0.09, 3 + (k % 3)), { pos: [Math.cos(a) * r, 0.06 + (k % 4) * 0.03, Math.sin(a) * r], rot: [(k % 3) * 0.12, a, (k % 2) * 0.2], color: 0xf4f0e8, rough: 0.25 }); }
        PR.plate(b, 0.5, 0.02, -0.3, { r: 1.5 });
      });
      rest.visible = false; rest.castShadow = false; game.scene.add(rest);
      return { m, rest, to: new THREE.Vector3() };
    });
    this.from = new THREE.Vector3();
  }
  pickLanes(lane, rng) { return [lane, lane === 0 ? (rng() < 0.5 ? -1 : 1) : -lane]; }      // always leaves a free lane right next to him
  onReset(g, passed) { for (const p of this.parts) { p.m.visible = false; p.rest.visible = false; } this.fallen = false; }
  onShow() { for (const p of this.parts) p.m.visible = true; }
  onHide() { for (const p of this.parts) { p.m.visible = false; p.rest.visible = false; } }
  onLock(g, clip) { const f = clip.path.at(this.sHit, _f); this.lanes.forEach((l, i) => this.parts[i].to.set(f.x + f.rx * l * L.lane, 0, f.z + f.rz * l * L.lane)); g.audio?.sfx('gasp'); }
  anim(tti, dt, g) {
    if (this.fallen) return;
    const src = this.source ? this.source(this.from) : this.from;
    this.parts.forEach((p, i) => {
      if (tti > this.fallT || !this.locked) { const w = this.locked ? Math.sin(tti * 30) * 0.12 : 0; p.m.position.set(src.x + (i ? 1.5 : -1.5), src.y + 1.0, src.z); p.m.rotation.set(w, 0, w * 0.7); }
      else if (tti > 0) { const u = 1 - tti / this.fallT; p.m.position.set(lerp(src.x, p.to.x, ease.outQuad(u)), lerp(src.y + 1, 0.6, u * u) + Math.sin(u * Math.PI) * 1.5, lerp(src.z, p.to.z, ease.outQuad(u))); p.m.rotation.set(u * (3 + i), u * 2, u * (2 - i * 3)); }
    });
  }
  onImpact(g) {
    this.fallen = true;
    for (let i = 0; i < this.lanes.length; i++) { const p = this.parts[i]; p.m.visible = false; p.rest.visible = true; p.rest.position.copy(p.to); p.rest.rotation.y = i * 1.3; g.fx.chunks(p.to.x, 0.5, p.to.z, 16, [0.96, 0.94, 0.9], 9, 0.38); g.fx.ring(p.to.x, 0, p.to.z, 4, [1, 1, 0.95], 0.6); g.fx.dust(p.to.x, 0, p.to.z, 5, 4); }
    g.director.shake(0.5); g.audio?.sfx('plates'); g.audio?.sfx('crash', 0.6);
  }
}

/** the toddler's hand slapping down on the hero's lane (the toddler himself is acted by the script) */
export class GrabHazard extends Hazard {
  constructor(game, o) { super({ type: 'grab', aim: 'player', lockAt: 0.92, tele: 0.92, zone: [0.7, 0.8], fail: 'flat', shadow: true, markerSize: [1.9, 2.0], lead: 30, linger: 20, ...o }); this.to = new THREE.Vector3(); }
  onLock(g, clip) { const f = clip.path.at(this.sHit, _f), l = this.lanes[0] * L.lane; this.to.set(f.x + f.rx * l, 0.25, f.z + f.rz * l); }
  onImpact(g) { g.fx.dust(this.to.x, 0, this.to.z, 6, 3.5); g.fx.ring(this.to.x, 0, this.to.z, 2.6); g.director.shake(0.22); g.audio?.sfx('thud', 0.8); }
}
