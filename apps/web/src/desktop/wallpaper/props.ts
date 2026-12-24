import type { Moment } from './calendar.ts';
import { chance, packed, wrap, type Color, type List } from './list.ts';
import type { Prop } from './crowd.ts';
import type { Life } from './life.ts';
import type { Spot } from './routes.ts';
import type { Cover, Look, Place, Pose, Role } from './people.ts';

export interface Extra {
  /** What they carry in, use here and take away again */
  prop?: Prop;
  /** Only the street is wide enough for a cart. */
  cart?: boolean;
  /** A private way in, from out of sight */
  way?: readonly Spot[];
  /** The scene draws them in another way once they are here. */
  hide?: boolean;
}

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
  /** How far someone has opened their umbrella */
  open: (seed: number) => number;
  festive: boolean;
  /**
   * Keeps a place for someone. They walk in from a door or the edge of the
   * picture, and walk away once no frame asks for them. Says whether they have
   * arrived.
   */
  person: (
    role: Role,
    seed: number,
    place: Place,
    pose?: Pose,
    phase?: number,
    extra?: Extra,
  ) => boolean;
  /**
   * Moves a number toward its goal over some seconds, so that things unfold or
   * fold away instead of switching on and off. Infinity only reads it.
   */
  ease: (key: string, goal: number, seconds: number) => number;
  /** Machines of the road crew */
  road: Life['road'];
  /** The car of a family in the village */
  resident: Life['resident'];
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

/** A food cart. The owner pushes it in, opens the awning and packs up later. */
export function drawStall(
  now: Now,
  kind: Kitchen,
  x: number,
  z: number,
  open: boolean,
) {
  const { list, seconds, dark, person, ease } = now;
  const { awning, front } = kitchens[kind];
  const cloth = packed(awning);
  const name = 'stall' + kind;
  let ready = ease(name, open ? 1 : 0, Infinity);
  if (!open && ready <= 0) return;
  const cart: Prop = (at, here) => {
    const up = here ? ready : 0;
    // The cart rolls beside its owner on the way.
    list.at(here ? x : at.x, 1, here ? z : at.z + 5);
    list.box(0, here ? 0 : 1, 0, 22, 6, 7, packed(front));
    list.box(0, 6, 0, 23, 0.8, 8, white);
    for (const side of [-7, 7])
      list.tube(side, -0.2, 3.9, 4.6, 4.6, 0.8, black, 'z');
    for (const side of [-10.4, 10.4]) list.tube(side, 6, 3, 0.7, 9, 0.7, steel);
    const deep = 3 + up * 8;
    for (let i = 0; i < 8; i++)
      // Stripes of cloth that slope from the back to the front
      list.slope(
        -10.5 + i * 3,
        15,
        0.5 + (deep - 11) / 2,
        3,
        2.6,
        deep,
        i % 2 ? white : cloth,
        1,
        0.1,
        0,
        -deep * 0.4,
      );
    if (up > 0.5)
      for (let i = 0; i < 8; i++)
        list.box(
          -10.5 + i * 3,
          15.2 - up * 1.8,
          6,
          3,
          1.8 * up,
          0.8,
          i % 2 ? white : cloth,
        );
    if (up > 0) drawGoods(now, kind, up);
  };
  const here = person(
    'casual',
    1000 + name.length * 7,
    { x: x + 2, y: 1, z: z - 5, heading: 3 },
    'stand',
    0,
    { prop: cart, cart: true },
  );
  ready = ease(name, open && here ? 1 : 0, 3);
  if (!here) return;
  list.at(x, 1, z);
  list.light(0, 2, 6, 24, amber, dark * 0.75 * ready);
  if (ready < 1 || !open) return;
  // A short line that changes every so often
  const turn = Math.floor(seconds / 23 + chance(x));
  const line = Math.round(1 + chance(x + turn) * 3.4);
  for (let i = 0; i < line; i++)
    person(
      (['office', 'student', 'casual'] as const)[(i + name.length) % 3],
      8000 + name.length * 100 + ((turn * 5) % 60) + i,
      { x: x - 6 + i * 6, y: 1, z: z + 10 + (i % 2) * 2.4, heading: 2 },
    );
}

function drawGoods({ list, seconds, dark }: Now, kind: Kitchen, up: number) {
  if (kind === 'juice')
    for (let i = 0; i < 4 * up; i++)
      list.tube(
        -7 + i * 4.6,
        6.8,
        1.5,
        3.2,
        4 * up,
        3.2,
        packed(['#ff9a2e', '#ff5a5f', '#ffd23e', '#7ed957'][i]),
        'y',
        1,
        0.15,
      );
  if (kind === 'coffee') {
    list.box(-6, 6.8, 0, 5, 4.6 * up, 4, steel);
    for (let i = 0; i < 3 * up; i++)
      list.tube(1 + i * 3, 6.8, 2, 1.4, 2.1, 1.4, white, 'y', 1.3);
  }
  if (kind === 'streetFood')
    for (let i = 0; i < 7 * up; i++)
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
      13 * up,
      0.6,
      3,
      packed('#ff6a2b'),
      (0.6 + Math.sin(seconds * 9) * 0.3) * up,
    );
    for (let i = 0; i < 5 * up; i++)
      list.box(-7 + i * 2.6, 8.4, 1, 1, 0.8, 4.6, wood);
  }
  if (kind === 'barbecue' || kind === 'coffee')
    for (let puff = 0; puff < 5; puff++) {
      const age = wrap(seconds * 0.35 + puff / 5, 1);
      const size = (kind === 'barbecue' ? 3.2 : 1.8) * (0.5 + age) * up;
      list.ball(
        -3 + Math.sin(age * 5 + puff) * 2 + age * 5,
        16 + age * 17,
        0,
        size,
        size * 0.8,
        size,
        packed('#d5d3cf'),
      );
    }
  list.box(0, 12.6, 3, 18, 0.8, 0.8, beam, dark * up);
}
