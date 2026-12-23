import {
  flood,
  impassable,
  puddles,
  rainfall,
  since,
  underpass,
} from './calendar.ts';
import { between, chance, packed, wrap } from './list.ts';
import {
  ayala,
  edsa,
  edsaHeight,
  flooded,
  poolLevel,
  shore,
} from './makati.ts';
import type { Mover } from './life.ts';
import { drawPerson } from './people.ts';
import {
  amber,
  black,
  orange,
  red,
  steel,
  white,
  wood,
  write,
  yellow,
  type Now,
} from './props.ts';
import { drawVehicle } from './vehicles.ts';

const [mud, foam, ripple, silt, hose, leafy, plastic] = [
  '#93805c',
  '#d6caab',
  '#aa9870',
  '#857350',
  '#e0672f',
  '#5f8a46',
  '#cfe6ea',
].map(packed);

/** The top of the water on the avenue. The road is at 0, the sidewalks at 1. */
export const avenueLevel = (depth: number) => depth && -0.4 + depth * 2;

/** Streaks and splashes. The drops are drawn close to the ground they hit. */
export function drawRain({ list, rain, seconds }: Now) {
  if (!rain) return;
  list.at(0, 0, 0);
  const color = packed('#b6c6d4');
  for (let i = 0; i < 620 * rain; i++) {
    const speed = 170 + chance(i) * 90;
    const y = 170 - wrap(chance(i + 500) * 190 + seconds * speed, 190);
    const x = chance(i + 900) * 760 - 40 - (170 - y) * 0.15;
    const z = 40 - chance(i + 300) * 430;
    if (y > 0) list.box(x, y, z, 0.7, 7 + chance(i + 40) * 5, 0.7, color, 0.15);
  }
  for (let i = 0; i < 220 * rain; i++) {
    const beat = Math.floor(seconds * 5 + chance(i) * 9);
    const x = chance(i * 3 + beat) * 700 - 20;
    const z = 30 - chance(i * 5 + beat) * 290;
    list.box(x, 2, z, 2.2, 0.6, 1, color, 0.2);
  }
}

/** Where water stands after rain: place, height of the ground and size */
const hollows: readonly (readonly [
  x: number,
  y: number,
  z: number,
  size: number,
])[] = [
  // Ayala Avenue, mostly along its curbs
  ...[-150, -88, -34, 24, 71, 128, 171, 238, 287, 341, 418].flatMap(
    (x, i) =>
      [
        [x, 0.5, i % 2 ? -190 : -201, 9 + (i % 3) * 2],
        [x + 27, 0.5, i % 2 ? -236 : -248, 8 + (i % 4) * 2],
      ] as const,
  ),
  ...[604, 655, 712, 768, 822].map(
    (x, i) => [x, 0.5, i % 2 ? -192 : -238, 11] as const,
  ),
  // The sidewalks
  ...[-120, -52, 46, 112, 262, 318].map((x) => [x, 1, -177, 6] as const),
  ...[-90, 30, 158, 252, 360].map((x) => [x, 1, -257, 5] as const),
  // The park: along the path, on the trails and in the grass
  ...[-140, -70, -8, 82, 134, 226, 284, 334].map(
    (x, i) => [x, 1.1, i % 2 ? -137 : -143, 7 + (i % 3) * 2] as const,
  ),
  ...[-20, 60, 124, 186].map((x) => [x, 1.05, -12, 8] as const),
  [296, 1.1, -112, 8],
  [282, 1.1, -74, 7],
  [-40, 0.8, -80, 10],
  [56, 0.8, -62, 13],
  [112, 0.8, -40, 10],
  [176, 0.8, -66, 12],
  [244, 0.8, -40, 9],
  // The plaza and the stops
  [352, 0.4, -118, 9],
  [384, 0.4, -92, 11],
  [352, 0.4, -58, 8],
  [388, 0.4, -34, 13],
  [360, 0.4, 14, 12],
  [418, 0.4, 4, 15],
  [432, 1, -140, 8],
  // EDSA, away from the slope
  [462, 0.4, -78, 9],
  [476, 0.4, -40, 12],
  [490, 0.4, 6, 11],
  [464, 0.4, 34, 10],
  [544, 0.4, -58, 10],
  [570, 0.4, -16, 11],
  [556, 0.4, 30, 9],
  [470, 0.4, -372, 11],
  [558, 0.4, -390, 11],
  // The alleys
  [671, 0.6, -96, 5],
  [671, 0.6, -8, 5],
  [640, 0.9, -58, 6],
  [622, 0.6, -14, 6],
];

/** Puddles grow, ring under the drops and mirror the sky and the lamps. */
export function drawPuddles({ list, moment, seconds, dark, rain }: Now) {
  const wet = puddles(moment);
  if (!wet) return;
  const sky = between(packed('#a9c3d2'), packed('#46557a'), dark);
  const shine = between(packed('#e6f1f5'), packed('#ffcf87'), dark);
  const street = avenueLevel(flood(moment));
  list.at(0, 0, 0);
  hollows.forEach(([x, y, z, most], i) => {
    // The avenue has more water than this for now.
    if (street > y && z < -166 && z > -262) return;
    // Shallow ones fill last and dry first.
    const size = most * Math.min(1, Math.max(0, wet * 1.6 - chance(i) * 0.6));
    if (size < 1) return;
    const glow = 0.12 + dark * 0.3;
    const pool = (dx: number, dz: number, long: number, deep: number) =>
      list.tube(
        x + dx * size,
        y - 0.2,
        z + dz * size,
        long * size,
        0.36,
        deep * size,
        sky,
        'y',
        1,
        glow,
      );
    pool(0, 0, 1.7, 0.8);
    pool(0.55 - chance(i + 7), 0.24, 1.1, 0.62);
    pool(chance(i + 3) - 0.4, -0.22, 0.9, 0.5);
    list.box(
      x - size * 0.15,
      y + 0.1,
      z - size * 0.12,
      size * (0.35 + chance(i + 5) * 0.4),
      0.16,
      size * 0.045,
      shine,
      0.25 + dark * 0.3,
    );
    if (rain < 0.2) return;
    const beat = seconds * 2.4 + chance(i + 11) * 5;
    const spot = Math.floor(beat) + i * 13;
    ring(
      list,
      x + (chance(spot) - 0.5) * size,
      y + 0.2,
      z + (chance(spot + 5) - 0.5) * size * 0.4,
      0.6 + (beat % 1) * 1.8,
      shine,
      sky,
      glow,
    );
  });
}

/** What a drop leaves on the water: a round wave that grows */
function ring(
  list: Now['list'],
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
  water: number,
  glow = 0,
) {
  list.tube(x, y - 0.3, z, size * 2, 0.4, size * 2, color, 'y', 1, 0.2);
  const inner = Math.max(0.1, size * 2 - 0.9);
  list.tube(x, y - 0.3, z, inner, 0.55, inner, water, 'y', 1, glow);
}

/** Muddy water over the avenue and the path beside the settlement */
export function drawFlood(now: Now) {
  const { list, moment, seconds, dark, rain } = now;
  const depth = flood(moment);
  const level = avenueLevel(depth);
  if (level <= 0) return;
  list.at(0, 0, 0);
  const [back, front] = [ayala.far - 9, ayala.near + 19];
  list.box(310, level - 0.6, (back + front) / 2, 1180, 0.6, front - back, mud);
  // Above the curb it spreads over the sidewalk in an uneven line.
  const spill = Math.min(1, Math.max(0, (level - 0.8) / 0.7));
  if (spill > 0)
    for (let i = 0; i < 46; i++) {
      const x = -270 + i * 25.4 + chance(i) * 8;
      if (x > edsa.left - 14 && x < flooded.x + 4) continue;
      const size = (14 + chance(i + 70) * 16) * spill;
      list.tube(x, level - 0.5, front, size * 1.5, 0.5, size * 0.7, mud);
    }

  // It runs down the path next to EDSA too.
  const { x, from, to } = flooded;
  const long = (to - from) * Math.min(1, depth * 1.3);
  list.box(x + 1, level - 0.6, from + long / 2, 17, 0.6, long, mud);
  for (const [side, size] of [
    [-3, 13],
    [5, 10],
  ])
    list.tube(x + side, level - 0.5, from + long, size, 0.5, size * 1.6, mud);
  for (let i = 0; i < 6; i++)
    list.tube(
      576,
      0.1,
      -100 + i * 20,
      9 * spill,
      0.5,
      (8 + chance(i) * 9) * spill,
      mud,
    );

  // The current flows east, toward the underpass.
  const shine = between(ripple, packed('#d9a96c'), dark);
  for (let i = 0; i < 150; i++) {
    const at = wrap(chance(i) * 1140 + seconds * (4 + chance(i + 4) * 4), 1140);
    const z = back + 3 + chance(i + 50) * (front - back - 6);
    if (Math.sin(seconds * 1.4 + i) < -0.3) continue;
    const size = 5 + chance(i + 9) * 9;
    list.box(at - 270, level, z, size, 0.16, 0.7, shine, dark * 0.35);
  }
  for (let i = 0; i < 16; i++) {
    const at = wrap(chance(i + 20) * long + seconds * 3, long);
    list.box(
      x - 5 + chance(i + 90) * 12,
      level,
      from + at,
      0.7,
      0.16,
      4 + chance(i) * 4,
      shine,
      dark * 0.35,
    );
  }
  if (rain > 0.2)
    for (let i = 0; i < 26; i++) {
      const beat = seconds * 2.2 + chance(i) * 7;
      const spot = Math.floor(beat) * 3 + i * 17;
      ring(
        list,
        -40 + chance(spot) * 490,
        level,
        back + 6 + chance(spot + 2) * (front - back - 12),
        0.6 + (beat % 1) * 2.6,
        shine,
        mud,
      );
    }
  // Slippers, bottles and leaves drift by.
  for (let i = 0; i < 14; i++) {
    const at = wrap(chance(i + 33) * 720 + seconds * 5, 720) - 270;
    drawLitter(now, i, at, level, back + 8 + chance(i + 61) * 72);
  }
}

function drawLitter(
  { list, seconds }: Now,
  i: number,
  x: number,
  y: number,
  z: number,
) {
  list.at(
    x,
    y - 0.3 + Math.sin(seconds * 2 + i) * 0.2,
    z,
    0,
    i + seconds * 0.2,
  );
  if (i % 3 === 0) {
    list.tube(0, 0, 0, 2.6, 1, 1, plastic, 'x');
    list.tube(1.6, 0.2, 0, 0.8, 0.6, 0.6, i % 2 ? red : orange, 'x');
  } else if (i % 3 === 1)
    list.box(0, 0.2, 0, 2.6, 0.5, 1.2, i % 2 ? red : white);
  else list.ball(0, 0, 0, 2.6, 0.8, 1.8, leafy);
  list.at(0, 0, 0);
}

/** A wave behind something that moves through the flood */
export function drawWake(
  { list, moment }: Now,
  { along, long, speed, seed }: Mover,
  { x, z, heading }: { x: number; z: number; heading: number },
) {
  const level = avenueLevel(flood(moment));
  if (level < 0.7 || speed < 5) return;
  const ahead = heading === 0 ? 1 : -1;
  const most = Math.min(1, speed / 26);
  const beat = Math.sin(along * 0.9 + seed);
  list.at(x, level - 0.2, z);
  for (const side of [-1, 1]) {
    list.slope(
      ahead * (long / 2 - 1),
      0,
      side * 4.4,
      3,
      (1.6 + beat * 0.5) * most + 0.2,
      1.6,
      foam,
      0.5,
      0.3,
      -ahead,
      side * 1.2,
    );
    list.box(
      -ahead * (long / 2 + 4),
      0,
      side * (3.4 + most * 2),
      8 * most + 2,
      0.4,
      0.7,
      foam,
    );
  }
}

/** How the car in the underpass drifts, away from where its wheels were */
export function floating({ moment, seconds }: Now, z: number) {
  const water = poolLevel(underpass(moment)) - 2.6;
  const road = edsaHeight(z);
  const free = Math.min(1, Math.max(0, (water - road) / 4));
  return {
    free,
    // Toward the middle, where nothing hides it
    x: free * (13 + Math.sin(seconds * 0.23) * 6),
    y: Math.max(road, water) + free * Math.sin(seconds * 1.7) * 0.5,
    z: free * Math.sin(seconds * 0.17 + 1) * 6,
    // It spins slowly, one way and then back.
    slant: free * Math.sin(seconds * 0.13) * 2.6,
  };
}

/** The driver climbs out onto the roof, opens an umbrella and waves. */
export function drawCastaway(
  now: Now,
  place: { x: number; y: number; z: number },
  slant: number,
  afloat: boolean,
  /** The top of the roof */
  high: number,
) {
  const { list, seconds } = now;
  const out = now.ease('castaway', afloat ? 1 : 0, 3);
  if (!out) return;
  const wear = now.dressed('elder', 77);
  drawPerson(
    list,
    out < 1 ? { ...wear, extras: [] } : wear,
    { ...place, y: place.y + high - 7.4 + out * 7.4, heading: 3, slant },
    'wave',
    seconds * 0.9,
  );
}

/** The flooded underpass, and everyone who deals with it */
export function drawUnderpass(now: Now, drained: boolean) {
  const { list, moment, seconds, dark, rain, person } = now;
  const depth = underpass(moment);
  const shut = depth > impassable;
  const wide = edsa.right - edsa.left;
  const level = poolLevel(depth);
  const shine = between(ripple, packed('#d9a96c'), dark);
  list.at(0, 0, 0);
  if (depth > 0) {
    list.box(edsa.middle, level - 0.8, -220, wide, 0.8, 226, silt);
    // The slope decides how far the water reaches.
    const edge = -172 + depth * (shore.edge + 172);
    for (let i = 0; i < 44; i++) {
      if (Math.sin(seconds * 1.2 + i * 1.7) < -0.35) continue;
      const z = -170 + chance(i + 30) * Math.max(0, edge + 166);
      const x = edsa.left + 5 + chance(i) * (wide - 14);
      const drift = Math.sin(seconds * 0.4 + i) * 2;
      const size = 4 + chance(i + 8) * 7;
      list.box(x + drift, level, z, size, 0.2, 0.7, shine, dark * 0.4);
    }
    for (let i = 0; i < 9; i++) {
      const z = -166 + chance(i + 14) * Math.max(0, edge + 160);
      drawLitter(now, i, 458 + chance(i + 2) * 112, level, z);
    }
    if (rain > 0.2)
      for (let i = 0; i < 12; i++) {
        const beat = seconds * 2.2 + chance(i + 3) * 7;
        const spot = Math.floor(beat) * 3 + i * 19;
        ring(
          list,
          456 + chance(spot) * 118,
          level,
          -168 + chance(spot + 2) * Math.max(0, edge + 164),
          0.6 + (beat % 1) * 2.4,
          shine,
          silt,
        );
      }
  }
  // The avenue empties over the edge of the deck.
  const pour = Math.min(1, flood(moment) * 1.6);
  if (pour > 0)
    for (const [i, x] of [459, 484, 541, 565].entries())
      for (let strand = 0; strand < 3; strand++) {
        const tall = -1 - level;
        const beat = Math.sin(seconds * 9 + strand * 2 + i) * 0.4;
        list.slope(
          x + strand * 2.2 - 2.2,
          level,
          -169.6 + strand * 0.3,
          2.6 * pour,
          tall,
          1.2,
          strand % 2 ? mud : foam,
          0.8,
          1,
          beat,
          -1.6,
        );
        list.ball(
          x + strand * 2.4 - 2.4,
          level - 0.8,
          -168.6 + beat,
          3.4 * pour,
          1.8 + beat,
          2.6,
          foam,
        );
      }

  // Enforcers close both ways. Each brings a barrier.
  if (shut) {
    for (const [i, x] of [549, 563].entries())
      person(
        'enforcer',
        940 + i,
        { x, y: edsaHeight(-109), z: -109, heading: 3 },
        i ? 'halt' : 'direct',
        seconds * 0.5,
        {
          way: [
            [531, 2, 130],
            [531, 2, -100],
          ],
          prop: (at, here) => {
            drawBarrier(now, at.x + (here ? 6 : 3), at.y, at.z + 2);
            if (here) drawBarrier(now, at.x - 8, at.y, at.z + 2);
          },
        },
      );
    person(
      'enforcer',
      942,
      { x: 466, y: edsaHeight(-333), z: -333, heading: 2 },
      'halt',
      0,
      {
        way: [
          [500, 2, -560],
          [500, 2, -345],
        ],
        prop: (at) => drawBarrier(now, at.x + 9, at.y, at.z - 3),
      },
    );
    // Word gets around, and everyone wants a picture.
    for (const [i, [x, z]] of [
      [446, -121],
      [447, -114],
      [444, -107],
    ].entries())
      person(
        i === 1 ? 'student' : 'casual',
        950 + i,
        { x, y: 1.2, z, heading: 0 },
        i === 2 ? 'cheer' : 'stand',
        seconds * 0.7,
      );
  }
  drawPump(now, depth, drained);
  drawSwimmers(now);
  drawShelter(now);
}

function drawBarrier({ list, seconds }: Now, x: number, y: number, z: number) {
  list.at(x, y, z);
  for (const side of [-4, 4]) {
    list.bar(side, 0, -1.4, side, 5, 0, 0.6, steel);
    list.bar(side, 0, 1.4, side, 5, 0, 0.6, steel);
  }
  for (let i = 0; i < 5; i++)
    list.box(-4 + i * 2, 3.4, 0.3, 2, 1.8, 0.7, i % 2 ? white : orange);
  list.ball(4, 5, 0, 1.4, 1.4, 1.4, amber, seconds % 1 < 0.5 ? 1 : 0.2);
  list.at(0, 0, 0);
}

/** A truck with a pump backs up to the water and lays its hoses. */
function drawPump(now: Now, depth: number, drained: boolean) {
  const { list, seconds, dark, person } = now;
  const needed = depth > 0.36 && drained;
  const laid = now.ease('hoses', needed ? 1 : 0, Infinity);
  // It rolls up the hoses before it leaves.
  const there = now.ease('pump', needed || laid > 0 ? 1 : 0, 8);
  const out = now.ease('hoses', needed && there === 1 ? 1 : 0, 3);
  if (!there) return;
  const x = 472;
  const z = 130 - 208 * (1 - (1 - there) ** 2);
  list.at(x, 0, z, 3);
  for (const end of [-12, -7, 12])
    for (const side of [-4, 4])
      list.tube(end, 0, side, 4.4, 4.4, 2, black, 'z');
  list.box(0, 3, 0, 36, 1.6, 8, steel);
  list.slope(13, 4.4, 0, 9, 8, 9.6, orange, 0.8, 0.94, -0.8);
  list.slope(14, 8, 0, 7.6, 3, 9.9, packed('#3a5266'), 0.86, 0.94, -0.5);
  list.box(-4.6, 4.4, 0, 25, 1, 10, wood);
  for (const side of [-4.8, 4.8])
    list.box(-4.6, 5.4, side, 25, 1.4, 0.5, orange);
  // The engine shakes while it pumps.
  const shake = out === 1 ? Math.sin(seconds * 40) * 0.15 : 0;
  list.box(-3, 5.4 + shake, 0, 10, 6, 6, yellow);
  list.box(0.6, 11.2 + shake, 1.6, 1, 3, 1, black);
  list.tube(-11, 5.6 + shake, 0, 5, 5, 5, red, 'x');
  for (let puff = 0; puff < 4 * out; puff++) {
    const age = wrap(seconds * 0.7 + puff / 4, 1);
    const size = 1 + age * 2.6;
    list.ball(
      0.6,
      14 + age * 9,
      1.6 + age * 2,
      size,
      size,
      size,
      packed('#8d9094'),
    );
  }
  for (const side of [-3.6, 3.6]) {
    list.box(17.6, 5, side, 0.6, 1.3, 1.6, white, 0.3 + dark * 0.7);
    if (seconds % 1 < 0.5) list.box(-17, 5.4, side, 0.6, 1.3, 1.6, amber, 1);
  }
  list.box(13, 12.4, 0, 1.6, 1.2, 5, amber, seconds % 0.6 < 0.3 ? 1 : 0.3);
  list.at(0, 0, 0);
  if (out > 0) {
    // Two thick hoses go into the water.
    const from = z - 14;
    const reach = (from + 126) * out;
    const pieces = 7;
    for (const side of [-2.4, 2.4])
      for (let i = 0; i < pieces; i++) {
        const spot = (share: number) => {
          const at = from - reach * share;
          const down = Math.max(0, 1 - share * 3.4) * 6;
          return [
            x + side + Math.sin(share * 5) * side * 0.8,
            edsaHeight(at) + 0.3 + down,
            at,
          ] as const;
        };
        const [ax, ay, az] = spot(i / pieces);
        const [bx, by, bz] = spot((i + 1) / pieces);
        list.bar(ax, ay, az, bx, by, bz, 1.7, hose);
      }
    // The other one carries it away along the gutter.
    const away = 44 * out;
    list.box(457, 0, z - 6 + away / 2, 1.7, 1.7, away, hose);
    list.bar(x - 4, 6, z - 6, 457, 1, z - 6, 1.7, hose);
    if (out === 1) {
      const end = z - 6 + away;
      for (let i = 0; i < 5; i++) {
        const age = wrap(seconds * 1.6 + i / 5, 1);
        list.ball(
          457 + Math.sin(i * 2) * age * 2,
          1.4 - age,
          end + age * 9,
          2 + age * 2,
          1.4,
          2 + age * 2,
          foam,
        );
      }
      list.tube(457, 0.1, end + 16, 9, 0.5, 24, mud);
    }
  }
  for (const [i, side] of [-1, 1].entries())
    if (needed)
      person(
        'builder',
        955 + i,
        { x: x + side * 9, y: 0, z: z - 16, heading: 2 },
        i ? 'stand' : 'cheer',
        seconds * 0.5,
        {
          way: [
            [445, 1.2, 130],
            [445, 1.2, z + 8],
            [456, 0, z + 4],
          ],
        },
      );
  if (out > 0.5) write(now, 'BAHA', x, 11, z + 18.4, white, 0.52, 0.4);
}

/** Children turn the flood into a pool while a grown-up watches. */
function drawSwimmers(now: Now) {
  const { list, moment, seconds, person } = now;
  const depth = flood(moment);
  const { clock: hour } = moment;
  if (depth < 0.65 || hour < 6 || hour > 21) return;
  const level = avenueLevel(depth);
  const way = [
    [flooded.x, 1, 120],
    [flooded.x, 1, 30],
  ] as const;
  person('casual', 960, { x: 595, y: 0.6, z: -66, heading: 1 }, 'stand', 0, {
    way,
  });
  for (let i = 0; i < 5; i++) {
    const tire = i < 3;
    const place = {
      x: 584 + chance(i + 4) * 8,
      y: 0.6,
      z: -92 + i * 14,
      heading: 1 as const,
    };
    person('child', 961 + i, place, 'cheer', seconds * 1.4 + i * 0.3, {
      way,
      hide: tire,
      prop: (at, here) => {
        if (!tire) {
          if (here) splash(list, at.x, level, at.z, seconds + i * 0.4);
          return;
        }
        if (!here) {
          // An old tire is big enough to carry over a shoulder.
          list.at(at.x, at.y, at.z);
          list.tube(-0.4, 2.4, 2.8, 5.4, 5.4, 1.6, black, 'z');
          return;
        }
        const bob = Math.sin(seconds * 1.6 + i * 2) * 0.25;
        const x = at.x + Math.sin(seconds * 0.4 + i) * 2;
        const z = at.z + Math.sin(seconds * 0.3 + i * 2) * 4;
        const slant = Math.sin(seconds * 0.35 + i) * 1.4;
        list.at(x, level + bob, z, 1, slant);
        list.tube(0, -0.5, 0, 7, 1.8, 7, black, 'y', 0.86);
        list.tube(0, 1.25, 0, 3.6, 0.2, 3.6, mud);
        drawPerson(
          list,
          now.dressed('child', 961 + i),
          { x, y: level + bob - 0.2, z, heading: 1, slant },
          i === 1 ? 'wave' : 'sit',
          seconds,
        );
        splash(list, x - 5, level, z, seconds * 0.8 + i * 0.4);
      },
    });
  }
}

function splash(
  list: Now['list'],
  x: number,
  y: number,
  z: number,
  beat: number,
) {
  const age = wrap(beat, 1);
  list.at(x, y, z);
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05 + Math.floor(beat);
    const out = 1.4 + age * 3.4;
    list.ball(
      Math.cos(angle) * out,
      Math.sin(age * Math.PI) * 3,
      Math.sin(angle) * out,
      0.9,
      0.9,
      0.9,
      foam,
    );
  }
  list.at(0, 0, 0);
}

/** Riders wait under the railway until the worst of the rain is over. */
function drawShelter(now: Now) {
  const { list, moment, seconds, dark } = now;
  const { rain } = moment.plan;
  const pours =
    rainfall(moment) > 0.7 &&
    (typeof rain !== 'object' || -since(moment, rain.to) > 6);
  for (let i = 0; i < 7; i++) {
    const near = now.ease('shelter' + i, pours ? 1 : 0, 7 + i * 1.3);
    if (!near) continue;
    const away = 1 - near;
    const goal = -88 + i * 21 + chance(i) * 6;
    // They come up from the south and turn around to leave.
    const back = now.ease('shelterTurn' + i, pours ? 0 : 1, 1.6);
    drawVehicle(
      list,
      i % 3 === 1 ? 'delivery' : 'motorcycle',
      970.3 + i,
      {
        x: 503 + (i % 2) * 5 + Math.sin(near * Math.PI) * 1.5,
        y: 2,
        z: goal + (120 - goal) * away,
        heading: 2,
        slant: back * Math.PI + (near === 1 ? 0.35 : 0),
      },
      { dark, braking: near === 1, seconds, wet: true },
    );
  }
  list.at(0, 0, 0);
}
