// node tools/human.cjs <react> <seeds: 1-20 or 1,2,3> [section] [extraQuery]
// human-like autopilot: acts on a hint only after it has been there REACT s (real time), once per hint; reports fails per seed.
// [section]: only in that clip does it play with the reaction time (everywhere else it acts at once), so each section is measured
// on its own. It plays with &rewind=1 (the test flag: a hit goes back a second or two, as before, instead of to the start of the
// run), so one early fail does not hide every section after it; a fail that repeats at the same threat is stopped after 3.
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const seedList = (a) => a.split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const r = []; for (let i = +m[1]; i <= +m[2]; i++) r.push(i); return r; } return [+x]; });
(async () => {
  const root = path.resolve('docs'), react = +(process.argv[2] || 0.35), seeds = seedList(process.argv[3] || '1,2,3,4,5'), only = process.argv[4] || '', extra = process.argv[5] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  let clean = 0; const where = {};
  for (const seed of seeds) {
    const p = await b.newPage({ viewport: { width: 412, height: 915 } });
    p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
    await p.goto(`http://localhost:${server.address().port}/?shot=1&q=low&pr=1&seed=${seed}&nobot=1&rewind=1${extra}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const out = await p.evaluate(([react, only]) => {
      const a = window.__app, g = a.game; g.startRun(false); const log = [], at = []; let fails = 0, key = '', since = 0, done = false, acts = [], same = 0, lastAt = '';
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
        if (g.fails !== fails) {
          fails = g.fails; const hz = g.failInfo?.hazard, w = `${g.clip.name}:${hz?.item || hz?.type}`;
          log.push(`${t.toFixed(1)}s FAIL ${g.failKind} in ${g.clip.name} at ${(g.clip.s ?? g.clip.t).toFixed(1)} (${hz?.item || hz?.type}) lanes=${hz?.lanes} pl=${g.player.lane}`); at.push(w);
          same = w === lastAt ? same + 1 : 1; lastAt = w; if (same >= 3) { log.push('(stuck: stopped)'); break; }
        }
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      return { log, at, fails: g.fails, state: g.state, acts };
    }, [react, only]);
    if (!out.fails && out.state === 'results') clean++;
    for (const w of new Set(out.at)) where[w] = (where[w] || 0) + 1;
    console.log(`seed ${seed} react ${react}${only ? ' [' + only + ']' : ''}: fails=${out.fails} ${out.state} | ${out.log.join(' | ')}`);
    console.log('   acts: ' + out.acts.join(', '));
    await p.close();
  }
  console.log(`SUMMARY react ${react}${only ? ' [' + only + ']' : ''}: ${clean}/${seeds.length} seeds through with 0 fails; fails at: ${Object.entries(where).map(([k, n]) => `${k} (${n} seeds)`).join(', ') || 'none'}`);
  await b.close(); server.close();
})();
