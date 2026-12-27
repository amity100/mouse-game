// How much this device can draw. At the start it is measured (measure(): the title, drawn a few times and waited for), and while the game runs the size of the
// picture follows the device's speed (tick()): quickly down when pictures come late, slowly up again when there is room. Changing it costs nothing (Gfx.scale).
export class Quality {
  constructor(gfx, forced) {
    this.gfx = gfx; const mq = (q) => matchMedia(q).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 3), touch = this.touch = mq('(pointer: coarse)'), cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    // (an iPhone owns up to two cores and to no memory at all, whatever it is: its screen tells. Three points to the pixel: none of those is slow)
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let tier = 'high'; if (touch) tier = apple ? (dpr >= 3 || Math.min(screen.width, screen.height) > 700 ? 'high' : 'med') : (cores <= 4 || mem <= 3) ? 'low' : (cores >= 8 && mem >= 6 ? 'high' : 'med');
    if (forced) tier = forced; this.tier = tier; this.forced = !!forced; this.dpr = dpr;
    // a phone: little or no multisampling (its outlines are smoothed in a pass of their own: FRAG_SMOOTH), colours in four bytes, soft passes and mirror of a fixed, small size, the middle size of the painted surfaces; its picture has at most two points to the pixel - its own points are finer than an eye can tell
    const T = touch ? {
      high: { maxPR: Math.min(dpr, 2.0), minPR: 1.15, samples: 2, soft: 0.75, shadow: 1024, particles: 1, mirror: 0.6 },
      med: { maxPR: Math.min(dpr, 1.75), minPR: 1.0, samples: 0, soft: 0.7, shadow: 1024, particles: 0.8, mirror: 0.5 },
      low: { maxPR: Math.min(dpr, 1.4), minPR: 0.8, samples: 0, soft: 0.6, shadow: 1024, particles: 0.55, mirror: 0.42 },
    } : {
      high: { maxPR: Math.min(dpr, 2.0), minPR: 0.75, samples: 4, soft: 0, shadow: 2048, particles: 1, mirror: 0.42 },
      med: { maxPR: Math.min(dpr, 1.6), minPR: 0.7, samples: 4, soft: 0, shadow: 1536, particles: 0.8, mirror: 0.36 },
      low: { maxPR: Math.min(dpr, 1.25), minPR: 0.6, samples: 2, soft: 0, shadow: 1024, particles: 0.55, mirror: 0.28 },
    };
    this.s = { bloom: true, ...T[tier] }; this.fine = tier === 'high' && !touch;      // (fine: the big pictures of the painted surfaces, src/engine/paint.js)
    this.pr = this.s.maxPR; this.locked = false; this.onChange = null; this.gpu = null;
    this.reset(); this.lost = 0; this.hold = 4; this.since = 0; this.want = 1 / 60; this.lean = 0; this.vain = 0; this.cpu = 0; this.fps = 60; this.where = ''; this.clear();
    gfx.configure({ samples: this.s.samples, bloom: this.s.bloom, aa: touch || !this.s.samples, small: touch });
  }
  /** a new run: a new account of how it went */
  clear() { this.log = { n: 0, late: 0, long: 0, worst: 0, at: '', by: {} }; }
  reset() { this.sum = 0; this.n = 0; this.late = 0; this.busy = 0; }
  /** how sharp the floor's mirror is (0: no mirror, the painted room is reflected instead). On a phone it is measured against the window, not against the picture: it is a blurred streak, whatever the picture's size */
  mirror() { const m = this.gfx.mirror; if (!m) return; m.on = this.s.mirror > 0; if (m.on) { m.scale = this.touch ? Math.min(0.42, this.s.mirror / this.s.maxPR) : this.s.mirror; if (this.gfx.w) { m.setSize(this.gfx.w, this.gfx.h); this.gfx.scale(this.gfx.k); } } }
  get shadowSize() { return this.s.shadow; }
  get particleScale() { return this.s.particles; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight, top = this.locked ? this.pr : this.s.maxPR;
    if (this.s.soft) this.gfx.configure({ soft: Math.round(w * this.s.soft) }); this.gfx.setSize(w * top, h * top); this.gfx.scale(this.pr / top);
  }
  set(pr) { this.pr = Math.max(this.s.minPR, Math.min(this.s.maxPR, pr)); this.gfx.scale(this.pr / this.s.maxPR); }

  /** How long does this device need for a picture? The scene as it stands, drawn at two sizes and waited for each time; the size is chosen so that two thirds of a sixtieth of a second are enough (the rest is for heavier scenes and for a phone that grows warm). */
  measure(scene, camera) {
    if (this.locked || this.forced) return; const g = this.gfx, gl = g.renderer.getContext(), px = new Uint8Array(4), t0 = performance.now(), top = this.s.maxPR;
    const once = () => { const t = performance.now(); g.render(scene, camera, 0); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }, best = (n, till) => { let b = 1e9; for (let i = 0; i < n && (i < 2 || performance.now() - t0 < till); i++) b = Math.min(b, once()); return b; };
    g.scale(1); once(); const a = best(8, 260); g.scale(0.6); const b = best(5, 420); const per = Math.max((a - b) / (1 - 0.36), a * 0.25), fix = Math.max(a - per, 0), room = 10.5;      // (a chip wakes up slowly: the quickest one counts)
    let k = Math.sqrt(Math.max(room - fix, 0.5) / per); if (k < 0.85 && this.touch && this.s.samples) { this.lighten(); return this.measure(scene, camera); }
    k = Math.min(1, Math.max(this.s.minPR / top, k)); this.bench = { a: +a.toFixed(1), b: +b.toFixed(1), k: +k.toFixed(2) }; this.set(top * k);
    if (fix + per * k * k > 17) this.lighten(); if (fix + per * k * k > 24) this.lighten();
  }

  /** one step lighter in what does not hang on the picture's size; false: there is nothing left */
  lighten() {
    const s = this.s; if (this.touch && s.samples > 0) { s.samples = 0; this.gfx.configure({ samples: 0, aa: true }); return true; }      // (the outlines are smoothed all the same)
    this.lean++;
    if (this.lean === 1) { this.onChange?.('people'); return true; }
    if (s.mirror > 0.3 * (this.touch ? 1.2 : 1)) { s.mirror *= 0.6; this.mirror(); return true; }
    if (s.samples > 0) { s.samples = 0; this.gfx.configure({ samples: 0, aa: true }); return true; }
    if (s.minPR > (this.touch ? 0.85 : 0.6)) { s.minPR = this.touch ? 0.85 : 0.6; return true; }
    if (s.mirror > 0) { s.mirror = 0; this.mirror(); return true; }
    if (s.bloom) { s.bloom = false; this.gfx.configure({ bloom: false }); return true; }
    return false;
  }

  /** every picture: dt = the real time since the last one (seconds), cpu = how long our own work on it took (ms) */
  tick(dt, cpu = 0) {
    const L = this.log, slow = dt > this.want * 1.45, B = L.by[this.where] || (L.by[this.where] = [0, 0, 0, 0, 0, 0]);          // (per scene: pictures, late ones, seconds, our own ms, the worst one, the picture's height)
    if (dt > 0.09 && dt < 5) { L.long++; if (dt * 1000 > L.worst) { L.worst = Math.round(dt * 1000); L.at = this.where; } }
    if (dt > 0.25) { this.reset(); return; } this.sum += dt; this.n++; this.busy += cpu; L.n++; B[0]++; B[2] += dt; B[3] += cpu; B[5] += this.gfx.rh; if (dt * 1000 > B[4]) B[4] = dt * 1000; if (slow) { this.late++; L.late++; B[1]++; }
    if (this.sum < 0.4 || this.n < 6) return;
    const avg = this.sum / this.n, late = this.late / this.n; this.cpu = this.busy / this.n; this.fps = 1 / avg; this.since += this.sum; this.reset(); if (this.locked) return;
    if (avg > this.want * 1.13 || late > 0.22) {
      // too slow. (A phone that saves its battery shows 30 pictures a second however little there is to draw: two steps that change nothing are taken back, and 30 is what it gets)
      if (this.last) { if (avg > this.last.avg * 0.96) this.vain++; else this.vain = 0; } if (this.vain >= 3 && avg > 0.0305 && avg < 0.0365) { this.want = 1 / 30; this.set(this.last.pr); this.vain = 0; this.last = null; return; }
      if (this.up) { this.hold = Math.min(60, this.hold * 2); this.up = false; } this.since = 0; const first = this.last || { avg, pr: this.pr };
      if (this.pr > this.s.minPR + 0.01 && this.cpu < avg * 720) this.set(this.pr * Math.max(0.74, Math.min(0.94, Math.sqrt(this.want / avg)))); else this.lighten(); this.last = { avg, pr: first.pr };
    } else {
      this.last = null; this.vain = 0; if (this.pr < this.s.maxPR - 0.01 && late < 0.04 && this.since > this.hold) { this.set(this.pr * 1.07); this.up = true; this.since = this.hold * 0.6; } else if (this.up && this.since > this.hold * 0.9) this.up = false;
    }
  }
  /** one line for the pause card: whoever says "it is slow" can send a picture of it */
  report() {
    if (this.gpu === null) { const gl = this.gfx.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); let n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); n = String(n || '').replace(/^ANGLE \((.*)\)$/, '$1').split(',').slice(0, 2).join(' ').replace(/\(TM\)|Direct3D.*|OpenGL.*|Vulkan.*/g, '').replace(/\s+/g, ' ').trim(); this.gpu = n.slice(0, 28); }
    const L = this.log, b = this.bench, bad = Object.entries(L.by).filter(([, v]) => v[0] > 60 && v[1] / v[0] > 0.1).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v[1] / v[0] * 100)}%`).join(' ');
    return [`${Math.round(this.fps)} fps`, `${this.gfx.rw}×${this.gfx.rh}`, `cpu ${this.cpu.toFixed(1)}`, `late ${L.n ? Math.round(L.late / L.n * 100) : 0}%`, bad, L.long ? `stops ${L.long} (${L.worst} ${L.at})` : '', b ? `${b.a}/${b.b}` : '', this.lean ? 'L' + this.lean : '', this.gpu].filter(Boolean).join(' · ');
  }
}
