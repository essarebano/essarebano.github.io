import {
  choose,
  createCalendar,
  heat,
  momentAt,
  puddles,
  rainfall,
  rulesFor,
  type Calendar,
  underpass,
} from './calendar.ts';
import {
  chase,
  drawCarFree,
  drawChristmas,
  drawConcert,
  drawEncounters,
  drawFiesta,
  drawMarathon,
  drawRoadwork,
} from './events.ts';
import { gust } from './air.ts';
import { drawHomes } from './homes.ts';
import {
  createLife,
  picnics,
  placeOf,
  stallHours,
  sweepers,
  traffic,
  pushers,
  trainAt,
  walkers,
  working,
} from './life.ts';
import { poseOf, type Prop, type Walker } from './crowd.ts';
import { chance, createList, packed, wrap } from './list.ts';
import {
  ayala,
  billboards,
  buildCity,
  cafe,
  crane,
  crossing,
  lampPosts,
  mall,
  mallFront,
  market,
  railway,
} from './makati.ts';
import { isHeld, type WallpaperOptions } from './options.ts';
import { colorsAt, darkness, parts } from './palette.ts';
import {
  drawGear,
  coverOf,
  drawPerson,
  look,
  shelter,
  type Look,
  type Pose,
  type Role,
} from './people.ts';
import {
  amber,
  beam,
  black,
  drawStall,
  neon,
  orange,
  red,
  steel,
  steps,
  navy,
  white,
  wood,
  write,
  yellow,
  type Now,
} from './props.ts';
import { drawVehicle, type Vehicle } from './vehicles.ts';
import {
  drawCastaway,
  drawFlood,
  drawPuddles,
  drawRain,
  drawUnderpass,
  drawWake,
  floating,
} from './water.ts';

const geared: Role[] = ['child', 'dogStroller', 'dogWalker', 'taho', 'cyclist'];

/** Picnic blankets on the lawn */
const groups = [
  { x: 92, z: -96, order: 0.1 },
  { x: 142, z: -70, order: 0.25 },
  { x: 196, z: -92, order: 0.05 },
  { x: 84, z: -44, order: 0.35 },
  { x: 168, z: -36, order: 0.15 },
  { x: 216, z: -48, order: 0.3 },
];
const stalls = [
  { kind: 'coffee', x: 60, z: -126 },
  { kind: 'juice', x: 108, z: -126 },
  { kind: 'barbecue', x: 268, z: -126 },
  { kind: 'streetFood', x: 304, z: -126 },
] as const;
const tents = ['#d8433b', '#2f7fc4', '#f0c63f', '#3fa866', '#e87fb0'].map(
  packed,
);

/** Makati at any moment, as a list of boxes for either picture to draw. */
export function createWorld({
  seed = 1,
  festive = false,
  calendar = createCalendar(seed),
}: { seed?: number; festive?: boolean; calendar?: Calendar } = {}) {
  const city = createList();
  buildCity(city);
  const life = createLife(seed);
  const list = createList();
  // People keep their clothes, so choose them once.
  const wardrobe = new Map<string, Look>();
  const eased = new Map<string, number>();
  let before = 0;
  let cut = 0;
  let plans = calendar;
  let tempo: { pace?: number; held?: boolean; busy?: number } = {};
  let decorated = festive;
  function dressed(role: Role, who: number) {
    const key = role + who;
    let found = wardrobe.get(key);
    if (!found) {
      if (wardrobe.size > 1500) wardrobe.clear();
      wardrobe.set(key, (found = look(role, who, decorated)));
    }
    return found;
  }

  function drawMovers(now: Now) {
    const { moment, seconds, dark, rain, person, cover } = now;
    const sheen = dark * puddles(moment);
    for (const lane of life.lanes)
      for (const mover of lane.movers) {
        const { kind, along, long, braking, stalled, shift } = mover;
        const place = placeOf(lane, along + long / 2);
        if (lane.use === 'drive' || lane.use === 'filter') {
          if (place.z < -900) continue;
          place.z += shift;
          const steer =
            Math.sign(shift) * Math.min(1, Math.abs(shift) / 5) * 0.42;
          let slant = place.heading === 0 ? -steer : steer;
          const lost = mover === life.brave();
          if (lost) {
            const drift = floating(now, place.z);
            place.x += drift.x;
            place.y = drift.y;
            place.z += drift.z;
            slant = drift.slant;
            drawCastaway(
              now,
              place,
              slant,
              drift.free > 0.6,
              kind === 'suv' ? 9.5 : 8.8,
            );
          }
          drawVehicle(
            list,
            kind as Vehicle,
            mover.seed,
            { ...place, slant },
            {
              dark,
              braking,
              seconds,
              hazard: stalled || mover.drowned,
              wet: rain > 0.3,
              sheen: lost ? 0 : sheen,
            },
          );
          if (place.heading < 2) drawWake(now, mover, place);
          if (stalled) {
            // Smoke over a vehicle that will not start
            list.at(place.x + long / 2 - 6, 8, place.z);
            for (let puff = 0; puff < 8; puff++) {
              const age = wrap(seconds * 0.5 + puff / 8, 1);
              const size = 1.4 + age * 5;
              list.ball(
                Math.sin(age * 6 + puff) * 3,
                age * 28,
                0,
                size,
                size,
                size,
                packed('#b9bcc0'),
              );
            }
          }
          continue;
        }
        const role = kind as Role;
        const over = cover(role, mover.seed);
        const quick = role === 'runner' || role === 'jogger' || over === 'bag';
        const pose: Pose = role === 'cyclist' ? 'ride' : quick ? 'run' : 'walk';
        const phase = along / (quick ? 13 : 7);
        drawPerson(
          list,
          dressed(role, mover.seed),
          place,
          pose,
          phase,
          over,
          mover.seed,
          now.open(mover.seed),
        );
        if (geared.includes(role))
          drawGear(
            list,
            role,
            dressed(role, mover.seed),
            place,
            mover.seed,
            phase,
          );
      }
    // Everyone else walks from one door to another.
    for (const one of life.crowd.walking()) {
      if (one.z < -482) continue;
      const { role, seed: who } = one;
      const over = one.post?.cart ? undefined : cover(role, who);
      const phase = one.paced / (one.speed > 15 ? 12 : 7);
      const usual = dressed(role, who);
      // Rolled trousers and bare feet
      const wear = one.barefoot
        ? { ...usual, skirt: true, shoes: usual.skin }
        : usual;
      if (one.barefoot && !geared.includes(role)) {
        list.at(one.x, one.y, one.z, one.heading, one.slant);
        for (const shoe of [0, 1])
          list.box(
            0.6 + shoe * 0.3,
            2 + shoe * 0.7,
            -3.2,
            2,
            0.8,
            1,
            usual.shoes,
          );
      }
      if (one.carries) drawRide(now, one, who);
      drawPerson(
        list,
        wear,
        one,
        over === 'bag' && one.moving ? 'run' : poseOf(one),
        phase,
        one.y > 32 ? undefined : over,
        who,
        now.open(who),
      );
      if (geared.includes(role)) drawGear(list, role, wear, one, who, phase);
      one.prop?.(one, false);
    }
    // Sweepers work along the curb.
    const cleaning = sweepers(moment.clock);
    for (let i = 0; i < 4 * cleaning; i++) {
      const round = wrap(seconds * 3 + i * 70, 220);
      const back = round > 110;
      const phase = steps(seconds, i, 0.8);
      person(
        'sweeper',
        i + 40,
        {
          x: 20 + i * 108 + (back ? 220 - round : round),
          y: 1,
          z: -181.4,
          heading: back ? 1 : 0,
        },
        'walk',
        phase,
        {
          prop: (at) =>
            drawGear(list, 'sweeper', dressed('sweeper', i + 40), at, i, phase),
        },
      );
    }
  }

  function drawTrains({ dark }: Now) {
    railway.tracks.forEach((x, i) => {
      const { z } = trainAt(i, life.time());
      for (let car = 0; car < 3; car++) {
        const at = z + (car - 1) * 56;
        if (at < -1000 || at > 260) continue;
        list.at(x, railway.height + 1, at, 3);
        const lit = 0.15 + dark * 0.85;
        const line = packed('#2f6fb8');
        const glow = dark * lit;
        const inside = dark > 0.2 ? packed('#ffe2a4') : packed('#3a5266');
        // The first and the last car have a cab that leans back.
        const nose = car === 0 ? -1 : car === 2 ? 1 : 0;
        const long = nose ? 49 : 54;
        const mid = nose * -2.5;
        for (const bogie of [-18, 18]) {
          list.box(bogie, -0.4, 0, 9, 1.6, 7, steel);
          for (const axle of [-2.8, 2.8])
            list.tube(bogie + axle, -1, 0, 2.6, 2.6, 7.4, black, 'z');
        }
        list.box(mid, 1, 0, long, 4, 10.4, white);
        list.box(mid, 2.2, 0, long + 0.2, 1.4, 10.7, line);
        list.slope(mid, 5, 0, long, 4.4, 10.4, white, 1, 0.94);
        for (let pane = 0; pane < 4; pane++)
          list.slope(
            -16.5 + pane * 11,
            5.4,
            0,
            7,
            2.8,
            10.7,
            inside,
            1,
            0.95,
            0,
            0,
            glow,
          );
        for (let door = -2; door <= 2; door++)
          for (const side of [-1.5, 1.5])
            list.box(
              door * 11 + side,
              1.2,
              0,
              2.6,
              7.6,
              10.8,
              packed('#d5dade'),
            );
        list.slope(mid, 9.4, 0, long, 1.8, 9.8, packed('#e4e8ea'), 0.99, 0.72);
        if (nose) {
          list.slope(
            nose * 24.2,
            1,
            0,
            5.4,
            4.2,
            10.2,
            line,
            0.92,
            0.96,
            nose * -0.2,
          );
          list.slope(
            nose * 23.9,
            5.2,
            0,
            5,
            4.2,
            9.8,
            packed('#24384a'),
            0.5,
            0.9,
            nose * -1.2,
          );
          list.slope(
            nose * 22.6,
            9.4,
            0,
            3,
            1.6,
            8.8,
            packed('#e4e8ea'),
            0.7,
            0.72,
            nose * -0.6,
          );
        }
        for (const vent of [-13, 13])
          list.slope(vent, 11.2, 0, 13, 1.3, 5.6, steel, 0.94, 0.8);
        // The arm that takes power from the wire
        if (car === 1) {
          list.bar(-3, 11.2, 0, 1, 13, 0, 0.6, black);
          list.bar(1, 13, 0, -2, 15, 0, 0.6, black);
          list.box(-2, 15, 0, 0.8, 0.5, 8, black);
        }
        // White lights lead and red lights follow.
        const leads = i ? nose < 0 : nose > 0;
        if (nose)
          for (const side of [-3.4, 3.4])
            list.box(
              nose * 26.9,
              3,
              side,
              0.6,
              1.3,
              1.8,
              leads ? beam : red,
              0.4 + dark * 0.6,
            );
      }
      list.at(0, 0, 0);
      for (let window = -2; window <= 2; window++)
        list.light(
          x + (i ? 8 : -8),
          railway.height + 2,
          z + window * 30,
          16,
          amber,
          dark * 0.35,
        );
    });
  }

  function drawStreet(now: Now) {
    const { moment, seconds, dark, rain, person } = now;
    const { clock: hour } = moment;
    const rules = rulesFor(moment);
    list.at(0, 0, 0);
    for (const x of lampPosts)
      for (const z of [-188.4, -248])
        list.box(x, 22.4, z, 2, 0.9, 4, dark ? beam : steel, dark);

    // Signs change every few seconds.
    billboards.forEach(({ x, y, z, long, tall }, id) => {
      const show = Math.floor(seconds / 5 + id * 1.7);
      const color = neon[show % 4];
      const lit = 0.35 + dark * 0.65;
      list.at(x, y, z);
      list.box(0, -1, -0.6, long + 2, tall + 2, 1.2, black);
      list.box(0, 0, 0.3, long, tall, 1, color, lit);
      const beat = wrap(seconds + id, 5) / 5;
      const pop = neon[(show + 2) % 4];
      if (show % 3 === 0)
        for (let i = 0; i < 4; i++)
          list.box(
            -long * 0.36 + i * long * 0.24,
            1.5,
            1,
            long * 0.14,
            tall * (0.25 + 0.5 * Math.abs(Math.sin(beat * 6 + i))),
            0.8,
            pop,
            lit,
          );
      else if (show % 3 === 1) {
        list.box(
          -long * 0.2,
          tall * 0.25,
          1,
          tall * 0.5,
          tall * 0.5,
          0.8,
          white,
          lit,
        );
        for (let i = 0; i < 3; i++)
          list.box(
            long * 0.22,
            tall * (0.3 + i * 0.18),
            1,
            long * 0.3 * Math.min(1, beat * 4 - i * 0.6 + 0.2),
            1.6,
            0.8,
            black,
            0,
          );
      } else {
        list.box(
          (beat - 0.5) * long * 0.7,
          tall * 0.2,
          1,
          long * 0.22,
          tall * 0.6,
          0.8,
          white,
          lit,
        );
        list.box(0, 1.4, 1, long * 0.8, 1.4, 0.8, pop, lit);
      }
      list.light(0, -y + 0.4, 18, 24, color, dark * 0.5);
    });

    // Names on the mall and the station, lit after dark
    const bright = 0.25 + dark * 0.75;
    list.at(mall.x + 17, 44, mallFront + 1);
    list.box(0, 0, 0, 46, 14, 1.4, navy);
    write(now, 'MALL', mall.x + 17, 56, mallFront + 2, yellow, 2.2, bright);
    list.at(railway.sign, railway.height + 13, railway.to + 3);
    list.box(0, 0, 0, 44, 18, 1.4, navy);
    list.box(0, 0, 0.4, 44, 2, 1.4, yellow, bright);
    write(
      now,
      'MRT',
      railway.sign,
      railway.height + 29.6,
      railway.to + 4,
      white,
      2.4,
      bright,
    );
    list.at(mall.door, 1, mallFront + 9);
    list.light(0, 0, 4, 24, amber, dark * 0.9);
    const sale = tents[Math.floor(seconds / 6) % 5];
    for (const side of [-15, 15]) {
      list.box(
        side,
        14 + Math.sin(seconds * 2 + side) * 0.2,
        -5,
        5,
        20,
        0.8,
        sale,
      );
      list.box(side, 24, -4.6, 3, 3, 0.8, white, bright);
    }
    if (hour > 9 && hour < 22)
      person('guard', 9, {
        x: mall.door + 9,
        y: 1,
        z: mallFront + 9,
        heading: 3,
      });

    // Traffic lights at the crossing
    const stop = life.crossing();
    const { directed, lane: poured } = life.enforcers();
    const manned = directed && !rules.closed.length;
    // The lights only blink while enforcers direct the crossing.
    const blink = seconds % 1 < 0.5 ? 1 : 0;
    for (const [x, z] of [
      [crossing - 15, -183],
      [crossing + 15, -255],
    ]) {
      list.at(x, 0, z);
      const green = packed('#3fd07a');
      list.tube(0, 0, 0, 1.2, 14, 1.2, black);
      list.box(0, 13, 0, 2.8, 7.4, 2, black);
      for (const [y, color, on] of [
        [17.9, red, stop && !manned ? 1 : 0],
        [15.7, amber, manned ? blink : 0],
        [13.5, green, stop || manned ? 0 : 1],
      ] as const) {
        list.tube(0, y, 1.1, 1.9, 1.9, 0.5, color, 'z', 1, on);
        // A hood keeps the sun off each light.
        list.box(0, y + 1.8, 1.6, 2, 0.3, 1.2, black);
      }
      list.light(
        0,
        16,
        1,
        7,
        manned ? amber : stop ? red : packed('#3fd07a'),
        (0.25 + dark * 0.5) * (manned ? blink : 1),
      );
    }

    // The flag goes up in the morning and comes down at sunset.
    const hoist = now.ease('flag', hour > 6 && hour < 18 ? 1 : 0, 5);
    const breeze = gust(159, -128, seconds);
    if (hoist > 0)
      for (let i = 0; i < 9; i++) {
        const y =
          6 +
          hoist * 34 +
          Math.sin(seconds * 4 - i * 0.7) * 0.18 * i * (1 + breeze);
        const reach = 0.3 + 0.7 * Math.min(1, hoist * 3);
        list.at(
          159 + i * 2 * reach,
          y,
          -128 + Math.sin(seconds * 3 - i * 0.6) * 0.3 * i * (1 + breeze),
        );
        list.box(1, 5, 0, 2.1, 5, 0.7, packed('#2456b8'));
        list.box(1, 0, 0, 2.1, 5, 0.7, packed('#cf2f3c'));
        if (i < 5)
          list.box(1, 5 - (4 - i), 0.2, 2.1, (5 - i) * 2 - 1, 0.7, white);
        if (i === 1) list.box(1, 4.2, 0.6, 1.8, 1.8, 0.7, yellow);
      }

    // Builders and the crane of the unfinished tower
    const busy = working(hour) * (1 - rain);
    const slew = Math.sin(seconds * 0.08) * (busy > 0 ? 1 : 0.2);
    list.at(crane.x, crane.y, crane.z);
    // An open mast: four legs with braces that zigzag up
    for (const px of [-1.4, 1.4])
      for (const pz of [-1.4, 1.4]) list.box(px, 0, pz, 0.7, 40, 0.7, yellow);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1.4 : -1.4;
      list.bar(side, i * 5, 1.4, -side, i * 5 + 5, 1.4, 0.5, orange);
      list.bar(1.4, i * 5, side, 1.4, i * 5 + 5, -side, 0.5, orange);
    }
    // The load never hangs over the cars on EDSA.
    const turn = -2.1 + slew * 0.9;
    const [ax, az] = [Math.cos(turn), Math.sin(turn)];
    list.tube(0, 40, 0, 5, 2, 5, steel);
    list.slope(ax * 3, 42, az * 3, 4, 5, 4, packed('#dfe9ee'), 0.8, 0.8);
    // The jib in front, the counterweight behind and the cables that hold both
    const arm = (
      from: number,
      low: number,
      to: number,
      high: number,
      size: number,
      color: number,
    ) =>
      list.bar(ax * from, low, az * from, ax * to, high, az * to, size, color);
    arm(-22, 44.6, 62, 44.6, 1.9, yellow);
    arm(2, 48.6, 60, 46.4, 1.3, yellow);
    for (let i = 0; i < 10; i++) {
      const at = 2 + i * 6;
      arm(at, 45, at + 3, 48 - (at + 3) * 0.036, 0.5, orange);
      arm(at + 3, 48 - (at + 3) * 0.036, at + 6, 45, 0.5, orange);
    }
    arm(0, 42, 0, 56, 1.6, yellow);
    arm(0, 56, 40, 47, 0.4, black);
    arm(0, 56, -20, 46, 0.4, black);
    list.box(ax * -20, 40.6, az * -20, 5, 5, 5, packed('#8d8a86'));
    const reach = 34 + Math.sin(seconds * 0.11) * 16;
    const drop = 26 + Math.sin(seconds * 0.17) * 12;
    const [hx, hz] = [ax * reach, az * reach];
    list.box(hx, 45, hz, 3, 1, 3, steel);
    list.box(hx, 45 - drop, hz, 0.4, drop, 0.4, black);
    // Steel beams hang from a sling.
    for (const end of [-3.4, 3.4])
      list.bar(hx + end, 42.4 - drop, hz, hx, 45 - drop, hz, 0.3, black);
    for (const side of [-0.8, 0.8])
      list.box(hx, 41.2 - drop, hz + side, 10, 1.2, 1.2, orange);
    if (dark > 0 && wrap(seconds, 1.6) < 0.8) {
      list.ball(0, 56, 0, 2.2, 2.2, 2.2, red, 1);
      list.at(56, 230, -300);
      list.ball(0, 0, 0, 2.8, 2.8, 2.8, red, 1);
    }
    for (let i = 0; i < 5 * busy; i++) {
      const x = 394 + i * 8;
      const y = 39.6 + (i % 3) * 27;
      person(
        'builder',
        i + 60,
        {
          x: x + Math.sin(seconds * 0.4 + i) * 3,
          y,
          z: -391,
          heading: 3,
        },
        'walk',
        steps(seconds, i, 0.7),
        // The hoist in the middle of the tower brings them up.
        {
          way: [
            [410, 26, -404],
            [410, y, -404],
          ],
        },
      );
    }

    // In heavy traffic, each lane has an enforcer. One lets a lane pour through
    // while the others hold theirs. They stand on a painted box to be seen.
    for (const [id, z] of [-252, -224, -214, -186].entries()) {
      const go = poured === id;
      const x = crossing + (id < 2 ? 11 : -11);
      list.at(x, 0, z);
      list.tube(0, 0, 0, 5.6, 1.7, 5.6, white);
      list.tube(0, 1.7, 0, 5.2, 1.7, 5.2, red);
      if (manned)
        person(
          'enforcer',
          id + 20,
          { x, y: 3.4, z, heading: id < 2 ? 0 : 1 },
          go ? 'direct' : 'halt',
          seconds * (go ? 1.3 : 0),
        );
    }
    // Others help along the avenue.
    const help = (who: number, x: number, z: number, heading: 1 | 3) =>
      person(
        'enforcer',
        who,
        { x, y: 1, z, heading },
        Math.sin(seconds * 1.3 + who) > -0.2 ? 'cheer' : 'stand',
        seconds * 0.6,
      );
    if (
      traffic(hour) * rules.traffic > 0.7 ||
      rules.block ||
      rules.closed.length
    ) {
      if (!manned) help(5, crossing + 26, ayala.median, 3);
      help(6, 440, -184, 1);
    }
    if (rules.block) help(7, 232, -187, 1);

    // Coffee and lunch under the umbrellas
    const waiting = walkers(hour) * rules.crowd;
    for (const [i, { x, z }] of cafe.entries())
      for (const side of [-1, 1]) {
        // Each table changes hands at its own time.
        const guest = Math.floor(seconds / 47 + chance(i * 5 + side + 3));
        if (chance(i * 5 + side + guest * 7) < waiting * 1.2)
          person(
            side > 0 ? 'office' : 'casual',
            3000 + i * 2 + side + (guest % 9) * 20,
            { x: x + side * 6, y: 1, z: z + 2, heading: side > 0 ? 1 : 0 },
            'sit',
          );
      }
    list.at(0, 0, 0);
    for (const { x, z } of cafe) list.light(x, 1, z + 4, 17, amber, dark * 0.5);

    // The food market on the side street
    const open = Math.min(1, waiting * 1.5);
    for (let i = 0; i < 9; i++) {
      const z = -286 - i * 20;
      const side = i % 2;
      const x = side ? market.right - 9 : market.left + 5;
      const cloth = tents[i % 5];
      list.at(x, 0.4, z);
      for (const px of [-6, 6])
        for (const pz of [-5, 5]) list.tube(px, 0, pz, 0.7, 10, 0.7, steel);
      // A peaked tent with a straight edge below the roof
      list.box(0, 9.4, 0, 14.4, 1.2, 12.4, white);
      list.slope(0, 10.6, 0, 15, 5.4, 13, cloth, 0.04, 0.04);
      list.box(0, 0, 2, 12, 4.4, 4, wood);
      const wanted = open > 0.15 + chance(i) * 0.1;
      const out = now.ease('market' + i, wanted ? 1 : 0, Infinity);
      const here =
        (wanted || out > 0) &&
        person('casual', i + 640, { x, y: 0.4, z: z - 2.4, heading: 3 });
      // Goods come out one by one and are packed away at night.
      const goods = now.ease('market' + i, wanted && here ? 1 : 0, 5) * 5;
      list.at(x, 0.4, z);
      for (let good = 0; good < goods; good++)
        list.slope(
          -4.6 + good * 2.3,
          4.4,
          2,
          2,
          1.6 * Math.min(1, goods - good),
          2.8,
          tents[(good + i) % 5],
          0.5,
          0.5,
        );
      list.light(0, 1, 5, 15, amber, dark * 0.15 * goods);
    }
  }

  function drawPark(now: Now) {
    const { moment, seconds, dark, rain, person } = now;
    const { clock: hour, plan } = moment;
    const rules = rulesFor(moment);
    for (const { kind, x, z } of stalls) {
      // The stage needs the lawn behind the first two carts.
      const place = plan.event === 'concert' && x < 200 ? x - 88 : x;
      const open = stallHours[kind](hour) * (kind === 'juice' ? 1 - rain : 1);
      drawStall(now, kind, place, z, open > 0.5);
    }

    const picnic = picnics(hour) * rules.picnics;
    for (const [id, group] of groups.entries())
      drawPicnic(now, id, group, picnic > group.order);

    // Someone is always resting on a bench.
    for (const [i, x] of [70, 150, 292].entries()) {
      const guest = Math.floor(seconds / 41 + i * 0.37);
      if (chance(i + guest) > 0.3 && rain < 0.3 && dark < 0.9)
        person(
          i % 2 ? 'elder' : 'student',
          i + 4000 + (guest % 9) * 10,
          { x: x + 2, y: 1.4, z: -149, heading: 3 },
          'sit',
        );
    }

    // Ice cream comes by in the afternoon.
    if (hour > 13 && hour < 17.6 && rain < 0.3) {
      const cart: Prop = ({ x, z }, here) => {
        list.at(x - 10, 1, z);
        list.slope(0, 2, 0, 11, 5.6, 5, white, 1.16, 1.15);
        list.box(0, 5.2, 0, 12.8, 1.2, 6.1, red);
        for (const [side, color] of [
          [-3.8, yellow],
          [0, packed('#8a4fb0')],
          [3.8, packed('#5b382a')],
        ]) {
          list.tube(side, 7.6, 0, 3.2, here ? 0.8 : 1.4, 3.2, steel);
          // The lids come off when it sells.
          if (here) list.ball(side, 7.2, 0, 2.6, 2.4, 2.6, color);
          else list.ball(side, 8.6, 0, 1, 0.9, 1, black);
        }
        for (const side of [-3.4, 3.4])
          list.tube(-2, 0, side, 4.6, 4.6, 0.7, black, 'z');
        list.tube(4.4, 0, 0, 2, 2, 0.7, black, 'z');
        for (const side of [-2.4, 2.4])
          list.bar(6, 6.4, side, 9, 7.4, side, 0.6, wood);
        list.tube(-6, 7, 0, 0.6, 9, 0.6, steel);
        list.tube(-2, 14, 0, 14, 3.4, 14, packed('#2f7fc4'), 'y', 0.08);
      };
      const here = person(
        'casual',
        671,
        { x: 246, y: 1, z: -114, heading: 1 },
        'stand',
        0,
        { prop: cart, cart: true },
      );
      if (here)
        for (let i = 0; i < 3; i++)
          person('child', 672 + i, {
            x: 230 + i * 6,
            y: 1,
            z: -105,
            heading: 2,
          });
    }

    // The guard makes sure that nobody flies a kite.
    if (chase(moment) === undefined) {
      const round = wrap(seconds * 7, 480);
      const back = round > 240;
      person(
        'guard',
        2,
        {
          x: 60 + (back ? 480 - round : round),
          y: 1,
          z: -20,
          heading: back ? 1 : 0,
        },
        'walk',
        steps(seconds, 0),
      );
    }

    // Lamps along the park path
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 50;
      list.at(x, 1, paths);
      list.tube(0, 0, 0, 1.8, 1.4, 1.8, black, 'y', 0.6);
      list.tube(0, 1.2, 0, 0.9, 8, 0.9, black);
      list.ball(0, 9, 0, 2.6, 2.8, 2.6, beam, dark);
      list.tube(0, 11.6, 0, 2.2, 0.8, 2.2, black, 'y', 0.2);
      list.light(0, 0.4, 3, 26, amber, dark * 0.65);
    }
  }
  const paths = -131;

  /**
   * A family walks in with a rolled blanket and a basket. They spread it, sit
   * down and eat, then pack everything before they go home.
   */
  function drawPicnic(
    now: Now,
    id: number,
    { x, z }: { x: number; z: number },
    wanted: boolean,
  ) {
    const { person, ease } = now;
    const name = 'picnic' + id;
    const cloth = [red, packed('#3f8fd0'), packed('#3fa866')][id % 3];
    let laid = ease(name, wanted ? 1 : 0, Infinity);
    if (!wanted && laid <= 0) return;
    const bring: Prop = (at, here) => {
      if (here) return;
      list.at(at.x, at.y, at.z, at.heading);
      list.tube(1.6, 3.4, 2.6, 7, 1.8, 1.8, cloth, 'x');
      drawBasket(0.6, 2, -3.4, 1);
    };
    // Whoever carries the blanket sits down last.
    const sitting = laid >= 0.7 ? 'sit' : 'stand';
    const seats = [
      [-9, -3, 0],
      [-2, -7, 3],
      [9, 2, 1],
      [4, 7, 2],
    ] as const;
    let leader = false;
    for (const [i, [dx, dz, heading]] of seats.entries()) {
      const here = person(
        i % 3 === 2 ? 'child' : 'casual',
        id * 10 + i + 5000,
        { x: x + dx, y: 1, z: z + dz, heading },
        sitting,
        0,
        i ? undefined : { prop: bring },
      );
      if (!i) leader = here;
    }
    laid = ease(name, wanted && leader ? 1 : 0, 4);
    if (laid <= 0) return;
    // It unrolls from the left. Food comes out of the basket after that.
    const wide = Math.min(1, laid / 0.6) * 20;
    list.at(x, 1, z);
    for (let i = 0; i * 4 < wide; i++)
      for (let j = 0; j < 3; j++) {
        const long = Math.min(4, wide - i * 4);
        list.box(
          -10 + i * 4 + long / 2,
          0,
          -4 + j * 4,
          long,
          0.4,
          4,
          (i + j) % 2 ? white : cloth,
        );
      }
    // The roll gets thinner as it goes.
    const roll = 1.8 - wide * 0.09;
    if (roll > 0) list.tube(-10 + wide, 0, 0, roll, roll, 12, cloth, 'z');
    drawBasket(-3, 0.4, 1, Math.min(1, laid * 6));
    const food = Math.max(0, (laid - 0.7) / 0.3);
    if (food <= 0) return;
    list.tube(3, 0.4, -1, 2.6 * food, 0.5, 2.6 * food, white, 'y', 1.3);
    list.ball(3, 0.7, -1, 2.2 * food, 1.5 * food, 2.2 * food, orange);
    list.tube(6, 0.4, 2, 1.4, 2 * food, 1.4, packed('#5fb0e0'));
    list.tube(6, 0.4 + 2 * food, 2, 1.4, 0.9 * food, 1.4, white, 'y', 0.4);
  }

  /** Someone on the back of a friend, high above the water */
  function drawRide({ list }: Now, at: Walker, who: number) {
    const { x, y, z, heading, slant = 0 } = at;
    const [fx, fz] = [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ][heading];
    const [ahead, right] = [Math.cos(slant), Math.sin(slant)];
    drawPerson(
      list,
      dressed('student', who + 0.5),
      {
        x: x - (fx * ahead - fz * right) * 1.9,
        y: y + 3.4,
        z: z - (fx * right + fz * ahead) * 1.9,
        heading,
        slant,
      },
      'sit',
    );
  }

  /** Two people push a car with a drowned engine out of the flood. */
  function drawPushers(now: Now) {
    const mover = life.towed();
    if (!mover) return;
    const back = placeOf(life.lanes[3], mover.along);
    pushers.forEach((who, i) => {
      const side = i ? 1 : -1;
      now.person(
        'casual',
        who,
        { x: back.x - 4.6, y: 0, z: back.z + side * 2.6, heading: 0 },
        mover.speed > 0.5 ? 'push' : 'stand',
        mover.along / 7 + i * 0.5,
        {
          // Out of the car, around it and back in
          way: [
            [back.x + 10, -4, back.z + side * 2],
            [back.x + 10, 0, back.z + side * 6],
            [back.x - 4, 0, back.z + side * 6],
          ],
        },
      );
    });
  }

  /** A woven basket with a handle over it */
  function drawBasket(x: number, y: number, z: number, size: number) {
    const weave = packed('#c98f52');
    list.slope(x, y, z, 3.4, 2 * size, 2.4, weave, 1.2, 1.2);
    if (size < 1) return;
    list.bar(x - 1.9, y + 2, z, x, y + 3.6, z, 0.4, wood);
    list.bar(x, y + 3.6, z, x + 1.9, y + 2, z, 0.4, wood);
  }

  /** Describes one moment. The same list is used again for the next one. */
  function draw(total: number, seconds: number) {
    const moment = momentAt(plans, total, tempo);
    const rain = rainfall(moment);
    const { clock: hour } = moment;
    const dark = Math.max(darkness(hour), rain * 0.3);
    const sun = heat(moment);
    const cover: Now['cover'] = (role, who) => coverOf(role, who, rain, sun);
    list.clear();
    const { crowd } = life;
    crowd.begin();
    const passed = Math.min(0.5, Math.max(0, seconds - before));
    before = seconds;
    const { barred } = rulesFor(moment);
    const open = (who: number) =>
      Math.max(shelter(who, rain), shelter(who, sun));
    const now: Now = {
      list,
      moment,
      seconds,
      dark,
      rain,
      cover,
      festive: decorated,
      dressed,
      open,
      road: life.road,
      resident: life.resident,
      ease(key, goal, long) {
        const from = eased.get(key) ?? 0;
        if (long === Infinity) return crowd.isFresh() ? goal : from;
        const reach = crowd.isFresh() ? 1 : passed / long;
        const to = from + Math.min(reach, Math.max(-reach, goal - from));
        eased.set(key, to);
        return to;
      },
      person(role, who, { x, y = 0, z, heading = 0 }, pose, phase, extra) {
        const place = { x, y, z, heading };
        const key = role + who;
        if (!crowd.hold({ key, role, who, place, ...extra }, barred))
          return false;
        if (!extra?.hide)
          drawPerson(
            list,
            dressed(role, who),
            place,
            pose,
            phase,
            extra?.cart ? undefined : cover(role, who),
            who,
            open(who),
          );
        extra?.prop?.(place, true);
        return true;
      },
    };
    drawStreet(now);
    drawPark(now);
    // A few loose leaves catch the same wind as the flag. Shrink at both ends.
    for (let i = 0; i < 22; i++) {
      const age = wrap(
        seconds * (0.12 + chance(i) * 0.05) + chance(131 + i),
        1,
      );
      const z = -143 + chance(i + 33) * 53;
      const x =
        44 + chance(i + 87) * 244 + age * 55 + 4 * Math.sin(age * 13 + i);
      const size =
        1.6 * Math.sin(age * Math.PI) * gust(x, z, seconds) * (1 - rain);
      if (size < 0.1) continue;
      list.at(
        x,
        1 + (1 - age) * (17 + 2 * Math.sin(age * 19 + i)),
        z + 6 * Math.sin(age * 9 + i),
      );
      list.box(
        0,
        0,
        0,
        size * 1.8,
        size * (0.3 + Math.abs(Math.cos(age * 22 + i))),
        size,
        i % 2 ? 0xce9130 : 0x95ae32,
      );
    }
    drawHomes(now);
    drawTrains(now);
    drawRoadwork(now);
    drawConcert(now);
    drawMarathon(now);
    drawFiesta(now);
    drawCarFree(now);
    drawChristmas(now);
    drawPuddles(now);
    drawFlood(now);
    drawUnderpass(now, life.drained());
    drawMovers(now);
    drawPushers(now);
    drawEncounters(now);
    drawRain(now);
    crowd.end();
    list.at(0, 0, 0);
    return {
      moment,
      list,
      hour,
      dark,
      rain,
      colors: colorsAt(hour, rain),
      seconds,
      /** Goes up when the picture jumps to another moment */
      cut,
    };
  }

  return {
    city,
    draw,
    life,
    step: (seconds: number, total: number) =>
      life.step(seconds, momentAt(plans, total, tempo)),
    settle(total: number) {
      cut++;
      eased.clear();
      life.settle(momentAt(plans, total, tempo));
    },
    /** Takes the choices from Settings. Settle afterward to show them. */
    configure(options: WallpaperOptions, still = isHeld(options)) {
      plans = choose(calendar, options, still);
      tempo = {
        pace:
          options.time === 'clock'
            ? 0
            : (Number(options.minutes) * 60) / parts.length,
        held: still,
        busy: options.streets === 'calm' ? 0.4 : 1,
      };
      const lights =
        options.christmas === 'season' ? festive : options.christmas === 'on';
      if (lights !== decorated) wardrobe.clear();
      decorated = lights;
    },
    plan: (day: number) => plans(day),
    /** Changes when another day would need another picture. */
    scene(total: number) {
      const moment = momentAt(plans, total, tempo);
      const { event, stage, before, patched } = moment.plan;
      return [
        event,
        stage,
        before,
        patched,
        rainfall(moment),
        underpass(moment),
      ].join();
    },
  };
}
export type World = ReturnType<typeof createWorld>;
export type View = ReturnType<World['draw']>;
