import assert from 'node:assert/strict';
import test from 'node:test';
import { isDark, nextPeriod, timeOfDay } from '../../apps/web/src/daytime.ts';

const at = (hour, minute = 0) => new Date(2026, 5, 1, hour, minute);

test('each period starts on its hour, and dark lasts from sunset to morning', () => {
  for (const [hour, minute, period, dark] of [
    [0, 0, 'night', true],
    [4, 59, 'night', true],
    [5, 0, 'morning', false],
    [11, 59, 'morning', false],
    [12, 0, 'day', false],
    [16, 59, 'day', false],
    [17, 0, 'sunset', true],
    [19, 59, 'sunset', true],
    [20, 0, 'night', true],
  ]) {
    assert.equal(timeOfDay(at(hour, minute)), period);
    assert.equal(isDark(at(hour, minute)), dark);
  }
});

test('the next period is the next boundary, also past midnight', () => {
  for (const [from, to] of [
    [at(4, 59), at(5)],
    [at(5), at(12)],
    [at(16, 59), at(17)],
    [at(17, 30), at(20)],
    [at(20), new Date(2026, 5, 2, 5)],
  ])
    assert.equal(+nextPeriod(from), +to);
});
