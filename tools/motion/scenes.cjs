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
