import {
  clamp,
  flood,
  isCarFree,
  raceHour,
  ramp,
  repair,
  since,
  type Encounter,
  type Moment,
} from './calendar.ts';
import { between, chance, packed, tint, wrap } from './list.ts';
import { ayala, lampPosts } from './makati.ts';
import { drawDog } from './people.ts';
import {
  amber,
  beam,
  black,
  bunting,
  fresh,
  navy,
  neon,
  orange,
  red,
  steel,
  steps,
  white,
  wood,
  write,
  yellow,
  type Now,
} from './props.ts';
import { drawVehicle } from './vehicles.ts';

const soil = packed('#7a5a41');
const mud = packed('#5b4231');
const crack = packed('#2d3038');

function barrier({ list }: Now, x: number, z: number, along = false) {
  list.at(x, 0, z);
  const long = along ? 1 : 13;
  const deep = along ? 13 : 1;
  for (const y of [2.4, 5.4])
    list.box(0, y, 0, long, 1.5, deep, y > 3 ? orange : white);
  for (const end of [-5, 5])
    list.box(
      along ? 0 : end,
      0,
      along ? end : 0,
      along ? 3 : 1,
      7,
      along ? 1 : 3,
      white,
    );
}
function cone({ list }: Now, x: number, z: number) {
  list.at(x, 0, z);
  list.box(0, 0, 0, 3, 0.6, 3, black);
  list.box(0, 0.6, 0, 2, 1.8, 2, orange);
  list.box(0, 2.4, 0, 1.5, 1, 1.5, white);
  list.box(0, 3.4, 0, 1, 1.2, 1, orange);
}

/** The pothole, then the work that closes the lane for days */
export function drawRoadwork(now: Now, damage: number) {
  const { list, moment, seconds, dark, person } = now;
  const { plan, hour } = moment;
  const { hole, from, to } = repair;
  const z = ayala.lanes[3];
  const patch = { left: hole - 30, wide: 60, deep: 13 };
  list.at(0, 0, 0);
  if (plan.event !== 'roadwork') {
    // The new slab stays lighter than the old road.
    if (plan.patched)
      for (const side of [-1, 1])
        list.box(
          hole + side * 15.2,
          0,
          z,
          29.4,
          0.3,
          patch.deep,
          tint(fresh, 0.85),
        );
    return;
  }
  const working = plan.stage > 0 || hour >= 22;
  if (!working) {
    if (damage > 0)
      for (let i = 0; i < 26; i++) {
        const arm = i % 4;
        const reach = 3 + (i >> 2) * 2.6;
        const angle = arm * 1.6 + chance(i) * 0.9;
        list.box(
          hole + Math.cos(angle) * reach * 1.3,
          0,
          z + Math.sin(angle) * reach * 0.5,
          3.4,
          0.35,
          0.9,
          crack,
        );
      }
    if (damage > 1) {
      for (let i = 0; i < 7; i++) {
        const wide = 26 - Math.abs(i - 3) * 6;
        list.box(
          hole + (chance(i) - 0.5) * 3,
          0,
          z - 5 + i * 1.7,
          wide,
          0.45,
          1.8,
          i < 2 ? crack : mud,
        );
      }
      for (let i = 0; i < 16; i++)
        list.box(
          hole + (chance(i + 5) - 0.5) * 48,
          0,
          z + (chance(i + 25) - 0.5) * 14,
          2,
          1,
          1.6,
          i % 2 ? fresh : crack,
        );
    }
    return;
  }

  // Break the slab at night, dig all day, pour the next evening, then wait.
  const dug = plan.stage > 0 ? 1 : ramp(hour, 22.5, 28);
  const poured = plan.stage > 1 ? 1 : plan.stage ? ramp(hour, 19, 26) : 0;
  if (dug > 0) {
    list.box(
      patch.left + (patch.wide * dug) / 2,
      0,
      z,
      patch.wide * dug,
      0.4,
      patch.deep,
      mud,
    );
    for (let i = 0; i < 12 * dug; i++)
      list.box(
        patch.left + 3 + i * 4.8,
        0.2,
        z + (chance(i) - 0.5) * 9,
        4,
        0.5,
        2.4,
        soil,
      );
    if (plan.stage > 0 && hour > 14 && poured < 1)
      for (let i = 0; i < 12; i++)
        list.box(patch.left + 3 + i * 5, 0.5, z, 0.8, 0.7, patch.deep, orange);
    if (poured > 0)
      list.box(
        patch.left + (patch.wide * poured) / 2,
        0.6,
        z,
        patch.wide * poured,
        0.8,
        patch.deep,
        fresh,
      );
    if (poured < 1)
      for (let i = 0; i < 6; i++)
        list.box(
          276,
          0.8 + i * 1.6,
          -181,
          (22 - i * 3.6) * dug,
          1.7,
          (9 - i * 1.4) * dug,
          i % 2 ? soil : mud,
        );
  }

  const pouring = plan.stage === 1 && hour > 18.6 && hour < 26.4;
  if (poured < 1 && !pouring) {
    // The digger swings its arm between the hole and the pile.
    const swing = Math.sin(seconds * 0.8);
    const x = to - 16;
    list.at(x, 0, z);
    for (const side of [-4, 4]) list.box(0, 0, side, 16, 3.4, 3, black);
    list.box(1, 3.4, 0, 13, 5, 9, yellow);
    list.box(-1, 8.4, 1.6, 6, 6, 5, packed('#3a5266'));
    list.box(-1, 14, 1.6, 7, 1, 6, yellow);
    for (let i = 0; i < 6; i++)
      list.box(-6 - i * 2.4, 8 + i * 1.7 + swing, -2, 3.2, 2.4, 2, yellow);
    for (let i = 0; i < 6; i++)
      list.box(
        -20 - i * 0.9 + swing * i * 0.5,
        15 - i * 2.4 + swing,
        -2,
        2.2,
        2.8,
        1.8,
        yellow,
      );
    list.box(-25 + swing * 3, 1.5 + swing * 2, -2, 5, 3.4, 4, steel);
  }
  if (pouring) {
    drawVehicle(
      list,
      'mixer',
      5,
      { x: to - 14, z },
      { dark, braking: true, seconds },
    );
    list.at(0, 0, 0);
    for (let i = 0; i < 5; i++)
      list.box(to - 38 - i * 3, 6 - i * 1.1, z, 3.4, 1.2, 2.4, fresh);
  }

  // Cones and barriers mark the lane that is lost.
  for (let x = from; x <= to; x += 12) cone(now, x, -201);
  barrier(now, from - 3, z, true);
  barrier(now, to + 5, z, true);
  list.at(from + 26, 3, -190);
  list.box(0, 0, 0, 1.2, 9, 1.2, black);
  list.box(0, 8, 0, 25, 10, 1.2, black);
  list.box(0, 8.7, 0.4, 23, 8.6, 1.2, yellow);
  write(now, 'DPWH', from + 26, 19, -189, black, 1.3);
  list.at(0, 0, 0);
  for (const [i, x] of [from - 3, to + 5].entries())
    if (wrap(seconds * 1.4 + i * 0.5, 1) < 0.5) {
      list.box(x, 7, z, 1.8, 1.8, 1.8, amber, 1);
      list.light(x, 7, z, 11, amber, 0.5 + dark * 0.5);
    }
  if (dark > 0) {
    // A tower light keeps the night shift going.
    list.box(to + 12, 0, -184, 1.2, 30, 1.2, black);
    list.box(to + 12, 29, -184, 8, 3, 2, beam, dark);
    list.light(hole + 8, 0.5, z, 62, beam, dark * 0.7);
  }

  // Two people work and the others make sure that they do.
  if (plan.stage < 2 || hour < 9) {
    const lunch = hour > 12 && hour < 13;
    if (lunch)
      for (let i = 0; i < 3; i++)
        person(
          'builder',
          i + 9,
          { x: 296 + i * 9, y: 1, z: -183, heading: 3 },
          'sit',
        );
    else {
      for (let i = 0; i < 2; i++) {
        const down = Math.sin(seconds * 2.6 + i * 1.7);
        const x = 289 + i * 16;
        person('builder', i + 9, { x, z: -188, heading: 2 }, 'stand');
        list.at(x, 0, -188);
        list.box(1.6, 1.5 + down, -3.4, 0.7, 6, 0.7, wood);
        list.box(1.6, 0.6 + down, -4, 2.2, 1.6, 1.2, steel);
      }
      person('builder', 14, { x: 318, y: 1, z: -183, heading: 1 });
      person('builder', 17, { x: 326, y: 1, z: -183, heading: 1 });
      person('builder', 19, { x: 262, y: 1, z: -182, heading: 0 });
    }
  }
}

const stage = { x: 122, z: -108, long: 112 };

/** Stage crews build through the day, the show runs at night and it all goes. */
export function drawConcert(now: Now) {
  const { list, moment, seconds, dark, person } = now;
  if (moment.plan.event !== 'concert') return;
  const { hour } = moment;
  const built = hour < 24.4 ? ramp(hour, 7, 15.6) : 1 - ramp(hour, 24.4, 28.6);
  const show = clamp(Math.min(since(moment, 19) / 2, -since(moment, 23.7) / 2));
  const { x, z, long } = stage;
  const step = (from: number, to: number) =>
    clamp((built - from) / (to - from));
  list.at(x, 1, z);
  const deck = step(0.02, 0.16) * 6;
  if (deck > 0) {
    list.box(0, 0, 0, long, deck, 30, black);
    list.box(0, deck, 0, long, 0.6, 30, packed('#3a3d4a'));
    for (let i = 0; show > 0 && i < 18; i++)
      list.box(
        -51 + i * 6,
        deck - 2,
        15.2,
        3,
        1.2,
        0.6,
        neon[Math.floor(i + seconds * 6) % 4],
        show,
      );
  }
  // Towers rise first, then the roof meets in the middle.
  const rise = step(0.14, 0.38) * 46;
  for (const side of [-1, 1])
    for (const depth of [-13, 13]) {
      if (rise > 1) list.box(side * 53, 0, depth, 2.4, rise, 2.4, steel);
      for (let up = 4; up < rise; up += 7)
        list.box(side * 53, up, depth, 4, 1, 3.4, white);
    }
  const roof = step(0.38, 0.54) * 54;
  if (roof > 1)
    for (const side of [-1, 1]) {
      list.box(side * (54 - roof / 2), 45, -6, roof, 2, 16, tint(steel, 0.8));
      list.box(side * (54 - roof / 2), 42, 3, roof, 3, 1.6, steel);
    }
  // LED wall, one panel at a time
  const panels = step(0.52, 0.8) * 24;
  const columns = 24;
  const rows = 10;
  if (show > 0) {
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const wave =
          Math.sin(column * 0.36 + seconds * 2) +
          Math.sin(row * 0.6 - seconds * 1.4) +
          Math.sin((column - 12) * (row - 5) * 0.09 + seconds);
        const bars =
          row < 1 + Math.abs(Math.sin((column >> 1) * 1.7 + seconds * 5)) * 7;
        const hue = neon[Math.floor(wave * 1.3 + seconds * 0.4 + 9) % 4];
        list.box(
          -40 + column * 3.5,
          10 + row * 3,
          -12,
          3.5,
          3,
          1,
          bars ? between(hue, beam, 0.35) : tint(hue, 0.6),
          show,
        );
      }
    list.light(0, 6, 18, 84, neon[Math.floor(seconds / 3) % 4], show * 0.55);
  } else
    for (let panel = 0; panel < panels; panel++)
      list.box(
        -35 + (panel % 6) * 14,
        10 + Math.floor(panel / 6) * 7.5,
        -12,
        13.6,
        7.1,
        1,
        packed('#2b2e3b'),
      );
  if (panels >= 24 && hour > 15.8 && hour < 24 && !show)
    write(now, 'LIVE', x, 36, z - 11, beam, 3, 0.8);
  list.at(x, 1, z);
  const speakers = Math.round(step(0.76, 0.96) * 5);
  for (let i = 0; i < speakers; i++)
    for (const side of [-60, 60]) {
      list.box(side, 12 + i * 5.4, 10, 9, 4.8, 7, black);
      list.box(side, 13 + i * 5.4, 13.6, 5, 2.6, 0.6, packed('#565d6b'));
    }

  // Moving lights
  if (built > 0.6)
    for (let i = 0; i < 8; i++) {
      const at = -42 + i * 12;
      list.box(at, 40, 4, 3, 2.4, 3, black);
      if (show <= 0) continue;
      const color = neon[(i + Math.floor(seconds / 4)) % 4];
      const lean = Math.sin(seconds * 0.9 + i * 0.8) * 0.7;
      list.box(at, 39, 5, 2.4, 1.4, 2.4, color, 1);
      for (let reach = 1; reach < 15; reach++)
        list.box(
          at + Math.sin(lean) * reach * 6,
          46 + Math.cos(lean) * reach * 6,
          4,
          1.4,
          1.6,
          1.4,
          color,
          show * dark * (1 - reach / 16),
        );
      list.light(
        at + Math.sin(lean + 2) * 26,
        1,
        40 + Math.cos(seconds * 0.7 + i) * 22,
        15,
        color,
        show * 0.7,
      );
    }

  // The band
  if (show > 0 || (hour > 16 && hour < 17.6)) {
    const floor = 8;
    person(
      'artist',
      33,
      { x: x + 6, y: floor, z: z - 6, heading: 3 },
      'cheer',
      seconds * 2.4,
    );
    list.at(x + 6, floor, z);
    for (const side of [-4, 0, 4])
      list.box(side, 0, 0, 3.6, 3.6, 3.6, side ? red : white, show * 0.3);
    for (const side of [-7, 7])
      list.box(side, 6, -1, 3.6, 0.6, 3.6, yellow, show * 0.4);
    for (const [i, side] of [-30, -10, 30].entries()) {
      const hop = Math.max(0, Math.sin(seconds * 6 + i * 2)) * 1.4;
      person(
        'artist',
        21 + i * 5,
        { x: x + side, y: floor + hop, z: z + 6, heading: 3 },
        i === 1 ? 'cheer' : 'stand',
        seconds,
      );
      list.at(x + side, floor, z + 8);
      if (i === 1) list.box(2, 0, 1, 0.6, 8, 0.6, steel);
      else {
        list.box(0, 4 + hop, 1, 5, 2.6, 1, i ? yellow : red, show * 0.3);
        list.box(4.4, 5.6 + hop, 1, 5, 0.8, 0.8, wood);
      }
    }
  }

  // Crews carry pieces from the road cases to the stage.
  if (hour < 24.4 ? hour > 6.8 && hour < 16.4 : hour < 28.8) {
    list.at(x + 84, 1, z + 20);
    for (let i = 0; i < 6; i++)
      list.box(
        (i % 3) * 8,
        0,
        (i >> 1) * 5,
        7,
        6 - (i % 2),
        4.4,
        i % 2 ? black : packed('#3f4454'),
      );
    for (let i = 0; i < 8; i++) {
      const trip = wrap(seconds * 0.075 + i / 8, 1);
      const back = trip > 0.5;
      const share = back ? 2 - trip * 2 : trip * 2;
      const at = { x: x + 82 - share * 74, y: 1, z: z + 22 + (i % 4) * 4 };
      person(
        'builder',
        i + 9,
        { ...at, heading: back ? 0 : 1 },
        'walk',
        steps(seconds, i),
      );
      if (back) continue;
      list.at(at.x, 1, at.z);
      list.box(0, 8.4, 0, 14, 1.6, 2, steel);
    }
    for (const side of [-1, 1])
      if (rise > 10)
        person('builder', 12 + side, {
          x: x + side * 53,
          y: rise - 3,
          z: z + 15.4,
          heading: 2,
        });
  }

  // The crowd fills the lawn after the doors open at 17:00.
  const crowd = Math.min(ramp(hour, 17, 19.2), 1 - ramp(hour, 23.8, 25));
  if (crowd > 0)
    for (let id = 0; id < 150; id++) {
      if (chance(id + 7) > crowd) continue;
      const row = Math.floor(id / 25);
      const beat = seconds * (show > 0 ? 0.9 : 0.2) + chance(id + 3);
      const up = show > 0 && chance(id + 9) > 0.35;
      const hop =
        show > 0 ? Math.max(0, Math.sin(beat * Math.PI * 2)) * 1.6 : 0;
      const at = {
        x: x - 64 + (id % 25) * 5.4 + chance(id) * 3,
        y: 1 + hop,
        z: z + 28 + row * 8 + chance(id + 2) * 4,
        heading: 2 as const,
      };
      person(
        (['casual', 'student', 'office'] as const)[id % 3],
        id + 100,
        at,
        up ? 'cheer' : 'stand',
        beat,
      );
      if (show > 0 && chance(id + 5) > 0.55) {
        const color = neon[id % 4];
        list.at(at.x + Math.sin(seconds * 2.5 + id) * 1.2, 11 + hop, at.z);
        list.box(2.4, 2, 0, 0.9, 4, 0.9, between(color, beam, 0.4), 1);
      }
    }

  // Fireworks close the show.
  const finale = since(moment, 22.5);
  list.at(0, 0, 0);
  if (finale > 0 && finale < 9)
    for (let i = 0; i < 9; i++) {
      const age = (finale - i * 0.85) / 1.5;
      if (age < 0 || age > 1) continue;
      const fx = 150 + chance(i + 3) * 260;
      const fy = 120 + chance(i + 13) * 46;
      const color = neon[i % 4];
      for (let spark = 0; spark < 40; spark++) {
        const angle = (spark / 40) * Math.PI * 2;
        const reach = (spark % 2 ? 34 : 20) * (1 - (1 - age) ** 2);
        list.box(
          fx + Math.cos(angle) * reach,
          fy + Math.sin(angle) * reach - age * age * 16,
          -210,
          1.8,
          1.8,
          1.8,
          between(color, beam, 0.3),
          1 - age * 0.6,
        );
      }
      list.light(fx, fy, -210, 40 * (1 - age), color, 0.5 * (1 - age));
    }
}

const gate = { x: 300, z: -199 };

/** The arch and barriers go up in the afternoon. The gun goes off at midnight. */
export function drawMarathon(now: Now) {
  const { list, moment, seconds, dark, person } = now;
  const time = raceHour(moment);
  if (time === undefined || time < 12.4 || time > 31.9) return;
  const built = time < 31 ? ramp(time, 12.6, 17.4) : 1 - ramp(time, 31, 31.9);
  const live = time > 23.7 && time < 31;
  list.at(0, 0, 0);

  // Barriers along the sidewalk, set down from left to right
  for (let i = 0; i < 26; i++) {
    if (i / 26 > built) continue;
    const x = 30 + i * 16;
    list.box(x, 1, -184, 15, 0.9, 0.8, steel);
    list.box(x, 5.6, -184, 15, 0.9, 0.8, steel);
    for (let rail = -7; rail <= 7; rail += 3.5)
      list.box(x + rail, 1, -184, 0.7, 5, 0.7, steel);
  }
  if (built > 0.5)
    for (let i = 0; i < 26; i++)
      list.box(
        gate.x + (i % 2) * 2,
        0,
        -211 + (i >> 1) * 1.9,
        2,
        0.4,
        1.9,
        (i + (i >> 1)) % 2 ? black : white,
      );

  // An inflatable arch across the road
  const tall = clamp((built - 0.35) / 0.4) * 27;
  if (tall > 1)
    for (const z of [-214, -186])
      for (let i = 0; i < 3; i++)
        list.box(
          gate.x,
          (tall / 3) * i,
          z,
          7,
          tall / 3,
          6,
          i % 2 ? yellow : orange,
        );
  if (built > 0.78) {
    list.box(gate.x, 26, -200, 7, 10, 34, orange);
    // The viewer reads a sign on the near leg.
    list.box(gate.x, 26, -182.4, 46, 11, 2, navy);
    list.box(gate.x, 37, -182.4, 46, 1, 2, orange);
    write(
      now,
      time > 26.5 ? 'FINISH' : 'START',
      gate.x,
      35,
      -181,
      white,
      1.5,
      0.5,
    );
    list.at(0, 0, 0);
    list.box(gate.x - 44, 1, -182, 1, 14, 1, black);
    list.box(gate.x - 44, 13, -182, 18, 9, 1.4, red);
    write(now, '42K', gate.x - 44, 20.6, -181, white, 1.2, 0.5);
    list.at(0, 0, 0);
  }
  if (dark > 0 && built > 0.9)
    list.light(gate.x, 0.6, -200, 74, beam, dark * 0.75);

  if (time < 18.5)
    for (let i = 0; i < 6; i++) {
      const x = 40 + built * 380 - i * 14 + Math.sin(seconds * 0.6 + i) * 9;
      person(
        'builder',
        i + 9,
        { x, y: 1, z: -180 + (i % 2) * 3 },
        'walk',
        steps(seconds, i),
      );
      list.at(x, 1, -180);
      if (i < 3) list.box(6, 4, 0, 7, 1, 1, steel);
    }

  // Runners gather behind the line, then leave with the gun.
  const waiting = ramp(time, 21.4, 23.4);
  const gone = time < 24 ? 0 : since(moment, 24);
  if (waiting > 0 && time < 29)
    for (let i = 0; i < 130; i++) {
      if (chance(i + 11) > waiting) continue;
      const row = i % 5;
      const speed = 21 + chance(i + 70) * 14;
      const x =
        gate.x -
        10 -
        Math.floor(i / 5) * 6 -
        row * 1.4 -
        chance(i) * 3 +
        gone * speed;
      if (x > 900) continue;
      person(
        'runner',
        i + 200,
        { x, z: -210 + row * 5 },
        gone ? 'run' : 'stand',
        steps(seconds, i, gone ? 2.8 : 0.4),
      );
    }
  list.at(0, 0, 0);
  if (gone > 0 && gone < 6)
    for (let i = 0; i < 130; i++) {
      const fall = 58 - gone * (6 + chance(i) * 9);
      if (fall > 0)
        list.box(
          gate.x + (chance(i + 40) - 0.5) * 130 + Math.sin(gone * 3 + i) * 4,
          fall,
          -212 + chance(i + 80) * 34,
          1.6,
          1.2,
          1.2,
          bunting[i % 5],
          0.4,
        );
    }

  // Friends cheer, and volunteers hand out water.
  if (live) {
    for (let i = 0; i < 16; i++) {
      const x = 150 + i * 15 + chance(i + 4) * 8;
      person(
        i % 3 ? 'casual' : 'student',
        i + 300,
        { x, y: 1, z: -181, heading: 2 },
        'cheer',
        steps(seconds, i, 0.8),
      );
      if (i % 4 === 1) {
        list.at(x, 1, -181);
        list.box(0, 14, 0, 9, 6, 0.8, bunting[i % 5]);
        list.box(0, 16.4, 0.6, 6, 1, 0.6, white);
      }
    }
    list.at(420, 1, -183);
    list.box(0, 0, 0, 30, 5, 5, white);
    list.box(0, 5, 0, 31, 0.8, 6, navy);
    for (let i = 0; i < 9; i++)
      list.box(-12 + i * 3, 5.8, 0, 1.4, 1.8, 1.4, packed('#bfe6f5'));
    for (const x of [412, 426])
      person('nurse', x, { x, y: 1, z: -178, heading: 2 });
  }
}

/** A string of small flags between two poles */
function flags(
  now: Now,
  x0: number,
  x1: number,
  y: number,
  z: number,
  id: number,
) {
  const { list, seconds } = now;
  const count = Math.floor((x1 - x0) / 7);
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const top = y - Math.sin(share * Math.PI) * 6;
    const x = x0 + (x1 - x0) * share;
    list.box(x, top, z, 7, 0.4, 0.4, white);
    list.box(
      x,
      top - 3.4 + Math.sin(seconds * 3 + i) * 0.3,
      z,
      3.6,
      3.4,
      0.5,
      bunting[(i + id) % 5],
    );
  }
}

/** Flags all day, and a parade on the avenue in the afternoon */
export function drawFiesta(now: Now) {
  const { list, moment, seconds, dark, person } = now;
  if (moment.plan.event !== 'fiesta') return;
  list.at(0, 0, 0);
  for (let i = 0; i + 1 < lampPosts.length; i++) {
    if (lampPosts[i] > 430) break;
    flags(now, lampPosts[i], lampPosts[i + 1], 22, -182, i);
    flags(now, lampPosts[i], lampPosts[i + 1], 22, -256, i + 2);
  }

  const at = since(moment, 15);
  if (at < 0 || at > 60) return;
  const head = -40 + at * 18;
  const seen = (x: number) => x > -200 && x < 880;
  const phase = (id: number) => steps(seconds, id, 1.8);

  // The banner leads.
  for (const side of [-206, -190]) {
    if (seen(head))
      person('dancer', 3 - side, { x: head, z: side }, 'walk', phase(side));
  }
  list.at(0, 0, 0);
  if (seen(head)) {
    list.box(head - 20, 4, -187, 40, 10, 1, white);
    for (const y of [4, 13]) list.box(head - 20, y, -186.6, 40, 1, 1, red);
    write(now, 'FIESTA', head - 20, 12.4, -186, navy, 1.4);
  }

  // A marching band with drums and horns
  for (let i = 0; i < 18; i++) {
    const x = head - 52 - Math.floor(i / 3) * 12;
    if (!seen(x)) continue;
    const z = -208 + (i % 3) * 8;
    person('band', i, { x, z }, 'walk', phase(0));
    list.at(x, 0, z);
    if (i % 6 < 3) list.box(3, 4, 0, 3, 3.4, 4.4, white);
    else {
      list.box(3.4, 7.6, 0, 4, 1, 1, yellow);
      list.box(5.6, 7.2, 0, 1, 2, 2.4, yellow);
    }
  }

  // Giants of papier-mâché, carried by the people under them
  for (let i = 0; i < 4; i++) {
    const x = head - 146 - i * 24;
    if (!seen(x)) continue;
    const lean = Math.sin(seconds * 2.2 + i) * 1.4;
    const gown = bunting[(i * 2) % 5];
    const woman = i % 2;
    list.at(x, 0, -200);
    for (let layer = 0; layer < 5; layer++)
      list.box(
        0,
        2 + layer * 4.2,
        0,
        15 - layer * 2,
        4.2,
        13 - layer * 1.8,
        layer % 2 ? tint(gown, 0.85) : gown,
      );
    for (const side of [-1, 1])
      list.box(
        0,
        15 + Math.sin(seconds * 3 + i) * side * 2,
        side * 6.4,
        3,
        3,
        5,
        gown,
      );
    list.box(lean, 23, 0, 8.5, 8.5, 8.5, packed('#d99a6c'));
    list.box(lean - 0.6, 29.6, 0, 9.4, 3, 9.4, packed('#2b2024'));
    if (woman) list.box(lean - 4, 22, 0, 2.4, 9, 9.4, packed('#2b2024'));
    else list.box(lean, 31, 0, 15, 1.2, 15, yellow);
    for (const side of [-2, 2]) {
      list.box(lean + 4.3, 27, side, 0.6, 1.6, 1.4, black);
      list.box(lean + side, 27, 4.3, 1.4, 1.6, 0.6, black);
    }
    list.box(lean, 24.6, 4.3, 4, 0.9, 0.6, red);
  }

  // Dancers turn with their arms up.
  for (let i = 0; i < 21; i++) {
    const x = head - 250 - Math.floor(i / 3) * 12;
    if (!seen(x)) continue;
    const z = -208 + (i % 3) * 8;
    const turn = ([0, 3, 1, 2] as const)[
      Math.floor(seconds * 0.8 + (i >> 2)) % 4
    ];
    person('dancer', i + 20, { x, z, heading: turn }, 'cheer', phase(i));
    list.at(x, 0, z);
    for (const side of [-3, 3])
      list.box(side, 12, 0, 2.6, 2.6, 1, bunting[(i + 1) % 5]);
  }

  // The queen's float, covered in flowers
  const float = head - 370;
  if (seen(float)) {
    list.at(float, 0, -200);
    list.box(0, 1.4, 0, 48, 7, 15, packed('#ff8fb8'));
    for (const end of [-16, 16]) list.box(end, 0, 0, 4, 3, 15.4, black);
    for (let i = 0; i < 70; i++)
      list.box(
        (chance(i) - 0.5) * 47,
        2 + chance(i + 90) * 6,
        7.7,
        1.8,
        1.6,
        0.8,
        bunting[i % 5],
      );
    for (let i = 0; i <= 14; i++) {
      const angle = (i / 14) * Math.PI;
      list.box(
        -Math.cos(angle) * 11,
        8 + Math.sin(angle) * 20,
        -2,
        3,
        3,
        3,
        bunting[i % 5],
        dark * 0.4,
      );
    }
    person(
      'dancer',
      2,
      { x: float, y: 8.4, z: -199, heading: 3 },
      'cheer',
      seconds * 0.7,
    );
    list.at(float, 0, -199);
    list.box(0, 20, 0, 3.6, 1.6, 3.6, yellow, 0.3);
    list.light(0, 8, 6, 34, beam, dark * 0.7);
  }
}

/** The avenue belongs to people for one morning. */
export function drawCarFree(now: Now) {
  const { list, moment, seconds, person } = now;
  const { plan, hour } = moment;
  if (plan.event !== 'carfree' || hour > 10.4) return;
  const open = isCarFree(moment);
  if (!open && hour < 5.4) return;
  for (const z of [-243, -230, -208, -194]) {
    barrier(now, 24, z, true);
    barrier(now, 438, z, true);
  }
  list.at(0, 0, 0);
  // Stretching together on one side of the road
  if (hour > 6 && hour < 9.6)
    for (let i = 0; i < 24; i++) {
      const x = 292 + (i % 8) * 9;
      const z = -248 + Math.floor(i / 8) * 7;
      person(
        i % 5 ? 'jogger' : 'elder',
        i + 700,
        { x, z, heading: 0 },
        'cheer',
        seconds * 0.35,
      );
    }
  if (hour > 6 && hour < 9.8) {
    person(
      'jogger',
      799,
      { x: 372, z: -240, heading: 1 },
      'cheer',
      seconds * 0.35,
    );
    // Chalk drawings
    list.at(0, 0, 0);
    for (let i = 0; i < 18; i++)
      list.box(
        108 + (i % 6) * 5,
        0,
        -209 + Math.floor(i / 6) * 4,
        3.4,
        0.3,
        2.4,
        bunting[(i * 2) % 5],
      );
    for (let i = 0; i < 4; i++)
      person(
        'child',
        720 + i,
        {
          x: 104 + i * 11,
          z: -200 - (i % 2) * 5,
          heading: ((i * 2) % 4) as 0 | 2,
        },
        'sit',
      );
  }
}

/** Brown water covers the avenue. It goes over the wheels, under the people. */
export function drawFlood({ list, moment, seconds }: Now) {
  const depth = flood(moment);
  if (!depth) return;
  list.at(0, 0, 0);
  const water = packed('#7d8783');
  const wide = 66 * Math.min(1, depth * 1.6);
  const level = 0.4 + depth * 2;
  list.box(86, level - 0.6, ayala.near - wide / 2, 732, 0.6, wide, water);
  for (let i = 0; i < 90; i++) {
    const x = wrap(chance(i) * 732 + seconds * 5, 732) - 280;
    const z = ayala.near - chance(i + 50) * wide;
    if (Math.sin(seconds * 2 + i) > -0.2)
      list.box(x, level, z, 7 + chance(i + 9) * 8, 0.2, 0.9, packed('#b9c4c4'));
  }
}

/** Streaks and splashes. The drops are drawn close to the ground they hit. */
export function drawRain({ list, rain, seconds }: Now) {
  if (!rain) return;
  list.at(0, 0, 0);
  const color = packed('#b6c6d4');
  for (let i = 0; i < 620 * rain; i++) {
    const speed = 170 + chance(i) * 90;
    const y = 170 - wrap(chance(i + 500) * 190 + seconds * speed, 190);
    const x = chance(i + 900) * 760 - 40 - (170 - y) * 0.15;
    const z = 40 - chance(i + 300) * 430;
    if (y > 0) list.box(x, y, z, 0.7, 7 + chance(i + 40) * 5, 0.7, color, 0.15);
  }
  for (let i = 0; i < 220 * rain; i++) {
    const beat = Math.floor(seconds * 5 + chance(i) * 9);
    const x = chance(i * 3 + beat) * 700 - 20;
    const z = 30 - chance(i * 5 + beat) * 290;
    list.box(x, 2, z, 2.2, 0.6, 1, color, 0.2);
  }
}

/** Star lanterns, lights in the trees and carolers */
export function drawChristmas(now: Now) {
  const { list, moment, seconds, dark, festive, person } = now;
  if (!festive) return;
  list.at(0, 0, 0);
  const bulbs = [red, amber, neon[1], packed('#7be07b')];
  for (let i = 0; i < 22; i++) {
    const x = -270 + i * 27 + chance(-270 + i * 27) * 6;
    if (x > 354 || x < -40) continue;
    for (let bulb = 0; bulb < 9; bulb++) {
      if (Math.sin(seconds * 2 + bulb * 2 + i) < -0.3) continue;
      const angle = bulb * 0.7;
      list.box(
        x + Math.cos(angle) * 8,
        9 + chance(i * 9 + bulb) * 11,
        -158 + Math.abs(Math.sin(angle)) * 8,
        1.2,
        1.2,
        1.2,
        bulbs[(bulb + i) % 4],
        0.4 + dark * 0.6,
      );
    }
    list.light(x, 11, -152, 13, bulbs[i % 4], dark * 0.35);
  }
  // A parol hangs from every lamp post, with five points and two tails.
  lampPosts.forEach((x, i) => {
    const color = [red, amber, packed('#4fd07a'), neon[0], neon[1]][i % 5];
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 2.4 + i);
    const glow = 0.35 + dark * 0.65;
    const heart = between(color, beam, 0.35 + pulse * dark * 0.6);
    const y = 15;
    const z = -181;
    for (let point = 0; point < 5; point++) {
      const angle = Math.PI / 2 + (point * Math.PI * 2) / 5;
      for (let reach = 1; reach < 4; reach++) {
        const size = 4.2 - reach;
        list.box(
          x + Math.cos(angle) * reach * 1.9,
          y + Math.sin(angle) * reach * 1.9 - size / 2,
          z,
          size,
          size,
          1.4,
          color,
          glow,
        );
      }
    }
    list.box(x, y - 1.8, z + 0.5, 3.6, 3.6, 1.6, heart, glow);
    for (const side of [-3, 3])
      for (let tail = 0; tail < 3; tail++)
        list.box(
          x + side + Math.sin(seconds * 3 + tail + i) * 0.4,
          y - 7.6 - tail * 1.6,
          z,
          1.2,
          1.5,
          1,
          tail % 2 ? color : heart,
          glow,
        );
    list.light(x, y, z, 19, color, dark * (0.45 + pulse * 0.3));
  });

  // A tall tree on the plaza, with a star that everyone can see from upstairs
  list.at(386, 0.4, -148);
  list.box(0, 0, 0, 12, 4, 12, red);
  for (let layer = 0; layer < 9; layer++) {
    const size = 22 - layer * 2.4;
    list.box(
      0,
      4 + layer * 4,
      0,
      size,
      4,
      size,
      layer % 2 ? packed('#2f7f4c') : packed('#27693f'),
    );
    for (let i = 0; i < 5; i++) {
      const on = Math.sin(seconds * 2.6 + i * 1.7 + layer) > -0.2;
      const at = ((i + 0.5) / 5 - 0.5) * size;
      list.box(
        at,
        5 + layer * 4,
        size / 2,
        1.5,
        1.5,
        1,
        bulbs[(i + layer) % 4],
        on ? 0.5 + dark * 0.5 : 0.1,
      );
      list.box(
        size / 2,
        5 + layer * 4,
        at,
        1,
        1.5,
        1.5,
        bulbs[(i + layer + 1) % 4],
        on ? 0.5 + dark * 0.5 : 0.1,
      );
    }
  }
  list.box(0, 40, 0, 2, 7, 2, yellow, 0.4 + dark * 0.6);
  list.box(0, 42.4, 0, 6.5, 2, 2, yellow, 0.4 + dark * 0.6);
  list.light(0, 42, 0, 20, amber, dark * 0.6);
  list.light(0, 0.4, 10, 34, amber, dark * 0.5);

  // Children carol after dark with a tambourine and a tin drum.
  const { hour } = moment;
  if (hour < 18.6 || hour > 23) return;
  for (let i = 0; i < 5; i++) {
    const x = 224 + i * 7;
    person('child', i + 400, {
      x,
      y: 1 + Math.max(0, Math.sin(seconds * 4 + i)) * 0.6,
      z: -171,
      heading: 3,
    });
    list.at(x, 1, -168.4);
    list.box(0, 3.4, 0, 2.6, 2, 1.6, i % 2 ? yellow : steel);
  }
  list.at(0, 0, 0);
  for (let note = 0; note < 3; note++) {
    const age = wrap(seconds * 0.4 + note / 3, 1);
    const x = 230 + note * 9 + Math.sin(age * 6 + note) * 3;
    list.box(x, 13 + age * 16, -168, 0.8, 4, 0.8, beam, 1 - age * 0.5);
    list.box(x - 0.9, 13 + age * 16, -168, 2, 1.4, 0.8, beam, 1 - age * 0.5);
  }
}

const running = (moment: Moment, kind: Encounter, long: number) => {
  for (const encounter of moment.plan.encounters) {
    if (encounter.kind !== kind) continue;
    const age = since(moment, encounter.at);
    if (age > 0 && age < long) return age;
  }
};

/** The guard leaves the usual round to chase a stray dog. */
export const chase = (moment: Moment) => running(moment, 'dog', 17);

/** Small surprises for whoever happens to be looking */
export function drawEncounters(now: Now) {
  const { list, moment, seconds, person } = now;
  const dog = chase(moment);
  if (dog !== undefined) {
    const x = -20 + dog * 33;
    const z = -30 + Math.sin(dog * 0.9) * 12;
    drawDog(list, { x, y: 1, z }, 3, seconds * 3.4);
    person(
      'guard',
      2,
      { x: x - 26 - dog * 0.8, y: 1, z: z + 3 },
      'run',
      seconds * 2.8,
    );
  }

  const lost = running(moment, 'balloon', 15);
  if (lost !== undefined) {
    person(
      'child',
      611,
      { x: 206, y: 1, z: -52, heading: 0 },
      'cheer',
      seconds * 0.4,
    );
    person('casual', 612, { x: 199, y: 1, z: -50, heading: 0 });
    const rise = Math.max(0, lost - 2.5);
    list.at(210 + Math.sin(lost * 1.3) * 3 + rise * 5, 16 + rise * 15, -52);
    list.box(0, 0, 0, 4, 6, 4, red, 0.15);
    list.box(0, 1, 0, 5.4, 4, 5.4, red, 0.15);
    list.box(0, -6, 0, 0.4, 6, 0.4, white);
  }

  const selfie = running(moment, 'selfie', 14);
  if (selfie !== undefined) {
    for (let i = 0; i < 4; i++)
      person(
        i % 2 ? 'casual' : 'student',
        i + 620,
        { x: 142 + i * 4.6, y: 1, z: -118 + (i % 2) * 2, heading: 3 },
        i === 3 ? 'cheer' : 'stand',
      );
    list.at(157, 1, -114);
    list.box(0, 13, 0, 2, 3.2, 0.8, black);
    // A phone flash, no larger than the phone needs
    if (wrap(selfie, 3.5) > 3.3) list.light(0, 13, 1, 8, beam, 0.7);
  }
}
