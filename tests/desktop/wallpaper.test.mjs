import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLife,
  joggers,
  picnics,
  stallHours,
  traffic,
} from '../../apps/web/src/desktop/wallpaper/life.ts';
import {
  colorsAt,
  hourAt,
  parts,
} from '../../apps/web/src/desktop/wallpaper/palette.ts';
import { passerby } from '../../apps/web/src/desktop/wallpaper/people.ts';
import {
  createScene,
  height,
  width,
} from '../../apps/web/src/desktop/wallpaper/scene.ts';
import * as sprites from '../../apps/web/src/desktop/wallpaper/sprites.ts';

const driving = (life) => life.lanes.filter((lane) => lane.use === 'drive');
const vehicles = (life) =>
  driving(life).reduce((sum, lane) => sum + lane.movers.length, 0);

test('every sprite row has the same width', () => {
  function check(art, name) {
    if (typeof art[0] !== 'string')
      return Object.entries(art).forEach(([key, inner]) =>
        check(inner, name + '.' + key),
      );
    for (const row of art) assert.equal(row.length, art[0].length, name);
  }
  check(sprites, 'sprites');
});

test('the day runs through its five parts without a gap', () => {
  assert.deepEqual(
    parts.map((part) => part.name),
    ['sunrise', 'morning', 'afternoon', 'sunset', 'evening'],
  );
  parts.forEach((part, i) => {
    assert.equal(hourAt(i), part.from);
    const next = parts[(i + 1) % parts.length];
    assert.equal(part.to % 24, next.from);
  });
  for (let hour = 0; hour < 24; hour += 0.1)
    for (const color of Object.values(colorsAt(hour)))
      for (const channel of color) assert.ok(channel >= 0 && channel <= 255);
});

test('rush hour fills the avenue and vehicles never overlap in a lane', () => {
  const life = createLife();
  life.settle(3);
  const quiet = vehicles(life);
  life.settle(18.5);
  assert.ok(vehicles(life) > quiet * 1.8, 'rush hour is busier than 3:00');
  assert.ok(traffic(20) > traffic(13), 'evenings stay busier than midday');

  let braked = false;
  for (let progress = 0; progress < 10; progress += 1 / 432) {
    life.step(1 / 12, hourAt(progress));
    for (const { movers } of driving(life)) {
      assert.ok(movers.length < 60);
      movers.forEach((mover, i) => {
        braked ||= mover.braking;
        if (i)
          assert.ok(mover.along + mover.long <= movers[i - 1].along + 0.01);
      });
    }
  }
  assert.ok(braked);
});

test('people keep the hours of the city', () => {
  for (const hour of [8, 16]) {
    assert.ok(joggers(hour) > 0.7);
    assert.equal(picnics(hour), 1);
  }
  assert.equal(joggers(22), 0);
  assert.equal(picnics(22), 0);
  assert.equal(stallHours.coffee(6), 1);
  assert.equal(stallHours.juice(13), 1);
  for (const stall of Object.values(stallHours)) assert.ok(stall(20) > 0.9);

  const crowd = (hour) =>
    Array.from({ length: 300 }, (_, seed) => passerby(hour, seed));
  const share = (hour, role) =>
    crowd(hour).filter((one) => one === role).length / 300;
  assert.ok(share(7, 'student') > share(11, 'student') + 0.2);
  assert.ok(share(18, 'office') > share(11, 'office') + 0.1);
  for (const role of ['nurse', 'casual', 'elder', 'taho', 'dogStroller'])
    assert.ok(crowd(8.5).includes(role), role);
  assert.ok(!crowd(23).includes('dogStroller'));
});

test('the picture covers the whole canvas by day and by night', () => {
  const scene = createScene();
  const pixels = new Uint8ClampedArray(width * height * 4);
  const brightness = (hour) => {
    scene.settle(hour);
    pixels.fill(0);
    scene.paint(pixels, hour, 40);
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      assert.equal(pixels[i + 3], 255);
      sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
    }
    return sum / (width * height * 3);
  };
  const day = brightness(9);
  const sunset = brightness(17.8);
  const evening = brightness(21);
  assert.ok(day > sunset * 1.2, `${day} by day, ${sunset} at sunset`);
  assert.ok(sunset > evening * 1.2, `${sunset} at sunset, ${evening} later`);
});
