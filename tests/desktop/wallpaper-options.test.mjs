import assert from 'node:assert/strict';
import test from 'node:test';
import {
  choose,
  createCalendar,
  dayOf,
  flood,
  heldHour,
  momentAt,
  nextStart,
  progressAt,
  progressBy,
  rainfall,
  since,
} from '../../apps/web/src/desktop/wallpaper/calendar.ts';
import {
  choices,
  defaultOptions,
  isHeld,
  isWallpaperOptions,
  optionKeys,
} from '../../apps/web/src/desktop/wallpaper/options.ts';
import {
  aquaSplash,
  gradientAt,
  paintOf,
} from '../../apps/web/src/desktop/wallpaper/gradient.ts';
import { createWorld } from '../../apps/web/src/desktop/wallpaper/world.ts';

const pick = (more) => ({ ...defaultOptions, ...more });
const events = choices.event.filter(
  (event) => event !== 'random' && event !== 'none',
);

test('only known choices are read back from storage', () => {
  assert.ok(isWallpaperOptions(defaultOptions));
  for (const key of optionKeys) {
    assert.equal(defaultOptions[key], choices[key][0], `${key} starts usual`);
    assert.ok(!isWallpaperOptions(pick({ [key]: 'other' })));
    assert.ok(!isWallpaperOptions(pick({ [key]: undefined })));
  }
  for (const value of [null, 3, 'cycle', []])
    assert.ok(!isWallpaperOptions(value));
});

test('a chosen event comes back and random days stay random', () => {
  const calendar = createCalendar(4);
  const random = choose(calendar, defaultOptions);
  for (let day = 0; day < 12; day++)
    assert.deepEqual(random(day), calendar(day));
  for (const event of events) {
    const days = choose(calendar, pick({ event }));
    const start = nextStart(event, 7.3);
    assert.ok(start > 7.3 && start < 7.3 + 5 * 5);
    const { plan } = momentAt(days, start);
    assert.equal(plan.event, event);
    assert.equal(plan.stage, 0);
    for (let day = 0; day < 12; day++) {
      const { event: today, before } = days(day);
      assert.ok(today === event || (today === 'ordinary' && before === event));
    }
  }
  const none = choose(calendar, pick({ event: 'none' }));
  for (let day = 0; day < 12; day++) assert.equal(none(day).event, 'ordinary');
});

test('chosen weather lasts all day', () => {
  const calendar = createCalendar(9);
  for (const [weather, rain, water] of [
    ['clear', 0, 0],
    ['rain', 1, 0],
    ['flood', 1, 1],
  ]) {
    const days = choose(calendar, pick({ weather }));
    for (let total = 0; total < 40; total += 0.37) {
      const moment = momentAt(days, total);
      assert.equal(rainfall(moment), rain);
      assert.equal(flood(moment), water);
    }
  }
});

test('time follows the length of a day or a real clock', () => {
  const calendar = createCalendar(1);
  const half = progressAt(7) + 0.5;
  assert.equal(since(momentAt(calendar, half), 7), 30);
  assert.equal(since(momentAt(calendar, half, { pace: 120 }), 7), 60);
  const clock = momentAt(calendar, progressAt(9.5), { pace: 0 });
  assert.equal(Math.round(since(clock, 9)), 1800);

  const at = (hour, minute = 0, day = 5) =>
    new Date(2026, 2, day, hour, minute);
  assert.equal(progressBy(at(5)), 0);
  assert.equal(progressBy(at(7)), 1);
  assert.ok(progressBy(at(4, 59)) > 4.9, 'night belongs to the day before');
  assert.equal(dayOf(at(4, 59)) + 1, dayOf(at(5)));
  assert.equal(dayOf(at(23)), dayOf(at(4, 0, 6)));
});

test('every held hour and event draws people and never moves on', () => {
  const world = createWorld({ seed: 3 });
  for (const time of choices.time.filter((time) => isHeld({ time })))
    for (const event of choices.event) {
      const options = pick({ time, event, weather: 'clear' });
      world.configure(options);
      const plan = world.plan(1);
      const total = 5 + progressAt(heldHour(time, plan));
      world.settle(total);
      let seconds = 40;
      let first;
      for (let i = 0; i < 24; i++) {
        world.step(1 / 6, total);
        const { hour, list } = world.draw(total, (seconds += 1 / 6));
        first ??= hour;
        assert.equal(hour, first);
        assert.ok(list.boxCount > 1500, `${time} ${event}`);
      }
      assert.ok(world.life.crowd.all().length > 15, `${time} ${event}`);
    }
});

test('a fiesta held in the afternoon keeps its parade coming', () => {
  const world = createWorld({ seed: 3 });
  const options = pick({ time: 'afternoon', event: 'fiesta' });
  world.configure(options);
  const total = 5 + progressAt(heldHour(options.time, world.plan(1)));
  world.settle(total);
  const bands = [];
  for (let seconds = 0; seconds < 200; seconds += 0.25) {
    if (seconds) world.step(0.25, total);
    world.draw(total, seconds);
    const band = world.life.crowd.all().some(({ role }) => role === 'band');
    if (bands.at(-1) !== band) bands.push(band);
  }
  assert.ok(bands.filter(Boolean).length >= 2, bands.join());
});

test('calm streets are emptier and decorations follow the choice', () => {
  const count = (options) => {
    const world = createWorld({ seed: 6 });
    world.configure(pick({ time: 'morning', event: 'none', ...options }));
    const total = 5 + progressAt(8.5);
    world.settle(total);
    const { list } = world.draw(total, 40);
    const cars = world.life.lanes
      .filter(({ use }) => use === 'drive')
      .reduce((sum, { movers }) => sum + movers.length, 0);
    return {
      cars,
      people: world.life.crowd.all().length,
      boxes: list.boxCount,
    };
  };
  const busy = count({});
  const calm = count({ streets: 'calm' });
  assert.ok(calm.cars < busy.cars * 0.6, `${calm.cars} of ${busy.cars} cars`);
  assert.ok(calm.people < busy.people * 0.75);
  assert.ok(
    count({ christmas: 'on' }).boxes > count({ christmas: 'off' }).boxes,
  );
});

test('the pastel gradient follows the day without a jump', () => {
  const light = (hour) =>
    gradientAt(hour)
      .flat()
      .reduce((a, b) => a + b) / 9;
  assert.match(paintOf(gradientAt(9)), /rgb\(133 206 209\)/, aquaSplash);
  for (const hour of [6, 9, 14, 17.5])
    assert.ok(light(hour) > 185, `${hour} is pastel`);
  assert.ok(light(22) < 110, 'night is dark');
  for (let hour = 0; hour < 24; hour += 0.05) {
    const after = gradientAt((hour + 0.05) % 24);
    gradientAt(hour).forEach((color, i) =>
      color.forEach((channel, j) =>
        assert.ok(Math.abs(channel - after[i][j]) < 9, `jump at ${hour}`),
      ),
    );
  }
});
