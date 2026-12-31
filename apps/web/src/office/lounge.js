// The lounge and the air conditioning in the 2D room. Objects are placed in room
// units and can be drawn from the desk side or from the opposite corner.
import {
  P,
  rect,
  dot,
  line,
  path,
  poly,
  face,
  tile,
  box,
  oval,
  clip,
  display,
  gradient,
  glow,
  star,
  add,
  ink,
  seam,
  gold,
  wood,
  darkwood,
  metal,
} from './pixel';
import { across, bench, doorPose, floor, fluffPose, places } from './layout';
import { airflow, dial, fanPose, louvers, wisps } from './cooling';
import { cardHeight, cardWidth, shelves } from './collection';
/** @import { OfficeState } from './state' */

const ivory = ['#fff5e2', '#e9dcc8', '#b9a79b', '#fffdf2'],
  shadow = '#351d3352';
const cloth = {
  deep: ['#3a6450', '#2a4d3b', '#223f32', '#548662'],
  base: ['#4f8462', '#3d7050', '#2f5a41', '#74a277'],
  soft: ['#6a9c74', '#548662', '#3f6d4e', '#93bb8e'],
};
// The plant stays the freshest green in the room.
const foliage = ['#3f7350', '#46894f', '#5c9b5a', '#7ab968'];
/** Woven cane, for the cabinet doors and the side table. */
export function cane(w, h) {
  rect(0, 0, w, h, '#e0b878');
  for (let u = -h; u < w; u += 4) {
    line([u, 0], [u + h, h], '#a8683c');
    line([u + h, 0], [u, h], '#a8683c');
  }
}
/** A framed handwoven cloth: plain bands with one row of small diamonds. */
export const cloths = { w: 80, h: 34 };
export function weaving() {
  const { w, h } = cloths;
  let y = 0;
  for (const [tall, color] of /** @type {[number, string][]} */ ([
    [5, '#f3e2c0'],
    [5, '#35507d'],
    [4, '#c9563f'],
    [8, '#f3e2c0'],
    [4, '#c9563f'],
    [5, '#3d7050'],
    [3, '#f3e2c0'],
  ])) {
    rect(0, y, w, tall, color);
    y += tall;
  }
  for (let u = 4; u < w; u += 8)
    poly(
      [
        [u - 3, 18],
        [u, 15],
        [u + 3, 18],
        [u, 21],
      ],
      u % 16 === 4 ? '#35507d' : '#3d7050',
    );
  // Every other thread catches the light.
  for (let v = 1; v < h; v += 2) rect(0, v, w, 1, '#4d283614');
}
/** The room as it appears on the page, from either side. */
export const silhouette = [
  P(-7, 161, -7),
  P(floor.w + 7, 161, -7),
  P(floor.w + 7, -15, -7),
  P(floor.w + 7, -15, floor.d + 7),
  P(-7, -15, floor.d + 7),
  P(-7, 161, floor.d + 7),
];
const point = (back, x, y, z) => {
  const p = back ? across({ x, y, z }) : { x, y, z };
  return P(p.x, p.y, p.z);
};
/** A box in room units, seen from either side. */
const block = (back, x, y, z, w, h, d, colors, outline) =>
  back
    ? box(floor.w - x - w, y, floor.d - z - d, w, h, d, colors, outline)
    : box(x, y, z, w, h, d, colors, outline);

/** The hardwood rail along the foot of the couch, on the two sides in sight. */
function rail(back, x, y, z, w, d) {
  const [u, v] = back ? [floor.w - x - w, floor.d - z - d] : [x, z];
  const corner = P(u + w, y, v + d);
  face(P(u, y, v + d), corner, 5, '#a0503f', ink);
  face(corner, P(u + w, y, v), 5, '#6b3540', ink);
}

/** @param {OfficeState} state */
export function fan(state, now, back) {
  const { x, y, z } = places.fan;
  const [u, v] = point(back, x, 0, z);
  const { spin, sweep } = fanPose(state, now);
  oval(u, v + 1, 23, 11, shadow);
  oval(u, v - 1, 15, 7, '#2a2438', ink);
  oval(u, v - 4, 13, 6, '#4b4259', ink);
  oval(u - 2, v - 5, 7, 2, '#7b6e88');
  rect(u - 2, v - 47, 5, 44, ink);
  rect(u - 1, v - 47, 3, 43, '#d9cbbd');
  rect(u - 1, v - 47, 1, 43, '#fff3e0');
  rect(u - 3, v - 42, 7, 8, ink);
  rect(u - 2, v - 41, 5, 6, '#5a5168');
  // The head looks into the room, so its round cage narrows as it sweeps.
  const turn = (back ? -1 : 1) * (0.5 + sweep * 0.9);
  const cx = u + Math.round(5 * Math.sin(turn)),
    cy = v - y;
  const rx = 19 * (0.72 + 0.28 * Math.cos(turn)),
    ry = 21;
  const lean = Math.round(8 * Math.sin(turn));
  oval(cx - lean, cy + 1, 8, 9, '#cbbcae', ink);
  oval(cx, cy, rx + 1, ry + 1, '#f3e7d2', ink);
  oval(cx, cy, rx - 1, ry - 1, '#3a3148');
  if (!back) {
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * Math.PI) / 2 + 0.4;
      const at = (r, b) => [
        cx + (rx / ry) * r * Math.cos(a + b),
        cy + r * Math.sin(a + b),
      ];
      poly(
        [at(4, -0.5), at(16, -0.4), at(18, 0), at(16, 0.45), at(4, 0.6)],
        '#58a9b4',
      );
      line(at(5, 0.4), at(16, 0.4), '#9ee0e0');
    }
  } else {
    // From behind, the motor covers the middle of the blades.
    for (let i = 0; i < 4; i++) {
      const a = -spin + (i * Math.PI) / 2;
      const at = (r, b) => [
        cx + (rx / ry) * r * Math.cos(a + b),
        cy + r * Math.sin(a + b),
      ];
      poly(
        [at(4, -0.6), at(16, -0.45), at(18, 0), at(16, 0.4), at(4, 0.5)],
        '#3f7f8a',
      );
      line(at(6, -0.4), at(16, -0.4), '#6fb3b8');
    }
  }
  const wires = back ? '#d9cbbd' : '#e9dcc8';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(
      [cx + 5 * Math.cos(a), cy + 5 * Math.sin(a)],
      [cx + rx * 0.95 * Math.cos(a), cy + ry * 0.95 * Math.sin(a)],
      wires + '8c',
    );
  }
  if (back) {
    oval(cx, cy, 8, 9, '#cbbcae', ink);
    oval(cx - 2, cy - 2, 5, 5, '#fff3e0');
  } else {
    oval(cx, cy, 4, 4, '#e8674a', ink);
    dot([cx - 1, cy - 2], '#ffd2a8', 2);
  }
}

/**
 * The aircon set into the window wall
 * @param {OfficeState} state
 */
export function aircon(state, now) {
  const { y, z } = places.aircon;
  const on = state.cooling.running === 'aircon';
  const f = (u, v) => P(16, y + v, z - u);
  face(P(1, y - 24, z + 29), P(1, y - 24, z - 25), 42, shadow);
  box(0, y - 21, z - 28, 5, 42, 56, wood);
  box(2, y - 17, z - 23, 14, 33, 46, ivory);
  // Louvers swing side to side across the outlet on top.
  face(f(-21, 8), f(21, 8), 6, '#3a3348', ink);
  const swing = Math.round(2 * louvers(state, now));
  for (let u = -18; u <= 18; u += 5)
    line(f(u, 9), f(u + swing, 13), '#fff5e2', 2);
  for (let v = -13; v < 6; v += 3) {
    line(f(-20, v), f(9, v), '#b9a79b');
    line(f(-20, v + 1), f(9, v + 1), '#fffdf2');
  }
  face(f(12, -14), f(21, -14), 20, '#cbbcae', '#8f7f80');
  for (const v of [-9, -1]) {
    oval(...f(16, v), 2, 3, '#5a5168', ink);
    dot(f(16, v + 1), '#fff5e2');
  }
  rect(...f(15, 5), 3, 2, on ? '#46ffca' : '#7c6e7e');
  if (on) glow(...f(0, 11), 30, '#8fe4ff', 0.4, 0.7);
}

/**
 * The changeover timer, its outlet and a cord to each machine
 * @param {OfficeState} state
 */
export function switcher(state, now) {
  const { y, z } = places.switcher;
  const { running, auto } = state.cooling;
  const cord = (points, color) => {
    path(
      points.map((p) => add(p, 0, 1)),
      '#4a233a66',
      2,
    );
    path(points, color, 2);
  };
  const top = places.aircon.y;
  cord(
    [
      P(2, top - 16, z - 10),
      P(2, top - 26, z - 6),
      P(2, y - 8, z - 12),
      P(4, y - 16, z - 4),
    ],
    '#fff0d8',
  );
  cord(
    [
      P(4, y - 16, z + 4),
      P(3, 34, z + 9),
      P(6, 1, z + 3),
      P(18, 0, z - 6),
      P(places.fan.x - 3, 0, places.fan.z + 9),
    ],
    '#2c2338',
  );
  box(0, y - 21, z - 8, 3, 10, 16, ivory);
  for (const u of [-4, 4]) rect(...P(4, y - 14, z + u), 4, 5, ink);
  box(0, y - 9, z - 9, 5, 22, 18, ivory);
  const at = (u, v) => P(6, y + v, z - u);
  rect(...at(-6, 11), 4, 3, running === 'aircon' ? '#35c4ff' : '#9a8f9c');
  rect(...at(2, 11), 4, 3, running === 'fan' ? '#ff9326' : '#9a8f9c');
  const [u, v] = at(0, 0);
  oval(u, v, 6, 6, auto ? '#3b7f8c' : '#8b8090', ink);
  oval(u, v, 4, 4, '#fff5d3');
  const a = 2 * Math.PI * dial(state, now);
  line([u, v], [u + 4 * Math.sin(a), v - 4 * Math.cos(a)], '#d8493f', 1);
}

/** @param {OfficeState} state */
export function breeze(state, now, back) {
  for (let i = 0; i < wisps; i++) {
    const wisp = airflow(state, now, i);
    if (!wisp) continue;
    // Three steps of strength, and no pixel painted twice
    const drawn = new Set();
    wisp.points.slice(1).forEach((p, j) => {
      const q = wisp.points[j];
      const alpha = wisp.strength * (1 - j / wisp.points.length);
      if (alpha < 0.12) return;
      const color = wisp.color + ['4d', '99', 'e6'][Math.floor(alpha * 2.99)];
      const [a, b] = [point(back, q.x, q.y, q.z), point(back, p.x, p.y, p.z)];
      const n = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))),
      );
      for (let k = 0; k <= n; k++) {
        const u = Math.round(a[0] + ((b[0] - a[0]) * k) / n),
          v = Math.round(a[1] + ((b[1] - a[1]) * k) / n);
        const key = u + ',' + v;
        if (drawn.has(key)) continue;
        drawn.add(key);
        dot([u, v], color);
      }
    });
  }
}

// Knock the corners off a drawn cushion, so cloth does not look like timber.
function soften(back, x, y, z, w, h, d, colors) {
  block(back, x + 1, y, z + 1, w - 2, h, d - 2, colors);
  const top = (u, v) => point(back, x + u, y + h, z + v);
  line(top(3, 3), top(w - 3, 3), colors[3]);
  line(top(3, 3), top(3, d - 3), colors[3]);
}
function pillow([x, y], w, h, color, light, pattern, { hop, puff }) {
  y -= Math.round(hop);
  const tall = Math.round(h * puff),
    broad = Math.round(w * (2 - puff));
  const slope = 0.22;
  const at = (u, v) => [x + u * broad, y - v * tall + u * broad * slope];
  poly(
    [
      at(-0.5, 0.02),
      at(-0.44, 0.5),
      at(-0.52, 1),
      at(0, 0.93),
      at(0.52, 1),
      at(0.44, 0.5),
      at(0.5, 0.02),
      at(0, 0.08),
    ],
    color,
    ink,
  );
  line(at(-0.46, 0.93), at(0, 0.88), light);
  line(at(0, 0.88), at(0.46, 0.93), light);
  pattern?.(at);
}
/** @param {OfficeState} state */
export function couch(state, now, back) {
  const { x } = places.couch;
  const a = x - 70;
  const rest = (i) => fluffPose(state, now, i);
  tile(...(back ? [68, 0, 8, 150, 62] : [a - 4, 0, 278, 152, 56]), shadow);
  if (!back) {
    // Seen from behind: the arms, then the tall back over everything else.
    block(back, a + 14, 6, 284, 112, 22, 34, cloth.soft);
    block(back, a, 5, 284, 15, 37, 46, cloth.base);
    block(back, a + 125, 5, 284, 15, 37, 46, cloth.base);
    rail(back, a, 5, 284, 140, 46);
    blanket(state, now, back);
    block(back, a + 5, 5, 318, 130, 53, 13, cloth.base);
    for (const u of [47, 93]) {
      line(P(a + u, 13, 331), P(a + u, 54, 331), cloth.deep[1]);
      line(P(a + u + 1, 13, 331), P(a + u + 1, 54, 331), cloth.base[2]);
      line(P(a + u - 1, 13, 331), P(a + u - 1, 54, 331), cloth.soft[1]);
    }
    // Piping along the top, and shade above the rail
    face(P(a + 6, 54, 331), P(a + 134, 54, 331), 2, cloth.soft[2]);
    line(P(a + 8, 56, 331), P(a + 132, 56, 331), cloth.base[3]);
    face(P(a + 6, 10, 331), P(a + 135, 10, 331), 3, cloth.deep[1]);
    rail(back, a + 5, 5, 318, 130, 13);
    return;
  }
  for (const u of [6, 130]) block(back, a + u, 0, 284, 4, 5, 4, darkwood);
  block(back, a + 5, 5, 317, 130, 53, 14, cloth.base);
  block(back, a + 125, 5, 282, 15, 37, 49, cloth.base);
  soften(back, a + 125, 38, 282, 15, 5, 49, cloth.soft);
  block(back, a + 14, 5, 282, 112, 13, 38, cloth.deep);
  for (const u of [70, 15]) {
    soften(back, a + u, 30, 310, 55, 28, 10, cloth.soft);
    // Buttons pull the back cushions in.
    for (const v of [15, 40])
      for (const h of [40, 49])
        oval(...point(back, a + u + v, h, 310), 1, 1, cloth.deep[1]);
    soften(back, a + u, 18, 282, 55, 11, 31, cloth.soft);
  }
  const from = (u, h, z) => point(back, a + u, h, z);
  pillow(
    from(112, 28, 298),
    25,
    24,
    '#e2694a',
    '#ffa77d',
    (at) => {
      for (const u of [-0.2, 0.2]) line(at(u, 0.2), at(u, 0.78), '#ffd49a', 2);
    },
    rest(0),
  );
  pillow(
    from(92, 28, 290),
    22,
    20,
    '#ffd27a',
    '#fff0b9',
    (at) => {
      for (const v of [0.35, 0.65])
        line(at(-0.36, v), at(0.36, v), '#d9823f', 2);
    },
    rest(1),
  );
  pillow(
    from(37, 28, 297),
    24,
    23,
    '#f7eedb',
    '#ffffff',
    (at) => {
      for (const v of [0.3, 0.5, 0.7])
        line(at(-0.36, v), at(0.36, v), '#4f9a8f');
    },
    rest(2),
  );
  soften(back, a, 5, 282, 15, 38, 49, cloth.base);
  soften(back, a, 38, 282, 15, 5, 49, cloth.soft);
  rail(back, a, 5, 281, 140, 50);
  blanket(state, now, back);
}
// A striped blanket over the arm nearest the plant
/** @param {OfficeState} state */
function blanket(state, now, back) {
  const lift = Math.round((fluffPose(state, now, 3).puff - 1) * 12);
  const a = places.couch.x - 70;
  const colors = ['#fff0cf', '#35507d', '#fff0cf', '#e2765a'];
  const at = (u, h, z) => point(back, a + u, h + lift, z);
  for (let i = 0; i < 7; i++) {
    const [z0, z1] = [288 + i * 4, 292 + i * 4];
    poly(
      [at(15, 45, z0), at(15, 45, z1), at(-1, 45, z1), at(-1, 45, z0)],
      colors[i % 4],
    );
    if (!back) continue;
    poly(
      [at(-1, 45, z0), at(-1, 45, z1), at(-1, 20, z1), at(-1, 20, z0)],
      colors[i % 4],
    );
    for (const z of [z0 + 1, z0 + 3])
      line(at(-1, 20, z), at(-1, 16, z), '#fff0cf');
  }
  outline([
    at(15, 45, 288),
    at(-1, 45, 288),
    ...(back ? [at(-1, 20, 288)] : []),
  ]);
}
const outline = (points) => path(points, seam);

// Broad leaves on short stems: direction, height and size of each
const leaves = [
  [-0.9, 46, 1],
  [0.75, 52, 1],
  [0.05, 60, 1.05],
  [-1.5, 32, 1.05],
  [1.45, 35, 1.1],
  [-0.45, 40, 1.15],
  [0.55, 38, 1.15],
  [-1.15, 20, 0.95],
  [1.1, 21, 1],
  [0, 25, 1.1],
];
export function plant(back) {
  const [x, y] = point(back, places.plant.x, 0, places.plant.z);
  oval(x, y + 1, 21, 10, shadow);
  leaves.forEach(([lean, h, size], i) => {
    const u = x + lean * 15,
      v = y - 21 - h * 0.85;
    path(
      [
        [x + lean * 3, y - 21],
        [x + lean * 7, v + 9],
        [u, v],
      ],
      '#4d6b36',
      2,
    );
    // Each leaf hangs outwards from the end of its stem.
    const tilt = lean * 0.75;
    const at = (a, b) => [
      u + size * (a * Math.cos(tilt) - b * Math.sin(tilt)),
      v + size * (b * Math.cos(tilt) + a * Math.sin(tilt)),
    ];
    const outline = [
      [0, -4],
      [5, -3],
      [8, 3],
      [7, 10],
      [3, 16],
      [0, 19],
      [-3, 16],
      [-7, 10],
      [-8, 3],
      [-5, -3],
    ].map((p) =>
      at(p[0], -p[1] * Math.sign(1.2 - Math.abs(lean)) * (h > 45 ? 1 : -1)),
    );
    const flip = -Math.sign(1.2 - Math.abs(lean)) * (h > 45 ? 1 : -1);
    poly(outline, foliage[Math.min(3, Math.floor(i / 2.5))], '#1f3f33');
    line(at(0, -2 * flip), at(0, 15 * flip), '#c0e18d');
    for (const k of [4, 9])
      for (const s of [-1, 1])
        line(at(0, k * flip), at(s * 5, (k + 3) * flip), '#ffffff2e');
  });
  poly(
    [
      [x - 13, y - 21],
      [x + 13, y - 21],
      [x + 10, y - 1],
      [x - 10, y - 1],
    ],
    '#c98f55',
    ink,
  );
  oval(x, y - 1, 9, 3, '#b27a45');
  rect(x + 5, y - 19, 5, 18, '#b27a45');
  // Woven bands, with the strands of one between those of the next
  for (const [i, h] of [15, 10, 5].entries()) {
    const r = 9 + Math.round(h / 5);
    rect(x - r, y - h, 2 * r + 1, 2, '#93592f');
    for (let u = i % 2 ? 2 - r : 4 - r; u < r; u += 4)
      rect(x + u, y - h - 2, 2, 2, '#e3b06f');
  }
  path(
    [
      [x - 13, y - 21],
      [x - 9, y - 18],
      [x, y - 17],
      [x + 9, y - 18],
      [x + 13, y - 21],
    ],
    '#e0b878',
    2,
  );
}

/** A small cane drum with a hardwood top and a book on it. */
export function table(back) {
  const { x, y, z } = places.table;
  const [u, v] = point(back, x, 0, z);
  oval(u + 2, v + 1, 23, 11, shadow);
  // The side of the drum, shaded away from the window
  oval(u, v, 18, 9, '#85403a', ink);
  rect(u - 19, v - y + 2, 39, y - 2, ink);
  oval(u, v - 1, 18, 9, '#c98f55');
  rect(u - 18, v - y + 2, 37, y - 3, '#e0b878');
  rect(u + 8, v - y + 2, 11, y - 3, '#c98f55');
  clip(
    [
      [u - 18, v - y],
      [u + 19, v - y],
      [u + 19, v],
      [u + 10, v + 7],
      [u - 9, v + 7],
      [u - 18, v],
    ],
    () => {
      for (let k = -40; k < 40; k += 6) {
        line([u + k, v - y], [u + k + 32, v - y + 32], '#a8683c');
        line([u + k + 32, v - y], [u + k, v - y + 32], '#a8683c');
      }
    },
  );
  oval(u, v - y + 2, 20, 10, '#85403a', ink);
  oval(u, v - y, 20, 10, '#cf8148', ink);
  oval(u, v - y, 18, 8, '#a8563a');
  line([u - 12, v - y - 3], [u + 5, v - y - 5], '#c57048');
  const [a, b] = [u - 2, v - y - 1];
  const book = (h, color) =>
    poly(
      [
        [a - 11, b - h],
        [a - 1, b - 5 - h],
        [a + 11, b + 1 - h],
        [a + 1, b + 6 - h],
      ],
      color,
      ink,
    );
  book(0, '#fff0cf');
  book(3, '#35507d');
  line([a - 8, b - 3], [a + 1, b + 1], '#5b80b3');
}

/** The cloth hangs over the couch, on the wall the far corner looks at. */
export function wallHanging() {
  const x = across(places.couch).x - cloths.w / 2;
  face(P(x - 2, 74, 1), P(x + cloths.w + 6, 74, 1), 42, shadow);
  box(x - 4, 78, 0, cloths.w + 8, 42, 4, ['#a8563a', '#85403a', '#5d2f38']);
  display(...P(x, 116, 4), cloths.w, cloths.h, 0.5, weaving);
  path(
    [P(x, 116, 4), P(x, 82, 4), P(x + 80, 82, 4), P(x + 80, 116, 4)],
    '#5d2f38',
  );
}

/** @param {OfficeState} state */
export function floorLamp({ lamp: on, time }, back) {
  // By day the window outshines it.
  const strength = time === 'morning' || time === 'day' ? 0.5 : 1;
  const { x, z } = places.lamp;
  const [u, v] = point(back, x, 0, z);
  oval(u, v + 1, 17, 8, shadow);
  if (on) oval(u, v + 1, 30, 13, strength < 1 ? '#ffcf6418' : '#ffcf6430');
  oval(u, v - 1, 12, 5, '#8a5136', ink);
  oval(u, v - 3, 11, 4, '#c07a4c');
  rect(u - 1, v - 100, 3, 98, ink);
  rect(u, v - 100, 1, 97, '#ffc069');
  const shade = [
    [u - 12, v - 122],
    [u + 12, v - 122],
    [u + 17, v - 98],
    [u - 17, v - 98],
  ];
  poly(
    shade,
    on
      ? gradient(u, v - 122, u, v - 96, ['#ffe2a4', '#fff6cf', '#ffd98a'])
      : gradient(u - 17, 0, u + 17, 0, ['#f2dcbc', '#d8b795']),
    ink,
  );
  oval(u, v - 97, 16, 4, on ? '#fffbe0' : '#a98573', ink);
  line([u - 11, v - 120], [u - 16, v - 101], '#fff8e2');
  oval(u, v - 122, 12, 3, on ? '#ffe9b0' : '#ead2b0', ink);
  rect(u - 1, v - 127, 3, 4, gold);
  line([u + 8, v - 95], [u + 8, v - 86], gold);
  dot([u + 7, v - 86], gold, 3);
  if (!on) return;
  clip(silhouette, () => {
    glow(u, v - 108, 62, '#ff9e42', 0.62 * strength);
    glow(u, v - 88, 34, '#ffc65c', 0.5 * strength, 0.6);
  });
}

// ---- Only on the far side

const wallZ = (z) => floor.d - z;
export function cabinet() {
  const z0 = wallZ(places.cabinet.z + 45),
    z1 = wallZ(places.cabinet.z - 45);
  face(P(1, 0, z1 + 5), P(1, 0, z0 - 1), 135, shadow);
  tile(26, 0, z0, 13, 94, shadow);
  const f = (z, h) => P(27, h, z);
  box(0, 0, z0, 27, 134, 90, ['#eda565', '#5d2f38', '#91443b', '#ffcd81']);
  // Open shelves: a dark inside, then boards, then what stands on them
  face(f(z1 - 4, 36), f(z0 + 4, 36), 95, '#4a2636', ink);
  for (const h of [36, 66, 96])
    face(P(27, h, z1 - 4), P(27, h, z0 + 4), 3, '#e79857', '#6b3540');
  for (const side of [0, 1]) {
    const z = z1 - 4 - side * 41;
    face(f(z, 4), f(z - 40, 4), 28, '#8f4639', ink);
    face(f(z - 3, 7), f(z - 37, 7), 22, '#5d2f38');
    display(...f(z - 4, 28), 32, 20, -0.5, () => cane(32, 20));
    oval(...f(side ? z - 3 : z - 37, 19), 1, 1, gold, ink);
  }
  const spines = [
    '#3b6f9c',
    '#b84f42',
    '#e8b356',
    '#5b9468',
    '#7f6bab',
    '#d9774a',
    '#4f97a3',
  ];
  for (let i = 0; i < 11; i++) {
    const h = 17 + ((i * 7) % 7),
      z = z1 - 7 - i * 5;
    face(f(z, 39), f(z - 5, 39), h, spines[i % 7], ink);
    for (const v of [42, 36 + h]) line(f(z - 2, v), f(z - 3, v), gold);
  }
  poly(
    [f(z1 - 63, 39), f(z1 - 67, 39), f(z1 - 72, 58), f(z1 - 68, 59)],
    spines[2],
    ink,
  );
  for (const i of [0, 1])
    face(
      f(z1 - 72, 39 + i * 5),
      f(z1 - 84, 39 + i * 5),
      5,
      spines[i * 3 + 1],
      ink,
    );
  const shells = ['#6b6488', '#b8554d', '#5b9468', '#e8b356', '#4a83b3'];
  for (let i = 0; i < 9; i++) {
    const z = z1 - 7 - i * 6;
    face(f(z, 69), f(z - 5, 69), 16, shells[i % 5], ink);
    face(f(z - 1, 73), f(z - 4, 73), 8, i % 2 ? '#ffe4b4' : '#8be0d8');
  }
  face(f(z1 - 65, 69), f(z1 - 80, 69), 20, '#e6dcee', ink);
  face(f(z1 - 68, 78), f(z1 - 77, 78), 8, '#5c8c66', ink);
  line(f(z1 - 68, 74), f(z1 - 71, 74), ink, 2);
  dot(f(z1 - 76, 74), '#c94f6a', 2);
  for (const [i, color] of ['#7d76cc', '#d9634b', '#5b9c60'].entries()) {
    const z = z1 - 8 - i * 11;
    face(f(z, 99), f(z - 8, 99), 13, color, ink);
    face(f(z - 2, 103), f(z - 6, 103), 6, '#ffe4b4');
  }
  shelves[3].items.forEach(({ draw }, i) => {
    const z = z1 - 42 - i * 14;
    face(f(z + 1, 99), f(z - 12, 99), 3, '#85403a', ink);
    const [x, y] = f(z, 121);
    face(f(z + 1, 101), f(z - 12, 101), 21, ink);
    clip([f(z, 102), f(z - 11, 102), f(z - 11, 121), f(z, 121)], () =>
      small(draw, x, y),
    );
  });
  box(3, 134, z0 + 8, 20, 6, 34, ['#5fa9b3', '#3f7f8c', '#2f5f70', '#9ee0e0']);
  box(4, 140, z0 + 10, 18, 5, 29, ['#ffb16a', '#d9823f', '#a65a38', '#ffd49a']);
  box(4, 134, z0 + 56, 18, 7, 24, ['#b9709a', '#8d4a6d', '#6b3757', '#e3a3c4']);
  for (const h of [4, 34]) line(f(z1 - 1, h), f(z0 + 1, h), '#ffcd8155');
}
// Shrink the close-up artwork onto a standing card.
function small(draw, x, y) {
  display(x, y, cardWidth, cardHeight, -0.5, draw, 1 / 6.2);
}

/** A bench by the door with shoes and slippers below, and pegs above for an
 * umbrella, keys and a cap. The laptop bag on top is an object of its own. */
export function entry() {
  const z = wallZ(bench);
  const honey = ['#de9a5e', '#a8623f', '#8a4a38', '#ffc57f'];
  face(P(1, 0, z + 25), P(1, 0, z - 21), 30, shadow);
  tile(3, 0, z - 23, 28, 50, shadow);
  for (const v of [-22, 19]) box(3, 0, z + v, 3, 22, 3, darkwood);
  box(3, 5, z - 21, 20, 2, 42, honey);
  // Shoes nearest the cabinet, then slippers
  for (const v of [9, 1]) {
    box(8, 7, z + v, 13, 2, 6, ['#fff5e2', '#e9dcc8', '#d8c5ab']);
    box(6, 9, z + v, 9, 5, 6, ['#5b80b3', '#35507d', '#2b3f66']);
    line(P(15, 10, z + v + 5), P(20, 10, z + v + 5), '#fffdf2', 2);
  }
  for (const v of [-9, -17]) {
    box(8, 7, z + v, 13, 2, 6, ['#58a09a', '#3f7a78', '#2f6165']);
    path(
      [P(12, 9, z + v), P(17, 11, z + v + 3), P(12, 9, z + v + 6)],
      '#fff0cf',
    );
  }
  for (const v of [-22, 19]) box(21, 0, z + v, 3, 22, 3, darkwood);
  box(2, 22, z - 23, 22, 4, 46, honey);
  for (const u of [9, 17])
    line(P(u, 26, z - 22), P(u, 26, z + 22), '#8a4a3880');
  tile(6, 26, z - 20, 17, 38, '#4a233a55');

  const f = (v, h) => P(5, h, z + v);
  face(P(1, 99, z + 8), P(1, 99, z - 24), 5, shadow);
  box(0, 102, z - 24, 3, 5, 32, honey);
  for (const v of [2, -8, -18]) dot(f(v, 105), gold, 2);
  // A cap, a bunch of keys and a rolled umbrella
  const [a, b] = f(1, 99);
  oval(a, b - 1, 7, 6, '#4f8462', ink);
  oval(a - 2, b - 3, 3, 2, '#74a277');
  poly(
    [
      [a - 7, b + 3],
      [a + 6, b - 1],
      [a + 8, b + 4],
      [a, b + 8],
      [a - 6, b + 7],
    ],
    '#2f5a41',
    ink,
  );
  const [k, l] = f(-8, 104);
  path(
    [
      [k, l],
      [k - 2, l + 11],
      [k + 1, l + 13],
      [k + 1, l],
    ],
    '#c9563f',
  );
  rect(k - 2, l + 13, 3, 5, ink);
  rect(k - 1, l + 13, 1, 4, gold);
  rect(k + 1, l + 13, 2, 5, '#e0a94b');
  const [u, v] = f(-18, 104);
  path(
    [
      [u + 3, v + 2],
      [u + 2, v - 1],
      [u, v],
      [u, v + 11],
    ],
    '#85403a',
    2,
  );
  poly(
    [
      [u - 4, v + 12],
      [u + 4, v + 11],
      [u + 1, v + 45],
      [u - 1, v + 45],
    ],
    '#e0a94b',
    ink,
  );
  line([u + 1, v + 13], [u, v + 42], '#b67d2f');
  line([u - 2, v + 14], [u - 1, v + 38], '#ffd68c');
  line([u - 3, v + 20], [u + 3, v + 19], '#85403a', 2);
  line([u, v + 46], [u, v + 49], ink);
}

/** @param {OfficeState} state */
export function door(state, now) {
  const { z } = places.door;
  const near = wallZ(z - 30),
    far = wallZ(z + 30);
  const { angle, sway } = doorPose(state, now);
  const f = (v, h) => P(1, h, v);
  face(f(near + 8, 0), f(far - 6, 0), 150, shadow);
  face(f(near + 6, 0), f(far - 6, 0), 147, '#7f3c3a', ink);
  face(f(near + 7, 145), f(far - 7, 145), 5, '#eda565', ink);
  line(f(near + 5, 1), f(near + 5, 143), '#de8251');
  face(
    f(near, 0),
    f(far, 0),
    138,
    gradient(...f(z, 138), ...f(z, 0), ['#5b3148', '#b8654c', '#ffc77b']),
    ink,
  );
  // The leaf turns on its far edge, so the hallway shows on the near side.
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (u, h) => P(3 + u * s, h, far + u * c);
  const panel = (u, h, w, t, color, edge) =>
    poly([at(u, h), at(u + w, h), at(u + w, h + t), at(u, h + t)], color, edge);
  if (angle > 0.02)
    poly(
      [P(2, 0, near), P(3 + 60 * s, 0, far + 60 * c), P(30, 0, near + 16)],
      '#ffcf7a40',
    );
  panel(0, 0, 60, 137, '#4f9490', ink);
  line(at(58, 2), at(58, 135), '#8cc9ba', 2);
  for (const [h, t] of [
    [9, 46],
    [67, 62],
  ])
    for (const u of [6, 34]) {
      panel(u, h, 20, t, '#3b7a7b', '#2f6469');
      panel(u + 3, h + 3, 14, t - 6, '#74b3a6');
    }
  oval(...at(54, 62), 3, 3, gold, ink);
  dot(add(at(54, 62), -1, -1), '#fff4c0');
  jacket(at(27, 123), s, sway);
}
// A dark grey denim work jacket on a wooden hanger
function jacket([x, y], open, sway) {
  // Follow the slope of the door, and lean around the hook as it swings.
  const slope = -0.5 - open * 0.9;
  const wide = 1 - open * 0.9;
  const at = (u, v) => {
    const a = u * Math.cos(sway) + v * Math.sin(sway),
      b = v * Math.cos(sway) - u * Math.sin(sway);
    return [x + 4 + a * wide, y + 3 + b + a * slope * wide];
  };
  const shape = (points, color, edge = ink) =>
    poly(
      points.map((p) => at(...p)),
      color,
      edge,
    );
  rect(x, y - 1, 5, 3, gold);
  path([at(0, -2), at(2, 0), at(0, 3), at(0, 6)], '#e9dcc8', 2);
  path([at(-15, 13), at(0, 5), at(15, 13)], '#eda565', 3);
  const [denim, slate, pale] = ['#454956', '#2a2c37', '#9a9da8'];
  for (const s of [-1, 1]) {
    shape(
      [
        [s * 11, 9],
        [s * 17, 12],
        [s * 23, 46],
        [s * 15, 48],
      ],
      s > 0 ? '#373a46' : '#3f434f',
    );
    shape(
      [
        [s * 15, 45],
        [s * 23, 43],
        [s * 24, 49],
        [s * 15, 51],
      ],
      slate,
    );
  }
  shape(
    [
      [-13, 9],
      [-4, 6],
      [4, 6],
      [13, 9],
      [14, 53],
      [-14, 53],
    ],
    denim,
  );
  // Buttoned placket, waistband and the seam across the chest
  line(at(-1, 14), at(-1, 52), slate);
  line(at(2, 14), at(2, 52), slate);
  for (const s of [-1, 1]) line(at(s * 4, 18), at(s * 12, 18), pale);
  line(at(-13, 49), at(13, 49), slate);
  for (const s of [-1, 1]) {
    // Chest pocket under a flap, and a slanted hand pocket below
    shape(
      [
        [s * 4, 21],
        [s * 11, 21],
        [s * 11, 32],
        [s * 4, 32],
      ],
      '#545865',
      slate,
    );
    shape(
      [
        [s * 4, 21],
        [s * 11, 21],
        [s * 11, 24],
        [s * 7.5, 26],
        [s * 4, 24],
      ],
      '#373a46',
      slate,
    );
    line(at(s * 5, 45), at(s * 9, 37), pale);
    shape(
      [
        [0, 13],
        [s * 4, 4],
        [s * 12, 9],
        [s * 7, 18],
      ],
      '#343743',
    );
  }
  for (let v = 19; v < 50; v += 7) dot(at(0, v), '#e0a45c');
  for (const s of [-1, 1]) dot(at(s * 7.5, 24), '#e0a45c');
}

/** Morning and evening light never reach the far side, so only its lamps glow. */
export function farShadows() {
  tile(68, 0, 0, 158, 70, '#471d3940');
  tile(0, 0, 128, 44, 150, '#471d3940');
  for (const x of [225, 50])
    tile(
      x,
      0,
      x > 99 ? 139 : 282,
      x > 99 ? 75 : 175,
      x > 99 ? 200 : 58,
      '#40183638',
    );
}

// ---- The desk and TV unit from behind

export function deskBack() {
  for (const z of [15, 186]) block(true, 63, 0, z, 7, 53, 7, darkwood);
  block(true, 11, 4, 156, 54, 47, 39, darkwood);
  for (const z of [15, 186]) block(true, 7, 0, z, 7, 53, 7, darkwood);
  block(true, 7, 32, 20, 5, 19, 166, darkwood);
  block(true, 5, 50, 11, 70, 6, 190, wood);
  // The same grain as from the front, and shade under what stands on it
  const top = (x, z) => P(floor.w - x, 56, floor.d - z);
  for (let i = 0; i < 34; i++) {
    const x = 9 + ((i * 37) % 64),
      z = 14 + ((i * 53) % 160);
    const color = i % 2 ? '#a54a3936' : '#ffdc948c';
    line(top(x, z), top(x, z + 6 + ((i * 29) % 18)), color);
  }
  for (const [x, z, w, d] of [
    [24, 65, 14, 40],
    [24, 152, 14, 78],
    [36, 134, 22, 24],
  ])
    tile(floor.w - x, 56, floor.d - z, w, d, '#431c3c4a');
  tile(floor.w - 72, 56, floor.d - 138, 36, 88, '#41384f', '#84515b');
}
/** @param {OfficeState} state */
export function deskTop(state) {
  block(true, 45, 56, 79, 18, 2, 49, metal);
  block(true, 19, 56, 155, 22, 2, 34, metal);
  block(true, 16, 58, 155, 3, 23, 34, metal);
  block(true, 15, 56, 112, 17, 8, 18, [
    '#e4dfdf',
    '#bebdce',
    '#9693a4',
    '#fff6e8',
  ]);
  block(true, 20, 56, 71, 13, 6, 20, metal);
  if (state.time === 'morning') {
    const [x, y] = point(true, 49, 57, 44);
    rect(x - 7, y - 12, 14, 12, ink);
    rect(x - 6, y - 12, 12, 11, '#ffeab0');
    oval(x, y - 12, 6, 3, state.empty ? '#cf9572' : '#612c2b', '#fffac9');
  }
  // The headset stand
  const [x, y] = point(true, 36, 57, 22);
  oval(x + 1, y + 1, 11, 5, '#79323f61');
  oval(x, y, 9, 4, '#91443b', ink);
  oval(x, y - 1, 8, 3, '#b76040');
  rect(x - 2, y - 28, 5, 27, ink);
  rect(x - 1, y - 28, 3, 27, '#b76040');
  rect(x - 1, y - 28, 1, 27, '#ffcd81');
  const band = (from, to) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = Math.PI * (from + ((to - from) * i) / 19);
      return [x + 10 * Math.cos(a), y - 18 + 12 * Math.sin(a)];
    });
  path(band(1, 2), ink, 5);
  path(
    band(1, 2).map((p) => add(p, 1, 1)),
    '#352c44',
    3,
  );
  path(
    band(1.28, 1.72).map((p) => add(p, 1, 1)),
    '#8b7088',
  );
  for (const u of [-10, 11]) {
    oval(x + u, y - 14, 4, 7, '#4b3f59', ink);
    oval(x + u - 1, y - 15, 2, 4, '#66587a');
    rect(x + u - 1, y - 16, 2, 3, gold);
  }
}
/** @param {OfficeState} state */
export function screenBack(state, side) {
  const [z, w, y, h] = side ? [27, 36, 58, 70] : [76, 72, 81, 43];
  if (!side) {
    block(true, 7, 56, 80, 9, 34, 8, metal);
    if (state.lights)
      glow(...point(true, 26, 126, 112), 40, '#ffb347', 0.45, 0.6);
    block(true, 18, 124, 84, 8, 5, 56, metal);
  }
  block(true, 13, y, z - 2, 6, h, w + 4, metal);
  const back = (v, k) => P(floor.w - 13, y + k, floor.d - z - v);
  const panel = (v, k, wide, tall, color, edge) =>
    face(back(v, k), back(v - wide, k), tall, color, edge);
  // An inset back in two pieces, with a seam where they meet
  const low = Math.round(h * 0.34);
  panel(w + 1, 3, w + 1, h - 6, '#2d2740');
  panel(w + 1, 3, w + 1, low, '#282239');
  line(back(w + 1, low + 3), back(0, low + 3), '#1b1729');
  line(back(w + 1, low + 4), back(0, low + 4), '#4b4259');
  // The plate of the arm, vents and ports
  const [m, q] = [w / 2, Math.round(h * 0.52)];
  panel(m + 7, q - 7, 14, 14, '#383047', ink);
  for (const u of [-4, 4])
    for (const v of [-4, 4]) dot(back(m + u, q + v), '#8f8092');
  for (let i = 0; i < 5; i++)
    if (h - 6 - i * 2 > q + 8)
      line(back(m + 10, h - 6 - i * 2), back(m - 10, h - 6 - i * 2), '#1b1729');
  for (let i = 0; i < 3; i++)
    dot(back(m - 10 - i * 4, 9), i ? '#17131f' : '#58a9b4', 2);
}
export function mediaBack() {
  for (const x of [90, 230])
    for (const z of [12, 37]) block(true, x, 0, z, 9, 7, 8, darkwood);
  block(true, 84, 5, 5, 163, 28, 46, darkwood);
  // Recessed panels, two cable holes and a cable on its way to the outlet
  const f = (u, v) => P(floor.w - 247 + u, v, floor.d - 5);
  for (const u of [6, 59, 112]) {
    face(f(u, 8), f(u + 45, 8), 21, '#6b3337', '#4a2636');
    line(f(u + 1, 28), f(u + 44, 28), '#9a4d44');
  }
  for (const u of [55, 108]) oval(...f(u, 18), 3, 3, '#2e2034', ink);
  line(f(55, 17), f(56, 2), '#241f35', 2);
  block(true, 82, 32, 3, 167, 5, 50, wood);
  const top = (x, z) => P(floor.w - x, 37, floor.d - z);
  for (let i = 0; i < 26; i++) {
    const x = 88 + ((i * 47) % 140),
      z = 6 + ((i * 31) % 42);
    const color = i % 2 ? '#ffeeb23d' : '#93394533';
    line(top(x, z), top(x + 5 + ((i * 7) % 12), z), color);
  }
  tile(floor.w - 240, 37, floor.d - 21, 96, 9, '#6c314366');
  for (const x of [131, 236]) block(true, x, 37, 13, 10, 20, 12, metal);
  block(true, 90, 37, 25, 40, 20, 6, metal);
}
/** @param {OfficeState} state */
export function tvBack(state) {
  for (const x of [155, 221]) block(true, x - 3, 37, 14, 6, 6, 12, metal);
  if (state.channel !== 'off')
    glow(...point(true, 192, 66, 34), 62, '#8f7bff', 0.3, 0.8);
  block(true, 144, 43, 13, 96, 55, 5, metal);
  const f = (u, v) => P(floor.w - 240 + u, 43 + v, floor.d - 13);
  face(f(3, 3), f(93, 3), 49, '#322b46');
  face(f(3, 3), f(93, 3), 18, '#2b253d');
  line(f(3, 21), f(93, 21), '#1b1729');
  line(f(3, 22), f(93, 22), '#4b4259');
  for (const [u, v] of [
    [7, 6],
    [88, 6],
    [7, 48],
    [88, 48],
  ])
    dot(f(u, v), '#8f8092');
  face(f(24, 8), f(72, 8), 24, '#2a2438', ink);
  for (let u = 28; u < 70; u += 4) line(f(u, 11), f(u, 28), '#4b4259');
  star(...f(48, 40), '#6d6280', 1);
}
