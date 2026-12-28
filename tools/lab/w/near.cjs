// near.cjs <docs> "<query>" <t> <out.png> "<js giving a Vector3 in the world, e.g. bone(H,'handL')>" "<who: js giving a Human>" "yaw,pitch,dist,fov[;...]" "<js1>;;<js2>…": the game at t, seen by a lens beside one point; one row per piece of js (they add up)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, target, who, cams, js = '1'] = process.argv.slice(2), root = path.resolve(docs), CW = +(process.env.CW || 600), CH = +(process.env.CH || 600);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: CW, height: CH }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 900)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1${/seed=/.test(q) ? '' : '&seed=1'}&see=all${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate((t) => { if (window.__LENS) window.__LENS.all = true; const a = window.__app, g = a.game; g.startRun(false); document.querySelectorAll('#ui > *').forEach((e) => (e.style.display = 'none')); for (let n = 0; n < t * 60; n++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); } window.bone = (H, n) => { let r = null; H.root.traverse((o) => { if (o.isBone && o.name === n) r = o; }); H.root.updateMatrixWorld(true); const v = H.root.position.clone(); return r ? r.getWorldPosition(v) : v; }; }, +t);
  const C = cams.split(';'), J = js.split(';;'), files = [];
  for (const j of J) for (const c of C) {
    const s = await p.evaluate(([c, j, target, who]) => {
      const a = window.__app, g = a.game, H = eval(who); window.H = H; const say = j !== '1' && c === window.__c0 ? '' : ''; let r = ''; if (window.__last !== j) { window.__last = j; const x = eval(j); r = typeof x === 'string' ? x : ''; }
      const P = eval(target), v = c.split(',').map(Number), y = v[0] * Math.PI / 180, e = v[1] * Math.PI / 180, k = a.camera, keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.near, k.far]; k.near = 0.3; k.far = 900; k.position.set(P.x + Math.sin(y) * Math.cos(e) * v[2], P.y + Math.sin(e) * v[2], P.z + Math.cos(y) * Math.cos(e) * v[2]); k.up.set(0, 1, 0); k.lookAt(P.x, P.y, P.z); k.fov = v[3] || 30; k.updateProjectionMatrix(); k.updateMatrixWorld();
      const L = a.gfx.look, K = [L.dof, L.speed, L.vig]; L.dof = L.speed = L.vig = 0; if (H && H.setLod) H.setLod(0); a.lights.update(a.focus, 0, k); a.gfx.render(a.scene, k, 1 / 60); a.gfx.render(a.scene, k, 1 / 60); [L.dof, L.speed, L.vig] = K; k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.near = keep[3]; k.far = keep[4]; k.updateProjectionMatrix(); k.updateMatrixWorld(); return r;
    }, [c, j, target, who]); if (s) console.log(s.slice(0, +(process.env.LONG || 1500)));
    const f = `${out}.${files.length}.png`; await p.screenshot({ path: f }); files.push(f);
  }
  await b.close(); srv.close(); const { execFileSync } = require('node:child_process');
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
n=int(sys.argv[2]); a=[Image.open(x).convert('RGB') for x in sys.argv[3:]]; w,h=a[0].size
o=Image.new('RGB',(w*n,h*((len(a)+n-1)//n)))
for i,x in enumerate(a): o.paste(x,((i%n)*w,(i//n)*h))
o.save(sys.argv[1])`, out, String(C.length), ...files]); for (const f of files) fs.unlinkSync(f);
})().catch((e) => { console.error(e); process.exit(1); });
