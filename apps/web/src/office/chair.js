import {
  P,
  rect,
  line,
  path,
  poly,
  box,
  oval,
  ink,
  metal,
  rand,
} from './pixel';

export const seat = P(141, 0, 115);
const turn = 2 * Math.PI;
const durations = { nudge: 460, spin: 1140, flight: 4000 };

export function chairPose(motion, now) {
  const p = Math.min(
    1,
    Math.max(0, (now - motion.start) / durations[motion.kind]),
  );
  const angle = motion.angle;
  if (motion.kind === 'nudge') {
    return {
      angle: 0,
      lift: 0,
      offset: Math.round(6 * Math.sin(turn * p) * (1 - p)),
    };
  }
  if (motion.kind === 'spin') {
    return { angle: turn * (1 - (1 - p) ** 2), lift: 0, offset: 0 };
  }
  // The swivel coasts while airborne, then loses speed as the casters land.
  const rise = Math.min(1, p * 4);
  const fall = Math.max(0, (p - 0.72) / 0.24);
  const height = 114 * (1 - (1 - rise) ** 2 - Math.min(1, fall) ** 2);
  const bounce = p > 0.96 ? 4 * Math.sin(((p - 0.96) * Math.PI) / 0.04) : 0;
  return {
    angle: angle + (10 * turn - angle) * (p + 0.8 * p * p * (1 - p)),
    lift: Math.round(
      height + (5 * Math.sin(6 * Math.PI * p) * height) / 114 + bounce,
    ),
    offset: 0,
  };
}

export function beginMotion(previous, kind) {
  const start = performance.now();
  const angle = previous ? chairPose(previous, start).angle : 0;
  return { kind, start, angle, duration: durations[kind] };
}

export function chair(ctx, image, pose = { angle: 0, lift: 0, offset: 0 }) {
  const { angle, lift, offset } = pose;
  const [x, y] = seat;
  const radius = 48 - Math.round(lift / 6);
  oval(
    x,
    y + 2,
    radius,
    Math.round(radius * 0.42),
    lift > 30 ? '#4919343b' : '#49193466',
  );
  ctx.save();
  ctx.translate(offset, -lift);
  base();
  const front = Math.cos(angle) >= 0;
  if (front) backrest(angle);
  cushion();
  const near = Math.sin(angle) > 0 ? 1 : -1;
  armrest(-near, angle);
  if (image.naturalWidth) plush(ctx, image, angle);
  if (!front) backrest(angle);
  armrest(near, angle);
  ctx.restore();
}

function base() {
  const [x, y] = seat;

  for (let i = 0; i < 5; i++) {
    let a = i * 1.256 + 0.3,
      u = Math.round(x + Math.cos(a) * 35),
      v = Math.round(y + Math.sin(a) * 16);
    oval(u, v, 5, 4, '#272035', ink);
    oval(u + 2, v, 3, 3, '#645468', ink);
    line([x, y - 9], [u, v - 4], ink, 6);
    line([x, y - 9], [u, v - 4], '#514352', 4);
    line([x, y - 10], [u, v - 5], '#867080', 2);
  }
  box(136, 7, 110, 10, 26, 10, metal);
  oval(x, y - 14, 9, 4, '#514356', ink);
}

function backrest(angle) {
  const [x, y] = seat;
  const cosine = Math.cos(angle),
    sine = Math.sin(angle);
  // Project the backrest around the central post, behind the cushion at rest.
  const t = (u, v) => [
    x + u * cosine - 18 * sine,
    y - v + ((u + 8) * sine + 18 * (1 - cosine)) / 2,
  ];
  const shape = (arr, c, s = ink) =>
    poly(
      arr.map((p) => t(...p)),
      c,
      s,
    );
  // back, mesh and headrest
  shape(
    [
      [-31, 53],
      [-38, 85],
      [-34, 92],
      [-23, 96],
      [11, 99],
      [19, 96],
      [23, 88],
      [18, 56],
      [14, 40],
      [-21, 37],
    ],
    '#30293d',
  );
  shape(
    [
      [-26, 48],
      [-33, 86],
      [-29, 91],
      [10, 95],
      [17, 91],
      [14, 57],
      [10, 46],
    ],
    '#665061',
  );
  for (let i = 0; i < 650; i++)
    rect(...t(rand() * 39 - 26, rand() * 35 + 55), 1, 1, '#261e376e');
  path([t(-31, 76), t(-33, 88), t(-29, 92), t(7, 96)], '#a37a7f', 2);
  shape(
    [
      [-29, 95],
      [-31, 105],
      [-27, 111],
      [1, 114],
      [8, 111],
      [11, 101],
      [7, 97],
      [-22, 93],
    ],
    '#46384c',
  );
  shape(
    [
      [-26, 99],
      [-27, 106],
      [-24, 110],
      [3, 112],
      [8, 109],
      [9, 103],
      [5, 100],
    ],
    '#6b5568',
  );
  line(t(-25, 109), t(2, 112), '#9a7b8a', 2);
  if (cosine < 0) {
    line(t(-9, 45), t(-9, 89), ink, 6);
    line(t(-8, 45), t(-8, 89), '#887082', 3);
    return;
  }
  // quilted cushion
  shape(
    [
      [-24, 47],
      [-28, 51],
      [-26, 64],
      [-30, 75],
      [-24, 79],
      [-13, 77],
      [8, 80],
      [15, 82],
      [18, 77],
      [16, 62],
      [20, 52],
      [17, 46],
      [-4, 43],
    ],
    '#c44f45',
  );
  shape(
    [
      [-22, 49],
      [-25, 57],
      [-24, 68],
      [-27, 74],
      [-24, 77],
      [-13, 75],
      [11, 79],
      [15, 79],
      [13, 62],
      [17, 52],
      [-2, 46],
    ],
    '#fe9866',
    '#e77552',
  );
  path([t(-24, 74), t(-11, 72), t(13, 77)], '#ffcd83', 2);
  for (let i = -19; i < 12; i += 8)
    for (let j = 54; j < 72; j += 7)
      rect(...t(i + (j % 2) * 3, j), 2, 2, '#ffc075');
}

function cushion() {
  const [x, y] = seat;
  const t = (u, v) => [x + u, y - v];
  const shape = (points, color) =>
    poly(
      points.map((p) => t(...p)),
      color,
      ink,
    );
  shape(
    [
      [-31, 44],
      [6, 54],
      [36, 45],
      [33, 33],
      [20, 26],
      [-10, 25],
      [-29, 30],
    ],
    '#292236',
  );
  oval(x + 2, y - 40, 34, 12, '#735364', ink);
  oval(x + 4, y - 42, 33, 11, '#a5736d');
  line(t(-19, 34), t(0, 31), '#df8c76');
}

function armrest(side, angle) {
  const [x, y] = seat;
  const u = side * 31 * Math.cos(angle);
  const v = 37 - side * (2 + 14 * Math.sin(angle));
  const t = (dx, dy) => [x + dx, y - dy];
  line(t(u, v), t(u, v + 18), ink, 5);
  line(t(u + 1, v), t(u + 1, v + 16), '#746072', 2);
  oval(...t(u, v + 17), 8, 4, '#392e46', ink);
  oval(...t(u, v + 19), 8, 3, '#61516a', ink);
  line(t(u - 5, v + 21), t(u + 3, v + 21), '#928094');
}

function plush(ctx, image, angle) {
  const x = Math.round(seat[0] + 4 * Math.cos(angle) + 8 * Math.sin(angle));
  const y = Math.round(seat[1] - 44 + 4 * Math.cos(angle));
  oval(x - 3, y - 1, 19, 5, '#71304099');
  ctx.drawImage(image, x - 24, y - 43, 48, 48);
}
