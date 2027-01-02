import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rules } from '../../apps/web/src/office/rules.js';
import {
  brake,
  sparks,
  advance,
  bend,
  demand,
  createClock,
  cruise,
  district,
  daylight,
  demoRace,
  glimpse,
  ignite,
  legLength,
  newRace,
  merge,
  rivals,
  scoreOf,
  raceMessage,
  route,
  sine,
  speed,
  shift,
  steer,
  tick,
} from '../../apps/web/src/office/race.js';

/** Moves a race along and returns what happened. */
function drive(race, seconds) {
  const events = [];
  for (let i = Math.round(seconds / tick); i > 0; i--)
    events.push(...advance(race));
  return events;
}
/** A race without traffic, unless a test adds some. The first crash ends it. */
const empty = (changes) => ({
  ...newRace(),
  nextRow: 1000,
  lives: 1,
  ...changes,
});
/** Steers through the gap in the next row, as a careful driver would. */
function steerThrough(race) {
  // Potholes only slow him, and whoever has overtaken drives away.
  const cars = race.cars.filter(
    ({ z, kind, chasing }) =>
      z > -0.1 && kind !== 'pothole' && !(chasing && z > 0.15),
  );
  const next = Math.min(...cars.map(({ z }) => z));
  const row = cars.filter(({ z }) => z < next + 0.05);
  if (!row.length) return;
  // He sees where everyone is, and the stripe in the lane a rival aims for.
  const aims = ({ lane, target }, to) => Math.abs((target ?? lane) - to) < 0.55;
  const open = [-1, 0, 1].filter((lane) => !row.some((car) => aims(car, lane)));
  assert.ok(open.length, 'one lane stays open');
  const clear = open.filter(
    (lane) =>
      !row.some((car) => car.z < 0.79 && Math.abs(car.lane - lane) < 0.65),
  );
  const [to] = (clear.length ? clear : open).sort(
    (a, b) => Math.abs(a - race.x) - Math.abs(b - race.x),
  );
  // Center early to allow for momentum.
  const gap = to - race.x - race.velocity * 0.065;
  steer(race, Math.abs(gap) < 0.16 ? 0 : Math.sign(gap) * 90);
}
/** A race in which this rival or event is next. */
const next = (card, changes) => ({
  ...newRace(),
  lives: 1,
  calm: 0,
  deck: [card],
  pace: 0.6,
  gear: 3,
  nextRow: 0,
  ...changes,
});
/** Moves on until something is true. `x` holds Hammy in a lane. */
function until(race, done, x) {
  const events = [];
  for (let i = 0; i < 6000; i++) {
    if (done(race, events)) return events;
    if (x !== undefined) Object.assign(race, { x, velocity: 0 });
    events.push(...advance(race));
  }
  assert.fail('it never happened');
}
const types = (events) => events.map(({ type }) => type);

test('steering is continuous, limited by the road and neutral near center', () => {
  const race = empty();
  steer(race, 4);
  drive(race, 0.02);
  assert.equal(race.x, 0);
  steer(race, -45);
  drive(race, 0.3);
  steer(race, 0);
  drive(race, 0.02);
  assert.ok(race.x < -0.35 && race.x > -0.6);
  steer(race, -180);
  assert.equal(race.angle, -90);
  drive(race, 0.8);
  assert.equal(race.x, -1);
  steer(race, 180);
  assert.equal(race.angle, 90);
  steer(race, 12.6);
  steer(race, NaN);
  assert.equal(race.angle, 13);
  steer(race, -0.3);
  assert.ok(Object.is(race.angle, 0));
});

test('hitting a car ends the race and freezes the score', () => {
  const race = empty({ cars: [{ id: 7, lane: 0, z: 0.2 }] });
  let last = 0,
    events;
  while (!race.over) {
    events = advance(race);
    assert.ok(race.distance > last);
    last = race.distance;
    assert.ok(race.seconds < 2);
  }
  assert.deepEqual(events, [{ type: 'crash', car: 7, rival: undefined }]);
  const score = scoreOf(race);
  assert.deepEqual(advance(race), []);
  steer(race, 90);
  assert.equal(scoreOf(race), score);
  assert.equal(race.angle, 0);

  // The same car passes safely in the next lane.
  const safe = empty({ cars: [{ id: 7, lane: 1, z: 0.2 }] });
  const passes = drive(safe, 2.5).filter(({ type }) => type === 'pass');
  assert.equal(safe.over, false);
  assert.deepEqual(
    passes.map(({ car }) => car),
    [7],
  );
});

test('traffic speeds up but a careful driver can always get through', () => {
  const pace = (distance, gear) => cruise({ ...newRace(), distance, gear });
  const fastest = { ...newRace(), distance: 99, arrivals: 40, gear: 6 };
  assert.equal(cruise(fastest) * 180, rules.later.top);
  // Nitro would close the last gap there, so it adds nothing.
  assert.equal(
    speed({ ...fastest, pace: cruise(fastest), boost: 1 }),
    cruise(fastest),
  );
  assert.ok(pace(1, 1) > pace(0, 1));
  assert.equal(pace(36, 6), pace(50, 6));
  // Later legs get faster, up to a limit.
  const late = (arrivals) => cruise({ ...newRace(), distance: 99, arrivals });
  assert.equal(late(0), late(rules.later.legs));
  assert.ok(late(10) > late(8));
  assert.equal(late(30), late(rules.later.end));
  // Then the road wins, sooner or later.
  assert.ok(late(60) > late(50) && late(50) > late(40));
  for (let seed = 1; seed <= 20; seed++) {
    const race = newRace({ seed });
    shift(race, 6);
    while (race.seconds < 120) {
      steerThrough(race);
      // A slow device steers once every 0.04 seconds.
      for (let i = 0; i < 5; i++) advance(race);
      assert.equal(race.lives, 3, `seed ${seed} at ${race.seconds}`);
    }
  }
});

test('three hearts forgive two crashes, and nothing hits Hammy right after one', () => {
  const wall = (id) => ({ id, lane: 0, z: 0.11, kind: 'bus' });
  const race = empty({
    lives: 3,
    pace: 0.6,
    gear: 3,
    boost: 1,
    cars: [wall(1)],
  });
  const [hit] = drive(race, 0.1);
  assert.deepEqual(hit, { type: 'hit', car: 1, rival: undefined });
  assert.equal(race.lives, 2);
  assert.equal(race.boost, 0);
  assert.ok(race.pace < 0.4);
  assert.equal(raceMessage(race), 'Ouch! 2 hearts left');
  race.cars = [wall(2)];
  assert.ok(!drive(race, 1).some(({ type }) => type === 'hit'));
  drive(race, rules.lives.safe);
  race.cars = [wall(3)];
  drive(race, 0.1);
  assert.equal(raceMessage(race), 'Ouch! Last heart');
  // A heart on the road gives one back, and never more than three.
  for (const lives of [2, 3, 3]) {
    race.items = [{ lane: 0, z: 0.001, heart: true }];
    Object.assign(race, { x: 0, velocity: 0, cars: [] });
    assert.ok(drive(race, 0.05).some(({ type }) => type === 'heart'));
    assert.equal(race.lives, lives);
  }
  Object.assign(race, { lives: 1, safe: 0, cars: [wall(4)] });
  assert.equal(drive(race, 0.1).at(-1).type, 'crash');
  assert.ok(race.over);
});

test('the hardest level leaves one lane open and a checkpoint to clear', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const race = newRace({ seed });
    // From level 28 the road is as fast as it gets before the end.
    Object.assign(race, { arrivals: 27, distance: 27.01 * legLength });
    shift(race, 6);
    while (race.arrivals < rules.later.end) {
      steerThrough(race);
      for (let i = 0; i < 5; i++) advance(race);
      assert.equal(race.lives, 3, `seed ${seed} at ${race.seconds}`);
    }
  }
  // Third gear stays below the limit at every level, also across a new one.
  for (let arrivals = 0; arrivals <= 40; arrivals++) {
    const distance = (arrivals + 0.9) * legLength;
    const race = next('checkpoint', { arrivals, distance, gear: 3 });
    race.pace = cruise(race);
    const events = until(
      race,
      (_, seen) => seen.some(({ type }) => /cleared|speeding|crash/.test(type)),
      // Nobody in the way.
      (race.safe = 99) && 0,
    );
    assert.ok(types(events).includes('cleared'), 'level ' + (arrivals + 1));
  }
});

test('the stripe comes early enough to see it and to leave, at every level', () => {
  for (const level of [0, 7, 15, 28, 40])
    for (const gear of [1, 3, 6])
      for (const rival of [...Object.keys(rivals), 'Police'])
        for (let seed = 1; seed <= 4; seed++) {
          const race = newRace({ seed });
          Object.assign(race, {
            arrivals: level,
            distance: level * legLength + 0.01,
            gear,
            calm: 99,
            nextRow: 0,
            rematch: { rival },
          });
          race.pace = cruise(race);
          let own, warned, left;
          while (!own || own.z > 0.1) {
            race.safe = 1;
            for (const { type, car } of advance(race)) {
              const last = race.cars.find(({ id }) => id === car);
              if (type !== 'block' || last.plan.length) continue;
              own = last;
              warned = race.seconds;
            }
            race.cars = race.cars.filter((car) => car.rival);
            // He leaves once, as a person would. Some follow him.
            if (!own || left || race.seconds < warned + 0.3) continue;
            left = true;
            const { target } = own;
            race.x = own.end === 'straddle' ? -2 * target : target ? 0 : 1;
          }
          const time = race.seconds - warned;
          assert.ok(time > 0.6, `${rival} ${own.end} at ${level}: ${time}`);
        }
});

test('a race starts with something to do, and announces it', () => {
  let late = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const race = newRace({ seed, launch: true });
    race.safe = 99;
    const seen = [];
    while (race.seconds < 9) seen.push(...types(advance(race)));
    assert.ok(seen.includes('pass'), 'there is traffic, seed ' + seed);
    if (!seen.some((type) => /notice|block|throw|horn|siren/.test(type)))
      late++;
  }
  assert.ok(late <= 2, late + ' of 40 were quiet');
});

test('a gear multiplies points once the car has its speed', () => {
  const coin = (changes) => {
    const items = [{ lane: 0, z: 0.001, coin: true }];
    return drive(empty({ items, ...changes }), 0.02)[0].points;
  };
  const fast = cruise({ ...newRace(), gear: 6 });
  assert.equal(coin({ gear: 6, pace: fast }), 28);
  // Shifting up just before an award earns nothing more.
  assert.equal(coin({ gear: 6, pace: cruise(newRace()) }), 10);
  assert.equal(coin({ gear: 1, pace: fast }), 10);
});

test('each lap brings more, and fewer hearts', () => {
  const on = (lap) => {
    const race = newRace();
    Object.assign(race, { arrivals: 5 * lap, calm: 0, nextRow: 0 });
    advance(race);
    return race;
  };
  const cards = [0, 1, 2, 3].map((lap) => on(lap).deck.length + 1);
  assert.deepEqual(cards, [12, 14, 16, 18]);
  // Two lanes of jeepneys, with a gap that moves over once.
  const fiesta = next('fiesta');
  advance(fiesta);
  assert.equal(fiesta.cars.length, 12);
  const gaps = [0, 3].map((row) => {
    const shut = fiesta.cars.slice(2 * row, 2 * row + 2);
    return [-1, 0, 1].find((lane) => !shut.some((car) => car.lane === lane));
  });
  assert.equal(Math.abs(gaps[0] - gaps[1]), 1);
  until(fiesta, () => fiesta.notices[0]?.z < 1.6, gaps[0]);
  assert.match(raceMessage(fiesta), /^Jeepney fiesta!/);
  // The police, a VIP and the police again, who never attack.
  const motorcade = next('motorcade');
  until(motorcade, () => motorcade.cars.some(({ rival }) => rival), 0);
  assert.match(raceMessage(motorcade), /VIP/);
  // Carabaos leave one lane, and then the one beside it.
  const herd = next('crossing');
  advance(herd);
  const [first, second] = [0, 2].map((i) =>
    [-1, 0, 1].find(
      (lane) => !herd.cars.slice(i, i + 2).some((car) => car.lane === lane),
    ),
  );
  assert.equal(Math.abs(first - second), 1);
  until(herd, () => herd.notices[0]?.z < 1.6, first);
  assert.match(raceMessage(herd), /^Carabao crossing!/);
  const arrival = empty({
    arrivals: 4,
    distance: 5 * legLength - 0.001,
    pace: 0.5,
  });
  drive(arrival, 0.05);
  assert.match(raceMessage(arrival), /^City .* Lap 2$/);
});

test('a lost heart is always news, also during a fight', () => {
  const race = next('Nico', { lives: 3 });
  const own = () => race.cars.find(({ rival }) => rival);
  until(race, () => own()?.target != null, 0);
  race.cars.push({ id: 99, lane: 0, z: 0.11, kind: 'bus' });
  until(race, (_, seen) => types(seen).includes('hit'), 0);
  for (const wait of [0, 0.3, 0.35, 0.02, 0.02, 0.02]) {
    drive(race, wait);
    assert.ok(raceMessage(race).length, 'there is always something to say');
    if (race.seconds < race.news.at + 0.6)
      assert.match(raceMessage(race), /^Ouch!/);
  }
  const police = { rival: 'Police', z: 0.5, patience: 1, target: 0, plan: [] };
  const say = (end) => raceMessage(empty({ cars: [{ ...police, end }] }));
  assert.match(say('brake'), /^The police brake center!/);
  assert.match(say('swipe'), /^The police swipe at center!/);
});

test('coins, rivals and quick legs pay, and higher gears pay more', () => {
  const race = empty({ items: [{ lane: 0, z: 0.001, coin: true }], pace: 0.5 });
  assert.deepEqual(drive(race, 0.05), [
    { type: 'coin', points: rules.points.coin },
  ]);
  assert.equal(race.bonus, rules.points.coin);
  const arrive = (seconds) => {
    const quick = empty({ distance: legLength - 0.001, pace: 0.5, seconds });
    quick.ticks = seconds * 120;
    return drive(quick, 0.05)[0].points;
  };
  assert.equal(arrive(12), rules.points.arrival);
  assert.ok(arrive(7) > arrive(9) && arrive(9) > arrive(12));
  assert.equal(arrive(1), rules.points.arrival + rules.haste.most);
});

test('the demo keeps the middle lane clear', () => {
  for (let t = 0; t < 30; t += 0.3)
    assert.ok(demoRace(t).cars.every(({ lane }) => lane !== 0));
});

test('steering builds speed immediately and carries momentum through a reversal', () => {
  const race = empty();
  steer(race, 90);
  drive(race, 1 / 60);
  const first = race.x;
  assert.ok(race.glide > 0);
  assert.ok(first > 0);
  drive(race, 1 / 60);
  assert.ok(race.x > 2 * first);
  const before = race.x;
  steer(race, -90);
  drive(race, 1 / 60);
  assert.ok(race.x > before);
  drive(race, 0.5);
  assert.equal(race.x, -1);
  assert.equal(race.velocity, 0);
});

/** A race while a key is down for this many seconds, and after. The wheel turns
 * as it does on the page. */
function press(race, side, seconds, after = 0.6) {
  let rim = side * 10;
  for (let i = 0; i < Math.round((seconds + after) / tick); i++) {
    if (i * tick < seconds) rim = Math.max(-90, Math.min(90, rim + side * 5));
    else rim = Math.sign(rim) * Math.max(0, Math.abs(rim) - 6);
    steer(race, rim);
    advance(race);
  }
  return race.x;
}

test('a press of the key ends in the middle of a lane, whatever its length', () => {
  for (const gear of [1, 3, 6]) {
    const from = (x) => {
      const race = empty({ x, gear });
      return Object.assign(race, { pace: cruise(race) });
    };
    for (let ms = 110; ms <= 220; ms += 10) {
      const end = press(from(-1), 1, ms / 1000);
      assert.ok(Math.abs(end) < 0.05, `gear ${gear}, ${ms} ms: ${end}`);
    }
    for (const ms of [330, 400])
      assert.ok(press(from(-1), 1, ms / 1000) > 0.95, `gear ${gear}, ${ms} ms`);
    // A tap only moves him a little, which makes close passes possible.
    const tap = press(from(0), 1, 0.05);
    assert.ok(tap > 0 && tap < 0.15, `gear ${gear}: ${tap}`);
  }
  // It gives up in time for a sharp bend to push him wide.
  const wide = empty({ distance: 2.5, gear: 6 });
  wide.pace = cruise(wide);
  press(wide, 1, 0.15, 0);
  while (wide.distance < 3.4) advance(wide);
  assert.equal(wide.goal, null);
});

test('nitro waits in the tank until the driver fires it', () => {
  const { tank, boost } = rules;
  const race = empty({ tank: 0, items: [{ lane: 0, z: 0.001, ramp: false }] }),
    miss = empty({ tank: 0, items: [{ lane: 1, z: 0.001, ramp: false }] });
  assert.equal(ignite(race), false);
  assert.deepEqual(drive(race, 0.5), [{ type: 'bolt' }]);
  assert.match(raceMessage(race), /^Nitro! 1 ready to fire$/);
  assert.deepEqual(drive(miss, 0.5), []);
  assert.deepEqual([race.tank, miss.tank], [tank.charge, 0]);
  assert.equal(race.boost, 0);
  const before = speed(race);
  assert.equal(ignite(race), true);
  assert.equal(ignite(race), false);
  assert.equal(race.tank, 0);
  assert.ok(speed(race) > before * 1.2);
  drive(race, 0.5);
  drive(miss, 0.5);
  // It multiplies points too.
  assert.equal(race.worth, boost.worth * miss.worth);
  assert.ok(scoreOf(race) > scoreOf(miss));
  drive(race, boost.seconds);
  assert.equal(race.boost, 0);
  assert.equal(race.worth, miss.worth);

  // A second charge adds to the first.
  const two = empty({ tank: 2 * tank.charge });
  ignite(two);
  ignite(two);
  assert.equal(two.boost, 2 * boost.seconds);
  // A full tank pays points instead.
  const full = empty({
    tank: tank.most,
    items: [{ lane: 0, z: 0.001, ramp: false }],
  });
  assert.deepEqual(drive(full, 0.5), [
    { type: 'bolt', points: rules.points.full },
  ]);
  assert.equal(full.tank, tank.most);
  assert.equal(ignite({ ...full, over: true }), false);
});

test('close passes, jumps and a slipstream fill the tank', () => {
  const car = { id: 1, lane: 0, z: 0.05, kind: 'sedan' };
  const filled = (changes) => {
    const race = empty({ tank: 0, pace: 0.5, ...structuredClone(changes) });
    drive(race, 0.6);
    return race.tank;
  };
  assert.equal(filled({ x: 0.7, cars: [car] }), rules.tank.close);
  assert.equal(filled({ x: 1, cars: [car] }), 0);
  assert.equal(filled({ air: 0.7, cars: [car] }), rules.tank.jump);
  // Right behind a car, and not beside it, behind a barrier or in the air.
  const ahead = { id: 1, lane: 0, z: 0.85, kind: 'bus' };
  const towed = filled({ cars: [ahead] });
  assert.ok(towed > 5 && towed < 30, 'filled ' + towed);
  for (const changes of [
    { x: 1, cars: [ahead] },
    { cars: [{ ...ahead, kind: 'barrier' }] },
    { air: 1, cars: [ahead] },
  ])
    assert.equal(filled(changes), 0);
});

test('nitro leaves a rival behind before its last move, and only from beside it', () => {
  const duel = (x, changes) => {
    const race = next('Joy', { pace: 0.7 });
    until(
      race,
      () =>
        race.cars.some(({ rival, z, chasing }) => rival && !chasing && z < 0.8),
      x,
    );
    const rival = race.cars.find((car) => car.rival);
    Object.assign(rival, { lane: -1, target: null, left: null }, changes);
    race.items = [];
    race.tank = rules.tank.charge;
    ignite(race);
    return { race, rival };
  };
  const { race, rival } = duel(1);
  const events = until(
    race,
    (_, seen) => seen.some(({ type, rival }) => type === 'pass' && rival),
    1,
  );
  assert.equal(types(events).includes('block'), false);
  const { points, dust } = events.find((event) => event.rival === 'Joy');
  assert.equal(dust, true);
  assert.equal(
    points,
    Math.round((rules.points.rival + rules.points.dust) * race.worth),
  );
  assert.ok(rival.z < 0);
  // Not from right behind it, and not once the red stripe shows.
  for (const [x, changes] of [
    [-1, {}],
    [1, { plan: [], target: 0, goal: 0, until: 99 }],
  ]) {
    const { race, rival } = duel(x, changes);
    advance(race);
    assert.ok(!rival.dust);
  }
});

test('a ramp clears its truck even at full boost, then collisions resume', () => {
  const race = empty({
    distance: 40,
    gear: 6,
    pace: 1,
    boost: 1,
    items: [{ lane: 0, z: 0.01, ramp: true }],
    cars: [
      { id: 1, lane: 0, z: 0.23, kind: 'truck' },
      { id: 2, lane: 0, z: 0.72 },
    ],
  });
  drive(race, 2 / 60);
  assert.ok(race.air > 0);
  while (race.air && !race.over) advance(race);
  assert.equal(race.over, false);
  drive(race, 1.2);
  assert.equal(race.over, true);
});

test('a centered wheel can cross two lanes at full boost on a slow device', () => {
  const race = empty({
    distance: 40,
    gear: 6,
    pace: 1,
    x: -1,
    boost: 1,
    cars: [
      { id: 1, lane: -1, z: 0.58 },
      { id: 2, lane: 0, z: 0.58 },
    ],
  });
  steer(race, 10);
  for (let i = 0; i < 15; i++) {
    steer(race, race.angle + 600 * 0.04);
    for (let j = 0; j < 5; j++) advance(race);
  }
  assert.equal(race.over, false);
  assert.equal(race.x, 1);
});

test('the mirror tracks overtaken traffic and eventually clears it', () => {
  const truck = { id: 1, lane: 1, z: 0.1, paint: 2, kind: 'truck' };
  const race = empty({ cars: [truck] });
  drive(race, 2);
  assert.equal(race.cars[0], truck);
  assert.ok(truck.z < -0.15);
  assert.ok(demoRace(0).cars.some((car) => car.z < -0.15));
  drive(race, 6);
  assert.equal(race.cars.length, 0);
});

test('curves pull outward but steering inward works', () => {
  for (const [distance, edge] of [
    [71.73, -1],
    [5, 1],
  ]) {
    const race = empty({ distance, boost: 1, gear: 6, pace: 1 });
    advance(race);
    assert.equal(Math.sign(race.x), edge);
    race.x = edge;
    steer(race, -edge * 90);
    drive(race, 0.3);
    assert.ok(race.x * edge < 0);
  }
});

test('one fleet cycle includes every vehicle and every fourth row has a pothole', () => {
  const race = { ...newRace(), calm: 99 };
  const kinds = new Set();
  for (let row = 1; row <= 12; row++) {
    race.nextRow = 0;
    race.cars = [];
    advance(race);
    const [first, ...others] = race.cars;
    if (row % 4 === 0) assert.equal(first.kind, 'pothole');
    else kinds.add(first.kind);
    for (const { kind } of others) kinds.add(kind);
  }
  assert.deepEqual(
    kinds,
    new Set([
      'truck',
      'bus',
      'taxi',
      'motorcycle',
      'jeepney',
      'tricycle',
      'pickup',
      'suv',
      'sedan',
    ]),
  );
});

test('a pothole cancels nitro and slows the car once unless dodged or jumped', () => {
  for (const [x, air] of [
    [0, 0],
    [1, 0],
    [0, 0.5],
  ]) {
    const race = empty({
      pace: 0.3,
      x,
      air,
      boost: 1,
      cars: [{ id: 3, lane: 0, z: 0.001, kind: 'pothole' }],
    });
    const events = drive(race, 1 / 60);
    assert.equal(race.over, false);
    if (x || air) {
      assert.ok(race.boost > 0);
      assert.equal(race.bump, 0);
      assert.deepEqual(events, []);
    } else {
      assert.equal(race.boost, 0);
      assert.deepEqual(events, [{ type: 'pothole', car: 3 }]);
      assert.ok(speed(race) < cruise(race));
      assert.deepEqual(drive(race, 46 / 60), []);
      assert.ok(Math.abs(speed(race) - cruise(race)) < 0.001);
    }
  }
});

test('a motorcycle needs less clearance than a bus', () => {
  for (const kind of ['motorcycle', 'bus']) {
    const race = empty({ x: 0.42, cars: [{ id: 1, lane: 0, z: 0.01, kind }] });
    advance(race);
    assert.equal(race.over, kind === 'bus');
  }
});

test('traffic drives along, while potholes stay on the road', () => {
  const at = (kind) => ({ id: 1, lane: 1, z: 2, kind });
  const race = empty({ x: -1, pace: 0.6, cars: [at('sedan'), at('pothole')] });
  const { distance } = race;
  drive(race, 1);
  const [sedan, pothole] = race.cars;
  assert.ok(Math.abs(2 - pothole.z - (race.distance - distance)) < 1e-9);
  const ahead = (rules.traffic.speed / 180) * 1;
  assert.ok(Math.abs(sedan.z - pothole.z - ahead) < 1e-9);
  // Hammy always gains on it, also after a pothole in first gear.
  const slow = empty({ x: -1, pace: 0.1, bump: 1, cars: [at('bus')] });
  advance(slow);
  assert.ok(slow.cars[0].z < 2);
});

test('a slow car crosses the road slowly, and bends push a fast one harder', () => {
  const moved = (pace) => {
    const race = empty({ pace, gear: 1 });
    steer(race, 45);
    drive(race, 0.15);
    return race.x;
  };
  assert.ok(moved(1) > 1.3 * moved(0.2));
  const pushed = (pace) => {
    const race = empty({ pace, distance: 2.8 });
    while (race.distance < 2.9) advance(race);
    return Math.abs(race.x);
  };
  assert.ok(pushed(0.9) > 2 * pushed(0.35));
});

test('a centered wheel settles into the nearest lane, except in a fast bend', () => {
  for (const [from, lane] of [
    [0.3, 0],
    [0.7, 1],
    [-0.35, 0],
  ]) {
    const race = empty({ x: from, pace: 0.4, rules });
    while (race.distance < 1.2) advance(race);
    assert.ok(Math.abs(race.x - lane) < 0.1, `${from} ends at ${race.x}`);
    // It never takes the wheel from the driver.
    const held = empty({ x: from, pace: 0.4 });
    steer(held, 30);
    drive(held, 0.5);
    assert.ok(held.x > from);
  }
  const bend = (gear) => {
    const race = empty({ distance: 2.5, pace: cruise(empty({ gear })), gear });
    while (race.distance < 3.4) advance(race);
    return Math.abs(race.x);
  };
  assert.ok(bend(1) < 0.25, 'first gear holds its lane');
  assert.ok(bend(6) > 0.4, 'sixth runs wide');
});

test('clipping a car scrapes past it once, and a second knock ends the run', () => {
  const bus = (id, z) => ({ id, lane: 0, z, kind: 'bus' });
  const clip = (...cars) => empty({ x: 0.5, pace: 0.4, boost: 1, cars });
  const race = clip(bus(1, 0.101));
  // Holding the wheel against the bus only slides along it.
  steer(race, -30);
  const events = drive(race, 1);
  assert.deepEqual(
    events.map(({ type }) => type),
    ['scrape', 'pass'],
  );
  assert.equal(race.over, false);
  assert.equal(race.boost, 0);
  assert.ok(race.pace < cruise(race));
  const twice = clip(bus(1, 0.101), bus(2, 0.35));
  while (!twice.over && twice.seconds < 3) {
    twice.x = 0.5;
    advance(twice);
  }
  assert.ok(twice.over);
  // Once he has calmed down, the next one is a first again.
  const later = clip(bus(1, 0.101));
  drive(later, rules.scrape.seconds + 0.1);
  Object.assign(later, { x: 0.5, velocity: 0, cars: [bus(2, 0.101)] });
  assert.equal(drive(later, 0.1)[0].type, 'scrape');
  assert.equal(later.over, false);
});

test('close passes pay more in a row, and a wide berth pays nothing', () => {
  const pass = (race, x) => {
    Object.assign(race, { x, velocity: 0, distance: 0 });
    race.cars = [{ id: 9, lane: 0, z: 0.05, kind: 'sedan' }];
    return drive(race, 0.9).filter(({ type }) => type === 'close');
  };
  const race = empty({ pace: 0.4 });
  assert.deepEqual(pass(race, 1), []);
  for (let streak = 1; streak <= 10; streak++) {
    const row = Math.min(rules.streak.most, streak);
    const points = rules.points.close * row;
    const before = race.bonus;
    assert.deepEqual(pass(race, 0.7), [
      { type: 'close', car: 9, points, streak: row, jumped: false },
    ]);
    assert.equal(race.bonus, before + points);
  }
  assert.match(raceMessage(race), /Close one! \+320 · 8 in a row/);
  race.cars = [];
  drive(race, rules.streak.seconds);
  assert.equal(pass(race, 0.7)[0].streak, 1);
  // Leaving the lane at the last moment counts too.
  const dodge = empty({
    pace: 0.5,
    cars: [{ id: 3, lane: 0, z: 0.26, kind: 'sedan' }],
  });
  advance(dodge);
  steer(dodge, 90);
  assert.ok(drive(dodge, 2).some(({ type }) => type === 'close'));
});

test('ignition launches in first, all six gears accelerate and downshifting slows gradually', () => {
  const race = empty();
  assert.equal(speed(race), 0);
  for (let gear = 1; gear <= 6; gear++) {
    const before = speed(race);
    shift(race, gear);
    assert.equal(speed(race), before);
    advance(race);
    assert.ok(speed(race) > before && speed(race) < cruise(race));
    drive(race, 1);
  }
  shift(race, 7);
  assert.equal(race.gear, 6);
  const fast = speed(race);
  shift(race, 0);
  assert.equal(race.gear, 1);
  advance(race);
  assert.ok(speed(race) < fast && speed(race) > 0.8);
  drive(race, 1.7);
  assert.ok(speed(race) < 0.46);
  race.over = true;
  shift(race, 5);
  assert.equal(race.gear, 1);
});

test('ignition pulls away slowly and merges before reaching traffic', () => {
  const race = newRace({ launch: true });
  assert.equal(raceMessage(race), 'Go!');
  assert.equal(merge(race), 1);
  steer(race, -90);
  drive(race, 0.5);
  assert.equal(race.x, 1);
  assert.ok(speed(race) > 0 && speed(race) * 180 < 16);
  steer(race, 0);
  drive(race, 2);
  assert.equal(merge(race), 0);
  assert.equal(race.x, 1);
  assert.equal(raceMessage(race), '');
  // The merge took two seconds, and there are 1.5 more to look around.
  const first = race.cars[0].id;
  while (race.cars.some(({ id, z }) => id === first && z > 0.1)) advance(race);
  assert.ok(race.seconds > 3.5, 'traffic after ' + race.seconds);
});

test('districts follow distance, including the approach and the mirror', () => {
  const route = ['city', 'farm', 'town', 'beach', 'mountain'];
  assert.equal(district(-1), 'city');
  for (let i = 0; i < 10; i++) {
    const start = i * legLength;
    assert.equal(district(start + 0.001), route[i % 5]);
    assert.equal(district(start + legLength - 0.01), route[i % 5]);
    assert.equal(district(start + legLength + 0.1), route[(i + 1) % 5]);
  }
});
test('light starts in the selected period and blends on race time', () => {
  const periods = ['morning', 'day', 'sunset', 'night'];
  periods.forEach((period, i) => {
    assert.equal(daylight(period, 0).from, i);
    assert.equal(daylight(period, 16).mix, 0);
    assert.ok(Math.abs(daylight(period, 25).mix - 0.5) < 0.0001);
    assert.equal(daylight(period, 30).from, (i + 1) % 4);
    assert.deepEqual(daylight(period, 120), daylight(period, 0));
  });
});

test('each 15 km leg pays once and raises the difficulty', () => {
  // A slow leg, so that nothing is paid for speed.
  const race = empty({ distance: legLength / 2, legSince: -60 });
  assert.deepEqual(route(newRace()), { next: 'Rice fields', km: 15 });
  assert.equal(route(race).km, 7.5);
  race.distance = legLength - 0.001;
  race.pace = 0.3;
  const before = scoreOf(race);
  const pressure = cruise(race);
  assert.deepEqual(drive(race, 1 / 60), [
    { type: 'arrival', leg: 1, points: 100 },
  ]);
  assert.ok(scoreOf(race) <= before + 101);
  assert.equal(race.arrivals, 1);
  assert.equal(raceMessage(race), 'Rice fields +100 · Level 2');
  assert.deepEqual(route(race), { next: 'Town', km: 15 });
  assert.ok(cruise(race) > pressure);
  assert.deepEqual(drive(race, 80 / 60), []);
  assert.equal(scoreOf(race), Math.floor(race.earned) + 100);
  assert.doesNotMatch(raceMessage(race), /Level/);
  for (let i = 1; i <= 30; i++)
    assert.equal(route({ distance: i * legLength }).km, 15);
});

test('every rival drops everything, then commits before collision range', () => {
  for (const [name, { kind, line, drops, ends, moves }] of Object.entries(
    rivals,
  ))
    for (let seed = 1; seed <= 12; seed++) {
      const race = next(name, { seed, pace: 1, gear: 6 });
      race.chances = newRace({ seed }).chances;
      const own = () => race.cars.find(({ rival }) => rival);
      const events = until(race, own, 0);
      // The road belongs to the two of them.
      race.nextRow = 1000;
      const car = own();
      assert.equal(car.kind, kind);
      assert.ok(ends.includes(car.end));
      assert.ok(car.plan.every((move) => [...moves, 'throw'].includes(move)));
      assert.match(raceMessage(race), new RegExp(name));
      assert.ok(raceMessage(race).includes(line));
      if (car.chasing) assert.equal(events.at(-1).type, 'horn');
      events.push(...until(race, () => !car.plan.length, 0));
      assert.equal(
        types(events).filter((type) => type === 'throw').length,
        drops,
      );
      events.push(...until(race, () => car.z < 0.5 && !car.chasing, 0));
      const last = events.findLast(({ type }) => type === 'block');
      assert.deepEqual(last, { type: 'block', car: car.id, rival: name });
      assert.ok(types(events).lastIndexOf('throw') < events.indexOf(last));
      // A lane warning outranks any other news.
      race.bump = 0.1;
      assert.match(
        raceMessage(race),
        / (blocks|brakes|swipes at) center| takes two lanes/,
      );
      const { lane } = car;
      until(race, () => car.z < 0.13, 0);
      assert.equal(car.lane, lane);
      race.x = car.end === 'straddle' ? -2 * lane : lane > 0 ? -1 : 1;
      until(race, () => car.z < -0.1, race.x);
      assert.match(raceMessage(race), /Passed .* \+\d+|Close one|Flew over/);
    }
});

test('a rival that chases Hammy finds another way past, or stays behind', () => {
  const race = next('Kamote', { rematch: { rival: 'Kamote', end: 'block' } });
  const own = () => race.cars.find(({ rival }) => rival);
  const events = until(race, own, 0);
  assert.equal(events.at(-1).type, 'horn');
  const car = own();
  assert.equal(car.end, 'brake', 'it ends the second round differently');
  assert.ok(car.z < -1);
  assert.match(raceMessage(race), /^Kamote is right behind you!/);
  // It starts in the middle behind Hammy, and goes around him.
  const passing = until(race, () => car.z > 0.2, 0);
  assert.ok(types(passing).includes('overtake'));
  assert.ok(Math.abs(car.lane) > 0.9);
  assert.equal(race.over, false);

  // Whoever keeps closing its lane holds it off, once.
  const closed = next('Kamote', { rematch: { rival: 'Kamote' } });
  let held, bonus;
  for (let i = 0; i < 6000 && !held; i++) {
    const behind = closed.cars.find(({ rival }) => rival);
    if (behind?.z > -0.6) closed.x = behind.lane;
    bonus = closed.bonus;
    held = advance(closed).find(({ type }) => type === 'hold');
  }
  assert.ok(held.points >= rules.points.hold);
  assert.equal(closed.bonus, bonus + held.points);
  assert.match(raceMessage(closed), /Kept Kamote behind! \+\d+/);
  until(closed, () => !closed.cars.some(({ rival }) => rival), 0);
});

test('rivals feint, take two lanes, swipe and answer a dodge', () => {
  const rival = (changes) => ({
    id: 5,
    lane: 1,
    start: 1,
    z: 0.79,
    kind: 'suv',
    rival: 'Zigzag',
    target: null,
    drops: 0,
    plan: [],
    left: null,
    end: 'block',
    lock: 0.8,
    patience: 1,
    ...changes,
  });
  const meet = (changes, x = 0) => {
    const race = empty({ pace: 0.6, gear: 3, x, cars: [rival(changes)] });
    return [race, race.cars[0]];
  };
  // A feint warns like a block, and then it aims for Hammy's new lane.
  const [feint, liar] = meet({ plan: ['feint'] });
  advance(feint);
  assert.match(raceMessage(feint), /blocks center/);
  until(feint, () => !liar.plan.length, -1);
  until(feint, () => liar.z < 0.5, -1);
  assert.equal(liar.target, -1);

  const [wide, bus] = meet({ kind: 'bus', rival: 'Bert', end: 'straddle' }, 1);
  until(wide, () => bus.z < 0.5, 1);
  assert.equal(bus.lane, 0.5);
  assert.equal(raceMessage(wide).split(' · ')[0], 'Bert takes two lanes!');
  until(wide, () => bus.z < -0.2, -1);
  assert.equal(wide.over, false);

  // A swipe comes from the side and only pushes.
  const [swipe, taxi] = meet({ kind: 'taxi', rival: 'Nico', end: 'swipe' });
  const events = until(swipe, () => taxi.z < -0.2);
  assert.equal(swipe.over, false);
  assert.ok(types(events).includes('scrape'));
  const [away, other] = meet({ kind: 'taxi', rival: 'Nico', end: 'swipe' });
  until(away, () => other.z < 0.5, 0);
  assert.ok(!types(until(away, () => other.z < -0.2, -1)).includes('scrape'));

  // Some follow the first dodge, and nobody follows the second.
  const [dodge, stubborn] = meet({ counters: true });
  until(dodge, () => stubborn.target === 0, 0);
  until(dodge, () => stubborn.target === -1, -1);
  const z = stubborn.z;
  until(dodge, () => stubborn.z < 0.3, 0);
  assert.ok(z > 0.55);
  assert.equal(stubborn.lane, -1);
});

test('a traffic jam slows Hammy down and its gap moves by one lane at most', () => {
  const race = next('jam', { gear: 6, pace: 1 });
  const events = until(race, () => race.notices[0]?.z < 1.6);
  assert.equal(events.at(-1).type, 'notice');
  assert.equal(events.at(-1).what, 'jam');
  assert.match(raceMessage(race), /Traffic jam/);
  const gaps = new Map();
  let fastest = 0;
  until(race, () => {
    steerThrough(race);
    if (race.notices[0]?.z < 0) {
      race.tank = rules.tank.most;
      if (!race.boost) ignite(race);
      fastest = Math.max(fastest, race.notices[0].z < -1 ? speed(race) : 0);
    }
    for (const { jam, lane, z } of race.cars)
      if (jam && z > 2.3)
        gaps.set(race.spawned, [...(gaps.get(race.spawned) ?? []), lane]);
    return !race.notices.some(({ what }) => what === 'jam');
  });
  const open = [...gaps.values()].map((taken) =>
    [-1, 0, 1].find((lane) => !taken.includes(lane)),
  );
  assert.ok(open.length >= 5);
  for (let i = 1; i < open.length; i++)
    assert.ok(Math.abs(open[i] - open[i - 1]) <= 1);
  assert.ok(fastest > 0 && fastest * 180 <= rules.jam.speed + 1, 'with nitro');
  drive(race, 1.5);
  assert.ok(race.pace * 180 > rules.jam.speed, 'then he speeds up again');
});

test('road works close one side, and a cone only slows Hammy down', () => {
  const race = next('works');
  until(race, () => race.notices[0]?.z < 1.6, 0);
  const { side } = race.notices[0];
  assert.match(raceMessage(race), side > 0 ? /Keep left/ : /Keep right/);
  const closed = race.cars.filter(({ kind }) => /barrier|roller/.test(kind));
  assert.equal(closed.length, 3);
  assert.ok(closed.every(({ lane }) => lane === side));
  // They stay where they are on the road.
  const [barrier] = closed;
  const at = race.distance + barrier.z;
  const safe = structuredClone(race);
  until(race, () => race.over, side);
  assert.ok(Math.abs(race.distance + barrier.z - at) < 1e-6);
  const events = until(
    safe,
    () => !safe.notices.some(({ what }) => what === 'works'),
    side * 0.3,
  );
  assert.ok(events.some(({ drop }) => drop === 'cone'));
  assert.equal(raceMessage(safe).includes('undefined'), false);
  assert.equal(safe.over, false);
});

/** At the start of a long bend to the right, with the road to himself. */
const corner = (changes) => {
  const race = empty({
    gear: 3,
    calm: 99,
    arrivals: 4,
    nextRow: 99,
    ...changes,
  });
  race.pace = cruise(race);
  race.distance = 18.1;
  until(race, () => bend(race.distance) > 0.15);
  return Object.assign(race, { x: 0, velocity: 0, goal: null });
};
/** Holds the handbrake until `done` says so, and lets go. */
const driftUntil = (race, done) => {
  brake(race, true);
  const before = until(race, () => done(race));
  brake(race, false);
  return [...before, ...advance(race)];
};

test('a drift heats up in a bend, and letting go pays by its sparks', () => {
  const paid = [1, 2, 3].map((tier) => {
    const race = corner();
    const events = driftUntil(race, () => sparks(race) === tier);
    assert.deepEqual(types(events), ['slide', 'drift']);
    const { points } = events.at(-1);
    assert.equal(points, Math.round(rules.points.drift[tier - 1] * 1.6));
    assert.equal(
      race.tank,
      rules.tank.start + rules.tank.drift[tier - 1],
      'the tank fills',
    );
    assert.match(raceMessage(race), /rift! \+\d+$/);
    assert.equal(race.heat, 0);
    return points;
  });
  assert.ok(paid[0] < paid[1] && paid[1] < paid[2]);
  // Too short for sparks, and on a straight, nothing happens.
  const short = corner();
  assert.deepEqual(types(driftUntil(short, () => short.heat > 0.1)), ['slide']);
  assert.equal(short.bonus, 0);
  const straight = empty({ gear: 3, pace: 0.6, nextRow: 99, calm: 99 });
  brake(straight, true);
  drive(straight, 0.5);
  assert.equal(straight.drift, 0);
});

test('a drift pulls Hammy in where the bend pushes him out', () => {
  const aside = (held, angle = 0) => {
    const race = corner({ gear: 6 });
    brake(race, held);
    steer(race, angle);
    until(race, () => bend(race.distance) < 0.12);
    return race.x;
  };
  const out = aside(false),
    inward = aside(true);
  assert.ok(out < -0.5 && inward > 0.5, out + ' and ' + inward);
  // Steering against it holds the line.
  assert.ok(aside(true, -25) < inward - 0.3);
  // Then the car catches itself in the middle of a lane.
  const race = corner({ gear: 6 });
  driftUntil(race, () => race.x > 0.6);
  drive(race, 0.4);
  assert.ok(Math.abs(race.x - 1) < 0.06, 'ends at ' + race.x);
});

test('holding a drift for too long, or a knock, loses it', () => {
  const race = corner();
  const pace = race.pace;
  brake(race, true);
  const events = until(race, (_, seen) =>
    seen.some(({ type }) => type === 'slip'),
  );
  assert.deepEqual(types(events), ['slide', 'slip']);
  assert.ok(race.pace < pace * 0.85);
  assert.equal(race.bonus, 0);
  assert.equal(race.tank, rules.tank.start);
  assert.equal(raceMessage(race), 'Let go before the bend ends!');
  assert.ok(bend(race.distance) < rules.drift.end, 'there was time to let go');
  const shaken = corner();
  brake(shaken, true);
  until(shaken, () => sparks(shaken) === 1);
  shaken.items = [{ drop: 'can', lane: Math.round(shaken.x), z: 0.02 }];
  shaken.x = Math.round(shaken.x);
  drive(shaken, 0.1);
  assert.equal(shaken.heat, 0);
  assert.equal(shaken.drift, 0);
  // The last crash ends it as well.
  const over = corner({ lives: 1 });
  brake(over, true);
  until(over, () => sparks(over) === 1);
  over.cars = [{ id: 1, lane: over.x, z: 0.05, kind: 'sedan' }];
  drive(over, 0.2);
  assert.deepEqual([over.over, over.drift, sparks(over)], [true, 0, 0]);
});

test('a drift keeps close passes going, and is none itself', () => {
  const race = corner({ streak: 3, streakLeft: 4 });
  driftUntil(race, () => sparks(race) === 1);
  assert.equal(race.streak, 3);
  assert.ok(race.streakLeft > rules.streak.seconds - 0.1);
});

test('a sharp bend pays by the gear Hammy slows down from', () => {
  // In third from the start, down from sixth in time, and not at all.
  const through = (gear, later, leg = 1, held = false) => {
    const race = empty({
      arrivals: leg - 1,
      distance: leg * legLength - 0.01,
      gear,
      calm: 99,
      nextRow: 99,
    });
    race.pace = cruise(race);
    const ahead = () => race.notices.find(({ what }) => what === 'bend');
    until(race, () => ahead()?.z < 1.6);
    assert.match(raceMessage(race), /^Sharp bend! Gear 3 or drift$/);
    const { z, side } = ahead();
    shift(race, later);
    brake(race, held === true);
    const turn = bend(race.distance + z) * side;
    const events = until(race, (_, seen) => {
      // A tap just before the line
      if (held === 'tap') brake(race, ahead()?.z < 0.02);
      return seen.some(({ type }) => type === 'bend' || type === 'wide');
    });
    return { ...events.at(-1), turn, side, message: raceMessage(race) };
  };
  const { bend: each } = rules.points;
  const [, , third, , , sixth] = rules.gearPoints;
  const calm = through(3, 3);
  assert.equal(calm.points, Math.round(each * third));
  assert.equal(calm.message, 'Clean bend! +' + calm.points);
  const late = through(6, 3);
  assert.equal(late.points, Math.round(each * sixth));
  const fast = through(6, 6);
  assert.equal(fast.type, 'wide');
  assert.equal(fast.points, 0);
  assert.equal(fast.message, 'Too fast for the bend!');
  // A drift gets him around at full speed.
  const slid = through(6, 6, 1, true);
  assert.equal(slid.type, 'bend');
  assert.equal(slid.points, late.points);
  // A tap on the handbrake does not count.
  assert.equal(through(6, 6, 1, 'tap').type, 'wide');
  // The arrows point the way the road turns, and the next one turns back.
  const back = through(3, 3, 3);
  assert.equal(calm.side, -back.side);
  for (const { turn } of [calm, back]) assert.ok(turn > 0.6, 'turns ' + turn);
  // At the last levels every gear still has a speed of its own.
  const top = { ...newRace(), arrivals: 40, distance: 165 };
  for (let gear = 2; gear <= 6; gear++)
    assert.ok(cruise(top, gear) > cruise(top, gear - 1) + 0.05);
});

test('what a bend or a checkpoint asks stays in view, whatever else happens', () => {
  const race = next('checkpoint', { gear: 6, pace: 0.9, boost: 1 });
  until(race, () => race.notices[0]?.z < 2.4, 0);
  assert.deepEqual(demand(race), { text: 'MAX 130', met: false });
  // A rival has the line below the road to itself, and not the picture.
  race.cars.push({
    id: 99,
    rival: 'Nico',
    z: 1,
    lane: 0,
    target: 0,
    plan: [],
    patience: 9,
    kind: 'taxi',
  });
  assert.match(raceMessage(race), /^Nico blocks center!/);
  assert.deepEqual(demand(race), { text: 'MAX 130', met: false });
  race.cars = [];
  race.boost = 0;
  shift(race, 3);
  until(race, () => demand(race).met, 0);

  const bent = empty({
    gear: 6,
    notices: [{ what: 'bend', z: 2, long: 0, side: 1 }],
  });
  bent.pace = cruise(bent);
  assert.deepEqual(demand(bent), { text: 'GEAR 3', met: false });
  shift(bent, 2);
  until(bent, () => demand(bent).met);
  assert.equal(demand(empty()), undefined);
});

test('whoever jumps over a row lands in a lane that stays open', () => {
  let ramps = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const race = newRace({ seed });
    race.calm = 99;
    while (race.rows < 24) {
      race.safe = 1;
      const { rows } = race;
      advance(race);
      if (race.rows === rows || race.rows % 4 !== 3) continue;
      const [ramp] = race.items.filter(({ ramp }) => ramp).slice(-1);
      const row = race.cars.filter(({ z }) => z > ramp.z + 0.4);
      assert.ok(row.length);
      assert.ok(row.every(({ lane }) => lane !== ramp.lane));
      ramps++;
    }
  }
  assert.ok(ramps > 100);
});

test('a checkpoint pays whoever slows down, and the police chase the others', () => {
  for (const [gear, pace, type] of [
    [2, 0.48, 'cleared'],
    [5, 0.85, 'speeding'],
  ]) {
    const race = next('checkpoint', { gear, pace });
    until(race, () => race.notices[0]?.z < 1.6, 0);
    assert.match(raceMessage(race), /Checkpoint! Stay under 130 km\/h/);
    // One lane is open at the first row, and the one beside it at the second.
    const rows = [0, 0.8].map((later) =>
      [-1, 0, 1].filter(
        (lane) =>
          !race.cars.some(
            (car) =>
              /post|barrier|patrol/.test(car.kind) &&
              car.lane === lane &&
              Math.abs(car.z - race.notices[0].z - later) < 0.1,
          ),
      ),
    );
    assert.deepEqual(
      rows.map(({ length }) => length),
      [1, 1],
    );
    assert.equal(Math.abs(rows[0][0] - rows[1][0]), 1);
    const { bonus } = race;
    const events = until(
      race,
      (_, seen) => types(seen).includes(type),
      rows[0][0],
    );
    // Braking earns what the gear before was worth.
    const points = type === 'cleared' ? rules.points.checkpoint * 1.3 : 0;
    assert.ok(events.some((event) => event.type === type));
    assert.ok(race.bonus >= bonus + points);
    if (!points) assert.equal(race.rematch.rival, 'Police');
  }
  const chased = next('jam', { rematch: { rival: 'Police' } });
  const events = until(chased, () => chased.cars.some(({ rival }) => rival), 0);
  assert.equal(events.at(-1).type, 'siren');
  assert.match(raceMessage(chased), /^The police are right behind you!/);
});

test('a police chase weaves past Hammy and leaves him alone', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const race = next('pursuit', { chances: newRace({ seed }).chances });
    const seen = new Set();
    const events = until(race, () => {
      steerThrough(race);
      for (const { rival, z } of race.cars)
        if (['Getaway', 'Police'].includes(rival) && z > 2) seen.add(rival);
      assert.equal(race.over, false);
      return seen.size > 1;
    });
    assert.ok(types(events).includes('siren'));
    assert.deepEqual(seen, new Set(['Getaway', 'Police']));
    assert.ok(!types(events).includes('scrape'));
  }
});

test('every rival and event turns up, in a different order each time', () => {
  const orders = new Set();
  for (let seed = 1; seed <= 4; seed++) {
    const race = newRace({ seed });
    shift(race, 4);
    const seen = new Set();
    until({ ...race }, () => true);
    while (race.seconds < 200) {
      steerThrough(race);
      for (const { type, what } of advance(race))
        if (type === 'notice') seen.add(what);
      for (const { rival } of race.cars) if (rival) seen.add(rival);
      assert.equal(race.lives, 3);
    }
    for (const name of [
      ...Object.keys(rivals),
      'jam',
      'works',
      'checkpoint',
      'Getaway',
    ])
      assert.ok(seen.has(name), name + ' with seed ' + seed);
    orders.add([...seen].join());
  }
  assert.equal(orders.size, 4);
});

test('what a rival drops slows Hammy for a moment, unless he dodges or jumps it', () => {
  const coconut = { lane: 0, z: 0.5, drop: 'coconut', rival: 'Joy', from: 1 };
  for (const [x, air] of [
    [0, 0],
    [1, 0],
    [0, 1],
  ]) {
    const race = empty({
      x,
      pace: 0.6,
      gear: 3,
      boost: 1,
      streak: 3,
      streakLeft: 9,
      items: [{ ...coconut, z: 0.02, flying: 0 }],
    });
    race.air = air;
    const events = drive(race, 0.05);
    const hit = !x && !air;
    assert.deepEqual(
      events,
      hit ? [{ type: 'litter', drop: 'coconut', rival: 'Joy' }] : [],
    );
    assert.equal(race.over, false);
    assert.equal(race.streak, hit ? 0 : 3);
    assert.equal(race.boost > 0, !hit);
    if (!hit) continue;
    assert.equal(raceMessage(race), 'Joy’s coconut! Slowing down');
    assert.ok(speed(race) < 0.7 * cruise(race));
    drive(race, rules.litter.seconds);
    assert.ok(speed(race) > 0.9 * cruise(race));
  }
  // It flies along with the traffic, then lies still on the road.
  const race = empty({ x: -1, pace: 0.6, gear: 3 });
  race.items = [{ ...coconut, z: 2, flying: 1 }];
  const gained = (seconds) => {
    const { z } = race.items[0];
    const { distance } = race;
    drive(race, seconds);
    return (z - race.items[0].z) / (race.distance - distance);
  };
  assert.ok(gained(0.3) < 0.9);
  drive(race, 0.3);
  assert.equal(race.items[0].flying, 0);
  assert.ok(Math.abs(gained(0.3) - 1) < 1e-9);
});

test('staying in the lane chosen by a rival ends the run', () => {
  const race = next('Toto', { x: -1 });
  let crash;
  for (let i = 0; i < 3000 && !crash; i++) {
    race.x = -1;
    crash = advance(race).find(({ type }) => type === 'crash');
  }
  assert.ok(crash.rival);
  assert.ok(crash.rival === 'Toto' || crash.rival === undefined);
});

/** Drives by itself, and notes the wheel and gear whenever they change. */
function record(seed, seconds) {
  const race = { ...newRace({ launch: true, seed }) };
  const inputs = [];
  while (!race.over && race.seconds < seconds) {
    steerThrough(race);
    // Jitter and a late shift leave room for mistakes.
    steer(race, race.angle + ((race.ticks * 7) % 23) - 11);
    if (race.ticks % 400 === 0) shift(race, 1 + ((race.ticks / 400) % 6));
    const last = inputs.at(-1);
    if (!last || last[1] !== race.angle || last[2] !== race.gear)
      inputs.push([race.ticks, race.angle, race.gear]);
    advance(race);
  }
  return { race, seed, inputs };
}

test('the same seed and inputs replay the same race to the last digit', () => {
  const ends = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const { race, inputs } = record(seed, 90);
    // Everything a replay needs survives being sent or saved.
    const sent = JSON.parse(
      JSON.stringify({ seed, inputs, ticks: race.ticks }),
    );
    const again = newRace({ launch: true, seed: sent.seed });
    for (const [at, angle, gear] of [...sent.inputs, [sent.ticks]]) {
      while (again.ticks < at) advance(again);
      if (angle === undefined) break;
      steer(again, angle);
      shift(again, gear);
    }
    assert.deepEqual(again, race);
    ends.add(scoreOf(race));
  }
  assert.ok(ends.size > 8, 'seeds give different races');
});

test('a race can be saved and carried on', () => {
  const race = newRace({ seed: 5 });
  drive(race, 3);
  const saved = JSON.parse(JSON.stringify(race));
  assert.deepEqual(saved, race);
  drive(race, 2);
  drive(saved, 2);
  assert.deepEqual(saved, race);
});

test('every display reaches the first landmark at the same tick', () => {
  for (const gear of [1, 4, 6]) {
    const arrivals = [30, 60, 90, 120, 144].map((rate) => {
      const race = empty();
      shift(race, gear);
      const clock = createClock();
      let seconds = 0;
      for (;;) {
        seconds += 1 / rate;
        for (let due = clock.due(1 / rate); due > 0; due--)
          if (advance(race).some(({ type }) => type === 'arrival'))
            return { ticks: race.ticks, seconds };
      }
    });
    assert.equal(new Set(arrivals.map(({ ticks }) => ticks)).size, 1);
    const times = arrivals.map(({ seconds }) => seconds);
    assert.ok(Math.max(...times) - Math.min(...times) < 0.05);
  }
});

test('the clock slows down for a slow device and keeps what is left over', () => {
  const clock = createClock();
  assert.equal(clock.due(1 / 60), 2);
  assert.equal(clock.due(1 / 90), 1);
  assert.ok(Math.abs(clock.rest() - (1 / 90 - tick)) < 1e-9);
  assert.equal(clock.due(1 / 90), 1);
  assert.equal(clock.due(1 / 90), 2);
  // A long pause counts as a twentieth of a second.
  assert.equal(clock.due(3), 6);
});

test('a glimpse between ticks moves the picture and leaves the race alone', () => {
  const race = newRace({ seed: 3 });
  drive(race, 4);
  const before = structuredClone(race);
  const seen = glimpse(race, tick / 2);
  assert.deepEqual(race, before);
  assert.ok(seen.distance > race.distance);
  assert.ok(seen.cars[0].z < race.cars[0].z);
  assert.equal(glimpse(race, 0), race);
});

test('points can change without changing the race', () => {
  const double = {
    ...rules,
    points: { ...rules.points, arrival: 250 },
  };
  const [race, other] = [rules, double].map((set) => {
    const race = newRace({ seed: 2, rules: set });
    shift(race, 4);
    while (race.arrivals < 2) {
      steerThrough(race);
      advance(race);
    }
    return race;
  });
  assert.equal(other.distance, race.distance);
  const more = scoreOf(other) - scoreOf(race);
  assert.ok(more >= 300 && more <= 300 * rules.gearPoints[3]);
});

test('the portable sine follows Math.sin', () => {
  for (let x = -300; x < 300; x += 0.37)
    assert.ok(Math.abs(sine(x) - Math.sin(x)) < 1e-5);
});
