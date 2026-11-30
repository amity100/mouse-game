// The camera operator. The script tells it what shot it wants each frame; it adds weight, follow-through and shake.
import * as THREE from 'three';
import { damp, dampAngle, noise1, smoother, lerp, clamp } from '../engine/util.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4();
const CLOSER = 0.86;
export const RIG_DEFAULT = { dist: 6.4, height: 3.2, ahead: 5.5, lookY: 1.5, yaw: 0, side: 0, fovH: 40, follow: 0.6, followY: 0.35, roll: 0, lag: 9, vmax: 72 };

export class Director {
  constructor(app) {
    this.app = app; this.cam = app.camera;
    this.pos = new THREE.Vector3(); this.tgt = new THREE.Vector3(); this.fovH = 46; this.roll = 0;
    this.wantPos = new THREE.Vector3(); this.wantTgt = new THREE.Vector3(); this.wantFov = 46; this.wantRoll = 0;
    this.fromPos = new THREE.Vector3(); this.fromTgt = new THREE.Vector3(); this.fromFov = 46; this.fromRoll = 0;
    this.blendT = 1; this.blendDur = 0; this.doCut = true;
    this.trauma = 0; this.time = 0; this.heading = 0; this.headingInit = false;
    this.kick = 0;               // fov punch
    this.right = new THREE.Vector3(1, 0, 0);
  }
  cut() { this.doCut = true; this.headingInit = false; }
  /** ease from wherever the camera is now into the shots that follow */
  blend(dur = 0.6) { this.fromPos.copy(this.pos); this.fromTgt.copy(this.tgt); this.fromFov = this.fovH; this.fromRoll = this.roll; this.blendT = 0; this.blendDur = dur; }
  shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }
  punch(amount = 4) { this.kick = Math.max(this.kick, amount); }

  /** authored shot */
  free(px, py, pz, tx, ty, tz, fovH = 46, roll = 0) {
    this.wantPos.set(px, py, pz); this.wantTgt.set(tx, ty, tz); this.wantFov = fovH; this.wantRoll = roll; this.lag = 0; this.wantVmax = 72;
  }
  /** chase rig around a path frame f ({x,y,z,fx,fz,rx,rz,heading}); px/py = the mouse's lane offset and jump height */
  rig(f, px, py, k, dt) {
    const yawTarget = f.heading;
    if (!this.headingInit) { this.heading = yawTarget; this.headingInit = true; } else this.heading = dampAngle(this.heading, yawTarget, 5.5, dt);
    const h = this.heading + k.yaw, sx = Math.sin(h), cx = Math.cos(h);
    // base point: path centre + a share of the lane offset
    const bx = f.x + f.rx * px * k.follow, bz = f.z + f.rz * px * k.follow, by = f.y + py * k.followY;
    const rxh = -cx, rzh = sx;                       // camera-right for heading h
    const D = k.dist * CLOSER, H = k.height * (0.5 + 0.5 * CLOSER);          // the whole chase is shot a little tighter, so the hero reads on a phone
    this.wantPos.set(bx - sx * D + rxh * k.side, by + H, bz - cx * D + rzh * k.side);
    this.wantTgt.set(bx + Math.sin(this.heading) * k.ahead * Math.cos(k.yaw), by + k.lookY, bz + Math.cos(this.heading) * k.ahead * Math.cos(k.yaw));
    this.wantFov = k.fovH; this.wantRoll = k.roll; this.lag = k.lag; this.wantVmax = k.vmax;
  }
  update(dt, realDt = dt) {
    this.time += realDt;
    this.cutFrame = this.doCut;
    if (this.doCut) { this.pos.copy(this.wantPos); this.tgt.copy(this.wantTgt); this.fovH = this.wantFov; this.roll = this.wantRoll; this.doCut = false; this.blendT = 1; }
    else if (this.blendT < 1) {
      this.blendT = Math.min(1, this.blendT + realDt / Math.max(1e-3, this.blendDur));
      const e = smoother(this.blendT);
      this.pos.lerpVectors(this.fromPos, this.wantPos, e); this.tgt.lerpVectors(this.fromTgt, this.wantTgt, e);
      this.fovH = lerp(this.fromFov, this.wantFov, e); this.roll = lerp(this.fromRoll, this.wantRoll, e);
    } else if (this.lag > 0) {
      const l = this.lag;
      this.pos.x = damp(this.pos.x, this.wantPos.x, l, dt); this.pos.y = damp(this.pos.y, this.wantPos.y, l * 0.8, dt); this.pos.z = damp(this.pos.z, this.wantPos.z, l, dt);
      this.tgt.x = damp(this.tgt.x, this.wantTgt.x, l * 1.3, dt); this.tgt.y = damp(this.tgt.y, this.wantTgt.y, l, dt); this.tgt.z = damp(this.tgt.z, this.wantTgt.z, l * 1.3, dt);
      this.fovH = damp(this.fovH, this.wantFov, 4, dt); this.roll = damp(this.roll, this.wantRoll, 5, dt);
    } else { this.pos.copy(this.wantPos); this.tgt.copy(this.wantTgt); this.fovH = this.wantFov; this.roll = this.wantRoll; }

    this.trauma = Math.max(0, this.trauma - realDt * 1.6);
    this.kick = damp(this.kick, 0, 7, realDt);
    const sh = this.trauma * this.trauma, t = this.time;
    const c = this.cam;
    // a whisper of hand-held drift always, plus real shake on impacts
    const hx = noise1(t * 0.7) * 0.05 + noise1(t * 31 + 5) * sh * 0.55, hy = noise1(t * 0.6 + 9) * 0.04 + noise1(t * 37 + 17) * sh * 0.5, hz = noise1(t * 29 + 40) * sh * 0.35;
    c.position.set(this.pos.x + hx, Math.max(0.35, this.pos.y + hy), this.pos.z + hz);
    c.up.set(0, 1, 0);
    c.lookAt(this.tgt.x, this.tgt.y, this.tgt.z);
    const roll = this.roll + noise1(t * 23 + 70) * sh * 0.06;
    if (roll) c.rotateZ(roll);
    this.vmax = damp(this.vmax ?? 72, this.wantVmax ?? 72, 4, realDt);
    this.app.setFov(this.fovH + this.kick, this.vmax);
    c.updateMatrixWorld();
    _m.extractRotation(c.matrixWorld); this.right.set(1, 0, 0).applyMatrix4(_m);
  }
}
