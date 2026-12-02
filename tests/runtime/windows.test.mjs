import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createWindowRuntime,
  clampBounds,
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
  assert.equal(runtime.launch('unknown', area), false);
  runtime.launch('terminal', area);
  runtime.launch('other', area);
  runtime.launch('third', area);
  runtime.minimize('other');
  runtime.launch('terminal', area);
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
  runtime.launch('terminal', area);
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
