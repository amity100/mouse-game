// A PERSON IN THE FILM: one of the cast, moved by recorded human motion (world/motion.js) - with what is in his hands, what he says, what he looks at,
// and what of him is dangerous. Nobody here waits for the rat on a mark: they are at work, they see him, they lose their heads.
//
//   const chef = new Actor(game, X.chef.h, { voice: 'chef', seed: 3 });
//   chef.enter(38, -30, Math.PI, 'idle_a');            a cut: only while nobody is looking there
//   chef.take();                                        ... or he is taken over where he stands (one of the crowd, who has been working there all along)
//   chef.hold('R', panMesh, HOLD.pan);                  something in his hand; chef.letGo('R', 'pan', { v }) - it flies, falls, rings (debris.js)
//   chef.say('FERMATI!');  chef.look(point);  chef.m    the Mover: play, walkTo, hit, lookAt, handTo ...
//   hazards.push(chef.blow(path, { s, lat, lanes, clip: 'smash_a', time: 1.1, tool: PAN }))      a blow of his, where his hand really is
import * as THREE from 'three';
import { Mover } from '../world/motion.js';
import { V, Blow } from './stage.js';
import { clamp } from '../engine/util.js';
import { L } from '../world/layout.js';

const _sc = {}, _a = V(), _b = V(), _q = new THREE.Quaternion(), _s = V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _f = V(), _d = V(), _qh = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qi = new THREE.Quaternion();

/** how a thing lies in a hand: pos / rot of its origin in the hand's own frame (fingers -y, palm +z, thumb: +x on the left hand, -x on the right). Made for the right hand */
export const HOLD = {
  // (a pan, a saucepan, a ladle: built with the handle along +x from its middle: turned round, so that the pan is on the thumb's side - as one holds a hammer)
  // reach: how far from the pan's middle he holds it; there the handle is `up` above the pan's middle and rises by the angle `rise`: it is the handle that lies in the fist
  pan: (reach, up = 0.9, rise = 0.126) => { const c = Math.cos(rise), s = Math.sin(rise); return { pos: [-(reach * c + up * s), -1.6 - (up * c - reach * s), 0.5], rot: [0, 0, -rise] }; },
};

export class Actor {
  constructor(game, h, o = {}) {
    this.game = game; this.h = h; this.voice = o.voice || 'cook'; this.power = o.power ?? 1; this.seed = o.seed ?? 1; this.rest = o.rest || 'idle_a'; this.worker = o.worker || null;
    this.on = false; this.keep = !!o.keep; this.hand = { L: null, R: null }; this.vel = { L: V(), R: V() }; this.at = { L: V(), R: V() }; this.fresh = true; this.said = {};
    if (!h.root.parent) game.scene.add(h.root); if (!o.worker && !o.standing) h.root.visible = false; { const r = h.root; this.home = { x: r.position.x, z: r.position.z, yaw: r.rotation.y }; }
  }
  /** what moves him */
  get m() { return this._m || (this._m = new Mover(this.h, this.game.app.motion, { seed: this.seed, rest: this.rest })); }
  get pos() { return this.h.root.position; }
  /** on stage, put there at once */
  enter(x, z, heading, clip = this.rest, o = {}) {
    const m = this.m; this.on = true; this.h._film = true; this.h._lensHid = false; this.tools(false); this.h.root.visible = true; this.h.root.rotation.set(0, heading, 0); this.fresh = true; this.ps = undefined; this.run = null;
    m.lookAt(null); m.lean(0, 0); m.sway(0); m.handTo('L', null); m.handTo('R', null); m.bothHands(null); m.keepLevel('L', 0); m.keepLevel('R', 0); m.hush(null, 0); m.face.mouth = m.face.brow = m.face.eye = null;
    m.place(x, z, heading, o.y ?? 0); m.play(clip, { fade: 0, ...o }); m.update(0); return this;
  }
  /** taken over where he stands (from his own work: the crowd's, a chapter's before) */
  take(clip = this.rest, o = {}) {
    if (this.on) return this; const m = this.m, r = this.h.root; this.on = true; this.h._film = true; this.fresh = true; this.h.ikOff?.(1); this.h.ikOff?.(-1);
    m.x = r.position.x; m.z = r.position.z; m.y = r.position.y; m.yaw = r.rotation.y; m._seen(); m.play(clip, { fade: 0.25, ...o }); return this;
  }
  /** what one of the crowd works with (a piping bag, a frying basket): put away while the film has him (o.keep: he runs with it in his hand) */
  tools(v) { if (!this.worker || this.keep) return; if (!this._tools) { this._tools = []; this.h.root.traverse((c) => { if (c.userData.tool) this._tools.push(c); }); } for (const t of this._tools) t.visible = v; }
  /** off again: hidden (one of the cast) or given back to his work (one of the crowd) */
  leave() {
    if (!this.on) return; this.on = false; this.h._film = false; this.staring = null; this.said = {}; this.ps = undefined; this.run = null; const m = this.m; m.shape('L', null); m.shape('R', null);
    this.tools(true);
    if (this.worker) { this.h.root.position.set(this.home.x, 0, this.home.z); this.h.root.rotation.set(0, this.home.yaw, 0); } else this.h.root.visible = false;
    for (const s of ['L', 'R']) if (this.hand[s]) this.hand[s].g.visible = !!this.hand[s].stay;
  }
  /** once a frame, after the scene has told him what to do */
  update(dt) {
    if (!this.on) return; const m = this.m, c = this.game.app.camera.position, r = this.h.root.position, d = Math.hypot(r.x - c.x, r.z - c.z); m.distance(d); this.h.farLod = d > 34; m.update(dt);
    for (const s of ['L', 'R']) if (this.hand[s] && dt > 0) { const p = m.handPos(s, _a); if (!this.fresh) this.vel[s].copy(p).sub(this.at[s]).divideScalar(dt); this.at[s].copy(p); }
    if (this.staring) this._stare(dt); if (dt > 0) this.fresh = false;
  }
  /** his FACE turned right to a point, however he stands or kneels: more than the neck does by itself (`look` is enough for everything but a close-up). null: no more */
  stare(point, o = {}) { if (!point && !this.staring) return; const S = this.staring || (this.staring = { w: 0 }); S.at = point; S.rate = o.rate ?? 7; S.chest = o.chest ?? 0.25; S.max = o.max ?? 1.35; }
  _stare(dt) {
    const S = this.staring, B = this.h.B; S.w += ((S.at ? 1 : 0) - S.w) * (1 - Math.exp(-S.rate * dt)); if (!S.at && S.w < 0.01) { this.staring = null; return; } if (S.at) (S.p ||= V()).copy(S.at);
    for (const [bone, k] of [[B.chest, S.chest], [B.head, 1]]) {
      B.head.updateWorldMatrix(true, false); _m.copy(B.head.matrixWorld).decompose(_a, _q, _s); _f.set(0, 0, 1).applyQuaternion(_q); _d.copy(S.p).sub(_a).normalize();
      _qh.setFromUnitVectors(_f, _d); const ang = 2 * Math.acos(Math.min(1, Math.abs(_qh.w))), u = (ang > 1e-4 ? Math.min(1, S.max / ang) : 1) * S.w * k; _qi.identity().slerp(_qh, u);
      bone.getWorldQuaternion(_q).premultiply(_qi); bone.parent.getWorldQuaternion(_qp).invert(); bone.quaternion.copy(_qp.multiply(_q));
    }
  }

  // ------------------------------------------------------------------ what he has in his hands
  /** puts a thing into his hand ('L' | 'R'). how: { pos, rot } (see HOLD); o.shape: how the fingers lie round it; o.stay: it stays there when he goes off */
  hold(side, mesh, how, o = {}) {
    let H = this.hand[side]; if (H && H.mesh === mesh) { H.g.visible = mesh.visible = true; this.m.shape(side, o.shape || H.shape); return mesh; }
    if (H) H.g.visible = false; const g = this.h.hold(side === 'L' ? 1 : -1, mesh, how.pos, how.rot || [0, 0, 0]); this.hand[side] = { g, mesh, shape: o.shape || 'grip', stay: o.stay }; this.m.shape(side, o.shape || 'grip'); return mesh;
  }
  /** a point of the thing in his hand, in the hand's own frame (what m.hit wants to know: tool.tip). p: in the thing's frame */
  tip(side, p = [0, 0, 0]) { const H = this.hand[side], bone = this.h.B[side === 'L' ? 'handL' : 'handR']; H.mesh.updateWorldMatrix(true, false); bone.updateWorldMatrix(true, false); return bone.worldToLocal(_a.set(...p).applyMatrix4(H.mesh.matrixWorld)).toArray(); }
  /** the first of these movements that there is (families too) */
  has(...names) { const L = this.m.lib; for (const n of names) if (L.has(n) || L.pick(n, this.seed)) return n; return this.rest; }
  /** plays the first of these movements that there is (a mark it does not have is left out) */
  play(names, o = {}) { const n = this.has(...[].concat(names)), L = this.m.lib, c = L.clips[L.has(n) ? n : L.pick(n, this.seed)]; if (o.marker && c?.marks[o.marker] === undefined) { o = { ...o }; delete o.marker; delete o.by; } return this.m.play(n, o); }
  /** nothing in it any more */
  empty(side) { const H = this.hand[side]; if (H) H.g.visible = false; this.m.shape(side, null); }
  /** it leaves his hand and is a body of its own: with the hand's own speed (o.k: how much of it), or with o.v. name: its kind (debris.js). Returns the body */
  letGo(side, name, o = {}) {
    const H = this.hand[side]; if (!H || !H.g.visible) return null; H.mesh.updateWorldMatrix(true, false); H.mesh.matrixWorld.decompose(_a, _q, _s);
    const v = o.v ? _b.copy(o.v) : _b.copy(this.vel[side]).multiplyScalar(o.k ?? 1).clampLength(0, o.max ?? 60), D = this.game.debris; this.empty(side);
    return D.spawn(name, _a.clone(), v.clone(), o.w || V((D.rnd() - 0.5) * 12, (D.rnd() - 0.5) * 8, (D.rnd() - 0.5) * 12), { q: _q.clone(), scale: o.scale ?? 1, ...o });
  }

  // ------------------------------------------------------------------ what he says, what he looks at
  /** a line, shouted from where he is. o: power, size, life, key (said only once per scene under that key), role (another voice), quiet: only heard, no bubble */
  say(text, o = {}) {
    const k = o.key || text; if (this.said[k]) return; this.said[k] = true; const p = this.m.headPos(_a), g = this.game;
    if (!o.quiet) { const q = g.screen(p.x, p.y + 3.2, p.z, _sc); if (o.at) { q.x = o.at[0]; q.y = o.at[1]; } else if (q.behind || q.off || q.y > 0.46) { q.x = clamp(q.behind ? 1 - q.x : q.x, 0.3, 0.7); q.y = 0.17; } else if (g.app.camera.position.distanceTo(p) < 40) { q.x = clamp(q.x + (q.x < 0.5 ? 0.3 : -0.3), 0.28, 0.72); q.y += 0.04; } g.ui.clearBubbles(); g.ui.bubble(text, q.x, Math.min(q.y, 0.4), { life: 1.0, size: 0.9, kind: 'shout', ...o }); } g.audio?.voice(o.role || this.voice, text, o.power ?? this.power, this.pos);
  }
  look(point, w = 1, o) { this.m.lookAt(point, w, o); }

  // ------------------------------------------------------------------ after him
  /** he follows the route, `gap` units behind the place s, at whatever speed that takes (o: lat, style, base: the runner's speed, max, rest: how long he needs after a blow, from: where on the route he is now). Not while a blow is under way */
  pursue(path, s, gap, dt, o = {}) {
    const m = this.m, p = this.pos, f = this._pf || (this._pf = {}); if (this.ps === undefined || this.pp !== path) { this.ps = o.from ?? path.nearest(p.x, p.z); this.pp = path; this.run = null; }
    this.ps = clamp(this.ps, 0, path.length); path.at(this.ps, f); this.ps += (p.x - f.x) * f.fx + (p.z - f.z) * f.fz;      // (where he is along it: he never moves far in a frame; before its beginning it is less than nothing)
    const b = m.blow; if (b) { this.since = b.hit ? (this.since || 0) + dt : 0; this.run = null; if (!b.hit || this.since < (o.rest ?? 0.3)) return; }
    const lat = o.lat || 0; if (!this.run || m.way !== this.run || Math.abs(lat - this.runLat) > 0.9) { const pts = []; this.runLat = lat; for (let k = this.ps + 8; k < Math.min(path.length, this.ps + 90); k += 8) { path.at(k, f); pts.push([f.x + f.rx * lat, f.z + f.rz * lat]); } if (!pts.length) return; this.run = m.walkAlong(pts, { style: o.style, speed: o.base ?? 17, stop: false, round: 6, fade: 0.22 }); }
    this.run.speed = clamp((o.base ?? 17) + (s - gap - this.ps) * 2.8, 5, o.max ?? 42);
  }

  // ------------------------------------------------------------------ what of him is dangerous
  /**
   * A blow of his as a threat on the way. o: { s, lat (where it comes down, + the rat's right) | aim: 'player' (on the line he is on when it is locked, lockAt seconds before: there is always one free line right beside him), lanes, kind ('lane' | 'low' | 'high'), clip,
   *   time: how long before the contact he begins, tool: { tip: [x, y, z] in the hand's frame, body(): capsules in the world }, side, step (how far he may go for it), y (height of the contact),
   *   from / until: the seconds round the contact in which it hurts, onWind(game), onHit(game, clip), when(tti): may he begin? }
   */
  blow(path, o) {
    const A = this, T = V(), f = {}, lw = path.lw || L.lane, mine = o.aim === 'player'; let b = null, begun = false, sd = 1, lat = o.lat ?? 0;
    // (in the middle: it takes the middle and one side. At the edge: the edge only)
    const pick = (l) => { lat = l ? l * (lw + (o.over ?? 0.7)) : sd * (o.off ?? 0.85); return l ? [l] : [0, sd]; };
    const place = (lat) => { path.at(o.s + (o.ahead || 0), f); T.set(f.x + f.rx * lat, f.y + (o.y ?? 0.35), f.z + f.rz * lat); };
    const h = new Blow(this.game, path, {
      tele: 1.05, how: 'flat', ...(mine ? { lockAt: 0.95 } : {}), ...o, lanes: o.lanes || [0],
      perform(tti, dt, game, clip) {
        if (tti <= o.time && !begun && (o.when ? o.when(tti, game) : true)) {
          begun = true; if (tti < 0.25 || !A.on) return; if (mine) { sd = game.rng() < 0.5 ? -1 : 1; if (!this.locked) pick(game.player.lane); } place(lat); this.T = T;
          const tool = o.tool && { ...o.tool, tip: typeof o.tool.tip === 'function' ? o.tool.tip() : o.tool.tip };
          b = A.m.hit(o.clip, { target: T, time: tti, tool, side: o.side, step: o.step ?? 14, fade: o.fade ?? 0.25, reach: o.reach, onHit: () => o.onHit?.(game, clip, h) }); this.b = b; o.onWind?.(game, clip, h);
        }
        if (b && !b.hit) { b.time = Math.max(0.001, tti); if (mine) { if (!this.locked) pick(game.player.lane); place(lat); } }
        o.during?.(tti, dt, game, clip, h);
      },
      body(tti) { return b && tti < (o.from ?? 0.12) && tti > -(o.until ?? 0.3) ? (o.tool?.body || o.body)?.(A) : null; },
      restore() { b = null; begun = false; this.b = null; o.restore?.(); },
    });
    if (mine) h.pickLanes = (l) => pick(l); h.actor = this; return h;
  }
}

/** the parts of a flat round thing that hurt (a pan, a lid, a tray): three bars across it, where it is just now. obj: its mesh, lying flat round its own y axis */
export function discBody(obj, r, thick = 0.3, at = [0, 0, 0]) {
  const out = [0, 1, 2].map(() => ({ a: V(), b: V(), r: thick }));
  return () => { obj.updateWorldMatrix(true, false); for (let i = 0; i < 3; i++) { const c = Math.cos(i * 1.0472) * r * 0.9, s = Math.sin(i * 1.0472) * r * 0.9; out[i].a.set(at[0] + c, at[1], at[2] + s).applyMatrix4(obj.matrixWorld); out[i].b.set(at[0] - c, at[1], at[2] - s).applyMatrix4(obj.matrixWorld); } return out; };
}
/** a stick (a rolling pin, a broom, a bar): from p to q in the mesh's own frame */
export function barBody(obj, p, q, r) { const out = [{ a: V(), b: V(), r }]; return () => { obj.updateWorldMatrix(true, false); out[0].a.set(...p).applyMatrix4(obj.matrixWorld); out[0].b.set(...q).applyMatrix4(obj.matrixWorld); return out; }; }
/** his feet and shins, where they stand */
export function legsBody(A, r = 1.0) {
  const out = [0, 1].map(() => ({ a: V(), b: V(), r })), B = A.h.B;
  return () => { ['L', 'R'].forEach((s, i) => { const F = B['ankle' + s], K = B['knee' + s]; F.updateWorldMatrix(true, false); out[i].a.setFromMatrixPosition(F.matrixWorld); out[i].b.setFromMatrixPosition(K.matrixWorld); }); return out; };
}
/** his two hands */
export function handsBody(A, r = 0.9) { const out = [0, 1].map(() => ({ a: V(), b: V(), r })); return () => { ['L', 'R'].forEach((s, i) => { A.m.handPos(s, out[i].a); out[i].b.copy(out[i].a); }); return out; }; }
