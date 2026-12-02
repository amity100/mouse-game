// node tools/play/hit.cjs <seed> [clip:k ...] : autopilot, except that it does NOT dodge the k-th threat (1-based) that asks for a
// move in clip <clip>: measures hit -> back in control (real s), the rewind (where it restarts, how far back in s and in run
// seconds), and how long until that same threat comes round again.
const { open } = require('./serve.cjs');
(async () => {
  const seed = +(process.argv[2] || 1), cases = process.argv.slice(3).length ? process.argv.slice(3) : ['table:1', 'table:2', 'table:3', 'traffic:1', 'traffic:2', 'traffic:3'];
  const S = await open();
  for (const cs of cases) {
    const [clipName, kk] = cs.split(':'); const k = +kk;
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(([clipName, k]) => {
      const a = window.__app, g = a.game; g.startRun(false);
      let n = 0, key = '', skipH = null, hitT = null, hitS = null, hitClip = null, ctrlT = null, restartS = null, againT = null, t = 0, sp = 0, kind = '';
      for (let i = 0; i < 60 * 60; i++) {
        t = i / 60; const c = g.clip;
        if (g.state === 'results') break;
        if (g.state === 'play' && c.type === 'run') {
          const h = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
          // which threat is asking: the nearest locked, unpassed one in his way
          if (h && h !== key && c.name === clipName && !skipH) { n++; if (n === k) { skipH = c.hazards.filter((z) => !z.off && z.locked && !z.passed && (z.sHit - c.s) / c.speed > 0 && z.inDanger(g.player)).sort((x, y) => x.sHit - y.sHit)[0]; } }
          key = h;
          const skipping = skipH && hitT === null;
          if (h && !skipping) g.player.input(c.lastHint[0]);
          if (hitT !== null && ctrlT !== null && againT === null && skipH && c.s >= skipH.sHit) againT = t;
        }
        if (g.state === 'fail' && hitT === null) { hitT = t; hitS = c.s; hitClip = c.name; sp = c.speed; kind = g.failKind; }
        if (hitT !== null && ctrlT === null && g.state === 'play') { ctrlT = t; restartS = g.clip.s; }
        if (againT !== null) break;
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      return { hitT, hitS, hitClip, ctrlT, restartS, againT, sp, kind, item: skipH && (skipH.item || skipH.variant || skipH.type) };
    }, [clipName, k]);
    if (r.hitT === null) console.log(`seed ${seed} ${cs}: no hit (threat not found)`);
    else console.log(`seed ${seed} ${cs.padEnd(10)} ${String(r.item).padEnd(9)} hit at ${r.hitT.toFixed(2)}s (${r.hitClip} s=${r.hitS.toFixed(1)}, ${r.kind}) -> control at +${(r.ctrlT - r.hitT).toFixed(2)}s, restart s=${r.restartS.toFixed(1)} (rewind ${(r.hitS - r.restartS).toFixed(1)} = ${((r.hitS - r.restartS) / r.sp).toFixed(2)}s of run) -> same threat again ${r.againT ? '+' + (r.againT - r.ctrlT).toFixed(2) + 's after control' : 'n/a'}`);
    await p.close();
  }
  await S.close();
})();
