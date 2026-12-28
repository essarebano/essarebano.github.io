import assert from 'node:assert/strict';
import test from 'node:test';
import { nextStep, steps } from '../../apps/web/src/office/guide.js';
import { createPace } from '../../apps/web/src/office/view.js';

test('tips wait for what is still undone, in any order', () => {
  assert.equal(nextStep(new Set()), 'touch');
  assert.equal(nextStep(new Set(['look'])), 'touch');
  assert.equal(nextStep(new Set(['look', 'touch'])), 'start');
  assert.equal(nextStep(new Set(steps)), undefined);
});

/** Feeds the gaps between frames and counts the calls. */
function run(gaps, events = {}) {
  let calls = 0;
  const pace = createPace(() => calls++);
  let time = 1000;
  gaps.forEach((gap, i) => {
    if (events[i] === 'pause') pace.pause();
    pace.tick((time += gap));
  });
  return calls;
}
const many = (gap, count) => Array(count).fill(gap);

test('only a device that stays slow draws the room less often', () => {
  assert.equal(run(many(120, 400)), 1);
  assert.equal(run(many(16, 400)), 0);
  // A steady 20 pictures a second is still fine.
  assert.equal(run(many(50, 400)), 0);
  // Loading, a few long pauses and a hidden page say nothing about it.
  assert.equal(run([...many(300, 20), ...many(16, 200)]), 0);
  assert.equal(run(many(16, 400).map((gap, i) => (i % 5 ? gap : 200))), 0);
  assert.equal(run(many(5000, 10), { 5: 'pause' }), 0);
});
