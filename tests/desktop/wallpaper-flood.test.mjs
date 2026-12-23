import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCalendar,
  flood,
  impassable,
  momentAt,
  progressAt,
  puddles,
  quiet,
  underpass,
} from '../../apps/web/src/desktop/wallpaper/calendar.ts';
import { placeOf } from '../../apps/web/src/desktop/wallpaper/life.ts';
import { edsa, shore } from '../../apps/web/src/desktop/wallpaper/makati.ts';
import { defaultOptions } from '../../apps/web/src/desktop/wallpaper/options.ts';
import { createWorld } from '../../apps/web/src/desktop/wallpaper/world.ts';

const shower = (heavy) => ({ ...quiet, rain: { from: 13, to: 16, heavy } });

/** Vehicles between the two places where traffic waits for the water */
const inWater = ({ life }) =>
  life.lanes
    .filter(
      ({ use, way }) =>
        (use === 'drive' || use === 'filter') && way[0][0] === way[1][0],
    )
    .flatMap((lane) =>
      lane.movers.filter(({ along, long }) => {
        const { z } = placeOf(lane, along + long / 2);
        return z > shore.north + 6 && z < shore.south - 6;
      }),
    );

test('every shower leaves puddles, and only heavy ones flood', () => {
  const at = (hour, heavy) =>
    momentAt(() => shower(heavy), progressAt(hour), { pace: 60 });
  for (const heavy of [true, false]) {
    assert.equal(puddles(at(12.9, heavy)), 0);
    assert.equal(puddles(at(15, heavy)), 1);
    assert.ok(puddles(at(17, heavy)) > 0, 'they stay after the rain');
  }
  assert.equal(underpass(at(15.5, true)), 1);
  assert.equal(flood(at(15.5, false)) + underpass(at(15.5, false)), 0);
  assert.ok(underpass(at(16.9, true)) > flood(at(16.9, true)));

  let wet = 0;
  let heavy = 0;
  for (let seed = 1; seed < 30; seed++) {
    const calendar = createCalendar(seed);
    for (let day = 0; day < 60; day++) {
      const { rain } = calendar(day);
      if (rain) wet++;
      if (rain?.heavy) heavy++;
    }
  }
  const share = heavy / wet;
  assert.ok(share > 0.4 && share < 0.6, `${share} of the showers are heavy`);
});

test('the underpass closes, one car floats and everyone leaves again', () => {
  const world = createWorld({ seed: 4, calendar: () => shower(true) });
  let total = progressAt(12.9);
  world.settle(total);
  const seen = { floated: 0, alone: 0, pushed: 0, lines: 0, drove: 0 };
  let floater;
  for (let at = 0; total < 5; at += 0.1, total += 0.1 / 60) {
    world.step(0.1, total);
    const { moment } = world.draw(total, at);
    const { life } = world;
    const depth = underpass(moment);
    const inside = inWater(world);
    const brave = life.brave();
    if (brave) {
      floater ??= brave;
      assert.equal(brave, floater, 'only one driver tries');
      seen.floated++;
    }
    if (depth === 1) {
      const others = inside.filter((mover) => mover !== brave);
      if (!others.length) seen.alone++;
      const waiting = life.lanes
        .slice(4, 10)
        .filter(({ movers }) => movers.length > 2).length;
      seen.lines = Math.max(seen.lines, waiting);
    }
    // Nobody may follow once the last ones are out.
    if (seen.alone && depth > impassable)
      assert.ok(
        inside.every((mover) => mover === floater),
        `${inside.map(({ kind }) => kind)} drove into the water`,
      );
    if (life.towed()?.speed > 3) seen.pushed++;
    if (floater && depth === 0 && inside.length) seen.drove++;
  }
  assert.ok(seen.floated > 200, 'a car floats');
  assert.ok(seen.alone > 50, 'the others stay out');
  assert.ok(seen.lines >= 4, `cars wait in ${seen.lines} lanes`);
  assert.ok(seen.pushed > 20, 'a car is pushed');
  assert.ok(seen.drove > 50, 'traffic comes back');
  assert.ok(
    !world.life.lanes.some(({ movers }) => movers.includes(floater)),
    'the driver gets home',
  );
});

test('the chosen flood shows all of it at once', () => {
  const world = createWorld({ seed: 11 });
  world.configure({ ...defaultOptions, time: 'afternoon', weather: 'flood' });
  const total = progressAt(15);
  world.settle(total);
  const { moment, list } = world.draw(total, 1);
  assert.equal(underpass(moment), 1);
  assert.ok(world.life.brave(), 'the car floats already');
  assert.equal(inWater(world).length, 1);
  // The driver sits in the middle of EDSA, above the water and below the road.
  const { boxes, boxCount } = list;
  let rows = 0;
  for (let i = 0; i < boxCount; i++) {
    const [x, y, z] = boxes.subarray(i * 16, i * 16 + 3);
    if (x > edsa.left && x < edsa.right && z > -165 && z < -128 && y > 0)
      rows++;
  }
  assert.ok(rows > 10, 'someone is on the roof');
});
