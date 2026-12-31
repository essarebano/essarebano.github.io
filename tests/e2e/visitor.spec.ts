import { test, expect, type Page } from '@playwright/test';
import { closeControl } from './close-app';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
test.use({ reducedMotion: 'reduce' });
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
// The quick links and the start card can open the same apps.
const launcher = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button', { name, exact: true });
const command = 'cat /portfolio/Projects/PortfolioOS.txt';
for (const direct of [true, false]) {
  test(
    'read the bundled file and return from the ' +
      (direct ? 'direct' : 'desktop') +
      ' project',
    async ({ page }) => {
      await page.goto(direct ? '/projects/portfolio-os/' : '/');
      if (!direct) {
        await button(page, 'Start computer').click();
        await page.getByRole('link', { name: 'Continue as guest' }).click();
        await expect(page).toHaveURL('/desktop.html');
        await launcher(page, 'Projects').click();
      }
      await page
        .getByRole(direct ? 'link' : 'button', { name: 'Try in Terminal' })
        .click();
      const input = page.getByRole('textbox', { name: 'Terminal command' });
      await expect(input).toHaveValue(command);
      await expect(page.getByRole('log')).toBeEmpty();
      await button(page, 'Run').click();
      await expect(page.getByRole('log')).toContainText('Portfolio OS');
      await expect(page.getByRole('log')).toContainText('Next step:');
      const trace = direct
        ? page.getByRole('link', {
            name: 'How this file is read (new tab)',
            exact: true,
          })
        : button(page, 'How this file is read');
      if (direct) {
        await expect(trace).toHaveAttribute(
          'href',
          /#reading-the-project-file$/,
        );
        await expect(
          page.getByRole('link', { name: 'Desktop' }),
        ).toHaveAttribute('href', '/desktop.html');
      } else {
        await trace.click();
        await expect(
          page.getByRole('heading', { name: 'Reading the project file' }),
        ).toBeVisible();
        await (await closeControl(page, 'Architecture')).click();
      }
      await page.getByText('Back to project', { exact: true }).click();
      await expect(
        page.getByRole('heading', { name: 'Project notes' }),
      ).toBeVisible();
      if (!direct) {
        await button(page, 'Try in Terminal').click();
        await expect(input).toHaveValue(command);
        await input.fill('clear');
        await page.getByText('Back to project', { exact: true }).click();
        await button(page, 'Try in Terminal').click();
        await expect(input).toHaveValue('clear');
        await expect(page.getByText(/Your draft is still/)).toBeVisible();
        await button(page, 'Read project file').click();
        await expect(input).toHaveValue('clear');
        await expect(page.getByRole('log').locator('.output')).toHaveCount(2);
      }
    },
  );
}
for (const width of [320, 390])
  test(
    'keeps commands editable at ' + width + 'px and through rotation',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/desktop.html');
      await button(page, 'Terminal').click();
      const input = page.getByRole('textbox', { name: 'Terminal command' });
      await input.fill('cd Projects');
      await input.press('Enter');
      await expect(page.getByRole('log')).toContainText('/portfolio/Projects');
      await page.getByRole('button', { name: /^cat\b/ }).click();
      await expect(input).toHaveValue('cat ');
      await expect(input).toBeFocused();
      await input.pressSequentially('PortfolioO.txt');
      await input.press('End');
      for (let i = 0; i < 4; i++) await input.press('ArrowLeft');
      await input.press('S');
      await expect(input).toHaveValue('cat PortfolioOS.txt');
      expect(
        await input.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      const run = button(page, 'Run');
      expect((await run.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await button(page, 'Show hidden files').click();
      await expect(input).toHaveValue('cat PortfolioOS.txt');
      expect(
        await input.evaluate((el: HTMLInputElement) => el.selectionStart),
      ).toBe(15);
      await run.click();
      await expect(page.getByRole('log')).toContainText('Portfolio OS');
      await input.fill('pending');
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(button(page, 'Minimize Terminal')).toHaveCount(0);
      await button(page, 'Home').click();
      const apps = page.getByRole('navigation', { name: 'Applications' });
      await expect(apps.getByRole('button')).toHaveCount(7);
      for (const icon of await apps.getByRole('button').all())
        await expect(icon).toBeInViewport({ ratio: 1 });
      // One row of apps leaves the start card on a landscape phone's screen.
      await expect(
        page.getByRole('region', { name: 'Start here' }),
      ).toBeInViewport({ ratio: 1 });
      await button(page, 'Portfolio').press('Enter');
      const links = page.getByRole('navigation', { name: 'Portfolio links' });
      await expect(links.getByRole('button')).toHaveText([
        'Profile',
        'Projects',
      ]);
      await expect(links.getByRole('link')).toHaveText([
        'Profile web page (new tab)',
        'Send me an email',
        'LinkedIn (new tab)',
        'GitHub (new tab)',
      ]);
      await page.keyboard.press('Escape');
      await launcher(page, 'Terminal').click();
      await expect(input).toHaveValue('pending');
      await page.goBack();
      await expect(button(page, 'Terminal')).toBeFocused();
    },
  );

test('missing folders offer a bounded recovery command without invalidating history', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/desktop.html');
  await button(page, 'Terminal').click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('cat ' + 'x'.repeat(150) + '/z');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('Couldn’t find');
  expect(
    await page
      .locator('.terminal')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await button(page, 'List files in /').click();
  await expect(page.getByRole('log')).toContainText('portfolio/');
  await page.reload();
  await input.press('ArrowUp');
  await expect(input).toHaveValue('ls /');
  await expect(page.getByText(/Local storage failed/)).toHaveCount(0);
});

test('desktop menus support keyboard navigation and window switching', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/desktop.html');
  await button(page, 'About Portfolio OS').press('Enter');
  await expect(page.getByText(/Portfolio OS · v/)).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Window').press('Enter');
  await expect(button(page, 'Show desktop')).toBeDisabled();
  await page.keyboard.press('Escape');
  await launcher(page, 'Profile').click();
  await button(page, 'Open Terminal').click();
  await expect(page.locator('#switch-profile')).toHaveAttribute(
    'data-state',
    'running',
  );
  await button(page, 'Portfolio').press('Enter');
  await page.keyboard.press('Tab');
  await expect(
    page
      .getByRole('navigation', { name: 'Portfolio links' })
      .getByRole('button', { name: 'Profile' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Portfolio')).toBeFocused();
  await button(page, 'Window').press('Enter');
  await button(page, 'Profile').press('Enter');
  await expect(
    page.getByRole('region', { name: 'Profile window' }),
  ).toBeFocused();
  await button(page, 'Window').click();
  await button(page, 'Show desktop').click();
  await expect(launcher(page, 'Profile')).toBeFocused();
  await expect(button(page, 'Restore Terminal')).toBeVisible();
});
test('640px landscape keeps all shortcuts above the fold', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('/desktop.html');
  const apps = page.getByRole('navigation', { name: 'Applications' });
  await expect(apps.getByRole('button')).toHaveCount(7);
  for (const icon of await apps.getByRole('button').all()) {
    await expect(icon).toBeInViewport({ ratio: 1 });
  }
  await button(page, 'Architecture').click();
  await expect(button(page, 'Home')).toBeInViewport();
  await expect(
    page.getByRole('combobox', { name: 'Document' }),
  ).toBeInViewport();
});

test('the complete demo wraps in the prompt on a 320px phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/terminal.html?demo=project');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toHaveValue(command);
  await expect(input).toBeInViewport({ ratio: 1 });
  expect(
    await input.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
    ),
  ).toBe(true);
  await input.focus();
  await input.press('End');
  await input.press('Backspace');
  await expect(input).toHaveValue(command.slice(0, -1));
  await page.goto('/terminal.html?demo=clear');
  await expect(input).toHaveValue('');
  await expect(page.getByRole('log')).toBeEmpty();
});

test('shortcuts preserve a recalled command and the unsent draft behind it', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'portfolio.terminal.history.v1',
      JSON.stringify(Array.from({ length: 100 }, (_, i) => 'command' + i)),
    ),
  );
  await page.goto('/desktop.html');
  await button(page, 'Terminal').click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('unfinished draft');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('command99');
  await page
    .getByRole('complementary')
    .getByRole('button', { name: /^ls\b/ })
    .click();
  await expect(input).toHaveValue('command99');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('command98');
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  await expect(input).toHaveValue('unfinished draft');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('ls');
});

test('the Portfolio menu stays in bounds on rotation and dismisses on reverse Tab', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/desktop.html');
  const trigger = button(page, 'Portfolio');
  const menu = page.getByRole('navigation', { name: 'Portfolio links' });
  await trigger.press('Enter');
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('button', { name: 'Profile' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(button(page, 'About Portfolio OS')).toBeFocused();
  await expect(menu).toBeHidden();
});

test('the web page version from the Portfolio menu preserves a suspended Terminal draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/desktop.html');
  await button(page, 'Terminal').click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('pending');
  await button(page, 'Home').click();
  await button(page, 'Portfolio').click();
  const links = page.getByRole('navigation', { name: 'Portfolio links' });
  const profile = links.getByRole('link', {
    name: 'Profile web page (new tab)',
  });
  await expect(profile).toHaveAttribute('target', '_blank');
  const opened = page.waitForEvent('popup');
  await profile.click();
  const tab = await opened;
  await expect(tab).toHaveURL(/\/about\/$/);
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);
  await expect(tab.getByRole('heading', { name: 'Essa Rebano' })).toBeVisible();
  await tab.close();
  await launcher(page, 'Terminal').click();
  await expect(input).toHaveValue('pending');
});

test('a failed desktop demo can resume in standalone Terminal', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await launcher(page, 'Projects').click();
  await page.route('**/assets/Terminal-*.js', (route) => route.abort());
  await button(page, 'Try in Terminal').click();
  const recovery = page.getByRole('link', {
    name: 'Standalone Terminal (new tab)',
  });
  await expect(recovery).toHaveAttribute('href', '/terminal.html?demo=project');
  const opened = page.waitForEvent('popup');
  await recovery.click();
  const tab = await opened;
  await expect(
    tab.getByRole('textbox', { name: 'Terminal command' }),
  ).toHaveValue(command);
  await expect(tab.getByRole('log')).toBeEmpty();
  await button(tab, 'Run').click();
  await expect(tab.getByRole('log')).toContainText('Portfolio OS');
  await tab.getByRole('link', { name: 'Back to project' }).click();
  await expect(tab).toHaveURL(/\/projects\/portfolio-os\/$/);
});

const startCard = (page: Page) =>
  page.getByRole('region', { name: 'Start here' });

test('the empty desktop opens the profile or the projects in one click', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  for (const [action, title] of [
    ['View profile', 'Profile'],
    ['See projects', 'Projects'],
  ]) {
    await startCard(page).getByRole('button', { name: action }).click();
    await expect(
      page.getByRole('region', { name: title + ' window' }),
    ).toBeVisible();
    await expect(page).toHaveURL('/desktop.html#app=' + title.toLowerCase());
    // Windows cover the wallpaper, so nothing behind them takes focus.
    await expect(startCard(page)).toHaveCount(0);
    await (await closeControl(page, title)).click();
    await expect(launcher(page, title)).toBeFocused();
  }
  // Wallpaper is not a window and leaves nothing behind.
  await expect(page.getByText('No open windows')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);

  // The card stands before the apps on a tablet held upright, after them on
  // a wider screen.
  const before = test.info().project.name === 'touch';
  await launcher(page, before ? 'Profile' : 'Settings').focus();
  await page.keyboard.press(before ? 'Shift+Tab' : 'Tab');
  if (before) await page.keyboard.press('Shift+Tab');
  await expect(button(page, 'View profile')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'See projects')).toBeFocused();
  await expect(launcher(page, 'Terminal')).toHaveAccessibleDescription(
    'Terminal answers questions about the work.',
  );
  await expect(launcher(page, 'Architecture')).toHaveAccessibleDescription(
    'Architecture shows how this site is built.',
  );
});

test('the start card and the icons never overlap or overflow', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  for (const [width, height] of [
    [320, 480],
    [390, 664],
    [601, 400],
    [640, 360],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1366, 650],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    const size = width + '×' + height;
    // The layout switches just after the resize, so measure it all at once.
    await expect
      .poll(
        () =>
          page.locator('.desk-home').evaluate((home) => {
            const card = home
              .querySelector('.desk-start')!
              .getBoundingClientRect();
            const covered = [...home.querySelectorAll('nav button')].filter(
              (icon) => {
                const { left, top, right, bottom } =
                  icon.getBoundingClientRect();
                return (
                  right > card.left &&
                  bottom > card.top &&
                  left < card.right &&
                  top < card.bottom
                );
              },
            );
            return covered.length + home.scrollWidth - home.clientWidth;
          }),
        { message: size },
      )
      .toBe(0);
    // It comes first on a phone, except on a short, wide one.
    let first = false;
    await expect(async () => {
      first = await page
        .locator('.desk-home > :first-child')
        .evaluate((el) => el.matches('.desk-start'));
      const compact = await page.locator('.desk[data-compact]').count();
      expect(first, size).toBe(compact > 0 && (height > 480 || width < 550));
    }).toPass({ timeout: 5000 });
    if (first) await launcher(page, 'Profile').focus();
    else await launcher(page, 'Settings').focus();
    for (const name of first
      ? ['See projects', 'View profile']
      : ['View profile', 'See projects']) {
      await page.keyboard.press(first ? 'Shift+Tab' : 'Tab');
      await expect(button(page, name)).toBeFocused();
      await expect(button(page, name)).toBeInViewport({ ratio: 0.95 });
    }
  }
});

test('the phone launcher keeps one footer row with quick links and no repeated apps', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/desktop.html');
  const footer = page.locator('.desk-status');
  const links = page.getByRole('navigation', { name: 'Quick links' });
  const height = (await footer.boundingBox())!.height;
  expect(height).toBeLessThan(60);
  const names = [
    'Profile',
    'Projects',
    'Terminal',
    'Architecture',
    'File explorer',
    'Text editor',
    'Settings',
  ];
  for (const [index, name] of names.entries()) {
    await launcher(page, name).click();
    await button(page, 'Home').click();
    await expect(launcher(page, name)).toBeFocused();
    await expect(footer).toContainText(
      index ? index + 1 + ' windows' : '1 window',
    );
    expect((await footer.boundingBox())!.height).toBe(height);
    await expect(footer.getByRole('button')).toHaveText([
      'Profile',
      'Projects',
    ]);
    for (const link of await links.locator('a, button').all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await links.getByRole('button', { name: 'Projects' }).click();
  await expect(
    page.getByRole('region', { name: 'Projects window' }),
  ).toBeVisible();
});

test('desktop links open a window or say where they lead', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/desktop.html');
  await button(page, 'Portfolio').click();
  await page
    .getByRole('navigation', { name: 'Portfolio links' })
    .getByRole('button', { name: 'Projects' })
    .click();
  await expect(
    page.getByRole('region', { name: 'Projects window' }),
  ).toBeVisible();
  await page.locator('#switch-profile').click();
  await page.locator('#switch-terminal').click();
  await page.locator('#switch-architecture').click();
  await page.locator('#switch-files').click();
  await page.locator('#switch-editor').click();
  await page.locator('#switch-settings').click();
  const links = page.locator('.desk a[href]');
  await expect(
    page.getByRole('link', { name: 'Projects web page (new tab)' }),
  ).toHaveAttribute('href', '/projects/');
  const unlabelled = await links.evaluateAll((elements) =>
    elements
      .filter(
        (element) =>
          !element.getAttribute('href')!.startsWith('#') &&
          !(element as HTMLAnchorElement).download &&
          element.textContent !== 'Back to office' &&
          // It starts an email and opens no tab.
          !(
            element.getAttribute('href')!.startsWith('mailto:') &&
            element.textContent === 'Send me an email'
          ) &&
          !(
            element.getAttribute('target') === '_blank' &&
            /\(new tab\)$/.test(element.textContent!.trim())
          ),
      )
      .map((element) => element.outerHTML),
  );
  expect(unlabelled).toEqual([]);
});

test('each destination has one name on the desktop, its pages and in the spec', async ({
  page,
  request,
}) => {
  await page.goto('/desktop.html');
  const names = await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button')
    .allTextContents();
  expect(names.slice(0, 2)).toEqual(['Profile', 'Projects']);
  expect(names).toEqual(
    expect.arrayContaining(['File explorer', 'Text editor']),
  );
  const spec = readFileSync(
    resolve(import.meta.dirname, '../../docs/portfolio-os/SPEC.md'),
    'utf8',
  );
  const catalog = spec
    .split('## Application catalog\n')[1]
    .split('\n')[0]
    .split(/; |\. /)
    .map((entry) => entry.replace(/ \(.*/, ''));
  for (const name of names) expect(catalog).toContain(name);
  for (const [route, name] of [
    ['/about/', 'Profile'],
    ['/projects/', 'Projects'],
  ]) {
    const html = await (await request.get(route)).text();
    expect(html).toContain('<title>' + name + ' · ');
    expect(html).toMatch(new RegExp(`href="${route}">${name}</a>`));
    expect(await (await request.get('/404.html')).text()).toContain(
      `<a href="${route}">${name}</a>`,
    );
  }
});
