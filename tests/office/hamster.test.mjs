import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import {
  colors,
  portraitPath,
  renderPortrait,
  renderSheet,
  sheetPath,
} from '../../scripts/render-hamster.mjs';
import { beginMotion, chairPose } from '../../apps/web/src/office/chair.js';
import { effects, marks } from '../../apps/web/src/office/effects.js';
import { hamster } from '../../apps/web/src/office/hamster/model.js';
import {
  cell,
  cells,
  headings,
  moodAt,
  plushAt,
  plushPose,
  spriteCell,
  touchdown,
} from '../../apps/web/src/office/hamster/mood.js';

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

test('the hamster reacts, complains and falls asleep again with a sigh', () => {
  const moods = (kind) => {
    const seen = [];
    let next = 0;
    for (let now = 0; next !== undefined; now += next) {
      const moment = moodAt({ kind, start: 0 }, now);
      seen.push(moment.mood);
      next = moment.next;
    }
    return seen;
  };
  assert.deepEqual(moods('nudge'), [
    'startled',
    'cross',
    'groom',
    'sigh',
    'asleep',
  ]);
  assert.deepEqual(moods('spin'), [
    'startled',
    'dizzy',
    'cross',
    'groom',
    'sigh',
    'asleep',
  ]);
  assert.deepEqual(moods('flight'), [
    'braced',
    'dizzy',
    'cross',
    'groom',
    'sigh',
    'asleep',
  ]);
  assert.equal(moodAt(undefined, 5000).mood, 'asleep');
  const push = { kind: 'spin', start: 0 };
  const still = { push, reduceMotion: true };
  assert.deepEqual(plushAt(still, 1600), plushAt(still, 3400));
});

test('the sprite turns through every heading with the chair', () => {
  for (const mood of ['startled', 'braced']) {
    const seen = new Set();
    for (let i = -headings; i < 2 * headings; i++)
      seen.add(spriteCell(mood, 0, (i * turn) / headings));
    assert.equal(seen.size, headings);
    for (const i of seen) assert.equal(cells[i].mood, mood);
  }
  for (const mood of ['asleep', 'dizzy', 'cross', 'groom', 'sigh'])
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
    for (const mood of ['asleep', 'startled', 'dizzy', 'sigh'])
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
