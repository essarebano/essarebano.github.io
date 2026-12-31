import assert from 'node:assert/strict';
import test from 'node:test';
import { ESLint } from 'eslint';

test('static and lazy imports obey the workspace boundaries', async () => {
  const eslint = new ESLint();
  const fixtures = [
    ['packages/filesystem/src/probe.tsx', "import 'react';", true],
    ['packages/ui/src/probe.tsx', "import '@portfolio/runtime';", true],
    ['packages/ui/src/probe.tsx', "import 'react';", false],
    ['packages/shell/src/probe.ts', "void import('@portfolio/ui');", true],
    ['packages/runtime/src/probe.ts', "import 'react';", true],
    ['packages/runtime/src/probe.ts', "import '@portfolio/web';", true],
    [
      'packages/runtime/src/probe.ts',
      "void import('../../../apps/web/src/terminal/Terminal');",
      true,
    ],
    [
      'packages/shell/src/probe.ts',
      'void import(`../../runtime/src/internal`);',
      true,
    ],
    [
      'apps/web/src/probe.ts',
      "void import('@portfolio/runtime/private');",
      true,
    ],
    [
      'apps/web/src/probe.ts',
      "const name = '@portfolio/runtime'; void import(name);",
      true,
    ],
    ['apps/web/src/probe.ts', "void import('@portfolio/runtime');", false],
    ['apps/web/src/probe.ts', 'void import(`./App`);', false],
    [
      'apps/web/src/office/probe.js',
      "import '../../../../packages/runtime/src/windows';",
      true,
    ],
    [
      'apps/web/src/office/probe.js',
      "void import('@portfolio/runtime/private');",
      true,
    ],
    ['apps/web/src/office/probe.js', "import './scene';", false],
    ['packages/runtime/src/probe.js', "import 'react';", true],
  ];

  for (const [filePath, source, blocked] of fixtures) {
    const [result] = await eslint.lintText(source, { filePath });
    const violations = result.messages.filter(
      ({ ruleId }) =>
        ruleId === 'no-restricted-imports' ||
        ruleId === 'workspace/dynamic-import-boundaries',
    );
    assert.equal(violations.length > 0, blocked, source);
  }
});
