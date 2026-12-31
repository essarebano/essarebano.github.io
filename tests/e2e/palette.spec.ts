import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const palette = (page: Page) => page.getByRole('dialog', { name: 'Commands' });
const field = (page: Page) =>
  page.getByRole('combobox', { name: 'Search commands' });
const options = (page: Page) => palette(page).getByRole('option');
const app = (page: Page, id: string) => page.locator('#window-' + id);
const prompt = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });

/** The option a screen reader is told about. */
const selected = (page: Page) =>
  field(page).evaluate((input) => {
    const id = input.getAttribute('aria-activedescendant');
    const option = id && document.getElementById(id);
    return option &&
      option.role === 'option' &&
      option.ariaSelected === 'true' &&
      document.querySelectorAll('[role=option][aria-selected=true]').length ===
        1
      ? option.textContent
      : null;
  });

async function choose(page: Page, words: string) {
  await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type(words);
  await page.keyboard.press('Enter');
  await expect(palette(page)).toHaveCount(0);
}

const apps = {
  profile: 'Profile',
  projects: 'Projects',
  terminal: 'Terminal',
  architecture: 'Architecture',
  files: 'File explorer',
  editor: 'Text editor',
  settings: 'Settings',
};

test('every app, window, theme, layout and document is reachable by keyboard', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await expect(button(page, 'Commands')).toBeVisible();
  for (const [id, title] of Object.entries(apps)) {
    await choose(page, title);
    await expect(app(page, id)).toBeVisible();
    // Focus ends in the window that was chosen.
    await expect
      .poll(() =>
        app(page, id).evaluate((el) => el.contains(document.activeElement)),
      )
      .toBe(true);
  }
  await expect(page.locator('.desk-frame:visible')).toHaveCount(7);

  // Windows say how they are, and choosing a minimized one restores it.
  await page.locator('#switch-settings').click();
  await expect(app(page, 'settings')).toBeHidden();
  await page.keyboard.press('Control+k');
  const running = palette(page).getByRole('group', { name: 'Open windows' });
  await expect(running.getByRole('option')).toHaveText([
    ...Object.values(apps).map(
      (title) => title + (title === 'Settings' ? 'Minimized' : 'Open'),
    ),
    'Close all windows',
  ]);
  await expect(palette(page).getByRole('group', { name: 'Apps' })).toHaveCount(
    0,
  );
  await page.keyboard.type('minimized');
  await page.keyboard.press('Enter');
  await expect(app(page, 'settings')).toBeVisible();

  const settings = app(page, 'settings');
  for (const theme of ['Dark', 'Light', 'Auto']) {
    await choose(page, theme + ' theme');
    await expect(settings.getByRole('combobox', { name: 'Theme' })).toHaveValue(
      theme.toLowerCase(),
    );
  }
  for (const layout of ['Tiled', 'Floating']) {
    await choose(page, layout);
    await expect(settings.getByLabel('Window layout')).toHaveValue(
      layout.toLowerCase(),
    );
  }
  await page.keyboard.press('Control+k');
  await page.keyboard.type('current');
  await expect(options(page)).toHaveText([
    'Auto themeCurrent',
    'Floating layoutCurrent',
  ]);
  await page.keyboard.press('Escape');

  await choose(page, '0004');
  await expect(page.getByRole('heading', { name: /^ADR 0004:/ })).toBeVisible();
  await expect(page).toHaveURL('/desktop.html#app=architecture&doc=0004');
  await choose(page, 'close all');
  await expect(page.locator('.desk-frame')).toHaveCount(0);
  await expect(page.locator('#launch-architecture')).toBeFocused();
});

test('the menu bar opens it, focus stays inside, and closing gives it back', async ({
  page,
}) => {
  await page.goto('/desktop.html#app=settings');
  const opener = button(page, 'Commands');
  await expect(opener).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
  await opener.press('Enter');
  await expect(field(page)).toBeFocused();
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    // The browser's own controls are the only other stop.
    expect(
      await page.evaluate(
        () =>
          document.activeElement === document.body ||
          !!document.activeElement!.closest('dialog'),
      ),
    ).toBe(true);
  }
  await page.locator('#switch-settings').evaluate((el) => el.focus());
  await expect(page.locator('#switch-settings')).not.toBeFocused();
  await palette(page).getByRole('button', { name: 'Close' }).click();
  await expect(palette(page)).toHaveCount(0);
  await expect(opener).toBeFocused();

  // By key, from a control inside a window.
  const theme = page.getByRole('combobox', { name: 'Theme' });
  await theme.focus();
  await page.keyboard.press('Meta+k');
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(palette(page)).toHaveCount(0);
  await expect(theme).toBeFocused();

  // A choice that opens nothing also returns there.
  await choose(page, 'dark theme');
  await expect(theme).toBeFocused();

  // An open menu closes, and its button has focus again afterwards.
  await button(page, 'View').press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Control+k');
  await expect(page.locator('.menu-panel:popover-open')).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'View')).toBeFocused();

  // The area outside closes it too.
  await page.keyboard.press('Control+k');
  await page.mouse.click(8, 700);
  await expect(palette(page)).toHaveCount(0);
});

test('screen readers get the count, the selection and an empty message', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await button(page, 'Commands').click();
  const status = palette(page).getByRole('status');
  const list = palette(page).getByRole('listbox');
  const count = await options(page).count();
  await expect(status).toHaveText(count + ' results');
  await expect(field(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(field(page)).toHaveAttribute(
    'aria-controls',
    (await list.getAttribute('id'))!,
  );
  expect(await selected(page)).toBe('Profile');
  await page.keyboard.press('ArrowDown');
  expect(await selected(page)).toBe('Projects');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  // It wraps, and scrolls what it selects into view.
  expect(await selected(page)).toBe('Roadmap');
  await expect(options(page).last()).toBeInViewport({ ratio: 1 });
  await expect(field(page)).toBeFocused();

  // Every word has to match, in any order and case.
  await field(page).fill('THEME  da');
  await expect(options(page)).toHaveText(['Dark theme']);
  await expect(status).toHaveText('1 result');
  expect(await selected(page)).toBe('Dark theme');

  await field(page).fill('<img src=x onerror=document.title="ran">');
  await expect(options(page)).toHaveCount(0);
  await expect(status).toContainText('Nothing matches');
  await expect(status).not.toContainText('img');
  await expect(palette(page).locator('img')).toHaveCount(0);
  await expect(field(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(field(page)).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(palette(page)).toBeVisible();
  await expect(page).toHaveTitle('Desktop · Essa Rebano');
});

test('links that leave say so and stay real links', async ({
  page,
  context,
}) => {
  await context.route('https://github.com/**', (route) =>
    route.fulfill({ body: 'GitHub' }),
  );
  await page.goto('/desktop.html');
  await expect(button(page, 'Commands')).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
  const links = palette(page)
    .getByRole('group', { name: 'Links' })
    .getByRole('option');
  expect(
    await links.evaluateAll((all) =>
      all.map((el) => [
        el.textContent,
        el.getAttribute('href'),
        el.getAttribute('target'),
      ]),
    ),
  ).toEqual([
    [
      'Source on GitHub (new tab)',
      'https://github.com/essarebano/essarebano.github.io',
      '_blank',
    ],
    ['Storybook (new tab)', '/storybook/', '_blank'],
    ['Profile web page (new tab)', '/about/', '_blank'],
    ['Projects web page (new tab)', '/projects/', '_blank'],
    ['Standalone Terminal (new tab)', '/terminal.html', '_blank'],
    ['Back to office', '/', null],
  ]);
  for (const [word, name, href] of [
    ['email', 'Send me an email', /^mailto:\S+@\S+$/],
    ['linkedin', 'LinkedIn (new tab)', /linkedin\.com/],
    ['contact', 'Send me an email', /^mailto:/],
  ] as const) {
    await field(page).fill(word);
    const found = palette(page).getByRole('option', { name, exact: true });
    await expect(found).toHaveAttribute('href', href);
  }
  await field(page).fill('');
  await page.keyboard.type('source');
  const popup = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  await expect(await popup).toHaveURL(
    'https://github.com/essarebano/essarebano.github.io',
  );
  await expect(palette(page)).toHaveCount(0);
  await choose(page, 'office');
  await expect(page).toHaveURL('/');
});

test('the key works over Terminal and unsaved text without losing either', async ({
  page,
}) => {
  await page.goto('/desktop.html#app=terminal');
  await prompt(page).fill('half a command');
  await prompt(page).press('Home');
  await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('nothing here');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(prompt(page)).toBeFocused();
  await expect(prompt(page)).toHaveValue('half a command');
  await expect(page.getByRole('log')).toBeEmpty();

  await choose(page, 'text editor');
  const content = page.getByRole('textbox', { name: 'Content' });
  await content.fill('draft');
  await choose(page, 'close all');
  await expect(
    page.getByRole('dialog', { name: 'Discard unsaved changes?' }),
  ).toBeVisible();
  // One question at a time.
  await page.keyboard.press('Control+k');
  await expect(palette(page)).toHaveCount(0);
  await button(page, 'Keep editing').click();
  await expect(content).toHaveValue('draft');
  // A question mark is only text.
  await content.press('?');
  await expect(palette(page)).toHaveCount(0);
});

test('on a Mac, Ctrl+K still edits text and Cmd+K opens the palette', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }),
  );
  await page.goto('/desktop.html#app=terminal');
  await expect(button(page, 'Commands')).toContainText('⌘K');
  await prompt(page).fill('text');
  await page.keyboard.press('Control+k');
  await expect(palette(page)).toHaveCount(0);
  await page.keyboard.press('Meta+k');
  await expect(palette(page)).toBeVisible();
});

test('the startup screen has no palette', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/desktop.html');
  await expect(button(page, 'Skip startup')).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.clock.fastForward(950);
  await expect(button(page, 'Commands')).toBeVisible();
  await expect(palette(page)).toHaveCount(0);
});

test('the shortcut shows only where a mouse suggests a keyboard', async ({
  page,
}, info) => {
  await page.goto('/desktop.html');
  await expect(button(page, 'Commands').locator('kbd')).toBeVisible({
    visible: info.project.name === 'desktop',
  });
});

for (const [width, height] of [
  [320, 480],
  [390, 844],
  [844, 390],
])
  test(`fits a phone at ${width}×${height}, and Back still leads out`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto('/about/');
    await page.goto('/desktop.html#app=projects');
    const header = page.locator('.desk-menu');
    const controls = header.locator('> button').filter({ visible: true });
    await expect(button(page, 'Home')).toBeVisible();
    for (const control of await controls.all()) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const box = (await control.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );

    const opener = button(page, 'Commands');
    if (info.project.name === 'touch') await opener.tap();
    else await opener.click();
    await expect(palette(page)).toBeInViewport({ ratio: 1 });
    // One app at a time, so there is no layout to choose.
    await expect(
      palette(page).getByRole('group', { name: 'Window layout' }),
    ).toHaveCount(0);
    for (const box of await options(page).evaluateAll((all) =>
      all.map((el) => el.getBoundingClientRect().height),
    ))
      expect(box).toBeGreaterThanOrEqual(44);
    expect(
      await palette(page).evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0);
    const settings = options(page).filter({ hasText: /^Settings$/ });
    if (info.project.name === 'touch') await settings.tap();
    else await settings.click();
    await expect(app(page, 'settings')).toBeVisible();
    await page.goBack();
    await expect(app(page, 'projects')).toBeVisible();
    await expect(app(page, 'settings')).toBeHidden();

    // Back puts an open palette away along with the page behind it.
    await opener.click();
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

test('motion shows its state, and reset only leads to its button', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() =>
    sessionStorage.setItem('portfolio.boot.v1', 'done'),
  );
  // A short window, so the button starts out of view.
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/desktop.html');
  await expect(button(page, 'Commands')).toBeVisible();
  const desk = page.locator('.desk');
  const motion = async () => {
    await page.keyboard.press('Control+k');
    await page.keyboard.type('motion');
    await expect(options(page)).toHaveCount(1);
    const text = await options(page).textContent();
    await page.keyboard.press('Escape');
    return text;
  };
  expect(await motion()).toBe('Reduce motionOff');
  await choose(page, 'motion');
  await expect(desk).toHaveAttribute('data-motion', 'reduced');
  expect(await motion()).toBe('Reduce motionOn');
  await choose(page, 'motion');
  await expect(desk).not.toHaveAttribute('data-motion');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await motion()).toBe('Reduce motionOn, set by your device');

  const reset = button(page, 'Reset this desktop…');
  for (const state of ['closed', 'minimized', 'open']) {
    if (state === 'minimized') await page.locator('#switch-settings').click();
    await choose(page, 'reset');
    await expect(reset).toBeFocused();
    await expect(reset).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.getByLabel('Theme').focus();
  await page.setViewportSize({ width: 390, height: 500 });
  await choose(page, 'reset');
  await expect(reset).toBeFocused();
  await expect(reset).toBeInViewport({ ratio: 1 });
});

test('layouts stay in the list while a tablet shows its keyboard', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  await button(page, 'Commands').click();
  await expect(field(page)).toBeFocused();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { value: 420 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await page.keyboard.type('tiled');
  await expect(options(page)).toHaveText(/^Tiled layout/);
});
