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
  version: 1,
  points: Object.freeze({ distance: 100, arrival: 100 }),
  // Traffic reaches full pressure after this much distance and arrivals.
  difficulty: Object.freeze({ distance: 1, arrival: 1, full: 36 }),
  // Cruising speed of each gear in km/h, and what full pressure adds.
  gears: Object.freeze([54, 76, 98, 120, 142, 164]),
  rush: 16,
  boost: Object.freeze({ seconds: 1.6, speed: 1.25 }),
  pothole: Object.freeze({ seconds: 0.75, speed: 0.62 }),
  // Where each leg's rival appears, as a share of the leg. The first one
  // waits less, because the race starts without any traffic.
  encounter: Object.freeze({
    first: Object.freeze({ from: 0.2034, spread: 0.1765 }),
    later: Object.freeze({ from: 0.2819, spread: 0.1103 }),
  }),
});
