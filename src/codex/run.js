import { Mouse } from '../world/mouse.js';
import { Fx } from '../game/fx.js';
import { damp, clamp, smooth } from '../engine/util.js';
import { Player } from './player.js';
import { S, incidents, checkpoints, point, pulse, between, hops } from './route.js';
import { SetPieces, shadow } from './set.js';
import { Lens } from './lens.js';
import { Company } from './cast.js';
import { Interface } from './ui.js';

// One sound per cause. The staff are already at work well before the music enters.
const sounds = [
  [13, 'veg'],
  [35, 'cratecreak'],
  [55, 'chef', 'TAVOLO SETTE! FORZA!'],
  [59, 'chop'],
  [65, 'chop'],
  [S.bite + 3, 'bowl'],
  [S.bite + 10, 'veg'],
  [S.bite + 18, 'splat'],
  [S.plates - 9, 'plates'],
  [S.edge - 7, 'chef', 'IL MIO FORMAGGIO!'],
  [S.edge + 2, 'swish'],
  [S.lid - 13, 'clang'],
  [S.cart - 32, 'cartRoll'],
  [S.cart - 24, 'waiter', 'PERMESSO!'],
  [S.cart - 10, 'skid'],
  [S.cart - 1, 'cartPass'],
  [S.cart + 24, 'chef', 'TORNA QUI!'],
  [S.sack - 12, 'fall'],
  [S.sack - 3, 'thud'],
  [S.waiter - 23, 'waiter', 'ODDIO, UN TOPO!'],
  [S.waiter + 6, 'waiter', 'I PIATTI!'],
  [S.pot - 6, 'pot'],
  [S.doors - 47, 'door'],
  [S.doors - 5, 'doors'],
];
export class KitchenRun {
  constructor(app) {
    this.app = app;
    this.scene = app.scene;
    this.audio = app.audio;
    this.people = [];
    this.fx = new Fx(app.particles);
    this.mouse = new Mouse(app.models, { tier: app.quality.tier });
    this.mouse.addTo(this.scene);
    this.ground = shadow(this.scene);
    this.player = new Player();
    this.lens = new Lens(this);
    this.set = new SetPieces(this);
    this.cast = new Company(this);
    this.ui = new Interface(this);
    this.t = 0;
    this.reset();
    this.state = 'title';
    this.ui.screen('title');
    app.input.on((type) => this.input(type));
    this.mouse.override = (p) => {
      const coil = smooth(
        this.player.coil * 10 +
          Number(this.player.action?.key === 'crate') * between(this.s, S.crate - 9, S.crate - 5.2),
      );
      p.hipY -= 0.08 * coil;
      p.squash -= 0.12 * coil;
      p.headY += 0.09 * Math.sin(4 * this.t) + 0.038 * Math.sin(11 * this.t);
      p.earB += 0.08 * Math.sin(6 * this.t + 0.8);
    };
    let start;
    app.canvas.addEventListener('pointerdown', (e) => {
      start = e.clientX;
    });
    document.body.addEventListener('pointermove', (e) => {
      if (start == null || this.state !== 'play' || this.paused) return;
      const d = e.clientX - start;
      if (Math.abs(d) > 28) this.player.drag = clamp(d / Math.min(innerWidth * 0.084, 48), -3.1, 3.1);
    });
    for (const type of ['pointercancel', 'pointerup'])
      document.body.addEventListener(type, () => {
        this.player.drag = null;
        start = null;
      });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.paused) this.pause();
      this.audio.setPaused(document.hidden || this.paused);
    });
  }
  say() {} // Ambient lines stay in the soundtrack.
  reset(s = 0) {
    this.player.reset();
    this.set.reset(s);
    this.s = s;
    this.state = 'play';
    this.act = 0;
    this.paused = false;
    this.index = incidents.findIndex((i) => i.s > s);
    if (this.index === -1) this.index = incidents.length;
    this.speed = 10;
    this.biteTime = s > S.bite ? 1 : 0;
    this.alarm = 0;
    this.stun = 0;
    this.lean = 0;
    this.lens.ready = false;
    this.lens.kick = 0;
    this.mouse.resetTail();
    if (!s) {
      this.elapsed = 0;
      this.fails = 0;
      this.hits = 0;
    }
    this.ui.screen('play');
  }
  start() {
    this.audio.unlock();
    this.audio.setPaused(false);
    this.audio.scene('intro');
    this.audio.startMusic();
    this.reset();
    this.state = 'enter';
    this.ui.screen('enter');
  }
  pause() {
    if (!['play', 'bite'].includes(this.state)) return;
    this.paused = !this.paused;
    this.ui.screen(this.paused ? 'pause' : this.state);
    this.audio.setPaused(this.paused);
  }
  get next() {
    return incidents[this.index];
  }
  input(type) {
    if (type === 'pause') return this.pause();
    if (this.paused) {
      if (type === 'tap') this.pause();
      return;
    }
    if (this.state === 'title' || this.state === 'win') {
      if (type === 'tap' || type === 'up') this.start();
      return;
    }
    if (this.state !== 'play') return;
    if (type === 'tap') type = 'up';
    const e = this.next,
      p = this.player,
      until = e ? (e.s - this.s) / this.speed : 10;
    const match = until < 1.25 && (e.dir === type || e.alternative === type);
    if (match) {
      p.action = e;
      this.lastInput = this.s;
    }
    if (type === 'up' && this.s > S.crate - 19 && this.s < S.table + 2) {
      if (e?.key === 'crate') p.action = e;
      return;
    }
    if (type === 'up' && point(this.s).air) return;
    p.input(type, until, match);
    if (type === 'down') this.audio.sfx('slide', 0.5);
  }
  encounter(e) {
    const p = this.player;
    const clears = (d) =>
      d === 'up'
        ? p.y > 0.72 || (p.air && p.u < 0.32)
        : d === 'down'
          ? p.slide > 0
          : d === 'left'
            ? p.x < -1.18
            : d === 'right'
              ? p.x > 1.18
              : false;
    const ok =
      e.key === 'crate'
        ? p.action === e
        : clears(e.dir) || clears(e.alternative) || (p.action === e && e.s - this.lastInput < 1.8);
    p.action = null;
    if (e.key === 'plates' && p.x > -0.95 && p.y < 3.3) {
      this.set.rattle = this.t;
      this.audio.sfx('plates', 0.8);
    }
    if (e.key === 'waiter' && p.y > 0.5) this.fx.shards(-30, 0.2, 6, 4, 4);
    if (ok) {
      this.alarm = Math.max(0, this.alarm - 23);
      return;
    }
    this.hits++;
    this.lens.kick = 0.74;
    this.audio.sfx('bump', 0.6);
    this.mouse.flinch(0.73, e.dir === 'left' ? 1 : -1);
    const v = this.mouse.root.position;
    this.fx.dust(v.x, v.y, v.z, 6, 2);
    if (this.alarm > 0) {
      this.fails++;
      this.state = 'caught';
      this.act = 0;
      this.audio.sfx('squeak');
      this.ui.screen('caught');
      return;
    }
    this.alarm = 94;
    this.stun = 0.65;
    if (e.dir === 'down') p.input('down', 0, false);
    else if (e.dir === 'up') {
      if (e.key !== 'crate') p.jump(0.45);
    } else p.steer(e.dir === 'left' ? -2.4 : 2.4);
  }
  tick(dt) {
    this.act += dt;
    if (this.state === 'enter' && this.act > 0.86) {
      this.state = 'play';
      this.ui.screen('play');
    }
    if (this.state === 'caught' && this.act > 1.04) {
      this.reset(checkpoints.filter((x) => x < this.s - 17).at(-1) || 0);
      this.audio.scene(this.s > S.bite ? 'chase' : 'intro');
      return;
    }
    if (this.state === 'bite') {
      this.biteTime += dt;
      if (this.biteTime >= 0.21 && this.biteTime - dt < 0.21) this.audio.sfx('gulp');
      if (this.biteTime >= 0.62 && this.biteTime - dt < 0.62) this.audio.voice('chef', 'TOPO!!!');
      if (this.biteTime < 0.98) return;
      this.audio.scene('chase');
      this.audio.music(true);
      this.state = 'play';
      this.ui.screen('play');
    }
    if (this.state !== 'play') return;
    this.elapsed += dt;
    const s = this.s,
      p = this.player,
      e = this.next;
    this.stun = Math.max(0, this.stun - dt);
    const rush = between(s, S.bite, S.bite + 9);
    const pace =
      10.7 +
      4.68 * rush +
      Math.sin(s * 0.119) * 0.74 +
      Math.sin(s * 0.347) * 0.4 -
      5.7 * pulse(s, S.bite - 14, S.bite - 2, S.bite, S.bite + 4);
    const near = e ? pulse(s, e.s - 18, e.s - 9, e.s - 3, e.s + 2) : 0;
    this.speed = damp(this.speed, pace * (1 - 0.22 * near) * (1 - 0.73 * smooth(this.stun / 0.46)), 11, dt);
    this.s = Math.min(s + this.speed * dt, S.end);
    this.alarm = Math.max(0, this.alarm - this.s + s);
    const cross = (d) => s < d && this.s >= d;
    if (cross(S.bite)) {
      this.s = S.bite;
      this.state = 'bite';
      this.biteTime = 0;
      p.reset();
      this.ui.screen('bite');
      return;
    }
    const air = p.air;
    p.update(dt);
    if ((!air && p.air) || hops.some((h) => cross(h[0]))) this.audio.sfx('jump', 0.48);
    if ((air && !p.air) || hops.some((h) => cross(h[1]))) {
      this.mouse.land(0.64);
      this.audio.sfx('land', 0.61);
      this.lens.kick = 0.24;
    }
    for (const [d, id, line] of sounds)
      if (cross(d)) {
        if (line) this.audio.voice(id, line, 1.05);
        else this.audio.sfx(id, 0.87);
      }
    if (cross(S.sack - 4)) this.fx.flour(-71, 0.6, -9, 24, 3);
    if (cross(S.pot - 3)) this.fx.steam(11, 1.2, 4, 13, 2.4);
    if (e && cross(e.s)) {
      this.index++;
      this.encounter(e);
    }
    if (cross(S.end)) {
      this.state = 'win';
      this.act = 0;
      this.audio.music(false);
      this.ui.screen('win');
    }
  }
  update(dt) {
    if (this.paused) return 0;
    this.t += dt;
    for (let rem = dt; rem > 1e-7; rem -= 1 / 120) this.tick(Math.min(rem, 1 / 120));
    const { s, player: p, mouse: m, state } = this;
    const still = state === 'title' || state === 'enter';
    const laneWeight = 1 - pulse(s, S.bite - 9, S.bite - 1, S.bite + 1, S.bite + 7);
    const natural = (0.32 * Math.sin(0.19 * s) + 0.16 * Math.sin(s * 0.43)) * smooth(s / 6);
    // Curve back in as soon as the paws pass the rolling pin, before the salad bowl.
    const alongEdge = pulse(s, S.dough - 6, S.dough + 1, S.dough + 6, S.dough + 13);
    const offset = p.x + natural - Math.max(0, p.x - 1.3) * 0.78 * alongEdge;
    const f = point(s, offset * laneWeight);
    m.cheeseVisible = s > S.bite || this.biteTime > 0.21;
    m.root.position.set(f.x, f.y + p.y, f.z);
    this.lean = damp(this.lean, clamp(p.vx * 0.045, -0.65, 0.65), 15, dt);
    const turn = state === 'title' ? 1 : state === 'enter' ? 1 - smooth(this.act / 0.75) : 0;
    m.root.rotation.set(0, f.heading - 0.29 * this.lean - turn * 2.36, 0, 'YXZ');
    const stealing = state === 'bite';
    const st = still
      ? 'idle'
      : state === 'caught'
        ? 'dazed'
        : state === 'win'
          ? 'idle'
          : stealing
            ? this.biteTime < 0.21
              ? 'reach'
              : 'grab'
            : f.air || p.air
              ? 'air'
              : p.slide
                ? 'slide'
                : 'run';
    m.lookBack =
      state === 'play'
        ? pulse(s, S.cart + 20, S.cart + 24, S.cart + 30, S.cart + 36) +
          pulse(s, S.waiter + 6, S.waiter + 9, S.waiter + 12, S.waiter + 19)
        : 0;
    m.setDetail(still || stealing || state === 'win' || this.app.quality.tier === 'high');
    m.setState(st, 0.1);
    m.update(dt, {
      runRate: this.speed * 1.51,
      stretch: 0.18,
      lateral: p.vx,
      u: f.air ? f.u : clamp(p.u),
      vy: f.air ? f.vy : 1 - 2 * p.u,
    });
    this.ground.position.set(f.x, f.air ? (s < S.edge ? Math.floor(f.y / 4) * 4 : 0) + 0.04 : f.y + 0.04, f.z);
    this.ground.scale.set(2.9, 3.55, 1);
    this.ground.material.opacity = f.air ? 0 : 0.56 / (1 + 0.5 * p.y);
    this.set.update(s, this.t, dt);
    this.cast.update(dt);
    this.lens.update(dt);
    this.ui.update();
    this.audio.update(dt, 1);
    return dt;
  }
}
