import { canvas, type Run } from './canvas.ts';
import { world } from './world.ts';

// The welcome banner. A text Earth that turns west to east with the name around
// its equator. The sun follows the visitor's clock, so the lit side does too.

export type Role =
  'star' | 'sea' | 'rim' | 'land' | 'dusk' | 'name' | 'city' | 'cursor';
export interface Moment {
  /** Turns completed. Zero faces the name. */
  turn: number;
  /** Local hour, with minutes as a fraction. */
  hour: number;
  /** Letters in the prompt. Each one switches on more cities. */
  typed?: number;
  /** From 0 to 1, how much of the world has gone to bed. */
  goodnight?: number;
}

export const width = 62;
export const height = 29;
/** Milliseconds for one full turn. */
export const day = 24_000;

const radius = 13.5;
const middle = { x: width / 2, y: 15 };
const radians = Math.PI / 180;

// Letters sit on a grid of 3.8° columns and 5.6° rows. The cursor follows them.
const word = [
  '#####..####..####..###.',
  '#.....#.....#.....#...#',
  '#.....#.....#.....#...#',
  '####...###...###..#####',
  '#.........#.....#.#...#',
  '#.........#.....#.#...#',
  '#####.####..####..#...#',
];
const step = { x: 3.8, y: 5.6 };
const letters = word[0].length;
const copies = 2;

/** Turning this far faces the cursor, the last light on after `exit`. */
export const cursorTurn = (-(letters + 1) / 2) * (step.x / 360);

const inked = (row: number, column: number) => word[row]?.[column] === '#';
type Mark = 'name' | 'cursor' | 'clear' | null;
/** What is painted on the surface at a point given in degrees. */
export function painted(latitude: number, longitude: number): Mark {
  const row = Math.floor(word.length / 2 - latitude / step.y);
  if (row < -1 || row > word.length) return null;
  const span = 360 / copies;
  const along = (((longitude + span / 2) % span) + span) % span;
  // Centers the letters and their cursor on the starting view.
  const column = Math.floor((along - span / 2) / step.x + (letters + 3) / 2);
  if (inked(row, column)) return 'name';
  const inside = row >= 0 && row < word.length;
  if (inside && (column === letters + 1 || column === letters + 2))
    return 'cursor';
  if (inside && column >= 0 && column < letters) return 'clear';
  // A clear edge keeps red letters off green land, whatever colors you see.
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++)
      if (inked(row + y, column + x)) return 'clear';
  return null;
}

export function isLand(latitude: number, longitude: number) {
  const row = Math.min(59, Math.max(0, Math.floor((90 - latitude) / 3)));
  const column = Math.floor(((((longitude + 180) % 360) + 360) % 360) / 3);
  return Boolean(
    (parseInt(world[row][column >> 2], 16) >> (3 - (column & 3))) & 1,
  );
}

// A repeatable random number, so a city stays where it is as the world turns.
function chance(seed: number) {
  const n = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
}

const shades = '-=+*#%@';

export function globe(moment: Moment): Run<Role>[][] {
  const { turn, hour, typed = 0, goodnight = 0 } = moment;
  const art = canvas<Role>(width, height, 'star');
  // Noon puts the sun behind the visitor, morning to the east on the right.
  const angle = ((goodnight ? 0 : hour) - 12) * 15 * radians;
  const sun = {
    x: -Math.sin(angle) * 0.92,
    y: 0.39,
    z: Math.cos(angle) * 0.92,
  };

  /** The surface under a point on the screen, or null for the sky. */
  function look(x: number, y: number) {
    const sx = (x - middle.x) / (radius * 2);
    const sy = (middle.y - y) / radius;
    const away = sx * sx + sy * sy;
    if (away > 1) return null;
    const sz = Math.sqrt(1 - away);
    return {
      light: sx * sun.x + sy * sun.y + sz * sun.z,
      latitude: Math.asin(sy) / radians,
      longitude: Math.atan2(sx, sz) / radians - turn * 360,
      edge: sz,
    };
  }

  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = look(x + 0.5, y + 0.5);
      if (!at) {
        const seed = y * width + x;
        if (chance(seed) > 0.975) {
          art.put(x, y, chance(seed + 9) > 0.7 ? '+' : '.', 'star');
        }
        continue;
      }
      // Two samples per cell give the letters square corners.
      const [upper, lower] = [0.25, 0.75].map((half) => {
        const spot = look(x + 0.5, y + half);
        return spot && painted(spot.latitude, spot.longitude);
      });
      const place =
        Math.floor((90 - at.latitude) / 3) * 120 +
        Math.floor(((((at.longitude + 180) % 360) + 360) % 360) / 3);
      const top = upper === 'name' || upper === 'cursor';
      const bottom = lower === 'name' || lower === 'cursor';
      const mark = top ? upper : lower;
      if (
        (top || bottom) &&
        (mark === 'cursor' || chance(place) >= goodnight)
      ) {
        art.put(
          x,
          y,
          top && bottom ? '█' : top ? '▀' : '▄',
          mark === 'cursor' ? 'cursor' : 'name',
        );
        continue;
      }
      if ((upper === 'clear' || lower === 'clear') && !goodnight) {
        continue;
      }
      const land = isLand(at.latitude, at.longitude);
      const night = goodnight ? true : at.light < 0;
      if (land) {
        // Nobody lights up the ice at either end.
        const populated =
          at.latitude > 72 || at.latitude < -58 ? 1 : chance(place + 0.5);
        const awake = night ? 0.16 : 0;
        if (
          chance(place) >= goodnight &&
          populated < awake + Math.min(typed, 24) * 0.012
        ) {
          art.put(x, y, '*', 'city');
          continue;
        }
        const shade =
          Math.max(0, at.light) * shades.length + chance(place + 7) - 0.5;
        art.put(
          x,
          y,
          night
            ? ':'
            : shades[
                Math.min(shades.length - 1, Math.max(0, Math.floor(shade)))
              ],
          night ? 'dusk' : 'land',
        );
      } else {
        const rim = at.edge < 0.3;
        art.put(
          x,
          y,
          rim ? (night ? ':' : '+') : (x + y) % 2 ? '·' : ' ',
          rim ? 'rim' : 'sea',
        );
      }
    }
  return art.runs();
}
