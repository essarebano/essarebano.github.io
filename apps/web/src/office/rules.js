/**
 * The numbers for points, speed and difficulty. A race keeps the rules it
 * started with, so a replay gives the same result. Raise the version with any
 * change to these numbers, and with any other change in race.js that gives an
 * old seed a different race. Steering, traffic spacing and the rivals' moves
 * still live there. Move them here once cars or modes need their own.
 *
 * Distances count roadside units. A leg is 4.08 of them, shown as 15 km.
 */
export const rules = Object.freeze({
  version: 2,
  // A close pass pays more for each one in a row, up to this many.
  // Keeping a rival from overtaking pays once, and so does a checkpoint.
  points: Object.freeze({
    distance: 100,
    arrival: 100,
    close: 10,
    hold: 50,
    // For every rival that is left behind, and for each coin.
    rival: 100,
    coin: 5,
    checkpoint: 50,
  }),
  // A leg driven in less than this many seconds pays extra for each of them.
  haste: Object.freeze({ seconds: 10, points: 20, most: 120 }),
  // Hearts, and how long nothing can hit Hammy after he loses one.
  lives: Object.freeze({ start: 3, safe: 2.2, speed: 0.5 }),
  medals: Object.freeze([
    Object.freeze({ name: 'Bronze', points: 5000 }),
    Object.freeze({ name: 'Silver', points: 15000 }),
    Object.freeze({ name: 'Gold', points: 30000 }),
  ]),
  streak: Object.freeze({ most: 5, seconds: 5 }),
  // Traffic reaches full pressure after this much distance and arrivals.
  difficulty: Object.freeze({ distance: 1, arrival: 1, full: 36 }),
  // Cruising speed of each gear in km/h, and what full pressure adds.
  gears: Object.freeze([68, 88, 108, 128, 148, 168]),
  rush: 16,
  // Every leg after the first seven adds a little more, up to a limit.
  later: Object.freeze({ legs: 7, rush: 3, most: 36 }),
  // The traffic drives too, at this many km/h. Hammy closes in on it at the
  // difference, but never at less than this share of his own speed.
  traffic: Object.freeze({ speed: 24, least: 0.4 }),
  // With the wheel centered, the car settles into the nearest lane at up to
  // this many lanes a second. Fast bends still push harder than that.
  assist: 0.32,
  boost: Object.freeze({ seconds: 1.6, speed: 1.25 }),
  pothole: Object.freeze({ seconds: 0.75, speed: 0.62 }),
  // What rivals drop on the road slows Hammy as much, but not for as long.
  litter: Object.freeze({ seconds: 0.5 }),
  // Clipping a car costs speed. A second knock while Hammy is still shaken,
  // or hitting one by more than this share of a lane, costs a heart.
  scrape: Object.freeze({ overlap: 0.17, seconds: 2.5, speed: 0.7 }),
  // Nobody drives faster than this through a traffic jam, in km/h.
  jam: Object.freeze({ speed: 84 }),
  // Above this speed, in km/h, the police at a checkpoint give chase.
  checkpoint: Object.freeze({ limit: 100 }),
  // Rows of ordinary traffic before the first rival or event, then between two:
  // at least `rows`, and up to `spread` minus one more.
  encounter: Object.freeze({ first: 2, rows: 2, spread: 3 }),
});
