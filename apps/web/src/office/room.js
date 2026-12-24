import {
  P,
  dot,
  rect,
  line,
  path,
  poly,
  face,
  tile,
  box,
  add,
  oval,
  gradient,
  glow,
  clip,
  star,
  ink,
  seam,
  wood,
  darkwood,
  gold,
  rand,
  pick,
} from './pixel';
import { cork, floor } from './layout';
import { farShadows } from './lounge';

/** The floor and the two walls seen from the desk side or from the far side.
 * Both are drawn from their own corner of the room. */
export function shell(time, far = false) {
  const { w: wide, d: deep } = floor;
  // foundation, staggered boards and border
  box(-6, -14, -6, wide + 12, 14, deep + 12, [
    '#ae6247',
    '#703343',
    '#542640',
    '#bb6250',
  ]);
  box(-5, -5, -5, wide + 10, 5, deep + 10, darkwood);
  for (let z = 0; z < deep; z += 12) {
    const d = Math.min(12, deep - z);
    for (let x = 0; x < wide;) {
      const w = Math.min(
        wide - x,
        x ? Math.floor(38 + rand() * 54) : Math.floor(12 + rand() * 60),
      );
      tile(
        x,
        0,
        z,
        w,
        d,
        pick([
          '#cf7750',
          '#d68051',
          '#c26a47',
          '#ba6145',
          '#d57a4d',
          '#c9714e',
        ]),
        '#88423c',
      );
      line(P(x + 1, 0, z + d - 1), P(x + w - 1, 0, z + d - 1), '#ffb56595');
      for (let i = 0; i < w / 4; i++) {
        let u = x + 2 + rand() * (w - 5),
          v = z + 2 + rand() * (d - 4);
        line(
          P(u, 0, v),
          P(Math.min(u + rand() * 14, x + w - 1), 0, v),
          pick(['#8f383936', '#ffcb793d']),
        );
      }
      x += w;
    }
  }
  // Exposed cut edges catch light along the lip and fall into shadow below.
  for (const [a, b] of [
    [P(-6, -11, deep + 6), P(wide + 6, -11, deep + 6)],
    [P(wide + 6, -11, deep + 6), P(wide + 6, -11, -6)],
  ]) {
    line(a, b, '#321830', 2);
    line(add(a, 0, -2), add(b, 0, -2), '#ec805852');
  }
  tile(wide, 0, 0, 5, deep + 5, '#c57047', seam);
  tile(0, 0, deep, wide, 5, '#ec9558', seam);
  line(P(0, 0, deep + 4), P(wide, 0, deep + 4), '#ffbd6b');
  // warm plaster and wainscot
  {
    let t = wide,
      f = (v, h) => P(v, h, 0);
    face(
      f(0, 0),
      f(t, 0),
      160,
      gradient(...f(t / 2, 160), ...f(t / 2, 0), [
        '#bb6f64',
        '#f6ae78',
        '#ea9463',
        '#9d4d49',
      ]),
      ink,
    );
    for (let i = 0; i < 1200; i++) {
      let a = f(2 + rand() * (t - 4), rand() * 156);
      rect(...a, pick([1, 1, 2, 3]), 1, pick(['#8c3b4128', '#ffc78859']));
    }
    for (let v = 0; v < t; v += 10) {
      face(
        f(v, 0),
        f(Math.min(t, v + 10), 0),
        37,
        pick(['#914740', '#974c41', '#a15441']),
        seam,
      );
      line(f(v + 1, 2), f(v + 1, 36), '#d0784c');
    }
    for (let [h, s] of [
      [0, 6],
      [34, 4],
      [151, 9],
    ]) {
      face(f(0, h), f(t, h), s, '#85403c', ink);
      line(f(0, h + s - 1), f(t, h + s - 1), '#df8351');
      line(f(0, h + 1), f(t, h + 1), '#582539');
    }
    face(f(0, 145), f(t, 145), 5, '#62263755');
    face(
      f(0, 0),
      f(t, 0),
      142,
      gradient(...f(0, 90), ...f(t, 90), [
        '#742b4266',
        '#812e3900',
        '#812e3900',
        '#76223836',
      ]),
    );
  }
  // Shadows from the frames and clock fall down and away from the window.
  if (!far) {
    for (const [x, h, w, d] of [
      [cork.x - 29, 76, 59, 66],
      [82, 95, 88, 54],
      [135, 43, 95, 55],
    ]) {
      face(P(x + 3, h - 6, 0), P(x + w + 2, h - 6, 0), d, '#49203c36');
      face(P(x, h - 3, 0), P(x + w, h - 3, 0), d, '#3519344d');
    }
    oval(...P(211, 120, 0), 19, 21, '#47203f55');
  }
  const beam = ['#d88757', '#884239', '#69313b', '#ffa962'];
  box(-7, 159, -7, 7, 1, deep + 13, beam);
  box(-1, 160, -7, wide + 7, 1, 7, beam);
  // Window wall
  face(P(0, 0, deep - 1), P(0, 0, 0), 153, '#b86a50', ink);
  face(
    P(0, 6, deep - 1),
    P(0, 6, 0),
    145,
    gradient(0, 44, 0, 236, ['#ad5d59', '#e59768', '#d67f59', '#944244']),
  );
  for (let z = 0; z < deep - 1; z += 10) {
    face(P(0, 0, z), P(0, 0, Math.min(deep - 1, z + 10)), 37, '#934740', seam);
    line(P(0, 1, z + 2), P(0, 35, z + 2), '#cf714a');
  }
  for (const h of [0, 34, 151]) {
    face(P(0, h, 0), P(0, h, deep), h === 151 ? 9 : 5, '#8e423e', ink);
    line(P(0, h + 4, 0), P(0, h + 4, deep), '#e38954');
  }
  box(-7, 0, deep - 1, 11, 160, 7, beam);
  box(wide - 1, 0, -7, 7, 160, 11, beam);
  box(-1, 0, -1, 5, 156, 5, beam);
  for (let t = 1; t < 6; t += 2)
    line(P(t, 1, deep + 6), P(t, 157, deep + 6), '#48253977');
  if (far) return farShadows();
  for (const [x, z, w, d] of [
    [85, 0, 171, 53],
    [0, 0, 69, 210],
    [0, 10, 86, 191],
  ])
    tile(x, 0.3, z, w, d, '#471d3952');
  tile(68, 0, 14, 38, 182, '#351c392e');
  tile(68, 0, 14, 26, 182, '#39182f3b');
  tile(88, 0, 43, 165, 22, '#471d3936');
  tile(4, 1, 11, 70, 192, '#44163172');
  tile(93, 1, 6, 156, 46, '#39143295');
  if (time === 'morning') {
    for (const z of [84, 145]) {
      const b = P(62, 0, z);
      poly([b, add(b, 125, 19), add(b, 77, 43), add(b, -48, 24)], '#ffdf894b');
    }
  }
}
// Sky, distant hills, coconut palms, and a broad canopy just outside the glass.
const skies = {
  morning: [
    '#75bcf3',
    '#bfeafc',
    '#ffefac',
    '#70aa88',
    '#2a6656',
    '#579345',
    '#95c749',
    '#e2eb77',
  ],
  day: [
    '#5796cd',
    '#94cbe5',
    '#ffe7b3',
    '#528688',
    '#16464a',
    '#286452',
    '#488355',
    '#8ab651',
  ],
  sunset: [
    '#743c90',
    '#ef7792',
    '#ffb374',
    '#9a5672',
    '#362744',
    '#49374e',
    '#754853',
    '#ba6451',
  ],
  night: [
    '#121531',
    '#23285a',
    '#504776',
    '#343256',
    '#11152e',
    '#17243c',
    '#21334f',
    '#34516b',
  ],
};
function palm(x, y, size, color, wind) {
  const at = (a, b) => [x + a * size, y + b * size];
  path([at(0, 0), at(-3, 17), at(-12, 48), at(-18, 95)], color, 3);
  for (const [w, h] of [
    [-25, 12],
    [26, 14],
    [21, -6],
    [-22, -9],
    [6, -18],
    [-10, 18],
    [11, 21],
  ]) {
    const frond = (t, drop = 0) =>
      at(
        w * t + wind * t * t,
        h * t - 34 * t * (1 - t) + drop + wind * t * Math.sign(w),
      );
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      line(frond(t), frond(t + 0.09), color, 2);
      line(frond(t), frond(t + 0.04, Math.sin(t * 3.14) * 6 + 1), color);
    }
  }
}
export function landscapeView(time, t, pan) {
  const [sky, haze, horizon, hills, deep, shade, green, light] = skies[time];
  const night = time === 'night',
    morning = time === 'morning';
  rect(20, 55, 150, 185, gradient(0, 70, 0, 148, [sky, haze, horizon]));
  if (night) {
    for (let i = 0; i < 44; i++) {
      let x = rand() * 148,
        y = 71 + rand() * 66;
      if (i % 7 === 2 && Math.sin(t * 1.5 + i) > 0.25) star(x, y, '#f9d3c8', 1);
      else dot([x, y], '#b1b6db');
    }
    oval(106, 105, 7, 7, '#fff0bc');
    oval(103, 103, 6, 6, '#242858');
    glow(106, 105, 20, '#c7b8ff', 0.32);
  } else {
    for (let i = 0; i < 11; i++) {
      const x = -6 + ((rand() * 170 + t * (i % 2 ? 2.5 : 5)) % 170),
        y = 78 + rand() * 49;
      rect(x, y, 8 + rand() * 23, 1, '#fff6d997');
      rect(x + 2, y - 2, rand() * 14, 2, '#ffefcca1');
    }
    if (time !== 'day') {
      oval(105, 106, 10, 10, '#fffdd1');
      glow(105, 106, 44, '#ffe077', 0.93);
    }
  }
  for (let x = 20; x < 160; x++) {
    let h = 130 + Math.cos(x * 0.07) * 6 + Math.sin(x * 0.15) * 3 + rand() * 2;
    rect(x, h, 1, 110, hills);
  }
  const wind = (x) =>
    Math.sin(t * 1.45 + x * 0.063) * 1.8 + Math.sin(t * 2.1 + x * 0.09) * 0.7;
  palm(86, 123, 0.88, shade, wind(86));
  palm(137, 99, 1.05, deep, wind(137));
  palm(61, 133, 0.6, deep, wind(61));
  const canopy = (x, y, r) => {
    const breeze = wind(x) * 0.8;
    x -= Math.round(6 * pan);
    oval(x, y, r, r * 0.68, deep);
    for (let i = 0; i < 25; i++) {
      const u = x + (rand() - 0.5) * r * 1.7 + breeze * (1 + (i % 3)) * 0.48,
        v = y + rand() * r * 0.85 - r * 0.6;
      oval(u, v, r * 0.35, r * 0.23, shade);
      oval(u - 1, v - 2, r * 0.28, r * 0.17, green);
      for (let j = 0; j < 7; j++)
        rect(
          u + rand() * r * 0.5 - r * 0.3,
          v - 2 - r * 0.18 + rand() * 4,
          rand() * 3 + 1,
          2,
          pick([green, light, green]),
        );
    }
  };
  for (let x = 19; x < 168; x += 17) canopy(x, 146 + rand() * 12, 17);
  path(
    [
      [44, 190],
      [51, 143],
      [42, 122],
      [35, 83],
    ],
    deep,
    6,
  );
  path(
    [
      [48, 141],
      [57, 119],
      [72, 99],
      [91, 90],
    ],
    deep,
    3,
  );
  for (const [x, y, r] of [
    [29, 117, 20],
    [50, 110, 16],
    [66, 105, 13],
    [78, 92, 16],
    [95, 82, 12],
    [127, 72, 13],
    [151, 70, 18],
  ])
    canopy(x, y, r);
  if (time === 'day') {
    for (let x = 70; x < 155; x += 18) canopy(x, 82 + rand() * 10, 18);
  }
  for (let x = 24; x < 142; x += 16) canopy(x, 186 + rand() * 9, 20);
  for (const [x, y] of [
    [41, 177],
    [77, 173],
    [101, 164],
    [39, 205],
    [70, 202],
  ])
    canopy(x, y, 12);
  if (night || time === 'sunset') {
    for (let i = 0; i < 14; i++) {
      const phase = t * (0.6 + rand() * 0.6) + i * 5;
      const x = 48 + rand() * 84 + 7 * Math.cos(phase);
      const y = 98 + rand() * 81 + 6 * Math.sin(phase * 1.3);
      const intensity = (1 + Math.cos(phase * 1.8)) / 2;
      if (intensity < 0.25) continue;
      glow(x, y, 5, '#aeff6a', intensity * 0.65);
      dot([x, y], intensity > 0.7 ? '#ffffa8' : '#c4f9ae');
    }
  }
  if (morning) glow(97, 103, 48, '#ffd954', 0.63);
}
/** What is outside, and the light in the panes. */
export function windowView(time, t, pan) {
  const morning = time === 'morning';
  const f = (z, h) => P(1, h, z);
  const corners = [f(197, 43), f(73, 43), f(73, 139), f(197, 139)];
  clip(corners, () => {
    landscapeView(time, t, pan);
  });

  for (const z of [77, 139]) face(f(z, 96), f(z + 54, 96), 41, '#ffd59a0d');
  for (const z of [90, 152]) {
    let a = f(z, 137);
    poly([a, add(a, 6, -3), add(a, -15, 45), add(a, -21, 48)], '#ffffff1f');
  }
  // Motes in the sunlit panes move past the foliage and behind the desk.
  if (morning || time === 'sunset') {
    for (let i = 0; i < 19; i++) {
      const age = (rand() + t * 0.075) % 1;
      const x = 49 + rand() * 90 + Math.sin(t + i) * 4;
      const y = 152 - (x - 49) / 2 + age * 33 - 23;
      if (age > 0.1 && age < 0.9) {
        if (i % 5 === 0 && Math.cos(t * 1.4 + i) > 0.45)
          star(x, y, '#fffec7', 1);
        else dot([x, y], '#fffccdba');
      }
    }
  }
}
/** The frame, sill and linen drapes, which dim with the rest of the room. */
export function windowFrame() {
  const f = (z, h) => P(1, h, z);
  for (const z of [73, 135, 197]) box(0, 43, z - 2, 4, 97, 4, darkwood);
  for (const h of [43, 89, 139]) box(0, h - 2, 72, 4, 4, 127, darkwood);
  box(0, 40, 69, 12, 5, 134, wood);
  for (let side of [0, 1]) {
    const z = side ? 74 : 197,
      k = side ? -1 : 1,
      at = (x, y) => P(6, 138 - y, z - x * k);
    for (let i = 0; i < 4; i++) {
      let s = i * 6;
      const fold = (j) => [
        at(j - 7, 0),
        at(j - 7, 13),
        at(j * 0.44 - 6, 54),
        at(j * 0.4 - 6, 61),
        at(j * 0.83 - 7, 92 - (i % 2) * 3),
      ];
      const points = fold(s);
      poly(
        [...points, ...fold(s + 7).reverse()],
        ['#994c4e', '#de7757', '#b55751', '#ee9164'][i],
        '#713448',
      );
      path(points, '#ffb772');
    }
    line(at(-7, 56), at(6, 56), '#6c3542', 4);
    line(at(-7, 56), at(6, 56), gold, 2);
  }
  line(f(205, 143), f(65, 143), ink, 3);
  line(f(205, 143), f(65, 143), '#f4aa60');
}
export function carpet() {
  const [x, y] = P(142, 1, 125);
  oval(x, y + 2, 108, 54, '#50233b74');
  for (const [r, col] of [
    [107, '#662c39'],
    [105, '#ef995a'],
    [102, '#2d5a4c'],
    [99, '#ffb869'],
    [96, '#356a58'],
    [85, '#f99755'],
    [82, '#2d5a4c'],
    [79, '#d96349'],
    [67, '#e57b50'],
    [64, '#d96349'],
  ])
    oval(x, y, r, r / 2, col);
  for (let i = 0; i < 52; i++) {
    let a = (i * Math.PI) / 26,
      u = x + 91 * Math.cos(a),
      v = y + 45.5 * Math.sin(a);
    poly(
      [
        [u - 4, v],
        [u, v - 2],
        [u + 4, v],
        [u, v + 2],
      ],
      i % 2 ? '#ffce76' : '#f3e2c0',
    );
  }
  for (let i = 0; i < 1400; i++) {
    let a = rand() * 6.28,
      r = rand() * 104;
    rect(
      x + r * Math.cos(a),
      y + (r * Math.sin(a)) / 2,
      2,
      1,
      pick(['#7c253336', '#ffc97541']),
    );
  }
}
export function sunbeams(time) {
  // Window light crosses the rug on the same plane as the floorboards.
  if (time === 'morning' || time === 'sunset') {
    const warm = time === 'morning';
    const rays = gradient(
      140,
      250,
      335,
      335,
      warm
        ? ['#ffdb7c05', '#ffe59552', '#fff4ae00']
        : ['#ff704a09', '#ff9a4942', '#ff904900'],
    );
    for (const [x, y] of [
      [170, 245],
      [112, 274],
    ]) {
      const a = [x, y];
      poly([a, add(a, 191, 36), add(a, 142, 61), add(a, -49, 25)], rays);
    }
  }
}
