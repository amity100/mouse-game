// node tools/play/dinematrix.cjs <seeds e.g. 1,3,5> [outFile] [only: hazard id]
// dining18: the fairness matrix of the dining hall. For every threat of the hall, every lane he can be in, and every move
// (nothing / left / right / jump / slide) made at a spread of moments before it lands, the run is played for real (no render)
// and the outcome kept: alive or dead, who killed him, and the CLOSEST the threat's own capsules came to his (negative: into
// him; a death needs more than 0.12 in). What it checks:
//   - from every lane there is at least one move, made 0.6 s or more before the hit, that lives (or, from the far lane of a
//     threat two lanes wide that is in sight long before: two swipes, the first a full second before)      (READABLE ESCAPE)
//   - nothing dies without real contact (closest > -0.12 and dead = PHANTOM)
// Run from the repo root.
const { open } = require('./serve.cjs'); const fs = require('node:fs');
(async () => {
  const seeds = (process.argv[2] || '1').split(',').map(Number), outFile = process.argv[3] || '', only = process.argv[4] || '';
  const S = await open(); let text = '', bad = 0;
  for (const seed of seeds) {
    const p = await (await S.browser.newContext({ viewport: { width: 412, height: 915 } })).newPage();
    p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
    await p.goto(S.url(`?shot=1&q=low&pr=1&seed=${seed}&mute=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    await p.evaluate(() => window.__app.game.startRun(false));
    // to the hall on the autopilot (this run's dice are rolled on the way)
    const pick = await p.evaluate(() => { const a = window.__app, g = a.game; for (let i = 0; i < 60 * 150 && g.clip?.name !== 'emerge' && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); g.update(1 / 60); } return g.diningPick; });
    const list = await p.evaluate(() => { const d = window.__dn, g = window.__app.game; return d.hazards.filter((h) => !h.off).map((h) => { const ci = g.clips.findIndex((c) => c.hazards && c.hazards.includes(h)); return { id: h.id, type: h.type, sHit: h.sHit, ci, clip: g.clips[ci].name, s0: g.clips[ci].s0, speed: g.clips[ci].speed }; }); });
    text += `\n=== seed ${seed}: ${pick}\n`;
    for (const H of list) {
      if (only && H.id !== only) continue;
      const res = await p.evaluate(([H]) => {
        const a = window.__app, g = a.game, d = window.__dn, clip = g.clips[H.ci], hz = d.hazards.find((h) => h.id === H.id);
        const TT = [1.0, 0.8, 0.6, 0.45, 0.3, 0.15], MOVES = ['left', 'right', 'up', 'down', 'left2', 'right2'], out = [];
        const lead = Math.min(1.7, (H.sHit - H.s0) / H.speed - 0.02);
        const others = d.hazards.filter((h) => h !== hz).map((h) => [h, h.off]);      // (each threat by itself: what the others do to the same run is the human test's business)
        const run = (lane, move, at) => {
          g.state = 'play'; g.timeScale = 1; g.slowTarget = 1; g.hitstop = 0; g.dnHit = null; g.ci = H.ci; g.clip = clip; clip.enter(H.sHit - lead * H.speed); for (const o of others) o[0].off = true; g.player.reset(lane);
          const f0 = g.fails; let done = false, tEnd = 0;
          for (let i = 0; i < 60 * 4; i++) {
            const tti = (hz.sHit - clip.s) / clip.speed;
            if (move && !done && tti <= at) { g.player.input(move.replace('2', '')); done = true; }
            if (move && move.endsWith('2') && done !== 2 && tti <= at - 0.35) { g.player.input(move.replace('2', '')); done = 2; }      // (left2 / right2: two lanes over, the second swipe 0.35 s after the first)
            g.update(1 / 60); a.particles.update(1 / 60);
            if (g.fails > f0) return { dead: true, by: g.dnHit?.id ?? '?', d: hz.minD, tti: +tti.toFixed(2) };
            if (g.clip !== clip || tti < -1.2) break;
          }
          return { dead: false, d: hz.minD };
        };
        for (const lane of [-1, 0, 1]) {
          const row = { lane, nothing: run(lane, null, 0), moves: {} };
          for (const m of MOVES) { if ((m === 'left' && lane === -1) || (m === 'right' && lane === 1) || (m === 'left2' && lane !== 1) || (m === 'right2' && lane !== -1)) continue; row.moves[m] = TT.filter((t) => t <= lead).map((t) => ({ t, ...run(lane, m, t) })); }
          out.push(row);
        }
        for (const o of others) o[0].off = o[1]; g.state = 'play'; return { lead, out, lanes: hz.lanes };
      }, [H]);
      const f = (r) => (r.dead ? (r.by === H.id ? 'X' : 'x') : '.') ;
      let head = `-- ${H.id} (${H.type}, clip ${H.clip}, lanes ${JSON.stringify(res.lanes)}, run-up ${res.lead.toFixed(2)} s)   move made at tti = ${[1.0, 0.8, 0.6, 0.45, 0.3, 0.15].filter((t) => t <= res.lead).join(' ')}   (. alive, X killed by it, x killed by another)\n`;
      for (const row of res.out) {
        let line = `   lane ${String(row.lane).padStart(2)}: nothing ${f(row.nothing)} (closest ${row.nothing.d.toFixed(2)})`;
        let escape = !row.nothing.dead, phantom = row.nothing.dead && row.nothing.by === H.id && row.nothing.d > -0.12, worst = row.nothing.dead ? row.nothing.d : 0;
        for (const [m, arr] of Object.entries(row.moves)) {
          line += `  ${m} ${arr.map(f).join('')}`;
          for (const r of arr) { if (!r.dead && r.t >= (m.endsWith('2') ? 1.0 : 0.6)) escape = true; if (r.dead && r.by === H.id && r.d > -0.12) phantom = true; }
          const deaths = arr.filter((r) => r.dead && r.by === H.id); if (deaths.length) line += `(${Math.max(...deaths.map((r) => r.d)).toFixed(2)})`;
        }
        if (!escape) { line += '   << NO READABLE ESCAPE'; bad++; } if (phantom) { line += '   << PHANTOM'; bad++; }
        head += line + '\n';
      }
      text += head; process.stdout.write(head);
    }
    await p.close();
  }
  text += `\n${bad} problem(s)\n`; console.log(`${bad} problem(s)`);
  if (outFile) fs.writeFileSync(outFile, text);
  await S.close();
})();
