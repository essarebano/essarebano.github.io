import { chance, packed, tint, type List } from './list.ts';
import { drawPerson, look, type Look, type Place } from './people.ts';

export type Vehicle =
  | 'jeepney'
  | 'bus'
  | 'car'
  | 'suv'
  | 'taxi'
  | 'van'
  | 'motorcycle'
  | 'delivery'
  | 'truck'
  | 'mixer'
  | 'digger';

/** Length along the lane */
export const lengths: Record<Vehicle, number> = {
  jeepney: 34,
  bus: 56,
  car: 23,
  suv: 25,
  taxi: 23,
  van: 28,
  motorcycle: 12,
  delivery: 13,
  truck: 50,
  mixer: 44,
  digger: 32,
};

const colors = (...list: string[]) => list.map(packed);
const paints = colors(
  '#e9ecef',
  '#c9ced4',
  '#30343d',
  '#c8413a',
  '#3f6fae',
  '#8a9099',
  '#f0ede4',
  '#4d8a6a',
);
const jeepneys = [
  colors('#d8433b', '#2f63b8', '#f0c63f'),
  colors('#2f7fc4', '#f0c63f', '#d8433b'),
  colors('#e8a02e', '#c23a3a', '#f4e6c0'),
  colors('#3a9a68', '#f4e6c0', '#d8433b'),
  colors('#c9ced4', '#3d6fb0', '#e8433b'),
  colors('#7a4fa3', '#f0a23c', '#5fc2b2'),
];
const buses = [
  colors('#3a9a68', '#f4f0e4'),
  colors('#e4e7ea', '#c8413a'),
  colors('#3f7fc0', '#f4f0e4'),
  colors('#c8413a', '#f0c63f'),
];
const [glass, tire, chrome, white, headlight, taillight, amber, warm] = colors(
  '#3a5266',
  '#23252c',
  '#cfd6dc',
  '#f7f5ee',
  '#fff2c4',
  '#ff4a3d',
  '#ffb02e',
  '#ffd58a',
);

export interface State {
  /** From 0 in daylight to 1 at night */
  dark: number;
  braking: boolean;
  seconds: number;
  hazard?: boolean;
  wet?: boolean;
}

/** Riders keep their clothes for the whole ride. */
const riders = new Map<number, Look>();
function riderOf(seed: number) {
  let found = riders.get(seed);
  if (!found) {
    if (riders.size > 800) riders.clear();
    found = {
      ...look('casual', seed),
      skirt: false,
      longHair: false,
      extras: [],
    };
    riders.set(seed, found);
  }
  return found;
}
const taxis = colors('#3fae62', '#2f7fc4', '#f0863a');

export function drawDigger(list: List, x: number, z: number, swing: number) {
  const yellow = packed('#f7c52e');
  list.at(x, 0, z);
  for (const side of [-4, 4]) list.box(0, 0, side, 16, 3.4, 3, tire);
  list.box(1, 3.4, 0, 13, 5, 9, yellow);
  list.box(-1, 8.4, 1.6, 6, 6, 5, glass);
  list.box(-1, 14, 1.6, 7, 1, 6, yellow);
  for (let i = 0; i < 6; i++)
    list.box(-6 - i * 2.4, 8 + i * 1.7 + swing, -2, 3.2, 2.4, 2, yellow);
  for (let i = 0; i < 6; i++)
    list.box(
      -20 - i * 0.9 + swing * i * 0.5,
      15 - i * 2.4 + swing,
      -2,
      2.2,
      2.8,
      1.8,
      yellow,
    );
  list.box(-25 + swing * 3, 1.5 + swing * 2, -2, 5, 3.4, 4, chrome);
}

/** Draws a vehicle from its middle. The front points along the heading. */
export function drawVehicle(
  list: List,
  kind: Vehicle,
  seed: number,
  { x, y = 0, z, heading = 0 }: Place,
  { dark, braking, seconds, hazard, wet }: State,
) {
  const pick = <T>(from: T[], salt: number) =>
    from[Math.floor(chance(seed + salt) * from.length)];
  const long = lengths[kind];
  const half = long / 2;
  const cabin = dark * 0.75;
  const pane = (glow: number) => (glow > 0.2 ? warm : glass);
  list.at(x, y, z, heading);
  const wheels = (ends: number[], wide: number, size = 3.4) => {
    for (const end of ends) list.box(end, 0, 0, size + 0.4, size, wide, tire);
  };
  const lamps = (wide: number, height: number) => {
    for (const side of [-1, 1]) {
      const at = (side * (wide - 2)) / 2;
      list.box(half, height, at, 0.8, 1.3, 1.6, headlight, 0.25 + dark * 0.75);
      list.box(
        -half,
        height,
        at,
        0.8,
        1.4,
        1.7,
        taillight,
        braking ? 1 : dark * 0.55,
      );
    }
    if (hazard && seconds % 1 < 0.5)
      for (const end of [-half, half])
        for (const side of [-1, 1])
          list.box(
            end,
            height + 1.4,
            (side * wide) / 2,
            1.6,
            1.4,
            1.2,
            amber,
            1,
          );
    list.light(half + 13, 0.4, 0, 16, headlight, dark * 0.5);
    if (braking) list.light(-half - 4, 0.4, 0, 9, taillight, dark * 0.5);
  };

  switch (kind) {
    case 'jeepney': {
      const [body, trim, stripe] = pick(jeepneys, 0.2);
      wheels([-10, 9], 10.4);
      list.box(-3, 1.6, 0, 28, 4.4, 10.5, body);
      list.box(-3, 3.2, 0, 28.2, 1, 10.8, stripe);
      // An open cabin with passengers facing each other
      list.box(-4, 6, 0, 25, 3.4, 9.6, pane(cabin), cabin);
      for (let i = 0; i < 5; i++)
        list.box(-15 + i * 5.6, 6, 0, 1, 3.4, 10.2, body);
      for (let i = 0; i < 4; i++)
        list.box(-12.4 + i * 5.6, 6, 0, 1.8, 2, 9.9, tint(body, 0.35));
      list.box(-4, 9.4, 0, 27, 1.3, 11, trim);
      list.box(-4, 10.7, 0, 22, 0.7, 7.5, chrome);
      // Hood, chrome grille and the small horse on top
      list.box(13, 1.6, 0, 7.4, 4.2, 8.6, trim);
      list.box(16.6, 1.4, 0, 0.9, 4, 8.8, chrome);
      list.box(12.6, 5.8, 0, 1.6, 1.8, 1, chrome);
      list.box(8.4, 9.8, 0, 2, 2.4, 9, stripe, dark * 0.5);
      lamps(9, 3);
      break;
    }
    case 'bus': {
      const [body, trim] = pick(buses, 0.2);
      wheels([-17, 17], 12.2, 3.8);
      list.box(0, 1.6, 0, 56, 5.4, 12.4, body);
      list.box(0, 3.4, 0, 56.3, 1.3, 12.7, trim);
      list.box(0, 7, 0, 55, 4.2, 12, pane(cabin), cabin);
      for (let i = 0; i < 8; i++)
        list.box(-27 + i * 7.7, 7, 0, 1.2, 4.2, 12.5, body);
      list.box(0, 11.2, 0, 56, 1.8, 12.4, body);
      list.box(-6, 13, 0, 16, 1.2, 8, tint(body, 0.85));
      list.box(14, 13, 0, 7, 0.9, 6, tint(body, 0.8));
      list.box(27.8, 5.4, 0, 0.8, 5, 10.6, glass);
      list.box(28, 10.6, 0, 0.8, 1.8, 8, amber, 0.4 + dark * 0.6);
      lamps(12, 2.8);
      break;
    }
    case 'truck':
      // Far more gravel than the axles can take
      wheels([-19, -13, 0, 16], 11.4, 4);
      list.box(-6, 3.4, 0, 37, 6.6, 12, packed('#c98a2e'));
      for (let i = 0; i < 6; i++)
        list.box(-22 + i * 6.4, 3.4, 0, 1, 6.6, 12.5, packed('#9b661e'));
      list.box(-6, 10, 0, 34, 2.6, 10.6, packed('#8d8a82'));
      list.box(-7, 12.4, 0, 24, 2.4, 7.6, packed('#a09c92'));
      list.box(-8, 14.6, 0, 12, 1.8, 4.6, packed('#8d8a82'));
      list.box(19, 3, 0, 11, 9.5, 11.4, packed('#3f7fc0'));
      list.box(22, 7.6, 0, 6, 3.4, 11.6, glass);
      lamps(11, 3.2);
      break;
    case 'mixer':
      wheels([-14, -8, 14], 11, 4);
      list.box(-2, 3.4, 0, 38, 1.8, 9, tire);
      list.box(16, 3, 0, 10, 9.4, 11, white);
      list.box(19, 7.4, 0, 5, 3.2, 11.2, glass);
      for (let i = 0; i < 7; i++) {
        const thick = 8 + Math.sin(((i + 0.6) / 7) * Math.PI) * 5;
        const striped = (i + Math.floor(seconds * 5)) % 3 === 0;
        list.box(
          -17 + i * 4,
          6 + (13 - thick) / 2,
          0,
          4,
          thick,
          thick,
          striped ? packed('#f58a2d') : white,
        );
      }
      lamps(11, 3.4);
      break;
    case 'digger':
      // The arm swings while it works and folds up on the road.
      drawDigger(list, x, z, 0);
      break;
    case 'motorcycle':
    case 'delivery': {
      wheels([-4, 4], 1.6, 3.4);
      list.box(0, 2.4, 0, 8, 2.4, 2, pick(paints, 0.6));
      list.box(3.4, 4.6, 0, 1, 2.6, 4.6, tire);
      if (kind === 'delivery')
        list.box(-5, 5, 0, 5, 5, 5, pick(colors('#f0468a', '#3fae62'), 0.5));
      list.box(5.8, 4, 0, 0.8, 1.2, 1.4, headlight, 0.2 + dark * 0.8);
      list.box(-6, 3, 0, 0.8, 1.2, 1.4, taillight, braking ? 1 : dark * 0.5);
      list.light(16, 0.4, 0, 11, headlight, dark * 0.4);
      // Some motorcycles are taxis with a passenger on the back.
      const shared = kind === 'motorcycle' && chance(seed + 0.45) > 0.62;
      const brand = pick(taxis, 0.65);
      const coat = wet ? 'raincoat' : undefined;
      for (let i = 0; i < (shared ? 2 : 1); i++) {
        const back = i ? 3.6 : shared ? -0.8 : 0;
        const place = {
          x: x + (heading === 1 ? back : heading === 0 ? -back : 0),
          y: y + i * 0.6,
          z: z + (heading === 2 ? back : heading === 3 ? -back : 0),
          heading,
        };
        const wear = riderOf(seed + i * 0.5);
        const { hip, neck } = drawPerson(list, wear, place, 'ride', 0, coat);
        if (shared && !i && !wet) list.box(0, hip + 0.6, 0, 3, 2.6, 4.2, brand);
        // Everyone wears a helmet.
        list.box(
          0.2,
          neck + 0.6,
          0,
          3.8,
          3,
          3.6,
          shared ? brand : pick(paints, 0.8),
        );
      }
      break;
    }
    default: {
      const body =
        kind === 'taxi'
          ? white
          : kind === 'van'
            ? pick(paints, 0.3)
            : pick(paints, 0.25);
      const tall = kind === 'van' ? 10.4 : kind === 'suv' ? 8.8 : 7.6;
      const roof = kind === 'van' ? long - 6 : kind === 'suv' ? 16 : 12;
      const back = kind === 'car' || kind === 'taxi' ? -1 : -2.4;
      wheels([-half + 5, half - 5], 9.6);
      list.box(0, 1.5, 0, long, 3.6, 9.4, body);
      list.box(
        back,
        5.1,
        0,
        roof + 1.6,
        tall - 6,
        8.6,
        pane(cabin * 0.4),
        cabin * 0.4,
      );
      list.box(back, 5.1, 0, 1.2, tall - 6, 9, body);
      list.box(back, tall - 0.9, 0, roof, 1, 8.8, body);
      if (kind === 'taxi') {
        list.box(back, tall, 0, 2.4, 1.6, 4.6, amber, 0.5 + dark * 0.5);
        list.box(0, 2.6, 0, 12, 1.4, 9.7, packed('#f0c63f'));
      }
      lamps(9, 2.8);
    }
  }
}
