import {
  P,
  display,
  tile,
  box,
  face,
  line,
  poly,
  oval,
  rect,
  dot,
  gradient,
  glow,
  star,
  ink,
  wood,
  darkwood,
  metal,
  gold,
  rand,
  pick,
} from './pixel';
import { controller } from './decor';
import { demoRace } from './race';
/** @import { OfficeState } from './state' */

export const channelColor = {
  news: '#328bff',
  reality: '#ff823b',
  series: '#39bafb',
  movie: '#ff5461',
  game: '#ae4afe',
};

export function tvMode(time) {
  if (time === 'morning') return 'news';
  // Hammy's afternoon show
  if (time === 'day') return 'series';
  return 'game';
}
export const television = P(193, 70, 18);
export const handheld = P(109, 51, 29);
export const consoleCenter = P(168, 22, 50);

export function mediaUnit() {
  for (const x of [90, 230])
    for (const z of [12, 37]) box(x, 0, z, 9, 7, 8, darkwood);
  box(84, 5, 5, 163, 5, 46, darkwood);
  face(P(85, 10, 47), P(245, 10, 47), 22, '#2e2034', ink);
  for (const x of [84, 136, 197, 242]) box(x, 10, 4, 5, 22, 46, darkwood);
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 5;
    const h = i < 6 ? 19 : 16;
    const color = pick(['#475590', '#44599a', '#475589', '#a84949', '#d39046']);
    face(P(x, 10, 49), P(x + 5, 10, 49), h, color, ink);
    for (let y of [13, 10 + h - 4])
      line(P(x + 1, y, 49), P(x + 3, y, 49), '#eee7ae', 2);
  }
  box(202, 11, 6, 39, 20, 44, wood);
  line(P(216, 21, 50), P(227, 21, 50), ink, 3);
  line(P(216, 22, 51), P(227, 22, 51), gold);
  box(82, 32, 3, 167, 5, 50, wood);
  for (let i = 0; i < 40; i++) {
    const x = 85 + rand() * 141,
      z = 6 + rand() * 44;
    line(
      P(x, 37, z),
      P(x + 5 + rand() * 12, 37, z),
      pick(['#ffeeb23d', '#93394533']),
    );
  }
  tile(148, 37, 11, 88, 16, '#6c314359');
  tile(87, 37, 23, 44, 12, '#62233b65');
  oval(...P(199, 38, 43), 17, 5, '#75294577');
  // Soft-edged speaker pair
  for (const x of [131, 236]) {
    box(x, 37, 13, 10, 20, 12, metal);
    for (const h of [43, 52])
      oval(...P(x + 5, h, 25), 3, 3, '#1a192d', '#86758b');
  }
}
export const gamepadCenter = P(199, 41, 43);
export function gamepad() {
  controller(...gamepadCenter, false);
}
export function ps4(playing) {
  const f = (u, v) => P(145 + u, 12 + v, 50);
  // Two offset slabs with an inset disc slot and status LED
  for (const h of [0, 7]) {
    poly(
      [f(0, h), f(48, h), f(51, h + 6), f(3, h + 6)],
      h ? '#414054' : '#29283c',
      ink,
    );
    line(f(3, h + 5), f(50, h + 5), '#656078');
  }
  line(f(4, 7), f(30, 7), ink, 2);
  for (let u of [35, 42]) line(f(u, 7), f(u + 3, 7), '#8895b2', 2);
  line(f(16, 12), f(16, 1), '#0c112c');
  line(f(5, 10), f(10, 10), '#a0adbd');
  line(f(3, 13), f(50, 13), playing ? '#67cbff' : '#776577');
  dot(f(5, 10), '#b1a8ba', 2);
  dot(f(43, 4), playing ? '#46f9ec' : '#ad5e50');
  if (playing) glow(...f(27, 13), 23, '#128aff', 0.5, 0.46);
}
export function steamDeck(on) {
  const f = (u, v) => P(88 + u, 59 - v, 29);
  box(99, 37, 20, 19, 4, 13, metal);
  poly(
    [
      [0, 4],
      [4, 1],
      [39, 1],
      [43, 4],
      [43, 18],
      [40, 22],
      [35, 22],
      [33, 20],
      [9, 20],
      [7, 22],
      [3, 22],
      [0, 19],
    ].map((a) => f(...a)),
    '#262031',
    ink,
  );
  line(f(3, 2), f(39, 2), '#817589');
  face(f(9, 18), f(34, 18), 14, '#0d132b', '#594f66');
  // The lit screen and power strip are visible even when the TV has a different input.
  line(f(16, 2), f(26, 2), on ? '#79ffca' : '#873d43', 2);
  if (on) {
    face(f(10, 17), f(33, 17), 12, '#2f4c75');
    for (let i = 0; i < 3; i++)
      face(
        f(12 + 7 * i, 16),
        f(17 + 7 * i, 16),
        8,
        ['#feac60', '#7c7ae4', '#47b0ad'][i],
      );
    glow(...f(21, 9), 16, '#30e2ff', 0.44);
  } else {
    line(f(17, 6), f(13, 15), '#292745', 2);
    line(f(20, 6), f(16, 15), '#292745');
  }
  for (let u of [5, 38]) {
    oval(...f(u, u === 5 ? 7 : 10), 2, 2, '#675572', ink);
    face(f(u - 2, 18), f(u + 2, 18), 4, '#574c5b', ink);
  }
  for (let k = 0; k < 4; k++)
    dot(f(38 + 2 * Math.cos(k * 1.57), 5 + 2 * Math.sin(k * 1.57)), gold);
}
const glyphs = {
  N: ['1001', '1101', '1011', '1001', '1001'],
  E: ['111', '100', '110', '100', '111'],
  W: ['10001', '10001', '10101', '10101', '01010'],
  S: ['111', '100', '111', '001', '111'],
};
function newscast(t) {
  rect(0, 0, 87, 48, gradient(0, 0, 0, 46, ['#252962', '#337fbd', '#53d1da']));
  for (let i = 0; i < 8; i++) rect(0, i * 6, 87, 1, '#b8e4ef36');
  // Studio globe and headline
  oval(61, 17, 14, 13, '#2780bd', '#7ee2ee');
  for (let i = -1; i < 2; i++)
    line([50, 17 + i * 5], [72, 17 + i * 5], '#a7eafa');
  for (let i = 0; i < 4; i++) {
    const longitude = (((t * 0.32 + i / 4) % 1) - 0.5) * Math.PI;
    const dx = 12 * Math.sin(longitude);
    line([61 + dx * 0.35, 5], [61 + dx, 15], '#97f8fd');
  }
  rect(45, 13, 36, 16, '#da394f');
  let x = 49;
  for (const letter of 'NEWS') {
    const rows = glyphs[letter];
    rows.forEach((row, j) =>
      [...row].forEach((n, i) => {
        if (n === '1')
          line([x + i, 17 + j * 2], [x + i, 18 + j * 2], '#fff2c9');
      }),
    );
    x += rows[0].length + 2;
  }
  // Presenter behind the desk
  oval(23, 18, 11, 12, '#382237', ink);
  oval(24, 19, 8, 9, '#fcba7c');
  poly(
    [
      [14, 15],
      [16, 9],
      [24, 7],
      [32, 13],
      [27, 12],
      [19, 17],
    ],
    ink,
  );
  for (let u of [20, 27]) rect(u, 19, 2, t % 3.7 < 0.2 ? 1 : 2, ink);
  rect(
    23,
    24,
    4,
    1 + (t % 3 < 2.25 && Math.sin(t * 13) > 0 ? 2 : 0),
    '#b34645',
  );
  poly(
    [
      [5, 37],
      [10, 29],
      [18, 27],
      [24, 31],
      [29, 27],
      [39, 30],
      [42, 37],
    ],
    '#18244d',
    ink,
  );
  poly(
    [
      [18, 28],
      [25, 37],
      [29, 28],
    ],
    '#fff0d9',
  );
  rect(0, 37, 87, 10, '#f6e5bc');
  for (let x = -Math.floor((t * 12) % 39); x < 87; x += 39) {
    rect(x, 41, 9, 2, '#394979');
    rect(x + 11, 41, 5, 2, '#687494');
    rect(x + 18, 41, 12, 2, '#394979');
    rect(x + 33, 40, 3, 3, '#ef514b');
  }
  rect(0, 37, 17, 10, '#f24643');
  rect(3, 40, 3, 3, '#fff4aa');
  rect(8, 41, 6, 1, '#ffefca');
  line([0, 47], [87, 47], '#ef514b', 2);
}
// Two contestants race the studio clock in a cooking competition.
function reality(t) {
  rect(0, 0, 87, 48, '#f39266');
  for (let x = 0; x < 87; x += 8) rect(x, 0, 3, 33, '#ea7059');
  rect(0, 6, 87, 3, '#fff6c9');
  oval(43, 10, 8, 8, '#fff6d2', ink);
  line([43, 5], [43, 10], ink, 2);
  line([43, 10], [43 + 5 * Math.sin(t), 10 - 5 * Math.cos(t)], '#e44540', 2);
  for (const [x, apron, skin] of /** @type {[number, string, string][]} */ ([
    [21, '#cc3144', '#ffc48d'],
    [66, '#177892', '#ba6850'],
  ])) {
    oval(x, 22, 9, 10, ink);
    rect(x - 8, 21, 17, 9, skin);
    for (const dx of [-4, 4]) {
      rect(x + dx, 22, 2, 3, ink);
      oval(x + dx, 12, 5, 4, '#fffbe1');
    }
    rect(x - 8, 14, 17, 5, '#fffbe1');
    rect(x - 7, 17, 15, 1, '#febf92');
    oval(x, 10, 5, 5, '#fffbe1');
    rect(x - 2, 27, 5, 1, ink);
    rect(x - 11, 30, 23, 8, '#fffbe1');
    rect(x - 7, 30, 15, 9, apron);
    const stir = t * 4 + x;
    const spoon = [x + 12 + 5 * Math.cos(stir), 24 + 4 * Math.sin(stir)];
    line([x + 10, 34], spoon, ink, 2);
    oval(...spoon, 2, 3, '#693442');
    oval(x + 10, 33, 3, 2, skin, ink);
  }
  rect(0, 36, 87, 12, '#733550');
  rect(0, 36, 87, 3, '#ffce77');
  for (const x of [20, 65]) {
    oval(x, 38, 13, 4, '#62dde0', ink);
    rect(x - 13, 35, 27, 3, '#fff7d9');
    oval(x - 4, 34, 4, 2, '#63b550');
    const toss = (t * 0.85 + x * 0.12) % 1;
    oval(
      x + 2 + Math.sin(toss * 6.28) * 3,
      33 - 32 * toss * (1 - toss),
      4,
      3,
      '#f54c38',
    );
    rect(x + 1, 32 - 32 * toss * (1 - toss), 2, 1, '#ffb45a');
  }
}

// A rainy detective series, with a skyline beyond the window and episode subtitles.
function series(t) {
  rect(0, 0, 87, 48, gradient(0, 0, 0, 37, ['#192056', '#448dd2', '#84efe5']));
  oval(60, 12, 8, 8, '#e1fff4');
  for (let x = 0; x < 87; x += 7) {
    const y = 15 + Math.floor(rand() * 16);
    rect(x, y, 6, 20, '#353971');
    for (let v = y + 2; v < 35; v += 4)
      rect(x + 1, v, 3, 1, rand() < 0.4 ? '#ffc473' : '#6b87bd');
  }
  for (let i = 0; i < 64; i++) {
    const x = (rand() * 87 + 87 - ((t * 14) % 87)) % 87,
      y = ((rand() * 40 + t * 28) % 40) - 4;
    line([x, y], [x - 2, y + 4], '#b0f7ff80');
  }
  for (const x of [4, 43, 78]) rect(x, 0, 3, 36, '#13182d');
  rect(0, 35, 87, 13, '#13182d');
  oval(24, 21, 9, 10, '#191834');
  rect(26, 19, 7, 8, '#ee9472');
  rect(33, 22, 2, 2, '#ee9472');
  rect(13, 8, 21, 11, '#241f42');
  rect(13, 14, 21, 3, '#ad4058');
  rect(7, 17, 34, 3, '#13182d');
  poly(
    [
      [4, 39],
      [12, 31],
      [21, 28],
      [15, 24],
      [31, 27],
      [43, 39],
    ],
    '#191834',
  );
  line([29, 28], [35, 36], '#6885ad', 2);
  if (t % 3.6 < 3.2) {
    const words = Math.floor(t / 3.6) % 2 ? [10, 6, 11, 7, 9] : [6, 11, 6, 8];
    let x = 44 - Math.floor(words.reduce((sum, w) => sum + w + 2, 0) / 2);
    for (const width of words) {
      rect(x, 41, width, 2, '#fff8cf');
      x += width + 2;
    }
  }
}

// Letterboxed road movie at sunset.
function movie(t) {
  rect(0, 0, 87, 48, '#0e1020');
  rect(0, 6, 87, 36, gradient(0, 6, 0, 31, ['#863c96', '#ff686e', '#ffca53']));
  oval(52, 20, 10, 10, '#fff4ae');
  for (const y of [21, 24, 27]) rect(41, y, 23, 1, '#ff9573');
  for (const side of [-1, 1]) {
    const ridge = [
      [0, 28],
      [10, 19],
      [16, 23],
      [25, 11],
      [28, 11],
      [30, 23],
      [44, 15],
      [44, 31],
      [0, 31],
    ];
    poly(
      ridge.map(([x, y]) => [43 + side * x, y]),
      '#682e62',
    );
  }
  rect(0, 29, 87, 13, '#321d47');
  for (const x of [16, 69]) line([44, 29], [x, 41], '#f69a64', 2);
  // Road markings grow and accelerate from the vanishing point.
  for (let i = 0; i < 3; i++) {
    const distance = ((t * 0.77 + i / 3) % 1) ** 2;
    const y = 29 + 12 * distance;
    rect(43 - distance, y, 1 + 2 * distance, 1 + distance * 2, '#fff0b1');
    for (const side of [-1, 1]) {
      const x = 44 + side * (6 + 36 * distance);
      rect(x, y - distance * 7, 1 + distance * 2, 1 + distance * 7, '#472440');
      rect(x, y - distance * 7, 1 + distance * 2, 1 + distance, '#ffda80');
    }
  }
  const drift = Math.round(Math.sin(t * 1.3) * 5);
  poly(
    [
      [36, 34],
      [39, 28],
      [47, 28],
      [51, 34],
    ].map(([x, y]) => [x + drift, y]),
    '#ec414c',
    ink,
  );
  rect(40 + drift, 29, 7, 2, '#422444');
  rect(35 + drift, 32, 17, 4, '#b52849');
  for (const x of [36, 47]) {
    rect(x + drift, 35, 4, 2, ink);
    rect(x + drift, 33, 4, 2, '#ffe388');
    glow(x + drift + 2, 34, 5, '#ff3946', 0.5);
  }
}

function sciFi(t) {
  // A first-person view from a space station looking out over a violet moon.
  rect(
    0,
    0,
    87,
    48,
    gradient(0, 0, 0, 32, ['#101747', '#654aa8', '#ff6183', '#ffbb65']),
  );
  for (let i = 0; i < 44; i++) rect(rand() * 87, rand() * 19, 1, 1, '#ffe2ee');
  oval(53, 14, 10, 10, '#ffb580');
  oval(50, 11, 9, 9, '#ee637f');
  for (let x = 10; x < 75; x += 5) {
    const h = Math.floor(rand() * 11);
    rect(x, 28 - h, 4, h, '#44255e');
    rect(x + 1, 28 - h, 2, 1, '#f787be');
  }
  rect(0, 27, 87, 21, '#352549');
  for (let i = -4; i <= 4; i++)
    line([44 + 4 * i, 27], [44 + 19 * i, 48], '#925181');
  for (const y of [30, 35, 44]) rect(0, y, 87, 1, '#80639a');
  // Hallway bulkheads, floor guides and overhead visor.
  for (const side of [1, -1]) {
    const f = (x, y) => [side > 0 ? x : 86 - x, y];
    for (let i = 2; i >= 0; i--) {
      const x = i * 10,
        y = i * 5;
      poly(
        [f(x, y), f(x + 9, y + 4), f(x + 9, 37 - y), f(x, 43 - y)],
        i ? '#334271' : '#20264e',
        '#17162e',
      );
      line(f(x + 6, y + 4), f(x + 6, 34 - y), '#151939', 3);
      line(f(x + 6, y + 6), f(x + 6, 30 - y), '#6af9ff');
      line(f(x, 34 - y), f(x + 8, 31 - y), '#8c74ba');
    }
    line(f(1, 47), f(32, 28), '#61f4ff', 2);
    poly([f(0, 0), f(31, 0), f(40, 5), f(27, 6), f(0, 18)], '#161832');
    line(f(10, 10), f(27, 3), '#b38bea', 2);
  }
  // Two floating sentries and a cyan reticle in the center of the visor.
  const pulse = (Math.sin(t * 3) + 1) / 2;
  for (const side of [-1, 1]) {
    const x = 44 + side * 12 + 4 * Math.sin(t * 1.7 + side);
    const y = 20 - side * 2 + 3 * Math.cos(t * 2.2 + side);
    glow(x, y, 8, '#ff4467', 0.24 + pulse * 0.4);
    oval(x, y + 6, 4, 1, '#ff4567');
    oval(x, y, 6, 4, '#241433', '#f95680');
    rect(x - 4, y - 2, 9, 4, '#d43766');
    rect(x - 2, y - 1, 5, 2, '#ffedaf');
    rect(x - 5, y - 8, 11, 1, '#ff557e');
    const p = (t * 0.8 + (side + 1) / 2) % 2;
    if (p < 1)
      oval(x + (43 - x) * p, y + (29 - y) * p, 1, 1, '#ffefbf', '#ff4762');
  }
  for (const sign of [-1, 1]) {
    line([43 + sign * 3, 23], [43 + sign * 6, 23], '#bcffff');
    line([43, 23 + sign * 3], [43, 23 + sign * 6], '#bcffff');
  }
  rect(43, 23, 1, 1, '#fff');
  // Oversized sci-fi gauntlet in the foreground with a glowing plasma core.
  poly(
    [
      [42, 48],
      [49, 35],
      [48, 31],
      [55, 26],
      [62, 27],
      [67, 32],
      [75, 35],
      [86, 46],
      [86, 48],
    ],
    '#15172b',
    ink,
  );
  poly(
    [
      [50, 35],
      [50, 31],
      [56, 28],
      [62, 29],
      [66, 35],
      [73, 37],
      [80, 48],
      [55, 48],
    ],
    '#5271aa',
  );
  poly(
    [
      [53, 37],
      [57, 32],
      [64, 32],
      [67, 38],
      [73, 39],
      [76, 48],
      [59, 48],
    ],
    '#252b50',
  );
  line([52, 34], [59, 31], '#bafaff', 2);
  line([61, 36], [67, 43], '#57f4ff', 3);
  line([64, 35], [70, 41], '#ff824a', 2);
  glow(55, 31, 10, '#4ae1ff', 0.5 + pulse * 0.4);
  for (let i = 0; i < 5; i++)
    rect(4 + 5 * i, 4, 4, 2, i === 4 ? '#49587c' : '#51f1ff');
  rect(4, 7, 13, 1, '#fe5c93');
  for (let i = 0; i < 3; i++) rect(72 + i * 4, 4, 3, 2, '#ffd46d');
}

// A sunny highway seen from behind the player's car. Depth follows perspective,
// so traffic is slow to grow and quick to arrive.
const paints = ['#ffd34f', '#f4f1ff', '#4fd8e8', '#ff9a3d', '#b98bff'];
const horizon = 15,
  bumper = 44,
  depth = 6,
  far = 1 / (1 + depth);
const nearness = (z) => (1 / (1 + depth * z) - far) / (1 - far);
const roadHalf = (near) => 3 + 35 * near;
function vehicle(lane, z, color, truck = false) {
  const near = nearness(z);
  if (near <= 0) return;
  const size = roadHalf(near) / 38;
  const x = 43 + lane * roadHalf(near) * 0.64;
  const base = horizon + (bumper - horizon) * near;
  const px = (n) => Math.max(1, Math.round(n * size));
  const part = (u, v, w, h, col) =>
    rect(x + u * size, base - v * size, px(w), px(h), col);
  part(-10, 1, 20, 2, '#1b1a2e88');
  part(-9, 3, 4, 4, '#17162a');
  part(5, 3, 4, 4, '#17162a');
  if (truck) {
    part(-9, 19, 18, 17, ink);
    part(-8, 18, 16, 12, color);
    part(-1, 18, 1, 12, '#00000040');
    part(-8, 6, 16, 3, '#4a4660');
  } else {
    part(-9, 8, 18, 7, ink);
    part(-6, 13, 12, 6, ink);
    part(-5, 12, 10, 4, '#a9e6ff');
    part(-8, 8, 16, 5, color);
  }
  part(-8, 6, 3, 2, '#ff3b4e');
  part(5, 6, 3, 2, '#ff3b4e');
}
export function raceView(race) {
  rect(0, 0, 87, 48, gradient(0, 0, 0, horizon, ['#3f8fe0', '#bdeeff']));
  oval(70, 6, 4, 4, '#fff6c4');
  for (let x = 0; x < 87; x++) {
    const h = 3 + 2 * Math.sin(x * 0.17) + 1.5 * Math.sin(x * 0.41 + 2);
    rect(x, horizon - h, 1, h, '#5a86b8');
  }
  for (let y = horizon; y < 48; y++) {
    const near = (y - horizon + 0.5) / (bumper - horizon);
    const z = (1 / (near * (1 - far) + far) - 1) / depth;
    const band = Math.floor((z + race.distance) * 14) % 2 !== 0;
    const half = roadHalf(near);
    const edge = Math.max(1, half * 0.07);
    rect(0, y, 87, 1, band ? '#58b45a' : '#4aa352');
    rect(
      43 - half - edge,
      y,
      2 * (half + edge),
      1,
      band ? '#f4f1ff' : '#e0485a',
    );
    rect(43 - half, y, 2 * half, 1, '#4c4a63');
    if (band)
      for (const side of [-1, 1])
        rect(43 + side * half * 0.32, y, Math.max(1, near * 2), 1, '#f4f1ff');
  }
  const cars = [...race.cars].sort((a, b) => b.z - a.z);
  const traffic = (behind) => {
    for (const { lane, z, paint, truck } of cars)
      if (z < 0 === behind) vehicle(lane, z, paints[paint], truck);
  };
  traffic(false);
  vehicle(race.x, 0, '#e8283f');
  traffic(true);
  if (race.over) {
    const x = 43 + race.x * roadHalf(1) * 0.64;
    oval(x, 34, 11, 8, '#ff7a2f', '#ffd34f');
    oval(x, 34, 6, 5, '#fff3b0');
    for (const [u, v] of [
      [-14, -7],
      [13, -9],
      [2, -14],
      [15, 5],
    ])
      star(x + u, 34 + v, '#ffd34f', 2);
  }
}
const channels = { news: newscast, reality, series, movie, game: sciFi };
/**
 * The PS4 plays the race, live or as a demo. The Steam Deck has its own game.
 * @param {OfficeState} state
 */
export function program(state, t) {
  if (state.channel === 'game' && state.ps4)
    // The demo keeps running until the visitor presses Start.
    raceView(state.race?.seconds ? state.race : demoRace(t));
  else channels[state.channel](t);
}
/** @param {OfficeState} state */
export function tv(state, t) {
  const mode = state.channel;
  for (let x of [155, 221]) {
    line(P(x, 47, 19), P(x - 6, 37, 26), ink, 3);
    line(P(x, 47, 19), P(x + 5, 37, 23), ink, 3);
  }
  box(145, 43, 14, 95, 55, 4, metal);
  const f = (u, v) => P(149 + u, 94 - v, 18);
  face(f(-2, 49), f(89, 49), 51, '#151326', ink);
  if (mode !== 'off') display(...f(0, 0), 87, 48, 0.5, () => program(state, t));
  else {
    face(
      f(0, 48),
      f(87, 48),
      48,
      gradient(...f(0, 0), ...f(0, 48), ['#2e2b42', '#18172b']),
    );
    for (let u of [21, 32, 58])
      poly([f(u, 1), f(u + 7, 1), f(u - 11, 47), f(u - 18, 47)], '#8b769721');
  }
  rect(...f(83, 50), 3, 1, mode === 'off' ? '#ff555d' : '#8ef9fb');
}
