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
  _emit(type, e) { if (this.enabled) for (const h of this.handlers) h(type, e); }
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
    // one swipe = one move, however long the finger travels. A clear change of direction in the same
    // drag (e.g. sideways and then down) counts as a second swipe.
    const need = p.fired ? this.threshold * 2.2 : (performance.now() - p.t < QUICK_MS || lift) ? this.quick : this.threshold;
    if (d < need) return false;
    const dir = ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.x = x; p.y = y;
    if (p.fired && dir === p.last) return false;
    p.fired = true; p.last = dir;
    this._emit(dir, e);
    return true;
  }
  _up(e) {
    const p = this.active.get(e.pointerId); if (!p) return;
    this.active.delete(e.pointerId);
    // a flick so quick that no move event crossed the threshold before the finger lifted still counts (the browser may send
    // the whole stroke as just a down and an up)
    if (!p.fired && this._swipe(p, e.clientX, e.clientY, e, true)) return;
    if (!p.fired && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) this._emit('tap', e);
  }
}
