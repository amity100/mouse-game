// node tools/play/tutorial.cjs [seeds=1] : the tutorial (the sneak) checked. Three players per seed:
//   ignore  never swipes: must get through the sneak with no fail (soft stumbles only) - and the first missed lesson comes again once
//   obey    swipes what the hand draws, 0.6 s after it appears: must clear every lesson the first time (no stumble, spare slot empty)
//   retry   obeys, then dies at the broom on purpose: the restart must come back on the sneak's last stretch with no lesson and no hand
// For each: what the hand drew and when, every lesson met (stumbled or cleared), where the kitchen run began, fails.
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const S = await open(); let bad = 0;
  for (const seed of seeds) for (const mode of ['ignore', 'obey', 'retry']) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate((mode) => {
      const a = window.__app, g = a.game, ui = g.ui; g.startRun(false);
      const hand = [], met = [], seen = new Set(); let shown = null, since = 0, did = false, kitchenAt = null, restartAt = null, pass = 0, handAfterRetry = 0, lessonsAfterRetry = 0;
      for (let i = 0; i < 60 * 40; i++) {
        const t = i / 60, c = g.clip;
        if (ui.fingerDir !== shown) { shown = ui.fingerDir; since = t; did = false; if (shown) { hand.push(`${t.toFixed(2)} ${shown} (s=${c.s?.toFixed(1)})`); if (pass) handAfterRetry++; } }
        if (g.state === 'play' && c.name === 'sneak') {
          for (const h of c.hazards) if (!h.off && h.passed && !seen.has(h)) { seen.add(h); met.push(`${h.what}@${h.sHit}:${h.stumbled ? 'STUMBLE' : 'clear'}`); if (pass) lessonsAfterRetry++; }
          if (mode !== 'ignore' && shown && !did && t - since >= 0.6) { did = true; g.onInput(shown); }
        }
        if (c.name === 'kitchen' && kitchenAt === null) kitchenAt = t;
        if (mode !== 'ignore' && g.state === 'play' && c.type === 'run' && c.name !== 'sneak' && c.lastHint?.length && !(mode === 'retry' && pass === 0)) g.player.input(c.lastHint[0]);
        if (g.state === 'fail' && pass === 0) { pass = 1; }
        if (pass && restartAt === null && g.state === 'play') restartAt = `${c.name} s=${c.s.toFixed(1)} at ${t.toFixed(2)}`;
        if (mode !== 'retry' && c.name === 'kitchen') break;
        if (mode === 'retry' && restartAt && g.state === 'play' && c.name === 'kitchen') break;
        g.update(1 / 60);
      }
      return { hand, met, fails: g.fails, kitchenAt, restartAt, handAfterRetry, lessonsAfterRetry, done: { ...g.movesDone } };
    }, mode);
    const stumbles = r.met.filter((x) => x.includes('STUMBLE')).length;
    const ok = mode === 'ignore' ? r.fails === 0 && r.kitchenAt !== null && stumbles >= 3 : mode === 'obey' ? r.fails === 0 && stumbles === 0 && r.met.length === 3 : r.fails === 1 && /sneak s=7\d/.test(r.restartAt || '') && !r.handAfterRetry && !r.lessonsAfterRetry;
    if (!ok || errs.length) bad++;
    console.log(`seed ${seed} ${mode.padEnd(6)} ${ok ? 'OK' : 'PROBLEM'} | fails=${r.fails} | lessons: ${r.met.join(' ') || 'none'} | hand: ${r.hand.join(', ') || 'never'} | kitchen at ${r.kitchenAt?.toFixed(2)}s${mode === 'retry' ? ` | restart: ${r.restartAt}, hand after it ${r.handAfterRetry}, lessons after it ${r.lessonsAfterRetry}` : ''}${errs.length ? ' | ERRORS ' + errs.join('; ') : ''}`);
    await p.close();
  }
  console.log(bad ? `${bad} case(s) with problems` : 'tutorial: all clean');
  await S.close();
})();
