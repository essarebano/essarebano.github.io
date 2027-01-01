import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changesSubject,
  gameNames,
  gamePhrase,
  playGame,
  race,
  startGame,
  wantsGame,
} from '../../apps/web/src/terminal/chat.ts';
import { hamster, duelPose } from '../../apps/web/src/terminal/hamster-art.ts';
import {
  chant,
  hands,
  height,
  reveal,
  settled,
  single,
  width,
  yourHand,
} from '../../apps/web/src/terminal/hands-art.ts';

// The terminal picks a hand from a random number.
const picks = { rock: 0, paper: 0.4, scissors: 0.9 };
const picking = (hand) => () => picks[hand];
const begin = () => startGame('rock paper scissors', 0, Math.random).game;
const text = (rows) =>
  rows.map((runs) => runs.map(({ text }) => text).join('')).join('\n');

test('every pair of hands has the right winner', () => {
  const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
  for (const yours of Object.keys(beats))
    for (const mine of Object.keys(beats)) {
      const { reply, game } = playGame(begin(), yours, picking(mine));
      const won = yours === mine ? null : beats[yours] === mine;
      assert.deepEqual(reply.duel, { yours, mine, won });
      assert.match(reply.text, new RegExp('^I picked ' + mine));
      assert.deepEqual(
        [game.you, game.me],
        [+(won === true), +(won === false)],
      );
    }
});

test('a match is best of five, and ties are replayed', () => {
  let game = begin();
  const throws = [
    ['rock', 'rock', 0, 0],
    ['rock', 'scissors', 1, 0],
    ['p', 'scissors', 1, 1],
    ['I pick paper!', 'paper', 1, 1],
    ['Scissor', 'rock', 1, 2],
    ['paper', 'rock', 2, 2],
  ];
  for (const [line, mine, you, me] of throws) {
    game = playGame(game, line, picking(mine)).game;
    assert.deepEqual([game.you, game.me], [you, me], line);
  }
  const last = playGame(game, 'rock', picking('scissors'));
  assert.equal(last.game, null);
  assert.match(last.reply.text, /You win the match 3 to 2/);
  assert.ok(startGame(last.reply.invite.toLowerCase(), 0, Math.random).game);
  const lost = playGame(game, 'rock', picking('paper'));
  assert.match(lost.reply.text, /I win the match 3 to 2/);
});

test('a match survives other words and starts from a first throw', () => {
  const game = { kind: 'rps', you: 1, me: 2 };
  const odd = playGame(game, 'lizard');
  assert.deepEqual(odd.game, game);
  assert.match(odd.reply.text, /You 1, me 2/);
  assert.match(playGame(game, 'stop').reply.text, /1 to 2/);
  const first = startGame('paper', 0, picking('rock'));
  assert.match(first.reply.text, /^Best of five! I picked rock/);
  assert.equal(first.game.you, 1);
  assert.equal(startGame('r', 0, Math.random), null);
});

test('every listed game starts, and plain requests offer them all', () => {
  for (const name of gameNames)
    assert.ok(startGame(gamePhrase(name), 0, Math.random), name);
  for (const line of ['play', 'play a game', 'let’s play', 'games', 'bored'])
    assert.ok(wantsGame(line.replace('’', "'")), line);
  for (const line of ['', 'with me', 'play music', 'display'])
    assert.ok(!wantsGame(line), line);
});

test('questions about games and the race lead to Skyway HEX', () => {
  for (const line of [
    'Skyway HEX',
    'How do I play Skyway HEX?',
    'tell me about the racing game',
    'play race',
    'race',
    'Is there a game?',
    'what games can I play?',
  ]) {
    assert.match(race(line)?.text ?? '', /Skyway HEX/, line);
    assert.deepEqual(race(line).links, ['/race.html'], line);
    assert.notEqual(race(line, true).text, race(line).text, line);
  }
  // A question leaves another game. A word or two is a guess in it.
  const game = { kind: 'rps', you: 0, me: 0 };
  assert.ok(changesSubject(game, 'How do I play Skyway HEX?'));
  assert.ok(!changesSubject(game, 'race'));
  for (const line of [
    'play',
    'what race are you?',
    'a race condition',
    'is this a game to you?',
    'rock paper scissors',
  ])
    assert.equal(race(line), null, line);
});

test('hands stay fists until the reveal and fill the same grid', () => {
  const throws = ['rock', 'paper', 'scissors'];
  const ends = new Set();
  for (const yours of throws)
    for (const mine of throws) {
      const duel = { yours, mine, won: yours === mine ? null : true };
      for (let t = 0; t <= settled(duel); t += 190) {
        for (const [rows, columns] of [
          [hands(duel, t), width],
          [yourHand(duel, t), single],
        ]) {
          const lines = text(rows).split('\n');
          assert.equal(lines.length, height);
          assert.ok(lines.every((line) => line.length === columns));
        }
        if (t < reveal)
          assert.equal(
            text(hands(duel, t)),
            text(hands({ yours: 'rock', mine: 'rock', won: null }, t)),
          );
      }
      ends.add(text(hands(duel, settled(duel))));
    }
  assert.equal(ends.size, 9);
});

test('Hammy hides his throw while counting and then shows his own art', () => {
  const show = (mine, won, counting, t) =>
    text(
      hamster(duelPose({ yours: 'rock', mine, won }, counting, 'grumpy', t), t),
    );
  const throws = ['rock', 'paper', 'scissors'];
  assert.equal(new Set(throws.map((m) => show(m, true, true, 190))).size, 1);
  assert.equal(new Set(throws.map((m) => show(m, true, false, 300))).size, 3);
  // He cheers, sulks or stamps.
  assert.equal(
    new Set([true, false, null].map((won) => show('rock', won, false, 1100)))
      .size,
    3,
  );
  assert.equal(chant.trim(), 'Rock… paper… scissors!');
});

test('Hammy’s throw fits inside his drawing', () => {
  for (const mine of ['rock', 'paper', 'scissors'])
    for (const won of [true, false, null])
      for (let t = 450; t < 5000; t += 170) {
        const face = duelPose({ yours: 'rock', mine, won }, false, 'grumpy', t);
        for (const [first] of hamster(face, t))
          assert.ok(
            first.role !== 'pink' || first.text[0] === ' ',
            `${mine} at ${t}`,
          );
      }
});
