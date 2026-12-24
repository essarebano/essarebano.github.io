import { chance, packed, type Color, type List, type Heading } from './list.ts';
import { curve, mix } from './palette.ts';

export type Role =
  | 'student'
  | 'office'
  | 'nurse'
  | 'casual'
  | 'elder'
  | 'jogger'
  | 'taho'
  | 'sweeper'
  | 'builder'
  | 'enforcer'
  | 'guard'
  | 'dogStroller'
  | 'dogWalker'
  | 'cyclist'
  | 'runner'
  | 'child'
  | 'band'
  | 'dancer'
  | 'artist';

type Extra =
  | 'backpack'
  | 'bag'
  | 'ecobag'
  | 'cap'
  | 'hijab'
  | 'mask'
  | 'headphones'
  | 'vest'
  | 'hardHat'
  | 'peaked'
  | 'straw'
  | 'bib'
  | 'umbrella'
  | 'santa'
  | 'plume'
  | 'flowers'
  | 'lanyard';

export interface Look {
  skin: Color;
  hair: Color;
  top: Color;
  legs: Color;
  shoes: Color;
  /** One more color for a bag, cap or umbrella */
  accent: Color;
  longHair: boolean;
  skirt: boolean;
  extras: Extra[];
  /** People are not all one height. */
  tall: number;
}

const palette = (...colors: string[]) => colors.map(packed);
const skins = palette('#c98d62', '#a86f4a', '#dba579', '#8f5c3c');
// Mostly dark hair, with a few dyed heads
const hairs = palette(
  '#231b1f',
  '#2f2323',
  '#3d2a22',
  '#1d1a22',
  '#2a2024',
  '#8a4b2a',
  '#b9803f',
  '#7a3f73',
);
const bright = palette(
  '#e8574a',
  '#f2b63c',
  '#3f8fd0',
  '#4cae7c',
  '#d96aa8',
  '#f4f0e4',
);
const dark = palette('#33405e', '#26303f', '#5b5148');
const barong = palette('#fbf6e6', '#cfe0f2', '#f3dfe4', '#e6e9ee');
const [wandStop, wandGo] = palette('#ff4a2e', '#46e07c');
const umbrellas = palette(
  '#d96aa8',
  '#f4f0e4',
  '#7a4fa3',
  '#e8574a',
  '#2f7fc4',
  '#f2b63c',
  '#3fa866',
  '#2b2f3a',
);
const [white, black, navy, lime, orange, steel, wood, gold, red, pink] =
  palette(
    '#fbfaf5',
    '#22252e',
    '#26407c',
    '#cdea45',
    '#f58a2d',
    '#aab2bc',
    '#8a5a3a',
    '#f2c23e',
    '#d8322f',
    '#ff5fa2',
  );

/** What someone wears. The same seed always gives the same person. */
export function look(role: Role, seed: number, festive = false): Look {
  const pick = (from: Color[], salt: number) =>
    from[Math.floor(chance(seed + salt) * from.length)];
  const woman = chance(seed + 0.7) > 0.5;
  const skin = pick(skins, 0.1);
  const base: Look = {
    skin,
    hair: pick(hairs, 0.4),
    top: pick(bright, 0.2),
    legs: pick(dark, 0.3),
    shoes: black,
    accent: pick(bright, 0.5),
    longHair: woman,
    skirt: false,
    extras: [],
    tall: 0.93 + chance(seed + 0.15) * 0.14,
  };
  const santa: Extra[] = festive && chance(seed + 0.25) > 0.86 ? ['santa'] : [];

  switch (role) {
    case 'student':
      // White uniform, colored skirt or trousers, and a full backpack
      return {
        ...base,
        top: white,
        legs: pick(palette('#2c4f9e', '#8c2f3b', '#2f6b4a'), 0.35),
        skirt: woman,
        extras: ['backpack', ...santa],
        tall: 0.82 + chance(seed + 0.15) * 0.14,
      };
    case 'office':
      return {
        ...base,
        top: chance(seed + 0.6) > 0.6 ? pick(dark, 0.9) : pick(barong, 0.2),
        skirt: woman && chance(seed + 0.65) > 0.4,
        accent: pick(palette('#4a3428', '#22252e', '#8c2f3b'), 0.8),
        extras: ['bag', 'lanyard', ...santa],
      };
    case 'nurse':
      return {
        ...base,
        top: packed('#7fd0cb'),
        legs: packed('#7fd0cb'),
        shoes: white,
      };
    case 'elder':
      // An umbrella keeps off the sun and the rain.
      return {
        ...base,
        hair: packed('#c9c4c0'),
        legs: pick(bright, 0.3),
        skirt: woman,
        extras: ['umbrella'],
        tall: 0.88,
      };
    case 'jogger':
      return {
        ...base,
        shoes: white,
        skirt: true,
        extras: woman ? [] : ['cap'],
      };
    case 'cyclist':
      return { ...base, accent: pick(bright, 0.6), extras: ['cap'] };
    case 'dogWalker':
      return { ...base, skirt: chance(seed + 0.6) > 0.5, shoes: white };
    case 'taho':
      return { ...base, legs: packed('#4d5a72'), extras: ['straw'] };
    case 'sweeper':
      return {
        ...base,
        top: red,
        legs: packed('#4d5a72'),
        extras: ['straw', 'vest'],
      };
    case 'builder':
      return {
        ...base,
        top: orange,
        legs: packed('#46618c'),
        extras: ['hardHat', 'vest'],
      };
    case 'dogStroller':
      return { ...base, top: pick(barong, 0.2), shoes: white };
    case 'guard':
      return { ...base, top: white, legs: navy, extras: ['peaked'] };
    case 'enforcer':
      return {
        ...base,
        top: packed('#7fb2e8'),
        legs: navy,
        extras: ['peaked', 'vest'],
      };
    case 'runner':
      return {
        ...base,
        skirt: true,
        shoes: pick(bright, 0.8),
        extras: chance(seed + 0.5) > 0.5 ? ['bib', 'cap'] : ['bib'],
      };
    case 'child':
      return {
        ...base,
        legs: pick(bright, 0.6),
        skirt: true,
        shoes: white,
        extras: santa,
        tall: 0.66,
      };
    case 'band':
      return { ...base, top: red, legs: white, extras: ['plume'] };
    case 'dancer': {
      const dress = pick(
        palette('#ff5fa2', '#ffc14d', '#4fd0b8', '#a46bff'),
        0.2,
      );
      return {
        ...base,
        top: dress,
        legs: dress,
        longHair: true,
        skirt: true,
        extras: ['flowers'],
      };
    }
    case 'artist':
      return {
        ...base,
        top: pick(palette('#22252e', '#8c2f3b', '#3d6fb0', '#e9e4d8'), 0.2),
        legs: black,
        shoes: white,
      };
    default: {
      // Ordinary clothes, mixed freely so that few people look alike
      const extra = (
        [
          'hijab',
          'cap',
          'cap',
          'headphones',
          'mask',
          'ecobag',
          'ecobag',
          'backpack',
          undefined,
          undefined,
        ] as const
      )[Math.floor(chance(seed + 0.9) * 10)];
      return {
        ...base,
        top: chance(seed + 0.45) > 0.3 ? pick(bright, 0.2) : pick(barong, 0.2),
        legs: chance(seed + 0.55) > 0.3 ? pick(dark, 0.3) : pick(bright, 0.75),
        skirt: chance(seed + 0.8) > 0.55,
        shoes: chance(seed + 0.85) > 0.5 ? white : black,
        extras: extra ? [extra] : santa,
      };
    }
  }
}

/** Umbrellas open one after another, as each person has had enough. */
export const shelter = (seed: number, weather: number) =>
  Math.min(1, Math.max(0, (weather - 0.15 - chance(seed + 0.19) * 0.6) / 0.14));

/**
 * How someone deals with the weather. A bag held overhead means that they
 * forgot their umbrella and run for it.
 */
export type Cover = 'umbrella' | 'bag' | 'raincoat' | undefined;
export function coverOf(
  role: Role,
  seed: number,
  rain: number,
  heat: number,
): Cover {
  const plans = chance(seed + 0.27);
  const wet = shelter(seed, rain) > 0;
  if (!wet && !shelter(seed, heat)) return;
  switch (role) {
    case 'enforcer':
    case 'guard':
    case 'sweeper':
    case 'taho':
    case 'cyclist':
      return wet ? 'raincoat' : undefined;
    case 'elder':
    case 'dogStroller':
      return 'umbrella';
    case 'student':
    case 'office':
    case 'nurse':
    case 'casual':
    case 'child':
      if (wet) return plans > 0.72 ? 'bag' : 'umbrella';
      return plans > 0.9 ? 'bag' : plans < 0.5 ? 'umbrella' : undefined;
    default:
      return;
  }
}

export type Pose =
  | 'stand'
  | 'walk'
  | 'run'
  | 'sit'
  | 'cheer'
  | 'ride'
  /** One arm up, to hold traffic */
  | 'halt'
  /** One arm swings, to let traffic through */
  | 'direct'
  /** Sits and waves with one hand */
  | 'wave'
  /** Leans forward with both arms, behind a car */
  | 'push';
export interface Place {
  x: number;
  y?: number;
  z: number;
  heading?: Heading;
  /** What is left of the direction between two headings, in radians */
  slant?: number;
}

/** Draws someone about 11 units tall. Phase counts steps. */
export function drawPerson(
  list: List,
  wear: Look,
  { x, y = 0, z, heading = 0, slant = 0 }: Place,
  pose: Pose = 'stand',
  phase = 0,
  cover: Cover = undefined,
  seed = 0,
  /** How far the umbrella is open */
  open = 1,
) {
  const { tall, skin, hair, top, legs, extras } = wear;
  const raised = pose === 'cheer' || cover === 'bag';
  const turn = phase * Math.PI * 2;
  const swing = Math.sin(turn);
  const running = pose === 'run';
  const pushing = pose === 'push';
  const seated = pose === 'sit' || pose === 'wave';
  const moving = running || pushing || pose === 'walk';
  const hop = running ? Math.abs(swing) * 0.9 : 0;
  const leg = 4.6 * tall;
  const hip = seated ? 1.4 : pose === 'ride' ? 5.2 : leg + hop;
  const cloth = wear.skirt ? skin : legs;
  list.at(x, y, z, heading, slant);
  for (const side of [-1, 1])
    if (seated) {
      list.slope(1.8, hip - 1.1, side, 4, 1.4, 1.4, cloth, 0.96, 0.9);
      list.box(3.9, hip - 1.1, side, 1, 1.9, 1.3, wear.shoes);
    } else if (pose === 'ride') {
      // Bent at the knee, with the feet below the seat
      list.bar(0, hip + 0.7, side, 2.6, hip, side * 1.5, 1.5, cloth);
      list.bar(1.1, hip - 3.6, side * 1.5, 2.6, hip, side * 1.5, 1.2, cloth);
      list.box(1.6, hip - 4, side * 1.5, 2, 0.8, 1.1, wear.shoes);
    } else {
      // One foot lifts and swings forward while the other pushes back.
      const step = moving ? swing * side * (running ? 2.4 : 1.6) : 0;
      const lift = moving
        ? Math.max(0, Math.cos(turn) * side) * (running ? 1.8 : 0.8) + hop * 0.4
        : 0;
      list.slope(
        step,
        lift + 0.4,
        side * 0.95,
        1.2,
        hip - lift,
        1.2,
        cloth,
        1.4,
        1.35,
        -step,
      );
      list.box(step + 0.45, lift, side * 0.95, 2.2, 0.9, 1.3, wear.shoes);
    }
  if (wear.skirt && !seated && pose !== 'ride')
    list.slope(0, hip - 1.6, 0, 3.3, 2.4, 4, legs, 0.72, 0.8);
  const body = 3.9 * tall;
  const bend = pushing ? 1.8 : pose === 'ride' ? 1.1 : running ? 0.7 : 0;
  // Narrow at the waist and wide at the shoulders
  list.slope(0, hip, 0, 2.1, body, 2.9, top, 1.1, 1.4, bend);
  const neck = hip + body;
  const shoulder = neck - 0.5;
  for (const side of [-1, 1]) {
    // One arm of an enforcer holds the light wand.
    if (side < 0 && (pose === 'halt' || pose === 'direct')) continue;
    const z = side * 2.4;
    if (raised) {
      const up = shoulder + 1.8 + swing * 0.7;
      list.bar(bend, shoulder, z, 0.5, up, side * 2.9, 1.1, top);
      list.bar(0.5, up, side * 2.9, 0.8, up + 2.1, side * 2.4, 0.9, skin);
    } else if (pose === 'wave' && side < 0) {
      const wave = side * 3 + swing * 1.6;
      list.bar(bend, shoulder, z, 0.4, shoulder + 1.6, side * 3, 1.1, top);
      list.bar(0.4, shoulder + 1.6, side * 3, 0.6, shoulder + 4, wave, 1, skin);
    } else if (pushing) {
      list.bar(bend, shoulder, z, 3, shoulder - 0.8, side * 2, 1.1, top);
      list.bar(
        3,
        shoulder - 0.8,
        side * 2,
        4.8,
        shoulder - 0.6,
        side * 2,
        1,
        skin,
      );
    } else if (pose === 'ride') {
      list.bar(bend, shoulder, z, 1.9, shoulder - 1.7, z, 1.1, top);
      list.bar(
        1.9,
        shoulder - 1.7,
        z,
        3.6,
        shoulder - 2,
        side * 1.9,
        0.9,
        skin,
      );
    } else {
      const reach = moving ? -swing * side * (running ? 2 : 1.5) : 0;
      const elbow = shoulder - 1.8 * tall;
      list.bar(
        bend,
        shoulder,
        z,
        bend + reach * 0.4,
        elbow,
        side * 2.6,
        1.1,
        top,
      );
      list.bar(
        bend + reach * 0.4,
        elbow,
        side * 2.6,
        bend + reach + (running ? 1 : 0),
        elbow - (running ? 0.8 : 1.9) * tall,
        side * 2.5,
        0.9,
        skin,
      );
    }
  }
  // Everything on the head follows the way that the body bends.
  const head = bend * 1.1;
  const covered = extras.includes('hijab');
  list.ball(head + 0.15, neck, 0, 2.6, 2.9, 2.5, skin);
  if (!covered) {
    list.ball(head - 0.3, neck + 0.9, 0, 2.8, 2.3, 2.9, hair);
    if (wear.longHair)
      list.slope(head - 1.2, neck - 1.2, 0, 1, 3.4, 2.4, hair, 1, 1.1);
  }

  for (const extra of extras)
    switch (extra) {
      case 'backpack':
        list.slope(-1.9, hip + 0.5, 0, 1.8, 3.3, 2.8, wear.accent, 0.6, 0.85);
        break;
      case 'bag':
        list.box(0.3, hip - 1.2, 3, 2.8, 2, 0.8, wear.accent);
        list.bar(0.3, hip + 0.8, 3, 0, shoulder, 1.6, 0.35, wear.accent);
        break;
      case 'ecobag':
        list.slope(0.3, hip - 2, 3, 1.8, 2.8, 0.9, wear.accent, 1.2, 1.2);
        break;
      case 'lanyard':
        list.box(1.25, hip + 0.8, 0, 0.4, 1.6, 0.9, white);
        break;
      case 'cap':
        list.ball(head - 0.1, neck + 1.6, 0, 3, 1.9, 3, wear.accent);
        list.box(head + 1.7, neck + 2, 0, 1.5, 0.4, 2, wear.accent);
        break;
      case 'hijab':
        list.ball(head - 0.25, neck - 0.3, 0, 3, 3.6, 3.1, wear.accent);
        list.slope(0, neck - 1.4, 0, 2.8, 1.6, 4, wear.accent, 0.7, 0.6);
        list.ball(head + 0.5, neck + 0.4, 0, 2, 2.1, 1.9, skin);
        break;
      case 'headphones':
        for (const side of [-1.4, 1.4])
          list.box(head, neck + 0.8, side, 1.1, 1.3, 0.6, black);
        list.box(head, neck + 2.9, 0, 0.7, 0.5, 3, black);
        break;
      case 'mask':
        list.box(head + 1.2, neck + 0.3, 0, 0.6, 1, 1.9, packed('#cfe3f2'));
        break;
      case 'vest':
        list.slope(
          0,
          hip + 0.5,
          0,
          2.6,
          2.6,
          3.3,
          lime,
          1.02,
          1.25,
          bend * 0.7,
        );
        break;
      case 'hardHat':
        list.ball(head + 0.1, neck + 1.4, 0, 3.2, 2.4, 3.2, gold);
        list.tube(head + 0.4, neck + 2, 0, 4, 0.4, 3.7, gold);
        break;
      case 'peaked':
        list.tube(head, neck + 1.9, 0, 2.9, 1.2, 2.9, navy, 'y', 1.25);
        list.box(head + 1.6, neck + 1.8, 0, 1.2, 0.4, 2, black);
        break;
      case 'straw':
        list.tube(
          head,
          neck + 1.8,
          0,
          5.4,
          1.8,
          5.4,
          packed('#d9bd7a'),
          'y',
          0.3,
        );
        break;
      case 'bib':
        list.box(1.25 + bend * 0.4, hip + 0.9, 0, 0.5, 1.8, 2.3, white);
        break;
      case 'santa':
        list.tube(head, neck + 1.9, 0, 3.2, 0.8, 3.2, white);
        list.tube(head, neck + 2.6, 0, 2.8, 2.4, 2.8, red, 'y', 0.2, 0, -1.4);
        list.ball(head - 1.6, neck + 4.5, 0, 1.1, 1.1, 1.1, white);
        break;
      case 'plume':
        list.tube(head, neck + 1.9, 0, 2.8, 2.6, 2.8, red, 'y', 1.1);
        list.tube(head + 0.5, neck + 4.2, 0, 0.9, 2.4, 0.9, gold, 'y', 0.4);
        break;
      case 'flowers':
        list.tube(head, neck + 2.2, 0, 3.2, 0.9, 3.2, pink, 'y', 0.9);
        break;
      case 'umbrella':
        if (!cover) drawUmbrella(list, neck, wear.accent);
        break;
    }
  if (pose === 'halt') {
    list.bar(0, shoulder, -2.4, 0.7, shoulder + 4, -2.6, 1.1, skin);
    list.tube(0.7, shoulder + 4, -2.6, 1.3, 5, 1.3, wandStop, 'y', 0.8, 0.9);
  } else if (pose === 'direct') {
    const [px, pz] = [1.6 + swing * 1.8, -2.8 - Math.cos(turn)];
    list.bar(0, shoulder, -2.4, px, shoulder + 1.6, pz, 1.1, skin);
    list.bar(
      px,
      shoulder + 1.6,
      pz,
      px + 1 + swing * 3,
      shoulder + 5.4,
      pz,
      1.2,
      wandGo,
      0.9,
    );
  }
  if (cover === 'raincoat') {
    const from = hip - (seated || pose === 'ride' ? 0 : 2);
    list.slope(0, from, 0, 3.5, neck - from + 0.2, 4.6, gold, 0.8, 0.95, bend);
    if (pose !== 'ride')
      list.ball(head - 0.4, neck - 0.1, 0, 2.9, 3.4, 3.1, gold);
  } else if (cover === 'bag')
    list.box(0.4, neck + 3.6, 0, 3.8, 1.3, 3.2, wear.accent);
  else if (cover === 'umbrella' && !seated && !pushing && pose !== 'ride')
    drawUmbrella(
      list,
      neck,
      umbrellas[Math.floor(chance(seed + 0.33) * umbrellas.length)],
      open,
    );
  return { hip, neck, head };
}

/** The ribs fold down around the pole as it closes. */
function drawUmbrella(list: List, neck: number, cloth: Color, open = 1) {
  const wide = 1.4 + open * 8.4;
  const tall = 2.4 + (1 - open) * 2.6;
  list.tube(1, neck - 2.2, 1.6, 0.5, 7.4, 0.5, steel);
  list.tube(0.9, neck + 5.6 - tall, 1.2, wide, tall, wide, cloth, 'y', 0.08);
}

/** A small dog, at the feet of whoever owns it */
export function drawDog(
  list: List,
  { x, y = 0, z, heading = 0, slant = 0 }: Place,
  seed: number,
  phase = 0,
) {
  const fur = palette('#e8c690', '#f4efe4', '#a9713f', '#3b3130')[
    Math.floor(chance(seed + 0.55) * 4)
  ];
  const swing = Math.sin(phase * Math.PI * 2);
  list.at(x, y, z, heading, slant);
  for (const end of [-1.5, 1.5])
    for (const side of [-0.6, 0.6]) {
      const step = swing * Math.sign(side * end) * 0.8;
      list.slope(end + step, 0, side, 0.6, 1.9, 0.6, fur, 1.4, 1.3, -step);
    }
  list.tube(0, 1.4, 0, 4.2, 1.9, 1.9, fur, 'x', 1.1);
  list.slope(1.8, 2.4, 0, 1.4, 1.4, 1.4, fur, 0.8, 0.9, 0.7);
  list.ball(2.8, 2.9, 0, 2.1, 2, 2, fur);
  list.slope(3.9, 3, 0, 1.5, 1, 1, fur, 0.7, 0.8);
  list.box(4.6, 3.6, 0, 0.5, 0.5, 0.6, black);
  for (const side of [-0.8, 0.8])
    list.slope(2.3, 4.1, side, 0.8, 1.2, 0.6, packed('#6d4630'), 0.3, 0.6);
  list.slope(-2, 2.6, 0, 0.7, 1.9, 0.6, fur, 0.5, 0.5, -1, swing * 0.7);
}

/** A thin wheel with a hub, for anything that people push or ride */
export function drawWheel(
  list: List,
  x: number,
  z: number,
  size: number,
  wide: number,
  hub: Color = steel,
) {
  list.tube(x, 0, z, size, size, wide, black, 'z');
  list.tube(x, size * 0.27, z, size * 0.46, size * 0.46, wide + 0.3, hub, 'z');
}

/** What some people push, carry or ride */
export function drawGear(
  list: List,
  role: Role,
  wear: Look,
  place: Place,
  seed: number,
  phase: number,
) {
  const { x, y = 0, z, heading = 0, slant = 0 } = place;
  list.at(x, y, z, heading, slant);
  if (role === 'dogStroller') {
    // The dog rides in the baby stroller.
    for (const end of [4.4, 8.8])
      for (const side of [-1.7, 1.7]) drawWheel(list, end, side, 2, 0.6);
    for (const side of [-1.6, 1.6]) {
      list.bar(8.6, 1, side, 2.4, 6, side, 0.45, steel);
      list.bar(4.6, 1, side, 7.4, 3.4, side, 0.45, steel);
    }
    list.box(2.4, 5.8, 0, 0.6, 0.6, 3.6, black);
    list.slope(6.6, 2.6, 0, 4.8, 2.4, 3, wear.accent, 1.2, 1.2);
    // The hood shades the back half.
    list.slope(4.8, 5, 0, 2.6, 2.8, 3.6, wear.accent, 0.7, 0.8, 0.7);
    const fur =
      chance(seed + 0.55) > 0.5 ? packed('#f4efe4') : packed('#c98f52');
    list.ball(7.4, 4.6, 0, 2.3, 2.3, 2.2, fur);
    list.box(8.6, 5.2, 0, 0.7, 0.7, 0.8, black);
    for (const side of [-0.9, 0.9])
      list.slope(7, 6.4, side, 0.8, 1.1, 0.6, packed('#6d4630'), 0.3, 0.6);
  } else if (role === 'dogWalker') {
    list.bar(1.2, 4.4, 2.6, 6.4, 3.2, 2.2, 0.3, wear.accent);
    const [ahead, right] = [Math.cos(slant), Math.sin(slant)];
    // Forward and to the right of whoever holds the leash
    const [fx, fz] = [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ][heading];
    const dx = fx * 7.4 - fz * 2.2;
    const dz = fz * 7.4 + fx * 2.2;
    drawDog(
      list,
      {
        x: x + dx * ahead - dz * right,
        y,
        z: z + dx * right + dz * ahead,
        heading,
        slant,
      },
      seed,
      phase * 1.6,
    );
  } else if (role === 'taho') {
    // Two aluminum buckets on a shoulder pole
    list.box(0, 8.4, 0.6, 17, 0.6, 0.7, wood);
    for (const end of [-7.6, 7.6]) {
      for (const side of [-1.3, 1.3])
        list.bar(end + side, 5.6, 0.6, end, 8.4, 0.6, 0.3, steel);
      list.tube(end, 1.6, 0.6, 3.8, 4, 3.8, steel);
      list.tube(end, 5.4, 0.6, 4.1, 0.7, 4.1, white, 'y', 0.8);
    }
  } else if (role === 'cyclist') {
    for (const end of [-3.9, 4.1]) drawWheel(list, end, 0, 4.4, 0.6);
    const frame = wear.accent;
    list.bar(-3.9, 2.2, 0, -1, 5, 0, 0.6, frame);
    list.bar(-0.2, 2, 0, -1, 5, 0, 0.6, frame);
    list.bar(-0.2, 2, 0, 2.9, 5.2, 0, 0.6, frame);
    list.bar(-3.9, 2.2, 0, -0.2, 1.9, 0, 0.5, frame);
    list.bar(4.1, 2.2, 0, 2.8, 6.2, 0, 0.6, steel);
    list.box(0.9, 4.6, 0, 3.6, 0.6, 0.6, frame);
    list.box(-1, 5, 0, 2, 0.6, 1.2, black);
    list.box(3, 6.2, 0, 0.6, 0.5, 3.8, black);
  } else if (role === 'sweeper') {
    const push = Math.sin(phase * Math.PI * 2) * 1.2;
    list.bar(4.4 + push, 1.4, 1, 1.4, 6.4, 1.6, 0.5, wood);
    list.slope(
      4.8 + push,
      0,
      1,
      2.4,
      1.8,
      3.4,
      packed('#d9bd7a'),
      0.4,
      0.4,
      -0.6,
    );
  } else if (role === 'child') {
    // Nobody that small walks through Makati alone.
    const parent = look('casual', seed + 0.31);
    const [ahead, right] = [Math.cos(slant), Math.sin(slant)];
    const [fx, fz] = [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ][heading];
    const dx = fz * 4.6;
    const dz = -fx * 4.6;
    drawPerson(
      list,
      parent,
      {
        x: x + dx * ahead - dz * right,
        y,
        z: z + dx * right + dz * ahead,
        heading,
        slant,
      },
      'walk',
      phase * 0.7,
    );
  }
}

const schoolRun = curve([
  [5.5, 0],
  [6.3, 1],
  [8, 0.7],
  [9, 0.1],
  [14.5, 0.15],
  [15.5, 1],
  [17.5, 0.6],
  [19, 0.1],
  [21, 0],
]);
const officeRun = curve([
  [5.5, 0.1],
  [7, 0.7],
  [9, 1],
  [10, 0.25],
  [11.7, 0.3],
  [12.3, 0.8],
  [13.5, 0.25],
  [16.5, 0.4],
  [17.5, 1],
  [20, 1],
  [23, 0.4],
]);

/** Who walks by depends on the hour. Students start and finish first. */
export function passerby(hour: number, seed: number): Role {
  const students = schoolRun(hour);
  const workers = officeRun(hour);
  const others = 0.55;
  const at = mix(0, students + workers + others, chance(seed + 0.05));
  if (at < students) return 'student';
  if (at < students + workers) return 'office';
  const kind = chance(seed + 0.95);
  if (kind > 0.86 && hour > 5.5 && hour < 11) return 'taho';
  if (kind > 0.7 && hour > 7 && hour < 17) return 'elder';
  if (kind > 0.52 && kind < 0.7 && hour > 5.5 && hour < 22)
    return 'dogStroller';
  if (kind < 0.1 && hour > 6 && hour < 21) return 'child';
  return kind > 0.44 && kind < 0.52 ? 'nurse' : 'casual';
}
