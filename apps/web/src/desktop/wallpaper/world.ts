import {
  choose,
  createCalendar,
  heat,
  momentAt,
  rainfall,
  rulesFor,
  type Calendar,
} from './calendar.ts';
import {
  chase,
  drawCarFree,
  drawChristmas,
  drawConcert,
  drawEncounters,
  drawFiesta,
  drawFlood,
  drawMarathon,
  drawRain,
  drawRoadwork,
} from './events.ts';
import { drawHomes } from './homes.ts';
import {
  createLife,
  picnics,
  placeOf,
  stallHours,
  sweepers,
  traffic,
  trainAt,
  walkers,
  working,
} from './life.ts';
import { poseOf, type Prop } from './crowd.ts';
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

const geared: Role[] = ['dogStroller', 'dogWalker', 'taho', 'cyclist'];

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
    for (const lane of life.lanes)
      for (const mover of lane.movers) {
        const { kind, along, long, braking, stalled, shift } = mover;
        const place = placeOf(lane, along + long / 2);
        if (lane.use === 'drive' || lane.use === 'filter') {
          if (place.z < -900) continue;
          place.z += shift;
          drawVehicle(list, kind as Vehicle, mover.seed, place, {
            dark,
            braking,
            seconds,
            hazard: stalled,
            wet: rain > 0.3,
          });
          if (stalled) {
            // Smoke over a vehicle that will not start
            list.at(place.x + long / 2 - 6, 8, place.z);
            for (let puff = 0; puff < 8; puff++) {
              const age = wrap(seconds * 0.5 + puff / 8, 1);
              const size = 1.4 + age * 5;
              list.box(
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
      const wear = dressed(role, who);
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
          z: -183,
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
        list.box(0, 0.6, 0, 54, 4.4, 10.4, white);
        list.box(0, 2, 0, 54.3, 1.4, 10.7, packed('#2f6fb8'));
        list.box(
          0,
          5,
          0,
          53,
          4,
          10.2,
          dark > 0.2 ? packed('#ffe2a4') : packed('#3a5266'),
          dark * lit,
        );
        for (let door = -2; door <= 2; door++)
          list.box(door * 11, 1, 0, 3, 8.4, 10.8, packed('#d5dade'));
        list.box(0, 9, 0, 54, 1.8, 10, packed('#e4e8ea'));
        for (const vent of [-14, 14])
          list.box(vent, 10.8, 0, 14, 1.4, 6, steel);
        if (car === 1) list.box(0, 12.2, 0, 3, 1, 9, black);
        if (car === (i ? 0 : 2))
          list.box(i ? -27.3 : 27.3, 3, 0, 0.8, 1.6, 7, beam, 0.4 + dark * 0.6);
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
      for (const z of [-185, -253])
        list.box(x, 20.8, z, 2.4, 1, 4, dark ? beam : steel, dark);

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
    list.at(railway.sign, railway.height + 13, railway.to + 1);
    list.box(0, 0, 0, 44, 18, 1.4, navy);
    list.box(0, 0, 0.4, 44, 2, 1.4, yellow, bright);
    write(
      now,
      'MRT',
      railway.sign,
      railway.height + 29.6,
      railway.to + 2,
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
      list.box(0, 0, 0, 1, 15, 1, black);
      list.box(0, 13, 0, 2.6, 7, 2.6, black);
      list.box(0, 17.4, 1.2, 1.8, 1.8, 0.8, red, stop && !manned ? 1 : 0);
      list.box(0, 15.7, 1.2, 1.8, 1.5, 0.8, amber, manned ? blink : 0);
      list.box(
        0,
        14,
        1.2,
        1.8,
        1.8,
        0.8,
        packed('#3fd07a'),
        stop || manned ? 0 : 1,
      );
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
    if (hoist > 0)
      for (let i = 0; i < 9; i++) {
        const y = 6 + hoist * 34 + Math.sin(seconds * 4 - i * 0.7) * 0.18 * i;
        const reach = 0.3 + 0.7 * Math.min(1, hoist * 3);
        list.at(
          159 + i * 2 * reach,
          y,
          -128 + Math.sin(seconds * 3 - i * 0.6) * 0.3 * i,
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
    for (let i = 0; i < 8; i++)
      list.box(0, i * 5, 0, 3, 4, 3, i % 2 ? yellow : orange);
    list.box(0, 40, 0, 5, 5, 5, yellow);
    for (let i = -4; i < 13; i++)
      list.box(
        Math.cos(slew * 1.1) * i * 5,
        45 + (i % 2) * 0.6,
        Math.sin(slew * 1.1) * i * 5,
        5,
        1.8,
        2.4,
        i % 2 ? yellow : orange,
      );
    const reach = 34 + Math.sin(seconds * 0.11) * 16;
    const drop = 26 + Math.sin(seconds * 0.17) * 12;
    list.box(
      Math.cos(slew * 1.1) * reach,
      45 - drop,
      Math.sin(slew * 1.1) * reach,
      0.6,
      drop,
      0.6,
      black,
    );
    list.box(
      Math.cos(slew * 1.1) * reach,
      42 - drop,
      Math.sin(slew * 1.1) * reach,
      9,
      2.4,
      3,
      steel,
    );
    if (dark > 0 && wrap(seconds, 1.6) < 0.8) {
      list.box(0, 46.8, 0, 2, 2, 2, red, 1);
      list.at(56, 230, -300);
      list.box(0, 0, 0, 2.6, 2.4, 2.6, red, 1);
    }
    for (let i = 0; i < 5 * busy; i++) {
      const x = 394 + i * 8;
      const y = 39.6 + (i % 3) * 27;
      person(
        'builder',
        i + 60,
        { x: x + Math.sin(seconds * 0.4 + i) * 3, y, z: -386, heading: 3 },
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
      list.box(0, 0, 0, 5, 1.6, 5, white);
      list.box(0, 1.6, 0, 5, 1.8, 5, red);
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
        for (const pz of [-5, 5]) list.box(px, 0, pz, 0.7, 10, 0.7, steel);
      list.box(0, 10, 0, 15, 1.4, 13, cloth);
      list.box(0, 11.4, 0, 10, 1.6, 8.6, white);
      list.box(0, 13, 0, 5, 1.4, 4.6, cloth);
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
        list.box(
          -4.6 + good * 2.3,
          4.4,
          2,
          1.7,
          1.4 * Math.min(1, goods - good),
          2.4,
          tents[(good + i) % 5],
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
        list.box(0, 1.6, 0, 13, 6, 6, white);
        list.box(0, 3.4, 0, 13.3, 1.6, 6.3, red);
        for (const side of [-3.6, 0, 3.6])
          list.box(
            side,
            7.6,
            0,
            2.6,
            here ? 2 : 0.6,
            2.6,
            [yellow, packed('#8a4fb0'), packed('#5b382a')][
              Math.round((side + 3.6) / 3.6)
            ],
          );
        for (const side of [-4, 4]) list.box(side, 0, 2.6, 3, 3, 1, black);
        list.box(7, 6, 0, 0.6, 9, 0.6, steel);
        list.box(6, 15, 0, 14, 1, 12, packed('#2f7fc4'));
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
      list.box(0, 0, 0, 0.9, 9, 0.9, black);
      list.box(0, 9, 0, 2.4, 2.4, 2.4, beam, dark);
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
      list.box(1.6, 3.4, 2.6, 7, 1.8, 1.8, cloth);
      list.box(0.6, 2, -3.2, 3.6, 2.6, 2.6, packed('#c98f52'));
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
    if (roll > 0) list.box(-10 + wide, 0, 0, roll, roll, 12, cloth);
    list.box(-3, 0.4, 1, 4, 2.4 * Math.min(1, laid * 6), 3, packed('#c98f52'));
    const food = Math.max(0, (laid - 0.7) / 0.3);
    if (food <= 0) return;
    list.box(3, 0.4, -1, 3 * food, 0.8, 3 * food, white);
    list.box(3, 1.2, -1, 2 * food, 0.8, 2 * food, orange);
    list.box(6, 0.4, 2, 1.4, 2.4 * food, 1.4, packed('#5fb0e0'));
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
    drawHomes(now);
    drawTrains(now);
    drawRoadwork(now);
    drawConcert(now);
    drawMarathon(now);
    drawFiesta(now);
    drawCarFree(now);
    drawChristmas(now);
    drawFlood(now);
    drawMovers(now);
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
      return [event, stage, before, patched, rainfall(moment)].join();
    },
  };
}
export type World = ReturnType<typeof createWorld>;
export type View = ReturnType<World['draw']>;
