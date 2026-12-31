import { gust } from './air.ts';
import { clamp, ramp, since } from './calendar.ts';
import {
  chance,
  facades,
  packed,
  tint,
  wrap,
  type Color,
  type List,
} from './list.ts';
import type { Prop } from './crowd.ts';
import {
  amber,
  beam,
  black,
  bunting,
  neon,
  orange,
  red,
  steel,
  steps,
  white,
  wood,
  write,
  yellow,
  type Now,
} from './props.ts';
import { drawVehicle } from './vehicles.ts';

/** What the city builder lends for drawing houses */
export interface Kit {
  list: List;
  flat: (
    left: number,
    right: number,
    back: number,
    front: number,
    color: Color,
    top?: number,
    thick?: number,
  ) => void;
  tree: (x: number, z: number, size?: number, y?: number) => void;
}

const [
  asphalt,
  lawn,
  hedge,
  cream,
  stone,
  water,
  tile,
  clay,
  pane,
  court,
  rust,
  zinc,
  tarp,
  ground,
  drum,
] = [
  '#5d626d',
  '#7fc25f',
  '#3f7f4a',
  '#f3ead6',
  '#d8cfbd',
  '#4fc3dc',
  '#e9e4da',
  '#b8573f',
  '#6f97a8',
  '#4f9a86',
  '#a5674a',
  '#a9b1b6',
  '#2f7fc4',
  '#a99f90',
  '#2f6fb0',
].map(packed);

/** The village gate, on the far side of the avenue */
const gate = { x: 608, z: -270 };
const mansions = [
  { x: 646, z: -318, roof: clay, body: cream },
  { x: 646, z: -388, roof: packed('#56616e'), body: tile },
  { x: 648, z: -452, roof: clay, body: tile },
  { x: 722, z: -312, roof: packed('#56616e'), body: cream },
  { x: 726, z: -384, roof: clay, body: tile },
  { x: 726, z: -450, roof: packed('#7a4a38'), body: cream },
  { x: 806, z: -322, roof: clay, body: tile },
  { x: 808, z: -400, roof: packed('#56616e'), body: cream },
];

/** Large houses with gardens and pools behind a wall and a guarded gate */
export function buildVillage({ list, flat, tree }: Kit) {
  // The only road in
  flat(gate.x - 9, gate.x + 9, -470, -264, asphalt, 0.5);
  for (const side of [-10, 10])
    flat(gate.x + side - 1, gate.x + side + 1, -470, -272, stone, 1.2);
  for (const [x, long] of [
    [595.5, 5],
    [762, 286],
  ]) {
    list.box(x, 0, -271, long, 10, 2.4, cream);
    list.box(x, 10, -271, long + 1, 1.2, 3.4, stone);
    list.box(x, 0, -268.6, long, 4, 2.6, hedge);
  }
  list.box(596, 0, -371, 2, 10, 198, cream);
  list.box(596, 10, -371, 3, 1.2, 198, stone);

  // Two pillars, a roof and a sign
  for (const side of [-11, 11]) {
    list.box(gate.x + side, 0, gate.z, 4, 22, 4, stone);
    list.box(gate.x + side, 22, gate.z, 5.4, 1.4, 5.4, cream);
  }
  list.box(gate.x, 22, gate.z, 52, 12, 3, cream);
  list.slope(gate.x, 34, gate.z, 56, 5, 9, clay, 0.9, 0);
  // The guardhouse
  list.box(gate.x + 19, 0, gate.z, 9, 12, 9, white);
  list.box(gate.x + 19, 5, gate.z, 9.4, 4, 9.4, pane);
  list.slope(gate.x + 19, 12, gate.z, 13, 5, 13, clay, 0.05, 0.05);

  for (const [i, { x, z, roof, body }] of mansions.entries()) {
    flat(x - 27, x + 30, z - 24, z + 32, lawn, 0.8);
    flat(x - 28, x - 10, z + 6, z + 15, stone, 1);
    // Two wings, tall windows and a terrace with columns
    list.box(x, 0, z - 8, 42, 13, 22, body, 0, facades.bands, pane, i * 9);
    list.box(
      x - 8,
      13,
      z - 9,
      26,
      11,
      20,
      body,
      0,
      facades.homes,
      pane,
      i * 9 + 4,
    );
    // Hip roofs with wide eaves
    list.box(x - 8, 24, z - 9, 31, 0.8, 25, tint(roof, 0.8));
    list.slope(x - 8, 24.8, z - 9, 31, 8, 25, roof, 0.45, 0);
    list.box(x + 13, 13, z - 8, 19, 0.8, 25, tint(roof, 0.8));
    list.slope(x + 13, 13.8, z - 8, 19, 6, 25, roof, 0.2, 0.3);
    // The front door
    list.box(x - 13, 0, z + 3.2, 7, 9.6, 0.8, tint(wood, 1.1));
    list.slope(x - 13, 10, z + 5, 10, 2, 5, roof, 1, 0.1, 0, -2);
    for (const post of [2, 9, 16])
      list.tube(x + post, 0, z + 6, 1.6, 11, 1.6, white);
    list.box(x + 9, 11, z + 5, 19, 1.4, 6, white);
    // The pool, its tiles and two sunbeds
    flat(x - 3, x + 27, z + 12, z + 28, tile, 1.2);
    flat(x, x + 24, z + 15, z + 25, water, 1.6);
    for (const bed of [2, 9]) {
      list.box(x + bed, 1.2, z + 29.5, 5, 1.2, 2.4, white);
      list.box(x + bed - 2.4, 2, z + 29.5, 1, 1.8, 2.4, tarp);
    }
    list.box(x + 1, 0, z + 34, 58, 3.6, 2.4, hedge);
    list.box(x + 30.4, 0, z + 4, 2.4, 3.6, 56, hedge);
    for (const [dx, dz, size] of [
      [-24, 24, 0.9],
      [25, -18, 1.2],
      [-25, -16, 1],
    ])
      tree(x + dx, z + dz, size);
  }
  // A tennis court for the next block
  flat(858, 896, -330, -278, packed('#3f7fa8'), 1);
  flat(863, 891, -325, -283, packed('#5aa07a'), 1.3);
  list.box(877, 1.3, -304, 30, 3, 0.6, white);
  for (let i = 0; i < 26; i++) {
    const x = 690 + chance(i + 7) * 205;
    const z = -462 + chance(i + 170) * 180;
    if (
      mansions.every(
        (one) => Math.abs(one.x - x) > 30 || Math.abs(one.z + 6 - z) > 34,
      )
    )
      tree(x, z, 1.1 + chance(i + 30) * 0.6);
  }
}

/** The basketball court in the middle of the settlement */
const hoop = { x: 640, z: -78 };
const store = { x: 618, z: -26 };
const videoke = { x: 634, z: 12 };
const lines = [
  { x: 618, z: -112, wide: 20, y: 15 },
  { x: 646, z: -44, wide: 26, y: 13 },
  { x: 660, z: -132, wide: 22, y: 16 },
  { x: 684, z: -60, wide: 22, y: 14 },
  { x: 622, z: 12, wide: 22, y: 14 },
];
const walls = [
  '#8fbfae',
  '#d9a5a0',
  '#d8b56a',
  '#9fb3c8',
  '#b98d68',
  '#c9c2b4',
  '#a58fb8',
  '#7fa7b8',
  '#cf8a5e',
].map(packed);

/** Homes that families built themselves, wall to wall along narrow alleys */
export function buildSettlement({ list, flat, tree }: Kit) {
  flat(594, 806, -168, 200, ground, 0.6);
  flat(hoop.x - 20, hoop.x + 20, hoop.z - 17, hoop.z + 15, court, 0.9);
  flat(hoop.x - 6, hoop.x + 6, hoop.z - 16, hoop.z - 4, packed('#c9795a'), 1.1);
  list.tube(hoop.x, 0, hoop.z - 17.4, 1.3, 15, 1.3, steel);
  list.box(hoop.x, 12, hoop.z - 16, 9, 6, 0.8, white);
  list.box(hoop.x, 13, hoop.z - 15.4, 3.4, 2.6, 0.6, red);
  list.tube(hoop.x, 12.4, hoop.z - 13.8, 3, 0.5, 3, orange);
  list.tube(hoop.x, 10.4, hoop.z - 13.8, 2, 2, 2, white, 'y', 1.4);

  let id = 0;
  for (let z = -156; z < 190; z += 19)
    for (let x = 603; x < 800; x += 17) {
      id++;
      const near = (px: number, pz: number, rx: number, rz: number) =>
        Math.abs(x - px) < rx && Math.abs(z - pz) < rz;
      // Leave room for the court, the store and the alleys.
      if (near(hoop.x, hoop.z, 27, 25)) continue;
      if (near(store.x, store.z + 10, 21, 26)) continue;
      if (near(videoke.x, videoke.z, 20, 18)) continue;
      if (Math.abs(x - 671) < 6 || Math.abs(z + 23) < 6) continue;
      const at = {
        x: x + (chance(id) - 0.5) * 3,
        z: z + (chance(id + 60) - 0.5) * 3,
      };
      const long = 14 + chance(id + 20) * 3;
      const deep = 14 + chance(id + 30) * 3;
      const body = walls[Math.floor(chance(id + 40) * walls.length)];
      const low = 8 + chance(id + 50) * 2;
      house(at.x, 0, at.z, long, low, deep, body, id);
      if (chance(id + 70) > 0.4) {
        // A second floor hangs over the alley.
        const upper = walls[Math.floor(chance(id + 80) * walls.length)];
        house(at.x + 1, low, at.z + 1.6, long - 1, 8, deep, upper, id + 300);
        roof(at.x + 1, low + 8, at.z + 1.6, long + 1.6, deep + 3, id);
      } else roof(at.x, low, at.z, long + 2, deep + 3, id);
    }

  // The homes that people come out of have a door on the alley.
  for (const [x, z, side] of [
    [688, -118, -1],
    [688, -61, -1],
    [688, 15, -1],
    [654, 34, 1],
    [688, 53, -1],
  ]) {
    list.box(x + side * 7.6, 0.6, z, 2, 7.4, 4.4, tint(wood, 0.8));
    list.slope(x + side * 9, 8, z, 4, 1.2, 6, zinc, 0.2, 1, -side * 1.6);
  }

  function house(
    x: number,
    y: number,
    z: number,
    long: number,
    tall: number,
    deep: number,
    body: Color,
    seed: number,
  ) {
    list.box(x, y, z, long, tall, deep, body);
    // A patch of plywood or another color, a window and a door
    const front = z + deep / 2;
    list.box(
      x + (chance(seed + 1) - 0.5) * 6,
      y,
      front,
      5,
      tall * 0.7,
      0.6,
      tint(chance(seed) > 0.5 ? wood : body, 0.82),
    );
    list.box(
      x - long * 0.28,
      y + 3,
      front,
      4,
      3.4,
      0.8,
      pane,
      0,
      facades.homes,
      pane,
      seed,
    );
    if (!y)
      list.box(
        x + long * 0.3,
        0,
        front,
        3.4,
        6.6,
        0.8,
        tint(wood, 0.7 + chance(seed + 3) * 0.7),
      );
    if (chance(seed + 4) > 0.6)
      list.box(
        x - long * 0.28,
        y + 6.8,
        front + 1.4,
        6,
        0.6,
        3,
        bunting[Math.floor(chance(seed + 5) * 5)],
      );
  }
  function roof(
    x: number,
    y: number,
    z: number,
    long: number,
    deep: number,
    seed: number,
  ) {
    // Corrugated sheets, no two of the same age
    const sheets = 4;
    for (let i = 0; i < sheets; i++) {
      const old = chance(seed * 5 + i);
      const metal = old > 0.62 ? rust : old > 0.3 ? zinc : tint(zinc, 0.82);
      // The sheets slope toward the alley, so that rain runs off.
      list.slope(
        x + ((i + 0.5) / sheets - 0.5) * long,
        y + (i % 2) * 0.3,
        z,
        long / sheets,
        1.8,
        deep,
        metal,
        1,
        0.12,
        0,
        -deep * 0.4,
      );
    }
    const extra = chance(seed + 9);
    // Old tires hold the roof down in a typhoon.
    if (extra < 0.3)
      for (const side of [-3, 4])
        list.tube(x + side, y + 1, z + side, 3.8, 1.2, 3.8, black);
    else if (extra < 0.5) {
      list.tube(x + 3, y + 1, z - 2, 4.2, 5.4, 4.2, drum);
      list.tube(x + 3, y + 6.4, z - 2, 4.6, 0.6, 4.6, white);
    } else if (extra < 0.66) {
      list.box(x - 3, y + 1.4, z, 0.5, 8, 0.5, steel);
      for (const up of [5, 7])
        list.box(x - 3, y + up, z, 6 - (up - 5), 0.5, 0.5, steel);
    } else if (extra < 0.78)
      list.box(x, y + 1.4, z, long * 0.55, 0.6, deep * 0.6, tarp);
    else if (extra < 0.88)
      for (let i = 0; i < 3; i++) {
        list.tube(
          x - 4 + i * 3.4,
          y + 0.8,
          z + deep / 2 - 2,
          2.2,
          2.2,
          2.2,
          i % 2 ? red : white,
          'y',
          1.3,
        );
        list.leaf(x - 4 + i * 3.4, y + 4, z + deep / 2 - 2, 1.7, hedge);
      }
  }

  const post = 664;
  // Everyone shares the same posts and their tangle of wires.
  for (const [x, z] of [
    [post, -146],
    [post, -40],
    [post, 60],
    [598, -18],
  ])
    list.tube(x, 0, z, 1.6, 34, 1.6, wood, 'y', 0.7);
  for (const z of [-146, -40]) {
    list.box(post, 31, z, 9, 1, 1, wood);
    for (const [side, drop] of [
      [-3.6, 0],
      [0, 1.6],
      [3.6, 0.6],
    ])
      for (let i = 0; i < 10; i++)
        list.box(
          post + side,
          31 - Math.sin((i / 9.5) * Math.PI) * (3 + drop),
          z + 5 + i * 10,
          0.4,
          0.5,
          10.4,
          black,
        );
    list.tube(post + 1.8, 25, z, 2.8, 4, 2.8, zinc);
  }

  // The corner store sells one of everything.
  const paint = packed('#e2b04a');
  list.box(store.x, 0, store.z - 5.4, 20, 13, 1.2, packed('#7a5638'));
  for (const side of [-9.4, 9.4])
    list.box(store.x + side, 0, store.z, 1.2, 13, 12, paint);
  list.box(store.x, 0, store.z + 5.6, 20, 4.4, 1, paint);
  list.box(store.x, 4.4, store.z + 5.8, 19, 0.6, 2.4, wood);
  list.slope(
    store.x,
    13,
    store.z + 2,
    24,
    2,
    18,
    packed('#c9423c'),
    1,
    0.2,
    0,
    -7,
  );
  for (let i = 0; i < 9; i++)
    list.box(
      store.x - 6 + i * 1.6,
      10.4,
      store.z + 6.4,
      1.1,
      2,
      0.6,
      bunting[i % 5],
    );
  for (let i = 0; i < 5; i++)
    list.tube(
      store.x - 7 + i * 1.7,
      5,
      store.z + 6,
      1.3,
      1.8,
      1.3,
      bunting[(i * 2) % 5],
    );
  list.box(store.x - 15, 0.6, store.z + 5, 7, 2, 2.4, wood);
  tree(664, 22, 1.1);
  tree(792, -90, 1.3);
}

/** Life behind the wall and in the alleys */
export function drawHomes(now: Now) {
  const { list, moment, seconds, dark, rain, festive, person } = now;
  const { clock: hour, plan } = moment;
  const awakeNow = clamp(
    Math.min(ramp(hour, 5.4, 7), 1) * (hour < 22.6 ? 1 : 0),
  );

  // Light moves on the pools, and somebody swims a lap.
  list.at(0, 0, 0);
  for (const [i, { x, z }] of mansions.entries()) {
    for (let glint = 0; glint < 4; glint++) {
      const at = wrap(seconds * 2 + glint * 7 + i * 3, 22);
      list.box(
        x + 1 + at,
        1.6,
        z + 16.5 + glint * 2.2,
        3,
        0.3,
        0.7,
        packed('#c9f1f7'),
        dark * 0.3,
      );
    }
    list.light(x + 12, 1.8, z + 20, 17, packed('#5fe0f5'), dark * 0.7);
    if (i < 5 && hour > 8 && hour < 16.4 && rain < 0.2 && i % 2 === 0)
      person('jogger', i + 810, { x: x + 3, y: 1.6, z: z + 13 }, 'stand', 0, {
        // Out of the house, over the terrace and into the water
        way: [
          [x + 9, 1, z - 6],
          [x + 9, 1, z + 9],
        ],
        hide: true,
        prop: (at, here) => {
          if (!here) return;
          const lap = Math.abs(wrap(seconds * 0.12 + i, 2) - 1);
          const reach = now.ease('swim' + i, 1, 2);
          const far = at.x + lap * 17 * reach;
          const row = at.z + 7 * reach;
          list.at(0, 0, 0);
          const skin = packed('#c98d62');
          list.ball(far + 1.4, 1.2, row, 2.6, 2.6, 2.6, skin);
          list.ball(far + 1.2, 2, row, 2.6, 2, 2.6, packed('#231b1f'));
          list.ball(far - 2, 1, row, 5, 1.4, 2.6, skin);
          // One arm after the other comes out of the water.
          const arm = Math.sin(seconds * 4 + i);
          list.bar(
            far - 0.4,
            1.6,
            row + Math.sign(arm) * 1.6,
            far + 2.4 * Math.abs(arm),
            1.8 + Math.abs(arm) * 2.4,
            row + Math.sign(arm) * 2,
            0.9,
            skin,
          );
        },
      });
    else now.ease('swim' + i, 0, 0.5);
    list.at(0, 0, 0);
  }
  drawVehicle(
    list,
    'suv',
    2.2,
    { x: mansions[0].x - 20, y: 1, z: mansions[0].z + 11 },
    { dark: 0, braking: false, seconds },
  );
  const { resident } = now;
  if (!resident.away)
    drawVehicle(
      list,
      resident.kind,
      resident.seed,
      { x: resident.x, y: 0.6, z: resident.z, heading: resident.heading },
      { dark: resident.x > 612 ? 0 : dark, braking: resident.braking, seconds },
    );

  // Nobody gets past the gate without an ID.
  const { lift } = resident;
  list.at(0, 0, 0);
  write(
    now,
    'VILLAGE',
    gate.x,
    32,
    gate.z + 1.8,
    packed('#4a2f1c'),
    1.7,
    dark * 0.6,
  );
  list.at(gate.x + 9, 0, gate.z + 3);
  list.box(0, 0, 0, 2, 7, 2, yellow);
  // A striped boom that turns up around its post
  const angle = 0.02 + lift * 1.45;
  for (let i = 0; i < 6; i++)
    list.bar(
      -1 - i * 2.9 * Math.cos(angle),
      6.4 + i * 2.9 * Math.sin(angle),
      0,
      -1 - (i + 1) * 2.9 * Math.cos(angle),
      6.4 + (i + 1) * 2.9 * Math.sin(angle),
      0,
      1.1,
      i % 2 ? white : red,
    );
  list.light(-9, 0.4, 5, 24, amber, dark * 0.9);
  person(
    'guard',
    11,
    { x: gate.x + 12, y: 1, z: gate.z + 9, heading: 1 },
    resident.waiting ? 'cheer' : 'stand',
    seconds * 0.5,
  );
  // Laundry dries wherever two walls stand close enough.
  const drying = rain < 0.2 && hour > 6 && hour < 18.5;
  for (const [i, { x, z, wide, y }] of lines.entries()) {
    list.at(x, y, z);
    list.box(0, 0, 0, wide, 0.4, 0.4, white);
    const count = Math.floor(wide / 4);
    // The line runs over a pulley, so clothes slide out from the window.
    const out = now.ease('laundry' + i, drying ? 1 : 0, 9) * count;
    for (let shirt = 0; shirt < count; shirt++) {
      const slide = out - count + shirt;
      if (slide <= -0.6) continue;
      const sway =
        Math.sin(seconds * 2.2 + shirt * 0.8 + i) * (0.6 + gust(x, z, seconds));
      const long = 2.6 + chance(i * 9 + shirt) * 2;
      list.box(
        -wide / 2 + 2 + slide * 4,
        -long,
        sway,
        3 * Math.min(1, slide + 0.6),
        long,
        0.7,
        [...bunting, white][Math.floor(chance(i * 7 + shirt + 3) * 6)],
      );
    }
  }

  // Barefoot basketball, from morning until well after dark
  if (rain < 0.3 && hour > 7 && hour < 21.5) {
    const players = hour > 15 ? 6 : 4;
    const shot = wrap(seconds, 5);
    for (let i = 0; i < players; i++) {
      const angle = seconds * 0.5 + i * ((Math.PI * 2) / players);
      const x = hoop.x + Math.cos(angle) * (8 + (i % 2) * 5);
      const z = hoop.z + 1 + Math.sin(angle * 1.3 + i) * 9;
      const jump =
        i === 0 && shot > 3 && shot < 3.8
          ? Math.sin(((shot - 3) / 0.8) * Math.PI) * 4
          : 0;
      const here = person(
        i % 3 ? 'jogger' : 'child',
        i + 820,
        { x, y: 1 + jump, z, heading: 2 },
        jump || i % 3 === 1 ? 'cheer' : 'run',
        steps(seconds, i, 2),
        {
          // Whoever owns the ball carries it here.
          prop: (at, here) => {
            if (i || here) return;
            list.at(at.x, at.y, at.z);
            list.ball(1.6, 4, 2.6, 2.6, 2.6, 2.6, packed('#e8792e'));
          },
        },
      );
      if (i || !here) continue;
      const fly = clamp((shot - 3.3) / 0.9);
      const dribble = Math.abs(Math.sin(seconds * 6)) * 5;
      list.at(0, 0, 0);
      list.ball(
        x + (hoop.x - x) * fly,
        fly ? 12 + Math.sin(fly * Math.PI) * 10 : 1 + dribble,
        z - 2 + (hoop.z - 12 - z) * fly,
        2.6,
        2.6,
        2.6,
        packed('#e8792e'),
      );
    }
  }

  // The store never really closes.
  if (awakeNow > 0) {
    person('casual', 840, {
      x: store.x + 3,
      y: 1,
      z: store.z + 2,
      heading: 3,
    });
    person('child', 841, { x: store.x - 5, y: 1, z: store.z + 11, heading: 2 });
    person('casual', 842, {
      x: store.x + 6,
      y: 1,
      z: store.z + 12,
      heading: 2,
    });
    for (let i = 0; i < 2; i++)
      person(
        'elder',
        844 + i,
        { x: store.x - 17 + i * 4, y: 1, z: store.z + 6, heading: 3 },
        'sit',
      );
  }
  list.at(store.x, 0, store.z);
  write(
    now,
    'SARI SARI',
    store.x,
    20.4,
    store.z + 10.6,
    white,
    1.25,
    0.2 + dark * 0.6,
  );
  list.at(store.x, 0, store.z);
  list.box(0, 13, 10, 41, 8.6, 0.8, packed('#c23a3a'), dark * 0.3);
  list.light(0, 1, 11, 19, beam, dark * 0.8);

  // A few chickens. They hardly move at night.
  const up = hour > 5 && hour < 18 ? 1 : 0.1;
  for (let i = 0; i < 5; i++) {
    const x = 604 + i * 5 + Math.sin(seconds * 0.6 * up + i * 2) * 3;
    const peck = Math.sin(seconds * 5 * up + i * 1.7) > 0.4 ? -0.9 : 0;
    list.at(x, 0.8, -20 + (i % 2) * 3);
    const feathers = i % 2 ? white : packed('#b5673a');
    list.ball(0, 0.5, 0, 2.6, 1.9, 1.6, feathers);
    list.slope(-1.4, 1.4, 0, 0.8, 1.6, 1, feathers, 0.8, 0.6, -0.9);
    list.slope(0.9, 1.6 + peck, 0, 1, 1.6, 0.9, feathers, 0.8, 0.9, 0.5);
    list.box(1.4, 3.2 + peck, 0, 0.8, 0.6, 0.4, red);
    list.box(2, 2.5 + peck, 0, 0.7, 0.4, 0.4, yellow);
  }

  // Bulbs, a videoke night and flags for the feast
  list.at(0, 0, 0);
  for (let i = 0; i < 9; i++) {
    const z = -150 + i * 24;
    list.ball(671, 14, z, 1.6, 1.8, 1.6, beam, dark);
    list.light(671, 1, z, 15, amber, dark * 0.6);
  }
  const sing = Math.min(since(moment, 19), -since(moment, 22.6));
  const videoke = sing > 0 && rain < 0.3;
  let on = now.ease('videoke', videoke ? 1 : 0, Infinity);
  if (videoke || on > 0) {
    const color = neon[Math.floor(seconds * 0.8) % 4];
    const machine: Prop = (at, here) => {
      if (here) list.at(630, 0.8, 6);
      else list.at(at.x + 6, at.y, at.z);
      list.box(0, 0, -4, 7, 10, 4, black);
      list.box(0, 5, -1.8, 5.4, 4, 0.6, on > 0.5 ? color : steel, on);
      if (here) list.light(0, 1, 5, 20, color, 0.6 * on);
    };
    const here = person(
      'casual',
      880,
      { x: 627, y: 0.8, z: 12, heading: 2 },
      on > 0.5 ? 'cheer' : 'stand',
      seconds * 0.6,
      { prop: machine },
    );
    on = now.ease('videoke', videoke && here ? 1 : 0, 2);
    if (videoke)
      for (let i = 0; i < 4; i++)
        person(
          'casual',
          881 + i,
          { x: 636 + (i % 2) * 5, y: 0.8, z: 10 + (i >> 1) * 6, heading: 1 },
          'sit',
        );
  }
  const feast = now.ease(
    'feast',
    plan.event === 'fiesta' || festive ? 1 : 0,
    30,
  );
  for (let i = 0; i < 36 * feast; i++) {
    const row = i % 4;
    const step = i >> 2;
    list.at(
      660 + step * 2.7,
      21 - Math.sin((step / 8) * Math.PI) * 3,
      -140 + row * 46,
    );
    list.box(0, 0, 0, 2.7, 0.3, 0.3, white);
    list.box(0, -2.4, 0, 1.8, 2.4, 0.4, bunting[(step + row) % 5], dark * 0.3);
  }
  list.at(0, 0, 0);
}
