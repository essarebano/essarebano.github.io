import { tones, type Tone } from './palette.ts';

export const width = 480;
export const height = 270;
/** The street starts here, in front of every building. */
export const street = 176;
/** The park starts here, on the near side of the avenue. */
export const park = 226;
/** The rail deck of the elevated train. */
export const rail = 146;

/** A repeatable number from 0 to 1, so every visit draws the same place. */
export function chance(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

// An ordered 4 × 4 pattern turns smooth changes into pixel-art steps.
const pattern = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (step) => (step + 0.5) / 16,
);
export const grain = (x: number, y: number) => pattern[(y & 3) * 4 + (x & 3)];

export type Layer = Uint8Array;
/** Tones are stored from 1. Zero leaves the picture behind visible. */
const ink = (tone: Tone) => tones.indexOf(tone) + 1;

function put(layer: Layer, x: number, y: number, tone: Tone) {
  if (x >= 0 && x < width && y >= 0 && y < height)
    layer[y * width + x] = ink(tone);
}
function box(
  layer: Layer,
  [x, y, w, h]: readonly [number, number, number, number],
  tone: Tone,
) {
  for (let dy = 0; dy < h; dy++)
    for (let dx = 0; dx < w; dx++) put(layer, x + dx, y + dy, tone);
}

export interface Window {
  x: number;
  y: number;
  wide: number;
  /** Windows with a low number light up first and go dark last. */
  turn: number;
  far: boolean;
}
type Facade = 'grid' | 'bands' | 'columns';
type Crown = 'flat' | 'steps' | 'mast' | 'slant' | 'tank';
type Wall = 'tower' | 'plaster' | 'brick';
type Building = readonly [
  x: number,
  wide: number,
  top: number,
  facade: Facade,
  crown: Crown,
  wall?: Wall,
];

// Tall clusters stand at both sides. The low middle keeps the sunset in view.
const buildings: readonly Building[] = [
  [-6, 27, 74, 'grid', 'steps'],
  [23, 22, 98, 'bands', 'flat'],
  [47, 26, 57, 'columns', 'mast'],
  [75, 20, 112, 'grid', 'tank', 'plaster'],
  [96, 25, 78, 'bands', 'slant'],
  [123, 19, 119, 'grid', 'tank', 'brick'],
  [143, 24, 62, 'grid', 'steps'],
  [169, 17, 92, 'columns', 'flat'],
  [187, 28, 42, 'columns', 'mast'],
  [217, 21, 72, 'bands', 'slant'],
  [240, 21, 124, 'grid', 'tank', 'plaster'],
  [287, 22, 126, 'grid', 'flat', 'brick'],
  [311, 18, 132, 'bands', 'tank', 'plaster'],
  [360, 19, 126, 'bands', 'tank', 'brick'],
  [381, 23, 88, 'grid', 'steps'],
  [406, 20, 60, 'bands', 'slant'],
  [428, 19, 104, 'grid', 'flat', 'plaster'],
  [449, 25, 51, 'columns', 'mast'],
  [475, 12, 92, 'grid', 'flat'],
];
export const beacons = [
  [60, 39],
  [201, 22],
  [461, 33],
] as const;
export const billboards = [
  { x: 79, y: 117, wide: 13, tall: 10 },
  { x: 289, y: 130, wide: 18, tall: 9 },
  { x: 431, y: 111, wide: 13, tall: 12 },
];
export const clock = { x: 271, y: 112 };
/** A tower that is still going up, with its crane */
export const site = { x: 332, wide: 25, top: 118, mast: 352, jib: 84 };

function drawBuilding(
  layer: Layer,
  windows: Window[],
  [x, wide, top, facade, crown, wall = 'tower']: Building,
  id: number,
) {
  const sun: Tone = wall === 'tower' ? 'towerSun' : wall;
  const shade: Tone = wall === 'tower' ? 'towerShade' : `${wall}Shade`;
  // The face turned to the middle of the sky catches the light.
  const turned = x > 300;
  const side = Math.round(wide * 0.3);
  const roof = (dx: number) =>
    crown === 'slant'
      ? top + Math.round((turned ? wide - dx : dx) * 0.55)
      : top;
  for (let dx = 0; dx < wide; dx++) {
    const shaded = turned ? dx >= wide - side : dx < side;
    for (let y = roof(dx); y < street; y++)
      put(layer, x + dx, y, shaded ? shade : sun);
  }
  const middle = x + (wide >> 1);
  if (crown === 'steps' || crown === 'mast') {
    box(layer, [x + 3, top - 5, wide - 6, 5], shade);
    box(layer, [x + 6, top - 9, wide - 12, 4], sun);
  }
  if (crown === 'mast') box(layer, [middle, top - 20, 1, 12], shade);
  if (crown === 'tank') {
    box(layer, [x + 3, top - 4, 6, 4], 'concreteShade');
    box(layer, [x + wide - 7, top - 2, 4, 2], shade);
  }
  const [across, down, pane, tall] = {
    grid: [3, 4, 2, 2],
    bands: [5, 4, 5, 2],
    columns: [3, 5, 2, 4],
  }[facade];
  for (let y = top + 4; y < street - 14; y += down)
    for (let dx = 2; dx + pane <= wide - 1; dx += across) {
      if (y <= roof(dx) + 2 || y <= roof(dx + pane) + 2) continue;
      box(layer, [x + dx, y, pane, tall], 'glass');
      windows.push({
        x: x + dx,
        y,
        wide: Math.min(pane, 3),
        turn: chance(id * 97 + y * 3.1 + dx * 1.7),
        far: false,
      });
    }
}

/** Everything beyond the avenue, and the windows that light up at night. */
export function drawCity() {
  const layer = new Uint8Array(width * height);
  const windows: Window[] = [];
  let id = 0;
  for (let x = -4; x < width; id++) {
    const wide = 9 + Math.floor(chance(id + 11) * 12);
    const edge = Math.abs(x - 318) / 240;
    const top = Math.round(134 - edge * 34 - chance(id + 60) * 26);
    box(layer, [x, top, wide, street - top], 'farCity');
    if (id % 4 === 0) box(layer, [x + (wide >> 1), top - 8, 1, 8], 'farCity');
    if (id % 3 === 0) box(layer, [x + 2, top - 3, wide - 4, 3], 'farCity');
    for (let y = top + 3; y < street - 10; y += 4)
      for (let dx = 2; dx < wide - 1; dx += 3) {
        put(layer, x + dx, y, 'farGlass');
        windows.push({
          x: x + dx,
          y,
          wide: 1,
          turn: chance(id * 31 + y * 7 + dx),
          far: true,
        });
      }
    x += wide + (chance(id + 200) > 0.7 ? 3 : 0);
  }
  // A clock tower in the manner of Manila City Hall
  const { x, y } = clock;
  box(layer, [x - 14, 146, 29, 32], 'plaster');
  box(layer, [x - 14, 146, 9, 32], 'plasterShade');
  box(layer, [x - 5, y - 5, 11, 60], 'plaster');
  box(layer, [x - 5, y - 5, 3, 60], 'plasterShade');
  box(layer, [x - 6, y - 7, 13, 2], 'concrete');
  box(layer, [x - 4, y - 11, 9, 4], 'plaster');
  box(layer, [x - 2, y - 14, 5, 3], 'brick');
  box(layer, [x, y - 19, 1, 5], 'steel');
  for (let dx = -11; dx < 14; dx += 4)
    if (Math.abs(dx) > 5) {
      box(layer, [x + dx, 151, 2, 5], 'glass');
      windows.push({ x: x + dx, y: 153, wide: 2, turn: 0.2, far: false });
    }
  buildings.forEach((building, i) =>
    drawBuilding(layer, windows, building, i + 1),
  );
  // Bare floors and columns at the construction site
  const { x: left, wide, top, mast, jib } = site;
  for (let y = top; y < street; y += 8)
    box(layer, [left, y, wide, 2], 'concreteShade');
  for (let dx = 0; dx < wide; dx += 8)
    box(layer, [left + dx, top - 4, 1, street - top + 4], 'concrete');
  box(layer, [left, 142, wide, street - 142], 'concreteShade');
  for (let y = jib; y < top + 20; y++) {
    put(layer, mast, y, 'steel');
    put(layer, mast + 3, y, 'steel');
    put(layer, mast + 1 + (y % 2), y, y % 4 < 2 ? 'steel' : 'concreteShade');
  }

  // Billboards and the train line hide some windows.
  return {
    layer,
    windows: windows.filter(
      (pane) =>
        pane.x >= 0 &&
        pane.x < width &&
        layer[pane.y * width + pane.x] ===
          ink(pane.far ? 'farGlass' : 'glass') &&
        !billboards.some(
          (sign) =>
            pane.x > sign.x - 3 &&
            pane.x < sign.x + sign.wide &&
            pane.y > sign.y - 3 &&
            pane.y < sign.y + sign.tall,
        ),
    ),
  };
}

function crownOfLeaves(
  layer: Layer,
  x: number,
  y: number,
  wide: number,
  tall: number,
) {
  for (let dy = -tall; dy <= tall; dy++)
    for (let dx = -wide; dx <= wide; dx++) {
      const edge = Math.hypot(dx / wide, dy / tall);
      const lumps =
        Math.sin((x + dx) * 0.9 + dy * 0.5) * 0.07 +
        Math.sin(dy * 1.1 - dx * 0.4 + x) * 0.07;
      if (edge > 0.93 + lumps) continue;
      const light =
        -dy / tall +
        (dx / wide) * (x < 300 ? 0.35 : -0.35) +
        Math.sin((x + dx) * 0.7) * Math.sin(dy * 0.9 + x) * 0.45 +
        grain(x + dx, y + dy) * 0.4;
      put(
        layer,
        x + dx,
        y + dy,
        light > 0.62 ? 'leafSun' : light > -0.18 ? 'leaf' : 'leafShade',
      );
    }
}

function palm(layer: Layer, x: number, base: number, size: number) {
  const lean = (up: number) => Math.round(Math.sin((up / size) * 1.3) * 5);
  for (let up = 0; up < size; up++) {
    put(layer, x + lean(up), base - up, 'trunk');
    put(layer, x + 1 + lean(up), base - up, up % 3 ? 'trunk' : 'leafShade');
  }
  const topX = x + lean(size);
  for (const [dx, lift, tone] of [
    [-13, 1, 'leafShade'],
    [13, 1, 'leafShade'],
    [-12, 6, 'leaf'],
    [12, 6, 'leaf'],
    [-7, 9, 'leafSun'],
    [8, 9, 'leafSun'],
  ] as const)
    for (let step = 0; step <= 14; step++) {
      const along = step / 14;
      const fx = Math.round(topX + dx * along);
      const fy = Math.round(
        base - size - lift * Math.sin(along * 2.2) + along * along * 9,
      );
      box(layer, [fx, fy, 1, along > 0.2 && along < 0.9 ? 3 : 2], tone);
    }
}

/** The jogging path bends gently through the park. */
export const pathAt = (x: number) =>
  Math.round(236 + Math.sin(x / 62 + 0.6) * 3);

export const lamps = [128, 196, 264, 332, 400];
export const flagpole = { x: 302, top: 158, base: 229 };
/** Commuters wait here for a ride. */
export const shelter = { x: 340, y: 207 };

/** The train line, the avenue and the park. */
export function drawGround(): Layer {
  const layer = new Uint8Array(width * height);
  // Street trees grow behind the avenue.
  for (let i = 0; i < 25; i++) {
    const x = Math.round(i * 20 + chance(i + 8) * 9);
    const size = 6 + Math.round(chance(i + 90) * 3);
    box(layer, [x, street - 8, 1, 8], 'trunk');
    crownOfLeaves(layer, x, street - 9, size, size - 2);
  }
  box(layer, [0, rail, width, 2], 'concrete');
  box(layer, [0, rail + 2, width, 4], 'concreteShade');
  for (let x = 18; x < width; x += 62) {
    box(layer, [x - 4, rail + 6, 11, 2], 'concreteShade');
    box(layer, [x, rail + 8, 3, street - rail - 8], 'concrete');
    box(layer, [x + 2, rail + 8, 1, street - rail - 8], 'concreteShade');
  }

  box(layer, [0, street, width, 2], 'concrete');
  box(layer, [0, street + 2, width, park - street - 11], 'road');
  for (let x = 0; x < width; x++) {
    if (x % 14 < 6) put(layer, x, 190, 'roadLine');
    if (x % 14 < 6) put(layer, x, 208, 'roadLine');
    put(layer, x, 199, 'roadLine');
  }
  box(layer, [0, park - 9, width, 1], 'concreteShade');
  box(layer, [0, park - 8, width, 10], 'concrete');
  for (let x = 6; x < width; x += 12)
    box(layer, [x, park - 8, 1, 9], 'concreteShade');

  for (let y = park + 2; y < height; y++)
    for (let x = 0; x < width; x++) {
      const patch = Math.sin(x / 23 + y / 5) + Math.sin(x / 9 - y / 11);
      const onPath = Math.abs(y - pathAt(x)) <= 4;
      put(
        layer,
        x,
        y,
        onPath
          ? 'path'
          : patch * 0.35 + grain(x, y) * 0.5 > 0.42 ||
              chance(x * 3.3 + y * 17) > 0.975
            ? 'grassShade'
            : 'grass',
      );
    }
  // Hedges and flowers line the path.
  for (const x of [150, 226, 286, 392]) {
    crownOfLeaves(layer, x, 229, 9, 3);
    for (let i = 0; i < 5; i++)
      put(layer, x - 6 + i * 3, 227 + (i % 2), i % 2 ? 'brick' : 'plaster');
  }
  for (const x of lamps) {
    box(layer, [x, 204, 1, 26], 'steel');
  }
  for (const x of [168, 246]) {
    box(layer, [x, 225, 16, 1], 'trunk');
    box(layer, [x, 227, 16, 2], 'trunk');
    box(layer, [x + 2, 229, 1, 2], 'steel');
    box(layer, [x + 13, 229, 1, 2], 'steel');
  }
  const { x, top, base } = flagpole;
  box(layer, [x, top, 1, base - top], 'concrete');
  box(layer, [x - 2, base, 5, 2], 'concrete');
  return layer;
}

/** Large trees frame the park. People pass behind them. */
export function drawTrees(): Layer {
  const layer = new Uint8Array(width * height);
  for (const [x, base, size] of [
    [14, 268, 1.05],
    [66, 266, 0.8],
    [464, 268, 1],
  ]) {
    box(
      layer,
      [x - 2, base - 44 * size, 5, 44 * size].map(Math.round) as [
        number,
        number,
        number,
        number,
      ],
      'trunk',
    );
    for (const [dx, dy, wide, tall] of [
      [-19, -40, 21, 10],
      [20, -41, 22, 10],
      [0, -50, 26, 13],
      [-6, -38, 18, 8],
    ])
      crownOfLeaves(
        layer,
        Math.round(x + dx * size),
        Math.round(base + dy * size),
        Math.round(wide * size),
        Math.round(tall * size),
      );
  }
  palm(layer, 108, 256, 54);
  palm(layer, 408, 254, 48);
  palm(layer, 421, 260, 60);
  for (const [x, y, wide] of [
    [0, 268, 34],
    [56, 272, 26],
    [474, 268, 26],
    [432, 273, 20],
  ])
    crownOfLeaves(layer, x, y, wide, 9);
  return layer;
}
