import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { L } from '../world/layout.js';
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _e = new THREE.Euler();

// ---------------------------------------------------------------- cheese crumbs
/** a four-point star, drawn once: the tiny glint on a crumb */
function glintTex() {
  const s = 64,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d'),
    d = x.createImageData(s, s);
  for (let j = 0; j < s; j++)
    for (let i = 0; i < s; i++) {
      const u = Math.abs(i - s / 2 + 0.5) / (s / 2),
        v = Math.abs(j - s / 2 + 0.5) / (s / 2),
        r = Math.hypot(u, v),
        a = Math.max(
          Math.exp(-r * r * 260),
          Math.exp(-v * v * 900) * (1 - u) ** 5 * 0.6,
          Math.exp(-u * u * 900) * (1 - v) ** 5 * 0.6,
        ),
        k = (j * s + i) * 4;
      d.data[k] = d.data[k + 1] = d.data[k + 2] = 255;
      d.data[k + 3] = Math.min(1, a) * 255;
    }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
// Small pale wedges and crumbs LYING on the table / floor where the route runs (the ones along a jump hang in its arc, barely
// turning), each with a tiny glint that winks now and then. No spinning, bobbing coins.
export class Pickups {
  constructor(scene, fx, max = 460) {
    const fb = new FacetBuilder();
    PR.cheeseCrumb(fb);
    const g = fb.build();
    const pb = g.attributes.aPbr.array;
    for (let i = 2; i < pb.length; i += 3) pb[i] = 0.3; // a little self-light: a crumb is found even in a dark aisle
    this.mesh = new THREE.InstancedMesh(g, VFACET, max);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.glint = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: glintTex(),
        color: 0xfff0c8,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      max,
    );
    this.glint.count = 0;
    this.glint.frustumCulled = false;
    this.glint.renderOrder = 4;
    scene.add(this.mesh, this.glint);
    this.items = [];
    this.fx = fx;
    this.time = 0;
    this.max = max;
    this.camera = null;
  }
  add(clip, s, lane, y = 0.95, big = false) {
    if (this.items.length >= this.max) return;
    const f = clip.path.at(s, this._f || (this._f = {}));
    this.items.push({
      clip,
      s,
      lane,
      y: f.y + y,
      gy: f.y,
      x: f.x + f.rx * lane * L.lane,
      z: f.z + f.rz * lane * L.lane,
      big,
      taken: false,
      seed: this.items.length * 0.7,
    });
  }
  restoreAll() {
    for (const i of this.items) i.taken = false;
  }
  collect(clip, s, px, py) {
    let got = 0;
    for (const i of this.items) {
      if (i.taken || i.clip !== clip) continue;
      const ds = i.s - s;
      if (ds > 1.1 || ds < -1.1) continue;
      if (Math.abs(i.lane * L.lane - px) > 0.66 * L.lane) continue;
      const base = clip.frame.y;
      if (Math.abs(i.y - (base + py + 0.9)) > 1.7) continue;
      i.taken = true;
      got += i.big ? 5 : 1;
      this.fx.glint(i.x, i.y, i.z, i.big ? 8 : 3); // (a few small glints where the crumb was: no glow, the hero must not change colour)
    }
    return got;
  }
  update(dt, focus, clip, s) {
    this.time += dt;
    const t = this.time,
      cq = this.camera ? this.camera.quaternion : null;
    let n = 0;
    for (let k = 0; k < this.items.length; k++) {
      const i = this.items[k];
      if (i.taken || (i.x - focus.x) ** 2 + (i.z - focus.z) ** 2 > 70 * 70) continue;
      if (this.hide && this.hide(i, clip)) continue; // (the lap: the crumbs of the run that follows lie on its first strides - not yet)
      const behind = clip === i.clip ? Math.max(0, Math.min(1, (i.s - s + 3.2) / 1.6)) : 1;
      if (behind <= 0) continue;
      const air = i.y - i.gy > 1.2,
        py = air ? i.y - 0.25 : i.gy + 0.03,
        lensK = this.camera
          ? Math.max(
              0,
              Math.min(
                1,
                (Math.hypot(i.x - this.camera.position.x, py - this.camera.position.y, i.z - this.camera.position.z) -
                  3.5) /
                  3,
              ),
            )
          : 1,
        sc = (i.big ? 2.3 : 1.4) * behind * lensK; // (lensK: a wedge never swells into the lens - a shot that looks back at him runs over the ones ahead of him)
      if (lensK <= 0) continue;
      if (air) _e.set(0.35, i.seed * 2.4 + t * 0.5, 0.2);
      else _e.set(0, i.seed * 2.4, 0);
      _q.setFromEuler(_e);
      _p.set(i.x, py, i.z);
      _s.setScalar(sc);
      _m.compose(_p, _q, _s);
      this.mesh.setMatrixAt(n, _m);
      // the glint: a small star over the wedge, flaring up for a moment every couple of seconds
      const cd = this.camera
        ? Math.hypot(i.x - this.camera.position.x, py - this.camera.position.y, i.z - this.camera.position.z)
        : 0;
      const w = Math.max(0, Math.sin(t * 2.3 + i.seed * 5.1)),
        g = (0.3 + 0.8 * w ** 12) * sc * Math.max(0, Math.min(1, (36 - cd) / 12)); // (far crumbs: no star - a speck of light there only flickers)
      _p.y = py + 0.36 * sc;
      _s.setScalar(g);
      if (cq) _q.copy(cq);
      _m.compose(_p, _q, _s);
      this.glint.setMatrixAt(n++, _m);
    }
    this.mesh.count = n;
    this.glint.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.glint.instanceMatrix.needsUpdate = true;
  }
}
