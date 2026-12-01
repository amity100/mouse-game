// THE OPENING of the film: the title poster and the intro cinematic (clip 0).
// level1.js builds the cast and the props and hands them over; HOW the opening is staged and shot lives here.
//
// Geography (x = east, z = south). The cheese delivery crate stands at the west end of the north aisle; the whole
// working kitchen (range on the left, prep table on the right) lies EAST of it. So every "big" shot looks east, and
// the chef, when he finds the rat, stands east of the crate: the kitchen is always behind him, never a blank wall.
//
// ONE villain, and he is on screen from the first frame: the CHEF.
//   1 ESTABLISH  a low pull-back down the aisle, sinking from knee height to the floor: fire, steam, and the chef striding
//                down his kitchen towards us barking "DUE RISOTTI!" ... the move ends over the shoulder of somebody very small
//   2 FIND       his face. Nose working. The eyes go up, then the head
//   3 THE PRIZE  from his height at the foot of the crate: the wedge on its lip, lit. He gathers himself and springs
//   4 THE THEFT  on the crate, close enough to touch: the stretch, the bite, back on his haunches ... and he stops chewing
//   5 CAUGHT     the reverse, from his height: the chef bent over him, the kitchen beyond. Silence. "UN TOPO!!!"
//   6 THE LOOK   his face: the eyes slide off the giant, sideways
//   7 THE WAY OUT  what he is looking for: the swing doors at the far end of the corridor, light behind them, still swinging
//   8 THE FIRST THROW  back on the chef: a rolling pin is already up behind his ear. It comes down where the thief was sitting -
//                he is gone. The smash is the cut into the chase (run 1 looks BACK at him and at the chef coming after him)
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { CineClip } from './game.js';
import { HP } from '../world/human.js';
import { lookAt } from './actors.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _hp = V(0, 0, 0);
const HALF = Math.PI / 2;
/** the first camera key of run 1: the intro's last shot lands exactly on it (dist / height are scaled by the rig: x0.8, x0.64) */
export const RUN1_KEY0 = { s: 0, dist: 38, height: 3.6, ahead: 2, lookY: 11.5, side: 1.5, yaw: Math.PI, follow: 0.5, fovH: 40, vmax: 70 };      // (run 1 looks BACK: the hero comes at the lens, the chef behind him)

export function buildOpening(game, { P1, R, chef, crowd, cooks, wedge, setDoors }) {
  const spotter = chef.h;                           // the one who finds him is the CHEF: the boss of the establishing shot, the villain of everything after
  const mouse = game.mouse, dir = game.director, look = game.app.gfx.look, EXPO = look.exposure;
  const START = P1.at(0, {});
  const FLOOR = V(-99.6, 0, -58.2);                 // his hiding place, at the foot of the crate
  const TOP = V(-100.5, 4.5, -61.0);                // where he lands on the crate
  const PRIZE = V(-98.95, 4.5, -61.03);             // the wedge, on the lip of the crate (it has to be seen from the floor)
  const MARK = V(-92.6, 0, -64.4);                  // where the cook stops: east of the crate, the kitchen at his back
  const STOVE = V(-36, 0, -59.3);                   // where the chef is when the film starts: coming down his kitchen, barking orders, on his way to the parmesan
  const POSTER = V(-100.3, 4.5, -60.6);             // the title pose
  const TOP_YAW = Math.atan2(PRIZE.x - TOP.x, PRIZE.z - TOP.z), COOK_YAW = Math.atan2(TOP.x - MARK.x, TOP.z - MARK.z);
  const WALK_LEN = Math.hypot(MARK.x - STOVE.x, MARK.z - STOVE.z), WALK_YAW = Math.atan2(MARK.x - STOVE.x, MARK.z - STOVE.z);
  // timeline of the full version (seconds); the cut-down for later viewings starts just before the bite
  const T1 = 2.7, T2 = 3.95, T3 = 5.04, T4 = 6.4, T5 = 7.75, T6 = 8.1, T7 = 8.6, DUR = 9.55, JUMP = 4.72, BITE = 5.72, SENSE = 6.08, SCREAM = 7.05, LEAP = 8.9, HURL = 9.0, SMASH = 9.13;
  const EXIT = V(L.corr.x0 + 13, 0, L.corr.z1);      // the way out: the swing doors at the far end of the back corridor
  // the rolling pin he snatches and hurls (in his hand it is one of chef.inHand; this is the one that flies)
  const pin = (() => { const b = new FacetBuilder(); PR.rollingPin(b, { len: 3.0, r: 0.5 }); const m = b.mesh(VFACET); m.castShadow = true; m.visible = false; m.rotation.order = 'YXZ'; game.scene.add(m); return m; })();
  const PIN0 = V(0, 0, 0), PIN_REST = V(-104.6, 0.5, -56.4);
  const SHORT0 = 5.6, SHORT_A = 0.8, SHORT_SKIP = 0.35, DUR_SHORT = DUR - SHORT0 - SHORT_SKIP;
  const S = { tt: 0 };                               // the clock the performances read

  // ------------------------------------------------------------------ the rat (everything is a pure function of tt)
  const act = (p) => {
    const tt = S.tt;
    if (tt < JUMP) {
      // on the floor: nose and whiskers working, ears turning ... then the eyes go up, and only then the head
      p.headP += Math.sin(tt * 23) * 0.03; p.earB += 0.12 * Math.sin(tt * 3.3); p.earS = 0.12 + 0.1 * Math.sin(tt * 2.1);
      const eyes = smooth((tt - 3.2) / 0.1), head = smooth((tt - 3.34) / 0.28), up = tt >= T2 ? 1 : head;
      p.lookY = 0.75 * eyes; p.headP -= 0.55 * up; p.headY += (tt < T2 ? 0.5 : 0) * head; p.eye = 1.12 + 0.22 * up; p.brow = -0.2 - 0.3 * up; p.earB -= 0.18 * up;
      const dart = tt < 3.2 ? (Math.sin(tt * 2.9) > 0.55 ? 0.5 : Math.sin(tt * 2.9) < -0.6 ? -0.45 : 0) : 0;      // eye darts: he is watching feet
      p.lookX = dart; p.headY += dart * 0.18;
      const c = smooth((tt - 4.42) / 0.2);                                             // gathers himself for the spring
      p.hipY -= 0.1 * c; p.squash = 1 - 0.13 * c; p.lean += 0.22 * c; p.pelvis -= 0.12 * c; p.tailUp += 0.2 * c;
    } else if (tt >= BITE && tt < T4) {
      // mine! ... two chews, and then something is wrong: the chewing stops, the ears go back, the eyes slide up
      const k = smooth((tt - SENSE) / 0.14);
      p.headR *= 1 - k; p.headP += 0.035 * Math.sin(tt * 26) * (1 - k); p.earB = lerp(p.earB, -0.42, k); p.earS = 0.2 * k; p.eye = 1.2 + 0.25 * k; p.brow = -0.2 - 0.3 * k; p.lookY = 0.1 + 0.6 * k; p.lookX = -0.5 * k;
    } else if (tt >= T4 && tt < LEAP) {
      // caught: bolt upright, the wedge clutched to his chest, staring straight up at the giant
      const k = smooth((tt - SCREAM) / 0.1);
      p.lookY = 0.6; p.headP -= 0.32 + 0.1 * k; p.earB = -0.3 - 0.5 * k; p.earS = 0.25 * k; p.squash = 1.03 - 0.1 * k; p.hipY -= 0.02 * k;
      // ... and then his eyes slide off the giant, sideways: the way out. The head follows a beat later
      const e = smooth((tt - T5 - 0.04) / 0.08), hd = smooth((tt - T5 - 0.16) / 0.16);
      p.lookX = -0.95 * e; p.lookY = lerp(p.lookY, 0.05, e); p.headY -= 0.55 * hd; p.headP += 0.25 * hd; p.eye = 1.3;
    }
  };
  const rat = (g, tt) => {
    const mp = mouse.root.position, mr = mouse.root.rotation;
    mr.x = 0; mr.z = 0;
    if (tt < JUMP) {
      mp.copy(FLOOR); mr.y = tt < T2 ? HALF : 2.75; g.groundY = 0; g.mparams.k = 0; mouse.setState('reach', 0.01);
    } else if (tt < T3) {
      const u = clamp((tt - JUMP) / (T3 - JUMP));
      mp.lerpVectors(FLOOR, TOP, u); mp.y = TOP.y * u + 6.4 * u * (1 - u); mr.y = lerp(2.75, TOP_YAW, smooth(u));
      g.groundY = u > 0.6 ? TOP.y : 0; g.mparams.u = u; g.mparams.vy = 1 - 1.6 * u; mouse.setState('air', 0.06);
    } else if (tt < LEAP) {
      mp.copy(TOP); g.groundY = TOP.y;
      if (tt < BITE) { mr.y = TOP_YAW; g.mparams.k = ease.inOutCubic(clamp((tt - T3 - 0.1) / 0.5)); mouse.setState('reach', 0.1); }
      else if (tt < T4) { mr.y = TOP_YAW; mouse.setState('grab', 0.22); }
      else { mr.y = lerp(TOP_YAW, COOK_YAW + Math.PI, 0.55); mouse.setState('freeze', 0.1); }
    } else {
      // he drops to all fours, spins, and goes: across the boards and off the edge, already at chase speed when he lands
      const u = clamp((tt - LEAP) / (DUR - LEAP)), e = u * u, off = clamp((u - 0.5) / 0.5);
      mp.set(lerp(TOP.x, START.x, e), TOP.y * (1 - off * off) + 0.9 * Math.sin(off * Math.PI), lerp(TOP.z, START.z, e));
      mr.y = lerp(lerp(TOP_YAW, COOK_YAW + Math.PI, 0.55), START.heading, smooth((tt - LEAP + 0.04) / 0.2));
      g.groundY = off > 0.25 ? 0 : TOP.y; g.mparams.runRate = 30;
      if (off > 0) { g.mparams.u = 0.3 + 0.7 * off; g.mparams.vy = 0.5 - 1.5 * off; mouse.setState('air', 0.08); } else mouse.setState('run', 0.1);
    }
  };

  // ------------------------------------------------------------------ the chef: the boss of this kitchen, then the one who finds him
  const W1 = 6.05;
  const cook = (tt) => {
    const h = spotter, p = h.pose, r = h.root, sc = h.opt.scale;
    HP.stand(p, tt);
    let holdPin = false;
    if (tt < W1) {
      // striding down his kitchen towards the delivery crate (and the lens), wiping his hands on his apron. Without breaking
      // step he throws an order at the stove line: the head snaps round, an arm stabs out
      const u = tt / W1, e = u < 0.86 ? u * 1.06 : 1 - 0.0884 * ((1 - u) / 0.14) ** 2, d = clamp(e) * WALK_LEN;      // steady pace, then two shortening steps
      r.position.lerpVectors(STOVE, MARK, clamp(e)); r.rotation.y = lerp(WALK_YAW, COOK_YAW, smooth((u - 0.84) / 0.16));
      HP.walk(p, d * TAU / (25 * sc), clamp((1 - u) * 7, 0.25, 1), 0.5);
      p.aLe = 1.3; p.aRe = 1.25; p.aLp += 0.35; p.aRp += 0.35; p.headP = 0.1;
      const bark = smooth((tt - 0.5) / 0.12) * (1 - smooth((tt - 1.35) / 0.25));
      p.headY -= 0.8 * bark; p.twist -= 0.3 * bark; p.mouth = 0.95 * bark * (0.75 + 0.25 * Math.abs(Math.sin(tt * 14))); p.brow = 0.3 + 0.7 * bark;
      p.aRp = lerp(p.aRp, 1.45, bark); p.aRa = lerp(0.14, 0.95, bark); p.aRe = lerp(p.aRe, 0.12, bark);
    } else {
      r.position.copy(MARK); r.rotation.y = COOK_YAW;
      const fade = 1 - smooth((tt - T5) / 0.4);
      const loomK = smooth((tt - W1) / 0.35), scr = (tt > SCREAM ? ease.outBack(clamp((tt - SCREAM) / 0.2)) : 0) * fade, see = smooth((tt - 6.5) / 0.3), calm = 1 - clamp(scr);
      // bent over the crate, one hand already going for a wheel of cheese, the other braced on his thigh - and he stops dead.
      // Then the recoil: up on one leg, one arm thrown high, the other stabbing a finger at the thing on his parmesan
      p.bend = 0.34 * loomK * calm - 0.1 * scr; p.lean = 0.1 * loomK * calm - 0.2 * scr; p.y -= 1.3 * loomK * calm; p.twist = -0.22 * loomK * calm + 0.3 * scr; p.tilt = 0.07 * loomK - 0.12 * scr;
      p.lLp = 0.38 * loomK * calm - 0.1 * scr; p.lLk = 0.5 * loomK * calm + 0.25 * scr; p.lRp = -0.26 * loomK * calm + 0.55 * scr; p.lRk = 0.12 * loomK + 0.95 * scr;      // (the FAR knee comes up: the near leg would black out the frame)
      p.aRp = lerp(lerp(0.08, 1.2, loomK), 2.75, scr); p.aRe = lerp(lerp(0.25, 0.3, loomK), 0.75, scr); p.aRa = lerp(0.1, 0.55, scr);
      p.aLp = lerp(0.45 * loomK, 1.2, scr); p.aLe = lerp(1.0 * loomK, 0.08, scr); p.aLa = lerp(0.28 * loomK, 0.05, scr); p.aLt = 0.4 * loomK * calm;
      if (tt > SCREAM) { p.y += 0.7 * Math.abs(Math.sin((tt - SCREAM) * 13)) * clamp(scr); p.headR = Math.sin(tt * 41) * 0.05; }
      lookAt(h, mouse.root.position, loomK);
      // the double take: a squint (what is that?) ... then everything opens at once
      p.eye = lerp(lerp(1, 0.72, see), 1.5, clamp(scr)); p.brow = lerp(0.5 * see, -0.9, clamp(scr)); p.mouth = lerp(0.05 + 0.12 * see, 1.15, clamp(scr)); p.headR += 0.14 * see * calm;
      // ... and the first thing his hand finds is a rolling pin: snatched, up behind his ear, and hurled at the thief
      if (tt > T5) { p.brow = 1; p.eye = 1.2; p.mouth = 0.55 + 0.3 * Math.abs(Math.sin(tt * 12)); }
      holdPin = chef.throwPose(p, tt - HURL);
      if (tt < HURL) { const w = smooth((tt - HURL + 0.5) / 0.3); p.aLa += 0.45 * w; p.aRp = lerp(p.aRp, 0.85, w); p.aRa += 0.35 * w; }      // (held wide of his head: the lens must see both the pin and the face under it)
    }
    chef.show(holdPin ? 'pin' : null);
    h.apply(); h.ikOff(1);
    // the pin in flight: out of his hand, into the boards where the thief sat a moment ago, and away across the floor
    if (tt < HURL) { pin.visible = false; h.handPos(1, PIN0); }
    else {
      pin.visible = true;
      if (tt < SMASH) { const u = (tt - HURL) / (SMASH - HURL); pin.position.lerpVectors(PIN0, TOP, u); pin.position.y += 0.6; pin.rotation.set(0, 0.6, u * 8); }
      else { const u = clamp((tt - SMASH) / 0.5); pin.position.lerpVectors(TOP, PIN_REST, u); pin.position.y += 0.6 * (1 - u) + 5 * u * (1 - u); pin.rotation.set(0, 0.6 + u * 1.6, (1 - u) * 9); }
    }
  };
  const hush = (alarm) => { for (const w of crowd.workers) { w.alarm0 ??= w.alarm; w.alarm = alarm ?? w.alarm0; } };

  // =================================================================== INTRO (cine)
  const intro = new CineClip(game, {
    name: 'intro', dur: DUR, bars: true, skippable: true,
    onEnter(g) {
      this.short = !!g.introSeen || !!g.app.params?.has('introshort'); g.introSeen = true;      // (later viewings in a session get the cut-down; ?introshort forces it for tests)
      this.dur = this.short ? DUR_SHORT : DUR;
      g.quiet = true; chef.mode = 'cine'; chef.script = null; chef.ik = null; setDoors(0); g.dofScale = 1; look.exposure = EXPO; g.player.reset(0); mouse.root.visible = true; mouse.lookBack = 0;
      wedge.position.copy(PRIZE); wedge.rotation.y = 0.5; wedge.visible = true; mouse.cheeseVisible = false; mouse.override = act;
      S.tt = this.short ? SHORT0 : 0; rat(g, S.tt); cook(S.tt); hush(0);
      this.shot = -1; this.said1 = this.said2 = this.bit = this.landed = this.scream = this.flare = this.heard = this.gone = this.glint = this.smash = this.hurl = false; this.closeup = false;
      dir.cut(); g.audio?.scene('intro');
    },
    onUpdate(g, c, t, dt) {
      const tt = S.tt = this.short ? (t < SHORT_A ? SHORT0 + t : SHORT0 + SHORT_SKIP + t) : t;
      const mp = mouse.root.position;
      rat(g, tt);
      // ---- one-shot events
      if (tt >= T3 && !this.landed) { this.landed = true; if (!this.short) { mouse.land(0.8); g.fx.dust(TOP.x, TOP.y, TOP.z, 3, 1.5, 0.4); g.audio?.sfx('land', 0.5); } }
      if (tt >= BITE && !this.bit) { this.bit = true; wedge.visible = false; mouse.cheeseVisible = true; g.fx.sparkle(PRIZE.x, 5.3, PRIZE.z, 4); g.audio?.sfx('cheese', 3); }
      if (tt >= SENSE && !this.heard) { this.heard = true; g.audio?.sfx('stomp'); }
      if (tt >= SCREAM && !this.scream) {
        this.scream = true; hush(400); mouse.flinch(1, 0); g.audio?.sfx('sting'); g.audio?.sfx('squeak');
        g.ui.bubble('UN TOPO!!!', 0.56, 0.17, { life: 0.85, size: 1.15, kind: 'shout big' }); g.audio?.voice('chef', 'UN TOPO!!!', 1.4); dir.impact(0.55, R.dutch);
      }
      if (tt >= LEAP && !this.gone) { this.gone = true; g.audio?.sfx('jump'); g.audio?.sfx('whoosh'); g.fx.dust(TOP.x, TOP.y, TOP.z, 4, 3, 0.5); }
      if (tt >= HURL && !this.hurl) { this.hurl = true; g.audio?.sfx('throw'); g.audio?.sfx('whoosh'); }
      if (tt >= SMASH && !this.smash) {
        this.smash = true; g.fx.dust(TOP.x, TOP.y, TOP.z, 10, 6, 0.9); g.fx.chunks(TOP.x, TOP.y + 0.6, TOP.z, 14, [0.62, 0.42, 0.22], 8, 0.34); g.fx.ring(TOP.x, TOP.y, TOP.z, 5, [1, 0.95, 0.8], 0.7);
        g.audio?.sfx('crash'); g.audio?.sfx('thunk'); dir.impact(0.7, R.dutch, 0.5); g.stop(0.05); navigator.vibrate?.(30);
      }
      cook(tt);

      // ---- the six shots
      const shot = tt < T1 ? 1 : tt < T2 ? 2 : tt < T3 ? 3 : tt < T4 ? 4 : tt < T5 ? 5 : tt < T6 ? 6 : tt < T7 ? 7 : 8, cutNow = shot !== this.shot;
      if (cutNow) { if (this.shot > 0) dir.cut(); this.shot = shot; }
      this.closeup = (shot > 1 && shot < 5) || shot === 6;                 // (the dense rat only where the lens is on him: the wide reverse sees the whole kitchen)
      look.exposure = EXPO * (shot === 5 || shot === 8 ? 1.08 : 1); if (shot !== 7) setDoors(0);
      if (shot === 1) {
        // 1: knee height sinking to the floor, pulling back west down the aisle; the range burns on the left, the brigade works,
        //    an order is shouted and answered ... and the move ends behind a pair of ears
        const k = ease.inOutQuad(clamp(tt / (T1 - 0.2))), s2 = ease.outCubic(clamp(tt / T1));      // (a dolly that is under way from the first frame and settles as it finds him)
        this.dof = 0.3; dir.held(0.6 + 0.6 * (1 - k));
        dir.free(lerp(-77, -103.5, k), lerp(7.6, 1.25, k * k * (3 - 2 * k)), lerp(-58.6, -57.45, k), lerp(-36, -62, s2), lerp(11, 9.2, k), lerp(-62.5, -60.6, k), lerp(50, 45, k), R.dutch * 0.012 * (1 - k), 90);
        g.focusAt(lerp(-45, -72, k), 8, -62);
        // the line at work: steam off the stock pots, a flambe going up, somebody calling the orders
        for (const ck of cooks) if (Math.random() < 0.35) g.fx.steam(ck.h.root.position.x + 5.5, L.hot.top + 2.2, L.hot.z1 - 5, 1, 1.2);
        if (tt > 0.55 && tt < 1.25 && Math.random() < 0.7) g.fx.flare(cooks[0].h.root.position.x + (Math.random() - 0.5) * 2, L.hot.top + 3.5, L.hot.z1 - 4.5, 4, 1.3);
        if (tt > 0.55 && !this.flare) { this.flare = true; g.audio?.sfx('sizzle'); g.audio?.sfx('whoosh'); }
        if (tt > 0.6 && !this.said1) { this.said1 = true; const hp = spotter.headPos(_hp); g.say('DUE RISOTTI!', hp.x, hp.y + 5, hp.z, { life: 0.9, size: 0.9, kind: 'shout', lead: true }); g.audio?.voice('chef', 'DUE RISOTTI!', 1.1); }
        if (tt > 1.7 && !this.said2) { this.said2 = true; g.audio?.voice('waiter', 'SI CHEF!', 1); }      // (heard, not written: whoever answers is hidden behind him, and a bubble there would read as his)
      } else if (shot === 2) {
        // 2: the reverse - his face, long lens, down on the tiles with him. A slow creep in while he makes up his mind
        const k = (tt - T1) / (T2 - T1), e = ease.outCubic(k);
        this.dof = 0.6; dir.held(0.4);
        dir.free(-95.5 - 0.25 * e, 0.9, -59.55 + 0.1 * e, -98.4, 1.02 + 0.2 * smooth((tt - 3.34) / 0.3), -58.62, 27 - 2.5 * e, 0, 72);
        g.focusAt(-98.4, 1.1, -58.2);
      } else if (shot === 3) {
        // 3: what he is looking at. From the floor, past his ears, up the side of the crate: the wedge on its lip. He springs INTO the shot
        const k = (tt - T2) / (T3 - T2), e = ease.inOutQuad(k), j = smooth((tt - JUMP) / 0.3);
        this.dof = 0.6; dir.held(0.25);
        dir.free(-97.6 + 0.15 * e, 2.4, -57.4 + 0.3 * e, PRIZE.x - 0.1, 5.0 + 0.1 * j, PRIZE.z, 21 - 2 * e, -0.02 * R.dutch, 72); look.exposure = EXPO * 1.35;
        g.focusAt(PRIZE.x, 5, PRIZE.z);
        if (tt > T2 + 0.3 && !this.glint) { this.glint = true; g.fx.sparkle(PRIZE.x, 5.4, PRIZE.z + 0.4, 2); }      // it catches the light
      } else if (shot === 4) {
        // 4: on the boards with him, close enough to count whiskers: the stretch, the bite, back on his haunches with it ...
        //    the frame rises with the prize, and darkens as somebody comes to stand over him
        const k = clamp((tt - T3) / (T4 - T3)), e = ease.outQuad(k), re = smooth((tt - BITE - 0.05) / 0.4), sh = smooth((tt - SENSE + 0.1) / 0.3);
        this.dof = 1; dir.held(0.45);
        dir.free(-97.15 + 0.2 * e, 5.55 + 0.2 * re, -59.25 + 0.15 * e, lerp(-99.45, -99.75, re), lerp(5.2, 5.75, re), lerp(-61.0, -61.05, re), 31 - 4 * e, R.dutch * 0.015, 72);
        if (!this.bit) g.focusAt(PRIZE.x, 5.1, PRIZE.z); else g.focusAt(mp.x + 1.0, 5.9, mp.z);
        look.exposure = EXPO * (1 - 0.3 * sh);
      } else if (shot === 6) {
        // 6: his face. The eyes slide off the giant, sideways ...
        this.dof = 1; dir.held(0.3);
        dir.free(-98.3, 5.5, -59.3, -100.35, 6.0, -60.95, 30, R.dutch * 0.02, 72);
        g.focusAt(mp.x + 0.8, 6.0, mp.z); look.exposure = EXPO * 0.92;
      } else if (shot === 7) {
        // 7: ... to the way out: the swing doors at the far end of the corridor, light behind them, still swinging from the last waiter
        const k = (tt - T6) / (T7 - T6);
        this.dof = 0.2; dir.held(0.2); setDoors(0.5 * Math.cos((tt - T6) * 10) * Math.exp(-(tt - T6) * 2.2));
        dir.free(EXIT.x + 0.6, 2.4, EXIT.z - 62 + 5 * k, EXIT.x, 12.5, EXIT.z, 24 - 3 * k, 0, 72);
        g.focusAt(EXIT.x, 12, EXIT.z); look.exposure = EXPO * 1.15;
      } else {
        // 5: the reverse, from the height of his ears: a giant bent over him and the whole kitchen at the giant's back.
        //    Nothing moves. Then the shout - a crash-in, heads turning down the line
        // 8: the same angle, a little wider: the rolling pin is already up behind the chef's ear. It comes down where the thief
        //    was sitting - he is gone, off the crate and out of the bottom of the frame. Cut to the chase on the smash
        const k = clamp((tt - T4) / (SCREAM - T4)), sc = ease.outCubic(clamp((tt - SCREAM) / 0.16)), w = shot === 8 ? 1 : 0, hit = ease.outCubic(clamp((tt - SMASH) / 0.2));
        const hp = spotter.headPos(_hp);
        this.dof = 0.3; dir.held(0.25 + 0.9 * sc);
        dir.free(-106.9 + 0.3 * k - 1.3 * w, 5.25 - 0.3 * w, -58.9 + 0.7 * w, -92 - 2 * w, 17.0 + 0.6 * sc - 0.4 * k - 1.2 * w - 2.5 * hit * w, -62.2, 49 - 2 * k - 4 * sc + 8 * w, R.dutch * (0.05 + 0.03 * sc), 90);      // (aimed high: the letterbox takes 8% off the top, and his face must clear it)
        g.focusAt(hp.x, hp.y, hp.z);
        if (tt > SCREAM + 0.6) hush();
      }
    },
    onExit(g) {
      // (also runs when the viewer taps to skip: leave everything as the chase expects to find it)
      hush(); look.exposure = EXPO; mouse.override = null; mouse.cheeseVisible = true; wedge.visible = false; S.tt = DUR; cook(DUR); setDoors(0); pin.position.copy(PIN_REST); pin.rotation.set(0, 2.2, 0); pin.visible = true; chef.show(null);
      mouse.root.rotation.set(0, START.heading, 0); mouse.land(1); g.fx.dust(START.x, 0, START.z, 6, 3); g.audio?.sfx('land', 1); dir.impact(0.2, R.dutch, 0.4);
      dir.cut();      // the smash IS the cut: the chase starts on the other side of him, looking back
      g.audio?.scene('chase');
    },
  });

  // =================================================================== TITLE: the poster
  // The thief and his prize, sharp, on a third; the aisle of the trattoria runs away behind him (range, lamps, the brigade at work);
  // the top third is left to the beams and the lamps (the logo sits there), the crate boards carry "tap to play".
  const pose = (p) => {
    const t = S.tt, sn = smooth(Math.sin(t * 0.8) * 4 - 2.6);
    p.eye = 1.16; p.brow = -0.05; p.mouth = 0; p.roll = 0; p.squash = 1 + 0.012 * Math.sin(t * 2.6); p.earB = 0.05 + 0.1 * Math.sin(t * 1.3) - 0.2 * sn; p.earS = 0.1;
    p.headY = 0.28 * Math.sin(t * 0.45) * (1 - sn); p.headP += -0.12 - 0.2 * sn + 0.025 * Math.sin(t * 21) * sn; p.headR = 0.05 * Math.sin(t * 0.6); p.lookY = 0.1; p.lookX = 0.25 * Math.sin(t * 0.45 + 0.6); p.tailUp = 0.08;
  };
  const titleShot = (g, t) => {
    S.tt = t;
    chef.mode = 'cine'; cook(0.3);                     // the chef, far down the aisle in the soft background: on his way
    mouse.root.position.copy(POSTER); mouse.root.rotation.set(0, -1.05, 0); mouse.setState('freeze', 0.01); mouse.override = pose; mouse.cheeseVisible = true; wedge.visible = false; g.groundY = POSTER.y;
    dir.held(0.35);
    const a = Math.sin(t * 0.22);
    dir.free(-105.3 + 0.25 * a, 6.0 + 0.05 * Math.sin(t * 0.4), -60.25 + 0.1 * a, -80, 9.55, -59.3, 31, 0, 72);
    look.exposure = EXPO * 1.18;
    g.dofScale = 6; g.focusPoint?.set(POSTER.x, POSTER.y + 1.4, POSTER.z); g.focusSet = true;
  };
  return { intro, titleShot, CHEF_YAW: COOK_YAW };
}
