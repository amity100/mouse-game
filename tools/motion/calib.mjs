// node tools/motion/calib.mjs : measures how each actor stands when he just stands (the markers sat a little differently on everybody:
// one pelvis reads 17 degrees "forward" upright, another -6) and writes neutral.json. Every recording of the actor in the data folder
// is used, so run it only with the full set (tools/motion/actors.txt names the takes it was made from); the table is kept in the repository.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA } from './config.mjs';
import { Take } from './bvh.mjs';
import { qmul, qconj, qy, qyaw, qeuler, sub, len, dot, norm, clamp } from './mathq.mjs';

const D = path.join(DATA, 'bvh'), by = {}, DEG = 180 / Math.PI, used = {}, low = {};
const bend = (t, w, S) => { const h = t.p(w, S + 'UpLeg'), k = t.p(w, S + 'Leg'), a = t.p(w, S + 'Foot'); return Math.acos(clamp(dot(norm(sub(k, h)), norm(sub(a, k))), -1, 1)) * DEG; };
const files = fs.readdirSync(D).filter((f) => f.endsWith('.bvh')).sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
const wrap = (x) => ((x + 540) % 360) - 180;
for (const f of files) {
  const id = f.replace('.bvh', ''), t = new Take(path.join(D, f), id), s = id.split('_')[0], B = (by[s] ??= []), r = t.rest; let prev = null;
  const L = len(sub(t.p(r, 'LeftLeg'), t.p(r, 'LeftUpLeg'))) + len(sub(t.p(r, 'LeftFoot'), t.p(r, 'LeftLeg')));
  for (let i = 0; i < t.n; i += 12) {
    const w = t.world(i), cur = ['Hips', 'LeftFoot', 'RightFoot', 'Head'].map((n) => t.p(w, n)), lh = t.p(w, 'LeftUpLeg'), rh = t.p(w, 'RightUpLeg');
    if (prev) {
      const v = cur.map((p, k) => len(sub(p, prev[k])) / (12 * t.dt)), eL = len(sub(lh, cur[1])) / L, eR = len(sub(rh, cur[2])) / L;
      for (const [j, S, x] of [[1, 'Left', eL], [2, 'Right', eR]]) if (v[j] < 0.6 && x > 0.93 && cur[j][1] < 3.2) (low[s] ??= [[], []])[j - 1].push(bend(t, w, S));
      if (v[0] < 1.2 && v[1] < 0.5 && v[2] < 0.5 && v[3] < 2.5 && eL > 0.94 && eR > 0.94 && cur[1][1] < 3.2 && cur[2][1] < 3.2) {
        const Y = qconj(qy(qyaw(t.d(w, 'Hips')))), e = (n) => qeuler(qmul(Y, t.d(w, n))).map((x) => wrap(x * DEG)), fy = (n) => { const q = t.d(w, n); return qeuler(qmul(qconj(qy(qyaw(q))), q)).map((x) => wrap(x * DEG)); };
        const hp = e('Hips'), fl = fy('LeftFoot'), fr = fy('RightFoot');
        B.push({ hips: hp[0], roll: hp[2], spine: e('Spine')[0], chest: e('Spine1')[0], neck: e('Neck1')[0], head: e('Head')[0], fl: [fl[0], fl[2], cur[1][1], t.p(w, 'LeftToeBase')[1]], fr: [fr[0], fr[2], cur[2][1], t.p(w, 'RightToeBase')[1]], knee: [bend(t, w, 'Left'), bend(t, w, 'Right')] }); (used[s] ??= new Set()).add(id);
      }
    }
    prev = cur;
  }
}
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)], med = (a) => q(a, 0.5), out = {}, R = (x) => +x.toFixed(1);
for (const s of Object.keys(low)) {
  // how bent a knee reads on this actor when it is not: the joint is not quite where the markers say (a relaxed standing knee is bent by about 4 degrees, some read 35)
  const B0 = by[s] || [], knee = [0, 1].map((i) => R(clamp(B0.length >= 12 ? med(B0.map((b) => b.knee[i])) - 4 : low[s][i].length > 15 ? q(low[s][i], 0.05) - 2 : 14, 0, 32)));
  // only upright stances: someone bent over a table tells nothing about how he stands
  const B = B0.filter((b) => Math.abs(b.chest) < 16 && Math.abs(b.head) < 28); if (B.length < 5) { out[+s] = { knee, n: B.length }; continue; } const c = (k) => med(B.map((b) => b[k])), ft = (k) => [0, 1, 2, 3].map((i) => +med(B.map((b) => b[k][i])).toFixed(2));
  out[+s] = { hips: R(clamp(c('hips'), -8, 18)), roll: R(clamp(c('roll'), -5, 5)), spine: R(clamp(c('spine'), -12, 10)), chest: R(clamp(c('chest'), -14, 8)), neck: R(clamp(c('neck'), -12, 5)), head: R(clamp(c('head'), -20, 4)), foot: [ft('fl'), ft('fr')], knee, n: B.length };
}
const HERE = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(HERE, 'neutral.json'), '{\n' + Object.entries(out).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
fs.writeFileSync(path.join(HERE, 'actors.txt'), '# the recordings neutral.json was measured from\n' + Object.entries(used).map(([, v]) => [...v].join(' ')).join('\n') + '\n');
console.log(Object.keys(out).length + ' actors');
