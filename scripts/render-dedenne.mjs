// Render apps/web/src/office/dedenne/sheet.png from the plush's 3D model.
// Run `pnpm sprites` after changing model.js or the poses in mood.js.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import { dedenne, palette } from '../apps/web/src/office/dedenne/model.js';
import {
  anchor,
  cell,
  cells,
  columns,
  plushPose,
} from '../apps/web/src/office/dedenne/mood.js';

const samples = 4;
// The room looks down at 30 degrees, so height shrinks and depth moves down.
const rise = Math.cos(Math.PI / 6),
  fall = 0.5;
// Light from the desk lamp and window, up and to the left.
const light = [-0.42, 0.78, 0.46];

const names = Object.keys(palette);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((n, i) => Math.round(n + (b[i] - n) * t));
const shadow = [124, 34, 60],
  shine = [255, 226, 120];
// Every colour gets a shaded, plain and lit tone, plus a crease line.
export const colors = [
  [0, 0, 0],
  ...names.flatMap((name) => {
    const base = rgb(palette[name]);
    const [shade, glint] =
      name === 'coal'
        ? [
            [38, 22, 44],
            [190, 176, 190],
          ]
        : [shadow, shine];
    return [mix(base, shade, 0.34), base, mix(base, glint, 0.34)];
  }),
  rgb(palette.ink),
  mix(rgb(palette.fur), shadow, 0.72),
];
// Facial features seen from the front, drawn on whole pixels. Seen from the
// side they fall back to the model's own artwork.
const glyphs = {
  closed: ['#....#', '##..##', '.####.'],
  blink: ['######'],
  half: ['#####', '.###.'],
  open: ['.##.', '#w##', '####', '####', '.##.'],
  wide: [
    '..###..',
    '.#www#.',
    '#wwwww#',
    '#ww#ww#',
    '#wwwww#',
    '.#www#.',
    '..###..',
  ],
  squeezed: ['##...', '..##.', '....#', '..##.', '##...'],
  smile: ['#.#.#', '.#.#.'],
  happy: ['#.....#', '.#www#.', '.#ttt#.', '..###..'],
  gasp: ['.##.', '#rr#', '#rr#', '.##.'],
  sigh: ['.#.', '#r#', '.#.'],
  grit: ['#######', '#w#w#w#', '#######'],
  wavy: ['.##..##', '#..##..'],
  nose: ['##'],
};
const outline = colors.length - 2,
  crease = colors.length - 1;

/** Rasterise one pose to palette indices. */
export function renderCell({ mood, age, yaw }) {
  const size = cell * samples;
  const depth = new Float32Array(size * size).fill(-Infinity);
  const owner = new Int16Array(size * size).fill(-1);
  const lit = new Float32Array(size * size);
  const pose = { ...plushPose(mood, age), hop: 0, tremble: 0 };
  const { position, normal, parts, features } = dedenne(pose);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const turned = (list, i) => [
    list[3 * i] * c + list[3 * i + 2] * s,
    list[3 * i + 1],
    list[3 * i + 2] * c - list[3 * i] * s,
  ];
  const stamps = [];
  for (const [name, at] of Object.entries(features)) {
    const kind =
      name === 'nose' ? name : name === 'mouth' ? pose.mouth : pose.eyes;
    const [x, y, z] = turned(at, 0);
    const aside = Math.atan2(at[0], at[2]) + yaw;
    if (glyphs[kind] && Math.cos(aside) > 0.55)
      stamps.push({
        name,
        // Eyes squeeze towards the nose, so mirror one of them.
        rows: glyphs[kind].map((row) =>
          name === 'left' && kind === 'squeezed'
            ? [...row].reverse().join('')
            : row,
        ),
        x: anchor[0] + x,
        y: anchor[1] - y * rise + z * fall,
      });
  }
  parts.forEach((part, id) => {
    if (stamps.some(({ name }) => name === part.feature)) return;
    for (let k = part.first; k < part.first + part.count; k += 3) {
      const corners = [0, 1, 2].map((j) => {
        const [x, y, z] = turned(position, k + j);
        const n = turned(normal, k + j);
        return {
          x: (anchor[0] + x) * samples,
          y: (anchor[1] - y * rise + z * fall) * samples,
          z: z * rise + y * fall + (part.flat ? 0.4 : 0),
          l: n[0] * light[0] + n[1] * light[1] + n[2] * light[2],
        };
      });
      const [p, q, r] = corners;
      const area = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y);
      // Artwork on the far side of the body stays hidden behind it.
      if (Math.abs(area) < 1e-6) continue;
      const xs = corners.map((v) => v.x),
        ys = corners.map((v) => v.y);
      const x1 = Math.min(size - 1, Math.floor(Math.max(...xs))),
        y1 = Math.min(size - 1, Math.floor(Math.max(...ys)));
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= y1; y++)
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= x1; x++) {
          const u = x + 0.5,
            v = y + 0.5;
          const b = ((u - p.x) * (r.y - p.y) - (r.x - p.x) * (v - p.y)) / area,
            d = ((q.x - p.x) * (v - p.y) - (u - p.x) * (q.y - p.y)) / area,
            a = 1 - b - d;
          if (a < -1e-6 || b < -1e-6 || d < -1e-6) continue;
          const z = a * p.z + b * q.z + d * r.z,
            i = x + y * size;
          if (z <= depth[i]) continue;
          depth[i] = z;
          owner[i] = id;
          lit[i] = a * p.l + b * q.l + d * r.l;
        }
    }
  });

  const out = new Uint8Array(cell * cell);
  const group = new Array(cell * cell),
    deep = new Float32Array(cell * cell);
  for (let y = 0; y < cell; y++)
    for (let x = 0; x < cell; x++) {
      const votes = new Map();
      let covered = 0;
      for (let v = 0; v < samples; v++)
        for (let u = 0; u < samples; u++) {
          const i = x * samples + u + (y * samples + v) * size;
          if (owner[i] < 0) continue;
          covered++;
          const part = parts[owner[i]];
          const vote = votes.get(part) ?? { n: 0, l: 0, z: 0 };
          vote.n++;
          vote.l += lit[i];
          vote.z += depth[i];
          votes.set(part, vote);
        }
      const slim = [...votes.keys()].some((p) => /whisker/.test(p.group));
      if (covered < (slim ? 0.35 : 0.5) * samples ** 2) continue;
      // Small features outvote the fur behind them.
      const weight = (part) =>
        part.group === 'face' ? 1.5 : /whisker/.test(part.group) ? 1.4 : 1;
      const [part, best] = [...votes].sort(
        (a, b) => b[1].n * weight(b[0]) - a[1].n * weight(a[0]),
      )[0];
      const i = x + y * cell;
      const l = best.l / best.n;
      const name = names.find((key) => palette[key] === part.color);
      const plain = part.group === 'face' || ['ink', 'cheek'].includes(name);
      const tone = plain ? 1 : l < 0.12 ? 0 : l > 0.8 ? 2 : 1;
      out[i] = 1 + names.indexOf(name) * 3 + tone;
      group[i] = part.flat ? 'body' : part.group;
      deep[i] = best.z / best.n;
    }
  const inks = {
    '#': 'ink',
    w: 'white',
    r: 'mouth',
    t: 'tongue',
  };
  for (const { rows, x, y } of stamps)
    rows.forEach((row, v) =>
      [...row].forEach((mark, u) => {
        if (mark === '.') return;
        const i =
          Math.round(x - row.length / 2) +
          u +
          (Math.round(y - rows.length / 2) + v) * cell;
        out[i] = 2 + names.indexOf(inks[mark]) * 3;
        group[i] = 'body';
      }),
    );
  const base = out.slice();
  const around = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < cell; y++)
    for (let x = 0; x < cell; x++) {
      const i = x + y * cell;
      for (const [dx, dy] of around) {
        const u = x + dx,
          v = y + dy;
        if (u < 0 || v < 0 || u >= cell || v >= cell) continue;
        const j = u + v * cell;
        if (!base[j]) continue;
        if (!base[i]) {
          if (!/whisker/.test(group[j])) out[i] = outline;
        } else if (
          group[i] !== group[j] &&
          deep[j] - deep[i] > 1.6 &&
          !/whisker/.test(group[i] + group[j])
        )
          out[i] = crease;
      }
    }
  return out;
}

export function renderSheet() {
  const width = cell * columns,
    height = cell * Math.ceil(cells.length / columns);
  const pixels = new Uint8Array(width * height);
  cells.forEach((frame, n) => {
    const sprite = renderCell(frame);
    const left = (n % columns) * cell,
      top = Math.floor(n / columns) * cell;
    for (let y = 0; y < cell; y++)
      pixels.set(
        sprite.subarray(y * cell, (y + 1) * cell),
        left + (top + y) * width,
      );
  });
  return { width, height, pixels };
}

export function encodePng({ width, height, pixels }) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++)
    rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(colors.flat())),
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export const sheetPath = fileURLToPath(
  new URL('../apps/web/src/office/dedenne/sheet.png', import.meta.url),
);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const png = encodePng(renderSheet());
  writeFileSync(sheetPath, png);
  console.log(`${cells.length} frames, ${(png.length / 1024).toFixed(1)} KB`);
}
