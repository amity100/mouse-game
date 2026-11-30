// Things that try to flatten the hero. Every hazard is keyed to a distance along the run (sHit): its whole
// performance is a function of "seconds until impact", so it plays identically at any frame-rate or in slow motion.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { blob } from '../engine/textures.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU } from '../engine/util.js';

const _v = new THREE.Vector3(), _f = {};
const PRE = { blocked: null, danger: false, set(l) { this.blocked = l; return this; } };

// ------------------------------------------------------------- glowing "watch out" patches on the ground
export class Markers {
  constructor(scene, n = 8) {
    const tex = blob(0.15, 1.2);
    this.items = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: 0xff3a1a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; scene.add(m);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      sh.rotation.x = -Math.PI / 2; sh.visible = false; sh.renderOrder = 2; scene.add(sh);
      this.items.push({ m, sh, used: false });
    }
    this.t = 0;
  }
  begin(dt) { this.t += dt; for (const i of this.items) i.used = false; this.k = 0; }
  /** k: 0..1 urgency, w/d: size, shadow: 0..1 darkness of the falling shadow */
  show(x, y, z, k, w = 1.9, d = 1.9, rotY = 0, shadow = 0, glow = 1) {
    const i = this.items[this.k++]; if (!i) return;
    i.used = true;
    const pulse = 0.75 + 0.25 * Math.sin(this.t * (10 + k * 26));
    i.m.visible = glow > 0; i.m.position.set(x, y + 0.05, z); i.m.rotation.z = rotY; i.m.scale.set(w * (1.25 - 0.25 * k), d * (1.25 - 0.25 * k), 1);
    i.m.material.opacity = clamp(k * 1.4) * pulse * 0.95 * glow;
    i.m.material.color.setRGB(3.2, 0.5 + 0.5 * (1 - k), 0.15);
    i.sh.visible = shadow > 0; i.sh.position.set(x, y + 0.04, z); i.sh.rotation.z = rotY; i.sh.scale.set(w * (1.6 - 0.7 * shadow), d * (1.6 - 0.7 * shadow), 1);
    i.sh.material.opacity = shadow * 0.7;
  }
  end() { for (const i of this.items) if (!i.used) { i.m.visible = false; i.sh.visible = false; } }
}

// ------------------------------------------------------------- base
export class Hazard {
  constructor(o) {
    Object.assign(this, {
      type: 'generic', sHit: 0, lead: 30, zone: [0.8, 0.8], kind: 'lane', lanes: [0], aim: 'fixed', lockAt: 0.75, tele: 0.85,
      slow: 'first', slowScale: 0.28, fail: 'squash', h: 1.1, markerSize: [1.9, 1.9], marker: true, failCount: 0,
    }, o);
    this.baseLanes = this.lanes.slice(); this.sBase = this.sHit;
  }
  /** per-run timing jitter: move the beat a little (range in path units) so no two runs land on the same counts */
  jitter(rng, range) { this.sHit = this.sBase + (range ? rng.range(-range, range) : 0); }
  /** called once per new game: decide the random side this time */
  roll(rng) { if (this.aim === 'random') this.lanes = this.pickLanes(rng.int(-1, 1), rng); this.rolled = true; }
  pickLanes(lane) { return [lane]; }
  reset(s, game) {
    this.passed = s > this.sHit + this.zone[1]; this.active = false; this.shown = false;
    this.locked = this.aim !== 'player'; this.impacted = this.passed;
    if (this.aim === 'player') this.lanes = [];
    this.onReset?.(game, this.passed);
  }
  blocks(x) { for (const l of this.lanes) if (Math.abs(x - l * L.lane) < 1.0) return true; return false; }
  hits(pl) {
    if (this.kind === 'lane') return this.blocks(pl.x);
    if (this.kind === 'low') return pl.y < this.h && (this.lanes.length === 3 || this.blocks(pl.x));
    if (this.kind === 'high') return !pl.sliding && (this.lanes.length === 3 || this.blocks(pl.x));
    return false;
  }
  inDanger(pl) {
    if (this.kind === 'lane') return this.lanes.includes(pl.lane);
    if (this.kind === 'low') return !pl.air && (this.lanes.length === 3 || this.lanes.includes(pl.lane));
    if (this.kind === 'high') return !pl.sliding && (this.lanes.length === 3 || this.lanes.includes(pl.lane));
    return false;
  }
  hintDirs(pl) {
    if (this.kind === 'low') return ['up'];
    if (this.kind === 'high') return ['down'];
    const d = [];
    if (pl.lane > -1 && !this.lanes.includes(pl.lane - 1)) d.push('left');
    if (pl.lane < 1 && !this.lanes.includes(pl.lane + 1)) d.push('right');
    if (!d.length) d.push(pl.lane <= 0 ? 'right' : 'left');
    return d;
  }
  // every threat plays in slow motion while he is in its way: the player reads the scene and decides for himself
  wantsSlow(game) { return this.slow !== false; }
  update(s, dt, game, clip) {
    if (this.off) return null;                 // this run plays the alternative gag instead
    const tti = (this.sHit - s) / clip.speed, pl = game.player;
    if (s < this.sHit - this.lead || s > this.sHit + (this.linger ?? 60)) { if (this.active) { this.active = false; this.onHide?.(game); } return null; }
    if (!this.active) { this.active = true; this.onShow?.(game, clip); }
    if (!this.locked && tti <= this.lockAt) { this.locked = true; this.lanes = this.pickLanes(pl.lane, game.rng); this.onLock?.(game, clip); }
    this.anim?.(tti, dt, game, clip);
    if (!this.impacted && tti <= 0) { this.impacted = true; this.onImpact?.(game, clip); }
    if (this.passed) return null;
    if (s >= this.sHit - this.zone[0] - 1.2 && s <= this.sHit + this.zone[1] + 0.8 && this.kind === 'high' && pl.sliding) pl.hold = true;
    if (s >= this.sHit - this.zone[0] && s <= this.sHit + this.zone[1]) {
      if (this.locked && this.hits(pl)) { this.failCount++; game.fail(this.fail, { hazard: this }); return null; }
    } else if (s > this.sHit + this.zone[1]) { this.passed = true; game.seen[this.type] = true; this.onPass?.(game, clip); return null; }
    if (!this.locked) return null;
    // ground marker
    if (this.marker && tti < this.tele + 0.25 && tti > -0.1) {
      const k = clamp(1 - tti / (this.tele + 0.25)), f = clip.path.at(this.sHit, _f);
      if (this.lanes.length === 3 && this.kind !== 'lane') game.markers.show(f.x, f.y, f.z, k, L.lane * 3.2, 1.6, -f.heading, this.shadow ? k : 0, this.glow ?? 1);
      else for (const l of this.lanes) game.markers.show(f.x + f.rx * l * L.lane, f.y, f.z + f.rz * l * L.lane, k, this.markerSize[0], this.markerSize[1], -f.heading, this.shadow ? k : 0, this.glow ?? 1);
    }
    if (tti < this.tele && tti > 0) {
      return { blocked: this.kind === 'lane' ? this.lanes : null, danger: this.inDanger(pl), need: this.kind === 'lane' ? 'lane' : (this.kind === 'low' ? 'up' : 'down'), slow: this.wantsSlow(game) ? this.slowScale : 1 };
    }
    // a little earlier it already counts as "that lane is taken", so dodging one threat never suggests stepping under the next
    if (this.kind === 'lane' && tti > 0 && tti < this.tele + 0.7) return PRE.set(this.lanes);
    return null;
  }
}

// ------------------------------------------------------------- a thrown kitchen knife that sticks in the table
export class KnifeHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'knife', aim: 'player', flight: 0.72, lockAt: 0.72, tele: 0.72, zone: [0.7, 0.9], fail: 'pin', count: 1, markerSize: [1.7, 2.4], ...o });
    this.lockAt = this.flight; this.tele = this.flight;
    this.knives = [];
    for (let i = 0; i < this.count; i++) {
      const b = new Builder(); PR.knife(b, { len: 3.2, handle: 1.6 });
      const m = b.mesh(VPBR); m.visible = false; m.rotation.order = 'YZX'; game.scene.add(m);
      this.knives.push({ m, from: new THREE.Vector3(), to: new THREE.Vector3(), psi: 0 });
    }
    this.source = o.source;             // () => THREE.Vector3 (where the knife leaves the chef's hand)
  }
  pickLanes(lane, rng) {
    if (this.count === 1) return [lane];
    const other = lane === 0 ? (rng() < 0.5 ? -1 : 1) : -lane;     // always leaves a free lane right next to him
    return [lane, other];
  }
  onReset(game, passed) { for (const k of this.knives) k.m.visible = false; this.stuckT = 0; }
  onLock(game, clip) {
    const f = clip.path.at(this.sHit, _f), src = this.source();
    this.lanes.forEach((l, i) => {
      const k = this.knives[i];
      k.from.copy(src); k.to.set(f.x + f.rx * l * L.lane, f.y, f.z + f.rz * l * L.lane);
      const dx = k.to.x - k.from.x, dz = k.to.z - k.from.z; k.psi = Math.atan2(-dz, dx);
      k.m.visible = true;
    });
    game.audio?.sfx('throw');
  }
  anim(tti, dt, game) {
    if (!this.locked) return;
    const u = clamp(1 - tti / this.flight), LEN = 3.2, thF = -1.0;
    for (let i = 0; i < this.lanes.length; i++) {
      const k = this.knives[i]; let th;
      if (tti > 0) {
        th = thF - TAU * 2 * (1 - u) + i * 0.4 * (1 - u);
        // the tip arrives exactly at the target
        const tx = lerp(k.from.x, k.to.x, u), tz = lerp(k.from.z, k.to.z, u), ty = lerp(k.from.y, k.to.y, u) + Math.sin(u * Math.PI) * 1.2;
        const cx = Math.cos(k.psi), sx = -Math.sin(k.psi);
        k.m.position.set(tx - cx * Math.cos(th) * LEN * 0.5 * u, ty - Math.sin(th) * LEN * 0.5 * u + 0, tz - sx * Math.cos(th) * LEN * 0.5 * u);
      } else {
        const t = -tti;
        th = thF + 0.3 * Math.exp(-5 * t) * Math.sin(t * 46);
        const cx = Math.cos(k.psi), sx = -Math.sin(k.psi), e = LEN * 0.86;
        k.m.position.set(k.to.x - cx * Math.cos(th) * e, k.to.y - Math.sin(th) * e - 0.05, k.to.z - sx * Math.cos(th) * e);
      }
      k.m.rotation.set(tti > 0 ? 0 : 0.7, k.psi, th);
    }
  }
  onImpact(game) {
    for (let i = 0; i < this.lanes.length; i++) {
      const k = this.knives[i];
      game.fx.sparks(k.to.x, k.to.y + 0.1, k.to.z, 9); game.fx.ring(k.to.x, k.to.y, k.to.z, 2.4, [1, 0.95, 0.8], 0.6);
    }
    game.director.shake(0.2); game.audio?.sfx('thunk');
    const k = this.knives[0]; game.nearMiss?.(k.to.x, k.to.z, this.lanes.length > 1 ? 0.75 : 0.55);
  }
  onHide() { for (const k of this.knives) k.m.visible = false; }
}

// ------------------------------------------------------------- something lying / hanging across the runway
export class Obstacle extends Hazard {
  constructor(game, o) {
    super({ type: o.kind === 'low' ? 'hurdle' : 'duck', lanes: [-1, 0, 1], tele: o.kind === 'low' ? 0.42 : 0.52, zone: [0.5, 0.5], marker: false, fail: o.kind === 'low' ? 'trip' : 'bonk', ...o });
    this.mesh = o.mesh; game.scene.add(this.mesh);
  }
}
