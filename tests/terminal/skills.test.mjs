import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import { changesSubject, startGame } from '../../apps/web/src/terminal/chat.ts';
import { intent } from '../../apps/web/src/terminal/dialogue.ts';
import { phrase } from '../../apps/web/src/terminal/request.ts';
import { aboutSkills } from '../../apps/web/src/terminal/skills.ts';

const home = new URL('../../content/', import.meta.url);
const { intro, Skills } = parsePortfolio(
  readFileSync(new URL('portfolio.md', home), 'utf8'),
  (name) => readFileSync(new URL(name, home)),
);
const tools = Skills.flatMap(({ skills }) => skills);
const ask = (line, hammy = false) => aboutSkills(line, Skills, hammy);

const answers = [
  ['What are Essa’s skills?', /Mainly React and TypeScript/],
  ['what tech do you use', /Mainly React and TypeScript/],
  ['are you a full stack developer', /Mainly React and TypeScript/],
  ['Does Essa know React?', /main tool/],
  ['Do you use Three.js?', /Three\.js.*3D office/],
  ['Do you know ThreeJS?', /Three\.js.*3D office/],
  ['What is your experience with three js?', /Three\.js.*3D office/],
  ['Do you use Three.js and React?', /Three\.js and React/],
  ['any experience with react?', /main tool/],
  ['What about TypeScript and Next.js?', /moved to both later/],
  ['Can Essa do back-end work?', /in PHP/],
  ['How does Essa test?', /Playwright for browser tests/],
  ['what about testing', /Playwright for browser tests/],
  ['Has Essa used AWS?', /releases to AWS/],
  ['What about monitoring?', /Datadog and Axiom/],
  ['Does Essa know LaunchDarkly?', /for feature flags/],
  ['has essa used launch darkly', /for feature flags/],
  ['Has Essa used feature flags?', /for feature flags/],
  ['what about feature flagging', /for feature flags/],
  ['Does Essa work with AI?', /subject lines/],
  ['has essa built any AI products?', /subject lines/],
  ['does essa know redux', /list has Redux Toolkit, under Frameworks/],
  ['are you good with css', /list has CSS, under Styles/],
  ['docker and kubernetes experience', /has Docker, but not Kubernetes/],
  ['does essa know react and vue', /has React, but not Vue/],
  ['Does Essa know Python?', /Python isn’t on Essa’s list/],
  ['do you know go', /Go isn’t on Essa’s list/],
  ['does essa know c++', /C\+\+ isn’t on/],
  ['does essa know vue.js', /Vue isn’t on/],
  ['Where has Essa worked?', /doesn’t name companies/],
  ['who do you work for', /doesn’t name companies/],
  ['where are you based', /in the Philippines/],
  ['react', /main tool/],
  ['Do you use GitHub Actions?', /has GitHub Actions, under Cloud/],
  ['Have you used GitHub Actions?', /has GitHub Actions, under Cloud/],
  ['how do you handle time zones in JavaScript?', /list has JavaScript/],
  ['GitHub Actions', /has GitHub Actions, under Cloud/],
  ['Do you use GitHub Actions and CircleCI?', /GitHub Actions and CircleCI/],
  ['Next.js', /moved to both later/],
  ['aws', /releases to AWS/],
  ['graphql', /GraphQL isn’t on/],
  ['Are you full stack?', /Mainly React and TypeScript, with PHP/],
  ['How do you use AI at work?', /subject lines/],
  ['Tell me about a hard problem you solved', /100 or more items/],
  ['carts', /100 or more items/],
  ['tell me about performance work', /100 or more items/],
  ['Tell me about the banking app', /shared tables and menus/i],
  ['tell me about the online store', /back office/],
  ['the banking app', /shared tables and menus/i],
  ['the online store', /back office/],
  ['your online shop', /back office/],
  ['the email marketing platform', /PHP endpoints/],
  ['the hard problem', /100 or more items/],
  ['Ask about the online store', /back office/],
  ['Hear about a hard problem', /100 or more items/],
  ['ask about React', /main tool/],
  ['tell me about the email marketing platform', /PHP endpoints/],
  ['what have you built at work?', /corporate banking app, an online store/],
  ['What is Essa best at?', /Mainly React and TypeScript/],
  ['Why should I hire you?', /React.*TypeScript.*PHP.*email or LinkedIn/],
  ['is essa based in Canada?', /in the Philippines/],
];

test('questions about a skill get an answer instead of the whole list', () => {
  for (const [line, expected] of answers) {
    assert.match(ask(line)?.text ?? '', expected, line);
    assert.equal(phrase(line, Skills), null, line);
    const hammy = ask(line, true);
    assert.notEqual(hammy.text, ask(line).text, line);
    assert.ok(hammy.mood && hammy.next.length === 2, line);
  }
});

test('skills on its own prints the list, and other subjects stay theirs', () => {
  for (const [line, command] of [
    ['skills', 'skills'],
    ['show me your skills', 'skills'],
    ['your skils', 'skills'],
    ['can i see your skills', 'skills'],
    ['how many years do you have with React?', 'experience'],
    ['is essa available to work with react', 'contact'],
    ['do you have a CV with your React experience?', 'resume'],
    ['what have you built', 'projects'],
    ['what did you build?', 'projects'],
    ['are you hiring?', 'contact'],
    ['Where can I find your GitHub?', 'github'],
    ['github', 'github'],
    ['where are your GitHub Actions workflows?', 'github'],
    ['can I see your GitHub and GitHub Actions?', 'github'],
  ])
    assert.equal(phrase(line, Skills)?.command, command, line);
  for (const line of [
    'do you use ai?',
    'did you use Claude to build this?',
    'did you use ChatGPT?',
    'do you test this site?',
    'how do you test?',
    'is this built with react?',
    'what tools do you use here?',
    'what about privacy?',
    'what about files?',
    'do you know any jokes?',
    'do you like react',
    'can you go back',
    'can you use dark mode',
    'have you done this before',
    'this was a great experience',
    'does essa know react | cat',
    'how is the performance of this site?',
    'are you proud of me?',
    'I have a hard problem',
    'the bank called',
    'the app store',
    'ask about the weather',
  ])
    assert.equal(ask(line), null, line);
});

test('only a yes or no question is answered with yes', () => {
  for (const hammy of [false, true]) {
    for (const line of ['Does Essa work with AI?', 'Does Essa know PHP?'])
      assert.match(ask(line, hammy).text, /^Yes\b|, yes\./, line);
    for (const line of ['How do you use AI at work?', 'how does essa use AWS'])
      assert.doesNotMatch(ask(line, hammy).text, /^Yes\b/, line);
  }
});

test('an answer never claims a tool that is not published', () => {
  for (const tool of tools) {
    const { text } = ask(`Does Essa know ${tool}?`);
    assert.ok(text.includes(tool), `${tool}: ${text}`);
    assert.doesNotMatch(text, /isn’t|but not/, tool);
  }
  const texts = answers.flatMap(([line]) => [
    ask(line).text,
    ask(line, true).text,
  ]);
  // Every product name in the written answers is on the published list.
  for (const name of new Set(
    texts
      .filter((text) => !/isn’t|Not on|but not|, no\./.test(text))
      .join(' ')
      .match(
        /\b(React Testing Library|Elastic Beanstalk|Claude Code|Three\.js|Next\.js|[A-Z]\w*(DB|Script|Unit)|Playwright|Vitest|Jest|Datadog|Axiom|LaunchDarkly|Codex|EC2|AWS|PHP)\b/g,
      ),
  ))
    assert.ok(tools.includes(name), name);
  assert.match(intro, /the Philippines/);
});

test('every suggestion leads somewhere', () => {
  for (const [line] of answers)
    for (const { run } of ask(line).next)
      assert.ok(ask(run) ?? intent(run) ?? /^\w+$/.test(run), run);
  // Asking about a skill leaves a game, as any other question does.
  const { game } = startGame('riddle', 0, () => 0);
  assert.ok(changesSubject(game, 'Does Essa know React?'));
});
