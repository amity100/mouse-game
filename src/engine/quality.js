// Picks a starting quality for the device and then keeps the frame-rate smooth by
// lowering the internal resolution (and later effects) when frames get slow.
export class Quality {
  constructor(gfx, forced) {
    this.gfx = gfx;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const touch = matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    let tier = 'high';
    // (an iPhone owns up to two cores and to no memory at all, whatever it is: its screen tells. Three points to the pixel: none of those is slow)
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), strong = touch && !apple && cores >= 8 && mem >= 8;
    if (touch) tier = apple ? (dpr >= 3 || Math.min(screen.width, screen.height) > 700 ? 'high' : 'med') : (cores <= 4 || mem <= 3) ? 'low' : (cores >= 8 && mem >= 6 ? 'high' : 'med');
    if (forced) tier = forced;
    this.tier = tier;
    this.fine = tier === 'high' && (!touch || strong);      // (room for the big pictures: src/engine/paint.js)
    this.dpr = dpr;
    this.forced = !!forced;
    const T = {
      high: { maxPR: Math.min(dpr, strong ? 2.4 : 2.0), minPR: 1.0, samples: 4, bloom: true, shadow: 2048, particles: 1, mirror: 0.42 },
      med: { maxPR: Math.min(dpr, 1.6), minPR: 0.9, samples: 4, bloom: true, shadow: 1536, particles: 0.8, mirror: 0.36 },
      low: { maxPR: Math.min(dpr, 1.25), minPR: 0.75, samples: 2, bloom: true, shadow: 1024, particles: 0.55, mirror: 0.28 },
    };
    this.s = { ...T[tier] };
    this.pr = this.s.maxPR;
    this.acc = 0; this.frames = 0; this.slow = 0; this.good = 0; this.level = 0;
    this.locked = false;
    this.onChange = null;
    gfx.configure({ samples: this.s.samples, bloom: this.s.bloom });
  }
  /** how sharp the floor's mirror is (0: no mirror, the painted room is reflected instead) */
  mirror() { const m = this.gfx.mirror; if (!m) return; m.on = this.s.mirror > 0; if (m.on) { m.scale = this.s.mirror; if (this.gfx.w) m.setSize(this.gfx.w, this.gfx.h); } }
  get shadowSize() { return this.s.shadow; }
  get particleScale() { return this.s.particles; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.gfx.setSize(w * this.pr, h * this.pr);
  }
  // call every frame with the real frame time
  tick(dtReal) {
    if (this.locked || dtReal > 0.25) return;
    this.acc += dtReal; this.frames++;
    if (this.acc < 0.75) return;
    const avg = (this.acc / this.frames) * 1000;
    this.acc = 0; this.frames = 0;
    this.lastAvg = avg;
    // a phone that saves its battery shows 30 pictures a second however little there is to draw: a step that did not help is taken back, and then he is left alone
    if (this.tried) { const t = this.tried; if (++t.n >= 2) { if (avg > t.avg * 0.93) t.vain++; else t.vain = 0; this.tried = null; if (t.vain >= 2 && avg > 31 && avg < 36) { this.restore(t.from); this.cap = avg * 1.2; this.vain = 0; return; } this.vain = t.vain; this.from = t.vain ? t.from : null; } }
    if (avg > (this.cap || 21)) {            // under ~48 fps
      this.slow++; this.good = 0;
      if (this.slow >= 2 && !this.tried) { this.slow = 0; this.tried = { avg, n: 0, vain: this.vain || 0, from: this.from || { pr: this.pr, s: { ...this.s } } }; this._down(avg > 30 ? 0.8 : 0.9); }
    } else { this.slow = 0; this.good++; }
  }
  /** back to what it was before the steps that did not help */
  restore(from) { this.pr = from.pr; const s = this.s, old = { ...s }; Object.assign(s, from.s); if (s.samples !== old.samples || s.bloom !== old.bloom) this.gfx.configure({ samples: s.samples, bloom: s.bloom }); if (s.shadow !== old.shadow) this.onChange?.('shadow'); if (s.mirror !== old.mirror) this.mirror(); this.from = null; this.resize(); }
  _down(f) {
    if (this.pr > this.s.minPR + 0.01) {
      this.pr = Math.max(this.s.minPR, this.pr * f);
    } else if (this.s.samples > 0) {
      this.s.samples = this.s.samples > 2 ? 2 : 0;
      this.gfx.configure({ samples: this.s.samples });
    } else if (this.s.shadow > 1024) {
      this.s.shadow = 1024; this.onChange?.('shadow');
    } else if (this.s.mirror > 0) {
      this.s.mirror = this.s.mirror > 0.25 ? 0.22 : 0; this.mirror();
    } else if (this.s.minPR > 0.6) {
      this.s.minPR = 0.6; this.pr = Math.max(0.6, this.pr * f);
    } else if (this.s.bloom) {
      this.s.bloom = false; this.gfx.configure({ bloom: false });
    } else return;
    this.level++;
    this.resize();
  }
}
