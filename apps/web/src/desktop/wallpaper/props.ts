import type { Moment } from './calendar.ts';
import { chance, packed, wrap, type Color, type List } from './list.ts';
import type { Cover, Look, Place, Pose, Role } from './people.ts';

/** Everything that a drawing needs to know about this instant */
export interface Now {
  list: List;
  moment: Moment;
  seconds: number;
  /** From 0 in daylight to 1 at night */
  dark: number;
  rain: number;
  /** What someone holds over their head in this weather */
  cover: (role: Role, seed: number) => Cover;
  festive: boolean;
  person: (
    role: Role,
    seed: number,
    place: Place,
    pose?: Pose,
    phase?: number,
  ) => { hip: number; neck: number };
  dressed: (role: Role, seed: number) => Look;
}

export const neon = ['#ff4f9a', '#45d6ff', '#ffd23e', '#8d6bff'].map(packed);
export const bunting = [
  '#e8433b',
  '#f7c52e',
  '#2f7fc4',
  '#3fa866',
  '#ff7fb0',
].map(packed);
export const [
  white,
  black,
  steel,
  wood,
  orange,
  yellow,
  red,
  beam,
  amber,
  navy,
  fresh,
] = [
  '#f7f5ee',
  '#23252f',
  '#99a2ad',
  '#8a5a3a',
  '#f58a2d',
  '#f7c52e',
  '#d8322f',
  '#fff3d0',
  '#ffb84d',
  '#1f4fa3',
  '#c9c6bd',
].map(packed);

const letters: Record<string, readonly string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['#', '#', '#', '#', '#'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['###', '#..', '###', '..#', '###'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  ' ': ['..', '..', '..', '..', '..'],
};
/** Writes on a board that faces the viewer. X is the middle of the word. */
export function write(
  { list }: Now,
  word: string,
  x: number,
  top: number,
  z: number,
  color: Color,
  size = 1.2,
  glow = 0,
) {
  const wide = [...word].reduce(
    (sum, one) => sum + letters[one][0].length + 1,
    -1,
  );
  let left = x - (wide * size) / 2;
  list.at(0, 0, 0);
  for (const one of word) {
    letters[one].forEach((row, down) => {
      for (const run of row.matchAll(/#+/g))
        list.box(
          left + (run.index + run[0].length / 2) * size,
          top - (down + 1) * size,
          z,
          run[0].length * size,
          size,
          0.6,
          color,
          glow,
        );
    });
    left += (letters[one][0].length + 1) * size;
  }
}

/** A steady step count for someone who walks in place or along a way */
export const steps = (seconds: number, seed: number, rate = 1.6) =>
  seconds * rate + chance(seed + 0.2);

const kitchens = {
  coffee: { awning: '#7a4a33', front: '#5b382a' },
  juice: { awning: '#3fa866', front: '#f08a3c' },
  barbecue: { awning: '#d8433b', front: '#8c2f2b' },
  streetFood: { awning: '#2f7fc4', front: '#e0b03a' },
};
export type Kitchen = keyof typeof kitchens;

/** A food cart with a striped awning, its owner and a short line */
export function drawStall(
  now: Now,
  kind: Kitchen,
  x: number,
  z: number,
  open: number,
) {
  if (open <= 0.05) return;
  const { list, seconds, dark, person } = now;
  const { awning, front } = kitchens[kind];
  const cloth = packed(awning);
  person('casual', x * 3 + 2, { x: x + 2, y: 1, z: z - 5, heading: 3 });
  list.at(x, 1, z);
  list.box(0, 0, 0, 22, 6, 7, packed(front));
  list.box(0, 6, 0, 23, 0.8, 8, white);
  for (const side of [-10.4, 10.4]) list.box(side, 6, 3, 0.7, 9, 0.7, steel);
  for (let i = 0; i < 8; i++)
    list.box(-10.5 + i * 3, 15, 0.5, 3, 1.4, 11, i % 2 ? white : cloth);
  for (let i = 0; i < 8; i++)
    list.box(-10.5 + i * 3, 13.4, 6, 3, 1.8, 0.8, i % 2 ? white : cloth);
  if (kind === 'juice')
    for (let i = 0; i < 4; i++)
      list.box(
        -7 + i * 4.6,
        6.8,
        1.5,
        2.6,
        4,
        2.6,
        packed(['#ff9a2e', '#ff5a5f', '#ffd23e', '#7ed957'][i]),
        0.15,
      );
  if (kind === 'coffee') {
    list.box(-6, 6.8, 0, 5, 4.6, 4, steel);
    for (let i = 0; i < 3; i++) list.box(1 + i * 3, 6.8, 2, 1.6, 2, 1.6, white);
  }
  if (kind === 'streetFood')
    for (let i = 0; i < 7; i++)
      list.box(
        -8 + i * 2.6,
        6.8,
        2,
        0.7,
        3.2,
        0.7,
        i % 2 ? orange : packed('#e9d3a2'),
      );
  if (kind === 'barbecue') {
    list.box(-2, 6.8, 1, 14, 1.2, 4, black);
    list.box(
      -2,
      7.8,
      1,
      13,
      0.6,
      3,
      packed('#ff6a2b'),
      0.6 + Math.sin(seconds * 9) * 0.3,
    );
    for (let i = 0; i < 5; i++)
      list.box(-7 + i * 2.6, 8.4, 1, 1, 0.8, 4.6, wood);
  }
  if (kind === 'barbecue' || kind === 'coffee')
    for (let puff = 0; puff < 5; puff++) {
      const age = wrap(seconds * 0.35 + puff / 5, 1);
      const size = (kind === 'barbecue' ? 3.2 : 1.8) * (0.5 + age);
      list.box(
        -3 + Math.sin(age * 5 + puff) * 2 + age * 5,
        16 + age * 17,
        0,
        size,
        size * 0.8,
        size,
        packed('#d5d3cf'),
      );
    }
  list.light(0, 2, 6, 24, amber, dark * 0.75);
  if (dark > 0.2) list.box(0, 12.6, 3, 18, 0.8, 0.8, beam, dark);
  const line = Math.round(
    1 + open * chance(x + Math.floor(seconds / 23)) * 3.4,
  );
  for (let i = 0; i < line; i++)
    person(
      (['office', 'student', 'casual'] as const)[(i + Math.floor(x)) % 3],
      x * 7 + i + Math.floor(seconds / 23) * 11,
      { x: x - 6 + i * 6, y: 1, z: z + 10 + (i % 2) * 2.4, heading: 2 },
    );
}
