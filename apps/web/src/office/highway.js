// The close-up and the TV share a 348 × 192 pixel framebuffer.
import { createFramebuffer } from './framebuffer.js';
import { gps } from './gps.js';
import {
  gradient,
  line,
  oval,
  oval as glowing,
  poly,
  rect,
  rect as glow,
  star,
} from './pixel.js';
import { lighting, verge } from './roadside.js';
import {
  cruise,
  demand,
  district,
  height,
  bend,
  merge,
  sparks,
} from './race.js';
import {
  cameras,
  fogAt,
  gantry,
  nose,
  offset,
  particles,
  raise,
  road,
  weatherAt,
} from './skyway.js';
import { long } from './mesh.js';
import { face, maxRise, setFog, setLight, setRise } from './tone.js';
import {
  drawConvertible,
  drawLitter,
  drawRamp,
  drawRival,
  drawVehicle,
  heats,
  paint,
  shadow,
  write,
} from './vehicles.js';
/** @import { Place } from './mesh.js' */

const ink = '#221936',
  white = '#fff4cf',
  cyan = '#56fff4',
  gold = '#ffbb35';
const sides = [-1, 1];
const tall = new Set(['truck', 'jeepney', 'bus', 'suv']);
const mirrorEntry = -0.15;
const gone = -0.24; // Below the edge of the picture.

/** A spinning coin above the road, so it is easy to tell from road paint. */
function bolt(x, y, size, race, still) {
  oval(x, y, 9 * size, 3 * size, '#19163088');
  const at = y - (17 + (still ? 0 : Math.sin(race.seconds * 5) * 2)) * size;
  const turn = still ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(race.seconds * 3));
  const point = (u, v) => [x + u * size * turn, at + v * size];
  glowing(x, at, 15 * size, 15 * size, cyan + '2e');
  glowing(x, at, 11 * size * turn, 11 * size, cyan, ink);
  glowing(x, at, 9 * size * turn, 9 * size, '#1967a4');
  poly(
    [
      point(1, -8),
      point(-5, 1),
      point(-1, 1),
      point(-3, 8),
      point(6, -2),
      point(1, -2),
      point(4, -8),
    ],
    '#ffef68',
  );
}

function coin(x, y, size, race, still) {
  const turn = still ? 1 : Math.abs(Math.cos(race.seconds * 4));
  const at = y - 9 * size;
  oval(x, y, 5 * size, 2 * size, '#19163088');
  glowing(x, at, Math.max(1, 6 * size * turn), 6 * size, '#ffc62f', ink);
  glowing(x, at, 3 * size * turn, 4 * size, '#fff1a8');
}

function portrait(race) {
  const x = 39 + Math.round(race.velocity * 0.45),
    y = race.air ? 21 : 24;
  rect(5, 5, 68, 37, ink);
  rect(7, 7, 64, 33, '#b8c1ec');
  rect(9, 9, 60, 29, '#3d4675');
  rect(9, 25, 60, 13, '#807ab2');
  for (const d of sides) {
    oval(x + d * 12, y - 8, 5, 5, d < 0 ? '#d5864d' : '#514355', ink);
    oval(x + d * 12, y - 8, 3, 3, '#ffa7a3');
  }
  oval(x, y + 2, 18, 13, white, ink);
  oval(x - 10, y, 7, 9, '#df9756');
  oval(x + 10, y, 7, 9, '#524355');
  oval(x, y + 7, 17, 6, white);
  for (const d of sides) {
    const u = x + d * 9;
    oval(x + 12 * d, y + 6, 4, 2, '#ff989b');
    if (race.over) {
      for (const a of sides)
        line([u - 3, y - 2 * a], [u + 2, y + 3 * a], ink, 2);
    } else if (race.boost) {
      line([u - 3, y + 2], [u, y - 1], ink, 2);
      line([u, y - 1], [u + 3, y + 2], ink, 2);
    } else {
      const blink =
        race.bump > 0.48 || (race.seconds % 3.4 > 3.29 && !race.air);
      oval(u, y + 1, 3, blink ? 0 : race.air ? 5 : 4, ink);
      if (!blink) rect(u - 1, y - 1, 2, 2, white);
      if (race.drift || Math.abs(race.velocity) > 1)
        line([u - 3 * d, y - 3], [u + 3 * d, y - 6], ink, 2);
    }
  }
  rect(x - 2, y + 4, 4, 2, '#ed7084');
  if (race.over || race.air || race.boost) {
    oval(x, y + 9, race.boost ? 5 : 3, 3, ink);
    rect(x - 2, y + 10, 4, 2, '#ff7789');
  } else {
    rect(x - 3, y + 8, 7, 2, ink);
    rect(x, y + 7, 1, 2, ink);
  }
}

// A reflected view keeps left-lane cars on the driver's left. The road
// shifts with Hammy, and the dashed lines travel away from the camera.
function rearview(race, light) {
  const area = district(race.distance - 0.5);
  const center = 174;
  const behind = bend(race.distance - 0.4) * 9;
  rect(169, 0, 10, 6, ink);
  rect(107, 5, 134, 37, ink);
  rect(109, 7, 130, 33, '#a69cbc');
  rect(111, 9, 126, 29, gradient(0, 9, 0, 20, light.sky));
  for (let i = 0; i < 18; i++) {
    const h =
      area === 'city'
        ? 2 + ((i * 13) % 6)
        : area === 'beach'
          ? 1
          : 2 + Math.sin(i) * 2;
    rect(111 + i * 7, 20 - h, 7, h, '#6a4a7a');
  }
  for (let j = 1; j <= 18; j++) {
    const lane = (27 * j) / 18;
    const x = center + behind * (1 - j / 18) - race.x * lane * 0.65;
    const z = (18 / j - 1) / 3;
    const stripe = Math.floor((race.distance - z) * 14) % 2 === 0;
    rect(111, 19 + j, 126, 1, verge(area, j));
    rect(x - lane * 1.6, 19 + j, lane * 3.2, 1, stripe ? '#ffce60' : ink);
    rect(x - lane * 1.5, 19 + j, lane * 3, 1, '#494460');
    if (stripe)
      for (const d of sides) rect(x + d * lane * 0.5, 19 + j, 1, 1, white);
  }
  if (light.night)
    rect(111, 19, 126, 19, 'rgba(10,14,53,' + light.night * 0.47 + ')');
  // Cars are appended at the horizon, so older, farther cars paint first.
  for (const car of race.cars) {
    if (car.z > mirrorEntry) continue;
    const scale = 1 / (1 + 3 * (mirrorEntry - car.z));
    const x =
      center + behind * (1 - scale) + (car.lane - race.x * 0.65) * 27 * scale;
    const y = 19 + 18 * scale;
    if (car.kind === 'pothole') {
      oval(x, y, 7 * scale, 2 * scale, ink);
      continue;
    }
    if (car.kind === 'barrier' || car.kind === 'post') {
      rect(x - 9 * scale, y - 7 * scale, 18 * scale, 5 * scale, '#ef4b4e');
      continue;
    }
    // In a mirror everyone shows their face.
    /** @type {Place} */
    const place = {
      x,
      y,
      s: 0.5 * scale,
      flat: false,
      yaw: Math.PI,
      night: light.night,
      blink: flashes(race),
      party: car.party,
      clip: [111, 9, 237, 38],
    };
    if (car.rival) drawRival(place, car.kind, car.rival, 0);
    else drawVehicle(place, car.kind, paint[car.paint]);
    const h = (tall.has(car.kind) ? 32 : 25) * place.s;
    if (!car.chasing) continue;
    // A siren, or the gold marker of whoever is catching up.
    const siren = flashes(race) ? '#ff3b4b' : '#3f7bff';
    rect(x - 2, y - h - 4, 4, 3, car.rival === 'Police' ? siren : gold);
  }
}
/** Which of two lamps is on. Each one flashes less than once a second. */
const flashes = (race) => race.seconds % 1.3 < 0.65;
/** Boards on the outside of a sharp bend that point the way. */
function arrows(race, view, z, way) {
  for (let i = 4; i >= 0; i--) {
    const { lane, y } = view.project(z - 0.5 + i * 0.25);
    if (z - 0.5 + i * 0.25 < 0) continue;
    const s = lane / 54;
    const x = 174 + offset(race, view, z - 0.5 + i * 0.25) - way * lane * 1.9;
    const top = y - (view.flat ? 24 : 46) * s;
    rect(x - s, top, 2 * s, y - top, ink);
    rect(x - 12 * s, top, 24 * s, 24 * s, gold);
    for (const u of [-7, 2])
      poly(
        [
          [x + way * u * s, top + 4 * s],
          [x + way * (u + 7) * s, top + 12 * s],
          [x + way * u * s, top + 20 * s],
        ],
        ink,
      );
  }
}
/** The banner over a checkpoint. */
function gate(race, view, { z, bend }) {
  if (bend) return arrows(race, view, z, bend);
  const { lane, y } = view.project(z);
  const x = 174 + offset(race, view, z);
  const top = y - (view.flat ? 0.5 : 1.28) * lane,
    high = Math.max(9, lane * 0.24);
  for (const d of sides) rect(x + d * lane * 1.62 - 1, top, 3, y - top, ink);
  rect(x - lane * 1.62, top, lane * 3.24, high, '#2f5fd0');
  rect(x - lane * 1.62, top + high, lane * 3.24, 1, white);
  if (lane > 15) write('CHECKPOINT', x, top + high / 2, 'rgb(255,244,207)');
}

let screen = createFramebuffer(348, 192);
/** How far Hammy's car turns to show its face, in radians. */
export const posed = 2.6;
/**
 * How a race is shown. None of it changes what happens in the race.
 * @typedef {object} RaceLook
 * @property {keyof typeof cameras} [camera]
 * @property {boolean} [still] for visitors who prefer less motion
 * @property {number} [rise] more rows of sky, for a screen with room for them
 * @property {number} [coat] the paint of Hammy's car, from `coats`
 * @property {number} [spin] how far his car has turned on show, in radians
 * @property {number} [impact] how far the crash has played out, from 0 to 1
 */
/** @param {RaceLook} [look] */
export function raceView(race, period, look) {
  const rise = Math.min(maxRise, look?.rise ?? 0);
  if (screen.height !== 192 + rise) screen = createFramebuffer(348, 192 + rise);
  screen.show(() => {
    setRise(rise);
    screen.lower(rise);
    paintRoad(race, period, { ...look, rise });
    // The instruments hang from the upper edge.
    screen.lower(0);
    instruments(race, period);
  });
}
/** The picture alone, drawn wherever pixel.js draws. */
export function paintRace(race, period, /** @type {RaceLook} */ look) {
  setRise(0);
  paintRoad(race, period, look);
  instruments(race, period);
}
/** Everything but what belongs to the dashboard. */
function paintRoad(
  race,
  period,
  /** @type {RaceLook} */ {
    camera = 'chase',
    still = false,
    impact = 0,
    rise = 0,
    coat = 0,
    spin = 0,
  } = {},
) {
  const weather = weatherAt(race);
  const light = lighting(period, race.seconds, weather.rain);
  setLight(light);
  setFog(0);
  const view = raise(cameras[camera], rise);
  const { flat, project } = view;
  road(race, view, light, weather, still, rise);
  const { night } = light;
  const start = project(0);
  const base = start.y;
  const x = 174 + offset(race, view, 0) + start.lane * (race.x + merge(race));
  const lift = height(race);
  const jolt =
    race.bump && !still ? Math.sin(race.bump * 55) * race.bump * 9 : 0;
  const knock =
    Math.max(
      race.shaken - race.rules.scrape.seconds,
      race.safe - race.rules.lives.safe,
    ) + 0.3;
  const rattle = knock > 0 && !still ? Math.sin(knock * 90) * knock * 12 : 0;
  const y = base - lift * 46 - Math.sin(impact * Math.PI) * 13;
  // The body moves on its springs: over the road, back under power and forward
  // when the car slows down.
  const ride = still || race.over ? 0 : 1;
  const bounce =
    ride *
    (Math.sin(race.distance * 43) * Math.min(1, race.pace) * 0.45 - jolt * 0.5);
  const pull = race.boost
    ? 1
    : Math.max(-1, Math.min(0.5, (cruise(race) - race.pace) * 3));
  const pitch = ride * (pull * 2.2 - (race.bump || knock > 0 ? 2 : 0));
  // He blinks while nothing can hit him.
  const unseen = race.safe && !still && race.safe % 0.4 > 0.26;
  const drawDriver = () => {
    if (unseen) return;
    const place = {
      x: x + rattle,
      y: base,
      s: start.lane / 54,
      flat,
      night,
      // After a crash he has spun around and faces the camera.
      yaw:
        spin +
        // The spin takes over from a drift that ended in the crash.
        race.slide * 0.44 * (1 - impact) +
        race.velocity * 0.022 +
        (nose(race, view, 0) * 0.5) / (long * (start.lane / 54)) +
        impact * (2 - impact) * posed,
      rolling: race.distance * 46,
      slip: race.over ? 0 : race.slide,
      roll: race.velocity * -0.016 - race.slide * 0.05,
      braking: race.bump > 0 || knock > 0 || race.over,
    };
    // Rubber stays on the road when he throws the car aside.
    const sliding = Math.abs(race.slide) > 0.3;
    if (
      !flat &&
      !still &&
      !race.air &&
      (sliding || Math.abs(race.velocity) > 3)
    )
      for (const d of sides) {
        const u = place.x + d * 24 - race.slide * 18,
          slip = race.velocity * 5 - race.slide * 8;
        face(
          [
            [u - 5, base],
            [u + 5, base],
            [u + 8 - slip, 192],
            [u - 2 - slip, 192],
          ],
          '#17142a66',
        );
      }
    shadow(place, 'sedan');
    const size = place.s * (1 + lift * 0.1);
    const pop = race.seconds - race.popped < 0.14 && race.popped >= 0;
    drawConvertible(
      { ...place, y, s: size },
      { ...race, still, coat, bounce, pitch, pop, tier: sparks(race) },
    );
  };
  let drawn = false;
  // Road damage stays beneath every vehicle, including after impact.
  const layer = (thing) =>
    thing.kind === 'pothole' ||
    (thing.drop && thing.drop !== 'cone' && !thing.flying)
      ? 0
      : 1;
  const objects = [...race.cars, ...race.items];
  for (const thing of objects.sort(
    (a, b) => layer(a) - layer(b) || b.z - a.z,
  )) {
    if (thing.z <= gone || thing.z > view.far) continue;
    if (layer(thing) && thing.z < 0 && !drawn && !race.air && !race.over) {
      drawDriver();
      drawn = true;
    }
    const p = project(thing.z);
    const { flying = 0 } = thing;
    const lane = thing.lane + ((thing.from ?? 0) - thing.lane) * flying;
    const u = 174 + offset(race, view, thing.z) + lane * p.lane;
    const s = p.lane / 54;
    const place = {
      x: u,
      y: p.y,
      s,
      flat,
      night,
      yaw: nose(race, view, thing.z) / (long * s),
      rolling: (race.distance + thing.z) * 46,
      // A rival brakes while cutting in.
      braking: thing.jam || (thing.rival && thing.target !== null),
      blink: still || flashes(race),
      party: thing.party,
    };
    setFog(fogAt(view, thing.z));
    if (thing.gate) gate(race, view, thing);
    else if (thing.kind === 'pothole') pothole(u, p.y, s);
    else if (thing.drop)
      // From a raised hand, over a small arc, to the road.
      drawLitter(place, thing.drop, flying * (26 + 50 * (1 - flying)));
    else if (thing.coin) coin(u, p.y, s, race, still);
    else if (thing.heart) {
      oval(u, p.y, 8 * s, 2.5 * s, '#19163088');
      glowing(u, p.y - 15 * s, 14 * s, 14 * s, '#ff4f6d33');
      heart(u, p.y - 15 * s, 1.5 * s, '#ff4f6d');
    } else if ('ramp' in thing)
      if (thing.ramp) drawRamp(place);
      else bolt(u, p.y, s * 0.85, race, still);
    else {
      if (thing.rival) drawRival(place, thing.kind, thing.rival, thing.drops);
      else drawVehicle(place, thing.kind, paint[thing.paint]);
      if (thing.rival && thing.z > 0) {
        const tip = p.y - (flat ? 66 : 54) * s;
        setFog(0);
        if (thing.z < 1.7) tag(thing.rival.toUpperCase(), u, tip - 12);
        poly(
          [
            [u - 6, tip - 6],
            [u + 6, tip - 6],
            [u, tip],
          ],
          gold,
          ink,
        );
        if (thing.target !== null && thing.z > 0.54) {
          const aim = 174 + offset(race, view, thing.z) + thing.target * p.lane;
          const half = (thing.end === 'straddle' ? 47 : 20) * s;
          rect(aim - half, p.y + 3 * s, 2 * half, 3, '#ff6374');
        }
      }
    }
    setFog(0);
  }
  if (!drawn) drawDriver();
  if (race.drift) heatBar(race, x, base);
  if (flat) gantry(race, view);
  const { news } = race;
  if (news?.points && race.seconds < news.at + 0.7) {
    // The award drops behind the car, where it hides nothing that matters.
    const at = still ? 1 : Math.min(1, (race.seconds - news.at) * 6);
    const { points, streak = 1 } = news;
    const text = '+' + points + (streak > 1 ? ' X' + streak : '');
    if (race.drift) {
      // The bar of a drift hangs there. The award goes beside it, toward the
      // outside of the bend, where it stays while the car changes lanes.
      const aside = barHalf + 6 + text.length * 4;
      tag(text, x - race.drift * aside, base + 12, 2);
    } else tag(text, Math.max(40, Math.min(308, x)), base + 10 + at * 8, 2);
  }
  if (race.over) {
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4;
      const u = x + Math.cos(angle) * (30 + impact * 18),
        v = y - 14 + Math.sin(angle) * (18 + impact * 12);
      if (i % 2) star(u, v, gold, 4);
      else oval(u, v, 3 + impact * 3, 3 + impact * 3, '#e6c5b7', ink);
    }
  }
  if (!still) particles(race, x, y, impact, view, light, weather, rise);
}
/** The mirror, the map, Hammy's face and what he has left. */
function instruments(race, period) {
  const light = lighting(period, race.seconds, weatherAt(race).rain);
  setFog(0);
  const asked = demand(race);
  if (asked) {
    // Below the multiplier, and as bright at night. It turns green once he is
    // slow enough.
    const { text, met } = asked;
    const color = met ? 'rgb(73,224,145)' : 'rgb(255,187,53)';
    rect(7, 98, 78, 19, color);
    rect(9, 100, 74, 15, ink);
    if (!met)
      poly(
        [
          [11, 104],
          [19, 104],
          [15, 111],
        ],
        color,
      );
    write(text, 53, 107, color, 2);
  }
  portrait(race);
  rearview(race, light);
  // Nobody drives in the demo on the TV.
  if (race.demo) return;
  for (let i = 0; i < race.rules.lives.start; i++)
    heart(14 + i * 15, 51, 1, i < race.lives ? '#ff4f6d' : '#5b5070');
  // One bolt for each charge in the tank, and what burns right now below them.
  const { tank, boost, streak: most } = race.rules;
  for (let i = 0; i < tank.most / tank.charge; i++) {
    const part = Math.max(0, Math.min(1, race.tank / tank.charge - i));
    glow(7 + i * 15, 59, 14, 9, ink);
    glow(8 + i * 15, 60, 12, 7, '#3b3560');
    glow(8 + i * 15, 60, 12 * part, 7, part < 1 ? '#2f8fae' : cyan);
    if (part === 1)
      for (const [u, v, w] of [
        [7, 61, 2],
        [5, 62, 3],
        [4, 63, 5],
        [6, 64, 3],
        [5, 65, 2],
      ])
        glow(7 + i * 15 + u - 1, v, w, 1, '#143a55');
  }
  const burning = Math.min(1, race.boost / boost.seconds);
  if (burning) glow(7, 69, 44 * burning, 2, white);
  // Time left to add another close pass.
  if (race.streak && !race.over) {
    glow(7, 121, 44, 12, ink);
    write('X' + race.streak, 18, 126, 'rgb(255,187,53)');
    glow(28, 124, 20, 5, '#3b3560');
    glow(28, 124, (20 * race.streakLeft) / most.seconds, 5, gold);
  }
  gps(race);
}
/** As bright at night as by day, because it matters. */
function heart(x, y, size, color) {
  const bar = (u, v, w, h, tint) =>
    glow(x + u * size, y + v * size, w * size, h * size, tint);
  for (const [half, from, high] of [
    [6, -4, 6],
    [5, 2, 2],
    [4, 3, 2],
    [3, 4, 2],
    [2, 5, 2],
  ])
    bar(-half, from, 2 * half, high, ink);
  for (const d of [-5, 1]) {
    bar(d, -5, 4, 2, ink);
    bar(d, -4, 4, 2, color);
  }
  for (const [half, from, high] of [
    [5, -3, 4],
    [4, 1, 1],
    [3, 2, 1],
    [2, 3, 1],
    [1, 4, 1],
  ])
    bar(-half, from, 2 * half, high, color);
  bar(-4, -3, 2, 2, '#ffffff99');
}
const barHalf = 27;
/** How hot the tires are, below the car. Each part has the color of its sparks. */
function heatBar(race, x, y) {
  const { heat: limits } = race.rules.drift;
  const wide = (2 * barHalf) / limits.length;
  for (let i = 0; i < limits.length; i++) {
    const from = limits[i - 1] ?? 0;
    const part = Math.min(1, (race.heat - from) / (limits[i] - from));
    const u = x - barHalf + i * wide;
    glow(u, y + 9, wide, 6, ink);
    glow(u + 1, y + 10, wide - 2, 4, '#3b3560');
    if (part > 0) glow(u + 1, y + 10, (wide - 2) * part, 4, heats[i]);
  }
  // The bend is over. It blinks until he lets go.
  if (race.late && race.late % 0.16 < 0.08)
    glow(x - barHalf, y + 9, 2 * barHalf, 6, white);
}
/** A word on a dark plate, as bright at night as by day. */
function tag(text, x, y, size = 1) {
  const wide = text.length * 4 * size;
  rect(x - wide / 2 - 2, y - 2 - 2 * size, wide + 3, 5 * size + 4, ink);
  write(text, x, y, 'rgb(255,187,53)', size);
}
function pothole(x, y, s) {
  oval(x, y, 15 * s, 7 * s, '#df994d', ink);
  oval(x, y, 13 * s, 6 * s, '#93847a');
  oval(x - s, y + s, 11 * s, 5 * s, '#1a1525');
  for (const d of sides) {
    line([x + d * 9 * s, y], [x + d * 17 * s, y - 5 * s], ink);
    rect(x + d * 6 * s, y - 5 * s, 3 * s, 2 * s, white);
  }
}
