// node tools/play/lives.cjs <seed> [clip:k ...] [--q=extraQuery] : the LIVES check. Autopilot, except that it lets the k-th threat
// that asks for a move in clip <clip> land on him - every time it comes round - until he has lost all his lives. Prints each hit:
// where it got him, the lives left (the game's and the hearts on screen), and where the run picks up again: the first hits rewind
// him a couple of seconds in the same clip, the last sends him back to the start of the run with every life again.
const { open } = require('./serve.cjs');
(async () => {
  const args = process.argv.slice(3), q = (args.find((a) => a.startsWith('--q=')) || '--q=').slice(4);
  const seed = +(process.argv[2] || 1), cs0 = args.filter((a) => !a.startsWith('--'));
  const cases = cs0.length ? cs0 : ['kitchen:1', 'storeroom:1', 'baby:1'];
  const S = await open(); let bad = 0;
  for (const cs of cases) {
    const [clipName, kk] = cs.split(':'); const k = +kk;
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    const errs = []; p.on('pageerror', (e) => errs.push((e.message || String(e)).slice(0, 200)));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1${q}`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(([clipName, k]) => {
      const a = window.__app, g = a.game; g.startRun(false);
      const hearts = () => { const b = document.querySelector('.hud .lives'); return b && b.classList.contains('on') ? [...b.children].filter((h) => !h.classList.contains('off')).length : null; };
      const hits = []; let n = 0, key = '', target = null, cur = null, wasFail = false, t = 0;
      for (let i = 0; i < 60 * 200; i++) {
        t = i / 60; const c = g.clip;
        if (g.state === 'results') break;
        if (g.state === 'play' && c.type === 'run') {
          const h = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
          if (h && h !== key && c.name === clipName && !target) { n++; if (n === k) target = c.hazards.filter((z) => !z.off && z.locked && !z.passed && (z.sHit - c.s) / c.speed > 0 && z.inDanger(g.player)).sort((x, y) => x.sHit - y.sHit)[0] || null; }
          key = h;
          const skipping = target && c.hazards.includes(target) && !target.passed && hits.length < g.maxLives && c.s > target.sHit - 3 * c.speed;
          if (h && !skipping) g.player.input(c.lastHint[0]);
        }
        if (g.state === 'fail' && !wasFail) { cur = { t, clip: c.name, s: +c.s.toFixed(1), kind: g.failKind, lives: g.lives, last: g.oneHit, hearts: null, back: null }; hits.push(cur); }
        if (cur && cur.hearts === null && g.state === 'fail' && g.failT > 0.3) cur.hearts = hearts();
        if (cur && cur.back === null && wasFail && g.state === 'play') { cur.back = { clip: g.clip.name, s: +g.clip.s.toFixed(1), lives: g.lives, hearts: hearts() }; if (hits.length >= g.maxLives || cur.last) { if (cur.last) break; } }
        wasFail = g.state === 'fail';
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      return { hits, max: g.maxLives, first: g.level.retry };
    }, [clipName, k]);
    const lines = r.hits.map((h, i) => `  hit ${i + 1}: ${h.clip} s=${h.s} (${h.kind}) -> lives ${h.lives} (hearts ${h.hearts}) ${h.last ? 'LAST' : 'rewind'} -> picks up at ${h.back ? `${h.back.clip} s=${h.back.s}, lives ${h.back.lives}, hearts ${h.back.hearts}` : 'n/a'}`);
    let ok = r.hits.length === r.max;
    r.hits.forEach((h, i) => {
      const last = i === r.max - 1;
      if (!h.back) ok = false;
      else if (last) { if (!h.last || h.back.clip !== r.first.clip || Math.abs(h.back.s - r.first.s) > 0.5 || h.back.lives !== r.max || h.back.hearts !== r.max) ok = false; }
      else if (h.last || h.back.clip !== h.clip || h.back.s >= h.s || h.lives !== r.max - i - 1 || h.hearts !== h.lives) ok = false;
    });
    if (errs.length) ok = false;
    if (!ok) bad++;
    console.log(`seed ${seed} ${cs} (${r.max} lives): ${ok ? 'OK' : 'PROBLEM'}${errs.length ? ' page errors: ' + errs.join(' | ') : ''}\n${lines.join('\n')}`);
    await p.close();
  }
  console.log(bad ? `${bad} case(s) with problems` : 'lives: all as expected');
  await S.close();
})();
