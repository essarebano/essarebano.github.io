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

export const boxSize = 11;
export const lightSize = 6;
export const leafSize = 5;

/**
 * A list of plain boxes, lamps and leaves. The city and everyone in it is
 * described once here. The 2D and 3D pictures both read the same list.
 *
 * One unit is about 17 cm. X grows to the right along Ayala Avenue, Y grows up
 * and Z grows toward the viewer.
 */
export function createList() {
  let boxes = new Float32Array(boxSize * 4096);
  let lights = new Float32Array(lightSize * 256);
  let leaves = new Float32Array(leafSize * 256);
  let boxCount = 0;
  let lightCount = 0;
  let leafCount = 0;
  let ox = 0;
  let oy = 0;
  let oz = 0;
  let turn: Heading = 0;
  const grow = (from: Float32Array<ArrayBuffer>) => {
    const next = new Float32Array(from.length * 2);
    next.set(from);
    return next;
  };

  const list = {
    get boxes() {
      return boxes;
    },
    get lights() {
      return lights;
    },
    get leaves() {
      return leaves;
    },
    get boxCount() {
      return boxCount;
    },
    get lightCount() {
      return lightCount;
    },
    get leafCount() {
      return leafCount;
    },
    clear() {
      boxCount = lightCount = leafCount = 0;
      list.at(0, 0, 0);
    },
    /** Moves the origin. Everything after it is relative to this place. */
    at(x: number, y: number, z: number, heading: Heading = 0) {
      ox = x;
      oy = y;
      oz = z;
      turn = heading;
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
      if ((boxCount + 1) * boxSize > boxes.length) boxes = grow(boxes);
      const i = boxCount++ * boxSize;
      const along = turn < 2;
      const side = turn === 0 || turn === 3 ? 1 : -1;
      boxes[i] = ox + (along ? x * side : -z * side);
      boxes[i + 1] = oy + y;
      boxes[i + 2] = oz + (along ? z * side : x * side);
      boxes[i + 3] = along ? long : deep;
      boxes[i + 4] = tall;
      boxes[i + 5] = along ? deep : long;
      boxes[i + 6] = color;
      boxes[i + 7] = glow;
      boxes[i + 8] = facade;
      boxes[i + 9] = glass;
      boxes[i + 10] = seed;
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
      if ((lightCount + 1) * lightSize > lights.length) lights = grow(lights);
      const i = lightCount++ * lightSize;
      const along = turn < 2;
      const side = turn === 0 || turn === 3 ? 1 : -1;
      lights[i] = ox + (along ? x * side : -z * side);
      lights[i + 1] = oy + y;
      lights[i + 2] = oz + (along ? z * side : x * side);
      lights[i + 3] = radius;
      lights[i + 4] = color;
      lights[i + 5] = power;
    },
    /** A round clump of leaves */
    leaf(x: number, y: number, z: number, radius: number, color: Color) {
      if ((leafCount + 1) * leafSize > leaves.length) leaves = grow(leaves);
      const i = leafCount++ * leafSize;
      leaves[i] = ox + x;
      leaves[i + 1] = oy + y;
      leaves[i + 2] = oz + z;
      leaves[i + 3] = radius;
      leaves[i + 4] = color;
    },
  };
  return list;
}
export type List = ReturnType<typeof createList>;
