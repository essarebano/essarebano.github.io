import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import {
  colors,
  portraitPath,
  renderCell,
  renderPortrait,
  renderSheet,
  sheetPath,
} from '../../scripts/render-hamster.mjs';
import { beginMotion, chairPose } from '../../apps/web/src/office/chair.js';
import { effects, marks } from '../../apps/web/src/office/effects.js';
import { hamster, palette } from '../../apps/web/src/office/hamster/model.js';
import {
  amble,
  gallop,
  gaitPhases,
  travel,
  dash,
  cell,
  cells,
  headings,
  plushPose,
  spriteCell,
  speeds,
  touchdown,
  restYaw,
} from '../../apps/web/src/office/hamster/mood.js';
import {
  deskWork,
  habitAt,
  hammyAt,
  isFree,
  pushed,
  shiftLength,
  startWork,
  workDone,
} from '../../apps/web/src/office/hamster/routine.js';

const turn = 2 * Math.PI;
const from = (kind, previous) => beginMotion(previous, kind);

function readPng(path) {
  const file = readFileSync(path);
  const data = [];
  let colours;
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT')
      data.push(file.subarray(at + 8, at + 8 + size));
    if (file.toString('latin1', at + 4, at + 8) === 'PLTE')
      colours = [...file.subarray(at + 8, at + 8 + size)];
    at += size + 12;
  }
  return {
    size: [file.readUInt32BE(16), file.readUInt32BE(20)],
    colours,
    rows: inflateSync(Buffer.concat(data)),
  };
}

test('the committed sprite sheet and portrait match the 3D model', () => {
  for (const [path, image, block] of [
    [sheetPath, renderSheet(), cell],
    // The portrait repeats each pixel 8 times in both directions.
    [portraitPath, renderPortrait(), 8],
  ]) {
    const { size, colours, rows } = readPng(path);
    const { width, height, pixels } = image;
    assert.deepEqual(size, [width, height]);
    assert.deepEqual(
      colours,
      colors.flat(),
      'Colours differ. Run pnpm sprites.',
    );
    const different = new Map();
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (rows[y * (width + 1) + 1 + x] !== pixels[y * width + x]) {
          const frame = `${Math.floor(x / block)}, ${Math.floor(y / block)}`;
          different.set(frame, (different.get(frame) ?? 0) + 1);
        }
    // Allow for rounding in another JavaScript engine's trigonometry.
    if (path === portraitPath)
      assert.ok(different.size < 3, 'Portrait differs. Run pnpm sprites.');
    else
      for (const [frame, count] of different)
        assert.ok(count < 3, `Frame ${frame} differs. Run pnpm sprites.`);
  }
});

test('no frame is clipped by its cell', () => {
  const { width, height, pixels } = renderSheet();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if ([0, cell - 1].includes(x % cell) || [0, cell - 1].includes(y % cell))
        assert.equal(pixels[y * width + x], 0, `Clipped at ${x}, ${y}`);
});

test('every push ends at rest facing the room without a jump', () => {
  for (const kind of ['nudge', 'spin', 'flight']) {
    const motion = from(kind);
    const { start, duration } = motion;
    let last = chairPose(motion, start);
    for (let t = 1; t <= duration; t++) {
      const pose = chairPose(motion, start + t);
      const moved = Math.abs(pose.angle - last.angle) % turn;
      assert.ok(Math.min(moved, turn - moved) < 0.03, `${kind} turns at ${t}`);
      for (const key of ['lift', 'offset', 'sink'])
        assert.ok(
          Math.abs(pose[key] - last[key]) < 1,
          `${kind} ${key} at ${t}`,
        );
      last = pose;
    }
    assert.deepEqual(last, { angle: 0, lift: 0, offset: 0, sink: 0 });
    for (let i = 0; i < 500; i++) {
      const start = 1234 + i * 0.7131;
      assert.equal(chairPose({ ...motion, start }, start + duration).angle, 0);
    }
  }
});

test('a quick second push takes over from the current angle', () => {
  const nudge = from('nudge');
  nudge.start -= 150;
  const before = chairPose(nudge, performance.now());
  const spin = from('spin', nudge);
  const after = chairPose(spin, spin.start);
  assert.ok(Math.abs(after.angle - before.angle) < 0.05);
  assert.ok(Math.abs(after.offset - before.offset) < 0.5);
  assert.ok(Math.abs(after.sink - before.sink) < 0.1);
  assert.equal(spin.target, turn);
});

const room = (time, more) => ({
  time,
  channel: time === 'morning' ? 'news' : 'series',
  since: 0,
  ...more,
});
/** Push him at a moment and list each mood until he is back to his routine. */
function reactions(state, kind, start = 10000) {
  state.push = pushed(state, kind, start);
  const seen = [];
  const total = state.push.steps.reduce((sum, { ms }) => sum + ms, 0);
  for (let t = 0; t < total; t += 10) {
    const { mood } = hammyAt(state, start + t);
    if (seen.at(-1) !== mood) seen.push(mood);
  }
  return [seen, hammyAt(state, start + total + 1)];
}

test('Hammy naps in the morning, watches TV in the afternoon and runs at night', () => {
  assert.deepEqual(['morning', 'day', 'sunset', 'night'].map(habitAt), [
    'nap',
    'watch',
    'run',
    'run',
  ]);
  assert.equal(hammyAt(room('morning'), 5000).mood, 'asleep');
  assert.equal(hammyAt(room('day'), 5000).mood, 'watch');
  assert.equal(hammyAt(room('morning'), 5000).spot, undefined);
  const seen = new Set();
  for (let t = 0; t < 60000; t += 50) seen.add(hammyAt(room('night'), t).mood);
  assert.deepEqual([...seen].sort(), [
    'carrySeeds',
    'dig',
    'forage',
    'groom',
    'pivot',
    'pivotFull',
    'pouch',
    'recover',
    'run',
    'scratch',
    'scrub',
    'sniff',
    'sprint',
    'stare',
    'stash',
    'stretch',
    'walk',
  ]);
});

test('he sleeps through a nudge but not a spin or a flight', () => {
  const [nudge, after] = reactions(room('morning'), 'nudge');
  assert.deepEqual(nudge, ['stir']);
  assert.equal(after.mood, 'asleep');
  assert.deepEqual(reactions(room('morning'), 'spin')[0], [
    'startled',
    'dizzy',
    'cross',
    'sigh',
  ]);
  assert.deepEqual(reactions(room('morning'), 'flight')[0], [
    'braced',
    'dizzy',
    'cross',
    'groom',
    'sigh',
  ]);
});

test('he notices a new channel and minds when his show goes off', () => {
  const state = room('day', { channelSince: 5000 });
  assert.equal(hammyAt(state, 5100).mood, 'wow');
  assert.equal(hammyAt(state, 6400).mood, 'watch');
  state.channel = 'off';
  assert.equal(hammyAt(state, 6400).mood, 'glare');
  const [seen, after] = reactions(room('day'), 'nudge');
  assert.deepEqual(seen, ['startled', 'cross']);
  assert.equal(after.mood, 'watch');
});

test('from the floor he freezes, scolds or takes cover, then carries on', () => {
  for (const kind of ['nudge', 'poke'])
    assert.deepEqual(reactions(room('night'), kind)[0], ['startled']);
  assert.deepEqual(reactions(room('night'), 'spin')[0], ['cross']);
  assert.deepEqual(reactions(room('night'), 'flight')[0], [
    'run',
    'braced',
    'startled',
    'cross',
    'run',
  ]);
});

test('he works a shift at the desk and finishes it after an interruption', () => {
  for (const time of ['morning', 'day', 'night']) {
    const state = room(time);
    assert.ok(isFree(state, 10000));
    startWork(state, 10000);
    assert.ok(!isFree(state, 10000));
    const seen = new Set();
    let keys = 0;
    for (let t = 0; t < shiftLength; t += 20) {
      const { mood, desk } = hammyAt(state, 10000 + t);
      assert.ok(desk);
      seen.add(mood);
      const work = deskWork(state, 10000 + t);
      assert.ok(work.keys >= keys && work.mouse >= 0 && work.mouse <= 5);
      keys = work.keys;
    }
    assert.ok(keys > 60);
    assert.deepEqual([...seen].sort(), ['run', 'shove', 'sniff', 'type']);
    assert.ok(workDone(state, 10001 + shiftLength));
  }
  const state = room('day');
  startWork(state, 0);
  assert.deepEqual(reactions(state, 'poke', 3000)[0], ['glare']);
  assert.ok(!workDone(state, shiftLength + 100));
  assert.ok(workDone(state, shiftLength + 1701));
  const flying = room('day');
  startWork(flying, 0);
  assert.deepEqual(reactions(flying, 'flight', 3000)[0], [
    'run',
    'braced',
    'startled',
    'cross',
    'run',
  ]);
  assert.equal(isFree(room('day', { reduceMotion: true }), 0), false);
});

test('he never jumps from one place to another or walks through the chair', () => {
  const states = [
    ['floor', room('night')],
    ['floor after a push', room('night')],
    ['desk', room('day')],
    ['desk from the floor', room('night')],
  ];
  for (const [name, state] of states) {
    if (/desk/.test(name)) startWork(state, 2000);
    for (const kind of ['', 'poke', 'spin', 'flight'])
      for (const at of [2500, 6300, 11000, 15100]) {
        const own = { ...state, push: undefined };
        if (kind) own.push = pushed(own, kind, at);
        let last;
        for (let t = at; t < at + 16000; t += 8) {
          const { spot, desk } = hammyAt(own, t);
          if (last && spot && last.desk === desk) {
            const far = Math.hypot(
              spot.x - last.x,
              spot.y - last.y,
              spot.z - last.z,
            );
            assert.ok(far < 6, `${name} ${kind} ${at} moved ${far} at ${t}`);
          }
          if (spot && !desk && spot.y < 10)
            assert.ok(Math.hypot(spot.x - 141, spot.z - 115) > 38);
          last = spot && { ...spot, desk };
        }
      }
  }
});

test('without motion every mood is one still picture in one place', () => {
  for (const time of ['morning', 'day', 'night']) {
    const state = room(time, { reduceMotion: true });
    const still = ({ mood, age, spot }) => ({ mood, age, spot });
    assert.deepEqual(still(hammyAt(state, 4000)), still(hammyAt(state, 47000)));
    for (const kind of ['nudge', 'spin', 'flight']) {
      state.push = pushed(state, kind, 50000);
      const first = still(hammyAt(state, 50010));
      assert.deepEqual(still(hammyAt(state, 50900)), first);
    }
  }
});

test('the sprite sheet has a cell for every mood and direction', () => {
  for (const [mood, count] of [
    ['startled', headings],
    ['braced', headings],
    ['run', headings / 2],
    ['walk', headings / 2],
    ['carrySeeds', headings / 2],
    ['sniff', headings / 2],
    ['sprint', headings / 2],
  ]) {
    const seen = new Set();
    for (let i = -headings; i < 2 * headings; i++)
      seen.add(spriteCell(mood, 0, restYaw + (i * turn) / headings));
    assert.equal(seen.size, count);
    for (const i of seen) assert.equal(cells[i].mood, mood);
  }
  for (const mood of new Set(cells.map((c) => c.mood)))
    for (let age = 0; age < 9000; age += 37)
      assert.equal(cells[spriteCell(mood, age)].mood, mood);
});

test('particles belong to launch and landing and fade out', () => {
  const motion = from('flight');
  const at = (t) => effects(motion, motion.start + t);
  assert.equal(at(0).puffs.length, 0);
  assert.ok(at(550).puffs.length > 20);
  assert.ok(at(550).sparks.length > 5);
  assert.equal(at(touchdown - 200).puffs.length, 0);
  assert.ok(at(touchdown + 120).puffs.length > 15);
  assert.equal(at(4600).puffs.length + at(4600).sparks.length, 0);
  // The 3D room draws at most this many of each and five signs.
  for (let t = 0; t < 4600; t += 10) {
    assert.ok(Math.max(at(t).puffs.length, at(t).sparks.length) <= 120);
    for (const mood of ['asleep', 'startled', 'dizzy', 'sigh', 'glare'])
      assert.ok(marks({ mood, age: t }).length <= 5);
  }
  for (const kind of ['nudge', 'spin'])
    assert.deepEqual(effects(from(kind), performance.now() + 300), {
      puffs: [],
      sparks: [],
    });
});

test('every pose fits the 3D buffers and stays finite', () => {
  const source = readFileSync(
    new URL('../../apps/web/src/office/solid/plush.js', import.meta.url),
    'utf8',
  );
  const capacity = Number(source.match(/capacity = (\d+)/)[1]);
  for (const mood of new Set(cells.map((c) => c.mood)))
    for (const age of [0, 110, 330, 640, 1000, 2800]) {
      const { position, normal } = hamster(plushPose(mood, age));
      assert.ok(position.length / 3 <= capacity, `${mood} at ${age}`);
      assert.ok([...position, ...normal].every(Number.isFinite));
    }
});

test('only the nose moves during the blank stare, in both renderers', () => {
  const still = plushPose('stare', 0);
  const sniff = plushPose('stare', 200);
  assert.deepEqual({ ...sniff, twitch: 0 }, still);
  assert.equal(still.eyes, 'open');
  assert.deepEqual(hamster(still).features.left, hamster(sniff).features.left);
  assert.notDeepEqual(
    hamster(still).features.nose,
    hamster(sniff).features.nose,
  );
  const picture = (t) => renderCell(cells[spriteCell('stare', t)]);
  assert.notDeepEqual(picture(0), picture(200));
  assert.deepEqual(picture(200), picture(500));
  assert.deepEqual(picture(0), picture(800));
});

test('each seed disappears into a different pouch before he washes', () => {
  const first = plushPose('pouch', 500);
  const left = plushPose('pouch', 1250);
  const second = plushPose('pouch', 2100);
  const full = plushPose('pouch', 3500);
  assert.equal(first.seed, 1);
  assert.equal(left.seed, 0);
  assert.ok(left.cheek < 0 && left.puff > first.puff);
  assert.equal(second.seed, 1);
  assert.equal(full.seed, 0);
  assert.equal(full.cheek, 0);
  assert.ok(full.puff > left.puff);
  assert.ok(hamster(first).parts.some((part) => part.group === 'seed'));
  assert.ok(!hamster(full).parts.some((part) => part.group === 'seed'));
  assert.ok(plushPose('scrub', 700).sweep * plushPose('scrub', 1900).sweep < 0);
});

test('naps alternate and steps get faster from a walk to a sprint', () => {
  const morning = room('morning');
  assert.deepEqual(
    [5000, 22000, 62000].map((t) => hammyAt(morning, t).mood),
    ['asleep', 'curl', 'loaf'],
  );
  const night = room('night');
  const speed = (t) => {
    const a = hammyAt(night, t),
      b = hammyAt(night, t + 100);
    return Math.hypot(a.spot.x - b.spot.x, a.spot.z - b.spot.z);
  };
  assert.ok(speed(9000) < speed(1000) && speed(1000) < speed(15000));
  assert.equal(plushPose('walk', 170).hop, 0);
  assert.equal(plushPose('run', 32).hop, 0);
  assert.ok(plushPose('sprint', 100).hop > plushPose('run', 65).hop);
});

test('four paws alternate on the rug and the forepaws lift clear when he stands', () => {
  // Measure the mesh itself, including the toes. The floor is y=0 and
  // the nose points along +z, regardless of how the room is turned.
  function paws(mood, age) {
    const { position, parts } = hamster(plushPose(mood, age));
    for (let i = 1; i < position.length; i += 3)
      assert.ok(position[i] >= -0.1, mood + ' sinks into the rug');
    return ['arm1', 'arm-1', 'foot1', 'foot-1'].map((group) => {
      let floor = Infinity,
        near = -Infinity,
        far = Infinity;
      for (const part of parts) {
        if (part.group !== group) continue;
        for (let i = part.first; i < part.first + part.count; i++) {
          floor = Math.min(floor, position[3 * i + 1]);
          far = Math.min(far, position[3 * i + 2]);
          near = Math.max(near, position[3 * i + 2]);
        }
      }
      return { floor, near, far };
    });
  }
  const lifted = [];
  for (let i = 0; i < 8; i++) {
    const age = (i * amble) / 8;
    const feet = paws('walk', age);
    assert.ok(feet.every((paw) => paw.floor >= -0.1));
    assert.ok(feet.filter((paw) => paw.floor < 0.2).length >= 2);
    assert.ok(feet.slice(0, 2).every((paw) => paw.far > 0));
    assert.ok(feet.slice(2).every((paw) => paw.near < 0));
    if (i % 2 === 1) lifted.push(feet.findIndex((paw) => paw.floor > 3));
  }
  assert.deepEqual(lifted, [3, 1, 2, 0]);
  const standing = paws('sniff', 0);
  assert.ok(standing.slice(0, 2).every((paw) => paw.floor > 12));
  assert.ok(standing.slice(2).every((paw) => Math.abs(paw.floor) < 0.2));
  assert.deepEqual(
    paws('run', gallop / 4).map((paw) => paw.floor > 2),
    [false, true, true, false],
  );
  assert.ok(paws('sprint', dash / 2).every((paw) => paw.floor > 1));
});

test('the walk has a narrow front track and a brief recovery swing', () => {
  const pose = plushPose('walk', 0);
  const { position, parts } = hamster(pose);
  const width = (group) => {
    const paw = parts.find(
      (p) => p.group === group && p.color === palette.pink,
    );
    const xs = Array.from(
      { length: paw.count },
      (_, i) => position[(paw.first + i) * 3],
    );
    return Math.max(...xs) + Math.min(...xs);
  };
  const ratio = width('arm1') / width('foot1');
  assert.ok(ratio > 0.55 && ratio < 0.7);
  assert.equal(amble, 500);
  for (const key of ['frontLeft', 'hindLeft']) {
    let planted = 0;
    for (let i = 0; i < 100; i++) {
      const t = (i * amble) / 100;
      if (plushPose('walk', t)[key][1] === 0) planted++;
    }
    assert.ok(planted >= 70 && planted <= 76);
  }
  // As he eases in and out of a step, his planted forepaw moves back
  // by exactly the length of the arc that his body covers.
  const night = room('night');
  for (const t of [8650, 9300, 10800]) {
    const a = hammyAt(night, t),
      b = hammyAt(night, t + 30);
    assert.equal(a.mood, 'walk');
    const distance = Math.hypot(a.spot.x - b.spot.x, a.spot.z - b.spot.z);
    const get = (moment) => plushPose('walk', moment.age).frontLeft;
    assert.equal(get(a)[1] + get(b)[1], 0);
    assert.ok(
      Math.abs((get(a)[0] - get(b)[0]) * Math.SQRT1_2 - distance) < 0.001,
    );
    assert.ok(distance <= 30 * speeds.walk);
  }
});

test('Hammy finishes a scent trail and empties both pouches before his next shift', () => {
  const state = room('night');
  const sequence = [];
  for (let t = 20000; t < 34800; t += 50) {
    const { mood, age } = hammyAt(state, t);
    if (sequence.at(-1) !== mood) sequence.push(mood);
    assert.equal(isFree(state, t), false);
    if (mood === 'carrySeeds') assert.ok(plushPose(mood, age).puff > 1.4);
  }
  assert.deepEqual(sequence, [
    'walk',
    'pivot',
    'forage',
    'pivot',
    'walk',
    'pivot',
    'pouch',
    'pivotFull',
    'carrySeeds',
    'pivotFull',
    'stash',
    'pivot',
  ]);
  assert.ok(isFree(state, 35000));
  assert.ok(plushPose('forage', 480).sway * plushPose('forage', 1440).sway < 0);
  assert.equal(plushPose('stash', 0).puff, 1.6);
  assert.equal(plushPose('stash', 1200).puff, 0.8);
  assert.equal(plushPose('stash', 2300).puff, 0);
  assert.equal(cells[spriteCell('stash', 2399)].age, 2300);
  // Each striped seed must reach the rug at full size before it disappears.
  for (const age of [800, 2000]) {
    const pose = plushPose('stash', age);
    assert.equal(pose.seed, 1);
    const { position, parts } = hamster(pose);
    const seed = parts.find((part) => part.group === 'seed');
    const bottom = Math.min(
      ...Array.from(
        { length: seed.count },
        (_, i) => position[3 * (seed.first + i) + 1],
      ),
    );
    assert.ok(bottom >= 0 && bottom < 0.5);
  }
});

test('two laps turn gradually in 3D and at most one sheet heading at a time in 2D', () => {
  const state = room('night');
  let last;
  const distance = (a, b) =>
    Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let t = 0; t < 112000; t += 10) {
    const { mood, age, spot, curve, next } = hammyAt(state, t);
    const yaw = spot.yaw;
    const sprite = cells[spriteCell(mood, age, yaw, curve)].yaw;
    const reverse =
      cells[spriteCell(mood, age, spot.farYaw ?? yaw + Math.PI, curve)].yaw;
    assert.ok(next > 0 && age >= 0, 'invalid time at ' + t);
    if (last) {
      assert.ok(distance(yaw, last.yaw) < 0.11, '3D snap at ' + t);
      assert.ok(
        distance(sprite, last.sprite) <= Math.PI / 6 + 1e-6,
        '2D snap at ' + t,
      );
    }
    if (last)
      assert.ok(
        distance(reverse, last.reverse) <= Math.PI / 6 + 1e-6,
        'reverse snap at ' + t,
      );
    last = { yaw, sprite, reverse };
  }
});

test('a planted toe holds its world position on both bends of the rug', () => {
  const state = room('night');
  for (const t of [9213, 20180, 30180]) {
    const { age, curve, mood } = hammyAt(state, t);
    assert.ok(mood === 'walk' || mood === 'carrySeeds');
    assert.equal(curve, t === 20180 ? -1 : 1);
    const start = t - (age % amble);
    let origin;
    for (const offset of [1, 120, 240, 361]) {
      const moment = hammyAt(state, start + offset);
      const pose = plushPose(mood, moment.age, moment.from, moment.curve);
      assert.equal(pose.frontLeft[1], 0);
      const { position, parts } = hamster(pose);
      const toe = parts.findLast(
        (p) => p.group === 'arm1' && p.color === palette.pink,
      );
      const x = position[toe.first * 3],
        z = position[toe.first * 3 + 2];
      const { spot } = moment;
      const a = spot.yaw + Math.PI / 4;
      const u = spot.x * Math.SQRT2 + x * Math.cos(a) + z * Math.sin(a);
      const v = spot.z * Math.SQRT2 - x * Math.sin(a) + z * Math.cos(a);
      origin ??= [u, v];
      assert.ok(
        Math.hypot(u - origin[0], v - origin[1]) < 0.001,
        'slip at ' + (start + offset),
      );
    }
  }
});

test('petting or nudging a running hamster eases him back to his old heading', () => {
  for (const kind of ['pet', 'poke', 'spin']) {
    const state = room('night');
    let last = hammyAt(state, 2099).spot.yaw;
    state.push = pushed(state, kind, 2100);
    for (let t = 2100; t < 6000; t += 10) {
      const yaw = hammyAt(state, t).spot.yaw;
      assert.ok(
        Math.abs(Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last))) < 0.2,
        kind + ' at ' + t,
      );
      last = yaw;
    }
  }
});

test('the hind leg keeps its width between cached walking poses', () => {
  // Opposite vertices on the hip ring should remain opposite when blended.
  const diameter = (phase) => {
    const { position, parts } = hamster(
      plushPose('walk', phase * amble, undefined, 1),
    );
    const hip = parts.find((p) => p.group === 'foot-1');
    return [0, 1, 2].map(
      (i) =>
        position[3 * (hip.first + 1) + i] - position[3 * (hip.first + 13) + i],
    );
  };
  let previous = diameter(0);
  for (const phase of [...gaitPhases.walk.slice(1), 1]) {
    const next = diameter(phase);
    const mid = next.map((v, axis) => (v + previous[axis]) / 2);
    assert.ok(Math.hypot(...mid) > 12, 'twisted hip at phase ' + phase);
    previous = next;
  }
});

test('each paw pulls its own shoulder or haunch through the coat', () => {
  for (const mood of ['walk', 'run', 'carrySeeds', 'sprint']) {
    const pose = plushPose(mood, 0);
    const { position, parts } = hamster(pose);
    const coat = parts.filter((p) => p.group === 'body');
    for (const [key, side, end] of [
      ['frontLeft', 1, 1],
      ['frontRight', -1, 1],
      ['hindLeft', 1, -1],
      ['hindRight', -1, -1],
    ]) {
      // Isolate a single recovering leg. Its movement must reach the actual
      // fur above the joint, without dragging the opposite side along.
      const moved = hamster({ ...pose, [key]: [pose[key][0] + 5, 3] });
      let advance = 0,
        lift = 0,
        opposite = 0;
      for (const part of coat) {
        for (let i = part.first; i < part.first + part.count; i++) {
          const [x, y, z] = position.slice(3 * i, 3 * i + 3);
          if (y < 9 || y > 19 || end * z < 7 || end * z > 21) continue;
          const dz = moved.position[3 * i + 2] - z;
          if (x * side < -8) opposite = Math.max(opposite, Math.abs(dz));
          if (x * side < 8) continue;
          advance = Math.max(advance, dz);
          lift = Math.max(lift, moved.position[3 * i + 1] - y);
        }
      }
      assert.ok(advance > 1 && lift > 0.5 && opposite < 0.1, mood + ' ' + key);
    }
  }
});

test('the walk keeps a steady midline through the recovery steps', () => {
  for (let i = 0; i < 12; i++) {
    const pose = plushPose('walk', (i * amble) / 12);
    const { features } = hamster(pose);
    assert.ok(Math.abs(features.nose[0]) < 0.5);
  }
});

test('the walk and loaded walk have twelve steps per direction on the sheet', () => {
  for (const mood of ['walk', 'carrySeeds']) {
    for (const curve of mood === 'walk' ? [-1, 0, 1] : [0, 1]) {
      const frames = new Set();
      for (let i = 0; i < 12; i++) {
        const index = spriteCell(mood, (i * amble) / 12, restYaw, curve);
        assert.equal(cells[index].curve ?? 0, curve);
        frames.add(index);
      }
      assert.equal(frames.size, 12);
    }
  }
});

test('3D interpolation keeps a planted paw on the floor right up to toe-off', () => {
  for (const [mood, phases] of Object.entries(gaitPhases)) {
    const at = (phase) => plushPose(mood, phase * travel[mood]);
    for (const [i, start] of phases.entries()) {
      const end = phases[i + 1] ?? 1;
      const a = at(start),
        b = at(end);
      for (const key of ['frontLeft', 'frontRight', 'hindLeft', 'hindRight']) {
        for (const f of [0.1, 0.5, 0.9]) {
          const exact = at(start + (end - start) * f)[key][1];
          const blended = a[key][1] * (1 - f) + b[key][1] * f;
          assert.equal(
            blended < 1e-6,
            exact < 1e-6,
            mood + ' ' + key + ' at ' + start,
          );
        }
      }
    }
  }
});
