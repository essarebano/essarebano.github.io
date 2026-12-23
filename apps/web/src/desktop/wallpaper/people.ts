import { chance } from './city.ts';
import { curve, mix, rgb, type Rgb } from './palette.ts';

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
  | 'dogStroller';

/** A filled box over the pose, in pixels from its top left. */
type Detail = readonly [
  x: number,
  y: number,
  wide: number,
  tall: number,
  color: Rgb,
];
export interface Look {
  marks: Record<string, Rgb>;
  details: Detail[];
}

const palette = (...colors: string[]) => colors.map(rgb);
const skins = palette('#c98d62', '#a86f4a', '#dba579', '#8f5c3c');
const hairs = palette('#231b1f', '#2f2323', '#3d2a22');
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
const white = rgb('#fbfaf5');
const black = rgb('#22252e');
const silver = rgb('#c9ced4');
const wood = rgb('#8a5a3a');
const navy = rgb('#26407c');
const lime = rgb('#cdea45');
const orange = rgb('#f58a2d');

/** What someone wears. The same seed always gives the same person. */
export function look(role: Role, seed: number): Look {
  const pick = (from: Rgb[], salt: number) =>
    from[Math.floor(chance(seed + salt) * from.length)];
  const skin = pick(skins, 0.1);
  const woman = chance(seed + 0.7) > 0.5;
  const hair = pick(hairs, 0.4);
  const wear = (top: Rgb, trousers: Rgb, leg = trousers, shoes = black) => ({
    a: hair,
    s: skin,
    c: top,
    p: trousers,
    q: leg,
    w: shoes,
  });
  // Long hair falls behind the shoulder.
  const long: Detail[] = woman ? [[1, 1, 1, 4, hair]] : [];

  switch (role) {
    case 'student': {
      // White uniform, colored skirt or trousers, and a full backpack
      const school = pick(palette('#2c4f9e', '#8c2f3b', '#2f6b4a'), 0.2);
      return {
        marks: wear(white, school, woman ? skin : school),
        details: [
          ...long,
          [0, 3, 2, 5, pick(bright, 0.3)],
          [4, 3, 1, 3, school],
        ],
      };
    }
    case 'office': {
      const blazer = chance(seed + 0.6) > 0.6;
      const trousers = pick(dark, 0.3);
      return {
        marks: wear(
          blazer ? pick(dark, 0.9) : pick(barong, 0.2),
          trousers,
          woman ? skin : trousers,
        ),
        // Company lanyard with an ID, and a laptop bag
        details: [
          ...long,
          [3, 3, 1, 3, pick(palette('#d8433b', '#2f7fc4'), 0.5)],
          [3, 6, 1, 1, white],
          [5, 7, 3, 3, pick(palette('#4a3428', '#22252e'), 0.8)],
        ],
      };
    }
    case 'nurse':
      return {
        marks: wear(rgb('#7fd0cb'), rgb('#7fd0cb'), undefined, white),
        details: [...long, [3, 3, 1, 2, black]],
      };
    case 'elder': {
      // An umbrella keeps off the sun and the rain.
      const cloth = pick(bright, 0.6);
      return {
        marks: {
          ...wear(pick(bright, 0.2), pick(bright, 0.3), skin),
          a: rgb('#c9c4c0'),
        },
        details: [
          [5, -2, 1, 8, silver],
          [1, -5, 9, 1, cloth],
          [-1, -4, 13, 2, cloth],
        ],
      };
    }
    case 'jogger':
      return {
        marks: wear(pick(bright, 0.2), pick(dark, 0.3), skin, white),
        details: woman
          ? [[1, 1, 2, 2, hair]]
          : [[3, 1, 3, 1, pick(bright, 0.5)]],
      };
    case 'taho':
      return {
        marks: wear(pick(bright, 0.2), rgb('#4d5a72'), skin),
        // Two steel buckets on a shoulder pole
        details: [
          [1, -1, 6, 1, rgb('#d9bd7a')],
          [2, -2, 4, 1, rgb('#d9bd7a')],
          [-6, 3, 19, 1, wood],
          [-5, 4, 1, 2, silver],
          [11, 4, 1, 2, silver],
          [-7, 6, 5, 5, rgb('#8d99a6')],
          [9, 6, 5, 5, rgb('#8d99a6')],
          [-7, 6, 5, 1, white],
          [9, 6, 5, 1, white],
        ],
      };
    case 'sweeper':
      return {
        marks: wear(rgb('#e8574a'), rgb('#4d5a72')),
        details: [
          [1, 0, 5, 1, rgb('#d9bd7a')],
          [2, -1, 3, 1, rgb('#d9bd7a')],
          [2, 5, 3, 1, lime],
        ],
      };
    case 'builder':
      return {
        marks: wear(orange, rgb('#46618c')),
        details: [
          [2, -1, 3, 1, rgb('#ffd23e')],
          [1, 0, 5, 1, rgb('#ffd23e')],
          [2, 5, 3, 1, lime],
        ],
      };
    case 'dogStroller': {
      // The dog rides in the baby stroller.
      const pram = pick(bright, 0.6);
      const fur = pick(palette('#e8c690', '#f4efe4', '#a9713f'), 0.55);
      const ear = rgb('#6d4630');
      return {
        marks: wear(pick(barong, 0.2), pick(dark, 0.3), undefined, white),
        details: [
          ...long,
          [6, 5, 3, 1, silver],
          [8, 2, 4, 1, pram],
          [7, 3, 4, 4, pram],
          [11, 2, 4, 4, fur],
          [11, 1, 1, 2, ear],
          [14, 1, 1, 1, ear],
          [15, 4, 1, 1, black],
          [13, 3, 1, 1, black],
          [15, 5, 1, 1, rgb('#ef7f8d')],
          [7, 6, 10, 2, pram],
          [9, 8, 6, 1, silver],
          [8, 9, 2, 3, black],
          [14, 9, 2, 3, black],
        ],
      };
    }
    case 'guard':
      return {
        marks: wear(white, navy),
        details: [
          [2, -1, 3, 1, navy],
          [1, 0, 6, 1, navy],
          [4, 4, 1, 1, rgb('#f2c23e')],
          [2, 7, 3, 1, black],
        ],
      };
    case 'enforcer':
      return {
        marks: wear(rgb('#7fb2e8'), navy),
        details: [
          [2, -1, 3, 1, navy],
          [1, 0, 6, 1, navy],
          [2, 3, 3, 4, lime],
          [2, 5, 3, 1, silver],
        ],
      };
    default:
      return {
        marks: wear(
          pick(bright, 0.2),
          pick(dark, 0.3),
          chance(seed + 0.8) > 0.6 ? skin : undefined,
          white,
        ),
        details: [
          ...long,
          ...(chance(seed + 0.9) > 0.6
            ? [[5, 7, 2, 4, pick(bright, 0.5)] as const]
            : []),
        ],
      };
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
  return kind > 0.4 && kind < 0.52 ? 'nurse' : 'casual';
}
