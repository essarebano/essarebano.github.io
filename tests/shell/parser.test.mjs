import assert from 'node:assert/strict';
import test from 'node:test';
import {
  expandWord,
  parseShell,
  ShellSyntaxError,
} from '../../packages/shell/src/index.ts';

test('preserves case, joined quotes, empty words and escaped operators', () => {
  const [
    {
      commands: [command],
    },
  ] = parseShell(
    '  CaT "My Folder"/Report.TXT \'a|b&c<d>e\' "" a\\ b \\> "a\\"b"',
  );
  assert.deepEqual(command, {
    name: ['CaT'],
    args: [
      ['My Folder/Report.TXT'],
      ['a|b&c<d>e'],
      [],
      ['a b'],
      ['>'],
      ['a"b'],
    ],
    redirects: [],
  });
});

test('expands only unquoted and double-quoted variables from the session', () => {
  const [
    {
      commands: [command],
    },
  ] = parseShell(
    'echo $DIR/"\u0024{FILE}.TXT" \'$FILE\\x\' \\$FILE $MISSING $toString $_PORT $5',
  );
  const environment = {
    DIR: '/home/guest/Project Files',
    FILE: '$OTHER|>Report',
    _PORT: '1234',
  };
  assert.deepEqual(
    command.args.map((word) => expandWord(word, environment)),
    [
      '/home/guest/Project Files/$OTHER|>Report.TXT',
      '$FILE\\x',
      '$FILE',
      '',
      '',
      '1234',
      '$5',
    ],
  );
  assert.equal(
    expandWord(command.args[0], { DIR: '/tmp', FILE: 'New' }),
    '/tmp/New.TXT',
  );
});

test('keeps escaped line endings inside the same argument', () => {
  for (const newline of ['\n', '\r\n']) {
    const script = parseShell('echo first\\' + newline + 'second');
    assert.equal(script.length, 1);
    assert.deepEqual(script[0].commands[0].args, [
      ['first' + newline + 'second'],
    ]);
  }
});

test('parses CRLF scripts, flags as arguments, redirects, pipes and background', () => {
  assert.deepEqual(parseShell('\r\n\t\n'), []);
  assert.deepEqual(
    parseShell('\r\ncat <In.TXT|grep -i "Match" >>"Log File" &\r\n\nclear\n'),
    [
      {
        commands: [
          {
            name: ['cat'],
            args: [],
            redirects: [{ operator: '<', path: ['In.TXT'] }],
          },
          {
            name: ['grep'],
            args: [['-i'], ['Match']],
            redirects: [{ operator: '>>', path: ['Log File'] }],
          },
        ],
        background: true,
      },
      {
        commands: [{ name: ['clear'], args: [], redirects: [] }],
        background: false,
      },
    ],
  );
  const [
    {
      commands: [command],
    },
  ] = parseShell('echo >Log.TXT A');
  assert.deepEqual(command.redirects, [{ operator: '>', path: ['Log.TXT'] }]);
  assert.deepEqual(command.args, [['A']]);
});

test('rejects a malformed script with a source offset', () => {
  const invalid = [
    ['| ls', 'Expected a command', 0],
    ['ls |', 'Expected a command', 4],
    ['ls || cat', 'Expected a command', 4],
    ['ls >', 'Expected a redirect path', 4],
    ['ls > | cat', 'Expected a redirect path', 5],
    ['ls >One >>Two', 'Conflicting redirects', 8],
    ['cat <One <Two', 'Conflicting redirects', 9],
    ['ls & cat', 'Expected the end of the pipeline', 5],
    ['ls &&', 'Expected the end of the pipeline', 4],
    ['ls\ncat "unterminated', 'Unclosed quote', 7],
    ['echo tail\\', 'Expected a character after backslash', 9],
    ['echo \u0024{BAD-NAME}', 'Invalid variable expansion', 5],
  ];
  for (const [source, message, offset] of invalid) {
    assert.throws(
      () => parseShell(source),
      (error) =>
        error instanceof ShellSyntaxError &&
        error.message === message &&
        error.offset === offset,
      source,
    );
  }
});

test('enforces a 64 KiB UTF-8 source limit', () => {
  const maxBytes = 64 * 1024;
  assert.equal(parseShell(' '.repeat(maxBytes)).length, 0);
  assert.equal(parseShell('é'.repeat(maxBytes / 2)).length, 1);
  for (const source of [
    ' '.repeat(maxBytes + 1),
    'é'.repeat(maxBytes / 2 + 1),
  ]) {
    assert.throws(() => parseShell(source), /Shell input exceeds 64 KiB/);
  }
});
