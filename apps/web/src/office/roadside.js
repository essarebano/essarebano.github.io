import { gradient, oval as glowing, rect as lit } from './pixel.js';
import { daylight, district, legLength, lotLength } from './race.js';
import { face, line, oval, poly, rect, setFog, shade } from './tone.js';

const ink = '#241f3b',
  cream = '#fff2cc';
const skies = [
  [0x539de0, 0xffb794, 0xffedb4],
  [0x217ed0, 0x58c9ed, 0xd6f7ee],
  [0x6545ac, 0xf77990, 0xffc573],
  [0x10132e, 0x282454, 0x60558b],
];
// The light that falls on everything: its color, and how strong it is.
const casts = [
  [255, 176, 140, 0.1],
  [255, 250, 230, 0],
  [214, 74, 96, 0.2],
  [22, 28, 84, 0.47],
];
/** @param {number} [rain] Rain turns everything gray. */
export function lighting(period, seconds, rain = 0) {
  const { from, to, mix } = daylight(period, seconds);
  const blend = (a, b) => Math.round(a + (b - a) * mix);
  const night = from === 3 ? 1 - mix : to === 3 ? mix : 0;
  const gray = (a, b, part) => Math.round(a + (b - a) * part * rain);
  const sky = skies[from].map((color, i) =>
    [16, 8, 0].map((bits, c) =>
      gray(
        blend((color >> bits) & 255, (skies[to][i] >> bits) & 255),
        [88, 104, 128][c] * (1 - 0.7 * night),
        0.55,
      ),
    ),
  );
  const cast = casts[from].map((a, i) => a + (casts[to][i] - a) * mix);
  return {
    sky: sky.map((color) => 'rgb(' + color.join(',') + ')'),
    night,
    seconds,
    tint: cast.slice(0, 3).map((c, i) => gray(c, [60, 78, 108][i], 0.6)),
    amount: cast[3] + rain * 0.16,
    air: sky[2],
  };
}

/** @param {number} pan how far the road has turned, in pixels
 * @param {number} rise rows of sky above the usual picture */
export function skyline(distance, light, pan, rise) {
  const { sky, night } = light;
  lit(0, -rise, 348, 51 + rise, gradient(0, -rise, 0, 50, sky));
  /** Wraps a picture that is wider than the screen. */
  const wrap = (x, width) => (((x - pan) % width) + width) % width;
  if (night > 0)
    for (let i = 0; i < 52 + rise; i++)
      lit(
        wrap(i * 79, 420) - 30,
        ((i * i * 17) % (43 + rise)) - rise,
        1 + (i % 4 === 0 ? 1 : 0),
        1,
        'rgba(255,249,211,' + night + ')',
      );
  const sunX = 277 - pan * 0.55;
  if (night > 0.5) {
    glowing(sunX, 22, 11, 11, '#eaf7fa');
    glowing(sunX + 4, 19, 9, 9, sky[1]);
  } else {
    for (const r of [30, 23]) glowing(sunX, 22, r, r, '#fff7ad26');
    glowing(sunX, 22, 16, 16, '#fff7ad');
  }
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 97 - distance * 3, 460) - 50,
      y = 7 + (i % 5) * 6 - (i % 3) * rise * 0.36;
    const cloud = night > 0.5 ? '#958aba55' : '#fff6dbb3';
    lit(x, y, 16 + (i % 4) * 7, 2, cloud);
    lit(x + 5, y - 3, 9 + (i % 6), 3, cloud);
  }
  const t = light.seconds;
  // A flock by day, and the lights of a plane at any hour.
  if (night < 0.5)
    for (let i = 0; i < 5; i++) {
      const x = wrap(i * 11 - t * 6 + 250, 420) - 30,
        y = 20 + ((i * 3) % 7) + Math.sin(t * 0.7 + i) * 2;
      const up = Math.sin(t * 7 + i * 2) > 0 ? -2 : 1;
      for (const d of [-1, 1]) line([x, y], [x + 4 * d, y + up], '#3a4466');
    }
  const plane = wrap(t * 9 + 60, 620) - 60;
  lit(plane, 12, 9, 1, '#dfe6f2');
  lit(plane + 5, 10, 2, 2, '#dfe6f2');
  if (t % 2 < 0.3) glowing(plane, 12, 2, 2, '#ff5a5a');
  // Let the next horizon rise before the roadside changes.
  const ahead = district(distance + 1);
  const current = district(distance);
  const blend = Math.max(0, 1 - (legLength - (distance % legLength)));
  const weight = (name) =>
    (current === name ? 1 - blend : 0) + (ahead === name ? blend : 0);
  const peaks = weight('mountain'),
    sea = weight('beach');
  // Ranges behind each other, paler the farther they are.
  for (const { far, size, color } of [
    { far: 0.62, size: 1, color: '#4a6a9c' },
    { far: 0.38, size: 0.72, color: '#2f6a72' },
  ]) {
    setFog(far);
    for (let x = 0; x < 348; x++) {
      const u = x + pan + distance * 1.5 + far * 90;
      const ridge = 10 + 4 * Math.sin(u * 0.065) + 2 * Math.sin(u * 0.16);
      const peak = Math.pow(1 - Math.abs(Math.sin(u * 0.022)), 0.68);
      const h = size * (ridge * (1 - sea * 0.86) + peaks * 34 * peak);
      rect(x, 51 - h, 1, h + 1, color);
    }
  }
  // Smaller buildings and tree lines behind the individual lots.
  setFog(0.34);
  const village = weight('town');
  const rural = weight('farm') + peaks;
  const first = Math.floor(pan / 9);
  if (village > 0 || rural > 0)
    for (let i = first; i < first + 41; i++) {
      const x = i * 9 - pan;
      const n = ((i % 42) + 42) % 42;
      const h = Math.round((6 + ((n * 7) % 6)) * (village + rural));
      if (village && n % 3 !== 1) {
        rect(x, 51 - h, 10, h, '#b17c66');
        rect(x - 1, 50 - h, 12, 2, '#814650');
        rect(x + 1, 48 - h, 8, 2, '#935059');
        (night > 0.4 ? lit : rect)(
          x + 2,
          53 - h,
          2,
          Math.min(3, h),
          night > 0.4 ? '#ffd685' : '#563b55',
        );
      } else oval(x, 51, 6, h * (peaks + 0.6), '#215959');
    }
  const towers = weight('city');
  const block = Math.floor(pan / 11);
  if (towers > 0)
    for (let i = block; i < block + 33; i++) {
      const x = i * 11 - pan;
      const n = ((i % 64) + 64) % 64;
      const h = Math.round(towers * (8 + ((n * 19) % 29)));
      rect(x, 51 - h, 11, h, n % 3 ? '#405078' : '#4b5c86');
      rect(x, 51 - h, 3, h, '#373457');
      if (n % 4 === 1) rect(x + 3, 46 - h, 1, 6, ink);
      for (let j = 4; j < h; j += 4)
        for (let k = 0; k < 2; k++) {
          const dark = (j + n + k) % 3 === 0;
          const glows = night > 0.4 && !dark;
          (glows ? lit : rect)(
            x + 4 + k * 4,
            51 - j,
            2,
            2,
            glows ? '#ffc369' : dark ? '#595378' : '#8ac8df',
          );
        }
    }
  setFog(0);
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

const fronts = {
  city: ['#7c86b4', '#b98f86', '#6f9aa8', '#a59cc0', '#c2a882'],
  town: ['#d79b73', '#e0bd86', '#a9b89a', '#cf8577'],
};
/** A steady number from 0 to 1 for each lot, so the same place looks the same
 * every time. */
const pick = (/** @type {number} */ index, /** @type {number} */ salt) =>
  (((Math.imul(index * 2 + salt, 0x9e3779b1) >>> 12) ^ (salt * 977)) & 1023) /
  1023;

/**
 * What stands behind the lots, as solids along the road: streets of buildings
 * in the city and town, and the hillside in the mountains. Heights and widths
 * are in lanes.
 * @param {(z: number, across: number, up?: number) => number[]} at
 */
export function backdrop(area, index, from, to, at, night) {
  // A lot that is all behind the camera would turn inside out.
  if (to <= from) return;
  for (const d of [-1, 1]) {
    const roll = pick(index, d + 3);
    if (area === 'city' || area === 'town') {
      const city = area === 'city';
      const end = to - (city ? 0.05 : 0.09);
      if (end <= from) continue;
      const colors = fronts[area];
      const color = colors[Math.floor(roll * colors.length) % colors.length];
      const near = d * (city ? 2.75 : 2.95 + roll * 0.3),
        wide = d * (city ? 4.7 : 4.4);
      const h = city ? 1.1 + pick(index, d + 9) * 2.3 : 0.55 + roll * 0.35;
      const wall = (u, v, low, high) => [
        at(from, u, low),
        at(from, u, high),
        at(end, v, high),
        at(end, v, low),
      ];
      const front = (low, high) => [
        at(from, near, low),
        at(from, near, high),
        at(from, wide, high),
        at(from, wide, low),
      ];
      // The side along the road, then the front that faces the driver.
      face(wall(near, near, 0, h), shade(color, 0.72));
      face(front(0, h), color);
      const story = city ? 0.3 : 0.34;
      const size = at(from, near)[1] - at(from, near, story)[1];
      if (size > 2.5)
        for (let up = 0.22, floor = 0; up + story * 0.6 < h; up += story) {
          const glows = night > 0.35 && pick(index * 7 + floor++, d + 5) > 0.6;
          const pane = glows ? '#ffcf7d' : '#3e5878';
          // Lit floors keep their color at night.
          const draw = glows
            ? (points) => face(points, 'rgb(246,196,112)')
            : (points, tint) => face(points, tint);
          draw(wall(near, near, up, up + story * 0.5), shade(pane, 0.86));
          draw(front(up, up + story * 0.5), pane);
        }
      // Mullions split each ribbon of glass into windows.
      if (size > 5)
        for (let i = 1; i < 7; i++) {
          const z = from + ((end - from) * i) / 7;
          const [x, y] = at(z, near),
            [, top] = at(z, near, h);
          rect(x, top, 2, y - top, shade(color, 0.72));
        }
      if (city) {
        face(wall(near, near, 0, 0.16), '#4d4468');
        face(
          wall(near, near, 0.16, 0.22),
          ['#ef5c55', '#35bdb0', '#ffc24d'][index % 3],
        );
      } else {
        // Tiled roofs, seen from above.
        face(
          [
            at(from, near - d * 0.1, h),
            at(from, wide, h),
            at(end, wide, h),
            at(end, near - d * 0.1, h),
          ],
          roll > 0.5 ? '#b5574b' : '#9c5a63',
        );
        face(wall(near - d * 0.1, near - d * 0.1, h - 0.06, h), '#7b3f4a');
      }
    } else if (area === 'mountain' && d < 0) {
      // Rock where the road was cut, with grass above it. Each piece ends
      // at the height where the next one starts.
      const rise = (n) =>
        district(n * lotLength + 0.001) === area ? 0.35 + pick(n, 2) * 0.4 : 0;
      const b = rise(index + 1);
      // The nearest piece starts part of the way, where the camera is.
      const a = b + ((rise(index) - b) * (to - from)) / lotLength;
      face(
        [
          at(from, -3.1, a),
          at(from, -6.5, a * 2),
          at(to, -6.5, b * 2),
          at(to, -3.1, b),
        ],
        '#3d7f57',
      );
      face(
        [at(from, -2.6), at(from, -3.1, a), at(to, -3.1, b), at(to, -2.6)],
        index % 2 ? '#7d6a72' : '#88747a',
      );
      face(
        [
          at(from, -2.6),
          at(from, -2.8, a * 0.4),
          at(to, -2.8, b * 0.4),
          at(to, -2.6),
        ],
        '#67566a',
      );
      // Layers in the rock.
      for (const up of [0.55, 0.8])
        face(
          [
            at(from, -2.6 - up / 2, a * up),
            at(from, -2.6 - up / 2, a * up + 0.04),
            at(to, -2.6 - up / 2, b * up + 0.04),
            at(to, -2.6 - up / 2, b * up),
          ],
          '#a08a8c',
        );
      // Cracks, and shrubs that grow out of them.
      for (let i = 0; i < 9; i++) {
        const z = from + ((to - from) * (i + pick(index, i + 20) * 0.7)) / 9,
          h = a + ((b - a) * (z - from)) / (to - from),
          up = 0.3 + pick(index, i + 30) * 0.5;
        const [x, y] = at(z, -2.6 - up / 2, h * up),
          size = at(z, -2.6)[1] - at(z, -2.6, 0.1)[1];
        if (size < 2) continue;
        rect(x, y, 2, size * 1.6, '#5d4d60');
        oval(x - size * 0.8, y - size * 0.5, size * 1.8, size, '#2e6050');
        oval(x - size * 0.5, y - size * 0.6, size, size * 0.6, '#4b9162');
      }
    } else if (roll > 0.35 && area !== 'beach') {
      const [x, y] = at(Math.max(from, 0), d * (2.9 + roll * 1.6));
      const s =
        (at(Math.max(from, 0), 1)[0] - at(Math.max(from, 0), 0)[0]) / 74;
      if (to - from < 0.33) continue;
      if (area === 'farm') palm(x, y, s, d, false);
      else roadside('pine', x, y, s * 1.25, d, night);
    }
  }
}

/** Coconut palms, with a second row of leaves in shadow. */
export function palm(x, y, s, d, flat) {
  const top = y - (flat ? 0 : 48 * s);
  if (!flat) {
    oval(x, y, 9 * s, 3 * s, '#17173650');
    line([x, y], [x + d * 3 * s, y - 24 * s], '#7a5344', Math.ceil(4 * s));
    line(
      [x + d * 3 * s, y - 24 * s],
      [x + d * 6 * s, top],
      '#8f6549',
      Math.ceil(3 * s),
    );
  }
  const crown = x + (flat ? 0 : d * 6 * s);
  for (const [j, color] of ['#143f48', '#216759', '#3d8c66'].entries())
    for (const side of [-1, 1]) {
      const dx = side * s * [13, 23, 15][j],
        dy = s * [11, 2, -9][j];
      poly(
        [
          [crown, top],
          [crown + dx * 0.5, top + dy - 7 * s],
          [crown + dx, top + dy + 6 * s],
          [crown + dx * 0.5, top + dy + 1 * s],
        ],
        color,
      );
    }
  if (s > 0.4)
    for (const u of [-2, 1])
      oval(crown + u * s, top + 2 * s, 2 * s, 2 * s, '#a0613d');
}

// Each small scene is anchored at the edge of the shoulder. Work in local
// pixel units so a queue stays with its shelter as the camera approaches.
export function roadside(kind, x, y, s, d, night, flat = false) {
  const w = 54;
  const left = x + (d < 0 ? -w * s : 0);
  const lamp = night > 0.35 ? '#ffce76' : '#486880';
  if (left > 348 || left + w * s < 0) return;
  if (kind !== 'boat' && !flat)
    oval(x + d * 27 * s, y, 27 * s, 4 * s, '#17173650');
  const box = (u, v, a, b, c) =>
    (c === lamp && night > 0.35 ? lit : rect)(
      left + u * s,
      y + v * s,
      Math.max(1, Math.round((u + a) * s) - Math.round(u * s)),
      Math.max(1, Math.round((v + b) * s) - Math.round(v * s)),
      c,
    );
  /** @param {number[][]} points */
  const shape = (points, c) =>
    poly(
      points.map(([u, v]) => [left + u * s, y + v * s]),
      c,
    );
  const person = (u, v, shirt) => {
    box(u + 1, v - 7, 2, 7, ink);
    box(u + 5, v - 7, 2, 7, ink);
    box(u, v - 14, 8, 9, shirt);
    box(u + 1, v - 20, 6, 6, '#d78c5d');
    box(u, v - 21, 7, 3, ink);
    box(u, v - 20, 2, 5, ink);
    box(u + 6, v - 10, 3, 4, '#f0ad72');
  };
  if (kind === 'shop') {
    // Corrugated roofs, bright painted shutters and striped awnings.
    const roof = flat ? -13 : -29;
    box(0, roof, 48, 29, ink);
    box(2, roof + 3, 44, 22, '#dd9970');
    box(4, roof + 9, 39, 16, '#594867');
    for (let j = 0; j < 12; j++) {
      box(4 * j, roof - 2, 4, flat ? 24 : 7, j % 2 ? '#875468' : '#aa6069');
      box(4 * j, roof + 6, 4, 4, j % 2 ? cream : '#ef5259');
    }
    if (!flat) box(8, roof + 12, 12, 8, lamp);
  } else if (kind === 'stop') {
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
