import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCalendar,
  flood,
  heat,
  momentAt,
  partSeconds,
  progressAt,
  raceHour,
  rainfall,
  repair,
} from '../../apps/web/src/desktop/wallpaper/calendar.ts';
import {
  createFlat,
  height,
  width,
} from '../../apps/web/src/desktop/wallpaper/flat.ts';
import {
  alongNear,
  createLife,
  joggers,
  picnics,
  placeOf,
  pours,
  shoppers,
  stallHours,
  traffic,
} from '../../apps/web/src/desktop/wallpaper/life.ts';
import { boxSize } from '../../apps/web/src/desktop/wallpaper/list.ts';
import {
  colorsAt,
  hourAt,
  parts,
} from '../../apps/web/src/desktop/wallpaper/palette.ts';
import {
  coverOf,
  passerby,
} from '../../apps/web/src/desktop/wallpaper/people.ts';
import { createWorld } from '../../apps/web/src/desktop/wallpaper/world.ts';

const plan = (event = 'ordinary', more = {}) => ({
  event,
  stage: 0,
  before: 'ordinary',
  patched: false,
  encounters: [],
  ...more,
});
const at = (hour, today = plan()) => momentAt(() => today, progressAt(hour));
const driving = (life) =>
  life.lanes.filter(({ use }) => use === 'drive' || use === 'filter');
const vehicles = (life) =>
  driving(life).reduce((sum, lane) => sum + lane.movers.length, 0);

test('the day runs through its five parts without a gap', () => {
  assert.deepEqual(
    parts.map((part) => part.name),
    ['sunrise', 'morning', 'afternoon', 'sunset', 'evening'],
  );
  assert.equal(parts.length * partSeconds, 300, 'a day lasts five minutes');
  parts.forEach((part, i) => {
    assert.equal(hourAt(i), part.from);
    assert.equal(progressAt(part.from), i);
    const next = parts[(i + 1) % parts.length];
    assert.equal(part.to % 24, next.from);
  });
  for (let hour = 0; hour < 24; hour += 0.1)
    for (const rain of [0, 1])
      for (const color of Object.values(colorsAt(hour, rain)))
        for (const channel of color) assert.ok(channel >= 0 && channel <= 255);
});

test('big events come about every other day and never twice in a row', () => {
  let days = 0;
  let busy = 0;
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const calendar = createCalendar(seed);
    assert.equal(calendar(0).event, 'ordinary', 'a visit starts quietly');
    let latest = 'ordinary';
    for (let day = 1; day <= 60; day++) {
      const { event, stage, before, rain } = calendar(day);
      assert.equal(calendar(day), calendar(day), 'a day never changes');
      if (event !== 'ordinary' && stage === 0) {
        assert.equal(before, 'ordinary', 'a quiet day comes first');
        assert.notEqual(event, latest);
        latest = event;
        busy++;
        seen.add(event);
      }
      if (stage === 0) days++;
      if (event !== 'ordinary' && event !== 'roadwork')
        assert.equal(rain, undefined, `${event} stays dry`);
    }
  }
  assert.deepEqual([...seen].sort(), [
    'carfree',
    'concert',
    'fiesta',
    'marathon',
    'roadwork',
  ]);
  assert.ok(busy / days > 0.3 && busy / days < 0.5, `${busy} in ${days} days`);
});

test('roadworks take three days and leave a new slab', () => {
  const calendar = createCalendar(4);
  let first = 1;
  while (calendar(first).event !== 'roadwork') first++;
  for (const stage of [0, 1, 2]) {
    assert.equal(calendar(first + stage).event, 'roadwork');
    assert.equal(calendar(first + stage).stage, stage);
  }
  assert.notEqual(calendar(first + 3).event, 'roadwork');
  assert.equal(calendar(first + 3).patched, true);
});

test('rush hour fills the roads and vehicles never overlap in a lane', () => {
  const life = createLife();
  life.settle(at(3 + 24));
  const quiet = vehicles(life);
  life.settle(at(18.5));
  assert.ok(vehicles(life) > quiet * 1.5, 'rush hour is busier than 3:00');
  assert.ok(traffic(20) > traffic(13), 'evenings stay busier than midday');

  let braked = false;
  const calendar = createCalendar(2);
  // Two weeks bring every kind of day, closed lanes and lane changes.
  for (let total = 0; total < 70; total += 1 / 240) {
    life.step(1 / 4, momentAt(calendar, total));
    for (const { movers } of driving(life)) {
      assert.ok(movers.length < 90);
      movers.forEach((mover, i) => {
        braked ||= mover.braking;
        if (i)
          assert.ok(
            mover.along + mover.long <= movers[i - 1].along + 0.01,
            `day ${Math.floor(total / 5)}`,
          );
      });
    }
  }
  assert.ok(braked);
});

test('enforcers let one lane at a time through in heavy traffic', () => {
  const life = createLife(9);
  life.settle(at(13));
  for (let i = 0; i < 300; i++) life.step(1 / 12, at(13));
  assert.equal(life.enforcers().directed, false, 'lights work at midday');

  const rush = at(18.5);
  life.settle(rush);
  const order = [];
  let across = 0;
  // Three rounds of 35 seconds. Vehicles pass the crossing at X 202.
  for (let i = 0; i < 1260; i++) {
    const { directed, lane } = life.enforcers();
    assert.equal(directed, true);
    if (order.at(-1) !== lane) order.push(lane);
    const line = (id) => (id < 2 ? 900 - 218 : 186 + 280);
    const before = [0, 1, 2, 3].map((id) =>
      life.lanes[id].movers.filter((one) => one.along + one.long <= line(id)),
    );
    life.step(1 / 12, rush);
    before.forEach((movers, id) => {
      const passed = movers.filter(
        (one) => one.along + one.long > line(id) + 0.01,
      );
      if (passed.length)
        assert.ok(
          id === lane || id === life.enforcers().lane,
          `lane ${id} went while lane ${lane} had its turn`,
        );
      across += passed.length;
    });
  }
  assert.ok(across > 25, `${across} vehicles got through`);
  for (const lane of [undefined, ...pours]) assert.ok(order.includes(lane));
});

test('many motorcycles squeeze between the lanes', () => {
  const life = createLife(11);
  life.settle(at(18));
  const all = driving(life).flatMap(({ movers }) => movers);
  const bikes = all.filter(({ kind }) =>
    ['motorcycle', 'delivery'].includes(kind),
  );
  assert.ok(bikes.length > 60, `${bikes.length} motorcycles`);
  assert.ok(bikes.length > all.length * 0.3);
});

test('umbrellas open in the rain and under a hard sun, and some people run', () => {
  const wet = plan('ordinary', { rain: { from: 11, to: 14 } });
  assert.equal(heat(at(12.5)), 1);
  assert.equal(heat(at(12.5, wet)), 0);
  assert.equal(heat(at(8)), 0);
  const covers = (rain, sun) =>
    Array.from({ length: 400 }, (_, seed) =>
      coverOf('casual', seed, rain, sun),
    );
  const share = (list, cover) =>
    list.filter((one) => one === cover).length / list.length;
  assert.ok(share(covers(1, 0), 'umbrella') > 0.6);
  assert.ok(share(covers(1, 0), 'bag') > 0.2);
  assert.ok(share(covers(0, 1), 'umbrella') > 0.35);
  assert.ok(share(covers(0, 1), 'bag') > 0.04);
  assert.equal(share(covers(0, 0), undefined), 1);
  assert.equal(coverOf('enforcer', 1, 1, 0), 'raincoat');
});

test('an overloaded truck and a bus break the road, then crews close it', () => {
  const life = createLife(3);
  const first = plan('roadwork');
  life.settle(at(8, first));
  assert.equal(life.road.damage, 0);
  const seen = new Set();
  for (let hour = 8; hour < 13.9; hour += 1 / 144) {
    life.step(1 / 12, at(hour, first));
    seen.add(life.road.damage);
  }
  assert.deepEqual([...seen], [0, 1, 2], 'first a crack, then a hole');

  const second = at(16, plan('roadwork', { stage: 1 }));
  life.settle(second);
  for (let i = 0; i < 400; i++) life.step(1 / 12, second);
  const blocked = life.lanes[3].movers.filter(
    ({ along, long }) =>
      along + long > alongNear(repair.from) + 1 && along < alongNear(repair.to),
  );
  assert.equal(blocked.length, 0, 'nobody drives through the work');
  assert.ok(life.lanes[2].movers.length > 3, 'the next lane carries on');
});

test('the avenue belongs to people on a car-free morning', () => {
  const life = createLife(5);
  const day = plan('carfree');
  life.settle(at(8, day));
  const riding = life.lanes.filter((lane) => lane.use === 'ride');
  assert.equal(
    life.lanes.slice(0, 4).reduce((sum, { movers }) => sum + movers.length, 0),
    0,
  );
  const kinds = new Set(
    riding.flatMap(({ movers }) => movers.map(({ kind }) => kind)),
  );
  for (const kind of ['cyclist', 'jogger', 'dogStroller', 'child'])
    assert.ok(kinds.has(kind), kind);
  assert.ok(life.lanes[4].movers.length > 3, 'EDSA stays open');
  life.settle(at(12, day));
  assert.ok(life.lanes[0].movers.length > 3, 'cars return after 10:00');
});

test('a marathon starts at midnight and ends after sunrise', () => {
  const race = plan('marathon');
  const morning = plan('ordinary', { before: 'marathon' });
  assert.equal(raceHour(at(17, race)), 17);
  assert.equal(raceHour(at(6, morning)), 30);
  assert.equal(raceHour(at(12, morning)), undefined);
  const life = createLife(6);
  life.settle(at(25, race));
  const runners = life.lanes
    .filter((lane) => lane.use === 'run')
    .reduce((sum, { movers }) => sum + movers.length, 0);
  assert.ok(runners > 40, `${runners} runners`);
  assert.equal(life.lanes[2].movers.length + life.lanes[3].movers.length, 0);
});

test('rain falls first and the flood drains after it', () => {
  const wet = plan('ordinary', { rain: { from: 13, to: 16, heavy: true } });
  assert.equal(rainfall(at(12.9, wet)), 0);
  assert.equal(rainfall(at(14.5, wet)), 1);
  assert.equal(flood(at(13.2, wet)), 0);
  assert.equal(flood(at(15.5, wet)), 1);
  assert.ok(flood(at(16.1, wet)) > 0.5);
  assert.equal(flood(at(19, wet)), 0);
});

test('people keep the hours of the city', () => {
  for (const hour of [8, 16]) {
    assert.ok(joggers(hour) > 0.7);
    assert.equal(picnics(hour), 1);
  }
  assert.equal(joggers(22), 0);
  assert.equal(picnics(22), 0);
  assert.equal(shoppers(9), 0);
  assert.ok(shoppers(18) > 0.9);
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

test('everyone stays on their lane from start to end', () => {
  for (const lane of createLife().lanes) {
    const first = placeOf(lane, 0);
    const last = placeOf(lane, lane.length);
    assert.deepEqual([first.x, first.z], [lane.way[0][0], lane.way[0][2]]);
    assert.ok(Math.abs(last.x - lane.way.at(-1)[0]) < 0.01);
    assert.ok(Math.abs(last.z - lane.way.at(-1)[2]) < 0.01);
  }
});

test('the 2D picture covers the whole canvas in every kind of day', () => {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const brightness = (hour, today) => {
    const total = 5 + progressAt(hour);
    const world = createWorld({ festive: true, calendar: () => today });
    world.settle(total);
    pixels.fill(0);
    const view = world.draw(total, 40);
    const { boxes, boxCount } = view.list;
    for (let i = 0; i < boxCount * boxSize; i++)
      assert.ok(Number.isFinite(boxes[i]));
    createFlat(world)(pixels, view, total);
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      assert.equal(pixels[i + 3], 255);
      sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
    }
    return sum / (width * height * 3);
  };
  const day = brightness(10, plan());
  const sunset = brightness(17.8, plan('fiesta'));
  const evening = brightness(21, plan('concert'));
  assert.ok(day > sunset * 1.1, `${day} by day, ${sunset} at sunset`);
  assert.ok(sunset > evening * 1.1, `${sunset} at sunset, ${evening} later`);
  brightness(24.1, plan('marathon'));
  brightness(16, plan('roadwork', { stage: 1 }));
  brightness(8, plan('carfree'));
  const small = ['dog', 'balloon', 'selfie', 'breakdown'];
  brightness(
    14.5,
    plan('ordinary', {
      rain: { from: 13, to: 16 },
      encounters: small.map((kind) => ({ kind, at: 14.3 })),
    }),
  );
});

test('passing shade and office lights reach the static city at a held hour', () => {
  for (const hour of [10, 21]) {
    const total = 5 + progressAt(hour);
    const world = createWorld({ calendar: () => plan() });
    world.settle(total);
    const view = world.draw(total, 40);
    // Exclude traffic, animated signs and the sky. Only the buildings remain here.
    view.list.clear();
    const render = createFlat(world);
    const pixels = new Uint8ClampedArray(width * height * 4);
    function buildings(seconds) {
      // A complete lighting update takes several frames in the fallback.
      for (let i = 0; i < 12; i++) render(pixels, { ...view, seconds }, total);
      return pixels.slice(width * 120 * 4, width * 180 * 4);
    }
    const first = buildings(40);
    assert.deepEqual(buildings(40), first);
    assert.ok(
      buildings(54).some((channel, i) => channel !== first[i]),
      String(hour),
    );
  }
});
