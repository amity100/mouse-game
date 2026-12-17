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
    if (touch) tier = (cores <= 4 || mem <= 3) ? 'low' : (cores >= 8 && mem >= 6 ? 'high' : 'med');
    if (forced) tier = forced;
    this.tier = tier;
    this.dpr = dpr;
    this.forced = !!forced;
    const T = {
      high: { maxPR: Math.min(dpr, touch ? 2.0 : 2.0), minPR: 1.0, samples: 4, bloom: true, shadow: 2048, particles: 1 },
      med: { maxPR: Math.min(dpr, 1.6), minPR: 0.9, samples: 4, bloom: true, shadow: 1536, particles: 0.8 },
      low: { maxPR: Math.min(dpr, 1.25), minPR: 0.75, samples: 2, bloom: true, shadow: 1024, particles: 0.55 },
    };
    this.s = { ...T[tier] };
    this.pr = this.s.maxPR;
    this.acc = 0; this.frames = 0; this.slow = 0; this.good = 0; this.level = 0;
    this.locked = false;
    this.steps = []; this.retryAfter = 0; this.ups = 0;
    this.onChange = null;
    gfx.configure({ samples: this.s.samples, bloom: this.s.bloom });
  }
  get shadowSize() { return this.s.shadow; }
  get particleScale() { return this.s.particles; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.gfx.setSize(w * this.pr, h * this.pr);
  }
  // call every frame with the real frame time
  tick(dtReal) {
    if (this.locked || this.forced || dtReal > 0.25 || dtReal<=0) return;
    this.acc += dtReal; this.frames++;
    if (this.acc < 0.75) return;
    const avg = (this.acc / this.frames) * 1000;
    this.acc = 0; this.frames = 0;
    this.lastAvg = avg;
    this.retryAfter=Math.max(0,this.retryAfter-1);
    if (avg > 21) {            // under ~48 fps
      this.slow++; this.good = 0;
      if (this.slow >= 2) { this.slow = 0; this._down(avg > 30 ? 0.8 : 0.9); }
    } else {
      this.slow=0;
      this.good = avg<17.9 && !this.retryAfter ? this.good+1 : 0;
      if (this.steps.length && this.good>=9) this._up();
    }
  }
  _up() {
    const prior=this.steps.pop();
    if(!prior)return;
    const old=this.s;
    this.pr=prior.pr; this.s=prior.settings;
    if(this.s.samples!==old.samples || this.s.bloom!==old.bloom)
      this.gfx.configure({samples:this.s.samples,bloom:this.s.bloom});
    if (this.s.shadow!==old.shadow)this.onChange?.('shadow');
    this.level=this.steps.length; this.good=0; this.ups=5; this.retryAfter=5;
    this.resize();
  }
  _down(f) {
    const prior={pr:this.pr,settings:{...this.s}};
    if (this.pr > this.s.minPR + 0.01) {
      this.pr = Math.max(this.s.minPR, this.pr * f);
    } else if (this.s.samples > 0) {
      this.s.samples = this.s.samples > 2 ? 2 : 0;
      this.gfx.configure({ samples: this.s.samples });
    } else if (this.s.shadow > 1024) {
      this.s.shadow = 1024; this.onChange?.('shadow');
    } else if (this.s.minPR > 0.6) {
      this.s.minPR = 0.6; this.pr = Math.max(0.6, this.pr * f);
    } else if (this.s.bloom) {
      this.s.bloom = false; this.gfx.configure({ bloom: false });
    } else return;
    this.steps.push(prior);
    this.retryAfter=this.retryAfter && this.ups ? 34 : 7;
    this.ups=0;
    this.level=this.steps.length;
    this.resize();
  }
}
