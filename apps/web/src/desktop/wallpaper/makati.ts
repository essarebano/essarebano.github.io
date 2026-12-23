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
/** The walkway from the station to the offices, over Ayala Avenue to the park */
export const walkway = { height: 24, x: 402, back: -278, front: -156 };
export const crossing = 202;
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
    list.box(x, y, z, 1.8 * size, 9 * size, 1.8 * size, trunk);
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
    list.box(x, y, z, 1.3, 19, 1.3, trunk);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + x;
      for (let reach = 1; reach < 4; reach++)
        list.box(
          x + Math.cos(angle) * reach * 2.2,
          y + 20 - reach * reach * 0.35,
          z + Math.sin(angle) * reach * 2.2,
          2.6,
          0.9,
          2.6,
          leaves[i % 3],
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
        list.box(x, 11, z, 28, 3, 24, [brick, red, green][i % 3]);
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
      list.box(edsa.middle, 0, z, 6, railway.height - 4, 6, concrete);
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
          4 - y,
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
  list.box(edsa.middle, 1, -267.4, 126, 4, 1.4, concrete);

  // MRT
  for (let z = -455; z < 180; z += 52)
    if (z < -268 || z > -176) {
      const y = edsaHeight(z);
      list.box(edsa.middle, y, z, 7, railway.height - 5 - y, 7, concrete);
      list.box(edsa.middle, railway.height - 7, z, 24, 3, 9, shade);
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
    list.box(
      x + side * 6.6,
      railway.height + 2,
      mid,
      1,
      9,
      deep,
      tint(glass, 1.1),
    );
    // The roof rises toward the tracks in three steps.
    for (let i = 0; i < 3; i++)
      list.box(
        x + side * (6 - i * 4),
        railway.height + 14 + i * 1.8,
        mid,
        5,
        1.8,
        deep + 6,
        i % 2 ? white : packed('#3d78b5'),
      );
    for (let z = railway.from + 10; z < railway.to - 4; z += 22) {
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
    // Stairs and an escalator from the street
    for (let step = 0; step < 13; step++) {
      list.box(
        x + side * 15,
        0,
        railway.to + 4 - step * 3,
        4,
        2 + step * 2.2,
        3,
        step % 2 ? curb : concrete,
      );
      list.box(
        x + side * 19,
        0,
        railway.to + 4 - step * 3,
        3,
        2 + step * 2.2,
        3,
        step % 2 ? steel : shade,
      );
    }
    for (let z = railway.from + 6; z < railway.to; z += 24)
      list.box(x + side * 3, railway.height + 2, z, 1.2, 12, 1.2, steel);
    for (let z = -400; z < -300; z += 45)
      list.box(x, 0, z, 6, railway.height - 4, 6, concrete);
  }

  // Tickets are sold on the floor below the tracks.
  wall(
    edsa.middle,
    railway.to - 22,
    74,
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
    78,
    1.6,
    48,
    packed('#3d78b5'),
  );
  list.box(edsa.middle, railway.height + 31, railway.to - 1, 46, 2, 3, steel);
  for (const side of [-21, 21])
    list.box(
      edsa.middle + side,
      railway.height + 2,
      railway.to - 1,
      1.6,
      29,
      1.6,
      steel,
    );
  // The walkway
  const { height: deck, x: bridge, back, front } = walkway;
  const rails = (x: number, z: number, long: number, wide: number) => {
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
      for (const side of [-1, 1]) {
        list.box(
          x + (side * wide) / 2,
          deck,
          z,
          0.7,
          3.4,
          wide === long ? 1 : 1,
          steel,
        );
        list.box(
          x + (side * long) / 2,
          deck,
          z,
          0.7,
          3.4,
          wide,
          packed('#8fc4d4'),
        );
        list.box(x + (side * long) / 2, deck + 3.4, z, 1, 0.7, wide, steel);
      }
  };
  rails((bridge + 5 + 486) / 2, back, 486 - bridge - 5, 11);
  rails(bridge, (back + front) / 2 - 0.5, 11, front - back + 11);
  for (let z = -300; z < back; z += 6)
    flat(480, 490, z, z + 6, curb, deck + (back - z) * 0.4, 3);
  for (const [x, z] of [
    [bridge, -184],
    [bridge, ayala.median],
    [bridge, -256],
    [440, back],
    [474, back],
  ])
    list.box(x, 0, z, 3, deck - 2, 3, concrete);
  // Stairs down to the bus terminal
  for (let step = 0; step < 12; step++)
    list.box(
      bridge + 2,
      0,
      front + 6 + step * 2.4,
      9,
      deck - 1 - step * 2,
      2.4,
      step % 2 ? curb : concrete,
    );

  // The triangle park. Its long side slants toward the viewer.
  for (let z = -172; z < 200; z += 4) {
    const right = 372 - (z + 172) * 0.42;
    flat(
      -280,
      right,
      z,
      z + 4,
      chance(Math.floor(z / 12)) > 0.5 ? grass : lawn,
      0.8,
    );
    flat(right, right + 2, z, z + 4, curb, 1.2);
  }
  flat(-280, 364, paths.park - 7, paths.park + 7, path, 1.1);
  for (let i = 0; i < 34; i++) {
    const z = -132 + i * 5;
    const x = 262 + Math.sin(i * 0.22) * 46;
    flat(x - 6, x + 6, z, z + 5, path, 1.1);
  }
  for (let i = 0; i < 40; i++)
    flat(
      -60 + i * 8,
      -52 + i * 8,
      -14 + Math.sin(i * 0.3) * 6 - 5,
      -14 + Math.sin(i * 0.3) * 6 + 5,
      path,
      1.05,
    );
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
    list.box(x, 1, z, 9, 2, 2.6, trunk);
    list.box(x, 3, z - 1.4, 9, 2.4, 0.7, trunk);
  }

  // A plaza with café tables, and the bus terminal beside EDSA
  for (let z = -170; z < 200; z += 4) {
    const left = 378 - (z + 172) * 0.42;
    flat(
      left,
      386,
      z,
      z + 4,
      Math.floor(z / 4) % 4 ? paving : tint(paving, 1.07),
      0.4,
    );
  }
  wall(421, -72, 34, 20, 104, cream, facades.bands, tint(glass, 0.85));
  flat(403, 439, -125, -19, tint(green, 1.15), 21.5);
  rooftop(421, -72, 20, 36, 106);
  for (const z of [-104, -78, -52]) tree(416, z, 0.55, 21);
  list.box(445, 15, -72, 17, 1.6, 100, blue);
  for (let z = -116; z < -24; z += 18) list.box(452, 1, z, 1.2, 14, 1.2, steel);
  flat(438, 452, -124, -20, curb, 1.2);

  for (const [i, { x, z }] of cafe.entries()) {
    list.box(x, 0.4, z, 1, 11, 1, steel);
    list.box(x, 10, z, 15, 1.4, 15, [red, cream, green][i % 3]);
    list.box(x, 11.4, z, 9, 1.6, 9, [red, cream, green][i % 3]);
    list.box(x, 3.6, z, 6, 0.8, 6, white);
  }
  for (const [x, z] of [
    [349, -140],
    [390, -96],
    [390, -30],
    [332, -8],
    [318, 24],
  ]) {
    list.box(x, 0.4, z, 8, 3, 8, brick);
    list.leaf(x, 6, z, 5, leaves[1]);
    list.box(x + 2, 9, z + 4, 1.6, 1.6, 1.6, red);
    list.box(x - 3, 7, z + 4, 1.6, 1.6, 1.6, white);
  }
  // The stop on the avenue
  const stop = busStops.avenue - 34;
  list.box(stop, 13, -180, 40, 1.4, 11, packed('#3d78b5'));
  for (const x of [-18, 0, 18]) list.box(stop + x, 1, -184, 1, 12, 1, steel);
  list.box(stop, 1, -175.5, 38, 9, 0.7, packed('#8fc4d4'));
  list.box(stop, 1, -177.5, 26, 2.4, 2.4, trunk);
  list.box(stop + 23, 1, -183, 1, 15, 1, steel);
  list.box(stop + 23, 14, -183, 7, 7, 1.2, blue);

  // Street lamps
  for (const x of lampPosts)
    for (const [z, side] of [
      [-182, -1],
      [-256, 1],
    ]) {
      list.box(x, 1, z, 1, 21, 1, steel);
      list.box(x, 21.5, z + side * 3, 1, 0.8, 7, steel);
    }

  // A flagpole at the corner of the park
  list.box(158, 1, -128, 7, 2, 7, curb);
  list.box(158, 3, -128, 1, 44, 1, white);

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
    list.box(56, 196, back, 2, 34, 2, white);
    wall(56, back + 6, 64, 14, 60, concrete, facades.bands);

    /** A blue tower that narrows on the way up, with a curved cap */
    const slope = [48, 48, 47, 45, 42, 38];
    slope.forEach((long, i) =>
      wall(
        138,
        back - 4,
        long,
        27,
        46 - (48 - long),
        packed('#5f93bd'),
        facades.bands,
        packed('#2f5f8c'),
        i * 27,
      ),
    );
    for (let i = 0; i < 6; i++)
      list.box(
        138 + i * 2.4,
        162 + i * 3.4,
        back - 4,
        34 - i * 4.8,
        3.6,
        34 - i * 3,
        i % 2 ? packed('#86b7d8') : white,
      );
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
    for (let i = 0; i < 10; i++)
      list.box(
        280 + i * 2.4,
        132 + i * 2.2,
        back,
        48 - i * 4.8,
        2.4,
        50,
        i % 2 ? packed('#a9ced2') : packed('#8fb9bf'),
      );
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
    list.box(338, 65, back, 20, 2, 20, packed('#b5654d'));

    // Glass doors under a canopy, where people go in and out
    for (const [i, { x, z }] of entrances.entries()) {
      list.box(x, 0, z + 0.6, 15, 13, 1.2, tint(glass, 1.2));
      list.box(x, 0, z + 1, 11, 11, 1, packed('#22303a'));
      list.box(x, 0, z + 1.4, 0.8, 11, 0.8, white);
      list.box(x, 13, z + 4, 19, 1.4, 8, i % 2 ? packed('#3d78b5') : bronze);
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
    const floors = 11;
    for (let i = 0; i < floors; i++) {
      list.box(410, 38 + i * 9, second, 44, 1.6, 40, concrete);
      if (i < floors - 1)
        for (const x of [-20, -7, 7, 20])
          for (const z of [-17, 17])
            list.box(410 + x, 39.6 + i * 9, second + z, 2, 7.4, 2, shade);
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
    for (let i = 0; i < 4; i++)
      list.box(
        door,
        40 + i * 2,
        mallFront + 1,
        24 - i * 5,
        2,
        8,
        i % 2 ? white : packed('#a9ced2'),
      );
    list.box(door, 0, mallFront + 5.4, 14, 11, 0.8, packed('#2c3e4a'));
    list.box(door, 0, mallFront + 5.8, 0.8, 11, 0.8, white);
    list.box(door, 12, mallFront + 9, 22, 1.4, 9, red);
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
    for (let i = 0; i < 4; i++)
      list.box(
        x + 20,
        tall + i * 2.4,
        z,
        30 - i * 7,
        2.4,
        40 - i * 4,
        i % 2 ? packed('#bfe3ee') : packed('#8fc4d4'),
      );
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
export const crane = { x: 398, y: 137, z: -404 };
