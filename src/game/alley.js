// ACT 3 - "Vico del Forno": out of the trattoria's back door into the night alley of the owner's picture (src/look/alley.js builds
// it). The head chef bursts out after him, out of his mind, the pan in his fist: MI HAI DISTRUTTO IL RISTORANTE, TOPO MALEDETTO!
// The rat goes UP - the way a rat goes up a house, not the way a man does (v29: ONE climb, no film in the middle of it): a crate of
// empties, a wine barrel, the red-and-white awning - each leap the player's own, a missed one a scramble -; then THE THREE PIPES, side
// by side, all the way up the house: they are the three lanes, the lens looks up them from under him, the chef right behind; over the
// gutter onto the edge of the tiles and along it; and out along the builders' power cable to the head of the scaffold. The chef goes
// after him the way a MAN can go up that wall: from the street - a pan flung up at the awning - to the foot of the big drainpipe and up
// it under the rat (a pan flung up the pipes; his weight bursts a joint; right under the top his hand comes up for him), hand over hand
// along the gutter beside him; at its end he whips the cable the rat is out on (over the wave), goes out along it and over the
// scaffold's guard rail onto the deck behind him. Then the gate onto the roof, the
// builders' plank laid over the parapet - and THE SLOT between the houses: jump at the very end of the plank (too soon and he comes
// down in the slot), and in the air the chef, who has thrown himself after him, grabs for him: twist away. On the far roof the
// alley's rats cheer; the chef hangs off a washing line.
//   alley   (cine) the door, the rant (Italian, and in Hebrew), the red house and the rat's way up it
//   climb   (run)  the street, the crate, the barrel, the awning, the three pipes, over the gutter
//   climb2  (run)  along the edge of the roof, the cable (the whip), the top tube, the deck, the gate, the roof
//   leap    (run)  the run-up, the plank, the slot, the grab in the air
//   cheer   (cine) the rats; the chef on the line
// Two routes: UP (a Path3 - 3D distance, up walls and along the cable) from the door to the roof, and ROOF (a Path, as every run
// had) from the gate over the slot - the leap's numbers (its jump window, the grab) are the ones that were tuned on it. They meet on
// the roof at SEAM, the same point going the same way.
// The set itself (its mood, lights, sky) goes in and out from update() only: it runs after the dining's update has handed its own
// mood back, so ours is the last word.
import { blind } from '../engine/flat.js';
import { MIRROR_LAYER } from '../look/floor.js';
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Path3 } from './path3.js';
import { Hazard } from './hazards.js';
import { Chaser } from './actors.js';
import { L } from '../world/layout.js';
import { Mouse } from '../world/mouse.js';
import { HP } from '../world/human.js';
import { poseSnap, poseBlend } from './uproaracts.js';
import { buildClimber } from '../film/climber.js';
import { FacetBuilder } from '../engine/pbr.js';
import { F as FP, VFACET, fmesh } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { buildAlleySet, ALLEY, cableAt } from '../look/alley.js';
import { clamp, lerp, smooth, damp } from '../engine/util.js';

const A = ALLEY, S = A.scaf, R = A.route, U = A.up, [OX, OY, OZ] = A.O, PI = Math.PI;
const GRAV = 66;      // (the game's gravity - the rat's own hop)
const thing = (fn, mat = VFACET) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(mat); m.castShadow = true; return m; };

export function buildAlley(game, X = {}) {
  const scene = game.scene, mouse = game.mouse, dir = game.director, app = game.app, SP = X.speed ?? 17, CAM = X.cam || {};
  const au = () => game.audio;
  const SET = game.app.early?.alley || buildAlleySet(game);
  const root = new THREE.Group(); root.name = 'alleyPlay'; root.visible = false; scene.add(root);
  const P = (x, z, r = 0) => ({ x: OX + x, z: OZ + z, r });
  const Q = (x, y, z, o = {}) => ({ x: OX + x, y: OY + y, z: OZ + z, ...o });

  // ================================================================== UP: the rat's way up (on the props ALLEY.up places)
  const Y2 = A.roofL2.y, YB = A.roofB.y, AW = U.awn, RX = A.xR + U.front, XO = S.x0 + 0.6, B = U.bin, C = U.crate;
  const awY = (x) => AW.v - (AW.drop - 0.6) * (x - A.xR - 0.6) / (AW.d - 0.6) + 0.18;      // (the canvas under him, x out from the wall)
  const awF = (() => { const dx = -10, dz = 12, l = Math.hypot(dx, dz); return dz / l; })(), AWB = awF * (AW.drop - 0.6) / (AW.d - 0.6);      // (across his way the awning falls to the street)
  const cab = (t, o = {}) => { const p = cableAt(t); return { x: OX + p[0], y: OY + p[1] + 0.4, z: OZ + p[2], ...o }; };
  const EX = A.xR + 4.6, EY = 142.5, EB = 20 / 48, CT0 = 0.2;      // (the edge of the red house's tiles: its line, its height there, its fall; and where on the cable he lands)
  const WALL = [-1, 0];      // (into R1: his belly to it)
  const UPPTS = [
    Q(40, 0, A.door.z, { name: 'door' }),
    Q(12, 0, A.door.z, { r: 12 }),
    Q(2, 0, 29, { name: 'g2' }),
    Q(C.x + 1, C.s + 0.12, C.z - 0.5, { hop: 2.2, lock: 1, name: 'crate' }), Q(C.x - 1.6, C.s + 0.12, C.z + 1.6, { lock: 1 }),
    Q(B.x + 2, B.h + 0.72, B.z - 1, { hop: 2.4, lock: 1, name: 'bin' }), Q(B.x - 1, B.h + 0.72, B.z + 1.5, { lock: 1 }),
    Q(-21, awY(-21), 46, { hop: 2.6, lock: 1, name: 'aw0' }), Q(-31, awY(-31), 58, { bank: AWB, name: 'aw1' }),
    Q(RX, 39.5, U.p1, { hop: 1.6, lock: 1, face: WALL, name: 'p1a' }), Q(RX, 131, U.p1, { face: WALL, name: 'p1b' }),
    Q(A.xR + 9.7, 138.4, U.p1 + 2.6, { hop: 0.5, lock: 1, face: WALL, name: 'lip' }), Q(A.xR + 8.8, 141.9, U.p1 + 4.2, { lock: 1, face: WALL }),      // (out round the gutter, over its rim)
    Q(EX, EY, 78, { lock: 1, name: 'eave0' }), Q(EX, EY, 103.5, { bank: EB, name: 'eave1' }),
    cab(CT0, { hop: 1.4, lock: 1, name: 'cab0' }), ...[0.32, 0.44, 0.56, 0.68, 0.8, 0.9].map((t) => cab(t, { lock: 1 })), cab(1, { lock: 1, name: 'cab1' }),
    Q(XO, 145.45, 138.6, { hop: 0.8, lock: 1, name: 'tube0' }), Q(XO, 145.45, 143.6, { lock: 1 }),
    Q(16.5, 135.6, 148, { hop: 1.2, lock: 1, name: 'deck' }), Q(35.4, 135.95, R.gz, { lock: 1, name: 'gate' }),
    Q(R.rx, Y2, R.gz, { r: 9 }), Q(R.rx, Y2, 162, { name: 'seam' }),
  ];
  const UP = new Path3(UPPTS);
  const m = { ...UP.marks }, at = (name, d = 0) => m[name] + d;
  const _f = {}, _g = {};
  /** a point on UP: s along it, lat across it (the lanes), on the surface (the awning's tilt included) */
  const W = (s, lat, out = new THREE.Vector3()) => { const f = UP.at(s, _g); return out.set(f.x + f.rx * lat, f.y + (f.bank || 0) * lat, f.z + f.rz * lat); };

  // ================================================================== ROOF: from the gate over the slot (as tuned)
  const PL0 = Y2 + 0.6, PL1 = Y2 + 3.2, RING = 252.5;      // (the plank: from the roof up over the parapet)
  const yR = (s) => {
    if (m.p0 === undefined || s < m.p0 - 0.6) return Y2;
    if (s < m.p0) return lerp(Y2, PL0, smooth((s - m.p0 + 0.6) / 0.6));
    if (s < m.p1) return lerp(PL0, PL1, (s - m.p0) / (m.p1 - m.p0));
    if (s < m.land) return lerp(PL1, YB, smooth((s - m.p1) / (m.land - m.p1)));      // (over the slot: nothing under him - the slot's own test)
    return YB;
  };
  const ROOF = new Path([P(35, R.gz), P(R.rx, R.gz, 9), P(R.rx, 268)], yR);
  const sNear = (x, z, from = 0) => { let best = from, bd = 1e9; for (let i = Math.floor(from / 0.2); i < ROOF.n; i++) { const d = (ROOF.xs[i] - OX - x) ** 2 + (ROOF.zs[i] - OZ - z) ** 2; if (d < bd) { bd = d; best = i * 0.2; } if (bd < 0.05 && d > 9) break; } return best; };
  m.seamR = sNear(R.rx, 162); m.p0 = sNear(R.rx, R.p0, m.seamR); m.p1 = sNear(R.rx, R.p1, m.p0); m.land = sNear(R.rx, R.land, m.p1); m.end = sNear(R.rx, 245, m.land);
  const WR = (s, lat, out = new THREE.Vector3()) => { const f = ROOF.at(s, _g); return out.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); };
  // the chef's own way off the scaffold's top onto the roof: through the gate, and wide of the rat's way - round the crate of tiles,
  // beside the plank (CP is where he runs: the chase keeps him to it - chef.side small)
  const CP = new Path([P(17.5, 143), P(22, R.gz, 4), P(37, R.gz), P(42, R.gz + 1.5, 4), P(R.rx - 7.5, R.gz + 12, 6), P(R.rx - 7.5, 268)], (s) => { const x = CP.xs[clamp(Math.round(s / 0.2), 0, CP.n - 1)] - OX; return x < 32.6 ? Y2 + 0.6 : x < 38.2 ? Y2 + 0.95 : Y2 + 0.05; });      // (the deck's planks, the plank through the gate, the roof)
  const CPE = CP.nearest(OX + R.rx - 7.5, OZ + R.p0 + 1), CPF = CP.nearest(OX + R.rx - 7.5, OZ + R.gz + 19);
  // the opening shot: out of the door (s 0 is in the doorway) to a skid, a look back, and away at a run
  const SKID = 16, ACC = 0.3, TB = 0.45, TO = TB + 0.45, TE = TO + 2.1, RUN0 = TE, CD = RUN0 + 1.15;      // (v56: TB the door bursts open, TO he is out, TE the rant ends - no dead air before or after)
  const ratS = (t) => { const u = t - RUN0; if (u <= 0) return SKID; return SKID + (u < ACC ? SP * u * u / (2 * ACC) : SP * (u - ACC / 2)); };
  m.go = ratS(CD);

  // ================================================================== the chef (the pan in his fist)
  const BACK = 27;      // (on the street he is behind the lens: heard, and his pans come over it)
  const chef = new Chaser(game, 'chef', 1); game.alleyChef = chef; chef.h.root.visible = false; chef.pan.visible = false; chef.back = BACK;
  { const r = 2.0, a = 0.126, x = 4.25 * r / 2.15, y = 1.1 * r / 2.15, pm = thing((b) => PR.fryingPan(b, 0, 0, 0, { r, color: 0x3a3a44, metal: 0.85, rough: 0.34 })); chef.pan.clear(); pm.rotation.z = -a; pm.position.set(4.3 - x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) - y * Math.cos(a), 0); chef.pan.add(pm); }      // (the pan he had in the kitchen; its handle lies along the group's x, his fist round it 4.3 from the middle)
  const BODY = buildClimber(game, chef.h);      // (his body: recorded movement, see src/film/climber.js)
  const CF = { backT: BACK, T: 0, TG: 0.6, r0: new THREE.Vector3(), rG: new THREE.Vector3(), v: new THREE.Vector3(), grab: null, gp: new THREE.Vector3(), gw: 0, yaw: 0, vt: 9, hT: 9, hv: 0, y2: 59, cEnd: 0 };
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3(), _sh = new THREE.Vector3(), _q = new THREE.Vector3(), _pole = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _mq = new THREE.Quaternion(), QWALL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  const _hq = new THREE.Quaternion(), _pd = new THREE.Vector3(), _hs = new THREE.Vector3(), _hd = new THREE.Vector3(), _hv = new THREE.Vector3();
  /** the pan: its pan at pos, the handle pointing back at `toward` (as Chaser carries it) */
  const panAt = (pos, toward) => { chef.pan.position.copy(pos); const d = _pd.copy(toward).sub(pos).normalize(); chef.pan.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(clamp(d.y, -1, 1)), 'YZX'); };
  const shoulder = (h, side, out) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); return out.setFromMatrixPosition(a.sh.matrixWorld); };
  /** the pan as his right hand has it (a hammer's grip; tip: how far it is tipped on towards the way his fingers point) */
  const PFIST = new THREE.Vector3(4.3, 0, 0);      // (where on the pan's handle the fist is)
  const panHand = (tip = 0.5) => { const h = chef.h, b = h.j.arms[1].hand, F = h.fist; b.updateWorldMatrix(true, false); b.getWorldQuaternion(_hq).multiply(_mq.setFromAxisAngle(_hd.set(0, 0, 1), tip)); chef.pan.quaternion.copy(_hq); chef.pan.position.set(F[0], F[1], F[2]).applyMatrix4(b.matrixWorld).sub(_hd.copy(PFIST).applyQuaternion(_hq)); };
  /** his right fist at H, the pan out beyond it (away from the shoulder) */
  const XF = { ck: 1, keep: [false, false], t: 9, snap: {}, rp: new THREE.Vector3(), off: new THREE.Vector3(), rq: new THREE.Quaternion(), q: new THREE.Quaternion(), H: new THREE.Vector3(), pole: new THREE.Vector3(), hasPole: false, side: -1, stamp: -1, frame: 0 };
  const holdPan = (h, H, pole = null, side = -1, ck = 1) => { shoulder(h, side, _hs); const d = _hd.copy(_hs).sub(H).normalize(); panAt(_hv.copy(H).addScaledVector(d, -4.3), _hs); h.reach(side, H, pole, ck);
    if (h === chef.h) { XF.H.copy(H); XF.hasPole = !!pole; if (pole) XF.pole.copy(pole); XF.side = side; XF.ck = ck; XF.stamp = XF.frame; } };
  // (v56) a change of what he is doing never snaps his body: from the pose he was in to the new one over a quarter second, the fist
  // with the pan kept on its mark
  const xfStart = () => { for (let i = 0; i < 2; i++) XF.keep[i] = AR[i].stamp === XF.frame - 1; if (!chef.h.root.visible) { XF.t = 9; return; } poseSnap(chef.h, XF.snap); XF.rq.copy(chef.h.root.quaternion); XF.rp.copy(chef.h.root.position); XF.t = 0; };
  const xfade = (dt) => {
    XF.frame++; if (XF.t >= 0.28) return; if (XF.t === 0) { XF.off.copy(XF.rp).sub(chef.h.root.position); if (XF.off.length() > 8) { XF.t = 9; return; } } const h = chef.h, w = smooth(XF.t / 0.28); XF.t += dt || 1 / 60;
    poseBlend(XF.snap, w); h.root.position.addScaledVector(XF.off, 1 - w); XF.q.copy(h.root.quaternion); h.root.quaternion.copy(XF.rq).slerp(XF.q, w); h.root.updateMatrixWorld(true);
    if (XF.stamp === XF.frame - 1 && chef.pan.visible) holdPan(h, XF.H.clone(), XF.hasPole ? XF.pole.clone() : null, XF.side, XF.ck);
    for (let i = 0; i < 2; i++) { const S = AR[i]; if (S.soft && XF.keep[i] && S.stamp === XF.frame - 1 && !S.pan) h.reach(i ? -1 : 1, _v.copy(S.rH), _w.copy(S.rP), S.ck); }      // (an arm of ours on its mark stays on it through the change)
  };
  const setMode = (mode, script = null, post = null, body = null) => { if (mode !== chef.mode) { xfStart(); BODY.cut(); } chef.mode = mode; chef.script = script; chef.post = post; chef.body = body || (mode === 'chase' ? runBody : null); chef.free = mode === 'chase'; if (mode === 'chase') chef.h.root.rotation.set(0, chef.h.root.rotation.y, 0); };

  // (v59) AN ARM TO ITS MARK, NEVER IN A JERK. soft: the mark itself is followed on a spring (a new mark - another mode's, a lane
  // locked - is gone to, not jumped to; its speed starts as the body's own); the reach never runs out in a snap (short of straight
  // it eases off: at the end of its length an elbow whips); and the elbow SWIVELS round the arm to where it should point, on a
  // spring too - an arm that swings through its hint's line, or a hint that swings through the arm's, never flips it (S.E: the way
  // it points, in his own space). A fresh arm (not ours the frame before) starts from where the pose has it.
  const AD = { hp: [new THREE.Vector3(), new THREE.Vector3()], ed: [new THREE.Vector3(), new THREE.Vector3()], dt: 0, rp: new THREE.Vector3(), rv: new THREE.Vector3(), f: -9 };
  const AR = [0, 1].map(() => ({ H: new THREE.Vector3(), V: new THREE.Vector3(), E: new THREE.Vector3(), w: 0, ck: 1, stamp: -9, rH: new THREE.Vector3(), rP: new THREE.Vector3(), pan: false, soft: false }));
  const _a0 = new THREE.Vector3(), _a1 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _a3 = new THREE.Vector3(), _a4 = new THREE.Vector3();
  const arm = (h, side, H, pole, pan = false, soft = true, fix = 0, T = null, tw = 1) => {      // (fix: its mark is a place in the world - else one he carries with him)
    const i = side > 0 ? 0 : 1, S = AR[i], r = h.root, dt = AD.dt, fresh = S.stamp < XF.frame - 1, a = h.j.arms[i]; S.stamp = XF.frame; const ck = S.ck = fresh && dt > 0 ? 0 : Math.min(1, S.ck + dt * 4 + (dt > 0 ? 0 : 1));      // (a fresh arm's collar bone comes over to the reach's in a quarter second)
    if (soft) {
      if (dt <= 0) { S.H.copy(H); S.V.set(0, 0, 0); } else if (fresh) { S.H.copy(AD.hp[i]).addScaledVector(AD.rv, dt); S.V.copy(AD.rv); }
      else { const w = 18; S.V.addScaledVector(_a0.copy(H).sub(S.H), w * w * dt).addScaledVector(_a1.copy(S.V).addScaledVector(AD.rv, fix - 1), -2 * w * dt); S.H.addScaledVector(S.V, dt); if (fix > 0) { S.H.lerp(H, fix * fix); if (fix >= 1) S.V.set(0, 0, 0); } }
      H = _a3.copy(S.H);
    }
    h.reach(side, H, null, ck);      // (his collar goes with the reach: the shoulder is measured where it will be)
    shoulder(h, side, _sh); const d = _a0.copy(H).sub(_sh), dl = d.length(); if (!soft) { if (dl > 11.3) H.copy(_sh).addScaledVector(d, 11.3 / dl); }      // (on his holds: to the hold, as far as an arm goes - never quite straight: the elbow has somewhere to go)
    else if (dl > 10.9) H.copy(_sh).addScaledVector(d, (10.9 + 0.45 * (1 - Math.exp(-(dl - 10.9) / 0.45))) / dl);
    const E = S.E, s0 = r.worldToLocal(_a0.copy(_sh)), ax = r.worldToLocal(_a1.copy(H)).sub(s0).normalize(), n = r.worldToLocal(_a2.copy(pole)).sub(s0);
    n.addScaledVector(ax, -n.dot(ax)).normalize();
    if (fresh && dt > 0) { E.copy(AD.ed[i]); S.w = 0; }
    E.addScaledVector(ax, -E.dot(ax));
    if (dt <= 0 || E.lengthSq() < 1e-4) E.copy(n);
    else { E.normalize(); const an = Math.acos(clamp(E.dot(n), -1, 1)); if (an > 2.9) E.addScaledVector(_a4.crossVectors(ax, E), 0.3);
      S.w = damp(S.w, Math.min(0.28, 0.02 + (soft ? 0.3 : 0.8) * an) * smooth((dl - 2) / 3), soft ? 22 : 45, dt); S.w = Math.min(S.w, 0.02 + 0.5 * an); E.lerp(n, Math.min(1, S.w * 60 * dt / Math.max(an, 1e-3))).normalize(); }      // (a little each frame, easing in to where it should point; folded right up - the hand going by the shoulder - it is left where it is: pulled round after the arm's line there, it whips)
    r.localToWorld(_a2.copy(E).multiplyScalar(80).add(s0)); S.rH.copy(H); S.rP.copy(_a2); S.pan = pan; S.soft = soft; if (pan) holdPan(h, H, _a2, side, ck); else h.reach(side, H, _a2, ck); if (T && tw > 0.01) fistOn(h, side, H, _a2, T, tw, ck);
  };
  /** a hand ROUND what it holds: the fist lies along the thing (T: the way the thumb's side of it points), as far as a wrist goes, the fingers going on as the forearm comes; the arm makes up for what the turned hand takes away. w: how much of this */
  const FG = { e: new THREE.Vector3(), f: new THREE.Vector3(), t: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), h: new THREE.Vector3(), qe: new THREE.Quaternion(), q: new THREE.Quaternion(), m: new THREE.Matrix4() };
  const fistOn = (h, side, H, pole, T, w, ck) => {
    const a = h.j.arms[side > 0 ? 0 : 1], G = FG, hs = h.opt.handScale || 1;
    for (let n = 0; n < 2; n++) {
      a.hand.updateWorldMatrix(true, false); G.f.setFromMatrixPosition(a.hand.matrixWorld).sub(G.e.setFromMatrixPosition(a.el.matrixWorld)).normalize(); a.el.getWorldQuaternion(G.qe);
      const d = G.t.copy(T).dot(G.f), dc = clamp(d, -0.6, 0.6); G.t.addScaledVector(G.f, -d); if (G.t.lengthSq() < 1e-4) return; G.t.normalize().multiplyScalar(Math.sqrt(1 - dc * dc)).addScaledVector(G.f, dc);
      G.y.copy(G.f).addScaledVector(G.t, -G.f.dot(G.t)).normalize().negate(); G.x.copy(G.t).multiplyScalar(side > 0 ? 1 : -1); G.z.crossVectors(G.x, G.y); G.q.setFromRotationMatrix(G.m.makeBasis(G.x, G.y, G.z)); if (w < 1) G.q.copy(_mq.copy(G.qe).slerp(G.q, w));
      h.reach(side, G.h.copy(H).addScaledVector(G.f, 1.6 * hs).sub(G.x.set(0, -1.46, 0.675).multiplyScalar(hs).applyQuaternion(G.q)), pole, ck);
    }
    a.el.getWorldQuaternion(G.qe); a.hand.quaternion.copy(G.qe.invert()).multiply(G.q);
  };
  const armTock = () => { const h = chef.h, r = h.root; r.updateMatrixWorld(true); for (let i = 0; i < 2; i++) { const a = h.j.arms[i]; AD.hp[i].setFromMatrixPosition(a.hand.matrixWorld); AD.hp[i].addScaledVector(_a1.copy(AD.hp[i]).sub(_a2.setFromMatrixPosition(a.el.matrixWorld)).normalize(), _a3.set(0, -1.6, 0).applyMatrix4(a.hand.matrixWorld).distanceTo(AD.hp[i])); r.worldToLocal(AD.ed[i].setFromMatrixPosition(a.el.matrixWorld)).sub(r.worldToLocal(_a0.setFromMatrixPosition(a.sh.matrixWorld))); } };      // (each frame, once he is posed: where his hands and elbows are - a fresh arm starts there)
  const armTick = (dt) => { const r = chef.h.root.position; AD.dt = dt || 0; if (dt > 0 && AD.f === XF.frame - 1 && r.distanceTo(AD.rp) < 3) AD.rv.copy(r).sub(AD.rp).multiplyScalar(1 / dt); else AD.rv.set(0, 0, 0); AD.rp.copy(r); AD.f = XF.frame; };      // (each frame, before he is posed: the frame's time, the body's speed)
  /** running (the street, the deck, the roof): W.d goes on by as much as he gets on */
  const RW = { d: 0, low: 0.8, up: 0, left: 0, ex: 0, ey: 0, x: 0, z: 0, f: -9 };
  const runBody = (dt) => {
    const r = chef.h.root, p = chef.h.pose, mp = mouse.root.position, s = Math.hypot(r.position.x - RW.x, r.position.z - RW.z); if (RW.f === XF.frame - 1 && s < 4) RW.d += s; RW.x = r.position.x; RW.z = r.position.z; RW.f = XF.frame;
    let dy = Math.atan2(mp.x - r.position.x, mp.z - r.position.z) - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); RW.left = clamp(dy, -0.7, 0.7); RW.up = -0.12;
    const F = BODY.m.face; F.mouth = 0.6 + 0.35 * Math.abs(Math.sin(chef.t * 9)); F.brow = 1; F.eye = 1.2; p.gripR = 1; BODY.run(dt, RW);
  };
  // ---- on the street under the red house: he cannot go up a crate and a bin. He runs wide round them (wide of the lens too, and
  // clear of the awning: it is lower than his hat) to the foot of the big drainpipe, flinging a pan up at the awning as he goes.
  // Where he is, is a function of where the rat is: at the pipe as the rat leaves the awning for it.
  // (BEL.thr: the time since a throw began; the pan in his fist is gone from the release until he has another out of his apron)
  const BEL = { p: new THREE.Vector3(), thr: -1, move: 0, s: 0, s0: 0, way: [[0, 0], [4.4, 40], [0.5, 49], [0, 57], [-12, 71.5], [A.xR + 12.4, U.p1 + 2.8]], len: [] };
  const toBelow = (s, x, z) => { BEL.s = BEL.s0 = Math.min(s, at('aw1', -24)); BEL.way[0] = [x - OX, z - OZ]; BEL.len = BEL.way.map((q, i, w) => i ? Math.hypot(q[0] - w[i - 1][0], q[1] - w[i - 1][1]) : 0); BEL.thr = -1; BEL.move = 0; setMode('below', belowScript, belowPost); };
  const belowAt = (s, out) => {
    const tot = BEL.len.reduce((a, b) => a + b, 0), u = clamp((s - BEL.s0) / (at('aw1', -7) - BEL.s0)); let d = tot * (1.15 * u - 0.15 * u ** 5), i = 1;      // (flat out, easing up at the pipe)
    d = clamp(d, 0, tot); while (i < BEL.len.length - 1 && d > BEL.len[i]) d -= BEL.len[i++];
    const a = BEL.way[i - 1], b = BEL.way[i], k = d / BEL.len[i]; return out.set(OX + lerp(a[0], b[0], k), OY, OZ + lerp(a[1], b[1], k));
  };
  const _ps = {};
  function belowScript(p, t, dt) {
    const r = chef.h.root, mp = mouse.root.position, d1 = dt || 1 / 60, a = belowAt(BEL.s - 1.5, _v), b = belowAt(BEL.s + 1.5, _w), at2 = belowAt(BEL.s, BEL.p);
    const step = a.distanceTo(b) / 3 * SP * d1, near = smooth((at2.distanceTo(belowAt(1e9, _q)) - 0.5) / 4), yaw = step > 0.02 ? Math.atan2(b.x - a.x, b.z - a.z) : -PI / 2;
    BEL.move = damp(BEL.move, step / d1 > 4 ? 1 : 0, 6, d1);
    r.position.copy(BEL.p); r.rotation.set(0, lerp(-PI / 2, yaw, near), 0);      // (the way he runs; at the pipe, to the wall)
    if (BEL.thr >= 0) BEL.thr += d1;
    p.aLp = 0.5; p.aLe = 1.1; p.lean = -0.04;      // (standing at the pipe's foot: his arms in - the wall is right there)
    if (BEL.move > 0.02) { for (const k in p) if (typeof p[k] === 'number') _ps[k] = p[k]; chef.phase += d1 * 10.5; HP.run(p, chef.phase, 0.75 * (0.4 + 0.6 * near)); p.lean = 0.1 * near; const nw = 1 - smooth(Math.abs(BEL.p.z - OZ - 43) / 9 - 0.4); p.aLa = lerp(p.aLa, -0.15, nw); p.aLe = lerp(p.aLe, 1.5, nw);      // (between the crate and the scaffold's foot: his free arm in)
      const w = smooth(BEL.move); if (w < 1) for (const k in _ps) p[k] = lerp(_ps[k], p[k], w); }      // (out of his run into his stand, not from the one to the other in a frame)
    p.headP = -0.55; p.brow = 1; p.eye = 1.25; p.mouth = 0.5 + 0.45 * Math.abs(Math.sin(t * 10)); p.gripR = 1;
    const T = BEL.thr; if (T >= 0 && T < 0.7) { const k = smooth(T / 0.3) * (1 - smooth((T - 0.45) / 0.25)); p.twist = lerp(p.twist, -0.35, k); p.lean -= 0.15 * k; }
  }
  function belowPost(h, t) {
    shoulder(h, -1, _sh); const mp = mouse.root.position, T = BEL.thr, r = h.root.position;
    const up = _q.set(mp.x - _sh.x, mp.y - _sh.y, mp.z - _sh.z).normalize();
    let H;
    const nr = smooth((BEL.p.distanceTo(belowAt(1e9, _w)) - 1) / 8); H = _h.set(_sh.x + up.x * 1.5 * nr + 2.5 * (1 - nr), _sh.y + (7.5 + 0.8 * Math.sin(t * 11)) * nr, _sh.z + up.z * 1.5 * nr + 2.5 * (1 - nr));      // (shaking it up at him; down by his side as he comes to the pipe)
    if (T >= 0 && T < 0.9) {      // the throw: back over his shoulder, then up and through at him - and back up
      const back = _v.set(_sh.x - up.x * 4, _sh.y + 5, _sh.z - up.z * 4), thru = _w.set(_sh.x + up.x * 7, _sh.y + up.y * 7 + 2, _sh.z + up.z * 7);
      H.lerp(back.lerp(thru, smooth((T - 0.22) / 0.16)), smooth(T / 0.15) * (1 - smooth((T - 0.5) / 0.4)));
    }
    h.root.updateMatrixWorld(true); arm(h, -1, H, _pole.set(r.x - up.z * 6, r.y + 16, r.z + up.x * 6), true);
    chef.pan.visible = !(T >= 0.3 && T < 1.4);
  }
  const chefHand = (out) => { shoulder(chef.h, -1, out); out.y += 7; return out; };

  // ---- ON THE HOUSE (v58, the owner: "no glitches, never into the wall, moves that make sense, moves the player can see and
  // dodge"). He goes up after the rat the way a man can: UP THE BIG DRAINPIPE, hands round it, boots on it, his belly well out from
  // the wall (past the air-conditioner, which is beside it, not in his way); onto THE GUTTER and along it hanging by his hands, legs
  // loose - while the rat runs the sill and the corner pipes below him; at the gutter's end the builders' CABLE is just under his
  // hand: he whips it (the rat is out on it), then goes out along it hand over hand; from its end onto THE SCAFFOLD'S TOP TUBE and
  // over the guard rail onto the deck. Everything he does is a function of where the rat is (cOf: how far along his own way, CW, he
  // is by then) - so a rewind, a retry, a slower frame all find him where he would be - and every hand and boot is on a hold that
  // is really there (HL / FL: each one's holds in order, and the c at which it takes each; between two it swings across, lifted
  // off; never both hands at once). The tools' probe measures his whole surface against the set, every frame.
  const CL = { on: false, vault: -1 };      // (what the opening still sets, from when he went up the scaffold)
  const XB = A.xR + 12.4, YG = 110.2, ZG = 98, PH = A.xR + 3.75, GX = A.xR + 9.15, GY = 141.0, HC = 30.5, T0 = 0.38, T1 = 0.7, KR = 2, XS = 3.7, YS = 120.5, ZV = 143, RLX = XO - 1.05, RLY = 148.9, RLM = 142.4;
  const ZO = (c) => 0.5 + 2.3 * (1 - smooth((c - 22) / 10)) - 2.1 * smooth((c - 58) / 6) * (1 - smooth((c - 91) / 6)) - 0.5 * smooth((c - 96) / 8);      // (his body's line beside the pipe's: clear of the awning's corner low down, of the air-conditioner higher up)
  const CYAW = Math.atan2(U.cab.b[0] - U.cab.a[0], U.cab.b[2] - U.cab.a[2]);
  const cabV = (t, o = new THREE.Vector3(), dy = 0) => { const p = cableAt(t); return o.set(OX + p[0], OY + p[1] + dy, OZ + p[2]); };
  const CW = new Path3([Q(XB, 0, U.p1, { name: 'foot' }), Q(XB, YG, U.p1, { r: 4, name: 'top' }), Q(XB, YG, ZG, { r: 3, name: 'gut' }),
    ...[T0, 0.55, T1].map((t, i) => { const p = cableAt(t); return Q(p[0] - Math.cos(CYAW) * KR, p[1] - HC, p[2] + Math.sin(CYAW) * KR, i === 0 ? { r: 5, name: 'cb0' } : i === 2 ? { r: 4, name: 'cj' } : {}); }), Q(XS, 113.5, 136, { r: 4, name: 'p2' }), Q(XS, YS, ZV, { name: 'rail' })]);      // (under the cable a little to his right of it: his hat goes by it; cj: off the cable's line, out from under it to its far side, low: it goes by his shoulder; then up outside the guard rail)
  const CWM = CW.marks;
  const cWhere = (fn, from = 0) => { for (let i = Math.round(from / 0.2); i < CW.n; i++) if (fn(i)) return i * 0.2; return CW.length; };
  const cY = (y) => cWhere((i) => CW.ys[i] >= OY + y), cZ = (z) => cWhere((i) => CW.zs[i] >= OZ + z), cT = (t) => t <= T0 ? CWM.cb0 : cWhere((i) => CW.xs[i] >= OX + cableAt(t)[0] - Math.cos(CYAW) * KR, CWM.cb0), cZr = (z) => cWhere((i) => CW.zs[i] >= OZ + z, CWM.cj);
  const WHIP = { t: 0.14, T: 9, len: Math.hypot(U.cab.b[0] - U.cab.a[0], U.cab.b[1] - U.cab.a[1], U.cab.b[2] - U.cab.a[2]), go: 0.6, hit: 0.5 };
  const HL = [[], []], FL = [[], []], C101 = cY(101);      // (0: his left - the +z side on the pipe -, 1: his right)
  const TUP = new THREE.Vector3(0, 1, 0), TZ = [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, 1)], TCAB = new THREE.Vector3(-Math.sin(CYAW), 0, -Math.cos(CYAW)), TRAIL = [TZ[1], TZ[0]];      // (how a fist lies on each hold - the way its thumb points: up the pipe; along the gutter, his thumbs towards each other; back along the cable; along the guard rail)
  const grip = (L, c, x, y, z, o = {}) => L.push({ c, p: x === null ? null : new THREE.Vector3(OX + x, OY + y, OZ + z), sw: 3, n: [1.3, 0.7, 0], T: TUP, ...o });
  {
    // the drainpipe: hands 6 apart in turn, each one's holds 12 apart, taken at arm's length above him; the boots the same, low
    for (let i = 0; i < 2; i++) for (let y = 22 + 6 * i; y <= 124.5; y += 12) grip(HL[i], y - 27.5, PH, y, U.p1 + (i ? -0.75 : 0.75), { sw: 4.5 });
    grip(HL[0], 101.5, PH, 128, U.p1 + 0.75, { sw: 4.5 });
    for (let i = 0; i < 2; i++) {      // (from the street - the first step up is a short one -, and at the pipe's head the boots let go: he hangs)
      grip(FL[i], -9, XB + 0.3, 1.25, U.p1 + 2.8 + (i ? -1.9 : 1.9)); grip(FL[i], i ? 7 : 3.5, RX + 1.0, i ? 18 : 14, U.p1 + (i ? -1.0 : 1.0), { sw: 3, n: [1.6, 0.5, 0] });
      for (let y = 24 + 6 * i; y <= 108; y += 12) grip(FL[i], y - 11.5, RX + 1.0, y, U.p1 + (i ? -1.0 : 1.0), { sw: 5, n: [1.6, 0.5, 0] }); grip(FL[i], i ? 103 : 106, null, 0, 0, { sw: 5 });
    }
    // off the pipe's head onto the gutter (the right hand first, as he comes up under it), and along it: the left hand leads
    const up = { n: [0.5, 1.2, 0] };
    grip(HL[1], cY(109.2), GX, GY, U.p1 - 2.5, { sw: 6, n: [1.5, 0.6, 0], T: TZ[1] });
    for (let k = 0; k < 5; k++) grip(HL[0], cZ(k ? 73.9 + 5.4 * k : 74.2), GX, GY, 78.6 + 5.4 * k, { ...up, sw: k ? 2.4 : 4.5, T: TZ[0] });
    for (let k = 0; k < 4; k++) grip(HL[1], cZ(76.9 + 5.4 * k), GX, GY, 74.3 + 5.4 * k, { ...up, sw: 2.4, T: TZ[1] });
    // onto the cable (WHIP.t: where his left hand takes it for the whip), and out along it hand over hand
    const ch = (L, c, t, o) => { const p = cableAt(t); grip(L, c, p[0], p[1] - 0.35, p[2], { n: [0, -0.9, 0], T: TCAB, ...o }); };
    // (he comes to it from its near side and goes under it to the far one, facing along the wall still: the right hand, the wall's side, takes it first)
    ch(HL[0], CWM.gut + 0.3, WHIP.t, { sw: 0.2 }); ch(HL[1], CWM.gut + 8, 0.2, { sw: 5, n: [2, -2, 1] }); ch(HL[0], CWM.cb0 - 5, T0 + 0.083, { sw: CWM.cb0 - CWM.gut - 13.4 }); ch(HL[1], CWM.cb0 - 1, 0.33, { sw: 3.5 });
    for (let k = 1; T0 + 0.083 * k < T1 + 0.001; k++) ch(HL[k % 2], cT(T0 + 0.083 * k), T0 + 0.083 * (k + 1), { sw: 3.3 });
    // the scaffold, from outside: the right hand off the cable to the guard's middle rail, the left after it; the right up to the top rail
    grip(HL[1], CWM.p2, RLX - 0.3, RLM, ZV + 1, { n: [-0.6, -2.5, 0], sw: 6, T: TRAIL[1] }); grip(HL[0], CWM.p2 + 6.5, RLX, RLM, ZV - 2.2, { n: [-1, 1.2, 0.5], sw: 6, T: TRAIL[0] }); grip(HL[1], CWM.rail - 0.4, RLX, RLY, ZV + 4.6, { n: [-1.2, 0.6, 0], sw: 2.2, T: TRAIL[1] });
  }
  /** a limb on its list: out = where it is at c; returns how much it is ON holds (0: loose - the list's null stretches) */
  const _la = new THREE.Vector3(), _lb = new THREE.Vector3(), _lc = new THREE.Vector3(), _lq = new THREE.Quaternion();
  const limb = (L, c, free, out) => { limb.sw = 0;
    let k = 0; while (k < L.length - 1 && L[k + 1].c <= c) k++;
    const a = L[k], b = L[k + 1], pa = a.p || free;
    if (!b || c <= b.c - b.sw) { out.copy(pa); limb.on = a.p ? 1 : 0; limb.T.copy(a.T); limb.w = 1; return limb.on; }
    const w = smooth((c - (b.c - b.sw)) / b.sw), pb = b.p || free, l = Math.sin(PI * w) * Math.min(1.5, pa.distanceTo(pb) * 0.22);
    out.lerpVectors(pa, pb, w); out.x += b.n[0] * l; out.y += b.n[1] * l; out.z += b.n[2] * l; limb.on = 0; limb.T.lerpVectors(a.T, b.T, w); if (limb.T.lengthSq() < 0.01) limb.T.copy(b.T); limb.T.normalize(); limb.w = 1 - 0.65 * Math.sin(PI * w); limb.sw = w;      // (limb.on: planted on a hold, not between two; T: how the fist lies)
    return lerp(a.p ? 1 : 0, b.p ? 1 : 0, w);
  };
  limb.T = new THREE.Vector3(0, 1, 0); limb.w = 1; limb.on = 1; limb.sw = 0;
  // where he is on CW when the rat is at s on UP: keys [s, c], straight between them and then rounded off (no jerk in or out of a stop)
  const sT = at('p1a', 27), sJ = at('p1a', 43.5), sP = at('p1a', 59), sG = at('p1a', 82.5), sW = m.cab0 + (0.5 - CT0) / (1 - CT0) * (m.cab1 - m.cab0), KEYS = [];      // (the pan, the jet, the pigeons, his hand; the whip)
  const key = (s, c) => KEYS.push([s, c]), go = (c1, v) => { const [s0, c0] = KEYS[KEYS.length - 1]; key(s0 + (c1 - c0) / v * SP, c1); };
  key(at('aw1', -6), 0); key(sT - 20, 13); key(sT + 2, 13);      // up onto the pipe under him; stopped for the throw - all four on their holds at 13
  go(85, 28); key(sG + 5, 85);      // after him, gaining; stopped again - at 85 - with his left hand up for him
  go(99, 24); go(CWM.gut, 23);      // up to the gutter and along it, right on his heels: at its end as the rat is out on the cable
  key(sW + 1.5, CWM.gut); go(CWM.cb0, 22); go(CWM.cj, 24); go(CWM.rail, 22);      // the whip; out along the cable; onto the tube
  const sV0 = KEYS[KEYS.length - 1][0] + 3, VD = 1.1, sV1 = sV0 + VD * SP;
  const cLin = (s) => { if (s <= KEYS[0][0]) return KEYS[0][1]; for (let i = 1; i < KEYS.length; i++) if (s <= KEYS[i][0]) { const [a0, b0] = KEYS[i - 1], [a1, b1] = KEYS[i]; return lerp(b0, b1, (s - a0) / (a1 - a0)); } return KEYS[KEYS.length - 1][1]; };
  const cOf = (s) => { const q = (d) => cLin(s + d); return (q(-3) + 2 * q(-1.5) + 2 * q(0) + 2 * q(1.5) + q(3)) / 8; };
  // WL: where he is (c), what he is at (thr: the throw's clock - seconds to the pan's landing -, wh: the whip's), the vault (k)
  const WL = { c: 0, s: 0, thr: 9, lane: 0, wh: 9, gr: 9, gl: 0, k: 0, g: [1, 1], fw: [0, 0], ft: [new THREE.Vector3(), new THREE.Vector3()], hand: [new THREE.Vector3(), new THREE.Vector3()], sh: ['', ''] }, _gt = new THREE.Vector3();
  const HEADH = 24;      // (how high his face is over his root)
  const loc = (x, y, z, out) => chef.h.root.localToWorld(out.set(x, y, z));      // (his own space: x to his left, z the way he faces)
  const atHips = (x, y, z, out) => { const b = chef.h.j.hips; b.updateWorldMatrix(true, false); return out.set(x, y, z).applyMatrix4(b.matrixWorld); };      // (... and one that goes with his hips)
  const headAt = (out) => { const r = chef.h.root, k = 1 - smooth((WL.c - C101) / 8), y = r.rotation.y; return out.set(r.position.x + Math.sin(y) * lerp(-1.6, 3.4, k), r.position.y + lerp(22.0, 21.0, k), r.position.z + Math.cos(y) * lerp(-1.6, 3.4, k)); };      // (where his head would be if he hung there quite still: what a lens follows)
  const wallStart = (s) => { WL.s = s; WL.landed = false; setMode('wall', wallScript, wallPost, wallBody); chef.h.root.visible = true; chef.pan.visible = true; };
  /** the vault's root (k 0..1): up outside the rail on his arms, over it with his knees up, down onto the deck */
  const VA = 0.42, VB = 0.82, VP = [[XS, YS], [XS, 143.9], [9, 156.5], [17, 139.5], [17.5, Y2 + 0.6]];
  const vaultAt = (k, out) => {
    if (k < VA) return out.set(OX + XS, OY + lerp(VP[0][1], VP[1][1], smooth(k / VA)), OZ + ZV);
    if (k < VB) { const u0 = (k - VA) / (VB - VA), u = lerp(u0, smooth(u0), 0.5), a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c2 = u * u; return out.set(OX + a * VP[1][0] + b * VP[2][0] + c2 * VP[3][0], OY + a * VP[1][1] + b * VP[2][1] + c2 * VP[3][1], OZ + ZV); }
    const u0 = clamp((k - VB) / (1 - VB)), u = lerp(u0 * (2 - u0), smooth(u0), 0.4); return out.set(OX + lerp(VP[3][0], VP[4][0], u), OY + lerp(VP[3][1], VP[4][1], u), OZ + ZV);
  };
  /** his root at c (but for the vault) */
  const wallRoot = (c, out) => { CW.at(c, _f); return out.set(_f.x, _f.y - 1.7 * smooth((c - CWM.cb0 + 6) / 4) * (1 - smooth((c - CWM.cb0 - 7) / 4)), _f.z + ZO(c)); };
  const WB = { t: 0, c: 0, v: 0, pipe: 1, loose: 0, ax: 0, az: 0, hand: [[0, 30, 0, 1], [0, 30, 0, 1]], cock: 0, thru: 0, haul: 0, slam: 0, rail: 0, tuck: 0, land: 0, landT: 0, up: 0, left: 0, tip: 0, ex: 0, ey: 0, room: 0.12, one: 0, wring: 0, lunge: 0, s: 0 };
  const wallBody = (dt) => BODY.wall(dt, WB);
  function wallScript(p, t) {
    const r = chef.h.root, s = WL.s, cAt = cOf, c = cOf(s), mp = mouse.root.position, B = WB;
    WL.c = c; const k = WL.k = clamp((s - sV0) / (sV1 - sV0));
    // the root: on his way; turned to the wall, to the cable's line, to the scaffold; in the vault on its own arc
    const yaw = c < CWM.gut ? -PI / 2 : c < CWM.cj - 3 ? lerp(-PI / 2, 0, smooth((c - CWM.gut - 1) / 8)) + CYAW * smooth((c - CWM.cb0) / 8) : lerp(CYAW, PI / 2, smooth((c - CWM.cj + 3) / (CWM.p2 - CWM.cj + 3))), cs = Math.cos(yaw), sn = Math.sin(yaw);
    if (k > 0) { vaultAt(k, r.position); r.rotation.set(0, lerp(PI / 2, 0.42, smooth((k - 0.7) / 0.3)), 0, 'YXZ'); }
    else { wallRoot(c, r.position); r.rotation.set(0, yaw, 0); }
    // how he hangs: kp on the pipe (boots on it, knees out), else by his arms, legs loose and going; how fast he is getting on, and what that does to the weight under his hands
    const kp = 1 - smooth((c - C101) / 8), D = 1.2, h2 = D / SP; if (Math.abs(s - B.s) > 5) BODY.cut(); B.s = s;
    B.one = B.wring = 0; B.t = t; B.c = c; B.v = (cAt(s + D) - cAt(s - D)) / (2 * h2); B.pipe = kp;
    if (kp < 1 && k <= 0) { const a = wallRoot(cAt(s - D), _v), b = wallRoot(cAt(s + D), _w), o = r.position, ax = (a.x + b.x - 2 * o.x) / (h2 * h2), az = (a.z + b.z - 2 * o.z) / (h2 * h2); B.ax = ax * cs - az * sn; B.az = ax * sn + az * cs; } else B.ax = B.az = 0;
    for (let i = 0; i < 2; i++) { const H = limb(HL[i], c, WL.hand[i], _la) >= 0 ? _la : _la, o = B.hand[i], dx = H.x - r.position.x, dz = H.z - r.position.z; o[0] = dx * cs - dz * sn; o[1] = H.y - r.position.y; o[2] = dx * sn + dz * cs; o[3] = limb.on; }
    const kc = smooth((c - CWM.gut - 2) / 8); B.loose = lerp(0.35, 0.8, kc); B.room = lerp(0.1, 0.35, kc); B.roomR = lerp(0.42, 0.06, smooth((chef.h.root.rotation.y + 1.3) / 0.8) * (1 - smooth((c - 156) / 5)));      // (round the corner of the house the wall is at his right side)
   
    B.rail = smooth((k - 0.06) / 0.16) * (1 - smooth((k - 0.4) / 0.16)); B.tuck = smooth((k - 0.33) / 0.2) * (1 - smooth((k - 0.8) / 0.18)); B.land = smooth((k - 0.8) / 0.12); B.landT = clamp((k - 0.86) * VD, 0, 0.6);
    // the face: on the rat - the head back and round to him (under the gutter and the cable his hat tips back clear of them)
    const dx = mp.x - r.position.x, dz = mp.z - r.position.z, dh = Math.hypot(dx, dz); let dy = Math.atan2(dx, dz) - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const upA = clamp(Math.atan2(mp.y - r.position.y - HEADH, dh + 2), -0.3, 1.2), tn = smooth((c - CWM.cb0 + 6) / 4) * (1 - smooth((c - CWM.cb0 - 7) / 4)), under = (1 - kp) * (1 - smooth((k - 0.05) / 0.2)) * (1 + 0.32 * tn);      // (tn: under the cable from its near side to its far one, and round to its line: hanging his full length, his head right back - the hat goes under it)
    B.up = Math.max(upA * 0.85, 0.3 * kp, 0.95 * under) - 0.3 * B.land; B.left = clamp(dy, -1.2, 1.2) * (0.75 - 0.4 * under); B.tip = 0.5 * smooth((c - CWM.cb0 - 7) / 4) * (1 - smooth((c - CWM.cj + 2) / 6)); B.ex = (clamp(dy, -1.4, 1.4) - B.left) * 0.8; B.ey = (upA - B.up) * 0.8;
    p.brow = 1; p.eye = 1.3; p.mouth = 0.45 + 0.5 * Math.abs(Math.sin(t * 9));
    // THE GRAB (right under the top): the last steps up on one arm, the left hand held up wide of the pipes, open - and up after the rat, all his left side behind it
    const LU = WL.gr, lk = smooth((0.98 - LU) / 0.3) * (1 - smooth((-0.2 - LU) / 0.4)), lu = smooth((0.34 - LU) / 0.28) * (1 - smooth((-0.14 - LU) / 0.38)); B.lunge = lu - 0.25 * lk * (1 - lu); if (lk > 0) { p.mouth = lerp(p.mouth, 1.2, lk); p.eye = 1.45; B.left = lerp(B.left, clamp(dy, -1.2, 1.2) * 0.9, lk); }
    // THE THROW (on the pipe): his right hand off the pipe to the pan at his back, the pan drawn out and back over his shoulder -
    // out from the wall, in the lens - the roar, and up the wall with it
    B.cock = B.thru = B.haul = B.slam = 0;
    const T = WL.thr; if (T < 1.15 && T > -0.45) { B.cock = smooth((1.1 - T) / 0.35) * (1 - smooth((0.62 - T) / 0.1)); B.thru = smooth((0.62 - T) / 0.1) * (1 - smooth((0.35 - T) / 0.5)); p.mouth = lerp(p.mouth, 1.1, Math.max(B.cock, B.thru)); p.eye = 1.4; }
    // THE WHIP (at the gutter's end): the cable in his left fist, hauled up - and down with all his weight
    const Wt = WL.wh; if (Wt < 1.2 && Wt > -0.4) { B.haul = smooth((1.0 - Wt) / 0.35) * (1 - smooth((0.62 - Wt) / 0.07)); B.slam = smooth((0.62 - Wt) / 0.07) * (1 - smooth((0.3 - Wt) / 0.45)); p.mouth = lerp(p.mouth, 1.1, Math.max(B.haul, B.slam)); p.eye = 1.4; }
    const F = BODY.m.face; F.mouth = p.mouth; F.brow = p.brow; F.eye = p.eye;
  }
  /** the cable under the whip, at t along it: lifted where his fist has it; the wave running out from his fist to past the rat */
  const whipY = (t) => {
    const T = WHIP.T; if (T > 1.2 || T < -0.7) return 0;
    const up = smooth((1.0 - T) / 0.35) * (1 - smooth((0.62 - T) / 0.07)), dn = smooth((0.62 - T) / 0.07) * (1 - smooth((0.45 - T) / 0.3)), fist = (2.2 * up - 2.6 * dn) * Math.max(0, 1 - Math.abs(t - WHIP.t) / (t < WHIP.t ? WHIP.t : 0.1));
    if (T > WHIP.go) return fist;
    const c = lerp(WHIP.t, WHIP.hit, (WHIP.go - T) / WHIP.go), w = Math.max(0, 1 - Math.abs(t - c) * WHIP.len / 6.5);      // (v76: a bigger hump, plain on the cable as it runs at him - over it)
    return fist + 3.6 * w * w * (3 - 2 * w) * smooth((WHIP.go - T) / 0.12) * (1 - smooth((-0.25 - T) / 0.4));
  };
  /** where his elbow points: on the pipe down beside him; hanging by his arms out to the side (never along the arm's own line: an
   *  elbow whose hint the arm swings through flips) */
  const elbow = (c, side, out) => { const k = smooth((c - C101) / 8), b = smooth((c - CWM.cj) / 6), u = side < 0 ? smooth((c - CWM.gut + 1) / 4) * (1 - smooth((c - CWM.cb0 + 4) / 5)) : 0; return loc(lerp(lerp(3.5, 20, k), 5.5, Math.max(b, u)) * side, lerp(lerp(7, 21.3, k), 3, u), lerp(lerp(-1, 0, k), -9, b) + 3 * u, out); };
  const TV = [-12, 20, 4];
  function wallPost(h, t) {
    const r = h.root, c = WL.c, k = WL.k, T = WL.thr, Wt = WL.wh; r.updateMatrixWorld(true);
    // the pan: hooked in his apron strings at his back, going with his hips - but for the throw
    atHips(-2.6, 0.9, -3.7, _v); panAt(_v, atHips(-3.0, 7.1, -4.1, _w)); chef.pan.visible = !(T < 0.55 && T > -1.0);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1, H = WL.hand[i]; limb(HL[i], c, H, H); let g = limb.on, pole = null, pan = false, tw = limb.w, sh = limb.sw > 0 && limb.sw < 0.72 ? 'claw' : 'grip'; const TH = _gt.copy(limb.T);
      if (k > 0) {      // the vault: both hands up onto the guard rail, a heave - and off it as he comes over, out for the landing
        const off = smooth((k - 0.24) / 0.1); if (i === 0) { const on = smooth((k - 0.02) / 0.1); H.lerp(_v.set(OX + RLX, OY + RLY, OZ + ZV - 2), on); H.x -= 1.2 * Math.sin(PI * on); }      // (the left up beside the right: the heave)
        if (off > 0) { H.lerp(loc(6 * side, 12.5, 3.5, _w).lerp(loc(5.5 * side, 17, 7, _v), smooth((k - 0.45) / 0.3)), off); g = 1 - off; tw = 1 - off; if (off > 0.4) sh = 'open'; }      // (a shove down off it; then out in front of him for the landing)
      }
      if (i === 1 && T < 1.15 && T > -0.45) {      // the throw
        const a = smooth((1.15 - T) / 0.3), b = smooth((0.86 - T) / 0.3), thru = smooth((0.62 - T) / 0.11);
        const P0 = atHips(-3.4, 1.8, -3.2, _v), P1 = loc(-8.5, 26.5 + 0.5 * Math.sin(t * 13), -7, _q), P2 = _lc.copy(W(sT, WL.lane * L.lane, _w)).sub(shoulder(h, -1, _sh)).normalize().multiplyScalar(10.8).add(_sh);
        H.copy(_la.copy(H).lerp(P0, a).lerp(P1, b).lerp(P2, thru).lerp(loc(TV[0], TV[1], TV[2], _lb), smooth((0.16 - T) / 0.2)).lerp(H, smooth((-0.04 - T) / 0.32))); const back = smooth((-0.04 - T) / 0.32);      // (and back to the pipe from beside him, as it left it: not through the pipes)
        g = Math.min(g, 1 - a * (1 - back)); pole = elbow(c, side, _w).lerp(loc(-14, 21, -1, _lc), a * (1 - smooth((0.2 - T) / 0.25)));
        pan = T < 0.86 && T >= 0.3; tw *= 1 - a * (1 - back); sh = T < 0.52 && back < 0.6 ? 'open' : a > 0.2 || back > 0.6 ? 'grip' : 'claw';
      }
      if (i === 0 && WL.gr < 1 && WL.gr > -0.65) {      // the grab
        const C = WL.gr, a = smooth((0.98 - C) / 0.3) * (1 - smooth((-0.2 - C) / 0.4)), b = smooth((0.3 - C) / 0.27) * (1 - smooth((-0.12 - C) / 0.3));
        const Fr = loc(9.6, 27.2 + 0.5 * Math.sin(t * 15) * (1 - b), 1.5, _v), Up = W(sG, WL.gl * L.lane, _q); Up.x += 1.3; Up.y -= 1.2 + 2.2 * smooth((-0.02 - C) / 0.2); H.lerp(Fr, a).lerp(Up, b); g = Math.min(g, 1 - a); tw = 1 - a; pole = elbow(c, side, _w).lerp(loc(16, 17, -1, _lc), a); sh = C > 0.02 ? 'claw' : C > -0.3 ? 'grip' : 'claw';
      }
      if (i === 0 && Wt < 1.2 && c < CWM.gut + 0.5) { const a = smooth((1.1 - Wt) / 0.25); H.lerp(cabV(WHIP.t, _v, -0.35 + whipY(WHIP.t)), a); H.y += 1.4 * Math.sin(PI * a); g = Math.max(g, a); TH.lerp(TCAB, a).normalize(); sh = 'grip'; }      // the whip: onto the cable, and with it
      WL.g[i] = g; if (sh !== WL.sh[i]) BODY.m.shape(i ? 'R' : 'L', WL.sh[i] = sh); arm(h, side, H, pole || elbow(c, side, _w), pan, false, 0, pan ? null : TH, tw);
    }
    for (let i = 0; i < 2; i++) {      // the boots: on the pipe (the knees out to the sides, the soles to it) or loose
      const side = i ? -1 : 1, l = h.j.legs[i]; l.ankle.updateWorldMatrix(true, false); const fr = _lb.setFromMatrixPosition(l.ankle.matrixWorld), F = WL.ft[i], g = WL.fw[i] = limb(FL[i], c, fr, F);
      if (k > VB - 0.05) { const on = smooth((k - VB + 0.05) / 0.17); h.step(side, _v.copy(fr).lerp(_q.set(OX + VP[4][0] + 0.4, OY + VP[4][1] + 0.74, OZ + ZV - 2 * side), on), loc(3 * side, 12, 9, _w), _la.set(1, 0, 0.15 * side), _lc.set(0, 1, 0), 1.2); continue; }      // (the landing: his boots down onto the planks first)
      if (g < 0.001) continue; l.ankle.getWorldQuaternion(_lq);
      const up = smooth((c - (i ? 4 : 0.5)) / 3);      // (flat on the street; on the pipe the toes up, the sole to it)
      h.step(side, F, loc(4 * side, 17, 7, _w), _v.set(0, 0, 1).applyQuaternion(_lq).lerp(_q.set(0.3 * up - 1 + up, up, 0.35 * side * up), g), _q.set(0, 1, 0).applyQuaternion(_lq).lerp(_la.set(up, 1 - up, 0), g), 1.2);
    }
  }
  const HX = 6.5, HY = 31.5, HZc = A.gap.z0 + 8.6, HYAW = 0.95;      // (where on the washing line he ends up; and how far he hangs turned to the lens, which looks along the slot)
  // ---- the dive after him off the plank: he throws himself forward, arms out, the hand coming for the rat (CF.grab: the lane it went
  // for); then down into the slot - where a washing line catches him
  const diveStart = (c) => {
    CF.T = 0; CF.gw = 0; CF.TG = Math.max(0.35, (grab.sHit - c.s) / c.speed);
    const r0 = CF.r0.copy(chef.h.root.position), g = WR(grab.sHit, 0, _v), f = ROOF.at(grab.sHit, _f);
    const along = (g.x - r0.x) * f.fx + (g.z - r0.z) * f.fz, fw = Math.max(3, along - 22);
    CF.rG.set(r0.x + f.fx * fw, Math.max(r0.y + 9, g.y - 8.7) + 1.4, r0.z + f.fz * fw);      // (high: he goes over the parapet and the plank's end, not through them)
    setMode('dive', diveScript, divePost, diveBody); au()?.voice?.('chef', 'TI PRENDO!', 1.8);
  };
  const FALL = 140, DV = { k: 0, fall: 0, t: 0, up: 0, left: 0, ex: 0, ey: 0 }, diveBody = (dt) => BODY.dive(dt, DV);
  function diveScript(p, t) {
    const T = CF.T, r = chef.h.root, f = ROOF.at(m.p1, _f);
    const u = T - CF.TG, d = Math.max(0, u - 0.24); DV.k = smooth(T / CF.TG); DV.fall = smooth((u - 0.16) / 0.42); DV.t = t;      // (flat out after him; and upright as he drops: the slot is narrower than he is long)
    if (u < 0) { const w = T / CF.TG; r.position.lerpVectors(CF.r0, CF.rG, w * (2 - w)); r.position.y += 5 * Math.sin(PI * w) * (1 - w); }
    else { const k = 1 - (1 - clamp(u / 0.5)) ** 2; r.position.set(lerp(CF.rG.x, OX + R.line.x - HX, k), CF.rG.y - 4.2 * BODY.m.big * DV.fall - 0.5 * FALL * d * d, lerp(CF.rG.z, OZ + HZc + 1.6, k)); }      // (out over the slot first, then down; his hips fall, it is not his head that rises)
    r.rotation.set(0, f.heading, 0, 'YXZ');
    { const mp = mouse.root.position, oh = smooth((u - 0.05) / 0.16), dn = smooth((u - 0.3) / 0.2); let dy = Math.atan2(mp.x - r.position.x, mp.z - r.position.z) - f.heading; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); DV.left = clamp(dy, -0.6, 0.6) * (1 - 0.5 * dn); DV.up = lerp(0.1, 0.16, DV.fall) - 0.3 * oh * (1 - dn); const F = BODY.m.face; F.mouth = lerp(1.1, 0.35, oh) + 0.95 * dn; F.brow = lerp(1, -1, oh); F.eye = lerp(1.4, 1.7, oh); }      // (his fist, empty; the slot; the cry)
    if (r.position.y < OY + R.line.y - HY && T > CF.TG) { CF.hT = 0; CF.hv = Math.min(110, FALL * Math.max(0, T - CF.TG - 0.24)); setMode('hang', hangScript, hangPost, wallBody); au()?.sfx('thunk', 1.2); au()?.sfx('clatter', 0.8); }      // (the line: a fist on it)
  }
  function divePost(h) {
    const mp = mouse.root.position, T = CF.T; h.root.updateMatrixWorld(true);
    if (CF.grab) CF.gp.copy(CF.grab); CF.gw = damp(CF.gw, CF.grab && T < CF.TG + 0.2 ? 1 : 0, 10, AD.dt);      // (the lane his hand goes for: over to it, and off it again, not in a jump)
    const tgt = _h.set(mp.x, mp.y + 1.2, mp.z).lerp(CF.gp, CF.gw);
    const dn = smooth((T - CF.TG - 0.25) / 0.4);      // (dropping: the left hand up for the line, the pan up out of the way of the wall)
    shoulder(h, 1, _sh); const LK = smooth((OY + R.line.y + 0.5 - _sh.y) / 8); arm(h, 1, _w.copy(_sh).lerp(tgt, smooth(T / (CF.TG * 0.8))).lerp(_v.set(lerp(_sh.x + 0.5, OX + R.line.x - 3, dn), _sh.y + lerp(11, 7.5, dn), lerp(_sh.z + 1, OZ + HZc, dn)), dn).lerp(_q.set(OX + R.line.x, OY + R.line.y - 2.2, OZ + HZc), LK), loc(12, 12, -5, _lc).lerp(loc(-2, 8, 12, _la), dn), false, true, LK);
    shoulder(h, -1, _sh); arm(h, -1, _w.copy(_sh).add(_v.set(0, 5, 0)).lerp(_q.set(mp.x, mp.y + 4, mp.z), 0.35 * smooth(T / CF.TG) * (1 - dn)).lerp(_v.set(_sh.x - 6.5, _sh.y + 7.5, _sh.z + 1.5), dn).add(_q.set(-5.5 * Math.sin(PI * dn), 0, 1.5 * Math.sin(PI * dn))), loc(-14, 10, -5, _lc), true);
  }
  // ---- at the end: hanging off the washing line in the slot by one hand, legs kicking, shaking the pan up at the roof, roaring
  function hangScript(p, t, dt) {
    const r = chef.h.root, u = CF.hT += dt || 0;
    const hy = HYAW + 0.14 * Math.sin(t * 1.3);      // (beside the line, at arm's length under it, his left fist on it; the line takes his weight: down with the speed he came at, and back up)
    r.position.set(OX + R.line.x - 1.2 - 4.5 * Math.cos(hy), OY + R.line.y - HY + 0.5 * Math.sin(t * 4.2) * smooth(u / 0.6) - CF.hv * u * Math.exp(-20 * u), OZ + HZc - 0.6 + 4.5 * Math.sin(hy));
    r.rotation.set(0, hy, 0, 'YXZ');
    // his left fist on the line, all of him under it: he swings - his own lashing out keeps it going -, his legs going after him; his face up to the rat on the ledge
    const B = WB, H = _la.set(OX + R.line.x, OY + R.line.y - 2.2, OZ + HZc), cs = Math.cos(hy), sn = Math.sin(hy), dx = H.x - r.position.x, dz = H.z - r.position.z, sp = Math.sin(t * 6.5) * smooth(u / 0.5), mp = mouse.root.position; B.t = t; B.c = CWM.gut; B.v = 0; B.pipe = 0; B.loose = 1; B.one = 1; B.room = 0.4; B.roomR = 0.42;
    for (const o of B.hand) { o[0] = dx * cs - dz * sn; o[1] = H.y - r.position.y; o[2] = dx * sn + dz * cs; } B.hand[0][3] = 1; B.hand[1][3] = 0; B.ax = 5 * Math.sin(t * 2.87) + 14 * sp; B.az = 4.5 * Math.sin(t * 2.87 + 1.3) - 9 * sp - 60 * Math.exp(-5 * u); B.wring = 13 * sp;
    B.cock = B.thru = B.haul = B.slam = B.rail = B.tuck = B.land = B.lunge = 0; let dy = Math.atan2(mp.x - r.position.x, mp.z - r.position.z) - hy; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); B.left = clamp(dy, -0.9, 0.9); B.up = clamp(Math.atan2(mp.y - r.position.y - HEADH, Math.hypot(mp.x - r.position.x, mp.z - r.position.z)), 0, 0.75); B.tip = 0.12 * sp; B.ex = B.ey = 0;
    const F = BODY.m.face; F.mouth = 0.55 + 0.5 * Math.abs(Math.sin(t * 8)); F.brow = 1; F.eye = 1.3;
  }
  const TLINE = new THREE.Vector3(0, 0, 1);      // (the line runs across the slot)
  function hangPost(h, t) {
    h.root.updateMatrixWorld(true); if (WL.sh[0] !== 'grip') BODY.m.shape('L', WL.sh[0] = 'grip'); if (WL.sh[1] !== 'fist') BODY.m.shape('R', WL.sh[1] = 'fist'); arm(h, 1, _w.set(OX + R.line.x, OY + R.line.y - 2.2, OZ + HZc), loc(12, 12, -5, _lc), false, true, 1, TLINE, 1);
    shoulder(h, -1, _sh); const sw = Math.sin(t * 6.5) * smooth(CF.hT / 0.5);      // (the pan after him: swipe after swipe, half a metre short)
    arm(h, -1, _w.copy(_sh).add(_v.set(-1.5 + 2.6 * sw, 7.2 + 1.2 * Math.abs(sw), 5.2)), loc(-12, 12, -5, _lc), true);
  }
  // ---- the alley's opening: he bursts out of the door, stands over the rat with the pan up, and goes for him
  const chefS = (t) => { if (t < TB) return -11; if (t < TB + 0.6) { const u = t - TB; return u < 0.22 ? -11 + 45 * u : -1.1 + 45 * (u - 0.22) - 45 * (u - 0.22) ** 2 / 0.632; } const u = t - TE; return u <= 0 ? 6 : 6 + 14 * u; };      // (the cut hides how he gets going)
  const ratAlley = (g, t) => {
    if (t < RUN0) {      // (v58: out of the back door in the 'out' clip; here he stands where he skidded, turned to the door - it shudders, it bursts)
      const f = UP.at(SKID, _f); mouse.root.position.set(f.x, f.y, f.z); mouse.root.rotation.set(0, Math.atan2(OX + 34 - f.x, OZ + A.door.z - f.z), 0);
      mouse.setState('idle', 0.1); mouse.lookBack = 0; g.groundY = f.y; return;
    }
    const s = ratS(t), f = UP.at(s, _f); mouse.root.position.set(f.x, f.y, f.z);
    mouse.root.rotation.set(0, f.heading, 0); mouse.setState('run', 0.12); g.mparams.runRate = 22; mouse.lookBack = 0; g.groundY = f.y;
  };
  // (v56) the back door's leaf: shut, it shudders as he hits it from inside, then flies open out into the alley, slams the wall and rattles off it
  const LW = 2 * A.door.hw - 0.8, LH = A.door.vA + 3, leaf = new THREE.Group();
  leaf.position.set(OX + A.door.x + 0.35, OY, OZ + A.door.z + A.door.hw - 0.4); root.add(leaf);
  leaf.add(fmesh((b) => {
    const IRONW = { color: 0x2b2826, color2: 0x4a4440, rough: 0.5, metal: 0.6, tone: 0.14, mat: 'iron' }, WY = LH * 0.7, WH = 5.2, WW = 5.6, wz = -LW / 2;
    for (let i = 0; i < 6; i++) {      // six planks, the two in the middle cut out for the window; worn teal paint like the kitchen's cupboards
      const w = LW / 6, z = -(i + 0.5) * w, o = { color: [0x2a4f4b, 0x31605a, 0x254642][i % 3], color2: [0x376a63, 0x2f5a55, 0x3d746b][i % 3], rough: 0.7, tone: 0.16, mat: 'paint', jit: 0.03 }, mid = Math.abs(z - wz) < WW / 2;
      if (!mid) b.fadd(FP.tbox(0.7, LH, w - 0.12, 0, 0), { pos: [0, LH / 2 + 0.3, z], ...o }); else { const a = WY - WH / 2, c = LH - WY - WH / 2; b.fadd(FP.tbox(0.7, a, w - 0.12, 0, 0), { pos: [0, a / 2 + 0.3, z], ...o }); b.fadd(FP.tbox(0.7, c, w - 0.12, 0, 0), { pos: [0, LH + 0.3 - c / 2, z], ...o }); }
    }
    b.fadd(FP.box(0.12, WH + 0.6, WW + 0.6), { pos: [0.1, WY + 0.3, wz], color: 0xb06a28, emit: 1.6, rough: 0.6, tone: 0.2, mat: 'plain' });      // (the kitchen's light behind old glass)
    for (const q of [-1, 1]) { b.fadd(FP.box(1.0, 0.7, WW + 1.6), { pos: [-0.1, WY + 0.3 + q * (WH / 2 + 0.1), wz], color: 0x24403d, color2: 0x33605a, rough: 0.7, tone: 0.12, mat: 'paint' }); b.fadd(FP.box(1.0, WH + 0.4, 0.7), { pos: [-0.1, WY + 0.3, wz + q * (WW / 2 + 0.2)], color: 0x24403d, color2: 0x33605a, rough: 0.7, tone: 0.12, mat: 'paint' }); }
    for (const f of [-1, 1]) {      // iron bars on both faces: shut he sees the one, flung open the other
      for (const q of [-1, 0, 1]) b.fadd(FP.cyl(0.17, 0.17, WH + 0.2, 5), { pos: [f * 0.42, WY + 0.3, wz + q * 1.42], ...IRONW }); for (const q of [-0.5, 0.5]) b.fadd(FP.box(0.24, 0.3, WW + 0.2), { pos: [f * 0.44, WY + 0.3 + q * 2.2, wz], ...IRONW });
    }
    // the inside: three ledges, two braces, their nails
    for (const y of [2.6, LH * 0.47, LH - 2.2]) { b.fadd(FP.tbox(0.7, 1.7, LW - 0.9, 0, 0.02), { pos: [0.6, y, wz], color: 0x1f3c39, color2: 0x30574f, rough: 0.72, tone: 0.14, mat: 'paint', jit: 0.03 }); for (let i = 0; i < 6; i++) for (const q of [-0.4, 0.4]) b.fadd(FP.cyl(0.2, 0.13, 0.16, 5), { pos: [1.0, y + q, -(i + 0.5) * LW / 6], rot: [0, 0, PI / 2], ...IRONW }); }
    { const y0 = 3.5, y1 = LH * 0.47 - 0.9, L1 = LW - 2.2, a = Math.atan2(y1 - y0, L1); b.fadd(FP.tbox(0.6, 1.4, Math.hypot(L1, y1 - y0) - 1.2, 0, 0), { pos: [0.56, (y0 + y1) / 2, wz], rot: [a, 0, 0], color: 0x24433f, color2: 0x356057, rough: 0.72, tone: 0.14, mat: 'paint', jit: 0.03 }); }
    for (const y of [3.6, LH * 0.45, LH - 2.6]) {      // long strap hinges, studded
      b.fadd(FP.box(0.34, 1.25, LW * 0.42), { pos: [-0.5, y, -LW * 0.21], ...IRONW }); b.fadd(FP.box(0.3, 0.8, LW * 0.3), { pos: [-0.5, y, -LW * 0.56], ...IRONW }); b.fadd(FP.cyl(0.62, 0.62, 2.1, 7), { pos: [-0.5, y, 0.05], ...IRONW });
      for (let k = 0; k < 5; k++) b.fadd(FP.cyl(0.16, 0.3, 0.26, 6), { pos: [-0.78, y, -1.3 - k * LW * 0.13], rot: [0, 0, PI / 2], ...IRONW });
    }
    b.fadd(FP.box(0.3, 3.0, 1.7), { pos: [-0.5, 11.4, -LW + 1.9], ...IRONW }); b.fadd(FP.torus(0.95, 0.17, 5, 10), { pos: [-0.95, 10.9, -LW + 1.9], rot: [0, PI / 2 - 0.25, 0], color: 0xa87838, color2: 0xd8a858, metal: 0.9, rough: 0.3, tone: 0.14 });      // the plate and its brass ring
  }, { shadow: false }));
  const doorAng = (u) => { if (u < 0.16) return 2.95 * (u / 0.16) ** 1.6; const d = u - 0.16; return 2.95 - 0.45 * Math.exp(-6 * d) * Math.abs(Math.sin(d * PI / 0.22)); };
  const FK = SET.faceKey, _chd = new THREE.Vector3();
  // ---- the chase: on the street behind him (UP); off the scaffold's top after him (CP, as far as the gate is the same as ROOF); on
  // the roof (ROOF); the vault from the outside of the scaffold over its top rail
  const chefPlace = (g, dt, heroS) => { armTick(dt); chefPlace0(g, dt, heroS); xfade(dt); if (chef.mode === 'chase' || chef.mode === 'below') ground(chef.h); armTock(); };
  const chefPlace0 = (g, dt, heroS) => {
    if (g.clip === climb) {
      if (chef.mode === 'chase' && chef.path === UP && chef.s > m.g2 - 9) toBelow(heroS, chef.h.root.position.x, chef.h.root.position.z);      // (at the foot of the crates: he cannot follow)
      if (chef.mode === 'below' && heroS > KEYS[0][0]) { wallStart(heroS); au()?.sfx('thunk', 0.5); }      // (at the pipe: up it)
    }
    if (g.clip === climb2 && chef.mode === 'wall' && heroS >= sV1) { chef.h.ikOff(1); chef.h.ikOff(-1); setMode('chase'); chef.side = 0.25; chef.startChase(CP, 0, 0, 0.45); chef.panK = 0; CF.vt = 0; CF.yaw = chef.h.root.rotation.y; chef.back = 15; CF.backT = 15; }      // (over the rail and down: after him along the deck)
    if (chef.mode === 'away') { chef.h.root.visible = false; chef.pan.visible = false; return; }
    chef.h.root.visible = true; if (chef.mode !== 'below') chef.pan.visible = true;
    if (chef.mode === 'dive') CF.T += dt;
    if (chef.mode !== 'chase') { BEL.s = WL.s = heroS; WL.thr = (sT - heroS) / SP; WL.gr = (sG - heroS) / SP; if (WL.gr > 0) WL.gl = reach.locked && reach.lanes.length ? reach.lanes[0] : g.player.lane; WL.wh = WHIP.T = (sW - heroS) / SP; chef.update(dt, heroS); if (chef.mode === 'wall' && WL.k > 0.86 && !WL.landed) { WL.landed = true; au()?.sfx('land', 0.9); } lens(); return; }
    chef.back = damp(chef.back, CF.backT, 0.7, dt);
    const PA = chef.path, mp = mouse.root.position, hs = PA === CP ? Math.min(Math.max(CP.nearest(mp.x, mp.z), chef.back), CPE + chef.back) : heroS;      // (on the deck and the roof: behind him, wherever he is - and never off the roof's edge after a rat that did not jump)      // (on the deck: right behind him, wherever he is)
    chef.update(dt, hs);
    const f = PA.at(Math.max(0, chef.s), _f), r = chef.h.root.position, own = PA === CP, hook = own && CF.vt <= 0 && chef.s < CPF;
    const hop = r.y + f.y > 100 ? 5 * Math.sin(PI * clamp((r.z - OZ - 149.5) / 17)) ** 2 * smooth((r.x - OX - 38.5) / 2) : 0;      // (the crate of tiles lies across his way too: over it)
    r.y += f.y + OY + hop; chef.pan.position.y += f.y + OY + hop; if (!own) panHand();      // (in the street the pan goes with his running fist)
    if (own) {      // (on the deck it is in his apron strings still, a runner's empty arm; then he draws it)
      let d = chef.h.root.rotation.y - CF.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); CF.yaw += d * (1 - Math.exp(-9 * dt)); chef.h.root.rotation.y = CF.yaw; chef.h.root.updateMatrixWorld(true);      // (his turns on the deck and the roof: round, not a snap as his start runs out)
      // (on the roof, past the tiles, where there is room for it: his hand goes back for the pan and draws it up over his shoulder to
      // where a runner carries it - and from there to the dive and the line it is the one arm, ours)
      if (hook) panAt(atHips(-2.6, 0.9, -3.7, _la), atHips(-3.0, 7.1, -4.1, _lb));
      else { const T = CF.vt = Math.min(9, CF.vt + dt), a = smooth((T - 0.2) / 0.25), b = smooth((T - 0.42) / 0.3), hd = _h.copy(chef._hand); hd.y += f.y + OY + hop;
        const H = atHips(-3.4, 1.8, -3.2, _v).lerp(loc(-6, 27, -5, _q), a).lerp(hd, b), el = loc(-6, 40, -10, _lc).lerp(loc(-14, 16, -2, _w), b);
        if (T < 0.25) { panAt(atHips(-2.6, 0.9, -3.7, _la), atHips(-3.0, 7.1, -4.1, _lb)); arm(chef.h, -1, H, el); } else arm(chef.h, -1, H, el, true); }
    }
    lens();
  };
  /** the ground under him where he runs: the street, the scaffold's deck, the plank through the gate, the roof */
  const floorAt = (x, y) => y < OY + 100 ? OY + 0.16 : x < OX + 32.6 ? OY + Y2 + 0.57 : x < OX + 38.2 ? OY + Y2 + 0.92 : OY + Y2 + 0.05;
  /** (v58) a run's stride never puts a boot through the ground: an ankle that would go under comes down ON it, and neither the toe
   *  nor the heel dips under it */
  const ground = (h) => {
    const r = h.root.position; h.root.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      const l = h.j.legs[i], a = _la.setFromMatrixPosition(l.ankle.matrixWorld), fl = Math.max(floorAt(a.x - 2.4, r.y), floorAt(a.x, r.y), floorAt(a.x + 2.4, r.y)), lift = a.y - fl - 1.3; if (lift > 4.2) continue;
      l.ankle.getWorldQuaternion(_lq); const toe = _v.set(0, 0, 1).applyQuaternion(_lq), lo = -Math.max(0, lift) / 3.7; const ty = clamp(toe.y, lo, Math.min(1, Math.max(0, lift) / 1.9)); if (ty !== toe.y) { toe.y = 0; toe.normalize().multiplyScalar(Math.sqrt(1 - ty * ty)); toe.y = ty; } a.y = Math.max(a.y, fl + 1.38);
      h.step(i ? -1 : 1, a, _w.setFromMatrixPosition(l.knee.matrixWorld).addScaledVector(_q.set(Math.sin(h.root.rotation.y), 0.3, Math.cos(h.root.rotation.y)), 3), toe, _lc.set(0, 1, 0));
    }
  };
  const LIMBS = ['handL', 'handR', 'elL', 'elR'], _lens = new THREE.Vector3();
  const lens = () => {      // (nobody swells in front of the lens. On the wall he climbs INTO the picture from below, hands first: there only what would touch the glass is taken away)
    const cp = app.camera.position, r = chef.h.root.position;
    let near = Math.hypot(r.x - cp.x, r.z - cp.z) < (chef.mode === 'wall' ? 7 : 11) && Math.abs(r.y + 12 - cp.y) < 16;
    if (!near && game.clip === climb && chef.mode !== 'wall') for (const n of LIMBS) if (_lens.setFromMatrixPosition(chef.h.B[n].matrixWorld).distanceTo(cp) < (CF.hid ? 11 : 9.5)) { near = true; break; }      // (at the foot of the crates he runs past the lens, close behind it: nor the hand he holds out ahead of him)
    CF.hid = near; if (near) { chef.h.root.visible = false; chef.pan.visible = false; }
  };

  // ================================================================== the threats (props in the look of the rest: VFACET)
  const mk = (o) => new Hazard({ lead: 70, linger: 20, slowScale: 1, marker: false, ...o });
  const hold = (mesh) => { mesh.visible = false; root.add(mesh); return mesh; };
  const place = (s, mesh) => { const f = UP.at(s, _f), g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.heading; g.add(mesh); root.add(g); return g; };
  // his pan, flung after him: from behind over the lens on the street; from his own fist, up at him, once he is on the house
  const slam = (s, line, fromHand = false) => {
    const h = mk({ type: 'chefpan', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.5, 1.2], fail: 'squash', sHit: s, noTrail: !fromHand, marker: !fromHand, markerSize: [2.4, 2.4] });
    h.mesh = hold(thing((b) => PR.fryingPan(b, 0, 0, 0, { r: 1.7, color: 0x3a3a44, metal: 0.85, rough: 0.34 })));
    h.a0 = new THREE.Vector3(); h.flying = false; const _c9 = new THREE.Vector3(), _n9 = new THREE.Vector3();
    // (from his fist he is out of the lens, down in the street: so where it comes down is marked on the cloth - the film's own
    //  landing mark, laid in the cloth's plane: the rim of light round the lane it takes, the ring that closes on it)
    h.mark = !!fromHand;
    const lay = (tti) => {
      const lane = (h.lanes[0] ?? 0) * L.lane, k = h.locked && !h.slammed ? clamp(1 - tti / (0.95 * (game.readK || 1))) : 0; if (k <= 0.01) return;
      const b = W(h.sHit, lane, _w), t = W(h.sHit + 1.5, lane, _v).sub(W(h.sHit - 1.5, lane, _q)).normalize(), r = W(h.sHit, lane + 1, _q).sub(b).normalize(), n = _h.crossVectors(r, t).normalize(); if (n.y < 0) { n.negate(); r.negate(); }
      _mq.setFromRotationMatrix(_m4.makeBasis(r, t, n)); game.markers.show(b.x + n.x * 0.1, b.y + n.y * 0.1, b.z + n.z * 0.1, k, L.lane * 0.98, L.lane * 1.25, 0, 0, 0, _mq);
    };
    h.anim = (tti) => {
      if (h.mark) lay(tti);
      const mm = h.mesh, Fl = 1.1; mm.visible = tti < Fl && tti > -0.25 && !h.slammed;
      if (fromHand && chef.mode === 'below' && tti < Fl + 0.3 && BEL.thr < 0 && !h.slammed) BEL.thr = 0;      // (the wind-up)
      if (tti < Fl && tti > 0) {
        if (!h.flying) { h.flying = true; if (fromHand && chef.mode === 'below') chefHand(h.a0); else { W(h.sHit - 34, 0, h.a0); h.a0.y += 15; } }
        const u = 1 - tti / Fl, lane = h.lanes[0] ?? 0, b = W(h.sHit, lane * L.lane, _w);
        // (v76: no mark on the cloth - by a third of its flight it is up over ITS lane, ahead of him, and comes down along the lane
        //  toward him, its shadow on the cloth under it)
        const pa = W(h.sHit + 9, lane * L.lane, _v), t9 = W(h.sHit + 1.5, lane * L.lane, _q).sub(b).normalize(), r9 = _h.copy(W(h.sHit, lane * L.lane + 1, _c9)).sub(b).normalize(), n = _n9.crossVectors(r9, t9).normalize(); if (n.y < 0) n.negate();
        pa.addScaledVector(n, 6.5);
        if (u < 0.34) { const a0 = 1 - u / 0.34, a = 1 - a0 * a0; mm.position.lerpVectors(h.a0, pa, a); mm.position.addScaledVector(n, 2.5 * Math.sin(PI * a)); }
        else { const v = (u - 0.34) / 0.66; mm.position.lerpVectors(pa, b, v * (0.5 + 0.5 * v)); }
        mm.rotation.set(0, tti * 14, 0.3);
        const hN = _c9.copy(mm.position).sub(b).dot(n); _c9.copy(mm.position).addScaledVector(n, -hN);
        if (u > 0.2) { _mq.setFromRotationMatrix(_m4.makeBasis(r9, t9, n)); game.markers.shade(_c9.x + n.x * 0.12, _c9.y + n.y * 0.12, _c9.z + n.z * 0.12, 1.1, _c9.y + n.y * 0.12 - Math.max(0, hN), 12, _mq); }
      }
      if (tti < 1.15 && !h.yelled) { h.yelled = true; au()?.voice?.('chef', line, 1.5); }
      if (tti <= 0 && !h.slammed) { h.slammed = true; mm.visible = false; au()?.sfx('clang', 1.1); const p = W(h.sHit, (h.lanes[0] ?? 0) * L.lane); game.fx.dust(p.x, p.y, p.z, 6, 3, 0.5); }
    };
    // (v76 - the owner: nothing tells him what to do. The "move aside!" caption is gone from all three places: the throw says it)      // (once: what a thrown pan asks of him)
    h.onReset = () => { h.slammed = false; h.yelled = false; h.flying = false; if (BEL.thr >= 0) BEL.thr = -1; }; return h;
  };
  // something right across the way to jump: a crate of roof tiles
  const low = (s) => {
    const h = mk({ type: 'al_tiles', kind: 'low', lanes: [-1, 0, 1], tele: 1.1, coilAt: 0.3, zone: [1.0, 1.2], fail: 'trip', sHit: s, h: 1.1 });
    place(s, thing((b) => { PR.crate(b, 0, 0, 0, { w: 8.4, h: 1.2, d: 3.0, color: 0x9a7448 }); for (let k = 0; k < 7; k++) b.fadd(FP.cyl(0.62, 0.62, 2.6, 6, true), { pos: [-3.4 + k * 1.13, 1.45, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.6], color: k % 2 ? 0xb5562f : 0xa84a2a, rough: 0.8, tone: 0.18 }); }));
    return h;
  };
  // (v58) from the pipe, under him: he stops, an arm round the pipe, boots planted, draws the pan out of his apron strings and back
  // over his shoulder (out from the wall: in the lens), roars - a shadow on the wall where it is going, on the rat's pipe - and
  // flings it up the wall. Step to another pipe. (WL.thr is its clock: wallScript / wallPost play him; here the pan and the mark)
  const TOLD = { side: false };
  const hurl = (s, line) => {
    const h = mk({ type: 'chefpan', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.5, 1.2], fail: 'squash', sHit: s, noTrail: false });
    h.mesh = hold(thing((b) => PR.fryingPan(b, 0, 0, 0, { r: 1.6, color: 0x26262a, metal: 0.7, rough: 0.4 }))); h.a0 = new THREE.Vector3();
    // (the mark: the film's own landing mark, stood up just off the face of the pipes - its rim of light is what shows on them, dark as they are)
    h.anim = (tti) => {
      const mm = h.mesh, Fl = 0.55, lane = WL.lane = h.locked && h.lanes.length ? h.lanes[0] : game.player.lane, b = W(h.sHit, lane * L.lane, _w);
      if (tti < 1.1 && tti > 0.4 && !h.yelled && chef.mode === 'wall') { h.yelled = true; au()?.voice?.('chef', line, 1.6); const hp = chef.h.headPos(_v); game.say(line, hp.x + 4, hp.y + 2, hp.z - 4, { life: 0.9, size: 0.9, kind: 'shout' }); }
      if (tti <= Fl && tti > 0 && !h.flying && chef.mode === 'wall') { h.flying = true; h.a0.copy(chef.pan.position); au()?.sfx('whoosh', 0.9); }
      mm.visible = h.flying && tti > -0.7;
      if (h.flying && tti > 0) { const u = 1 - tti / Fl; mm.position.lerpVectors(h.a0, b, u); mm.position.x += 2.2 * Math.sin(PI * u) + 1.4 * u; mm.rotation.set(tti * 30, 0, PI / 2 - 0.3); }
      else if (h.flying) { const u = -tti; mm.position.set(b.x + 1.4 + 13 * u, b.y + 9 * u - 0.5 * GRAV * u * u, b.z - 5 * u); mm.rotation.set(u * 17, u * 9, 1.2); }      // (off the pipe, out and down into the alley)
      if (h.locked && tti > -0.05) { const k = clamp(1 - tti / (0.95 * (game.readK || 1))); if (k > 0.01) game.markers.show(OX + RX + 0.25, b.y + 1, b.z, k, L.lane * 0.98, L.lane * 1.4, 0, 0, 0, QWALL); }
      if (tti <= 0 && !h.slammed) { h.slammed = true; if (h.flying) { au()?.sfx('clang', 1.1); game.fx.dust(b.x + 0.5, b.y, b.z, 6, 3, 0.5); dir.shake?.(0.12); } }
    };
    h.onReset = () => { h.slammed = false; h.yelled = false; h.flying = false; h.mesh.visible = false; }; return h;
  };
  // (v29) THE LEAPS: every hop on his way up is the player's own. A leap in time (from most of a second before the edge) is clean, and
  // carries him on; without one he only just makes it - paws over the edge, a scramble, a moment lost. Never a fail.
  const SCR = { t: 9 }, scramble = () => 1 - 0.5 * Math.sin(PI * clamp(SCR.t / 0.6));
  const hop = (name) => {
    let s = m[name]; while (s > 1 && UP.yFn.air(s - 0.4)) s -= 0.2;
    const h = mk({ type: 'leap', kind: 'low', lanes: [-1, 0, 1], tele: 0.55, zone: [0.2, 1.6], sHit: s, noUD: true, noReact: true, h: 1 });
    h.last = -9; h.anim = (tti, dt, g) => { if (g.player.air) h.last = g.playTime ?? 0; h.g = g; };
    h.hits = (pl) => !pl.air && (h.g?.playTime ?? 0) - h.last > 0.35; h.inDanger = (pl) => !pl.air && h.hits(pl);
    h.soft = (g) => { SCR.t = 0; au()?.sfx('squeak', 0.9); mouse.flinch?.(0.6); const p = mouse.root.position; g.fx.dust(p.x, p.y, p.z, 5, 2.5, 0.5); dir.shake?.(0.08); };
    h.onReset = () => { h.last = -9; }; return h;
  };
  // THE JET: under his weight a joint of the water pipe lets go: it shudders and drips - and the water shoots out sideways over the
  // pipe beside it. Two of the three pipes are under it: over onto the gas pipe, and by.
  const jet = (s) => {
    const h = mk({ type: 'jet', kind: 'lane', aim: 'fixed', lanes: [0, 1], tele: 1.3, zone: [0.9, 0.9], fail: 'squash', sHit: s, lead: 60, linger: 30 }), at0 = W(s, L.lane * 1.72, new THREE.Vector3());
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }), G = new THREE.Group();
    const blades = (n, r0, len, al, seed) => {      // (thin blades fanned out round the way it shoots: white at the joint, blue and gone at the end)
      const P = [], C = [], rn = (k) => { const x = Math.sin(seed * 91.7 + k * 47.3) * 9301; return x - Math.floor(x); };
      for (let k = 0; k < n; k++) { const an = 2 * PI * (k + rn(k)) / n, o = r0 * (0.25 + 0.75 * rn(k + 50)), l = len * (0.7 + 0.35 * rn(k + 90)), c = Math.cos(an), d = Math.sin(an), w = 0.1 + 0.12 * rn(k + 20), q = (u, side) => [c * (0.12 + o * u * u) - d * w * side * (0.5 + u), l * u, d * (0.12 + o * u * u) + c * w * side * (0.5 + u)], K = (u) => [0.86 - 0.3 * u, 0.94 - 0.16 * u, 1.05, al * (1 - u) ** 0.7]; for (let e = 0; e < 4; e++) { const a = e / 4, b = (e + 1) / 4; for (const [u, sd] of [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]]) { P.push(...q(u, sd)); C.push(...K(u)); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); const m2 = new THREE.Mesh(g, mat); m2.frustumCulled = false; G.add(m2); return m2;
    };
    const a = blades(16, 1.5, 7.4, 0.7, 1), b = blades(12, 0.7, 6.2, 0.95, 2); G.position.copy(at0); G.rotation.x = PI / 2; G.position.x += 0.3; h.mesh = hold(G);      // (out of the copper pipe, along the wall, towards the gas pipe)
    const ring = thing((q) => { q.fadd(FP.cyl(1.25, 1.25, 1.5, 9), { pos: [0, 0, 0], color: 0x3a3c46, color2: 0x5a5c68, metal: 0.7, rough: 0.4, tone: 0.16 }); q.fadd(FP.cyl(0.34, 0.34, 3.2, 6), { pos: [0.4, 0, 0], rot: [0, 0, PI / 2], color: 0xb08040, metal: 0.8, rough: 0.35, tone: 0.16 }); }); const rp = W(s, L.lane * 1.72, new THREE.Vector3()); rp.x -= 0.9; ring.position.copy(rp); root.add(ring);
    h.anim = (tti, dt, g) => {
      const on = tti < 1.45, k = smooth((1.45 - tti) / 0.12), sh = tti < 2.1 && tti > -0.5 ? 1 : 0, T = g.playTime ?? 0; G.visible = on;
      ring.rotation.set(0.12 * sh * Math.sin(T * 61), 0, 0.1 * sh * Math.sin(T * 47)); ring.position.z = rp.z + 0.12 * sh * Math.sin(T * 53);
      if (on) { const w = 1 + 0.12 * Math.sin(T * 43) + 0.08 * Math.sin(T * 71); a.scale.set(w, k * (0.94 + 0.08 * Math.sin(T * 37)), w); b.scale.set(1, k, 1); a.rotation.y = Math.floor(T * 30) * 2.4; b.rotation.y = -Math.floor(T * 30 + 0.5) * 1.7; G.rotation.z = 0.03 * Math.sin(T * 29); }
      h.dr = (h.dr ?? 0) + dt; if (dt > 0 && h.dr > (on ? 0.05 : 0.16) && sh) { h.dr = 0; g.fx.drops(at0.x + 0.6, at0.y - (on ? 0 : 0.8), at0.z + (on ? 2 + 4 * Math.abs(Math.sin(T * 9)) : 0), on ? 3 : 1, on ? 6 : 2, 0.3); }
      if (on && !h.burst) { h.burst = true; au()?.sfx('swish', 1.4); au()?.sfx('clang', 0.6); g.fx.drops(at0.x + 0.5, at0.y, at0.z + 1, 16, 10, 0.4); dir.shake?.(0.1); }
    };
    h.onReset = () => { h.burst = false; h.dr = 0; G.visible = false; }; h.onHide = () => { G.visible = false; }; return h;
  };
  // THE PIGEONS: two of them asleep on the pipes' brackets. Round them - and they are up and away in his face.
  const pigeon = (tone) => {
    const G = new THREE.Group(), c = [[0x7c86a2, 0x9aa4be], [0x8a7c86, 0xb0a2a8]][tone], dk = 0x3c4258;
    // a feather: a long kite from its quill to its tip, a little roof along its middle, seen from both sides
    const feather = (b, from, to, w, y, o) => {
      const dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w, at = (u, sd, h = 0) => [from[0] + dx * u + nx * sd, y + h, from[1] + dz * u + nz * sd], T = [];
      const A = at(0, 0.5), B = at(0, -0.5), C = at(0.72, 0.62), D = at(0.72, -0.62), E = at(1, 0), M = at(0, 0, 0.05), N = at(0.72, 0, 0.07);
      for (const [p, q, r] of [[A, C, N], [A, N, M], [M, N, D], [M, D, B], [C, E, N], [N, E, D]]) T.push(p, q, r, p, r, q);
      b.fadd(FP.tris(T), { rough: 0.8, tone: 0.16, ...o });
    };
    G.add(thing((b) => {
      b.fadd(FP.lump(1.15, 1, (v) => { const t = (v.z + 1.15) / 2.3; v.x *= 0.5 + 0.46 * Math.sin(PI * Math.min(1, t * 0.78 + 0.1)); v.y *= 0.5 + 0.5 * Math.sin(PI * Math.min(1, t * 0.8 + 0.08)); v.z *= 1.42; }), { pos: [0, 1.25, -0.1], rot: [-0.25, 0, 0], color: c[0], color2: c[1], rough: 0.7, tone: 0.1, edge: 0 });
      b.fadd(FP.ico(0.74, 1), { pos: [0, 1.78, 0.92], scale: [0.92, 1.1, 0.86], rot: [0.35, 0, 0], color: 0x4a7a72, color2: 0x7a5a92, rough: 0.35, metal: 0.25, tone: 0.24, edge: 0 });
      b.fadd(FP.ico(0.52, 1), { pos: [0, 2.5, 1.2], scale: [0.92, 0.96, 1.08], color: dk, color2: 0x596280, rough: 0.6, tone: 0.14, edge: 0 });
      b.fadd(FP.cyl(0.03, 0.15, 0.5, 5), { pos: [0, 2.4, 1.9], rot: [PI / 2 + 0.22, 0, 0], color: 0x2a2624, rough: 0.6 }); b.fadd(FP.ico(0.13, 0), { pos: [0, 2.5, 1.72], scale: [1.1, 0.7, 1], color: 0xe8dccb, rough: 0.8 });
      for (const q of [-1, 1]) { b.fadd(FP.ico(0.13, 1), { pos: [q * 0.42, 2.6, 1.42], color: 0xf08a2a, rough: 0.3 }); b.fadd(FP.cyl(0.07, 0.08, 0.6, 5), { pos: [q * 0.34, 0.28, 0.05], rot: [0.5, 0, 0], color: 0xc0605a, rough: 0.7 }); }
      for (let i = -2; i <= 2; i++) feather(b, [i * 0.12, -1.2], [i * 0.42, -2.75 + 0.07 * i * i], 0.46, 1.02 - 0.03 * Math.abs(i), { color: i % 2 ? c[0] : c[1], color2: dk, split: 0.1 });
    }));
    // the wing: down on the arm, the arm's feathers behind it with the pigeon's two dark bars, the long dark ones of the hand spread like fingers
    G.w = [1, -1].map((q) => { const w = new THREE.Group(); w.position.set(q * 0.62, 1.75, 0.15); w.add(thing((b) => {
      const X = (x) => q * x;
      for (let i = 0; i < 5; i++) { const x = 0.2 + i * 0.36; feather(b, [X(x), 0.35], [X(x + 0.12 + i * 0.05), -1.35 - 0.05 * i], 0.5, -0.02 * i, { color: c[1], color2: c[0], split: 0.12 }); if (i > 0) feather(b, [X(x + 0.02), -0.62], [X(x + 0.1), -1.02], 0.44, 0.075 - 0.02 * i, { color: dk, color2: 0x2a2e40 }); }
      for (let i = 0; i < 6; i++) { const a = 1.35 - i * 0.215, l = 1.75 + 0.42 * i - 0.03 * i * i; feather(b, [X(1.95 + 0.09 * i), 0.35], [X(1.95 + 0.09 * i + l * Math.cos(a)), 0.35 - l * Math.sin(a)], 0.42, -0.1 - 0.018 * i, { color: i < 2 ? c[0] : dk, color2: i < 2 ? dk : 0x2a2e40 }); }
      b.fadd(FP.lump(0.62, 1, (v) => { v.x *= 1.9; v.y *= 0.24; v.z *= 0.72; }), { pos: [X(1.05), 0.03, 0.3], rot: [0, X(-0.12), 0], color: c[1], color2: c[0], rough: 0.8, tone: 0.12, edge: 0 });
    })); G.add(w); return w; });
    return G;
  };
  const doves = (s) => {
    const h = mk({ type: 'pigeons', kind: 'lane', aim: 'fixed', lanes: [-1, 0], tele: 1.3, zone: [1.0, 1.2], fail: 'squash', sHit: s, lead: 80, linger: 30 });
    const B2 = [[-1, 0, 0.35], [0, 1, -0.4]].map(([l, tone, yaw], i) => { const g = pigeon(tone), p = W(s, l * L.lane * 1.0 - (i ? 0.1 : 0.35), new THREE.Vector3()); p.x += 0.1; p.y -= 1.0 - 0.3 * i; g.position.copy(p); g.scale.setScalar(1.12); const sh = thing((b) => b.fadd(FP.tbox(2.6, 0.3, 2.3, 0, 0), { pos: [0, -0.18, 0], color: 0x3a3a42, color2: 0x55555f, metal: 0.5, rough: 0.5, tone: 0.16 })); sh.position.copy(p); root.add(sh); root.add(g); return { g, p, l, yaw, i }; });      // (each on the pipe's bracket)
    h.anim = (tti, dt, g) => {
      const T = g.playTime ?? 0;
      for (const o of B2) {
        const t0 = 0.24 - 0.09 * o.i, u = t0 - tti, W2 = o.g.w;
        if (u < 0) { o.g.position.copy(o.p); const wake = smooth((0.75 - tti) / 0.2); o.g.rotation.set(0.12 * (1 - wake), PI / 2 + o.yaw + 0.5 * wake * Math.sin(T * 9 + o.i), 0); o.g.position.y += 0.08 * Math.sin(T * 2.2 + o.i * 2); for (const [q, w] of [[1, W2[0]], [-1, W2[1]]]) { w.rotation.set(0, q * 1.35, q * -1.05); w.scale.setScalar(0.62); } }
        else { const f = Math.sin(u * 44 + o.i); o.g.position.set(o.p.x + 16 * u + 6 * u * u, o.p.y + 9 * u + 16 * u * u, o.p.z + (o.i ? -9 : 11) * u); o.g.rotation.set(-0.35, PI / 2 + (o.i ? 0.7 : -0.7), 0); for (const [q, w] of [[1, W2[0]], [-1, W2[1]]]) { w.rotation.set(0, 0, q * (0.25 + 0.95 * f)); w.scale.setScalar(1); } }
        o.g.visible = u < 1.3;
      }
      if (tti < 0.24 && !h.up) { h.up = true; au()?.sfx('swish', 1.1); const p = B2[0].p; g.fx.dust(p.x + 1, p.y + 1, p.z - 0.8, 8, 4, 0.45, [0.9, 0.92, 1]); }
    };
    h.onReset = () => { h.up = false; for (const o of B2) { o.g.visible = true; o.g.position.copy(o.p); } }; return h;
  };
  // THE GRAB: right under the top the man has caught up: his left hand wide of the pipes, open - and up onto the pipe the rat is on
  const reach = mk({ type: 'wallgrab', kind: 'lane', aim: 'player', lockAt: 0.62, tele: 0.9, zone: [1.4, 1.1], fail: 'squash', sHit: sG });
  reach.anim = (tti) => {
    if (tti < 1.1 && tti > 0.3 && !reach.yelled && chef.mode === 'wall') { reach.yelled = true; au()?.voice?.('chef', 'TI PRENDO!', 1.8); const hp = chef.h.headPos(_v); game.say('TI PRENDO!', hp.x + 4, hp.y + 1, hp.z - 5, { life: 1.0, size: 0.95, kind: 'shout' }); }
    if (tti <= 0 && !reach.shut) { reach.shut = true; au()?.sfx('clang', 1.0); dir.shake?.(0.24); const p = W(sG, (reach.lanes[0] ?? 0) * L.lane, _w); game.fx.dust(p.x + 0.8, p.y, p.z, 8, 3.5, 0.55); }
  };
  reach.onReset = () => { reach.yelled = false; reach.shut = false; };
  const HZ1 = [
    hop('crate'), hop('bin'), hop('aw0'),
    slam(at('aw0', 8.5), 'MALEDETTO!', true),                               // on the awning: from his fist, down in the street, running for the pipe
    hop('p1a'), hurl(sT, 'LADRO!'), jet(sJ), doves(sP), reach, hop('lip'),      // up the pipes
  ];
  // THE CAT: stretched out asleep across the warm tiles, from the gutter up. Over it - and it is up on its feet, back arched, spitting.
  const cat = (s) => {
    const h = mk({ type: 'al_cat', kind: 'low', lanes: [-1, 0, 1], tele: 1.1, coilAt: 0.3, zone: [1.0, 1.1], fail: 'trip', sHit: s, h: 1.1 });
    const W1 = { color: 0xd2c4b4, color2: 0xe6dacb, rough: 0.9, tone: 0.12, mat: 'plain' }, G1 = { color: 0x34303c, color2: 0x4a4452, rough: 0.9, tone: 0.16, mat: 'plain' }, PK = { color: 0xd98a84, rough: 0.6, tone: 0.08 };
    const body = new THREE.Group(), front = new THREE.Group(), mid = new THREE.Group(), rear = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), paws = new THREE.Group(), legs = new THREE.Group(); body.add(front, mid, rear);
    front.add(thing((b) => { b.fadd(FP.ico(1, 2), { pos: [1.45, 1.05, 0.05], scale: [1.2, 1.02, 1.1], ...W1 }); b.fadd(FP.ico(1, 1), { pos: [1.05, 1.62, 0.1], scale: [0.8, 0.46, 0.8], ...G1 }); }));      // (the shoulders, the back, the haunches: they part company when it arches)
    mid.add(thing((b) => { b.fadd(FP.ico(1, 2), { pos: [-0.1, 0.98, 0], scale: [1.9, 1.0, 1.08], ...W1 }); b.fadd(FP.ico(1, 1), { pos: [-0.5, 1.5, -0.02], scale: [1.3, 0.54, 0.86], ...G1 }); }));
    rear.add(thing((b) => { b.fadd(FP.ico(1, 2), { pos: [-1.7, 0.98, 0.08], scale: [1.2, 1.02, 1.2], ...W1 }); b.fadd(FP.ico(1, 1), { pos: [-2.0, 1.5, 0.08], scale: [0.82, 0.52, 0.86], ...G1 }); }));
    paws.add(thing((b) => { for (const [x, z] of [[1.9, -0.95], [2.5, -0.6], [-1.6, -1.15], [-2.3, -0.9]]) b.fadd(FP.ico(1, 1), { pos: [x, 0.3, z], scale: [0.42, 0.3, 0.7], ...W1 }); }));
    legs.add(thing((b) => { for (const [x, z, k] of [[1.75, -0.5, 1], [1.45, 0.55, 1], [-1.65, -0.55, 1.25], [-1.95, 0.6, 1.25]]) { b.fadd(FP.cyl(0.44 * k, 0.27, 1.9, 7), { pos: [x, 1.15, z], ...W1 }); b.fadd(FP.ico(1, 1), { pos: [x, 0.22, z - 0.12], scale: [0.36, 0.24, 0.46], ...W1 }); } }));
    head.add(thing((b) => {
      b.fadd(FP.ico(1, 2), { pos: [0.35, 0, -0.1], scale: [0.98, 0.86, 0.94], ...W1 }); b.fadd(FP.ico(1, 1), { pos: [0.3, 0.42, 0.12], scale: [0.72, 0.5, 0.72], ...G1 }); b.fadd(FP.ico(1, 1), { pos: [0.55, -0.24, -0.82], scale: [0.5, 0.34, 0.36], ...W1 });
      for (const q of [-1, 1]) { b.fadd(FP.cone(0.4, 0.8, 4), { pos: [0.35 + q * 0.58, 0.86, 0.02], rot: [0.1, 0.4, -q * 0.3], ...G1 }); b.fadd(FP.cone(0.22, 0.5, 4), { pos: [0.35 + q * 0.57, 0.84, -0.14], rot: [0.1, 0.4, -q * 0.3], ...PK }); }
      b.fadd(FP.ico(0.12, 0), { pos: [0.55, -0.08, -1.16], scale: [1.3, 0.8, 1], ...PK });
    }));
    const lids = thing((b) => { for (const q of [-1, 1]) b.fadd(FP.tbox(0.42, 0.09, 0.1, 0, 0), { pos: [0.42 + q * 0.38, 0.12, -0.93], rot: [0, -q * 0.25, -q * 0.16], color: 0x3a3038, rough: 0.7 }); }), eyes = thing((b) => { for (const q of [-1, 1]) { b.fadd(FP.ico(0.24, 1), { pos: [0.42 + q * 0.38, 0.14, -0.84], color: 0xd8f060, color2: 0xf4ff9a, emit: 0.7, rough: 0.2 }); b.fadd(FP.ico(0.1, 1), { pos: [0.44 + q * 0.38, 0.14, -1.04], scale: [0.55, 1.6, 0.6], color: 0x101014, rough: 0.2 }); } b.fadd(FP.ico(0.22, 1), { pos: [0.55, -0.42, -1.0], scale: [1, 1.1, 0.7], color: 0x8a2a34, rough: 0.6 }); }); head.add(lids); head.add(eyes); head.position.set(2.55, 1.15, -0.35);
tail.add(thing((b) => { let x = 0, z = 0, a = 2.6; for (let i = 0; i < 19; i++) { const l = 0.24, u = i / 18; b.fadd(FP.ico(1, 1), { pos: [x, 0, z], scale: [0.4, 0.34 - 0.1 * u * u, 0.36 - 0.1 * u * u], rot: [0, a, i * 0.6], ...(i > 13 ? G1 : W1) }); x += Math.cos(a) * l; z -= Math.sin(a) * l; a += 0.17; } })); tail.position.set(-2.6, 0.45, 0.2);
    const C = new THREE.Group(); C.add(body, paws, legs, head, tail); C.rotation.set(0, 0, -Math.atan(EB)); C.position.y = -0.15; place(s, C);
    h.anim = (tti, dt, g) => {
      const T = g.playTime ?? 0, up = smooth((0.12 - tti) / 0.16), br = Math.sin(T * 2.4) * (1 - up); eyes.visible = up > 0.1; lids.visible = !eyes.visible;
      paws.visible = up < 0.35; legs.visible = !paws.visible; legs.scale.set(0.82, 0.2 + 0.95 * up, 0.9);
      body.scale.set(1 - 0.16 * up, 1 + 0.03 * br, 1 - 0.14 * up); body.position.y = 1.2 * up; mid.position.y = 0.42 * up; mid.scale.set(1 - 0.12 * up, 1, 1); front.rotation.z = -0.12 * up; rear.rotation.z = 0.1 * up; body.rotation.z = 0.02 * up * Math.sin(T * 44);
      head.position.set(2.55 - 0.35 * up, 1.15 + 0.03 * br + 1.25 * up, -0.35 - 0.35 * up); head.rotation.set(0.12 * (1 - up) - 0.1 * up, 0.25 - 0.3 * up, 0.34 * (1 - up)); tail.position.set(-2.55 + 0.35 * up, 0.45 + 1.9 * up, 0.2); tail.rotation.set(0, 0.08 * Math.sin(T * 1.7) * (1 - up), -1.25 * up); tail.scale.setScalar(1 + 0.3 * up);
      if (tti < 0.1 && !h.spat) { h.spat = true; au()?.sfx('swish', 1.2); au()?.sfx('squeak', 0.5); }
    };
    h.onReset = () => { h.spat = false; }; return h;
  };
  // (v58) THE WHIP. At the gutter's end the builders' cable is under his hand and the rat is out on it: he takes it in his left fist,
  // hauls it up - and down with all his weight: a wave runs out along the cable under the rat's feet. Over it. (WL.wh is its clock;
  // whipY bends the cable - cableFx - and his fist goes with it)
  const whip = (s, line) => {
    const h = mk({ type: 'chefwhip', kind: 'low', lanes: [-1, 0, 1], tele: 1.2, coilAt: 0.3, zone: [1.3, 1.0], fail: 'trip', sHit: s, h: 1.1, noTrail: true });
    WHIP.hit = CT0 + (1 - CT0) * (s - m.cab0) / (m.cab1 - m.cab0);
    h.anim = (tti) => {
      if (tti < 1.1 && tti > 0.5 && !h.yelled && chef.mode === 'wall') { h.yelled = true; au()?.voice?.('chef', line, 1.7); const hp = chef.h.headPos(_v); game.say(line, hp.x + 5, hp.y + 4, hp.z + 2, { life: 1.0, size: 0.9, kind: 'shout' }); }
      if (tti < WHIP.go + 0.03 && tti > 0 && !h.cracked && chef.mode === 'wall') { h.cracked = true; au()?.sfx('swish', 1.2); au()?.sfx('thunk', 0.7); dir.shake?.(0.1); }
      if (tti <= 0 && !h.past) { h.past = true; au()?.sfx('swish', 0.7); }
    };
    h.onReset = () => { h.yelled = false; h.cracked = false; h.past = false; };
    return h;
  };
  const CBL = SET.meshes.cable ? (() => { SET.meshes.cable.userData.keep = true; const pos = SET.meshes.cable.geometry.attributes.position, a = U.cab.a, b = U.cab.b, d = [b[0] - a[0], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1]; return { pos, y0: Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i)), t: Float32Array.from({ length: pos.count }, (_, i) => ((pos.getX(i) - OX - a[0]) * d[0] + (pos.getZ(i) - OZ - a[2]) * d[1]) / l2), on: false }; })() : null;
  const cableFx = () => { if (!CBL) return; const live = WHIP.T < 1.2 && WHIP.T > -0.7 && chef.mode === 'wall'; if (!live && !CBL.on) return; for (let i = 0; i < CBL.pos.count; i++) CBL.pos.setY(i, CBL.y0[i] + (live ? whipY(CBL.t[i]) : 0)); CBL.pos.needsUpdate = true; CBL.on = live; };
  // THE LOOSE BOARD. The builders left a board lying over a stub of scaffold pipe on their deck, a paint pot on its low end. The man comes
  // over the rail and down with his whole weight on the high end - and the low one, with the rat just on it, flies up. Over it.
  const board = (s) => {
    const h = mk({ type: 'al_board', kind: 'low', lanes: [-1, 0, 1], tele: 1.1, coilAt: 0.3, zone: [1.0, 1.0], fail: 'trip', sHit: s, h: 1.2, noTrail: true, lead: 90, linger: 40 });
    const A0 = [16.9, 142.7], A1 = [31.6, 150.1], LEN = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), PV = 1.35, TILT = Math.asin(PV / (LEN / 2)), DY = Y2 + 0.62;
    const G = new THREE.Group(), T = new THREE.Group(), WD = { color: 0xb98a55, color2: 0xd6ac74, rough: 0.8, tone: 0.16, mat: 'wood' };
    G.position.set(OX + (A0[0] + A1[0]) / 2, OY + DY, OZ + (A0[1] + A1[1]) / 2); G.rotation.y = Math.atan2(-(A1[1] - A0[1]), A1[0] - A0[0]); root.add(G); G.add(T); T.position.y = PV;
    T.add(thing((b) => { b.fadd(FP.tbox(LEN, 0.34, 2.5, 0, 0.02), { pos: [0, 0.17, 0], ...WD, jit: 0.03 }); for (const q of [-1, 1]) { b.fadd(FP.box(0.5, 0.42, 2.62), { pos: [q * (LEN / 2 - 0.5), 0.17, 0], color: 0x6a6a74, color2: 0x8a8a94, metal: 0.6, rough: 0.5, tone: 0.16 }); for (const z of [-0.8, 0.8]) b.fadd(FP.cyl(0.12, 0.12, 0.1, 6), { pos: [q * (LEN / 2 - 1.3), 0.37, z], color: 0x4a4a52, metal: 0.6, rough: 0.5 }); } }));
    G.add(thing((b) => { b.fadd(FP.cyl(0.62, 0.62, 4.2, 9), { pos: [0, 0.62, 0], rot: [PI / 2, 0, 0], color: 0x55555f, color2: 0x7a7a86, metal: 0.6, rough: 0.45, tone: 0.16 }); }));
    const pot = hold(thing((b) => { b.fadd(FP.cyl(0.92, 0.8, 1.5, 9), { pos: [0, 0.75, 0], color: 0xb7b2a6, color2: 0xd4cfc2, metal: 0.4, rough: 0.5, tone: 0.16 }); b.fadd(FP.cyl(0.8, 0.8, 0.12, 9), { pos: [0, 1.46, 0], color: 0xc8402c, rough: 0.5, tone: 0.1 }); b.fadd(FP.tbox(0.4, 0.3, 0.2, 0, 0), { pos: [0.72, 1.1, 0.3], color: 0xc8402c, rough: 0.5 }); b.fadd(FP.torus(0.92, 0.05, 4, 10, PI), { pos: [0, 1.4, 0], rot: [0.9, 0, 0], color: 0x6a6a70, metal: 0.7, rough: 0.4 }); }));
    pot.scale.setScalar(0.86); const PX = LEN / 2 - 0.95, PZ = 0.5, ang = (u) => u <= 0 ? -TILT : -TILT + 2 * TILT * Math.min(1, u / 0.07) + (u > 0.07 ? 0.24 * Math.exp(-5 * (u - 0.07)) * Math.sin((u - 0.07) * 24) : 0);      // (the high end down in a moment; the other one whips on, and settles)
    h.anim = (tti, dt, g) => {
      const u = -tti; T.rotation.z = ang(u); pot.visible = true;
      if (u <= 0) { G.updateMatrixWorld(true); pot.position.set(PX, 0.36, PZ).applyMatrix4(T.matrixWorld); pot.rotation.set(0, 0.6, 0); }
      else {      // (up in a high arc over the parapet and down on the roof, well to the side of the way; it hops once and rolls over)
        const p0 = G.localToWorld(_v.set(PX * Math.cos(TILT), 2 * PV + 0.3, PZ)), fl = OY + Y2 + 0.05, U1 = 1.42, w = Math.min(u, U1), v = clamp((u - U1) / 0.4), q = Math.min(1, u / 2.4);
        pot.position.set(p0.x + 17 * w + 3 * v, u < U1 ? Math.max(fl, p0.y + 35 * u - ((p0.y - fl) / U1 + 35) / U1 * u * u) : fl + 1.6 * Math.sin(PI * v) + 0.7 * v, p0.z - 6.5 * w - 1.2 * v); pot.rotation.set(0.5 * Math.sin(PI * v), 0.6 + 2 * q, -9 * w - (PI / 2 + 4 * PI - 9 * U1) * v);
        if (u > U1 && !h.clank) { h.clank = true; au()?.sfx('clang', 0.7); }
      }
      if (u > 0 && !h.went) { h.went = true; au()?.sfx('thunk', 1.3); au()?.sfx('swish', 1.2); dir.shake?.(0.42); g.fx.dust(OX + 17.5, OY + DY, OZ + 143, 14, 6, 0.8, [0.85, 0.78, 0.7]); const e = G.localToWorld(_w.set(PX, 0.6, 0)); g.fx.dust(e.x, e.y, e.z, 7, 4, 0.5, [0.85, 0.78, 0.7]); }
    };
    h.onReset = () => { h.went = h.clank = false; T.rotation.z = -TILT; pot.visible = true; }; return h;
  };
  const HZ2 = [cat(at('eave1', -9)), hop('cab0'), whip(sW, 'ECCOTI!'), hop('tube0'), board(sV0 + 0.86 * (sV1 - sV0)), low(at('seam', -6))];

  // THE SLOT. He must take off from the plank: the later, the further (his whole run-up is in it); too soon and he comes down in the
  // slot; off the end without a jump and he is over nothing. NEED: the carry to B's terrace (and a little more); a jump made more than
  // WIN before the plank's end cannot carry that far.
  const NEED = m.land - m.p1 + 1.5, WIN = 9.5;
  const GJ = { took: false, d: 99 };
  const gap = mk({ type: 'gap', kind: 'low', lanes: [-1, 0, 1], tele: 1.4, zone: [0, m.land - m.p1], fail: 'squash', sHit: m.p1, slowScale: 1 });
  gap.hits = (pl) => !pl.air;
  gap.inDanger = (pl) => !pl.air && GJ.d < WIN && GJ.d > -0.5;      // (the tools' hint: the right moment)
  gap.anim = (tti, dt, g, c) => {
    const pl = g.player, d = m.p1 - c.s; GJ.d = d;
    if (pl.air && !GJ.took && d >= -0.6 && d < 22) { GJ.took = true; pl._jump(Math.min(d + NEED, WIN + NEED) / c.speed); au()?.sfx('whoosh', 1.2); if (chef.mode === 'chase' && g.state === 'play') diveStart(c); }
    if (!pl.air && GJ.took && c.s < m.p1 - 1) GJ.took = false;
  };
  gap.onReset = () => { GJ.took = false; GJ.d = 99; };
  // THE GRAB: in the air, the chef's hand closes on the lane he is in (twist away: left or right)
  const grab = mk({ type: 'grab', kind: 'lane', aim: 'player', lockAt: 0.9, tele: 1.0,      // (v61: no slow motion on his hand any more - it is read earlier instead)
    zone: [1.6, 1.6], fail: 'squash', sHit: lerp(m.p1, m.land, 0.42), noTrail: true, slowScale: 1 });
  grab.onLock = (g) => {
    CF.grab = WR(grab.sHit, (grab.lanes[0] ?? 0) * L.lane, new THREE.Vector3()); CF.grab.y = mouse.root.position.y + 1;
  };
  grab.anim = (tti) => {
    if (CF.grab && tti > 0) CF.grab.y = mouse.root.position.y + 1;
    if (tti <= 0 && !grab.closed) { grab.closed = true; au()?.sfx('swish', 1.3); }
  };
  grab.onPass = () => { au()?.voice?.('chef', 'NOOO!', 2); };
  grab.onReset = () => { grab.closed = false; CF.grab = null; };
  const hazards = [...HZ1, ...HZ2, gap, grab];

  // ================================================================== the rats on B's terrace (the real rat, many times over)
  const rats = [];
  for (const o of app.kitchen?.root.children || []) if (o.material?.isShaderMaterial) blind(o, 'alley climb climb2 leap cheer' + (/flames|steam/.test(o.name) ? ' storeroom gap' : ''));      // (the kitchen's steam, flames and beams: far behind now)
  for (let i = 0; i < 9; i++) {
    const r = new Mouse(app.models, { tier: 'low' }); r.addTo(scene);      // (the coarse model: there are nine of them, and never close)
    r.root.visible = false; r.tail.visible = false;
    // (a ring about where he stops, open on the slot's side - where the lens is - with the moon and the hill town behind them)
    const a = (-98 + i * 25) * PI / 180, rr = [6.2, 6.8, 6.4, 5.9, 5.2, 5.9, 6.6, 7.2, 6.8][i], tone = [[1.1, 0.92, 0.8], [0.72, 0.72, 0.78], [1.2, 1.15, 1.1], [0.9, 0.8, 0.72], [1, 1, 1]][(i * 3) % 5];
    r.home = new THREE.Vector3(OX + R.rx + Math.sin(a) * rr, OY + YB, OZ + RING + Math.cos(a) * rr); r.root.position.copy(r.home);
    r.root.scale.setScalar(mouse.root.scale.x * (0.7 + 0.07 * ((i * 5) % 4))); r.uni.uTint.value.setRGB(...tone);      // (his size, more or less; each its own coat)
    r.setDetail(false); r.ph = i * 1.37; r.groundY = OY + YB; r.cheeseVisible = false; r.setState(i % 3 ? 'idle' : 'grab', 0.01); rats.push(r);
  }
  // the last picture: TOPO on the very ledge over the slot, thumbs in his ears and his tongue out at the man on the line; two friends
  // behind him on the parapet, one with the cheese, one bending over to look
  const LEDGE = { x: R.line.x + 11, y: A.roofB.y + 0.12, z: A.gap.z1 - 2.6 }, PALS = [[2, 4.2, 0, 0.3, -0.75, 'grab'], [5, -4.4, 0, 0.2, -0.2, 'reach']];      // (rat, dx, dy, dz, turn, what he does)
  const peek = (v) => { for (const [i, dx, dy, dz, ry, st] of PALS) { const r = rats[i]; r.peek = v; r.cheeseVisible = v && st === 'grab'; if (v) { r.root.position.set(OX + LEDGE.x + dx, OY + LEDGE.y + dy, OZ + LEDGE.z + dz); r.groundY = r.root.position.y; r.root.rotation.set(0, PI + ry, 0); r.setState(st, 0.05); } else r.groundY = OY + YB; } };
  const onLedge = (g) => {      // (Topo himself; the cheese is with a friend for a moment: he needs both paws)
    mouse.root.position.set(OX + LEDGE.x, OY + LEDGE.y, OZ + LEDGE.z); mouse.root.rotation.set(0, PI - 0.55, 0); mouse.noCheese = true; mouse.cheeseVisible = false; mouse.setState('taunt', 0.05); g.groundY = OY + LEDGE.y; g.mparams.runRate = 0;
  };
  // (they are there once the lens has come far enough up the roofs to see them)
  let plain = false;
  const showRats = (v) => {
    v = v && (game.clip === leap || game.clip === cheer || app.camera.position.distanceToSquared(rats[8].home) < 80 * 80);
    if (v && !plain) { plain = true; for (const r of rats) for (const q of [r.root, r.tail]) q.traverse((o) => { o.layers.disable(MIRROR_LAYER); o.castShadow = false; o.userData.of = r; }); }      // (nine small figures on a dark terrace: once in the picture is enough for a phone)
    for (const r of rats) { r.root.visible = v; r.tail.visible = v; } };
  const cheerRats = (dt, k, t) => {
    showRats(on); if (!rats[0].root.visible) return;
    const mp = mouse.root.position;
    for (const r of rats) {
      const j = Math.max(0, Math.sin(t * 6.5 + r.ph)) * 2.2 * k; if (!r.peek) r.root.position.set(r.home.x, OY + YB + j, r.home.z);
      if (!r.peek) r.root.rotation.y = Math.atan2(mp.x - r.root.position.x, mp.z - r.root.position.z);
      if (k > 0.5 && r.state === 'idle' && (r.ph * 10 | 0) % 2) r.setState('grab', 0.2);
      r.update(dt, { u: 0.3, vy: 0, lateral: 0, runRate: 4 });
    }
  };

  // ================================================================== in and out of the set
  let on = false;
  const enter = () => { if (on) return; on = true; root.visible = true; SET.enter(); showRats(true); au()?.scene?.('chase'); au()?.music?.(true, 0.6); };
  const leave = () => { if (!on) return; on = false; root.visible = false; SET.leave(); showRats(false); chef.h.root.visible = false; chef.pan.visible = false; };

  // ================================================================== the clips
  const ITA = 'MI HAI DISTRUTTO IL RISTORANTE,<br>TOPO MALEDETTO!', HEB = '<bdi dir="rtl">הרסת לי את המסעדה,<br>עכבר מטומטם!</bdi>';
  // (v58, the owner: "out of the restaurant we must see the place where he runs from the chef") OUT: the trattoria's back door into
  // this alley. The leaf stands ajar; he shoots out through the gap and away along the wall; it swings to behind him on its spring
  // (clack) and he skids round to face it - and in 'alley' it shudders and bursts open
  const OUT_D = 1.0, OV = 36, OB = 0.3, P0 = new THREE.Vector3(), PC = new THREE.Vector3(), P1 = new THREE.Vector3(), OL = [];
  const bez = (u, out) => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return out.set(a * P0.x + b * PC.x + c * P1.x, OY, a * P0.z + b * PC.z + c * P1.z); };
  const outLeaf = (t) => { const k = smooth((t - 0.5) / 0.2); return 0.5 * (1 - k) - (t > 0.7 ? 0.05 * Math.exp(-9 * (t - 0.7)) * Math.sin((t - 0.7) * 40) : 0); };
  const outC = new CineClip(game, {
    name: 'out', dur: OUT_D, bars: true, held: 0.4, dof: 0.6, closeup: true, prime: true,
    onEnter(g) {
      g.player.reset(0); mouse.override = null; mouse.root.visible = true; chef.h.root.visible = false; chef.pan.visible = false; this.clack = 0; this.sq = 0;
      const f = UP.at(SKID, _f); P1.set(f.x, OY, f.z); P0.set(OX + A.door.x + 2.5, OY, OZ + A.door.z - A.door.hw + 1.4); PC.set(f.x, OY, P0.z - 1.2);
      OL.length = 0; let l = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(); bez(0, a); OL.push(0);
      for (let i = 1; i <= 32; i++) { bez(i / 32, b); l += a.distanceTo(b); OL.push(l); a.copy(b); }      // (arc length along his curve out)
      this.T = (l - OV * OB / 2) / OV + OB; dir.cut();
    },
    onUpdate(g, c, t) {
      // his run: flat out, then a skid to a stop over the last OB s; the heading follows the curve, then he turns round to the door
      const L = OL[32], T = this.T, tr = t + 0.15, d = tr < T - OB ? OV * tr : tr < T ? L - OV * (T - tr) ** 2 / (2 * OB) : L;      // (tr: in at the leaf's edge - the first strides are behind it)
      let i = 1; while (i < 32 && OL[i] < d) i++; const u = (i - 1 + clamp((d - OL[i - 1]) / Math.max(1e-6, OL[i] - OL[i - 1]))) / 32;
      bez(u, _v); bez(Math.min(1, u + 0.02), _w); mouse.root.position.copy(_v); g.groundY = OY;
      const hRun = u < 0.98 ? Math.atan2(_w.x - _v.x, _w.z - _v.z) : 0, hDoor = Math.atan2(OX + 34 - P1.x, OZ + A.door.z - P1.z);
      let dh = hDoor - hRun; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      mouse.root.rotation.set(0, hRun + dh * smooth((tr - T + 0.12) / 0.3), 0); mouse.setState(tr < T - 0.05 ? 'run' : 'idle', 0.1); g.mparams.runRate = 24; mouse.lookBack = 0;
      if (t > 0.05 && !this.sq) { this.sq = 1; au()?.sfx('squeak', 0.8); }
      leaf.rotation.y = outLeaf(t); if (t > 0.7 && !this.clack) { this.clack = 1; au()?.sfx('door', 0.55); }
      chef.h.root.visible = false; chef.pan.visible = false; if (FK) FK.intensity = 0;
      // the lens: a rat's height across the alley from the door - on the gap as he shoots out of it, with him as he curves away along
      // the wall toward us, and at the end over his shoulder to the shut door he is staring at
      const k = smooth(t / OUT_D), w1 = smooth((t - 0.08) / 0.32), w2 = smooth((t - 0.68) / 0.35), mp = mouse.root.position;
      _q.set(OX + A.door.x, OY + 2, OZ + A.door.z - A.door.hw + 1.5).lerp(_h.set(mp.x, OY + 1.4, mp.z), w1);
      _q.lerp(_h.set(lerp(mp.x, OX + A.door.x, 0.45), OY + 3.4, lerp(mp.z, OZ + A.door.z, 0.45)), w2);
      dir.free(OX + 14 + 1.2 * k, OY + 2.8 - 0.2 * k, OZ + 10 - 0.6 * k, _q.x, _q.y, _q.z, 50, 0, 120);
      g.focusAt(mp.x, OY + 1, mp.z);
    },
  });
  const squat = () => { const a = app.camera.aspect; return smooth((a - 0.47) / 0.08) * (1 - smooth((a - 0.8) / 0.4)); };      // (an upright window that is not so tall - the game inside another app: 384 x 684 -: there is less above and below, so the lens takes in more)
  const alley = new CineClip(game, {
    name: 'alley', dur: CD, bars: true, held: 0.4, dof: 0.6, closeup: true, prime: true,
    onEnter(g) {
      g.player.reset(0); mouse.override = null; mouse.root.visible = true; this.said = 0; this.told = 0; this.bang = 0; this.cut = 0; this.tt = 0;
      CL.on = false; CL.vault = -1; RG.k = 0; RG.t = -1; RG.h = null; RG.b = 0; { const f = UP.at(0, _f); RG.led.x = f.x + f.fx * chefS(0); RG.led.z = f.z + f.fz * chefS(0); RG.led.yaw = f.heading; chef.h.root.position.set(RG.led.x, OY, RG.led.z); chef.h.root.rotation.set(0, f.heading, 0); } setMode('staged', alleyScript, alleyPost, rantBody); chef.body = rantBody; dir.cut();
    },
    onUpdate(g, c, t, dt) {
      ratAlley(g, t); this.tt = t;
      const ch = chef.h.root, s0 = chefS(t), f = UP.at(Math.max(0, s0), _f);
      ch.position.set(f.x + (s0 < 0 ? f.fx * s0 : 0), OY, f.z); ch.rotation.set(0, f.heading, 0);
      ch.visible = t > TB - 0.02;      // (v56: and on through the cut - he is after the rat in the wide shot, there when the climb begins)
      chef.pan.visible = ch.visible; chef.update(dt, 0); xfade(dt); if (XF.t < 0.4) panHand(panTip(t));
      leaf.rotation.y = t < TB ? -0.035 * Math.abs(Math.sin(t * 38)) * smooth((t - TB + 0.3) / 0.3) : doorAng(t - TB);
      if (t > TB && !this.bang) { this.bang = 1; au()?.sfx('door', 1.5); au()?.sfx('crash', 0.6); dir.shake?.(0.32); game.fx.dust(OX + A.door.x - 2, OY + 1, OZ + A.door.z, 14, 5, 0.9); }
      if (t > TO + 0.05 && !this.said) { this.said = 1; au()?.voice?.('chef', ITA.replace('<br>', ' '), 1.9); }
      if (t > TO + 0.58 && !this.told) { this.told = 1; const bx = app.camera.aspect > 1.2 ? 0.78 : 0.5, by = app.camera.aspect > 1.2 ? 0.14 : 0; g.ui.bubble(ITA, bx, 0.1 + by, { life: RUN0 - TO - 0.62, size: 0.66 - 0.07 * squat(), kind: 'shout', tilt: -2, pin: app.camera.aspect < 1 }); g.ui.bubble(HEB, bx, 0.18 + by * 1.5, { life: RUN0 - TO - 0.62, size: 0.66 - 0.07 * squat(), kind: 'shout', tilt: 0, pin: app.camera.aspect < 1 }); }
      if (FK) FK.intensity = t < RUN0 ? 520 * smooth((t - TB) / 0.5) : 0;
      // the lens: low in the alley, the rat in past it flat out toward the door; the door bursts - a snap in on it - and the chef is out
      // over him, the lens creeping in and up to his face through the rant; then the cut: the red house and his way up it
      if (t < RUN0) {
        const z = t < TB ? 0 : 1 - (1 - Math.min(1, (t - TB) / 0.22)) ** 3, k = smooth(t / RUN0), w = smooth((t - TO + 0.25) / 0.7), dn = smooth((t - 1.72) / 0.42), hp = _chd.set(OX + lerp(32.2, 27.4, dn), OY + lerp(21.4, 18.8, dn), OZ + 8.6);      // (dn: down over the rat)
        const wide = smooth(((g.app ?? app).camera.aspect - 1) / 0.45), sq = squat();      // (a computer's wide picture: from across the alley, so that he is in it from his boots to his hat)
        dir.free(OX + lerp(15 + 4 * k, -11 + 5 * k, wide), OY + lerp(2.6 + 1.6 * k, 4 + 1.5 * k, wide), OZ - lerp(20 - 6 * k, 17 - 4 * k, wide), lerp(OX + 32, hp.x, w), lerp(OY + lerp(9, 11, wide), hp.y - lerp(2 + 1.6 * sq, 6.6 - 0.8 * k, wide), w), lerp(OZ + A.door.z, hp.z, w), 60 - 11 * z - 5 * k + 5.5 * sq * w, 0, 120);
        const mp = mouse.root.position; if (t < TB) g.focusAt(mp.x, OY + 1, mp.z); else g.focusAt(hp.x, hp.y - 4, hp.z);
      }
      else {
        if (!this.cut) { this.cut = 1; dir.cut(); }
        const k = smooth((t - RUN0) / (CD - RUN0)), wide = smooth((app.camera.aspect - 1) / 0.45); dir.free(OX + lerp(24 - 2 * k, 16 - 1.5 * k, wide), OY + lerp(6 + 2 * k, 6 + k, wide), OZ - lerp(14 - 5 * k, 33 - 6 * k, wide), OX + lerp(-13, 9 - 2 * k, wide), OY + lerp(37, 15.5, wide), OZ + lerp(80, 30, wide), lerp(72 - 4 * k, 74 - 2 * k, wide), 0, 82);      // (the rat across the foot of the picture, the man after him, the house he will go up over them; a wide picture from further back: he is in it from his boots to his hat)
        g.focusAt(mouse.root.position.x, OY + 3, mouse.root.position.z);
      }
    },
    onExit() { mouse.lookBack = 0; },
  });
  // (what he does in the opening: out of the door at a run; both arms up over his head - "you have ruined my restaurant!" -; then right down over the rat with the pan, his face after it - "cursed
  //  rat!"; and after it. Recordings, one after the other, each from its own second: k is the next one)
  const RG = { k: 0, t: 9, h: null, b: 0, led: { x: 0, z: 0, yaw: 0 } }, RANT = [
    [-1, (M) => { M.place(RG.led.x, RG.led.z, RG.led.yaw, OY); M.hush(); M.ledBy(RG.led); M.play('chase_low', { fade: 0, at: 0.1 }); M.shape('R', 'fist'); M.shape('L', 'open'); }],
    [TB + 0.36, (M) => M.play('argue_b1', { at: 11.78, speed: 0.86, fade: 0.2, then: 'smash_a@0.9' })],
    [TB + 1.24, (M) => { RG.h = M.play('smash_a', { at: 0.92, speed: 1.0, fade: 0.26, hold: true }); }]];
  const rantBody = (dt) => {
    const M = BODY.m, t = RG.t, F = M.face, r = chef.h.root, L = RG.led; L.x = r.position.x; L.z = r.position.z; L.yaw = r.rotation.y; while (RG.k < RANT.length && t >= RANT[RG.k][0]) RANT[RG.k++][1](M);
    if (RG.h && (RG.b > 0 || RG.h.t > 1.27)) { const b = RG.b += dt; RG.h.speed = 0; RG.h.t = 1.27 - 0.085 * (0.5 - 0.5 * Math.cos(2 * PI * Math.min(b, 0.96) * 3.12)) * (1 - 0.35 * smooth(b / 0.9)); }      // (down over him; and there he beats time with the pan, word for word)
    F.mouth = t < TB + 0.4 ? 0.8 : 0.5 + 0.6 * Math.abs(Math.sin(t * 10.5)); F.brow = 1; F.eye = 1.35; M.lookAt(mouse.root.position, 1, { body: 0.35 }); M.update(dt);
  };
  function alleyScript(p) { const t = RG.t = alley.tt ?? 0, go = t > TE - 0.02; if (go !== (chef.body === runBody)) { xfStart(); if (go) { BODY.m.ledBy(null); BODY.m.lookAt(null); BODY.cut(); RW.d = 4; XF.t = 9; } chef.body = go ? runBody : rantBody; } p.brow = 1; p.eye = 1.25; p.gripR = 1; }
  const panTip = (t) => (t >= TE ? 0.5 : lerp(lerp(0.5, -0.1, smooth((t - TB - 0.4) / 0.2)), 0.62, smooth((t - TB - 1.3) / 0.25)));      // (arms up: the pan out over his head, against the light, not end on behind his fist)
  function alleyPost() { panHand(panTip(RG.t)); }
  // the lenses: the chase (CK); round onto the pipes (PIPE); up the wall (UPW): out over the alley under the rat, looking up the three
  // pipes - three lanes side by side, the whole way up ahead of him, the man's hands and hat at the picture's foot -; up level with him
  // as the man catches up (GRAB); along the edge of the roof from behind (EAVE), the man's hands on the gutter beside him; out on the
  // cable from in front (CABLE): the rat, the cable behind him back to the house, the chef at its root
  const CK = { ...CAM, dist: 21, height: 12, lookY: 1.4, fovH: (CAM.fovH ?? 50) + 4 };
  const PIPE = { ...CK, dist: 25, height: -4, lookY: 15, ahead: 1.5, yaw: 0.62, fovH: CK.fovH + 12 };
  const UPW = { ...CK, dist: 23, height: -18, lookY: 7, ahead: 0, yaw: 0.16, fovH: CK.fovH + 6 };
  const GRAB = { ...UPW, dist: 30, height: 4, lookY: -2.5, yaw: 0.05 };      // (up level with him as the man comes up under his tail: the hat never between the lens and the rat)
  const EAVE = { ...CK, dist: 21, height: 11, lookY: 3, ahead: 6, yaw: 0.1, fovH: CK.fovH + 6 };      // (along the edge of the roof from behind him: the alley's depth beside him, the town and the moon ahead)
  const CABLE = { ...CK, dist: 25, height: 13, lookY: 0, ahead: 9, yaw: -3.28, fovH: CK.fovH + 8 };      // (ahead: it looks back - past the rat to the cable's root)
  // over the top tube and down onto the deck, from in front of him looking back: the chef hauling himself over the rail behind him;
  // on across the deck to the gate with the chef behind him; cut, and on the roof from the side away from the chef
  const FRONT = { ...CK, dist: 27, height: 12, lookY: 9.5, ahead: -10, yaw: -2.6, fovH: CK.fovH + 8 };
  const SIDE = { ...CK, dist: 24, height: 12, lookY: 3, ahead: 2, yaw: -1.15, fovH: CK.fovH + 4 };      // (from the side away from the chef, square on: the rat near, the man behind him and beyond - whole, not a leg across the lens)
  const ROOFY = 4.2;      // (over the roofs an upright picture looks higher: the rat low in it, over him the lamps, the town and the moon, not a yard of dark tiles under him)
  const CUTC = at('cab0', -11), CUT1 = m.tube0, CUT2 = at('gate', -2);
  // (v59) out on the cable: aimed between the rat and the man through his whip
  const LN = { aim: 0.4, dn: 6 }, _ln = new THREE.Vector3();
  const wallLens = (c) => {
    const wa = smooth((c.s - m.cab0 + 1) / 1) * (1 - smooth((c.s - sW - 3) / 14)); if (wa <= 0 || chef.mode !== 'wall') return;
    const f = UP.at(c.s, _f), hp = headAt(_q), cp = dir.wantPos, a = _ln.set(f.x, f.y + 1.5, f.z).sub(cp).normalize(), q = _h.set(hp.x, hp.y - LN.dn, hp.z).sub(cp).normalize();
    dir.wantTgt.lerp(a.lerp(q, LN.aim).multiplyScalar(24).add(cp), wa);
  };
  const climb = new RunClip(game, {
    name: 'climb', path: UP, speed: SP, s0: m.go, s1: m.eave0, hazards: HZ1,
    pace: (s) => scramble() * (1 - 0.08 * smooth((s - m.p1a) / 6) * (1 - smooth((s - m.p1b) / 4))),
    camKeys: [{ s: m.go, ...CK }, { s: at('g2', -6), ...CK, height: CK.height + 2 }, { s: m.crate, ...CK, height: CK.height + 4, lookY: 6, dist: CK.dist + 2 },
      { s: m.aw0, ...CK, height: CK.height + 3, lookY: 6, yaw: 0.3 }, { s: m.aw1, ...PIPE, height: 2, lookY: 9, yaw: 0.45 }, { s: at('p1a', 8), ...UPW }, { s: sG - 25, ...UPW }, { s: sG - 10, ...GRAB }, { s: sG + 3, ...GRAB }, { s: m.lip, ...GRAB, height: 6, lookY: 3 }, { s: m.eave0, ...GRAB, height: 8, lookY: 2 }],
    onCam(g, c, cam) {      // (stopped for his throw he is far under the rat: the lens back and down, the man, his pan arm and the rat in the one frame)
      if (chef.mode !== 'wall') return; const lag = mouse.root.position.y - chef.h.root.position.y - 38, k = smooth(lag / 16) * smooth((c.s - m.p1a - 2) / 8) * (1 - smooth((c.s - m.p1b) / 8));
      cam.lookY -= 5 * k; cam.dist += 9 * k; cam.height -= 5 * k;
    },
    onUpdate(g, c, dt) { SCR.t += dt; },
    onEnter(g, c) {      // (a retry: where the chef would be by then - behind him on the street, under him at the house, or gone)
      SCR.t = 9;
      CL.on = false; CL.vault = -1; BEL.thr = -1; chef.side = 1;
      if (c.s < m.g2 - 3) { setMode('chase'); if (c.s < m.go + 1) dir.cut(); chef.startChase(UP, c.s - BACK, 0, 0); chef.back = BACK; CF.backT = BACK; }      // (a cut, and he is behind the lens: never across it)
      else if (c.s <= KEYS[0][0]) { const f = UP.at(m.g2 - 9, _f); toBelow(at('g2', 18), f.x + f.rx * 3.95, f.z + f.rz * 3.95); BEL.s = c.s; }
      else wallStart(c.s);
    },
  });
  const climb2 = new RunClip(game, {
    name: 'climb2', path: UP, speed: SP, s0: m.eave0, s1: m.seam, hazards: HZ2, pace: () => scramble(),
    camKeys: [{ s: m.eave0, ...EAVE }, { s: at('eave1', -4), ...EAVE }, { s: CUTC - 0.02, ...EAVE }, { s: CUTC, ...CABLE },
      { s: at('cab0', 34), ...CABLE }, { s: at('cab1', -3), ...CABLE, dist: 14, height: 12, yaw: -2.4 }, { s: CUT1 - 0.02, ...CABLE, dist: 14, height: 12, yaw: -2.4 }, { s: CUT1, ...FRONT }, { s: at('deck', 3), ...FRONT, yaw: -2.6 },
      { s: at('deck', 10), ...FRONT, yaw: -2.85, height: 14, lookY: 13 }, { s: CUT2, ...FRONT, yaw: -2.95, height: 14, lookY: 14 }, { s: at('gate', 3), ...SIDE, yaw: SIDE.yaw - PI / 2, height: 13, lookY: 8 }, { s: at('gate', 7), ...SIDE, yaw: lerp(SIDE.yaw - PI / 2, -0.7, 0.5), height: 15, ahead: 5 }, { s: at('gate', 11), ...SIDE, yaw: -0.7, ahead: 7 }, { s: at('seam', -6), ...SIDE, yaw: -0.7, ahead: 7 }, { s: m.seam, ...SIDE }],      // (the same lens in the world round the roof's corner: no cut)
    onCam(g, c, cam) { const p = c._ps ?? c.s; if ((p < CUT1 && c.s >= CUT1) || (p < CUTC && c.s >= CUTC)) g.director.cut(); c._ps = c.s;      // (cuts, not a whip round him)
      if (app.camera.aspect >= 1 && c.s >= CUT1) { const V = smooth((c.s - m.deck + 4) / 7) * (1 - smooth((c.s - sV1 - 0.5) / 7)); cam.dist += 20 * V; cam.lookY += 8.5 * V; cam.yaw -= 0.44 * V; cam.ahead -= 3 * V; cam.height += 2 * V; }
      if (app.camera.aspect < 1 && c.s >= CUT1) { const k = 1 - smooth((c.s - CUT2) / 9); const V = smooth((c.s - m.deck + 4) / 7) * (1 - smooth((c.s - sV1 - 0.5) / 7));      // (the man in the air over the rail: the lens goes back and up for all of him)
        cam.lookY -= 7.5 * k * (1 - V); cam.dist += 3 * k + 9 * V; cam.lookY += 4 * V; cam.yaw += -0.32 * V; cam.ahead += -5 * V; cam.lookY += ROOFY * smooth((c.s - CUT2 - 5) / 9) + 4.6 * smooth((c.s - CUT2 + 1) / 5) * (1 - smooth((c.s - CUT2 - 11) / 9)); } },      // (an upright picture is tall: aimed lower here, at the rat and the man coming over the rail behind him, not at the sky)
    onUpdate(g, c, dt) { SCR.t += dt; wallLens(c); },
    onEnter(g, c) {      // (a retry a couple of seconds before what got him: where the chef would be by then)
      CL.on = false; CL.vault = -1;
      if (c.s >= sV1) { setMode('chase'); chef.side = 0.25; const f = UP.at(c.s, _f); chef.startChase(CP, Math.max(0, CP.nearest(f.x, f.z) - 15), 1, 0); chef.back = 15; CF.backT = 15; CF.vt = 9; CF.yaw = CP.at(Math.max(0, chef.s), _g).heading; }
      else { if (chef.mode !== 'wall') wallStart(c.s); WL.s = c.s; }
      c._ps = c.s; SCR.t = 9;
      dir.cut();
    },
  });
  { const e0 = climb2.enter.bind(climb2); climb2.enter = (...a) => { e0(...a); if (chef.mode === 'wall') { WL.s = climb2.s; AD.dt = 0; chef.update(0, climb2.s); wallLens(climb2); } }; }      // (the first picture too: the rig has just framed it its own way)
  const leap = new RunClip(game, {
    name: 'leap', path: ROOF, speed: SP, s0: m.seamR, s1: m.end, hazards: [gap, grab], noArrow: true,
    onCam(g, c, cam) { if (app.camera.aspect < 1) cam.lookY += ROOFY; },
    camKeys: [{ s: m.seamR, ...SIDE }, { s: m.p0 - 4, ...CK, dist: CK.dist + 6, height: CK.height + 9, yaw: -0.35, fovH: CK.fovH + 4 }, { s: m.p1 + 3, ...CK, dist: CK.dist + 9, height: CK.height + 6, yaw: -0.6, fovH: CK.fovH + 8 }, { s: m.land + 4, ...CK, dist: CK.dist + 5, height: CK.height + 5, yaw: -0.4 }, { s: m.end, ...CK, dist: CK.dist + 2, height: CK.height + 4, yaw: -0.2 }],
    onEnter(g, c) {
      CL.on = false; CL.vault = -1; const on = chef.mode === 'chase' && chef.path === CP && c.s < m.seamR + 1; setMode('chase'); chef.side = 0.25;      // (the leap is his too: he comes on along his own side of the roof, closing in - straight on from the deck, as he is)
      if (!on) { xfStart(); const f = ROOF.at(c.s, _f); chef.startChase(CP, Math.max(0, CP.nearest(f.x, f.z) - 7), 1, 0); chef.back = 7; CF.vt = 9; CF.yaw = CP.at(Math.max(0, chef.s), _g).heading; } CF.backT = 5; GJ.took = false; this.rev = 0; this.cry = 0;
    },
    onUpdate(g, c) {
      if (g.state !== 'play') return;
      const r0 = grab.sHit - 0.9, r1 = m.land + 1.6;
      if (GJ.took && c.s > r0 && c.s < r1) {
        if (!this.rev) { this.rev = 1; dir.cut(); }
        const u = (c.s - grab.sHit) / c.speed, dn = smooth((u - 0.12) / 0.62), in2 = smooth((u - 0.5) / 0.42), wide = smooth((app.camera.aspect - 0.8) / 0.6), mp = mouse.root.position;
        const mid = Math.sin(PI * clamp((u + 0.02) / 0.72));      // (he comes nearer: a little round after him)
        dir.free(OX + 70 - 5 * in2, OY + 130 - 0.8 * in2, OZ + 236 + 2.5 * in2, lerp(OX + 49.5 + dn - 2.6 * mid, mp.x - 3, in2 * 0.7), OY + lerp(147 - 7 * dn + 2.2 * mid, 130.5, in2) + 1.8 * squat(), OZ + lerp(208 + 4 * dn + 1.8 * mid, 219, in2), lerp(34 + 2 * mid, 72, wide) + 5 * in2, 0, 84);
        if (u > 0.3 && !this.cry) { this.cry = 1; g.ui.bubble('NOOO!', lerp(0.77, 0.75, wide), lerp(0.17, 0.2, wide), { life: 0.72, size: 1.1, kind: 'shout', tilt: 4, pin: true }); }
      } else if (this.rev) { this.rev = 0; dir.cut(); }      // (down on the other side: behind him again, his friends before him)
    },
  });
  const cheer = new CineClip(game, {
    name: 'cheer', dur: 5.8, bars: true, held: 1.2, dof: 0.6, closeup: true,
    onEnter(g) {
      g.player.reset(0); au()?.sfx('cheer', 1.3); au()?.music?.(false, 2.5); this.said = 0; this.said2 = 0; this.cut = 0; peek(false); mouse.noCheese = false;
      if (chef.mode !== 'hang') { CF.hT = 0; CF.hv = 0; setMode('hang', hangScript, hangPost, wallBody); } chef.h.root.visible = true; chef.pan.visible = true;
    },
    onUpdate(g, c, t, dt) {
      const u = Math.min(t, 0.5), f = ROOF.at(m.end + SP * (u - u * u), _f);
      if (t <= 3.2) { mouse.root.position.set(f.x, f.y, f.z); g.groundY = f.y; mouse.root.rotation.set(0, f.heading + PI * 0.96 * smooth((t - 0.5) / 0.3), 0); mouse.setState(t > 0.9 ? 'victory' : 'run', 0.15); g.mparams.runRate = t > 0.5 ? 3 : 20; } else onLedge(g);
      peek(t > 3.2); cheerRats(dt, smooth(t / 0.4), g.playTime); armTick(dt); chef.update(dt, 0); xfade(dt);
      if (t > 0.9 && !this.said) { this.said = 1; const p = mouse.root.position; g.say('BRAVO TOPO!', p.x + 4, p.y + 8, p.z + 4, { life: 1.8, size: 1.1, kind: 'shout' }); au()?.sfx('squeak', 1); }
      if (t > 3.6 && !this.said2) { this.said2 = 1; au()?.voice?.('chef', 'MALEDETTO!', 2); const hp = chef.h.headPos(_v); const up = app.camera.aspect < 1; g.say('MALEDETTO!', hp.x, hp.y - (up ? 13 : 6), hp.z - (up ? 0 : 12), { life: 1.8, size: 1.0, kind: 'shout' }); }
      // the lens: low on the tiles, coming in: he turns, up on his hind legs with the cheese, the rats leaping about him under their strings of bulbs,
      // the moon and the hill town over the parapet; then the cut: down in the slot, looking up at the chef on the line, the rats peering over
      if (t < 3.2) { const k = smooth(t / 3.2); dir.free(OX + R.rx - 6.2 + 3.0 * k, OY + YB + 3.0 - 1.2 * k, OZ + 234 + 7 * k, OX + R.rx + 1.2, OY + YB + 4.4 + 0.9 * k, OZ + 254, 44 - 5 * k, 0, 76); g.focusAt(f.x, f.y + 2, f.z); }
      else {      // (along the slot, from the ledge's height: he is out of reach, the man under him is not amused)
        if (!this.cut) { this.cut = 1; dir.cut(); } const k = smooth((t - 3.2) / 2.6);
        dir.free(OX + R.line.x + 37 - 4 * k, OY + 123.6, OZ + 211.2, OX + R.line.x - 3, OY + 120.4, OZ + 208.6, 74, 0, 74); g.focusAt(OX + R.line.x + 2, OY + 120, OZ + 208);
      }
    },
  });
  const clips = [outC, alley, climb, climb2, leap, cheer];
  if (typeof window !== 'undefined') window.__al = { chef, mouse, WL, LN, AR, AD, TV, CWM, m, UP, CW, HL, FL, KEYS, cOf, marks: { sT, sJ, sP, sG, sW, sV0, sV1 },      // (the tests' window on the chef)
    holds: [[XO - 0.7, 148.5, S.fz1, XO - 0.7, 148.5, S.z1, 0.7, 'guard rail'], [XO - 0.7, 142, S.fz1, XO - 0.7, 142, S.z1, 0.7, 'guard rail (middle)']],
    pose(s) { if (chef.mode !== 'wall') wallStart(s); WL.s = s; WL.thr = (sT - s) / SP; WL.gr = (sG - s) / SP; WL.wh = WHIP.T = (sW - s) / SP; XF.t = 9; const f = UP.at(s, _f); mouse.root.position.set(f.x, f.y, f.z); chef.h.root.visible = true; AD.dt = 0; chef.update(0, 0); cableFx(); } };
  const owns = (c) => clips.includes(c);
  const update = (g, dt) => {
    const c = g.clip; if (!owns(c)) { leave(); return; }
    enter();
    SET.update(dt, app.camera);
    if (c.type === 'run') chefPlace(g, dt, c.s);
    cableFx();
    if (c !== cheer) cheerRats(dt, c === leap ? 0.6 : 0.25, g.playTime);
    else if (g.state === 'results') { onLedge(g); cheerRats(dt, 1, app.time ?? 0); armTick(dt); chef.update(dt, 0); xfade(dt); }      // (behind the card they go on)
  };
  const reset = () => { leave(); peek(false); mouse.noCheese = false; CL.on = false; CL.vault = -1; GJ.took = false; BEL.thr = -1; WL.gr = 9; WHIP.T = 9; cableFx(); chef.side = 1; setMode('chase'); XF.t = 9; for (const h of hazards) h.onReset?.(); };
  return { clips, hazards, update, reset, owns, marks: m, set: SET, chef, path: UP, roof: ROOF };
}
