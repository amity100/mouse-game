// How much this device can draw. It starts from what its chip is known for (or from a measurement: measure()), and while the game runs the size of the picture follows
// what the chip really manages (tick()): down when pictures KEEP coming late, up again when there is room. Changing it costs nothing (Gfx.scale).
// Learned from a real phone (Galaxy S22 Ultra, 60 pictures a second in every scene): a single stop - a shader made ready, a picture sent to the chip - says nothing about how
// much it can draw, a measurement right after the loading says nothing at all (the chip still sleeps), and what is taken away has to come back when it turns out that there was room.
// And from its second visit: there the size of the picture was not what held it up - at a fifth of the points it was as late as before, and the player had looked at a blurred picture for nothing.
// So a step down is a question: did it help? If not it is taken back at once and not asked again for a good while; a strong chip never goes below a picture that still looks sharp, nor loses the
// floor's reflections and the glow, unless the game really crawls; and a picture that comes half a step late (a screen that shows 120) weighs half.
// Then as before: only a window FULL of late pictures counts, stops are left out, our own slow moments (JavaScript) are told apart from the chip's, and every step is taken back in time.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
/** chips by name -> the picture they begin with (points to the pixel) */
const CHIPS = [[/Adreno.*?\b(7[3-9]\d|[89]\d\d)\b/i, 1.6], [/Adreno.*?\b(6[5-9]\d|7[0-2]\d)\b/i, 1.45], [/Adreno.*?\b(6[1-4]\d)\b/i, 1.1], [/Immortalis|Mali-G(7[1-9]\d|9\d\d)\b/i, 1.6], [/Mali-G7[6-8]\b|Mali-G6[1-9]\d\b/i, 1.3], [/Xclipse 9/i, 1.5], [/Apple/i, 1.8]];

export class Quality {
  constructor(gfx, forced) {
    this.gfx = gfx; const mq = (q) => matchMedia(q).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 3), touch = this.touch = mq('(pointer: coarse)'), cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    // (an iPhone owns up to two cores and to no memory at all, whatever it is: its screen tells. Three points to the pixel: none of those is slow)
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let tier = 'high'; if (touch) tier = apple ? (dpr >= 3 || Math.min(screen.width, screen.height) > 700 ? 'high' : 'med') : (cores <= 4 || mem <= 3) ? 'low' : (cores >= 8 && mem >= 6 ? 'high' : 'med');
    if (forced) tier = forced; this.tier = tier; this.forced = !!forced; this.dpr = dpr; this.gpu = this._chip();
    // a phone: no multisampling (its outlines are smoothed in a pass of their own: FRAG_SMOOTH), colours in four bytes, soft passes and mirror of a fixed, small size, the middle size of the painted surfaces; its picture has at most two points to the pixel - its own points are finer than an eye can tell
    const T = touch ? {
      high: { maxPR: Math.min(dpr, 2.0), minPR: 1.1, samples: 0, soft: 0.75, shadow: 1024, particles: 1, mirror: 0.6 },
      med: { maxPR: Math.min(dpr, 1.75), minPR: 1.0, samples: 0, soft: 0.7, shadow: 1024, particles: 0.8, mirror: 0.5 },
      low: { maxPR: Math.min(dpr, 1.4), minPR: 0.8, samples: 0, soft: 0.6, shadow: 1024, particles: 0.55, mirror: 0.42 },
    } : {
      high: { maxPR: Math.min(dpr, 2.0), minPR: 0.75, samples: 4, soft: 0, shadow: 2048, particles: 1, mirror: 0.42 },
      med: { maxPR: Math.min(dpr, 1.6), minPR: 0.7, samples: 4, soft: 0, shadow: 1536, particles: 0.8, mirror: 0.36 },
      low: { maxPR: Math.min(dpr, 1.25), minPR: 0.6, samples: 2, soft: 0, shadow: 1024, particles: 0.55, mirror: 0.28 },
    };
    this.s = { bloom: true, ...T[tier] }; this.fine = tier === 'high' && !touch;      // (fine: the big pictures of the painted surfaces, src/engine/paint.js)
    this.pr = this.s.maxPR; this.locked = false; this.onChange = null; this.undo = []; this.first = this.known = 0; if (touch) for (const [re, pr] of CHIPS) if (re.test(this.gpu)) { this.known = Math.min(pr, this.s.maxPR); if (pr >= 1.45) this.s.minPR = Math.min(1.25, this.s.maxPR); break; }
    this.want = 1 / 60; this.lean = 0; this.cpu = 0; this.fps = 60; this.where = ''; this.at = null; this.know = {}; this.steps = []; this.hold = 2.5; this.good = 0; this.strain = 0; this.skip = 0; this.trial = null; this.ask = null; this.deaf = 0; this.crawl = 0; this.clock = 0; this.chip = 0; this.reset(); this.clear();
    gfx.configure({ samples: this.s.samples, bloom: this.s.bloom, aa: touch || !this.s.samples, small: touch });
  }
  _chip() { const gl = this.gfx.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); return String(n || '').replace(/^ANGLE \((.*)\)$/, '$1').split(',').slice(0, 2).join(' ').replace(/\(TM\)|Direct3D.*|OpenGL.*|Vulkan.*/g, '').replace(/\s+/g, ' ').trim().slice(0, 28); }
  /** a new run: a new account of how it went */
  clear() { this.log = { n: 0, late: 0, long: 0, worst: 0, at: '', by: {} }; }
  /** the window in which pictures are counted begins anew */
  reset() { const w = this.win || (this.win = {}); w.n = w.late = w.own = 0; w.t = w.c = 0; }
  /** how sharp the floor's mirror is (0: no mirror, the painted room is reflected instead). On a phone it is measured against the window, not against the picture: it is a blurred streak, whatever the picture's size */
  mirror() { const m = this.gfx.mirror; if (!m) return; m.on = this.s.mirror > 0; m.half = !!this.touch; if (m.on) { m.scale = this.touch ? Math.min(0.42, this.s.mirror / this.s.maxPR) : this.s.mirror; if (this.gfx.w) { m.setSize(this.gfx.w, this.gfx.h); this.gfx.scale(this.gfx.k); } } }
  get shadowSize() { return this.s.shadow; }
  get particleScale() { return this.s.particles; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight, top = this.locked ? this.pr : this.s.maxPR;
    if (this.s.soft) this.gfx.configure({ soft: Math.round(w * this.s.soft) }); this.gfx.setSize(w * top, h * top); this.gfx.scale(this.pr / top);
  }
  set(pr) { this.pr = clamp(pr, this.s.minPR, this.s.maxPR); this.gfx.scale(this.pr / this.s.maxPR); }

  /** How long does this device need for a picture? The scene as it stands, drawn at two sizes and waited for each time - after the chip has been woken with pictures for a third of a second. It only says where to begin */
  measure(scene, camera) {
    if (this.locked || this.forced) return; const g = this.gfx, gl = g.renderer.getContext(), px = new Uint8Array(4), top = this.s.maxPR, start = performance.now(), js = [];
    const once = () => { const t = performance.now(); g.render(scene, camera, 0); js.push(performance.now() - t); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], some = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(once()); return mid(a); };
    g.scale(1); let last = 1e9, n = 0; while (performance.now() - start < 350 || n < 4) { last = once(); n++; if (performance.now() - start > 900) break; }
    const a = some(5); g.scale(0.6); once(); const b = some(4), own = mid(js), per = Math.max((a - b) / (1 - 0.36), (a - own) * 0.2, 0.5), fix = Math.max(a - own - per, 0);
    let k = Math.sqrt(Math.max(12 - fix, 0.5) / per); this.bench = { a: +a.toFixed(1), b: +b.toFixed(1), js: +own.toFixed(1), k: +Math.min(1, k).toFixed(2) };
    let pr = clamp(top * k, this.s.minPR, top); if (this.known) pr = Math.max(pr, this.known); else if (this.touch && this.tier === 'high') pr = Math.max(pr, 1.3); this.set(pr); this.first = this.pr;
    if (!this.known && fix > 22) this.lighten(); if (!this.known && fix > 34) this.lighten();
  }

  /** one step lighter in what does not hang on the picture's size; false: there is nothing left. What shows most goes last: the floor's reflections and the glow of the lights */
  lighten() {
    const s = this.s, U = this.undo, small = this.touch ? 0.36 : 0.26, low = this.touch ? 0.9 : 0.6;
    if (s.mirror > small) { const m = s.mirror; s.mirror = small; this.mirror(); U.push(() => { s.mirror = m; this.mirror(); }); }
    else if (s.samples > 0) { const n = s.samples; s.samples = 0; this.gfx.configure({ samples: 0, aa: true }); U.push(() => { s.samples = n; this.gfx.configure({ samples: n, aa: this.touch }); }); }
    else if (s.minPR > low) { const m = s.minPR; s.minPR = low; U.push(() => { s.minPR = m; if (this.pr < m) this.set(m); }); }
    else if (!this.few) { this.few = true; this.onChange?.('people', true); U.push(() => { this.few = false; this.onChange?.('people', false); }); }
    else if (s.mirror > 0) { const m = s.mirror; s.mirror = 0; this.mirror(); U.push(() => { s.mirror = m; this.mirror(); }); }
    else if (s.minPR > low * 0.8) { const m = s.minPR; s.minPR = low * 0.8; U.push(() => { s.minPR = m; if (this.pr < m) this.set(m); }); }
    else if (s.bloom) { s.bloom = false; this.gfx.configure({ bloom: false }); U.push(() => { s.bloom = true; this.gfx.configure({ bloom: true }); }); }
    else return false; this.lean++; return true;
  }
  /** the last of those steps back again */
  richen() { const f = this.undo.pop(); if (!f) return false; f(); this.lean--; return true; }

  _note(what, share, avg) { if (this.steps.length < 90) this.steps.push([+this.clock.toFixed(1), this.where, what, +this.pr.toFixed(2), +share.toFixed(2), +(avg * 1000).toFixed(1), +this.cpu.toFixed(1), +this.chip.toFixed(1)]); }
  /** another scene: what was learned about it earlier in this visit counts, a trial of the scene before does not */
  _enter() { this.at = this.where; const K = this.know[this.at] || (this.know[this.at] = { cap: 9, pr: 0 }); this.trial = this.ask = null; this.good = Math.min(this.good, 0.5); this.hold = 2.5; this.strain = 0; if (K.pr && !this.locked) { if (K.pr < this.pr) this.set(K.pr); else if (K.pr > this.pr) this.set(Math.min(K.pr, this.pr * 1.25)); } this.reset(); }

  /** every picture: dt = the real time since the last one (seconds), cpu = how long our own work on it took (ms) */
  tick(dt, cpu = 0) {
    const L = this.log, want = this.want, slow = dt > want * 1.45, B = L.by[this.where] || (L.by[this.where] = [0, 0, 0, 0, 0, 0, 0, 0, 0]);          // (per scene: pictures, late ones, seconds, our own ms, the worst one, the picture's height, late ones of our own making, the chip's ms: how often, sum)
    if (dt > 0.09 && dt < 5) { L.long++; if (dt * 1000 > L.worst) { L.worst = Math.round(dt * 1000); L.at = this.where; } }
    if (dt > 0.25) { this.reset(); this.skip = 4; return; } const back = this.behind(), own = slow && (cpu > want * 780 || (this.heard && !back));      // (late although the chip had long finished: our own work, or the phone's)
     this.clock += dt; L.n++; B[0]++; B[2] += dt; B[3] += cpu; B[5] += this.gfx.rh; if (dt * 1000 > B[4]) B[4] = dt * 1000; if (slow) { L.late++; B[1]++; if (own) B[6]++; } { const q = L.q || (L.q = { gaps: new Array(9).fill(0), lag: [0, 0], js: [0, 0], n: [0, 0] }), i = slow ? 1 : 0; q.gaps[Math.min(8, Math.round(dt * 120))]++; q.n[i]++; q.lag[i] += back; q.js[i] += cpu; }
    if (this.where !== this.at) this._enter();
    if (dt > want * 3.6) { this.skip = 3; return; } if (this.skip > 0) { this.skip--; return; }      // (a stop, and the hurry after it: nothing the size of the picture can help)
    const W = this.win; W.n++; W.t += dt; W.c += cpu; if (own) W.own++; else if (slow) W.late += clamp(dt / want - 1, 0.45, 1); if (W.t < 0.6 || W.n < 8) return;
    const avg = W.t / W.n, share = W.late / W.n, mine = W.own / W.n; this.cpu = W.c / W.n; this.fps = 1 / avg; const T = W.t; this.reset(); if (this.locked) return;
    const s = this.s, K = this.know[this.at], tr = this.trial; this.crawl = avg > want * 1.4 ? this.crawl + 1 : 0; const poor = this.crawl >= 4;          // (poor: well over two seconds under 43 pictures a second)
    if (this.ask) {      // the last step down: did it help?
      const q = this.ask; q.t += T; q.sum += share * T; if (q.t < 1.8) return; this.ask = null; if (q.sum / q.t > q.share * 0.6 && !poor) { this.set(q.pr); K.pr = q.pr; this.deaf = this.clock + 45; this.strain = 0; this._note('vain', q.sum / q.t, avg); return; }
    }
    if (share >= 0.2 || (share >= 0.1 && ++this.strain >= 2) || (tr && share >= 0.1)) {      // too much for the chip: at once when every fifth picture is late, after two windows when it is only strained
      this.good = 0; this.strain = 0;
      if (tr) { this.hold = Math.min(24, this.hold * 2.2); K.cap = tr.from * 1.03; this.trial = null; this.set(tr.from); this._note('back', share, avg); return; }
      // (a phone that saves its battery shows 30 pictures a second however little there is to draw: steps that change nothing are taken back, and 30 is what it gets)
      if (this.last && avg > this.last.avg * 0.96) this.vain = (this.vain || 0) + 1; else this.vain = 0; if (this.vain >= 2 && avg > 0.0305 && avg < 0.0365) { this.want = 1 / 30; this.set(this.last.pr); this.vain = 0; this.last = null; this._note('thirty', share, avg); return; }
      if (!poor && this.clock < this.deaf) return; const from = this.last?.pr ?? this.pr, was = this.pr; if (this.pr > s.minPR + 0.01) { this.set(this.pr * (share >= 0.2 ? clamp(Math.sqrt(want / avg) * 0.97, 0.74, 0.93) : 0.94)); this._note('down', share, avg); if (!poor) this.ask = { pr: was, share, t: 0, sum: 0 }; } else if (this.known >= 1.45 && !poor) { if (s.minPR > 1.05 && (this.floor = (this.floor || 0) + 1) >= 2) { s.minPR = 1.05; return; } this.deaf = this.clock + 12; this._note('enough', share, avg); return; } else { const ok = this.lighten(); this._note(ok ? 'lighter' : 'end', share, avg); }
      this.last = { avg, pr: from }; K.pr = this.pr; return;
    }
    this.last = null; if (share < 0.1) this.strain = 0; if (mine > 0.2) { this.mine = (this.mine || 0) + 1; if (this.mine >= 4 && !this.few) { this.few = true; this.onChange?.('people', true); this.undo.push(() => { this.few = false; this.onChange?.('people', false); }); this.lean++; this.mine = 0; this._note('people', mine, avg); } } else this.mine = 0;
    if (share > 0.05) { this.good *= 0.5; return; } this.good += T; if (tr && (tr.t += T) > 1.7) { this.trial = null; this.hold = Math.max(1.8, this.hold * 0.8); } K.pr = this.trial ? this.trial.from : this.pr; if (this.trial) return;
    if (this.good < this.hold) return; const room = this.chip > 0 && this.chip < want * 520;      // (the chip tells how long it works, and it is less than half the time there is)
    if (this.lean > 0 && this.good > 5 && this.pr >= Math.min(1.35, s.maxPR)) { this.good = 0; this.richen(); this._note('richer', share, avg); return; }
    const to = Math.min(s.maxPR, this.pr * (room ? 1.14 : 1.06), K.cap + (this.clock - (K.when || 0) > 25 ? 9 : 0)); if (to > this.pr * 1.01) { this.trial = { from: this.pr, t: 0 }; this.set(to); this.good = 0; K.when = this.clock; this._note('up', share, avg); }
  }

  // ---- is the chip behind? A flag is put behind every picture's work; how many pictures old the oldest one is that has not come back says how far it lags (1: it is at the last one, as it should be). -1: this browser does not tell
  behind() {
    const F = this.flags; if (!F || this.noFlags) return 0; const gl = this.gfx.renderer.getContext(); while (F.length && gl.getSyncParameter(F[0], gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(F.shift()); this.heard = true; }
    if (F.length > 12 && !this.heard) { this.noFlags = true; for (const f of F) gl.deleteSync(f); F.length = 0; } return F.length;
  }
  flag() { const gl = this.gfx.renderer.getContext(); if (this.noFlags || !gl.fenceSync) return; const F = this.flags || (this.flags = []); if (F.length < 14) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) F.push(f); } }

  // ---- how long the chip itself works on a picture, where the browser tells: every 24th one is timed, the answer comes some pictures later
  before() { const gl = this.gfx.renderer.getContext(); if (this.ext === undefined) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') || null; this.beatN = 0; } if (!this.ext || this.asked || ++this.beatN < 24) return; this.beatN = 0; this.q = this.q || gl.createQuery(); gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.q); this.asking = true; }
  after() {
    this.flag(); if (!this.ext) return; const gl = this.gfx.renderer.getContext(); if (this.asking) { gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.asking = false; this.asked = this.where || 'title'; return; }
    if (!this.asked || !gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) return; const ms = gl.getQueryParameter(this.q, gl.QUERY_RESULT) / 1e6, bad = gl.getParameter(this.ext.GPU_DISJOINT_EXT); if (!bad && ms > 0.05 && ms < 200) { this.chip = this.chip ? this.chip * 0.7 + ms * 0.3 : ms; const B = this.log.by[this.where]; if (B && this.asked === this.where) { B[7]++; B[8] += ms; } } this.asked = null;
  }

  /** What costs how much on this device: the scene as it stands with one thing after another left out, in milliseconds (ours, all of it). About a second; asked for once in a version's life (diary.js) */
  profile(app) {
    const g = this.gfx, gl = g.renderer.getContext(), px = new Uint8Array(4), out = {}, m = g.mirror, sc = app.scene, cam = app.camera, k0 = g.k, bloom = this.s.bloom, was = [];
    const once = () => { const t = performance.now(); g.render(sc, cam, 0); const j = performance.now() - t; gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [j, performance.now() - t]; }, r1 = (x) => +x.toFixed(1);
    const take = (name, on, off) => { on?.(); once(); const a = [once(), once(), once(), once()].sort((x, y) => x[1] - y[1]); off?.(); out[name] = [r1(a[1][0]), r1(a[1][1])]; };
    const hide = (list) => { for (const o of list) if (o.visible) { was.push(o); o.visible = false; } }, show = () => { for (const o of was) o.visible = true; was.length = 0; };
    const people = [], sets = [], rest = []; for (const o of sc.children) { if (o === cam) continue; let skin = false, lamp = false; o.traverse((x) => { if (x.isSkinnedMesh) skin = true; if (x.isLight) lamp = true; }); if (!lamp) (skin ? people : o === app.kitchen?.root ? sets : rest).push(o); }      // (never a light: the shaders are made for their number)
    try {
      const t0 = performance.now(); g.scale(1); while (performance.now() - t0 < 300) once();
      take('all'); take('x.6', () => g.scale(0.6)); take('x.75', () => g.scale(0.75)); take('noMirror', () => { m.on = false; }, () => { m.on = this.s.mirror > 0; }); take('noBloom', () => { g.cfg.bloom = false; }, () => { g.cfg.bloom = bloom; });
      take('noPeople', () => hide(people), show); take('noSet', () => hide(sets), show); take('noRest', () => hide(rest), show); take('empty', () => hide([...people, ...sets, ...rest]), show);
    } catch (e) { out.error = String(e.message || e).slice(0, 80); }
    show(); g.scale(k0); if (m) m.on = this.s.mirror > 0; g.cfg.bloom = bloom; this.prof = out; return out;
  }

  /** one line for the pause card: whoever says "it is slow" can send a picture of it */
  report() {
    const L = this.log, b = this.bench, bad = Object.entries(L.by).filter(([, v]) => v[0] > 60 && v[1] / v[0] > 0.1).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v[1] / v[0] * 100)}%`).join(' ');
    return [`${Math.round(this.fps)} fps`, `${this.gfx.rw}×${this.gfx.rh}`, `cpu ${this.cpu.toFixed(1)}`, this.chip ? `gpu ${this.chip.toFixed(1)}` : '', `late ${L.n ? Math.round(L.late / L.n * 100) : 0}%`, bad, L.long ? `stops ${L.long} (${L.worst} ${L.at})` : '', b ? `${b.a}/${b.b}` : '', this.lean ? 'L' + this.lean : '', this.gpu].filter(Boolean).join(' · ');
  }
}
