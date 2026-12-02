// node tools/play/autopilot.cjs <seeds> [extraQuery] : the whole run on the autopilot (?sim=99,0), the SIM line in full per seed
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1,2,3,4,5').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const extra = process.argv[3] || ''; const S = await open(); let bad = 0;
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&sim=99,0&seed=${seed}${extra}`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const log = await p.evaluate(() => window.__log || []);
    const fl = log.filter((l) => l.includes('FAIL')).length; if (fl || errs.length) bad++;
    console.log(`seed ${seed}: fails=${fl} SIM ${log.join(' | ')}${errs.length ? ' ERRORS: ' + errs.join(' ; ') : ''}`);
    await p.close();
  }
  console.log(bad ? `${bad} seed(s) with fails/errors` : 'all seeds fails=0');
  await S.close();
})();
