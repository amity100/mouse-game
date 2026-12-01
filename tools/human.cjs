// human-like autopilot: acts on a hint only after it has been there REACT s (real time), once per hint; reports fails per seed
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const root = path.resolve('docs'), react = +(process.argv[2] || 0.35), seeds = (process.argv[3] || '1,2,3,4,5').split(',').map(Number), only = process.argv[4] || '';
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const seed of seeds) {
    const p = await b.newPage({ viewport: { width: 412, height: 915 } });
    p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
    await p.goto(`http://localhost:${server.address().port}/?shot=1&q=low&pr=1&seed=${seed}&nobot=1`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const out = await p.evaluate(([react, only]) => {
      const a = window.__app, g = a.game; g.startRun(false); const log = []; let fails = 0, key = '', since = 0, done = false, lastHint = 0, maxGap = 0, acts = [];
      for (let i = 0; i < 60 * 150; i++) {
        const t = i / 60;
        if (g.state === 'results') break;
        const c = g.clip;
        if (g.state === 'play' && c.type === 'run' && only && c.name !== only) { if (c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]); }
        else if (g.state === 'play' && c.type === 'run') {
          const h = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
          if (h !== key) { key = h; since = t; done = false; }
          if (h && !done && t - since >= react) { done = true; g.player.input(c.lastHint[0]); acts.push(`${t.toFixed(2)} ${c.name} ${c.lastHint[0]}`); }
        }
        if (g.fails !== fails) { fails = g.fails; log.push(`${t.toFixed(1)}s FAIL ${g.failKind} in ${g.clip.name} at ${(g.clip.s ?? g.clip.t).toFixed(1)} (${g.failInfo?.hazard?.type}) lanes=${g.failInfo?.hazard?.lanes} pl=${g.player.lane}`); }
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      return { log, fails: g.fails, state: g.state, acts };
    }, [react, only]);
    console.log(`seed ${seed} react ${react}: fails=${out.fails} ${out.state} | ${out.log.join(' | ')}`);
    console.log('   acts: ' + out.acts.join(', '));
    await p.close();
  }
  await b.close(); server.close();
})();
