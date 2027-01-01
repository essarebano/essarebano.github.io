import { gradient, line, oval, poly, rect, glyph } from './pixel.js';
import { skyline, terrain, verge, roadside } from './roadside.js';
import { bend, merge, district, lotLength } from './race.js';
const ink = '#221936',
  white = '#fff4cf',
  sides = [-1, 1];
const horizon = 50;
export const base = 151;

/**
 * Each camera maps a distance down the road to the picture, and a row of the
 * picture back to a distance. Road stripes use the way back, so they move at
 * the same speed as the wheels and pickups. Another camera needs an entry here
 * and art for its angle.
 * @typedef {object} Camera
 * @property {boolean} flat whether it looks straight down at the roofs
 * @property {number} top the first row with road on it
 * @property {number} sway how far a bend moves the road
 * @property {(z: number) => { y: number, lane: number }} project
 * @property {(y: number) => number} depth
 */
/** @type {Record<'chase' | 'overhead', Camera>} */
export const cameras = {
  chase: {
    flat: false,
    top: horizon + 1,
    sway: 92,
    project(z) {
      const scale = 1 / (1 + 3.2 * z);
      return { y: horizon + (base - horizon) * scale, lane: 88 * scale };
    },
    depth: (y) => ((base - horizon) / (y - horizon) - 1) / 3.2,
  },
  overhead: {
    flat: true,
    top: 0,
    sway: 62,
    project: (z) => ({ y: base - (320 * z) / (1 + 2.25 * z), lane: 62 }),
    depth(y) {
      const rise = base - Math.max(43, y);
      return rise / (320 - 2.25 * rise);
    },
  },
};

// Sample the curve ahead of the bumper. Use the same offset for every
// road stripe, obstacle and roadside object at a given depth.
export function offset(race, camera, z) {
  const depth = Math.min(1.25, Math.max(0, z));
  const factor = (depth * depth) / (0.28 + depth * depth);
  return (
    -merge(race) * camera.project(z).lane * 1.34 +
    factor * camera.sway * bend(race.distance + depth * 0.68)
  );
}

// Small painted destination boards, drawn in the native pixel grid.
const letters = {
  M: ['# #', '###', '###', '# #', '# #'],
  A: [' # ', '# #', '###', '# #', '# #'],
  K: ['# #', '## ', '#  ', '## ', '# #'],
  T: ['###', ' # ', ' # ', ' # ', ' # '],
  I: ['###', ' # ', ' # ', ' # ', '###'],
  P: ['## ', '# #', '## ', '#  ', '#  '],
  S: [' ##', '#  ', ' # ', '  #', '## '],
  Y: ['# #', '# #', ' # ', ' # ', ' # '],
};
function board(x, y, name) {
  rect(x - 18, y - 7, 37, 14, ink);
  rect(x - 17, y - 6, 35, 12, white);
  rect(x - 16, y - 5, 33, 10, '#106349');
  for (let i = 0; i < name.length; i++)
    glyph(letters[name[i]], x - 13 + i * 4, y, white);
  glyph(['  #  ', ' ### ', '# # #', '  #  ', '  #  '], x + 12, y, white);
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
function streets(race, camera, light) {
  const { flat } = camera;
  const phase = race.distance / lotLength;
  let previous;
  for (let i = 5; i >= 0; i--) {
    const index = Math.floor(phase) + i;
    const z = (index - phase) * lotLength;
    if (z < -0.14 || (flat && z > 1.12)) continue;
    const { lane, y } = camera.project(z);
    const s = flat ? 0.84 / (1 + 1.55 * Math.max(0, z)) : lane / 62;
    const center = 174 + offset(race, camera, z);
    const area = district(index * lotLength + 0.001);
    for (const d of sides) {
      const x = center + d * lane * (1.84 + (d > 0 ? shoulder(race, z) : 0));
      const top = y - (flat ? 0 : 48 * s);
      const kind = lots[area][(index + (d === 1 ? 2 : 0)) % 6];
      if (kind !== 'field' && kind !== 'boat' && !flat) {
        const span = kind === 'palm' ? 9 : 27;
        oval(x + d * span * s, y, span * s, 4 * s, '#17173650');
      }
      if (kind === 'shop') {
        // Corrugated roofs, bright painted shutters and striped awnings.
        const left = x + (d < 0 ? -48 : 0) * s;
        const roof = y - (flat ? 13 : 29) * s;
        rect(left, roof, 48 * s, 29 * s, ink);
        rect(left + 2 * s, roof + 3 * s, 44 * s, 22 * s, '#dd9970');
        rect(left + 4 * s, roof + 9 * s, 39 * s, 16 * s, '#594867');
        for (let j = 0; j < 12; j++) {
          rect(
            left + 4 * j * s,
            roof - 2 * s,
            4 * s,
            (flat ? 24 : 7) * s,
            j % 2 ? '#875468' : '#aa6069',
          );
          rect(
            left + 4 * j * s,
            roof + 6 * s,
            4 * s,
            4 * s,
            j % 2 ? white : '#ef5259',
          );
        }
      } else if (kind === 'palm') {
        // Coconut palms, with a second row of leaves in shadow.
        if (!flat) line([x, y], [x + d * 6 * s, top], ink, Math.ceil(3 * s));
        const crown = x + (flat ? 0 : d * 6 * s);
        for (const side of sides)
          for (let j = 0; j < 3; j++) {
            const dx = side * s * (j === 1 ? 21 : 13),
              dy = s * (j - 1) * 12;
            poly(
              [
                [crown, top],
                [crown + dx * 0.5, top + dy - 8 * s],
                [crown + dx, top + dy + 5 * s],
                [crown + dx * 0.5, top + dy + 2 * s],
              ],
              ['#418769', '#216759', '#143946'][j],
            );
          }
      } else if (kind !== 'field') {
        roadside(
          kind,
          x + (kind === 'boat' ? d * lane * 0.48 : 0),
          y,
          s,
          d,
          light.night,
        );
      }
    }
    if (flat || (area !== 'city' && area !== 'town')) continue;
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
    rect(lamp - 15 * s, top - 4 * s, 8 * s, 3 * s, '#ffe99a');
    if (light.night > 0)
      oval(
        lamp - 11 * s,
        top - 3 * s,
        10 * s,
        7 * s,
        'rgba(255,198,80,' + light.night * 0.28 + ')',
      );
    if (area === 'city' && index % 3 === 1 && lane > 28 && lane < 90)
      board(lamp, top + 14 * s, index % 2 ? 'MAKATI' : 'PASAY');
  }
}

export function road(race, camera, light) {
  const { flat } = camera;
  if (!flat) skyline(race.distance, light);
  for (let y = camera.top; y < 192; y++) {
    const z = camera.depth(y);
    const { lane } = camera.project(z);
    const mid = 174 + offset(race, camera, z);
    const band = Math.floor((race.distance + z) * 14);
    const edge = 1.5 * lane;
    const bay = shoulder(race, z) * lane;
    const area = district(race.distance + Math.min(1, z));
    rect(0, y, 348, 1, verge(area, band));
    terrain(area, y, band, mid, lane * 1.79);
    // Concrete shoulders, black and yellow curbs, white dashed lanes.
    for (const [extra, color] of [
      [0.29, '#95848a'],
      [0.16, ink],
      [0.125, band % 2 ? '#f7b943' : '#302836'],
      [0.04, '#9f9091'],
      [0, band % 2 ? '#48455a' : '#464357'],
    ]) {
      const radius = edge + lane * Number(extra);
      rect(mid - radius, y, 2 * radius + bay, 1, color);
    }
    if (bay > 0) {
      rect(mid + edge, y, bay, 1, '#545267');
      rect(mid + edge + bay - 2, y, 2, 1, white);
      if (band % 2 && bay < lane * 0.96) rect(mid + edge, y, bay, 1, '#d99c49');
    }
    for (const d of sides) {
      if (d < 0 || !bay || band % 2)
        rect(
          mid + d * lane * 1.43,
          y,
          Math.max(1, lane * 0.03),
          1,
          d === -1 ? '#ffc758' : white,
        );
      if (band % 2)
        rect(mid + d * lane * 0.5, y, Math.max(1, lane * 0.04), 1, white);
      if (band % 5 === 2)
        rect(mid + d * lane * 0.89, y, Math.max(1, lane * 0.09), 1, '#403d52');
    }
  }
  streets(race, camera, light);
  if (light.night > 0) {
    const shade = 'rgba(10,14,53,' + light.night * 0.47 + ')';
    rect(
      0,
      0,
      348,
      192,
      flat ? shade : gradient(0, 18, 0, 72, ['#0a0e3500', shade]),
    );
  }
}

// Particles use the race clock, never the traffic generator. Pausing also
// freezes the dust, short sun showers and exhaust sparks.
export function particles(race, x, y, impact) {
  const t = race.seconds;
  const shower = Math.max(0, Math.sin(race.distance * 0.48 - 1));
  if (shower > 0) rect(0, 0, 348, 192, '#3d588333');
  for (let i = 0; i < 20 + shower * 58; i++) {
    const u = (i * 83 + t * (shower > 0 ? 315 : 32)) % 348;
    const v = (i * i * 41 + t * (shower > 0 ? 230 : 21)) % 192;
    if (shower > 0) line([u, v], [u + 3, v + 5], '#b6ebff88');
    else if (u < 80 || u > 268) rect(u, v, 2, 1, '#ffe69fbb');
  }
  if (race.over) {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        r = (8 + impact * 42) * (1 + (i % 3) * 0.25);
      rect(
        x + Math.cos(a) * r,
        y - 14 + Math.sin(a) * r * 0.6,
        3,
        2,
        i % 2 ? '#ff7636' : white,
      );
    }
  } else if (race.bump || race.boost || Math.abs(race.velocity) > 3) {
    const jet = race.boost > 0;
    for (let i = 0; i < 28; i++) {
      const p = (i * 0.381 + t * 3) % 1;
      const dx = (i % 2 ? 1 : -1) * ((jet ? 12 : 21) + p * (i % 13) * 2);
      const py =
        y +
        (jet ? 23 : 14) +
        p * 30 -
        (race.bump ? Math.sin(p * Math.PI) * 26 : 0);
      rect(
        x + dx,
        py,
        2,
        jet ? 4 : 2,
        jet ? '#78fff6' : race.bump ? '#feae48' : '#eee1dd99',
      );
    }
  }
}
