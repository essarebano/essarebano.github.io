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
} from './pixel.js';
import { anchor, cell, columns, restYaw, touchdown } from './hamster/mood.js';

export const seat = P(141, 0, 115);
const turn = 2 * Math.PI;
const durations = { nudge: 760, spin: 1500, flight: 4000 };
export const launch = 330;
const coasting = 160;
const hover = 114;

const clamp = (n) => Math.min(1, Math.max(0, n));
const ease = (n) => {
  const t = clamp(n);
  return t * t * t * (t * (6 * t - 15) + 10);
};
// A single smooth swell, used to wind up and to overshoot without a jolt.
const swell = (t, from, to) =>
  Math.sin(Math.PI * clamp((t - from) / (to - from))) ** 2;
const wobble = (t, period, decay) =>
  t < 0 ? 0 : Math.sin((turn * t) / period) * Math.exp(-t / decay);

function height(t) {
  if (t < launch || t >= touchdown + 190) return 0;
  // Two small hops of the gas spring once the casters touch the carpet.
  if (t >= touchdown) return 5 * swell(t, touchdown, touchdown + 190);
  const up = clamp((t - launch) / 1050);
  const rise = 1 - (1 - up * up * (3 - 2 * up)) ** 2;
  const drop = clamp((t - 2850) / (touchdown - 2850)) ** 2;
  return (hover + 4 * Math.sin((t - launch) / 210) * rise) * rise * (1 - drop);
}

/** Turn, height, slide and seat compression of the chair at a moment. */
export function chairPose(motion, now) {
  const { kind, duration } = motion;
  const t = Math.min(duration, Math.max(0, now - motion.start));
  // Fractional timestamps can round to just short of the end.
  if (duration - t < 0.01) return { angle: 0, lift: 0, offset: 0, sink: 0 };
  // Speed left from the previous push bleeds off instead of stopping dead.
  const glide = motion.speed * coasting * (1 - Math.exp(-t / coasting));
  const start = motion.angle + motion.speed * coasting;
  const travel = (part) =>
    motion.angle + glide + (motion.target - start) * part;
  const slide = motion.offset * Math.exp(-t / 70),
    spring = motion.sink * Math.exp(-t / 70);
  const settle = 1 - (t / duration) ** 3;
  if (kind === 'nudge') {
    const sway = wobble(t, 430, 210) * settle;
    return {
      angle: travel(ease(t / 600)) + 0.34 * sway,
      lift: 0,
      offset: slide + 8 * sway,
      sink: spring + 1.5 * swell(t, 0, 260),
    };
  }
  if (kind === 'spin')
    return {
      // Lean back, whip round, run slightly past and rock into place.
      angle:
        travel(ease((t - 90) / 1010)) -
        0.24 * swell(t, 0, 300) +
        0.2 * swell(t, 890, 1250) -
        0.07 * swell(t, 1170, 1490),
      lift: 0,
      offset: slide,
      sink: spring + 2 * swell(t, 0, 320),
    };
  return {
    angle:
      travel(ease((t - launch) / (touchdown - launch - 60))) +
      0.13 * swell(t, touchdown - 160, touchdown + 160) -
      0.06 * swell(t, touchdown + 80, duration),
    lift: height(t),
    offset: slide + (t < launch ? Math.sin(t / 9) * clamp(t / launch) : 0),
    // The seat squats before launch and soaks up the landing.
    sink:
      spring +
      6 * ease(t / 240) * (1 - ease((t - launch) / 130)) +
      8 * wobble(t - touchdown, 330, 130) * settle,
  };
}

export function beginMotion(previous, kind) {
  const start = performance.now();
  let angle = 0,
    speed = 0,
    offset = 0,
    sink = 0;
  if (previous && start < previous.start + previous.duration) {
    const now = chairPose(previous, start),
      before = chairPose(previous, start - 8);
    angle = now.angle - turn * Math.round(now.angle / turn);
    speed = (now.angle - before.angle) / 8;
    offset = now.offset;
    sink = now.sink;
  }
  // Always finish facing the room, and never by turning back on a fast spin.
  const ahead = (angle + speed * coasting) / turn;
  const turns = {
    nudge: speed > 0.004 ? Math.ceil(ahead - 0.1) : Math.round(ahead),
    spin: Math.ceil(ahead + 0.6),
    flight: Math.ceil(ahead + 3.6),
  }[kind];
  return {
    kind,
    start,
    angle,
    speed,
    offset,
    sink,
    target: turns * turn,
    duration: durations[kind],
  };
}

const still = { angle: 0, lift: 0, offset: 0, sink: 0 };
/** Draw the chair, with one cell of the hamster's sprite sheet on the cushion
 * unless he is away. */
export function chair(ctx, sheet, frame, hop = 0, pose = still) {
  const { angle, sink } = pose;
  const lift = Math.round(pose.lift),
    offset = Math.round(pose.offset);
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
  const yaw = angle + restYaw;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  /** @returns {import('./pixel').Spot} */
  const at = (u, depth, h) => [
    x + u * c + depth * s,
    y - h + sink + (depth * c - u * s) / 2,
  ];
  const near = s > 0 ? -1 : 1;
  if (c >= 0) backrest(at, c);
  armrest(at, -near);
  cushion(at);
  if (sheet.naturalWidth && frame !== undefined)
    plush(ctx, sheet, frame, hop, at);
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

// Replace each corner with a short curve.
function round(points, r) {
  return points.flatMap(([x, y], i) => {
    const toward = ([u, v]) => {
      const n = Math.hypot(u - x, v - y);
      const k = Math.min(r, n / 2) / n;
      return [x + (u - x) * k, y + (v - y) * k];
    };
    const [a, b] = toward(points.at(i - 1));
    const [c, d] = toward(points[(i + 1) % points.length]);
    return [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const p = (1 - t) ** 2,
        q = 2 * t * (1 - t),
        w = t * t;
      return [p * a + q * x + w * c, p * b + q * y + w * d];
    });
  });
}
const padOutline = round(
  [
    [-32, -20],
    [32, -20],
    [32, 23],
    [-32, 23],
  ],
  11,
);
const shellOutline = round(
  [
    [-19, 32],
    [-31, 88],
    [31, 88],
    [19, 32],
  ],
  12,
);
const meshOutline = round(
  [
    [-16, 37],
    [-26, 83],
    [26, 83],
    [16, 37],
  ],
  9,
);
const headOutline = round(
  [
    [-20, 85],
    [-20, 104],
    [20, 104],
    [20, 85],
  ],
  8,
);
const headPad = round(
  [
    [-16, 88],
    [-16, 101],
    [16, 101],
    [16, 88],
  ],
  5,
);
const pillowOutline = round(
  [
    [-23, 35],
    [-25, 71],
    [25, 71],
    [23, 35],
  ],
  11,
);
const armOutline = round(
  [
    [-5, -10],
    [5, -10],
    [5, 11],
    [-5, 11],
  ],
  5,
);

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
  paddedPanel(shellOutline, t, surface(-4 * side), '#342b46', '#19192e');
  const shape = (points, color, stroke) =>
    poly(
      points.map(([u, h]) => t(u, h)),
      color,
      stroke,
    );
  shape(meshOutline, '#63516a', ink);
  // Upright ribs keep their place in the weave as the chair turns.
  if (Math.abs(cosine) > 0.2)
    for (let u = -20; u <= 20; u += 4)
      line(t(u * 0.86, 50), t(u, 80), '#4d3d57');
  path([t(-28, 77), t(-25, 83), t(-20, 86), t(20, 86)], '#a88a94', 2);
  paddedPanel(
    headOutline,
    surface(5 * side),
    surface(-5 * side),
    '#493954',
    '#252037',
  );
  shape(headPad, '#725d72');
  line(t(-11, 100), t(11, 100), '#ab8d96', 2);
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
  paddedPanel(pillowOutline, surface(8), t, '#ed7955', '#aa4143');
  const seam = surface(8);
  path(
    [seam(-23, 62), seam(-20, 68), seam(-14, 69), seam(18, 69)],
    '#ffc381',
    2,
  );
  if (cosine > 0.2)
    for (let i = -18; i <= 18; i += 8)
      for (let j = 43; j < 66; j += 7)
        rect(...seam(i + (j % 2) * 3, j), 2, 2, '#ffc075');
}

/** @param {(u: number, depth: number, h: number) => import('./pixel').Spot} at */
function cushion(at) {
  const pad = padOutline;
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
  const level = (h) => (dx, d) => at(u + dx, d + 2, h);
  paddedPanel(armOutline, level(57), level(53), '#67556d', '#392e46');
  line(at(u - 3, -4, 57), at(u - 3, 9, 57), '#a38a98');
}

function plush(ctx, sheet, frame, hop, at) {
  const [x, y] = at(0, 4, 43).map(Math.round);
  oval(x, y, 18 - Math.round(hop / 2), 7, '#532239aa');
  ctx.drawImage(
    sheet,
    (frame % columns) * cell,
    Math.floor(frame / columns) * cell,
    cell,
    cell,
    x - anchor[0],
    y - anchor[1] - Math.round(hop),
    cell,
    cell,
  );
}
