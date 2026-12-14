import * as T from 'three';
import { makeCast } from '../world/cast.js';
import { HP } from '../world/human.js';
import { lookAt } from '../game/actors.js';
import { smooth, lerp } from '../engine/util.js';
import { S, point, flight } from './route.js';

const PI = Math.PI;
export class Company {
  constructor(game) {
    this.game = game;
    const cast = makeCast(game.app.models);
    this.chef = cast.chef();
    game.scene.add(this.chef.root);
    this.staff = [
      ['cookA', -43, -57, 0],
      ['cookB', 10, -58, 0],
      ['cookC', -73, -7, 1.3],
      ['waiterA', 34, 10, 0],
      ['cookA', -46, -22, 0],
      ['waiterK', 53, 64, 1.4],
    ].map(([type, x, z, yaw]) => {
      const h = cast[type]();
      game.scene.add(h.root);
      h.root.position.set(x, 0, z);
      h.root.rotation.y = yaw;
      return h;
    });
    this.target = new T.Vector3();
    this.phase = 0;
  }
  update(dt) {
    const { game: g, chef: h } = this,
      { s, t } = g;
    const pos = g.mouse.root.position;
    this.staff.forEach((a, i) => {
      const dist = a.root.position.distanceTo(pos);
      a.root.visible = dist < 61;
      if (!a.root.visible) return;
      a.setLod(dist > 31);
      a.setShadows(dist < 29);
      const p = a.pose,
        k = smooth((32 - dist) / 15);
      HP.stand(p, t + i);
      p.aLp = 1.12 + Math.sin(t * 4 + i) * 0.17 + k;
      p.aLa = 0.3 * k;
      p.aLe = 1.22 - 0.6 * k;
      p.aRp = 1.0 + 0.36 * Math.sin(t * 5 + i) + 0.7 * k;
      p.aRe = 0.8;
      p.bend += 0.16;
      p.eye += 0.28 * k;
      p.mouth += 0.48 * k;
      lookAt(a, pos, k);
      a.apply();
    });

    // The chef runs the other side of the worktop while the mouse is on it.
    // On the floor he takes the long route when the mouse ducks into the cabinet.
    const r = h.root,
      p = h.pose,
      u = flight(s);
    const turn = smooth((s - S.chef + 4) / 43);
    const slap = smooth((s - S.bowl + 12) / 9) * (1 - smooth((s - S.bowl) / 7));
    const acting = s < S.bowl + 12;
    const close = g.danger > 0;

    const corridor = s > S.door - 5;
    r.visible = s > S.board - 12 && s < S.end - 5;
    if (!r.visible) return;
    if (g.state === 'caught') {
      const f = point(s);
      r.position.set(pos.x - f.fx * 5, 0, pos.z - f.fz * 5);
      r.rotation.y = f.heading;
    } else if (s < S.bowl) {
      const x = -8 + 46 * turn;
      r.position.set(x, 0, -28.8);
      r.rotation.y = PI - 1.43 * Math.sin(PI * turn);
    } else if (u < 1) {
      // Stay by the basin while the view sweeps round the outside of the landing.
      const k = smooth(u / 0.68);
      r.position.set(38 - 11 * k, 0, -28.8 - 1.6 * k + 4 * Math.sin(PI * k));
      r.rotation.y = PI - PI * 0.44 * k;
    } else {
      // He's cut him off. The trolley rolls into the chef's lane while the mouse
      // can dodge to the left, buying the few strides needed for the shortcut.
      const wait = smooth((s - S.landing) / 28);
      const pursuit = Math.max(0, s - S.cart - 6);
      const z = -30.4 - 1.25 * wait + 7.5 * smooth(pursuit / 25);
      r.position.set(27 - 5.3 * wait - Math.min(64, 0.91 * pursuit), 0, z);
      r.rotation.y = PI * 0.56 - PI * 1.06 * smooth((s - S.landing) / 39);
    }
    const slipK = corridor ? 0 : Math.sin(PI * smooth((s - S.beam - 2) / 18));
    const rush = acting ? Math.sin(PI * turn) : 1;
    this.phase += dt * (5.2 + 5.9 * rush);
    if (rush > 0.07) HP.run(p, this.phase, rush);
    else HP.stand(p, t);
    const alert = smooth((s - S.wheels + 7) / 13);
    lookAt(h, pos, alert);
    if (alert) HP.shout(p, t, alert);
    if (acting) {
      p.bend += 0.21 + slap * 0.46;
      p.y -= slap * 2;
      p.aRp += alert * (1 - rush) * 1.5;
      p.aRe += 0.82 * (1 - rush);
      p.aLp += slap * 1.2;
      p.aLa += slap * 0.45;
    } else {
      p.bend += 0.18;
      p.lean += 0.12 - 0.8 * slipK;
      p.y -= slipK * 3.5;
      p.aRa += slipK * 1.3;
      p.aLa += slipK * 1.3;
      if (close) {
        p.aLp = 1.6;
        p.aLe = 0.32;
        p.bend += 0.3;
      }
    }
    if (u > 0 && u < 1) {
      // He recoils from the burst of tomatoes, lifting his head and both arms.
      const recoil = smooth(u / 0.16) * (1 - smooth((u - 0.48) / 0.33));
      p.lean = lerp(p.lean, -0.14, recoil);
      p.bend = lerp(p.bend, -0.16, recoil);
      p.headP -= 0.2 * recoil;
      p.aRa += recoil * 1.18;
      p.aLa += recoil;
    }
    h.setLod(r.position.distanceTo(pos) > 52);
    h.setShadows(true);
    h.apply();
    if (slap > 0.01) {
      this.target.set(37.6, 14.1, -37.4 + 7 * smooth(u / 0.16));
      const hand = h.handPos(1);
      hand.lerp(this.target, slap);
      h.reach(1, hand);
    } else h.ikOff(1);
    // A human at full height behind the lens would fill the entire view.
    if (s > S.out + 12 || (s > S.cart + 3 && s < S.beam - 14)) r.visible = false;
    if (g.state === 'caught') {
      r.visible = true;
      this.target.copy(pos);
      this.target.y += 1;
      h.reach(1, this.target);
    }
  }
}
