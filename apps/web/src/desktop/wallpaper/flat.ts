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
/** The front of a roof or a windshield, between the two */
const slant = 3;

type Kind = 'box' | 'tube' | 'ball';
type Row = (
  sy: number,
  left: number,
  right: number,
  /** Distance toward the viewer. The nearest one shows. */
  key: number,
  side: number,
  /** Height above the foot of the shape */
  up: number,
) => void;

/** Finds the rows of pixels that a shape covers. */
function scan(kind: Kind, from: Float32Array, i: number, row: Row) {
  const x = from[i] - west;
  const y = from[i + 1];
  const z = from[i + 2];
  const long = from[i + 3];
  const high = from[i + 4];
  const wide = from[i + 5];
  const axis = kind === 'tube' ? from[i + 8] : 1;
  const middle = y + high / 2;
  if (kind === 'ball' || axis === 2 || axis === 4) {
    // A ball, or a wheel seen from the side
    const ball = kind === 'ball';
    const ry = ball
      ? Math.hypot((high / 2) * tall, (wide / 2) * deep)
      : (high / 2) * tall;
    const near = ball ? z : z + wide / 2;
    const cy = bottom + near * deep - middle * tall;
    const rise = ball ? 0 : wide * deep;
    const first = Math.round(cy - ry - rise);
    const last = Math.max(first + 1, Math.round(cy + ry));
    for (let sy = first; sy < last; sy++) {
      const down = sy + 0.5 - cy;
      const at = Math.min(1, Math.abs(down < -ry ? down + rise : down) / ry);
      const round = Math.sqrt(1 - at * at * 0.92);
      const left = Math.round(x - (long / 2) * round);
      row(
        sy,
        left,
        Math.max(left + 1, Math.round(x + (long / 2) * round)),
        near * tall + middle * deep + (ball ? (wide / 2) * round : 0),
        down < (ball ? 0 : -ry) ? top : front,
        high / 2 - down / tall,
      );
    }
    return;
  }
  const half = long / 2;
  const end = axis === 1 ? half * from[i + 11] : half;
  const thick = axis === 1 ? from[i + 12] : 0.6;
  const lean = from[i + 13];
  const y1 = y + high;
  const front0 = z + wide / 2;
  const front1 = z + from[i + 14] + (wide / 2) * thick;
  const back1 = z + from[i + 14] - (wide / 2) * thick;
  const foot = bottom + front0 * deep - y * tall;
  const edge = bottom + front1 * deep - y1 * tall;
  const ridge = bottom + back1 * deep - y1 * tall;
  const rear = bottom + (z - wide / 2) * deep - y * tall;
  const span = (
    sy: number,
    share: number,
    near: number,
    side: number,
    round = 1,
  ) => {
    const size = (half + (end - half) * share) * round;
    const cx = x + lean * share;
    const left = Math.round(cx - size);
    row(
      sy,
      left,
      Math.max(left + 1, Math.round(cx + size)),
      near * tall + (y + high * share) * deep,
      side,
      high * share,
    );
  };
  const a = Math.round(rear);
  const b = Math.round(ridge);
  const c = Math.round(edge);
  const d = Math.max(c + (thick > 0.2 ? 1 : 0), Math.round(foot));
  for (let sy = a; sy < b; sy++) {
    const share = Math.min(1, Math.max(0, (sy - rear) / (ridge - rear)));
    span(sy, share, z - wide / 2 + (back1 - z + wide / 2) * share, slant);
  }
  const turned = kind === 'tube' && axis === 1;
  for (let sy = b; sy < c; sy++) {
    const out = turned ? ((sy + 0.5 - b) / (c - b)) * 2 - 1 : 0;
    span(
      sy,
      1,
      (sy - bottom + y1 * tall) / deep,
      top,
      Math.sqrt(1 - out * out * 0.8),
    );
  }
  const side = front0 - front1 > high * 0.4 ? slant : front;
  for (let sy = c; sy < d; sy++) {
    const share =
      foot > edge ? Math.min(1, Math.max(0, (foot - sy) / (foot - edge))) : 1;
    span(sy, share, front0 + (front1 - front0) * share, side);
  }
}

/** Draws the list of boxes as flat pixel art, straight into image data. */
export function createFlat(world: World) {
  const size = width * height;
  // The city never moves, so its colors, depth and shadows are kept.
  const ink = new Uint32Array(size);
  const face = new Uint8Array(size);
  const near = new Float32Array(size).fill(-Infinity);
  /** Windows with a low number light up first and go dark last. */
  const pane = new Uint8Array(size);
  const office = new Uint8Array(size);
  const occupancy = new Float32Array(256);
  const shade = new Float32Array(width);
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
  let painted = NaN;

  const { city } = world;
  for (const [kind, rows, count] of [
    ['box', city.boxes, city.boxCount],
    ['tube', city.tubes, city.tubeCount],
    ['ball', city.balls, city.ballCount],
  ] as const)
    for (let i = 0; i < count; i++) bakeShape(kind, rows, i * boxSize);
  for (let i = 0; i < city.leafCount; i++) bakeLeaf(i * leafSize);
  castShadows();
  for (const x of lampPosts)
    for (const z of [-190, -248]) bakeLamp(x - west, z, 38);

  function bakeShape(kind: Kind, from: Float32Array, i: number) {
    if (from[i + 2] < back) return;
    const [, y, , , high, , color] = from.subarray(i, i + 7);
    const [facade, glass, seed] =
      kind === 'box' ? from.subarray(i + 8, i + 11) : [0, 0, 0];
    scan(kind, from, i, (sy, left, right, key, side, up) => {
      if (sy < 0 || sy >= height) return;
      // Low things beyond the horizon only fit the 3D view.
      if (side === top && sy < horizon - 2 && y + high <= 12) return;
      const v = Math.floor(up);
      for (let sx = Math.max(0, left); sx < Math.min(right, width); sx++) {
        const at = sy * width + sx;
        if (key < near[at]) continue;
        near[at] = key;
        face[at] = side;
        pane[at] = 0;
        ink[at] = color;
        if (side !== front || !facade) continue;
        const u = sx - left;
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
        office[at] = Math.floor(
          chance(seed + Math.floor(u / (cell * 3)) * 7 + floor * 31) * 256,
        );
        pane[at] =
          1 +
          Math.floor(
            chance(seed + Math.floor(u / cell) * 7 + floor * 31) * 254,
          );
      }
    });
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
    for (const [rows, count] of [
      [city.boxes, city.boxCount],
      [city.tubes, city.tubeCount],
    ] as const)
      for (let i = 0; i < count * boxSize; i += boxSize) {
        const [x, y, z, long, high, wide] = rows.subarray(i, i + 6);
        const [endX, endZ] = rows.subarray(i + 11, i + 13);
        if (y + high < 5 || long < 3 || wide < 3) continue;
        const pointed = Math.min(1, endX, endZ);
        raise(
          x,
          z,
          (long * (1 + Math.min(1, endX))) / 2,
          (wide * (1 + Math.min(1, endZ))) / 2,
          y + high * (0.6 + pointed * 0.4),
        );
      }
    for (let i = 0; i < city.leafCount * leafSize; i += leafSize) {
      const [x, y, z, r] = city.leaves.subarray(i, i + 4);
      raise(x, z, r, r, y + r * 0.6);
    }
    for (const [mask, side] of [
      [morning, 1],
      [afternoon, -1],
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
    // Cache the moving light by column and office group for this slice.
    if (dark < 1)
      for (let x = 0; x < width; x++) {
        const ax = x + west - view.seconds * 19;
        shade[x] =
          sun *
          0.42 *
          Math.max(0, Math.cos(ax * 0.012) + 0.3 * Math.cos(ax * 0.03));
      }
    if (dark > 0)
      for (let i = 177; i < 256; i++) {
        const seed = i / 256;
        const phase = (view.seconds + seed * 101) % (41 + seed * 35);
        occupancy[i] = dark * Math.max(0, Math.min(1, phase, 14 - phase));
      }
    for (let at = from; at < to; at++) {
      const side = face[at];
      if (side === plain) continue;
      const color = ink[at];
      const shadow = 1 - morning[at] * early - afternoon[at] * late;
      const level =
        (side === front ? 0.84 : side === slant ? 0.95 : 1.04) *
        shadow *
        (dark === 1 ? 1 : 1 - shade[at % width]);
      const lamp = (lamps[at] / 255) * dark;
      let r = ((color >> 16) & 255) * (lr * level + lamp * 0.95);
      let g = ((color >> 8) & 255) * (lg * level + lamp * 0.72);
      let b = (color & 255) * (lb * level + lamp * 0.36);
      const window = pane[at];
      if (window) {
        const group = office[at];
        const shift = dark > 0 ? occupancy[group] : 0;
        const power =
          (window < lights ? 1 - shift : 0) + (group >= 216 ? shift : 0);
        const on = power * Math.min(1, dark * 1.4 + 0.15);
        const cool = window % 5 === 0;
        r += (sr - r) * 0.16 * (1 - power) + ((cool ? 190 : 255) - r) * on;
        g += (sg - g) * 0.16 * (1 - power) + ((cool ? 222 : 206) - g) * on;
        b += (sb - b) * 0.16 * (1 - power) + ((cool ? 240 : 128) - b) * on;
      }
      lit[at] =
        (255 << 24) |
        ((b > 255 ? 255 : b) << 16) |
        ((g > 255 ? 255 : g) << 8) |
        (r > 255 ? 255 : r);
    }
  }

  // The row that a moving shape fills. It keeps its own colors between rows.
  let sheet: Uint32Array;
  const paints = [0, 0, 0, 0];
  const fill: Row = (sy, left, right, key, side) => {
    if (sy < 0 || sy >= height) return;
    const paint = paints[side];
    const stop = sy * width + (right > width ? width : right);
    for (let at = sy * width + (left < 0 ? 0 : left); at < stop; at++)
      if (key >= depth[at]) {
        depth[at] = key;
        sheet[at] = paint;
      }
  };
  function drawShapes(
    kind: Kind,
    from: Float32Array,
    count: number,
    { colors, dark }: View,
  ) {
    const [lr, lg, lb] = colors.light.map((channel) => channel / 255);
    for (let i = 0; i < count * boxSize; i += boxSize) {
      const x = from[i] - west;
      const z = from[i + 2];
      const reach = from[i + 3] + Math.abs(from[i + 13]);
      if (z < back || x + reach < 0 || x - reach > width) continue;
      const foot = bottom + z * deep - from[i + 1] * tall;
      if (foot - from[i + 4] - from[i + 5] > height || foot + from[i + 5] < 0)
        continue;
      const color = from[i + 6];
      const glow = from[i + 7];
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
      paints[top] = shade(1.06);
      paints[slant] = shade(0.96);
      paints[front] = shade(0.86);
      scan(kind, from, i, fill);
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
    const slices = 12;
    const moved = Math.abs(total - last) >= 0.02 || view.cut !== cut;
    if (!moved) {
      relight((turn * size) / slices, ((turn + 1) * size) / slices, view);
      turn = (turn + 1) % slices;
    } else relight(0, size, view);
    last = total;
    cut = view.cut;
    whole.set(lit);
    depth.set(near);
    // Only the pixels above the roofs show the sky. It moves so slowly that
    // most frames can keep the last one.
    if (moved || !(Math.abs(view.seconds - painted) < 0.14)) {
      paintSky(behind, width, horizon, view);
      painted = view.seconds;
    }
    for (let at = 0; at < width * horizon; at++)
      if (face[at] === plain) whole[at] = behind[at];
    sheet = whole;
    const { list } = view;
    drawShapes('box', list.boxes, list.boxCount, view);
    drawShapes('tube', list.tubes, list.tubeCount, view);
    drawShapes('ball', list.balls, list.ballCount, view);
    drawLights(view, whole);
  };
}
