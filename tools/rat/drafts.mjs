// The views I look at while sculpting (npm-free, no browser): node tools/rat/build.mjs --draft=/some/folder
import { draft } from './draft.mjs';
import { posed } from './pose.mjs';
import { Soup } from './soup.mjs';
import { EYE, HS } from './rig.mjs';
import { mPoint } from '../sculpt/sdf.mjs';
/** simple stand-in eyes (in the game they are drawn by src/engine/eyes.js) */
function eyes(rig) {
  const S = new Soup(rig);
  for (const [L, s] of [['L', 1], ['R', -1]]) { const M = rig.world('lidU' + L), r = EYE.r * HS, n = 16, rows = []; for (const e of [0, 0.36, 0.5, 0.75, 1.05, 1.4]) rows.push(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { p: mPoint(M, [Math.sin(e) * Math.cos(a) * r, Math.sin(e) * Math.sin(a) * r, Math.cos(e) * r]), w: { head: 1 }, c: e < 0.45 ? [0.03, 0.02, 0.02] : e < 0.9 ? [0.3, 0.16, 0.08] : [0.95, 0.92, 0.86] }; }));
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; S.poly([rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k]].filter((q, x, A) => x === 0 || Math.hypot(q.p[0] - A[x - 1].p[0], q.p[1] - A[x - 1].p[1], q.p[2] - A[x - 1].p[2]) > 1e-6)); }
    const c = [0, 0.32, 0.62].map(() => 0); void c; const hl = mPoint(M, [s * -0.35 * r, 0.42 * r, 0.93 * r]), q = 0.16 * r; S.poly([[-q, -q], [q, -q], [q, q], [-q, q]].map(([x, y]) => ({ p: [hl[0] + x * 0.8, hl[1] + y, hl[2] + 0.002], w: { head: 1 }, c: [1, 1, 1], ao: 3 }))); }
  return S;
}
/** the golden painting's stance: chest up, head high, one hand lifted */
export const STANCE = { hips: { rot: [-0.1, 0, 0] }, loin: { rot: [-0.08, 0, 0] }, spine: { rot: [-0.12, 0, 0] }, chest: { rot: [-0.1, 0, 0] }, neck: { rot: [-0.25, 0, 0] }, head: { rot: [0.42, 0, 0] }, scapR: { rot: [-0.5, 0, 0] }, elHR: { rot: [-0.2, 0, 0] }, elR: { rot: [-0.4, 0, 0] }, handR: { rot: [0.9, 0, 0] }, hipL: { rot: [0.35, 0, 0] }, hipHL: { rot: [0.18, 0, 0] }, tail0: { rot: [0.05, 0.1, 0] }, tail1: { rot: [-0.12, 0.08, 0] }, tail2: { rot: [-0.12, 0.05, 0] }, tail3: { rot: [-0.12, 0, 0] }, tail4: { rot: [-0.08, -0.05, 0] }, tail5: { rot: [-0.05, -0.1, 0] }, tail6: { rot: [0.05, -0.12, 0] }, tail7: { rot: [0.08, -0.12, 0] }, tail8: { rot: [0.1, -0.1, 0] }, tail9: { rot: [0.05, 0, 0] } };
export async function drafts(near, far, dir) {
  const E = eyes(near.rig), only = (process.argv.find((a) => a.startsWith('--views=')) || '').slice(8), S = posed(near, STANCE), e = posed(E, STANCE), st = 'studio';
  const go = (n) => !only || only.split(',').includes(n);
  if (go('ref')) draft([S, e], dir + '/ref.png', [{ eye: [-3.3, 0.55, -2.7], at: [0, 0.47, 0.0], fov: 19 }, { eye: [-3.3, 0.55, -2.7], at: [0, 0.47, 0.0], fov: 19, light: st }], { w: 720, h: 560, cols: 2 });
  if (go('back')) draft([S, e], dir + '/back.png', ['game', 'back', { eye: [2.2, 1.2, -3.2], at: [0, 0.42, 0], fov: 17 }], { w: 480, h: 480 });
  if (go('round')) draft([near, E], dir + '/round.png', ['side', 'front', { eye: [0, 0.8, 4], at: [0, 0.42, 0], fov: 16, light: st }, 'top', 'under', { eye: [-2.4, 1.6, 2.6], at: [0, 0.42, 0.1], fov: 17, light: st }], { w: 480, h: 400 });
  if (go('face')) draft([near, E], dir + '/face.png', [{ eye: [1.5, 0.85, 2.6], at: [0, 0.6, 0.55], fov: 14, light: st }, { eye: [2.8, 0.62, 0.55], at: [0, 0.6, 0.5], fov: 15, light: st }, { eye: [0, 0.75, 3.4], at: [0, 0.6, 0.5], fov: 13, light: st }], { w: 520, h: 440 });
  if (go('limbs')) draft([near, E], dir + '/limbs.png', [{ eye: [0.9, 0.5, 1.2], at: [0.12, 0.08, 0.25], fov: 15, light: st }, { eye: [1.2, 0.45, 0.3], at: [0.15, 0.07, -0.25], fov: 17, light: st }, { eye: [-1.0, 1.0, -1.6], at: [0, 0.66, 0.3], fov: 20, light: st }], { w: 480, h: 400 });
  if (far && go('lo')) draft([far, E], dir + '/lo.png', ['game', { eye: [-3.3, 0.55, -2.7], at: [0, 0.47, 0.0], fov: 19 }, 'front'], { w: 480, h: 440 });
}
