import assert from 'node:assert/strict';
import test from 'node:test';
import {
  count,
  fresh,
  newTally,
  nextGoal,
  reach,
} from '../../apps/web/src/office/goals.js';
import { newRace } from '../../apps/web/src/office/race.js';

const at = (arrivals) => ({ ...newRace(), arrivals });

test('goals are reached one by one and stay reached', () => {
  let tally = newTally();
  assert.equal(reach(0, tally, at(0)), 0);
  assert.equal(nextGoal(0), 'Goal 1 of 15 · Collect 10 coins');
  for (let i = 0; i < 10; i++) count(tally, { type: 'coin' });
  const one = reach(0, tally, at(0));
  assert.deepEqual(fresh(one, 0), ['Collect 10 coins']);
  assert.equal(nextGoal(one), 'Goal 2 of 15 · Reach the Beach');
  // The next race counts from nothing, and keeps what was reached.
  tally = newTally();
  assert.equal(reach(one, tally, at(0)), one);
  assert.deepEqual(fresh(reach(one, tally, at(3)), one), ['Reach the Beach']);
});

test('rivals, jumps and close passes count towards goals', () => {
  const tally = newTally();
  count(tally, { type: 'close', streak: 5, jumped: true });
  count(tally, { type: 'close', streak: 1, jumped: false });
  // Neither the police nor ordinary traffic is on the roster.
  for (const rival of ['Bert', 'Bert', 'Police', undefined])
    count(tally, { type: 'pass', rival });
  assert.deepEqual(tally.passed, { Bert: 2 });
  assert.deepEqual(fresh(reach(0, tally, at(0)), 0), [
    'Make 2 close passes in a row',
    'Jump over a car',
    'Pass Bert twice in a race',
    'Make 5 close passes in a row',
  ]);
  assert.ok(reach(0, tally, at(4)) > reach(0, tally, at(3)));
  count(tally, { type: 'hit' });
  assert.equal(reach(0, tally, at(4)), reach(0, tally, at(3)));
});

test('every goal can be reached, and the last one says so', () => {
  const tally = newTally();
  const many = { type: 'close', streak: 8, jumped: true };
  for (let i = 0; i < 10; i++) {
    for (const type of ['coin', 'cleared', 'heart']) count(tally, { type });
    count(tally, many);
    for (const rival of ['Toto', 'Bert', 'Kamote', 'Joy', 'Nico', 'Zigzag'])
      count(tally, { type: 'pass', rival });
  }
  const all = reach(0, tally, at(20));
  assert.equal(all, 2 ** 15 - 1);
  assert.equal(nextGoal(all), 'All 15 goals reached');
});
