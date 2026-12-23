import {
  clamp,
  flood,
  paradeAt,
  paradeSeconds,
  raceHour,
  ramp,
  repair,
  since,
  type Encounter,
  type Moment,
} from './calendar.ts';
import type { Prop } from './crowd.ts';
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
import { workSpot } from './life.ts';
import { drawDigger, drawVehicle } from './vehicles.ts';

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
  list.tube(0, 0.6, 0, 2.5, 1.8, 2.5, orange, 'y', 0.72);
  list.tube(0, 2.4, 0, 1.8, 1.1, 1.8, white, 'y', 0.75);
  list.tube(0, 3.5, 0, 1.35, 1.5, 1.35, orange, 'y', 0.3);
}

/** The pothole, then the work that closes the lane for days */
export function drawRoadwork(now: Now) {
  const { list, moment, seconds, dark, person, road } = now;
  const { damage } = road;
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
  if (!working || (!plan.stage && hour < 24.6)) {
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
    if (!working) return;
  }

  // Break the slab at night, dig all day, pour the next evening, then wait.
  const dug = plan.stage > 0 ? 1 : ramp(hour, 24.6, 28.8);
  const poured = plan.stage > 1 ? 1 : plan.stage ? ramp(hour, 19, 26) : 0;
  // The crew sets out the barriers when it comes and collects them at the end.
  const fence =
    plan.stage > 1
      ? 1 - ramp(hour, 26, 28.6)
      : plan.stage
        ? 1
        : ramp(hour, 22, 24.4);
  const cones = Math.round(fence * ((to - from) / 12 + 1));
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
        plan.stage > 1 ? 0.3 : 0.8,
        patch.deep,
        // It dries from dark to light over a day.
        between(
          fresh,
          tint(fresh, 0.85),
          plan.stage > 1 ? ramp(hour, 5, 28) : 0,
        ),
      );
    if (poured < 1) {
      // The soil lies in two heaps by the curb.
      list.slope(276, 0.8, -181, 23 * dug, 7 * dug, 9 * dug, soil, 0.3, 0.2);
      list.slope(268, 0.8, -180.4, 12 * dug, 4 * dug, 8 * dug, mud, 0.3, 0.2);
    }
  }

  if (road.parked === 'digger')
    drawDigger(list, workSpot, z, Math.sin(seconds * 0.8));
  if (road.parked === 'mixer') {
    drawVehicle(
      list,
      'mixer',
      5,
      { x: workSpot, z },
      { dark, braking: true, seconds },
    );
    list.at(0, 0, 0);
    if (poured > 0 && poured < 1)
      list.bar(workSpot - 21, 6, z, workSpot - 36, 0.8, z, 2, fresh);
  }

  // Cones and barriers mark the lane that is lost.
  for (let i = 0; i < cones; i++) cone(now, to - i * 12, -201);
  // The barriers slide aside for the digger and the mixer.
  const gates = [
    { x: from - 3, set: fence > 0.96, clear: road.passing.from },
    { x: to + 5, set: fence > 0.04, clear: road.passing.to },
  ];
  for (const [i, { x, set, clear }] of gates.entries()) {
    const aside = now.ease('barrier' + i, set && !clear ? 0 : 1, 1.4);
    const at = z + aside * 11;
    barrier(now, x, at, true);
    list.at(0, 0, 0);
    if (wrap(seconds * 1.4 + i * 0.5, 1) < 0.5) {
      list.ball(x, 7, at, 2, 2, 2, amber, 1);
      list.light(x, 7, at, 11, amber, 0.5 + dark * 0.5);
    }
  }
  // The sign and the lamp are cranked up on their stands.
  const sign = ramp(fence, 0.2, 0.5);
  if (sign > 0) {
    list.at(from + 26, 1, -190);
    list.box(0, 0, 0, 1.2, 1 + sign * 10, 1.2, black);
    list.box(0, sign * 10, 0, 25 * sign, 10 * sign, 1.2, black);
    list.box(0, 0.7 + sign * 10, 0.4, 23 * sign, 8.6 * sign, 1.2, yellow);
    if (sign === 1) write(now, 'DPWH', from + 26, 19, -189, black, 1.3);
  }
  list.at(0, 0, 0);
  const lamp = ramp(fence, 0.5, 0.8);
  if (lamp > 0) {
    // A tower light keeps the night shift going.
    list.box(to + 12, 0, -184, 1.2, 30 * lamp, 1.2, black);
    list.box(to + 12, 29 * lamp, -184, 8, 3, 2, dark ? beam : steel, dark);
    list.light(hole + 8, 0.5, z, 62, beam, dark * 0.7 * lamp);
  }

  // Somebody carries each cone.
  if (fence > 0 && fence < 1)
    for (let i = 0; i < 2; i++)
      person('builder', 24 + i, {
        x: to - fence * (to - from) + i * 9,
        y: 0,
        z: -188,
        heading: plan.stage ? 0 : 1,
      });

  // Two people work and the others make sure that they do.
  if (plan.stage < 2 ? plan.stage || hour > 22.6 : hour < 9) {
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
        person('builder', i + 9, { x, z: -188, heading: 2 }, 'stand', 0, {
          prop: (at, here) => {
            const dip = here ? down : 1;
            list.at(at.x, at.y, at.z);
            list.bar(1.6, 1.5 + dip, -4.2, 1.6, 7.4 + dip, -2.4, 0.6, wood);
            list.slope(1.6, 0.4 + dip, -4.6, 1, 2, 0.8, steel, 2, 1, 0, 0.4);
          },
        });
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
  const built =
    hour < 24.2 ? ramp(hour, 7.4, 15.6) : 1 - ramp(hour, 24.2, 27.2);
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
      if (rise <= 1) continue;
      for (const leg of [-1.4, 1.4])
        list.box(side * 53 + leg, 0, depth, 0.8, rise, 1.6, steel);
      for (let up = 0; up + 5 < rise; up += 5) {
        const lean = up % 2 ? 1.4 : -1.4;
        list.bar(
          side * 53 - lean,
          up,
          depth,
          side * 53 + lean,
          up + 5,
          depth,
          0.6,
          white,
        );
      }
    }
  const roof = step(0.38, 0.54) * 54;
  if (roof > 1)
    for (const side of [-1, 1]) {
      // The cover slopes to the back.
      list.slope(
        side * (54 - roof / 2),
        45,
        -6,
        roof,
        3.4,
        17,
        tint(steel, 0.8),
        1,
        0.2,
        0,
        6,
      );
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
        13.6 * Math.min(1, panels - panel),
        7.1 * Math.min(1, panels - panel),
        1,
        packed('#2b2e3b'),
      );
  if (panels >= 24 && hour > 15.8 && hour < 24 && !show)
    write(now, 'LIVE', x, 36, z - 11, beam, 3, 0.8);
  list.at(x, 1, z);
  const grille = packed('#565d6b');
  const speakers = Math.round(step(0.76, 0.96) * 5);
  for (let i = 0; i < speakers; i++)
    for (const side of [-60, 60]) {
      list.box(side, 12 + i * 5.4, 10, 9, 4.8, 7, black);
      list.tube(side - 1.6, 12.6 + i * 5.4, 13.6, 3.6, 3.6, 0.4, grille, 'z');
      list.tube(side + 2.4, 13.4 + i * 5.4, 13.6, 2, 2, 0.4, grille, 'z');
    }

  // Moving lights
  if (built > 0.6)
    for (let i = 0; i < 8; i++) {
      const at = -42 + i * 12;
      list.tube(at, 39, 4, 2.6, 3.4, 2.6, black, 'y', 0.7);
      if (show <= 0) continue;
      const color = neon[(i + Math.floor(seconds / 4)) % 4];
      const lean = Math.sin(seconds * 0.9 + i * 0.8) * 0.7;
      list.box(at, 39, 5, 2.4, 1.4, 2.4, color, 1);
      // A thin beam that fades toward the sky
      const [bx, by] = [Math.sin(lean) * 16, Math.cos(lean) * 16];
      for (let reach = 0; reach < 5; reach++)
        list.bar(
          at + bx * reach,
          44 + by * reach,
          4,
          at + bx * (reach + 1),
          44 + by * (reach + 1),
          4,
          1.1 - reach * 0.16,
          color,
          show * dark * (0.9 - reach * 0.17),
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

  // The band. The drummer sets up before anyone else.
  const drums: Prop = (at, here) => {
    if (!here) return;
    list.at(at.x, at.y, at.z + 6);
    for (const side of [-4, 0, 4])
      if (side) {
        list.tube(side, 0, -0.6, 3.8, 3.4, 3.8, red, 'y', 1, show * 0.3);
        list.tube(side, 3.4, -0.6, 3.9, 0.3, 3.9, white);
      } else {
        list.tube(0, 0, 0.6, 5, 5, 3, red, 'z', 1, show * 0.3);
        list.tube(0, 0.3, 2.2, 4.4, 4.4, 0.3, white, 'z');
      }
    for (const side of [-7, 7]) {
      list.tube(side, 0, -1, 0.4, 6.4, 0.4, steel);
      list.tube(side, 6.2, -1, 4.2, 0.6, 4.2, yellow, 'y', 0.2, show * 0.4);
    }
  };
  if (show > 0 || (hour > 16 && hour < 17.6) || (hour > 18 && hour < 19)) {
    const floor = 8;
    person(
      'artist',
      33,
      { x: x + 6, y: floor, z: z - 6, heading: 3 },
      'cheer',
      seconds * 2.4,
      { prop: drums },
    );
    for (const [i, side] of [-30, -10, 30].entries()) {
      const hop = Math.max(0, Math.sin(seconds * 6 + i * 2)) * 1.4;
      person(
        'artist',
        21 + i * 5,
        { x: x + side, y: floor + hop, z: z + 6, heading: 3 },
        i === 1 ? 'cheer' : 'stand',
        seconds,
        {
          prop: (at) => {
            list.at(at.x, at.y, at.z + 2);
            if (i === 1) {
              list.tube(2, 0, 1, 2.4, 0.4, 2.4, black);
              list.tube(2, 0.4, 1, 0.4, 7.6, 0.4, steel);
              list.ball(1.8, 7.6, 1, 1.1, 1.3, 1.1, black);
            } else {
              // A round body with a waist, and a neck that points up
              const body = i ? yellow : red;
              list.tube(
                -1.2,
                3.2,
                0.6,
                3.4,
                3.4,
                0.9,
                body,
                'z',
                1,
                show * 0.3,
              );
              list.tube(1, 4, 0.6, 2.6, 2.6, 0.9, body, 'z', 1, show * 0.3);
              list.bar(1, 5.2, 0.6, 6.6, 7.8, 0.6, 0.6, wood);
              list.box(6.9, 7.6, 0.6, 1.4, 1, 0.6, black);
            }
          },
        },
      );
    }
  }

  // Road cases roll in from the street before the work and out after it.
  for (let i = 0; i < 6; i++) {
    const from = i * 0.22;
    const stay = Math.min(
      ramp(hour, 5.8 + from, 6.9 + from),
      1 - ramp(hour, 25.2 + from, 27.8 + from),
    );
    if (stay <= 0) continue;
    const spot = {
      x: -215 + stay * (x + 84 + (i % 3) * 8 + 215),
      z: z + 20 + (i >> 1) * 5,
    };
    list.at(spot.x, 1, spot.z);
    const dark = i % 2;
    list.box(0, 0, 0, 7, 6 - dark, 4.4, dark ? black : packed('#3f4454'));
    if (stay < 1)
      person(
        'builder',
        50 + i,
        { x: spot.x - 6, y: 1, z: spot.z, heading: hour < 20 ? 0 : 1 },
        'walk',
        steps(seconds, i),
      );
  }

  // Crews carry pieces from the cases to the stage.
  if (hour < 24.2 ? hour > 7 && hour < 16.2 : hour < 27.2) {
    const taking = hour > 20;
    for (let i = 0; i < 8; i++) {
      const trip = wrap(seconds * 0.075 + i / 8, 1);
      const back = trip > 0.5;
      const share = back ? 2 - trip * 2 : trip * 2;
      person(
        'builder',
        i + 30,
        {
          x: x + 82 - share * 74,
          y: 1,
          z: z + 24 + (i % 4) * 4,
          heading: back ? 0 : 1,
        },
        'walk',
        steps(seconds, i),
        {
          prop: (at, here) => {
            // A piece comes from the case, and goes back there at night.
            const load = Math.min(1, share * 5, (1 - share) * 5);
            if (!here || back !== taking || load <= 0) return;
            list.at(at.x, 1, at.z);
            list.box(0, 8.4, 0, 14 * load, 1.6, 2, steel);
          },
        },
      );
    }
    for (const side of [-1, 1])
      if (rise > 10)
        person('builder', 40 + side, {
          x: x + side * 53,
          y: rise - 3,
          z: z + 15.4,
          heading: 2,
        });
  }

  // The crowd fills the lawn after the doors open at 17:00.
  const crowd = Math.min(ramp(hour, 16.8, 18.6), 1 - ramp(hour, 23.4, 24.6));
  if (crowd > 0)
    for (let id = 0; id < 150; id++) {
      if (chance(id + 7) > crowd) continue;
      const row = Math.floor(id / 25);
      const beat = seconds * (show > 0 ? 0.9 : 0.2) + chance(id + 3);
      const up = show > 0 && chance(id + 9) > 0.35;
      const hop =
        show > 0 ? Math.max(0, Math.sin(beat * Math.PI * 2)) * 1.6 * show : 0;
      const at = {
        x: x - 64 + (id % 25) * 5.4 + chance(id) * 3,
        y: 1 + hop,
        z: z + 28 + row * 8 + chance(id + 2) * 4,
        heading: 2 as const,
      };
      const here = person(
        (['casual', 'student', 'office'] as const)[id % 3],
        id + 6000,
        at,
        up ? 'cheer' : 'stand',
        beat,
      );
      if (here && show > 0 && chance(id + 5) > 0.55) {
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
  const built =
    time < 30.6 ? ramp(time, 12.6, 17.4) : 1 - ramp(time, 30.6, 31.8);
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
  if (built > 0.3)
    for (let i = 0; i < 26 * ramp(built, 0.3, 0.5); i++)
      list.box(
        gate.x + (i % 2) * 2,
        0,
        -211 + (i >> 1) * 1.9,
        2,
        0.4,
        1.9,
        (i + (i >> 1)) % 2 ? black : white,
      );

  // An inflatable arch across the road, made of fat round sleeves
  const tall = clamp((built - 0.35) / 0.4) * 27;
  if (tall > 1)
    for (const z of [-214, -186])
      for (let i = 0; i < 3; i++)
        list.tube(
          gate.x,
          (tall / 3) * i,
          z,
          7.4,
          tall / 3 + 0.2,
          7.4,
          i % 2 ? yellow : orange,
        );
  // The top fills with air last, and the sign hangs from it.
  const air = ramp(built, 0.76, 0.86);
  if (air > 0) {
    list.tube(gate.x, 26, -200, 7.4, 8 * air, 34, orange, 'z');
    // The viewer reads a sign on the near leg.
    list.box(gate.x, 26, -182.4, 46 * air, 11 * air, 2, navy);
    list.box(gate.x, 26 + 11 * air, -182.4, 46 * air, 1, 2, orange);
    if (air === 1)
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
  }
  const board = ramp(built, 0.86, 0.94);
  if (board > 0) {
    list.box(gate.x - 44, 1, -182, 1, 14 * board, 1, black);
    list.box(gate.x - 44, 13 * board, -182, 18 * board, 9 * board, 1.4, red);
    if (board === 1)
      write(now, '42K', gate.x - 44, 20.6, -181, white, 1.2, 0.5);
    list.at(0, 0, 0);
  }
  if (dark > 0 && built > 0.9)
    list.light(gate.x, 0.6, -200, 74, beam, dark * 0.75);

  if (built < 1 || time < 18.5)
    for (let i = 0; i < 6; i++) {
      const x = 40 + built * 380 - i * 14 + Math.sin(seconds * 0.6 + i) * 9;
      person(
        'builder',
        i + 70,
        { x, y: 1, z: -180 + (i % 2) * 3, heading: time < 24 ? 0 : 1 },
        'walk',
        steps(seconds, i),
        {
          prop: (at) => {
            list.at(at.x, at.y, at.z);
            if (i < 3) list.box(6, 4, 0, 7, 1, 1, steel);
          },
        },
      );
    }

  // Runners gather behind the line, then leave with the gun.
  const waiting = ramp(time, 20, 22);
  const gone = time < 24 ? 0 : since(moment, 24);
  list.at(0, 0, 0);
  // While time stands still, only the ones who still pass by are running.
  if (waiting > 0 && time < 30 && !(moment.held && gone))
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
      if (x > 890) continue;
      person(
        'runner',
        i + 200,
        { x, z: -210 + row * 5 },
        gone ? 'run' : 'stand',
        steps(seconds, i, gone ? 2.8 : 0.4),
      );
    }
  list.at(0, 0, 0);
  if (!moment.held && gone > 0 && gone < 6)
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
  if (live)
    for (let i = 0; i < 16; i++)
      person(
        i % 3 ? 'casual' : 'student',
        i + 300,
        { x: 150 + i * 15 + chance(i + 4) * 8, y: 1, z: -181, heading: 2 },
        'cheer',
        steps(seconds, i, 0.8),
        {
          prop: (at, here) => {
            if (i % 4 !== 1) return;
            // The poster hangs down until there is someone to cheer for.
            list.at(at.x, at.y + (here ? 14 : 3), at.z);
            list.box(0, 0, 0, 9, 6, 0.8, bunting[i % 5]);
            list.box(0, 2.4, 0.6, 6, 1, 0.6, white);
          },
        },
      );
  // Two volunteers bring the table and fold it again.
  if (time > 22.4 && time < 30.8) {
    const carry: Prop = (at, here) => {
      if (here) return;
      list.at(at.x, at.y, at.z);
      list.box(0, 3, 3, 15, 1, 5, white);
    };
    const [one, two] = [412, 426].map((x) =>
      person('nurse', x, { x, y: 1, z: -178, heading: 2 }, 'stand', 0, {
        prop: carry,
      }),
    );
    const table = now.ease('water', one && two && time < 30.2 ? 1 : 0, 2);
    if (table > 0) {
      list.at(420, 1, -183);
      list.box(0, 0, 0, 30 * table, 5 * table, 5, white);
      list.box(0, 5 * table, 0, 31 * table, 0.8, 6, navy);
      for (let i = 0; i < 9 * (table - 0.5) * 2; i++)
        list.tube(
          -12 + i * 3,
          5.8,
          0,
          1.2,
          1.8,
          1.2,
          packed('#bfe6f5'),
          'y',
          1.3,
        );
    }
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
  shown = 1,
) {
  const { list, seconds } = now;
  const count = Math.floor((x1 - x0) / 7);
  for (let i = 0; i <= count * shown; i++) {
    const share = i / count;
    const top = y - Math.sin(share * Math.PI) * 6;
    const x = x0 + (x1 - x0) * share;
    list.box(x, top, z, 7, 0.4, 0.4, white);
    // Banderitas are triangles that point down.
    list.slope(
      x,
      top - 3.6 + Math.sin(seconds * 3 + i) * 0.3,
      z,
      0.3,
      3.6,
      0.5,
      bunting[(i + id) % 5],
      13,
    );
  }
}

/** Flags all day, and a parade on the avenue in the afternoon */
export function drawFiesta(now: Now) {
  const { list, moment, seconds, dark, person } = now;
  if (moment.plan.event !== 'fiesta') return;
  const { hour } = moment;
  list.at(0, 0, 0);
  // People string the flags from post to post, and take them down at night.
  const hung = 7 * Math.min(ramp(hour, 5.1, 6.6), 1 - ramp(hour, 25, 28.4));
  for (let i = 0; i < 7; i++) {
    const shown = clamp(hung - i);
    if (shown <= 0) break;
    flags(now, lampPosts[i], lampPosts[i + 1], 22, -182, i, shown);
    flags(now, lampPosts[i], lampPosts[i + 1], 22, -256, i + 2, shown);
  }
  if (hung > 0 && hung < 7) {
    const post = Math.floor(hung);
    const x =
      lampPosts[post] + (lampPosts[post + 1] - lampPosts[post]) * (hung - post);
    for (const [who, z] of [
      [80, -179],
      [81, -259],
    ])
      person('builder', who, { x, y: 1, z }, 'walk', steps(seconds, who), {
        prop: (at) => {
          list.at(at.x, at.y, at.z);
          // A folding ladder
          for (const side of [0, 4]) {
            list.bar(side, 0, -4, side, 17, -2, 0.8, wood);
            list.bar(side, 0, 0, side, 17, -2, 0.7, wood);
          }
          for (let rung = 2; rung < 17; rung += 3)
            list.box(2, rung, -4 + rung * 0.118, 4, 0.6, 0.8, wood);
        },
      });
    list.at(0, 0, 0);
  }

  const at = paradeAt(moment, seconds);
  if (at < 0 || at > paradeSeconds) return;
  const head = -200 + at * 18.4;
  const seen = (x: number) => x > -290 && x < 890;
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
    if (i % 6 < 3) {
      list.tube(3.2, 4, 0, 4.2, 3.2, 4.2, white);
      for (const y of [3.8, 7]) list.tube(3.2, y, 0, 4.4, 0.4, 4.4, red);
    } else {
      // A horn that opens at the front
      list.tube(3.4, 7.6, 0, 3.6, 0.8, 0.8, yellow, 'x');
      list.tube(6.2, 7.5, 0, 2, 0.9, 0.9, yellow, 'x', 2.7);
    }
  }

  // Giants of papier-mâché, carried by the people under them
  for (let i = 0; i < 4; i++) {
    const x = head - 146 - i * 24;
    if (!seen(x)) continue;
    const lean = Math.sin(seconds * 2.2 + i) * 1.4;
    const gown = bunting[(i * 2) % 5];
    const woman = i % 2;
    const face = packed('#d99a6c');
    list.at(x, 0, -200);
    // A wide gown on a frame, then a waist and shoulders
    list.tube(0, 2, 0, 16, 13, 15, gown, 'y', 0.5);
    list.tube(0, 1.6, 0, 16.4, 1.6, 15.4, tint(gown, 0.8));
    list.slope(0, 15, 0, 6.4, 8, 7.4, tint(gown, 0.9), 1, 1.3);
    for (const side of [-1, 1]) {
      const wave = Math.sin(seconds * 3 + i) * side * 2;
      list.bar(0, 21, side * 4.6, 2, 15 + wave, side * 8.4, 2.4, gown);
      list.ball(2.4, 13.2 + wave, side * 8.6, 2.4, 2.4, 2.4, face);
    }
    list.tube(0, 22.4, 0, 3, 1.6, 3, face);
    list.ball(lean, 23.4, 0, 8.6, 9, 8.6, face);
    list.ball(lean - 0.8, 27.4, 0, 9.2, 5.6, 9.4, packed('#2b2024'));
    if (woman) list.ball(lean - 3.6, 21, 0, 4, 9, 8.6, packed('#2b2024'));
    else {
      list.tube(lean, 31, 0, 15, 0.8, 15, yellow);
      list.tube(lean, 31.8, 0, 8, 3.4, 8, yellow, 'y', 0.75);
    }
    // The faces turn toward the viewer a little.
    for (const side of [-1.7, 1.7])
      list.ball(lean + 1 + side, 26.6, 3.5, 1.3, 1.6, 1, black);
    list.ball(lean + 1, 25.2, 4, 1.2, 1.4, 1.2, tint(face, 0.85));
    list.box(lean + 1, 24.6, 3.6, 2.8, 0.6, 0.8, red);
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
      list.ball(side, 12, 0, 2.6, 2.6, 2, bunting[(i + 1) % 5]);
  }

  // The queen's float, covered in flowers
  const float = head - 370;
  if (seen(float)) {
    list.at(float, 0, -200);
    const pink = packed('#ff8fb8');
    for (const end of [-16, 16])
      for (const side of [-6.6, 6.6])
        list.tube(end, 0, side, 4, 4, 2, black, 'z');
    list.box(0, 1.8, 0, 48, 5, 14.4, pink);
    list.slope(0, 6.8, 0, 48, 1.6, 14.4, white, 0.96, 0.9);
    // Steps up to the queen
    list.tube(0, 7.6, 1, 14, 0.8, 13, pink);
    for (let i = 0; i < 70; i++)
      list.box(
        (chance(i) - 0.5) * 47,
        2 + chance(i + 90) * 6,
        7.4,
        1.8,
        1.6,
        0.8,
        bunting[i % 5],
      );
    for (let i = 0; i <= 14; i++) {
      const angle = (i / 14) * Math.PI;
      list.ball(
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
    list.tube(0, 19.6, -1, 2.6, 1.6, 2.6, yellow, 'y', 1.4, 0.3);
    list.light(0, 8, 6, 34, beam, dark * 0.7);
  }
}

/** The avenue belongs to people for one morning. */
export function drawCarFree(now: Now) {
  const { list, moment, seconds, person, ease } = now;
  const { plan, hour } = moment;
  if (plan.event !== 'carfree' || hour > 10.6) return;
  // Marshals carry the barriers out once the cars are gone.
  if (hour > 5.9 && hour < 10)
    for (const [i, z] of [-243, -230, -208, -194].entries())
      for (const [side, x] of [22, 438].entries())
        person(
          'enforcer',
          90 + i * 2 + side,
          { x: x + 5, z, heading: side ? 0 : 1 },
          'stand',
          0,
          {
            prop: (at, here) =>
              here
                ? barrier(now, x, z, true)
                : barrier(now, at.x, at.z + 3, false),
          },
        );
  // Stretching together on one side of the road
  if (hour > 6.4 && hour < 9.3) {
    for (let i = 0; i < 24; i++)
      person(
        i % 5 ? 'jogger' : 'elder',
        i + 700,
        {
          x: 292 + (i % 8) * 9,
          z: -248 + Math.floor(i / 8) * 7,
          heading: 0,
        },
        'cheer',
        seconds * 0.35,
      );
    person(
      'jogger',
      799,
      { x: 372, z: -240, heading: 1 },
      'cheer',
      seconds * 0.35,
    );
  }
  // Children draw with chalk. Tires rub it off later.
  let artists = 0;
  if (hour > 6.4 && hour < 9.5)
    for (let i = 0; i < 4; i++)
      if (
        person(
          'child',
          720 + i,
          {
            x: 104 + i * 11,
            z: -200 - (i % 2) * 5,
            heading: ((i * 2) % 4) as 0 | 2,
          },
          'sit',
        )
      )
        artists++;
  const chalk =
    ease('chalk', artists > 1 || hour > 9.4 ? 1 : 0, 14) *
    (1 - ramp(hour, 10, 10.6));
  list.at(0, 0, 0);
  for (let i = 0; i < 18 * chalk; i++)
    list.box(
      108 + (i % 6) * 5,
      0,
      -209 + Math.floor(i / 6) * 4,
      3.4,
      0.3,
      2.4,
      bunting[(i * 2) % 5],
    );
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
      list.ball(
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
      // Each arm of the star ends in a point.
      const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
      for (let reach = 0; reach < 3; reach++)
        list.bar(
          x + ax * (1.4 + reach * 1.5),
          y + ay * (1.4 + reach * 1.5),
          z,
          x + ax * (3 + reach * 1.5),
          y + ay * (3 + reach * 1.5),
          z,
          2.4 - reach * 0.8,
          color,
          glow,
        );
    }
    list.tube(x, y - 2, z + 0.4, 4, 4, 1.4, heart, 'z', 1, glow);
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
  list.tube(0, 0, 0, 13, 4, 13, red, 'y', 0.9);
  for (let layer = 0; layer < 9; layer++) {
    const size = 22 - layer * 2.4;
    if (layer % 2 === 0)
      // Five skirts of branches, one above the other
      list.tube(
        0,
        3.4 + layer * 4,
        0,
        size + 3,
        layer === 8 ? 7 : 10,
        size + 3,
        layer % 4 ? packed('#2f7f4c') : packed('#27693f'),
        'y',
        layer === 8 ? 0 : 0.35,
      );
    for (let i = 0; i < 5; i++) {
      const on = Math.sin(seconds * 2.6 + i * 1.7 + layer) > -0.2;
      // The bulbs wind around the side that people can see.
      const angle = ((i + (layer % 2) * 0.5) / 4.5) * Math.PI - 0.6;
      const wide = size * 0.47;
      list.ball(
        Math.cos(angle) * wide,
        5 + layer * 4,
        Math.sin(angle) * wide,
        1.6,
        1.6,
        1.6,
        bulbs[(i + layer) % 4],
        on ? 0.5 + dark * 0.5 : 0.1,
      );
    }
  }
  for (let point = 0; point < 5; point++) {
    const angle = Math.PI / 2 + (point * Math.PI * 2) / 5;
    const [ax, ay] = [Math.cos(angle) * 4, Math.sin(angle) * 4];
    list.bar(0, 44, 0, ax * 0.6, 44 + ay * 0.6, 0, 2, yellow, 0.4 + dark * 0.6);
    list.bar(0, 44, 0, ax, 44 + ay, 0, 1, yellow, 0.4 + dark * 0.6);
  }
  list.light(0, 42, 0, 20, amber, dark * 0.6);
  list.light(0, 0.4, 10, 34, amber, dark * 0.5);

  // Children carol after dark with a tambourine and a tin drum.
  const { hour } = moment;
  if (hour < 18.6 || hour > 23) return;
  let voices = 0;
  for (let i = 0; i < 5; i++) {
    const beat = Math.max(0, Math.sin(seconds * 4 + i)) * 0.6;
    const here = person(
      'child',
      i + 400,
      { x: 224 + i * 7, y: 1 + beat, z: -171, heading: 3 },
      'stand',
      0,
      {
        prop: (at) => {
          list.at(at.x, at.y, at.z, at.heading);
          list.tube(
            2.6,
            3.4,
            0,
            2.4,
            i % 2 ? 0.8 : 2.2,
            2.4,
            i % 2 ? yellow : steel,
          );
        },
      },
    );
    if (here) voices++;
  }
  list.at(0, 0, 0);
  for (let note = 0; note < 3 && voices > 2; note++) {
    const age = wrap(seconds * 0.4 + note / 3, 1);
    const size = Math.min(1, age * 6, (1 - age) * 6);
    const x = 230 + note * 9 + Math.sin(age * 6 + note) * 3;
    list.box(x, 13 + age * 16, -168, 0.8, 4 * size, 0.8, beam, 1 - age * 0.5);
    list.ball(
      x - 0.9,
      13 + age * 16,
      -168,
      2 * size,
      1.4 * size,
      0.8,
      beam,
      1 - age * 0.5,
    );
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
export const chase = (moment: Moment) => running(moment, 'dog', 31);

/** Small surprises for whoever happens to be looking */
export function drawEncounters(now: Now) {
  const { list, moment, seconds, person } = now;
  const dog = chase(moment);
  if (dog !== undefined) {
    // It comes in from the street, turns around by the plaza and gets away.
    const back = dog > 15.5;
    const x = -200 + (back ? 31 - dog : dog) * 32;
    const z = -30 + Math.sin(dog * 0.9) * 12;
    const heading = back ? 1 : 0;
    drawDog(list, { x, y: 1, z, heading }, 3, seconds * 3.4);
    person(
      'guard',
      2,
      { x: x + (back ? 26 : -26), y: 1, z: z + 3, heading },
      'run',
      seconds * 2.8,
    );
  }

  if (running(moment, 'balloon', 34) !== undefined) {
    // It slips away a moment after the child gets here.
    const flown = now.ease('balloon', 0, Infinity) * 26;
    const balloon = (x: number, y: number, z: number) => {
      list.at(x, y, z);
      list.ball(0, 0, 0, 5, 6.2, 5, red, 0.15);
      list.tube(0, -0.5, 0, 1, 0.8, 1, red, 'y', 0.3);
      list.box(0, -6, 0, 0.3, 5.8, 0.3, white);
    };
    const here = person(
      'child',
      611,
      { x: 206, y: 1, z: -52, heading: 0 },
      'cheer',
      seconds * 0.4,
      {
        prop: (at) => {
          if (flown <= 0) balloon(at.x + 4, at.y + 15, at.z);
        },
      },
    );
    person('casual', 612, { x: 199, y: 1, z: -50, heading: 0 });
    now.ease('balloon', here || flown > 0 ? 1 : 0, 26);
    const rise = Math.max(0, flown - 2.5);
    if (flown > 0 && rise < 22)
      balloon(210 + Math.sin(flown * 1.3) * 3 + rise * 5, 16 + rise * 15, -52);
  } else now.ease('balloon', 0, 0.01);

  if (running(moment, 'selfie', 34) !== undefined)
    for (let i = 0; i < 4; i++)
      person(
        i % 2 ? 'casual' : 'student',
        i + 620,
        { x: 142 + i * 4.6, y: 1, z: -118 + (i % 2) * 2, heading: 3 },
        i === 3 ? 'cheer' : 'stand',
        0,
        {
          prop: (at, here) => {
            if (i < 3 || !here) return;
            list.at(at.x + 1, 1, at.z + 2);
            list.box(0, 13, 0, 2, 3.2, 0.8, black);
            // A phone flash, no larger than the phone needs
            if (wrap(seconds, 3.5) > 3.3) list.light(0, 13, 1, 8, beam, 0.7);
          },
        },
      );
}
