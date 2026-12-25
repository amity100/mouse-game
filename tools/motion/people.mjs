// The real people of the game in plain node, without a picture: their real skeletons and the Mover on them, so movement can be measured.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const files = async (url) => { const b = fs.readFileSync(url); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), text: async () => b.toString() }; };
let models = null;
export async function loadModels(file = path.join(ROOT, 'public/models.pack')) { if (models) return models; const { Models } = await import('../../src/engine/models.js'), was = globalThis.fetch; globalThis.fetch = files; try { models = (await new Models().load(file)) || models; } finally { globalThis.fetch = was; } return models; }
export async function loadLibrary(file = path.join(ROOT, 'public/motion.pack')) { const { MotionLibrary } = await import('../../src/world/motionlib.js'); return new MotionLibrary().parse(new Uint8Array(fs.readFileSync(file))); }
/** a person of the cast (src/world/cast.js) on his own in a scene */
export async function person(name = 'cookA') { const m = await loadModels(), { makeCast } = await import('../../src/world/cast.js'), scene = new THREE.Scene(), h = makeCast(m)[name](); scene.add(h.root); scene.updateMatrixWorld(true); h.scene = scene; return h; }
export const CAST = ['chef', 'cookA', 'cookB', 'cookC', 'waiterA', 'handA', 'handB', 'cookE', 'lady', 'nonna', 'gent', 'elder', 'baby'];
/** world positions of the bones as they are now */
export function worldOf(h, names) { h.root.updateMatrixWorld(true); const o = {}; for (const n of names) o[n] = new THREE.Vector3().setFromMatrixPosition(h.B[n].matrixWorld); return o; }
export { THREE };
