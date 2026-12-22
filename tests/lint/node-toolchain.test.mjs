import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import workspace from '../../package.json' with { type: 'json' };
import web from '../../apps/web/package.json' with { type: 'json' };

test('the workspace engine and Node typings match the pinned runtime major', () => {
  const pinned = readFileSync(
    new URL('../../.node-version', import.meta.url),
    'utf8',
  ).trim();
  const major = pinned.split('.')[0];

  assert.equal(
    readFileSync(new URL('../../.nvmrc', import.meta.url), 'utf8').trim(),
    pinned,
  );
  assert.equal(workspace.engines.node, `${major}.x`);
  assert.equal(web.devDependencies['@types/node'].split('.')[0], major);
});
