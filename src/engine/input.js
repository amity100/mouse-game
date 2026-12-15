// Swipes (fire the moment the finger has travelled far enough - not on release), taps and keyboard.
const QUICK_MS = 110;
export class Input {
  constructor(el) {
    this.el = el;
    this.handlers = new Set();
    this.active = new Map();
    this.threshold = 22;       // css px
    this.quick = 13;           // css px: a flick this far within QUICK_MS already counts (a short, fast phone flick)
    this.enabled = true;
    const opts = { passive: false };
    el.addEventListener('pointerdown', (e) => this._down(e), opts);
    el.addEventListener('pointermove', (e) => this._move(e), opts);
    el.addEventListener('pointerup', (e) => this._up(e), opts);
    el.addEventListener('pointercancel', (e) => this.active.delete(e.pointerId), opts);
    // stop the page from scrolling / zooming / pull-to-refresh while playing
    for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'contextmenu', 'dblclick'])
      el.addEventListener(t, (e) => { if (!e.target.closest?.('[data-ui]')) e.preventDefault(); }, opts);
    window.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', ' ': 'up', Enter: 'tap', Escape: 'pause', p: 'pause', P: 'pause' }[e.key];
      if (k) { if (!e.repeat) this._emit(k); e.preventDefault(); }
    });
  }
  on(fn) { this.handlers.add(fn); return () => this.handlers.delete(fn); }
  _emit(type, e, stroke) { if (this.enabled) for (const h of this.handlers) h(type, e, stroke); }
  _down(e) {
    if (e.target.closest?.('[data-ui]')) return;
    this.active.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), fired: false });
    try { this.el.setPointerCapture(e.pointerId); } catch {}
  }
  _move(e) {
    const p = this.active.get(e.pointerId); if (!p) return;
    this._swipe(p, e.clientX, e.clientY, e, false);
  }
  /** fires the moment the finger has gone far enough (or a short way fast), on the move - not on release */
  _swipe(p, x, y, e, lift) {
    const dx = x - p.x, dy = y - p.y;
    const ax = Math.abs(dx), ay = Math.abs(dy), d = Math.max(ax, ay);
    // A new direction is still a separate move. Report sustained horizontal
    // travel once, even on devices that only deliver down and up events.
    const need = p.fired ? this.threshold * 2.2 : (performance.now() - p.t < QUICK_MS || lift) ? this.quick : this.threshold;
    const extend = () => {
      if (p.extended || !p.fired || performance.now() - p.t > 320) return;
      const travel = (x - p.x0) * (p.last === 'left' ? -1 : 1);
      if ((p.last === 'left' || p.last === 'right') &&
          travel >= Math.max(76, Math.min(118, this.el.clientWidth * 0.24)) &&
          travel > Math.abs(y - p.y0) * 1.6) {
        p.extended = true;
        this._emit('extend', e, p);
      }
    };
    if (d < need) { extend(); return false; }
    const dir = ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.x = x; p.y = y;
    if (p.fired && dir === p.last) { extend(); return false; }
    if (p.fired) p.extended = true;
    p.fired = true; p.last = dir;
    this._emit(dir, e, p);
    extend();
    return true;
  }
  _up(e) {
    const p = this.active.get(e.pointerId); if (!p) return;
    this.active.delete(e.pointerId);
    // a flick so quick that no move event crossed the threshold before the finger lifted still counts (the browser may send
    // the whole stroke as just a down and an up)
    if (this._swipe(p, e.clientX, e.clientY, e, true)) return;
    if (!p.fired && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) this._emit('tap', e);
  }
}
