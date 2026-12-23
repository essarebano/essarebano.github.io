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
    ['apps/web/public/404.html', 'href="/404-tokens.css"'],
    ['packages/ui/.storybook/preview.tsx', "import '../src/tokens.css';"],
  ])
    assert.ok(read(file).includes(line), file);
});

// Drawings keep colors of their own: the office sky, the landscape behind login,
// Dedenne and Terminal's themes. The login clock is the one larger size.
const drawn = /#sky|#scene|\[data-time=.*#login|data-terminal-theme|\.dedenne/;
test('surfaces take their colors and type sizes from the tokens', () => {
  const strays = [];
  for (const file of [
    'apps/web/src/index.css',
    'apps/web/src/office/style.css',
    'apps/web/src/terminal/terminal.css',
    'apps/web/src/terminal/facts.css',
    'apps/web/src/desktop/desktop.css',
    'apps/web/src/desktop/architecture.css',
    'apps/web/src/desktop/file-apps.css',
    'apps/web/src/desktop/palette.css',
    'apps/web/public/portfolio.css',
    'apps/web/public/404.css',
    'packages/ui/src/styles.css',
  ])
    for (const [, selector, rules] of read(file)
      .replace(/\/\*[^]*?\*\//g, '')
      .matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const name = selector.trim();
      const literal =
        !drawn.test(name) && /#[\da-f]{3,8}\b|\brgba?\(/i.exec(rules)?.[0];
      const size =
        name !== '#login time' &&
        /font(?:-size)?: (?:\w+ )?(?:clamp\()?[\d.]+(?:rem|px|em)[^;]*/.exec(
          rules,
        )?.[0];
      if (literal || size) strays.push([file, name, literal || size]);
    }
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
