import { chance, width } from './city.ts';
import { curve } from './palette.ts';
import { passerby, type Role } from './people.ts';
import { vehicles, type Vehicle } from './sprites.ts';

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
  /** Distance traveled from the edge where it came in. */
  along: number;
  long: number;
  speed: number;
  braking: boolean;
}
export interface Lane {
  use: 'drive' | 'jog' | 'walk';
  y: number;
  direction: 1 | -1;
  movers: Mover[];
}

const margin = 60;
export const screenX = (lane: Lane, mover: Mover) =>
  Math.round(
    lane.direction > 0
      ? mover.along - margin
      : width + margin - mover.along - mover.long,
  );

// Jeepneys and buses are the most common sight.
const fleet: Vehicle[] = [
  'jeepney',
  'car',
  'motorcycle',
  'jeepney',
  'taxi',
  'bus',
  'car',
  'tricycle',
  'van',
  'jeepney',
  'bus',
  'motorcycle',
];

/** Moves the traffic and the people. It only knows distances, not pixels. */
export function createLife() {
  let seed = 1;
  let clock = 0;
  // Traffic keeps to the right, so the near lanes run to the right.
  const lanes: Lane[] = [
    { use: 'drive', y: 190, direction: -1, movers: [] },
    { use: 'drive', y: 198, direction: -1, movers: [] },
    { use: 'drive', y: 207, direction: 1, movers: [] },
    { use: 'drive', y: 215, direction: 1, movers: [] },
    { use: 'walk', y: 222, direction: 1, movers: [] },
    { use: 'walk', y: 225, direction: -1, movers: [] },
    { use: 'jog', y: 1, direction: 1, movers: [] },
    { use: 'jog', y: 4, direction: -1, movers: [] },
  ];

  function step(seconds: number, hour: number) {
    clock += seconds;
    const full = traffic(hour);
    lanes.forEach((lane, id) => {
      const { use, movers } = lane;
      const busy = { drive: full, jog: joggers(hour), walk: walkers(hour) }[
        use
      ];
      // In a jam, green lights let each lane roll for a while.
      const jam = Math.max(0, (full - 0.7) / 0.3);
      const rolling = Math.sin(clock * 0.42 + id * 1.9) > -0.35;
      const cruise = rolling ? 56 - jam * 30 : 56 - jam * 54;

      movers.forEach((mover, i) => {
        if (use === 'drive') {
          const ahead = movers[i - 1];
          const gap = ahead ? ahead.along - mover.along - mover.long : Infinity;
          const pace = mover.kind === 'motorcycle' ? 1.2 : 1;
          const target = Math.min(cruise * pace, Math.max(0, gap - 4) * 1.6);
          mover.braking = target < mover.speed - 1 || target < 2;
          mover.speed +=
            (target - mover.speed) * Math.min(1, seconds * (gap < 8 ? 6 : 2.5));
        }
        mover.along += mover.speed * seconds;
      });
      while (movers.length && movers[0].along > width + margin * 2)
        movers.shift();

      const last = movers.at(-1);
      const room = last ? last.along : Infinity;
      const loose = chance(seed) * (use === 'drive' ? 190 : 260);
      const wait =
        { drive: 7, jog: 14, walk: 22 }[use] + loose * Math.max(0.03, 1 - busy);
      if (busy > 0.03 && room > wait) {
        const kind =
          use === 'drive'
            ? fleet[Math.floor(chance(seed + 0.5) * fleet.length)]
            : use === 'jog'
              ? 'jogger'
              : passerby(hour, seed);
        const long = kind in vehicles ? vehicles[kind as Vehicle][0].length : 7;
        movers.push({
          seed: seed++,
          kind,
          long,
          along: -long,
          speed: { drive: cruise, jog: 19, walk: 8 }[use],
          braking: false,
        });
      }
    });
  }

  return {
    lanes,
    step,
    /** Fills the picture as if this hour had been going on for a while. */
    settle(hour: number) {
      for (const lane of lanes) lane.movers.length = 0;
      for (let i = 0; i < 700; i++) step(0.15, hour);
    },
  };
}
