// The part the player actually controls: three lanes, a jump and a belly-slide.
import { L } from '../world/layout.js';
import { clamp } from '../engine/util.js';

export const JUMP_T = 0.6,
  JUMP_H = 3.0,
  SLIDE_T = 0.62;
const G = (8 * JUMP_H) / (JUMP_T * JUMP_T),
  V0 = (G * JUMP_T) / 2;
const LANE_T = 0.165,
  BUFFER = 0.26; // (a snappy step aside; a swipe a moment early still counts)
// A jump asked for early (something low is coming but a normal hop would come down on it): he leaps AT ONCE, a longer,
// floatier bound that comes down just past it. Asked for even earlier than a LONG_MAX bound can carry him: he crouches
// (visibly ready) and springs the moment it can.
const LONG_MAX = 1.0,
  LONG_PAST = 0.3;

export class Player {
  constructor() {
    this.listeners = [];
    this.reset();
  }
  reset(lane = 0) {
    this.lane = lane;
    this.x = lane * L.lane;
    this.fromX = this.x;
    this.laneT = 1;
    this.stepDuration = LANE_T;
    this.y = 0;
    this.vy = 0;
    this.air = false;
    this.airT = 0;
    this.slideT = -1;
    this.vx = 0;
    this.buffer = null;
    this.bufferT = 0;
    this.locked = false; // script has taken over (auto-hops etc.)
    this.hold = false;
    this.coil = false;
    this.coilOk = false;
    this.coilT = 0;
    this.coilBy = null;
    this.coilTti = 0; // a jump asked for early: crouched, ready to spring (see release)
    this.jT = JUMP_T;
    this.g = G;
    this.v0 = V0;
  }
  followBend(speed) {
    if (!this.lane) return;
    this.fromX = this.x;
    this.lane = 0;
    this.laneT = 0;
    this.stepDuration = 11 / speed;
  }
  on(fn) {
    this.listeners.push(fn);
  }
  emit(type, a) {
    for (const f of this.listeners) f(type, a);
  }
  get sliding() {
    return this.slideT >= 0;
  }
  get height() {
    return this.sliding ? 0.75 : 1.6;
  }
  /** dir: 'left' | 'right' | 'up' | 'down' in the mouse's own frame */
  input(dir) {
    if (dir === 'left' || dir === 'right') {
      if (this.locked) return; // (a climb: the lanes are the script's; a jump or a slide still answers)
      const d = dir === 'left' ? -1 : 1,
        n = this.lane + d;
      if (n < -1 || n > 1) {
        this.emit('bump', d);
        return;
      }
      this.stepDuration = LANE_T;
      this.lane = n;
      this.fromX = this.x;
      this.laneT = 0;
      this.emit('lane', d);
    } else if (dir === 'up') {
      // (something low is coming but still too far to clear: he crouches now and springs at the right moment, never too soon)
      if (!this.air && this.coilOk) {
        if (this.coilTti + LONG_PAST <= LONG_MAX) this._jump(Math.max(JUMP_T, this.coilTti + LONG_PAST));
        else if (!this.coil) {
          this.coil = true;
          this.coilT = 0;
        }
      } else if (!this.air) this._jump();
      else {
        this.buffer = 'up';
        this.bufferT = BUFFER;
      }
    } else if (dir === 'down') {
      // (in the air: dive and slide as he lands - unless he is still clearing something low: then the slide just waits for the landing)
      if (this.air) {
        if (this.overLow) {
          this.buffer = 'down';
          this.bufferT = 0.6;
        } else {
          this.vy = Math.min(this.vy, -this.v0 * 1.7);
          this.buffer = 'down';
          this.bufferT = 0.4;
          this.emit('dive');
        }
      } else {
        this.coil = false;
        this._slide();
      }
    }
  }
  /** the coiled jump goes off (the threat that asked for it calls this when a bound from here would clear it; tti: how far off it is) */
  release(tti = 0) {
    if (this.coil) {
      this.coil = false;
      if (!this.air) this._jump(Math.max(JUMP_T, Math.min(LONG_MAX, tti + LONG_PAST)));
    }
  }
  /** a hop of T seconds (a longer one goes a little higher, and floats) */
  _jump(T = JUMP_T) {
    const H = JUMP_H * Math.sqrt(T / JUMP_T);
    this.jT = T;
    this.g = (8 * H) / (T * T);
    this.v0 = (this.g * T) / 2;
    this.slideT = -1;
    this.air = true;
    this.airT = 0;
    this.vy = this.v0;
    this.coil = false;
    this.emit('jump');
  }
  _slide() {
    this.slideT = 0;
    this.emit('slide');
  }
  update(dt) {
    // lane change
    const tx = this.lane * L.lane,
      px = this.x;
    if (this.laneT < 1) {
      this.laneT = Math.min(1, this.laneT + dt / this.stepDuration);
      this.x = this.fromX + (tx - this.fromX) * this.laneT ** 2 * (3 - 2 * this.laneT);
    } else this.x = tx;
    this.vx = dt > 0 ? (this.x - px) / dt : 0;
    // jump
    if (this.air) {
      this.airT += dt;
      this.y += (this.vy - this.g * dt * 0.5) * dt;
      this.vy -= this.g * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.air = false;
        const impact = clamp(-this.vy / this.v0, 0.6, 1.8);
        this.vy = 0;
        this.emit('land', impact);
        if (this.buffer === 'up' && this.bufferT > 0) this._jump();
        else if (this.buffer === 'down' && this.bufferT > 0) this._slide();
        this.buffer = null;
      }
    }
    if (this.slideT >= 0) {
      this.slideT += dt;
      // while he is under something low he stays flat on his belly
      if (this.hold && this.slideT > SLIDE_T * 0.55) this.slideT = SLIDE_T * 0.55;
      if (this.slideT >= SLIDE_T) {
        this.slideT = -1;
        this.emit('slideEnd');
      }
    }
    if (this.coil && (this.coilT += dt) > 1.6) this.release(LONG_MAX - LONG_PAST);
    this.hold = false;
    this.coilOk = false;
    this.overLow = false;
    this.lowNear = null;
    if (!this.coil) this.coilBy = null; // (the nearest low threat in reach claims the next crouch)
    if (this.bufferT > 0) this.bufferT -= dt;
  }
  get jumpU() {
    return clamp(this.airT / this.jT);
  }
  get vyN() {
    return clamp(this.vy / this.v0, -1, 1);
  }
  get slideU() {
    return clamp(this.slideT / SLIDE_T);
  }
}
