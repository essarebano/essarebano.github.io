import { rules as current } from './rules.js';

// The racing game, apart from drawing and input. Distances run from 0 at the
// player's bumper to 1 at the horizon.
//
// A race is plain data that moves in equal ticks. The same seed and the same
// steering angle and gear at every tick always give the same race, on any
// display and in any browser. To keep it so, use no clock, no Math.random and
// none of the functions that browsers may round differently, such as Math.sin.
export const ticksPerSecond = 120;
export const tick = 1 / ticksPerSecond;

const lanes = [-1, 0, 1];
const flight = 0.44; // Distance from takeoff to landing.
const length = 0.1; // Half a car, front to back.
const paints = 5;
// Lanes between two centers that still touch.
const reach = (kind) =>
  kind === 'pothole' ? 0.5 : bikes.has(kind) ? 0.42 : 0.6;
export const bikes = new Set(['motorcycle', 'motoTaxi']);

/** Math.sin, but the same to the last digit everywhere. */
export function sine(angle) {
  let turn = angle / 6.283185307179586;
  turn -= Math.round(turn);
  if (turn > 0.25) turn = 0.5 - turn;
  else if (turn < -0.25) turn = -0.5 - turn;
  const a = turn * 6.283185307179586,
    s = a * a;
  return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s / 362880))));
}

/** The next number from 0 to 1 in one of the race's two series. Traffic and
 * rivals have their own, so that a change to one leaves the other alone. */
function chance(race, series) {
  const state = (race.chances[series] + 0x6d2b79f5) | 0;
  race.chances[series] = state;
  // Mulberry32, which keeps all its state in one whole number.
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const choose = (race, series, count) =>
  Math.floor(chance(race, series) * count);

const fleet = [
  'truck',
  'jeepney',
  'tricycle',
  'bus',
  'taxi',
  'motorcycle',
  'sedan',
  'suv',
  'pickup',
];
// Each pass through the fleet uses a different order without long repeats.
function vehicle(race) {
  if (!race.fleet.length) race.fleet = [...fleet];
  return race.fleet.splice(choose(race, 'traffic', race.fleet.length), 1)[0];
}

// Positive curvature bends right. The introductory straight gives the
// driver time to get a grip before the first turn.
export function bend(distance) {
  const d = Math.max(0, distance - 1.8);
  return sine(d * 1.55) * 0.8 + sine(d * 0.74) * 0.2;
}

// Points never make the road harder, so that an award can change alone.
function difficulty({ rules, distance, arrivals }) {
  const { full, ...each } = rules.difficulty;
  return Math.min(
    1,
    (distance * each.distance + arrivals * each.arrival) / full,
  );
}
/** The speed that the automatic throttle aims for. Lower gears pull harder,
 * and a downshift slows the car progressively instead of snapping to a speed. */
export const cruise = (race) =>
  (race.rules.gears[race.gear - 1] + race.rules.rush * difficulty(race)) / 180;

export function shift(race, gear) {
  if (!race.over && Number.isInteger(gear))
    race.gear = Math.max(1, Math.min(6, gear));
}

export const height = (race) => 4 * race.air * (1 - race.air);

export const scoreOf = (race) =>
  Math.floor(race.distance * race.rules.points.distance) + race.bonus;

// At the start, the car and camera are one lane farther right. The
// shoulder tapers after the automatic merge into the outer lane.
export function merge(race) {
  if (!race.launch) return 0;
  const t = Math.min(1, Math.max(0, (race.distance - 0.06) / 0.32));
  return 1 - t * t * (3 - 2 * t);
}

/** @param {{ seed?: number, launch?: boolean, rules?: typeof current }} [options] */
export const newRace = ({
  seed = 1,
  launch = false,
  rules = current,
} = {}) => ({
  rules,
  seed,
  chances: { traffic: seed | 0, rivals: ~seed },
  ticks: 0,
  seconds: 0,
  launch,
  // What the driver does. Change these only between ticks.
  angle: 0,
  gear: 1,
  pace: 0,
  x: launch ? 1 : 0,
  velocity: 0,
  boost: 0,
  bump: 0,
  air: 0,
  distance: 0,
  arrivals: 0,
  bonus: 0,
  // The latest arrival or pass, and when it was.
  news: null,
  fleet: [],
  opponents: [],
  encounterAt: null,
  items: [],
  rows: 0,
  nextRow: 0.2,
  spawned: 0,
  cars: [],
  over: false,
});

export const speed = ({ pace, bump, boost, rules }) =>
  pace * (bump > 0 ? rules.pothole.speed : boost > 0 ? rules.boost.speed : 1);
/** Whole degrees, so that a recording of the race stays small and exact. */
export function steer(race, degrees) {
  if (race.over || !Number.isFinite(degrees)) return;
  // Adding zero turns -0 into 0, as saving a race would.
  race.angle = Math.round(Math.max(-90, Math.min(90, degrees))) + 0;
}

// Rivals pace the player briefly before committing to a single block.
// Timing and feints differ, but every one stops moving sideways before
// the player is within half a screen of contact.
export const rivals = {
  Toto: {
    kind: 'tricycle',
    line: 'Habol ka!',
    lock: 0.81,
    pace: 0.65,
    swerve: 0.14,
  },
  Bert: {
    kind: 'bus',
    line: 'Last trip na!',
    lock: 0.93,
    pace: 0.84,
    swerve: 0,
  },
  Kamote: {
    kind: 'motorcycle',
    line: 'Singit lang!',
    lock: 0.76,
    pace: 0.64,
    swerve: 0.46,
  },
  Joy: {
    kind: 'motoTaxi',
    line: 'May suki!',
    lock: 0.84,
    pace: 0.71,
    swerve: 0.24,
  },
  Nico: {
    kind: 'taxi',
    line: 'Shortcut tayo!',
    lock: 0.87,
    pace: 0.78,
    swerve: -0.32,
  },
  Zigzag: {
    kind: 'suv',
    line: 'Akin ’to!',
    lock: 0.79,
    pace: 0.67,
    swerve: -0.58,
  },
};

function challenger(race) {
  if (!race.opponents.length) race.opponents = Object.keys(rivals);
  const [rival] = race.opponents.splice(
    choose(race, 'rivals', race.opponents.length),
    1,
  );
  const lane = Math.abs(race.x) > 0.5 ? 0 : choose(race, 'rivals', 2) ? 1 : -1;
  return {
    ...car(race, lane, rivals[rival].kind),
    rival,
    start: lane,
    target: null,
  };
}
/** A car at the horizon. Its number also picks the paint. */
function car(race, lane, kind) {
  const id = ++race.spawned;
  return { id, lane, z: 1, paint: (id * 3) % paints, kind };
}

function challenge(car, race, travel, level, events) {
  const rival = rivals[car.rival];
  const lock = rival.lock - 0.05 * level;
  car.z -= travel * (car.z > 0.54 ? rival.pace : 1);
  if (car.z > lock) return;
  if (car.target === null) {
    car.target = Math.abs(race.x) < 0.5 ? 0 : Math.sign(race.x);
    events.push({ type: 'block', car: car.id, rival: car.rival });
  }
  const t = Math.min(1, (lock - car.z) / (lock - 0.54));
  const ease = t * t * (3 - 2 * t);
  const feint = rival.swerve * sine(t * 6.283185307179586) * (1 - t);
  car.lane = Math.max(
    -1,
    Math.min(1, car.start + (car.target - car.start) * ease + feint),
  );
}

export function route(race) {
  const leg = Math.floor(race.distance / legLength);
  // Compress each leg to 15 arcade kilometres. Bonuses never move the sign.
  const remaining = (leg + 1) * legLength - race.distance;
  const km = Math.min(150, Math.ceil((remaining * 150) / legLength)) / 10;
  return { km, next: legAt((leg + 1.5) * legLength).name };
}

/** What the line below the road says, if anything. Lane warnings come first. */
export function raceMessage(race) {
  const blocker = race.cars.find((car) => car.rival && car.z > -length);
  const line = blocker && ' · ' + rivals[blocker.rival].line;
  if (blocker && blocker.target !== null)
    return (
      blocker.rival +
      ' blocks ' +
      ['left', 'center', 'right'][blocker.target + 1] +
      '!' +
      line
    );
  const shown = race.news?.type === 'pass' ? 0.7 : 1.15;
  if (race.news && race.seconds < race.news.at + shown) {
    const { type, rival, leg, points } = race.news;
    return type === 'pass'
      ? 'Passed ' + rival + '!'
      : legs[leg % legs.length].name + ' +' + points + ' · Level ' + (leg + 1);
  }
  if (race.bump) return 'Pothole! Slowing down';
  if (race.air) return 'Jump!';
  if (blocker) return blocker.rival + line;
  if (race.boost) return 'Nitro!';
  return race.launch && race.seconds < 1 ? 'Go!' : '';
}

/** One or two cars side by side. A lane always stays open. */
function row(race, level) {
  // One solo encounter per leg, with room for ordinary traffic on either side.
  const { first, later } = race.rules.encounter;
  const encounter = (leg, { from, spread }) =>
    (leg + from + chance(race, 'rivals') * spread) * legLength;
  race.encounterAt ??= encounter(0, first);
  if (race.distance >= race.encounterAt) {
    const car = challenger(race);
    race.encounterAt = encounter(
      Math.floor(race.distance / legLength) + 1,
      later,
    );
    // Reserve the extra distance spent pacing so the following row can't catch up.
    race.nextRow += 0.46 * (1 / rivals[car.rival].pace - 1) + 0.15;
    return [car];
  }
  const open = choose(race, 'traffic', lanes.length);
  const blocked = lanes.filter((_, i) => i !== open);
  if (chance(race, 'traffic') < 0.65 - level * 0.56)
    blocked.splice(choose(race, 'traffic', 2), 1);
  // Ramps lead over traffic. Bolts reward taking the open lane.
  race.rows++;
  if (race.rows % 4 === 2)
    race.items.push({ lane: blocked[0], z: 0.78, ramp: true });
  if (race.rows % 4 === 1)
    race.items.push({ lane: lanes[open], z: 1, ramp: false });
  return blocked.map((lane, i) =>
    car(race, lane, race.rows % 4 === 0 && i === 0 ? 'pothole' : vehicle(race)),
  );
}

// Angle commands lateral speed. Integrating the first-order response
// exactly preserves momentum through a reversal.
const response = 0.065;
const settled = 0.120327085090011; // 1 - exp(-tick / response)
function turn(race, travel) {
  const input = Math.max(0, Math.abs(race.angle) - 5) / 85;
  // Blend steering in as the car leaves the lay-by. The wheel can turn
  // at rest without sliding a stationary car across the road.
  const target = Math.sign(race.angle) * 8 * input * (1 - merge(race));
  const change = (target - race.velocity) * settled;
  race.x +=
    target * tick - change * response - bend(race.distance) * travel * 0.65;
  race.velocity += change;
  if (Math.abs(race.x) >= 1) {
    race.x = Math.sign(race.x);
    if (race.velocity * race.x > 0) race.velocity = 0;
  }
}

/**
 * What just happened, for sounds, messages and points. `car` is its number.
 * @typedef {object} RaceEvent
 * @property {'bolt' | 'ramp' | 'pothole' | 'block' | 'pass' | 'arrival' | 'crash'} type
 * @property {number} [car]
 * @property {string} [rival]
 * @property {number} [leg]
 * @property {number} [points]
 */

/**
 * Moves the race forward by one tick, in place.
 * @returns {RaceEvent[]}
 */
export function advance(race) {
  /** @type {RaceEvent[]} */
  const events = [];
  if (race.over) return events;
  const { rules } = race;
  const level = difficulty(race);
  const pull =
    race.launch && race.seconds < 1.25 ? 0.16 : (80 - 8 * race.gear) / 180;
  race.pace += Math.max(
    -0.48 * tick,
    Math.min(pull * tick, cruise(race) - race.pace),
  );
  const travel = speed(race) * tick;
  race.seconds = ++race.ticks / ticksPerSecond;
  race.distance += travel;
  race.boost = Math.max(0, race.boost - tick);
  race.air = Math.max(0, race.air - travel / flight);
  race.bump = Math.max(0, race.bump - tick);
  turn(race, travel);
  for (const item of race.items) {
    item.z -= travel;
    if (item.z <= 0 && !race.air && Math.abs(item.lane - race.x) < 0.48) {
      if (item.ramp) race.air = 1;
      else race.boost = rules.boost.seconds;
      events.push({ type: item.ramp ? 'ramp' : 'bolt' });
    }
  }
  race.items = race.items.filter((item) => item.z > 0);
  for (const car of race.cars) {
    const before = car.z;
    if (car.rival) challenge(car, race, travel, level, events);
    else car.z -= travel;
    const { id, kind, rival } = car;
    if (kind === 'pothole') {
      if (before > 0 && car.z <= 0 && !race.air && touches(race, car)) {
        race.boost = 0;
        race.bump = rules.pothole.seconds;
        events.push({ type: 'pothole', car: id });
      }
    } else if (before >= -length && car.z < -length)
      events.push({ type: 'pass', car: id, rival });
  }
  // Keep overtaken cars until they leave the rearview mirror.
  race.cars = race.cars.filter((car) => car.z > -1.25);
  race.nextRow -= travel;
  if (race.nextRow <= 0) {
    race.cars.push(...row(race, level));
    race.nextRow += 0.78 - 0.1 * level;
  }
  const hit =
    height(race) < 0.45 &&
    race.cars.find(
      (car) =>
        car.kind !== 'pothole' &&
        Math.abs(car.z) < length &&
        touches(race, car),
    );
  if (hit) {
    race.over = true;
    events.push({ type: 'crash', car: hit.id, rival: hit.rival });
  } else if (Math.floor(race.distance / legLength) > race.arrivals) {
    const points = rules.points.arrival;
    race.bonus += points;
    events.push({ type: 'arrival', leg: ++race.arrivals, points });
  }
  for (const event of events)
    if (event.type === 'arrival' || (event.type === 'pass' && event.rival))
      race.news = { ...event, at: race.seconds };
  return events;
}
const touches = (race, car) => Math.abs(car.lane - race.x) < reach(car.kind);

/**
 * Turns the uneven time between pictures into whole ticks. A slow device slows
 * the race down instead of making it jump ahead.
 */
export function createClock() {
  let owed = 0;
  return {
    /** How many ticks are due after this many seconds. */
    due(elapsed) {
      owed += Math.min(0.05, elapsed);
      const ticks = Math.floor(owed / tick + 1e-6);
      owed = Math.max(0, owed - ticks * tick);
      return ticks;
    },
    /** The time since the last tick. */
    rest: () => owed,
  };
}
/** The race a moment after its last tick. Displays that are not in step with
 * the ticks draw this, so that the road still moves evenly. */
export function glimpse(race, seconds) {
  if (race.over || seconds < 1e-6) return race;
  const travel = speed(race) * seconds;
  const nearer = (thing) => ({ ...thing, z: thing.z - travel });
  return {
    ...race,
    seconds: race.seconds + seconds,
    distance: race.distance + travel,
    x: Math.max(-1, Math.min(1, race.x + race.velocity * seconds)),
    cars: race.cars.map(nearer),
    items: race.items.map(nearer),
  };
}

/** What the TV shows while nobody plays. The middle lane stays clear. */
export function demoRace(t) {
  const cars = [0, 1, 2].map((i) => {
    const run = (t * 0.4) / 2.25 + i / 3;
    const count = Math.floor(run) * 3 + i;
    return {
      lane: count % 2 ? 1 : -1,
      z: 1 - (run % 1) * 2.25,
      paint: count % paints,
      kind: fleet[count % fleet.length],
    };
  });
  return { ...newRace(), seconds: t, distance: t * 0.4, cars };
}

// Twelve roadside lots per leg. The view ahead and the mirror sample the
// same route, independently of speed and traffic generation.
export const lotLength = 0.34;
export const legLength = 12 * lotLength;
// The route, in order. Drawing looks each place up by its id.
const legs = [
  { id: 'city', name: 'City' },
  { id: 'farm', name: 'Rice fields' },
  { id: 'town', name: 'Town' },
  { id: 'beach', name: 'Beach' },
  { id: 'mountain', name: 'Highlands' },
];
const legAt = (distance) =>
  legs[Math.floor(Math.max(0, distance) / legLength) % legs.length];
export const district = (distance) => legAt(distance).id;

export function daylight(period, seconds) {
  const start = { morning: 0, day: 1, sunset: 2, night: 3 }[period] ?? 1;
  const phase = (start + seconds / 30) % 4;
  // Hold each palette for 20 seconds and blend during the final ten.
  const from = Math.floor(phase);
  const mix = Math.max(0, (phase - from) * 3 - 2);
  return { from, to: (from + 1) % 4, mix };
}
