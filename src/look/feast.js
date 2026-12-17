import * as THREE from 'three';
import models from './feast.json' with { type: 'json' };

// The Blender bake stores XYZ in millimetres of a game unit and one colour per face.
const batches = new Map();
export function feastProp(name) {
  if (!batches.has(name)) {
    const [xyz, faces, palette] = models[name];
    const p = [], c = [], colors = palette.map(hex => new THREE.Color('#' + hex));
    for (let i = 0; i < faces.length; i += 4) {
      const tint = colors[faces[i + 3]];
      for (let j = 0; j < 3; ++j) {
        const k = faces[i + j] * 3;
        p.push(xyz[k] / 1000, xyz[k + 1] / 1000, xyz[k + 2] / 1000);
        c.push(tint.r, tint.g, tint.b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: name === 'porcelain' ? 0.27 : 0.64,
      side: THREE.DoubleSide, emissive: name === 'riserva' ? 0x873807 : 0x080408,
    });
    batches.set(name, [geo, mat]);
  }
  const mesh = new THREE.Mesh(...batches.get(name));
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.name = name;
  return mesh;
}
