import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const tokens = read('packages/ui/src/tokens.css');
const values = (selector) => {
  const at = tokens.indexOf(selector + ' {');
  assert.ok(at >= 0, selector);
  return Object.fromEntries(
    [
      ...tokens
        .slice(at, tokens.indexOf('}', at))
        .matchAll(/(--[\w-]+): ([^;]+);/g),
    ].map((m) => m.slice(1)),
  );
};
const light = values("[data-theme='light']");
const dark = values("[data-theme='dark']");

test('both themes set the same colors, and system is the dark one', () => {
  assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort());
  assert.deepEqual(values("[data-theme='system']"), dark);
});

test('every surface loads the shared tokens', () => {
  for (const [file, line] of [
    ['apps/web/src/index.css', "@import '@portfolio/ui/tokens.css';"],
    ['apps/web/src/office/style.css', "@import '@portfolio/ui/tokens.css';"],
    ['apps/web/build/pages.tsx', 'href="/tokens.css"'],
    ['apps/web/public/404.html', 'href="/tokens.css"'],
    ['packages/ui/.storybook/preview.tsx', "import '../src/tokens.css';"],
  ])
    assert.ok(read(file).includes(line), file);
});

test('browser bars use the token colors', () => {
  const page = read('apps/web/public/404.html');
  const bar = (scheme) =>
    new RegExp(
      `content="(#\\w+)"\\s+media="\\(prefers-color-scheme: ${scheme}\\)"`,
    ).exec(page)[1];
  assert.equal(bar('light'), light['--wallpaper']);
  assert.equal(bar('dark'), dark['--wallpaper']);
  assert.ok(
    read('apps/web/build/pages.tsx').includes(
      `name="theme-color" content="${light['--wallpaper']}"`,
    ),
  );
  assert.ok(
    read('apps/web/desktop.html').includes(
      `name="theme-color" content="${light['--paper']}"`,
    ),
  );
  assert.ok(
    read('apps/web/src/desktop/theme.ts').includes(
      `theme === 'dark' ? '${dark['--paper']}' : '${light['--paper']}'`,
    ),
  );
});
