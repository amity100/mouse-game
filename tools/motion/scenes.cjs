// Little scenes for the filming tool: how the Mover behaves between and around the clips. Each runs in the page: (M, options) => { dur, update(t, dt), cam(t) }.
// A scene may use o.body, o.style, o.v (speed), o.time ... (item options after the colon).
module.exports = {
  /** stands, walks to a point (o.x, o.z), stops there facing o.face degrees, in o.time seconds or at o.v units / s */
  walkto: (M, o) => {
    const m = M.spawn(o.body || 'cookA', 0, 0, o.deg || 0, { rest: o.rest || 'idle_a', seed: o.seed || 3 }), X = o.x ?? 0, Z = o.z ?? 36; m.play(o.rest || 'idle_a', { fade: 0, at: 1 }); let on = false; const flag = M.prop(0.6, 0xffcc22, X, 0.6, Z); void flag; Object.assign(M.cam, { yaw: 90, dist: 74, ...(o.wide ? { x: X / 2, z: Z / 2, dist: 95 } : {}) });
    return { dur: o.dur || (o.time ? o.time + 1.4 : 4.6), update(t) { if (!on && t > 0.5) { on = true; m.walkTo(M.X0 + X, M.Z0 + Z, { style: o.style, speed: o.v, time: o.time, face: o.face === undefined ? null : o.face * Math.PI / 180 }); } } };
  },
  /** round two corners */
  corner: (M, o) => { const m = M.spawn(o.body || 'cookA', 0, 0, 0, { rest: 'idle_a', seed: 3 }); m.play('idle_a', { fade: 0, at: 1 }); let on = false; Object.assign(M.cam, { x: 10, z: 14, yaw: 60, pitch: 30, dist: 90 }); return { dur: 6, update(t) { if (!on && t > 0.4) { on = true; m.walkAlong([[M.X0, M.Z0 + 22], [M.X0 + 20, M.Z0 + 22], [M.X0 + 20, M.Z0]], { style: o.style, speed: o.v, time: o.time }); } } }; },
  /** turns on the spot to o.deg */
  turn: (M, o) => { const m = M.spawn(o.body || 'cookA', 0, 0, 0, { rest: 'idle_a', seed: 3 }); m.play('idle_a', { fade: 0, at: 1 }); let on = false; Object.assign(M.cam, { x: 0, z: 0, yaw: 30, pitch: 14, dist: 62 }); return { dur: 1.9, update(t) { if (!on && t > 0.3) { on = true; m.turnTo((o.to2 ?? 120) * Math.PI / 180); } } }; },
};
Object.assign(module.exports, {
  /** a blow at a point: o.clip, target o.tx, o.ty, o.tz (moving by o.vx, o.vz per second), in o.time seconds */
  hit: (M, o) => {
    const m = M.spawn(o.body || 'cookA', 0, 0, 0, { rest: o.rest || 'idle_a', seed: 3 }), T = M.prop(0.45, 0xffcc22, o.tx ?? 1, o.ty ?? 0.5, o.tz ?? 7).position; m.play(o.rest || 'idle_a', { fade: 0, at: 1 }); let b = null; const time = o.time ?? 1; Object.assign(M.cam, { x: 0, z: 3, yaw: 60, pitch: 10, dist: 66 });
    if (o.stick) { const s = M.prop([0.5, o.stick, 0.5], 0x9a6a3a); M.scene?.remove(s); s.parent.remove(s); s.position.set(0, -1.2, 0.9); s.rotation.x = -Math.PI / 2; const g = new M.THREE.Group(); g.add(s); s.position.set(0, -1.3, o.stick * 0.42); m.h.B[o.left ? 'handL' : 'handR'].add(g); m.shape(o.left ? 'L' : 'R', 'grip'); }
    return { dur: time + 1.9, update(t, dt) { if (!b && t > 0.4) b = m.hit(o.clip || 'smash_a', { target: T, time, tool: o.stick ? { tip: [0, -1.3, o.stick * 0.92] } : undefined, side: o.left ? 'L' : undefined }); T.x += (o.vx || 0) * dt; T.z += (o.vz || 0) * dt; } };
  },
});
Object.assign(module.exports, {
  /** two men quarrel face to face (o.gap apart), at o.at seconds both see something on the floor between them and dive for it: their heads bump */
  bump: (M, o) => {
    const gap = o.gap || 19, bodies = String(o.body || 'handA+handC').split('+'), A = M.spawn(bodies[0], 0, 0, 90, { rest: 'idle_a', seed: 3 }), B = M.spawn(bodies[1] || 'handC', 0, 0, -90, { rest: 'idle_hips', seed: 5 }); A.place(M.X0 - gap / 2, M.Z0, Math.PI / 2); B.place(M.X0 + gap / 2, M.Z0, -Math.PI / 2); A.play('argue_a1', { fade: 0, at: o.start ?? 1 }); B.play('argue_b1', { fade: 0, at: o.start ?? 1 });
    const T = M.prop(0.5, 0xffcc22, 0, 12, 0).position; let on = false; Object.assign(M.cam, { x: 0, z: 0, yaw: 15, pitch: 6, dist: 74 }); const at = o.at ?? 0.8, tt = o.tt ?? 0.55;
    return { dur: at + tt + 2.4, update(t) { if (!on && t > at) { on = true; A.hit('bump_a', { target: T, time: tt }); B.hit('bump_b', { target: T, time: tt }); } } };
  },
});
