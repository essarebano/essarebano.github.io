import { chance, packed, tint, type List } from './list.ts';
import {
  drawPerson,
  drawWheel,
  look,
  type Look,
  type Place,
} from './people.ts';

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
  /** Light reflected by wet pavement, including after rain */
  sheen?: number;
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
/** Heads of the passengers behind the windows of a jeepney */
const heads = colors('#2f2323', '#c98d62', '#231b1f');
const taxis = colors('#3fae62', '#2f7fc4', '#f0863a');

/** An excavator on tracks. It faces left while it digs. */
export function drawDigger(list: List, x: number, z: number, swing: number) {
  const yellow = packed('#f7c52e');
  list.at(x, 0, z);
  for (const side of [-4, 4]) {
    list.box(0, 0.2, side, 12, 3.2, 3, tire);
    for (const end of [-6, 6]) list.tube(end, 0, side, 3.6, 3.6, 3, tire, 'z');
    for (const end of [-6, -2, 2, 6])
      list.tube(end, 0.8, side, 2, 2, 3.4, chrome, 'z');
  }
  list.tube(0, 3.2, 0, 7, 1, 7, tire);
  // The engine sits behind the cab to balance the arm.
  list.slope(3.4, 4.2, 0, 9, 5, 9, yellow, 0.92, 0.94, -0.3);
  list.slope(-3, 4.2, 2.2, 6, 8, 4.6, glass, 0.8, 0.9, 0.5);
  list.box(-2.6, 12.2, 2.2, 5.6, 0.8, 5, yellow);
  list.box(6.4, 9.2, -2, 1, 3, 1, tire);
  const lift = swing * 1.4;
  const elbow = [-15, 17 + lift] as const;
  const wrist = [-22 + swing * 2, 5 + lift] as const;
  list.bar(-2, 5.4, -2, -9, 14 + lift * 0.6, -2, 2.6, yellow);
  list.bar(-9, 14 + lift * 0.6, -2, elbow[0], elbow[1], -2, 2.4, yellow);
  list.bar(wrist[0], wrist[1], -2, elbow[0], elbow[1], -2, 1.8, yellow);
  list.bar(-5, 8.4, -2, -9.4, 13 + lift * 0.6, -2, 0.9, chrome);
  // The bucket narrows toward its teeth.
  list.slope(wrist[0], wrist[1] - 3.6, -2, 2.4, 4.4, 4, chrome, 2, 1, 0.8);
}

/** Draws a vehicle from its middle. The front points along the heading. */
export function drawVehicle(
  list: List,
  kind: Vehicle,
  seed: number,
  { x, y = 0, z, heading = 0, slant = 0 }: Place,
  { dark, braking, seconds, hazard, wet, sheen = 0 }: State,
) {
  const pick = <T>(from: T[], salt: number) =>
    from[Math.floor(chance(seed + salt) * from.length)];
  const long = lengths[kind];
  const half = long / 2;
  const cabin = dark * 0.75;
  const pane = (glow: number) => (glow > 0.2 ? warm : glass);
  list.at(x, y, z, heading, slant);
  const wheels = (ends: number[], wide: number, size = 3.9) => {
    for (const end of ends)
      for (const side of [-1, 1])
        drawWheel(list, end, side * (wide / 2 - 0.9), size, 1.8, chrome);
  };
  const lamps = (wide: number, height: number) => {
    for (const side of [-1, 1]) {
      const at = (side * (wide - 2)) / 2;
      if (sheen > 0) {
        // Short streaks stay attached to the lamps as the vehicle turns.
        list.box(
          half + 4,
          0.18,
          at,
          7 * sheen,
          0.08,
          1.1,
          headlight,
          0.6 * sheen,
        );
        if (braking)
          list.box(
            -half - 2.5,
            0.18,
            at,
            4 * sheen,
            0.08,
            1.2,
            taillight,
            sheen,
          );
      }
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
      wheels([-9.5, 11.5], 10.6, 4.2);
      // The long tub, with a step at the back
      list.box(-4.6, 2, 0, 24.6, 4, 10.2, body);
      list.box(-4.6, 3.6, 0, 24.8, 1, 10.5, stripe);
      list.box(-17.2, 1.4, 0, 1.6, 0.8, 7, chrome);
      // Two benches face each other behind open windows.
      list.box(-4.6, 6, 0, 24, 3.6, 7.4, pane(cabin), cabin);
      for (let i = 0; i < 5; i++)
        for (const side of [-4.5, 4.5]) {
          if (i < 4 && chance(seed + i * 0.3 + side) > 0.25)
            list.ball(
              -13.6 + i * 5.7,
              5.8,
              side * 0.86,
              2.3,
              2.6,
              1.6,
              heads[(i + (side > 0 ? 1 : 0)) % 3],
            );
          list.box(-16.4 + i * 5.8, 6, side, 0.8, 3.7, 0.8, body);
        }
      list.slope(-4.4, 9.6, 0, 27, 1.5, 11.2, trim, 0.98, 0.84);
      for (const side of [-3, 3])
        list.box(-6, 11.4, side, 18, 0.5, 0.5, chrome);
      // A slanted windshield, a sign and the long hood of an old army jeep
      list.slope(8.2, 6, 0, 1.4, 3.7, 9.4, glass, 0.6, 1, -1);
      list.slope(8, 9.8, 0, 1.4, 2.2, 8.4, stripe, 1, 0.9, 0, 0, dark * 0.5);
      list.slope(12.8, 2.2, 0, 8, 4, 6.8, trim, 0.94, 0.86);
      for (const side of [-4.3, 4.3])
        list.slope(11.6, 3.6, side, 6.4, 1.4, 2.2, body, 0.6, 1);
      list.box(16.7, 2, 0, 0.7, 4, 6, chrome);
      for (let i = -2; i < 3; i++)
        list.box(17.1, 2.4, i * 1.1, 0.3, 3, 0.5, tire);
      list.box(17, 1.2, 0, 1, 1, 10, chrome);
      // The small horse on the hood
      list.box(13.6, 6.2, 0, 1.5, 1, 0.6, chrome);
      list.slope(14.2, 6.8, 0, 0.6, 1.4, 0.5, chrome, 1, 1, 0.5);
      lamps(9.6, 3.2);
      break;
    }
    case 'bus': {
      const [body, trim] = pick(buses, 0.2);
      wheels([-17, 18], 12.4, 4.6);
      list.box(0, 1.8, 0, 55.4, 5.2, 12.2, body);
      list.box(0, 3.4, 0, 55.6, 1.3, 12.5, trim);
      list.box(-0.6, 7, 0, 54, 4.4, 11.8, pane(cabin), cabin);
      for (let i = 0; i < 8; i++)
        list.box(-27 + i * 7.2, 7, 0, 1, 4.4, 12.2, body);
      list.box(-0.2, 11.4, 0, 55, 1.2, 12.2, body);
      list.slope(-0.2, 12.6, 0, 55, 1.2, 12.2, body, 0.98, 0.82);
      // A tall windshield that leans back, and the route above it
      list.slope(27.4, 5, 0, 1.4, 6, 11.2, glass, 0.3, 0.97, -0.5);
      list.box(27.6, 11, 0, 0.6, 1.6, 8, amber, 0.4 + dark * 0.6);
      // Doors are on the right, next to the curb.
      for (const door of [20.4, -6])
        list.box(door, 2, 6.1, 4.4, 9, 0.5, tint(glass, 0.8));
      list.slope(-8, 13.6, 0, 15, 1.4, 7, tint(body, 0.85), 0.9, 0.85);
      list.slope(12, 13.6, 0, 7, 1, 6, tint(body, 0.8), 0.9, 0.85);
      for (const side of [-6.6, 6.6])
        list.box(27.6, 8.6, side, 0.8, 2.2, 1, tire);
      lamps(12, 2.8);
      break;
    }
    case 'truck': {
      // Far more gravel than the axles can take
      const gravel = packed('#8d8a82');
      wheels([-19, -13, 0, 17], 11.6, 4.6);
      list.box(-1, 3.2, 0, 46, 1.4, 6, tire);
      list.slope(-6, 4.4, 0, 35, 6, 10.4, packed('#c98a2e'), 1.05, 1.14);
      for (let i = 0; i < 6; i++)
        list.slope(
          -21.5 + i * 6.2,
          4.4,
          0,
          0.9,
          6,
          10.9,
          packed('#9b661e'),
          1,
          1.14,
        );
      list.slope(-6, 10.2, 0, 35, 4, 11, gravel, 0.7, 0.5);
      list.slope(-8, 14, 0, 22, 2.6, 5, packed('#a09c92'), 0.3, 0.2);
      const paint = packed('#3f7fc0');
      list.box(19, 3, 0, 11, 5, 11.2, paint);
      list.slope(18.8, 8, 0, 10.6, 5, 11, glass, 0.72, 0.9, -1.2);
      list.slope(17.6, 13, 0, 8, 0.9, 10.2, paint, 0.9, 0.9);
      lamps(11, 3.6);
      break;
    }
    case 'mixer': {
      wheels([-15, -9, 15], 11.2, 4.6);
      list.box(-2, 3.4, 0, 40, 1.6, 7, tire);
      list.box(16.4, 3, 0, 10, 4.8, 11, white);
      list.slope(16.2, 7.8, 0, 9.6, 5, 10.6, glass, 0.74, 0.9, -1);
      list.slope(15.2, 12.8, 0, 7.4, 0.9, 9.8, white, 0.9, 0.9);
      // Two cones make the drum. It rests higher at the back.
      const axle = 11.4;
      list.tube(-13.4, axle - 3, 0, 11, 6, 6, white, 'x', 1.85);
      list.tube(-1, axle - 5.6, 0, 13.8, 11.2, 11.2, white, 'x', 0.55);
      for (let i = 0; i < 9; i++) {
        // Painted stripes show that it turns.
        const share = i / 8;
        const wide = share < 0.45 ? 3.4 + share * 5 : 7.6 - share * 4.2;
        const angle = seconds * 3 + i * 0.75;
        list.box(
          -17 + share * 21,
          axle + Math.cos(angle) * wide - 0.7,
          Math.sin(angle) * wide,
          2.6,
          1.4,
          1.4,
          packed('#f58a2d'),
        );
      }
      list.bar(-19, 6, 0, -22, 2.6, 0, 1.6, chrome);
      list.slope(-18.4, axle + 2, 0, 3, 3, 4, chrome, 1.6, 1.4);
      lamps(11, 3.6);
      break;
    }
    case 'digger':
      // The arm swings while it works and folds up on the road.
      drawDigger(list, x, z, 0);
      break;
    case 'motorcycle':
    case 'delivery': {
      const paint = pick(paints, 0.6);
      for (const end of [-4.2, 4.2]) drawWheel(list, end, 0, 3.8, 1.1, chrome);
      list.box(-0.2, 1.5, 0, 3.6, 2, 1.5, chrome);
      list.slope(1.2, 3.4, 0, 3.6, 1.9, 1.7, paint, 0.7, 0.8, -0.3);
      list.slope(-2.6, 3.4, 0, 5.4, 1.4, 1.8, tire, 1, 0.9, -0.6);
      list.slope(-4.8, 3.6, 0, 1.8, 1.2, 1.2, paint, 0.6, 0.8, -0.6);
      list.bar(4.2, 1.9, 0, 2.8, 6.2, 0, 0.8, chrome);
      list.slope(4.1, 3.8, 0, 1.6, 2, 1.8, paint, 0.6, 0.8, -0.7);
      list.box(2.9, 6.1, 0, 0.6, 0.5, 4.6, tire);
      list.bar(0.4, 1.2, 1, -4.4, 1.9, 1.2, 0.6, chrome);
      if (kind === 'delivery') {
        const box = pick(colors('#f0468a', '#3fae62'), 0.5);
        list.box(-5, 5, 0, 4.8, 4.6, 5, box);
        list.box(-5, 9.6, 0, 5, 0.6, 5.2, tint(box, 0.8));
      }
      list.box(5, 4.6, 0, 0.8, 1.2, 1.3, headlight, 0.2 + dark * 0.8);
      list.box(-6, 3, 0, 0.8, 1.2, 1.4, taillight, braking ? 1 : dark * 0.5);
      list.light(16, 0.4, 0, 11, headlight, dark * 0.4);
      // Some motorcycles are taxis with a passenger on the back.
      const shared = kind === 'motorcycle' && chance(seed + 0.45) > 0.62;
      const brand = pick(taxis, 0.65);
      const coat = wet ? 'raincoat' : undefined;
      for (let i = 0; i < (shared ? 2 : 1); i++) {
        const back = i ? 3.6 : shared ? -0.8 : 0;
        const [fx, fz] = [
          [1, 0],
          [-1, 0],
          [0, -1],
          [0, 1],
        ][heading];
        const [ahead, right] = [Math.cos(slant), Math.sin(slant)];
        const place = {
          x: x - (fx * ahead - fz * right) * back,
          y: y + i * 0.5,
          z: z - (fx * right + fz * ahead) * back,
          heading,
          slant,
        };
        const wear = riderOf(seed + i * 0.5);
        const { hip, neck, head } = drawPerson(
          list,
          wear,
          place,
          'ride',
          0,
          coat,
        );
        if (shared && !i && !wet)
          list.slope(0.2, hip + 0.4, 0, 2.6, 2.8, 3.3, brand, 1.05, 1.25, 0.8);
        // Everyone wears a helmet.
        const shell = shared ? brand : pick(paints, 0.8);
        list.ball(head - 0.1, neck + 0.1, 0, 3.4, 3.4, 3.3, shell);
        list.box(head + 1.4, neck + 1, 0, 0.7, 1.2, 2.2, tire);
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
      // Length of the glass at the bottom and at the top, and where it sits
      const [foot, roof, back, tall] =
        kind === 'van'
          ? [24, 0.88, -1.4, 5]
          : kind === 'suv'
            ? [18, 0.8, -2.4, 3.8]
            : [14.4, 0.6, -1.2, 3.2];
      const low = kind === 'van' ? 5.4 : 5;
      wheels([-half + 5, half - 5], 9.6);
      // A lower body, then a hood and a trunk that round off a little
      list.box(0, 1.3, 0, long, 2.4, 9.3, body);
      list.box(0, 1.2, 0, long + 0.4, 0.9, 8.6, tire);
      list.slope(0, 3.7, 0, long, low - 3.7, 9.3, body, 0.93, 0.92);
      const glow = cabin * 0.4;
      list.slope(
        back,
        low,
        0,
        foot,
        tall,
        8.4,
        pane(glow),
        roof,
        0.84,
        -0.4,
        0,
        glow,
      );
      // Pillars between the doors, and the roof on top
      list.slope(back, low, 0, 1, tall, 8.7, body, 1, 0.84, -0.4);
      if (kind !== 'car' && kind !== 'taxi')
        list.slope(
          back - foot * 0.3,
          low,
          0,
          1.2,
          tall,
          8.7,
          body,
          1,
          0.84,
          0.4,
        );
      const top = low + tall;
      list.slope(
        back - 0.4,
        top,
        0,
        foot * roof + 0.6,
        0.8,
        7.4,
        body,
        0.9,
        0.88,
      );
      for (const side of [-5, 5])
        list.box(back + foot * 0.38, low, side, 0.8, 1, 0.9, body);
      if (kind === 'taxi') {
        list.slope(
          back - 0.4,
          top + 0.7,
          0,
          2,
          1.4,
          4.4,
          amber,
          0.8,
          0.9,
          0,
          0,
          0.5 + dark * 0.5,
        );
        list.box(0, 2.6, 0, 12, 1.2, 9.6, packed('#f0c63f'));
      }
      lamps(9, 2.8);
    }
  }
}
