// boot.cjs <docs> <out prefix> <w> <h> "<ms,ms,…>" [throttle] : the loading screen as the player sees it: pictures of the page at those moments (from the compositor: they come even while the page is busy), and how the bar goes
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, out, w, h, list, throttle = '0'] = process.argv.slice(2), root = path.resolve(docs), times = list.split(',').map(Number);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); console.log('404', p); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, isMobile: +w < +h, hasTouch: true, locale: process.env.LOC || 'he-IL' }), p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  const cdp = await ctx.newCDPSession(p); let last = null, n = 0; const t0 = Date.now(); cdp.on('Page.screencastFrame', (f) => { last = f.data; n++; cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  if (+throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +throttle });
  await p.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); p.goto(`http://localhost:${srv.address().port}/?pr=0.3&seed=1${process.env.Q || ''}`).catch(() => {});
  for (let i = 0; i < times.length; i++) { await new Promise((r) => setTimeout(r, Math.max(0, times[i] - (Date.now() - t0)))); if (last) fs.writeFileSync(`${out}_${i}.png`, Buffer.from(last, 'base64')); console.log(times[i], 'frames so far', n); }
  const d = await Promise.race([p.evaluate(() => ({ long: window.__long, boot: getComputedStyle(document.getElementById('boot')).display, bar: document.getElementById('bootbar').style.transform })), new Promise((r) => setTimeout(() => r('busy'), 9000))]); console.log(JSON.stringify(d).slice(0, 1500));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
