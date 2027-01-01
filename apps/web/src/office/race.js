// The racing game's rules, apart from drawing and input. Distances run from 0
// at the player's bumper to 1 at the horizon.
export const lanes = [-1, 0, 1];
const flight = 0.44; // Distance from takeoff to landing.
const length = 0.1; // Half a car, front to back.
const width = 0.6; // Lanes between two centers that still touch.

const paints = 5;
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
function vehicle(race, random) {
  if (!race.fleet.length) race.fleet = [...fleet];
  return race.fleet.splice(Math.floor(random() * race.fleet.length), 1)[0];
}

// Positive curvature bends right. The introductory straight gives the
// driver time to get a grip before the first turn.
export function bend(distance) {
  const d = Math.max(0, distance - 1.8);
  return Math.sin(d * 1.55) * 0.8 + Math.sin(d * 0.74) * 0.2;
}

const difficulty = (score) => Math.min(1, score / 3600);
// Toy gearbox with automatic throttle. Lower gears pull harder, and a
// downshift slows the car progressively instead of snapping to a speed.
const cruise = [54, 76, 98, 120, 142, 164];
export const speedAt = (score, gear) =>
  (cruise[gear - 1] + 16 * difficulty(score)) / 180;

export function shift(race, gear) {
  if (!race.over && Number.isInteger(gear))
    race.gear = Math.max(1, Math.min(6, gear));
}

export const height = (race) => 4 * race.air * (1 - race.air);

export const scoreOf = (race) =>
  Math.floor(race.distance * 100) + race.arrivals * 100;

// At the start, the car and camera are one lane farther right. The
// shoulder tapers after the automatic merge into the outer lane.
export function merge(race) {
  if (!race.launch) return 0;
  const t = Math.min(1, Math.max(0, (race.distance - 0.06) / 0.32));
  return 1 - t * t * (3 - 2 * t);
}

export const newRace = (launch = false) => ({
  launch,
  gear: 1,
  pace: 0,
  angle: 0,
  x: launch ? 1 : 0,
  velocity: 0,
  overhead: false,
  boost: 0,
  bump: 0,
  fleet: [],
  opponents: [],
  encounterAt: null,
  arrivals: 0,
  notice: '',
  noticeUntil: 0,
  reduced: false,
  air: 0,
  items: [],
  rows: 0,
  impact: 0,
  seconds: 0,
  distance: 0,
  nextRow: 0.2,
  cars: [],
  over: false,
});

export const boostDuration = 1.6;
export const speed = (race) =>
  race.pace * (race.bump > 0 ? 0.62 : race.boost > 0 ? 1.25 : 1);
export function steer(race, degrees) {
  if (!race.over) race.angle = Math.max(-90, Math.min(90, degrees));
}

// Rivals pace the player briefly before committing to a single block.
// Timing and feints differ, but every one stops moving sideways before
// the player is within half a screen of contact.
const rivals = [
  {
    kind: 'tricycle',
    name: 'Toto',
    line: 'Habol ka!',
    lock: 0.81,
    pace: 0.65,
    swerve: 0.14,
  },
  {
    kind: 'bus',
    name: 'Bert',
    line: 'Last trip na!',
    lock: 0.93,
    pace: 0.84,
    swerve: 0,
  },
  {
    kind: 'motorcycle',
    name: 'Kamote',
    line: 'Singit lang!',
    lock: 0.76,
    pace: 0.64,
    swerve: 0.46,
  },
  {
    kind: 'motoTaxi',
    name: 'Joy',
    line: 'May suki!',
    lock: 0.84,
    pace: 0.71,
    swerve: 0.24,
  },
  {
    kind: 'taxi',
    name: 'Nico',
    line: 'Shortcut tayo!',
    lock: 0.87,
    pace: 0.78,
    swerve: -0.32,
  },
  {
    kind: 'suv',
    name: 'Zigzag',
    line: 'Akin ’to!',
    lock: 0.79,
    pace: 0.67,
    swerve: -0.58,
  },
];

function challenger(race, random) {
  if (!race.opponents.length) race.opponents = [...rivals];
  const [rival] = race.opponents.splice(
    Math.floor(random() * race.opponents.length),
    1,
  );
  const lane = Math.abs(race.x) > 0.5 ? 0 : random() < 0.5 ? -1 : 1;
  return {
    lane,
    start: lane,
    z: 1,
    paint: Math.floor(random() * paints),
    kind: rival.kind,
    rival,
    target: null,
  };
}

function challenge(car, race, travel, level) {
  const { rival } = car;
  const lock = rival.lock - 0.05 * level;
  car.z -= travel * (car.z > 0.54 ? rival.pace : 1);
  if (car.z > lock) return;
  if (car.target === null)
    car.target = Math.abs(race.x) < 0.5 ? 0 : Math.sign(race.x);
  const t = Math.min(1, (lock - car.z) / (lock - 0.54));
  const ease = t * t * (3 - 2 * t);
  const feint = rival.swerve * Math.sin(t * Math.PI * 2) * (1 - t);
  car.lane = Math.max(
    -1,
    Math.min(1, car.start + (car.target - car.start) * ease + feint),
  );
}

const places = {
  city: 'City',
  farm: 'Rice fields',
  town: 'Town',
  beach: 'Beach',
  mountain: 'Highlands',
};
export function route(race) {
  const leg = Math.floor(race.distance / districtLength);
  // Compress each leg to 15 arcade kilometres. Bonuses never move the sign.
  const remaining = (leg + 1) * districtLength - race.distance;
  const km = Math.min(150, Math.ceil((remaining * 150) / districtLength)) / 10;
  return { km, next: places[district((leg + 1.5) * districtLength)] };
}

export function raceMessage(race) {
  if (race.seconds < race.noticeUntil) return race.notice;
  if (race.bump) return 'Pothole! Slowing down';
  if (race.air) return 'Jump!';
  const blocker = race.cars.find((car) => car.rival && car.z > -length);
  if (blocker) {
    const { name, line } = blocker.rival;
    if (blocker.target === null) return name + ' · ' + line;
    return (
      name +
      ' blocks ' +
      ['left', 'center', 'right'][blocker.target + 1] +
      '! · ' +
      line
    );
  }
  return race.boost ? 'Nitro!' : '← → Steer · ↑ ↓ Shift · Home centers';
}

/** One or two cars side by side. A lane always stays open. */
function row(race, random, level) {
  // One solo encounter per leg, with room for ordinary traffic on either side.
  if (race.encounterAt === null) race.encounterAt = 1.55 - random() * 0.72;
  if (race.distance >= race.encounterAt) {
    const car = challenger(race, random);
    race.encounterAt =
      (Math.floor(race.distance / districtLength) + 1) * districtLength +
      1.15 +
      random() * 0.45;
    // Reserve the extra distance spent pacing so the following row can't catch up.
    race.nextRow += 0.46 * (1 / car.rival.pace - 1) + 0.15;
    return [car];
  }
  const open = Math.floor(random() * lanes.length);
  const blocked = lanes.filter((_, i) => i !== open);
  if (random() < 0.65 - level * 0.56)
    blocked.splice(Math.floor(random() * 2), 1);
  // Ramps lead over traffic. Bolts reward taking the open lane.
  race.rows++;
  if (race.rows % 4 === 2)
    race.items.push({ lane: blocked[0], z: 0.78, ramp: true });
  if (race.rows % 4 === 1)
    race.items.push({ lane: lanes[open], z: 1, ramp: false });
  return blocked.map((lane, i) => ({
    lane,
    z: 1,
    paint: Math.floor(random() * paints),
    kind: race.rows % 4 === 0 && i === 0 ? 'pothole' : vehicle(race, random),
  }));
}

// Angle commands lateral speed. Integrating the first-order response
// exactly preserves momentum through a reversal even on a slow display.
function turn(race, dt, travel) {
  const input = Math.max(0, Math.abs(race.angle) - 5) / 85;
  // Blend steering in as the car leaves the lay-by. The wheel can turn
  // at rest without sliding a stationary car across the road.
  const target = Math.sign(race.angle) * 8 * input * (1 - merge(race));
  const change = (target - race.velocity) * (1 - Math.exp(-dt / 0.065));
  race.x += target * dt - change * 0.065 - bend(race.distance) * travel * 0.65;
  race.velocity += change;
  if (Math.abs(race.x) >= 1) {
    race.x = Math.sign(race.x);
    if (race.velocity * race.x > 0) race.velocity = 0;
  }
}

/** Moves the race forward in place. Keep dt under 0.05 so nothing is skipped. */
export function advance(race, dt, random = Math.random) {
  if (race.over) return;
  const score = scoreOf(race);
  const level = difficulty(score);
  const target = speedAt(score, race.gear);
  const pull =
    race.launch && race.seconds < 1.25 ? 0.16 : (80 - 8 * race.gear) / 180;
  race.pace += Math.max(-0.48 * dt, Math.min(pull * dt, target - race.pace));
  const travel = speed(race) * dt;
  race.seconds += dt;
  race.distance += travel;
  race.boost = Math.max(0, race.boost - dt);
  race.air = Math.max(0, race.air - travel / flight);
  race.bump = Math.max(0, race.bump - dt);
  turn(race, dt, travel);
  for (const item of race.items) {
    item.z -= travel;
    if (item.z <= 0 && !race.air && Math.abs(item.lane - race.x) < 0.48) {
      if (item.ramp) race.air = 1;
      else race.boost = boostDuration;
    }
  }
  race.items = race.items.filter((item) => item.z > 0);
  for (const car of race.cars) {
    const before = car.z;
    if (car.rival) {
      challenge(car, race, travel, level);
      if (before >= -length && car.z < -length) {
        race.notice = 'Passed ' + car.rival.name + '!';
        race.noticeUntil = race.seconds + 0.7;
      }
    } else car.z -= travel;
    if (
      car.kind === 'pothole' &&
      before > 0 &&
      car.z <= 0 &&
      !race.air &&
      Math.abs(car.lane - race.x) < 0.5
    ) {
      race.boost = 0;
      race.bump = 0.75;
    }
  }
  // Keep overtaken cars until they leave the rearview mirror.
  race.cars = race.cars.filter((car) => car.z > -1.25);
  race.nextRow -= travel;
  if (race.nextRow <= 0) {
    race.cars.push(...row(race, random, level));
    race.nextRow += 0.78 - 0.1 * level;
  }
  race.over =
    height(race) < 0.45 &&
    race.cars.some(
      ({ lane, z, kind }) =>
        kind !== 'pothole' &&
        Math.abs(z) < length &&
        Math.abs(lane - race.x) <
          (kind === 'motorcycle' || kind === 'motoTaxi' ? 0.42 : width),
    );
  if (
    !race.over &&
    Math.floor(race.distance / districtLength) > race.arrivals
  ) {
    race.arrivals = Math.floor(race.distance / districtLength);
    race.notice =
      places[district(race.distance)] + ' +100 · Level ' + (race.arrivals + 1);
    race.noticeUntil = race.seconds + 1.15;
  }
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

// Twelve roadside lots per district. The view ahead and the mirror sample
// the same route, independently of speed and traffic generation.
export const lotLength = 0.34;
export const districtLength = 12 * lotLength;
const districts = ['city', 'farm', 'town', 'beach', 'mountain'];
export function district(distance) {
  return districts[
    Math.floor(Math.max(0, distance) / districtLength) % districts.length
  ];
}

export function daylight(period, seconds) {
  const start = { morning: 0, day: 1, sunset: 2, night: 3 }[period] ?? 1;
  const phase = (start + seconds / 30) % 4;
  // Hold each palette for 20 seconds and blend during the final ten.
  const from = Math.floor(phase);
  const mix = Math.max(0, (phase - from) * 3 - 2);
  return { from, to: (from + 1) % 4, mix };
}
