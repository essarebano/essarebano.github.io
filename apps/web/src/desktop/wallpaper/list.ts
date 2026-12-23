import { rgb } from './palette.ts';

/** A repeatable number from 0 to 1, so every visit draws the same place. */
export function chance(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
export const wrap = (value: number, size: number) =>
  ((value % size) + size) % size;

// An ordered 4 × 4 pattern turns smooth changes into pixel-art steps.
export const pattern = [
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
].map((step) => (step + 0.5) / 16);
export const grain = (x: number, y: number) => pattern[(y & 3) * 4 + (x & 3)];

/** Colors are packed as 0xRRGGBB so that a list is plain numbers. */
export type Color = number;
export function tint(color: Color, by: number): Color {
  const channel = (shift: number) =>
    Math.min(255, Math.round(((color >> shift) & 255) * by)) << shift;
  return channel(16) | channel(8) | channel(0);
}
export function between(from: Color, to: Color, amount: number): Color {
  const channel = (shift: number) => {
    const low = (from >> shift) & 255;
    return Math.round(low + (((to >> shift) & 255) - low) * amount) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}
export const packed = (hex: string): Color => {
  const [r, g, b] = rgb(hex);
  return (r << 16) | (g << 8) | b;
};

/** Which way the front of a thing points */
export const headings = { right: 0, left: 1, away: 2, near: 3 } as const;
export type Heading = 0 | 1 | 2 | 3;

/** Windows on a wall. Zero is a plain wall. */
export const facades = { plain: 0, grid: 1, bands: 2, fins: 3, homes: 4 };

export const boxSize = 16;
export const lightSize = 6;
export const leafSize = 5;

/**
 * Where the far end of a tube points, for each heading: 0 and 3 are right and
 * left, 2 and 4 are near and away. 1 is up.
 */
const axes = { x: [0, 3, 4, 2], z: [2, 4, 0, 3] } as const;
type Numbers = Float32Array<ArrayBuffer>;

/** Rows of numbers that make room for themselves */
function table(stride: number, rows: number) {
  const one = {
    data: new Float32Array(stride * rows) as Numbers,
    count: 0,
    /** Starts a row and returns the index of its first number. */
    next() {
      const at = one.count++ * stride;
      if (at + stride > one.data.length) {
        const larger = new Float32Array(one.data.length * 2);
        larger.set(one.data);
        one.data = larger;
      }
      return at;
    },
  };
  return one;
}

/**
 * A list of simple shapes, lamps and leaves. The city and everyone in it is
 * described once here. The 2D and 3D pictures both read the same list.
 *
 * Boxes, tubes and balls share one row: place (3), size (3), color, glow,
 * facade, glass, seed, how wide the top is along X and Z (2), how far the top
 * leans along X and Z (2) and a turn in radians. A tube keeps its axis in the
 * place of the facade.
 *
 * One unit is about 17 cm. X grows to the right along Ayala Avenue, Y grows up
 * and Z grows toward the viewer.
 */
export function createList() {
  const boxes = table(boxSize, 4096);
  const tubes = table(boxSize, 512);
  const balls = table(boxSize, 512);
  const lights = table(lightSize, 256);
  const leaves = table(leafSize, 256);
  let ox = 0;
  let oy = 0;
  let oz = 0;
  let turn: Heading = 0;
  /** What is left of a turn between two headings */
  let rest = 0;
  let cos = 1;
  let sin = 0;

  /** Writes everything that boxes, tubes and balls have in common. */
  function put(
    to: ReturnType<typeof table>,
    x: number,
    y: number,
    z: number,
    long: number,
    tall: number,
    deep: number,
    color: Color,
    glow: number,
    wide: number,
    thick: number,
    lean: number,
    side: number,
  ) {
    const i = to.next();
    const { data } = to;
    const along = turn < 2;
    const sign = turn === 0 || turn === 3 ? 1 : -1;
    const dx = along ? x * sign : -z * sign;
    const dz = along ? z * sign : x * sign;
    data[i] = ox + dx * cos - dz * sin;
    data[i + 1] = oy + y;
    data[i + 2] = oz + dx * sin + dz * cos;
    data[i + 3] = along ? long : deep;
    data[i + 4] = tall;
    data[i + 5] = along ? deep : long;
    data[i + 6] = color;
    data[i + 7] = glow;
    data[i + 8] = 0;
    data[i + 9] = 0;
    data[i + 10] = 0;
    data[i + 11] = along ? wide : thick;
    data[i + 12] = along ? thick : wide;
    data[i + 13] = along ? lean * sign : -side * sign;
    data[i + 14] = along ? side * sign : lean * sign;
    data[i + 15] = rest;
    return i;
  }

  const list = {
    get boxes() {
      return boxes.data;
    },
    get tubes() {
      return tubes.data;
    },
    get balls() {
      return balls.data;
    },
    get lights() {
      return lights.data;
    },
    get leaves() {
      return leaves.data;
    },
    get boxCount() {
      return boxes.count;
    },
    get tubeCount() {
      return tubes.count;
    },
    get ballCount() {
      return balls.count;
    },
    get lightCount() {
      return lights.count;
    },
    get leafCount() {
      return leaves.count;
    },
    clear() {
      for (const one of [boxes, tubes, balls, lights, leaves]) one.count = 0;
      list.at(0, 0, 0);
    },
    /**
     * Moves the origin. Everything after it is relative to this place. A slant
     * turns it a little further, for a way that runs between two headings.
     */
    at(x: number, y: number, z: number, heading: Heading = 0, slant = 0) {
      ox = x;
      oy = y;
      oz = z;
      turn = heading;
      rest = slant;
      cos = slant ? Math.cos(slant) : 1;
      sin = slant ? Math.sin(slant) : 0;
    },
    /**
     * A box centered on X and Z and standing on Y. At heading 0, `long` runs
     * along X and `deep` along Z. Glow keeps a color bright in the dark.
     */
    box(
      x: number,
      y: number,
      z: number,
      long: number,
      tall: number,
      deep: number,
      color: Color,
      glow = 0,
      facade = 0,
      glass = 0,
      seed = 0,
    ) {
      const i = put(boxes, x, y, z, long, tall, deep, color, glow, 1, 1, 0, 0);
      const { data } = boxes;
      data[i + 8] = facade;
      data[i + 9] = glass;
      data[i + 10] = seed;
    },
    /**
     * A box with another top: `wide` and `thick` are its share of the bottom
     * along `long` and `deep`. Zero makes a roof ridge or a point. `lean` and
     * `side` push the top forward and to the right, for a windshield or a leg.
     */
    slope(
      x: number,
      y: number,
      z: number,
      long: number,
      tall: number,
      deep: number,
      color: Color,
      wide = 1,
      thick = 1,
      lean = 0,
      side = 0,
      glow = 0,
    ) {
      put(
        boxes,
        x,
        y,
        z,
        long,
        tall,
        deep,
        color,
        glow,
        wide,
        thick,
        lean,
        side,
      );
    },
    /**
     * A straight bar from one point to another. A steep one is a leaning box.
     * A flat one would get too thin that way, so it is a row of short boxes.
     */
    bar(
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      size: number,
      color: Color,
      glow = 0,
    ) {
      const [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0];
      const up = dy >= 0;
      const steep = Math.abs(dy);
      const flat = Math.max(Math.abs(dx), Math.abs(dz));
      if (steep >= flat) {
        put(
          boxes,
          up ? x0 : x1,
          Math.min(y0, y1),
          up ? z0 : z1,
          size,
          Math.max(0.3, steep),
          size,
          color,
          glow,
          1,
          1,
          up ? dx : -dx,
          up ? dz : -dz,
        );
        return;
      }
      const along = Math.abs(dx) >= Math.abs(dz);
      const aside = Math.max(steep, Math.abs(along ? dz : dx));
      const pieces = Math.min(40, Math.max(1, Math.ceil(aside / size)));
      const long = flat / pieces + (pieces > 1 ? size * 0.4 : 0);
      for (let i = 0; i < pieces; i++) {
        const share = (i + 0.5) / pieces;
        put(
          boxes,
          x0 + dx * share,
          y0 + dy * share - size / 2,
          z0 + dz * share,
          along ? long : size,
          size,
          along ? size : long,
          color,
          glow,
          1,
          1,
          0,
          0,
        );
      }
    },
    /**
     * A round post, wheel or drum in the space of a box. `end` is the size of
     * its far end: the top, or the end that points along `long` or `deep`.
     */
    tube(
      x: number,
      y: number,
      z: number,
      long: number,
      tall: number,
      deep: number,
      color: Color,
      axis: 'x' | 'y' | 'z' = 'y',
      end = 1,
      glow = 0,
      lean = 0,
      side = 0,
    ) {
      const i = put(
        tubes,
        x,
        y,
        z,
        long,
        tall,
        deep,
        color,
        glow,
        end,
        end,
        lean,
        side,
      );
      tubes.data[i + 8] = axis === 'y' ? 1 : axes[axis][turn];
    },
    /** A ball or an egg in the space of a box */
    ball(
      x: number,
      y: number,
      z: number,
      long: number,
      tall: number,
      deep: number,
      color: Color,
      glow = 0,
    ) {
      put(balls, x, y, z, long, tall, deep, color, glow, 1, 1, 0, 0);
    },
    /** A pool of light on the ground or in the air */
    light(
      x: number,
      y: number,
      z: number,
      radius: number,
      color: Color,
      power = 1,
    ) {
      if (power <= 0.02) return;
      const i = lights.next();
      const { data } = lights;
      const along = turn < 2;
      const sign = turn === 0 || turn === 3 ? 1 : -1;
      const dx = along ? x * sign : -z * sign;
      const dz = along ? z * sign : x * sign;
      data[i] = ox + dx * cos - dz * sin;
      data[i + 1] = oy + y;
      data[i + 2] = oz + dx * sin + dz * cos;
      data[i + 3] = radius;
      data[i + 4] = color;
      data[i + 5] = power;
    },
    /** A round clump of leaves */
    leaf(x: number, y: number, z: number, radius: number, color: Color) {
      const i = leaves.next();
      const { data } = leaves;
      data[i] = ox + x;
      data[i + 1] = oy + y;
      data[i + 2] = oz + z;
      data[i + 3] = radius;
      data[i + 4] = color;
    },
  };
  return list;
}
export type List = ReturnType<typeof createList>;
