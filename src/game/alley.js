// ACT 3 - "Vico del Forno": out of the trattoria's back door into the night alley of the owner's picture (src/look/alley.js builds
// it). The head chef bursts out after him, out of his mind, the pan in his fist: MI HAI DISTRUTTO IL RISTORANTE, TOPO MALEDETTO!
// The rat goes UP: the builder's scaffold, three steel flights with switchbacks, pans flung up after him, things in the way; the chef
// gives up on the stairs and goes straight up the OUTSIDE of the scaffold, hand over hand on a standard, to cut him off at the top -
// a swing of the pan through the rail; then the top deck, the gate onto the roof, the builders' plank laid over the parapet - and THE
// SLOT between the houses: jump at the very end of the plank (too soon and he comes down in the slot), and in the air the chef, who has
// thrown himself after him, grabs for him: twist away. On the far roof the alley's rats cheer; the chef hangs off a washing line.
//   alley   (cine) the door, the rant (Italian, and in Hebrew), the alley and its scaffold
//   climb   (run)  the street and the first two flights
//   chefup  (cine) the chef goes up the outside
//   climb2  (run)  the last flight (his swing through the rail), the top deck, the gate, the roof
//   leap    (run)  the run-up, the plank, the slot, the grab in the air
//   cheer   (cine) the rats; the chef on the line
// The set itself (its mood, lights, sky) goes in and out from update() only: it runs after the dining's update has handed its own
// mood back, so ours is the last word.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Hazard } from './hazards.js';
import { Chaser } from './actors.js';
import { L } from '../world/layout.js';
import { Mouse } from '../world/mouse.js';
import { HP, HQ } from '../world/human.js';
import { FacetBuilder } from '../engine/pbr.js';
import { F as FP, VFACET, VFACET_DS } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { buildAlleySet, ALLEY } from '../look/alley.js';
import { clamp, lerp, smooth, damp } from '../engine/util.js';

const A = ALLEY, S = A.scaf, R = A.route, [OX, OY, OZ] = A.O, PI = Math.PI;
const RISE = S.lift / 16, GRAV = 66;      // (a tread's rise; the game's gravity - the rat's own hop)
const thing = (fn, mat = VFACET) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(mat); m.castShadow = true; return m; };

export function buildAlley(game, X = {}) {
  const scene = game.scene, mouse = game.mouse, dir = game.director, app = game.app, SP = X.speed ?? 17, CAM = X.cam || {};
  const au = () => game.audio;
  const SET = buildAlleySet(game);
  const root = new THREE.Group(); root.name = 'alleyPlay'; root.visible = false; scene.add(root);
  const P = (x, z, r = 0) => ({ x: OX + x, z: OZ + z, r });

  // ================================================================== the route
  // out of the door, along the left-hand wall to the scaffold; flight 1 (+z), the north landing, flight 2 (-z), the south landing,
  // flight 3 (+z), the top deck, the gate, the roof, round to the plank, over the slot, B's terrace
  const XA = S.xa, XB = S.xb, NZ = S.fz1 + S.land / 2 + 1, SZ = (S.z0 + S.fz0) / 2 + 1;
  const pts = [P(40, A.door.z), P(XA, A.door.z, 9), P(XA, NZ, 4.6), P(XB, NZ, 4.6), P(XB, SZ, 4.6), P(XA, SZ, 4.6), P(XA, R.gz, 6), P(R.rx, R.gz, 9), P(R.rx, 268)];
  const m = {};
  const stair = (s, a, b, y0) => {      // the tread he is on (a little hop up onto the next as he reaches its nose)
    const t = (s - a) / (b - a) * 16;
    if (t < -0.3) return y0; if (t < 0) return y0 + RISE * smooth((t + 0.3) / 0.3); if (t >= 16) return y0 + S.lift;
    const i = Math.floor(t), f = t - i; return y0 + RISE * Math.min(16, i + 1 + (i < 15 ? smooth((f - 0.72) / 0.28) : 0));
  };
  const RING = 252.5, Y2 = A.roofL2.y, YB = A.roofB.y, PL0 = Y2 + 0.6, PL1 = Y2 + 3.2;      // (the plank: from the roof up over the parapet)
  const yFn = (s) => {
    if (m.f1a === undefined) return 0;
    if (s < m.f1b + 1) return stair(s, m.f1a, m.f1b, 0);
    if (s < m.f2a) return 45;
    if (s < m.f2b + 1) return stair(s, m.f2a, m.f2b, 45);
    if (s < m.f3a) return 90;
    if (s < m.f3b + 1) return stair(s, m.f3a, m.f3b, 90);
    if (s < m.p0 - 0.6) return Y2;
    if (s < m.p0) return lerp(Y2, PL0, smooth((s - m.p0 + 0.6) / 0.6));
    if (s < m.p1) return lerp(PL0, PL1, (s - m.p0) / (m.p1 - m.p0));
    if (s < m.land) return lerp(PL1, YB, smooth((s - m.p1) / (m.land - m.p1)));      // (over the slot: nothing under him - the slot's own test)
    return YB;
  };
  const PATH = new Path(pts, yFn);
  const sNear = (x, z, from = 0) => { let best = from, bd = 1e9; for (let i = Math.floor(from / 0.2); i < PATH.n; i++) { const d = (PATH.xs[i] - OX - x) ** 2 + (PATH.zs[i] - OZ - z) ** 2; if (d < bd) { bd = d; best = i * 0.2; } if (bd < 0.05 && d > 9) break; } return best; };
  m.f1a = sNear(XA, S.fz0); m.f1b = sNear(XA, S.fz1, m.f1a); m.f2a = sNear(XB, S.fz1, m.f1b); m.f2b = sNear(XB, S.fz0, m.f2a);
  m.f3a = sNear(XA, S.fz0, m.f2b); m.f3b = sNear(XA, S.fz1, m.f3a); m.gate = sNear(35, R.gz, m.f3b); m.roof = sNear(R.rx, R.gz + 12, m.gate);
  m.leap = sNear(R.rx, 168, m.roof); m.p0 = sNear(R.rx, R.p0, m.roof); m.p1 = sNear(R.rx, R.p1, m.p0); m.land = sNear(R.rx, R.land, m.p1); m.end = sNear(R.rx, 245, m.land);
  m.s2 = sNear(XB, S.fz0 - 3, m.f2a); m.s3 = sNear(XA, S.fz0 - 4, m.s2);
  const at = (x, z, from) => sNear(x, z, from);
  const _f = {}, _g = {};
  const W = (s, lat, out = new THREE.Vector3()) => { const f = PATH.at(s, _g); return out.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); };
  // the opening shot: out of the door (s 0 is in the doorway) to a skid, a look back, and away up the alley at a run
  const SKID = 16, ACC = 0.3, CD = 5.6, RUN0 = 4.0;
  const ratS = (t) => { if (t < 0.8) return SKID * smooth(t / 0.8); const u = t - RUN0; if (u <= 0) return SKID + 0.6 * smooth((t - 0.8) / 0.4); return SKID + 0.6 + (u < ACC ? SP * u * u / (2 * ACC) : SP * (u - ACC / 2)); };
  m.go = ratS(CD);

  // ================================================================== the chef (the pan in his fist)
  const BACK = 27;      // (on the street and the flights he is behind the lens: heard, and his pans come over it)
  const chef = new Chaser(game, 'chef', 1); chef.h.root.visible = false; chef.pan.visible = false; chef.back = BACK;
  const CF = { backT: BACK, T: 0, TG: 0.6, r0: new THREE.Vector3(), rG: new THREE.Vector3(), v: new THREE.Vector3(), grab: null, y2: 82, cEnd: 0 };
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3(), _sh = new THREE.Vector3(), _q = new THREE.Vector3(), _pole = new THREE.Vector3();
  const _pd = new THREE.Vector3(), _hs = new THREE.Vector3(), _hd = new THREE.Vector3(), _hv = new THREE.Vector3();
  /** the pan: its pan at pos, the handle pointing back at `toward` (as Chaser carries it) */
  const panAt = (pos, toward) => { chef.pan.position.copy(pos); const d = _pd.copy(toward).sub(pos).normalize(); chef.pan.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(clamp(d.y, -1, 1)), 'YZX'); };
  const shoulder = (h, side, out) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); return out.setFromMatrixPosition(a.sh.matrixWorld); };
  /** his right fist at H, the pan out beyond it (away from the shoulder) */
  const holdPan = (h, H, pole = null) => { shoulder(h, -1, _hs); const d = _hd.copy(_hs).sub(H).normalize(); panAt(_hv.copy(H).addScaledVector(d, -4.3), _hs); h.reach(-1, H, pole); };
  const setMode = (mode, script = null, post = null) => { chef.mode = mode; chef.script = script; chef.post = post; if (mode === 'chase') chef.h.root.rotation.set(0, chef.h.root.rotation.y, 0); };

  // ---- up the OUTSIDE of the scaffold: hand over hand on the outer standard at z ZC, his boots on the ledgers and braces, the pan
  // hooked in his apron strings (it comes out for the swing). CL.y: his feet. Each hand holds where it took hold while he rises; the
  // lower lets go and takes hold above the other. He pulls in surges, like a man, not a lift. (He faces +x, the scaffold: his right
  // hand is on the +z side.)
  const ZC = 136, XO = S.x0 + 0.6, CX = XO - 3.4;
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
      if (CL.g[i] <= CL.g[j] && CL.g[i] < CL.y + 22.5 && CL.t[j] >= 1 && !(CL.swing > 0 && i === 1)) { CL.from[i] = CL.g[i]; CL.to[i] = Math.min(CL.y + 29.5, Math.max(CL.g[j], CL.y + 21) + 6); CL.t[i] = 0; au()?.sfx('thunk', 0.15); }
    }
  };
  function climbScript(p, t) {
    const r = chef.h.root; r.position.set(OX + CX, OY + CL.y, OZ + ZC); r.rotation.set(0, PI / 2, 0);
    const s = Math.sin(CL.ph);
    // one knee high (that boot up on the next tube), the other leg driving him up; hips in to the scaffold, his chest back off it
    p.y = -0.8; p.lean = -0.1; p.bend = 0.2 + 0.08 * s; p.twist = 0.1 * s; p.turn = -0.2 * CL.look;
    p.lLp = 1.0 + 0.6 * s; p.lLk = 1.3 + 0.7 * s; p.lLa = 0.3; p.lRp = 1.0 - 0.6 * s; p.lRk = 1.3 - 0.7 * s; p.lRa = 0.3; p.lLs = 0.2; p.lRs = 0.16;
    p.headP = -0.35 - 0.3 * CL.look; p.headY = -0.5 * CL.look; p.brow = 1; p.eye = 1.15; p.mouth = 0.4 + 0.45 * Math.abs(Math.sin(t * 9)); p.gripL = 1; p.gripR = 1;
    p.aLp = 2.6; p.aRp = 2.4; p.aLe = 0.7; p.aRe = 0.8;
  }
  function climbPost(h) {
    h.reach(1, _w.set(OX + XO - 0.45, OY + CL.g[0], OZ + ZC - 0.45), _pole.set(OX + CX - 6, OY + CL.y + 14, OZ + ZC - 8));
    const r = h.root.position;
    if (CL.swing > 0) {      // the right hand off the tube, the pan out of his apron, back over his shoulder - and through the rail at him
      shoulder(h, -1, _sh); const k = CL.swing;
      const H = _h.set(_sh.x - 3, _sh.y + 7, _sh.z + 4).lerp(CL.sH, smooth((k - 0.4) / 0.6));
      if (k < 0.4) H.lerp(_v.set(_sh.x - 4, _sh.y - 8, _sh.z + 1), 1 - smooth(k / 0.4));
      holdPan(h, H, _pole.set(_sh.x - 6, _sh.y - 2, _sh.z + 6));
    } else {
      h.reach(-1, _w.set(OX + XO - 0.45, OY + CL.g[1], OZ + ZC + 0.45), _pole.set(OX + CX - 6, OY + CL.y + 12, OZ + ZC + 8));
      panAt(_v.set(r.x - 3.3, r.y + 12.5, r.z + 1.6), _w.set(r.x - 3.1, r.y + 18, r.z + 2.4));      // (hooked in the apron strings at his back)
    }
  }
  // ---- the dive after him off the plank: he throws himself forward, arms out, the hand coming for the rat (CF.grab: the lane it went
  // for); then down into the slot - where a washing line catches him
  const diveStart = (c) => {
    CF.T = 0; CF.TG = Math.max(0.35, (grab.sHit - c.s) / c.speed);
    const r0 = CF.r0.copy(chef.h.root.position), g = W(grab.sHit, 0, _v), f = PATH.at(grab.sHit, _f);
    const along = (g.x - r0.x) * f.fx + (g.z - r0.z) * f.fz, fw = Math.max(3, along - 22);
    CF.rG.set(r0.x + f.fx * fw, Math.max(r0.y + 1.5, g.y - 8.7), r0.z + f.fz * fw);
    const fall = Math.sqrt(2 * Math.max(10, CF.rG.y - (OY + R.line.y - 30.5)) / GRAV);      // (over the line by the time he is down to it)
    CF.v.set((OX + R.line.x - CF.rG.x) / fall, -2, (OZ + HZc - 1.2 - CF.rG.z) / fall);
    setMode('dive', diveScript, divePost); au()?.voice?.('chef', 'TI PRENDO!', 1.8);
  };
  function diveScript(p, t) {
    const T = CF.T, r = chef.h.root, f = PATH.at(m.p1, _f);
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
  const chefS = (t) => { if (t < 1.2) return -6; if (t < 1.75) return lerp(-6, 6, smooth((t - 1.2) / 0.55)); const u = t - 4.3; return u <= 0 ? 6 : 6 + (u < 0.4 ? 14 * u * u / 0.8 : 14 * (u - 0.2)); };
  CF.cEnd = chefS(CD);
  const ratAlley = (g, t) => {
    const s = ratS(t), f = PATH.at(s, _f); mouse.root.position.set(f.x, f.y, f.z);
    const back = t > 0.95 && t < RUN0 + 0.1;
    mouse.root.rotation.set(0, f.heading + (back ? 0.35 : 0), 0); mouse.setState(back ? 'idle' : 'run', 0.12); g.mparams.runRate = 22; mouse.lookBack = back ? 1 : 0; g.groundY = f.y;
  };
  // ---- the chase: in the runs he is on the route behind him; the vault from the outside of the scaffold onto the stair
  const chefPlace = (g, dt, heroS) => {
    chef.h.root.visible = true; chef.pan.visible = true;
    if (chef.mode === 'dive') CF.T += dt;
    if (chef.mode !== 'chase') { if (chef.mode === 'climb') climbStep(dt); chef.update(dt, heroS); return; }
    chef.back = damp(chef.back, CF.backT, 0.7, dt);
    chef.update(dt, heroS);
    const f = PATH.at(Math.max(0, chef.s), _f), r = chef.h.root.position;
    r.y += f.y + OY; chef.pan.position.y += f.y + OY;
    if (CL.vault >= 0) {      // over the handrail onto the stair behind him: from where he hung to where the chase has him
      CL.vault += dt / 0.45; const k = smooth(Math.min(1, CL.vault)), dx = r.x, dy = r.y, dz = r.z;
      r.lerpVectors(_v.set(OX + CX, OY + CL.y, OZ + ZC), _w.set(dx, dy, dz), k); r.y += 6 * Math.sin(PI * k); chef.pan.position.add(_w.set(r.x - dx, r.y - dy, r.z - dz));
      if (CL.vault >= 1) CL.vault = -1;
    }
    const cp = app.camera.position;
    if (Math.hypot(r.x - cp.x, r.z - cp.z) < 7.5 && Math.abs(r.y + 12 - cp.y) < 16) { chef.h.root.visible = false; chef.pan.visible = false; }      // (nobody swells in front of the lens)
  };

  // ================================================================== the threats (props in the look of the rest: VFACET)
  const mk = (o) => new Hazard({ lead: 70, linger: 20, slowScale: 1, marker: false, ...o });
  const hold = (mesh) => { mesh.visible = false; root.add(mesh); return mesh; };
  const place = (s, mesh) => { const f = PATH.at(s, _f), g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.heading; g.add(mesh); root.add(g); return g; };
  // a pot of geraniums knocked off the landing above: it comes down on his lane (the shadow says where)
  const pot = (s, from = 34) => {
    const h = mk({ type: 'pot', kind: 'lane', aim: 'player', lockAt: 1.0, tele: 1.15, zone: [1.6, 1.2], marker: true, markerSize: [2.2, 2.2], fail: 'squash', sHit: s, noTrail: true });
    h.mesh = hold(thing((b) => PR.basilPot(b, 0, -1.3, 0, 1.3, (s * 7) | 0)));
    h.anim = (tti) => {
      const mm = h.mesh, k = clamp(1 - tti / 1.0); mm.visible = tti < 1.0 && tti > -0.3 && !h.broke;
      const lane = h.lanes[0] ?? 0, p = W(h.sHit, lane * L.lane); mm.position.set(p.x, p.y + 1.3 + from * (1 - k * k), p.z); mm.rotation.set(tti * 3, 0, tti * 2);
      if (tti <= 0 && !h.broke) { h.broke = true; mm.visible = false; au()?.sfx('smash', 0.9); game.fx.dust(p.x, p.y, p.z, 8, 3, 0.5); game.fx.chunks(p.x, p.y + 0.5, p.z, 8, [0.62, 0.3, 0.16], 5, 0.35); }
    };
    h.onReset = () => { h.broke = false; };
    return h;
  };
  // his pan, flung up after him from below: over the lens, spinning, down onto his lane
  const slam = (s, line) => {
    const h = mk({ type: 'chefpan', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.5, 1.2], fail: 'squash', sHit: s, noTrail: true, marker: true, markerSize: [2.4, 2.4] });
    h.mesh = hold(thing((b) => PR.fryingPan(b, 0, 0, 0, { r: 1.6, color: 0x26262a, metal: 0.7, rough: 0.4 })));
    h.anim = (tti) => {
      const mm = h.mesh, Fl = 1.1; mm.visible = tti < Fl && tti > -0.25 && !h.slammed;
      if (tti < Fl && tti > 0) { const u = 1 - tti / Fl, lane = h.lanes[0] ?? 0, a = W(h.sHit - 34, 0, _v), b = W(h.sHit, lane * L.lane, _w); mm.position.set(lerp(a.x, b.x, u), lerp(a.y + 15, b.y + 0.4, u) + 9 * Math.sin(PI * u), lerp(a.z, b.z, u)); mm.rotation.set(0, tti * 14, 0.3); }
      if (tti < 1.15 && !h.yelled) { h.yelled = true; au()?.voice?.('chef', line, 1.5); }
      if (tti <= 0 && !h.slammed) { h.slammed = true; mm.visible = false; au()?.sfx('clang', 1.1); const p = W(h.sHit, (h.lanes[0] ?? 0) * L.lane); game.fx.dust(p.x, p.y, p.z, 6, 3, 0.5); }
    };
    h.onReset = () => { h.slammed = false; h.yelled = false; }; return h;
  };
  // something right across the way to jump: cement sacks, a stack of scaffold boards, a crate of roof tiles
  const low = (s, what) => {
    const h = mk({ type: 'al_' + what, kind: 'low', lanes: [-1, 0, 1], tele: 1.1, zone: [1.0, 1.2], fail: 'trip', sHit: s, h: 1.1 });
    place(s, thing((b) => {
      if (what === 'sacks') for (let k = -1; k <= 1; k++) { const c = [0xd6cdb4, 0xcfc4a6, 0xdcd4bc][k + 1]; b.fadd(FP.rock(1, 1, k * 3 + 5, 0.1), { pos: [k * 2.7, 0.62, 0.25 * k], rot: [0, 0.18 * k, 0], scale: [1.25, 0.62, 0.85], color: c, color2: 0xe8e0cc, rough: 0.95, tone: 0.18, pair: false }); b.fadd(FP.box(1.9, 0.05, 1.0), { pos: [k * 2.7, 1.25, 0.25 * k], rot: [0, 0.18 * k, 0], color: 0x2a5a9a, rough: 0.9, tone: 0.1 }); }
      else if (what === 'boards') for (let k = 0; k < 3; k++) b.fadd(FP.tbox(9.6, 0.42, 2.0, 0.03), { pos: [0.3 * (k - 1), 0.22 + k * 0.44, 0.25 * (k - 1)], rot: [0, 0.05 * (k - 1), 0], color: [0x9a7448, 0x8a6640, 0xa88052][k], rough: 0.85, tone: 0.2 });
      else { PR.crate(b, 0, 0, 0, { w: 8.4, h: 1.2, d: 3.0, color: 0x9a7448 }); for (let k = 0; k < 7; k++) b.fadd(FP.cyl(0.62, 0.62, 2.6, 6, true), { pos: [-3.4 + k * 1.13, 1.45, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.6], color: k % 2 ? 0xb5562f : 0xa84a2a, rough: 0.8, tone: 0.18 }); }
    }));
    return h;
  };
  // a sheet hung across the way at his height (a builder's dust sheet; washing on the rail): under it (slide)
  const sheet = (s, col = 0xf1ece2) => {
    const h = mk({ type: 'sheet', kind: 'high', lanes: [-1, 0, 1], tele: 1.1, zone: [1.4, 1.0], fail: 'bonk', sHit: s, h: 1.1 });
    const cloth = thing((b) => { const g = new THREE.PlaneGeometry(10.6, 4.6, 6, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.35 * Math.sin(x * 1.3) * (2.3 - y) / 4.6); } b.fadd(g, { pos: [0, -2.35, 0], color: col, color2: 0xffffff, rough: 0.9, tone: 0.1, pair: false }); }, VFACET_DS);
    const line = thing((b) => { b.fadd(FP.cyl(0.1, 0.1, 13, 3), { pos: [0, 6.0, 0], rot: [0, 0, PI / 2], color: 0x18161a }); for (const x of [-3.5, 0.4, 3.9]) b.fadd(FP.box(0.25, 0.7, 0.3), { pos: [x, 5.8, 0], color: 0xc8a070 }); });
    const g = place(s, line); cloth.position.y = 6.0; g.add(cloth);
    h.anim = () => { const t = game.playTime; cloth.rotation.x = 0.1 * Math.sin(t * 3.1 + s) + 0.05 * Math.sin(t * 7.3); };
    return h;
  };
  // his swing through the rail from where he hangs on the outside: the pan scythes across the stair at the rat's head (slide)
  const swing = (s) => {
    const h = mk({ type: 'chefswing', kind: 'high', lanes: [-1, 0, 1], tele: 1.15, zone: [1.3, 1.0], fail: 'bonk', sHit: s, h: 1.1 });
    h.anim = (tti) => {
      if (chef.mode !== 'climb') return;
      CL.look = smooth((2.4 - tti) / 1.2);
      if (tti < 1.3 && tti > -0.6) {
        CL.swing = clamp((1.3 - tti) / 1.3); const p = W(h.sHit + 0.8, 0.6 * L.lane, CL.sH); p.y += 3.2;
        shoulder(chef.h, -1, _sh); p.addScaledVector(_w.copy(_sh).sub(p).normalize(), 4.3);      // (where his fist is when the pan is on him)
        if (!h.yelled && tti < 1.15) { h.yelled = true; au()?.voice?.('chef', 'ECCOTI!', 1.8); const hp = chef.h.headPos(_v); game.say('ECCOTI!', hp.x, hp.y + 3, hp.z, { life: 1.1, size: 0.9, kind: 'shout' }); }
      }
      if (tti < 0.05 && !h.swished) { h.swished = true; au()?.sfx('swish', 1.2); au()?.sfx('clang', 0.6); }
      if (tti < -0.55) {      // missed: over the rail onto the stair, and after him
        CL.swing = 0; CL.on = false; setMode('chase'); chef.startChase(PATH, h.sHit - 4, 2.6, 0); chef.back = 11; CF.backT = 9; CL.vault = 0;
      }
    };
    h.onReset = () => { h.yelled = false; h.swished = false; };
    return h;
  };
  const HZ1 = [
    slam(at(XA, 44), 'TOPO!!!'), pot(at(XA, 62), 40),                                     // the street: the first pan; a pot off the landing above
    low(at(XA, 92, m.f1a), 'boards'), slam(at(XA, 124, m.f1a), 'MALEDETTO!'),             // flight 1
    sheet(at(XB, 118, m.f2a)), low(at(XB, 86, m.f2a), 'sacks'),                           // flight 2
  ];
  const HZ2 = [swing(at(XA, ZC - 1, m.f3a)), sheet(at(28, R.gz, m.f3b), 0x5a7aa0), low(at(R.rx, 160, m.gate), 'tiles')];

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
    CF.grab = W(grab.sHit, (grab.lanes[0] ?? 0) * L.lane, new THREE.Vector3()); CF.grab.y = mouse.root.position.y + 1;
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
  const alley = new CineClip(game, {
    name: 'alley', dur: CD, bars: true, held: 0.4, dof: 0.6, closeup: true,
    onEnter(g) {
      g.player.reset(0); mouse.override = null; mouse.root.visible = true; this.said = 0; this.bang = 0; this.cut = 0; this.tt = 0;
      CL.on = false; CL.vault = -1; setMode('staged', alleyScript, alleyPost); dir.cut();
    },
    onUpdate(g, c, t, dt) {
      ratAlley(g, t); this.tt = t;
      const ch = chef.h.root, s0 = chefS(t), f = PATH.at(Math.max(0, s0), _f);
      ch.position.set(f.x + (s0 < 0 ? f.fx * s0 : 0), OY, f.z); ch.rotation.set(0, f.heading, 0);
      ch.visible = t > 1.15; chef.pan.visible = t > 1.15; chef.update(dt, 0);
      if (t > 1.2 && !this.bang) { this.bang = 1; au()?.sfx('door', 1.3); au()?.sfx('crash', 0.5); dir.shake?.(0.15); }
      if (t > 1.85 && !this.said) { this.said = 1; au()?.voice?.('chef', ITA.replace('<br>', ' '), 1.9); const hp = chef.h.headPos(_v); g.ui.bubble(ITA, 0.5, 0.11, { life: 2.9, size: 0.8, kind: 'shout', tilt: -2 }); g.ui.bubble(HEB, 0.5, 0.21, { life: 2.9, size: 0.8, kind: 'shout', tilt: 0 }); }
      // the lens: low in the alley past the rat, at the door (the rant) - then the cut: the alley, the scaffold, the moon
      if (t < RUN0) { const k = smooth(t / RUN0); dir.free(OX + 13 + 3 * k, OY + 4 + 1.2 * k, OZ - 17 + 4 * k, OX + 32 - 1 * k, OY + 15 + 1 * k, OZ + 8, 56 - 4 * k, 0, 76); g.focusAt(OX + 35, OY + 16, OZ + 8); }
      else {
        if (!this.cut) { this.cut = 1; dir.cut(); }
        const k = smooth((t - RUN0) / (CD - RUN0)); dir.free(OX - 12 + 2 * k, OY + 9 + 3 * k, OZ - 24 + 8 * k, OX + 8, OY + 56 + 6 * k, OZ + 150, 70 - 4 * k, 0, 76); g.focusAt(mouse.root.position.x, OY + 3, mouse.root.position.z);
      }
    },
    onExit() { mouse.lookBack = 0; },
  });
  function alleyScript(p, tt, dt) {
    const t = alley.tt ?? 0;
    if (t < 1.75 || t > 4.3) { chef.phase += (dt || 1 / 60) * 10.5; HP.run(p, chef.phase, t < 1.75 ? 0.8 : 0.9); p.lean = 0.2; }
    else { HP.shout(p, tt, 1); p.lean = 0.14; p.bend = 0.18; p.aLp = 0.7; p.aLe = 1.3; p.headP = 0.15; p.mouth = 0.55 + 0.45 * Math.abs(Math.sin(tt * 11)); }
    p.brow = 1; p.eye = 1.25; p.gripR = 1;
  }
  function alleyPost(h, tt) {
    const t = alley.tt ?? 0, rant = t > 1.75 && t < 4.3, r = h.root.position, f = PATH.at(Math.max(0, chefS(t)), _f);
    shoulder(h, -1, _sh);
    const H = rant ? _w.set(_sh.x + f.fx * 1.5 - f.rx * 1.0, _sh.y + 8 + 0.6 * Math.sin(tt * 10), _sh.z + f.fz * 1.5 - f.rz * 1.0) : _w.set(_sh.x + f.fx * 3 - f.rx * 0.6, _sh.y + 3.5, _sh.z + f.fz * 3 - f.rz * 0.6);
    holdPan(h, H, _pole.set(r.x - f.rx * 8, r.y + 18, r.z - f.rz * 8));
  }
  const CK = { ...CAM, dist: 21, height: 12, lookY: 1.4, fovH: (CAM.fovH ?? 50) + 4 };
  const climb = new RunClip(game, {
    name: 'climb', path: PATH, speed: SP, s0: m.go, s1: m.s2, hazards: HZ1,
    camKeys: [{ s: m.go, ...CK }, { s: m.f1a, ...CK, height: CK.height + 2 }, { s: m.f1b - 6, ...CK, height: CK.height + 3, lookY: 3 }, { s: m.f2a + 6, ...CK, height: CK.height + 3, lookY: 3 }, { s: m.f2b - 8, ...CK, height: CK.height + 3, dist: CK.dist - 4 }, { s: m.s2, ...CK, height: CK.height + 4, dist: CK.dist - 7 }],
    onEnter(g, c) {
      CL.on = false; CL.vault = -1; setMode('chase');
      const fromDoor = c.s < m.go + 1; chef.startChase(PATH, fromDoor ? CF.cEnd : c.s - BACK, 0, fromDoor ? 0.5 : 0); chef.back = c.s - chef.s; CF.backT = BACK;
    },
  });
  // the chef gives up on the stairs: from the north landing he has taken hold of the outer standard and goes straight up the outside
  const CU = 3.0;
  const chefup = new CineClip(game, {
    name: 'chefup', dur: CU, bars: true, held: 0.6, dof: 0.5,
    onEnter(g) { climbStart(58, 13); this.said = 0; g.player.reset(0); dir.cut(); },
    onUpdate(g, c, t, dt) {
      climbStep(dt); chef.h.root.visible = true; chef.pan.visible = true; chef.update(dt, 0);
      const s = lerp(m.s2, m.s3, smooth(clamp(t / 1.7))), f = PATH.at(s, _f); mouse.root.position.set(f.x, f.y, f.z); g.groundY = f.y;
      const look = t > 1.7 && t < CU - 0.1; mouse.root.rotation.set(0, f.heading + (look ? 0.4 : 0), 0); mouse.setState(look ? 'idle' : 'run', 0.12); g.mparams.runRate = 16; mouse.lookBack = look ? -1 : 0;
      if (t > 0.6 && !this.said) { this.said = 1; au()?.voice?.('chef', 'TI PRENDO!', 1.8); const hp = chef.h.headPos(_v); g.say('TI PRENDO!', hp.x, hp.y + 4, hp.z, { life: 1.8, size: 1.0, kind: 'shout', lead: true }); g.say('!אני אתפוס אותך', hp.x, hp.y - 2, hp.z, { life: 1.8, size: 0.8, kind: 'shout', lead: true, tilt: 0 }); }
      // the lens: out over the alley, low, looking up the outside of the scaffold at him going up it - the rat high up beyond
      // (inside the scaffold, under the last flight: down through the tubes at his face coming up, the alley's floor far below)
      const k = smooth(t / CU), cy = OY + CL.y; CL.look = smooth((t - 0.3) / 0.5) * 0.8;
      dir.free(OX + 24 + 1 * k, cy + 31 - 3 * k, OZ + ZC - 23 + 3 * k, OX + CX + 1, cy + 17, OZ + ZC, 60 - 4 * k, 0, 76); g.focusAt(OX + CX + 1, cy + 21, OZ + ZC);
    },
    onExit() { CF.y2 = CL.y; mouse.lookBack = 0; },
  });
  const climb2 = new RunClip(game, {
    name: 'climb2', path: PATH, speed: SP, s0: m.s3, s1: m.leap, hazards: HZ2,
    camKeys: [{ s: m.s3, ...CK, height: CK.height + 2, lookY: 3 }, { s: m.f3b - 10, ...CK, height: CK.height + 3, lookY: 4 }, { s: m.gate, ...CK, height: CK.height + 1 }, { s: m.leap, ...CK, height: CK.height + 3 }],
    onEnter(g, c) {      // (a retry a couple of seconds before what got him: where the chef would be by then)
      const sw = HZ2[0].sHit;
      if (c.s > sw - 3) { CL.on = false; CL.vault = -1; setMode('chase'); chef.startChase(PATH, c.s - 9, 3.95, 0); chef.back = 9; CF.backT = 9; }
      else climbStart(c.s < m.s3 + 1 ? CF.y2 : clamp(114 - (sw - c.s) / SP * 6, CF.y2, 114), 8, 114);
      dir.cut();
    },
  });
  const leap = new RunClip(game, {
    name: 'leap', path: PATH, speed: SP, s0: m.leap, s1: m.end, hazards: [gap, grab], noArrow: true,
    camKeys: [{ s: m.leap, ...CK, height: CK.height + 3 }, { s: m.p0 - 4, ...CK, dist: CK.dist + 6, height: CK.height + 9, yaw: -0.35, fovH: CK.fovH + 4 }, { s: m.p1 + 3, ...CK, dist: CK.dist + 9, height: CK.height + 6, yaw: -0.6, fovH: CK.fovH + 8 }, { s: m.land + 4, ...CK, dist: CK.dist + 5, height: CK.height + 5, yaw: -0.4 }, { s: m.end, ...CK, dist: CK.dist + 2, height: CK.height + 4, yaw: -0.2 }],
    onEnter(g, c) {
      CL.on = false; CL.vault = -1; setMode('chase'); chef.startChase(PATH, c.s - 6, 2.6, 0); chef.back = 6; CF.backT = 4; GJ.took = false;      // (on the roof he is right on him: the leap is his too)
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
      const u = Math.min(t, 0.5), f = PATH.at(m.end + SP * (u - u * u), _f); mouse.root.position.set(f.x, f.y, f.z); g.groundY = f.y;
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
  const clips = [alley, climb, chefup, climb2, leap, cheer];
  const owns = (c) => clips.includes(c);
  const update = (g, dt) => {
    const c = g.clip; if (!owns(c)) { leave(); return; }
    enter();
    SET.update(dt, app.camera);
    if (c.type === 'run') chefPlace(g, dt, c.s);
    if (c !== cheer) cheerRats(dt, c === leap ? 0.6 : 0.25, g.playTime);
  };
  const reset = () => { leave(); peek(false); CL.on = false; CL.vault = -1; GJ.took = false; setMode('chase'); for (const h of hazards) h.onReset?.(); };
  return { clips, hazards, update, reset, owns, marks: m, set: SET, chef, path: PATH };
}
