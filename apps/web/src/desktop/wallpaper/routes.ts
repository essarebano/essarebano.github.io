import { boxSize, createList } from './list.ts';
import {
  buildCity,
  busStops,
  crossing,
  entrances,
  mall,
  railway,
  stairs,
  walkway,
} from './makati.ts';

/**
 * The ways that people walk. A point has a place, and how far to each side
 * people spread out so that they do not walk in single file.
 */
export type Spot = readonly [x: number, y: number, z: number];
type Node = readonly [
  x: number,
  y: number,
  z: number,
  wideX?: number,
  wideZ?: number,
];
export interface Step {
  x: number;
  y: number;
  z: number;
  /** Over the avenue at the crossing, so wait for a turn first */
  cross?: boolean;
}

export type DoorKind =
  'edge' | 'office' | 'mall' | 'home' | 'work' | 'train' | 'bus';
export interface Door {
  id: string;
  kind: DoorKind;
  /** The point out of sight, or the platform for a train or a bus */
  node: string;
}

const nodes: Record<string, Node> = {};
const links: [string, string][] = [];
export const doors: Door[] = [];

function row(
  name: string,
  y: number,
  z: number,
  xs: number[],
  wideX = 0,
  wideZ = 3,
) {
  xs.forEach((x, i) => {
    nodes[name + x] ??= [x, y, z, wideX, wideZ];
    if (i) links.push([name + xs[i - 1], name + x]);
  });
}
function chain(...names: string[]) {
  for (let i = 1; i < names.length; i++) links.push([names[i - 1], names[i]]);
}
function door(kind: DoorKind, id: string, node: Node, ...near: string[]) {
  nodes[id] = node;
  for (const one of near) links.push([id, one]);
  doors.push({ id, kind, node: id });
}

// Both sidewalks of Ayala Avenue. The near one passes behind the bus stop.
const offices = [
  -240, -180, -130, -60, -2, 56, 98, 138, 182, 202, 226, 280, 338, 388, 430,
  477, 515, 553, 586, 608, 680, 760, 880,
];
row('n', 1, -258.5, offices);
row(
  's',
  1,
  -178,
  [
    -240, -180, -120, -60, 0, 60, 120, 170, 202, 240, 290, 332, 342, 368, 392,
    430, 477, 515, 553, 586, 640, 671, 730, 790, 880,
  ],
);
for (const x of [342, 368, 392]) nodes['s' + x] = [x, 1, -172.6, 0, 1];
nodes.crossNear = [crossing, 0.5, -185, 5, 0];
nodes.crossFar = [crossing, 0.5, -253, 5, 0];
chain('s202', 'crossNear', 'crossFar', 'n202');

// The park
row(
  'k',
  1.2,
  -140,
  [-240, -180, -120, -60, 0, 60, 110, 160, 202, 250, 300, 350],
);
nodes.gate = [202, 1.2, -164, 5, 0];
chain('s202', 'gate', 'k202');
row('l', 1.1, -14, [-240, -180, -120, -60, 0, 60, 110, 170]);
Object.assign(nodes, {
  w0: [262, 1.2, -128, 3, 0],
  w1: [306, 1.2, -96, 3, 0],
  w2: [265, 1.2, -62, 3, 0],
  w3: [218, 1.2, -27, 3, 0],
  w4: [252, 1.2, 8, 3, 0],
  lawn: [-64, 1, -76, 3, 0],
} satisfies Record<string, Node>);
chain('k250', 'w0', 'w1', 'w2', 'w3', 'w4');
chain('l170', 'w3');
chain('k-60', 'lawn', 'l-60');

// The plaza, and the bus terminal behind it
Object.assign(nodes, {
  q0: [365, 0.8, -152, 2, 0],
  q1: [355, 0.6, -130, 3, 0],
  q2: [357, 0.4, -100, 2, 0],
  between: [367, 0.4, -76, 1.5, 0],
  q3: [361, 0.4, -44, 2, 0],
  q4: [344, 0.4, 2, 3, 0],
  r1: [391, 0.4, -114, 2, 0],
  r2: [391, 0.4, -62, 2, 0],
  r3: [391, 0.4, -10, 2, 0],
  t0: [430, 0.6, -150, 3, 0],
  t1: [445, 1.2, -128, 3, 0],
  t2: [445, 1.2, -72, 3, 0],
  t3: [445, 1.2, -12, 3, 0],
  foot: [404, 1, -118.6, 3, 0],
  corner: [415, 1, -119.5, 2, 1],
} satisfies Record<string, Node>);
chain('s368', 'q0', 'k350', 'q1', 'q0');
chain('q1', 'q2', 'between', 'q3', 'q4');
chain('q2', 'r1', 'r2', 'r3', 'q3');
chain('foot', 'r1');
chain('s430', 't0', 't1', 't2', 't3', 'r3');
chain('foot', 'corner', 't0');

// Up the stairs, over the avenue and into the station
const deck = walkway.height;
const floor = railway.height + 2;
Object.assign(nodes, {
  top: [404, deck, -152, 2.5, 0],
  bridge: [walkway.x, deck, -165, 2.5, 0],
  // Close enough together that everyone up there finds the way down
  span1: [walkway.x, deck, -203, 2.5, 0],
  span2: [walkway.x, deck, -241, 2.5, 0],
  turn: [walkway.x, deck, walkway.back, 2.5, 2.5],
  span3: [438, deck, walkway.back, 0, 2.5],
  hall: [474, deck, walkway.back, 0, 2.5],
  mallGate: [392, deck, -277, 2, 0],
  // Escalators inside the mall join the street to the walkway.
  mallFoot: [390, 1, -294, 1, 0],
  mallTop: [390, deck, -294, 1, 0],
  // The steps from the walkway to the platform for trains going south
  climb: [482.5, deck, stairs.gate, 1, 0],
  tickets: [482.5, floor, stairs.gate - 24, 1, 0],
  west1: [491, floor, -318, 2, 0],
  west2: [491, floor, -360, 2, 0],
  west3: [491, floor, -400, 2, 0],
  east1: [539, floor, -318, 2, 0],
  east2: [539, floor, -360, 2, 0],
  east3: [539, floor, -400, 2, 0],
  westLow: [477, 1, stairs.foot, 1.6, 0],
  westHigh: [477, floor, stairs.top + 1, 1.6, 0],
  eastLow: [553, 1, stairs.foot, 1.6, 0],
  eastHigh: [553, floor, stairs.top + 1, 1.6, 0],
} satisfies Record<string, Node>);
chain('foot', 'top', 'bridge', 'span1', 'span2', 'turn');
chain('turn', 'span3', 'hall', 'climb', 'tickets', 'west1');
chain('west1', 'west2', 'west3');
chain('east1', 'east2', 'east3');
// Each platform has its own stairs, on its own side of EDSA. Whoever comes from
// the south gets off on the right and leaves on the right.
chain('n477', 'westLow', 'westHigh', 'west1');
chain('tickets', 'westHigh');
chain('turn', 'mallGate');
chain('n553', 'eastLow', 'eastHigh', 'east1');

// The food market on the side street
Object.assign(nodes, {
  m0: [225, 0.5, -272, 4, 0],
  m1: [225, 0.5, -330, 4, 0],
  m2: [225, 0.5, -404, 4, 0],
  m3: [225, 0.5, -426, 4, 0],
} satisfies Record<string, Node>);
chain('n226', 'm0', 'm1', 'm2', 'm3');

// The village and the settlement
Object.assign(nodes, {
  v0: [614, 1, -272, 2, 0],
  v1: [614, 0.8, -302, 2, 0],
  v2: [614, 0.8, -374, 2, 0],
  a0: [671, 1, -164, 2, 0],
  a1: [671, 0.8, -118, 2, 0],
  a2: [671, 0.8, -78, 2, 0],
  a3: [671, 0.8, -61, 2, 0],
  a4: [671, 0.8, -23, 2, 0],
  a5: [671, 0.8, 15, 2, 0],
  a6: [671, 0.8, 34, 2, 0],
  a7: [671, 0.8, 53, 2, 0],
  court: [652, 0.9, -64, 2, 2],
  b0: [648, 0.8, -22, 0, 1.5],
  b1: [628, 0.8, -8, 2, 2],
  e1: [586, 1, -120, 2, 0],
  e2: [586, 1, -40, 2, 0],
} satisfies Record<string, Node>);
chain('n608', 'v0', 'v1', 'v2');
chain('s671', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7');
chain('a2', 'court');
chain('a4', 'b0', 'b1');
chain('s586', 'e1', 'e2');

// Every way in and out. Nobody appears anywhere else.
for (const [id, y, z, near] of [
  ['edgeNorth', 1, -258.5, 'n-240'],
  ['edgeSouth', 1, -178, 's-240'],
  ['edgePark', 1.2, -140, 'k-240'],
  ['edgeLawn', 1.1, -14, 'l-240'],
] as const)
  door('edge', id, [-262, y, z, 0, 3], near);
door('edge', 'edgeVillage', [905, 1, -258.5, 0, 3], 'n880');
door('edge', 'edgeSlum', [905, 1, -178, 0, 3], 's880');
door('edge', 'edgeTrees', [104, 1, 96, 5, 0], 'l110');
door('edge', 'edgePath', [290, 1.2, 96, 5, 0], 'w4');
door('edge', 'edgePlaza', [322, 0.4, 96, 5, 0], 'q4');
door('edge', 'edgeTerminal', [396, 0.4, 96, 4, 0], 'r3');
door('edge', 'edgeRoad', [586, 1, 120, 3, 0], 'e2');
door('edge', 'edgeAlley', [671, 0.8, 175, 2, 0], 'a7');
for (const { x, z } of entrances)
  door('office', 'office' + x, [x, 1, z - 7, 2, 0], 'n' + x);
door('mall', 'mallStreet', [mall.door, 1, -291, 3, 0], 'n388');
door('mall', 'mallBridge', [393, deck, -289, 1, 0], 'mallGate');
chain('mallStreet', 'mallFoot', 'mallTop', 'mallBridge');
door('home', 'flatsEast', [273, 0.5, -404, 0, 1], 'm2');
door('home', 'flatsWest', [183, 0.5, -426, 0, 1], 'm3');
nodes.drive1 = [626, 1, -309, 1, 0];
nodes.drive2 = [626, 1, -381, 1, 0];
chain('v1', 'drive1');
chain('v2', 'drive2');
door('home', 'mansion1', [636, 1, -325], 'drive1');
door('home', 'mansion2', [636, 1, -395], 'drive2');
for (const [id, x, z, near] of [
  ['shanty1', 688, -118, 'a1'],
  ['shanty2', 688, -61, 'a3'],
  ['shanty3', 688, 15, 'a5'],
  ['shanty4', 654, 34, 'a6'],
  ['shanty5', 688, 53, 'a7'],
] as const)
  door('home', id, [x, 0.8, z], near);
doors.push(
  { id: 'trainWest', kind: 'train', node: 'west2' },
  { id: 'trainEast', kind: 'train', node: 'east2' },
  { id: 'busAvenue', kind: 'bus', node: 's368' },
  { id: 'busTerminal', kind: 'bus', node: 't2' },
);
export const doorOf = new Map(doors.map((one) => [one.id, one]));

/** Where people wait at each platform and stop */
export const queues: Record<string, Spot[]> = {
  trainWest: Array.from({ length: 30 }, (_, i) => [
    494 + (i % 3) * 1.6,
    floor,
    -412 + i * 4.2,
  ]),
  trainEast: Array.from({ length: 30 }, (_, i) => [
    536 - (i % 3) * 1.6,
    floor,
    -412 + i * 4.2,
  ]),
  busAvenue: Array.from({ length: 24 }, (_, i) => [
    busStops.avenue - 45 + ((i * 7) % 24) * 1.7,
    1,
    -183 + (i % 3) * 1.8,
  ]),
  busTerminal: Array.from({ length: 24 }, (_, i) => [
    449 - (i % 2) * 3.4,
    1.2,
    -116 + ((i * 7) % 24) * 3.2,
  ]),
};

// Shortest ways between all points, with and without the crossing
const names = Object.keys(nodes);
const index = new Map(names.map((name, i) => [name, i]));
const count = names.length;
const place = names.map((name) => nodes[name]);
const gap = (a: Node | Spot, b: Node | Spot) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function survey(open: boolean) {
  const far = new Float32Array(count * count).fill(Infinity);
  const next = new Int16Array(count * count).fill(-1);
  for (let i = 0; i < count; i++) {
    far[i * count + i] = 0;
    next[i * count + i] = i;
  }
  for (const [from, to] of links) {
    const a = index.get(from)!;
    const b = index.get(to)!;
    if (a === undefined || b === undefined)
      throw new Error(`No way from ${from} to ${to}`);
    if (!open && from === 'crossNear' && to === 'crossFar') continue;
    const long = gap(place[a], place[b]);
    far[a * count + b] = far[b * count + a] = long;
    next[a * count + b] = b;
    next[b * count + a] = a;
  }
  for (let k = 0; k < count; k++)
    for (let i = 0; i < count; i++)
      for (let j = 0; j < count; j++) {
        const long = far[i * count + k] + far[k * count + j];
        if (long < far[i * count + j]) {
          far[i * count + j] = long;
          next[i * count + j] = next[i * count + k];
        }
      }
  return { far, next };
}
const surveys = [survey(true), survey(false)];
const near = index.get('crossNear')!;
const opposite = index.get('crossFar')!;

/**
 * Nobody cuts across a road or the tracks, so a straight line stays within one
 * area.
 */
function area([x, y, z]: Spot | Node) {
  if (y > railway.height - 3 && z < -280 && x > 470 && x < 560) {
    const side = x < railway.sign ? 'west' : 'east';
    // A glass wall divides the landing of the stairs from the platform.
    return side + (x < 485 || x > 545 ? 'Landing' : 'Platform');
  }
  if (y > 6) return 'high';
  if (x > 436 && x < 458 && z > -126) return 'terminal';
  if (z <= -252) return x > 584 ? 'village' : 'offices';
  if (z < -186) return 'road';
  return x < 452 ? 'park' : x > 578 ? 'homes' : 'deck';
}
const areas = place.map(area);
/** A stage or a tower is climbed from the ground, unlike the station. */
const areaOf = (spot: Spot) =>
  area(spot) === 'high' &&
  !place.some((one, i) => areas[i] === 'high' && gap(one, spot) < 30)
    ? area([spot[0], 1, spot[2]])
    : area(spot);
const ground = ['road', 'park', 'offices', 'village', 'homes', 'deck'];
/** People step onto the road from the curb. */
const touches = (a: string, b: string) =>
  a === b ||
  (a === 'road' && ground.includes(b)) ||
  (b === 'road' && ground.includes(a));

/** The walls of every house and tower, from above */
let walls: (readonly [
  left: number,
  right: number,
  back: number,
  front: number,
])[];
function lookAround() {
  const city = createList();
  buildCity(city);
  const found: typeof walls = [];
  for (let i = 0; i < city.boxCount * boxSize; i += boxSize) {
    const [x, y, z, long, tall, deep] = city.boxes.subarray(i, i + 6);
    if (y < 3 && y + tall > 7 && long > 5 && deep > 5)
      found.push([x - long / 2, x + long / 2, z - deep / 2, z + deep / 2]);
  }
  return found;
}
/** Whether someone can walk straight from one point to another */
function isClear(from: Spot | Node, to: Spot | Node) {
  if (from[1] > 6 || to[1] > 6) return true;
  walls ??= lookAround();
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  return !walls.some(([left, right, back, front]) => {
    // Whoever starts or ends inside uses the door.
    let enter = 0;
    let leave = 1;
    for (const [at, by, low, high] of [
      [from[0], dx, left - 0.6, right + 0.6],
      [from[2], dz, back - 0.6, front + 0.6],
    ]) {
      if (Math.abs(by) < 1e-6) {
        if (at < low || at > high) return false;
        continue;
      }
      const [a, b] = [(low - at) / by, (high - at) / by];
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    return enter < leave;
  });
}

function closest(spot: Spot) {
  const here = areaOf(spot);
  const near = place
    .map((one, i) => ({ i, long: gap(one, spot) }))
    .filter(({ i }) => touches(areas[i], here))
    .sort((a, b) => a.long - b.long);
  // At a door or a corner, the way goes on from there.
  if (near[0].long < 0.5) return near.slice(0, 1);
  const clear = near
    .slice(0, 12)
    .filter(({ i }) => isClear(spot, place[i]))
    .slice(0, 4);
  return clear.length ? clear : near.slice(0, 2);
}

/**
 * The way from one place to another. Lean is from -1 to 1 and keeps a person
 * on the same side all the way.
 */
export function findWay(
  from: Spot,
  to: Spot,
  lean = 0,
  crossingOpen = true,
): Step[] {
  const last: Step = { x: to[0], y: to[1], z: to[2] };
  if (
    touches(areaOf(from), areaOf(to)) &&
    gap(from, to) < 55 &&
    isClear(from, to)
  )
    return [last];
  const { far, next } = surveys[crossingOpen ? 0 : 1];
  let best = Infinity;
  let start = -1;
  let end = -1;
  const exits = closest(to);
  for (const a of closest(from))
    for (const b of exits) {
      const long = a.long * 1.3 + far[a.i * count + b.i] + b.long * 1.3;
      if (long < best) [best, start, end] = [long, a.i, b.i];
    }
  const way: Step[] = [];
  if (start >= 0)
    for (let at = start, before = -1; ;) {
      const [x, y, z, wideX = 0, wideZ = 0] = place[at];
      way.push({
        x: x + wideX * lean,
        y,
        z: z + wideZ * lean,
        cross:
          (before === near && at === opposite) ||
          (before === opposite && at === near),
      });
      if (at === end) break;
      before = at;
      at = next[at * count + end];
    }
  // Climb a stage or a tower only after getting there.
  const foot = way.at(-1);
  if (foot && Math.abs(foot.y - last.y) > 6)
    way.push({ x: last.x, y: foot.y, z: last.z });
  way.push(last);
  return way;
}
export const wayLength = (from: Spot, way: Step[]) => {
  let at = from;
  let long = 0;
  for (const { x, y, z } of way) {
    long += gap(at, [x, y, z]);
    at = [x, y, z];
  }
  return long;
};

/** The place of a door, or the middle of a platform */
export const placeOfDoor = ({ node }: Door): Spot => {
  const [x, y, z] = nodes[node];
  return [x, y, z];
};
/** Doors from the nearest to the farthest, along the ways that people walk */
export function doorsNear(spot: Spot) {
  const [{ i, long }] = closest(spot);
  const { far } = surveys[0];
  return doors
    .map((one) => ({
      door: one,
      long: far[index.get(one.node)! * count + i] + long,
    }))
    .sort((a, b) => a.long - b.long);
}
