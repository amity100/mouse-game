// The real people of the game in plain node, without a picture: their real skeletons and the Mover on them, so movement can be measured.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const files = async (url) => { const b = fs.readFileSync(url); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), text: async () => b.toString() }; };
let models = null;      // (CAST_PACK=file: people who are not in the game yet)
export async function loadModels() { if (models) return models; const { Models } = await import('../../src/engine/models.js'), was = globalThis.fetch, m = new Models(); globalThis.fetch = files; try { for (const n of ['models', 'cast']) { const f = (n === 'cast' && process.env.CAST_PACK) || path.join(ROOT, `public/${n}.pack`); if (fs.existsSync(f)) await m.load(f); } } finally { globalThis.fetch = was; } return (models = m); }
export async function loadLibrary(file = path.join(ROOT, 'public/motion.pack')) { const { MotionLibrary } = await import('../../src/world/motionlib.js'); return new MotionLibrary().parse(new Uint8Array(fs.readFileSync(file))); }
/** a person of the cast (src/world/cast.js) on his own in a scene */
export async function person(name = 'cookA') { const m = await loadModels(), { makeCast } = await import('../../src/world/cast.js'), scene = new THREE.Scene(), h = makeCast(m)[name](); scene.add(h.root); scene.updateMatrixWorld(true); h.scene = scene; return h; }
export const CAST = ['chef', 'cookA', 'cookB', 'cookC', 'rosa', 'beppe', 'cookF', 'pastry', 'waiterA', 'waiterK', 'porter', 'cleaner', 'handA', 'handB', 'lady', 'gent', 'nonna', 'elder', 'youth', 'ladyHat', 'manHat', 'uncle', 'baby'];
/** world positions of the bones as they are now */
export function worldOf(h, names) { h.root.updateMatrixWorld(true); const o = {}; for (const n of names) o[n] = new THREE.Vector3().setFromMatrixPosition(h.B[n].matrixWorld); return o; }
export { THREE };
