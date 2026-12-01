// THE CHEF'S PANIC (the owner on the last sample: "he looks like a boss again ... he must behave like a real person, with the
// chaos and randomness of human behaviour, and REALLY throw what he throws"). So on the table he is not an enemy with a
// pattern: he is a big man terrified of a rat. He double-takes, screams, LEAPS back and away from the table, backpedals
// along it flailing - and what threatens the rat are the side-effects of that, at irregular moments:
//   'fright'  what he was cooking with flies out of his hand as he leaps (nobody aimed it)
//   'grab'    he snatches the nearest thing off the table's edge and heaves it, badly: a high wild lob
//   'bump'    he staggers into the table: his hand comes down on its edge and sends a salami / rolling pin skidding out
//             across the runway (low and across: jump)
//   'crash'   backing up he runs into a cook carrying a pot: the lid flies off onto the table
// REAL THROWS: every thing is its own prop lying in the world (never a mesh switched on in his fist). His hand goes to it
// (two-bone IK), closes on it, carries it (the prop copies the hand's transform), winds up, and at the release frame the
// prop is handed to its hazard (Toss), which flies it on a true parabola from exactly where the hand let go, in the
// direction the hand was moving, spinning - then it lands and does what such a thing does (hazards.js). The arm follows through.
// Everything is a function of where the rat is (tau = seconds since he landed on the table; tti = seconds until he reaches a
// thing's mark) and of a script rolled once per run (game.rng), so rewinds and check-points replay the same panic.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, noise1, TAU } from '../engine/util.js';
import { ThrowHazard, THROWN, TS, LAND } from './hazards.js';
import { lookAt } from './actors.js';
import { speak } from './storypart2.js';
const { C } = PR;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _c = V(), _d = V(), _dh = V(), _sh = V(), _free = V(), _lat = V(), _to = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _f = {};
const UP = V(0, 1, 0);
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const sp = (x, k) => (x / k > 30 ? x : k * Math.log(1 + Math.exp(x / k)));      // a soft max(0, x)
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };

export const REL = 1.0;                 // a thing leaves the hand (or the table's edge) this long before the rat reaches its mark: the cause is seen a full second ahead
const T_REACH = 1.72, T_GRIP = 1.46, T_WIND = 1.3, T_FOLLOW = 0.74, T_BACK = 0.5, SW = 1.6;      // (SW: the arc of the swing, radians: the hand passes the release point at about the speed the thing leaves with)      // the grab-and-heave, in tti
// how each thing sits in a hand (hand space: palm +z, fingers -y), and how it lies on the table
const GRIP = { pan: [0, 0, -1.3], lid: [1.2, 0, 0], colander: [1.2, 0, 0] }, GRIPQ = {};
const REST_Y = { tin: 1.05, mill: 0, colander: 0.05, salami: 0.5, pin: 0.5, lid: 0.12, ladle: 0 };
const KINDS = { fright: ['ladle', 'mill'], grab: ['tin', 'colander', 'mill'], bump: ['salami', 'pin'], crash: ['lid'] };

// ------------------------------------------------------------------------------------------------ a thing really thrown
// Until it is let go the prop is the performance's (lying on the table, or in a hand); from the release frame it is a
// ThrowHazard that flies from exactly where it was: 'lob' = a parabola (apex `arc` above the chord: he throws too high),
// tumbling; 'skid' = shoved along the table top, spinning to rest across the lanes.
export class Toss extends ThrowHazard {
  constructor(game, o) { super(game, { lockAt: REL, lowTele: REL, slowScale: 0.6, markerSize: [3.4, 4.6], lead: 90, ...o }); this.mode = 'lob'; this.arc = 6; this.rest = V(); this.spin = 1; }
  /** where it will come down if it were let go for these lanes (out), and the launch direction from `from` (dir, unit) */
  aimAt(clip, lanes, from, out, dir) {
    const f = clip.path.at(this.sHit, _f), n = lanes.length || 1; let lat = 0; for (const l of lanes) lat += l; lat = lat / n * L.lane; if (n === 2) lat += Math.sign(lat) * 0.3;
    const ah = (this.def.ahead ?? 0) * TS.k, Tf = this.rel - LAND;
    out.set(f.x + f.rx * lat + f.fx * ah, f.y + this.def.r * TS.k, f.z + f.rz * lat + f.fz * ah);
    if (dir) dir.set((out.x - from.x) / Tf, (out.y - from.y) / Tf + 4 * this.arc / Tf, (out.z - from.z) / Tf).normalize();
    return out;
  }
  onLock(game, clip) {
    const f = clip.path.at(this.sHit, _f), n = this.lanes.length; let lat = 0; for (const l of this.lanes) lat += l; lat = lat / n * L.lane; if (n === 2) lat += Math.sign(lat) * 0.3;
    this.to.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); this.fw.set(f.fx, 0, f.fz); this.yaw = f.heading;
    this.from.copy(this.source()); this.side.copy(this.to).sub(this.from); this.along = this.side.x * f.fx + this.side.z * f.fz; this.side.addScaledVector(this.fw, -this.along).setY(0);
    this.mesh.visible = true; this.landed = false; this.q0 = this.mesh.rotation.y;
    if (this.mode === 'skid') { game.audio?.sfx('clatter'); game.audio?.sfx('thud', 0.7); game.director.shake(0.14); } else { game.audio?.sfx(this.mode === 'pop' ? 'pot' : 'throw'); game.audio?.sfx('whoosh'); }
  }
  /** in the air (or sliding): tti from REL down to LAND */
  fly(tti, m) {
    const I = this.def, Tf = this.rel - LAND, u = clamp((this.rel - tti) / Tf), ah = (I.ahead ?? 0) * TS.k, to = this.to, fw = this.fw, fr = this.from;
    const lx = to.x + fw.x * ah, lz = to.z + fw.z * ah, ly = to.y + I.r * TS.k;
    if (this.mode === 'skid') {
      // shoved: it shoots out from under his hand, slows, and spins round to lie across the runway
      const e = ease.outCubic(u), hop = Math.sin(Math.PI * clamp(u / 0.35));
      m.position.set(lerp(fr.x, lx, e), lerp(fr.y, ly, e) + 0.9 * hop, lerp(fr.z, lz, e));
      m.rotation.set(0.25 * hop, this.yaw - (1 - e) * (Math.PI / 2 + TAU), 0);
      return;
    }
    // thrown: constant drift, a true parabola, end over end - squared up as it comes down
    m.position.set(lerp(fr.x, lx, u), lerp(fr.y, ly, u) + 4 * this.arc * u * (1 - u), lerp(fr.z, lz, u));
    const k = 1 - u; m.rotation.set(I.act === 'coin' ? 0.4 * u + 2.2 * k : 0.6 * Math.sin(u * 7) * k, this.yaw + k * (I.act === 'coin' ? 14 : 3.1) * this.spin, k * TAU * Math.max(1, I.tumble) * 1.25 * this.spin);
  }
}

// ------------------------------------------------------------------------------------------------ the panic
export function buildPanic(game, X) {
  const { chef, PT, SP, T, X_LAND, X_SHOCK, XC, ZC, POT, END_T, crowd, quietCrowd } = X;
  const h = chef.h, mouse = game.mouse, dir = game.director, scene = game.scene;
  const TAU0 = (X_SHOCK - X_LAND) / SP, xOf = (s) => X_SHOCK + s;      // (tau at the table clip's start)
  const XSTOP = 50, EDGE = L.A.z1;
  for (const k in THROWN) GRIPQ[k] = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(GRIP[k] || [0, 0, 0])));
  const ARM = (hm) => (hm.UP + hm.FORE + 1.6 * (hm.opt.handScale || 1)) * hm.opt.scale;

  // ---- the script of this run (rolled in reroll): which accidents, with what, his stumbles, his noise
  const RUN = { seed: 3.1, trips: [], hunt: 'MALEDETTO!', scream: 'TOPO!!!', oops: 'OPS!', pick: '', crash: false };
  const SBASE = [19, 38.5, 58], GAP = REL * SP + 1.3;
  const SL = SBASE.map((s, i) => ({ i, kind: i === 0 ? 'fright' : i === 1 ? 'grab' : 'bump', side: i === 0 ? 1 : -1, tti: 99, rest: V(), restYaw: 0, held: false, hz: null }));
  for (const S of SL) { S.hz = new Toss(game, { sHit: SBASE[S.i], items: ['ladle'], source: () => S.hz.mesh.position }); S.hz.slot = S; }
  const hazards = SL.map((S) => S.hz);

  // ---- where he is: a man's length and more ahead of the rat (beside the lens' line: any nearer and he is out of the
  // picture), backing off along the table; he hitches where he stumbles or grabs, and the end of the table stops him
  const gap0 = (xr) => 11 + 6.5 * smooth((xr + 31) / 22);
  const gap = (xr) => { let g = gap0(xr); for (const tr of RUN.trips) g -= tr.a * bump(xr, tr.x - 7, tr.x + 2, 6, 7); return g; };
  const clampX = (free) => XSTOP - sp(XSTOP - (XC + sp(free - XC, 3)), 2.2);
  const chefX = (xr) => clampX(xr + gap(xr)), envX = (xr) => clampX(xr + gap0(xr));
  const lean = V(XC, 0, ZC);                 // where the lens leans to (the smooth envelope, not his stumbles: the lanes must not shake)

  // ---- the cook he backs into (only in the runs whose script has a 'crash'): coming up the aisle with a pot in his arms,
  // eyes on the pot. The chef's back takes him full on: he sits down hard, hugging the pot - and its lid is off and away.
  const ck = game.cast.cookB(); scene.add(ck.root); ck.root.visible = false;
  const potM = mesh((b) => PR.pot(b, 0, 0, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9, inside: 0x9c2a14 })); ck.hold(-1, potM, [0, -2.4, 2.2], [0, 0, 0]);
  const CK = { said: false, cx: 0 };
  const cookAct = (S, g, dt, t, u) => {
    const p = ck.pose, r = ck.root, tti = S.tti, hz = S.hz;
    const hit = clamp((REL + 0.04 - tti) / 0.4), e = ease.outCubic(hit), walk = Math.max(0, tti - REL - 0.04), x = CK.cx + 5.5 * Math.min(walk, 4) + 2.6 * e, sag = smooth((hit - 0.5) / 0.5);
    r.position.set(x, 0, EDGE + 3.0 + 0.3 * e); r.visible = u > 0.5 && mouse.root.position.x < x - 4;      // (gone as the rat comes abreast: nobody, and no pot, swells at the side of the lens) r.rotation.set(0, -Math.PI / 2 - (Math.PI / 2) * e, 0);      // (he keeps close along the table: seen past the chef; the blow turns him onto it)
    HP.stand(p, t); if (walk > 0) HP.walk(p, x * TAU / 9, 0.85 * clamp(walk * 5), 0);
    p.aRp = 1.05; p.aRe = 1.25; p.aRa = 0.15; p.aLp = 1.0; p.aLe = 1.3; p.aLa = 0.15; p.headP += 0.32; p.lookY = -0.4; p.gripL = p.gripR = 1;      // arms round the pot, eyes on it
    const see = bump(tti, REL - 0.05, REL + 0.4, 0.08, 0.16);                    // he looks up: too late
    if (see > 0.01) { p.headP -= 0.5 * see; p.lookY = 0.2; p.eye = lerp(p.eye, 1.65, see); p.brow = -0.8 * see; p.mouth = 0.9 * see; p.lean -= 0.2 * see; p.bend -= 0.1 * see; }
    if (hit > 0) {
      // thrown across the table's edge on top of his pot (its lid is off and away); a foot comes off the floor; then he hangs there, staring after the rat
      p.bend += 0.5 * e - 0.12 * sag; p.lean += 0.14 * e; p.y -= 1.3 * e; p.aRp = lerp(p.aRp, 1.0, e); p.aLp = lerp(p.aLp, 1.05, e); p.aRe = lerp(p.aRe, 1.35, e); p.aLe = lerp(p.aLe, 1.4, e);      // (the pot comes down on the table's edge, no further: the runway stays clear)
      p.lRp -= 0.7 * Math.sin(Math.PI * hit); p.lRk += 0.9 * Math.sin(Math.PI * hit); p.lLk += 0.25 * e; p.headP -= 0.55 * e; p.eye = 1.7; p.brow = -0.9; p.mouth = 1.1 - 0.5 * sag; lookAt(ck, mouse.root.position, 0.7 * sag);
    }
    ck.apply(dt);
    if (!hz.locked) { potM.updateWorldMatrix(true, false); _a.setFromMatrixPosition(potM.matrixWorld); hz.mesh.visible = r.visible; hz.mesh.position.set(_a.x, _a.y + 2.8, _a.z); hz.mesh.rotation.set(0, 0, 0); }
    if (g.state === 'play' && !CK.said && tti < REL + 0.02 && tti > REL - 0.3) { CK.said = true; speak(g, ck, 'cook', RUN.oops, 0.75); g.audio?.sfx('thud'); g.audio?.sfx('plates', 0.6); dir.shake(0.2); g.fx.stars(r.position.x, 20, r.position.z, 5); }
    if (tti > REL + 0.4) CK.said = false;
  };

  // ---- per frame
  const CS = { ph: 0, x: XC, said: 0 }, DBG = !!game.app.params?.has('chefdbg');
  const LEGK = ['lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa'], _pr = {}; HP.stand(_pr, 0);
  const n1 = (t, k) => noise1(t + RUN.seed * (k + 1) * 7.3);
  /** the prop of a slot in a hand: it copies the hand's transform (so it is carried, and leaves from exactly there) */
  const carry = (m, hm, side, item) => {
    const a = hm.j.arms[side > 0 ? 0 : 1], hs = hm.opt.handScale || 1; a.hand.updateWorldMatrix(true, false);
    m.position.set(0, -1.6 + 0.1 / hs, 0.5 + 0.05 / hs).applyMatrix4(a.hand.matrixWorld); a.hand.getWorldQuaternion(m.quaternion); m.quaternion.multiply(GRIPQ[item]);
  };
  /**
   * The arm of a heave, after the body is posed (IK): the hand goes to the thing, closes on it, drops back behind the hip
   * (anticipation), scoops forward and UP - the thing goes at REL, in the direction the hand is travelling - and carries
   * on up over the shoulder before it comes back. Returns true while the thing is in the hand.
   */
  const SR = (T_WIND - REL) / (T_WIND - T_FOLLOW), GR = smooth(SR), _ln = [0], CLIP = { path: PT };
  const heave = (S, hm, tti) => {
    const side = S.side, hz = S.hz, grab = S.kind === 'grab', t0 = grab ? T_REACH : T_WIND + 0.12;
    hm.ikOff(side);
    if (tti > t0 || tti < T_BACK) return !hz.locked && !grab && tti > REL;
    hm.handPos(side, _free);
    const a = hm.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); _sh.setFromMatrixPosition(a.sh.matrixWorld);
    const A = ARM(hm) * 0.96;
    if (hz.locked) { _to.copy(hz.to); _to.y += hz.def.r * TS.k; _d.set((_to.x - hz.from.x), (_to.y - hz.from.y) + 4 * hz.arc, (_to.z - hz.from.z)).normalize(); }
    else { _ln[0] = game.player.lane; hz.aimAt(CLIP, _ln, _sh, _to, _d); }
    _dh.set(_d.x, 0, _d.z).normalize(); _lat.set(-_dh.z, 0, _dh.x).multiplyScalar(side);      // (out from the body on the arm's own side)
    const el = Math.asin(clamp(_d.y, -1, 1)), thR = el - Math.PI / 2;                             // the scoop passes the release point travelling along _d
    const at = (th, rho, out) => out.copy(_sh).addScaledVector(_dh, Math.cos(th) * rho * A).addScaledVector(UP, Math.sin(th) * rho * A).addScaledVector(_lat, 0.16 * A);
    let held = tti > REL;
    if (tti > T_GRIP) { const k = ease.inOutCubic((T_REACH - tti) / (T_REACH - T_GRIP)); _a.lerpVectors(_free, S.rest, k); _a.y += 2.2 * Math.sin(Math.PI * k) + 0.9 * k; held = false; }      // down onto it, from above
    else if (tti > T_WIND) { const k = grab ? smooth((T_GRIP - tti) / (T_GRIP - T_WIND)) : smooth((t0 - tti) / (t0 - T_WIND)), w = at(thR - GR * SW, 0.72, _b); if (grab) { _a.copy(S.rest); _a.y += 0.9; _a.lerp(w, k); } else _a.lerpVectors(_free, w, k); }
    else if (tti > T_FOLLOW) {
      // one swing from the wind-up through the release and on up: it is fastest as the thing goes
      const s = (T_WIND - tti) / (T_WIND - T_FOLLOW), g = smooth(s);
      at(thR + (g - GR) * SW, lerp(0.72, 0.98, smooth(s / SR)) - 0.1 * smooth((s - SR) / (1 - SR)), _a);
    } else { const k = smooth((T_FOLLOW - tti) / (T_FOLLOW - T_BACK)); at(thR + (1 - GR) * SW, 0.88, _b); _a.lerpVectors(_b, _free, k); }
    _c.copy(_sh).addScaledVector(_lat, 7).addScaledVector(_dh, -5); _c.y -= 4;      // the elbow: out and back
    hm.reach(side, _a, _c);
    return held && !hz.locked;
  };
  /** the body of a heave (before apply): leaning in for the thing, coiling away from the throw, uncoiling into it */
  const heaveBody = (S, p, tti) => {
    const s = -S.side, grab = S.kind === 'grab';      // s = +1: the right arm
    const rk = grab ? bump(tti, T_GRIP - 0.06, T_REACH, 0.12, 0.1) : 0, coil = bump(tti, REL + 0.06, T_GRIP, 0.1, 0.12), go = bump(tti, T_FOLLOW - 0.1, REL + 0.08, 0.1, 0.07);
    p.bend += 0.42 * rk + 0.16 * coil - 0.14 * go; p.side += s * 0.26 * rk; p.twist += s * (-0.3 * rk - 0.42 * coil + 0.5 * go); p.y -= 0.7 * rk + 0.9 * coil - 0.7 * go; p.lean += 0.1 * rk - 0.12 * go;
    p.headP += 0.25 * rk; p.lookY -= 0.4 * rk;                                // his eyes go to the thing as he grabs it ... and straight back to the rat
    if (coil + go > 0.01) { const o = S.side > 0 ? 'aR' : 'aL', k = clamp(coil + go); p[o + 'p'] = lerp(p[o + 'p'], 1.2 - 1.0 * go, k); p[o + 'a'] = lerp(p[o + 'a'], 0.9, k); p[o + 'e'] = lerp(p[o + 'e'], 0.7, k); }      // the other arm balances him
    p.mouth = lerp(p.mouth, 0.15, coil); p.brow = lerp(p.brow, 0.4, coil); if (go > 0.2) { p.mouth = 1.15; p.eye = 1.5; }
    return rk;
  };

  /** every frame while the rat is on the way / on the table. t: the film's clock, u: seconds since he landed (tau), xr: the rat's x */
  const perform = (g, dt, t, u, xr) => {
    const p = h.pose, r = h.root, mp = mouse.root.position, s = xr - X_SHOCK;
    chef.mode = 'cine'; chef.script = null; if (chef.holding) chef.show(null); if (h.gripHold) h.gripHold.gripL = h.gripHold.gripR = 0;
    for (const S of SL) S.tti = (S.hz.sHit - s) / SP;
    HP.stand(p, t);
    let x = XC, z = ZC, y = 0, yawWant = Math.PI, stir = 1; const S0 = SL[0];
    // at work: stirring the pot in front of him, the free hand calling the order
    const bark = smooth(Math.sin(t * 0.8) * 3 - 1.5);
    p.bend = 0.18; p.headP += 0.25; p.lookY = -0.3; p.aRp = 0.4 + 0.8 * bark + 0.2 * Math.sin(t * 11) * bark; p.aRe = 0.6 + 0.5 * bark; p.aRa = 0.3; HP.shout(p, t, 0.7 * bark);
    p.gripL = 1; p.gripR = 0.25;
    if (u > -0.2) {
      const glance = bump(u, 0.02, 0.26, 0.06, 0.08), snap = smooth((u - 0.42) / 0.06), scream = bump(u, 0.6, 1.0, 0.05, 0.2), panic = smooth((u - 0.75) / 0.25);
      if (glance > 0.01) { lookAt(h, mp, 0.8 * glance); p.headP -= 0.2 * glance; }
      if (snap > 0) {
        // THE DOUBLE-TAKE: the head whips round, he jolts up off his heels, eyes like plates, the hands fly up (the ladle with them)
        stir = 1 - snap; lookAt(h, mp, snap); const jolt = Math.exp(-Math.max(0, u - 0.42) * 6) * snap;
        p.y += 1.8 * jolt; p.lean -= 0.18 * snap; p.eye = lerp(p.eye, 1.75, snap); p.brow = lerp(p.brow, -0.9, snap); p.mouth = lerp(p.mouth, 0.35, snap); p.bend -= 0.1 * snap;
        p.aRp = lerp(p.aRp, 1.6, snap); p.aRe = lerp(p.aRe, 1.6, snap); p.aRa = lerp(p.aRa, 0.7, snap); p.aLp = lerp(p.aLp, 1.1, snap); p.aLe = lerp(p.aLe, 1.7, snap); p.aLa = lerp(p.aLa, 0.5, snap);
      }
      if (scream > 0.01) { p.mouth = lerp(p.mouth, 1.25, scream); p.headP -= 0.25 * scream; p.y += 0.6 * scream; p.aRp = lerp(p.aRp, 2.5, scream); p.aRe = lerp(p.aRe, 1.1, scream); p.aLp = lerp(p.aLp, 1.5, scream); p.headR += 0.1 * Math.sin(t * 30) * scream; }
      if (panic > 0) {
        // PANIC. Where: backing off along the table ahead of the rat; the leap takes him away from the table, a grab or a
        // stagger brings him back against it
        x = chefX(xr); lean.set(envX(xr), 0, ZC + 0.8);
        const leap = bump(u, 0.84, 1.2, 0.16, 0.2), air = Math.sin(Math.PI * clamp((u - 0.86) / 0.4));
        let zo = 0.8 * panic + 2.6 * smooth((u - 0.86) / 0.3) * (1 - smooth((u - 1.5) / 0.9)) + 0.9 * n1(u * 0.55, 1) * smooth((u - 1.6) / 0.5);
        for (const S of SL) if (S.kind === 'grab') zo -= 2.3 * bump(S.tti, T_GRIP - 0.25, T_REACH + 0.1, 0.2, 0.25) * (zo > 0 ? 1 : 0.5); else if (S.kind === 'bump') zo -= 3.2 * bump(S.tti, REL - 0.25, REL + 0.18, 0.2, 0.14); else if (S.kind === 'crash') zo += 2.4 * bump(S.tti, REL + 0.12, REL + 1.0, 0.3, 0.14) - 1.6 * bump(S.tti, REL - 0.14, REL + 0.08, 0.1, 0.1) + 3.6 * bump(S.tti, REL - 1.0, REL - 0.14, 0.16, 0.35);      // (out round the cook's pot ... into him ... and off him on the aisle side, never through him)
        const endK = smooth((u - (TAU0 + END_T / SP) + 0.5) / 0.4); zo = lerp(zo, 0.8, endK);      // (the end of the table: where the bowl is waiting for his elbow)
        zo = -1.0 + sp(zo + 1.0, 0.3); z = ZC + zo; y = 1.9 * air;      // (his belly stops at the table's edge)
        yawWant = Math.atan2(mp.x - x, mp.z - z) + 0.3 * n1(u * 0.8, 2) * (1 - endK);
        // legs: scrabbling backwards, feet wide; the stride is the ground he really covers
        const dx = x - CS.x, dz = z - (CS.z ?? z), dd = Math.hypot(dx, dz); CS.ph -= dd * TAU / 17;
        const run = dt > 1e-5 ? clamp(dd / dt / 15) : 0;
        HP.run(_pr, CS.ph, 0.7 * run); const lk = panic * clamp(run * 3) * (1 - air); for (const k of LEGK) p[k] = lerp(p[k], _pr[k], lk);
        p.y += (-0.5 + 0.55 * Math.abs(Math.sin(CS.ph))) * lk; p.lLs += 0.12 * panic; p.lRs += 0.1 * panic;
        // ... and where he cannot get away (the end of the table), the dance: knees snatched up in turn, off the floor it is on
        const dance = panic * (1 - clamp(run * 3)) * (1 - air), dp = u * 21 + 2 * n1(u * 1.3, 13), kl = Math.max(0, Math.sin(dp)) ** 2 * dance, kr = Math.max(0, -Math.sin(dp)) ** 2 * dance;
        p.lLp += 1.0 * kl; p.lLk += 1.5 * kl; p.lRp += 0.9 * kr; p.lRk += 1.4 * kr; p.y += 0.7 * (kl + kr); p.tilt += 0.12 * (kl - kr);
        if (air > 0) { p.lLp = lerp(p.lLp, 0.9, air); p.lLk = lerp(p.lLk, 1.5, air); p.lRp = lerp(p.lRp, 0.5, air); p.lRk = lerp(p.lRk, 1.1, air); p.y += 0.4 * air; }      // both feet off the floor
        // the trunk: thrown back away from the thing, the weight never settled (slow noise, not a loop)
        const sway = n1(u * 1.1, 3), sway2 = n1(u * 1.7, 4);
        p.lean -= 0.08 * panic + 0.14 * leap; p.bend += 0.04 - 0.1 * leap + 0.08 * sway2; p.tilt += 0.1 * sway * panic; p.side += 0.12 * sway2 * panic; p.twist += 0.22 * sway * panic;
        // the arms: never the same, never in time. Each has its own restless clock - flung up between him and the thing,
        // then out wide to catch his balance - and they change places without warning (noise, not a loop)
        const fl = panic * (1 - scream), ja = n1(u * 2.9, 6), jb = n1(u * 2.3 + 0.5, 7), jc = n1(u * 3.7, 8), jd = n1(u * 3.3 + 0.2, 14);
        const hiR = smooth(ja * 1.6 + 0.3), hiL = smooth(jb * 1.6 + 0.2);      // 0 = out and low, 1 = flung up
        p.aRp = lerp(p.aRp, lerp(0.7, 2.7, hiR) + 0.3 * jc, fl); p.aRa = lerp(p.aRa, lerp(1.25, 0.55, hiR) + 0.25 * jd, fl); p.aRe = lerp(p.aRe, lerp(0.45, 1.5, 0.5 + 0.5 * jc), fl); p.aRt = 0.4 * jd * fl;
        p.aLp = lerp(p.aLp, lerp(0.9, 2.6, hiL) + 0.3 * jd, fl); p.aLa = lerp(p.aLa, lerp(1.3, 0.5, hiL) + 0.25 * jc, fl); p.aLe = lerp(p.aLe, lerp(0.4, 1.7, 0.5 + 0.5 * jd), fl); p.aLt = -0.4 * jc * fl;
        p.twist += 0.12 * (hiR - hiL) * fl; p.side += 0.06 * (hiL - hiR) * fl;      // (the shoulders go with them)
        // the head: on the rat - and snatched glances behind him at where he is going (eyes first)
        const back = smooth((n1(u * 0.9, 9) - 0.3) / 0.2) * panic * (1 - endK);
        lookAt(h, mp, 0.85 * panic * (1 - 0.7 * back)); p.headY += 1.0 * back * Math.sign(n1(u * 0.2, 10) + 0.3); p.lookX = 0.5 * n1(u * 2.2, 11);
        p.mouth = Math.max(p.mouth, 0.55 + 0.45 * Math.abs(n1(u * 5, 12))); p.eye = 1.6; p.brow = -0.8 + 0.2 * jb; p.headR += 0.08 * jc;
        p.gripL = p.gripR = 0.2 + 0.2 * Math.abs(ja);      // open, splayed hands
        // the end of the table: nowhere left to go - he twists away, his elbow swinging back over the bowl
        if (endK > 0) { p.aRp = lerp(p.aRp, 0.6, endK); p.aRa = lerp(p.aRa, 1.25, endK); p.aRe = lerp(p.aRe, 2.1, endK); p.twist -= 0.3 * endK; p.lean -= 0.1 * endK; }
        for (const S of SL) {
          if (S.kind === 'grab' || S.kind === 'fright') { if (S.tti < T_REACH + 0.1 && S.tti > T_BACK - 0.1) heaveBody(S, p, S.tti); }
          else if (S.kind === 'crash') {
            // his back meets the cook: pitched forward off him, arms out - and a wild look over his shoulder at what he hit
            const k = bump(S.tti, REL - 0.4, REL + 0.04, 0.05, 0.25), ov = bump(S.tti, REL - 0.6, REL - 0.1, 0.1, 0.2); p.lean += 0.34 * k; p.bend += 0.28 * k; p.y -= 0.8 * k; p.aLp = lerp(p.aLp, 1.5, k); p.aRp = lerp(p.aRp, 1.6, k); p.aLe = lerp(p.aLe, 0.4, k); p.aRe = lerp(p.aRe, 0.4, k); p.aLa = lerp(p.aLa, 0.9, k); p.aRa = lerp(p.aRa, 0.9, k);
            p.headY += 1.3 * ov; p.twist += 0.4 * ov; p.mouth = Math.max(p.mouth, ov);
          }
          else if (S.kind === 'bump') {
            // the stagger: his weight goes over the table's edge, the hand on that side comes down flat to save him
            const k = bump(S.tti, REL - 0.3, REL + 0.3, 0.14, 0.2); p.bend += 0.04 * k; p.lean += 0.05 * k; p.headP -= 0.25 * k; p.side += 0.26 * k; p.tilt -= 0.16 * k; p.y -= 1.1 * k; p.lRk += 0.6 * k; p.lLp += 0.5 * k; p.lLk += 0.4 * k; p.aLp = lerp(p.aLp, 2.5, k); p.aLa = lerp(p.aLa, 1.3, k); p.aLe = lerp(p.aLe, 0.5, k); p.eye = lerp(p.eye, 1.75, k);      // (a foot leaves the floor, the far arm windmills)
          }
        }
      }
    }
    // the fingers: shut on what he holds, splayed otherwise
    if (!S0.hz.locked && S0.tti > REL) p.gripL = 1;
    for (const S of SL) if (S.kind === 'grab') { const gk = smooth((T_GRIP + 0.1 - S.tti) / 0.1) * (1 - smooth((REL + 0.02 - S.tti) / 0.05)); if (gk > 0.01) p[S.side > 0 ? 'gripL' : 'gripR'] = Math.max(p[S.side > 0 ? 'gripL' : 'gripR'], gk); }
    // turn (quick, panicky) and place
    let dy = yawWant - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.set(0, r.rotation.y + dy * (1 - Math.exp(-12 * dt)), 0);
    CS.x = x; CS.z = z; r.position.set(x, y, z);
    h.ikOff(1); h.ikOff(-1); h.apply(dt);
    // ---- hands and things (IK, after the pose)
    for (const S of SL) {
      const hz = S.hz, m = hz.mesh; let held = false;
      if (S.kind === 'fright') {
        if (stir > 0.05 && x === XC) { const a = t * 4.2; h.reach(1, _b.set(POT.x + Math.cos(a) * 1.0 - 0.6, T + 4.2 + 0.3 * Math.sin(a * 2), POT.z + Math.sin(a) * 0.8 + 0.8), _c.set(XC + 9, 10, ZC - 2)); held = true; }
        else held = heave(S, h, S.tti);
      } else if (S.kind === 'grab') { held = heave(S, h, S.tti); if (DBG && S.ptti > T_GRIP && S.tti <= T_GRIP) console.log('GRIP gap ' + h.handPos(S.side, _b).distanceTo(S.rest).toFixed(2) + ' item ' + hz.item); S.ptti = S.tti; }
      else if (S.kind === 'bump') {
        const k = bump(S.tti, REL - 0.42, REL + 0.3, 0.1, 0.25);
        if (k > 0.01) {
          // down beside it, and through it (the shove), and it stays on the table a moment taking his weight
          h.handPos(S.side, _free); const push = ease.outCubic(clamp((REL + 0.02 - S.tti) / 0.12));
          _a.set(S.rest.x - 0.4, T + 1.1 + 3 * (1 - smooth((REL + 0.3 - S.tti) / 0.26)), S.rest.z + 1.7 - 3.2 * push); _a.lerp(_free, 1 - k);
          h.reach(S.side, _a, _c.set(x - S.side * 6, 16, z + 5));
        }
      }
      if (S.kind === 'crash') { cookAct(S, g, dt, t, u); continue; }
      if (hz.locked || hz.off) continue;
      // not let go yet: it lies where it lay, or it is in the hand
      m.visible = true;
      if (held) {
        carry(m, h, S.side, hz.item);
        // the fingers close on it where it lies: it comes up off the table INTO the palm over the first frames of the lift (no jump)
        if (S.kind === 'grab' && S.tti > T_GRIP - 0.1) { const k = 1 - smooth((T_GRIP - S.tti) / 0.1); m.position.lerp(S.rest, k); m.quaternion.slerp(_q.setFromEuler(_e.set(0, S.restYaw, 0)), k); }
      } else { m.position.copy(S.rest); m.rotation.set(0, S.restYaw, 0); }
    }
    if (!RUN.crash) ck.root.visible = false;
    h.handPos(1, chef.hand);
    if (g.state === 'play') {
      if (CS.said === 0 && u > 0.42 && u < 0.6) { CS.said = 1; speak(g, h, 'chef', 'EH?!', 0.75); }
      if (CS.said <= 1 && u > 0.6 && u < 1.0) { CS.said = 2; g.ui.clearBubbles(); speak(g, h, 'chef', RUN.scream, 1.2); g.audio?.sfx('sting'); dir.impact(0.25, 1, 0.1); quietCrowd(false); for (const w of crowd.workers) { w.said = true; w.seenAt = w.t; w.yell = 0.5; } }
      if (CS.said === 2 && u > 0.86 && u < 1.1) { CS.said = 3; g.audio?.sfx('stomp', 0.8); }
      const uh = TAU0 + (SL[2].hz.sHit - 4) / SP; if (CS.said === 3 && u > uh && u < uh + 0.3) { CS.said = 4; speak(g, h, 'chef', RUN.hunt, 0.9); }
    }
    if (u < 0) CS.said = 0;
  };

  /** where the things lie at the start of a run (from the script): at the table's edge, where his hand will be passing */
  const place = () => {
    RUN.trips.length = 0;
    for (const S of SL) { const xc = xOf(S.hz.sHit - (S.kind === 'grab' ? T_GRIP : REL) * SP); if (S.kind === 'grab') RUN.trips.push({ x: xc, a: 2.2 }); else if (S.kind === 'bump') RUN.trips.push({ x: xc, a: 3.4 }); else if (S.kind === 'crash') RUN.trips.push({ x: xc + 3, a: 3.2 }); }
    for (const tr of RUN.extra || []) RUN.trips.push(tr);
    for (const S of SL) {
      const hz = S.hz, it = hz.item, ry = (REST_Y[it] ?? 0) * TS.k;
      if (S.kind === 'grab') { const xc = chefX(xOf(hz.sHit - T_GRIP * SP)); S.rest.set(xc - 2.6, T + ry, EDGE - 1.5); S.restYaw = 0.4; }
      else if (S.kind === 'bump') { const xc = chefX(xOf(hz.sHit - REL * SP)); S.rest.set(xc - 2.2, T + ry, EDGE - 1.9); S.restYaw = 0; }
      else if (S.kind === 'crash') { CK.cx = chefX(xOf(hz.sHit - REL * SP)) + 4.4; S.rest.set(CK.cx, 20, ZC); }
      else S.rest.set(POT.x, T + 3, POT.z);
    }
  };
  const reroll = (g, dr) => {
    const rng = g.rng, used = new Set(), low = (v, n) => Math.floor(v * 4096) % n;      // (the low bits: neighbouring seeds' first draws run close together)
    // which accidents follow the first fright, and with what (never the same thing twice)
    const order = [['grab', 'bump'], ['bump', 'grab'], ['bump', 'crash'], ['crash', 'bump']][low(dr[0], 4)];      // (always one thing to jump: the shove)
    SL[0].kind = 'fright'; SL[1].kind = order[0]; SL[2].kind = order[1];
    SL.forEach((S, i) => {
      const opts = KINDS[S.kind].filter((n) => !used.has(n)), n = opts[low(dr[i * 2] * 7.13 % 1, opts.length)] ?? opts[0]; used.add(n);
      const hz = S.hz; hz.setItem(n); const q = (dr[i * 2 + 1] + 1.2) / 2.4; hz.sHit = i ? SL[i - 1].hz.sHit + GAP + 2.3 * q : 18 + 2 * q;      // (never clockwork - but the next thing only starts once he is past the last: one decision at a time) hz.failCount = 0;
      hz.mode = S.kind === 'bump' ? 'skid' : S.kind === 'crash' ? 'pop' : 'lob'; hz.arc = S.kind === 'fright' ? 9 : S.kind === 'grab' ? 6.5 : S.kind === 'crash' ? 8 : 0; hz.spin = low(dr[i * 2] * 3.7 % 1, 2) ? 1 : -1;
      S.side = S.kind === 'fright' ? 1 : -1;
    });
    RUN.crash = order.includes('crash'); RUN.oops = rng.pick(['OPS!', 'NO NO NO NO!', 'MAMMA MIA!', 'AIUTO!']);
    RUN.seed = rng() * 50; RUN.hunt = rng.pick(['MALEDETTO!', 'LADRO!', 'IL MIO FORMAGGIO!']);      // (he has seen what is in its teeth: the fright turns)
    RUN.extra = [{ x: xOf(rng.range(24, 30)), a: rng.range(0, 2.4) }, { x: xOf(rng.range(42, 48)), a: rng.range(0, 2.4) }];      // (a trip or two of his own, between the accidents)
    RUN.pick = `chef=${SL.map((S) => S.kind + ':' + S.hz.item).join(',')}`;
  };
  const reset = () => { CK.said = false; ck.root.visible = false; CS.said = 0; CS.x = XC; CS.z = ZC; CS.ph = 0; h.ikOff(1); h.ikOff(-1); };
  SL[0].hz.setItem('ladle'); SL[1].hz.setItem('tin'); SL[2].hz.setItem('salami'); SL[2].hz.mode = 'skid'; place();      // (the table as it lies before the first roll: the title shot)
  return { hazards, perform, place, reroll, reset, chefX, envX, lean, RUN, SL };
}
