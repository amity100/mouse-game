// follow.cjs <docs> "<query>" "<t1,t2,...>" "<js giving a Human, e.g. __dn.A.cplM.h>" "<yaw,pitch,dist,height,fov>[;...]" <out.png>: plays the game on, and at each moment looks at one person from the
// same side of him (yaw from his own front, degrees; height: of the point looked at), all in one sheet - how somebody really moves in his scene. env CW, CH (one picture), COLS, TURN=0 (yaw from the world's south), HIDE=1 (nobody else)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, who, cams, out] = process.argv.slice(2), root = path.resolve(docs), CW = +(process.env.CW || 300), CH = +(process.env.CH || 460);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: CW, height: CH }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 900))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (!/GL Driver/.test(m.text())) console.log(m.text().slice(0, 300)); } });
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; const a = window.__app; a.game.startRun(false); window.__n = 0; document.querySelectorAll('#ui > *').forEach((e) => (e.style.display = 'none')); window.__cv = []; });
  const T = times.split(',').map(Number), C = cams.split(';'), files = [];
  for (const t of T) for (const c of C) {
    const s = await p.evaluate(([t, c, who, turn, hide]) => {
      const a = window.__app, g = a.game; while (window.__n < t * 60) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); window.__n++; }
      const h = eval(who); if (!h) return 'nobody'; const r = h.root || h, v = c.split(',').map(Number), y = v[0] * Math.PI / 180 + (turn ? r.rotation.y : 0), e = v[1] * Math.PI / 180, k = a.camera, keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.near, k.far], P = r.position, vis = r.visible; r.visible = true;
      k.near = 0.6; k.far = 900; const tx = P.x, ty = P.y + v[3], tz = P.z; k.position.set(tx + Math.sin(y) * Math.cos(e) * v[2], ty + Math.sin(e) * v[2], tz + Math.cos(y) * Math.cos(e) * v[2]); k.up.set(0, 1, 0); k.lookAt(tx, ty, tz); k.fov = v[4] || 30; k.updateProjectionMatrix(); k.updateMatrixWorld();
      const off = []; if (hide) { const G = a.scene.getObjectByName('d2actors'); if (G) for (const o of G.children) if (o !== r && o.visible && !o.userData.held) { o.visible = false; off.push(o); } } if (hide) a.scene.traverse((o) => { if (!(o.isMesh || o.isPoints) || !o.visible || /floor/i.test(o.name) || (o.parent && o.parent.name === 'd2dyn')) return; for (let q = o; q; q = q.parent) if (q === r || q.userData.held) return; o.visible = false; off.push(o); });
      const L = a.gfx.look, K = [L.dof, L.speed, L.vig]; L.dof = L.speed = L.vig = 0; if (h.setLod) h.setLod(0); a.lights.update(a.focus, 0, k); a.gfx.render(a.scene, k, 1 / 60); a.gfx.render(a.scene, k, 1 / 60); [L.dof, L.speed, L.vig] = K; r.visible = vis; for (const o of off) o.visible = true;
      k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.near = keep[3]; k.far = keep[4]; k.updateProjectionMatrix(); k.updateMatrixWorld(); return '';
    }, [t, c, who, process.env.TURN !== '0', process.env.HIDE === '1']); if (s) console.log(t, s);
    const f = `${out}.${files.length}.png`; await p.screenshot({ path: f }); files.push(f);
  }
  await b.close(); srv.close();
  const { execFileSync } = require('node:child_process'), cols = +(process.env.COLS || Math.min(files.length, 10)); fs.writeFileSync(out + '.txt', files.join('\n'));
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
n=int(sys.argv[2]); f=sys.argv[3:]; a=[Image.open(x).convert('RGB') for x in f]; w,h=a[0].size
o=Image.new('RGB',(w*n,h*((len(a)+n-1)//n)))
for i,x in enumerate(a): o.paste(x,((i%n)*w,(i//n)*h))
o.save(sys.argv[1])`, out, String(cols), ...files]); for (const f of files) fs.unlinkSync(f); fs.unlinkSync(out + '.txt');
})().catch((e) => { console.error(e); process.exit(1); });
