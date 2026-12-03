// node tools/play/tutorial.cjs [seeds=1] : the tutorial (round 3: the pass aisle) checked. Per seed, these players:
//   obey-0 / obey-.15 / obey+.15  swipe what the hand performs, right as its stroke ends (and 0.15 s before / after it): every lesson
//                                  must be cleared the first time (no stumble), no fail; the hand shown once for each move
//   ignore                         never swipes in the tutorial: no fail there (soft stumbles only), and the kitchen run starts
//   retry                          obeys, then dies at the broom on purpose: the restart comes back on the kitchen run's first stride
//                                  (RETRY) with no lesson met and no hand again, and the broom ~2 s on
// For each: what the hand did (shown at / stroke end at, tti), every lesson met (stumbled or cleared), fails, where the restart was.
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const S = await open(); let bad = 0;
  for (const seed of seeds) for (const mode of ['obey-0', 'obey-.15', 'obey+.15', 'ignore', 'retry']) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1&lives=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate((mode) => {
      const a = window.__app, g = a.game, ui = g.ui; g.startRun(false);
      const off = mode === 'obey-.15' ? -0.15 : mode === 'obey+.15' ? 0.15 : 0, obey = mode.startsWith('obey') || mode === 'retry';
      const hand = [], other = [], met = [], seen = new Set(); let cur = hand; let shown = null, endT = null, did = false, kitchenAt = null, restartAt = null, pass = 0, handAfterRetry = 0, lessonsAfterRetry = 0, broomTip = null;
      const lessonTti = () => { const c = g.clip; let best = 99; for (const h of c.hazards) if (!h.off && !h.passed) best = Math.min(best, (h.sHit - c.s) / c.speed); return best; };
      for (let i = 0; i < 60 * 50; i++) {
        const t = i / 60, c = g.clip;
        if (ui.fingerDir !== shown) { shown = ui.fingerDir; endT = null; did = false; if (shown) { cur = c.name === 'tutorial' ? hand : other; cur.push(`${c.name === 'tutorial' ? '' : c.name + ':'}${shown}@tti${lessonTti().toFixed(2)}`); if (pass && cur === hand) handAfterRetry++; } }      // (other = the hands after the tutorial: the climb's, shown on every run)
        if (shown && endT === null && ui.fingerU >= 1) { endT = t; if (cur === hand) hand[hand.length - 1] += `/end@${lessonTti().toFixed(2)}`; }
        if (g.state === 'play' && c.name === 'tutorial') for (const h of c.hazards) if (!h.off && h.passed && !seen.has(h)) { seen.add(h); met.push(`${h.what}:${h.o.prop}:${h.stumbled ? 'STUMBLE' : 'clear'}`); if (pass) lessonsAfterRetry++; }
        if (obey && shown && !did && g.state === 'play') { const at = endT === null ? null : endT + off; const early = off < 0 && endT === null && ui.fingerU >= 1 + off / 0.85; if (early || (at !== null && t >= at)) { did = true; g.onInput(shown); } }      // (the hand's u runs 0 -> 1 over 0.85 s - story.js HAND: shown at tti 1.3, the stroke ends at 0.45 - so 0.15 s before its end is u = 1 - 0.15 / 0.85)
        if (c.name === 'kitchen' && kitchenAt === null) kitchenAt = t;
        if (g.state === 'play' && c.type === 'run' && c.name !== 'tutorial' && !shown && c.lastHint?.length && mode !== 'ignore' && !(mode === 'retry' && pass === 0)) g.player.input(c.lastHint[0]);
        if (mode === 'ignore' && c.name === 'kitchen' && g.state === 'play' && c.lastHint?.length) g.player.input(c.lastHint[0]);
        if (g.state === 'fail' && pass === 0) pass = 1;
        if (pass && restartAt === null && g.state === 'play') restartAt = `${c.name} s=${c.s.toFixed(1)} at ${t.toFixed(2)}`;
        if (pass && restartAt && broomTip === null && c.name === 'kitchen') { const b = c.hazards.find((h) => h.type === 'broom'); if (b && (b.sHit - c.s) / c.speed <= 1.3) broomTip = `${((b.sHit - c.s) / c.speed).toFixed(2)} at +${(t - +restartAt.split(' at ')[1]).toFixed(2)} s`; }
        if (mode !== 'retry' && c.name === 'table') break;
        if (mode === 'retry' && pass && broomTip && c.name === 'kitchen' && c.s > 60) break;
        g.update(1 / 60);
      }
      return { hand, other, met, fails: g.fails, kitchenAt, restartAt, handAfterRetry, lessonsAfterRetry, broomTip, done: { ...g.movesDone } };
    }, mode);
    const stumbles = r.met.filter((x) => x.includes('STUMBLE')).length;
    const ok = mode.startsWith('obey') ? r.fails === 0 && stumbles === 0 && r.met.length === 3 && r.hand.length === 3
      : mode === 'ignore' ? r.fails === 0 && r.kitchenAt !== null && stumbles === 3
      : r.fails === 1 && /kitchen s=0\.\d/.test(r.restartAt || '') && !r.handAfterRetry && !r.lessonsAfterRetry;
    if (!ok || errs.length) bad++;
    console.log(`seed ${seed} ${mode.padEnd(8)} ${ok ? 'OK' : 'PROBLEM'} | fails=${r.fails} | lessons: ${r.met.join(' ') || 'none'} | hand: ${r.hand.join(', ') || 'never'}${r.other.length ? ` (then ${r.other.join(', ')})` : ''} | kitchen at ${r.kitchenAt?.toFixed(2)}s${mode === 'retry' ? ` | restart: ${r.restartAt}, hand after it ${r.handAfterRetry}, lessons after it ${r.lessonsAfterRetry}, broom tips ${r.broomTip}` : ''}${errs.length ? ' | ERRORS ' + errs.join('; ') : ''}`);
    await p.close();
  }
  console.log(bad ? `${bad} case(s) with problems` : 'tutorial: all clean');
  await S.close();
})();
