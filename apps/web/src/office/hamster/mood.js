// What each push does to the hamster, as [mood, starts at] in milliseconds.
export const touchdown = 3600;
const story = {
  nudge: [
    ['startled', 0],
    ['cross', 1100],
    ['groom', 4500],
    ['sigh', 6900],
    ['asleep', 8700],
  ],
  spin: [
    ['startled', 0],
    ['dizzy', 1500],
    ['cross', 3500],
    ['groom', 6900],
    ['sigh', 9300],
    ['asleep', 11100],
  ],
  flight: [
    ['braced', 0],
    ['dizzy', touchdown],
    ['cross', touchdown + 3300],
    ['groom', touchdown + 6700],
    ['sigh', touchdown + 9100],
    ['asleep', touchdown + 10900],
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
const portrait = {
  startled: 900,
  braced: 900,
  dizzy: 300,
  cross: 110,
  groom: 300,
  sigh: 1050,
};
export function plushAt(state, now) {
  const found = moodAt(state.push, now);
  return state.reduceMotion
    ? { mood: found.mood, age: portrait[found.mood] ?? 0 }
    : found;
}

const { sin, cos, PI, exp, min, max, abs } = Math;
const smooth = (t) => {
  const p = min(1, max(0, t));
  return p * p * (3 - 2 * p);
};
const rest = {
  squash: 1,
  roll: 0,
  pitch: 0,
  puff: 0,
  ears: 0.42,
  flat: 0,
  whiskers: 0,
  hands: [12.5, 17, 20.5],
  // Fingers hang down at 0 and point up at 1.
  reach: 0,
  tremble: 0,
  kick: 0,
  stomp: 0,
  hop: 0,
  look: 0,
  swirl: 0,
  tail: 0,
  eyes: 'open',
  brow: 'cross',
  mouth: 'frown',
};
const slumped = {
  squash: 0.88,
  roll: 0.16,
  pitch: 0.16,
  puff: 0.35,
  ears: 1,
  flat: 0.45,
  whiskers: -0.2,
};
export const breath = 3600;
// Each stroke sweeps both paws from his nose to his ears and back.
const stroke = 800;
function washing(t) {
  return {
    up: 0.5 - 0.5 * cos((2 * PI * t) / stroke),
    rub: sin((6 * PI * t) / stroke),
  };
}
// He stamps for a while, then turns his nose up and refuses to look.
const stamp = 440,
  huff = 2640;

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
      // He freezes bolt upright with his paws held to his chest.
      squash: 1.1 + 0.08 * jolt * cos(t / 48),
      pitch: -0.12,
      ears: 0.15,
      whiskers: 0.45,
      hands: [8.5, 20.5, 22.5],
      tail: 1,
      tremble: 0.6 * sin(t / 24) * exp(-t / 600),
      kick: 1.5,
      hop: 7 * max(0, sin((PI * t) / 300)) * (t < 300),
      eyes: 'wide',
      brow: 'up',
      mouth: 'gasp',
    };
  }
  if (mood === 'braced')
    return {
      ...rest,
      squash: 0.88 + 0.012 * sin(t / 19),
      pitch: 0.08,
      puff: 0.5,
      ears: 1.05,
      flat: 0.35,
      whiskers: -0.35,
      reach: 0.6,
      hands: [25, 15, 6],
      tail: -0.4,
      eyes: 'squeezed',
      mouth: 'grit',
    };
  if (mood === 'dizzy') {
    const a = (2 * PI * t) / dizzyLoop;
    return {
      ...rest,
      squash: 0.97 + 0.02 * sin(2 * a),
      roll: 0.24 * sin(a),
      pitch: 0.06 + 0.08 * cos(a),
      ears: 0.6 + 0.12 * sin(a - 0.8),
      whiskers: -0.1 + 0.2 * sin(a - 0.8),
      hands: [21, 13, 13],
      tail: 0.4 * sin(a),
      swirl: a,
      eyes: 'swirl',
      brow: 'none',
      mouth: 'wavy',
    };
  }
  if (mood === 'cross') {
    if (t >= huff)
      return {
        ...rest,
        pitch: -0.1,
        puff: 1,
        look: -1.2,
        eyes: 'half',
        ears: 0.75,
        flat: 0.25,
        hands: [7, 16.5, 22.5],
      };
    const beat = sin((2 * PI * t) / stamp);
    return {
      ...rest,
      squash: 1.01 - 0.03 * abs(beat),
      roll: 0.05 * beat,
      puff: 0.75,
      // Ears back and teeth chattering: leave this hamster alone.
      ears: 0.75,
      flat: 0.25,
      whiskers: 0.15 * beat,
      hands: [22.5, 15 + 3 * abs(beat), 11],
      stomp: beat,
      tail: beat,
      mouth: abs(beat) > 0.5 ? 'shout' : 'grit',
    };
  }
  if (mood === 'groom') {
    // A quick wash settles his nerves: nose, cheeks, then behind the ears.
    const { up, rub } = washing(t);
    return {
      ...rest,
      squash: 0.98 + 0.015 * rub,
      pitch: 0.12 - 0.04 * up,
      roll: 0.03 * rub,
      ears: 0.42 + 0.4 * up,
      hands: [4.6 + 10 * up, 25.5 + 9 * up, 22.5 - 5.5 * up],
      reach: 1,
      tremble: 1.3 * rub,
      eyes: 'closed',
      brow: up > 0.5 ? 'none' : 'cross',
      mouth: 'none',
    };
  }
  // One deep breath in, then everything sinks as it leaves.
  const fill = smooth(t / 650),
    empty = smooth((t - 700) / 850);
  const to = (key) => rest[key] + (slumped[key] - rest[key]) * empty;
  return {
    ...rest,
    squash: to('squash') + 0.09 * fill * (1 - empty),
    roll: to('roll'),
    pitch: to('pitch') - 0.12 * fill * (1 - empty),
    puff: to('puff') + 0.65 * fill * (1 - empty),
    ears: to('ears') - 0.14 * fill * (1 - empty),
    flat: to('flat'),
    whiskers: to('whiskers') + 0.2 * fill * (1 - empty),
    eyes: t < 300 ? 'half' : 'closed',
    mouth: t > 700 && t < 1450 ? 'sigh' : 'frown',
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
  // A stamp with each foot, a pause between them, then the huff.
  cross: [0, stamp / 4, (stamp * 3) / 4, huff],
  groom: [0, 0.25, 0.5, 0.75].map((p) => p * stroke),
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
  if (mood === 'cross') {
    const beat = sin((2 * PI * age) / stamp);
    return (
      first(mood) + (age >= huff ? 3 : beat > 0.5 ? 1 : beat < -0.5 ? 2 : 0)
    );
  }
  const ages = loops[mood];
  if (mood === 'sigh') {
    let i = ages.length - 1;
    while (ages[i] > age) i--;
    return first(mood) + i;
  }
  const loop = { dizzy: dizzyLoop, groom: stroke }[mood] ?? breath;
  return first(mood) + (Math.round((age / loop) * ages.length) % ages.length);
}
