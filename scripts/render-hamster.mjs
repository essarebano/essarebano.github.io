// Render the sprite sheet and login portrait in apps/web/src/office/hamster/ from the hamster's 3D model.
// Run `pnpm sprites` after changing model.js or the poses in mood.js.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import { hamster, palette } from '../apps/web/src/office/hamster/model.js';
import {
  anchor,
  cell,
  cells,
  columns,
  plushPose,
} from '../apps/web/src/office/hamster/mood.js';

const samples = 4;
// The room looks down at 30 degrees, so height shrinks and depth moves down.
const rise = Math.cos(Math.PI / 6),
  fall = 0.5;
// Light from the desk lamp and window, up and to the left.
const light = [-0.42, 0.78, 0.46];

const names = Object.keys(palette);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((n, i) => Math.round(n + (b[i] - n) * t));
const shadow = [92, 40, 72],
  shine = [255, 214, 150];
// Every colour gets a shaded, plain and lit tone, plus a crease line.
export const colors = [
  [0, 0, 0],
  ...names.flatMap((name) => {
    const base = rgb(palette[name]);
    const [shade, glint] =
      name === 'coal'
        ? [
            [24, 16, 34],
            [168, 150, 176],
          ]
        : [shadow, shine];
    return [
      mix(base, shade, name === 'milk' ? 0.22 : 0.34),
      base,
      mix(base, glint, name === 'milk' ? 0.1 : 0.3),
    ];
  }),
  rgb(palette.ink),
  mix(rgb(palette.brown), shadow, 0.6),
];
// Facial features seen from the front, drawn on whole pixels. Seen from the
// side they fall back to the model's own artwork.
const glyphs = {
  closed: ['#....#', '.####.'],
  blink: ['.####.', '#....#'],
  half: ['####', '.#w#'],
  open: [
    '..###..',
    '.ww###.',
    '#ww####',
    '#######',
    '#####w#',
    '.#####.',
    '..###..',
  ],
  smile: ['#....#', '.####.'],
  wide: ['.####.', '#wwww#', '#w##w#', '#w##w#', '#wwww#', '.####.'],
  squeezed: ['##..', '..##', '##..'],
  frown: ['.##.', '#..#'],
  shout: ['.###.', '#w#w#', '#ttt#', '.###.'],
  gasp: ['.##.', '#rr#', '#rr#', '.##.'],
  sigh: ['.#.', '#r#', '.#.'],
  grit: ['#######', '#w#w#w#', '#######'],
  wavy: ['.##..##', '#..##..'],
  nose: ['pwwpp', '.sss.', '..s..'],
  cross: ['##..', '..##'],
  up: ['.##.', '#..#'],
};
const outline = colors.length - 2,
  crease = colors.length - 1;

/** Rasterise one pose to palette indices. */
export function renderCell({ mood, age, yaw, curve }) {
  const size = cell * samples;
  const depth = new Float32Array(size * size).fill(-Infinity);
  const owner = new Int16Array(size * size).fill(-1);
  const lit = new Float32Array(size * size);
  const pose = {
    ...plushPose(mood, age, undefined, curve),
    hop: 0,
    tremble: 0,
  };
  const { position, normal, parts, features } = hamster(pose);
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
      name === 'nose'
        ? name
        : name === 'mouth'
          ? pose.mouth
          : /Brow/.test(name)
            ? pose.brow
            : pose.eyes;
    const [x, y, z] = turned(at, 0);
    // Paws cover his nose while he washes.
    if (mood === 'groom' && name === 'nose' && pose.hands[0] < 7) continue;
    const aside = Math.atan2(at[0], at[2]) + yaw;
    if (glyphs[kind] && Math.cos(aside) > 0.55)
      stamps.push({
        name,
        kind,
        // Eyes and brows angle towards the nose, so mirror one of each.
        rows: glyphs[kind].map((row) =>
          /^left/.test(name) && ['squeezed', 'cross'].includes(kind)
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
      const plain =
        part.group === 'face' || name === 'ink' || part.group === 'strap';
      const tone = plain ? 1 : l < 0.12 ? 0 : l > 0.8 ? 2 : 1;
      out[i] = 1 + names.indexOf(name) * 3 + tone;
      // The upper legs are continuous with the coat. Only draw the
      // boundary at the pink pads, keeping the paw silhouettes intact.
      const fur =
        pose.striding &&
        part.color === palette.milk &&
        /^(arm|foot)/.test(part.group);
      group[i] = part.flat || fur ? 'body' : part.group;
      deep[i] = best.z / best.n;
    }
  const inks = {
    '#': 'ink',
    w: 'white',
    r: 'mouth',
    t: 'tongue',
    p: 'pink',
    s: 'rose',
  };
  const plain = (name) => 2 + names.indexOf(name) * 3;
  const black = [-1, 0, 1].map((tone) => plain('coal') + tone);
  const thin = ['closed', 'blink', 'squeezed', 'cross', 'up'];
  for (const { name, kind, rows, x, y } of stamps) {
    const marks = rows.flatMap((row, v) =>
      [...row].flatMap((mark, u) => {
        if (mark === '.') return [];
        const at =
          Math.round(x - row.length / 2) +
          u +
          (Math.round(y - rows.length / 2) + v) * cell;
        return [[at, mark]];
      }),
    );
    // Keep thin marks visible against his black patch.
    const patch = /^left/.test(name);
    if (patch && !thin.includes(kind))
      for (const [at] of marks)
        for (const near of [at - 1, at + 1, at - cell, at + cell])
          if (black.includes(out[near])) out[near] = plain('brown') + 1;
    for (const [at, mark] of marks) {
      out[at] =
        patch && thin.includes(kind) && black.includes(out[at])
          ? plain('milk')
          : plain(inks[mark]);
      group[at] = 'body';
    }
  }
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

/** The login portrait. Large square pixels stay crisp at any size. */
export function renderPortrait() {
  const sprite = renderCell({ mood: 'cross', age: 0, yaw: 0.12 });
  const size = 66,
    scale = 8,
    left = anchor[0] - size / 2,
    top = anchor[1] - 46;
  const width = size * scale;
  const pixels = Uint8Array.from(
    { length: width * width },
    (_, i) =>
      sprite[
        left +
          Math.floor((i % width) / scale) +
          (top + Math.floor(i / width / scale)) * cell
      ],
  );
  return { width, height: width, pixels };
}

const file = (name) =>
  fileURLToPath(
    new URL(`../apps/web/src/office/hamster/${name}.png`, import.meta.url),
  );
export const sheetPath = file('sheet'),
  portraitPath = file('portrait');
if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const [path, image] of [
    [sheetPath, renderSheet()],
    [portraitPath, renderPortrait()],
  ]) {
    const png = encodePng(image);
    writeFileSync(path, png);
    console.log(`${path}, ${(png.length / 1024).toFixed(1)} KB`);
  }
