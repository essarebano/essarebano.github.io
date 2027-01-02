// Everything that drives. Each vehicle is a 3D model with a front, a rear and
// two sides, made of the parts in mesh.js and in the same units. Both cameras
// and the mirror draw the same one.
import { oval as glowing, rect as lit } from './pixel.js';
import { build, long, projector } from './mesh.js';
import { face, oval, rect, shade } from './tone.js';
/** @import { Parts, Place } from './mesh.js' */

const ink = '#221936',
  white = '#fff4cf',
  glass = '#2c4568',
  glint = '#7fb4cf',
  chrome = '#c9d6e0',
  tire = '#1b1730',
  red = '#ff3b4b',
  amber = '#ffc24d',
  cyan = '#56fff4';
export const paint = ['#ffd34f', '#f4f1ff', '#4fd8e8', '#ff9a3d', '#b98bff'];

function plate({ mark, front }, h, color = white, ahead = 0) {
  mark(-4, h, 8, 3.4, color, -0.03);
  mark(-2.6, h + 1.2, 5.2, 1, '#5d5470', -0.03, 3);
  if (!ahead) return;
  front(-4, 4.2, 8, 3, color, ahead + 0.03);
  front(-2.6, 5.2, 5.2, 1, '#5d5470', ahead + 0.03, 3);
}
/** A bumper at the rear, and one at the nose when `ahead` says where it is. */
function bumper({ block, mark, front }, half, h, ahead = 0, color = '#454058') {
  block(half, h, h + 3.4, -0.03, 0.03, color);
  mark(1 - half, h + 2.2, 2 * half - 2, 1, '#9b94ac', -0.03);
  if (!ahead) return;
  block(half, h, h + 3.4, ahead - 0.03, ahead + 0.03, color);
  front(1 - half, h + 2.2, 2 * half - 2, 1, '#9b94ac', ahead + 0.03);
}
/** How far out the side of a car is at each height, as it leans in. */
const lean = (half, low, top, high) => (h) =>
  half - ((half - top) * (h - low)) / (high - low);
/**
 * What cars have in common: a body and a cabin that taper, glass all around,
 * doors, mirrors and four wheels under arches.
 * @param {Parts} parts
 * @param {object} shape
 * @param {string} shape.color
 * @param {number[][]} shape.body stations from the rear to the nose
 * @param {number[][]} [shape.cabin] stations over the belt line
 * @param {[number, number][][]} [shape.panes] windows along each side
 * @param {[number, number]} shape.axles
 * @param {number} [shape.r] the size of the wheels
 * @param {number[]} [shape.seams] where the doors meet
 * @param {string} [shape.rim]
 */
function coach(parts, { color, body, cabin, panes = [], axles, ...rest }) {
  const { block, shell, sides, wheels, arches, twins, fine } = parts;
  const { r = 6, seams = [], rim } = rest;
  const [, low, high, half, top] = body[body.length >> 1];
  const side = lean(half, low, top, high);
  const d1 = body[body.length - 1][0];
  block(half - 4, 2.4, low + 2, 0.06, d1 - 0.06, '#241f3a');
  shell(body, color);
  for (const d of axles) {
    arches(d, half + 0.1, r, low);
    wheels(d, half + 0.5, r, 5.4, rim);
  }
  // A darker sill, the seams of the doors and their handles
  const sill = axles.map((d, i) => d + ((i ? -1 : 1) * (r + 1.3)) / long);
  const strip = (from, to, h, tall, paint) =>
    sides(
      (at) => side(at) + 0.05,
      [
        [from, h],
        [to, h],
        [to, h + tall],
        [from, h + tall],
      ],
      paint,
    );
  strip(sill[0], sill[1], low, 1.8, shade(color, 0.55));
  if (fine) {
    for (const d of seams) strip(d, d + 0.012, low + 2, high - low - 2, ink);
    for (const d of seams.slice(0, -1))
      strip(d + 0.03, d + 0.075, high - 2.6, 1, shade(color, 0.6));
    strip(0.05, d1 - 0.06, high - 1, 0.8, shade(color, 1.3));
  }
  if (!cabin) return;
  const last = cabin.length - 1;
  shell(
    cabin,
    color,
    cabin.slice(1).map((_, i) => (i && i < last - 1 ? color : glass)),
  );
  const [, base, roof, wide, narrow] = cabin[1];
  const slant = lean(wide, base, narrow, roof);
  for (const pane of panes) sides((h) => slant(h) + 0.05, pane, glass, 2);
  if (panes[0] && fine) {
    // Light runs across the last window.
    const [[d, h]] = panes[panes.length - 1];
    sides(
      (y) => slant(y) + 0.05,
      [
        [d + 0.03, h],
        [d + 0.055, h],
        [d + 0.09, roof - 1.6],
        [d + 0.065, roof - 1.6],
      ],
      glint,
      3,
    );
  }
  twins(wide + 2.2, 1.4, base + 0.6, base + 3.4, d1 * 0.66, d1 * 0.7, color);
}

/** @type {Record<string, (parts: Parts, color: string) => void>} */
export const models = {
  sedan(parts, color) {
    const { mark, pair, front, lamps, beams, grille, sides } = parts;
    coach(parts, {
      color,
      body: [
        [0, 5.4, 12.6, 14.4, 13.2],
        [0.05, 4, 14.6, 16, 14.8],
        [0.25, 4, 15.2, 16.2, 15],
        [0.7, 4, 14.8, 16.2, 15],
        [0.94, 4, 12.4, 15.8, 14.2],
        [1, 5, 11.8, 14.6, 13.2],
      ],
      cabin: [
        [0.13, 14.4, 14.8, 13.6, 13.4],
        [0.29, 14.6, 23, 14.2, 11.2],
        [0.56, 14.6, 23.6, 14.2, 11.4],
        [0.77, 14, 14.6, 13.8, 13.6],
      ],
      panes: [
        [
          [0.2, 15.6],
          [0.44, 15.6],
          [0.44, 22],
          [0.305, 22],
        ],
        [
          [0.46, 15.6],
          [0.715, 15.6],
          [0.58, 22.2],
          [0.46, 22.2],
        ],
      ],
      axles: [0.19, 0.81],
      seams: [0.3, 0.45, 0.68],
    });
    // The rear: a lid, two wide lamps and a strip of chrome.
    mark(-12.6, 11.9, 25.2, 0.9, shade(color, 1.4));
    mark(-13, 7, 26, 4.4, shade(color, 0.72));
    lamps(7.4, 7.6, 5.6, 3.2);
    pair(5.4, 7.6, 2, 3.2, amber);
    plate(parts, 7.4, white, 1);
    bumper(parts, 14.8, 3.6, 1);
    // The face: headlights that run around the corner, and a grille.
    grille(5, 7.2, 3);
    beams(7.3, 7.6, 5, 2.8);
    front(-12, 10.2, 24, 0.7, shade(color, 1.3), 1);
    sides(
      15.9,
      [
        [0.95, 7.8],
        [0.985, 7.8],
        [0.985, 10],
        [0.95, 10.4],
      ],
      '#f4f0dc',
      2,
    );
    sides(
      15.9,
      [
        [0.01, 8],
        [0.05, 8],
        [0.05, 10.8],
        [0.01, 10.8],
      ],
      red,
      2,
    );
  },
  taxi(parts) {
    const { block, solid, mark, front, flank, fine } = parts;
    models.sedan(parts, '#fbf7ea');
    // A checkered belt, and a roof sign that is lit at night.
    for (let u = -12; u < 12; u += 4) mark(u, 12.9, 2, 1.4, ink, 0.02);
    if (fine)
      for (let i = 0; i < 9; i++)
        flank(
          16.3,
          9.4 + (i % 2) * 1.4,
          10.8 + (i % 2) * 1.4,
          0.31 + i * 0.04,
          0.35 + i * 0.04,
          ink,
        );
    solid(-6, 6, 23, 27, 0.4, 0.5, '#ffc62f');
    mark(-4.5, 24.2, 9, 1.5, '#7c4a1f', 0.4);
    front(-4.5, 24.2, 9, 1.5, '#7c4a1f', 0.5);
    block(0.6, 23, 23.3, 0.3, 0.32, ink);
  },
  suv(parts, color) {
    const { block, mark, pair, lamps, beams, grille, twins, disc } = parts;
    coach(parts, {
      color,
      body: [
        [0, 5.4, 16, 15.6, 14.6],
        [0.04, 5, 17, 16.6, 15.4],
        [0.3, 5, 17.2, 16.8, 15.6],
        [0.74, 5, 17, 16.8, 15.6],
        [0.96, 5, 15.2, 16.4, 15],
        [1, 5.6, 13.6, 15.4, 14],
      ],
      cabin: [
        [0.01, 16, 16.4, 14.6, 14.2],
        [0.05, 16.4, 26, 14.8, 12.4],
        [0.6, 16.4, 26.4, 14.8, 12.6],
        [0.76, 16.4, 17, 14.6, 14.4],
      ],
      panes: [
        [
          [0.07, 17.4],
          [0.25, 17.4],
          [0.25, 24.6],
          [0.07, 24.6],
        ],
        [
          [0.28, 17.4],
          [0.47, 17.4],
          [0.47, 24.8],
          [0.28, 24.8],
        ],
        [
          [0.5, 17.4],
          [0.72, 17.4],
          [0.61, 24.8],
          [0.5, 24.8],
        ],
      ],
      axles: [0.19, 0.81],
      r: 7,
      seams: [0.265, 0.485, 0.73],
    });
    // Roof rails, and the spare wheel on the back door.
    twins(11, 0.7, 26.4, 28, 0.1, 0.56, ink);
    block(6, 7, 17.6, -0.07, 0, tire, [1, 0, 0]);
    disc(0, 12.3, 3.6, '#b9b3c9', -0.07);
    disc(0, 12.3, 1.3, ink, -0.07, false, 3);
    lamps(11, 9.5, 3.4, 5);
    pair(11, 8, 3.4, 1.5, amber);
    bumper(parts, 16, 4, 1);
    grille(7, 8.4, 4.4, chrome, 1, true);
    beams(8.8, 9, 4.4, 4, 1, true);
    mark(-4, 4.6, 8, 2.6, white, -0.03, 3);
  },
  pickup(parts, color) {
    const { block, shell, solid, mark, pair, lamps, beams, grille } = parts;
    const { front, sides } = parts;
    coach(parts, {
      color,
      body: [
        [0, 5.4, 14.4, 15.4, 15],
        [0.03, 5, 14.8, 16, 15.4],
        [0.48, 5, 14.8, 16.2, 15.4],
        [0.8, 5, 15, 16.2, 15.2],
        [1.06, 5, 13.8, 16, 14.8],
        [1.1, 5.6, 12.4, 15, 13.8],
      ],
      axles: [0.22, 0.89],
      r: 6.6,
      seams: [0.5, 0.64, 0.78],
    });
    const cabin = [
      [0.46, 14.4, 15, 14, 13.8],
      [0.49, 14.6, 24, 14.2, 12],
      [0.7, 14.6, 24.4, 14.2, 12.2],
      [0.86, 14.6, 15.2, 14, 13.8],
    ];
    shell(cabin, color, [glass, color, glass]);
    mark(-11, 16.4, 22, 6.4, glass, 0.48);
    sides(
      lean(14.3, 14.6, 12.2, 24.2),
      [
        [0.51, 15.8],
        [0.82, 15.8],
        [0.71, 22.8],
        [0.51, 22.8],
      ],
      glass,
    );
    sides(
      lean(14.3, 14.6, 12.2, 24.2),
      [
        [0.64, 15.8],
        [0.655, 15.8],
        [0.655, 22.8],
        [0.64, 22.8],
      ],
      color,
      2,
    );
    // An open bed with sacks of rice and crates of mangoes.
    block(13, 14.8, 14.95, 0.05, 0.46, '#4d4862');
    solid(-11.5, 0, 14, 19, 0.2, 0.42, '#e8d3a2', [1.5, 0.02, 0.02]);
    solid(1.5, 11, 14, 18.4, 0.18, 0.42, '#c98142');
    for (let u = 2.5; u < 10; u += 2.6)
      mark(u, 17.6, 1.8, 1.8, '#ffb52e', 0.17);
    mark(-5, 12, 10, 1.4, shade(color, 0.7));
    lamps(11.6, 8, 2.8, 4.6);
    pair(11.6, 6.8, 2.8, 1.3, amber);
    plate(parts, 7.4, white, 1.1);
    bumper(parts, 15.2, 3.4, 1.1);
    grille(6.4, 8, 3.6, chrome, 1.1);
    beams(7.9, 8, 4.8, 3.6, 1.1);
    front(-3, 9.2, 6, 1.2, color, 1.1, 5);
  },
  truck(parts, color) {
    const { block, mark, pair, lamps, beams, grille, wheels } = parts;
    const { shell, sides, front, flank, twins } = parts;
    for (const d of [0.22, 1.2]) wheels(d, 16.4, 6.6, 6, '#d8d2e2');
    block(13, 5, 10, 0, 1.36, '#3a3550');
    // The cab
    shell(
      [
        [0.99, 6, 27, 15, 14.4],
        [1.03, 6, 29, 15.4, 14.4],
        [1.3, 6, 29, 15.4, 14.4],
        [1.37, 6, 17, 15.4, 15],
        [1.4, 6.4, 15.6, 14.8, 14.4],
      ],
      color,
      [color, color, glass, color],
    );
    sides(
      lean(15.5, 6, 14.5, 29),
      [
        [1.12, 17.6],
        [1.34, 17.6],
        [1.295, 26.4],
        [1.12, 26.4],
      ],
      glass,
    );
    flank(15.5, 7.4, 16, 1.1, 1.11, ink);
    twins(17, 1, 18, 24, 1.31, 1.33, ink);
    beams(8.6, 8, 4.6, 3.4, 1.4);
    grille(7, 8.4, 5, chrome, 1.4);
    front(-5, 14, 10, 1, white, 1.4);
    block(15.4, 3.4, 6.8, 1.37, 1.43, '#454058');
    front(-4, 3.8, 8, 2.6, white, 1.43);
    // The box
    block(16.5, 10, 37, 0, 0.97, '#e9e4f2');
    flank(16.55, 26, 31, 0.05, 0.92, color);
    flank(16.55, 24, 25, 0.05, 0.92, shade(color, 0.7));
    // Double doors with locking bars, and the company color.
    mark(-15, 30, 30, 4.6, color);
    mark(-0.5, 11, 1, 24, '#6d6684');
    for (const u of [-5.6, 4.6]) {
      mark(u, 11, 1, 18.6, '#9a93ad');
      mark(u - 1.5, 19, 4, 1.4, ink, 0, 3);
    }
    for (let u = -15; u < 14; u += 6) {
      mark(u, 11, 3, 1.6, red);
      mark(u + 3, 11, 3, 1.6, white);
    }
    pair(9.6, 1.6, 6, 6, '#2b2740', -0.02);
    lamps(11.4, 7, 1.6, 2.6);
    plate(parts, 6.4);
    bumper(parts, 9, 4.4);
  },
  bus(parts, color) {
    const { block, mark, pair, lamps, beams, grille, wheels, arches } = parts;
    const { front, sides, shell } = parts;
    const shellColor = '#f6f1e4';
    block(13, 3, 7, 0.06, 1.54, '#241f3a');
    shell(
      [
        [0, 5, 36.6, 17, 15.4],
        [0.03, 5, 38, 17, 15.6],
        [1.54, 5, 38, 17, 15.6],
        [1.6, 5, 36, 17, 15.4],
      ],
      shellColor,
    );
    const side = lean(17.05, 5, 15.65, 38);
    const belt = (h0, h1, d0, d1, paint, layer = 1) =>
      sides(
        side,
        [
          [d0, h0],
          [d1, h0],
          [d1, h1],
          [d0, h1],
        ],
        paint,
        layer,
      );
    belt(16.6, 19.6, 0, 1.6, '#eb4a43');
    belt(10.4, 13, 0, 1.6, color);
    belt(20.4, 31, 0.03, 1.57, glass);
    for (let i = 1; i < 7; i++)
      belt(20.4, 31, i * 0.22, i * 0.22 + 0.02, shellColor, 2);
    // The door near the front, on the curb side and the other one alike
    belt(6, 31, 1.36, 1.5, '#39405f', 2);
    belt(6, 31, 1.425, 1.435, shellColor, 3);
    for (const d of [0.3, 1.24]) {
      arches(d, 17.1, 6.6, 5);
      wheels(d, 17.3, 6.6, 6, '#d8d2e2');
    }
    // An aircon pod on the roof
    block(10, 38, 41, 0.3, 0.8, '#b9bcd0', [1, 0.03, 0.03]);
    // The rear: a window, a lit destination board and the engine's vents.
    mark(-15, 20, 30, 10.6, glass);
    mark(-15.6, 16.6, 31.2, 3, '#eb4a43');
    mark(-12, 32, 24, 3.8, ink);
    for (let u = -9; u < 8; u += 3.2) mark(u, 33.2, 2, 1.5, amber, 0, 3, true);
    mark(-13, 28.6, 12, 1, glint, 0, 3);
    for (const u of [-0.6]) mark(u, 20, 1.2, 10.6, shellColor, 0, 3);
    mark(-16, 10.4, 32, 2.6, color);
    for (let h = 6.4; h < 10; h += 1.6) mark(-6, h, 12, 0.7, '#7c7690');
    lamps(12, 12.4, 3.4, 3.8);
    pair(12, 7.4, 3.4, 2, amber);
    plate(parts, 12.4);
    bumper(parts, 16.6, 3, 1.6);
    // The front: one tall windscreen under the board, and a wide face.
    front(-15, 17, 30, 14, glass, 1.6);
    front(-0.5, 17, 1, 14, '#1d2c46', 1.6, 3);
    front(-13, 27, 10, 1.2, glint, 1.6, 3);
    front(-12, 32, 24, 3.6, ink, 1.6);
    for (let u = -9; u < 8; u += 3.2) front(u, 33, 2, 1.5, amber, 1.6, 3, true);
    front(-16.4, 13.4, 32.8, 2.6, '#eb4a43', 1.6);
    beams(10, 8, 5, 3.6, 1.6);
    grille(7.6, 8, 3.6, chrome, 1.6);
  },
  jeepney(parts, color) {
    const { block, shell, solid, mark, pair, lamps, beams, grille } = parts;
    const { front, flank, wheels, arches, twins, disc, fine } = parts;
    const { party } = parts.place;
    // A long steel hood in front of a stretched body with open windows.
    block(12, 3, 7, 0.06, 1.34, '#241f3a');
    shell(
      [
        [1.04, 6, 18, 12, 11],
        [1.34, 6, 16.4, 11, 9.6],
        [1.4, 7, 15, 10, 9],
      ],
      chrome,
    );
    block(15.6, 6, 15, 0, 1.12, chrome);
    flank(15.7, 11, 14.4, 0, 1.12, color);
    if (fine) {
      for (let i = 0; i < 7; i++)
        flank(
          15.7,
          7.4,
          9.6,
          0.08 + i * 0.15,
          0.15 + i * 0.15,
          ['#4b9bd8', '#ec4a3e', '#ffd24a'][i % 3],
        );
      // Horses and stars of polished steel along the hood
      for (const u of [-5, 5])
        solid(u - 0.7, u + 0.7, 16, 20, 1.3, 1.34, white);
      solid(-1, 1, 16, 21.5, 1.34, 1.38, '#f4f8ff');
    }
    block(15, 15, 23, 0, 1.06, '#3a3f63', [0, 0, 0.05]);
    for (let d = 0.02; d < 1.05; d += 0.2)
      flank(15.1, 15, 23, d, d + 0.025, chrome);
    // Whoever rides along looks out of the windows.
    for (let i = 0; i < 4; i++)
      flank(
        15.1,
        16,
        20.6,
        0.09 + i * 0.2,
        0.17 + i * 0.2,
        ['#a8664a', '#e0996c', '#c98a5a', '#8f5a40'][i],
      );
    block(16.4, 23, 26, -0.04, 1.18, party ? color : '#ec4a3e');
    flank(16.45, 24, 25, -0.02, 1.16, '#ffd24a');
    block(15.4, 26, 28, -0.02, 1.1, chrome);
    // Luggage on the roof
    solid(-11, -1, 28, 33, 0.3, 0.62, '#b9733f', [0.8, 0.02, 0.02]);
    solid(0.5, 9, 28, 32, 0.36, 0.7, '#4c9a78', [0.8, 0.02, 0.02]);
    twins(14, 0.6, 28, 30.4, 0.04, 1, '#8d99ad');
    for (const d of [0.24, 1.2]) {
      arches(d, d > 1 ? 12.1 : 15.8, 6, 6);
      wheels(d, d > 1 ? 15 : 15.9, 6, 4.6, '#f4f8ff');
    }
    // Front fenders over the wheels
    for (const u of [-13.4, 13.4])
      solid(u - 2.6, u + 2.6, 11.6, 14, 1.08, 1.34, color, [0.4, 0.03, 0.03]);
    // The open rear door, its step and the passengers on both benches
    mark(-15.2, 15, 30.4, 8, '#2a2b47');
    pair(8, 15, 4.6, 5.6, '#a8664a', 0);
    mark(-12.6, 15, 4.6, 3, '#ffd24a', 0, 3);
    mark(8, 15, 4.6, 3, '#5fc6c0', 0, 3);
    pair(7, 6, 1.4, 17, white);
    mark(-7, 6, 14, 17, '#171428');
    mark(-4, 14, 8, 6, '#59557d', 0, 3);
    mark(-16, 24, 32, 1, '#ffd24a', -0.04);
    for (const u of [-13, 10.4]) mark(u, 7.6, 2.6, 2.6, '#4b9bd8');
    // Flags along the edge of the roof for a fiesta
    if (party)
      for (let i = 0; i < 8; i++) {
        mark(-16 + i * 4.1, 18.5 + (i % 2), 3, 5, paint[(i * 2) % 5], -0.05);
        front(-16 + i * 4.1, 18.5 + (i % 2), 3, 5, paint[(i * 2) % 5], 1.19);
      }
    lamps(9.4, 11.4, 5, 2.4);
    block(8, 3, 5, -0.08, 0, chrome);
    mark(-3.6, 7, 7.2, 3, white, 0, 4);
    // The face: a windscreen, a name board, an upright grille and round lamps.
    front(-14, 17, 28, 5.6, glass, 1.07, 3);
    front(-0.5, 17, 1, 5.6, chrome, 1.07, 4);
    front(-12, 23.4, 24, 2.2, '#2a2b47', 1.18);
    for (let u = -9; u < 8; u += 3) front(u, 24, 2, 1, white, 1.18, 3);
    grille(5, 8, 6, '#f4f8ff', 1.4, true);
    beams(6.4, 9, 3.6, 3.6, 1.4, true);
    block(14, 4, 7, 1.38, 1.44, chrome);
    front(-3.6, 4.4, 7.2, 2.2, white, 1.44);
    for (const u of [-10, 10]) disc(u, 5.4, 1.2, amber, 1.44, true);
  },
  police(parts) {
    const { solid, block, mark, front, flank, place, glow } = parts;
    models.sedan(parts, '#f4f1ff');
    flank(16.35, 7, 10, 0.3, 0.7, '#2f5fd0');
    flank(16.35, 10.4, 11.2, 0.3, 0.7, '#ffc62f');
    mark(-12.6, 12.6, 25.2, 1.2, '#2f5fd0', 0.01);
    front(-10, 11.2, 20, 0.9, '#2f5fd0', 1);
    block(9, 23.4, 24.4, 0.38, 0.5, ink);
    // The two lamps take turns.
    for (const [u, color, on] of [
      [-8, red, place.blink],
      [1, '#3f7bff', !place.blink],
    ]) {
      solid(u, u + 7, 24.4, 27.8, 0.4, 0.48, on ? color : '#4b3f63');
      if (!on) continue;
      for (const ahead of [false, true]) {
        const d = ahead ? 0.48 : 0.4;
        (ahead ? front : mark)(u + 1.5, 25.4, 4, 1.6, white, d, 2, true);
        glow(u + 3.5, 26, d, 15, color + '48', ahead);
      }
    }
  },
  /** See drawVehicle. */
  patrol: (parts) => models.police(parts, white),
  barrier(parts) {
    barricade(parts);
    person(parts, 9, 0.16, '#ff8a3d', '#ffd24a');
  },
  post(parts) {
    barricade(parts);
    person(parts, -9, 0.16, '#2f4f9f', '#1d2b57');
  },
  /** It flattens what the crew has filled in. */
  roller(parts) {
    const { block, solid, mark, lamps } = parts;
    block(15, 0, 13, 0.62, 0.95, '#8d86a1');
    block(11, 6, 16, 0.14, 0.7, '#ffb52e', [1, 0.02, 0.02]);
    block(15, 0, 14, 0, 0.3, '#77708c');
    mark(-15, 9, 30, 1.4, '#b9b3c9');
    mark(-15, 4, 30, 1, '#57506b');
    person(parts, 0, 0.34, '#ff8a3d', '#ffd24a');
    for (const u of [-10, 9]) solid(u, u + 1, 16, 34, 0.24, 0.27, ink);
    block(12, 34, 36.4, 0.18, 0.66, '#ffb52e');
    lamps(8, 31.6, 2.4, 2, amber, 0.2);
  },
  /** On its way across the road, with an egret on its back. */
  carabao({ solid, mark }) {
    for (const u of [-14, -9, 6, 11])
      solid(u, u + 4, 0, 9, 0.1, 0.2, '#5f555d');
    solid(-17, 15, 8, 23, 0, 0.34, '#857a80', [2, 0.04, 0.04]);
    mark(-15, 9, 28, 3, '#6f646b');
    solid(13, 23, 12, 22, 0, 0.22, '#978b90', [1, 0, 0]);
    mark(20, 12, 3, 4, '#d8cfdc');
    mark(18, 17, 2, 2, ink);
    mark(-19, 9, 2, 12, '#5f555d');
    // Long horns that sweep back.
    for (const [u, h, w] of [
      [14, 22, 3],
      [9, 24, 6],
      [5, 26, 5],
    ])
      mark(u, h, w, 2.4, '#fff4cf');
    solid(-7, -3, 23, 29, 0.1, 0.16, white);
    mark(-3, 27, 3, 1.4, amber, 0.1);
  },
  motorcycle(parts, color) {
    rider(parts, 0, color, color, '#3f4a78');
  },
  motoTaxi(parts) {
    rider(parts, 0, '#1c6fd0', '#35e0f0', '#1c6fd0', true);
  },
  tricycle(parts, color) {
    const { solid, mark } = parts;
    rider(parts, -8, color, '#ffdf5a', '#c94a5c');
    // A covered sidecar with a passenger, and one roof over everyone.
    solid(7, 11, 0, 7, 0.1, 0.3, tire);
    solid(-1, 14, 3, 12, 0, 0.66, color, [0.6, 0, 0.1]);
    solid(0, 13.4, 12, 22, 0.04, 0.6, '#39345a');
    mark(3.6, 12, 7, 5, '#f05a86', 0.04);
    mark(4.6, 16, 5, 4.6, '#e0996c', 0.04);
    mark(4.2, 19.4, 5.8, 2, ink, 0.04);
    mark(0.6, 9.6, 12.8, 1.4, white);
    mark(2.4, 4.6, 8.6, 3, '#ffc83f');
    solid(-14, 15, 23.6, 26.4, -0.04, 0.72, '#ffc83f', [1, 0.02, 0.04]);
    for (let u = -12; u < 14; u += 6) mark(u, 23.6, 3, 1.2, '#ec4a3e', -0.04);
    for (const u of [-1, 12.6]) solid(u, u + 1, 12, 24, 0, 0.04, chrome);
    mark(11.4, 6.4, 2.2, 2.6, red);
  },
};
/** A striped board on two legs, with lamps that warn at night. */
function barricade({ solid, block, mark, twins, lamps }) {
  twins(15, 1.2, 0, 12, 0, 0.1, '#5d5470');
  block(20, 11, 19, 0, 0.05, white);
  for (let u = -20; u < 20; u += 8) mark(u, 11, 4, 8, '#ef4b4e');
  block(20, 4, 7, 0, 0.05, '#ef4b4e');
  for (let u = -16; u < 20; u += 8) mark(u, 4, 4, 3, white);
  for (const u of [-18, 15]) solid(u, u + 3, 19, 22, 0, 0.05, amber);
  lamps(15, 19, 3, 3, amber);
}
function rider(parts, u, color, helmet, shirt, passenger = false) {
  const { solid, mark } = parts;
  solid(u - 2, u + 2, 0, 9, 0.5, 0.74, tire);
  solid(u - 2.4, u + 2.4, 0, 9, 0.02, 0.26, tire);
  solid(u - 3.4, u + 3.4, 7, 12, 0.04, 0.62, color, [0.8, 0.02, 0.06]);
  // Handlebars and mirrors.
  solid(u - 8, u + 8, 14, 15.4, 0.52, 0.56, ink);
  for (const way of [-1, 1])
    solid(u + way * 7.4 - 1, u + way * 7.4 + 1, 15.4, 18, 0.52, 0.55, chrome);
  person(parts, u, 0.3, shirt, helmet);
  if (passenger) {
    person(parts, u, 0.1, '#ff8f5a', '#35e0f0');
    mark(u - 3.4, 15.6, 6.8, 1.6, white, 0.1);
  }
  mark(u - 2, 8.6, 4, 2, red, 0.04);
  mark(u - 1.8, 5.2, 3.6, 2.4, white, 0);
}
function person({ solid, mark }, u, d, cloth, head, arms = [-1, 1]) {
  for (const way of [-1, 1])
    solid(
      u + way * 4.6 - 1.6,
      u + way * 4.6 + 1.6,
      4,
      12,
      d,
      d + 0.16,
      '#3a3556',
    );
  solid(u - 5, u + 5, 11, 21, d, d + 0.14, cloth, [1, 0.03, 0]);
  for (const way of arms)
    solid(
      u + way * 6 - 1.3,
      u + way * 6 + 1.3,
      13,
      19,
      d + 0.04,
      d + 0.2,
      cloth,
    );
  solid(
    u - 3.9,
    u + 3.9,
    20.6,
    28,
    d + 0.03,
    d + 0.15,
    head,
    [1.3, 0.02, 0.02],
  );
  mark(u - 2.6, 22.6, 5.2, 1.8, shade(head, 0.55), d + 0.03);
}

/**
 * The six rivals. Each one drives a model that no other traffic has, and shows
 * what it is about to drop.
 * @type {Record<string, (parts: Parts, left: number) => void>}
 */
export const rivalModels = {
  // A fiesta on three wheels: loudspeakers, bunting and a basket of mangoes.
  Toto(parts, left) {
    const { solid, mark } = parts;
    models.tricycle(parts, '#35b56f');
    solid(-15, 16, 24, 26.4, -0.05, 0.72, '#ef4b4e', [1, 0.02, 0.04]);
    for (const u of [-10, 11]) {
      solid(u - 4, u + 4, 26.4, 34, 0.1, 0.3, '#2b2740');
      mark(u - 2.6, 28, 5.2, 4.6, '#9a93ad', 0.1);
      mark(u - 1, 29.4, 2, 1.8, ink, 0.1);
    }
    solid(-4.5, 5.5, 26.4, 30, 0.08, 0.34, '#b9733f');
    if (left)
      for (const u of [-3.4, -0.6, 2.2]) mark(u, 30, 2.6, 2.6, '#ffb52e', 0.1);
    for (let u = -14, i = 0; u < 14; u += 4, i++)
      mark(
        u,
        21 + (i % 2),
        3,
        3,
        ['#ffd24a', '#35bdb0', '#f05a86'][i % 3],
        -0.05,
      );
    // The rider's wide straw hat.
    solid(-15, -1, 22.6, 24, 0.28, 0.5, '#e8c987', [3, 0.03, 0.03]);
  },
  // The last trip of the day, with everybody's luggage and a rooster on top.
  Bert(parts, left) {
    const { solid, mark, flank } = parts;
    models.bus(parts, '#ffc24d');
    for (const [h0, h1, color] of [
      [6, 9, '#ffc24d'],
      [12, 15, '#35bdb0'],
    ])
      flank(17.2, h0, h1, 0.02, 1.58, String(color));
    // A rising sun painted across the back.
    for (let i = 0; i < 5; i++)
      mark(-9 + i * 1.6, 10.6 + i * 1.1, 18 - i * 3.2, 1.2, '#ff8a3d');
    solid(-15, -4, 38, 45, 0.3, 0.8, '#8a5a3c', [0.6, 0, 0]);
    mark(-14, 41, 9, 1, '#d8a868', 0.3);
    solid(5, 14, 38, 43, 0.3, 0.7, '#4c6fb8', [0.6, 0, 0]);
    if (left) {
      solid(-4, 5, 38, 44, 0.05, 0.25, '#e2574c');
      mark(-1.5, 44, 4, 1.4, ink, 0.05);
    }
    solid(7, 12, 43, 47, 0.34, 0.5, '#fff4df', [1, 0, 0]);
    solid(9.5, 12.5, 46, 50, 0.4, 0.5, '#fff4df');
    mark(9.6, 50, 2.6, 1.6, red, 0.4);
    mark(6, 45, 2, 4, '#2f8f6b', 0.34);
  },
  // All noise: a spiked helmet, a wing and sweet potatoes strapped on behind.
  Kamote(parts, left) {
    const { solid, mark } = parts;
    rider(parts, 0, '#8d4bd6', '#26213f', '#c2410c');
    for (let i = 0; i < 4; i++)
      solid(
        -1,
        1,
        27,
        33 - i,
        0.33 + i * 0.03,
        0.36 + i * 0.03,
        '#ff4f6d',
        [0.6, 0, 0],
      );
    solid(-9, 9, 15, 16.6, -0.02, 0.08, '#ffd34f');
    for (let i = 0; i < left + 1; i++)
      solid(
        -6,
        6,
        9 + i * 3.4,
        12.6 + i * 3.4,
        -0.06,
        0.1,
        i % 2 ? '#a3487f' : '#8a3a6b',
        [1.8, 0.02, 0],
      );
    for (const way of [-1, 1]) {
      solid(way * 5 - 1.4, way * 5 + 1.4, 3, 6, -0.1, 0.3, chrome);
      mark(way * 5 - 1, 3.4, 2, 2, '#ff8a3d', -0.12);
    }
  },
  // Joy watches the road. The passenger faces back, arm raised.
  Joy(parts, left) {
    const { solid, mark } = parts;
    rider(parts, 0, '#1c6fd0', '#ff6fae', '#1c6fd0');
    for (const way of [-1, 1]) {
      solid(
        way * 8 - 3,
        way * 8 + 3,
        5,
        12,
        0.02,
        0.26,
        '#d9b36c',
        [0.6, 0, 0],
      );
      for (const u of [-2, 0.4])
        mark(way * 8 + u, 11, 2.2, 2.2, '#6f4a35', 0.02);
    }
    const skin = '#e0996c';
    person(parts, 0, 0.06, '#ffd34f', skin, [-1]);
    mark(-4, 25.6, 8, 2.8, '#3a2436', 0.08);
    mark(-2.8, 22.6, 5.6, 2.4, skin, 0.08);
    for (const u of [-2.4, 1]) mark(u, 23.4, 1.5, 1.6, ink, 0.08);
    mark(-1.4, 21, 2.8, 1.2, '#b8383f', 0.08);
    // The throwing arm, with the next coconut in it.
    if (left) {
      solid(4.6, 7.4, 17, 31, 0.08, 0.16, skin);
      solid(2.8, 9.2, 30, 36, 0.06, 0.2, '#6f4a35', [1.4, 0.02, 0.02]);
      mark(4.4, 32.8, 1.4, 1.4, '#d8b48a', 0.07);
      mark(6.6, 32.8, 1.4, 1.4, '#d8b48a', 0.07);
    } else solid(4.6, 12, 17, 19.6, 0.02, 0.1, skin);
  },
  // A taxi that thinks it is a race car, and leaks like one.
  Nico(parts, left) {
    const { solid, block, mark, front, flank } = parts;
    models.sedan(parts, '#fbf7ea');
    flank(16.35, 6, 9, 0.3, 0.7, '#8b3ff2');
    for (let i = 0; i < 8; i++)
      flank(
        16.35,
        9.4 + (i % 2) * 1.6,
        11 + (i % 2) * 1.6,
        0.3 + i * 0.05,
        0.35 + i * 0.05,
        ink,
      );
    // A scoop on the hood, and a taxi sign as tall as the cabin.
    solid(-4, 4, 12.6, 16, 0.78, 0.92, '#8b3ff2', [0.8, 0.08, 0]);
    front(-3, 13.2, 6, 2, ink, 0.92);
    block(9, 23, 30, 0.34, 0.5, '#ffc62f');
    for (let i = 0; i < 12; i++)
      mark(-8 + (i % 6) * 2.7, 24.4 + (i % 2) * 2.2, 2.7, 2.2, ink, 0.34);
    for (const u of [-10, 10]) solid(u - 1, u + 1, 14, 18, 0.03, 0.08, ink);
    block(16, 18, 20, -0.03, 0.1, '#8b3ff2');
    if (left) mark(-9, 1, 2, 3, '#171428');
    mark(-15, 7, 30, 1, '#8b3ff2');
  },
  // Tiger stripes, a row of lamps, and a spare wheel on its last bolt.
  Zigzag(parts, left) {
    const { block, mark, flank } = parts;
    models.suv(parts, '#ffb52e');
    for (let i = 0; i < 6; i++)
      flank(
        17,
        8 + (i % 2) * 3.4,
        11.4 + (i % 2) * 3.4,
        0.31 + i * 0.065,
        0.35 + i * 0.065,
        ink,
      );
    for (let i = 0; i < 8; i++) mark(-16 + i * 4, 6 + (i % 2) * 3, 4, 3, ink);
    parts.lamps(11.5, 9.5, 3.4, 5);
    block(13, 26.4, 30, 0.2, 0.3, ink);
    for (let u = -11; u < 11; u += 4.8) {
      mark(u, 27.2, 3.2, 2, '#fff1ba', 0.2);
      parts.front(u, 27.2, 3.2, 2, '#fff1ba', 0.3);
    }
    parts.twins(14, 1.5, 26, 35, 0.5, 0.56, '#fff4df', [1.2, 0, 0]);
    if (left) {
      block(7, 7, 20, -0.12, 0, tire, [1, 0, 0]);
      mark(-4, 10.6, 8, 5.6, '#ffe9a0', -0.12);
      mark(-1.6, 12.4, 3.2, 2, ink, -0.12, 3);
    } else block(3, 10, 14, -0.02, 0, '#5d5470');
  },
};

/** What rivals leave behind: its half width and height, and its two colors. */
const litter = {
  cone: [5, 7, '#ff7a33', white],
  mangoes: [6, 4.4, '#ffb52e', '#ffe08a'],
  coconut: [6, 6, '#8a5a3c', '#f0cfa0'],
  'sweet potato': [8.5, 4.2, '#a3487f', '#dd8bb6'],
  'spare tire': [8.5, 5, tire, '#8d86a1'],
  suitcase: [8, 5.4, '#e2574c', '#ffd34f'],
  oil: [15, 4, '#14101f', '#7d5fc4'],
};
/**
 * @param {Place} place
 * @param {string} kind
 * @param {number} lift how high above the road it flies, in units
 */
export function drawLitter({ x, y, s, flat }, kind, lift) {
  const [half, tall, color, light] = litter[kind];
  const w = Number(half) * s,
    h = Number(tall) * s,
    at = y - (lift + Number(tall)) * s * (flat ? 0.8 : 1);
  oval(x, y, w * 1.15, Math.max(1, h * 0.35), '#19163088');
  if (kind === 'oil') {
    if (lift > 0) return oval(x, at, w * 0.3, h, color, ink);
    oval(x, y, w, h, color, '#3b3157');
    oval(x - w * 0.3, y - h * 0.25, w * 0.35, h * 0.25, light);
  } else if (kind === 'cone') {
    rect(x - w, y - s, 2 * w, Math.max(1, 1.6 * s), color);
    for (let i = 0; i < 4; i++) {
      const wide = w * (0.75 - i * 0.18);
      rect(
        x - wide,
        y - (4.4 + i * 3.4) * s,
        2 * wide,
        Math.max(1, 3.5 * s),
        i === 1 ? light : color,
      );
    }
  } else if (kind === 'suitcase') {
    rect(x - w - 1, at - h - 1, 2 * w + 2, 2 * h + 2, white);
    rect(x - w, at - h, 2 * w, 2 * h, color);
    for (const u of [-0.6, 0.4]) rect(x + u * w, at - h, w * 0.2, 2 * h, light);
    rect(x - w * 0.3, at - h - 2 * s, w * 0.6, 2 * s, ink);
  } else {
    oval(x, at, w, h, color, white);
    const ring = kind === 'spare tire' ? 0.5 : 0.28;
    oval(
      ring < 0.5 ? x - w * 0.3 : x,
      ring < 0.5 ? at - h * 0.35 : at,
      w * ring,
      h * ring,
      light,
    );
    if (kind === 'mangoes')
      oval(x + w * 1.1, y - h * 0.8, w * 0.8, h * 0.8, color, white);
  }
}

/** @param {Place} place */
export function drawVehicle(place, kind = 'sedan', color = paint[0]) {
  if (kind === 'patrol') {
    // Parked across its lane, with an officer beside it.
    const { x, y, s } = place;
    const parked = { ...place, x: x - 5 * s, yaw: (place.yaw ?? 0) + 0.4 };
    shadow(parked, 'police');
    build(parked, (parts) => models.police(parts, white));
    const post = { ...place, x: x + 19 * s, y: y + 3 * s };
    return build(post, (parts) => person(parts, 0, 0, '#2f4f9f', '#1d2b57'));
  }
  shadow(place, kind);
  build(place, (parts) => models[kind](parts, color));
}
/** @param {Place} place @param {number} left how much it can still drop */
export function drawRival(place, kind, name, left) {
  shadow(place, kind);
  const own = rivalModels[name];
  // The police and those they chase are not on the roster.
  build(place, (parts) =>
    own ? own(parts, left) : models[kind](parts, '#4b3f63'),
  );
}
const sizes = { truck: 1.4, bus: 1.6, jeepney: 1.4, pickup: 1.1 };
export function shadow(place, kind) {
  const at = projector({ ...place, roll: 0 });
  const bike = kind === 'motorcycle' || kind === 'motoTaxi';
  const half = bike ? 8 : 18,
    far = bike ? 0.8 : (sizes[kind] ?? 1) + 0.04;
  face(
    [
      at(-half, 0, -0.07),
      at(half, 0, -0.07),
      at(half, 0, far),
      at(-half, 0, far),
    ],
    '#19163088',
  );
}

/** A tow trailer with its ramp down. It rides with the traffic ahead.
 * @param {Place} place */
export function drawRamp(place) {
  shadow(place, 'ramp');
  build(place, ({ panel, block, twins, pair, lamps, flank }) => {
    twins(15, 2, 0, 9, 0.5, 0.76, tire);
    block(1.2, 4, 6, 0.9, 1.3, '#8d86a1');
    block(15, 1, 12, 0, 0.92, '#f0702f', [0, 0.72, 0]);
    flank(15, 1, 3, 0.1, 0.9, white);
    for (const d of [0.08, 0.38]) {
      /** @returns {[number, number, number]} */
      const climb = (u, far) => [u, 1 + (far * 11) / 0.72, far];
      for (const way of [-1, 1]) {
        const arrow = [
          climb(way * 13, d),
          climb(way * 13, d + 0.12),
          climb(0, d + 0.26),
          climb(0, d + 0.14),
        ];
        panel(way < 0 ? arrow.reverse() : arrow, white, 2);
      }
    }
    lamps(13, 1, 2, 2);
    pair(15, 1, 1.4, 3, amber);
  });
}

// Small painted letters in the native pixel grid. Each digit is a row of three
// pixels.
const letters = {
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '65555',
  O: '25552',
  P: '65644',
  R: '65655',
  S: '34216',
  T: '72222',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
  '+': '02720',
  '^': '27222',
  0: '75557',
  1: '26227',
  2: '71747',
  3: '71317',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71222',
  8: '75757',
  9: '75717',
  '.': '00002',
};
export function write(text, x, y, color, size = 1) {
  for (let i = 0; i < text.length; i++) {
    const rows = letters[text[i]];
    if (!rows) continue;
    [...rows].forEach((row, v) =>
      [4, 2, 1].forEach((bit, u) => {
        if (Number(row) & bit)
          rect(
            x + ((i - text.length / 2) * 4 + u) * size,
            y + (v - 2) * size,
            size,
            size,
            color,
          );
      }),
    );
  }
}

// Hammy from behind, one letter for each pixel. He turns his ears to the wind.
const fur = {
  k: ink,
  w: '#fff4df',
  c: '#eadbc8',
  o: '#e8a05c',
  b: '#5b4a5c',
  p: '#ffaba6',
  t: '#1fb5b0',
  T: '#158a8c',
  q: '#ff989b',
};
const hammy = [
  '  kkk       kkk  ',
  ' kopok     kbpbk ',
  ' koppokkkkkbppbk ',
  ' kooowwwwwwwbbbk ',
  '  koowwwwwwwwbk  ',
  ' kooowwwwwwwbbbk ',
  ' koooowwwwwbbbbk ',
  ' koooowwwwwbbbbk ',
  ' kooowwwwwwwbbbk ',
  ' kcoowwwwwwwbbck ',
  '  kccwwwwwwwcck  ',
  '  kttttttttttTk  ',
  '   kTttttttTTk   ',
];
/** What Hammy's car can be painted in, and how many goals it takes. */
export const coats = [
  { name: 'Cherry', color: '#f22b49', stripe: white, goals: 0 },
  { name: 'Mango', color: '#ff9d1c', stripe: white, goals: 3 },
  { name: 'Calamansi', color: '#58b947', stripe: '#ffe45c', goals: 7 },
  { name: 'Lagoon', color: '#1f8fe0', stripe: white, goals: 12 },
  { name: 'Ube', color: '#8a4fd6', stripe: '#ffc2ef', goals: 18 },
  { name: 'Gold', color: '#e9b430', stripe: '#3b2337', goals: 25 },
];
/** Hammy from the front, with his paws on the wheel */
const grin = [
  '  kkk       kkk  ',
  ' kpbpk     kpopk ',
  ' kppbkkkkkkkoppk ',
  ' kbbbwwwwwwwoook ',
  ' kbbbbwwwwwooook ',
  ' kbkkbwwwwwkkook ',
  ' kbkkwwwwwwkkook ',
  ' kcwwwwpppwwwwck ',
  ' kcqqwwkkkwwqqck ',
  '  kcwwwwwwwwwck  ',
  '  kttttttttttTk  ',
];
/**
 * Hammy's convertible: round headlights over a wide smile of a grille, a long
 * hood with a stripe, white seats behind a chrome windscreen, hips over the
 * rear wheels and a low tail with four round lamps. The wheels stay on the road
 * while the body moves above them.
 * @param {Place} place
 * @param {{ seconds: number, distance: number, boost: number, air: number,
 *   over: boolean, velocity: number, still: boolean, pop?: boolean,
 *   coat?: number, tier?: number, bounce?: number, pitch?: number }} driver
 *   `bounce` lifts the body off its wheels, and `pitch` lifts its nose, in units
 */
export function drawConvertible(place, driver) {
  const { color, stripe } = coats[driver.coat ?? 0];
  const { s, flat } = place;
  const { bounce = 0, pitch = 0 } = driver;
  const bright = shade(color, 1.35),
    dark = shade(color, 0.5);
  // In the air the wheels drop out of their arches.
  const drop = driver.air ? 2.5 : 0;
  const body = { ...place, y: place.y - bounce * s, pitch };
  const ground = {
    ...place,
    y: place.y + drop * s,
    roll: 0,
    rolling: driver.distance * 46,
  };
  build(
    body,
    (parts) => {
      const { shell, block, solid, twins, mark, front, sides, disc } = parts;
      const { arches, beams, grille, dot, sprite, facing, at } = parts;
      block(13, 2.6, 6, 0.06, 0.94, '#2b2540');
      // The body widens over the rear wheels and narrows at both ends.
      shell(
        [
          [0, 5.6, 12.4, 14.4, 13],
          [0.05, 4, 13.8, 16.4, 14.8],
          [0.2, 4, 14.8, 17.2, 15.2],
          [0.4, 4, 13.4, 16.4, 14.8],
          [0.66, 4, 13.4, 16.2, 14.8],
          [0.84, 4, 13.2, 16.8, 14.6],
          [0.96, 4, 11.4, 16, 13.8],
          [1, 5.4, 10, 14.4, 12.4],
        ],
        color,
      );
      for (const d of [0.19, 0.81]) arches(d, 17.2, 6.2, 3.6);
      const skin = lean(16.35, 4, 14.9, 13.4);
      const strip = (d0, d1, h, tall, paint, layer = 1) =>
        sides(
          skin,
          [
            [d0, h],
            [d1, h],
            [d1, h + tall],
            [d0, h + tall],
          ],
          paint,
          layer,
        );
      strip(0.31, 0.69, 4, 1.8, dark);
      strip(0.31, 0.69, 11.2, 0.9, bright);
      for (const d of [0.38, 0.62]) strip(d, d + 0.012, 5.8, 7, ink);
      strip(0.41, 0.46, 9, 1, chrome, 2);
      // A stripe down the hood, then the open cabin with its two seats.
      const lid = (u, d0, d1, h0, h1, paint) =>
        parts.panel(
          [
            [-u, h0, d0],
            [u, h0, d0],
            [u, h1, d1],
            [-u, h1, d1],
          ],
          paint,
          2,
        );
      lid(3, 0.66, 0.84, 13.4, 13.2, stripe);
      lid(3, 0.84, 0.96, 13.2, 11.4, stripe);
      lid(3, 0.96, 1, 11.4, 10, stripe);
      lid(3, 0.05, 0.16, 13.8, 14.5, stripe);
      lid(12.6, 0.24, 0.63, 14.6, 13.4, '#3b2337');
      for (const u of [-7, 7]) {
        solid(u - 5.2, u + 5.2, 12, 19, 0.24, 0.32, '#fff0dc', [1, 0.03, 0]);
        solid(u - 5, u + 5, 12, 14.4, 0.32, 0.46, '#fff0dc');
      }
      block(12, 13, 15, 0.56, 0.63, '#4a2b45', [0, 0.02, 0]);
      disc(-7, 16, 2.6, ink, 0.55);
      disc(-7, 16, 2.6, ink, 0.55, true);
      // The windscreen shows the road through it.
      const pane = [
        [-12.6, 13.2, 0.66],
        [12.6, 13.2, 0.66],
        [10.6, 21.6, 0.575],
        [-10.6, 21.6, 0.575],
      ];
      const screen = (shape, paint, layer) => {
        parts.panel(shape, paint, layer);
        parts.panel([...shape].reverse(), paint, layer);
      };
      const middle = [0, 1, 2].map(
        (i) => pane.reduce((sum, p) => sum + p[i], 0) / 4,
      );
      const inner = pane.map((p) =>
        p.map((value, i) => value + (middle[i] - value) * 0.12),
      );
      pane.forEach((p, i) => {
        const k = (i + 1) % 4;
        screen([p, pane[k], inner[k], inner[i]], chrome, 0);
      });
      for (const u of [1, 4])
        screen(
          [
            [u, 14.4, 0.648],
            [u + 1.2, 14.4, 0.648],
            [u + 4.4, 20.6, 0.586],
            [u + 3.2, 20.6, 0.586],
          ],
          '#a9e4f2',
          1,
        );
      twins(17.4, 1.4, 14, 16.6, 0.6, 0.64, color);
      // Hammy, leaning into a turn and off the seat in the air
      const size = s * 0.9;
      const way = facing(true) > 0;
      const lean1 = driver.velocity * 0.5;
      const rise = driver.air ? -1.6 * s : driver.over ? 2 : 0;
      sprite(way ? grin : hammy, fur, -7, 15.4, 0.36, size, [lean1, rise]);
      // His scarf trails in the wind.
      const wave = driver.still || driver.over ? 0 : driver.seconds * 16;
      if (!way)
        for (let i = 0; i < 7; i++)
          dot(
            -7,
            15.4,
            0.36,
            Math.ceil(1.7 * s),
            Math.ceil((i < 5 ? 2.6 : 1.8) * s),
            i % 3 ? fur.t : fur.T,
            1,
            false,
            [
              lean1 + 5 * s + i * 1.5 * s,
              rise - 1.5 * s + Math.sin(wave - i * 0.9) * (0.4 + i * 0.22) * s,
            ],
          );
      // The tail: a dark panel with two round lamps on each side of the plate.
      block(12.8, 13.6, 14.8, 0, 0.05, bright, [1, 0, 0]);
      mark(-13.6, 7, 27.2, 4.4, dark);
      const on = (place.night ?? 0) > 0.3 || place.braking;
      for (const u of [-11.6, -7.6, 7.6, 11.6]) {
        disc(u, 9.2, 2.1, ink, 0, false, 3);
        disc(u, 9.2, 1.7, red, 0, false, 4, on);
        mark(u - 0.5, 9.4, 1, 0.8, '#ffc9b8', 0, 5, on);
        if (place.braking) parts.glow(u, 9.2, 0, 5, red + '50');
      }
      mark(-5, 7, 10, 4.6, white, 0, 3);
      // HEX on the plate, once there are enough pixels for it
      if (s > 1.4 && !flat && facing(false) > 0.5) {
        const [x0] = at(-5, 9.3, 0),
          [x1] = at(5, 9.3, 0);
        const gap = Math.max(4, (x1 - x0) / 4);
        [...'HEX'].forEach((letter, i) =>
          [...letters[letter]].forEach((row, v) =>
            [4, 2, 1].forEach((bit, u) => {
              if (Number(row) & bit)
                dot((i - 1) * 3, 9.3, 0, 1, 1, '#38305a', 6, false, [
                  (i - 1) * (gap - (3 * (x1 - x0)) / 10) + u - 1,
                  v - 2,
                ]);
            }),
          ),
        );
      }
      // The bumper between the tires, and the two pipes below it
      block(12, 4.4, 6.8, -0.03, 0.02, '#8d86a1');
      for (const u of [-6.6, 6.6]) {
        solid(u - 1.9, u + 1.9, 2.6, 5, -0.05, 0.03, chrome);
        mark(u - 1, 3.1, 2, 1.3, ink, -0.05);
      }
      // The face
      grille(6, 6.6, 3, chrome, 1);
      beams(7.6, 6.6, 4.6, 4.6, 1, true);
      block(13.6, 3.4, 5.6, 0.98, 1.03, chrome);
      front(-4, 2.8, 8, 2.8, white, 1.04);
      front(-2.6, 3.7, 5.2, 1, '#5d5470', 1.04, 3);
      const fire = !driver.over && (driver.boost || driver.pop);
      if (!fire || facing(false) < 0.3) return;
      for (const u of [-6.6, 6.6]) {
        const [x, y] = at(u, 3.8, -0.05);
        const flare = driver.still ? 3 : Math.floor(driver.seconds * 37) % 6;
        const tall = (driver.boost ? 10 + flare : 4) * (s / 1.7);
        const hot = driver.boost ? cyan : '#ff9a3d';
        parts.after.push(() => {
          lit(x - 2 * s, y, 4 * s, tall, hot);
          lit(x - 1 * s, y, 2 * s, tall * 0.6, '#ffffff');
          glowing(x, y + tall * 0.4, 5 * s, tall * 0.7, hot + '38');
        });
      }
    },
    [
      ground,
      ({ wheels }) => {
        for (const d of [0.19, 0.81]) wheels(d, 17.5, 6.2, 6.4);
      },
    ],
  );
  const slip = place.slip ?? 0;
  if (slip && !driver.air && !driver.still) skidding(place, slip, driver);
}
/** What the sparks of a drift look like, from the first color to the last. */
export const heats = ['#6fd8ff', '#ffc62f', '#ff6fb5'];
/** Smoke and sparks from the rear wheels of a car that drifts. */
function skidding(place, slip, { seconds, tier = 0 }) {
  const at = projector({ ...place, roll: 0 });
  const { s } = place;
  const way = Math.sign(slip);
  for (const u of [-14.4, 14.4]) {
    const [x, y] = at(u, 0, 0.1);
    for (let i = 0; i < 9; i++) {
      const p = (i * 0.381 + seconds * 1.9 + (u > 0 ? 0.2 : 0)) % 1;
      const size = (2.5 + 7 * p) * s * 0.7;
      const fade = Math.round(
        150 * (1 - p) * Math.min(1, Math.abs(slip) * 1.7),
      );
      oval(
        x - way * (4 + p * 26) * s * 0.8,
        y - (2 + p * (5 + (i % 4) * 2)) * s * 0.8,
        size,
        size * 0.7,
        '#efe6f2' + fade.toString(16).padStart(2, '0'),
      );
    }
    if (!tier) continue;
    const color = heats[tier - 1];
    glowing(x, y - s, (4 + tier) * s, 3 * s, color + '3a');
    for (let i = 0; i < 6 + 4 * tier; i++) {
      const p = (i * 0.381 + seconds * 3.7) % 1;
      const [dx, dy] = [(6 + (i % 5) * 5) * p, Math.sin(p * 2.6) * (6 + i)];
      lit(
        x - (way * dx + ((i % 3) - 1) * 4 * p) * s,
        y - dy * 0.9 * s + p * 6 * s,
        Math.ceil(s * 1.3),
        Math.ceil(s * 1.3),
        i % 3 ? color : '#ffffff',
      );
    }
  }
}
