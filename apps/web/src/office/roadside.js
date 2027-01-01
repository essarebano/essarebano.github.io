import { gradient, rect, poly, oval, line } from './pixel';
import { daylight, district, districtLength } from './race';

const ink = '#241f3b',
  cream = '#fff2cc';
const skies = [
  [0x539de0, 0xffb794, 0xffedb4],
  [0x217ed0, 0x58c9ed, 0xd6f7ee],
  [0x6545ac, 0xf77990, 0xffc573],
  [0x10132e, 0x282454, 0x60558b],
];
export function lighting(period, seconds) {
  const { from, to, mix } = daylight(period, seconds);
  const sky = skies[from].map((color, i) => {
    const channels = [16, 8, 0].map((bits) => {
      const a = (color >> bits) & 255,
        b = (skies[to][i] >> bits) & 255;
      return Math.round(a + (b - a) * mix);
    });
    return 'rgb(' + channels.join(',') + ')';
  });
  const night = from === 3 ? 1 - mix : to === 3 ? mix : 0;
  return { sky, night };
}

export function skyline(distance, light) {
  const { sky, night } = light;
  rect(0, 0, 348, 51, gradient(0, 0, 0, 50, sky));
  if (night > 0)
    for (let i = 0; i < 42; i++)
      rect(
        (i * 79) % 348,
        (i * i * 17) % 43,
        1 + (i % 4 === 0 ? 1 : 0),
        1,
        'rgba(255,249,211,' + night + ')',
      );
  const sun = night > 0.5 ? 11 : 16;
  oval(277, 22, sun, sun, night > 0.5 ? '#eaf7fa' : '#fff7ad');
  if (night > 0.5) oval(281, 19, 9, 9, sky[1]);
  for (let i = 0; i < 10; i++) {
    const x = (i * 97 + 348 - ((distance * 3) % 348)) % 348,
      y = 7 + (i % 5) * 6;
    const cloud = night > 0.5 ? '#958aba55' : '#fff6dbb3';
    rect(x, y, 16 + (i % 4) * 7, 2, cloud);
    rect(x + 5, y - 3, 9 + (i % 6), 3, cloud);
  }
  // Let the next horizon rise before the roadside changes.
  const ahead = district(distance + 1);
  const current = district(distance);
  const blend = Math.max(0, 1 - (districtLength - (distance % districtLength)));
  const weight = (name) =>
    (current === name ? 1 - blend : 0) + (ahead === name ? blend : 0);
  const peaks = weight('mountain'),
    sea = weight('beach');
  for (let x = 0; x < 348; x++) {
    const u = x + distance * 1.5;
    const ridge = 9 + 4 * Math.sin(u * 0.065) + 2 * Math.sin(u * 0.16);
    const h =
      ridge * (1 - sea * 0.86) +
      peaks * (34 * Math.pow(1 - Math.abs(Math.sin((x - 308) * 0.022)), 0.68));
    rect(x, 51 - h, 1, h + 1, night > 0.5 ? '#363461' : '#697bae');
    rect(
      x,
      51 - h * 0.7,
      1,
      h * 0.7 + 1,
      night > 0.5
        ? '#24284c'
        : Math.cos((x - 308) * 0.044) > 0
          ? '#376679'
          : '#3f7586',
    );
    if (peaks > 0.1) rect(x, 51 - h * 0.42, 1, h * 0.42 + 1, '#234e59');
  }
  // Smaller buildings and tree lines behind the individual lots.
  const village = weight('town');
  const rural = weight('farm') + peaks;
  if (village > 0 || rural > 0)
    for (let i = 0; i < 42; i++) {
      const x = i * 9 - ((distance * 3) % 9);
      const h = Math.round((6 + ((i * 7) % 6)) * (village + rural));
      if (village && i % 3 !== 1) {
        rect(x, 51 - h, 10, h, night > 0.5 ? '#43395a' : '#b17c66');
        rect(x - 1, 50 - h, 12, 2, '#814650');
        rect(x + 1, 48 - h, 8, 2, '#935059');
        rect(
          x + 2,
          53 - h,
          2,
          Math.min(3, h),
          night > 0.5 ? '#ffd685' : '#563b55',
        );
      } else {
        oval(x, 51, 6, h * (peaks + 0.6), night > 0.5 ? '#172945' : '#215959');
      }
    }
  const towers = weight('city');
  if (towers > 0)
    for (let i = 0; i < 32; i++) {
      const x = i * 11,
        h = Math.round(towers * (8 + ((i * 19) % 29)));
      if (x > 243 && x < 296) continue;
      rect(x, 51 - h, 11, h, night > 0.5 ? '#272443' : '#405078');
      rect(x, 51 - h, 3, h, '#373457');
      if (i % 4 === 1) rect(x + 3, 46 - h, 1, 6, ink);
      for (let j = 4; j < h; j += 4)
        for (let k = 0; k < 2; k++)
          rect(
            x + 4 + k * 4,
            51 - j,
            2,
            2,
            (j + i + k) % 3 ? (night > 0.4 ? '#ffc369' : '#8ac8df') : '#595378',
          );
    }
}

const ground = {
  city: ['#726d80', '#817985'],
  farm: ['#a9bf52', '#d3c655'],
  town: ['#9a886f', '#af9977'],
  beach: ['#198cae', '#229db7'],
  mountain: ['#37694b', '#2e6050'],
};
export function verge(area, band) {
  return ground[area][Math.abs(band % 2)];
}

export function terrain(area, y, band, mid, radius) {
  if (area === 'beach') {
    const width = radius * 0.34 + Math.sin(y * 0.13) * 4;
    for (const d of [-1, 1]) {
      const edge = mid + d * (radius + width);
      rect(edge - (d > 0 ? width : 0), y, width + 1, 1, '#efd08e');
      rect(edge - 3, y, 6, 1, '#a2f2e2');
      if ((y + band) % 7 === 0) rect((y * 71) % 348, y, 18, 1, '#b2f4ec');
    }
  } else if (area === 'farm') {
    if (band % 4 === 2 && y % 5 === 0) {
      for (let u = 0; u < 348; u += 17) {
        const x = u + (y % 3) * 4;
        if (Math.abs(mid - x) < radius) continue;
        rect(x, y, 2, 4, '#5a832d');
        rect(x - 2, y + 1, 2, 2, '#7b983a');
        rect(x + 2, y - 1, 2, 2, '#e5df74');
      }
    }
    if (band % 4 === 0) rect(0, y, 348, 1, '#589999');
    else if (band % 4 === 1) rect(0, y, 348, 1, '#739443');
    for (const d of [-1, 1])
      for (let i = 2; i < 6; i++)
        rect(mid + d * radius * i * 0.72, y, 2, 1, '#578244');
  }
}

// Each small scene is anchored at the edge of the shoulder. Work in local
// pixel units so a queue stays with its shelter as the camera approaches.
export function roadside(kind, x, y, s, d, night) {
  const w = 54;
  const left = x + (d < 0 ? -w * s : 0);
  if (left > 348 || left + w * s < 0) return;
  const box = (u, v, a, b, c) =>
    rect(
      left + u * s,
      y + v * s,
      Math.max(1, Math.round((u + a) * s) - Math.round(u * s)),
      Math.max(1, Math.round((v + b) * s) - Math.round(v * s)),
      c,
    );
  const shape = (points, c) =>
    poly(
      points.map(([u, v]) => [left + u * s, y + v * s]),
      c,
    );
  const lamp = night > 0.35 ? '#ffce76' : '#486880';
  const person = (u, v, shirt) => {
    box(u + 1, v - 7, 2, 7, ink);
    box(u + 5, v - 7, 2, 7, ink);
    box(u, v - 14, 8, 9, shirt);
    box(u + 1, v - 20, 6, 6, '#d78c5d');
    box(u, v - 21, 7, 3, ink);
    box(u, v - 20, 2, 5, ink);
    box(u + 6, v - 10, 3, 4, '#f0ad72');
  };
  if (kind === 'stop') {
    box(1, -32, 52, 22, '#526a80');
    box(4, -30, 46, 16, '#88c2cc');
    for (let j = 0; j < 3; j++) box(3 + j * 22, -32, 2, 32, ink);
    box(0, -38, 54, 7, ink);
    box(1, -37, 52, 4, '#34c1b2');
    box(9, -12, 34, 3, '#df9e4a');
    box(1, -37, 2, 36, ink);
    box(0, -33, 15, 16, '#2453a1');
    box(2, -30, 11, 10, cream);
    box(3, -29, 9, 5, '#2453a1');
    for (const u of [3, 10]) box(u, -21, 2, 3, ink);
    ['#ff664b', '#ffd660', '#6356cd', '#4eb48d'].forEach((c, i) =>
      person(14 + i * 10, -(i % 2) * 2, c),
    );
  } else if (kind === 'cart') {
    person(35, 0, '#42ced2');
    box(18, -30, 2, 23, ink);
    for (let i = 0; i < 6; i++) {
      const u = i * 6;
      shape(
        [
          [u, -24],
          [13 + i * 2, -33],
          [15 + i * 2, -33],
          [u + 6, -24],
        ],
        i % 2 ? '#ff5151' : cream,
      );
      box(u, -24, 6, 3, i % 2 ? '#c93d4e' : '#ffe7b2');
    }
    box(4, -13, 30, 11, ink);
    box(5, -12, 28, 7, '#ffb63e');
    for (let i = 0; i < 5; i++)
      box(7 + i * 5, -16 - (i % 2), 4, 4, i % 2 ? '#89bd42' : '#fa5d37');
    for (const u of [8, 25]) box(u, -5, 5, 6, ink);
  } else if (kind === 'church') {
    box(1, -34, 52, 34, '#b87e60');
    box(3, -32, 48, 32, '#efc28b');
    shape(
      [
        [0, -32],
        [19, -55],
        [38, -32],
      ],
      '#a95646',
    );
    shape(
      [
        [4, -33],
        [19, -49],
        [34, -33],
      ],
      '#ffdb9c',
    );
    box(36, -54, 16, 54, '#dd9c68');
    box(38, -52, 12, 51, '#ffdb9c');
    shape(
      [
        [33, -52],
        [44, -66],
        [55, -52],
      ],
      '#934143',
    );
    box(43, -72, 2, 10, ink);
    box(40, -69, 8, 2, ink);
    box(40, -46, 8, 11, ink);
    box(41, -43, 6, 6, '#eba343');
    for (const v of [-52, -35, -29, -5]) box(34, v, 20, 3, '#a76855');
    for (const u of [4, 10, 27, 32]) box(u, -29, 2, 29, '#cc8a5d');
    for (const u of [6, 17, 28]) box(u, -25, 4, 8, lamp);
    box(12, -12, 14, 12, ink);
    box(15, -15, 8, 4, ink);
    box(18, -10, 1, 10, '#98553d');
    box(16, -40, 6, 6, lamp);
  } else if (kind === 'tower' || kind === 'house' || kind === 'hut') {
    const tower = kind === 'tower',
      hut = kind === 'hut';
    const h = tower ? 78 : hut ? 22 : 39;
    box(4, -h, 46, h, ink);
    box(5, -h + 1, 44, h - 1, tower ? '#59618a' : hut ? '#ac7347' : '#d79269');
    if (!tower)
      shape(
        [
          [0, -h],
          [10, -h - 11],
          [43, -h - 11],
          [54, -h],
        ],
        hut ? '#f1ba5b' : '#a74b47',
      );
    for (let j = 12; j < h; j += 12)
      for (let i = 0; i < 4; i++)
        box(8 + 10 * i, -j, 7, 7, (i + j) % 3 ? lamp : ink);
    box(20, -13, 11, 13, ink);
    box(3, -16, 48, 3, tower ? '#64d2ec' : cream);
    if (hut)
      for (let j = 1; j < 5; j++) box(3 + j * 9, -h - 6, 2, 6, '#b88844');
  } else if (kind === 'pine') {
    box(24, -18, 5, 18, '#60384a');
    for (let j = 0; j < 3; j++)
      shape(
        [
          [6 + j * 4, -9 - j * 13],
          [26, -41 - j * 10],
          [46 - j * 4, -9 - j * 13],
        ],
        ['#173b43', '#205449', '#2f7c55'][j],
      );
  } else if (kind === 'boat') {
    shape(
      [
        [1, -10],
        [51, -10],
        [42, -3],
        [12, -3],
      ],
      cream,
    );
    box(8, -9, 37, 3, '#df5e4d');
    box(25, -35, 2, 26, ink);
    shape(
      [
        [24, -35],
        [24, -12],
        [6, -12],
      ],
      '#ffe082',
    );
    shape(
      [
        [28, -31],
        [28, -12],
        [43, -12],
      ],
      '#f06848',
    );
    line([left + 5 * s, y], [left + 47 * s, y], cream);
  }
}
