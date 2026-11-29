// Swipes (fire the moment the finger has travelled far enough - not on release), taps and keyboard.
export class Input {
  constructor(el) {
    this.el = el;
    this.handlers = new Set();
    this.active = new Map();
    this.threshold = 22;       // css px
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
      const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', ' ': 'up', Enter: 'tap' }[e.key];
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
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    // one swipe = one move, however long the finger travels. A clear change of direction in the same
    // drag (e.g. sideways and then down) counts as a second swipe.
    if (Math.max(ax, ay) < (p.fired ? this.threshold * 2.2 : this.threshold)) return;
    const dir = ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.x = e.clientX; p.y = e.clientY;
    if (p.fired && dir === p.last) return;
    p.fired = true; p.last = dir;
    this._emit(dir, e);
  }
  _up(e) {
    const p = this.active.get(e.pointerId); if (!p) return;
    this.active.delete(e.pointerId);
    if (!p.fired && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) this._emit('tap', e);
  }
}
