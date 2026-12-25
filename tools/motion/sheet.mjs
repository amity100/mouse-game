// Draws contact sheets of simple figures (capsules, ellipsoids, boxes) with three.js in a headless browser: two seconds a sheet.
// rows: [{ label, cells: [{ t, text?, parts: [{ k: 'c' capsule a b r | 'e' ellipsoid c r[3] q | 'b' box c s[3] q, col }] }] }], every cell centred on x = 0, floor y = 0
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const three = path.resolve(path.dirname(require.resolve('three')), '..');

const html = `<!doctype html><body style="margin:0;background:#1b1d22"><canvas id=c></canvas><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><script type="module">
import * as THREE from 'three';
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
window.draw = (rows, CW, H, UH, tiltA, base) => {
  const S = new THREE.Scene(); S.background = new THREE.Color(0x24262c); S.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.6)); const L = new THREE.DirectionalLight(0xffffff, 2.2); L.position.set(3, 6, 8); S.add(L);
  const N = Math.max(...rows.map((r) => r.cells.length)); let nc = 0, ne = 0, nb = 0; for (const r of rows) for (const c of r.cells) for (const p of c.parts) p.k === 'c' ? nc++ : p.k === 'e' ? ne++ : nb++;
  const lam = () => new THREE.MeshLambertMaterial(), C = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 1, 3, 9), lam(), nc || 1), E = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), lam(), ne || 1), B = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam(), nb || 1); let ic = 0, ie = 0, ib = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), tq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tiltA), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), c = new THREE.Color();
  const UW = UH * CW / H;
  rows.forEach((r, ri) => r.cells.forEach((cell, ci) => {
    const o = new THREE.Vector3((ci + 0.5) * UW, -(ri + 1) * UH + base, 0);
    for (const p of cell.parts) {
      if (p.k === 'c') { a.fromArray(p.a).applyQuaternion(tq); b.fromArray(p.b).applyQuaternion(tq); d.subVectors(b, a); const len = d.length() || 0.01; q.setFromUnitVectors(up, d.normalize()); m.compose(a.add(b).multiplyScalar(0.5).add(o), q, s.set(p.r, Math.max(0.05, len / 3 * 1.05), p.r)); C.setMatrixAt(ic, m); C.setColorAt(ic++, c.set(p.col)); }
      else { a.fromArray(p.c).applyQuaternion(tq).add(o); q2.fromArray(p.q || [0, 0, 0, 1]); q.copy(tq).multiply(q2); m.compose(a, q, s.fromArray(p.k === 'e' ? p.r : p.s)); if (p.k === 'e') { E.setMatrixAt(ie, m); E.setColorAt(ie++, c.set(p.col)); } else { B.setMatrixAt(ib, m); B.setColorAt(ib++, c.set(p.col)); } }
    }
  }));
  C.count = ic; E.count = ie; B.count = ib; S.add(C, E, B);
  const lines = []; rows.forEach((r, ri) => { const y = -(ri + 1) * UH + base; lines.push(0, y, -30, N * UW, y, -30); }); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); S.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x5a5e68 })));
  const W = N * CW, HH = rows.length * H; R.setPixelRatio(1); R.setSize(W, HH); const cam = new THREE.OrthographicCamera(0, N * UW, 0, -rows.length * UH, -200, 200); R.render(S, cam);
  document.querySelectorAll('div').forEach((e) => e.remove());
  rows.forEach((r, ri) => { const e = document.createElement('div'); e.textContent = r.label; e.style.cssText = 'position:absolute;left:4px;top:' + (ri * H + 2) + 'px;font:bold 12px sans-serif;color:#ffd27a'; document.body.append(e); r.cells.forEach((cell, ci) => { const f = document.createElement('div'); f.textContent = cell.text ?? cell.t.toFixed(2); f.style.cssText = 'position:absolute;left:' + (ci * CW + 3) + 'px;top:' + (ri * H + H - 13) + 'px;font:10px sans-serif;color:' + (cell.tc || '#9aa'); document.body.append(f); }); });
  return [W, HH];
};
window.__ok = true;
</script>`;

export async function drawSheets(sheets) {
  const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(html); } if (u.startsWith('/three/')) { const f = path.join(three, path.normalize(u.slice(7))); if (f.startsWith(three) && fs.existsSync(f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(f)); } } r.writeHead(404); r.end(); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  try {
    for (const { out, rows, cw, h, units = 33, tilt = 0.16, base = 2.2 } of sheets) {
      const N = Math.max(...rows.map((r) => r.cells.length)), page = await b.newPage({ viewport: { width: N * cw, height: rows.length * h } });
      page.on('pageerror', (e) => console.log('[pageerror]', e.message)); await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => window.__ok);
      const [w, hh] = await page.evaluate(([a, b, c, d, e, f]) => window.draw(a, b, c, d, e, f), [rows, cw, h, units, tilt, base]), png = out.endsWith('.png');
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await page.screenshot({ path: out, type: png ? 'png' : 'jpeg', ...(png ? {} : { quality: 82 }), clip: { x: 0, y: 0, width: w, height: hh } }); await page.close(); console.log(out, w + 'x' + hh);
    }
  } finally { await b.close(); server.close(); }
}
