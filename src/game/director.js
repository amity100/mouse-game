// The camera operator. The script tells it what shot it wants each frame; the operator adds everything a real one would:
// weight and follow-through, a hand-held drift that breathes, a lean into the turns, a flinch on impacts, the occasional
// glance at a threat, and the dolly-zoom for the big scares.
import * as THREE from 'three';
import { damp, dampAngle, noise1, smoother, smooth, lerp, clamp } from '../engine/util.js';

const _m = new THREE.Matrix4(), _iv = new THREE.Matrix4(), _hp = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export const CLOSER = 0.8; const D2R = Math.PI / 180;
/** the chase on a computer's screen: how much farther back, how low (a share of the phone's height, between min and max over his floor), and how far down the picture he runs */
const BODY = [['hips', 3.9], ['chest', 4.2], ['head', 3.4], ['kneeL', 2.6], ['kneeR', 2.6], ['ankleL', 2.4], ['ankleR', 2.4], ['elL', 2.0], ['elR', 2.0]], _bp = new THREE.Vector3();
export const WIDE = { back: -0.31, k: 0.62, min: 2.7, max: 4.0, foot: 0.75 };
{ const w = typeof location !== 'undefined' && new URLSearchParams(location.search).get('wide'); if (w) { const [b, k, mn, mx, f] = w.split(',').map(Number); Object.assign(WIDE, { back: b, k, min: mn, max: mx, foot: f }); } }
export const RIG_DEFAULT = { dist: 6.4, height: 3.2, ahead: 5.5, lookY: 1.5, yaw: 0, side: 0, fovH: 40, follow: 0.6, followY: 0.35, roll: 0, lag: 9, vmax: 72 };

export class Director {
  constructor(app) {
    this.app = app; this.cam = app.camera;
    this.pos = new THREE.Vector3(); this.tgt = new THREE.Vector3(); this.fovH = 46; this.roll = 0;
    this.wantPos = new THREE.Vector3(); this.wantTgt = new THREE.Vector3(); this.wantFov = 46; this.wantRoll = 0;
    this.fromPos = new THREE.Vector3(); this.fromTgt = new THREE.Vector3(); this.fromFov = 46; this.fromRoll = 0;
    this.blendT = 1; this.blendDur = 0; this.doCut = true;
    this.trauma = 0; this.time = Math.random() * 50; this.heading = 0; this.headingInit = false;
    this.kick = 0;               // fov punch
    this.right = new THREE.Vector3(1, 0, 0);
    this.hand = 1; this.handWant = 1;                 // how hand-held the shot is (0 = locked off, 1 = shoulder rig, 2 = running with it)
    this.rollK = 0; this.rollV = 0;                   // roll knocked by impacts (a damped spring)
    this.dipK = 0; this.dipV = 0;                     // the whole camera dips on a heavy landing
    this.latX = 0; this.latV = 0;                     // lane follow with a touch of overshoot
    this.vt = 1; this.vDur = 1; this.vAmt = 0;        // dolly-zoom
    this.gt = 1; this.gDur = 1; this.gStr = 0; this.gZoom = 0; this.gPt = new THREE.Vector3(); this.glanceK = 0;      // glance at a threat
  }
  cut() { this.doCut = true; this.headingInit = false; }
  /** ease from wherever the camera is now into the shots that follow */
  blend(dur = 0.6) { this.fromPos.copy(this.pos); this.fromTgt.copy(this.tgt); this.fromFov = this.fovH; this.fromRoll = this.roll; this.blendT = 0; this.blendDur = dur; }
  shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }
  punch(amount = 4) { this.kick = Math.max(this.kick, amount); }
  /** something heavy just landed: shake + a punch-in + the horizon gets knocked (side: -1 / +1) + the camera dips */
  impact(strength = 0.5, side = 0, dip = 0) {
    this.shake(strength); this.punch(strength * 5);
    this.rollV += (side || (Math.random() < 0.5 ? -1 : 1)) * strength * 0.9; this.dipV -= dip * 9;
  }
  /** dolly-zoom: the lens widens by `amount` degrees while the camera pushes in to hold the subject's size */
  vertigo(amount = 12, dur = 0.9) { this.vt = 0; this.vDur = dur; this.vAmt = amount; }
  /** a quick look at something (whip towards it, hold, come back). strength 0..1 = how far the aim swings */
  glance(x, y, z, dur = 0.55, strength = 0.5, zoom = 5) { this.gPt.set(x, y, z); this.gt = 0; this.gDur = dur; this.gStr = strength; this.gZoom = zoom; }
  /** set how hand-held the following shots feel */
  held(k) { this.handWant = k; }

  /** authored shot */
  free(px, py, pz, tx, ty, tz, fovH = 46, roll = 0, vmax = 72) {
    // (vmax = the tallest vertical field of view the lens may open to: a portrait frame needs ~90 for a true wide angle)
    this.wantPos.set(px, py, pz); this.wantTgt.set(tx, ty, tz); this.wantFov = fovH; this.wantRoll = roll; this.lag = 0; this.wantVmax = vmax; this.chase = false; this.rigged = false; this.lim = 0.52;
  }
  /** chase rig around a path frame f ({x,y,z,fx,fz,rx,rz,heading}); px/py = the mouse's lane offset and jump height.
   *  k.turn (optional) = how far the path bends just ahead: the operator leads the turn and banks into it. */
  rig(f, px, py, k, dt) {
    const turn = k.turn || 0, yawTarget = f.heading + turn * 0.38;
    if (!this.headingInit) { this.heading = yawTarget; this.headingInit = true; this.latX = px; this.latV = 0; }
    else this.heading = dampAngle(this.heading, yawTarget, 5.5, dt);
    // the lane change arrives a beat late and overshoots a little, like a real pan
    { const n = dt > 0.02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { this.latV += ((px - this.latX) * 150 - this.latV * 17) * h; this.latX += this.latV * h; } }
    const lx = this.latX;
    const h = this.heading + k.yaw, sx = Math.sin(h), cx = Math.cos(h);
    // base point: path centre + a share of the lane offset
    const bx = f.x + f.rx * lx * k.follow, bz = f.z + f.rz * lx * k.follow, by = f.y + py * k.followY;
    const rxh = -cx, rzh = sx;                       // camera-right for heading h
    const D = k.dist * CLOSER, H = k.height * 0.64;          // tighter and LOW: the chase is shot from the mouse's own height, so the kitchen towers over him
    this.wantPos.set(bx - sx * D + rxh * k.side, by + H, bz - cx * D + rzh * k.side);
    this.wantTgt.set(bx + Math.sin(this.heading) * k.ahead * Math.cos(k.yaw), by + k.lookY + 0.38, bz + Math.cos(this.heading) * k.ahead * Math.cos(k.yaw));
    if (k.aim) { this.wantTgt.x += rxh * k.aim; this.wantTgt.z += rzh * k.aim; }          // (looks a little to one side: at somebody else who belongs in the picture)
    const facing = Math.cos(k.yaw) < 0 ? -1 : 1;
    this.lim = Math.max(0.52, k.lim || 0); this.wantFov = k.fovH + (this.cam.aspect > 1 ? 14 * (k.lift || 0) : 0);          // (a wide screen, the lens high over something: it opens, so that one still sees where he runs and not only the floor)
    this.wantRoll = k.roll - clamp(turn, -1, 1) * 0.05 * facing - clamp(this.latV * 0.0022, -0.03, 0.03) * facing; this.lag = k.lag; this.wantVmax = k.vmax;
    this.lift = k.lift || 0; k.lift = 0; this.handWant = 1.25; this.rigged = true; this.chase = Math.cos(k.yaw) > 0.5; (this.foot || (this.foot = new THREE.Vector3())).set(bx, f.y, bz);
  }
  /** a low lens would run through what he has just jumped or run round: how high above his floor it has to be here to pass over it (0: nothing in its way) */
  over(px, pz) {
    const g = this.app.game, c = g?.clip; if (!c?.path || !c.hazards || !this.foot) return 0;
    const ls = c.s - Math.hypot(px - this.foot.x, pz - this.foot.z), f = c.path.at(Math.max(0, ls), this._of || (this._of = {})), lx = (px - f.x) * f.rx + (pz - f.z) * f.rz; let y = 0;
    for (const h of c.hazards) {
      const z = ls - h.sHit; if (z < -16 || z > 14 || (!h.active && !h.lensBox) || !(h.bodies || h.lensBox)) continue;
      for (const b of h.lensBox ? [h.lensBox] : h.bodies((h.sHit - c.s) / (c.speed || 17))) {
        if (b.y1 > 8 || lx < b.x0 - 1.2 || lx > b.x1 + 1.2) continue;          // (over a man it cannot go)
        y = Math.max(y, (b.y1 + 1.2) * smooth((z - b.z0 + 8) / 6.5) * (1 - smooth((z - b.z1 - 1) / 6)));
      }
    }
    return y;
  }
  /** ... and a man who lies or kneels on the floor: how high (in the world) the lens has to be here to pass over him instead of through him */
  overMen(px, pz) {
    const g = this.app.game; let y = 0; if (!g?.people) return 0;
    for (const h of g.people) {
      if (!h.root.visible || !h.B?.hips || Math.hypot(h.root.position.x - px, h.root.position.z - pz) > 45) continue;
      const hy = h.B.hips.getWorldPosition(_bp).y - (this.foot?.y ?? 0), down = 1 - smooth((hy - 7) / 3); if (down <= 0 || hy < -4) continue;
      for (const [k, r] of BODY) { const b = h.B[k]; if (!b) continue; b.getWorldPosition(_bp); const d = Math.hypot(_bp.x - px, _bp.z - pz); if (d < r + 7) y = Math.max(y, (_bp.y + r + 0.9) * down * (1 - smooth((d - r) / 7))); }
    }
    return y;
  }
  update(dt, realDt = dt) {
    this.time += realDt;
    this.cutFrame = this.doCut;
    if (this.doCut) { this.pos.copy(this.wantPos); this.tgt.copy(this.wantTgt); this.fovH = this.wantFov; this.roll = this.wantRoll; this.doCut = false; this.blendT = 1; this.hand = this.handWant; this.gt = 1; this.vmax = this.wantVmax ?? 72; }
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
    this.hand = damp(this.hand, this.handWant, 3, realDt);
    // springs knocked by impacts
    { const h = Math.min(realDt, 0.033);
      this.rollV += (-this.rollK * 190 - this.rollV * 11) * h; this.rollK += this.rollV * h;
      this.dipV += (-this.dipK * 150 - this.dipV * 13) * h; this.dipK += this.dipV * h; }
    const sh = this.trauma * this.trauma, t = this.time, hk = this.hand;
    const c = this.cam;
    let px = this.pos.x, py = this.pos.y + this.dipK, pz = this.pos.z, tx = this.tgt.x, ty = this.tgt.y + this.dipK * 0.4, tz = this.tgt.z, fov = this.fovH;

    // a glance at a threat: the aim whips towards it, the lens tightens, then it comes back to the hero
    if (this.gt < 1) {
      this.gt = Math.min(1, this.gt + realDt / this.gDur);
      const u = this.gt, e = smooth(u / 0.24) * (1 - smooth((u - 0.62) / 0.38)), s = e * this.gStr;
      tx = lerp(tx, this.gPt.x, s); ty = lerp(ty, this.gPt.y, s); tz = lerp(tz, this.gPt.z, s); fov -= this.gZoom * e; this.glanceK = e;
    } else this.glanceK = 0;
    // dolly-zoom
    if (this.vt < 1) {
      this.vt = Math.min(1, this.vt + realDt / this.vDur);
      const u = this.vt, e = smooth(u / 0.45) * (1 - smooth((u - 0.72) / 0.28)), add = this.vAmt * e;
      const sc = Math.tan(fov * 0.5 * D2R) / Math.tan((fov + add) * 0.5 * D2R);
      px = tx + (px - tx) * sc; py = ty + (py - ty) * sc; pz = tz + (pz - tz) * sc; fov += add;
    }
    // hand-held: mostly the AIM wanders (a slow sway, a breath, a fine tremor), the body of the camera hardly moves;
    // scaled by the distance to the subject so the framing error is the same on a close-up and a wide
    const d = Math.hypot(tx - px, ty - py, tz - pz), a = 0.0052 * hk * d;
    const ax = (noise1(t * 0.43 + 1) + noise1(t * 1.55 + 11) * 0.42 + noise1(t * 5.9 + 21) * 0.1) * a;
    const ay = (noise1(t * 0.37 + 31) * 0.8 + noise1(t * 1.3 + 41) * 0.38 + noise1(t * 5.3 + 51) * 0.09) * a + Math.sin(t * 1.6) * 0.0011 * d * hk;
    const r = this.right;
    tx += r.x * ax; tz += r.z * ax; ty += ay;
    const hx = noise1(t * 0.7) * 0.05 * hk + noise1(t * 31 + 5) * sh * 0.55, hy = noise1(t * 0.6 + 9) * 0.04 * hk + noise1(t * 37 + 17) * sh * 0.5, hz = noise1(t * 0.5 + 60) * 0.04 * hk + noise1(t * 29 + 40) * sh * 0.35;
    // A WIDE SCREEN (a computer): the chase is shot lower and from a little farther back, and the lens looks ahead instead of down, so that the whole room stands over him: arches, lamps, people
    { const w = c.aspect > 1 ? smooth((c.aspect - 1) / 0.45) * (this.chase ? 1 : 0) : 0; this.wideK = this.cutFrame || this.wideK === undefined ? w : damp(this.wideK, w, 5, realDt);
      if (this.wideK > 1e-3) { const q = this.wideK, dx = px - tx, dz = pz - tz, l = Math.hypot(dx, dz) || 1, W = WIDE, b = W.back * Math.min(l, 12) * q; px += dx / l * b; pz += dz / l * b; const fy = this.foot?.y ?? 0; py = lerp(py, fy + clamp((py - fy) * W.k, Math.min(W.min, py - fy), lerp(W.max, Math.max(W.max, (py - fy) * 0.9), this.lift || 0)), q); py = Math.max(py, fy + this.over(px, pz) * q); const m = this.overMen(px, pz); this.menY = this.cutFrame || this.menY === undefined ? m : damp(this.menY, m, m > this.menY ? 14 : 5, realDt); fov += 16 * q * smooth((this.menY - fy - W.max) / 4); py = Math.max(py, this.menY * q); }          // (high over a man who lies there: it opens, and one still sees where he runs)
      else this.menY = 0; }      // (lift: where the scene takes the lens over something, it goes over it here too)
    if (this.wallZ !== undefined) pz = Math.max(pz, this.wallZ);          // (a wall behind him: the lens never goes back into it)
    c.position.set(px + hx, Math.max(0.35, py + hy), pz + hz);
    c.up.set(0, 1, 0);
    c.lookAt(tx, ty, tz);
    const roll = this.roll + this.rollK + noise1(t * 0.31 + 80) * 0.006 * hk + noise1(t * 23 + 70) * sh * 0.06;
    if (roll) c.rotateZ(roll);
    this.vmax = damp(this.vmax ?? 72, this.wantVmax ?? 72, 4, realDt);
    this.app.setFov(fov + this.kick, this.vmax);
    c.updateMatrixWorld();
    // a wide screen cuts the picture off below: tip the lens down until the hero stands well inside the frame
    if (c.aspect > 1) {
      const h = this.app.game?.mouse?.root; let want = 0;
      if (h?.visible) { _hp.set(h.position.x, h.position.y + 0.9, h.position.z).applyMatrix4(_iv.copy(c.matrixWorld).invert()); if (_hp.z < -0.5 && Math.abs(_hp.x) < -_hp.z * Math.tan(c.fov * 0.5 * D2R) * c.aspect * 1.15) { const T = Math.tan(c.fov * 0.5 * D2R), y = _hp.y / -_hp.z, lim = -(this.lim || 0.52) * T; if (y < lim && y > -1.6) want = Math.atan(lim) - Math.atan(y); } }
      { const hd = this.app.game?.mouse?.B?.head;      // (nor above: a close shot of him never cuts his head off)
        if (hd && h.visible) { hd.getWorldPosition(_hp); _hp.y += 0.62; _hp.applyMatrix4(_iv.copy(c.matrixWorld).invert()); const T = Math.tan(c.fov * 0.5 * D2R); if (_hp.z < -1 && _hp.z > -9 && Math.abs(_hp.x) < -_hp.z * T * c.aspect) { const y = _hp.y / -_hp.z, lim = 0.84 * T; if (y > lim && y < 1.4) want = Math.atan(lim) - Math.atan(y); } } }
      if (this.wideK > 0.01 && this.foot) {      // (look up as far as his place on the floor stays well inside the picture)
        _hp.set(this.foot.x, this.foot.y + 0.9, this.foot.z).applyMatrix4(_iv.copy(c.matrixWorld).invert()); if (_hp.z < -0.5) { const T = Math.tan(c.fov * 0.5 * D2R), y = _hp.y / -_hp.z, a = Math.atan(-WIDE.foot * T) - Math.atan(y); want = lerp(want, clamp(a, -0.45, 0.6), this.wideK); } }
      this.tip = this.cutFrame || this.tip === undefined ? want : damp(this.tip, want, 9, realDt); if (Math.abs(this.tip) > 1e-3) { c.rotateX(-this.tip); c.updateMatrixWorld(); }
      this.panX = this.panY = 0;
    } else {
      // an upright screen is narrow: turn the lens until the hero - all of him, the nearer the larger he is - stands inside the frame (a chase only: an authored shot is framed as it is meant)
      const h = this.app.game?.mouse?.root; let wx = 0, wy = 0; this.tip = 0;
      if (h?.visible && this.rigged) {
        _hp.set(h.position.x, h.position.y + 1.2, h.position.z).applyMatrix4(_iv.copy(c.matrixWorld).invert());
        if (_hp.z < -3) {
          const T = Math.tan(c.fov * 0.5 * D2R), X = T * c.aspect, x = _hp.x / -_hp.z, y = _hp.y / -_hp.z, lx = Math.max(0.3 * X, 0.94 * X + 2.1 / _hp.z), ly = -0.66 * T;
          if (Math.abs(x) > lx) wx = (Math.atan(Math.abs(x)) - Math.atan(lx)) * Math.sign(x) * (1 - smooth((Math.abs(x) / X - 1.7) / 0.6));
          if (y < ly) wy = (Math.atan(ly) - Math.atan(y)) * (1 - smooth((-y / T - 1.5) / 0.6));
        }
      }
      const q = this.cutFrame || this.panX === undefined; this.panX = q ? wx : damp(this.panX, wx, 11, realDt); this.panY = q ? wy : damp(this.panY, wy, 11, realDt);
      if (Math.abs(this.panX) > 1e-3) { c.rotateOnWorldAxis(_up, -this.panX); c.updateMatrixWorld(); } if (this.panY > 1e-3) { c.rotateX(-this.panY); c.updateMatrixWorld(); }
    }
    _m.extractRotation(c.matrixWorld); this.right.set(1, 0, 0).applyMatrix4(_m);
  }
}
