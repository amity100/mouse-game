// The light plan of every place: how strong and what colour each kind of lamp is, what comes in through the windows, where the sun stands.
// Strengths are radiant intensities: a lamp of strength I lights a white surface at distance d (facing it) with I / (pi d^2).
const LAMP = [1.0, 0.61, 0.31], LANT = [1.0, 0.55, 0.25], FIRE = [1.0, 0.4, 0.11];
export const PLACES = {
  // dusk: the last light comes in cool through the west windows, the copper lamps and the fires of the range are warm; between their pools the room is blue and violet
  kitchen: {
    perTri: /^(small|foliage|cloth|lamps|storeWalls)$/, bounce: 1.1, key: 2, leaf: 0.4, knee: 2.2,
    void: [0.024, 0.032, 0.048],
    sun: { d: [-0.8, 0.55, 0.22], c: [3.4, 3.3, 5.4], a: 0.04, portal: 1 },
    lamps: {
      lamp: { i: 2300, c: LAMP, cone: 0.8 }, lantern: { i: 130, c: LANT }, 'corridor.lantern': { i: 420, c: LANT }, 'storeroom.lantern': { i: 150, c: LANT }, 'storeroom.lamp': { i: 2900, c: LAMP, cone: 0.72 },
      fire: { i: 260, c: FIRE }, embers: { i: 110, c: FIRE }, oven: { i: 1100, c: FIRE }, cauldron: { i: 110, c: FIRE }, room: { i: 900, c: [1, 0.55, 0.25] },
    },
    windows: { west: [[2.0, 1.45, 1.75], [0.85, 1.3, 2.5]], east: [[0.62, 0.68, 1.1], [0.45, 0.78, 1.6]], north: [[0.62, 0.68, 1.1], [0.45, 0.78, 1.6]], store: [[1.65, 1.25, 1.5], [0.7, 1.05, 2.1]] },
    maps: [{ x0: -112, z0: -80, x1: 88, z1: 140, w: 560, h: 616 }, { x0: 28, z0: 138.6, x1: 96, z1: 286, w: 208, h: 448 }],
    grid: { lo: [-109, 1.2, -77], hi: [93, 43, 284], cell: [6, 6, 6] },
  },
};
