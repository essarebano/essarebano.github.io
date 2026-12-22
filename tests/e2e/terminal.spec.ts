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

    test('projects, skills and experience share the portfolio previews', async ({
      page,
    }) => {
      const { log } = terminal(page);
      await run(page, 'projects');
      await run(page, 'skills');
      await run(page, 'experience');
      await expect(log.locator('.output')).toHaveText([
        'Portfolio OS · The full case study is in preparation. /projects/portfolio-os/ (new tab)',
        'Skills examples are in preparation. /about/ (new tab)',
        'Work history is in preparation. /experience/ (new tab)',
      ]);
    });

    test('lists the legacy commands and runs them case-insensitively', async ({
      page,
    }) => {
      const { log } = terminal(page);
      await run(page, '  HeLp  ');
      const names = [
        'help',
        'whoami',
        'projects',
        'skills',
        'experience',
        'github',
        'banner',
        'clear',
        'ls',
        'cat',
        'cd',
        'pwd',
      ];
      await expect(log.getByRole('term')).toHaveText(names);
      await run(page, 'WHOAMI');
      await expect(log).toContainText('Essa Rebano · Front-end engineer');
      await run(page, 'github');
      await expect(log.getByRole('link')).toHaveAttribute('target', '_blank');
      await expect(log.getByRole('link')).toHaveAttribute(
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
      await expect(log).toContainText('Command not found.');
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
      await expect(log).toContainText('Essa Rebano · Front-end engineer');
      await input.fill('help');
      if (testInfo.project.name === 'touch') await submit.tap();
      else await submit.click();
      await expect(log).toContainText('List available commands');
    });
  });
}
