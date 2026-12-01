// Small offline DSP kit for the audio tools: ffmpeg decode / encode, BS.1770 loudness, trim, limiter, fades.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

export const SR = 44100;
export const db = (v) => 20 * Math.log10(Math.max(1e-12, v));
export const undb = (d) => Math.pow(10, d / 20);

// any file ffmpeg can read -> mono float32 at 44.1 kHz
export function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1'], { maxBuffer: 1 << 29 });
  if (r.status !== 0) throw new Error('ffmpeg decode failed: ' + file + ' ' + String(r.stderr).slice(0, 300));
  const b = r.stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
// mono float32 -> mp3 (atomic: written next to the target, then renamed)
export function encodeMp3(x, out, kbps = 64) {
  const tmp = out + '.tmp.f32', tmo = out + '.tmp.mp3';
  fs.writeFileSync(tmp, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', kbps + 'k', '-ac', '1', tmo]);
  fs.unlinkSync(tmp);
  if (r.status !== 0) throw new Error('ffmpeg encode failed: ' + String(r.stderr).slice(0, 300));
  fs.renameSync(tmo, out);
}
export function probeDur(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  const d = parseFloat(String(r.stdout)); return r.status === 0 && isFinite(d) ? d : 0;
}

// ---- BS.1770-4 integrated loudness (mono), K-weighting computed for the sample rate
function biquad(x, b0, b1, b2, a1, a2) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  return y;
}
export function kweight(x, sr = SR) {
  let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
  let K = Math.tan(Math.PI * f0 / sr); const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const y = biquad(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr); a0 = 1 + K / Q + K * K;
  return biquad(y, 1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
}
export function lufs(x, sr = SR) {
  if (!x.length) return -70;
  const k = kweight(x, sr), N = Math.round(0.4 * sr), step = Math.round(0.1 * sr), z = [];
  if (k.length <= N) { let s = 0; for (let i = 0; i < k.length; i++) s += k[i] * k[i]; z.push(s / k.length); }
  else for (let i = 0; i + N <= k.length; i += step) { let s = 0; for (let j = i; j < i + N; j++) s += k[j] * k[j]; z.push(s / N); }
  const L = (m) => -0.691 + 10 * Math.log10(Math.max(1e-12, m));
  const g1 = z.filter((m) => L(m) > -70); if (!g1.length) return -70;
  const rel = L(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
  const g2 = g1.filter((m) => L(m) > rel); return L(g2.reduce((a, b) => a + b, 0) / g2.length);
}
export function peak(x) { let p = 0; for (let i = 0; i < x.length; i++) { const v = x[i] < 0 ? -x[i] : x[i]; if (v > p) p = v; } return p; }

// 5 ms RMS envelope (dB) -> first / last window above (peak - rel) dB, never below floor dBFS
export function activeSpan(x, relDb = 42, floorDb = -60) {
  const W = Math.round(0.005 * SR), n = Math.floor(x.length / W), env = new Float32Array(n);
  let pk = -200;
  for (let w = 0; w < n; w++) { let s = 0; for (let i = w * W; i < (w + 1) * W; i++) s += x[i] * x[i]; env[w] = db(Math.sqrt(s / W)); if (env[w] > pk) pk = env[w]; }
  const thr = Math.max(pk - relDb, floorDb);
  // runs of windows above the threshold, merged across gaps < 150 ms; an isolated blip (< 40 ms, e.g. a click at the
  // very end of a generated file) is not "sound" when a longer run exists
  const runs = []; let i = 0;
  while (i < n) { if (env[i] < thr) { i++; continue; } let j = i; while (j < n && env[j] >= thr) j++; const r = runs[runs.length - 1]; if (r && i - r[1] < 30) r[1] = j; else runs.push([i, j]); i = j; }
  if (!runs.length) return [0, x.length];
  const long = runs.filter((r) => r[1] - r[0] >= 8), keep = long.length ? long : runs;
  return [keep[0][0] * W, Math.min(x.length, keep[keep.length - 1][1] * W)];
}
export function trim(x, { rel = 42, floor = -60, pre = 0.015, post = 0.04 } = {}) {
  const [a, b] = activeSpan(x, rel, floor);
  return x.slice(Math.max(0, a - Math.round(pre * SR)), Math.min(x.length, b + Math.round(post * SR)));
}
export function fades(x, fin = 0.004, fout = 0.025) {
  const a = Math.min(x.length >> 1, Math.round(fin * SR)), b = Math.min(x.length >> 1, Math.round(fout * SR));
  for (let i = 0; i < a; i++) x[i] *= i / a;
  for (let i = 0; i < b; i++) x[x.length - 1 - i] *= i / b;
  return x;
}
// look-ahead peak limiter: gain never lets |x| exceed ceil; smooth attack over the look-ahead, 80 ms release
export function limit(x, ceil) {
  if (peak(x) <= ceil) return x;
  const n = x.length, L = Math.round(0.004 * SR), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); r[i] = v > ceil ? ceil / v : 1; }
  const m = new Float32Array(n);                                  // windowed min over [i-L, i+L]
  for (let i = 0; i < n; i++) { let v = 1; for (let j = Math.max(0, i - L); j <= Math.min(n - 1, i + L); j++) if (r[j] < v) v = r[j]; m[i] = v; }
  const g = new Float32Array(n); let acc = 0;                    // centred moving average of the min (<= r at every peak)
  const W = 2 * L + 1, pad = (j) => (j < 0 || j >= n ? 1 : m[j]);
  for (let j = -L; j <= L; j++) acc += pad(j);
  for (let i = 0; i < n; i++) { g[i] = Math.min(m[i], acc / W); acc += pad(i + L + 1) - pad(i - L); }
  const rel = 1 - Math.exp(-1 / (0.08 * SR)); let s = 1;
  for (let i = 0; i < n; i++) { s = Math.min(g[i], s + (1 - s) * rel); x[i] *= s; }
  for (let i = 0; i < n; i++) { if (x[i] > ceil) x[i] = ceil; else if (x[i] < -ceil) x[i] = -ceil; }
  return x;
}
export function gain(x, g) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
// loudness-normalise to target LUFS, then limit peaks to ceil dBFS
export function normalise(x, target, ceilDb = -1.6) {
  const L = lufs(x); gain(x, undb(target - L)); limit(x, undb(ceilDb)); return x;
}
// make a seamless loop: the last `xf` seconds are crossfaded (equal power) into the start
export function loopify(x, xf = 2) {
  const X = Math.min(Math.round(xf * SR), x.length >> 2), N = x.length - X, y = x.slice(0, N);
  for (let i = 0; i < X; i++) { const u = (i + 0.5) / X; y[i] = x[i] * Math.sin(u * Math.PI / 2) + x[N + i] * Math.cos(u * Math.PI / 2); }
  return y;
}
// a 1st-order high-pass (rumble / DC)
export function highpass(x, f = 40) {
  const a = Math.exp(-2 * Math.PI * f / SR); let px = 0, py = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = a * (py + v - px); px = v; py = o; x[i] = o; }
  return x;
}
