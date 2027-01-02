import { line as bright, oval as glowing, rect as lit } from './pixel.js';
import { merge, district, legLength, lotLength, placeName } from './race.js';
import {
  backdrop,
  palm,
  roadside,
  skyline,
  terrain,
  verge,
} from './roadside.js';
import { face, line, rect, setFog } from './tone.js';
import { write } from './vehicles.js';
/** @import { Point } from './pixel.js' */

const ink = '#221936',
  white = '#fff4cf',
  sides = [-1, 1];
const horizon = 50;

/**
 * Each camera maps a distance down the road to the picture, and a row of the
 * picture back to a distance. Road stripes use the way back, so they move at
 * the same speed as the wheels and pickups. Another camera needs an entry here
 * and a projection for the models in vehicles.js.
 * @typedef {object} Camera
 * @property {boolean} flat whether it looks straight down at the roofs
 * @property {number} top the first row with road on it
 * @property {number} sway how tightly a bend turns the road, in lanes
 * @property {number} follow how far it moves sideways with Hammy, from 0 to 1
 * @property {number} far the last distance with anything on it
 * @property {(z: number) => { y: number, lane: number }} project
 * @property {(y: number) => number} depth
 */
/** @type {Record<'chase' | 'overhead', Camera>} */
export const cameras = {
  chase: {
    flat: false,
    top: horizon + 1,
    sway: 5,
    follow: 0.5,
    far: 2.7,
    project(z) {
      const scale = 1 / (1 + 3.2 * z);
      return { y: horizon + 116 * scale, lane: 92 * scale };
    },
    depth: (y) => (116 / (y - horizon) - 1) / 3.2,
  },
  overhead: {
    flat: true,
    top: 0,
    sway: 1.5,
    follow: 0,
    far: 1.2,
    // Cars enter at the top edge, so none appears in the middle of the road.
    project: (z) => ({ y: 160 - (320 * z) / (1 + 0.72 * z), lane: 62 }),
    depth(y) {
      const rise = 160 - y;
      return rise / (320 - 0.72 * rise);
    },
  },
};

// bend() in race.js says how tightly the road turns. These add it up: once for
// the way the road points, and twice for how far it has moved aside.
const straight = 1.8;
/** Which way the road points, in radians from the start, more or less. */
export function heading(distance) {
  const d = Math.max(0, distance - straight);
  return -(0.8 / 1.55) * Math.cos(d * 1.55) - (0.2 / 0.74) * Math.cos(d * 0.74);
}
function aside(distance) {
  const d = distance - straight;
  if (d < 0) return d * heading(0);
  return (
    -(0.8 / 1.55 ** 2) * Math.sin(d * 1.55) -
    (0.2 / 0.74 ** 2) * Math.sin(d * 0.74)
  );
}
/** How far a bend has moved the road aside, in lanes, seen from the car. */
const curve = ({ distance }, camera, z) =>
  camera.sway * (aside(distance + z) - aside(distance) - heading(distance) * z);

/** Where the middle of the road is, in pixels from the middle of the picture.
 * Everything at the same distance uses it, so nothing slides on the road. */
export const offset = (race, camera, z) =>
  (curve(race, camera, z) -
    camera.follow * race.x -
    merge(race) * (camera.flat ? 1.34 : 0.95)) *
  camera.project(z).lane;
/** How far a bend turns the nose of a vehicle aside, in pixels. */
export function nose(race, camera, z) {
  const ahead = camera.project(z + 0.1).lane;
  return (curve(race, camera, z + 0.1) - curve(race, camera, z)) * ahead;
}
/** The same camera with more sky, or with more road for the one above. */
export function raise(camera, rise) {
  if (!rise || !camera.flat) return camera;
  return { ...camera, top: -rise, far: camera.depth(-rise) + 0.25 };
}
let haze = 0;
/** How much air lies between the camera and this distance. */
export const fogAt = (camera, z) =>
  camera.flat
    ? 0
    : Math.max(
        0,
        Math.min(0.72 + haze * 0.16, (z - 0.3) * (0.19 + haze * 0.3)),
      );
/** The weather of each leg, which comes and goes with the distance. The first
 * leg is always clear, and the same race always has the same weather. */
export function weatherAt({ distance, seed }) {
  const leg = Math.floor(distance / legLength);
  const part = distance / legLength - leg;
  const much = Math.min(1, Math.min(part, 1 - part) * 6);
  const roll = Math.abs(Math.sin(leg * 12.9898 + seed * 78.233) * 43758.5) % 1;
  return {
    rain: leg && roll < 0.38 ? much : 0,
    mist:
      leg && roll > (district(distance) === 'mountain' ? 0.38 : 0.76)
        ? much
        : 0,
  };
}

function board(x, y, name) {
  rect(x - 18, y - 7, 37, 14, ink);
  rect(x - 17, y - 6, 35, 12, white);
  rect(x - 16, y - 5, 33, 10, '#106349');
  write(name, x - 4, y, white);
  write('^', x + 12, y, white);
}

function shoulder(race, z) {
  return race.launch
    ? Math.min(1, Math.max(0, (0.66 - race.distance - z) * 4))
    : 0;
}
const lots = {
  city: ['tower', 'stop', 'cart', 'tower', 'shop', 'palm'],
  farm: ['hut', 'palm', 'field', 'cart', 'field', 'palm'],
  town: ['church', 'house', 'cart', 'house', 'stop', 'shop'],
  beach: ['boat', 'palm', 'palm', 'cart', 'boat', 'hut'],
  mountain: ['pine', 'hut', 'pine', 'pine', 'stop', 'pine'],
};
// What lines the road: from and to which height in lanes, and its two colors.
// Short pieces make the speed easy to see.
/** @type {Partial<Record<string, [number, number, string, string]>>} */
const rails = {
  city: [0, 0.15, '#b3acbd', '#9c95aa'],
  mountain: [0.07, 0.14, '#cdd4de', '#b2bac9'],
};
const pieces = 3;
const nearest = -0.19; // Just behind the chase camera's lower edge.

function streets(race, camera, light) {
  const { flat } = camera;
  const phase = race.distance / lotLength;
  /** @returns {Point} a place beside the road, in lanes across and up */
  const at = (z, across, up = 0) => {
    const { lane, y } = camera.project(z);
    return [174 + offset(race, camera, z) + across * lane, y - up * lane];
  };
  let previous;
  for (let i = Math.ceil(camera.far / lotLength); i >= -1; i--) {
    const index = Math.floor(phase) + i;
    const z = (index - phase) * lotLength;
    const area = district(index * lotLength + 0.001);
    setFog(fogAt(camera, z));
    if (!flat) {
      const from = Math.max(nearest, z),
        to = z + lotLength;
      backdrop(area, index, from, to, at, light.night);
      for (let part = pieces - 1; part >= 0; part--) {
        const start = z + (part * lotLength) / pieces,
          end = start + lotLength / pieces;
        if (end <= nearest) continue;
        edge(race, area, part, Math.max(nearest, start), end, at);
      }
    }
    if (z < -0.14 || (flat && z > camera.far)) continue;
    const { lane, y } = camera.project(z);
    const s = flat ? 0.84 : lane / 62;
    const center = 174 + offset(race, camera, z);
    for (const d of sides) {
      const x = center + d * lane * (1.84 + (d > 0 ? shoulder(race, z) : 0));
      const kind = lots[area][(index + (d === 1 ? 2 : 0)) % 6];
      if (kind === 'field' || (kind === 'tower' && !flat)) continue;
      if (kind === 'palm') palm(x, y, s, d, flat);
      else
        roadside(
          kind,
          x + (kind === 'boat' ? d * lane * 0.48 : 0),
          y,
          s,
          d,
          light.night,
          flat,
        );
    }
    if (flat) continue;
    if (index > 0 && index % 12 === 0) gantry(race, camera, z);
    else if (area === 'city' && index % 12 === 7) railway(race, z, at, light);
    else if (area === 'town' && index % 2) bunting(index, z, at);
    if (area !== 'city' && area !== 'town') continue;
    const pole = center - 1.73 * lane,
      high = y - 73 * s;
    line([pole, y], [pole, high], '#36243c', Math.max(1, Math.round(3 * s)));
    line([pole - 9 * s, high + 4 * s], [pole + 9 * s, high + 4 * s], ink, 2);
    if (previous) {
      for (const dx of [-6, 5]) {
        const mid = (previous.x + pole) / 2 + dx * s,
          sag = (previous.y + high) / 2 + 8 * s;
        line([previous.x + dx * previous.s, previous.y], [mid, sag], ink);
        line([mid, sag], [pole + dx * s, high], ink);
      }
    }
    previous = { x: pole, y: high, s };
    const top = y - 48 * s;
    const lamp = center + (1.76 + shoulder(race, z)) * lane;
    line([lamp, y], [lamp, top], ink, Math.ceil(2 * s));
    line([lamp, top], [lamp - 9 * s, top - 4 * s], ink, 2);
    if (light.night > 0.3) {
      const [x, h] = [lamp - 11 * s, top - 3 * s];
      lit(lamp - 15 * s, top - 4 * s, 8 * s, 3 * s, '#ffe99a');
      glowing(x, h, 10 * s, 7 * s, '#ffc65040');
      // The pool of light below it lies on the road.
      glowing(x - 8 * s, y, 26 * s, 4 * s, '#ffc65026');
    } else rect(lamp - 15 * s, top - 4 * s, 8 * s, 3 * s, '#ffe99a');
    if (area === 'city' && index % 3 === 1 && lane > 24 && lane < 96)
      board(lamp, top + 14 * s, index % 2 ? 'MAKATI' : 'PASAY');
  }
  setFog(0);
}
/** A bridge over the road, with a train that crosses it now and then. */
function railway(race, z, at, light) {
  if (z < 0.02) return;
  const wall = (from, to, low, high, color, draw = rect) => {
    const [x, y] = at(z, from, high),
      [u, v] = at(z, to, low);
    draw(x, y, u - x + 1, Math.max(1, v - y), color);
  };
  for (const d of sides) {
    wall(d * 2.15 - 0.22, d * 2.15 + 0.22, 0, 1.4, '#8a8398');
    wall(d * 2.15 - 0.22, d * 2.15 - 0.08, 0, 1.4, '#a9a2b6');
  }
  const head = ((race.seconds * 4.5) % 46) - 22;
  for (let i = 0; i < 4; i++) {
    const from = head - i * 3.1;
    if (from > 9 || from < -12) continue;
    wall(from, from + 3, 1.56, 2.06, '#e8edf5');
    wall(from, from + 3, 1.56, 1.68, '#e0584f');
    for (let j = 0; j < 4; j++)
      wall(
        from + 0.2 + j * 0.7,
        from + 0.65 + j * 0.7,
        1.76,
        1.95,
        light.night > 0.3 ? '#ffe29a' : '#34507a',
        light.night > 0.3 ? lit : rect,
      );
  }
  wall(-12, 12, 1.34, 1.56, '#8a8398');
  wall(-12, 12, 1.51, 1.56, '#c3bccd');
  wall(-12, 12, 1.34, 1.38, '#5d566e');
}
/** Fiesta flags from one side of the road to the other. */
function bunting(index, z, at) {
  if (z < 0.02) return;
  const flags = 18;
  let previous;
  for (let i = 0; i <= flags; i++) {
    const u = (i / flags) * 2 - 1;
    const point = at(z, u * 1.74, 1.3 + 0.24 * u * u);
    if (previous) line(previous, point, ink);
    previous = point;
    const [x, y] = point;
    const size = at(z, 0)[1] - at(z, 0, 0.1)[1];
    if (size < 1) continue;
    face(
      [
        [x - size * 0.6, y],
        [x + size * 0.6, y],
        [x, y + size * 1.5],
      ],
      ['#ef4b4e', '#ffd24a', '#35bdb0', '#f4f1ff', '#f05a86'][(i + index) % 5],
    );
  }
}
/** One short piece of what lines the road, on both sides. */
function edge(race, area, part, from, to, at) {
  const rail = rails[area];
  const posts = !rail?.[0] && rail ? 0 : 0.2;
  for (const d of sides) {
    const way = (z) => d * (1.75 + (d > 0 ? shoulder(race, z) : 0));
    if (rail) {
      const [low, high, ...colors] = rail;
      face(
        [
          at(from, way(from), low),
          at(from, way(from), high),
          at(to, way(to), high),
          at(to, way(to), low),
        ],
        colors[part % 2],
      );
      line(at(from, way(from), high), at(to, way(to), high), '#efeaf2');
    }
    // Posts with a red reflector, except on a solid wall.
    const [x, y] = at(from, way(from)),
      [, top] = at(from, way(from), posts);
    const tall = y - top;
    if (from <= nearest || tall < 2) continue;
    const wide = Math.max(1, tall * 0.16);
    rect(x - wide / 2, top, wide, tall, white);
    rect(
      x - wide / 2,
      top + tall * 0.2,
      wide,
      Math.max(1, tall * 0.2),
      '#ef4b4e',
    );
  }
}

/** A sign across the road where the next leg begins. */
export function gantry(race, camera, distance) {
  const { flat } = camera;
  const z =
    distance ??
    (Math.floor(race.distance / legLength) + 1) * legLength - race.distance;
  if (z > camera.far || z < 0) return;
  setFog(fogAt(camera, z) * 0.6);
  const { lane, y } = camera.project(z);
  const center = 174 + offset(race, camera, z);
  const [under, over] = flat ? [0, 0.28] : [1.22, 1.62];
  const wide = Math.max(1, lane * 0.07);
  for (const d of sides) {
    const x = center + d * lane * 1.86 - wide / 2;
    rect(x, y - over * lane, wide, over * lane, ink);
    rect(x, y - over * lane, wide / 2, over * lane, '#8d86a1');
  }
  rect(
    center - lane * 1.86,
    y - over * lane,
    lane * 3.72,
    0.06 * lane,
    '#6d6684',
  );
  const name = placeName(race.distance + z + 0.01);
  const half = Math.max(lane * 1.1, lane > 13 ? name.length * 2 + 4 : 0),
    tall = Math.max((over - under) * lane, 9);
  const top = y - over * lane;
  rect(center - half - 1, top - 1, 2 * half + 2, tall + 2, ink);
  rect(center - half, top, 2 * half, tall, white);
  rect(center - half + 1, top + 1, 2 * half - 2, tall - 2, '#106349');
  if (lane > 13)
    write(name, center, top + tall / 2, white, lane > 50 && !flat ? 2 : 1);
  setFog(0);
}

export function road(race, camera, light, weather, still, rise) {
  const { flat } = camera;
  const { rain } = weather;
  haze = Math.max(weather.mist, rain * 0.35);
  // Far things hold their bearing, so the view pans as the road turns.
  if (!flat)
    skyline(
      race.distance,
      light,
      heading(race.distance) * camera.sway * (92 / 3.2),
      rise,
    );
  // Far lightning, without lighting up the whole picture.
  const bolt = race.seconds % 9;
  if (!flat && !still && rain > 0.7 && bolt < 0.16) {
    const x = (Math.floor(race.seconds / 9) * 137) % 320;
    const points = [0, 9, 4, 12].map((u, i) => [x + u, 8 + i * 13]);
    for (let i = 0; i < 3; i++) bright(points[i], points[i + 1], '#f4f6ff', 2);
  }
  const finish = legLength;
  for (let y = camera.top; y < 192; y++) {
    const z = camera.depth(y);
    const { lane } = camera.project(z);
    const mid = 174 + offset(race, camera, z);
    const at = race.distance + z;
    // Far rows each cover several stripes. They would only flicker there.
    const fine = (camera.depth(y) - camera.depth(y + 1)) * 14 < 0.55;
    const band = fine ? Math.floor(at * 14) : 0;
    const edge = 1.5 * lane;
    const bay = shoulder(race, z) * lane;
    const area = district(race.distance + Math.min(camera.far, z));
    setFog(fogAt(camera, z));
    rect(0, y, 348, 1, verge(area, band));
    if (fine || area === 'beach') terrain(area, y, band, mid, lane * 1.79);
    // Concrete shoulders, black and yellow curbs, white dashed lanes.
    for (const [extra, color] of [
      [0.29, '#95848a'],
      [0.16, ink],
      [0.125, band % 2 ? '#f7b943' : '#302836'],
      [0.04, '#9f9091'],
      [0, band % 2 ? '#4a475c' : '#464358'],
    ]) {
      const radius = edge + lane * Number(extra);
      rect(mid - radius, y, 2 * radius + bay, 1, color);
    }
    if (bay > 0) {
      rect(mid + edge, y, bay, 1, '#545267');
      rect(mid + edge + bay - 2, y, 2, 1, white);
      if (band % 2 && bay < lane * 0.96) rect(mid + edge, y, bay, 1, '#d99c49');
    }
    // Tires polish the middle of each lane.
    if (lane > 14)
      for (const d of [-1, 0, 1])
        for (const wheel of sides)
          rect(
            mid + (d + wheel * 0.21) * lane - lane * 0.06,
            y,
            lane * 0.12,
            1,
            '#3f3c50',
          );
    for (const d of sides) {
      if (d < 0 || !bay || band % 2)
        rect(
          mid + d * lane * 1.43,
          y,
          Math.max(1, lane * 0.03),
          1,
          d === -1 ? '#ffc758' : white,
        );
      if (band % 2 || !fine)
        rect(
          mid + d * lane * 0.5,
          y,
          Math.max(1, lane * 0.04),
          1,
          fine ? white : '#8d8796',
        );
      if (fine && band % 5 === 2)
        rect(mid + d * lane * 0.89, y, Math.max(1, lane * 0.09), 1, '#383549');
    }
    // Puddles mirror the sky, and a wet road shines between them.
    if (rain > 0 && fine) {
      const wet = 'rgba(190,212,240,' + rain * 0.1 + ')';
      lit(mid - edge, y, 2 * edge, 1, wet);
      const pool = Math.floor(at * 3.1),
        part = (((at * 3.1) % 1) - 0.5) / 0.3;
      if (pool % 3 && Math.abs(part) < 1) {
        const half = lane * 0.34 * Math.sqrt(1 - part * part);
        const puddle = mid + (((pool * 7) % 5) / 2 - 1) * lane;
        for (const width of [half, half * 0.7])
          lit(
            puddle - width,
            y,
            2 * width,
            1,
            'rgba(200,222,248,' + rain * 0.16 + ')',
          );
      }
    }
    // Hammy's headlights reach ahead of him, unless he faces the camera.
    if (light.night > 0 && race.ticks && !race.over && z > 0.06 && z < 1.1) {
      const beam = lane * (0.34 + z * 0.9),
        bright = light.night * 0.3 * (1 - z / 1.1);
      for (const width of [beam, beam * 0.6])
        lit(
          mid + race.x * lane - width,
          y,
          2 * width,
          1,
          'rgba(255,236,170,' + bright + ')',
        );
    }
    // A checkered line marks each landmark.
    const past = (at + 0.03) % finish;
    if (at > 1 && past < 0.06)
      for (let i = 0; i < 12; i++)
        rect(
          mid + (i / 4 - 1.5) * lane,
          y,
          Math.ceil(lane / 4),
          1,
          (i + Number(past < 0.03)) % 2 ? white : ink,
        );
  }
  streets(race, camera, light);
}

// Particles use the race clock, never the traffic generator. Pausing also
// freezes the dust, short sun showers and exhaust sparks.
export function particles(race, x, y, impact, view, light, { rain }, rise) {
  const { flat } = view;
  const t = race.seconds;
  const fireflies = light.night > 0.4 && district(race.distance) === 'farm';
  for (let i = 0; i < 20 + rain * 64; i++) {
    const u = (i * 83 + t * (rain > 0 ? 315 : 32)) % 348;
    const v = ((i * i * 41 + t * (rain > 0 ? 230 : 21)) % (192 + rise)) - rise;
    if (rain > 0) bright([u, v], [u + 3, v + 5 + 3 * rain], '#b6ebff88');
    else if (fireflies) {
      const glow = Math.sin(t * 2 + i * 1.7);
      if (glow < 0 || v < 54) continue;
      const wander = u + Math.sin(t + i) * 9;
      glowing(wander, v, 4, 4, '#d8ff6a30');
      lit(wander, v, 1, 1, '#efffa0');
    } else if (u < 80 || u > 268) lit(u, v, 2, 1, '#ffe69fbb');
  }
  // Spray from the rear wheels.
  if (rain > 0.3 && !race.over && !race.air)
    for (let i = 0; i < 16; i++) {
      const p = (i * 0.381 + t * 4) % 1;
      const way = i % 2 ? 1 : -1;
      lit(
        x + way * (18 + p * 9),
        y - 2 + p * 9 - Math.sin(p * 3) * 7,
        2,
        1,
        '#dcefff88',
      );
    }
  if (race.over) {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        r = (8 + impact * 42) * (1 + (i % 3) * 0.25);
      lit(
        x + Math.cos(a) * r,
        y - 14 + Math.sin(a) * r * 0.6,
        3,
        2,
        i % 2 ? '#ff7636' : white,
      );
    }
    return;
  }
  // Air rushing past at full boost, and a little of it in the top gears.
  if ((race.boost || race.pace > 0.8) && !flat)
    for (let i = 0; i < (race.boost ? 18 : 7); i++) {
      const a = i * 2.4 + Math.floor(t * 9 + i) * 0.7,
        r = 70 + ((i * 47 + t * 420) % 150);
      const ray = (far) => [
        174 + Math.cos(a) * far * 1.3,
        92 + Math.sin(a) * far * 0.8,
      ];
      const end = ray(r + 16);
      if (end[1] > 46) bright(ray(r), end, '#e9fdff66');
    }
  // The air streams around the car ahead, and Hammy rides behind it.
  if (race.tow > 0.05 && !flat)
    for (let i = 0; i < 12; i++) {
      const p = (i * 0.381 + t * 2.6) % 1;
      const way = i % 2 ? 1 : -1;
      const at = (q) => [x + way * (14 + q * (22 + (i % 5))), y - 52 + q * 56];
      bright(at(p), at(Math.min(1, p + 0.16)), '#dffbffaa');
    }
  const scraping = race.shaken > race.rules.scrape.seconds - 0.4;
  const slide = Math.abs(race.velocity) > 3.5;
  if (!race.bump && !race.boost && !scraping && !slide) return;
  const jet = race.boost > 0;
  for (let i = 0; i < 28; i++) {
    const p = (i * 0.381 + t * 3) % 1;
    const dx = (i % 2 ? 1 : -1) * ((jet ? 12 : 21) + p * (i % 13) * 2);
    const hop = race.bump || scraping ? Math.sin(p * Math.PI) * 26 : 0;
    lit(
      x + dx,
      y + (jet ? 4 : -4) + p * 24 - hop,
      2,
      jet ? 4 : 2,
      jet
        ? '#78fff6'
        : scraping
          ? ['#fff3a8', '#ff8a3d'][i % 2]
          : race.bump
            ? '#feae48'
            : '#eee1dd99',
    );
  }
}
