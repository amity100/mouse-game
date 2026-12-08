// ACT 3 - "Vico del Forno": out of the trattoria's back door into the night alley of the owner's picture (src/look/alley.js builds
// it). The head chef bursts out after him, out of his mind, the pan in his fist: MI HAI DISTRUTTO IL RISTORANTE, TOPO MALEDETTO!
// The rat goes UP - the way a rat goes up a house, not the way a man does: a crate of empties, a wheelie bin, the red-and-white awning,
// three pipes up the wall (pans flung up after him, a pot knocked off above), an air-conditioner, a window sill, three more pipes at
// the corner of the house (an old woman's slipper), and the builders' power cable across the alley, ten metres up, to the head of the
// scaffold. The chef takes the man's way: he runs across and goes straight up the OUTSIDE of the scaffold, hand over hand, to meet him
// where the cable is tied - a swing of the pan along the cable. Then the scaffold's top tube, the deck, the gate onto the roof, the
// builders' plank laid over the parapet - and THE SLOT between the houses: jump at the very end of the plank (too soon and he comes
// down in the slot), and in the air the chef, who has thrown himself after him, grabs for him: twist away. On the far roof the
// alley's rats cheer; the chef hangs off a washing line.
//   alley   (cine) the door, the rant (Italian, and in Hebrew), the red house and the rat's way up it
//   climb   (run)  the street, the crate, the bin, the awning, the first pipes, onto the air-conditioner
//   chefup  (cine) the rat on the air-conditioner looks back down: the chef right under him, coming up the pipe
//   climb2  (run)  the sill, the corner pipes, the cable (his swing), the top tube, the deck, the gate, the roof
//   leap    (run)  the run-up, the plank, the slot, the grab in the air
//   cheer   (cine) the rats; the chef on the line
// Two routes: UP (a Path3 - 3D distance, up walls and along the cable) from the door to the roof, and ROOF (a Path, as every run
// had) from the gate over the slot - the leap's numbers (its jump window, the grab) are the ones that were tuned on it. They meet on
// the roof at SEAM, the same point going the same way.
// The set itself (its mood, lights, sky) goes in and out from update() only: it runs after the dining's update has handed its own
// mood back, so ours is the last word.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Path3 } from './path3.js';
import { Hazard } from './hazards.js';
import { Chaser } from './actors.js';
import { L } from '../world/layout.js';
import { Mouse } from '../world/mouse.js';
import { HP, HQ } from '../world/human.js';
import { poseSnap, poseBlend } from './uproaracts.js';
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
  const SET = buildAlleySet(game);
  const root = new THREE.Group(); root.name = 'alleyPlay'; root.visible = false; scene.add(root);
  const P = (x, z, r = 0) => ({ x: OX + x, z: OZ + z, r });
  const Q = (x, y, z, o = {}) => ({ x: OX + x, y: OY + y, z: OZ + z, ...o });

  // ================================================================== UP: the rat's way up (on the props ALLEY.up places)
  const Y2 = A.roofL2.y, YB = A.roofB.y, AW = U.awn, RX = A.xR + U.front, XO = S.x0 + 0.6, B = U.bin, C = U.crate;
  const awY = (x) => AW.v - (AW.drop - 0.6) * (x - A.xR - 0.6) / (AW.d - 0.6) + 0.18;      // (the canvas under him, x out from the wall)
  const awF = (() => { const dx = -10, dz = 12, l = Math.hypot(dx, dz); return dz / l; })(), AWB = awF * (AW.drop - 0.6) / (AW.d - 0.6);      // (across his way the awning falls to the street)
  const cab = (t, o = {}) => { const p = cableAt(t); return { x: OX + p[0], y: OY + p[1] + 0.4, z: OZ + p[2], ...o }; };
  const WALL = [-1, 0];      // (into R1: his belly to it)
  const UPPTS = [
    Q(40, 0, A.door.z, { name: 'door' }),
    Q(12, 0, A.door.z, { r: 12 }),
    Q(2, 0, 29, { name: 'g2' }),
    Q(C.x + 1, C.s + 0.12, C.z - 0.5, { hop: 2.2, lock: 1, name: 'crate' }), Q(C.x - 1.6, C.s + 0.12, C.z + 1.6, { lock: 1 }),
    Q(B.x + 2, B.h + 0.72, B.z - 1, { hop: 2.4, lock: 1, name: 'bin' }), Q(B.x - 1, B.h + 0.72, B.z + 1.5, { lock: 1 }),
    Q(-21, awY(-21), 46, { hop: 2.6, lock: 1, name: 'aw0' }), Q(-31, awY(-31), 58, { bank: AWB, name: 'aw1' }),
    Q(RX, 39.5, U.p1, { hop: 1.6, lock: 1, face: WALL, name: 'p1a' }), Q(RX, 92, U.p1, { face: WALL, name: 'p1b' }),
    Q(A.xR + 4.2, U.ac[1] + 4.5, U.ac[0] - 4, { hop: 1.4, lock: 1, name: 'ac0' }), Q(A.xR + 4.2, U.ac[1] + 4.5, U.ac[0] + 4.5, { lock: 1, name: 'ac1' }),
    Q(A.xR + 1.5, 105.15, U.sill + 3.2, { hop: 1.5, lock: 1, name: 'sill0' }), Q(A.xR + 1.5, 105.15, U.sill + 7.2, { lock: 1, name: 'sill1' }),
    Q(RX, 110, U.p2, { hop: 2.4, lock: 1, face: WALL, name: 'p2a' }), Q(RX, 128.5, U.p2, { face: WALL, name: 'p2b' }),
    cab(0, { hop: 1.6, lock: 1, name: 'cab0' }), ...[0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88].map((t) => cab(t, { lock: 1 })), cab(1, { lock: 1, name: 'cab1' }),
    Q(XO, 145.45, 138.6, { hop: 0.8, lock: 1, name: 'tube0' }), Q(XO, 145.45, 143.6, { lock: 1 }),
    Q(16.5, 135.6, 148, { hop: 1.2, lock: 1, name: 'deck' }), Q(35.4, 135.95, R.gz, { lock: 1, name: 'gate' }),
    Q(R.rx, Y2, R.gz, { r: 9 }), Q(R.rx, Y2, 162, { name: 'seam' }),
  ];
  const UP = new Path3(UPPTS);
  const m = { ...UP.marks };
  // CW: the chef's way up (v52) - the rat's own, from the foot of the big drainpipe to the scaffold end of the cable, without the
  // hops: where the rat jumps a gap the chef's hands go from one end to the other (GAPS), never resting in the air
  const iA = UPPTS.findIndex((q) => q.name === 'p1a'), iB = UPPTS.findIndex((q) => q.name === 'cab1');
  const CW = new Path3([Q(RX, 0, U.p1, { face: WALL, name: 'foot' }), ...UPPTS.slice(iA, iB + 1).map(({ hop, lock, bank, r, ...q }) => q)]);
  const CWM = CW.marks, GAPS = [];
  for (let i = iA + 1; i <= iB; i++) if (UPPTS[i].hop && UPPTS[i].name && UPPTS[i - 1].name) GAPS.push([CWM[UPPTS[i - 1].name], CWM[UPPTS[i].name]]);
  const PAIRS = ['p1a', 'p1b', 'ac0', 'ac1', 'sill0', 'sill1', 'p2a', 'p2b', 'cab0', 'cab1'].map((n) => [m[n], CWM[n]]);
  /** where the rat is, on the chef's way (by the marks they share) */
  const mapS = (hs) => {
    if (hs <= PAIRS[0][0]) return PAIRS[0][1] - (PAIRS[0][0] - hs);
    for (let i = 1; i < PAIRS.length; i++) if (hs <= PAIRS[i][0]) { const [a0, b0] = PAIRS[i - 1], [a1, b1] = PAIRS[i]; return lerp(b0, b1, (hs - a0) / (a1 - a0)); }
    const [a, b] = PAIRS[PAIRS.length - 1]; return b + (hs - a);
  };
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
  // the chef's own way off the scaffold's top onto the roof (the same as ROOF from the gate)
  const CP = new Path([P(15, 140), P(19, R.gz, 5), P(35, R.gz), P(R.rx, R.gz, 9), P(R.rx, 268)], () => Y2 + 0.4);
  // the opening shot: out of the door (s 0 is in the doorway) to a skid, a look back, and away at a run
  const SKID = 16, ACC = 0.3, TB = 0.45, TO = TB + 0.45, TE = TO + 2.0, RUN0 = TE - 0.15, CD = RUN0 + 1.15;      // (v56: TB the door bursts open, TO he is out, TE the rant ends - no dead air before or after)
  const ratS = (t) => { const u = t - RUN0; if (u <= 0) return SKID; return SKID + (u < ACC ? SP * u * u / (2 * ACC) : SP * (u - ACC / 2)); };
  m.go = ratS(CD);

  // ================================================================== the chef (the pan in his fist)
  const BACK = 27;      // (on the street he is behind the lens: heard, and his pans come over it)
  const chef = new Chaser(game, 'chef', 1); game.alleyChef = chef; chef.h.root.visible = false; chef.pan.visible = false; chef.back = BACK;
  const CF = { backT: BACK, T: 0, TG: 0.6, r0: new THREE.Vector3(), rG: new THREE.Vector3(), v: new THREE.Vector3(), grab: null, y2: 59, cEnd: 0 };
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3(), _sh = new THREE.Vector3(), _q = new THREE.Vector3(), _pole = new THREE.Vector3();
  const _pd = new THREE.Vector3(), _hs = new THREE.Vector3(), _hd = new THREE.Vector3(), _hv = new THREE.Vector3();
  /** the pan: its pan at pos, the handle pointing back at `toward` (as Chaser carries it) */
  const panAt = (pos, toward) => { chef.pan.position.copy(pos); const d = _pd.copy(toward).sub(pos).normalize(); chef.pan.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(clamp(d.y, -1, 1)), 'YZX'); };
  const shoulder = (h, side, out) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); return out.setFromMatrixPosition(a.sh.matrixWorld); };
  /** his right fist at H, the pan out beyond it (away from the shoulder) */
  const XF = { t: 9, snap: {}, rp: new THREE.Vector3(), off: new THREE.Vector3(), rq: new THREE.Quaternion(), q: new THREE.Quaternion(), H: new THREE.Vector3(), pole: new THREE.Vector3(), hasPole: false, side: -1, stamp: -1, frame: 0 };
  const holdPan = (h, H, pole = null, side = -1) => { shoulder(h, side, _hs); const d = _hd.copy(_hs).sub(H).normalize(); panAt(_hv.copy(H).addScaledVector(d, -4.3), _hs); h.reach(side, H, pole);
    if (h === chef.h) { XF.H.copy(H); XF.hasPole = !!pole; if (pole) XF.pole.copy(pole); XF.side = side; XF.stamp = XF.frame; } };
  // (v56) a change of what he is doing never snaps his body: from the pose he was in to the new one over a quarter second, the fist
  // with the pan kept on its mark
  const xfStart = () => { if (!chef.h.root.visible) { XF.t = 9; return; } poseSnap(chef.h, XF.snap); XF.rq.copy(chef.h.root.quaternion); XF.rp.copy(chef.h.root.position); XF.t = 0; };
  const xfade = (dt) => {
    XF.frame++; if (XF.t >= 0.28) return; if (XF.t === 0) { XF.off.copy(XF.rp).sub(chef.h.root.position); if (XF.off.length() > 8) { XF.t = 9; return; } } const h = chef.h, w = smooth(XF.t / 0.28); XF.t += dt || 1 / 60;
    poseBlend(XF.snap, w); h.root.position.addScaledVector(XF.off, 1 - w); XF.q.copy(h.root.quaternion); h.root.quaternion.copy(XF.rq).slerp(XF.q, w); h.root.updateMatrixWorld(true);
    if (XF.stamp === XF.frame - 1 && chef.pan.visible) holdPan(h, XF.H.clone(), XF.hasPole ? XF.pole.clone() : null, XF.side);
  };
  const setMode = (mode, script = null, post = null) => { if (mode !== chef.mode) xfStart(); chef.mode = mode; chef.script = script; chef.post = post; if (mode === 'chase') chef.h.root.rotation.set(0, chef.h.root.rotation.y, 0); };

  // ---- at the foot of the red house: he cannot follow him up a pipe. He keeps under him, roaring up at him, and throws his pan
  // (BEL.thr: the time since a throw began; the pan in his fist is gone from the release until he has another out of his apron)
  const BEL = { p: new THREE.Vector3(), thr: -1, move: 0, gone: false };
  const toBelow = () => { BEL.p.copy(chef.h.root.position); BEL.p.y = OY; BEL.thr = -1; setMode('below', belowScript, belowPost); };
  function belowScript(p, t, dt) {
    const r = chef.h.root, mp = mouse.root.position, d1 = dt || 1 / 60;
    const tx = OX + RX + 4.5, tz = OZ + U.p1 - 1.5, dx = tx - BEL.p.x, dz = tz - BEL.p.z, dd = Math.hypot(dx, dz);      // (v52: to the foot of the big drainpipe - he is going up it)
    let step = Math.min(dd, 24 * d1 * clamp(dd / 3)); if (dd > 0.01) { BEL.p.x += dx / dd * step; BEL.p.z += dz / dd * step; }
    {      // (never across the lens: off the line from the camera to the rat, round it rather than through it)
      const cp = app.camera.position, ax = mp.x - cp.x, az = mp.z - cp.z, L2 = ax * ax + az * az;
      if (L2 > 1) {
        const u = clamp(((BEL.p.x - cp.x) * ax + (BEL.p.z - cp.z) * az) / L2, 0, 1), qx = cp.x + ax * u, qz = cp.z + az * u;
        let nx = BEL.p.x - qx, nz = BEL.p.z - qz; const nd = Math.hypot(nx, nz), need = 13 * (1 - smooth((u - 0.7) / 0.3));      // (his arm and the pan in his fist too)
        if (nd < need) { if (nd < 0.01) { nx = -az; nz = ax; } const l = Math.hypot(nx, nz), push = Math.min(need - nd, 34 * d1); BEL.p.x += nx / l * push; BEL.p.z += nz / l * push; step += push; }
      }
    }
    BEL.move = damp(BEL.move, step / d1 > 4 ? 1 : 0, 6, d1);
    r.position.copy(BEL.p); r.rotation.set(0, Math.atan2(mp.x - BEL.p.x, mp.z - BEL.p.z), 0);
    if (BEL.thr >= 0) BEL.thr += d1;
    if (BEL.move > 0.5) { chef.phase += d1 * 10.5; HP.run(p, chef.phase, 0.75); p.lean = 0.1; }
    else { HP.shout(p, t, 1); p.bend = 0.05; p.lean = -0.08; }
    p.headP = -0.55; p.brow = 1; p.eye = 1.25; p.mouth = 0.5 + 0.45 * Math.abs(Math.sin(t * 10)); p.gripR = 1;
    const T = BEL.thr; if (T >= 0 && T < 0.7) { const k = smooth(T / 0.3) * (1 - smooth((T - 0.45) / 0.25)); p.twist = -0.35 * k; p.lean -= 0.15 * k; }
  }
  function belowPost(h, t) {
    shoulder(h, -1, _sh); const mp = mouse.root.position, T = BEL.thr, r = h.root.position;
    const up = _q.set(mp.x - _sh.x, mp.y - _sh.y, mp.z - _sh.z).normalize();
    let H;
    if (T >= 0 && T < 0.6) {      // the throw: back over his shoulder, then up and through at him
      const back = _v.set(_sh.x - up.x * 4, _sh.y + 5, _sh.z - up.z * 4), thru = _w.set(_sh.x + up.x * 7, _sh.y + up.y * 7 + 2, _sh.z + up.z * 7);
      H = _h.copy(back).lerp(thru, smooth((T - 0.22) / 0.16));
    } else H = _h.set(_sh.x + up.x * 1.5, _sh.y + 7.5 + 0.8 * Math.sin(t * 11), _sh.z + up.z * 1.5);      // (shaking it up at him)
    holdPan(h, H, _pole.set(r.x - up.z * 6, r.y + 16, r.z + up.x * 6));
    chef.pan.visible = !(T >= 0.3 && T < 1.4);
  }
  const chefHand = (out) => { shoulder(chef.h, -1, out); out.y += 7; return out; };

  // ---- up the OUTSIDE of the scaffold: hand over hand on the outer standard at z ZC, his boots on the ledgers and braces, the pan
  // hooked in his apron strings (it comes out for the swing). CL.y: his feet. Each hand holds where it took hold while he rises; the
  // lower lets go and takes hold above the other. He pulls in surges, like a man, not a lift. (He faces +x, the scaffold: his right
  // hand is on the +z side.) The builders' cable is lashed to the head of this same standard.
  const ZC = 136, CX = XO - 3.4, CTOP = 111;
  const HZc = A.gap.z0 + 10;      // (where on the washing line he ends up)
  const CL = { on: false, y: 0, v: 12, top: 1e9, g: [0, 0], from: [0, 0], to: [0, 0], t: [1, 1], ph: 0, swing: 0, sH: new THREE.Vector3(), look: 0, vault: -1 };
  const climbStart = (y, v = 12, top = 1e9) => {
    Object.assign(CL, { on: true, y, v, top, ph: 0, swing: 0, look: 0, vault: -1 }); CL.g = [y + 27, y + 21.5]; CL.from = [...CL.g]; CL.to = [...CL.g]; CL.t = [1, 1];
    setMode('climb', climbScript, climbPost); chef.h.root.visible = true; chef.pan.visible = true;
  };
  const climbStep = (dt) => {
    if (!CL.on) return;
    const surge = 0.35 + 1.25 * Math.max(0, Math.sin(CL.ph)), dy = Math.max(0, Math.min(CL.top - CL.y, CL.v * surge * dt));
    CL.y += dy; CL.ph += dt * (dy > 0 ? 7.5 : 2.5);
    for (let i = 0; i < 2; i++) {      // re-grip: the lower hand goes up past the other (the right one stays off the tube while he swings)
      if (CL.t[i] < 1) { CL.t[i] = Math.min(1, CL.t[i] + dt / 0.2); CL.g[i] = lerp(CL.from[i], CL.to[i], smooth(CL.t[i])); continue; }
      const j = 1 - i;
      if (CL.g[i] <= CL.g[j] && CL.g[i] < CL.y + 22.5 && CL.t[j] >= 1 && !(CL.swing > 0 && i === 0)) { CL.from[i] = CL.g[i]; CL.to[i] = Math.min(CL.y + 29.5, Math.max(CL.g[j], CL.y + 21) + 6); CL.t[i] = 0; au()?.sfx('thunk', 0.15); }
    }
  };
  function climbScript(p, t) {
    // (as the rat comes along the cable he turns out from the scaffold to face it, hanging by his right hand: a barn door)
    const r = chef.h.root, k = smooth(CL.look); r.position.set(OX + CX + 1.3 * k, OY + CL.y, OZ + ZC - 1.6 * k); r.rotation.set(0, PI / 2 + 1.2 * k, 0);
    const s = Math.sin(CL.ph);
    // one knee high (that boot up on the next tube), the other leg driving him up; hips in to the scaffold, his chest back off it
    p.y = -0.8; p.lean = -0.1; p.bend = 0.2 + 0.08 * s; p.twist = 0.1 * s; p.turn = -0.2 * CL.look;
    p.lLp = 1.0 + 0.6 * s; p.lLk = 1.3 + 0.7 * s; p.lLa = 0.3; p.lRp = 1.0 - 0.6 * s; p.lRk = 1.3 - 0.7 * s; p.lRa = 0.3; p.lLs = 0.2; p.lRs = 0.16;
    p.headP = -0.35 - 0.3 * CL.look; p.headY = -0.5 * CL.look; p.brow = 1; p.eye = 1.15; p.mouth = 0.4 + 0.45 * Math.abs(Math.sin(t * 9)); p.gripL = 1; p.gripR = 1;
    p.aLp = 2.6; p.aRp = 2.4; p.aLe = 0.7; p.aRe = 0.8;
  }
  function climbPost(h) {
    h.reach(-1, _w.set(OX + XO - 0.45, OY + CL.g[1], OZ + ZC + 0.45), _pole.set(OX + CX - 6, OY + CL.y + 12, OZ + ZC + 8));
    const r = h.root.position;
    if (CL.swing > 0) {      // the left hand off the tube, the pan out of his apron, back over his shoulder - and along the cable at him
      shoulder(h, 1, _sh); const k = CL.swing;
      const H = _h.set(_sh.x + 1.5, _sh.y + 7, _sh.z + 3.5).lerp(CL.sH, smooth((k - 0.4) / 0.6));
      if (k < 0.4) H.lerp(_v.set(_sh.x + 2, _sh.y - 8, _sh.z + 2), 1 - smooth(k / 0.4));
      holdPan(h, H, _pole.set(_sh.x - 6, _sh.y - 3, _sh.z - 2), 1);
    } else {
      h.reach(1, _w.set(OX + XO - 0.45, OY + CL.g[0], OZ + ZC - 0.45), _pole.set(OX + CX - 6, OY + CL.y + 14, OZ + ZC - 8));
      panAt(_v.set(r.x - 3.3, r.y + 12.5, r.z + 1.6), _w.set(r.x - 3.1, r.y + 18, r.z + 2.4));      // (hooked in the apron strings at his back)
    }
  }
  // ---- missed: he heaves himself up the outside to the top rail, swings a leg over it and drops onto the deck behind the rat
  const VT = { t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), h0: 0, DUR: 0.95 };
  const vaultStart = () => { VT.t = 0; VT.a.copy(chef.h.root.position); VT.b.set(OX + 15, OY + Y2 + 0.4, OZ + 140); VT.h0 = chef.h.root.rotation.y; setMode('vault', vaultScript, vaultPost); au()?.sfx('thunk', 0.6); };
  function vaultScript(p, t, dt) {
    VT.t += dt || 1 / 60; const k = clamp(VT.t / VT.DUR), r = chef.h.root, up = smooth(clamp(k / 0.55)), over = smooth(clamp((k - 0.4) / 0.6)), land = smooth(clamp((k - 0.8) / 0.2));
    r.position.set(lerp(VT.a.x, VT.b.x, over), lerp(VT.a.y, VT.b.y + 5.5, up) - 5.5 * over * over, lerp(VT.a.z, VT.b.z, over));
    r.rotation.set(0, lerp(VT.h0, 0.42, over), 0);
    if (k < 0.5) { p.aLp = 2.7; p.aRp = 2.7; p.aLe = 0.5 + 0.8 * up; p.aRe = 0.5 + 0.8 * up; p.lLp = 1.5; p.lLk = 1.9; p.lRp = 0.5; p.lRk = 0.9; p.lean = 0.25; p.bend = 0.3; }
    else { p.lLp = 1.6 - 1.2 * land; p.lLk = 0.6 + 0.6 * land; p.lRp = 0.3 + 0.8 * land; p.lRk = 0.4 + 0.9 * land; p.aLp = 0.9; p.aRp = 0.6; p.aLe = 0.6; p.aRe = 0.5; p.lean = 0.2; p.y = -2.2 * land; p.bend = 0.2 + 0.3 * land; }
    p.headP = -0.2; p.brow = 1; p.eye = 1.25; p.mouth = 0.6 + 0.4 * Math.abs(Math.sin(t * 9)); p.gripL = 1; p.gripR = 1;
    if (k >= 1) { setMode('chase'); chef.startChase(CP, 0, 0, 0.45); chef.back = 8; CF.backT = 7; au()?.sfx('land', 0.9); }
  }
  function vaultPost(h) { shoulder(h, 1, _sh); holdPan(h, _w.copy(_sh).add(_v.set(0, 7, 0)), null, 1); }
  // ---- UP THE SAME WALL (v52, the owner: "really see the chef climbing - every second he is about to catch him"). From the foot of
  // the big drainpipe he goes up after the rat by the rat's own way - the pipe, the air-conditioner, the sill, the corner pipe, the
  // cable - hand over hand, hanging off whatever the rat runs on: a big man where a rat goes, much too close. WL.cs: where his upper
  // grip is on CW; he wants to be WL.lag behind the rat. His grabs (CLUTCH) pull him in until the hand is on the rat's tail; a miss
  // and he slides back a little. Between them the free hand claws up at the tail and falls short.
  const LAG = 14, LAG_IN = 7;      // (his upper grip that far under the rat's nose; in a grab: his head just under the rat's tail)
  const WL = { cs: 0, lag: LAG, g: [0, 0], from: [0, 0], to: [0, 0], t: [1, 1], ph: 0, reach: 0, at: new THREE.Vector3(), claw: 0, clawT: 0, side: -1, hs: 0, look: 0, flip: 0, fk: 0, top: 0 };
  const CLUTCH = [];
  const onCable = (cs) => cs > CWM.cab0 + 1;
  const snapGrip = (gs, cs) => { for (const [a, b] of GAPS) if (gs > a && gs < b) return cs > (a + b) / 2 ? b : a; return gs; };
  const wallStart = (cs) => {
    WL.cs = Math.max(0, cs); WL.lag = LAG; WL.g = [WL.cs, WL.cs - 4.5]; WL.from = [...WL.g]; WL.to = [...WL.g]; WL.t = [1, 1]; WL.reach = 0; WL.claw = 0; WL.clawT = 0.6; WL.kind = undefined;
    setMode('wall', wallScript, wallPost); chef.h.root.visible = true; chef.pan.visible = true;
  };
  const wallStep = (dt, heroS) => {
    WL.hs = heroS; WL.fk = damp(WL.fk, WL.flip, 5, dt);      // (the head comes round to a new lens, never snaps)
    // the lag: in close for a grab (the hand on the rat's tail as it lands), dropped back after a miss
    let lagT = LAG, reach = 0;
    for (const h of CLUTCH) {
      if (h.off) continue; const t = (h.sHit - heroS) / SP; if (t > 1.6 || t < -0.7) continue;
      const kin = smooth((1.5 - t) / 1.2), kout = smooth((-0.1 - t) / 0.5);
      lagT = Math.min(lagT, lerp(LAG, LAG_IN, kin) + (LAG + 5 - LAG_IN) * kout * kin);
      reach = Math.max(reach, smooth((0.75 - t) / 0.6) * (1 - smooth((-0.08 - t) / 0.3)));
      if (t < 0.75 && t > -0.4) WL.at.copy(h.at);
    }
    WL.lag = damp(WL.lag, lagT, lagT < WL.lag ? 5 : 2.2, dt); WL.reach = reach;
    const want = mapS(heroS) - WL.lag, ncs = Math.max(WL.cs - 9 * dt, Math.min(want, WL.cs + 42 * dt)), dy = ncs - WL.cs;
    WL.cs = Math.max(27, ncs);      // (from the foot: his hands already up the pipe)
    WL.ph += dt * (dy > 0.02 ? 6 + 4 * clamp(dy / dt / 30) : 1.5);
    // the free hand claws up at him between the grabs (it cannot reach)
    WL.clawT -= dt; if (WL.clawT <= 0 && reach === 0) { WL.claw = 0.001; WL.clawT = 1.05 + 0.5 * ((heroS * 7.3) % 1); WL.side = -WL.side; }
    if (WL.claw > 0) { WL.claw += dt / 0.55; if (WL.claw >= 1) WL.claw = 0; }
    // re-grip: the lower hand goes up past the other (from one end of a gap to the other, never mid-air)
    for (let i = 0; i < 2; i++) {
      if (WL.t[i] < 1) { WL.t[i] = Math.min(1, WL.t[i] + dt / 0.15); WL.g[i] = lerp(WL.from[i], WL.to[i], smooth(WL.t[i])); continue; }
      const j = 1 - i;
      if (WL.g[i] <= WL.g[j] && WL.t[j] >= 1 && (WL.g[j] < WL.cs + 0.5 || WL.g[i] < WL.cs - 9)) {
        const to = snapGrip(Math.min(WL.cs + 3.5, WL.g[j] + 6), WL.cs); if (to > WL.g[i] + 0.5) { WL.from[i] = WL.g[i]; WL.to[i] = to; WL.t[i] = 0; au()?.sfx('thunk', 0.12); }
      }
    }
  };
  /** a grip on CW in the world: round the pipe (either side of it), on the front edge of a ledge, on the cable */
  const gripAt = (gs, side, out) => {
    const f = CW.at(gs, _g);
    if (onCable(gs)) return out.set(f.x, f.y - 0.7, f.z);
    const wall = Math.abs(f.fx) > 0.8;      // (into the wall: a pipe; else along a ledge)
    return wall ? out.set(f.x - 0.5, f.y, f.z + side * 1.1) : out.set(f.x + 2.2, f.y - 0.5, f.z + side * 1.4);
  };
  function wallScript(p, t) {
    const r = chef.h.root, cs = WL.cs, cab = onCable(cs), f = CW.at(cs - 1.5, _f), s = Math.sin(WL.ph);
    const hang = (cab ? 28.5 : 25.5) - 1.1 * Math.max(0, s), wl = cab ? 2 : Math.abs(f.fx) > 0.8 ? 1 : 0;
    if (WL.kind !== undefined && WL.kind !== wl) xfStart(); WL.kind = wl;      // (v56: pipe -> ledge -> cable: blended over, never a jump)
    if (cab) { r.position.set(f.x - f.fx * 1.5, f.y - hang, f.z - f.fz * 1.5); r.rotation.set(0, f.heading, 0); }
    else { const wall = Math.abs(f.fx) > 0.8; r.position.set(f.x + (wall ? 3.6 : 5.2), f.y - hang, f.z); r.rotation.set(0, -PI / 2, 0); }
    if (cab) {      // hand over hand under the cable: legs going, swinging
      const k = Math.sin(t * 7.5); p.lLp = 0.5 + 0.5 * k; p.lRp = 0.5 - 0.5 * k; p.lLk = 0.8 + 0.4 * Math.sin(t * 7.5 + 1); p.lRk = 0.8 - 0.4 * Math.sin(t * 7.5 + 1); p.bend = -0.05; p.lean = 0.1 * s;
    } else {        // one knee high (that boot up on a bracket), the other leg driving him up; hips in to the wall, his chest back off it
      p.y = -0.8; p.lean = -0.12; p.bend = 0.22 + 0.08 * s; p.twist = 0.12 * s;
      p.lLp = 1.0 + 0.6 * s; p.lLk = 1.3 + 0.7 * s; p.lLa = 0.3; p.lRp = 1.0 - 0.6 * s; p.lRk = 1.3 - 0.7 * s; p.lRa = 0.3; p.lLs = 0.25; p.lRs = 0.2;
    }
    p.aLp = 2.6; p.aRp = 2.6; p.aLe = 0.6; p.aRe = 0.6; p.gripL = 1; p.gripR = 1;
    const cz = app.camera.position.z - r.position.z; if (WL.look < 0.1) { if (cz > 3) WL.flip = 1; else if (cz < -3) WL.flip = 0; }      // (which side of him the lens is)
    const fs = 1 - 2 * smooth(WL.fk);
    p.headP = -0.6 - 0.2 * WL.reach; p.headY = -0.75 * fs; p.turn = -0.25 * fs; p.brow = 1; p.eye = 1.3; p.mouth = 0.45 + 0.5 * Math.abs(Math.sin(t * 9)) + 0.3 * WL.reach;
    const mp = mouse.root.position, q = r.position, dx = mp.x - q.x, dz = mp.z - q.z, dh = Math.hypot(dx, dz), k = Math.max(WL.look, smooth((dh - 5) / 5));
    if (k > 0) {      // (eyes on the rat once he is off along a ledge or the cable: the head round and back to him, the chest after it)
      let dy = Math.atan2(dx, dz) - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const up = clamp(Math.atan2(mp.y - q.y - 22, dh), 0, 1.1);
      p.headY = lerp(p.headY, clamp(dy, -1.3, 1.3), k); p.turn = lerp(p.turn, clamp(dy, -1.5, 1.5) * 0.3, k); p.headP = lerp(p.headP, -up, k); p.bend -= 0.12 * up * k;
    }
  }
  function wallPost(h) {
    const r = h.root.position, cab = onCable(WL.cs), mp = mouse.root.position;
    if (WL.reach <= 0 && WL.claw <= 0) WL.top = WL.flip;      // (the far hand does the grabbing: the lens, on his other side, sees his face past it;
    const top = WL.top;                                         // never swapped mid-grab)
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1; gripAt(WL.g[i], side, _w);
      if (WL.t[i] < 1) { gripAt(WL.from[i], side, _v); _w.lerpVectors(_v, gripAt(WL.to[i], side, _q), smooth(WL.t[i])); _w.x += cab ? 0 : 1.6 * Math.sin(PI * WL.t[i]); _w.y += 1.2 * Math.sin(PI * WL.t[i]); }
      if (i === top && WL.reach > 0) _w.lerp(WL.at, WL.reach);      // the grab: his hand onto the spot he lunged for
      else if (i === top && WL.claw > 0) { const k = Math.sin(PI * WL.claw); _w.lerp(_v.set(mp.x + (cab ? 0 : 1.2), mp.y - 4.5, mp.z), 0.75 * k); }      // (short of his tail)
      h.reach(side, _w, _pole.set(r.x + (cab ? 0 : 6), r.y + 14, r.z + side * 7));
    }
    panAt(_v.set(r.x + 3.3, r.y + 12.5, r.z + 1.6), _w.set(r.x + 3.1, r.y + 18, r.z + 2.4));      // (hooked in his apron strings, at his back)
  }
  // ---- the dive after him off the plank: he throws himself forward, arms out, the hand coming for the rat (CF.grab: the lane it went
  // for); then down into the slot - where a washing line catches him
  const diveStart = (c) => {
    CF.T = 0; CF.TG = Math.max(0.35, (grab.sHit - c.s) / c.speed);
    const r0 = CF.r0.copy(chef.h.root.position), g = WR(grab.sHit, 0, _v), f = ROOF.at(grab.sHit, _f);
    const along = (g.x - r0.x) * f.fx + (g.z - r0.z) * f.fz, fw = Math.max(3, along - 22);
    CF.rG.set(r0.x + f.fx * fw, Math.max(r0.y + 1.5, g.y - 8.7), r0.z + f.fz * fw);
    const fall = Math.sqrt(2 * Math.max(10, CF.rG.y - (OY + R.line.y - 30.5)) / GRAV);      // (over the line by the time he is down to it)
    CF.v.set((OX + R.line.x - CF.rG.x) / fall, -2, (OZ + HZc - 1.2 - CF.rG.z) / fall);
    setMode('dive', diveScript, divePost); au()?.voice?.('chef', 'TI PRENDO!', 1.8);
  };
  function diveScript(p, t) {
    const T = CF.T, r = chef.h.root, f = ROOF.at(m.p1, _f);
    if (T < CF.TG) { const u = T / CF.TG; r.position.lerpVectors(CF.r0, CF.rG, u * (2 - u)); r.position.y += 6 * Math.sin(PI * u); }
    else { const u = T - CF.TG; r.position.copy(CF.rG).addScaledVector(CF.v, u); r.position.y -= 0.5 * GRAV * u * u; }
    const pitch = T < CF.TG ? 0.95 * smooth(T / CF.TG) : 0.95 + 0.6 * smooth((T - CF.TG) / 0.6);
    r.rotation.set(pitch, f.heading, 0, 'YXZ');
    HQ.dive(p, smooth(T / 0.25), 0); p.mouth = 1; p.brow = 1; p.eye = 1.4;
    if (T > CF.TG + 0.15) { p.lLp = 0.6 + 0.5 * Math.sin(t * 11); p.lRp = 0.6 - 0.5 * Math.sin(t * 11); p.lLk = 0.8; p.lRk = 0.9; }      // (over nothing: legs going)
    if (r.position.y < OY + R.line.y - 30.5 && T > CF.TG) { setMode('hang', hangScript, hangPost); au()?.sfx('thunk', 1.2); au()?.sfx('clatter', 0.8); }      // (the line: a fist on it)
  }
  function divePost(h) {
    const mp = mouse.root.position, T = CF.T;
    const tgt = CF.grab && T < CF.TG + 0.2 ? _h.copy(CF.grab) : _h.set(mp.x, mp.y + 1.2, mp.z);
    shoulder(h, 1, _sh); h.reach(1, _w.copy(_sh).lerp(tgt, smooth(T / (CF.TG * 0.8))), null);
    shoulder(h, -1, _sh); holdPan(h, _w.copy(_sh).add(_v.set(0, 5, 0)).lerp(_q.set(mp.x, mp.y + 4, mp.z), 0.35 * smooth(T / CF.TG)));
  }
  // ---- at the end: hanging off the washing line in the slot by one hand, legs kicking, shaking the pan up at the roof, roaring
  function hangScript(p, t) {
    const r = chef.h.root, sw = Math.sin(t * 2.1);
    r.position.set(OX + R.line.x + 1.2 * sw, OY + R.line.y - 30.5 + 0.5 * Math.sin(t * 4.2), OZ + HZc - 1.2); r.rotation.set(0.12 * sw, -0.3 + 0.2 * Math.sin(t * 1.3), 0.05 * sw, 'YXZ');
    HP.stand(p, t); const k = Math.sin(t * 7.5);
    p.aLp = 3.0; p.aLe = 0.2; p.aRp = 2.2 + 0.5 * Math.sin(t * 9); p.aRe = 0.9; p.lLp = 0.35 + 0.55 * k; p.lRp = 0.35 - 0.55 * k; p.lLk = 0.7 + 0.5 * Math.sin(t * 7.5 + 1); p.lRk = 0.7 - 0.5 * Math.sin(t * 7.5 + 1);
    p.headP = -0.6; p.mouth = 0.55 + 0.45 * Math.abs(Math.sin(t * 8)); p.brow = 1; p.eye = 1.25; p.gripL = 1; p.gripR = 1; p.bend = -0.1;
  }
  function hangPost(h, t) {
    h.reach(1, _w.set(OX + R.line.x, OY + R.line.y - 2.2, OZ + HZc), null);
    shoulder(h, -1, _sh); holdPan(h, _w.copy(_sh).add(_v.set(-1.5 + 2 * Math.sin(t * 9), 7, 3)));
  }
  // ---- the alley's opening: he bursts out of the door, stands over the rat with the pan up, and goes for him
  const chefS = (t) => { if (t < TB) return -6; if (t < TO) return lerp(-6, 6, 1 - (1 - (t - TB) / (TO - TB)) ** 3); const u = t - TE; return u <= 0 ? 6 : 6 + (u < 0.4 ? 14 * u * u / 0.8 : 14 * (u - 0.2)); };
  CF.cEnd = chefS(CD);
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
    for (let i = 0; i < 5; i++) { const w = LW / 5; b.fadd(FP.tbox(0.7, LH, w - 0.14, 0, 0), { pos: [0, LH / 2 + 0.3, -(i + 0.5) * w], color: [0x4a2e1c, 0x55341f, 0x3e2618][i % 3], rough: 0.85, tone: 0.18 }); }
    for (const y of [4.5, LH - 4]) b.fadd(FP.box(0.6, 1.4, LW - 1.2), { pos: [-0.6, y, -LW / 2], color: 0x352015, rough: 0.85, tone: 0.15 });
    for (const y of [3.5, LH - 3]) b.fadd(FP.box(0.5, 0.9, 3.2), { pos: [-0.75, y, -1.6], color: 0x23211f, rough: 0.5, tone: 0.1 });
    b.fadd(FP.box(0.5, 0.8, 1.6), { pos: [-0.8, 11, -LW + 1.6], color: 0x23211f, rough: 0.5, tone: 0.1 });
  }, { shadow: false }));
  const doorAng = (u) => { if (u < 0.16) return 2.95 * (u / 0.16) ** 1.6; const d = u - 0.16; return 2.95 - 0.45 * Math.exp(-6 * d) * Math.abs(Math.sin(d * PI / 0.22)); };
  const FK = SET.faceKey, _chd = new THREE.Vector3();
  // ---- the chase: on the street behind him (UP); off the scaffold's top after him (CP, as far as the gate is the same as ROOF); on
  // the roof (ROOF); the vault from the outside of the scaffold over its top rail
  const chefPlace = (g, dt, heroS) => { chefPlace0(g, dt, heroS); xfade(dt); };
  const chefPlace0 = (g, dt, heroS) => {
    if (g.clip === climb) {
      if (chef.mode === 'chase' && chef.path === UP && chef.s > m.g2 - 9) toBelow();      // (at the foot of the crates: he cannot follow)
      if (chef.mode === 'below' && heroS > m.aw1 - 6 && !(BEL.thr >= 0 && BEL.thr < 0.9) && Math.hypot(BEL.p.x - OX - RX - 4.5, BEL.p.z - OZ - U.p1 + 1.5) < 3) { wallStart(27); au()?.sfx('thunk', 0.5); }      // (at the pipe: up it)
    }
    if (g.clip === climb2 && chef.mode === 'wall' && WL.cs > CWM.cab1 - 3) vaultStart();      // (the cable's end: up over the rail after him)
    if (chef.mode === 'away') { chef.h.root.visible = false; chef.pan.visible = false; return; }
    chef.h.root.visible = true; if (chef.mode !== 'below') chef.pan.visible = true;
    if (chef.mode === 'dive') CF.T += dt;
    if (chef.mode !== 'chase') { if (chef.mode === 'climb') climbStep(dt); if (chef.mode === 'wall') wallStep(dt, heroS); chef.update(dt, heroS); lens(); return; }
    chef.back = damp(chef.back, CF.backT, 0.7, dt);
    const PA = chef.path, mp = mouse.root.position, hs = PA === CP ? Math.max(CP.nearest(mp.x, mp.z), chef.back) : heroS;      // (on the deck: right behind him, wherever he is)
    chef.update(dt, hs);
    const f = PA.at(Math.max(0, chef.s), _f), r = chef.h.root.position;
    r.y += f.y + OY; chef.pan.position.y += f.y + OY;
    lens();
  };
  const lens = () => {      // (nobody swells in front of the lens)
    const cp = app.camera.position, r = chef.h.root.position;
    if (Math.hypot(r.x - cp.x, r.z - cp.z) < 11 && Math.abs(r.y + 12 - cp.y) < 16) { chef.h.root.visible = false; chef.pan.visible = false; }
  };

  // ================================================================== the threats (props in the look of the rest: VFACET)
  const mk = (o) => new Hazard({ lead: 70, linger: 20, slowScale: 1, marker: false, ...o });
  const hold = (mesh) => { mesh.visible = false; root.add(mesh); return mesh; };
  const place = (s, mesh) => { const f = UP.at(s, _f), g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.heading; g.add(mesh); root.add(g); return g; };
  // something knocked off above (a pot of geraniums; an old woman's slipper, flung): down onto his lane
  const drop = (s, what = 'pot', from = 38) => {
    const h = mk({ type: what === 'pot' ? 'pot' : 'slipper', kind: 'lane', aim: 'player', lockAt: 1.0, tele: 1.15, zone: [1.6, 1.2], fail: what === 'pot' ? 'squash' : 'bonk', sHit: s, noTrail: false });
    h.mesh = hold(what === 'pot' ? thing((b) => PR.basilPot(b, 0, -2.4, 0, 2.4, (s * 7) | 0)) : thing((b) => {
      b.fadd(FP.box(2.1, 0.55, 5.2), { pos: [0, 0, 0], color: 0xd0607e, rough: 0.9, tone: 0.12, emit: 0.08 }); b.fadd(FP.box(2.2, 0.3, 5.4), { pos: [0, -0.4, 0], color: 0x3a2a22, rough: 0.9 });
      b.fadd(FP.box(2.0, 1.1, 2.4), { pos: [0, 0.6, -1.2], color: 0xe27a98, rough: 0.95, tone: 0.1, emit: 0.08 }); b.fadd(FP.box(1.5, 0.8, 1.2), { pos: [0, 1.25, -1.6], color: 0xfff0f4, rough: 1, emit: 0.15 });      // (a pink one, with a pompom)
    }));
    if (what !== 'pot') h.mesh.scale.setScalar(1.5);      // (big enough to read, falling past him on the wall)
    h.anim = (tti) => {
      const mm = h.mesh, k = clamp(1 - tti / 1.0); mm.visible = tti < 1.0 && tti > -0.3 && !h.broke;
      if (what !== 'pot' && tti < 1.6 && !h.yelled) { h.yelled = true; au()?.voice?.('woman', 'CHE SCHIFO!', 1.4); }
      const lane = h.lanes[0] ?? 0, p = W(h.sHit, lane * L.lane); mm.position.set(p.x + 1.5, p.y + 2.4 + from * (1 - k * k), p.z); mm.rotation.set(tti * 2, tti * 3, tti * 1.5);      // (a hand off the wall: it comes down past the pipes, not inside them)
      if (tti <= 0 && !h.broke) { h.broke = true; mm.visible = false; au()?.sfx(what === 'pot' ? 'smash' : 'bump', 0.9); game.fx.dust(p.x, p.y, p.z, 8, 3, 0.5); if (what === 'pot') game.fx.chunks(p.x, p.y + 0.5, p.z, 8, [0.62, 0.3, 0.16], 5, 0.35); }
    };
    h.onReset = () => { h.broke = false; h.yelled = false; };
    return h;
  };
  // his pan, flung after him: from behind over the lens on the street; from his own fist, up at him, once he is on the house
  const slam = (s, line, fromHand = false) => {
    const h = mk({ type: 'chefpan', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.5, 1.2], fail: 'squash', sHit: s, noTrail: !fromHand, marker: !fromHand, markerSize: [2.4, 2.4] });
    h.mesh = hold(thing((b) => PR.fryingPan(b, 0, 0, 0, { r: 1.6, color: 0x26262a, metal: 0.7, rough: 0.4 })));
    h.a0 = new THREE.Vector3(); h.flying = false;
    h.anim = (tti) => {
      const mm = h.mesh, Fl = 1.1; mm.visible = tti < Fl && tti > -0.25 && !h.slammed;
      if (fromHand && chef.mode === 'below' && tti < Fl + 0.3 && BEL.thr < 0 && !h.slammed) BEL.thr = 0;      // (the wind-up)
      if (tti < Fl && tti > 0) {
        if (!h.flying) { h.flying = true; if (fromHand && chef.mode === 'below') chefHand(h.a0); else { W(h.sHit - 34, 0, h.a0); h.a0.y += 15; } }
        const u = 1 - tti / Fl, lane = h.lanes[0] ?? 0, b = W(h.sHit, lane * L.lane, _w);
        mm.position.lerpVectors(h.a0, b, u); mm.position.y += (fromHand ? 6 : 9) * Math.sin(PI * u); mm.rotation.set(0, tti * 14, 0.3);
      }
      if (tti < 1.15 && !h.yelled) { h.yelled = true; au()?.voice?.('chef', line, 1.5); }
      if (tti <= 0 && !h.slammed) { h.slammed = true; mm.visible = false; au()?.sfx('clang', 1.1); const p = W(h.sHit, (h.lanes[0] ?? 0) * L.lane); game.fx.dust(p.x, p.y, p.z, 6, 3, 0.5); }
    };
    h.onReset = () => { h.slammed = false; h.yelled = false; h.flying = false; if (BEL.thr >= 0) BEL.thr = -1; }; return h;
  };
  // something right across the way to jump: a crate of roof tiles
  const low = (s) => {
    const h = mk({ type: 'al_tiles', kind: 'low', lanes: [-1, 0, 1], tele: 1.1, coilAt: 0.3, zone: [1.0, 1.2], fail: 'trip', sHit: s, h: 1.1 });
    place(s, thing((b) => { PR.crate(b, 0, 0, 0, { w: 8.4, h: 1.2, d: 3.0, color: 0x9a7448 }); for (let k = 0; k < 7; k++) b.fadd(FP.cyl(0.62, 0.62, 2.6, 6, true), { pos: [-3.4 + k * 1.13, 1.45, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.6], color: k % 2 ? 0xb5562f : 0xa84a2a, rough: 0.8, tone: 0.18 }); }));
    return h;
  };
  // his swing from where he hangs on the outside of the scaffold: the pan scythes along the cable at the rat's feet (jump)
  const swing = (s) => {
    const h = mk({ type: 'chefswing', kind: 'low', lanes: [-1, 0, 1], tele: 1.15, coilAt: 0.3, zone: [1.3, 1.0], fail: 'bonk', sHit: s, h: 1.1 });
    h.anim = (tti) => {
      if (chef.mode !== 'climb') return;
      CL.look = smooth((2.4 - tti) / 1.2);
      if (tti < 1.3 && tti > -0.6) {
        CL.swing = clamp((1.3 - tti) / 1.3); const p = W(h.sHit + 0.6, 0, CL.sH); p.y += 0.9;
        shoulder(chef.h, 1, _sh); p.addScaledVector(_w.copy(_sh).sub(p).normalize(), 4.3);      // (where his fist is when the pan is on the cable)
        if (!h.yelled && tti < 1.15) { h.yelled = true; au()?.voice?.('chef', 'ECCOTI!', 1.8); const hp = chef.h.headPos(_v); game.say('ECCOTI!', hp.x, hp.y + 3, hp.z, { life: 1.1, size: 0.9, kind: 'shout' }); }
      }
      if (tti < 0.05 && !h.swished) { h.swished = true; au()?.sfx('swish', 1.2); au()?.sfx('clang', 0.6); }
      if (tti < -0.55) {      // missed: up over the top rail onto the deck, and after him
        CL.swing = 0; CL.on = false; vaultStart();
      }
    };
    h.onReset = () => { h.yelled = false; h.swished = false; };
    return h;
  };
  // his grab from below, up the wall: the hand comes up and slaps onto the wall where the rat is (aimed as it is set) - step aside
  const clutch = (s, line) => {
    const h = mk({ type: 'clutch', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.3, 1.0], fail: 'squash', sHit: s, noTrail: false });
    h.at = new THREE.Vector3();
    h.anim = (tti) => {
      const lane = h.locked && h.lanes.length ? h.lanes[0] : game.player.lane; W(h.sHit - 1.2, lane * L.lane, h.at); h.at.x += 0.6;
      if (tti < 1.25 && !h.yelled && chef.mode === 'wall') { h.yelled = true; au()?.voice?.('chef', line, 1.6); }
      if (tti <= 0 && !h.slapped) { h.slapped = true; au()?.sfx('thud', 1.0); au()?.sfx('swish', 0.7); game.fx.dust(h.at.x, h.at.y, h.at.z, 6, 2.5, 0.4); dir.shake?.(0.14); }
    };
    h.onReset = () => { h.yelled = false; h.slapped = false; };
    CLUTCH.push(h); return h;
  };
  const at = (name, d = 0) => m[name] + d;
  const HZ1 = [
    slam(at('aw0', 8.5), 'MALEDETTO!', true),                               // on the awning: from his fist, below, running for the pipe
    clutch(at('p1a', 17), 'LADRO!'),                                        // up the pipe: his hand, right under him
    clutch(at('p1a', 41), 'ECCOTI!'),                                       // and again, higher
  ];
  // (v52) out on the cable he hangs under it behind the rat and his hand comes along it for the rat's feet - over it
  const snatch = (s, line) => {
    const h = mk({ type: 'snatch', kind: 'low', lanes: [-1, 0, 1], tele: 1.15, coilAt: 0.3, zone: [1.3, 1.0], fail: 'bonk', sHit: s, h: 1.1 });
    h.at = new THREE.Vector3();
    h.anim = (tti) => {
      W(h.sHit - 0.8, 0, h.at); h.at.y -= 0.9;
      if (tti < 1.25 && !h.yelled && chef.mode === 'wall') { h.yelled = true; au()?.voice?.('chef', line, 1.7); const hp = chef.h.headPos(_v); game.say(line, hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.85, kind: 'shout' }); }
      if (tti <= 0 && !h.slapped) { h.slapped = true; au()?.sfx('swish', 1.1); au()?.sfx('thunk', 0.5); }
    };
    h.onReset = () => { h.yelled = false; h.slapped = false; };
    CLUTCH.push(h); return h;
  };
  const HZ2 = [drop(at('p2a', 12), 'slipper', 34), snatch(at('cab0', 17), 'ECCOTI!'), snatch(at('cab0', 41), 'TI PRENDO!'), low(at('seam', -6))];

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
  const grab = mk({ type: 'grab', kind: 'lane', aim: 'player', lockAt: 0.62, tele: 0.75, zone: [1.6, 1.6], fail: 'squash', sHit: lerp(m.p1, m.land, 0.42), noTrail: true, slowScale: 1 });
  grab.onLock = (g) => {
    CF.grab = WR(grab.sHit, (grab.lanes[0] ?? 0) * L.lane, new THREE.Vector3()); CF.grab.y = mouse.root.position.y + 1;
    if (!grab.told) { grab.told = true; g.ui.clearBubbles(); g.ui.bubble('!זוז הצידה', 0.5, 0.22, { life: 1.4, size: 0.95, kind: 'shout', tilt: 0 }); }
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
  for (let i = 0; i < 9; i++) {
    const r = new Mouse(app.models, { tier: app.quality.tier }); r.addTo(scene); r.setDetail(false); r.root.visible = false; r.tail.visible = false;
    // (a ring about where he stops, open on the slot's side - where the lens is - with the moon and the hill town behind them)
    const a = (-120 + i * 30) * PI / 180, rr = [4, 4.8, 4.2, 4.6, 4, 4.6, 4.2, 4.8, 4][i];
    r.home = new THREE.Vector3(OX + R.rx + Math.sin(a) * rr, OY + YB, OZ + RING + Math.cos(a) * rr); r.root.position.copy(r.home);
    r.root.scale.setScalar(0.82 + 0.08 * ((i * 5) % 4)); r.ph = i * 1.37; r.groundY = OY + YB; r.cheeseVisible = false; r.setState(i % 3 ? 'idle' : 'grab', 0.01); rats.push(r);
  }
  // three of them come to the parapet and look down at him on his line
  const peek = (v) => { for (let i = 0; i < 3; i++) { const r = rats[i * 3 + 1]; r.peek = v; if (v) { r.root.position.set(OX + R.line.x - 4 + i * 3.6, OY + YB + 1.1, OZ + A.gap.z1 + 1.3); r.root.rotation.set(0, PI + 0.3 * (i - 1), 0); r.setState('reach', 0.2); } } };
  const showRats = (v) => { for (const r of rats) { r.root.visible = v; r.tail.visible = v; } };
  const cheerRats = (dt, k, t) => {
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
  const ITA = 'MI HAI DISTRUTTO IL RISTORANTE,<br>TOPO MALEDETTO!', HEB = 'הרסת לי את המסעדה,<br>!עכבר מטומטם';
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
  const alley = new CineClip(game, {
    name: 'alley', dur: CD, bars: true, held: 0.4, dof: 0.6, closeup: true, prime: true,
    onEnter(g) {
      g.player.reset(0); mouse.override = null; mouse.root.visible = true; this.said = 0; this.bang = 0; this.cut = 0; this.tt = 0; this.ph0 = 0;
      CL.on = false; CL.vault = -1; setMode('staged', alleyScript, alleyPost); dir.cut();
    },
    onUpdate(g, c, t, dt) {
      ratAlley(g, t); this.tt = t;
      const ch = chef.h.root, s0 = chefS(t), f = UP.at(Math.max(0, s0), _f);
      ch.position.set(f.x + (s0 < 0 ? f.fx * s0 : 0), OY, f.z); ch.rotation.set(0, f.heading, 0);
      ch.visible = t > TB - 0.02;      // (v56: and on through the cut - he is after the rat in the wide shot, there when the climb begins)
      chef.pan.visible = ch.visible; if ((this.ph0 ?? 0) !== (t > TO) + (t > TE)) { this.ph0 = (t > TO) + (t > TE); xfStart(); } chef.update(dt, 0); xfade(dt);
      leaf.rotation.y = t < TB ? -0.035 * Math.abs(Math.sin(t * 38)) * smooth((t - TB + 0.3) / 0.3) : doorAng(t - TB);
      if (t > TB && !this.bang) { this.bang = 1; au()?.sfx('door', 1.5); au()?.sfx('crash', 0.6); dir.shake?.(0.32); game.fx.dust(OX + A.door.x - 2, OY + 1, OZ + A.door.z, 14, 5, 0.9); }
      if (t > TO + 0.05 && !this.said) { this.said = 1; au()?.voice?.('chef', ITA.replace('<br>', ' '), 1.9); g.ui.bubble(ITA, 0.5, 0.1, { life: RUN0 - TO - 0.3, size: 0.66, kind: 'shout', tilt: -2 }); g.ui.bubble(HEB, 0.5, 0.18, { life: RUN0 - TO - 0.3, size: 0.66, kind: 'shout', tilt: 0 }); }
      if (FK) FK.intensity = t < RUN0 ? 520 * smooth((t - TB) / 0.5) : 0;
      // the lens: low in the alley, the rat in past it flat out toward the door; the door bursts - a snap in on it - and the chef is out
      // over him, the lens creeping in and up to his face through the rant; then the cut: the red house and his way up it
      if (t < RUN0) {
        const z = t < TB ? 0 : 1 - (1 - Math.min(1, (t - TB) / 0.22)) ** 3, k = smooth(t / RUN0), w = smooth((t - TO + 0.25) / 0.7), hp = chef.h.headPos(_chd);
        dir.free(OX + 15 + 4 * k, OY + 2.6 + 1.6 * k, OZ - 20 + 6 * k, lerp(OX + 32, hp.x, w), lerp(OY + 9, hp.y - 2, w), lerp(OZ + A.door.z, hp.z, w), 60 - 11 * z - 5 * k, 0, 120);
        const mp = mouse.root.position; if (t < TB) g.focusAt(mp.x, OY + 1, mp.z); else g.focusAt(hp.x, hp.y - 4, hp.z);
      }
      else {
        if (!this.cut) { this.cut = 1; dir.cut(); }
        const k = smooth((t - RUN0) / (CD - RUN0)); dir.free(OX + 24 - 2 * k, OY + 6 + 2 * k, OZ - 14 + 5 * k, OX - 24, OY + 58 + 8 * k, OZ + 80, 72 - 4 * k, 0, 76); g.focusAt(mouse.root.position.x, OY + 3, mouse.root.position.z);
      }
    },
    onExit() { mouse.lookBack = 0; },
  });
  function alleyScript(p, tt, dt) {
    const t = alley.tt ?? 0;
    if (t < TO || t > TE) { chef.phase += (dt || 1 / 60) * 10.5; HP.run(p, chef.phase, t < TO ? 0.8 : 0.9); p.lean = 0.2; }
    else { HP.shout(p, tt, 1); p.lean = 0.14; p.bend = 0.18; p.aLp = 0.7; p.aLe = 1.3; p.headP = 0.15; p.mouth = 0.55 + 0.45 * Math.abs(Math.sin(tt * 11)); }
    p.brow = 1; p.eye = 1.25; p.gripR = 1;
  }
  function alleyPost(h, tt) {
    const t = alley.tt ?? 0, rant = t > TO && t < TE, r = h.root.position, f = UP.at(Math.max(0, chefS(t)), _f);
    shoulder(h, -1, _sh);
    const wr = smooth((t - TO) / 0.25) * (1 - smooth((t - TE) / 0.25)), H = _w.set(_sh.x + f.fx * 3 - f.rx * 0.6, _sh.y + 3.5, _sh.z + f.fz * 3 - f.rz * 0.6).lerp(_v.set(_sh.x + f.fx * 1.5 - f.rx * 1.0, _sh.y + 8 + 0.6 * Math.sin(tt * 10), _sh.z + f.fz * 1.5 - f.rz * 1.0), wr);      // (v56: up into the shake and back down, never a jump)
    holdPan(h, H, _pole.set(r.x - f.rx * 8, r.y + 18, r.z - f.rz * 8));
  }
  // the lenses: the chase (CK); up a pipe, from out over the alley a little below him, looking up the wall at what is coming down
  // (PIPE); along the air-conditioner and the sill, from out over the alley, a little back along the wall: the rat along it, the chef
  // hanging off its end (LEDGE); the second pipe from ahead of him up the wall (WALLC mirrored); out on the cable from above and in
  // front, down on the rat with the chef's hand coming along the cable behind him and the alley floor far below (CABLE)
  const CK = { ...CAM, dist: 21, height: 12, lookY: 1.4, fovH: (CAM.fovH ?? 50) + 4 };
  const PIPE = { ...CK, dist: 25, height: -4, lookY: 15, ahead: 1.5, yaw: 0.62, fovH: CK.fovH + 12 };
  // (v52) up the wall with the chef under him: from out over the alley and back along the wall, at a slant - the two of them in
  // three-quarter, one above the other in the tall frame: the rat on the pipe, the man's face turned up under him, his hand reaching
  const WALLC = { ...CK, dist: 31, height: -3, lookY: -4, ahead: 0, yaw: 1.22, fovH: CK.fovH + 2 };
  const LEDGE = { ...CK, dist: 36, height: 3, lookY: -4, ahead: -7, yaw: -1.3, fovH: CK.fovH + 6 };
  const CABLE = { ...CK, dist: 24, height: 18, lookY: -7, ahead: -6, yaw: -2.6, fovH: CK.fovH + 8 };
  // over the top tube and down onto the deck, from in front of him looking back: the chef hauling himself over the rail behind him;
  // on across the deck to the gate with the chef behind him; cut, and on the roof from the side away from the chef
  const FRONT = { ...CK, dist: 25, height: 9, lookY: 8, ahead: -5, yaw: -2.5, fovH: CK.fovH + 8 };
  const SIDE = { ...CK, dist: 24, height: 14, lookY: 2, ahead: 6, yaw: -0.5, fovH: CK.fovH + 4 };      // (from the side away from the chef: he is behind, not between)
  const S2 = at('ac0', 0.5), S3 = at('ac0', 4.5), CUTL = at('p2a', -1.5), CUTC = at('cab0', -0.5), CUT1 = m.tube0, CUT2 = at('gate', -2);
  const climb = new RunClip(game, {
    name: 'climb', path: UP, speed: SP, s0: m.go, s1: S2, hazards: HZ1,
    camKeys: [{ s: m.go, ...CK }, { s: at('g2', -6), ...CK, height: CK.height + 2 }, { s: m.crate, ...CK, height: CK.height + 4, lookY: 6, dist: CK.dist + 2 },
      { s: m.aw0, ...CK, height: CK.height + 3, lookY: 6, yaw: 0.3 }, { s: m.aw1, ...PIPE, height: 2, lookY: 9, yaw: 0.45 }, { s: at('p1a', 4), ...WALLC }, { s: at('p1b', -3), ...WALLC }, { s: S2, ...WALLC, yaw: -0.35 }],      // (the same lens in the world, round the corner onto the AC)
    onEnter(g, c) {      // (a retry: where the chef would be by then - behind him on the street, under him at the house, or gone)
      CL.on = false; CL.vault = -1; BEL.thr = -1;
      if (c.s < m.g2 - 3) { setMode('chase'); const fromDoor = c.s < m.go + 1; chef.startChase(UP, fromDoor ? CF.cEnd : c.s - BACK, 0, fromDoor ? 0.5 : 0); chef.back = c.s - chef.s; CF.backT = BACK; }
      else if (c.s < m.aw1 - 6) { const f = UP.at(m.g2, _f); chef.h.root.position.set(f.x - 6, OY, f.z + 6); toBelow(); }
      else wallStart(mapS(c.s) - LAG);
    },
  });
  // the rat on the air-conditioner looks back across the alley: the chef has given up on the street and is going up the outside of
  // the builders' scaffold, hand over hand, to where their cable is tied
  const CU = 3.0;
  const chefup = new CineClip(game, {
    name: 'chefup', dur: CU, bars: true, held: 0.6, dof: 0.5,
    onEnter(g) { if (chef.mode !== 'wall') wallStart(mapS(S2) - LAG); this.said = 0; this.cut = 0; g.player.reset(0); dir.cut(); },
    onUpdate(g, c, t, dt) {
      const s = lerp(S2, S3, smooth(clamp(t / 1.0))), f = UP.at(s, _f); mouse.root.position.set(f.x, f.y, f.z); g.groundY = f.y;
      WL.look = smooth((t - 1.1) / 0.4) * (1 - smooth((t - CU + 0.15) / 0.15)); wallStep(dt, s - 2); chef.h.root.visible = true; chef.pan.visible = true; chef.update(dt, 0);      // (up the last of the pipe, at the air-conditioner's edge)
      const look = t > 0.9 && t < CU - 0.1; mouse.root.rotation.set(0, f.heading + (look ? 0.75 : 0), 0, 'YXZ'); mouse.setState(look ? 'idle' : 'run', 0.12); g.mparams.runRate = 16; mouse.lookBack = look ? -1 : 0;
      if (t > 1.45 && !this.said) { this.said = 1; au()?.voice?.('chef', 'TI PRENDO!', 1.8); const hp = chef.h.headPos(_v); g.say('TI PRENDO!', hp.x + 1, hp.y - 8, hp.z - 1, { life: 1.5, size: 1.0, kind: 'shout', lead: true }); g.say('!אני אתפוס אותך', hp.x + 1, hp.y - 13, hp.z - 1, { life: 1.5, size: 0.8, kind: 'shout', lead: true, tilt: 0 }); }
      // the lens: first on the rat, out in front of him on the AC, his head coming round to look back; then the reverse - from over
      // his shoulder straight down the wall at the chef's face coming up at him, roaring, one hand on the pipe, the other up for him
      if (t < 1.4) { const k = smooth(t / 1.4), mp = mouse.root.position; dir.free(mp.x + 7 - k, mp.y + 2.5 + 0.5 * k, mp.z + 11 - 2 * k, mp.x, mp.y + 1.6, mp.z - 1, 50, 0, 76); g.focusAt(mp.x, mp.y + 1.5, mp.z); }
      else {
        if (!this.cut) { this.cut = 1; dir.cut(); }
        const k = smooth((t - 1.4) / (CU - 1.4)), mp = mouse.root.position, hp = chef.h.headPos(_q); const k2 = smooth((t - 1.4) / 1.4);
        dir.free(hp.x + 3.5 - 0.5 * k2, mp.y + 1.6 + 1.0 * k2, mp.z + 4 - 1 * k2, lerp(hp.x, mp.x, 0.25), lerp(hp.y, mp.y, 0.28), lerp(hp.z, mp.z, 0.25), 60 - 6 * k2, 0, 76); g.focusAt(hp.x, hp.y, hp.z);      // (over his shoulder, down at the face)
      }
    },
    onExit() { mouse.lookBack = 0; WL.look = 0; },
  });
  const climb2 = new RunClip(game, {
    name: 'climb2', path: UP, speed: SP, s0: S3, s1: m.seam, hazards: HZ2,
    camKeys: [{ s: S3, ...LEDGE }, { s: CUTL - 0.02, ...LEDGE }, { s: CUTL, ...WALLC, lookY: 1, yaw: -0.9 }, { s: at('p2b', -2), ...WALLC, lookY: 1, yaw: -0.9 },
      { s: CUTC - 0.02, ...WALLC, lookY: 1, yaw: -0.9 }, { s: CUTC, ...CABLE },
      { s: at('cab1', -3), ...CABLE }, { s: CUT1 - 0.02, ...CABLE }, { s: CUT1, ...FRONT }, { s: at('deck', 3), ...FRONT, yaw: -2.2 },
      { s: CUT2 - 0.02, ...FRONT, yaw: -2.35 }, { s: CUT2, ...SIDE }, { s: m.seam, ...SIDE }],
    onCam(g, c) { const p = c._ps ?? c.s; if ((p < CUTL && c.s >= CUTL) || (p < CUTC && c.s >= CUTC) || (p < CUT1 && c.s >= CUT1) || (p < CUT2 && c.s >= CUT2)) g.director.cut(); c._ps = c.s; },      // (two cuts, not a whip round him)
    onEnter(g, c) {      // (a retry a couple of seconds before what got him: where the chef would be by then)
      CL.on = false; CL.vault = -1;
      if (c.s > m.tube0) { setMode('chase'); const f = UP.at(c.s, _f); chef.startChase(CP, Math.max(0, CP.nearest(f.x, f.z) - 9), 3.95, 0); chef.back = 9; CF.backT = 7; }
      else if (!(chef.mode === 'wall' && c.s < S3 + 1)) wallStart(mapS(c.s) - LAG);      // (straight on from the look back: as he is)
      dir.cut();
    },
  });
  const leap = new RunClip(game, {
    name: 'leap', path: ROOF, speed: SP, s0: m.seamR, s1: m.end, hazards: [gap, grab], noArrow: true,
    camKeys: [{ s: m.seamR, ...SIDE }, { s: m.p0 - 4, ...CK, dist: CK.dist + 6, height: CK.height + 9, yaw: -0.35, fovH: CK.fovH + 4 }, { s: m.p1 + 3, ...CK, dist: CK.dist + 9, height: CK.height + 6, yaw: -0.6, fovH: CK.fovH + 8 }, { s: m.land + 4, ...CK, dist: CK.dist + 5, height: CK.height + 5, yaw: -0.4 }, { s: m.end, ...CK, dist: CK.dist + 2, height: CK.height + 4, yaw: -0.2 }],
    onEnter(g, c) {
      CL.on = false; CL.vault = -1; setMode('chase'); xfStart(); chef.startChase(ROOF, c.s - 6, 2.6, 0); chef.back = 6; CF.backT = 4; GJ.took = false;      // (on the roof he is right on him: the leap is his too)
      if (!this.told) { this.told = true; g.ui.bubble('!קפוץ בסוף הקרש', 0.5, 0.22, { life: 2.2, size: 0.95, kind: 'shout', tilt: 0 }); }
    },
    onUpdate(g, c) {
      if (g.state !== 'play') return;
      const tti = (m.p1 - c.s) / c.speed, k = smooth((1.1 - tti) / 0.6) * (1 - smooth((-0.2 - tti) / 0.2));
      if (k > 0 && !GJ.took) g.slowTarget = Math.min(g.slowTarget, 1 - 0.55 * k);      // (the plank's end: the world holds its breath)
      const tg = (grab.sHit - c.s) / c.speed; if (GJ.took && tg < 0.7 && tg > -0.25) g.slowTarget = Math.min(g.slowTarget, 0.3);      // (his hand coming for him)
    },
  });
  const cheer = new CineClip(game, {
    name: 'cheer', dur: 5.8, bars: true, held: 1.2, dof: 0.6, closeup: true,
    onEnter(g) {
      g.player.reset(0); au()?.sfx('cheer', 1.3); au()?.music?.(false, 2.5); this.said = 0; this.said2 = 0; this.cut = 0; peek(false);
      if (chef.mode !== 'hang') setMode('hang', hangScript, hangPost); chef.h.root.visible = true; chef.pan.visible = true;
    },
    onUpdate(g, c, t, dt) {
      const u = Math.min(t, 0.5), f = ROOF.at(m.end + SP * (u - u * u), _f); mouse.root.position.set(f.x, f.y, f.z); g.groundY = f.y;
      mouse.root.rotation.set(0, f.heading + PI * smooth((t - 0.5) / 0.3), 0); mouse.setState(t > 0.9 ? 'grab' : 'run', 0.15); g.mparams.runRate = t > 0.5 ? 3 : 20;
      peek(t > 3.2); cheerRats(dt, smooth(t / 0.4), g.playTime); chef.update(dt, 0);
      if (t > 0.9 && !this.said) { this.said = 1; const p = mouse.root.position; g.say('BRAVO TOPO!', p.x + 4, p.y + 8, p.z + 4, { life: 2.2, size: 1.1, kind: 'shout' }); au()?.sfx('squeak', 1); }
      if (t > 3.6 && !this.said2) { this.said2 = 1; au()?.voice?.('chef', 'MALEDETTO!', 2); const hp = chef.h.headPos(_v); g.say('MALEDETTO!', hp.x - 6, hp.y + 10, hp.z, { life: 1.8, size: 1.0, kind: 'shout' }); }
      // the lens: low over the slot's edge, in front of him: he turns, up on his hind legs with the cheese, the rats leaping about him,
      // the moon and the hill town behind; then the cut: down in the slot, looking up at the chef on the line, the rats peering over
      if (t < 3.2) { const k = smooth(t / 3.2); dir.free(OX + R.rx - 5 + 3 * k, OY + YB + 4.2 - 1.0 * k, OZ + 229 + 4 * k, f.x, f.y + 3.2 + 0.8 * k, f.z + 2, 58 - 6 * k, 0, 76); g.focusAt(f.x, f.y + 2, f.z); }
      else { if (!this.cut) { this.cut = 1; dir.cut(); } const k = smooth((t - 3.2) / 2.6), hp = chef.h.root.position; dir.free(OX + R.line.x - 44 + 4 * k, OY + R.line.y - 50 + 3 * k, OZ + (A.gap.z0 + A.gap.z1) / 2 + 1, hp.x, hp.y + 17 + 7 * k, hp.z, 60 - 4 * k, 0, 76); g.focusAt(hp.x, hp.y + 20, hp.z); }
    },
  });
  const clips = [outC, alley, climb, chefup, climb2, leap, cheer];
  if (typeof window !== 'undefined') window.__al = { chef, mouse, WL, CWM, m, UP, CW };      // (the tests' window on the chef)
  const owns = (c) => clips.includes(c);
  const update = (g, dt) => {
    const c = g.clip; if (!owns(c)) { leave(); return; }
    enter();
    SET.update(dt, app.camera);
    if (c.type === 'run') chefPlace(g, dt, c.s);
    if (c !== cheer) cheerRats(dt, c === leap ? 0.6 : 0.25, g.playTime);
  };
  const reset = () => { leave(); peek(false); CL.on = false; CL.vault = -1; GJ.took = false; BEL.thr = -1; setMode('chase'); XF.t = 9; for (const h of hazards) h.onReset?.(); };
  return { clips, hazards, update, reset, owns, marks: m, set: SET, chef, path: UP, roof: ROOF };
}
