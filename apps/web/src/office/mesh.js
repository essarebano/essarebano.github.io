// Draws the vehicles of the race, one at a time and from any side. Each pixel
// remembers how close it is, so the parts of a model hide each other whatever
// the order they come in. The finished vehicle then lands on the road with a
// dark edge around it.
//
//   u  across, 54 to a lane, with 0 in the middle
//   h  up from the road
//   d  along the road, from 0 at the rear bumper to 1 at the nose of a sedan
import { oval as glowing, rect } from './pixel.js';
import { maxRise, scan, shade, skyline, tone } from './tone.js';
/** @import { Point } from './pixel.js' */

const ink = '#221936';
/** Units from the rear bumper to the nose of a sedan */
export const long = 64;
const tread = '#2a2540';
const pivot = 0.56; // The middle it turns around, a little before the front.

/**
 * Where a vehicle stands in the picture.
 * @typedef {object} Place
 * @property {number} x the middle of the rear bumper
 * @property {number} y the road below it
 * @property {number} s pixels per unit
 * @property {boolean} flat seen from above
 * @property {number} [turn] how far the nose points aside, in pixels
 * @property {number} [yaw] how far it has turned to the right, in radians. At
 *   half a turn it faces the camera.
 * @property {number} [slip] how far the tail is out in a drift, from -1 to 1
 * @property {number} [roll] how far the body leans, in pixels per unit
 * @property {number} [pitch] how far the nose lifts, in units
 * @property {number} [night] how dark it is, from 0 to 1
 * @property {number} [rolling] how far the wheels have turned, in radians
 * @property {[number, number, number, number]} [clip] the left, top, right and bottom edges of a mirror
 * @property {boolean} [braking]
 * @property {boolean} [blink] which of two flashing lamps is on
 * @property {boolean} [party] dressed up for a fiesta
 */

// The chase camera looks down the road from here. Lines along the road meet
// at this point, as they do in skyway.js.
export const eye = { x: 174, y: 50 };
const reach = 3.2 / 1.7; // How fast the far end shrinks. See cameras.chase.

/** Finds the pixel for a place on the vehicle, and how close it is.
 * @param {Place} place */
export function projector({
  x,
  y,
  s,
  flat,
  turn = 0,
  yaw = 0,
  roll = 0,
  pitch = 0,
}) {
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  return (u, h, d) => {
    if (yaw) {
      const along = (d - pivot) * long;
      d = pivot + (along * cos - u * sin) / long;
      u = u * cos + along * sin;
    }
    if (flat)
      return [
        x + u * s + turn * d,
        y - ((h + d * pitch) * 0.62 + d * 25 + u * roll * 0.5) * s,
        1 + (h * 0.9 - d * 52) / 1000,
      ];
    const q = 1 / (1 + reach * 0.1 * d * s);
    return [
      eye.x + (x + u * s - eye.x) * q + turn * d,
      eye.y + (y - (h + u * roll + d * pitch) * s - eye.y) * q,
      q,
    ];
  };
}

const wide = 348;
const near = new Float32Array(wide * (192 + maxRise));
const ids = new Uint16Array(near.length);
/** The colors of this model. The first one is for empty pixels. */
let colors = [''];
const known = new Map();
let left = wide,
  right = 0,
  first = 192,
  last = 0;
/** @param {string} color @param {boolean} bare lit, so the hour does not tint it */
function idOf(color, bare) {
  const name = bare ? '!' + color : color;
  let id = known.get(name);
  if (!id) {
    id = colors.push(bare ? color : String(tone(color))) - 1;
    known.set(name, id);
  }
  return id;
}
/** Fills a row of pixels wherever nothing closer is there yet. */
function row(y, from, to, id, z, step) {
  const sky = skyline();
  const start = Math.max(0, from),
    end = Math.min(wide, to);
  if (start >= end) return;
  const base = (y - sky) * wide;
  z += (start - from) * step;
  for (let i = base + start; i < base + end; i++, z += step)
    if (!ids[i] || z > near[i]) {
      near[i] = z;
      ids[i] = id;
    }
  left = Math.min(left, start);
  right = Math.max(right, end);
  first = Math.min(first, y);
  last = Math.max(last, y + 1);
}
/** @param {Point[]} points each with how close it is @param {number} more */
function fill(points, id, more) {
  const [o, a, b] = [
    points[0],
    points[1],
    points[points.length > 4 ? points.length >> 1 : 2],
  ];
  const x0 = o[0],
    y0 = o[1],
    z0 = o[2];
  const x1 = a[0] - x0,
    y1 = a[1] - y0,
    z1 = a[2] - z0;
  const x2 = b[0] - x0,
    y2 = b[1] - y0,
    z2 = b[2] - z0;
  const area = x1 * y2 - x2 * y1;
  let across = 0,
    down = 0;
  if (Math.abs(area) > 0.01) {
    across = (z1 * y2 - z2 * y1) / area;
    down = (z2 * x1 - z1 * x2) / area;
  }
  const at = (x, y) =>
    z0 + more + across * (x + 0.5 - x0) + down * (y + 0.5 - y0);
  const { lows, highs, from, to } = scan(points);
  const sky = skyline();
  for (let y = from; y < to; y++) {
    const a = Math.round(lows[y - sky]),
      b = Math.round(highs[y - sky]);
    row(y, a, b, id, at(a, y), across);
  }
}
/** Puts the finished model on the picture and wipes the slate. */
function land(edge, [x2, y2, x3, y3] = [0, skyline(), wide, 192]) {
  const sky = skyline();
  const border = edge && String(tone(ink));
  const y0 = Math.max(y2, first - 1),
    y1 = Math.min(y3, last + 1),
    x0 = Math.max(x2, left - 1),
    x1 = Math.min(x3, right + 1);
  for (let y = y0; y < y1; y++) {
    const base = (y - sky) * wide;
    let from = x0,
      run = 0;
    for (let x = x0; x <= x1; x++) {
      const i = base + x;
      let id = 0;
      if (x < x1) {
        id = ids[i];
        if (
          !id &&
          edge &&
          ((x > 0 && ids[i - 1]) ||
            (x + 1 < wide && ids[i + 1]) ||
            (y > sky && ids[i - wide]) ||
            (y < 191 && ids[i + wide]))
        )
          id = -1;
      }
      if (id === run && x < x1) continue;
      if (run) rect(from, y, x - from, 1, run < 0 ? border : colors[run]);
      from = x;
      run = id;
    }
  }
  for (let y = first; y < last; y++)
    ids.fill(0, (y - sky) * wide + left, (y - sky) * wide + right);
  colors = [''];
  known.clear();
  left = wide;
  right = last = 0;
  first = 192;
}

/**
 * Builds a model and draws it.
 * @param {Place} place
 * @param {(parts: Parts) => void} model
 * @param {[Place, (parts: Parts) => void]} [rest] what belongs to it and moves
 *   on its own
 */
export function build(place, model, rest) {
  const after = [];
  model(tools(place, after));
  if (rest) rest[1](tools(rest[0], after));
  land(place.s > 0.42 || !!place.clip, place.clip);
  for (const glow of after) glow();
}

/** @typedef {[u: number, h: number, d: number]} Spot */
/** @typedef {ReturnType<typeof tools>} Parts */
function tools(place, after) {
  const at = projector(place);
  const { s, flat, yaw = 0, night = 0 } = place;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const fine = s > 0.55;
  /** A detail sits this much closer than what it is painted on. */
  const coat = flat ? 0.0012 : 0.0045 * s;
  /**
   * One flat piece without dents. Its corners run against the clock when seen
   * from outside, and from the other side it does not show.
   * @param {Spot[]} spots @param {number} [layer] how many coats of paint up
   */
  function panel(spots, color, layer = 0, bare = false) {
    /** @type {Point[]} */
    const points = [];
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      points.push(at(spot[0], spot[1], spot[2]));
    }
    let turned = 0;
    for (let i = 0, p = points[points.length - 1]; i < points.length; i++) {
      const q = points[i];
      turned += p[0] * q[1] - q[0] * p[1];
      p = q;
    }
    if (turned >= 0) return;
    const half = spots.length >> 1;
    const [a, b] = spots,
      c = spots[half],
      e = spots[spots.length - 1];
    const u1 = c[0] - a[0],
      h1 = c[1] - a[1],
      d1 = (c[2] - a[2]) * long;
    const u2 = e[0] - b[0],
      h2 = e[1] - b[1],
      d2 = (e[2] - b[2]) * long;
    // The sun stands behind the camera, high up and a little to the left.
    const nu = d1 * h2 - h1 * d2,
      nh = u1 * d2 - d1 * u2,
      nd = h1 * u2 - u1 * h2;
    const size = Math.hypot(nu, nh, nd) || 1;
    const back = (nu * sin - nd * cos) / size,
      aside = -(nu * cos + nd * sin) / size;
    const light =
      0.62 +
      0.38 * Math.max(0, back) +
      0.6 * Math.max(0, nh / size) +
      0.14 * Math.max(0, aside);
    const shown = bare
      ? color
      : shade(color, Math.round(Math.min(1.26, light) * 50) / 50);
    fill(points, idOf(shown, bare), layer * coat);
  }
  /**
   * A solid from u0 to u1 and from h0 to h1. The top can be narrower, and lean
   * forward at the rear and back at the front, like a cabin.
   */
  function solid(u0, u1, h0, h1, d0, d1, color, slope = [0, 0, 0], pane) {
    const [inset, rear, front] = slope;
    const walls = pane ?? color;
    const [back, ahead] = [d0 + rear, d1 - front];
    /** @type {Spot[]} */
    const [a, b, c, e, f, g, p, q] = [
      [u0, h0, d0],
      [u1, h0, d0],
      [u1 - inset, h1, back],
      [u0 + inset, h1, back],
      [u0 + inset, h1, ahead],
      [u1 - inset, h1, ahead],
      [u0, h0, d1],
      [u1, h0, d1],
    ];
    panel([a, b, c, e], walls);
    panel([b, q, g, c], walls);
    panel([p, a, e, f], walls);
    panel([q, p, f, g], walls);
    panel([e, c, g, f], color);
  }
  /**
   * A body from the rear to the nose. Each station is its place along the car,
   * the lower and the upper edge, and half the width at both. `tops` paints the
   * upper side from one station to the next.
   * @param {number[][]} stations
   */
  function shell(stations, color, tops = []) {
    const spots = stations.map(([d, low, high, half, top = half]) => ({
      a: /** @type {Spot} */ ([-half, low, d]),
      b: /** @type {Spot} */ ([half, low, d]),
      c: /** @type {Spot} */ ([top, high, d]),
      e: /** @type {Spot} */ ([-top, high, d]),
    }));
    const near = spots[0],
      far = spots[spots.length - 1];
    panel([near.a, near.b, near.c, near.e], color);
    panel([far.b, far.a, far.e, far.c], color);
    for (let i = 1; i < spots.length; i++) {
      const p = spots[i - 1],
        q = spots[i];
      panel([p.b, q.b, q.c, p.c], color);
      panel([q.a, p.a, p.e, q.e], color);
      panel([p.e, p.c, q.c, q.e], tops[i - 1] ?? color);
    }
  }
  /** Centered, which most parts are. */
  const block = (half, h0, h1, d0, d1, color, slope, pane) =>
    solid(-half, half, h0, h1, d0, d1, color, slope, pane);
  /** The same solid on both sides, `aside` from the middle. */
  const twins = (aside, half, ...rest) => {
    for (const u of [-aside, aside]) solid(u - half, u + half, ...rest);
  };
  /** Far away, most details would not fill a pixel. */
  const small = (w, tall) => Math.min(w, tall) * s < 0.35;
  /** A flat detail on the rear, or on a plane farther ahead. */
  function mark(u, h, w, tall, color, d = 0, layer = 2, bare = false) {
    if (cos < -0.5 || small(w, tall)) return;
    panel(
      [
        [u, h, d],
        [u + w, h, d],
        [u + w, h + tall, d],
        [u, h + tall, d],
      ],
      color,
      layer,
      bare,
    );
  }
  const pair = (u, h, w, tall, color, d) => {
    mark(-u - w, h, w, tall, color, d);
    mark(u, h, w, tall, color, d);
  };
  /** A flat detail on the front. */
  function front(u, h, w, tall, color, d = 1, layer = 2, bare = false) {
    if (cos > 0.5 || small(w, tall)) return;
    panel(
      [
        [u + w, h, d],
        [u, h, d],
        [u, h + tall, d],
        [u + w, h + tall, d],
      ],
      color,
      layer,
      bare,
    );
  }
  /**
   * A flat detail on both sides. Its corners are places along the car and
   * heights, against the clock with the nose on the right.
   * @param {number | ((h: number) => number)} half how far out the side is
   * @param {[d: number, h: number][]} corners
   */
  function sides(half, corners, color, layer = 1) {
    const out = (h) => (typeof half === 'number' ? half : half(h));
    panel(
      corners.map(([d, h]) => [out(h), h, d]),
      color,
      layer,
    );
    panel(
      corners.map(([d, h]) => /** @type {Spot} */ ([-out(h), h, d])).reverse(),
      color,
      layer,
    );
  }
  /** A straight detail along both sides. */
  const flank = (half, h0, h1, d0, d1, color) =>
    sides(
      half,
      [
        [d0, h0],
        [d1, h0],
        [d1, h1],
        [d0, h1],
      ],
      color,
    );
  const corners = fine ? 12 : 8;
  /** The corners of a circle, from `start` to `end` in turns.
   * @returns {[number, number][]} */
  const arc = (r, start = 0, end = 1, count = corners) =>
    Array.from({ length: count + (end - start < 1 ? 1 : 0) }, (_, i) => {
      const a = 2 * Math.PI * (start + ((end - start) * i) / count);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  /** A round detail on the rear, or on the front. */
  function disc(u, h, r, color, d = 0, ahead = false, layer = 2, bare = false) {
    const way = ahead ? -1 : 1;
    panel(
      arc(r).map(([a, b]) => /** @type {Spot} */ ([u + way * a, h + b, d])),
      color,
      layer,
      bare,
    );
  }
  /** How strongly the rear or the front faces the camera. */
  const facing = (ahead) => (ahead ? -cos : cos);
  function glow(u, h, d, size, color, ahead = false) {
    if (s < 0.3 || facing(ahead) < 0.25) return;
    const [x, y] = at(u, h, d);
    after.push(() => glowing(x, y, size * s, size * 0.8 * s, color));
  }
  /** A lamp on both sides. It shines at night and under braking. */
  function lamps(u, h, w, tall, color = '#ff3b4b', d = 0) {
    const on = night > 0.3 || place.braking;
    for (const start of [-u - w, u]) {
      mark(start, h, w, tall, on ? shade(color, 1.2) : color, d, 3, on);
      if (on)
        glow(
          start + w / 2,
          h + tall / 2,
          d,
          4.5,
          color + (place.braking ? '55' : '38'),
        );
    }
  }
  /** A headlight on both sides, round or square. */
  function beams(u, h, w, tall, d = 1, round = false) {
    const on = night > 0.3;
    for (const way of [-1, 1]) {
      const middle = way * (u + w / 2),
        up = h + tall / 2;
      if (round) {
        disc(middle, up, w / 2 + 0.9, '#c9d6e0', d, true, 2);
        disc(middle, up, w / 2, on ? '#fffbe0' : '#f4f0dc', d, true, 3, on);
        disc(middle + 0.4, up + 0.5, w / 5, '#ffffff', d, true, 4, on);
      } else {
        const from = middle - w / 2;
        front(from - 0.9, h - 0.9, w + 1.8, tall + 1.8, '#3b3557', d, 2);
        front(from, h, w, tall, on ? '#fffbe0' : '#bfe6f5', d, 3, on);
        front(from, h + tall * 0.5, w, tall * 0.5, '#ffffff', d, 4, on);
      }
      if (on) glow(middle, up, d, 7, '#fff1b038', true);
    }
  }
  /** A grille of bars on the front. */
  function grille(half, h, tall, color = '#c9d6e0', d = 1, upright = false) {
    front(-half - 0.6, h - 0.6, 2 * half + 1.2, tall + 1.2, color, d, 2);
    front(-half, h, 2 * half, tall, '#1b1730', d, 3);
    if (!fine) return;
    if (upright)
      for (let u = 1.6 - half; u < half - 0.6; u += 2.2)
        front(u, h, 0.9, tall, color, d, 4);
    else
      for (let y = h + 1; y < h + tall - 0.5; y += 1.9)
        front(-half, y, 2 * half, 0.8, color, d, 4);
  }
  /**
   * A wheel on both sides: the tire, and a rim with spokes that turns.
   * @param {number} d where its axle is @param {number} half the outer face
   * @param {number} r @param {number} w how wide the tire is
   */
  function wheels(d, half, r = 6, w = 5, rim = '#eef0f8', spokes = 5) {
    if (s < 0.28)
      return twins(half - w / 2, w / 2, 0, 2 * r, d - 0.08, d + 0.08, tread);
    const ring = arc(r);
    for (const way of [-1, 1]) {
      const out = way * half;
      const spot = ([a, b], u = out) =>
        /** @type {Spot} */ ([u, r + b, d + (way * a) / long]);
      // The tread
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i],
          q = ring[(i + 1) % ring.length];
        const inside = out - way * w;
        panel([spot(q), spot(p), spot(p, inside), spot(q, inside)], tread);
      }
      const face = (shape, color, layer) =>
        panel(
          shape.map((point) => spot(point)),
          color,
          layer,
        );
      face(ring, tread, 1);
      face(arc(r * 0.68), rim, 2);
      if (s > 0.8) {
        // The gaps between the spokes
        const turned = ((place.rolling ?? 0) * -way) / (2 * Math.PI);
        for (let i = 0; i < spokes; i++) {
          const a = turned + i / spokes;
          const [p, q] = [
            arc(r * 0.56, a, a + 0.55 / spokes, 1),
            arc(r * 0.2, a + 0.27 / spokes, a + 0.28 / spokes, 1),
          ];
          face([...p, q[0]], '#4a4362', 3);
        }
      }
      if (fine) face(arc(r * 0.17, 0, 1, 6), '#8d86a1', 4);
    }
  }
  /** The dark opening over a wheel */
  const arches = (d, half, r = 6, low = 3) =>
    sides(
      half,
      [
        ...arc(r + 1.3, 0, 0.5, 8).map(
          ([a, b]) => /** @type {[number, number]} */ ([d + a / long, r + b]),
        ),
        [d - (r + 1.3) / long, low],
        [d + (r + 1.3) / long, low],
      ],
      '#1b1730',
    );
  /** One pixel of art at a place on the vehicle, hidden by what is closer. */
  function dot(u, h, d, w, tall, color, layer = 0, bare = false, by = [0, 0]) {
    const [x, y, z] = at(u, h, d);
    const from = Math.round(x + by[0]),
      up = Math.round(y + by[1]);
    const id = idOf(color, bare);
    const sky = skyline();
    for (let v = Math.max(sky, up); v < Math.min(192, up + tall); v++)
      row(v, from, from + w, id, z + layer * coat, 0);
  }
  /** Small art that always faces the camera, standing on a place.
   * @param {string[]} rows @param {Record<string, string>} palette */
  function sprite(rows, palette, u, h, d, size, by = [0, 0]) {
    const [x, y, z] = at(u, h, d);
    rows.forEach((line, v) =>
      [...line].forEach((letter, i) => {
        if (letter === ' ') return;
        const edge = (k) =>
          Math.round(x + by[0] + (k - line.length / 2) * size);
        const level = (k) => Math.round(y + by[1] + (k - rows.length) * size);
        const id = idOf(palette[letter], false);
        for (
          let to = level(v + 1), y = Math.max(skyline(), level(v));
          y < Math.min(192, to);
          y++
        )
          row(y, edge(i), edge(i + 1), id, z, 0);
      }),
    );
  }
  return {
    place,
    at,
    fine,
    after,
    facing,
    panel,
    shell,
    solid,
    block,
    twins,
    mark,
    pair,
    front,
    sides,
    flank,
    disc,
    lamps,
    beams,
    grille,
    wheels,
    arches,
    glow,
    dot,
    sprite,
  };
}
