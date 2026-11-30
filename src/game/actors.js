// Performances: what each person in the kitchen does, moment to moment.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { HP, hPose, hCopy, hMix } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, dampAngle } from '../engine/util.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();

/** turn a person's head (and a little of the body) towards a world point; returns how far down he's looking 0..1 */
export function lookAt(h, target, strength = 1) {
  const r = h.root, dx = target.x - r.position.x, dz = target.z - r.position.z;
  const yaw = r.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
  const fwd = dx * fx + dz * fz, side = dx * fz - dz * fx;     // side > 0 = his left
  const dist = Math.hypot(fwd, side) + 0.01;
  const ang = clamp(Math.atan2(side, Math.max(0.5, fwd)), -1.2, 1.2) * strength;
  const eyeY = (h.HIP + 9 + 3) * h.opt.scale, down = clamp(Math.atan2(eyeY - target.y, dist), -0.3, 1.2) * strength;
  const p = h.pose;
  p.headY += ang * 0.6; p.twist += ang * 0.3; p.headP += down * 0.6; p.bend += down * 0.22; p.lookY -= down * 0.3;
  return down;
}

// --------------------------------------------------------------------- the chef
export class Chef {
  constructor(game) {
    this.game = game;
    const h = this.h = game.cast.chef();
    h.root.position.set(L.chef.x, 0, L.chef.z); h.root.rotation.y = -Math.PI / 2; game.scene.add(h.root);
    const b = new Builder(); PR.knife(b, { len: 3.2, handle: 1.6 });
    this.knife = b.mesh(VPBR); this.knife.castShadow = true;
    h.hold(-1, this.knife, [0.75, -1.5, 0.55], [0, 0, 0]);          // the fist closes round the handle, blade out past the thumb
    this.t = 0; this.mode = 'rage'; this.knives = []; this.sayT = 1.2;
    this.hand = new THREE.Vector3(L.chef.x - 5, 24, L.chef.z);
    this.script = null;                      // (pose, t) => void : cinematic override
    this.lines = ['MALEDETTO!', 'VIENI QUI!', 'IL MIO FORMAGGIO!', 'TI PRENDO!', 'FERMATI!'];
    this.li = 0;
  }
  source() { return this.hand.clone(); }
  headPos(out) { return this.h.headPos(out); }
  update(dt, speed, s) {
    this.t += dt;
    const h = this.h, p = h.pose, t = this.t, g = this.game, mouse = g.mouse.root.position;
    HP.stand(p, t);
    if (this.script) {
      this.script(p, t, dt); h.apply();
      if (this.ik) h.reach(1, this.ik, _w.set(h.root.position.x, 30, h.root.position.z + 12)); else h.ikOff(1);
      this.knife.visible = false; h.handPos(-1, this.hand); return;
    }
    h.ikOff(1);
    const near = clamp(1 - (Math.hypot(mouse.x - h.root.position.x, mouse.z - h.root.position.z) - 12) / 70);
    lookAt(h, mouse, 1);
    HP.shout(p, t, this.mode === 'rage' ? 1 : 0);
    p.bend += 0.1; p.y -= 0.3 + 0.2 * Math.abs(Math.sin(t * 9));
    // shaking fist
    p.aLp = 2.0 + 0.3 * Math.sin(t * 15); p.aLa = 0.55; p.aLe = 1.6 + 0.25 * Math.sin(t * 15 + 1); p.aLt = -0.2;
    // right arm: brandish, wind up, throw
    let tau = -9, any = false;
    for (const k of this.knives) {
      if (!k.active && s < k.sHit - k.lead) continue;
      const tt = k.flight - (k.sHit - s) / speed;              // seconds since release (negative = before)
      if (tt > -0.62 && tt < 0.7) { tau = tt; any = true; break; }
    }
    p.aRp = 0.9 + 0.2 * Math.sin(t * 7); p.aRa = 0.35; p.aRe = 1.3; p.aRt = 0;
    let showKnife = true;
    if (any) {
      // anticipation: he rocks back, the knife goes up behind his ear and the free hand comes up to sight down the table;
      // action: the whole body whips through; follow-through: the arm carries on down across him and he staggers a step before he recovers
      const fist = p.aLp, fistE = p.aLe, fistA = p.aLa;
      if (tau < 0) { const w = ease.outCubic((tau + 0.62) / 0.62), dip = Math.sin(clamp((tau + 0.62) / 0.25) * Math.PI) * 0.5; p.aRp = lerp(0.9, 3.25, w); p.aRe = lerp(1.3, 1.95, w); p.aRa = lerp(0.35, 0.2, w); p.twist += -0.55 * w; p.lean -= 0.14 * w + 0.05 * dip; p.turn -= 0.25 * w; p.y -= 0.9 * dip + 0.5 * w;
        p.aLp = lerp(fist, 1.5, w); p.aLe = lerp(fistE, 0.2, w); p.aLa = lerp(fistA, 0.12, w); p.headR = 0.1 * w; p.eye = 0.85; p.mouth *= 1 - 0.7 * w; }
      else if (tau < 0.15) { const k = tau / 0.15, e = ease.outQuad(k); p.aRp = lerp(3.25, 0.85, e); p.aRe = lerp(1.95, 0.12, e); p.twist += lerp(-0.55, 0.5, e); p.bend += 0.32 * e; p.turn += lerp(-0.25, 0.25, e); showKnife = false;
        p.aLp = lerp(1.5, 0.35, e); p.aLe = lerp(0.2, 1.0, e); p.aLa = lerp(0.12, 0.4, e); p.y -= 0.5 + 1.1 * e; p.lean += 0.12 * e; p.mouth = 1.1; p.eye = 1.25; }
      else { const k = smooth((tau - 0.15) / 0.55), ft = Math.sin(clamp((tau - 0.15) / 0.34) * Math.PI); p.aRp = lerp(0.85, 0.9, k) - 0.45 * ft; p.aRe = lerp(0.12, 1.3, k); p.aRa -= 0.3 * ft; p.twist += 0.5 * (1 - k) + 0.15 * ft; p.bend += 0.32 * (1 - k) + 0.1 * ft; p.turn += 0.25 * (1 - k); showKnife = k > 0.75;
        p.aLp = lerp(0.35, fist, k); p.aLe = lerp(1.0, fistE, k); p.aLa = lerp(0.4, fistA, k); p.y -= 1.6 * (1 - k); p.lean += 0.12 * (1 - k); }
    }
    this.knife.visible = showKnife;
    h.apply();
    h.handPos(-1, this.hand);
    // ranting in Italian
    this.sayT -= dt;
    if (this.sayT < 0 && near > 0.05 && this.mode === 'rage' && g.state === 'play' && s > 0) {
      this.sayT = 2.3 + Math.random() * 1.2;
      const hp = h.headPos(_v); g.say(this.lines[this.li++ % this.lines.length], hp.x - 3, hp.y + 7, hp.z, { life: 1.1, size: 0.75 + near * 0.35 });
      g.audio?.voice('chef', this.lines[(this.li - 1) % this.lines.length]);
    }
  }
}

// --------------------------------------------------------------------- cooks working the stoves
export class LineCook {
  constructor(game, kind, x, z, style = 'stir') {
    this.game = game; const h = this.h = game.cast[kind]();
    h.root.position.set(x, 0, z); h.root.rotation.y = Math.PI; game.scene.add(h.root);
    this.t = Math.random() * 10; this.style = style; this.seen = 0; this.said = false; this.base = Math.PI;
    if (style === 'stir') { const b = new Builder(); PR.ladle(b, 0, 0, 0, { s: 1.4 }); const m = b.mesh(VPBR); h.hold(-1, m, [0, -1.7, 0.9], [0.25, 0, 0]); }
    this.lines = ['MAMMA MIA!', 'UN TOPO!', 'AIUTO!', 'CHE SCHIFO!'];
  }
  update(dt) {
    this.t += dt; const h = this.h, p = h.pose, t = this.t, g = this.game, mouse = g.mouse.root.position;
    const d = Math.hypot(mouse.x - h.root.position.x, mouse.z - h.root.position.z);
    h.root.visible = d < 78;
    if (!h.root.visible) return;
    const alarmed = d < 34;
    this.seen = damp(this.seen, alarmed ? 1 : 0, 6, dt);
    HP.stand(p, t);
    if (this.style === 'stir') { p.aRp = 1.05 + 0.12 * Math.sin(t * 5); p.aRa = 0.25 + 0.14 * Math.cos(t * 5); p.aRe = 1.0; p.aLp = 0.5; p.aLe = 0.9; p.bend = 0.2; }
    else { const k = Math.max(0, Math.sin(t * 3.2)); p.aRp = 0.9 + 0.5 * k * k; p.aRe = 1.2 - 0.4 * k; p.aLp = 0.9 + 0.5 * k * k; p.aLe = 1.2 - 0.4 * k; p.bend = 0.15 - 0.1 * k; p.aLa = 0.1; p.aRa = 0.1; }
    // turn round and gawp at the mouse
    const k = this.seen;
    if (k > 0.01) {
      const dx = mouse.x - h.root.position.x, dz = mouse.z - h.root.position.z, want = Math.atan2(dx, dz);
      let dy = want - this.base; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      p.turn += clamp(dy, -2.4, 2.4) * 0.55 * k; p.twist += clamp(dy, -1.2, 1.2) * 0.3 * k; p.headY += clamp(dy, -1, 1) * 0.5 * k;
      p.headP += 0.5 * k; p.bend += 0.12 * k; p.mouth = lerp(p.mouth, 0.9, k); p.eye = lerp(1, 1.4, k); p.brow = -0.6 * k;
      p.aLp = lerp(p.aLp, 2.6, k); p.aLa = lerp(p.aLa, 0.6, k); p.aLe = lerp(p.aLe, 0.6, k);
      p.y += 0.5 * k * Math.abs(Math.sin(t * 12));
    }
    // the take: a start that lifts him off his heels before he settles into the gawp
    if (alarmed && !this.wasAlarmed) this.takeT = 0;
    this.wasAlarmed = alarmed;
    if (this.takeT !== undefined && this.takeT < 0.75) {
      this.takeT += dt; const u = this.takeT / 0.75, ant = Math.sin(clamp(u / 0.22) * Math.PI), hop = Math.sin(clamp((u - 0.16) / 0.6) * Math.PI);
      p.y += 1.5 * hop - 0.6 * ant; p.bend += 0.18 * ant - 0.12 * hop; p.lean -= 0.16 * hop; p.aRp = lerp(p.aRp, 2.2, hop * 0.8); p.aRa += 0.35 * hop; p.eye += 0.25 * hop; p.lLk = 0.5 * ant; p.lRk = 0.55 * ant;
    }
    if (alarmed && !this.said && g.state === 'play') {
      this.said = true; const hp = h.headPos(_v); const line = this.lines[(Math.random() * this.lines.length) | 0];
      g.say(line, hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.7, kind: 'shout' }); g.audio?.voice('cook', line);
    }
    if (!alarmed && d > 60) this.said = false;
    h.apply();
  }
}

// --------------------------------------------------------------------- the waiter who bowls carts down the aisle
export class Shover {
  constructor(game, x, z, heading) {
    this.game = game; const h = this.h = game.cast.waiterA();
    h.root.position.set(x, 0, z); h.root.rotation.y = heading; this.base = heading; game.scene.add(h.root);
    this.t = 0; this.push = 0; this.said = 0;
  }
  shove() { this.push = 1; }
  update(dt) {
    this.t += dt; const h = this.h, p = h.pose, g = this.game, mouse = g.mouse.root.position;
    const d = Math.hypot(mouse.x - h.root.position.x, mouse.z - h.root.position.z);
    h.root.visible = d < 130; if (!h.root.visible) return;
    HP.stand(p, this.t);
    this.push = Math.max(0, this.push - dt * 1.7);
    const k = Math.sin(clamp(this.push) * Math.PI);
    p.bend = 0.2 + 0.5 * k; p.lean = 0.25 * k; p.aLp = 1.2 + 0.5 * k; p.aRp = 1.2 + 0.5 * k; p.aLe = 1.2 - 1.0 * k; p.aRe = 1.2 - 1.0 * k; p.lLp = 0.5 * k; p.lRp = -0.4 * k; p.lRk = 0.3 * k;
    lookAt(h, mouse, 0.6); HP.shout(p, this.t, 0.8);
    h.apply();
  }
}

// --------------------------------------------------------------------- someone whose legs get in the way (jumps back and knocks the stool)
export class Jumper {
  constructor(game, kind = 'cookB') { this.game = game; const h = this.h = game.cast[kind](); h.root.visible = false; game.scene.add(h.root); this.t = 0; }
  place(x, z, heading) { this.h.root.position.set(x, 0, z); this.h.root.rotation.y = heading; this.x0 = x; this.z0 = z; this.heading = heading; }
  /** tti: seconds until the stool lands */
  update(dt, tti, visible) {
    const h = this.h, p = h.pose; this.t += dt; h.root.visible = visible; if (!visible) return;
    HP.stand(p, this.t);
    // hop backwards in fright ~0.9 s before
    const u = clamp(1 - (tti - 0.55) / 0.4), hop = Math.sin(u * Math.PI);
    const back = ease.outCubic(u) * 3.4;
    h.root.position.set(this.x0 - Math.sin(this.heading) * back, hop * 2.2, this.z0 - Math.cos(this.heading) * back);
    p.lLp = 0.5 * hop; p.lLk = 1.2 * hop; p.lRp = 0.9 * hop; p.lRk = 1.5 * hop; p.aLp = 2.4 * u; p.aRp = 2.4 * u; p.aLa = 0.7 * u; p.aRa = 0.7 * u; p.aLe = 0.5; p.aRe = 0.5;
    p.lean = -0.25 * hop; p.bend = -0.1 * u; p.mouth = u; p.eye = 1 + 0.4 * u; p.brow = -0.6 * u;
    lookAt(h, this.game.mouse.root.position, u * 0.8);
    h.apply();
  }
}

// --------------------------------------------------------------------- the two kitchen hands who chase him with frying pans
export class Chaser {
  constructor(game, kind, side) {
    this.game = game; this.side = side; const h = this.h = game.cast[kind](); game.scene.add(h.root);
    this.pan = new THREE.Group(); const b = new Builder(); PR.fryingPan(b, 0, 0, 0, { r: 1.35, color: 0x26262a, metal: 0.7, rough: 0.4 });
    const pm = b.mesh(VPBR); pm.castShadow = true; this.pan.add(pm); this.pan.visible = false; game.scene.add(this.pan);
    this.t = Math.random() * 5; this.s = 0; this.lat = side * 4.0; this.mode = 'idle'; this.swing = null; this.phase = Math.random() * 6;
    this.script = null; this.back = 9.4 + (side > 0 ? 1.0 : 0);
    this._sh = new THREE.Vector3(); this._pan = new THREE.Vector3(); this._hand = new THREE.Vector3(); this._pole = new THREE.Vector3();
    this._f = {}; this.arm = 0; this.launch = 0; this.panK = 0; this._pan0 = new THREE.Vector3(); this._panQ = new THREE.Quaternion();
  }
  /** chase along a path, staying just behind the hero. s may be negative (before the start of the path: it is extended straight back).
   *  launch > 0: he is picked up from a staged scene - from where he stands, facing the way he faces, the pan where it is in his hand:
   *  he gets going from there (never backwards) and the pan eases into its carrying position. */
  startChase(path, s, lat, launch = 0) {
    this.mode = 'chase'; this.path = path; this.s = s; this.lat = lat; this.launch = launch; this.pan.visible = true;
    this.panK = launch > 0 ? 1 : 0; this._pan0.copy(this.pan.position); this._panQ.copy(this.pan.quaternion);
  }
  update(dt, heroS) {
    this.t += dt; const h = this.h, p = h.pose, g = this.game, t = this.t;
    HP.stand(p, t);
    if (this.script) { this.script(p, t, dt, this); h.apply(); this.post?.(h, t); return; }      // post: hand placement (IK) for staged scenes
    if (this.mode !== 'chase') { h.apply(); return; }
    // close in on formation
    const go = this.launch > 0; let ns = damp(this.s, heroS - this.back, 3.2, dt);
    if (go) { this.launch -= dt; ns = Math.max(ns, this.s + lerp(11, 7.5, clamp(this.launch)) * dt); }      // a standing start: the hero pulls away until the formation catches up with him
    this.s = ns; this.lat = damp(this.lat, this.side * 3.95, go ? 1.7 : 3, dt);
    const f = this.path.at(Math.max(0, this.s), this._f);
    if (this.s < 0) { f.x += f.fx * this.s; f.z += f.fz * this.s; }
    h.root.position.set(f.x + f.rx * this.lat, 0, f.z + f.rz * this.lat);
    const face = f.heading - this.side * 0.12; h.root.rotation.y = go ? dampAngle(h.root.rotation.y, face, 7, dt) : face;
    this.phase += dt * 10.5; HP.run(p, this.phase, 0.9);
    const sw = this.swing, k = sw ? sw.k : 0;
    p.bend = 0.3 + 0.95 * k; p.lean = 0.22 + 0.42 * k; p.y -= 2.4 * k + 0.6; p.headP = -0.2 + 0.35 * k; p.brow = 1; p.mouth = 0.6 + 0.3 * Math.sin(t * 13); p.eye = 1.1;
    p.twist += this.side * 0.25 * k; p.gripL = 1; p.gripR = 1;          // one fist on the pan's handle, the other pumping
    h.apply();
    // the pan: carried high, then slammed onto the hero's lane; the near hand follows its handle with IK
    const arm = this.arm || -this.side;                       // the arm that swings the pan (the stand-off decides which hand took it off the rail)
    const a = h.j.arms[arm > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false);
    const sh = this._sh.setFromMatrixPosition(a.sh.matrixWorld);
    const raise = sw ? sw.raise : 0.6;
    const ready = _v.set(sh.x - f.rx * this.side * 1.2 + f.fx * 2.5, sh.y + 2.5 + 3.2 * raise, sh.z - f.rz * this.side * 1.2 + f.fz * 2.5);
    const pan = this._pan.copy(ready);
    if (sw && sw.H) pan.lerp(sw.H, k);
    // handle points back up towards the shoulder
    const dir = _w.copy(sh).sub(pan); dir.y = Math.max(dir.y, 1.5) * lerp(0.35, 0.55, k); dir.normalize();
    this.pan.position.copy(pan);
    const yaw = Math.atan2(-dir.z, dir.x), pitch = Math.asin(clamp(dir.y, -1, 1));
    this.pan.rotation.set(0, yaw, pitch, 'YZX');
    if (this.panK > 0) {                                      // coming out of a staged scene: ease the pan over from where it was
      this.panK = Math.max(0, this.panK - dt / 0.3); const e = smooth(this.panK);
      pan.lerp(this._pan0, e); this.pan.position.copy(pan); _q.copy(this.pan.quaternion); this.pan.quaternion.slerp(this._panQ, e);
      dir.set(1, 0, 0).applyQuaternion(this.pan.quaternion); this._pan0.addScaledVector(_v.set(f.fx, 0, f.fz), 9 * dt);
    }
    const hand = this._hand.copy(pan).addScaledVector(dir, 4.3);
    this._pole.set(sh.x - f.rx * this.side * 6, sh.y + 2, sh.z - f.rz * this.side * 6);
    h.reach(arm, hand, this._pole);
  }
}
