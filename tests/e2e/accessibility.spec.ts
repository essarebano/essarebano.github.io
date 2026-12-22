import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Both projects would report the same things, so one runs everything. The phone
// layout below sets its own screen.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'desktop', 'The scan runs once');
});

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface Exception {
  /** The name passed to scan() where the violation appears. */
  state: string;
  /** The axe rule, such as color-contrast. */
  rule: string;
  /** A CSS selector for the elements allowed to break it. */
  selector: string;
  reason: string;
  /** The issue that tracks the fix. */
  issue: number;
}

// Fix a violation rather than listing it here. An entry that stops matching
// fails its state, so the list cannot outlive its reasons.
const accepted: readonly Exception[] = [
  {
    state: 'terminal start',
    rule: 'color-contrast',
    selector: '.globe[aria-hidden] span',
    reason:
      'The dim stars and sea of the globe are pure decoration, which WCAG 1.4.3 exempts',
    issue: 83,
  },
  // These three themes draw Dedenne's nose and whiskers just under 4.5:1.
  ...['nord', 'gruvbox', 'paper'].map((theme) => ({
    state: 'terminal Dedenne ' + theme,
    rule: 'color-contrast',
    selector: '.dedenne[aria-hidden] [data-role=coal]',
    reason: 'The drawing of Dedenne is decoration, which WCAG 1.4.3 exempts',
    issue: 83,
  })),
];

/** Lists what fails in the current state: violations and stale exceptions. */
async function audit(page: Page, state: string, exceptions = accepted) {
  // A half-faded element reads as low contrast.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    );
  });
  const { violations } = await new AxeBuilder({ page })
    .withTags(tags)
    .analyze();
  const listed = exceptions.filter((entry) => entry.state === state);
  const used = new Set<Exception>();
  const found: string[] = [];
  for (const { id, help, nodes } of violations)
    for (const node of nodes) {
      const target = node.target.join(' ');
      let allowed = false;
      for (const entry of listed) {
        if (entry.rule !== id) continue;
        const matches = await page.evaluate(
          ([target, selector]) =>
            !!document.querySelector(target)?.matches(selector),
          [target, entry.selector],
        );
        if (matches) {
          used.add(entry);
          allowed = true;
        }
      }
      if (!allowed)
        found.push(`${id}: ${help} at ${target}. ${node.failureSummary}`);
    }
  for (const entry of listed)
    if (!used.has(entry))
      found.push(`Remove the stale exception ${entry.rule} ${entry.selector}`);
  return found;
}

// Soft, so one run reports every failing state.
async function scan(page: Page, state: string) {
  expect.soft(await audit(page, state), state).toEqual([]);
}

async function prepare(page: Page, theme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Keep the room and any theme that follows the clock the same on every run.
  await page.clock.setFixedTime(new Date(2026, 5, 1, 9));
  await page.addInitScript((theme) => {
    // A test that changes the layout keeps its own record across a reload.
    if (!localStorage.getItem('portfolio.preferences.v2'))
      localStorage.setItem(
        'portfolio.preferences.v2',
        JSON.stringify({ theme, layout: 'floating', reduceMotion: true }),
      );
  }, theme);
}

const launcher = (page: Page) =>
  page.getByRole('navigation', { name: 'Applications' });

async function open(page: Page, id: string) {
  await page.locator('#launch-' + id).click();
  const app = page.locator('#window-' + id);
  await expect(app).toBeVisible();
  await expect(app.locator('.app-loading')).toHaveCount(0);
  return app;
}

async function scanPalette(page: Page, where: string, theme: string) {
  await page.getByRole('button', { name: 'Commands', exact: true }).click();
  const field = page.getByRole('combobox', { name: 'Search commands' });
  const results = page.getByRole('dialog').getByRole('option');
  await expect(results.first()).toBeVisible();
  await scan(page, `${where} palette ${theme}`);
  await field.fill('nothing like this');
  await expect(results).toHaveCount(0);
  await scan(page, `${where} empty palette ${theme}`);
  await page.keyboard.press('Escape');
}

async function run(page: Page, command: string) {
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill(command);
  await input.press('Enter');
  await expect(input).toHaveValue('');
}

test('scans the portfolio pages and the missing page', async ({ page }) => {
  await prepare(page);
  for (const path of [
    '/about/',
    '/experience/',
    '/projects/',
    '/projects/portfolio-os/',
    '/resume/',
    '/missing',
  ]) {
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(path === '/missing' ? 404 : 200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await scan(page, path);
  }
});

test('scans the office and its open panels', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-view', '3d');
  await scan(page, 'office 3D');

  await page.locator('#time').click();
  await expect(page.locator('#lighting')).toBeVisible();
  await scan(page, 'office room settings');
  await page.keyboard.press('Escape');

  await page.locator('#view').click();
  await expect(page.locator('body')).toHaveAttribute('data-view', '2d');
  await scan(page, 'office 2D');

  await page.locator('[data-object=ps4]').press('Enter');
  await expect(page.locator('#race')).toBeVisible();
  await scan(page, 'office race');
  await page.keyboard.press('Escape');

  await page.locator('[data-object=board]').press('Enter');
  await expect(page.locator('#detail.note')).toBeVisible();
  await scan(page, 'office note');
  await page.keyboard.press('Escape');

  await page.locator('[data-object=robot]').press('Enter');
  await expect(page.getByRole('link', { name: 'Open Projects' })).toBeVisible();
  await scan(page, 'office door');
});

test('scans login by day and by night', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  for (const mode of ['day', 'night']) {
    await page.locator('#time').click();
    await page.locator(`[data-mode=${mode}]`).click();
    await page.locator('#enter').click();
    await expect(page.locator('#loginButton')).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-time', mode);
    await scan(page, 'login ' + mode);
    await page.getByRole('button', { name: 'Back to office' }).click();
    await expect(page.locator('#enter')).toBeFocused();
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`scans the desktop, its menus and each app in ${theme}`, async ({
    page,
  }) => {
    test.slow();
    await prepare(page, theme);
    await page.goto('/desktop.html');
    await expect(launcher(page)).toBeVisible();
    await scan(page, `desktop empty ${theme}`);

    // Read the launcher, so an app added to it is scanned too.
    const ids = await launcher(page)
      .locator('[id^=launch-]')
      .evaluateAll((all) => all.map((el) => el.id.slice('launch-'.length)));
    expect(ids).toEqual(
      expect.arrayContaining([
        'profile',
        'projects',
        'terminal',
        'architecture',
        'files',
        'editor',
        'settings',
      ]),
    );
    for (const id of ids) {
      await page.goto('/desktop.html');
      await open(page, id);
      await scan(page, `desktop ${id} ${theme}`);
    }

    for (const name of ['About PortfolioOS', 'Portfolio', 'Window', 'View']) {
      const trigger = page.getByRole('button', { name, exact: true });
      await trigger.click();
      await expect(page.locator('.menu-panel:popover-open')).toBeVisible();
      await scan(page, `desktop menu ${name} ${theme}`);
      await page.keyboard.press('Escape');
    }

    await scanPalette(page, 'desktop', theme);

    await page.goto('/desktop.html');
    const viewer = await open(page, 'architecture');
    await viewer
      .getByRole('button', { name: 'Full screen', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('img')).toBeVisible();
    await scan(page, `desktop full-screen diagram ${theme}`);

    await page.goto('/desktop.html');
    const editor = await open(page, 'editor');
    const content = editor.getByRole('textbox', { name: 'Content' });
    const save = editor.getByRole('button', { name: 'Save', exact: true });
    await content.fill('first');
    await save.click();
    await expect(editor.getByRole('status')).toHaveText('Saved.');
    await scan(page, `desktop saved file ${theme}`);
    await editor.getByRole('button', { name: 'Close Text editor' }).click();
    await open(page, 'editor');
    await content.fill('second');
    await save.click();
    await expect(
      editor.getByRole('textbox', { name: 'Copy path' }),
    ).toBeVisible();
    await scan(page, `desktop editor conflict ${theme}`);
    await editor.getByRole('button', { name: 'Close Text editor' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await scan(page, `desktop discard dialog ${theme}`);
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await page.locator('#launch-files').click();
    const files = page.locator('#window-files');
    await files.getByRole('button', { name: 'My files' }).click();
    await expect(
      files.getByRole('button', { name: /^Untitled\.txt / }),
    ).toBeVisible();
    await scan(page, `desktop my files ${theme}`);

    await page.goto('/desktop.html');
    const settings = await open(page, 'settings');
    await settings.getByRole('button', { name: 'Reset this desktop…' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await scan(page, `desktop reset dialog ${theme}`);

    await page.evaluate((theme) => {
      localStorage.setItem(
        'portfolio.preferences.v2',
        JSON.stringify({ theme, layout: 'tiled', reduceMotion: true }),
      );
    }, theme);
    await page.goto('/desktop.html');
    await open(page, 'settings');
    await page.getByRole('button', { name: 'Open Terminal' }).click();
    await expect(
      page.getByRole('textbox', { name: 'Terminal command' }),
    ).toBeVisible();
    await scan(page, `desktop tiled ${theme}`);
  });
}

test('scans Terminal replies, Dedenne and every theme', async ({ page }) => {
  test.slow();
  await prepare(page);
  await page.goto('/terminal.html');
  await expect(
    page.getByRole('textbox', { name: 'Terminal command' }),
  ).toBeVisible();
  await scan(page, 'terminal start');

  // The themes the app offers, so a new one is scanned too.
  await run(page, 'theme');
  const choices = page.getByRole('button', { name: /^Use / });
  await expect(choices.first()).toBeVisible();
  const others = await choices.allTextContents();
  const themes = ['dracula', ...others.map((name) => name.slice(4))];
  expect(themes.length).toBeGreaterThan(1);

  async function eachTheme(state: string) {
    for (const theme of themes) {
      await run(page, 'clear');
      await run(page, 'theme ' + theme);
      await run(page, 'projects');
      await run(page, 'cat missing.txt');
      await expect(page.locator('.transcript p.error').last()).toBeVisible();
      await expect(page.locator('[data-terminal-theme]')).toHaveAttribute(
        'data-terminal-theme',
        theme,
      );
      await scan(page, `${state} ${theme}`);
    }
  }
  await eachTheme('terminal replies');
  await run(page, 'cat /portfolio/Projects/.postcard');
  await page.getByRole('button', { name: 'Open Dedenne', exact: true }).click();
  await expect(page.locator('.dedenne')).toBeVisible();
  await eachTheme('terminal Dedenne');
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  for (const theme of ['light', 'dark'] as const)
    test(`scans the launcher and an app in ${theme}`, async ({ page }) => {
      await prepare(page, theme);
      await page.goto('/desktop.html');
      await expect(page.locator('.desk[data-compact]')).toBeVisible();
      await scan(page, `phone launcher ${theme}`);
      await open(page, 'profile');
      await scan(page, `phone profile ${theme}`);
      await scanPalette(page, 'phone', theme);
    });
});

test('reports a new violation and a stale exception', async ({ page }) => {
  await prepare(page);
  await page.goto('/about/');
  expect(await audit(page, 'proof', [])).toEqual([]);
  await page.evaluate(() => {
    const image = document.createElement('img');
    image.id = 'unnamed';
    image.src = '/apple-touch-icon.png';
    document.querySelector('main')!.append(image);
  });
  const found = await audit(page, 'proof', []);
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('image-alt');

  const entry = {
    state: 'proof',
    rule: 'image-alt',
    selector: '#unnamed',
    reason: 'Proof',
    issue: 83,
  };
  expect(await audit(page, 'proof', [entry])).toEqual([]);
  await page.locator('#unnamed').evaluate((image) => image.remove());
  expect(await audit(page, 'proof', [entry])).toEqual([
    'Remove the stale exception image-alt #unnamed',
  ]);
});
