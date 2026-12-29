// HOW IT RAN ON THIS DEVICE. The game notes its own speed - pictures a second, how sharp the picture was, in which scene it stuck and for how long, how long the loading took, what
// went wrong - in one small document per visit in the page's own store. Nothing about the player: the page is private, and only its owner (and the Claude who works for them) reads it.
// Where the page has no store (a local build, a visitor who may not write) nothing at all happens.
export const VERSION = '30';
export class Diary {
  constructor(app) {
    this.app = app; this.marks = {}; this.bad = []; this.last = ''; this.next = 0; this.id = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-') + '-' + Math.floor(performance.now() * 997 % 1e4);
    addEventListener('error', (e) => this.oops(e.message + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', (e) => this.oops('promise: ' + (e.reason?.message || e.reason)));
    app.canvas.addEventListener('webglcontextlost', () => { this.lost = (this.lost || 0) + 1; this.write('lost'); });
    // the browser's own word on when the page could not answer (a tenth of a second and more at a stretch)
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 90) { const w = app.game?.clip?.name || 'load', s = this.stuck || (this.stuck = {}), r = s[w] || (s[w] = [0, 0]); r[0]++; r[1] = Math.max(r[1], Math.round(e.duration)); } }).observe({ type: 'longtask', buffered: true }); } catch { /* not every browser tells */ }
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.write('hidden'); });
    this.open();
  }
  async open(k = 0) {
    try { if (!window.claude?.use) { if (k < 20) setTimeout(() => this.open(k + 1), 1500); return; } this.db = await window.claude.use('db'); if (this.db) { this.doc = this.db.doc('speed/' + this.id); if (this.due) this.write(this.due); this.ask(); } } catch { this.db = null; }
  }
  /** has this version already been taken apart on this device (Quality.profile)? Once is enough */
  async ask() { try { const l = await this.db.collection('speed').limit(40).get(), docs = l?.docs || l || []; this.curious = ![...docs].some((d) => { const x = typeof d.data === 'function' ? d.data() : d.data || d; return x && x.version === VERSION && x.prof; }); } catch { this.curious = true; } }
  /** the run is over and another begins: its account is kept, the last three of them */
  run() { const t = this.tell('run'); this.runs = [...(this.runs || []), { line: t.line, scenes: t.scenes, stops: t.stops, lean: t.lean }].slice(-3); }
  oops(m) { if (this.bad.length < 6 && !this.bad.includes(m)) this.bad.push(String(m).slice(0, 200)); }
  /** a moment of the loading */
  mark(n) { this.marks[n] = Math.round(performance.now()); }
  /** what there is to tell, as plain numbers */
  tell(why) {
    const a = this.app, Q = a.quality, g = a.game, L = Q.log, by = {}, n = navigator; Q.report();
    for (const [k, v] of Object.entries(L.by)) if (v[0] > 20) by[k || 'title'] = { n: v[0], fps: +(v[0] / v[2]).toFixed(1), late: +(v[1] / v[0]).toFixed(3), worst: Math.round(v[4]), cpu: +(v[3] / v[0]).toFixed(1), h: Math.round(v[5] / v[0]), own: v[6], gpu: v[7] ? +(v[8] / v[7]).toFixed(1) : 0 };
    return { version: VERSION, at: new Date().toISOString(), why, line: Q.report(), scene: g?.clip?.name || '', state: g?.state || '', screen: `${innerWidth}x${innerHeight}@${(devicePixelRatio || 1).toFixed(2)}`, cores: n.hardwareConcurrency || 0, mem: n.deviceMemory || 0, touch: Q.touch, tier: Q.tier, gpu: Q.gpu || '', bench: Q.bench || null, prof: Q.prof || null, timer: Q.ext === undefined ? '' : !!Q.ext, first: +Q.first.toFixed(2), steps: JSON.stringify(Q.steps), lean: Q.lean, min: Q.s.minPR, samples: Q.s.samples, mirror: +(Q.s.mirror || 0).toFixed(2), want: Math.round(1 / Q.want), beat: Q.beat || 0, gaps: L.q ? L.q.gaps.join(' ') : '', lag: L.q ? [0, 1].map((i) => +(L.q.lag[i] / (L.q.n[i] || 1)).toFixed(2)) : [], js: L.q ? [0, 1].map((i) => +(L.q.js[i] / (L.q.n[i] || 1)).toFixed(1)) : [], scenes: by, stops: { n: L.long, worst: L.worst, at: L.at }, stuck: this.stuck || {}, load: { ...this.marks, ...(app.warmed ? { warm: app.warmed } : {}) }, before: this.runs || [], heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0, lost: this.lost || 0, errors: this.bad };
  }
  /** at most one at a time, and only what is new */
  async write(why) {
    if (!this.doc) { this.due = why; return; } if (this.busy) { this.due = why; return; } this.busy = true; this.due = null;
    try { await this.doc.set(this.tell(why)); this.fails = 0; } catch (e) { this.fails = (this.fails || 0) + 1; if (this.fails > 3 || /revoked|not_granted|disabled|removed|invalid/.test(e?.code || '')) this.doc = null; }
    this.busy = false; if (this.due && this.doc) setTimeout(() => this.due && this.write(this.due), 3000);
  }
  /** every picture: now and then a note, in case the game never comes to its end */
  tick(now) { if (!this.next) this.next = now + 12000; if (now > this.next) { this.next = now + 25000; this.write('play'); } }
}
