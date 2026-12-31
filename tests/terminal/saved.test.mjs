import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  savedMute,
  savedProgress,
  savedTheme,
} from '../../apps/web/src/terminal/saved.ts';
import { newProgress } from '../../apps/web/src/terminal/dialogue.ts';
import { clearDesktopRecords } from '../../apps/web/src/desktop/storage.ts';

const refuse = () => {
  throw new Error('blocked');
};
function useStorage(items) {
  globalThis.localStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
}
const block = () => {
  globalThis.localStorage = {
    getItem: refuse,
    setItem: refuse,
    removeItem: refuse,
  };
};
afterEach(() => {
  delete globalThis.localStorage;
});

test('choices last until the page closes while storage is blocked', () => {
  block();
  assert.equal(savedTheme.write('nord'), false);
  // Closing and opening Terminal reads the choice again.
  assert.equal(savedTheme.read(), 'nord');
  assert.equal(savedMute.write(true), false);
  assert.equal(savedMute.read(), true);
  const progress = { ...newProgress(), count: 2 };
  assert.equal(savedProgress.write(progress), false);
  assert.deepEqual(savedProgress.read(), progress);

  clearDesktopRecords();
  assert.equal(savedTheme.read(), 'dracula');
  assert.equal(savedMute.read(), false);
  assert.equal(savedProgress.read(), null);
});

test('records keep their format, and defaults leave none', () => {
  const items = new Map();
  useStorage(items);
  assert.ok(savedTheme.write('paper'));
  assert.ok(savedMute.write(true));
  assert.deepEqual(
    [...items],
    [
      ['portfolio.terminal.theme.v1', 'paper'],
      ['portfolio.terminal.voice.v1', 'off'],
    ],
  );
  assert.equal(savedTheme.read(), 'paper');
  savedTheme.write('dracula');
  savedMute.write(false);
  assert.equal(items.size, 0);
  items.set('portfolio.terminal.theme.v1', 'constructor');
  items.set('portfolio.terminal.discovery.v1', '{damaged');
  assert.equal(savedTheme.read(), 'dracula');
  assert.equal(savedProgress.read(), null);
});
