// float.mjs <pack|-> <state> [t] [limit]   which blades of fur hang in the air in a pose: distance of every blade's nearest corner from the skin
import * as THREE from 'three';
import { loadModels } from '/home/user/mouse-game/tools/rat/load.mjs';
import { Mouse } from '/home/user/mouse-game/src/world/rat/rat.js';
const [pack, state = 'poster', t = '0.8', lim = '0.03'] = process.argv.slice(2);
const m = new Mouse(await (pack && pack !== '-' ? loadModels(pack) : loadModels())); m.size = 1; m.root.scale.setScalar(1);
m.setState(state, 0.001); for (let i = 0; i < Math.round(+t * 60); i++) { m.update(1 / 60, {}); m.root.updateMatrixWorld(true); }
const B = m.skeleton.bones, I = m.skeleton.boneInverses, R = new THREE.Matrix4().copy(m.root.matrixWorld).invert(), E = B.map((b, i) => new THREE.Matrix4().multiplyMatrices(R, b.matrixWorld).multiply(I[i]));
const g = m.lodHi.geometry.attributes, n = g.position.count, K = m.uni.uStand.value, Q = [], v = new THREE.Vector3(), q = new THREE.Vector3(), s = new THREE.Vector3();
for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.position, i); if (g.aStand) { v.x += g.aStand.getX(i) * 0.3 * K; v.y += g.aStand.getY(i) * 0.3 * K; v.z += g.aStand.getZ(i) * 0.3 * K; } s.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = g.skinWeight.getComponent(i, k); if (w > 0) { q.copy(v).applyMatrix4(E[g.skinIndex.getComponent(i, k)]); s.addScaledVector(q, w); } } Q.push(s.clone()); }
const furry = (i) => g.aMisc.getZ(i) > 0.88, skin = [], blades = [], ix = m.lodHi.geometry.index; const id = (i) => (ix ? ix.getX(i) : i), T = (ix ? ix.count : n) / 3;
for (let t = 0; t < T; t++) { const a = id(t * 3), b = id(t * 3 + 1), c = id(t * 3 + 2); (furry(a) ? blades : skin).push([a, b, c]); }
const tri = new THREE.Triangle(), p = new THREE.Vector3(), out = [];
const boxes = skin.map(([a, b, c]) => new THREE.Box3().setFromPoints([Q[a], Q[b], Q[c]]));
for (const f of blades) { let best = 1e9; for (const i of f) { for (let j = 0; j < skin.length; j++) { if (boxes[j].distanceToPoint(Q[i]) >= best) continue; tri.set(Q[skin[j][0]], Q[skin[j][1]], Q[skin[j][2]]); tri.closestPointToPoint(Q[i], p); best = Math.min(best, p.distanceTo(Q[i])); } } if (best > +lim) { const i = f[0]; out.push({ d: best, rest: [g.position.getX(i), g.position.getY(i), g.position.getZ(i)], now: Q[i].toArray(), st: g.aStand ? [g.aStand.getX(i), g.aStand.getY(i), g.aStand.getZ(i)].map((x) => x * 0.3) : null, b: [0, 1, 2, 3].filter((k) => g.skinWeight.getComponent(i, k) > 0.01).map((k) => B[g.skinIndex.getComponent(i, k)].name + ':' + g.skinWeight.getComponent(i, k).toFixed(2)).join(' ') }); } }
out.sort((a, b) => b.d - a.d); console.log('stand', K.toFixed(2), 'blades', blades.length, 'floating', out.length); const f3 = (a) => a && a.map((x) => x.toFixed(2)).join(','); for (const o of out.slice(0, +(process.argv[6] || 40))) console.log(o.d.toFixed(3), 'rest', f3(o.rest), 'now', f3(o.now), 'st', f3(o.st), o.b); process.exit(0);
