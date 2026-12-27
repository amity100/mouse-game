// Living details of the set: burner flames, light shafts, steam, the odd flambé flare.
import * as THREE from 'three';
import { P } from '../engine/particles.js';
import { HAZE } from '../engine/gfx.js';
import { WET } from '../look/facet.js';

export class Ambient {
  constructor(scene, fx, particles, lights) {
    this.fx = fx; this.ps = particles; this.lights = lights;
    this.time = 0;
    // warm kitchen haze: distance melts into a golden-brown glow instead of going black, so the lamps bloom
    const M = this.mood = fx.mood || null; this.scene = scene;                   // the new look brings its own haze: warm in the kitchen, cool and thicker in the corridor
    if (M) { this.fogA = new THREE.Color(M.fog[0]); this.fogB = new THREE.Color(M.fogCorr[0]); scene.fog.color.copy(this.fogA); scene.fog.density = M.fog[1]; this.wetT = 0; this.dustAcc = 0; WET.gain.value = M.wet; }
    else if (scene.fog && scene.fog.isFogExp2) { scene.fog.color.setRGB(0.15, 0.115, 0.09); scene.fog.density = 0.0034; }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();

    // --- flames ---
    const fg = new THREE.CylinderGeometry(0.04, 0.3, 1, 7, 3, true); fg.translate(0, 0.5, 0);
    this.flameMat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: /* glsl */`
        uniform float time; varying float vH; varying float vSeed;
        void main(){
          vH = position.y; vec3 p = position;
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vSeed = fract(ip.x * 0.37 + ip.z * 0.71);
          p.x += (sin(time * 13.0 + vSeed * 40.0 + p.y * 5.0) * 0.10 + sin(time * 23.0 + vSeed * 17.0) * 0.05) * p.y;
          p.z += cos(time * 17.0 + vSeed * 29.0 + p.y * 4.0) * 0.08 * p.y;
          p.y *= 1.0 + 0.25 * sin(time * 19.0 + vSeed * 60.0);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float time; varying float vH; varying float vSeed;
        void main(){
          vec3 c = mix(vec3(0.25, 0.6, 3.2), vec3(5.5, 2.3, 0.35), smoothstep(0.05, 0.5, vH));
          float a = pow(1.0 - vH, 1.3) * (0.75 + 0.25 * sin(time * 31.0 + vSeed * 50.0 + vH * 12.0));
          gl_FragColor = vec4(c * a, 1.0);
        }`,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, transparent: true,
    });
    const fl = fx.flames;
    if (fl.length) {
      const im = new THREE.InstancedMesh(fg, this.flameMat, fl.length);
      fl.forEach((f, i) => { m4.compose(p.set(f.x, f.y, f.z), q.identity(), s.set(f.s, f.s * 1.5, f.s)); im.setMatrixAt(i, m4); });
      im.frustumCulled = false; im.renderOrder = 20; scene.add(im);
    }

    // --- light shafts ---
    const sg = new THREE.CylinderGeometry(0.08, 1, 1, 22, 1, true); sg.translate(0, -0.5, 0);
    this.shaftMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */`
        varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){
          vH = -position.y; vC = instanceColor;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){
          float f = abs(dot(normalize(vN), normalize(vV)));
          float a = f * f * mix(1.0, 0.12, vH) * smoothstep(0.0, 0.05, vH);
          gl_FragColor = vec4(vC * a, 1.0);
        }`,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, transparent: true,
    });
    const sh = fx.shafts;
    if (sh.length) {
      const im = new THREE.InstancedMesh(sg, this.shaftMat, sh.length);
      const c = new THREE.Color();
      sh.forEach((f, i) => {
        m4.compose(p.set(f.x, f.y, f.z), q.identity(), s.set(f.r * (f.sx || 1), f.h, f.r)); im.setMatrixAt(i, m4);
        im.setColorAt(i, c.setRGB(f.color[0] * f.a * 0.8, (f.color[1] * 0.75 + 0.2) * f.a * 0.8, (f.color[2] * 0.6 + 0.26) * f.a * 0.8));      // dusty gold, not orange
      });
      im.frustumCulled = false; im.renderOrder = 19; scene.add(im);
    }

    // the set's practicals: pulled towards warm white and kept modest, so that only bulbs and flames clip
    const white = new THREE.Color(1, 0.93, 0.84), PK = 0.5;
    for (const pr of fx.practicals) lights.practicals.push({ x: pr.x, y: pr.y, z: pr.z, color: new THREE.Color(pr.color).lerp(white, pr.keep ? 0 : 0.68), intensity: pr.intensity * (pr.keep ? 1 : PK), flicker: pr.flicker ?? 0.1, seed: Math.random() * 100, flare: pr.flare, base: pr.intensity * (pr.keep ? 1 : PK), next: 1 + Math.random() * 5, group: pr.group });
    this.steamAcc = fx.steam.map(() => Math.random());
    // the kitchen's small dressing is one big merged set that can never be frustum-culled: switch it off while the camera is deep in the corridor
    this.dress = fx.hide || ['trattoria', 'trattoriaSmall', 'trattoriaLeaves', 'trattoriaAtlas'].map((n) => scene.getObjectByName(n)).filter(Boolean);
    this.dressOn = true;
  }

  /** can the lens see the arched door to the back corridor? (Without the corridor behind it one sees the painted town through it) */
  door() {
    const c = this.camera; if (!c) return true; const D = this._door || (this._door = { f: new THREE.Frustum(), m: new THREE.Matrix4(), b: new THREE.Box3(new THREE.Vector3(54.5, 0, 23), new THREE.Vector3(69.5, 32, 25)) });
    c.updateMatrixWorld(); return D.f.setFromProjectionMatrix(D.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)).intersectsBox(D.b);
  }

  update(dt, cam) {
    this.time += dt;
    this.flameMat.uniforms.time.value = this.time;
    const on = !(cam.z > 72); if (on !== this.dressOn) { this.dressOn = on; for (const m of this.dress) m.visible = on; }
    const ps = this.ps, k = ps.scale, M = this.mood;
    if (M) {
      const far = cam.z > 22 || this.door(); if (far !== this.farOn) { this.farOn = far; for (const m of this.fx.hideFar) m.visible = far; }
      const fx = this.fx, c = Math.min(1, Math.max(0, (cam.z - 28) / 30));
      fx.rays.mat.uniforms.time.value = this.time; fx.fire.mat.uniforms.time.value = this.time; fx.vapour.mat.uniforms.time.value = this.time; fx.embers.material.color.setScalar(0.94 + 0.1 * Math.sin(this.time * 7.3) * Math.sin(this.time * 3.1 + 1) + 0.05 * Math.sin(this.time * 17));      // (the bricks behind the fire flicker with it)
      this.scene.fog.color.lerpColors(this.fogA, this.fogB, c); this.scene.fog.density = M.fog[1] + (M.fogCorr[1] - M.fog[1]) * c;
      if (M.haze) { const [d, w, h] = M.haze; HAZE.dir.set(d); HAZE.dir[3] = w; for (let i = 0; i < 3; i++) HAZE.col[i] = h[i] * (1 - c * (M.hazeCorr ?? 1)); } else HAZE.col.fill(0);
      // dust motes drifting in the light round the camera
      this.dustAcc += dt * 9 * k;
      while (this.dustAcc > 1) {
        this.dustAcc--;
        ps.emit({ x: cam.x + (Math.random() - 0.5) * 56, y: 1 + Math.random() * 26, z: cam.z + (Math.random() - 0.5) * 56, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.3) * 0.4, vz: (Math.random() - 0.5) * 0.5,
          life: 5 + Math.random() * 5, size: [0.1 + Math.random() * 0.2, 0.1], color: c > 0.5 ? [0.7, 0.66, 1.0] : [1.3, 0.85, 0.42], alpha: 0.45 + Math.random() * 0.4, add: 1, tex: P.GLOW, fadeIn: 0.3 });
      }
    }
    // steam (only near the camera)
    const st = this.fx.steam;
    for (let i = 0; i < st.length; i++) {
      const e = st[i];
      const d2 = (e.x - cam.x) ** 2 + (e.z - cam.z) ** 2;
      if (d2 > 95 * 95) continue;
      this.steamAcc[i] += dt * e.rate * k;
      while (this.steamAcc[i] > 1) {
        this.steamAcc[i] -= 1;
        ps.emit({
          x: e.x + (Math.random() - 0.5) * e.size * 0.5, y: e.y, z: e.z + (Math.random() - 0.5) * e.size * 0.5,
          vx: (Math.random() - 0.5) * 0.8, vy: 2.2 + Math.random() * 1.8, vz: (Math.random() - 0.5) * 0.8 + 0.3,
          life: (e.big ? 5 : 2.4) + Math.random() * (e.big ? 4 : 1.4), size: [e.size * 0.7, e.size * (e.big ? 2.2 : 3.2)], spin: (Math.random() - 0.5) * 0.8,
          color: M ? [0.95, 0.74, 0.58] : [1.0, 0.9, 0.76], color2: M ? [0.8, 0.64, 0.56] : [0.85, 0.78, 0.7], alpha: M ? 0.15 : 0.13, add: M ? 0.16 : 0, tex: Math.random() < 0.5 ? P.SMOKE : P.PUFF, drag: 0.25, fadeIn: 0.25,
        });
      }
    }
    // flambé flare-ups
    for (const pr of this.lights.practicals) {
      if (!pr.flare) continue;
      pr.next -= dt;
      pr.intensity = pr.base * (0.25 + 2.2 * Math.max(0, pr.burn || 0));
      if (pr.burn > 0) {
        pr.burn -= dt * 1.1;
        const n = Math.round(3 * k);
        for (let j = 0; j < n; j++) ps.emit({
          x: pr.x + (Math.random() - 0.5) * 1.6, y: pr.y - 2.4, z: pr.z - 3 + (Math.random() - 0.5) * 1.6,
          vx: (Math.random() - 0.5) * 1.5, vy: 5 + Math.random() * 6, vz: (Math.random() - 0.5) * 1.5,
          life: 0.35 + Math.random() * 0.3, size: [1.6, 0.4], color: [6, 2.6, 0.5], color2: [3, 0.5, 0.05], alpha: 0.8, add: 1, tex: P.GLOW, drag: 0.5,
        });
      }
      if (pr.next <= 0) { pr.next = 3.5 + Math.random() * 6; pr.burn = 1; }
    }
  }
}
