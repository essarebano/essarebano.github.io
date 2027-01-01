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
  wayOut,
} from '../../apps/web/src/terminal/chat.ts';
import { intent } from '../../apps/web/src/terminal/dialogue.ts';
import {
  blend,
  hamster,
  lips,
  pose,
  telling,
  width as faceWidth,
} from '../../apps/web/src/terminal/hamster-art.ts';
import {
  cursorTurn,
  globe,
  height,
  isLand,
  width,
} from '../../apps/web/src/terminal/globe.ts';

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
    ['Who built Portfolio OS?', 'whoami'],
    ['Who built PortfolioOS?', 'whoami'],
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
    ['Does this site use Three.js?', /Three\.js for the 3D office/],
    ['what time is it?', /Tuesday, December 22/],
    ['What is the weather?', /can’t see outside/],
    ['how does the shell work', /./],
    ['how do clouds float?', /./],
    ['I once had a dog named Pixel', /./],
  ]) {
    const reply = chat(line, newContext(), now);
    assert.ok(reply, line);
    assert.match(reply.text, expected, line);
    assert.doesNotMatch(reply.text, /Hammy|squeak|friendship/, line);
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
  for (const line of ['what tools do you use here?', 'which tech do you use?'])
    assert.match(chat(line, newContext(), now).text, /React and TypeScript/);
  // Any other answer in between ends the topic.
  for (const other of ['what time is it?', 'call me Sam', 'what is rain?']) {
    const context = newContext();
    chat('What is this built with?', context, now);
    chat(other, context, now);
    assert.doesNotMatch(chat('tell me more', context, now).text, /Zustand/);
  }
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
    'How much do you charge?',
    'Are you authorized to work in the UK?',
    'Where is he based?',
    'What is their notice period?',
    'Where did she study?',
  ]) {
    assert.match(unpublished(line).text, /isn’t published/);
    assert.ok(unpublished(line, true), line);
  }
  assert.ok(unpublished('where do you live?'));
  assert.equal(unpublished('where do you live?', true), null);
  assert.equal(unpublished('what is this page?'), null);
  assert.equal(unpublished('is your site based on React?'), null);
  assert.equal(unpublished('are you in charge?'), null);
  assert.equal(unpublished('do you charge your phone?'), null);
});

test('asking how to exit explains it, and other exits stay theirs', () => {
  for (const line of [
    'How do I exit?',
    'how to quit',
    'how can I close this window?',
    'How do I leave the terminal?',
    'how do i log out',
    'how do I exit from here please',
    'how do I log out of this session',
    'how do I sign out',
  ]) {
    const { text, next } = wayOut(line);
    // The same words as the manual.
    assert.match(text, /say goodbye and return to the prompt/, line);
    assert.match(text, /close the Terminal window or the browser tab/, line);
    assert.equal(next[0].run, 'exit');
    assert.match(wayOut(line, true).text, /nap.*close the Terminal window/);
  }
  for (const line of [
    'exit',
    'quit',
    'how do I exit vim?',
    'how do i leave a message?',
    'how do I close the office door?',
  ])
    assert.equal(wayOut(line), null, line);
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

const rows = (moment) =>
  globe(moment).map((runs) => runs.map(({ text }) => text).join(''));
const count = (moment, role) =>
  globe(moment)
    .flat()
    .filter((run) => run.role === role)
    .map((run) => run.text.replaceAll(' ', ''))
    .join('').length;

test('every frame of the globe fills the same grid', () => {
  for (const goodnight of [0, 0.5, 1])
    for (let hour = 0; hour < 24; hour += 3)
      for (let turn = 0; turn < 1; turn += 0.07) {
        const frame = rows({ turn, hour, goodnight, typed: 160 });
        assert.equal(frame.length, height);
        for (const row of frame) assert.equal([...row].length, width);
      }
});

test('the globe is the Earth, and one turn comes back to the start', () => {
  for (const [place, latitude, longitude, land] of [
    ['the Sahara', 23, 10, true],
    ['Brazil', -10, -52, true],
    ['Australia', -25, 134, true],
    ['Siberia', 62, 100, true],
    ['the mid Pacific', 0, -150, false],
    ['the North Atlantic', 40, -40, false],
  ])
    assert.equal(isLand(latitude, longitude), land, place);
  const still = { hour: 12 };
  assert.deepEqual(rows({ ...still, turn: 0 }), rows({ ...still, turn: 1 }));
  assert.notDeepEqual(
    rows({ ...still, turn: 0 }),
    rows({ ...still, turn: 0.1 }),
  );
});

test('Hammy keeps one frame size and shows a different face for each mood', () => {
  const draw = (mood, t = telling[mood]) => hamster(pose(mood, t), t);
  const text = (frame) =>
    frame.map((runs) => runs.map((run) => run.text).join('')).join('\n');
  const moods = Object.keys(telling);
  for (const mood of moods)
    for (let t = 0; t < 6000; t += 370)
      for (const row of text(draw(mood, t)).split('\n'))
        assert.equal([...row].length, faceWidth, mood);
  assert.equal(new Set(moods.map((mood) => text(draw(mood)))).size, 6);
  for (const mood of moods)
    assert.notEqual(text(draw(mood, 400)), text(draw(mood, 900)), mood);
});

test('Hammy blinks, melts between moods and shapes his mouth to a letter', () => {
  const blinks = [];
  for (let t = 0; t < 5200; t += 50) blinks.push(pose('grumpy', t).lids);
  assert.ok(blinks.includes(0) && blinks.filter(Boolean).length > 90);
  const [from, to] = [pose('sleepy', 4000), pose('delighted', 260)];
  assert.deepEqual(blend(from, to, 0), from);
  assert.deepEqual(blend(from, to, 1), to);
  const half = blend(from, to, 0.5).mouth;
  assert.ok(half > from.mouth && half < to.mouth);
  assert.ok(lips('Hello') > lips('Hell') && lips('Hell') > lips('Hell '));
  assert.equal(lips(''), 0);
});

test('some of the name faces the visitor at every point of the turn', () => {
  for (let turn = 0; turn < 1; turn += 0.02)
    for (const hour of [0, 12])
      assert.ok(count({ turn, hour }, 'name') >= 30, `${turn} at ${hour}`);
});

test('red letters never touch green land', () => {
  for (let turn = 0; turn < 1; turn += 0.05) {
    // Spaces join the run before them, so only drawn characters count.
    const cells = globe({ turn, hour: 12 }).map((runs) =>
      runs.flatMap(({ role, text }) =>
        [...text].map((glyph) => (glyph === ' ' ? null : role)),
      ),
    );
    cells.forEach((row, y) =>
      row.forEach((role, x) => {
        // At the rim one character covers many degrees, so the edge is lost.
        if (role !== 'name' || Math.abs(x - width / 2) > 22) return;
        for (const near of [
          row[x - 1],
          row[x + 1],
          cells[y - 1][x],
          cells[y + 1][x],
        ])
          assert.notEqual(near, 'land', `turn ${turn}, row ${y}, column ${x}`);
      }),
    );
  }
});

test('cities light up after dark and with each key, and exit leaves the cursor', () => {
  const at = { turn: 0.1, hour: 12 };
  assert.ok(count({ ...at, hour: 0 }, 'city') > count(at, 'city'));
  assert.ok(count({ ...at, typed: 12 }, 'city') > count(at, 'city'));
  const asleep = { turn: cursorTurn, hour: 12, goodnight: 1 };
  assert.equal(count(asleep, 'name') + count(asleep, 'city'), 0);
  assert.ok(count(asleep, 'cursor') > 0);
});

test('art fits a phone and long words wrap inside the bubble', () => {
  for (const name of artNames)
    for (const row of gallery[name]) assert.ok(row.length <= 34, name);
  for (const text of ['', 'hi', 'x'.repeat(160), 'one two '.repeat(20)])
    for (const row of say(text).split('\n')) assert.ok(row.length <= 34);
  assert.equal(say('x'.repeat(160)).match(/x/g).length, 160);
  assert.ok(say('x' + '🐹'.repeat(40)).isWellFormed());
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
    readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  const roles = (css) =>
    Object.fromEntries(
      [...css.matchAll(/--([a-z]+): (#[0-9a-f]{6});/g)].map((m) => m.slice(1)),
    );
  const base = roles(
    /:root \{[^}]*\}/.exec(read('packages/ui/src/tokens.css'))[0],
  );
  const themes = [
    ...read('apps/web/src/terminal/terminal.css').matchAll(
      /\[data-terminal-theme='(\w+)'\] \{([^}]*)\}/g,
    ),
  ].map(([, name, css]) => [name, roles(css)]);
  assert.equal(themes.length, 4);
  const terminal = read('apps/web/src/terminal/terminal.css');
  const dims = [...terminal.matchAll(/--dim: (\d+)%/g)].map(([, n]) => n / 100);
  assert.equal(dims.length, 5);
  const fade = (color, ground, share) =>
    '#' +
    [1, 3, 5]
      .map((i) => {
        const [a, b] = [color, ground].map((c) =>
          parseInt(c.slice(i, i + 2), 16),
        );
        return Math.round(a * share + b * (1 - share))
          .toString(16)
          .padStart(2, '0');
      })
      .join('');
  [['dracula', base], ...themes].forEach(([name, theme], i) => {
    for (const role of ['muted', 'cyan', 'green']) {
      const dim = contrast(
        fade(theme[role], theme.terminal, dims[i]),
        theme.terminal,
      );
      assert.ok(dim >= 4.5, `${name} dim ${role} is ${dim.toFixed(2)}`);
    }
  });
  for (const [name, theme] of [['dracula', base], ...themes]) {
    for (const role of [
      'text',
      'muted',
      'accent',
      'cyan',
      'green',
      'pink',
      'amber',
      'red',
      'gold',
    ])
      for (const ground of ['terminal', 'panel'])
        assert.ok(
          contrast(theme[role], theme[ground]) >= 4.5,
          `${name} ${role} on ${ground} is ${contrast(theme[role], theme[ground]).toFixed(2)}`,
        );
    assert.ok(contrast(theme.text, theme.rule) >= 4.5, name + ' text on rule');
  }
});
