import { expect, test, type Page } from '@playwright/test';
import portfolio from '../../package.json' with { type: 'json' };

function terminal(page: Page) {
  return {
    input: page.getByRole('textbox', { name: 'Terminal command' }),
    log: page.getByRole('log', { name: 'Command output' }),
  };
}

async function run(page: Page, command: string) {
  const { input } = terminal(page);
  await input.fill(command);
  await input.press('Enter');
}

test('offers working recovery links when the startup script fails', async ({
  page,
}) => {
  const bundle = '**/assets/*.js';
  await page.route(bundle, (route) => route.abort('failed'));
  await page.goto('/terminal.html?demo=project');

  const progress = page.getByRole('status').getByText('Opening session…');
  await expect(progress).toBeHidden({ timeout: 8_000 });
  await expect(page.getByText('The terminal hasn’t loaded yet.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open Essa’s GitHub profile' }),
  ).toHaveAttribute('href', 'https://github.com/essarebano');

  await page.unroute(bundle);
  await page.getByRole('link', { name: 'Reload terminal' }).click();
  await expect(terminal(page).input).toHaveValue(
    'cat /portfolio/Projects/PortfolioOS.txt',
  );
  await expect(terminal(page).log).toBeEmpty();
  await expect(
    page.getByRole('link', { name: 'Back to project' }),
  ).toBeVisible();
});

for (const entry of ['standalone', 'desktop']) {
  test.describe(entry, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      if (entry === 'standalone') {
        await page.goto('/terminal.html');
      } else {
        await page.goto('/desktop.html');
        await page
          .getByRole('button', { name: 'Terminal', exact: true })
          .click();
      }
    });

    test('directs availability questions to email and keeps general contact links', async ({
      page,
    }) => {
      const { log } = terminal(page);
      for (const line of [
        'Are you open   to work?',
        'Is Essa available for hire?',
        'When could you start?',
      ]) {
        await run(page, line);
        const reply = log.locator('.output').last();
        await expect(reply).toContainText('current availability');
        await expect(
          reply.getByRole('link', { name: 'Send me an email' }),
        ).toHaveAttribute('href', /^mailto:/);
      }
      await run(page, 'contact');
      await expect(log.locator('.output').last()).toContainText(
        'github.com/essarebano',
      );
      const linkedIn = log
        .locator('.output')
        .last()
        .getByRole('link', { name: /LinkedIn/ });
      await expect(linkedIn).toHaveAttribute(
        'href',
        'https://www.linkedin.com/in/essarebano/',
      );
      for (const prompt of ['LinkedIn', 'What is your LinkedIn profile?']) {
        await run(page, prompt);
        await expect(log.locator('.output').last()).toContainText(
          'Find me on LinkedIn',
        );
        await expect(linkedIn).toHaveAttribute(
          'href',
          'https://www.linkedin.com/in/essarebano/',
        );
        await expect(linkedIn).toHaveAttribute('target', '_blank');
      }
      await run(page, 'Are you open to work and what is your LinkedIn?');
      await expect(linkedIn).toBeVisible();
      await expect(
        log.locator('.output').last().locator('a[href^="mailto:"]'),
      ).toBeVisible();
    });

    test('reload keeps recognized commands only on the desktop', async ({
      page,
    }) => {
      await run(page, 'pwd');
      const { log } = terminal(page);
      await expect(log).toContainText('/home/guest');
      await page.reload();
      await run(page, 'history');
      const history = log.locator('.file-output').last();
      await expect(history).toContainText('history');
      if (entry === 'desktop') await expect(history).toContainText('pwd');
      else await expect(history).not.toContainText('pwd');
    });

    test('explains the office stack and session behavior', async ({ page }) => {
      const { log } = terminal(page);
      for (const [question, expected] of [
        ['Do you use three js?', 'Three.js to render the 3D office'],
        ['Do you use GitHub Actions?', 'GitHub Actions, under Cloud'],
        ['Have you used GitHub Actions?', 'GitHub Actions, under Cloud'],
        ['How do I exit?', 'close the Terminal window or the browser tab'],
        ['What is this built with?', 'Three.js for the 3D office'],
        ['man experience', 'request my CV'],
        ['man exit', 'return to the prompt'],
        ['the online store', 'new back office'],
        ['Ask about the banking app', 'shared tables and menus'],
        ['help', 'standalone history clears on reload'],
      ]) {
        await run(page, question);
        await expect(log.locator('.output').last()).toContainText(expected);
      }
      // The command and the question both lead to the race on its own page.
      for (const line of ['play race', 'What games can I play?']) {
        await run(page, line);
        await expect(
          log.locator('.output').last().getByRole('link'),
        ).toHaveAttribute('href', '/race.html');
      }
    });

    test('projects, skills and experience share the portfolio previews', async ({
      page,
    }) => {
      const { log } = terminal(page);
      await run(page, 'projects');
      await run(page, 'skills');
      await run(page, 'experience');
      const skills = log.locator('.output').nth(1);
      await expect(
        skills.getByRole('heading', { name: 'Languages' }),
      ).toBeVisible();
      await expect(
        skills.getByText('Playwright', { exact: true }),
      ).toBeVisible();
      await expect(skills.locator('img')).toHaveCount(0);
      await expect(log.locator('.output')).toHaveText([
        'Portfolio OS · A browser desktop with movable windows, a file editor and a terminal that answers questions about my work. Open Architecture to see how the apps share files. /projects/portfolio-os/ (new tab)',
        /^What I build with:React · TypeScript.*\/about\/ \(new tab\)$/,
        'I keep my work history off this site. Send me an email and I’ll share my CV. /experience/ (new tab)',
      ]);
    });

    test('lists every command and runs them case-insensitively', async ({
      page,
    }) => {
      const { log } = terminal(page);
      await run(page, '  HeLp  ');
      const names = [
        'whoami',
        'projects',
        'skills',
        'experience',
        'resume',
        'contact',
        'github',
        'ls',
        'cat',
        'cd',
        'tree',
        'pwd',
        'help',
        'man',
        'history',
        'echo',
        'date',
        'clear',
        'exit',
        'neofetch',
        'theme',
        'art',
        'say',
        'play',
        'banner',
      ];
      await expect(log.getByRole('term')).toHaveText(names);
      await run(page, 'WHOAMI');
      await expect(log).toContainText('Essa Rebano · Software Engineer');
      await run(page, 'github');
      const link = log.getByRole('link', { name: /^github\.com/ });
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute(
        'href',
        'https://github.com/essarebano',
      );
    });

    test('clears the welcome and restores the same versioned banner on request', async ({
      page,
    }) => {
      const { log } = terminal(page);
      const welcome = page.getByText('Welcome to my terminal.', {
        exact: true,
      });
      await expect(welcome).toBeVisible();
      const versionLabel = `Portfolio version v${portfolio.version}`;
      await expect(page.locator('.release')).toHaveText(versionLabel);
      await run(page, 'clear');
      await expect(log).toBeEmpty();
      await expect(welcome).toHaveCount(0);
      await run(page, 'banner');
      await expect(
        log.getByText('Welcome to my terminal.', { exact: true }),
      ).toBeVisible();
      await expect(log.locator('.release')).toHaveText(versionLabel);
    });

    test('completes a unique prefix and restores an unsent draft from history', async ({
      page,
    }) => {
      const { input, log } = terminal(page);
      await input.fill('HE');
      await input.press('Tab');
      await expect(input).toHaveValue('help');
      await input.press('Enter');
      await expect(log).toContainText('List available commands');
      await run(page, 'whoami');
      await input.fill('draft');
      await input.press('ArrowUp');
      await expect(input).toHaveValue('whoami');
      await input.press('ArrowUp');
      await expect(input).toHaveValue('help');
      await input.press('ArrowDown');
      await input.press('ArrowDown');
      await expect(input).toHaveValue('draft');
      await input.press('Tab');
      await expect(page.getByRole('button', { name: 'Run' })).toBeFocused();
    });

    test('leaves history keys alone during composition', async ({ page }) => {
      const { input } = terminal(page);
      await run(page, 'help');
      await input.fill('編');
      // This checks the composing key event. Real IME candidate selection is a device check.
      await input.dispatchEvent('keydown', {
        key: 'ArrowUp',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      });
      await expect(input).toHaveValue('編');
      await input.press('ArrowUp');
      await expect(input).toHaveValue('help');
    });

    test('ignores blank input and renders unknown input as literal text', async ({
      page,
    }) => {
      const { log } = terminal(page);
      await run(page, '   ');
      await expect(log).toBeEmpty();
      await run(page, '<em>example</em>');
      await expect(log).toContainText('<em>example</em>');
      await expect(log.locator('em')).toHaveCount(0);
      await expect(log).toContainText('Command not found: <em>example</em>.');
    });

    test('runs a shortcut and submits from the visible Run button', async ({
      page,
    }, testInfo) => {
      const { input, log } = terminal(page);
      const shortcut = page
        .getByRole('complementary')
        .getByRole('button', { name: /^whoami/ });
      const submit = page.getByRole('button', { name: 'Run' });
      if (testInfo.project.name === 'touch') await shortcut.tap();
      else await shortcut.click();
      await expect(log).toContainText('Essa Rebano · Software Engineer');
      await input.fill('help');
      if (testInfo.project.name === 'touch') await submit.tap();
      else await submit.click();
      await expect(log).toContainText('List available commands');
    });

    test('completes paths, lists several matches and never traps Tab', async ({
      page,
    }) => {
      const { input } = terminal(page);
      const run = page.getByRole('button', { name: 'Run' });
      await input.fill('cat /portfolio/Pr');
      await input.press('Tab');
      await expect(input).toHaveValue('cat /portfolio/Projects/');
      await input.press('Tab');
      await expect(input).toHaveValue(
        'cat /portfolio/Projects/PortfolioOS.txt',
      );
      await expect(input).toBeFocused();
      await input.press('Tab');
      await expect(run).toBeFocused();

      const options = page.locator('.completions');
      await input.fill('e');
      await input.press('Tab');
      await expect(options).toContainText('experience');
      await expect(options).toContainText('echo');
      await input.press('Tab');
      await expect(input).toHaveValue('experience');
      await input.press('Shift+Tab');
      await expect(input).toHaveValue('exit');
      await expect(input).toBeFocused();
      await input.press('Escape');
      await expect(options).toBeEmpty();
      await input.press('Tab');
      await expect(run).toBeFocused();

      await input.fill('ls /nowhere/x');
      await input.press('Tab');
      await expect(run).toBeFocused();
      await input.fill('');
      await input.press('Tab');
      await expect(run).toBeFocused();
    });

    test('supports shell keys on a draft and keeps selected text', async ({
      page,
    }) => {
      const { input, log } = terminal(page);
      await input.fill('half a thought');
      await input.press('Shift+Home');
      await input.press('Control+c');
      await expect(input).toHaveValue('half a thought');
      await input.press('End');
      await input.press('Control+c');
      await expect(input).toHaveValue('');
      await expect(log).toContainText('half a thought^C');
      await input.fill('cat notes');
      for (let i = 0; i < 5; i++) await input.press('ArrowLeft');
      await input.press('Control+u');
      await expect(input).toHaveValue('notes');
      await input.press('Control+l');
      await expect(log).toBeEmpty();
      await expect(input).toHaveValue('notes');
      await expect(page.locator('.welcome')).toHaveCount(0);
    });

    test('accepts a suggestion from history and repeats the last line', async ({
      page,
    }) => {
      const { input, log } = terminal(page);
      await run(page, 'echo "one two" $USER');
      await expect(log.locator('.output').last()).toHaveText('one two guest');
      await input.fill('ec');
      await expect(page.locator('.ghost')).toHaveText('ho "one two" $USER');
      await input.press('ArrowRight');
      await expect(input).toHaveValue('echo "one two" $USER');
      await run(page, '!!');
      await expect(log.locator('.output')).toHaveCount(2);
      await run(page, 'echo hi > note.txt');
      await expect(log.locator('.output').last()).toContainText(
        'aren’t available yet',
      );
    });

    test('recovers from typos and an empty home in one more choice', async ({
      page,
    }) => {
      const { log } = terminal(page);
      const last = log.locator('.output').last();
      await run(page, 'hlep');
      await expect(last).toHaveText(
        'Command not found: hlep. Did you mean help?',
      );
      await page.getByRole('button', { name: 'Use help' }).click();
      await expect(log).toContainText('List available commands');
      await run(page, 'ls -la');
      await page
        .getByRole('button', { name: 'List files in /portfolio' })
        .click();
      await expect(last).toContainText('README.txt');
      await run(page, 'ls -l /portfolio');
      await expect(last).toContainText('dr-x');
      await run(page, 'tree /portfolio');
      await expect(last).toContainText('└── PortfolioOS.txt');
      await expect(last).not.toContainText('.postcard');
    });

    test('holds a conversation and plays a game without a companion', async ({
      page,
    }) => {
      const { log } = terminal(page);
      const last = log.locator('.output').last();
      await run(page, 'call me Sam');
      await run(page, 'hello');
      await expect(last).toContainText(', Sam.');
      await expect(page.locator('.command-line .prompt-name')).toHaveText(
        'sam@essa',
      );
      await run(page, 'how is this tested?');
      await expect(last).toContainText('unit tests');
      await page.getByRole('button', { name: 'Tell me more' }).click();
      await expect(last).toContainText('Releases wait');
      await run(page, 'knock knock');
      await run(page, 'Lettuce');
      await expect(last).toHaveText('Lettuce who?');
      await run(page, 'Lettuce in, it is cold');
      await expect(last).toContainText('Ha!');
      await run(page, 'What does Essa earn as salary?');
      await expect(last).toContainText('isn’t published');
    });

    test('changes the theme and remembers it', async ({ page }) => {
      const { log } = terminal(page);
      const root = page.locator('[data-terminal-theme]');
      await expect(root).toHaveAttribute('data-terminal-theme', 'dracula');
      await run(page, 'theme');
      await page.getByRole('button', { name: 'Use paper' }).click();
      await expect(root).toHaveAttribute('data-terminal-theme', 'paper');
      await run(page, 'theme sparkle');
      await expect(log.locator('.output').last()).toContainText(
        'There’s no theme called sparkle',
      );
      await page.reload();
      await expect(root).toHaveAttribute('data-terminal-theme', 'paper');
    });
  });
}

const cities = async (page: Page) =>
  (
    await page.locator('.welcome .globe [data-role="city"]').allTextContents()
  ).join('').length;

test('the globe keeps turning, can be paused and answers typing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/terminal.html');
  const globe = page.locator('.welcome .globe');
  await expect(globe).toHaveAttribute('aria-hidden', 'true');
  // It is still moving after the five seconds a one-off animation may take.
  await page.waitForTimeout(5200);
  const later = await globe.innerHTML();
  await expect.poll(() => globe.innerHTML()).not.toBe(later);

  await page.getByRole('button', { name: 'Pause the globe' }).click();
  const paused = await globe.innerHTML();
  await page.waitForTimeout(500);
  expect(await globe.innerHTML()).toBe(paused);
  const before = await cities(page);
  await terminal(page).input.fill('hello there, globe');
  await expect.poll(() => cities(page)).toBeGreaterThan(before);

  await page.getByRole('button', { name: 'Spin the globe' }).click();
  const resumed = await globe.innerHTML();
  await expect.poll(() => globe.innerHTML()).not.toBe(resumed);

  // Only the newest globe turns, so there is one pause button to find.
  await run(page, 'banner');
  await expect(
    page.getByRole('button', { name: 'Pause the globe' }),
  ).toHaveCount(1);

  // Changing the system setting stops it at once, without any other input.
  const newest = terminal(page).log.locator('.globe');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: /the globe/ })).toHaveCount(0);
  const stopped = await newest.innerHTML();
  await page.waitForTimeout(400);
  expect(await newest.innerHTML()).toBe(stopped);
});

test('the globe rests while it is scrolled out of view', async ({ page }) => {
  await page.goto('/terminal.html');
  const globe = page.locator('.welcome .globe');
  await run(page, 'help');
  await run(page, 'help');
  await expect(globe).not.toBeInViewport();
  await page.waitForTimeout(300);
  const resting = await globe.innerHTML();
  await page.waitForTimeout(400);
  expect(await globe.innerHTML()).toBe(resting);
});

test('reduced motion holds the globe still, and exit leaves one light on', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  const globe = page.locator('.welcome .globe');
  const still = await globe.innerHTML();
  await page.waitForTimeout(400);
  expect(await globe.innerHTML()).toBe(still);
  await expect(globe.locator('[data-role="name"]').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /the globe/ })).toHaveCount(0);
  await run(page, 'exit');
  const night = terminal(page).log.locator('.globe');
  await expect(night.locator('[data-role="name"]')).toHaveCount(0);
  await expect(night.locator('[data-role="cursor"]').first()).toBeVisible();
  await expect(terminal(page).log).toContainText('One light stays on');
});

test('the welcome and the prompt fit a short screen, with direct links', async ({
  page,
}, info) => {
  await page.goto('/terminal.html');
  const links = page.getByRole('navigation', { name: 'Terminal links' });
  await expect(links.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'href',
    '/projects/',
  );
  // Visitors ask for the CV, so the menu leaves it out.
  await expect(links.getByRole('link', { name: 'CV' })).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 560 });
  await expect(terminal(page).input).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.welcome .globe')).toBeInViewport({ ratio: 1 });
  if (info.project.name === 'touch') return;
  // The default desktop window opens at the welcome's first line.
  await page.setViewportSize({ width: 1280, height: 560 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.locator('.welcome .globe')).toBeInViewport({ ratio: 1 });
  await expect(terminal(page).input).toBeInViewport({ ratio: 1 });
  expect(
    await page.locator('.terminal').evaluate((pane) => pane.scrollTop),
  ).toBe(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.locator('.welcome .globe')).toBeInViewport({ ratio: 1 });
  await expect(terminal(page).input).toBeInViewport({ ratio: 1 });
});

test('a phone reaches the portfolio and completes text without a keyboard', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'touch', 'Needs a coarse pointer.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/terminal.html');
  const { input, log } = terminal(page);
  const strip = page.getByRole('complementary', { name: 'Commands' });
  for (const name of ['projects', 'skills', 'experience'])
    await strip.getByRole('button', { name }).tap();
  await expect(log.locator('.output')).toHaveCount(3);
  // Focusing the prompt here would open the keyboard over the answer.
  await expect(input).not.toBeFocused();
  await input.fill('cat /portfolio/Pr');
  await strip.getByRole('button', { name: 'Complete' }).tap();
  await expect(input).toHaveValue('cat /portfolio/Projects/');
  await strip.getByRole('button', { name: 'Previous command' }).tap();
  await expect(input).toHaveValue('experience');
  // The name starts with what the key shows, and it is large enough to tap.
  await expect(
    strip.getByRole('button', { name: 'Complete' }),
  ).toHaveAccessibleName(/^Tab\b/);
  for (const target of [
    input,
    page.getByRole('link', { name: 'Desktop', exact: true }),
  ]) {
    const box = (await target.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBe(390);
});

test('a tapped step that goes away leaves focus at the line it ran', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'touch', 'Needs a coarse pointer.');
  await page.goto('/terminal.html');
  const { input, log } = terminal(page);
  const at = () =>
    page.evaluate(() => {
      const el = document.activeElement!;
      return el.closest('.entry:last-child') && el.textContent;
    });
  const tap = (name: string) =>
    page.getByRole('button', { name, exact: true }).tap();
  // Welcome choices stay, so they keep the focus.
  await tap('Browse projects');
  await expect(
    page.getByRole('button', { name: 'Browse projects' }),
  ).toBeFocused();
  for (const [name, line] of [
    ['Show hidden files', 'Show hidden files'],
    ['Read .postcard', 'Read the postcard'],
  ]) {
    await tap(name);
    await expect.poll(at, name).toContain(line);
  }
  await tap('Open Hammy');
  await expect.poll(at).toContain('Open Hammy');
  await input.fill('theme');
  await input.press('Enter');
  await tap('Use nord');
  await expect.poll(at).toContain('theme nord');
  await input.fill('do you like react');
  await input.press('Enter');
  await input.blur();
  await tap('No thanks');
  await expect.poll(at).toContain('No thanks');
  await expect(input).not.toBeFocused();
  page.once('dialog', (dialog) => dialog.accept());
  await tap('Forget discovery');
  await expect(log.locator('.output')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'help' }).first(),
  ).toBeFocused();
});

test('keeps sentences and failed paths out of saved history', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const { log } = terminal(page);
  const lines = [
    'man that is what i call a rough day',
    'theme is too dark for me',
    'cat pictures make me happy',
    'theme nonsense',
    'cd /portfolio/Projects',
    'cd..',
    'pwd',
  ];
  for (const line of lines) await run(page, line);
  await expect(log.locator('.output').last()).toHaveText('/portfolio');
  const saved = await page.evaluate(() =>
    localStorage.getItem('portfolio.terminal.history.v1'),
  );
  for (const line of lines.slice(0, 4)) expect(saved).not.toContain(line);
  for (const line of lines.slice(4)) expect(saved).toContain(line);
});

test('plays rock paper scissors with two animated hands', async ({ page }) => {
  // The terminal always picks rock.
  await page.addInitScript(() => (Math.random = () => 0));
  await page.goto('/terminal.html');
  const { input, log } = terminal(page);
  const last = log.locator('.output').last();
  const drawing = last.locator('.hands');
  const choose = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();
  await input.fill('pla');
  await input.press('Tab');
  await expect(input).toHaveValue('play');
  await run(page, 'play');
  await choose('Rock paper scissors');
  await expect(last).toContainText('Best of five');
  await expect(drawing).toHaveAttribute('aria-hidden', 'true');
  await choose('Paper');
  // The hands shake first. The result is there for a screen reader at once.
  await expect(last.locator('.sr-only')).toContainText('I picked rock');
  const fist = await drawing.innerHTML();
  await expect(last.locator('.sr-only')).toHaveCount(0);
  await expect(last).toContainText('You 1, me 0.');
  await expect.poll(() => drawing.innerHTML()).not.toBe(fist);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await choose('Rock');
  await expect(last.locator('.sr-only')).toHaveCount(0);
  await expect(last).toContainText('A tie!');
  await choose('Scissors');
  await expect(last).toContainText('You 1, me 1.');
  await run(page, 'paper');
  await run(page, 'paper');
  await expect(last).toContainText('You win the match 3 to 1!');
  await choose('Play again');
  await expect(last).toContainText('Best of five');
  await run(page, 'play chess');
  await expect(last).toContainText('There’s no game called chess');
  await expect(page.locator('body')).not.toContainText('Hammy');
});

test('leaves a game by button, by question or with Ctrl+C', async ({
  page,
}) => {
  await page.goto('/terminal.html');
  const { input, log } = terminal(page);
  const last = log.locator('.output').last();
  await run(page, 'knock knock');
  await page.getByRole('button', { name: 'Show tech stack' }).click();
  await expect(last).toContainText('TypeScript');
  await run(page, 'guess the number');
  await page.getByRole('button', { name: 'Stop playing' }).click();
  await expect(last).toContainText('It was');
  await run(page, 'yes');
  await run(page, 'give me a riddle');
  await input.press('Control+c');
  await expect(log.locator('.echo-line').last()).toHaveText('^C');
  await run(page, 'give me a riddle');
  await run(page, 'i give up');
  await run(page, 'yes please');
  await expect(last).toContainText('What am I?');
});

test('announces completions and lets Escape release Tab', async ({ page }) => {
  await page.goto('/terminal.html');
  const { input } = terminal(page);
  const spoken = page.locator('.completions .sr-only');
  await input.fill('neo');
  await expect(spoken).toHaveText('Suggestion: neofetch. Press End to accept.');
  await input.fill('e');
  await input.press('Tab');
  await expect(spoken).toContainText('3 options: ');
  await input.press('Tab');
  await expect(spoken).toHaveText(/, option 1 of 3$/);
  await input.fill('cat /port');
  await input.press('Escape');
  await input.press('Tab');
  await expect(page.getByRole('button', { name: 'Run' })).toBeFocused();
  await expect(input).toHaveValue('cat /port');
});

test('forced colors hide the suggestion, so no key accepts it', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/terminal.html');
  const { input } = terminal(page);
  await input.fill('neo');
  await input.press('End');
  await expect(input).toHaveValue('neo');
});

test('fits a 320 pixel screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/terminal.html');
  expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBe(320);
  await expect(
    page
      .getByRole('navigation', { name: 'Terminal links' })
      .getByRole('link', { name: 'GitHub' }),
  ).toBeInViewport({ ratio: 1 });
});

test('returning to Terminal in a small tile shows its prompt', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Touch does not focus the prompt.');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  for (const name of ['Profile', 'Projects', 'Terminal'])
    await page.getByRole('button', { name: 'Open ' + name }).click();
  // Terminal loads on demand, and one that opens now starts at the welcome.
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toBeVisible();
  await page.getByRole('button', { name: 'Focus Settings' }).click();
  await page.getByLabel('Window layout').selectOption('tiled');
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await expect(input).toBeFocused();
  await expect(input).toBeInViewport({ ratio: 1 });
  // It holds after the window was read from the top and left again.
  await page.locator('.terminal').evaluate((pane) => (pane.scrollTop = 0));
  await page.getByRole('button', { name: 'Focus Settings' }).click();
  await page.getByRole('button', { name: 'Focus Terminal' }).click();
  await expect(input).toBeInViewport({ ratio: 1 });
  // Pressing a button in the welcome does not move it from under the pointer.
  await page.locator('.terminal').evaluate((pane) => (pane.scrollTop = 0));
  await page.getByRole('button', { name: 'Focus Settings' }).click();
  const box = (await page
    .getByRole('button', { name: 'Show tech stack' })
    .boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(terminal(page).log).toContainText('TypeScript');
});

test('the status bar shows a whole project path', async ({ page }) => {
  await page.goto('/terminal.html');
  await run(page, 'cd /portfolio/Projects');
  const path = page.locator('.status-path');
  await expect(path).toHaveText('/portfolio/Projects');
  expect(await path.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('a narrow terminal advertises scrolling and reaches the last shortcut', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/terminal.html');
  await expect(page.getByText('↔ More commands')).toBeVisible();
  const last = page
    .locator('.shortcuts')
    .getByRole('button', { name: 'clear', exact: true });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 0.99 });
});

test('a long line grows the prompt instead of hiding its start', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const size = () =>
    input.evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      whole:
        el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
    }));
  await input.fill('help');
  const single = (await size()).height;
  const question = 'What does Essa do at work, and which tools? '.repeat(3);
  await input.fill(question.trim());
  const grown = await size();
  expect(grown.whole).toBe(true);
  expect(grown.height).toBeGreaterThan(2 * single);
  await expect(input).toBeInViewport({ ratio: 1 });
  // The colored copy breaks its lines where the real text does.
  const ink = page.locator('.command-ink');
  expect((await ink.boundingBox())!.height).toBe(grown.height);
  await expect(ink).toHaveText(question.trim());
  // Home and End reach the ends of the line, not of the row.
  const caret = () =>
    input.evaluate((el: HTMLTextAreaElement) => [
      el.selectionStart,
      el.selectionEnd,
    ]);
  const { length } = question.trim();
  await input.press('Home');
  expect(await caret()).toEqual([0, 0]);
  await input.press('Shift+End');
  expect(await caret()).toEqual([0, length]);
  await input.press('End');
  expect(await caret()).toEqual([length, length]);
  await input.press('Enter');
  await expect(input).toHaveValue('');
  expect((await size()).height).toBe(single);
  await expect(page.locator('.entry')).toHaveCount(1);
});

for (const entry of ['standalone', 'desktop'])
  for (const up of [4, 200])
    test(`the prompt stays in view when it grows right after a ${up}px scroll, ${entry}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      if (entry === 'standalone') await page.goto('/terminal.html');
      else {
        await page.goto('/desktop.html');
        await page
          .getByRole('button', { name: 'Terminal', exact: true })
          .click();
      }
      const { input } = terminal(page);
      for (const line of ['help', 'help']) {
        await input.fill(line);
        await input.press('Enter');
      }
      await expect(page.locator('.entry')).toHaveCount(2);
      // The browser reports a scroll a moment later. The line can wrap, or a
      // phone keyboard can take some height, before that.
      const hidden = await input.evaluate(
        async (el: HTMLTextAreaElement, up) => {
          const pane = el.closest<HTMLElement>('.terminal')!;
          const run = pane.querySelector('.run-button')!;
          const setValue = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            'value',
          )!.set!;
          const type = (text: string) => {
            setValue.call(el, text);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          };
          const frame = () =>
            new Promise((done) => requestAnimationFrame(done));
          const task = () => new Promise((done) => setTimeout(done));
          const settle = async () => {
            for (let i = 0; i < 3; i++) await frame();
          };
          const toEnd = () => (pane.scrollTop = pane.scrollHeight);
          const shrink = () => (pane.style.marginBottom = '120px');
          const question =
            'What does Essa do at work, and which tools does he use to build this portfolio? Can you explain how the desktop works?';
          // Safari glides to where the end was when the scroll began.
          const glide = async () => {
            const goal = pane.scrollHeight - pane.clientHeight;
            pane.scrollTop = goal - up / 2;
            await settle();
            type(question);
            await settle();
            pane.scrollTop = goal;
          };
          const hidden: Record<string, number> = {};
          for (const [name, grow] of [
            ['typed', () => type(question)],
            ['keyboard', shrink],
            // A short scroll never leaves the end, so nothing glides back.
            ...(up > 8 ? ([['glide', glide]] as const) : []),
          ] as const)
            for (let tasks = 0; tasks < 6; tasks++) {
              type('');
              pane.style.marginBottom = '';
              await settle();
              toEnd();
              await settle();
              pane.scrollTop -= up;
              await settle();
              if (name !== 'glide') toEnd();
              for (let i = 0; i < tasks; i++) await task();
              await grow();
              await settle();
              const edge = pane.getBoundingClientRect().bottom;
              // How far the last line and Run reach below the pane.
              for (const [part, box] of [
                ['line', el],
                ['Run', run],
              ] as const)
                hidden[`${name}, ${part}`] = Math.max(
                  hidden[`${name}, ${part}`] ?? 0,
                  box.getBoundingClientRect().bottom - edge,
                );
              hidden[`${name}, end`] = Math.max(
                hidden[`${name}, end`] ?? 0,
                pane.scrollHeight - pane.clientHeight - pane.scrollTop,
              );
            }
          type('');
          pane.style.marginBottom = '';
          await settle();
          toEnd();
          await settle();
          return hidden;
        },
        up,
      );
      for (const [what, below] of Object.entries(hidden))
        expect(below, what).toBeLessThan(1);
      // Someone who scrolls up to read is still left there.
      const pane = page.locator('.terminal');
      await pane.evaluate((el) => (el.scrollTop -= 200));
      await page.waitForTimeout(100);
      const top = () => pane.evaluate((el) => el.scrollTop);
      const reading = await top();
      await input.evaluate((el: HTMLTextAreaElement) => {
        el.parentElement!.style.minHeight = '8rem';
      });
      await page.waitForTimeout(100);
      expect(await top()).toBe(reading);
    });

test('someone reading older replies is not thrown to the end', async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 500 });
  await page.goto('/terminal.html');
  const { input } = terminal(page);
  for (const line of ['help', 'help']) await run(page, line);
  await expect(page.locator('.entry')).toHaveCount(2);
  const moves = await input.evaluate(async (el) => {
    const pane = el.closest<HTMLElement>('.terminal')!;
    const settle = async () => {
      for (let i = 0; i < 3; i++)
        await new Promise((done) => requestAnimationFrame(done));
    };
    const scroll = async (by: number) => {
      const from = pane.scrollTop;
      pane.scrollTop += by;
      await settle();
      return pane.scrollTop - from;
    };
    const end = () => pane.scrollHeight - pane.clientHeight;
    pane.scrollTop = pane.scrollHeight;
    await settle();
    await scroll(-300);
    // A narrower window wraps the text again, so the end moves far down.
    const before = end();
    pane.style.width = '340px';
    await settle();
    const grown = end() - before;
    // Past where the end used to be, and still far from where it is.
    const down = await scroll(400);
    const left = end() - pane.scrollTop;
    // Text can also grow without the prompt or a command. A small step up
    // still goes up.
    pane.scrollTop = pane.scrollHeight;
    await settle();
    const atEnd = end();
    const extra = document.createElement('div');
    extra.style.height = '60px';
    pane.append(extra);
    await settle();
    const added = end() - atEnd;
    const up = await scroll(-4);
    return { grown, down, left, added, up };
  });
  expect(moves.grown).toBeGreaterThan(500);
  expect.soft(moves.down, 'scrolling down').toBeCloseTo(400, 0);
  expect.soft(moves.left, 'left to read').toBeGreaterThan(100);
  expect(moves.added).toBeCloseTo(60, 0);
  expect.soft(moves.up, 'a small step up').toBeCloseTo(-4, 0);
});

test('pasted lines join up and Shift+Enter runs the command', async ({
  page,
}) => {
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.focus();
  await page.keyboard.insertText('echo one\n  two');
  await expect(input).toHaveValue('echo one two');
  await input.press('Shift+Enter');
  await expect(page.getByRole('log')).toContainText('one two');
  await expect(input).toHaveValue('');
});

for (const [name, viewport, share] of [
  ['a desktop window', { width: 1366, height: 768 }, 0.25],
  ['a phone', { width: 390, height: 664 }, 0.2],
  ['a phone with its keyboard open', { width: 390, height: 380 }, 0.25],
] as const)
  test(`Hammy leaves the conversation room in ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/terminal.html');
    const input = page.getByRole('textbox', { name: 'Terminal command' });
    const panel = page.getByRole('region', { name: 'Terminal companion' });
    // Hammy’s name means nothing until the postcard has been read.
    for (const [line, button] of [
      ['cat /portfolio/Projects/.postcard', 'Open Hammy'],
      ['hammy', 'Close Hammy'],
      ['Does Essa know React?', 'Close Hammy'],
    ]) {
      await input.fill(line);
      await input.press('Enter');
      await expect(input).toHaveValue('');
      await expect(panel.getByRole('button', { name: button })).toBeVisible();
    }
    await input.fill('What does Essa do at work, and which tools?');
    const pane = (await page.locator('.terminal').boundingBox())!.height;
    expect((await panel.boundingBox())!.height).toBeLessThan(share * pane);
    await expect(
      page.locator('.entry').last().locator('.terminal-answer'),
    ).toBeInViewport({ ratio: 1 });
    await expect(input).toBeInViewport({ ratio: 1 });
    // A match draws both hands. The buttons stay below them.
    await input.fill('play rps');
    await input.press('Enter');
    await expect(panel.locator('.duel')).toBeVisible();
    for (const name of ['Mute Hammy', 'Close Hammy'])
      await expect(panel.getByRole('button', { name })).toBeInViewport({
        ratio: 1,
      });
    await input.fill('half a line');
    await panel.getByRole('button', { name: 'Close Hammy' }).click();
    await expect(input).toHaveValue('half a line');
  });
