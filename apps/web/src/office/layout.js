/** @import { OfficeState } from './state' */

// The floor plan and the moving parts of the lounge, shared by both views.
// x runs along the TV wall, z along the window wall and y points up.
export const floor = { w: 300, d: 340 };

// Centres of the uprights along the window wall and heights of its crossbars.
export const windowPosts = [73, 135, 197];
export const windowRails = [43, 89, 139];

/** The same point seen from the opposite corner of the room. */
export const across = ({ x, y, z }) => ({ x: floor.w - x, y, z: floor.d - z });

// Middle of each object that can be seen from more than one side
export const places = {
  fan: { x: 34, y: 64, z: 236 },
  couch: { x: 160, y: 34, z: 307 },
  cabinet: { x: 286, y: 84, z: 110 },
  // On the bench where things for going out live, between cabinet and door
  bag: { x: 286, y: 38, z: 189 },
  door: { x: 296, y: 71, z: 254 },
  lamp: { x: 254, y: 104, z: 311 },
  // Beside the couch, at the window end
  plant: { x: 50, y: 40, z: 312 },
  // Within reach of the couch, below the line from its seats to the TV
  table: { x: 118, y: 24, z: 240 },
  aircon: { x: 9, y: 113, z: 238 },
  switcher: { x: 4, y: 63, z: 279 },
};

/** Middle of the entry bench along its wall. */
export const bench = 187;
/** Middle of the corkboard on the TV wall, clear of the desk. */
export const cork = { x: 266, y: 109 };

// Which wall must be standing to see the front of each object. The rest can be
// used from anywhere.
const walls = {
  north: 'board calendar clock pegboard tv ps4 handheld gamepad tvNotice',
  west: 'window robot computer portrait laptop mini kvm keyboard lights aircon switcher',
  east: 'cabinet door bag',
  south: 'couch',
};
export const wallOf = Object.fromEntries(
  Object.entries(walls).flatMap(([wall, keys]) =>
    keys.split(' ').map((key) => [key, wall]),
  ),
);
/** The views at each quarter turn, starting from the desk. */
export const views = [
  'Desk and TV',
  'Desk and couch',
  'Hobby cabinet and couch',
  'TV and hobby cabinet',
];

const { sin, exp, PI, max, min } = Math;

export const swing = 2600,
  fluff = 1000;
const ajar = 0.44;
/**
 * How far the door is open and how the jacket hanging on it sways.
 * @param {OfficeState} state
 */
export function doorPose({ door, reduceMotion }, now) {
  const t = now - door.since;
  if (reduceMotion || t >= swing)
    return { angle: door.open ? ajar : 0, sway: 0 };
  const p = min(1, max(0, t / 620));
  const eased = p * p * (3 - 2 * p);
  return {
    angle: ajar * (door.open ? eased : 1 - eased),
    sway: 0.24 * sin(t / 150) * exp(-t / 850) * min(1, t / 120),
  };
}
/**
 * Height of a pillow's hop and its squash after someone fluffs the couch.
 * @param {OfficeState} state
 */
export function fluffPose({ fluffed, reduceMotion }, now, index = 0) {
  const t = now - fluffed - index * 90;
  if (reduceMotion || !(t > 0) || t >= fluff - 270) return { hop: 0, puff: 1 };
  return {
    hop: 11 * max(0, sin((PI * t) / 330)) * Number(t < 330),
    puff: 1 + 0.2 * sin(t / 55) * exp(-t / 190),
  };
}
