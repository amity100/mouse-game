// node tools/play/trolley.cjs <seeds=1-12> : the passing trolley after the kick (round 3), checked by brute force. For each seed: this
// run's moment (EARLY / TAIL1 / TAIL2 / FULL), the lanes it really covers while the rat passes, and for each lane he may be in x each
// answer (nothing, flat at 0.45 s, a step left / right at 0.5 s): was he hit. Rules: nothing -> hit exactly in the covered lanes;
// flat -> never hit; a step -> hit only if it lands him in a covered lane. Also: the waiter never in the rat's lanes while he passes,
// and the trolley clear of the lens' line (lateral 0 +- 3) by the time the lens gets to its line.
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1-12').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const S = await open(); let bad = 0; const count = {};
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 200, height: 400 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(S.url(`?shot=1&q=low&pr=0.3&seed=${seed}&nobot=1&lives=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(() => {
      const g = window.__app.game; g.startRun(false);
      const ti = g.clips.findIndex((c) => c.name === 'traffic'), clip = g.clips[ti], C = clip.hazards.find((h) => h.phase), K = clip.hazards.find((h) => h.type === 'kick');
      const res = [], SP = clip.speed;
      for (const lane of [-1, 0, 1]) for (const act of ['none', 'down', 'left', 'right']) {
        g.state = 'play'; g.ci = ti; g.clip = clip; K.off = true; clip.enter(C.sHit - 1.6 * SP); g.player.reset(lane); g.fails = 0; let done = false, wlMin = 99;
        for (let i = 0; i < 150 && g.state === 'play' && g.clip === clip; i++) {
          const tti = (C.sHit - clip.s) / SP; const at = act === 'down' ? 0.45 : 0.5;
          if (!done && act !== 'none' && tti <= at) { done = true; g.player.input(act); }
          g.update(1 / 60);
          const w = C.a(tti) + C.len / 2 - C.back; if (Math.abs(tti) < 0.2) wlMin = Math.min(wlMin, Math.abs(w));
        }
        res.push({ lane, act, fail: g.fails > 0, end: g.player.lane, wl: wlMin });
        K.off = false; g.state = 'play';
      }
      const lensClear = (() => { const sp = C.span(-0.9); return sp[1] < -3 || sp[0] > 3; })();
      return { phase: C.phase, stop: C.stop, lanes: C.lanes.slice(), res, lensClear, cause: C.cause };
    });
    count[r.phase] = (count[r.phase] || 0) + 1; const probs = [];
    for (const x of r.res) {
      const target = x.act === 'left' ? Math.max(-1, x.lane - 1) : x.act === 'right' ? Math.min(1, x.lane + 1) : x.lane;
      const want = x.act === 'down' ? false : r.lanes.includes(target);
      if (x.fail !== want) probs.push(`lane ${x.lane} ${x.act}: hit=${x.fail} expected ${want}`);
      if (x.wl < 4.5 + 1.2) probs.push(`waiter at ${x.wl.toFixed(1)} from the middle while he passes`);
    }
    if (!r.lensClear) probs.push('trolley still on the lens line when the lens gets there');
    if (probs.length) bad++;
    console.log(`seed ${seed}: ${r.phase} stop=${r.stop.toFixed(1)} lanes=[${r.lanes}] cause ${r.cause.toFixed(2)} s | ${probs.length ? 'PROBLEMS: ' + [...new Set(probs)].join('; ') : 'ok (12 cases)'}`);
    await p.close();
  }
  console.log(`phases: ${JSON.stringify(count)} | ${bad ? bad + ' seed(s) with problems' : 'trolley: all clean'}`);
  await S.close();
})();
