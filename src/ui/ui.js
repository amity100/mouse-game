// All 2D interface: HUD, speech bubbles, swipe hints, title and results screens. Plain DOM over the canvas.
import '@fontsource/bangers/latin-400.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './style.css';

const HE = (navigator.language || '').toLowerCase().startsWith('he');
const STR = {
  tap: HE ? 'געו כדי לשחק' : 'TAP TO PLAY',
  sub: HE ? 'הבריחה הגדולה מהמטבח' : 'THE GREAT KITCHEN ESCAPE',
  swipe: HE ? 'החליקו כדי להתחמק' : 'SWIPE TO DODGE',
  again: HE ? 'שוב!' : 'AGAIN!',
  share: HE ? 'שיתוף' : 'SHARE',
  cont: HE ? 'המשך יבוא…' : 'TO BE CONTINUED…',
  escaped: HE ? 'ברחת!' : 'ESCAPED!',
  cheese: HE ? 'גבינות' : 'CHEESE',
  squashed: HE ? 'נמעכת' : 'SPLATS',
  time: HE ? 'זמן' : 'TIME',
  caught: HE ? 'נתפסת' : 'CAUGHT',
  storyText: (t, f) => HE ? `גנבתי לשף את הגבינה ב-${t} שניות${f ? ` ונתפסתי ${f} פעמים` : ' בלי להיתפס אפילו פעם אחת'}. TOPO! 🐭🧀` : `I stole the chef's cheese in ${t}s${f ? ` and got caught ${f} times` : ' without being caught once'}. TOPO! 🐭🧀`,
  close: HE ? '!כמעט' : 'CLOSE!',
  perfect: HE ? '!מושלם' : 'PERFECT!',
  shareText: (c, f) => HE ? `ברחתי מהמטבח עם ${c} גבינות${f ? ` ונמעכתי רק ${f} פעמים` : ' בלי להימעך אפילו פעם אחת'}. נראה אותך 🐭🧀` : `I escaped the kitchen with ${c} cheese${f ? ` and got splatted only ${f} times` : ' without a single splat'}. Beat that 🐭🧀`,
  copied: HE ? 'הקישור הועתק' : 'Link copied',
  rotate: HE ? 'סובבו את הטלפון לאורך' : 'Rotate your phone upright',
  paused: HE ? 'עצירה' : 'PAUSED',
  resume: HE ? 'המשך' : 'RESUME',
  restart: HE ? 'מההתחלה' : 'RESTART',
  soundOn: HE ? 'צליל: פועל' : 'SOUND: ON',
  soundOff: HE ? 'צליל: כבוי' : 'SOUND: OFF',
};
export const T = STR;

// the tutorial's hand: index finger up, the others folded, the thumb along - white, outlined by its own shadow (style.css .finger)
const HAND = `<svg class="hand" viewBox="0 0 46 58" aria-hidden="true"><g fill="#fff"><rect x="9.5" y="0" width="9" height="30" rx="4.5"/><rect x="17" y="16" width="8.5" height="17" rx="4.2"/><rect x="24" y="19" width="8" height="15" rx="4"/><rect x="30.5" y="22.5" width="7.5" height="13" rx="3.7"/><path d="M9.5 24 C3 23 -0.5 29 3 34 L10 45 C12 52 17 56 24 56 L29 56 C35 56 38.5 51 38.5 45 L38.5 30 L9.5 30 Z"/></g><g fill="none" stroke="#9aa4b0" stroke-width="1" stroke-linecap="round"><path d="M18.5 22 L18.5 30"/><path d="M25.3 25 L25.3 32"/><path d="M31.8 27 L31.8 33"/></g></svg>`;
const HEART = `<svg viewBox="0 0 32 29" aria-hidden="true"><path class="full" d="M16 27.5C9 22 2 16.6 2 9.6 2 5.2 5.4 2 9.4 2c2.8 0 5 1.5 6.6 3.9C17.6 3.5 19.8 2 22.6 2 26.6 2 30 5.2 30 9.6c0 7-7 12.4-14 17.9z"/><path class="crack" d="M16 6l-2.4 5 3.6 2.6-2.8 5.4"/><ellipse class="shine" cx="9.6" cy="8.4" rx="3" ry="2.1" transform="rotate(-28 9.6 8.4)"/></svg>`;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

function action(box,label,fn) {
  const btn=el('button','choice');
  btn.setAttribute('data-ui',''); btn.textContent=label;
  btn.onclick=e=>{e.preventDefault();e.stopPropagation();fn();};
  box.append(btn);return btn;
}
export class UI {
  constructor(root) {
    this.root = root; root.dir = 'ltr';
    if (HE) root.classList.add('he');
    this.barT = el('div', 'bar top'); this.barB = el('div', 'bar bot');
    this.hud = el('div', 'hud', `<div class="hl"><div class="cheese"><i></i><b>0</b></div><div class="lives"></div></div><div class="close"><i></i><b>0</b></div>`);
    this.livesBox = this.hud.querySelector('.lives');
    this.cheeseNum = this.hud.querySelector('.cheese b'); this.cheeseBox = this.hud.querySelector('.cheese');
    this.closeBox = this.hud.querySelector('.close'); this.closeNum = this.closeBox.querySelector('b');
    this.bubbles = el('div', 'bubbles');
    this.hint = el('div', 'hint');
    this.toastEl = el('div', 'toast');
    this.title = el('div', 'title', `<div class="logo"><span>TOPO!</span><em>${STR.sub}</em></div><div class="tap">${STR.tap}</div>`);
    this.results = el('div', 'results');
    this.fade = el('div', 'fade');
    // pause: a button in the corner whenever he is out running (cut scenes too), and the card it opens
    this.pzBtn = el('button', 'pz', '<i></i><i></i>'); this.pzBtn.setAttribute('data-ui', ''); this.pzBtn.setAttribute('aria-label', 'pause');
    this.pauseEl = el('div', 'pause', `<div class="card"><h1>${STR.paused}</h1><div class="btns col"><button class="resume" data-ui>${STR.resume}</button><button class="restart" data-ui>${STR.restart}</button><button class="snd" data-ui>${STR.soundOn}</button></div></div>`);
    this.pauseEl.setAttribute('data-ui', '');
    root.append(this.barT, this.barB, this.hud, this.bubbles, this.hint, this.toastEl, this.title, this.results, this.pzBtn, this.pauseEl, this.fade);
    this.live = [];
    this.hintKey = null;
  }
  setCheese(n, pop = true) {
    this.cheeseNum.textContent = n;
    if (pop) { this.cheeseBox.classList.remove('pop'); void this.cheeseBox.offsetWidth; this.cheeseBox.classList.add('pop'); }
  }
  /** his lives: n of max hearts full; `lost`: the one just lost pops and empties. (One life only: no hearts.) */
  setLives(n, max, lost = false) {
    const box = this.livesBox, on = Number.isFinite(max) && max > 1; box.classList.toggle('on', on); if (!on) return;
    if (box.children.length !== max) box.innerHTML = Array.from({ length: max }, () => `<i>${HEART}</i>`).join('');
    [...box.children].forEach((h, i) => {
      h.classList.toggle('off', i >= n);
      if (lost && i === n) { h.classList.remove('lost'); void h.offsetWidth; h.classList.add('lost'); }
      else if (!lost && i < n && h.classList.contains('lost')) { h.classList.remove('lost'); h.classList.remove('back'); void h.offsetWidth; h.classList.add('back'); }
    });
  }
  /** close shaves this run: a tiny counter by the cheese (hidden until the first) */
  setClose(n) { this.closeNum.textContent = n; this.closeBox.classList.toggle('on', n > 0); }
  /** a threat just whooshed past him: the counter ticks (the flash at the screen's edge is drawn by the grade, gfx.js) */
  nearMiss(n, side = 0) {
    this.setClose(n); this.closeBox.classList.remove('pop'); void this.closeBox.offsetWidth; this.closeBox.classList.add('pop');
  }
  showHud(on) { this.hud.classList.toggle('on', on); }
  /** the lap: no hearts there (the chef on his tail is his life) */
  noLives(on) { this.hud.classList.toggle('nolives', !!on); }
  /** h: { toggle, resume, restart, mute } - mute() returns true when the sound is now off */
  bindPause(h) {
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    this.pzBtn.onclick = (e) => { stop(e); h.toggle(); };
    this.pauseEl.querySelector('.resume').onclick = (e) => { stop(e); h.resume(); };
    this.pauseEl.querySelector('.restart').onclick = (e) => { stop(e); h.restart(); };
    const snd = this.pauseEl.querySelector('.snd');
    if(h.quiet){snd.textContent=STR.soundOff;snd.classList.add('off');}
    const label=k=>HE?(k?'מצלמה רגועה':'מצלמה קולנועית'):(k?'Reduced motion':'Cinematic camera');
    const box=this.pauseEl.querySelector('.btns');
    const btn=action(box,label(h.calm),()=>{btn.textContent=label(h.motion());});
    action(box,HE?'למסך הפתיחה':'Main menu',h.title);
    snd.onclick = (e) => { stop(e); const off = h.mute(); snd.textContent = off ? STR.soundOff : STR.soundOn; snd.classList.toggle('off', !!off); };
  }
  get jumpCue(){ return HE?'קפצו בקצה הקרש!':'Jump at the edge!'; }
  warn(){ this.toast(HE?'זהירות, עוד מכה ותיתפסו!':'Careful! One more hit…'); }
  toastRestart(){ this.toast(HE?'ניסיון חדש':'New attempt'); }
  modes(book, play){
    this.title.querySelector('.extras')?.remove();
    if(!book||!(book.best||book.save))return;
    const box=el('div','extras');
    this.title.append(box);
    if(book.save) {
      const i=['kitchen','lap','storeroom','feet','climb'].indexOf(book.save.clip);
      const stage=(HE?['המטבח','המרדף','המחסן','האולם','הסמטה']:['Kitchen','Chase','Pantry','Dining hall','Alley'])[i];
      action(box,(HE?'המשך מ':'Continue · ')+stage,()=>play({resume:true}));
    }
    if(book.best)action(box,(HE?'ריצה נקייה':'Clean run')+(book.record?' · '+book.record.toFixed(1)+'s':''),()=>play({clean:true}));
  }
  prize(mask,pop=false,enabled=true,clean=this.clean){
    this.clean=clean;
    if(!this.special) {
      this.special=el('div','reserve','<i></i><i></i><i></i><b></b>');
      this.meter=el('div','rush','<i></i>');
      this.hud.querySelector('.hl').append(this.special,this.meter);
    }
    this.special.hidden=!enabled;
    for(let i=0;i<3;i++)this.special.children[i].classList.toggle('found',!!(mask&(1<<i)));
    if(pop){this.special.classList.remove('pop'); void this.special.offsetWidth; this.special.classList.add('pop');}
    this.special.lastChild.hidden=!clean;
  }
  pressure(frac,clean,time){
    if(!this.meter)return;
    if(clean && this._clock!==Math.floor(10*time)) {
      this._clock=Math.floor(10*time); this.special.lastChild.textContent=time.toFixed(1)+'s';
    }
    if(this._frac===frac)return;
    this._frac=frac; this.meter.hidden=frac<=0;
    this.meter.firstChild.style.transform='scaleX('+Math.min(1,frac)+')';
  }
  recap(d) {
    const a=d.summary;
    const card=this.results.querySelector('.card');
    card.classList.add('summary');
    const row=(s,v)=>card.querySelector('.rows').append(el('div','',`<span>${s}</span><b>${v}</b>`));
    row(HE?'פירורים':'Crumbs',d.cheese);
    row(HE?'גבינות מיוחדות':'Special cheese',a.count+' / 3');
    row(HE?'בריחות ברגע האחרון':'Close calls',a.close);
    if(a.timeBest&&!a.partial) row(a.best?(HE?'שיא חדש':'New best'):(HE?'שיא אישי':'Personal best'),a.timeBest.toFixed(1)+'s');
    const box=el('div','extras');
    card.querySelector('p').replaceWith(box);
    if(a.partial) {
      card.querySelector('h1').textContent=HE?'סיום הקטע':'Stage clear';
      action(box,HE?'לסיפור המלא':'Full story',a.main);
    }
    if(a.missing>=0) {
      const name=(HE?['מטבח','אולם','גגות']:['Kitchen','Hall','Roofs'])[a.missing];
      action(box,(HE?'לגבינה ב':'Find it · ')+name,a.practice);
    }
    if(a.tryClean && !a.clean && !a.partial) action(box,a.first?(HE?'נפתח · ריצה נקייה':'Unlocked · Clean run'):(HE?'ריצה נקייה':'Clean run'),a.tryClean);
    if(a.clean) action(box,HE?'לסיפור':'Story mode',a.main);
  }
  showPauseBtn(on) { if (this._pzOn !== on) { this._pzOn = on; this.pzBtn.classList.toggle('on', on); } }
  showPause(on) { this.pauseEl.classList.toggle('on', on); this.pzBtn.classList.toggle('is', on); }
  letterbox(on) { this.barT.classList.toggle('on', on); this.barB.classList.toggle('on', on); this.boxed = on; if (on && this.tenseK) { this.tenseK = 0; this.barT.style.transform = ''; this.barB.style.transform = ''; } }
  /** thin bars creep in while time is slowed (k 0..1); full letterbox always wins */
  tense(k) {
    if (this.boxed) return;
    k = Math.round(k * 40) / 40; if (k === (this.tenseK || 0)) return; this.tenseK = k;
    this.barT.style.transform = k ? `translateY(${-(101 - 46 * k)}%)` : ''; this.barB.style.transform = k ? `translateY(${101 - 46 * k}%)` : '';
  }
  showTitle(on) { this.title.classList.toggle('on', on); }
  setFade(a) { this.fade.style.opacity = a; }

  /** dirs: array of 'left' | 'right' | 'up' | 'down' */
  showHint(dirs) {
    const key = dirs.join();
    if (key === this.hintKey) return;
    this.hintKey = key;
    this.hint.innerHTML = dirs.map((d) => `<div class="arrow ${d}"><svg viewBox="0 0 100 100"><path d="M50 8 L88 52 H66 V92 H34 V52 H12 Z"/></svg></div>`).join('');
    this.hint.classList.add('on');
  }
  hideHint() { if (this.hintKey === null) return; this.hintKey = null; this.hint.classList.remove('on'); }
  /** the only instruction in the whole game, once: a quiet caption the first time the world slows down */
  tip() {
    if (!this.tipEl) { this.tipEl = el('div', 'tip', STR.swipe); this.root.append(this.tipEl); }
    this.tipEl.classList.remove('on'); void this.tipEl.offsetWidth; this.tipEl.classList.add('on');
  }

  /** the tutorial's hand (round 3): a small hand that performs the exact swipe ('left' | 'right' | 'up' | 'down') low in the
   *  middle of the screen, driven by the game's own clock (u, 0..1+): it comes down on the glass (u 0..0.42, a ring as it touches),
   *  draws the stroke along a gentle arc with a bright trail behind the fingertip (u 0.42..1: the stroke ends at u = 1, the moment
   *  to swipe), and stays lifted at the end while the trail fades. A faint arc shows the whole way from the first moment. No words;
   *  it never points at anything in the world. Call every frame while it shows; fingerOff() hides it. */
  finger(dir, u = 0, alpha = 1) {
    if (!this.fingerEl) {
      this.fingerEl = el('div', 'finger', `<svg class="fsvg" viewBox="-70 -70 140 140" aria-hidden="true"><path class="guide"/><path class="trail"/><circle class="ring" r="11"/></svg>${HAND}`);
      this.root.append(this.fingerEl); const q = (c) => this.fingerEl.querySelector(c);
      this.fg = { guide: q('.guide'), trail: q('.trail'), ring: q('.ring'), hand: q('.hand'), dir: null, len: 1 };
    }
    const F = this.fg, f = this.fingerEl;
    if (F.dir !== dir) {
      // the stroke: a gentle arc (a thumb's flick) from A to B through the control point C, in px from the hand's spot
      const P = { right: [-42, 6, 0, -10, 42, 6], left: [42, 6, 0, -10, -42, 6], up: [4, 42, -8, 0, 4, -42], down: [4, -42, -8, 0, 4, 42] }[dir];
      F.P = P; F.dir = dir; const d = `M ${P[0]} ${P[1]} Q ${P[2]} ${P[3]} ${P[4]} ${P[5]}`;
      F.guide.setAttribute('d', d); F.trail.setAttribute('d', d); F.len = F.trail.getTotalLength?.() || 90;
      F.trail.style.strokeDasharray = `0 ${F.len + 10}`; f.className = 'finger on ' + dir;
    }
    if (this.fingerDir !== dir) f.classList.add('on');
    this.fingerDir = dir; this.fingerU = u;
    const P = F.P, ease = (x) => x * x * (3 - 2 * x), down = ease(Math.min(1, u / 0.42)), k = ease(Math.max(0, Math.min(1, (u - 0.42) / 0.58))), lift = Math.max(0, Math.min(1, (u - 1) / 0.25));
    const bx = (1 - k) * (1 - k) * P[0] + 2 * (1 - k) * k * P[2] + k * k * P[4], by = (1 - k) * (1 - k) * P[1] + 2 * (1 - k) * k * P[3] + k * k * P[5];
    const press = 1.12 - 0.16 * down + 0.12 * lift;
    F.hand.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) scale(${press.toFixed(3)})`;
    F.hand.style.opacity = (Math.min(1, u / 0.12) * (1 - 0.55 * lift)).toFixed(3);
    F.ring.setAttribute('cx', P[0]); F.ring.setAttribute('cy', P[1]);
    const rk = Math.max(0, Math.min(1, (u - 0.3) / 0.25)); F.ring.style.opacity = (rk > 0 && rk < 1 ? Math.sin(Math.PI * rk) : 0).toFixed(3); F.ring.setAttribute('r', (6 + 10 * rk).toFixed(1));
    const tl = F.len * k; F.trail.style.strokeDasharray = `${tl.toFixed(1)} ${(F.len + 10).toFixed(1)}`; F.trail.style.opacity = (k > 0 ? 0.95 * (1 - 0.8 * lift) : 0).toFixed(3);
    F.guide.style.opacity = (0.28 * Math.min(1, u / 0.2) * (1 - lift)).toFixed(3);
    f.style.opacity = alpha.toFixed(3);
  }
  /** THE ARROW (the owner: "every time he has to go down or jump there has to be an arrow that makes it clear, like the big games
   *  in the world"): a big chunky double chevron in the middle of the screen, up or down, bouncing the way to swipe, its beat
   *  quickening as the moment comes (k 0..1: how close it is). Shown by the run while a jump or a slide is wanted and not yet made;
   *  call every frame while it shows, arrowOff() hides it. */
  arrow(dir, k = 0, alpha = 1) {
    if (!this.arrowEl) {
      const ch = (y) => `<path d="M -46 ${y + 22} L 0 ${y - 22} L 46 ${y + 22}"/>`;
      this.arrowEl = el('div', 'cue', `<svg viewBox="-70 -80 140 160" aria-hidden="true"><g class="ao">${ch(-24)}${ch(26)}</g><g class="ai">${ch(-24)}${ch(26)}</g></svg>`);
      this.root.append(this.arrowEl);
    }
    const a = this.arrowEl;
    if (this.arrowDir !== dir) { a.className = 'cue on ' + dir; this.arrowDir = dir; }
    a.style.opacity = alpha.toFixed(3); a.style.setProperty('--beat', (0.62 - 0.3 * Math.max(0, Math.min(1, k))).toFixed(3) + 's');
  }
  arrowOff() { if (this.arrowEl && this.arrowDir) { this.arrowEl.className = 'cue ' + this.arrowDir; this.arrowEl.style.opacity = ''; } this.arrowDir = null; }      // (it fades out still pointing its way: without its direction it would flash UP for a frame)
  fingerOff() { if (this.fingerEl) { this.fingerEl.classList.remove('on'); this.fingerEl.style.opacity = ''; } this.fingerDir = null; this.fingerU = 0; }

  /** comic speech bubble at a screen position (0..1). Returns the element. */
  bubble(text, x, y, { life = 1.3, size = 1, kind = 'shout', tilt = null } = {}) {
    const b = el('div', `bubble ${kind}`, `<span>${text}</span>`);
    b.style.setProperty('--s', size); b.style.setProperty('--r', (tilt ?? (Math.random() * 14 - 7)) + 'deg');
    this.bubbles.append(b);
    // keep it whole on the screen, clear of the HUD, and never on top of a line that is still up (it stacks under it)
    const P = b.offsetParent || document.body, W = P.clientWidth || innerWidth, H = P.clientHeight || innerHeight, sp = b.firstChild;
    const bw = sp.offsetWidth * size * 1.06 + 8, bh = sp.offsetHeight * size * 1.1 + 6, m = 12, top = 0.12 * H;
    const cl = (v, a, z) => (a > z ? (a + z) / 2 : Math.min(z, Math.max(a, v)));
    let px = cl(x * W, bw / 2 + m, W - bw / 2 - m), py = cl(y * H, top + bh / 2, H - bh / 2 - m);
    for (let k = 0; k < 4; k++) {
      const o = this.live.find((r) => !r.out && r.box && Math.abs(r.box.x - px) < (r.box.w + bw) / 2 && Math.abs(r.box.y - py) < (r.box.h + bh) / 2);
      if (!o) break;
      py = o.box.y + (o.box.h + bh) / 2 + 4; if (py > H - bh / 2 - m) { py = cl(o.box.y - (o.box.h + bh) / 2 - 4, top + bh / 2, H - bh / 2 - m); break; }
    }
    b.style.left = px + 'px'; b.style.top = py + 'px';
    const rec = { el: b, life, t: 0, box: { x: px, y: py, w: bw, h: bh } };
    this.live.push(rec);
    return rec;
  }
  toast(text, cls = '') {
    this.toastEl.className = 'toast ' + cls; this.toastEl.textContent = text;
    void this.toastEl.offsetWidth; this.toastEl.classList.add('on');
  }
  clearBubbles() { for (const r of this.live) r.el.remove(); this.live = []; }
  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const r = this.live[i]; r.t += dt;
      if (r.t > r.life && !r.out) { r.out = true; r.el.classList.add('out'); }
      if (r.t > r.life + 0.25) { r.el.remove(); this.live.splice(i, 1); }
    }
  }
  showResults(d, onAgain) {
    const stars = [0, 1, 2].map((i) => `<i class="${i < d.stars ? 'on' : ''}" style="--d:${0.35 + i * 0.22}s">★</i>`).join('');
    this.results.innerHTML = `
      <div class="card">
        <h1>${d.title ?? STR.escaped}</h1>
        ${d.story && !d.summary ? '' : `<div class="stars">${stars}</div>`}
        <div class="rows">
          ${d.story ? '' : `<div><span>${STR.cheese}</span><b>${d.cheese}<small>/${d.total}</small></b></div>`}
          <div><span>${STR.time}</span><b>${d.time.toFixed(1)}<small>s</small></b></div>
          <div><span>${d.story ? STR.caught : STR.squashed}</span><b>${d.fails}</b></div>
        </div>
        <div class="btns"><button class="again" data-ui>${STR.again}</button><button class="share" data-ui>${STR.share}</button></div>
        <p>${d.cont ?? STR.cont}</p>
      </div>`;
    if(d.summary)this.recap(d);
    this.results.classList.add('on');
    this.results.querySelector('.again').onclick = () => { this.results.classList.remove('on'); onAgain(); };
    this.results.querySelector('.share').onclick = async () => {
      const recap=d.summary;
      const score=recap?(HE?'אספתי '+recap.count+' מתוך 3 גבינות מיוחדות':'Found '+recap.count+'/3 special cheeses'):'';
      const text = recap ? (recap.partial?'TOPO!':STR.storyText(d.time.toFixed(1),d.fails))+' '+score : d.story ? STR.storyText(d.time.toFixed(1), d.fails) : STR.shareText(d.cheese, d.fails), url = location.href.split('?')[0];
      try { if (navigator.share) await navigator.share({ title: 'TOPO!', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); this.toast(STR.copied); } } catch {}
    };
  }
  hideResults() { this.results.classList.remove('on'); }
}
