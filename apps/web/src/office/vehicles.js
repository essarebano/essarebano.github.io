// Everything that drives. Each vehicle is a small 3D model, a stack of solids
// in the units below, and both cameras draw the same one.
//
//   u  across, 54 to a lane, with 0 in the middle
//   h  up from the road
//   d  along the road, from 0 at the rear bumper to 1 at the nose of a sedan
import { oval as glowing, rect as lit } from './pixel.js';
import { face, oval, rect, shade } from './tone.js';

const ink = '#221936',
  white = '#fff4cf',
  glass = '#2c4568',
  chrome = '#c9d6e0',
  tire = '#1b1730',
  red = '#ff3b4b',
  amber = '#ffc24d',
  cyan = '#56fff4';
export const paint = ['#ffd34f', '#f4f1ff', '#4fd8e8', '#ff9a3d', '#b98bff'];

/**
 * Where a vehicle stands in the picture.
 * @typedef {object} Place
 * @property {number} x the middle of the rear bumper
 * @property {number} y the road below it
 * @property {number} s pixels per unit
 * @property {boolean} flat seen from above
 * @property {number} [turn] how far the nose points aside, in pixels
 * @property {number} [roll] how far the body leans, in pixels per unit
 * @property {number} [pitch] how far the nose lifts, in units
 * @property {number} [night] how dark it is, from 0 to 1
 * @property {boolean} [braking]
 * @property {boolean} [blink] which of two flashing lamps is on
 */

// The chase camera looks down the road from here. Lines along the road meet
// at this point, as they do in skyway.js.
export const eye = { x: 174, y: 50 };
const reach = 3.2 / 1.7; // How fast the far end shrinks. See cameras.chase.

/** @param {Place} place */
function projector({ x, y, s, flat, turn = 0, roll = 0, pitch = 0 }) {
  if (flat)
    return (u, h, d) => [
      x + u * s + turn * d,
      y - ((h + d * pitch) * 0.62 + d * 25 + u * roll * 0.5) * s,
    ];
  return (u, h, d) => {
    const q = 1 / (1 + reach * 0.1 * d * s);
    return [
      eye.x + (x + u * s - eye.x) * q + turn * d,
      eye.y + (y - (h + u * roll + d * pitch) * s - eye.y) * q,
    ];
  };
}

/**
 * Draws a model twice: first its outline, then its faces on top, so that only
 * the silhouette has a dark edge.
 * @param {Place} place
 * @param {(parts: ReturnType<typeof tools>) => void} model
 */
function build(place, model) {
  if (place.s > 0.42) model(tools(place, true));
  model(tools(place, false));
}
function tools(place, outline) {
  const at = projector(place);
  const { s, night = 0 } = place;
  const grow = outline ? 1 : 0;
  const side = (points, color) => face(points, outline ? ink : color, grow);
  /**
   * A solid from u0 to u1 and from h0 to h1. The top can be narrower, and lean
   * forward at the rear and back at the front, like a cabin.
   */
  function solid(u0, u1, h0, h1, d0, d1, color, slope = [0, 0, 0], pane) {
    const [inset, rear, front] = slope;
    const a = at(u0, h0, d0),
      b = at(u1, h0, d0),
      c = at(u1 - inset, h1, d0 + rear),
      e = at(u0 + inset, h1, d0 + rear),
      f = at(u0 + inset, h1, d1 - front),
      g = at(u1 - inset, h1, d1 - front);
    const walls = pane ?? color;
    const left = [at(u0, h0, d1), a, e, f],
      right = [b, at(u1, h0, d1), g, c];
    // A wall shows when its far end reaches past the near one.
    if (left[0][0] < a[0]) side(left, shade(walls, 0.62));
    if (right[1][0] > b[0]) side(right, shade(walls, 0.62));
    side([e, f, g, c], shade(color, 1.22));
    side([a, b, c, e], walls);
  }
  /** Centered, which most parts are. */
  const block = (half, h0, h1, d0, d1, color, slope, pane) =>
    solid(-half, half, h0, h1, d0, d1, color, slope, pane);
  /** The same solid on both sides, `aside` from the middle. */
  const twins = (aside, half, ...rest) => {
    for (const u of [-aside, aside]) solid(u - half, u + half, ...rest);
  };
  /** Where a flat detail lands: its corner, width and height in pixels. */
  function spot(u, h, w, tall, d) {
    const [x0, y0] = at(u, h + tall, d),
      [x1, y1] = at(u + w, h, d);
    const size = (a, b) => Math.max(1, Math.round(b) - Math.round(a));
    return [x0, y0, size(x0, x1), size(y0, y1)];
  }
  /** A flat detail on the rear, or on a plane farther ahead. */
  function mark(u, h, w, tall, color, d = 0) {
    if (outline) return;
    const [x, y, wide, high] = spot(u, h, w, tall, d);
    rect(x, y, wide, high, color);
  }
  const pair = (u, h, w, tall, color, d) => {
    mark(-u - w, h, w, tall, color, d);
    mark(u, h, w, tall, color, d);
  };
  /** A lamp on both sides. It shines at night and under braking. */
  function lamps(u, h, w, tall, color = red, d = 0) {
    if (outline) return;
    const on = night > 0.3 || place.braking;
    pair(u, h, w, tall, on ? shade(color, 1.2) : color, d);
    if (!on) return;
    for (const start of [-u - w, u]) {
      const [x, y, wide, high] = spot(start, h, w, tall, d);
      lit(x, y, wide, high, color);
      if (s > 0.3)
        glowing(
          x + wide / 2,
          y + high / 2,
          4.5 * s,
          3.5 * s,
          color + (place.braking ? '55' : '38'),
        );
    }
  }
  /** Four wheels. Only what shows below the body needs drawing. */
  function wheels(half, width, d1 = 0.72, tall = 9) {
    for (const d of [d1, 0.06])
      twins(half - width / 2, width / 2, 0, tall, d, d + 0.2, tire);
  }
  /** A flat detail along whichever side can be seen. */
  function flank(half, h0, h1, d0, d1, color) {
    if (outline) return;
    for (const u of [-half, half])
      if ((at(u, h0, d1)[0] - at(u, h0, d0)[0]) * u > 0)
        face(
          [at(u, h0, d0), at(u, h1, d0), at(u, h1, d1), at(u, h0, d1)],
          shade(color, 0.72),
        );
  }
  return {
    place,
    at,
    outline,
    solid,
    block,
    twins,
    mark,
    pair,
    lamps,
    wheels,
    flank,
  };
}

/** @typedef {ReturnType<typeof tools>} Parts */

function plate({ mark }, h, color = white) {
  mark(-4, h, 8, 3.4, color);
  mark(-2.6, h + 1.2, 5.2, 1, '#5d5470');
}
function bumper({ block, mark }, half, h, d = -0.03) {
  block(half, h, h + 3, d, 0.02, '#454058');
  mark(-half + 1, h + 2, 2 * half - 2, 1, '#9b94ac', d);
}

/** @type {Record<string, (parts: Parts, color: string) => void>} */
export const models = {
  sedan(parts, color) {
    const { block, mark, pair, lamps, wheels } = parts;
    wheels(15, 5);
    block(15, 4, 13, 0, 1, color, [1, 0.03, 0.05]);
    block(12.5, 13, 21, 0.16, 0.74, color, [2.5, 0.12, 0.14], glass);
    mark(-9, 18.5, 8, 1, '#8fc6dc', 0.24);
    pair(14.6, 13, 2.4, 2, shade(color, 0.8), 0.62);
    mark(-14, 11.6, 28, 1, shade(color, 1.45));
    lamps(8.6, 8, 5.6, 2.8);
    pair(6.6, 8, 2, 2.8, amber);
    plate(parts, 7.4);
    bumper(parts, 14.6, 3.4);
  },
  taxi(parts) {
    const { block, solid, mark } = parts;
    models.sedan(parts, '#fbf7ea');
    // A checkered belt, and a roof sign that is lit at night.
    for (let u = -12; u < 12; u += 4) mark(u, 10.4, 2, 1.6, ink);
    solid(-6, 6, 21, 25.5, 0.4, 0.5, '#ffc62f');
    mark(-4.5, 22.6, 9, 1.4, '#7c4a1f', 0.4);
    block(0.6, 21, 21.2, 0.3, 0.32, ink);
  },
  suv(parts, color) {
    const { block, mark, pair, lamps, wheels } = parts;
    wheels(16, 5.5, 0.74, 11);
    block(16, 5, 16, 0, 1, color, [0.8, 0, 0.05]);
    block(14.5, 16, 25, 0.02, 0.72, color, [1.8, 0.04, 0.16], glass);
    mark(-10, 22, 8, 1, '#8fc6dc', 0.04);
    for (const u of [-11, 9.6]) mark(u, 16, 1.4, 8.5, shade(color, 0.8), 0.03);
    // Roof rails and the spare wheel.
    parts.twins(11, 0.8, 25, 26.6, 0.12, 0.5, ink);
    block(6, 6.5, 17, -0.07, 0, tire, [1, 0, 0]);
    mark(-3.6, 9.5, 7.2, 5, '#8d86a1', -0.07);
    mark(-1.5, 11.2, 3, 1.6, ink, -0.07);
    lamps(11.5, 9.5, 3.4, 5);
    pair(11.5, 8, 3.4, 1.5, amber);
    bumper(parts, 15.6, 4);
  },
  pickup(parts, color) {
    const { block, solid, mark, pair, lamps, wheels } = parts;
    wheels(15.6, 5.5, 0.78, 11);
    block(15.6, 5, 13, 0, 1.1, color, [0.6, 0, 0.05]);
    block(13.6, 13, 23.5, 0.46, 0.86, color, [2, 0.06, 0.12], glass);
    mark(-9, 20.5, 7, 1, '#8fc6dc', 0.5);
    // An open bed with sacks of rice and crates of mangoes.
    block(12.6, 13, 13.2, 0.07, 0.44, '#4d4862');
    solid(-11.5, 0, 12, 18, 0.22, 0.42, '#e8d3a2', [1.5, 0.02, 0.02]);
    solid(1.5, 11, 12, 17, 0.2, 0.42, '#c98142');
    for (let u = 2.5; u < 10; u += 2.6)
      mark(u, 16.4, 1.8, 1.8, '#ffb52e', 0.24);
    block(15, 11.4, 14.4, 0, 0.05, shade(color, 1.08));
    mark(-5, 11.4, 10, 1.4, shade(color, 0.7));
    lamps(12, 7.5, 3, 4.6);
    pair(12, 6.4, 3, 1.3, amber);
    plate(parts, 6.6);
    bumper(parts, 15, 3);
  },
  truck(parts, color) {
    const { block, mark, pair, lamps, wheels } = parts;
    wheels(16, 6, 1.1, 10);
    block(15, 7, 29, 1.02, 1.4, color, [1, 0.02, 0.1]);
    block(14, 6, 10, 0, 1.3, '#3a3550');
    block(16.5, 10, 37, 0, 0.94, '#e9e4f2');
    // Double doors with locking bars, and the company color.
    mark(-15, 30, 30, 4.6, color);
    mark(-0.5, 11, 1, 24, '#6d6684');
    for (const u of [-5.6, 4.6]) {
      mark(u, 11, 1, 18.6, '#9a93ad');
      mark(u - 1.5, 19, 4, 1.4, ink);
    }
    for (let u = -15; u < 14; u += 6) {
      mark(u, 11, 3, 1.6, red);
      mark(u + 3, 11, 3, 1.6, white);
    }
    pair(9.6, 1.6, 6, 6, '#2b2740', -0.02);
    lamps(11.4, 7, 4, 2.6);
    plate(parts, 6.4);
    bumper(parts, 9, 4.4);
  },
  bus(parts, color) {
    const { block, mark, pair, lamps, wheels } = parts;
    wheels(16, 6, 1.28, 9);
    block(17, 5, 17, 0, 1.6, '#f6f1e4');
    block(17, 17, 20, 0, 1.6, '#eb4a43');
    block(16.6, 20, 31, 0, 1.6, glass);
    block(17, 31, 38, 0, 1.6, '#f6f1e4', [1.6, 0.03, 0.03]);
    // An aircon pod and a lit destination board.
    block(10, 38, 41, 0.3, 0.8, '#b9bcd0', [1, 0.03, 0.03]);
    mark(-12, 32, 24, 4.4, ink);
    for (let u = -9; u < 8; u += 3.2) mark(u, 33.4, 2, 1.6, amber);
    mark(-14, 29, 12, 1, '#7fa8c4');
    for (const u of [-15.4, -0.6, 14.2]) mark(u, 20, 1.2, 11, '#f6f1e4');
    mark(-16, 10.6, 32, 2.6, color);
    for (let h = 6.4; h < 10; h += 1.6) mark(-6, h, 12, 0.7, '#7c7690');
    lamps(12.4, 12.2, 3.4, 4);
    pair(12.4, 7.4, 3.4, 2, amber);
    plate(parts, 12.4);
    bumper(parts, 16.6, 3);
  },
  jeepney(parts, color) {
    const { block, solid, mark, pair, lamps, wheels } = parts;
    wheels(15.4, 5.5, 1.04, 10);
    // A stretched steel body with painted bands and open windows.
    block(11, 8, 17, 1.05, 1.42, chrome, [1, 0, 0.03]);
    block(15.6, 6, 12, 0, 1.14, chrome);
    block(15.8, 12, 15, 0, 1.14, color);
    block(15.2, 15, 23, 0, 1.1, '#3a3f63');
    const { party } = parts.place;
    block(16.4, 23, 26, -0.04, 1.2, party ? color : '#ec4a3e');
    block(15.4, 26, 28, -0.02, 1.14, chrome);
    // Luggage on the roof.
    solid(-11, -1, 28, 33, 0.3, 0.62, '#b9733f', [0.8, 0.02, 0.02]);
    solid(0.5, 9, 28, 32, 0.36, 0.7, '#4c9a78', [0.8, 0.02, 0.02]);
    parts.twins(14, 0.6, 28, 30.4, 0.04, 1, '#8d99ad');
    // The open rear door, its step and the passengers on both benches.
    mark(-15.2, 15, 30.4, 8, '#2a2b47');
    pair(8, 15, 4.6, 5.6, '#a8664a');
    mark(-12.6, 15, 4.6, 3, '#ffd24a');
    mark(8, 15, 4.6, 3, '#5fc6c0');
    pair(7, 6, 1.4, 17, white);
    mark(-7, 6, 14, 17, '#171428');
    mark(-4, 14, 8, 6, '#59557d');
    mark(-16, 24, 32, 1, '#ffd24a', -0.04);
    for (const u of [-13, 10.4]) mark(u, 8, 2.6, 2.6, '#4b9bd8');
    // Flags along the edge of the roof for a fiesta.
    if (party)
      for (let i = 0; i < 8; i++)
        mark(-16 + i * 4.1, 18.5 + (i % 2), 3, 5, paint[(i * 2) % 5], -0.05);
    lamps(9.4, 12.2, 5, 2.4);
    block(8, 3, 5, -0.08, 0, chrome);
    mark(-3.6, 7, 7.2, 3, white);
  },
  police(parts) {
    const { solid, block, mark, flank, place, outline, at } = parts;
    models.sedan(parts, '#f4f1ff');
    flank(15.1, 6, 10, 0, 1, '#2f5fd0');
    mark(-14, 10.6, 28, 1.6, '#2f5fd0');
    block(9, 21, 22, 0.38, 0.5, ink);
    // The two lamps take turns.
    for (const [u, color, on] of [
      [-8, red, place.blink],
      [1, '#3f7bff', !place.blink],
    ]) {
      solid(u, u + 7, 22, 25.4, 0.4, 0.48, on ? color : '#4b3f63');
      if (outline || !on) continue;
      const [x, y] = at(u + 3.5, 24, 0.4);
      glowing(x, y, 15 * place.s, 10 * place.s, color + '48');
      lit(x - 2 * place.s, y - place.s, 4 * place.s, 2 * place.s, white);
    }
  },
  /** Parked across its lane, with an officer beside it. */
  patrol(parts) {
    models.police(parts, white);
    person(parts, 21, 0.1, '#2f4f9f', '#1d2b57');
  },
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
      flank(17.1, h0, h1, 0, 1.6, String(color));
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
    const { at, outline, solid, block, mark, flank } = parts;
    if (!outline) {
      const [x, y] = at(0, 0, 0.3);
      const [edge] = at(24, 0, 0.3);
      glowing(x, y, edge - x, (edge - x) * 0.3, '#b04bff50');
    }
    models.sedan(parts, '#fbf7ea');
    flank(15.1, 6, 9, 0, 1, '#8b3ff2');
    for (let i = 0; i < 8; i++)
      flank(
        15.1,
        9 + (i % 2) * 1.6,
        10.6 + (i % 2) * 1.6,
        i / 8,
        (i + 1) / 8,
        ink,
      );
    block(9, 21, 29, 0.34, 0.5, '#ffc62f');
    for (let i = 0; i < 12; i++)
      mark(-8 + (i % 6) * 2.7, 23 + (i % 2) * 2.2, 2.7, 2.2, ink, 0.34);
    for (const u of [-10, 10]) solid(u - 1, u + 1, 13, 18, 0.03, 0.08, ink);
    block(16, 18, 20, -0.03, 0.1, '#8b3ff2');
    if (left) mark(-9, 1, 2, 3, '#171428');
    mark(-15, 7, 30, 1, '#8b3ff2');
  },
  // Tiger stripes, a row of lamps, and a spare wheel on its last bolt.
  Zigzag(parts, left) {
    const { block, mark, flank } = parts;
    models.suv(parts, '#ffb52e');
    for (let i = 0; i < 6; i++)
      flank(16.1, 7 + (i % 2) * 4, 11 + (i % 2) * 4, i / 6, (i + 1) / 6, ink);
    for (let i = 0; i < 8; i++) mark(-16 + i * 4, 6 + (i % 2) * 3, 4, 3, ink);
    parts.lamps(11.5, 9.5, 3.4, 5);
    block(13, 25, 28.6, 0.2, 0.3, ink);
    for (let u = -11; u < 11; u += 4.8) mark(u, 25.8, 3.2, 2, '#fff1ba', 0.2);
    parts.twins(15, 1.5, 24, 34, 0.5, 0.56, '#fff4df', [1.2, 0, 0]);
    if (left) {
      block(7, 7, 20, -0.1, 0, tire, [1, 0, 0]);
      mark(-4, 10.6, 8, 5.6, '#ffe9a0', -0.1);
      mark(-1.6, 12.4, 3.2, 2, ink, -0.1);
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
  build(place, ({ at, outline, block, twins, pair, lamps }) => {
    twins(15, 2, 0, 9, 0.5, 0.76, tire);
    block(1.2, 4, 6, 0.9, 1.3, '#8d86a1');
    block(15, 1, 12, 0, 0.92, '#f0702f', [0, 0.72, 0]);
    if (!outline)
      for (const d of [0.08, 0.38]) {
        const climb = (u, far) => at(u, 1.2 + far * 15, far);
        for (const way of [-1, 1])
          face(
            [
              climb(way * 13, d),
              climb(way * 13, d + 0.12),
              climb(0, d + 0.26),
              climb(0, d + 0.14),
            ],
            white,
          );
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
function sprite(rows, x, y, size) {
  rows.forEach((row, v) =>
    [...row].forEach((letter, u) => {
      if (letter === ' ') return;
      const left = Math.round(x + (u - row.length / 2) * size),
        top = Math.round(y + (v - rows.length) * size);
      rect(
        left,
        top,
        Math.round(x + (u + 1 - row.length / 2) * size) - left,
        Math.round(y + (v + 1 - rows.length) * size) - top,
        fur[letter],
      );
    }),
  );
}

/** What Hammy's car can be painted in, and how many goals it takes. */
export const coats = [
  { name: 'Cherry', color: '#f22b49', stripe: white, goals: 0 },
  { name: 'Mango', color: '#ff9d1c', stripe: white, goals: 3 },
  { name: 'Calamansi', color: '#58b947', stripe: '#ffe45c', goals: 7 },
  { name: 'Lagoon', color: '#1f8fe0', stripe: white, goals: 12 },
  { name: 'Ube', color: '#8a4fd6', stripe: '#ffc2ef', goals: 18 },
  { name: 'Gold', color: '#e9b430', stripe: '#3b2337', goals: 25 },
];
/**
 * Hammy's convertible: a low tail with four round lamps, wide hips over fat
 * tires, white seats and a chrome windscreen. The tires stay on the road while
 * the body moves above them.
 * @param {Place} place
 * @param {{ seconds: number, distance: number, boost: number, air: number,
 *   over: boolean, velocity: number, still: boolean, pop?: boolean,
 *   coat?: number, bounce?: number, pitch?: number }} driver `bounce` lifts
 *   the body off its wheels, and `pitch` lifts its nose, in units
 */
export function drawConvertible(place, driver) {
  const { color, stripe } = coats[driver.coat ?? 0];
  const { s, flat } = place;
  const { bounce = 0, pitch = 0 } = driver;
  const bright = shade(color, 1.4),
    dark = shade(color, 0.5);
  // In the air the wheels drop out of their arches.
  const drop = driver.air ? 2.5 : 0;
  build({ ...place, roll: 0 }, ({ twins, mark }) => {
    for (const d of [0.74, 0.05]) twins(14.4, 3.4, -drop, 10, d, d + 0.2, tire);
    // The tread runs past as they turn.
    const turn = (driver.distance * 46) % 3;
    for (const u of [-17.2, 11.6])
      for (let h = turn - drop; h < 7; h += 3)
        mark(u, h, 5.6, 1, '#453d5c', 0.05);
  });
  build({ ...place, y: place.y - bounce * s, pitch }, (parts) => {
    const { at, outline, solid, block, twins, mark, pair } = parts;
    // The sills, and then the body that narrows toward the top.
    block(11, 3.4, 7, 0, 1, '#2b2540');
    block(17, 6.4, 11.4, 0, 1.04, color, [0.6, 0.01, 0.06]);
    block(16.4, 11.4, 13, 0.01, 0.98, color, [1.8, 0.02, 0.05]);
    // A stripe down the hood, then the open cabin.
    if (!outline) {
      const strip = (u, d0, d1, paint, h = 13.2) =>
        face([at(-u, h, d0), at(u, h, d0), at(u, h, d1), at(-u, h, d1)], paint);
      strip(3, 0.64, 0.97, stripe);
      strip(12.4, 0.2, 0.62, '#3b2337');
    }
    // The windscreen shows the road through it.
    const pane = [
      at(-12.4, 12.8, 0.6),
      at(12.4, 12.8, 0.6),
      at(10.4, 21, 0.52),
      at(-10.4, 21, 0.52),
    ];
    if (outline) face(pane, ink, 2);
    else {
      face(pane, chrome, 1);
      face(pane, '#76c4dc');
      const [x0, y0] = at(1, 19.5, 0.53);
      for (let i = 0; i < 4 * s; i++) rect(x0 + i, y0 + i * 0.9, 2, 1, white);
    }
    pair(15, 13.4, 3, 2.6, color, 0.56);
    for (const u of [-7, 7])
      solid(u - 5, u + 5, 11, 17.5, 0.3, 0.36, '#fff0dc', [1, 0.01, 0]);
    if (!outline) {
      // Leaning into a turn, and off the seat in the air.
      const [hx, hy] = at(-7, driver.air ? 17 : 15.4, 0.36);
      const size = s * 0.9;
      const wave = driver.still || driver.over ? 0 : driver.seconds * 16;
      const lean = driver.velocity * 0.5;
      // His scarf trails in the wind.
      for (let i = 0; i < 7; i++)
        rect(
          hx + 5 * s + i * 1.5 * s + lean,
          hy - 1.5 * s + Math.sin(wave - i * 0.9) * (0.4 + i * 0.22) * s,
          Math.ceil(1.7 * s),
          Math.ceil((i < 5 ? 2.6 : 1.8) * s),
          i % 3 ? fur.t : fur.T,
        );
      sprite(hammy, hx + lean, hy + (driver.over ? 2 : 0), size);
    }
    for (const u of [-7, 7])
      solid(u - 5.4, u + 5.4, 10, 15.5, 0.22, 0.29, '#fff0dc', [0.8, 0.02, 0]);
    // Hips over the rear wheels, the deck between them and a lip at its end.
    twins(13.6, 3.2, 11, 14.4, 0.02, 0.36, color, [1.1, 0.05, 0.1]);
    block(13, 11, 13.6, 0, 0.24, color, [0.8, 0.02, 0]);
    for (const u of [-6.4, 6.4])
      solid(u - 3.4, u + 3.4, 13.4, 15.2, 0.06, 0.24, color, [1, 0.06, 0]);
    block(12.4, 13.4, 14.6, 0, 0.05, bright, [1, 0, 0]);
    // The tail: a dark panel with two round lamps on each side of the plate.
    mark(-16.4, 11.4, 32.8, 0.9, bright);
    mark(-15.4, 6.9, 30.8, 4.4, dark);
    const on = (place.night ?? 0) > 0.3 || place.braking;
    if (!outline)
      for (const u of [-13, -8.4, 8.4, 13]) {
        const [x, y] = at(u, 9.1, 0);
        const wide = 2.1 * s,
          high = wide * (flat ? 0.5 : 1);
        oval(x, y, wide, high, ink);
        (on ? glowing : oval)(x, y, wide * 0.78, high * 0.78, red);
        (on ? lit : rect)(x - s * 0.5, y - s * 0.6, s, s * 0.8, '#ffc9b8');
        if (place.braking) glowing(x, y, 5 * s, 4 * s, red + '50');
      }
    mark(-5.4, 6.8, 10.8, 4.6, white);
    // HEX on the plate, once there are enough pixels for it.
    if (s > 1.4 && !flat && !outline) {
      const [px, py] = at(0, 9.1, 0);
      write('HEX', px + 1, py, '#38305a');
    }
    // The bumper between the tires, and the two pipes below it.
    block(10.4, 4.6, 6.8, -0.03, 0.02, '#8d86a1');
    for (const u of [-6.6, 6.6]) {
      solid(u - 1.9, u + 1.9, 2.6, 5, -0.05, 0.03, chrome);
      mark(u - 1, 3.1, 2, 1.3, ink, -0.05);
    }
    if (outline || driver.over || !(driver.boost || driver.pop)) return;
    for (const u of [-6.6, 6.6]) {
      const [x, y] = at(u, 3.8, -0.05);
      const flare = driver.still ? 3 : Math.floor(driver.seconds * 37) % 6;
      const long = (driver.boost ? 10 + flare : 4) * (s / 1.7);
      const hot = driver.boost ? cyan : '#ff9a3d';
      lit(x - 2 * s, y, 4 * s, long, hot);
      lit(x - 1 * s, y, 2 * s, long * 0.6, '#ffffff');
      glowing(x, y + long * 0.4, 5 * s, long * 0.7, hot + '38');
    }
  });
}
