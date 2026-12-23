import { chance, grain, wrap } from './list.ts';
import { awake, blend, moonPath, rgb, sunPath, type Rgb } from './palette.ts';
import type { View } from './world.ts';

const moonlight = rgb('#e8f0fa');
const crater = rgb('#c4d3e8');
const warm = rgb('#ffd58a');
const bolt = rgb('#fff3d0');
/** One pixel, in the byte order of canvas image data */
export const pixel = ([r, g, b]: Rgb) => (255 << 24) | (b << 16) | (g << 8) | r;

const stars = Array.from({ length: 90 }, (_, i) => ({
  x: chance(i + 1),
  y: chance(i + 600) ** 1.4 * 0.9,
  power: 0.25 + chance(i + 900) * 0.6,
}));
const clouds = [
  { x: 0.24, y: 0.3, size: 74, speed: 1.5 },
  { x: 0.42, y: 0.62, size: 44, speed: 1 },
  { x: 0.78, y: 0.2, size: 80, speed: 1.7 },
  { x: 0.64, y: 0.5, size: 54, speed: 0.8 },
  { x: 0.02, y: 0.56, size: 48, speed: 0.9 },
  { x: 0.92, y: 0.46, size: 60, speed: 1.3 },
].map((cloud, id) => ({
  ...cloud,
  // The outline is the tallest of a few round puffs on a flat base.
  tops: Array.from({ length: cloud.size }, (_, x) =>
    Math.max(
      1,
      ...[0.2, 0.42, 0.63, 0.82].map((place, puff) => {
        const radius =
          cloud.size * (0.09 + chance(id * 7 + puff) * 0.06) +
          (puff === 1 || puff === 2 ? 3 : 0);
        const dx = x - place * cloud.size;
        return Math.round(Math.sqrt(Math.max(0, radius ** 2 - dx ** 2)));
      }),
    ),
  ),
}));
// Ortigas and Taguig in the haze
const skyline = Array.from({ length: 78 }, (_, i) => ({
  x: i / 78,
  wide: 0.008 + chance(i + 31) * 0.012,
  tall:
    0.07 +
    chance(i + 61) ** 2 * 0.24 +
    // The towers across the villages stand on the right.
    (i > 60 && i < 74 ? 0.16 : 0),
}));

/** Paints the sky, the weather and the far skyline down to the horizon. */
export function paintSky(
  whole: Uint32Array,
  width: number,
  horizon: number,
  { colors, hour, dark, rain, seconds }: View,
) {
  const tall = Math.max(1, Math.round(horizon));
  function dot(x: number, y: number, color: Rgb, alpha = 1) {
    if (x < 0 || y < 0 || x >= width || y >= tall || alpha <= 0) return;
    const i = (y | 0) * width + (x | 0);
    const old = whole[i];
    const by = Math.min(1, alpha);
    const r = old & 255;
    const g = (old >> 8) & 255;
    const b = (old >> 16) & 255;
    whole[i] =
      (255 << 24) |
      ((b + (color[2] - b) * by) << 16) |
      ((g + (color[1] - g) * by) << 8) |
      (r + (color[0] - r) * by);
  }

  const count = 18;
  const bands = Array.from({ length: count + 1 }, (_, i) => {
    const down = i / count;
    return pixel(
      down < 0.55
        ? blend(colors.skyTop, colors.skyMiddle, down / 0.55)
        : blend(colors.skyMiddle, colors.skyLow, (down - 0.55) / 0.45),
    );
  });
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < width; x++)
      whole[y * width + x] =
        bands[Math.min(count, Math.floor((y / tall) * count + grain(x, y)))];

  if (dark > 0.1)
    for (const [i, star] of stars.entries()) {
      const twinkle = 0.7 + 0.3 * Math.sin(seconds * 1.7 + i * 2.4);
      dot(
        Math.floor(star.x * width),
        Math.floor(star.y * tall),
        moonlight,
        star.power * dark * twinkle * (1 - rain) * (1 - star.y * 0.6),
      );
    }

  function disk(path: number, sun: boolean) {
    if (path < -0.12 || path > 1.12) return;
    // The view looks north. Both rise on the right, over the villages, and set
    // on the left, behind the towers.
    const cx = Math.round(width * (0.84 - path * 0.4));
    const cy = Math.round(
      tall * (1.02 - (sun ? 0.78 : 0.74) * Math.sin(Math.PI * path)),
    );
    const size = Math.round(Math.min(sun ? 15 : 10, tall * (sun ? 0.26 : 0.2)));
    const color = sun ? colors.sun : moonlight;
    const reach = size * (sun ? 5 : 3);
    const clear = 1 - rain * 0.92;
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        const away = Math.hypot(dx, dy);
        if (away > reach) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (away <= size) {
          const spot =
            !sun &&
            (Math.hypot(dx + 3, dy + 2) < 2.6 ||
              Math.hypot(dx - 4, dy - 3) < 1.8 ||
              Math.hypot(dx - 2, dy + 5) < 1.4);
          dot(x, y, spot ? crater : color, clear);
        } else {
          const power = (1 - (away - size) / (reach - size)) ** 2 * 0.5;
          const step = Math.floor(power * 8 + grain(x & 3, y & 3)) / 8;
          dot(x, y, color, step * clear * (sun ? 0.8 : 0.5));
        }
      }
  }
  disk(sunPath(hour), true);
  disk(moonPath(hour), false);

  const scale = Math.max(0.6, tall / 110);
  for (const cloud of clouds) {
    const size = cloud.size;
    const left = Math.round(
      wrap(cloud.x * width + seconds * cloud.speed, width + size * 2) - size,
    );
    const base = Math.round(cloud.y * tall);
    for (let x = 0; x < size; x++) {
      const top = Math.round(cloud.tops[x] * Math.min(1.2, scale));
      for (let up = 0; up < top; up++)
        dot(
          left + x,
          base - up,
          up < top * 0.35 + grain(x, up) * 3 ? colors.cloudShade : colors.cloud,
          0.92,
        );
    }
  }
  if (rain > 0)
    for (let y = 0; y < tall * 0.55; y++)
      for (let x = 0; x < width; x++)
        if (grain(x, y) < rain * (1 - y / (tall * 0.55)) * 1.2)
          dot(x, y, colors.cloudShade, 0.5);

  // Lightning stays small and far away, so the screen never flashes.
  const strike = wrap(seconds, 9);
  if (rain > 0.6 && strike < 0.35) {
    const id = Math.floor(seconds / 9);
    let x = (0.6 + chance(id) * 0.3) * width;
    for (let y = Math.floor(tall * 0.3); y < tall * 0.95; y++) {
      x += (chance(id * 7 + (y >> 2)) - 0.5) * 2.4;
      dot(x, y, bolt, 0.7 * (1 - strike / 0.35));
    }
  }

  // Birds cross in the morning and before sunset.
  if (dark < 0.2 && rain < 0.2)
    for (let i = 0; i < 6; i++) {
      const x = wrap(seconds * 9 + i * 11 - (i % 2) * 5, width * 1.7);
      const y = tall * 0.34 + i * 3 + Math.sin(seconds + i) * 2;
      const flap = Math.sin(seconds * 7 + i) > 0 ? 1 : 0;
      dot(x - 1, y - flap, colors.farGlass);
      dot(x, y, colors.farGlass);
      dot(x + 1, y - flap, colors.farGlass);
    }
  if (dark > 0.5 && rain < 0.4) {
    // A plane on its way to the airport
    const x = wrap(seconds * 7, width * 2.4);
    const y = tall * 0.14 + x * 0.03;
    dot(x, y, seconds % 1 < 0.5 ? rgb('#ff5a4e') : moonlight, dark);
  }

  const lights = awake(hour);
  for (const [id, tower] of skyline.entries()) {
    const left = Math.round(tower.x * width);
    const right = Math.round((tower.x + tower.wide) * width);
    const top = Math.round(tall * (1 - tower.tall));
    for (let y = top; y < tall; y++)
      for (let x = left; x < right; x++) {
        const pane = (x - left) % 3 === 1 && (y - top) % 3 === 1;
        const lit = pane && chance(id * 3 + x * 7 + y * 13) < lights;
        dot(
          x,
          y,
          lit
            ? blend(colors.farGlass, warm, Math.min(1, lights * 1.3))
            : pane
              ? colors.farGlass
              : colors.farCity,
          y > tall - 8 ? 0.8 : 1,
        );
      }
  }
}
