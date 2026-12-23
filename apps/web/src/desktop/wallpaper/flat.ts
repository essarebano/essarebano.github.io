import { boxSize, chance, grain, leafSize, lightSize } from './list.ts';
import { lampPosts } from './makati.ts';
import { awake } from './palette.ts';
import { paintSky } from './sky.ts';
import type { View, World } from './world.ts';

export const width = 640;
export const height = 360;
/** The land ends here and the sky begins. */
export const horizon = 104;

// The viewer looks down at an angle. One unit along X is one pixel. Depth and
// height share the rows, and their squares add up to 1.
const deep = 0.55;
const tall = Math.sqrt(1 - deep * deep);
const bottom = 358;
const back = -468;
/** The left edge of the picture along Ayala Avenue */
const west = 30;

const plain = 0;
const top = 1;
const front = 2;

/** Draws the list of boxes as flat pixel art, straight into image data. */
export function createFlat(world: World) {
  const size = width * height;
  // The city never moves, so its colors, depth and shadows are kept.
  const ink = new Uint32Array(size);
  const face = new Uint8Array(size);
  const near = new Float32Array(size).fill(-Infinity);
  /** Windows with a low number light up first and go dark last. */
  const pane = new Uint8Array(size);
  const morning = new Uint8Array(size);
  const afternoon = new Uint8Array(size);
  const lamps = new Uint8Array(size);
  /** The city under the light of this hour */
  const lit = new Uint32Array(size);
  const depth = new Float32Array(size);
  const behind = new Uint32Array(width * horizon);
  let turn = 0;
  let last = NaN;
  let cut = NaN;

  const { city } = world;
  for (let i = 0; i < city.boxCount; i++) bakeBox(i * boxSize);
  for (let i = 0; i < city.leafCount; i++) bakeLeaf(i * leafSize);
  castShadows();
  for (const x of lampPosts)
    for (const z of [-190, -248]) bakeLamp(x - west, z, 38);

  function bakeBox(i: number) {
    const [x, y, z, long, high, wide, color, , facade, glass, seed] =
      city.boxes.subarray(i, i + boxSize);
    if (z < back) return;
    const left = Math.round(x - west - long / 2);
    const right = Math.max(left + 1, Math.round(x - west + long / 2));
    const zf = z + wide / 2;
    const y1 = y + high;
    const roof = Math.round(bottom + (z - wide / 2) * deep - y1 * tall);
    const edge = Math.round(bottom + zf * deep - y1 * tall);
    const foot = Math.max(edge + 1, Math.round(bottom + zf * deep - y * tall));
    for (
      let sy = Math.max(horizon - 2, roof, 0);
      sy < Math.min(edge, height);
      sy++
    )
      row(sy, ((sy - bottom + y1 * tall) / deep) * tall + y1 * deep, top, 0);
    for (let sy = Math.max(0, edge); sy < Math.min(foot, height); sy++) {
      const up = (bottom + zf * deep - sy) / tall;
      row(sy, zf * tall + up * deep, front, up - y);
    }
    if (roof < horizon - 2)
      for (let sy = Math.max(0, roof); sy < Math.min(horizon - 2, edge); sy++)
        if (y1 > 12)
          row(
            sy,
            ((sy - bottom + y1 * tall) / deep) * tall + y1 * deep,
            top,
            0,
          );

    function row(sy: number, key: number, side: number, up: number) {
      for (let sx = Math.max(0, left); sx < Math.min(right, width); sx++) {
        const at = sy * width + sx;
        if (key < near[at]) continue;
        near[at] = key;
        face[at] = side;
        pane[at] = 0;
        ink[at] = color;
        if (side !== front || !facade) continue;
        const u = sx - left;
        const v = Math.floor(up);
        const inside = u > 0 && sx < right - 1;
        const [cell, open] =
          facade === 1
            ? [4, u % 4 > 0 && v % 5 > 1]
            : facade === 2
              ? [7, v % 5 > 1]
              : facade === 3
                ? [4, u % 4 > 0 && v % 12 > 0]
                : [6, u % 6 > 1 && v % 6 > 1 && (u % 6 < 4 || v % 6 > 3)];
        if (!inside || !open || up > high - 2) continue;
        ink[at] = glass;
        const floor = Math.floor(v / (facade === 4 ? 6 : facade === 3 ? 6 : 5));
        pane[at] =
          1 +
          Math.floor(
            chance(seed + Math.floor(u / cell) * 7 + floor * 31) * 254,
          );
      }
    }
  }

  function bakeLeaf(i: number) {
    const [x, y, z, r, color] = city.leaves.subarray(i, i + leafSize);
    if (z < back) return;
    const cx = x - west;
    const cy = bottom + z * deep - y * tall;
    const key = z * tall + y * deep;
    for (let sy = Math.floor(cy - r); sy <= cy + r; sy++)
      for (let sx = Math.floor(cx - r); sx <= cx + r; sx++) {
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const dx = (sx + 0.5 - cx) / r;
        const dy = (sy + 0.5 - cy) / r;
        const round = 1 - dx * dx - dy * dy;
        if (round < (chance(sx * 3 + sy * 11) - 0.5) * 0.3) continue;
        const at = sy * width + sx;
        const here = key + Math.sqrt(Math.max(0, round)) * r;
        if (here < near[at]) continue;
        near[at] = here;
        face[at] = top;
        pane[at] = 0;
        const light = -dy * 0.75 - dx * 0.3 + (grain(sx, sy) - 0.5) * 0.7;
        const shade = light > 0.42 ? 1.22 : light > -0.18 ? 1 : 0.76;
        ink[at] =
          (Math.min(255, ((color >> 16) & 255) * shade) << 16) |
          (Math.min(255, ((color >> 8) & 255) * shade) << 8) |
          Math.min(255, (color & 255) * shade);
      }
  }

  function bakeLamp(x: number, z: number, r: number) {
    const cy = bottom + z * deep;
    const key = z * tall;
    for (let sy = Math.floor(cy - r * 0.6); sy < cy + r * 0.6; sy++)
      for (let sx = Math.floor(x - r); sx < x + r; sx++) {
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const at = sy * width + sx;
        if (near[at] > key + r * 1.2) continue;
        const away = Math.hypot((sx - x) / r, (sy - cy) / (r * 0.6));
        if (away < 1)
          lamps[at] = Math.min(255, lamps[at] + (1 - away) ** 1.3 * 165);
      }
  }

  /** Walks from every pixel toward the sun over a coarse map of heights. */
  function castShadows() {
    const cell = 4;
    const x0 = -120;
    const z0 = -480;
    const columns = 220;
    const rows = 150;
    const heights = new Float32Array(columns * rows);
    const raise = (
      x: number,
      z: number,
      long: number,
      wide: number,
      y: number,
    ) => {
      for (
        let j = Math.floor((z - wide / 2 - z0) / cell);
        j <= (z + wide / 2 - z0) / cell;
        j++
      )
        for (
          let i = Math.floor((x - long / 2 - x0) / cell);
          i <= (x + long / 2 - x0) / cell;
          i++
        )
          if (i >= 0 && j >= 0 && i < columns && j < rows)
            heights[j * columns + i] = Math.max(heights[j * columns + i], y);
    };
    for (let i = 0; i < city.boxCount * boxSize; i += boxSize) {
      const [x, y, z, long, high, wide] = city.boxes.subarray(i, i + 6);
      if (y + high > 5 && long > 3 && wide > 3)
        raise(x, z, long, wide, y + high);
    }
    for (let i = 0; i < city.leafCount * leafSize; i += leafSize) {
      const [x, y, z, r] = city.leaves.subarray(i, i + 4);
      raise(x, z, r, r, y + r * 0.6);
    }
    for (const [mask, side] of [
      [morning, -1],
      [afternoon, 1],
    ] as const)
      for (let at = 0; at < size; at++) {
        const key = near[at];
        if (key === -Infinity) continue;
        const row = Math.floor(at / width) + 0.5 - bottom;
        let x = (at % width) + west;
        let z = key * tall + row * deep;
        let y = key * deep - row * tall + 1.5;
        for (let step = 0; step < 70 && y < 215; step++) {
          x += side * 3.6;
          z += 1.2;
          y += 2.9;
          const i = Math.floor((x - x0) / cell);
          const j = Math.floor((z - z0) / cell);
          if (i < 0 || j < 0 || i >= columns || j >= rows) break;
          if (heights[j * columns + i] > y) {
            mask[at] = 1;
            break;
          }
        }
      }
  }

  function relight(from: number, to: number, view: View) {
    const { hour, dark, rain, colors } = view;
    const [lr, lg, lb] = colors.light.map((channel) => channel / 255);
    const [sr, sg, sb] = colors.skyMiddle;
    const lights = awake(hour) * 255;
    const sun = (1 - dark) * (1 - rain) * 0.36;
    const early = sun * Math.min(1, Math.max(0, (13 - hour) / 2));
    const late = sun - early;
    for (let at = from; at < to; at++) {
      const side = face[at];
      if (side === plain) continue;
      const color = ink[at];
      const shadow = 1 - morning[at] * early - afternoon[at] * late;
      const level = (side === front ? 0.84 : 1.04) * shadow;
      const lamp = (lamps[at] / 255) * dark;
      let r = ((color >> 16) & 255) * (lr * level + lamp * 0.95);
      let g = ((color >> 8) & 255) * (lg * level + lamp * 0.72);
      let b = (color & 255) * (lb * level + lamp * 0.36);
      const window = pane[at];
      if (window) {
        if (window < lights) {
          const on = Math.min(1, dark * 1.4 + 0.15);
          const cool = window % 5 === 0;
          r += ((cool ? 190 : 255) - r) * on;
          g += ((cool ? 222 : 206) - g) * on;
          b += ((cool ? 240 : 128) - b) * on;
        } else {
          // Glass picks up some of the sky.
          r += (sr - r) * 0.16;
          g += (sg - g) * 0.16;
          b += (sb - b) * 0.16;
        }
      }
      lit[at] =
        (255 << 24) |
        ((b > 255 ? 255 : b) << 16) |
        ((g > 255 ? 255 : g) << 8) |
        (r > 255 ? 255 : r);
    }
  }

  function drawBoxes({ list, colors, dark }: View, whole: Uint32Array) {
    const [lr, lg, lb] = colors.light.map((channel) => channel / 255);
    const { boxes } = list;
    const end = list.boxCount * boxSize;
    for (let i = 0; i < end; i += boxSize) {
      const x = boxes[i] - west;
      const z = boxes[i + 2];
      const long = boxes[i + 3];
      if (z < back || x + long < 0 || x - long > width) continue;
      const y = boxes[i + 1];
      const high = boxes[i + 4];
      const wide = boxes[i + 5];
      const color = boxes[i + 6];
      const glow = boxes[i + 7];
      let left = Math.round(x - long / 2);
      let right = Math.max(left + 1, Math.round(x + long / 2));
      const zf = z + wide / 2;
      const y1 = y + high;
      const foot = bottom + zf * deep;
      let roof = Math.round(bottom + (z - wide / 2) * deep - y1 * tall);
      const edge = Math.round(foot - y1 * tall);
      const base = Math.min(
        height,
        Math.max(edge + 1, Math.round(foot - y * tall)),
      );
      if (base <= 0 || roof >= height) continue;
      if (left < 0) left = 0;
      if (right > width) right = width;
      if (roof < 0) roof = 0;
      let warm = 0;
      if (dark > 0 && glow < 1) {
        const sy = Math.round(bottom + z * deep);
        if (sy >= 0 && sy < height && x >= 0 && x < width)
          warm = (lamps[sy * width + (x | 0)] / 255) * dark;
      }
      const cr = (color >> 16) & 255;
      const cg = (color >> 8) & 255;
      const cb = color & 255;
      const shade = (level: number) => {
        const r = cr * (glow + (1 - glow) * (lr * level + warm * 0.95));
        const g = cg * (glow + (1 - glow) * (lg * level + warm * 0.72));
        const b = cb * (glow + (1 - glow) * (lb * level + warm * 0.36));
        return (
          (255 << 24) |
          ((b > 255 ? 255 : b) << 16) |
          ((g > 255 ? 255 : g) << 8) |
          (r > 255 ? 255 : r)
        );
      };
      if (edge > roof) {
        const paint = shade(1.06);
        for (let sy = roof; sy < edge && sy < height; sy++) {
          const key = ((sy - bottom + y1 * tall) / deep) * tall + y1 * deep;
          for (
            let at = sy * width + left, stop = sy * width + right;
            at < stop;
            at++
          )
            if (key >= depth[at]) {
              depth[at] = key;
              whole[at] = paint;
            }
        }
      }
      const paint = shade(0.86);
      for (let sy = edge < 0 ? 0 : edge; sy < base; sy++) {
        const key = zf * tall + ((foot - sy) / tall) * deep;
        for (
          let at = sy * width + left, stop = sy * width + right;
          at < stop;
          at++
        )
          if (key >= depth[at]) {
            depth[at] = key;
            whole[at] = paint;
          }
      }
    }
  }

  function drawLights({ list }: View, whole: Uint32Array) {
    const { lights } = list;
    for (let i = 0; i < list.lightCount * lightSize; i += lightSize) {
      const x = lights[i] - west;
      const y = lights[i + 1];
      const z = lights[i + 2];
      const r = lights[i + 3];
      if (z < back || x + r < 0 || x - r > width) continue;
      const color = lights[i + 4];
      const power = lights[i + 5] * 0.62;
      // A pool on the ground is flat. A lamp in the air is round.
      const ry = y < 3 ? r * 0.6 : r;
      const cy = bottom + z * deep - y * tall;
      const key = z * tall + y * deep + r * 0.7;
      const [cr, cg, cb] = [
        (color >> 16) & 255,
        (color >> 8) & 255,
        color & 255,
      ];
      for (
        let sy = Math.max(0, Math.floor(cy - ry));
        sy < Math.min(height, cy + ry);
        sy++
      ) {
        const dy = (sy - cy) / ry;
        const reach = r * Math.sqrt(Math.max(0, 1 - dy * dy));
        for (
          let sx = Math.max(0, Math.floor(x - reach));
          sx < Math.min(width, x + reach);
          sx++
        ) {
          const at = sy * width + sx;
          if (depth[at] > key) continue;
          const dx = (sx - x) / r;
          const fall = 1 - Math.sqrt(dx * dx + dy * dy);
          const step = ((fall * 6 + grain(sx, sy)) | 0) / 6;
          if (step <= 0) continue;
          const by = step * power;
          const old = whole[at];
          const nr = (old & 255) * (1 + by * 0.8) + cr * by * 0.5;
          const ng = ((old >> 8) & 255) * (1 + by * 0.8) + cg * by * 0.5;
          const nb = ((old >> 16) & 255) * (1 + by * 0.8) + cb * by * 0.5;
          whole[at] =
            (255 << 24) |
            ((nb > 255 ? 255 : nb) << 16) |
            ((ng > 255 ? 255 : ng) << 8) |
            (nr > 255 ? 255 : nr);
        }
      }
    }
  }

  /** Draws one moment into RGBA pixels. */
  return function paint(pixels: Uint8ClampedArray, view: View, total: number) {
    const whole = new Uint32Array(pixels.buffer, pixels.byteOffset, size);
    // Daylight changes slowly, so relight a part of the city in each frame.
    const slices = 6;
    if (Math.abs(total - last) < 0.02 && view.cut === cut) {
      relight((turn * size) / slices, ((turn + 1) * size) / slices, view);
      turn = (turn + 1) % slices;
    } else relight(0, size, view);
    last = total;
    cut = view.cut;
    whole.set(lit);
    depth.set(near);
    // Only the pixels above the roofs show the sky.
    paintSky(behind, width, horizon, view);
    for (let at = 0; at < width * horizon; at++)
      if (face[at] === plain) whole[at] = behind[at];
    drawBoxes(view, whole);
    drawLights(view, whole);
  };
}
