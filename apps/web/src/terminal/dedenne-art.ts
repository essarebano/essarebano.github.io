import type { Mood } from './dialogue.ts';
import { canvas, type Run } from './canvas.ts';
import { beat, type Duel } from './hands-art.ts';

// Dedenne drawn in text, with a face that moves. Every feature is a number, so
// one expression can melt into the next. The shapes match the plush in the
// office: a round orange body, cream ears, red cheeks and antenna whiskers.

export type Role =
  | 'fur'
  | 'cream'
  | 'cheek'
  | 'coal'
  | 'eye'
  | 'shine'
  | 'mouth'
  | 'tongue'
  | 'spark'
  | 'sleep'
  | 'air';

export const width = 62;
export const height = 25;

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
  whiskers: number;
  glow: number;
  sparks: number;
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
  smile: 1,
  whiskers: 0,
  glow: 0,
  sparks: 0,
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

/** The face for a mood after some milliseconds of it. */
export function pose(mood: Mood, t: number): Pose {
  const breath = sin((t / 3600) * 2 * PI);
  const calm: Pose = {
    ...rest,
    squash: breath * 0.02,
    bob: -breath * 0.12,
    lids: blink(t),
    gazeX: glance(t, [0, 0, -0.7, 0, 0.7], 1900),
    left: twitch(t, 2600, 7400) * 0.12,
    whiskers: breath * 0.12,
  };
  switch (mood) {
    case 'bright': {
      const hop = abs(sin((t / 900) * PI));
      return {
        ...calm,
        bob: -hop * 0.5,
        perk: 0.5 + hop * 0.3,
        mouth: 0.45,
        whiskers: 0.3 + 0.15 * sin(t / 210),
        glow: 0.25,
      };
    }
    case 'sleepy': {
      // The head sinks, then catches itself and starts again.
      const nod = (t % 5600) / 5600;
      const sink = nod < 0.82 ? nod / 0.82 : exp(-(nod - 0.82) * 26);
      return {
        ...rest,
        bob: sink * 1.1,
        tilt: sink * 0.13,
        squash: breath * 0.03,
        left: 0.28 + sink * 0.12,
        right: 0.28 + sink * 0.12,
        perk: -0.7,
        lids: nod < 0.3 ? 0.42 - nod : nod > 0.84 && nod < 0.96 ? 0.7 : 0,
        smile: 0.4,
        mouth: nod > 0.45 && nod < 0.7 ? 0.25 : 0,
        whiskers: -0.35,
        snooze: 1,
      };
    }
    case 'cozy': {
      const sway = sin((t / 2600) * 2 * PI);
      return {
        ...calm,
        tilt: sway * 0.09,
        left: 0.12 + sway * 0.05,
        right: 0.12 - sway * 0.05,
        lids: 0,
        arc: 1,
        glow: 0.6 + 0.25 * breath,
        smile: 1.25,
      };
    }
    case 'curious':
      return {
        ...calm,
        tilt: -0.12 + 0.03 * sin(t / 800),
        left: 0.16,
        right: -0.12 + twitch(t, 900, 2600) * 0.14,
        perk: 0.55,
        wink: 0.34,
        gazeX: glance(t, [0.8, 0.8, -0.8, 0.2], 1100),
        gazeY: -0.35,
        mouth: 0.16,
        smile: 0.2,
        whiskers: 0.25 * sin(t / 160),
        wonder: 1,
      };
    case 'delighted': {
      const hop = abs(sin((t / 520) * PI));
      return {
        ...calm,
        bob: -hop * 0.95,
        squash: 0.05 - hop * 0.07,
        left: 0.2 * hop,
        right: 0.2 * hop,
        perk: 0.4 + 0.5 * hop,
        // Opens its eyes now and then to check that you are laughing too.
        lids: t % 4200 > 3300 ? 1 : 0,
        arc: 1,
        mouth: 0.85,
        whiskers: 0.45 * sin(t / 90),
        glow: 0.6,
        sparks: 1,
      };
    }
    default:
      return calm;
  }
}

/** Dedenne playing rock paper scissors. While it counts, its whole body bounces
 * and the throw stays hidden. Then it shows its paw and reacts. */
export function duelPose(
  duel: Duel,
  counting: boolean,
  mood: Mood,
  t: number,
): Pose {
  const hop = abs(sin((t / beat) * PI));
  const ready: Pose = { ...pose('calm', t), reach: 1, gazeX: -0.8, gazeY: 0.3 };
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
  // A moment to look at both throws before it knows who won.
  if (t < 450) return { ...ready, ...paw, lids: 1, mouth: 0.2 };
  const since = t - 450;
  if (duel.won === null) {
    // The same idea at the same time makes static jump off its cheeks.
    const curious = pose('curious', since);
    return { ...curious, ...paw, wonder: 0, sparks: 1, glow: 0.7, lids: 1 };
  }
  if (!duel.won) return { ...pose('delighted', since), ...paw };
  // A short pout, then it is a good sport about it.
  if (since > 2200) return { ...pose(mood, since), ...paw };
  return {
    ...ready,
    ...paw,
    lift: -0.6,
    bob: 0.7,
    tilt: 0.05 * sin(since / 260),
    left: 0.34,
    right: 0.34,
    perk: -0.9,
    lids: 0.55,
    gazeX: 0.2,
    gazeY: 0.8,
    smile: -0.9,
    whiskers: -0.5,
    glow: 0.4,
  };
}

/** The most expressive moment of each mood, for a face that holds still. */
export const telling: Record<Mood, number> = {
  calm: 300,
  bright: 450,
  sleepy: 4000,
  cozy: 700,
  curious: 500,
  delighted: 260,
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

function face(p: Pose, x: number, y: number): Spot | null {
  // Mouth
  const my = 2.9;
  if (p.mouth > 0.12) {
    const ry = 0.55 + p.mouth * 1.35;
    const dx = x / (0.95 + p.mouth * 0.75);
    const dy = (y - my - ry * 0.55) / ry;
    if (dx * dx + dy * dy < 1)
      return solid(dy > 0.25 && p.mouth > 0.4 ? 'tongue' : 'mouth');
  } else if (abs(x) < 1.7) {
    // Two small curves that meet under the nose.
    const curve = my + 0.75 * p.smile * sin((abs(x) / 1.7) * PI) - 0.1;
    if (abs(y - curve) < 0.36) return solid('eye');
  }
  if (hypot(x / 0.6, (y - 1.75) / 0.36) < 1) return solid('eye');
  // Eyes
  for (const side of [-1, 1]) {
    const dx = x - side * 3.5;
    const size = 1 + (side > 0 ? p.wink : -p.wink * 0.5);
    const open = p.lids;
    const dy = y + 0.3;
    if (open > 0.3) {
      const [ex, ey] = [dx / (1.4 * size), dy / (1.95 * size * min(1, open))];
      if (ex * ex + ey * ey < 1) {
        const [gx, gy] = [dx - p.gazeX * 0.55, dy - p.gazeY * 0.6];
        if (hypot(gx + 0.45, gy + 0.75) < 0.62 * size) return solid('shine');
        return solid('eye');
      }
    } else if (abs(dx) < 1.8) {
      const bend = (dx / 1.8) ** 2 - 0.5;
      if (abs(dy - 0.2 - bend * p.arc * 1.6) < 0.45) return solid('eye');
    }
  }
  return null;
}

function throwing(p: Pose, x: number, y: number): Spot | null {
  const [hx, hy] = [-2.7 - p.reach * 8, 8.4 - p.lift - p.reach * 0.6];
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
      return { role: 'cream', light: 0.8 - dy * 0.05 };
  const size = 1.5 + p.reach * 0.5;
  const [px, py] = [(x - hx) / size, (y - hy) / (size * 0.92)];
  if (px * px + py * py < 1) return ball('cream', px, py, 0.15);
  if (onLine(at, [-5.5, 8.2], [hx + 1, hy], 1.15))
    return { role: 'fur', light: 0.55 - (y - hy) * 0.18 };
  return null;
}

function look(p: Pose, sx: number, sy: number): Spot | null {
  // Lean around the hips, then breathe.
  const [ox, oy] = [sx, sy - 9 - p.bob];
  const [s, c] = [sin(-p.tilt), cos(-p.tilt)];
  const x = (ox * c - oy * s) / (1 + p.squash);
  const y = (ox * s + oy * c) / (1 - p.squash) + 9;

  if (abs(x) < 6 && y > -3 && y < 7) {
    const feature = face(p, x, y);
    if (feature) return feature;
  }
  for (const side of [-1, 1]) {
    // Cheeks, each with an antenna for a whisker
    const [cx, cy] = [x - side * 6.1, y - 2.7];
    const away = hypot(cx, cy);
    if (away > 8) continue;
    if (away < 1.75 + p.glow * 0.25) return solid('cheek');
    const sway = -0.25 - p.whiskers * side * side;
    const at = (d: number) => [side * d, d * sway];
    const from = [cx, cy];
    if (
      onLine(from, at(1.7), at(7), 0.27) ||
      [3.7, 5.3].some((d) => {
        const [ax, ay] = at(d);
        return onLine(
          from,
          [ax - side * 0.5, ay - 1.3],
          [ax + side * 0.5, ay + 1.3],
          0.27,
        );
      })
    )
      return solid('coal');
  }
  // The paw it plays with, held out towards the visitor's hand
  if (p.reach > 0.05) {
    const spot = throwing(p, x, y);
    if (spot) return spot;
  }
  // Paws held over the belly
  for (const side of p.reach > 0.05 ? [1] : [-1, 1]) {
    const [hx, hy] = [(x - side * 2.7) / 1.5, (y - 8.4) / 1.15];
    if (hx * hx + hy * hy < 1) return ball('cream', hx, hy, 0.15);
  }
  const [bx, by] = [x / 8.3, (y - 3.6) / 8.6];
  if (bx * bx + by * by < 1) {
    const belly = hypot(x / 5.4, (y - 11.6) / 4.6) < 1;
    return ball(belly ? 'cream' : 'fur', bx, by, belly ? 0.1 : 0);
  }
  // Ears stand behind the head.
  for (const side of [-1, 1]) {
    const lean = 0.72 + (side < 0 ? p.left : p.right);
    const reach = 11.4 + p.perk * 0.7;
    const [ex, ey] = [
      x - side * sin(lean) * reach,
      y - 3.4 + cos(lean) * reach,
    ];
    const away = hypot(ex, ey);
    if (away < 3.7) return ball('cream', ex / 4.6, ey / 4.6, 0.12);
    if (away < 4.7) return { role: 'coal', light: 0.55 };
  }
  return null;
}

const shades = ':-=+*#%@';

export function dedenne(p: Pose, time = 0): Run<Role>[][] {
  const art = canvas<Role>(width, height, 'air', false);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5 - width / 2) / 2;
      const [top, bottom] = [0.25, 0.75].map((half) =>
        look(p, x, row + half - 12),
      );
      // Solid shapes use half blocks, so a small face keeps its detail.
      const upper = top?.light === null ? top.role : null;
      const lower = bottom?.light === null ? bottom.role : null;
      if (upper || lower) {
        // Highlights and tongues sit on a dark shape, which fills the other half.
        const low = lower === 'shine' || lower === 'tongue' || !upper;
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
  if (p.sparks > 0.5) {
    // Static jumps off the cheeks in a new place every few frames.
    const beat = floor(time / 130);
    for (let i = 0; i < 6; i++) {
      const n = abs(sin((beat + i * 17) * 12.9)) * 97;
      const side = i % 2 ? 1 : -1;
      const x = round(width / 2 + side * (20 + (n % 8)));
      art.put(x, 8 + floor((n * 7) % 11), i % 3 ? '+' : '*', 'spark', true);
    }
  }
  if (p.snooze > 0.5)
    for (let i = 0; i < 3; i++) {
      const rise = ((time / 3400 + i / 3) % 1) * 9;
      art.put(
        round(width / 2 + 15 + rise * 1.2 + sin(rise) * 1.2),
        round(9 - rise),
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
