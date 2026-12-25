// Measures movement on the real skeleton, frame by frame, from nothing but the bones' places in the world (it knows nothing of what the Mover meant to do):
// do standing feet slide, do soles go through the floor, does anything jump, do elbows and knees bend the wrong way, are hands inside the body?
import * as THREE from 'three';
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), DEG = 180 / Math.PI;
const JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'shL', 'elL', 'handL', 'clavR', 'shR', 'elR', 'handR', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'];

export class Meter {
  /** h: Human, m: Mover (only for the size of the shoes and of the trunk) */
  constructor(h, m, o = {}) { this.h = h; this.m = m; this.o = { near: 0.1, skip: 0, ...o }; this.t = 0; this.n = 0; this.prev = null; this.worst = {}; this.slides = [[], []]; this.cur = [null, null]; this.vmax = {}; this.path = []; this.notes = []; }
  _max(k, v, what = '') { if (!(k in this.worst) || v > this.worst[k][0]) this.worst[k] = [v, +this.t.toFixed(2), what]; }
  /** call after every update */
  frame(dt) {
    const { h, m } = this, B = h.B, s = h.root.scale.x, big = m.big; this.t += dt; if (this.t < this.o.skip) return; h.root.updateMatrixWorld(true); this.n++;
    const Q = JOINTS.map((n) => B[n].quaternion.clone()), P = JOINTS.map((n) => new THREE.Vector3().setFromMatrixPosition(B[n].matrixWorld)), feet = [];
    for (let i = 0; i < 2; i++) {
      const a = B[i ? 'ankleR' : 'ankleL'], hs = m.sole, pts = [hs.hz, hs.bz, hs.tz].map((z) => new THREE.Vector3(0, -m.ankleH, z).applyMatrix4(a.matrixWorld)); feet.push(pts); const fl = typeof m.floor === 'function' ? m.floor : () => h.root.position.y;
      for (let k = 0; k < 2; k++) this._max('through', fl(pts[k].x, pts[k].z) - pts[k].y, (i ? 'R ' : 'L ') + ['heel', 'ball'][k]);
      if (this.prev) {      // a sole point that is on the floor now and was a frame ago must be where it was
        const was = this.prev.feet[i]; let slip = null; for (let k = 0; k < 2; k++) if (pts[k].y - fl(pts[k].x, pts[k].z) < this.o.near * big * s && was[k].y - fl(was[k].x, was[k].z) < this.o.near * big * s) { const d = Math.hypot(pts[k].x - was[k].x, pts[k].z - was[k].z); slip = slip === null ? d : Math.min(slip, d); }
        const c = this.cur[i]; if (slip === null) { if (c) { this.slides[i].push(c); this.cur[i] = null; } } else { const e = c || (this.cur[i] = { t: this.t, d: 0, v: 0, n: 0 }); e.d += slip; e.v = Math.max(e.v, slip / dt); e.n++; if (e.v === slip / dt) e.at = this.t; }
      }
    }
    if (this.prev && dt > 0) {
      const w = JOINTS.map((_, i) => { _q.copy(this.prev.Q[i]).invert().premultiply(Q[i]); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); const a = 2 * Math.acos(Math.min(1, _q.w)), l = Math.hypot(_q.x, _q.y, _q.z) || 1; return new THREE.Vector3(_q.x / l * a / dt, _q.y / l * a / dt, _q.z / l * a / dt); });
      w.forEach((v, i) => { this._max('turn', v.length() * DEG, JOINTS[i]); if (this.prev.w) this._max('jerk', _v.copy(v).sub(this.prev.w[i]).length() * DEG, JOINTS[i]); });
      const vel = P.map((p, i) => p.clone().sub(this.prev.P[i]).divideScalar(dt)); vel.forEach((v, i) => { this._max('speed', v.length() / s, JOINTS[i]); if (this.prev.vel) this._max('kick', _v.copy(v).sub(this.prev.vel[i]).length() / s, JOINTS[i]); }); this.prev = { Q, P, feet, w, vel };
    } else this.prev = { Q, P, feet };
    // joints: the elbow folds forwards (-X), the knee backwards (+X)
    for (const S of ['L', 'R']) { const e = B['el' + S].quaternion, k = B['knee' + S].quaternion; const ex = Math.atan2(2 * (e.w * e.x - e.y * e.z), 1 - 2 * (e.x * e.x + e.z * e.z)); void ex; const down = new THREE.Vector3(0, -1, 0).applyQuaternion(e), kd = new THREE.Vector3(0, -1, 0).applyQuaternion(k); this._max('elbow back', Math.max(0, -down.z) * DEG, S); this._max('elbow side', Math.abs(down.x) * DEG, S); this._max('knee back', Math.max(0, kd.z) * DEG, S); this._max('elbow fold', Math.acos(Math.max(-1, Math.min(1, -down.y))) * DEG, S); this._max('knee fold', Math.acos(Math.max(-1, Math.min(1, -kd.y))) * DEG, S); const hd = new THREE.Vector3(0, -1, 0).applyQuaternion(B['hand' + S].quaternion); this._max('wrist', Math.acos(Math.max(-1, Math.min(1, -hd.y))) * DEG, S); }
    // hands in the trunk: the palm against the rings measured on the body
    for (const S of ['L', 'R']) { const p = new THREE.Vector3().setFromMatrixPosition(B['hand' + S].matrixWorld); let dep = 0; for (const [b, y, wx, wf, wb] of m.rings) { const bone = [B.hips, B.spine, B.chest][b], q = p.clone().applyMatrix4(new THREE.Matrix4().copy(bone.matrixWorld).invert()); if (Math.abs(q.y - y) > 0.7 * big) continue; const r = Math.hypot(q.x / wx, q.z / (q.z > 0 ? wf : wb)); dep = Math.max(dep, 1 - r); } this._max('hand in body', dep, S); }
    this.path.push([this.t, h.root.position.x, h.root.position.z, h.root.rotation.y]);
  }
  report() {
    for (let i = 0; i < 2; i++) if (this.cur[i]) { this.slides[i].push(this.cur[i]); this.cur[i] = null; }
    const all = [...this.slides[0], ...this.slides[1]].filter((e) => e.n > 1), sum = all.reduce((a, e) => a + e.d, 0), w = all.reduce((a, e) => (e.d > a.d ? e : a), { d: 0, t: 0 }), v = all.reduce((a, e) => (e.v > a.v ? e : a), { v: 0 });
    const r = { stances: all.length, slide: +sum.toFixed(2), worstSlide: [+w.d.toFixed(2), +(w.t || 0).toFixed(2)], fastestSlide: [+v.v.toFixed(1), +(v.at || 0).toFixed(2)] }; for (const [k, x] of Object.entries(this.worst)) r[k] = [+x[0].toFixed(2), x[1], x[2]]; return r;
  }
  line(name = '') { const r = this.report(), f = (k) => (r[k] ? `${r[k][0]}@${r[k][1]}${r[k][2] ? ' ' + r[k][2] : ''}` : '-'); return `${name.padEnd(22)} stances ${String(r.stances).padStart(2)} slide ${String(r.slide).padStart(5)} worst ${r.worstSlide[0]}@${r.worstSlide[1]} v ${r.fastestSlide[0]}@${r.fastestSlide[1]} | through ${f('through')} | jerk ${f('jerk')} | kick ${f('kick')} | wrist ${f('wrist')} | in body ${f('hand in body')}${r['elbow back'][0] > 0.5 ? ' ELBOW BACK ' + f('elbow back') : ''}${r['knee back'][0] > 0.5 ? ' KNEE BACK ' + f('knee back') : ''}`; }
}
