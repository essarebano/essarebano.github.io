import { test, expect, type Page } from '@playwright/test';
test.use({ reducedMotion: 'reduce' });
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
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
        await button(page, 'Project explorer').click();
      }
      await page
        .getByRole(direct ? 'link' : 'button', { name: 'Try in Terminal' })
        .click();
      const input = page.getByRole('textbox', { name: 'Terminal command' });
      await expect(input).toHaveValue(command);
      await expect(page.getByRole('log')).toBeEmpty();
      await button(page, 'Run').click();
      await expect(page.getByRole('log')).toContainText('Portfolio OS');
      await expect(page.getByRole('log')).toContainText('browser desktop');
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
        await button(page, 'Close Architecture').click();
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
      const launcher = page.getByRole('navigation', { name: 'Applications' });
      await expect(launcher.getByRole('button')).toHaveCount(5);
      for (const icon of await launcher.getByRole('button').all())
        await expect(icon).toBeInViewport({ ratio: 1 });
      await button(page, 'Portfolio').press('Enter');
      const links = page.getByRole('navigation', { name: 'Portfolio links' });
      await expect(links.getByRole('link')).toHaveText([
        'About (new tab)',
        'Projects (new tab)',
        'GitHub (new tab)',
      ]);
      await page.keyboard.press('Escape');
      await button(page, 'Restore Terminal').click();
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
  await button(page, 'Terminal').click();
  await input.press('ArrowUp');
  await expect(input).toHaveValue('ls /');
  await expect(page.getByText(/Local storage failed/)).toHaveCount(0);
});

test('desktop menus support keyboard navigation and window switching', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/desktop.html');
  await button(page, 'About PortfolioOS').press('Enter');
  await expect(page.getByText(/PortfolioOS · v/)).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Window').press('Enter');
  await expect(button(page, 'Show desktop')).toBeDisabled();
  await page.keyboard.press('Escape');
  await button(page, 'Profile & CV').click();
  await button(page, 'Open Terminal').click();
  await expect(page.locator('#switch-profile')).toHaveAttribute(
    'data-state',
    'running',
  );
  await button(page, 'Portfolio').press('Enter');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'About (new tab)', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Portfolio')).toBeFocused();
  await button(page, 'Window').press('Enter');
  await button(page, 'Profile & CV').press('Enter');
  await expect(
    page.getByRole('region', { name: 'Profile & CV window' }),
  ).toBeFocused();
  await button(page, 'Window').click();
  await button(page, 'Show desktop').click();
  await expect(button(page, 'Profile & CV')).toBeFocused();
  await expect(button(page, 'Restore Terminal')).toBeVisible();
});
test('640px landscape keeps all shortcuts above the fold', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('/desktop.html');
  const apps = page.getByRole('navigation', { name: 'Applications' });
  await expect(apps.getByRole('button')).toHaveCount(5);
  for (const icon of await apps.getByRole('button').all()) {
    await expect(icon).toBeInViewport({ ratio: 1 });
  }
  await button(page, 'Architecture').click();
  await expect(button(page, 'Home')).toBeInViewport();
  await expect(
    page.getByRole('combobox', { name: 'Document' }),
  ).toBeInViewport();
});

test('the complete demo wraps before editing on a 320px phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/terminal.html?demo=project');
  const preview = page.locator('.command-preview');
  await expect(preview).toHaveText(command);
  await expect(preview).toBeInViewport({ ratio: 1 });
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.focus();
  await expect(preview).toBeHidden();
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
  await expect(menu.getByRole('link', { name: 'About' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(button(page, 'About PortfolioOS')).toBeFocused();
  await expect(menu).toBeHidden();
});

test('visiting Projects from the Portfolio menu preserves a suspended Terminal draft', async ({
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
  const projects = links.getByRole('link', { name: 'Projects (new tab)' });
  await expect(projects).toHaveAttribute('target', '_blank');
  const opened = page.waitForEvent('popup');
  await projects.click();
  const tab = await opened;
  await expect(tab).toHaveURL(/\/projects\/$/);
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);
  await expect(
    tab.getByRole('heading', { name: 'Portfolio OS', exact: true }),
  ).toBeVisible();
  await tab.close();
  await button(page, 'Restore Terminal').click();
  await expect(input).toHaveValue('pending');
});

test('a failed desktop demo can resume in standalone Terminal', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await button(page, 'Project explorer').click();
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
