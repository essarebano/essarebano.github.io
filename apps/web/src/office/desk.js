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

export const notebook = { x: 77, y: 191 };
export const cans = P(51, 57, 188);
export const mug = P(49, 57, 44);
export const light = P(30, 56, 23);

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
export function lamp(on) {
  const [x, y] = light;
  oval(x, y + 1, 11, 5, '#84363870');
  oval(x, y - 1, 10, 4, '#3a3040', ink);
  oval(x - 2, y - 2, 7, 2, '#695065');
  const points = [
    [x, y - 2],
    [x - 9, y - 26],
    [x + 9, y - 44],
  ];
  path(points, ink, 4);
  path(points, '#e59854', 2);
  oval(x - 8, y - 25, 3, 3, '#ab6246', ink);
  poly(
    [
      [x + 1, y - 32],
      [x + 7, y - 45],
      [x + 16, y - 45],
      [x + 26, y - 32],
    ],
    '#dc6541',
    ink,
  );
  poly(
    [
      [x + 6, y - 38],
      [x + 8, y - 44],
      [x + 15, y - 44],
      [x + 19, y - 37],
    ],
    '#ff9853',
  );
  line([x + 9, y - 44], [x + 7, y - 39], '#ffe099', 2);
  line([x + 4, y - 36], [x + 22, y - 36], '#a0443b');
  oval(x + 14, y - 32, 12, 4, on ? '#fff5a1' : '#d98851', ink);
  oval(x + 14, y - 30, 4, 3, on ? '#fffee0' : '#fee4a0');
  if (on) {
    poly(
      [
        [x + 3, y - 31],
        [x + 25, y - 31],
        [x + 42, y + 2],
        [x + 9, y + 6],
        [x - 4, y],
      ],
      '#ffdc622b',
    );
    oval(x + 15, y + 2, 21, 6, '#ffe79159');
    glow(x + 14, y - 31, 39, '#ff8823', 0.76);
    glow(x + 14, y - 1, 35, '#ffbc31', 0.86, 0.46);
  }
}
// A seeded plume widens towards the pool of light. Keep it behind the
// monitors and coffee cup, and separate from the lamp's clickable silhouette.
export function lampDust(t) {
  const [x, y] = light;
  for (let i = 0; i < 26; i++) {
    const phase = rand() * 6.28;
    const age = (rand() + t * (0.09 + rand() * 0.13)) % 1;
    const drift = Math.sin(t * 1.25 + phase);
    const u = x + 15 + (rand() - 0.5) * (56 - 35 * age) + drift * 3;
    const v = y + 6 - 36 * age;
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
export const kvmCenter = [182, 164];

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
  const f = (z, h) => P(38, h, z);
  box(25, 56, 71, 13, 6, 20, metal);
  for (let i = 0; i < 2; i++) {
    const active = laptop === (i === 1);
    const color = active ? (laptop ? '#ffbd55' : '#6ffff1') : '#817890';
    const z = 86 - 9 * i;
    oval(...P(31, 62, z), 3, 1, color, ink);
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
  box(19, 56, 150, 22, 2, 34, metal);
  const a = P(19, 58, 184),
    b = P(19, 58, 150);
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
    oval(76, 192, 3, 3, gold);
    oval(77, 191, 2, 2, '#121326');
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
  tile(21, 58, 152, 11, 30, '#221f37');
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9; i++)
      rect(...P(22 + j * 3, 58, 154 + i * 3), 2, 1, '#938499');
  tile(34, 58, 161, 6, 12, '#928497');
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
export function headphones() {
  const [x, y] = cans;
  oval(x, y, 16, 8, '#79323f61');
  for (let i = 0; i < 3; i++) {
    let pts = Array.from({ length: 40 }, (_, j) => [
      x + Math.cos(-3.7 + j * 0.11) * 13,
      y - 3 + Math.sin(-3.7 + j * 0.11) * 10 - i,
    ]);
    path(pts, i === 0 ? ink : i === 1 ? '#544158' : '#252039', i === 0 ? 5 : 3);
  }
  for (const [u, v] of [
    [-10, 1],
    [9, 6],
  ]) {
    oval(x + u, y + v, 6, 7, '#272134', ink);
    oval(x + u + 2, y + v - 2, 5, 5, '#766078', ink);
    oval(x + u + 2, y + v - 2, 3, 3, '#4d3856');
    rect(x + u + 1, y + v - 3, 2, 2, gold);
  }
}

export const bag = [147, 266];

export function laptopBag(open) {
  const [x, y] = bag;
  const at = (u, v) => [x + u, y - v - u * 0.29];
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
  oval(x - 1, y + 10, 31, 8, '#32172f88');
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
