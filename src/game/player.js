// HIS OWN BODY: what the finger asks for, done at once.
//
// THE CONTROL (the owner: "gestures still - but freer, more natural, more fun"):
//   * SIDEWAYS he goes where the finger goes. A flick is a dart of one step; a longer pull carries him on; keep the finger on the glass and he
//     weaves under it, left and right, for as long as you like. Let go and he settles into the nearest clear line.
//   * UP: he leaps NOW (nothing waits, nothing is done for the player). The finger left on the glass: a higher, longer leap.
//   * DOWN: flat on his belly for as long as the finger stays down. In the air: he dives, straight into the slide.
//   * everything chains: a dart in mid-air, a leap out of a slide, a slide out of a landing.
// The route still has three lines (L.lane apart: the scenes are laid out on them) - `lane` is only the line he is nearest to / heading for;
// where he really is, is x. Scripts may set lane: he goes there.
import { L } from '../world/layout.js';
import { clamp } from '../engine/util.js';

export const JUMP_T = 0.6, JUMP_H = 3.0, SLIDE_T = 0.62;
const G = (8 * JUMP_H) / (JUMP_T * JUMP_T), V0 = (G * JUMP_T) / 2;
const BUFFER = 0.24;                       // a swipe a moment early still counts
const EDGE = 1.2;                          // how far out the finger can lean him, in lanes
const W = { run: 30, air: 19, slide: 21 };  // how hard he follows the finger (a critically damped spring, 1/s): sharp on his feet, floatier in the air, drifting on his belly
const LIFT = { from: 0.12, g: 0.5 };       // the finger still on the glass this long after the take-off: he sails (half the pull of gravity while he rises)
const SLIDE_MAX = 1.5, COYOTE = 0.1;
/** the finger's way -> his: a little sticky at the middle of each line, quick between them */
const sticky = (u) => { const n = Math.round(u), f = u - n, a = Math.abs(f); return n + Math.sign(f) * (a <= 0.15 ? 0 : ((a - 0.15) / 0.35) * 0.5); };

export class Player {
  constructor() { this.listeners = []; this._lane = 0; this.soft = 1; this.lw = L.lane; this.reset(); }      // (soft: below 1 he drifts after the finger - on the sled. lw: how far apart the three lines are just now)
  reset(lane = 0) {
    this._lane = lane; this.tx = this.x = lane * this.lw; this.vx = 0; this.ax = 0; this.grip = null;
    this.y = 0; this.vy = 0; this.air = false; this.airT = 0; this.floor = 0; this.dropT = 9;      // floor: the top of whatever is under him just now (the clip says)
    this.slideT = -1; this.slideAge = 0; this.buffer = null; this.bufferT = 0;
    this.upHeld = false; this.downHeld = false;
    this.locked = false;     // the script has taken over (a climb)
    this.hold = false; this.overLow = false;
    this.jT = JUMP_T; this.g = G; this.v0 = V0;
  }
  on(fn) { this.listeners.push(fn); }
  emit(type, a) { for (const f of this.listeners) f(type, a); }
  get sliding() { return this.slideT >= 0; }
  get height() { return this.sliding ? 0.75 : 1.6; }
  get lane() { return this._lane; }
  set lane(n) { this._lane = clamp(Math.round(n), -1, 1); this.tx = this._lane * this.lw; this.grip = null; }
  /** the way is wider (or narrower) from here on: the three lines move apart, he goes over to his own */
  set width(w) { if (w === this.lw) return; this.lw = w; this.tx = this._lane * w; this.grip = null; }
  /** one clean move: 'left' | 'right' | 'up' | 'down' in his own frame (a key, a flick, the tools' autopilot) */
  input(dir) {
    if (dir === 'left' || dir === 'right') {
      if (this.locked) return;      // (a climb: the lines are the script's; a jump or a slide still answers)
      const d = dir === 'left' ? -1 : 1, n = this._lane + d; this.grip = null;
      if (n < -1 || n > 1) { this.tx = this._lane * this.lw; this.x += d * 0.22; this.emit('bump', d); return; }
      this._lane = n; this.tx = n * this.lw; this.emit('lane', d);
    } else if (dir === 'up') {
      if (!this.air || (this.dropT < COYOTE && this.vy <= 0)) this._jump(); else { this.buffer = 'up'; this.bufferT = BUFFER; }
    } else if (dir === 'down') {
      // (in the air: he dives and slides as he lands - unless he is still clearing something low: then the slide waits for the landing)
      if (this.air) { if (this.overLow) { this.buffer = 'down'; this.bufferT = 0.6; } else { this.vy = Math.min(this.vy, -this.v0 * 1.7); this.buffer = 'down'; this.bufferT = 0.4; this.emit('dive'); } }
      else this._slide();
    }
  }
  /** the finger moves sideways: u = how far it has gone from where it took hold, in lanes (+ his right). fresh: the first of this touch */
  steer(u, fresh = false) {
    if (this.locked) { this.grip = null; return; }
    if (!this.grip || fresh) this.grip = { base: this._lane - (fresh ? 0 : sticky(u)), out: false };      // (taken hold of again after a rewind or a script: from where he is, no jump)
    const g = this.grip, want = g.base + sticky(u), t = clamp(want, -EDGE, EDGE); this.tx = t * this.lw;
    const n = clamp(Math.round(t), -1, 1), out = Math.abs(want) > 1.55;
    if (n !== this._lane) { const d = Math.sign(n - this._lane); this._lane = n; this.emit('lane', d); }
    if (out && !g.out) this.emit('bump', Math.sign(want));
    g.out = out;
    // (pulled far past the edge: the hold slips along, so that turning back answers at once)
    if (Math.abs(want) > 1.7) g.base -= want - Math.sign(want) * 1.7;
  }
  /** the finger is off the glass (v: how fast it was still going, lanes/s): he settles into the nearest line - or on into the next, if it was thrown that way */
  letGo(v = 0) {
    if (!this.grip) return; this.grip = null;
    const t = this.tx / this.lw, n = clamp(Math.round(t + clamp(v * 0.05, -0.45, 0.45)), -1, 1);
    if (n !== this._lane) { const d = Math.sign(n - this._lane); this._lane = n; this.emit('lane', d); }
    this.tx = this._lane * this.lw;
  }
  /** a leap of T seconds (a longer one goes a little higher, and floats) */
  _jump(T = JUMP_T) {
    const H = JUMP_H * Math.sqrt(T / JUMP_T);
    this.jT = T; this.g = (8 * H) / (T * T); this.v0 = (this.g * T) / 2;
    this.slideT = -1; this.air = true; this.airT = 0; this.dropT = 9; this.vy = this.v0; this.long = T > JUMP_T + 0.01; this.emit('jump');
  }
  _slide() { this.slideT = 0; this.slideAge = 0; this.emit('slide'); }
  update(dt) {
    // sideways: a critically damped spring, solved exactly (the same at any frame rate)
    if (dt > 0) {
      const w = (this.air ? W.air : this.sliding ? W.slide : W.run) * this.soft, d = this.x - this.tx, v0 = this.vx, k = (v0 + w * d) * dt, e = Math.exp(-w * dt);
      this.vx = (v0 - w * k) * e; this.x = this.tx + (d + k) * e; this.ax = (this.vx - v0) / dt;
      if (Math.abs(this.x - this.tx) < 1e-4 && Math.abs(this.vx) < 1e-3) { this.x = this.tx; this.vx = 0; }
    }
    // up and down
    if (this.air) {
      this.airT += dt; this.dropT += dt;
      const g = this.g * (this.upHeld && !this.long && this.vy > 0 && this.airT > LIFT.from ? LIFT.g : 1);
      this.vy -= g * dt; this.y += this.vy * dt;
      if (this.vy <= 0 && this.y <= this.floor) {
        this.y = this.floor; this.air = false; const impact = clamp(-this.vy / this.v0, 0.5, 1.8); this.vy = 0; this.emit('land', impact);
        if (this.buffer === 'up' && this.bufferT > 0) this._jump();
        else if (this.buffer === 'down' && this.bufferT > 0) this._slide();
        this.buffer = null;
      }
    } else if (this.y > this.floor + 0.02) {      // he has run off the edge of what he was on
      this.air = true; this.airT = this.jT * 0.5; this.vy = 0; this.g = G; this.v0 = V0; this.jT = JUMP_T; this.long = true; this.dropT = 0; this.slideT = -1; this.emit('drop');
    } else this.y = this.floor;
    if (this.slideT >= 0) {
      this.slideT += dt; this.slideAge += dt;
      // flat for as long as the finger stays - and always while he is under something low
      if ((this.hold || (this.downHeld && this.slideAge < SLIDE_MAX)) && this.slideT > SLIDE_T * 0.55) this.slideT = SLIDE_T * 0.55;
      if (this.slideT >= SLIDE_T) { this.slideT = -1; this.emit('slideEnd'); }
    }
    this.hold = false; this.overLow = false;
    if (this.bufferT > 0) this.bufferT -= dt;
  }
  /** 0 at the take-off, 0.5 at the top, 1 as he lands */
  get jumpU() { return clamp(0.5 - (0.5 * this.vy) / this.v0); }
  get vyN() { return clamp(this.vy / this.v0, -1, 1); }
  get slideU() { return clamp(this.slideT / SLIDE_T); }
}
