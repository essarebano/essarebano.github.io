import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePortfolio } from '../../apps/web/build/content.ts';

const source = readFileSync(
  new URL('../../content/portfolio.md', import.meta.url),
  'utf8',
);
test('only complete, unambiguous portfolio sections can ship', () => {
  assert.deepEqual(
    parsePortfolio(source.replaceAll('\n', '\r\n')),
    parsePortfolio(source),
  );
  for (const invalid of [
    source.replace('# ', ''),
    source.split('## Case study')[0],
    source + '\n## CV\nRepeated',
    source + '\n## Private\nDraft',
  ]) {
    assert.throws(() => parsePortfolio(invalid));
  }
});
