// a virtual phone plays the game's scenes: how does the sharpness control behave on it?
globalThis.window = { devicePixelRatio: 3.75, innerWidth: 384, innerHeight: 684 }; globalThis.matchMedia = () => ({ matches: true }); globalThis.screen = { width: 384, height: 854 };
Object.defineProperty(globalThis, 'navigator', { value: { hardwareConcurrency: 8, deviceMemory: 8, userAgent: 'Android', platform: 'Linux', maxTouchPoints: 5 }, configurable: true }); Object.assign(globalThis, { innerWidth: 384, innerHeight: 684 });
const mod = process.argv[2], { Quality } = await import(mod); const name = process.argv[3] || 'Adreno (TM) 730';
const SC = [['title', 4, 1], ['opening', 7, .9], ['tutorial', 6, 1.1], ['kitchen', 8, 1.15], ['table', 4, 1], ['bowl', 1.5, 1], ['sled', 8, 1.15], ['ghost', 4, 1.2], ['chase', 12, 1.3], ['traffic', 5, 1.3], ['cake', 4.5, 1.25], ['escape', 3, 1.2], ['storeroom', 11, 1.1], ['gap', 2, .9], ['emerge', 2, 1.1], ['feet', 6, 1.2], ['chairs', 5, 1.2], ['baby', 8, 1.1], ['uproar', 8, 1.2], ['alley', 5, .7], ['climb', 18, .7], ['climb2', 12, .8], ['leap', 4, .8]];
function rnd(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(label, ph) {
  const r = rnd(5), gl = { getExtension: (n) => (n.startsWith('WEBGL') ? { UNMASKED_RENDERER_WEBGL: 1 } : null), getParameter: () => `ANGLE (Qualcomm, ${name}, OpenGL ES 3.2)`, RENDERER: 2, SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => (ph.mute ? { at: 1e12 } : { at: f0 }), getSyncParameter: (f) => (f.at <= t ? 3 : 4), deleteSync() {} };
  const gfx = { renderer: { getContext: () => gl }, configure(o) { Object.assign(this.cfg, o); }, cfg: {}, setSize() {}, scale(k) { this.k = k; this.rh = Math.round(1368 * k); }, k: 1, rh: 1368, w: 768, h: 1368, mirror: { on: true, scale: 1, setSize() {} } };
  const Q = new Quality(gfx); Q.resize(); Q.mirror(); Q.set(Q.known || 1.15); const V = 1000 / (ph.hz || 60); let t = 0, f1 = 0, f0 = 0, prev = 0, cpu = 0; const res = [], all = [0, 0, 0];
  for (const [n, dur, cost] of SC) {
    Q.where = n; const end = t + dur * 1000; let N = 0, late = 0, pr = 0, first = Q.pr, hit = 2;
    while (t < end) {
      const fx = (ph.fix * (Q.s.mirror > 0 ? 1 : .8) * (Q.few ? .9 : 1) - (Q.s.bloom ? 0 : .7)) * cost, g = fx + ph.per * cost * Q.pr * Q.pr * (0.94 + 0.12 * r()); let js = ph.js * (ph.busy?.[n] || 1) + (r() - .5) * 4; if (r() < ph.gc) js += 12; let stop = 0; if (hit > 0 && r() < .06) { hit--; stop = 50 + r() * 70; }
      const sub = t + js + 2 + stop + (ph.drv || 0) * (ph.busy?.[n] || 1), fin = Math.max(f0, sub) + g; let nx = Math.max(t + js + 1 + stop * .7, f0); nx = Math.ceil(nx / V + 1e-6) * V; if (nx - t < 1000 / 60 - .1) nx = t + 1000 / 60; if (ph.jit && r() < ph.jit) nx += V; f1 = f0; f0 = fin; Q.flag?.(); const dt = (nx - t) / 1000; t = nx; Q.tick(dt, js); N++; if (dt > .024) late++; pr += Q.pr;
    }
    res.push(`${n} ${(pr / N).toFixed(2)}${late / N > .05 ? ' !' + Math.round(late / N * 100) + '%' : ''}`); if (n !== 'title') { all[0] += N; all[1] += late; all[2] += pr; }
  }
  console.log(`${label}: mean ${(all[2] / all[0]).toFixed(2)}, late ${(all[1] / all[0] * 100).toFixed(1)}%, lean ${Q.lean}, min ${Q.s.minPR}, mirror ${Q.s.mirror}, bloom ${Q.s.bloom}, want ${Math.round(1 / Q.want)}\n   ${res.join(' | ')}`);
}
play('strong  (3+1.5)', { fix: 3, per: 1.5, js: 9, gc: .01 }); play('like S22 (5+3)', { fix: 5, per: 3, js: 9, gc: .012 }); play('tight   (6+5)', { fix: 6, per: 5, js: 9, gc: .012 }); play('weak    (7+8)', { fix: 7, per: 8, js: 11, gc: .02 }); play('too weak (14+9)', { fix: 14, per: 9, js: 12, gc: .02 }); play('slow JS (3+2, 14ms)', { fix: 3, per: 2, js: 14, gc: .02 });

const busy = { table: 1.35, traffic: 1.3, feet: 1.25, uproar: 1.2 };
play('his phone, 120 steps, held up by our code and the driver', { fix: 3, per: 1.2, js: 9, drv: 3, gc: .02, hz: 120, jit: .05, busy }); play('the same, the phone itself stutters', { fix: 3, per: 1.2, js: 8, gc: .02, hz: 120, jit: .12 }); play('120 steps, weak chip', { fix: 6, per: 7, js: 8, gc: .01, hz: 120 }); play('tight, flags mute', { fix: 6, per: 5, js: 9, gc: .012, mute: true });
