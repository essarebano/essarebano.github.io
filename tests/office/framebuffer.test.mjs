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
import { demoRace, newRace, rivals } from '../../apps/web/src/office/race.js';
import { backdrop } from '../../apps/web/src/office/roadside.js';
import { cameras, weatherAt } from '../../apps/web/src/office/skyway.js';
import { setFog, setLight, tone } from '../../apps/web/src/office/tone.js';
import {
  drawLitter,
  drawRival,
  drawVehicle,
  models,
} from '../../apps/web/src/office/vehicles.js';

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

test('points earned in a drift leave its bar in view', () => {
  const picture = createFramebuffer(348, 192);
  const draw = (race, camera) => {
    picture.draw(() => paintRace(race, 'day', { camera, still: true }));
    return picture.pixels.slice();
  };
  const changed = (a, b) =>
    [...a.keys()].filter((pixel) => a[pixel] !== b[pixel]);
  for (const camera of Object.keys(cameras))
    for (const drift of [-1, 1])
      for (const x of [-1.2, 0, 1.2])
        for (const points of [40, 1250]) {
          const race = newRace({ launch: true, seed: 9 });
          const seconds = 20;
          Object.assign(race, { x, drift, seconds, merging: 0, heat: 0.1 });
          const plain = draw(race, camera);
          const bar = new Set(
            changed(plain, draw({ ...race, heat: 2 }, camera)),
          );
          const news = { points, streak: 2, at: seconds - 0.3 };
          const award = changed(plain, draw({ ...race, news }, camera));
          assert.ok(bar.size && award.length, camera);
          assert.ok(
            !award.some((pixel) => bar.has(pixel)),
            `${camera} at ${x}`,
          );
        }
});

test('an award keeps its side of the car through a drift', () => {
  const picture = createFramebuffer(348, 192);
  const draw = (race) => {
    picture.draw(() => paintRace(race, 'day', { still: true }));
    return picture.pixels.slice();
  };
  for (const drift of [-1, 1]) {
    const sides = [-1.2, -0.01, 0.01, 1.2].map((x) => {
      const race = newRace({ launch: true, seed: 9 });
      Object.assign(race, { x, drift, seconds: 20, merging: 0 });
      const news = { points: 1250, streak: 2, at: 19.7 };
      const plain = draw(race);
      const middle = (pixels) => {
        const columns = [...pixels.keys()]
          .filter((i) => pixels[i] !== plain[i])
          .map((i) => i % 348);
        const [from, to] = [Math.min(...columns), Math.max(...columns)];
        // All of it is in the picture.
        assert.ok(from > 0 && to < 347);
        return (from + to) / 2;
      };
      return Math.sign(
        middle(draw({ ...race, news })) - middle(draw({ ...race, heat: 2 })),
      );
    });
    assert.deepEqual(sides, Array(4).fill(-drift));
  }
});

test('a lot behind the camera is not drawn inside out', () => {
  const unused = () => assert.fail('it was projected');
  for (const area of ['city', 'farm', 'town', 'beach', 'mountain'])
    for (let index = 0; index < 20; index++)
      backdrop(area, index, -0.19, -0.3, unused, 0);
});

test('a camera reads its own road back', () => {
  for (const [name, { top, project, depth }] of Object.entries(cameras))
    for (let y = Math.max(top, 60); y <= 160; y += 7)
      assert.ok(Math.abs(project(depth(y)).y - y) < 1e-9, name);
});

test('every vehicle has a model of its own in both views, at any distance', () => {
  const picture = createFramebuffer(348, 192);
  for (const flat of [false, true]) {
    const seen = new Set();
    for (const kind of Object.keys(models))
      for (const s of [1.7, 0.2]) {
        picture.draw(() => {
          rect(0, 0, 348, 192, '#fff');
          drawVehicle({ x: 110, y: 160, s, flat }, kind);
        });
        const drawn = [];
        picture.pixels.forEach((color, i) => {
          if (color !== -1) drawn.push(i);
        });
        // It stands on its spot. Nothing smears across the picture.
        assert.ok(drawn.length > 8, kind);
        for (const i of drawn) {
          assert.ok(Math.abs((i % 348) - 110) < 70, kind);
          assert.ok(Math.floor(i / 348) < 170, kind);
        }
        seen.add(picture.pixels.join());
      }
    assert.equal(seen.size, 2 * Object.keys(models).length);
  }
});

test('vehicles are whole: a front, a rear, two sides, and lamps at both ends', () => {
  const picture = createFramebuffer(348, 192);
  const shot = (kind, yaw, night = 0) => {
    picture.draw(() => {
      rect(0, 0, 348, 192, '#fff');
      drawVehicle({ x: 174, y: 160, s: 1.7, flat: false, yaw, night }, kind);
    });
    return new Uint32Array(picture.pixels);
  };
  // A lens of #fffbe0 under its own glow. Red is in the lowest byte.
  const shines = (pixels) =>
    pixels.some((color) => {
      const [r, g, b] = [0, 8, 16].map((bits) => (color >>> bits) & 255);
      return r === 255 && g > 245 && g < 252 && b > 205 && b < 226;
    });
  const half = Math.PI / 2;
  const cars = 'sedan taxi suv pickup truck bus jeepney police'.split(' ');
  for (const kind of cars) {
    const sides = [0, half, Math.PI, -half].map((yaw) => shot(kind, yaw));
    assert.equal(new Set(sides.map(String)).size, 4, kind);
    // Only the front shows headlights, and only at night do they shine.
    assert.ok(shines(shot(kind, Math.PI, 1)), kind);
    assert.ok(!shines(shot(kind, 0, 1)), kind);
    assert.ok(!shines(shot(kind, Math.PI)), kind);
    // Nothing of it is left for the next picture.
    assert.deepEqual(shot(kind, 0), sides[0], kind);
  }
  // Every kind can turn all the way around.
  for (const kind of Object.keys(models))
    for (let yaw = 0; yaw < 6.2; yaw += 0.7)
      assert.ok(shot(kind, yaw).some((color) => color !== 0xffffffff));
});

test('light and distance tint the colors of noon', () => {
  const noon = { tint: [0, 0, 0], amount: 0, air: [200, 240, 240] };
  setLight(noon);
  setFog(0);
  assert.equal(tone('#8040c0'), '#8040c0');
  setFog(1);
  assert.equal(tone('#8040c0'), '#c8f0f0');
  setFog(0);
  setLight({ ...noon, tint: [0, 0, 64], amount: 0.5 });
  assert.equal(tone('#8040c080'), '#40208080');
  assert.equal(tone('rgb(1,2,3)'), 'rgb(1,2,3)');
  setLight(noon);
});

test('no rival looks like the traffic, or like another rival', () => {
  const picture = createFramebuffer(348, 192);
  const shot = (paint) => {
    picture.draw(() => {
      rect(0, 0, 348, 192, '#fff');
      paint();
    });
    return picture.pixels.join();
  };
  const place = { x: 110, y: 160, s: 0.8, flat: false };
  const seen = new Set();
  for (const [name, { kind, drop, drops }] of Object.entries(rivals)) {
    seen.add(shot(() => drawVehicle(place, kind)));
    // The model shows whether there is anything left to drop.
    seen.add(shot(() => drawRival(place, kind, name, drops)));
    seen.add(shot(() => drawRival(place, kind, name, 0)));
    for (const lift of [0, 30])
      seen.add(shot(() => drawLitter(place, drop, lift)));
  }
  assert.equal(seen.size, 5 * Object.keys(rivals).length);
});

test('the map shows the next stopover and what lies before it', () => {
  const picture = createFramebuffer(348, 192);
  const map = (changes) => {
    const race = {
      ...newRace({ seed: 4 }),
      distance: 6,
      arrivals: 1,
      ...changes,
    };
    picture.draw(() => paintRace(race, 'day'));
    const seen = [];
    for (let y = 50; y < 124; y++)
      seen.push(...picture.pixels.slice(y * 348 + 282, y * 348 + 342));
    return seen.join();
  };
  const plain = map();
  const kinds = ['jam', 'works', 'checkpoint'].map((what) =>
    map({ notices: [{ what, z: 1.2, long: 0 }] }),
  );
  assert.equal(new Set([plain, ...kinds]).size, 4);
  // What is out of range or already behind is left out.
  assert.equal(map({ notices: [{ what: 'jam', z: -0.5, long: 2 }] }), plain);
  assert.notEqual(map({ distance: 7 }), plain);
});

test('the weather follows the distance and the seed, never the time', () => {
  const kinds = new Set();
  for (let seed = 1; seed < 9; seed++)
    for (let distance = 0; distance < 60; distance += 0.5) {
      const weather = weatherAt({ distance, seed });
      assert.deepEqual(weather, weatherAt({ distance, seed }));
      assert.ok(!weather.rain || !weather.mist);
      if (distance < 4) assert.deepEqual(weather, { rain: 0, mist: 0 });
      for (const kind of ['rain', 'mist'])
        if (weather[kind] === 1) kinds.add(kind);
    }
  assert.deepEqual(kinds, new Set(['rain', 'mist']));
});
