"""Real cloth: a garment is laid over the body with more cloth than the body needs, and falls (Blender's cloth solver). The folds are true
folds; the mesh reducer later turns them into planes. Everything here is in game units; the solver works in metres (1 unit = 7 cm)."""
import hashlib, os
import numpy as np
import bpy

U = 0.07


def _mesh(name, V, F):
    me = bpy.data.meshes.new(name); me.from_pydata((np.asarray(V) * U).tolist(), [], np.asarray(F).tolist()); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


def subdivide(V, Q, level=1, extra=None):
    """Catmull-Clark on quads (or triangles). extra: {name: (n, k)} arrays, interpolated the same way (as shape keys would be) -> V, F(quads), extra"""
    out = []
    def run(X):
        ob = _mesh('sub', X / U, Q); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = level; m.boundary_smooth = 'PRESERVE_CORNERS'; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = ob.evaluated_get(dg).to_mesh(); W = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', W); f = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(ob, do_unlink=True); return W.reshape(-1, 3), f
    W, f = run(np.asarray(V, float)); ex = {}
    for k, a in (extra or {}).items():
        a = np.asarray(a, float).reshape(len(V), -1); p = (-a.shape[1]) % 3; a3 = np.concatenate([a, np.zeros((len(a), p))], 1); ex[k] = np.concatenate([run(a3[:, i:i + 3])[0] for i in range(0, a3.shape[1], 3)], 1)[:, :a.shape[1]]
    return W, np.array(f), ex


def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)


def drape(V, F, body, rest=None, pin=None, frames=45, gravity=1.0, stiff=12, bend=2.0, mass=.3, gap=.05, friction=6, selfc=False, shrink=0.0, quality=7, damp=6, press=0.0, moving=None):
    """V, F: the garment as laid on (n,3), any polygons; body: list of (V, F) colliders; rest: the same vertices as the cloth would like to be (longer sleeves,
    wider skirt); pin (n,) 0..1. moving: (n,3) where pinned vertices travel to during the first half. -> the fallen garment (n,3)"""
    key = hashlib.sha1(b''.join(np.ascontiguousarray(np.round(np.asarray(x, float), 4)).tobytes() for x in [V, F, rest if rest is not None else [0], pin if pin is not None else [0], moving if moving is not None else [0], *[y for b in body for y in b], [frames, gravity, stiff, bend, mass, gap, friction, selfc, shrink, quality, damp, press]])).hexdigest()[:20]; cd = os.path.join(os.environ.get('PEOPLE_DATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '.data'), 'cloth'); fn = os.path.join(cd, key + '.npy')
    if os.path.exists(fn): return np.load(fn)
    reset(); sc = bpy.context.scene; sc.gravity = (0, -9.81 * gravity, 0); sc.frame_start = 1; sc.frame_end = frames
    for i, (bv, bf) in enumerate(body):
        o = _mesh(f'body{i}', bv, bf); o.modifiers.new('c', 'COLLISION'); c = o.collision; c.thickness_outer = max(.001, gap * U * .5); c.thickness_inner = .02; c.cloth_friction = friction; c.damping = .4
    ob = _mesh('cloth', V, F); ob.shape_key_add(name='Basis')
    if rest is not None:
        k = ob.shape_key_add(name='rest'); k.data.foreach_set('co', (np.asarray(rest) * U).ravel()); k.value = 0
    if moving is not None:
        k = ob.shape_key_add(name='move'); k.data.foreach_set('co', (np.asarray(moving) * U).ravel()); k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=max(2, frames // 2))
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = damp; s.shear_damping = damp; s.bending_damping = .8; s.air_damping = 1.5; s.shrink_min = shrink
    if rest is not None: s.rest_shape_key = ob.data.shape_keys.key_blocks['rest']
    if press: s.use_pressure = True; s.uniform_pressure_force = press
    if pin is not None:
        g = ob.vertex_groups.new(name='pin')
        for i, w in enumerate(np.asarray(pin)):
            if w > 0: g.add([i], float(w), 'REPLACE')
        s.vertex_group_mass = 'pin'; s.pin_stiffness = 2
    c = m.collision_settings; c.use_collision = bool(body); c.distance_min = max(.001, gap * U * .5); c.collision_quality = 3; c.use_self_collision = selfc; c.self_distance_min = max(.001, gap * U * .5); m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); W = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', W); W = W.reshape(-1, 3) / U
    if not np.isfinite(W).all() or np.abs(W).max() > 200: raise RuntimeError('the cloth flew away')
    os.makedirs(cd, exist_ok=True); np.save(fn, W); return W
