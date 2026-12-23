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
  const santa: Extra[] = festive && chance(seed + 0.25) > 0.75 ? ['santa'] : [];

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
  | 'direct';
export interface Place {
  x: number;
  y?: number;
  z: number;
  heading?: Heading;
}

/** Draws someone about 10 units tall. Phase counts steps. */
export function drawPerson(
  list: List,
  wear: Look,
  { x, y = 0, z, heading = 0 }: Place,
  pose: Pose = 'stand',
  phase = 0,
  cover: Cover = undefined,
  seed = 0,
  /** How far the umbrella is open */
  open = 1,
) {
  const { tall, skin, hair, top, legs, extras } = wear;
  const raised = pose === 'cheer' || cover === 'bag';
  const swing = Math.sin(phase * Math.PI * 2);
  const moving = pose === 'walk' || pose === 'run';
  const hop = pose === 'run' ? Math.abs(swing) * 0.9 : 0;
  const seated = pose === 'sit' || pose === 'ride';
  const leg = 4.2 * tall;
  const hip = seated ? (pose === 'sit' ? 1.4 : 6) : leg + hop;
  list.at(x, y, z, heading);
  if (seated)
    for (const side of [-1, 1])
      list.box(1.6, hip - 1.2, side, 4, 1.5, 1.4, legs);
  else
    for (const side of [-1, 1]) {
      const step = moving ? swing * side * (pose === 'run' ? 2.2 : 1.4) : 0;
      list.box(step, hop, side, 1.7, leg, 1.5, wear.skirt ? skin : legs);
      list.box(step + 0.3, hop, side, 2.3, 0.9, 1.6, wear.shoes);
    }
  if (wear.skirt && !seated) list.box(0, hip - 1.4, 0, 3, 2, 4, legs);
  const body = 4 * tall;
  list.box(0, hip, 0, 2.7, body, 4, top);
  for (const side of [-1, 1]) {
    const reach = moving ? -swing * side * 1.4 : pose === 'ride' ? 1.8 : 0.2;
    // One arm of an enforcer holds the light wand.
    if (side < 0 && (pose === 'halt' || pose === 'direct')) continue;
    if (raised)
      list.box(
        0.3,
        hip + body - 0.6 + swing * 0.8,
        side * 2.4,
        1.2,
        4,
        1.1,
        skin,
      );
    else list.box(reach, hip + 0.7, side * 2.5, 1.2, body - 1, 1, top);
  }
  const neck = hip + body;
  list.box(0.2, neck, 0, 2.8, 2.8, 2.8, skin);
  list.box(-0.1, neck + 2.1, 0, 3.2, 1.1, 3.1, hair);
  list.box(
    -1.4,
    neck + (wear.longHair ? -1.2 : 1),
    0,
    0.9,
    wear.longHair ? 3.6 : 1.4,
    3,
    hair,
  );

  for (const extra of extras)
    switch (extra) {
      case 'backpack':
        list.box(-2.3, hip + 0.4, 0, 1.9, 3.4, 3.2, wear.accent);
        break;
      case 'bag':
        list.box(0.4, hip - 1.4, 2.9, 3, 2.2, 0.9, wear.accent);
        break;
      case 'ecobag':
        list.box(0.4, hip - 2, 2.9, 2.2, 3, 1.2, wear.accent);
        break;
      case 'lanyard':
        list.box(1.3, hip + 1, 0, 0.5, 2, 1, white);
        break;
      case 'cap':
        list.box(0.3, neck + 2.2, 0, 4, 1.1, 3.2, wear.accent);
        break;
      case 'hijab':
        list.box(-0.3, neck - 0.8, 0, 3, 4, 3.4, wear.accent);
        break;
      case 'headphones':
        list.box(0, neck + 1, 0, 1, 2.5, 3.6, black);
        break;
      case 'mask':
        list.box(1.4, neck + 0.3, 0, 0.7, 1.1, 2.4, packed('#cfe3f2'));
        break;
      case 'vest':
        list.box(0, hip + 0.6, 0, 3.1, 2, 4.2, lime);
        break;
      case 'hardHat':
        list.box(0.2, neck + 2, 0, 3.8, 1.5, 3.6, gold);
        break;
      case 'peaked':
        list.box(0.3, neck + 2.1, 0, 4, 1.4, 3.4, navy);
        break;
      case 'straw':
        list.box(0, neck + 2.2, 0, 5.2, 0.7, 5.2, packed('#d9bd7a'));
        list.box(0, neck + 2.8, 0, 3, 1, 3, packed('#d9bd7a'));
        break;
      case 'bib':
        list.box(1.3, hip + 0.9, 0, 0.6, 1.8, 2.6, white);
        break;
      case 'santa':
        list.box(0, neck + 2.3, 0, 3.6, 0.8, 3.4, white);
        list.box(-0.3, neck + 3, 0, 2.6, 1.8, 2.4, red);
        break;
      case 'plume':
        list.box(0, neck + 2.2, 0, 3.2, 2.4, 3.2, red);
        list.box(0.6, neck + 4.4, 0, 1, 2, 1, gold);
        break;
      case 'flowers':
        list.box(-0.2, neck + 2.9, 0, 2.6, 0.9, 2.6, pink);
        break;
      case 'umbrella':
        if (!cover) drawUmbrella(list, neck, wear.accent);
        break;
    }
  if (pose === 'halt') {
    list.box(0.6, hip + body - 1, -2.6, 1.2, 5, 1.2, skin);
    list.box(0.6, hip + body + 4, -2.6, 1.6, 5.4, 1.6, wandStop, 0.9);
  } else if (pose === 'direct') {
    list.box(1.2 + swing * 2, hip + body - 1, -2.6, 3.4, 1.2, 1.2, skin);
    list.box(2.4 + swing * 4.6, hip + body, -2.6, 5, 1.6, 1.6, wandGo, 0.9);
  }
  if (cover === 'raincoat')
    list.box(0, hip - (seated ? 0 : 1.6), 0, 3.5, body + 1.8, 4.8, gold);
  else if (cover === 'bag')
    list.box(0.3, neck + 3.4, 0, 4.4, 1.6, 3.6, wear.accent);
  else if (cover === 'umbrella' && !seated)
    drawUmbrella(
      list,
      neck,
      umbrellas[Math.floor(chance(seed + 0.33) * umbrellas.length)],
      open,
    );
  return { hip, neck };
}

function drawUmbrella(list: List, neck: number, cloth: Color, open = 1) {
  const wide = 1.6 + open * 7.9;
  list.box(1, neck - 2, 1.4, 0.5, 6, 0.5, steel);
  list.box(0.6, neck + 3.6, 0.8, wide, 1, wide, cloth);
  list.box(0.6, neck + 4.5, 0.8, wide * 0.58, 1, wide * 0.58, cloth);
}

/** A small dog, at the feet of whoever owns it */
export function drawDog(
  list: List,
  { x, y = 0, z, heading = 0 }: Place,
  seed: number,
  phase = 0,
) {
  const fur = palette('#e8c690', '#f4efe4', '#a9713f', '#3b3130')[
    Math.floor(chance(seed + 0.55) * 4)
  ];
  const swing = Math.sin(phase * Math.PI * 2);
  list.at(x, y, z, heading);
  for (const end of [-1.7, 1.5])
    for (const side of [-0.7, 0.7])
      list.box(end + swing * side, 0, side, 0.8, 1.6, 0.7, fur);
  list.box(0, 1.4, 0, 4.4, 1.9, 2, fur);
  list.box(2.6, 2.6, 0, 2.2, 2, 2, fur);
  list.box(3.8, 2.8, 0, 0.8, 0.8, 1, black);
  list.box(2, 4.2, 0, 0.8, 1, 2.2, packed('#6d4630'));
  list.box(-2.5, 2.8 + swing * 0.3, 0, 0.8, 1.9, 0.7, fur);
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
  const { x, y = 0, z, heading = 0 } = place;
  if (role === 'dogStroller') {
    // The dog rides in the baby stroller.
    list.at(x, y, z, heading);
    list.box(2.6, 4.6, 0, 2.6, 0.6, 3.4, steel);
    list.box(6.4, 2.2, 0, 6, 2.8, 4, wear.accent);
    list.box(4.4, 4.8, 0, 2.2, 3.2, 4.2, wear.accent);
    for (const end of [4.2, 8.6]) list.box(end, 0, 0, 1.8, 1.8, 4.4, black);
    const fur =
      chance(seed + 0.55) > 0.5 ? packed('#f4efe4') : packed('#c98f52');
    list.box(7.2, 4.6, 0, 2.6, 2.9, 2.4, fur);
    list.box(8.7, 5, 0, 0.7, 0.9, 1, black);
    list.box(6.8, 7.1, 0, 0.9, 1, 2.8, packed('#6d4630'));
  } else if (role === 'dogWalker') {
    list.at(x, y, z, heading);
    list.box(4.2, 3.4, 1.8, 5, 0.4, 0.4, wear.accent);
    const reach = heading === 0 ? 7 : heading === 1 ? -7 : 0;
    const ahead = heading === 2 ? -7 : heading === 3 ? 7 : 0;
    drawDog(
      list,
      { x: x + reach, y, z: z + ahead + 1.8, heading },
      seed,
      phase,
    );
  } else if (role === 'taho') {
    // Two steel buckets on a shoulder pole
    list.at(x, y, z, heading);
    list.box(0, 7.6, 0, 18, 0.7, 0.9, wood);
    for (const end of [-8, 8]) {
      list.box(end, 5.2, 0, 0.5, 2.6, 0.5, steel);
      list.box(end, 2, 0, 4.2, 3.6, 4.2, steel);
      list.box(end, 5.5, 0, 4.4, 0.6, 4.4, white);
    }
  } else if (role === 'cyclist') {
    list.at(x, y, z, heading);
    for (const end of [-3.8, 4.2]) {
      list.box(end, 0, 0, 3.6, 3.6, 0.7, black);
      list.box(end, 1.1, 0, 1.4, 1.4, 1, steel);
    }
    list.box(0.2, 2.6, 0, 7, 1, 0.8, wear.accent);
    list.box(-0.8, 3.4, 0, 1, 2.4, 0.8, wear.accent);
    list.box(3.2, 3.4, 0, 0.9, 3.4, 3, wear.accent);
  } else if (role === 'sweeper') {
    list.at(x, y, z, heading);
    const push = Math.sin(phase * Math.PI * 2) * 1.2;
    list.box(3.4 + push, 1, 1, 0.6, 6, 0.6, wood);
    list.box(3.8 + push, 0, 1, 2.2, 1.6, 4, packed('#d9bd7a'));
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
