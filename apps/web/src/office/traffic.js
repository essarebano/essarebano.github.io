// What comes down the road, and what the other drivers do. race.js moves it all
// and decides what happens when Hammy meets it.
//
// Most rows are ordinary traffic. Every few rows a card from a shuffled deck
// brings a rival, a traffic jam, road works, a checkpoint or a police chase.

export const view = 2.5; // Where traffic joins the road.
export const length = 0.1; // Half a car, front to back.
export const paints = 5;
const lanes = [-1, 0, 1];
export const bikes = new Set(['motorcycle', 'motoTaxi']);
/** What stays where it is, while the traffic drives on. */
export const fixed = new Set([
  'pothole',
  'barrier',
  'roller',
  'post',
  'patrol',
  'carabao',
]);
/** Lanes between two centers that still touch. */
export const reach = (kind) =>
  kind === 'pothole' ? 0.5 : bikes.has(kind) ? 0.42 : 0.6;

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

export const fleet = [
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

// A fight has up to three parts, drawn from the race's own chances. A rival
// comes into view ahead, or with the chance `chase` from behind. It stays just
// ahead for a few `moves` and drops something on the road. Then it ends with
// one of its `ends`, and may come back once. One lane always stays open, and
// whatever closes the others stops moving sideways before the player is within
// a third of a screen of contact.
export const rivals = {
  Toto: {
    kind: 'tricycle',
    line: 'Habol ka!',
    lock: 0.81,
    pace: 0.65,
    swerve: 0.14,
    drop: 'mangoes',
    drops: 2,
    moves: ['shadow'],
    ends: ['block', 'straddle'],
    chase: 0.2,
  },
  Bert: {
    kind: 'bus',
    line: 'Last trip na!',
    lock: 0.93,
    pace: 0.84,
    swerve: 0,
    drop: 'suitcase',
    drops: 1,
    moves: ['shadow'],
    ends: ['straddle', 'block'],
    chase: 0,
  },
  Kamote: {
    kind: 'motorcycle',
    line: 'Singit lang!',
    lock: 0.76,
    pace: 0.64,
    swerve: 0.46,
    drop: 'sweet potato',
    drops: 2,
    moves: ['weave', 'feint'],
    ends: ['brake', 'block'],
    chase: 0.7,
  },
  Joy: {
    kind: 'motoTaxi',
    line: 'May suki!',
    lock: 0.84,
    pace: 0.71,
    swerve: 0.24,
    drop: 'coconut',
    drops: 3,
    moves: ['weave'],
    ends: ['block', 'brake'],
    chase: 0.3,
  },
  Nico: {
    kind: 'taxi',
    line: 'Shortcut tayo!',
    lock: 0.87,
    pace: 0.78,
    swerve: -0.32,
    drop: 'oil',
    drops: 1,
    moves: ['feint'],
    ends: ['swipe', 'brake'],
    chase: 0.7,
  },
  Zigzag: {
    kind: 'suv',
    line: 'Akin ’to!',
    lock: 0.79,
    pace: 0.67,
    swerve: -0.58,
    drop: 'spare tire',
    drops: 1,
    moves: ['weave', 'feint'],
    ends: ['block', 'swipe'],
    chase: 0.3,
  },
};
/** Others who drive like rivals, but are not on the roster. */
const drivers = {
  ...rivals,
  Police: {
    kind: 'police',
    line: 'Itabi mo!',
    lock: 0.86,
    pace: 0.72,
    swerve: 0.1,
    drops: 0,
    moves: ['shadow'],
    ends: ['brake', 'straddle', 'swipe'],
  },
  Getaway: { kind: 'sedan', line: 'Tabi!' },
  VIP: { kind: 'suv', line: 'Wang-wang!' },
};
/** What a message calls them. */
export const nameOf = (rival) =>
  ({ Police: 'the police', Getaway: 'a getaway car', VIP: 'a VIP' })[rival] ??
  rival;
export const lineOf = (rival) => drivers[rival].line;

/** A car that joins the road. Its number also picks the paint. */
function car(race, lane, kind, later = 0) {
  const id = ++race.spawned;
  const z = view + race.nextRow + later;
  return { id, lane, z, paint: (id * 3) % paints, kind };
}
/** One that comes from behind, looking for a way past. */
const chaser = (race, rival, patience) => ({
  ...car(race, 0, drivers[rival].kind),
  rival,
  start: 0,
  target: null,
  plan: [],
  chasing: true,
  patience,
});
/** A rival for a fight. One that is back for more ends it differently. */
function challenger(race, level, name, again) {
  const rival = drivers[name];
  const lane = Math.abs(race.x) > 0.5 ? 0 : choose(race, 'rivals', 2) ? 1 : -1;
  const drops = again ? 0 : rival.drops;
  // The harder the road, the more of its moves a rival shows.
  const plan = Array(drops).fill('throw');
  for (const move of rival.moves)
    if (chance(race, 'rivals') < (again ? 1 : 0.5 + level))
      plan.splice(choose(race, 'rivals', plan.length + 1), 0, move);
  const ends = rival.ends.filter((end) => end !== again?.end);
  return {
    ...car(race, lane, rival.kind),
    rival: name,
    start: lane,
    target: null,
    drops,
    plan,
    left: null,
    end: ends[choose(race, 'rivals', ends.length)],
    lock: taunt,
    // Blocks and brakes can follow Hammy into the next lane, once.
    counters: chance(race, 'rivals') < 0.35 + level,
    countered: false,
    chasing: !!again || chance(race, 'rivals') < rival.chase,
    patience,
    returns: !again && chance(race, 'rivals') < 0.25 + level / 2,
  };
}

const taunt = 0.8; // Where a rival stays ahead,
const linger = 0.05; // and the share by which Hammy still closes in.
// How far Hammy would have closed in during each move.
const costs = { throw: 0.3, shadow: 0.6, weave: 0.7, feint: 0.45 };
const wait = 0.35; // The road is clear this far back before a rival chases.
export const behind = -1.2; // It enters the mirror here,
const catchUp = 2; // gains this much faster on Hammy than he on the traffic,
const patience = 0.4; // and looks for a way past for this long.
const space = 0.2; // Nobody changes lanes closer to Hammy than this.
export const throwTime = 0.45; // Seconds in the air before something lands.
const clamp = (value, most = 1) => Math.max(-most, Math.min(most, value));
/** Moves a car sideways by at most this many lanes in one tick. */
const drift = (car, to, most) => (car.lane += clamp(to - car.lane, most));
/** The lane that Hammy is in. */
const laneOf = (race) => Math.round(race.x) + 0;
/** Every other throw aims at Hammy's lane, and the rest land anywhere. */
function litter(car, race, rival, events) {
  const turn = rival.drops - car.drops--;
  const lane = turn % 2 ? choose(race, 'rivals', 3) - 1 : laneOf(race);
  race.items.push({
    lane,
    z: car.z,
    drop: rival.drop,
    rival: car.rival,
    from: car.lane,
    flying: 1,
  });
  events.push({ type: 'throw', car: car.id, rival: car.rival });
}
/** Moves a rival by one tick. */
export function challenge(car, race, gain, level, events) {
  const before = car.z;
  // Nitro leaves a rival behind who has not made up its mind yet.
  if (
    race.boost &&
    !car.chasing &&
    car.target === null &&
    car.z < 1 &&
    Math.abs(car.lane - race.x) > reach(car.kind)
  )
    car.dust = true;
  if (car.dust) car.z -= gain;
  else if (car.chasing) chase(car, race, gain, events);
  else if (car.plan.length && car.z <= taunt) hold(car, race, gain, events);
  else finish(car, race, gain, level, events);
  // For a display that draws between two ticks.
  car.step = before - car.z;
}
/** From the mirror to the road ahead, through a lane that Hammy is not in. */
function chase(car, race, gain, events) {
  const room = reach(car.kind) + 0.05;
  const { rival, id } = car;
  const closed = (lane) => car.z < space && Math.abs(lane - race.x) < room;
  const others = race.cars.filter(
    (other) => other !== car && other.kind !== 'pothole',
  );
  if (car.patience <= 0) car.z -= gain;
  else if (car.z > -space || !closed(car.lane)) {
    const from = car.z;
    // The police stay behind the car they are after.
    if (
      !others.some(({ z, chasing }) => chasing && z > from && z < from + 0.35)
    )
      car.z += gain * catchUp;
    if (from <= length && car.z > length && rival !== 'Police')
      events.push({ type: 'overtake', car: id, rival });
  } else {
    car.patience -= gain;
    if (car.patience <= 0) {
      const points = Math.round(race.rules.points.hold * race.worth);
      race.bonus += points;
      events.push({ type: 'hold', car: id, rival, points });
    }
  }
  if (Math.abs(car.z) > space) {
    // The lane with the most room ahead, and without Hammy.
    const room = (lane) =>
      closed(lane)
        ? -1
        : others.reduce(
            (least, { z, lane: taken }) =>
              Math.abs(taken - lane) < 0.7 && z > car.z - 0.2
                ? Math.min(least, z - car.z)
                : least,
            1,
          );
    if (room(car.start) < 0.7)
      for (const lane of [0, -1, 1])
        if (room(lane) > room(car.start) + 0.1) car.start = lane;
    drift(car, car.start, car.z > 0 ? 0.05 : 0.025);
  }
  if (car.end && car.z >= taunt)
    Object.assign(car, { chasing: false, scraped: false, close: false });
}
/** One move after another, just ahead of Hammy. */
function hold(car, race, gain, events) {
  const [move] = car.plan;
  const all = costs[move];
  if (car.left === null) {
    car.left = all;
    car.start = car.lane;
    if (move === 'feint') {
      car.target = laneOf(race);
      events.push({ type: 'block', car: car.id, rival: car.rival });
    }
  }
  const half = car.left > all / 2;
  car.z -= gain * linger;
  car.lock = car.z;
  car.left -= gain;
  if (move === 'throw') {
    if (half && car.left <= all / 2)
      litter(car, race, drivers[car.rival], events);
  } else if (move === 'shadow') drift(car, race.x, 0.02);
  else if (move === 'feint') drift(car, car.target, 0.012);
  else {
    const way = car.start > 0 ? -1 : 1;
    const t = 1 - Math.max(0, car.left) / all;
    drift(car, clamp(car.start + way * 1.5 * sine(t * 6.2831853)), 0.03);
  }
  if (car.left > 0) return;
  car.plan.shift();
  car.left = car.target = null;
}
const paces = { brake: 1.6, straddle: 0.8 };
const settled = 0.54; // Where a rival stops moving sideways.
/** The last move, which Hammy has to get around. */
function finish(car, race, gain, level, events) {
  const rival = drivers[car.rival];
  const lock = car.countered
    ? car.lock
    : Math.min(car.lock, rival.lock - 0.05 - 0.07 * level);
  const committed = car.target !== null;
  // First the stripe, and only then the move.
  const warned = committed && race.seconds < car.until;
  let pace = car.z > 0.54 && car.z < 1 ? rival.pace : 1;
  if (committed) pace = warned ? linger : (paces[car.end] ?? pace);
  // Side by side, it takes its time to push into the middle lane.
  const beside = car.end === 'swipe' && committed && car.z < length;
  if (beside && car.z > -0.05) {
    pace = 0.35;
    drift(car, car.goal * 0.35, 0.02);
  }
  car.z -= gain * pace;
  if (car.plan.length || car.z > lock || beside || warned) return;
  if (!committed) {
    const lane = laneOf(race);
    car.start = car.lane;
    car.until = race.seconds + race.rules.warning;
    if (car.end === 'swipe' && lane) car.end = 'block';
    car.target = car.goal = lane;
    // A wide one covers the middle and the side that Hammy is on.
    if (car.end === 'straddle')
      car.target = car.goal =
        (lane || (choose(race, 'rivals', 2) ? 1 : -1)) * 0.5;
    if (car.end === 'swipe') car.goal = car.lane < 0 ? -1 : 1;
    events.push({ type: 'block', car: car.id, rival: car.rival });
  }
  // It may answer one dodge, and then needs a little longer to get there.
  const lane = laneOf(race);
  if (
    car.counters &&
    (car.end === 'block' || car.end === 'brake') &&
    committed &&
    car.z > 0.6 &&
    Math.abs(lane - car.target) === 1
  ) {
    Object.assign(car, {
      counters: false,
      countered: true,
      until: race.seconds + race.rules.warning,
      start: car.lane,
      target: lane,
      goal: lane,
      lock: car.z,
    });
    events.push({ type: 'block', car: car.id, rival: car.rival });
  }
  const from = car.countered ? car.lock : lock;
  const to = car.countered ? from - 0.2 : settled;
  const t = Math.min(1, (from - car.z) / (from - to));
  const ease = t * t * (3 - 2 * t);
  const feint = car.countered
    ? 0
    : rival.swerve * sine(t * 6.283185307179586) * (1 - t);
  car.lane = clamp(car.start + (car.goal - car.start) * ease + feint);
}
/** How much later the next row comes, so that it can't catch up. */
function reserve({ rival, plan, end, chasing, counters }, warning) {
  let room = 0.46 * (1 / drivers[rival].pace - 1) + 0.15;
  for (const move of plan) room += costs[move];
  room += warning * (counters ? 2 : 1);
  if (end === 'swipe') room += 0.3;
  if (end === 'straddle') room += 0.12;
  if (chasing) room += wait + (taunt - behind) / catchUp + patience + 0.65;
  return room;
}
function fight(race, level, top, name, again) {
  const car = challenger(race, level, name, again);
  race.rematch = null;
  race.nextRow += reserve(car, race.rules.warning * top) + apart(level);
  if (!car.chasing) return [car];
  return approach(race, [car]);
}
/** They wait for their turn, out of sight. */
function approach(race, cars) {
  race.coming = { z: cars[0].z, cars };
  return [];
}
/** Those who waited, once the road behind Hammy is clear. */
export function arrive(race, gain, events) {
  const { coming } = race;
  if (!coming || (coming.z -= gain) > -wait) return;
  race.coming = null;
  coming.cars.forEach((car, i) =>
    race.cars.unshift({ ...car, z: behind - 0.4 * i }),
  );
  const [{ rival }, second] = coming.cars;
  const siren = second || rival === 'Police';
  events.push({ type: siren ? 'siren' : 'horn', rival });
}

/** From one row of traffic to the next. */
const apart = (level) => 0.78 - 0.1 * level;
// What does not move comes closer faster, so it keeps clear of the row before.
const clear = 1;
/** Says what lies ahead, and for how long it goes on. */
const warn = (race, what, long, more) =>
  race.notices.push({ what, z: view + race.nextRow, long, ...more });

const happenings = {
  /** Rows of crawling cars, with a gap that moves by one lane at most. */
  jam(race, level) {
    race.jam = 6 + choose(race, 'rivals', 3) + Math.round(level * 2);
    warn(race, 'jam', race.jam * crawl);
    return queue(race, level);
  },
  /** A lane closed by barriers, a roller and cones, while the crew repairs the
   * potholes. The other two lanes still have theirs. */
  works(race, level) {
    race.nextRow += clear;
    const side = choose(race, 'rivals', 2) ? 1 : -1;
    warn(race, 'works', 1.5, { side });
    for (let i = 0; i < 9; i++)
      race.items.push({
        lane: side * 0.5,
        z: view + race.nextRow - 0.2 + i * 0.2,
        drop: 'cone',
      });
    const cars = [
      car(race, side, 'barrier'),
      car(race, 0, 'pothole', 0.3),
      car(race, side, 'roller', 0.65),
      car(race, -side, 'pothole', 1),
      car(race, side, 'barrier', 1.3),
    ];
    race.nextRow += 1.3 + apart(level);
    return cars;
  },
  /** Two staggered rows of barriers. Whoever speeds past the first one has the
   * police behind them. */
  checkpoint(race, level, limit) {
    race.nextRow += clear;
    warn(race, 'checkpoint', 0, { limit });
    const open = choose(race, 'rivals', 3) - 1;
    // One lane over, so that nobody has to cross two.
    const next = open ? 0 : choose(race, 'rivals', 2) ? 1 : -1;
    const close = (gap, kinds, later) =>
      lanes
        .filter((lane) => lane !== gap)
        .map((lane, i) => car(race, lane, kinds[i], later));
    const cars = [
      ...close(open, ['post', 'barrier'], 0),
      ...close(next, ['patrol', 'post'], 0.8),
    ];
    race.items.push({ gate: true, limit, lane: 0, z: view + race.nextRow });
    race.nextRow += 0.8 + apart(level);
    return cars;
  },
  /** A getaway car and the police, who weave through the traffic ahead once
   * they are past Hammy. */
  pursuit(race, level) {
    const cars = [chaser(race, 'Getaway', 1), chaser(race, 'Police', 1e9)];
    race.nextRow += wait + 1.3 + apart(level);
    return approach(race, cars);
  },
  /** From the second lap: two lanes full of jeepneys. The gap between them
   * moves over once. */
  fiesta(race, level) {
    warn(race, 'fiesta', 2);
    const open = choose(race, 'rivals', 3) - 1;
    const next = open ? 0 : choose(race, 'rivals', 2) ? 1 : -1;
    const cars = [];
    for (const [gap, from] of [
      [open, 0],
      [next, 1.2],
    ])
      for (const later of [0, 0.3, 0.6]) {
        const z = view + race.nextRow + from + later;
        race.items.push({ lane: gap, z, coin: true });
        for (const lane of lanes)
          if (lane !== gap)
            cars.push({
              ...car(race, lane, 'jeepney', from + later),
              party: true,
            });
      }
    race.nextRow += 1.8 + apart(level);
    return cars;
  },
  /** From the fourth lap: a herd of carabaos in no hurry. Go around the first
   * two, then the next two. */
  crossing(race, level) {
    race.nextRow += clear;
    warn(race, 'crossing', 0.8);
    const open = choose(race, 'rivals', 3) - 1;
    const next = open ? 0 : choose(race, 'rivals', 2) ? 1 : -1;
    const cars = [];
    for (const [gap, later] of [
      [open, 0],
      [next, 0.8],
    ]) {
      race.items.push({
        lane: gap,
        z: view + race.nextRow + later,
        coin: true,
      });
      for (const lane of lanes)
        if (lane !== gap) cars.push(car(race, lane, 'carabao', later));
    }
    race.nextRow += 0.8 + apart(level);
    return cars;
  },
  /** From the third lap: a VIP with the police in front and behind. */
  motorcade(race, level) {
    const cars = ['Police', 'VIP', 'Police'].map((who) =>
      chaser(race, who, who === 'VIP' ? 1 : 1e9),
    );
    race.nextRow += wait + 1.7 + apart(level);
    return approach(race, cars);
  },
};
const crawl = 0.44; // From one row of a jam to the next.
function queue(race, level) {
  race.jam--;
  race.gap = clamp(race.gap + choose(race, 'traffic', 3) - 1);
  const cars = lanes
    .filter((lane) => lane !== race.gap)
    .map((lane) => ({ ...car(race, lane, vehicle(race)), jam: true }));
  race.items.push({ lane: race.gap, z: view + race.nextRow, coin: true });
  race.nextRow += race.jam ? crawl : apart(level);
  return cars;
}
/** One or two cars side by side. A lane always stays open. */
function ordinary(race, level, lap) {
  // Whoever jumps over a row lands in a lane that stays open.
  const any = choose(race, 'traffic', lanes.length);
  const open = race.landing === null ? any : race.landing + 1;
  race.landing = null;
  const blocked = lanes.filter((_, i) => i !== open);
  const { start, rows, laps } = race.rules.lives;
  const busy = lap >= race.rules.encounter.crowded;
  if (chance(race, 'traffic') < (busy ? 0 : 0.65 - level * 0.56))
    blocked.splice(choose(race, 'traffic', 2), 1);
  // Ramps lead over traffic. Bolts reward taking the open lane.
  race.rows++;
  const z = view + race.nextRow;
  if (race.rows % 4 === 2) {
    race.landing = blocked[0];
    race.items.push({ lane: blocked[0], z: z - 0.22, ramp: true });
  }
  if (race.rows % 4 === 1) {
    // A heart takes the place of a bolt now and then, if one is missing.
    const due = race.rows === race.heartRow;
    if (due) race.heartRow += rows * (lap ? 2 : 1);
    race.items.push(
      due && race.lives < start && lap < laps
        ? { lane: lanes[open], z, heart: true }
        : { lane: lanes[open], z, ramp: false },
    );
  }
  // Coins lead through the gap.
  if (race.rows % 4 > 2 || race.rows % 4 === 0)
    for (const later of [-0.16, 0, 0.16])
      race.items.push({ lane: lanes[open], z: z + later, coin: true });
  race.gap = lanes[open];
  const cars = blocked.map((lane, i) =>
    car(race, lane, race.rows % 4 === 0 && i === 0 ? 'pothole' : vehicle(race)),
  );
  race.nextRow += apart(level);
  return cars;
}
/** What joins the road next. */
export function row(race, level, { lap, limit, top }) {
  if (race.jam) return queue(race, level);
  if (race.rematch)
    return fight(race, level, top, race.rematch.rival, race.rematch);
  if (race.calm-- > 0) return ordinary(race, level, lap);
  const { rows, spread, crowded } = race.rules.encounter;
  const more = choose(race, 'rivals', spread);
  race.calm = lap < crowded ? Math.max(0, rows - lap) + more : 1;
  // Six rivals and six events, so neither stays away for long. Each of the
  // next three laps adds more.
  if (!race.deck.length)
    race.deck = [
      ...Object.keys(rivals),
      'jam',
      'works',
      'checkpoint',
      'pursuit',
      'jam',
      'works',
      ...(lap < 1 ? [] : ['fiesta', 'pursuit']),
      ...(lap < 2 ? [] : ['fiesta', 'motorcade']),
      ...(lap < 3 ? [] : ['crossing', 'crossing']),
    ];
  const at = choose(race, 'rivals', race.deck.length);
  const [card] = race.deck.splice(at, 1);
  if (
    (card === 'pursuit' || card === 'motorcade') &&
    (race.coming || race.cars.some((car) => car.rival))
  ) {
    // One fight at a time. This card goes back for later.
    race.deck.push(card);
    return ordinary(race, level, lap);
  }
  return happenings[card]
    ? happenings[card](race, level, limit)
    : fight(race, level, top, card);
}
