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
  seedLift: 1,
  seedReach: 0,
  seedDrop: 0,
  cheek: 0,
  twitch: 0,
  sweep: 0,
  scratch: 0,
  // How far he has lowered onto all fours or risen onto his hind feet.
  low: 0,
  striding: 0,
  dip: 0,
  curve: 0,
  flex: 0,
  flick: 0,
  compression: 0,
  bedding: 0,
  sprawl: 0,
  sway: 0,
  upright: 0,
  // Each paw has its own forward reach and height off the floor.
  frontLeft: [0, 0],
  frontRight: [0, 0],
  hindLeft: [0, 0],
  hindRight: [0, 0],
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
  amble = 500,
  forage = 1920,
  stash = 2400,
  dash = 200,
  pause = 2400,
  twitch = 1600,
  snack = 4800,
  scrub = 2400,
  scoop = 480,
  tap = 280,
  shove = 1300,
  whiff = 1040,
  swing = 840,
  orders = 1200,
  stretch = 2400,
  bounce = 640;
// The way he faces when he looks at the visitor, and at the TV from the chair.
export const restYaw = 0.32;
const tvTurn = 1.05;
const shuffle = 280,
  itch = 1200,
  nuzzle = 960;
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

// Two seeds, one for each pouch. Lift the seed, draw it between the
// paws and push it to one side. Hold both cheeks full before chewing.
function pocket(t) {
  const time = (t % snack) / snack;
  const cycle = time * 3;
  const side = cycle < 1 ? -1 : 1;
  const p = min(1, cycle - (cycle < 1 ? 0 : 1));
  const lift = smooth(p / 0.4);
  const bite = smooth((p - 0.4) / 0.22);
  const press = sin(PI * smooth((p - 0.56) / 0.44));
  const chew = abs(sin(PI * cycle * 6));
  const empty = smooth((cycle - 2.6) / 0.4);
  const left = smooth((cycle - 0.42) / 0.3) - empty;
  const right = smooth((cycle - 1.42) / 0.3) - empty;
  const up = lift * (1 - smooth((p - 0.75) / 0.25));
  return {
    ...rest,
    seed: smooth(p / 0.1) * (1 - bite),
    seedLift: lift,
    seedReach: 4.4 * (1 - bite),
    hands: [5.4 + 8 * press, 14 + 9 * up + chew, 23.5 + 3 * up - 5 * press],
    reach: 1,
    cheek: (right - left) * 0.8,
    puff: (left + right) * 0.8 + 0.1 * chew,
    roll: side * press * 0.13,
    pitch: 0.15 * (1 - lift) - 0.12 * press,
    squash: 0.96 + 0.035 * chew,
    whiskers: 0.18 * chew,
    ears: 0.45 + 0.18 * press,
    eyes: press > 0.8 ? 'squeezed' : 'open',
    brow: 'none',
    mouth: p > 0.33 && p < 0.62 ? 'gasp' : 'none',
  };
}

// Speed in room units per millisecond. The mesh and sprite both use
// sqrt(2) art pixels per room unit. A planted paw cancels that travel.
export const rugRadius = 51;
export const speeds = {
  walk: 0.023,
  run: 0.066,
  sprint: 0.11,
  carrySeeds: 0.019,
};
export const travel = {
  walk: amble,
  run: gallop,
  sprint: dash,
  carrySeeds: amble,
};
export const travelling = (mood) => Object.hasOwn(travel, mood);

const foreStance = 0.73,
  hindStance = 0.72,
  hindLead = 0.25;
const boundLead = 0.21,
  boundFore = 0.34,
  boundHind = 0.31;
// A cached pose on either side of toe-off would start lifting a planted
// paw early. Include every change of contact in the interpolation grid.
function samples(count, extra = []) {
  return [...Array.from({ length: count }, (_, i) => i / count), ...extra].sort(
    (a, b) => a - b,
  );
}
const walking = samples(16, [
  foreStance - 0.5,
  foreStance,
  hindStance - hindLead,
  hindStance - hindLead + 0.5,
]);
export const gaitPhases = {
  walk: walking,
  carrySeeds: walking,
  run: samples(8),
  sprint: samples(8, [1 - boundLead, boundFore - boundLead, boundHind]),
};

function step(phase, stride, lift, stance) {
  const t = phase % 1;
  const reach = (stride * stance) / 2;
  if (t < stance) return [reach - stride * t, 0];
  // Toe off, tuck underneath, then reach ahead before touching down.
  const swing = (t - stance) / (1 - stance);
  return [reach * (2 * smooth(swing) - 1), lift * sin(PI * swing)];
}

const low = { ...rest, low: 1, brow: 'none', mouth: 'none' };
function moving(mood, t) {
  const phase = t / travel[mood];
  const stride = speeds[mood] * travel[mood] * Math.SQRT2;
  const a = 2 * PI * phase;
  if (mood === 'sprint') {
    // Hind feet leave together. The forepaws land first, then the
    // belly gathers over the hind feet for the next push.
    const flight = max(0, -cos(a));
    const fore = step(phase + boundLead, stride, 5, boundFore);
    const hind = step(phase, stride, 4, boundHind);
    return {
      ...low,
      striding: 1,
      frontLeft: fore,
      frontRight: fore,
      hindLeft: hind,
      hindRight: hind,
      flex: -3.8 * cos(a),
      pitch: -0.09 * sin(a),
      squash: 1 - 0.065 * cos(a),
      ears: 0.88,
      flat: 0.6,
      hop: 3.7 * flight,
      tail: -sin(a),
    };
  }
  const trot = mood === 'run';
  const carrying = mood === 'carrySeeds';
  // A slow hamster keeps each paw down for about three quarters of
  // a cycle. Its hind paw touches down before the forepaw on that side.
  const front = (offset) =>
    step(phase + offset, stride, 3.4, trot ? 0.5 : foreStance);
  const hind = (offset) =>
    step(
      phase + offset + (trot ? 0.5 : hindLead),
      stride,
      3.8,
      trot ? 0.5 : hindStance,
    );
  const frontLeft = front(0),
    frontRight = front(0.5);
  const hindLeft = hind(0),
    hindRight = hind(0.5);
  // The chest sinks as the forepaws take weight. The spine lengthens
  // with the reach between front and back, keeping the nose on track.
  const chest = frontLeft[1] + frontRight[1];
  const rump = hindLeft[1] + hindRight[1];
  return {
    ...low,
    striding: 1,
    frontLeft,
    frontRight,
    hindLeft,
    hindRight,
    flex: 0.12 * (frontLeft[0] + frontRight[0] - hindLeft[0] - hindRight[0]),
    flick: 0.14 * max(0, sin(a - 1)) ** 8,
    squash: 0.985 + 0.005 * (chest + rump),
    dip: 0.52 - 0.19 * chest,
    puff: carrying ? 1.55 + 0.06 * sin(2 * a) : 0,
    twitch: max(0, sin(3 * a)) * 0.5,
    ears: (trot ? 0.65 : 0.4) + 0.095 * sin(2 * a - 0.8),
    flat: trot ? 0.32 : 0.08,
    whiskers: 0.1 * sin(3 * a),
    tail: 0.45 * sin(a),
  };
}

// Sweep the rug with his nose. Shift weight onto one paw, then the
// other. Whiskers brush forward and his ears perk up at the end.
function tracking(t) {
  const p = (t % forage) / forage;
  const down = smooth(p * 6) * smooth((1 - p) * 6);
  const scan = down * sin(2 * PI * p);
  const sniff = 0.5 - 0.5 * cos(12 * PI * p);
  return {
    ...low,
    dip: down * (5.5 + 1.25 * sniff),
    sway: -8 * scan,
    roll: 0.1 * scan,
    look: scan,
    twitch: sniff,
    whiskers: 0.3 * sniff + 0.16,
    flick: 0.32 * scan,
    ears: 0.22 + 0.45 * down,
    frontLeft: [3 * scan, max(0, 2 * scan)],
    frontRight: [-3 * scan, max(0, -2 * scan)],
  };
}

// Press the cheek forward and lower a seed into the hiding place.
// Unload the pouch on the viewer’s right first.
function hiding(t) {
  const cycle = ((t % stash) * 2) / stash;
  const p = cycle % 1;
  const release = smooth((p - 0.22) / 0.33);
  const reset = smooth((p - 0.78) / 0.22);
  const lower = smooth((p - 0.44) / 0.32) * (1 - reset);
  const holding = release * (1 - reset);
  const left = cycle < 1 ? 1 : 1 - release;
  const right = cycle < 1 ? 1 - release : 0;
  const press = sin(PI * p);
  return {
    ...rest,
    puff: 0.8 * (left + right),
    cheek: 0.8 * (right - left),
    hands: [12 - 7 * holding, 22 - 13 * lower, 23 + 3 * holding],
    reach: 1 - lower,
    pitch: 0.25 * lower,
    roll: (cycle < 1 ? 1 : -1) * press * 0.14,
    seed: release * (1 - smooth((p - 0.7) / 0.1)),
    seedLift: 1 - lower,
    seedReach: 4 * release,
    seedDrop: smooth((p - 0.5) / 0.16),
    eyes: lower > 0.8 ? 'closed' : 'open',
    mouth: 'none',
    brow: 'none',
  };
}

function moodPose(mood, t) {
  // A little flurry of twitches between long stretches of sleep.
  if (mood === 'dream') {
    const a = (2 * PI * t) / 1200;
    const flutter = sin(a * 4) * sin(a / 2) ** 2;
    return {
      ...moodPose('asleep', t),
      flick: 0.36 * flutter,
      kick: 3 + 3.2 * flutter,
      uneven: 2.6 * flutter,
      whiskers: 0.32 * flutter,
    };
  }
  if (mood === 'nest') {
    const a = (2 * PI * t) / pause;
    const pull = (1 - cos(a)) / 2;
    const pat = sin(5 * a) * pull;
    return {
      ...rest,
      bedding: 1 + pull,
      pitch: 0.24 + 0.12 * pull,
      hands: [8 - 3 * pull, 10 + 5 * pull, 25 - 4 * pull],
      reach: 0.45,
      uneven: 2.2 * pat,
      roll: 0.08 * sin(a),
      ears: 0.72,
      brow: 'none',
      mouth: 'none',
      eyes: pull > 0.8 ? 'closed' : 'open',
    };
  }
  if (mood === 'pancake') {
    const a = (2 * PI * t) / breath;
    return {
      ...low,
      sprawl: 1,
      squash: 0.8 + 0.022 * sin(a),
      dip: 4,
      ears: 1,
      flat: 0.6,
      eyes: 'closed',
      flick: 0.25 * max(0, cos(a)) ** 9,
      frontLeft: [4, 0],
      frontRight: [4, 0],
      hindLeft: [-5, 0],
      hindRight: [-5, 0],
    };
  }
  if (mood === 'beg') {
    const a = (2 * PI * t) / pause;
    const ask = sin(a) ** 2;
    return {
      ...rest,
      upright: 1,
      pitch: -0.16,
      roll: 0.09 * sin(a),
      hands: [8 + ask * 3, 18 + 9 * ask, 21],
      reach: ask,
      uneven: 2 * sin(3 * a),
      twitch: ask,
      ears: 0.24,
      flick: 0.2 * sin(a),
      mouth: 'smile',
      brow: 'none',
    };
  }
  if (mood === 'preen') {
    // Wash the belly, then pull one foot up for a lick.
    const a = (2 * PI * t) / pause;
    const foot = max(0, -sin(a));
    const wash = sin(6 * a);
    return {
      ...rest,
      pitch: 0.33 + 0.06 * wash,
      roll: -0.24 * foot,
      hands: [6, 14 + wash * 3 + 5 * foot, 22],
      sweep: -7 * foot,
      reach: 0.5,
      scratch: 0.7 * foot,
      ears: 0.84,
      flick: 0.1 * wash,
      eyes: 'closed',
      mouth: 'none',
      brow: 'none',
    };
  }
  if (mood === 'recover') {
    // Stop still, catch his breath and listen before setting off again.
    const p = (t % pause) / pause;
    const beat = sin(8 * PI * p);
    return {
      ...low,
      squash: 1 + 0.058 * beat * (1 - p),
      dip: -1 + 1.6 * beat * (1 - p),
      twitch: max(0, beat),
      flex: -2.6 * exp(-12 * p),
      ears: 0.2 + 0.48 * exp(-8 * p),
      flick: 0.33 * max(0, -beat) ** 6,
    };
  }
  if (mood === 'pivot' || mood === 'pivotFull') {
    const a = (2 * PI * t) / shuffle;
    const paw = (wave) => [1.7 * wave, 3.4 * max(0, wave)];
    return {
      ...low,
      frontLeft: paw(sin(a)),
      frontRight: paw(-sin(a)),
      hindLeft: paw(-sin(a)),
      hindRight: paw(sin(a)),
      dip: 1.6 + cos(2 * a),
      sway: 2 * sin(a),
      ears: 0.52,
      whiskers: 0.25,
      twitch: max(0, cos(a)),
      puff: mood === 'pivotFull' ? 1.55 : 0,
    };
  }
  if (mood === 'forage') return tracking(t);
  if (mood === 'stash') return hiding(t);
  if (mood === 'pouch') return pocket(t);
  if (mood === 'stare') {
    // Two quick sniffs and a long pause. Even the whiskers stay still.
    const p = t % twitch;
    const sniff = (start) =>
      p > start && p < start + 200 ? sin((PI * (p - start)) / 200) : 0;
    return {
      ...rest,
      hands: [5, 17, 22],
      pitch: -0.13,
      brow: 'none',
      mouth: 'none',
      twitch: sniff(100) + 0.85 * sniff(400),
    };
  }
  if (mood === 'curl' || mood === 'loaf') {
    const a = (2 * PI * t) / breath;
    const curled = mood === 'curl';
    return {
      ...rest,
      squash: (curled ? 0.93 : 0.82) + 0.028 * sin(a),
      loll: curled ? -1.18 : 0,
      recline: curled ? 0.25 : 0,
      roll: curled ? 0.29 : -0.1,
      pitch: (curled ? 0.38 : 0.22) + 0.035 * cos(a),
      ears: 0.94 + 0.18 * max(0, sin(a)) ** 12,
      flat: 0.52,
      hands: curled ? [6, 22, 25] : [5, 13, 24],
      kick: curled ? 7 : 0,
      reach: 1,
      eyes: 'closed',
      brow: 'none',
      mouth: 'none',
    };
  }
  if (mood === 'scrub') {
    // Lick both paws, then wipe one ear at a time.
    const phase = ((t % scrub) / scrub) * 2;
    const side = phase < 1 ? -1 : 1;
    const p = phase % 1;
    const wipe = sin(PI * smooth((p - 0.22) / 0.78));
    return {
      ...rest,
      pitch: 0.18,
      roll: -side * wipe * 0.22,
      sweep: side * wipe * 7,
      hands: [4.5 + 6 * wipe, 22 + 5 * wipe, 25 - 6 * wipe],
      uneven: side * wipe * 9,
      reach: 1,
      ears: 0.42 + wipe * 0.48,
      brow: 'none',
      eyes: wipe > 0.1 ? 'closed' : 'half',
      mouth: p < 0.22 ? 'gasp' : 'none',
    };
  }
  if (mood === 'scratch') {
    // Sit back on one haunch and scratch the cheek in a flurry of kicks.
    const p = (t % itch) / itch;
    const lift = smooth(p / 0.2) * smooth((1 - p) / 0.2);
    const beat = sin(10 * PI * p);
    return {
      ...rest,
      scratch: lift * (0.86 + beat * 0.14),
      roll: -0.28 * lift,
      ears: 0.58 + 0.25 * beat * lift,
      hands: [6, 15, 22],
      whiskers: 0.28 * beat,
      brow: 'none',
      eyes: lift > 0.5 ? 'squeezed' : 'open',
      mouth: 'none',
    };
  }
  if (mood === 'dig') {
    const a = (2 * PI * t) / scoop;
    return {
      ...rest,
      gait: 1,
      pitch: 0.46 + 0.08 * cos(2 * a),
      roll: 0.08 * sin(a),
      chin: 2,
      ears: 0.85,
      flat: 0.4,
      hands: [8, 10, 23],
      stride: sin(a),
      uneven: 5 * cos(a),
      tail: cos(2 * a),
      brow: 'none',
      mouth: 'none',
    };
  }
  if (travelling(mood)) return moving(mood, t);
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
      compression: sin(a),
      flick: 0.22 * cos(a),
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
      hop: 5 * max(0, sin((PI * t) / 260)) * Number(t < 260),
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
  if (mood === 'sniff') {
    // Up on his hind legs with one paw lifted, testing the air
    const a = (2 * PI * t) / whiff;
    return {
      ...rest,
      upright: 1,
      squash: 1.06 + 0.012 * sin(4 * a),
      pitch: -0.08,
      ears: 0.19,
      flick: 0.23 * sin(a) ** 7,
      twitch: max(0, sin(4 * a)),
      roll: 0.065 * sin(a),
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
      hop: 7 * max(0, sin((PI * t) / 300)) * Number(t < 300),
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
export const sleeping = (mood) =>
  mood === 'asleep' ||
  mood === 'curl' ||
  mood === 'loaf' ||
  mood === 'dream' ||
  mood === 'pancake';

/** Blend out of the previous mood so limbs travel instead of jumping. */
export function plushPose(mood, age, from, curve = 0) {
  const pose = moodPose(mood, age);
  pose.curve = curve;
  // Flopping over takes longer than a change of expression.
  const changingStance =
    from && (from.low !== pose.low || from.upright !== pose.upright);
  const k = smooth(
    age / (sleeping(mood) ? settle : changingStance ? 240 : 160),
  );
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
  columns = 16,
  headings = 24,
  anchor = [40, 62];
const paces = 12,
  strides = 4;
const strideFrames = (mood) =>
  mood === 'pivot' || mood === 'pivotFull'
    ? strides
    : travel[mood] === amble
      ? 12
      : 8;
/** The way he faces at each end of the keyboard, and behind the mouse. */
export const typing = [-PI / 4, (3 * PI) / 4],
  shoving = PI / 4;
/** The way he faces on the couch, as seen from the far corner of the room. */
const lounging = -PI / 4;
const spread = (count, length) =>
  Array.from({ length: count }, (_, i) => (i * length) / count);
const quiet = {
  dream: 1200,
  nest: pause,
  pancake: breath,
  preen: pause,
  recover: pause,
  beg: pause,
};
const loops = {
  ...Object.fromEntries(
    Object.entries(quiet).map(([key, ms]) => [key, spread(20, ms)]),
  ),
  forage: spread(24, forage),
  stash: spread(24, stash),
  curl: spread(8, breath),
  loaf: spread(8, breath),
  stare: [0, 200],
  pouch: spread(36, snack),
  scrub: spread(16, scrub),
  scratch: spread(20, itch),
  dig: spread(8, scoop),
  sunbathe: spread(16, 2 * breath),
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
  shove: spread(4, shove),
};
const periods = {
  ...quiet,
  forage,
  stash,
  curl: breath,
  loaf: breath,
  pouch: snack,
  scrub,
  scratch: itch,
  dig: scoop,
  sunbathe: 2 * breath,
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
  shove,
};
// When he stops and rises to sniff the air we can still turn around him.
const directional = {
  ...travel,
  sniff: whiff,
  happy: nuzzle,
  pivot: shuffle,
  pivotFull: shuffle,
};
export const facing = {
  stare: 0,
  pouch: 0.12,
  forage: -0.89,
  stash: 0.48,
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
  ...Object.entries(directional).flatMap(([mood, period]) =>
    spread(strideFrames(mood), period).flatMap((age) =>
      Array.from({ length: paces }, (_, i) => ({
        mood,
        age,
        yaw: restYaw + (i * 2 * PI) / paces,
      })),
    ),
  ),
  ...typing.flatMap((yaw) =>
    spread(strides, tap).map((age) => ({ mood: 'type', age, yaw })),
  ),
  // The same show, watched from the couch
  ...['watch', 'wow'].flatMap((mood) =>
    loops[mood].map((age) => ({ mood, age, yaw: lounging })),
  ),
];
// Bent walking tracks need a different reach on each side. The loaded
// return leg always takes the same bend. Keep straight poses for the catalog.
const bends = new Map();
for (const [mood, curve] of /** @type {[string, number][]} */ ([
  ['walk', 1],
  ['walk', -1],
  ['carrySeeds', 1],
])) {
  bends.set(mood + curve, cells.length);
  cells.push(
    ...cells
      .filter((c) => c.mood === mood && !c.curve)
      .map((c) => ({ ...c, curve })),
  );
}
const first = (mood, yaw) =>
  cells.findIndex((c) => c.mood === mood && (yaw ?? c.yaw) === c.yaw);
const wrap = (i, n) => ((i % n) + n) % n;
const frame = (age, period, count) =>
  wrap(Math.round((age / period) * count), count);

/** Pick the sheet cell for a mood and the way he faces. */
export function spriteCell(mood, age, yaw = restYaw, curve = 0) {
  const turned = (count) =>
    wrap(Math.round(((yaw - restYaw) * count) / (2 * PI)), count);
  if (mood === 'startled' || mood === 'braced')
    return first(mood) + turned(headings);
  if (Object.hasOwn(directional, mood))
    return (
      (bends.get(mood + curve) ?? first(mood)) +
      paces * frame(age, directional[mood], strideFrames(mood)) +
      turned(paces)
    );
  if (mood === 'type')
    return (
      first(mood) +
      (cos(yaw - typing[0]) > 0 ? 0 : strides) +
      frame(age, tap, strides)
    );
  if (mood === 'stare') {
    const t = age % twitch;
    return first(mood) + Number((t >= 150 && t < 250) || (t >= 450 && t < 550));
  }
  if (mood === 'cross') {
    const beat = sin((2 * PI * age) / stamp);
    return (
      first(mood) + (age >= huff ? 3 : beat > 0.5 ? 1 : beat < -0.5 ? 2 : 0)
    );
  }
  const side =
    (mood === 'watch' || mood === 'wow') && cos(yaw - lounging) > 0.9
      ? lounging
      : undefined;
  if (mood === 'wow') return first(mood, side) + Number(age > 300);
  const ages = loops[mood];
  // Don't round up to the first frame with full cheeks before he leaves.
  if (mood === 'stash')
    return first(mood) + Math.floor(((age % stash) / stash) * ages.length);
  if (mood === 'sigh') {
    let i = ages.length - 1;
    while (ages[i] > age) i--;
    return first(mood) + i;
  }
  return first(mood, side) + frame(age, periods[mood], ages.length);
}
