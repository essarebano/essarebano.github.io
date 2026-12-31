import { chairPose, launch } from './chair.js';
import { breath, dizzyLoop, sleeping, touchdown } from './hamster/mood.js';

// Particles are a pure function of time, so both rooms show the same burst
// and a paused or late frame never loses count. Positions are room pixels
// from the middle of the chair: u to the right, d towards you and h up.
const { sin, cos, PI, floor, max } = Math;
const noise = (i, k = 0) => {
  const n = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - floor(n);
};
const out = (p) => 1 - (1 - p) ** 3;
const smoke = [
  ['#fff3d6', '#e5b596'],
  ['#ffe3bd', '#d39c84'],
  ['#f6cfae', '#b98078'],
];
const dust = [
  ['#ffd9a3', '#cf8b63'],
  ['#f2b985', '#b06a55'],
];
const embers = ['#fff3a8', '#ffd25c', '#ff9d3f', '#f2603a'];

// Clouds leave the casters in a ring, then thin out from the edges.
function ring(list, t, { count, delay, life, near, far, rise, size, tones }) {
  for (let i = 0; i < count; i++) {
    const p = (t - noise(i, 1) * delay) / (life * (0.65 + 0.35 * noise(i, 2)));
    if (p < 0 || p >= 1) continue;
    const a = ((i + 0.6 * noise(i, 3)) / count) * 2 * PI;
    const r = near + (far - near) * out(p) * (0.6 + 0.4 * noise(i, 4));
    const [color, shade] = tones[i % tones.length];
    list.push({
      u: r * cos(a),
      d: r * sin(a),
      h: 2 + rise * p * noise(i, 5),
      size:
        size * (0.6 + 0.4 * noise(i, 6)) * Math.min(1, p * 6) * (1 - p ** 3),
      color,
      shade,
    });
  }
}

export function effects(motion, now) {
  const puffs = [],
    sparks = [];
  if (motion?.kind !== 'flight') return { puffs, sparks };
  const t = now - motion.start;
  // Steam leaks while the seat squats, then the launch throws it outwards.
  ring(puffs, t - 80, {
    count: 9,
    delay: 220,
    life: 420,
    near: 8,
    far: 34,
    rise: 6,
    size: 4,
    tones: smoke,
  });
  ring(puffs, t - launch + 20, {
    count: 30,
    delay: 160,
    life: 900,
    near: 6,
    far: 72,
    rise: 24,
    size: 9,
    tones: smoke,
  });
  ring(puffs, t - launch - 60, {
    count: 16,
    delay: 380,
    life: 760,
    near: 0,
    far: 38,
    rise: 34,
    size: 8,
    tones: smoke,
  });
  // Embers stream from the post for as long as it holds the chair up.
  const gap = 14;
  const latest = floor((Math.min(t, touchdown - 120) - launch) / gap);
  for (let i = max(0, latest - 42); i <= latest; i++) {
    const born = launch + i * gap;
    const hot = born < 1300 || born > 3000;
    const life = (hot ? 560 : 380) * (0.6 + 0.4 * noise(i, 7));
    const p = (t - born) / life;
    if (p < 0 || p >= 1) continue;
    const a = noise(i, 8) * 2 * PI,
      r = 3 + 16 * p * noise(i, 9);
    const h = chairPose(motion, motion.start + born).lift - 2 - 46 * p;
    if (h < 0) continue;
    sparks.push({
      u: r * cos(a),
      d: r * sin(a),
      h,
      size: hot && p < 0.5 ? 4 : p < 0.5 ? 3 : p < 0.8 ? 2 : 1,
      color: embers[floor(p * embers.length)],
    });
  }
  // Touching down kicks up a low ring of dust and a few bouncing crumbs.
  ring(puffs, t - touchdown, {
    count: 26,
    delay: 60,
    life: 850,
    near: 20,
    far: 84,
    rise: 9,
    size: 7,
    tones: dust,
  });
  const fallen = t - touchdown;
  for (let i = 0; i < 14; i++) {
    const p = fallen / (380 + 200 * noise(i, 10));
    if (p < 0 || p >= 1) continue;
    const a = noise(i, 11) * 2 * PI,
      r = 22 + 48 * p;
    sparks.push({
      u: r * cos(a),
      d: r * sin(a),
      h: 4 + (16 + 14 * noise(i, 12)) * sin(PI * p),
      size: p < 0.6 ? 2 : 1,
      color: embers[i % 3],
    });
  }
  return { puffs, sparks };
}

const heart = [
  '.##.##.',
  '#######',
  '#######',
  '.#####.',
  '..###..',
  '...#...',
];
const order = ['##', '##', '##', '##', '..', '##'];
const star = ['..#..', '..#..', '#####', '.###.', '.#.#.'];
const smallStar = ['.#.', '###', '.#.'];
const temper = ['.#.#.', '##.##', '.....', '##.##', '.#.#.'];
const z = ['####', '..#.', '.#..', '####'];
const smallZ = ['###', '.#.', '###'];
const breathOut = [
  ['.##.', '####', '####', '.##.'],
  ['.#.', '###', '.#.'],
  ['##', '##'],
];

/** Little signs above the plush, measured from his seat. */
export function marks({ mood, age }) {
  const signs = [];
  const add = (rows, u, h, color) => signs.push({ rows, u, h, color });
  if (mood === 'happy')
    for (let i = 0; i < 3; i++) {
      const p = (age - 330 * i) / 1200;
      if (p >= 0 && p < 1)
        add(heart, (i - 1) * 15 + sin(p * 6) * 3, 40 + p * 25, '#ff6387');
    }
  if (mood === 'boss') add(order, 18, 48 + 3 * sin(age / 180), '#ffdf68');
  if (sleeping(mood))
    for (const [rows, start] of /** @type {[string[], number][]} */ ([
      [smallZ, 0.1],
      [z, 0.42],
    ])) {
      const p = ((age / breath + 1 - start) % 1) / 0.5;
      if (age / breath > start && p < 1)
        add(rows, 20 + 6 * p + 2 * sin(p * 7), 36 + 20 * p, '#fff1c4');
    }
  if ((mood === 'startled' || mood === 'wow') && age < 520) {
    const reach = 5 * out(Math.min(1, age / 200));
    for (const [u, h, rows] of /** @type {[number, number, string[]][]} */ ([
      [-21, 42, ['#..', '.#.', '..#']],
      [0, 52, ['#', '#', '#', '#']],
      [21, 42, ['..#', '.#.', '#..']],
    ]))
      add(rows, u + Math.sign(u) * reach, h + reach, '#fff3a8');
  }
  // His temper throbs over one ear while he stamps.
  if ((mood === 'cross' && age < 2640) || (mood === 'glare' && age < 1700))
    add(temper, 19, 41 + (age % 440 < 220 ? 1 : 0), '#ff5f56');
  if (mood === 'dizzy')
    for (let i = 0; i < 3; i++) {
      const a = 2 * PI * ((age / dizzyLoop) * 0.8 + i / 3);
      // The far side of the orbit is smaller and dimmer.
      const close = sin(a) > -0.3;
      add(
        close ? star : smallStar,
        3 + 23 * cos(a),
        45 - 6 * sin(a),
        close ? '#ffe45e' : '#e9a94a',
      );
    }
  if (mood === 'sigh')
    breathOut.forEach((rows, i) => {
      const p = (age - 720 - i * 130) / 750;
      if (p > 0 && p < 1)
        add(
          p > 0.7 ? breathOut[2] : rows,
          13 + 20 * out(p),
          20 - 3 * p,
          '#fff4dc',
        );
    });
  return signs;
}
