import '@fontsource/bangers/latin-400.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './style.css';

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
const labels = { up: 'למעלה', right: 'ימינה', left: 'שמאלה', down: 'למטה' };
export class Interface {
  constructor(g) {
    this.g = g;
    const root = (this.root = g.app.ui);
    root.innerHTML = `
    <div class="shade"></div>
    <nav><button data-ui id="sound" aria-label="צליל">${icon('sound')}</button><button data-ui id="pause" aria-label="השהיה">${icon('pause')}</button></nav>
    <header><div dir="ltr">TOPO!</div><span>שעת הצהריים</span></header>
    <footer><button data-ui id="go"></button>
    <p id="how"></p><button data-ui id="help"></button></footer>
    <div id="hint"></div>`;
    const $ = (s) => root.querySelector(s);
    this.go = $('#go');
    this.help = $('#help');
    this.hint = $('#hint');
    this.heading = $('header span');
    this.how = $('#how');
    this.assist = true;
    this.help.onclick = () => {
      this.assist = !this.assist;
      this.refresh();
    };
    this.go.onclick = () => (g.paused ? g.pause() : g.start());
    $('#pause').onclick = () => g.pause();
    $('#sound').onclick = (e) => {
      g.audio.unlock();
      e.currentTarget.innerHTML = icon(g.audio.toggleMute() ? 'mute' : 'sound');
    };
  }
  refresh() {
    this.help.textContent = this.assist ? 'להסתיר רמזים' : 'להציג רמזים';
  }
  screen(mode) {
    this.root.dataset.mode = mode;
    this.refresh();
    this.heading.textContent = mode === 'win' ? 'מעבר לדלתות' : mode === 'pause' ? 'הפסקה' : 'שעת הצהריים';
    this.go.innerHTML =
      (mode === 'win' ? 'פעם נוספת' : mode === 'pause' ? 'להמשיך' : 'להיכנס למטבח') +
      icon(mode === 'win' ? 'again' : 'start');
    this.how.textContent =
      mode === 'win'
        ? 'טופו נמלט עם הגבינה'
        : matchMedia('(pointer: coarse)').matches
          ? 'גרירה לצדדים · נגיעה לקפיצה · החלקה למטה'
          : 'חיצים לתנועה · רווח לקפיצה · חץ למטה להתכופף';
    this.hint.textContent = '';
    this.key = '';
  }
  update() {
    const { g } = this,
      e = g.next;
    if (!this.assist || g.state !== 'play') return;
    const key = e && e.s - g.s < g.speed * 1.15 && g.player.action !== e ? e.dir : '';
    if (key === this.key) return;
    this.key = key;
    this.hint.innerHTML = key ? icon(key) + '<span>' + labels[key] + '</span>' : '';
  }
}
