import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advance,
  demoRace,
  newRace,
  scoreOf,
  speedAt,
  steer,
} from '../../apps/web/src/office/race.js';

function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const step = 1 / 60;

test('the car moves one lane at a time and stays on the road', () => {
  const race = newRace();
  steer(race, -1);
  steer(race, -1);
  assert.equal(race.lane, -1);
  for (let i = 0; i < 30; i++) advance(race, step, () => 0);
  assert.equal(race.x, -1);
  for (let i = 0; i < 3; i++) steer(race, 1);
  assert.equal(race.lane, 1);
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
  steer(race, 1);
  assert.equal(scoreOf(race), score);
  assert.equal(race.lane, 0);

  // The same car passes safely in the next lane.
  const safe = newRace();
  safe.cars = [{ lane: 1, z: 0.2 }];
  for (let i = 0; i < 45; i++) advance(safe, step, () => 0);
  assert.equal(safe.over, false);
});

test('traffic speeds up but a careful driver can always get through', () => {
  assert.ok(speedAt(30) > speedAt(0));
  assert.equal(speedAt(500), speedAt(1000));
  for (let seed = 1; seed <= 20; seed++) {
    const race = newRace();
    const random = seeded(seed);
    while (race.seconds < 120) {
      const next = Math.min(
        ...race.cars.filter(({ z }) => z > -0.05).map(({ z }) => z),
      );
      const row = race.cars.filter(({ z }) => z === next);
      if (row.length) {
        assert.ok(row.length < 3);
        const open = [-1, 0, 1]
          .filter((lane) => !row.some((car) => car.lane === lane))
          .sort((a, b) => Math.abs(a - race.x) - Math.abs(b - race.x))[0];
        if (open !== race.lane) steer(race, open - race.lane);
      }
      // A slow device takes the largest step.
      advance(race, 0.04, random);
      assert.ok(!race.over, `seed ${seed} at ${race.seconds}`);
    }
  }
});

test('the demo keeps the middle lane clear', () => {
  for (let t = 0; t < 30; t += 0.3)
    assert.ok(demoRace(t).cars.every(({ lane }) => lane !== 0));
});
