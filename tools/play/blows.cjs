// node tools/play/blows.cjs <seeds=1-3> [fps=60] [--step=0.1] [--json=out.json] : THE STOREROOM BLOWS, checked by brute force (the owner:
// (GHOST = died with the weapon short of him in the frame he died in - the world stops there; THROUGH = lived, the weapon passed through
// him; clear@ = the swipe times at which the weapon never comes within TOL of him, had he run on)
// "at about the third blow it always hits ... even when you dodge and they don't really touch it"). The bots all play the hint's own
// answer, so they never see this; here every blow is met every way a player might meet it:
//   blow      B2 swat (the pan) / B1 pin (overhead) / B3 bat (the flat swing) / B4 grab (the dive and the sweep of the arm)
//   x lane    the lane he is in as it comes: -1 / 0 / +1
//   x answer  nothing / left / right / jump / slide
//   x when    the swipe made 1.3 .. 0.1 s before the blow (every --step s)
// Only that blow can fail him in a trial (the others are switched off for it: their men still play, on the rat's z). For every
// trial: did he die, and the CLOSEST the weapon (the pin, the pan, the striking hand and forearm) came to his body (hips to nose, a
// capsule) up to the moment he died (or over the whole blow, if he lived), and where on the screen that was. Rules (the brief):
//   * no death without real contact (closest > TOL: a GHOST death)
//   * a move that physically clears the weapon survives (lived, or died with contact)
//   * each blow has at least one clear escape (an answer that lives from a reasonable time)
// Then the cause on screen at warning time: on a continuous autopilot run through the room, the screen x of each striker's head and
// of his weapon at the moment the blow is set (tti = its tele), and 0.4 s later.
const { open } = require('./serve.cjs');
const fs = require('node:fs');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const pos = args.filter((a) => !a.startsWith('--'));
  const seeds = (pos[0] || '1-3').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const fps = +(pos[1] || 60), step = +(opt.step || 0.1), TOL = 0.35, DEEP = 0.2;      // (DEEP: storeroom.js CT.deep - where the rule says safe, only a blow this far into him lands; less is a graze)
  const S = await open(); const all = [];
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(S.url(`?shot=1&q=low&pr=0.3&seed=${seed}&nobot=1&lives=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    if (opt.cause) await p.evaluate(() => { window.__causeOnly = true; });
    const r = await p.evaluate(([fps, step, TOL]) => {
      const a = window.__app, g = a.game, cam = a.camera, THREE = a.THREE || null;
      g.startRun(false);
      const si = g.clips.findIndex((c) => c.name === 'storeroom'), clip = g.clips[si], SP = clip.speed, SR = window.__SR;
      const H = clip.hazards.slice();      // [B2 swat, B1 pin, B3 bat, B4 grab] in creation order
      const byTime = H.slice().sort((x, y) => x.sHit - y.sHit);
      const hb = g.people.find((h) => h.tag === 'screamer'), ca = g.people.find((h) => h.tag === 'shoutsBack');
      const pin = g.scene.getObjectByName('storePin'), pan = g.scene.getObjectByName('storePan'), m = g.mouse;
      const V = () => pin.position.clone().set(0, 0, 0);
      const _a = V(), _b = V(), _c = V(), _q = pin.quaternion.clone(), _x = V();
      // ---- the weapon of each blow, as spheres (centre, radius) in the world, now
      const pinSpheres = (out) => { _x.set(1, 0, 0).applyQuaternion(pin.quaternion); const k = pin.scale.x; for (let i = -2; i <= 2; i++) out.push([pin.position.clone().addScaledVector(_x, i * 0.6 * k), 0.52 * k]); for (const sx of [-1, 1]) for (const d of [1.75, 2.3]) out.push([pin.position.clone().addScaledVector(_x, sx * d * k), 0.2 * k]); };
      const panSpheres = (out) => { const k = pan.scale.x, up = V().set(0, 1, 0).applyQuaternion(pan.quaternion), ax = V().set(1, 0, 0).applyQuaternion(pan.quaternion), az = V().crossVectors(ax, up); const c = pan.position.clone().addScaledVector(up, 0.65 * k); out.push([c.clone(), 0.75 * k]); for (let j = 0; j < 8; j++) { const t = j * Math.PI / 4; out.push([c.clone().addScaledVector(ax, Math.cos(t) * 1.05 * k).addScaledVector(az, Math.sin(t) * 1.05 * k), 0.55 * k]); } };
      const armSpheres = (h, side, out) => { const arm = h.j.arms[side > 0 ? 0 : 1]; arm.el.updateWorldMatrix(true, false); const E = V().setFromMatrixPosition(arm.el.matrixWorld), Hn = h.handPos(side, V()); const s = h.opt.scale; for (let i = 0; i <= 4; i++) out.push([E.clone().lerp(Hn, i / 4), (i === 4 ? 0.95 : 0.7) * s]); };
      const weapon = (i, out) => {
        out.length = 0; const hz = H[i];
        if (hz.type === 'swat') { if (pan.visible) panSpheres(out); armSpheres(ca, -1, out); armSpheres(ca, 1, out); }
        else if (hz.type === 'pin' || hz.type === 'bat') { if (pin.visible) pinSpheres(out); armSpheres(hb, 1, out); armSpheres(hb, -1, out); }
        else { armSpheres(ca, -1, out); armSpheres(ca, 1, out); }
        return out;
      };
      // ---- his body: hips to the tip of his nose, a chain of spheres (his pose: run, jump, slide)
      // (the game's own body for the rat - SR.BODY: spheres inside his mesh, where he is on the path, his lane offset and height)
      const body = (out) => { out.length = 0; const pl = g.player, c = g.clip, f = c.path.at(c.s, {}), k = m.size / 2.64, B = pl.sliding || pl.coil ? SR.BODY.low : SR.BODY.stand; for (let j = 0; j < 6; j++) { const a = (SR.BODY.a0 + j * SR.BODY.da) * k; out.push([V().set(f.x + f.rx * pl.x + f.fx * a, f.y + pl.y + B[0] * k, f.z + f.rz * pl.x + f.fz * a), B[1] * k]); } return out; };
      const WS = [], BS = [];
      const closest = (i) => { weapon(i, WS); body(BS); let best = 1e9, at = null, wi = -1; WS.forEach(([c1, r1], k) => { for (const [c2, r2] of BS) { const d = c1.distanceTo(c2) - r1 - r2; if (d < best) { best = d; at = c1; wi = k; } } }); return { d: best, at, part: partName(i, wi) }; };
      const partName = (i, k) => { const t = H[i].type; if (t === 'pin' || t === 'bat') return k < 5 ? 'pin barrel' : k < 9 ? 'pin handle' : k < 14 ? 'left forearm' : 'right forearm'; if (t === 'swat') { const np = pan.visible ? 9 : 0; return k < np ? 'pan' : k < np + 5 ? 'left forearm' : 'right forearm'; } return k < 5 ? 'left forearm' : 'right forearm'; };
      const scr = (v) => { const pr = v.clone().project(cam); return { x: pr.x, y: pr.y, on: pr.z < 1 && Math.abs(pr.x) <= 1 && Math.abs(pr.y) <= 1 }; };
      const names = { swat: 'B2 swat', pin: 'B1 pin', bat: 'B3 bat', grab: 'B4 grab' };
      const res = [], dt = 1 / fps;
      const times = []; for (let t = 1.3; t > 0.05; t -= step) times.push(+t.toFixed(2));
      for (const hz of (window.__causeOnly ? [] : byTime)) {
        const i = H.indexOf(hz), s0 = hz.sHit - 1.7 * SP;
        for (const lane of [-1, 0, 1]) for (const resp of ['none', 'left', 'right', 'up', 'down']) for (const at of resp === 'none' ? [0] : times) {
          for (const o of H) o.off = o !== hz;
          g.state = 'play'; g.ci = si; g.clip = clip; g.fails = 0; clip.enter(s0); g.player.reset(lane); g.director.cut();
          // (the fail is caught, not played: he runs on, the world goes on - so the trial sees both what the rule did and what the
          // weapon really did. In the game the world stops with the rat at the fail: what is seen is the picture up to that frame)
          let part = '', done = false, min = 1e9, minT = 0, deathT = null, deathD = null, deathScr = null, lockLane = null, seen = 1e9, contactT = null, phys = 1e9;
          const real = g.fail; g.fail = (kind, info) => { if (deathT === null && info?.hazard === hz) deathT = (hz.sHit - clip.s) / SP; };
          for (let f = 0; f < 3 * fps && g.clip === clip; f++) {
            const tti = (hz.sHit - clip.s) / SP;
            if (!done && resp !== 'none' && tti <= at) { done = true; g.player.input(resp); }
            const dead0 = deathT !== null; g.update(dt);
            if (hz.locked && lockLane === null) lockLane = hz.lanes.slice();
            const tt = (hz.sHit - clip.s) / SP;
            if (tt < 0.7 && tt > -0.5) { cam.updateMatrixWorld(); const c = closest(i); if (c.d < phys) { phys = c.d; part = c.part; } if (c.d < 0 && contactT === null) contactT = tt; if (!dead0) { if (c.d < seen) seen = c.d; } if (deathT !== null && !dead0) { deathD = c.d; deathScr = scr(c.at); } if (c.d < min) { min = c.d; minT = tt; } }
            if (tt < -0.45) break;
          }
          g.fail = real; g.state = 'play';
          res.push({ blow: names[hz.type], part, lane, resp, at, died: deathT !== null, deathT, closest: +seen.toFixed(2), phys: +phys.toFixed(2), contactT, closestT: +minT.toFixed(2), deathD: deathD === null ? null : +deathD.toFixed(2), onScreen: deathScr ? deathScr.on : null, sx: deathScr ? +deathScr.x.toFixed(2) : null, lockLane: lockLane && lockLane.join(','), endLane: g.player.lane, y: +g.player.y.toFixed(2) });
        }
      }
      for (const o of H) o.off = false;
      // ---- the cause on screen at warning time: a continuous autopilot run through the room
      const cause = [];
      g.startRun(false); g.state = 'play'; g.ci = g.clips.findIndex((c) => c.name === 'escape'); g.clip = g.clips[g.ci]; g.clip.enter(g.clip.s0); g.director.cut();
      const seenTele = new Set(), seenLate = new Set();
      for (let f = 0; f < 40 * fps && g.state !== 'results'; f++) {
        const c = g.clip; if (c.type === 'run' && c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]);
        g.update(dt); cam.updateMatrixWorld();
        if (g.clip !== clip) continue;
        for (const hz of H) {
          const tti = (hz.sHit - clip.s) / SP, i = H.indexOf(hz), striker = hz.type === 'swat' || hz.type === 'grab' ? ca : hb, tele = hz.type === 'pin' || hz.type === 'swat' ? 1.4 : hz.tele;
          for (const [set, T, tag] of [[seenTele, tele, 'warn'], [seenLate, Math.max(0.2, tele - 0.5), 'warn-0.5']]) {
            if (!set.has(hz) && tti <= T) {
              set.add(hz); const hp = striker.headPos(V()), w = weapon(i, WS), wc = w.length ? w[0][0] : hp; const hs = scr(hp), wsc = scr(wc);
              // the extremes: the whole man (head, both hands, both feet, the pelvis) and the whole weapon (every sphere)
              const pts = [hp, striker.handPos(1, V()), striker.handPos(-1, V()), striker.root.position.clone().setY(8 * striker.opt.scale)];
              for (const l of striker.j.legs) { l.ankle.updateWorldMatrix(true, false); pts.push(V().setFromMatrixPosition(l.ankle.matrixWorld)); }
              const xs = pts.map((q) => scr(q).x), wx = w.map(([c]) => scr(c).x); window.__parts = (window.__parts || []).concat([[hz.type, tag, xs.map((x) => +x.toFixed(2)).join(' ')]]);
              cause.push({ blow: names[hz.type], tag, tti: +tti.toFixed(2), head: +hs.x.toFixed(2), headY: +hs.y.toFixed(2), headOn: hs.on, weapon: +wsc.x.toFixed(2), weaponOn: wsc.on, rat: +scr(m.root.position.clone().setY(m.root.position.y + 1.2)).x.toFixed(2), manMin: +Math.min(...xs).toFixed(2), manMax: +Math.max(...xs).toFixed(2), wMin: +Math.min(...wx).toFixed(2), wMax: +Math.max(...wx).toFixed(2) });
            }
          }
        }
      }
      // ---- the misses (SR.fl: the swings at where it was) and anything else the men do: the rat starting in each lane and dodging
      // the blows the hint's way; outside each blow's own moment (0.4 s before to 0.45 s after it), the closest each man's hands /
      // forearms / pin / pan come to his body, per miss swing and anywhere else: a miss must miss
      const misses = [];
      const tauOf = (z) => (z - SR.N0) / 17;
      for (const lane of [-1, 0, 1]) {
        g.startRun(false); g.state = 'play'; g.ci = si; g.clip = clip;
        clip.enter(H[0].sHit - 3.0 * SP); g.player.reset(lane); g.director.cut();
        const real = g.fail; g.fail = () => {};      // (the blows are dodged the hint's way; a death is not played - the run goes on)
        const ev = [...SR.fl.ca.map((e) => ({ who: 'young one (slap)', t: e.t, m: 'ca' })), ...SR.fl.hb.map((e, k) => ({ who: 'bearded one (pin swipe ' + (k + 1) + ')', t: e.t, m: 'hb' }))].map((e) => ({ ...e, min: 1e9 }));
        let other = { min: 1e9, at: null };
        for (let f = 0; f < 12 * fps && g.clip === clip && g.state === 'play'; f++) {
          if (clip.lastHint && clip.lastHint.length) g.player.input(clip.lastHint[0]);
          g.update(dt); if (g.clip !== clip) break;
          const rz = clip.frame.z, tau = tauOf(rz); body(BS);
          const near = (list) => { let best = 1e9; for (const [c1, r1] of list) for (const [c2, r2] of BS) { const d = c1.distanceTo(c2) - r1 - r2; if (d < best) best = d; } return best; };
          WS.length = 0; if (pin.visible) pinSpheres(WS); armSpheres(hb, 1, WS); armSpheres(hb, -1, WS); const dh = near(WS);
          WS.length = 0; if (pan.visible) panSpheres(WS); armSpheres(ca, 1, WS); armSpheres(ca, -1, WS); const dc = near(WS);
          const inBlow = SR.B.some((zb) => { const t = (zb - rz) / 17; return t < 0.4 && t > -0.45; });
          for (const e of ev) if (!inBlow && tau > e.t - 0.34 && tau < e.t + 0.45) { const d = e.m === 'hb' ? dh : dc; if (d < e.min) e.min = d; }
          if (!inBlow && !ev.some((e) => tau > e.t - 0.34 && tau < e.t + 0.45)) { const d = Math.min(dh, dc); if (d < other.min) other = { min: d, at: +tau.toFixed(2), who: dh < dc ? 'bearded one' : 'young one' }; }
        }
        g.fail = real;
        misses.push({ lane, ev: ev.map((e) => ({ who: e.who, t: +e.t.toFixed(2), min: +e.min.toFixed(2) })), other: { ...other, min: +other.min.toFixed(2) } });
      }
      for (const o of H) o.off = false;
      return { misses, parts: window.__parts, res, cause, T: SR.T.map((x) => +x.toFixed(2)), N0: +SR.N0.toFixed(1), who: SR.who, fails: g.fails };
    }, [fps, step, TOL]);
    all.push({ seed, fps, ...r });
    // ---- the report for this seed
    console.log(`\n=== seed ${seed} @ ${fps} fps: beats tau ${r.T.join(' / ')}  (N0 ${r.N0}, who ${r.who}; the autopilot's run through: fails=${r.fails})`);
    const blows = [...new Set(r.res.map((x) => x.blow))];
    for (const b of (opt.cause ? [] : blows)) {
      const R = r.res.filter((x) => x.blow === b), ghosts = R.filter((x) => x.died && x.closest > TOL), clearDie = [];
      const lines = [];
      for (const lane of [-1, 0, 1]) {
        const row = []; for (const resp of ['none', 'left', 'right', 'up', 'down']) {
          const X = R.filter((x) => x.lane === lane && x.resp === resp);
          if (resp === 'none') { const x = X[0]; row.push(`none:${x.died ? 'DIES' + (x.closest > TOL ? '(ghost ' + x.closest + ')' : '') : 'lives'}${x.phys < 0 ? '[touch]' : '[clear ' + x.phys + ']'}`); continue; }
          const live = X.filter((x) => !x.died).map((x) => x.at); const ghost = X.filter((x) => x.died && x.closest > TOL).map((x) => x.at);
          const pass = X.filter((x) => !x.died && x.phys < -DEEP).map((x) => x.at), graze = X.filter((x) => !x.died && x.phys < 0 && x.phys >= -DEEP).map((x) => x.at), clr = X.filter((x) => x.phys >= TOL).map((x) => x.at);
          row.push(`${resp}:${live.length ? 'lives@' + range(live) : 'never'}${ghost.length ? ' GHOST@' + range(ghost) : ''}${pass.length ? ' THROUGH@' + range(pass) : ''}${graze.length ? ' graze@' + range(graze) : ''} clear@${range(clr)}`);
        }
        lines.push(`   lane ${lane > 0 ? '+' : ''}${lane}: ${row.join('  ')}`);
      }
      const through = R.filter((x) => !x.died && x.phys < -DEEP), clearDied = R.filter((x) => x.died && x.phys >= TOL);
      console.log(`${b}: ${ghosts.length} ghost death(s) (killed before / without contact) of ${R.filter((x) => x.died).length} deaths / ${R.length} trials; ${clearDied.length} died though the weapon never touches him at all; ${through.length} lived with the weapon through him (deeper than the game's graze margin ${DEEP}); ${R.filter((x) => !x.died && x.phys < 0 && x.phys >= -DEEP).length} lived with a graze (0 .. ${DEEP} into him)`);
      console.log(lines.join('\n'));
      const gd = ghosts.slice(0, 3).map((x) => `lane ${x.lane} ${x.resp}@${x.at}: closest ${x.closest} (at tti ${x.closestT}), died at tti ${x.deathT?.toFixed(2)} on screen=${x.onScreen} x=${x.sx}`); if (gd.length) console.log('   e.g. ' + gd.join(' | '));
    }
    console.log(`misses (the rat starting in each lane, the blows dodged the hint's way; outside the blows' own moments, the closest distance of the swinging man's hands / forearms / pin / pan to his body; < 0 = through him):`);
    for (const m of r.misses) console.log(`   lane ${m.lane > 0 ? '+' : ''}${m.lane}: ${m.ev.map((e) => `${e.who} @tau ${e.t}: ${e.min}${e.min < 0 ? ' THROUGH' : ''}`).join(' | ')} | elsewhere (outside blows and misses): ${m.other.min} (${m.other.who} @tau ${m.other.at})${m.other.min < 0 ? ' THROUGH' : ''}`);
    if (opt.parts) for (const q of r.parts) console.log('   parts (head, hand R, hand L, pelvis, feet)', q.join(' '));
    console.log('cause on screen (screen x of the striker\'s head / his weapon; |x| <= 1 is in the frame):');
    for (const c of r.cause) console.log(`   ${c.blow.padEnd(8)} ${c.tag.padEnd(8)} tti ${c.tti.toFixed(2)}: head x ${c.head.toFixed(2)} y ${c.headY.toFixed(2)}${c.headOn ? '' : ' OFF'} | the man x ${c.manMin.toFixed(2)}..${c.manMax.toFixed(2)} | weapon x ${c.wMin.toFixed(2)}..${c.wMax.toFixed(2)} | rat x ${c.rat.toFixed(2)}${Math.max(Math.abs(c.manMin), Math.abs(c.manMax), Math.abs(c.wMin), Math.abs(c.wMax)) > 0.85 ? '  <- EDGE' : ''}`);
    await p.close();
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(all, null, 1));
  await S.close();
})();
function range(a) { if (!a.length) return '-'; const s = a.slice().sort((x, y) => y - x); const out = []; let st = s[0], pr = s[0]; for (let i = 1; i <= s.length; i++) { const v = s[i]; if (v !== undefined && Math.abs(pr - v) < 0.105) { pr = v; continue; } out.push(st === pr ? `${st}` : `${st}..${pr}`); st = pr = v; } return out.join(','); }
