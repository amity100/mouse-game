// The film runner: plays the level's clips in order (interactive "run" clips and scripted "cine" clips),
// owns the hero, the player input, pickups, slow-motion, failing and check-pointing.
import { SPARE } from '../engine/flat.js';
import * as THREE from 'three';
import { HUMANS, LENS } from '../world/human.js';
import { Mouse } from '../world/mouse.js';
import { Player } from './player.js';
import { Director, RIG_DEFAULT } from './director.js';
import { Fx } from './fx.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, VFACET_MANY } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { makeCharMaterial } from '../engine/charmat.js';
import { blob } from '../engine/textures.js';
import { L } from '../world/layout.js';
import { damp, clamp, lerp, smooth, mulberry32, ease } from '../engine/util.js';
import { buildLevel } from './level1.js';
import { buildStory } from './story.js';
import { Markers } from './hazards.js';
import { Debris } from './debris.js';
import { hurtPose, HURT } from './hurt.js';
import { makeCast } from '../world/cast.js';
import { T as STR } from '../ui/ui.js';

const RUN_RATE = 31;      // the gallop: quick little bounds (he is really fast)
const RETRY_LEAD = 1.7, RETRY_MIN = 1.03;      // a hit: he picks up again about RETRY_LEAD (at least RETRY_MIN) s of run before what got him
const FAIL_GAG = 0.72, FAIL_CLOSE = 0.3, FAIL_OPEN = 0.3;      // the hit: the gag, the iris closing on him, (rewind) the iris opening - then he runs
// BACK TO THE START (the owner): the last of his LIVES ends the attempt and the run starts again from the level's retry point
// (the hits before it rewind him a couple of seconds, as below; ?lives=1: every hit is the last)
// (level.retry, story.js RETRY). While the iris opens on him there, the world is already moving (level.retryPreroll: what comes
// first is on its way), so he sees it come before he runs. The old 1-2 s rewind is kept behind the test flag &rewind=1 (and for
// the old level, ?oldgame=1) so the tools can measure every section past a fail.
const RETRY_OPEN = 0.36;
// MORE TIME TO REACT (the owner, v51: "in the whole game 20-30 % more reaction time than now"). Not slow motion for a dodge - the
// owner said no to that, and to the feet in slow motion - but the storeroom's answer to the same words (the bat and the grab, v41):
// from just before a threat is told (its lane set, its shadow, its arrow) until it has gone past him, the world eases to 0.8 of its
// speed - every second of the reading 1.25 s for the player. People, things and the rat alike (so nothing gets out of step), and
// gently enough not to read as slow motion: no tunnel, no grade, the music at its own speed. (A threat with noReact keeps its own.)
const REACT = { ease: 0.2, pre: 0.25, ramp: 0.45 };
// A BREATH OF SLOW MOTION FOR OVER / UNDER (v75 - the owner: "hits from above or below ... should come in a slight slow motion, so
// the player has an idea what to do"; no marks and no arrows say it any more). ONE mechanism, for every run clip's threats of kind
// 'low' (over it) and 'high' (under it) that are his to deal with (all three lanes, or his own): from `from` s before he reaches
// its near edge the world eases down to `scale` (there by `full`), and is back the moment its middle is behind him (`out`).
// Never for a step aside; never stacked (the deepest of those in reach, not their product); no grade, no tunnel, music at its speed.
const UD = { scale: 0.65, from: 0.5, full: 0.3, out: 0.1, rate: 14 };
const LIVES = 3;
// NO SLOW MOTION (the owner, v61: "nothing in the game in slow motion - it ruins the cinema"). The world always runs at its own
// speed; what gives the time to react instead is READING the threat earlier: its aim, its mark and the hint come READ_K earlier
// than its motion (hazards.js), so the throw itself flies at its real speed.
const READ_K = 1.25;      // hits he can take in a run before it is back to the start (for now, while the game is being tried out: 3)
const IN_BUF = 0.25;      // a swipe made while he cannot act (the iris, a cut) still counts if the run resumes within this
const _taken = new Set();
const _proj = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _sphere = new THREE.Sphere();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

// ---------------------------------------------------------------- cheese crumbs
/** a four-point star, drawn once: the tiny glint on a crumb */
function glintTex() {
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), d = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const u = Math.abs(i - s / 2 + 0.5) / (s / 2), v = Math.abs(j - s / 2 + 0.5) / (s / 2), r = Math.hypot(u, v), a = Math.max(Math.exp(-r * r * 260), Math.exp(-v * v * 900) * (1 - u) ** 5 * 0.6, Math.exp(-u * u * 900) * (1 - v) ** 5 * 0.6), k = (j * s + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = Math.min(1, a) * 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
// Small pale wedges and crumbs LYING on the table / floor where the route runs (the ones along a jump hang in its arc, barely
// turning), each with a tiny glint that winks now and then. No spinning, bobbing coins.
class Pickups {
  constructor(scene, fx, max = 460) {
    const fb = new FacetBuilder(); PR.cheeseCrumb(fb); const g = fb.build();
    const pb = g.attributes.aPbr.array; for (let i = 2; i < pb.length; i += 3) pb[i] = 0.1;      // a little self-light: a crumb is found even in a dark aisle
    this.mesh = new THREE.InstancedMesh(g, VFACET_MANY, max);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));      // (white, all of them: with a colour of its own like everything else that shares this material - three.js would look the shader up anew at every change between the two kinds)
    this.glint = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glintTex(), color: 0xfff0c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), max);
    this.glint.count = 0; this.glint.frustumCulled = false; this.glint.renderOrder = 4;
    scene.add(this.mesh, this.glint);
    this.items = []; this.fx = fx; this.time = 0; this.max = max; this.camera = null;
  }
  add(clip, s, lane, y = 0.95, big = false, dyn = false) {
    if (this.items.length >= this.max) return;
    const f = clip.path.at(s, this._f || (this._f = {}));
    this.items.push({ clip, s, lane, y: f.y + y, gy: f.y, x: f.x + f.rx * lane * (clip.path.lw || L.lane), z: f.z + f.rz * lane * (clip.path.lw || L.lane), big, taken: false, seed: this.items.length * 0.7, pop: 0, dyn });
  }
  /** forget the trails laid for a clip from sFrom on (all clips: null) - they are laid again as its threats come */
  clearDyn(clip = null, sFrom = -Infinity) { this.items = this.items.filter((i) => !i.dyn || (clip && (i.clip !== clip || i.s < sFrom))); }
  /** every crumb there is to find this run: the ones lying about AND the trails laid so far (the count can never pass it) */
  get total() { return this.items.reduce((n, i) => n + (i.big ? 5 : 1), 0); }
  restore(clip, sFrom) { for (const i of this.items) if (i.clip === clip && i.s >= sFrom) i.taken = false; }
  /** a rewind to sFrom in a clip: what he had picked up from there on is put back (returns how much that was) */
  takeBack(clip, sFrom) { let n = 0; for (const i of this.items) if (i.clip === clip && i.s >= sFrom && i.taken) { n += i.big ? 5 : 1; i.taken = false; } this.clearDyn(clip, sFrom); return n; }
  restoreAll() { for (const i of this.items) i.taken = false; }
  collect(clip, s, px, py) {
    let got = 0;
    for (const i of this.items) {
      if (i.taken || i.clip !== clip) continue;
      const ds = i.s - s; if (ds > 1.1 || ds < -1.1) continue;
      const lw = clip.path.lw || L.lane; if (Math.abs(i.lane * lw - px) > 0.66 * lw) continue;
      const base = clip.frame.y;
      if (Math.abs(i.y - (base + py + 0.9)) > 1.7) continue;
      i.taken = true; i.pop = 1; got += i.big ? 5 : 1;
      this.fx.glint(i.x, i.y, i.z, i.big ? 8 : 3);      // (a few small glints where the crumb was: no glow, the hero must not change colour)
    }
    return got;
  }
  update(dt, focus, clip, s) {
    this.time += dt;
    const t = this.time, cq = this.camera ? this.camera.quaternion : null, now = this.order ? this.order(clip) : -1;
    if (now !== this.now) { this.was = this.now; this.now = now; this.turn = t; }      // (a new scene: what he left hanging in the air, or up on a table, of the scenes before does not hang there for good)
    let n = 0;
    for (let k = 0; k < this.items.length; k++) {
      const i = this.items[k];
      if (i.taken || (i.x - focus.x) ** 2 + (i.z - focus.z) ** 2 > 70 * 70) continue;
      if (this.hide && this.hide(i, clip)) continue;      // (the lap: the crumbs of the run that follows lie on its first strides - not yet)
      let behind = clip === i.clip ? Math.max(0, Math.min(1, (i.s - s + 3.2) / 1.6)) : 1;
      if (now >= 0 && clip !== i.clip && i.y > 2) { const o = i.o ?? (i.o = this.order(i.clip)); if (o < now) behind = o === this.was ? Math.max(0, 1 - (t - this.turn) / 0.35) : 0; }
      if (behind <= 0) continue;
      const air = i.y - i.gy > 1.2, py = air ? i.y - 0.25 : i.gy + 0.03, lensK = this.camera ? Math.max(0, Math.min(1, (Math.hypot(i.x - this.camera.position.x, py - this.camera.position.y, i.z - this.camera.position.z) - 3.5) / 3)) : 1, sc = (i.big ? 2.3 : 1.4) * behind * lensK;      // (lensK: a wedge never swells into the lens - a shot that looks back at him runs over the ones ahead of him)
      if (lensK <= 0) continue;
      if (air) _e.set(0.35, i.seed * 2.4 + t * 0.5, 0.2); else _e.set(0, i.seed * 2.4, 0);
      _q.setFromEuler(_e); _p.set(i.x, py, i.z); _s.setScalar(sc);
      _m.compose(_p, _q, _s); this.mesh.setMatrixAt(n, _m);
      // the glint: a small star over the wedge, flaring up for a moment every couple of seconds
      const cd = this.camera ? Math.hypot(i.x - this.camera.position.x, py - this.camera.position.y, i.z - this.camera.position.z) : 0;
      const w = Math.max(0, Math.sin(t * 2.3 + i.seed * 5.1)), g = (0.3 + 0.8 * w ** 12) * sc * Math.max(0, Math.min(1, (36 - cd) / 12));      // (far crumbs: no star - a speck of light there only flickers)
      _p.y = py + 0.36 * sc; _s.setScalar(g); if (cq) _q.copy(cq);
      _m.compose(_p, _q, _s); this.glint.setMatrixAt(n++, _m);
    }
    this.mesh.count = n; this.glint.count = n; if (n) for (const m of [this.mesh, this.glint]) { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, n * 16); a.needsUpdate = true; }      // (only as many places as there are crumbs in sight, not all 460)
  }
}

// ---------------------------------------------------------------- clips
const lerpKeys = (keys, s, out) => {
  let a = keys[0], b = keys[keys.length - 1];
  if (s <= a.s) b = a; else if (s >= b.s) a = b;
  else for (let i = 0; i < keys.length - 1; i++) if (s >= keys[i].s && s <= keys[i + 1].s) { a = keys[i]; b = keys[i + 1]; break; }
  const k = a === b ? 0 : smooth((s - a.s) / (b.s - a.s));
  for (const key in RIG_DEFAULT) {
    const va = a[key] ?? RIG_DEFAULT[key], vb = b[key] ?? RIG_DEFAULT[key];
    out[key] = va + (vb - va) * k;
  }
  return out;
};

export class RunClip {
  constructor(game, o) {
    Object.assign(this, { type: 'run', speed: 13.5, s0: 0, hazards: [], events: [], camKeys: [{ s: 0 }], checkpoints: [], name: 'run' }, o);
    this.game = game; this.s1 = o.s1 ?? this.path.length; this.frame = {}; this.cam = {}; this.s = this.s0; this.ei = 0;
    this.checkpoints = [{ s: this.s0 }, ...this.checkpoints].sort((a, b) => a.s - b.s);
    this.events.sort((a, b) => a.s - b.s);
  }
  enter(fromS, prev = null) {
    const g = this.game; g.udTarget = 1;
    this.s = fromS ?? this.s0;
    this.ei = 0; while (this.ei < this.events.length && this.events[this.ei].s < this.s - 0.01) this.ei++; this.lastHint = null;      // (no hint left over from an attempt before)
    for (const h of this.hazards) h.reset(this.s, g);
    g.pickups.clearDyn(this, fromS ?? -Infinity); (this._trails || (this._trails = new Set())).clear();      // (a rewind keeps the trails laid before the restart: they were counted)
    g.player.lw = this.path.lw || L.lane; g.player.reset(prev?.type === 'run' && fromS === undefined ? g.player.lane : 0); g.mouse.setState('run', 0.08); g.mouse.override = null;      // (run straight on into the next run: he keeps his lane)
    this.onEnter?.(g, this);
    // (whatever is already under way as the run picks up is in its place in the very first picture - not switched off for a frame)
    for (const h of this.hazards) if (!h.off && !h.active && this.s >= h.sHit - h.lead && this.s <= h.sHit + (h.linger ?? 60)) { h.active = true; h.onShow?.(g, this); h.anim?.((h.sHit - this.s) / this.speed, 0, g, this); }
    this.path.at(this.s, this.frame); g.placeMouse(this.frame);
    // the shot is framed at once (a rewind cuts straight to it: the iris must open on him, not on where he was hit)
    lerpKeys(this.camKeys, this.s, this.cam); this.cam.turn = 0; this.onCam?.(g, this, this.cam); g.director.rig(this.frame, g.player.x, g.player.y, this.cam, 0);
    g.ui.showHud(true); g.ui.letterbox(false);
  }
  checkpointBefore(s) { let c = this.checkpoints[0]; for (const k of this.checkpoints) if (k.s <= s + 0.01) c = k; return c; }
  /** where to pick up again after threat h got him: about RETRY_LEAD s before it - never less than its own reading time
   *  (it plays from its cause: thrown, pushed in) - at a moment when nothing else is under way (no other threat between being
   *  set and being behind him), so nothing is ever replayed from mid-air. Never before `floor` (the section's start / check-point). */
  retryFrom(h, floor) {
    if (!h) return floor;
    // (a thing that only lies there, beside the middle he picks up in, has no cause to replay and nothing to read: he is only never put next to it)
    const sp = this.speed, win = (o) => (o.still && !o.lanes.includes(0) ? 0.3 : Math.max(o.aim === 'player' ? o.lockAt : 0, o.tele ?? 0, 0.9) + 0.04);
    const threats = this.hazards.filter((o) => o !== h && !o.off && (o.aim === 'player' || o.lanes.length) && o.sHit < h.sHit + 1);
    const free = (s) => s >= floor && !threats.some((o) => s > o.sHit - win(o) * sp && s < o.sHit + o.zone[1] + 0.1);
    const min = Math.max(RETRY_MIN, win(h) - 0.01);
    for (let lead = RETRY_LEAD; lead >= min; lead -= 0.02) { const s = Math.max(floor, h.sHit - lead * sp); if (free(s)) return s; }
    for (let s = h.sHit - RETRY_LEAD * sp; s > floor; s -= 0.25) if (free(s)) return s;
    return floor;
  }
  update(dt, dtReal) {
    const g = this.game, pl = g.player, path = this.path;
    this.s += this.speed * dt * (1 + (g.flowK || 0)) * g.hurtSpeed() * (this.pace ? this.pace(this.s) : 1) * g.fromRest(dt);      // (flowK: he is on a roll - Game.flow; hurtSpeed: he has just been hit)
    const locked = path.locked ? path.locked(this.s) : path.lockFrom !== undefined && this.s > path.lockFrom && this.s < path.lockTo;      // (Path3: several stretches)
    if (locked && !pl.locked) { pl.lane = 0; pl.locked = true; }
    else if (!locked && pl.locked) pl.locked = false;
    // what is under him: the top of a crate, a sack, a step - he can land on anything he can get up to, and runs off its far edge
    { let fl = 0, on = null; for (const h of this.hazards) if (h.active && !h.off) { if (h.floorAt) { const y = h.floorAt(pl, this.s); if (y !== null && y > fl) { fl = y; on = h; } } else if (h.top && h.under(pl, this.s) && h.top > fl) { fl = h.top; on = h; } }
      // (off the end of a slope: it throws him on, the faster the higher)
      if (this._ramp && !pl.air && on !== this._ramp.h) { const r = this._ramp; this._ramp = null; if (pl.y > r.y * 0.6) { pl._jump(r.launch); this.onLaunch?.(g, this); } }
      if (on?.on?.ramp && on.on.launch && !pl.air) this._ramp = { h: on, launch: on.on.launch, y: on.on.ramp[1] }; else if (pl.air) this._ramp = null;
      pl.floor = fl; }
    pl.update(dt);
    const f = path.at(this.s, this.frame);
    g.placeMouse(f);
    // animation state
    const hop = path.yFn?.air ? path.yFn.air(this.s) : null;
    const m = g.mouse;
    this.place?.(g, this, dt);      // (he is on something that carries him: film/kitchen.js Sled)
    if (this.pose?.(g, this, dt)) { /* the clip has its own way of holding him */ }
    else if (hop) { m.setState('air', 0.07); g.mparams.u = hop.u; g.mparams.vy = hop.vy; this.wasHop = true; }
    else {
      if (this.wasHop) { this.wasHop = false; m.land(0.8); g.fx.dust(m.root.position.x, f.y, m.root.position.z, 4, 2.5); g.audio?.sfx('land', 0.6); }
      if (pl.air) { m.setState('air', 0.06); g.mparams.u = pl.jumpU; g.mparams.vy = pl.vyN; }
      else if (pl.sliding) { m.setState('slide', 0.05); g.mparams.u = pl.slideU; }
      else m.setState('run', 0.09);
    }
    g.mparams.lateral = -pl.vx; g.mparams.runRate = RUN_RATE * (1 + 0.6 * (g.flowK || 0));
    while (this.ei < this.events.length && this.events[this.ei].s <= this.s) this.events[this.ei++].fn(g, this);
    // hazards: gather what is about to land, so slow-motion and the swipe hint consider everything at once
    let slow = 1, need = null, needT = 1e9, needH = null; const blocked = this._blocked || (this._blocked = new Set()), hot = this._hot || (this._hot = new Set()), blockT = this._blockT || (this._blockT = new Map()); blocked.clear(); hot.clear(); blockT.clear();
    const trails = this._trails || (this._trails = new Set());
    for (const h of this.hazards) {
      const was = h.passed, r = h.update(this.s, dt, g, this);
      if (g.state !== 'play') return;
      if (!was && h.passed && !h.off) g.passedThreat(h, this);
      // the crumbs answer "which way": as soon as a threat is set, a trail is laid along the safe way through it
      if (!h.off && !h.passed && h.locked && h.lanes.length && !trails.has(h)) { const tti = (h.sHit - this.s) / this.speed; if (tti > 0.12 && tti < 1.7) { trails.add(h); g.trail(this, h); } }
      if (!r) continue;
      if (r.blocked) { const tb = (h.sHit - this.s) / this.speed; for (const l of r.blocked) { blocked.add(l); if (r.hot) hot.add(l); if (!(blockT.get(l) <= tb)) blockT.set(l, tb); } }
      if (r.danger) { const tti = (h.sHit - this.s) / this.speed; if (tti < needT) { needT = tti; need = r.need; needH = h; } if (r.slow < slow) slow = r.slow; }      // (two threats in reach: the nearer one first)
    }
    // (REACT: the ease from just before the first tell of any threat ahead until it has passed)
    let rk = 0;
    for (const h of this.hazards) { if (h.off || h.passed || h.noReact) continue; const t = (h.sHit - this.s) / this.speed, tell = Math.max(h.lockAt, h.tele) + REACT.pre; rk = Math.max(rk, smooth((tell + REACT.ramp - t) / REACT.ramp) * (1 - smooth((-0.05 - t) / 0.25))); }
    // (v76) a thrown thing still in the air has its own shadow under it (no mark where it will land)
    for (const h of this.hazards) { const m = h.mesh; if (h.to && h.land !== undefined && m && m.visible && h.locked && !h.off && (h.sHit - this.s) / this.speed > h.land) g.markers.shade(m.position.x, m.position.y, m.position.z, 0.9, h.to.y, 9); }
    { let ud = 0;
      for (const h of this.hazards) {
        if (h.off || h.passed || !h.locked || h.noUD || (h.kind !== 'low' && h.kind !== 'high') || !(h.lanes.length === 3 || h.lanes.includes(pl.lane))) continue;
        const t = (h.sHit - this.s) / this.speed, tn = t - h.zone[0] / this.speed; if (tn > UD.from || t < -UD.out) continue;
        ud = Math.max(ud, smooth((UD.from - tn) / (UD.from - UD.full)) * (1 - smooth(-t / UD.out)));
      }
      g.udTarget = 1 - (1 - UD.scale) * ud; }
    g.reactTarget = g.dodgeSlow ? 1 - REACT.ease * rk : 1;      // (v61: no easing of the world either - the reading comes earlier instead: READ_K)
    let hint = null;
    if (need === 'up' || need === 'down') hint = [need];
    else if (need === 'lane') {
      hint = [];
      if (pl.lane > -1 && !blocked.has(pl.lane - 1)) hint.push('left');
      if (pl.lane < 1 && !blocked.has(pl.lane + 1)) hint.push('right');
      // no free lane beside him: cross a lane that is only ABOUT to be hit, never one where something is landing this instant
      // (and never into a lane that something lands on before - or with - the threat he is getting out of the way of)
      if (!hint.length) for (const d of pl.lane <= 0 ? [1, -1] : [-1, 1]) { const l = pl.lane + d; if (l < -1 || l > 1 || hot.has(l) || (blockT.get(l) ?? 99) <= needT) continue; hint.push(d > 0 ? 'right' : 'left'); break; }
      // (v75: in an outer lane, the middle taken by the same standing thing and the far lane free - the delivery, the wine: two steps
      // across, through the middle while he is still short of it)
      if (!hint.length && pl.lane !== 0 && !blocked.has(-pl.lane) && !hot.has(0)) hint.push(pl.lane < 0 ? 'right' : 'left');
    }
    this.lastHint = hint; this.lastNeed = needH;
    // the world runs at its own speed while he dodges (the owner: no slow motion for dodging; the story beats keep theirs).
    // Side steps: the shadow says where it lands, the crumbs say which way. A JUMP or a SLIDE (the owner: "every time you have to go
    // down or jump, an arrow that makes it clear, like the big games in the world"): THE ARROW, until he has made the move.
    // (v75 - the owner: "the game should not explain whether to duck or jump": THE ARROW is gone from the whole film - the thing's own
    // look says it, and the breath of slow motion (UD) gives the time to read it. ?arrows=1: the tools' switch)
    if (!g.arrowsOn) g.ui.arrowOff?.();
    else if (this.name !== 'tutorial' && !this.noArrow) {
      if ((need === 'up' || need === 'down') && g.state === 'play') g.ui.arrow?.(need, clamp(1 - needT / (needH?.arrowT || 1.3)));
      else if (need === 'lane' && needH?.sideArrow && hint?.length === 1 && g.state === 'play') g.ui.arrow?.(hint[0], clamp(1 - needT / 1.3));      // (the plates: the one free lane)
      else g.ui.arrowOff?.();
    } else if (this.noArrow) g.ui.arrowOff?.();      // (v43, the owner: none at all in the uproar - the falling things themselves say where to go)
    g.slowTarget = g.dodgeSlow ? slow : 1;
    if (hint && !g.taught) { g.taught = true; g.ui.tip?.(); }
    const got = g.pickups.collect(this, this.s, pl.x, pl.y);
    if (got) g.addCheese(got);
    lerpKeys(this.camKeys, this.s, this.cam);
    // how far the route bends just ahead: the operator leads the turn
    { const fa = path.at(this.s + 6.5, this._fa || (this._fa = {})); let d = fa.heading - f.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.cam.turn = d; }
    this.onCam?.(g, this, this.cam);
    g.director.rig(f, pl.x, pl.y, this.cam, dt);
    this.onUpdate?.(g, this, dt);
    if (this.s >= this.s1 && g.state === 'play') g.nextClip();
  }
}

export class CineClip {
  constructor(game, o) { Object.assign(this, { type: 'cine', dur: 1, name: 'cine', skippable: false }, o); this.game = game; this.t = 0; }
  enter() { this.t = 0; const g = this.game; g.ui.hideHint(); g.slowTarget = 1; g.ui.showHud(!this.bars); g.ui.letterbox(!!this.bars); g.director.held(this.held ?? 0.7); g.mouse.lookBack = 0; this.onEnter?.(g, this); }
  update(dt, dtReal) {
    this.t += dt; const g = this.game;
    this.onUpdate?.(g, this, this.t, dt);
    if (this.t >= this.dur && g.state === 'play') { this.onExit?.(g, this); g.nextClip(); }
  }
}

// ---------------------------------------------------------------- the game
export class Game {
  constructor(app) {
    this.app = app; this.scene = app.scene; this.ui = app.uiLayer; this.audio = app.audio || null; this.ui.faces = (W, H) => this.faces(W, H);
    this.fx = new Fx(app.particles); { const g = this; Object.defineProperty(SPARE, 'clip', { configurable: true, get: () => g.clip?.name }); }
    this.people = []; this.cast = makeCast(app.models, this.people);
    const tier = app.quality.tier; this.lodDist = tier === 'high' ? 44 : tier === 'med' ? 34 : 24; this.shadowDist = tier === 'low' ? 30 : 42; [LENS.hi, LENS.mid, LENS.most, LENS.some] = tier === 'high' ? [21, 50, 6, 12] : tier === 'med' ? [16, 42, 5, 9] : [11, 32, 3, 7];      // (how near people keep their finest models)
    this.director = new Director(app);
    this.mouse = new Mouse(app.models, { tier: app.quality.tier }); this.mouse.addTo(this.scene);
    this.player = new Player();
    this.mparams = { u: 0, vy: 0, lateral: 0, runRate: 20.5 };
    this.rng = mulberry32(+(app.params?.get('seed') ?? 0) || (Math.random() * 1e9) | 0);
    this.fx.cheeseGeo = this.mouse.cheeseGeo;
    this.pickups = new Pickups(this.scene, this.fx); this.pickups.camera = app.camera; this.pickups.order = (c) => (this.clips ? this.clips.indexOf(c) : -1);
    this.state = 'boot'; this.timeScale = 1; this.slowTarget = 1; this.hitstop = 0; this.react = 1; this.reactTarget = 1;
    this.dodgeSlow = !!app.params?.has('oldgame'); this.arrowsOn = !!app.params?.has('arrows'); this.ud = 1; this.udTarget = 1;
    this.readK = this.dodgeSlow ? 1 : READ_K;      // (the rejected old level keeps its slow-motion dodges)
    // LIVES: the first hits only rewind him a couple of seconds (to just before what got him); the last one sends him back to the
    // start of the run, and he has them all again. ?lives=1: one hit = back to the start. &rewind=1 (tests) / oldgame: never back.
    this.maxLives = app.params?.has('rewind') || app.params?.has('oldgame') ? Infinity : Math.max(1, Math.round(+(app.params?.get('lives') ?? LIVES)) || LIVES);
    this.lives = this.maxLives; this.oneHit = this.maxLives <= 1;      // (oneHit: set at each hit - this one sends him back to the start)
    this.forgive = !app.params?.has('oldgame');      // the forgiving hit test (hazards.js): a near miss is a dodge
    this.burst = 0; this.close = 0; this.kickT = 0; this.bobK = 0;
    this.flow = 0; this.flowT = 0; this.flowK = 0;      // ON A ROLL: every clean dodge feeds it, a hit empties it. It is felt, not counted: he runs faster, stretches longer, the lens opens
    this.cheese = 0; this.fails = 0; this.playTime = 0; this.cheeseAtCp = 0;
    this.flash = 0;
    this.rampT = 0; this.rampScale = 1; this.dofWant = 0; this.tension = 0;
    // soft contact shadow under the hero
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob(0, 1.5), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 2; this.scene.add(this.blob);
    this.groundY = 0;
    this.markers = new Markers(this.scene); this.seen = {};
    this.focusPoint = new THREE.Vector3(); this.focusSet = false; this.dofRange = 9;
    this.debris = new Debris(this, this.scene);

    const lvl = app.params?.has('oldgame') ? buildLevel(this) : buildStory(this);      // the new film; the rejected one only behind ?oldgame=1
    this.clips = lvl.clips; this.level = lvl;
    this.ci = 0; this.clip = null; this.cp = { ci: lvl.firstRun, s: null };

    const pl = this.player, m = this.mouse;
    pl.on((type, a) => {
      const p = m.root.position, gy = this.groundY;
      if (type === 'jump') { this.fx.dust(p.x, gy, p.z, 4, 2.2); this.audio?.sfx('jump'); }
      else if (type === 'land') { m.land(a); this.fx.dust(p.x, gy, p.z, 5, 3); this.fx.ring(p.x, gy, p.z, 2.2); this.audio?.sfx('land', a); this.director.punch(2.4); this.burst = Math.max(this.burst, 0.6); }
      else if (type === 'drop') { this.audio?.sfx('swish', 0.4); }
      else if (type === 'lane') { this.audio?.sfx('swish'); const f = this.clip.frame; this.fx.dust(p.x - f.rx * a * 0.4, gy, p.z - f.rz * a * 0.4, 3, 3, 0.6); this.director.punch(0.9); }
      else if (type === 'bump') { m.bump(1); this.audio?.sfx('bump'); }
      else if (type === 'slide') { this.audio?.sfx('slide'); this.fx.dust(p.x, gy, p.z, 4, 3); this.director.punch(1.6); this.burst = Math.max(this.burst, 0.5); }
      else if (type === 'dive') this.audio?.sfx('swish');
    });
    app.input.on((type, a, b) => this.onInput(type, a, b));
    // pause: the button in the corner, Esc / P, or leaving the tab (he waits on the pause card when you come back)
    this.paused = false;
    this.ui.bindPause({ toggle: () => this.setPause(!this.paused), resume: () => this.setPause(false), restart: () => { this.setPause(false); this.startRun(true); }, mute: () => this.audio?.toggleMute() ?? false });
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; if (this.hidden) this.setPause(true); this.audio?.setPaused(this.hidden || this.paused); });
  }
  canPause() { return this.state === 'play' || this.state === 'fail'; }
  setPause(p) {
    p = !!p && this.canPause(); if (p === this.paused) return;
    this.paused = p; this.audio?.setPaused(p || !!this.hidden); this.ui.showPause(p, p ? this.app.quality?.report?.() : '');
    if (p) this.app.diary?.write('pause');
  }

  // ----- flow
  showTitle() {
    this.state = 'title'; this.ui.showTitle(true); this.ui.showHud(false); this.ui.letterbox(false);
    this.level.titleShot(this, 0); this.director.cut();
    this.mouse.root.visible = this.level.titleMouse?.(this) ?? true;
  }
  startRun(skipIntro = false) {
    if (this.state !== 'title') this.app.diary?.run(); this.app.quality?.clear?.();
    this.cheese = 0; this.fails = 0; this.playTime = 0; this.cheeseAtCp = 0; this.ui.setCheese(0, false);
    this.lives = this.maxLives; this.ui.setLives?.(this.lives, this.maxLives);
    this.rng = mulberry32(+(this.app.params?.get('seed') ?? 0) || (Math.random() * 1e9) | 0);
    this.seen = {}; this.sceneCi = undefined; this.cheeseAtScene = 0;
    this.pickups.restoreAll(); this.pickups.clearDyn();
    this.close = 0; this.burst = 0; this.ui.setClose?.(0); this.hurtSt = null; this.safeT = 0; this.debris.clear();
    this.level.reroll?.(this);
    this.ui.showTitle(false); this.ui.hideResults(); this.ui.clearBubbles();
    this.app.gfx.iris.r = 9; this.slowTarget = 1; this.udTarget = 1; this.timeScale = 1; this.rewound = false;
    // (AGAIN from the end card: where a hit sends him - round 2, past the tutorial's lessons, which he has been through)
    // (a chapter link: window.__startAt / ?from=<clip> - the run starts there, and a restart or AGAIN goes back there, not to the top)
    const from = (typeof window !== 'undefined' && window.__startAt) || this.app.params?.get('from'), fci = from ? this.clips.findIndex((c) => c.name === from) : -1;
    this.chapter = fci >= 0 ? { clip: from, s: undefined } : null;
    const R = this.chapter || (skipIntro ? this.level.retry : null), rci = R ? this.clips.findIndex((c) => c.name === R.clip) : -1;
    this.state = 'play'; this.ci = rci >= 0 ? rci : skipIntro ? this.level.firstRun : 0; this.cp = { ci: this.chapter && this.clips[this.ci].type === 'run' ? this.ci : this.level.firstRun, s: null };
    this.level.restart?.(this);      // (AGAIN from the end card: nothing of the last run left about either)
    this.director.cut(); this.clip = this.clips[this.ci]; this.clip.enter(rci >= 0 ? R.s : undefined);
    this.director.cut();
    this.audio?.startMusic();
  }
  nextClip() {
    this.ui.arrowOff?.();
    this.ci++;
    if (this.ci >= this.clips.length) { this.finish(); return; }
    const prev = this.clip; prev?.leave?.(this, prev); this.clip = this.clips[this.ci];
    this.clip.enter(undefined, prev);
    if (this.clip.prime) this.clip.onUpdate?.(this, this.clip, 0, 0);      // (v56: a cut's first frame is already the new shot - its lens set before the director moves)
    if (this.clip.type === 'run') { this.cp = { ci: this.ci, s: this.clip.s0 }; this.cheeseAtCp = this.cheese; }
    // (v61: a new scene - the storeroom, the dining room, the alley - is a fresh start: all his hearts back, and that is where the last one sends him)
    if (this.level.returns?.includes(this.clip.name)) { this.sceneCi = this.ci; this.cheeseAtScene = this.cheese; }      // (a place to come back to inside a long scene: the hearts stay what they are)
    if (this.level.scenes?.includes(this.clip.name)) { this.sceneCi = this.ci; this.cheeseAtScene = this.cheese; if (this.lives < this.maxLives) { this.lives = this.maxLives; this.oneHit = this.maxLives <= 1; this.ui.setLives?.(this.lives, this.maxLives); } }
  }
  finish() {
    this.state = 'results';
    this.app.diary?.write('results');
    const total = this.pickups.total, pct = this.cheese / Math.max(1, total);
    const stars = 1 + (this.fails <= 2 ? 1 : 0) + (this.fails === 0 && pct > 0.6 ? 1 : 0);
    this.ui.showHud(false); this.ui.hideHint();
    this.ui.showResults({ cheese: this.cheese, total, fails: this.fails, time: this.playTime, stars, ...(this.level.end || {}) }, () => this.startRun(true));
    this.audio?.sfx('win');
  }
  addCheese(n) { this.cheese += n; this.ui.setCheese(this.cheese); this.audio?.sfx('cheese', this.cheese); }
  /** lay the crumbs of the safe way through threat h: the free lane nearest him (step aside), an arc over it (jump), a line
   *  low under it (slide). Other threats close by keep their lanes out of it. */
  trail(clip, h) {
    if (h.noTrail) return;      // (the owner: "they don't really come at him" - here the cheese runs on into them: he has to break away himself)
    const pl = this.player, sp = clip.speed, s0 = Math.max(clip.s + 6, h.sHit - 1.0 * sp), s1 = h.sHit + (h.zone?.[1] ?? 1) + 3, pk = this.pickups;
    const taken = _taken; taken.clear(); for (const l of h.lanes) taken.add(l);
    if (h.kind === 'lane') for (const o of clip.hazards) if (o !== h && !o.off && o.kind === 'lane' && o.locked && !o.passed && Math.abs(o.sHit - h.sHit) < 0.7 * sp) for (const l of o.lanes) taken.add(l);
    if (h.kind === 'lane' || (h.kind === 'low' && h.lanes.length < 3 && !taken.has(pl.lane))) {
      let lane = null; for (const l of [pl.lane, pl.lane - 1, pl.lane + 1, -pl.lane, 0]) if (l >= -1 && l <= 1 && !taken.has(l)) { lane = l; break; }
      if (lane === null) return;
      for (let s = s0; s <= s1; s += 2.5) pk.add(clip, s, lane, 0.95, false, true);
    } else if (h.kind === 'low') {
      const a = h.sHit - 0.3 * sp, b = h.sHit + 0.3 * sp;      // (the arc of a jump that clears it)
      for (let s = s0; s <= s1; s += 2.5) { const u = clamp((s - a) / (b - a)); pk.add(clip, s, pl.lane, 0.95 + 2.8 * 4 * u * (1 - u), false, true); }
    } else for (let s = s0; s <= s1; s += 2.5) pk.add(clip, s, pl.lane, 0.7, false, true);
  }
  /** he just got past a threat: if it was in the next lane (or he went over / under it), a close shave - a whoosh, a flash at
   *  that edge of the screen, the counter ticks, and a burst of speed */
  passedThreat(h, clip) {
    if (h.noClose) return;      // (the lap: only a LATE dodge is a close shave there - lap.js)
    const pl = this.player; let side = 0, close = false;
    if (h.closest !== undefined) { close = h.close; side = h.lat !== undefined && h.kind === 'lane' ? Math.sign(h.lat - pl.x) : 0; }      // (film/stage.js: a thing with a body - how much air there really was between them)
    else if (h.kind === 'lane') { for (const l of h.lanes) if (Math.abs(l - pl.lane) === 1) { close = true; side = l - pl.lane; } }
    else close = h.lanes.length > 0;
    if (!close || this.state !== 'play') return;
    const f = clip.frame, facing = this.director.right.x * f.rx + this.director.right.z * f.rz < 0 ? -1 : 1;
    this.close++; this.burst = 1; this.flow = Math.min(1, this.flow + 0.2); this.flowT = 1.6; this.director.punch(3);
    this.ui.nearMiss?.(this.close, side * facing); this.audio?.sfx('whoosh', 0.8);
    const L = this.app.gfx.look, sd = side * facing; if (sd <= 0) L.edgeL = 1; if (sd >= 0) L.edgeR = 1;      // (the light at the edge it passed: drawn by the grade, on the game's clock)
  }

  /** -1 when the lens looks back at him (his right is then the screen's left) */
  get mirror() { const f = this.clip?.frame; return f && this.director.right.x * f.rx + this.director.right.z * f.rz < 0 ? -1 : 1; }
  /** where the faces are on the screen, and the hero: { x, y, w, h (half sizes), k (how much it matters) } in the screen's points (the speech bubbles stay off them: src/ui/ui.js) */
  faces(W, H) {
    const c = this.app.camera, out = [], v = new THREE.Vector3(), T = Math.tan(c.fov * Math.PI / 360), add = (r, up, dn, k, id) => { v.applyMatrix4(c.matrixWorldInverse); if (v.z > -1.5) return; const s = H / 2 / T / -v.z, x = W / 2 + v.x * s, y = H / 2 - v.y * s, h = (up + dn) / 2 * s, w = r * s; if (h < 9 || h > H * 0.45 || x + w < 0 || x - w > W || y + h < 0 || y - h > H) return; out.push({ x, y: y - (up - dn) / 2 * s, w, h, k, id }); };
    c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    for (const h of HUMANS) { let o = h.root, on = !!o.parent; for (; o && on; o = o.parent) on = o.visible; if (!on) continue; h.headPos(v); add(2.1 * h.opt.scale, 1.9, 2.5, 1, h); }
    const m = this.mouse?.root; if (m?.visible) { m.getWorldPosition(v); v.y += 1.1; add(1.5, 1.3, 1.1, 1.5, m); } return out;
  }
  onInput(type, a, b) {
    const pl = this.player;
    if (type === 'upEnd') { pl.upHeld = false; return; }
    if (type === 'downEnd') { pl.downHeld = false; return; }
    if (type === 'release') { pl.letGo(a * this.mirror); return; }
    if (type === 'pause') { this.setPause(!this.paused); return; }
    if (this.paused) return;
    if (type === 'steer') {
      if (this.state === 'play' && this.clip.type === 'run') { const m = this.mirror; if (m !== this._mir) { this._mir = m; pl.grip = null; } pl.steer(a * m, b); }
      else if (Math.abs(a) >= 1 && this.state === 'fail') this.pend = { type: a < 0 ? 'left' : 'right', t: this.clockT, open: this.rewound };
      return;
    }
    if (this.state === 'title') { if (type === 'tap' || type === 'up') { this.audio?.unlock(); this.startRun(false); } return; }
    // a swipe while he cannot act (the iris after a hit, the last instant of a cut) is kept for a moment: if the run picks up
    // within IN_BUF it is done then (a swipe a beat early is never lost)
    if (type !== 'tap' && (this.state === 'fail' || (this.state === 'play' && this.clip.type === 'cine'))) this.pend = { type, t: this.clockT, open: this.state === 'fail' && this.rewound };      // (open: made while the iris opens on the restart - it is done as he runs)
    if (this.state !== 'play') return;
    if (this.clip.type === 'cine') { if (this.clip.skippable && type === 'tap' && this.clip.t > 1.0) { this.clip.onExit?.(this, this.clip); this.nextClip(); } return; }
    if (type === 'tap') return;
    if (this.clip.type !== 'run') return;
    let dir = type;
    if ((type === 'left' || type === 'right') && this.mirror < 0) dir = type === 'left' ? 'right' : 'left';      // (moves are screen-relative)
    if (type === 'up') pl.upHeld = true; else if (type === 'down') pl.downHeld = true;
    pl.input(dir);
  }

  placeMouse(f) {
    const pl = this.player, r = this.mouse.root, bk = (f.bank || 0) * pl.x;      // (Path3: up a wall he is pitched nose up; across an awning the lanes tilt)
    r.position.set(f.x + f.rx * pl.x, f.y + pl.y + bk, f.z + f.rz * pl.x);
    r.rotation.set(-(f.pitch || 0), f.heading, 0, 'YXZ');
    this.onWall = Math.abs(f.pitch || 0) > 0.75;
    this.groundY = f.y + bk + (pl.floor || 0);
  }
  /** called by checkpoints inside a run */
  setCheckpoint(clip, s) { this.cp = { ci: this.clips.indexOf(clip), s }; this.cheeseAtCp = this.cheese; }

  /** the hero got hit: play the gag, iris out, rewind to the last checkpoint */
  fail(kind = 'squash', info = {}) {
    if (this.state !== 'play') return;
    // debug (?immortal=1): the threat lands on him and he runs on - for filming every threat un-dodged
    if (this.app.params?.has('immortal')) { const h = info.hazard; if (h && !h._imm) { h._imm = true; this.flash = 0.5; this.director.impact(0.5, 0, 0.3); this.fx.stars(this.mouse.root.position.x, this.mouse.root.position.y + 1, this.mouse.root.position.z, 8); } return; }
    // THE FILM NEVER STOPS FOR A HIT: it costs a heart, he is knocked about - and he is up and running again in the same breath, the giants
    // right behind him. Only the last heart ends the attempt (the iris, and back to the start of the scene).
    if (this.safeT > 0 && !info.noLife) { if (info.hazard) { info.hazard.passed = true; info.hazard.impacted = true; } return; }
    if (!info.noLife && this.lives > 1 && this.clip?.type === 'run' && !this.clip.hardHits && !info.hazard?.hard) { this.hurt(kind, info); return; }
    this.state = 'fail'; this.failT = 0; this.failKind = kind; this.failInfo = info; this.fails++; this.pend = null;
    this.failS = this.clip?.s;
    if (info.noLife) this.oneHit = false;      // (the lap: the chef caught him - no heart, back to the check-point)
    else { this.lives--; this.oneHit = this.lives <= 0; this.ui.setLives?.(Math.max(0, this.lives), this.maxLives, true); }
    this.slowTarget = 1; this.udTarget = 1; this.timeScale = 1; this.hitstop = 0.11; this.rampT = 0; this.flow = 0; this.flowT = 0; this.player.upHeld = this.player.downHeld = false;
    this.ui.hideHint(); this.ui.fingerOff?.(); this.ui.arrowOff?.();      // (a hand showing the move goes with the hit: it comes back on the retry)
    this.director.impact(0.75, 0, 0.5); this.director.punch(5); this.mouse.lookBack = 0;
    this.flash = 0.5;
    const p = this.mouse.root.position;
    this.fx.stars(p.x, p.y + 1, p.z, 10);
    this.audio?.sfx('hit', kind); this.audio?.duck(1.2);
    navigator.vibrate?.(60);
    this.level.failAnim(this, kind, info);
  }
  /** hit, but not out: a heart goes, he is thrown / flattened / sent spinning for a moment (hurt.js) and runs on */
  hurt(kind, info) {
    const h = info.hazard, pl = this.player, p = this.mouse.root.position, f = this.clip.frame;
    const how = info.how || h?.how || (kind === 'flat' || kind === 'squash' ? 'flat' : h?.kind === 'low' ? 'trip' : h?.kind === 'high' ? 'bonk' : 'spin'), H = HURT[how];
    if (h) { h.passed = true; h.impacted = true; h.hurtBy = true; }
    this.failKind = kind; this.failInfo = info; this.fails++; this.lives--; this.oneHit = this.lives <= 0; this.ui.setLives?.(Math.max(0, this.lives), this.maxLives, true);
    this.safeT = H.dur + 0.9; this.flow = 0; this.flowT = 0; this.burst = 0; this.hitstop = Math.max(this.hitstop, 0.09); this.flash = 0.42;
    pl.upHeld = pl.downHeld = false; pl.buffer = null;
    // off to a line that is free, if he ran into something that stands in his own
    let side = 0;
    if (how === 'spin' || how === 'flat') {
      const taken = new Set(h?.lanes ?? []); for (const o of this.clip.hazards) if (o !== h && !o.off && !o.passed && o.kind === 'lane' && o.locked && o.sHit > this.clip.s - 2 && o.sHit < this.clip.s + 16) for (const l of o.lanes) taken.add(l);
      const free = [-1, 0, 1].filter((l) => !(h?.lanes ?? []).includes(l)); free.sort((a, b) => (taken.has(a) - taken.has(b)) * 9 + Math.abs(a - pl.lane) - Math.abs(b - pl.lane));
      if (how === 'spin' && free.length) { side = Math.sign(free[0] - pl.lane) || 1; pl.lane = free[0]; }
    }
    if (how === 'trip' && !pl.air) { pl._jump(0.44); } else if (how === 'bonk') pl._slide();
    const prev = this.mouse.override && !this.mouse.override.hurt ? this.mouse.override : this.mouse.override?.prev ?? null;
    const st = this.hurtSt = { t: 0, how, H, side }, ov = (t, dt, time) => { prev?.(t, dt, time); hurtPose(t, st, time); }; ov.hurt = true; ov.prev = prev; this.mouse.override = ov;
    this.mouse.setState('run', 0.05);
    const facing = this.director.right.x * f.rx + this.director.right.z * f.rz < 0 ? -1 : 1;
    this.director.impact(0.6, -side * facing || 0, 0.4); this.director.punch(5);
    this.fx.stars(p.x, p.y + 1, p.z, 9); this.fx.dust(p.x, this.groundY, p.z, 6, 4, 0.6);
    this.audio?.sfx('hit', kind); this.audio?.duck(0.5); navigator.vibrate?.(55);
    this.clip.onHurt?.(this, this.clip, how, h); this.level.onHurt?.(this, how, h);
  }
  /** how fast he gets on, just after a hit (1: as ever; below 0: thrown back) */
  hurtSpeed() { const st = this.hurtSt; return st ? st.H.speed(st.t) : 1; }
  _hurtUpdate(dt) {
    this.safeT = Math.max(0, (this.safeT || 0) - dt); const st = this.hurtSt; if (!st) return;
    st.t += dt; this.mouse.squashExtra = st.H.squash ? st.H.squash(st.t) : 1;
    if (st.t >= st.H.dur) { this.hurtSt = null; this.mouse.squashExtra = 1; if (this.mouse.override?.hurt) this.mouse.override = this.mouse.override.prev; }
  }
  updateFail(dt, dtReal) {
    this.failT += dtReal;
    this.level.failUpdate?.(this, this.failKind, this.failT, dt);
    const g = this.app.gfx, m = this.mouse.root.position;
    // iris closes on the hero, then we rewind
    const sp = _p.set(m.x, m.y + 0.8, m.z).project(this.app.camera);
    const T1 = FAIL_GAG + FAIL_CLOSE;
    if (this.failT > FAIL_GAG && this.failT < T1) {
      g.iris.x = clamp(sp.x * 0.5 + 0.5, 0.1, 0.9); g.iris.y = clamp(sp.y * 0.5 + 0.5, 0.1, 0.9);
      g.iris.r = lerp(1.4, 0, ease.inCubic((this.failT - FAIL_GAG) / FAIL_CLOSE));
    } else if (this.failT >= T1 && !this.rewound) {
      this.rewound = true; g.iris.r = 0;
      this.restoreCheckpoint();
    } else if (this.failT >= T1 + 0.04) {
      const open = this.oneHit ? RETRY_OPEN : FAIL_OPEN, k = (this.failT - T1 - 0.04) / open;      // (a rewind: the world holds still while it opens, he sees what is coming before it moves. A restart: what comes first is already on its way)
      if (this.oneHit) this.level.retryPreroll?.(this, Math.max(0, open * (1 - k)), dt);
      const sp2 = _p.set(m.x, m.y + 0.8, m.z).project(this.app.camera);
      g.iris.x = clamp(sp2.x * 0.5 + 0.5, 0.1, 0.9); g.iris.y = clamp(sp2.y * 0.5 + 0.5, 0.1, 0.9);
      g.iris.r = lerp(0, 1.5, ease.outCubic(k));
      if (k >= 1) { g.iris.r = 9; this.rewound = false; this.state = 'play'; }
    }
  }
  restoreCheckpoint() {
    if (this.oneHit && this.level.retry) { this.restartRun(); return; }
    const cp = this.cp, clip = this.clips[cp.ci], h = this.failInfo?.hazard;
    // not back to the start of the section: a couple of seconds before what got him (RunClip.retryFrom)
    let s = cp.s ?? clip.s0 ?? 0;
    if (this.failInfo?.toCp) { /* (the lap: exactly the check-point) */ }
    else if (clip === this.clip && clip.type === 'run' && h && clip.hazards.includes(h)) s = clip.retryFrom(h, Math.max(s, clip.retryFloor ?? -Infinity));      // (retryFloor: a run whose first steps cannot be cut to - the lens would stand behind the path's start)
    // (a blow that is not one of the run's threats - the mop on the climb: a couple of seconds before where it got him, not the section's start)
    else if (clip === this.clip && clip.type === 'run' && this.failS !== undefined) s = clip.retryFrom({ sHit: this.failS, aim: null, lanes: [], zone: [0, 0] }, s);
    this.retryS = s;
    this.cheese = Math.max(0, this.cheese - this.pickups.takeBack(clip, s)); this.ui.setCheese(this.cheese, false);
    this.ci = cp.ci; this.clip = clip;
    this.app.particles.clear(); this.ui.clearBubbles();
    this.mouse.squashExtra = 1; this.mouse.cheeseVisible = true; this.mouse.root.visible = true; this.mouse.override = null;
    this.level.failReset?.(this);
    this.clip.enter(s);
    this.mouse.resetTail();
    this.director.cut();
    this.frozen = 0.001;
  }

  /** ONE HIT = BACK TO THE START: the run again from the level's retry point (the opening is not played again: he already has the
   *  cheese), as it was at the start - the same roll of the dice (he meets the same run again), every crumb back, the count at 0,
   *  nothing of the attempt left lying about or standing where it was. What is kept: how often he was caught, and the clock. */
  restartRun() {
    const R0 = this.chapter || this.level.retry, c0 = Math.max(0, this.clips.findIndex((c) => c.name === R0.clip));
    const atScene = this.sceneCi !== undefined && this.sceneCi > c0;      // (v61: back to the start of the scene he is in, not the top of the film)
    const ci = atScene ? this.sceneCi : c0, clip = this.clips[ci], R = atScene ? { clip: clip.name, s: clip.type === 'run' ? clip.s0 : undefined } : R0, keep = atScene ? this.cheeseAtScene || 0 : 0;
    this.cheese = keep; this.cheeseAtCp = keep; this.ui.setCheese(keep, false); this.close = 0; this.burst = 0; this.ui.setClose?.(0);
    this.hurtSt = null; this.safeT = 0; this.debris.clear(); this.pickups.restoreAll(); this.pickups.clearDyn(); this.seen = {}; this.slowTarget = 1; this.udTarget = 1; this.timeScale = 1;
    this.retryS = R.s; this.ci = ci; this.clip = clip; this.cp = { ci, s: R.s };
    this.lives = this.maxLives; this.ui.setLives?.(this.lives, this.maxLives);      // (back at the start: all his lives again)
    this.app.particles.clear(); this.ui.clearBubbles();
    this.mouse.squashExtra = 1; this.mouse.cheeseVisible = true; this.mouse.root.visible = true; this.mouse.override = null; this.mouse.lookBack = 0;
    this.level.failReset?.(this);
    this.level.restart?.(this);      // (every clip's threats and people back to where they were at the start)
    this.director.cut();      // (before the clip frames its shot: the lens takes the run's own heading, not the one it died facing)
    clip.enter(R.s); { const n = clip.type === 'run' ? Math.min(...clip.hazards.map((h) => h.sHit).filter((q) => q > clip.s)) : 1e9; this.restT = (n - clip.s) / (clip.speed || 1) < 1.2 ? 0 : undefined; }
    this.mouse.resetTail();
    this.director.cut();
  }

  /** back at the start of a scene where something is close at once he sets off from where he stands: half a second more to see it coming */
  fromRest(dt) { if (this.restT === undefined || this.restT > 1.1) return 1; this.restT += dt; const k = Math.min(1, this.restT / 1.1); return 0.22 + 0.78 * k * k * (3 - 2 * k); }

  // ----- per frame
  update(dtReal) {
    this.ui.showPauseBtn(this.canPause());
    if (this.hidden || this.paused) return;
    this.clockT = (this.clockT || 0) + dtReal;
    // time scale: slow motion + hit-stop
    let slowWant = this.dodgeSlow ? this.slowTarget : 1;      // (v61: the film has none - clips may still ask, it is not done)
    if (this.rampT > 0) { this.rampT -= dtReal; if (this.state === 'play') slowWant = Math.min(slowWant, this.rampScale); }
    this.timeScale = damp(this.timeScale, slowWant, slowWant < this.timeScale ? 16 : 7, dtReal);
    let ts = this.timeScale;
    if (this.hitstop > 0) { this.hitstop -= dtReal; ts = 0.02; }
    this.react = damp(this.react, this.state === 'play' && this.clip?.type === 'run' ? this.reactTarget : 1, 6, dtReal);
    this.ud = damp(this.ud ?? 1, this.state === 'play' && this.clip?.type === 'run' ? (this.udTarget ?? 1) : 1, UD.rate, dtReal);      // (over / under: UD)
    const dt = dtReal * ts * this.react * this.ud;
    const look = this.app.gfx.look;
    const slowK = clamp((1 - this.timeScale) / 0.7);
    look.focus = damp(look.focus, this.state === 'play' ? slowK : 0, 10, dtReal);
    look.sat = 1.1 - 0.22 * look.focus; look.ca = 0.012 * look.focus + this.director.trauma * 0.02;
    this.flash = Math.max(0, this.flash - dtReal * 3.2); look.flash = this.flash * 0.6;

    this.markers.begin(dtReal);
    this._hurtUpdate(dt);
    if (this.state === 'play') {
      this.playTime += dtReal;
      this.clip.update(dt, dtReal);
    } else if (this.state === 'fail') {
      this.updateFail(dt, dtReal);
    } else if (this.state === 'title') {
      this.titleT = (this.titleT || 0) + dtReal;
      this.level.titleShot(this, this.titleT);
    } else if (this.state === 'results') {
      this.level.resultsShot?.(this, dt);
    }
    this.markers.end();
    if (this.pend && this.state === 'play' && this.clip.type === 'run') { const p = this.pend; this.pend = null; if (p.open || this.clockT - p.t <= IN_BUF) this.onInput(p.type); }
    this.level.update?.(this, dt, dtReal);
    this.mouse.groundY = this.onWall && this.state === 'play' && this.clip?.type === 'run' ? -1e9 : this.groundY;      // (on a wall his tail hangs free)
    this.mouse.setDetail(this.state !== 'play' || !!this.clip.closeup);      // (the title and the results are close shots of him: the fine model on every phone)
    this.mparams.stretch = this.state === 'play' && this.clip.type === 'run' ? 0.07 + 0.08 * this.burst : 0;      // (at full gallop he stretches out long)
    this.mouse.update(dt, this.mparams);
    // contact shadow
    const mp = this.mouse.root.position, h = Math.max(0, mp.y - this.groundY);
    const bs = 1.5 * (this.mouse.size / 1.55) * (1 + h * 0.12) * (this.mouse.root.visible && !(this.onWall && this.clip?.type === 'run') ? 1 : 0);
    this.blob.position.set(mp.x, this.groundY + 0.035, mp.z); this.blob.scale.set(bs, bs, 1);
    this.blob.material.opacity = 0.55 / (1 + h * 0.35);
    this.debris.update(dt);
    this.pickups.update(dt, mp, this.clip, this.clip && this.clip.type === 'run' ? this.clip.s : -1e9);
    this.director.update(dt, dtReal);
    // SPEED: thin streaks at the screen's edges (stronger in a burst), dust kicked up behind his feet, a gallop bob in the lens
    {
      const run = this.state === 'play' && this.clip.type === 'run', m = this.mouse, grounded = run && !this.player.air && !this.player.sliding && m.state === 'run' && !this.onWall;
      this.burst = Math.max(0, this.burst - dtReal * 1.4); this.flowT -= dtReal; if (this.flowT < 0) this.flow = Math.max(0, this.flow - dtReal * 0.22);
      this.flowK = damp(this.flowK, run ? 0.06 * this.flow + 0.08 * this.burst : 0, 8, dtReal);
      const want = run ? 0.1 + 0.12 * this.flow + 0.3 * this.burst : this.state === 'play' ? (this.clip.streaks ?? 0) : 0;
      look.speed = damp(look.speed ?? 0, want, 5, dtReal);
      look.edgeL = Math.max(0, (look.edgeL ?? 0) - dtReal * 3.5); look.edgeR = Math.max(0, (look.edgeR ?? 0) - dtReal * 3.5);
      if (grounded && dt > 0) {
        this.kickT -= dt;
        if (this.kickT <= 0) { this.kickT = 0.11; const r = m.root, h = r.rotation.y, bx = -Math.sin(h), bz = -Math.cos(h); this.fx.kick(mp.x + bx * 1.5, this.groundY, mp.z + bz * 1.5, bx, bz); }
      }
      this.bobK = damp(this.bobK, grounded ? 1 : 0, 6, dtReal);
      if (this.bobK > 0.01) { const cam = this.app.camera, ph = m.phase; cam.position.y += this.bobK * (0.09 * Math.sin(ph) + 0.03 * Math.sin(ph * 2 + 1)); cam.position.x += this.bobK * 0.04 * Math.sin(ph * 0.5); cam.updateMatrixWorld(); }
    }
    // depth of field: on for the scripted shots, focused on the hero unless the shot says otherwise
    {
      const cam = this.app.camera, cine = this.state === 'play' && this.clip.type === 'cine';
      const want = cine ? (this.clip.dof ?? 1) : (this.state === 'title' || this.state === 'results' ? 0.8 : this.dofWant);
      this.dofWant = 0;
      look.dof = damp(look.dof, want, want > look.dof ? 8 : 5, dtReal);
      if (!this.focusSet) this.focusPoint.set(mp.x, mp.y + 1, mp.z);
      this.focusSet = false;
      const fwd = _p.set(0, 0, -1).transformDirection(cam.matrixWorld);
      const fd = Math.max(0.5, (this.focusPoint.x - cam.position.x) * fwd.x + (this.focusPoint.y - cam.position.y) * fwd.y + (this.focusPoint.z - cam.position.z) * fwd.z);
      look.dofFocus = this.director.cutFrame ? fd : damp(look.dofFocus, fd, 12, dtReal);
      look.dofRange = Math.max(2.5, fd * 0.9) * (this.dofScale ?? 1);
    }
    // level of detail for the cast: light meshes and no shadows when they are far from the camera
    const cam = this.app.camera, cp = cam.position;
    _proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _frustum.setFromProjectionMatrix(_proj);
    for (const h of this.people) {
      if (!h.root.visible) continue;
      const hp = h.root.position, sc = h.opt.scale, d = Math.hypot(hp.x - cp.x, hp.z - cp.z);
      _sphere.center.set(hp.x, hp.y + 14 * sc, hp.z); _sphere.radius = 19 * sc;
      h.skin.visible = _frustum.intersectsSphere(_sphere);
      h.setLod(d > this.lodDist); h.setShadows(d < this.shadowDist);
    }
    // the frame tightens a little whenever time slows: thin bars creep in
    this.tension = damp(this.tension, this.state === 'play' && this.clip.type === 'run' ? clamp((1 - this.slowTarget) * 1.6) : 0, 7, dtReal);
    this.ui.tense?.(this.tension);
    this.ui.update(dtReal);
    this.audio?.update(dtReal, this.timeScale);
    this.app.focus.copy(mp);
    return dt;
  }

  // world position -> 0..1 screen coordinates (for speech bubbles)
  screen(x, y, z, out = {}) {
    _p.set(x, y, z).project(this.app.camera);
    out.x = clamp(_p.x * 0.5 + 0.5, 0.16, 0.84); out.y = clamp(1 - (_p.y * 0.5 + 0.5), 0.12, 0.8); out.behind = _p.z > 1; out.off = out.behind || Math.abs(_p.x) > 0.98 || Math.abs(_p.y) > 0.98;
    return out;
  }
  /** a short speed ramp: time drops to `scale` for `dur` real seconds, then eases back */
  ramp(scale = 0.4, dur = 0.14) { this.rampScale = scale; this.rampT = Math.max(this.rampT, dur); }
  /** freeze the picture for a few frames on a big hit */
  stop(sec = 0.05) { this.hitstop = Math.max(this.hitstop, sec); }
  /** something slammed down at (x, z) right next to the hero: he flinches, the camera takes the knock.
   *  strength 0..1; big ones get a hit-stop, a speed ramp and a dolly-zoom */
  nearMiss(x, z, strength = 0.5) {
    if (this.state !== 'play') return;
    const m = this.mouse, p = m.root.position, f = this.clip.frame || {};
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d > 9) return;
    const k = strength * clamp(1.25 - d / 9), lat = dx * (f.rx ?? 1) + dz * (f.rz ?? 0), side = lat > 0.4 ? 1 : lat < -0.4 ? -1 : 0;
    const facing = this.director.right.x * (f.rx ?? 1) + this.director.right.z * (f.rz ?? 0) < 0 ? -1 : 1;
    m.flinch?.(0.5 + k, side);
    this.director.impact(0.14 + 0.3 * k, -side * facing, 0.25 * k);
    if (k > 0.45 && this.dodgeSlow) { this.ramp(0.42, 0.1 + 0.1 * k); this.stop(0.03 + 0.03 * k); }      // (no slow motion for a dodge: the world keeps its speed)
    if (k > 0.7) this.director.vertigo(7 + 5 * k, 0.7);
    if (k > 0.3) navigator.vibrate?.(12);
  }
  /** keep something other than the hero in focus for this frame */
  focusAt(x, y, z) { this.focusPoint.set(x, y, z); this.focusSet = true; }
  /** a line of dialogue over somebody's head. While a scene is `quiet` (the opening, run 1, the bowl) there is ONE voice: only lines
   *  marked lead are shown, one at a time, and only if whoever speaks is in the picture */
  say(text, x, y, z, opts) {
    const s = this.screen(x, y, z);
    if (this.quiet) { if (!opts?.lead || s.off) return null; this.ui.clearBubbles(); }
    return this.ui.bubble(text, s.x, s.y, opts);
  }
}
export { STR };
