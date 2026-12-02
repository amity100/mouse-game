// node tools/play/climb.cjs : the optional jumps of the climb and the scream - for each, how many of its hanging crumbs a jump at s
// collects, and how many are collected with no jump at all (must be ~0); plus that the landing on the table does not move
const { open } = require('./serve.cjs');
(async () => {
  const S = await open(); const sets = { crate: [40.0, 46.0], hop: [49.0, 53.8], scream: [62.5, 70.0] };
  for (const jumps of [[], [37.6], [38.6], [47.0], [47.8], [62.6], [37.8, 47.4, 62.6]]) {
    const p = await S.browser.newPage(); await p.goto(S.url('?shot=1&q=low&pr=0.4&seed=1&nobot=1'));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(([jumps, sets]) => { const a = window.__app, g = a.game, pl = g.player; g.startRun(false); const got = {}, done = new Set(); let land = null, prev = g.cheese, tTable = null, t = 0;
      for (let i = 0; i < 60 * 9; i++) { t = i / 60; const c = g.clip;
        if (g.state === 'play' && c.type === 'run' && c.name === 'kitchen') { if (c.lastHint?.length) pl.input(c.lastHint[0]); for (const j of jumps) if (!done.has(j) && c.s >= j) { done.add(j); pl.input('up'); } if (land === null && c.s >= 52.5) land = t; }
        if (tTable === null && c.name === 'table') tTable = t;
        g.update(1 / 60);
        if (g.cheese > prev && c.type === 'run' && c.name === 'kitchen') { for (const k in sets) if (c.s >= sets[k][0] - 1.2 && c.s <= sets[k][1]) got[k] = (got[k] || 0) + g.cheese - prev; }
        prev = g.cheese; if (tTable !== null && t > tTable + 0.1) break; }
      return { got, fails: g.fails, land: land && +land.toFixed(3), tTable: tTable && +tTable.toFixed(3) }; }, [jumps, sets]);
    console.log(`jumps at s=[${jumps}]: crumbs crate/stool ${r.got.crate || 0}/3, table hop ${r.got.hop || 0}/4, scream ${r.got.scream || 0}/4 | fails ${r.fails} | on the table at ${r.land}s, table clip at ${r.tTable}s`); await p.close();
  }
  await S.close();
})();
