import assert from 'node:assert/strict';
import test from 'node:test';
import { placeOf } from '../../apps/web/src/desktop/wallpaper/life.ts';
import { progressAt } from '../../apps/web/src/desktop/wallpaper/calendar.ts';
import { boxSize } from '../../apps/web/src/desktop/wallpaper/list.ts';
import {
  doors,
  findWay,
  placeOfDoor,
  queues,
} from '../../apps/web/src/desktop/wallpaper/routes.ts';
import { createWorld } from '../../apps/web/src/desktop/wallpaper/world.ts';

const seconds = 0.2;
const plan = (event, more = {}) => ({
  event,
  stage: 0,
  before: 'ordinary',
  patched: false,
  encounters: [],
  ...more,
});
/** Plays a stretch of a day and calls back after every picture. */
function play(plans, from, long, look) {
  const world = createWorld({
    seed: 5,
    calendar: (day) => plans[Math.min(day, plans.length - 1)],
  });
  let total = progressAt(from);
  world.settle(total);
  const { hold } = world.life.crowd;
  let asked = new Set();
  world.life.crowd.hold = (post, barred) => {
    assert.ok(!asked.has(post.key), `${post.key} is in two places`);
    asked.add(post.key);
    return hold(post, barred);
  };
  for (let at = 0; at < long; at += seconds) {
    if (at) world.step(seconds, total);
    const view = world.draw(total, 100 + at);
    look(world, view);
    asked = new Set();
    total += seconds / 60;
  }
}

const inView = ({ x, z }) => x > -150 && x < 800 && z < 60 && z > -475;
const atDoor = ({ x, y, z }) =>
  doors.some((door) => {
    const [dx, dy, dz] = placeOfDoor(door);
    return Math.hypot(x - dx, (y - dy) / 2, z - dz) < 9;
  });
/** On a platform, or beside a bus or a jeepney */
const atRide = ({ x, y, z }) =>
  (y > 30 && x > 485 && x < 545) ||
  (z < -184 && z > -204 && x > 300 && x < 480) ||
  (x > 440 && x < 480 && z > -140 && z < 10);
/** Builders take the hoist inside the tower and swimmers live in the house. */
const atHoist = ({ x, z }) =>
  Math.hypot(x - 410, z + 404) < 9 || (x > 600 && z < -270);

const days = [
  [plan('ordinary', { rain: { from: 13, to: 16.5, heavy: true } })],
  [plan('roadwork')],
  [plan('concert')],
  [plan('marathon'), plan('ordinary', { before: 'marathon' })],
  [plan('fiesta')],
  [
    plan('carfree', {
      encounters: [
        { kind: 'dog', at: 11 },
        { kind: 'balloon', at: 14 },
      ],
    }),
  ],
];
for (const plans of days)
  test(`nobody pops in or out of the picture: ${plans[0].event}`, () => {
    let before;
    let seen = 0;
    play(plans, 5, 300, (world) => {
      const now = new Map(
        world.life.crowd
          .all()
          .map((one) => [one, { x: one.x, y: one.y, z: one.z }]),
      );
      seen = Math.max(seen, now.size);
      const fair = (place) =>
        !inView(place) ||
        atDoor(place) ||
        atRide(place) ||
        atHoist(place) ||
        inCar(place);
      // Two people get out of a car with a drowned engine to push it.
      const inCar = ({ x, y, z }) =>
        y < -1 &&
        world.life.lanes[3].movers.some((mover) => {
          const car = placeOf(world.life.lanes[3], mover.along);
          return (
            mover.drowned &&
            Math.abs(x - car.x - mover.long / 2) < mover.long / 2 &&
            Math.abs(z - car.z) < 5
          );
        });
      // Cyclists and joggers who leave the avenue at 10:00 keep their place.
      const joined = ({ y, z }) => y < 1 && z < -186 && z > -252;
      if (before) {
        for (const [one, place] of now) {
          const last = before.get(one);
          const name = one.key ?? one.role;
          if (!last)
            assert.ok(
              fair(place) || (plans[0].event === 'carfree' && joined(place)),
              `${name} appears at ${Object.values(place)}`,
            );
          else if (inView(place) && inView(last))
            assert.ok(
              Math.hypot(place.x - last.x, place.y - last.y, place.z - last.z) <
                17,
              `${name} jumps to ${Object.values(place)}`,
            );
        }
        for (const [one, last] of before)
          if (!now.has(one))
            assert.ok(
              fair(last),
              `${one.key ?? one.role} vanishes at ${Object.values(last)}`,
            );
      }
      before = now;
    });
    assert.ok(seen > 150, `only ${seen} people`);
  });

test('people come and go by train and by bus', () => {
  const off = { train: 0, bus: 0 };
  const on = { train: 0, bus: 0 };
  let before = new Map();
  play([plan('ordinary')], 7, 90, (world) => {
    const now = new Map();
    for (const one of world.life.crowd.all()) {
      now.set(one, one.state);
      const kind = one.y > 30 ? 'train' : 'bus';
      if (before.size && !before.has(one) && atRide(one)) off[kind]++;
      if (one.state === 'board' && before.get(one) !== 'board') on[kind]++;
    }
    before = now;
  });
  for (const kind of ['train', 'bus']) {
    assert.ok(off[kind] > 3, `${off[kind]} got off a ${kind}`);
    assert.ok(on[kind] > 3, `${on[kind]} got on a ${kind}`);
  }
});

test('a picnic starts with a walk and a blanket, and ends with packing', () => {
  // The first group sits around this place. Only the blanket is flat and lies
  // on the grass there. Handles and leashes that pass by are higher.
  const [x, z] = [92, -96];
  const log = [];
  const note = (what) => log.at(-1) !== what && log.push(what);
  play([plan('ordinary')], 5.5, 120, (world, { list }) => {
    const { crowd } = world.life;
    let cloth = 0;
    for (let i = 0; i < list.boxCount; i++) {
      const [bx, by, bz, long, tall] = list.boxes.subarray(
        i * boxSize,
        i * boxSize + 5,
      );
      if (by > 1.1) continue;
      if (tall > 0.35 && tall < 0.45 && Math.abs(bx - x) < 11)
        if (Math.abs(bz - z) < 7) cloth += long;
    }
    const family = crowd.all().filter(({ key }) => /500[0-3]$/.test(key ?? ''));
    const here = family.filter(({ post }) => post?.here).length;
    if (cloth >= 60 && here === 4) note('eating');
    else if (cloth > 0) note('blanket');
    else if (here > 0) note('standing');
    else if (family.length) note('walking');
    else note('nobody');
  });
  assert.deepEqual(log, ['nobody', 'walking', 'standing', 'blanket', 'eating']);

  const end = [];
  play([plan('ordinary')], 17, 100, (world, { list }) => {
    let cloth = 0;
    for (let i = 0; i < list.boxCount; i++) {
      const k = i * boxSize;
      const { boxes } = list;
      if (boxes[k + 1] < 1.1 && Math.abs(boxes[k + 4] - 0.4) < 0.05)
        if (Math.abs(boxes[k] - x) < 11 && Math.abs(boxes[k + 2] - z) < 7)
          cloth += boxes[k + 3];
    }
    const family = world.life.crowd
      .all()
      .filter(({ key }) => /500[0-3]$/.test(key ?? ''));
    const what =
      cloth >= 60
        ? 'eating'
        : cloth > 0
          ? 'folding'
          : family.length
            ? 'leaving'
            : 'nobody';
    if (end.at(-1) !== what) end.push(what);
  });
  assert.deepEqual(end, ['eating', 'folding', 'leaving', 'nobody']);
});

test('ways cross the avenue only at the crossing or over the walkway', () => {
  const spots = [...doors.map(placeOfDoor), ...Object.values(queues).flat()];
  for (const open of [true, false])
    for (const from of spots)
      for (const to of spots.slice(0, doors.length)) {
        let [x, y, z] = from;
        for (const step of findWay(from, to, 0.7, open)) {
          const median = (z + 219) * (step.z + 219) < 0;
          if (median && Math.min(y, step.y) < 15)
            assert.ok(
              open && Math.abs(x - 202) < 8 && Math.abs(step.x - 202) < 8,
              `${from} to ${to} crosses at ${x}`,
            );
          ({ x, y, z } = step);
        }
        assert.deepEqual([x, y, z], [...to]);
      }
});
