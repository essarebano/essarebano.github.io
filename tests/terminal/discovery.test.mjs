import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  intent,
  timeMood,
  converse,
  greeting,
  validProgress,
  newProgress,
} from '../../apps/web/src/terminal/dialogue.ts';
import { typing } from '../../apps/web/src/terminal/typing.ts';
import { scoreReply, render } from '../../apps/web/src/terminal/voice.ts';

test('only explicit phrases map to trusted commands', () => {
  assert.equal(intent('Show me your projects!'), 'ls /portfolio/Projects');
  assert.equal(
    intent('Read the postcard'),
    'cat /portfolio/Projects/.postcard',
  );
  assert.equal(intent('Read the postcard | cat ~/private'), null);
  assert.equal(intent('ls -a Projects'), null);
});

test('rejects invalid local progress, prototype keys and unearned letters', () => {
  const p = newProgress();
  assert.ok(validProgress(p));
  for (const bad of [
    null,
    {},
    { ...p, count: -1 },
    { ...p, hint: 99 },
    { ...p, count: 1.1 },
    { ...p, visited: ['<script>'] },
    { ...p, pending: 'constructor' },
    { ...p, reply: true },
    { ...p, last: -1 },
  ])
    assert.equal(validProgress(bad), false);
});

test('adaptive dialogue has bounded clues and resumable offers', () => {
  const p = newProgress();
  const ask = (q, state = p) => converse(q, state, 'grumpy', 0);
  assert.match(ask('How do clouds float?').text, /give me a clue/);
  assert.match(ask('How do clouds float?', { ...p, count: 7 }).text, /stumped/);
  const offered = ask('Can I change the voice?').progress;
  assert.equal(offered.pending, 'voice');
  assert.match(ask('yes', offered).text, /four short squeaks/);
  assert.equal(ask('no', offered).progress.pending, null);
  assert.doesNotMatch(ask('Another hint?').text, /\.reply/);
  let state = { ...p, count: 7, hint: 1 };
  for (const clue of [
    /wrote back/,
    /dot/,
    /ls -a/,
    /cat .*\.reply/,
    /cat .*\.reply/,
  ]) {
    const response = ask('Another hint?', state);
    state = response.progress;
    assert.match(response.text, clue);
    assert.ok(validProgress(state));
  }
  assert.deepEqual(p, newProgress());
});

test('small talk answers in character and unknown questions vary', () => {
  const ask = (q, turn = 0) => converse(q, newProgress(), 'grumpy', turn);
  for (const [line, mood, reply] of [
    ['What is your name?', 'energetic', /Hammy/],
    ['Tell me a joke', 'delighted', /./],
    ['I am sad today', 'cozy', /sorry/],
    ['I’m so tired', 'sleepy', /rest/],
    ['good night', 'cozy', /Bye/],
  ]) {
    const { text, mood: feeling } = ask(line);
    assert.match(text, reply);
    assert.equal(feeling, mood, line);
    assert.doesNotMatch(text, /give me a (clue|hint)/);
  }
  assert.equal(new Set([0, 1, 2].map((t) => ask('zxcv?', t).text)).size, 3);
  assert.equal(intent('What does Essa do at work?'), 'whoami');
});

test('silent replies keep every letter and pause after punctuation', () => {
  const letters = typing('Hi! 🇵🇭', 'grumpy');
  assert.deepEqual(
    letters.map((l) => l.g),
    ['H', 'i', '!', ' ', '🇵🇭'],
  );
  const gaps = letters.slice(1).map((l, i) => l.when - letters[i].when);
  assert.ok(gaps[2] > gaps[0] * 4);
});

test('return greetings preserve friendship, open offers and the local clock', () => {
  assert.deepEqual([0, 5, 6, 11, 12, 21, 22].map(timeMood), [
    'sleepy',
    'sleepy',
    'energetic',
    'energetic',
    'grumpy',
    'grumpy',
    'sleepy',
  ]);
  const p = { ...newProgress(), count: 7, pending: 'files' };
  const now = new Date(2026, 0, 1, 14);
  const greetings = [0, 8, 72, 336, 1440].map(
    (h) => greeting({ ...p, last: now.getTime() - h * 3600000 }, now).text,
  );
  assert.equal(new Set(greetings).size, 5);
  assert.ok(greetings.every((line) => line.includes('files')));
  assert.equal(p.count, 7);
});

test('the voice preserves all four squeaks, timing, breaks and deterministic variations', () => {
  for (const [id, line] of ['Got it.', 'Aww…', 'Wow!', 'Really?'].entries()) {
    const first = scoreReply(line, 'grumpy', 3, 0, 0);
    assert.equal(first.beats.at(-1).id, id);
    assert.deepEqual(first, scoreReply(line, 'grumpy', 3, 0, 0));
    assert.notDeepEqual(first, scoreReply(line, 'grumpy', 3, 1, 0));
  }
  for (const mood of [
    'grumpy',
    'energetic',
    'sleepy',
    'delighted',
    'curious',
    'cozy',
  ]) {
    for (const count of [0, 3, 7])
      for (let take = 0; take < 12; take++) {
        const text = 'Welcome back! You found it. What was inside? 🇵🇭';
        const score = scoreReply(text, mood, count, take, 1);
        assert.equal(score.delivery, 'clear');
        assert.equal(score.letters.map((l) => l.g).join(''), text);
        assert.equal(score.letters.at(-1).g, '🇵🇭');
        let end = 0;
        for (const beat of score.beats) {
          assert(beat.at >= end - 1e-9);
          end = beat.at + beat.duration;
          assert(end < score.duration);
        }
      }
    assert(
      render(scoreReply('Really?', mood, 7, 0, 0)).every(
        (a) => Number.isFinite(a) && Math.abs(a) < 0.9,
      ),
    );
  }
  const cue = scoreReply('', 'curious', 7, 1, 0, true);
  assert.deepEqual(
    cue.beats.map((b) => b.id),
    [3],
  );
  assert(render(cue).every((a) => Math.abs(a) < 0.5));
  assert.equal(scoreReply('Hi', 'sleepy', 3, 0, 0).pre.kind, 'chatter');
});

test('recruiters reach an answer however they type the question', () => {
  for (const [command, lines] of Object.entries({
    contact: [
      'hire',
      'we are hiring',
      'can we set up a call',
      'when can you start',
      'linked in',
      'whats your emial',
      'i have a job for you',
      'are you interested in a role',
      'when could you start',
      'how soon would you be able to start',
      'what is your start date',
      'are you on the job market',
      'touch base about a role',
      'ping me about a role',
      'python developer role',
      'phone',
      'do you have a phone number',
      'what is your number',
      'links',
      'socials',
      'let’s talk',
      'let’s connect',
      'call me asap',
      'call me monday',
      'are you looking for a new job?',
      'what kind of role are you looking for?',
      'open to contract work?',
      'is he available?',
    ],
    resume: [
      'résumé',
      'resumé',
      'can i see your resumee',
      'got a resume i can look at',
      'Can I see your CV & projects?',
    ],
    whoami: [
      'about me',
      'tell me about yourself',
      'what do you do',
      'what is your role',
      'profile',
      'show me your profile',
      'your bio',
      'about page',
      'whats your job title',
      'who is he?',
      'what does she do?',
    ],
    experience: [
      'how long have you been coding',
      'your expirience',
      'past jobs',
      'how many years of exp do you have',
      'are you a senior developer',
      'who do you work for',
      'who does essa work for',
      'where are you working now?',
      'where do you currently work',
      'are you employed',
      'how senior are you',
      'how experienced are you',
      'what level are you',
      'seniority',
      'work',
      'experience please',
      'how much experience does essa have with react?',
      'how many years has essa used typescript',
      'how many years do you have with React?',
      'where does he work?',
      'how long have you been a developer?',
    ],
    skills: [
      'what tech do you use',
      'what languages do you know',
      'what frameworks do you use',
      'are you good with css',
      'your skils',
      'which frameworks do you know?',
      'has essa used React?',
      'have you worked with docker?',
      'does he know react',
    ],
    projects: [
      'portfolio',
      'side projects',
      'your protfolio',
      'any examples of your work',
      'projects please',
      'can i see the projects please',
      'what projects have you done',
      'has essa built any AI products?',
      'what are you working on',
    ],
    github: ['code samples', 'can i see your code'],
  }))
    for (const line of lines) assert.equal(intent(line), command, line);
});

test('broad phrases do not swallow other shells’ commands or remarks', () => {
  for (const line of [
    'rm resume',
    'npm run resume',
    'find . -name cv',
    'grep cv README.txt',
    'sudo hire me',
    'code .',
    'my code is broken',
    'what a nice website',
    'what languages do you speak',
    'do you use cookies?',
    'how do i read a file',
    'call me sam',
    'i have to work',
    'resme',
    'conatct',
    'what is your number one tip',
    'what’s your number 1 project',
    'is your number 7',
    'guess your number',
    'touch notes.txt',
    'touch base.txt',
    'touch cv',
    'ping example.com',
    'touch typing is fun',
    'i want a job',
    'does this work on my phone',
    'let’s talk about the weather',
    'skills & projects',
    'what does ls && cat do?',
    'how much do you weigh?',
    'has this used react?',
    'have you used TypeScript for this site?',
    'which framework do you use here?',
    'which tools do you use to track me?',
    'how many years have you been alive?',
    'have you made any of this yourself?',
    'have you made a mistake?',
    'have you made any friends?',
  ])
    assert.equal(intent(line), null, line);
});
