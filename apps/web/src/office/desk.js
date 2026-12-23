import {
  P,
  rect,
  star,
  line,
  path,
  poly,
  tile,
  box,
  add,
  oval,
  face,
  gradient,
  glow,
  ink,
  seam,
  wood,
  darkwood,
  metal,
  gold,
  rand,
  pick,
} from './pixel';
import { across, places } from './layout';

export const notebook = { x: 72, y: 193 };
export const cans = P(36, 57, 22);
export const mug = P(49, 57, 44);
export const light = P(24, 128, 112);

export function desk() {
  for (const x of [7, 63])
    for (const z of [15, 186]) box(x, 0, z, 7, 53, 7, darkwood);
  box(7, 32, 20, 5, 19, 166, darkwood);
  box(11, 4, 156, 54, 47, 39, darkwood);
  for (let i = 0; i < 3; i++) {
    box(12, 6 + 15 * i, 157, 55, 14, 36, wood);
    line(P(67, 12 + 15 * i, 169), P(67, 12 + 15 * i, 180), ink, 3);
    line(P(68, 13 + 15 * i, 169), P(68, 13 + 15 * i, 180), gold);
  }
  // The thick lip casts a narrow, dark band over the cabinet.
  line(P(67, 49, 156), P(67, 49, 195), '#542135a6', 3);
  box(5, 50, 11, 70, 6, 190, wood);
  line(P(75, 51, 11), P(75, 51, 201), '#53253c');
  line(P(74, 56, 12), P(74, 56, 200), '#ffe1a5');
  line(P(6, 56, 201), P(74, 56, 201), '#ffbd74');
  for (let i = 0; i < 72; i++) {
    const x = 7 + rand() * 66,
      z = 13 + rand() * 164;
    line(
      P(x, 56, z),
      P(x, 56, z + rand() * 23),
      pick(['#a54a3936', '#ffdc948c']),
    );
  }
  tile(11, 56, 76, 22, 38, '#5e284057');
  tile(19, 56, 83, 26, 68, '#431c3c42');
  tile(22, 56, 51, 18, 31, '#431c3c59');
  tile(40, 56, 54, 33, 86, '#52274080');
  tile(17, 56, 150, 27, 37, '#58253e62');
  tile(36, 56, 51, 35, 87, '#84515b', seam);
  tile(38, 56, 53, 31, 83, '#41384f');
}
// A light bar clipped to the top edge of the main monitor
export function lightBar(on) {
  const at = (z, h = 0) => P(24, 128 + h, z);
  const [a, b] = [at(141), at(83)];
  if (on) {
    // The beam falls on the keys, clear of the screen.
    poly(
      [P(34, 78, 134), P(34, 78, 88), P(70, 57, 78), P(70, 57, 136)],
      '#ffdc6224',
    );
    glow(...P(50, 58, 106), 46, '#ffbc31', 0.62, 0.5);
  }
  face(P(18, 122, 116), P(18, 122, 107), 10, '#383047', ink);
  face(a, b, 5, '#51465c', ink);
  line(add(a, 1, -5), add(b, 0, -5), '#a394ab');
  for (const z of [139, 86]) face(at(z), at(z - 2), 5, '#8f8092');
  line(add(a, 1, 0), add(b, 0, 0), on ? '#fff5b4' : '#8a6a5c', 2);
  if (on) glow(...at(112), 34, '#ffb347', 0.5, 0.6);
}
// A seeded plume drifts through the pool of light below the screens.
export function barDust(t) {
  for (let i = 0; i < 26; i++) {
    const phase = rand() * 6.28;
    const age = (rand() + t * (0.09 + rand() * 0.13)) % 1;
    const drift = Math.sin(t * 1.25 + phase);
    const [u, v] = P(
      38 + rand() * 26,
      59 + 19 * age,
      88 + rand() * 46 + drift * 3,
    );
    const brightness = Math.sin(Math.PI * age) * (0.76 + 0.24 * drift);
    if (brightness < 0.2) continue;
    if (brightness > 0.86 && i % 3 === 0) {
      glow(u, v, 5, '#ffda57', 0.55);
      star(u, v, '#fffec3', 1);
    } else rect(u, v, 1, 1, brightness > 0.6 ? '#ffffcf' : '#fff4b2a6');
  }
}

// Both VESA arms hinge on the same clamped post behind the displays.
export function mount() {
  path([P(24, 57, 157), P(10, 57, 145), P(14, 57, 83), P(22, 57, 78)], ink, 2);
  box(10, 56, 77, 15, 3, 15, metal);
  box(14, 59, 81, 5, 39, 6, metal);
  for (const points of [
    [
      [157, 146],
      [138, 156],
      [125, 151],
      [125, 139],
    ],
    [
      [157, 146],
      [171, 151],
      [185, 145],
      [195, 116],
    ],
  ]) {
    path(points, ink, 6);
    path(points, '#665d78', 4);
    path(points, '#ac9dae');
    for (const [x, y] of points.slice(0, 3)) {
      oval(x + 2, y + 2, 3, 3, '#403d52', ink);
      rect(x + 1, y + 1, 2, 2, '#cabccd');
    }
  }
}

export const miniCenter = [128, 177];
export const kvmCenter = [177, 162];

export function macMini(active) {
  const silver = ['#e4dfdf', '#9693a4', '#bebdce', '#fff6e8'];
  oval(128, 185, 17, 5, '#57284079');
  box(13, 56, 110, 17, 2, 17, metal);
  box(12, 58, 109, 19, 7, 19, silver);
  // Subtle engraved mark, front ports and power indicator
  oval(129, 173, 3, 2, '#6d6978');
  rect(131, 169, 2, 2, '#6d6978');
  for (const z of [120, 124])
    line(P(31, 61, z), P(31, 61, z - 2), '#373048', 2);
  rect(...P(31, 62, 112), 2, 2, active ? '#ffffff' : '#827d92');
}
export function kvm(laptop) {
  const f = (z, h) => P(33, h, z);
  box(20, 56, 71, 13, 6, 20, metal);
  for (let i = 0; i < 2; i++) {
    const active = laptop === (i === 1);
    const color = active ? (laptop ? '#ffbd55' : '#6ffff1') : '#817890';
    const z = 86 - 9 * i;
    oval(...P(26, 62, z), 3, 1, color, ink);
    line(f(z + 2, 59), f(z - 1, 59), color);
  }
}

/** The mouse, which Hammy sometimes pushes a few pixels towards the room. */
export function mouse(pushed = 0) {
  const [x, y] = P(54 + Math.round(pushed), 58, 67);
  oval(x, y, 6, 5, '#d39478', ink);
  oval(x - 1, y - 1, 5, 4, '#ffe6a7');
  line([x - 1, y - 1], [x - 4, y - 4], seam);
}
export function keyboard() {
  box(45, 56, 81, 18, 2, 47, metal);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 9; i++) {
      if (j === 3 && i > 2 && i < 7) continue;
      const a = P(46 + j * 4, 58, 126 - i * 5);
      const len = j === 3 && i === 2 ? 22 : 2;
      const col =
        i === 0 && j === 0
          ? '#fa8252'
          : j === 3 || i === 8
            ? '#dfa57a'
            : '#ffdfae';
      line(a, add(a, len, -len * 0.5), col, 2);
    }
}
export function laptop(active, sleeping) {
  box(19, 56, 155, 22, 2, 34, metal);
  const a = P(19, 58, 189),
    b = P(19, 58, 155);
  poly([a, b, add(b, -4, -23), add(a, -4, -23)], '#1e1b2d', ink);
  poly(
    [add(a, 2, -4), add(b, -2, -2), add(b, -5, -21), add(a, -1, -21)],
    sleeping
      ? '#121326'
      : active
        ? gradient(...add(a, 0, -24), ...a, ['#3062ba', '#a752b7', '#ff9067'])
        : gradient(...add(a, 0, -24), ...a, ['#213863', '#5568a6', '#77bccc']),
  );
  if (sleeping) {
    oval(71, 194, 3, 3, gold);
    oval(72, 193, 2, 2, '#121326');
  } else
    for (const u of [4, 15]) {
      poly(
        [
          add(a, u - 3, -20 - u / 2),
          add(a, u + 4, -24 - u / 2),
          add(a, u + 3, -5 - u / 2),
          add(a, u, -3 - u / 2),
        ],
        '#67557793',
      );
    }
  if (!sleeping && active) {
    for (let i = 0; i < 6; i++)
      rect(
        ...add(a, 6 + i * 4, -7 - i * 2),
        2,
        2,
        i % 2 ? '#fff5d4' : '#70e7ee',
      );
    glow(...add(a, 14, -15), 24, '#7587ff', 0.44);
  }
  tile(21, 58, 157, 11, 30, '#221f37');
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9; i++)
      rect(...P(22 + j * 3, 58, 159 + i * 3), 2, 1, '#938499');
  tile(34, 58, 166, 6, 12, '#928497');
}
export function coffee(empty) {
  const [x, y] = mug;
  oval(x, y + 1, 11, 5, '#753945', ink);
  oval(x, y, 10, 4, '#c3794b');
  oval(x + 8, y - 7, 5, 5, '#fff2b2', seam);
  oval(x + 8, y - 7, 3, 3, '#ae5940', seam);
  oval(x, y - 2, 7, 3, '#d99c73', ink);
  rect(x - 8, y - 13, 17, 12, ink);
  rect(x - 7, y - 13, 15, 12, '#e6ac78');
  rect(x - 6, y - 12, 10, 11, '#ffeab0');
  oval(x, y - 13, 8, 4, '#fffac9', ink);
  oval(x, y - 13, 6, 3, empty ? '#cf9572' : '#612c2b');
  if (!empty) line([x - 4, y - 13], [x - 1, y - 15], '#db8e4f');
  rect(x - 4, y - 7, 3, 3, '#cf5139');
  rect(x - 5, y - 8, 2, 2, '#cf5139');
  rect(x - 2, y - 8, 2, 2, '#cf5139');
}
/** The headset on its stand, in the corner the desk lamp used to have. */
export function headphones() {
  const [x, y] = cans;
  oval(x, y + 1, 12, 6, '#79323f61');
  oval(x, y, 9, 4, '#91443b', ink);
  oval(x, y - 2, 9, 4, '#eda565');
  rect(x - 2, y - 28, 5, 26, ink);
  rect(x - 1, y - 28, 3, 26, '#b76040');
  rect(x - 1, y - 28, 1, 26, '#ffcd81');
  const band = (r, lift) =>
    Array.from({ length: 24 }, (_, i) => {
      const a = Math.PI * (1 + i / 23);
      return [x + r * Math.cos(a), y - 18 - lift + r * 1.15 * Math.sin(a)];
    });
  path(band(10, 0), ink, 5);
  path(band(10, 0), '#352c44', 3);
  path(band(11, 1).slice(6, 18), '#8b7088');
  for (const u of [-10, 11]) {
    oval(x + u, y - 14, 4, 7, '#4b3f59', ink);
    oval(x + u + (u < 0 ? 2 : -2), y - 14, 2, 6, '#211b2e');
    rect(x + u - 1, y - 16, 2, 3, gold);
  }
}

export function laptopBag(open) {
  // On the bench by the door, along the wall the far corner looks at
  const place = across(places.bag);
  const [x, y] = add(P(place.x, 26, place.z), 3, -12);
  const size = 0.78;
  const at = (u, v) => [x + u * size, y - (v + u * 0.5) * size];
  const shape = (points, color, edge = ink) =>
    poly(
      points.map((p) => at(...p)),
      color,
      edge,
    );
  const seamLine = (points, color, width = 1) =>
    path(
      points.map((p) => at(...p)),
      color,
      width,
    );
  // Woven graphite briefcase, carrying handles and leather reinforcement.
  for (const shift of [-8, 0]) {
    const loop = [
      [-8 + shift, 17],
      [-7 + shift, 25],
      [shift - 4, 28],
      [shift + 6, 28],
      [shift + 9, 25],
      [shift + 10, 17],
    ];
    seamLine(loop, ink, 4);
    seamLine(loop, '#986049', 2);
  }
  shape(
    [
      [-26, -9],
      [-26, 18],
      [-23, 21],
      [16, 21],
      [23, 15],
      [21, -14],
      [-19, -16],
    ],
    '#25273a',
  );
  shape(
    [
      [-25, 18],
      [-22, 21],
      [16, 21],
      [22, 15],
      [-18, 14],
    ],
    '#596076',
  );
  seamLine(
    [
      [-23, 17],
      [-21, 19],
      [16, 19],
      [20, 15],
    ],
    '#9a9db0',
  );
  if (open) {
    shape(
      [
        [-24, 17],
        [-19, 20],
        [15, 20],
        [23, 7],
        [-17, 6],
      ],
      '#181528',
    );
    shape(
      [
        [-16, 5],
        [-16, 32],
        [1, 32],
        [1, 5],
      ],
      '#ca6845',
    );
    shape(
      [
        [-14, 8],
        [-14, 31],
        [0, 31],
        [0, 8],
      ],
      '#ffe2ae',
    );
    shape(
      [
        [-13, 5],
        [-13, 29],
        [2, 29],
        [2, 5],
      ],
      '#ffad45',
    );
    seamLine(
      [
        [-2, 29],
        [-2, 9],
      ],
      '#993c38',
      2,
    );
    for (let i = 0; i < 2; i++)
      oval(...at(9, 20 + i * 4), 5, 4, '#27243c', '#dedbd8');
    seamLine(
      [
        [11, 17],
        [16, 14],
        [17, 20],
      ],
      '#dedbd8',
      2,
    );
    rect(...at(16, 25), 4, 5, '#f4f0e3');
  }
  const lip = open ? 6 : 15;
  shape(
    [
      [-19, -16],
      [-19, lip - 2],
      [-16, lip],
      [21, lip],
      [24, lip - 3],
      [24, -13],
      [21, -16],
    ],
    '#393f53',
  );
  seamLine(
    [
      [-18, lip - 2],
      [-16, lip - 1],
      [20, lip - 1],
      [23, lip - 4],
      [23, -12],
    ],
    '#748193',
  );
  seamLine(
    [
      [-17, -14],
      [18, -14],
      [22, -12],
    ],
    '#171c30',
    2,
  );
  seamLine(
    [
      [-24, 16],
      [-24, -9],
      [-20, -13],
    ],
    '#494b61',
  );
  if (!open) {
    for (const u of [-8, 9]) {
      shape(
        [
          [u - 2, 9],
          [u - 2, 17],
          [u + 2, 17],
          [u + 2, 9],
        ],
        '#985641',
      );
      rect(...at(u - 1, 15), 3, 2, '#f8bc78');
    }
  }
  shape(
    [
      [-16, -12],
      [-16, 3],
      [20, 3],
      [20, -11],
      [18, -12],
    ],
    '#41495c',
  );
  seamLine(
    [
      [-15, 3],
      [19, 3],
    ],
    '#232336',
    2,
  );
  seamLine(
    [
      [-15, 2],
      [19, 2],
    ],
    '#9da2b1',
  );
  shape(
    [
      [-5, -7],
      [-5, -3],
      [4, -3],
      [4, -7],
    ],
    '#ad6b45',
  );
  seamLine(
    [
      [-3, -5],
      [2, -5],
    ],
    '#ffc581',
  );
  // Orange and teal paracord loop on the front zipper.
  oval(...at(16, 2), 2, 2, '#e0c695', ink);
  seamLine(
    [
      [16, 1],
      [19, -2],
      [19, -11],
    ],
    ink,
    4,
  );
  for (let i = 0; i < 5; i++) {
    const v = -1 - 2 * i;
    seamLine(
      [
        [18, v],
        [21, v - 2],
      ],
      '#ff853b',
    );
    seamLine(
      [
        [21, v],
        [18, v - 2],
      ],
      i % 2 ? '#ffdc62' : '#65dccc',
    );
  }
  seamLine(
    [
      [19, -10],
      [18, -14],
    ],
    '#ffa13c',
  );
  seamLine(
    [
      [21, -10],
      [22, -15],
    ],
    '#65dccc',
  );
}
