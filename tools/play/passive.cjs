// node tools/play/passive.cjs <seeds: 1,2,3 or 1-5> [--lane=-1|0|1] [--from=storeroom] [--hz=60] : THE PASSIVE PASS. Autopilot up to the storeroom;
// from there NO answer to any threat, immortal (?immortal=1: a threat lands, he runs on). Every threat that ASKS him for a move
// (it was announced while he stood in its way) must LAND on him: a threat a do-nothing player survives is not a threat.
// --lane: between threats (never once one is announced) he is put back in that lane, so each threat is tried from each lane.
// Exits 1, loudly, if any asked-for move was not punished. KNOWN (listed, not failed): the storeroom's grab. A threat marked
// followUp (the uproar's second wave of plates: aimed at the lane he escaped to) need not ask a player who never moved.
const { open } = require('./serve.cjs');
const KNOWN = (clip, type) => clip === 'storeroom' && type === 'grab';
const MUST = ['feet', 'chairs', 'baby', 'uproar'];      // in these every threat is aimed at where he is: each one must ask, and land
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const seeds = (args.find((a) => !a.startsWith('--')) || '1').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const r = []; for (let i = +m[1]; i <= +m[2]; i++) r.push(i); return r; } return [+x]; });
  const lane = opt.lane === undefined ? null : +opt.lane, from = opt.from || 'storeroom', hz = +(opt.hz || 60);      // (--hz: the game's step rate - 30 is a phone at 30 fps)
  const S = await open(); let bad = 0, known = 0, landed = 0;
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = []; p.on('pageerror', (e) => errs.push((e.message || String(e)).slice(0, 200)));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1&immortal=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(([from, lane, MUST, hz]) => {
      const a = window.__app, g = a.game; g.startRun(false);
      const name = (h) => `${h.type}${h.id && h.id !== h.type ? '/' + h.id : h.item ? '/' + h.item : ''}@${(+h.sHit || 0).toFixed(0)}`;
      const asked = new Map(), hit = new Set(), all = new Map(); const f0 = g.fail.bind(g); let passive = false;
      g.fail = (kind, info = {}) => { if (info.hazard && passive) hit.add(info.hazard); return f0(kind, info); };
      for (let i = 0; i < hz * 130; i++) {
        const c = g.clip; if (g.state === 'results') break;
        if (c.name === from) passive = true;
        if (g.state === 'play' && c.type === 'run') {
          if (!passive) { if (c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]); }
          else {
            let busy = false;
            for (const h of c.hazards) { if (h.off) continue; if (MUST.includes(c.name) && !all.has(h)) all.set(h, `${c.name}:${name(h)}`); if (h.passed) continue; const tti = (h.sHit - c.s) / c.speed; if (tti < (h.aim === 'player' ? h.lockAt : h.tele) + 0.35 && tti > -0.5) busy = true;
              if (h.locked && tti > 0 && tti < h.tele && h.inDanger(g.player) && !asked.has(h)) asked.set(h, `${c.name}:${name(h)}[lane ${g.player.lane}${h.kind !== 'lane' ? ', ' + h.kind : ''}]`); }
            if (lane !== null && !busy && g.player.lane !== lane && !g.player.air) g.player.input(g.player.lane < lane ? 'right' : 'left');
          }
        }
        g.update(1 / hz); a.particles.update(1 / hz);
      }
      const rows = [...asked].map(([h, n]) => ({ n, clip: n.split(':')[0], type: h.type, hit: hit.has(h) }));
      for (const [h, n] of all) if (!asked.has(h) && !h.followUp) rows.push({ n: n + '[NEVER ASKED]', clip: n.split(':')[0], type: h.type, hit: false });
      return { rows, end: g.state, clip: g.clip?.name, pick: g.diningPick || '' };
    }, [from, lane, MUST, hz]);
    const miss = r.rows.filter((x) => !x.hit && !KNOWN(x.clip, x.type)), kn = r.rows.filter((x) => !x.hit && KNOWN(x.clip, x.type)); bad += miss.length; known += kn.length; landed += r.rows.filter((x) => x.hit).length;
    console.log(`seed ${seed}${lane === null ? '' : ' lane ' + lane}: asked ${r.rows.length}, landed ${r.rows.filter((x) => x.hit).length}${kn.length ? ', known ' + kn.map((x) => x.n).join(' ') : ''}${miss.length ? '  *** NOT LANDED: ' + miss.map((x) => x.n).join('  ') : ''}${r.end !== 'results' ? '  (ended in ' + r.end + ' / ' + r.clip + ')' : ''}${errs.length ? '  ERR ' + errs[0] : ''}${opt.v && r.pick ? '  | ' + r.pick : ''}`);
    if (opt.v) console.log('   ' + r.rows.map((x) => (x.hit ? '' : '!') + x.n).join('  '));
    if (r.end !== 'results' || errs.length) bad++;
    await p.close();
  }
  await S.close();
  console.log(bad ? `PASSIVE: FAIL - ${bad} threat(s) asked for a move and did not land on a player who made none (or the run did not finish)` : `PASSIVE: OK - ${landed} threats landed${known ? `, ${known} known exception(s)` : ''}`);
  process.exit(bad ? 1 : 0);
})();
