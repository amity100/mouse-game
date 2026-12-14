import { KitchenRun } from './run.js';
import * as THREE from 'three';
import { Gfx } from '../engine/gfx.js';
import { Quality } from '../engine/quality.js';
import { Input } from '../engine/input.js';
import { Particles } from '../engine/particles.js';
import * as TX from '../engine/textures.js';
import { buildEnvironment, LightRig } from '../world/lighting.js';
import { buildKitchen } from '../world/kitchen.js';
import { Ambient } from '../world/ambient.js';
import { AudioSys } from '../engine/audio.js';
import { Models } from '../engine/models.js';
import { updateCharUniforms, FACET_LOOK } from '../engine/charmat.js';
import { SHADE } from '../engine/pbr.js';
import { SET } from '../look/facet.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export class CodexApp {
  constructor() {
    this.params = new URLSearchParams(location.search);
    this.canvas = document.getElementById('gl');
    this.ui = document.getElementById('ui');
    this.bootBar = document.getElementById('bootbar');
    this.debug = this.params.has('shot') || this.params.has('debug');
  }
  progress(p) {
    if (this.bootBar) this.bootBar.style.width = Math.round(p * 100) + '%';
  }

  async init() {
    const P = this.params;
    this.gfx = new Gfx(this.canvas);
    this.quality = new Quality(this.gfx, P.get('q'));
    if (P.has('pr')) {
      this.quality.pr = +P.get('pr');
      this.quality.locked = true;
    }
    if (P.has('samples')) {
      this.quality.s.samples = +P.get('samples');
      this.gfx.configure({ samples: this.quality.s.samples });
    }
    TX.setMaxAnisotropy(this.gfx.renderer.capabilities.getMaxAnisotropy());
    this.quality.resize();
    this.progress(0.15);
    await nextFrame();
    // Load the audio manifest while the models are in flight.
    this.audio = new AudioSys();
    if (!P.has('shot') && !P.has('look')) this.audio.manifest();
    this.models = await new Models().load(window.__modelsUrl || new URL('models.pack', document.baseURI).href);
    this.progress(0.25);
    await nextFrame();

    const scene = (this.scene = new THREE.Scene());
    if (!P.has('shot')) this.audio.preload(); // (not for screenshots and simulations)
    scene.background = new THREE.Color(0x1c110b);
    scene.fog = new THREE.FogExp2(0x2b1a10, 0.0036);
    scene.environment = buildEnvironment(this.gfx.renderer, !P.has('oldset'));
    scene.environmentIntensity = 1.0;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.4, 420);
    this.progress(0.3);
    await nextFrame();

    this.lights = new LightRig(scene, this.quality.shadowSize);
    this.quality.onChange = (what) => {
      if (what === 'shadow') this.lights.setShadowSize(this.quality.shadowSize);
    };
    this.kitchen = buildKitchen({ shortcut: true });
    scene.add(this.kitchen.root);
    const M = this.kitchen.mood;
    if (M) {
      // the new look: the set brings its mood (sun, fill, haze, grade, how the characters' facets are painted)
      scene.background.set(M.bg);
      scene.fog.color.set(M.fog[0]);
      scene.fog.density = M.fog[1];
      scene.environmentIntensity = M.envK;
      SHADE.envDiffuse.value = M.envDiffuse;
      SET.key.value = M.setKey;
      this.lights.setMood(M);
      for (const k in M.facet) FACET_LOOK[k].value = M.facet[k];
      Object.assign(this.gfx.look, M.grade);
      if (this.debug) console.log('SET ' + JSON.stringify(this.kitchen.stats));
    }
    this.progress(0.6);
    await nextFrame();

    this.particles = new Particles(800);
    this.particles.scale = this.quality.particleScale;
    scene.add(this.particles.mesh);
    this.ambient = new Ambient(scene, this.kitchen.fx, this.particles, this.lights);
    this.input = new Input(document.body);

    this.focus = new THREE.Vector3(0, 0, -40);
    this.progress(0.8);
    await nextFrame();
    this.game = new KitchenRun(this);
    this.progress(0.95);
    await nextFrame();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.resize();
  }

  resize() {
    this.quality.resize();
    const a = window.innerWidth / window.innerHeight;
    this.camera.aspect = a;
    this.camera.updateProjectionMatrix();
    if (this.game?.paused) this.frame(0);
  }
  frame(dtReal) {
    let dt = dtReal;
    if (this.game) dt = this.game.update(dtReal) ?? 0;
    this.ambient.update(dt, this.camera.position);
    this.particles.update(dt);
    this.lights.update(this.focus, dt);
    this.camera.updateMatrixWorld();
    updateCharUniforms(
      this.camera,
      this.lights.dir,
      this.lights.key.color,
      this.lights.key.intensity * 0.45,
      this.gfx.time,
    );
    this.gfx.render(this.scene, this.camera, this.game?.paused ? 0 : dtReal); // (paused: nothing moves, not even the rain in the grade)
  }

  async start() {
    await this.init();
    this.frame(1 / 60);
    this.progress(1);
    const boot = document.getElementById('boot');
    boot.style.opacity = '0';
    boot.style.pointerEvents = 'none';
    setTimeout(() => boot.remove(), 550);
    window.__ready = true;
    if (this.params.has('shot')) return;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.max(0, Math.min(0.07, (now - last) * 0.001));
      last = now;
      if (!this.game.paused && !document.hidden) {
        this.quality.tick(dt);
        this.frame(dt);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
const app = (window.__app = new CodexApp());
app.start().catch((e) => {
  console.error(e);
  document.querySelector('#boot>div').textContent = 'לא הצלחנו לטעון את המטבח. נסו לרענן בדפדפן שתומך ב־WebGL 2';
});
