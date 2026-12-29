// A packed file, as bytes. Some hosts only serve text: there it comes as base64 (.txt). Unpacked by the browser itself wherever it can - natively and off the main thread: done by hand,
// twenty megabytes cost a phone more than a second of standing still.
import { gunzipSync } from 'fflate';

const plain = (s) => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b;
};
export async function fetchBytes(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('could not load ' + url);
  const b = url.split('?')[0].endsWith('.txt') ? plain((await res.text()).trim()) : new Uint8Array(await res.arrayBuffer());
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;      // (a server may already have decompressed it)
  if (typeof DecompressionStream === 'function') { try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { /* by hand, then */ } }
  return gunzipSync(b);
}
