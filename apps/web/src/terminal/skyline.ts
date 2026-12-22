// The welcome banner. A small apartment block at the visitor's own local time.
// Neighbours come home, then their windows settle into the name. The house next
// door keeps one window in the cursor's color, the light the postcard mentions.
// Berlin's Project Blinkenlights (2001) used an office block the same way.

export type Role =
  | 'sky'
  | 'sun'
  | 'moon'
  | 'haze'
  | 'wall'
  | 'dark'
  | 'lit'
  | 'last'
  | 'leaf'
  | 'ground'
  | 'guest';
export interface Run {
  role: Role;
  text: string;
}
export interface Moment {
  /** Milliseconds since the scene began. */
  time: number;
  /** Local hour, with minutes as a fraction. */
  hour: number;
  /** Letters in the prompt. Each one switches a light next door. */
  typed?: number;
  /** Everyone goes to bed, and one light stays on. */
  goodnight?: boolean;
  /** Draws a sleeping visitor on the roof once the companion is known. */
  friend?: boolean;
}

export const width = 62;
export const height = 13;
/** WCAG 2.2.2 asks for a pause control on anything that moves for over 5 s. */
export const duration = 3800;

const word = [
  ['####', '.###', '.###', '.##.'],
  ['#...', '#...', '#...', '#..#'],
  ['###.', '.##.', '.##.', '####'],
  ['#...', '...#', '...#', '#..#'],
  ['####', '###.', '###.', '#..#'],
];
export const columns = 21;
export const floors = 7;
/** Whether the window belongs to a letter once the lights settle. */
export function inName(column: number, floor: number) {
  const letter = Math.floor((column - 1) / 5);
  return word[floor - 1]?.[letter]?.[(column - 1) % 5] === '#';
}

// A repeatable random number, so every frame agrees on who is home.
function chance(seed: number) {
  const n = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
}

function windowLit(column: number, floor: number, moment: Moment) {
  const { time, goodnight } = moment;
  const id = floor * columns + column;
  const name = inName(column, floor);
  if (goodnight) return name && time < 300 + chance(id) * 2600;
  // The name sweeps in from the left as each light is found or switched off.
  const settled = 2100 + column * 42 + chance(id + 500) * 260;
  if (time >= settled) {
    // Old tubes stutter once before they catch.
    const since = time - settled;
    return name && !(since > 90 && since < 180 && chance(id + 900) > 0.6);
  }
  const home = chance(id) * 1700;
  return time >= home && time < home + 420 + chance(id + 300) * 1100;
}

type Phase = 'night' | 'dawn' | 'day' | 'dusk';
export function phase(hour: number): Phase {
  return hour < 5 || hour >= 20
    ? 'night'
    : hour < 7
      ? 'dawn'
      : hour < 17
        ? 'day'
        : 'dusk';
}

const block = 9;
const house = 55;
const nextDoor = [5, 2, 7, 0, 4, 1, 6, 3];

export function skyline(moment: Moment): Run[][] {
  const { time, hour, typed = 0, goodnight = false, friend = false } = moment;
  const glyphs = Array.from({ length: height }, () =>
    Array<string>(width).fill(' '),
  );
  const roles = Array.from({ length: height }, () =>
    Array<Role>(width).fill('sky'),
  );
  function put(x: number, y: number, text: string, role: Role) {
    [...text].forEach((glyph, i) => {
      if (glyph === ' ' || x + i < 0 || x + i >= width) return;
      glyphs[y][x + i] = glyph;
      roles[y][x + i] = role;
    });
  }

  const sky = goodnight ? 'night' : phase(hour);
  if (sky === 'night' || sky === 'dawn' || sky === 'dusk') {
    const count = sky === 'night' ? 22 : 7;
    for (let i = 0; i < count; i++) {
      const x = Math.floor(chance(i + 40) * width);
      // Stars twinkle at their own pace and hold still once the scene ends.
      const bright = chance(i + 80 + Math.floor(time / 640)) > 0.72;
      put(x, i % 3, bright ? '+' : i % 4 ? '.' : '·', 'sky');
    }
  }
  // The sun and moon cross the sky once each, by the visitor's clock.
  const sun = hour >= 6 && hour < 18 && !goodnight;
  const x = Math.round((((hour + 18) % 12) / 12) * (width - 5));
  put(x, 0, '.-.', sun ? 'sun' : 'moon');
  put(x, 1, sun ? '( )' : '(  ', sun ? 'sun' : 'moon');
  put(x, 2, "'-'", sun ? 'sun' : 'moon');
  if (sky !== 'night') {
    const drift = Math.floor(time / 700);
    put(17 + drift, 1, '.--.', 'haze');
    put(15 + drift, 2, '(____)__)', 'haze');
    put(41 + drift, 0, '.-.', 'haze');
    put(39 + drift, 1, '(___)_)', 'haze');
  }
  // Rooftop
  put(block + 33, 2, '┬', 'wall');
  put(block + 5, 2, '▗▄▄▖', 'wall');
  if (friend) put(block + 16, 2, '(o)-.-(o)', 'guest');
  put(block, 3, '┌' + '─'.repeat(columns * 2 + 1) + '┐', 'wall');
  put(block + 33, 3, '┴', 'wall');
  put(block + 5, 3, '┴──┴', 'wall');
  for (let floor = 0; floor < floors; floor++) {
    const y = 4 + floor;
    put(block, y, '│', 'wall');
    put(block + columns * 2 + 2, y, '│', 'wall');
    for (let column = 0; column < columns; column++)
      put(
        block + 2 + column * 2,
        y,
        '▄',
        windowLit(column, floor, moment) ? 'lit' : 'dark',
      );
  }
  put(block, 11, '│', 'wall');
  put(block + columns * 2 + 2, 11, '│', 'wall');
  put(block + 20, 11, '▐███▌', 'dark');

  // The house next door
  put(house, 7, '┌─────┐', 'wall');
  let resident = 0;
  for (let floor = 0; floor < 3; floor++) {
    put(house, 8 + floor, '│', 'wall');
    put(house + 6, 8 + floor, '│', 'wall');
    for (let column = 0; column < 3; column++) {
      const last = floor === 0 && column === 2;
      const awake =
        !goodnight && (last || nextDoor.indexOf(resident) < Math.min(typed, 8));
      if (!last) resident++;
      put(
        house + 1 + column * 2,
        8 + floor,
        '▄',
        last && (goodnight || time >= 3400)
          ? 'last'
          : awake && !last
            ? 'lit'
            : 'dark',
      );
    }
  }
  put(house, 11, '│', 'wall');
  put(house + 6, 11, '│', 'wall');
  put(house + 2, 11, '▐█▌', 'dark');

  // A palm from the office window
  put(1, 8, '.\\|/.', 'leaf');
  put(0, 9, '/ /|\\ \\', 'leaf');
  put(3, 10, '|', 'ground');
  put(3, 11, '|', 'ground');
  put(0, 12, '▔'.repeat(width), 'ground');

  return glyphs.map((line, y) => {
    const runs: Run[] = [];
    line.forEach((glyph, x) => {
      const last = runs.at(-1);
      // Spaces take the color beside them, which keeps the markup small.
      if (last && (glyph === ' ' || roles[y][x] === last.role))
        last.text += glyph;
      else runs.push({ role: roles[y][x], text: glyph });
    });
    return runs;
  });
}
