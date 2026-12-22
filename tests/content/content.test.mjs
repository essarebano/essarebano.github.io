import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import {
  personData,
  placeholderRoutes,
  sitemap,
} from '../../apps/web/build/meta.ts';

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

test('pages stay out of the sitemap only while their text is on the way', () => {
  const content = parsePortfolio(source);
  const pending = /in preparation|not available yet/;
  assert.deepEqual(
    placeholderRoutes,
    [
      ['/experience/', content.Experience],
      ['/resume/', content.CV],
    ]
      .filter(([, text]) => pending.test(text))
      .map(([route]) => route),
  );
  for (const route of placeholderRoutes)
    assert.ok(!sitemap(content).includes(route));
});

test('structured data text cannot close its script', () => {
  const data = personData(
    { ...parsePortfolio(source), Role: '</script>' },
    '/',
  );
  assert.ok(!data.includes('<'));
  assert.equal(JSON.parse(data).jobTitle, '</script>');
});
