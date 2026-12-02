// The music track's post-processing (gen.mjs pack): a generated piece -> a seamless stereo loop.
// The loop is cut where the piece sounds the same twice: per 11.6 ms frame a feature vector (12 chroma bins, 6 band energies,
// the onset strength); for every pair (start, end) in range, the similarity of the 3 s before and after each is summed along
// the diagonal; the best pair is refined to the sample by waveform cross-correlation, and the seam gets a short equal-power
// crossfade into the audio just before the start (so playback wraps from the end straight into the start without a click).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import * as D from './dsp.mjs';

const SR = D.SR, HOP = 512, NFFT = 2048;

// any file ffmpeg can read -> [left, right] float32 at 44.1 kHz
export function decodeStereo(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '2', '-ar', String(SR), '-f', 'f32le', 'pipe:1'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error('ffmpeg decode failed: ' + file);
  const all = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length)), n = all.length >> 1;
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = all[2 * i]; R[i] = all[2 * i + 1]; }
  return [L, R];
}
export function encodeStereo([L, R], out, kbps = 128) {
  const n = L.length, all = new Float32Array(2 * n); for (let i = 0; i < n; i++) { all[2 * i] = L[i]; all[2 * i + 1] = R[i]; }
  const tmp = out + '.tmp.f32', tmo = out + '.tmp.mp3'; fs.writeFileSync(tmp, Buffer.from(all.buffer));
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', kbps + 'k', tmo]);
  fs.unlinkSync(tmp); if (r.status !== 0) throw new Error('ffmpeg encode failed: ' + String(r.stderr).slice(0, 300));
  fs.renameSync(tmo, out);
}

function fft(re, im) {          // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
function features(m) {
  const nf = Math.floor((m.length - NFFT) / HOP), F = [], win = new Float32Array(NFFT), re = new Float64Array(NFFT), im = new Float64Array(NFFT);
  for (let i = 0; i < NFFT; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / NFFT);
  const bandEdges = [60, 150, 400, 1000, 2500, 6000, 16000].map((f) => Math.round(f * NFFT / SR));
  let prev = null;
  for (let f = 0; f < nf; f++) {
    const o = f * HOP; for (let i = 0; i < NFFT; i++) { re[i] = m[o + i] * win[i]; im[i] = 0; }
    fft(re, im);
    const mag = new Float32Array(NFFT / 2); for (let k = 1; k < NFFT / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
    const chroma = new Float32Array(12);
    for (let k = Math.round(80 * NFFT / SR); k < Math.round(5000 * NFFT / SR); k++) { const hz = k * SR / NFFT, pc = ((Math.round(12 * Math.log2(hz / 440)) % 12) + 12) % 12; chroma[pc] += mag[k]; }
    const bands = new Float32Array(6); for (let b = 0; b < 6; b++) { let s = 0; for (let k = bandEdges[b]; k < bandEdges[b + 1]; k++) s += mag[k] * mag[k]; bands[b] = Math.log10(1e-6 + s); }
    let onset = 0; if (prev) for (let k = 1; k < NFFT / 2; k++) { const d = Math.log1p(mag[k]) - Math.log1p(prev[k]); if (d > 0) onset += d; }
    prev = mag; F.push({ chroma, bands, onset });
  }
  // normalise each part so they weigh alike: chroma to unit length, bands and onset to z-scores
  const mean = (g) => { const a = new Float32Array(g(F[0]).length); for (const x of F) g(x).forEach((v, i) => (a[i] += v / F.length)); return a; };
  const bm = mean((x) => x.bands), om = F.reduce((a, x) => a + x.onset, 0) / F.length, os = Math.sqrt(F.reduce((a, x) => a + (x.onset - om) ** 2, 0) / F.length) || 1;
  let bs = 0; for (const x of F) x.bands.forEach((v, i) => (bs += (v - bm[i]) ** 2)); bs = Math.sqrt(bs / (F.length * 6)) || 1;
  return F.map((x) => {
    const c = Math.hypot(...x.chroma) || 1, v = new Float32Array(19);
    for (let i = 0; i < 12; i++) v[i] = x.chroma[i] / c;
    for (let i = 0; i < 6; i++) v[12 + i] = 0.35 * (x.bands[i] - bm[i]) / bs;
    v[18] = 0.6 * (x.onset - om) / os;
    const n = Math.hypot(...v) || 1; for (let i = 0; i < 19; i++) v[i] /= n; return v;
  });
}

/** find the loop: start in [s0, s1] s, length in [lmin, lmax] s; returns { start, end } in samples and the score (0..1) */
export function findLoop([L, R], { s0 = 0.3, s1 = 8, lmin = 38, lmax = 54, win = 3 } = {}) {
  const n = L.length, m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = 0.5 * (L[i] + R[i]);
  const F = features(m), fs_ = SR / HOP, K = Math.round(win * fs_), nf = F.length;
  const i0 = Math.max(K, Math.round(s0 * fs_)), i1 = Math.min(nf - K - 1, Math.round(s1 * fs_));
  const dot = (a, b) => { let s = 0; for (let i = 0; i < 19; i++) s += a[i] * b[i]; return s; };
  let best = { score: -1 };
  for (let i = i0; i <= i1; i++) {
    for (let j = i + Math.round(lmin * fs_); j <= Math.min(nf - K - 1, i + Math.round(lmax * fs_)); j++) {
      let s = 0; for (let k = -K; k <= K; k += 2) s += dot(F[i + k], F[j + k]);
      s /= (K + 1); if (s > best.score) best = { score: s, i, j };
    }
  }
  if (!best.i) throw new Error('no loop found (the piece is too short for the asked length)');
  // to the sample: the end that best continues the start (cross-correlation of 40 ms around the seam, +-12 ms)
  const a = best.i * HOP, b0 = best.j * HOP, W = Math.round(0.04 * SR), S = Math.round(0.012 * SR);
  let bb = b0, bc = -Infinity;
  for (let d = -S; d <= S; d++) { let c = 0, ea = 0, eb = 0; for (let t = -W; t < W; t++) { const x = m[a + t], y = m[b0 + d + t]; c += x * y; ea += x * x; eb += y * y; } c /= Math.sqrt(ea * eb) || 1; if (c > bc) { bc = c; bb = b0 + d; } }
  return { start: a, end: bb, score: +best.score.toFixed(3), seamCorr: +bc.toFixed(3) };
}
/** the loop itself: [start, end) with its last xf seconds crossfaded (equal power) into the audio just before the start */
export function cutLoop([L, R], { start, end }, xf = 0.03) {
  const X = Math.min(Math.round(xf * SR), start), N = end - start, out = [new Float32Array(N), new Float32Array(N)];
  [L, R].forEach((x, ch) => { const y = out[ch]; y.set(x.subarray(start, end)); for (let i = 0; i < X; i++) { const u = (i + 0.5) / X; y[N - X + i] = x[end - X + i] * Math.cos(u * Math.PI / 2) + x[start - X + i] * Math.sin(u * Math.PI / 2); } });
  return out;
}
/** loudness (of the mono mix) to target LUFS, both channels limited to ceil dBFS */
export function normaliseStereo([L, R], target, ceilDb = -1.5) {
  const m = new Float32Array(L.length); for (let i = 0; i < m.length; i++) m[i] = 0.5 * (L[i] + R[i]);
  const g = D.undb(target - D.lufs(m)); D.gain(L, g); D.gain(R, g);
  const c = D.undb(ceilDb), pk = Math.max(D.peak(L), D.peak(R)); if (pk > c) { D.gain(L, c / pk); D.gain(R, c / pk); }      // (one gain for both: the image stays)
  return [L, R];
}
