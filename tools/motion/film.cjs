// Films the movements on the real people, from the built page (?motion=...), to be looked at:
//   node tools/motion/film.cjs strip out.jpg  [--n=14 --w=150 --h=200] <item> ...     one row of pictures per item
//   node tools/motion/film.cjs video out.mp4  [--w=480 --h=480 --fps=30] <item> ...   the items one after the other
// item: a clip or a scene (tools/motion/scenes.cjs), then options:  walk_a:body=chef,yaw=90,dist=60,from=0.2,to=1.6,speed=0.5,mirror=1,fov=32,y=11
// The page is served from the folder MOTION_DOCS (default docs): build it first. Needs playwright (NODE_PATH) and, for videos, ffmpeg.
const path = require('node:path'), fs = require('node:fs'), http = require('node:http'), os = require('node:os'), { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const SCENES = require('./scenes.cjs');

const args = process.argv.slice(2), flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; }, rest = args.filter((a) => !a.startsWith('--')), [mode, out, ...items] = rest;
const root = path.resolve(process.env.MOTION_DOCS || 'docs'), video = mode === 'video', W = +flag('w', video ? 480 : 150), H = +flag('h', video ? 480 : 200), N = +flag('n', 14), FPS = +flag('fps', 30), extra = flag('query', 'bare=1');
const parse = (s) => { const i = s.indexOf(':'), name = i < 0 ? s : s.slice(0, i), o = {}; if (i >= 0) for (const kv of s.slice(i + 1).split(',')) { const [k, v] = kv.split('='); o[k] = v === undefined ? 1 : isNaN(+v) ? v : +v; } return { name, o, scene: SCENES[name] ? SCENES[name].toString() : null }; };

(async () => {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
  const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('#')) console.log(m.text()); }); p.on('pageerror', (e) => console.log('PAGE', (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://127.0.0.1:${server.address().port}/?motion=all&shot=1&nogame=1&q=${flag('q', 'low')}&pr=1&${extra}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => {
    const M = window.__motion; M.label.style.display = 'none';
    /** sets one item up; returns what moves it: { dur, upd(t, dt) } */
    window.__stage = (it) => {
      M.clear(); const o = it.o; Object.assign(M.cam, { yaw: 35, pitch: 8, dist: 62, fov: 32, y: 11, x: null, z: null, on: null }); let s;
      if (it.scene) s = (0, eval)('(' + it.scene + ')')(M, o) || {};
      else { const names = it.name.split('+'), c = M.lib.get(names[0]); const list = names.map((n, i) => { const cl = M.lib.get(n), m = M.spawn(o.body && !String(o.body).includes('+') ? o.body : (String(o.body || '').split('+')[i] || (cl.rig === 'baby' ? 'baby' : ['cookA', 'cookB', 'cookC'][i % 3])), names.length > 1 ? (i - (names.length - 1) / 2) * (o.gap || 16) : 0, 0, o.face ? (i ? -90 : 90) : 0); m.play(n, { fade: 0, mirror: !!o.mirror, hold: !cl.loop, root: o.pin ? 'pin' : 'go' }); return m; }); if (c.rig === 'baby') Object.assign(M.cam, { dist: 34, y: 4 }); s = { dur: c.loop ? c.dur * (o.rounds || 1) : c.dur, list }; if (names.length > 1) Object.assign(M.cam, { x: 0, z: 0, dist: 80 }); }
      for (const k of ['yaw', 'pitch', 'dist', 'fov', 'y', 'x', 'z']) if (o[k] !== undefined) M.cam[k] = o[k]; const speed = o.speed || 1, from = o.from || 0, to = o.to ?? s.dur; let t = 0;
      const go = (T) => { while (t < T - 1e-6) { const dt = Math.min(1 / 60, T - t); if (s.update) s.update(t, dt); M.step(dt); t += dt; } }; M.step(1e-4); go(from); return (window.__cur = { from, to, go, speed, name: it.name, s, M });
    };
  });
  const list = items.map(parse); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  if (!video) {
    const url = await p.evaluate(([list, W, H, N]) => {
      const M = window.__motion, gl = document.getElementById('gl'), c = document.createElement('canvas'), top = 15; c.width = W * N; c.height = (H + top) * list.length; const g = c.getContext('2d'); g.fillStyle = '#17181a'; g.fillRect(0, 0, c.width, c.height);
      list.forEach((it, r) => {
        const S = window.__stage(it), n = N, y = r * (H + top); const keep = it.o.still ? { x: M.cam.x ?? 0, z: M.cam.z ?? 0 } : null; if (keep) Object.assign(M.cam, keep);
        for (let i = 0; i < n; i++) { const t = S.from + (S.to - S.from) * i / (n - 1); S.go(t); if (S.s.cam) S.s.cam(t); if (i === 0) M.render(); M.render(); g.drawImage(gl, i * W, y + top, W, H); g.fillStyle = '#ddd'; g.font = '11px sans-serif'; g.fillText(t.toFixed(2), i * W + 3, y + top + H - 4); }
        g.fillStyle = '#ffd060'; g.font = 'bold 12px sans-serif'; const cl = M.lib.has(it.name) ? M.lib.get(it.name) : null; g.fillText(it.name + '  ' + Object.entries(it.o).map((e) => e.join('=')).join(' ') + (cl ? '   ' + cl.dur.toFixed(2) + ' s ' + (cl.loop ? 'loop ' : '') + (cl.speed ? cl.speed.toFixed(1) + ' u/s ' : '') + Object.entries(cl.marks).map(([k, v]) => k + ' ' + v).join(' ') : ''), 4, y + 12);
      });
      return c.toDataURL('image/jpeg', 0.88);
    }, [list, W, H, N]);
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(`${out} ${W * N}x${(H + 15) * list.length}`);
  } else {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-')); let k = 0;
    for (const it of list) {
      const n = await p.evaluate(([it, FPS]) => { const S = window.__stage(it); return Math.round((S.to - S.from) / S.speed * FPS) + 1; }, [it, FPS]);
      for (let i = 0; i < n; i += 10) { const pics = await p.evaluate(([i, n, FPS]) => { const S = window.__cur, M = S.M, gl = document.getElementById('gl'), c = (window.__c2 ??= document.createElement('canvas')); c.width = gl.width; c.height = gl.height; const g = c.getContext('2d'), r = []; for (let j = i; j < Math.min(n, i + 10); j++) { const t = S.from + j / FPS * S.speed; S.go(t); if (S.s.cam) S.s.cam(t); M.render(); g.drawImage(gl, 0, 0); g.fillStyle = '#ffd060'; g.font = 'bold 13px sans-serif'; g.fillText(S.name + '  ' + t.toFixed(2), 8, 18); r.push(c.toDataURL('image/jpeg', 0.92)); } return r; }, [i, n, FPS]); for (const u of pics) fs.writeFileSync(path.join(dir, `f${String(k++).padStart(5, '0')}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', out]); fs.rmSync(dir, { recursive: true, force: true }); console.log(`${out} ${k} pictures, ${(k / FPS).toFixed(1)} s`);
  }
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
