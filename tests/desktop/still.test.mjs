import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { height, width } from '../../apps/web/src/desktop/wallpaper/flat.ts';
import {
  arrivals,
  hourAt,
} from '../../apps/web/src/desktop/wallpaper/palette.ts';
import { timeOfDay } from '../../apps/web/src/daytime.ts';
import {
  periods,
  renderStill,
  stillPath,
} from '../../scripts/render-makati.mjs';

/** The colors of a picture made by the script, as red, green and blue */
function read(path) {
  const file = readFileSync(path);
  assert.ok(file.length < 56 * 1024, path + ' is too large for login');
  let palette;
  let packed;
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    const type = file.toString('latin1', at + 4, at + 8);
    const data = file.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR')
      assert.deepEqual(
        [data.readUInt32BE(0), data.readUInt32BE(4)],
        [width, height],
      );
    if (type === 'PLTE') palette = data;
    if (type === 'IDAT') packed = data;
    at += size + 12;
  }
  const rows = inflateSync(packed);
  return (x, y) => {
    const color = 3 * rows[y * (width + 1) + 1 + x];
    return palette.subarray(color, color + 3);
  };
}

test('the committed pictures of Makati match the wallpaper', () => {
  for (const period of periods) {
    const color = read(stillPath(period));
    const pixels = renderStill(period);
    let apart = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        for (let c = 0; c < 3; c++)
          apart += Math.abs(color(x, y)[c] - pixels[4 * (y * width + x) + c]);
    // Fewer colors shift each one slightly. Another city or hour shifts more.
    const average = apart / (width * height * 3);
    assert.ok(average < 5, `${period}: ${average}. Run pnpm stills.`);
  }
});

test('the desktop starts at an hour of the period in the office', () => {
  for (const period of periods) {
    const hour = hourAt(arrivals[period]);
    assert.equal(timeOfDay(new Date(2026, 5, 1, hour)), period);
  }
});
