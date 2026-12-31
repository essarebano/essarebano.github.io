import assert from 'node:assert/strict';
import test from 'node:test';
import { progressAt } from '../../apps/web/src/desktop/wallpaper/calendar.ts';
import {
  boxSize,
  createList,
} from '../../apps/web/src/desktop/wallpaper/list.ts';
import { railway } from '../../apps/web/src/desktop/wallpaper/makati.ts';
import {
  drawPerson,
  look,
} from '../../apps/web/src/desktop/wallpaper/people.ts';
import {
  doors,
  findWay,
  placeOfDoor,
  queues,
} from '../../apps/web/src/desktop/wallpaper/routes.ts';
import {
  drawVehicle,
  lengths,
} from '../../apps/web/src/desktop/wallpaper/vehicles.ts';
import { createWorld } from '../../apps/web/src/desktop/wallpaper/world.ts';

const plan = {
  event: 'ordinary',
  stage: 0,
  before: 'ordinary',
  patched: false,
  encounters: [],
};
/** Plays a part of an ordinary day in small steps. */
function play(from, long, look) {
  const world = createWorld({ seed: 5, calendar: () => plan });
  let total = progressAt(from);
  world.settle(total);
  for (let at = 0; at < long; at += 0.2) {
    world.step(0.2, total);
    world.draw(total, 100 + at);
    look(world);
    total += 0.2 / 60;
  }
}
const right = ({ x }) => x > railway.sign;
const inStation = ({ x, y, z }) => y > 6 && z < -280 && x > 470 && x < 560;

test('everyone leaves a platform by the stairs on the same side', () => {
  // The way out of each train, to every other door
  for (const [ride, isRight] of [
    ['trainEast', true],
    ['trainWest', false],
  ])
    for (const spot of queues[ride])
      for (const door of doors.filter(({ kind }) => kind !== 'train')) {
        const way = findWay(spot, placeOfDoor(door));
        // Only the part of the way that is on a platform
        const inside = way.filter((at) => at.y > railway.height && at.z < -300);
        assert.ok(inside.length, `${ride} has no way to ${door.id}`);
        // Nobody who leaves on the right goes back in on the left.
        for (const at of inside)
          assert.equal(right(at), isRight, `${ride} to ${door.id}`);
      }
  // The same people on the move. Nobody walks over the tracks.
  const sides = new Map();
  const left = [0, 0];
  play(8, 150, (world) => {
    for (const one of world.life.crowd.all()) {
      if (one.state === 'aboard') continue;
      if (!inStation(one)) {
        const from = sides.get(one);
        if (from !== undefined && one.y < 6) left[Number(from)]++;
        sides.delete(one);
        continue;
      }
      if (!sides.has(one)) sides.set(one, right(one));
      assert.equal(right(one), sides.get(one), `${one.role} changed sides`);
    }
  });
  assert.ok(left[1] > 10, 'people walk down on the right');
  assert.ok(left[0] > 10, 'people walk down on the left');
});

test('people go around walls and stand on the ground', () => {
  const { city } = createWorld({ seed: 5 });
  const solid = [];
  for (let i = 0; i < city.boxCount * boxSize; i += boxSize) {
    const [x, y, z, long, tall, deep] = city.boxes.subarray(i, i + 6);
    // Only what is as wide as a wall, and not the part of a slope
    if (Math.abs(city.boxes[i + 13]) + Math.abs(city.boxes[i + 14]) > 2)
      continue;
    solid.push([
      x - long / 2,
      x + long / 2,
      z - deep / 2,
      z + deep / 2,
      y,
      y + tall,
    ]);
  }
  const under = (x, z) =>
    solid.filter(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const exits = doors
    .filter(({ kind }) => !['train', 'bus'].includes(kind))
    .map(placeOfDoor);
  let looks = 0;
  let inside = 0;
  let afloat = 0;
  let turn = 0;
  play(8, 60, (world) => {
    if (turn++ % 5) return;
    for (const { x, y, z, state, key } of world.life.crowd.all()) {
      if (state === 'aboard' || key || x < -60 || x > 860) continue;
      if (z > 60 || z < -470) continue;
      if (exits.some(([a, b, c]) => Math.hypot(a - x, b - y, c - z) < 12))
        continue;
      looks++;
      const here = under(x, z);
      if (here.some(([, , , , low, high]) => low < y + 8 && high > y + 4))
        inside++;
      const floor = Math.max(
        ...here.map((one) => one[5]).filter((top) => top <= y + 4),
      );
      if (Math.abs(y - floor) > 3) afloat++;
    }
  });
  assert.ok(looks > 4000, `${looks} looks`);
  assert.ok(inside / looks < 0.01, `${inside} of ${looks} inside a wall`);
  assert.ok(afloat / looks < 0.01, `${afloat} of ${looks} off the ground`);
});

const rows = (data, count) =>
  Array.from({ length: count }, (_, i) =>
    data.slice(i * boxSize, (i + 1) * boxSize),
  );
test('a bar keeps its thickness at every angle and reaches both ends', () => {
  for (const [x, y, z] of [
    [20, 0, 0],
    [0, 0, 20],
    [14, 0, 14],
    [18, 5, 0],
    [3, 16, 2],
    [-12, -6, 9],
  ]) {
    const list = createList();
    list.bar(0, 30, 0, x, 30 + y, z, 2, 0xffffff);
    const parts = rows(list.boxes, list.boxCount);
    for (const [, , , long, tall, deep] of parts)
      assert.ok(Math.min(long, tall, deep) >= 2, `${[x, y, z]} is too thin`);
    /** Whether a part comes within the size of the bar */
    const reaches = (px, py, pz) =>
      parts.some(([a, b, c, long, tall, deep, , , , , , , , lean, side]) => {
        const share = Math.min(1, Math.max(0, (py - b) / tall));
        return (
          Math.abs(px - a - lean * share) <= long / 2 + 1 &&
          Math.abs(pz - c - side * share) <= deep / 2 + 1 &&
          py >= b - 1 &&
          py <= b + tall + 1
        );
      });
    for (const share of [0, 0.25, 0.5, 0.75, 1])
      assert.ok(
        reaches(x * share, 30 + y * share, z * share),
        `${[x, y, z]} has a gap at ${share}`,
      );
  }
});

test('vehicles roll on round wheels that touch the road', () => {
  for (const kind of Object.keys(lengths))
    for (const heading of [0, 1, 2, 3]) {
      if (kind === 'digger') continue;
      const list = createList();
      drawVehicle(
        list,
        kind,
        0.4,
        { x: 0, z: 0, heading },
        { dark: 0, braking: false, seconds: 0 },
      );
      const wheels = rows(list.tubes, list.tubeCount).filter(
        ([, y, , , tall]) => y === 0 && tall > 3,
      );
      const least = ['motorcycle', 'delivery'].includes(kind) ? 2 : 4;
      assert.ok(wheels.length >= least, `${kind} has ${wheels.length} wheels`);
    }
});

test('people have a round head above two legs, whichever way they turn', () => {
  for (const heading of [0, 1, 2, 3])
    for (const slant of [-0.6, 0, 0.6]) {
      const list = createList();
      const { neck } = drawPerson(
        list,
        look('casual', 0.3),
        { x: 40, y: 1, z: -20, heading, slant },
        'walk',
        0.2,
      );
      const balls = rows(list.balls, list.ballCount);
      const head = balls.find(([, y]) => Math.abs(y - 1 - neck) < 0.01);
      assert.ok(head, 'a head on the neck');
      assert.ok(Math.hypot(head[0] - 40, head[2] + 20) < 1.5);
      const feet = rows(list.boxes, list.boxCount).filter(([, y]) => y < 2);
      assert.ok(feet.length >= 2, 'two feet near the ground');
      assert.ok(feet.every(([x, , z]) => Math.hypot(x - 40, z + 20) < 4));
    }
});

test('wet pavement reflects the headlights and adds red streaks during braking', () => {
  function reflections(sheen, braking) {
    const list = createList();
    drawVehicle(
      list,
      'car',
      0.4,
      { x: 0, z: 0, heading: 0 },
      { dark: 1, seconds: 0, sheen, braking },
    );
    return rows(list.boxes, list.boxCount).filter(
      ([, y, , , height]) => y > 0 && y < 0.2 && height < 0.1,
    );
  }
  assert.equal(reflections(0, true).length, 0);
  assert.equal(reflections(1, false).length, 2);
  assert.equal(reflections(1, true).length, 4);
  assert.ok(reflections(0.5, false)[0][3] < reflections(1, false)[0][3]);
});
