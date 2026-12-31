import {
  P,
  rect,
  dot,
  box,
  line,
  face,
  oval,
  poly,
  path,
  ink,
  wood,
  darkwood,
  pick,
  rand,
  seam,
  gold,
} from './pixel';
import { cork } from './layout';
export const corkCenter = P(cork.x + 1, cork.y, 5);
export function board() {
  box(cork.x - 29, 76, 1, 59, 66, 4, darkwood);
  const f = (u, v) => P(cork.x - 26 + u, 139 - v, 5);
  face(f(0, 60), f(53, 60), 60, '#bb6745', '#f4a05c');
  for (let i = 0; i < 400; i++)
    dot(f(rand() * 53, rand() * 60), pick(['#8735406b', '#ffbf7868']));
  for (const [
    x,
    y,
    w,
    h,
    color,
  ] of /** @type {[number, number, number, number, string][]} */ ([
    [4, 4, 18, 11, '#ffe179'],
    [29, 5, 20, 24, '#ffedd0'],
    [6, 31, 20, 24, '#ffecc5'],
    [6, 18, 17, 10, '#ffa386'],
  ])) {
    face(f(x + 1, y + h + 2), f(x + w + 1, y + h + 2), h, '#793944');
    face(f(x, y + h), f(x + w, y + h), h, color);
    if (h === 24) {
      face(
        f(x + 2, y + h - 5),
        f(x + w - 2, y + h - 5),
        h - 7,
        y === 5 ? '#7671b0' : '#ee8b6a',
      );
      oval(...f(x + 6, y + 7), 2, 2, '#ffda80');
      poly(
        [
          f(x + 2, y + h - 5),
          f(x + 2, y + 14),
          f(x + 9, y + 9),
          f(x + 12, y + 12),
          f(x + 16, y + 9),
          f(x + w - 2, y + 19),
        ],
        y === 5 ? '#32405d' : '#654365',
      );
    } else {
      for (let k = 0; k < 2; k++)
        line(
          f(x + 3, y + 5 + k * 3),
          f(x + w - 3 - k * 2, y + 5 + k * 3),
          '#ad5944',
        );
    }
    oval(...f(x + 9, y + 1), 1, 1, y % 3 ? '#de4233' : '#46848a', seam);
  }
}

export const clockCenter = P(211, 125, 5);

export function clockFace(now, center = clockCenter) {
  const [x, y] = center;
  oval(x + 1, y + 2, 18, 20, '#713d45', ink);
  oval(x, y, 17, 19, '#eaae67', ink);
  oval(x, y - 1, 16, 18, '#ffda85');
  oval(x, y, 15, 17, '#fff5d3', seam);

  // Measure clockwise from twelve, using the same ellipse for ticks and hands.
  function point(turns, length) {
    const angle = turns * Math.PI * 2;
    return [
      x + ((length * 12) / 14) * Math.sin(angle),
      y - length * Math.cos(angle),
    ];
  }
  for (let i = 0; i < 12; i++) {
    const tick = i / 12;
    if (i % 3 === 0) line(point(tick, 12.5), point(tick, 15), ink);
    else line(point(tick, 14), point(tick, 15), seam);
  }

  const seconds = now.getSeconds() / 60;
  const minutes = (now.getMinutes() + seconds) / 60;
  const hours = ((now.getHours() % 12) + minutes) / 12;
  // Center the thicker strokes on the pivot, even when the hands overlap.
  function hand(turns, length, width, color) {
    const offset = (width - 1) / 2;
    const tip = point(turns, length);
    line(
      [x - offset, y - offset],
      [tip[0] - offset, tip[1] - offset],
      color,
      width,
    );
  }
  hand(hours, 7, 3, ink);
  hand(minutes, 11, 2, '#12546a');
  const tip = point(seconds, 13);
  line(point(seconds, -3), tip, '#e02436');
  oval(...tip, 1, 1, '#e02436');
  oval(x, y, 1, 1, ink);
  dot(center, gold);
}

export const model = P(12, 128, 29);
export function shelf() {
  face(P(1, 108, 8), P(1, 108, 73), 18, '#54243577');
  for (const z of [13, 66]) box(0, 112, z, 14, 13, 4, darkwood);
  box(0, 122, 6, 20, 5, 68, wood);
  // Standing books against the outside edge of the shelf
  for (let i = 0; i < 6; i++) {
    const z = 42 + 5 * i,
      h = [18, 22, 24, 20, 23, 19][i];
    const col = [
      '#b64c35',
      '#516989',
      '#e89b46',
      '#345e6e',
      '#973850',
      '#d7663c',
    ][i];
    box(3, 127, z, 13, h, 5, ['#ffda97', col, col]);
    for (const n of [3, h - 4, h - 7])
      line(P(16, 127 + n, z + 1), P(16, 127 + n, z + 4), gold);
  }
  // A made-up tin robot on a small display base
  const [x, y] = model;
  const at = (u, v) => [x + u, y - v];
  const block = (u, v, w, h, fill) => {
    rect(...at(u - 1, v + 1), w + 2, h + 2, ink);
    rect(...at(u, v), w, h, fill);
  };
  oval(x, y, 14, 5, '#2c2842', ink);
  oval(x, y - 2, 13, 4, '#6a586b', ink);
  for (const side of [-1, 1]) {
    const u = side * 5;
    block(u - 2, 14, 5, 10, '#d8d4ca');
    block(u - 2, 10, 5, 3, '#647386');
    block(u - 3, 6, 7, 4, '#e0a94b');
    block(9 * side - 2, 21, 5, 10, '#9197a4');
    block(9 * side - 3, 22, 7, 6, '#e0a45c');
    block(10 * side - 2, 13, 5, 4, '#314059');
  }
  block(-5, 22, 11, 10, '#3f7a78');
  block(-5, 15, 11, 3, '#4b4152');
  block(-2, 20, 5, 3, '#fff1d5');
  block(-6, 32, 13, 9, '#fff1d5');
  block(-5, 29, 11, 3, '#27344e');
  rect(...at(-3, 29), 7, 2, '#81ffff');
  block(-2, 25, 5, 3, '#e0a45c');
  rect(...at(-3, 33), 7, 2, '#537084');
  line(at(0, 33), at(0, 39), ink, 2);
  dot(at(0, 40), '#e2694a', 2);
}
export function controller(x, y, light = true) {
  const body = light ? '#e6dfcf' : '#343244';
  const at = (u, v) => [x + u, y + v + u / 2];
  const outline = [
    [-14, 9],
    [-13, -1],
    [-10, -7],
    [-5, -7],
    [-3, -5],
    [4, -5],
    [6, -7],
    [11, -7],
    [14, -2],
    [16, 9],
    [14, 11],
    [11, 10],
    [6, 4],
    [-5, 4],
    [-10, 10],
    [-13, 10],
  ];
  poly(
    outline.map((p) => at(...p)),
    body,
    ink,
  );
  for (let u of [-4, 5]) oval(...at(u, 2), 2, 2, '#51475b', ink);
  line(at(-10, -2), at(-6, -2), ink, 2);
  line(at(-8, -4), at(-8, 0), ink, 2);
  line(at(-3, -3), at(4, -3), '#4b5274', 3);
  for (let [u, v, col] of /** @type {[number, number, string][]} */ ([
    [10, -4, '#5cb496'],
    [8, -2, '#6e6ab8'],
    [12, -2, '#e54c44'],
    [10, 0, '#438fca'],
  ]))
    dot(at(u, v), col, 2);
}
export const pegCenter = P(126, 121, 5);
export function pegboard() {
  box(82, 95, 1, 88, 54, 4, darkwood);
  const f = (u, v) => P(84 + u, 147 - v, 5);
  face(f(0, 51), f(84, 51), 51, '#4b4152', '#c98254');
  for (let u = 3; u < 84; u += 5)
    for (let v = 3; v < 51; v += 5) {
      dot(f(u, v + 1), '#84697a', 2);
      dot(f(u, v), '#221b31', 2);
    }
  // Controller, handheld radio and coiled charging cable
  for (let u of [22, 49, 69]) line(f(u, 5), f(u, 10), gold, 2);
  controller(...f(22, 16));
  face(f(42, 24), f(56, 24), 15, '#b0b0b7', ink);
  face(f(44, 17), f(54, 17), 6, '#294258', ink);
  rect(...f(52, 20), 2, 2, '#fb6952');
  line(f(45, 20), f(48, 20), ink, 2);
  for (let d = 0; d < 3; d++) {
    const loop = Array.from({ length: 42 }, (_, i) =>
      f(69 + Math.cos(i * 0.16) * (7 + d), 16 + Math.sin(i * 0.16) * (8 + d)),
    );
    path(loop, d === 1 ? '#99889e' : '#241c33', 2);
  }
  line(f(74, 21), f(74, 30), ink, 2);
  dot(f(73, 29), '#b7cad2', 3);
  // Compact mechanical keyboard on lower hooks
  face(f(8, 46), f(62, 46), 14, '#242334', ink);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++) {
      const color = i === 0 ? '#ff7759' : i > 9 ? '#518c98' : '#f1d8b7';
      line(f(11 + i * 4, 35 + j * 4), f(12 + i * 4, 35 + j * 4), color, 2);
    }
  face(f(68, 46), f(79, 46), 11, '#2d2538', ink);
  oval(...f(73, 41), 3, 4, '#66667a', ink);
  dot(f(72, 40), '#7deae6', 2);
}
