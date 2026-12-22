import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { apps } from '../../apps/web/src/desktop/apps.ts';
import { documentIds } from '../../apps/web/src/desktop/documents.ts';
import { linkTo, readLink } from '../../apps/web/src/desktop/links.ts';

test('every app and document has an address that opens it', () => {
  for (const { id } of apps) assert.equal(readLink(linkTo(id))?.app, id);
  for (const doc of documentIds)
    assert.deepEqual(readLink(linkTo('architecture', doc)), {
      app: 'architecture',
      doc,
    });
  assert.equal(linkTo('architecture', '0004'), '#app=architecture&doc=0004');
  assert.deepEqual(readLink('#app=architecture&doc=overview'), {
    app: 'architecture',
    doc: 'overview',
  });
});

test('only Architecture adds a document, and nothing else is ever added', () => {
  for (const { id } of apps)
    assert.equal(
      linkTo(id, '0004'),
      '#app=' + id + (id === 'architecture' ? '&doc=0004' : ''),
    );
});

test('anything but an exact address is no link', () => {
  for (const hash of [
    '',
    '#',
    '#office',
    '#projects',
    '#app=',
    '#app=unknown',
    '#app=Projects',
    '#app=constructor',
    '#app=__proto__',
    '#app=projects&app=terminal',
    '#app=projects&doc=0004',
    '#app=architecture&doc=',
    '#app=architecture&doc=9999',
    '#app=architecture&doc=toString',
    '#app=architecture&doc=0004&doc=0005',
    '#app=architecture&doc=../../secret',
    '#app=files&path=/guest/notes.txt',
    '#app=terminal&command=clear',
    '#app=%70rojects',
    '#app=%',
    '#app=projects ',
    '#app=projects' + 'x'.repeat(100_000),
  ])
    assert.equal(readLink(hash), undefined, hash.slice(0, 60));
});

test('each decision record has a name for its link', () => {
  const records = readdirSync(
    new URL('../../docs/decisions/', import.meta.url),
  ).map((name) => name.slice(0, 4));
  assert.deepEqual(
    documentIds.filter((id) => /^\d/.test(id)),
    records.sort(),
    'List every record in apps/web/src/desktop/documents.ts',
  );
});
