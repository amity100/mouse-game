// HIS FACE: seven expressions as sets of a few channels of the pose. A state wears one of them (wear), a scene can put another one on top
// (mouse.face('cheeky')). eye 1 = open, 1.5 = as wide as they go; brow + = angry, - = worried; pupil + = big, - = pinpricks.
export const FACE_KEYS = ['eye', 'squint', 'lidL', 'lidR', 'pupil', 'brow', 'browA', 'mouth', 'smile', 'pad', 'cheek', 'tongue', 'nose', 'whis', 'earB', 'earS', 'earL', 'earR'];
const f = (o) => { const r = {}; for (const k of FACE_KEYS) r[k] = o[k] ?? (k === 'eye' ? 1 : 0); return r; };
export const FACES = {
  calm: f({ smile: 0.2, eye: 1.16, browA: 0.15, pupil: 0.12 }),
  brave: f({ brow: 0.62, browA: -0.25, eye: 0.98, squint: 0.3, pupil: -0.05, earB: -0.12, smile: 0.2, pad: 0.25, whis: 0.35 }),
  scared: f({ brow: -0.95, browA: 0.75, eye: 1.5, pupil: -0.55, earB: 0.55, earS: 0.35, mouth: 0.3, smile: -0.5, whis: -0.6 }),
  awe: f({ brow: -0.4, browA: 1, eye: 1.42, pupil: 0.65, mouth: 0.4, earB: -0.32, smile: 0.35, whis: 0.7 }),
  cheeky: f({ brow: 0.25, browA: 0.25, eye: 0.98, squint: 0.55, lidR: 0.45, smile: 1, mouth: 0.14, earB: -0.1, earR: 0.35, pupil: 0.1, cheek: 0.35, whis: 0.4 }),
  strain: f({ brow: 0.75, eye: 0.62, squint: 0.75, mouth: 0.2, pad: 0.85, smile: -0.2, earB: 0.75, cheek: 0.3, whis: -0.3 }),
  relief: f({ brow: -0.6, browA: 0.35, eye: 0.42, mouth: 0.34, smile: 0.7, earB: 0.2, earS: 0.45, tongue: 0.45, whis: -0.1 }),
  ouch: f({ brow: -0.5, browA: -0.2, eye: 0.0, squint: 1, mouth: 0.55, pad: 0.8, smile: -0.6, earB: 0.85, earS: 0.4, cheek: 0.2, whis: -0.5 }),
};
/** puts a face on a pose; k: how far (0..1) */
export function wear(p, name, k = 1) { const F = FACES[name]; if (F) for (let i = 0; i < FACE_KEYS.length; i++) { const q = FACE_KEYS[i]; p[q] += (F[q] - p[q]) * k; } return p; }
