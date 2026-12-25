// the hero outside a browser: the packs from disk, no picture (for tools/rat/check.mjs)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Models } from '../../src/engine/models.js';
const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
export async function loadModels(rat = path.join(PUB, 'rat.pack')) {
  const old = globalThis.fetch; globalThis.fetch = async (f) => ({ ok: fs.existsSync(f), arrayBuffer: async () => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } });
  try { const m = new Models(); await m.load(path.join(PUB, 'models.pack')); await m.load(rat); return m; } finally { globalThis.fetch = old; }
}
