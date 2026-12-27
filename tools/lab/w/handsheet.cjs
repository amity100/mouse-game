// handsheet.cjs <docs> <out.png> <who> [light]: one person's hands in several poses, from several sides
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, who = 'chef', light = 'kitchen'] = process.argv.slice(2); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((r, s) => { const p = path.join(dir, decodeURIComponent(r.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); s.end(d); } }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await (await b.newContext({ viewport: { width: 500, height: 500 }, deviceScaleFactor: 1 })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); });
  await pg.goto(`http://localhost:${srv.address().port}/?people=${who}&nogame=1&shot=1`); await pg.waitForFunction('window.__ready && window.sheet', null, { timeout: 90000 });
  const c = (pose, bone, yaw, pitch, more = {}) => ({ who, pose, bone, yaw, pitch, dist: 15, at: [0, -1.2, 0], light, label: `${pose} ${bone} ${yaw}`, ...more });
  const spec = { w: 420, h: 420, cols: 5, all: { fov: 28 }, cells: [
    c('stand', 'handL', 20, 5), c('stand', 'handL', 95, 5), c('stand', 'handL', 185, 5), c('stand', 'handR', -60, 10), c('stand', 'handL', 60, 5, { lod: 'mid' }),
    c('up', 'handL', 0, 0, { at: [0, 1.2, 0] }), c('up', 'handL', 180, 0, { at: [0, 1.2, 0] }), c('up', 'handL', 80, 0, { at: [0, 1.2, 0] }), c('reach', 'handL', 30, -10, { at: [0, 0, 1.4] }), c('reach', 'handL', 100, 5, { at: [0, 0, 1.4] }),
    c('fist', 'handL', 40, 5, { at: [0, 0, 0] }), c('fist', 'handL', 130, 5, { at: [0, 0, 0] }), c('point', 'handR', -60, 5, { at: [0, 0, 1] }), c('point', 'handR', 20, 5, { at: [0, 0, 1] }), c('up', 'handL', 20, 0, { at: [0, 1.2, 0], lod: 'mid' })] };
  const url = await pg.evaluate((s) => window.sheet(s), spec); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(JSON.stringify(await pg.evaluate('window.__tris'))); await b.close(); srv.close(); process.exit(0); });
