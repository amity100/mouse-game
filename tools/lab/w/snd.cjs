// snd.cjs <docs> [wait ms]: press the start as a person does and see that every sound has been decoded, how and at what rate
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, wait = '60000'] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] }), p = await b.newPage({ viewport: { width: 206, height: 441 } });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 500)));
  await p.goto(`http://localhost:${srv.address().port}/?seed=1&q=low&pr=0.5`); await p.waitForTimeout(25000); await p.mouse.click(103, 330); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(+wait);
  console.log(await p.evaluate(() => { const a = window.app?.audio || window.__app?.audio; if (!a) return 'no audio object ' + Object.keys(window).filter((k) => /app|game|topo/i.test(k)); const i = a.clipInfo(); let sec = 0, mb = 0; const rates = {}; for (const k in a.bufs) { const q = a.bufs[k]; rates[q.sampleRate] = (rates[q.sampleRate] || 0) + 1; mb += q.length * q.numberOfChannels * 4 / 1048576; } return JSON.stringify({ state: window.app?.game?.state, files: i.files, loaded: i.loaded.length, by: i.decodedBy, rates, mb: Math.round(mb), ctx: a.ctx?.state, live: a.live }); }));
  await b.close(); srv.close();
})();
