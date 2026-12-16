// The rest of the kitchen brigade: background workers going about their jobs.
// buildCrowd(game) is called once by the level; update(dt, game) every frame.
// Nobody here ever stands on (or within 7 units of) the hero's routes: they work the north side of the prep table,
// the stove line, the dish station in the east, the store corner in the west and the dining-room side of the pass.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from './props.js';
import { Human, HP, HQ } from './human.js';
import { L } from './layout.js';
import { clamp, lerp, smooth, damp, TAU } from '../engine/util.js';

const { C } = PR;
const PI = Math.PI, H = PI / 2, WHITE = 0xf4f1ea;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

// where the standing workers are (the set builder keeps these spots clear and dresses them)
export const STATIONS = {
  chop: { x: -12, z: -55.3 }, pastry: { x: 27, z: -55.3 }, sauce: { x: -19.4, z: -64.5 }, fry: { x: 17.2, z: -64.5 },
  dish: { x: 74.2, z: -24 }, mop: { x: -92, z: -19 }, expo: { x: -30, z: 28.5 },
};

const mk = (fn, shadow = true) => { const b = new Builder(); fn(b); const m = b.mesh(VPBR); m.castShadow = shadow; m.receiveShadow = true; return m; };
const wave = (t, f, ph = 0) => Math.sin(t * f + ph);
const pulse = (u, a, b, edge = 0.08) => smooth((u - a) / edge) * (1 - smooth((u - b) / edge));      // 1 between a and b of a 0..1 cycle

export function buildCrowd(game) {
  const models = game.app.models, scene = game.scene, list = [], bakers = [];
  const make = (o, x, z, heading, group = list) => {
    const h = new Human(models, o); game.people.push(h);
    h.root.position.set(x, 0, z); h.root.rotation.y = heading; scene.add(h.root);
    const baseLod = h.setLod.bind(h); h.farLod = true; h.setLod = (lo) => baseLod(lo || h.farLod);      // background people drop to the light meshes sooner than the principals
    const w = { h, t: Math.random() * 20, seen: 0, said: false, ph: Math.random() * 6, vel: 0, amt: 0, state: 0, wait: 0, n: 0, home: heading, alarm: 30, lines: SHOUTS, seenAt: -99, yell: 0, walkPh: 0, carry: 0 };
    group.push(w); return w;
  };
  // local (his own left / up / forward) -> world
  const toWorld = (w, lx, ly, lz, out) => { const r = w.h.root, s = Math.sin(r.rotation.y), c = Math.cos(r.rotation.y), k = w.h.opt.scale; return out.set(r.position.x + (lx * c + lz * s) * k, ly * k, r.position.z + (-lx * s + lz * c) * k); };
  let shoutCool = 0;

  // ------------------------------------------------------------------ shared acting layers
  // idle life: weight shifts, small looks around - so nobody loops like a machine
  const life = (w, p, k = 1) => {
    const t = w.t;
    p.tilt += 0.025 * k * wave(t, 0.43, w.ph); p.side += 0.03 * k * wave(t, 0.31, w.ph * 2); p.headR += 0.04 * k * wave(t, 0.53, 1 + w.ph);
    p.headY += 0.1 * k * wave(t, 0.37, w.ph * 3) * (0.5 + 0.5 * wave(t, 0.11, w.ph)); p.lookX += 0.25 * wave(t, 0.71, w.ph);
  };
  // the mouse is near: look, startle, point and shout (once per pass)
  const react = (w, p, dt, g) => {
    const r = w.h.root, m = g.mouse.root.position, dx = m.x - r.position.x, dz = m.z - r.position.z, d = Math.hypot(dx, dz);
    const near = d < w.alarm && g.mouse.root.visible;
    w.seen = damp(w.seen, near ? 1 : 0, near ? 7 : 2.5, dt);
    const k = w.seen;
    if (k > 0.01) {
      let dy = Math.atan2(dx, dz) - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const down = clamp(Math.atan2(24 - m.y, d), 0, 1.1);
      p.headY += clamp(dy, -1.25, 1.25) * 0.85 * k; p.twist += clamp(dy, -1.3, 1.3) * 0.4 * k; p.turn += clamp(dy, -2.2, 2.2) * 0.25 * k;
      p.headP += down * 0.5 * k; p.lookY -= down * 0.3 * k; p.bend -= 0.1 * k * Math.exp(-((w.t - w.seenAt) * 2.5 || 0));
      p.eye = lerp(p.eye, 1.4, k); p.brow = lerp(p.brow, -0.6, k); p.mouth = lerp(p.mouth, 0.55 + 0.3 * Math.abs(wave(w.t, 9)), k * w.yell);
      p.y += 0.6 * k * Math.exp(-(w.t - w.seenAt) * 3) * Math.abs(wave(w.t, 13));        // the jolt of the first look
      w.yell = Math.max(0, w.yell - dt * 0.7);
      // (v69 - the owner: "people should look frightened of it". The first sight of it is a real start - up off his heels, the weight
      //  thrown back, a hand snatched up - in each man's own way; it fades as he gets over it. A man whose hands are on a thing keeps
      //  them there: the body starts)
      const f = startK(w), j = Math.exp(-(w.t - w.seenAt) * 6);
      if (f > 0.01) HQ.startle(p, f * k, j * k, w.fright?.side ?? -1, w.fright?.style ?? 0, w.fright?.amp ?? 1);
    }
    if (near && !w.said) { w.said = true; w.seenAt = w.t; w.yell = 1; w.cryT = 1.4; }      // (his cry: now, or as soon as the one before it is done - a second at most)
    if (w.cryT > 0) {
      w.cryT -= dt;
      if (g.state === 'play' && shoutCool <= 0 && w.lines) {
        w.cryT = 0; shoutCool = 2.2; const hp = w.h.headPos(_a), line = w.lines[(Math.random() * w.lines.length) | 0];
        g.say(line, hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.7, kind: 'shout' }); g.audio?.voice(w.voice || 'cook', line);
      }
    }
    if (!near && d > w.alarm + 22) w.said = false;
    return k;
  };
  // how far into his start a man is (0..1): in at once on the first sight of the rat, held a beat, then he gets over it
  const startK = (w) => { const u = w.t - w.seenAt; return u < 0 || u > 2.2 ? 0 : smooth(u / 0.07) * (1 - smooth((u - 0.9) / 1.0)); };
  // walking that covers real ground: turn towards the target, then step; returns true on arrival
  const stepTo = (w, tx, tz, speed, dt) => {
    const r = w.h.root, dx = tx - r.position.x, dz = tz - r.position.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { w.vel = damp(w.vel, 0, 10, dt); return true; }
    let dy = Math.atan2(dx, dz) - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    r.rotation.y += dy * (1 - Math.exp(-6 * dt));
    const align = clamp(1.25 - Math.abs(dy) / 1.1, 0.12, 1);
    w.vel = damp(w.vel, speed * align * clamp(d / 5, 0.3, 1), 5, dt);
    const v = Math.min(w.vel * dt, d);
    r.position.x += dx / d * v; r.position.z += dz / d * v;
    w.walkPh += v * TAU / (25 * w.h.opt.scale);
    return false;
  };
  const faceTo = (w, heading, dt) => { const r = w.h.root; let dy = heading - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.y += dy * (1 - Math.exp(-6 * dt)); };
  const legs = (w, p, speed, dt, arms = 1) => { w.amt = damp(w.amt, clamp(w.vel / speed, 0, 1), 8, dt); if (w.amt > 0.02) HP.walk(p, w.walkPh, w.amt * 0.95, arms * w.amt); };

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
    for (const s of [-1, 1]) set.add(G.box(3.4, 6.6, 0.16), { pos: [x, 3.2, z + s * 1.0], rot: [s * 0.3, 0.5, 0], color: 0xf2c21c, rough: 0.4, paint: (px, py, pz, nx, ny, nz, c) => { if (py > 0.2 && py < 2.4 && Math.abs(px) < 1.1 && Math.abs(Math.abs(px) * 1.9 + py - 2.3) < 0.28) c.setRGB(0.05, 0.05, 0.05); } });
  }
  const setMesh = set.mesh(VPBR); setMesh.castShadow = true; setMesh.receiveShadow = true; scene.add(setMesh);

  // ------------------------------------------------------------------ the people
  const cook = (body, head, scale, skin, iris, hair, apron, hat, extra = {}) => ({ body, head, scale, skin, iris, palette: { jacket: WHITE, apron, trousers: 0x23262c, hair, hat, ...extra }, buttons: body === 'cookStout' ? null : 0xd8d2c6 });

  // 1) prep cook: chops fast at a board on the prep table, scrapes the pile into a bowl, starts again
  {
    const w = make(cook('cookSlim', 'handB', 1.0, 0xb9805a, 0x2e1c10, 0x15100d, 0x2b4f7a, 0x2b4f7a), S.chop.x, S.chop.z, 0);
    const knife = mk((b) => PR.knife(b, { len: 3.3, handle: 1.5 })); w.h.hold(-1, knife, [0.75, -1.5, 0.55], [0, 0, 0]);
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, u = (t % 9) / 9;
      HP.stand(p, t); life(w, p, 0.5);
      const chop = pulse(u, 0.02, 0.66), scrape = pulse(u, 0.72, 0.86), rest = 1 - Math.max(chop, scrape);
      const beat = Math.abs(wave(t, 19)), drift = wave(t, 0.7);
      p.bend = 0.3 - 0.1 * rest; p.headP = 0.55 - 0.3 * rest; p.lean = 0.08; p.lookY = -0.4 * (1 - rest);
      p.aRp = 0.74 + 0.16 * beat * chop + 0.1 * scrape; p.aRe = 1.12 - 0.22 * beat * chop; p.aRa = 0.06 + 0.1 * drift * chop + 0.5 * wave(t, 7) * scrape; p.aRt = -0.3;
      p.aLp = 0.8; p.aLe = 1.05; p.aLa = -0.28 - 0.08 * drift * chop; p.aLt = 0.35; p.gripL = 0.5;
      p.y += -0.05 * beat * chop; p.twist = 0.08 * drift * chop - 0.35 * scrape; p.headR += 0.03 * beat * chop;
      if (rest > 0.5) { p.aLp = lerp(p.aLp, 2.2, rest * pulse(u, 0.9, 0.97, 0.03)); p.aLe = lerp(p.aLe, 2.0, rest * pulse(u, 0.9, 0.97, 0.03)); }      // wipes his brow with the back of his wrist
      react(w, p, dt, g); h.apply(dt);
      // both hands stay on the board at the table's edge - well clear of the runway down the middle
      const bz = (L.A.z0 + 1.7 - S.chop.z), wipe = rest * pulse(u, 0.9, 0.97, 0.03);
      h.reach(-1, toWorld(w, -1.5 - 0.5 * drift * chop - 2.2 * scrape * wave(t, 7), T + 2.2 + 1.1 * beat * chop, bz - 0.9, _a), toWorld(w, -10, 12, 0, _b));
      if (wipe < 0.05) h.reach(1, toWorld(w, 1.6 - 0.4 * drift * chop, T + 1.5, bz - 0.6, _a), toWorld(w, 10, 12, 0, _b)); else h.ikOff(1);
    };
  }
  // 2) pastry cook: pipes cream along a tray, puff by puff
  {
    const w = make(cook('cookSlim', 'cookA', 0.95, 0xf3cdb4, 0x3d6f8f, 0x7a3418, 0xd98aa0, WHITE), S.pastry.x, S.pastry.z, 0);
    const bag = mk((b) => { b.add(G.cone(0.75, 3.4, 10), { pos: [0, 1.7, 0], rot: [PI, 0, 0], color: 0xf7f3ea, rough: 0.55 }); b.add(G.sphere(0.75, 10, 6), { pos: [0, 3.5, 0], scale: [1, 0.8, 1], color: 0xf7f3ea, rough: 0.55 }); b.add(G.cone(0.14, 0.5, 6), { pos: [0, 0.05, 0], rot: [PI, 0, 0], color: C.steel, rough: 0.3, metal: 1 }); });
    w.h.root.add(bag);
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, sc = h.opt.scale;
      HP.stand(p, t); life(w, p, 0.4);
      const row = (t * 0.55) % 6, i = Math.floor(row), f = row - i, dab = pulse(f, 0.25, 0.7, 0.18);
      const lx = 3.4 - (i + smooth(clamp(f * 4 - 3))) * 1.36, ly = (L.A.top + 2.3 - dab * 0.75) / sc, lz = (L.A.z0 + 2.0 - S.pastry.z) / sc;
      bag.position.set(lx / sc, ly, lz); bag.rotation.set(0.25, 0, 0.12 - lx * 0.02);
      p.bend = 0.42; p.lean = 0.1; p.headP = 0.6; p.lookY = -0.5; p.twist = -lx * 0.03; p.headY -= lx * 0.03; p.y -= 0.1 * dab; p.gripL = p.gripR = 0.8 + 0.2 * dab;
      p.mouth = 0.12 + 0.1 * dab;                                                           // the tip of the tongue of concentration
      react(w, p, dt, g); h.apply(dt);
      h.reach(-1, toWorld(w, lx / sc - 0.2, ly + 3.9, lz - 0.2, _a), toWorld(w, -9, 14, -2, _b));
      h.reach(1, toWorld(w, lx / sc + 0.5, ly + 1.6, lz + 0.1, _a), toWorld(w, 9, 12, -2, _b));
    };
  }
  // 3) saucier on the stove line: stirs, lifts the spoon, blows, tastes, thinks about it
  const bakehouse = !game.app.params?.has('oldset');
  const stations = (s, x) => bakehouse ? [s, { x, z: L.bakery.aisle - L.bakery.cookOffset, group: bakers }] : [s];
  for (const station of stations(S.sauce, L.bakery.sauceX)) {
    const w = make(station !== S.sauce
      ? cook('cookStout', 'handA', 0.99, 0xd6a17a, 0x425932, 0x3d2419, 0x1d685e, WHITE, { trousers: 0x374447 })
      : cook('cookStout', 'cookB', 1.03, 0x8a5a3c, 0x2e1c10, 0x15100d, 0xe9e4d8, 0xb8261b), station.x, station.z, PI, station.group);
    const spoon = mk((b) => PR.ladle(b, 0, 0, 0, { s: 1.2, color: C.steel })); w.h.hold(-1, spoon, [0, -1.7, 0.9], [0.25, 0, 0]);
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, u = (t % 11) / 11;
      HP.stand(p, t); life(w, p, 0.6);
      const taste = pulse(u, 0.5, 0.72, 0.07), think = pulse(u, 0.72, 0.84, 0.04), stir = 1 - Math.max(taste, think);
      p.aRp = lerp(1.05 + 0.12 * wave(t, 5), 1.55, taste); p.aRa = lerp(0.25 + 0.14 * Math.cos(t * 5), -0.25, taste); p.aRe = lerp(1.0, 2.25, taste); p.aRt = -0.5 * taste;
      p.aLp = lerp(0.5, 0.9, taste); p.aLe = lerp(0.9, 1.5, taste); p.aLa = -0.1 * taste;                    // the other hand cups under the spoon
      p.bend = 0.2 * stir + 0.06; p.headP = 0.35 * stir + 0.18 * taste - 0.2 * think; p.mouth = 0.05 + 0.4 * taste * (0.5 + 0.5 * wave(t, 6));
      p.headR += 0.14 * think; p.brow = 0.3 * think - 0.2 * taste; p.lookY = 0.5 * think; p.headY += 0.25 * think;
      if (think > 0.3) { p.aRp = lerp(p.aRp, 0.7, think); p.aRe = lerp(p.aRe, 1.3, think); p.headP += 0.08 * wave(t, 7) * think; }      // a small nod: more salt
      react(w, p, dt, g); h.apply(dt);
    };
  }
  // 4) fry cook: lifts the basket out of the oil, shakes it, hangs it to drain, drops it back
  for (const station of stations(S.fry, L.bakery.fryX)) {
    const w = make(station !== S.fry
      ? cook('cookSlim', 'cookA', 1.02, 0xb97e50, 0x402617, 0x422515, 0xa33627, WHITE, { trousers: 0x493329 })
      : cook('cookSlim', 'cookC', 1.04, 0xe0a984, 0x4f7a55, 0x2a1a10, 0x1f2126, 0x1f2126), station.x, station.z, PI, station.group);
    const basket = mk((b) => {
      for (const [sx, sz, wx, wz] of [[1, 0, 0.08, 3.2], [-1, 0, 0.08, 3.2], [0, 1, 3.2, 0.08], [0, -1, 3.2, 0.08]]) b.add(G.box(wx, 1.6, wz), { pos: [sx * 1.6, 0, sz * 1.6], color: 0x9aa1a6, rough: 0.4, metal: 1 });
      b.add(G.box(3.2, 0.08, 3.2), { pos: [0, -0.8, 0], color: 0x8d9499, rough: 0.45, metal: 1 }); b.add(G.box(2.9, 0.7, 2.9), { pos: [0, -0.4, 0], color: 0xd9a43a, color2: 0xe9c05a, rough: 0.7 });
      b.add(G.capsule(0.14, 4.2, 6, 2), { pos: [0, 0.9, -3.4], rot: [-(H - 0.25), 0, 0], color: 0x1b1b1e, rough: 0.5 });
    });
    w.h.root.add(basket);
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, u = (t % 8) / 8, sc = h.opt.scale;
      HP.stand(p, t); life(w, p, 0.6);
      const up = pulse(u, 0.1, 0.55, 0.1), shake = pulse(u, 0.22, 0.42, 0.05) * wave(t, 21);
      const by = (L.hot.top + 1.2 + up * 3.6 + shake * 0.35) / sc;
      basket.position.set(-2.6 / sc, by, 9.6 / sc + up * 0.4); basket.rotation.set(-0.12 * up + shake * 0.06, 0, shake * 0.05);
      p.bend = 0.22 - 0.1 * up; p.headP = 0.4 - 0.1 * up; p.lean = 0.06; p.y += 0.05 * shake; p.gripR = 1; p.twist = -0.12;
      p.aLp = 0.35 + 0.2 * up; p.aLe = 0.8; p.aLa = 0.25;
      p.eye = 1 - 0.25 * up;                                                                 // squints into the heat
      react(w, p, dt, g); h.apply(dt);
      h.reach(-1, toWorld(w, -2.6 / sc, by + 1.7, 9.6 / sc - 5.2 + up * 0.4, _a), toWorld(w, -10, 12, 0, _b));
    };
  }
  // 5) dishwasher at the sinks: scrubs a plate, dunks it, racks it, reaches for the next
  {
    const w = make({ body: 'cookStout', head: 'handA', scale: 0.99, skin: 0x6f4630, iris: 0x2e1c10, palette: { jacket: 0x9fb2bd, apron: 0x2f3a44, trousers: 0x3a3f48, hair: 0x15100d, hat: 0x2f3a44 }, buttons: null }, S.dish.x, S.dish.z, H);
    const plate = mk((b) => PR.plate(b, 0, 0, 0, { r: 1.9 }), false); w.h.root.add(plate);
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, u = (t % 6.5) / 6.5, sc = h.opt.scale;
      HP.stand(p, t); life(w, p, 0.5);
      const dunk = pulse(u, 0.5, 0.64, 0.06), rack = pulse(u, 0.72, 0.9, 0.07), scrub = 1 - Math.max(dunk, rack) * 1;
      const px = lerp(0.6, -5.5, rack), py = 15.6 - 2.3 * dunk + 1.2 * rack, pz = 6.3 + 0.6 * dunk;
      plate.position.set(px / sc, py / sc, pz / sc); plate.rotation.set(-0.9 + 0.5 * dunk + 0.6 * rack, 0.2, 0.25 * wave(t, 2.3) * scrub); plate.visible = u < 0.9 || u > 0.97;
      p.bend = 0.24 + 0.14 * dunk; p.headP = 0.45; p.twist = -0.55 * rack; p.headY -= 0.3 * rack; p.lean = 0.06; p.gripL = 0.7; p.gripR = 0.6;
      p.y -= 0.12 * dunk;
      react(w, p, dt, g); h.apply(dt);
      h.reach(1, toWorld(w, px / sc + 1.7, py / sc - 0.6, pz / sc - 0.6, _a), toWorld(w, 10, 11, 0, _b));
      const a = t * 9;
      if (rack < 0.3) h.reach(-1, toWorld(w, px / sc - 0.5 + 0.9 * Math.cos(a) * scrub, py / sc + 0.5 + 0.7 * Math.sin(a) * scrub, pz / sc - 1.2, _a), toWorld(w, -10, 11, 0, _b)); else h.ikOff(-1);
    };
  }
  // 6) porter: mops the floor by the store shelves in long S-strokes, wrings, shuffles on
  {
    const w = make({ body: 'cookSlim', head: 'handB', scale: 1.02, skin: 0xe9bd9c, iris: 0x4a2d16, palette: { jacket: 0x7f97a6, apron: 0x39424d, trousers: 0x2b2e36, hair: 0xa9a39a, hat: 0x39424d }, buttons: null }, S.mop.x, S.mop.z, 1.9);
    const mop = mk((b) => {
      b.add(G.cyl(0.17, 0.17, 19, 8), { pos: [0, 9.5, 0], color: C.woodLight, rough: 0.6 });
      b.add(G.rbox(4.2, 0.7, 1.4, 0.3, 2), { pos: [0, 0.35, 0], color: 0xb9b5aa, rough: 0.95 });
      for (let i = 0; i < 9; i++) b.add(G.capsule(0.17, 1.5, 5, 2), { pos: [-1.8 + i * 0.45, 0.2, 0.9], rot: [H - 0.1, 0, (i - 4) * 0.08], color: i % 2 ? 0xc9c5ba : 0xa9a59a, rough: 0.95 });
    });
    scene.add(mop); w.prop = mop;      // (round 3: the story sends him off for clean water - his mop goes with him)
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, sc = h.opt.scale;
      HP.stand(p, t); life(w, p, 0.5);
      const sx = Math.sin(t * 1.5), sz = Math.sin(t * 3.0 + 0.6);
      w.shortK = damp(w.shortK ?? 1, w.short ? 1 : 0, 1.5, dt); const sk = w.shortK, st = startK(w) * w.seen;
      // feet shuffle sideways a little with every few strokes (short ones while the rat's run passes his corner: v69 - he is there
      // now, and his mop keeps to his side of it)
      const head = toWorld(w, sx * lerp(5.2, 3.4, sk), 0, lerp(10.5 + sz * 1.6, 5.0 + sz * 0.8, sk), _c), top = toWorld(w, -1.2 + sx * 1.5, 16.5 / sc, lerp(5.6, 2.6, sk), _d);
      { const m = g.mouse.root.position, r = h.root; let dy = Math.atan2(m.x - r.position.x, m.z - r.position.z) - w.home; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.y = w.home + clamp(dy, -1.3, 1.3) * 0.75 * st; }      // (he wheels round to it)
      if (st > 0) { head.lerp(toWorld(w, 1.6, 7.0 / sc, 4.4, _a), st); top.lerp(toWorld(w, -1.0, 18.0 / sc, 1.2, _a), st); }      // (the start: the mop snatched up off the floor, in front of him)
      mop.position.copy(head); _a.subVectors(top, head).normalize(); mop.quaternion.setFromUnitVectors(_up, _a);
      p.bend = 0.3 + 0.05 * sz; p.twist = 0.4 * sx; p.turn = 0.12 * sx; p.headP = 0.45; p.headY -= 0.2 * sx; p.side = -0.08 * sx; p.lean = 0.1;
      p.lLs = 0.16; p.lRs = 0.16; p.lLk = 0.2 + 0.12 * Math.max(0, sx); p.lRk = 0.2 + 0.12 * Math.max(0, -sx); p.y -= 0.35; p.gripL = p.gripR = 1;
      react(w, p, dt, g); h.apply(dt);
      h.reach(-1, _b.copy(head).lerp(top, 0.98), toWorld(w, -9, 8, 0, _a));
      h.reach(1, _b.copy(head).lerp(top, 0.72), toWorld(w, 9, 7, 2, _a));
    };
  }
  // 7) store porter: carries crates from the walk-in to the shelves and walks back for the next
  {
    const w = make(cook('cookStout', 'cookB', 0.96, 0xd8a47e, 0x3a5a36, 0x5a3418, 0x6b5a3a, 0x8a6a2a), -106, -41.5, -H);
    const A = { x: -106, z: -41.5 }, B = { x: -99.5, z: -3 };
    const crate = mk((b) => { PR.crate(b, 0, 0, 0, { w: 6.6, h: 3.6, d: 4.6 }); PR.tomato(b, -1.8, 3.3, 0.4, 1.2); PR.tomato(b, -0.3, 3.3, -0.6, 1.1); PR.tomato(b, 1.2, 3.4, 0.5, 1.2); PR.pepper(b, 2.2, 3.3, -0.7, 1, C.pepperG); PR.tomato(b, 0.4, 3.3, 0.9, 1.0); });
    w.h.root.add(crate); w.state = 0; w.wait = 1; w.alarm = 26; w.role = 'porter';      // (role: the story holds him at the cooler door while the rat sneaks past: w.hold)
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, sc = h.opt.scale, SPEED = 10.5;
      if (w.hold) { if (w.state === 1 || w.state === 2) w.state = 3; else if (w.state === 0) w.wait = Math.max(w.wait, 0.95); }      // (held: back to the cooler door, and he waits there, a crate in his arms)
      HP.stand(p, t); life(w, p, 0.4);
      let carry = 0, dip = 0;
      if (w.state === 0) { faceTo(w, -H, dt); w.vel = damp(w.vel, 0, 10, dt); w.wait -= dt; dip = pulse(1 - w.wait / 1.8, 0.1, 0.7, 0.25); carry = w.wait < 0.9 ? 1 : 0; if (w.wait <= 0) w.state = 1; }      // picks one up at the cooler door
      else if (w.state === 1) { carry = 1; if (stepTo(w, B.x, B.z, SPEED, dt)) { w.state = 2; w.wait = 2.0; } }
      else if (w.state === 2) { faceTo(w, -H, dt); w.vel = damp(w.vel, 0, 10, dt); w.wait -= dt; dip = pulse(1 - w.wait / 2.0, 0.2, 0.75, 0.25); carry = w.wait > 0.9 ? 1 : 0; if (w.wait <= 0) w.state = 3; }      // slides it onto the shelf
      else { if (stepTo(w, A.x, A.z, SPEED * 1.15, dt)) { w.state = 0; w.wait = 1.8; } }
      legs(w, p, SPEED, dt, carry ? 0 : 1);
      w.carry = damp(w.carry, carry, 9, dt); const c = w.carry;
      crate.visible = carry === 1;
      const cy = (11.6 - dip * 5.5) / sc + p.y * 0.6, cz = (5.4 + dip * 2.2) / sc; crate.position.set(0, cy, cz); crate.rotation.set(0, 0, 0.03 * wave(w.walkPh, 1));
      p.bend += dip * 0.55 + 0.05 * c - 0.1 * c * (1 - dip); p.lLk += dip * 0.5; p.lRk += dip * 0.5; p.lLp += dip * 0.35; p.lRp += dip * 0.35; p.y -= dip * 1.4; p.headP += 0.2 * dip; p.gripL = p.gripR = 0.6 * c;
      react(w, p, dt, g); h.apply(dt);
      if (crate.visible) { h.reach(1, toWorld(w, 3.5, cy + 1.3 / sc, cz, _a), toWorld(w, 11, 9, 0, _b)); h.reach(-1, toWorld(w, -3.5, cy + 1.3 / sc, cz, _a), toWorld(w, -11, 9, 0, _b)); } else { h.ikOff(1); h.ikOff(-1); }
    };
  }
  // 8) the expediter, on the dining-room side of the pass: reads the tickets, calls the orders, slaps the bell
  {
    const w = make(cook('cookStout', 'handA', 1.0, 0xe2ad8a, 0x2e1c10, 0x3a3a3c, 0x16161a, WHITE), S.expo.x, S.expo.z, PI);
    const ticket = mk((b) => b.add(G.box(1.3, 2.6, 0.03), { pos: [0, 0, 0], color: C.paper, rough: 0.8 }), false); w.h.root.add(ticket);
    w.callT = 3 + Math.random() * 4; w.call = 0; w.alarm = 0; w.li = 0;
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, sc = h.opt.scale;
      HP.stand(p, t); life(w, p, 0.8);
      w.callT -= dt; if (w.callT <= 0) {
        w.callT = 7 + Math.random() * 7; w.call = 1.6;
        const m = g.mouse.root.position, hp = h.headPos(_a);
        if (g.state === 'play' && shoutCool <= 0 && Math.hypot(m.x - hp.x, m.z - hp.z) < 62) { const line = ORDERS[w.li++ % ORDERS.length]; shoutCool = 1.5; g.say(line, hp.x, hp.y + 3, hp.z, { life: 1.3, size: 0.55 }); g.audio?.voice('waiter', line, 0.6); }
      }
      const k = smooth(clamp(w.call / 0.3)) * smooth(clamp((1.6 - w.call) / 0.25)); w.call = Math.max(0, w.call - dt);
      const bell = pulse(1 - w.call / 1.6, 0.72, 0.9, 0.06) * (w.call > 0 ? 1 : 0);
      ticket.position.set(2.6 / sc, (17.8 + 1.5 * k) / sc, 5.6 / sc); ticket.rotation.set(-0.5, 0.3, 0.1);
      p.headP = lerp(0.35, -0.12, k); p.headY += lerp(0.25, 0.5 * wave(t, 1.7), k); p.lookY = -0.3 * (1 - k);
      if (k > 0.05) HP.shout(p, t, k * 0.8 * (1 - bell)); p.brow = 0.3 * k;
      p.aRp = lerp(0.3, 1.5, k) - 0.7 * bell; p.aRe = lerp(0.6, 0.5, k) + 0.5 * bell; p.aRa = 0.2 + 0.25 * k; p.aRt = -0.2 * k;     // the free hand cuts the air, then comes down on the bell
      react(w, p, dt, g); h.apply(dt);
      h.reach(1, toWorld(w, 2.9 / sc, (16.6 + 1.5 * k) / sc, 5.2 / sc, _a), toWorld(w, 10, 10, 0, _b));
    };
  }
  // 9-10) waiters: arrive at the pass from the dining room, pick up a plate, carry it away shoulder-high
  const waiter = (look, pocket, spots, speed, delay) => {
    const w = make(look, pocket.x, pocket.z, pocket.x < 0 ? H : -H);
    const dish = mk((b) => PR.pastaDish(b, 0, 0, 0, 1, pocket.x), false); w.h.root.add(dish); dish.visible = false;
    w.walkPh = 0; w.state = 3; w.wait = delay; w.alarm = 0; w.voice = 'waiter';
    w.update = (dt, g) => {
      const h = w.h, p = h.pose, t = w.t, sc = h.opt.scale, spot = spots[w.n % spots.length];
      HP.stand(p, t); life(w, p, 0.5);
      let take = 0;
      if (w.state === 0) { if (stepTo(w, spot, 28.7, speed, dt)) { w.state = 1; w.wait = 2.4; } }
      else if (w.state === 1) { faceTo(w, PI, dt); w.vel = damp(w.vel, 0, 10, dt); w.wait -= dt; take = pulse(1 - w.wait / 2.4, 0.25, 0.7, 0.2); if (w.wait < 1.1) dish.visible = true; if (w.wait <= 0) w.state = 2; }
      else if (w.state === 2) { if (stepTo(w, pocket.x, pocket.z, speed, dt)) { w.state = 3; w.wait = 2 + Math.random() * 5; w.n++; dish.visible = false; } }
      else { w.vel = damp(w.vel, 0, 10, dt); w.wait -= dt; if (w.wait <= 0) w.state = 0; }
      legs(w, p, speed, dt, 1);
      const hold = dish.visible ? 1 : 0; w.carry = damp(w.carry, hold, 6, dt);
      const dy = lerp(15.5, 21.5, w.carry * (1 - take)), dz = lerp(6.4, 3.2, w.carry * (1 - take));
      dish.position.set(4.2 / sc, dy / sc + p.y * 0.5, dz / sc);
      p.bend += 0.2 * take; p.aRp = lerp(p.aRp, 1.1, take); p.aRe = lerp(p.aRe, 0.5, take); p.headP += 0.25 * take; p.gripL = 0.3;
      react(w, p, dt, g); h.apply(dt);
      if (dish.visible || take > 0.05) h.reach(1, toWorld(w, 4.2 / sc, dy / sc - 0.5, dz / sc - 0.6, _a), toWorld(w, 12, 8, -2, _b)); else h.ikOff(1);
    };
    return w;
  };
  const waiterLook = (head, scale, skin, hair, iris) => ({ body: 'waiter', head, scale, skin, iris, palette: { jacket: WHITE, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair }, buttons: null });
  waiter(waiterLook('waiter', 1.02, 0xf0c9a8, 0x3a2414, 0x3d6f8f), { x: -106.3, z: 32.5 }, [-78.4, -51.2, -64.8], 12.5, 1.5);
  waiter(waiterLook('cookC', 0.96, 0xa8714c, 0x15100d, 0x2e1c10), { x: 43.3, z: 32 }, [16.8, 3.2, 30.4], 11.5, 5);

  // Preserve the original kitchen cast order and reaction styles.
  list.push(...bakers);
  // each man starts in his own way (HP.startle: 0 thrown back, 1 recoiling, 2 shrinking) and with his own hand
  list.forEach((w, i) => { w.fright = { style: [1, 0, 2, 0, 1, 2, 1, 0, 2, 0][i % 10], side: i % 2 ? 1 : -1, amp: 0.9 + 0.1 * (i % 3) }; });
  // ------------------------------------------------------------------ per frame
  const cp = new THREE.Vector3();
  return {
    workers: list,
    update(dt, g) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.05); shoutCool = Math.max(0, shoutCool - dt);
      cp.copy(g.app.camera.position);
      for (let i = 0; i < list.length; i++) {
        const w = list[i], r = w.h.root.position;
        w.t += dt;
        const cd = Math.hypot(r.x - cp.x, r.z - cp.z), far = cd > 150; w.h.farLod = cd > 27;
        // off-screen people keep walking their rounds but skip the expensive acting every other frame
        if ((far || !w.h.skin.visible) && ((w.skip = !w.skip))) { w.t += 0; w.lag = (w.lag || 0) + dt; continue; }
        const d2 = dt + (w.lag || 0); w.lag = 0;
        w.update(Math.min(d2, 0.1), g);
      }
    },
  };
}
const SHOUTS = ['MAMMA MIA!', 'UN TOPO!', 'ODDIO!', 'CHE SCHIFO!', 'MADONNA!', 'PRENDILO!', 'EHI! LADRO!'];
const ORDERS = ['DUE CARBONARA!', 'TAVOLO SEI!', 'VIA! VIA!', 'UN RISOTTO!', 'TRE MARGHERITA!', 'SERVIZIO!', 'FORZA RAGAZZI!'];
