// Little bursts of particles used all over the film.
import { P } from '../engine/particles.js';
const R = Math.random;

export class Fx {
  constructor(particles) { this.ps = particles; }
  n(count) { return Math.max(1, Math.round(count * this.ps.scale)); }
  dust(x, y, z, count = 4, speed = 2, size = 0.7, col = [0.75, 0.68, 0.58]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = speed * (0.4 + R() * 0.8);
      this.ps.emit({ x, y: y + 0.08, z, vx: Math.cos(a) * s, vy: 0.5 + R() * 1.2, vz: Math.sin(a) * s, life: 0.35 + R() * 0.3, size: [size * 0.5, size * 1.8], color: col, alpha: 0.32, tex: P.PUFF, drag: 3 });
    }
  }
  ring(x, y, z, size = 2.2, col = [0.9, 0.85, 0.75], alpha = 0.5) {
    this.ps.emit({ x, y: y + 0.12, z, life: 0.34, size: [size * 0.3, size * 1.05], color: [col[0] * 0.95, col[1] * 0.88, col[2] * 0.78], alpha: alpha * 0.5, tex: P.RING, rot: 0, fadeIn: 0.05 });      // (a faint roll of dust: half as strong, a touch warmer - the landing itself is told by the thing and its shadow)
  }
  sparkle(x, y, z, count = 7, col = [3.2, 2.3, 0.5]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = 3 + R() * 5;
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 2 + R() * 5, vz: Math.sin(a) * s, life: 0.3 + R() * 0.3, size: [0.5, 0.05], color: col, alpha: 1, add: 1, tex: P.GLINT, drag: 3.5, grav: 6, spin: (R() - 0.5) * 8 });
    }
    this.ps.emit({ x, y, z, life: 0.22, size: [0.5, 2.4], color: col, alpha: 0.55, add: 1, tex: P.GLOW, fadeIn: 0.02 });
  }
  /** a crumb picked up: two or three small glints where it was */
  glint(x, y, z, count = 3, col = [2.6, 2.1, 1.0]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = 1.5 + R() * 2.5;
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 1.5 + R() * 3, vz: Math.sin(a) * s, life: 0.2 + R() * 0.15, size: [0.26, 0.03], color: col, alpha: 0.9, add: 1, tex: P.GLINT, drag: 4, grav: 5, spin: (R() - 0.5) * 8 });
    }
  }
  stars(x, y, z, count = 8, col = [3.5, 3.0, 0.8]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = (i / n) * 6.283 + R(), s = 5 + R() * 5;
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 4 + R() * 6, vz: Math.sin(a) * s, life: 0.5 + R() * 0.4, size: [0.9, 0.2], color: col, alpha: 1, add: 0.6, tex: P.STAR, drag: 2.2, grav: 14, spin: (R() - 0.5) * 14 });
    }
    this.ps.emit({ x, y, z, life: 0.14, size: [0.7, 2.6], color: [1.7, 1.25, 0.7], alpha: 0.7, add: 1, tex: P.GLOW, fadeIn: 0.02 });
  }
  sparks(x, y, z, count = 10, dx = 0, dz = 0, col = [4, 2.4, 0.6]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      this.ps.emit({ x, y, z, vx: dx * (3 + R() * 6) + (R() - 0.5) * 5, vy: 2 + R() * 7, vz: dz * (3 + R() * 6) + (R() - 0.5) * 5, life: 0.25 + R() * 0.35, size: [0.28, 0.04], color: col, alpha: 1, add: 1, tex: P.GLINT, grav: 22, drag: 1, floor: y - 0.05 });
    }
  }
  flour(x, y, z, count = 16, spread = 3, col = [0.98, 0.96, 0.9]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = spread * (0.3 + R());
      this.ps.emit({ x: x + Math.cos(a) * 0.5, y: y + R() * 0.8, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * s, vy: 1 + R() * 4, vz: Math.sin(a) * s, life: 1.0 + R() * 1.1, size: [1.2, 4.5 + R() * 2.5], color: col, alpha: 0.5, tex: R() < 0.5 ? P.SMOKE : P.PUFF, drag: 2.2, spin: (R() - 0.5) * 1.5 });
    }
  }
  chunks(x, y, z, count = 10, col = [0.8, 0.1, 0.06], speed = 7, size = 0.35) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = speed * (0.3 + R() * 0.8);
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 3 + R() * speed, vz: Math.sin(a) * s, life: 0.7 + R() * 0.6, size: (() => { const k = size * (0.4 + 0.95 * R() * R() + 0.25 * R()); return [k, k * 0.92]; })(), stretch: R() * 0.7, color: ((k) => [col[0] * k, col[1] * k, col[2] * k])(0.72 + 0.4 * R()), alpha: 1, tex: P.CRUMB, grav: 26, drag: 0.6, floor: 0.08, spin: (R() - 0.5) * 12, fadeIn: 0.02 });
    }
  }
  /** drops of water flung up: small, round, bright */
  drops(x, y, z, count = 6, speed = 6, size = 0.3) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = speed * (0.25 + R() * 0.75), k = size * (0.45 + 0.9 * R() * R());
      this.ps.emit({ x: x + (R() - 0.5) * 0.5, y, z: z + (R() - 0.5) * 0.5, vx: Math.cos(a) * s, vy: speed * (0.45 + 0.75 * R()), vz: Math.sin(a) * s, life: 0.4 + R() * 0.35, size: [k, k * 0.7], color: [1.05, 0.98, 1.15], alpha: 0.9, add: 0.3, tex: P.GLOW, grav: 28, drag: 0.4, floor: 0.06, fadeIn: 0.02 });
    }
  }
  /** a pot boiling over: a rolling column of steam */
  steam(x, y, z, count = 10, spread = 1.5) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = spread * R();
      this.ps.emit({ x: x + Math.cos(a) * s, y: y + R() * 0.6, z: z + Math.sin(a) * s, vx: Math.cos(a) * 1.2, vy: 4 + R() * 6, vz: Math.sin(a) * 1.2, life: 1.1 + R() * 1.2, size: [1.4, 6 + R() * 4], color: [0.95, 0.95, 0.97], alpha: 0.3, tex: R() < 0.6 ? P.SMOKE : P.PUFF, drag: 1.2, spin: (R() - 0.5) * 1.2, fadeIn: 0.12 });
    }
  }
  /** a flambe: a ball of flame that rolls up off the pan */
  flare(x, y, z, count = 14, size = 1) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = R() * 1.6 * size, hot = R();
      this.ps.emit({ x: x + Math.cos(a) * s * 0.4, y: y + R() * 0.5, z: z + Math.sin(a) * s * 0.4, vx: Math.cos(a) * s, vy: (5 + R() * 9) * size, vz: Math.sin(a) * s, life: 0.35 + R() * 0.45, size: [2.6 * size, 0.6 * size], color: [4.2, 1.2 + hot * 1.6, 0.25 + hot * 0.5], alpha: 0.85, add: 1, tex: P.GLOW, drag: 1.6, fadeIn: 0.03 });
    }
    this.ps.emit({ x, y: y + 1.5, z, life: 0.3, size: [2, 12 * size], color: [3.5, 1.6, 0.4], alpha: 0.4, add: 1, tex: P.GLOW, fadeIn: 0.03 });
    this.sparks(x, y + 1, z, 8);
  }
  /** broken crockery skittering across the floor */
  shards(x, y, z, count = 14, speed = 8) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = speed * (0.3 + R() * 0.8);
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 2 + R() * 6, vz: Math.sin(a) * s, life: 0.8 + R() * 0.7, size: (() => { const k = 0.2 + 0.42 * R() * R(); return [k, k * 0.92]; })(), stretch: R() * 0.9, color: [0.9, 0.86, 0.82], alpha: 1, tex: P.CRUMB, grav: 28, drag: 0.5, floor: 0.08, spin: (R() - 0.5) * 16, fadeIn: 0.02 });
    }
  }
  /** flour that streams off somebody's coat as he runs (bx, bz: backwards, unit) */
  wisp(x, y, z, bx = 0, bz = 0) {
    this.ps.emit({ x: x + (R() - 0.5) * 0.7, y: y + R() * 0.5, z: z + (R() - 0.5) * 0.7, vx: bx * 2 + (R() - 0.5) * 1.6, vy: 0.5 + R() * 1.4, vz: bz * 2 + (R() - 0.5) * 1.6, life: 0.4 + R() * 0.3, size: [0.5, 1.7 + R() * 0.7], color: [0.98, 0.95, 0.9], alpha: 0.26, tex: R() < 0.5 ? P.SMOKE : P.PUFF, drag: 2.6, spin: (R() - 0.5) * 2 });
  }
  /** his feet at full gallop: a little dust and a crumb or two flicked up and back (bx, bz: backwards, unit) */
  kick(x, y, z, bx, bz) {
    const s = 3 + R() * 4;
    this.ps.emit({ x: x + (R() - 0.5) * 0.9, y: y + 0.1, z: z + (R() - 0.5) * 0.9, vx: bx * s + (R() - 0.5) * 1.5, vy: 0.6 + R() * 1.6, vz: bz * s + (R() - 0.5) * 1.5, life: 0.28 + R() * 0.22, size: [0.4, 1.5], color: [0.78, 0.7, 0.6], alpha: 0.26, tex: P.PUFF, drag: 4.5 });
    if (R() < 0.45) this.ps.emit({ x, y: y + 0.15, z, vx: bx * (4 + R() * 5) + (R() - 0.5) * 3, vy: 2.5 + R() * 3.5, vz: bz * (4 + R() * 5) + (R() - 0.5) * 3, life: 0.35 + R() * 0.2, size: [0.16, 0.12], color: [0.62, 0.5, 0.38], alpha: 1, tex: P.CRUMB, grav: 28, drag: 0.8, floor: y + 0.05, spin: (R() - 0.5) * 14 });
  }
  streaks(x, y, z, dx, dz, count = 3, col = [1, 1, 1]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      this.ps.emit({ x: x + (R() - 0.5) * 1.2, y: y + R() * 1.4, z: z + (R() - 0.5) * 1.2, vx: dx * 10, vz: dz * 10, life: 0.18, size: [1.6, 2.4], rot: Math.atan2(-dz, dx), color: col, alpha: 0.25, tex: P.STREAK, stretch: 2 });
    }
  }
}
