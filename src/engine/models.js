// Loads the sculpted character pack (public/models.pack) and turns its entries into skinned geometry + skeletons.
import * as THREE from 'three';
import { gunzipSync } from 'fflate';
import { Part } from './people.js';

const _c = new THREE.Color();

class Model {
  constructor(name, meta, bytes, base) {
    this.name = name; this.meta = meta; this.mats = meta.mats; this.bonesDef = meta.bones;
    const nv = meta.nv, o = meta.off, at = (i) => base + o[i];
    const q = new Uint16Array(bytes.buffer, bytes.byteOffset + at(0), nv * 3);
    const pos = new Float32Array(nv * 3), mn = meta.bmin, mx = meta.bmax;
    for (let v = 0; v < nv; v++) for (let c = 0; c < 3; c++) pos[v * 3 + c] = mn[c] + (q[v * 3 + c] / 65535) * (mx[c] - mn[c]);
    this.position = new THREE.BufferAttribute(pos, 3);
    this.normal = new THREE.BufferAttribute(new Int8Array(bytes.buffer, bytes.byteOffset + at(1), nv * 3).slice(), 3, true);
    this.matIds = new Uint8Array(bytes.buffer, bytes.byteOffset + at(2), nv * 4).slice();
    this.skinIndex = new THREE.BufferAttribute(new Uint16Array(new Uint8Array(bytes.buffer, bytes.byteOffset + at(3), nv * 4)), 4);
    this.skinWeight = new THREE.BufferAttribute(new Uint8Array(bytes.buffer, bytes.byteOffset + at(4), nv * 4).slice(), 4, true);
    this.misc = new Uint8Array(bytes.buffer, bytes.byteOffset + at(5), nv * 4).slice();
    this.index = new THREE.BufferAttribute(meta.wide ? new Uint32Array(bytes.buffer.slice(bytes.byteOffset + at(6), bytes.byteOffset + at(6) + meta.ni * 4)) : new Uint16Array(bytes.buffer.slice(bytes.byteOffset + at(6), bytes.byteOffset + at(6) + meta.ni * 2)), 1);
    this.flow = meta.flow ? new THREE.BufferAttribute(new Int8Array(bytes.buffer, bytes.byteOffset + at(7), nv * 3).slice(), 3, true) : null;   // which way the fur lies
    this.stand = null; if (meta.stand) { const b = new THREE.InterleavedBuffer(new Int8Array(bytes.buffer, bytes.byteOffset + at(7), nv * 8).slice(), 8); this.stand = [new THREE.InterleavedBufferAttribute(b, 3, 0, true), new THREE.InterleavedBufferAttribute(b, 3, 4, true)]; }          // how far each corner moves when he sits up, and how its normal turns (tools/rat/stand.mjs)
    this.nv = nv; this.furBaked = name.startsWith('mouse');     // the mouse sculpt paints its own fur length
  }
  /**
   * A geometry with final colours baked in. palette: { materialName: { color: 0xrrggbb | [r,g,b], rough, metal, emit, fur, skin } }
   * overrides the sculpt's own materials - this is how one body mesh becomes several differently dressed people.
   */
  geometry(palette = {}, { mirror = false } = {}) {
    const nv = this.nv, mats = this.mats.map((m) => {
      const p = { ...m, ...(palette[m.name] || {}) };
      if (typeof p.color === 'number') _c.set(p.color); else _c.setRGB(p.color[0], p.color[1], p.color[2], THREE.SRGBColorSpace);
      return { r: _c.r, g: _c.g, b: _c.b, rough: p.rough ?? 0.7, metal: p.metal ?? 0, emit: p.emit ?? 0, fur: p.fur ?? 0, skin: p.skin ?? 0 };
    });
    const col = new Float32Array(nv * 3), pbr = new Float32Array(nv * 3), misc = new Uint8Array(nv * 4), id = this.matIds, ms = this.misc;
    for (let v = 0; v < nv; v++) {
      const a = mats[id[v * 4]], b = mats[id[v * 4 + 1]], t = id[v * 4 + 2] / 255, s = 1 - t;
      col[v * 3] = a.r * s + b.r * t; col[v * 3 + 1] = a.g * s + b.g * t; col[v * 3 + 2] = a.b * s + b.b * t;
      pbr[v * 3] = a.rough * s + b.rough * t; pbr[v * 3 + 1] = a.metal * s + b.metal * t; pbr[v * 3 + 2] = a.emit * s + b.emit * t;
      misc[v * 4] = ms[v * 4]; misc[v * 4 + 1] = ms[v * 4 + 1];
      misc[v * 4 + 2] = this.furBaked ? ms[v * 4 + 2] : Math.round(255 * (a.fur * s + b.fur * t));
      misc[v * 4 + 3] = Math.round(255 * (a.skin * s + b.skin * t));
    }
    const g = new THREE.BufferGeometry();
    if (mirror) {
      const p = this.position.array.slice(), n = this.normal.array.slice(), ix = this.index.array.slice();
      for (let v = 0; v < nv; v++) { p[v * 3] = -p[v * 3]; n[v * 3] = -n[v * 3]; }
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    } else { g.setAttribute('position', this.position); g.setAttribute('normal', this.normal); g.setIndex(this.index); }
    if (this.flow && !mirror) g.setAttribute('aFlow', this.flow); if (this.stand && !mirror) { g.setAttribute('aStand', this.stand[0]); g.setAttribute('aStandN', this.stand[1]); }
    g.setAttribute('skinIndex', this.skinIndex); g.setAttribute('skinWeight', this.skinWeight);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));
    g.setAttribute('aMisc', new THREE.BufferAttribute(misc, 4, true));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  /** a fresh skeleton in its rest pose: { list, byName, roots } */
  bones(rename = (n) => n, { mirror = false } = {}) {
    const byName = {}, list = [], roots = [];
    for (const d of this.bonesDef) {
      const b = new THREE.Bone(); b.name = rename(d.name);
      b.position.set(mirror ? -d.pos[0] : d.pos[0], d.pos[1], d.pos[2]);
      b.rotation.set(d.rot[0], mirror ? -d.rot[1] : d.rot[1], mirror ? -d.rot[2] : d.rot[2]);
      b.userData.rest = b.quaternion.clone(); b.userData.restPos = b.position.clone();
      byName[d.name] = b; list.push(b);
      if (d.parent) byName[d.parent].add(b); else roots.push(b);
    }
    return { list, byName, roots };
  }
}

export class Models {
  constructor() { this.models = {}; }
  /** adds the models of a pack to the ones that are here already */
  async load(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('could not load ' + url);
    let bytes;
    if (url.split('?')[0].endsWith('.txt')) {            // some hosts only serve text: the same pack, base64-encoded
      const bin = atob((await res.text()).trim()); bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);      // (a server may already have decompressed it)
    const jl = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
    const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + jl)));
    const base = 4 + jl + ((4 - ((4 + jl) % 4)) % 4);
    for (const [name, m] of Object.entries(meta.models || {})) if (!this.models[name]?.part) this.models[name] = new Model(name, m, bytes, base);
    for (const [name, m] of Object.entries(meta.parts || {})) this.models[name] = new Part(name, m, bytes, base);      // (the people: public/cast.pack. Packs may be loaded in any order)
    return this;
  }
  get(name) { const m = this.models[name]; if (!m) throw new Error('no model ' + name); return m; }
  has(name) { return !!this.models[name]; }
}

/** bind a geometry to bones. `bones` is the ordered list matching the geometry's skin indices. */
export function skinned(geometry, material, bones, { cast = true, receive = true } = {}) {
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.frustumCulled = false;
  return mesh;
}
