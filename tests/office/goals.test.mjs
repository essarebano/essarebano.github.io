import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beaten,
  count,
  fresh,
  newTally,
  openGoals,
  reach,
} from '../../apps/web/src/office/goals.js';
import { newRace } from '../../apps/web/src/office/race.js';

const at = (arrivals) => ({ ...newRace(), arrivals });
const add = (tally, event, race = at(0)) => count(tally, event, race);
const all = 2 ** 31 - 1;
/** Every goal but these, counted from 1. */
const except = (...numbers) =>
  numbers.reduce((done, number) => done - 2 ** (number - 1), all);

test('goals are reached one by one and stay reached', () => {
  let tally = newTally();
  assert.equal(reach(0, 0, tally, at(0)), 0);
  assert.deepEqual(openGoals(0), {
    title: 'Next goals · 0 of 31 done',
    names: ['Collect 10 coins', 'Reach the Beach', '2 close passes in a row'],
  });
  for (let i = 0; i < 10; i++) add(tally, { type: 'coin' });
  const one = reach(0, 0, tally, at(0));
  assert.deepEqual(fresh(one, 0), ['Collect 10 coins']);
  assert.equal(openGoals(one).title, 'Next goals · 1 of 31 done');
  assert.equal(openGoals(one).names[0], 'Reach the Beach');
  // The next race counts from nothing, and keeps what was reached.
  tally = newTally();
  assert.equal(reach(one, one, tally, at(0)), one);
  const now = reach(one, one, tally, at(3));
  assert.deepEqual(fresh(now, one), ['Reach the Beach']);
});

test('a race reaches two of the next three goals at most', () => {
  const tally = { ...newTally(), coins: 99, streak: 8, drifts: 9 };
  // The fourth is met too, and waits for its turn.
  const done = reach(0, 0, tally, at(3));
  assert.deepEqual(fresh(done, 0), ['Collect 10 coins', 'Reach the Beach']);
  assert.equal(reach(0, done, tally, at(9)), done);
  const more = reach(done, done, tally, at(3));
  assert.deepEqual(fresh(more, done), [
    '2 close passes in a row',
    'Make a perfect drift',
  ]);
  // After three races without any, one more opens up.
  const stuck = { ...newTally(), drifts: 1 };
  assert.equal(reach(0, 0, stuck, at(0), 2), 0);
  assert.equal(openGoals(0, 2).names.length, 3);
  assert.deepEqual(fresh(reach(0, 0, stuck, at(0), 3), 0), [
    'Make a perfect drift',
  ]);
  assert.equal(openGoals(0, 3).names[3], 'Make a perfect drift');
});

test('rivals, jumps, close passes and brave legs count', () => {
  const tally = newTally();
  add(tally, { type: 'close', streak: 5, jumped: true });
  add(tally, { type: 'close', streak: 1, jumped: false });
  assert.equal(tally.streak, 5);
  assert.equal(tally.jumps, 1);
  // Only pink sparks make a perfect one.
  for (const tier of [1, 2, 3]) add(tally, { type: 'drift', tier });
  assert.equal(tally.drifts, 1);
  // Neither the police nor ordinary traffic is on the roster.
  for (const rival of ['Bert', 'Bert', 'Police', undefined])
    add(tally, { type: 'pass', rival });
  assert.deepEqual(tally.passed, { Bert: 2 });
  assert.equal(beaten(tally), 2);
  // The first leg starts in a low gear. Shifting down spoils a later one.
  const arrive = (gear) => add(tally, { type: 'arrival' }, { ...at(0), gear });
  for (const [gear, legs] of [
    [6, 0],
    [5, 1],
    [6, 2],
  ]) {
    arrive(gear);
    assert.equal(tally.fast, legs);
  }
  add(tally, { type: 'coin' }, { ...at(0), gear: 4 });
  arrive(6);
  assert.equal(tally.fast, 0);
});

test('every goal can be reached, and the last one says so', () => {
  const tally = newTally();
  const many = { type: 'close', streak: 8, jumped: true };
  const race = { ...at(35), gear: 6, earned: 100000 };
  const names = ['Toto', 'Bert', 'Kamote', 'Joy', 'Nico', 'Zigzag'];
  for (let i = 0; i < 150; i++) {
    for (const type of ['coin', 'bend', 'cleared', 'heart', 'hold', 'arrival'])
      add(tally, { type }, race);
    add(tally, { type: 'drift', tier: 3 }, race);
    add(tally, many, race);
    for (const rival of names) add(tally, { type: 'pass', rival }, race);
  }
  for (let number = 1; number <= 31; number++) {
    const before = except(number);
    assert.equal(reach(before, before, tally, race), all, 'goal ' + number);
    assert.equal(reach(before, before, newTally(), at(0)), before);
  }
  assert.deepEqual(openGoals(all), {
    title: 'All 31 goals reached',
    names: [],
  });
});
