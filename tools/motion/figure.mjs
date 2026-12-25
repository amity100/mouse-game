// Our people as a wooden mannequin with their real proportions (for contact sheets): left limbs blue, right orange, palms light, nose red.
import { BI, fk, NB } from './rig.mjs';
import { add, mul, sub, qrot, qmul, qx } from './mathq.mjs';

const PAL = [[0xcfc9bd, 0x4f9dff, 0xff9a3c, 0xffe9d0], [0x9fb59f, 0x35c9b0, 0xe05a7a, 0xffe9d0]];
/** P, Q: world positions and turns of the 19 bones */
export function figure(rig, P, Q, o = {}) {
  const parts = [], c = PAL[o.who || 0], k = rig.name === 'baby' ? 0.5 : 1, at = (b, v) => add(P[BI[b]], qrot(Q[BI[b]], v));
  for (const [b, y, w, f, bk] of rig.body) parts.push({ k: 'e', c: at(b, [0, y, (f - bk) / 2]), r: [w, 1.9 * k, (f + bk) / 2], q: Q[BI[b]], col: c[0] });
  parts.push({ k: 'c', a: P[BI.neck], b: P[BI.head], r: 1.0 * k, col: c[0] });
  parts.push({ k: 'e', c: at('head', rig.head.c), r: [rig.head.r * 0.86, rig.head.r * 1.05, rig.head.r * 0.95], q: Q[BI.head], col: c[0] }, { k: 'e', c: at('head', [0, rig.head.c[1] - 0.3 * k, rig.head.c[2] + rig.head.r]), r: [0.4 * k, 0.55 * k, 0.5 * k], q: Q[BI.head], col: 0xd04040 });
  for (const s of [-1, 1]) parts.push({ k: 'e', c: at('head', [s * 0.85 * k, rig.head.c[1] + 0.35 * k, rig.head.c[2] + rig.head.r * 0.86]), r: [0.32 * k, 0.36 * k, 0.2 * k], q: Q[BI.head], col: 0x20242c });
  for (const [L, s, col] of [['L', 1, c[1]], ['R', -1, c[2]]]) {
    parts.push({ k: 'c', a: P[BI['clav' + L]], b: P[BI['sh' + L]], r: 1.0 * k, col: c[0] }, { k: 'c', a: P[BI['sh' + L]], b: P[BI['el' + L]], r: rig.armR, col }, { k: 'c', a: P[BI['el' + L]], b: P[BI['hand' + L]], r: rig.foreR, col });
    const H = Q[BI['hand' + L]]; parts.push({ k: 'b', c: at('hand' + L, [0, -1.25 * k, 0]), s: [1.5 * k, 2.3 * k, 0.5 * k], q: H, col }, { k: 'b', c: at('hand' + L, [0, -1.2 * k, 0.27 * k]), s: [1.1 * k, 1.7 * k, 0.12 * k], q: H, col: c[3] }, { k: 'c', a: at('hand' + L, [s * 0.6 * k, -0.5 * k, 0.1]), b: at('hand' + L, [s * 1.15 * k, -1.35 * k, 0.35 * k]), r: 0.26 * k, col: c[3] });
    if (o.legs !== false) {
      parts.push({ k: 'c', a: P[BI['hip' + L]], b: P[BI['knee' + L]], r: rig.thighR * 0.92, col }, { k: 'c', a: P[BI['knee' + L]], b: P[BI['ankle' + L]], r: rig.thighR * 0.72, col });
      const h = rig.sole.heel, t = rig.sole.toe; parts.push({ k: 'b', c: at('ankle' + L, [0, -rig.ankle + 0.42 * k, (h[2] + t[2]) / 2]), s: [1.7 * k, 0.84 * k, t[2] - h[2]], q: Q[BI['ankle' + L]], col: o.on?.[s > 0 ? 0 : 1] > 0.5 ? 0x8fe08f : col });
    }
  }
  return parts;
}
/** a frame of a Motion whose legs are solved */
export function figureOf(m, f, o = {}) { const { P, Q } = fk(m.rig, m.getP(f), (b) => m.getQ(f, b), [], [], 0, NB); return { P, Q, parts: figure(m.rig, P, Q, { ...o, on: [m.on[0][f], m.on[1][f]] }) }; }
export const moveParts = (parts, q, c) => { for (const p of parts) { for (const k of ['a', 'b', 'c']) if (p[k] && typeof p[k] !== 'number') p[k] = qrot(q, sub(p[k], c)); if (p.k !== 'c') p.q = qmul(q, p.q || [0, 0, 0, 1]); } return parts; };
