import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('the hook installer is repeatable and leaves existing hooks intact', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'portfolio-hook-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { HOME: cwd, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' };
  const run = (cmd, ...args) =>
    spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
  const install = () => run('sh', resolve('scripts/install-hooks.sh'));
  assert.equal(run('git', 'init', '-q').status, 0);
  const hook = join(cwd, '.git/hooks/pre-commit');
  writeFileSync(hook, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  assert.equal(install().status, 1);
  assert.equal(run('git', 'config', '--get', 'core.hooksPath').status, 1);
  rmSync(hook);
  assert.equal(install().status, 0);
  assert.equal(install().status, 0);
  assert.equal(
    run('git', 'config', '--get', 'core.hooksPath').stdout.trim(),
    '.githooks',
  );
});
