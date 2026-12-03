// node tools/play/climb.cjs [seeds=1,2,3] [--only=case] : THE CLIMB IS HIS (story.js CL / MM), checked. The run is played on the
// autopilot up to the kitchen; from just before the crate each case plays the climb its own way (everything else: the hint):
//   bot        the hint every frame (as the autopilot): he never stops; the table landing (time, x) and the chef's first throw
//              (the first threat of the table section set / sprung) must be where they are on a build without the rule
//   wait0.5    a swipe 0.5 s after he stops on each step         wait1.0   ... 1.0 s after (in the man's wind-up: he must get away)
//   react0.6 / react0.9   the swipe that long after the hand first shows for each step (human.cjs's model)
//   early      one swipe in the air of the bound onto the crate, one in the air of the hop onto the stool: no stop at all
//   double     two swipes on the floor before the crate: only one is kept (he stops on the stool)
//   late       never a swipe: the mop man must get him on the crate (a fail 'bonk' by 'mop'); the time from his stop to the blow
//   lateStool  swipes for the stool at once, never for the table: the mop on the stool
//   jumpIn     a jump on the floor just before the climb's stretch, still in the air as it starts: the climb plays as usual
// For each: fails, where, how long he stood on each step, landing time / x on the table, the first-throw times relative to the landing.
const { open } = require('./serve.cjs');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const seeds = (args.find((a) => !a.startsWith('--')) || '1,2,3').split(',').map(Number);
  const cases = ['bot', 'wait0.5', 'wait1.0', 'react0.6', 'react0.9', 'early', 'double', 'late', 'lateStool', 'jumpIn'].filter((c) => !opt.only || opt.only.split(',').includes(c));
  const S = await open(); let bad = 0;
  for (const seed of seeds) for (const cs of cases) {
    const p = await S.browser.newPage(); const errs = []; p.on('pageerror', (e) => errs.push((e.stack || e.message).slice(0, 300)));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1&lives=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate((cs) => {
      const a = window.__app, g = a.game, pl = g.player, CL = g.climb || null;
      const D = g.climbDbg || (() => { const PA = g.level.routes.PA, sC0 = PA.nearest(-58, -59.5); return { PA, sC0, sTable: sC0 + 15.5, plats: [0, 0, 0, { y: 13 }] }; })(), T = D.plats[3].y;      // (a build without the rule: the same numbers, for the comparison)
      g.startRun(false);
      const out = { stood: [0, 0], fails: 0, failBy: null, land: null, landX: null, throwSet: null, throwSprung: null, stopAt: [null, null], blowAt: null, swipes: [], maxHold: 0, finger: 0 };
      let t = 0, hintSince = null, hintKey = '', acted = false, jumped = false, floorSwipes = 0;
      for (let i = 0; i < 60 * 40; i++) {
        t = i / 60; const c = g.clip;
        if (g.state === 'play' && c.type === 'run') {
          const inClimb = c.name === 'kitchen' && c.s > D.sC0 - 12 && c.s < D.sTable + 1;
          if (!inClimb || cs === 'bot') { if (c.lastHint && c.lastHint.length) pl.input(c.lastHint[0]); }
          else if (CL) {
            const k = CL.step(), hk = c.lastHint && c.lastHint.length ? c.lastHint.join() + k : '';
            if (hk !== hintKey) { hintKey = hk; hintSince = t; acted = false; }
            const up = () => { out.swipes.push(`${t.toFixed(2)}@s${(c.s - D.sC0).toFixed(1)}`); pl.input('up'); };
            if (cs.startsWith('wait')) { const W = +cs.slice(4); if (CL.hold >= 0 && CL.holdT >= W - 1e-6) up(); }
            else if (cs.startsWith('react')) { const W = +cs.slice(5); if (hk && !acted && t - hintSince >= W - 1e-6) { acted = true; up(); } }
            else if (cs === 'early') { const H = D.PA.yFn.hops; for (const [j, hp] of [[0, H[0]], [1, H[1]]]) if (!CL.given[j] && c.s > hp.a + 0.5 && c.s < hp.b) up(); }
            else if (cs === 'double') { if (floorSwipes < 2 && c.s > D.sC0 - 1.2) { floorSwipes++; up(); } else if (CL.hold >= 0 && CL.holdT > 0.3) up(); }
            else if (cs === 'late') { /* never */ }
            else if (cs === 'lateStool') { if (CL.step() === 0 && c.s >= CL.zone[0]) up(); }
            else if (cs === 'jumpIn') { if (!jumped && c.s > CL.zone[0] - 3) { jumped = true; pl.input('up'); out.swipes.push('jump@' + (c.s - D.sC0).toFixed(1)); } else if (hk && !acted && t - hintSince >= 0.3) { acted = true; up(); } }
          }
          if (CL && c.name === 'kitchen') { if (CL.hold >= 0) { out.stood[CL.hold] += 1 / 60; if (out.stopAt[CL.hold] === null) out.stopAt[CL.hold] = +t.toFixed(3); out.maxHold = Math.max(out.maxHold, CL.holdT); } }
          if (out.land === null && ((c.name === 'kitchen' && c.s >= D.sTable && g.mouse.root.position.y > T - 0.2) || c.name === 'table')) { out.land = +t.toFixed(3); out.landX = +g.mouse.root.position.x.toFixed(2); }
          if (c.name === 'table') for (const h of c.hazards) { if (out.throwSet === null && h.locked) out.throwSet = +(t - out.land).toFixed(3); if (out.throwSprung === null && h.passed) out.throwSprung = +(t - out.land).toFixed(3); }
        }
        if (g.ui.fingerDir === 'up' && g.clip.name === 'kitchen' && g.clip.s > D.sC0) out.finger++;
        const f0 = g.fails; g.update(1 / 60); a.particles.update(1 / 60);
        if (g.fails !== f0) { out.fails = g.fails; const h = g.failInfo?.hazard; out.failBy = `${g.failKind} by ${h?.item || h?.type} on step ${CL ? CL.hold : '?'}`; out.blowAt = +t.toFixed(3); break; }
        if (out.throwSprung !== null) break;
      }
      out.stood = out.stood.map((x) => +x.toFixed(2)); out.maxHold = +out.maxHold.toFixed(2);
      return out;
    }, cs);
    const want = { late: 1, lateStool: 1 }[cs] || 0;
    const ok = r.fails === want && !errs.length && (cs !== 'late' || /mop on step 0/.test(r.failBy)) && (cs !== 'lateStool' || /mop on step 1/.test(r.failBy)) && (cs !== 'bot' && cs !== 'early' || (r.stood[0] === 0 && r.stood[1] === 0));
    if (!ok) bad++;
    console.log(`seed ${seed} ${cs.padEnd(9)} ${ok ? 'ok ' : 'BAD'} fails=${r.fails}${r.failBy ? ' (' + r.failBy + ', ' + (r.blowAt - (r.stopAt[1] ?? r.stopAt[0])).toFixed(2) + ' s after he stopped)' : ''} | stood crate ${r.stood[0]} s, stool ${r.stood[1]} s | table landing t=${r.land} x=${r.landX} | first throw set +${r.throwSet} s, sprung +${r.throwSprung} s after landing | hand frames ${r.finger} | swipes ${r.swipes.join(' ')}${errs.length ? ' | ERR ' + errs.join(' ; ') : ''}`);
    await p.close();
  }
  console.log(bad ? `${bad} BAD` : 'all ok'); await S.close();
})();
