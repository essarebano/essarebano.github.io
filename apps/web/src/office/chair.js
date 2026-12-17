import {
  P,
  rect,
  gradient,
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
      angle: 0.25 * Math.sin(turn * p) * (1 - p),
      lift: 0,
      offset: Math.round(6 * Math.sin(turn * p) * (1 - p)),
    };
  }
  if (motion.kind === 'spin') {
    const ease = 1 - (1 - p) ** 2;
    return { angle: angle + (turn - angle) * ease, lift: 0, offset: 0 };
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
  oval(x + 3, y + 3, radius + 5, Math.round(radius * 0.46), '#39183242');
  oval(
    x,
    y + 2,
    radius,
    Math.round(radius * 0.42),
    lift > 30 ? '#42133735' : '#4213376e',
  );
  ctx.save();
  ctx.translate(offset, -lift);
  base();

  // Rotate every part above the post in the same local coordinate system.
  // Positive depth is towards the front edge of the cushion.
  const yaw = angle + 0.32;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (u, depth, h) => [
    x + u * c + depth * s,
    y - h + (depth * c - u * s) / 2,
  ];
  const near = s > 0 ? -1 : 1;
  if (c >= 0) backrest(at, c);
  armrest(at, -near);
  cushion(at);
  if (image.naturalWidth) plush(ctx, image, at, s);
  if (c < 0) backrest(at, c);
  armrest(at, near);
  ctx.restore();
}

function base() {
  const [x, y] = seat;

  for (let i = 0; i < 5; i++) {
    let a = i * 1.256 + 0.3,
      u = Math.round(x + Math.cos(a) * 35),
      v = Math.round(y + Math.sin(a) * 16);
    oval(u, v + 4, 7, 3, '#29172e75');
    oval(u, v, 5, 4, '#272035', ink);
    oval(u + 2, v, 3, 3, '#645468', ink);
    line([x, y - 9], [u, v - 4], ink, 6);
    line([x, y - 9], [u, v - 4], '#514352', 4);
    line([x, y - 10], [u, v - 5], '#867080', 2);
  }
  box(136, 7, 110, 10, 26, 10, metal);
  oval(x, y - 14, 9, 4, '#514356', ink);
}

// Draw the thickness between paired outlines, including in profile.
function paddedPanel(points, front, back, fill, edge) {
  const rim = points.map(([u, v]) => front(u, v));
  const rear = points.map(([u, v]) => back(u, v));
  poly(rear, edge, ink);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    poly([rear[i], rim[i], rim[j], rear[j]], edge);
    line(rear[i], rear[j], ink);
  }
  poly(rim, fill, ink);
}

function backrest(at, cosine) {
  const front = cosine >= 0;
  const side = front ? 1 : -1;
  const surface = (d) => (u, h) => at(u, -18 - (h - 33) * 0.1 + d, h);
  const t = surface(3 * side);
  const shell = [
    [-19, 33],
    [-25, 41],
    [-30, 76],
    [-28, 83],
    [-22, 87],
    [22, 87],
    [28, 83],
    [30, 76],
    [25, 41],
    [19, 33],
  ];
  paddedPanel(shell, t, surface(-4 * side), '#342b46', '#19192e');
  const shape = (points, color, stroke) =>
    poly(
      points.map(([u, h]) => t(u, h)),
      color,
      stroke,
    );
  shape(
    [
      [-17, 38],
      [-22, 44],
      [-26, 76],
      [-23, 82],
      [23, 82],
      [26, 76],
      [22, 44],
      [17, 38],
    ],
    '#63516a',
    ink,
  );
  if (Math.abs(cosine) > 0.12) {
    for (let i = 0; i < 480; i++)
      rect(...t(rand() * 42 - 21, rand() * 32 + 47), 1, 1, '#211c3569');
  }
  path([t(-27, 73), t(-25, 81), t(-21, 84), t(21, 84)], '#a88a94', 2);
  paddedPanel(
    [
      [-15, 86],
      [-19, 90],
      [-19, 99],
      [-15, 103],
      [15, 103],
      [19, 99],
      [19, 90],
      [15, 86],
    ],
    surface(5 * side),
    surface(-5 * side),
    '#493954',
    '#252037',
  );
  shape(
    [
      [-14, 89],
      [-16, 92],
      [-16, 99],
      [-12, 101],
      [13, 101],
      [16, 98],
      [16, 92],
      [13, 89],
    ],
    '#725d72',
  );
  line(t(-12, 100), t(12, 100), '#ab8d96', 2);
  if (!front) {
    // Rigid Y-shaped brace on the rear shell.
    for (const u of [-19, 19]) {
      const brace = [t(0, 36), t(0, 57), t(u, 72)];
      path(brace, ink, 6);
      path(brace, '#897389', 3);
      line(t(0, 57), t(u, 72), '#b89a9e');
    }
    oval(...t(1, 57), 3, 3, '#51405b', ink);
    return;
  }
  const pillow = [
    [-20, 36],
    [-24, 42],
    [-22, 55],
    [-25, 67],
    [-21, 71],
    [-5, 69],
    [20, 71],
    [24, 67],
    [22, 55],
    [24, 41],
    [20, 36],
    [0, 38],
  ];
  paddedPanel(pillow, surface(8), t, '#ed7955', '#aa4143');
  const seam = surface(8);
  path(
    [seam(-22, 64), seam(-20, 69), seam(-5, 67), seam(19, 69)],
    '#ffc381',
    2,
  );
  if (cosine > 0.2)
    for (let i = -18; i <= 18; i += 8)
      for (let j = 43; j < 66; j += 7)
        rect(...seam(i + (j % 2) * 3, j), 2, 2, '#ffc075');
}

function cushion(at) {
  const pad = [
    [-31, -11],
    [-25, -19],
    [24, -19],
    [31, -12],
    [31, 13],
    [25, 21],
    [16, 23],
    [-16, 23],
    [-25, 21],
    [-31, 13],
  ];
  const level = (h) => (u, d) => at(u, d, h);
  const top = level(43);
  paddedPanel(pad, level(37), level(31), '#57405a', '#281f37');
  paddedPanel(
    pad,
    top,
    level(36),
    gradient(...at(0, -19, 43), ...at(0, 23, 43), ['#724963', '#ba7770']),
    '#63445b',
  );
  for (let i = 0; i < pad.length; i++) {
    const a = top(...pad[i]),
      b = top(...pad[(i + 1) % pad.length]);
    if (a[0] > b[0]) line(a, b, '#e89a77');
  }
}

function armrest(at, side) {
  const u = side * 31;
  const post = [at(u * 0.8, 2, 34), at(u, 2, 37), at(u, 2, 54)];
  path(post, ink, 5);
  path(post, '#8d7581', 2);
  const outline = [
    [-5, -7],
    [-3, -10],
    [3, -10],
    [5, -7],
    [5, 8],
    [3, 11],
    [-3, 11],
    [-5, 8],
  ];
  const level = (h) => (dx, d) => at(u + dx, d + 2, h);
  paddedPanel(outline, level(57), level(53), '#67556d', '#392e46');
  line(at(u - 3, -4, 57), at(u - 3, 9, 57), '#a38a98');
}

function plush(ctx, image, at, sine) {
  // Carry the existing sprite on the seat and turn its profile with the chair.
  const [x, y] = at(0, 9, 44).map(Math.round);
  oval(x, y, 19, 5, '#532239aa');
  ctx.save();
  ctx.translate(x, y);
  if (sine < 0) ctx.scale(-1, 1);
  ctx.drawImage(image, -24, -43, 48, 48);
  ctx.restore();
}
