// node tools/play/cheface.cjs <outDir> <tag> : the chef during the table run (camera ~35 from him) at q=med and q=low:
// full frame + a 3x crop of his head; logs his distance from the lens, his LOD and whether his eye meshes are drawn
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const out = process.argv[2], tag = process.argv[3] || 'x'; fs.mkdirSync(out, { recursive: true });
  const S = await open();
  for (const q of ['med', 'low']) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=${q}&pr=1&sim=2,6&seed=1`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(() => {
      const a = window.__app, g = a.game, cam = a.camera; let chef = null; for (const h of g.people) if (h.opt.body === 'chef') chef = h;
      const hp = chef.headPos(chef.root.position.clone()); const d = hp.distanceTo(cam.position); const sp = hp.clone().project(cam);
      let eyes = 0; chef.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.material?.type === 'MeshPhysicalMaterial') { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) eyes++; } });
      return { d: +d.toFixed(1), lod: chef.lod ? 'light(.lo)' : 'full', eyes, x: (sp.x * 0.5 + 0.5) * innerWidth, y: (1 - (sp.y * 0.5 + 0.5)) * innerHeight };
    });
    const f = path.join(out, `chef_${tag}_q${q}.png`); await p.screenshot({ path: f });
    const cx = Math.max(0, Math.min(412 - 120, r.x - 60)), cy = Math.max(0, Math.min(915 - 120, r.y - 60));
    await p.screenshot({ path: path.join(out, `chef_${tag}_q${q}_head.png`), clip: { x: cx, y: cy, width: 120, height: 120 } });
    console.log(`${tag} q=${q}: chef ${r.d} from the lens, head mesh ${r.lod}, eye meshes drawn: ${r.eyes} -> ${f}`); await p.close();
  }
  await S.close();
})();
