// rhythm.cjs <docs> <seed>: plays the whole game and writes down when the player has something to do: every blow (kind, lanes), every cheese, and the longest stretches with no blow in them
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, seed = '1', q = ''] = process.argv.slice(2), root = path.resolve(docs), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((r, w) => { let p = decodeURIComponent(r.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { w.writeHead(404); w.end(); return; } w.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(w); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await (await b.newContext({ viewport: { width: 384, height: 684 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?shot=1&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const a = window.__app, g = a.game, L = []; let T = 0, clip = null, t0 = 0, ch = 0; g.startRun(false); const seen = new Set();
    for (let i = 0; i < 60 * 200 && g.state !== 'results'; i++) {
      if (g.state === 'play') a.bot(); g.update(1 / 60); T += 1 / 60;
      if (g.clip !== clip) { clip = g.clip; L.push([T, 'CLIP', clip?.name, clip?.type]); }
      if (g.cheese !== ch) { ch = g.cheese; L.push([T, 'c']); }
      for (const h of clip?.hazards || clip?.o?.hazards || []) { if (!h.off && clip.s >= h.sHit && !seen.has(h)) { seen.add(h); L.push([T, 'HIT', h.name || h.id || h.type || '?', h.kind, JSON.stringify(h.lanes)]); } }
    }
    return L;
  });
  let last = 0, cn = 0, lastC = 0; for (const e of out) { if (e[1] === 'c') { cn++; continue; } if (e[1] === 'CLIP') console.log(e[0].toFixed(1).padStart(6), '== ' + e[2], e[3] || '', '| cheese since', cn - lastC); else { console.log(e[0].toFixed(1).padStart(6), '   ', e.slice(2).join(' '), '| after', (e[0] - last).toFixed(1)); last = e[0]; } lastC = cn; }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
