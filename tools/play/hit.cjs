// node tools/play/hit.cjs <seed> [clip:k ...] [--q=extraQuery] : autopilot, except that it does NOT dodge the k-th threat (1-based)
// that asks for a move in clip <clip>. Measures, from the moment of death (the hit): when he is back in control (real s), where the
// run picks up again (clip and s: one hit = back to the start of the run; with --q=&rewind=1 the old 1-2 s rewind), and how long
// until the FIRST threat that can fail him again (the moment its hit window opens, and the moment it lands), and until that same
// threat comes round again.
const { open } = require('./serve.cjs');
(async () => {
  const args = process.argv.slice(3), q = (args.find((a) => a.startsWith('--q=')) || '--q=').slice(4);
  const seed = +(process.argv[2] || 1), cs0 = args.filter((a) => !a.startsWith('--'));
  const cases = cs0.length ? cs0 : ['kitchen:1', 'kitchen:2', 'table:1', 'table:2', 'traffic:1', 'traffic:2'];
  const S = await open();
  for (const cs of cases) {
    const [clipName, kk] = cs.split(':'); const k = +kk;
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1${q}`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(([clipName, k]) => {
      const a = window.__app, g = a.game, F = g.forgive ? 0.72 : 1; g.startRun(false);
      let n = 0, key = '', skipH = null, hitT = null, hitS = null, hitClip = null, ctrlT = null, restartS = null, restartClip = null, againT = null, t = 0, sp = 0, kind = '', first = null, firstOpenT = null, firstLandT = null;
      for (let i = 0; i < 60 * 110; i++) {      // (110 s of sim: the whole run with the opening and the dining room)
        t = i / 60; const c = g.clip;
        if (g.state === 'results') break;
        if (g.state === 'play' && c.type === 'run') {
          const h = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
          // which threat is asking: the nearest locked, unpassed one in his way
          if (h && h !== key && c.name === clipName && !skipH) { n++; if (n === k) { skipH = c.hazards.filter((z) => !z.off && z.locked && !z.passed && (z.sHit - c.s) / c.speed > 0 && z.inDanger(g.player)).sort((x, y) => x.sHit - y.sHit)[0]; } }
          key = h;
          const skipping = skipH && hitT === null;
          if (h && !skipping) g.player.input(c.lastHint[0]);
          if (ctrlT !== null) {
            // the first threat after the restart that can fail him: the first one whose hit window opens
            if (!first) first = c.hazards.filter((z) => !z.off && (z.aim === 'player' || z.lanes.length) && z.sHit + z.zone[1] * F > c.s).sort((x, y) => (x.sHit - x.zone[0] * F) - (y.sHit - y.zone[0] * F))[0] || null;
            if (first && firstOpenT === null && c.s >= first.sHit - first.zone[0] * F) firstOpenT = t;
            if (first && firstLandT === null && c.s >= first.sHit) firstLandT = t;
            if (againT === null && skipH && c === skipH._clip && c.s >= skipH.sHit) againT = t;
          }
        }
        if (g.state === 'fail' && hitT === null) { hitT = t; hitS = c.s; hitClip = c.name; sp = c.speed; kind = g.failKind; if (skipH) skipH._clip = c; }
        if (hitT !== null && ctrlT === null && g.state === 'play') { ctrlT = t; restartS = g.clip.s; restartClip = g.clip.name; }
        if (againT !== null && firstLandT !== null) break;
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      return { hitT, hitS, hitClip, ctrlT, restartS, restartClip, againT, sp, kind, item: skipH && (skipH.item || skipH.variant || skipH.type), first: first && (first.item || first.variant || first.type), firstOpenT, firstLandT, oneHit: g.oneHit };
    }, [clipName, k]);
    if (r.hitT === null) { console.log(`seed ${seed} ${cs}: no hit (threat not found)`); await p.close(); continue; }
    const rel = (x) => (x === null ? 'n/a' : '+' + (x - r.hitT).toFixed(2) + 's');
    const back = r.restartClip === r.hitClip ? ` (back ${(r.hitS - r.restartS).toFixed(1)} = ${((r.hitS - r.restartS) / r.sp).toFixed(2)}s of run)` : '';
    console.log(`seed ${seed} ${cs.padEnd(10)} ${String(r.item).padEnd(9)} hit at ${r.hitT.toFixed(2)}s (${r.hitClip} s=${r.hitS.toFixed(1)}, ${r.kind}) [${r.oneHit ? 'one hit' : 'rewind'}] -> control ${rel(r.ctrlT)} at ${r.restartClip} s=${r.restartS.toFixed(1)}${back} -> first threat (${r.first}) can fail him ${rel(r.firstOpenT)}, lands ${rel(r.firstLandT)} -> same threat again ${rel(r.againT)}`);
    await p.close();
  }
  await S.close();
})();
