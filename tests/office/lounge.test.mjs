import test from 'node:test';
import assert from 'node:assert/strict';
import {
  across,
  bench,
  cork,
  doorPose,
  floor,
  fluff,
  fluffPose,
  places,
  swing,
} from '../../apps/web/src/office/layout.js';
import {
  airflow,
  dial,
  fanPose,
  handOver,
  newCooling,
  press,
  shiftOver,
  wisps,
} from '../../apps/web/src/office/cooling.js';
import {
  couchAt,
  hammyAt,
  isFree,
  loungeLength,
  pushed,
  startLounging,
  workDone,
} from '../../apps/web/src/office/hamster/routine.js';

test('everything stands inside the room, and the far corner mirrors it', () => {
  for (const [name, { x, y, z }] of Object.entries(places)) {
    assert.ok(x >= 0 && x <= floor.w && z >= 0 && z <= floor.d, name);
    assert.ok(y > 0 && y < 160, name);
    assert.deepEqual(across(across({ x, y, z })), { x, y, z });
  }
});

test('the entry bench fits between the cabinet and the door, and the corkboard past the clock', () => {
  const [near, far] = [bench - 23, bench + 23];
  assert.ok(near - (places.cabinet.z + 47.5) >= 5);
  // The door frame and the leaf, which swings from its far edge
  assert.ok(places.door.z - 39 - far >= 5);
  const { angle } = doorPose({ door: { open: true, since: -Infinity } }, 0);
  assert.ok(places.door.z + 30 - 60 * Math.cos(angle) - far >= 5);
  assert.ok(Math.abs(places.bag.z - bench) <= 5);
  assert.ok(cork.x - 30 > 211 + 20 && cork.x + 30 < floor.w);
});

test('nothing touches the side table, not even Hammy on his way to the couch', () => {
  const { x, z } = places.table;
  const radius = 14;
  const gap = (px, pz) => Math.hypot(px - x, pz - z) - radius;
  // The front of the couch, the corner of the desk and the foot of the fan
  assert.ok(Math.abs(z - 281) - radius >= 25);
  assert.ok(gap(75, 201) >= 25);
  assert.ok(gap(places.fan.x, places.fan.z) >= 40);
  for (const time of ['morning', 'day']) {
    const state = { time, channel: 'news', since: 0, channelSince: 0 };
    startLounging(state, 0);
    for (let t = 0; t < loungeLength; t += 8) {
      const { spot } = hammyAt(state, t);
      if (spot) assert.ok(gap(spot.x, spot.z) > 18, `${time} at ${t}`);
    }
  }
});

test('the aircon and fan share one outlet and take turns on the timer', () => {
  let cooling = newCooling();
  assert.equal(cooling.running, null);
  cooling = press(cooling, 'aircon', 1000);
  assert.deepEqual([cooling.running, cooling.auto], ['aircon', true]);
  assert.equal(dial({ cooling }, 1000 + shiftOver / 2), 0.5);
  cooling = handOver(cooling, 1000 + shiftOver);
  assert.deepEqual([cooling.running, cooling.auto], ['fan', true]);
  cooling = handOver(cooling, 1000 + 2 * shiftOver);
  assert.equal(cooling.running, 'aircon');
  // Tapping the other one hands over at once. Tapping it again cuts the power.
  cooling = press(cooling, 'fan', 50000);
  assert.deepEqual([cooling.running, cooling.auto], ['fan', true]);
  cooling = press(cooling, 'fan', 51000);
  assert.deepEqual([cooling.running, cooling.auto], [null, false]);

  // On its own the fan keeps running until the timer is switched on.
  cooling = press(newCooling(), 'fan', 0);
  assert.deepEqual([cooling.running, cooling.auto], ['fan', false]);
  cooling = press(cooling, 'switcher', 100);
  assert.deepEqual([cooling.running, cooling.auto], ['fan', true]);
  assert.equal(press(cooling, 'switcher', 200).running, null);
  assert.equal(press(newCooling(), 'switcher', 0).running, 'aircon');
});

test('the fan speeds up and coasts to a stop without a jump', () => {
  let cooling = press(newCooling(), 'fan', 0);
  let last = 0;
  for (let t = 0; t < 12000; t += 10) {
    if (t === 5000) cooling = press(cooling, 'fan', t);
    if (t === 5300) cooling = press(cooling, 'fan', t);
    if (t === 7000) cooling = press(cooling, 'fan', t);
    const { spin } = fanPose({ cooling }, t);
    assert.ok(spin >= last - 1e-9 && spin - last < 0.25, `${spin} at ${t}`);
    last = spin;
  }
  assert.equal(fanPose({ cooling }, 12000).moving, false);
  assert.equal(fanPose({ cooling, reduceMotion: true }, 500).moving, false);
});

test('air circulates through the whole room and never leaves it', () => {
  for (const key of ['aircon', 'fan']) {
    const state = { cooling: press(newCooling(), key, 0) };
    const reach = { x: [999, 0], y: [999, 0], z: [999, 0] };
    for (let t = 0; t < 20000; t += 50)
      for (let i = 0; i < wisps; i++) {
        const wisp = airflow(state, t, i);
        if (!wisp) continue;
        assert.ok(wisp.strength >= 0 && wisp.strength <= 1);
        for (const p of wisp.points) {
          assert.ok(p.x > 0 && p.x < floor.w, `x ${p.x}`);
          assert.ok(p.y > 0 && p.y < 155, `y ${p.y}`);
          assert.ok(p.z > 0 && p.z < floor.d, `z ${p.z}`);
          for (const axis of ['x', 'y', 'z']) {
            reach[axis][0] = Math.min(reach[axis][0], p[axis]);
            reach[axis][1] = Math.max(reach[axis][1], p[axis]);
          }
        }
      }
    assert.ok(reach.x[1] - reach.x[0] > floor.w * 0.7, `${key} ${reach.x}`);
    assert.ok(reach.z[1] - reach.z[0] > floor.d * 0.5, `${key} ${reach.z}`);
    assert.equal(airflow({ ...state, reduceMotion: true }, 5000, 0), null);
  }
  assert.equal(airflow({ cooling: newCooling() }, 5000, 0), null);
});

test('the door, jacket and pillows settle, and hold still without motion', () => {
  const door = { open: true, since: 1000 };
  assert.equal(doorPose({ door }, 1000).angle, 0);
  const open = doorPose({ door }, 1000 + swing);
  assert.ok(open.angle > 0.3 && open.sway === 0);
  assert.ok(Math.abs(doorPose({ door }, 1000 + swing - 1).sway) < 0.02);
  assert.deepEqual(doorPose({ door, reduceMotion: true }, 1001), open);
  assert.equal(
    doorPose({ door: { open: false, since: -Infinity } }, 0).angle,
    0,
  );

  const flat = { hop: 0, puff: 1 };
  assert.deepEqual(fluffPose({ fluffed: -Infinity }, 0), flat);
  assert.ok(fluffPose({ fluffed: 0 }, 160).hop > 8);
  for (let i = 0; i < 4; i++)
    assert.deepEqual(fluffPose({ fluffed: 0 }, fluff + 300, i), flat);
  assert.deepEqual(fluffPose({ fluffed: 0, reduceMotion: true }, 160), flat);
});

const room = (time) => ({
  time,
  channel: time === 'day' ? 'series' : 'news',
  since: 0,
  channelSince: 0,
});

test('Hammy spends a while on the couch and hops back to his chair', () => {
  for (const [time, mood] of [
    ['morning', 'asleep'],
    ['day', 'watch'],
  ]) {
    const state = room(time);
    startLounging(state, 5000);
    assert.ok(!isFree(state, 5000));
    let last;
    for (let t = 0; t < loungeLength; t += 8) {
      const doing = hammyAt(state, 5000 + t);
      assert.equal(doing.base, 'lounge');
      const { spot } = doing;
      if (last)
        assert.ok(
          Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z) < 6,
          `${time} jumped at ${t}`,
        );
      last = spot;
    }
    const settled = hammyAt(state, 5000 + 9000);
    assert.equal(settled.mood, mood);
    assert.equal(settled.spot.x, couchAt.x);
    assert.ok(!workDone(state, 5000 + loungeLength - 1));
    assert.ok(workDone(state, 5000 + loungeLength));
    assert.equal(hammyAt(state, 5000 + loungeLength).spot, undefined);
  }
});

test('on the couch he reacts to every push and then settles down again', () => {
  for (const [time, mood] of [
    ['morning', 'asleep'],
    ['day', 'watch'],
  ])
    for (const kind of ['poke', 'fluff', 'nudge', 'spin', 'flight'])
      for (const at of [400, 9000]) {
        const state = room(time);
        startLounging(state, 0);
        state.push = pushed(state, kind, at);
        const seen = new Set();
        for (let t = at; t < at + 14000; t += 50) {
          const doing = hammyAt(state, t);
          assert.ok(doing.spot && !doing.hidden, `${kind} at ${t}`);
          seen.add(doing.mood);
        }
        assert.ok(seen.size > 1, `${time} ${kind}`);
        assert.equal(hammyAt(state, at + 14000).mood, mood);
      }
});
