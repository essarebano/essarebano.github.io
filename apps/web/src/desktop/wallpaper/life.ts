import {
  heat,
  rainfall,
  repair,
  rulesFor,
  since,
  type Moment,
  type Rules,
} from './calendar.ts';
import { chance, headings, type Heading } from './list.ts';
import {
  ayala,
  busStops,
  crossing,
  edsa,
  edsaHeight,
  mall,
  mallFront,
  market,
  paths,
  walkway,
} from './makati.ts';
import { curve } from './palette.ts';
import { coverOf, passerby, type Role } from './people.ts';
import { lengths, type Vehicle } from './vehicles.ts';

/** How full the avenue is. Rush hours sit around 8:00 and 18:00. */
export const traffic = curve([
  [0, 0.45],
  [2, 0.2],
  [5, 0.25],
  [7, 0.95],
  [9, 1],
  [10.5, 0.45],
  [15.5, 0.5],
  [17, 1],
  [20, 1],
  [22, 0.75],
  [24, 0.45],
]);
/** Runners come out while it is cool. */
export const joggers = curve([
  [5, 0],
  [6, 0.7],
  [7, 1],
  [10, 0.8],
  [12, 0.15],
  [14, 0.3],
  [15.5, 1],
  [17.5, 0.9],
  [19, 0.15],
  [20, 0],
]);
/** Families picnic in the morning and again in the afternoon. */
export const picnics = curve([
  [6.6, 0],
  [7.4, 1],
  [11, 1],
  [11.8, 0.35],
  [13, 0.35],
  [14, 1],
  [17.6, 1],
  [18.6, 0],
]);
/** Coffee starts early, juice sells in the heat and the grills light up late. */
export const stallHours = {
  coffee: curve([
    [2, 0.6],
    [3, 0],
    [5.2, 0],
    [5.8, 1],
  ]),
  juice: curve([
    [7.6, 0],
    [8.2, 1],
    [23, 1],
    [23.8, 0],
  ]),
  barbecue: curve([
    [1.5, 1],
    [2.5, 0],
    [15.4, 0],
    [16, 1],
  ]),
  streetFood: curve([
    [1.5, 1],
    [2.5, 0],
    [14.4, 0],
    [15, 1],
  ]),
};
/** Sweepers are out before the crowds. */
export const sweepers = curve([
  [4, 0],
  [5, 1],
  [9.5, 1],
  [10.2, 0],
]);
/** Crews dig and build through the working day. */
export const working = curve([
  [6.6, 0],
  [7.2, 1],
  [17.2, 1],
  [17.8, 0],
]);
/** The mall opens at 10:00 and closes at 22:00. */
export const shoppers = curve([
  [9.6, 0],
  [10.2, 0.6],
  [12, 0.9],
  [14, 0.7],
  [18, 1],
  [21.4, 0.9],
  [22.4, 0],
]);
export const walkers = curve([
  [0, 0.5],
  [3, 0.05],
  [6, 0.3],
  [8, 0.7],
  [11, 0.45],
  [17, 0.8],
  [19, 1],
  [22, 1],
  [24, 0.5],
]);

export interface Mover {
  /** Picks a look that lasts until the mover leaves the picture. */
  seed: number;
  kind: Vehicle | Role;
  /** Distance traveled by the back end from the start of the lane */
  along: number;
  long: number;
  speed: number;
  braking: boolean;
  /** Distance left to cross while changing lanes */
  shift: number;
  /** Broken down, with the hazard lights on */
  stalled: boolean;
  /** Seconds left at the bus stop. Undefined until it gets there. */
  dwell?: number;
}
type Point = readonly [x: number, y: number, z: number];
export interface Lane {
  /** A filter is the gap between two lanes, where motorcycles squeeze by. */
  use:
    | 'drive'
    | 'filter'
    | 'walk'
    | 'jog'
    | 'run'
    | 'ride'
    | 'cross'
    | 'market'
    | 'shop';
  /** Corners of the way, from start to end */
  way: readonly Point[];
  length: number;
  movers: Mover[];
}

const west = -280;
const east = 900;
const north = -900;
const south = 190;
/** The place of an X on Ayala Avenue along a near lane */
export const alongNear = (x: number) => x - west;
export const alongFar = (x: number) => east - x;

/** Where something is on its lane and which way it faces */
export function placeOf(
  lane: Lane,
  along: number,
): { x: number; y: number; z: number; heading: Heading } {
  let left = along;
  for (let i = 1; i < lane.way.length; i++) {
    const from = lane.way[i - 1];
    const to = lane.way[i];
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const size = Math.hypot(dx, dz);
    if (left > size && i < lane.way.length - 1) {
      left -= size;
      continue;
    }
    const share = left / size;
    const heading =
      Math.abs(dx) >= Math.abs(dz)
        ? dx > 0
          ? headings.right
          : headings.left
        : dz > 0
          ? headings.near
          : headings.away;
    const z = from[2] + dz * share;
    return {
      x: from[0] + dx * share,
      y:
        (lane.use === 'drive' || lane.use === 'filter') && dx === 0
          ? edsaHeight(z)
          : from[1] + (to[1] - from[1]) * Math.min(1, Math.max(0, share)),
      z,
      heading,
    };
  }
  throw new Error('A lane needs two points');
}

// Jeepneys and buses are the most common sight on the avenue.
const fleet: Vehicle[] = [
  'motorcycle',
  'delivery',
  'jeepney',
  'car',
  'motorcycle',
  'jeepney',
  'taxi',
  'bus',
  'suv',
  'delivery',
  'van',
  'jeepney',
  'car',
  'motorcycle',
];
const highway: Vehicle[] = [
  'motorcycle',
  'motorcycle',
  'car',
  'suv',
  'bus',
  'car',
  'taxi',
  'van',
  'motorcycle',
  'suv',
  'bus',
  'delivery',
];
/** The lanes of EDSA that only buses may use */
const busways = [6, 7];
const strollers: Role[] = [
  'dogWalker',
  'casual',
  'child',
  'dogStroller',
  'casual',
  'elder',
];

type Foot = Exclude<Lane['use'], 'drive' | 'filter'>;
/**
 * The order in which enforcers let each lane go, one at a time. Filipinos call
 * this buhos, to pour. People cross first.
 */
export const pours = [3, 0, 2, 1];
const pourTime = 7;
const walkTime = 7;
/** The least distance between two people, and what a quiet hour adds to it */
const spacing: Record<Foot, readonly [number, number]> = {
  jog: [16, 280],
  walk: [13, 190],
  run: [11, 150],
  ride: [20, 60],
  cross: [6, 14],
  market: [11, 90],
  shop: [9, 60],
};
const speeds: Record<Foot, number> = {
  jog: 11,
  walk: 8.5,
  run: 27,
  ride: 9,
  cross: 20,
  market: 6,
  shop: 8,
};

/** Rush hours and floods are too much for the traffic lights. */
const isHeavy = (hour: number, rules: Rules) =>
  !rules.closed.length && (traffic(hour) > 0.85 || rules.pace < 0.6);

/**
 * Moves the traffic and the people. It only knows distances, not pictures.
 * Each seed brings different people and vehicles.
 */
export function createLife(start = 1) {
  let seed = start;
  let clock = 0;
  /** Seconds into this round of the crossing */
  let beat = 0;
  /** Enforcers take over from the lights in heavy traffic. */
  let directed = false;
  const lane = (use: Lane['use'], ...way: Point[]): Lane => ({
    use,
    way,
    length: way
      .slice(1)
      .reduce(
        (sum, [x, , z], i) => sum + Math.hypot(x - way[i][0], z - way[i][2]),
        0,
      ),
    movers: [],
  });
  const right = (use: Lane['use'], z: number, to = east, y = 1) =>
    lane(use, [west, y, z], [to, y, z]);
  const left = (use: Lane['use'], z: number, from = east, y = 1) =>
    lane(use, [from, y, z], [west, y, z]);
  // Traffic keeps to the right. Most people walk from left to right too, and
  // one line of each kind comes back.
  const lanes = [
    left('drive', ayala.lanes[0], east, 0),
    left('drive', ayala.lanes[1], east, 0),
    right('drive', ayala.lanes[2], east, 0),
    right('drive', ayala.lanes[3], east, 0),
    ...edsa.lanes.map((x, i) =>
      i < 3
        ? lane('drive', [x, 0, north], [x, 0, south])
        : lane('drive', [x, 0, south], [x, 0, north]),
    ),
    right('walk', paths.sidewalk - 3),
    right('walk', paths.sidewalk + 1),
    right('walk', paths.offices + 3),
    left('walk', paths.offices - 3),
    // The walkway, from the train to the offices and down to the buses
    lane(
      'walk',
      [484, walkway.height, walkway.back - 2],
      [walkway.x - 2, walkway.height, walkway.back - 2],
      [walkway.x - 2, walkway.height, walkway.front],
      [walkway.x + 2, 1, walkway.front + 34],
    ),
    lane(
      'walk',
      [walkway.x + 3, walkway.height, walkway.front],
      [walkway.x + 3, walkway.height, walkway.back + 2],
      [484, walkway.height, walkway.back + 2],
    ),
    right('jog', paths.park - 2, 356, 1.2),
    left('jog', paths.park + 3, 356, 1.2),
    // Across the park on the winding path
    lane('walk', [274, 1.2, 30], [306, 1.2, -98], [264, 1.2, -132]),
    lane('walk', [-60, 1.2, -14], [252, 1.2, -14]),
    // The plaza between the park and the bus terminal
    lane('walk', [318, 0.4, 60], [360, 0.4, -40], [368, 0.4, -172]),
    lane('walk', [382, 0.4, -172], [384, 0.4, 60]),
    lane('walk', [340, 0.4, -98], [400, 0.4, -112]),
    ...[-206, -200, -194, -189].map((z) => right('run', z, east, 0)),
    right('ride', -194, east, 0),
    right('ride', -206, east, 0),
    left('ride', -230, east, 0),
    left('ride', -243, east, 0),
    lane('cross', [crossing - 4, 0, -180], [crossing - 4, 0, -258]),
    lane('cross', [crossing + 4, 0, -258], [crossing + 4, 0, -180]),
    lane(
      'market',
      [market.left + 14, 0.5, -470],
      [market.left + 14, 0.5, -266],
    ),
    lane(
      'market',
      [market.left + 24, 0.5, -266],
      [market.left + 24, 0.5, -470],
    ),
    // In and out of the mall, all day
    lane(
      'shop',
      [300, 1, -266],
      [mall.door - 4, 1, -266],
      [mall.door - 4, 1, mallFront + 4],
    ),
    lane(
      'shop',
      [mall.door + 4, 1, mallFront + 4],
      [mall.door + 4, 1, -264],
      [446, 1, -264],
    ),
    left('filter', (ayala.lanes[0] + ayala.lanes[1]) / 2, east, 0),
    right('filter', (ayala.lanes[2] + ayala.lanes[3]) / 2, east, 0),
    ...[467, 481].map((x) => lane('filter', [x, 0, north], [x, 0, south])),
    ...[549, 563].map((x) => lane('filter', [x, 0, south], [x, 0, north])),
    lane('walk', [592, 1, -470], [592, 1, -266]),
    lane('walk', [586, 1, 190], [586, 1, -174]),
  ];
  const stops: Record<number, number> = {
    3: alongNear(busStops.avenue),
    4: busStops.terminal - north,
  };
  /** The road breaks when a heavy vehicle rolls over the weak spot. */
  const road = { damage: 0 };
  /** The overloaded truck, and the bus right behind it */
  let convoy: Vehicle[] = [];
  let called = false;
  let today = -1;
  let broken: { mover: Mover; until: number } | undefined;
  let handled: object | undefined;
  /** Seconds until the next driver lets someone in */
  const patience = [0, 0, 0, 0];

  function enter(target: Lane, kind: Mover['kind'], speed: number) {
    const long = kind in lengths ? lengths[kind as Vehicle] : 4;
    target.movers.push({
      seed: seed++,
      kind,
      long,
      along: -long,
      speed,
      braking: false,
      shift: 0,
      stalled: false,
    });
  }

  function drive(id: number, seconds: number, full: number, rules: Rules) {
    const { movers, length } = lanes[id];
    const main = id < 4;
    const closed = rules.closed.includes(id);
    const busway = busways.includes(id);
    // In a jam, each lane of EDSA rolls for a while and then stops again.
    const jam = closed || busway ? 0 : Math.max(0, (full - 0.7) / 0.3);
    const rolling = main || Math.sin(clock * 0.42 + id * 1.9) > -0.35;
    const top = main ? 56 : 74;
    const cruise =
      (main && directed
        ? 50
        : rolling
          ? top - jam * (main ? 22 : 40)
          : top - jam * (top - 3)) * rules.pace;
    const lines: number[] = [];
    if (id === 3 && rules.block) lines.push(alongNear(rules.block.from));
    if (main && !rules.closed.length && !goes(id)) lines.push(stopLine(id));

    // Beside a blocked lane, drivers take turns and let one vehicle in.
    const beside = main ? lanes[id ^ 1] : undefined;
    if (main) patience[id] -= seconds;
    const guest =
      beside && patience[id] < 0
        ? beside.movers.find((mover) => waiting(id ^ 1, mover, rules))
        : undefined;

    movers.forEach((mover, i) => {
      const front = mover.along + mover.long;
      const ahead = movers[i - 1];
      let gap = ahead ? ahead.along - front : Infinity;
      let limit = Infinity;
      for (const line of lines)
        if (front <= line) limit = Math.min(limit, line);
      // Buses and jeepneys pull up for passengers.
      const stop = stops[id];
      if (
        stop &&
        !closed &&
        (mover.kind === 'bus' || mover.kind === 'jeepney')
      ) {
        if (mover.dwell === undefined && front <= stop) {
          limit = Math.min(limit, stop);
          if (stop - front < 3 && mover.speed < 3)
            mover.dwell = 2 + chance(mover.seed + 0.6) * 2.5;
        } else if (mover.dwell && mover.dwell > 0) {
          mover.dwell -= seconds;
          limit = front;
        }
      }
      gap = Math.min(gap, limit - front);
      if (guest && front < guest.along + 2)
        gap = Math.min(gap, guest.along - front);
      const loaded = mover.kind === 'truck' ? 0.55 : 1;
      const pace = mover.kind === 'motorcycle' ? 1.2 : loaded;
      // Everyone slows down for the pothole.
      const hole = alongNear(repair.hole) - front;
      const careful =
        id === 3 && road.damage > 1 && !rules.block && hole > -40 && hole < 26;
      const target = mover.stalled
        ? 0
        : Math.min(
            Math.max(3, cruise * pace) * (careful ? 0.3 : 1),
            Math.max(0, gap - (limit - front === gap ? 1 : 5)) * 1.6,
          );
      mover.braking = target < mover.speed - 1 || target < 2;
      mover.speed +=
        (target - mover.speed) * Math.min(1, seconds * (gap < 8 ? 6 : 2.5));
      const to = Math.min(
        mover.along + mover.speed * seconds,
        ahead ? ahead.along - mover.long - 1 : Infinity,
        limit - mover.long,
      );
      mover.along = Math.max(mover.along, to);
      mover.shift -=
        Math.sign(mover.shift) * Math.min(Math.abs(mover.shift), seconds * 14);
      if (
        id === 3 &&
        mover.along + mover.long / 2 > alongNear(repair.hole) &&
        mover.along < alongNear(repair.hole)
      ) {
        if (mover.kind === 'truck') road.damage = Math.max(road.damage, 1);
        else if (mover.kind === 'bus' && road.damage === 1) road.damage = 2;
      }
    });
    while (movers.length && movers[0].along > length) movers.shift();

    // Vehicles stuck in the blocked lane move over when there is room.
    if (beside)
      for (const mover of [...movers]) {
        if (!waiting(id, mover, rules) || beside.movers.length > 60) continue;
        const place = beside.movers.findIndex((one) => one.along < mover.along);
        const at = place < 0 ? beside.movers.length : place;
        const leader = beside.movers[at - 1];
        const follower = beside.movers[at];
        if (leader && leader.along - mover.along - mover.long < 3) continue;
        if (
          follower &&
          mover.along - follower.along - follower.long <
            3 + follower.speed * 0.35
        )
          continue;
        movers.splice(movers.indexOf(mover), 1);
        mover.shift = ayala.lanes[id] - ayala.lanes[id ^ 1];
        mover.speed = Math.max(mover.speed, 6);
        beside.movers.splice(at, 0, mover);
        patience[id ^ 1] = 1.6;
        break;
      }

    const last = movers.at(-1);
    const room = last ? last.along : Infinity;
    const heavy = id === 3 ? convoy[0] : undefined;
    const spread = busway ? 420 : 150 * Math.max(0.04, 1 - full);
    const wait = heavy ? 6 : 9 + chance(seed) * spread;
    if (!closed && room > wait) {
      if (heavy) convoy = convoy.slice(1);
      const from = main ? fleet : highway;
      enter(
        lanes[id],
        heavy ??
          (busway ? 'bus' : from[Math.floor(chance(seed + 0.5) * from.length)]),
        cruise,
      );
    }
  }

  /** Motorcycles pass between the lanes and wait at the front. */
  function filter(target: Lane, seconds: number, full: number, rules: Rules) {
    const { movers, length } = target;
    const [[x, , z]] = target.way;
    const main = target.way[0][2] === target.way[1][2];
    // The lanes on both sides, on Ayala Avenue only
    const beside = !main ? [] : z < ayala.median ? [0, 1] : [2, 3];
    const line =
      main && !rules.closed.length && !beside.some(goes)
        ? stopLine(beside[0])
        : Infinity;
    const top = (main ? 50 : 62) * (1 - full * 0.25) * rules.pace;
    movers.forEach((mover, i) => {
      const front = mover.along + mover.long;
      const ahead = movers[i - 1];
      const limit = Math.min(
        ahead ? ahead.along - 2 : Infinity,
        front <= line ? line : Infinity,
      );
      const pace = top * (0.8 + chance(mover.seed + 0.35) * 0.5);
      const goal = Math.min(pace, Math.max(0, limit - front) * 1.8);
      mover.braking = goal < mover.speed - 1 || goal < 2;
      mover.speed += (goal - mover.speed) * Math.min(1, seconds * 4);
      mover.along = Math.max(
        mover.along,
        Math.min(mover.along + mover.speed * seconds, limit - mover.long),
      );
    });
    while (movers.length && movers[0].along > length) movers.shift();
    if (beside.some((id) => rules.closed.includes(id))) return;
    if (beside.includes(3) && rules.block) return;
    const wait = 8 + chance(seed + x) * 170 * Math.max(0.2, 1 - full);
    if ((movers.at(-1)?.along ?? Infinity) > wait)
      enter(target, chance(seed + 0.5) > 0.75 ? 'delivery' : 'motorcycle', top);
  }

  const stopLine = (id: number) =>
    id < 2 ? alongFar(crossing + 16) : alongNear(crossing - 16);
  /** The lights, or the enforcers, first give people a turn. */
  const signal = () => (beat < walkTime ? 'stop' : 'go');
  /** The lane that the enforcers let through, if they are at work */
  const poured = () =>
    directed && beat >= walkTime
      ? pours[Math.floor((beat - walkTime) / pourTime)]
      : undefined;
  /** Whether a lane of Ayala Avenue may pass the crossing */
  const goes = (id: number) =>
    signal() === 'go' && (!directed || poured() === id);

  /** Whether a vehicle has reached something that will not move */
  function waiting(id: number, mover: Mover, rules: Rules) {
    if (mover.stalled || mover.along < 0 || rules.closed.includes(id ^ 1))
      return false;
    const front = mover.along + mover.long;
    const blocks: number[] = [];
    if (id === 3 && rules.block) blocks.push(alongNear(rules.block.from));
    if (broken && lanes[id].movers.includes(broken.mover))
      blocks.push(broken.mover.along);
    return blocks.some((stop) => front <= stop + 1 && stop - front < 95);
  }

  /** The distance that people leave between them, or none while it is quiet */
  function room(use: Foot, hour: number, rules: Rules) {
    const busy = {
      jog: joggers(hour) * rules.joggers,
      walk: Math.min(1, walkers(hour) * rules.crowd),
      market: Math.min(1, walkers(hour) * rules.crowd),
      shop: shoppers(hour) * rules.crowd,
      run: rules.runners,
      ride: rules.carfree ? 1 : 0,
      // Three seconds are enough to clear the road.
      cross: beat < 3 && !rules.runners ? walkers(hour) : 0,
    }[use];
    if (busy < 0.03) return Infinity;
    const [tight, loose] = spacing[use];
    return (
      tight +
      loose * chance(seed) * (use === 'cross' ? 1 : Math.max(0.06, 1 - busy))
    );
  }

  function walkIn(target: Lane, use: Foot, hour: number) {
    const pace = 0.8 + chance(seed + 0.35) * 0.45;
    const wheel = chance(seed + 0.75);
    const kind: Role =
      use === 'jog'
        ? chance(seed + 0.65) > 0.8 && hour > 6 && hour < 20
          ? 'dogWalker'
          : 'jogger'
        : use === 'run'
          ? 'runner'
          : use === 'ride'
            ? wheel < 0.45
              ? 'cyclist'
              : wheel < 0.62
                ? 'jogger'
                : strollers[seed % strollers.length]
            : passerby(hour, seed);
    const speed =
      kind === 'cyclist' ? 40 : kind === 'jogger' ? 19 : speeds[use];
    enter(target, kind, speed * (use === 'cross' ? 0.9 + pace * 0.1 : pace));
  }

  function step(seconds: number, moment: Moment) {
    clock += seconds;
    const { clock: hour, plan } = moment;
    const rules = rulesFor(moment);
    beat += seconds;
    const heavy = isHeavy(hour, rules);
    const round = directed ? walkTime + pours.length * pourTime : 20;
    if (beat >= round) {
      beat -= round;
      directed = heavy;
    } else if (directed && !heavy && beat >= walkTime) {
      // The lights take over again once people are off the road.
      directed = false;
      beat = walkTime;
    }
    if (moment.day !== today) {
      today = moment.day;
      called = false;
      convoy = [];
      if (plan.event !== 'roadwork') road.damage = 0;
    }
    if (plan.event === 'roadwork' && plan.stage === 0) {
      if (!called && moment.hour > 9.6 && moment.hour < 11) {
        called = true;
        convoy = ['truck', 'bus'];
      }
      // Whoever arrives later finds the hole already there.
      if (moment.hour > 14) road.damage = 2;
    }

    const stall = plan.encounters.find(
      (one) =>
        one.kind === 'breakdown' &&
        since(moment, one.at) > 0 &&
        since(moment, one.at) < 12,
    );
    if (stall && handled !== stall) {
      const mover = lanes[2].movers.find(
        ({ kind, along }) =>
          kind === 'jeepney' &&
          along > alongNear(230) &&
          along < alongNear(340),
      );
      if (mover) {
        handled = stall;
        mover.stalled = true;
        broken = { mover, until: clock + 15 };
      }
    }
    if (broken && clock > broken.until) {
      broken.mover.stalled = false;
      broken = undefined;
    }

    const full = traffic(hour);
    const rain = rainfall(moment);
    const sun = heat(moment);
    lanes.forEach((target, id) => {
      const { use, movers } = target;
      if (use === 'drive') return drive(id, seconds, full, rules);
      if (use === 'filter') return filter(target, seconds, full, rules);
      for (const mover of movers) {
        const caught =
          use !== 'cross' &&
          coverOf(mover.kind as Role, mover.seed, rain, sun) === 'bag';
        mover.along += (caught ? 22 : mover.speed) * seconds;
      }
      if (movers.some((mover) => mover.along > target.length))
        target.movers = movers.filter((mover) => mover.along <= target.length);
      const wait = room(use, hour, rules);
      if (Math.min(...target.movers.map(({ along }) => along)) > wait)
        walkIn(target, use, hour);
    });
  }

  return {
    lanes,
    road,
    step,
    /** Whether vehicles have a red light and people may cross */
    crossing: () => signal() === 'stop',
    /** Whether enforcers direct the crossing, and the lane that they let go */
    enforcers: () => ({ directed, lane: poured() }),
    /** Fills the picture as if this moment had been going on for a while. */
    settle(moment: Moment) {
      for (const target of lanes) target.movers = [];
      broken = undefined;
      beat = 0;
      directed = isHeavy(moment.clock, rulesFor(moment));
      for (let i = 0; i < 260; i++) step(0.2, moment);
      // People are slow, so put them along the whole way at once.
      const rules = rulesFor(moment);
      for (const target of lanes) {
        const { use, movers, length } = target;
        if (use === 'drive' || use === 'filter' || use === 'cross') continue;
        movers.length = 0;
        for (;;) {
          const from = movers.length ? movers.at(-1)!.along : 0;
          const along = from + room(use, moment.clock, rules);
          if (along > length) break;
          walkIn(target, use, moment.clock);
          movers.at(-1)!.along = along;
        }
      }
    },
  };
}
