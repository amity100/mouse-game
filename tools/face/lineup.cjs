// node tools/face/lineup.cjs <outDir> name[,name...] [q=med] [hat=same|own] :   (run from the repo root; reads docs/)
// then: python3 tools/face/mont.py out.png 300 <outDir>/<name>_shout.png:<name> ...
// every cast member in turn on handA's mark in the real table frame (sim=2,24, .lo head,
// d=38), the hat recoloured the same for all; a crop of the head in his shouting pose and in a neutral one
const { open } = require('../play/serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
const cast = (() => { const t = fs.readFileSync('src/world/cast.js', 'utf8'), W = 0xf4f1ea, o = {}; for (const m of t.matchAll(/^\s+(\w+): \(\) => H\((\{.*?\})\),/gm)) o[m[1]] = eval('(' + m[2] + ')'); return o; })();
(async () => { const [out, names, q = 'med', hat = 'same'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const S = await open();
  const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(S.url(`?shot=1&q=${q}&pr=1&sim=2,24&seed=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  for (const n of names.split(',')) for (const mode of ['shout', 'neutral']) {
    const opt = JSON.parse(JSON.stringify(cast[n])); if (hat === 'same') opt.palette.hat = 0xcfc8ba;
    const r = await p.evaluate(([so, opt, mode]) => { const a = window.__app, g = a.game, cam = a.camera;
      if (!a._slot) { for (const h of g.people) if (h.opt.head === so.head && h.opt.skin === so.skin && h.root.visible) a._slot = h; a._pose = { ...a._slot.pose }; a._slot.root.visible = false; }
      const sl = a._slot; if (a._cur) { a._cur.root.parent.remove(a._cur.root); }
      const h = a._cur = new sl.constructor(a.models, opt); sl.root.parent.add(h.root); h.root.position.copy(sl.root.position); h.root.rotation.copy(sl.root.rotation); Object.assign(h.pose, a._pose); if (mode === 'neutral') Object.assign(h.pose, { mouth: 0, brow: 0, eye: 1 });
      h.blinkT = 99; h.blink = 0; h.apply(0.016); h.apply(0.016); h.setLod(sl.lod); h.setShadows(false); h.root.updateMatrixWorld(true);
      a.lights.update(a.focus, 0); a.gfx.render(a.scene, cam, 1 / 60); a.gfx.render(a.scene, cam, 1 / 60);
      const hp = h.headPos(), sp = hp.clone().project(cam); return { x: (sp.x * 0.5 + 0.5) * innerWidth, y: (1 - (sp.y * 0.5 + 0.5)) * innerHeight, d: hp.distanceTo(cam.position), lod: h.lod };
    }, [cast.handA, opt, mode]);
    const sz = 76; await p.screenshot({ path: path.join(out, `${n}_${mode}.png`), clip: { x: Math.max(0, Math.min(412 - sz, r.x - sz / 2)), y: Math.max(0, Math.min(915 - sz, r.y - sz * 0.55)), width: sz, height: sz } });
    if (mode === 'shout') console.log(n, 'd=' + r.d.toFixed(0), r.lod ? '.lo' : 'hi'); }
  await S.close(); })();
