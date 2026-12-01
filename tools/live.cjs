const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 500)));
  await p.goto(`http://localhost:${server.address().port}/?q=low&pr=0.4`);
  await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 120000 });
  console.log('title ok; boot hidden:', await p.evaluate(() => getComputedStyle(document.getElementById('boot')).display));
  await p.touchscreen.tap(206, 500);
  await p.waitForTimeout(2500);
  const a = await p.evaluate(async () => {
    const A = window.__app.audio, g = window.__app.game; const out = { state: g.state, clip: g.clip?.name, ready: A.ready, ctx: A.ctx?.state };
    const names = ['jump', 'land', 'swish', 'whoosh', 'throw', 'slide', 'skid', 'bump', 'cheese', 'thunk', 'clang', 'clatter', 'crash', 'splat', 'thud', 'cartPass', 'hit', 'squeak', 'gulp', 'sting', 'fall', 'scurry', 'doors', 'win'];
    const bad = [];
    for (const n of names) { try { A.sfx(n, 1); } catch (e) { bad.push(n + ': ' + e.message); } }
    for (const w of ['chef', 'cook', 'waiter', 'handA', 'handB']) { try { A.voice(w, 'È COLPA TUA! MAMMA MIA!!!', 1.2); } catch (e) { bad.push('voice ' + w + ': ' + e.message); } }
    for (const s of ['intro', 'chase', 'silence', 'chase2', 'finale', 'chase']) { try { A.scene(s); A.update(0.016, 1); } catch (e) { bad.push('scene ' + s + ': ' + e.message); } }
    out.bad = bad;
    await new Promise((r) => setTimeout(r, 2500));
    out.music = !!A.musicBuf; out.musicDur = A.musicBuf?.duration; out.playing = !!A.musicSrc;
    return out;
  });
  console.log(JSON.stringify(a));
  // swipe a few times with real touch events while the game runs
  const swipe = async (dx, dy) => { const cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] }); for (let i = 1; i <= 4; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 + dx * i / 4, y: 600 + dy * i / 4 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const before = await p.evaluate(() => ({ lane: window.__app.game.player.lane, clip: window.__app.game.clip.name, s: window.__app.game.clip.s }));
  await p.waitForFunction(() => window.__app.game.clip.type === 'run' && window.__app.game.state === 'play', null, { timeout: 90000 });      // (the first interactive run, whatever the level calls it)
  await swipe(80, 0); await p.waitForTimeout(400);
  const l1 = await p.evaluate(() => window.__app.game.player.lane);
  await swipe(-80, 0); await swipe(-80, 0); await p.waitForTimeout(400);
  const l2 = await p.evaluate(() => window.__app.game.player.lane);
  await swipe(0, -80); await p.waitForTimeout(150);
  const air = await p.evaluate(() => window.__app.game.player.air);
  console.log('before', JSON.stringify(before), 'after right:', l1, 'after 2x left:', l2, 'jumping:', air);
  await p.waitForTimeout(3000);
  const st = await p.evaluate(() => { const g = window.__app.game, q = window.__app.quality; return { state: g.state, clip: g.clip.name, s: g.clip.s && +g.clip.s.toFixed(1), cheese: g.cheese, fails: g.fails, pr: +q.pr.toFixed(2), avgMs: q.lastAvg && +q.lastAvg.toFixed(1), level: q.level, hud: getComputedStyle(document.querySelector('.hud')).opacity }; });
  console.log(JSON.stringify(st));
  await p.screenshot({ path: process.argv[2] });
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
