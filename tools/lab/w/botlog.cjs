// botlog.cjs <docs> "<query>" <seed> <clip> : plays without a picture; prints, inside that clip, every input of the autopilot and every hit (time in the clip, s, lane, hint, the hazard asked for)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [docs, q, seed, clip] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((r, s) => { const f = path.join(docs, decodeURIComponent(r.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(b); } }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 200, height: 420 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await p.evaluate(({ clip }) => {
    const a = window.__app, g = a.game, L = []; const f = (v) => (+v).toFixed(2); const P = g.player, inp = P.input.bind(P); let t0 = null;
    P.input = (d) => { const c = g.clip; if (c?.name === clip) L.push(`t ${f(c.t || 0)} s ${f(c.s)} lane ${P.lane} -> ${d} (hint ${c.lastHint} for ${c.lastNeed?.id || c.lastNeed?.kind} tti ${f((c.lastNeed?.sHit - c.s) / c.speed)})`); return inp(d); };
    let prev = ''; g.startRun(false);
    for (let i = 0; i < 60 * 170; i++) { a.bot(); a.step(1 / 60); const c = g.clip; const h = g.lives; if (h !== prev) { L.push(`-- lives/hits ${prev} -> ${h} in ${c?.name} t ${f(c?.t || 0)} s ${f(c?.s || 0)} lane ${P.lane}`); prev = h; } if (t0 && c?.name !== clip) break; if (c?.name === clip) t0 = 1; }
    return L;
  }, { clip }); console.log(out.join('\n')); await b.close(); srv.close(); process.exit(0);
});
