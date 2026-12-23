import test from 'node:test';
import assert from 'node:assert/strict';
import { P, box, poly, start } from '../../apps/web/src/office/pixel.js';

/** A canvas that remembers the color of each pixel. */
function paper() {
  const pixels = new Map();
  start({
    fillStyle: '',
    fillRect(x, y, w, h) {
      for (let i = x; i < x + w; i++)
        for (let j = y; j < y + h; j++) pixels.set(i + ',' + j, this.fillStyle);
    },
  });
  return pixels;
}
/** Empty pixels with paint both above and below them. */
function holes(pixels) {
  const columns = new Map();
  for (const key of pixels.keys()) {
    const [x, y] = key.split(',').map(Number);
    columns.set(x, [...(columns.get(x) ?? []), y]);
  }
  let count = 0;
  for (const ys of columns.values())
    count += Math.max(...ys) - Math.min(...ys) + 1 - ys.length;
  return count;
}

test('no gap shows between a slanted shape and its outline', () => {
  const pixels = paper();
  poly([P(0, 0, 0), P(60, 0, 0), P(60, 0, 80), P(0, 0, 80)], 'fill', 'outline');
  assert.ok(pixels.size > 0);
  assert.equal(holes(pixels), 0);
});

test('the highlight on a box leaves its outline whole', () => {
  const pixels = paper();
  box(0, 0, 0, 40, 20, 40, ['top', 'left', 'right', 'light']);
  assert.equal(holes(pixels), 0);
  // Along the front edges of the top, every column keeps its dark outline.
  const [x0] = P(0, 20, 40),
    [x1] = P(40, 20, 0);
  for (let x = x0 + 2; x < x1 - 2; x++) {
    const column = [...pixels].filter(([key]) => key.startsWith(x + ','));
    assert.ok(
      column.some(([, color]) => color === '#301e35'),
      `column ${x}`,
    );
  }
});
