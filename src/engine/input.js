// The finger. Gestures only, and nothing waits for the finger to leave the glass:
//   'steer' (u, fresh): sideways, as it happens - u in lanes from where the finger took hold. The first moments of a sideways move are read as a
//       flick: a quick one is a whole step at once, however long or short the stroke; keep pulling and he goes on under the finger.
//   'release' (v): the sideways hold is over (v: lanes/s at that moment)
//   'up' | 'down': the moment the stroke is clear (also in the middle of a sideways pull, and on a slant: then he does both)
//   'upEnd' | 'downEnd': the finger that swiped up / down has left the glass
//   'tap', and from the keyboard 'left' | 'right' | 'up' | 'down' | 'pause'
const LANE_PX = 52;          // css px of finger for one line across
const FLICK_MS = 170;        // how long the start of a sideways move counts as a flick (never more than one step)
const FAST = 0.3;            // px/ms: quicker than this at the start = a flick, a whole step at once
const UP = 20, UP_QUICK = 12, QUICK_MS = 110;      // how far a stroke up / down must go (less if it is quick)
export class Input {
  constructor(el) {
    this.el = el;
    this.handlers = new Set();
    this.active = new Map();
    this.enabled = true;
    const opts = { passive: false };
    el.addEventListener('pointerdown', (e) => this._down(e), opts);
    el.addEventListener('pointermove', (e) => this._move(e), opts);
    el.addEventListener('pointerup', (e) => this._up(e), opts);
    el.addEventListener('pointercancel', (e) => this._up(e, true), opts);
    // stop the page from scrolling / zooming / pull-to-refresh while playing
    for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'dblclick'])
      el.addEventListener(t, (e) => { if (!e.target.closest?.('[data-ui]')) e.preventDefault(); }, opts);
    const KEY = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', ' ': 'up', Enter: 'tap', Escape: 'pause', p: 'pause', P: 'pause' };
    window.addEventListener('keydown', (e) => { const k = KEY[e.key]; if (k) { if (!e.repeat) this._emit(k); e.preventDefault(); } });
    window.addEventListener('keyup', (e) => { const k = KEY[e.key]; if (k === 'up') this._emit('upEnd'); else if (k === 'down') this._emit('downEnd'); });
  }
  on(fn) { this.handlers.add(fn); return () => this.handlers.delete(fn); }
  _emit(type, a, b) { if (this.enabled) for (const h of this.handlers) h(type, a, b); }
  _down(e) {
    if (e.target.closest?.('[data-ui]')) return;
    const t = e.timeStamp || performance.now();
    this.active.set(e.pointerId, { x0: e.clientX, y0: e.clientY, t0: t, x: e.clientX, y: e.clientY, t, ax: e.clientX, ay: e.clientY, at: t, vx: 0, steer: false, open: false, full: 0, sx: 0, st: 0, vert: null, armed: false, vy: 0, ly: e.clientY, hist: [t, e.clientX, e.clientY], did: false });
    try { this.el.setPointerCapture(e.pointerId); } catch {}
  }
  _move(e) {
    const p = this.active.get(e.pointerId); if (!p) return;
    // (every sample the screen took since the last frame: a very quick flick is not lost between two of them)
    const all = e.getCoalescedEvents?.(); if (all && all.length > 1) for (const c of all) this._stroke(p, c.clientX, c.clientY, c.timeStamp || e.timeStamp || performance.now(), false); else this._stroke(p, e.clientX, e.clientY, e.timeStamp || performance.now(), false);
  }
  _stroke(p, x, y, t, lift) {
    const dt = Math.max(1, t - p.t); p.vx += ((x - p.x) / dt - p.vx) * Math.min(1, dt / 28); p.x = x; p.y = y; p.t = t;
    // --- up / down: what the finger did in the last moments (so it works in the middle of a sideways pull too)
    { const h = p.hist; h.push(t, x, y); while (h.length > 6 && t - h[0] > 220) h.splice(0, 3);
      p.vy += (((y - p.ly) / dt) - p.vy) * Math.min(1, dt / 24); p.ly = y;
      if (p.vert && !p.armed && (Math.abs(p.vy) < 0.06 || Math.sign(p.vy) !== (p.vert === 'up' ? -1 : 1))) { p.armed = true; h.length = 0; h.push(t, x, y); }      // (one stroke = one leap, however long: the next needs the finger to have stopped or turned)
      if (!p.vert || p.armed) for (let i = 0; i < h.length; i += 3) {
        const dy = y - h[i + 2], dx = x - h[i + 1], quick = t - h[i] < QUICK_MS || lift;
        if (Math.abs(dy) < (quick ? UP_QUICK : UP) || Math.abs(dy) < Math.abs(dx) * 0.75) continue;
        if (p.vert) this._emit(p.vert + 'End');
        p.vert = dy < 0 ? 'up' : 'down'; p.armed = false; p.did = true; h.length = 0; h.push(t, x, y); if (!p.steer) { p.ax = x; p.ay = y; }
        this._emit(p.vert); break;
      }
    }
    // --- sideways
    if (!p.steer) {
      if (t - p.at > 160) { p.ax += (x - p.ax) * 0.3; p.ay += (y - p.ay) * 0.3; p.at = t - 100; }      // (a resting finger's slow drift is never a move)
      const dx = x - p.ax, dy = y - p.ay, need = t - p.t0 < QUICK_MS || lift ? 9 : 13;
      if (Math.abs(dx) >= need && Math.abs(dx) > Math.abs(dy) * 0.6) { p.steer = true; p.did = true; p.sx = p.ax; p.st = t; p.open = false; p.full = 0; p.fresh = true; }
    }
    if (p.steer) {
      let u = (x - p.sx) / LANE_PX;
      if (!p.open) {
        const s = Math.sign(u);
        if (!p.full && (Math.abs(p.vx) > FAST || lift) && Math.sign(p.vx) === s) p.full = s;      // a flick: the whole step now
        if (p.full && s === -p.full && Math.abs(u) > 0.25) p.full = 0;
        if (t - p.st < FLICK_MS) u = p.full ? p.full : Math.max(-1, Math.min(1, u));
        else { u = p.full ? p.full : Math.max(-1, Math.min(1, u)); p.sx = x - u * LANE_PX; p.open = true; }      // from here on he is under the finger
      }
      this._emit('steer', u, p.fresh); p.fresh = false;
    }
  }
  _up(e, cancelled = false) {
    const p = this.active.get(e.pointerId); if (!p) return;
    this.active.delete(e.pointerId);
    // a flick so quick that the browser sends it as just a down and an up still counts
    if (!cancelled) this._stroke(p, e.clientX, e.clientY, e.timeStamp || performance.now(), true);
    if (p.steer) this._emit('release', p.open ? p.vx * 1000 / LANE_PX : 0);
    if (p.vert) this._emit(p.vert + 'End');
    if (!cancelled && !p.did && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) this._emit('tap', e);
  }
}
