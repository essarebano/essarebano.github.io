import {
  flood,
  heat,
  impassable,
  isStorm,
  rainfall,
  repair,
  rulesFor,
  since,
  underpass,
  type Moment,
  type Rules,
} from './calendar.ts';
import { createCrowd, type Stop, type Street } from './crowd.ts';
import { chance, headings, wrap, type Heading } from './list.ts';
import {
  ayala,
  busStops,
  crossing,
  edsa,
  edsaHeight,
  paths,
  railway,
  shore,
} from './makati.ts';
import { curve } from './palette.ts';
import type { Role } from './people.ts';
import { createResident } from './resident.ts';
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
  /** The engine drowned. It waits with the hazard lights on, or is pushed. */
  drowned?: boolean;
  /** Seconds left at the bus stop. Undefined until it gets there. */
  dwell?: number;
  /** People who can still get on and off */
  room?: { on: number; off: number };
  /** A digger or a mixer on its way home */
  done?: boolean;
}
type Point = readonly [x: number, y: number, z: number];
export interface Lane {
  /** A filter is the gap between two lanes, where motorcycles squeeze by. */
  use: 'drive' | 'filter' | 'jog' | 'run' | 'ride';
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

type Foot = 'jog' | 'run' | 'ride';
/**
 * The order in which enforcers let each lane go, one at a time. Filipinos call
 * this buhos, to pour. People cross first.
 */
export const pours = [3, 0, 2, 1];
const pourTime = 7;
const walkTime = 7;
/** The least distance between two people, and what a quiet hour adds to it */
const spacing: Record<Foot, readonly [number, number]> = {
  jog: [22, 280],
  run: [11, 150],
  ride: [20, 60],
};
const speeds: Record<Foot, number> = {
  jog: 17,
  run: 27,
  ride: 13,
};

/** Where the floating car ends up, in front of the underpass */
export const adrift = { lane: 5, z: -146 };
/** The two people who push a drowned car */
export const pushers = [930, 931];
/** The digger and the mixer work here, at the end of the closed stretch. */
export const workSpot = repair.to - 16;
const trainDoors = [-404, -393, -371, -360, -349, -327, -316, -305];
/** A train every 26 seconds. It slows into the station, waits and leaves. */
export function trainAt(track: number, clock: number) {
  const age = wrap(clock + track * 13, 26) / 26;
  const inward = 1 - (1 - Math.min(1, age / 0.38)) ** 2;
  const outward = Math.max(0, (age - 0.6) / 0.4) ** 2;
  const travel = -900 + inward * 960 + outward * 1000;
  return {
    z: track ? -300 - travel : -420 + travel,
    open: age > 0.39 && age < 0.54,
  };
}

/** Rush hours and floods are too much for the traffic lights. */
const isHeavy = (hour: number, rules: Rules) =>
  !rules.closed.length &&
  (traffic(hour) * rules.traffic > 0.85 || rules.pace < 0.6);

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
    // Runners turn around at the plaza and go back the way they came.
    lane(
      'jog',
      [west, 1.2, paths.park - 3],
      [350, 1.2, paths.park - 3],
      [350, 1.2, paths.park + 3],
      [west, 1.2, paths.park + 3],
    ),
    ...[-206, -200, -194, -189].map((z) => right('run', z, east, 0)),
    right('ride', -194, east, 0),
    right('ride', -206, east, 0),
    left('ride', -230, east, 0),
    left('ride', -243, east, 0),
    left('filter', (ayala.lanes[0] + ayala.lanes[1]) / 2, east, 0),
    right('filter', (ayala.lanes[2] + ayala.lanes[3]) / 2, east, 0),
    ...[467, 481].map((x) => lane('filter', [x, 0, north], [x, 0, south])),
    ...[549, 563].map((x) => lane('filter', [x, 0, south], [x, 0, north])),
  ];
  const stops: Record<number, number> = {
    3: alongNear(busStops.avenue),
    4: busStops.terminal - north,
  };
  /** The road breaks when a heavy vehicle rolls over the weak spot. */
  const road: {
    damage: number;
    /** The digger or the mixer at work in the closed lane */
    parked?: Vehicle;
    /** One of them is passing the barriers. */
    passing: { from: boolean; to: boolean };
  } = { damage: 0, passing: { from: false, to: false } };
  const crowd = createCrowd(start);
  const trainRoom = railway.tracks.map(() => ({ on: 0, off: 0 }));
  const resident = createResident();
  /** The overloaded truck, and the bus right behind it */
  let convoy: Vehicle[] = [];
  let called = false;
  let today = -1;
  let broken: { mover: Mover; until: number } | undefined;
  let handled: object | undefined;
  /** The one driver who thought that the water was not that deep */
  let brave: Mover | undefined;
  /** A car with a drowned engine on the avenue, and when the next one stops */
  let towed: Mover | undefined;
  let nextTow = 0;
  let pushing = false;
  /** Water covers the lowest part of EDSA. */
  let blocked = false;
  /** It rains too hard for the drains. */
  let storm = false;
  /** Seconds until the next driver lets someone in */
  const patience = [0, 0, 0, 0];

  function createMover(kind: Mover['kind'], speed: number): Mover {
    const long = kind in lengths ? lengths[kind as Vehicle] : 4;
    return {
      seed: seed++,
      kind,
      long,
      along: -long,
      speed,
      braking: false,
      shift: 0,
      stalled: false,
    };
  }
  const enter = (target: Lane, kind: Mover['kind'], speed: number) =>
    target.movers.push(createMover(kind, speed));
  const isCrew = ({ kind }: Mover) => kind === 'digger' || kind === 'mixer';
  /** The machine that the road crew needs now */
  let wanted: 'digger' | 'mixer' | undefined;
  /** Whether the last car has left a lane of the avenue */
  const isEmpty = (id: number) =>
    !lanes[id].movers.length &&
    !lanes.some(
      ({ use, way, movers }) =>
        use === 'filter' &&
        movers.length > 0 &&
        way[0][2] === way[1][2] &&
        way[0][2] < ayala.median === id < 2,
    );
  /** Whether the last runner or cyclist has left it */
  const isClear = (id: number) =>
    !lanes.some(
      ({ use, movers }) =>
        movers.length > 0 && (use === 'ride' || (use === 'run' && id > 1)),
    );

  function drive(id: number, seconds: number, full: number, rules: Rules) {
    const { movers, length } = lanes[id];
    const main = id < 4;
    const closed = rules.closed.includes(id);
    const gang = id === 3 ? wanted : undefined;
    const busway = busways.includes(id);
    // In a jam, each lane of EDSA rolls for a while and then stops again.
    // Past the water the road is empty, and the last ones hurry out of it.
    const leaving = !main && blocked;
    const jam =
      closed || busway || leaving ? 0 : Math.max(0, (full - 0.7) / 0.3);
    const rolling =
      main || leaving || Math.sin(clock * 0.42 + id * 1.9) > -0.35;
    const top = main ? 56 : 74;
    const cruise =
      (main && directed
        ? 50
        : rolling
          ? top - jam * (main ? 22 : 40)
          : top - jam * (top - 3)) *
      (leaving ? Math.max(0.7, rules.pace) : rules.pace);
    const lines: number[] = [];
    if (main && !closed && !goes(id)) lines.push(stopLine(id));
    if (!main && blocked) lines.push(waterLine(id < 7));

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
      if (mover === brave) limit = adrift.z - north + mover.long / 2;
      // Whoever is ahead of it still gets through.
      else if (!brave || id !== adrift.lane || mover.along < brave.along)
        for (const line of lines)
          if (front <= line) limit = Math.min(limit, line);
      if (mover === towed) limit = Math.min(limit, alongNear(436));
      // Leave room for the people behind it.
      if (ahead && ahead === towed) gap -= 9;
      if (id === 3 && !isCrew(mover) && rules.block) {
        const wall = alongNear(rules.block.from);
        if (front <= wall) limit = Math.min(limit, wall);
      }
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
      const helped = pushers.every((who) => crowd.here('casual' + who));
      const target =
        mover.stalled || (mover === towed && !(helped && pushing))
          ? 0
          : mover === towed
            ? Math.min(6, Math.max(0, gap - 5))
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
      const moved = Math.max(0, to - mover.along);
      mover.along += moved;
      // Nothing on wheels slides sideways, so it steers over as it rolls.
      mover.shift -=
        Math.sign(mover.shift) * Math.min(Math.abs(mover.shift), moved * 0.5);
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
    if (gang) {
      const at = movers.findIndex(
        (mover) =>
          mover.kind === gang &&
          !mover.done &&
          mover.along + mover.long / 2 > alongNear(workSpot),
      );
      if (at >= 0) {
        movers.splice(at, 1);
        road.parked = gang;
      }
    }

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
    const spread = busway
      ? 420
      : (150 * Math.max(0.04, 1 - full)) / rules.traffic;
    const daring =
      id === adrift.lane && blocked && storm && !brave ? 'car' : undefined;
    const wait = heavy || daring ? 6 : 9 + chance(seed) * spread;
    if (!closed && room > wait && (!main || isClear(id))) {
      if (heavy) convoy = convoy.slice(1);
      const from = main ? fleet : highway;
      enter(
        lanes[id],
        heavy ??
          daring ??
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
      main && !beside.some((id) => rules.closed.includes(id) || goes(id))
        ? stopLine(beside[0])
        : !main && blocked
          ? waterLine(x < edsa.middle)
          : Infinity;
    const top =
      (main ? 50 : 62) *
      (1 - full * 0.25) *
      (!main && blocked ? Math.max(0.7, rules.pace) : rules.pace);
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
    if (main && !isClear(beside[0])) return;
    const wait = 8 + chance(seed + x) * 170 * Math.max(0.2, 1 - full);
    if ((movers.at(-1)?.along ?? Infinity) > wait)
      enter(target, chance(seed + 0.5) > 0.75 ? 'delivery' : 'motorcycle', top);
  }

  /** Where traffic from the north or from the south stops for the water */
  const waterLine = (southbound: boolean) =>
    southbound ? shore.north - north : south - shore.south;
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
    if (
      mover.stalled ||
      isCrew(mover) ||
      mover.along < 0 ||
      rules.closed.includes(id ^ 1)
    )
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
    const { closed, carfree } = rules;
    const busy = {
      jog: joggers(hour) * rules.joggers,
      run: closed.every(isEmpty) ? rules.runners : 0,
      // Everyone has to be off the road again by 10:00.
      ride: carfree && hour < 8.8 && closed.every(isEmpty) ? 1 : 0,
    }[use];
    if (busy < 0.03) return Infinity;
    const [tight, loose] = spacing[use];
    return tight + loose * chance(seed) * Math.max(0.06, 1 - busy);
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
          : wheel < 0.45
            ? 'cyclist'
            : wheel < 0.62
              ? 'jogger'
              : strollers[seed % strollers.length];
    const speed =
      kind === 'cyclist' ? 40 : kind === 'jogger' ? 19 : speeds[use];
    enter(target, kind, speed * pace);
  }

  function step(seconds: number, moment: Moment, instant = false) {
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

    wade(moment, rules);
    const water = Math.max(flood(moment), underpass(moment));
    // Everyone is on the road at once when it floods.
    const full = Math.max(traffic(hour), water * 0.96) * rules.traffic;
    const rain = rainfall(moment);
    const sun = heat(moment);
    const stops = [stopAt(3, 'busAvenue'), stopAt(4, 'busTerminal')];
    const street: Street = {
      hour: moment.hour,
      rules,
      walkers: walkers(hour),
      shoppers: shoppers(hour),
      rain,
      sun,
      crossing: rules.carfree
        ? [0, 1, 2, 3].every(isEmpty)
        : signal() === 'stop' && beat < 2.4,
      barred: rules.barred,
      stops: [...stops, ...railway.tracks.map(platform)].filter(
        (stop) => stop !== undefined,
      ),
      flood: flood(moment),
      shut: [
        ...(rules.closed.includes(3) || rules.block ? ['busAvenue'] : []),
        ...(blocked && !stops[1] ? ['busTerminal'] : []),
      ],
    };
    lanes.forEach((target, id) => {
      const { use, movers } = target;
      if (use === 'drive') return drive(id, seconds, full, rules);
      if (use === 'filter') return filter(target, seconds, full, rules);
      for (const mover of movers) mover.along += mover.speed * seconds;
      // Whoever is still on the avenue at 10:00 finds the sidewalk.
      if (use === 'ride' && !rules.carfree)
        target.movers = movers.filter((mover) => {
          const kind = mover.kind as Role;
          if (kind === 'cyclist') return true;
          const place = placeOf(target, mover.along);
          if (place.x > -200 && place.x < 860)
            crowd.join(kind, mover.seed, place, street);
          return false;
        });
      if (movers.some((mover) => mover.along > target.length))
        target.movers = movers.filter((mover) => mover.along <= target.length);
      const wait = room(use, hour, rules);
      if (Math.min(...target.movers.map(({ along }) => along)) > wait)
        walkIn(target, use, hour);
    });
    crew(moment, instant);
    resident.step(seconds, lanes[0], rules);
    if (!instant) crowd.step(seconds, street);
    return street;
  }

  /** What the water does to the traffic */
  function wade(moment: Moment, rules: Rules) {
    const depth = underpass(moment);
    const { rain } = moment.plan;
    const raining =
      rain === 'flood' ||
      (typeof rain === 'object' && since(moment, rain.to) < 0);
    storm = isStorm(moment) && raining && rainfall(moment) > 0;
    if (brave && !lanes[adrift.lane].movers.includes(brave)) brave = undefined;
    if (!brave && storm && depth > impassable)
      // The first car in line drives on. Nobody follows it.
      brave = lanes[adrift.lane].movers.find(
        ({ kind, along, long }) =>
          (kind === 'car' || kind === 'suv') &&
          along + long < waterLine(true) &&
          along > -long,
      );
    blocked = depth > impassable;
    if (brave) {
      brave.drowned =
        depth > impassable &&
        brave.along + brave.long / 2 > adrift.z - north - 2;
      if (!storm && depth <= impassable) brave = undefined;
    }

    const deep = flood(moment);
    if (towed && pushing) {
      const gone = !lanes[3].movers.includes(towed);
      const front = towed.along + towed.long;
      if (deep < 0.3 || gone || front > alongNear(430)) {
        pushing = false;
        // They get back in before the engine starts.
        nextTow = clock + 4;
      }
      return;
    }
    if (clock < nextTow) return;
    if (towed) {
      towed.drowned = false;
      towed = undefined;
      nextTow = clock + 25;
      return;
    }
    if (deep < 0.6 || rules.block || rules.closed.length) return;
    towed = lanes[3].movers.find(
      ({ kind, along, long }) =>
        (kind === 'car' || kind === 'taxi') &&
        along > alongNear(crossing + 14) &&
        along + long < alongNear(busStops.avenue - 60),
    );
    if (towed) towed.drowned = pushing = true;
  }

  /** Brings the digger or the mixer when there is work for it. */
  function crew({ plan, hour }: Moment, instant: boolean) {
    const { event, stage } = plan;
    wanted = undefined;
    if (event === 'roadwork')
      if (stage === 1 && hour > 17.6 && hour < 26.4) wanted = 'mixer';
      else if (stage === 0 ? hour > 20 : stage === 1 && hour <= 17.6)
        wanted = 'digger';
    const { movers } = lanes[3];
    if (instant) {
      road.parked = plan.stage || hour >= 22 ? wanted : undefined;
      lanes[3].movers = movers.filter((mover) => !isCrew(mover));
      convoy = convoy.filter((kind) => kind === 'truck' || kind === 'bus');
    } else if (road.parked && road.parked !== wanted) {
      const long = lengths[road.parked];
      const along = alongNear(workSpot) - long / 2;
      const at = movers.findIndex((mover) => mover.along < along);
      const mover = createMover(road.parked, 4);
      movers.splice(at < 0 ? movers.length : at, 0, {
        ...mover,
        along,
        done: true,
      });
      road.parked = undefined;
    } else if (
      wanted &&
      !road.parked &&
      !convoy.length &&
      !movers.some(({ kind, done }) => kind === wanted && !done)
    )
      convoy = [wanted];
    const passes = (x: number) =>
      movers.some(
        (mover) =>
          isCrew(mover) &&
          mover.along < alongNear(x) + 12 &&
          mover.along + mover.long > alongNear(x) - 40,
      );
    road.passing = { from: passes(repair.from), to: passes(repair.to) };
  }

  /** A bus or a jeepney with open doors, at the front of its stop */
  function stopAt(id: number, name: string): Stop | undefined {
    const mover = lanes[id].movers.find(({ dwell }) => dwell && dwell > 0);
    if (!mover) return;
    const bus = mover.kind === 'bus';
    mover.room ??= bus ? { on: 9, off: 5 } : { on: 4, off: 2 };
    // People climb into a jeepney from the back.
    const backs = bus ? [8, 34] : [mover.long + 1];
    return {
      id: name,
      room: mover.room,
      doors: backs.map((back) => {
        const { x, z } = placeOf(lanes[id], mover.along + mover.long - back);
        const step = bus ? 0 : 6;
        return id === 3
          ? { out: [x, 1, -188.5], in: [x + step, 1, z] }
          : { out: [453, 1.2, z], in: [x, 1, z + step] };
      }),
      hold: () => void (mover.dwell = Math.max(mover.dwell ?? 0, 0.5)),
    };
  }
  function platform(track: number, i: number): Stop | undefined {
    const { open } = trainAt(i, clock);
    if (!open) {
      trainRoom[i] = { on: 40, off: 11 };
      return;
    }
    const side = i ? 1 : -1;
    const y = railway.height + 2;
    return {
      id: i ? 'trainEast' : 'trainWest',
      room: trainRoom[i],
      doors: trainDoors.map((z) => ({
        out: [track + side * 9, y, z],
        in: [track, y, z],
      })),
      hold: () => undefined,
    };
  }

  return {
    lanes,
    road,
    crowd,
    resident: resident.car,
    step: (seconds: number, moment: Moment) => void step(seconds, moment),
    /** Seconds on the clock that the trains keep */
    time: () => clock,
    /** The car that floats in the underpass, and the one that is pushed */
    brave: () => (brave?.drowned ? brave : undefined),
    towed: () => (pushing ? towed : undefined),
    /** Whether the last car has left the road in front of the water */
    drained: () =>
      blocked &&
      lanes.every(
        ({ use, way, movers }, id) =>
          (use !== 'drive' && use !== 'filter') ||
          way[0][2] !== north ||
          movers.every(
            (mover) =>
              mover === brave ||
              mover.along + mover.long <= waterLine(true) + 1 ||
              id < 4,
          ),
      ),
    /** Whether vehicles have a red light and people may cross */
    crossing: () => signal() === 'stop',
    /** Whether enforcers direct the crossing, and the lane that they let go */
    enforcers: () => ({ directed, lane: poured() }),
    /** Fills the picture as if this moment had been going on for a while. */
    settle(moment: Moment) {
      for (const target of lanes) target.movers = [];
      broken = brave = towed = undefined;
      nextTow = 0;
      pushing = false;
      road.damage = 0;
      road.parked = undefined;
      today = -1;
      beat = 0;
      directed = isHeavy(moment.clock, rulesFor(moment));
      resident.settle();
      for (let i = 0; i < 260; i++) step(0.2, moment, true);
      // People are slow, so put them along the whole way at once.
      const rules = rulesFor(moment);
      for (const target of lanes) {
        const { use, movers, length } = target;
        if (use === 'drive' || use === 'filter') continue;
        movers.length = 0;
        for (;;) {
          const from = movers.length ? movers.at(-1)!.along : 0;
          const along = from + room(use, moment.clock, rules);
          if (along > length) break;
          walkIn(target, use, moment.clock);
          movers.at(-1)!.along = along;
        }
      }
      crowd.settle(step(0.01, moment, true));
      // Lines form at the stops while buses and trains come and go.
      for (let i = 0; i < 160; i++) step(0.15, moment);
    },
  };
}
export type Life = ReturnType<typeof createLife>;
