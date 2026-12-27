// dump.mjs <out.json> [state] [t] [pack]   the posed near model in his own units, with the bones' matrices
import * as THREE from 'three';
import fs from 'node:fs';
import { loadModels } from '/home/user/mouse-game/tools/rat/load.mjs';
import { Mouse } from '/home/user/mouse-game/src/world/rat/rat.js';
const [out, state = 'poster', t = '0.8', pack] = process.argv.slice(2);
const m = new Mouse(await (pack ? loadModels(pack) : loadModels())); m.size = 1; m.root.scale.setScalar(1);
m.setState(state, 0.001); for (let i = 0; i < Math.round(+t * 60); i++) { m.update(1 / 60, {}); m.root.updateMatrixWorld(true); }
const B = m.skeleton.bones, I = m.skeleton.boneInverses, R = new THREE.Matrix4().copy(m.root.matrixWorld).invert(), E = B.map((b, i) => new THREE.Matrix4().multiplyMatrices(R, b.matrixWorld).multiply(I[i]).elements.slice());
const one = (lod) => { const g = lod.geometry.attributes, p = g.position.array, si = g.skinIndex.array, sw = g.skinWeight, W = Float32Array.from(sw.array, (v) => (sw.normalized ? v / (sw.array instanceof Uint16Array ? 65535 : 255) : v)), n = p.length / 3, q = [], c = g.color, col = [];
  const st = g.aStand ? Float32Array.from({ length: n * 3 }, (_, i) => g.aStand.array[((i / 3) | 0) * 4 + i % 3] / 127) : null, K = m.standK ?? 0;
  for (let v = 0; v < n; v++) { let x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; if (st) { x += st[v * 3] * K * (0.3 * 1); y += st[v * 3 + 1] * K * (0.3 * 1); z += st[v * 3 + 2] * K * (0.3 * 1); } let X = 0, Y = 0, Z = 0, s = 0; for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (w > 0) { const e = E[si[v * 4 + k]]; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); s += w; } } q.push(X / s, Y / s, Z / s); col.push(c.getX(v), c.getY(v), c.getZ(v)); }
  const ix = lod.geometry.index ? Array.from(lod.geometry.index.array) : Array.from({ length: n }, (_, i) => i), mi = Array.from({ length: n }, (_, v) => g.aMisc.getZ(v)); return { q, ix, col, fur: mi, rest: Array.from(p), nv: n }; };
fs.writeFileSync(out, JSON.stringify({ bones: B.map((b) => b.name), E, near: one(m.lodHi), far: one(m.lodLo) })); console.log('verts', m.lodHi.geometry.attributes.position.count, 'attrs', Object.keys(m.lodHi.geometry.attributes).join(' ')); process.exit(0);
