import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advance,
  district,
  daylight,
  districtLength,
  demoRace,
  newRace,
  merge,
  scoreOf,
  raceMessage,
  route,
  speed,
  speedAt,
  shift,
  steer,
} from '../../apps/web/src/office/race.js';

function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const step = 1 / 60;

test('steering is continuous, limited by the road and neutral near center', () => {
  const race = newRace();
  steer(race, 4);
  advance(race, step);
  assert.equal(race.x, 0);
  steer(race, -45);
  for (let i = 0; i < 8; i++) advance(race, step);
  steer(race, 0);
  for (let i = 0; i < 40; i++) advance(race, step, () => 0);
  assert.ok(race.x < -0.35 && race.x > -0.6);
  steer(race, -180);
  assert.equal(race.angle, -90);
  for (let i = 0; i < 30; i++) advance(race, step, () => 0);
  assert.equal(race.x, -1);
  steer(race, 180);
  assert.equal(race.angle, 90);
});

test('hitting a car ends the race and freezes the score', () => {
  const race = newRace();
  race.cars = [{ lane: 0, z: 0.2 }];
  let last = 0;
  while (!race.over) {
    advance(race, step, () => 0);
    assert.ok(race.distance > last);
    last = race.distance;
    assert.ok(race.seconds < 2);
  }
  const score = scoreOf(race);
  advance(race, step);
  steer(race, 90);
  assert.equal(scoreOf(race), score);
  assert.equal(race.angle, 0);

  // The same car passes safely in the next lane.
  const safe = newRace();
  safe.cars = [{ lane: 1, z: 0.2 }];
  for (let i = 0; i < 45; i++) advance(safe, step, () => 0);
  assert.equal(safe.over, false);
});

test('traffic speeds up but a careful driver can always get through', () => {
  assert.ok(speedAt(30, 1) > speedAt(0, 1));
  assert.equal(speedAt(3600, 6), speedAt(5000, 6));
  for (let seed = 1; seed <= 20; seed++) {
    const race = newRace();
    shift(race, 6);
    const random = seeded(seed);
    let rivals = 0;
    while (race.seconds < 120) {
      const next = Math.min(
        ...race.cars.filter(({ z }) => z > -0.1).map(({ z }) => z),
      );
      const row = race.cars.filter(({ z }) => z === next);
      if (row.length) {
        assert.ok(row.length < 3);
        const open = [-1, 0, 1]
          .filter((lane) => !row.some((car) => car.lane === lane))
          .sort((a, b) => Math.abs(a - race.x) - Math.abs(b - race.x))[0];
        // Center early to allow for momentum.
        const gap = open - race.x - race.velocity * 0.065;
        steer(race, Math.abs(gap) < 0.16 ? 0 : Math.sign(gap) * 90);
      }
      // A slow device takes the largest step.
      const leg = race.arrivals;
      advance(race, 0.04, random);
      const newest = race.cars.at(-1);
      if (newest?.rival && newest.z === 1) rivals++;
      if (race.arrivals > leg) {
        assert.equal(rivals, 1);
        rivals = 0;
      }
      assert.ok(!race.over, `seed ${seed} at ${race.seconds}`);
    }
  }
});

test('the demo keeps the middle lane clear', () => {
  for (let t = 0; t < 30; t += 0.3)
    assert.ok(demoRace(t).cars.every(({ lane }) => lane !== 0));
});

test('steering builds speed immediately and carries momentum through a reversal', () => {
  const race = newRace();
  steer(race, 90);
  advance(race, step);
  const first = race.x;
  assert.ok(first > 0);
  advance(race, step);
  assert.ok(race.x > 2 * first);
  const before = race.x;
  steer(race, -90);
  advance(race, step);
  assert.ok(race.x > before);
  for (let i = 0; i < 30; i++) advance(race, step);
  assert.equal(race.x, -1);
  assert.equal(race.velocity, 0);
});

test('a bolt speeds up only the lane that collected it, then expires', () => {
  const race = newRace(),
    miss = newRace();
  race.items = [{ lane: 0, z: 0.001, ramp: false }];
  miss.items = [{ lane: 1, z: 0.001, ramp: false }];
  for (let i = 0; i < 60; i++) {
    advance(race, step, () => 0);
    advance(miss, step, () => 0);
  }
  assert.ok(race.boost > 0);
  assert.equal(miss.boost, 0);
  assert.ok(scoreOf(race) > scoreOf(miss));
  for (let i = 0; i < 45; i++) advance(race, step, () => 0);
  assert.equal(race.boost, 0);
});

test('a ramp clears its truck even at full boost, then collisions resume', () => {
  for (const dt of [step, 0.04]) {
    const race = newRace();
    race.distance = 40;
    race.gear = 6;
    race.pace = 1;
    race.boost = 1;
    race.items = [{ lane: 0, z: 0.01, ramp: true }];
    race.cars = [
      { lane: 0, z: 0.23, kind: 'truck' },
      { lane: 0, z: 0.72 },
    ];
    advance(race, dt);
    assert.ok(race.air > 0);
    while (race.air && !race.over) advance(race, dt, () => 0);
    assert.equal(race.over, false);
    for (let i = 0; i < 30; i++) advance(race, dt, () => 0);
    assert.equal(race.over, true);
  }
});

test('a centered wheel can cross two lanes at full boost at 25 fps', () => {
  const race = newRace();
  race.distance = 40;
  race.gear = 6;
  race.pace = 1;
  race.x = -1;
  race.boost = 1;
  race.nextRow = 1;
  race.cars = [
    { lane: -1, z: 0.58 },
    { lane: 0, z: 0.58 },
  ];
  steer(race, 10);
  for (let i = 0; i < 15; i++) {
    steer(race, race.angle + 600 * 0.04);
    advance(race, 0.04);
  }
  assert.equal(race.over, false);
  assert.equal(race.x, 1);
});

test('the mirror tracks overtaken traffic and eventually clears it', () => {
  const race = newRace();
  race.nextRow = 10;
  const truck = { lane: 1, z: 0.1, paint: 2, kind: 'truck' };
  race.cars.push(truck);
  for (let i = 0; i < 90; i++) advance(race, step);
  assert.equal(race.cars[0], truck);
  assert.ok(truck.z < -0.15);
  assert.ok(demoRace(0).cars.some((car) => car.z < -0.15));
  for (let i = 0; i < 240; i++) advance(race, step);
  assert.equal(race.cars.length, 0);
});

test('curves pull outward but steering inward works even at 120 Hz', () => {
  for (const [distance, edge] of [
    [71.73, -1],
    [5, 1],
  ]) {
    const race = {
      ...newRace(),
      distance,
      nextRow: 3,
      boost: 1,
      gear: 6,
      pace: 1,
    };
    advance(race, 1 / 120);
    assert.equal(Math.sign(race.x), edge);
    race.x = edge;
    steer(race, -edge * 90);
    for (let i = 0; i < 36; i++) advance(race, 1 / 120);
    assert.ok(race.x * edge < 0);
  }
});

test('one fleet cycle includes every vehicle and every fourth row has a pothole', () => {
  const race = newRace();
  const kinds = new Set();
  for (let row = 1; row <= 12; row++) {
    race.nextRow = 0;
    race.cars = [];
    advance(race, step, () => 0);
    const kind = race.cars[0].kind;
    if (row % 4 === 0) assert.equal(kind, 'pothole');
    else kinds.add(kind);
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
    const race = {
      ...newRace(),
      pace: 0.3,
      x,
      air,
      boost: 1,
      cars: [{ lane: 0, z: 0.001, kind: 'pothole' }],
    };
    advance(race, step);
    assert.equal(race.over, false);
    if (x || air) {
      assert.ok(race.boost > 0);
      assert.equal(race.bump, 0);
    } else {
      assert.equal(race.boost, 0);
      assert.ok(speed(race) < speedAt(scoreOf(race), race.gear));
      for (let i = 0; i < 46; i++) advance(race, step, () => 0);
      assert.ok(
        Math.abs(speed(race) - speedAt(scoreOf(race), race.gear)) < 0.001,
      );
    }
  }
});

test('a motorcycle needs less clearance than a bus', () => {
  for (const kind of ['motorcycle', 'bus']) {
    const race = { ...newRace(), x: 0.5, cars: [{ lane: 0, z: 0.01, kind }] };
    advance(race, step);
    assert.equal(race.over, kind === 'bus');
  }
});

test('ignition launches in first, all six gears accelerate and downshifting slows gradually', () => {
  const race = newRace();
  race.nextRow = 100;
  assert.equal(speed(race), 0);
  for (let gear = 1; gear <= 6; gear++) {
    const before = speed(race);
    shift(race, gear);
    assert.equal(speed(race), before);
    advance(race, step);
    assert.ok(
      speed(race) > before && speed(race) < speedAt(scoreOf(race), gear),
    );
    for (let i = 0; i < 60; i++) advance(race, step);
  }
  shift(race, 7);
  assert.equal(race.gear, 6);
  const fast = speed(race);
  shift(race, 0);
  assert.equal(race.gear, 1);
  advance(race, step);
  assert.ok(speed(race) < fast && speed(race) > 0.8);
  for (let i = 0; i < 100; i++) advance(race, step);
  assert.ok(speed(race) < 0.4);
  race.over = true;
  shift(race, 5);
  assert.equal(race.gear, 1);
});

test('ignition pulls away slowly and merges before reaching traffic', () => {
  const race = newRace(true);
  assert.equal(merge(race), 1);
  steer(race, -90);
  for (let i = 0; i < 30; i++) advance(race, step);
  assert.equal(race.x, 1);
  assert.ok(speed(race) > 0 && speed(race) * 180 < 16);
  steer(race, 0);
  for (let i = 0; i < 150; i++) advance(race, step, () => 0);
  assert.equal(merge(race), 0);
  assert.equal(race.x, 1);
  assert.ok(race.cars[0].z > 0.4);
});

test('districts follow distance, including the approach and the mirror', () => {
  const route = ['city', 'farm', 'town', 'beach', 'mountain'];
  assert.equal(district(-1), 'city');
  for (let i = 0; i < 10; i++) {
    const start = i * districtLength;
    assert.equal(district(start + 0.001), route[i % 5]);
    assert.equal(district(start + districtLength - 0.01), route[i % 5]);
    assert.equal(district(start + districtLength + 0.1), route[(i + 1) % 5]);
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

test('each 15 km leg pays once and increases difficulty independently of distance', () => {
  const race = newRace();
  assert.deepEqual(route(race), { next: 'Rice fields', km: 15 });
  race.distance = districtLength / 2;
  assert.equal(route(race).km, 7.5);
  race.distance = districtLength - 0.001;
  race.pace = 0.3;
  race.nextRow = 2;
  const before = scoreOf(race);
  advance(race, step);
  assert.equal(scoreOf(race), before + 101);
  assert.equal(race.arrivals, 1);
  assert.equal(raceMessage(race), 'Rice fields +100 · Level 2');
  assert.deepEqual(route(race), { next: 'Town', km: 15 });
  assert.ok(speedAt(scoreOf(race), 1) > speedAt(408, 1));
  for (let i = 0; i < 80; i++) advance(race, step);
  assert.equal(race.arrivals, 1);
  assert.equal(scoreOf(race), Math.floor(race.distance * 100) + 100);
  assert.doesNotMatch(raceMessage(race), /Level/);
  assert.equal(newRace().arrivals, 0);
  for (let i = 1; i <= 30; i++)
    assert.equal(route({ distance: i * districtLength }).km, 15);
});

test('six shuffled rivals each take a solo row and commit before collision range', () => {
  const race = newRace(),
    random = seeded(24),
    seen = new Set();
  for (let i = 0; i < 6; i++) {
    race.distance = i * districtLength + 1.65;
    race.arrivals = i;
    Object.assign(race, {
      seconds: i * 12,
      items: [],
      air: 0,
      velocity: 0,
      bump: 0,
    });
    race.x = 0;
    race.pace = 1;
    race.gear = 6;
    race.boost = 1.6;
    race.cars = [];
    race.nextRow = 0;
    advance(race, 0.04, random);
    assert.equal(race.cars.length, 1);
    const car = race.cars[0];
    assert.ok(car.rival);
    seen.add(car.kind);
    assert.match(raceMessage(race), new RegExp(car.rival.name));
    assert.ok(race.encounterAt > (i + 1) * districtLength);
    assert.notEqual(car.lane, 0);
    while (car.z > 0.54 && !race.over) advance(race, 0.04, random);
    assert.equal(car.target, 0);
    assert.equal(car.lane, 0);
    assert.match(raceMessage(race), /blocks center/);
    assert.ok(raceMessage(race).includes(car.rival.line));
    steer(race, -90);
    while (car.z > -0.1 && !race.over) {
      advance(race, 0.04, random);
      assert.equal(car.lane, 0);
    }
    assert.equal(race.over, false);
    assert.match(raceMessage(race), /Passed/);
    assert.ok(race.distance < (i + 1) * districtLength);
    steer(race, 0);
  }
  assert.deepEqual(
    seen,
    new Set(['tricycle', 'bus', 'motorcycle', 'motoTaxi', 'taxi', 'suv']),
  );
});

test('staying in the lane chosen by a rival ends the run', () => {
  const race = { ...newRace(), distance: 1.7, nextRow: 0, x: -1 };
  for (let i = 0; i < 200 && !race.over; i++) advance(race, 0.04, () => 0);
  assert.ok(race.over);
  assert.equal(race.cars[0].kind, 'tricycle');
  assert.equal(race.cars[0].target, -1);
});
