// For the drafts only: bend the finished soup with the rig (the same arithmetic the phone does).
import { mMul, mTRS, mInv, mPoint } from '../sculpt/sdf.mjs';
/** pose: { bone: { rot: [x, y, z] added to the rest rotation, pos: [x, y, z] added to the rest position } } -> a posed copy */
export function posed(S, pose) {
  const W = {}, M = [];
  for (const b of S.rig.bones) { const q = pose[b.name] || {}, r = q.rot || [0, 0, 0], p = q.pos || [0, 0, 0], l = mMul(mTRS([b.pos[0] + p[0], b.pos[1] + p[1], b.pos[2] + p[2]], b.rot, 1), mTRS([0, 0, 0], r, q.s || 1)); W[b.name] = b.parent ? mMul(W[b.parent], l) : l; M.push(mMul(W[b.name], mInv(b.world))); }
  const v = S.v.map((c) => { const w = Array.isArray(c.w) ? c.w : Object.entries(c.w).map(([n, x]) => [S.rig.index(n), x]); let s = 0; const o = [0, 0, 0]; for (const [i, k] of w) { const q = mPoint(M[i], c.p); s += k; o[0] += q[0] * k; o[1] += q[1] * k; o[2] += q[2] * k; } return { ...c, p: o.map((x) => x / s) }; });
  return { v, tri: S.tri, rig: S.rig, W };
}
