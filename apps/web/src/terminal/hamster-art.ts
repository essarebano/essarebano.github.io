import type { Mood } from './dialogue.ts';
import { canvas, type Run } from './canvas.ts';
import { beat, type Duel } from './hands-art.ts';

// Hammy drawn in text from ears to feet, with a body that moves. Every feature
// is a number, so one expression can melt into the next. He matches the hamster
// in the office: cheeks as wide as his hips, a small face, a brown, black and
// white coat and a manager's badge. Each mood borrows a habit of real hamsters.

export type Role =
  | 'brown'
  | 'black'
  | 'white'
  | 'pink'
  | 'fold'
  | 'whisker'
  | 'strap'
  | 'title'
  | 'eye'
  | 'pupil'
  | 'rim'
  | 'lip'
  | 'nose'
  | 'teeth'
  | 'shine'
  | 'mouth'
  | 'tongue'
  | 'seed'
  | 'husk'
  | 'spark'
  | 'sleep'
  | 'air';

export const width = 62;
export const height = 27;

const { abs, cos, exp, floor, hypot, max, min, PI, round, sin, sqrt } = Math;

/** Lengths are in rows. Positive y points down. */
export interface Pose {
  bob: number;
  tilt: number;
  squash: number;
  /** How far each ear leans out, and how tall it stands. */
  left: number;
  right: number;
  perk: number;
  /** 0 is shut and 1 is wide, for the left and right eye. */
  lids: number;
  wink: number;
  /** The curve of a shut eye. Positive smiles, negative rests. */
  arc: number;
  gazeX: number;
  gazeY: number;
  mouth: number;
  smile: number;
  /** Brows from raised at -1 to a full scowl at 1. */
  brow: number;
  whiskers: number;
  /** Cheek pouches, from flat to full. */
  puff: number;
  /** Which foot is off the ground, from his right at -1 to his left at 1. */
  stomp: number;
  /** Marks where a foot lands. */
  thump: number;
  /** Small paws, from dangling at 0 to thrown up at 1. */
  paws: number;
  /** Raises his left paw a little more, or lowers it below zero. */
  uneven: number;
  /** Both paws on his face at 1, and where they are from nose to ears. */
  wash: number;
  scrub: number;
  /** A sunflower seed held to his mouth. */
  seed: number;
  /** Stretches him upright on his hind legs. */
  rear: number;
  /** Moves his nose while he sniffs. */
  sniff: number;
  snooze: number;
  wonder: number;
  /** One paw held out to play, from tucked in to stretched, and its throw. */
  reach: number;
  lift: number;
  paper: number;
  scissors: number;
}
const rest: Pose = {
  bob: 0,
  tilt: 0,
  squash: 0,
  left: 0,
  right: 0,
  perk: 0,
  lids: 1,
  wink: 0,
  arc: -1,
  gazeX: 0,
  gazeY: 0,
  mouth: 0,
  smile: -0.7,
  brow: 0.8,
  whiskers: 0,
  puff: 0,
  stomp: 0,
  thump: 0,
  paws: 0,
  uneven: 0,
  wash: 0,
  scrub: 0,
  seed: 0,
  rear: 0,
  sniff: 0,
  snooze: 0,
  wonder: 0,
  reach: 0,
  lift: 0,
  paper: 0,
  scissors: 0,
};

/** A blink every few seconds, sometimes twice. */
function blink(t: number) {
  const beat = t % 5200;
  return [1500, 3900, 4180].some((at) => beat >= at && beat < at + 130) ? 0 : 1;
}
// Holds each glance for a moment, then moves to the next one.
function glance(t: number, stops: number[], hold: number) {
  const step = t / hold;
  const [from, to] = [floor(step), floor(step) + 1].map(
    (i) => stops[i % stops.length],
  );
  return from + (to - from) * min(1, max(0, (step % 1) * 6 - 5));
}
const twitch = (t: number, at: number, every: number) => {
  const beat = (t + every - at) % every;
  return beat < 320 ? sin((beat / 320) * PI * 3) : 0;
};

/** What he does in a mood after some milliseconds of it. */
export function pose(mood: Mood, t: number): Pose {
  const breath = sin((t / 3600) * 2 * PI);
  // Hamsters sniff in quick bursts.
  const sniff = t % 1700 < 900 ? sin((t / 130) * PI) : 0;
  // An impatient foot is never still for long.
  const tapping = t % 3000 > 1500;
  // Ears back, cheeks out and teeth chattering: he wants some space.
  const chatter = t % 6000 > 4700 ? abs(sin((t / 110) * PI)) : 0;
  const grumpy: Pose = {
    ...rest,
    squash: breath * 0.015,
    bob: -breath * 0.1,
    lids: blink(t) * 0.82,
    gazeX: glance(t, [0, 0, -0.7, 0, 0.7], 1900),
    left: 0.06 + twitch(t, 2600, 7400) * 0.2,
    right: 0.06,
    perk: -0.4,
    whiskers: breath * 0.1 + chatter * 0.12,
    puff: 0.35 + (chatter && 0.4),
    mouth: chatter * 0.45,
    sniff: sniff * 0.6,
    stomp: tapping ? 0.7 * abs(sin((t / 250) * PI)) : 0,
  };
  switch (mood) {
    case 'energetic': {
      // Little leaps on the spot, with paws running as if on a wheel.
      const step = sin((t / 340) * PI);
      const run = sin((t / 170) * PI);
      return {
        ...grumpy,
        bob: -abs(step) * 1.3,
        squash: 0.04 - abs(step) * 0.06,
        tilt: step * 0.05,
        stomp: step,
        paws: 0.45,
        uneven: run,
        perk: 0.6,
        lids: blink(t),
        brow: 0.35,
        mouth: 0.4,
        puff: 0.1,
        whiskers: 0.25 * sin(t / 90),
      };
    }
    case 'sleepy': {
      // One long yawn and stretch, then he nods off and catches himself.
      const nod = (t % 7600) / 7600;
      const yawn = nod < 0.3 ? sin((nod / 0.3) * PI) ** 2 : 0;
      const doze = max(0, (nod - 0.3) / 0.7);
      const sink = doze < 0.85 ? doze / 0.85 : exp(-(doze - 0.85) * 26);
      return {
        ...rest,
        bob: sink * 0.4,
        tilt: sink * 0.09,
        rear: yawn * 0.7,
        squash: 0.03 + breath * 0.03,
        left: 0.2 + sink * 0.12,
        right: 0.2 + sink * 0.12,
        perk: -1,
        lids: yawn ? 0 : doze < 0.2 ? 0.42 - doze : doze > 0.87 ? 0.6 : 0,
        smile: -0.4,
        brow: 0.4 - yawn,
        mouth: yawn * 1.3,
        paws: yawn * 0.75,
        whiskers: -0.3 + yawn * 0.5,
        snooze: yawn > 0.1 ? 0 : 1,
      };
    }
    case 'cozy': {
      // A relaxed hamster washes. He rubs his cheeks, then behind his ears.
      const cycle = (t % 5200) / 5200;
      const busy = min(1, max(0, 6 * min(cycle, 0.72 - cycle)));
      const sway = sin((t / 2600) * 2 * PI);
      return {
        ...grumpy,
        tilt: sway * 0.05,
        left: 0.12 + 0.12 * busy,
        right: 0.12 + 0.12 * busy,
        perk: -0.5,
        lids: 0,
        arc: 1,
        brow: 0.15,
        puff: 0.45 + 0.2 * breath,
        mouth: 0,
        smile: 1,
        stomp: 0,
        wash: busy,
        scrub: 0.5 - 0.5 * cos((t / 420) * 2 * PI),
        uneven: busy * 0.6 * sin((t / 140) * 2 * PI),
      };
    }
    case 'curious':
      // Up on his hind legs, one paw lifted, sniffing the air.
      return {
        ...grumpy,
        rear: 1,
        tilt: -0.06 + 0.03 * sin(t / 800),
        left: 0,
        right: -0.06 + twitch(t, 900, 2600) * 0.14,
        perk: 0.9,
        lids: blink(t),
        wink: 0.2,
        brow: -0.2,
        gazeX: glance(t, [0.8, 0.8, -0.8, 0.2], 1100),
        gazeY: -0.35,
        mouth: 0.14,
        smile: -0.2,
        puff: 0,
        paws: 0.12,
        uneven: 0.9,
        sniff: sin((t / 130) * PI),
        whiskers: 0.22 * sin((t / 130) * PI),
        wonder: 1,
        stomp: 0,
      };
    case 'delighted': {
      // He nibbles a seed into his cheek pouches, then celebrates with hops.
      const phase = t % 4800;
      const eating = phase < 2900;
      const hop = eating ? 0 : abs(sin(((phase - 2900) / 475) * PI));
      const full = eating ? phase / 2900 : 1 - (phase - 2900) / 1900;
      return {
        ...grumpy,
        bob: -hop * 1.3,
        squash: 0.05 * hop,
        left: 0.1 * hop,
        right: 0.1 * hop,
        perk: 0.4 + 0.5 * hop,
        lids: eating ? blink(t) : 0,
        arc: 1,
        brow: -0.7,
        gazeY: eating ? 0.6 : 0,
        smile: 1,
        mouth: eating ? 0.2 + 0.3 * abs(sin((t / 120) * PI)) : 0.85,
        whiskers: 0.35 * sin(t / 90),
        puff: 0.2 + full,
        seed: eating ? 1 : 0,
        paws: hop,
        thump: !eating && hop < 0.35 ? 1 : 0,
        stomp: 0,
      };
    }
    default:
      return grumpy;
  }
}

/** Hammy playing rock paper scissors. While he counts, his whole body
 * bounces and the throw stays hidden. Then he shows a paw and reacts. */
export function duelPose(
  duel: Duel,
  counting: boolean,
  mood: Mood,
  t: number,
): Pose {
  const hop = abs(sin((t / beat) * PI));
  const ready: Pose = {
    ...pose('grumpy', t),
    reach: 1,
    gazeX: -0.8,
    gazeY: 0.3,
  };
  if (counting)
    return {
      ...ready,
      bob: -hop * 1.2,
      squash: 0.05 - hop * 0.08,
      perk: 0.3 + hop * 0.5,
      lift: hop * 1.6,
      lids: 1,
      mouth: 0.4,
      whiskers: 0.3 * sin(t / 90),
    };
  if (!duel.mine) return ready;
  const paw = {
    reach: 1,
    lift: 0.6,
    paper: Number(duel.mine === 'paper'),
    scissors: Number(duel.mine === 'scissors'),
  };
  // A moment to look at both throws before he knows who won.
  if (t < 450) return { ...ready, ...paw, lids: 1, mouth: 0.2 };
  const since = t - 450;
  if (duel.won === null) {
    // Being copied is outrageous, so he fills his cheeks and stamps.
    const step = sin((since / 220) * PI);
    return {
      ...ready,
      ...paw,
      puff: 1,
      brow: 1,
      lids: 0.8,
      stomp: step,
      tilt: step * 0.03,
      thump: abs(step) < 0.35 ? 1 : 0,
    };
  }
  // He skips the snack and goes straight to the victory hops.
  if (!duel.won) return { ...pose('delighted', 2900 + (since % 1900)), ...paw };
  // A short sulk, then he is almost a good sport about it.
  if (since > 2200) return { ...pose(mood, since), ...paw, wash: 0, seed: 0 };
  return {
    ...ready,
    ...paw,
    lift: -0.6,
    bob: 0.4,
    tilt: 0.05 * sin(since / 260),
    left: 0.34,
    right: 0.34,
    perk: -0.9,
    lids: 0.55,
    gazeX: 0.2,
    gazeY: 0.8,
    smile: -1.2,
    whiskers: -0.4,
    puff: 0.7,
    stomp: 0,
  };
}

/** The most expressive moment of each mood, for a face that holds still. */
export const telling: Record<Mood, number> = {
  grumpy: 300,
  energetic: 170,
  sleepy: 5000,
  cozy: 1050,
  curious: 520,
  delighted: 1960,
};

/** Moves from one face towards another. */
export function blend(from: Pose, to: Pose, amount: number): Pose {
  const k = min(1, max(0, amount));
  if (k === 1) return to;
  const smooth = k * k * (3 - 2 * k);
  const mixed = { ...to };
  for (const key of Object.keys(to) as (keyof Pose)[])
    mixed[key] = from[key] + (to[key] - from[key]) * smooth;
  return mixed;
}

/** How wide the mouth opens for the letter being spoken. */
export function lips(spoken: string) {
  const letter = spoken.at(-1)?.toLowerCase() ?? '';
  return /[aeiouy]/.test(letter) ? 1 : /[a-z]/.test(letter) ? 0.45 : 0;
}

interface Spot {
  role: Role;
  /** Brightness from 0 to 1, or null for a solid shape. */
  light: number | null;
}
const solid = (role: Role): Spot => ({ role, light: null });
/** Light on a ball, from above and to the left. */
function ball(role: Role, x: number, y: number, lift = 0): Spot {
  const z = sqrt(max(0, 1 - x * x - y * y));
  return { role, light: 0.42 + lift - x * 0.2 - y * 0.34 + z * 0.3 };
}
const onLine = (
  [x, y]: number[],
  [ax, ay]: number[],
  [bx, by]: number[],
  thick: number,
) => {
  const [dx, dy] = [bx - ax, by - ay];
  const k = min(
    1,
    max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
  );
  return hypot(x - ax - dx * k, y - ay - dy * k) < thick;
};
/** The coat has one brown eye patch and one black. The rest is white. */
function coat(x: number, y: number): 'brown' | 'black' | 'white' {
  const inside = (cx: number, cy: number, rx: number, ry: number) => {
    const [u, v] = [(x - cx) / rx, (y - cy) / ry];
    return hypot(u, v) < 1 + 0.07 * sin(3 * Math.atan2(v, u) + cx);
  };
  if (inside(5.3, -7.2, 4, 4.5)) return 'black';
  if (inside(-5.5, -7.2, 4.4, 4.8) || inside(12, 7.4, 3.6, 3.8)) return 'brown';
  return 'white';
}

/** A small face: bead eyes set wide, a big pink nose and very little mouth. */
function face(p: Pose, x: number, y: number): Spot | null {
  if (hypot(x / 1.25, (y - 0.35 - p.sniff * 0.35) / 0.8) < 1)
    return solid('nose');
  // Mouth
  const my = 1.9;
  if (p.mouth > 0.12) {
    const ry = 0.55 + p.mouth * 1.1;
    const dx = x / (0.9 + p.mouth * 0.8);
    const dy = (y - my - ry * 0.55) / ry;
    if (dx * dx + dy * dy < 1) {
      // Two front teeth, because he is a rodent and proud of it
      if (p.mouth > 0.35 && dy < -0.1 && abs(x) < 0.7) return solid('teeth');
      return solid(dy > 0.25 && p.mouth > 0.4 ? 'tongue' : 'mouth');
    }
  } else if (abs(x) < 1.8) {
    // One small curve, which turns down in a sulk
    const curve =
      my + 0.4 + p.smile * (0.5 - (x / 1.8) ** 2) * (p.smile < 0 ? 1.4 : 1);
    if (abs(y - curve) < 0.42) return solid('lip');
  }
  for (const side of [-1, 1]) {
    // His left eye sits on black fur, so it needs lighter lines.
    const [dark, line] =
      side < 0 ? (['eye', 'eye'] as const) : (['pupil', 'rim'] as const);
    const dx = x - side * 4.6;
    const size = 1 + (side > 0 ? p.wink : -p.wink * 0.5);
    const open = p.lids;
    const dy = y + 2.4;
    // Brows slope towards the nose.
    const slope = -0.36 * p.brow * side;
    const lifted = min(0, p.brow) * 0.8;
    if (abs(dx) < 1.6 && abs(dy + 2.7 * size - lifted - slope * dx) < 0.4)
      return solid(line);
    if (open > 0.3) {
      const [ex, ey] = [dx / (1.2 * size), dy / (1.45 * size * min(1, open))];
      const away = hypot(ex, ey);
      if (away < 1) {
        const [gx, gy] = [dx - p.gazeX * 0.4, dy - p.gazeY * 0.45];
        if (hypot(gx + 0.3, gy + 0.45) < 0.55 * size) return solid('shine');
        return solid(dark);
      }
      if (side > 0 && away < 1.42) return solid('rim');
    } else if (abs(dx) < 1.5) {
      const bend = (dx / 1.5) ** 2 - 0.5;
      if (abs(dy - 0.2 - bend * p.arc * 1.4) < 0.42) return solid(line);
    }
  }
  return null;
}

/** A small paw with three fingers that hang down or point up. */
function paw(x: number, y: number, up: number): Spot | null {
  for (const finger of [-0.95, 0, 0.95])
    if (hypot((x - finger) / 0.42, (y - (up ? -1.35 : 1.35)) / 0.85) < 1)
      return { role: 'pink', light: 0.86 };
  const [u, v] = [x / 1.5, y / 1.15];
  return u * u + v * v < 1 ? ball('pink', u, v, 0.12) : null;
}

function throwing(p: Pose, x: number, y: number): Spot | null {
  const [hx, hy] = [-4 - p.reach * 5.1, 5.6 - p.lift - p.reach * 0.6];
  const claws = [
    ...[-2.1, -0.75, 0.75, 2.1].map((dy) => [2.7 * p.paper, dy * p.paper]),
    ...[-1.9, 1.5].map((dy) => [4 * p.scissors, dy * p.scissors]),
  ];
  const at = [x, y];
  for (const [out, dy] of claws)
    if (
      out > 0.4 &&
      onLine(at, [hx - 0.6, hy + dy * 0.45], [hx - out - 0.6, hy + dy], 0.52)
    )
      return { role: 'pink', light: 0.8 - dy * 0.05 };
  const size = 1.5 + p.reach * 0.5;
  const [px, py] = [(x - hx) / size, (y - hy) / (size * 0.92)];
  if (px * px + py * py < 1) return ball('pink', px, py, 0.15);
  if (onLine(at, [-9.6, 4], [hx + 1, hy], 1.15))
    return { role: 'white', light: 0.62 - (y - hy) * 0.18 };
  return null;
}

function look(p: Pose, sx: number, sy: number): Spot | null {
  // Soles point at you from either side of his belly.
  for (const side of [-1, 1]) {
    const lift = max(0, side * p.stomp) * 1.5 + max(0, -p.bob) * 0.9;
    const [fx, fy] = [sx - side * 7.4, sy - 10.7 + lift];
    for (const toe of [-1.5, 0, 1.5])
      if (
        hypot(
          (fx - side * 0.5 - toe) / 0.62,
          (fy + 1.75 - abs(toe) / 4) / 0.8,
        ) < 1
      )
        return { role: 'pink', light: 0.92 };
    const [u, v] = [fx / 2.5, fy / 1.75];
    if (u * u + v * v < 1) return ball('pink', u, v, 0.1);
  }
  // Lean around the hips, then breathe.
  const [ox, oy] = [sx, sy - 11 - p.bob];
  const [s, c] = [sin(-p.tilt), cos(-p.tilt)];
  const x = (ox * c - oy * s) / (1 + p.squash - 0.07 * p.rear);
  const y = (ox * s + oy * c) / (1 - p.squash + 0.05 * p.rear) + 11;

  // The paw he plays with, held out towards the visitor's hand
  if (p.reach > 0.05) {
    const spot = throwing(p, x, y);
    if (spot) return spot;
  }
  // A sunflower seed, held up to his teeth
  if (p.seed > 0.5) {
    const [u, v] = [x / (0.55 + y * 0.22), (y - 1.1) / 1.5];
    if (abs(v) < 1 && abs(u) < 1) return solid(abs(u) < 0.4 ? 'husk' : 'seed');
  }
  // Short arms with paws that dangle under his cheeks
  for (const side of p.reach > 0.05 ? [1] : [-1, 1]) {
    const turn = p.uneven * side;
    const home = [side * (7.6 + 5.2 * p.paws), 3.6 - 6 * p.paws - turn * 1.4];
    const face = [
      side * (3.4 + 3.2 * p.scrub),
      -0.6 - 5.4 * p.scrub - turn * 0.7,
    ];
    const snack = [side * 2.1, 1.9];
    const [hx, hy] = home.map((n, i) => {
      const held = n + (snack[i] - n) * p.seed;
      return held + (face[i] - held) * p.wash;
    });
    const up = Number(p.wash > 0.4 || p.seed > 0.5 || p.paws > 0.3);
    const spot = paw(x - hx, y - hy, up);
    if (spot) return spot;
    if (onLine([x, y], [side * 9.8, 2.2], [hx, hy], 1.35))
      return { role: 'white', light: 0.72 - (y - hy) * 0.06 };
  }
  if (abs(x) < 7.5 && y > -11 && y < 4) {
    const feature = face(p, x / 0.86, (y + 4) / 0.86);
    if (feature) return feature;
  }
  // Two plain whiskers on each side
  for (const side of [-1, 1])
    for (const [from, slope] of [
      [-3.4, -0.12],
      [-1.9, 0.14],
    ]) {
      const tilt = slope - p.whiskers;
      if (onLine([x, y], [side * 11, from], [side * 15, from + 4 * tilt], 0.2))
        return solid('whisker');
    }

  // His head and cheeks make one wide ball that rests on a wider belly.
  const cheeks = 1 + 0.12 * min(1.2, p.puff) * exp(-(((y + 1.6) / 2.8) ** 2));
  const [bx, by] = [x / (10.9 * cheeks), (y + 3.9) / 7.6];
  const head = bx * bx + by * by;
  if (head < 1) return ball(coat(x, y), bx, by, 0.1);
  // The lanyard hangs out from under his chin.
  if (y > 2 && y < 6.2 && abs(y - 6 + abs(x) * 0.42) < 0.42)
    return solid('strap');
  const [ux, uy] = [x / 12.3, (y - 4) / 8.5];
  if (ux * ux + uy * uy < 1) {
    // A soft fold under each cheek
    if (head < 1.1 && abs(x) > 4.4 && y > -1) return solid('fold');
    return ball(coat(x, y), ux, uy, 0.12);
  }
  // The short black tail
  const [tx, ty] = [(x + 11.8) / 2.2, (y - 8.4 + p.stomp * 0.5) / 1.3];
  if (tx * tx + ty * ty < 1) return ball('black', tx, ty, 0.1);
  // A thin gap keeps the ears apart from fur of the same color.
  if (head < 1.13) return null;
  // Small ears sit wide on his head. They fold when he is sleepy or cross.
  for (const side of [-1, 1]) {
    const lean = 0.82 + (side < 0 ? p.left : p.right);
    const [ex, ey] = [
      x - side * sin(lean) * 11.9,
      y + 3.9 + cos(lean) * (8.7 + p.perk * 0.5),
    ];
    const tall = 1 + 0.2 * p.perk;
    const away = hypot(ex, ey / tall);
    if (away < 1.35) return ball('pink', ex / 2, ey / 2, 0.12);
    if (away < 2.5)
      return ball(side < 0 ? 'brown' : 'black', ex / 3, ey / 3, 0.1);
  }
  return null;
}

const shades = ':-=+*#%@';

export function hamster(p: Pose, time = 0): Run<Role>[][] {
  const art = canvas<Role>(width, height, 'air', false);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5 - width / 2) / 2;
      const [top, bottom] = [0.25, 0.75].map((half) =>
        look(p, x, row + half - 14),
      );
      // Solid shapes use half blocks, so a small face keeps its detail.
      const upper = top?.light === null ? top.role : null;
      const lower = bottom?.light === null ? bottom.role : null;
      if (upper || lower) {
        // Highlights, teeth and tongues sit on a dark shape, which fills the other half.
        const low =
          !upper ||
          ['shine', 'tongue', 'teeth', 'rim', 'husk'].includes(lower ?? '');
        art.put(
          column,
          row,
          upper === lower ? '█' : low ? '▄' : '▀',
          low ? lower! : upper,
        );
        continue;
      }
      const spot = top ?? bottom;
      if (!spot) continue;
      const shade = floor(spot.light! * shades.length);
      art.put(
        column,
        row,
        shades[min(shades.length - 1, max(0, shade))],
        spot.role,
      );
    }
  // The badge on his belly gives his job away.
  const left = round(width / 2 + 4 * sin(p.tilt)) - 3;
  [' TECH ', ' MGR. '].forEach((line, row) =>
    [...line].forEach((glyph, i) =>
      art.put(left + i, round(20 + p.bob) + row, glyph, 'title'),
    ),
  );
  if (p.thump > 0.5)
    for (const side of [-1, 1])
      ['\\', '—', '/'].forEach((glyph, i) =>
        art.put(
          round(width / 2 + side * (17 + (i % 2) * 2)) - Number(side < 0),
          height - 4 + i,
          side > 0 ? '/—\\'[i] : glyph,
          'spark',
          true,
        ),
      );
  if (p.snooze > 0.5)
    for (let i = 0; i < 3; i++) {
      const rise = ((time / 3400 + i / 3) % 1) * 9;
      art.put(
        round(width / 2 + 15 + rise * 1.2 + sin(rise) * 1.2),
        round(10 - rise),
        rise > 4 ? 'Z' : 'z',
        'sleep',
        true,
      );
    }
  if (p.wonder > 0.5) {
    const y = sin(time / 300) > 0 ? 0 : 1;
    ['▄▀▀▄', '  ▄▀', '  ▀ ', '  ▄ '].forEach((line, i) =>
      [...line].forEach((glyph, j) => {
        if (glyph !== ' ') art.put(width - 7 + j, y + i, glyph, 'spark', true);
      }),
    );
  }
  return art.runs();
}
