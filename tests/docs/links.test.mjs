import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '../..');
const repository =
  'https://github.com/essarebano/essarebano.github.io/blob/main/';
// Include new files so a missing target is caught before the first commit.
const list = (...patterns) =>
  execFileSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', '--', ...patterns],
    { cwd: root, encoding: 'utf8' },
  )
    .trim()
    .split('\n')
    .filter((file) => existsSync(resolve(root, file)));
const read = (file) => readFileSync(resolve(root, file), 'utf8');

// Follows GitHub's heading anchors for the plain headings used here.
function anchors(markdown) {
  return [...markdown.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replaceAll(' ', '-'),
  );
}

function problem(target, from) {
  const [path, anchor] = target.split('#');
  const file = path ? resolve(root, dirname(from), path) : resolve(root, from);
  if (!existsSync(file)) return `${from} → ${target} is missing`;
  if (
    anchor &&
    file.endsWith('.md') &&
    !anchors(readFileSync(file, 'utf8')).includes(anchor)
  )
    return `${from} → ${target} has no matching heading`;
}

test('Markdown links point to files and headings in the repository', () => {
  const problems = list('*.md').flatMap((from) =>
    [...read(from).matchAll(/\]\(([^)\s]+)\)/g)]
      .map(([, target]) =>
        target.startsWith(repository)
          ? problem(resolve(root, target.slice(repository.length)), from)
          : /^[a-z]+:/.test(target)
            ? undefined
            : problem(target, from),
      )
      .filter(Boolean),
  );
  assert.deepEqual(problems, []);
});

test('source links in the web app point to files in the repository', () => {
  const problems = list('apps/web/src/*.ts', 'apps/web/src/*.tsx').flatMap(
    (from) =>
      [
        ...read(from).matchAll(
          /['"](?:https:\/\/github\.com\/essarebano\/essarebano\.github\.io\/blob\/main\/)?((?:apps|packages|docs|tests)\/[^'"\s]+\.\w+(?:#[^'"\s]+)?)['"]/g,
        ),
      ]
        .map(([, target]) => problem(resolve(root, target), from))
        .filter(Boolean),
  );
  assert.deepEqual(problems, []);
});

test('the office guide names every office script', () => {
  const folder = 'apps/web/src/office/';
  const table = read('docs/portfolio-os/OFFICE.md').split('\n## Files\n')[1];
  const scripts = list(folder + '*.js').map((file) =>
    file.slice(folder.length),
  );
  assert.ok(scripts.length > 40);
  assert.deepEqual(
    scripts.filter((file) => !table.includes('`' + file + '`')),
    [],
  );
});
