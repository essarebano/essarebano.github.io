import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { icon } from '../../apps/web/src/office/icons.js';

const read = (path) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('the office draws the same logo as every other surface', () => {
  const office = {};
  for (const [, x, y, color] of icon('pc').matchAll(
    /<rect x="(\d+)" y="(\d+)" width="1" height="1" fill="(#\w+)"/g,
  ))
    office[x + ' ' + y] = color;
  const file = {};
  for (const [, color, shape] of read('apps/web/public/favicon.svg').matchAll(
    /fill="(#\w+)" d="([^"]+)"/g,
  ))
    for (const [, at] of shape.matchAll(/M(\d+ \d+)h1v1h-1z/g))
      file[at] = color;
  assert.ok(Object.keys(file).length > 100);
  assert.deepEqual(file, office);
  for (const surface of [
    'apps/web/build/pages.tsx',
    'apps/web/index.html',
    'apps/web/desktop.html',
    'apps/web/terminal.html',
    'apps/web/src/desktop/DesktopBars.tsx',
    'apps/web/src/terminal/TerminalBars.tsx',
  ])
    assert.ok(read(surface).includes('src="/favicon.svg"'), surface);
});

test('every pictogram fills the same 16-pixel grid', () => {
  const drawings = [
    ...read('packages/ui/src/Icon.tsx').matchAll(/^  (\w+): `\n([^`]+)`/gm),
  ];
  assert.ok(drawings.length >= 8);
  for (const [, name, art] of drawings)
    assert.deepEqual(
      art.split('\n').map((row) => row.length),
      Array(16).fill(16),
      name,
    );
});
