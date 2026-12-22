import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aliases,
  closest,
  commands,
  commonPrefix,
  usage,
} from '../../packages/shell/src/index.ts';

const names = Object.keys(commands);

test('suggests the nearest command for a typo and nothing for other words', () => {
  for (const [typed, expected] of [
    ['hlep', 'help'],
    ['cler', 'clear'],
    ['pojects', 'projects'],
    ['experiance', 'experience'],
    ['sl', 'ls'],
    ['HLEP', 'help'],
    ['neofecth', 'neofetch'],
    ['help', null],
    ['x', null],
    ['answer', null],
    ['constructor', null],
    ['x'.repeat(200), null],
  ])
    assert.equal(closest(typed, names), expected, typed);
});

test('finds the shared beginning of several completions', () => {
  assert.equal(commonPrefix(['cat Pro', 'cat Pre']), 'cat Pr');
  assert.equal(commonPrefix(['one']), 'one');
  assert.equal(commonPrefix([]), '');
});

test('aliases and usage point to catalog commands', () => {
  for (const [alias, target] of Object.entries(aliases)) {
    assert.ok(!names.includes(alias), alias);
    assert.ok(names.includes(target.split(' ')[0]), target);
  }
  for (const [name, line] of Object.entries(usage))
    assert.ok(names.includes(name) && line.startsWith(name));
});
