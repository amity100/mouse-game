// node tools/play/restart.cjs <seed> [clip:k ... climb:1 climb:2 ... again] : (climb:k = late for the climb's k-th step: the mop) ONE HIT = BACK TO THE START, checked. Plays the run on the autopilot, except that
// it lets the k-th threat that asks for a move in <clip> hit him once (default: kitchen:1, table:1, traffic:1, tutorial:1 - a lesson
// missed: a stumble, no fail, the rest of the run the same); then the autopilot
// plays the restart to the end card. Checks: exactly one fail; no page errors; the restart picks up at the retry point; every threat
// of the second pass is the same (what, where, which lanes) as on a fresh run; nobody pops in or out in the picture on the second
// pass who does not on a fresh run (pops.cjs: the same rule); the draw calls at a kitchen sample are the same as on the fresh run (nothing of the last attempt left about).
const { open } = require('./serve.cjs');
(async () => {
  const seed = +(process.argv[2] || 1), cases = process.argv.slice(3).length ? process.argv.slice(3) : ['kitchen:1', 'table:1', 'traffic:1', 'tutorial:1'];
  const S = await open(); let bad = 0; const again = cases.includes('again'); if (again) cases.splice(cases.indexOf('again'), 1);
  const play = async (clipName, k) => {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(S.url(`?shot=1&q=high&pr=0.4&seed=${seed}&nobot=1&lives=1`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(([clipName, k]) => {
      const a = window.__app, g = a.game, cam = a.camera; g.startRun(false);
      const passes = [[]], seen = [new Set()], calls = [], pops = [], popAt = []; let n = 0, key = '', skipH = null, restart = null, pass = 0, sampled = false;
      const people = g.people.map((h) => ({ o: h.root, r: 13 * h.opt.scale, name: h.opt.body + '/' + (h.opt.head || '') + (h.root.userData.tag ? '[' + h.root.userData.tag + ']' : '') }));
      const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const inPic = (ob) => { const c = ob.o.getWorldPosition(cam.position.clone()); c.y += ob.r; const v = c.clone().applyMatrix4(cam.matrixWorldInverse); if (-v.z < 1) return false; const pr = c.clone().project(cam), rs = ob.r / (Math.tan(cam.fov * Math.PI / 360) * -v.z); return Math.abs(pr.x) < 1 + rs * 0.9 / cam.aspect && Math.abs(pr.y) < 1 + rs * 0.9 ? { on: Math.abs(pr.x) <= 1, x: pr.x, size: rs } : false; };
      let prev = people.map((ob) => vis(ob.o)), cutFrame = false;
      for (let i = 0; i < 60 * 190; i++) {      // (190 s of sim: a whole run with the opening and the dining room, then the AGAIN run)
        const t = i / 60, c = g.clip;
        if (g.state === 'results') { if (clipName === 'again' && pass === 0) { pass = 1; passes.push([]); seen.push(new Set()); sampled = false; g.startRun(true); cutFrame = true; continue; } break; }      // (AGAIN from the end card: what it switches as it cuts to the kitchen is not a pop)
        if (g.state === 'play' && c.type === 'run') {
          const h = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
          if (h && h !== key && c.name === clipName && !skipH && pass === 0) { n++; if (n === k) skipH = c.hazards.filter((z) => !z.off && z.locked && !z.passed && (z.sHit - c.s) / c.speed > 0 && z.inDanger(g.player)).sort((x, y) => x.sHit - y.sHit)[0] || null; }
          key = h;
          // (climb:1 / climb:2 - the climb's own late case, story.js CL: no swipe for the crate -> stool step / the stool -> table step,
          // so the mop man's blow lands; the second pass climbs on the hint)
          const late = clipName === 'climb' && pass === 0 && c.name === 'kitchen' && g.climb && g.climb.step() === k - 1 && c.s >= g.climb.zone[0] && c.s < g.climb.zone[1];
          if (late) skipH = { type: 'mop', item: k === 1 ? 'mop on the crate' : 'mop on the stool' };
          if (h && !late && !(skipH && pass === 0 && !skipH.passed)) g.player.input(c.lastHint[0]);      // (round 3: once the skipped threat is behind him - a lesson, which never fails him - he plays on)
          for (const z of c.hazards) if (!z.off && z.locked && z.active && !seen[pass].has(z) && (z.sHit - c.s) / c.speed < 1.25 && (z.sHit - c.s) / c.speed > 0) { seen[pass].add(z); passes[pass].push(`${c.name}:${z.item || z.variant || z.type}@${z.sHit.toFixed(1)}[${z.lanes.join(',')}]`); }
          if (c.name === 'kitchen' && c.s >= 15 && !sampled) { sampled = true; a.frame(1 / 60); calls.push(a.gfx.stats.calls); }
        }
        if (g.state === 'fail' && pass === 0) { pass = 1; passes.push([]); seen.push(new Set()); sampled = false; }
        if (pass === 1 && !restart && g.state === 'play') restart = `${g.clip.name} s=${(g.clip.s ?? g.clip.t).toFixed(1)} at +${(t).toFixed(2)}`;
        g.update(1 / 60); a.particles.update(1 / 60); cam.updateMatrixWorld();
        if (cutFrame) { cutFrame = false; prev = people.map((ob) => vis(ob.o)); }      // (the frame AGAIN cuts to the kitchen: whoever is switched there is not a pop)
        else if (g.state === 'play' && (pass === 1 || clipName === '-')) people.forEach((ob, j) => { const now = vis(ob.o), w = now !== prev[j] && inPic(ob); if (w) pops.push(`${g.clip.name} ${ob.name} ${now ? 'IN' : 'OUT'}${w.on ? '' : ' (its centre off the screen)'}`), (pass === 1 && popAt.push(`${t.toFixed(2)} x=${w.x.toFixed(2)} size=${w.size.toFixed(2)}`)); prev[j] = now; });
        else prev = people.map((ob) => vis(ob.o));
      }
      return { fails: g.fails, state: g.state, passes, restart, calls, pops, popAt, skipped: skipH && (skipH.item || skipH.variant || skipH.type) };
    }, [clipName, k]);
    await p.close(); return { ...r, errs };
  };
  const fresh = await play('-', 0);
  console.log(`seed ${seed} fresh run: ${fresh.state} fails=${fresh.fails} kitchen calls=${fresh.calls[0]} threats: ${fresh.passes[0].join(' ')} | its own pops (pops.cjs rule): ${fresh.pops.length}`);
  for (const cs of cases) {
    const [clipName, kk] = cs.split(':'); const r = await play(clipName, +kk);
    const run = (l) => l.filter((x) => !x.startsWith('tutorial:')).join(' ');      // (the tutorial's lessons are never met again after a hit: compare the run itself)
    const second = r.passes[1] || [], same = run(second) === run(fresh.passes[0]);
    const left = [...fresh.pops], extra = r.pops.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; });      // (pops a fresh run does not have)
    const tut = clipName === 'tutorial', all = (l) => l.filter((x) => !x.startsWith('tutorial:')).join(' ');      // (a missed lesson: no fail at all - one pass, the run after it as on a fresh run)
    const ok = tut ? r.fails === 0 && r.state === 'results' && !r.errs.length && all(r.passes[0]) === all(fresh.passes[0]) && !r.pops.filter((x) => !fresh.pops.includes(x)).length
      : r.fails === 1 && r.state === 'results' && !r.errs.length && same && !extra.filter((x) => !x.endsWith('screen)')).length && Math.abs(r.calls[1] - fresh.calls[0]) <= 2;      // (+-2 calls: the kitchen's own people are on their own random rounds)
    if (!ok) bad++;
    if (tut) { console.log(`${cs.padEnd(10)} missed ${r.skipped}: ${ok ? 'OK' : 'PROBLEM'} | fails=${r.fails} ${r.state} | the run after it ${all(r.passes[0]) === all(fresh.passes[0]) ? 'same as fresh' : 'DIFFERS'}${r.errs.length ? ' | ERRORS ' + r.errs.join('; ') : ''}`); continue; }
    console.log(`${cs.padEnd(10)} hit by ${r.skipped}: ${ok ? 'OK' : 'PROBLEM'} | fails=${r.fails} ${r.state} | restart at ${r.restart} | kitchen calls ${r.calls.join('->')} (fresh ${fresh.calls[0]}) | second pass ${same ? 'same as fresh' : 'DIFFERS: ' + second.join(' ')} | pops not on a fresh run: ${extra.length ? extra.join('; ') + ' [second-pass pops at: ' + r.popAt.join(', ') + ']' : 'none'}${r.errs.length ? ' | ERRORS ' + r.errs.join('; ') : ''}`);
  }
  if (again) {      // AGAIN from the end card: a whole run, then the next (startRun(true): no opening) - the same checks, without the fail
    const run = (l) => l.filter((x) => !x.startsWith('tutorial:')).join(' ');
    const r = await play('again', 0), second = r.passes[1] || [], same = run(second) === run(fresh.passes[0]) && !second.some((x) => x.startsWith('tutorial:'));
    const left = [...fresh.pops], extra = r.pops.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; });
    const ok = r.fails === 0 && r.state === 'results' && !r.errs.length && same && !extra.filter((x) => !x.endsWith('screen)')).length && Math.abs(r.calls[1] - fresh.calls[0]) <= 2;
    if (!ok) bad++;
    console.log(`AGAIN      after a whole run: ${ok ? 'OK' : 'PROBLEM'} | fails=${r.fails} ${r.state} | kitchen calls ${r.calls.join('->')} (fresh ${fresh.calls[0]}) | second run ${same ? 'same as fresh' : 'DIFFERS: ' + second.join(' ')} | pops not on a fresh run: ${extra.length ? extra.join('; ') + ' [at: ' + r.popAt.join(', ') + ']' : 'none'}${r.errs.length ? ' | ERRORS ' + r.errs.join('; ') : ''}`);
  }
  console.log(bad ? `${bad} case(s) with problems` : 'all restarts clean');
  await S.close();
})();
