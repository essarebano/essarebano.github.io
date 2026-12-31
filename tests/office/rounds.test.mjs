import test from 'node:test';
import assert from 'node:assert/strict';
import { names } from '../../apps/web/src/office/objects.js';
import { marks } from '../../apps/web/src/office/effects.js';
import {
  hammyAt,
  isFree,
  pushed,
  startVisit,
  startWork,
  workDone,
} from '../../apps/web/src/office/hamster/routine.js';
import {
  assignment,
  landing,
  stations,
} from '../../apps/web/src/office/hamster/rounds.js';
import {
  shafts,
  sunlightAt,
  sunSpot,
} from '../../apps/web/src/office/sunlight.js';
import {
  cells,
  spriteCell,
  plushPose,
} from '../../apps/web/src/office/hamster/mood.js';

const room = () => ({
  time: 'morning',
  channel: 'news',
  cooling: {},
  door: { open: false },
});

test('every office object has a job with a visible pose, an order and a trip home', () => {
  assert.deepEqual(
    stations.slice().sort(),
    Object.keys(names)
      .filter((key) => key !== 'hamster')
      .sort(),
  );
  for (const key of stations) {
    const state = room();
    startVisit(state, key, 0);
    assert.equal(isFree(state, 100), false);
    assert.ok(assignment(key, state).length > 0);
    assert.equal(hammyAt(state, 0).mood, 'run');
    assert.equal(hammyAt(state, 1400).station, key);
    assert.equal(
      hammyAt(state, 1400).mood,
      key === 'window' ? 'sunbathe' : 'boss',
    );
    for (let t = 0; t < state.visit.duration; t += 57) {
      const { mood, age, spot, next } = hammyAt(state, t);
      assert.ok(next > 0 && age >= 0, key);
      if (spot) assert.ok(Object.values(spot).every(Number.isFinite), key);
      assert.equal(cells[spriteCell(mood, age, spot?.yaw)].mood, mood);
    }
    assert.ok(workDone(state, state.visit.duration));
    assert.equal(hammyAt(state, state.visit.duration).spot, undefined);
  }
});

test('petting pauses the inspection, then following orders settles him down', () => {
  const state = room();
  startVisit(state, 'coffee', 0, 0, true);
  assert.match(assignment('coffee', { empty: true }), /Refill/);
  state.push = pushed(state, 'pet', 300);
  const happy = hammyAt(state, 800);
  assert.equal(happy.mood, 'happy');
  assert.ok(marks(happy).length > 0);
  assert.equal(hammyAt(state, 2220).mood, 'boss');
  state.push = pushed(state, 'thanks', 2400);
  state.visit.done = true;
  assert.equal(hammyAt(state, 4320).mood, 'sniff');
  assert.equal(hammyAt(state, 4320).station, undefined);
  assert.equal(workDone(state, state.visit.duration), false);
  assert.equal(workDone(state, state.visit.duration + 3840), true);
});

test('the manager reacts to the room, even on an unscheduled visit', () => {
  const state = room();
  startVisit(state, 'fan', 0, 0, true);
  assert.equal(hammyAt(state, 4000).mood, 'stretch');
  state.cooling.running = 'fan';
  assert.equal(hammyAt(state, 4000).mood, 'dance');
  startVisit(state, 'tv', 5000, 0, true);
  assert.equal(hammyAt(state, 10000).mood, 'watch');
  state.channel = 'off';
  assert.equal(hammyAt(state, 10000).mood, 'glare');
  startVisit(state, 'chair', 11000, 0, true);
  state.push = pushed(state, 'flight', 11100);
  assert.equal(hammyAt(state, 11700).mood, 'braced');
  startWork(state, 12000, true);
  assert.equal(hammyAt(state, 12000).mood, 'type');
});

test('free drops avoid furniture, and reduced motion skips trips and freezes gestures', () => {
  assert.equal(landing({ x: 141, z: 115 }), 'chair');
  assert.equal(landing({ x: 118, z: 240 }).y, 27);
  const spot = landing({ x: 999, z: -10 });
  assert.ok(spot.x < 300 && spot.z > 0);
  const state = { ...room(), reduceMotion: true, held: { start: 0, spot } };
  assert.deepEqual(hammyAt(state, 10), hammyAt(state, 1500));
  state.held = undefined;
  startVisit(state, spot, 2000, 0, true);
  assert.equal(hammyAt(state, 2010).mood, 'groom');
  assert.equal(hammyAt(state, 2010).age, hammyAt(state, 4000).age);
  assert.equal(hammyAt(state, 12800).mood, 'asleep');
});

test('rest breaks vary with the hour and the channel', () => {
  const state = room();
  assert.equal(hammyAt(state, 18100).mood, 'stir');
  assert.equal(hammyAt(state, 28500).mood, 'stretch');
  assert.equal(hammyAt(state, 31000).mood, 'groom');
  state.time = 'day';
  assert.equal(hammyAt(state, 16000).mood, 'wow');
  state.channel = 'game';
  assert.equal(hammyAt(state, 16000).mood, 'dance');
});

test('the sunny patch and the window share a sit, stretch and return routine', () => {
  for (const time of ['morning', 'day', 'sunset']) {
    const state = { ...room(), time };
    assert.equal(landing(sunSpot, time), 'window');
    startVisit(state, 'window', 0, 0, true);
    for (const t of [200, 7000, 21000]) {
      const { mood, age, spot } = hammyAt(state, t);
      assert.equal(mood, 'sunbathe');
      assert.deepEqual([spot.x, spot.z], [sunSpot.x, sunSpot.z]);
      const pose = plushPose(mood, age);
      assert.equal(pose.eyes, 'closed');
      assert.equal(pose.recline, 0);
      assert.equal(pose.hop, 0);
    }
    assert.equal(hammyAt(state, 22000).mood, 'stretch');
    assert.equal(hammyAt(state, 24200).mood, 'run');
    assert.ok(workDone(state, 25200));
  }
  const night = { ...room(), time: 'night' };
  assert.notEqual(landing(sunSpot, 'night'), 'window');
  startVisit(night, 'window', 0, 0, true);
  assert.equal(hammyAt(night, 1200).mood, 'boss');
});

test('the upper pane casts light past the monitor and desk onto Hammy', () => {
  for (const { beam, pool } of shafts) {
    for (const [x, y, z] of beam.slice(0, 2)) {
      assert.equal(x, 1);
      assert.ok(y > 91 && y < 137);
      assert.ok(z > 151 && z < 178);
    }
    assert.deepEqual(beam.slice(2), pool.slice(2));
    assert.ok(pool.every(([, y]) => y === sunSpot.y));
  }
  assert.ok(sunlightAt(57)[0] > 75);
  const [x, , z] = sunlightAt(sunSpot.y + 21);
  assert.deepEqual([x, z], [sunSpot.x, sunSpot.z]);
});

test('calling Hammy from behind starts facing the visitor without a phantom hop', () => {
  for (const mood of ['pouch', 'stare']) {
    const state = room();
    const spot = { x: 188, y: 0, z: 206 };
    startVisit(state, { spot, mood }, 1000, Math.PI, true);
    for (const t of [1000, 1045, 1090, 1180]) {
      const pose = hammyAt(state, t);
      assert.equal(pose.mood, mood);
      assert.equal(pose.from, undefined);
      assert.equal(Math.abs(pose.spot.yaw), Math.PI);
    }
  }
});

test('recent care shapes the next break, and the effects wear off', () => {
  const state = { ...room(), time: 'day', since: 10000, pettedAt: 9000 };
  assert.equal(hammyAt(state, 11000).mood, 'pancake');
  state.botheredAt = 9500;
  assert.equal(hammyAt(state, 11000).mood, 'stare');
  startVisit(
    state,
    { mood: 'pouch', spot: { x: 188, y: 0, z: 206 } },
    12000,
    0,
    true,
  );
  assert.equal(hammyAt(state, 46000).mood, 'preen');
  assert.equal(hammyAt(state, 151500).mood, 'pouch');
});

test('he builds a nest, twitches in his sleep and returns to the seed cache', () => {
  const state = room();
  assert.equal(hammyAt(state, 15400).mood, 'dream');
  assert.equal(hammyAt(state, 33700).mood, 'nest');
  state.time = 'night';
  const drop = hammyAt(state, 33500);
  const revisit = hammyAt(state, 89200);
  assert.equal(drop.mood, 'stash');
  assert.equal(revisit.mood, 'dig');
  assert.equal(drop.spot.x, revisit.spot.x);
  assert.equal(drop.spot.z, revisit.spot.z);
});
