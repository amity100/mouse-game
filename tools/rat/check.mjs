// Runs every scene of the hero (src/world/rat/scenes.js) without a picture and measures what the eye would stumble over:
//   node tools/rat/check.mjs [scene ...] [--v] [--fps=60]
// broken numbers; pops (a part of him that jumps from one frame to the next, against the root); paws, feet, belly or tail through the floor;
// feet that skate while they carry him; the same scene played twice; milliseconds per frame.
import * as THREE from 'three';
import { loadModels } from './load.mjs';
import { Mouse } from '../../src/world/rat/rat.js';
import { SCENES, Play } from '../../src/world/rat/scenes.js';
import { STATES } from '../../src/world/rat/states.js';

const A = process.argv.slice(2), F = Object.fromEntries(A.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; })), fps = +(F.fps || 60), dt = 1 / fps;
const names = A.filter((a) => !a.startsWith('--')), list = names.length ? names : Object.keys(SCENES).concat(Object.keys(STATES).filter((k) => !SCENES[k]));
const m = new Mouse(await loadModels()); m.size = 2.64; m.root.scale.setScalar(m.size); const P = new Play(m), S = m.size, PARTS = ['hips', 'chest', 'head', 'nose', 'handL', 'handR', 'elL', 'elR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'toeL', 'toeR', 'earL', 'earR', 'tail0'];
const X = [], V = [], T = new THREE.Vector3(), M = new THREE.Matrix4(), RI = new THREE.Matrix4();
/** the lowest corner of the skin, against the floor (his units) */
const G = m.lodLo.geometry.attributes, pos = G.position.array, si = G.skinIndex.array, SW = G.skinWeight, sw = Float32Array.from(SW.array, (v) => (SW.normalized ? v / (SW.array instanceof Uint16Array ? 65535 : 255) : v)), nv = pos.length / 3, bones = m.skeleton.bones, inv = m.skeleton.boneInverses;
function lowest() { const E = bones.map((b, i) => M.multiplyMatrices(b.matrixWorld, inv[i]).elements.slice()); let lo = 1e9, who = -1; const gf = P.scene.ground; for (let v = 0; v < nv; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let Y = 0, XX = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k]; if (w > 0) { const e = E[si[v * 4 + k]]; Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); if (gf) { XX += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } } } if (gf) Y -= gf(Z - P.z0, XX - P.x0); if (Y < lo) { lo = Y; who = v; } } return [(gf ? lo : lo - (m.groundY ?? -1e9)) / S, who]; }
let bad = 0, sum = 0, cnt = 0; const f = (v, n = 3) => (v >= 0 ? ' ' : '') + v.toFixed(n);
console.log('scene          len   worst jump (part, s)  within 5 frames of a cue  lowest skin     slip   ms/frame');
for (const name of list) {
  const len = SCENES[name]?.len || 3, n = Math.round(len * fps), run = (measure) => {
    P.reset(name); let h = 0, wj = 0, wp = '', wt = 0, cj = 0, cp = '', ct = 0, last = -9, ci = -1, low = 9, lp = '', lt = 0, slip = 0, st = 0, nan = false; for (let i = 0; i < PARTS.length; i++) { X[i] = null; V[i] = null; }
    const g = m.gait, lx = new Float64Array(4), lz = new Float64Array(4), was = new Uint8Array(4), t0 = performance.now(); let ms = 0;
    for (let k = 0; k < n; k++) {
      const a = performance.now(); P.tick(dt); ms += performance.now() - a; h = Math.imul(h, 31) + Math.round(m.pose.hipY * 1e6 + m.pose.headY * 1e5 + m.chain.x[30] * 1e4 + m.scarf.x[60] * 1e4 + m.B.earL.quaternion.x * 1e6) | 0; if (!measure) continue; if (P.i !== ci || m.stateTime < dt * 1.5) { ci = P.i; last = k; }
      RI.copy(m.root.matrixWorld).invert(); for (let i = 0; i < PARTS.length; i++) { const e = m.B[PARTS[i]].matrixWorld.elements; T.set(e[12], e[13], e[14]); if (!Number.isFinite(T.x + T.y + T.z)) nan = true; T.applyMatrix4(RI); const p = X[i], v = V[i]; if (p) { const d = T.clone().sub(p); if (v) { const j = d.clone().sub(v).length(); if (/^ear/.test(PARTS[i])) { /* they flap */ } else if (k - last < 6) { if (j > cj) { cj = j; cp = PARTS[i]; ct = k * dt; } } else if (j > wj) { wj = j; wp = PARTS[i]; wt = k * dt; } } V[i] = d; } X[i] = T.clone(); }
      for (const a2 of [m.scarf.x, m.chain.x]) for (let i = 0; i < a2.length; i++) if (!Number.isFinite(a2[i])) nan = true;
      if (k % 2 === 0) { const [l, who] = lowest(); if (l < low) { low = l; lt = k * dt; let b = 0, bw = 0; for (let q = 0; q < 4; q++) if (sw[who * 4 + q] > bw) { bw = sw[who * 4 + q]; b = si[who * 4 + q]; } lp = bones[b].name; } }
      if (m.state === 'run' || m.state === 'idle' || m.state === 'carry') for (let i = 0; i < 4; i++) { const b = m.B[(i < 2 ? 'grip' : 'toe') + (i & 1 ? 'R' : 'L')].matrixWorld.elements; if (g.on[i] && was[i]) { const d = Math.hypot(b[12] - lx[i], b[14] - lz[i]) / S; slip = Math.max(slip, d); st++; } was[i] = g.on[i]; lx[i] = b[12]; lz[i] = b[14]; } else was.fill(0);
    }
    void t0; return { h, wj, wp, wt, cj, cp, ct, low, lp, lt, slip, nan, ms: ms / n };
  };
  const a = run(true), b = run(false); sum += b.ms * n; cnt += n; const e = []; if (a.nan) e.push('NaN'); if (a.h !== b.h) e.push('NOT THE SAME TWICE'); if (a.wj > 0.17) e.push('JUMP'); if (a.cj > 0.45) e.push('JUMP AT A CUE'); if (a.low < -0.03) e.push('THROUGH THE FLOOR'); if (a.slip > 0.05) e.push('SKATES'); if (e.length) bad++;
  console.log(`${name.padEnd(13)} ${len.toFixed(1)}  ${f(a.wj)} ${a.wp.padEnd(7)} ${a.wt.toFixed(2)}  ${f(a.cj)} ${a.cp.padEnd(7)} ${a.ct.toFixed(2)}  ${f(a.low)} ${a.lp.padEnd(8)} ${a.lt.toFixed(2)}  ${f(a.slip)}   ${b.ms.toFixed(3)}   ${e.join(', ')}`);
}
console.log(`${list.length} scenes, ${bad} with something to look at; ${(sum / cnt).toFixed(3)} ms per frame`);
