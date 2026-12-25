// Render the still pictures of Makati in apps/web/src/desktop/still/ from the wallpaper's own 2D view.
// Login shows them, and the desktop does until its live wallpaper is ready.
// Run `pnpm stills` after changing the city, its colors or the 2D view.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import {
  createFlat,
  height,
  width,
} from '../apps/web/src/desktop/wallpaper/flat.ts';
import { defaultOptions } from '../apps/web/src/desktop/wallpaper/options.ts';
import { arrivals, parts } from '../apps/web/src/desktop/wallpaper/palette.ts';
import { createWorld } from '../apps/web/src/desktop/wallpaper/world.ts';

export const periods = Object.keys(arrivals);

/** One quiet moment, always with the same people and no decorations. */
export function renderStill(period) {
  const total = parts.length + arrivals[period];
  const world = createWorld({ seed: 7, festive: false });
  world.configure(
    { ...defaultOptions, weather: 'clear', event: 'none', christmas: 'off' },
    true,
  );
  world.settle(total);
  const pixels = new Uint8ClampedArray(width * height * 4);
  createFlat(world)(pixels, world.draw(total, 40), total);
  return pixels;
}

const encodeChunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** Splits the colors in half until there are few enough for a small file. */
export function quantize(pixels, limit) {
  const counts = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const channel = (key, c) => (key >> (16 - 8 * c)) & 255;
  const measure = (list) => {
    let axis = 0,
      widest = -1,
      total = 0;
    for (const [, n] of list) total += n;
    for (let c = 0; c < 3; c++) {
      let low = 255,
        high = 0;
      for (const [key] of list) {
        low = Math.min(low, channel(key, c));
        high = Math.max(high, channel(key, c));
      }
      if (high - low > widest) [widest, axis] = [high - low, c];
    }
    return { list, axis, weight: widest * Math.sqrt(total) };
  };
  const boxes = [measure([...counts])];
  while (boxes.length < limit) {
    boxes.sort((a, b) => b.weight - a.weight);
    if (!boxes[0].weight) break;
    const { list, axis } = boxes.shift();
    list.sort(([a], [b]) => channel(a, axis) - channel(b, axis) || a - b);
    const half = list.reduce((sum, [, n]) => sum + n, 0) / 2;
    let at = 0,
      seen = 0;
    while (at < list.length - 1 && (at === 0 || seen < half))
      seen += list[at++][1];
    boxes.push(measure(list.slice(0, at)), measure(list.slice(at)));
  }
  const index = new Map();
  const palette = boxes.map(({ list }, i) => {
    const sum = [0, 0, 0];
    let total = 0;
    for (const [key, n] of list) {
      index.set(key, i);
      total += n;
      for (let c = 0; c < 3; c++) sum[c] += channel(key, c) * n;
    }
    return sum.map((value) => Math.round(value / total));
  });
  const indices = new Uint8Array(pixels.length / 4);
  for (let i = 0; i < indices.length; i++)
    indices[i] = index.get(
      (pixels[4 * i] << 16) | (pixels[4 * i + 1] << 8) | pixels[4 * i + 2],
    );
  return { palette, indices };
}

export function encodeStill(pixels) {
  const { palette, indices } = quantize(pixels, 96);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++)
    rows.set(indices.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    encodeChunk('IHDR', header),
    encodeChunk('PLTE', Buffer.from(palette.flat())),
    encodeChunk('IDAT', deflateSync(rows, { level: 9 })),
    encodeChunk('IEND', Buffer.alloc(0)),
  ]);
}

export const stillPath = (period) =>
  fileURLToPath(
    new URL(`../apps/web/src/desktop/still/${period}.png`, import.meta.url),
  );
if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const period of periods) {
    const png = encodeStill(renderStill(period));
    mkdirSync(dirname(stillPath(period)), { recursive: true });
    writeFileSync(stillPath(period), png);
    console.log(`${stillPath(period)}, ${(png.length / 1024).toFixed(1)} KB`);
  }
