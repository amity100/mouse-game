import { Mouse } from '../world/mouse.js';
import { Fx } from '../game/fx.js';
import { damp, clamp, smooth } from '../engine/util.js';
import { Player } from './player.js';
import { S, road, gates, checkpoints, point, flight, guide } from './route.js';
import { Pickups } from './pickups.js';
import { SetPieces, shadow } from './set.js';
import { Lens } from './lens.js';
import { Company } from './cast.js';
import { Interface } from './ui.js';

export class KitchenRun {
  constructor(app) {
    this.app = app;
    this.audio = app.audio;
    this.scene = app.scene;
    this.fx = new Fx(app.particles);
    this.player = new Player();
    this.mouse = new Mouse(app.models, { tier: app.quality.tier });
    this.mouse.override = (pose) => {
      const k = this.player.coil ? smooth(this.player.coilT * 10) : 0;
      pose.hipY -= 0.105 * k;
      pose.squash -= 0.15 * k;
      pose.earB += 0.4 * k;
    };
    this.mouse.addTo(this.scene);
    this.ground = shadow(this.scene);
    this.fx.cheeseGeo = this.mouse.cheeseGeo;
    this.golds = [S.table - 6, S.bowl - 3, S.door + 1];
    this.lens = new Lens(this);
    this.set = new SetPieces(this);
    this.cast = new Company(this);
    this.clip = { path: road };
    this.pickups = new Pickups(this.scene, this.fx);
    this.pickups.camera = app.camera;
    for (let d = 7; d < S.end - 3; d += 2.36) {
      if (d > S.bowl - 3 && d < S.landing + 3) continue;
      const { lane, height } = guide(d);
      this.pickups.add(this.clip, d, lane, 0.78 + height);
    }
    for (const s of this.golds) this.pickups.add(this.clip, s, 0, 3.35, true);
    this.ui = new Interface(this);
    this.t = 0;
    this.reset();
    this.state = 'title';
    this.ui.screen('title');
    app.input.on((input) => this.input(input));
    this.player.on((type, a) => this.effect(type, a));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play') this.pause();
      this.audio.setPaused(this.paused || document.hidden);
    });
  }
  reset(s = 0) {
    this.s = s;
    this.act = 0;
    this.danger = 0;
    this.boost = 0;
    this.stun = 0;
    this.slideHold = 0;
    this.gate = gates.findIndex((g) => g.s > s);
    if (this.gate < 0) this.gate = gates.length;
    this.speed = 14;
    this.lean = 0;
    this.flash = 0;
    this.state = 'play';
    this.paused = false;
    this.lastMove = -100;
    this.nextDust = 0;
    this.actionS = -100;
    this.inFlight = false;
    this.perfect = 0;
    this.player.reset();
    this.lens.ready = false;
    this.lens.kick = 0;
    this.mouse.resetTail();
    if (!s) {
      this.elapsed = 0;
      this.cheese = 0;
      this.fails = 0;
      this.bestChain = 0;
      this.medals = 0;
      this.pickups.restoreAll();
    }
    this.ui.screen('play');
  }
  start() {
    this.audio.unlock();
    this.audio.setPaused(false);
    this.audio.scene('intro');
    this.audio.startMusic();
    this.reset();
    this.state = 'bite';
    this.ui.screen('bite');
    this.audio.sfx('cheese', 1);
    this.mouse.bump(0.65);
  }
  pause() {
    if (this.state !== 'play') return;
    this.paused = !this.paused;
    this.ui.screen(this.paused ? 'pause' : 'play');
    this.audio.setPaused(this.paused);
  }
  input(type) {
    if (type === 'pause') return this.pause();
    if (this.paused) {
      if (type === 'tap') this.pause();
      return;
    }
    if (this.state === 'title' || (this.state === 'win' && this.act > 0.55)) {
      if (type === 'tap' || type === 'up') this.start();
      return;
    }
    if (this.state !== 'play') return;
    if (this.inFlight) return;
    if (type === 'tap') type = 'up';
    if (type === 'right' || type === 'left') this.lastMove = this.s;
    const g = gates[this.gate],
      p = this.player;
    const d = (g?.s ?? Infinity) - this.s;
    const tti = d / this.speed;
    if (g && g.dir === type && tti < 1.3) {
      this.actionS = this.s;
      if (type === 'up') {
        p.coilOk = true;
        p.coilTti = tti;
      }
      if (type === 'down') this.slideHold = g.s + 3;
    }
    if (type === 'up' && !p.air) {
      const gold = this.golds.find((v) => v >= this.s && v - this.s < 14);
      if (gold) {
        p.coilOk = true;
        p.coilTti = (gold - this.s) / this.speed;
      }
    }
    // A single directional swipe selects the open side when an obstacle is approaching.
    if (g?.lane && g.dir === type && tti < 1.4 && p.lane === -g.lane) p.lane = 0;
    p.input(type);
  }
  effect(type, strength) {
    const { x, y, z } = this.mouse.root.position;
    if (type === 'jump' || type === 'slide' || type === 'lane') {
      this.audio.sfx(type === 'lane' ? 'swish' : type);
      this.fx.dust(x, y, z, 4, 2);
      this.lens.kick = 0.28;
    }
    if (type === 'land') {
      this.mouse.land(strength);
      this.audio.sfx('land', strength);
      this.fx.ring(x, y, z, 2.8);
      this.fx.dust(x, y, z, 5, 3);
      this.lens.kick = 0.55;
    }
    if (type === 'bump') this.mouse.bump(0.5);
  }
  check(g) {
    const p = this.player;
    const pass = g.lane ? p.lane === g.lane : g.dir === 'up' ? p.y > 0.47 || (p.air && p.vy > 0) : p.sliding;
    const { x, y, z } = this.mouse.root.position;
    if (!pass) {
      this.perfect = 0;
      if (this.danger > 0) {
        this.fails++;
        this.state = 'caught';
        this.act = 0;
        this.lens.ready = false;
        this.audio.sfx('hit', 'trip');
        this.audio.voice('chef', 'PRESO!');
        this.ui.screen('caught');
      } else {
        this.danger = this.s > S.chef ? 73 : 0;
        this.stun = 0.63;
        this.boost = 0;
        this.mouse.flinch(1, g.lane);
        this.fx.stars(x, y + 1.6, z);
        this.audio.sfx('bump', 1.25);
        this.lens.kick = 1.5;
        this.ui.message(this.danger ? 'השף מתקרב!' : 'אופס!', true);
        if (g.lane) {
          if (p.lane === -g.lane) p.lane = 0;
          p.input(g.dir);
        } else if (g.dir === 'down') {
          p._slide();
          this.slideHold = this.s + 3;
        } else if (!p.air) p._jump(0.4);
      }
      return;
    }
    const perfect = g.s - this.actionS < this.speed * 0.34;
    this.danger = Math.max(0, this.danger - (perfect ? 73 : 13));
    if (g.key === 'beam' || perfect) {
      this.danger = 0;
      this.boost = 1.2;
      this.lens.kick = 0.8;
      this.fx.sparkle(x, y + 1, z, 10);
      this.audio.sfx('whoosh', 0.96);
      if (perfect) {
        this.perfect++;
        this.bestChain = Math.max(this.perfect, this.bestChain);
      }
      this.ui.message(g.key === 'beam' ? 'קיצור דרך!' : this.perfect > 1 ? 'מושלם ×' + this.perfect : 'מושלם!');
      navigator.vibrate?.(12);
    } else this.perfect = 0;
  }
  tick(dt) {
    const p = this.player;
    this.act += dt;
    if (this.state === 'caught' && this.act > 1.12) {
      const cp = checkpoints.filter((x) => x < this.s - 12).at(-1) ?? 0;
      this.reset(cp);
      this.flash = 0.8;
      return;
    }
    if (this.state === 'bite') {
      if (this.act < 0.98) return;
      this.state = 'play';
      this.ui.screen('play');
      this.act = 0;
      this.fx.sparkle(-28, 1.5, 5.5, 10);
    }
    if (this.state !== 'play') return;
    this.elapsed += dt;
    const old = this.s;
    const g = gates[this.gate];
    this.stun = Math.max(0, this.stun - dt);
    this.boost = Math.max(0, this.boost - dt);
    const runSpeed = 14.1 + 1.5 * smooth((old - 110) / 85) + 1.5 * smooth((old - S.door) / 45);
    const pace = runSpeed * (1 + 0.21 * clamp(this.boost * 2) - 0.59 * smooth(this.stun / 0.4));
    this.speed = old > S.bowl && old < S.landing ? 32.6 : pace;
    this.danger = Math.max(0, this.danger - this.speed * dt);
    this.s = Math.min(S.end, old + dt * this.speed);
    const crossed = (v) => old < v && v <= this.s;
    const d = g ? g.s - this.s : Infinity;
    // Crumbs guide the runner back from each detour. A fresh swipe overrides the curve.
    const previous = gates[this.gate - 1];
    if (previous?.lane && crossed(previous.s + 4.2) && this.lastMove < previous.s + 0.1) p.followBend(this.speed);
    if (p.coil) {
      const target = this.golds.find((x) => x >= old && x - old < 16);
      const tt = Math.min(d, (target ?? Infinity) - this.s) / this.speed;
      if (tt <= 0.68) p.release(tt);
    }
    p.hold = this.slideHold > this.s;
    p.overLow = !!g && g.dir === 'up' && d >= 0 && d < 3;
    p.update(dt);
    if (g && this.s >= g.s) {
      this.check(g);
      this.gate++;
      if (this.state === 'caught') return;
    }
    if (crossed(S.broom - 16)) this.audio.sfx('clatter');
    if (crossed(S.wheels + 5)) {
      this.audio.scene('chase');
      this.audio.music(true);
      this.audio.voice('chef', 'TOPO!!!', 1.3);
      this.ui.message('TOPO!', true);
    }
    if (crossed(S.bowl)) {
      this.audio.sfx('crash');
      this.audio.sfx('whoosh');
      this.lens.kick = 1.1;
      p.air = false;
      p.y = 0;
      p.vy = 0;
      p.buffer = null;
      p.slideT = -1;
      p.coil = false;
      this.inFlight = true;
      this.fx.chunks(40, 15, -42, 16);
    }
    if (crossed(S.landing)) {
      this.inFlight = false;
      this.effect('land', 1.5);
      this.fx.flour(54, 0.3, -25, 14);
    }
    if (crossed(S.cart - 25)) this.audio.voice('chef', 'FERMATI!', 1.1);
    if (crossed(S.cart - 14)) this.audio.sfx('clatter');
    if (crossed(S.beam + 6)) {
      this.audio.sfx('skid');
      this.audio.voice('chef', 'NOOO!');
      this.fx.flour(-24, 0.6, -22, 22, 4);
    }
    if (crossed(S.beam + 12)) {
      this.audio.sfx('crash');
      this.fx.flour(-35, 0.4, -24, 36, 6);
      this.fx.flour(-28, 0.5, -16, 18, 4);
      this.lens.kick = 0.88;
    }
    if (crossed(S.door)) this.audio.scene('corridor');
    this.clip.frame = road.at(this.s);
    const count = this.pickups.collect(this.clip, this.s, p.x, p.y);
    if (count) {
      this.cheese += count;
      // Play a short ascending phrase instead of a chime for every single crumb.
      if (count >= 5) this.audio.sfx('bell');
      else if (this.cheese % 3 === 1) this.audio.sfx('cheese', Math.floor(this.cheese / 3) % 4);
      if (count >= 5) {
        this.medals++;
        this.boost = 1.1;
        this.danger = 0;
        this.ui.message('גבינת זהב!');
        this.fx.sparkle(...this.mouse.root.position.toArray(), 10);
      }
    }
    if (crossed(S.end)) {
      this.audio.music(false);
      this.audio.sfx('win');
      this.act = 0;
      this.state = 'win';
      this.lens.ready = false;
      this.ui.screen('win');
      this.fx.sparkle(62, 1, 127, 22);
    }
  }
  update(dt) {
    if (this.paused) return 0;
    this.t += dt;
    // Gameplay is substepped so late jumps and short swipes resolve at any render rate.
    for (let rem = dt; rem > 1e-7; rem -= 1 / 120) this.tick(Math.min(rem, 1 / 120));
    const { s, player: p, mouse: m, state } = this;
    const flying = this.inFlight,
      u = flight(s),
      f = point(s, p.x);
    const slide = p.sliding,
      idle = state === 'title' || state === 'bite';
    const st = idle
      ? state === 'bite'
        ? 'grab'
        : 'idle'
      : state === 'win'
        ? this.act < 0.42
          ? 'hero'
          : 'idle'
        : state === 'caught'
          ? 'dazed'
          : flying
            ? 'air'
            : p.air
              ? 'air'
              : slide
                ? 'slide'
                : 'run';
    this.lean = damp(this.lean, p.vx * 0.067, 16, dt);
    this.flash = Math.max(0, this.flash - 3 * dt);
    const rim = smooth((s - S.bowl + 4.5) / 4.5) * (1 - u);
    m.root.position.set(f.x, f.y + 2.7 * rim + (1 - rim) * p.y, f.z);
    const slope = smooth((s - S.board + 2) / 5) * (1 - smooth((s - S.table + 2) / 5));
    m.root.rotation.set(-0.43 * slope, f.heading - 0.29 * this.lean, 0, 'YXZ');
    if (idle) m.root.rotation.y += (Math.PI - 0.48) * (state === 'title' ? 1 : 1 - smooth((this.act - 0.26) / 0.62));
    m.lookBack = state === 'play' && ((s > S.beam + 9 && s < S.beam + 18) || this.stun > 0.2) ? 1 : 0;
    m.setDetail(idle || state === 'win' || this.app.quality.tier === 'high');
    m.setState(st, state === 'win' ? 0.26 : 0.088);
    m.update(dt, {
      runRate: 1.7 * this.speed,
      stretch: clamp(this.boost),
      lateral: p.vx,
      u: flying ? u : p.air ? p.jumpU : p.slideU,
      vy: flying ? 1 - 2 * u : p.vyN,
    });
    this.ground.position.set(f.x, f.y + 0.054, f.z);
    this.ground.scale.set(2.8, 3.8, 1);
    this.ground.rotation.set(-Math.PI / 2, 0.43 * slope, 0);
    this.ground.material.opacity = flying ? 0 : 0.72 / (1 + 0.52 * p.y);
    if (state === 'play' && !p.air && !flying && (this.nextDust -= dt) <= 0) {
      this.nextDust = slide ? 0.042 : 0.083;
      this.fx.kick(f.x - f.fx, f.y, f.z - f.fz, -f.fx, -f.fz);
      if (this.boost > 0.45 && (s < S.beam || s > S.beam + 16.5)) this.fx.streaks(f.x, f.y + 0.5, f.z, -f.fx, -f.fz);
    }
    this.set.update(s, this.t);
    this.cast.update(dt);
    this.lens.update(dt);
    this.pickups.update(dt, m.root.position, this.clip, s);
    this.ui.update(dt);
    this.audio.update(dt, 1);
    return dt;
  }
}
