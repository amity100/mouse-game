// node tools/play/dbg.cjs <seed> <clip> "<js run each step once in the clip: returns a string or null>" : print what the hall's internals say
const { open } = require('./serve.cjs');
(async () => {
  const [seed = '1', clip = 'uproar', code = 'null'] = process.argv.slice(2); const S = await open();
  const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1&immortal=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await p.evaluate(([clip, code]) => { const a = window.__app, g = a.game, d = () => window.__dn, fn = new Function('g', 'c', 'd', 'return (' + code + ')'), rows = []; g.startRun(false);
    for (let i = 0; i < 60 * 130 && g.state !== 'results'; i++) { const c = g.clip; if (g.state === 'play' && c.type === 'run' && c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]); g.update(1 / 60); if (g.clip && g.clip.name === clip) { const r = fn(g, g.clip, d()); if (r) rows.push(r); } else if (rows.length) break; }
    return rows; }, [clip, code]);
  console.log(out.join('\n')); await S.close?.(); process.exit(0);
})();
