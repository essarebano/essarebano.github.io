import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFramebuffer } from '../../apps/web/src/office/framebuffer.js';
import { paintRace } from '../../apps/web/src/office/highway.js';
import {
  gradient,
  rect,
  start,
  target,
} from '../../apps/web/src/office/pixel.js';
import { demoRace, newRace } from '../../apps/web/src/office/race.js';
import { cameras } from '../../apps/web/src/office/skyway.js';

/** What a canvas would read back: red, green, blue and opacity. */
function colorAt(pixels, i) {
  return [...new Uint8Array(pixels.buffer, i * 4, 4)];
}

test('rectangles are clipped, mixed and faded like on a canvas', () => {
  const picture = createFramebuffer(4, 4);
  const { pixels } = picture;
  picture.draw(() => {
    rect(0, 0, 4, 4, '#102030');
    rect(-5, 0, 6, 1, '#f00');
    rect(3, 1, 99, 1, 'rgb(1,2,3)');
    rect(4, 2, -2, 1, '#00ff00');
    rect(0, 3, 1, 1, '#ffffff80');
    rect(1, 3, 1, 1, 'rgba(255,255,255,1e-9)');
  });
  assert.deepEqual(colorAt(pixels, 0), [255, 0, 0, 255]);
  assert.deepEqual(colorAt(pixels, 1), [16, 32, 48, 255]);
  assert.deepEqual(colorAt(pixels, 4), [16, 32, 48, 255]);
  assert.deepEqual(colorAt(pixels, 7), [1, 2, 3, 255]);
  assert.deepEqual(colorAt(pixels, 9), [16, 32, 48, 255]);
  assert.deepEqual(colorAt(pixels, 10), [0, 255, 0, 255]);
  for (const [i, value] of colorAt(pixels, 12).entries())
    assert.ok(Math.abs(value - [136, 144, 152, 255][i]) <= 1);
  assert.deepEqual(colorAt(pixels, 13), [16, 32, 48, 255]);
  // Only the formats that the art uses. Anything else would draw a wrong color.
  for (const style of ['red', 'hsl(1,2%,3%)', 'rgb(1 2 3)'])
    assert.throws(() => picture.draw(() => rect(0, 0, 1, 1, style)), /cannot/);
  picture.draw(() =>
    rect(0, 0, 4, 4, gradient(0, 0, 0, 4, ['#000', '#ffffff'])),
  );
  assert.deepEqual(
    [0, 4, 8, 12].map((i) => colorAt(pixels, i)[0]),
    [32, 96, 159, 223],
  );
});

test('drawing in memory gives the canvas back, also after an error', () => {
  const canvas = {};
  start(canvas);
  const picture = createFramebuffer(2, 2);
  picture.draw(() => rect(0, 0, 1, 1, '#fff'));
  assert.throws(() =>
    picture.draw(() => {
      throw new Error('no');
    }),
  );
  assert.equal(target(canvas), canvas);
});

test('every camera fills its picture and never changes the race', () => {
  const picture = createFramebuffer(348, 192);
  const seen = new Set();
  for (const camera of Object.keys(cameras))
    for (const period of ['day', 'night'])
      for (let i = 0; i < 6; i++) {
        const race = i ? demoRace(i * 9.7) : newRace({ launch: true, seed: 9 });
        Object.assign(
          race,
          [{}, { boost: 1 }, { bump: 0.5 }, { air: 0.5 }, { over: true }][
            i % 5
          ],
        );
        const before = structuredClone(race);
        picture.draw(() => paintRace(race, period, { camera, impact: 0.5 }));
        assert.deepEqual(race, before);
        assert.ok(picture.pixels.every((color) => color >>> 24 === 255));
        seen.add(picture.pixels.slice(0, 348 * 192).join());
      }
  assert.equal(seen.size, 24);
});

test('a camera reads its own road back', () => {
  for (const [name, { top, project, depth }] of Object.entries(cameras))
    for (let y = Math.max(top, 60); y <= 151; y += 7)
      assert.ok(Math.abs(project(depth(y)).y - y) < 1e-9, name);
});
