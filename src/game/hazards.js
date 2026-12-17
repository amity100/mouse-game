// Things that try to flatten the hero. Every hazard is keyed to a distance along the run (sHit): its whole
// performance is a function of "seconds until impact", so it plays identically at any frame-rate or in slow motion.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { blob } from '../engine/textures.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU } from '../engine/util.js';

const _v = new THREE.Vector3(), _f = {};
const LONG_SPRING = 0.7;      // a crouched jump springs this long before the thing (player.js: the longest bound, less what it comes down past)
const PRE = { blocked: null, danger: false, hot: false, set(l, hot = false) { this.blocked = l; this.hot = hot; return this; } };
// FORGIVING HITS (the owner, with one hit = back to the start: "much more forgiving"): a near miss is a dodge. Only a rat clearly
// in the path is hit: well inside the lane it lands on (not just brushing its edge), well inside its length along the run, and
// for something low, under the top of a jump that has hardly started. (game.forgive: off for the old level)
export const FORGIVE = { lat: 0.36, along: 0.66, low: 0.62 };      // (v61: a little more forgiving, now that nothing slows down)

// ------------------------------------------------------------- ground markers: WHERE it lands - and WHEN
// No arrows in this film. What a falling / flying thing shows on the tiles (v63, the owner: "something smarter than a plain
// shadow"), three things at once:
//   1. ITS SHADOW, as before: soft and wide while the thing is high and far, a dark lane-sized slab as it comes down.
//   2. THE RIM: a thin line of warm light round exactly what it will cover - there from the first moment, at its final size. The
//      player reads at a glance WHICH lanes are taken (and that the others are not), on dark tiles and on lamp-lit ones alike:
//      the light sits on the shadow's own penumbra.
//   3. THE CLOSING RING: a second line, long and faint at first, that draws in at a steady pace and meets the rim in the very
//      frame the thing lands. So the mark is a clock as well: how far out the ring still is IS how long he has. In its last
//      fifth the rim goes white-hot.
function slabTex(box, soft) {          // a soft dark rounded slab, drawn once (no image files)
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), d = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const u = Math.abs(i - s / 2 + 0.5) / (s / 2), v = Math.abs(j - s / 2 + 0.5) / (s / 2), q = Math.hypot(Math.max(0, u - box), Math.max(0, v - box)) / (1 - box);
    const a = q >= 1 ? 0 : (1 - Math.min(1, Math.max(0, (q - (1 - soft)) / soft))) ** 1.6, k = (j * s + i) * 4;
    d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = a * 255;
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
// (the lines are drawn in the shader, in world units: the same thin line round a lane-sized mark and round a rolling pin's 9.5 x 1.8)
const RIM_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RIM_F = `uniform vec2 uHalf; uniform vec2 uPlane; uniform float uRad; uniform float uLine; uniform float uGlow; uniform float uFill; uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv;
float sdRR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = (vUv - 0.5) * uPlane; float d = sdRR(p, uHalf, uRad), l = d / uLine;
  float line = exp(-l * l), glow = uGlow * exp(-abs(d) / (uLine * 4.5)), fill = d < 0.0 ? uFill * (0.3 + 0.7 * smoothstep(-min(uHalf.x, uHalf.y), 0.0, d)) : 0.0;
  vec2 e = abs(vUv - 0.5) * 2.0; float edge = 1.0 - smoothstep(0.86, 1.0, max(e.x, e.y));
  gl_FragColor = vec4(uColor, clamp(line + glow + fill, 0.0, 1.0) * uOpacity * edge);
}`;
const RIM_WARM = new THREE.Color(0xffb45a), RIM_HOT = new THREE.Color(0xfff3d6), _mn = new THREE.Vector3();
export class Markers {
  constructor(scene, n = 8) {
    const soft = slabTex(0.25, 1), core = slabTex(0.55, 0.45), geo = new THREE.PlaneGeometry(1, 1);
    const mk = (map, color, order) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = order; m.userData.marker = true; scene.add(m); return m; };
    const line = (order, lineW, glow, fill) => {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: RIM_V, fragmentShader: RIM_F, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
        uniforms: { uHalf: { value: new THREE.Vector2(1, 1) }, uPlane: { value: new THREE.Vector2(1, 1) }, uRad: { value: 0.5 }, uLine: { value: lineW }, uGlow: { value: glow }, uFill: { value: fill }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0xffb45a) } } }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = order; m.userData.marker = true; scene.add(m); return m;
    };
    this.items = [];
    for (let i = 0; i < n; i++) this.items.push({ sh: mk(soft, 0x0a0612, 2), core: mk(core, 0x05030a, 3), rim: line(4, 0.15, 0.4, 0.12), ring: line(5, 0.1, 0.2, 0), used: false });
    // (v76) THE SHADE: no mark says where a thing will land - but a thing in the air still has its own shadow on the floor, straight
    // under where it is NOW (never ahead of it): small and faint while it is high, darker and tighter as it comes down
    this.shades = []; for (let i = 0; i < 10; i++) { const m = mk(soft, 0x07040c, 2); m.userData.marker = false; this.shades.push(m); } this.nShade = 0;
    this.t = 0; this.fadeNear = null;      // (fadeNear: { p: the lens, d0, d1 } - a mark nearer the lens than d1 fades, gone at d0: a lens that runs AHEAD of him never has one filling the foreground)
  }
  begin(dt) { this.t += dt; for (const i of this.items) i.used = false; this.k = 0; this.nShade = 0; }
  /** the shadow of a thing in the air at (x, y, z) over a floor at yFloor; r: its own half-width */
  shade(x, y, z, r = 1, yFloor = 0, top = 12, quat = null, contrast = 0) {
    const m = this.shades[this.nShade]; if (!m) return; const h = y - yFloor; if (h < 0 || h > top) return; this.nShade++;
    const k = 1 - h / top, sc = r * (2.6 - 1.0 * k) * 2;
    m.visible = true; m.position.set(x, quat ? y : yFloor + 0.05, z); if (quat) m.quaternion.copy(quat); else m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(sc, sc, 1); m.material.opacity = Math.min(0.9, 0.22 + contrast + 0.6 * k * k);
  }
  /** k: 0..1 how close the thing is - LINEAR in the time left (the ring closes at a steady pace and is shut at k = 1);
   *  w/d: its footprint across / along the run (never narrower than a lane), shadow: 0..1 extra darkness (a thing dropping
   *  straight down). (a ninth argument, the old glow, is ignored). quat: for a mark that is NOT on a floor (the awning's cloth,
   *  the wall of pipes): the surface's own frame - x across the run, y along it, z out of it; x, y, z is then a point on it */
  show(x, y, z, k, w = 1.9, d = 1.9, rotY = 0, shadow = 0, _glow = 0, quat = null) {
    // NO LANDING MARKS (v75 - the owner: "the game should not show the player where a hit will land"). Nothing is drawn, anywhere
    // in the film: every call site keeps calling, and the thing itself - coming, in the air, on the floor - is what he reads.
    // (?marks=1: the tools' switch, to see what a scene used to light)
    if (!Markers.ON) return;
    const i = this.items[this.k++]; if (!i) return;
    const nrm = quat ? _mn.set(0, 0, 1).applyQuaternion(quat) : null;
    const put = (m, off) => { if (quat) { m.quaternion.copy(quat); m.position.set(x + nrm.x * off, y + nrm.y * off, z + nrm.z * off); } else { m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, y + off, z); } };
    i.used = true; k = clamp(k);
    const fn = this.fadeNear, nf = fn ? smooth((Math.hypot(x - fn.p.x, z - fn.p.z) - fn.d0) / (fn.d1 - fn.d0)) : 1;
    const e = Math.sqrt(k) * (1.5 - 0.5 * k), dark = Math.max(e, shadow), W = Math.max(w, L.lane * 0.92), D = Math.max(d, L.lane * 0.85);      // (it reads at once, then deepens)
    const pen = 1.45 - 0.35 * e, cs = 0.72 + 0.28 * e;
    i.sh.visible = true; put(i.sh, 0.04); i.sh.scale.set(W * pen, D * pen, 1); i.sh.material.opacity = (0.2 + 0.32 * dark) * nf;            // the wide soft penumbra
    i.core.visible = e > 0.02; put(i.core, 0.05); i.core.scale.set(W * cs, D * cs, 1); i.core.material.opacity = Math.min(0.9, 0.9 * e * (0.8 + 0.2 * dark)) * nf;      // the slab: grows and sharpens
    // the rim of light, at its final size from the first moment (a breath of a pulse; white-hot at the last) ...
    const inK = clamp(k / 0.08), hot = smooth((k - 0.78) / 0.2), hw = W * 0.5, hd = D * 0.5, rad = Math.min(hw, hd) * 0.42, beat = 1 + 0.07 * Math.sin(this.t * 15);
    const lay = (m, sx, sz, r, op, y1) => {
      const u = m.material.uniforms, pw = sx * 2 + 2.2, pd = sz * 2 + 2.2;      // (the plane: the line and its glow, with room to spare)
      m.visible = op > 0.01; put(m, y1); m.scale.set(pw, pd, 1);
      u.uHalf.value.set(sx, sz); u.uPlane.value.set(pw, pd); u.uRad.value = r; u.uOpacity.value = op * nf; u.uColor.value.copy(RIM_WARM).lerp(RIM_HOT, hot);
    };
    lay(i.rim, hw, hd, rad, inK * (0.72 + 0.28 * e + 0.25 * hot) * beat, 0.06);
    // ... and the ring that closes on it, shut exactly as the thing lands. It draws in ALONG the run (from 2.6 off, fore and aft):
    // across it it never reaches into the lane beside (that lane is free, and has to look it)
    const c = 1 - k, oa = 0.1 + 0.95 * c, ol = 0.1 + 2.6 * c;
    lay(i.ring, hw + oa, hd + ol, rad + oa, inK * (0.45 + 0.5 * k) * (1 - 0.6 * smooth((k - 0.96) / 0.04)), 0.07);
  }
  end() { for (let i = this.nShade; i < this.shades.length; i++) this.shades[i].visible = false; for (const i of this.items) if (!i.used) { i.sh.visible = false; i.core.visible = false; i.rim.visible = false; i.ring.visible = false; } }
}

// ------------------------------------------------------------- base
Markers.ON = typeof location !== 'undefined' && /[?&]marks=1/.test(location.search);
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
    this.stumbled = false;
    this.passed = s > this.sHit + this.zone[1]; this.active = false; this.shown = false;
    this.locked = this.aim !== 'player'; this.impacted = this.passed;
    if (this.aim === 'player') this.lanes = [];
    this.onReset?.(game, this.passed);
  }
  blocks(x, k = 0.55) { for (const l of this.lanes) if (Math.abs(x - l * L.lane) < k * L.lane) return true; return false; }      // (about half a lane: scales with the lane width)
  hits(pl, fg = false) {
    const k = fg ? FORGIVE.lat : 0.55;      // (forgiving: only well inside the lane)
    if (this.kind === 'lane') {
      // Credit a committed exit on a grazing frame. Entering a blocked lane
      // or standing still uses the ordinary footprint.
      const exiting = fg && !this.lanes.includes(pl.lane) && pl.laneT < 1;
      return this.blocks(pl.x, exiting ? k * 0.76 : k);
    }
    if (this.kind === 'low') return pl.y < this.h * (fg ? FORGIVE.low : 1) && (this.lanes.length === 3 || this.blocks(pl.x, k));
    if (this.kind === 'high') return !pl.sliding && (this.lanes.length === 3 || this.blocks(pl.x, k));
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
    const tti = (this.sHit - s) / clip.speed, pl = game.player, rt = tti / (game.readK || 1);      // (rt: the READING clock - aim, mark, hint come readK earlier; the motion keeps tti)
    if (s < this.sHit - this.lead || s > this.sHit + (this.linger ?? 60)) { if (this.active) { this.active = false; this.onHide?.(game); } return null; }
    if (!this.active) { this.active = true; this.onShow?.(game, clip); }
    if (!this.locked && rt <= this.lockAt) { this.locked = true; this.lanes = this.pickLanes(pl.lane, game.rng); this.onLock?.(game, clip); }
    this.anim?.(tti, dt, game, clip);
    if (!this.impacted && tti <= 0) { this.impacted = true; this.onImpact?.(game, clip); }
    if (this.passed) return null;
    // Keep a slide started on the approach through the trailing edge.
    if (this.kind === 'high' && pl.sliding && this.locked && this.lanes.includes(pl.lane) &&
        tti < Math.min(1.05, this.tele) && s <= this.sHit + this.zone[1] + 0.8) pl.hold = true;
    const zf = game.forgive ? FORGIVE.along : 1;      // (forgiving: only the middle of its length along the run)
    if (s >= this.sHit - this.zone[0] * zf && s <= this.sHit + this.zone[1] * zf) {
      if (this.locked && this.hits(pl, game.forgive)) {
        if (this.soft && !game.clean) { this.passed = true; this.stumbled = true; this.soft(game, clip); return null; }      // (the tutorial: no fail - a soft stumble, and he runs on)
        this.failCount++; game.fail(this.fail, { hazard: this }); return null;
      }
    } else if (s > this.sHit + this.zone[1]) { this.passed = true; game.seen[this.type] = true; this.onPass?.(game, clip); return null; }
    if (!this.locked) return null;
    // a long reading time for something to jump: a jump asked for before it can clear is held as a crouch and goes off at coilAt
    // (a jump asked for in that time is a longer bound that comes down past it - or, earlier still, a crouch that springs when it can: player.js)
    if (this.kind === 'low' && pl.air && s > this.sHit - this.zone[0] - 0.7 * clip.speed && s < this.sHit + this.zone[1]) pl.overLow = true;      // (he is going over it: a swipe down waits for the landing)
    if (this.kind === 'low' && tti <= (this.coilAt || 0.3) && tti > -0.25) pl.lowNear = this;      // (he is AT this one: a swipe up now is a jump over IT - never a crouch for the one lying a bound behind it)
    if (this.kind === 'low' && this.coilAt) { if (tti > this.coilAt && tti < this.tele + .05 && (!pl.coilBy || pl.coilBy === this) && !(pl.lowNear && pl.lowNear !== this)) { pl.coilOk = true; pl.coilBy = this; pl.coilTti = tti; if (pl.coil && tti <= LONG_SPRING) pl.release(tti); } else if (pl.coil && pl.coilBy === this && tti <= this.coilAt && tti > -0.2) pl.release(tti); }      // (only the throw he crouched for lets him go)
    // ground marker
    if (this.marker && rt < this.tele + 0.25 && tti > -0.1) {
      const k = clamp(1 - rt / (this.tele + 0.25)), f = clip.path.at(this.sHit, _f);
      if (this.lanes.length === 3 && this.kind !== 'lane') game.markers.show(f.x, f.y, f.z, k, L.lane * 3.2, 1.6, -f.heading, this.shadow ? k : 0, this.glow ?? 1);
      else if (this.markWide && this.lanes.length === 2 && this.lanes[1] - this.lanes[0] === 1) { const m = (this.lanes[0] + this.lanes[1]) * 0.5 * L.lane; game.markers.show(f.x + f.rx * m, f.y, f.z + f.rz * m, k, this.markerSize[0] + L.lane, this.markerSize[1], -f.heading, this.shadow ? k : 0, this.glow ?? 1); }      // (markWide: two lanes side by side are ONE thing coming down - one mark)
      else for (const l of this.lanes) game.markers.show(f.x + f.rx * l * L.lane, f.y, f.z + f.rz * l * L.lane, k, this.markerSize[0], this.markerSize[1], -f.heading, this.shadow ? k : 0, this.glow ?? 1);
    }
    if ((this.kind === 'lane' ? rt : tti) < (this.kind==='low' && this.coilAt ? Math.min(.91,this.tele) : this.tele) && tti > 0) {      // (a step aside can be read early; a jump or a slide is about WHEN - its call keeps the motion's clock)
      return { blocked: this.kind === 'lane' ? this.lanes : null, hot: s >= this.sHit - this.zone[0], danger: this.inDanger(pl), need: this.kind === 'lane' ? 'lane' : (this.kind === 'low' ? 'up' : 'down'), slow: this.wantsSlow(game) ? this.slowScale : 1 };
    }
    // a little earlier it already counts as "that lane is taken", so dodging one threat never suggests stepping under the next
    if (this.kind === 'lane' && !this.noPre && tti > 0 && rt < this.tele + 0.7) return PRE.set(this.lanes);
    // ...and for the instant after it lands the spot is still deadly: the lane stays taken until he is past it
    if (this.kind === 'lane' && this.postPre !== false && tti <= 0 && s <= this.sHit + this.zone[1]) return PRE.set(this.lanes, true);      // (postPre false: a thing that is gone the instant it lands - the plates)
    return null;
  }
}

/** A THING LEFT STANDING OR LYING IN HIS WAY: it does nothing - it was put down there before he came, and it is still there.
 *  A hit is a hit, like any other. o: { type, s, kind ('lane': round it / 'low': over it), lanes, al (half its length along the
 *  run), mesh (built in its own frame: x to his LEFT, z ahead), lat (its middle, across - default: the middle of its lanes), yaw } */
export class Lying extends Hazard {
  constructor(game, path, o) {
    const k = o.kind || 'lane';
    super({
      aim: 'fixed', marker: false, slow: false, slowScale: 1, noReact: true, still: true, noClose: k === 'lane', lead: 170, linger: 45, h: 1.0, tele: 1.0, fail: k === 'lane' ? 'bonk' : 'trip',
      zone: k === 'lane' ? [o.al + 1.1, o.al + 1.1] : [o.al + 0.35, o.al + 0.35], coilAt: k === 'low' ? 0.3 : 0, sHit: o.s, kind: k, ...o,
    });
    this.game = game; this.path = path;
    if (o.mesh) {
      const f = path.at(o.s, _f), lat = o.lat ?? (o.lanes.reduce((a, b) => a + b, 0) / o.lanes.length) * L.lane;
      this.root = new THREE.Group(); this.root.position.set(f.x + f.rx * lat, 0, f.z + f.rz * lat); this.root.rotation.y = f.heading + (o.yaw || 0);
      this.root.add(o.mesh); game.scene.add(this.root);
    }
  }
  // (a thing that stands still in the next lane is no close shave - nothing happened: it is only heard going by, as in the lap)
  onPass(game) { if (this.kind === 'lane' && game.state === 'play' && this.lanes.some((l) => Math.abs(l - game.player.lane) === 1)) game.audio?.sfx('whoosh', 0.28); }
}

// ------------------------------------------------------------- kitchen things the chef hurls down the table
// He snatches whatever is nearest and lets fly. A thing leaves his hand REL seconds before the hero reaches its mark,
// sails over the hero's head and comes down LAND seconds ahead of him - in front of him, where the player can read it -
// and then does what such a thing does: rolls, rings round like a coin, bounces, topples. What it LOOKS like decides how
// he gets past it: long and low = jump (or the free lane), tall = step aside, something scything past at ear height = slide.
export const LAND = 0.3;
/** how far ahead of its mark a thrown thing comes down (it then rolls / bounces back to the mark by the time he gets there),
 *  for a thing that lands `land` s before he reaches the mark */
export const aheadOf = (I, land = LAND) => (I.aheadV ? I.aheadV * land * (I.act === 'bounce' ? 1 : TS.k) : (I.ahead ?? 0) * TS.k);
/** how big the thrown things are (the film scales them with its bigger rat) */
export const TS = { k: 1 };
const thing = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
export const THROWN = {
  // a rolling pin lands across two lanes and rolls back at him
  pin: { kind: 'low', wide: 2, h: 1.0, fail: 'trip', act: 'roll', aheadV: 5, r: 0.5, tumble: 1.5, snd: 'thunk', build: (b) => PR.rollingPin(b, { len: 3.0, r: 0.5 }) },
  // a whole salami slaps down right across the table and skids: there is no way round it
  salami: { kind: 'low', wide: 3, h: 1.0, fail: 'trip', act: 'slide', ahead: 1.6, r: 0.5, tumble: 1, snd: 'thud', build: (b) => PR.salami(b, 0, -0.5, 0, { len: 6.8 }) },
  // a pot lid comes in like a frisbee and rings round on its rim
  lid: { kind: 'low', wide: 1, h: 1.0, fail: 'trip', act: 'coin', tilt: 0.95, R: 1.45, r: 0.1, tumble: 0, snd: 'clang', build: (b) => PR.potLid(b, { r: 1.45 }) },
  // a ladle stands on its bowl, spinning like a top
  ladle: { kind: 'lane', wide: 1, act: 'top', r: 0, tumble: 2, snd: 'clang', build: (b) => { b.push([0, 4.6, 0], null, 1.15); PR.ladle(b, 0, 0, 0, { s: 1 }); b.pop(); } },
  // a tin of tomatoes comes bouncing down the lane
  tin: { kind: 'lane', wide: 1, fail: 'splat', act: 'bounce', aheadV: 7, r: 0.95, tumble: 2, snd: 'thud', build: (b) => PR.can(b, 0, -1.05, 0, { r: 0.9, h: 2.1, color: 0xc4261b }) },
  // the pepper mill lands on its foot, rocks ... and comes down like a tree
  mill: { kind: 'lane', wide: 1, act: 'topple', r: 0, tumble: 1.5, snd: 'thunk', build: (b) => PR.mill(b, 0, 0, 0, 1.6) },
  // a colander claps down like a helmet and wobbles (a taste of the bowl to come)
  colander: { kind: 'lane', wide: 1, act: 'coin', tilt: 0.5, R: 1.5, r: 0.05, tumble: 1, snd: 'clang', build: (b) => PR.colander(b, { r: 1.5 }) },
  // what a cook has in her hand: a tomato bursts flat where it lands (the lane is a red mess), an onion bounces on down the lane
  tomato: { kind: 'lane', wide: 1, fail: 'splat', act: 'splat', r: 0.55, tumble: 1.2, snd: 'splat', build: (b) => PR.tomato(b, 0, -0.55, 0, 1.15, true) },
  onion: { kind: 'lane', wide: 1, act: 'bounce', aheadV: 7, r: 0.6, tumble: 2, snd: 'thud', build: (b) => PR.onion(b, 0, -0.6, 0, 1.2) },
  // a copper pan never lands at all: it scythes down his lane at ear height, from behind
  pan: { kind: 'high', wide: 1, fail: 'bonk', act: 'skim', r: 0, tumble: 0, snd: 'whoosh', build: (b) => PR.fryingPan(b, 0, 0, 0, { r: 1.5, color: PR.C.copper, metal: 1, rough: 0.3 }) },
};
/** a thing as he grips it (for the hand of whoever throws it) */
export const thrownMesh = (name) => { const m = thing(THROWN[name].build); m.scale.setScalar(TS.k); return m; };

export class ThrowHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'throw', aim: 'player', lockAt: 0.85, tele: 0.85, zone: [0.7, 0.9], fail: 'bonk', shadow: true, markerSize: [1.7, 2.2], lead: 34, linger: 46, items: ['ladle'], ...o });
    this.game = game; this.rel = this.lockAt; this.meshes = {}; this.source = o.source;      // source(): where it leaves his hand (a THREE.Vector3)
    this.land = o.land ?? LAND;      // (when it comes down, in s before he reaches the mark: a thing let go earlier comes down earlier - never slower)
    this.from = new THREE.Vector3(); this.to = new THREE.Vector3(); this.fw = new THREE.Vector3(); this.side = new THREE.Vector3(); this.yaw = 0; this.along = 0; this.landed = false;
    this.setItem(this.items[0]);
  }
  /** what he throws this time (the level decides per run): the look, the behaviour and the rule all come from THROWN */
  setItem(name) {
    const I = THROWN[name]; this.item = name; this.def = I; this.type = name; this.kind = I.kind; this.h = I.h ?? 1; this.fail = I.fail ?? 'bonk';
    // a thing to step round: time slows as it leaves his hand. A thing to jump or slide under: only once the move started NOW would clear it
    // (lowTele: the level may give the low ones the same long reading as the rest; the player's crouch keeps an early jump fair)
    this.tele = I.kind === 'lane' ? this.rel : I.kind === 'low' ? (this.lowTele ?? 0.45) : 0.5; this.coilAt = I.kind === 'low' && this.lowTele ? 0.3 : 0; this.zone = I.kind === 'lane' ? [0.7, 0.9] : [0.55, 0.55];
    for (const k in this.meshes) this.meshes[k].visible = false;
    if (!this.meshes[name]) { const m = this.meshes[name] = thing(I.build); m.scale.setScalar(TS.k); m.visible = false; m.rotation.order = 'YXZ'; this.game.scene.add(m); }
    this.mesh = this.meshes[name];
  }
  roll() { this.rolled = true; }
  pickLanes(lane, rng) {
    const w = this.def.wide;
    if (w >= 3) return [-1, 0, 1];
    if (w === 2) return lane === 0 ? [0, rng() < 0.5 ? -1 : 1] : [lane, 0];      // (a long thing lies across neighbouring lanes)
    return [lane];
  }
  onReset() { for (const k in this.meshes) { this.meshes[k].visible = false; this.meshes[k].scale.setScalar(TS.k); } this.landed = false; }
  onHide() { this.mesh.visible = false; }
  onLock(game, clip) {
    const f = clip.path.at(this.sHit, _f), n = this.lanes.length; let lat = 0; for (const l of this.lanes) lat += l; lat = lat / n * L.lane;
    if (n === 2) lat += Math.sign(lat) * 0.3;                                    // (keep its tip clear of the free lane)
    this.to.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); this.fw.set(f.fx, 0, f.fz); this.yaw = f.heading;
    this.from.copy(this.source()); this.side.copy(this.to).sub(this.from); this.along = this.side.x * f.fx + this.side.z * f.fz;
    this.side.addScaledVector(this.fw, -this.along).setY(0);
    this.mesh.visible = true; this.landed = false; game.audio?.sfx('throw'); game.audio?.sfx('whoosh');
  }
  anim(tti, dt, game) {
    if (!this.locked) return;                 // still in his hand (actors.js shows it there)
    const m = this.mesh, I = this.def, a = I.act, to = this.to, fw = this.fw, fr = this.from, t = this.land - tti;      // t: seconds since it landed
    const ah = aheadOf(I, this.land); let x = to.x, y = to.y + I.r * TS.k, z = to.z, rx = 0, ry = this.yaw, rz = 0, off = 0;
    if (a === 'skim') {
      // sideways it is over his lane early (the player reads which); then it comes straight down it, flat and spinning
      const u = 1 - tti / this.rel, e = ease.outQuad(clamp(u)), d = clamp(u - 1, 0, 1);
      x = fr.x + fw.x * this.along * u + this.side.x * e; z = fr.z + fw.z * this.along * u + this.side.z * e;
      y = d > 0 ? to.y + Math.max(0.35, 1.9 - 9 * d * d) + (d > 0.42 ? 0.5 * Math.abs(Math.sin(d * 40)) * (1 - d) : 0) : lerp(fr.y, to.y + 1.9, ease.outCubic(clamp(u * 1.5)));
      ry = this.yaw + u * 16; rx = 0.12 * Math.sin(u * 9);
      if (u > 1.42) m.visible = false;      // (gone before it reaches the lens: nothing may come between the camera and the hero)
    } else if (t < 0) {
      if (this.fly) { this.fly(tti, m); return; }      // (chef.js Toss: a true parabola from the hand that let it go / a shove along the table)
      // in the air: an arc out of his hand, tumbling end over end, squared up as it lands
      const u = clamp(1 + t / (this.rel - this.land));
      x = lerp(fr.x, to.x + fw.x * ah, u); z = lerp(fr.z, to.z + fw.z * ah, u); y = lerp(fr.y, to.y + I.r * TS.k, u * u) + (this.arc ?? 4) * u * (1 - u);      // (a flat arc: it must not rear up in front of the lens on its way down)
      rz = (1 - u) * TAU * I.tumble; if (a === 'coin') { ry += u * 22; rx = 0.4; }
    } else {
      if (!this.landed) {
        this.landed = true; const lx = to.x + fw.x * ah, lz = to.z + fw.z * ah;
        game.fx.dust(lx, to.y, lz, 6, 4, 0.6); game.fx.ring(lx, to.y, lz, 3.2, [1, 0.95, 0.8], 0.6); if (I.snd === 'clang') game.fx.sparks(lx, to.y + 0.2, lz, 7);
        if (this.item === 'tin') game.fx.chunks(lx, to.y + 0.5, lz, 5, [0.8, 0.1, 0.05], 5, 0.3);
        if (this.item === 'tomato') game.fx.chunks(lx, to.y + 0.4, lz, 9, [0.78, 0.08, 0.04], 6, 0.35);
        game.director.shake(0.22); game.audio?.sfx(I.snd); game.nearMiss?.(lx, lz, I.wide > 1 ? 0.75 : 0.6);
      }
      const hop = Math.exp(-7 * t) * Math.abs(Math.sin(t * 15));
      if (a === 'roll') { off = tti > 0 ? 5 * tti * TS.k : -2.5 * TS.k * (1 - Math.exp(2 * tti)); rx = (off - ah) / (0.5 * TS.k); y += 0.8 * hop; }
      else if (a === 'slide') { const k = Math.exp(-6 * t); off = ah * k; ry += 0.5 * k * Math.cos(t * 9); y += 0.6 * hop; }
      else if (a === 'coin') { const tilt = I.tilt * Math.exp(-2.3 * t); ry += t * (9 + 6 * Math.exp(-t)); rx = tilt; y += I.R * TS.k * Math.sin(tilt); }
      else if (a === 'top') { ry += t * 15; rx = 0.2 + 1.25 * ease.inQuad(clamp((t - 1.1) / 0.5)); y += 0.5 * hop; }
      else if (a === 'topple') { rx = -(0.22 * Math.exp(-4 * t) * Math.sin(t * 19) + 1.48 * ease.inQuad(clamp((t - 0.22) / 0.3))); y += 0.5 * hop + 0.4 * clamp((t - 0.22) / 0.3); }
      else if (a === 'splat') { const k = Math.exp(-16 * t); m.scale.set(TS.k * (1.45 - 0.45 * k), TS.k * (0.3 + 0.7 * k), TS.k * (1.45 - 0.45 * k)); y = to.y + I.r * TS.k * (0.3 + 0.7 * k); rx = 0; rz = 0; }      // (it bursts flat where it hits)
      else if (a === 'bounce') { const tb = Math.max(tti, -0.6); off = 7 * tb; y += Math.abs(Math.sin(Math.PI * tb / 0.15)) * 2.1 * clamp(0.35 + tb * 1.3, 0, 1) * (tti > -0.6 ? 1 : 0); rz = tb * 13; }
      x += fw.x * off; z += fw.z * off;
    }
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  }
  onImpact(game) { if (this.def.act === 'skim') { game.nearMiss?.(this.to.x, this.to.z, 0.7); game.audio?.sfx('whoosh'); } }
}

// ------------------------------------------------------------- something lying / hanging across the runway
export class Obstacle extends Hazard {
  constructor(game, o) {
    super({ type: o.kind === 'low' ? 'hurdle' : 'duck', lanes: [-1, 0, 1], tele: o.kind === 'low' ? 0.42 : 0.52, zone: [0.5, 0.5], marker: false, fail: o.kind === 'low' ? 'trip' : 'bonk', ...o });
    this.mesh = o.mesh; game.scene.add(this.mesh);
  }
}

// ------------------------------------------------------------- an overhead smash onto his lane (a cook's rolling pin)
// The cook's performance swings the pin (chef.js); this is its rule. The lane it will come down on is set REL ahead (the
// pin is already up: the cause is seen) - the shadow shows it, lane-wide - and whoever is under it as it lands is flattened.
// reach: the lanes the cook can get at from his side of the table; covers(lane): the lanes the pin lies across when it
// comes down on `lane` (the hazard's lanes are exactly what it visibly covers; there is always a free lane beside the rat).
export class Smash extends Hazard {
  constructor(game, o) {
    super({ type: 'smash', kind: 'lane', aim: 'player', lockAt: 1.0, tele: 1.0, zone: [0.75, 0.9], fail: 'flat', marker: true, shadow: true, markerSize: [2.6, 4.4], lead: 70, linger: 30, ...o });
    this.game = game; this.reach = o.reach || [-1, 0]; this.covers = o.covers || ((l) => [l]); this.target = new THREE.Vector3();
  }
  pickLanes(lane) { return this.covers(clamp(lane, this.reach[0], this.reach[1])); }
  onLock(game, clip) { const f = clip.path.at(this.sHit, _f), l = this.lanes[0] * L.lane; this.target.set(f.x + f.rx * l, f.y, f.z + f.rz * l); }
  onImpact(game) {
    const p = this.target; game.audio?.sfx('thunk', 1.2); game.audio?.sfx('thud', 0.8); game.director.shake(0.3); game.fx.dust(p.x, p.y, p.z, 7, 4, 0.6); game.fx.ring(p.x, p.y, p.z, 3.4, [1, 0.95, 0.8], 0.6);
    game.nearMiss?.(p.x, p.z, 0.7);
  }
}
