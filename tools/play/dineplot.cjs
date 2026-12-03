// node tools/play/dineplot.cjs <seeds> [outDir=preview/dine18] : the rat's ACTUAL way through the dining hall (autopilot run), from
// above, over the footprints of the tables and chairs -> <outDir>/path_seed<N>.png (drawn by dineplot.py) and the count of tables
// he passes: a table counts when its CENTRE is within one table-width (2R = 14 units) of the middle of his way (the middle lane;
// he himself is up to one lane, 3 units, either side of it: the line drawn is where he really ran). The long table: its outline. No rendering: no render lock needed.
const { open } = require('./serve.cjs'); const fs = require('node:fs'); const { execFileSync } = require('node:child_process'); const path = require('node:path');
(async () => {
  const seeds = (process.argv[2] || '1,3').split(',').map(Number), outDir = process.argv[3] || 'preview/dine18'; fs.mkdirSync(outDir, { recursive: true });
  const S = await open();
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=low&pr=0.3&nobot=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const d = await p.evaluate(() => {
      const a = window.__app, g = a.game, D = window.__dn; g.startRun(false); const pts = [], marks = []; let last = '';
      for (let i = 0; i < 60 * 150 && g.state !== 'results'; i++) {
        const c = g.clip; if (c.name !== last) { last = c.name; marks.push({ clip: c.name, i: pts.length }); }
        if (g.state === 'play' && c.type === 'run' && c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]);
        if (D.clips.includes(c) && g.state === 'play') { const f = c.type === 'run' ? D.PATH.at(c.s, {}) : { x: g.mouse.root.position.x, z: g.mouse.root.position.z }; pts.push([+g.mouse.root.position.x.toFixed(2), +g.mouse.root.position.z.toFixed(2), D.clips.indexOf(c), +f.x.toFixed(2), +f.z.toFixed(2)]); }
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      const A = D.SET.anchors, chairs = [];
      for (const t of A.tables) for (const s of t.seats) { const ch = D.SET.dyn.chairs[s.id]; chairs.push({ x: ch ? ch.userData.home.x : s.x, z: ch ? ch.userData.home.z : s.z, h: s.heading, live: !!ch, who: s.who }); }
      return { pts, marks, fails: g.fails, tables: A.tables.map((t) => ({ id: t.id, x: t.x, z: t.z, r: t.r, long: !!t.long, x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, dyn: t.dyn })), chairs, hall: D.HALL, clips: D.clips.map((c) => c.name), pick: g.diningPick,
        people: Object.entries(D.A).filter(([k]) => /^(cpl|wTray|stepL|st[ABC]|wDrop)/.test(k)).map(([k, a]) => ({ k })) };
    });
    // the count
    const W = 14, near = [], upTo = d.clips.indexOf('uproar');
    for (const t of d.tables) {
      let best = 1e9, bi = -1, clip = -1;
      for (let i = 0; i < d.pts.length; i++) { const [, , c, x, z] = d.pts[i]; const dd = t.long ? Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.z0 - z, 0, z - t.z1)) + 7 : Math.hypot(x - t.x, z - t.z); if (dd < best) { best = dd; bi = i; clip = c; } }
      t.d = +best.toFixed(1); t.clip = d.clips[clip]; t.near = best <= W; if (t.near) near.push(t);
    }
    near.sort((a, b) => d.pts.findIndex((q) => 0) - 0);
    const before = near.filter((t) => d.clips.indexOf(t.clip) < upTo), after = near.filter((t) => d.clips.indexOf(t.clip) >= upTo);
    d.count = { before: before.length, after: after.length, W }; d.seed = seed;
    const json = path.join(outDir, `path_seed${seed}.json`); fs.writeFileSync(json, JSON.stringify(d));
    execFileSync('python3', ['-I', path.join(__dirname, 'dineplot.py'), json, path.join(outDir, `path_seed${seed}.png`)]);
    console.log(`seed ${seed} (${d.pick}) fails=${d.fails}: tables with their centre within ${W} of the middle of his way: ${before.length} before the uproar [${before.map((t) => `${t.id} ${t.d}`).join(', ')}] + ${after.length} in the uproar and out [${after.map((t) => `${t.id} ${t.d}`).join(', ')}] -> ${path.join(outDir, `path_seed${seed}.png`)}`);
    await p.close();
  }
  await S.browser.close(); process.exit(0);
})();
