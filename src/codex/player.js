import { clamp, damp } from '../engine/util.js';

// A swipe is a short swerve. Follow the finger while it stays down, ease out when released.
export class Player {
  constructor() {
    this.reset();
  }
  reset() {
    this.x =
      this.vx =
      this.target =
      this.hold =
      this.y =
      this.air =
      this.duration =
      this.slideAge =
      this.slide =
      this.coil =
        0;
    this.drag = null;
    this.action = null;
  }
  steer(x) {
    this.target = clamp(x, -3.15, 3.15);
    this.hold = 0.54;
  }
  jump(time = 0.54) {
    this.duration = clamp(time, 0.55, 0.86);
    this.air = 0.001;
    this.slide = 0;
    this.coil = 0;
  }
  input(dir, until, match) {
    if (dir === 'left' || dir === 'right') {
      this.steer(dir === 'left' ? -2.75 : 2.75);
      if (match) this.hold = until + 0.23;
    } else if (dir === 'up' && !this.air) {
      const early = match ? until - 0.56 : 0;
      if (early > 0.04) this.coil = early;
      else this.jump(match ? until + 0.26 : 0.55);
    } else if (dir === 'down') {
      this.slideAge = 0;
      this.slide = match ? Math.max(0.63, until + 0.32) : 0.63;
      this.coil = 0;
    }
  }
  update(dt) {
    this.hold -= dt;
    if (this.drag != null) this.target = this.drag;
    else if (this.hold <= 0) this.target = damp(this.target, 0, 5.2, dt);
    if (this.slide > 0) this.slideAge += dt;
    // Critically damped sideways acceleration also allows a turn to be interrupted.
    const w = this.hold > 0 ? 19 : 10;
    this.vx += ((this.target - this.x) * w * w - 2 * w * this.vx) * dt;
    this.x += this.vx * dt;
    if (this.coil > 0 && (this.coil -= dt) <= 0) this.jump(0.81);
    if (this.air) {
      this.air += dt * (this.slide > 0 ? 2.1 : 1);
      const u = clamp(this.air / this.duration);
      this.y = 4 * 3.38 * u * (1 - u);
      if (u === 1) this.air = 0;
    }
    this.slide = Math.max(0, this.slide - dt);
  }
  get u() {
    return this.air ? this.air / this.duration : this.slide ? Math.min(0.5, this.slideAge * 3.8, this.slide * 3.8) : 0;
  }
}
