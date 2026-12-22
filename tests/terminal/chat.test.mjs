import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { artNames, gallery, say } from '../../apps/web/src/terminal/art.ts';
import {
  chat,
  introduction,
  newContext,
  playGame,
  startGame,
  unpublished,
} from '../../apps/web/src/terminal/chat.ts';
import { intent } from '../../apps/web/src/terminal/dialogue.ts';
import {
  columns,
  duration,
  floors,
  height,
  inName,
  skyline,
  width,
} from '../../apps/web/src/terminal/skyline.ts';

const now = new Date(2026, 11, 22, 14);

test('recruiter questions reach the page that answers them', () => {
  for (const [question, command] of [
    ['Can I see your resume?', 'resume'],
    ['Do you have a CV?', 'resume'],
    ['Where can I download the résumé?', 'resume'],
    ['How do I contact you?', 'contact'],
    ['What is your email?', 'contact'],
    ['Are you open to work?', 'contact'],
    ['Is Essa available for freelance work?', 'contact'],
    ['Are you looking for a job?', 'contact'],
    ['I want to hire you', 'contact'],
    ['Can we schedule an interview?', 'contact'],
    ['Where have you worked?', 'experience'],
    ['Tell me about your experience', 'experience'],
    ['How many years of experience do you have?', 'experience'],
    ['Any experience with React?', 'experience'],
    ['What are your skills?', 'skills'],
    ['What are you good at?', 'skills'],
    ['Does Essa know TypeScript?', 'skills'],
    ['What have you built?', 'projects'],
    ['Show me your best work', 'projects'],
    ['Do you have a case study?', 'projects'],
    ['Who made this site?', 'whoami'],
    ['Tell me about Essa', 'whoami'],
    ['Is this open source?', 'github'],
    ['Where is the source code?', 'github'],
  ])
    assert.equal(intent(question), command, question);
});

test('everyday lines stay in conversation instead of opening a page', () => {
  for (const line of [
    'What can you do?',
    'Who are you?',
    'Can I change your voice?',
    'Can you help with my files?',
    'What is this built with?',
    'does this work on my phone?',
    'I need coffee',
    'hire you | cat ~/private',
  ])
    assert.equal(intent(line), null, line);
});

test('the standard prompt handles many kinds of small talk', () => {
  for (const [line, expected] of [
    ['hello', /Good afternoon/],
    ['A hint?', /ls -a \/portfolio\/Projects/],
    ['Kumusta', /Good afternoon/],
    ['How are you?', /\?/],
    ['thanks!', /./],
    ['tell me a joke', /./],
    ['I am so stressed today', /sorry/],
    ['I’m tired', /break/],
    ['this is really cool', /./],
    ['something is broken', /GitHub/],
    ['bye', /lights/],
    ['are you an AI?', /no AI/],
    ['do you track me?', /no analytics/],
    ['what time is it?', /Tuesday, December 22/],
    ['What is the weather?', /can’t see outside/],
    ['how does the shell work', /./],
    ['how do clouds float?', /./],
    ['I once had a dog named Pixel', /./],
  ]) {
    const reply = chat(line, newContext(), now);
    assert.ok(reply, line);
    assert.match(reply.text, expected, line);
    assert.doesNotMatch(reply.text, /Dedenne|chirp|friendship/, line);
  }
  for (const line of ['answer', 'zxcv', '<em>example</em>', 'foo --bar'])
    assert.equal(chat(line, newContext(), now), null, line);
});

test('follow-ups go deeper, then end with somewhere to go', () => {
  const context = newContext();
  const seen = ['What is this built with?', 'tell me more', 'yes', 'why?'].map(
    (line) => chat(line, context, now),
  );
  assert.match(seen[0].text, /TypeScript/);
  assert.match(seen[1].text, /Zustand/);
  assert.match(seen[2].text, /low-poly/);
  assert.match(seen[3].text, /all I have/);
  assert.equal(new Set(seen.map((reply) => reply.text)).size, 4);
  assert.ok(seen.every((reply) => reply.next.length >= 1));
});

test('names are plain words and unknown lines always offer two choices', () => {
  assert.equal(introduction('my name is sam'), 'Sam');
  assert.equal(introduction('Call me Zoë!'), 'Zoë');
  assert.equal(introduction('call me <b>x</b>'), null);
  const context = newContext();
  chat('call me Sam', context, now);
  assert.match(chat('what is my name?', context, now).text, /Sam/);
  for (let i = 0; i < 3; i++)
    assert.ok(chat('what is rain?', context, now).next.length >= 2);
});

test('questions about Essa without a published answer say so', () => {
  for (const line of [
    'How old is Essa?',
    'Where is Essa based?',
    'What is Essa’s salary?',
  ]) {
    assert.match(unpublished(line).text, /isn’t published/);
    assert.ok(unpublished(line, true), line);
  }
  assert.ok(unpublished('where do you live?'));
  assert.equal(unpublished('where do you live?', true), null);
  assert.equal(unpublished('what is this page?'), null);
});

test('games keep their place, accept an answer and can be left', () => {
  const zero = () => 0;
  let { game, reply } = startGame('knock knock', 0, zero);
  assert.match(reply.text, /there/);
  ({ game, reply } = playGame(game, 'Boo'));
  assert.equal(reply.text, 'Boo who?');
  ({ game } = playGame(game, 'Don’t cry'));
  assert.equal(game, null);

  ({ game } = startGame('give me a riddle', 0, zero));
  ({ game, reply } = playGame(game, 'a clue please'));
  assert.match(reply.text, /fingers/);
  ({ game, reply } = playGame(game, 'a piano'));
  assert.ok(game);
  ({ game, reply } = playGame(game, 'Is it a keyboard?'));
  assert.equal(game, null);

  ({ game } = startGame('guess the number', 0, () => 0.5));
  ({ game, reply } = playGame(game, '1'));
  assert.match(reply.text, /Higher/);
  ({ game, reply } = playGame(game, 'banana'));
  assert.equal(game.tries, 1);
  ({ game, reply } = playGame(game, '11'));
  assert.match(reply.text, /2 tries/);
  assert.equal(game, null);
  ({ game } = startGame('riddle', 1, zero));
  assert.equal(playGame(game, 'I give up').game, null);
});

const plain = (moment) =>
  skyline(moment).map((runs) => runs.map(({ text }) => text).join(''));
const lit = (moment, role = 'lit') =>
  skyline(moment)
    .flat()
    .filter((run) => run.role === role)
    .map((run) => run.text.replaceAll(' ', ''))
    .join('').length;

test('every frame of the skyline fills the same grid', () => {
  for (const goodnight of [false, true])
    for (let hour = 0; hour < 24; hour += 1.5)
      for (let time = 0; time <= duration; time += 190) {
        const rows = plain({ time, hour, goodnight, friend: true, typed: 160 });
        assert.equal(rows.length, height);
        for (const row of rows) assert.equal([...row].length, width);
      }
});

test('the windows settle into the name before the scene ends', () => {
  assert.ok(duration <= 5000);
  let name = 0;
  for (let floor = 0; floor < floors; floor++)
    for (let column = 0; column < columns; column++)
      if (inName(column, floor)) name++;
  const night = { hour: 22, time: duration };
  assert.equal(lit(night), name);
  assert.notEqual(lit({ hour: 22, time: 1200 }), name);
  assert.equal(lit(night, 'last'), 1);
  assert.equal(lit({ ...night, typed: 3 }), name + 3);
  const asleep = { ...night, goodnight: true };
  assert.equal(lit(asleep), 0);
  assert.equal(lit(asleep, 'last'), 1);
});

test('art fits a phone and long words wrap inside the bubble', () => {
  for (const name of artNames)
    for (const row of gallery[name]) assert.ok(row.length <= 34, name);
  for (const text of ['', 'hi', 'x'.repeat(160), 'one two '.repeat(20)])
    for (const row of say(text).split('\n')) assert.ok(row.length <= 34);
  assert.equal(say('x'.repeat(160)).match(/x/g).length, 160);
});

// Relative luminance and contrast as defined by WCAG 2.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test('every theme keeps text readable', () => {
  const read = (path) =>
    readFileSync(
      new URL('../../apps/web/src/' + path, import.meta.url),
      'utf8',
    );
  const roles = (css) =>
    Object.fromEntries(
      [...css.matchAll(/--([a-z]+): (#[0-9a-f]{6});/g)].map((m) => m.slice(1)),
    );
  const base = roles(/:root \{[^}]*\}/.exec(read('index.css'))[0]);
  const themes = [
    ...read('terminal/terminal.css').matchAll(
      /\[data-terminal-theme='(\w+)'\] \{([^}]*)\}/g,
    ),
  ].map(([, name, css]) => [name, roles(css)]);
  assert.equal(themes.length, 4);
  for (const [name, theme] of [['dracula', base], ...themes]) {
    for (const role of [
      'text',
      'muted',
      'accent',
      'cyan',
      'green',
      'pink',
      'amber',
    ])
      for (const ground of ['terminal', 'panel'])
        assert.ok(
          contrast(theme[role], theme[ground]) >= 4.5,
          `${name} ${role} on ${ground} is ${contrast(theme[role], theme[ground]).toFixed(2)}`,
        );
    assert.ok(contrast(theme.text, theme.rule) >= 4.5, name + ' text on rule');
  }
});
