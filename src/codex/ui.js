import '@fontsource/bangers/latin-400.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './style.css';
import { gates, S } from './route.js';

const icons = {
  up: 'M12 20V4M4 12l8-8 8 8',
  down: 'M12 4v16M4 12l8 8 8-8',
  right: 'M4 12h16M12 4l8 8-8 8',
  left: 'M20 12H4M12 4l-8 8 8 8',
  pause: 'M8 5v14M16 5v14',
  sound: 'M3 10h4l5-5v14l-5-5H3zM16 9q3 3 0 6M19 5q6 7 0 14',
  mute: 'M3 10h4l5-5v14l-5-5H3zM16 10l5 5M16 15l5-5',
  start: 'M20 12H4M12 4l-8 8 8 8',
  again: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
};
const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>';
const cheese =
  '<svg viewBox="0 0 40 32"><path fill="#ffcd3c" d="M2 20L28 3Q35 4 38 13V28L2 30Z"/><path fill="#fff19d" d="M2 20L28 3Q35 4 38 13Z"/><path fill="#b95c17" d="M28 20a3 3 0 1 0 .1 0M15 23a2 2 0 1 0 .1 0M24 10a2 1.4 0 1 0 .1 0"/></svg>';
const labels = { up: 'קפיצה', down: 'החלקה', left: 'שמאלה', right: 'ימינה' };
const scoreKey = 'topo.codex.kitchen.best.1';
export class Interface {
  constructor(g) {
    this.g = g;
    this.root = g.app.ui;
    this.root.innerHTML = `
      <div class="shade"></div>
      <div id="controls"><button data-ui id="sound" aria-label="צליל">${icon('sound')}</button><button data-ui id="pause" aria-label="השהיה">${icon('pause')}</button></div>
      <div id="hud"><div class="counter">${cheese}<span id="count">0</span></div>
      <div class="progress"><i></i></div><div id="medals">${cheese.repeat(3)}</div></div>
      <div id="title"><div class="brand" dir="ltr">TOPO<span>!</span></div>
      <div class="ribbon">הבריחה מהמטבח</div></div>
      <div id="score"></div>
      <div class="bottom"><button data-ui id="go"></button><div id="how"></div></div>
      <div id="hint"></div><div id="toast"></div>
      <div class="sig" dir="ltr">CODEX &nbsp;✦&nbsp; 01</div>`;
    this.$ = (s) => this.root.querySelector(s);
    this.$('#sound').onclick = (e) => {
      g.audio.unlock();
      e.currentTarget.innerHTML = icon(g.audio.toggleMute() ? 'mute' : 'sound');
    };
    this.$('#pause').onclick = () => g.pause();
    this.$('#go').onclick = () => (g.paused ? g.pause() : g.start());
    this.count = this.$('#count');
    this.progress = this.$('.progress i');
    this.medals = [...this.root.querySelectorAll('#medals svg')];
    this.hint = this.$('#hint');
    this.toast = this.$('#toast');
    this.score = this.$('#score');
  }
  screen(state) {
    this.root.dataset.mode = state;
    this.root.classList.remove('danger');
    this.prev = '';
    this.hint.innerHTML = '';
    this.toast.className = '';
    this.score.innerHTML = '';
    const win = state === 'win',
      pause = state === 'pause';
    this.$('#go').innerHTML =
      (pause ? 'להמשיך' : win ? 'עוד סיבוב' : 'לגנוב את הגבינה') + icon(win ? 'again' : 'start');
    const touch = matchMedia('(pointer: coarse)').matches;
    this.$('#how').textContent = pause
      ? 'המשחק מושהה'
      : touch
        ? 'מחליקים לצדדים, למעלה ולמטה'
        : 'חיצי המקלדת או החלקה על המסך';
    if (state === 'caught') this.score.innerHTML = '<h1>נתפסת!</h1><small>חוזרים למרדף</small>';
    if (pause) this.score.innerHTML = '<h1>הפסקה קטנה</h1>';
    if (win) {
      const { cheese: c, medals, elapsed, fails } = this.g;
      let best = 0;
      try {
        best = +localStorage.getItem(scoreKey) || 0;
        localStorage.setItem(scoreKey, Math.max(best, c));
      } catch {}
      this.score.innerHTML = `<small>המטבח מאחורינו</small><h1>הצלחנו לברוח!</h1>
       <div class="stats"><b>${c} ${cheese}</b><b>זהב <bdi dir="ltr">${medals}/3</bdi></b><b>${elapsed.toFixed(1)} שנ׳</b></div>`;
      this.$('#how').textContent =
        (c > best ? 'שיא חדש!' : 'שיא אישי ' + best) + '  ·  ' + (fails ? fails + ' תפיסות' : 'בריחה נקייה');
    }
  }
  message(str, warn = false) {
    this.toast.textContent = str;
    this.toast.className = '';
    void this.toast.offsetWidth;
    this.toast.className = warn ? 'pop warn' : 'pop';
  }
  update() {
    const g = this.g;
    if (g.state !== 'play' || g.paused) return;
    this.root.classList.toggle('danger', g.danger > 0);
    if (g.cheese !== this.last) {
      this.last = g.cheese;
      this.count.textContent = g.cheese;
      this.medals.forEach((el, i) => el.classList.toggle('lit', i < g.medals));
    }
    this.progress.style.transform = 'scaleX(' + g.s / S.end + ')';
    const gate = gates[g.gate],
      p = g.player;
    const need =
      gate &&
      gate.s - g.s < g.speed * 1.22 &&
      (gate.lane ? p.lane !== gate.lane : gate.dir === 'up' ? !p.coil && !p.air : !p.sliding);
    const bonus = !need && !p.coil && !p.air && g.golds.some((at) => at - g.s < 13.8 && at - g.s > 1.1);
    const key = need ? gate.dir : bonus ? 'gold' : '';

    if (this.prev === key) return;
    this.prev = key;
    this.hint.innerHTML = bonus
      ? `<div class="cue bonus">${icon('up')}בונוס זהב</div>`
      : key
        ? `<div class="cue">${icon(key)}${labels[key]}</div>`
        : '';
  }
}
