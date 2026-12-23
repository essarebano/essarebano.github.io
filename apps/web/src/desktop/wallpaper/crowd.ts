import type { Rules } from './calendar.ts';
import { chance, headings, type Heading } from './list.ts';
import { curve } from './palette.ts';
import { coverOf, passerby, type Pose, type Role } from './people.ts';
import {
  doorOf,
  doors,
  doorsNear,
  findWay,
  placeOfDoor,
  queues,
  wayLength,
  type Door,
  type DoorKind,
  type Spot,
  type Step,
} from './routes.ts';

export interface Position {
  x: number;
  y: number;
  z: number;
  heading: Heading;
  /** What is left of the direction between two headings, in radians */
  slant?: number;
}
/** Draws what someone brings along. It stays with them until they leave. */
export type Prop = (at: Position, here: boolean) => void;

/** A place that a scene keeps for someone, for as long as it asks for them */
export interface Post {
  key: string;
  role: Role;
  who: number;
  place: Position;
  prop?: Prop;
  /** Only the street is wide enough for a cart. */
  cart?: boolean;
  /** A private way in, from out of sight to the last point before the place */
  way?: readonly Spot[];
}
type Seat = Post & {
  stamp: number;
  here: boolean;
  /** How far the place itself moved since the last picture */
  moved: number;
};

export interface Walker extends Position {
  seed: number;
  role: Role;
  speed: number;
  /** How far they have walked, which moves their legs */
  paced: number;
  moving: boolean;
  /** To the left or right of others on the same way, from -1 to 1 */
  lean: number;
  way: Step[];
  /** The direction that they face. It turns with every step. */
  face?: number;
  state: 'aboard' | 'walk' | 'queue' | 'board' | 'post';
  /** Where they leave the picture */
  goal?: Door;
  /** The train or bus they are in, wait for or get on */
  ride?: string;
  spot?: number;
  waited: number;
  post?: Seat;
  prop?: Prop;
  key?: string;
  gone?: boolean;
  /** Set out in a flood, with rolled trousers and the shoes in one hand */
  barefoot?: boolean;
  /** Has someone on their back who would rather stay dry */
  carries?: boolean;
}

/** A bus, a jeepney or a train with its doors open */
export interface Stop {
  id: string;
  /** Pairs of points, outside and inside each door */
  doors: { out: Spot; in: Spot }[];
  /** Seats and passengers left. Shared with the vehicle. */
  room: { on: number; off: number };
  /** Asks the driver to wait a little longer */
  hold: () => void;
}
export interface Street {
  hour: number;
  rules: Rules;
  /** How busy the sidewalks and the mall are, from 0 to 1 */
  walkers: number;
  shoppers: number;
  rain: number;
  sun: number;
  /** Water on the avenue, from 0 to 1 */
  flood: number;
  /** People may start to cross the avenue now */
  crossing: boolean;
  /** A race or a parade is in the way for a long time */
  barred: boolean;
  stops: Stop[];
  /** Stops that no bus can reach today */
  shut: string[];
}

const toWork = curve([
  [4.5, 0.05],
  [6.5, 0.8],
  [9, 1],
  [10, 0.3],
  [12.6, 0.35],
  [13.4, 0.6],
  [14.5, 0.15],
  [18, 0.05],
]);
const offWork = curve([
  [6, 0],
  [11.6, 0.1],
  [12, 0.7],
  [13, 0.2],
  [16.4, 0.3],
  [17.4, 1],
  [20, 1],
  [23, 0.3],
  [26, 0.1],
  [29, 0],
]);
/** How many people come out of each kind of door, and go in */
function flows(kind: DoorKind, street: Street, out: boolean) {
  const { hour, shoppers } = street;
  const come = toWork(hour);
  const go = offWork(hour);
  switch (kind) {
    case 'office':
      return 0.02 + (out ? go : come) * 0.55;
    case 'mall':
      return (out ? 0.1 : 0) + shoppers * (out ? 1 : 1.1);
    case 'home':
      return 0.12 + (out ? come : go) * 0.45;
    case 'train':
      return 0.5 + (out ? come : go) * 1.7;
    case 'bus':
      return 0.4 + (out ? come : go) * 1.5;
    default:
      return 0.42;
  }
}

const quarters = [
  headings.right,
  headings.near,
  headings.left,
  headings.away,
] as const;
/** Far enough to the side that no screen shows it */
const outside = ({ x, z }: Position) => x < -185 || x > 860 || z > 78;
const spotOf = ({ x, y, z }: Position): Spot => [x, y, z];

/**
 * Everyone on foot. Each person comes from somewhere, such as a train, a bus,
 * an office or the edge of the picture, walks there and leaves the same way.
 */
export function createCrowd(start = 1) {
  let seed = start * 31 + 7000;
  let people: Walker[] = [];
  const posts = new Map<string, Walker>();
  let frame = 0;
  /** The next picture shows everyone in place, as if they had been there. */
  let fresh = true;
  let credit = 0;
  const taken = new Map<string, (Walker | undefined)[]>();

  function route(one: Walker, to: Spot, barred: boolean) {
    one.way = findWay(spotOf(one), to, one.lean, !barred);
    one.state = 'walk';
  }

  /** Sends someone to a door, a platform or a bus stop */
  function leave(one: Walker, goal: Door, barred: boolean) {
    giveUp(one);
    one.goal = goal;
    one.post = undefined;
    one.waited = 0;
    const spots = queues[goal.id];
    if (!spots) return route(one, placeOfDoor(goal), barred);
    const line = taken.get(goal.id) ?? [];
    taken.set(goal.id, line);
    let spot = Math.floor(chance(one.seed + 0.77) * spots.length);
    for (let i = 0; i < spots.length && line[spot]; i++)
      spot = (spot + 1) % spots.length;
    line[spot] = one;
    one.spot = spot;
    one.ride = goal.id;
    route(one, spots[spot], barred);
  }
  function giveUp(one: Walker) {
    if (one.ride && one.spot !== undefined) {
      const line = taken.get(one.ride);
      if (line?.[one.spot] === one) line[one.spot] = undefined;
    }
    one.ride = undefined;
    one.spot = undefined;
  }

  function walker(role: Role, who: number, from: Spot, speed: number): Walker {
    return {
      seed: who,
      role,
      x: from[0],
      y: from[1],
      z: from[2],
      heading: headings.right,
      speed,
      paced: chance(who) * 7,
      moving: true,
      lean: chance(who + 0.61) * 2 - 1,
      way: [],
      state: 'walk',
      waited: 0,
    };
  }

  /** Picks a door that suits this hour */
  function pick(street: Street, out: boolean, not?: Door) {
    const open = doors.filter(
      (one) =>
        one !== not &&
        !(not && not.kind === one.kind && one.kind !== 'edge') &&
        !street.shut.includes(one.id),
    );
    const weights = open.map(({ kind }) => flows(kind, street, out));
    let roll = chance(++seed + 0.13) * weights.reduce((a, b) => a + b, 0);
    return open[weights.findIndex((weight) => (roll -= weight) < 0)] ?? open[0];
  }

  /** One more person with somewhere to be */
  function setOut(street: Street) {
    const from = pick(street, true);
    const to = pick(street, false, from);
    const who = seed++;
    let role = passerby(street.hour % 24, who);
    const work = from.kind === 'office' || to.kind === 'office';
    if (work && chance(who + 0.31) < 0.8) role = 'office';
    const riding = queues[from.id] !== undefined;
    // Vendors and dogs do not ride the train.
    if ((riding || queues[to.id] || work) && !commuters.includes(role))
      role = 'casual';
    const one = walker(
      role,
      who,
      placeOfDoor(from),
      8.5 + chance(who + 0.4) * 4,
    );
    one.barefoot = street.flood > 0.3 && chance(who + 0.47) < 0.6;
    one.carries =
      one.barefoot && role === 'casual' && chance(who + 0.93) < 0.14;
    people.push(one);
    if (riding) {
      one.state = 'aboard';
      one.ride = from.id;
      one.goal = to;
    } else leave(one, to, street.barred);
    return one;
  }

  /** The nearest few doors, so that nobody comes from the other end of town */
  function doorFor(place: Position, cart: boolean, salt: number) {
    const near = doorsNear(spotOf(place)).filter(
      ({ door }) =>
        !queues[door.id] &&
        door.id !== 'mansion2' &&
        (!cart || door.kind === 'edge'),
    );
    const pickOf = cart ? 2 : 4;
    return near[Math.floor(chance(salt + 0.83) * pickOf)].door;
  }

  /**
   * Keeps a place for someone while a scene asks for them in every frame. Says
   * whether they are there yet.
   */
  function hold(post: Post, barred = false): boolean {
    const { key, role, who, place } = post;
    let one = posts.get(key);
    if (!one) {
      // Someone who has only just left turns around.
      one = people.find(
        (other) => other.key === key && other.state !== 'board',
      );
      const here = fresh || outside(place);
      if (one) giveUp(one);
      else {
        const from =
          post.way?.[0] ?? placeOfDoor(doorFor(place, !!post.cart, who));
        one = walker(role, who, here ? spotOf(place) : from, 13);
        people.push(one);
      }
      one.key = key;
      one.goal = undefined;
      one.post = { ...post, stamp: frame, here, moved: 0 };
      posts.set(key, one);
      if (!here) approach(one, barred);
      else one.state = 'post';
    }
    const seat = one.post!;
    const jump = Math.hypot(
      place.x - seat.place.x,
      place.y - seat.place.y,
      place.z - seat.place.z,
    );
    Object.assign(seat, post, { stamp: frame, moved: jump });
    one.prop = post.prop;
    if (seat.here && jump > 14 && !fresh) {
      seat.here = false;
      approach(one, barred);
    } else if (!seat.here && jump > 40) approach(one, barred);
    else if (seat.here || fresh) {
      seat.here = true;
      one.state = 'post';
      Object.assign(one, place);
      one.slant = place.slant ?? 0;
      one.face = undefined;
    }
    return seat.here;
  }
  function approach(one: Walker, barred: boolean) {
    const { place, way } = one.post!;
    const to = spotOf(place);
    if (way) {
      one.way = way.slice(1).map(([x, y, z]) => ({ x, y, z }));
      one.way.push({ x: to[0], y: to[1], z: to[2] });
      one.state = 'walk';
    } else route(one, to, barred);
    // A long way takes a quicker step.
    const long = wayLength(spotOf(one), one.way);
    one.speed = Math.min(20, Math.max(11, long / 24));
  }
  function dismiss(one: Walker, street: Street) {
    posts.delete(one.key!);
    const { way, cart } = one.post!;
    if (outside(one)) {
      one.gone = true;
      return;
    }
    one.speed = 9.5 + chance(one.seed + 0.4) * 3;
    if (way) {
      one.post = undefined;
      one.state = 'walk';
      one.goal = undefined;
      one.way = [...way].reverse().map(([x, y, z]) => ({ x, y, z }));
      return;
    }
    const salt = one.seed + Math.floor(street.hour);
    leave(one, doorFor(one, !!cart, salt), street.barred);
  }

  /** Turns someone toward where they are going, at the pace of a person */
  function turn(one: Walker, dx: number, dz: number, seconds: number) {
    if (Math.abs(dx) + Math.abs(dz) < 0.5) return;
    const goal = Math.atan2(dz, dx);
    const from = one.face ?? goal;
    const apart = Math.atan2(Math.sin(goal - from), Math.cos(goal - from));
    const reach = seconds * 9;
    const face = from + Math.max(-reach, Math.min(reach, apart));
    one.face = face;
    const quarter = Math.round(face / (Math.PI / 2));
    one.heading = quarters[((quarter % 4) + 4) % 4];
    one.slant = face - (quarter * Math.PI) / 2;
  }

  /** Walks along the way. Returns whether there is nothing left of it. */
  function walk(one: Walker, seconds: number, street: Street) {
    const wet =
      !one.post?.cart &&
      coverOf(one.role, one.seed, street.rain, street.sun) === 'bag';
    let left = seconds;
    one.moving = true;
    while (one.way.length) {
      const to = one.way[0];
      const dx = to.x - one.x;
      const dy = to.y - one.y;
      const dz = to.z - one.z;
      const long = Math.hypot(dx, dy, dz);
      if (to.cross && long > 60) {
        if (street.barred) {
          // Take the walkway instead of waiting for the last runner.
          const end = one.way.at(-1)!;
          route(one, [end.x, end.y, end.z], true);
          continue;
        }
        if (!street.crossing) {
          one.moving = false;
          turn(one, 0, dz, seconds);
          return false;
        }
      }
      const quick = to.cross || wet ? Math.max(22, one.speed) : one.speed;
      const speed = quick * (isWading(one, street.flood) ? 0.62 : 1);
      const reach = speed * left;
      turn(one, dx, dz, left);
      if (long > reach) {
        one.x += (dx / long) * reach;
        one.y += (dy / long) * reach;
        one.z += (dz / long) * reach;
        one.paced += reach;
        return false;
      }
      one.x = to.x;
      one.y = to.y;
      one.z = to.z;
      one.paced += long;
      left -= long / speed;
      one.way.shift();
    }
    return true;
  }

  function step(seconds: number, street: Street) {
    // People leave once a scene stops asking for them.
    for (const one of posts.values())
      if (one.post!.stamp < frame) dismiss(one, street);

    for (const one of people) {
      if (one.gone) continue;
      if (one.state === 'post') continue;
      if (one.state === 'aboard') {
        one.waited += seconds;
        if (street.shut.includes(one.ride!)) one.gone = true;
        continue;
      }
      if (one.state === 'queue') {
        one.moving = false;
        one.waited += seconds;
        // Nobody waits forever for a bus that cannot come.
        if (one.waited > 60 || street.shut.includes(one.ride!)) {
          const next = doorFor(one, false, one.seed + Math.floor(one.waited));
          leave(one, next, street.barred);
        }
        continue;
      }
      if (one.post && !one.post.here) {
        // Keep up with someone who moves, such as a guard on a round.
        const { place, moved } = one.post;
        const last = one.way.at(-1);
        if (last) Object.assign(last, { x: place.x, y: place.y, z: place.z });
        if (one.way.length < 2)
          one.speed = Math.max(16, Math.min(60, (moved / seconds) * 1.3));
      }
      if (!walk(one, seconds, street)) continue;
      if (one.post) {
        one.face = undefined;
        one.slant = 0;
        one.post.here = true;
        one.state = 'post';
      } else if (one.state === 'walk' && one.ride) {
        one.state = 'queue';
        one.heading = one.ride === 'trainEast' ? headings.left : headings.right;
        if (one.ride === 'busAvenue') one.heading = headings.away;
        one.slant = 0;
        one.face = undefined;
      } else one.gone = true;
    }

    for (const stop of street.stops) serve(stop, street);
    people = people.filter((one) => !one.gone);

    // More people come out as the street gets busier.
    const want = wanted(street);
    credit = Math.min(3, credit + seconds * (1 + want / 16));
    let trips = 0;
    for (const one of people) if (!one.key && one.state !== 'aboard') trips++;
    for (; credit > 1; credit--)
      if (trips < want && people.length < 700) {
        const one = setOut(street);
        if (one.state !== 'aboard') trips++;
        else if (
          people.filter(
            ({ state, ride }) => state === 'aboard' && ride === one.ride,
          ).length > 14
        )
          one.gone = true;
      }
  }
  const wanted = ({ walkers, shoppers, rules }: Street) =>
    Math.round((14 + 210 * walkers + 34 * shoppers) * rules.crowd);

  /** People get off first, then the ones who wait nearby get on. */
  function serve(stop: Stop, street: Street) {
    const { id, room } = stop;
    for (const one of people) {
      if (one.ride !== id || one.gone) continue;
      if (one.state === 'aboard' && room.off > 0) {
        room.off--;
        const exit = stop.doors[one.seed % stop.doors.length];
        [one.x, one.y, one.z] = exit.in;
        one.ride = undefined;
        leave(one, one.goal!, street.barred);
        const [x, y, z] = exit.out;
        one.way = [
          { x, y, z },
          ...findWay(exit.out, lastOf(one), one.lean, !street.barred),
        ];
        stop.hold();
      } else if (one.state === 'queue' && room.on > 0) {
        const near = stop.doors
          .map((entry) => ({
            entry,
            long: Math.hypot(entry.out[0] - one.x, entry.out[2] - one.z),
          }))
          .sort((a, b) => a.long - b.long)[0];
        if (near.long > 46) continue;
        room.on--;
        const ride = one.ride;
        giveUp(one);
        one.ride = ride;
        one.state = 'board';
        one.speed = 16;
        one.way = [near.entry.out, near.entry.in].map(([x, y, z]) => ({
          x,
          y,
          z,
        }));
        stop.hold();
      } else if (one.state === 'board') stop.hold();
    }
  }
  const lastOf = ({ way }: Walker): Spot => {
    const { x, y, z } = way.at(-1)!;
    return [x, y, z];
  };

  /** Takes in someone who walked on the avenue until now */
  function join(role: Role, who: number, at: Position, street: Street) {
    const one = walker(role, who, spotOf(at), 12);
    people.push(one);
    leave(one, doorFor(at, false, who), street.barred);
  }

  function settle(street: Street) {
    people = [];
    posts.clear();
    taken.clear();
    fresh = true;
    credit = 0;
    // Start everyone somewhere along the way.
    for (let i = wanted(street); i > 0; i--) {
      const one = setOut(street);
      if (one.state === 'aboard') {
        one.ride = undefined;
        leave(one, one.goal!, street.barred);
      }
      const long = wayLength(spotOf(one), one.way);
      const calm = { ...street, crossing: true, barred: false };
      if (walk(one, (long / one.speed) * chance(seed + 0.9) * 0.9, calm))
        one.gone = true;
    }
    people = people.filter((one) => !one.gone);
  }

  return {
    /** Everyone who can be seen, except people at their posts */
    walking: () =>
      people.filter(({ state }) => state !== 'aboard' && state !== 'post'),
    all: () => people.filter(({ state }) => state !== 'aboard'),
    hold,
    join,
    step,
    settle,
    begin: () => void frame++,
    end: () => void (fresh = false),
    isFresh: () => fresh,
    here: (key: string) => posts.get(key)?.post?.here ?? false,
  };
}
export type Crowd = ReturnType<typeof createCrowd>;

/** Whether someone stands in the water on Ayala Avenue */
export const isWading = ({ y, z }: Position, flood: number) =>
  flood > 0.6 && y < 1.4 && z < -166 && z > -262;

const commuters: Role[] = ['student', 'office', 'nurse', 'casual', 'child'];
export const poseOf = (one: Walker): Pose =>
  !one.moving ? 'stand' : one.speed > 15 ? 'run' : 'walk';
export { doorOf };
