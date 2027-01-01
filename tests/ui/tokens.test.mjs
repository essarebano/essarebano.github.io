import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { findStrays } from './token-rule.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(root + path, 'utf8');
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
    ['apps/web/src/office/base.css', "@import '@portfolio/ui/tokens.css';"],
    ['apps/web/src/office/style.css', "@import './base.css';"],
    ['apps/web/src/office/race.css', "@import './base.css';"],
    ['apps/web/build/pages.tsx', 'href="/tokens.css"'],
    ['apps/web/public/404.html', 'href="/404-tokens.css"'],
    ['packages/ui/.storybook/preview.tsx', "import '../src/tokens.css';"],
  ])
    assert.ok(read(file).includes(line), file);
});

test('stylesheets take colors, spacing and other shared numbers from tokens', () => {
  const sheets = globSync('{apps,packages}/**/*.css', {
    cwd: root,
    exclude: (path) => /node_modules|dist/.test(path),
  }).map((file) => file.replaceAll('\\', '/'));
  assert.ok(sheets.length > 10);
  const strays = sheets
    .filter((file) => file !== 'packages/ui/src/tokens.css')
    .flatMap((file) =>
      findStrays(read(file), tokens).map((stray) => `${file}:${stray}`),
    );
  assert.deepEqual(strays, []);
});

test('the token rule catches a loose value and says what to use', () => {
  const find = (css) => findStrays(css, tokens);
  for (const [css, message] of [
    ['a { padding: 0 12px; }', '1 a { padding: 12px } Use --space-3.'],
    ['a { margin: -0.5rem 0; }', '1 a { margin: -0.5rem } Use --space-2.'],
    ['a { gap: 13px; }', '1 a { gap: 13px } Use --space-3 or --space-4.'],
    [
      'a { color: #192633; }',
      '1 a { color: #192633 } Use --icon-edge or --ink.',
    ],
    ['a { --mine: #123; }', '1 a { --mine: #123 } Use a color token.'],
    [
      'a { background: white; }',
      '1 a { background: white } Use a color token.',
    ],
    ['a { width: 44px; }', '1 a { width: 44px } Use --size-target.'],
    ['a { border: 2px solid; }', '1 a { border: 2px } Use --line-2.'],
    ['a { border-radius: 4px; }', '1 a { border-radius: 4px } Use --radius.'],
    ['a { font-size: 1rem; }', '1 a { font-size: 1rem } Use --type-m.'],
    ['a { font: 700 1em / 1.5 x; }', '1 a { font: 1em } Use --type-m.'],
    ['a { font: 600 x; }', '1 a { font: 600 } Use --weight-strong.'],
    ['a { font: x / 1.5 y; }', '1 a { font: 1.5 } Use --leading-m.'],
    ['a { line-height: 1.4; }', '1 a { line-height: 1.4 } Use --leading-s.'],
    ['a { opacity: 0.55; }', '1 a { opacity: 0.55 } Use --opacity-off.'],
    ['a { transition: all 0.18s; }', '1 a { transition: 0.18s } Use --motion.'],
    ['a { z-index: 3; }', '1 a { z-index: 3 } Use --layer-game.'],
    // Inside a query, and nested in another rule
    ['@media (x) {\n a { gap: 8px } }', '2 a { gap: 8px } Use --space-2.'],
    ['a {\n & b { gap: 8px; } }', '2 & b { gap: 8px } Use --space-2.'],
    // A path is not the start of a comment.
    [
      "@source './*.tsx'; a { gap: 8px; } /**/",
      '1 a { gap: 8px } Use --space-2.',
    ],
    ['a { color: var(--inc); }', '1 a { color: var(--inc) } No such token.'],
  ])
    assert.equal(find(css)[0], message);
  for (const css of [
    'a { padding: 0 var(--space-3) env(safe-area-inset-bottom) 2ch; }',
    'a { margin: calc(-1 * var(--space-2)) auto; }',
    'a { /* 12px #fff */ width: min(34rem, 100%); }',
    // A number of its own gets a name of its own.
    'a { --tight: 6px; padding: var(--tight); }',
    // Drawings keep palettes of their own, by name.
    '#sky { --glint: #cba9f7; color: var(--glint); }',
  ])
    assert.deepEqual(find(css), [], css);
});

test('components take sizes and colors from the tokens too', () => {
  const strays = [];
  for (const file of globSync('{packages/ui,apps/web}/src/**/*.tsx', {
    cwd: root,
  }))
    for (const [match] of read(file).matchAll(
      /\b[\w-]+-\[-?(?:[\d.]+(?:px|rem|ms)|#[\da-f]+)\]|style=\{\{[^}]*(?:'[^']*\d(?:px|rem)|'#)[^}]*\}\}/gi,
    ))
      strays.push(`${file}: ${match}`);
  assert.deepEqual(strays, []);
});

test('browser bars use the token colors', () => {
  // Browsers take the first one that applies.
  const bars = (file) =>
    [...read(file).matchAll(/name="theme-color"\s+content="(#\w+)"/g)].map(
      ([, color]) => color,
    );
  assert.deepEqual(bars('apps/web/public/404.html').sort(), [
    dark['--wallpaper'],
    light['--wallpaper'],
  ]);
  assert.deepEqual(bars('apps/web/terminal.html'), [
    dark['--paper'],
    light['--paper'],
  ]);
  assert.ok(
    read('apps/web/index.html').includes(
      `name="theme-color" content="${values(':root')['--plum-shade']}"`,
    ),
  );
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
