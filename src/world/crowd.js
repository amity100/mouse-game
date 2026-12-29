// THE KITCHEN'S PEOPLE AT THEIR WORK: ten of them, moved by recorded human motion (world/motion.js). buildCrowd(game) is called once by the level; update(dt, game) every frame.
// Each one has a station and something to do there - the work itself is a recording (chopping, stirring, mopping ...); where a hand has to be exactly somewhere (a ladle in this pot, a
// piping bag over that puff, both fists on a mop) it is led there (reach). And each one sees the rat, in his own time and his own way: he jumps, he shouts, he stares at it for as long as it
// is about, and goes back to his work when it has gone.
//      work -> fright (the first sight of it) -> watch (his eyes never leave it) -> back (to his place) -> work
// Nobody stands on (or within 7 units of) the hero's routes. A scene of the film takes some of them over (film/actor.js: h._film); given back, they are put down at their work again.
import { blind } from '../engine/flat.js';
import * as THREE from 'three';
import { Builder, FacetBuilder, G, VPBR } from '../engine/pbr.js';
import { VFACET, F } from './facetprops.js';
import * as PR from './props.js';
import { washtub, tubFoam } from '../film/cakeprops.js';
import { Mover } from './motion.js';
import { makeCast } from './cast.js';
import { L } from './layout.js';
import { clamp, lerp, smooth } from '../engine/util.js';

const { C } = PR, PI = Math.PI, H = PI / 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const _a = V(), _b = V(), _c = V(), _d = V(), _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4(), UP = V(0, 1, 0), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// where the standing workers are (the set builder keeps these spots clear and dresses them)
export const STATIONS = {
  chop: { x: -12, z: -55.3 }, pastry: { x: 27, z: -55.3 }, sauce: { x: -19.4, z: -64.5 }, fry: { x: 17.2, z: -64.5 },
  dish: { x: 74.2, z: -24 }, mop: { x: -92, z: -19 }, expo: { x: -30, z: 28.5 },
};
/** the pots on the range before the two cooks there (look/set.js): the middle, the rim; the cauldron in the west (its middle, what is in it, its rim) */
const POT_A = V(-22.3, 17.0, -71.1), POT_B = V(14.3, 17.0, -71.1), CAUL = V(-99, 9.2, 1.5), TUB = V(82.2, 13, -26);

const made = (b, mat, shadow) => { const m = b.mesh(mat); m.castShadow = shadow; m.receiveShadow = true; m.userData.tool = true; return m; };      // (a tool of his trade: put away when the film takes him - film/actor.js)
const mk = (fn, shadow = true) => { const b = new Builder(); fn(b); return made(b, VPBR, shadow); };
const pulse = (u, a, b, edge = 0.08) => smooth((u - a) / edge) * (1 - smooth((u - b) / edge));      // 1 between a and b of a 0..1 cycle
/** the turn of a fist in the world (side: 1 left, -1 right): the stick in it runs along T on the thumb's side, the knuckles look as near to F as that allows */
export const fist = (side, T, F, q) => { _x.copy(T).normalize().multiplyScalar(side); _y.copy(F).addScaledVector(_x, -F.dot(_x)).normalize().negate(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
/** the turn of an open hand: its fingers point along F, its palm looks as near to P as that allows */
const open = (F, P, q) => { _y.copy(F).normalize().negate(); _z.copy(P).addScaledVector(_y, -P.dot(_y)).normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };

export function buildCrowd(game) {
  const cast = makeCast(game.app.models, game.people), scene = game.scene, list = [], rat = game.mouse.root.position; let shoutCool = 0, G_ = game;

  // ------------------------------------------------------------------ station props: one merged mesh
  const set = new Builder(), T = L.A.top, S = STATIONS;
  { // chopping station
    const x = S.chop.x, z = L.A.z0 + 1.9;
    PR.cuttingBoard(set, x, T, z, { w: 6.4, d: 3.2, ry: 0.04 });
    for (let i = 0; i < 9; i++) set.add(G.cyl(0.42, 0.42, 0.12, 8), { pos: [x - 2.3 + i * 0.36, T + 0.4 + (i % 2) * 0.02, z - 0.5 + (i % 3) * 0.12], rot: [0.5 + i * 0.03, 0, 0.3], color: C.carrot, rough: 0.5 });
    PR.carrot(set, x + 2.1, T + 0.32, z + 0.6, 1, 1.2); PR.carrot(set, x + 2.5, T + 0.32, z + 0.2, 0.9, 1.5); PR.onion(set, x - 4.4, T, z - 0.4); PR.pepper(set, x - 5.3, T, z + 0.9, 1, C.pepperY, 1);
    PR.bowl(set, x + 5.3, T, z + 0.2, { r: 1.9, h: 1.4 }); for (let i = 0; i < 12; i++) set.add(G.cyl(0.4, 0.4, 0.12, 8), { pos: [x + 5.3 + Math.cos(i * 2.4) * 0.9, T + 0.9 + (i % 3) * 0.1, z + 0.2 + Math.sin(i * 2.4) * 0.9], rot: [i, 0, i * 2], color: i % 4 ? C.carrot : C.leaf, rough: 0.5 });
    set.add(G.rbox(2.6, 0.2, 1.6, 0.08, 1), { pos: [x - 7.6, T + 0.1, z + 0.4], rot: [0, 0.3, 0], color: 0xe9e2d2, rough: 0.9 });      // folded towel
  }
  { // pastry station: a tray of little cream puffs
    const x = S.pastry.x, z = L.A.z0 + 2.0;
    set.add(G.rbox(9, 0.25, 3.6, 0.1, 1), { pos: [x, T + 0.12, z], color: 0x8d9499, rough: 0.35, metal: 1 });
    set.add(G.box(8.4, 0.05, 3.1), { pos: [x, T + 0.27, z], color: 0xe9e2d0, rough: 0.9 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const px = x + 3.4 - i * 1.36, pz = z - 0.7 + j * 1.4;
      set.add(G.hemi(0.5, 10, 5), { pos: [px, T + 0.3, pz], color: 0xd9a253, color2: 0xe9bf74, rough: 0.6 });
      if (i < 4) { set.add(G.sphere(0.34, 8, 6), { pos: [px, T + 0.82, pz], scale: [1, 0.7, 1], color: 0xfff6e4, rough: 0.45 }); set.add(G.cone(0.16, 0.34, 6), { pos: [px, T + 1.14, pz], color: 0xfff6e4, rough: 0.45 }); }
    }
    PR.bowl(set, x - 6.4, T, z + 0.3, { r: 1.7, h: 1.4, color: C.ceramic, metal: 0, rough: 0.2 }); set.add(G.sphere(1.3, 10, 6), { pos: [x - 6.4, T + 1.0, z + 0.3], scale: [1, 0.35, 1], color: 0xfff6e4, rough: 0.5 });
    PR.whisk(set, x - 6.1, T + 2.9, z + 0.2, { rz: 0.5 }); PR.egg(set, x + 5.6, T, z - 1); PR.egg(set, x + 6.3, T, z + 0.1); PR.flourPile(set, x + 6, T + 0.03, z + 1.3, 1.1);
  }
  { // the expediter's bell and spike on the dining-room side of the pass
    const x = S.expo.x, z = L.pass.z1 + 0.6, y = L.pass.top;
    set.add(G.hemi(0.8, 12, 6), { pos: [x + 3.4, y + 0.15, z], color: C.brass, rough: 0.2, metal: 1 }); set.add(G.cyl(0.95, 1.0, 0.16, 12), { pos: [x + 3.4, y + 0.08, z], color: 0x1d1d20, rough: 0.5 }); set.add(G.sphere(0.16, 6, 5), { pos: [x + 3.4, y + 1.0, z], color: C.brass, rough: 0.2, metal: 1 });
    set.add(G.cyl(0.03, 0.03, 2.4, 4), { pos: [x - 3.6, y + 1.2, z], color: C.steel, rough: 0.3, metal: 1 }); set.add(G.cyl(0.7, 0.7, 0.14, 10), { pos: [x - 3.6, y + 0.07, z], color: C.woodDark, rough: 0.5 });
    for (let i = 0; i < 5; i++) set.add(G.box(1.1, 0.02, 1.9), { pos: [x - 3.6, y + 0.3 + i * 0.13, z], rot: [0, i * 0.7, 0.05], color: i % 3 ? C.paper : 0xf4d77a, rough: 0.8 });
  }
  { // wet floor sign by the mopped patch + the wet sheen itself
    const x = S.mop.x + 6.5, z = S.mop.z + 10.5;      // (v65: a step south - the porter's pail stands just past it, by the way; his basket behind)
    { const cs = new FacetBuilder(); cs.put('caution', { pos: [x, 0, z], rot: [0, 0.5, 0], seed: 3 }); const m = cs.mesh(VFACET); m.castShadow = true; scene.add(m); }
  }
  const setMesh = set.mesh(VPBR); setMesh.castShadow = true; setMesh.receiveShadow = true; setMesh.userData.dry = true; scene.add(blind(setMesh, 'sled ghost cake escape'));          // (dry: not in the floor's mirror - all of it stands up on the counters)

  // ------------------------------------------------------------------ one of them
  const hand = () => ({ at: V(), q: null, Q: Q(), el: null, w: 0, shape: null, had: false });
  /**
   * who: a name of the cast (cast.js); role: his station, so that a scene can find him (workers.find((w) => w.role === 'sauce')). o: { work: [clips], rest, voice, start: how he jumps, room (how much of that way
   * there is behind him), acts: [[seconds after the fright, (w) => ...], ...] what he does while he stares at it, reach(w, dt): where his hands have to be (w.L, w.R: at, q, el, w, shape), after(w, dt, g): his things,
   * put(w): his things as they are when he is at work, scared(w) }
   */
  const man = (who, role, x, z, yaw, o = {}) => {
    const h = cast[who](); h.root.position.set(x, 0, z); h.root.rotation.y = yaw; scene.add(h.root); if (role === 'pastry' || role === 'fry') blind(h.root, 'cake escape');
    const baseLod = h.setLod.bind(h); h.farLod = true; h.setLod = (lo) => baseLod(lo || h.farLod);      // background people drop to the light meshes sooner than the principals
    const w = { h, role, spot: { x, z, yaw }, home: yaw, seed: list.length * 7 + 3, t: Math.random() * 20, T: 0, k: 1, phase: 'work', said: false, last: 99, cryT: 0, sw: 0, n: 0, d: 999, to: 0, i: 0, alarm: 30, lines: SHOUTS, voice: 'cook', film: true, L: hand(), R: hand(), start: 'startle_back_b', room: 0.25, rest: 'idle_a', acts: [], m: null, ...o };
    w.update = (dt, g) => live(w, dt, g); w.mover = () => body(w); list.push(w); return w;      // (lead: a chapter of the story that has him for itself says where his hands go - story.js, the mop man at the climb)
  };
  const body = (w) => {
    if (w.m) return w.m; const m = w.m = new Mover(w.h, game.app.motion, { seed: w.seed, rest: w.rest }), S = [['L', w.L, m.goal[0]], ['R', w.R, m.goal[1]]]; for (const [s, K] of S) m.handTo(s, K.at, { w: 0 });
    m.reaching = (dt) => { w.L.w = w.R.w = 0; (w.lead || w.reach)?.(w, dt); for (const [s, K, g] of S) { g.w = g.want = clamp(K.w); g.q = K.q; g.elbow = K.el; if (K.shape && K.w > 0.05) { m.shape(s, K.shape); K.had = true; } else if (K.had) { m.shape(s, null); K.had = false; } } };
    return m;
  };
  /** at his work, as if he had never done anything else (a cut: nobody is looking, or a scene begins) */
  const put = (w) => {
    const m = body(w), h = w.h; h.moods.length = 0; h.ikOff(1); h.ikOff(-1); m.lookAt(null); m.lean(0, 0); m.sway(0); m.hush(null, 0); m.over.length = 0; m.bothHands(null); m.ledBy(null); m.carry = null; w.lead = null; m.shape('L', null); m.shape('R', null);
    w.phase = 'work'; w.T = 0; w.k = 1; w.said = false; w.cryT = 0; w.film = false; m.place(w.spot.x, w.spot.z, w.spot.yaw, 0); h.root.rotation.set(0, w.spot.yaw, 0); w.put?.(w); if (w.work) at(w, 0);
  };
  /** the next of his ways to do it, from somewhere in the middle of it */
  const at = (w, fade) => { const n = w.work[w.n++ % w.work.length], c = game.app.motion.get(n); w.sw = 7 + 6 * Math.random(); w.m.play(n, { fade, at: Math.random() * c.dur * 0.9 }); };
  const feel = (w, what, time = 0.1) => w.h.feel(what, 1, time);
  /** he sees it. quiet: he only starts (somebody else has cried out already) */
  const scare = (w, quiet) => {
    const m = body(w), a = wrap(w.to - m.yaw), behind = Math.abs(a) > 1.35; w.said = true; w.cryT = quiet ? 0 : 1.4; w.phase = 'fright'; w.T = 0; w.i = 0; m.lookAt(rat, 1, { body: 0.3 }); feel(w, 'surprise', 0.05);
    w.beats = behind ? [[0.4, () => jump(w, 0.12)]] : []; if (behind) { m.play(w.rest, { fade: 0.18 }); m.turnTo(w.to, { speed: 8 }); m.flinch(rat, 1.1); } else { jump(w, 0); if (Math.abs(a) > 0.5) m.turnTo(m.yaw + a * 0.8, { speed: 5 }); }
    w.len = (behind ? 0.4 : 0) + 1.25; w.scared?.(w);
  };
  const jump = (w, from) => { const t = w.m.turn; w.m.play(w.start, { fade: 0.1, at: from, travel: w.room, then: w.rest }); if (t && !t.done) w.m.turn = t; };
  /** his cry: now, or as soon as the one before it is done - a second at most */
  const cry = (w, dt, g) => {
    w.cryT -= dt; if (g.state !== 'play' || shoutCool > 0 || !w.lines) return;
    w.cryT = 0; shoutCool = 2.2; const p = w.m.headPos(_a), line = w.lines[(Math.random() * w.lines.length) | 0]; g.say(line, p.x, p.y + 3, p.z, { life: 1.0, size: 0.7, kind: 'shout' }); g.audio?.voice(w.voice, line);
  };
  /** a frame of his life */
  const live = (w, dt, g) => {
    const m = body(w), r = w.h.root.position; w.t += dt; w.T += dt; if (w.film || Math.hypot(r.x - m.x, r.z - m.z) > 1.2) put(w);
    { const dx = rat.x - m.x, dz = rat.z - m.z; w.d = Math.hypot(dx, dz); w.to = Math.atan2(dx, dz); }
    const near = g.mouse.root.visible && w.alarm > 0 && w.d < w.alarm + (w.phase === 'work' ? 0 : 8); w.last = near ? 0 : w.last + dt; if (w.cryT > 0) cry(w, dt, g); if (!near && w.d > w.alarm + 22) w.said = false;
    if (w.phase === 'work' || w.phase === 'back') {
      if (near && !w.said && w.phase === 'work') scare(w); else if (near && w.phase === 'work' && w.stare !== false && !(w.hear > 0)) { w.phase = 'watch'; w.T = 1; w.i = 0; m.play(w.rest, { fade: 0.4 }); m.lookAt(rat, 1, { body: 0.3 }); feel(w, 'fear', 0.3); }
      else if (w.phase === 'work' && w.work && w.work.length > 1 && (w.sw -= dt) < 0) at(w, 0.5);
    }
    if (w.phase === 'fright') { while (w.beats.length && w.T >= w.beats[0][0]) w.beats.shift()[1](); if (w.T > 0.32 && !w.cried) { w.cried = true; feel(w, w.mood || 'scream', 0.08); } if (w.T > w.len) { w.phase = 'watch'; w.T = 0; w.cried = false; feel(w, w.after2 || 'fear', 0.35); } }
    else if (w.phase === 'watch') {
      const a = wrap(w.to - m.yaw); if (!m.turn && Math.abs(a) > 0.75) m.turnTo(w.to, { speed: 3.4 }); while (w.i < w.acts.length && w.T >= w.acts[w.i][0]) w.acts[w.i++][1](w);
      if (w.last > 1.3) { w.phase = 'back'; w.T = 0; m.lookAt(null); m.hush(null, 0.3); w.h.moods.length = 0; const s = w.spot; m.walkTo(s.x, s.z, { face: s.yaw, speed: 9 }); }
    } else if (w.phase === 'back' && (!m.way || w.T > 6) && !m.turn) { w.phase = 'work'; w.T = 0; if (w.work) at(w, 0.45); w.resume?.(w); }
    w.k = clamp(w.k + (w.phase === 'work' ? 2.6 : -8) * dt); w.job?.(w, dt, g); m.update(dt); w.after?.(w, dt, g);
  };
  /** a stick (its foot at its origin, +y up it) laid through two hands: from the lower one's end down to the height y */
  const lay = (mesh, up, lo, y, min, max) => { _d.subVectors(up, lo).normalize(); if (_d.y < 0.2) { _d.y = 0.2; _d.normalize(); } const n = clamp((up.y - y) / _d.y, min, max); mesh.position.copy(up).addScaledVector(_d, -n); mesh.quaternion.setFromUnitVectors(UP, _d); };
  /** a pose of a stick between two others (k 0..1) */
  const blend = (mesh, p, q, k) => { mesh.position.lerp(p, k); mesh.quaternion.slerp(q, k); };
  const local = (w, x, y, z, out) => { const c = Math.cos(w.m.yaw), s = Math.sin(w.m.yaw); return out.set(x * c + z * s, y, -x * s + z * c); };      // (a direction: his left, up, before him)

  // ------------------------------------------------------------------ the people
  // 1) Rosa, the prep cook: chops at a board on the long table. The knife falls on the board when she sees it
  {
    const cut = () => mk((b) => PR.knife(b, { len: 3.3, handle: 1.5 })), knife = cut(), left = cut(), LIE = V(S.chop.x - 0.6, T + 0.62, L.A.z0 + 1.5), LQ = Q().setFromEuler(new THREE.Euler(H, 0, 0.35)), from = V(), fromQ = Q();
    left.userData.tool = false; left.visible = false; scene.add(left);
    const w = man('rosa', 'chop', S.chop.x - 0.4, -56.2, 0, { work: ['chop_a', 'chop_b'], rest: 'idle_lady', room: 0.22, start: 'startle_back_b',
      put() { knife.visible = true; left.visible = false; }, scared() { knife.updateWorldMatrix(true, false); knife.matrixWorld.decompose(from, fromQ, _a); knife.visible = false; left.visible = true; w.fall = 0; },
      acts: [[0.5, (w) => w.m.play('argue_b1', { mask: 'upper', key: 'g', at: 0.45, fade: 0.25 })], [1.7, (w) => w.m.hush('g', 0.5)]],
      resume() { w.take = 0; },
      after(w, dt) {
        if (!left.visible) return; const u = clamp((w.fall += dt) / 0.2); left.position.lerpVectors(from, LIE, u); left.position.y = lerp(from.y, LIE.y, u * u); left.quaternion.copy(fromQ).slerp(LQ, u); if (u >= 1 && !w.rang) { w.rang = true; if (w.d < 60) G_.audio?.sfx('clang', 0.35); }
        if (w.phase === 'work' && w.k > 0.8) { left.visible = false; knife.visible = true; w.rang = false; }
      } });
    w.h.hold(-1, knife, [-0.3, -1.6, 0.5], [H, 0, PI]);
  }
  // 2) the pastry cook: pipes cream along a tray, puff by puff
  {
    const GRIP = 4.9, tip = V(), ax = V(), bag = (() => {
      const b = new FacetBuilder(), W = { color: 0xe9dfcc, color2: 0xfff8ea, rough: 0.7, tone: 0.16 }; b.fadd(F.lathe([[0, 0], [0.13, 0.02], [0.24, 0.62], [0, 0.66]], 7), { color: 0xa9a7a4, color2: 0xf2ece0, rough: 0.3, metal: 1 });
      b.fadd(F.lathe([[0.2, 0.55], [0.42, 1.2], [0.86, 2.3], [1.22, 3.25], [1.26, 3.8], [0.95, 4.35], [0.42, 4.7], [0.34, 5.1], [0.62, 5.7], [0.95, 6.3], [0.8, 6.35], [0, 5.8]], 9), W); return made(b, VFACET, true);
    })();
    const w = man('pastry', 'pastry', S.pastry.x, -55.9, 0, { work: ['chop_b'], rest: 'idle_lady', room: 0.2, start: 'startle_back_a',
      reach(w) {
        const t = w.t, row = (t * 0.55) % 6, i = Math.floor(row), f = row - i, dab = pulse(f, 0.25, 0.7, 0.18), x = w.spot.x + 3.4 - (i + smooth(clamp(f * 4 - 3))) * 1.36; tip.set(x, T + 1.85 - dab * 0.7, L.A.z0 + 1.35 + 0.05 * Math.sin(t * 3)); ax.set(-0.42, 1, -0.62).normalize();
        const R = w.R, K = w.L; R.w = w.k; R.at.copy(tip).addScaledVector(ax, GRIP - 0.25 * dab); R.q = fist(-1, ax, _c.set(0.75, 0.1, 0.65), R.Q); R.shape = 'grip'; R.el = EL_R;
        K.w = w.k; K.at.copy(tip).addScaledVector(ax, 2.5); K.at.x += 0.95; K.at.y -= 0.35; K.at.z += 0.2; K.q = open(_c.set(-0.62, -0.1, 0.78), _d.set(-0.8, 0.5, -0.5), K.Q); K.shape = 'cup'; K.el = EL_L;
      } });
    w.h.hold(-1, bag, [GRIP, -1.6, 0.5], [0, 0, H]);
  }
  // 3) Beppe, the saucier at the range: stirs, tastes, thinks about it. The ladle stays in his fist
  {
    const ladle = mk((b) => PR.ladle(b, 0, 0, 0, { s: 1.2, color: C.steel })), GRIP = 3.1, mouth = V();
    const w = man('beppe', 'sauce', POT_A.x + 0.9, POT_A.z + 6.5, PI, { work: ['stir_a'], room: 0.1, start: 'startle_back_a',
      reach(w) {
        const R = w.R, K = w.L, u = (w.t % 10.5) / 10.5, sip = pulse(u, 0.55, 0.72, 0.07), a = w.t * 3.7; R.w = w.k; R.shape = 'grip'; R.el = EL_R;
        R.at.set(POT_A.x + 0.35 + Math.cos(a) * 0.85, POT_A.y + 2.1 + 0.1 * Math.sin(a * 2), POT_A.z + 0.5 + Math.sin(a) * 0.7); _c.set(-0.12 * Math.cos(a), 1, 0.28 - 0.12 * Math.sin(a));
        if (sip > 0) { w.m.headPos(mouth); mouth.y -= 1.1; mouth.z -= 2.1; _c.lerp(_b.set(0.72, -0.42, -0.3), sip).normalize(); R.at.lerp(_b.copy(mouth).addScaledVector(_c, GRIP), sip); }
        R.q = fist(-1, _c, _d.set(-0.5, 0.1 + 0.5 * sip, -0.8), R.Q);
        K.w = w.k; K.at.set(POT_A.x - 2.15, POT_A.y + 0.35, POT_A.z + 0.7); K.q = open(_c.set(0.35, -0.35, -0.9), _d.set(0.5, -0.8, 0), K.Q); K.shape = 'cup'; K.el = EL_L;
      },
      job(w) { if (w.phase !== 'work') return; const u = (w.t % 10.5) / 10.5; if (u > 0.55 && u < 0.86) { if (!w.sip) { w.sip = true; w.h.feel('curious', 0.8, 0.2); } } else if (w.sip) { w.sip = false; w.h.moods.length = 0; } },
      acts: [[0.35, (w) => w.m.play('argue_a2', { mask: 'upper', key: 'g', at: 2.0, fade: 0.2 })], [1.3, (w) => w.m.hush('g', 0.4)]] });
    w.h.hold(-1, ladle, [GRIP, -1.6, 0.5], [0, 0, H]);
  }
  // 4) the pasta cook, next to him: a hand on his hip, the other one dips the basket into the boiling water, lifts it, shakes it off
  {
    const LONG = 5.0, TILT = 1.12, basket = mk((b) => {
      b.add(G.capsule(0.15, LONG - 0.6, 6, 2), { pos: [0, -LONG / 2 + 0.6, 0], color: 0x3a2f2a, rough: 0.5 }); b.push([0.98, -LONG - 0.9, 0], [0, 0, TILT]);
      const W = { color: 0xa9a7a4, color2: 0xd8d2c8, rough: 0.36, metal: 1, tone: 0.2 }; b.fadd(F.lathe([[0, -1.7], [1.0, -1.65], [1.28, -1.2], [1.36, 0], [1.44, 0.02], [1.4, 0.16], [1.28, 0.1], [1.18, -1.1], [0.9, -1.5], [0, -1.55]], 14), W); for (const y of [-1.2, -0.75, -0.3]) b.fadd(F.torus(1.36, 0.05, 3, 14), { pos: [0, y, 0], rot: [H, 0, 0], ...W });
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.25 + 0.05 * (i % 14); b.add(G.torus(0.42 + 0.02 * i, 0.075, 4, 9, 4.2), { pos: [Math.cos(a) * r * 0.7, -0.35 + 0.03 * i, Math.sin(a) * r * 0.7], rot: [H + 0.5 * Math.sin(i), 0.4 * Math.cos(i * 1.7), a], color: 0xe8c46a, color2: 0xf6dc94, rough: 0.55 }); } b.pop();
    }), ax = V(), wt = V();
    const w = man('cookB', 'fry', POT_B.x + 0.9, POT_B.z + 6.5, PI, { work: ['stir_a'], room: 0.1, start: 'startle_back_b',
      reach(w) {
        const R = w.R, u = (w.t % 8) / 8, up = pulse(u, 0.1, 0.55, 0.1), shake = pulse(u, 0.22, 0.42, 0.05) * Math.sin(w.t * 21); R.w = w.k; R.shape = 'grip'; R.el = EL_R;
        // (the basket's mouth: just over the rim, or up by a hand's length; the handle comes back to him from there)
        wt.set(POT_B.x + 0.1 * Math.sin(w.t * 1.3), POT_B.y - 0.2 + up * 3.0 + shake * 0.3, POT_B.z + 0.2 + 0.4 * up); ax.set(0.1, Math.cos(TILT), Math.sin(TILT)).normalize();
        R.at.copy(wt).addScaledVector(ax, LONG + 0.2); R.q = fist(-1, ax, _d.set(-0.12, 0.75, -0.66), R.Q);
        const K = w.L; K.w = w.k; K.at.set(POT_B.x - 2.2, POT_B.y + 0.2, POT_B.z + 0.8); K.q = open(_c.set(0.35, -0.35, -0.9), _d.set(0.5, -0.8, 0), K.Q); K.shape = 'cup'; K.el = EL_L;
      },
      acts: [[0.45, (w) => w.m.play('argue_a1', { mask: 'armL', key: 'g', at: 9.98, fade: 0.2 })], [1.3, (w) => w.m.hush('g', 0.4)]] });
    w.h.hold(-1, basket, [0, -1.6, 0.5], [0, 0, H]);
  }
  // 5) the dish man at the counter under the window: scrubs plate after plate over a tub of hot suds. He sees it, and it is out of his hand
  {
    const plate = mk((b) => PR.plate(b, 0, 0, 0, { r: 1.75 }), false), sponge = mk((b) => b.add(G.rbox(1.5, 0.55, 1.0, 0.15, 1), { color: 0xe0b04a, color2: 0xf0cc70, rough: 0.9 }), false);
    const tub = new THREE.Group(); { const b = new Builder(); washtub(b); const m = b.mesh(VPBR), c = new Builder(); tubFoam(c); const f = c.mesh(VPBR); m.castShadow = true; m.receiveShadow = f.receiveShadow = true; tub.add(m, f); tub.position.copy(TUB); scene.add(tub); }
    const w = man('cookC', 'dish', 75.6, -25.3, H, { work: ['stir_b'], start: 'startle_back_b', room: 0.12,
      put() { plate.visible = true; w.gone = false; },
      reach(w) {      // (his hands do what they do in the recording - a hand's breadth higher, over the rim of the tub; now and then the plate goes in)
        const u = (w.t % 7) / 7, dip = pulse(u, 0.62, 0.78, 0.06); for (const [s, K] of [['L', w.L], ['R', w.R]]) { K.w = w.k; K.q = null; K.el = null; w.m.handPos(s, K.at); K.at.y += 2.6 - 2.3 * dip; K.at.x += 0.5 * dip; }
        w.L.shape = 'pinch'; w.R.shape = 'cup';
      },
      scared(w) { const p = plate.getWorldPosition(_a), q = plate.getWorldQuaternion(Q()), D = G_.debris; plate.visible = false; w.gone = true; if (D && w.d < 90) D.spawn('plate', p.clone(), V(-3, 9, 5 * (w.seed % 2 ? 1 : -1)), V(5, 2, -4), { q }); },
      after(w) { tub.visible = true; if (w.gone && w.phase === 'work' && w.k >= 1 && (w.t % 7) / 7 > 0.68 && (w.t % 7) / 7 < 0.74) { w.gone = false; plate.visible = true; } },
      acts: [[0.3, (w) => w.m.play('argue_b1', { mask: 'upper', key: 'g', at: 5.5, fade: 0.2 })], [1.0, (w) => w.m.hush('g', 0.4)]] });
    w.h.hold(1, plate, [0, -2.5, 0.75], [H, 0, 0]); w.h.hold(-1, sponge, [0, -1.9, 0.75], [H, 0, 0]); w.tub = tub;
  }
  // 6) the cleaner: mops the floor between the cauldron and the sign that says so. The mop comes up before him like a shield
  {
    const mop = (() => { const b = new FacetBuilder(); b.put('mop', {}); return made(b, VFACET, true); })(), up = V(), lo = V(), gp = V(), gq = Q(); scene.add(mop);
    const w = man('cleaner', 'mop', S.mop.x, S.mop.z, 0.6, { work: ['mop_a'], room: 0.3, start: 'startle_back_a', prop: mop, guard: 0,
      reach(w, dt) {      // (frightened: both fists on it still, held across his chest, its wet end at the thing on the floor)
        const g = w.guard; if (g <= 0) return; const R = w.R, K = w.L; local(w, 0.5, 0.86, -0.42, _c).normalize(); local(w, 0.2, 0.1, 1, _d); w.m.toWorld(1.7 + 0.15 * Math.sin(w.t * 9), 16.4, 5.0, K.at); K.w = R.w = smooth(g); K.q = fist(1, _b.copy(_c).negate(), _d, K.Q); R.at.copy(K.at).addScaledVector(_c, -6.2); R.q = fist(-1, _c, _d, R.Q); K.shape = R.shape = 'grip'; K.el = R.el = null;
      },
      job(w, dt) { w.guard = clamp(w.guard + (w.phase === 'fright' || w.phase === 'watch' ? 7 : -2.2) * dt); },
      put() { w.guard = 0; },
      after(w) { w.m.handPos('L', up); w.m.handPos('R', lo); lay(mop, up, lo, 0.05, 12, 16.6); } });
  }
  // 7) and the man behind the big cauldron: stirs it with a paddle as long as an oar. (Role 'porter': the story knows him by that name.) He is what one sees at the end of the aisle, all the way down it
  {
    const pad = (() => { const b = new FacetBuilder(), W = { color: 0x9a6232, color2: 0xd8a468, rough: 0.55, tone: 0.16 }, R = { color: 0x8a2a14, color2: 0xb8451f, rough: 0.4, tone: 0.16 }; b.fadd(F.lathe([[0, 2.4], [0.3, 2.4], [0.27, 8], [0.3, 18.2], [0.36, 18.5], [0.3, 19], [0, 19.05]], 7), W); b.push([0, 1.5, 0], [0, 0, 0], [1, 1, 0.24]); b.fadd(F.lathe([[0, -1.6], [0.7, -1.5], [1.05, -0.7], [1.0, 0.6], [0.3, 1.5], [0, 1.6]], 8), R); b.pop(); return made(b, VFACET, true); })();
    const up = V(), lo = V(), LP = V(CAUL.x + 3.2, CAUL.y - 2.2, CAUL.z - 2.6), LQ = Q().setFromUnitVectors(UP, V(-0.86, 0.3, 0.1).normalize()); scene.add(pad);      // (left alone it lies against the rim)
    man('porter', 'porter', -109.4, CAUL.z, H, { work: ['stir_big'], room: 0.08, start: 'startle_back_b', prop: pad, let: 0, alarm: 58,
      put(w) { w.let = 0; }, job(w, dt) { w.let = clamp(w.let + (w.phase === 'fright' || w.phase === 'watch' || w.phase === 'back' ? 4.5 : -3) * dt); },
      after(w) { w.m.handPos('L', up); w.m.handPos('R', lo); lay(pad, up, lo, CAUL.y - 2.2, 11, 15.5); if (w.let > 0) blend(pad, LP, LQ, smooth(w.let)); },
      acts: [[0.25, (w) => w.m.play('argue_b1', { mask: 'upper', key: 'g', at: 0.4, fade: 0.25 })], [1.5, (w) => w.m.hush('g', 0.5)], [1.9, (w) => w.m.play('argue_a2', { mask: 'upper', key: 'g', at: 7.2, fade: 0.3 })], [2.9, (w) => w.m.hush('g', 0.5)]] });
  }
  // 8) the expediter, on the dining-room side of the pass: reads the tickets, calls the orders, slaps the bell
  {
    const ticket = mk((b) => b.add(G.box(1.3, 0.03, 2.6), { color: C.paper, rough: 0.8 }), false), BELL = V(S.expo.x + 3.4, L.pass.top + 1.3, L.pass.z1 + 0.6);
    const w = man('cookA', 'expo', S.expo.x, S.expo.z, PI, { work: ['idle_a'], alarm: 0, callT: 3 + Math.random() * 4, call: 0, li: 0, stare: false,
      reach(w) {
        const K = w.L, R = w.R, k = smooth(clamp(w.call / 0.3)) * smooth(clamp((1.6 - w.call) / 0.25)), bell = pulse(1 - w.call / 1.6, 0.74, 0.92, 0.07) * (w.call > 0 ? 1 : 0);
        K.w = 1; w.m.toWorld(1.9, 16.4 + 1.2 * k, 5.4, K.at); K.q = open(local(w, -0.45, 0.5, 0.75, _c), local(w, -0.2, 0.75, -0.6, _d), K.Q); K.shape = 'pinch'; K.el = EL_L; if (bell > 0) { R.w = bell; R.at.copy(BELL); R.q = open(local(w, 0.1, -0.2, 1, _c), _d.set(0, -1, 0), R.Q); R.shape = 'flat'; R.el = null; }
      },
      job(w, dt, g) {
        if (w.phase !== 'work') { w.call = 0; return; } w.callT -= dt; w.call = Math.max(0, w.call - dt); if (w.callT > 0) return; w.callT = 7 + Math.random() * 7; w.call = 1.6; const p = w.m.headPos(_a); w.m.play('argue_b2', { mask: 'armR', key: 'g', at: 2.5, fade: 0.2 }); w.m.hush('g', 0.7);
        if (g.state === 'play' && shoutCool <= 0 && Math.hypot(rat.x - p.x, rat.z - p.z) < 62) { const line = ORDERS[w.li++ % ORDERS.length]; shoutCool = 1.5; g.say(line, p.x, p.y + 3, p.z, { life: 1.3, size: 0.55 }); g.audio?.voice('waiter', line, 0.6); w.h.feel('talk', 1, 0.1); w.hushT = 1.2; }
      },
      after(w, dt) { if (w.hushT > 0 && (w.hushT -= dt) <= 0) w.h.moods.length = 0; } });
    w.h.hold(1, ticket, [0, -2.7, 0.7], [H, 0, 0]);
  }
  // 9-10) waiters: arrive at the pass from the dining room, pick up a plate, carry it away on the flat of the hand
  const waiter = (who, pocket, spots, style, delay) => {
    const dish = mk((b) => PR.pastaDish(b, 0, 0, 0, 1, pocket.x), false), P = V();
    const w = man(who, 'waiter', pocket.x, pocket.z, pocket.x < 0 ? H : -H, { alarm: 0, voice: 'waiter', stare: false, state: 3, wait: delay, up: 0,
      scared(w) { if (!dish.visible) return; const p = dish.getWorldPosition(_a), q = dish.getWorldQuaternion(Q()); dish.visible = false; w.up = 0; if (w.d < 110) G_.debris?.spawn('plate', p.clone(), V(2, 7, 4), V(4, 1, 5), { q }); },
      resume(w) { w.state = 3; w.wait = 1.5; dish.visible = false; },
      put(w) { w.state = 3; w.wait = Math.min(w.wait, 2); w.up = 0; dish.visible = false; w.m.play(w.rest, { fade: 0 }); },
      reach(w) { const K = w.L; if (w.state !== 1) return; const u = 2.2 - w.wait, k = pulse(u / 2.2, 0.22, 0.6, 0.16); K.w = k; K.at.copy(P); K.q = open(local(w, 0, -0.1, 1, _c), UP, K.Q); K.shape = 'tray'; K.el = null; if (u > 0.95 && !dish.visible) dish.visible = true; },
      job(w, dt) {
        const m = w.m, C_ = m.carry || (m.carry = { side: 'L', kind: 'tray', w: 0, want: 0 }); if (w.phase !== 'work') { C_.w = w.up = 0; return; } w.up = clamp(w.up + (dish.visible && w.state !== 1 ? 2.4 : w.state === 1 && w.wait < 0.9 ? 1.6 : -3) * dt); C_.w = w.up; m.shape('L', w.up > 0.05 ? 'tray' : null);
        if (w.state === 0) { if (!m.way) { w.state = 1; w.wait = 2.2; P.set(w.spots[w.n % w.spots.length] + 1.2, L.pass.top + 0.35, L.pass.z1 - 0.8); m.lookAt(P, 0.8, { body: 0.2 }); } }
        else if (w.state === 1) { if ((w.wait -= dt) <= 0) { w.state = 2; m.lookAt(null); m.walkTo(pocket.x, pocket.z, { style }); } }
        else if (w.state === 2) { if (!m.way) { w.state = 3; w.wait = 2 + Math.random() * 5; w.n++; dish.visible = false; } }
        else if ((w.wait -= dt) <= 0) { w.state = 0; m.walkTo(w.spots[w.n % w.spots.length], 28.9, { style, face: PI }); }
      } });
    w.spots = spots; w.h.hold(1, dish, [0, -1.9, 0.75], [H, 0, 0]); dish.visible = false; return w;
  };
  waiter('waiterB', { x: -106.3, z: 32.5 }, [-78.4, -51.2, -64.8], 'walk_a', 1.5);
  waiter('waiterC', { x: 43.3, z: 32 }, [16.8, 3.2, 30.4], 'walk_elegant', 5);

  // ------------------------------------------------------------------ per frame
  const cp = V(); if (game.app.params?.has('shot')) window.__crowd = { workers: list, put, scare };      // (the film's own stills: a handle for them)
  return {
    workers: list,
    /** somebody has screamed: every head in the kitchen goes round, one a little after the other - and nobody says a word */
    scream() { for (const w of list) { w.said = true; if (w.alarm > 0 && w.phase === 'work' && !w.h._film) w.hear = 0.04 + 0.34 * Math.random(); } },
    /** a run begins: everybody at his work */
    restart() { for (const w of list) { w.film = true; w.hear = 0; w.said = false; } },
    update(dt, g) {
      if (!(dt > 0)) return; dt = Math.min(dt, 0.05); shoutCool = Math.max(0, shoutCool - dt); cp.copy(g.app.camera.position); G_ = g;
      for (let i = 0; i < list.length; i++) {
        const w = list[i], r = w.h.root.position; if (w.h._film) { w.film = true; if (w.tub) w.tub.visible = false; continue; }      // (a scene has taken him over: film/actor.js)
        w.lag = (w.lag || 0) + dt; if (!w.h.root.visible && !w.film) { w.lag = Math.min(w.lag, 0.1); continue; }
        // (who is out of the picture goes on with his work, ten poses a second)
        const cd = Math.hypot(r.x - cp.x, r.z - cp.z), out = !w.h.skin.visible; w.h.farLod = cd > 27; if (out && w.lag < 0.095 && !w.film) continue; const d2 = Math.min(w.lag, 0.1); w.lag = 0;
        if (w.m) w.m.distance(cd); if (w.hear > 0 && (w.hear -= d2) <= 0 && w.phase === 'work' && w.m && !w.lead) scare(w, true); w.update(d2, g);
      }
    },
  };
}
/** how the elbows go when a hand is led to its work: out and down (from the shoulder: his left, up, before him) */
const EL_L = [4.6, -5.2, 1.6], EL_R = [-4.6, -5.2, 1.6];
const SHOUTS = ['MAMMA MIA!', 'UN TOPO!', 'ODDIO!', 'CHE SCHIFO!', 'MADONNA!', 'PRENDILO!', 'EHI! LADRO!'];
const ORDERS = ['DUE CARBONARA!', 'TAVOLO SEI!', 'VIA! VIA!', 'UN RISOTTO!', 'TRE MARGHERITA!', 'SERVIZIO!', 'FORZA RAGAZZI!'];
