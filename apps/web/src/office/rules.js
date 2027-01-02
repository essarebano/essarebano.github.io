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
  version: 3,
  // A close pass pays more for each one in a row, up to `streak.most`.
  // Keeping a rival from overtaking pays once, and so does a checkpoint.
  // `gearPoints` multiplies all of these. For a checkpoint and a sharp bend it
  // is the gear he slows down from, so braking late is worth it.
  points: Object.freeze({
    distance: 100,
    arrival: 100,
    close: 40,
    // For flying over a car from a ramp, on top of the close pass, and over a
    // rival.
    jump: 250,
    flyover: 500,
    hold: 50,
    // For every rival that is left behind, and for each coin.
    rival: 100,
    // For a rival who is left behind with nitro, on top of that, and for a bolt
    // that finds the tank full.
    dust: 200,
    full: 50,
    coin: 10,
    checkpoint: 300,
    bend: 300,
    // For letting go of a drift with blue, gold and pink sparks.
    drift: Object.freeze([20, 50, 100]),
  }),
  // What each gear multiplies points by, once the car has reached its speed.
  gearPoints: Object.freeze([1, 1.3, 1.6, 2, 2.4, 2.8]),
  // A leg driven in less than this many seconds pays extra for each of them.
  haste: Object.freeze({ seconds: 10, points: 20, most: 120 }),
  // Hearts, and how long nothing can hit Hammy after he loses one. The road
  // brings one back every so many rows, half as often on the second lap and not
  // at all after that.
  lives: Object.freeze({ start: 3, safe: 2.2, speed: 0.5, rows: 36, laps: 2 }),
  medals: Object.freeze([
    Object.freeze({ name: 'Bronze', points: 15000 }),
    Object.freeze({ name: 'Silver', points: 50000 }),
    Object.freeze({ name: 'Gold', points: 100000 }),
  ]),
  streak: Object.freeze({ most: 8, seconds: 5 }),
  // Traffic reaches full pressure after this much distance and arrivals.
  difficulty: Object.freeze({ distance: 1, arrival: 1, full: 36 }),
  // Cruising speed of each gear in km/h, and what full pressure adds.
  gears: Object.freeze([80, 98, 116, 134, 151, 168]),
  rush: 16,
  // Every leg after the first seven adds a little more, up to a limit. Sixth
  // gear never goes faster than `top`, and each one below it stops `spread`
  // earlier, so that a gear always makes a difference. After the leg `end`, all of them go `faster` with each leg, until nobody can keep up.
  later: Object.freeze({
    legs: 7,
    rush: 6,
    most: 120,
    top: 240,
    spread: 12,
    end: 40,
    faster: 3,
  }),
  // The traffic drives too, at this many km/h. Hammy closes in on it at the
  // difference, but never at less than this share of his own speed.
  traffic: Object.freeze({ speed: 24, least: 0.4 }),
  // With the wheel centered, the car settles into the nearest lane at up to
  // this many lanes a second. Fast bends still push harder than that.
  assist: 0.32,
  // A longer turn of the wheel is a change of lanes, however long the key was
  // down. Once it has moved Hammy `least` of a lane, letting go takes him into
  // the next lane, and from `far` on into the one after it. He gets there
  // within `seconds`, at `most` lanes a second. Shorter ones leave him where he
  // is, for close passes.
  lane: Object.freeze({
    least: 0.28,
    far: 1.6,
    pull: 10,
    most: 3.2,
    seconds: 0.45,
  }),
  // One charge of nitro, and what it multiplies points by.
  boost: Object.freeze({ seconds: 1.6, speed: 1.25, worth: 1.5 }),
  // The tank holds three charges of 100. A bolt brings a whole one, and brave
  // driving the rest: a close pass, a jump over a car, and the slipstream of a
  // car ahead for each unit of road that Hammy gains on it.
  tank: Object.freeze({
    most: 300,
    start: 100,
    charge: 100,
    close: 20,
    jump: 50,
    tow: 60,
    drift: Object.freeze([10, 20, 35]),
  }),
  // With the handbrake on, the tail slides out in any bend at least as tight as
  // `start`. The heat of the tires grows with the road and with how tight it is, and the
  // sparks change color at each of `heat`. Once the bend is no tighter than
  // `end`, Hammy has `grace` seconds to let go, or the tires lose their grip and
  // he goes on at this `slip` of his speed.
  // At a `pull` of 2 a drift takes Hammy in as hard as the bend would push him
  // out, and at 1 he keeps his line. The wheel does less by the share `heavy`.
  drift: Object.freeze({
    least: 0.3,
    start: 0.2,
    end: 0.1,
    heat: Object.freeze([0.3, 0.6, 1]),
    grace: 0.35,
    slip: 0.8,
    pull: 2,
    heavy: 0.4,
  }),
  pothole: Object.freeze({ seconds: 0.75, speed: 0.62 }),
  // What rivals drop on the road slows Hammy as much, but not for as long.
  litter: Object.freeze({ seconds: 0.5 }),
  // Clipping a car costs speed. A second knock while Hammy is still shaken,
  // or hitting one by more than this share of a lane, costs a heart.
  scrape: Object.freeze({ overlap: 0.17, seconds: 2.5, speed: 0.7 }),
  // Nobody drives faster than this through a traffic jam, in km/h.
  jam: Object.freeze({ speed: 84 }),
  // Above the limit the police at a checkpoint give chase. This gear always
  // stays below it by this much, in km/h. It is the gear for a bend too.
  checkpoint: Object.freeze({ gear: 3, spare: 8 }),
  // One sharp bend every so many legs pays whoever takes it in this gear or a
  // lower one.
  bends: Object.freeze({ every: 2, gear: 3 }),
  // Rows of ordinary traffic before the first rival or event, then between two:
  // at least `rows`, and up to `spread` minus one more. Each lap takes one of
  // the `rows` away. From the lap `crowded`, a fight follows every row and no
  // row leaves two lanes open.
  encounter: Object.freeze({ first: 1, rows: 2, spread: 3, crowded: 3 }),
  // Seconds from the red stripe until a rival starts its last move, so that
  // there is always time to see it and to leave.
  warning: 0.4,
});
