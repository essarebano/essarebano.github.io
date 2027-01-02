// A small map of the road ahead, so nobody has to guess how far the next
// stopover is. Jams, road works and checkpoints show up as soon as the race
// knows about them, and rivals are dots, also behind Hammy.
import { line, oval, poly, rect } from './pixel.js';
import { district, legLength } from './race.js';
import { heading } from './skyway.js';
import { write } from './vehicles.js';
/** @import { Point } from './pixel.js' */

const ink = '#221936',
  white = 'rgb(255,244,207)',
  gold = '#ffbb35';
/** Where the map is in the picture. */
export const spot = { left: 282, top: 50, wide: 60, tall: 74 };
const { left, top, wide, tall } = spot;
const ahead = 4.7, // A little more than one leg.
  back = 1,
  step = 0.1,
  unit = 11; // Pixels for each unit of distance.
const areas = {
  city: '#8c9ad0',
  farm: '#a9cf5a',
  town: '#e0a070',
  beach: '#45c4d8',
  mountain: '#4fb07c',
};
/** The color and letter of whatever lies ahead. */
const signs = {
  jam: ['#ff4f5e', 'J'],
  works: ['#ff9a3d', 'W'],
  checkpoint: ['#3f7bff', 'P'],
  fiesta: ['#b25cff', 'F'],
  crossing: ['#8d7a5c', 'C'],
  bend: ['#d79a1e', 'B'],
};

export function gps(race) {
  const from = heading(race.distance);
  const x = left + wide / 2,
    y = top + 50;
  /** Follows the bends from Hammy to each distance. @type {Point[]} */
  const way = [[x, y]];
  const before = Math.round(back / step);
  const walk = (way, sign, count) => {
    let [u, v] = way[0];
    for (let i = 1; i <= count; i++) {
      const z = sign * (i - 0.5) * step;
      const angle = (heading(race.distance + z) - from) * 0.8;
      u += sign * Math.sin(angle) * step * unit;
      v -= sign * Math.cos(angle) * step * unit;
      way.push([u, v]);
    }
    return way;
  };
  const front = walk(way, 1, Math.round(ahead / step));
  const rear = walk([[x, y]], -1, before);
  const inside = ([u, v]) => [
    Math.max(left + 4, Math.min(left + wide - 5, u)),
    Math.max(top + 5, Math.min(top + 59, v)),
  ];
  const place = (z) => {
    const points = z < 0 ? rear : front;
    return inside(
      points[Math.min(points.length - 1, Math.round(Math.abs(z) / step))],
    );
  };

  rect(left - 1, top - 1, wide + 2, tall + 2, ink);
  rect(left, top, wide, tall, '#1d2b3fee');
  for (let i = 8; i < wide; i += 13) rect(left + i, top, 1, 61, '#2b3d55');
  for (let i = 9; i < 61; i += 13) rect(left, top + i, wide, 1, '#2b3d55');
  for (const size of [4, 2]) {
    for (let i = 1; i < rear.length; i++)
      line(
        inside(rear[i - 1]),
        inside(rear[i]),
        size > 2 ? ink : '#77809a',
        size,
      );
    for (let i = front.length - 1; i > 0; i--)
      line(
        inside(front[i]),
        inside(front[i - 1]),
        size > 2 ? ink : areas[district(race.distance + i * step)],
        size,
      );
  }
  const next = (race.arrivals + 1) * legLength - race.distance;
  // The next stopover.
  const [u, v] = place(next);
  oval(u, v, 4, 4, '#35d07f', ink);
  rect(u - 1, v - 1, 2, 2, white);
  const known = race.notices.filter(({ z }) => z > 0 && z < ahead);
  for (const { what, z } of known) {
    const [color, letter] = signs[what];
    const [u, v] = place(z);
    const side = u > x ? -9 : 9;
    line([u, v], [u + side, v], color);
    rect(u + side - 4, v - 4, 9, 9, ink);
    rect(u + side - 3, v - 3, 7, 7, color);
    write(letter, u + side + 0.5, v, white);
  }
  for (const { rival, z } of race.cars) {
    if (!rival || Math.abs(z) > ahead) continue;
    const [u, v] = place(Math.max(-back, z));
    oval(u, v, 2, 2, rival === 'Police' ? '#6fa0ff' : gold, ink);
  }
  poly(
    [
      [x, y - 5],
      [x + 4, y + 4],
      [x, y + 2],
      [x - 4, y + 4],
    ],
    '#ff3b4b',
    white,
  );
  // How far it is to the next of them, in the kilometres of the green sign.
  const nearest = known.reduce((a, b) => (b.z < a.z ? b : a), {
    what: 'stop',
    z: next,
  });
  const km = (Math.ceil((nearest.z * 150) / legLength) / 10).toFixed(1);
  const [color] = signs[nearest.what] ?? ['#35d07f'];
  rect(left, top + 62, wide, 12, ink);
  rect(left + 3, top + 65, 6, 6, color);
  write(km + ' KM', left + 35, top + 68, white);
}
