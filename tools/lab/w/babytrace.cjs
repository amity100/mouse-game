// babytrace.cjs <docs> <seed> : the baby's hands beside the rat, step by step (her own frame), with what she is doing
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', every = +(process.argv[4] || 4), q = process.argv[5] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}&from=baby${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate((every) => {
    const app = window.__app, g = app.game, V = app.camera.position.constructor, A = new V(), R = new V(), res = []; g.startRun(false); const b = window.__dn.A.baby, ba = b.act, f = (v) => v.toFixed(1);
    let hands = {}; b.h.root.traverse((o) => { if (o.isBone && /^(hand|el|sh)[LR]$/.test(o.name)) hands[o.name] = o; });
    for (let i = 0; i < 60 * 9; i++) { if (g.clip.name !== 'baby' && i > 30) break; app.bot(); g.update(1 / 60); if (i % every) continue; const m = g.mouse.root; m.getWorldPosition(R); const r = b.h.root, c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y);
      const rel = (P) => { const dx = P.x - r.position.x, dz = P.z - r.position.z; return `${f(dx * c - dz * s)},${f(P.y)},${f(dx * s + dz * c)}`; };
      const ps = ['handL', 'handR', 'elL', 'elR', 'shL', 'shR'].map((n) => { hands[n].getWorldPosition(A); return rel(A); });
      res.push(`${(i / 60).toFixed(2)} s${f(g.clip.s || 0)} ${b.act.act ? b.act.act.type : '-'} v${f(b.act.v)} | rat ${rel(R)} | L ${ps[0]} R ${ps[1]} | eL ${ps[2]} eR ${ps[3]} | sL ${ps[4]} sR ${ps[5]} | up ${b.act.limbs.filter((l) => l.kind === 'hand').map((l) => +l.up).join('')}`); }
    return { res, s: ba.s, arm: ba.arm };
  }, every);
  console.log('scale', out.s, 'arm', out.arm); console.log(out.res.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
