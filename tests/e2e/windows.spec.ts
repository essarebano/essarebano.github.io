import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('opens the lazy Terminal under CSP, retains it through minimize, and closes cleanly', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toHaveCount(0);
  if (info.project.name === 'touch') await launch.tap();
  else await launch.press('Enter');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('whoami');
  await input.press('Enter');
  const log = page.getByRole('log');
  await expect(log).toContainText('Front-end engineer');
  const minimize = page.getByRole('button', { name: 'Minimize Terminal' });
  if (info.project.name === 'touch') await minimize.tap();
  else await minimize.press('Enter');
  await expect(frame).toHaveCount(0);
  await expect(launch).toBeFocused();
  const restore = page.getByRole('button', {
    name: 'Restore Terminal',
    exact: true,
  });
  await expect(restore.locator('.app-icon-terminal')).toBeInViewport();
  await restore.click();
  await expect(log).toContainText('Front-end engineer');
  await page.getByRole('button', { name: 'Maximize Terminal' }).click();
  await expect(
    page.getByRole('button', { name: 'Resize Terminal' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Restore Terminal size' }).click();
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await expect(input).toHaveCount(0);
  await expect(launch).toBeFocused();
  expect(errors).toEqual([]);
});

test('moves and sizes by keyboard and pointer, reopens within a smaller viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  await launch.click();
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const move = page.getByRole('button', { name: 'Move Terminal' });
  const resize = page.getByRole('button', { name: 'Resize Terminal' });
  const initial = (await frame.boundingBox())!;
  await move.press('ArrowRight');
  await resize.press('ArrowLeft');
  await expect
    .poll(async () => (await frame.boundingBox())?.width)
    .toBe(initial.width - 16);
  const handle = (await move.boundingBox())!;
  await page.mouse.move(handle.x + 20, handle.y + 20);
  await page.mouse.down();
  await page.mouse.move(handle.x + 58, handle.y + 40);
  await page.mouse.up();
  await expect
    .poll(async () => (await frame.boundingBox())?.x)
    .toBe(initial.x + 54);
  await page.reload();
  await expect(frame).toHaveCount(0);
  await launch.click();
  await expect
    .poll(async () => (await frame.boundingBox())?.x)
    .toBe(initial.x + 54);
  await page.setViewportSize({ width: 320, height: 520 });
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(320);
  await expect(
    page.getByRole('button', { name: 'Close Terminal' }),
  ).toBeInViewport();
});

test('keeps window controls usable if the Terminal chunk fails', async ({
  page,
}) => {
  await page.goto('/desktop.html');
  const paths: string[] = [];
  await page.route('**/assets/*.js', (route) => {
    paths.push(route.request().url());
    return route.abort();
  });
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Terminal couldn’t open');
  expect(paths.length).toBeGreaterThan(0);
  const recovery = page.getByRole('link', {
    name: 'Standalone Terminal (new tab)',
  });
  await expect(recovery).toHaveAttribute('href', '/terminal.html');
  await expect(recovery).toHaveCSS('color', 'rgb(18, 78, 179)');
  await expect(page.getByRole('alert')).toContainText(
    'Reloading closes all windows',
  );
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await expect(
    page.getByRole('region', { name: 'Terminal window' }),
  ).toHaveCount(0);
});

test('offers single-tap adjustments and holds the upper-left corner when resizing against an edge', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto('/desktop.html');
  const control = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const activate = async (name: string) => {
    const button = control(name);
    if (info.project.name === 'touch') await button.tap();
    else await button.click();
  };
  await activate('Terminal');
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const initial = (await frame.boundingBox())!;
  await activate('Move Terminal');
  await activate('Right');
  await activate('Done');
  const moved = (await frame.boundingBox())!;
  expect(moved.x).toBe(initial.x + 16);
  await activate('Resize Terminal');
  await activate('Narrower');
  await expect
    .poll(async () => (await frame.boundingBox())?.width)
    .toBe(moved.width - 16);
  await activate('Done');
  const resize = control('Resize Terminal');
  await resize.focus();
  for (let i = 0; i < 14; i++) await resize.press('ArrowRight');
  const end = (await frame.boundingBox())!;
  expect(end.x).toBe(moved.x);
  expect(end.x + end.width).toBe(1100);
});

test('storage failure leaves geometry usable for the session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage unavailable');
      },
    }),
  );
  await page.goto('/desktop.html');
  const launch = page.getByRole('button', { name: 'Terminal', exact: true });
  await launch.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'this session only' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Move Terminal' }).press('ArrowDown');
  const frame = page.getByRole('region', { name: 'Terminal window' });
  const expected = await frame.boundingBox();
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await launch.click();
  await expect.poll(() => frame.boundingBox()).toEqual(expected);
});

test('keeps compact keyboard focus visible and preserves floating geometry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  const launcher = page.getByRole('button', { name: 'Terminal', exact: true });
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await launcher.click();
  await page.getByRole('button', { name: 'Move Terminal' }).press('ArrowRight');
  const floating = await frame.boundingBox();
  expect(floating).not.toBeNull();
  await page.setViewportSize({ width: 390, height: 700 });
  await page.reload();
  await launcher.click();
  await expect.poll(async () => (await frame.boundingBox())?.width).toBe(390);
  await expect(launcher).toHaveCount(0);
  await expect(frame).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(
    page.getByRole('button', { name: 'Home', exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect.poll(() => frame.boundingBox()).toEqual(floating);
  await page.getByRole('button', { name: 'Close Terminal' }).click();
  await expect(launcher).toBeFocused();
});

test('keeps keyboard focus on the desktop while the Terminal chunk loads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  let releaseChunk!: () => void;
  const gate = new Promise<void>((resolve) => {
    releaseChunk = resolve;
  });
  await page.route('**/assets/Terminal-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toBeFocused();
  const move = page.getByRole('button', { name: 'Move Terminal' });
  await move.press('Enter');
  const left = page.getByRole('button', { name: 'Left', exact: true });
  try {
    await expect(left).toBeFocused();
  } finally {
    releaseChunk();
  }
  await expect(
    page.getByRole('textbox', { name: 'Terminal command' }),
  ).toBeVisible();
  await expect(left).toBeFocused();
});

test('keeps the adjustment controls clear of Terminal and dismisses them on compact entry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toBeVisible();
  await page.getByRole('button', { name: 'Move Terminal' }).press('Enter');
  const panel = page.getByRole('group', { name: 'Move window' });
  const panelBox = (await panel.boundingBox())!;
  const contentBox = (await page.locator('.desk-content').boundingBox())!;
  expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(contentBox.y);
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(panel).toHaveCount(0);
  const frame = page.getByRole('region', { name: 'Terminal window' });
  await expect(frame).toBeFocused();
  await expect(frame.and(page.locator(':focus-visible'))).toHaveCSS(
    'outline-offset',
    '-3px',
  );
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect(
    page.getByRole('button', { name: 'Move Terminal' }),
  ).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test('can scroll to the command prompt in a short medium-width window', async ({
  page,
}) => {
  test.skip(
    test.info().project.name === 'touch',
    'Floating mode at this width needs a fine pointer.',
  );
  await page.setViewportSize({ width: 700, height: 450 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await expect(input).toBeVisible();
  const content = (await page.locator('.desk-content').boundingBox())!;
  await page.mouse.move(content.x + 40, content.y + 40);
  await page.mouse.wheel(0, 190);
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
});

test('keeps the command input focused if it is selected just after launch', async ({
  page,
}) => {
  await page.goto('/desktop.html');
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
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.focus();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-launch-frame')),
  );
  await expect(input).toBeFocused();
});

test('restores visible focus to a scrolled launcher shortcut', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 360 });
  await page.goto('/desktop.html');
  const shortcut = page.getByRole('button', {
    name: 'Architecture',
    exact: true,
  });
  await shortcut.click();
  await page.getByRole('button', { name: 'Close Architecture' }).press('Enter');
  await expect(shortcut).toBeFocused();
  await expect(shortcut).toBeInViewport({ ratio: 1 });
});

test('retries a failed app while preserving another window and exposes its title', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.goto('/desktop.html');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('preserve this draft');
  await page.route('**/assets/Architecture-*.js', (route) => route.abort());
  await page.getByRole('button', { name: 'Open Architecture' }).click();
  const guide = page.getByRole('link', {
    name: 'Architecture guide (new tab)',
  });
  await expect(guide).toHaveAttribute('href', /ARCHITECTURE\.md$/);
  await page.unroute('**/assets/Architecture-*.js');
  const terminal = page.getByRole('button', { name: 'Move Terminal' });
  const arch = page.getByRole('button', { name: 'Move Architecture' });
  expect(
    (await arch.boundingBox())!.y - (await terminal.boundingBox())!.y,
  ).toBeGreaterThanOrEqual(44);
  await page
    .getByRole('button', { name: 'Try again', exact: true })
    .press('Enter');
  await expect(
    page.getByRole('heading', { name: 'How this desktop works' }),
  ).toBeVisible();
  await expect(input).toHaveValue('preserve this draft');
  await expect(
    page.getByRole('region', { name: 'Architecture window' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Minimize Architecture' }).click();
  await expect(page.locator('#switch-architecture')).toHaveAttribute(
    'data-state',
    'minimized',
  );
  await expect(page.locator('#switch-terminal')).toHaveAttribute(
    'data-state',
    'active',
  );
  await expect(page.locator('#switch-settings')).toHaveAttribute(
    'data-state',
    'closed',
  );
});
