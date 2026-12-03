// node tools/play/pops.cjs <seeds> : whole run on the autopilot; logs every frame where a person (or a trolley) is switched
// visible / invisible by the code WHILE it is in the picture (its bounding sphere inside the camera's frustum before and
// after): a pop. With where on screen (screen x of its centre, -1..1) and how big it is (screen height fraction).
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1,2').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; }); const S = await open();
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const out = await p.evaluate(() => {
      const a = window.__app, g = a.game, cam = a.camera, T = window.THREE_ || null; g.startRun(false);
      const objs = []; for (const h of g.people) objs.push({ o: h.root, name: h.opt.body + '/' + (h.opt.head || '') + (h.root.userData.tag ? '[' + h.root.userData.tag + ']' : ''), r: 13 * h.opt.scale, cy: 13 * h.opt.scale, human: true });
      g.scene.traverse((o) => { if (o.isGroup && o.userData && o.userData.wheels && o.userData.len) { if (o.userData.len > 3) objs.push({ o, name: 'trolley' + (o.userData.tag ? '[' + o.userData.tag + ']' : ''), r: o.userData.len * 0.7, cy: 5 }); } });      // (a passer-by's empty group: nothing to see)
      const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const v = cam.position.clone(), m = cam.projectionMatrix.clone(), log = [];
      const P = (x, y, z) => { v.set(x, y, z).project(cam); return v; };
      const inView = (ob) => {
        const c = ob.o.getWorldPosition(v.clone()); c.y += ob.cy;
        const fr = a.camera; const pr = c.clone().project(fr); const d = c.distanceTo(fr.position);
        const halfH = Math.tan(fr.fov * Math.PI / 360) * d, rs = ob.r / halfH;      // (radius in NDC units, roughly)
        const behind = c.clone().applyMatrix4(fr.matrixWorldInverse).z > ob.r;
        return { on: !behind && Math.abs(pr.x) < 1 + rs * 0.9 / fr.aspect && Math.abs(pr.y) < 1 + rs * 0.9, x: pr.x, size: rs, d };
      };
      let prev = objs.map((ob) => vis(ob.o));
      for (let i = 0; i < 60 * 100; i++) {      // (100 s of sim: the whole run with its 7 s opening and the dining room)
        if (g.state === 'results') break;
        if (g.state === 'play' && g.clip.type === 'run' && g.clip.lastHint?.length) g.player.input(g.clip.lastHint[0]);
        g.update(1 / 60); a.particles.update(1 / 60); cam.updateMatrixWorld();
        objs.forEach((ob, k) => {
          const now = vis(ob.o); if (now === prev[k]) return; prev[k] = now;
          const iv = inView(ob);
          if (iv.on) log.push(`${(i / 60).toFixed(2)}s ${g.clip.name} ${ob.name} ${now ? 'IN ' : 'OUT'} at x=${iv.x.toFixed(2)} size=${iv.size.toFixed(2)} d=${iv.d.toFixed(0)}`);
        });
      }
      return log;
    });
    console.log(`seed ${seed}: ${out.length} pops in the picture`); for (const l of out) console.log('   ' + l);
    await p.close();
  }
  await S.close();
})();
