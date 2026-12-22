import { canvas, type Run } from './canvas.ts';

// Two hands playing rock paper scissors, drawn in text like the globe. A hand
// is a set of numbers, so a fist can melt into any throw.

export type Hand = 'rock' | 'paper' | 'scissors';
/** One throw. Both hands are missing while the players get ready. */
export interface Duel {
  yours?: Hand;
  mine?: Hand;
  /** Whether the visitor won. Null is a tie. */
  won?: boolean | null;
}

export type Role = 'you' | 'me' | 'cuff' | 'spark' | 'air';
export const width = 88;
export const single = 46;
export const height = 19;
/** Milliseconds for one shake of the fist. There are three before a throw. */
export const beat = 380;
export const reveal = beat * 3;
/** When a throw, or getting ready for one, comes to rest. */
export const settled = (duel: Duel) => (duel.mine ? reveal + 2000 : beat * 2);
export const count = ['Rock…', 'Rock… paper…', 'Rock… paper… scissors!'];
/** Dedenne says the count before its reply, which holds back the reveal. */
export const chant = count[2] + ' ';

const { abs, floor, hypot, max, min, PI, round, sin, cos, sqrt } = Math;
const ease = (amount: number) => {
  const k = min(1, max(0, amount));
  return k * k * (3 - 2 * k);
};

/** Lengths are in rows. A hand points right, and positive y points down. */
interface Pose {
  x: number;
  y: number;
  turn: number;
  /** How far each finger is extended, from the index finger down. */
  reach: number[];
  /** How far each fingertip leans away from straight ahead. */
  fan: number[];
  /** Where the thumb starts and ends. */
  thumb: number[];
}
const shapes: Record<Hand, Pick<Pose, 'reach' | 'fan' | 'thumb'>> = {
  rock: {
    reach: [0, 0, 0, 0],
    fan: [0, 0, 0, 0],
    thumb: [-2.4, -3.4, 2.8, -4.7],
  },
  paper: {
    reach: [0.9, 1, 0.94, 0.72],
    fan: [-1, -0.35, 0.35, 1.1],
    thumb: [-2.4, -3.2, 2, -7.6],
  },
  scissors: {
    reach: [1, 1, 0, 0],
    fan: [-2.6, 0.9, 0, 0],
    thumb: [-2.2, 0.6, 3.4, 2.4],
  },
};
const mix = (from: number[], to: number[], k: number) =>
  from.map((value, i) => value + (to[i] - value) * k);

/** A hand after some milliseconds of a throw. */
export function handPose(
  hand: Hand | undefined,
  won: boolean | null | undefined,
  t: number,
): Pose {
  // The fist rises and lands once per beat, swinging from the elbow.
  const shaking = t < (hand ? reveal : beat * 2);
  const lift = shaking ? sin(((t % beat) / beat) * PI) * (hand ? 3 : 1.2) : 0;
  const pose = { x: 0, y: -lift, turn: -lift * 0.05, ...shapes.rock };
  if (!hand || shaking) return pose;
  const age = t - reveal;
  const k = ease(age / 180);
  pose.reach = mix(shapes.rock.reach, shapes[hand].reach, k);
  pose.fan = mix(shapes.rock.fan, shapes[hand].fan, k);
  pose.thumb = mix(shapes.rock.thumb, shapes[hand].thumb, k);
  const after = ease((age - 450) / 260);
  if (won === null)
    // Equal hands bump and part.
    pose.x = 1.6 * sin(min(1, max(0, (age - 450) / 420)) * PI);
  else if (won) {
    pose.x = 1.8 * after;
    if (hand === 'scissors' && age > 700 && age < 1700) {
      const snip = 0.5 + 0.5 * cos(((age - 700) / 250) * PI);
      pose.fan = [-2.6 * snip, 0.9 * snip, 0, 0];
    }
  } else {
    pose.x = -2.2 * after;
    pose.y = 1.6 * after;
    pose.turn = 0.1 * after;
  }
  return pose;
}

/** Light on a rounded limb between two points, or null outside it. */
function limb(
  x: number,
  y: number,
  [ax, ay, bx, by]: number[],
  thick: number,
  flip: number,
) {
  const [dx, dy] = [bx - ax, by - ay];
  const k = min(
    1,
    max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
  );
  return dome((x - ax - dx * k) / thick, (y - ay - dy * k) / thick, flip);
}
function dome(x: number, y: number, flip: number) {
  const away = hypot(x, y);
  if (away >= 1) return null;
  // The light comes from above and to the left, on either side of the scene.
  return 0.4 - flip * x * 0.18 - y * 0.42 + sqrt(1 - away * away) * 0.3;
}

const knuckles = [-3.5, -1.2, 1.1, 3.4];
const lengths = [5.8, 6.8, 6.2, 4.8];
function look(pose: Pose, sx: number, sy: number, flip: number) {
  // Swing around the elbow, then move the whole arm.
  const [ox, oy] = [sx - pose.x + 15, sy - pose.y];
  const [s, c] = [sin(-pose.turn), cos(-pose.turn)];
  const x = ox * c - oy * s - 15;
  const y = ox * s + oy * c;
  const thumb = limb(x, y, pose.thumb, 1.3, flip);
  if (thumb !== null) return { light: thumb, cuff: false };
  for (let i = 0; i < 4; i++) {
    const tip = 4.5 + pose.reach[i] * lengths[i];
    const finger = limb(
      x,
      y,
      [2.8, knuckles[i], tip, knuckles[i] + pose.fan[i]],
      1.24,
      flip,
    );
    if (finger !== null) return { light: finger, cuff: false };
  }
  const palm = dome(x / 4.6, y / 4.9, flip);
  if (palm !== null) return { light: palm, cuff: false };
  const cuff = x < -6.2;
  const arm = limb(x, y, [-30, 0.3, -3, 0.1], cuff ? 3.5 : 2.7, flip);
  return arm === null ? null : { light: arm, cuff };
}

const shades = ':-=+*#%@';
const center = 9.6;
function draw(
  art: ReturnType<typeof canvas<Role>>,
  columns: number,
  pose: Pose,
  role: 'you' | 'me',
) {
  const flip = role === 'you' ? 1 : -1;
  for (let row = 0; row < height; row++)
    for (let i = 0; i < single; i++) {
      const spot = look(pose, (i + 0.5) / 2 - 9.5, row + 0.5 - center, flip);
      if (!spot) continue;
      const shade = min(shades.length - 1, floor(spot.light * shades.length));
      const x = flip > 0 ? i : columns - 1 - i;
      art.put(x, row, shades[max(0, shade)], spot.cuff ? 'cuff' : role);
    }
}
function cheer(
  art: ReturnType<typeof canvas<Role>>,
  middle: number,
  t: number,
) {
  const step = floor(t / 160);
  for (let i = 0; i < 7; i++) {
    const n = abs(sin((step + i * 23) * 12.9)) * 97;
    const side = i % 2 ? 1 : -1;
    art.put(
      round(middle + side * (4 + (n % 14))),
      floor((n * 7) % 3) + (i % 3 ? 0 : height - 3),
      i % 3 ? '+' : '*',
      'spark',
      true,
    );
  }
}

/** Both players in the standard prompt. */
export function hands({ yours, mine, won }: Duel, t: number): Run<Role>[][] {
  const art = canvas<Role>(width, height, 'air', false);
  const lost = typeof won === 'boolean' ? !won : won;
  draw(art, width, handPose(yours, won, t), 'you');
  draw(art, width, handPose(mine, lost, t), 'me');
  if (typeof won === 'boolean' && t > reveal + 450)
    cheer(art, won ? 22 : width - 22, t);
  return art.runs();
}

/** The visitor’s side only. Dedenne plays the other one. */
export function yourHand({ yours, won }: Duel, t: number): Run<Role>[][] {
  const art = canvas<Role>(single, height, 'air', false);
  draw(art, single, handPose(yours, won, t), 'you');
  if (won && t > reveal + 450) cheer(art, 22, t);
  return art.runs();
}
