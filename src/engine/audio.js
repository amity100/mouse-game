// Every sound in the game is synthesised here with the Web Audio API - no audio files.
//  * music: an original tarantella, rendered once into a loop (so it can bend with slow motion)
//  * sfx: tiny synth patches
//  * voices: "Italian" gibberish made from formant filters, driven by the letters in the speech bubbles
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioSys {
  constructor() { this.ctx = null; this.ready = false; this.musicBuf = null; this.musicSrc = null; this.rate = 1; this.ts = 1; this.duckT = 0; this.sceneName = ''; this.muted = false; }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
    this.master.connect(this.lp); this.lp.connect(comp); comp.connect(c.destination);
    this.busM = c.createGain(); this.busM.gain.value = 0.0; this.busM.connect(this.master);
    this.busS = c.createGain(); this.busS.gain.value = 0.9; this.busS.connect(this.master);
    this.busV = c.createGain(); this.busV.gain.value = 0.85; this.busV.connect(this.master);
    // a short, bright room
    const len = Math.floor(c.sampleRate * 0.9), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lpv = 0; for (let i = 0; i < len; i++) { const n = Math.random() * 2 - 1; lpv += (n - lpv) * 0.35; d[i] = lpv * Math.pow(1 - i / len, 2.6); } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.22; this.rev.connect(rg); rg.connect(this.master);
    this.busS.connect(this.rev); this.busV.connect(this.rev);
    // shared noise
    const nb = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // kitchen ambience: sizzle + hum
    const amb = c.createBufferSource(); amb.buffer = nb; amb.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 0.6;
    this.ambG = c.createGain(); this.ambG.gain.value = 0.02; amb.connect(bp); bp.connect(this.ambG); this.ambG.connect(this.master); amb.start();
    this.ready = true;
    this.renderMusic().then((b) => { this.musicBuf = b; if (this.wantMusic) this._playMusic(); }).catch(() => {});
  }
  setPaused(p) { if (!this.ctx) return; if (p) this.ctx.suspend(); else this.ctx.resume(); }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.9; return this.muted; }

  // ------------------------------------------------------------------ music
  async renderMusic() {
    const E = 0.117, BARS = 16, dur = BARS * 6 * E, sr = 32000;
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new OC(2, Math.ceil((dur + 0.02) * sr), sr);
    const out = c.createGain(); out.gain.value = 0.9; out.connect(c.destination);
    const mel = [
      [76, 77, 76, 72, 71, 69], [69, 72, 76, 81, 0, 76], [80, 81, 80, 76, 74, 71], [72, 71, 69, 69, 0, 0],
      [76, 77, 76, 72, 71, 69], [69, 72, 76, 81, 0, 84], [83, 81, 80, 77, 76, 74], [72, 71, 69, 69, 0, 76],
      [79, 79, 79, 76, 0, 72], [77, 77, 77, 74, 0, 71], [76, 79, 84, 83, 81, 79], [80, 0, 76, 76, 77, 80],
      [81, 80, 81, 76, 75, 76], [77, 76, 77, 74, 73, 74], [76, 80, 83, 86, 83, 80], [81, 0, 69, 69, 0, 0],
    ];
    const CH = { Am: [57, 60, 64], E7: [56, 59, 62, 64], C: [55, 60, 64], G7: [55, 59, 62, 65], Dm: [57, 62, 65] };
    const ROOT = { Am: 45, E7: 40, C: 48, G7: 43, Dm: 50 };
    const prog = ['Am', 'Am', 'E7', 'Am', 'Am', 'Am', 'E7', 'Am', 'C', 'G7', 'C', 'E7', 'Am', 'Dm', 'E7', 'Am'];
    const pluck = (t, n, g = 0.16, len = 0.2) => {
      for (const det of [-5, 6]) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.11);
        const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.004); a.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(f); f.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02);
      }
    };
    const squeeze = (t, notes, g = 0.05, len = 0.1) => {
      for (const n of notes) for (const det of [-8, 8]) {
        const o = c.createOscillator(); o.type = 'square'; o.frequency.value = midi(n + 12); o.detune.value = det;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2100;
        const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.setValueAtTime(g, t + len * 0.6); a.gain.linearRampToValueAtTime(0, t + len);
        o.connect(f); f.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02);
      }
    };
    const bass = (t, n, g = 0.3) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(n);
      const s = c.createOscillator(); s.type = 'sine'; s.frequency.value = midi(n - 12);
      const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(a); s.connect(a); a.connect(out); o.start(t); s.start(t); o.stop(t + 0.26); s.stop(t + 0.26);
    };
    const nlen = sr, nb = c.createBuffer(1, nlen, sr), nd = nb.getChannelData(0); for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
    const tamb = (t, g, len) => {
      const s = c.createBufferSource(); s.buffer = nb; s.loopStart = Math.random() * 0.5;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
      const a = c.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random() * 0.5, len + 0.02);
    };
    for (let b = 0; b < BARS; b++) {
      const t0 = b * 6 * E, ch = prog[b];
      for (let i = 0; i < 6; i++) {
        const t = t0 + i * E, n = mel[b][i];
        if (n) { const long = i < 5 && mel[b][i + 1] === 0; pluck(t, n, i % 3 === 0 ? 0.17 : 0.13, long ? 0.34 : 0.19); if (long) pluck(t + E * 0.5, n, 0.07, 0.15); pluck(t, n - 12, 0.05, 0.16); }
        tamb(t, i % 3 === 0 ? 0.11 : 0.045, i % 3 === 0 ? 0.07 : 0.03);
        if (b % 4 === 3 && i >= 3) tamb(t + E * 0.5, 0.04, 0.03);
      }
      bass(t0, ROOT[ch]); bass(t0 + 3 * E, ROOT[ch] + 7, 0.24);
      squeeze(t0 + 2 * E, CH[ch]); squeeze(t0 + 5 * E, CH[ch]);
      if (b >= 8) { squeeze(t0 + 1 * E, CH[ch], 0.03); squeeze(t0 + 4 * E, CH[ch], 0.03); }
    }
    const rendered = await c.startRendering();
    // copy into a buffer of the live context, trimmed to an exact loop
    const live = this.ctx, n = Math.floor(dur * sr), buf = live.createBuffer(2, n, sr);
    for (let chn = 0; chn < 2; chn++) buf.copyToChannel(rendered.getChannelData(chn).subarray(0, n), chn);
    return buf;
  }
  _playMusic(rate = 1) {
    if (!this.ready || !this.musicBuf) return;
    try { this.musicSrc?.stop(); } catch {}
    const s = this.musicSrc = this.ctx.createBufferSource(); s.buffer = this.musicBuf; s.loop = true; s.playbackRate.value = rate; this.rate = rate;
    s.connect(this.busM); s.start();
    this.busM.gain.cancelScheduledValues(this.ctx.currentTime); this.busM.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.08);
  }
  startMusic() { this.wantMusic = true; }
  scene(name) {
    if (!this.ready) { this.sceneName = name; return; }
    const t = this.ctx.currentTime; this.sceneName = name;
    if (name === 'intro') { this.busM.gain.setTargetAtTime(0, t, 0.05); try { this.musicSrc?.stop(); } catch {} this.musicSrc = null; }
    else if (name === 'chase') { this.base = 1; this._playMusic(1); }
    else if (name === 'silence') { if (this.musicSrc) { this.musicSrc.playbackRate.cancelScheduledValues(t); this.musicSrc.playbackRate.setValueAtTime(this.rate, t); this.musicSrc.playbackRate.exponentialRampToValueAtTime(0.05, t + 0.35); this.busM.gain.setTargetAtTime(0, t + 0.25, 0.05); } this.frozen = true; }
    else if (name === 'chase2') { this.frozen = false; this.base = 1.07; this._playMusic(1.07); }
    else if (name === 'finale') { this.base = 1.07; }
  }
  duck(sec) { this.duckT = Math.max(this.duckT, sec); }
  update(dt, ts) {
    if (!this.ready) return;
    this.ts = ts; const t = this.ctx.currentTime;
    if (this.wantMusic && this.musicBuf && !this.musicSrc && this.sceneName !== 'intro' && this.sceneName !== 'silence') this._playMusic(this.base || 1);
    if (this.musicSrc && !this.frozen) { const r = (this.base || 1) * (0.55 + 0.45 * Math.min(1, ts)); this.rate = r; this.musicSrc.playbackRate.setTargetAtTime(r, t, 0.06); }
    this.lp.frequency.setTargetAtTime(ts < 0.6 ? 1500 : 18000, t, 0.08);
    if (this.duckT > 0) { this.duckT -= dt; if (!this.frozen) this.busM.gain.setTargetAtTime(this.duckT > 0 ? 0.16 : 0.5, t, 0.1); }
  }

  // ------------------------------------------------------------------ building blocks
  _tone(type, f0, f1, dur, gain, dest, when = 0, attack = 0.004) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), a = c.createGain(), k = 0.6 + 0.4 * Math.min(1, this.ts);
    o.type = type; o.frequency.setValueAtTime(Math.max(20, f0 * k), t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(gain, t + attack); a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(a); a.connect(dest || this.busS); o.start(t); o.stop(t + dur + 0.03); return o;
  }
  _noise(ftype, f0, f1, dur, gain, q = 1, when = 0, dest) {
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.noiseBuf; f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    a.gain.setValueAtTime(gain, t); a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(a); a.connect(dest || this.busS); s.start(t, Math.random(), dur + 0.03);
  }
  _metal(base, gain, dur) { for (const [m, g, d] of [[1, 1, 1], [1.56, 0.7, 0.8], [2.58, 0.5, 0.6], [3.63, 0.35, 0.45], [5.27, 0.22, 0.3]]) this._tone('sine', base * m * (0.98 + Math.random() * 0.04), base * m * 0.99, dur * d, gain * g); }

  sfx(name, a = 1) {
    if (!this.ready) return;
    switch (name) {
      case 'jump': this._tone('sine', 380, 900, 0.14, 0.16); this._noise('bandpass', 900, 2600, 0.14, 0.07); break;
      case 'land': this._tone('sine', 150, 55, 0.13, 0.3 * a); this._noise('lowpass', 500, 200, 0.08, 0.16 * a); break;
      case 'swish': this._noise('bandpass', 700, 2800, 0.11, 0.13, 1.4); break;
      case 'whoosh': this._noise('bandpass', 300, 1500, 0.3, 0.22, 1.2); break;
      case 'throw': this._noise('bandpass', 3200, 600, 0.26, 0.18, 2); break;
      case 'slide': this._noise('bandpass', 2200, 900, 0.36, 0.16, 0.8); break;
      case 'skid': this._noise('bandpass', 2800, 1400, 0.45, 0.2, 2.5); this._tone('sawtooth', 900, 500, 0.4, 0.03); break;
      case 'bump': this._tone('triangle', 190, 110, 0.09, 0.2); break;
      case 'cheese': { const sc = [0, 2, 4, 7, 9, 12, 14, 16], n = sc[Math.floor(a) % sc.length]; this._tone('sine', 1046 * Math.pow(2, n / 12), 1046 * Math.pow(2, n / 12), 0.16, 0.13); this._tone('triangle', 2093 * Math.pow(2, n / 12), 2093 * Math.pow(2, n / 12), 0.1, 0.05); break; }
      case 'thunk': this._noise('lowpass', 1400, 300, 0.07, 0.4); this._tone('sine', 190, 80, 0.12, 0.35); { const o = this._tone('sine', 1650, 1500, 0.5, 0.06); const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 38; lg.gain.value = 180; l.connect(lg); lg.connect(o.frequency); l.start(); l.stop(this.ctx.currentTime + 0.5); } break;
      case 'clang': this._metal(420, 0.2 * a, 0.9); this._noise('highpass', 2500, 2500, 0.08, 0.3); this._tone('sine', 110, 50, 0.18, 0.45 * a); break;
      case 'clatter': for (const w of [0, 0.07, 0.17, 0.31]) this._noise('bandpass', 700 + Math.random() * 400, 600, 0.05, 0.4, 3, w); this._tone('sine', 120, 60, 0.15, 0.3); break;
      case 'crash': this._noise('lowpass', 6000, 400, 0.6, 0.45); this._tone('sine', 100, 40, 0.3, 0.5); for (let i = 0; i < 9; i++) this._tone('sine', 1800 + Math.random() * 4200, 1500, 0.12 + Math.random() * 0.2, 0.05, null, Math.random() * 0.35); break;
      case 'splat': this._noise('lowpass', 1000, 180, 0.16, 0.4); this._tone('sine', 220, 70, 0.14, 0.25); break;
      case 'thud': this._tone('sine', 120, 45, 0.16, 0.4); this._noise('lowpass', 400, 150, 0.08, 0.2); break;
      case 'cartPass': this._noise('lowpass', 320, 120, 0.5, 0.4); for (let i = 0; i < 5; i++) this._tone('sine', 2400 + Math.random() * 2500, 2000, 0.08, 0.03, null, Math.random() * 0.4); break;
      case 'hit': { const o = this._tone('sine', 950, 180, 0.55, 0.18); const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 13; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); l.start(); l.stop(this.ctx.currentTime + 0.6); this._tone('triangle', 160, 60, 0.25, 0.4); this._noise('lowpass', 900, 200, 0.12, 0.35); break; }
      case 'squeak': this._tone('sine', 2100, 3300, 0.09, 0.12); this._tone('sine', 3300, 1900, 0.12, 0.1, null, 0.09); break;
      case 'gulp': this._tone('sine', 320, 170, 0.1, 0.2); this._tone('sine', 170, 280, 0.1, 0.16, null, 0.1); break;
      case 'sting': for (const n of [45, 52, 57, 60]) this._tone('sawtooth', midi(n), midi(n) * 0.99, 0.6, 0.07); this._noise('lowpass', 3000, 300, 0.4, 0.2); break;
      case 'fall': { const o = this._tone('sine', 1300, 300, 0.7, 0.12); break; }
      case 'scurry': for (let i = 0; i < 12; i++) this._noise('bandpass', 2500, 2000, 0.02, 0.15, 3, i * 0.07); break;
      case 'doors': this._tone('sine', 130, 40, 0.35, 0.6); this._noise('lowpass', 2500, 300, 0.35, 0.5); this._metal(300, 0.1, 0.5); break;
      case 'win': [69, 73, 76, 81, 85].forEach((n, i) => { this._tone('triangle', midi(n), midi(n), 0.3, 0.14, null, i * 0.09); this._tone('sine', midi(n + 12), midi(n + 12), 0.25, 0.06, null, i * 0.09); }); break;
    }
  }

  // ------------------------------------------------------------------ gibberish voices
  voice(who, text, power = 1) {
    if (!this.ready) return;
    const c = this.ctx, base = { chef: 118, cook: 190, waiter: 150, handA: 98, handB: 168 }[who] || 150;
    const V = { a: [800, 1250], e: [520, 1900], i: [310, 2300], o: [500, 900], u: [330, 800] };
    const letters = text.toLowerCase().normalize('NFD').replace(/[^a-z!? ]/g, '');
    let t = c.currentTime + 0.02;
    const src = c.createOscillator(); src.type = 'sawtooth';
    const g = c.createGain(); g.gain.value = 0;
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7;
    const outG = c.createGain(); outG.gain.value = 0.55 * power;
    const sh = c.createWaveShaper(); const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.6); } sh.curve = curve;
    src.connect(g); g.connect(f1); g.connect(f2); f1.connect(sh); f2.connect(sh); sh.connect(outG); outG.connect(this.busV);
    const ns = c.createBufferSource(); ns.buffer = this.noiseBuf; ns.loop = true; const nf = c.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2600; const ng = c.createGain(); ng.gain.value = 0;
    ns.connect(nf); nf.connect(ng); ng.connect(outG);
    const t0 = t; let pitch = base * (1 + 0.25 * (power - 1)), n = 0;
    const shout = /!/.test(text) ? 1.25 : 1;
    for (let i = 0; i < letters.length; i++) {
      const ch = letters[i];
      if (ch === ' ') { t += 0.05; continue; }
      if (ch === '!' || ch === '?') { continue; }
      if (V[ch]) {
        const d = 0.085 + Math.random() * 0.04, p = pitch * shout * (1 + (Math.random() - 0.4) * 0.3 + (n % 3 === 0 ? 0.12 : 0));
        src.frequency.setValueAtTime(p, t); src.frequency.linearRampToValueAtTime(p * (letters[i + 1] === '!' || i > letters.length - 4 ? 0.8 : 1.06), t + d);
        f1.frequency.setValueAtTime(V[ch][0], t); f2.frequency.setValueAtTime(V[ch][1], t);
        g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(1, t + 0.012); g.gain.setValueAtTime(1, t + d - 0.02); g.gain.linearRampToValueAtTime(0, t + d);
        t += d; n++;
      } else if ('sfzcx'.includes(ch)) { ng.gain.setValueAtTime(0.5, t); ng.gain.linearRampToValueAtTime(0, t + 0.05); t += 0.045; }
      else if ('ptkqbdg'.includes(ch)) { ng.gain.setValueAtTime(0.7, t); ng.gain.linearRampToValueAtTime(0, t + 0.018); t += 0.022; }
      else if (ch === 'r') { for (let k = 0; k < 3; k++) { g.gain.setValueAtTime(0.7, t + k * 0.018); g.gain.setValueAtTime(0.1, t + k * 0.018 + 0.009); } t += 0.05; }
      else { g.gain.setValueAtTime(0.25, t); g.gain.linearRampToValueAtTime(0, t + 0.03); t += 0.03; }
    }
    src.start(t0); ns.start(t0); src.stop(t + 0.05); ns.stop(t + 0.05);
    this.duck(Math.min(1.2, t - t0 + 0.2));
  }
}
