// What each push does to Dedenne, as [mood, starts at] in milliseconds.
export const touchdown = 3600;
const story = {
  nudge: [
    ['startled', 0],
    ['awake', 1100],
    ['sigh', 4500],
    ['asleep', 6300],
  ],
  spin: [
    ['startled', 0],
    ['dizzy', 1500],
    ['awake', 3500],
    ['sigh', 6900],
    ['asleep', 8700],
  ],
  flight: [
    ['braced', 0],
    ['dizzy', touchdown],
    ['awake', touchdown + 3300],
    ['sigh', touchdown + 6700],
    ['asleep', touchdown + 8500],
  ],
};

/** The mood after a push, how long it has lasted and when the next one starts. */
export function moodAt(push, now) {
  if (!push) return { mood: 'asleep', age: now };
  const elapsed = Math.max(0, now - push.start);
  const steps = story[push.kind];
  let i = steps.length - 1;
  while (steps[i][1] > elapsed) i--;
  return {
    mood: steps[i][0],
    age: elapsed - steps[i][1],
    next: steps[i + 1] && steps[i + 1][1] - elapsed,
    from: i
      ? moodPose(steps[i - 1][0], steps[i][1] - steps[i - 1][1])
      : push.from,
  };
}
// One telling moment of each mood for a room without animation.
const portrait = { startled: 900, braced: 900, dizzy: 300, sigh: 1050 };
export function plushAt(state, now) {
  const found = moodAt(state.push, now);
  return state.reduceMotion
    ? { mood: found.mood, age: portrait[found.mood] ?? 0 }
    : found;
}

const { sin, cos, PI, exp, min, max } = Math;
const smooth = (t) => {
  const p = min(1, max(0, t));
  return p * p * (3 - 2 * p);
};
// Nine points along the tail, from its root behind the plush to the tip.
const tails = {
  held: [
    2, 3, -14, 13, 3, -14, 22, 5, -5, 23, 8, 6, 13, 10.5, 15.5, 0, 14, 18, -13,
    9, 18, -22, 5, 16, -26, 10, 14,
  ],
  bolt: [
    2, 3, -14, 11, 4, -17, 21, 8, -15, 26, 15, -13, 21, 21, -14, 18, 26, -14,
    23, 31, -13, 28, 35, -12, 28, 40, -11,
  ],
  wrapped: [
    2, 3, -14, 13, 4, -13, 20, 6, -1, 16, 7, 11, 6, 8, 18, -6, 8, 18, -17, 8,
    11, -22, 9, 1, -23, 15, -7,
  ],
  limp: [
    2, 3, -14, 13, 3, -15, 22, 3, -7, 23, 2, 6, 18, 2, 17, 8, 1, 21, -3, 1, 22,
    -14, 1, 21, -22, 2, 18,
  ],
};
const rest = {
  squash: 1,
  roll: 0,
  pitch: 0,
  ears: 0.4,
  flat: 0,
  whiskers: 0.15,
  hands: [7.5, 14, 15],
  tremble: 0,
  kick: 0,
  hop: 0,
  look: 0,
  swirl: 0,
  tail: tails.held,
  eyes: 'open',
  mouth: 'smile',
};
const slumped = {
  squash: 0.94,
  roll: 0.34,
  pitch: 0.2,
  ears: 0.72,
  flat: 0.1,
  whiskers: -0.25,
};
export const breath = 3600;
const blinks = [600, 1900, 2150];

function moodPose(mood, t) {
  if (mood === 'asleep')
    return {
      ...rest,
      ...slumped,
      squash: slumped.squash + 0.035 * sin((2 * PI * t) / breath),
      eyes: 'closed',
    };
  if (mood === 'startled') {
    const jolt = exp(-t / 170);
    return {
      ...rest,
      squash: 1.05 + 0.1 * jolt * cos(t / 48),
      pitch: -0.12,
      ears: 0.2,
      whiskers: 0.5,
      hands: [18.5, 21, 9],
      tail: tails.bolt,
      tremble: 0.6 * sin(t / 24) * exp(-t / 600),
      kick: 1.5,
      hop: 7 * max(0, sin((PI * t) / 300)) * (t < 300),
      eyes: 'wide',
      mouth: 'gasp',
    };
  }
  if (mood === 'braced')
    return {
      ...rest,
      squash: 0.9 + 0.012 * sin(t / 19),
      pitch: 0.1,
      ears: 1.12,
      flat: 0.35,
      whiskers: -0.4,
      hands: [22, 11.5, 6],
      tail: tails.wrapped,
      eyes: 'squeezed',
      mouth: 'grit',
    };
  if (mood === 'dizzy') {
    const a = (2 * PI * t) / dizzyLoop;
    return {
      ...rest,
      squash: 0.97 + 0.02 * sin(2 * a),
      roll: 0.26 * sin(a),
      pitch: 0.06 + 0.08 * cos(a),
      ears: 0.75 + 0.12 * sin(a - 0.8),
      whiskers: -0.1 + 0.2 * sin(a - 0.8),
      hands: [14.5, 8, 12],
      tail: tails.limp,
      swirl: a,
      eyes: 'swirl',
      mouth: 'wavy',
    };
  }
  if (mood === 'awake')
    return {
      ...rest,
      squash: 1 + 0.012 * sin(t / 420),
      look: 1.6 * (smooth((t - 900) / 160) - smooth((t - 1700) / 160)),
      eyes: blinks.some((b) => t >= b && t < b + 130)
        ? 'blink'
        : t > 2700
          ? 'half'
          : 'open',
      mouth: t > 2700 ? 'smile' : 'happy',
    };
  // One deep breath in, then everything sinks as it leaves.
  const fill = smooth(t / 650),
    empty = smooth((t - 700) / 850);
  const to = (key) => rest[key] + (slumped[key] - rest[key]) * empty;
  return {
    ...rest,
    squash: to('squash') + 0.09 * fill * (1 - empty),
    roll: to('roll'),
    pitch: to('pitch') - 0.12 * fill * (1 - empty),
    ears: to('ears') - 0.14 * fill * (1 - empty),
    flat: to('flat'),
    whiskers: to('whiskers') + 0.2 * fill * (1 - empty),
    eyes: t < 300 ? 'half' : 'closed',
    mouth: t > 700 && t < 1450 ? 'sigh' : 'smile',
  };
}
export const dizzyLoop = 1200;

/** Blend out of the previous mood so limbs travel instead of jumping. */
export function plushPose(mood, age, from) {
  const pose = moodPose(mood, age);
  const k = smooth(age / 160);
  if (!from || k === 1) return pose;
  for (const key in pose) {
    const a = from[key],
      b = pose[key];
    if (typeof b === 'number') pose[key] = a + (b - a) * k;
    else if (Array.isArray(b))
      pose[key] = b.map((n, i) => a[i] + (n - a[i]) * k);
  }
  return pose;
}

// The sheet holds the two travelling moods from every side, then the moods
// that only happen with the chair at rest.
export const cell = 80,
  columns = 12,
  headings = 24,
  anchor = [40, 62],
  restYaw = 0.32;
const loops = {
  asleep: [0, 0.25, 0.5, 0.75].map((p) => p * breath),
  dizzy: Array.from({ length: 12 }, (_, i) => (i * dizzyLoop) / 12),
  awake: [0, blinks[0], 1300, 2800],
  sigh: [0, 400, 650, 850, 1050, 1250, 1500, 1700],
};
export const cells = [
  ...['startled', 'braced'].flatMap((mood) =>
    Array.from({ length: headings }, (_, i) => ({
      mood,
      age: 900,
      yaw: restYaw + (i * 2 * PI) / headings,
    })),
  ),
  ...Object.entries(loops).flatMap(([mood, ages]) =>
    ages.map((age) => ({ mood, age, yaw: restYaw })),
  ),
];
const first = (mood) => cells.findIndex((c) => c.mood === mood);

/** Pick the sheet cell for a mood and the chair's turn since rest. */
export function spriteCell(mood, age, angle = 0) {
  if (mood === 'startled' || mood === 'braced') {
    const heading = Math.round((angle * headings) / (2 * PI));
    return first(mood) + (((heading % headings) + headings) % headings);
  }
  if (mood === 'awake') {
    const { eyes, look } = moodPose(mood, age);
    return (
      first(mood) +
      (eyes === 'blink' ? 1 : eyes === 'half' ? 3 : look > 0.8 ? 2 : 0)
    );
  }
  const ages = loops[mood];
  if (mood === 'sigh') {
    let i = ages.length - 1;
    while (ages[i] > age) i--;
    return first(mood) + i;
  }
  const loop = mood === 'dizzy' ? dizzyLoop : breath;
  return first(mood) + (Math.round((age / loop) * ages.length) % ages.length);
}
