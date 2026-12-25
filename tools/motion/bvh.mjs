// Reads a BVH recording (CMU library, "MotionBuilder friendly" conversion: frame 0 is a T-pose facing +Z, joints have the usual names).
import fs from 'node:fs';
import { qmul, qrot, qconj, qnorm } from './mathq.mjs';

const RAD = Math.PI / 180;

export function parseBvh(text) {
  const L = text.split('\n'), joints = [], stack = []; let i = 0, cur = null, nf = 0, dt = 1 / 120;
  for (; i < L.length; i++) {
    const s = L[i].trim().split(/\s+/), k = s[0];
    if (k === 'ROOT' || k === 'JOINT') { cur = { name: s[1], parent: stack.length ? stack[stack.length - 1] : -1, off: [0, 0, 0], ch: [] }; joints.push(cur); }
    else if (k === 'End') { cur = { name: joints[stack[stack.length - 1]].name + 'End', parent: stack[stack.length - 1], off: [0, 0, 0], ch: [] }; joints.push(cur); }
    else if (k === '{') stack.push(joints.indexOf(cur));
    else if (k === '}') { stack.pop(); }
    else if (k === 'OFFSET') cur.off = s.slice(1, 4).map(Number);
    else if (k === 'CHANNELS') cur.ch = s.slice(2);
    else if (k === 'Frames:') nf = +s[1];
    else if (k === 'Frame') { dt = +s[2]; i++; break; }
  }
  const nc = joints.reduce((a, j) => a + j.ch.length, 0), data = new Float64Array(nf * nc); let n = 0;
  for (; i < L.length && n < nf; i++) { const t = L[i].trim(); if (!t) continue; const v = t.split(/\s+/); for (let c = 0; c < nc; c++) data[n * nc + c] = +v[c]; n++; }
  return { joints, nc, frames: n, dt, data };
}

export class Take {
  constructor(file, id) {
    const b = parseBvh(fs.readFileSync(file, 'latin1')); this.id = id; this.b = b; this.dt = b.dt; this.n = b.frames - 1;      // (frame 0, the T-pose, is not motion)
    this.ix = {}; b.joints.forEach((j, i) => (this.ix[j.name] = i)); this.nj = b.joints.length; this.dur = (this.n - 1) * b.dt;
    this.rest = this.world(-1);
  }
  /** world positions and rotations of every joint in motion frame f (integer; -1 = the T-pose) */
  world(f) {
    const { joints, nc, data } = this.b, o = (f + 1) * nc, P = new Float64Array(joints.length * 3), Q = new Float64Array(joints.length * 4); let c = o;
    for (let j = 0; j < joints.length; j++) {
      const J = joints[j]; let t = [J.off[0], J.off[1], J.off[2]], q = [0, 0, 0, 1];
      for (const h of J.ch) {
        const v = data[c++];
        if (h[1] === 'p') { const a = h.charCodeAt(0) - 88; t[a] = J.parent < 0 ? v : t[a] + v; }
        else { const s = Math.sin(v * RAD / 2), w = Math.cos(v * RAD / 2); q = qmul(q, h[0] === 'X' ? [s, 0, 0, w] : h[0] === 'Y' ? [0, s, 0, w] : [0, 0, s, w]); }
      }
      if (J.parent >= 0) {
        const p = J.parent, pq = [Q[p * 4], Q[p * 4 + 1], Q[p * 4 + 2], Q[p * 4 + 3]]; const r = qrot(pq, t); t = [P[p * 3] + r[0], P[p * 3 + 1] + r[1], P[p * 3 + 2] + r[2]]; q = qmul(pq, q);
      }
      qnorm(q); P.set(t, j * 3); Q.set(q, j * 4);
    }
    return { P, Q };
  }
  p(w, name) { const i = this.ix[name] * 3; return [w.P[i], w.P[i + 1], w.P[i + 2]]; }
  q(w, name) { const i = this.ix[name] * 4; return [w.Q[i], w.Q[i + 1], w.Q[i + 2], w.Q[i + 3]]; }
  /** how the joint is turned from the T-pose, in the world */
  d(w, name) { return qmul(this.q(w, name), qconj(this.q(this.rest, name))); }
}
