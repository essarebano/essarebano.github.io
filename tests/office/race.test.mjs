import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rules } from '../../apps/web/src/office/rules.js';
import {
  advance,
  createClock,
  cruise,
  district,
  daylight,
  demoRace,
  glimpse,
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
/** A race without traffic, unless a test adds some. */
const empty = (changes) => ({ ...newRace(), nextRow: 1000, ...changes });
/** Steers through the gap in the next row, as a careful driver would. */
function steerThrough(race) {
  const next = Math.min(
    ...race.cars.filter(({ z }) => z > -0.1).map(({ z }) => z),
  );
  const row = race.cars.filter(({ z }) => z === next);
  if (!row.length) return;
  assert.ok(row.length < 3);
  const open = [-1, 0, 1]
    .filter((lane) => !row.some((car) => car.lane === lane))
    .sort((a, b) => Math.abs(a - race.x) - Math.abs(b - race.x))[0];
  // Center early to allow for momentum.
  const gap = open - race.x - race.velocity * 0.065;
  steer(race, Math.abs(gap) < 0.16 ? 0 : Math.sign(gap) * 90);
}

test('steering is continuous, limited by the road and neutral near center', () => {
  const race = empty();
  steer(race, 4);
  drive(race, 0.02);
  assert.equal(race.x, 0);
  steer(race, -45);
  drive(race, 0.13);
  steer(race, 0);
  drive(race, 0.67);
  assert.ok(race.x < -0.35 && race.x > -0.6);
  steer(race, -180);
  assert.equal(race.angle, -90);
  drive(race, 0.5);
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
  const passes = drive(safe, 1.5).filter(({ type }) => type === 'pass');
  assert.equal(safe.over, false);
  assert.deepEqual(
    passes.map(({ car }) => car),
    [7],
  );
});

test('traffic speeds up but a careful driver can always get through', () => {
  const pace = (distance, gear) => cruise({ ...newRace(), distance, gear });
  assert.ok(pace(1, 1) > pace(0, 1));
  assert.equal(pace(36, 6), pace(50, 6));
  for (let seed = 1; seed <= 20; seed++) {
    const race = newRace({ seed });
    shift(race, 6);
    while (race.seconds < 120) {
      steerThrough(race);
      // A slow device steers once every 0.04 seconds.
      for (let i = 0; i < 5; i++)
        // Each leg takes one rival from the roster of six.
        if (advance(race).some(({ type }) => type === 'arrival'))
          assert.equal(race.opponents.length, (600 - race.arrivals) % 6);
      assert.ok(!race.over, `seed ${seed} at ${race.seconds}`);
    }
  }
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

test('a bolt speeds up only the lane that collected it, then expires', () => {
  const race = empty({ items: [{ lane: 0, z: 0.001, ramp: false }] }),
    miss = empty({ items: [{ lane: 1, z: 0.001, ramp: false }] });
  assert.deepEqual(drive(race, 1), [{ type: 'bolt' }]);
  assert.deepEqual(drive(miss, 1), []);
  assert.ok(race.boost > 0);
  assert.equal(miss.boost, 0);
  assert.ok(scoreOf(race) > scoreOf(miss));
  drive(race, 0.75);
  assert.equal(race.boost, 0);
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
  drive(race, 1.5);
  assert.equal(race.cars[0], truck);
  assert.ok(truck.z < -0.15);
  assert.ok(demoRace(0).cars.some((car) => car.z < -0.15));
  drive(race, 4);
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
  const race = newRace();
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
    const race = empty({ x: 0.5, cars: [{ id: 1, lane: 0, z: 0.01, kind }] });
    advance(race);
    assert.equal(race.over, kind === 'bus');
  }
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
  assert.ok(speed(race) < 0.4);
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
  drive(race, 2.5);
  assert.equal(merge(race), 0);
  assert.equal(race.x, 1);
  assert.ok(race.cars[0].z > 0.4);
  assert.equal(raceMessage(race), '');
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
  const race = empty({ distance: legLength / 2 });
  assert.deepEqual(route(newRace()), { next: 'Rice fields', km: 15 });
  assert.equal(route(race).km, 7.5);
  race.distance = legLength - 0.001;
  race.pace = 0.3;
  const before = scoreOf(race);
  const pressure = cruise(race);
  assert.deepEqual(drive(race, 1 / 60), [
    { type: 'arrival', leg: 1, points: 100 },
  ]);
  assert.equal(scoreOf(race), before + 101);
  assert.equal(race.arrivals, 1);
  assert.equal(raceMessage(race), 'Rice fields +100 · Level 2');
  assert.deepEqual(route(race), { next: 'Town', km: 15 });
  assert.ok(cruise(race) > pressure);
  assert.deepEqual(drive(race, 80 / 60), []);
  assert.equal(scoreOf(race), Math.floor(race.distance * 100) + 100);
  assert.doesNotMatch(raceMessage(race), /Level/);
  for (let i = 1; i <= 30; i++)
    assert.equal(route({ distance: i * legLength }).km, 15);
});

test('six shuffled rivals each take a solo row and commit before collision range', () => {
  const race = newRace({ seed: 24 }),
    seen = new Set();
  for (let i = 0; i < 6; i++) {
    Object.assign(race, {
      distance: i * legLength + 1.65,
      arrivals: i,
      ticks: i * 1440,
      items: [],
      cars: [],
      air: 0,
      velocity: 0,
      bump: 0,
      x: 0,
      pace: 1,
      gear: 6,
      boost: 1.6,
      nextRow: 0,
    });
    advance(race);
    assert.equal(race.cars.length, 1);
    const car = race.cars[0];
    const { kind, line } = rivals[car.rival];
    assert.equal(car.kind, kind);
    seen.add(car.rival);
    assert.match(raceMessage(race), new RegExp(car.rival));
    assert.ok(race.encounterAt > (i + 1) * legLength);
    assert.notEqual(car.lane, 0);
    const events = [];
    while (car.z > 0.54 && !race.over) events.push(...advance(race));
    assert.deepEqual(
      events.filter(({ type }) => type === 'block'),
      [{ type: 'block', car: car.id, rival: car.rival }],
    );
    assert.equal(car.target, 0);
    assert.equal(car.lane, 0);
    // A lane warning outranks any other news.
    race.bump = 0.1;
    assert.match(raceMessage(race), /blocks center/);
    race.bump = 0;
    assert.ok(raceMessage(race).includes(line));
    steer(race, -90);
    while (car.z > -0.1 && !race.over) {
      advance(race);
      assert.equal(car.lane, 0);
    }
    assert.equal(race.over, false);
    assert.match(raceMessage(race), /Passed/);
    assert.ok(race.distance < (i + 1) * legLength);
    steer(race, 0);
  }
  assert.deepEqual(seen, new Set(Object.keys(rivals)));
});

test('staying in the lane chosen by a rival ends the run', () => {
  const race = { ...newRace(), distance: 1.7, nextRow: 0, x: -1 };
  let crash;
  for (let i = 0; i < 1000 && !crash; i++) {
    race.x = -1;
    crash = advance(race).find(({ type }) => type === 'crash');
  }
  assert.ok(crash.rival);
  assert.equal(race.cars[0].target, -1);
});

/** Drives by itself, and notes the wheel and gear whenever they change. */
function record(seed, seconds) {
  const race = newRace({ launch: true, seed });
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
    points: { distance: 100, arrival: 250 },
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
  assert.equal(scoreOf(other) - scoreOf(race), 300);
});

test('the portable sine follows Math.sin', () => {
  for (let x = -300; x < 300; x += 0.37)
    assert.ok(Math.abs(sine(x) - Math.sin(x)) < 1e-5);
});
