// THE STAND-OFF (clip 4, "silence"): just inside the corridor door one kitchen hand is giving the other a furious
// dressing-down, a rolling pin in his fist. The rat skids in, squeaks - and the row stops dead, mid-word.
//
// Staging, in depth for an upright frame. A (big, red cap) stands by the west wall with his back three-quarters to the
// corridor, the pin up; B (small, blue cap) is backed up to the door post beyond him, facing down the corridor. The rat
// runs in past them and stops further down: every camera of the scene looks back up the corridor from his side, so
// A is in the left foreground and B on the right behind him - the same way round as in the look-back chase that follows -
// and when they notice him they turn to the lens. He is already past them when it goes off: they are right behind him.
import * as THREE from 'three';
import { CineClip } from './game.js';
import { FacetBuilder } from '../engine/pbr.js';
import { F, VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP, hPose } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp } from '../engine/util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V(0, 0, 0), _w = V(0, 0, 0), _d = V(0, 0, 0), _sh = V(0, 0, 0), XA = V(1, 0, 0), UP = V(0, 1, 0);
const _run = hPose(), _q = new THREE.Quaternion();
const LEGS = ['lLp', 'lLk', 'lLa', 'lLs', 'lRp', 'lRk', 'lRa', 'lRs'];

// what gets shouted: A lays into him, B tries to get a word in (display text; the voice gets it without the accents)
const A_LINES = ['MA COSA HAI FATTO?!', 'È TUTTO BRUCIATO!', 'SEI UN DISASTRO!', 'IL SUGO! IL MIO SUGO!', 'TRE ORE DI RAGÙ!', 'GUARDA CHE ROBA!', 'ROVINATO! TUTTO!', 'E LA PASTA?! SCOTTA!'];
const B_LINES = ['SCUSA! SCUSA, CHEF!', 'MA IO...', 'NON SONO STATO IO!', 'È STATO UN ATTIMO!', 'MI DISPIACE!'];
const GO_LINES = ['PRENDILO!!!', 'PRENDILO!!!', 'ACCHIAPPALO!!', 'ADDOSSO!!!'];
const plain = (s) => s.replace(/[ÈÉ]/g, 'E').replace(/Ù/g, 'U').replace(/À/g, 'A').replace(/Ò/g, 'O').replace(/Ì/g, 'I');
const syll = (s) => clamp((s.match(/[AEIOUÈÉÙÀÒÌ]+/g) || []).length, 3, 6);
const BEAT = 0.2, LEAD = 0.15, PERIOD = 1.9;           // seconds per shouted syllable; the breath before a sentence; one exchange

export function buildStandoff(game, { handA, handB, pin, P2, P3, END2, R }) {
  const scene = game.scene, mouse = game.mouse, dir = game.director, K = L.corr;
  const A = handA.h, B = handB.h;
  const AX = 52.0, AZ = 32.8, BX = 58.7, BZ = 26.6;
  const YA = Math.atan2(BX - AX, BZ - AZ), YB = Math.atan2(AX - BX, AZ - BZ);
  const RAT = V(61.5, 0, 40.0), STOP = P3.at(4, {}), RAT_YAW = Math.atan2(55 - RAT.x, 30.4 - RAT.z) + Math.PI * 2, BOLT = 0.22;
  const P3X = P3.at(0, {}).x, P3Z = P3.at(0, {}).z;

  // ---- dressing: the pan rail on the wall beside them (where the frying pans come from)
  const RAIL_Y = 23.6, WX = K.x0 + 0.72;
  const NZ = K.z0 + 0.72, HOOKS = [V(WX, RAIL_Y - 5.0, 30.6), V(54.3, RAIL_Y - 5.0, NZ)];      // where A's and B's pans hang (centre of the pan): west wall, and round the corner by the door post
  {
    const b = new FacetBuilder(), CU = { color: 0xc9713c, metal: 1, rough: 0.32, tone: 0.26, dent: 0.14 }, FE = { color: 0x2a2428, metal: 0.7, rough: 0.55, tone: 0.2, pair: false };
    b.add(F.cyl(0.19, 0.19, 11.6, 5), { pos: [WX, RAIL_Y, 31.3], rot: [Math.PI / 2, 0, 0], ...CU });                                  // a hammered copper rail on wrought-iron brackets
    for (const z of [25.9, 31.3, 36.7]) b.add(F.tbox(0.78, 0.55, 0.36, 0.3, 0.2), { pos: [K.x0 + 0.37, RAIL_Y, z], rot: [0, 0, Math.PI / 2], ...FE });
    for (const z of [27.3, 29.3, 30.6, 33.4, 35.6]) b.add(F.torus(0.3, 0.07, 3, 5), { pos: [WX, RAIL_Y - 0.42, z], rot: [0, Math.PI / 2, 0], ...FE });      // the S-hooks
    b.add(F.cyl(0.19, 0.19, 4.6, 5), { pos: [52.6, RAIL_Y, NZ], rot: [0, 0, Math.PI / 2], ...CU });
    for (const x of [51.6, 54.3]) b.add(F.torus(0.3, 0.07, 3, 5), { pos: [x, RAIL_Y - 0.42, NZ], ...FE });
    b.push([WX, RAIL_Y - 5.6, 27.3], [0, 0, Math.PI / 2], 1); PR.fryingPan(b, 0, 0, 0, { r: 1.75, color: 0xb4683a, metal: 1, rough: 0.3 }); b.pop();      // a copper one nobody takes
    b.push([WX, RAIL_Y - 4.6, 35.6], [0, 0, Math.PI / 2], 1); PR.fryingPan(b, 0, 0, 0, { r: 1.1, color: 0x26262a, metal: 0.7, rough: 0.4 }); b.pop();
    const m = b.mesh(VFACET); m.castShadow = true; scene.add(m);
  }
  // the pin once it has left his hand
  const pinFree = (() => { const b = new FacetBuilder(); PR.rollingPin(b, { len: 5, r: 0.5 }); const m = b.mesh(VFACET); m.castShadow = true; m.visible = false; scene.add(m); return m; })();
  const pv = { v: V(0, 0, 0), on: false, hit: false };

  // ---- what changes from one night to the next: derived from the run's seed, so a retry of the same run plays the same row
  const roll = { seed: NaN, a: [], b: [], first: 1, j0: 0, j1: 0, j2: 0, go: GO_LINES[0] };
  const reroll = () => {
    if (roll.seed === R.seed) return; roll.seed = R.seed;
    let s = Math.floor(R.seed * 1e7) | 0;
    const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const shuffle = (src, out) => { out.length = 0; out.push(...src); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), q = out[i]; out[i] = out[j]; out[j] = q; } };
    shuffle(A_LINES, roll.a); shuffle(B_LINES, roll.b);
    roll.first = rnd() < 0.5 ? 1 : -1;                       // who catches sight of the rat first (1 = A)
    roll.j0 = rnd() - 0.5; roll.j1 = rnd(); roll.j2 = rnd() - 0.5; roll.go = GO_LINES[Math.floor(rnd() * GO_LINES.length)];
  };

  // ---- the performance. `st` is advanced once a frame (row / scene); the two pose scripts only read it.
  const st = { tau: 0, last: -1, li: -1, bi: -1, beat: 0, acc: 1, inh: 0, jawA: 0.1, bTry: 0, bJaw: 0, fl: 0, w: 1, frz: -1, uA: -9, uB: -9, uT: -9, ug: -9, ugB: -9, dA: 0, dB: 0, phA: 0, phB: 0 };
  const hear = () => { const m = mouse.root.position; return Math.hypot(m.x - AX, m.z - AZ) < 46; };
  /** the quarrel itself, advanced to `time` (seconds on any steady clock) */
  function row(time) { const dt = st.last < 0 ? 0 : clamp(time - st.last, 0, 0.05); st.last = time; advance(dt); }
  function advance(dt) {
    reroll();
    const s = st;
    if (s.frz < 0) s.tau += dt;
    const n = Math.floor(s.tau / PERIOD), u = s.tau - n * PERIOD, text = roll.a[n % roll.a.length], ns = syll(text), D = ns * BEAT;
    s.inh = Math.sin(clamp(u / LEAD) * Math.PI * 0.5) * (1 - smooth((u - LEAD) / 0.1));                      // he fills his lungs ...
    if (u >= LEAD && u < LEAD + D) {                                                                       // ... and lets him have it, one blow per syllable
      const v = (u - LEAD) / BEAT, i = Math.floor(v), f = v - i;
      s.acc = i === 0 || i === ns - 1 ? 1 : 0.6; s.beat = Math.sin(Math.min(1, f * 4.5) * Math.PI * 0.5) * (1 - smooth((f - 0.22) / 0.7));
      s.jawA = 0.3 + 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15)), 0.7) * (0.7 + 0.3 * s.acc);
    } else { s.beat = 0; s.jawA = damp(s.jawA, 0.1, 18, dt); }
    const b0 = LEAD + D + 0.04, b1 = PERIOD - 0.06;                                                        // B tries to get a word in; the next sentence flattens it
    s.bTry = smooth((u - b0) / 0.12) * (1 - smooth((u - b1 + 0.1) / 0.1)); s.bJaw = s.bTry * Math.abs(Math.sin((u - b0) * 16));
    s.fl = Math.max(s.beat * s.acc, s.fl * Math.exp(-dt * 5));                                             // B flinches at every shake of the pin
    s.w = damp(s.w, n % 2 ? 1 : -1, 4.5, dt);                                                              // A's weight goes onto the other foot with each sentence
    if (s.frz >= 0 || !hear() || game.state !== 'play') return;
    if (n !== s.li && u >= LEAD) { s.li = n; const hp = A.headPos(_v); const sc = game.screen(hp.x, hp.y + 5, hp.z), on = game.clip === clip || (sc.x > 0.2 && sc.x < 0.8 && sc.y > 0.06 && sc.y < 0.6); game.ui.bubble(text, on ? sc.x : 0.64, on ? sc.y : 0.17, { life: 1.0, size: 0.82 }); game.audio?.voice('handA', plain(text), 1.15); }
    if (n !== s.bi && u >= b0 + 0.05) { s.bi = n; const ln = roll.b[n % roll.b.length], hp = B.headPos(_v); const sc = game.screen(hp.x, hp.y + 4, hp.z), on = game.clip === clip || (sc.x > 0.2 && sc.x < 0.8 && sc.y > 0.06 && sc.y < 0.6); game.ui.bubble(ln, on ? sc.x : 0.74, on ? sc.y : 0.27, { life: 0.7, size: 0.62 }); game.audio?.voice('handB', plain(ln), 0.9); }
  }
  // a blink at u = at (the double-take), as a factor on the eye opening
  const blinkAt = (u, at) => 1 - Math.sin(clamp((u - at) / 0.13) * Math.PI);
  // legs into a run: k = how far the stride has taken over from the planted stance
  const stride = (p, ph, k, amt) => { if (k <= 0) return; HP.run(_run, ph, amt); for (const key of LEGS) p[key] = lerp(p[key], _run[key], k); p.y = lerp(p.y, _run.y - 0.5, k); p.lean = lerp(p.lean, 0.3, k); p.tilt = lerp(p.tilt, _run.tilt, k); };

  const poseA = (p) => {
    const s = st, w = s.w;
    // THE ROW: planted wide, his whole weight thrown at the little man; the pin shaken on every syllable, the free hand chopping
    p.y = -1.0 + 0.2 * s.inh; p.lean = 0.1 + 0.03 * w - 0.08 * s.inh + 0.05 * s.beat; p.bend = 0.14 - 0.2 * s.inh + 0.18 * s.beat; p.tilt = 0.045 * w; p.side = -0.07 * w; p.twist = 0.1 * w - 0.05; p.turn = 0.05 * w;
    p.lRp = 0.5 + 0.06 * w; p.lRk = 0.75 + 0.1 * w; p.lRs = 0.14; p.lRa = 0.1; p.lLp = -0.32; p.lLk = 0.2 - 0.08 * w; p.lLs = 0.2; p.lLa = -0.2;
    p.aLp = 2.3 + 0.3 * s.inh - 0.5 * s.beat; p.aLa = 0.34; p.aLt = 0.2; p.aLe = 0.85 - 0.55 * s.beat; p.gripL = 1;
    p.aRp = 0.12 + 0.6 * s.inh - 0.05 * s.beat * s.acc; p.aRe = 1.55 + 0.3 * s.inh - 0.75 * s.beat * s.acc; p.aRa = 0.3; p.aRt = -0.3; p.gripR = 0.12;      // (the chopping hand works at belt height: the little man's face stays clear above it)
    p.headP = -0.12 - 0.2 * s.inh + 0.3 * s.beat; p.headR = 0.07 * w + 0.08 * s.beat; p.headY = -0.05 * w; p.brow = 1; p.eye = 1.1 + 0.15 * s.beat; p.mouth = s.jawA; p.lookY = -0.1;
    if (s.frz < 0) return;
    // FROZEN mid-word: a jolt through the whole body, then nothing moves
    const J = Math.exp(-s.frz * 7) * Math.sin(s.frz * 24);
    p.y += 0.25 * J; p.bend -= 0.05 * J; p.aLe += 0.12 * J; p.aRe += 0.1 * J; p.eye = 1.25;
    // he becomes aware of something down there: eyes first, then the head, then the shoulders come round (over his right shoulder)
    const u = s.uA, tr = s.ug > 0 ? ease.inOutCubic((s.ug - 0.03) / 0.5) : 0, nk = 1 - tr;
    if (u > 0) {
      const e = smooth(u / 0.1), hd = ease.outBack((u - 0.12) / 0.4, 1.3), sh = ease.inOutCubic((u - 0.32) / 0.5);
      p.lookX = -0.9 * e * (1 - 0.7 * clamp(hd)) * nk; p.lookY = -0.1 - 0.4 * clamp(hd);
      p.headY += -0.88 * hd * nk; p.headP += 0.3 * hd; p.headR += -0.14 * hd * nk;
      p.twist += -0.5 * sh * nk; p.turn += -0.2 * sh * nk; p.bend += 0.06 * sh; p.lean -= 0.1 * sh; p.side += 0.05 * sh;
      p.brow = lerp(1, -0.5, clamp(hd)); p.eye = (1.15 + 0.3 * clamp(hd)) * blinkAt(u, 0.78); p.mouth = lerp(p.mouth, 0.32, sh);
      p.aRp -= 0.25 * sh; p.aRe -= 1.1 * sh; p.aLp -= 0.1 * sh;                 // the scolding hand sinks; the pin stays up there, forgotten
    }
    // "...topo."
    if (s.uT > 0) { const k = smooth(s.uT / 0.35); p.mouth = 0.14 + 0.3 * Math.abs(Math.sin(s.uT * 12)) * (1 - smooth((s.uT - 0.36) / 0.1)); p.brow = lerp(p.brow, 0.55, k); p.eye = lerp(p.eye, 0.95, k); p.headP += 0.08 * k; }
    // "PRENDILO!!!": a breath in (up and back), then everything goes at once
    const ug = s.ug;
    if (ug > -0.18) {
      const an = Math.sin(clamp((ug + 0.18) / 0.18) * Math.PI * 0.5) * (1 - smooth(ug / 0.12));
      p.y += 0.4 * an; p.lean -= 0.14 * an; p.bend -= 0.14 * an; p.headP -= 0.22 * an; p.mouth = lerp(p.mouth, 0.04, an); p.brow = lerp(p.brow, 1, clamp((ug + 0.18) / 0.1)); p.aLp += 0.25 * an;
      if (ug > 0) {
        p.mouth = 1.25 - 0.25 * Math.abs(Math.sin(ug * 14)) * smooth((ug - 0.25) / 0.3); p.eye = 1.3; p.brow = 1; p.lookY = -0.4;
        p.bend += 0.3 * smooth(ug / 0.3); p.headP += -0.1 * smooth(ug / 0.3);
        p.aRp = lerp(p.aRp, 1.7, smooth(ug / 0.25)); p.aRe = lerp(p.aRe, 0.5, smooth(ug / 0.25)); p.aRa = 0.4; p.gripR = 0;      // the free hand grabs for him
        stride(p, s.phA, smooth((ug - 0.16) / 0.25), 0.8);
      }
    }
  };
  const poseB = (p) => {
    const s = st, fl = s.fl;
    // THE ROW: shrunk back into the corner, knees bent, palms up between them; he flinches at every shake of the pin
    p.y = -0.95 - 0.3 * fl; p.lean = -0.16 - 0.05 * fl; p.bend = 0.2 + 0.1 * fl; p.side = 0.06; p.twist = -0.14; p.tilt = -0.03;
    p.lLp = 0.42; p.lLk = 0.8 + 0.16 * fl; p.lLs = 0.0; p.lRp = 0.38; p.lRk = 0.75 + 0.16 * fl; p.lRs = 0.09; p.lLa = 0.3; p.lRa = 0.28;
    p.aLp = 1.02 + 0.26 * fl + 0.35 * s.bTry; p.aLe = 1.8 - 0.55 * s.bTry; p.aLa = 0.3; p.aLt = -0.3; p.gripL = 0;
    p.aRp = 0.78 + 0.32 * fl; p.aRe = 2.0; p.aRa = 0.2; p.aRt = 0.35; p.gripR = 0.12;
    p.headP = 0.14 + 0.2 * fl - 0.26 * s.bTry; p.headR = 0.14; p.headY = -0.1; p.lookY = 0.45; p.brow = -1; p.eye = 1.3 - 0.75 * fl; p.mouth = 0.12 + 0.55 * s.bJaw;
    if (s.frz < 0) return;
    const J = Math.exp(-(s.frz + 0.05) * 7) * Math.sin((s.frz + 0.05) * 21);
    p.y += 0.2 * J; p.aLp += 0.08 * J; p.eye = 1.35;
    const u = s.uB, tr = s.ugB > 0 ? ease.inOutCubic(s.ugB / 0.45) : 0, nk = 1 - tr;
    if (u > 0) {
      const e = smooth(u / 0.1), hd = ease.outBack((u - 0.1) / 0.36, 1.5), sh = ease.inOutCubic((u - 0.3) / 0.5);
      p.lookX = 0.8 * e * (1 - 0.7 * clamp(hd)) * nk; p.lookY = 0.45 - 0.8 * clamp(hd);
      p.headY += 0.62 * hd * nk; p.headP += 0.22 * hd; p.headR -= 0.2 * hd;
      p.twist += 0.34 * sh * nk; p.bend += 0.05 * sh; p.y += 0.25 * sh;                                   // he straightens a little: the danger has moved
      p.brow = lerp(-1, -0.6, clamp(hd)); p.eye = 1.45 * blinkAt(u, 0.7); p.mouth = lerp(p.mouth, 0.42, sh);
      p.aLp -= 0.3 * sh; p.aRp -= 0.2 * sh; p.aLe -= 0.15 * sh;
    }
    const ug = s.ugB;
    if (ug > -0.14) {
      const an = Math.sin(clamp((ug + 0.14) / 0.14) * Math.PI * 0.5) * (1 - smooth(ug / 0.12));
      p.y -= 0.35 * an; p.bend += 0.1 * an; p.headP += 0.1 * an;                                          // he ducks at the roar before he obeys it
      if (ug > 0) {
        p.brow = lerp(-0.6, 0.8, smooth(ug / 0.2)); p.mouth = 0.75; p.eye = 1.3; p.bend += 0.22 * smooth(ug / 0.3); p.lookY = -0.3;
        p.aLp = lerp(p.aLp, 1.5, smooth(ug / 0.25)); p.aLe = lerp(p.aLe, 0.7, smooth(ug / 0.25)); p.aLa = 0.35;
        stride(p, s.phB, smooth((ug - 0.2) / 0.25), 0.7);
      }
    }
  };

  // ---- the pans come off the rail: the hand goes to the handle, then the pan leads and the hand follows it (as it does in the chase)
  const grab = [{ c: handA, arm: 1, hook: HOOKS[0], from: V(0, 0, 0), has: false, q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)) },
    { c: handB, arm: -1, hook: HOOKS[1], from: V(0, 0, 0), has: false, q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2, 'YXZ')) }];
  const hangPans = () => { for (const gr of grab) { gr.has = false; gr.c.pan.visible = true; gr.c.pan.position.copy(gr.hook); gr.c.pan.quaternion.copy(gr.q0); } };
  const snatch = (gr, ug) => {
    const h = gr.c.h, pan = gr.c.pan, yaw = h.root.rotation.y;
    if (ug <= 0.02) return;
    if (!gr.has) { gr.has = true; h.handPos(gr.arm, gr.from); }
    const a = h.j.arms[gr.arm > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); _sh.setFromMatrixPosition(a.sh.matrixWorld);
    const k = ease.inOutCubic((ug - 0.2) / 0.36), lx = Math.cos(yaw) * gr.arm, lz = -Math.sin(yaw) * gr.arm;
    // carried high and a little outside the shoulder, ready to come down
    _w.set(_sh.x + lx * 1.2 + Math.sin(yaw) * 2.5, _sh.y + 4.4, _sh.z + lz * 1.2 + Math.cos(yaw) * 2.5);
    pan.position.lerpVectors(gr.hook, _w, k); pan.position.x += 2.2 * Math.sin(k * Math.PI); pan.position.y += 0.9 * Math.sin(Math.min(1, k * 2) * Math.PI);
    _d.copy(_sh).sub(pan.position); _d.y = Math.max(_d.y, 1.5) * 0.35; _d.normalize();
    pan.quaternion.copy(gr.q0).slerp(_q.setFromUnitVectors(XA, _d), k); _d.copy(XA).applyQuaternion(pan.quaternion);
    _w.copy(pan.position).addScaledVector(_d, 4.0);
    if (ug < 0.2) _w.lerpVectors(gr.from, _w, ease.outCubic((ug - 0.02) / 0.16));                          // the reach
    h.reach(gr.arm, _w, _d.set(_sh.x + lx * 6, _sh.y + 1, _sh.z + lz * 6));
  };
  const postA = () => {
    snatch(grab[0], st.ug);
    if (st.ug > 0.03 && !pv.on) {            // he lets go of the pin: it carries on up, turning over, and comes down behind him
      pv.on = true; pv.hit = false; pin.updateWorldMatrix(true, false); pin.matrixWorld.decompose(pinFree.position, pinFree.quaternion, _w);
      pin.visible = false; pinFree.visible = true; pv.v.set(3.0, 5, -4.0);
    }
  };
  const postB = () => snatch(grab[1], st.ugB);

  /** stand them in their places, mid-row */
  function place() {
    A.root.position.set(AX, 0, AZ); A.root.rotation.y = YA; B.root.position.set(BX, 0, BZ); B.root.rotation.y = YB;
    handA.mode = 'idle'; handB.mode = 'idle'; pin.visible = true; pinFree.visible = false; pv.on = false;
    A.ikOff(1); A.ikOff(-1); B.ikOff(1); B.ikOff(-1); hangPans();
    handA.script = poseA; handB.script = poseB; handA.post = postA; handB.post = postB;
    const s = st; s.frz = -1; s.uA = s.uB = s.uT = s.ug = s.ugB = -9; s.dA = s.dB = 0;
  }
  /** hand the two of them over to the chase, from exactly where the scene leaves them */
  function release(chase) {
    handA.script = null; handB.script = null; handA.post = null; handB.post = null; pin.visible = false;
    if (pv.on && !pv.hit) { pinFree.position.y = 0.5; pinFree.rotation.set(0, 0.9, 0); }                   // (it never hangs in the air once the scene is over)
    if (!chase) { A.ikOff(1); A.ikOff(-1); B.ikOff(1); B.ikOff(-1); return; }
    A.ikOff(-1); B.ikOff(1);
    handA.side = 1; handB.side = -1; handA.arm = 1; handB.arm = -1;
    handA.startChase(P3, A.root.position.z - P3Z, P3X - A.root.position.x, 1); handB.startChase(P3, B.root.position.z - P3Z, P3X - B.root.position.x, 1);
  }

  // ---- the scene
  const T = { sq: 0, frz: 0, c2: 0, c3: 0, c4: 0, topo: 0, go: 0, bolt: 0, end: 0 };
  const ratFace = (p) => {            // looking up at them; a swallow you can see go down
    const c = clip, u = clamp((c.t - T.c3) / 0.6), gu = Math.sin(clamp((u - 0.35) / 0.4) * Math.PI);
    p.lookY = 0.55; p.headP += -0.2 + 0.2 * gu; p.eye = 1.5 + 0.1 * u; p.brow = -0.6; p.mouth = 0.1 + 0.14 * gu; p.earB = lerp(-0.25, 0.75, smooth((u - 0.3) / 0.5)); p.earS = 0.3 * u; p.squash = 1 - 0.06 * smooth((u - 0.3) / 0.5);
  };
  const clip = new CineClip(game, {
    name: 'silence', dur: 4.6, bars: true, dof: 0.55,
    onEnter(g) {
      reroll();
      const first = this.first = !g.seenStandoff && !g.app.params?.has('cut'), j = roll.j0 * 0.1;
      // first time: the whole beat. Once it has been seen (a retry): freeze -> "PRENDILO!" -> go
      if (first) { T.sq = 0.5; T.frz = 0.62; T.c2 = 1.15 + j; T.c3 = 2.35 + j; T.c4 = 2.95 + j; T.topo = 3.04 + j; T.go = 3.56 + j + 0.08 * roll.j1; }
      else { T.sq = 0.3; T.frz = -1; T.c2 = 0; T.c3 = -1; T.c4 = 0.5; T.topo = -1; T.go = 0.56; }
      T.end = T.go + 1.04; T.bolt = T.end - BOLT; this.dur = T.end;
      this.f0 = P2.at(END2, {}); g.player.reset(0); mouse.override = null; mouse.setState('slide', 0.08);
      place();
      st.tau = Math.ceil(st.tau / PERIOD) * PERIOD + 0.03; st.last = -1; st.li = st.bi = -1;              // a fresh sentence starts as we arrive
      if (!first) { st.frz = 2; st.tau += 0.62; }
      this.cut = 0; this.said = this.gulp = this.gulpSet = this.sq = this.ran = this.topo = false;
      dir.held(0.5); dir.cut(); g.audio?.sfx('skid'); if (!first) g.audio?.scene('silence');
    },
    onUpdate(g, c, t, dt) {
      const s = st, mp = mouse.root.position, f0 = this.f0, first = this.first;
      // ---- the clock of the performance
      if (first && t >= T.frz && s.frz < 0) { s.frz = 0; g.audio?.scene('silence'); }
      if (s.frz >= 0) s.frz += dt;
      const lag = 0.2 + 0.1 * roll.j1, tA = first ? T.c2 + 0.1 + (roll.first > 0 ? 0 : lag) : -3, tB = first ? T.c2 + 0.1 + (roll.first > 0 ? lag : 0) : -3;
      s.uA = t - tA; s.uB = t - tB; s.uT = T.topo < 0 ? -9 : t - T.topo; s.ug = t - T.go; s.ugB = t - T.go - 0.1 - 0.05 * roll.j1;
      advance(dt);
      // ---- the lunge: A spins round over his right shoulder and goes for the rat, B scrambles out of his corner after him
      if (s.ug > 0) {
        const kA = ease.inOutCubic((s.ug - 0.03) / 0.5), gA = Math.atan2(60.0 - AX, 41.5 - AZ);
        const vA = 9.5 * smooth((s.ug - 0.16) / 0.5); s.dA += vA * dt; s.phA += dt * (4 + 0.75 * vA);
        A.root.rotation.y = YA - (YA - gA + (YA < gA ? Math.PI * 2 : 0)) * kA;                               // (the short way round is to his right)
        A.root.position.set(AX + Math.sin(gA) * s.dA, 0, AZ + Math.cos(gA) * s.dA);
      }
      if (s.ugB > 0) {
        const kB = ease.inOutCubic(s.ugB / 0.45), gB = Math.atan2(64.5 - BX, 38 - BZ);
        const vB = 9 * smooth((s.ugB - 0.2) / 0.5); s.dB += vB * dt; s.phB += dt * (4 + 0.75 * vB);
        B.root.rotation.y = lerp(YB, gB, kB); B.root.position.set(BX + Math.sin(gB) * s.dB, 0, BZ + Math.cos(gB) * s.dB);
      }
      // the pin he let go of
      if (pv.on) {
        pv.v.y -= 80 * dt; pinFree.position.addScaledVector(pv.v, dt); pinFree.rotateZ(11 * dt); pinFree.rotateY(3 * dt);
        if (pinFree.position.y < 0.5) { pinFree.position.y = 0.5; if (!pv.hit) { pv.hit = true; pv.v.y *= -0.3; pv.v.x *= 0.4; pv.v.z *= 0.4; g.audio?.sfx('clatter'); } else pv.v.set(0, 0, 0); }
      }
      // ---- the rat: a sideways skid away from the giants, up on his haunches with the cheese ... and gone
      if (t < T.bolt) {
        const u = ease.outCubic(t / 0.5);
        mp.set(lerp(f0.x, RAT.x, u * u * 0.4 + u * 0.6), 0, lerp(f0.z, RAT.z, u)); mouse.root.rotation.y = t > T.bolt - 0.16 ? lerp(RAT_YAW, STOP.heading + Math.PI * 2, smooth((t - T.bolt + 0.16) / 0.16)) : lerp(f0.heading + Math.PI * 2, RAT_YAW, smooth(t / 0.45)); g.mparams.u = 0.3;
        if (t < 0.45 && Math.random() < 0.6) g.fx.dust(mp.x, 0, mp.z, 1, 2.5, 0.6);
        if (t > 0.4 && mouse.state !== 'freeze' && !this.ran) mouse.setState('freeze', 0.12);
        if (t >= T.sq && !this.sq) { this.sq = true; g.audio?.sfx('squeak'); }
        if (first && t >= T.c3 && !this.gulpSet) { this.gulpSet = true; mouse.override = ratFace; }
        if (first && t >= T.c3 + 0.3 && !this.gulp) { this.gulp = true; g.audio?.sfx('gulp'); }
        if (t > T.go && !this.ran) { this.ran = true; mouse.override = null; mouse.flinch(1, 0); }          // the roar goes right through him
        if (t > T.bolt - 0.14 && this.ran !== 2) { this.ran = 2; mouse.setState('run', 0.07); g.audio?.sfx('scurry'); }
      } else {
        const k = clamp((t - T.bolt) / BOLT), gy = Math.atan2(STOP.x - RAT.x, STOP.z - RAT.z);
        mp.set(lerp(RAT.x, STOP.x, ease.outQuad(k)), 0, lerp(RAT.z, STOP.z, Math.pow(k, 1.4)));
        mouse.root.rotation.y = STOP.heading + Math.PI * 2; g.mparams.runRate = 28;
        if (Math.random() < 0.5) g.fx.dust(mp.x, 0, mp.z, 1, 2, 0.5);
      }
      // ---- lines
      if (first && t >= T.topo && !this.topo) { this.topo = true; g.ui.bubble('...topo.', 0.4, 0.3, { life: 0.5, size: 0.6, tilt: -2 }); g.audio?.voice('handA', 'topo.', 0.45); }
      if (t >= T.go && !this.said) { this.said = true; g.ui.bubble(roll.go, 0.5, 0.17, { life: 0.9, size: 1.05, kind: 'shout big' }); g.audio?.voice('handA', roll.go, 1.4); g.audio?.scene('chase2'); dir.impact(0.5, R.dutch); g.audio?.sfx('stomp'); g.audio?.sfx('pan'); }
      // ---- camera
      const cutTo = (n, held) => { if (this.cut !== n) { this.cut = n; dir.held(held); dir.cut(); } };
      // (two men ten units apart in a corridor twenty-six wide, on an upright phone: the two-shots need a wider lens than the operator's usual limit)
      const lens = (v) => { dir.wantVmax = v; dir.vmax = v; };
      const AXD = 0.52, AZD = 0.854;            // the axis of the scene, on the floor: from the two of them, through the rat, on down the corridor
      if (t < T.c2) {
        // 1: THE ROW, from well down the corridor on a long lens: the big man's back and the pin in the left foreground, the little man's
        // face past his arm on the right, the kitchen glowing through the door behind them. Both whole figures. A slow push that stops with them.
        cutTo(1, 0.3);
        const k = ease.inOutCubic(t / Math.max(0.1, T.frz + 0.3)), vx = roll.j2 * 0.8;
        dir.free(69.2 + vx * 0.4 - 0.8 * k, 10.5 - 0.5 * k, 69.5 + vx - 3.2 * k, 55.6, 17.4, 30.0, 23.6 - 0.8 * k, 0.008 * R.dutch); g.focusAt(54, 18, 31);
      } else if (t < (T.c3 < 0 ? T.c4 : T.c3)) {
        // 2: TWO GIANTS. The same axis from the floor behind him, locked off: eyes, heads, shoulders come round and look down at him - and at us
        cutTo(2, 0.12);
        dir.free(RAT.x + AXD * 7.2 + 2.1, 1.05, RAT.z + AZD * 7.2 - 0.2, 56.2, 15.5, 30.6, 48, 0); lens(94); g.focusAt(55, 20, 31);
      } else if (t < T.c4) {
        // 3: ONE SMALL RAT. His face, the cheese clutched to his chest; he swallows
        cutTo(3, 0.3);
        const k = ease.outCubic((t - T.c3) / (T.c4 - T.c3));
        dir.free(RAT.x - AXD * 3.3 - 0.9 + 0.2 * k, 1.55, RAT.z - AZD * 3.3 + 0.5, RAT.x, 1.5, RAT.z, 24 - 1.5 * k, 0); g.focusAt(RAT.x, 1.5, RAT.z);
      } else {
        // 4: "...topo." tight on the big man, from the rat's eyeline - then the lens snaps wide as the pair of them come at him
        cutTo(4, first ? 0.3 : 0.6);
        const hp = A.headPos(_v), z = ease.outCubic((t - T.go) / 0.16), e = ease.outCubic((t - T.go) / 0.5);
        if (t > T.go) dir.held(1.7);
        dir.free(RAT.x + AXD * 3.6 + 1.2 + 0.2 * z, 1.35 - 0.3 * z, RAT.z + AZD * 3.6 + 0.4 * z, lerp(hp.x, 56.6 + 1.5 * e, z), lerp(hp.y - 0.6, 13 - 2 * e, z), lerp(hp.z, 32 + 1.5 * e, z), lerp(21, 50, z), 0.05 * R.dutch * z); lens(lerp(72, 96, z));
        g.focusAt(hp.x, hp.y, hp.z);
      }
    },
    onExit(g) { g.seenStandoff = true; mouse.override = null; st.last = -1; release(true); dir.blend(0.4); },
  });

  return {
    clip, place, row, release,
    /** the camera steals a look at the two of them as he runs in past them */
    glance() { dir.glance(54.5, 15, 30.5, 0.9, 0.45, 2); },
  };
}
