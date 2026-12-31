import { expect, test, type Page } from '@playwright/test';
import { closeControl } from './close-app';

test.use({ reducedMotion: 'reduce' });

const wide = { width: 1280, height: 800 };
const phone = { width: 390, height: 844 };
const app = (page: Page, id: string) => page.locator('#window-' + id);
const open = (page: Page) => page.locator('.desk-frame:visible');
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const launcher = (page: Page) =>
  page.getByRole('navigation', { name: 'Applications' });
const picker = (page: Page) => page.getByRole('combobox', { name: 'Document' });
const emptyTitle = 'Desktop · Essa Rebano';
const entries = (page: Page) => page.evaluate(() => history.length);

/** Follows a link the way a new tab would, with no earlier desktop behind it. */
async function visit(page: Page, hash: string) {
  await page.goto('/about/');
  await page.goto('/desktop.html' + hash);
}

/** Types over the address of a page that stays open. */
const type = (page: Page, hash: string) =>
  page.evaluate((hash) => {
    location.hash = hash;
  }, hash);

test('a link opens its one app, and a refresh keeps it', async ({ page }) => {
  const titles = {
    profile: 'Profile',
    projects: 'Projects',
    terminal: 'Terminal',
    architecture: 'Architecture',
    files: 'File explorer',
    editor: 'Text editor',
    settings: 'Settings',
  };
  for (const [id, title] of Object.entries(titles)) {
    const address = '/desktop.html#app=' + id;
    await visit(page, '#app=' + id);
    for (const again of [false, true]) {
      if (again) await page.reload();
      await expect(app(page, id)).toBeVisible();
      await expect(open(page)).toHaveCount(1);
      await expect(app(page, id).locator('.app-loading')).toHaveCount(0);
      await expect(page).toHaveTitle(title + ' · Essa’s desktop');
      await expect(page).toHaveURL(address);
      expect(
        await app(page, id).evaluate((el) =>
          el.contains(document.activeElement),
        ),
      ).toBe(true);
    }
  }
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://essarebano.github.io/desktop.html',
  );
});

test('a link opens one decision record, and the address follows the document', async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await visit(page, '#app=architecture&doc=0004');
  const record = (number: string) =>
    page.getByRole('heading', { name: new RegExp('^ADR ' + number + ':') });
  await expect(record('0004')).toBeVisible();
  await expect(open(page)).toHaveCount(1);
  await page.reload();
  await expect(record('0004')).toBeVisible();
  const length = await entries(page);

  await button(page, 'Decisions').click();
  await expect(page).toHaveURL('/desktop.html#app=architecture&doc=decisions');
  await button(page, 'ADR 0002: State ownership').click();
  await expect(record('0002')).toBeFocused();
  await expect(page).toHaveURL('/desktop.html#app=architecture&doc=0002');

  // Every document the picker offers has an address that opens it again.
  const documents = await picker(page)
    .locator('option')
    .evaluateAll((all) => all.map((el) => (el as HTMLOptionElement).value));
  expect(documents.length).toBeGreaterThan(15);
  for (const id of documents) {
    await picker(page).selectOption(id);
    await expect(page).toHaveURL(
      '/desktop.html#app=architecture' +
        (id === 'overview' ? '' : '&doc=' + id),
    );
  }
  expect(await entries(page)).toBe(length);
  for (const id of documents) {
    await type(page, '#app=architecture&doc=' + id);
    await expect(picker(page)).toHaveValue(id);
  }
});

test('unknown and malformed links open an empty desktop and show nothing', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => {
    errors.push(dialog.message());
    void dialog.dismiss();
  });
  const links = [
    '#projects',
    '#app=MARKER',
    '#app=constructor',
    '#app=architecture&doc=MARKER',
    '#app=architecture&doc=9999',
    '#app=projects&app=terminal',
    '#app=projects&doc=0004',
    '#app=terminal&command=cat%20MARKER',
    '#app=%E0%A4%A',
    '#app=<img src=x onerror=alert("MARKER")>',
    '#app=projects' + '&x=MARKER'.repeat(5000),
  ];
  for (const link of links) {
    await visit(page, link);
    await expect(launcher(page)).toBeVisible();
    await expect(page.locator('.desk-frame')).toHaveCount(0);
    await expect(page).toHaveTitle(emptyTitle);
    await expect(page.locator('body')).not.toContainText(/MARKER|onerror/);
  }
  // The same holds while the page is open. Running apps are only put away.
  await launcher(page).getByRole('button', { name: 'Settings' }).click();
  await expect(app(page, 'settings')).toBeVisible();
  for (const link of links.slice(0, 5)) {
    await type(page, link);
    await expect(open(page)).toHaveCount(0);
    await expect(page).toHaveTitle(emptyTitle);
  }
  await expect(page.locator('body')).not.toContainText('MARKER');
  expect(errors).toEqual([]);
});

test('a link waits for the startup screen, and for a skip', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  for (const skip of [true, false]) {
    await visit(page, '#app=projects');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    const boot = button(page, 'Skip startup');
    await expect(boot).toBeVisible();
    await expect(page).toHaveURL('/desktop.html#app=projects');
    if (skip) await boot.press('Enter');
    else await page.clock.fastForward(950);
    await expect(app(page, 'projects')).toBeVisible();
    await expect(open(page)).toHaveCount(1);
    await expect(app(page, 'projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html#app=projects');
  }
});

test('a linked window opens where the launcher would put it', async ({
  page,
}) => {
  for (const size of [
    wide,
    { width: 1920, height: 1080 },
    { width: 1024, height: 1366 },
  ]) {
    await page.setViewportSize(size);
    await visit(page, '');
    await page.locator('#launch-projects').click();
    const expected = await app(page, 'projects').boundingBox();
    await visit(page, '#app=projects');
    await expect(app(page, 'projects')).toBeVisible();
    expect(await app(page, 'projects').boundingBox()).toEqual(expected);
  }
});

test('the address and title follow the window in front', async ({ page }) => {
  await page.setViewportSize(wide);
  await visit(page, '');
  const length = await entries(page);
  await page.locator('#launch-projects').click();
  await expect(page).toHaveURL('/desktop.html#app=projects');
  await button(page, 'Open Settings').click();
  await expect(page).toHaveURL('/desktop.html#app=settings');
  await expect(page).toHaveTitle('Settings · Essa’s desktop');
  await button(page, 'Focus Projects').click();
  await expect(page).toHaveURL('/desktop.html#app=projects');
  await (await closeControl(page, 'Projects')).click();
  await expect(page).toHaveURL('/desktop.html#app=settings');
  await button(page, 'Open Projects').click();
  expect(await entries(page)).toBe(length);

  // Only the window in front comes back.
  await page.reload();
  await expect(app(page, 'projects')).toBeVisible();
  await expect(app(page, 'settings')).toHaveCount(0);

  // Both ways to an empty desktop.
  await button(page, 'About Portfolio OS').click();
  await button(page, 'Close all windows').click();
  await expect(page.locator('#launch-projects')).toBeFocused();
  await expect(page).toHaveURL('/desktop.html');
  await expect(page.getByText('No open windows')).toBeVisible();
  await expect(page).toHaveTitle(emptyTitle);
  await page.locator('#launch-projects').click();
  await button(page, 'Window').click();
  await button(page, 'Show desktop').click();
  await expect(page).toHaveURL('/desktop.html');
  await expect(page).toHaveTitle(emptyTitle);
  await page.reload();
  await expect(page.getByText('No open windows')).toBeVisible();
});

test('a new address in an open desktop adds its app and keeps unsaved text', async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await visit(page, '#app=editor');
  const content = page.getByRole('textbox', { name: 'Content' });
  await content.fill('draft');
  await type(page, '#app=architecture&doc=0003');
  await expect(app(page, 'architecture')).toBeVisible();
  await expect(picker(page)).toHaveValue('0003');
  await expect(open(page)).toHaveCount(2);

  // The question about unsaved text closes and nothing is lost.
  await (await closeControl(page, 'Text editor')).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await type(page, '#app=projects');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(app(page, 'projects')).toBeVisible();

  await type(page, '#app=editor');
  await expect(page).toHaveTitle('Text editor · Essa’s desktop');
  await expect(content).toHaveValue('draft');
  await page.goBack();
  await expect(page).toHaveTitle('Projects · Essa’s desktop');
  await type(page, '#nothing');
  await expect(open(page)).toHaveCount(0);
  await type(page, '#app=editor');
  await expect(content).toHaveValue('draft');

  // Closing everything asks first too.
  await button(page, 'About Portfolio OS').click();
  await button(page, 'Close all windows').click();
  await button(page, 'Keep editing').click();
  await expect(content).toHaveValue('draft');
  await button(page, 'About Portfolio OS').click();
  await button(page, 'Close all windows').click();
  await button(page, 'Discard changes').click();
  await expect(page.locator('.desk-frame')).toHaveCount(0);
  await expect(page).toHaveURL('/desktop.html');
});

test('an address never holds file names, text or commands', async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await visit(page, '#app=files');
  await button(page, 'New file').click();
  await page.getByRole('textbox', { name: 'Content' }).fill('private');
  await expect(page).toHaveURL('/desktop.html#app=editor');
  await button(page, 'Save').click();
  await expect(app(page, 'editor').getByText('Saved.')).toBeVisible();
  await expect(page).toHaveURL('/desktop.html#app=editor');
  await button(page, 'Open Terminal').click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('whoami');
  await input.press('Enter');
  await expect(page).toHaveURL('/desktop.html#app=terminal');
  // The link opens Terminal without the last visitor's transcript.
  await page.reload();
  await expect(input).toHaveValue('');
  await expect(page.getByRole('log')).toBeEmpty();
});

test('Back to a desktop left for the office shows the same app', async ({
  page,
}) => {
  await page.setViewportSize(wide);
  await visit(page, '');
  await page.locator('#launch-projects').click();
  await button(page, 'About Portfolio OS').click();
  await page.getByRole('link', { name: 'Back to office' }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(app(page, 'projects')).toBeVisible();
  await expect(page).toHaveURL('/desktop.html#app=projects');
});

test.describe('on a phone', () => {
  test.use({ viewport: phone, hasTouch: true });

  test('Back from a link leaves, and later apps go back to the launcher', async ({
    page,
  }) => {
    await visit(page, '#app=projects');
    await expect(app(page, 'projects')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/about/');

    // Home shows the launcher without leaving, and does not bring the app back.
    await visit(page, '#app=projects');
    await button(page, 'Home').click();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await page.locator('#launch-settings').click();
    await expect(page).toHaveURL('/desktop.html#app=settings');
    await page.goBack();
    await expect(page.locator('#launch-settings')).toBeFocused();
    await expect(open(page)).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/about/');

    // Closing everything at once also leaves one way out.
    await visit(page, '');
    await page.locator('#launch-projects').click();
    await button(page, 'Commands').click();
    await page.getByRole('option', { name: 'Close all windows' }).click();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await page.goBack();
    await expect(page).toHaveURL('/about/');

    // One app opened from the other, then closed one by one.
    await visit(page, '#app=projects');
    await button(page, 'Architecture').click();
    await expect(page).toHaveURL('/desktop.html#app=architecture');
    await (await closeControl(page, 'Architecture')).click();
    await expect(page).toHaveURL('/desktop.html#app=projects');
    await (await closeControl(page, 'Projects')).click();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

  test('a window opened on a wide screen keeps one way back on a phone', async ({
    page,
  }) => {
    await page.setViewportSize(wide);
    await visit(page, '#app=projects');
    await expect(app(page, 'projects')).toBeVisible();
    await page.setViewportSize(phone);
    await expect(button(page, 'Home')).toBeVisible();
    await expect(page).toHaveURL('/desktop.html#app=projects');
    // Closing everything on the wide screen again does not bring it back.
    await page.setViewportSize(wide);
    await button(page, 'About Portfolio OS').click();
    await button(page, 'Close all windows').click();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await page.locator('#launch-projects').click();
    await page.setViewportSize(phone);
    await page.goBack();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

  test('a refresh keeps the app and its way back', async ({ page }) => {
    await visit(page, '');
    await page.locator('#launch-projects').click();
    await expect(page).toHaveURL('/desktop.html#app=projects');
    const length = await entries(page);
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await expect(app(page, 'projects')).toBeVisible();
      await expect(page).toHaveURL('/desktop.html#app=projects');
      expect(await entries(page)).toBe(length);
    }
    await (await closeControl(page, 'Projects')).click();
    await expect(page.locator('#launch-projects')).toBeFocused();
    await expect(page).toHaveURL('/desktop.html');
    await expect(page).toHaveTitle(emptyTitle);
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

  test('a new address in an open desktop keeps Back out of a loop', async ({
    page,
  }) => {
    await visit(page, '#app=projects');
    await type(page, '#app=settings');
    await expect(app(page, 'settings')).toBeVisible();
    await expect(open(page)).toHaveCount(1);
    await page.goBack();
    await expect(app(page, 'projects')).toBeVisible();
    await expect(open(page)).toHaveCount(1);
    await expect(page).toHaveURL('/desktop.html#app=projects');
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

  test('Back from an app opened from a link returns to the link, then leaves', async ({
    page,
  }) => {
    const architecture = app(page, 'architecture');
    async function follow() {
      await visit(page, '#app=projects');
      await button(page, 'Open Architecture').first().click();
      await expect(architecture).toBeVisible();
      await expect(page).toHaveURL(/#app=architecture/);
    }
    for (const refresh of [false, true]) {
      await follow();
      if (refresh) {
        await page.reload();
        await expect(architecture).toBeVisible();
      }
      await page.goBack();
      await expect(app(page, 'projects')).toBeVisible();
      await expect(open(page)).toHaveCount(1);
      await expect(page).toHaveURL('/desktop.html#app=projects');
      await page.goForward();
      await expect(architecture).toBeVisible();
      await page.goBack();
      await expect(app(page, 'projects')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL('/about/');
    }

    // Going to the linked app any other way leaves no second entry for it.
    for (const how of ['close', 'choose']) {
      await follow();
      if (how === 'close')
        await (await closeControl(page, 'Architecture')).click();
      else {
        await button(page, 'Commands').click();
        await page.getByRole('option', { name: /^Projects ?Open$/ }).click();
      }
      await expect(app(page, 'projects')).toBeVisible();
      await expect(open(page)).toHaveCount(1);
      await expect(page).toHaveURL('/desktop.html#app=projects');
      await expect
        .poll(() => page.evaluate(() => history.state.portfolioApp))
        .toBe('');
      await page.goBack();
      await expect(page).toHaveURL('/about/');
    }

    // Home means the launcher, whatever the first address was.
    await follow();
    await button(page, 'Home').click();
    await expect(page).toHaveURL('/desktop.html');
    await expect(open(page)).toHaveCount(0);
    await expect(page.locator('#launch-architecture')).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });
});

test.describe('on a phone, after the app from a link closes', () => {
  test.use({ viewport: phone, hasTouch: true });

  test('Back does not open it again', async ({ page }) => {
    await visit(page, '#app=projects');
    await button(page, 'Open Architecture').first().click();
    await expect(app(page, 'architecture')).toBeVisible();
    await page.goBack();
    await expect(app(page, 'projects')).toBeVisible();
    await (await closeControl(page, 'Projects')).click();
    await expect(app(page, 'architecture')).toBeVisible();
    await expect(page).toHaveURL(/#app=architecture/);
    await page.goBack();
    await expect(launcher(page)).toBeVisible();
    await expect(open(page)).toHaveCount(0);
    await expect(page).toHaveURL('/desktop.html');
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });
});
