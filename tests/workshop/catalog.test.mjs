import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import test from 'node:test';
import { airAt } from '../../apps/web/src/workshop/air.ts';
import { names } from '../../apps/web/src/office/objects.js';
import { readComponents } from './components.mjs';

const root = resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const files = (folder) =>
  readdirSync(resolve(root, folder), { recursive: true }).map(
    (file) => folder + '/' + file,
  );
const app = 'apps/web/src';
const workshop = files(app + '/workshop').filter(
  (file) => !/\/sample/.test(file),
);
const stories = [
  ...workshop,
  ...files('packages/ui/src').filter((file) => file.endsWith('.stories.tsx')),
];
const pages = workshop.filter((file) => file.endsWith('.stories.tsx'));
const text = (list) => list.map(read).join('\n');

const components = readComponents();
const isShared = ({ file }) => file.startsWith('packages/');

/** Components that have no story of their own, and why */
const without = {
  Desktop: 'It reads what a visitor saved. Its parts are shown.',
  AppContent: 'It gives each app what a visitor saved. The apps are shown.',
  Terminal: 'It reads what a visitor saved. Its parts are shown.',
  TerminalActions: 'Visitors should find these for themselves.',
  Banner: 'It is the globe, which is shown, beside the owner’s full name.',
  Facts: 'The answers in Lines and themes show it.',
  FocusOnLoad: 'It moves focus and draws nothing.',
  Portfolio: 'It wraps Article, which is shown.',
  Gradient: 'The wallpaper stories show it.',
  Rows: 'Every drawing in Terminal is made of it.',
};

/** Props that no story passes, and why */
const withoutProps = {
  'CommandLine.companion': 'Visitors should find it for themselves.',
  'CommandOutput.controls': 'Only the banner has any, and it is left out.',
  'CommandOutput.partial': 'Visitors should find it for themselves.',
  'Hamster.counting': 'Visitors should find it for themselves.',
  'Hamster.duel': 'Visitors should find it for themselves.',
  'Hamster.spoken': 'Visitors should find it for themselves.',
  'Prompt.companion': 'Visitors should find it for themselves.',
  'TerminalStatus.companion': 'Visitors should find it for themselves.',
  'Transcript.controls': 'Only the banner has any, and it is left out.',
  'Transcript.partial': 'Visitors should find it for themselves.',
  'Skills.plain': 'The skills line in Lines and themes shows it.',
  'TextEditor.active': 'It decides who gets a shortcut and changes no picture.',
  'WindowFrame.keyboard': 'It needs the keyboard of a real phone.',
};

test('every component of the site is in the catalog', () => {
  assert.ok(components.length > 60);
  const shown = new Set(components.filter(({ inStories }) => inStories));
  // A private part is on the page of the component that draws it. A set also
  // visits what is added on the way.
  for (const component of shown)
    for (const part of component.draws)
      if (!part.exported && part.file === component.file) shown.add(part);
  assert.deepEqual(
    components
      .filter((component) => !shown.has(component) && !without[component.name])
      .map(({ name, file }) => file + ' ' + name),
    [],
  );
  // The list of exceptions cannot outlive what it names.
  assert.deepEqual(
    Object.keys(without).filter(
      (exception) =>
        !components.some(
          (component) => component.name === exception && !shown.has(component),
        ),
    ),
    [],
  );
});

test('every prop is in a story', () => {
  const missing = components
    .filter(({ exported, name }) => exported && !without[name])
    .flatMap(({ name, props, passed }) =>
      props
        .filter((prop) => !passed.has(prop.name))
        .map((prop) => name + '.' + prop.name),
    );
  // This also fails when an exception is no longer needed.
  assert.deepEqual(missing.sort(), Object.keys(withoutProps).sort());
});

test('every prop of a shared control is explained in its table', () => {
  const shared = components.filter(
    (component) => isShared(component) && component.exported,
  );
  assert.ok(shared.length >= 9);
  assert.deepEqual(
    shared.flatMap(({ name, props }) =>
      props.filter(({ text }) => !text).map((prop) => name + '.' + prop.name),
    ),
    [],
  );
  const pages = files('packages/ui/src').filter((file) =>
    file.endsWith('.stories.tsx'),
  );
  assert.doesNotMatch(text(pages), /table: \{ disable: true \}/);
  // A page has the table of one component.
  assert.deepEqual(
    shared
      .filter(
        ({ name }) => !new RegExp(`component: ${name},`).test(text(pages)),
      )
      .map(({ name }) => name),
    [],
  );
});

test('every shared control has a story', () => {
  const shown = text(stories.filter((file) => file.startsWith('packages')));
  for (const file of files('packages/ui/src'))
    if (file.endsWith('.tsx') && !file.endsWith('.stories.tsx'))
      assert.match(shown, new RegExp(`from '\\./${basename(file, '.tsx')}'`));
});

test('every office object is on exactly one page', () => {
  const art = read(app + '/workshop/pieces.js');
  const listed = pages
    .flatMap((file) =>
      [...read(file).matchAll(/const shown = \[([^\]]+)\]/g)].flatMap(
        ([, list]) => [...list.matchAll(/'(\w+)'/g)].map(([, id]) => id),
      ),
    )
    .sort();
  assert.equal(new Set(listed).size, listed.length);
  const start = art.indexOf('export const pieces = {');
  const drawn = [
    ...art
      .slice(start, art.indexOf('\n};', start))
      .matchAll(/^ {2}(\w+): \{/gm),
  ].map(([, id]) => id);
  assert.deepEqual(listed, drawn.sort());
  // Hammy has a section of his own.
  assert.deepEqual(
    Object.keys(names).filter((id) => id !== 'hamster' && !drawn.includes(id)),
    [],
  );
});

test('every event of the race is in the catalog', () => {
  const traffic = read(app + '/office/traffic.js');
  const start = traffic.indexOf('const happenings = {');
  const events = [
    ...traffic
      .slice(start, traffic.indexOf('\n};', start))
      .matchAll(/^ {2}(\w+)[(:,]/gm),
  ].map(([, name]) => name);
  assert.ok(events.length >= 4);
  const pieces = read(app + '/workshop/pieces.js');
  for (const name of events) assert.ok(pieces.includes(`['${name}', `), name);
});

test('every picture file is in the catalog', () => {
  const shown = text(stories);
  const pictures = [...files(app), ...files('apps/web/public')].filter((file) =>
    /\.(svg|png|jpg|webp)$/.test(file),
  );
  assert.ok(pictures.length >= 6);
  // One story draws the whole list. tests/content/logos.test.mjs matches the
  // list to the files.
  assert.ok(shown.includes('Object.keys(logos)'));
  for (const file of pictures)
    if (!/\/logos\/|apple-touch-icon\.png$/.test(file))
      assert.ok(shown.includes('/' + basename(file)), file);
});

test('every page of stories has its text, which shows every story', () => {
  for (const file of pages) {
    const words = read(file.replace('.stories.tsx', '.mdx'));
    for (const [, story] of read(file).matchAll(/^export const (\w+)/gm))
      assert.ok(words.includes(`.${story}}`), `${file} ${story}`);
  }
});

test('every hour on a slider has colors', () => {
  for (const hour of [0, 0.5, 12, 23.5, 24])
    for (const rain of [0, 1]) assert.ok(airAt({ hour, rain }).colors.light);
});

test('stories never reach saved data', () => {
  const setup = read('apps/web/storybook.vite.ts');
  // The build stops when a story reaches one of these through any import.
  for (const file of [
    'adapters/guest-files',
    'desktop/storage',
    'terminal/saved',
  ])
    assert.ok(setup.includes(`'src/${file}.ts'`), file);
  assert.doesNotMatch(setup, /content\/portfolio/);
  for (const file of workshop.filter((file) => /\.(tsx?|js)$/.test(file))) {
    const code = read(file);
    assert.doesNotMatch(
      code,
      /localStorage|sessionStorage|indexedDB|adapters\/|terminal\/progress/,
      file,
    );
    // Types are fine. The functions read and write.
    for (const [line] of code.matchAll(/import [^;]*desktop\/storage'/g))
      assert.match(line, /^import type/, file);
  }
});

test('no document in the catalog has the owner’s full name', () => {
  for (const file of files('docs/decisions'))
    assert.doesNotMatch(read(file), /Rebano\b/, file);
});

test('the catalog keeps the owner’s first name and Hammy’s secret', () => {
  for (const file of [...stories, ...files('packages/ui/src')].filter((file) =>
    /\.(tsx?|js|mdx)$/.test(file),
  ))
    assert.doesNotMatch(
      read(file),
      /Rebano\b|essa\.dev|ls -\w*a|\.postcard|\.reply\b/,
      file,
    );
});
