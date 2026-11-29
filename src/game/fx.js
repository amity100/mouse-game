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
    this.ps.emit({ x, y: y + 0.12, z, life: 0.32, size: [size * 0.3, size], color: col, alpha, tex: P.RING, rot: 0, fadeIn: 0.05 });
  }
  sparkle(x, y, z, count = 7, col = [3.2, 2.3, 0.5]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = 3 + R() * 5;
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 2 + R() * 5, vz: Math.sin(a) * s, life: 0.3 + R() * 0.3, size: [0.5, 0.05], color: col, alpha: 1, add: 1, tex: P.GLINT, drag: 3.5, grav: 6, spin: (R() - 0.5) * 8 });
    }
    this.ps.emit({ x, y, z, life: 0.22, size: [0.5, 2.4], color: col, alpha: 0.55, add: 1, tex: P.PUFF, fadeIn: 0.02 });
  }
  stars(x, y, z, count = 8, col = [3.5, 3.0, 0.8]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = (i / n) * 6.283 + R(), s = 5 + R() * 5;
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 4 + R() * 6, vz: Math.sin(a) * s, life: 0.5 + R() * 0.4, size: [0.9, 0.2], color: col, alpha: 1, add: 0.6, tex: P.STAR, drag: 2.2, grav: 14, spin: (R() - 0.5) * 14 });
    }
    this.ps.emit({ x, y, z, life: 0.16, size: [1, 5], color: [3, 3, 2.4], alpha: 0.8, add: 1, tex: P.PUFF, fadeIn: 0.02 });
  }
  sparks(x, y, z, count = 10, dx = 0, dz = 0, col = [4, 2.4, 0.6]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      this.ps.emit({ x, y, z, vx: dx * (3 + R() * 6) + (R() - 0.5) * 5, vy: 2 + R() * 7, vz: dz * (3 + R() * 6) + (R() - 0.5) * 5, life: 0.25 + R() * 0.35, size: [0.28, 0.04], color: col, alpha: 1, add: 1, tex: P.GLINT, grav: 22, drag: 1, floor: y - 0.05 });
    }
  }
  flour(x, y, z, count = 16, spread = 3, col = [0.98, 0.96, 0.9]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = spread * (0.3 + R());
      this.ps.emit({ x: x + Math.cos(a) * 0.5, y: y + R() * 0.8, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * s, vy: 1 + R() * 4, vz: Math.sin(a) * s, life: 1.0 + R() * 1.1, size: [1.2, 4.5 + R() * 2.5], color: col, alpha: 0.42, tex: R() < 0.5 ? P.SMOKE : P.PUFF, drag: 2.2, spin: (R() - 0.5) * 1.5 });
    }
  }
  chunks(x, y, z, count = 10, col = [0.8, 0.1, 0.06], speed = 7, size = 0.35) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      const a = R() * 6.283, s = speed * (0.3 + R() * 0.8);
      this.ps.emit({ x, y, z, vx: Math.cos(a) * s, vy: 3 + R() * speed, vz: Math.sin(a) * s, life: 0.7 + R() * 0.6, size: [size, size * 0.7], color: col, alpha: 1, tex: P.CRUMB, grav: 26, drag: 0.6, floor: 0.08, spin: (R() - 0.5) * 12, fadeIn: 0.02 });
    }
  }
  streaks(x, y, z, dx, dz, count = 3, col = [1, 1, 1]) {
    for (let i = 0, n = this.n(count); i < n; i++) {
      this.ps.emit({ x: x + (R() - 0.5) * 1.2, y: y + R() * 1.4, z: z + (R() - 0.5) * 1.2, vx: dx * 10, vz: dz * 10, life: 0.18, size: [1.6, 2.4], rot: Math.atan2(-dz, dx), color: col, alpha: 0.25, tex: P.STREAK, stretch: 2 });
    }
  }
}
