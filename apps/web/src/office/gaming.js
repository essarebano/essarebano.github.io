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
  ink,
  wood,
  darkwood,
  metal,
  gold,
  rand,
  pick,
} from './pixel';
import { controller } from './decor';

export function tvMode(time) {
  if (time === 'morning') return 'news';
  if (time === 'day') return 'off';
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
export function steamDeck() {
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
  face(f(10, 17), f(33, 17), 12, '#2f4c75');
  for (let i = 0; i < 3; i++)
    face(
      f(12 + 7 * i, 16),
      f(17 + 7 * i, 16),
      8,
      ['#feac60', '#7c7ae4', '#47b0ad'][i],
    );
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
function newscast(f) {
  face(
    f(0, 48),
    f(87, 48),
    48,
    gradient(...f(0, 0), ...f(0, 46), ['#252962', '#337fbd', '#53d1da']),
  );
  for (let i = 0; i < 8; i++) line(f(0, i * 6), f(87, i * 6), '#b8e4ef36');
  // Studio globe and headline
  oval(...f(61, 17), 14, 13, '#2780bd', '#7ee2ee');
  for (let i = -1; i < 2; i++)
    line(f(50, 17 + i * 5), f(72, 17 + i * 5), '#a7eafa');
  face(f(45, 29), f(81, 29), 16, '#da394f');
  let x = 49;
  for (const letter of 'NEWS') {
    const rows = glyphs[letter];
    rows.forEach((row, j) =>
      [...row].forEach((n, i) => {
        if (n === '1')
          line(f(x + i, 17 + j * 2), f(x + i, 18 + j * 2), '#fff2c9');
      }),
    );
    x += rows[0].length + 2;
  }
  // Presenter behind the desk
  oval(...f(23, 18), 11, 12, '#382237', ink);
  oval(...f(24, 19), 8, 9, '#fcba7c');
  poly(
    [
      [14, 15],
      [16, 9],
      [24, 7],
      [32, 13],
      [27, 12],
      [19, 17],
    ].map((a) => f(...a)),
    ink,
  );
  for (let u of [20, 27]) dot(f(u, 19), ink, 2);
  line(f(23, 24), f(26, 24), '#b34645');
  poly(
    [
      [5, 37],
      [10, 29],
      [18, 27],
      [24, 31],
      [29, 27],
      [39, 30],
      [42, 37],
    ].map((a) => f(...a)),
    '#18244d',
    ink,
  );
  poly([f(18, 28), f(25, 37), f(29, 28)], '#fff0d9');
  face(f(0, 47), f(87, 47), 10, '#f6e5bc');
  face(f(0, 47), f(17, 47), 10, '#f24643');
  for (let i = 21; i < 80; i += 10) line(f(i, 41), f(i + 6, 41), '#394979', 2);
  line(f(0, 47), f(87, 47), '#ef514b', 2);
}
function sciFi() {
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
  for (const [x, y] of [
    [33, 23],
    [56, 18],
  ]) {
    oval(x, y + 6, 4, 1, '#ff4567');
    oval(x, y, 6, 4, '#241433', '#f95680');
    rect(x - 4, y - 2, 9, 4, '#d43766');
    rect(x - 2, y - 1, 5, 2, '#ffedaf');
    rect(x - 5, y - 8, 11, 1, '#ff557e');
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
  glow(55, 31, 10, '#4ae1ff', 0.6);
  for (let i = 0; i < 5; i++)
    rect(4 + 5 * i, 4, 4, 2, i === 4 ? '#49587c' : '#51f1ff');
  rect(4, 7, 13, 1, '#fe5c93');
  for (let i = 0; i < 3; i++) rect(72 + i * 4, 4, 3, 2, '#ffd46d');
}
export function tv(mode) {
  for (let x of [155, 221]) {
    line(P(x, 47, 19), P(x - 6, 37, 26), ink, 3);
    line(P(x, 47, 19), P(x + 5, 37, 23), ink, 3);
  }
  box(145, 43, 14, 95, 55, 4, metal);
  const f = (u, v) => P(149 + u, 94 - v, 18);
  face(f(-2, 49), f(89, 49), 51, '#151326', ink);
  if (mode === 'news') newscast(f);
  else if (mode === 'game') display(...f(0, 0), 87, 48, 0.5, sciFi);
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

// Soft propulsion glow and slow energy pulses stay inside the TV glass.
export function gameLights(t) {
  const at = (u, v) => P(149 + u, 94 - v, 18);
  const pulse = (Math.sin(t * 3) + 1) / 2;
  glow(...at(55, 31), 9, '#55eeff', 0.25 + pulse * 0.45);
  for (const [x, y] of [
    [33, 23],
    [56, 18],
  ]) {
    glow(...at(x, y), 8, '#ff4467', 0.2 + pulse * 0.4);
    const p = (t * 0.8 + x) % 2;
    if (p < 1)
      oval(
        ...at(x + (43 - x) * p, y + (29 - y) * p),
        1,
        1,
        '#ffefbf',
        '#ff4762',
      );
  }
}
