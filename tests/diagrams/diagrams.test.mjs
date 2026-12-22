import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  diagramNames,
  folder,
  renderDiagram,
} from '../../scripts/render-diagrams.mjs';

const read = (file) => readFileSync(resolve(folder, file), 'utf8');

test('every diagram has one source and one image', () => {
  assert.deepEqual(
    readdirSync(folder).sort(),
    diagramNames.flatMap((name) => [name + '.mmd', name + '.svg']).sort(),
  );
});

for (const name of diagramNames) {
  const source = read(name + '.mmd');
  const image = read(name + '.svg');

  test(name + ' matches its image. If not, run pnpm diagrams', () => {
    assert.equal(image, renderDiagram(name, source));
  });

  // Reads both files without the renderer, so a fault there shows up too.
  test(name + ' shows every box and arrow of its source', () => {
    const drawn = [...image.matchAll(/data-from="(\w+)" data-to="(\w+)"/g)].map(
      ([, from, to]) => from + ' ' + to,
    );
    const arrows = source.split('\n').filter((line) => /->/.test(line));
    assert.deepEqual(
      drawn,
      arrows.map(
        (line) => /^\s*(\w+)/.exec(line)[1] + ' ' + /> (\w+)/.exec(line)[1],
      ),
    );
    const words = (text) => text.replace(/<[^>]+>| · /g, ' ').match(/\S+/g);
    const texts = [...image.matchAll(/<text.*?<\/text>/g)].map(([text]) =>
      words(text.replaceAll('</tspan>', ' ')).join(' '),
    );
    const labels = [...source.matchAll(/"([^"]+)"/g)].map(([, text]) =>
      words(text).join(' '),
    );
    assert.ok(labels.length > 10);
    for (const label of labels) assert.ok(texts.includes(label), label);
  });

  test(name + ' stays small and needs nothing else to draw', () => {
    assert.ok(Buffer.byteLength(image) < 100 * 1024);
    assert.doesNotMatch(image, /<style| style=|<script|<image|href=|@import/);
  });
}

test('a changed source stops matching its image', () => {
  const source = read('system.mmd');
  const image = read('system.svg');
  assert.notEqual(
    renderDiagram('system', source.replace('"Vite build"', '"Other build"')),
    image,
  );
  assert.notEqual(
    renderDiagram('system', source.replace('  FileApps --> Files\n', '')),
    image,
  );
  assert.throws(
    () => renderDiagram('system', source + '  Desktop --> Extra["New part"]\n'),
    /differ at Extra/,
  );
  assert.throws(
    () => renderDiagram('system', source + '  Desktop ==> Build\n'),
    /Unknown diagram line/,
  );
});
