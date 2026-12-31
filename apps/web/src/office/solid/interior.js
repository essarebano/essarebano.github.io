import { box, group, rod, drum, ring, shadow, surface, ball } from './parts';
import { landscapeView, carpet } from '../room';
import { cork, floor as size, windowPosts, windowRails } from '../layout';
import { clockFace } from '../decor';
import { drawDate } from '../calendar';
import { context2d, rect, start, ink, gold, rand } from '../pixel';
/** @import { OfficeState } from '../state' */

const walnut = '#965044',
  trim = '#683545',
  brass = '#ffc069',
  cream = '#ffe4aa';

/** The floor, four walls and corner posts. The two far walls are built like the
 * near ones and turned around, in coordinates from the opposite corner. */
/** @param {OfficeState} state */
export function interior(root, state) {
  const { w: wide, d: deep } = size;
  const room = group(root);
  const opposite = group(root, '', wide, 0, deep);
  opposite.rotation.y = Math.PI;
  const walls = {
    north: group(root),
    west: group(root),
    south: group(opposite),
    east: group(opposite),
  };
  // Staggered solid planks above two dark reveals in the plinth.
  box(room, wide / 2, -9, deep / 2, wide + 13, 14, deep + 13, trim, 2);
  box(room, wide / 2, -10, deep / 2, wide + 14, 2, deep + 14, '#492b40');
  box(room, wide / 2, -5, deep / 2, wide + 12, 5, deep + 12, walnut);
  const floor = ['#ce7953', '#de8859', '#ca7052', '#c56c4b', '#db8050'];
  const rows = 28;
  for (let row = 0; row < rows; row++) {
    const z = ((row + 0.5) * deep) / rows;
    for (let x = 0; x < wide;) {
      const w = Math.min(wide - x, x ? 60 : 22 + ((row * 23) % 51));
      box(
        room,
        x + w / 2,
        -1.4,
        z,
        w,
        2.8,
        11.75,
        floor[(row + Math.floor(x / 9)) % 5],
        0.48,
      );
      box(room, x + w / 2, 0.05, z + 5.4, w, 0.1, 1, '#a75847');
      box(room, x + w / 2, 0.05, z - 5.4, w, 0.1, 1, '#dc8c58');
      box(room, x + 0.36, 0.06, z, 0.75, 0.12, 11, '#a45645');
      // A full unit wide, so that no strip drops out between two pixels
      for (let j = 0; j < 2; j++) {
        const len = Math.min(w * 0.6, 6 + ((x + row + j * 9) % 24));
        const u = x + len / 2 + (((row + x + j * 13) % 37) / 37) * (w - len);
        box(
          room,
          u,
          0.04,
          z - 2.5 + j * 4,
          len,
          0.08,
          1,
          j ? '#bd694d' : '#d98654',
        );
      }
      x += w;
    }
  }
  for (const x of [-3, wide + 3])
    box(room, x, -1, deep / 2, 6, 3, deep + 12, '#df8650', 0.55);
  for (const z of [-3, deep + 3])
    box(room, wide / 2, -1, z, wide, 3, 6, '#f29150', 0.55);
  for (const wall of [walls.north, walls.south]) {
    box(wall, wide / 2, 80, -3, wide, 160, 6, '#eea36f');
    panelling(wall, wide, true);
    plaster(wall, wide);
  }
  box(walls.east, -3, 80, deep / 2, 6, 160, deep, '#cd7754');
  for (const wall of [walls.west, walls.east]) panelling(wall, deep, false);
  // The outside view is recessed into a real opening in the window wall.
  for (const [z, h, d, height] of [
    [36, 80, 72, 160],
    [(198 + deep) / 2, 80, deep - 198, 160],
    [135, 21, 126, 42],
    [135, 150, 126, 20],
  ])
    box(walls.west, -3, h, z, 6, height, d, '#cd7754');
  // A corner post stands for as long as either of its walls does.
  const posts = [
    [root, 1, 1, ['north', 'west']],
    [root, wide + 2, -1, ['north', 'east']],
    [root, -1, deep + 2, ['west', 'south']],
    [opposite, 1, 1, ['south', 'east']],
  ].map(([parent, x, z, beside]) => {
    const post = group(parent);
    box(post, x, 81, z, 10, 162, 10, walnut, 1.3);
    box(post, x, 160, z, 11, 5, 11, '#ef9655', 0.8);
    box(post, x + 3, 80, z + 5, 1, 156, 0.4, '#ffb263');
    return { post, beside };
  });
  // Woven design wraps the low, raised rug.
  drum(room, 142, 1, 125, 77, 2, '#792d3c', 77, 64);
  const rug = surface(
    room,
    142,
    2.1,
    125,
    220,
    220,
    (_, __, ctx) => {
      ctx.save();
      ctx.scale(1, 2);
      ctx.translate(-133, -245.5);
      carpet();
      ctx.restore();
    },
    true,
  );
  rug.scale.setScalar(0.71);
  rug.rotation.x = -Math.PI / 2;
  rug.paint();
  shadow(room, 41, 0.17, 108, 112, 216);
  shadow(room, 172, 0.17, 32, 211, 84);
  const window = group(walls.west, 'window');
  const sky = document.createElement('canvas');
  sky.width = 164;
  sky.height = 232;
  const skyContext = context2d(sky);
  const view = surface(window, -3, 91, 135, 128, 100, (t, pan, ctx) => {
    start(skyContext, 142);
    landscapeView(state.time, t, pan);
    // Sample the painted landscape in the window's local coordinates.
    for (let u = 0; u < 128; u++)
      ctx.drawImage(sky, 28 + u, Math.round(127 - u / 2), 1, 100, u, 0, 1, 100);
  });
  view.rotation.y = Math.PI / 2;
  for (const z of windowPosts) box(window, 1, 91, z, 8, 99, 5, trim, 0.9);
  for (const y of windowRails) box(window, 1, y, 135, 8, 4, 129, walnut, 0.7);
  box(window, 5, 41, 135, 16, 6, 135, brass, 1);
  rod(window, [7, 143, 66], [7, 143, 204], 1.6, trim);
  for (const z of [windowPosts[0], windowPosts[2]]) {
    const sign = z === windowPosts[0] ? 1 : -1;
    ball(window, 7, 143, z - sign * 7, 5, 5, 5, brass);
    for (let i = 0; i < 4; i++) {
      const u = z + sign * (i * 5 - 3);
      const tie = z + sign * i * 2;
      const x = 7 + (i % 2) * 2;
      const color = ['#b04340', '#ff9358', '#d04a3a', '#ff7950'][i];
      rod(window, [x, 142, u], [x + 3, 83, tie], 4, color);
      rod(window, [x + 3, 83, tie], [x + 6, 49, u], 3.7, color);
    }
    box(window, 11, 83, z + sign * 3, 13, 4, 17, brass, 1.5);
  }
  return { view, walls, posts, opposite };
}

function panelling(wall, length, alongX) {
  const rail = (u, h, v, w, height, d, color, r = 0) =>
    alongX
      ? box(wall, u, h, v, w, height, d, color, r)
      : box(wall, v, h, u, d, height, w, color, r);
  for (let i = 0; i < length; i += 10)
    rail(i + 5, 19, 1, 9.8, 37, 3, i % 20 ? '#ac5c45' : walnut, 0.55);
  for (const [y, h, d, color] of [
    [4, 7, 6, trim],
    [36, 5, 6, walnut],
    [39, 1, 6, brass],
    [155, 10, 7, trim],
    [151, 2, 8, walnut],
    [160, 4, 11, '#d2774b'],
  ])
    rail(length / 2, y, -0.5, length, h, d, color, 0.6);
  rail(length / 2, 159, 5.1, length, 1, 1, brass);
}

// A few irregular flecks break up the plaster at the native pixel scale.
function plaster(wall, length) {
  surface(
    wall,
    length / 2,
    94,
    0.12,
    length,
    110,
    () => {
      for (let i = 0; i < 730; i++)
        rect(
          rand() * length,
          rand() * 110,
          (i % 3) + 1,
          1,
          i % 2 ? '#d99162' : '#ffba7b',
        );
    },
    true,
  ).paint();
}

export function wall({ north, west }, /** @type {OfficeState} */ state) {
  // Both were measured from the middle of the corkboard's first place.
  const board = group(north, 'board', cork.x - 42);
  box(board, 42, 109, 3, 60, 66, 6, trim, 1);
  box(board, 42, 109, 6, 56, 62, 2, '#c67a4d');
  for (const [
    x,
    y,
    w,
    h,
    color,
  ] of /** @type {[number, number, number, number, string][]} */ ([
    [29, 130, 21, 13, '#ffe787'],
    [29, 115, 19, 11, '#fc8567'],
    [29, 94, 20, 25, cream],
    [55, 125, 21, 25, '#fff5cd'],
  ])) {
    const pin = group(board, '', x, y, 7.7);
    pin.rotation.z = x % 2 === 1 && y > 117 ? 0.09 : -0.08;
    box(pin, 0, 0, 0, w, h, 1, color);
    if (h > 16) {
      box(pin, 0, 1, 0.6, w - 3, h - 6, 0.4, y === 94 ? '#ed885d' : '#6f6595');
      drum(pin, 4, 6, 1, 2.5, 0.5, gold).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const height = 3 + Math.round(7 * Math.abs(Math.cos(i * 0.65)));
        box(
          pin,
          -7 + i * 2,
          height / 2 - 8,
          1,
          2,
          height,
          0.6,
          y === 94 ? '#8d4044' : '#40375d',
        );
      }
    } else
      for (const j of [0, 1])
        box(pin, -1, 1 - 3 * j, 1, 13 - 4 * j, 1, 0.5, '#995348');
    ball(pin, 0, h / 2 - 2, 2, 3, 3, 3, '#d53e3b');
  }
  const calendar = group(north, 'calendar', cork.x - 42);
  box(calendar, 56, 95, 8, 23, 28, 2, cream, 0.6);
  const date = surface(
    calendar,
    56,
    95,
    9.2,
    24,
    30,
    () => drawDate(state.now),
    true,
  );
  const clock = group(north, 'clock');
  drum(clock, 211, 125, 4, 19.5, 7, trim, 19, 32).rotation.x = Math.PI / 2;
  ring(clock, 211, 125, 7.5, 18, 1.9, brass);
  const dial = surface(
    clock,
    211,
    125,
    9,
    42,
    46,
    () => clockFace(state.now, [21, 23]),
    true,
  );
  // The round case already has the clock's shape. Its dial is a square.
  dial.userData.shapeless = true;
  const shelf = group(west, 'robot');
  box(shelf, 10, 124, 40, 21, 6, 68, '#c56b41', 1);
  for (const z of [12, 66]) box(shelf, 6, 115, z, 12, 14, 4, trim, 1);
  const books = ['#c3493e', '#506589', gold, '#39596e', '#9c4354', '#e4723b'];
  books.forEach((color, i) => {
    const z = 42 + i * 5,
      h = 16 + ((i * 7) % 8);
    box(shelf, 10, 127 + h / 2, z, 15, h, 4.7, color, 0.4);
    box(shelf, 10, 127 + h, z, 13, 0.4, 3.5, cream);
    for (const y of [130, 125 + h]) box(shelf, 17.6, y, z, 0.6, 1, 4, brass);
  });
  // A made-up tin robot with one antenna
  const bot = group(shelf, '', 12, 127, 26);
  bot.rotation.y = 1.05;
  drum(bot, 0, 1, 0, 10, 3, ink);
  for (const side of [-1, 1]) {
    box(bot, side * 3.6, 7, 0, 6, 9, 6, cream, 1);
    box(bot, side * 4, 4, 2, 7, 4, 10, '#e0a94b', 1);
    box(bot, side * 9, 14, 0, 5, 10, 7, '#e0a45c', 1.5);
  }
  box(bot, 0, 15, 0, 13, 10, 9, '#3f7a78', 1.4);
  box(bot, 0, 24, 0, 14, 10, 10, cream, 1.4);
  box(bot, 0, 24, 5, 12, 4, 2, ink);
  box(bot, 0, 24, 6, 7, 1.8, 1, '#88fffd');
  box(bot, 0, 17, 4.5, 6, 3, 1, cream);
  rod(bot, [0, 28, 0], [0, 34, 0], 0.9, ink);
  ball(bot, 0, 35, 0, 4, 4, 4, '#e2694a');
  return { dial, date };
}

export function controller(parent, x, y, z, white = false) {
  const pad = group(parent, '', x, y, z);
  const body = white ? '#e5d6bf' : '#36304c';
  box(pad, 0, 0, 0, 26, 11, 6, body, 3);
  for (const sign of [-1, 1]) {
    ball(pad, 11 * sign, -3, 0, 8, 16, 8, body).rotation.z = sign * 0.34;
    drum(pad, sign * 4, -2, 3.5, 2.3, 3, ink).rotation.x = Math.PI / 2;
  }
  box(pad, -9, 2, 3, 6, 2, 2, ink);
  box(pad, -9, 2, 3, 2, 6, 2, ink);
  for (let i = 0; i < 4; i++)
    ball(
      pad,
      9 + 2 * Math.cos(i * 1.57),
      2 + 2 * Math.sin(i * 1.57),
      4,
      2,
      2,
      2,
      ['#e95063', '#f3ac54', '#636de1', '#67ccaa'][i],
    );
  return pad;
}

export function pegboard({ north }) {
  const peg = group(north, 'pegboard');
  box(peg, 126, 122, 3, 88, 54, 5, walnut, 1);
  surface(
    peg,
    126,
    122,
    5.6,
    84,
    50,
    () => {
      rect(0, 0, 84, 50, '#4a4055');
      for (let u = 2; u < 84; u += 5)
        for (let v = 2; v < 50; v += 5) {
          rect(u, v + 1, 2, 2, '#907283');
          rect(u, v, 2, 2, ink);
        }
    },
    true,
  ).paint();
  controller(peg, 105, 131, 10, true);
  box(peg, 132, 130, 9, 15, 17, 5, '#e9d1bb', 1);
  box(peg, 132, 133, 12, 11, 7, 1, '#214463');
  box(peg, 128, 126, 12, 5, 2, 1, ink);
  ball(peg, 136, 126, 12, 3, 3, 2, '#ef685c');
  for (const radius of [7, 10]) ring(peg, 154, 131, 10, radius, 1.5, '#211d34');
  rod(peg, [162, 124, 10], [162, 114, 10], 1.6, ink);
  box(peg, 120, 108, 9, 56, 15, 5, ink, 1.5);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++)
      box(
        peg,
        96 + i * 4.4,
        104 + j * 4,
        12,
        3.4,
        3,
        2,
        i === 0 ? '#fb6458' : i > 9 ? '#4096ad' : cream,
      );
  ball(peg, 157, 107, 9, 10, 14, 8, '#6a607c');
}
