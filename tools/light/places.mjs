// The light plan of every place: how strong and what colour each kind of lamp is, what comes in through the windows, where the sun stands.
// Strengths are radiant intensities: a lamp of strength I lights a white surface at distance d (facing it) with I / (pi d^2).
const LAMP = [1.0, 0.61, 0.31], LANT = [1.0, 0.55, 0.25], FIRE = [1.0, 0.4, 0.11];
export const PLACES = {
  // dusk: the last light comes in cool through the west windows, the copper lamps and the fires of the range are warm; between their pools the room is blue and violet
  kitchen: {
    perTri: /^(small\d?|foliage\d?|cloth|lamps|storeWalls)$/, bounce: 1.1, key: 2, leaf: 0.4, knee: 2.2,
    void: [0.024, 0.032, 0.048], fill: [0.046, 0.036, 0.086, 15],
    sun: { d: [-0.9, 0.37, 0.05], c: [9.5, 5.6, 2.5], a: 0.03, portal: 1 },          // (the golden hour: it stands low before the west windows, and there is a window at the end of every aisle)
    lamps: {
      lamp: { i: 3300, c: LAMP, cone: 0.87 }, lantern: { i: 130, c: LANT }, 'corridor.lantern': { i: 460, c: LANT }, 'storeroom.lantern': { i: 520, c: LANT }, 'storeroom.spill': { i: 820, c: [1, 0.62, 0.35] }, 'storeroom.lamp': { i: 5400, c: LAMP, cone: 0.72 },
      fire: { i: 260, c: FIRE }, embers: { i: 200, c: FIRE }, oven: { i: 2000, c: FIRE }, cauldron: { i: 150, c: FIRE }, room: { i: 900, c: [1, 0.55, 0.25] }, bay: { i: 17, c: [1, 0.68, 0.46] },          // (bay: what falls into an open cupboard: the plates in it are seen)
     
    },
    windows: { west: [[2.6, 1.7, 1.35], [0.9, 1.3, 2.4]], east: [[0.62, 0.68, 1.1], [0.45, 0.78, 1.6]], cwest: [[2.6, 1.8, 2.1], [1.1, 1.6, 3.0]], ceast: [[1.1, 1.2, 2.2], [0.8, 1.3, 3.0]], north: [[0.62, 0.68, 1.1], [0.45, 0.78, 1.6]], store: [[4.4, 4.0, 6.6], [2.6, 4.2, 9.4]] },
    maps: [{ x0: -112, z0: -80, x1: 88, z1: 140, w: 560, h: 616 }, { x0: 28, z0: 138.6, x1: 96, z1: 286, w: 208, h: 448 }],
    grid: { lo: [-109, 1.2, -77], hi: [93, 43, 284], cell: [6, 6, 6] },
  },
  // the hall: candles by the hundred, the blue hour in the windows, moonlight slanting in through the high ones; outside the door the alley under its lantern
  dining: {
    perTri: /^(d2small|d2foliage|d2cloth|d2sill)$/, bounce: 1.1, key: 1, leaf: 0.4, knee: 2.0,
    void: [0.016, 0.022, 0.05], fill: [0.030, 0.026, 0.066, 18],
    sun: { d: [-0.8, 0.55, 0.22], c: [1.5, 2.0, 4.6], a: 0.03, portal: 1 },
    lamps: { chandelier: { i: 380, c: [1.0, 0.57, 0.25] }, lantern: { i: 390, c: [1.0, 0.53, 0.2] }, candle: { i: 270, c: [1.0, 0.56, 0.24] }, under: { i: 42, c: [1.0, 0.5, 0.3] }, fairy: { i: 34, c: [1.0, 0.58, 0.26] }, street: { i: 1500, c: [1.0, 0.58, 0.27] }, swin: { i: 800, c: [1.0, 0.62, 0.3] } },
    windows: { east: [[0.85, 1.1, 2.7], [1.0, 0.9, 1.9]], high: [[0.8, 1.1, 2.7], [0.9, 1.05, 2.3]] },
    maps: [{ x0: -52, z0: 286, x1: 92, z1: 640, w: 400, h: 984 }],
    grid: { lo: [-46, 1.2, 292], hi: [86, 57, 636], cell: [7, 7, 7] },
  },
  // the alley at night: the moon over the roofs, blue in the gap between the houses; every lantern and lit window a warm island down on the wet stones
  alley: {
    perTri: /^(alSmall|alFoliage|alCloth|alKerb|alCable|alTarp|alSign)$/, bounce: 1.1, key: 2, leaf: 0.4, knee: 2.0,
    void: [0.05, 0.075, 0.2], fill: [0.022, 0.026, 0.07, 18],
    sun: { d: [-0.22, 0.62, 0.75], c: [0.9, 1.25, 2.9], a: 0.02, portal: 0 },
    lamps: { lantern: { i: 1500, c: [1.0, 0.58, 0.27] }, pendant: { i: 1400, c: [1.0, 0.6, 0.3], cone: 0.2 }, door: { i: 900, c: [1.0, 0.55, 0.25] }, window: { i: 520, c: [1.0, 0.62, 0.3] }, work: { i: 1500, c: [1.0, 0.78, 0.52] }, bulb: { i: 60, c: [1.0, 0.62, 0.3] } },
    windows: {},
    maps: [{ x0: 1362, z0: -205, x1: 1437, z1: 322, w: 190, h: 1320 }, { x0: 1434, z0: 45, x1: 1501, z1: 195, y: 135, w: 160, h: 360 }, { x0: 1363, z0: 218, x1: 1501, z1: 263, y: 126, w: 340, h: 112 }],
    grid: { lo: [1364, 1.2, -94], hi: [1500, 162, 266], cell: [9, 9, 9] },
  },
};
