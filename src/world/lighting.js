// Image-based lighting (painted, no HDRI download) + the movable light rig.
import * as THREE from 'three';

// A tiny "studio kitchen" that only exists to be reflected in steel, copper, glass and wet tiles.
export function buildEnvironment(renderer) {
  const s = new THREE.Scene();
  const flat = (w, h, rgb, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    s.add(m); return m;
  };
  const H = Math.PI / 2;
  // room shell: terracotta below, smoky timber above, cream plaster all round (kept fairly neutral, so that reflections do not tint everything orange)
  flat(120, 120, [0.22, 0.13, 0.09], [0, -22, 0], [-H, 0, 0]);
  flat(120, 120, [0.11, 0.085, 0.065], [0, 22, 0], [H, 0, 0]);
  flat(120, 44, [0.40, 0.34, 0.26], [0, 0, -60]);
  flat(120, 44, [0.38, 0.32, 0.24], [0, 0, 60], [0, Math.PI, 0]);
  flat(120, 44, [0.34, 0.30, 0.24], [-60, 0, 0], [0, H, 0]);
  flat(120, 44, [0.36, 0.30, 0.23], [60, 0, 0], [0, -H, 0]);
  // beams across the ceiling
  for (let i = -3; i <= 3; i++) flat(5, 120, [0.045, 0.03, 0.02], [i * 17 + 8, 21.6, 0], [H, 0, 0]);
  // warm hanging lamps: small and bright, so the wet tiles get crisp highlights, but a soft gold rather than orange
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++)
    flat(7, 7, [8.5, 6.6, 4.0], [i * 22, 21.2, j * 30], [H, 0, 0]);
  // wall lanterns
  for (const zz of [-34, 0, 34]) { flat(4, 5, [5, 3.4, 1.7], [-59.4, 2, zz], [0, H, 0]); flat(4, 5, [5, 3.4, 1.7], [59.4, 2, zz], [0, -H, 0]); }
  // tall arched windows with cool daylight (north-west, east and a high one in the west wall), the glowing dining room through the pass, fire at the stoves
  const arch = (w, h, rgb, pos, rot) => { flat(w, h, rgb, pos, rot); const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide, toneMapped: false })); m.position.set(pos[0], pos[1] + h / 2, pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); s.add(m); };
  arch(14, 20, [4.4, 5.2, 6.2], [-40, 4, -59.5]);
  arch(15, 18, [4.2, 5.0, 6.0], [59.5, 6, -10], [0, -H, 0]);
  arch(10, 10, [3.6, 4.4, 5.4], [-59.5, 10, -16], [0, H, 0]);
  flat(52, 8, [4.2, 3.0, 1.7], [-8, 2, 59.5], [0, Math.PI, 0]);
  flat(30, 6, [5, 1.9, 0.5], [26, -8, -59.5]);
  flat(20, 5, [4.4, 1.6, 0.45], [-14, -8, -59.5]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt.texture;
}

const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();

export class LightRig {
  constructor(scene, shadowSize = 2048) {
    this.scene = scene;
    this.hemi = new THREE.HemisphereLight(0xf1e9de, 0x5e4a3a, 0.5);      // soft, almost neutral room fill: whites stay white
    scene.add(this.hemi);

    const key = this.key = new THREE.DirectionalLight(0xfff0dc, 1.6);      // low golden light raking across the room (warm white, not orange)
    this.dir = new THREE.Vector3(-0.52, 0.86, 0.4).normalize();
    key.castShadow = true;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    this.extent = 58;
    const c = key.shadow.camera;
    c.left = -this.extent; c.right = this.extent; c.top = this.extent; c.bottom = -this.extent; c.near = 10; c.far = 260; c.updateProjectionMatrix();
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.12; key.shadow.radius = 2.2;
    scene.add(key, key.target);

    const rim = this.rim = new THREE.DirectionalLight(0xccdcf2, 1.0);      // cool-neutral daylight from the windows
    scene.add(rim, rim.target);

    // a few "roaming" warm practicals that hop to whichever fires / lamps are nearest to the action
    this.points = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.PointLight(0xff9a45, 0, 90, 1.8);
      p.userData = { cur: null, fade: 0 };
      scene.add(p); this.points.push(p);
    }
    this.practicals = [];   // {x,y,z,color,intensity,flicker}
    this.time = 0;
    this.rimDir = new THREE.Vector3(0.5, 0.55, -0.7).normalize();
  }
  setShadowSize(s) {
    this.key.shadow.mapSize.set(s, s);
    this.key.shadow.map?.dispose(); this.key.shadow.map = null;
  }
  addPractical(x, y, z, color = 0xff9a45, intensity = 500, flicker = 0.25) {
    this.practicals.push({ x, y, z, color: new THREE.Color(color), intensity, flicker, seed: Math.random() * 100 });
  }
  update(focus, dt) {
    this.time += dt;
    // keep the shadow frustum on the action, snapped to shadow texels so shadows never shimmer
    _f.copy(this.dir).negate();
    _r.crossVectors(_v.set(0, 1, 0), _f).normalize();
    _u.crossVectors(_f, _r).normalize();
    const texel = (this.extent * 2) / this.key.shadow.mapSize.x;
    const fx = Math.round(focus.dot(_r) / texel) * texel, fy = Math.round(focus.dot(_u) / texel) * texel, fz = focus.dot(_f);
    _v.set(0, 0, 0).addScaledVector(_r, fx).addScaledVector(_u, fy).addScaledVector(_f, fz);
    this.key.target.position.copy(_v);
    this.key.position.copy(_v).addScaledVector(this.dir, 130);
    this.key.target.updateMatrixWorld();
    this.rim.target.position.copy(focus);
    this.rim.position.copy(focus).addScaledVector(this.rimDir, 60);
    this.rim.target.updateMatrixWorld();

    // nearest practicals -> point lights (with smooth hand-over)
    const P = this.practicals;
    if (P.length) {
      for (const p of P) p.d = (p.x - focus.x) ** 2 + (p.y - focus.y) ** 2 * 0.3 + (p.z - focus.z) ** 2;
      const near = [...P].sort((a, b) => a.d - b.d).slice(0, this.points.length);
      for (const L of this.points) {
        const u = L.userData;
        if (u.cur && !near.includes(u.cur)) { u.fade -= dt * 3; if (u.fade <= 0) { u.cur = null; u.fade = 0; } }
        if (!u.cur) {
          const cand = near.find((n) => !this.points.some((q) => q.userData.cur === n));
          if (cand) { u.cur = cand; u.fade = 0; L.position.set(cand.x, cand.y, cand.z); L.color.copy(cand.color); }
        } else if (near.includes(u.cur)) u.fade = Math.min(1, u.fade + dt * 3);
        if (u.cur) {
          const fl = 1 + u.cur.flicker * (Math.sin(this.time * 17 + u.cur.seed) * 0.5 + Math.sin(this.time * 31.7 + u.cur.seed * 2) * 0.3 + Math.sin(this.time * 7.3 + u.cur.seed) * 0.2);
          L.intensity = u.cur.intensity * u.fade * fl;
        } else L.intensity = 0;
      }
    }
  }
}
