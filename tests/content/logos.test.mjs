import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import { logos } from '../../apps/web/src/portfolio/logos.ts';

const root = new URL('../../', import.meta.url);
const folder = new URL('apps/web/public/logos/', root);

// No free logo set has these, so they show a letter.
const letters = [
  'ASP',
  'Axiom',
  'Changesets',
  'PHPUnit',
  'REST APIs',
  'Valtio',
];

test('every published tool has its logo, and every logo is used', () => {
  const { Skills } = parsePortfolio(
    readFileSync(new URL('content/portfolio.md', root), 'utf8'),
  );
  const tools = Skills.flatMap(({ skills }) => skills);
  assert.equal(new Set(tools).size, tools.length, 'A tool is listed twice');
  // A new spelling would lose its logo without an error.
  assert.deepEqual(tools.filter((tool) => !logos[tool]).sort(), letters);
  assert.deepEqual(
    Object.keys(logos).filter((tool) => !tools.includes(tool)),
    [],
  );
  assert.deepEqual(
    readdirSync(folder).sort(),
    [...new Set(Object.values(logos))].map((name) => name + '.svg').sort(),
  );
});

test('logos are small, inert pictures', () => {
  for (const name of readdirSync(folder)) {
    const svg = readFileSync(new URL(name, folder), 'utf8');
    assert.match(svg, /^<svg [^>]*viewBox="/, name);
    assert.doesNotMatch(svg, /<(script|style|image|foreignObject)|\son\w+=/i);
    assert.doesNotMatch(svg, /(href="|url\()(?!#)/, name);
    assert.ok(svg.length < 8 * 1024, name + ' is too large');
  }
});
