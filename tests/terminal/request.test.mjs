import assert from 'node:assert/strict';
import {
  asksAvailability,
  asksSchedule,
} from '../../apps/web/src/terminal/dialogue.ts';
import { test } from 'node:test';
import {
  accepts,
  assurance,
  changesSubject,
  chat,
  crisis,
  facts,
  introduction,
  newContext,
  playGame,
  readsAsCommand,
  startGame,
  unpublished,
} from '../../apps/web/src/terminal/chat.ts';
import {
  converse,
  intent,
  newProgress,
  normalize,
} from '../../apps/web/src/terminal/dialogue.ts';
import {
  correction,
  durable,
  parse,
  phrase,
} from '../../apps/web/src/terminal/request.ts';
import { echo, habit, manual } from '../../apps/web/src/terminal/system.ts';
import { commands } from '../../packages/shell/src/index.ts';

const now = new Date(2026, 11, 22, 14);
const names = Object.keys(commands);
const say = (line) => chat(line, newContext(), now);

test('sentences that start with a command name are conversation', () => {
  for (const line of [
    'man that is what i call a rough day',
    'theme is too dark for me',
    'art is hard',
    'date night ideas',
    'play with me',
  ])
    assert.equal(parse(line), null, line);
  assert.deepEqual(parse('cat two words.txt'), {
    command: 'cat',
    arg: 'two words.txt',
  });
  assert.equal(parse('cd..').arg.trim(), '..');
  assert.equal(phrase('cd!'), null);
  assert.equal(phrase('Help!').command, 'help');
});

test('only recognized values may be remembered', () => {
  for (const line of [
    'help',
    'theme nord',
    'man ls',
    'man essa',
    'art snail',
    'play',
    'play rps',
  ])
    assert.ok(durable(parse(line)), line);
  for (const line of [
    'echo hi',
    'say hi',
    'theme secret',
    'man secret',
    'play secret',
  ])
    assert.ok(!durable(parse(line)), line);
});

test('typos are corrected and sentences are not', () => {
  for (const [line, name] of [
    ['hlep', 'help'],
    ['projcts', 'projects'],
    ['cta README.txt', 'cat'],
    ['ehco hi there', 'echo'],
    ['thme nord', 'theme'],
  ])
    assert.equal(correction(line, names), name, line);
  for (const line of [
    'may i ask you something',
    'many thanks for this',
    'hate this',
    'data scientist role',
    'cats are great',
  ])
    assert.equal(correction(line, names), null, line);
});

test('questions about me are not mistaken for skills', () => {
  for (const [line, expected] of [
    ['do you know what time it is?', /by your clock/],
    ['do you know any jokes?', /./],
    ['can you use dark mode', /themes/],
    ['do you use cookies?', /no analytics/],
    ['do you use ai?', /no AI/],
    ['do you know my name?', /guest/],
  ]) {
    assert.equal(intent(line), null, line);
    assert.match(say(line).text, expected, line);
  }
  for (const line of [
    'do you know react?',
    'can you use c++?',
    'can you code?',
  ])
    assert.equal(intent(line), 'skills', line);
});

test('recruiter shorthand reaches a page before shell habits', () => {
  for (const [line, command] of [
    ['node js experience', 'experience'],
    ['docker and kubernetes experience', 'experience'],
    ['react and node experience', 'experience'],
    ['node.js skills', 'skills'],
    ['are you a full stack developer', 'skills'],
    ['call me back', 'contact'],
  ])
    assert.equal(intent(line), command, line);
  assert.equal(intent('this was a great experience'), null);
  assert.equal(habit('head over to projects'), null);
  assert.ok(habit('head notes.txt'));
  for (const line of ['touch base about a role', 'ping me about a role'])
    assert.equal(habit(line), null, line);
  for (const line of ['touch notes', 'touch base.txt', 'ping example.com'])
    assert.ok(habit(line), line);
});

test('danger is answered before any word about work', () => {
  for (const line of [
    'I want to die because nobody will hire me',
    'suicidal after losing my career',
    'my career is over and I want to kill myself',
    'I wanna die',
    'i want to kill my self',
    'i dont want to live anymore',
    'I don’t want to live.',
    'I want to end it all',
    'I wish I was dead',
  ]) {
    assert.ok(crisis(line), line);
    assert.equal(phrase(line), null, line);
  }
  for (const line of [
    'I don’t want to live in a big city',
    'how do I end the game',
    'where does it all end?',
    'can we live chat about a job?',
  ])
    assert.equal(crisis(line), null, line);
  assert.equal(phrase('nobody will hire me').command, 'contact');
});

test('sympathy needs a feeling, and danger gets a plain answer', () => {
  for (const line of [
    'is the site down',
    'scroll down',
    'slow down',
    'break it down for me',
    'i’m not sad',
  ])
    assert.doesNotMatch(say(line)?.text ?? '', /sorry/, line);
  for (const line of ['i feel down', 'had a rough day', 'i’m not okay'])
    assert.match(say(line).text, /sorry/, line);
  assert.match(crisis('I want to die').text, /emergency number/);
  assert.equal(crisis('kill the process'), null);
});

test('replies accept the answers they ask for', () => {
  for (const line of ['yes', 'Yes, please!', 'another one', 'one more', 'sure'])
    assert.ok(accepts(normalize(line)), line);
  assert.ok(!accepts('yesterday'));
  assert.equal(say('tell me a joke').invite, 'Another joke');
  for (const line of ['good, thanks', 'not bad', 'I’m doing well, thanks'])
    assert.match(say(line)?.text ?? '', /Good to hear/, line);
});

test('a game ends when the visitor asks to stop or changes the subject', () => {
  const start = (line) => startGame(line, 0, () => 0).game;
  for (const line of ['stop it', 'quit game', 'stop playing', 'how do i stop'])
    for (const kind of ['knock knock', 'riddle', 'guess the number', 'rps'])
      assert.equal(playGame(start(kind), line).game, null, line);
  for (const kind of ['knock knock', 'riddle', 'guess the number', 'rps'])
    assert.ok(changesSubject(start(kind), 'What is this built with?'), kind);
  for (const line of [
    'is it a keyboard?',
    'could it be the terminal?',
    'show me a clue',
    'what am I?',
  ])
    assert.ok(!changesSubject(start('riddle'), line), line);
  assert.ok(startGame('guess the number', 0, () => 0).reply.next.length);
});

test('names are not promises to call', () => {
  for (const line of [
    'call me later',
    'call me back',
    'call me maybe',
    'call me asap',
    'call me monday',
  ])
    assert.equal(introduction(line), null, line);
  assert.equal(introduction('my name is Mary Jane'), 'Mary Jane');
  assert.equal(introduction('My name is Wednesday Addams'), 'Wednesday Addams');
  assert.equal(introduction('call me sam please'), 'Sam');
  assert.equal(introduction('call me नेहा'), 'नेहा');
  assert.match(facts('what’s my name?', 'Sam', now).text, /Sam/);
});

test('Hammy understands ordinary greetings and real questions', () => {
  const ask = (line) => converse(line, newProgress(), 'grumpy', 0);
  for (const line of [
    'hi there',
    'hello there!',
    'Hammy!',
    'hammy',
    'thank you so much!',
    'help me',
    'are you ai',
    'this is awesome!',
    'good, thanks',
  ])
    assert.ok(ask(line).known, line);
  assert.ok(!ask('flibber gibbet').known);
  // Without an answer it also needs somewhere to go.
  for (const line of ['flibber gibbet', 'why', 'do you like react'])
    assert.ok(ask(line).lost, line);
  const { progress } = ask('do you like react');
  assert.ok(converse('no thanks', progress, 'calm', 0).lost);
  assert.ok(!ask('hi there').lost);
  assert.match(assurance('do you use cookies?').text, /no analytics/);
  assert.equal(assurance('what is rain?'), null);
});

test('questions about AI separate how the site was made from what it runs', () => {
  for (const line of [
    'did you use ai to build this?',
    'was this made with AI?',
    'did AI write this code?',
    'is this site AI generated?',
    'how much of this is AI?',
    'was this vibe coded?',
    'did you use ChatGPT?',
    'Has Essa made any of this with AI?',
    'did Essa write this code himself?',
  ]) {
    assert.equal(intent(line), null, line);
    for (const reply of [say(line), assurance(line)])
      assert.match(reply.text, /made with AI tools.*runs no AI/, line);
  }
  for (const line of [
    'are you an AI?',
    'are you a chatbot made with AI?',
    'how much of my data goes to an AI?',
    'did you use my data for AI?',
    'do you use my messages to help train AI',
    'are your answers generated by AI?',
    'do you use AI?',
    'is there an AI in this terminal?',
  ])
    assert.match(say(line).text, /no AI service/, line);
});

test('echo refuses to chain commands but prints quoted operators', () => {
  for (const line of [
    'echo hi; ls',
    'echo hi&&ls',
    'echo a || b',
    'echo R & D',
    'echo AT&T',
  ])
    assert.match(echo(line, {}).output, /aren’t available/, line);
  assert.equal(echo('echo "a; b && c"', {}).output, 'a; b && c');
  assert.equal(echo('echo "AT&T"', {}).output, 'AT&T');
});

test('work questions about me get a straight answer in both modes', () => {
  for (const line of [
    'whats your salary expectation',
    'expected salary',
    'notice period',
    'do you need visa sponsorship',
    'are you open to remote',
    'where did you study',
    'education',
    'tell me about your education',
    'do you have references',
    'references',
    'who can vouch for you',
    'qualifications',
    'are you certified',
    'home address',
  ])
    for (const companion of [false, true])
      assert.match(
        unpublished(line, companion)?.text ?? '',
        /isn’t published/,
        line,
      );
  // With the companion open these ask about Hammy.
  for (const line of ['how old are you', 'where do you live'])
    assert.equal(unpublished(line, true), null, line);
});

test('only lines shaped like commands count as a miss beside Hammy', () => {
  for (const line of [
    'xyzzy',
    'gti status',
    'foo --bar -v now',
    'contact | cat',
    'blorp ~/x y z',
  ])
    assert.ok(readsAsCommand(line), line);
  for (const line of [
    'miss you',
    'introduce yourself',
    'what a lovely day',
    'is it cold?',
    '🙂',
  ])
    assert.ok(!readsAsCommand(line), line);
});

test('habits from other shells get their own replies and change nothing', () => {
  const replies = ['sudo ls', 'vim', 'rm resume', 'git log', 'npm test'].map(
    (line) => habit(line).output,
  );
  assert.equal(new Set(replies).size, replies.length);
  for (const reply of [...replies, manual('essa', 'Engineer').output])
    assert.doesNotMatch(
      reply,
      /\b(deleted|removed|installed|created|saved|updated|sent)\b/i,
    );
});

test('only a question about time or openness gets the availability reply', () => {
  for (const line of [
    'hire',
    'Are you open   to work?',
    'Is Essa available for hire?',
    'When could you start?',
    'How soon can Essa join?',
    'What is your start date?',
  ]) {
    assert.equal(phrase(line)?.command, 'contact', line);
    assert.ok(asksAvailability(line), line);
  }
  for (const line of [
    'contact',
    'Can I email Essa to start a chat?',
    'How do I contact Essa to begin?',
    'Can we set up a call and join from a browser?',
  ]) {
    assert.equal(phrase(line)?.command, 'contact', line);
    assert.ok(!asksAvailability(line), line);
  }
});

test('remote work and time zones lead to an email about the schedule', () => {
  for (const line of [
    'Can you work remotely?',
    'What timezone are you in?',
    'Does Essa work remotely?',
    'do you work in other time zones',
    'are you remote?',
    'can you work remotely from Europe?',
    'can you overlap with US time zones?',
    'what is your time zone?',
    'do you do remote work',
    'remote work',
    'time zone',
  ]) {
    assert.equal(phrase(line)?.command, 'contact', line);
    assert.ok(asksSchedule(line), line);
    assert.ok(!asksAvailability(line), line);
  }
  // Pay, permits, the past, the clock and this site are other questions.
  for (const line of [
    'what is your remote salary?',
    'are you authorized to work remotely in the UK?',
    'have you worked remotely?',
    'which time zone is the clock in?',
    'does your site use my time zone?',
    'I lost the remote',
    'how do you handle time zones in JavaScript?',
    'how much do you charge for remote work',
    'what is your notice period for remote roles',
    'do you have references from remote jobs',
    'do you have a degree, and can you work remotely?',
    'what was your last remote job',
    'are you willing to relocate or work remotely?',
    'what timezone does your clock use',
    'can you control my tv remote',
    'are you even remotely human?',
  ]) {
    assert.ok(!asksSchedule(line), line);
    assert.notEqual(phrase(line)?.command, 'contact', line);
  }
});
