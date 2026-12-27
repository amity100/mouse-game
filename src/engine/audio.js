// The game's sound. Two layers:
//  * GENERATED CLIPS (ElevenLabs, made by tools/audio/gen.mjs from the line bank src/game/lines.js):
//    public/audio/manifest.json and a handful of mono mp3 sprites are fetched and decoded once, already during the boot
//    (preload(): an OfflineAudioContext decodes them, no user gesture needed; the boot waits for the opening's sprites,
//    whenReady(), with a timeout). voice() / sfx() / scene() play slices of them (source.start(when, offset, duration)).
//  * GENERATED MUSIC (ElevenLabs music, manifest.music.chase): one seamless stereo loop, loaded like the beds but not waited
//    for at the boot. music(true) starts it, music(false, fade) fades it out. In the film: it starts with the chef's scream at
//    the table (the scream's sting is its cue, MUSIC_CUE), fades out at the gap (storeroom.js), and every new run or restart
//    goes back to no music. It ducks under the voices like the room does.
//  * SYNTHESIS (below, kept but OFF): behind the one switch SYNTH_FALLBACK, whatever is not loaded (yet), missing or failed
//    to fetch used to fall back to it (the synthesised room, formant voices, synth sfx). With the switch off (the default)
//    those calls are simply silent; the synthesised tarantella music is not part of the switch.
// The synthesis layer:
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
  panic: { fan: 0.12, siz: 0, mur: 1.2, mlp: 3400, rev: 0.22, echo: 0, amb: 1, mus: 0.38, hot: 1, ev: { glass: 1, china: 1.4 } },      // (dining18: the hall in uproar; its own bed)
  diningChase: { fan: 0.12, siz: 0, mur: 1.9, mlp: 3000, rev: 0.2, echo: 0, amb: 0.8, mus: 0.38, hot: 1, ev: { glass: 1, china: 1, wallaD: 1.2 } },
};
SCN.kitchen = SCN.intro; SCN.corridor = SCN.chase2;
// ---- generated clips: which bed each scene plays, how a role the script uses maps onto the cast, text matching
const BED_OF = { intro: 'intro', kitchen: 'intro', chase: 'chase', silence: 'silence', chase2: 'chase2', corridor: 'chase2', dining: 'dining', diningChase: 'dining', panic: 'panic', finale: 'finale' };
const BED_LVL = { diningChase: 1.25, chase2: 1.2 };          // per-scene bed level on top of the scene's ambience level
const ROLE_ALIAS = { boss: 'chef', capo: 'chef', staff: 'cook', cuoco: 'cook', line: 'cook', cameriere: 'waiter', server: 'waiter', girl: 'woman', donna: 'woman', lady: 'woman', child: 'woman', hand: 'handA', kid: 'handB' };
const VOICE_PREF = { waiterA: 'Vittorio', waiterB: 'Davide' }; // the two waiter voices: waiterA / waiterB keep their own
const FEMALE = { woman: 1 };
const norm = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();
const toks = (t) => t.split(' ').filter(Boolean);
const SIT_GUESS = [[/topo/, ['shock', 'react', 'notice', 'attack', 'hunt']], [/\?/, ['shock', 'lost', 'react', 'row']], [/!.*!|!!/, ['hunt', 'attack', 'push', 'react', 'row']]];
const SIT_DEFAULT = ['orders', 'work', 'push', 'attack', 'hunt', 'answer', 'react', 'row'];
const FAN = 0.2, SIZ = 0.034, MUR = 0.11;   // bed calibration (linear gain at scene level 1)
// THE switch for the old synthesised fallback: the synthesised room (fan / sizzle / murmur beds, their drift, the random room
// events and the far-away formant walla), the formant voices and the synth sfx that stood in for anything the clips did not
// (yet) cover. false = anything not loaded yet, missing or failed is simply silent. (?synthfb=1 turns it on for a side-by-side
// comparison.) The synthesised tarantella MUSIC (renderMusic) is separate and not affected.
export const SYNTH_FALLBACK = false;
// the self-made (synthesised) tarantella: off until the owner decides on music (?music=1 turns it on to compare)
export const SYNTH_MUSIC = false;
const MUSIC_LVL = 0.42;    // the generated music's level (its file is -18 LUFS; the voices are -16, the room beds -24) ...
const MUSIC_DUCK = 0.4;    // ... under a voice line
// A LINE FROM A DISTANCE (voice(who, text, power, at)): a speaker the rat is still running towards (or away from) is heard as far
// as he is - quieter, duller (a low-pass), with more of the room in it, and pushing the music and the room down less. Within NEAR
// a line plays exactly as a near line always has (no filter, the full duck). Units: the world's (the rat is ~4.7 long, a man's
// head ~16 up: a man right beside the rat is ~15-20 away). Updated every frame while the line plays.
export const VDIST = {
  near: 20, far: 125,             // full near mix up to NEAR; no duck at all from FAR
  roll: 0.8, floor: 0.16,         // gain = (NEAR / d) ^ roll, never below floor (-16 dB)
  fc: 17000, fcRoll: 1.25, fcMin: 1100,   // the low-pass: fc (NEAR / d) ^ fcRoll (no filter in the near range)
  wet: 0.22,                      // a far line keeps more of the room: an extra reverb send up to this (x the far-ness)
};
/** the mix of a line from distance d: { g: gain, fc: low-pass cutoff, dk: how deep it ducks the music / room (1 = a near line), wet } */
export function vdist(d) {
  const D = VDIST; if (!(d > D.near)) return { g: 1, fc: 20000, dk: 1, wet: 0 };
  const r = D.near / d, far = Math.min(1, (d - D.near) / (D.far - D.near));
  return { g: Math.max(D.floor, Math.pow(r, D.roll)), fc: Math.max(D.fcMin, D.fc * Math.pow(r, D.fcRoll)), dk: 1 - far, wet: D.wet * far };
}
const MUSIC_CUE = 'sting'; // the sfx that starts it: the chef's scream at the table is the film's only sting (chef.js)
const GATE_N = 4;          // the boot waits for the first GATE_N sprites of the load order (the opening's bed, chef, sfx, crew)
const GATE_MS = 6000;      // ... but never longer than this: then the title comes up and whatever is not decoded yet is silent
const DL_SLOTS = 2;        // the later sprites: downloads at a time, in priority order (the opening's GATE_N all start at once:
                           // a refill would wait for the main thread, which is busy building the set)
const REST_MS = 25000;     // the later sprites wait for the opening's to be in (or this long, should one of those hang)
const DECODE_MS = 20000;   // a decode that never settles counts as failed ...
const OFFLINE_MS = 6000;   // ... sooner for the early (offline) decoder: after its first failure it is dropped, and that sprite and
                           // the rest are decoded by the game's own context after the tap (the old path)
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const within = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });

export class AudioSys {
  constructor() {
    this.ctx = null; this.ready = false; this.musicBuf = null; this.musicBuf2 = null; this.musicSrc = null; this.musicSrc2 = null;
    this.rate = 1; this.ts = 1; this.duckT = 0; this.sceneName = ''; this.muted = false; this.base = 1; this.frozen = false; this.wantMusic = false;
    this.live = 0; this.voices = 0; this.scn = SCN.intro; this._duck = false; this._slow = false; this.tickN = 0; this.driftT = 0;
    this.gm = null; this._gmWant = false; this._vxBy = {};
    // lines from a distance (voice(..., at)): the ones still playing, the listener (ear: a position {x,y,z} or a function returning
    // one - the game sets it to the rat), the duck depth now (0..1: 1 = a near line), and the per-line record for the checks
    this._pvx = []; this.ear = null; this._dk = 0; this._dkMix = 0; this.vxDist = [];      // the generated music: what is playing; whether it is wanted (starts when decoded)
    this.musicOn = SYNTH_MUSIC || (typeof location !== 'undefined' && /[?&]music=1(&|$)/.test(location.search || ''));
    this.synth = SYNTH_FALLBACK || (typeof location !== 'undefined' && /[?&]synthfb=1(&|$)/.test(location.search || ''));
    // generated clips: manifest, decoded sprites (file -> AudioBuffer), indexes, the playing bed, counters for the checks
    this.man = null; this.bufs = {}; this.shift = {}; this.loadMs = {}; this.vIdx = {}; this.vAny = new Map(); this.sIdx = {}; this.bed = null; this.bedLive = false;
    // (voiceMissed / sfxMissed: calls no clip could serve = what used to go to the synthesis; silent with the switch off)
    this.vxLive = 0; this.sxLive = 0; this.stats = { voiceClips: 0, voiceSynth: 0, voiceMissed: 0, sfxClips: 0, sfxSynth: 0, sfxMissed: 0, ambSynth: 0, loadErrors: 0 };
    this.t0 = now(); this.log = []; this.gate = null; this.decBy = {}; this._retry = []; this._paused = false;
    this._gateFiles = null; this._gateLeft = 0; this._gate = new Promise((r) => { this._gateDone = r; });
    this._whenCtx = new Promise((r) => { this._ctxOk = r; });
    // a safety net for the unlock: a context that is still suspended (created by a swipe, which is not a user activation, or
    // interrupted by the system) is resumed by the next real gesture
    if (typeof window !== 'undefined' && window.addEventListener) {
      const kick = () => { const c = this.ctx; if (c && !this._paused && c.state !== 'running' && c.state !== 'closed') { try { c.resume(); } catch {} } };
      for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, kick, { capture: true, passive: true });
    }
    // random ambience events: k = name, a..b = seconds between firings, t = countdown
    this.ev = [
      { k: 'crackle', a: 0.35, b: 1.5, t: 0.4 }, { k: 'bubble', a: 0.3, b: 1.1, t: 0.6 }, { k: 'plates', a: 2.2, b: 5.5, t: 1.4 },
      { k: 'chop', a: 3.5, b: 8, t: 0.9 }, { k: 'bell', a: 11, b: 24, t: 3.2 }, { k: 'walla', a: 3.2, b: 7.5, t: 2.1 },
      { k: 'steps', a: 5, b: 11, t: 4 }, { k: 'pan', a: 6, b: 13, t: 5 }, { k: 'tick', a: 1, b: 1, t: 0.5 }, { k: 'drip', a: 2.2, b: 4.6, t: 1.3 },
      { k: 'glass', a: 2.6, b: 6.5, t: 1.5 }, { k: 'china', a: 0.9, b: 2.8, t: 0.7 }, { k: 'mando', a: 5, b: 10, t: 2.5 }, { k: 'wallaD', a: 2.5, b: 6, t: 1.8 },
    ];
  }

  // the first tap: the game's AudioContext is created inside the gesture (as always); the clips are usually decoded already
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); this.t0 = now(); this.log.length = 0; this._build(this.ctx); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { this.ready = false; return; }
    this._ctxOk();
    if (this.musicOn) this.renderMusic().then((b) => { this.musicBuf = b; }).catch(() => {});
    this.preload();                                   // (if the boot did not start the clips, they load now, decoded by this context)
    if (this._retry.length) this._retryLoad();
  }
  setPaused(p) { this._paused = p; if (!this.ctx) return; try { if (p) this.ctx.suspend(); else this.ctx.resume(); } catch {} }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.9; if (this.busVX) this.busVX.gain.value = this.muted ? 0 : 0.9; return this.muted; }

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
    this.busVX = this._g(this.muted ? 0 : 0.9); this.busVX.connect(comp);   // generated voices join after the slow-motion low-pass (never muffled)
    this.busB = this._g(0); this.busB.connect(this.master);                  // the generated ambience bed (no reverb send: it is a room already)
    this.busM = this._g(0); this.busM.connect(this.master);
    this.busM2 = this._g(0); this.busM2.connect(this.busM);
    this.busGM = this._g(MUSIC_LVL); this.busGM.connect(this.master);     // the generated music (after the slow-motion low-pass, like all of the room)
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
    const vxr = this._g(0.2); this.busVX.connect(vxr); vxr.connect(this.rev);   // a touch of the tiled room on the generated voices
    this.busS.connect(this.echoIn); this.busV.connect(this.echoIn); this.busVX.connect(this.echoIn); this.echoIn.connect(dl); dl.connect(elp); elp.connect(fb); fb.connect(dl); elp.connect(eo); eo.connect(this.master);
    // shared noise + shaper curve
    const nb = this.noiseBuf = c.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
    this.curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; this.curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }
    // ambience placement
    this.panL = this._pan(-0.6, this.busA); this.panR = this._pan(0.6, this.busA); this.panC = this.busA; this.pans = [this.panL, this.panR, this.panC];
    this.wlp = this._f('lowpass', 1700, 0.5); this.busW = this._g(1); this.busW.connect(this.wlp); this.wlp.connect(this.busA); const wr = this._g(0.8); this.wlp.connect(wr); wr.connect(this.rev);
    if (this.synth) this._synthBeds(c);          // (the synthesised room is not even built with the switch off)
    this.ready = true;
    const sn = SCN[this.sceneName] ? this.sceneName : 'intro';
    this._bedScene(sn);                          // the clips decoded during the boot: the generated room starts with the first tap
    this._applyScene(sn, 0.4);
  }
  _synthBeds(c) {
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
  }

  _applyScene(name, tc = 0.5) {
    const S = SCN[name]; if (!S || !this.ready) return;
    const t = this.ctx.currentTime, k = this.bedLive ? 0 : 1; this.scn = S;      // a generated bed replaces the synthesised beds
    if (this.fanG) {             // (only built with the synthesised fallback on)
      this.fanG.gain.setTargetAtTime(S.fan * FAN * k, t, tc); this.sizG.gain.setTargetAtTime(S.siz * SIZ * k, t, tc);
      this.murG.gain.setTargetAtTime(S.mur * MUR * k, t, tc); this.murLP.frequency.setTargetAtTime(S.mlp, t, tc);
    }
    this.revG.gain.setTargetAtTime(S.rev, t, 0.2); this.echoIn.gain.setTargetAtTime(S.echo, t, 0.2);
    this.busM2.gain.setTargetAtTime(S.hot, t, 0.6);
    this._mix(t, tc);
  }
  _mix(t, tc = 0.12) {
    // (k: how deep the duck is now - 1 under a near line, exactly the old duck; less under a line from far off; 0 none)
    const S = this.scn, k = this._dk, d = k > 0.001, D = (v) => 1 - (1 - v) * k;
    this._dkMix = k;
    this.busA.gain.setTargetAtTime(S.amb * D(0.55), t, d ? 0.06 : Math.max(tc, 0.25));
    if (this.busB) this.busB.gain.setTargetAtTime(this.bedLive ? S.amb * (BED_LVL[this.sceneName] || 1) * D(0.6) * (this._slow ? 0.5 : 1) : 0, t, d ? 0.07 : Math.max(tc, 0.3));
    if (this.busGM) this.busGM.gain.setTargetAtTime(MUSIC_LVL * D(MUSIC_DUCK) * (this._slow ? 0.7 : 1), t, d ? 0.08 : 0.35);
    if (!this.frozen) this.busM.gain.setTargetAtTime(this.musicSrc ? S.mus * D(0.38) : 0, t, d ? 0.06 : Math.max(tc, 0.2));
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
    if (!this.musicOn || !this.ready || !this.musicBuf) return;
    this._stopMusic();
    const c = this.ctx, t = c.currentTime + 0.02;
    const s = this.musicSrc = c.createBufferSource(); s.buffer = this.musicBuf; s.loop = true; s.playbackRate.value = rate; this.rate = rate; s.connect(this.busM); s.start(t);
    if (this.musicBuf2) { const s2 = this.musicSrc2 = c.createBufferSource(); s2.buffer = this.musicBuf2; s2.loop = true; s2.playbackRate.value = rate; s2.connect(this.busM2); s2.start(t); }
    this.busM.gain.cancelScheduledValues(c.currentTime); this._mix(c.currentTime, 0.08);
  }
  _mrate(fn) { if (this.musicSrc) fn(this.musicSrc.playbackRate); if (this.musicSrc2) fn(this.musicSrc2.playbackRate); }
  startMusic() { this.wantMusic = true; this.music(false, 0.15); }      // (a new run: no music until the scream)
  // the generated music: on = start it (now, or the moment it is decoded), off = fade it out over `fade` s. A second start while
  // it plays (the scream again after a rewind) leaves it running. With the self-made tarantella switched on (?music=1) it stays out.
  music(on, fade = on ? 0.8 : 1.2) {
    this._gmWant = !!on && !this.musicOn;
    if (!this.ready) return;
    if (this._gmWant) this._gmStart(fade); else this._gmStop(fade);
  }
  musicPlaying() { return !!this.gm; }
  _gmStart(fade) {
    const info = this.man?.music?.chase, buf = info && this.bufs[info.file];
    if (this.gm || !buf) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain();
    if (info.lead == null) info.lead = Math.max(0, this.shift[info.file] || 0);      // (decoder padding before the loop, as for the beds)
    s.buffer = buf; s.loop = true; s.loopStart = info.lead; s.loopEnd = Math.min(buf.duration, info.lead + info.samples / (this.man.sr || 44100));
    g.gain.value = 0; g.gain.setTargetAtTime(1, t, Math.max(0.02, fade / 3)); s.connect(g); g.connect(this.busGM); s.start(t, info.lead);
    this.gm = { s, g }; this._log('music', 'chase', 'clip (start)');
  }
  _gmStop(fade) {
    const m = this.gm; if (!m) return; this.gm = null;
    const t = this.ctx.currentTime;
    try { m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); if (fade > 0.02) { m.g.gain.setTargetAtTime(0, t, fade / 4); m.s.stop(t + fade * 1.5); } else m.s.stop(t); } catch {}
    this._log('music', 'chase', 'stop (fade ' + fade + ' s)');
  }
  scene(name) {
    if (!this.ready) { this.sceneName = name; return; }
    if (!SCN[name]) return;
    try {
      const t = this.ctx.currentTime; this.sceneName = name;
      if (name === 'intro') { this.frozen = false; this.busM.gain.cancelScheduledValues(t); this.busM.gain.setTargetAtTime(0, t, 0.05); this._stopMusic(); this.music(false, 0.3); }
      else if (name === 'silence') {
        if (this.musicSrc) { const r = this.rate; this._mrate((p) => { p.cancelScheduledValues(t); p.setValueAtTime(r, t); p.exponentialRampToValueAtTime(0.05, t + 0.35); }); this.busM.gain.cancelScheduledValues(t); this.busM.gain.setTargetAtTime(0, t + 0.25, 0.05); }
        this.frozen = true;
      }
      else if (name === 'chase2' || name === 'corridor' || name === 'diningChase') { this.frozen = false; this.base = 1.07; this.scn = SCN[name]; this._playMusic(1.07); }
      else if (name === 'finale') { this.base = 1.07; if (this.frozen) { this.frozen = false; this.scn = SCN[name]; this._playMusic(1.07); } }
      else { this.base = 1; if (this.frozen || !this.musicSrc) { this.frozen = false; this.scn = SCN[name]; this._playMusic(1); } }
      this._bedScene(name);
      this._applyScene(name, name === 'silence' ? 0.12 : 0.5);
      this._log('scene', name, this.bed ? 'clip (bed ' + this.bed.name + ')' : this.synth ? 'synth' : 'silent (bed not decoded)');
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
      const slow = ts < 0.6; if (slow !== this._slow) { this._slow = slow; this.lp.frequency.setTargetAtTime(slow ? 1800 : 18000, t, 0.08); this._mix(t, 0.15); }
      if (this.duckT > 0) this.duckT -= dt;
      // the lines from a distance: each followed as it plays (the speaker and the rat both move); the duck is as deep as the nearest
      // line playing (a near line, duckT, is the full depth)
      let dk = this.duckT > 0 ? 1 : 0;
      if (this._pvx.length) dk = Math.max(dk, this._pvUpdate(t));
      if (Math.abs(dk - this._dk) > 0.03 || (dk === 0) !== (this._dk === 0)) { this._dk = dk; }
      const d = this._dk > 0; if (d !== this._duck || Math.abs(this._dk - this._dkMix) > 0.03) { this._duck = d; this._mix(t); }
      // living ambience: beds drift, random events fire
      const S = this.scn, ev = this.ev;
      // the generated bed is the whole room: no synthesised drift, events or walla (and none at all with the fallback off:
      // until the bed is decoded the room is silent)
      if (this.bedLive || !this.synth) return;
      if ((this.driftT -= dt) <= 0) { this.driftT = rnd(1.5, 3.5); this.sizG.gain.setTargetAtTime(S.siz * SIZ * rnd(0.6, 1.35), t, 0.9); this.murG.gain.setTargetAtTime(S.mur * MUR * rnd(0.75, 1.25), t, 1.2); }
      for (let i = 0; i < ev.length; i++) { const e = ev[i], r = S.ev[e.k]; if (!r) continue; e.t -= dt * r; if (e.t <= 0) { e.t = rnd(e.a, e.b); if (this.live < AMB_CAP) { this.stats.ambSynth++; this._ambEv(e.k); } } }
    } catch {}
  }

  // ------------------------------------------------------------------ generated clips (ElevenLabs sprites, see tools/audio)
  // Loaded once, as early as possible: the boot calls preload() (no AudioContext and no gesture needed: an OfflineAudioContext
  // decodes), the first tap only creates the game's context and plays what is ready. Manifest, then the sprites in priority
  // order (the bed of the current scene, the chef, the sfx, the crew first), DL_SLOTS downloads at a time, each decoded as soon
  // as it arrives (one decode at a time; a slow or hung file never holds up the others). Nothing here throws to the game: a
  // failed fetch / decode leaves that part silent (or to the synthesis, with the switch on).
  // manifest() only fetches the (small) manifest: the boot asks for it first thing, so the sprite downloads can start the moment
  // preload() is called. preload(false) only fetches (the manifest for the tools); preload() also decodes.
  manifest() {
    if (!this._man) {
      this._man = (typeof fetch !== 'function' ? Promise.resolve(null) : fetch('audio/manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)))
        .then((m) => (m && m.files && Array.isArray(m.clips) ? m : null), () => null);
    }
    return this._man;
  }
  preload(decode = true) {
    if (!this._pre) { this._pre = this._fetchAll(); this._pre.catch(() => {}); }
    if (decode && !this._loading) { this._loading = this._loadClips(); this._loading.catch(() => {}); }
    return this._pre;
  }
  // the boot waits on this before the title is playable: true once the opening's sprites (the first GATE_N of the load order)
  // are decoded, false when one failed or the wait ran out (the title comes up anyway; what is not decoded yet is silent)
  whenReady(ms = GATE_MS) {
    const t = now(); this.preload();
    return Promise.race([this._gate, new Promise((r) => setTimeout(() => r(false), ms))]).then((ok) => { this.gate = { ok, waitedMs: Math.round(now() - t), decoded: Object.keys(this.bufs).length }; return ok; });
  }
  gateFrac() { const g = this._gateFiles; return g && g.length ? g.filter((f) => this.bufs[f]).length / g.length : 0; }
  async _fetchAll() {
    const man = await this.manifest(); if (!man) { this._gateDone(false); return null; }
    const files = Object.keys(man.files), cur = man.beds?.[BED_OF[this.sceneName] || 'intro']?.file;
    const pri = [cur, man.beds?.intro?.file, 'voices_chef.mp3', 'sfx.mp3', 'voices_crew.mp3', man.music?.chase?.file, 'voices_hands.mp3', man.beds?.chase?.file].filter((f) => f && files.includes(f));
    const order = [...new Set([...pri, ...files])];
    this._gateFiles = order.slice(0, GATE_N); this._gateLeft = this._gateFiles.length; if (!this._gateLeft) this._gateDone(true);
    // the opening's sprites all at once; the later ones DL_SLOTS at a time in that order, only once the opening's are in (or after
    // REST_MS, should one of those hang), so they never share the line. ?v= = content hash: never a stale cached sprite.
    const dl = new Map(), go = {}, queue = [...order], gate = new Set(this._gateFiles); let busy = 0, gateIn = gate.size, open = !gateIn;
    for (const f of order) { const p = new Promise((res) => { go[f] = res; }); p.catch(() => {}); dl.set(f, p); }
    const get = (f) => { const v = man.files[f].v, p = fetch('audio/' + f + (v ? '?v=' + v : '')).then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }); go[f](p); return p; };
    const pump = () => {
      while (queue.length && (gate.has(queue[0]) || (open && busy < DL_SLOTS))) {
        const f = queue.shift(); busy++;
        const done = () => { busy--; if (gate.has(f) && --gateIn === 0) open = true; pump(); };
        get(f).then(done, done);
      }
    };
    setTimeout(() => { open = true; pump(); }, REST_MS); pump();
    return { man, order, dl };
  }
  async _loadClips() {
    const pre = await this.preload(false); if (!pre) return;
    const { man, order, dl } = pre;
    if (!this.man) { this.man = man; this._index(man); }
    const t0 = this._tLoad = now(); let q = Promise.resolve();
    // each sprite is decoded as soon as its download is in (one decode at a time: bounded memory spikes)
    await Promise.all(order.map((f) => dl.get(f).then(
      (ab) => (q = q.then(() => this._decodeOne(f, ab, man, t0))),
      () => { this.stats.loadErrors++; this._settled(f, false); })));
    await q;
  }
  async _decodeOne(f, ab, man, t0) {
    let buf = null, by = null;
    try {
      const c = await this._decoder(); by = c === this.ctx ? 'context' : 'offline';
      buf = await within(this._decode(ab, c), by === 'offline' ? OFFLINE_MS : DECODE_MS);
    } catch {
      // the early (offline) decoder did not take it: drop it, and fetch this sprite again for the game's own context once that
      // exists (its bytes went to the failed decode); the sprites still queued wait for that context
      if (by === 'offline') { this._oc = null; this._retry.push(f); } else this.stats.loadErrors++;
      if (by === 'offline' && this.ctx) this._retryLoad();
      this._settled(f, false); return;
    }
    this._take(f, buf, man, t0, by);
  }
  // the decoder: the game's context once it exists, before the tap an OfflineAudioContext (AudioBuffers are not tied to the
  // context that decoded them); without one (a very old browser) the decoding waits for the tap
  async _decoder() {
    // (decoded at 32 kHz: these mp3s hold nothing above 16 kHz, and 12 minutes of sound at 44.1 or 48 kHz would take 130 MB of the phone's memory, not 95)
    if (this._oc === undefined) {
      this._oc = null;
      try { const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OAC) this._oc = new OAC(1, 1, 32000); } catch { this._oc = null; }
    }
    if (this._oc) return this._oc;
    if (this.ctx) return this.ctx;
    if (this._gateLeft > 0) { this._gateLeft = 0; this._gateDone(false); }      // (nothing to wait for at the boot)
    await this._whenCtx; return this.ctx;
  }
  _take(f, buf, man, t0, by) {
    this.shift[f] = this._onsetShift(buf, man.files[f]); this.bufs[f] = buf; this.loadMs[f] = Math.round(now() - t0); this.decBy[f] = by;
    const sn = SCN[this.sceneName] ? this.sceneName : 'intro';
    if (this.ready && man.beds?.[BED_OF[sn]]?.file === f) { this._bedScene(sn); this._applyScene(sn, 0.8); }
    if (this.ready && this._gmWant && man.music?.chase?.file === f) this._gmStart(1.5);      // (wanted before it was in: it comes in now)
    this._settled(f, true);
  }
  _settled(f, ok) {
    if (!this._gateFiles || !this._gateFiles.includes(f) || this._gateLeft <= 0) return;
    if (!ok) { this._gateLeft = 0; this._gateDone(false); return; }      // (no point holding the title for a file that failed)
    if (--this._gateLeft === 0) this._gateDone(true);
  }
  async _retryLoad() {
    const files = this._retry.splice(0), man = this.man; if (!man) return;
    for (const f of files) {
      if (this.bufs[f]) continue;
      try {
        const v = man.files[f].v, r = await fetch('audio/' + f + (v ? '?v=' + v : '')); if (!r.ok) throw 0;
        this._take(f, await this._decode(await r.arrayBuffer(), this.ctx), man, this._tLoad || this.t0, 'context (retry)');
      } catch { this.stats.loadErrors++; }
    }
  }
  // this browser's decoder vs the packer's (ffmpeg) on the same file: where the first audible sample lands. A decoder that
  // keeps the mp3 encoder delay plays everything ~25 ms late; the measured difference is added to every slice offset.
  _onsetShift(buf, info) {
    if (!info || typeof info.onset !== 'number') return 0;
    const d = buf.getChannelData(0), n = Math.min(d.length, Math.round(buf.sampleRate * 0.5)); let i = 0;
    while (i < n && Math.abs(d[i]) < 1e-3) i++;
    return i >= n ? 0 : Math.max(-0.05, Math.min(0.1, i / buf.sampleRate - info.onset));
  }
  _decode(ab, c = this.ctx) { return new Promise((res, rej) => { try { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } }); }
  _index(man) {
    for (const c of man.clips) {
      if (c.kind === 'voice') {
        const R = (this.vIdx[c.role] ||= new Map()), k = norm(c.text), sx = FEMALE[c.role] ? 'f' : 'm';
        let L = R.get(k); if (!L) { L = { role: c.role, sit: c.situation, key: k, toks: toks(k), takes: [], i: 0 }; R.set(k, L); }
        L.takes.push(c); if (!this.vAny.has(k + '|' + sx)) this.vAny.set(k + '|' + sx, L);
      } else if (c.kind === 'sfx') (this.sIdx[c.name] ||= { takes: [], i: 0 }).takes.push(c);
    }
    for (const R of Object.values(this.vIdx)) for (const L of R.values()) L.takes.sort((a, b) => a.take - b.take);
  }
  // a role the script uses -> a cast role ('cookA' -> cook, 'waiterB' -> waiter, 'child' -> woman ...)
  _role(who) {
    const w = String(who || ''); if (this.vIdx[w]) return w;
    const base = w.replace(/[A-Z0-9_].*$/, ''); if (this.vIdx[base]) return base;
    const a = ROLE_ALIAS[base] || ROLE_ALIAS[w]; return a && this.vIdx[a] ? a : null;
  }
  // the clip for (role, text): exact line -> a line it starts / ends like -> the same words in another role of the same
  // sex -> the closest line by shared words -> a line of the role's most similar situation. Takes rotate per line.
  _pickVoice(who, text) {
    if (!this.man) return null;
    const role = this._role(who); if (!role) return null;
    const R = this.vIdx[role], q = norm(text); if (!q || !R) return null;
    let L = R.get(q) || null;
    if (!L) for (const v of R.values()) if (v.key.startsWith(q + ' ') || q.startsWith(v.key + ' ')) { L = v; break; }
    if (!L) L = this.vAny.get(q + '|' + (FEMALE[role] ? 'f' : 'm')) || null;
    if (!L) { const qt = toks(q); let best = 0, bl = null; for (const v of R.values()) { const n = v.toks.filter((x) => qt.includes(x)).length, sc = n / Math.max(qt.length, v.toks.length); if (sc > best) { best = sc; bl = v; } } if (best >= 0.5) L = bl; }
    if (!L) {
      const sits = new Map(); for (const v of R.values()) { if (!sits.has(v.sit)) sits.set(v.sit, []); sits.get(v.sit).push(v); }
      const raw = String(text).toLowerCase(); let pref = SIT_DEFAULT; for (const [re, list] of SIT_GUESS) if (re.test(raw)) { pref = list; break; }
      const pool = sits.get(pref.find((s) => sits.has(s)) || sits.keys().next().value) || [];
      L = pool[(R.size * 7 + (this.stats.voiceClips | 0)) % (pool.length || 1)] || null;
    }
    if (!L) return null;
    let takes = L.takes.filter((c) => this.bufs[c.file]); const pv = VOICE_PREF[who];
    if (pv) { const t2 = takes.filter((c) => c.voice === pv); if (t2.length) takes = t2; }
    return takes.length ? takes[L.i++ % takes.length] : null;
  }
  // play one slice of a sprite; returns its length in seconds (0 = not played)
  _play(c, dest, gain, rate = 1, isVoice = false) {
    const buf = this.bufs[c.file]; if (!buf || this.live > CAP) return 0;
    const ctx = this.ctx, t = ctx.currentTime + 0.005, s = ctx.createBufferSource(), g = ctx.createGain();
    // a take whose words come late (a long gasp / laugh first: w0 = first word, from the transcript) starts 0.3 s before
    // the word, so the line lands with its speech bubble; the cut is faded in
    const skip = isVoice && c.w0 > 0.4 ? c.w0 - 0.3 : 0;
    s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(dest);
    if (skip) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); } else g.gain.value = gain;
    const len = c.duration - skip + 0.03;                              // (+30 ms of the 80 ms gap after the clip)
    s.start(t, Math.max(0, c.offset + skip + (this.shift[c.file] || 0) - 0.003), len);
    this.live++; if (isVoice) this.vxLive++; else this.sxLive++;
    s.onended = () => { this.live--; if (isVoice) this.vxLive--; else this.sxLive--; try { g.disconnect(); } catch {} };
    this._last = { s, g, end: t + len / rate };
    return len / rate;
  }
  _sfxClip(name, A, raw) {
    const S = this.sIdx[name]; if (!S || this.sxLive > 24) return false;
    const takes = S.takes.filter((c) => this.bufs[c.file]); if (!takes.length) return false;
    const c = takes[S.i++ % takes.length];
    let rate = 1 + rnd(-0.04, 0.04), g = 0.8 * rnd(0.88, 1.08);
    if (name === 'cheese') { const sc = [0, 2, 4, 7, 9, 12, 14, 16]; rate = Math.pow(2, (sc[Math.floor(A) % sc.length] - 4) / 12); }   // the chime climbs with the count
    else g *= Math.max(0.45, Math.min(1.35, 0.6 + 0.4 * A));
    rate *= 0.82 + 0.18 * Math.min(1, this.ts);                         // slow motion: things land heavier (voices are never pitched)
    if (!(this._play(c, this.busS, g, rate) > 0)) return false;
    if (name === 'hit' && raw === 'flat') this._sfxClip('thud', 1, 1);
    return true;
  }
  // the generated bed for a scene: crossfade to it if it is decoded, else leave the room to the synthesised beds
  _bedScene(name) {
    if (!this.ready) return;
    const want = BED_OF[name], info = want && this.man?.beds?.[want], buf = info && this.bufs[info.file];
    if (buf) { if (!this.bed || this.bed.name !== want) this._setBed(want, info, buf); }
    else if (this.bed) { this._fadeBed(this.bed, 0.6); this.bed = null; }
    this.bedLive = !!this.bed;
  }
  _setBed(name, info, buf, fade = 1.4) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain();
    if (info.lead == null) info.lead = Math.max(0, this.shift[info.file] || 0);      // decoder padding before the loop
    s.buffer = buf; s.loop = true; s.loopStart = info.lead; s.loopEnd = Math.min(buf.duration, info.lead + info.samples / (this.man.sr || 44100));
    g.gain.value = 0; g.gain.setTargetAtTime(1, t, fade / 3); s.connect(g); g.connect(this.busB);
    s.start(t, info.lead + Math.random() * (s.loopEnd - info.lead) * 0.7);      // a random way into the loop
    if (this.bed) this._fadeBed(this.bed, fade);
    this.bed = { name, s, g };
  }
  _fadeBed(b, fade) { const t = this.ctx.currentTime; try { b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, fade / 3); b.s.stop(t + fade * 1.6); } catch {} }
  // for the checks: what is loaded and how many calls were served by clips vs synthesis
  clipInfo() { return { manifest: !!this.man, files: this.man ? Object.keys(this.man.files).length : 0, loaded: Object.keys(this.bufs), loadMs: this.loadMs, decodedBy: this.decBy, gate: this.gate, synthFallback: this.synth, shift: this.shift, clips: this.man ? this.man.clips.length : 0, bed: this.bed ? this.bed.name : null, music: this.gm ? 'playing' : this._gmWant ? 'wanted (not decoded yet)' : 'off', ...this.stats }; }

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
    if (name === MUSIC_CUE) this.music(true);
    const A = typeof a === 'number' && isFinite(a) ? Math.max(0.05, Math.min(3, a)) : 1;
    try { if (this._sfxClip(name, A, a)) { this.stats.sfxClips++; this._log('sfx', name, 'clip'); return; } } catch {}
    this.stats.sfxMissed++;                                    // no clip (yet): silent, unless the synthesised fallback is on
    if (!this.synth) { this._log('sfx', name, this.sIdx[name] ? 'silent (busy / not decoded)' : this.man ? 'silent (not in the bank)' : 'silent (no clips yet)'); return; }
    this.stats.sfxSynth++; this._log('sfx', name, 'synth');
    try { this._sfx(name, A, a); } catch {}
  }
  // for the checks: every voice / sfx / scene call since the tap and how it was served (the first 400)
  _log(k, id, by) { if (this.log.length < 400) this.log.push({ t: Math.round(now() - this.t0), k, id, by }); }
  callLog() { return this.log.slice(); }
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
  /**
   * a line. who: the role (lines.js), text: the words, power: how hard it is shouted (0.4..2).
   * at (optional): WHERE it comes from - a position {x,y,z} (read every frame while the line plays: pass a live vector to follow a
   * moving speaker), a function returning a position or a distance (called every frame), or a fixed distance (a number). The line
   * is then heard from that far from the listener (this.ear: the rat) - see VDIST / vdist(). Without it: a near line, as always.
   */
  voice(who, text, power = 1, at = null) {
    if (!this.ready) return;
    const p = typeof power === 'number' && isFinite(power) ? Math.max(0.4, Math.min(2, power)) : 1;
    const id = who + ': ' + text;
    try { const c = this._pickVoice(who, text); if (c) {
      // one man, one line at a time: a new line from the same speaker cuts the one he is still saying (he interrupts himself)
      const pv = this._vxBy[who]; if (pv && pv.end > this.ctx.currentTime + 0.05) { const t = this.ctx.currentTime; try { pv.g.gain.cancelScheduledValues(t); pv.g.gain.setTargetAtTime(0, t, 0.02); pv.s.stop(t + 0.12); } catch {} if (pv.ch) pv.ch.cut = true; this._log('voice', who + ': ' + pv.text, 'cut by his next line'); }
      if (this.vxLive >= 4) { this._log('voice', id, 'dropped (4 voices busy)'); return; }
      const ch = at != null ? this._pvChain(at) : null;
      const d = this._play(c, ch ? ch.lp : this.busVX, Math.min(1.05, 0.62 + 0.3 * p), 1, true);
      if (d > 0) {
        this._vxBy[who] = { ...this._last, text, ch }; this.stats.voiceClips++; this._log('voice', id, 'clip' + (norm(c.text) === norm(text) ? '' : ' (as "' + c.text + '")'));
        if (ch) { ch.who = who; ch.text = text; ch.t0 = this._last.end - d; ch.end = this._last.end; ch.rec = { who, text, dur: +d.toFixed(2), t0: +ch.t0.toFixed(3), t1: +ch.end.toFixed(3) }; this.vxDist.push(ch.rec); if (this.vxDist.length > 200) this.vxDist.shift(); this._pvx.push(ch); this._pvSet(ch, this.ctx.currentTime, true); this._pvSample(ch, 'start'); }
        else this.duck(Math.min(2.6, d + 0.2));
        return;
      }
      if (ch) this._pvFree(ch);
    } } catch {}
    this.stats.voiceMissed++; this.stats.lastMissed = id + (this.man ? '' : ' (no manifest yet)');     // no clip (yet): silent, unless the fallback is on
    if (!this.synth) { this._log('voice', id, this.man ? 'silent (not decoded / no line)' : 'silent (no clips yet)'); return; }
    this.stats.voiceSynth++; this.stats.lastSynth = id + (this.man ? '' : ' (no manifest yet)'); this._log('voice', id, 'synth');
    try { const d = this._speak(who, text, p, null); if (d > 0) this.duck(Math.min(1.8, d + 0.25)); } catch {}
  }
  // ---- lines from a distance: lp (low-pass) -> dg (distance gain) -> the voice bus, and dg -> wet (more of the room) -> the reverb
  _pvChain(at) {
    const c = this.ctx, lp = c.createBiquadFilter(), dg = c.createGain(), wet = c.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = 20000; dg.gain.value = 1; wet.gain.value = 0;
    lp.connect(dg); dg.connect(this.busVX); dg.connect(wet); wet.connect(this.rev);
    return { lp, dg, wet, at, d: 0, m: null, cut: false };
  }
  _pvFree(ch) { try { ch.lp.disconnect(); ch.dg.disconnect(); ch.wet.disconnect(); } catch {} }
  /** how far the line's source is from the listener now */
  _pvDist(ch) {
    let a = ch.at; if (typeof a === 'function') a = a();
    if (typeof a === 'number') return a;
    let e = this.ear; if (typeof e === 'function') e = e();
    if (!a || !e) return 0;
    return Math.hypot(a.x - e.x, (a.y || 0) - (e.y || 0), a.z - e.z);
  }
  _pvSet(ch, t, now = false) {
    const d = this._pvDist(ch), m = vdist(d); ch.d = d; ch.m = m;
    if (now) { ch.dg.gain.value = m.g; ch.lp.frequency.value = m.fc; ch.wet.gain.value = m.wet; return; }
    ch.dg.gain.setTargetAtTime(m.g, t, 0.05); ch.lp.frequency.setTargetAtTime(m.fc, t, 0.05); ch.wet.gain.setTargetAtTime(m.wet, t, 0.05);
  }
  /** for the checks: what the line is now - its distance, and the gain / cut-off the graph really has (read back from the nodes) */
  _pvSample(ch, k) { ch.rec[k] = { d: +ch.d.toFixed(1), g: +ch.dg.gain.value.toFixed(3), fc: Math.round(ch.lp.frequency.value), dk: +ch.m.dk.toFixed(2), tg: +ch.m.g.toFixed(3), tfc: Math.round(ch.m.fc) }; }
  /** every frame: follow each line from a distance; returns the duck depth they ask for (the nearest one playing) */
  _pvUpdate(t) {
    let dk = 0;
    for (let i = this._pvx.length - 1; i >= 0; i--) {
      const ch = this._pvx[i];
      if (ch.cut || t > ch.end + 0.05) { if (ch.rec.last) ch.rec.end = ch.rec.last; if (ch.cut) ch.rec.cut = true; delete ch.rec.last; this._pvx.splice(i, 1); setTimeout(() => this._pvFree(ch), 400); continue; }
      this._pvSet(ch, t);
      if (!ch.rec.mid && t >= (ch.t0 + ch.end) / 2) this._pvSample(ch, 'mid');
      this._pvSample(ch, 'last');
      dk = Math.max(dk, ch.m.dk);
    }
    return dk;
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
