// lose.cjs <docs> <from> <clip> <out prefix> [lives] : plays from a scene, does nothing in <clip> until he is caught, and shows how it goes on: where he comes back, what is there 0.3, 1 and 2 seconds later, when the next threat comes
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, from, clip, out, lives = '1'] = process.argv.slice(2), root = path.resolve(docs), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('pageerror ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&seed=1&from=${from}&lives=${lives}&botoff=${clip}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { const a = window.__app; a.game.startRun(false); window.__go = (n, stop) => { const g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if (stop && stop(g)) break; } a.gfx.render(a.scene, a.camera, 1 / 60); return [g.state, g.clip?.name, +(g.clip?.s ?? -1).toFixed(1), g.lives]; }; });
  const say = async (w, f) => console.log(clip, w, JSON.stringify(await p.evaluate(f)));
  await say('caught', () => window.__go(3000, (g) => g.state !== 'play')); await say('back', () => window.__go(600, (g) => g.state === 'play'));
  await say('next threat', () => { const g = window.__app.game, c = g.clip; if (c?.type !== 'run') return c?.name; const s = c.s, v = c.speed, h = c.hazards.filter((h) => h.sHit > s).sort((a, b) => a.sHit - b.sHit)[0]; return h && [h.id || h.type, +((h.sHit - s) / v).toFixed(2) + 's']; });
  let i = 0; for (const n of [18, 42, 60]) { await say('+' + n, new Function(`return window.__go(${n})`)); await p.screenshot({ path: out + '_' + i++ + '.png' }); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
