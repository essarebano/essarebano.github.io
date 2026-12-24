import { ramp } from './calendar.ts';
import { buildSettlement, buildVillage } from './homes.ts';
import {
  chance,
  facades,
  packed,
  tint,
  type Color,
  type List,
} from './list.ts';

/**
 * A miniature Makati, not a map. Ayala Avenue runs across the picture. A park
 * modeled on Ayala Triangle Gardens lies in front of it and EDSA runs away on
 * the right. The real Ayala station is underground. Here the train is raised
 * over EDSA so that it can be seen.
 */
export const ayala = {
  near: -186,
  far: -252,
  median: -219,
  /** Lane centers from the far curb to the near one */
  lanes: [-244, -230, -208, -194],
};
export const edsa = {
  left: 452,
  right: 578,
  middle: 515,
  /** Lane centers from the left. The first three come toward the viewer. */
  lanes: [460, 474, 488, 542, 556, 570],
};
export const railway = {
  height: 32,
  tracks: [508, 522],
  from: -416,
  to: -284,
  sign: 515,
};
/** The mall at the end of the walkway */
export const mall = {
  x: 409,
  z: -318,
  long: 82,
  tall: 46,
  deep: 62,
  door: 388,
};
export const mallFront = mall.z + mall.deep / 2;
/**
 * The stairs of the station climb away from the viewer, from the sidewalk to
 * the landing beside each platform. The steps from the walkway start at gate.
 */
export const stairs = { foot: -278, top: -317, gate: -280 };
/** The walkway from the station to the offices, over Ayala Avenue to the park */
export const walkway = { height: 24, x: 402, back: -278, front: -156 };
export const crossing = 202;
/** The height of a floor in the unfinished tower */
export const storey = 13.5;
export const market = { left: 206, right: 250 };
export const busStops = { avenue: 398, terminal: -58 };
export const paths = { park: -140, sidewalk: -178, offices: -260 };
export const lampPosts = [-70, 10, 90, 170, 258, 350, 440, 600, 690];

/** The far edge of the land */
export const landEnd = -2200;
/** Umbrellas on the plaza */
export const cafe = [
  { x: 372, z: -116 },
  { x: 356, z: -78 },
  { x: 378, z: -56 },
  { x: 340, z: -36 },
  { x: 366, z: -14 },
];

/** EDSA dips under Ayala Avenue. */
/** The top of the water in the underpass, from empty to flooded */
export const poolLevel = (depth: number) => -22.4 + depth * 17.6;
/** Where traffic stops for the water, on both sides, and where it ends */
export const shore = { north: -340, south: -104, edge: -124 };
/** The flooded path beside the settlement, next to EDSA */
export const flooded = { x: 588, from: -172, to: 14 };
export const edsaHeight = (z: number) =>
  -22 * Math.min(ramp(-z, 110, 172), 1 - ramp(-z, 268, 335));

const [
  asphalt,
  line,
  paving,
  curb,
  grass,
  lawn,
  concrete,
  shade,
  path,
  trunk,
  steel,
  roof,
  glass,
  bronze,
  white,
  cream,
  brick,
  red,
  green,
  blue,
] = [
  '#565c69',
  '#e6dfc2',
  '#b8b4ab',
  '#d9d5ca',
  '#7fb35f',
  '#8fc26c',
  '#c3beb3',
  '#8d8a86',
  '#dcc79d',
  '#6d4a39',
  '#4a4f5c',
  '#9a9d9f',
  '#7fb4cc',
  '#b08a5e',
  '#eef0ee',
  '#e8d9ba',
  '#c08066',
  '#c9423c',
  '#4d9a5c',
  '#3a6fae',
].map(packed);
const leaves = ['#4f9350', '#5fa557', '#3f7f4a', '#74b45c'].map(packed);

/** Entrances along the offices: the middle of the door and the wall it is in */
export const entrances = [
  { x: -130, z: -275 },
  { x: -60, z: -283 },
  { x: -2, z: -274 },
  { x: 56, z: -264 },
  { x: 138, z: -270 },
  { x: 182, z: -277 },
  { x: 280, z: -269 },
  { x: 338, z: -280 },
];

/** The land and everything built on it. Far things only fit the 3D view. */
export function buildCity(list: List, far = false) {
  list.at(0, 0, 0);
  const flat = (
    left: number,
    right: number,
    back: number,
    front: number,
    color: Color,
    top = 0,
    thick = 1,
  ) =>
    list.box(
      (left + right) / 2,
      top - thick,
      (back + front) / 2,
      right - left,
      thick,
      front - back,
      color,
    );
  const wall = (
    x: number,
    z: number,
    long: number,
    tall: number,
    deep: number,
    color: Color,
    facade = facades.plain,
    pane = tint(glass, 0.75),
    y = 0,
  ) => list.box(x, y, z, long, tall, deep, color, 0, facade, pane, x * 7 + z);

  function tree(x: number, z: number, size = 1, y = 0) {
    const id = x * 3.1 + z * 1.7;
    list.tube(x, y, z, 2.6 * size, 10 * size, 2.6 * size, trunk, 'y', 0.55);
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4 + chance(id) * 6;
      const reach = i ? 4.6 * size : 0;
      list.leaf(
        x + Math.cos(angle) * reach,
        y + (11 + (i ? chance(id + i) * 5 : 6)) * size,
        z + Math.sin(angle) * reach,
        (4.2 + chance(id + i + 9) * 2) * size,
        leaves[Math.floor(chance(id + i * 5) * 4)],
      );
    }
  }
  function palm(x: number, z: number, y = 0) {
    const lean = (chance(x) - 0.5) * 3;
    list.tube(x, y, z, 2, 20, 2, trunk, 'y', 0.6, 0, lean);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + x;
      const [ax, az] = [Math.cos(angle), Math.sin(angle)];
      const color = leaves[i % 3];
      // Each frond rises from the crown, then bends down to a thin tip.
      const [bx, bz] = [x + lean + ax * 4.4, z + az * 4.4];
      list.slope(
        x + lean,
        y + 19.4,
        z,
        1.6,
        1.8,
        1.6,
        color,
        1.2,
        1.2,
        4.4 * ax,
        4.4 * az,
      );
      list.slope(
        bx + ax * 4,
        y + 18,
        bz + az * 4,
        0.7,
        3.2,
        0.7,
        color,
        2.6,
        2.6,
        -4 * ax,
        -4 * az,
      );
    }
  }
  /** Air conditioners, tanks and a parapet, as seen from a higher floor */
  function rooftop(
    x: number,
    z: number,
    y: number,
    long: number,
    deep: number,
  ) {
    const edge = 1.4;
    for (const side of [-1, 1]) {
      list.box(x, y, z + (side * (deep - edge)) / 2, long, 2, edge, curb);
      list.box(x + (side * (long - edge)) / 2, y, z, edge, 2, deep, curb);
    }
    for (let i = 0; i < 5; i++) {
      const at = x * 3 + z + i * 11;
      list.box(
        x + (chance(at) - 0.5) * (long - 14),
        y,
        z + (chance(at + 1) - 0.5) * (deep - 12),
        4 + chance(at + 2) * 7,
        2 + chance(at + 3) * 4,
        4 + chance(at + 4) * 5,
        [roof, white, shade][i % 3],
      );
    }
    // A water tank on legs, as on most roofs
    const [tx, tz] = [x + long * 0.3, z - deep * 0.28];
    for (const side of [-1.8, 1.8])
      list.box(tx + side, y, tz, 0.7, 3, 4, steel);
    list.tube(tx, y + 3, tz, 6, 5, 6, white);
    list.tube(tx, y + 8, tz, 6, 1.6, 6, roof, 'y', 0.2);
  }

  if (far) {
    // The rest of the city, for a camera that can see past the first blocks
    flat(-1500, edsa.left, landEnd, -470, tint(paving, 0.9), 0, 2);
    flat(edsa.right, 2200, landEnd, -470, tint(grass, 0.9), 0, 2);
    flat(-1500, -280, -470, 300, paving, 0, 2);
    flat(edsa.left, edsa.right, landEnd, -470, asphalt, 0, 2);
    for (let i = 0; i < 130; i++) {
      const x = -980 + chance(i) * 1400;
      const z = -500 - chance(i + 200) * 1200;
      const tall = 40 + chance(i + 400) ** 2 * 190;
      const long = 34 + chance(i + 600) * 34;
      wall(
        x,
        z,
        long,
        tall,
        long * (0.7 + chance(i + 3) * 0.5),
        [glass, cream, concrete, bronze, white][i % 5],
        1 + (i % 4),
      );
    }
    // Villages and their trees, then the towers of the next city
    for (let i = 0; i < 260; i++) {
      const x = edsa.right + 26 + chance(i + 40) * 900;
      const z = -480 - chance(i + 340) * 760;
      if (i % 5 === 0) {
        wall(x, z, 24, 11, 20, cream);
        list.slope(x, 11, z, 29, 8, 25, [brick, red, green][i % 3], 0.35, 0);
      } else list.leaf(x, 6, z, 12 + chance(i) * 9, leaves[i % 4]);
    }
    for (let i = 0; i < 34; i++)
      wall(
        640 + i * 34 + chance(i) * 20,
        -1360 - chance(i + 5) * 300,
        30,
        90 + chance(i + 9) * 190,
        30,
        [glass, white, concrete][i % 3],
        1 + (i % 3),
      );
    for (let z = -2100; z < -480; z += 40)
      for (const lane of [467, 481, 549, 563])
        flat(lane - 0.7, lane + 0.7, z, z + 18, line, 0.4);
    for (let i = 0; i < 16; i++) {
      wall(
        -320 - (i % 4) * 60,
        -290 - (i >> 2) * 66,
        46,
        60 + chance(i + 77) * 130,
        44,
        [cream, glass, concrete, brick][i % 4],
        1 + (i % 4),
      );
      wall(
        -300 - (i % 4) * 64,
        -150 + (i >> 2) * 60,
        44,
        40 + chance(i + 97) * 90,
        40,
        [concrete, glass, cream, white][i % 4],
        1 + (i % 4),
      );
    }
    for (let i = 0; i < 90; i++)
      list.leaf(
        905 + chance(i + 13) * 500,
        6,
        -160 + chance(i + 53) * 330,
        9 + chance(i) * 8,
        leaves[i % 4],
      );
    flat(900, 2200, -470, 300, tint(grass, 0.95), 0, 2);
    flat(900, 2200, ayala.far, ayala.near, asphalt, 0.2);
    flat(edsa.left, edsa.right, 200, 400, asphalt, 0, 2);
    flat(-280, edsa.left, 200, 400, paving, 0, 2);
    flat(edsa.right, 900, 200, 400, tint(grass, 0.95), 0, 2);
    for (let z = -2180; z < -470; z += 60) {
      list.tube(edsa.middle, 0, z, 7, railway.height - 4, 7, concrete);
      list.box(edsa.middle, railway.height - 4, z + 30, 30, 4, 60, concrete);
    }
    return;
  }

  // Land
  flat(-280, edsa.left, -470, ayala.far, paving, 0, 2);
  flat(-280, edsa.left, ayala.near, 200, paving, 0, 2);
  flat(edsa.right, 900, -470, ayala.far, grass, 0, 2);
  flat(edsa.right, 900, ayala.near, 200, grass, 0, 2);
  flat(-280, 900, ayala.far, ayala.near, asphalt, 0, 2.4);

  // Both sidewalks lie a step above the road.
  flat(-280, edsa.left, -300, ayala.far - 2, tint(paving, 1.05), 1);
  flat(-280, edsa.left, ayala.near + 2, -170, tint(paving, 1.05), 1);

  // Ayala Avenue
  for (const edge of [ayala.far - 1, ayala.near + 1])
    flat(-280, 900, edge - 1, edge + 1, curb, 1);
  for (const z of [-237, -201])
    for (let x = -270; x < 890; x += 26)
      flat(x, x + 11, z - 0.6, z + 0.6, line, 0.4);
  flat(-280, crossing - 12, ayala.median - 4, ayala.median + 4, grass, 1);
  flat(crossing + 12, edsa.left, ayala.median - 4, ayala.median + 4, grass, 1);
  flat(edsa.right, 900, ayala.median - 4, ayala.median + 4, grass, 1);
  for (let x = -262; x < 890; x += 38)
    if (Math.abs(x - crossing) > 18 && (x < edsa.left || x > edsa.right))
      palm(x, ayala.median, 1);
  for (let z = ayala.far + 3; z < ayala.near - 2; z += 6)
    flat(crossing - 7, crossing + 7, z, z + 3, white, 0.5);
  for (const [x, z] of [
    [crossing - 14, -211],
    [crossing - 14, -190],
    [crossing + 14, -248],
    [crossing + 14, -226],
  ])
    flat(x - 1, x + 1, z, z + 10, white, 0.5);

  // EDSA goes down to pass below the avenue and comes up again.
  for (let z = -470; z < 200; z += z < -340 || z >= -105 ? 65 : 5) {
    const deep = z < -340 || z >= -105 ? 65 : 5;
    const y = edsaHeight(z + deep / 2);
    const dim = z > -262 && z < -178 ? 0.3 : 1;
    flat(edsa.left, edsa.right, z, z + deep, tint(asphalt, dim), y, 3);
    if (Math.floor(z / 5) % 5 < 2 || deep > 5)
      for (const lane of [467, 481, 549, 563])
        flat(
          lane - 0.7,
          lane + 0.7,
          z,
          z + Math.min(deep, 12),
          tint(line, dim),
          y + 0.4,
        );
    // The yellow line of the busway
    for (const lane of [495.5, 534.5])
      flat(
        lane - 0.6,
        lane + 0.6,
        z,
        z + deep,
        tint(packed('#f0c63f'), dim),
        y + 0.4,
      );
    flat(497, 533, z, z + deep, tint(concrete, dim), y + 2, 3);
    if (y < -0.5) {
      for (const [x, side] of [
        [edsa.left - 1, 1],
        [edsa.right + 1, -1],
      ])
        list.box(
          x + side,
          y,
          z + deep / 2,
          2,
          // The walls end below the deck of the avenue.
          (z > -268 && z < -172 ? -4 : 4) - y,
          deep,
          tint(concrete, dim),
        );
    }
  }
  // The deck that carries the avenue
  flat(edsa.left, edsa.right, -268, -172, asphalt, 0, 4);
  flat(edsa.left, edsa.right, -268, ayala.far, paving, 1, 5);
  flat(edsa.left, edsa.right, ayala.near, -172, paving, 1, 5);
  list.box(edsa.middle, 1, -172.6, 126, 4, 1.4, concrete);
  // The railing opens where the stairs of the station come down.
  for (const [x, long] of [
    [460, 16],
    [edsa.middle, 62],
    [570, 16],
  ])
    list.box(x, 1, -267.4, long, 4, 1.4, concrete);
  for (const x of [476, 554]) flat(x - 8, x + 8, -283, -267, paving, 1, 4);

  // MRT
  for (let z = -455; z < 180; z += 52)
    if (z < -268 || z > -176) {
      const y = edsaHeight(z);
      list.tube(edsa.middle, y, z, 8, railway.height - 11 - y, 8, concrete);
      list.slope(edsa.middle, railway.height - 11, z, 8, 7, 8, shade, 3.2, 1.2);
    }
  flat(499, 531, -470, 200, concrete, railway.height, 4);
  for (const x of [499.6, 530.4])
    list.box(x, railway.height, -135, 1.4, 3, 670, curb);
  for (const track of railway.tracks) {
    flat(track - 4.4, track + 4.4, -470, 200, shade, railway.height + 0.4);
    for (const rail of [-2.6, 2.6])
      flat(
        track + rail - 0.5,
        track + rail + 0.5,
        -470,
        200,
        steel,
        railway.height + 0.9,
      );
  }
  // The station: a platform on each side and a long roof with a gap to see in
  const mid = (railway.from + railway.to) / 2;
  const deep = railway.to - railway.from;
  for (const [x, side] of [
    [492, -1],
    [538, 1],
  ]) {
    flat(x - 7, x + 7, railway.from, railway.to, cream, railway.height + 2, 7);
    flat(
      x - side * 6.4 - 0.6,
      x - side * 6.4 + 0.6,
      railway.from,
      railway.to,
      packed('#f0c63f'),
      railway.height + 2.4,
    );
    // A glass wall, with a way in from the stairs
    for (const [from, to] of [
      [railway.from, stairs.top - 8],
      [stairs.top + 13, railway.to],
    ])
      list.box(
        x + side * 6.6,
        railway.height + 2,
        (from + to) / 2,
        1,
        9,
        to - from,
        tint(glass, 1.1),
      );
    // One sloping sheet that rises toward the tracks, on a thin frame
    list.slope(
      x + side * 6,
      railway.height + 14,
      mid,
      7,
      5.4,
      deep + 6,
      packed('#3d78b5'),
      0.5,
      1,
      -side * 9,
    );
    list.box(x - side * 4, railway.height + 19, mid, 5, 0.9, deep + 6, white);
    for (let z = railway.from + 10; z < railway.to - 4; z += 22) {
      if (z > stairs.top - 14 && z < stairs.top + 18) continue;
      list.box(x + side * 4.6, railway.height + 2, z, 2, 2, 8, trunk);
      list.box(
        x + side * 5.8,
        railway.height + 7,
        z + 9,
        0.6,
        3,
        7,
        packed('#f0c63f'),
      );
    }
    // Stairs and an escalator go up from the sidewalk to a landing.
    for (let step = 0; step < 13; step++) {
      const z = stairs.foot - 1.5 - step * 3;
      const tall = 0.9 + step * 2.68;
      list.box(x + side * 15, 1, z, 5, tall, 3, step % 2 ? curb : concrete);
    }
    const rise = railway.height + 1;
    const run = stairs.foot - stairs.top;
    list.slope(
      x + side * 19.4,
      1,
      stairs.top + run / 2 + 2,
      3,
      rise,
      run,
      steel,
      1,
      0.08,
      0,
      -run / 2,
    );
    for (const rail of [17.8, 21])
      list.bar(
        x + side * rail,
        4,
        stairs.foot,
        x + side * rail,
        railway.height + 6,
        stairs.top,
        0.7,
        shade,
      );
    flat(
      Math.min(x + side * 7, x + side * 21),
      Math.max(x + side * 7, x + side * 21),
      stairs.top - 8,
      stairs.top + 1,
      cream,
      railway.height + 2,
      3,
    );
    for (let z = railway.from + 6; z < railway.to; z += 24)
      list.tube(x + side * 6.2, railway.height + 2, z, 1.4, 13, 1.4, steel);
    for (let z = -400; z < -300; z += 45)
      // The columns stand on the median, clear of the bus lanes.
      list.tube(x - side * 7, 0, z, 5, railway.height - 4, 6, concrete);
  }

  // Tickets are sold on the floor below the tracks.
  wall(
    edsa.middle,
    railway.to - 22,
    58,
    11,
    42,
    white,
    facades.bands,
    tint(glass, 0.9),
    railway.height - 16,
  );
  list.box(
    edsa.middle,
    railway.height - 5,
    railway.to - 21,
    60,
    1.6,
    48,
    packed('#3d78b5'),
  );
  list.box(edsa.middle, railway.height + 31, railway.to + 2, 46, 2, 3, steel);
  for (const side of [-21, 21])
    list.box(
      edsa.middle + side,
      railway.height + 2,
      railway.to + 2,
      1.6,
      29,
      1.6,
      steel,
    );
  // The walkway
  const { height: deck, x: bridge, back, front } = walkway;
  const rails = (
    x: number,
    z: number,
    long: number,
    wide: number,
    /** The ends of each railing, where a way joins this one */
    gaps: readonly [number, number] = [0, 0],
  ) => {
    flat(
      x - long / 2,
      x + long / 2,
      z - wide / 2,
      z + wide / 2,
      curb,
      deck,
      2.4,
    );
    if (long > wide)
      for (const side of [-1, 1]) {
        list.box(
          x,
          deck,
          z + (side * wide) / 2,
          long,
          3.4,
          0.7,
          packed('#8fc4d4'),
        );
        list.box(x, deck + 3.4, z + (side * wide) / 2, long, 0.7, 1, steel);
      }
    else
      for (const [i, side] of [-1, 1].entries()) {
        const open = gaps[i];
        const at = z + open / 2;
        const edge = x + (side * long) / 2;
        list.box(edge, deck, at, 0.7, 3.4, wide - open, packed('#8fc4d4'));
        list.box(edge, deck + 3.4, at, 1, 0.7, wide - open, steel);
      }
  };
  rails((bridge + 5 + 486) / 2, back, 486 - bridge - 5, 11);
  rails(bridge, (back + front) / 2 - 0.5, 11, front - back + 11, [12, 12]);
  flat(
    479.4,
    486,
    stairs.top + 1,
    stairs.gate - 24,
    cream,
    railway.height + 2,
    3,
  );
  // Into the mall, and up the steps to the platform
  flat(386, 397, -284, -272, curb, deck, 2.4);
  for (let step = 0; step < 8; step++)
    flat(
      480,
      485,
      stairs.gate - step * 3 - 3,
      stairs.gate - step * 3,
      step % 2 ? curb : concrete,
      deck + 1.25 * (step + 1),
      3,
    );
  for (const [x, z] of [
    [bridge, -184.6],
    [bridge, ayala.median],
    [bridge, -267],
    [440, back],
    [462, back],
  ])
    list.tube(x, 0, z, 3.4, deck - 2, 3.4, concrete);
  // Stairs down to the bus terminal
  for (let step = 0; step < 14; step++)
    list.box(
      bridge + 2,
      0,
      front + 5.2 + step * 2.4,
      9,
      deck - 0.8 - step * 1.65,
      2.4,
      step % 2 ? curb : concrete,
    );

  // The triangle park. Its long side slants toward the viewer.
  for (let z = -172; z < 200; z += 2) {
    const right = 372 - (z + 172) * 0.42;
    flat(
      -280,
      right,
      z,
      z + 2,
      chance(Math.floor(z / 12)) > 0.5 ? grass : lawn,
      0.8,
    );
    flat(right, right + 2, z, z + 2, curb, 1.2);
  }
  flat(-280, 364, paths.park - 7, paths.park + 7, path, 1.1);
  // Trails that bend. Short pieces keep their edges smooth.
  for (let z = -133; z < 38; z += 1.5) {
    const x = 262 + Math.sin((z + 132) * 0.044) * 46;
    flat(x - 6, x + 6, z, z + 1.5, path, 1.1);
  }
  for (let x = -60; x < 260; x += 4) {
    const z = -14 + Math.sin((x + 60) * 0.0375) * 6;
    flat(x, x + 4, z - 5, z + 5, path, 1.05);
  }
  for (let x = -270; x < 360; x += 27)
    if (Math.abs(x - crossing) > 16 && (x < 330 || x > 350))
      tree(x + chance(x) * 6, -156, 0.78, 1);
  for (const [x, z, size] of [
    [-12, -112, 1.9],
    [18, -76, 2.1],
    [-30, -44, 2.2],
    [24, -28, 1.7],
    [-6, 8, 2.4],
    [38, 14, 1.8],
    [226, -112, 1.4],
    [330, -118, 1.5],
    [322, -84, 1.6],
    [300, -40, 1.8],
    [312, -2, 1.7],
    [270, 12, 1.9],
    [222, 16, 1.6],
    [-80, -90, 2],
    [-130, -40, 2.2],
    [-190, -100, 2],
    [-150, 10, 2],
    [130, 34, 1.8],
    [80, 46, 2],
    [190, 48, 2],
  ])
    tree(x, z, size, 1);
  for (let i = 0; i < 40; i++) {
    const x = -260 + i * 15.6;
    if (Math.abs(x - crossing) > 14)
      list.leaf(x, 2, -167, 2.6 + chance(i) * 1.4, leaves[i % 4]);
  }
  for (const [x, z] of [
    [70, -150],
    [150, -150],
    [292, -150],
    [246, -128],
  ]) {
    for (const side of [-3.4, 3.4])
      list.box(x + side, 1, z, 0.8, 1.6, 2.4, steel);
    list.box(x, 2.4, z, 9, 0.7, 2.8, trunk);
    list.slope(x, 3.4, z - 1.2, 9, 2.4, 0.6, trunk, 1, 1, 0, -0.6);
  }

  // A plaza with café tables, and the bus terminal beside EDSA
  for (let z = -170; z < 200; z += 2) {
    const left = 378 - (z + 172) * 0.42;
    flat(
      left,
      386,
      z,
      z + 2,
      Math.floor(z / 4) % 4 ? paving : tint(paving, 1.07),
      0.4,
    );
  }
  flat(386, edsa.left, -170, -113, paving, 1);
  flat(386, 405, -113, 200, paving, 0.4);
  wall(421, -67, 34, 20, 94, cream, facades.bands, tint(glass, 0.85));
  flat(403, 439, -115, -19, tint(green, 1.15), 21.5);
  rooftop(421, -67, 20, 36, 96);
  for (const z of [-104, -78, -52]) tree(416, z, 0.55, 21);
  list.slope(445, 15, -67, 17, 2.2, 94, blue, 0.7, 1, -2.4);
  for (let z = -112; z < -20; z += 18)
    list.tube(451, 1, z, 1.2, 14, 1.2, steel);
  flat(438, 452, -124, -20, curb, 1.2);

  for (const [i, { x, z }] of cafe.entries()) {
    const cloth = [red, cream, green][i % 3];
    list.tube(x, 0.4, z, 0.9, 13, 0.9, steel);
    list.tube(x, 9.6, z, 16, 4.2, 16, cloth, 'y', 0.08);
    list.tube(x, 9, z, 16, 0.7, 16, tint(cloth, 0.85));
    list.tube(x, 3.8, z, 6.4, 0.7, 6.4, white);
    list.tube(x, 0.4, z, 3, 0.6, 3, steel);
    for (const side of [-6, 6]) {
      list.box(x + side, 0.4, z + 2, 3, 2, 3, trunk);
      list.box(x + side * 1.24, 2.4, z + 2, 0.6, 3.4, 3, trunk);
    }
  }
  for (const [x, z] of [
    [384, -128],
    [399, -96],
    [399, -30],
    [332, -8],
    [318, 24],
  ]) {
    list.tube(x, 0.4, z, 6, 3.4, 6, brick, 'y', 1.3);
    list.leaf(x, 6.4, z, 4.4, leaves[1]);
    list.ball(x + 2, 8.6, z + 3, 1.6, 1.6, 1.6, red);
    list.ball(x - 2.6, 7, z + 3.4, 1.6, 1.6, 1.6, white);
  }
  // The stop on the avenue
  const stop = busStops.avenue - 34;
  list.slope(stop, 13, -180, 40, 1.8, 11, packed('#3d78b5'), 0.96, 0.7);
  for (const x of [-18, 18]) list.tube(stop + x, 1, -184.4, 1, 12, 1, steel);
  for (const x of [-18, 0, 18]) list.tube(stop + x, 1, -175.4, 1, 12, 1, steel);
  // An ad hangs above the heads of people who come in from behind.
  list.box(stop, 9.6, -175.4, 34, 3.4, 0.7, packed('#8fc4d4'));
  for (const x of [-12, 12]) list.box(stop + x, 1, -176.6, 9, 2.2, 2, trunk);
  list.tube(stop + 23, 1, -184, 0.9, 15, 0.9, steel);
  list.box(stop + 23, 14, -184, 7, 7, 1, blue);

  // Street lamps
  for (const x of lampPosts)
    for (const [z, side] of [
      [-182, -1],
      [-254.4, 1],
    ]) {
      list.tube(x, 1, z, 1.3, 21, 1.3, steel, 'y', 0.6);
      list.bar(x, 21, z, x, 23, z + side * 6, 0.8, steel);
    }

  // A flagpole at the corner of the park
  list.tube(158, 1, -128, 7, 2, 7, curb);
  list.tube(158, 3, -128, 1.1, 44, 1.1, white, 'y', 0.6);
  list.ball(158, 47, -128, 2, 2, 2, packed('#f0c63f'));

  drawTowers();
  drawVillage();

  function drawTowers() {
    const back = -300;
    /** The tallest one, with a stepped crown and a mast */
    wall(
      56,
      back,
      54,
      168,
      52,
      packed('#a9cbd8'),
      facades.fins,
      packed('#4f7f9c'),
    );
    wall(
      56,
      back + 2,
      34,
      176,
      54,
      packed('#bcd8e0'),
      facades.fins,
      packed('#5a8dab'),
    );
    wall(56, back, 44, 10, 42, white, facades.plain, glass, 168);
    wall(56, back, 32, 9, 32, packed('#a9cbd8'), facades.plain, glass, 178);
    wall(56, back, 18, 9, 18, white, facades.plain, glass, 187);
    list.tube(56, 196, back, 2.4, 34, 2.4, white, 'y', 0.25);
    wall(56, back + 6, 64, 14, 60, concrete, facades.bands);

    /** A blue tower that narrows on the way up, with a curved cap */
    const slope = [48, 48, 47, 45, 42, 38, 33];
    for (let i = 0; i < 6; i++)
      list.box(
        138,
        i * 27,
        back - 4,
        slope[i],
        27,
        slope[i] - 2,
        packed('#5f93bd'),
        0,
        facades.bands,
        packed('#2f5f8c'),
        i * 9,
      );
    // Two slanted sails close the top.
    list.slope(138, 162, back - 4, 36, 20, 33, packed('#86b7d8'), 0.3, 0.9, 11);
    list.slope(130, 162, back - 4, 14, 12, 33.6, white, 0.3, 0.9, 6);
    wall(138, back + 2, 58, 11, 56, white, facades.bands);

    // Homes and offices on the far left
    wall(-2, back + 2, 44, 104, 48, cream, facades.homes, packed('#7b8f98'));
    rooftop(-2, back + 2, 104, 44, 48);
    wall(-60, back - 6, 58, 138, 46, bronze, facades.grid, packed('#4b4a55'));
    rooftop(-60, back - 6, 138, 58, 46);
    wall(-130, back, 60, 90, 50, glass, facades.bands);
    rooftop(-130, back, 90, 60, 50);
    wall(-205, back, 60, 150, 50, white, facades.fins);
    wall(182, back - 2, 30, 46, 50, brick, facades.grid, packed('#5b4a48'));
    rooftop(182, back - 2, 46, 30, 50);

    /** Twin glass blocks beside the park, one with a slanted top */
    wall(
      280,
      back,
      48,
      132,
      50,
      packed('#8fb9bf'),
      facades.bands,
      packed('#41707e'),
    );
    list.slope(280, 132, back, 48, 24, 50, packed('#a9ced2'), 0.04, 1, 23);
    wall(280, back + 3, 56, 12, 56, cream, facades.bands);

    /** A curved hotel with rows of balconies */
    for (let i = 0; i < 5; i++)
      wall(
        320 + i * 9,
        back + Math.abs(i - 2) * 4,
        9.4,
        58,
        40,
        packed('#e3cfa4'),
        facades.homes,
        packed('#8a6f58'),
      );
    list.box(338, 58, back, 44, 2.4, 44, packed('#b5654d'));
    list.box(338, 60, back, 18, 5, 18, packed('#e3cfa4'));
    list.slope(338, 65, back, 22, 7, 22, packed('#b5654d'), 0.1, 0.1);

    // Glass doors under a canopy, where people go in and out
    for (const [i, { x, z }] of entrances.entries()) {
      list.box(x, 0, z + 0.6, 15, 13, 1.2, tint(glass, 1.2));
      list.box(x, 0, z + 1, 11, 11, 1, packed('#22303a'));
      list.box(x, 0, z + 1.4, 0.8, 11, 0.8, white);
      list.slope(
        x,
        12.6,
        z + 4,
        19,
        2.2,
        8,
        i % 2 ? packed('#3d78b5') : bronze,
        1,
        0.3,
        0,
        -2.8,
      );
      flat(x - 7, x + 7, z, z + 7, packed('#6b4a45'), 1.3);
    }

    // The mall at the end of the walkway, with a garden on the roof
    drawMall();

    // The second row
    const second = -404;
    wall(
      -20,
      second,
      60,
      176,
      52,
      packed('#c9b79a'),
      facades.homes,
      packed('#6d6a70'),
    );
    wall(
      98,
      second,
      50,
      150,
      50,
      packed('#8f9fae'),
      facades.fins,
      packed('#4f6377'),
    );
    wall(
      172,
      second - 8,
      38,
      118,
      48,
      packed('#d3cdbf'),
      facades.grid,
      packed('#6f8794'),
    );
    rooftop(172, second - 8, 118, 38, 48);
    wall(
      284,
      second,
      40,
      168,
      46,
      packed('#c98f6f'),
      facades.homes,
      packed('#5b4f55'),
    );
    rooftop(284, second, 168, 40, 46);
    wall(
      338,
      second,
      46,
      142,
      50,
      packed('#7fa9c4'),
      facades.fins,
      packed('#3f6787'),
    );
    rooftop(338, second, 142, 46, 50);

    // One more tower is always going up.
    // The floors are high enough for the people who build it.
    const floors = 8;
    // Builders come up inside the concrete core.
    list.box(410, 38, second, 13, storey * 7, 11, tint(concrete, 0.9));
    for (let i = 0; i < floors; i++) {
      list.box(410, 38 + i * storey, second, 44, 1.6, 40, concrete);
      if (i < floors - 1)
        for (const x of [-20, -7, 7, 20])
          for (const z of [-17, 17])
            list.box(
              410 + x,
              39.6 + i * storey,
              second + z,
              2,
              storey - 1.6,
              2,
              shade,
            );
    }
    wall(410, second, 44, 38, 40, packed('#4f9d72'), facades.plain);

    // The side street hosts the food market.
    flat(
      market.left - 2,
      market.right + 2,
      -470,
      ayala.far - 16,
      tint(paving, 0.92),
      0.4,
    );
    for (let z = -300; z > -460; z -= 40) tree(market.right + 0, z, 0.7);
    // Offices behind it have doors on the side street.
    for (const [x, z, side] of [
      [264, -404, -1],
      [191, -426, 1],
    ]) {
      list.box(x + side * 0.6, 0, z, 1.2, 11, 11, packed('#22303a'));
      list.box(x + side * 4, 12, z, 8, 1.4, 16, white);
    }
  }

  function drawMall() {
    const { x, z, long, tall, deep, door } = mall;
    wall(x, z, long, tall, deep, white, facades.plain);
    // Shop windows, a floor of posters and a glass hall over the doors
    wall(
      x,
      mallFront,
      long - 4,
      13,
      1,
      cream,
      facades.bands,
      packed('#f3c98b'),
      1,
    );
    wall(
      door,
      mallFront + 2,
      24,
      40,
      6,
      packed('#a9ced2'),
      facades.fins,
      packed('#4f8aa0'),
    );
    list.slope(door, 40, mallFront + 1, 24, 9, 8, packed('#c4e2e6'), 0, 1);
    list.box(door, 0, mallFront + 5.4, 14, 11, 0.8, packed('#2c3e4a'));
    list.box(door, 0, mallFront + 5.8, 0.8, 11, 0.8, white);
    list.slope(door, 12, mallFront + 9, 22, 2.4, 9, red, 1, 0.3, 0, -3);
    // The doors at the end of the walkway
    list.box(
      393,
      walkway.height,
      mallFront + 5.2,
      10,
      11,
      0.8,
      packed('#2c3e4a'),
    );
    list.box(393, walkway.height + 11, mallFront + 5.6, 12, 1.2, 2, red);
    rooftop(x, z, tall, long, deep);
    // A garden and a skylight on the roof
    flat(x - 34, x - 4, z - 22, z + 14, green, tall + 1.4);
    for (const [dx, dz] of [
      [-28, -14],
      [-16, -16],
      [-28, 6],
      [-12, 8],
    ])
      tree(x + dx, z + dz, 0.62, tall + 1);
    list.box(x + 20, tall, z, 32, 2, 42, white);
    list.slope(x + 20, tall + 2, z, 30, 9, 40, packed('#a9d8e6'), 0, 0.86);
  }

  function drawVillage() {
    flat(edsa.right, 900, -268, ayala.far, paving, 1);
    flat(edsa.right, 900, ayala.near, -170, paving, 1);
    flat(edsa.right + 2, edsa.right + 14, -470, -268, paving, 1);
    flat(edsa.right + 2, edsa.right + 14, -172, 200, paving, 1);
    buildVillage({ list, flat, tree });
    buildSettlement({ list, flat, tree });
    for (let i = 0; i < 34; i++)
      tree(
        818 + chance(i + 7) * 76,
        -150 + chance(i + 170) * 330,
        1.1 + chance(i + 30) * 0.7,
      );
  }
}

/** Signs that change through the day, on roofs and walls */
export const billboards = [
  { x: 138, y: 14, z: -270.4, long: 30, tall: 17 },
  { x: 426, y: 30, z: -285.6, long: 40, tall: 12 },
  { x: 182, y: 50, z: -276, long: 26, tall: 15 },
];
/** The crane on the unfinished tower */
export const crane = { x: 398, y: 39.6 + 7 * storey, z: -404 };
