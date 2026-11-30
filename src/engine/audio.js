// Every sound in the game is synthesised here with the Web Audio API - no audio files.
//  * ambience: a layered, living restaurant kitchen (extractor fan, sizzle, pots, plates, knives, the order bell,
//    the dining room behind the doors, far-away shouting) that follows scene()
//  * voices: formant-synthesised Italian shouting, driven by the syllables of the speech bubbles
//  * sfx: layered transient + body + tail patches, a tiled-room convolution reverb, a corridor slap echo
//  * music: an original tarantella rendered once into two loop stems (base + "hot" layer) so it can bend with
//    slow motion and grow with the scene
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = (a) => a[(R() * a.length) | 0];
const CAP = 110;          // hard cap on simultaneously sounding one-shot sources
const AMB_CAP = 34;       // ambience events are skipped above this

// ---- speakers: pitch, vocal-tract scale, brightness, vibrato, loudness
const SPK = {
  chef: { f0: 95, fs: 0.85, tilt: 2300, vib: 5.2, gain: 1.3, rough: 1.3, rate: 0.9, chest: 0.34 },
  cook: { f0: 170, fs: 1.0, tilt: 3000, vib: 6.1, gain: 1.0, rough: 0.8, rate: 1.08, chest: 0.14 },
  waiter: { f0: 148, fs: 0.97, tilt: 2800, vib: 5.8, gain: 0.95, rough: 0.6, rate: 1.0, chest: 0.16 },
  handA: { f0: 102, fs: 0.92, tilt: 2500, vib: 5.4, gain: 1.05, rough: 1.0, rate: 0.98, chest: 0.24 },
  handB: { f0: 188, fs: 1.05, tilt: 3200, vib: 6.4, gain: 0.95, rough: 0.7, rate: 1.12, chest: 0.12 },
  woman: { f0: 236, fs: 1.17, tilt: 3600, vib: 6.2, gain: 0.9, rough: 0.5, rate: 1.05, chest: 0.08 },
  child: { f0: 330, fs: 1.32, tilt: 4200, vib: 6.8, gain: 0.85, rough: 0.5, rate: 1.15, chest: 0.05 },
};
const VOW = { a: [760, 1320, 2500, 3400], e: [460, 1950, 2600, 3400], i: [295, 2300, 3000, 3550], o: [490, 900, 2500, 3300], u: [325, 760, 2300, 3200] };
const FQ = [7, 10, 11, 9], FG = [1, 0.72, 0.34, 0.17];
const CALLS = ['DUE RISOTTI!', 'SI CHEF!', 'TAVOLO SEI!', 'PRONTO!', 'VELOCE! VELOCE!', 'SUBITO!', 'ANDIAMO!', 'CALDO! CALDO!', 'UN ATTIMO!', 'FUOCO!', 'DOVE IL SALE?', 'VIA! VIA!', 'ORDINE!', 'PASTA AL TRE!', 'DAI DAI DAI!', 'MAMMA MIA!', 'ATTENTO!', 'I PIATTI!', 'ANCORA BURRO!', 'CHE FAI?', 'SERVIZIO!', 'FORZA RAGAZZI!'];
const DCALLS = ['BUONASERA', 'GRAZIE MILLE', 'CHE BUONO!', 'SALUTE!', 'ANCORA VINO?', 'PREGO', 'DELIZIOSO', 'MA DAI!', 'CAMERIERE!', 'HA HA HA!'];

// ---- scenes: bed levels, reverb, echo, music and how often each random ambience event fires (0 = never)
const SCN = {
  intro: { fan: 1, siz: 1, mur: 0.5, mlp: 650, rev: 0.24, echo: 0, amb: 0.9, mus: 0, hot: 0, ev: { crackle: 1, bubble: 1, plates: 1, chop: 1, bell: 1, walla: 1, steps: 1, pan: 1 } },
  chase: { fan: 0.9, siz: 0.9, mur: 0.45, mlp: 650, rev: 0.24, echo: 0, amb: 0.8, mus: 0.36, hot: 0.2, ev: { crackle: 1, bubble: 0.6, plates: 0.9, chop: 0.7, bell: 0.7, walla: 1.3, steps: 0.5, pan: 0.9 } },
  silence: { fan: 0.22, siz: 0, mur: 0.06, mlp: 400, rev: 0.4, echo: 0.15, amb: 1, mus: 0, hot: 0, ev: { tick: 1, drip: 1 } },
  chase2: { fan: 0.35, siz: 0.1, mur: 0.7, mlp: 900, rev: 0.42, echo: 0.5, amb: 0.6, mus: 0.38, hot: 0.85, ev: { walla: 0.5, steps: 0.9, plates: 0.25, drip: 0.3, pan: 0.3 } },
  finale: { fan: 0.3, siz: 0.2, mur: 1.7, mlp: 2600, rev: 0.3, echo: 0.12, amb: 1, mus: 0.4, hot: 1, ev: { glass: 1, china: 1.2, wallaD: 1, walla: 0.4, plates: 0.4 } },
  dining: { fan: 0.12, siz: 0, mur: 1.9, mlp: 3000, rev: 0.18, echo: 0, amb: 1, mus: 0.2, hot: 0, ev: { glass: 1, china: 1, mando: 1, wallaD: 1 } },
  diningChase: { fan: 0.12, siz: 0, mur: 1.9, mlp: 3000, rev: 0.2, echo: 0, amb: 0.8, mus: 0.38, hot: 1, ev: { glass: 1, china: 1, wallaD: 1.2 } },
};
SCN.kitchen = SCN.intro; SCN.corridor = SCN.chase2;
const FAN = 0.2, SIZ = 0.034, MUR = 0.11;   // bed calibration (linear gain at scene level 1)

export class AudioSys {
  constructor() {
    this.ctx = null; this.ready = false; this.musicBuf = null; this.musicBuf2 = null; this.musicSrc = null; this.musicSrc2 = null;
    this.rate = 1; this.ts = 1; this.duckT = 0; this.sceneName = ''; this.muted = false; this.base = 1; this.frozen = false; this.wantMusic = false;
    this.live = 0; this.voices = 0; this.scn = SCN.intro; this._duck = false; this._slow = false; this.tickN = 0; this.driftT = 0;
    // random ambience events: k = name, a..b = seconds between firings, t = countdown
    this.ev = [
      { k: 'crackle', a: 0.35, b: 1.5, t: 0.4 }, { k: 'bubble', a: 0.3, b: 1.1, t: 0.6 }, { k: 'plates', a: 2.2, b: 5.5, t: 1.4 },
      { k: 'chop', a: 3.5, b: 8, t: 0.9 }, { k: 'bell', a: 11, b: 24, t: 3.2 }, { k: 'walla', a: 3.2, b: 7.5, t: 2.1 },
      { k: 'steps', a: 5, b: 11, t: 4 }, { k: 'pan', a: 6, b: 13, t: 5 }, { k: 'tick', a: 1, b: 1, t: 0.5 }, { k: 'drip', a: 2.2, b: 4.6, t: 1.3 },
      { k: 'glass', a: 2.6, b: 6.5, t: 1.5 }, { k: 'china', a: 0.9, b: 2.8, t: 0.7 }, { k: 'mando', a: 5, b: 10, t: 2.5 }, { k: 'wallaD', a: 2.5, b: 6, t: 1.8 },
    ];
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); this._build(this.ctx); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { this.ready = false; return; }
    this.renderMusic().then((b) => { this.musicBuf = b; }).catch(() => {});
  }
  setPaused(p) { if (!this.ctx) return; try { if (p) this.ctx.suspend(); else this.ctx.resume(); } catch {} }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.9; return this.muted; }

  // ------------------------------------------------------------------ graph
  _g(v) { const n = this.ctx.createGain(); n.gain.value = v; return n; }
  _f(type, freq, q = 0.7) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; return n; }
  _pan(v, dest) { const c = this.ctx; if (!c.createStereoPanner) return dest; const p = c.createStereoPanner(); p.pan.value = v; p.connect(dest); return p; }
  _loop(rate, off) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = rate; s.start(0, off); return s; }
  _lfo(freq, depth, param) { const o = this.ctx.createOscillator(); o.frequency.value = freq; const g = this._g(depth); o.connect(g); g.connect(param); o.start(); return o; }

  _build(c) {
    const sr = c.sampleRate;
    // master: slow-motion low-pass -> compressor -> soft-clip limiter (never above 0 dBFS)
    this.master = this._g(this.muted ? 0 : 0.9);
    this.lp = this._f('lowpass', 18000, 0.5);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 9; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
    const post = this._g(0.74);
    const clip = c.createWaveShaper(), cv = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1, ax = Math.abs(x); cv[i] = Math.sign(x) * (ax < 0.6 ? ax : 0.6 + 0.37 * Math.tanh((ax - 0.6) / 0.37)); }
    clip.curve = cv;
    this.master.connect(this.lp); this.lp.connect(comp); comp.connect(post); post.connect(clip); clip.connect(c.destination);
    this.busM = this._g(0); this.busM.connect(this.master);
    this.busM2 = this._g(0); this.busM2.connect(this.busM);
    this.busS = this._g(0.9); this.busS.connect(this.master);
    this.busV = this._g(0.95); this.busV.connect(this.master);
    this.busA = this._g(0); this.busA.connect(this.master);
    // tiled kitchen: early reflections + a short bright tail
    const len = Math.floor(sr * 1.15), ir = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let v = 0;
      for (let i = 0; i < len; i++) { const u = i / len, n = R() * 2 - 1; v += (n - v) * (0.6 - 0.45 * u); d[i] = v * Math.pow(1 - u, 3.4) * 0.5; }
      for (let j = 0; j < 9; j++) { const idx = Math.floor(sr * (0.005 + R() * 0.06)); d[idx] += (R() > 0.5 ? 1 : -1) * (0.9 - j * 0.07); }
    }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.revG = this._g(0.24); this.rev.connect(this.revG); this.revG.connect(this.master);
    const sS = this._g(0.55), sV = this._g(0.6), sA = this._g(0.5);
    this.busS.connect(sS); sS.connect(this.rev); this.busV.connect(sV); sV.connect(this.rev); this.busA.connect(sA); sA.connect(this.rev);
    // corridor slap echo
    this.echoIn = this._g(0); const dl = c.createDelay(0.5); dl.delayTime.value = 0.19; const fb = this._g(0.36), elp = this._f('lowpass', 2300, 0.5), eo = this._g(0.6);
    this.busS.connect(this.echoIn); this.busV.connect(this.echoIn); this.echoIn.connect(dl); dl.connect(elp); elp.connect(fb); fb.connect(dl); elp.connect(eo); eo.connect(this.master);
    // shared noise + shaper curve
    const nb = this.noiseBuf = c.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
    this.curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; this.curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }
    // ambience placement
    this.panL = this._pan(-0.6, this.busA); this.panR = this._pan(0.6, this.busA); this.panC = this.busA; this.pans = [this.panL, this.panR, this.panC];
    this.wlp = this._f('lowpass', 1700, 0.5); this.busW = this._g(1); this.busW.connect(this.wlp); this.wlp.connect(this.busA); const wr = this._g(0.8); this.wlp.connect(wr); wr.connect(this.rev);
    // bed 1: extractor fan - rumble, a duct resonance, air, motor hum
    const fan = this._loop(0.7, 0.3); this.fanG = this._g(0);
    const f1 = this._f('lowpass', 190, 0.7), f2 = this._f('bandpass', 96, 5), f3 = this._f('bandpass', 640, 0.5), g2 = this._g(1.5), g3 = this._g(0.16);
    fan.connect(f1); f1.connect(this.fanG); fan.connect(f2); f2.connect(g2); g2.connect(this.fanG); fan.connect(f3); f3.connect(g3); g3.connect(this.fanG);
    const hum = c.createOscillator(); hum.frequency.value = 100; const hg = this._g(0.03); hum.connect(hg); hg.connect(this.fanG); hum.start();
    const hum2 = c.createOscillator(); hum2.type = 'triangle'; hum2.frequency.value = 148.5; const hg2 = this._g(0.012); hum2.connect(hg2); hg2.connect(this.fanG); hum2.start();
    this._lfo(0.11, 0.18, g3.gain); this.fanG.connect(this.busA);
    // bed 2: pans sizzling on the range (left) - the level breathes
    const siz = this._loop(1.13, 0.9), s1 = this._f('highpass', 3200, 0.7), s2 = this._f('bandpass', 6800, 0.8), sm = this._g(0.6); this.sizG = this._g(0);
    siz.connect(s1); s1.connect(s2); s2.connect(sm); sm.connect(this.sizG); this.sizG.connect(this.panL);
    this._lfo(0.31, 0.22, sm.gain); this._lfo(0.83, 0.14, sm.gain); this._lfo(0.07, 900, s2.frequency);
    // bed 3: the dining room - three babbling bands with syllable-rate movement, muffled by the doors
    const mur = this._loop(0.91, 1.4); this.murLP = this._f('lowpass', 650, 0.5); this.murG = this._g(0);
    [[340, 2.3, 60], [610, 3.7, 110], [1120, 3.1, 200]].forEach(([fr, lf, dr], i) => {
      const b = this._f('bandpass', fr, 2.2), g = this._g(0.5); mur.connect(b); b.connect(g); g.connect(this.murLP);
      this._lfo(lf, 0.32, g.gain); this._lfo(lf * 0.37 + 0.2, 0.18, g.gain); this._lfo(0.13 + i * 0.09, dr, b.frequency);
    });
    this.murLP.connect(this.murG); this.murG.connect(this.busA);
    this.ready = true;
    this._applyScene(SCN[this.sceneName] ? this.sceneName : 'intro', 0.4);
  }

  _applyScene(name, tc = 0.5) {
    const S = SCN[name]; if (!S || !this.ready) return;
    const t = this.ctx.currentTime; this.scn = S;
    this.fanG.gain.setTargetAtTime(S.fan * FAN, t, tc); this.sizG.gain.setTargetAtTime(S.siz * SIZ, t, tc);
    this.murG.gain.setTargetAtTime(S.mur * MUR, t, tc); this.murLP.frequency.setTargetAtTime(S.mlp, t, tc);
    this.revG.gain.setTargetAtTime(S.rev, t, 0.2); this.echoIn.gain.setTargetAtTime(S.echo, t, 0.2);
    this.busM2.gain.setTargetAtTime(S.hot, t, 0.6);
    this._mix(t, tc);
  }
  _mix(t, tc = 0.12) {
    const S = this.scn, d = this.duckT > 0;
    this.busA.gain.setTargetAtTime(S.amb * (d ? 0.55 : 1), t, d ? 0.06 : Math.max(tc, 0.25));
    if (!this.frozen) this.busM.gain.setTargetAtTime(this.musicSrc ? S.mus * (d ? 0.38 : 1) : 0, t, d ? 0.06 : Math.max(tc, 0.2));
  }

  // ------------------------------------------------------------------ music
  async renderMusic() {
    const a = await this._stem(false); this.musicBuf = a;
    try { this.musicBuf2 = await this._stem(true); } catch {}
    return a;
  }
  async _stem(hot) {
    const E = 0.117, BARS = 16, dur = BARS * 6 * E, sr = 32000;
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new OC(2, Math.ceil((dur + 0.02) * sr), sr);
    const out = c.createGain(); out.gain.value = 0.9; out.connect(c.destination);
    const pn = (v) => { if (!c.createStereoPanner) return out; const p = c.createStereoPanner(); p.pan.value = v; p.connect(out); return p; };
    const bq = (type, f, q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (g) n.gain.value = g; return n; };
    // instrument buses: mandolin body, accordion reed box
    const mBody = bq('peaking', 1050, 1.2, 5), mHP = bq('highpass', 190, 0.7); mHP.connect(mBody); mBody.connect(pn(0.2));
    const aBox = bq('peaking', 1400, 1, 5), aLP = bq('lowpass', 3000, 0.6); aLP.connect(aBox); aBox.connect(pn(-0.32));
    const pT = pn(0.38), pB = out;
    const mel = [
      [76, 77, 76, 72, 71, 69], [69, 72, 76, 81, 0, 76], [80, 81, 80, 76, 74, 71], [72, 71, 69, 69, 0, 0],
      [76, 77, 76, 72, 71, 69], [69, 72, 76, 81, 0, 84], [83, 81, 80, 77, 76, 74], [72, 71, 69, 69, 0, 76],
      [79, 79, 79, 76, 0, 72], [77, 77, 77, 74, 0, 71], [76, 79, 84, 83, 81, 79], [80, 0, 76, 76, 77, 80],
      [81, 80, 81, 76, 75, 76], [77, 76, 77, 74, 73, 74], [76, 80, 83, 86, 83, 80], [81, 0, 69, 69, 0, 0],
    ];
    const CH = { Am: [57, 60, 64], E7: [56, 59, 62, 64], C: [55, 60, 64], G7: [55, 59, 62, 65], Dm: [57, 62, 65] };
    const ROOT = { Am: 45, E7: 40, C: 48, G7: 43, Dm: 50 };
    const prog = ['Am', 'Am', 'E7', 'Am', 'Am', 'Am', 'E7', 'Am', 'C', 'G7', 'C', 'E7', 'Am', 'Dm', 'E7', 'Am'];
    const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = R() * 2 - 1;
    // mandolin: a double course (two detuned strings), bright pick, fast filter decay
    const pluck = (t, n, g = 0.16, len = 0.2) => {
      for (const det of [-6, 7]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(6200, t); f.frequency.exponentialRampToValueAtTime(950, t + 0.1);
        const a = c.createGain(); a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.003); a.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(f); f.connect(a); a.connect(mHP); o.start(t); o.stop(t + len + 0.02);
      }
    };
    // accordion: detuned reeds with a soft bellows attack
    const squeeze = (t, notes, g = 0.05, len = 0.1, up = 12) => {
      for (const n of notes) for (const [det, type, oct, k] of [[-9, 'sawtooth', 0, 1], [9, 'sawtooth', 0, 1], [0, 'square', 12, 0.35]]) {
        const o = c.createOscillator(); o.type = type; o.frequency.value = midi(n + up + oct); o.detune.value = det;
        const a = c.createGain(); a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * k, t + Math.min(0.02, len * 0.3)); a.gain.setValueAtTime(g * k, t + len * 0.65); a.gain.linearRampToValueAtTime(0, t + len);
        o.connect(a); a.connect(aLP); o.start(t); o.stop(t + len + 0.02);
      }
    };
    const bass = (t, n, g = 0.3, len = 0.24) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(n);
      const s = c.createOscillator(); s.type = 'sine'; s.frequency.value = midi(n - 12);
      const a = c.createGain(); a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(a); s.connect(a); a.connect(pB); o.start(t); s.start(t); o.stop(t + len + 0.02); s.stop(t + len + 0.02);
    };
    // tambourine: skin slap + jingles
    const tamb = (t, g, len, jing = true) => {
      const s = c.createBufferSource(); s.buffer = nb;
      const f = c.createBiquadFilter(); f.type = jing ? 'bandpass' : 'highpass'; f.frequency.value = jing ? 8600 : 6500; f.Q.value = jing ? 1.6 : 0.7;
      const a = c.createGain(); a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.002); a.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(f); f.connect(a); a.connect(pT); s.start(t, R() * 0.5, len + 0.02);
    };
    for (let b = 0; b < BARS; b++) {
      const t0 = b * 6 * E, ch = prog[b];
      for (let i = 0; i < 6; i++) {
        const t = t0 + i * E, n = mel[b][i];
        if (!hot) {
          if (n) { const long = i < 5 && mel[b][i + 1] === 0; pluck(t, n, i % 3 === 0 ? 0.17 : 0.13, long ? 0.34 : 0.19); if (long) { pluck(t + E * 0.5, n, 0.08, 0.14); pluck(t + E, n, 0.1, 0.16); pluck(t + E * 1.5, n, 0.06, 0.12); } pluck(t, n - 12, 0.05, 0.16); }
          tamb(t, i % 3 === 0 ? 0.1 : 0.04, i % 3 === 0 ? 0.08 : 0.03); if (i % 3 === 0) tamb(t, 0.07, 0.03, false);
          if (b % 4 === 3 && i >= 3) tamb(t + E * 0.5, 0.04, 0.03);
        } else {
          if (n) { pluck(t, n + 12, 0.075, 0.1); pluck(t + E * 0.5, n + 12, 0.05, 0.09); }
          tamb(t + E * 0.5, 0.03, 0.025); if (i % 3 === 0) tamb(t, 0.06, 0.12);
          if (i === 2 || i === 5) bass(t, ROOT[ch] + 12, 0.13, 0.14);
        }
      }
      if (!hot) {
        bass(t0, ROOT[ch]); bass(t0 + 3 * E, ROOT[ch] + 7, 0.24);
        squeeze(t0 + 2 * E, CH[ch]); squeeze(t0 + 5 * E, CH[ch]);
        if (b >= 8) { squeeze(t0 + 1 * E, CH[ch], 0.03); squeeze(t0 + 4 * E, CH[ch], 0.03); }
      } else {
        squeeze(t0, CH[ch], 0.022, 6 * E * 0.96, 0);                      // held bellows chord
        if (b % 2 === 1) { squeeze(t0 + 4 * E, CH[ch], 0.03, 0.08, 24); squeeze(t0 + 5 * E, CH[ch], 0.035, 0.1, 24); }
        if (b % 4 === 3) for (let k = 0; k < 6; k++) tamb(t0 + 3 * E + k * E * 0.5, 0.03 + k * 0.012, 0.03);   // roll into the next phrase
      }
    }
    const rendered = await c.startRendering();
    // normalise (both stems share the base stem's scale) and copy into an exact loop
    const n = Math.floor(dur * sr); let pk = 0, ss = 0;
    for (let chn = 0; chn < 2; chn++) { const d = rendered.getChannelData(chn); for (let i = 0; i < n; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > pk) pk = v; ss += v * v; } }
    const rms = Math.sqrt(ss / (2 * n));
    let k = 1; if (!hot) { k = rms > 0.0005 ? 0.105 / rms : 1; if (pk * k > 0.92) k = 0.92 / pk; this._mscale = k; } else { k = this._mscale || 1; if (pk * k > 0.7) k = 0.7 / pk; }
    const buf = this.ctx.createBuffer(2, n, sr);
    for (let chn = 0; chn < 2; chn++) { const d = rendered.getChannelData(chn).subarray(0, n); for (let i = 0; i < n; i++) d[i] *= k; buf.copyToChannel(d, chn); }
    return buf;
  }
  _stopMusic() { try { this.musicSrc?.stop(); } catch {} try { this.musicSrc2?.stop(); } catch {} this.musicSrc = null; this.musicSrc2 = null; }
  _playMusic(rate = 1) {
    if (!this.ready || !this.musicBuf) return;
    this._stopMusic();
    const c = this.ctx, t = c.currentTime + 0.02;
    const s = this.musicSrc = c.createBufferSource(); s.buffer = this.musicBuf; s.loop = true; s.playbackRate.value = rate; this.rate = rate; s.connect(this.busM); s.start(t);
    if (this.musicBuf2) { const s2 = this.musicSrc2 = c.createBufferSource(); s2.buffer = this.musicBuf2; s2.loop = true; s2.playbackRate.value = rate; s2.connect(this.busM2); s2.start(t); }
    this.busM.gain.cancelScheduledValues(c.currentTime); this._mix(c.currentTime, 0.08);
  }
  _mrate(fn) { if (this.musicSrc) fn(this.musicSrc.playbackRate); if (this.musicSrc2) fn(this.musicSrc2.playbackRate); }
  startMusic() { this.wantMusic = true; }
  scene(name) {
    if (!this.ready) { this.sceneName = name; return; }
    if (!SCN[name]) return;
    try {
      const t = this.ctx.currentTime; this.sceneName = name;
      if (name === 'intro') { this.frozen = false; this.busM.gain.cancelScheduledValues(t); this.busM.gain.setTargetAtTime(0, t, 0.05); this._stopMusic(); }
      else if (name === 'silence') {
        if (this.musicSrc) { const r = this.rate; this._mrate((p) => { p.cancelScheduledValues(t); p.setValueAtTime(r, t); p.exponentialRampToValueAtTime(0.05, t + 0.35); }); this.busM.gain.cancelScheduledValues(t); this.busM.gain.setTargetAtTime(0, t + 0.25, 0.05); }
        this.frozen = true;
      }
      else if (name === 'chase2' || name === 'corridor' || name === 'diningChase') { this.frozen = false; this.base = 1.07; this.scn = SCN[name]; this._playMusic(1.07); }
      else if (name === 'finale') { this.base = 1.07; if (this.frozen) { this.frozen = false; this.scn = SCN[name]; this._playMusic(1.07); } }
      else { this.base = 1; if (this.frozen || !this.musicSrc) { this.frozen = false; this.scn = SCN[name]; this._playMusic(1); } }
      this._applyScene(name, name === 'silence' ? 0.12 : 0.5);
    } catch {}
  }
  duck(sec) { if (sec > 0) this.duckT = Math.max(this.duckT, sec); }
  update(dt, ts) {
    if (!this.ready) return;
    try {
      this.ts = ts; const t = this.ctx.currentTime, sn = this.sceneName;
      if (this.wantMusic && this.musicBuf && !this.musicSrc && sn !== 'intro' && sn !== 'silence' && sn !== '') this._playMusic(this.base || 1);
      // (a hot stem that finishes rendering late simply joins at the next music restart - never a mid-phrase jump)
      if (this.musicSrc && !this.frozen) { const r = (this.base || 1) * (0.55 + 0.45 * Math.min(1, ts)); if (Math.abs(r - this.rate) > 0.003) { this.rate = r; this._mrate((p) => p.setTargetAtTime(r, t, 0.06)); } }
      const slow = ts < 0.6; if (slow !== this._slow) { this._slow = slow; this.lp.frequency.setTargetAtTime(slow ? 1500 : 18000, t, 0.08); }
      if (this.duckT > 0) this.duckT -= dt;
      const d = this.duckT > 0; if (d !== this._duck) { this._duck = d; this._mix(t); }
      // living ambience: beds drift, random events fire
      const S = this.scn, ev = this.ev;
      if ((this.driftT -= dt) <= 0) { this.driftT = rnd(1.5, 3.5); this.sizG.gain.setTargetAtTime(S.siz * SIZ * rnd(0.6, 1.35), t, 0.9); this.murG.gain.setTargetAtTime(S.mur * MUR * rnd(0.75, 1.25), t, 1.2); }
      for (let i = 0; i < ev.length; i++) { const e = ev[i], r = S.ev[e.k]; if (!r) continue; e.t -= dt * r; if (e.t <= 0) { e.t = rnd(e.a, e.b); if (this.live < AMB_CAP) this._ambEv(e.k); } }
    } catch {}
  }

  // ------------------------------------------------------------------ ambience events (all quiet, placed in the room)
  _ambEv(k) {
    const P = pick(this.pans);
    switch (k) {
      case 'crackle': { const n = 2 + ((R() * 6) | 0); let w = 0; for (let i = 0; i < n; i++) { w += rnd(0.012, 0.09); this._noise('highpass', rnd(3800, 9000), 0, rnd(0.008, 0.03), rnd(0.03, 0.085), 1, w, this.panL); } break; }
      case 'bubble': { const n = 2 + ((R() * 4) | 0); let w = 0; for (let i = 0; i < n; i++) { const f = rnd(170, 430); w += rnd(0.04, 0.16); this._tone('sine', f, f * rnd(1.4, 1.9), rnd(0.045, 0.09), rnd(0.02, 0.04), this.panR, w, 0.012); } break; }
      case 'plates': { const n = 2 + ((R() * 3) | 0); let w = 0; for (let i = 0; i < n; i++) { this._ping(rnd(1700, 4300), rnd(0.02, 0.045), rnd(0.12, 0.4), P, w); this._noise('bandpass', rnd(2500, 5000), 0, 0.015, 0.03, 2, w, P); w += rnd(0.05, 0.22); } break; }
      case 'chop': { const n = 4 + ((R() * 7) | 0), iv = rnd(0.11, 0.17); for (let i = 0; i < n; i++) { const w = i * iv + rnd(0, 0.012), g = rnd(0.7, 1.1); this._noise('bandpass', 1500, 900, 0.03, 0.07 * g, 0.9, w, P); this._tone('sine', 170, 95, 0.05, 0.05 * g, P, w, 0.002); } break; }
      case 'bell': { const n = R() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) this._bell(0.035, i * 0.22, this.panR); break; }
      case 'walla': if (this.voices < 2) this._speak(pick(['cook', 'waiter', 'handA', 'handB', 'chef', 'woman']), pick(CALLS), rnd(0.9, 1.25), { dest: this.busW, gain: rnd(0.13, 0.24) }); break;
      case 'wallaD': if (this.voices < 2) this._speak(pick(['woman', 'waiter', 'cook', 'woman', 'child', 'handA']), pick(DCALLS), rnd(0.7, 1), { dest: this.busW, gain: rnd(0.1, 0.18) }); break;
      case 'steps': { const n = 3 + ((R() * 3) | 0), iv = rnd(0.28, 0.44); for (let i = 0; i < n; i++) { const w = i * iv; this._noise('lowpass', 420, 160, 0.07, 0.07, 0.7, w, P); this._tone('sine', 95, 55, 0.07, 0.05, P, w, 0.003); this._noise('bandpass', 1900, 0, 0.012, 0.02, 1.5, w, P); } break; }
      case 'pan': this._metal(rnd(480, 1150), rnd(0.012, 0.028), rnd(0.35, 0.7), P, 0); break;
      case 'tick': { const hi = (this.tickN++ & 1) === 0; this._noise('bandpass', hi ? 3400 : 2600, 0, 0.012, 0.07, 6, 0, this.panR); this._tone('sine', hi ? 2050 : 1650, hi ? 1900 : 1500, 0.03, 0.03, this.panR, 0, 0.001); break; }
      case 'drip': { const f = rnd(780, 1150); this._tone('sine', f, f * 1.9, 0.055, 0.07, this.panL, 0, 0.004); this._tone('sine', f * 1.4, f * 2.4, 0.04, 0.025, this.panL, 0.09, 0.004); break; }
      case 'glass': { const f = rnd(2400, 3900); this._ping(f, 0.035, rnd(0.5, 0.9), P, 0); this._ping(f * rnd(1.08, 1.3), 0.028, rnd(0.4, 0.8), P, rnd(0.015, 0.05)); break; }
      case 'china': { const n = 1 + ((R() * 3) | 0); let w = 0; for (let i = 0; i < n; i++) { this._ping(rnd(2900, 5600), rnd(0.012, 0.03), rnd(0.05, 0.12), P, w); this._noise('highpass', 5000, 0, 0.008, 0.02, 1, w, P); w += rnd(0.07, 0.3); } break; }
      case 'mando': { const sc = [69, 72, 74, 76, 77, 79, 81, 84], n = 3 + ((R() * 4) | 0); let i0 = (R() * 5) | 0, w = 0; for (let i = 0; i < n; i++) { const f = midi(sc[Math.max(0, Math.min(7, i0))]); for (let k = 0; k < 3; k++) { this._tone('sawtooth', f, f, 0.16, 0.012, this.wlp, w + k * 0.075, 0.003); } w += 0.26; i0 += pick([-1, 1, 1, 2, -2]); } break; }
    }
  }
  _bell(g, when, dest) { this._tone('sine', 2093, 2093, 1.3, g, dest, when, 0.002); this._tone('sine', 2093 * 2.76, 2093 * 2.76, 0.6, g * 0.4, dest, when, 0.002); this._tone('sine', 2093 * 5.4, 2093 * 5.4, 0.25, g * 0.2, dest, when, 0.001); this._noise('highpass', 6000, 0, 0.01, g * 0.8, 1, when, dest); }

  // ------------------------------------------------------------------ building blocks
  _tone(type, f0, f1, dur, gain, dest, when = 0, attack = 0.004) {
    if (this.live > CAP || !(gain > 0) || !(dur > 0)) return null;
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), a = c.createGain(), k = 0.6 + 0.4 * Math.min(1, this.ts);
    a.gain.value = 0; o.type = type; o.frequency.setValueAtTime(Math.max(20, f0 * k), t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(gain, t + Math.min(attack, dur * 0.5)); a.gain.exponentialRampToValueAtTime(0.0008, t + dur); a.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    o.connect(a); a.connect(dest || this.busS); o.start(t); o.stop(t + dur + 0.03);
    this.live++; o.onended = () => { this.live--; a.disconnect(); };
    return o;
  }
  _noise(ftype, f0, f1, dur, gain, q = 1, when = 0, dest, attack = 0.002) {
    if (this.live > CAP || !(gain > 0) || !(dur > 0)) return;
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    a.gain.value = 0; s.buffer = this.noiseBuf; s.loop = true; f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(gain, t + Math.min(attack, dur * 0.6)); a.gain.exponentialRampToValueAtTime(0.0008, t + dur); a.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    s.connect(f); f.connect(a); a.connect(dest || this.busS); s.start(t, R() * 1.9); s.stop(t + dur + 0.03);
    this.live++; s.onended = () => { this.live--; a.disconnect(); };
  }
  // vibrato / wobble on a tone made by _tone
  _fm(o, rate, depth, dur, when = 0) {
    if (!o) return; const c = this.ctx, t = c.currentTime + when, l = c.createOscillator(), lg = c.createGain();
    l.frequency.value = rate; lg.gain.value = 0; lg.gain.setValueAtTime(depth, t); lg.gain.linearRampToValueAtTime(depth * 0.15, t + dur);
    l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); l.onended = () => lg.disconnect();
  }
  // struck metal: inharmonic partials, the low ones doubled a hair apart so they beat
  _metal(base, gain, dur, dest, when = 0) {
    const P = [[1, 1, 1], [1.58, 0.72, 0.85], [2.24, 0.55, 0.7], [2.92, 0.42, 0.55], [3.63, 0.33, 0.45], [4.7, 0.24, 0.34], [5.9, 0.16, 0.25]];
    for (let i = 0; i < P.length; i++) { const f = base * P[i][0] * (0.985 + R() * 0.03); this._tone('sine', f, f * 0.992, dur * P[i][2], gain * P[i][1], dest, when, 0.002); if (i < 3) this._tone('sine', f * 1.007, f * 1.0, dur * P[i][2] * 0.9, gain * P[i][1] * 0.6, dest, when, 0.002); }
    this._noise('highpass', 3000, 0, 0.035, gain * 1.2, 0.7, when, dest);
  }
  // china / glass
  _ping(f, gain, dur, dest, when = 0) { this._tone('sine', f, f, dur, gain, dest, when, 0.0015); this._tone('sine', f * 2.71, f * 2.71, dur * 0.45, gain * 0.38, dest, when, 0.0015); }

  sfx(name, a = 1) {
    if (!this.ready) return;
    const A = typeof a === 'number' && isFinite(a) ? Math.max(0.05, Math.min(3, a)) : 1;
    try { this._sfx(name, A, a); } catch {}
  }
  _sfx(name, A, raw) {
    switch (name) {
      case 'jump': this._tone('triangle', 1500, 2900, 0.07, 0.09); this._tone('sine', 250, 430, 0.08, 0.12); this._noise('bandpass', 700, 2600, 0.16, 0.09, 1.2, 0, null, 0.03); break;
      case 'land': this._tone('sine', 170, 50, 0.16, Math.min(0.5, 0.3 * A)); this._noise('lowpass', 700, 180, 0.09, Math.min(0.35, 0.2 * A)); this._noise('highpass', 3000, 0, 0.012, 0.05 * A); break;
      case 'swish': this._noise('bandpass', 600, 3000, 0.17, 0.36, 1.4, 0, null, 0.04); this._noise('highpass', 4000, 0, 0.12, 0.04, 0.7, 0.01, null, 0.04); break;
      case 'whoosh': this._noise('bandpass', 250, 1800, 0.38, 0.55, 1.2, 0, null, 0.13); this._noise('highpass', 2500, 5000, 0.3, 0.09, 0.7, 0.02, null, 0.14); this._tone('sine', 140, 260, 0.3, 0.08, null, 0, 0.12); break;
      case 'throw': this._noise('bandpass', 3400, 500, 0.32, 0.36, 2, 0, null, 0.04); this._tone('sine', 620, 210, 0.22, 0.07, null, 0, 0.03); break;
      case 'slide': this._noise('bandpass', 2400, 800, 0.42, 0.27, 0.8, 0, null, 0.03); this._noise('lowpass', 420, 200, 0.32, 0.16, 0.7, 0, null, 0.04); break;
      case 'skid': { this._noise('bandpass', 3000, 1500, 0.5, 0.4, 3, 0, null, 0.02); const o = this._tone('sawtooth', 1250, 700, 0.42, 0.055, null, 0, 0.02); this._fm(o, 29, 60, 0.42); this._tone('triangle', 2500, 1500, 0.3, 0.02, null, 0.02, 0.02); break; }
      case 'bump': this._tone('triangle', 200, 100, 0.1, 0.24); this._noise('lowpass', 650, 250, 0.045, 0.14); break;
      case 'cheese': {      // a little bell on the A-minor pentatonic of the tarantella, climbing with the count
        const sc = [0, 2, 4, 7, 9, 12, 14, 16], n = sc[Math.floor(A) % sc.length], f = 1046.5 * Math.pow(2, n / 12);
        this._tone('sine', f, f, 0.36, 0.17, null, 0, 0.002); this._tone('sine', f * 2, f * 2, 0.2, 0.06, null, 0, 0.002); this._tone('sine', f * 3.01, f * 3.01, 0.1, 0.025, null, 0, 0.002);
        this._tone('triangle', f * 1.5, f * 1.5, 0.22, 0.045, null, 0.07, 0.003); this._noise('highpass', 7000, 0, 0.02, 0.03); break;
      }
      case 'thunk': {       // a knife burying itself in the board, the blade singing
        this._noise('bandpass', 2600, 1400, 0.02, 0.34, 1); this._noise('lowpass', 1300, 260, 0.08, 0.4); this._tone('sine', 210, 85, 0.15, 0.4);
        const o = this._tone('sine', 1650, 1520, 0.6, 0.06, null, 0.005); this._fm(o, 38, 170, 0.6); const o2 = this._tone('sine', 2480, 2400, 0.4, 0.028, null, 0.005); this._fm(o2, 38, 150, 0.4); break;
      }
      case 'clang': this._metal(420, 0.18 * A, 1.1); this._tone('sine', 212, 205, 0.5, 0.12 * A, null, 0, 0.002); this._noise('highpass', 2500, 0, 0.07, 0.28); this._tone('sine', 115, 50, 0.2, Math.min(0.55, 0.42 * A)); break;
      case 'clatter': {     // something metal knocked over: hits, then the wobble settling
        let w = 0; for (let i = 0; i < 4; i++) { this._metal(rnd(680, 1250), 0.07, 0.2, null, w); this._noise('bandpass', rnd(700, 1100), 600, 0.05, 0.3, 3, w); w += rnd(0.06, 0.15); }
        this._tone('sine', 125, 60, 0.16, 0.3); let iv = 0.085; for (let i = 0; i < 8; i++) { w += iv; iv *= 0.8; this._noise('bandpass', 2600, 0, 0.02, 0.12 * (1 - i / 9), 4, w); } break;
      }
      case 'crash': {       // impact, splintering body, debris raining down
        this._noise('lowpass', 7000, 350, 0.7, 0.42); this._tone('sine', 95, 38, 0.36, 0.5); this._metal(310, 0.07, 0.8); this._noise('bandpass', 900, 400, 0.12, 0.3, 0.8);
        for (let i = 0; i < 8; i++) { const w = rnd(0.06, 0.95); this._ping(rnd(1800, 6200), 0.05 * (1.1 - w), rnd(0.06, 0.2), null, w); }
        for (let i = 0; i < 5; i++) { const w = rnd(0.1, 0.8); this._noise('bandpass', rnd(500, 1400), 0, 0.03, 0.14 * (1 - w), 2.5, w); } break;
      }
      case 'splat': this._noise('lowpass', 1100, 160, 0.18, 0.4); this._tone('sine', 230, 65, 0.15, 0.26); this._noise('bandpass', 1900, 500, 0.09, 0.14, 2, 0.03); break;
      case 'thud': this._tone('sine', 125, 42, 0.18, 0.42); this._noise('lowpass', 450, 140, 0.09, 0.22); this._noise('bandpass', 1500, 0, 0.012, 0.08); break;
      case 'cartPass': {    // trolley: wheel rumble, a squeaking castor, rattling crockery
        this._noise('lowpass', 300, 110, 0.65, 0.4, 0.8, 0, null, 0.09); this._tone('sine', 70, 48, 0.5, 0.2, null, 0, 0.08);
        const o = this._tone('sine', 2650, 2350, 0.5, 0.028, null, 0.03, 0.04); this._fm(o, 9, 240, 0.5, 0.03);
        for (let i = 0; i < 6; i++) { const w = rnd(0, 0.5); this._ping(rnd(2300, 5000), 0.028, 0.07, null, w); } break;
      }
      case 'hit': {         // the mouse yelps, the world goes bonk
        const o = this._tone('sine', 950, 180, 0.55, 0.17); this._fm(o, 13, 45, 0.6); const o2 = this._tone('triangle', 1900, 360, 0.4, 0.04); this._fm(o2, 13, 90, 0.5);
        this._tone('triangle', 160, 60, 0.26, 0.4); this._noise('lowpass', 900, 200, 0.13, 0.34); this._noise('bandpass', 2200, 0, 0.015, 0.14);
        if (raw === 'flat') { this._tone('sine', 90, 36, 0.3, 0.4); this._noise('bandpass', 800, 350, 0.1, 0.3, 0.9); for (let i = 0; i < 4; i++) this._noise('bandpass', rnd(600, 1500), 0, 0.03, 0.12, 2.5, rnd(0.12, 0.5)); }
        break;
      }
      case 'squeak': { const o = this._tone('triangle', 2300, 3700, 0.09, 0.2); this._fm(o, 46, 120, 0.09); this._tone('sine', 4600, 7000, 0.07, 0.05); const o2 = this._tone('triangle', 3600, 2100, 0.14, 0.17, null, 0.1); this._fm(o2, 40, 150, 0.13, 0.1); break; }
      case 'gulp': this._tone('sine', 320, 165, 0.1, 0.22, null, 0, 0.012); this._tone('sine', 170, 300, 0.11, 0.18, null, 0.11, 0.012); this._noise('lowpass', 500, 250, 0.05, 0.05, 1, 0.1); break;
      case 'sting': {       // orchestral stab: low strings, a timpani thump, a breath of air
        for (const n of [45, 52, 57, 60]) { this._tone('sawtooth', midi(n), midi(n) * 0.99, 0.75, 0.055, null, 0, 0.012); this._tone('sawtooth', midi(n) * 1.006, midi(n) * 0.995, 0.7, 0.03, null, 0, 0.02); }
        this._tone('sine', 110, 52, 0.5, 0.4); this._tone('triangle', midi(69), midi(69) * 0.99, 0.5, 0.05); this._noise('lowpass', 3000, 300, 0.45, 0.2); break;
      }
      case 'fall': { const o = this._tone('sine', 1300, 300, 0.7, 0.17, null, 0, 0.03); this._fm(o, 7, 30, 0.7); this._noise('bandpass', 1800, 500, 0.7, 0.05, 2, 0, null, 0.2); break; }
      case 'scurry': for (let i = 0; i < 12; i++) this._noise('bandpass', rnd(2100, 3300), 0, 0.022, rnd(0.2, 0.4), 3, i * 0.065 + rnd(0, 0.012)); break;
      case 'doors': {       // swing doors smashed open: boom, wood, push-bar rattle, air, rebound
        this._tone('sine', 130, 40, 0.4, 0.6); this._noise('lowpass', 2600, 280, 0.4, 0.46); this._noise('bandpass', 950, 500, 0.06, 0.36, 0.9); this._metal(300, 0.085, 0.55);
        this._noise('bandpass', 400, 1600, 0.4, 0.14, 1, 0.04, null, 0.14); this._tone('sine', 110, 50, 0.2, 0.22, null, 0.3); this._noise('lowpass', 1200, 300, 0.12, 0.16, 1, 0.3); this._tone('sine', 100, 50, 0.16, 0.1, null, 0.5); break;
      }
      case 'win': [69, 73, 76, 81, 85].forEach((n, i) => { this._tone('triangle', midi(n), midi(n), 0.34, 0.13, null, i * 0.09); this._tone('sine', midi(n + 12), midi(n + 12), 0.28, 0.055, null, i * 0.09); }); for (const n of [69, 73, 76, 81]) this._tone('triangle', midi(n), midi(n), 0.9, 0.05, null, 0.5, 0.01); this._noise('highpass', 7000, 0, 0.5, 0.03, 1, 0.45, null, 0.05); break;
      // ---- new
      case 'sizzle': this._noise('highpass', 4500, 3800, 1.2, Math.min(0.2, 0.12 * A), 0.7, 0, null, 0.05); for (let i = 0; i < 9; i++) this._noise('highpass', rnd(4000, 9000), 0, rnd(0.01, 0.03), 0.09 * A, 1, rnd(0, 0.9)); break;
      case 'plates': { let w = 0; for (let i = 0; i < 5; i++) { this._ping(rnd(1500, 3900), Math.min(0.14, 0.085 * A), rnd(0.15, 0.4), null, w); this._noise('bandpass', rnd(2500, 4500), 0, 0.018, 0.1 * A, 2, w); w += rnd(0.03, 0.11); } break; }
      case 'bell': this._bell(Math.min(0.22, 0.14 * A), 0, null); if (A >= 2) this._bell(0.14, 0.2, null); break;
      case 'gasp': this._noise('bandpass', 900, 1500, 0.5, Math.min(0.9, 0.6 * A), 3, 0, null, 0.14); this._noise('bandpass', 2400, 3000, 0.45, Math.min(0.4, 0.24 * A), 4, 0, null, 0.14); this._noise('highpass', 4500, 0, 0.4, 0.04 * A, 0.7, 0, null, 0.15); break;
      case 'glass': { this._noise('highpass', 5000, 0, 0.09, Math.min(0.5, 0.34 * A)); this._noise('bandpass', 2600, 1800, 0.05, 0.2 * A, 1.5); for (let i = 0; i < 10; i++) { const w = rnd(0, 0.55); this._ping(rnd(3000, 8500), 0.06 * (1.05 - w) * A, rnd(0.05, 0.25), null, w); } break; }
      case 'stomp': this._tone('sine', 85, 38, 0.24, Math.min(0.75, 0.55 * A)); this._noise('lowpass', 350, 120, 0.13, Math.min(0.5, 0.34 * A)); this._noise('bandpass', 1200, 0, 0.03, 0.14 * A, 0.8); break;
      case 'chop': this._noise('bandpass', 1800, 1100, 0.028, Math.min(0.45, 0.28 * A), 0.9); this._tone('sine', 190, 105, 0.065, Math.min(0.4, 0.26 * A)); this._noise('highpass', 5000, 0, 0.008, 0.09 * A); break;
      case 'pot': { this._metal(230, Math.min(0.28, 0.17 * A), 1.1); this._tone('sine', 92, 60, 0.3, 0.3 * Math.min(1.6, A)); let w = 0.12, iv = 0.07; for (let i = 0; i < 6; i++) { this._noise('bandpass', 3100, 0, 0.018, 0.09 * (1 - i / 7), 4, w); w += iv; iv *= 0.82; } break; }
      case 'door': { this._tone('sine', 112, 55, 0.22, Math.min(0.6, 0.4 * A)); this._noise('lowpass', 1200, 300, 0.16, 0.3 * Math.min(1.6, A)); const o = this._tone('sawtooth', 310, 520, 0.3, 0.02, null, 0.03, 0.05); this._fm(o, 31, 40, 0.3, 0.03); this._noise('bandpass', 500, 1500, 0.3, 0.08, 1, 0.02, null, 0.1); break; }
      case 'cork': this._tone('sine', 520, 1500, 0.045, Math.min(0.5, 0.32 * A), null, 0, 0.002); this._noise('bandpass', 1500, 900, 0.035, 0.26 * Math.min(1.6, A), 1); this._noise('highpass', 6000, 0, 0.45, 0.03, 0.7, 0.03, null, 0.06); break;
      case 'murmur': {      // the room reacts: the crowd bed swells and a few voices rise out of it
        const t = this.ctx.currentTime, g = this.scn.mur * MUR; this.murG.gain.setTargetAtTime(Math.max(g * 2.2, 0.4 * A), t, 0.12); this.murLP.frequency.setTargetAtTime(Math.max(this.scn.mlp, 2400), t, 0.1);
        this.murG.gain.setTargetAtTime(g, t + 1.1, 0.5); this.murLP.frequency.setTargetAtTime(this.scn.mlp, t + 1.1, 0.5); this.driftT = 2.5;
        this._speak('woman', pick(['OH!', 'MAMMA MIA!', 'UN TOPO!']), 1.1, { dest: this.busW, gain: 0.36 }); this._noise('bandpass', 1000, 1500, 0.5, 0.16 * A, 2.5, 0, this.busA, 0.15); break;
      }
      default: break;
    }
  }

  // ------------------------------------------------------------------ voices
  // Formant synthesis: a jittery, vibrating glottal saw -> spectral tilt -> four vowel formants (+ chest),
  // noise bursts for consonants, Italian stress (penultimate syllable) and a shouted pitch contour.
  voice(who, text, power = 1) {
    if (!this.ready) return;
    try { const p = typeof power === 'number' && isFinite(power) ? Math.max(0.4, Math.min(2, power)) : 1; const d = this._speak(who, text, p, null); if (d > 0) this.duck(Math.min(1.8, d + 0.25)); } catch {}
  }
  _speak(who, text, power, o) {
    const c = this.ctx, sp = SPK[who] || SPK.waiter;
    const str = String(text == null ? '' : text).toLowerCase().normalize('NFD').replace(/[^a-z!?,. ]/g, '');
    const words = str.split(/[ ,.]+/).filter((w) => /[a-z]/.test(w)); if (!words.length || this.voices >= 5) return 0;
    const excl = (str.match(/!/g) || []).length, shout = excl > 0, ask = /\?\s*!*$/.test(str);
    const rate = sp.rate * (o ? 1.08 : 1), fs = sp.fs * (shout ? 1.03 : 1), nF = o ? 3 : 4;
    const P0 = sp.f0 * (shout ? 1.42 : 1.12) * (1 + 0.3 * (power - 1)) * (0.96 + R() * 0.08);
    let t = c.currentTime + 0.03; const t0 = t;
    // source
    const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = P0; const F = osc.frequency;
    const vib = c.createOscillator(); vib.frequency.value = sp.vib + (power - 1) * 1.5; const vibG = c.createGain(); vibG.gain.value = P0 * 0.013 * power; vib.connect(vibG); vibG.connect(F);
    const jit = c.createBufferSource(); jit.buffer = this.noiseBuf; jit.loop = true; jit.playbackRate.value = 0.0035; const jitG = c.createGain(); jitG.gain.value = P0 * 0.03 * sp.rough * power; jit.connect(jitG); jitG.connect(F);
    const vg = c.createGain(); vg.gain.value = 0; osc.connect(vg);
    const tilt = c.createBiquadFilter(); tilt.type = 'lowpass'; tilt.Q.value = 0.5; tilt.frequency.value = sp.tilt * (shout ? 1.5 : 1) * (0.8 + 0.2 * power); vg.connect(tilt);
    const sum = c.createGain(); sum.gain.value = 2.6;
    const bp = [];
    for (let i = 0; i < nF; i++) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = FQ[i]; b.frequency.value = VOW.a[i] * fs; const g = c.createGain(); g.gain.value = FG[i] * (i > 0 && shout ? 1.25 : 1); tilt.connect(b); b.connect(g); g.connect(sum); bp.push(b); }
    const chest = c.createBiquadFilter(); chest.type = 'lowpass'; chest.frequency.value = 300; const cg = c.createGain(); cg.gain.value = sp.chest; tilt.connect(chest); chest.connect(cg); cg.connect(sum);
    const sh = c.createWaveShaper(); sh.curve = this.curve; sum.connect(sh);
    const outG = c.createGain(); outG.gain.value = 0.5 * sp.gain * (0.6 + 0.4 * power) * (o ? o.gain : 1); sh.connect(outG); outG.connect(o ? o.dest : this.busV);
    // consonant noise (+ a little breath through the voice)
    const ns = c.createBufferSource(); ns.buffer = this.noiseBuf; ns.loop = true;
    const nbp = c.createBiquadFilter(); nbp.type = 'bandpass'; nbp.frequency.value = 4000; nbp.Q.value = 1.2; const ng = c.createGain(); ng.gain.value = 0; ns.connect(nbp); nbp.connect(ng); ng.connect(outG);
    const asp = c.createGain(); asp.gain.value = 0.07; ns.connect(asp); asp.connect(vg);
    const fric = (f, q, g, d, voiced) => { nbp.frequency.setValueAtTime(f, t); nbp.Q.setValueAtTime(q, t); ng.gain.setTargetAtTime(g, t, 0.006); ng.gain.setTargetAtTime(0, t + d, 0.008); vg.gain.setTargetAtTime(voiced ? 0.3 : 0, t, 0.006); t += d + 0.01; };
    const burst = (f, g, clos, voiced) => { vg.gain.setTargetAtTime(voiced ? 0.14 : 0, t, 0.005); t += clos; nbp.frequency.setValueAtTime(f, t); nbp.Q.setValueAtTime(1.2, t); ng.gain.setTargetAtTime(g, t, 0.0015); ng.gain.setTargetAtTime(0, t + 0.006, 0.007); t += 0.018; };
    const son = (a, b, g, d) => { bp[0].frequency.setTargetAtTime(a * fs, t, 0.01); bp[1].frequency.setTargetAtTime(b * fs, t, 0.01); vg.gain.setTargetAtTime(g, t, 0.008); t += d; };
    const NV = (str.match(/[aeiou]/g) || []).length || 1; let vi = 0;
    for (let w = 0; w < words.length; w++) {
      const raw = words[w], L = raw.replace(/[^a-z]/g, ''), lastW = w === words.length - 1, bang = /!/.test(raw), q = /\?/.test(raw);
      let nv = 0; for (let i = 0; i < L.length; i++) if (VOW[L[i]]) nv++;
      const stressAt = nv >= 2 ? nv - 2 : 0; let k = 0;
      for (let i = 0; i < L.length; i++) {
        const ch = L[i], nx = L[i + 1] || '', pv = L[i - 1] || '', V = VOW[ch];
        if (V) {
          const stressed = k === stressAt, final = k === nv - 1;
          let d = (stressed ? 0.12 : 0.072) / rate; if (final && bang) d += 0.06 + 0.035 * Math.min(3, excl) * power; if (final && lastW) d += 0.05; if (VOW[nx]) d *= 0.7;
          const p = P0 * (1.1 - 0.2 * (vi / NV)) * (stressed ? 1.17 : 1) * (0.97 + R() * 0.06);
          F.setTargetAtTime(p, t, 0.016);
          if (final && (q || (lastW && ask))) F.setTargetAtTime(p * 1.42, t + d * 0.3, d * 0.3);
          else if (final && lastW) F.setTargetAtTime(p * 0.66, t + d * 0.35, d * 0.32);
          else if (final && bang) F.setTargetAtTime(p * 0.82, t + d * 0.4, d * 0.3);
          else if (stressed && power > 1.2) F.setTargetAtTime(p * 1.1, t + d * 0.3, d * 0.3);       // panic: the voice cracks upward
          for (let j = 0; j < nF; j++) bp[j].frequency.setTargetAtTime(V[j] * fs * (j === 0 && shout ? 1.12 : 1), t, 0.014);
          vg.gain.setTargetAtTime(stressed ? 1 : 0.76, t, 0.011);
          t += d; k++; vi++;
        }
        else if (ch === nx && 'ptkbdgcz'.includes(ch)) { vg.gain.setTargetAtTime(0, t, 0.006); t += 0.045; }      // geminate: hold the closure
        else if (ch === 's') fric(6200, 1.5, 0.3, 0.07 / rate);
        else if (ch === 'z') { burst(4500, 0.2, 0.02); fric(5600, 1.5, 0.26, 0.05 / rate); }
        else if (ch === 'f') fric(4300, 0.7, 0.15, 0.055 / rate);
        else if (ch === 'v') fric(3600, 0.7, 0.08, 0.04 / rate, true);
        else if (ch === 'c') { if (nx === 'e' || nx === 'i') { burst(3000, 0.3, 0.03); fric(3100, 1.4, 0.3, 0.045 / rate); } else burst(1700, 0.5, 0.04); }
        else if (ch === 'g') { if (nx === 'e' || nx === 'i') { burst(2700, 0.25, 0.02, true); fric(2900, 1.4, 0.16, 0.03 / rate, true); } else if (nx === 'l' || nx === 'n') son(280, 2000, 0.4, 0.03); else burst(1500, 0.32, 0.025, true); }
        else if (ch === 'h') { if (pv !== 'c' && pv !== 'g') fric(1300, 0.6, 0.2, 0.05 / rate); }
        else if (ch === 'p') burst(900, 0.45, 0.042);
        else if (ch === 'b') burst(700, 0.28, 0.025, true);
        else if (ch === 't') burst(4200, 0.5, 0.04);
        else if (ch === 'd') burst(3600, 0.28, 0.022, true);
        else if (ch === 'k' || ch === 'q' || ch === 'x') burst(1700, 0.5, 0.04);
        else if (ch === 'm') son(260, 1050, 0.42, 0.058 / rate);
        else if (ch === 'n') son(280, 1500, 0.42, 0.05 / rate);
        else if (ch === 'l') son(360, 1250, 0.55, 0.045 / rate);
        else if (ch === 'r') { const n = nx === 'r' || pv === 'r' ? 2 : 3; for (let j = 0; j < n; j++) { vg.gain.setTargetAtTime(0.1, t, 0.004); vg.gain.setTargetAtTime(0.85, t + 0.013, 0.004); t += 0.027; } }
        else son(320, 1800, 0.5, 0.035 / rate);
      }
      vg.gain.setTargetAtTime(0, t, 0.014); t += bang ? 0.085 : (q ? 0.07 : 0.03);
    }
    const end = t + 0.1;
    osc.start(t0); vib.start(t0); jit.start(t0, R() * 1.9); ns.start(t0, R() * 1.9); osc.stop(end); vib.stop(end); jit.stop(end); ns.stop(end);
    this.voices++; this.live += 4;
    osc.onended = () => { this.voices--; this.live -= 4; try { outG.disconnect(); vibG.disconnect(); jitG.disconnect(); } catch {} };
    return end - t0;
  }
}
