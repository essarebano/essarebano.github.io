import type { Rules } from './calendar.ts';
import { chance, headings, type Heading } from './list.ts';
import { ayala } from './makati.ts';
import type { Lane, Mover } from './life.ts';
import type { Vehicle } from './vehicles.ts';

type Point = readonly [x: number, z: number];
const garage: Point = [626, -377];
const barrier = -262;
const wayIn: Point[] = [[606, barrier], [606, garage[1]], garage];
const wayOut: Point[] = [
  [610, garage[1]],
  [610, barrier],
];
const east = 900;

/**
 * One family of the village and their car. It turns out of the traffic, shows
 * its sticker at the gate and parks at home. Later it drives out again.
 */
export function createResident() {
  const car = {
    kind: 'suv' as Vehicle,
    seed: 2.2,
    x: garage[0],
    z: garage[1],
    heading: headings.right as Heading,
    braking: false,
    /** Out in the city, where nobody sees it */
    away: false,
    /** The boom at the gate, from 0 to 1 */
    lift: 0,
    /** Waiting for the guard */
    waiting: false,
  };
  let way: Point[] = [];
  let timer = 12;
  let shown = 0;
  let round = 1;

  function roll(seconds: number) {
    const [x, z] = way[0];
    const dx = x - car.x;
    const dz = z - car.z;
    const long = Math.hypot(dx, dz);
    const reach = 17 * seconds;
    if (Math.abs(dx) + Math.abs(dz) > 0.5)
      car.heading =
        Math.abs(dx) > Math.abs(dz)
          ? dx > 0
            ? headings.right
            : headings.left
          : dz > 0
            ? headings.near
            : headings.away;
    if (long > reach) {
      car.x += (dx / long) * reach;
      car.z += (dz / long) * reach;
    } else {
      car.x = x;
      car.z = z;
      way = way.slice(1);
    }
  }

  function step(seconds: number, lane: Lane, rules: Rules) {
    timer -= seconds;
    const open = car.waiting && shown > 2.4;
    const near = Math.abs(car.z - barrier) < 22 && Math.abs(car.x - 608) < 6;
    const goal = !car.away && (open || (near && !car.waiting)) ? 1 : 0;
    car.lift += Math.max(-seconds, Math.min(seconds, goal - car.lift));
    car.braking = car.waiting;

    if (car.away) {
      if (timer > 0 || rules.closed.includes(0)) return;
      // The next car that passes the gate belongs here.
      const at = lane.movers.findIndex(
        ({ kind, along, long }) =>
          (kind === 'car' || kind === 'suv' || kind === 'taxi') &&
          Math.abs(east - along - long / 2 - 610) < 6,
      );
      if (at < 0) return;
      const [mover] = lane.movers.splice(at, 1);
      Object.assign(car, {
        kind: mover.kind,
        seed: mover.seed,
        x: east - mover.along - mover.long / 2,
        z: ayala.lanes[0],
        away: false,
      });
      way = wayIn;
      shown = 0;
      return;
    }
    if (!way.length) {
      // At home, or at the avenue and looking for a gap
      if (car.x === garage[0]) {
        if (timer < 0 && !rules.closed.length) {
          way = wayOut;
          shown = 0;
        }
        return;
      }
      join(lane, rules);
      return;
    }
    const gate = way[0][1] === barrier && Math.abs(car.z - barrier) < 16;
    if (gate && car.lift < 0.95) {
      car.waiting = true;
      shown += seconds;
      return;
    }
    car.waiting = false;
    roll(seconds);
    if (!way.length && car.x === garage[0]) timer = 18 + chance(++round) * 30;
  }

  function join(lane: Lane, rules: Rules) {
    if (rules.closed.includes(0)) return;
    const long = car.kind === 'suv' ? 25 : 23;
    const along = east - car.x - long / 2;
    const free = lane.movers.every(
      (mover) =>
        mover.along > along + long + 6 || mover.along + mover.long < along - 18,
    );
    if (!free) return;
    const at = lane.movers.findIndex((mover) => mover.along < along);
    const mover: Mover = {
      seed: car.seed,
      kind: car.kind,
      long,
      along,
      speed: 9,
      braking: false,
      shift: car.z - ayala.lanes[0],
      stalled: false,
    };
    lane.movers.splice(at < 0 ? lane.movers.length : at, 0, mover);
    car.away = true;
    timer = 14 + chance(++round) * 24;
  }

  return {
    car,
    step,
    settle() {
      way = [];
      timer = 10;
      Object.assign(car, {
        x: garage[0],
        z: garage[1],
        away: false,
        waiting: false,
        lift: 0,
        heading: headings.right,
      });
    },
  };
}
