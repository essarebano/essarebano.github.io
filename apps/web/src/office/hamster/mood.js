// Hammy's poses, one per mood. routine.js decides which mood he is in.
export const touchdown = 3600;

const { sin, cos, PI, exp, min, max, abs } = Math;
const smooth = (t) => {
  const p = min(1, max(0, t));
  return p * p * (3 - 2 * p);
};
const rest = {
  squash: 1,
  roll: 0,
  pitch: 0,
  // Tips him onto his back, and over to one side.
  recline: 0,
  loll: 0,
  // Tucks his feet under him to run, and swings his legs.
  gait: 0,
  stride: 0,
  chin: 0,
  // Turns him on the seat.
  turn: 0,
  seed: 0,
  puff: 0,
  ears: 0.42,
  flat: 0,
  whiskers: 0,
  hands: [12.5, 17, 20.5],
  // Fingers hang down at 0 and point up at 1.
  reach: 0,
  tremble: 0,
  // Raises one paw and lowers the other.
  uneven: 0,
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
// Lengths of the moods that repeat, in milliseconds.
export const nibble = 1800,
  gallop = 260,
  tap = 280,
  shove = 1300,
  whiff = 1040,
  nuzzle = 960,
  swing = 840,
  orders = 1200,
  stretch = 2400,
  bounce = 640;
// The way he faces when he looks at the visitor, and at the TV from the chair.
export const restYaw = 0.32,
  tvTurn = 1.05;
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
  // Flat on his back with his tummy up and all four paws in the air
  if (mood === 'asleep' || mood === 'stir') {
    const kick = mood === 'stir' ? exp(-t / 900) : 0;
    return {
      ...rest,
      squash: 0.95 + 0.03 * sin((2 * PI * t) / breath),
      recline: 0.42,
      loll: 1.1,
      pitch: 0.1,
      puff: 0.2,
      ears: 0.9,
      flat: 0.3,
      hands: [12, 19, 25],
      reach: 1,
      uneven: 2.2 * kick * sin(t / 60),
      kick: 3 + 1.2 * kick * sin(t / 45),
      stomp: 0.5 * kick * sin(t / 75),
      whiskers: 0.3 * kick * sin(t / 40),
      eyes: 'closed',
      brow: kick > 0.3 ? 'cross' : 'none',
      mouth: 'snore',
    };
  }
  if (mood === 'sunbathe') {
    // Seated and awake, chin lifted into the sun. His paws stay folded
    // on his belly as he breathes out and lets his ears go floppy.
    const a = (2 * PI * t) / (2 * breath);
    const inhale = 0.5 - 0.5 * cos(2 * a);
    return {
      ...rest,
      squash: 0.935 + 0.045 * inhale,
      roll: 0.08 * sin(a),
      pitch: -0.23 - 0.08 * inhale,
      hands: [4, 16.5 + inhale, 23],
      reach: 0.6,
      ears: 0.78 - 0.2 * inhale + 0.09 * sin(3 * a),
      flat: 0.15,
      puff: 0.24 + 0.12 * inhale,
      whiskers: 0.1 * sin(2 * a),
      eyes: 'closed',
      brow: 'none',
      mouth: 'smile',
    };
  }
  if (mood === 'happy') {
    // Lean into the scratch, eyes shut, with both paws up against his cheeks.
    const a = (2 * PI * t) / nuzzle;
    return {
      ...rest,
      squash: 0.94 + 0.045 * cos(2 * a),
      roll: 0.18 * sin(a),
      pitch: -0.13,
      hands: [13, 24 + cos(2 * a), 19],
      reach: 1,
      ears: 0.55 + 0.3 * sin(2 * a),
      whiskers: 0.25,
      puff: 0.5,
      eyes: 'blink',
      brow: 'none',
      mouth: 'smile',
    };
  }
  if (mood === 'carried') {
    // His legs pedal even after his feet leave the ground.
    const a = (2 * PI * t) / swing;
    return {
      ...rest,
      roll: 0.16 * sin(a),
      squash: 1.04,
      hands: [22, 20, 14],
      uneven: 5 * sin(2 * a),
      kick: 2,
      stomp: sin(2 * a),
      ears: 0.85,
      eyes: 'wide',
      brow: 'up',
      mouth: 'gasp',
    };
  }
  if (mood === 'boss') {
    // One paw calls for attention. The foot follows a moment later.
    const a = (2 * PI * t) / orders;
    const point = max(0, sin(a));
    return {
      ...rest,
      squash: 1 + 0.04 * point,
      hands: [19, 22, 16],
      reach: 1,
      uneven: 7 + 5 * point,
      roll: -0.09 * point,
      stomp: max(0, -sin(a)),
      puff: 0.45,
      eyes: point > 0.5 ? 'open' : 'half',
      mouth: point > 0.4 ? 'shout' : 'frown',
    };
  }
  if (mood === 'stretch') {
    const up = 0.5 - 0.5 * cos((2 * PI * t) / stretch);
    return {
      ...rest,
      squash: 0.91 + 0.19 * up,
      pitch: 0.15 - 0.38 * up,
      hands: [17 + 4 * up, 14 + 21 * up, 15],
      reach: up,
      ears: 0.8 - 0.55 * up,
      eyes: 'closed',
      brow: 'none',
      mouth: up > 0.4 ? 'gasp' : 'none',
    };
  }
  if (mood === 'dance') {
    const a = (2 * PI * t) / bounce;
    return {
      ...rest,
      squash: 1 - 0.09 * cos(2 * a),
      roll: 0.23 * sin(a),
      hands: [21, 24, 12],
      reach: 1,
      uneven: 8 * sin(a),
      kick: 1.5,
      stomp: sin(a),
      hop: 6 * sin(a) ** 2,
      eyes: 'blink',
      brow: 'none',
      mouth: 'smile',
    };
  }
  if (mood === 'watch') {
    // Glued to the TV with a seed, which slowly fills his cheeks.
    const p = (t % nibble) / nibble;
    const chew = abs(sin(p * 6 * PI));
    return {
      ...rest,
      turn: tvTurn,
      pitch: -0.05,
      puff: 0.35 + 0.25 * chew,
      ears: 0.25 + (p > 0.8 ? 0.2 : 0),
      hands: [3.4, 22.5 + 0.8 * chew, 24],
      reach: 1,
      seed: 1,
      brow: 'none',
      mouth: 'none',
      whiskers: 0.2 * chew,
    };
  }
  if (mood === 'wow') {
    const jolt = exp(-t / 220);
    return {
      ...rest,
      turn: tvTurn,
      squash: 1.05 + 0.08 * jolt * cos(t / 50),
      ears: 0.1,
      hands: [15, 24, 19],
      reach: 1,
      hop: 5 * max(0, sin((PI * t) / 260)) * (t < 260),
      eyes: 'wide',
      brow: 'up',
      mouth: 'gasp',
    };
  }
  if (mood === 'glare') {
    // One foot taps while he waits for an explanation.
    const beat = max(0, sin((2 * PI * t) / 520));
    return {
      ...rest,
      puff: 0.5,
      ears: 0.75,
      flat: 0.25,
      stomp: 0.7 * beat,
      hands: [8, 16.5, 22.5],
      eyes: 'half',
    };
  }
  if (mood === 'run') {
    const a = (2 * PI * t) / gallop;
    return {
      ...rest,
      squash: 0.97 + 0.05 * sin(2 * a),
      pitch: 0.55,
      roll: 0.04 * sin(a),
      gait: 1,
      stride: sin(a),
      chin: 5,
      ears: 0.6,
      flat: 0.2,
      hands: [12, 11, 23],
      hop: 2.4 * abs(sin(a)),
      tail: 0.6 * sin(a),
      brow: 'none',
      mouth: 'none',
    };
  }
  if (mood === 'sniff') {
    // Up on his hind legs with one paw lifted, testing the air
    const a = (2 * PI * t) / whiff;
    return {
      ...rest,
      squash: 1.1 + 0.012 * sin(4 * a),
      pitch: -0.08,
      ears: 0.15,
      whiskers: 0.22 * sin(4 * a),
      hands: [9, 20, 22],
      uneven: 2.6,
      look: 1.1 * sin(a),
      brow: 'none',
      mouth: 'none',
    };
  }
  if (mood === 'type') {
    // Both paws hammer the keys.
    const a = (2 * PI * t) / tap;
    return {
      ...rest,
      squash: 0.97 + 0.02 * sin(2 * a),
      pitch: 0.32,
      roll: 0.05 * sin(a),
      chin: 2,
      gait: 0.7,
      stride: 0.3 * sin(a),
      hands: [9, 10, 25],
      uneven: 5 * sin(a),
      ears: 0.35,
      mouth: 'none',
    };
  }
  if (mood === 'shove') {
    // He leans on the mouse with his whole weight.
    const push = 0.5 - 0.5 * cos((2 * PI * t) / shove);
    return {
      ...rest,
      squash: 0.98 - 0.04 * push,
      pitch: 0.2 + 0.25 * push,
      chin: 2,
      gait: 1,
      stride: 0.6 * sin((4 * PI * t) / shove),
      hands: [7, 13, 25],
      reach: 0.6,
      ears: 0.6,
      flat: 0.2,
      puff: 0.4 * push,
      eyes: push > 0.5 ? 'squeezed' : 'open',
      mouth: push > 0.5 ? 'grit' : 'frown',
    };
  }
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
      uneven: 1.3 * rub,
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
export const settle = 420;

/** Blend out of the previous mood so limbs travel instead of jumping. */
export function plushPose(mood, age, from) {
  const pose = moodPose(mood, age);
  // Flopping over takes longer than a change of expression.
  const k = smooth(age / (mood === 'asleep' ? settle : 160));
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

// The sheet holds the travelling moods from every side, then the moods that
// always face one way.
export const cell = 80,
  columns = 12,
  headings = 24,
  anchor = [40, 62];
const paces = 12,
  strides = 4;
/** The way he faces at each end of the keyboard, and behind the mouse. */
export const typing = [-PI / 4, (3 * PI) / 4],
  shoving = PI / 4;
/** The way he faces on the couch, as seen from the far corner of the room. */
const lounging = -PI / 4;
const spread = (count, length) =>
  Array.from({ length: count }, (_, i) => (i * length) / count);
const loops = {
  sunbathe: spread(16, 2 * breath),
  happy: spread(8, nuzzle),
  carried: spread(8, swing),
  boss: spread(8, orders),
  stretch: spread(8, stretch),
  dance: spread(8, bounce),
  asleep: spread(4, breath),
  stir: [40, 90, 140, 190],
  dizzy: spread(12, dizzyLoop),
  // A stamp with each foot, a pause between them, then the huff.
  cross: [0, stamp / 4, (stamp * 3) / 4, huff],
  groom: spread(4, stroke),
  sigh: [0, 400, 650, 850, 1050, 1250, 1500, 1700],
  watch: spread(6, nibble),
  wow: [60, 900],
  glare: spread(4, 520),
  sniff: spread(4, whiff),
  shove: spread(4, shove),
};
const periods = {
  sunbathe: 2 * breath,
  happy: nuzzle,
  carried: swing,
  boss: orders,
  stretch,
  dance: bounce,
  asleep: breath,
  stir: 200,
  dizzy: dizzyLoop,
  groom: stroke,
  watch: nibble,
  glare: 520,
  sniff: whiff,
  shove,
};
const facing = {
  watch: restYaw + tvTurn,
  wow: restYaw + tvTurn,
  shove: shoving,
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
    ages.map((age) => ({ mood, age, yaw: facing[mood] ?? restYaw })),
  ),
  ...spread(strides, gallop).flatMap((age) =>
    Array.from({ length: paces }, (_, i) => ({
      mood: 'run',
      age,
      yaw: restYaw + (i * 2 * PI) / paces,
    })),
  ),
  ...typing.flatMap((yaw) =>
    spread(strides, tap).map((age) => ({ mood: 'type', age, yaw })),
  ),
  // The same show, watched from the couch
  ...['watch', 'wow'].flatMap((mood) =>
    loops[mood].map((age) => ({ mood, age, yaw: lounging })),
  ),
];
const first = (mood, yaw) =>
  cells.findIndex((c) => c.mood === mood && (yaw ?? c.yaw) === c.yaw);
const wrap = (i, n) => ((i % n) + n) % n;
const frame = (age, period, count) =>
  wrap(Math.round((age / period) * count), count);

/** Pick the sheet cell for a mood and the way he faces. */
export function spriteCell(mood, age, yaw = restYaw) {
  const turned = (count) =>
    wrap(Math.round(((yaw - restYaw) * count) / (2 * PI)), count);
  if (mood === 'startled' || mood === 'braced')
    return first(mood) + turned(headings);
  if (mood === 'run')
    return first(mood) + paces * frame(age, gallop, strides) + turned(paces);
  if (mood === 'type')
    return (
      first(mood) +
      (cos(yaw - typing[0]) > 0 ? 0 : strides) +
      frame(age, tap, strides)
    );
  if (mood === 'cross') {
    const beat = sin((2 * PI * age) / stamp);
    return (
      first(mood) + (age >= huff ? 3 : beat > 0.5 ? 1 : beat < -0.5 ? 2 : 0)
    );
  }
  const side = facing[mood] && cos(yaw - lounging) > 0.9 ? lounging : undefined;
  if (mood === 'wow') return first(mood, side) + Number(age > 300);
  const ages = loops[mood];
  if (mood === 'sigh') {
    let i = ages.length - 1;
    while (ages[i] > age) i--;
    return first(mood) + i;
  }
  return first(mood, side) + frame(age, periods[mood], ages.length);
}
