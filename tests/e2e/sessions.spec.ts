import { expect, test, type Page } from '@playwright/test';
import { closeControl } from './close-app';

const launcher = (page: Page, name: 'Terminal' | 'Settings') =>
  page.getByRole('button', { name, exact: true });
const frame = (page: Page, name: 'Terminal' | 'Settings') =>
  page.getByRole('region', { name: name + ' window' });
const command = (page: Page) =>
  page.getByRole('textbox', { name: 'Terminal command' });

test('can skip the boot from its first frame without waiting on fonts', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.route('**/*.woff2', (route) => route.abort());
  await page.goto('/desktop.html');
  const skip = page.getByRole('button', { name: 'Skip startup' });
  await expect(skip).toBeVisible();
  await skip.press('Enter');
  await expect(launcher(page, 'Terminal')).toBeFocused();
  await expect(frame(page, 'Terminal')).toHaveCount(0);
  await expect(command(page)).toHaveCount(0);
});

test('completes startup in under one second', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/desktop.html');
  await expect(
    page.getByRole('button', { name: 'Skip startup' }),
  ).toBeVisible();
  await page.clock.fastForward(950);
  await expect(launcher(page, 'Terminal')).toBeVisible();
  await expect(command(page)).toHaveCount(0);
});

test('reduced motion goes straight to a clean launcher', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/desktop.html');
  await expect(launcher(page, 'Terminal')).toBeVisible();
  await expect(launcher(page, 'Settings')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip startup' })).toHaveCount(
    0,
  );
  await expect(page.getByText('No open windows')).toBeVisible();
  await expect(command(page)).toHaveCount(0);
});

test('switches working apps by keyboard and restores focus on close', async ({
  page,
}, info) => {
  // Terminal takes typing, except where that would open a touch keyboard.
  const terminal =
    info.project.name === 'touch' ? frame(page, 'Terminal') : command(page);
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').press('Enter');
  await expect(frame(page, 'Settings')).toBeFocused();
  const openTerminal = page.getByRole('button', {
    name: 'Open Terminal',
    exact: true,
  });
  await expect(openTerminal.locator('.app-icon-terminal')).toBeInViewport();
  await openTerminal.press('Enter');
  await expect(terminal).toBeFocused();
  await expect(frame(page, 'Settings')).toBeVisible();
  const focusSettings = page.getByRole('button', {
    name: 'Focus Settings',
    exact: true,
  });
  await expect(focusSettings.locator('.app-icon-settings')).toBeInViewport();
  await focusSettings.press('Enter');
  await expect(frame(page, 'Settings')).toBeFocused();
  await page.getByRole('button', { name: 'Close Settings' }).press('Enter');
  await expect(terminal).toBeFocused();
  await expect(frame(page, 'Settings')).toHaveCount(0);
});

test('keeps every app shortcut reachable near the compact breakpoint', async ({
  page,
}, info) => {
  const width = info.project.name === 'touch' ? 821 : 601;
  await page.setViewportSize({ width, height: 500 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const terminal = launcher(page, 'Terminal');
  await expect(terminal).toBeVisible();
  const availableApps = await page
    .getByRole('navigation', { name: 'Applications' })
    .getByRole('button')
    .count();
  await terminal.click();
  const taskbar = page.locator('.desk-status');
  const shortcuts = taskbar.getByRole('button');
  await expect(shortcuts).toHaveCount(availableApps);
  for (const shortcut of await shortcuts.all()) {
    await expect(shortcut).toBeInViewport({ ratio: 1 });
    await expect(shortcut.locator('.app-icon')).toBeVisible();
  }
  await taskbar
    .getByRole('button', { name: 'Open Settings', exact: true })
    .click();
  await expect(frame(page, 'Settings')).toBeFocused();
  await expect(frame(page, 'Terminal')).toBeVisible();
});

test('a reload keeps preferences, history and the app in front in a fresh session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('checkbox', { name: 'Reduce motion' }).check();
  await page
    .getByRole('button', { name: 'Open Terminal', exact: true })
    .click();
  const input = command(page);
  await input.fill('WhoAmI');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('Front-end engineer');
  await input.fill('unsent draft');
  await page.reload();
  await expect(input).toHaveValue('');
  await expect(frame(page, 'Settings')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Open Settings', exact: true })
    .click();
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(
    page.getByRole('checkbox', { name: 'Reduce motion' }),
  ).toBeChecked();
  await expect(page.getByRole('log')).toBeEmpty();
  await expect(page.getByText('Welcome to my terminal.')).toBeVisible();
  await input.press('ArrowUp');
  await expect(input).toHaveValue('WhoAmI');
  if (await page.evaluate(() => CSS.supports('caret-animation', 'manual')))
    await expect(input).toHaveCSS('caret-animation', 'manual');
});

test('supports insertion and selection in the native command input', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/desktop.html');
  await launcher(page, 'Terminal').click();
  const input = command(page);
  await input.fill('hlp');
  await input.press('Home');
  await input.press('ArrowRight');
  await input.press('e');
  await expect(input).toHaveValue('help');
  if (await page.evaluate(() => CSS.supports('caret-animation', 'manual')))
    await expect(input).toHaveCSS('caret-animation', 'auto');
  await input.press('Shift+ArrowRight');
  expect(
    await input.evaluate((el: HTMLInputElement) =>
      el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0),
    ),
  ).toBe('l');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('List available commands');
});

test('uses a full-screen touch app and returns Home without losing its session', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  const terminal = launcher(page, 'Terminal');
  if (info.project.name === 'touch') await terminal.tap();
  else await terminal.click();
  const input = command(page);
  await expect
    .poll(async () => (await frame(page, 'Terminal').boundingBox())?.width)
    .toBe(390);
  await expect(page.getByRole('button', { name: 'Move Terminal' })).toHaveCount(
    0,
  );
  await expect(input).toHaveAttribute('enterkeyhint', 'go');
  if (info.project.name === 'touch') await input.tap();
  else await input.click();
  await expect(input).toBeFocused();
  await input.fill('banner');
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.getByRole('log')).toContainText('Welcome to my terminal.');
  await page.goBack();
  await expect(terminal).toBeFocused();
  await expect(frame(page, 'Terminal')).toHaveCount(0);
  await terminal.click();
  await expect(page.getByRole('log')).toContainText('Welcome to my terminal.');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(terminal).toBeFocused();
  await launcher(page, 'Settings').click();
  await expect(frame(page, 'Settings')).toBeFocused();
  await expect(frame(page, 'Terminal')).toHaveCount(0);
});

test('keeps history and preferences in memory when storage writes fail', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    };
  });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  await page.getByLabel('Theme').selectOption('dark');
  await expect(
    page.getByRole('status').filter({ hasText: 'this session only' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Open Terminal', exact: true })
    .click();
  const input = command(page);
  await input.fill('help');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('List available commands');
  await page.getByRole('button', { name: 'Close Terminal' }).click();

  // Deliver deferred window focus after the user has entered the reopened app.
  await page.evaluate(() => {
    const requestFrame = window.requestAnimationFrame;
    const pending: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (callback) => pending.push(callback);
    window.addEventListener(
      'release-launch-frame',
      () => {
        window.requestAnimationFrame = requestFrame;
        pending.forEach((callback) => callback(performance.now()));
      },
      { once: true },
    );
  });
  await page
    .getByRole('button', { name: 'Open Terminal', exact: true })
    .click();
  await input.focus();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-launch-frame')),
  );
  await expect(input).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(input).toHaveValue('help');
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await page.getByRole('button', { name: 'Close Settings' }).click();
  await launcher(page, 'Settings').click();
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
});

test('browser Back returns to the launcher after resizing a running app to mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(
    page.getByRole('button', { name: 'Home', exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/desktop.html');
  await expect(launcher(page, 'Settings')).toBeFocused();
  await page.goForward();
  await expect(frame(page, 'Settings')).toBeFocused();
});

test('does not add mobile history entries after repeated reloads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await launcher(page, 'Terminal').click();
  const length = await page.evaluate(() => history.length);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await expect(frame(page, 'Terminal')).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(length);
  }
  await page.goBack();
  await expect(launcher(page, 'Terminal')).toBeFocused();
});

test('keeps the already-focused command inside a shrunken visual viewport', async ({
  page,
}, info) => {
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 390, height: 700 });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await launcher(page, 'Terminal').click();
  const input = command(page);
  if (info.project.name === 'touch') await input.tap();
  else await input.click();
  await expect(input).toBeFocused();

  // Playwright emulates touch but does not show the native iPad keyboard.
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { value: 360 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('.desk')).toHaveCSS('height', '360px');
  await expect
    .poll(() =>
      input.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return (
          document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          ) === element
        );
      }),
    )
    .toBe(true);
  await expect(input).toBeFocused();
});

test('starts with defaults for invalid storage and retains only recent commands', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('portfolio.preferences.v1', '{"theme":"invalid"}');
    localStorage.setItem(
      'portfolio.terminal.history.v1',
      JSON.stringify(
        Array.from({ length: 100 }, (_, index) => 'command' + index),
      ),
    );
    localStorage.setItem('portfolio.geometry.v1.terminal', '{broken');
  });
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  await expect(page.getByLabel('Theme')).toHaveValue('auto');
  await expect(
    page.getByRole('status').filter({ hasText: 'this session only' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Open Terminal', exact: true })
    .click();
  const input = command(page);
  await input.press('ArrowUp');
  await expect(input).toHaveValue('command99');
  await input.fill('whoami');
  await input.press('Enter');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('whoami');
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('portfolio.terminal.history.v1')!),
    ),
  ).toEqual([
    ...Array.from({ length: 99 }, (_, index) => 'command' + (index + 1)),
    'whoami',
  ]);
  expect(
    await page.evaluate(() =>
      localStorage.getItem('portfolio.geometry.v1.terminal'),
    ),
  ).toBe('{broken');
});

test('offers a way to reach the terminal if the desktop cannot start', async ({
  page,
}) => {
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.goto('/desktop.html');
  const fallback = page.getByRole('link', {
    name: 'Open the standalone Terminal',
  });
  await expect(fallback).toBeVisible();
  await page.unroute('**/assets/*.js');
  await fallback.click();
  await expect(page).toHaveURL(/\/terminal\.html$/);
  await expect(command(page)).toBeVisible();
});

test('keeps an iPad landscape prompt reachable when its touch keyboard reduces the viewport', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'touch', 'Requires the iPad touch profile.');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await launcher(page, 'Terminal').tap();
  const input = command(page);
  await input.tap();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { value: 200 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('.desk')).toHaveCSS('height', '200px');
  for (const control of [input, page.getByRole('button', { name: 'Run' })]) {
    await expect
      .poll(() =>
        control.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const target = document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          );
          return element.contains(target);
        }),
      )
      .toBe(true);
  }
  await expect(input).toBeFocused();
});

test('keeps the compact prompt and Run reachable while reporting failed storage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/desktop.html');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    };
  });
  await launcher(page, 'Terminal').click();
  const input = command(page);
  await input.fill('help');
  await input.press('Enter');
  const warning = page
    .getByRole('status')
    .filter({ hasText: 'this session only' });
  await expect(warning).toBeVisible();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { value: 256 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('.desk')).toHaveCSS('height', '256px');
  await expect(page.locator('time')).toBeHidden();
  for (const control of [input, page.getByRole('button', { name: 'Run' })]) {
    await expect
      .poll(() =>
        control.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const target = document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          );
          return element.contains(target);
        }),
      )
      .toBe(true);
  }
  await expect(input).toBeFocused();
  await expect(warning).toBeVisible();
});

test('keeps keyboard focus and a visible Back action when returning to desktop width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').press('Enter');
  const settings = frame(page, 'Settings');
  await expect(settings).toBeFocused();
  // The menu bar comes before the app, and Home comes first in it.
  const home = page.getByRole('button', { name: 'Home', exact: true });
  await expect(async () => {
    await page.keyboard.press('Shift+Tab');
    await expect(home).toBeFocused({ timeout: 100 });
  }).toPass();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(settings).toBeFocused();
  await page.goBack();
  await expect(launcher(page, 'Settings')).toBeFocused();
  await expect(settings).toHaveCount(0);
  await page.goForward();
  await expect(settings).toBeFocused();
});

test('browser Back returns to the launcher, then leaves, after reloading a mobile app', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  await page.goto('/desktop.html');
  await launcher(page, 'Terminal').click();
  await expect(command(page)).toBeVisible();
  await page.reload();
  await expect(command(page)).toBeVisible();
  await page.goBack();
  await expect(launcher(page, 'Terminal')).toBeFocused();
  await expect(frame(page, 'Terminal')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/terminal\.html$/);
});

test('browser Back leaves an empty desktop reloaded on an entry an app made', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/terminal.html');
  await page.goto('/desktop.html');
  await launcher(page, 'Settings').click();
  // A wide desktop closes windows without going back.
  await page.setViewportSize({ width: 1200, height: 800 });
  await (await closeControl(page, 'Settings')).click();
  await expect(page).toHaveURL('/desktop.html');
  await page.reload();
  await expect(launcher(page, 'Terminal')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/terminal\.html$/);
});
