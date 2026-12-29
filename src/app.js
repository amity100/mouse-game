import * as THREE from 'three';
import { Gfx } from './engine/gfx.js';
import { Quality } from './engine/quality.js';
import { Diary } from './engine/diary.js';
import { Input } from './engine/input.js';
import { Particles } from './engine/particles.js';
import * as TX from './engine/textures.js';
import { buildEnvironment, LightRig } from './world/lighting.js';
import { kitchenSteps } from './world/kitchen.js';
import { storeroomSteps } from './look/storeroom.js';
import { diningSteps } from './look/dining2.js';
import { alleySteps } from './look/alley.js';
import { Ambient } from './world/ambient.js';
import { Mouse } from './world/mouse.js';
import { UI, T as STR } from './ui/ui.js';
import { AudioSys } from './engine/audio.js';
import { Models } from './engine/models.js';
import { loadLight, useProbes } from './engine/lightfield.js';
import { loadSight } from './look/sight.js';
import { loadPaint } from './engine/paint.js';
import { loadKit } from './look/kit.js';
import { loadTown } from './look/fx.js';
import { MotionLibrary } from './world/motion.js';
import { Mirror, MIRROR_LAYER } from './look/floor.js';
import { makeCharMaterial, updateCharUniforms, FACET_LOOK } from './engine/charmat.js';
import { makeCast } from './world/cast.js';
import { HP, HUMANS, LENS } from './world/human.js';
import { warm } from './engine/warm.js';
import { Rows } from './engine/util.js';
import { Game } from './game/game.js';
import { LookDev } from './look/lookdev.js';

/** what was just written on the page (the bar) is really on the screen before the heavy work goes on */
const nextFrame = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0))));

export class App {
  constructor() {
    this.params = new URLSearchParams(location.search);
    this.canvas = document.getElementById('gl');
    this.ui = document.getElementById('ui');
    this.bootBar = document.getElementById('bootbar');
    this.debug = this.params.has('shot') || this.params.has('debug');
    const sub = document.getElementById('bootsub'); if (sub) sub.textContent = STR.sub;
  }
  /** the loading bar. Only its transform changes, gently: that goes on by itself while we are busy building (index.html). The shares are the time each part takes on a phone. */
  progress(p) { if (this.bootBar) this.bootBar.style.transform = `translateX(${(Math.min(1, p) * 100 - 100).toFixed(1)}%)`; }
  /** builds a place a slice at a time (its builder pauses n times), the bar going from a to b */
  async slices(steps, a, b, n) {
    let t = performance.now(), k = 0;
    for (;;) { const r = steps.next(); if (r.done) { this.progress(b); return r.value; } k++; if (performance.now() - t > 90) { this.progress(a + (b - a) * Math.min(1, k / n)); await nextFrame(); t = performance.now(); } }
  }
  /** the shaders of everything that stands so far: handed to the graphics chip's own translator now, which works on them beside us while the next place is built */
  shaders() {
    if (this.params.has('sim') || !this.gfx.renderer.extensions.has('KHR_parallel_shader_compile')) return;
    const r = this.gfx.renderer, was = r.getRenderTarget(); r.setRenderTarget(this.gfx.rtScene); try { r.compile(this.scene, this.camera); this.gfx.compile(); } catch (e) { console.warn('shaders: ' + e.message); } r.setRenderTarget(was);
  }
  /** ... and here it is waited for them: the first picture asked for before they are done would stop everything until they are, one after the other */
  async translated() {
    this.shaders(); const t = performance.now(), P = this.gfx.renderer.info.programs || []; if (!this.gfx.renderer.extensions.has('KHR_parallel_shader_compile')) return;
    for (let n = P.length; performance.now() - t < 8000;) { const left = P.filter((p) => !p.isReady()).length; if (!left) break; this.progress(0.7 + 0.08 * (1 - left / n)); await nextFrame(); }
    this.diary?.mark('shaders');
  }
  /** the loading screen goes: its picture is the title's own, so it only comes to life */
  opened() { const b = document.getElementById('boot'); if (!b || b.dataset.off) return; b.dataset.off = 1; if (this.params.has('shot')) { b.style.display = 'none'; return; } b.classList.add('off'); setTimeout(() => { b.style.display = 'none'; }, 700); }

  async init() {
    const P = this.params;
    this.gfx = new Gfx(this.canvas);
    this.quality = new Quality(this.gfx, P.get('q'));
    if (!P.has('shot') && !P.has('look')) { this.diary = new Diary(this); this.diary.mark('start'); }
    if (P.has('pr')) { this.quality.pr = +P.get('pr'); this.quality.locked = true; }
    if (P.has('samples')) { this.quality.s.samples = +P.get('samples'); this.gfx.configure({ samples: this.quality.s.samples }); }
    TX.setMaxAnisotropy(this.gfx.renderer.capabilities.getMaxAnisotropy());
    this.quality.resize();
    this.progress(0.1); await nextFrame();
    // the generated sound (ElevenLabs sprites, src/engine/audio.js): the small manifest now, the sprites from the moment the models
    // are in (downloaded and decoded while the set is built, so the first tap already has its voices and room; whenReady below)
    this.audio = new AudioSys(); if (!P.has('shot') && !P.has('look')) this.audio.manifest();
    const painted = P.has('oven') || P.has('nopaint') ? null : loadPaint(new URL(window.__paintUrl || 'paint/' + (this.quality.fine ? 1024 : 512) + '/*.webp', document.baseURI).href, this.quality.tier === 'high' && !matchMedia('(pointer: coarse)').matches ? 1024 : 512, this.quality.tier === 'low' ? 2 : 4).catch((e) => console.warn(e.message));
    const lit = P.has('oven') ? null : Promise.all(['kitchen', 'dining', 'alley', 'sight'].map((n) => (n === 'sight' ? loadSight : loadLight)(new URL((window.__lightUrl || 'light/*.bin').replace('*', n), document.baseURI).href).catch((e) => console.warn(e.message))));
    // everything there is to load, all at once: the models, the hero (tools/rat), the people (tools/people), how people move (recorded: world/motion.js), the light
    const pack = (n) => new URL(window['__' + n + 'Url'] || n + '.pack', document.baseURI).href, moves = MotionLibrary.load(pack('motion'));
    this.models = new Models(); await Promise.all([loadKit(pack('kit')), loadTown(new URL(window.__townUrl || 'town/*.webp', document.baseURI).href), ...['models', 'rat', 'cast'].map((n) => this.models.load(pack(n)))]); await lit; await painted; this.motion = await moves; useProbes('kitchen');
    this.diary?.mark('files');
    this.progress(0.17); await nextFrame();

    const scene = this.scene = new THREE.Scene();
    if (P.has('look')) {
      // ?look=night|golden : the look-dev room of the new art direction (src/look). Nothing of the game or the old kitchen is built.
      this.lookdev = new LookDev(this);
      if (P.has('lineup')) await (await import('./world/props.js')).lineup(this);      // debug: ?look=golden&lineup=1 stands every game prop in rows on the look-dev floor
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
      this.resize(); this.progress(0.95); await nextFrame();
      return;
    }
    if (!P.has('shot')) this.audio.preload();          // (not for screenshots and simulations)
    scene.background = new THREE.Color(0x1c110b);
    scene.fog = new THREE.FogExp2(0x2b1a10, 0.0036);
    scene.environment = buildEnvironment(this.gfx.renderer, !P.has('oldset'));
    scene.environmentIntensity = 1.0;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.4, 420);
    this.progress(0.2); await nextFrame();

    this.lights = new LightRig(scene, this.quality.shadowSize); this.gfx.mirror = new Mirror(this.gfx.renderer, this.gfx.floatOK); this.quality.mirror(); this.gfx.mirror.setSize(this.gfx.w, this.gfx.h);
    this.lights.camera = this.camera; const all = {}; this.quality.onChange = (what, few) => { if (what === 'people') { if (few) { Object.assign(all, { k: LENS.k, most: LENS.most, some: LENS.some }); LENS.k = 0.75; LENS.most = Math.min(LENS.most, 3); LENS.some = Math.min(LENS.some, 7); } else Object.assign(LENS, all); } };
    this.kitchen = await this.slices(kitchenSteps(), 0.2, 0.36, 13);
    scene.add(this.kitchen.root);
    const M = this.kitchen.mood;
    if (M) {            // the new look: the set brings its mood (sun, fill, haze, grade, how the characters' facets are painted)
      scene.background.set(M.bg); scene.fog.color.set(M.fog[0]); scene.fog.density = M.fog[1]; scene.environmentIntensity = M.envK;
      this.lights.setMood(M);
      for (const k in M.facet) FACET_LOOK[k].value = M.facet[k];
      Object.assign(this.gfx.look, M.grade);
      if (this.debug) console.log('SET ' + JSON.stringify(this.kitchen.stats));
    }
    this.shaders(); await nextFrame();

    this.particles = new Particles(800);
    this.particles.scale = this.quality.particleScale;
    scene.add(this.particles.mesh);
    this.ambient = new Ambient(scene, this.kitchen.fx, this.particles, this.lights); this.ambient.camera = this.camera;
    this.input = new Input(document.body);
    this.uiLayer = new UI(this.ui);
    this.focus = new THREE.Vector3(0, 0, -40);
    if (!P.has('nogame')) {
      // the other places, one after the other; then the game itself, which takes them as they stand
      const at = { app: this, scene }; this.early = {};
      if (!P.has('oldgame')) { this.early.storeroom = await this.slices(storeroomSteps(), 0.36, 0.4, 7); this.early.dining = await this.slices(diningSteps(at, {}), 0.4, 0.52, 13); this.shaders(); this.early.alley = await this.slices(alleySteps(at), 0.52, 0.63, 8); }
      await nextFrame(); this.game = new Game(this); this.early = null; Rows.spare.clear();
    }
    // everybody and everything that moves shows in the floors' mirror (the sets say for themselves which of their parts do)
    scene.traverse((o) => { if (o.isMesh && !o.userData.set && !o.userData.floor && o.material?.isMeshStandardMaterial && !o.material.transparent) o.layers.enable(MIRROR_LAYER); });
    this.diary?.mark('built');
    this.progress(0.7); await nextFrame();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.resize();
  }

  resize() {
    this.quality.resize();
    const a = window.innerWidth / window.innerHeight;
    this.camera.aspect = a;
    this.camera.updateProjectionMatrix();
    this.lookdev?.onResize();
  }
  // keeps the horizontal field of view sensible in portrait and landscape
  setFov(hDeg = 40, vMax = 72, vMin = 36) {
    const a = this.camera.aspect; if (a > 1) vMin = Math.max(vMin, Math.min(55, hDeg * 1.14));          // a wide screen: as much of the room above and below him as the phone shows at his sides
    let v = 2 * Math.atan(Math.tan((hDeg * Math.PI) / 360) / a) * 180 / Math.PI;
    v = Math.min(vMax, Math.max(vMin, v));
    if (Math.abs(v - this.camera.fov) > 0.01) { this.camera.fov = v; this.camera.updateProjectionMatrix(); }
  }

  /** the world moves on, nothing is drawn */
  step(dtReal) {
    let dt = dtReal;
    if (this.game) dt = this.game.update(dtReal) ?? 0;
    if (!this.studio) this.ambient.update(dt, this.camera.position);
    this.particles.update(dt);
    this.camera.updateMatrixWorld(); this.lights.update(this.focus, dt, this.camera);
  }
  frame(dtReal) {
    if (this.lookdev) return this.lookdev.frame(dtReal);
    this.step(dtReal);
    updateCharUniforms(this.camera, this.lights.dir, this.lights.key.color, 0.6, this.gfx.time);
    this.quality.before(); this.gfx.render(this.scene, this.camera, this.game?.paused ? 0 : dtReal); this.quality.after();      // (paused: nothing moves, not even the rain in the grade)
  }

  // debug autopilot: does what the hints would tell a player to do
  bot() {
    const g = this.game, c = g.clip; if (!c || c.type !== 'run' || g.state !== 'play' || this.params.has('nobot') || this.params.get('botoff') === c.name) return;      // (debug: ?nobot=1 never plays, ?botoff=<clip> sits that clip out)
    const [sc, sk] = (this.params.get('botskip') || ':').split(':'), skip = sc === c.name ? sk.split(',') : [];      // (debug: ?botskip=leap:left,right - in that clip it never dodges sideways)
    // (debug, the lap: ?botmiss=N - it lets the first N things there hit him, once each; ?botlate=1 - it leaves every move to the last moment)
    if (this._skip?.stumbled) { this._skip._botSkipped = true; this._missN = (this._missN || 0) + 1; this._skip = null; }
    const nh = c.lastNeed;
    const ids = c.name === 'lap' ? (this.params.get('botmissid') || '').split(',').filter(Boolean).map((e) => e.split('@')) : [];      // (?botmissid=S2,N4 - it lets just those hit him; N2@-1 - ... and steers into that lane for it)
    for (const [id, ln] of ids) {
      const h = ln === undefined ? null : c.hazards.find((x) => x.id === id); if (h?.stumbled) (this._steered || (this._steered = new Set())).add(id);      // (once each: not again on the retry)
      if (h && !this._steered?.has(id) && !h.stumbled && !h.passed && h.sHit - c.s > 0 && h.sHit - c.s < c.speed * 0.9) { const pl = g.player; if (pl.lane !== +ln) pl.input(pl.lane > +ln ? 'left' : 'right'); return; }
    }
    if (nh && c.name === 'lap') {
      const N = +(this.params.get('botmiss') || 0);
      if (N && (this._missN || 0) < N && !nh._botSkipped) { this._skip = nh; return; }
      if (ids.some(([id]) => id === nh.id) && !nh._botSkipped) { this._skip = nh; return; }
      if (this.params.has('botlate') && (nh.sHit - nh.zone[0] * 0.66 - c.s) / c.speed > (nh.kind === 'lane' ? 0.2 : 0.13)) return;
    }
    if (!c.lastHint || !c.lastHint.length || skip.includes(c.lastHint[0])) return;
    // (a leap is done the moment it is asked for: the autopilot waits for the moment, as a player has to)
    if (c.lastHint[0] === 'up' && nh && nh.kind === 'low' && nh.coilAt && (nh.sHit + (nh.zone[1] - nh.zone[0]) * 0.33 - c.s) / c.speed > 0.31) return;
    if (c.lastHint[0] === 'up' && g.player.air) return;
    g.player.input(c.lastHint[0]);
  }

  /** the opening shot stands */
  title() {
    const g = this.game; this.titled = true; g.showTitle(); for (let i = 0; i < 20; i++) g.update(1 / 60);
    this.lights.update(this.focus, 0); this.gfxMode = this.gfx.selfTest(this.scene, this.camera);
    if (this.gfxMode !== 'ok') { this.quality.s.samples = this.gfx.cfg.samples; console.warn('graphics fallback:', this.gfxMode); }
  }
  /** everything the run will show is drawn once now, so that no room makes the game stop when it opens; then the device is measured (engine/warm.js, engine/quality.js) */
  async ready() {
    this.warmed = await warm({ gfx: this.gfx, scene: this.scene, camera: this.camera, people: HUMANS, fine: this.quality.tier !== 'low', grades: ['golden', 'candle', 'moon'] }, (p) => this.progress(0.7 + 0.26 * p)).catch((e) => { console.warn('warm: ' + (e.stack || e)); return null; });
    this.lights.update(this.focus, 0); this.quality.measure(this.scene, this.camera); if (this.params.has('profile')) this.quality.profile(this); if (this.debug) console.log('WARM ' + JSON.stringify(this.warmed) + ' BENCH ' + JSON.stringify(this.quality.bench || null));
  }
  async start() {
    await this.init();
    if (this.params.has('rat')) return (await import('./world/rat/viewer.js')).ratViewer(this);      // preview only (?rat=<state|all>&nogame=1): the hero, src/world/rat. Normal play never loads it.
    if (this.params.has('alley')) return (await import('./look/alleypreview.js')).alleyPreview(this);      // preview only (?alley=ref|door|roof&nogame=1): the alley set, src/look/alley.js
    if (this.params.has('dining')) return (await import('./look/diningpreview.js')).diningPreview(this);      // preview only (?dining=...&nogame=1): the new dining hall, src/look/dining2.js. Normal play never loads it.
    if (this.params.has('kit')) return (await import('./look/kit.js')).kitView(this);      // viewer only (?kit=all|names&nogame=1): the things modelled in Blender
    if (this.params.has('people')) return (await import('./world/peopleview.js')).peopleView(this);      // viewer only (?people=all&nogame=1): the cast, src/world/peopleview.js
    if (this.params.has('motion')) return (await import('./world/motionview.js')).motionPreview(this);      // preview only (?motion=<clip|all>&body=chef&nogame=1): the recorded movements, src/world/motion.js
    if (this.lookdev) return this.lookdev.start();
    const P = this.params;
    if (P.has('cam')) {
      const c = P.get('cam').split(',').map(Number);
      this.camera.position.set(c[0], c[1], c[2]); this.camera.lookAt(c[3], c[4], c[5]);
      if (c[6]) { this.camera.fov = c[6]; this.camera.updateProjectionMatrix(); }
      this.focus.set(c[3], 0, c[5]);
      if (P.has('focus')) { const f = P.get('focus').split(',').map(Number); this.focus.set(f[0], f[1], f[2]); }
    }
    // the title is playable only once the opening's sounds are decoded (or the audio's own timeout ran out: then silent until
    // they are in, never the old synthesis)
    const g0 = this.game, playable = g0 && !['shot', 'sim', 'clip', 'cam', 'mouse', 'human', 'sculpt'].some((k) => P.has(k));
    if (playable) { await this.translated(); this.title(); if (!P.has('cold')) await this.ready(); this.diary?.mark('drawn'); }
    if (playable && this.audio?.whenReady) {
      let on = true; const bar = () => { if (on) { this.progress(0.96 + 0.04 * this.audio.gateFrac()); setTimeout(bar, 100); } }; bar();
      await this.audio.whenReady(); on = false; this.progress(1);
      if (this.debug) console.log('AUDIO GATE ' + JSON.stringify(this.audio.gate));
    }
    this.opened();
    this.diary?.mark('title'); this.diary?.write('title');
    if (P.has('studio')) {
      // a bare photo studio for judging a character's form: grey backdrop, grey floor, the same key / fill / rim lights
      this.studio = true; this.kitchen.root.visible = false; this.scene.fog = null; this.lights.practicals.length = 0;
      for (const l of this.lights.points) l.intensity = 0;
      for (const o of this.scene.children) if (o.isInstancedMesh && o !== this.particles.mesh) o.visible = false;      // flames, light shafts
      this.scene.background = new THREE.Color(P.get('studio') === 'dark' ? 0x262423 : 0x77726e);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshStandardMaterial({ color: P.get('studio') === 'dark' ? 0x2c2a29 : 0x8a8580, roughness: 0.95 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
      if (P.has('key')) { const k = P.get('key').split(',').map(Number); this.lights.dir.set(k[0], k[1], k[2]).normalize(); }
    }
    if (P.has('sculpt')) {
      // ?sculpt=name,x,y,z,heading,scale : look at a raw sculpt in its rest pose
      const a = P.get('sculpt').split(','), mdl = this.models.get(a[0]);
      const mesh = new THREE.Mesh(mdl.geometry(), makeCharMaterial({ physical: true, sheen: 0.6, sheenColor: 0xd8d2dc }));
      mesh.position.set(+a[1], +a[2], +a[3]); mesh.rotation.y = +(a[4] || 0); mesh.scale.setScalar(+(a[5] || 1)); mesh.castShadow = true; mesh.receiveShadow = true;
      this.scene.add(mesh); this.focus.set(+a[1], 0, +a[3]);
    }
    if (P.has('human')) {
      // ?human=chef,x,z,heading&hshout=1&hwalk=1.2
      const a = P.get('human').split(','), h = makeCast(this.models)[a[0]]();
      h.root.position.set(+a[1], 0, +a[2]); h.root.rotation.y = +(a[3] || 0); this.scene.add(h.root);
      HP.stand(h.pose, 0); if (P.has('hwalk')) HP.walk(h.pose, +P.get('hwalk'), 1); if (P.has('hshout')) HP.shout(h.pose, 0.3, 1); if (P.has('hpose')) Object.assign(h.pose, JSON.parse(P.get('hpose')));
      h.apply(); this.focus.set(+a[1], 0, +a[2]); this.human = h;
    }
    if (P.has('mouse')) {
      // character viewer: ?mouse=x,y,z,heading&mstate=run&mphase=1&mu=0.5&mvy=0
      const m = P.get('mouse').split(',').map(Number);
      const mouse = this.mouse = new Mouse(this.models, { tier: this.quality.tier }); mouse.addTo(this.scene); mouse.setDetail(!P.has('mlo'));
      const hd = m[3] || 0, fx = Math.sin(hd), fz = Math.cos(hd);
      const st = P.get('mstate') || 'run', moving = st === 'run' || st === 'air' || st === 'slide';
      mouse.root.rotation.y = hd; mouse.setState(st, 0.001); mouse.phase = +(P.get('mphase') || 0);
      const par = { u: +(P.get('mu') || 0.5), vy: +(P.get('mvy') || 0), lateral: +(P.get('mlat') || 0), runRate: 0 };
      if (P.has('mpose')) { const o = JSON.parse(P.get('mpose')); mouse.override = (t) => Object.assign(t, o); }
      if (P.has('mrest')) mouse.restPose = true;
      for (let i = 60; i >= 0; i--) {
        const d = moving ? i * (13.5 / 60) : 0;
        mouse.root.position.set(m[0] - fx * d, m[1], m[2] - fz * d);
        mouse.update(1 / 60, par);
      }
      this.focus.set(m[0], 0, m[2]);
    }
    const g = this.game;
    if (g && !P.has('cam') && !P.has('mouse') && !P.has('human') && !P.has('sculpt')) {
      if (P.has('sim')) {
        // ?sim=clipIndex,value : play the whole film with the autopilot until that point (value = s for runs, t for cines)
        const [ci, val] = P.get('sim').split(',').map(Number);
        g.startRun(P.has('skipintro')); let lastCi = -1, fails = 0; const log = [];
        const TL = P.has('tells') ? new Map() : null, tl = [], TS = P.has('tsmin') ? {} : null;      // (&tsmin: per clip, the slowest the world ran and its real seconds)      // (&tells: real seconds from each threat's first tell to its impact)
        for (let i = 0; i < 60 * 300; i++) {
          if (TL && g.clip.type === 'run' && g.state === 'play') for (const h of g.clip.hazards) { if (h.off) continue; const t = (h.sHit - g.clip.s) / g.clip.speed, tell = Math.max(h.lockAt, h.tele) * (g.readK || 1); let r = TL.get(h); if (!r) TL.set(h, (r = {})); if (r.a === undefined && t <= tell && t > 0) r.a = i; if (r.a !== undefined && r.b === undefined && t <= 0) { r.b = i; tl.push(`${g.clip.name}/${h.item || h.type}:${((i - r.a) / 60).toFixed(2)}`); } }
          if (g.ci !== lastCi) { lastCi = g.ci; log.push(`${(i / 60).toFixed(1)}s -> ${g.clip.name}${g.clip.hazards?.length ? ' [' + g.clip.hazards.map((h) => h.item || h.type).join(',') + ']' : ''}`); }
          if (g.fails !== fails) { fails = g.fails; log.push(`${(i / 60).toFixed(1)}s FAIL ${g.failKind} in ${g.clip.name} at ${(g.clip.s ?? g.clip.t).toFixed(1)} (${g.failInfo?.hazard?.type})`); }
          if (g.state === 'results') { log.push(`${(i / 60).toFixed(1)}s results cheese=${g.cheese}/${g.pickups.total} fails=${g.fails}`); break; }
          if (g.ci === ci && g.state === 'play' && g.fails >= (+P.get('minfails') || 0) && (g.clip.type === 'run' ? g.clip.s : g.clip.t) >= val) break;
          if (!P.has('nobot')) this.bot();
          const cn = g.clip?.name, st = g.state;
          const dt = g.update(1 / 60) ?? 0; this.ambient.update(dt, this.camera.position); this.particles.update(dt); this.lights.update(this.focus, dt);
          if (TS && st === 'play' && g.state === 'play' && g.clip?.name === cn) { const r = TS[cn] || (TS[cn] = { min: 9, real: 0 }); r.min = Math.min(r.min, dt * 60); r.real += 1 / 60; }
        }
        if (TL) log.push('TELLS ' + tl.join(' '));
        if (TS) log.push('TIMESCALE ' + Object.entries(TS).map(([k, r]) => `${k}:min${r.min.toFixed(2)}/${r.real.toFixed(1)}s`).join(' '));
        window.__log = log; console.log('SIM ' + log.join(' | '));
      } else if (P.has('clip')) {
        // debug seek: ?clip=1&s=40&lane=1&act=up@0.3   (simulate the run-up so springs / camera settle)
        g.ui.showTitle(false); g.state = 'play'; const cn = P.get('clip'); g.ci = isNaN(+cn) ? g.clips.findIndex((c) => c.name === cn) : +cn; g.clip = g.clips[g.ci];
        const target = +(P.get('s') || 0), lead = Math.min(target - (g.clip.s0 || 0), +(P.get('lead') || 26));
        g.clip.enter(g.clip.type === 'run' ? target - lead : undefined); g.director.cut();
        const acts = (P.get('act') || '').split(';').filter(Boolean).map((a) => { const [d, t] = a.split('@'); return { d, t: +t, done: false }; });
        const auto = P.has('auto'), clip0 = g.clip, isRun = clip0.type === 'run';
        for (let i = 0; i < 9000; i++) {
          if (isRun ? clip0.s >= target : clip0.t >= target) break;
          if (g.clip !== clip0) break;
          const tl = isRun ? (target - clip0.s) / clip0.speed : target - clip0.t;
          for (const a of acts) if (!a.done && tl <= a.t) { a.done = true; g.onInput(a.d); }
          if (auto && isRun) this.bot();
          const dt = g.update(1 / 60) ?? 0; this.ambient.update(dt, this.camera.position); this.particles.update(dt); this.lights.update(this.focus, dt);
          if (g.state !== 'play' && !P.has('through')) break;
        }
      } else {
        if (!this.titled) { this.title(); if (P.has('warm')) await this.ready(); }
      }
    }
    if (P.has('shot')) {
      const camOnly = !g || P.has('cam') || P.has('mouse') || P.has('human') || P.has('sculpt');
      for (let i = 0; i < (camOnly ? 90 : 0); i++) { if (!this.studio) this.ambient.update(1 / 30, this.camera.position); this.particles.update(1 / 30); this.lights.update(this.focus, 1 / 30); }
      if (camOnly) { this.game = null; this.frame(1 / 60); this.frame(1 / 60); }
      else {
        if (P.has('camo')) { const c = P.get('camo').split(',').map(Number); this.camera.position.set(c[0], c[1], c[2]); this.camera.lookAt(c[3], c[4], c[5]); this.camera.fov = c[6] || 60; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(); this.gfx.look.dof = 0; for (const h of g.people) h.skin.visible = true; }
        this.camera.updateMatrixWorld(); this.lights.update(this.focus, 0, this.camera); this.gfx.render(this.scene, this.camera, 1 / 60); this.gfx.render(this.scene, this.camera, 1 / 60);
      }
      window.__info = { ...this.gfx.stats, state: g?.state, s: g?.clip?.s && +g.clip.s.toFixed(1) }; window.__ready = true;
      return;
    }
    let last = performance.now(), cpu = 0, usual = 1 / 60, seen = 0, beat = 1000 / 60; const Q = this.quality;
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (now - seen < 40 && now > seen) beat += (now - seen - beat) * 0.03; seen = now; Q.beat = Math.round(1000 / beat);          // (how often this screen asks for a picture)
      const gap = (now - last) / 1000; if (gap < 0.0105 && Q.touch) return;      // (a phone's screen that shows 120 pictures a second gets every second one: 60 even ones, and a phone that stays cool)
      last = Math.max(now, last); if (gap <= 0) return;      // (the first picture's time can lie before the end of the loading: never run backwards)
      Q.where = this.game?.state === 'title' ? 'title' : this.game?.clip?.name || ''; if (!this.game?.paused) { Q.tick(gap, cpu); this.diary?.tick(now); } else Q.reset(); if (gap < 0.25) usual += (gap - usual) * 0.12;
      // the world goes at its own speed however few pictures there are (down to ten a second, in two steps so that nothing is jumped over). One long stop is not made up for: nobody can dodge what he did not see
      const dt = Math.min(gap, usual > 0.045 ? 0.1 : 0.05), t = performance.now(); if (dt > 0.05) { this.step(dt / 2); this.frame(dt / 2); } else this.frame(dt); cpu = performance.now() - t;
    };
    requestAnimationFrame(loop);
  }
}
