import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parsePortfolio } from '../../apps/web/build/content';
import { topics } from '../../apps/web/src/terminal/dialogue';
import { outputMeter } from './output-meter';

// The taskbar entry of the active app minimizes it too, under the same name.
const minimizeButton = (page: Page, name: string) =>
  page.locator('.desk-title').getByRole('button', { name: 'Minimize ' + name });

const key = 'portfolio.terminal.discovery.v1';
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const input = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });
const last = (page: Page) => page.getByRole('log').locator('.output').last();
async function run(page: Page, text: string) {
  await input(page).fill(text);
  await input(page).press('Enter');
}
async function open(page: Page) {
  await page.goto('/desktop.html');
  await button(page, 'Terminal').click();
  await expect(input(page)).toBeVisible();
}
async function discover(page: Page) {
  await button(page, 'Browse projects').click();
  await button(page, 'Show hidden files').click();
  await expect(button(page, 'Open Hammy')).toHaveCount(0);
  await button(page, 'Read .postcard').click();
  await button(page, 'Open Hammy').click();
}
// Most checks count sounds from a silent start.
async function silence(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.terminal.voice.v1', 'off'),
  );
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    // Count actual Web Audio operations without replacing synthesis or playback.
    let workers = 0;
    window.Worker = class extends Worker {
      constructor(...args: ConstructorParameters<typeof Worker>) {
        super(...args);
        if (String(args[0]).includes('voice.worker'))
          document.documentElement.dataset.voiceWorkers = String(++workers);
      }
    };
    let starts = 0,
      stops = 0,
      contexts = 0;
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        document.documentElement.dataset.contexts = String(++contexts);
      }
    };
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      document.documentElement.dataset.starts = String(++starts);
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      document.documentElement.dataset.stops = String(++stops);
      stop.apply(this, args);
    };
  });
});

test('opens silently inside Portfolio OS and keeps discovery, activation and sound separate', async ({
  page,
}) => {
  await silence(page);
  await open(page);
  const html = page.locator('html');
  await expect(page.locator('body')).not.toContainText(
    /Hammy|squeak|friendship/,
  );
  await run(page, 'What is this built with?');
  await expect(last(page)).toContainText('React');
  await run(page, 'Who is Essa?');
  await expect(last(page)).toContainText('Essa Rebano');
  await run(page, 'answer');
  await expect(last(page)).toContainText('Command not found');
  await run(page, 'cat /portfolio/Projects/.reply');
  await expect(last(page)).toContainText('Couldn’t find');
  await expect(button(page, 'Open Hammy')).toHaveCount(0);
  await discover(page);
  await run(page, 'Can I change your voice?');
  await expect(button(page, 'Yes, please')).toBeVisible();
  await run(page, 'help');
  await expect(button(page, 'Yes, please')).toHaveCount(0);
  await expect(html).not.toHaveAttribute('data-contexts', /./);
  await expect
    .poll(() =>
      page.evaluate(() =>
        localStorage.getItem('portfolio.terminal.history.v1'),
      ),
    )
    .not.toContain('voice');
  // Turning sound on answers with a squeak.
  await button(page, 'Turn sound on').click();
  await expect(html).toHaveAttribute('data-starts', '1');
  await run(page, 'How are you feeling?');
  await expect(html).toHaveAttribute('data-starts', '2');
  const stops = Number((await html.getAttribute('data-stops')) ?? 0);
  await input(page).fill('draft');
  await expect(html).toHaveAttribute('data-stops', String(stops + 1));
  await expect(input(page)).toHaveValue('draft');
  await button(page, 'Close Hammy').click();
  await run(page, 'hello');
  await expect(last(page)).toContainText('explore projects');
  await open(page);
  await expect(button(page, 'Open Hammy')).toBeVisible();
  await expect(html).not.toHaveAttribute('data-contexts', /./);
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, 'Forget discovery').click();
  await expect(button(page, 'Open Hammy')).toHaveCount(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
});

test('case-sensitive navigation, protected unlock and persistent friendship', async ({
  page,
}) => {
  await silence(page);
  await page.goto('/terminal.html');
  await run(page, 'cd Projects');
  await run(page, 'pwd');
  await expect(last(page)).toHaveText('/portfolio/Projects');
  await run(page, 'ls');
  await expect(last(page)).toHaveText('PortfolioOS.txt');
  await run(page, 'ls -a');
  await expect(last(page)).toContainText('.postcard');
  await run(page, 'cat .Postcard');
  await expect(last(page)).toContainText('Couldn’t find');
  await expect(button(page, 'Open Hammy')).toHaveCount(0);
  await run(page, 'cat .postcard');
  await button(page, 'Open Hammy').click();
  for (const question of [
    'How are you?',
    'How are you?',
    'What is this built with?',
    'Who is Essa?',
  ])
    await run(page, question);
  await expect(page.getByText('Familiar · 3/7')).toBeVisible();
  await run(page, 'cat .postcard');
  await expect(last(page)).toContainText('Stay curious');
  await run(page, 'ls -a');
  await expect(last(page)).not.toContainText('.reply');
  for (const question of [
    'What can you do?',
    'Who are you?',
    'How do I read a file?',
    'What is rain?',
  ])
    await run(page, question);
  await button(page, 'Pet Hammy').click();
  await expect(last(page)).toContainText('right behind my ears');
  await expect(page.locator('.hamster')).toHaveAttribute('data-mood', 'cozy');
  await button(page, 'Revisit Projects').click();
  await button(page, 'What’s wrong?').click();
  await expect(last(page)).toContainText('wrote back');
  await page.reload();
  await button(page, 'Open Hammy').click();
  await button(page, 'Another hint?').click();
  await expect(last(page)).toContainText('dot');
  await button(page, 'Reveal files').click();
  await button(page, 'Read .reply').click();
  await expect(last(page)).toContainText('two lights');
  await expect(page.locator('html')).not.toHaveAttribute('data-contexts', /./);
});

async function holdNextRead(page: Page) {
  await page.evaluate(() => {
    const original = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      IDBFactory.prototype.open = original;
      const request = original.apply(this, args);
      request.addEventListener(
        'success',
        (event) => {
          event.stopImmediatePropagation();
          document.documentElement.dataset.held = 'yes';
          window.addEventListener(
            'resume-read',
            () => request.onsuccess?.call(request, event),
            { once: true },
          );
        },
        { once: true },
      );
      return request;
    };
  });
}

test('forgetting in another tab invalidates pending discoveries', async ({
  page,
  context,
}) => {
  await open(page);
  await run(page, 'cat /portfolio/Projects/.postcard');
  const companion = button(page, 'Open Hammy');
  await expect(companion).toBeVisible();
  await holdNextRead(page);
  await run(page, 'cat /portfolio/Projects/.postcard');
  await expect(page.locator('html')).toHaveAttribute('data-held', 'yes');
  const other = await context.newPage();
  await other.goto('/terminal.html');
  other.once('dialog', (dialog) => dialog.accept());
  await button(other, 'Forget discovery').click();
  await expect(companion).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('resume-read')));
  await expect(last(page)).toContainText('blinking cursor');
  await expect(companion).toHaveCount(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
});

test('muting, minimizing and delayed listings cannot leave audio behind', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.addInitScript(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          count: 7,
          last: 1,
          pending: null,
          hint: 0,
          reply: false,
          visited: [],
        }),
      ),
    key,
  );
  await open(page);
  // The greeting is voiced from the opening tap.
  await button(page, 'Open Hammy').click();
  await expect(button(page, 'Mute Hammy')).toBeVisible();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-starts', '1');
  await minimizeButton(page, 'Terminal').click();
  await expect(html).toHaveAttribute('data-stops', '1');
  await button(page, 'Terminal').click();
  await holdNextRead(page);
  await run(page, 'ls /portfolio/Projects');
  await expect(html).toHaveAttribute('data-held', 'yes');
  await minimizeButton(page, 'Terminal').click();
  await page.evaluate(() => window.dispatchEvent(new Event('resume-read')));
  await expect(
    page.getByRole('log', { includeHidden: true }).locator('.output').last(),
  ).toContainText('PortfolioOS.txt');
  await button(page, 'Terminal').click();
  await expect(page.getByText('Squeak? A clue in Projects.')).toBeVisible();
  await expect(html).toHaveAttribute('data-voice-workers', '1');
  await button(page, 'Mute Hammy').click();
  await expect(html).toHaveAttribute('data-starts', '1');
});

test('reports unavailable progress storage and failed deletion', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.removeItem = () => {
      throw new DOMException('blocked');
    };
  });
  await open(page);
  await discover(page);
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, 'Forget discovery').click();
  await expect(page.getByText(/Saved progress may return/)).toBeVisible();
});

test('keeps the prompt in reach after long replies on a narrow phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await button(page, 'Show tech stack').click();
  await discover(page);
  await run(page, 'Can you help with my files?');
  await expect(button(page, 'Yes, please')).toBeInViewport();
  await expect(input(page)).toBeInViewport({ ratio: 1 });
});

test('voiced replies can be skipped without submitting an empty command', async ({
  page,
}) => {
  await silence(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await discover(page);
  async function skipStackReply() {
    const show = button(page, 'Show full reply');
    await expect(show).toBeVisible();
    await input(page).press('Escape');
    await expect(show).toHaveCount(0);
    // While typing, the full text is only available to screen readers.
    const reply = last(page).locator('.from-companion');
    await expect(reply.locator('.sr-only')).toHaveCount(0);
    await expect(reply).toContainText(topics.stack);
  }

  // Silent replies also appear letter by letter and can be skipped.
  await run(page, 'What is this built with?');
  await skipStackReply();
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-contexts', /./);
  await button(page, 'Turn sound on').click();
  await expect(html).toHaveAttribute('data-starts', '1');
  await run(page, 'What is this built with?');
  await expect(html).toHaveAttribute('data-starts', '2');
  await skipStackReply();
});

test('Hammy is heard again after the device sleeps', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = AudioContext;
    window.AudioContext = class extends Original {
      asleep = false;
      constructor() {
        super();
        Object.assign(window, {
          sleep: async () => {
            const hide = (hidden: boolean) => {
              Object.defineProperty(document, 'hidden', {
                configurable: true,
                value: hidden,
              });
              document.dispatchEvent(new Event('visibilitychange'));
            };
            hide(true);
            this.asleep = true;
            await super.suspend();
            hide(false);
          },
        });
      }
      // WebKit can call a context running although it stays silent.
      get state(): AudioContextState {
        return this.asleep ? 'running' : super.state;
      }
      resume() {
        return this.asleep ? Promise.resolve() : super.resume();
      }
    };
  });
  await open(page);
  const peak = await outputMeter(page);
  await discover(page);
  await expect.poll(peak).toBeGreaterThan(0.001);
  await page.evaluate(() =>
    (window as unknown as { sleep(): Promise<void> }).sleep(),
  );
  await expect.poll(peak).toBeLessThan(0.0001);
  await run(page, 'Tell me a joke');
  await expect.poll(peak).toBeGreaterThan(0.001);
});

test('a stalled audio device restores the full reply and permits another attempt', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  const restore = await page.evaluateHandle(() => {
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = () => new Promise<void>(() => {});
    return () => {
      AudioContext.prototype.resume = resume;
    };
  });
  await discover(page);
  await expect(page.getByText(/Sound is unavailable/)).toBeVisible();
  await expect(button(page, 'Turn sound on')).toBeVisible();
  await expect(last(page)).toContainText('You found my postcard!');
  await expect(button(page, 'Show full reply')).toHaveCount(0);
  await restore.evaluate((reset) => reset());
  const peak = await outputMeter(page);
  await button(page, 'Turn sound on').click();
  await expect(page.getByText(/Sound is unavailable/)).toHaveCount(0);
  await expect.poll(peak).toBeGreaterThan(0.001);
});

test('opening Hammy is audible, survives silent mode and remembers a mute', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Safari exposes the audio route that decides whether silent mode applies.
    Object.defineProperty(navigator, 'audioSession', {
      value: { type: 'auto' },
    });
  });
  const session = () =>
    page.evaluate(
      () =>
        (navigator as unknown as { audioSession: { type: string } })
          .audioSession.type,
    );
  await open(page);
  const peak = await outputMeter(page);
  await run(page, 'hello');
  expect(await session()).toBe('auto');
  await discover(page);
  await expect.poll(peak).toBeGreaterThan(0.001);
  expect(await session()).toBe('playback');
  await button(page, 'Mute Hammy').click();
  expect(await session()).toBe('auto');
  await open(page);
  // Calling Hammy by name works once the postcard has been found.
  await run(page, 'hammy');
  await expect(last(page)).toContainText('Hello again');
  await expect(button(page, 'Turn sound on')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-contexts', /./);
  await run(page, 'Tell me a joke');
  await expect(last(page)).toContainText('delighted');
});

test('Hammy answers to his name, keeps the visitor’s and never leaves a dead end', async ({
  page,
}) => {
  await silence(page);
  await open(page);
  await discover(page);
  await run(page, 'Hammy!');
  await expect(last(page)).toContainText('listening');
  await run(page, 'call me Sam');
  await run(page, 'what’s my name?');
  await expect(last(page)).toContainText('Sam');
  await run(page, 'do you use cookies?');
  await expect(last(page)).toContainText('no analytics');
  await run(page, 'flibber gibbet');
  await expect(button(page, 'See the projects')).toBeVisible();
  await expect(button(page, 'See all commands')).toBeVisible();
  await run(page, 'give me a riddle');
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, 'Forget discovery').click();
  await run(page, 'how is this tested?');
  await expect(last(page)).toContainText('unit tests');
});

test('Hammy plays rock paper scissors in his own drawing', async ({ page }) => {
  await silence(page);
  await page.addInitScript(() => (Math.random = () => 0));
  await open(page);
  await discover(page);
  await button(page, 'Close Hammy').click();
  await run(page, 'play');
  await button(page, 'Play with Hammy').click();
  await expect(last(page)).toContainText('Hello again');
  await button(page, 'Rock paper scissors').click();
  const panel = page.getByRole('region', { name: 'Terminal companion' });
  await expect(panel.locator('.hands')).toBeVisible();
  await button(page, 'Paper').click();
  await expect(last(page)).toContainText(
    'scissors! I picked rock. Your point.',
  );
  // One Hammy plays, so the transcript holds words only.
  await expect(last(page).locator('.hands')).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button(page, 'Scissors').click();
  // Neither the words nor the mood give the throw away early.
  await expect(last(page).locator('strong')).toHaveText(/^Hammy\s*$/);
  await expect(last(page).locator('strong')).toContainText('delighted');
  await expect(last(page)).toContainText('You 1, me 1.');
  await run(page, 'projects');
  await expect(panel.locator('.hands')).toHaveCount(0);
  await expect(panel.locator('.hamster')).toBeVisible();
});

test('Hammy has a moving face that follows the mood, the prompt and a pause', async ({
  page,
}) => {
  await silence(page);
  await open(page);
  await discover(page);
  const panel = page.getByRole('region', { name: 'Terminal companion' });
  const face = panel.locator('.hamster');
  await expect(face).toHaveAttribute('aria-hidden', 'true');
  // Reduced motion shows one telling moment of the mood.
  await expect(button(page, 'Pause Hammy')).toHaveCount(0);
  await run(page, 'I am sad today');
  await expect(face).toHaveAttribute('data-mood', 'cozy');
  const still = await face.innerHTML();
  await page.waitForTimeout(400);
  expect(await face.innerHTML()).toBe(still);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await run(page, 'tell me a joke');
  await expect(face).toHaveAttribute('data-mood', 'delighted');
  const moving = await face.innerHTML();
  await expect.poll(() => face.innerHTML()).not.toBe(moving);
  await button(page, 'Pause Hammy').click();
  const paused = await face.innerHTML();
  await page.waitForTimeout(400);
  expect(await face.innerHTML()).toBe(paused);
  await expect(input(page)).toBeInViewport({ ratio: 1 });
});

// Every answer is checked against the published file, so it cannot drift into
// a career fact that isn’t there.
const content = parsePortfolio(
  readFileSync('content/portfolio.md', 'utf8'),
  (name) => readFileSync('content/' + name),
);
const github = 'https://github.com/essarebano';
// A section is one sentence until its real entries are published.
const { CV, Experience, Skills, Projects, email } = content;
const availability = [
  'check my current availability? Send me an email with the role and your timeline, or message me on LinkedIn',
  'mailto:' + email,
] as const;
const schedule = [
  'Send me an email with your location and preferred hours so we can discuss the schedule.',
  'mailto:' + email,
] as const;
const contact = [
  'Send me an email or find my code on',
  'mailto:' + email,
] as const;
const cv = [typeof CV === 'string' ? CV : 'Download CV', '/resume/'] as const;
const about = [`${content.name} · ${content.Role}`, '/about/'] as const;
const experience = [
  typeof Experience === 'string' ? Experience : Experience[0].role,
  '/experience/',
] as const;
const skills = [
  typeof Skills === 'string' ? Skills : Skills[0].title,
  '/about/',
] as const;
/** Written answers have no link of their own. */
const said = (text: string) => [text, null] as const;
const project = [
  Projects[0].summary,
  `/projects/${Projects[0].slug}/`,
] as const;
const source = ['github.com/essarebano', github] as const;
const unpublished = ['That isn’t published here', '/about/'] as const;
const questions: [string, readonly [string, string | null]][] = [
  ['contact', contact],
  ['email', contact],
  ['hire', availability],
  ['how can i contact you', contact],
  ['whats your emial', contact],
  ['are you open to work', availability],
  ['Are you open   to work?', availability],
  ['we are hiring', availability],
  ['Are you available for hire?', availability],
  ['can we set up a call', contact],
  ['when can you start', availability],
  [
    'send me your linkedin',
    ['LinkedIn', 'https://www.linkedin.com/in/essarebano/'],
  ],
  ['i have a job for you', contact],
  ['when could you start', availability],
  ['touch base about a role', contact],
  ['phone', contact],
  ['links', contact],
  ['cv', cv],
  ['resume', cv],
  ['can i see your resumee', cv],
  ['got a resume i can look at', cv],
  ['about', about],
  ['about me', about],
  ['tell me about yourself', about],
  ['what do you do', about],
  ['profile', about],
  ['bio', about],
  ['whats your job title', about],
  ['work experience', experience],
  ['where have you worked', said('CV')],
  ['who do you work for', said('CV')],
  ['where are you working now?', experience],
  ['how senior are you', experience],
  ['your expirience', experience],
  ['how long have you been coding', experience],
  ['are you a senior developer', experience],
  ['skills', skills],
  ['your skills', skills],
  ['what are your skills', said('React and TypeScript')],
  ['do you know react', said('React is Essa’s main tool')],
  ['what tech do you use', said('React and TypeScript')],
  ['are you good with css', said('CSS')],
  ['do you know python', said('list')],
  ['what have you built', project],
  ['side projects', project],
  ['projects please', project],
  ['your protfolio', project],
  ['show me your projects', ['PortfolioOS.txt', '/projects/']],
  ['whats your github', source],
  ['can i see your code', source],
  ['where are you based', said('Philippines')],
  ['expected salary', unpublished],
  ['do you need visa sponsorship', unpublished],
  ['notice period', unpublished],
  ['education', unpublished],
  ['Can you work remotely?', schedule],
  ['What timezone are you in?', schedule],
  ['Do you use GitHub Actions?', said('GitHub Actions')],
  ['Where can I find your GitHub?', source],
  ['How do I exit?', said('close the Terminal window')],
  ['do you have references', unpublished],
];

async function openHammy(page: Page) {
  await run(page, 'cat /portfolio/Projects/.postcard');
  await button(page, 'Open Hammy').click();
}

for (const entry of ['standalone', 'desktop'])
  for (const hammy of ['closed', 'open'])
    test(`recruiter phrases get an answer with a working link, ${entry} with Hammy ${hammy}`, async ({
      page,
    }) => {
      test.slow();
      await silence(page);
      if (entry === 'desktop') await open(page);
      else await page.goto('/terminal.html');
      if (hammy === 'open') await openHammy(page);
      const terminal = page.locator('.terminal');
      for (const [question, [answer, href]] of questions) {
        await run(page, 'clear');
        await run(page, question);
        await expect(last(page), question).toContainText(answer);
        if (href)
          await expect(
            terminal.locator(`a[href="${href}"]`).first(),
            question,
          ).toBeVisible();
      }
      for (const href of new Set(questions.map(([, [, link]]) => link)))
        if (href?.startsWith('/'))
          expect((await page.request.get(href)).status(), href).toBe(200);
    });

const misses = [
  'xyzzy',
  'gti status',
  'hlep',
  'cat',
  'cat nothing.txt',
  'cd nowhere',
  'ls /portfolio/README.txt/x',
  'echo hi > note.txt',
  'man nothing',
  'theme sparkle',
  'art sparkle',
  'play chess',
  'help me please now ok | cat',
];

for (const hammy of ['closed', 'open'])
  test(`every miss offers two next steps, with Hammy ${hammy}`, async ({
    page,
  }) => {
    await silence(page);
    await page.goto('/terminal.html');
    if (hammy === 'open') await openHammy(page);
    const choices = page.locator(
      '.terminal > .terminal-choices button:visible',
    );
    for (const miss of misses) {
      await run(page, 'clear');
      await run(page, miss);
      await expect(last(page).locator('.error'), miss).toBeVisible();
      await expect
        .poll(async () => new Set(await choices.allTextContents()).size, {
          message: miss,
        })
        .toBeGreaterThanOrEqual(2);
    }
    for (const miss of [
      'what is your number one tip',
      'why',
      'do you like cheese',
    ]) {
      await run(page, 'clear');
      await run(page, miss);
      await expect(button(page, 'See all commands'), miss).toBeVisible();
      await expect(last(page), miss).not.toContainText(contact[0]);
    }
    if (hammy === 'open') {
      await run(page, 'do you like react');
      await button(page, 'No thanks').click();
      await expect(button(page, 'See all commands')).toBeVisible();
    }
    for (const typo of ['xyzzy', 'gti status', 'lss', 'cd..x', 'conatct']) {
      await run(page, typo);
      await expect(last(page)).toContainText(/^Command not found: /);
    }
    await run(page, 'xyzzy');
    await choices.filter({ hasText: 'See all commands' }).click();
    await expect(last(page)).toContainText('List available commands');
  });

test('exit closes Hammy, and its buttons say what they do', async ({
  page,
}) => {
  await silence(page);
  await page.goto('/terminal.html');
  await openHammy(page);
  const panel = page.getByRole('region', { name: 'Terminal companion' });
  await expect(button(page, 'Close Hammy')).toBeVisible();
  await button(page, 'Turn sound on').click();
  await expect(button(page, 'Mute Hammy')).toBeVisible();
  await run(page, 'exit');
  await expect(last(page)).toContainText('back at the prompt');
  await expect(panel.locator('.hamster')).toHaveCount(0);
  await expect(button(page, 'Open Hammy')).toBeVisible();
});

test('the live log reads each reply once, typed or thrown', async ({
  page,
}) => {
  await silence(page);
  await page.goto('/terminal.html');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const log = page.getByRole('log');
  // What a screen reader would be told: added or changed text it can reach.
  await log.evaluate((node) => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver((records) => {
      for (const record of records)
        for (const changed of record.type === 'characterData'
          ? [record.target]
          : record.addedNodes) {
          const element =
            changed instanceof Element ? changed : changed.parentElement;
          if (element?.closest('[aria-hidden="true"]')) continue;
          const copy = changed.cloneNode(true);
          if (copy instanceof Element)
            for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
              hidden.remove();
          heard.push(copy.textContent ?? '');
        }
    }).observe(node, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  const times = (text: string) =>
    page.evaluate(
      (part) =>
        (window as unknown as { heard: string[] }).heard.filter((line) =>
          line.includes(part),
        ).length,
      text,
    );

  await run(page, 'rock');
  await expect(last(page).locator('.sr-only')).toHaveCount(0);
  expect(await times('I picked')).toBe(1);

  await openHammy(page);
  await run(page, 'how are you?');
  const reply = last(page).locator('.from-companion > span').last();
  await expect(reply.locator('[aria-hidden]')).toHaveCount(0);
  const text = await reply.innerText();
  expect(await times(text)).toBe(1);
});

test('the drawings stop while the desktop window is minimized', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Phones have no minimize button.');
  await silence(page);
  await page.addInitScript(() => {
    // The gradient rests at a held hour. The city behind windows never does.
    localStorage.setItem('portfolio.wallpaper.view.v1', '"gradient"');
    localStorage.setItem(
      'portfolio.wallpaper.options.v1',
      JSON.stringify({
        time: 'morning',
        minutes: '5',
        weather: 'auto',
        event: 'random',
        streets: 'busy',
        christmas: 'season',
      }),
    );
    const request = window.requestAnimationFrame.bind(window);
    let frames = 0;
    window.requestAnimationFrame = (callback) => {
      document.documentElement.dataset.frames = String(++frames);
      return request(callback);
    };
  });
  await open(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openHammy(page);
  const frames = () => page.locator('html').getAttribute('data-frames');
  const before = await frames();
  await expect.poll(frames).not.toBe(before);
  await minimizeButton(page, 'Terminal').click();
  await page.waitForTimeout(500);
  const resting = await frames();
  await page.waitForTimeout(500);
  expect(await frames()).toBe(resting);
});

for (const [name, viewport] of Object.entries({
  portrait: { width: 390, height: 664 },
  landscape: { width: 844, height: 390 },
}))
  test(`a phone in ${name} keeps Hammy’s reply beside the prompt`, async ({
    page,
  }) => {
    await silence(page);
    await page.setViewportSize(viewport);
    await page.goto('/terminal.html');
    await run(page, 'cat /portfolio/Projects/.postcard');
    await button(page, 'Open Hammy').click();
    await run(page, 'how are you?');
    await expect(last(page).getByText('Hammy ·')).toBeInViewport();
    await expect(input(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.hamster')).toBeInViewport();
  });

test('clearing the screen by keyboard also ends a reply', async ({ page }) => {
  await silence(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await discover(page);
  const html = page.locator('html');
  await button(page, 'Turn sound on').click();
  await expect(html).toHaveAttribute('data-starts', '1');
  await run(page, 'What is this built with?');
  await expect(html).toHaveAttribute('data-starts', '2');
  // A reply that finishes by itself never stops its source.
  const stops = Number(await html.getAttribute('data-stops'));
  await input(page).press('Control+l');
  await expect(html).toHaveAttribute('data-stops', String(stops + 1));
  await expect(button(page, 'Show full reply')).toHaveCount(0);
  await expect(page.getByRole('log')).toBeEmpty();
});

test('“tell me more” never returns to an older topic', async ({ page }) => {
  await open(page);
  for (const other of ['experience', 'What is Essa’s salary?', 'sudo ls']) {
    await run(page, 'What is this built with?');
    await expect(last(page)).toContainText('React');
    await run(page, other);
    await run(page, 'tell me more');
    await expect(last(page)).not.toContainText('Zustand');
  }
});
