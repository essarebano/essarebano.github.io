import assert from 'node:assert/strict';
import test from 'node:test';
import { apps } from '../../apps/web/src/desktop/apps.ts';
import {
  createWindowRuntime,
  clampBounds,
  edges,
  liftBounds,
  placeWindow,
  resizeBounds,
  shownBounds,
  snapBounds,
  snapZone,
  tileWindows,
} from '../../packages/runtime/src/windows.ts';
const area = { width: 600, height: 480 };
const app = {
  id: 'terminal',
  title: 'Terminal',
  initial: { x: 10, y: 20, width: 360, height: 300 },
  minimum: { width: 200, height: 150 },
};
test('singleton order, visibility, and cleanup after unsubscribe', () => {
  const runtime = createWindowRuntime([
    app,
    { ...app, id: 'other' },
    { ...app, id: 'third' },
  ]);
  let updates = 0;
  const unsubscribe = runtime.subscribe(() => updates++);
  const active = () =>
    runtime
      .getState()
      .filter((win) => !win.minimized)
      .at(-1)?.id;
  assert.equal(runtime.launch('unknown'), false);
  runtime.launch('terminal');
  runtime.launch('other');
  runtime.launch('third');
  runtime.minimize('other');
  runtime.launch('terminal');
  assert.equal(runtime.getState().length, 3);
  assert.equal(active(), 'terminal');
  runtime.close('terminal');
  assert.equal(active(), 'third');
  runtime.close('third');
  assert.equal(active(), undefined);
  runtime.focus('other');
  assert.equal(active(), 'other');
  unsubscribe();
  const count = updates;
  runtime.close('other');
  assert.equal(updates, count);
});
test('floating bounds survive minimize/maximize/restore and fit small viewports', () => {
  const runtime = createWindowRuntime([app]);
  runtime.launch('terminal');
  runtime.place('terminal', { x: 500, y: 300, width: 400, height: 200 }, area);
  const bounds = runtime.getState()[0].bounds;
  assert.deepEqual(bounds, { x: 200, y: 280, width: 400, height: 200 });
  runtime.maximize('terminal');
  runtime.minimize('terminal');
  runtime.focus('terminal');
  assert.equal(runtime.getState()[0].maximized, true);
  runtime.maximize('terminal');
  assert.deepEqual(runtime.getState()[0].bounds, bounds);
  assert.deepEqual(
    clampBounds(bounds, app.minimum, { width: 100, height: 50 }),
    { x: 0, y: 0, width: 100, height: 50 },
  );
});

test('launch owns its bounds regardless of changes to the caller’s objects', () => {
  const initial = { ...app.initial };
  const saved = { x: 40, y: 50, width: 420, height: 300 };
  const runtime = createWindowRuntime([{ ...app, initial }]);

  runtime.launch('terminal', saved);
  saved.x = 400;
  assert.equal(runtime.getState()[0].bounds.x, 40);

  runtime.close('terminal');
  runtime.launch('terminal');
  initial.x = 500;
  assert.equal(runtime.getState()[0].bounds.x, 10);
});

test('tiles partition odd viewports deterministically without overwriting floating bounds', () => {
  const apps = Array.from({ length: 7 }, (_, i) => ({ ...app, id: String(i) }));
  const viewport = { width: 999, height: 651 };
  for (let count = 1; count <= apps.length; count++) {
    const visible = apps.slice(0, count);
    const layout = tileWindows(visible, viewport);
    assert.deepEqual(layout, tileWindows(visible, viewport));
    assert.equal(layout.size, count);
    let covered = 0;
    for (const [id, a] of layout) {
      assert.deepEqual(clampBounds(a, app.minimum, viewport), a);
      covered += a.width * a.height;
      for (const [other, b] of layout) {
        if (id !== other)
          assert.ok(
            a.x + a.width <= b.x ||
              b.x + b.width <= a.x ||
              a.y + a.height <= b.y ||
              b.y + b.height <= a.y,
          );
      }
    }
    assert.equal(covered, viewport.width * viewport.height);
  }
  assert.equal(tileWindows(apps, { width: 400, height: 300 }), undefined);
  assert.deepEqual(app.initial, { x: 10, y: 20, width: 360, height: 300 });
});

function* permutations(items, length = items.length) {
  if (!length) return yield [];
  for (const item of items) {
    const others = items.filter((other) => other !== item);
    for (const rest of permutations(others, length - 1)) yield [item, ...rest];
  }
}

test('a new window leaves the titles behind it clear in any launch order', () => {
  // The stage left by the menu and taskbar at 1366×650 and 1280×720. Any five
  // apps fit a title bar apart. All seven are taller than the shorter stage.
  for (const stage of [
    { width: 1366, height: 540 },
    { width: 1280, height: 610 },
  ]) {
    for (const order of permutations(apps, 5)) {
      const open = [];
      for (const manifest of order) {
        const bounds = placeWindow(manifest, open, stage);
        assert.deepEqual(clampBounds(bounds, manifest.minimum, stage), bounds);
        for (const behind of open)
          assert.ok(
            bounds.y >= behind.y + 47,
            order.map(({ id }) => id).join(),
          );
        open.push(bounds);
      }
    }
  }
});

test('a window opened over a rearranged desktop covers as little as it can', () => {
  const stage = { width: 1000, height: 700 };
  const at = (x, y) => ({ x, y, width: 360, height: 300 });
  // The earliest window is active again, so its cascade slot is taken.
  const open = [at(42, 68), at(74, 116), at(10, 20)];
  assert.equal(placeWindow(app, open, stage).y, 164);
  // Too little room is left under this window, so use the top.
  assert.deepEqual(placeWindow(app, [at(10, 560)], stage), {
    x: 42,
    y: 20,
    width: 360,
    height: 300,
  });
  assert.deepEqual(placeWindow(app, [], stage), app.initial);
});

test('each edge and corner resizes its own sides within the minimum and the stage', () => {
  const start = { x: 100, y: 90, width: 300, height: 250 };
  const sides = (b) => ({
    w: b.x,
    n: b.y,
    e: b.x + b.width,
    s: b.y + b.height,
  });
  for (const edge of edges) {
    for (const [dx, dy] of [
      [20, 30],
      [-20, -30],
      [5000, 5000],
      [-5000, -5000],
    ]) {
      const next = resizeBounds(start, edge, dx, dy, app.minimum, area);
      assert.deepEqual(clampBounds(next, app.minimum, area), next, edge);
      const before = sides(start);
      const after = sides(next);
      for (const side of 'nesw')
        if (!edge.includes(side))
          assert.equal(after[side], before[side], `${edge} moved ${side}`);
      if (Math.abs(dx) === 20)
        for (const side of edge)
          assert.equal(
            after[side] - before[side],
            'ew'.includes(side) ? dx : dy,
          );
    }
  }
});

test('snap and maximize keep the floating bounds to return to', () => {
  const runtime = createWindowRuntime([app, { ...app, id: 'other' }]);
  runtime.launch('terminal');
  runtime.launch('other');
  const win = () => runtime.getState().find(({ id }) => id === 'terminal');
  const shown = () => shownBounds(win(), app.minimum, area);
  runtime.snap('terminal', 'left');
  assert.equal(runtime.getState().at(-1).id, 'terminal');
  assert.deepEqual(shown(), { x: 0, y: 0, width: 300, height: 480 });
  runtime.maximize('terminal');
  assert.deepEqual(shown(), { ...area, x: 0, y: 0 });
  runtime.maximize('terminal');
  assert.deepEqual(shown(), { x: 0, y: 0, width: 300, height: 480 });
  runtime.snap('terminal', 'full');
  runtime.snap('terminal', 'right');
  assert.deepEqual(shown(), { x: 300, y: 0, width: 300, height: 480 });
  assert.deepEqual(win().bounds, app.initial);
  runtime.restore('terminal');
  assert.deepEqual(shown(), app.initial);
  // Moving or resizing a snapped window makes it float again.
  runtime.snap('terminal', 'left');
  const moved = { x: 40, y: 50, width: 360, height: 300 };
  runtime.place('terminal', moved, area);
  assert.deepEqual(shown(), moved);
});

test('halves cover the stage and give way to a wider minimum', () => {
  const stage = { width: 1001, height: 700 };
  const left = snapBounds('left', app.minimum, stage);
  const right = snapBounds('right', app.minimum, stage);
  assert.deepEqual(left, { x: 0, y: 0, width: 500, height: 700 });
  assert.deepEqual(right, { x: 501, y: 0, width: 500, height: 700 });
  const wide = { width: 330, height: 230 };
  assert.deepEqual(snapBounds('right', wide, { width: 601, height: 400 }), {
    x: 271,
    y: 0,
    width: 330,
    height: 400,
  });
});

test('only the stage edges are snap zones', () => {
  const stage = { width: 1000, height: 700 };
  for (const [x, y, zone] of [
    [-30, 300, 'left'],
    [11, 300, 'left'],
    [12, 300, undefined],
    [987, 300, undefined],
    [988, 300, 'right'],
    [500, -20, 'full'],
    [500, 4, undefined],
    [0, 0, 'full'],
    [500, 900, undefined],
  ])
    assert.equal(snapZone(x, y, stage), zone, `${x},${y}`);
});

test('a lifted window keeps its size and stays under the pointer', () => {
  const stage = { width: 1000, height: 700 };
  const half = snapBounds('right', app.minimum, stage);
  const next = liftBounds(half, app.initial, 625, app.minimum, stage);
  // The press was a quarter of the way along the half.
  assert.deepEqual(next, { x: 535, y: 0, width: 360, height: 300 });
});

test('first positions fill portrait tablets and centre on large screens', () => {
  for (const stage of [
    { width: 834, height: 1084 },
    { width: 1024, height: 1256 },
  ])
    for (const order of permutations(apps)) {
      const open = [];
      for (const manifest of order) {
        const bounds = placeWindow(manifest, open, stage);
        assert.deepEqual(clampBounds(bounds, manifest.minimum, stage), bounds);
        assert.ok(
          (bounds.width * bounds.height) / (stage.width * stage.height) >= 0.6,
        );
        for (const behind of open) assert.ok(bounds.y >= behind.y + 47);
        open.push(bounds);
      }
    }
  for (const stage of [
    { width: 3440, height: 1330 },
    { width: 1920, height: 970 },
    { width: 1440, height: 2450 },
  ])
    for (const manifest of apps) {
      const { x, y, width, height } = placeWindow(manifest, [], stage);
      assert.ok(Math.abs(x + width / 2 - stage.width / 2) <= 1);
      assert.ok(Math.abs(y + height / 2 - stage.height / 2) <= 1);
      assert.equal(width, manifest.initial.width);
    }
  const laptop = { width: 1440, height: 790 };
  assert.deepEqual(placeWindow(app, [], laptop), app.initial);
});

test('bounds placed without an area return whole on a larger stage', () => {
  const runtime = createWindowRuntime([app]);
  const bounds = { x: 40, y: 30, width: 500, height: 450 };
  runtime.launch('terminal', bounds);
  const small = { width: 400, height: 300 };
  runtime.place('terminal', bounds);
  assert.deepEqual(runtime.getState()[0].bounds, bounds);
  assert.deepEqual(shownBounds(runtime.getState()[0], app.minimum, small), {
    x: 0,
    y: 0,
    ...small,
  });
  runtime.place('terminal', bounds, small);
  assert.equal(runtime.getState()[0].bounds.height, 300);
});
