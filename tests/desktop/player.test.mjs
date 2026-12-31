import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultOptions } from '../../apps/web/src/desktop/wallpaper/options.ts';
import { starts } from '../../apps/web/src/desktop/wallpaper/palette.ts';
import {
  arrange,
  createPacer,
  newPlayback,
} from '../../apps/web/src/desktop/wallpaper/player.ts';

/** Follows what new settings do, without a canvas or a city. */
function player() {
  const now = newPlayback();
  const jumps = [];
  const world = { configure() {}, plan: () => ({}) };
  const screen = {
    jump(progress, soft) {
      jumps.push({ progress, soft });
      now.progress = progress;
    },
  };
  let settings = {
    theme: 'light',
    options: defaultOptions,
    reduced: false,
    covered: false,
    arrival: 0,
    period: 'day',
  };
  return {
    now,
    change(change, last) {
      settings = { ...settings, ...change };
      jumps.length = 0;
      arrange(now, settings, world, screen, last);
      return [...jumps];
    },
  };
}

test('a visit starts at the time of day that the other wallpaper left', () => {
  const { change } = player();
  assert.deepEqual(change({}, 2.5), [{ progress: 7.5, soft: false }]);
});

test('a new theme sweeps through the day, and jumps when motion is reduced', () => {
  const { now, change } = player();
  change({}, starts.light);
  assert.deepEqual(change({ theme: 'dark' }), []);
  assert.ok(Math.abs(now.ahead) <= 2.5 && now.ahead !== 0);
  assert.deepEqual(change({ reduced: true }), [
    { progress: starts.dark, soft: false },
  ]);
  assert.deepEqual(change({ theme: 'light' }), [
    { progress: starts.light, soft: false },
  ]);
});

test('a new length of day changes nothing on screen', () => {
  const { change } = player();
  change({});
  const minutes = defaultOptions.minutes === '10' ? '20' : '10';
  assert.deepEqual(change({ options: { ...defaultOptions, minutes } }), []);
});

test('a slow device first loses shadows, then pictures, then 3D', () => {
  const events = [];
  const solid = { simplify: () => events.push('simplify') };
  const pacer = createPacer(solid, () => events.push('2d'));
  const smooth = pacer.pace();
  const struggle = () => {
    for (let i = 0; i < 45; i++) pacer.count(200, 100);
  };
  struggle();
  assert.equal(events[0], 'simplify');
  struggle();
  struggle();
  assert.ok(pacer.pace() > smooth);
  assert.equal(events[1], '2d');
});

test('a device that keeps up keeps everything', () => {
  const pacer = createPacer({ simplify: () => assert.fail('simplified') }, () =>
    assert.fail('gave up'),
  );
  const smooth = pacer.pace();
  for (let i = 0; i < 500; i++) pacer.count(smooth, 2);
  assert.equal(pacer.pace(), smooth);
});
