// The floor plan of the restaurant, shared by the set builder and the game script.
// x = east, z = south, y = up. 1 unit = 7 cm.
export const L = {
  room: { x0: -112, x1: 88, z0: -80, z1: 24, h: 44 },
  hot: { x0: -62, x1: 72, z0: -80, z1: -68, top: 13 },        // the stove line on the north wall
  A: { x0: -52, x1: 62, z0: -51, z1: -34, top: 13 },           // long steel prep table
  B: { x0: -55, x1: 50, z0: -16, z1: -3, top: 13 },            // marble pasta counter
  pass: { x0: -100, x1: 40, z0: 14, z1: 24, top: 13 },         // service pass with heat lamps
  door: { x0: 55, x1: 69, h: 30 },                             // opening in the south wall
  corr: { x0: 49, x1: 75, z0: 24, z1: 138, h: 36 },            // back corridor to the dining room
  // The bakehouse shares the kitchen's north wall. Door centres are also
  // the centre lines for the two crossings of that wall.
  bakery: { x0: -101, x1: 92, z0: -131, aisle: -109, rangeOffset: 7.8, cookOffset: 5.15, sauceX: -21.4, fryX: 17.2, entry: -79, exit: 69.7, doorHalf: 7.7, ceiling: 39 },
  aisleN: -59.5, tableZ: -42.5, aisleS: -25, aisleP: 5.5, corrX: 62,
  start: { x: -99, z: -59.5 },
  chef: { x: 67.2, z: -42.5 },
  lane: 1.75,                                                    // distance between the three lanes
};
